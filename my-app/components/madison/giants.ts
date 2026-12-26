import type { Bit, Limb } from "./engine"
import type { Base, FoeSpec } from "./invaders"
import type { Art } from "./bossing"

// The newer bosses. Each has a body here, walks like one of the first lot, and has
// two to four attacks from bossing.ts. The later ones only come out once it's angry.
export type Giant =
  | "sunburst"
  | "bell"
  | "fryer"
  | "notice"
  | "group"
  | "final"
  | "statebird"
  | "boiler"
  | "supercell"
  | "vortex"
  | "towercrane"
  | "muskie"
  | "grill"
  | "overdue"
  | "replay"
  | "cow"
  | "vacancy"
  | "cicada"
const ink = 0x1a1433,
  white = 0xffffff,
  gold = 0xffd04a,
  { sin, cos, PI, min, round } = Math,
  shade = (n: number, k: number) => {
    const f = (s: number) => min(255, round(((n >> s) & 255) * k))
    return (f(16) << 16) | (f(8) << 8) | f(0)
  },
  none: Limb = { at: [0, 0, 0], bits: [] },
  two = (make: (s: number) => Limb): Limb[] => [-1, 1].map(make),
  each = (n: number, make: (i: number) => Bit): Bit[] =>
    Array.from({ length: n }, (_, i) => make(i))
const eyes = (y: number, z: number, gap: number, c: number, s = 0.26): Bit[] =>
  [-1, 1].flatMap((k): Bit[] => [
    [k * gap, y, z, s, s, 0.05, c, 1],
    [k * gap, y + 0.03, z + 0.03, s * 0.45, s * 0.6, 0.05, ink],
    // Cross about something.
    [k * gap, y + s, z + 0.02, s * 1.3, 0.07, 0.06, ink, 0, 0],
  ])
const legs = (c: number, x: number, tall: number, w = 0.28): Limb[] =>
  two((s) => ({
    at: [s * x, tall, 0],
    bits: [
      [s * x, 0.1, 0, w, tall, w, shade(c, 0.75)],
      [s * x, 0, 0.1, w + 0.14, 0.18, w + 0.3, shade(c, 0.5)],
    ],
  }))
const arms = (
  c: number,
  x: number,
  y: number,
  long: number,
  w = 0.26,
): Limb[] =>
  two((s) => ({
    at: [s * x, y, 0],
    bits: [
      [s * (x + 0.06), y - long, 0, w, long, w, shade(c, 0.8)],
      [s * (x + 0.06), y - long - 0.2, 0.04, w + 0.16, 0.34, w + 0.18, c],
    ],
  }))
const body = (y: number, bits: Bit[]): Limb => ({ at: [0, y, 0], bits })

