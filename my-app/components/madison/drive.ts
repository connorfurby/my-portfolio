// One unbroken drive: State Street, Library Mall, left on East Campus Mall,
// under the museum bridge, right on University Avenue, and on to Morgridge.
// The line is laid out like a road, with straights and round corners. The
// camera then follows it at an even pace and always looks into the turn.
const { sin, cos, atan2, exp, max, min, PI, hypot, ceil, round } = Math

type Stop = {
  // Position, bearing and tilt in radians, lens, and metres per unit of time.
  x: number
  y: number
  z: number
  yaw: number
  tilt: number
  fov: number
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

const MALL = -1210,
  R = 27,
  STATE = -27,
  AVENUE = 158
export function drive(keys = 120): DriveKey[] {
  // The line on the map, one point a metre.
  const line: [number, number][] = [],
    to = (x: number, z: number) => {
      const [a, b] = line[line.length - 1],
        n = ceil(hypot(x - a, z - b))
      for (let i = 1; i <= n; i++)
        line.push([mix(a, x, i / n), mix(b, z, i / n)])
    },
    turn = (cx: number, cz: number, r: number, from: number, by: number) => {
      const n = ceil(r * Math.abs(by))
      for (let i = 1; i <= n; i++) {
        const a = from + (by * i) / n
        line.push([cx + cos(a) * r, cz + sin(a) * r])
      }
    }
  line.push([-610, -14])
  to(-905, -17.2)
  to(-1090, -21)
  to(MALL + R, STATE)
  const left = line.length
  turn(MALL + R, STATE + R, R, -PI / 2, -PI / 2)
  to(MALL, AVENUE - R)
  const right = line.length
  turn(MALL - R, AVENUE - R, R, 0, PI / 2)
  to(-1492, 156)
  to(-1640, 153)
  const last = line.length
  to(-1700, 150)
  to(-1738, 140)
  to(-1752, 114)
  const end = line.length - 1

  // Height, tilt, lens and pace, by distance down the line.
  const lake = 476
  const high = [
      [0, 47],
      [lake - 150, 31],
      [lake, 24],
      [left + 40, 20],
      [left + 100, 16.6],
      [right - 6, 17],
      [right + 70, 27],
      [last - 160, 25],
      [last + 30, 25],
      [end - 30, 31],
      [end, 52],
    ],
    tilts = [
      [0, 0.002],
      [lake - 170, -0.03],
      [lake, -0.012],
      [left, 0.012],
      [left + 90, 0.05],
      [right, 0.03],
      [right + 80, -0.012],
      [last, 0.012],
      [end - 60, 0],
      [end, -0.21],
    ],
    lens = [
      [0, 25],
      [lake - 140, 34],
      [lake, 42],
      [left, 50],
      [right + 50, 50],
      [right + 160, 42],
      [last, 43],
      [end, 44],
    ],
    paces = [
      [0, 250],
      [lake - 170, 250],
      [lake, 150],
      [left - 15, 86],
      [left + 60, 90],
      [(left + right) / 2 + 20, 112],
      [right - 5, 88],
      [right + 60, 92],
      [right + 150, 190],
      [last - 60, 140],
      [end - 30, 80],
      [end, 60],
    ]
  // Look at a point further down the road, so the view leads the turn.
  const ahead = (i: number, d: number) => line[min(end, i + d)]
  let was = -PI / 2
  const stops = line.map(([x, z], i): Stop => {
    const near = 24,
      [u, v] = ahead(i, near)
    let yaw = i > end - 4 ? was : atan2(u - x, z - v)
    // Settle on Morgridge Hall at the end.
    const done = ease(last - 130, last + 20, i)
    let hall = atan2(-1850 - x, z - 186)
    if (yaw > 0.5) yaw -= 2 * PI
    if (hall > 0.5) hall -= 2 * PI
    was = yaw
    // A glance right at Library Mall and the fountain before turning left.
    yaw += 0.26 * exp(-(((i - left + 34) / 22) ** 2))
    return {
      x,
      z,
      y: along(high, i),
      yaw: mix(yaw, hall, done),
      tilt: along(tilts, i),
      fov: along(lens, i),
      pace: along(paces, i),
    }
  })
  // Turn distance into time, then sample evenly in time.
  const clock = [0]
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      b = stops[i]
    clock.push(clock[i - 1] + hypot(b.x - a.x, b.y - a.y, b.z - a.z) / a.pace)
  }
  const total = clock[clock.length - 1],
    n = 720,
    fields = ["x", "y", "z", "yaw", "tilt", "fov"] as const
  let k = 0
  const even = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * total
    while (k < clock.length - 2 && clock[k + 1] < t) k++
    const q = min(1, (t - clock[k]) / (clock[k + 1] - clock[k]))
    return fields.map((f) => mix(stops[k][f], stops[k + 1][f], q))
  })
  // Smoothing over time rounds off every change of speed and heading, and
  // eases the start and the finish.
  const wide = 15,
    soft = (i: number, j: number) => {
      let sum = 0,
        all = 0
      for (let d = -wide * 3; d <= wide * 3; d++) {
        const w = exp(-(d * d) / (2 * wide * wide))
        sum += even[min(n, max(0, i + d))][j] * w
        all += w
      }
      return sum / all
    }
  return Array.from({ length: keys + 1 }, (_, i) => {
    const at = i / keys,
      [x, y, z, yaw, tilt, fov] = fields.map((_, j) => soft(round(at * n), j)),
      far = 100
    return {
      at,
      pos: [x, y, z],
      aim: [x + sin(yaw) * far, y + tilt * far, z - cos(yaw) * far],
      sun: mix(270, 266, at),
      low: mix(0.17, 0.08, at),
      night: 0.18 + 0.1 * ease(0.75, 1, at),
      fov,
    }
  })
}
