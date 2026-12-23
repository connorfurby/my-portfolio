// Morgridge Hall, 1205 University Avenue, outside and in. The outline, the
// doors and the shape of the atrium follow the architects' floor plans and
// section, and the materials follow photos: maple panels full of holes that
// ripple around every floor, a white stair that crosses from side to side,
// green walls, and a skylight of triangles seven floors up. The openings are
// lined up a little better than the real ones, so a camera can rise through
// all of them.
import { letterW } from "./glyphs"
import { middle, SLOPE, tools, type Cell, type Kit } from "./avenue"
const { sin, cos, max, min, PI, hypot, round, abs, atan2, floor } = Math
type P2 = [number, number]
type P3 = [number, number, number]
// Where the model stands, and the world height of its first floor.
const X0 = -1877,
  Z0 = middle(X0) + 19.5
export const FLOOR = 11.1
// Metres above the first floor, one for each level, then the ceiling.
export const levels = [0, 6.4, 12.8, 17.1, 21.4, 25.7, 30, 34.2]
export const storey = (n: number) => FLOOR + levels[n - 1] * 1.3
// From the building's own metres to the map.
export const room = (u: number, v: number): P2 => [
  X0 + u * cos(SLOPE) - v * sin(SLOPE),
  Z0 + u * sin(SLOPE) + v * cos(SLOPE),
]
export const HEART: P2 = [30, 36]
export const inMorgridge = (x: number, z: number) =>
  x > X0 - 4 && x < X0 + 92 && z > Z0 - 2 && z < Z0 + 98
const INSIDE = 4,
  MAPLE = 5,
  CARPET = 6,
  LEAF = 7
// The two outlines: the glassy base, and the wider floors it holds up.
export const base: P2[] = [
    [0, 13],
    [16.5, 2],
    [60.7, 2],
    [74.4, 22],
    [43.2, 45],
    [43.2, 94],
    [0, 94],
  ],
  upper: P2[] = [
    [0, 2],
    [77, 2],
    [88, 16],
    [43, 49],
    [43, 94],
    [0, 94],
  ]
// Cuts corners, so an outline ripples instead of folding.
const soften = (pts: P2[], times = 2): P2[] => {
  for (let k = 0; k < times; k++)
    pts = pts.flatMap(([a, b], i): P2[] => {
      const [c, d] = pts[(i + 1) % pts.length]
      return [
        [a * 0.75 + c * 0.25, b * 0.75 + d * 0.25],
        [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75],
      ]
    })
  return pts
}
// The opening in each floor, from the second to the seventh.
const wells: P2[][] = (
  [
    [
      [19, 29],
      [33, 24],
      [48, 28],
      [49, 43],
      [43, 51],
      [30, 51],
      [19, 45],
    ],
    [
      [18.4, 30],
      [30, 24.4],
      [43.6, 26],
      [45, 40],
      [35, 50.4],
      [23, 49.6],
      [17.6, 41],
    ],
    [
      [18, 31.4],
      [28, 25],
      [42.6, 24.6],
      [42.6, 38.6],
      [33, 49],
      [23, 48.4],
      [17.4, 43],
    ],
    [
      [17, 31],
      [30, 24.2],
      [42, 25.6],
      [43.4, 37],
      [32.4, 47.8],
      [22.6, 48],
      [17.6, 42],
    ],
    [
      [18, 32.6],
      [28.6, 24.6],
      [42.4, 24.8],
      [42, 37],
      [32, 47.4],
      [23.8, 47],
      [17.4, 42.6],
    ],
    [
      [18, 32],
      [29.5, 25],
      [41.5, 25.5],
      [41.5, 36.5],
      [31.5, 46.5],
      [23.5, 46.5],
      [18, 42],
    ],
  ] as P2[][]
).map((w) => soften(w))
// The second floor stops at the glass, so its opening has to as well: there is
// always a walk at least this wide around it.
const WALK = 3.6
// How far a line from the middle of the heart runs before it meets an outline.
const reach = (pts: P2[], a: number) => {
  const c = cos(a),
    s = sin(a),
    [hx, hz] = HEART
  let best = 1e9
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[(i + 1) % pts.length],
      ex = bx - ax,
      ez = bz - az,
      den = c * ez - s * ex
    if (abs(den) < 1e-9) continue
    const t = ((ax - hx) * ez - (az - hz) * ex) / den,
      q = ((ax - hx) * s - (az - hz) * c) / den
    if (t > 0 && q >= -1e-6 && q <= 1 + 1e-6) best = min(best, t)
  }
  return best
}
wells[0] = wells[0].map(([u, v]): P2 => {
  const a = atan2(v - HEART[1], u - HEART[0]),
    r = min(hypot(u - HEART[0], v - HEART[1]), reach(base, a) - WALK)
  return [HEART[0] + cos(a) * r, HEART[1] + sin(a) * r]
})
// A spot on a balcony: which floor, which way from the middle, how far back.
export const balcony = (level: number, a: number, back: number): P2 => {
  const r = reach(wells[level - 2], a) + back
  return [HEART[0] + cos(a) * r, HEART[1] + sin(a) * r]
}
// Tables with people at them: across, down, level.
export const tables: [number, number, number][] = [
  [37, 41, 1],
  [41, 38, 1],
  [36, 46, 1],
  [41.4, 43.4, 1],
  [31.4, 47.4, 1],
  [6, 64, 1],
  [11, 66, 1],
  [46, 13, 1],
  [58, 7, 1],
  ...[2, 3, 4, 5, 6, 7].flatMap((level) =>
    [0.35, 1.5, 2.5, 3.3, 4.1, 5.2].map((a, i): [number, number, number] => {
      const [u, v] = balcony(level, a + level * 0.23, 2.7 + (i % 2) * 0.5)
      return [u, v, level]
    }),
  ),
]
// Flights of the ribbon stair: from, to, and the level each one leaves. Both
// ends rest on the rim of a floor, so none of them hangs in the air.
const rim = (level: number, a: number): P2 => balcony(level, a, 0.35)
export const flights: [P2, P2, number][] = [
  [[27, 46.4], rim(2, 0.8), 1],
  [rim(2, 0.35), rim(3, 1.32), 2],
  [rim(3, 2.55), rim(4, 3.5), 3],
  [rim(4, 4.55), rim(5, 5.55), 4],
  [rim(5, 2.55), rim(6, 3.45), 5],
  [rim(6, 4.6), rim(7, 5.6), 6],
]
// Where the ribbon opens to let a stair through: [angle, half width].
const gaps = (level: number): [number, number][] =>
  flights.flatMap(([a, b, from]): [number, number][] => {
    const end = from === level ? a : from + 1 === level ? b : null
    if (!end || (from === 1 && end === a)) return []
    const u = end[0] - HEART[0],
      v = end[1] - HEART[1]
    return [[(atan2(v, u) + PI * 2) % (PI * 2), 1.75 / hypot(u, v)]]
  })

