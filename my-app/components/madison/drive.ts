// The two long takes. The first leaves the Capitol, runs the length of State
// Street, crosses Library Mall, turns left on East Campus Mall, right on
// University, left on Randall and right through the arch into Camp Randall.
// The second comes in off the lake over the Terrace, climbs Bascom Hill, and
// passes the Carillon on the way to the Observatory.
// Each line is laid out like a road, with straights and round corners. Distance
// becomes time through a table of paces, in metres of travel per screen of
// scrolling, and everything is then smoothed together.
import { rise, LIFT } from "./campus"
import { march } from "./randall"
import { stateLine } from "./mall"
import { takeSigns } from "./places"
const { sin, cos, atan2, exp, max, min, PI, hypot, ceil, round, abs } = Math

type Stop = {
  // Position, bearing and tilt in radians, lens, and pace.
  x: number
  y: number
  z: number
  yaw: number
  tilt: number
  fov: number
  sun: number
  low: number
  night: number
  pace: number
}
export type DriveKey = {
  at: number
  pos: [number, number, number]
  aim: [number, number, number]
  sun: number
  low: number
  night: number
  fov: number
}
export type Take = { keys: DriveKey[]; screens: number }
type P2 = [number, number]
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, v: number) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Reads a table of [distance, value] rows with soft steps between them.
const along = (rows: number[][], s: number) => {
  let i = 0
  while (i < rows.length - 2 && s > rows[i + 1][0]) i++
  return mix(rows[i][1], rows[i + 1][1], ease(rows[i][0], rows[i + 1][0], s))
}
const floorAt = (x: number, z: number) => (8.2 + rise(x, z)) * LIFT

class Line {
  at: P2[]
  constructor(x: number, z: number) {
    this.at = [[x, z]]
  }
  // One point a metre.
  to(x: number, z: number) {
    const [a, b] = this.at[this.at.length - 1],
      n = ceil(hypot(x - a, z - b))
    for (let i = 1; i <= n; i++)
      this.at.push([mix(a, x, i / n), mix(b, z, i / n)])
    return this
  }
  // A round corner: centre, radius, starting angle, and how far to sweep.
  turn(cx: number, cz: number, r: number, from: number, by: number) {
    const n = ceil(r * abs(by))
    for (let i = 1; i <= n; i++) {
      const a = from + (by * i) / n
      this.at.push([cx + cos(a) * r, cz + sin(a) * r])
    }
    return this
  }
  get length() {
    return this.at.length - 1
  }
}
type Table = number[][]
type Plan = {
  line: Line
  // Height above the ground, or above the sea where the third value is 1.
  high: Table
  sea?: Table
  tilt: Table
  lens: Table
  pace: Table
  sun: Table
  low: Table
  night: Table
  // Places to look at: from, to, x, z, and how firmly.
  gaze?: [number, number, number, number, number][]
  ahead?: number
  keys: number
  smooth: number
  // The take starts already moving.
  rolling?: boolean
  bearing?: number
}
function film(p: Plan): Take {
  const line = p.line.at,
    end = line.length - 1,
    lead = p.ahead ?? 24
  let was = p.bearing ?? 0
  const near = (yaw: number) => {
    while (yaw - was > PI) yaw -= 2 * PI
    while (yaw - was < -PI) yaw += 2 * PI
    return yaw
  }
  const stops = line.map(([x, z], i): Stop => {
    const [u, v] = line[min(end, i + lead)]
    if (i < end - 4) was = near(atan2(u - x, z - v))
    let yaw = was
    for (const [a, b, gx, gz, k] of p.gaze ?? []) {
      const span = min(60, (b - a) / 2),
        w = ease(a, a + span, i) * (b >= end ? 1 : 1 - ease(b - span, b, i)) * k
      if (w > 0) yaw = mix(yaw, near(atan2(gx - x, z - gz)), w)
    }
    const sea = p.sea ? along(p.sea, i) : 0
    return {
      x,
      z,
      y: along(p.high, i) + (1 - sea) * floorAt(x, z),
      yaw,
      tilt: along(p.tilt, i),
      fov: along(p.lens, i),
      sun: along(p.sun, i),
      low: along(p.low, i),
      night: along(p.night, i),
      pace: along(p.pace, i),
    }
  })
  const clock = [0]
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      b = stops[i]
    clock.push(clock[i - 1] + hypot(b.x - a.x, b.y - a.y, b.z - a.z) / a.pace)
  }
  const total = clock[clock.length - 1],
    n = p.keys * 6,
    fields = [
      "x",
      "y",
      "z",
      "yaw",
      "tilt",
      "fov",
      "sun",
      "low",
      "night",
    ] as const
  let k = 0
  const even = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * total
    while (k < clock.length - 2 && clock[k + 1] < t) k++
    const q = min(1, (t - clock[k]) / (clock[k + 1] - clock[k]))
    return fields.map((f) => mix(stops[k][f], stops[k + 1][f], q))
  })
  // Smoothing over time rounds off every change of speed and heading. The
  // finish always eases out. The start does too, unless it is already rolling.
  const wide = (p.smooth / total) * n,
    reach = ceil(wide * 3)
  const get = (i: number, j: number) =>
    i < 0
      ? p.rolling
        ? 2 * even[0][j] - even[min(n, -i)][j]
        : even[0][j]
      : even[min(n, i)][j]
  const soft = (i: number, j: number) => {
    let sum = 0,
      all = 0
    for (let d = -reach; d <= reach; d++) {
      const w = exp(-(d * d) / (2 * wide * wide))
      sum += get(i + d, j) * w
      all += w
    }
    return sum / all
  }
  const keys = Array.from({ length: p.keys + 1 }, (_, i): DriveKey => {
    const at = i / p.keys,
      [x, y, z, yaw, tilt, fov, sun, low, night] = fields.map((_, j) =>
        soft(round(at * n), j),
      ),
      // As far out as the hero looks, so the two blend cleanly.
      far = 530
    return {
      at,
      pos: [x, y, z],
      aim: [x + sin(yaw) * far, y + tilt * far, z - cos(yaw) * far],
      sun,
      low,
      night,
      fov,
    }
  })
  return { keys, screens: total }
}