// A Terrace chair, folded out, with the sun in its back.
const chair = (): Limb[] => {
  const c = 0xffb02e,
    d = 0xd8801a
  return [
    body(0.9, [
      [0, 0.84, 0, 1.7, 0.14, 1.5, c],
      ...each(5, (i) => [-0.64 + i * 0.32, 0.98, 0, 0.1, 0.05, 1.4, d]),
      [0, 0.98, -0.7, 1.5, 0.2, 0.14, d],
      // The rays, fanned out of the seat.
      ...each(7, (i): Bit => {
        const a = ((i - 3) / 3) * 0.95
        return [
          sin(a) * 0.78,
          1.1 + cos(a) * 0.36,
          -0.74,
          0.17,
          0.95,
          0.12,
          i % 2 ? 0xffe07a : c,
          i % 2 ? 0.5 : 0.15,
        ]
      }),
      ...each(9, (i): Bit => {
        const a = ((i - 4) / 4) * 1.2
        return [sin(a) * 1.16, 1.12 + cos(a) * 1.16, -0.74, 0.34, 0.2, 0.18, c]
      }),
      [0, 1.02, -0.68, 0.7, 0.44, 0.16, 0xffe07a, 1],
      ...eyes(1.7, -0.62, 0.3, 0xff4a3a, 0.28),
      [0, 1.4, -0.6, 0.6, 0.1, 0.06, ink],
      [0, 0.6, -0.86, 0.5, 0.5, 0.12, 0xffe07a, 1],
    ]),
    none,
    ...two((s) => ({
      at: [s * 0.9, 1.4, 0],
      bits: [
        [s * 0.92, 1.42, 0, 0.16, 0.14, 1.5, d],
        [s * 0.92, 0.84, 0.66, 0.14, 0.6, 0.14, d],
      ],
    })),
    ...two((s) => ({
      at: [s * 0.7, 0.86, 0],
      bits: [
        [s * 0.74, 0, 0.6, 0.16, 0.9, 0.16, d],
        [s * 0.74, 0, -0.6, 0.16, 0.9, 0.16, d],
        [s * 0.74, 0, 0, 0.18, 0.12, 1.5, shade(d, 0.7)],
      ],
    })),
  ]
}
// One bell out of the carillon, still swinging.
const bell = (): Limb[] => [
  body(1, [
    [0, 0.6, 0, 2.1, 0.3, 2.1, 0xb8762a],
    [0, 0.9, 0, 1.8, 0.4, 1.8, 0xd8963a],
    [0, 1.3, 0, 1.5, 0.7, 1.5, 0xe0a44a],
    [0, 2, 0, 1.2, 0.4, 1.2, 0xc8862e],
    [0, 2.4, 0, 0.5, 0.3, 0.3, 0x8a5a2a],
    [0, 1.06, 0, 1.86, 0.1, 1.86, 0x9a5a20],
    ...eyes(1.6, 0.76, 0.32, 0xfff6a0, 0.3),
    [0, 1.26, 0.77, 0.7, 0.12, 0.05, ink],
    [0, 0.34, 0, 0.5, 0.4, 0.5, 0xffe07a, 0.8],
  ]),
  none,
  ...arms(0xb8762a, 1.02, 1.8, 0.9, 0.3),
  ...legs(0x8a5a2a, 0.5, 0.6, 0.36),
]
const fryer = (): Limb[] => [
  body(0.8, [
    [0, 0.4, 0, 2, 1.5, 1.5, 0xb8b2c4],
    [0, 0.5, 0.76, 1.6, 0.8, 0.05, 0x8f88a0],
    [0, 1.9, 0, 1.8, 0.12, 1.3, 0xffb03c, 1],
    ...each(12, (i) => [
      -0.7 + (i % 6) * 0.28,
      1.98 + (i % 3) * 0.09,
      -0.4 + ((i * 5) % 7) * 0.13,
      0.26,
      0.22,
      0.24,
      i % 2 ? 0xe89a3a : 0xffc56a,
    ]),
    ...eyes(1.4, 0.76, 0.44, 0xff5a3a, 0.32),
    [0, 1.06, 0.79, 1, 0.14, 0.05, ink],
    ...each(4, (i) => [
      -0.6 + i * 0.4,
      0.62,
      0.8,
      0.2,
      0.2,
      0.08,
      i ? ink : 0xff5a3a,
      i ? 0 : 1,
    ]),
    [0, 0.7, -0.8, 0.7, 0.7, 0.12, 0xff7a3a, 1],
  ]),
  none,
  // A basket on each arm.
  ...two((s) => ({
    at: [s * 1.1, 1.6, 0],
    bits: [
      [s * 1.16, 1.5, 0.5, 0.12, 0.12, 1.2, ink],
      [s * 1.16, 1.1, 1.3, 0.6, 0.5, 0.7, 0x8f88a0],
      [s * 1.16, 1.5, 1.3, 0.5, 0.2, 0.6, 0xffc56a],
    ],
  })),
  ...legs(0x8f88a0, 0.6, 0.46, 0.34),
]
// Parking meter, with a boot for a foot.
const notice = (): Limb[] => [
  body(1.2, [
    [0, 0.7, 0, 0.6, 1.4, 0.6, 0x6f688a],
    [0, 2, 0, 1.6, 1.2, 0.9, 0x8f88a0],
    [0, 3.2, 0, 1.2, 0.3, 0.8, 0xa8a2ba],
    [0, 2.5, 0.46, 1.2, 0.5, 0.05, 0xff3a4a, 0.9],
    ...eyes(2.62, 0.5, 0.3, 0xffe07a, 0.26),
    [0, 2.16, 0.47, 0.8, 0.1, 0.05, ink],
    [0.4, 1.7, 0.4, 0.5, 0.7, 0.05, 0xfff6e0],
    [0.4, 2, 0.43, 0.36, 0.06, 0.03, 0xff3a4a],
    [0, 2.1, -0.5, 0.6, 0.6, 0.12, 0xffe07a, 1],
  ]),
  none,
  ...arms(0x6f688a, 0.9, 2.4, 1.2, 0.24),
  ...two((s) => ({
    at: [s * 0.4, 0.8, 0],
    bits: [
      [s * 0.44, 0.2, 0, 0.3, 0.7, 0.3, 0x6f688a],
      [s * 0.44, 0, 0.1, 0.7, 0.44, 0.9, gold],
      [s * 0.44, 0.1, 0.56, 0.5, 0.1, 0.06, ink],
    ],
  })),
]
// Four people, one of whom is doing anything.
const group = (): Limb[] => {
  const faces = [0xf2c9a0, 0xb07a50, 0x7a5238, 0xe8b088],
    shirts = [0xc5203a, 0x3b6ab8, 0x3f9a6a, 0x9a6ad8]
  return [
    body(1, [
      [0, 0.6, 0, 2.2, 1.2, 1.4, 0x4a4270],
      ...shirts.map((c, i): Bit => [
        -0.8 + i * 0.54,
        1.1,
        i % 2 ? 0.3 : -0.1,
        0.56,
        0.9,
        0.9,
        c,
      ]),
      ...faces.flatMap((c, i): Bit[] => {
        const x = -0.8 + i * 0.54,
          z = i % 2 ? 0.34 : -0.06,
          y = 2 + (i % 2) * 0.24
        return [
          [x, y, z, 0.5, 0.5, 0.5, c],
          [
            x,
            y + 0.42,
            z - 0.04,
            0.56,
            0.2,
            0.54,
            [ink, 0x8a4a1a, ink, 0xe8c04a][i],
          ],
          [
            x - 0.12,
            y + 0.18,
            z + 0.26,
            0.1,
            0.1,
            0.03,
            i === 3 ? ink : 0xff3a4a,
            i === 3 ? 0 : 1,
          ],
          [
            x + 0.12,
            y + 0.18,
            z + 0.26,
            0.1,
            0.1,
            0.03,
            i === 3 ? ink : 0xff3a4a,
            i === 3 ? 0 : 1,
          ],
        ]
      }),
      // The laptop they share.
      [0, 0.8, 0.86, 1, 0.08, 0.6, 0xb8b2c4],
      [0, 0.86, 1.14, 1, 0.64, 0.06, 0x8f88a0],
      [0, 0.92, 1.1, 0.86, 0.5, 0.04, 0x9fe8f0, 1],
      [0, 0.9, -0.76, 0.7, 0.7, 0.12, 0xffe07a, 1],
    ]),
    none,
    ...arms(0x4a4270, 1.2, 1.6, 0.9, 0.3),
    ...legs(0x4a4270, 0.6, 0.66, 0.4),
  ]
}
const final = (): Limb[] => [
  body(0.9, [
    [0, 0.5, 0, 2, 2.6, 0.24, 0x4a7ad8],
    [0, 0.56, -0.18, 1.9, 2.48, 0.2, 0xfff6e0],
    [0, 0.5, -0.36, 2, 2.6, 0.14, 0x3a62b8],
    [0, 2.4, 0.14, 1.3, 0.3, 0.03, 0xfff6e0],
    ...each(3, (i) => [0, 0.9 + i * 0.22, 0.14, 1.4, 0.05, 0.03, 0x9fb8f0]),
    ...eyes(1.9, 0.14, 0.4, 0xff4a4a, 0.34),
    [0, 1.56, 0.15, 0.8, 0.12, 0.04, ink],
    // It has already been graded.
    [0.7, 2.6, 0.16, 0.34, 0.34, 0.04, 0xff3a4a, 1],
    [0, 1.2, -0.46, 0.7, 0.7, 0.1, 0xffe07a, 1],
  ]),
  none,
  // Number two pencils.
  ...two((s) => ({
    at: [s * 1.16, 2.1, 0],
    bits: [
      [s * 1.2, 0.8, 0, 0.26, 1.5, 0.26, gold],
      [s * 1.2, 2.3, 0, 0.28, 0.3, 0.28, 0xff8a9a],
      [s * 1.2, 2.2, 0, 0.3, 0.1, 0.3, 0xb8b2c4],
      [s * 1.2, 0.5, 0, 0.18, 0.3, 0.18, 0xf2d0a0],
      [s * 1.2, 0.34, 0, 0.09, 0.18, 0.09, ink],
    ],
  })),
  ...legs(0x3a62b8, 0.5, 0.52, 0.3),
]
// The mosquito, which everybody says is the state bird.
const statebird = (): Limb[] => [
  {
    at: [0, 0.6, 0],
    bits: [
      [0, 0.3, 0, 0.9, 0.8, 1.2, 0x5a4a6a],
      ...each(5, (i) => [
        0,
        0.2 - i * 0.1,
        -0.8 - i * 0.4,
        0.8 - i * 0.1,
        0.6 - i * 0.05,
        0.42,
        i % 2 ? 0x6a5a7a : 0xc5203a,
        i % 2 ? 0 : 0.3,
      ]),
      [0, 0.5, 0.9, 0.7, 0.7, 0.7, 0x4a3a5a],
      [-0.34, 0.76, 1.1, 0.34, 0.4, 0.4, 0xff3a4a, 1],
      [0.34, 0.76, 1.1, 0.34, 0.4, 0.4, 0xff3a4a, 1],
      [0, 0.5, 1.8, 0.1, 0.1, 1.5, ink],
      [0, 0.44, 2.6, 0.06, 0.06, 0.4, 0xff8a9a, 0.7],
      ...each(6, (i) => [
        (i % 2 ? 1 : -1) * 0.9,
        -0.5,
        -0.4 + (i >> 1) * 0.5,
        0.08,
        1,
        0.08,
        ink,
      ]),
      ...each(6, (i) => [
        (i % 2 ? 1 : -1) * 0.6,
        0.4,
        -0.4 + (i >> 1) * 0.5,
        0.7,
        0.08,
        0.08,
        ink,
      ]),
      [-1.2, 1.1, -0.2, 1.8, 0.05, 0.7, 0xd8e8f8, 0.4],
      [1.2, 1.1, -0.2, 1.8, 0.05, 0.7, 0xd8e8f8, 0.4],
      [0, -0.1, 0, 0.7, 0.12, 0.7, 0xffe07a, 1],
    ],
  },
]
const boiler = (): Limb[] => [
  body(1, [
    [0, 0.5, 0, 2, 2, 1.5, 0x8a3a2a],
    [0, 2.5, 0, 1.6, 0.3, 1.2, 0x6a2a24],
    ...[0.6, 1.4, 2.2].map((y): Bit => [0, y, 0, 2.1, 0.14, 1.6, 0x5a2420]),
    [0, 0.8, 0.77, 1.1, 0.6, 0.06, ink],
    ...each(4, (i) => [
      -0.36 + i * 0.24,
      0.84,
      0.81,
      0.12,
      0.5,
      0.05,
      0xff8a3a,
      1,
    ]),
    ...eyes(1.8, 0.77, 0.44, 0xffe07a, 0.34),
    [0.7, 2.7, -0.2, 0.4, 1, 0.4, 0x5a2420],
    [-0.5, 2.7, 0.2, 0.3, 0.6, 0.3, 0x5a2420],
    [0, 1.1, -0.8, 0.8, 0.8, 0.1, 0xffe07a, 1],
  ]),
  none,
  ...arms(0x6f688a, 1.12, 2, 1.2, 0.34),
  ...legs(0x5a2420, 0.6, 0.6, 0.44),
]
const supercell = (): Limb[] => [
  {
    at: [0, 0.6, 0],
    bits: [
      [0, 0.4, 0, 3, 0.9, 2, 0x5a5478],
      [-0.9, 0.9, 0.1, 1.4, 0.8, 1.5, 0x6a648a],
      [0.8, 1, -0.2, 1.6, 0.9, 1.5, 0x625c82],
      [0, 1.5, 0, 1.4, 0.8, 1.2, 0x7a749a],
      [0, 0.2, 0, 2.2, 0.3, 1.5, 0x4a4468],
      ...eyes(0.8, 1.02, 0.6, 0xfff6a0, 0.4),
      ...each(5, (i) => [
        -1 + i * 0.5,
        -0.3 - (i % 2) * 0.2,
        0.2 - (i % 3) * 0.3,
        0.12,
        0.6,
        0.12,
        0xffe07a,
        1,
      ]),
      // A funnel, for later.
      ...each(5, (i) => [
        sin(i) * 0.14,
        -0.2 - i * 0.36,
        0,
        0.9 - i * 0.16,
        0.36,
        0.9 - i * 0.16,
        0x8a84a8,
      ]),
      [0, 0.1, 0, 0.7, 0.2, 0.7, 0xffe07a, 1],
    ],
  },
]
const vortex = (): Limb[] => [
  body(1, [
    [0, 0.5, 0, 2, 1.3, 1.6, 0xd8ecff],
    [0, 1.8, 0, 1.5, 0.5, 1.2, 0xb8dcf8],
    ...each(8, (i) => [
      cos((i / 8) * 2 * PI) * 1.1,
      0.6 + (i % 3) * 0.4,
      sin((i / 8) * 2 * PI) * 0.9,
      0.3,
      0.7,
      0.3,
      0x8fd0f8,
      0.4,
    ]),
    [0, 1, -0.86, 0.7, 0.7, 0.12, 0xffe07a, 1],
  ]),
  {
    at: [0, 2.2, 0],
    bits: [
      [0, 2.2, 0, 1.2, 1, 1.1, 0xeaf6ff],
      ...eyes(2.6, 0.56, 0.3, 0x3a9aff, 0.32),
      [0, 2.36, 0.57, 0.6, 0.1, 0.04, ink],
      ...each(5, (i) => [
        -0.5 + i * 0.25,
        3.1,
        0,
        0.18,
        0.5 + (i % 2) * 0.4,
        0.18,
        0x8fd0f8,
        0.5,
      ]),
      ...each(4, (i) => [
        -0.36 + i * 0.24,
        1.96,
        0.5,
        0.14,
        0.34,
        0.12,
        0xb8dcf8,
      ]),
    ],
  },
  ...arms(0xb8dcf8, 1.14, 1.9, 1.2, 0.44),
  ...legs(0xb8dcf8, 0.56, 0.56, 0.5),
]
const towercrane = (): Limb[] => [
  body(1, [
    [0, 0.5, 0, 1.5, 0.7, 1.5, 0xffc02a],
    ...each(6, (i) => [
      i % 2 ? 0.26 : -0.26,
      1.2 + (i >> 1) * 0.7,
      0,
      0.14,
      0.7,
      0.14,
      0xffc02a,
    ]),
    ...each(6, (i) => [0, 1.3 + i * 0.34, 0, 0.6, 0.09, 0.2, 0xe09a1a]),
    [0, 3.2, 0.1, 0.9, 0.8, 0.9, 0xffd04a],
    [0, 3.4, 0.56, 0.8, 0.5, 0.04, 0x6fb0c8, 0.5],
    ...eyes(3.5, 0.6, 0.2, 0xff3a4a, 0.22),
    // The jib, the counterweight and the hook.
    [0, 4, 1.4, 0.3, 0.26, 3.4, 0xffc02a],
    [0, 4, -0.9, 0.7, 0.6, 0.7, 0x8f88a0],
    [0, 2.6, 2.8, 0.05, 1.4, 0.05, ink],
    [0, 2.3, 2.8, 0.4, 0.34, 0.4, 0xff3a4a],
    [0, 0.6, -0.8, 0.7, 0.6, 0.12, 0xffe07a, 1],
  ]),
  none,
  none,
  none,
  ...two((s) => ({
    at: [s * 0.8, 0.5, 0],
    bits: [
      [s * 0.8, 0, 0, 0.5, 0.6, 2, 0x4a4270],
      ...each(4, (i) => [
        s * 0.8,
        0.06,
        -0.7 + i * 0.46,
        0.54,
        0.4,
        0.3,
        0x6f688a,
      ]),
    ],
  })),
]
const muskie = (): Limb[] => [
  body(0.9, [
    [0, 0.5, 0, 1.2, 1.1, 2.4, 0x8a9a5a],
    [0, 0.4, 0.1, 1, 0.4, 2.2, 0xe8e0b8],
    [0, 0.6, -1.6, 0.8, 0.8, 1, 0x7a8a4e],
    [0, 0.3, -2.4, 0.2, 1.6, 0.8, 0xc56a3a],
    [0, 1.6, -1, 0.14, 0.6, 0.9, 0xc56a3a],
    ...each(8, (i) => [
      i % 2 ? 0.62 : -0.62,
      0.8,
      -1 + (i >> 1) * 0.6,
      0.05,
      0.6,
      0.18,
      0x5e6e3e,
    ]),
    [0, 0.8, -1.05, 0.9, 0.5, 0.1, 0xffe07a, 1],
  ]),
  {
    at: [0, 1, 1.2],
    bits: [
      [0, 0.9, 1.8, 1.1, 0.5, 1.4, 0x8a9a5a],
      [0, 0.5, 1.7, 0.9, 0.3, 1.2, 0x7a8a4e],
      ...each(10, (i) => [
        i % 2 ? 0.44 : -0.44,
        0.74,
        1.3 + (i >> 1) * 0.26,
        0.1,
        0.24,
        0.1,
        white,
      ]),
      [-0.56, 1.24, 1.5, 0.08, 0.26, 0.26, 0xffe07a, 1],
      [0.56, 1.24, 1.5, 0.08, 0.26, 0.26, 0xffe07a, 1],
      // Somebody's best lure.
      [0.3, 0.3, 2.4, 0.16, 0.4, 0.16, 0xff3a4a, 0.4],
    ],
  },
  ...two((s) => ({
    at: [s * 0.7, 0.8, 0.4],
    bits: [[s * 1, 0.6, 0.4, 0.7, 0.1, 0.5, 0xc56a3a]],
  })),
  ...legs(0xc56a3a, 0.44, 0.44, 0.3),
]
const grill = (): Limb[] => [
  body(1.1, [
    [0, 1, 0, 2, 0.9, 1.5, 0x3a3050],
    [0, 1.9, 0, 1.8, 0.1, 1.3, 0xff6a2a, 1],
    ...each(6, (i) => [-0.75 + i * 0.3, 2, 0, 0.07, 0.06, 1.3, 0xb8b2c4]),
    ...each(5, (i) => [
      -0.6 + i * 0.3,
      2.06,
      (i % 2) * 0.3 - 0.1,
      0.2,
      0.2,
      0.7,
      0xc5703a,
    ]),
    // The lid, thrown open.
    [0, 2.2, -0.9, 2, 1.1, 0.3, 0xc5203a],
    [0, 3.2, -0.8, 1.6, 0.3, 0.4, 0xc5203a],
    ...eyes(1.4, 0.77, 0.44, 0xffb03c, 0.32),
    [0, 1.12, 0.78, 0.9, 0.12, 0.05, 0xff6a2a, 1],
    [0, 1.1, -0.82, 0.8, 0.6, 0.12, 0xffe07a, 1],
  ]),
  none,
  // Tongs in one hand and a spatula in the other.
  {
    at: [-1.2, 1.7, 0],
    bits: [
      [-1.26, 1.6, 0.6, 0.18, 0.18, 1.3, 0x3a3050],
      [-1.36, 1.6, 1.6, 0.08, 0.14, 1, 0xb8b2c4],
      [-1.14, 1.6, 1.6, 0.08, 0.14, 1, 0xb8b2c4],
    ],
  },
  {
    at: [1.2, 1.7, 0],
    bits: [
      [1.26, 1.6, 0.6, 0.18, 0.18, 1.3, 0x3a3050],
      [1.26, 1.6, 1.6, 0.7, 0.08, 0.8, 0xb8b2c4],
    ],
  },
  ...legs(0x4a4270, 0.6, 1, 0.24),
]
const overdue = (): Limb[] => [
  body(0.8, [
    ...each(6, (i): Bit => [
      sin(i * 2.3) * 0.16,
      0.5 + i * 0.42,
      cos(i * 1.7) * 0.12,
      1.7 - i * 0.08,
      0.4,
      1.3 - i * 0.05,
      [0xc5203a, 0x3b6ab8, 0x8a5ad8, 0xd8963a, 0x3f9a6a, 0x9a3a6a][i],
    ]),
    ...each(6, (i): Bit => [
      sin(i * 2.3) * 0.16,
      0.56 + i * 0.42,
      cos(i * 1.7) * 0.12 + 0.06,
      1.62 - i * 0.08,
      0.26,
      1.26 - i * 0.05,
      0xfff6e0,
    ]),
    ...eyes(2.3, 0.72, 0.34, 0x7eff9a, 0.32),
    [0, 1.86, 0.74, 0.8, 0.12, 0.05, ink],
    [0.5, 1.2, 0.76, 0.5, 0.34, 0.04, 0xff3a4a, 0.8],
    [0, 1.3, -0.74, 0.7, 0.7, 0.1, 0xffe07a, 1],
  ]),
  none,
  ...arms(0x8a7ab8, 1.04, 2, 1, 0.22),
  ...legs(0x8a7ab8, 0.44, 0.52, 0.26),
]
const replay = (): Limb[] => [
  body(1.1, [
    [0, 1, 0, 2.8, 1.7, 0.6, 0x2a2440],
    [0, 1.16, 0.32, 2.5, 1.3, 0.04, 0x3b6ab8, 0.8],
    ...eyes(1.9, 0.36, 0.6, 0xfff6a0, 0.4),
    [0, 1.4, 0.36, 1.2, 0.14, 0.04, 0xfff6a0, 1],
    [0, 2.7, 0, 2.9, 0.3, 0.7, 0xc5203a],
    ...each(6, (i) => [-1.2 + i * 0.48, 2.78, 0.37, 0.2, 0.14, 0.04, white, 1]),
    [-1.2, 3, 0, 0.2, 0.5, 0.2, 0x8f88a0],
    [1.2, 3, 0, 0.2, 0.5, 0.2, 0x8f88a0],
    [0, 1.4, -0.36, 0.8, 0.7, 0.12, 0xffe07a, 1],
  ]),
  none,
  ...arms(0x8f88a0, 1.56, 2, 1.1, 0.3),
  ...legs(0x8f88a0, 0.8, 0.9, 0.34),
]
const cow = (): Limb[] => [
  body(1.2, [
    [0, 0.9, -0.2, 1.7, 1.4, 2.8, 0xfff6ee],
    ...each(5, (i) => [
      i % 2 ? 0.86 : -0.86,
      1.2 + (i % 3) * 0.24,
      -1.2 + i * 0.5,
      0.06,
      0.7,
      0.6,
      ink,
    ]),
    [0.3, 2.28, -0.6, 0.8, 0.06, 0.9, ink],
    [0, 0.66, -0.9, 0.7, 0.3, 0.7, 0xffa8b8],
    ...each(4, (i) => [
      i % 2 ? 0.2 : -0.2,
      0.46,
      -1.1 + (i >> 1) * 0.36,
      0.12,
      0.24,
      0.12,
      0xff8aa0,
    ]),
    [0, 1.4, -1.66, 0.7, 0.7, 0.1, 0xffe07a, 1],
    [0, 0.9, -1.8, 0.1, 1, 0.1, 0xfff6ee],
  ]),
  {
    at: [0, 1.9, 1.2],
    bits: [
      [0, 1.8, 1.7, 1.1, 1, 1, 0xfff6ee],
      [0.4, 1.9, 1.72, 0.34, 0.8, 1.02, ink],
      [0, 1.66, 2.3, 0.9, 0.5, 0.4, 0xffa8b8],
      [-0.2, 1.84, 2.51, 0.12, 0.14, 0.03, ink],
      [0.2, 1.84, 2.51, 0.12, 0.14, 0.03, ink],
      ...eyes(2.36, 2.21, 0.32, 0xff4a4a, 0.24),
      [-0.5, 2.8, 1.6, 0.16, 0.5, 0.16, 0xe8d8b8],
      [0.5, 2.8, 1.6, 0.16, 0.5, 0.16, 0xe8d8b8],
      [0, 1.4, 1.6, 0.4, 0.4, 0.4, gold, 0.4],
    ],
  },
  ...[
    [-0.6, 0.9],
    [0.6, 0.9],
    [-0.6, -1.2],
    [0.6, -1.2],
  ].map(([x, z]): Limb => ({
    at: [x, 1, z],
    bits: [
      [x, 0.2, z, 0.44, 0.9, 0.44, 0xfff6ee],
      [x, 0, z, 0.5, 0.26, 0.5, ink],
    ],
  })),
]
// Everything anybody left on a curb on the fourteenth of August.
const vacancy = (): Limb[] => [
  body(0.8, [
    [0, 0.4, 0, 2.6, 0.7, 1.4, 0x8a5a48],
    [0, 1.1, -0.5, 2.6, 0.9, 0.4, 0x9a6a54],
    [-1.2, 1.1, 0, 0.36, 0.4, 1.4, 0x7a4a3c],
    [1.2, 1.1, 0, 0.36, 0.4, 1.4, 0x7a4a3c],
    [-0.5, 2, -0.4, 1, 1.4, 0.9, 0xe8e0f0],
    [-0.5, 2.6, 0.06, 0.9, 0.06, 0.04, 0x8f88a0],
    [0.7, 2, -0.4, 1.1, 0.3, 0.9, 0x5a7ab8],
    [0.7, 2.3, -0.4, 1, 0.3, 0.9, 0xd8c8e8],
    [0.8, 2.6, -0.4, 0.5, 0.7, 0.5, 0xffb03c, 0.4],
    [0.8, 3.3, -0.4, 0.8, 0.4, 0.8, 0xfff0c0, 0.8],
    ...eyes(1.4, -0.28, 0.5, 0xff4a3a, 0.34),
    [0, 0.86, 0.71, 1.4, 0.14, 0.05, ink],
    ...each(5, (i) => [-0.5 + i * 0.25, 0.72, 0.72, 0.12, 0.2, 0.05, white]),
    [0, 1, -0.76, 0.9, 0.6, 0.1, 0xffe07a, 1],
  ]),
]
const cicada = (): Limb[] => [
  body(0.9, [
    [0, 0.5, 0, 1.4, 1.1, 2, 0x4a3a5a],
    ...each(4, (i) => [
      0,
      0.6,
      -1.1 - i * 0.34,
      1.2 - i * 0.2,
      0.9 - i * 0.12,
      0.34,
      i % 2 ? 0x5a4a6a : 0xd8762a,
      0.1,
    ]),
    [0, 1.6, 0.2, 1, 0.2, 1, 0xd8762a],
    [-0.9, 1.3, -0.9, 0.12, 0.9, 2.6, 0xffc88a, 0.4],
    [0.9, 1.3, -0.9, 0.12, 0.9, 2.6, 0xffc88a, 0.4],
    [0, 0.9, -2.4, 0.5, 0.5, 0.1, 0xffe07a, 1],
  ]),
  {
    at: [0, 1.1, 1],
    bits: [
      [0, 0.8, 1.3, 1.3, 0.8, 0.8, 0x5a4a6a],
      [-0.72, 1.1, 1.4, 0.4, 0.5, 0.5, 0xff2a3a, 1],
      [0.72, 1.1, 1.4, 0.4, 0.5, 0.5, 0xff2a3a, 1],
      [0, 0.86, 1.72, 0.5, 0.2, 0.06, 0xd8762a],
    ],
  },
  ...arms(0xd8762a, 0.8, 0.9, 0.7, 0.18),
  ...legs(0xd8762a, 0.7, 0.6, 0.2),
]

