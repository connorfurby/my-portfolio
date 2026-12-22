// Observatory Drive from the hill down to Willow Creek: the garden, the courts,
// the lit turf and the crossings, in the places OpenStreetMap has them.
import { tools, type Kit } from "./avenue"
const { sin, cos, PI, max, abs, min } = Math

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
export function onWest(x: number, z: number) {
  return (
    (x > TURF.x0 - 4 && x < TURF.x1 + 4 && z > TURF.z0 && z < TURF.z1) ||
    (x > -2578 && x < GARDEN.x1 + 2 && z > GARDEN.z0 && z < GARDEN.z1) ||
    (x < -2050 && z > -240 && z < -188 && z > -217 - (x > -2215 ? 22 : 0))
  )
}
export function buildWest(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, height, box, ring, gable, quad } = k
  const { pick, up, lay, walk, sign, lamp } = tools(k)
  k.reset()
  const side = 0x85799c,
    road = 0x54476e,
    white = 0xe6def2,
    iron = 0x2b2440
  // Babcock, Elm and Willow Drives.
  for (const [x, z0, z1] of [
    [-2319, -330, -120],
    [-2587, -396, -120],
  ]) {
    lay(x - 7, x + 7, z0, z1, side, 0.4)
    lay(x - 4, x + 4, z0, z1, road, 0.6)
    lay(x - 0.12, x + 0.12, z0, z1, 0xffc531, 0.7, PAVE, 0.7)
    for (const q of [-1, 1])
      for (let v = -4; v < 4; v += 1.6)
        lay(
          x + q * 7.4 - 1.3,
          x + q * 7.4 + 1.3,
          -198 + v,
          -197.2 + v,
          white,
          0.86,
          PAVE,
          0.7,
        )
    k.place(x + 8.4, -188.6, 0, height(x, -188) + 0.4)
    box(0, 0, 0, 0.12, 3.4, 0.12, 0x8a8098)
    box(0, 3.4, 0, 3, 0.46, 0.08, 0x2f7a4a, 0x2f7a4a, PLAIN, 0.4)
    for (const [o, d] of [
      [0.05, 1],
      [-0.05, -1],
    ])
      sign("OBSERVATORY", 0, 3.45, o, 0.06, white, [d, 0], PLAIN, 0.7)
    k.reset()
  }
  // ------------------------------------------------- Allen Centennial Garden
  {
    const { x0, x1, z0, z1 } = GARDEN
    lay(x0, x1, z0, z1, 0x46684e, 0.3, PLAIN, 0.6)
    for (const [a, b] of [
      [
        [-2384, -212],
        [-2384, -310],
      ],
      [
        [-2438, -252],
        [-2330, -252],
      ],
      [
        [-2438, -290],
        [-2330, -290],
      ],
      [
        [-2420, -214],
        [-2350, -308],
      ],
    ] as [[number, number], [number, number]][])
      walk(a, b, 1.4, 0xb8a894, 0.46)
    // Beds in rows and rings, planted by color.
    const blooms = [
      0xe8506a, 0xf0a030, 0xffd166, 0xa86fd0, 0xf5e6f0, 0xd8407a, 0x5f8ad8,
    ]
    for (let i = 0; i < 34; i++) {
      const x = x0 + 6 + rand() * (x1 - x0 - 12),
        z = z0 + 6 + rand() * (z1 - z0 - 12)
      if (abs(x + 2411) < 15 && abs(z + 235) < 12) continue
      if (abs(x + 2350) < 15 && abs(z + 280) < 14) continue
      const r = 2 + rand() * 2.6,
        c = pick(blooms),
        y = up(x, z) + 0.3
      ring(x, y, z, r, r, 0.3, 0x8a7a74, 0x4a3a44, 12)
      for (let j = 0; j < r * 9; j++) {
        const a = rand() * PI * 2,
          q = Math.sqrt(rand()) * (r - 0.3)
        box(
          x + cos(a) * q,
          y + 0.3,
          z + sin(a) * q,
          0.42,
          0.3 + rand() * 0.6,
          0.42,
          rand() < 0.3 ? 0x4a7a58 : c,
          undefined,
          PLAIN,
          0.9,
        )
      }
    }
    // The pond, with stones and lily pads.
    const px = -2411,
      pz = -233,
      py = up(px, pz) + 0.4
    ring(px, py - 0.2, pz, 11.4, 11.4, 0.4, 0x9a8c84, 0x9a8c84, 20)
    ring(px, py + 0.16, pz, 10.4, 10.4, 0.1, 0x3f7a9a, 0x4a8aae, 20, PLAIN, 0.7)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2
      box(
        px + cos(a) * 11,
        py,
        pz + sin(a) * 11,
        1 + rand() * 0.8,
        0.5 + rand() * 0.5,
        1 + rand() * 0.6,
        pick([0x9a8c84, 0x8a7c78, 0xaa9a8e]),
      )
    }
    for (let i = 0; i < 14; i++) {
      const a = rand() * PI * 2,
        q = rand() * 9
      ring(
        px + cos(a) * q,
        py + 0.28,
        pz + sin(a) * q,
        0.5,
        0.5,
        0.05,
        0x5f9a58,
        0x5f9a58,
        6,
        PLAIN,
        0.3,
      )
      if (i % 3 === 0)
        box(
          px + cos(a) * q,
          py + 0.33,
          pz + sin(a) * q,
          0.3,
          0.26,
          0.3,
          0xf5c6dc,
          undefined,
          PLAIN,
          0.6,
        )
    }
    // Path lights, and strings of bulbs over the lawn.
    for (let i = 0; i < 26; i++) {
      const x = i % 2 ? -2384 + (i % 4 ? 2 : -2) : -2436 + i * 4,
        z = i % 2 ? -216 - i * 3.5 : i % 4 ? -250.4 : -291.6
      box(x, up(x, z), z, 0.12, 1.1, 0.12, iron)
      box(x, up(x, z) + 1.1, z, 0.4, 0.34, 0.4, 0xffe5aa, 0, LIGHT, 1)
    }
    for (let j = 0; j < 4; j++)
      for (let i = 0; i <= 36; i++) {
        const t = i / 36,
          x = -2404 + j * 13,
          z = -246 + t * 30
        box(
          x + sin(t * 9 + j) * 0.4,
          up(x, z) + 5.6 - sin(t * PI) * 1.4,
          z,
          0.24,
          0.24,
          0.24,
          pick([0xffe5aa, 0xffd166, 0xfff4dc]),
          0,
          LIGHT,
          1,
        )
        if (i % 36 === 0) box(x, up(x, z), z, 0.2, 5.8, 0.2, iron)
      }
    // A long pergola, and the gothic dean's house from 1896.
    for (let i = 0; i <= 8; i++)
      for (const q of [-1.8, 1.8]) {
        const x = -2425 + i * 3.4
        box(x, up(x, -266), -266 + q, 0.3, 3, 0.3, 0xc9bfd0)
      }
    for (let i = 0; i < 28; i++)
      box(
        -2426 + i * 1.04,
        up(-2411, -266) + 3,
        -266,
        0.18,
        0.24,
        5,
        i % 3 ? 0xc9bfd0 : 0x5f8a54,
      )
    k.place(-2350, -276, 0, height(-2350, -276) + 0.3)
    box(0, -1, -5, 13, 8, 10, 0xb59a80)
    gable(0, 7, -5, 14, 6, 11, 0x5a4658, true, 0xb59a80)
    gable(-3, 7, -1, 5.6, 5, 5, 0x5a4658, false, 0xb59a80)
    gable(3.6, 7, -1, 4.4, 4, 5, 0x5a4658, false, 0xb59a80)
    for (const u of [-5, -3, 1, 3.6, 5.6])
      for (const y of [1, 4.4]) {
        const [c, kind, glow] = lamp(0.6, 0x35406a, 0.3)
        box(u, y - 0.1, 0.04, 1.3, 2.1, 0.1, 0xe4dcd4)
        box(u, y, 0.1, 0.95, 1.8, 0.1, c, c, kind, glow)
      }
    box(-1, 0, 1.4, 8, 0.4, 2.8, 0x9a8c98)
    for (const u of [-4.8, -2, 0.4, 2.8])
      box(u, 0.4, 2.6, 0.24, 2.7, 0.24, 0xe4dcd4)
    box(-1, 3.1, 1.4, 8.4, 0.3, 3.2, 0xe4dcd4, 0x5a4658)
    for (const u of [5, -5]) box(u, 7, -7, 1.2, 7.6, 1.2, 0x9a6a58)
    k.reset()
    for (let x = x0; x < x1; x += 1.3)
      if (abs(x + 2384) > 3) box(x, up(x, -211), -211, 0.12, 1.2, 0.12, iron)
    lay(x0, x1, -211.1, -210.9, iron, 1.5)
    for (const q of [-3.4, 3.4]) {
      const x = -2384 + q
      box(x, up(x, -211), -211, 1, 2.6, 1, 0x9a6a58, 0xc9bfd0)
      box(x, up(x, -211) + 2.6, -211, 0.6, 0.7, 0.6, 0xffe5aa, 0, LIGHT, 1)
    }
    k.place(-2384, -210.4, 0, height(-2384, -211) + 0.3)
    sign("ALLEN GARDEN", 0, 3.4, 0, 0.13, 0xffe5aa, [1, 0])
    k.reset()
  }
  // ---------------------------------------------------------- the Cole courts
  lay(-2570, -2476, -278, -210, 0x45644e, 0.3, PLAIN, 0.6)
  lay(-2566, -2481, -268, -236, 0x4a4660, 0.36, PLAIN, 0.5)
  lay(-2469, -2440, -280, -207, 0x4a4660, 0.32, PLAIN, 0.5)
  for (const [x, z, c, hoops] of COURTS) {
    const y = up(x, z) + 0.46
    const line = (a: number, b: number, d: number, e: number) =>
      lay(x + a, x + b, z + d, z + e, white, 0.6, PAVE, 0.5)
    lay(x - 6.6, x + 6.6, z - 15, z + 15, c, 0.44, PLAIN, 0.7)
    lay(
      x - 5.5,
      x + 5.5,
      z - 12,
      z + 12,
      hoops ? 0xa05c50 : 0x3f5f9a,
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
  lay(-2552, -2494, -231, -211, 0xb89a78, 0.38, PLAIN, 0.4)
  for (const x of [-2540, -2523, -2506]) {
    for (const q of [-4.6, 4.6])
      box(x + q, up(x, -221), -221, 0.16, 2.9, 0.16, iron)
    box(x, up(x, -221) + 1.7, -221, 9.2, 0.8, 0.05, 0xd8d0dc, white, PLAIN, 0.3)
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
