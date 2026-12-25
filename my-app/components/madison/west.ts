// Observatory Drive from the hill down to Willow Creek: the garden, the courts,
// the lit turf and the crossings, in the places OpenStreetMap has them.
import { tools, type Kit } from "./avenue"
const { sin, cos, PI, max, min } = Math

export const TURF = { x0: -2784, x1: -2600, z0: -316, z1: -214 }
export const GARDEN = { x0: -2441, x1: -2327, z0: -312, z1: -212 }
// Tennis by Cole, tennis and basketball across the path. Color, then whether
// there are hoops.
export const COURTS: [number, number, number, boolean][] = [
  ...[0, 1, 2, 3, 4, 5].map((i): [number, number, number, boolean] => [
    -2557.5 + i * 13.9,
    -251.6,
    0x2f6f8a,
    false,
  ]),
  [-2461, -258, 0x8a4a50, true],
  [-2447.4, -258, 0x8a4a50, true],
  [-2461, -224, 0x3f7a5a, false],
  [-2447.4, -224, 0x3f7a5a, false],
]
// The asphalt behind Sellery and the sand behind Witte, off the aerial photo.
export const SELLERY: [number, number, number, boolean][] = [
  [-1263, 384.6, 0x4c5a78, true],
  [-1247.4, 384.6, 0x4c5a78, true],
]
export const WITTE = { x0: -1001, x1: -973, z0: 384.6, z1: 410.4 }
// The middle of each court on it.
export const BEACH: [number, number][] = [
  [-994, 397.5],
  [-980, 397.5],
]
export function onWest(x: number, z: number) {
  return (
    (x > -1273 && x < -1237 && z > 370 && z < 399) ||
    (x > WITTE.x0 - 2 && x < WITTE.x1 + 2 && z > 382 && z < 412) ||
    (x > TURF.x0 - 4 && x < TURF.x1 + 4 && z > TURF.z0 && z < TURF.z1) ||
    (x > -2578 && x < GARDEN.x1 + 2 && z > GARDEN.z0 && z < GARDEN.z1) ||
    (x < -2050 && z > -240 && z < -188 && z > -217 - (x > -2215 ? 22 : 0))
  )
}
export function buildWest(k: Kit) {
  const { PLAIN, LIGHT, PAVE, height, box, quad } = k
  const { up, lay, sign } = tools(k)
  k.reset()
  const white = 0xe6def2,
    iron = 0x2b2440
  // Where the lakeshore path crosses Willow Creek: planks, posts and two rails.
  {
    const a: [number, number] = [-3047, -357.4],
      b: [number, number] = [-3004, -354.6],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      nx = -(b[1] - a[1]) / l,
      nz = (b[0] - a[0]) / l,
      ya = height(...a) + 0.12,
      yb = height(...b) + 0.12,
      p = (t: number, q: number, h: number): [number, number, number] => [
        a[0] + (b[0] - a[0]) * t + nx * q,
        ya + (yb - ya) * t + Math.sin(t * Math.PI) * 1.1 + h,
        a[1] + (b[1] - a[1]) * t + nz * q,
      ],
      wood = [0x8a6248, 0x93694c, 0x7e5a44],
      n = 48
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = (i + 1) / n
      quad(
        p(u, 2.3, 0),
        p(v, 2.3, 0),
        p(v, -2.3, 0),
        p(u, -2.3, 0),
        wood[i % 3],
        PAVE,
        0.2,
      )
      for (const q of [-2.3, 2.3])
        for (const [lo, hi] of [
          [-0.5, 0.02],
          [0.62, 0.74],
          [1.18, 1.34],
        ])
          for (const [f, g] of [
            [u, v],
            [v, u],
          ])
            quad(
              p(f, q, lo),
              p(g, q, lo),
              p(g, q, hi),
              p(f, q, hi),
              iron,
              PLAIN,
              0.2,
            )
      if (i % 6 === 0 || i === n - 1)
        for (const q of [-2.3, 2.3]) {
          const [x, y, z] = p(i === n - 1 ? 1 : u, q, 0)
          box(x, y - 4, z, 0.3, 5.5, 0.3, iron)
        }
    }
  }
  // ---------------------------------------------------------- the Cole courts
  lay(-2566, -2481, -268, -236, 0x4a4660, 0.36, PLAIN, 0.5)
  lay(-2469, -2440, -280, -207, 0x4a4660, 0.32, PLAIN, 0.5)
  lay(-1271.4, -1239, 371.6, 397.6, 0x3e3c54, 0.3, PLAIN, 0.5)
  for (const [x, z, c, hoops] of [...COURTS, ...SELLERY]) {
    // Twice as many to the block downtown, so there is less room behind a hoop.
    const end = z > 0 ? 12.9 : 15
    const y = up(x, z) + 0.46
    const line = (a: number, b: number, d: number, e: number) =>
      lay(x + a, x + b, z + d, z + e, white, 0.6, PAVE, 0.5)
    lay(x - 6.6, x + 6.6, z - end, z + end, c, 0.44, PLAIN, 0.7)
    lay(
      x - 5.5,
      x + 5.5,
      z - 12,
      z + 12,
      hoops ? (z > 0 ? 0x5a6a8a : 0xa05c50) : 0x3f5f9a,
      0.5,
      PLAIN,
      0.7,
    )
    for (const q of [-1, 1]) {
      line(q * 5.5 - 0.07, q * 5.5 + 0.07, -12, 12)
      line(-5.5, 5.5, q * 12 - 0.07, q * 12 + 0.07)
      if (hoops) {
        line(-1.9, 1.9, q * 6.6 - 0.07, q * 6.6 + 0.07)
        for (const a of [-1.9, 1.9])
          line(a - 0.07, a + 0.07, q > 0 ? 6.6 : -12, q > 0 ? 12 : -6.6)
        box(x, y, z + q * 12.8, 0.2, 3.4, 0.2, iron)
        box(
          x,
          y + 2.7,
          z + q * 12.2,
          1.9,
          1.2,
          0.1,
          0xe4dcea,
          white,
          PLAIN,
          0.4,
        )
        box(
          x,
          y + 2.8,
          z + q * 11.7,
          0.6,
          0.08,
          0.6,
          0xff7a3a,
          0xff7a3a,
          LIGHT,
          0.9,
        )
      } else {
        line(q * 4.1 - 0.07, q * 4.1 + 0.07, -12, 12)
        line(-4.1, 4.1, q * 6.4 - 0.07, q * 6.4 + 0.07)
        box(x + q * 6.2, y, z, 0.16, 1.2, 0.16, iron)
      }
    }
    if (hoops) line(-5.5, 5.5, -0.07, 0.07)
    else {
      line(-0.07, 0.07, -6.4, 6.4)
      box(x, y + 0.2, z, 12.4, 0.9, 0.06, 0x6a6484)
      box(x, y + 1.06, z, 12.4, 0.1, 0.1, white, white, PLAIN, 0.4)
    }
  }
  // Light poles down both sides of Cole's courts, and tall fences.
  for (const x of [-2561, -2519, -2479])
    for (const z of [-270, -233]) {
      box(x, up(x, z), z, 0.24, 11, 0.24, iron)
      for (const q of [-0.8, 0.8])
        box(x + q, up(x, z) + 10.8, z, 1.1, 0.4, 0.8, 0xfff4dc, 0, LIGHT, 1)
    }
  const fence = (x0: number, x1: number, z: number) => {
    for (let x = x0; x <= x1; x += 2.8) box(x, up(x, z), z, 0.1, 3.4, 0.1, iron)
    for (const h of [0.6, 1.6, 2.6, 3.6])
      lay(x0, x1, z - 0.05, z + 0.05, 0x5a5474, h, PLAIN)
  }
  fence(-2566, -2481, -236)
  fence(-2465, -2440, -207.5)
  for (let z = -279; z <= -208; z += 2.8)
    box(-2465, up(-2465, z), z, 0.1, 3.4, 0.1, iron)
  // Sand volleyball.
  lay(-2552, -2494, -231, -211, 0xd2c096, 0.38, PLAIN, 0.4)
  for (const x of [-2540, -2523, -2506]) {
    for (const q of [-4.6, 4.6])
      box(x + q, up(x, -221), -221, 0.16, 2.9, 0.16, iron)
    box(x, up(x, -221) + 1.7, -221, 9.2, 0.8, 0.05, 0xd8d0dc, white, PLAIN, 0.3)
  }
  // Witte's: one big square of sand with a wooden edge, and two nets.
  {
    const { x0, x1, z0, z1 } = WITTE,
      edge = 0x8a6a4c
    lay(x0, x1, z0, z1, 0xdcc99c, 0.34, PLAIN, 0.4)
    lay(x0 - 0.3, x1 + 0.3, z0 - 0.3, z0, edge, 0.5, PLAIN, 0.3)
    lay(x0 - 0.3, x1 + 0.3, z1, z1 + 0.3, edge, 0.5, PLAIN, 0.3)
    lay(x0 - 0.3, x0, z0, z1, edge, 0.5, PLAIN, 0.3)
    lay(x1, x1 + 0.3, z0, z1, edge, 0.5, PLAIN, 0.3)
    for (const [x, z] of BEACH) {
      for (const q of [-4.6, 4.6])
        box(x + q, up(x, z), z, 0.16, 2.9, 0.16, iron)
      box(x, up(x, z) + 1.7, z, 9.2, 0.8, 0.05, 0xd8d0dc, white, PLAIN, 0.3)
      // The lines are blue tape, pegged at the corners.
      for (const q of [-1, 1]) {
        lay(
          x + q * 4.4 - 0.05,
          x + q * 4.4 + 0.05,
          z - 8.4,
          z + 8.4,
          0x3f7ac0,
          0.4,
        )
        lay(
          x - 4.4,
          x + 4.4,
          z + q * 8.4 - 0.05,
          z + q * 8.4 + 0.05,
          0x3f7ac0,
          0.4,
        )
      }
    }
    // Somewhere to sit out a game, and somewhere to leave your shoes.
    for (const z of [390, 403]) {
      const x = x0 - 2.2,
        y = up(x, z)
      box(x, y + 0.42, z, 0.5, 0.1, 2.6, 0xa07a54)
      for (const q of [-1, 1]) box(x, y, z + q, 0.4, 0.42, 0.12, iron)
    }
  }
  // ------------------------------------------------------ the recreation fields
  {
    const { x0, x1, z0, z1 } = TURF
    for (let i = 0, x = x0; x < x1; i++, x += 9.32)
      lay(
        x,
        min(x1, x + 9.32),
        z0,
        z1,
        i % 2 ? 0x3f7a4e : 0x377048,
        0.34,
        PLAIN,
        0.85,
      )
    const line = (a: number, b: number, c: number, d: number, rgb = white) =>
      lay(a, b, c, d, rgb, 0.44, PAVE, 0.6)
    for (const cx of [-2738, -2646]) {
      for (const q of [-1, 1]) {
        line(cx + q * 43 - 0.14, cx + q * 43 + 0.14, z0 + 10, z1 - 8)
        line(
          cx - 43,
          cx + 43,
          q > 0 ? z1 - 8.2 : z0 + 10,
          q > 0 ? z1 - 7.9 : z0 + 10.3,
        )
        line(cx + q * 29 - 0.12, cx + q * 29 + 0.12, -282, -246)
        for (const v of [-282, -246])
          line(
            min(cx + q * 29, cx + q * 43),
            max(cx + q * 29, cx + q * 43),
            v - 0.12,
            v + 0.12,
          )
        const gx = cx + q * 43.4,
          gy = up(gx, -264) + 0.3
        for (const v of [-267.6, -260.4])
          box(gx, gy, v, 0.16, 2.6, 0.16, white, white, PLAIN, 0.4)
        box(gx, gy + 2.5, -264, 0.16, 0.16, 7.3, white, white, PLAIN, 0.4)
        for (let v = -267; v < -260; v += 0.9)
          box(gx + q * 0.9, gy, v, 0.05, 2.3, 0.05, 0xb8b0c8)
      }
      line(cx - 0.14, cx + 0.14, z0 + 10, z1 - 8)
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * PI * 2,
          b = ((i + 1) / 24) * PI * 2,
          y = up(cx, -264) + 0.5,
          p = (t: number, r: number): [number, number, number] => [
            cx + cos(t) * r,
            y,
            -264 + sin(t) * r,
          ]
        quad(p(b, 9.2), p(a, 9.2), p(a, 8.9), p(b, 8.9), white, PAVE, 0.6)
      }
    }
    // Six floodlight masts.
    for (const x of [-2778, -2692, -2606])
      for (const z of [z0 + 3, z1 - 2]) {
        const y = up(x, z)
        box(x, y, z, 0.5, 21, 0.5, 0x6a6480)
        box(x, y + 20, z, 4.6, 2.2, 0.4, 0x4a4660)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++)
            box(
              x - 1.7 + i * 1.13,
              y + 20.2 + j * 1,
              z + (z < -260 ? 0.3 : -0.3),
              0.9,
              0.7,
              0.2,
              0xfff8e4,
              0,
              LIGHT,
              1,
            )
      }
    for (let x = x0; x <= x1; x += 3)
      box(x, up(x, z1 + 1), z1 + 1, 0.1, 1.5, 0.1, iron)
    for (const h of [0.5, 1, 1.5])
      lay(x0, x1, z1 + 0.95, z1 + 1.05, 0x5a5474, h, PLAIN)
  }
  // Bus shelters at Babcock, Elm and the Bakke, benches between.
  for (const [x, z] of [
    [-2378, -207.4],
    [-2606, -208.2],
    [-2936, -212.6],
  ]) {
    k.place(x, z, 0, height(x, z) + 0.6)
    box(0, 2.6, 0, 7, 0.24, 2.4, 0x26407e)
    box(0, 0, -1, 7, 2.5, 0.1, 0x5a7ea8, 0x5a7ea8, PLAIN, 0.4)
    box(0, 2.45, 0, 6, 0.12, 0.3, 0xfff0d0, 0, LIGHT, 1)
    for (const q of [-3.4, 3.4]) box(q, 0, 0.9, 0.16, 2.6, 0.16, 0xd7cfe6)
    box(0, 0.5, -0.4, 4, 0.12, 0.6, 0xa9714e)
    sign("80", 0, 2.9, 1.2, 0.09, white, [1, 0])
  }
  k.reset()
}