// ------------------------------------------------- the Capitol to Camp Randall
const MALL = -1210,
  AVENUE = 158,
  RANDALL = -2026.5,
  DAYTON = 403,
  GATE: P2 = [-2322, 432]
export function town(): Take {
  const l = new Line(330, 20)
  // The hero arrives curving in from the south, so the take leaves the same way.
  l.to(314, -8).to(284, -26).to(240, -32).to(60, -24).to(-60, -12).to(-150, -2)
  const top = l.length
  for (const x of [-205, -273, -545, -874, -964, -1050]) l.to(x, stateLine(x))
  const lake = l.length + 36
  l.to(-1096, -23).to(MALL + 27, -27)
  const left = l.length
  l.turn(MALL + 27, 0, 27, -PI / 2, -PI / 2)
  l.to(MALL, AVENUE - 32)
  const right = l.length
  l.turn(MALL - 32, AVENUE - 32, 32, 0, PI / 2)
  l.to(-1492, 156).to(-1640, 153)
  const hall = l.length
  l.to(RANDALL + 30, 146)
  const south = l.length
  // Left on Randall.
  l.turn(RANDALL + 30, 176, 30, -PI / 2, -PI / 2)
  l.to(RANDALL, DAYTON - 24)
  const west = l.length
  // Right on Dayton and straight through the arch.
  l.turn(RANDALL - 24, DAYTON - 24, 24, 0, PI / 2)
  const door = l.length
  l.to(march[1][0], march[1][1])
  l.to(march[2][0], march[2][1])
  const walk = l.length
  // Up and over the north gate, then down to the field.
  l.to(GATE[0] + 40, 384)
  l.turn(GATE[0] + 40, 424, 40, -PI / 2, -PI / 2)
  const rim = l.length
  l.to(GATE[0], 490)
  const pocket = l.length
  // Behind the passer, then downfield under the ball.
  l.to(GATE[0] + 3, 546)
  const end = l.length
  return film({
    line: l,
    keys: 300,
    smooth: 0.17,
    rolling: true,
    bearing: -PI / 2,
    high: [
      [0, 176],
      [270, 172],
      [top - 60, 74],
      [top + 40, 24],
      [top + 130, 10.5],
      [top + 420, 9],
      [lake - 60, 9.5],
      [lake + 40, 12],
      [left + 40, 9],
      [left + 100, 6.4],
      [right - 6, 6.6],
      [right + 70, 16],
      [hall, 14.4],
      [south - 20, 15],
      [south + 90, 13],
      [west - 10, 10],
      [door + 4, 5.9],
      [door + 30, 6],
      [walk, 15],
      [rim - 30, 70],
      [rim + 6, 64],
      [pocket, 9.5],
      [pocket + 26, 7.5],
      [end, 6.5],
    ],
    // The approach is measured from the lake, everything after from the street.
    sea: [
      [0, 1],
      [240, 1],
      [top - 20, 0],
      [end, 0],
    ],
    tilt: [
      [0, -0.185],
      [270, -0.13],
      [top, -0.1],
      [top + 130, 0.015],
      [lake, 0.01],
      [left, 0.012],
      [left + 90, 0.05],
      [right, 0.03],
      [right + 80, -0.012],
      [hall + 60, 0.03],
      [south, 0.03],
      [south + 120, 0.02],
      [door, 0.08],
      [walk, 0.03],
      [rim - 30, -0.14],
      [rim + 14, -0.09],
      [pocket - 8, -0.1],
      [pocket + 20, 0.03],
      [end, -0.02],
    ],
    lens: [
      [0, 34],
      [270, 34],
      [top + 60, 44],
      [top + 200, 52],
      [right + 50, 50],
      [right + 160, 43],
      [hall, 43],
      [south, 48],
      [door, 52],
      [walk, 48],
      [rim, 52],
      [pocket, 52],
      [end, 42],
    ],
    pace: [
      [0, 860],
      [220, 440],
      [top, 210],
      [top + 160, 150],
      [lake - 60, 150],
      [left - 15, 88],
      [left + 60, 84],
      [(left + right) / 2 + 20, 104],
      [right - 5, 84],
      [right + 60, 96],
      [right + 170, 235],
      [hall + 60, 200],
      [south - 10, 110],
      [south + 60, 128],
      [west, 88],
      [door + 10, 88],
      [walk, 150],
      [rim - 20, 96],
      [rim + 14, 64],
      [pocket - 12, 48],
      [pocket + 2, 17],
      [pocket + 12, 34],
      [end - 10, 34],
      [end, 9],
    ],
    gaze: [
      // Straight down the street from the very first frame.
      [-200, top + 20, -560, -12, 1],
      // The fountain, before the left onto East Campus Mall.
      [left - 70, left + 4, -1212, -90, 0.3],
      // Morgridge Hall on the way past.
      [hall + 20, south - 90, -1850, 186, 0.5],
      // The curve of Union South and its plaza.
      [south + 90, west - 4, -1952, 366, 0.42],
      // The end zone.
      [rim - 30, end, -2317, 590, 1],
    ],
    sun: [
      [0, 276],
      [270, 273],
      [top + 100, 270],
      [south, 266],
      [door, 262],
      [end, 236],
    ],
    low: [
      [0, 0.2],
      [top, 0.17],
      [lake, 0.15],
      [hall, 0.08],
      [south, 0.03],
      [walk, -0.12],
      [end, -0.3],
    ],
    night: [
      [0, 0.1],
      [lake, 0.18],
      [hall, 0.28],
      [south, 0.44],
      [door, 0.6],
      [rim, 0.92],
      [end, 1],
    ],
  })
}

