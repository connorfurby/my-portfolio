// The two long takes. The first leaves the Capitol, runs the length of State
// Street, crosses Library Mall, turns left on East Campus Mall, right on
// University, left on Randall and right through the arch into Camp Randall.
// The second walks Langdon Street past the fraternity and sorority houses, cuts
// through Alumni Park to the Terrace, climbs Bascom Hill, and passes the
// Carillon and the Observatory on the way down to the Bakke, and goes inside.
// Each line is laid out like a road, with straights and round corners. Distance
// becomes time through a table of paces, in metres of travel per screen of
// scrolling, and everything is then smoothed together.
import { floorAt, LIFT } from "./ground"
import { turns as observatory } from "./hill"
import { langdon } from "./langdon"
import {
  DOOR,
  ENTRY,
  homeEye,
  homeward,
  inRoom,
  lakePath,
  STAIR,
  WINDOW,
} from "./dorm"
import { boards } from "./spots"
import { march } from "./randall"
import { stateLine } from "./mall"
import { SLOPE } from "./avenue"
import { HEART, levels, room } from "./morgridge"
import { views, type View } from "./places"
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
export type Take = {
  keys: DriveKey[]
  screens: number
  marks: number[][]
  // When it stands in front of each board: from, until.
  stays: Record<string, [number, number]>
}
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
export { floorAt }

