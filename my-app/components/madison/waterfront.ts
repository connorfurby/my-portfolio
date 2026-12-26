// James Madison Park, between East Gorham Street and the lake: the old synagogue
// on the corner, two basketball courts, the lawn, a playground, volleyball by the
// beach, the shelter and the Bernard-Hoover boathouse. Everything is where
// OpenStreetMap has it, on the city's own ground, levelled where theirs is.
import { tools, type Kit } from "./avenue"
import { LIFT } from "./ground"
type P2 = [number, number]
const { cos, sin, min, max, abs, hypot, PI } = Math

// Measured from the corner of Butler and Gorham: u runs up Gorham Street and v
// back toward it, so the lake is at minus v.
const O: P2 = [-61, -541],
  C = 0.7195,
  S = -0.6945
export const TURN = Math.atan2(S, C)
export const inPark = (u: number, v: number): P2 => [
  O[0] + u * C - v * S,
  O[1] + u * S + v * C,
]
const back = (x: number, z: number): P2 => [
  (x - O[0]) * C + (z - O[1]) * S,
  -(x - O[0]) * S + (z - O[1]) * C,
]
// Which way up the park is, for a game that is played along it.
export const ALONG = Math.atan2(C, S)
const COURTS: P2[] = [
    [46, -106.5],
    [46, -88.5],
  ],
  NET: P2 = [283, -38],
  SWINGS: P2 = [227, -42],
  HOUSE: P2 = [370, -47],
  SHELTER: P2 = [334, -21],
  GATES: P2 = [29.3, -24.6]
export const HOOPS = inPark(...COURTS[1]),
  SANDLOT = inPark(...NET),
  GATE = inPark(...GATES),
  BOATS = inPark(...HOUSE),
  PLAY = inPark(...SWINGS)