export function buildMorgridge(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, quad, box, ring } = k
  const { pick, sign, lamp, wall: bays } = tools(k)
  k.place(X0, Z0, SLOPE, FLOOR)
  const tan = 0xc49468,
    char = 0x39345a,
    blue = 0x4f86b8,
    navy = 0x2f4f86,
    maple = [0xd6b277, 0xcfa96c, 0xdcba82, 0xc9a266],
    white = 0xe8dccb,
    soffit = 0xe2dbec,
    steel = 0x9a96a8,
    slate = 0x5b586a,
    oak = 0xb07a42,
    frame = 0x4a4860
  const wall = (
    [a, b]: P2,
    [c, d]: P2,
    y0: number,
    y1: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) =>
    quad(
      [a, y0, b],
      [c, y0, d],
      [c, y1, d],
      [a, y1, b],
      rgb,
      kind,
      glow,
      hypot(c - a, d - b),
      y1 - y0,
    )
  const prop = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => box(x, y, z, w, h, d, rgb, rgb, kind, glow)
  const flat = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], rgb, kind, glow)
  const lid = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], rgb, kind, glow)
  // Glass you can see through: frames and nothing between them.
  const mullions = (a: P2, b: P2, y0: number, y1: number, gap = 2) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]),
      n = max(1, round(l / gap)),
      rows = max(1, round((y1 - y0) / 1.9)),
      dx = (b[0] - a[0]) / l,
      dz = (b[1] - a[1]) / l
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n,
        z = a[1] + ((b[1] - a[1]) * i) / n
      prop(x, y0, z, 0.15, y1 - y0, 0.15, frame)
    }
    for (let j = 0; j <= rows; j++) {
      const y = y0 + ((y1 - y0) * j) / rows
      for (const q of [-0.07, 0.07])
        wall(
          [a[0] - dz * q, a[1] + dx * q],
          [b[0] - dz * q, b[1] + dx * q],
          y - 0.07,
          y + 0.07,
          frame,
        )
    }
  }
  const [hx, hz] = HEART
  const around = (a: number, r: number): P2 => [
    hx + cos(a) * r,
    hz + sin(a) * r,
  ]
  // A floor with a hole in it, seen from above and below.
  const deck = (
    hole: P2[] | null,
    edge: P2[],
    y: number,
    top: Cell | null,
    under: Cell | null,
  ) => {
    const cuts = Array.from({ length: 72 }, (_, i) => (i / 72) * PI * 2)
    for (const pts of hole ? [edge, hole] : [edge])
      for (const [u, v] of pts)
        cuts.push((atan2(v - hz, u - hx) + PI * 2) % (PI * 2))
    cuts.sort((a, b) => a - b)
    cuts.forEach((a, i) => {
      const b = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + PI * 2
      if (b - a < 1e-5) return
      const p = (t: number, pts: P2[] | null, y: number, e: number): P3 => {
        const [u, v] = around(t, pts ? reach(pts, t + e) : 0)
        return [u, y, v]
      }
      const e = min(1e-6, (b - a) / 4)
      const [A, B, C, D] = [
        p(a, hole, y, e),
        p(b, hole, y, -e),
        p(b, edge, y, -e),
        p(a, edge, y, e),
      ]
      if (top) quad(C, D, A, B, top[0], top[1], top[2])
      if (under) {
        const low = (q: P3): P3 => [q[0], y - 0.7, q[2]]
        quad(low(D), low(C), low(B), low(A), under[0], under[1], under[2])
      }
    })
  }

  // ---------------------------------------------------------------- outside
  const skin = (i: number, j: number): Cell => {
    const course = j >> 1,
      q = (i + course) % 2
    if (q === 0) return [tan, PLAIN, 0.02]
    if ((i * 7 + j * 3 + course) % 5 === 0) return [char, PLAIN, 0.1]
    return rand() < 0.15 ? lamp(1, blue) : [j % 2 ? blue : navy, PLAIN, 0.3]
  }
  const under = 12,
    top = 34.6
  upper.forEach((a, i) => {
    const b = upper[(i + 1) % upper.length],
      long = hypot(b[0] - a[0], b[1] - a[1]),
      n = max(4, round(long / 1.55)),
      nx = (b[1] - a[1]) / long,
      nz = -(b[0] - a[0]) / long
    bays(b, a, under, top, n, 5, (m, j) =>
      i === 1
        ? m % 3 === 0
          ? [tan, PLAIN, 0.02]
          : lamp(0.24, j % 2 ? blue : 0x3b6aa4, 0.32)
        : skin(m, j),
    )
    // Fins stand proud of the glass and throw a shadow line down each bay.
    for (let m = 0; m <= n; m += 2) {
      const x = a[0] + ((b[0] - a[0]) * m) / n + nx * 0.22,
        z = a[1] + ((b[1] - a[1]) * m) / n + nz * 0.22
      for (let j = 0; j < 5; j++)
        if ((m / 2 + (j >> 1)) % 2 === 0)
          box(
            x,
            under + (j * (top - under)) / 5,
            z,
            0.34,
            (top - under) / 5,
            0.34,
            0xd3a477,
            0xd3a477,
            PLAIN,
            0.04,
          )
    }
    for (const y of [under - 0.3, 21, 29.8, top - 0.2])
      bays(
        [b[0] + nx * 0.4, b[1] + nz * 0.4],
        [a[0] + nx * 0.4, a[1] + nz * 0.4],
        y,
        y + 0.55,
        1,
        1,
        () => [0xdcb27e, PLAIN, 0.1],
      )
  })
  // Second floor, over the glass.
  base.forEach((a, i) => {
    const b = base[(i + 1) % base.length],
      long = hypot(b[0] - a[0], b[1] - a[1])
    bays(b, a, 5.7, under, max(4, round(long / 1.55)), 2, skin)
    // The solid parts of the ground floor.
    if (i === 0 || i === 4 || i === 5)
      bays(b, a, 0, 5.7, max(4, round(long / 2.2)), 2, (n) =>
        n % 5 === 4 ? lamp(0.7, 0x35527c, 0.3) : [slate, PLAIN, 0.1],
      )
  })
  bays([0, 50], [0, 13], 0, 5.7, 17, 2, (n) =>
    n % 4 === 1 ? lamp(0.7, 0x35527c, 0.3) : [tan, PLAIN, 0.04],
  )
  bays([0, 94], [0, 63], 0, 5.7, 14, 2, (n) =>
    n % 4 === 1 ? lamp(0.7, 0x35527c, 0.3) : [tan, PLAIN, 0.04],
  )
  // A long string course, and wooden boards under the overhang.
  box(38, 5.4, 1.7, 45, 0.5, 0.8, 0xdcb27e)
  for (let i = 0; i < 20; i++) {
    const t = i / 20,
      q = (i + 1) / 20,
      p = (s: number, r: number): P3 => {
        const a: P2 = [60.7 + (74.4 - 60.7) * s, 2 + 20 * s],
          b: P2 =
            s < 0.4
              ? [77 + (11 * s) / 0.4, 2 + (14 * s) / 0.4]
              : [88 - ((s - 0.4) / 0.6) * 12, 16 + ((s - 0.4) / 0.6) * 8.8]
        return [a[0] + (b[0] - a[0]) * r, 11.9, a[1] + (b[1] - a[1]) * r]
      }
    quad(
      p(t, 0),
      p(q, 0),
      p(q, 1),
      p(t, 1),
      pick([0xb58a5e, 0xa97f55, 0xbd9468]),
      INSIDE,
    )
  }
  for (const [u, v] of [
    [82.6, 14.6],
    [85.4, 17.4],
    [76.6, 25.4],
    [72, 28.8],
    [64.4, 34],
    [56.8, 39.3],
    [49.5, 44.6],
  ] as P2[]) {
    box(u, 0, v, 1.2, under, 1.2, 0xc99a6a, 0xc99a6a, PLAIN, 0.05)
    box(u, 0, v, 1.4, 0.9, 1.4, 0x4a4660, 0x4a4660, PLAIN, 0.05)
    for (const y of [4, 8])
      box(u, y, v, 1.24, 0.08, 1.24, 0x7a5a40, 0x7a5a40, PLAIN)
  }
  // Plant rooms, and a terrace with a trellis of solar panels.
  deck(wells[5], upper, top, [0x4a4468, PLAIN], null)
  box(62, top, 16, 26, 4.4, 14, 0x6f87ac, 0x4a4468)
  box(9, top, 12, 14, 3.4, 16, 0x5a6c94, 0x4a4468)
  for (let i = 0; i < 7; i++) {
    for (const v of [58, 74, 90])
      box(4 + i * 5.8, top, v, 0.2, 3.4, 0.2, 0xd7cfe6)
    for (let j = 0; j < 8; j++)
      box(
        4 + i * 5.8,
        top + 3.4,
        57 + j * 4.6,
        5,
        0.12,
        3.6,
        0x22305e,
        0x2c3c74,
      )
    k.tree(...toWorld(4 + i * 5.8, 66 + (i % 2) * 14), 4, 3 + (i % 5))
  }
  function toWorld(u: number, v: number): P3 {
    const [x, z] = room(u, v)
    return [x, FLOOR + top * 1.3, z]
  }
  // The name, on a dark fascia above the doors and again along the avenue.
  {
    const [dx, dz] = [-0.566, -0.826],
      at = (a: number, y: number): P3 => [71.36 + dx * a, y, 12.63 + dz * a]
    quad(at(-7.6, 6.9), at(7.6, 6.9), at(7.6, 9.4), at(-7.6, 9.4), 0x2b2440)
  }
  sign(
    "MORGRIDGE HALL",
    71.4,
    7.4,
    12.6,
    0.24,
    0xffe9cf,
    [-0.566, -0.826],
    LIGHT,
    0.9,
  )
  k.letters("MORGRIDGE", 36, 6.6, 1.2, 0.42, 0xe0bfa4, 0, PLAIN)

  // Ghost Forest: pale trunks by the northeast doors.
  for (let i = 0; i < 13; i++) {
    const u = 89 + (i % 5) * 1.9 + rand(),
      v = 9 + floor(i / 5) * 2.4 + rand(),
      h = 3 + rand() * 3
    for (let j = 0; j < 7; j++)
      box(
        u + sin(j * 0.9 + i) * 0.16,
        (h * j) / 7,
        v + cos(j * 0.7 + i) * 0.16,
        0.34 - j * 0.03,
        h / 7 + 0.02,
        0.34 - j * 0.03,
        j % 2 ? 0xd8cdb8 : 0xc4b8a4,
        0xd8cdb8,
        PLAIN,
        0.35,
      )
  }
  // Paving out to the corner, seams included, with prairie in long beds.
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 12; j++) {
      const u = 60 + i * 2.8,
        v = -4.4 + j * 2.8
      if (v > 2 && u < 61 + (v - 2) * 0.68) continue
      flat(
        u,
        u + 2.8,
        v,
        v + 2.8,
        0.1,
        pick([0x7f7892, 0x8a839c, 0x756e88]),
        PAVE,
        0.12,
      )
    }
  for (const [u, v, w, d] of [
    [98, 23, 5, 11],
    [55, 0.4, 9, 1.6],
    [24, 0.4, 22, 1.6],
  ]) {
    box(u, -0.2, v, w, 0.7, d, 0xb09c7c, 0x4a4038)
    for (let i = 0; i < w * d * 1.2; i++)
      box(
        u + (rand() - 0.5) * (w - 0.5),
        0.4,
        v + (rand() - 0.5) * (d - 0.5),
        0.28,
        0.4 + rand() * 1.1,
        0.28,
        pick([0x4a7a58, 0x6f8a4c, 0xc8a040, 0xb05a7a, 0x8a5fb0]),
        0x6f8a4c,
        PLAIN,
        0.2,
      )
  }

  // ------------------------------------------------------------ ground floor
  deck(null, base, 0.02, [0x9c94b4, INSIDE], null)
  // Glass on the avenue, around the doors, on the court and on Orchard.
  mullions([27, 2], [60.7, 2], 0, 5.7)
  mullions([60.7, 2], [65.4, 8.8], 0, 5.7)
  mullions([69, 14.1], [74.4, 22], 0, 5.7)
  mullions([43.2, 45], [57, 34.8], 0, 5.7)
  mullions([0, 50], [0, 53.4], 0, 5.7)
  mullions([0, 60.6], [0, 63], 0, 5.7)
  // Over each pair of doors, a lit canopy.
  for (const [u, v, w, d] of [
    [67.4, 11.4, 4, 4],
    [0, 57, 2.4, 7.4],
  ]) {
    prop(u, 5.1, v, w, 0.5, d, char)
    lid(
      u - w / 2 + 0.3,
      u + w / 2 - 0.3,
      v - d / 2 + 0.3,
      v + d / 2 - 0.3,
      5.08,
      0xffe9c8,
      LIGHT,
      1,
    )
  }
  // The auditorium: a curved oak wall, slatted, with its name on it.
  const curve = soften(
    [
      [27, 2],
      [37, 7],
      [36, 17],
      [31, 23],
      [21, 30],
      [10, 34.6],
      [0, 37],
    ],
    0,
  )
  const hall: P2[] = []
  for (let i = 0; i < curve.length - 1; i++) {
    const p = (j: number) => curve[max(0, min(curve.length - 1, j))]
    for (let s = 0; s < 14; s++) {
      const t = s / 14,
        f = (q: number) => {
          const [a, b, c, d] = [p(i - 1)[q], p(i)[q], p(i + 1)[q], p(i + 2)[q]]
          return (
            0.5 *
            (2 * b +
              (c - a) * t +
              (2 * a - 5 * b + 4 * c - d) * t * t +
              (3 * b - a - 3 * c + d) * t * t * t)
          )
        }
      hall.push([f(0), f(1)])
    }
  }
  hall.push([0, 37])
  hall.forEach((a, i) => {
    if (!i) return
    const b = hall[i - 1]
    wall(b, a, 0, 5.8, i % 2 ? 0x9c6236 : 0xaa7040)
    if (i % 4 === 0) prop(a[0], 0, a[1], 0.2, 5.8, 0.2, 0x7d4c2a)
  })
  for (const [i, s] of [
    [44, 1],
    [62, 1],
  ]) {
    const [u, v] = hall[i],
      [w, z] = hall[i + 3]
    wall([u + 0.16, v + 0.2], [w + 0.16, z + 0.2], 0, 2.7 * s, 0x5a3a26)
  }
  sign("HELLO WORLD", 30.6, 3.7, 24, 0.15, 0xffffff, [0.82, -0.57], LIGHT, 0.9)
  wall([0.2, 37], [0.2, 50], 0, 5.8, white)
  // The Garden Level opens below a planted edge.
  const pit = soften(
    [
      [40, 5],
      [54, 5],
      [57, 8],
      [52, 12.6],
      [43, 13.4],
      [39, 10],
    ],
    2,
  )
  pit.forEach((a, i) => {
    const b = pit[(i + 1) % pit.length]
    wall(a, b, 0, 1.15, pick(maple), MAPLE)
    quad(
      [48, 0.06, 9],
      [48, 0.06, 9],
      [a[0], 0.06, a[1]],
      [b[0], 0.06, b[1]],
      0x3d5a48,
      LEAF,
    )
  })
  for (let i = 0; i < 26; i++) {
    const a = rand() * 6.3,
      r = rand() * 0.8
    plant(48 + cos(a) * 6 * r, 0, 9 + sin(a) * 3 * r, 0.8 + rand() * 1.6)
  }
  function plant(u: number, y: number, v: number, h: number) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + u,
        c = pick([0x3f7a4c, 0x4f8e52, 0x33664a, 0x6a9c54])
      quad(
        [u, y, v],
        [u + 0.1, y, v],
        [u + cos(a) * h * 0.5, y + h, v + sin(a) * h * 0.5],
        [u + cos(a + 0.7) * h * 0.4, y + h * 0.7, v + sin(a + 0.7) * h * 0.4],
        c,
        INSIDE,
      )
    }
  }
  // North core: slate and oak, with the cafe on its near end.
  const core: P2[] = [
    [64.6, 17],
    [48.6, 29.6],
    [54, 36],
    [70, 24],
  ]
  core.forEach((a, i) => {
    const b = core[(i + 1) % 4]
    for (let j = 0; j < 9; j++) {
      const p = (t: number): P2 => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ]
      wall(
        p(j / 9),
        p((j + 1) / 9),
        0,
        5.8,
        i === 1 ? 0x4a4458 : j % 3 ? 0x6a6678 : 0x777386,
      )
      if (i === 0 && j % 3 === 1) {
        // Oak doors.
        const c = p((j + 0.5) / 9)
        prop(c[0] - 0.2, 0, c[1] - 0.25, 1.5, 2.6, 0.2, oak)
      }
    }
  })
  // Counter, machines, pastry case and a menu that glows.
  prop(46.4, 0, 31.6, 1.6, 1.15, 6.4, oak)
  prop(46.4, 1.15, 31.6, 1.9, 0.1, 6.8, 0xd8d2e0)
  prop(46.2, 1.25, 29.6, 0.9, 0.8, 1.6, steel)
  prop(46.2, 1.25, 33, 0.9, 0.7, 1.8, 0xffe2b0, LIGHT, 0.7)
  for (let i = 0; i < 3; i++) {
    wall([48.4, 29 + i * 2.1], [48.4, 30.8 + i * 2.1], 2.5, 3.8, 0x241f33)
    for (let j = 0; j < 5; j++)
      wall(
        [48.3, 29.2 + i * 2.1],
        [48.3, 29.9 + i * 2.1 + rand() * 0.8],
        2.7 + j * 0.2,
        2.78 + j * 0.2,
        pick([0xffe9b8, 0xffc27a, 0xffffff]),
        LIGHT,
        0.9,
      )
  }
  sign("CAFE", 48.2, 4.2, 32, 0.2, 0xffd89a, [0, 1], LIGHT, 0.95)
  // South core: lifts in slate, and a wall of plants two floors high.
  const lifts: P2[] = [
    [43, 54],
    [33, 54],
    [23.6, 50.8],
    [15, 60],
    [15, 70],
  ]
  for (let i = 1; i < lifts.length; i++) {
    const [a, b] = [lifts[i - 1], lifts[i]],
      n = 6
    for (let j = 0; j < n; j++) {
      const p = (t: number): P2 => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ]
      const green = i === 2 && j > 1
      wall(
        p(j / n),
        p((j + 1) / n),
        0,
        12.8,
        green ? 0x4c8a4a : j % 2 ? 0x676376 : 0x716d80,
        green ? LEAF : INSIDE,
      )
      if (i === 1 && j % 2) {
        const c = p((j + 0.5) / n)
        for (const y of [0, 6.4]) {
          prop(c[0], y, c[1] - 0.1, 1.5, 2.5, 0.16, 0x2b2838)
          prop(c[0], y + 2.7, c[1] - 0.14, 0.4, 0.2, 0.1, 0xff9a5a, LIGHT, 1)
        }
      }
    }
  }
  // A crest for the wall of plants.
  letterW.forEach((row, j) =>
    row.split("").forEach((on, i) => {
      if (on === "0") return
      const q = (i - 5.5) * 0.28
      wall(
        [28.5 + 0.946 * (q - 0.14), 52.1 + 0.32 * (q - 0.14)],
        [28.5 + 0.946 * (q + 0.14), 52.1 + 0.32 * (q + 0.14)],
        10.4 - j * 0.38,
        10.78 - j * 0.38,
        0xfff6ee,
        LIGHT,
        1,
      )
    }),
  )
  // The lounge by the Orchard doors, with pressed prairie plants on the wall.
  wall([0, 70], [15, 70], 0, 5.8, white)
  prop(7.5, 1.2, 69.8, 11.6, 3, 0.14, 0xe8e2d4)
  for (let i = 0; i < 170; i++)
    prop(
      2.2 + rand() * 10.6,
      1.4 + rand() * 2.2,
      69.7,
      0.08,
      0.2 + rand() * 0.4,
      0.05,
      pick([0x5a7a52, 0x8a9a5a, 0xb07a8a, 0x6a5a8a, 0xc0a050]),
    )
  flat(2, 14, 62, 69, 0.05, 0x8a6f66, CARPET)
  prop(8, 0, 66.6, 3.4, 0.55, 1.6, 0xa5472e)
  prop(8, 0.55, 66.6, 1.4, 0.5, 1, 0xa5472e)
  // Ode to a Prairie: embroidered flowers hung on threads near the doors.
  for (let i = 0; i < 150; i++) {
    const u = 47 + rand() * 14,
      v = 14 + (61 - u) * 0.55 + (rand() - 0.5) * 5,
      h = 0.5 + rand() * 1.1
    prop(u, 5.7 - h, v, 0.03, h, 0.03, 0xd8d2e0)
    const c = pick([0xe0a0b8, 0xf0c050, 0x7fae6a, 0xb088d0, 0xf08a5a, 0xf4eee0])
    prop(u, 5.5 - h, v, 0.34, 0.1, 0.34, c)
    prop(u, 5.42 - h, v, 0.16, 0.26, 0.16, 0xffe08a)
  }
  // Slim lamps over the tables, and white columns.
  for (let i = 0; i < 46; i++) {
    const a = rand() * PI * 2,
      r = reach(wells[0], a) + 1 + rand() * 9,
      [u, v] = around(a, r)
    if (r > reach(base, a) - 1 || (v < 27 && u < 34)) continue
    prop(u, 4.6, v, 0.03, 1.1, 0.03, 0x4a4460)
    prop(u, 4, v, 0.2, 0.7, 0.2, 0x5a4a3a)
    lid(u - 0.1, u + 0.1, v - 0.1, v + 0.1, 3.98, 0xfff0d0, LIGHT, 1)
  }
  for (const [u, v] of [
    [49.6, 14.4],
    [45.6, 46],
    [17, 47],
    [58, 10.6],
    [38.6, 20.6],
  ] as P2[]) {
    ring(u, 0, v, 0.55, 0.55, 12.1, 0xcfc9d8, 0, 14, INSIDE)
    ring(u, 0, v, 0.6, 0.6, 0.3, slate, 0, 14, INSIDE)
  }

  // ----------------------------------------------------------------- floors
  // Student floors run warm. Research floors run green and blue.
  const accents = [
    [0xb5452c, 0xc4623a, 0xa03a2c],
    [0xb5452c, 0x3f7f86, 0xc4823a],
    [0x3f7f6c, 0x4a9080, 0x35705f],
    [0x3a7a8c, 0x4a8fa0, 0x2f6678],
    [0x3f6fa0, 0x4f82b4, 0x355f8c],
    [0x5a5fa4, 0x6f74b8, 0x4a4e8c],
  ]
  for (let n = 2; n <= 7; n++) {
    const y = levels[n - 1],
      high = levels[n] - 0.7,
      well = wells[n - 2],
      edge = n === 2 ? base : upper,
      warm = n < 4,
      doors = gaps(n)
    deck(
      well,
      edge,
      y,
      n === 2 ? [0x8d7f84, CARPET] : [warm ? 0x8d92a4 : 0x7f8a96, CARPET],
      [soffit, INSIDE],
    )
    // A pale walk around the opening.
    const N = 120,
      marks = Array.from({ length: N + 1 }, (_, i) => (i / N) * PI * 2)
    for (let i = 0; i < N; i++) {
      const [a, b] = [marks[i], marks[i + 1]],
        [ra, rb] = [reach(well, a), reach(well, b)],
        [A, B, C, D] = [
          around(a, ra),
          around(b, rb),
          around(b, rb + 1.9),
          around(a, ra + 1.9),
        ]
      quad(
        [A[0], y + 0.03, A[1]],
        [D[0], y + 0.03, D[1]],
        [C[0], y + 0.03, C[1]],
        [B[0], y + 0.03, B[1]],
        0xb4acc8,
        INSIDE,
      )
      // The ribbon. Its lower edge swells and thins on the way around, and one
      // side of the third floor is plain glass.
      const low = (t: number) =>
          y - 1.05 - 0.34 * sin(t * 2 + n * 1.7) - 0.16 * sin(t * 5 + n),
        open = doors.some(
          ([t, w]) => abs(((a - t + PI * 3) % (PI * 2)) - PI) < w,
        ),
        top = open ? y + 0.02 : y + 1.12,
        glassy = n === 3 && a > 0.55 && a < 1.5 && !open
      if (glassy) {
        wall(A, B, y - 0.9, y + 0.05, white)
        wall(A, B, y + 1.1, y + 1.18, steel)
        if (i % 3 === 0) prop(A[0], y, A[1], 0.06, 1.1, 0.06, steel)
      } else {
        const long = hypot(B[0] - A[0], B[1] - A[1]),
          tone = maple[(i * 7 + n * 3) % 4]
        quad(
          [A[0], low(a), A[1]],
          [B[0], low(b), B[1]],
          [B[0], top, B[1]],
          [A[0], top, A[1]],
          tone,
          MAPLE,
          0,
          long,
          top - low(a),
          ((i * 13) % 97) / 97,
        )
        const o = around(a, ra + 0.14),
          q = around(b, rb + 0.14)
        quad(
          [A[0], top + 0.01, A[1]],
          [o[0], top + 0.01, o[1]],
          [q[0], top + 0.01, q[1]],
          [B[0], top + 0.01, B[1]],
          0xe4c692,
          INSIDE,
        )
      }
      // A thin line of light where the ribbon meets the ceiling below.
      const c = around(a, ra + 0.5),
        d = around(b, rb + 0.5),
        e = around(a, ra + 0.66),
        f = around(b, rb + 0.66)
      quad(
        [d[0], y - 0.72, d[1]],
        [f[0], y - 0.72, f[1]],
        [e[0], y - 0.72, e[1]],
        [c[0], y - 0.72, c[1]],
        0xfff0d8,
        LIGHT,
        1,
      )
    }
    // Rooms behind the walk: glass fronts, doors, screens and plants.
    const rooms = 58,
      back = (a: number) => min(reach(edge, a) - 0.6, reach(well, a) + 6.6)
    for (let i = 0; i < rooms; i++) {
      const a = (i / rooms) * PI * 2,
        b = ((i + 1) / rooms) * PI * 2,
        A = around(a, back(a)),
        B = around(b, back(b)),
        q = (i * 5 + n * 3) % 9,
        t = (f: number, r = 0.1): P2 => {
          const m = a + (b - a) * f
          return around(m, back(m) - r)
        }
      // Plants climb the same corner all the way up.
      const leafy = a > 1.75 && a < 2.15
      wall(
        A,
        B,
        y,
        high,
        leafy
          ? 0x4c8a4a
          : q === 4
            ? accents[n - 2][i % 3]
            : i % 2
              ? 0xe6d3b8
              : 0xdcc6aa,
        leafy ? LEAF : INSIDE,
      )
      if (leafy) continue
      if (q < 4) {
        // Looking into a lit room: somebody's whiteboard, shelves, a monitor.
        wall(
          t(0.06),
          t(0.94),
          y + 0.5,
          high - 0.8,
          pick([0xe9d9b6, 0xd9cfc4, 0xc9d4d8]),
        )
        wall(t(0.06, 0.12), t(0.94, 0.12), y + 0.5, y + 1.1, 0x7a6a62)
        if (rand() < 0.6)
          wall(
            t(0.2, 0.14),
            t(0.55, 0.14),
            y + 1.2,
            y + 1.9,
            pick([0x7fc8e8, 0x9fe0c0, 0xf0f4ff, 0xffb27a]),
            LIGHT,
            0.8,
          )
        if (rand() < 0.5)
          wall(t(0.62, 0.14), t(0.9, 0.14), y + 1.3, y + 2.4, 0xf4f2f8)
        for (const f of [0.05, 0.5, 0.95]) {
          const [u, v] = t(f, 0.16)
          prop(u, y, v, 0.09, high - y - 0.7, 0.09, frame)
        }
      } else if (q === 6) {
        wall(t(0.3), t(0.72), y, y + 2.4, oak)
        const [u, v] = t(0.66, 0.16)
        prop(u, y + 1, v, 0.08, 0.3, 0.08, 0xe8e4f0)
      } else if (q === 7) {
        const [u, v] = t(0.5, 0.7)
        ring(u, y, v, 0.34, 0.42, 0.6, 0x4a4458, 0, 8, INSIDE)
        plant(u, y + 0.5, v, 1.5)
      }
    }
    // Downlights.
    for (let i = 0; i < 64; i++) {
      const a = rand() * PI * 2,
        r = reach(well, a) + 1 + rand() * 5,
        [u, v] = around(a, r)
      if (r > back(a) - 0.3) continue
      const at = levels[n] - 0.72 - (n === 7 ? 0 : 0)
      lid(u - 0.13, u + 0.13, v - 0.13, v + 0.13, at, 0xfff6e4, LIGHT, 1)
    }
    // Columns just behind the ribbon.
    if (n > 2)
      for (const a of [0.5, 1.7, 2.9, 3.8, 5]) {
        const [u, v] = around(a, reach(well, a) + 2.4)
        ring(u, y, v, 0.42, 0.42, high - y, 0xcfc9d8, 0, 12, INSIDE)
      }
    // The floor's number on a dark post.
    const [px, pz] = around(4.5, reach(well, 4.5) + 1)
    prop(px, y, pz, 0.9, 1.9, 0.3, 0x2b2838)
    sign(String(n), px, y + 1.2, pz + 0.2, 0.13, 0xffffff, [1, 0], LIGHT, 0.95)
  }
  // Wooden baffles hang over the second-floor commons.
  for (let i = 0; i < 90; i++) {
    const a = 2.5 + (i / 90) * 3.2,
      r = reach(wells[0], a)
    const p = around(a, r + 1.6),
      q = around(a, min(r + 6.2, reach(base, a) - 0.8))
    wall(p, q, 11, 11.4, i % 2 ? 0xa8703e : 0xb98048)
  }

  // Tables, chairs and laptops.
  tables.forEach(([u, v, level], i) => {
    const y = levels[level - 1],
      big = i % 3 === 0
    if (level === 7) {
      // The laptop bar along the rail.
      prop(u, y + 0.95, v, 1.6, 0.1, 0.8, 0xe0c08a)
      prop(u, y, v, 0.14, 0.95, 0.14, steel)
    } else {
      prop(
        u,
        y + 0.72,
        v,
        big ? 2.4 : 1.4,
        0.09,
        big ? 1.1 : 1.4,
        big ? 0xd9ac6a : 0xdcd6e4,
      )
      prop(u, y, v, 0.14, 0.72, 0.14, steel)
      prop(u, y, v, 0.8, 0.06, 0.8, steel)
    }
    const lift = level === 7 ? 1.05 : 0.81
    for (const [q, z] of [
      [-0.35, 0.15],
      [0.4, -0.2],
    ]) {
      prop(u + q, y + lift, v + z, 0.42, 0.03, 0.3, 0x8a86a0)
      prop(
        u + q,
        y + lift,
        v + z - 0.14,
        0.42,
        0.32,
        0.04,
        pick([0x9fd8f0, 0xf0f4ff, 0xa8f0c0]),
        LIGHT,
        0.8,
      )
    }
    prop(
      u + 0.1,
      y + lift,
      v + 0.35,
      0.1,
      0.18,
      0.1,
      pick([0xffffff, 0xb8283a]),
    )
    for (const s of [-1, 1]) {
      const cu = u + s * (big ? 1 : 1.15)
      prop(cu, y + 0.42, v + 0.5, 0.5, 0.07, 0.5, big ? 0x3d3a50 : oak)
      prop(
        cu + s * 0.24,
        y + 0.5,
        v + 0.5,
        0.06,
        0.55,
        0.5,
        big ? 0x3d3a50 : oak,
      )
      for (const [a, b] of [
        [-0.2, 0.3],
        [0.2, 0.7],
      ])
        prop(cu + a, y, v + b, 0.05, 0.42, 0.05, steel)
    }
  })

  // ------------------------------------------------------------------ stair
  // White treads between two maple ribbons, lit from below.
  for (const [[a, b], [c, d], from] of flights) {
    const y0 = levels[from - 1],
      y1 = levels[from],
      l = hypot(c - a, d - b),
      dx = (c - a) / l,
      dz = (d - b) / l,
      n = round((y1 - y0) / 0.21),
      w = from === 1 ? 1.7 : 1.15,
      // A landing halfway breaks the climb.
      rise = (t: number) =>
        y0 +
        (y1 - y0) *
          (t < 0.44 ? t / 0.88 : t < 0.56 ? 0.5 : 0.5 + (t - 0.56) / 0.88),
      p = (t: number, s: number, y: number): P3 => [
        a + dx * l * t - dz * s,
        y,
        b + dz * l * t + dx * s,
      ]
    // A landing at each end carries the treads onto the floor.
    for (const [t, far, y] of [
      [0, -1.5 / l, y0],
      [1, 1 + 1.5 / l, y1],
    ]) {
      if (from === 1 && !t) continue
      quad(
        p(t, w, y + 0.05),
        p(t, -w, y + 0.05),
        p(far, -w, y + 0.05),
        p(far, w, y + 0.05),
        0xd6d0de,
        INSIDE,
      )
      quad(
        p(far, w, y - 0.72),
        p(far, -w, y - 0.72),
        p(t, -w, y - 0.6),
        p(t, w, y - 0.6),
        0xb8b2c2,
        INSIDE,
      )
    }
    for (let i = 0; i < n; i++) {
      const t = i / n,
        q = (i + 1) / n,
        y = rise(q)
      quad(p(t, w, y), p(t, -w, y), p(q, -w, y), p(q, w, y), 0xd6d0de, INSIDE)
      quad(
        p(t, w, rise(t)),
        p(t, -w, rise(t)),
        p(t, -w, y),
        p(t, w, y),
        0xaaa4b6,
        INSIDE,
      )
      quad(
        p(t, -w, rise(t) - 0.55),
        p(t, w, rise(t) - 0.55),
        p(q, w, rise(q) - 0.55),
        p(q, -w, rise(q) - 0.55),
        0xb8b2c2,
        INSIDE,
      )
      for (const s of [-1, 1]) {
        quad(
          p(t, s * w, rise(t) - 0.75),
          p(q, s * w, rise(q) - 0.75),
          p(q, s * w, rise(q) + 1.12),
          p(t, s * w, rise(t) + 1.12),
          maple[(floor(i / 3) + from) % 4],
          MAPLE,
          0,
          l / n,
          1.87,
          (floor(i / 3) % 9) / 9,
        )
        quad(
          p(t, s * w * 0.9, rise(t) + 0.92),
          p(q, s * w * 0.9, rise(q) + 0.92),
          p(q, s * w * 0.9, rise(q) + 0.99),
          p(t, s * w * 0.9, rise(t) + 0.99),
          steel,
          INSIDE,
        )
        quad(
          p(q, s * w * 0.8, rise(q) - 0.57),
          p(q, s * w * 0.7, rise(q) - 0.57),
          p(t, s * w * 0.7, rise(t) - 0.57),
          p(t, s * w * 0.8, rise(t) - 0.57),
          0xfff4e0,
          LIGHT,
          1,
        )
      }
    }
  }

  // --------------------------------------------------------------- skylight
  // White walls, a violet band of felt, then triangles of open sky.
  deck(wells[5], upper, 34.9, null, [soffit, INSIDE])
  const N = 16,
    brim = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * PI * 2
      return around(a, reach(wells[5], a) + 0.4)
    })
  brim.forEach((a, i) => {
    const b = brim[(i + 1) % N]
    wall(a, b, 34.1, 35.6, 0xd2ccda)
    for (let j = 0; j < 4; j++) {
      const p = (t: number): P2 => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ]
      wall(
        p(j / 4),
        p((j + 1) / 4),
        35.6,
        37.2,
        (i + j) % 2 ? 0x6a6488 : 0x746e94,
      )
    }
    wall(a, b, 37.2, 38.4, 0xd2ccda)
  })
  // Struts seen from any side: two crossed strips.
  const strut = (a: P3, b: P3, w = 0.13) => {
    quad(
      [a[0] - w, a[1], a[2]],
      [a[0] + w, a[1], a[2]],
      [b[0] + w, b[1], b[2]],
      [b[0] - w, b[1], b[2]],
      0xe6e0ee,
      INSIDE,
    )
    quad(
      [a[0], a[1], a[2] - w],
      [a[0], a[1], a[2] + w],
      [b[0], b[1], b[2] + w],
      [b[0], b[1], b[2] - w],
      0xd2ccde,
      INSIDE,
    )
  }
  const ringAt = (share: number, y: number, n: number, turn: number): P3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + turn) / n) * PI * 2,
        [u, v] = around(a, (reach(wells[5], a) + 0.4) * share)
      return [u, y, v]
    })
  const rings = [
    ringAt(1, 38.4, 16, 0),
    ringAt(0.68, 40.4, 16, 0.5),
    ringAt(0.36, 41.6, 8, 0),
  ]
  rings[0].forEach((a, i) => {
    strut(a, rings[0][(i + 1) % 16], 0.18)
    strut(a, rings[1][i])
    strut(a, rings[1][(i + 15) % 16])
    strut(rings[1][i], rings[1][(i + 1) % 16])
    strut(rings[1][i], rings[2][floor(((i + 1) % 16) / 2)])
  })
  rings[2].forEach((a, i) => {
    strut(a, rings[2][(i + 1) % 8])
    strut(a, [hx, 42, hz])
  })
}