const big = (
  like: Base,
  name: string,
  limbs: Limb[],
  ink_: number,
  arts: Art[],
  role: string,
  tell: string,
  n: Partial<FoeSpec> = {},
): FoeSpec => ({
  like,
  name,
  limbs,
  ink: ink_,
  arts,
  role: "Boss. " + role,
  tell,
  hp: 2700,
  speed: 2,
  hurt: 38,
  wide: 2.6,
  tall: 7,
  size: 2.6,
  scrap: 300,
  from: 99,
  odds: 0,
  cost: 0,
  boss: true,
  weak: { y: 1.1, ahead: -0.8, r: 0.6, by: 2 },
  ...n,
})
export const giants: Record<Giant, FoeSpec> = {
  sunburst: big(
    "boxer",
    "Sunburst",
    chair(),
    0xffc53a,
    ["fan", "low", "rain"],
    "Somebody left it out all winter",
    "Jump the beam when it spins. The glow is under the back of the seat",
    { tall: 6.4, size: 2.6, weak: { y: 0.8, ahead: -0.9, r: 0.55, by: 2 } },
  ),
  bell: big(
    "boxer",
    "The Loose Bell",
    bell(),
    0xffc56a,
    ["wave", "rain", "waves"],
    "Fifty-six in the tower. This one got down",
    "Every toll rolls along the ground. Jump it",
    {
      hp: 3100,
      speed: 1.6,
      tall: 7,
      weak: { y: 0.5, ahead: 0.6, r: 0.6, by: 1.9 },
    },
  ),
  fryer: big(
    "boxer",
    "Hot Oil",
    fryer(),
    0xffb03c,
    ["rain", "spill", "fan"],
    "Two minutes at 375, then it goes for you",
    "Keep off the circles, and out of whatever it spills",
    { tall: 6.6 },
  ),
  notice: big(
    "boxer",
    "Final Notice",
    notice(),
    0xff5f78,
    ["mines", "lanes", "call"],
    "You owe it forty dollars and it knows your plates",
    "It leaves boots lying about. Shoot them or walk round",
    {
      hp: 2500,
      speed: 2.4,
      tall: 9,
      size: 2.6,
      crew: ["meter", "scooter"],
      weak: { y: 2.4, ahead: -0.6, r: 0.5, by: 2.1 },
    },
  ),
  group: big(
    "boxer",
    "The Group Project",
    group(),
    0x9fe8f0,
    ["call", "fan", "blink"],
    "Four of them, and one is doing the work",
    "It’s never where you left it. The glow is behind the laptop",
    { hp: 2600, tall: 7.4, crew: ["cadet", "brainy", "telly"] },
  ),
  final: big(
    "boxer",
    "The Final",
    final(),
    0x7ab8ff,
    ["lanes", "rain", "wave", "high"],
    "Cumulative. Two hours. No notes",
    "Stand between the lines it draws, not on them",
    { hp: 3000, speed: 1.8, tall: 8.4, size: 2.7 },
  ),
  statebird: big(
    "mother",
    "The State Bird",
    statebird(),
    0xff5f78,
    ["pull", "call", "fan"],
    "It heard there’d be a cookout",
    "It drinks everything toward it. Run the other way",
    {
      hp: 2500,
      speed: 4.6,
      hurt: 12,
      wide: 3.4,
      tall: 4,
      size: 2.6,
      high: 12,
      far: 46,
      calm: true,
      crew: ["mosquito", "gnat"],
      weak: { y: -0.1, ahead: 0, r: 0.7, by: 1.8 },
    },
  ),
  boiler: big(
    "boxer",
    "Old Number Nine",
    boiler(),
    0xff7a3a,
    ["low", "shell", "lanes", "high"],
    "It has heated campus since before your grandparents",
    "One pipe swings low and one swings high. Jump, then dash",
    { hp: 3200, speed: 1.5, tall: 8.6, size: 2.7 },
  ),
  supercell: big(
    "mother",
    "The Supercell",
    supercell(),
    0xb8a8ff,
    ["strike", "pull", "waves"],
    "The sirens go off at noon on Wednesdays. It’s not Wednesday",
    "Lightning lands where you were a second ago. Keep moving",
    {
      hp: 2900,
      speed: 3,
      hurt: 11,
      wide: 4.4,
      tall: 5,
      size: 3,
      high: 15,
      far: 44,
      calm: true,
      weak: { y: 0, ahead: 0, r: 0.8, by: 1.7 },
    },
  ),
  vortex: big(
    "boxer",
    "The Polar Vortex",
    vortex(),
    0x9fdcff,
    ["pull", "spill", "wave"],
    "It feels like minus forty, and it’s taking that personally",
    "When it breathes in, run. When it breathes out, jump",
    { hp: 3000, speed: 1.8, tall: 9, size: 2.6, cold: true },
  ),
  towercrane: big(
    "boxer",
    "Tower Crane",
    towercrane(),
    0xffd04a,
    ["high", "rain", "lanes"],
    "There’s one on every block, so nobody noticed",
    "Dash under the arm when it comes round. The motor is at the back",
    {
      hp: 3000,
      speed: 1.5,
      tall: 11,
      size: 2.5,
      wide: 2.8,
      weak: { y: 0.9, ahead: -0.9, r: 0.55, by: 2.1 },
    },
  ),
  muskie: big(
    "boxer",
    "Old Muskie",
    muskie(),
    0xc8d88a,
    ["burrow", "fan", "wave", "burrow"],
    "Ten thousand casts. It was counting too",
    "It swims under the grass. Get off the spot that shakes",
    {
      hp: 2400,
      speed: 3,
      tall: 5,
      size: 2.5,
      wide: 2.8,
      weak: { y: 1, ahead: -1, r: 0.6, by: 2 },
    },
  ),
  grill: big(
    "boxer",
    "The Grillmaster",
    grill(),
    0xff7a3a,
    ["fan", "lanes", "rain"],
    "Don’t touch the lid. Don’t press on the brats",
    "The coals come in lines. Find the gap and stay in it",
    { hp: 2800, tall: 8.4 },
  ),
  overdue: big(
    "boxer",
    "Overdue",
    overdue(),
    0x7eff9a,
    ["blink", "fan", "call"],
    "Due back in 1987. The fine is enormous",
    "It goes quiet, then it’s behind you",
    { hp: 2300, speed: 2.6, tall: 7.4, crew: ["boo", "gnat"] },
  ),
  replay: big(
    "boxer",
    "Under Review",
    replay(),
    0x7ab8ff,
    ["high", "low", "mines"],
    "The ruling on the field is that you lose",
    "High line, dash. Low line, jump",
    { hp: 2900, speed: 1.8, wide: 3.2, tall: 8.6 },
  ),
  cow: big(
    "plow",
    "Udder Chaos",
    cow(),
    0xffe0e8,
    ["wave", "fan", "spill"],
    "Fiberglass, until about an hour ago",
    "It lowers its head, then charges. Shoot the back end",
    {
      hp: 2900,
      speed: 3,
      hurt: 40,
      wide: 3,
      tall: 6.6,
      size: 2.2,
      plate: 0.45,
      weak: { y: 1.5, ahead: -1.7, r: 0.6, by: 2.2 },
    },
  ),
  vacancy: big(
    "plow",
    "The Fourteenth of August",
    vacancy(),
    0xffb08a,
    ["rain", "mines", "shell"],
    "Every lease in town ended at once, and this got up",
    "It throws furniture, then it is the furniture",
    {
      hp: 3000,
      speed: 2.8,
      hurt: 42,
      wide: 3.2,
      tall: 7,
      size: 2.1,
      plate: 0.45,
      weak: { y: 1, ahead: -0.9, r: 0.6, by: 2.2 },
    },
  ),
  cicada: big(
    "boxer",
    "Seventeen Years",
    cicada(),
    0xffa04a,
    ["burrow", "waves", "call"],
    "It’s been underground since 2007, and it has a lot to say",
    "It digs, then it screams. Watch the ground, then jump",
    {
      hp: 2700,
      speed: 2.8,
      tall: 5,
      size: 2.6,
      wide: 2.8,
      crew: ["skitter", "wasp"],
      weak: { y: 1, ahead: -2, r: 0.6, by: 2 },
    },
  ),
}
export const giantIds = Object.keys(giants) as Giant[]