// ------------------------------------------------- the Terrace to the Observatory
export function hill(): Take {
  const l = new Line(-900, -560)
  l.to(-1040, -400).to(-1130, -312)
  const shore = l.length
  l.to(-1196, -262)
  l.to(-1306, -254)
  const union = l.length
  // Left up Park Street beside the theater.
  l.turn(-1306, -215, 39, -PI / 2, -PI / 2)
  const street = l.length
  l.to(-1345, -114)
  // Right onto the hill at the crossing.
  l.turn(-1385, -114, 40, 0, PI / 2)
  const foot = l.length
  l.to(-1470, -73).to(-1556, -73)
  const lincoln = l.length
  // Around the north end of Bascom Hall.
  l.turn(-1556, -118, 45, PI / 2, PI / 2)
  l.turn(-1629, -118, 28, 0, -PI / 2)
  const bells = l.length
  l.to(-1760, -143).to(-1840, -146)
  const ridge = l.length
  l.to(-1900, -160).to(-1932, -196).to(-1944, -226)
  const end = l.length
  return film({
    line: l,
    keys: 220,
    smooth: 0.17,
    bearing: -2.2,
    high: [
      [0, 88],
      [shore - 40, 36],
      [shore + 60, 19],
      [union, 19],
      [street, 17],
      [street + 80, 13],
      [foot + 20, 10],
      [lincoln - 30, 9],
      [lincoln + 50, 12],
      [bells, 14],
      [bells + 90, 15],
      [ridge, 17],
      [end, 20],
    ],
    sea: [
      [0, 1],
      [union - 20, 1],
      [street, 0],
      [end, 0],
    ],
    tilt: [
      [0, -0.14],
      [shore, -0.05],
      [union, 0.02],
      [foot, 0.05],
      [foot + 90, 0.1],
      [lincoln, 0.14],
      [lincoln + 60, 0.12],
      [bells + 10, 0.1],
      [bells + 50, 0.02],
      [ridge, 0.03],
      [end, 0.05],
    ],
    lens: [
      [0, 32],
      [shore, 40],
      [union, 48],
      [street, 52],
      [foot, 48],
      [lincoln, 52],
      [bells, 50],
      [ridge, 44],
      [end, 36],
    ],
    pace: [
      [0, 260],
      [shore - 20, 150],
      [shore + 60, 100],
      [union, 92],
      [street, 100],
      [street + 60, 100],
      [foot, 80],
      [lincoln - 40, 104],
      [lincoln + 20, 76],
      [bells, 84],
      [ridge - 40, 120],
      [end, 70],
    ],
    gaze: [
      [0, shore + 40, -1286, -226, 0.75],
      [shore + 30, union + 10, -1330, -200, 0.35],
      [foot + 40, lincoln + 10, -1640, -70, 0.7],
      [lincoln + 24, bells + 40, -1663, -116, 0.75],
      [ridge - 60, end, -1997, -164, 1],
    ],
    sun: [
      [0, 262],
      [union, 268],
      [lincoln, 268],
      [bells, 262],
      [end, 250],
    ],
    low: [
      [0, 0.2],
      [union, 0.17],
      [foot, 0.12],
      [lincoln, 0.04],
      [bells, -0.06],
      [end, -0.3],
    ],
    night: [
      [0, 0.14],
      [union, 0.1],
      [foot, 0.22],
      [lincoln, 0.4],
      [bells, 0.56],
      [ridge, 0.76],
      [end, 0.88],
    ],
  })
}
export const takes: Record<string, Take> = { work: town(), skills: hill() }
// When a take first comes level with a spot on the map.
export function when(name: string, x: number, z: number, after = 0) {
  let best = 0,
    d = 1e9
  for (const { at, pos } of takes[name].keys) {
    if (at < after) continue
    const e = hypot(pos[0] - x, pos[2] - z)
    if (e < d) {
      d = e
      best = at
    }
  }
  return best
}

// The sign showing at p: an index into the take's list, or -1 before the first.
const marks = Object.fromEntries(
  Object.entries(takeSigns).map(([name, list]) => {
    let after = 0
    return [name, list.map(([, , x, z]) => (after = when(name, x, z, after)))]
  }),
)
export function passing(name: string, p: number) {
  const list = marks[name]
  if (!list) return -1
  let i = -1
  while (i < list.length - 1 && p >= list[i + 1]) i++
  return i
}