// Cut level: middle, half its length each way, and how high.
const pads: [number, number, number, number, number][] = [
  [46, -97.5, 17, 20, 3.3],
  [29.3, -24.6, 7, 10, 8.4],
  [334, -21, 19, 9, 4.5],
  [283, -38, 14, 8, 2.75],
  [227, -42, 12, 10, 2.55],
]
export function graded(x: number, z: number, h: number) {
  if (x < -150 || x > 320 || z < -930 || z > -520) return h
  const [u, v] = back(x, z)
  for (const [a, b, w, d, level] of pads) {
    const q = hypot(max(0, abs(u - a) - w), max(0, abs(v - b) - d)) / 8
    if (q < 1) {
      const k = 1 - q * q * (3 - 2 * q)
      h += (level - h) * k
    }
  }
  return h
}
// What is paved or sanded over, so no grass comes up through it.
export const slabs = [
  [29.5, -116.5, 62.5, -78.5],
  [22, -68, 64, -51],
  [269, -45.5, 297, -30.5],
  [317, -28.5, 351, -13.5],
  [217, -52, 237, -32],
  [252, -72, 306, -54],
  [356, -84, 396, -54],
].map(([a, b, c, d]) =>
  Float32Array.from(
    [
      [a, b],
      [c, b],
      [c, d],
      [a, d],
    ].flatMap(([u, v]) => inPark(u, v)),
  ),
)
// Outlines on the map that these stand in for.
export const onWaterfront = (p: P2[]) => {
  const x = p.reduce((s, q) => s + q[0], 0) / p.length,
    z = p.reduce((s, q) => s + q[1], 0) / p.length
  return [GATE, BOATS, inPark(...SHELTER)].some(
    ([a, b]) => hypot(a - x, b - z) < 13,
  )
}
// Nor do trees grow on a court, on the sand or in a building.
export const openHere = (x: number, z: number) => {
  if (x < -150 || x > 320 || z < -930 || z > -520) return false
  const [u, v] = back(x, z)
  return (
    pads.some(([a, b, w, d]) => abs(u - a) < w + 1 && abs(v - b) < d + 1) ||
    hypot(u - 370, v + 47) < 13 ||
    (u > 314 && u < 354 && v > -46 && v < -8) ||
    (u > 20 && u < 64 && abs(v + 59) < 11) ||
    (u > 250 && u < 310 && v < -52) ||
    (u > 352 && u < 398 && v < -58)
  )
}
export function buildWaterfront(k: Kit) {
  const { PLAIN, LIGHT, WINDOWS, PAVE, quad, box, gable, ring, height } = k,
    { course } = tools(k)
  k.reset()
  const white = 0xe6def2,
    iron = 0x2b2440,
    grey = 0x8a8494,
    way = (p: P2[], w: number, rgb = 0x9a93a6) =>
      course(
        p.map(([u, v]) => inPark(u, v)),
        w,
        rgb,
        0.12,
      )
  // The path along the lake, and the ones down to it.
  way(
    [
      [4, -118],
      [20, -124],
      [44, -124],
      [68, -118],
      [96, -108],
      [130, -96],
      [168, -80],
      [196, -66],
      [216, -56],
      [236, -28],
      [248, -4],
    ],
    1.5,
  )
  way(
    [
      [60, -112],
      [72, -98],
      [72, -78],
      [62, -66],
    ],
    1.2,
  )
  way(
    [
      [196, -66],
      [222, -62],
      [252, -56],
      [292, -54],
      [318, -52],
      [334, -50],
    ],
    1.3,
  )
  way(
    [
      [290, -4],
      [300, -18],
      [310, -40],
      [334, -52],
      [352, -58],
      [372, -64],
      [396, -70],
    ],
    1.6,
  )
  way(
    [
      [36, -8],
      [36, -20],
      [44, -34],
      [46, -48],
    ],
    1.4,
  )
  // The parking lot behind the synagogue.
  way(
    [
      [22, -59.5],
      [62, -59.5],
    ],
    8.4,
    0x4a4660,
  )
  way(
    [
      [58, -59.5],
      [70, -40],
      [72, -8],
    ],
    3.2,
    0x4a4660,
  )
  for (let i = 0; i < 13; i++)
    way(
      [
        [25 + i * 2.9, -65.5],
        [25 + i * 2.9, -61.5],
      ],
      0.07,
      white,
    )
  // From here on in the park's own frame, with one floor.
  const at = (u: number, v: number, turn = 0) => {
    const [x, z] = inPark(u, v)
    k.place(x, z, TURN + turn, height(x, z))
  }
  const flat = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    rgb: number,
    y: number,
    glow = 0.5,
    kind = PLAIN,
  ) => quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], rgb, kind, glow)
  // ------------------------------------------------------- the two full courts
  at(46, -97.5)
  box(0, -1, 0, 33, 1.12, 38, 0x4a4660)
  for (const [, v] of COURTS) {
    const z = v + 97.5
    flat(-14.4, 14.4, z - 7.6, z + 7.6, 0x3f6f9a, 0.15)
    flat(-12, 12, z - 5.6, z + 5.6, 0x4f86ae, 0.19)
    const line = (a: number, b: number, c: number, d: number) =>
      flat(a, b, z + c, z + d, white, 0.23, 0.5, PAVE)
    for (const q of [-1, 1]) {
      line(q * 12 - 0.07, q * 12 + 0.07, -5.6, 5.6)
      line(-12, 12, q * 5.6 - 0.07, q * 5.6 + 0.07)
      line(q * 6.6 - 0.07, q * 6.6 + 0.07, -1.9, 1.9)
      for (const a of [-1.9, 1.9])
        line(min(q * 6.6, q * 12), max(q * 6.6, q * 12), a - 0.07, a + 0.07)
      box(q * 12.9, 0.1, z, 0.22, 3.5, 0.22, iron)
      box(q * 12.2, 2.85, z, 0.1, 1.2, 1.9, 0xe4dcea, white, PLAIN, 0.4)
      box(q * 11.7, 2.95, z, 0.6, 0.08, 0.6, 0xff7a3a, 0xff7a3a, LIGHT, 0.9)
    }
    line(-0.07, 0.07, -5.6, 5.6)
  }
  // Somewhere to call next from.
  for (const x of [-9, 0, 9]) {
    box(x, 0.45, 20.4, 2.6, 0.1, 0.5, 0xa07a54)
    for (const q of [-1, 1]) box(x + q, -0.3, 20.4, 0.12, 0.8, 0.4, iron)
  }
  // ------------------------------------------------ the Gates of Heaven, 1863
  // Sandstone in front and brick round the sides, on a corner it was driven to
  // on aircraft wheels in 1971. The front looks across at Gorham Street.
  at(...GATES)
  const sandy = 0xc9a878,
    brick = 0xb0704a
  box(0, -1.6, 0, 9.1, 2.2, 15.9, 0xa88c66)
  box(0, 0.5, 0, 8.5, 5.6, 15.3, brick)
  gable(0, 6.1, -0.2, 9.2, 2.6, 15.4, 0x5a4a5e, false, brick)
  // Three bays a side, with a tall round-headed window in each.
  for (const q of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      box(q * 4.32, 0.5, -7.3 + i * 4.87, 0.24, 5.6, 0.6, 0xbd7c54)
    for (let i = 0; i < 3; i++) {
      const z = -4.87 + i * 4.87
      box(q * 4.27, 1.7, z, 0.14, 2.6, 1.3, 0xffd890, 0xffd890, WINDOWS, 0.5)
      box(q * 4.27, 4.3, z, 0.14, 0.4, 0.9, 0xffd890, 0xffd890, WINDOWS, 0.5)
      box(q * 4.33, 1.5, z, 0.2, 0.2, 1.7, sandy)
      // A row of crosses under the eaves.
      for (let j = -2; j < 3; j++) {
        box(q * 4.33, 5.45, z + j * 0.8, 0.14, 0.42, 0.14, sandy)
        box(q * 4.33, 5.59, z + j * 0.8, 0.14, 0.14, 0.42, sandy)
      }
    }
  }
  for (const [q, n] of [
    [1, 4],
    [-1, 3],
  ])
    for (let i = 0; i < n; i++)
      box(q * 4.1, 6, -7 + (i * 14) / 3, 0.6, 1.3, 0.6, 0x9a5c40, sandy)
  // The front stands up past the roof in steps.
  box(0, 0.4, 7.75, 9, 6.2, 0.6, sandy)
  for (const [w, y, h] of [
    [6.6, 6.6, 0.9],
    [4.4, 7.5, 0.9],
    [2.2, 8.4, 1],
  ])
    box(0, y, 7.75, w, h, 0.6, sandy)
  for (const x of [-4.2, -3, 3, 4.2])
    box(x, 6.6, 7.75, 0.7, 0.55, 0.66, 0xd8ba8c)
  for (const x of [-1.9, 1.9]) box(x, 8.4, 7.75, 0.5, 0.45, 0.66, 0xd8ba8c)
  for (const q of [-1, 1]) {
    box(q * 4.2, 0.4, 7.95, 0.6, 6.2, 0.5, 0xd8ba8c)
    box(q * 2.9, 1.6, 8.02, 0.9, 2.8, 0.12, 0xffd890, 0xffd890, WINDOWS, 0.5)
  }
  // The round window, over the porch it was given.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2
    box(cos(a) * 0.95, 5.7 + sin(a) * 0.95, 8.08, 0.42, 0.42, 0.16, 0xe0c69a)
  }
  box(0, 4.95, 8.05, 1.4, 1.5, 0.1, 0x8ab4e8, 0x8ab4e8, LIGHT, 0.6)
  box(0, 0.2, 8.9, 3.2, 3.4, 2, sandy)
  gable(0, 3.6, 8.9, 3.6, 1.1, 2.2, 0x5a4a5e, false, sandy)
  box(0, 0.3, 9.92, 1.7, 2.6, 0.1, 0x5a3426)
  for (let i = 0; i < 4; i++)
    box(0, -0.6 + i * 0.22, 11.4 - i * 0.4, 2.8, 0.24, 0.6, 0xa89c94)
  // ---------------------------------------------------------- the playground
  at(...SWINGS)
  ring(0, -0.4, 0, 0, 10.4, 0.52, 0x8a6a4c, 0x8a6a4c, 20)
  ring(0, -0.4, 0, 0, 10, 0.6, 0xc0966a, 0xc0966a, 20)
  // A tower with a slide, a bridge, and a second one.
  for (const x of [-4, 1]) {
    for (const p of [-1, 1])
      for (const q of [-1, 1]) box(x + p, 0.2, q, 0.16, 3.6, 0.16, 0x3f7fc8)
    box(x, 1.5, 0, 2.2, 0.12, 2.2, 0xe8b83a)
    gable(x, 3.8, 0, 2.7, 1.1, 2.7, x < 0 ? 0xd8324a : 0x3f9a5a, true, 0xf0c04a)
  }
  box(-1.5, 1.4, 0, 3, 0.1, 1.1, 0xa07a54)
  for (const q of [-0.55, 0.55]) box(-1.5, 2.1, q, 3, 0.08, 0.06, 0x3f7fc8)
  for (let i = 0; i < 7; i++)
    box(2.5 + i * 0.45, 1.42 - i * 0.2, 0, 0.5, 0.1, 0.9, 0xf0c04a)
  // Swings, one of them still going.
  for (const x of [-7, 1])
    for (const q of [-1, 1]) box(x + 3, 0, 5.4 + q * 0.9, 0.14, 3, 0.14, iron)
  box(0, 3, 5.4, 8.4, 0.14, 0.14, iron)
  for (const [x, z] of [
    [-2.6, 5.4],
    [-0.4, 6.1],
    [1.8, 5.4],
  ]) {
    box(x, 0.7, z, 0.6, 0.08, 0.28, 0xd8324a)
    for (const q of [-0.26, 0.26])
      box(x + q, 0.75, (z + 5.4) / 2, 0.04, 2.3, 0.04, grey)
  }
  // Something on a spring.
  for (const [x, z, c] of [
    [5.6, -5, 0x3f9a5a],
    [7.2, -3, 0xe8743a],
  ]) {
    box(x, 0.15, z, 0.26, 0.5, 0.26, iron)
    box(x, 0.6, z, 0.4, 0.5, 1.2, c)
    box(x, 1, z + 0.5, 0.34, 0.6, 0.4, c)
  }
  // ------------------------------------------------------ volleyball, the beach
  at(...NET)
  box(0, -0.6, 0, 27.6, 0.72, 14.6, 0x8a6a4c)
  box(0, -0.6, 0, 27, 0.78, 14, 0xdcc99c, 0xdcc99c, PLAIN, 0.4)
  for (const q of [-4.6, 4.6]) box(0, 0.1, q, 0.16, 2.9, 0.16, iron)
  box(0, 1.85, 0, 0.05, 0.8, 9.2, 0xd8d0dc, white, PLAIN, 0.3)
  for (const q of [-1, 1]) {
    flat(q * 8.4 - 0.05, q * 8.4 + 0.05, -4.4, 4.4, 0x3f7ac0, 0.22)
    flat(-8.4, 8.4, q * 4.4 - 0.05, q * 4.4 + 0.05, 0x3f7ac0, 0.22)
  }
  k.reset()
  const strand = (a: number, b: number, v0: number, v1: number) => {
    for (let u = a; u < b; u += 3)
      for (let v = v0; v < v1; v += 3) {
        const p = (i: number, j: number): [number, number, number] => {
          const [x, z] = inPark(u + i, v + j)
          return [x, max(0.55, height(x, z) / LIFT) + 0.1, z]
        }
        const [x, z] = inPark(u + 1.5, v + 1.5)
        if (height(x, z) < -0.5) continue
        quad(p(0, 3), p(3, 3), p(3, 0), p(0, 0), 0xe0cc9e, PLAIN, 0.45)
      }
  }
  strand(252, 306, -72, -54)
  strand(354, 396, -84, -66)
  // Two chairs and a boat somebody pulled up.
  for (const [u, v, c] of [
    [264, -58, 0xe8b83a],
    [270, -59, 0x3f9a5a],
    [288, -58, 0xe8743a],
  ]) {
    at(u, v, 0.3)
    box(0, 0.3, 0, 0.8, 0.12, 0.8, c)
    box(0, 0.4, 0.4, 0.8, 0.9, 0.12, c)
  }
  // --------------------------------------------------------------- the shelter
  // Open on the lake side, with the washrooms at the back and the hill behind.
  at(...SHELTER)
  box(0, -1, 0, 34, 1.15, 15, 0x9a94a4)
  box(0, 0, 6.6, 32, 3.4, 0.6, 0xb0a08c)
  for (const q of [-1, 1]) box(q * 12.4, 0, 3, 7.4, 3.2, 7, 0xb8a894, 0xb8a894)
  for (const x of [-15.4, -8, 0, 8, 15.4])
    box(x, 0, -5.8, 0.7, 3.4, 0.7, 0x8a7a6c)
  box(0, 3.3, 0, 35.4, 0.6, 16.4, 0x6a5648, 0x54465a)
  box(0, 3.9, 0, 26, 0.5, 9, 0x6a5648, 0x54465a)
  for (const q of [-1, 1]) {
    box(q * 12.4, 0, -0.56, 1.2, 2.3, 0.12, 0x3f6f9a)
    box(q * 10, 0, -0.56, 1.2, 2.3, 0.12, 0x3f6f9a)
  }
  for (const x of [-5, 0, 5]) {
    box(x, 0.75, -1.4, 2.2, 0.1, 0.9, 0xa07a54)
    for (const q of [-0.8, 0.8])
      box(x, 0.45, -1.4 + q, 2.2, 0.08, 0.35, 0xa07a54)
    box(x, 0.1, -1.4, 0.2, 0.7, 1.2, iron)
    box(x, 3.15, 0, 1.6, 0.12, 0.3, 0xfff0d0, 0, LIGHT, 1)
  }
  // ------------------------------------------ the Bernard-Hoover boathouse, 1915
  // Two floors under a gable, a two-story wing each side, and the big doors on
  // the lake. Home to the Mendota Rowing Club.
  at(...HOUSE)
  const shingle = 0x7a8a8c,
    trim = 0xe8e2d6,
    roof = 0x4e4458
  box(0, -1.4, 0, 27, 1.6, 15, 0x8a8494)
  box(0, 0.1, 0, 13, 6.2, 14.4, shingle)
  gable(0, 6.3, 0, 14.4, 4, 15.6, roof, false, shingle)
  for (const q of [-1, 1]) {
    box(q * 9.6, 0.1, 1, 6.2, 5.4, 11, shingle)
    box(q * 9.6, 5.5, 1, 7, 0.4, 11.8, roof)
    for (const y of [1.2, 3.8]) {
      box(q * 9.6, y - 0.1, -4.54, 2.6, 1.6, 0.1, trim)
      box(q * 9.6, y, -4.6, 2.3, 1.4, 0.1, 0xffd890, 0xffd890, WINDOWS, 0.5)
      box(q * 12.74, y, 1, 0.1, 1.4, 2.4, 0xffd890, 0xffd890, WINDOWS, 0.5)
    }
    // The boat doors.
    box(q * 3.2, 0.1, -7.24, 5.4, 3.1, 0.1, trim)
    box(q * 3.2, 0.1, -7.3, 4.9, 2.8, 0.1, 0x3f6a5a)
    for (const y of [0.9, 1.8])
      box(q * 3.2, y, -7.36, 4.9, 0.08, 0.06, 0x2f5244)
  }
  for (const x of [-4, 0, 4]) {
    box(x, 3.9, -7.24, 2, 1.8, 0.1, trim)
    box(x, 4, -7.3, 1.7, 1.6, 0.1, 0xffd890, 0xffd890, WINDOWS, 0.5)
    box(x, 1.4, 7.24, 1.8, 1.5, 0.1, 0xffd890, 0xffd890, WINDOWS, 0.5)
    box(x, 4, 7.24, 1.8, 1.5, 0.1, 0xffd890, 0xffd890, WINDOWS, 0.5)
  }
  box(0, 7.3, -7.7, 2.2, 1.4, 0.2, trim)
  box(0, 7.4, -7.8, 1.9, 1.2, 0.1, 0xffd890, 0xffd890, WINDOWS, 0.5)
  // Shells on racks, and the slope they are carried down.
  for (const y of [0.8, 1.5]) {
    box(-17, y, -2, 0.7, 0.3, 13, 0xe8dcc0)
    box(-18.2, y, -2, 0.7, 0.3, 13, 0xd8324a)
  }
  for (const z of [-6, 2]) box(-17.6, 0, z, 2.6, 2, 0.16, iron)
  k.reset()
  way(
    [
      [366, -56],
      [366, -72],
    ],
    4.4,
    0x8a8494,
  )
  // Benches and lamps down the lake path.
  for (const [u, v] of [
    [60, -121],
    [110, -105.5],
    [150, -90],
    [186, -73.5],
    [312, -56],
  ]) {
    at(u, v + 3.2)
    box(0, 0.42, 0, 1.9, 0.1, 0.5, 0xa07a54)
    box(0, 0.55, 0.26, 1.9, 0.5, 0.08, 0xa07a54)
    for (const q of [-0.7, 0.7]) box(q, 0, 0, 0.1, 0.42, 0.42, iron)
    box(2.6, 0, 0.4, 0.16, 3.6, 0.16, iron)
    box(2.6, 3.6, 0.4, 0.5, 0.55, 0.5, 0xffe6b0, 0xffe6b0, LIGHT, 1)
  }
  k.reset()
}