// The block behind the building: Orchard Street down to Johnson, the plaza by
// the back doors, and the front of Union South across the way.
export const ORCHARD = -1890
export function buildOrchard(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, box, ring, height } = k
  const { pick, sign, up, lay, walk } = tools(k)
  k.reset()
  const X = ORCHARD,
    white = 0xe6def2,
    brick = [0x7a4a48, 0x87544e, 0x6d4246]
  lay(X - 5, X + 5, 166, 262, 0x54476e, 0.42)
  for (const q of [-1, 1]) {
    lay(X + q * 7.4 - 2.2, X + q * 7.4 + 2.2, 168, 254, 0x8d7f9e, 0.4)
    lay(
      X + q * 5.1 - 0.2,
      X + q * 5.1 + 0.2,
      168,
      256,
      0xb9adc6,
      0.52,
      PAVE,
      0.2,
    )
  }
  for (const z of [174, 251])
    for (let u = -4.4; u < 4.4; u += 1.6)
      lay(X + u, X + u + 0.8, z - 1.4, z + 1.4, white, 0.56, PAVE, 0.7)
  // One way, south.
  for (const z of [192, 226]) {
    lay(X - 0.16, X + 0.16, z, z + 3, white, 0.56, PAVE, 0.7)
    for (let i = 0; i < 4; i++)
      lay(
        X - 0.8 + i * 0.2,
        X + 0.8 - i * 0.2,
        z + 3 + i * 0.4,
        z + 3.4 + i * 0.4,
        white,
        0.56,
        PAVE,
        0.7,
      )
  }
  // Brick and slate in courses outside the doors, down to the corner.
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 22; j++) {
      const x = -1884.4 + i * 1.05,
        z = 209 + j * 2.2,
        lit = (i + j) % 7 === 0
      if (x > -1879 && z < 258) continue
      lay(x, x + 1, z, z + 2.14, lit ? 0xb0a3b8 : pick(brick), 0.44, PAVE, 0.14)
    }
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 3; j++)
      lay(
        -1884 + i * 2.2,
        -1881.9 + i * 2.2,
        261 + j * 2.1,
        263 + j * 2.1,
        pick([0x8d7f9e, 0x857796, 0x978aa8]),
        0.4,
        PAVE,
        0.12,
      )
  const at = (x: number, z: number) => up(x, z) + 0.44
  // Honey locusts, lamps with red banners, racks full of bikes.
  for (let z = 180, n = 0; z < 250; z += 11, n++)
    for (const q of [-1, 1]) {
      const x = X + q * 6.4,
        y = at(x, z)
      // One post stays out: the ride turns the corner there.
      if (n % 2 && q > 0 && z === 235) continue
      if (n % 2) {
        box(x, y, z, 0.2, 5.6, 0.2, 0x2b2440)
        box(x - q * 0.7, y + 5.5, z, 1.7, 0.14, 0.2, 0x2b2440)
        box(x - q * 1.3, y + 5.3, z, 0.8, 0.2, 0.4, 0xffe5aa, 0, LIGHT, 1)
        box(
          x + q * 0.6,
          y + 2.9,
          z,
          0.9,
          1.9,
          0.08,
          0xb8283a,
          0xb8283a,
          PLAIN,
          0.6,
        )
      } else if (abs(z - 224) > 8 || q < 0)
        k.tree(
          x + q * 0.6,
          height(x, z) + 0.3,
          z,
          5.4 + rand() * 1.6,
          3 + floor(rand() * 5),
        )
    }
  for (let i = 0; i < 20; i++) {
    const z = 188 + i * 0.95,
      x = -1880.6,
      y = at(x, z)
    box(x, y, z, 0.9, 0.8, 0.07, 0x8a8098)
    if (rand() < 0.75) {
      const c = pick([0xb8283a, 0x3b7fc0, 0x3f9a6a, 0xe0a526, 0xe6def2])
      box(x, y + 0.5, z + 0.3, 1.3, 0.12, 0.08, c, c, PLAIN, 0.3)
      box(x + 0.3, y + 0.5, z + 0.3, 0.1, 0.5, 0.08, c, c, PLAIN, 0.3)
      for (const q of [-0.6, 0.6])
        box(x + q, y, z + 0.3, 0.6, 0.6, 0.07, 0x2b2440)
    }
  }
  // Benches and prairie beds against the building.
  for (const z of [240, 247, 254]) {
    const x = -1880.4,
      y = at(x, z)
    box(x, y, z, 1.6, 0.5, 4.6, 0xb09c7c, 0x4a4038)
    for (let i = 0; i < 16; i++)
      box(
        x + (rand() - 0.5) * 1.3,
        y + 0.5,
        z + (rand() - 0.5) * 4.2,
        0.24,
        0.4 + rand(),
        0.24,
        pick([0x4a7a58, 0x6f8a4c, 0xc8a040, 0xb05a7a, 0x8a5fb0]),
        0x6f8a4c,
        PLAIN,
        0.2,
      )
    box(x - 1.6, y + 0.4, z, 0.5, 0.1, 3, 0xa5663e, 0xa5663e, PLAIN, 0.1)
    for (const q of [-1.2, 1.2])
      box(x - 1.6, y, z + q, 0.4, 0.4, 0.12, 0x2b2440)
  }
  // Signals on both corners of Johnson.
  for (const [x, z] of [
    [-1883, 257.6],
    [-1893, 276],
  ] as P2[]) {
    const y = at(x, z)
    box(x, y, z, 0.24, 5.2, 0.24, 0x2b2440)
    box(x, y + 3.6, z, 0.5, 1.4, 0.5, 0x211d2c)
    box(x, y + 3.75, z, 0.54, 0.34, 0.54, 0x7fe0a0, 0, LIGHT, 1)
    box(x - 1.6, y + 5, z, 3, 0.7, 0.08, 0x2f7a5a, 0x2f7a5a, PLAIN, 0.3)
  }

  // Union South's front terrace. The long wall runs along `d`.
  const d: P2 = [-0.921, -0.39],
    out: P2 = [0.39, -0.921],
    p = (a: number, b: number): P2 => [
      -1961 + d[0] * a + out[0] * b,
      276.8 + d[1] * a + out[1] * b,
    ],
    turn = atan2(-d[1], -d[0])
  walk(p(-30, 4.4), p(30, 4.4), 3, 0x9a8fae, 0.36)
  for (let i = -28; i < 30; i += 4)
    walk(p(i, 4.4), p(i + 0.3, 4.4), 3, 0x6d6387, 0.39)
  // Grass and prairie between the tracks and the street.
  walk(p(-34, 17), p(30, 17), 4.6, 0x3a6a52, 0.34, PLAIN, 0.05)
  for (let i = 0; i < 150; i++) {
    const [x, z] = p(-33 + rand() * 62, 13 + rand() * 8)
    box(
      x,
      up(x, z) + 0.3,
      z,
      0.22,
      0.4 + rand() * 0.9,
      0.22,
      pick([0x4a7a58, 0x5f8a54, 0xc8a040, 0xb05a7a, 0x8a5fb0]),
      0x5f8a54,
      PLAIN,
      0.15,
    )
  }
  const [ex, ez] = p(0, 0)
  k.place(ex, ez, turn, height(ex, ez) + 0.5)
  // A deep porch on stone piers, warm wood underneath, lit doors behind.
  box(0, 5, 0.4, 21, 0.8, 7.4, 0x5e4650)
  box(0, 4.9, 0.4, 20.4, 0.12, 6.9, 0xb5713f, 0xb5713f, INSIDE)
  for (const u of [-9.4, -4.8, 4.8, 9.4]) {
    for (let y = 0; y < 5; y += 0.7)
      box(u, y, -2.6, 1.5, 0.62, 1.5, pick([0xa88f74, 0xc0a688, 0x957c66]))
  }
  box(0, 0.1, 1.9, 8.4, 4.4, 0.3, 0xffe2a8, 0xffe2a8, LIGHT, 0.95)
  for (const u of [-4.2, -2.1, 0, 2.1, 4.2])
    box(u, 0.1, 1.7, 0.18, 4.4, 0.18, 0x3a3048)
  box(0, 2.6, 1.7, 8.4, 0.16, 0.18, 0x3a3048)
  for (let u = -8; u <= 8; u += 4)
    box(u, 4.8, -0.4, 0.5, 0.1, 0.5, 0xfff0d0, 0xfff0d0, LIGHT, 1)
  box(0, 5.8, -3.1, 18, 1.9, 0.3, 0x4a3a50)
  sign("UNION SOUTH", 0, 5.85, -3.32, 0.33, 0xffe9cf, [-1, 0], LIGHT, 0.95)
  // Red banners between the windows, umbrellas on the terrace.
  for (const u of [-24, -17, 17, 24]) {
    box(u, 5, -3.2, 1.8, 7, 0.16, 0xb8283a, 0xb8283a, PLAIN, 0.55)
    letterW.forEach((row, j) =>
      row.split("").forEach((on, i) => {
        if (on === "1")
          k.quad(
            [u + 0.78 - i * 0.13, 9.7 - j * 0.2, -3.32],
            [u + 0.65 - i * 0.13, 9.7 - j * 0.2, -3.32],
            [u + 0.65 - i * 0.13, 9.9 - j * 0.2, -3.32],
            [u + 0.78 - i * 0.13, 9.9 - j * 0.2, -3.32],
            0xffffff,
            PLAIN,
            0.8,
          )
      }),
    )
  }
  for (const u of [-20, -14.4, 13.6, 19.4]) {
    ring(u, 0, -4.6, 0.8, 0.8, 0.8, 0xd7cfe6, 0xd7cfe6, 8)
    ring(u, 0.8, -4.6, 0.06, 0.06, 2, 0xd7cfe6, 0, 5)
    ring(
      u,
      2.6,
      -4.6,
      1.9,
      0.05,
      0.8,
      u % 2 ? 0xb8283a : 0xffc531,
      0,
      8,
      PLAIN,
      0.4,
    )
    for (const q of [-1.3, 1.3]) box(u + q, 0, -4.6, 0.6, 0.55, 0.6, 0x5a4a5e)
  }
  k.reset()
}