class Line {
  at: P2[]
  // Points per metre. Indoors needs more of them.
  fine = 1
  constructor(x: number, z: number) {
    this.at = [[x, z]]
  }
  to(x: number, z: number) {
    const [a, b] = this.at[this.at.length - 1],
      n = ceil(hypot(x - a, z - b) * this.fine)
    for (let i = 1; i <= n; i++)
      this.at.push([mix(a, x, i / n), mix(b, z, i / n)])
    return this
  }
  // A round corner: centre, radius, starting angle, and how far to sweep.
  turn(cx: number, cz: number, r: number, from: number, by: number) {
    const n = ceil(r * abs(by) * this.fine)
    for (let i = 1; i <= n; i++) {
      const a = from + (by * i) / n
      this.at.push([cx + cos(a) * r, cz + sin(a) * r])
    }
    return this
  }
  // Straight runs through a list of corners, each rounded by its own radius.
  through(...pts: [number, number, number?][]) {
    pts.forEach(([x, z, r = 0], i) => {
      const next = pts[i + 1]
      if (!r || !next) return void this.to(x, z)
      const [a, b] = this.at[this.at.length - 1],
        l = hypot(x - a, z - b),
        m = hypot(next[0] - x, next[1] - z),
        u: P2 = [(x - a) / l, (z - b) / l],
        v: P2 = [(next[0] - x) / m, (next[1] - z) / m],
        half = Math.acos(max(-1, min(1, u[0] * v[0] + u[1] * v[1]))) / 2,
        // Which way it bends.
        side = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : -1,
        cut = r * Math.tan(half),
        sx = x - u[0] * cut,
        sz = z - u[1] * cut,
        cx = sx - u[1] * r * side,
        cz = sz + u[0] * r * side
      this.to(sx, sz)
      this.turn(cx, cz, r, atan2(sz - cz, sx - cx), half * 2 * side)
    })
    return this
  }
  // The point nearest a spot, looking only past a given one.
  find(x: number, z: number, after = 0) {
    let best = after
    const far = (i: number) => hypot(this.at[i][0] - x, this.at[i][1] - z)
    for (let i = after; i < this.at.length; i++)
      if (far(i) < far(best)) best = i
    return best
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
  // A sixth value sets how long the turn toward it takes.
  gaze?: [number, number, number, number, number, number?][]
  // Which way it faces on tight corners, whatever the line does: point on the
  // line, and degrees clockwise from north.
  face?: Table
  views: View[]
  // How far down the line it looks when there is nothing to look at.
  ahead?: Table
  // Stretches that take a set number of screens, whatever the distance.
  spans?: [from: number, to: number, screens: number][]
  keys: number
  smooth: number
  turn: number
  // The take starts already moving.
  rolling?: boolean
  bearing?: number
}
function film(p: Plan): Take {
  const line = p.line.at.map(([x, z]) => [x, z]),
    end = line.length - 1,
    lead = (i: number) => round(p.ahead ? along(p.ahead, i) : 24)
  // Where on the line each subject is watched, worked out from the subject.
  let after = 0
  const shots = p.views.map((v) => {
    let best = after,
      d = 1e9
    for (let i = after; i <= end; i++) {
      const [vx, vz] = v.via ?? v.at,
        e = hypot(line[i][0] - vx, line[i][1] - vz)
      if (e < d) {
        d = e
        best = i
      }
      // A line can come back past the same spot. The first time is the one.
      if (d < 6 && e > d + 12) break
    }
    const from = max(after, best - v.from),
      until = min(end, max(from + 1, best - v.until))
    after = until
    return { ...v, from, until, by: best }
  })
  // Drift to the far side of the street for a better angle. Every line that
  // does this runs west, so aside is simply north or south.
  const drift = line.map((_, i) => {
    let sum = 0
    for (const v of shots)
      if (v.aside)
        sum +=
          v.aside *
          ease(v.from - 26, v.from + 8, i) *
          (1 - ease(v.until - 6, v.until + 28, i))
    return max(-3.2, min(3.2, sum))
  })
  drift.forEach((d, i) => (line[i][1] += d))
  let was = p.bearing ?? 0
  const near = (yaw: number) => {
    while (yaw - was > PI) yaw -= 2 * PI
    while (yaw - was < -PI) yaw += 2 * PI
    return yaw
  }
  let wound: number | undefined
  const stops = line.map(([x, z], i): Stop => {
    const [u, v] = line[min(end, i + lead(i))]
    if (i < end - 4) was = near(atan2(u - x, z - v))
    let yaw = was,
      tilt = along(p.tilt, i),
      pace = along(p.pace, i),
      fov = along(p.lens, i)
    const sea = p.sea ? along(p.sea, i) : 0
    let y = along(p.high, i) + (1 - sea) * floorAt(x, z)
    // Level with a board, and through its lens, by the time it stops there.
    for (const { board: b, from, by } of shots) {
      if (!b) continue
      const w =
        ease(from, by - b.still, i) *
        (by + b.still >= end
          ? 1
          : 1 - ease(by + b.still, by + b.still + b.out, i))
      y = mix(y, b.eye, w)
      fov = mix(fov, b.lens, w)
    }
    for (const [a, b, gx, gz, k, over = 60] of p.gaze ?? []) {
      const span = min(over, (b - a) / 2),
        w = ease(a, a + span, i) * (b >= end ? 1 : 1 - ease(b - span, b, i)) * k
      if (w > 0) yaw = mix(yaw, near(atan2(gx - x, z - gz)), w)
    }
    // The head picks its own way round, so a doorway never sets it spinning.
    const held =
      p.face && i >= p.face[0][0] && i <= p.face[p.face.length - 1][0]
    if (held) {
      wound ??= near(p.face![0][1] * (PI / 180)) - p.face![0][1] * (PI / 180)
      yaw = was = along(p.face!, i) * (PI / 180) + wound
    }
    for (const s of shots) {
      if (s.loose || i < s.from || i >= s.until) continue
      const [gx, gz] = s.at,
        far = hypot(gx - x, gz - z),
        aim = near(atan2(gx - x, z - gz))
      if (!held) yaw = aim
      tilt = max(
        s.low ?? -0.8,
        min(
          0.5,
          s.board
            ? (s.board.at[1] - y) / max(1, far)
            : (floorAt(gx, gz) + s.high * LIFT - y) / max(8, far),
        ),
      )
      if (!s.board) pace = (s.until - s.from) / (s.hold * 0.86)
    }
    return {
      x,
      z,
      y,
      yaw,
      tilt,
      fov,
      sun: along(p.sun, i),
      low: along(p.low, i),
      night: along(p.night, i),
      pace,
    }
  })
  // Boards are timed in screens, on the way in and in front of them.
  const spans = [
    ...shots.flatMap(({ board: b, from, by }) =>
      b
        ? [
            [
              min(by - b.still, end - 2 * b.still),
              min(by + b.still, end),
              b.stay,
            ],
            [from, min(by - b.still, end - 2 * b.still), b.lead],
            [by + b.still, by + b.still + b.out, b.lead * 0.8],
          ]
        : [],
    ),
    ...(p.spans ?? []),
  ]
  const clock = [0]
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      b = stops[i]
    const set = spans.find(([from, to]) => i > from && i <= to)
    clock.push(
      clock[i - 1] +
        (set
          ? set[2] / (set[1] - set[0])
          : hypot(b.x - a.x, b.y - a.y, b.z - a.z) / a.pace),
    )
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
  // The head turns slower than the line does.
  const wides = fields.map(
    (f) => ((f === "yaw" || f === "tilt" ? p.turn : p.smooth) / total) * n,
  )
  const get = (i: number, j: number) =>
    i < 0
      ? p.rolling
        ? 2 * even[0][j] - even[min(n, -i)][j]
        : even[0][j]
      : even[min(n, i)][j]
  const soft = (i: number, j: number) => {
    let sum = 0,
      all = 0
    const wide = wides[j],
      reach = ceil(wide * 3)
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
  const stays: Take["stays"] = {}
  for (const { board: b, by } of shots)
    if (b)
      stays[b.id] = [
        clock[min(by - b.still, end - 2 * b.still)] / total,
        // The head has started to turn a little before the feet do.
        (clock[min(by + b.still, end)] - (by + b.still < end ? 0.5 : 0)) /
          total,
      ]
  return {
    keys,
    screens: total,
    stays,
    // A sign comes up as the camera starts to settle on its subject.
    marks: shots.map((v, i) => [
      (clock[v.from] + 0.06) / total,
      i === shots.length - 1 ? 2 : (clock[v.until] + 0.16) / total,
    ]),
  }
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
  // Left off the avenue, under the overhang and in through the glass doors of
  // Morgridge Hall. Once around the heart, up seven floors and back down, then
  // out the far side onto Orchard Street.
  const [ax, az] = room(112, -19.2),
    [dx, dz] = room(66.8, 10),
    [bx, bz] = room(42, 27),
    [cx, cz] = room(...HEART),
    spin = 5,
    first = -107.5 * (PI / 180) + SLOPE,
    sweep = -385.5 * (PI / 180)
  l.through(
    [ax, az, 40],
    [bx, bz, 16],
    [cx + cos(first) * spin, cz + sin(first) * spin],
  )
  const inside = l.length
  l.turn(cx, cz, spin, first, sweep)
  const down = l.length
  // Along Johnson Street, past the front of Union South, and left on Randall.
  l.through(
    [...room(20, 41.5), 5],
    [...room(8.9, 43.5), 2],
    [...room(3.4, 53), 4],
    [...room(-1, 58), 5],
    [...room(-9, 64), 10],
    [-1899, 264, 18],
    [RANDALL, 216, 22],
    [RANDALL, DAYTON - 24],
  )
  const doors = l.find(dx, dz, hall),
    out = l.find(...room(-1, 58), down),
    south = l.find(RANDALL, 244, down),
    // Eye height above the street for a height above the first floor.
    eye = (y: number) => 0.44 + y * 1.3,
    crown = eye(levels[6] + 2.7)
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
  const whistle = l.length
  // Then up over the players to the video board.
  l.through([-2315, 556, 10], [-2295.8, 580.7], [-2295, 582.4])
  const end = l.length
  return film({
    line: l,
    keys: 400,
    smooth: 0.17,
    turn: 0.24,
    rolling: true,
    views: views.work,
    spans: [
      [inside, inside + 15, 2.3],
      [inside + 15, inside + 20, 1.5],
      [inside + 20, down, 2.1],
    ],
    ahead: [
      [0, 24],
      [doors - 30, 24],
      [inside - 6, 5],
      [down, 5],
      [out + 14, 22],
      [end, 24],
    ],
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
      [hall + 90, 12],
      [doors - 6, eye(2.5)],
      [inside - 2, eye(2.3)],
      [inside + 16, crown],
      [inside + 20, crown],
      [down - 1, eye(2.4)],
      [out + 4, eye(2.3)],
      [out + 40, 9],
      [south, 12],
      [south + 60, 13],
      [west - 60, 13],
      [west, 9],
      [door + 4, 5.9],
      [door + 30, 6],
      [walk, 15],
      [rim - 30, 70],
      [rim + 6, 64],
      [pocket, 9.5],
      [pocket + 26, 7.5],
      [whistle, 6.5],
      [end, 20],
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
      [doors, 0.06],
      [inside, 0.42],
      [inside + 5, 0.5],
      [inside + 10, 0.72],
      [inside + 13, 0],
      [inside + 16, -2.1],
      [inside + 20, -2.1],
      [inside + 23, -0.9],
      [inside + 28, -0.3],
      [down, 0.05],
      [out, 0.02],
      [south, 0.03],
      [south + 90, 0.02],
      [door, 0.08],
      [walk, 0.03],
      [rim - 30, -0.14],
      [rim + 14, -0.09],
      [pocket - 8, -0.1],
      [pocket + 20, 0.03],
      [whistle, -0.02],
      [end, 0.1],
    ],
    lens: [
      [0, 34],
      [270, 34],
      [top + 60, 44],
      [top + 200, 52],
      [right + 50, 50],
      [right + 160, 43],
      [hall, 43],
      [doors - 20, 50],
      [inside, 60],
      [down, 60],
      [out + 20, 50],
      [south, 48],
      [door, 52],
      [walk, 48],
      [rim, 52],
      [pocket, 52],
      [whistle, 42],
      [end, 30],
    ],
    // Between subjects. Each view sets its own pace.
    pace: [
      [0, 520],
      [260, 400],
      [top, 280],
      [top + 160, 260],
      [lake, 180],
      [left - 15, 104],
      [left + 60, 110],
      [right - 5, 104],
      [right + 60, 160],
      [right + 170, 300],
      [hall, 240],
      [doors - 30, 70],
      [doors, 36],
      [inside, 24],
      [inside + 14, 20],
      [inside + 18, 7],
      [inside + 22, 20],
      [down, 24],
      [out, 34],
      [out + 30, 80],
      [south - 30, 80],
      [south + 20, 110],
      [south + 50, 150],
      [west, 96],
      [door + 10, 100],
      [walk, 170],
      [rim - 20, 96],
      [rim + 14, 64],
      [pocket - 12, 48],
      [pocket + 2, 17],
      [pocket + 12, 34],
      [whistle - 10, 34],
      [whistle, 9],
      [whistle + 6, 14],
      [end, 9],
    ],
    gaze: [
      // Straight down the street from the very first frame.
      [-200, top + 20, -560, -12, 1],
      // In toward the middle of the atrium, all the way up and down.
      [inside - 8, down + 4, cx, cz, 1, 9],
      // The end zone.
      [rim - 30, whistle + 8, -2317, 590, 1, 26],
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
      [south - 40, 0.44],
      [south, 0.46],
      [door, 0.6],
      [rim, 0.92],
      [end, 1],
    ],
  })
}

// ---------------------------------------- Langdon Street to the Observatory
export function hill(): Take {
  // In over the Edgewater, then down the middle of Langdon.
  const l = new Line(-350, -550)
  for (const [x, z] of langdon.slice(0, -1)) l.to(x, z)
  const lake = l.length
  // Right into Alumni Park between the Red Gym and the Union, down to the
  // water, then left along the Terrace.
  l.to(-1157, -125.5)
  const gym = l.length
  l.turn(-1157, -147, 21.5, PI / 2, PI / 2)
  l.to(-1179.5, -232)
  const shore = l.length
  l.turn(-1201.5, -232, 22, 0, -PI / 2)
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
  l.to(-1760, -146).to(-1788, -161).to(-1836, -192)
  const ridge = l.length
  l.to(-1868, -205).to(-1932, -210).to(-2002, -203)
  const dome = l.length
  // Down the far side of the hill and out along Observatory Drive.
  for (const [x, z] of observatory) if (x < -2040 && x > -2440) l.to(x, z)
  // Right at the courts, up the path between Cole and Leopold, and into the
  // Kronshage courtyard.
  l.to(-2445, -196.6)
  const cut = l.length
  l.through([-2471.6, -197.4, 15], ...homeward, [STAIR.down, -369])
  const court = l.find(-2513.5, -376.6, cut),
    lawn = l.length
  // In through the right-hand door, around the stair, and along to the room.
  l.fine = 4
  l.to(STAIR.down, STAIR.foot)
  const well = (STAIR.up + STAIR.down) / 2,
    half = (STAIR.down - STAIR.up) / 2,
    porch = l.find(...ENTRY, lawn),
    first = l.length
  l.turn(well, STAIR.foot, half, 0, PI)
  l.to(STAIR.up, STAIR.head)
  const landing = l.length
  l.turn(well, STAIR.head, half, PI, PI)
  l.to(STAIR.down, -361.6)
  const second = l.length
  l.through([STAIR.down, -360, 0.7], [DOOR, -360, 0.7], [DOOR, -363])
  // Straight in to the television, over to the desk, and back to the window.
  const cosy = l.length
  l.to(...inRoom(-2542.83, -354.83))
  const seen = l.length
  l.through(
    [...inRoom(-2542.3, -355.35), 0.2],
    [...inRoom(-2541, -355.3), 0.5],
    inRoom(-2539.95, -354.8),
    [...inRoom(-2540.55, -354.9), 0.1],
    [WINDOW.x, WINDOW.z],
  )
  const sill = l.length,
    door = l.find(DOOR, -360, second),
    typing = l.find(...inRoom(-2539.95, -354.8), seen)
  l.to(WINDOW.x, WINDOW.z - 2)
  l.fine = 1
  // Over the roofs to the Lakeshore Path, around the point, down Willow Drive.
  l.through(
    [WINDOW.x, -377, 7],
    [-2558, -391, 13],
    [-2586, -406.6, 12],
    ...lakePath
      .slice(3, -1)
      .map(([x, z]): [number, number, number] => [x, z, 14]),
    [-2847, -451, 10],
    [-2809, -421, 14],
    [-2819, -364, 24],
    [-2796, -288, 24],
    [-2795, -203.5, 15],
    [-2939, -204],
  )
  const roof = l.find(-2556, -389, sill),
    lakeside = l.find(-2604.6, -407.9, sill),
    point = l.find(-2805, -492, lakeside),
    bend = l.find(-2809, -421, point),
    drive = l.find(-2795, -218, bend)
  const plaza = l.length
  // Right across the plaza and in through the doors of the Bakke.
  l.turn(-2939, -230, 26, PI / 2, PI / 2)
  l.to(-2965, -256)
  const lobby = l.length
  // Left into the atrium, once around the stair on the way up.
  l.turn(-2977, -256, 12, 0, -PI / 2)
  l.to(-2999, -268)
  const climb = l.length
  l.turn(-2999, -277.5, 9.5, PI / 2, PI * 0.62)
  l.through(
    [-3003, -283, 3],
    [-2992, -284.6],
    [-2984, -286.4, 6],
    [-2965, -287, 6],
    [-2938, -295],
  )
  const courts = l.length
  // Over the courts, down onto the ice, and through to the pool.
  l.to(-2868, -296)
  l.turn(-2868, -284, 12, -PI / 2, PI / 2)
  l.to(-2856, -272)
  const ice = l.length
  l.turn(-2868, -272, 12, 0, PI / 2)
  l.to(-2906, -260)
  l.turn(-2906, -272, 12, PI / 2, PI / 2)
  l.to(-2918, -292)
  const end = l.length,
    corner = 134
  return film({
    line: l,
    keys: 900,
    smooth: 0.17,
    turn: 0.24,
    bearing: -2.35,
    views: views.skills,
    // Half a turn at the foot of the stair, a glance back down the flight at the
    // top, and never the long way round.
    face: [
      [porch, 180],
      [first - 3, 180],
      [first + 16, 360],
      [landing - 1, 360],
      [landing + 19, 494],
      [second - 4, 488],
      [second + 6, 452],
      [door - 8, 450],
      [door + 5, 360],
      [cosy + 1, 360],
      [seen - 1, 450],
      [seen + 2, 450],
      [typing - 2, 270],
      [typing + 1, 270],
      [sill - 1, 360],
      [sill + 5, 360],
    ],
    spans: [
      [first - 3, first + 16, 2.3],
      [landing - 1, landing + 19, 2],
      [second - 4, second + 6, 0.8],
      [door - 8, door + 5, 1.5],
    ],
    // Indoors it only looks a step or two ahead.
    ahead: [
      [0, 24],
      [court, 14],
      [porch - 14, 10],
      [porch, 6],
      [first, 4],
      [cosy, 2],
      [seen, 3],
      [sill, 6],
      [sill + 8, 6],
      [sill + 30, 16],
      [lakeside, 24],
    ],
    high: [
      [0, 44],
      [70, 21],
      [corner + 20, 8],
      [corner + 440, 7.4],
      [corner + 500, 7],
      [lake, 7.6],
      [gym, 8],
      [gym + 60, 11],
      [shore + 34, 19],
      [union, 19],
      [street, 17],
      [street + 80, 13],
      [foot + 20, 10],
      [lincoln - 30, 9],
      [lincoln + 50, 12],
      [bells, 14],
      [bells + 90, 15],
      [ridge, 17],
      [dome, 19],
      [dome + 150, 14],
      [cut - 90, 8],
      [cut, 7],
      [cut + 60, 14.6],
      [court - 60, 11.4],
      [court, 8.4],
      [lawn, homeEye(2.1)],
      [porch, homeEye(2.05)],
      [porch + 12, homeEye(2.05)],
      [first, homeEye(2.8)],
      [first + 14, homeEye(2.9)],
      [landing, homeEye(4.5)],
      [landing + 12, homeEye(4.6)],
      [second, homeEye(6.3)],
      [cosy, homeEye(6.24)],
      [seen, homeEye(6.24)],
      [sill, homeEye(6.1)],
      [sill + 16, homeEye(6.3)],
      [roof, 27],
      [lakeside - 12, 24],
      [lakeside + 50, 9],
      [point, 9],
      [bend, 13],
      [drive - 40, 17],
      [drive + 26, 6.4],
      [plaza - 60, 8.4],
      [plaza, 6],
      [lobby - 18, 0.3],
      [lobby + 6, 0.2],
      [climb, 5.2],
      [climb + 22, 15],
      [climb + 34, 16.4],
      [climb + 48, 20.4],
      [courts + 60, 20.4],
      [ice - 14, 18.6],
      [ice + 20, 6.4],
      [end - 26, 2.8],
      [end, 2.4],
    ],
    sea: [
      [0, 0],
      [gym + 60, 0],
      [shore + 34, 1],
      [union - 20, 1],
      [street, 0],
      [cut, 0],
      [cut + 60, 1],
      [drive - 40, 1],
      [drive + 26, 0],
      [end, 0],
    ],
    tilt: [
      [0, -0.2],
      [80, -0.12],
      [corner + 20, 0],
      [lake, 0.02],
      [gym + 40, 0.01],
      [shore, -0.03],
      [union, 0.02],
      [foot, 0.05],
      [foot + 90, 0.1],
      [lincoln, 0.14],
      [lincoln + 60, 0.12],
      [bells + 10, 0.1],
      [bells + 50, 0.02],
      [ridge, 0.03],
      [dome + 60, -0.02],
      [dome + 200, 0],
      [court, 0],
      [porch, 0.03],
      [first, -0.02],
      [first + 16, 0.16],
      [landing, 0.1],
      [landing + 12, 0.14],
      [second, -0.04],
      [cosy, -0.12],
      [seen, -0.1],
      [sill, -0.02],
      [roof - 8, -0.24],
      [lakeside, -0.12],
      [lakeside + 60, 0],
      [plaza, 0.06],
      [lobby, 0.04],
      [climb, 0.08],
      [courts, -0.1],
      [ice, -0.2],
      [end - 30, 0],
      [end, 0.02],
    ],
    lens: [
      [0, 40],
      [corner, 50],
      [gym, 52],
      [union, 48],
      [street, 52],
      [foot, 48],
      [lincoln, 52],
      [bells, 50],
      [ridge, 44],
      [dome, 46],
      [court, 50],
      [porch, 60],
      [cosy, 62],
      [seen, 62],
      [sill + 10, 54],
      [lakeside, 48],
      [plaza, 50],
      [lobby, 58],
      [end, 58],
    ],
    pace: [
      [0, 130],
      [corner, 70],
      [corner + 455, 70],
      [corner + 474, 34],
      [corner + 498, 60],
      [lake, 80],
      [gym, 74],
      [shore - 30, 60],
      [shore + 24, 30],
      [union, 100],
      [foot, 90],
      [lincoln - 40, 120],
      [bells, 90],
      [bells + 60, 170],
      [ridge, 120],
      [dome, 130],
      [dome + 200, 260],
      [cut - 60, 200],
      [cut + 10, 90],
      [court - 50, 80],
      [court, 46],
      [lawn - 4, 22],
      [porch, 7],
      [first, 5.6],
      [second, 5.6],
      [cosy, 4],
      [seen, 4],
      [sill, 9],
      [sill + 14, 26],
      [roof, 60],
      [lakeside, 90],
      [lakeside + 90, 130],
      [point, 90],
      [bend, 100],
      [drive - 50, 150],
      [plaza - 90, 150],
      [plaza, 62],
      [lobby, 26],
      [climb + 30, 24],
      [courts, 34],
      [ice, 34],
      [end - 18, 46],
      [end, 40],
    ],
    sun: [
      [0, 246],
      [lake, 262],
      [union, 268],
      [lincoln, 268],
      [bells, 262],
      [ridge, 252],
      [cut, 262],
      [lakeside, 292],
      [drive, 262],
      [end, 262],
    ],
    low: [
      [0, 0.24],
      [lake, 0.19],
      [union, 0.17],
      [foot, 0.12],
      [lincoln, 0.04],
      [bells, -0.06],
      [ridge, -0.24],
      [end, -0.3],
    ],
    night: [
      [0, 0.02],
      [union, 0.1],
      [foot, 0.22],
      [lincoln, 0.4],
      [bells, 0.56],
      [ridge, 0.76],
      [dome, 0.88],
      [end, 0.88],
    ],
  })
}
// ------------------------------------------------ over the lake to the raft
export function lake(): Take {
  const [dx, dz] = boards.find((b) => b.id === "contact")!.stand
  const l = new Line(-1520, -700)
  l.through(
    [-1250, -600, 90],
    [-960, -700, 120],
    [dx, dz],
    [dx - 40, dz - 40, 30],
    [dx - 150, dz - 210],
  )
  const end = l.length,
    moor = l.find(dx, dz)
  return film({
    line: l,
    keys: 160,
    smooth: 0.17,
    turn: 0.22,
    views: views.contact,
    bearing: 1.9,
    // Lady Liberty when the lake is frozen, and the Terrace when it isn't.
    gaze: [[0, 330, -1086, -446, 0.85, 90]],
    // Backing up and away, with the whole skyline ahead.
    face: [
      [moor + 1, 109],
      [moor + 14, 112],
      [moor + 80, 142],
      [end, 142],
    ],
    high: [
      [0, 74],
      [230, 22],
      [420, 12],
      [moor + 10, 9],
      [end, 62],
    ],
    sea: [
      [0, 1],
      [end, 1],
    ],
    tilt: [
      [0, -0.1],
      [230, -0.01],
      [end, 0.015],
    ],
    lens: [
      [0, 36],
      [230, 36],
      [moor, 44],
      [end, 24],
    ],
    pace: [
      [0, 170],
      [230, 150],
      [moor, 60],
      [end, 90],
    ],
    sun: [
      [0, 122],
      [end, 128],
    ],
    low: [
      [0, 0.2],
      [end, 0.19],
    ],
    night: [
      [0, 0.3],
      [end, 0.02],
    ],
  })
}
export const takes: Record<string, Take> = {
  work: town(),
  skills: hill(),
  contact: lake(),
}
// How squarely a ride is stopped at a board: which one, and how much.
export function reading(name: string, p: number) {
  const { stays, screens } = takes[name] ?? {}
  if (!stays) return null
  for (const [id, [a, b]] of Object.entries(stays)) {
    const lead = 0.62 / screens,
      k =
        ease(a - lead, a + lead * 0.1, p) *
        (1 - ease(b - lead * 0.1, b + lead, p))
    if (k > 0) return { id, k: b > 0.995 ? ease(a - lead, a, p) : k }
  }
  return null
}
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

// The sign showing at p: an index into the take's list, -1 before the first,
// and -3 between subjects.
export function passing(name: string, p: number) {
  const list = takes[name]?.marks ?? []
  if (!list.length || p < list[0][0]) return -1
  for (let i = list.length - 1; i >= 0; i--)
    if (p >= list[i][0]) return p < list[i][1] ? i : -3
  return -3
}

// Whether a take is at one of its subjects, or just short of one, or some
// screens past it.
export function around(
  name: string,
  i: number,
  p: number,
  slack: number,
  early: number,
) {
  const { marks, screens } = takes[name],
    more = slack / screens
  return p > marks[i][0] - more * early && p < marks[i][1] + more
}
