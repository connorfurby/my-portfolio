import type { Bit } from "./engine"
import { iceHull, sheet } from "./hull"
import { K } from "./life"
import { W } from "./wonders"

// Solid versions of everything the city draws as a picture. From across the
// lake a picture is all anyone can see, but near enough to walk round it, a
// boat ought to have a far side. Boxes, facing along +z, feet on the ground,
// and drawn at whatever scale suits: `tall` is the height the picture had.
const { sin, cos, PI, max, sqrt, floor, round } = Math
// How a piece moves. 1 swings forward and back about a level axle at (a = up,
// b = along); 2 flaps about an axle running fore and aft at (a = across,
// b = up); 3 is an arm, which swings like a leg and goes straight up when its
// owner is cheering. The last number is how far, in radians.
type Joint = [1 | 2 | 3, number, number, number]
type Part = { bits: Bit[]; joint?: Joint }
export type Form = {
  tall: number
  parts: Part[]
  // How it holds itself: 0 moving, 1 at rest, 2 arms in the air.
  mode?: number
  // Has no front, so each one is turned a different way.
  round?: boolean
  // Metres away at which it goes back to being a picture.
  near?: number
}
const ink = 0x1a1433,
  white = 0xfff6ec,
  cream = 0xfff1e2,
  pale = 0xd7cfe6,
  red = 0xc5203a,
  navy = 0x26407c,
  gold = 0xffc53a,
  steel = 0x8f88a0,
  wood = 0x8a5238,
  plank = 0xb98460,
  fair = 0xffbe96,
  leaf = 0x3f8a5e
// The colors the crowd's pictures use for "whatever this person has on".
const COAT = 0xff00ff,
  COAT2 = 0xc800c8,
  HAIR = 0x00ffff,
  JEANS = 0x0000ff,
  FLESH = 0x00ff00

const one = (tall: number, bits: Bit[], more: Partial<Form> = {}): Form => ({
  tall,
  parts: [{ bits }],
  ...more,
})
// Eight sides out of three boxes.
const drum = (
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  c: number,
  glow = 0,
): Bit[] => [
  [x, y, z, r * 2, h, r * 0.83, c, glow],
  [x, y, z, r * 0.83, h, r * 2, c, glow],
  [x, y, z, r * 1.5, h, r * 1.5, c, glow],
]
const ball = (
  x: number,
  y: number,
  z: number,
  r: number,
  c: number | ((q: number) => number),
  squash = 1,
  rows = 5,
  glow = 0,
): Bit[] =>
  Array.from({ length: rows }, (_, i) => {
    const q = (i + 0.5) / rows,
      w = sqrt(max(0.05, 1 - (q * 2 - 1) ** 2)) * r
    return drum(
      x,
      y + (i / rows) * r * 2 * squash,
      z,
      w,
      ((r * 2) / rows) * squash + 0.005,
      typeof c === "number" ? c : c(q),
      glow,
    )
  }).flat()
// ------------------------------------------------------------------- people
type Look = {
  coat?: number
  coat2?: number
  hair?: number
  legs?: number
  skin?: number
  hat?: Bit[]
  extra?: Bit[]
  shoe?: number
  long?: boolean
}
const folk = (l: Look = {}, mode?: number, stride = 0.62): Form => {
  const {
    coat = COAT,
    coat2 = COAT2,
    hair = HAIR,
    legs = JEANS,
    skin = FLESH,
    shoe = 0x302242,
  } = l
  const leg = (x: number, way: number): Part => ({
      joint: [1, 0.9, 0, way * stride],
      bits: [
        [x, 0.14, 0, 0.32, 0.78, 0.36, legs],
        [x, 0, 0.06, 0.34, 0.18, 0.52, shoe],
      ],
    }),
    arm = (x: number, way: number): Part => ({
      joint: [3, 1.72, 0, way * stride * 0.85],
      bits: [
        [x, 1.08, 0, 0.24, 0.72, 0.3, coat2],
        [x, 0.88, 0, 0.21, 0.2, 0.24, skin],
      ],
    })
  return {
    tall: 2.72,
    mode,
    near: 62,
    parts: [
      {
        bits: [
          [0, 0.86, 0, 0.8, 0.96, 0.46, coat],
          [0, 0.84, 0, 0.83, 0.1, 0.5, coat2],
          [0.02, 0.94, 0.235, 0.05, 0.82, 0.02, coat2],
          [0, 1.82, 0, 0.3, 0.08, 0.3, skin],
          [0, 1.86, 0.02, 0.68, 0.62, 0.62, skin],
          [-0.16, 2.12, 0.335, 0.11, 0.15, 0.03, ink],
          [0.16, 2.12, 0.335, 0.11, 0.15, 0.03, ink],
          [0, 1.98, 0.335, 0.18, 0.05, 0.03, 0xa3563a],
          [0, 1.98, -0.28, 0.74, 0.54, 0.18, hair],
          [-0.35, 2.06, -0.08, 0.09, 0.46, 0.4, hair],
          [0.35, 2.06, -0.08, 0.09, 0.46, 0.4, hair],
          ...(l.long
            ? ([[0, 1.46, -0.31, 0.66, 0.62, 0.14, hair]] as Bit[])
            : []),
          ...(l.hat ?? ([[0, 2.4, -0.02, 0.76, 0.24, 0.78, hair]] as Bit[])),
          ...(l.extra ?? []),
        ],
      },
      arm(-0.52, 1),
      arm(0.52, -1),
      leg(-0.2, -1),
      leg(0.2, 1),
    ],
  }
}
const beanie = (a: number, b: number): Bit[] => [
  [0, 2.32, 0, 0.78, 0.16, 0.74, b],
  [0, 2.46, 0, 0.72, 0.22, 0.68, a],
  [0, 2.66, 0, 0.24, 0.2, 0.24, b],
]
const W_ = (y: number, z: number, c: number, s = 1): Bit[] => [
  [-0.2 * s, y, z, 0.09 * s, 0.3 * s, 0.03, c],
  [0.2 * s, y, z, 0.09 * s, 0.3 * s, 0.03, c],
  [-0.1 * s, y - 0.06 * s, z, 0.1 * s, 0.1 * s, 0.03, c],
  [0.1 * s, y - 0.06 * s, z, 0.1 * s, 0.1 * s, 0.03, c],
  [0, y, z, 0.09 * s, 0.2 * s, 0.03, c],
]
const backpack: Bit[] = [
    [0, 0.98, -0.38, 0.6, 0.78, 0.32, 0x2f5a78],
    [0, 1.02, -0.56, 0.42, 0.34, 0.08, 0x22406a],
    [-0.26, 1, 0.24, 0.1, 0.8, 0.03, 0x22406a],
    [0.26, 1, 0.24, 0.1, 0.8, 0.03, 0x22406a],
  ],
  tote: Bit[] = [
    [-0.72, 0.62, 0, 0.14, 0.46, 0.44, 0xfee9bd],
    [-0.62, 1.06, 0, 0.05, 0.7, 0.08, 0xcfb0a1],
  ],
  fanTop: Bit[] = [
    [0, 1.52, 0, 0.82, 0.08, 0.48, white],
    ...W_(1.12, 0.245, white),
  ]
const walkers = {
  pack: folk({ extra: backpack }),
  long: folk({
    long: true,
    extra: [[0, 1.66, 0, 0.6, 0.16, 0.54, 0xffc49d], ...tote],
  }),
  beanie: folk({
    hat: beanie(0x2f5a78, pale),
    extra: [
      [0.34, 1.3, 0.4, 0.2, 0.32, 0.2, white],
      [0.34, 1.4, 0.4, 0.22, 0.12, 0.22, 0xa3676e],
    ],
  }),
  phone: folk({
    extra: [
      ...tote,
      [0, 2.5, 0, 0.86, 0.1, 0.16, ink],
      [-0.42, 2.06, 0, 0.12, 0.3, 0.26, 0xe0384a],
      [0.42, 2.06, 0, 0.12, 0.3, 0.26, 0xe0384a],
      [0.3, 1.42, 0.5, 0.16, 0.28, 0.04, ink],
      [0.3, 1.45, 0.48, 0.12, 0.22, 0.03, 0xbed7ff, 0.8],
    ],
  }),
  dress: folk({
    extra: [
      [0, 0.44, 0, 0.88, 0.5, 0.56, COAT],
      [0, 0.44, 0, 0.92, 0.08, 0.6, COAT2],
      [0, 1.68, 0, 0.62, 0.18, 0.56, gold],
      [0.16, 1.2, 0.27, 0.18, 0.56, 0.06, gold],
      [0, 2.36, -0.42, 0.36, 0.36, 0.3, HAIR],
    ],
  }),
  fan: folk({ hat: beanie(red, white), extra: fanTop }),
}
const bicycle = (frame: number): Bit[] => [
  ...[-0.82, 0.82].flatMap((z): Bit[] => [
    [0, 0, z, 0.09, 1.04, 0.3, ink],
    [0, 0.37, z, 0.09, 0.3, 1.04, ink],
    [0, 0.13, z, 0.08, 0.78, 0.78, ink],
    [0, 0.42, z, 0.12, 0.2, 0.2, pale],
  ]),
  [0, 0.86, 0.1, 0.1, 0.12, 1.2, frame],
  [0, 0.46, -0.4, 0.1, 0.12, 0.9, frame],
  [0, 0.42, 0, 0.1, 0.5, 0.12, frame],
  [0, 0.5, 0.74, 0.1, 0.86, 0.12, frame],
  [0, 1.32, 0.7, 0.72, 0.08, 0.1, ink],
  [0, 1.02, -0.4, 0.24, 0.12, 0.44, ink],
  [0, 1.1, 0.82, 0.16, 0.14, 0.08, white, 0.9],
  [0, 0.84, -0.86, 0.14, 0.12, 0.06, 0xff5454, 0.9],
]
const cyclist: Form = {
  tall: 2.72,
  near: 66,
  parts: [
    {
      bits: [
        ...bicycle(0xe0384a),
        [0, 1.12, -0.28, 0.66, 0.86, 0.5, COAT],
        [0, 1.12, -0.28, 0.7, 0.1, 0.54, COAT2],
        [-0.4, 1.56, 0.18, 0.17, 0.19, 0.96, COAT2],
        [0.4, 1.56, 0.18, 0.17, 0.19, 0.96, COAT2],
        [-0.4, 1.5, 0.66, 0.17, 0.17, 0.17, FLESH],
        [0.4, 1.5, 0.66, 0.17, 0.17, 0.17, FLESH],
        [0, 2, -0.14, 0.58, 0.52, 0.54, FLESH],
        [-0.14, 2.2, 0.14, 0.1, 0.12, 0.03, ink],
        [0.14, 2.2, 0.14, 0.1, 0.12, 0.03, ink],
        [0, 2.44, -0.16, 0.66, 0.24, 0.76, gold],
        [0, 2.52, -0.16, 0.2, 0.2, 0.8, 0xf07a3c],
        [0, 1.2, -0.62, 0.48, 0.62, 0.24, 0x2f5a78],
      ],
    },
    ...[-1, 1].map((s): Part => ({
      joint: [1, 1.12, -0.3, s * 0.5],
      bits: [
        [s * 0.2, 0.9, -0.04, 0.24, 0.26, 0.6, JEANS],
        [s * 0.2, 0.32, 0.16, 0.22, 0.64, 0.24, JEANS],
        [s * 0.2, 0.22, 0.24, 0.24, 0.14, 0.44, 0x302242],
      ],
    })),
  ],
}
const withMore = (f: Form, bits: Bit[], more: Partial<Form> = {}): Form => ({
  ...f,
  parts: [...f.parts, { bits }],
  ...more,
})
const skates = (f: Form): Form => ({
  ...f,
  parts: f.parts.map((p, i) =>
    i > 2 && p.joint
      ? {
          ...p,
          bits: [
            ...p.bits,
            [i === 3 ? -0.2 : 0.2, -0.08, 0.06, 0.07, 0.1, 0.66, pale] as Bit,
          ],
        }
      : p,
  ),
})
const player = (home: boolean, mode: number, low = 0): Form => {
  const shirt = home ? red : white,
    pants = home ? white : gold,
    trim = home ? white : navy,
    helmet = home ? white : gold,
    f = folk(
      {
        coat: shirt,
        coat2: shirt,
        legs: pants,
        skin: fair,
        hair: helmet,
        hat: [
          [0, 1.92, -0.02, 0.84, 0.7, 0.86, helmet],
          [0, 2.6, -0.02, 0.62, 0.1, 0.66, helmet],
          [0, 2.62, -0.02, 0.14, 0.1, 0.72, home ? red : navy],
          [0, 1.98, 0.36, 0.56, 0.42, 0.14, ink],
          [0, 2.12, 0.42, 0.62, 0.06, 0.08, trim === white ? red : navy],
          [0, 1.96, 0.44, 0.62, 0.06, 0.08, trim === white ? red : navy],
          [0, 1.96, 0.46, 0.06, 0.3, 0.06, trim === white ? red : navy],
        ],
        extra: [
          [0, 1.46, 0, 1.3, 0.4, 0.62, shirt],
          [0, 1.42, 0, 1.34, 0.08, 0.64, trim],
          [-0.1, 1.02, 0.24, 0.08, 0.36, 0.03, trim],
          [0.1, 1.02, 0.24, 0.08, 0.36, 0.03, trim],
          [0, 1.02, 0.24, 0.2, 0.07, 0.03, trim],
          [0, 1.32, 0.24, 0.2, 0.07, 0.03, trim],
          [-0.12, 0.96, -0.245, 0.1, 0.44, 0.03, trim],
          [0.12, 0.96, -0.245, 0.1, 0.44, 0.03, trim],
          [0, 0.88, 0, 0.84, 0.08, 0.5, ink],
        ],
      },
      mode,
      0.9,
    )
  return { ...f, tall: 2.9 + low, near: 260 }
}
const bandsman: Form = {
  ...folk({
    coat: red,
    coat2: 0xa81a30,
    legs: ink,
    skin: fair,
    hair: 0x4a2c34,
    shoe: white,
    hat: [
      [0, 2.34, 0.04, 0.78, 0.08, 0.86, ink],
      [0, 2.42, 0, 0.7, 0.5, 0.68, white],
      [0, 2.5, 0.35, 0.24, 0.22, 0.03, red],
      [0, 2.92, 0.1, 0.16, 0.36, 0.16, 0xe0384a],
    ],
    extra: [
      [0, 1.72, 0, 0.94, 0.08, 0.54, gold],
      ...[0, 1, 2, 3].flatMap((i): Bit[] => [
        [-0.26 + i * 0.17, 0.98 + i * 0.18, 0.24, 0.16, 0.18, 0.03, white],
        [0.26 - i * 0.17, 0.98 + i * 0.18, 0.24, 0.16, 0.18, 0.03, white],
      ]),
      [0.1, 1.94, 0.78, 0.1, 0.12, 0.9, gold],
      [0.1, 1.78, 0.7, 0.1, 0.1, 0.5, gold],
      [0.1, 1.84, 1.2, 0.3, 0.3, 0.16, gold],
      [0.1, 1.76, 1.32, 0.46, 0.46, 0.12, 0xffe08a],
      [0.1, 1.82, 1.38, 0.32, 0.32, 0.02, 0x8a5a20],
    ],
  }),
  near: 150,
}
const official = (up: boolean) =>
  folk(
    {
      coat: white,
      coat2: up ? white : ink,
      legs: ink,
      skin: fair,
      hair: ink,
      hat: [
        [0, 2.36, 0, 0.76, 0.2, 0.72, ink],
        [0, 2.36, 0.46, 0.56, 0.06, 0.3, ink],
      ],
      extra: [-0.3, -0.1, 0.1, 0.3].map((x): Bit => [
        x,
        0.9,
        0,
        0.09,
        0.93,
        0.5,
        ink,
      ]),
    },
    up ? 2 : 1,
  )
const seated = (long: boolean): Form => ({
  tall: 2.35,
  near: 50,
  parts: [
    {
      bits: [
        [0, 0.72, 0, 0.72, 0.88, 0.46, COAT],
        [0, 0.72, 0, 0.75, 0.1, 0.5, COAT2],
        [-0.2, 0.56, 0.28, 0.3, 0.3, 0.82, JEANS],
        [0.2, 0.56, 0.28, 0.3, 0.3, 0.82, JEANS],
        [-0.2, 0.06, 0.58, 0.28, 0.56, 0.3, JEANS],
        [0.2, 0.06, 0.58, 0.28, 0.56, 0.3, JEANS],
        [-0.2, 0, 0.66, 0.3, 0.14, 0.48, 0x302242],
        [0.2, 0, 0.66, 0.3, 0.14, 0.48, 0x302242],
        [-0.42, 1.06, 0.26, 0.2, 0.2, 0.7, COAT2],
        [0.42, 1.06, 0.26, 0.2, 0.2, 0.7, COAT2],
        [-0.38, 1.06, 0.66, 0.18, 0.18, 0.18, FLESH],
        [0.38, 1.06, 0.66, 0.18, 0.18, 0.18, FLESH],
        [0, 1.62, 0.02, 0.62, 0.56, 0.58, FLESH],
        [-0.15, 1.84, 0.32, 0.1, 0.14, 0.03, ink],
        [0.15, 1.84, 0.32, 0.1, 0.14, 0.03, ink],
        [0, 1.72, -0.26, 0.68, 0.5, 0.18, HAIR],
        [0, 2.1, -0.02, 0.7, 0.24, 0.74, HAIR],
        [-0.32, 1.84, -0.06, 0.09, 0.38, 0.38, HAIR],
        [0.32, 1.84, -0.06, 0.09, 0.38, 0.38, HAIR],
        ...(long ? ([[0, 1.22, -0.28, 0.6, 0.6, 0.14, HAIR]] as Bit[]) : []),
      ],
    },
  ],
})
// A small head and shoulders for whoever is sitting in something.
const crew = (x: number, y: number, z: number, coat: number, s = 1): Bit[] => [
  [x, y, z, 0.62 * s, 0.72 * s, 0.42 * s, coat],
  [x, y + 0.72 * s, z, 0.46 * s, 0.44 * s, 0.44 * s, fair],
  [x, y + 1.06 * s, z - 0.03, 0.52 * s, 0.2 * s, 0.5 * s, 0x4a2c34],
  [x - 0.36 * s, y + 0.3 * s, z + 0.24 * s, 0.16 * s, 0.17 * s, 0.6 * s, coat],
  [x + 0.36 * s, y + 0.3 * s, z + 0.24 * s, 0.16 * s, 0.17 * s, 0.6 * s, coat],
]

// ------------------------------------------------------------ on the water
const hull = (
  wide: number,
  long: number,
  high: number,
  c: number,
  stripe: number,
  deck: number,
): Bit[] => [
  // Narrow at the keel and the bow, and full amidships.
  [0, 0, -long * 0.06, wide * 0.7, high * 0.5, long * 0.8, stripe],
  [0, high * 0.4, -long * 0.1, wide, high * 0.62, long * 0.62, c],
  [0, high * 0.42, long * 0.26, wide * 0.78, high * 0.62, long * 0.16, c],
  [0, high * 0.46, long * 0.38, wide * 0.5, high * 0.6, long * 0.12, c],
  [0, high * 0.52, long * 0.47, wide * 0.22, high * 0.56, long * 0.1, c],
  [0, high * 0.42, -long * 0.44, wide * 0.84, high * 0.6, long * 0.1, c],
  [0, high * 0.8, -long * 0.1, wide * 1.02, high * 0.1, long * 0.63, stripe],
  [0, high, -long * 0.1, wide * 0.86, 0.05, long * 0.7, deck],
  [0, high, long * 0.3, wide * 0.5, 0.05, long * 0.18, deck],
]
const sailboat = (a: number, b: number, paint: number): Form =>
  one(
    17,
    [
      ...hull(2.6, 9, 1.1, cream, paint, plank),
      // Cabin with portholes, a cockpit with a crew, and a tiller.
      [0, 1.1, 0.9, 1.5, 0.62, 2.8, white],
      [0, 1.7, 0.9, 1.6, 0.1, 2.9, plank],
      ...[-0.1, 0.9, 1.9].flatMap((z): Bit[] => [
        [0.76, 1.28, z, 0.04, 0.26, 0.42, 0x2c3a66],
        [-0.76, 1.28, z, 0.04, 0.26, 0.42, 0x2c3a66],
      ]),
      [0, 0.92, -1.9, 1.5, 0.2, 2.2, wood],
      [0.72, 1.05, -1.9, 0.3, 0.3, 2.4, plank],
      [-0.72, 1.05, -1.9, 0.3, 0.3, 2.4, plank],
      [0, 1.4, -3, 0.08, 0.08, 1.3, wood],
      [0, 0.1, -4.3, 0.12, 1.5, 0.5, wood],
      ...crew(0.62, 1.32, -2.2, a),
      ...crew(-0.62, 1.32, -1.3, navy),
      // Mast, boom, stays, a mainsail with battens and a jib.
      [0, 1.1, 1.3, 0.16, 14.6, 0.16, 0xd8c2a0],
      [0, 2.5, -1.2, 0.16, 0.16, 5, 0xd8c2a0],
      [0, 9.4, 1.3, 1.5, 0.08, 0.08, pale],
      ...sheet(0, 2.75, 1.16, 12, -4.9, (q) =>
        q > 0.12 && q < 0.3
          ? b
          : q > 0.74
            ? a
            : floor(q * 12) % 3
              ? white
              : 0xf2e6dc,
      ).map((p): Bit => {
        // Belly the sail out, more in the middle.
        const q = (p[1] - 2.75) / 12
        return [
          p[0] + sin(q * PI) * 0.34,
          p[1],
          p[2],
          p[3],
          p[4],
          p[5],
          p[6],
          0,
          0.06,
        ]
      }),
      ...sheet(0, 1.5, 1.5, 9.6, 2.9, (q) => (q < 0.16 ? a : white), 11).map(
        (p): Bit => [p[0] - 0.2, p[1], p[2], p[3], p[4], p[5], p[6]],
      ),
      // A pennant, and bumpers over the side.
      [0, 15.5, 0.9, 0.06, 0.4, 0.8, a],
      ...[-2.4, -0.6, 1.2].flatMap((z): Bit[] => [
        [1.34, 0.4, z, 0.18, 0.5, 0.2, pale],
        [-1.34, 0.4, z, 0.18, 0.5, 0.2, pale],
      ]),
    ],
    { near: 420 },
  )
const paddle = (y: number, z: number, c: number): Bit[] => [
  [0, y, z, 2.7, 0.07, 0.07, ink],
  [-1.42, y - 0.12, z, 0.4, 0.3, 0.06, c],
  [1.42, y - 0.12, z, 0.4, 0.3, 0.06, c],
]
const kayak = one(
  4.4,
  [
    [0, 0, 0, 0.62, 0.3, 3, 0xb84a41],
    [0, 0.2, 0, 0.8, 0.28, 2.6, 0xf9772f],
    [0, 0.24, 1.6, 0.5, 0.24, 0.8, 0xf9772f],
    [0, 0.3, 2.1, 0.22, 0.2, 0.4, 0xffc531],
    [0, 0.24, -1.6, 0.5, 0.24, 0.8, 0xf9772f],
    [0, 0.3, -2.1, 0.22, 0.2, 0.4, 0xffc531],
    [0, 0.46, -0.1, 0.56, 0.06, 1, ink],
    [0, 0.48, 1.1, 0.4, 0.05, 0.5, 0x2c2a38],
    ...crew(0, 0.44, -0.2, gold),
    ...paddle(1, 0.42, white),
  ],
  { near: 160 },
)
const board = one(
  4.4,
  [
    [0, 0, 0, 0.9, 0.14, 2.6, 0x7fc0a8],
    [0, 0, 1.5, 0.6, 0.15, 0.5, 0x7fc0a8],
    [0, 0, -1.5, 0.6, 0.15, 0.5, 0x7fc0a8],
    [0, 0.14, -0.3, 0.7, 0.03, 1.2, 0x4a7a6a],
    [-0.2, 0.16, 0, 0.24, 0.84, 0.28, fair],
    [0.2, 0.16, 0, 0.24, 0.84, 0.28, fair],
    [0, 0.96, 0, 0.66, 0.34, 0.42, navy],
    [0, 1.26, 0, 0.7, 0.72, 0.42, 0xe97b8a],
    [0, 1.98, 0, 0.5, 0.5, 0.48, fair],
    [0, 2.36, -0.04, 0.58, 0.22, 0.56, 0xffc49d],
    [0.44, 1.5, 0.3, 0.17, 0.18, 0.7, fair],
    [0.2, 1.86, 0.3, 0.6, 0.17, 0.18, fair],
    [0.56, 0, 0.6, 0.07, 2.3, 0.07, ink],
    [0.56, -0.2, 0.6, 0.3, 0.6, 0.06, gold],
  ],
  { near: 160 },
)
const eight: Form = one(
  13,
  [
    [0, 0.5, 0, 0.7, 0.42, 13, cream],
    [0, 0.6, 7.2, 0.34, 0.3, 1.8, cream],
    [0, 0.6, -7.2, 0.34, 0.3, 1.8, cream],
    [0, 0.7, 0, 0.74, 0.08, 12.6, red],
    [0, 0.9, 8.1, 0.16, 0.16, 0.16, white],
    ...Array.from({ length: 8 }, (_, i): Bit[] => {
      const z = -4.6 + i * 1.3,
        s = i % 2 ? 1 : -1
      return [
        ...crew(0, 0.9, z, i % 3 ? red : white, 0.86),
        [s * 2.1, 1.12, z - 0.5, 3.6, 0.08, 0.08, pale, 0, s * 0.16],
        [s * 3.9, 0.96, z - 0.8, 0.7, 0.34, 0.06, white],
        [s * 3.9, 0.96, z - 0.8, 0.24, 0.35, 0.07, red],
        [s * 0.7, 0.88, z, 0.8, 0.06, 0.4, steel],
      ]
    }).flat(),
    ...crew(0, 0.86, 6, navy, 0.8),
  ],
  { near: 260 },
)
const iceboat = one(
  15,
  [...iceHull, ...crew(0, 1.05, -2, gold), [0, 2, -2, 0.62, 0.36, 0.62, white]],
  { near: 420 },
)

// ------------------------------------------------------------ on the road
// Whatever is magenta takes the color the car came in.
const tire = (x: number, z: number, r = 0.52): Bit[] => [
  [x, 0, z, 0.34, r * 2, r * 1.1, ink],
  [x, r * 0.45, z, 0.34, r * 1.1, r * 2, ink],
  [x, r * 0.18, z, 0.33, r * 1.64, r * 1.64, ink],
  [x, r * 0.55, z, 0.38, r * 0.9, r * 0.5, pale],
  [x, r * 0.75, z, 0.38, r * 0.5, r * 0.9, pale],
]
const GLASS = 0x2c3a66,
  SHINE = 0x6f86b8
const chassis = (long: number, front: number, back: number): Bit[] => [
  ...[-1, 1].flatMap((s) => [
    ...tire(s * 1.02, front),
    ...tire(s * 1.02, back),
  ]),
  [0, 0.34, 0, 2.1, 0.3, long - 0.5, 0x2a2838],
  // Lamps, grille, plates and bumpers.
  [0, 0.42, long / 2 - 0.06, 2.24, 0.3, 0.24, steel],
  [0, 0.42, -long / 2 + 0.06, 2.24, 0.3, 0.24, steel],
  [0, 0.78, long / 2 - 0.02, 1.1, 0.24, 0.08, ink],
  [0, 0.86, long / 2, 1, 0.05, 0.08, pale],
  ...[-1, 1].flatMap((s): Bit[] => [
    [s * 0.84, 0.78, long / 2 - 0.02, 0.42, 0.26, 0.1, 0xfff4cc, 0.75],
    [s * 0.98, 0.7, long / 2 - 0.06, 0.18, 0.1, 0.1, 0xffa03c, 0.5],
    [s * 0.86, 0.82, -long / 2 + 0.02, 0.4, 0.24, 0.1, 0xff4a4a, 0.6],
    // Mirrors and door handles.
    [s * 1.24, 1.28, 0.86, 0.26, 0.2, 0.16, COAT],
    [s * 1.24, 1.3, 0.77, 0.2, 0.15, 0.04, SHINE],
    [s * 1.125, 1.02, 0.1, 0.04, 0.06, 0.24, pale],
    [s * 1.125, 1.02, -0.9, 0.04, 0.06, 0.24, pale],
    [s * 1.115, 0.6, 0.34, 0.03, 0.62, 0.04, COAT2],
    [s * 1.115, 0.6, -0.66, 0.03, 0.62, 0.04, COAT2],
  ]),
  [0, 0.52, -long / 2 - 0.06, 0.56, 0.2, 0.08, white],
  [0, 0.48, long / 2 + 0.06, 0.56, 0.18, 0.04, white],
]
// Somebody at the wheel, seen through the windshield.
const driver = (y: number, z: number): Bit[] => [
  [0.46, y, z, 0.5, 0.42, 0.36, 0x8a5a7a],
  [0.46, y + 0.42, z, 0.38, 0.36, 0.38, fair],
  [0.46, y + 0.68, z - 0.03, 0.42, 0.16, 0.42, 0x4a2c34],
]
// Glass all round, on pillars, with the roof held up over it.
const cabin = (
  y: number,
  h: number,
  front: number,
  back: number,
  rake: number,
): Bit[] => {
  const mid = (front + back) / 2,
    long = front - back
  return [
    ...[0, 1, 2].map((i): Bit => [
      0,
      y + (h * i) / 3,
      mid + (rake * i) / 6 - 0.0 - (rake * i) / 3,
      2.02 - i * 0.07,
      h / 3 + 0.01,
      long - i * rake * 0.5,
      i === 1 ? 0x35467a : GLASS,
    ]),
    [0, y + h, mid - rake * 0.3, 1.9, 0.14, long - rake * 1.1, COAT],
    ...[-1, 1].flatMap((s): Bit[] => [
      [s * 0.99, y, mid - 0.05, 0.08, h, 0.12, COAT],
      [s * 0.99, y, back + 0.14, 0.1, h * 0.96, 0.24, COAT],
      [s * 0.97, y, front - rake * 0.34, 0.1, h * 0.7, 0.14, COAT],
      [s * 0.93, y + h * 0.5, front - rake * 0.72, 0.1, h * 0.52, 0.14, COAT],
      // A slanted glint across the side glass.
      [s * 1.012, y + h * 0.3, mid + 0.44, 0.01, h * 0.4, 0.16, SHINE],
      [s * 1.012, y + h * 0.3, mid - 0.7, 0.01, h * 0.4, 0.12, SHINE],
    ]),
    [0, y + h * 0.2, front + 0.004 - rake * 0.1, 0.5, 0.05, 0.06, ink],
  ]
}
const sedan = one(
  1.4,
  [
    ...chassis(5.5, 1.7, -1.7),
    [0, 0.5, 0, 2.2, 0.62, 5.2, COAT],
    [0, 0.5, 2.5, 2.06, 0.5, 0.42, COAT],
    [0, 1.1, 1.85, 2.04, 0.09, 1.5, COAT],
    [0, 1.1, -2.1, 2.04, 0.11, 1.05, COAT],
    [0, 0.52, 0, 2.23, 0.08, 4.4, COAT2],
    ...cabin(1.1, 0.72, 1.24, -1.72, 0.7),
    ...driver(1.05, 0.15),
  ],
  { near: 135 },
)
const wagon = one(
  1.4,
  [
    ...chassis(5.4, 1.66, -1.66),
    [0, 0.56, 0, 2.26, 0.78, 5.1, COAT],
    [0, 0.56, 2.44, 2.12, 0.62, 0.4, COAT],
    [0, 1.32, 1.86, 2.1, 0.1, 1.3, COAT],
    [0, 0.58, 0, 2.29, 0.14, 4.5, 0x2a2838],
    ...cabin(1.32, 0.78, 1.3, -2.5, 0.5),
    ...driver(1.2, 0.2),
    // Roof bars with a kayak or a box on, a spare and a wiper.
    ...[-0.7, 0.7].map((x): Bit => [x, 2.26, -0.7, 0.07, 0.1, 2.6, ink]),
    [-0.36, 2.34, -0.6, 0.6, 0.28, 3.4, 0xf07a3c],
    [-0.36, 2.4, 1.2, 0.34, 0.2, 0.5, 0xf07a3c],
    [0, 0.94, -2.64, 0.9, 0.9, 0.2, ink],
    [0, 1.14, -2.68, 0.5, 0.5, 0.2, pale],
  ],
  { near: 135 },
)
const pickup = one(
  1.4,
  [
    ...chassis(5.7, 1.8, -1.75),
    [0, 0.58, 1.9, 2.24, 0.78, 1.7, COAT],
    [0, 1.36, 1.8, 2.04, 0.08, 1.5, COAT],
    [0, 0.58, 0.2, 2.24, 0.78, 1.9, COAT],
    ...cabin(1.34, 0.76, 1.1, -0.72, 0.5),
    ...driver(1.22, 0.1),
    // An open bed with something in it.
    [0, 0.58, -1.7, 2.24, 0.2, 2.2, 0x2a2838],
    ...[-1, 1].map((s): Bit => [s * 1.06, 0.58, -1.7, 0.14, 0.76, 2.2, COAT]),
    [0, 0.58, -2.74, 2.24, 0.76, 0.14, COAT],
    [0, 1.02, -2.82, 1, 0.16, 0.03, COAT2],
    [-0.4, 0.78, -1.4, 0.9, 0.6, 0.9, plank],
    [0.5, 0.78, -1.9, 0.7, 0.5, 0.9, 0xe0b04a],
    [0.3, 0.78, -1.1, 0.4, 0.8, 0.4, 0x3f8a5e],
  ],
  { near: 135 },
)
const hatch = one(
  1.4,
  [
    ...chassis(4.9, 1.5, -1.5),
    [0, 0.5, 0, 2.16, 0.68, 4.6, COAT],
    [0, 0.5, 2.24, 2, 0.54, 0.36, COAT],
    [0, 1.16, 1.6, 1.98, 0.09, 1.2, COAT],
    ...cabin(1.16, 0.76, 1.16, -2.16, 0.66),
    ...driver(1.08, 0.1),
    [0, 1.96, -2, 1.8, 0.09, 0.44, COAT2],
    [0.72, 2.02, -1.6, 0.05, 0.5, 0.05, ink],
    // Racing stripes, obviously.
    [-0.3, 1.255, 1.6, 0.22, 0.01, 1.2, white],
    [0.3, 1.255, 1.6, 0.22, 0.01, 1.2, white],
    [-0.3, 2.055, -0.8, 0.22, 0.02, 2, white],
    [0.3, 2.055, -0.8, 0.22, 0.02, 2, white],
  ],
  { near: 135 },
)
const van = one(
  1.4,
  [
    ...chassis(5.8, 1.9, -1.8),
    [0, 0.56, 1.9, 2.2, 0.86, 1.9, COAT],
    [0, 0.56, -0.9, 2.34, 2.3, 3.9, COAT],
    [0, 2.86, -0.9, 2.2, 0.08, 3.8, pale],
    [0, 1.42, 1.5, 2.04, 0.44, 1, GLASS],
    [0, 1.86, 1.34, 1.98, 0.5, 0.8, GLASS],
    [0, 2.34, 1.2, 2, 0.12, 0.7, COAT],
    ...driver(1.3, 1.3),
    // A smile-sized parcel on each side.
    ...[-1, 1].flatMap((s): Bit[] => [
      [s * 1.18, 1.4, -0.9, 0.03, 0.9, 1.1, plank],
      [s * 1.2, 1.4, -0.9, 0.03, 0.9, 0.18, 0xffe0a0],
      [s * 1.18, 0.8, -0.9, 0.03, 0.14, 3.5, COAT2],
    ]),
    [0, 0.7, -2.87, 0.05, 2, 0.04, COAT2],
    [0.2, 1.4, -2.88, 0.08, 0.4, 0.06, pale],
    [-0.2, 1.4, -2.88, 0.08, 0.4, 0.06, pale],
  ],
  { near: 135 },
)
const metro = one(
  1.4,
  [
    [0, 0.36, 0, 2.9, 1.5, 18.4, white],
    [0, 1.86, 0, 2.86, 1.5, 18.2, GLASS],
    [0, 3.36, 0, 2.94, 0.46, 18.4, white],
    [0, 3.82, 0, 2.5, 0.1, 17.8, pale],
    [0, 0.36, 7.5, 2.95, 3.48, 3.5, navy],
    [0, 0.36, -7.9, 2.95, 3.48, 2.7, navy],
    [0, 0.4, 0, 2.96, 0.24, 18.42, 0x2a2838],
    [0, 1.66, 0, 2.95, 0.12, 14, red],
    // The bellows in the middle.
    ...[-1.7, -1.4, -1.1, -0.8].map((z, i): Bit => [
      0,
      0.5,
      z,
      i % 2 ? 2.9 : 3,
      3.3,
      0.3,
      0x3a3650,
    ]),
    // Windshield, sign, lamps, mirrors and wipers.
    [0, 1.6, 9.24, 2.6, 1.56, 0.06, GLASS],
    [-0.6, 1.8, 9.28, 0.24, 1, 0.02, SHINE],
    [0, 3.2, 9.26, 2.2, 0.46, 0.08, ink],
    [0, 3.3, 9.31, 1.8, 0.26, 0.03, 0xffb03c, 1],
    [0, 3.2, -9.24, 1, 0.36, 0.05, 0xffb03c, 0.9],
    [0, 1.9, -9.22, 2, 1, 0.06, GLASS],
    ...[-1, 1].flatMap((s): Bit[] => [
      [s * 1.02, 0.86, 9.26, 0.5, 0.34, 0.08, 0xfff4cc, 0.9],
      [s * 1.1, 0.9, -9.24, 0.4, 0.5, 0.08, 0xff4a4a, 0.8],
      [s * 1.7, 2.5, 9.3, 0.3, 0.6, 0.2, ink],
      [s * 1.5, 2.96, 9.2, 0.5, 0.08, 0.08, ink],
      [s * 0.6, 1.62, 9.3, 0.05, 0.9, 0.03, ink],
      ...[6.2, 0.6, -6].flatMap((z) => tire(s * 1.32, z, 0.6)),
      // Windows with people behind them.
      ...[-7.6, -5.8, -4, -2.7, 0.4, 2.2, 4, 5.8].flatMap((z, i): Bit[] => [
        [s * 1.44, 1.86, z + 0.86, 0.04, 1.5, 0.12, white],
        [
          s * 1.36,
          1.9,
          z,
          0.2,
          0.5,
          0.5,
          [red, 0x4a8a6e, gold, 0x6a6aa0][(i + (s > 0 ? 1 : 0)) % 4],
        ],
        [s * 1.36, 2.4, z, 0.2, 0.4, 0.4, i % 3 ? fair : 0xa0664c],
      ]),
    ]),
    // Doors on the curb side only.
    ...[8, 2.9, -4.6].flatMap((z): Bit[] => [
      [-1.49, 0.5, z, 0.04, 2.6, 1.3, 0x3a3650],
      [-1.51, 0.9, z - 0.3, 0.03, 1.9, 0.5, SHINE],
      [-1.51, 0.9, z + 0.3, 0.03, 1.9, 0.5, SHINE],
    ]),
    // A rack for two bikes on the nose, and the works on the roof.
    [0, 0.7, 9.7, 1.8, 0.08, 0.9, steel],
    [0, 0.78, 9.6, 0.1, 0.5, 0.1, steel],
    [-0.4, 0.8, 9.8, 0.7, 0.7, 0.1, red],
    [0.5, 0.8, 9.8, 0.7, 0.7, 0.1, 0x35aac8],
    [0, 3.9, 4.4, 1.8, 0.4, 3, pale],
    [0, 3.9, 4.4, 1.5, 0.44, 2.6, steel],
    [0, 3.9, -4.6, 1.8, 0.36, 4, pale],
    [0, 3.92, 0.9, 1, 0.14, 1, steel],
  ],
  { near: 260 },
)

// ------------------------------------------------------- in the garden, etc.
const snowman = one(4, [
  ...ball(0, 0, 0, 0.98, (q) => (q < 0.25 ? 0xc8d4f0 : 0xffffff), 0.78, 5),
  ...ball(0, 1.36, 0, 0.7, 0xffffff, 0.78, 5),
  ...ball(0, 2.32, 0, 0.5, 0xffffff, 0.84, 5),
  ...drum(0, 2.28, 0, 0.6, 0.18, 0xe0384a),
  [0.32, 1.66, 0.6, 0.22, 0.7, 0.1, 0xe0384a],
  [0.32, 1.62, 0.6, 0.22, 0.08, 0.12, white],
  ...drum(0, 3.02, 0, 0.62, 0.08, ink),
  ...drum(0, 3.1, 0, 0.42, 0.62, ink),
  ...drum(0, 3.12, 0, 0.44, 0.14, red),
  [-0.18, 2.78, 0.46, 0.11, 0.12, 0.08, ink],
  [0.18, 2.78, 0.46, 0.11, 0.12, 0.08, ink],
  [0, 2.62, 0.72, 0.12, 0.12, 0.6, 0xf9772f],
  ...[-0.2, -0.08, 0.08, 0.2].map((x): Bit => [
    x,
    2.48 + Math.abs(x) * 0.4,
    0.47,
    0.07,
    0.07,
    0.06,
    ink,
  ]),
  ...[1.58, 1.82, 2.06].map((y): Bit => [0, y, 0.68, 0.11, 0.11, 0.08, ink]),
  [-1.06, 1.94, 0.1, 1, 0.08, 0.08, 0x6e4636],
  [-1.5, 2, 0.1, 0.08, 0.36, 0.08, 0x6e4636],
  [1.06, 1.94, 0.1, 1, 0.08, 0.08, 0x6e4636],
  [1.5, 2, 0.1, 0.08, 0.36, 0.08, 0x6e4636],
])
const shanty = one(
  8,
  [
    [0, 0.3, 0, 4.4, 4.2, 4, 0xb8283a],
    ...[-1.8, -0.9, 0, 0.9, 1.8].flatMap((x): Bit[] => [
      [x, 0.3, 2.01, 0.06, 4.2, 0.03, 0x8c2f44],
      [x, 0.3, -2.01, 0.06, 4.2, 0.03, 0x8c2f44],
    ]),
    // A pitched roof under snow.
    ...[0, 1, 2, 3, 4].map((i): Bit => [
      0,
      4.5 + i * 0.32,
      0,
      5 - i * 1.04,
      0.34,
      4.6,
      i < 4 ? 0xe8eefc : white,
    ]),
    [-0.7, 0.3, 2.04, 1.3, 2.9, 0.1, plank],
    [-0.7, 0.3, 2.06, 1.5, 3.04, 0.04, white],
    [-0.3, 1.6, 2.12, 0.12, 0.12, 0.08, gold],
    [1.2, 1.9, 2.04, 1, 0.9, 0.08, white],
    [1.2, 2, 2.07, 0.8, 0.7, 0.06, 0xffe08a, 1],
    [1.2, 2, 2.09, 0.08, 0.7, 0.06, white],
    [2.23, 1.9, 0, 0.06, 0.9, 1.1, white],
    [2.25, 2, 0, 0.06, 0.7, 0.9, 0xffe08a, 1],
    // Stovepipe, sled runners, and what they came for.
    [1.2, 5, -1, 0.36, 2, 0.36, ink],
    [1.2, 7, -1, 0.56, 0.16, 0.56, steel],
    [1.8, 0, 0, 0.24, 0.34, 5, wood],
    [-1.8, 0, 0, 0.24, 0.34, 5, wood],
    [-2.7, 0, 2.6, 0.6, 0.8, 0.6, 0xf07a3c],
    [-2.7, 0.8, 2.6, 0.7, 0.1, 0.7, ink],
    [2.8, 0, 2.6, 0.9, 0.06, 0.9, 0x1c3a5e],
    [2.8, 0.05, 2.9, 0.9, 0.1, 0.1, wood],
    [2.8, 0.05, 2.9, 0.08, 0.9, 0.08, wood],
    [2.8, 0.8, 3.1, 0.06, 0.26, 0.4, 0xf07a3c],
  ],
  { near: 260 },
)
const fisher: Form = one(
  3,
  [
    ...drum(0.1, 0, -0.1, 0.42, 0.72, 0xe87a45),
    [0, 0.72, 0, 0.8, 0.92, 0.5, 0x22406a],
    [0, 0.72, 0, 0.84, 0.1, 0.54, ink],
    [-0.2, 0.5, 0.36, 0.3, 0.3, 0.7, ink],
    [0.2, 0.5, 0.36, 0.3, 0.3, 0.7, ink],
    [-0.2, 0, 0.62, 0.3, 0.56, 0.4, ink],
    [0.2, 0, 0.62, 0.3, 0.56, 0.4, ink],
    [0, 1.62, 0, 0.62, 0.56, 0.58, fair],
    [-0.15, 1.86, 0.3, 0.1, 0.12, 0.03, ink],
    [0.15, 1.86, 0.3, 0.1, 0.12, 0.03, ink],
    [0, 1.62, 0.28, 0.5, 0.2, 0.08, 0x8a5a3e],
    [0, 2.08, 0, 0.72, 0.28, 0.68, 0xe0384a],
    [-0.36, 1.8, 0, 0.08, 0.4, 0.4, 0xe0384a],
    [0.36, 1.8, 0, 0.08, 0.4, 0.4, 0xe0384a],
    [-0.44, 1.2, 0.3, 0.2, 0.2, 0.7, 0x22406a],
    [0.44, 1.2, 0.3, 0.2, 0.2, 0.7, 0x22406a],
    [0.3, 1.26, 0.9, 0.06, 0.06, 0.7, wood],
    [0.3, 0.02, 1.24, 0.02, 1.26, 0.02, white],
    ...drum(0.3, 0, 1.24, 0.34, 0.04, 0x16213f),
    [-0.8, 0, 0.5, 0.5, 0.5, 0.5, white],
    [-0.8, 0.5, 0.5, 0.54, 0.1, 0.54, red],
  ],
  { near: 90 },
)
const flamingo = one(4.4, [
  [-0.12, 0, 0, 0.06, 1.5, 0.06, 0x8a4a5a],
  [0.14, 0, 0.06, 0.06, 1.5, 0.06, 0x8a4a5a],
  [0, 1.4, -0.05, 0.7, 0.62, 1.2, 0xe97b8a],
  [0, 1.5, 0.5, 0.52, 0.5, 0.3, 0xe97b8a],
  [0, 1.62, -0.72, 0.5, 0.36, 0.5, 0xff6d62],
  [0, 1.74, -1, 0.3, 0.2, 0.3, 0xff6d62],
  [-0.36, 1.56, -0.1, 0.1, 0.4, 0.9, 0xffb4c0],
  [0.36, 1.56, -0.1, 0.1, 0.4, 0.9, 0xffb4c0],
  [0, 1.86, 0.66, 0.22, 0.5, 0.24, 0xe97b8a],
  [0, 2.3, 0.54, 0.2, 0.6, 0.22, 0xe97b8a],
  [0, 2.86, 0.62, 0.22, 0.4, 0.24, 0xe97b8a],
  [0, 3.2, 0.78, 0.32, 0.36, 0.5, 0xe97b8a],
  [0, 3.18, 1.12, 0.18, 0.2, 0.26, ink],
  [0, 3.04, 1.2, 0.16, 0.2, 0.12, ink],
  [-0.17, 3.38, 0.86, 0.03, 0.08, 0.08, ink],
  [0.17, 3.38, 0.86, 0.03, 0.08, 0.08, ink],
])
const pumpkin = one(2.4, [
  ...[0, 1, 2, 3, 4, 5].flatMap((i): Bit[] => {
    const a = (i / 6) * PI * 2 + 0.3
    return [
      [
        sin(a) * 0.32,
        0.08,
        cos(a) * 0.32,
        0.56,
        0.98,
        0.56,
        i % 2 ? 0xf9772f : 0xe8651f,
        0,
        a,
      ],
      [
        sin(a) * 0.4,
        0.2,
        cos(a) * 0.4,
        0.56,
        0.74,
        0.56,
        i % 2 ? 0xff8a3c : 0xf0702a,
        0,
        a,
      ],
    ]
  }),
  [0, 0.16, 0.56, 0.9, 0.82, 0.3, 0xf9772f],
  [-0.24, 0.62, 0.71, 0.22, 0.2, 0.03, 0xffe89a, 1],
  [0.24, 0.62, 0.71, 0.22, 0.2, 0.03, 0xffe89a, 1],
  [0, 0.5, 0.71, 0.1, 0.1, 0.03, 0xffe89a, 1],
  [0, 0.28, 0.71, 0.62, 0.12, 0.03, 0xffe89a, 1],
  [-0.2, 0.38, 0.71, 0.1, 0.1, 0.03, 0xffe89a, 1],
  [0.16, 0.38, 0.71, 0.1, 0.1, 0.03, 0xffe89a, 1],
  [0, 1, 0, 0.18, 0.36, 0.18, leaf],
  [0.12, 1.26, 0, 0.3, 0.12, 0.14, leaf],
  [-0.3, 1, 0.1, 0.4, 0.06, 0.3, 0x5fae72],
])
const spruce = one(
  34,
  [
    ...drum(0, 0, 0, 0.9, 3, 0x4a3230),
    ...Array.from({ length: 11 }, (_, i): Bit[] => {
      const r = 7.6 * (1 - i / 11.6),
        y = 2.4 + i * 2.55
      return [
        ...drum(0, y, 0, r, 1.5, i % 2 ? 0x2a5046 : 0x234539),
        ...drum(0, y + 1.5, 0, r * 0.74, 1.1, 0x2f5c4e),
        // Baubles on the ends of the branches, and a string of lights.
        ...Array.from({ length: max(4, round(r * 2.2)) }, (_, j): Bit => {
          const n = max(4, round(r * 2.2)),
            a = (j / n) * PI * 2 + i * 0.7
          return [
            sin(a) * r * 0.97,
            y - 0.1 + ((i + j) % 2) * 0.7,
            cos(a) * r * 0.97,
            0.52,
            0.52,
            0.52,
            [0xff6d62, 0xffc531, 0x7fc0ff, 0xfff6c6, 0xff8ac0][(i + j) % 5],
            0.95,
          ]
        }),
      ]
    }).flat(),
    [0, 30.6, 0, 0.7, 2.8, 0.7, 0xfff2a8, 1],
    [0, 31.6, 0, 2.8, 0.7, 0.7, 0xfff2a8, 1],
    [0, 31.6, 0, 0.7, 0.7, 2.8, 0xfff2a8, 1],
    ...[0, 1, 2, 3, 4, 5].flatMap((i): Bit[] => {
      const a = i * 1.05,
        c = [red, navy, leaf, gold][i % 4]
      return [
        [sin(a) * 4.6, 0, cos(a) * 4.6, 1.8, 1.5, 1.6, c],
        [sin(a) * 4.6, 0, cos(a) * 4.6, 0.36, 1.54, 1.64, white],
        [sin(a) * 4.6, 1.5, cos(a) * 4.6, 0.9, 0.3, 0.5, white],
      ]
    }),
  ],
  { round: true, near: 520 },
)
const tent = (a: number, b: number): Form =>
  one(
    6,
    [
      ...[-1, 1].flatMap((x) =>
        [-1, 1].map((z): Bit => [x * 2, 0, z * 2, 0.14, 2.9, 0.14, pale]),
      ),
      ...Array.from({ length: 7 }, (_, i): Bit[] => {
        const w = 4.7 * (1 - i / 7.4),
          y = 2.9 + i * 0.3
        return [
          [0, y, 0, w, 0.32, w, i % 2 ? b : a],
          [0, y, 0, w * 0.34, 0.33, w + 0.02, i % 2 ? a : b],
          [0, y, 0, w + 0.02, 0.33, w * 0.34, i % 2 ? a : b],
        ]
      }).flat(),
      ...[-2, -1, 0, 1, 2].flatMap((i): Bit[] => [
        [i * 0.94, 2.6, 2.36, 0.9, 0.32, 0.05, i % 2 ? b : a],
        [i * 0.94, 2.6, -2.36, 0.9, 0.32, 0.05, i % 2 ? b : a],
        [2.36, 2.6, i * 0.94, 0.05, 0.32, 0.9, i % 2 ? b : a],
        [-2.36, 2.6, i * 0.94, 0.05, 0.32, 0.9, i % 2 ? b : a],
      ]),
      [0, 4.9, 0, 0.1, 0.9, 0.1, pale],
      [0.36, 5.4, 0, 0.7, 0.4, 0.05, a],
      // A folding table with a cooler, a grill going and a bowl of something.
      [0, 1.06, 1.2, 3.4, 0.1, 1.1, white],
      [0, 0.4, 1.74, 3.4, 0.7, 0.04, a],
      ...[-1.5, 1.5].map((x): Bit => [x, 0, 1.2, 0.1, 1.06, 0.8, steel]),
      ...[-1.2, -0.7, -0.2].map((x, i): Bit => [
        x,
        1.16,
        1.2,
        0.3,
        0.24,
        0.3,
        [gold, red, leaf][i],
      ]),
      [0.7, 1.16, 1.2, 0.8, 0.3, 0.5, 0xffe08a],
      [-1.2, 0, -0.9, 1.1, 0.74, 0.7, navy],
      [-1.2, 0.74, -0.9, 1.16, 0.12, 0.76, white],
      ...drum(1.2, 0.8, -0.9, 0.5, 0.36, ink),
      [1.2, 1.12, -0.9, 0.8, 0.08, 0.8, 0xff8a3c, 0.8],
      [1.2, 0, -0.9, 0.1, 0.8, 0.1, steel],
    ],
    { near: 170 },
  )
const cart = one(
  4.4,
  [
    [0, 0.7, 0, 1.9, 1.2, 3, 0xb8283a],
    [0, 1.86, 0, 2, 0.12, 3.1, steel],
    [0.97, 0.9, 0, 0.04, 0.6, 2.2, white],
    [-0.97, 0.9, 0, 0.04, 0.6, 2.2, white],
    ...[-0.8, 0, 0.8].flatMap((z): Bit[] => [
      [1, 1.02, z, 0.03, 0.34, 0.5, red],
      [-1, 1.02, z, 0.03, 0.34, 0.5, red],
    ]),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z): Bit => [x * 0.86, 1.98, z * 1.3, 0.09, 1.5, 0.09, ink]),
    ),
    ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i): Bit => [
      0,
      3.46,
      i * 0.4,
      2.7,
      0.3,
      0.4,
      i % 2 ? 0xffc531 : white,
    ]),
    [0, 3.76, 0, 1.7, 0.22, 2.6, 0xffc531],
    ...[-1, 1].flatMap((x): Bit[] => [
      [x * 1, 0, 0.9, 0.16, 1, 0.76, ink],
      [x * 1, 0.12, 0.9, 0.16, 0.76, 1, ink],
      [x * 1, 0.38, 0.9, 0.2, 0.24, 0.24, gold],
    ]),
    [0, 0, -1.2, 1.2, 0.7, 0.2, steel],
    [0, 1.3, -1.8, 1.6, 0.1, 0.1, steel],
    [0.4, 1.98, 0.5, 0.7, 0.3, 1.1, 0xe0a060],
    [-0.4, 1.98, 0.6, 0.34, 0.44, 0.34, red],
    [-0.4, 1.98, 0.2, 0.34, 0.44, 0.34, gold],
    [0, 1.98, -0.8, 1.2, 0.5, 0.8, pale],
  ],
  { near: 140 },
)
const lamppost = one(5, [
  [0, 0, 0, 0.16, 4.5, 0.16, ink],
  [0.5, 4.36, 0, 1.1, 0.12, 0.12, ink],
  ...drum(0.96, 3.1, 0, 0.5, 1, 0xf9772f, 0.5),
  [0.96, 4.1, 0, 0.12, 0.3, 0.12, leaf],
  [0.78, 3.68, 0.5, 0.18, 0.18, 0.03, 0xfff6c6, 1],
  [1.14, 3.68, 0.5, 0.18, 0.18, 0.03, 0xfff6c6, 1],
  [0.96, 3.32, 0.5, 0.5, 0.12, 0.03, 0xfff6c6, 1],
])

// ----------------------------------------------------------------- in the air
const balloon = (c: number[]): Form =>
  one(
    46,
    [
      ...Array.from({ length: 13 }, (_, j): Bit[] => {
        const q = j / 12,
          r =
            q > 0.45
              ? sqrt(max(0.02, 1 - ((q - 0.45) / 0.57) ** 2))
              : 0.24 + 0.76 * sin((q / 0.45) * PI * 0.5),
          R = r * 13.4
        return Array.from({ length: 12 }, (_, i): Bit => {
          const a = ((i + 0.5) / 12) * PI * 2
          return [
            sin(a) * R * 0.86,
            14 + j * 2.36,
            cos(a) * R * 0.86,
            R * 0.54,
            2.38,
            R * 0.28,
            j === 6 || j === 7 ? c[(i + 1) % 3] : c[i % 3],
            0.12,
            -a,
          ]
        })
      }).flat(),
      ...drum(0, 44.4, 0, 2.4, 0.6, c[0]),
      ...drum(0, 13, 0, 3.2, 1, ink),
      ...[-1, 1].flatMap((x) =>
        [-1, 1].map((z): Bit => [x * 1.6, 5.4, z * 1.6, 0.2, 8, 0.2, ink]),
      ),
      [0, 1.4, 0, 4, 3, 4, 0xa3676e],
      [0, 4.2, 0, 4.4, 0.5, 4.4, wood],
      ...[2, 2.9].flatMap((y): Bit[] => [[0, y, 0, 4.1, 0.2, 4.1, 0x7a4a50]]),
      [0, 8, 0, 1.2, 0.8, 1.2, steel],
      [0, 8.8, 0, 0.7, 2.6, 0.7, 0xffc05a, 1],
      ...crew(-0.8, 3.4, 0.3, navy, 1.8),
      ...crew(1, 3.4, -0.2, red, 1.8),
    ],
    { near: 1400, round: true },
  )
const blimp = one(
  62,
  [
    ...Array.from({ length: 15 }, (_, i): Bit[] => {
      const q = (i + 0.5) / 15,
        r = 8.6 * sqrt(max(0.05, 1 - ((q - 0.52) / 0.52) ** 2)),
        z = -23 + i * 3.2,
        mid = 32
      return [
        [0, mid - r, z, r * 0.83, r * 2, 3.22, i % 5 === 2 ? 0xe8e2f0 : white],
        [0, mid - r * 0.42, z, r * 2, r * 0.83, 3.22, 0xe0384a],
        [0, mid - r * 0.75, z, r * 1.5, r * 1.5, 3.22, white],
      ]
    }).flat(),
    ...[0, 1].flatMap((s): Bit[] =>
      (
        [
          [0, 0],
          [1, 1],
          [2, 0],
          [3, 1],
          [4, 0],
        ] as const
      ).flatMap(([i, low]): Bit[] => [
        [
          s ? 8.7 : -8.7,
          low ? 28.8 : 29.4,
          (s ? -1 : 1) * (i - 2) * 1.3,
          0.4,
          i % 4 ? 3 : 5.4,
          1.1,
          white,
          0.2,
        ],
      ]),
    ),
    [0, 32, -23, 0.8, 9.4, 6, 0xb8283a],
    [0, 23, -23, 0.8, 7, 6, 0xb8283a],
    [0, 31.6, -23, 17, 0.8, 6, 0xb8283a],
    [0, 20.6, 1, 3.4, 3.2, 9, 0x302242],
    [0, 21.8, 1, 3.5, 1.2, 8, 0xffdaab, 0.9],
    ...[-1, 1].flatMap((x): Bit[] => [
      [x * 3, 21.4, -2.4, 1.6, 1.6, 2.6, steel],
      [x * 3, 20, -3.9, 0.2, 4.4, 0.4, ink],
    ]),
    [0, 31.4, 25, 1, 1, 1, pale],
  ],
  { near: 1600 },
)
const kite = one(
  8,
  [
    ...Array.from({ length: 14 }, (_, j): Bit[] => {
      const w = j > 9 ? (14 - j) * 0.34 : (j + 1) * 0.15,
        y = 3.6 + j * 0.3
      return [
        [-w / 2, y, 0, w, 0.31, 0.06, gold],
        [w / 2, y, 0, w, 0.31, 0.06, 0xe0384a],
      ]
    }).flat(),
    [0, 3.5, -0.08, 0.08, 4.4, 0.08, wood],
    [0, 6.5, -0.08, 3, 0.08, 0.08, wood],
    ...Array.from({ length: 9 }, (_, j): Bit => [
      sin(j * 0.9) * 0.6,
      3.3 - j * 0.38,
      -0.1,
      j % 3 === 1 ? 0.7 : 0.1,
      j % 3 === 1 ? 0.24 : 0.4,
      0.06,
      j % 3 === 1 ? [0x7fc0ff, gold, 0xff6d62][(j / 3) | 0] : 0xff6d62,
    ]),
  ],
  { near: 260 },
)
const bird = (
  body: number,
  tip: number,
  bill: number,
  tall: number,
  neck = 0,
  flap = 0.7,
): Form => ({
  tall,
  near: 170,
  parts: [
    {
      bits: [
        [0, 1.9, 0, 0.4, 0.4, 1.3, body],
        [0, 1.96, -0.86, 0.5, 0.14, 0.5, tip],
        [0, 2.02, 0.76 + neck, 0.32, 0.32, 0.4, body],
        [0, 2.08, 1.04 + neck, 0.12, 0.12, 0.3, bill],
        ...(neck
          ? ([[0, 2.04, 0.7 + neck / 2, 0.2, 0.2, neck, tip]] as Bit[])
          : []),
        [-0.17, 2.2, 0.84 + neck, 0.03, 0.08, 0.08, ink],
        [0.17, 2.2, 0.84 + neck, 0.03, 0.08, 0.08, ink],
      ],
    },
    ...[-1, 1].map((s): Part => ({
      joint: [2, s * 0.18, 2.1, s * flap],
      bits: [
        [s * 0.72, 2.12, 0.05, 1.1, 0.1, 0.72, body],
        [s * 1.6, 2.13, -0.05, 0.9, 0.08, 0.54, body],
        [s * 2.15, 2.14, -0.12, 0.5, 0.07, 0.36, tip],
      ],
    })),
  ],
})
// Pixel letters down both sides of a long strip, ending at `z`, read from
// front to back on one side and back to front on the other.
const glyphs: Record<string, string[]> = {
  G: ["111", "100", "101", "111"],
  O: ["111", "101", "101", "111"],
  U: ["101", "101", "101", "111"],
  W: ["10001", "10101", "10101", "01010"],
  " ": ["0", "0", "0", "0"],
}
const lettering = (
  text: string,
  x: number,
  y: number,
  z: number,
  p: number,
  c: number,
): Bit[] => {
  const rows = [0, 1, 2, 3].map((j) =>
    text
      .split("")
      .map((ch) => glyphs[ch][j])
      .join("0"),
  )
  return [-1, 1].flatMap((s) =>
    rows.flatMap((row, j) =>
      row
        .split("")
        .flatMap((on, i): Bit[] =>
          on === "1"
            ? [
                [
                  s * x,
                  y - j * p,
                  z - (s > 0 ? i : row.length - 1 - i) * p,
                  0.06,
                  p + 0.01,
                  p + 0.01,
                  c,
                ],
              ]
            : [],
        ),
    ),
  )
}
const towplane = one(
  46,
  [
    [0, 26.4, 14, 2, 2.2, 7, 0xe0384a],
    [0, 26.8, 18.2, 1.7, 1.6, 1.6, 0xe0384a],
    [0, 26.8, 9.6, 1.1, 1.2, 4, 0xe0384a],
    [0, 26.5, 14, 2.04, 0.4, 7.4, white],
    [0, 28.4, 14, 1.5, 1, 2.6, 0x2c3a66],
    [0, 29.3, 14.6, 13, 0.34, 2.4, white],
    ...[-1, 1].flatMap((s): Bit[] => [
      [s * 5.6, 29.3, 14.6, 1.8, 0.36, 2.42, 0xe0384a],
      [s * 3.4, 26.8, 14.6, 0.16, 2.6, 0.2, steel],
      [s * 1.3, 24.9, 15.6, 0.4, 1, 1, ink],
      [s * 1.1, 25.6, 15.6, 0.2, 1.2, 0.3, steel],
    ]),
    [0, 27.2, 7.9, 4.6, 0.2, 1.3, white],
    [0, 27.4, 7.8, 0.24, 2.2, 1.5, 0xe0384a],
    [0, 25.6, 19.1, 0.24, 3.8, 0.12, ink],
    [0, 27.3, 19.2, 0.5, 0.5, 0.4, gold],
    [0, 27.4, 5, 0.1, 0.1, 5, pale],
    [0, 24.6, 2.6, 0.2, 6, 0.2, pale],
    ...Array.from({ length: 12 }, (_, i): Bit => [
      sin(i * 0.8) * 0.3,
      25 + sin(i * 0.8) * 0.12,
      1.2 - i * 2.3,
      0.16,
      5.4,
      2.36,
      white,
    ]),
    ...lettering("GO UW", 0.5, 29, 0, 1.1, red),
  ],
  { near: 1400 },
)
const deerBits = (
  x: number,
  z: number,
  nose: boolean,
  harness: boolean,
): Part[] => {
  const coat = 0x9a6444,
    dark = 0x7a4a34,
    horn = 0xffe5c4
  return [
    {
      bits: [
        [x, 1, z, 0.56, 0.62, 1.34, coat],
        [x, 0.96, z, 0.46, 0.1, 1.2, 0xe8c8a0],
        [x, 1.44, z - 0.74, 0.24, 0.26, 0.2, white],
        [x, 1.4, z + 0.66, 0.34, 0.72, 0.34, coat],
        [x, 1.4, z + 0.7, 0.36, 0.3, 0.36, 0xe8c8a0],
        [x, 2, z + 0.84, 0.38, 0.38, 0.56, coat],
        [x, 2.02, z + 1.16, 0.26, 0.24, 0.24, dark],
        nose
          ? [x, 2.12, z + 1.32, 0.22, 0.2, 0.18, 0xff3a3a, 1]
          : [x, 2.14, z + 1.3, 0.16, 0.12, 0.08, ink],
        [x - 0.2, 2.2, z + 0.98, 0.03, 0.09, 0.09, ink],
        [x + 0.2, 2.2, z + 0.98, 0.03, 0.09, 0.09, ink],
        ...[-1, 1].flatMap((s): Bit[] => [
          [x + s * 0.28, 2.26, z + 0.66, 0.24, 0.1, 0.1, dark],
          [x + s * 0.14, 2.36, z + 0.72, 0.07, 0.56, 0.07, horn],
          [x + s * 0.3, 2.62, z + 0.66, 0.3, 0.07, 0.07, horn],
          [x + s * 0.44, 2.66, z + 0.66, 0.07, 0.4, 0.07, horn],
          [x + s * 0.14, 2.6, z + 0.86, 0.07, 0.07, 0.28, horn],
          [x + s * 0.2, 2.88, z + 0.6, 0.07, 0.24, 0.07, horn],
        ]),
        ...(harness
          ? ([
              [x, 0.98, z + 0.34, 0.6, 0.68, 0.12, red],
              [x, 1.5, z + 0.5, 0.42, 0.12, 0.46, red],
              [x, 1.26, z + 0.88, 0.14, 0.14, 0.1, gold, 0.8],
              [x, 1.62, z - 0.06, 0.6, 0.05, 0.6, red],
              [x + 0.32, 1.3, z - 0.3, 0.05, 0.06, 1.7, 0x5a3230],
              [x - 0.32, 1.3, z - 0.3, 0.05, 0.06, 1.7, 0x5a3230],
            ] as Bit[])
          : []),
      ],
    },
    ...([
      [-0.18, 0.48, 0.55],
      [0.18, 0.48, -0.55],
      [-0.18, -0.52, -0.55],
      [0.18, -0.52, 0.55],
    ].map(([a, b, amp]): Part => ({
      joint: [1, 1.1, z + b, amp],
      bits: [
        [x + a, 0.12, z + b, 0.15, 1, 0.17, coat],
        [x + a, 0, z + b, 0.18, 0.18, 0.22, ink],
      ],
    })) as Part[]),
  ]
}
const sleigh: Form = {
  tall: 23,
  near: 1400,
  parts: [
    // Rudolph out in front, then four pairs.
    ...deerBits(0, 9.6, true, true),
    ...[0, 1, 2, 3].flatMap((i) => [
      ...deerBits(-0.72, 7.2 - i * 2.3, false, true),
      ...deerBits(0.72, 7.2 - i * 2.3, false, true),
    ]),
    {
      bits: [
        [0, 1.26, 3.2, 0.09, 0.09, 13, 0x5a3230],
        [-0.36, 1.5, 3, 0.05, 0.05, 12, gold],
        [0.36, 1.5, 3, 0.05, 0.05, 12, gold],
        // Runners that curl up at the front.
        ...[-1, 1].flatMap((s): Bit[] => [
          [s * 0.95, 0, -4.6, 0.14, 0.14, 5, gold],
          [s * 0.95, 0.1, -2, 0.14, 0.4, 0.3, gold],
          [s * 0.95, 0.4, -1.76, 0.14, 0.5, 0.26, gold],
          [s * 0.95, 0.84, -1.9, 0.14, 0.24, 0.46, gold],
          [s * 0.95, 0.14, -3.4, 0.12, 0.56, 0.16, gold],
          [s * 0.95, 0.14, -5.8, 0.12, 0.56, 0.16, gold],
        ]),
        // A deep red body, scrolled at the back, with gold along the rail.
        [0, 0.66, -4.6, 2.2, 0.3, 4.2, 0x8c1f30],
        [0, 0.9, -4.8, 2.4, 0.76, 3.9, red],
        [0, 0.96, -2.7, 2.2, 0.9, 0.5, red],
        [0, 1.6, -2.4, 2, 0.5, 0.3, red],
        [0, 2.04, -2.24, 1.8, 0.24, 0.4, gold],
        [0, 1.6, -5.4, 2.4, 0.7, 2.6, red],
        [0, 2.2, -6.3, 2.4, 0.8, 0.8, red],
        [0, 2.9, -6.7, 2.2, 0.5, 0.5, red],
        [0, 3.36, -6.9, 2.3, 0.2, 0.6, gold],
        ...[-1, 1].flatMap((s): Bit[] => [
          [s * 1.22, 1.6, -4.4, 0.1, 0.14, 3.2, gold],
          [s * 1.22, 2.28, -5.6, 0.1, 0.14, 2.2, gold],
          [s * 1.23, 1.06, -4.2, 0.06, 0.36, 0.36, gold],
          [s * 1.23, 1.06, -5.4, 0.06, 0.36, 0.36, gold],
          [s * 1.23, 1.06, -3.2, 0.06, 0.36, 0.36, gold],
          [s * 1.1, 1.7, -2.4, 0.26, 0.4, 0.26, 0xfff0a8, 1],
        ]),
        [0, 1.6, -4.2, 2, 0.4, 0.9, 0x5a3230],
        // Himself.
        [0, 1.9, -3.9, 1.3, 1.16, 0.96, 0xe0384a],
        [0, 1.9, -3.9, 1.34, 0.18, 1, ink],
        [0, 1.88, -3.4, 0.26, 0.22, 0.06, gold],
        [0, 2.2, -3.41, 0.22, 0.86, 0.04, white],
        [-0.78, 2.3, -3.4, 0.34, 0.36, 1.1, 0xe0384a],
        [0.78, 2.3, -3.4, 0.34, 0.36, 1.1, 0xe0384a],
        [-0.78, 2.3, -2.86, 0.38, 0.4, 0.2, white],
        [0.78, 2.3, -2.86, 0.38, 0.4, 0.2, white],
        [-0.78, 2.32, -2.64, 0.3, 0.32, 0.26, ink],
        [0.78, 2.32, -2.64, 0.3, 0.32, 0.26, ink],
        [0, 3.04, -3.86, 0.8, 0.7, 0.74, fair],
        [0, 2.76, -3.5, 0.86, 0.66, 0.2, white],
        [0, 3.16, -3.4, 0.5, 0.12, 0.12, white],
        [0, 3.3, -3.42, 0.18, 0.18, 0.16, 0xff9a80],
        [-0.18, 3.46, -3.48, 0.1, 0.12, 0.04, ink],
        [0.18, 3.46, -3.48, 0.1, 0.12, 0.04, ink],
        [0, 3.66, -3.88, 0.94, 0.22, 0.88, white],
        [0, 3.86, -3.96, 0.8, 0.3, 0.72, 0xe0384a],
        [0, 4.12, -4.16, 0.56, 0.24, 0.5, 0xe0384a],
        [0.1, 4.2, -4.5, 0.36, 0.22, 0.4, 0xe0384a],
        [0.1, 4.06, -4.76, 0.3, 0.3, 0.3, white],
        // The sack, and what won't fit in it.
        ...ball(0, 1.9, -5.6, 1.1, 0x8a5a3e, 0.9, 5),
        [0, 3.7, -5.6, 0.9, 0.3, 0.9, 0xb98460],
        [-0.4, 3.9, -5.4, 0.66, 0.6, 0.6, navy],
        [-0.4, 3.9, -5.4, 0.16, 0.62, 0.62, gold],
        [0.4, 3.9, -5.7, 0.6, 0.74, 0.6, leaf],
        [0.4, 3.9, -5.7, 0.62, 0.76, 0.16, white],
        [0, 3.9, -6, 0.5, 0.5, 0.4, 0xffb4c0],
        [0.1, 4.6, -5.4, 0.14, 0.9, 0.14, white],
        [0.24, 5.4, -5.4, 0.4, 0.14, 0.14, red],
        // A trail of light.
        ...Array.from({ length: 16 }, (_, i): Bit => {
          const s = 0.34 * (1 - i / 18)
          return [
            sin(i * 2.4) * (0.6 + i * 0.09),
            0.7 + cos(i * 1.7) * (0.5 + i * 0.05),
            -7.8 - i * 0.62,
            s,
            s,
            s,
            i % 3 ? 0xffe08a : 0xffffff,
            1,
          ]
        }),
      ],
    },
  ],
}
const witch: Form = one(
  8,
  [
    [0, 3.4, 0, 0.14, 0.14, 4.4, 0x8a5a3e],
    ...[0, 1, 2, 3].map((i): Bit => [
      0,
      3.3 - i * 0.08,
      -2.3 - i * 0.34,
      0.34 + i * 0.2,
      0.34 + i * 0.16,
      0.4,
      i % 2 ? 0xd8a24a : gold,
    ]),
    [0, 3.4, -0.2, 0.9, 1.3, 0.7, 0x2a1640],
    [0, 3.1, -0.9, 1, 0.8, 1.1, 0x3a2058],
    [0, 3.2, -1.7, 0.8, 0.5, 0.9, 0x2a1640],
    [0.3, 2.7, 0.2, 0.24, 0.9, 0.3, 0x2a1640],
    [0.3, 2.5, 0.36, 0.26, 0.24, 0.6, ink],
    [-0.44, 4.1, 0.4, 0.2, 0.22, 1, 0x3a2058],
    [0.44, 4.1, 0.4, 0.2, 0.22, 1, 0x3a2058],
    [0, 4.7, -0.1, 0.6, 0.6, 0.6, 0xa8e07a],
    [0, 4.86, 0.32, 0.14, 0.16, 0.34, 0x8ac85c],
    [-0.16, 5.02, 0.2, 0.1, 0.1, 0.04, 0xffe08a, 1],
    [0.16, 5.02, 0.2, 0.1, 0.1, 0.04, 0xffe08a, 1],
    [0, 4.4, -0.42, 0.7, 0.9, 0.16, 0xf07a3c],
    ...drum(0, 5.3, -0.1, 0.84, 0.1, 0x2a1640),
    ...drum(0, 5.4, -0.1, 0.42, 0.3, 0xa66bff),
    [0, 5.7, -0.14, 0.52, 0.5, 0.52, 0x2a1640],
    [0, 6.1, -0.3, 0.32, 0.5, 0.32, 0x2a1640],
    [0, 6.4, -0.52, 0.18, 0.26, 0.4, 0x2a1640],
    [0, 3.54, -1.5, 0.34, 0.5, 0.5, ink],
    [-0.12, 4.04, -1.4, 0.1, 0.16, 0.1, ink],
    [0.12, 4.04, -1.4, 0.1, 0.16, 0.1, ink],
  ],
  { near: 320 },
)
const ghost = one(
  5,
  [
    ...ball(0, 1.8, 0, 1.1, 0xf4f0ff, 0.95, 5, 0.35),
    ...drum(0, 1.2, 0, 1.12, 1.7, 0xf4f0ff, 0.35),
    ...[0, 1, 2, 3, 4, 5, 6].map((i): Bit => {
      const a = (i / 7) * PI * 2
      return [
        sin(a) * 0.76,
        0.5 + (i % 2) * 0.24,
        cos(a) * 0.76,
        0.5,
        1,
        0.5,
        i % 2 ? 0xe0d8f8 : 0xf4f0ff,
        0.35,
        -a,
      ]
    }),
    [-0.4, 2.7, 1.04, 0.32, 0.46, 0.1, ink],
    [0.4, 2.7, 1.04, 0.32, 0.46, 0.1, ink],
    [0, 2.1, 1.08, 0.34, 0.42, 0.1, ink],
    [-0.62, 2.46, 1, 0.24, 0.12, 0.06, 0xffb4c8],
    [0.62, 2.46, 1, 0.24, 0.12, 0.06, 0xffb4c8],
    [-1.3, 1.9, 0.5, 0.42, 0.4, 0.9, 0xf4f0ff, 0.35],
    [1.3, 1.9, 0.5, 0.42, 0.4, 0.9, 0xf4f0ff, 0.35],
  ],
  { near: 170 },
)
const ship = one(
  64,
  [
    ...hull(10, 44, 9, 0x4a4668, 0x35324e, 0x6a6488),
    [0, 9, -15, 8.6, 4, 9, 0x4a4668],
    [0, 13, -15, 9, 0.6, 9.4, 0x8f88b0],
    ...[-2.6, 0, 2.6].map((x): Bit => [
      x,
      10,
      -19.6,
      1.4,
      1.8,
      0.2,
      0xffd98a,
      1,
    ]),
    [0, 9, 24, 0.7, 0.7, 14, 0x35324e],
    ...[
      [12, 40],
      [-1, 48],
      [-13, 36],
    ].flatMap(([z, h]): Bit[] => [
      [0, 9, z, 0.8, h, 0.8, 0x35324e],
      ...[0.26, 0.5, 0.72].flatMap((q, i): Bit[] => [
        [0, 9 + h * q, z, 19 - i * 4, 0.5, 0.5, 0x35324e],
        [
          0,
          9 + h * q - h * 0.19,
          z + 0.5,
          17.4 - i * 4,
          h * 0.19,
          0.24,
          0xb8b2d0,
        ],
        [
          (i - 1) * 3,
          9 + h * q - h * 0.13,
          z + 0.6,
          2,
          h * 0.09,
          0.24,
          0x8f88b0,
        ],
      ]),
    ]),
    [0, 57, -2.4, 0.2, 2, 3.4, 0x6a6488],
    [4.6, 12, -10, 0.8, 1.2, 0.8, 0xffd98a, 1],
    [-4.6, 12, 14, 0.8, 1.2, 0.8, 0xffd98a, 1],
  ],
  { near: 800 },
)

// ---------------------------------------------------------- on four legs
type Beast = {
  body: Bit[]
  legs: [number, number][]
  high: number
  thick: number
  leg: number
  hoof: number
  tall: number
  stride?: number
}
const beast = (b: Beast): Form => ({
  tall: b.tall,
  near: 170,
  parts: [
    { bits: b.body },
    ...b.legs.map(([x, z], i): Part => ({
      joint: [1, b.high, z, (i % 3 ? -1 : 1) * (b.stride ?? 0.34)],
      bits: [
        [x, 0.1, z, b.thick, b.high, b.thick * 1.1, b.leg],
        [x, 0, z + 0.03, b.thick * 1.12, b.thick * 0.6, b.thick * 1.3, b.hoof],
      ],
    })),
  ],
})
const square = (x: number, f: number, b: number): [number, number][] => [
  [-x, f],
  [x, f],
  [-x, b],
  [x, b],
]
const cow = (hide: number, patch: number, shade: number) =>
  beast({
    tall: 4.4,
    high: 0.92,
    thick: 0.28,
    leg: shade,
    hoof: ink,
    legs: square(0.36, 0.86, -0.86),
    body: [
      [0, 0.84, 0, 1.16, 1.12, 2.4, hide],
      [0, 0.8, 0, 1, 0.1, 2.2, shade],
      [0, 1.92, -0.1, 0.8, 0.1, 2, hide],
      [0, 0.64, -0.6, 0.56, 0.3, 0.6, 0xffb4c0],
      [0.59, 1.2, -0.6, 0.03, 0.6, 0.8, patch],
      [-0.59, 1.3, -0.2, 0.03, 0.56, 0.9, patch],
      [0.59, 1.36, 0.5, 0.03, 0.5, 0.6, patch],
      [-0.59, 1, 0.8, 0.03, 0.6, 0.5, patch],
      [0.1, 1.97, -0.4, 0.7, 0.06, 0.8, patch],
      [0, 1.4, 1.36, 0.56, 0.66, 0.6, hide],
      [0, 1.6, 1.86, 0.62, 0.7, 0.72, hide],
      [0.2, 2.02, 1.86, 0.26, 0.3, 0.74, patch],
      [0, 1.52, 2.32, 0.56, 0.42, 0.34, 0xffb4c0],
      [-0.13, 1.68, 2.5, 0.1, 0.1, 0.03, 0xa3676e],
      [0.13, 1.68, 2.5, 0.1, 0.1, 0.03, 0xa3676e],
      [-0.32, 2, 2.06, 0.03, 0.14, 0.14, ink],
      [0.32, 2, 2.06, 0.03, 0.14, 0.14, ink],
      [-0.46, 2.02, 1.72, 0.36, 0.16, 0.2, patch],
      [0.46, 2.02, 1.72, 0.36, 0.16, 0.2, patch],
      [-0.22, 2.28, 1.72, 0.1, 0.24, 0.1, 0xfff6e0],
      [0.22, 2.28, 1.72, 0.1, 0.24, 0.1, 0xfff6e0],
      [0, 0.9, -1.26, 0.1, 0.96, 0.1, shade],
      [0, 0.76, -1.26, 0.18, 0.24, 0.16, patch],
      [0, 1.24, 1.62, 0.24, 0.24, 0.2, gold],
      [0, 1.4, 1.52, 0.6, 0.1, 0.5, red],
    ],
  })
const mastodon = beast({
  tall: 13.4,
  high: 3.6,
  thick: 1.5,
  leg: 0x5e3a30,
  hoof: 0x3a2532,
  stride: 0.26,
  legs: square(1.5, 2.6, -2.8),
  body: [
    [0, 3.2, -0.4, 4.6, 4.6, 8, 0x6e4636],
    [0, 7.4, -0.8, 3.6, 1.1, 6.4, 0x8f5f45],
    [0, 8.2, 0.6, 2.4, 0.8, 3, 0x8f5f45],
    ...Array.from({ length: 11 }, (_, i): Bit => [
      (i % 2 ? 1 : -1) * 2.24,
      2.3 + (i % 3) * 0.24,
      -3.8 + i * 0.72,
      0.4,
      1.8,
      0.7,
      i % 3 ? 0x4e3030 : 0x5e3a30,
    ]),
    [0, 5, 4.4, 3.2, 3.6, 2.8, 0x6e4636],
    [0, 8.2, 4.2, 2.4, 1, 2, 0x8f5f45],
    [-1.9, 5.6, 3.8, 0.4, 2.2, 1.5, 0x5e3a30],
    [1.9, 5.6, 3.8, 0.4, 2.2, 1.5, 0x5e3a30],
    [0, 3.8, 6.1, 1.2, 2.6, 1.2, 0x6e4636],
    [0, 1.9, 6.5, 1, 2.2, 1, 0x7a5040],
    [0, 0.8, 6.9, 0.8, 1.4, 0.9, 0x6e4636],
    [0, 0.6, 7.6, 0.66, 0.6, 0.8, 0x8f5f45],
    ...[-1, 1].flatMap((s): Bit[] => [
      [s * 1.1, 4.2, 6.2, 0.44, 0.5, 1.4, 0xfff6e0],
      [s * 1.24, 4, 7.4, 0.4, 0.44, 1.3, 0xfff6e0],
      [s * 1.1, 4.3, 8.5, 0.34, 0.6, 0.8, 0xfff6e0],
      [s * 0.9, 4.8, 9, 0.26, 0.7, 0.4, 0xfff6e0],
      [s * 1.62, 6.8, 5.1, 0.04, 0.32, 0.36, ink],
    ]),
    [0, 3.6, -4.6, 0.3, 2.6, 0.3, 0x4e3030],
    [0, 3.2, -4.6, 0.5, 0.6, 0.5, ink],
  ],
})
const bison = beast({
  tall: 5.4,
  high: 0.9,
  thick: 0.36,
  leg: 0x3a2532,
  hoof: ink,
  legs: square(0.46, 1, -1.2),
  body: [
    [0, 0.86, -0.7, 1.2, 1.2, 1.9, 0x8f5f45],
    [0, 0.8, 0.6, 1.46, 1.8, 1.6, 0x6e4636],
    [0, 2.5, 0.5, 1.1, 0.5, 1.3, 0x6e4636],
    [0, 2.9, 0.4, 0.7, 0.24, 0.8, 0x5a382c],
    [0, 0.6, 0.9, 1.1, 0.4, 1, 0x3a2532],
    [0, 1, 1.7, 1, 1.16, 0.9, 0x3a2532],
    [0, 0.94, 2.2, 0.66, 0.6, 0.4, 0x2a1a26],
    [0, 0.4, 1.8, 0.5, 0.7, 0.5, 0x2a1a26],
    [-0.62, 1.9, 1.6, 0.36, 0.16, 0.16, 0xfff6e0],
    [0.62, 1.9, 1.6, 0.36, 0.16, 0.16, 0xfff6e0],
    [-0.76, 1.96, 1.6, 0.14, 0.4, 0.14, 0xfff6e0],
    [0.76, 1.96, 1.6, 0.14, 0.4, 0.14, 0xfff6e0],
    [-0.51, 1.6, 2, 0.03, 0.14, 0.14, white],
    [0.51, 1.6, 2, 0.03, 0.14, 0.14, white],
    [0, 1, -1.7, 0.1, 0.8, 0.1, 0x3a2532],
    [0, 0.8, -1.7, 0.18, 0.3, 0.16, ink],
  ],
})
const cat = beast({
  tall: 4.6,
  high: 0.94,
  thick: 0.28,
  leg: 0xb98060,
  hoof: 0xffdaab,
  stride: 0.5,
  legs: square(0.3, 0.9, -0.9),
  body: [
    [0, 0.86, 0, 0.86, 0.86, 2.4, 0xcc9175],
    [0, 0.8, 0, 0.7, 0.12, 2, 0xffdaab],
    [0, 1.5, 0.8, 0.8, 0.4, 0.8, 0xcc9175],
    [0, 1.42, 1.5, 0.76, 0.74, 0.8, 0xcc9175],
    [0, 1.44, 1.98, 0.5, 0.36, 0.3, 0xffdaab],
    [0, 1.7, 2.12, 0.2, 0.12, 0.08, ink],
    [-0.16, 0.9, 2.04, 0.08, 0.62, 0.08, white],
    [0.16, 0.9, 2.04, 0.08, 0.62, 0.08, white],
    [-0.28, 2.12, 1.4, 0.2, 0.24, 0.12, 0xa3676e],
    [0.28, 2.12, 1.4, 0.2, 0.24, 0.12, 0xa3676e],
    [-0.24, 1.86, 1.92, 0.12, 0.12, 0.03, gold, 0.6],
    [0.24, 1.86, 1.92, 0.12, 0.12, 0.03, gold, 0.6],
    [0, 1.3, -1.5, 0.18, 0.18, 0.8, 0xa3676e],
    [0, 1.4, -1.94, 0.16, 0.4, 0.16, 0xa3676e],
  ],
})
const quad = (
  tall: number,
  c: number,
  d: number,
  body: Bit[],
  high: number,
  thick: number,
  x: number,
  f: number,
  b: number,
): Form =>
  beast({
    tall,
    high,
    thick,
    leg: d,
    hoof: d,
    stride: 0.6,
    legs: square(x, f, b),
    body: [
      [
        0,
        high * 0.86,
        (f + b) / 2,
        x * 2 + thick,
        high * 0.95,
        f - b + thick * 2,
        c,
      ],
      ...body,
    ],
  })
const dog = {
  ...quad(
    3.1,
    0xcc9175,
    0xa3676e,
    [
      [0, 1.04, 0.68, 0.4, 0.42, 0.44, 0xcc9175],
      [0, 1.04, 0.98, 0.24, 0.22, 0.26, 0xe0b090],
      [0, 1.18, 1.12, 0.12, 0.1, 0.05, ink],
      [-0.22, 1.12, 0.62, 0.08, 0.34, 0.2, 0x72455f],
      [0.22, 1.12, 0.62, 0.08, 0.34, 0.2, 0x72455f],
      [-0.12, 1.3, 0.91, 0.07, 0.08, 0.03, ink],
      [0.12, 1.3, 0.91, 0.07, 0.08, 0.03, ink],
      [0, 0.96, 0.44, 0.46, 0.14, 0.2, red],
      [0, 0.94, -0.62, 0.1, 0.46, 0.1, 0xcc9175],
    ],
    0.6,
    0.14,
    0.15,
    0.32,
    -0.36,
  ),
  near: 60,
}
const squirrel = {
  ...quad(
    2.6,
    0x9a6a50,
    0x7a5040,
    [
      [0, 0.5, 0.42, 0.3, 0.32, 0.36, 0x9a6a50],
      [0, 0.5, 0.62, 0.14, 0.14, 0.1, 0xe0b090],
      [-0.1, 0.8, 0.38, 0.08, 0.14, 0.06, 0x7a5040],
      [0.1, 0.8, 0.38, 0.08, 0.14, 0.06, 0x7a5040],
      [-0.16, 0.66, 0.5, 0.03, 0.08, 0.08, ink],
      [0.16, 0.66, 0.5, 0.03, 0.08, 0.08, ink],
      [0, 0.3, -0.42, 0.26, 0.8, 0.26, 0xb98468],
      [0, 0.9, -0.54, 0.24, 0.24, 0.34, 0xb98468],
    ],
    0.26,
    0.1,
    0.1,
    0.18,
    -0.22,
  ),
  near: 45,
}
const rabbit = {
  ...quad(
    2.6,
    0xb0a096,
    0x8f8078,
    [
      [0, 0.46, 0.36, 0.34, 0.36, 0.36, 0xb0a096],
      [-0.1, 0.8, 0.28, 0.1, 0.44, 0.07, 0xb0a096],
      [0.1, 0.8, 0.28, 0.1, 0.44, 0.07, 0xb0a096],
      [-0.1, 0.84, 0.32, 0.05, 0.34, 0.03, 0xffb4c0],
      [0.1, 0.84, 0.32, 0.05, 0.34, 0.03, 0xffb4c0],
      [-0.18, 0.64, 0.42, 0.03, 0.09, 0.09, ink],
      [0.18, 0.64, 0.42, 0.03, 0.09, 0.09, ink],
      [0, 0.54, 0.55, 0.08, 0.07, 0.04, 0xff8a9a],
      [0, 0.34, -0.44, 0.24, 0.24, 0.2, white],
    ],
    0.3,
    0.12,
    0.11,
    0.16,
    -0.2,
  ),
  near: 45,
}
const badger = {
  ...quad(
    3.2,
    0x5a4a52,
    0x2e2028,
    [
      [0, 0.5, 0.86, 0.5, 0.42, 0.56, white],
      [-0.16, 0.6, 0.9, 0.14, 0.36, 0.6, ink],
      [0.16, 0.6, 0.9, 0.14, 0.36, 0.6, ink],
      [0, 0.54, 1.2, 0.24, 0.2, 0.24, white],
      [0, 0.64, 1.34, 0.14, 0.12, 0.06, ink],
      [-0.24, 0.86, 0.7, 0.12, 0.14, 0.08, white],
      [0.24, 0.86, 0.7, 0.12, 0.14, 0.08, white],
      [0, 0.4, -0.86, 0.24, 0.24, 0.36, 0x5a4a52],
      [0, 0.86, 0, 0.3, 0.06, 1.3, 0x8a7a80],
    ],
    0.42,
    0.2,
    0.24,
    0.46,
    -0.5,
  ),
  near: 60,
}
const goose: Form = {
  tall: 3.4,
  near: 60,
  parts: [
    {
      bits: [
        [0, 0.56, -0.05, 0.62, 0.56, 1.06, 0x9a8478],
        [0, 0.6, 0.44, 0.5, 0.48, 0.24, 0xd8c8b8],
        [0, 0.74, -0.68, 0.4, 0.26, 0.34, white],
        [0, 0.86, -0.82, 0.34, 0.12, 0.34, ink],
        [-0.33, 0.66, -0.12, 0.08, 0.36, 0.86, 0x7a665c],
        [0.33, 0.66, -0.12, 0.08, 0.36, 0.86, 0x7a665c],
        [0, 0.94, 0.46, 0.2, 0.86, 0.2, ink],
        [0, 1.72, 0.54, 0.3, 0.32, 0.42, ink],
        [0, 1.72, 0.5, 0.33, 0.16, 0.24, white],
        [0, 1.8, 0.82, 0.16, 0.12, 0.26, 0x3a3040],
      ],
    },
    ...[-1, 1].map((s): Part => ({
      joint: [1, 0.56, 0, s * 0.5],
      bits: [
        [s * 0.16, 0.06, 0, 0.08, 0.54, 0.08, 0x3a3040],
        [s * 0.16, 0, 0.1, 0.22, 0.08, 0.3, 0x3a3040],
      ],
    })),
  ],
}
const turkey: Form = {
  tall: 3.4,
  near: 60,
  parts: [
    {
      bits: [
        [0, 0.52, 0, 0.72, 0.72, 0.9, 0x5a3a30],
        [0, 0.64, 0.42, 0.56, 0.48, 0.16, 0x7a5038],
        ...Array.from({ length: 7 }, (_, i): Bit => {
          const a = (i / 6 - 0.5) * 2.3
          return [
            sin(a) * 0.7,
            0.7 + cos(a) * 0.5,
            -0.5 - (i % 2) * 0.04,
            0.3,
            0.64,
            0.07,
            i % 2 ? 0x8a5a38 : 0x6a4030,
          ]
        }),
        ...Array.from({ length: 7 }, (_, i): Bit => {
          const a = (i / 6 - 0.5) * 2.3
          return [
            sin(a) * 0.82,
            1.15 + cos(a) * 0.58,
            -0.54,
            0.28,
            0.1,
            0.05,
            white,
          ]
        }),
        [0, 1.1, 0.42, 0.2, 0.62, 0.2, 0x7a8ab0],
        [0, 1.66, 0.46, 0.28, 0.28, 0.32, 0x8a9ac0],
        [0, 1.72, 0.7, 0.12, 0.1, 0.2, 0xe0a640],
        [0, 1.42, 0.64, 0.12, 0.32, 0.1, red],
      ],
    },
    ...[-1, 1].map((s): Part => ({
      joint: [1, 0.54, 0, s * 0.5],
      bits: [
        [s * 0.18, 0.06, 0, 0.09, 0.5, 0.09, 0xc87a5a],
        [s * 0.18, 0, 0.1, 0.22, 0.08, 0.3, 0xc87a5a],
      ],
    })),
  ],
}
const robot = one(
  3.2,
  [
    [0, 0.34, 0, 0.92, 0.6, 1.26, white],
    [0, 0.94, 0, 0.84, 0.14, 1.14, pale],
    [0, 0.42, 0.64, 0.76, 0.36, 0.06, ink],
    [-0.17, 0.56, 0.68, 0.12, 0.12, 0.03, 0x8ee6f0, 1],
    [0.17, 0.56, 0.68, 0.12, 0.12, 0.03, 0x8ee6f0, 1],
    [0, 0.36, -0.65, 0.76, 0.1, 0.05, 0xff5454, 0.9],
    ...[-1, 1].flatMap((x) =>
      [-0.42, 0, 0.42].map((z): Bit => [x * 0.5, 0, z, 0.18, 0.36, 0.36, ink]),
    ),
    [0.34, 1, -0.44, 0.05, 1.3, 0.05, ink],
    [0.34, 2, -0.24, 0.04, 0.3, 0.4, 0xff8a3a, 0.8],
  ],
  { near: 60 },
)

// ---------------------------------------------------- the rest of the scenes
const fish = (a: number, b: number, tall: number, long = 1): Form => ({
  tall,
  near: 90,
  parts: [
    {
      bits: [
        [0, 0.9, 0, 0.3, 0.62, 1.1 * long, a],
        [0, 0.98, 0.7 * long, 0.24, 0.44, 0.46 * long, a],
        [0, 0.94, 0.94 * long, 0.18, 0.28, 0.24 * long, b],
        [0, 1.5, -0.05, 0.08, 0.24, 0.6 * long, b],
        [0, 0.76, 0, 0.08, 0.18, 0.4 * long, b],
        ...[-0.3, 0, 0.3].map((z): Bit => [
          0,
          0.92,
          z * long,
          0.32,
          0.58,
          0.1,
          b,
        ]),
        [-0.13, 1.18, 0.78 * long, 0.04, 0.1, 0.1, ink],
        [0.13, 1.18, 0.78 * long, 0.04, 0.1, 0.1, ink],
      ],
    },
    {
      joint: [2, 0, 1.2, 0.25],
      bits: [
        [0, 0.98, -0.66 * long, 0.12, 0.4, 0.36 * long, a],
        [0, 0.8, -0.96 * long, 0.08, 0.8, 0.34 * long, b],
      ],
    },
  ],
})
const jelly = one(
  6,
  [
    ...ball(0, 3.4, 0, 1.5, 0xd0a8ff, 0.7, 5, 0.6),
    ...drum(0, 3.3, 0, 1.52, 0.4, 0xff9ae0, 0.7),
    ...Array.from({ length: 9 }, (_, i): Bit[] => {
      const a = (i / 9) * PI * 2
      return [0, 1, 2].map((j): Bit => [
        sin(a) * 1 + sin(j * 2 + i) * 0.16,
        2.3 - j * 1,
        cos(a) * 1 + cos(j * 2 + i) * 0.16,
        0.16,
        1.04,
        0.16,
        j % 2 ? 0xd0a8ff : 0xff9ae0,
        0.6,
      ])
    }).flat(),
  ],
  { near: 120, round: true },
)
const whale: Form = {
  tall: 74,
  near: 1200,
  parts: [
    {
      bits: [
        ...[
          [-20, 5, 5],
          [-14, 9, 8],
          [-6, 13, 12],
          [4, 15, 14],
          [13, 14, 13],
          [20, 11, 10],
          [25, 7, 7],
        ].flatMap(([z, w, h]): Bit[] => [
          [0, 34 - h * 0.5, z, w, h, 9, 0x3a5a8a],
          [0, 34 - h * 0.56, z, w * 0.8, h * 0.4, 9.02, 0xc8d8ee],
          [0, 34 + h * 0.4, z, w * 0.66, h * 0.2, 8.6, 0x4a70a8],
        ]),
        [0, 41, -4, 1, 4, 5, 0x2f4a76],
        [-7.2, 33, 18, 0.4, 1.4, 1.4, ink],
        [7.2, 33, 18, 0.4, 1.4, 1.4, ink],
        ...[-3, -1, 1, 3].map((x): Bit => [x, 28, 17, 0.5, 0.6, 18, 0x9ab0d0]),
      ],
    },
    ...[-1, 1].map((s): Part => ({
      joint: [2, s * 6, 31, s * 0.4],
      bits: [
        [s * 10, 30, 8, 9, 1.4, 5, 0x3a5a8a],
        [s * 15, 30.2, 6, 4, 1, 3.6, 0xc8d8ee],
      ],
    })),
    {
      joint: [1, 34, -23, 0.3],
      bits: [
        [0, 32.6, -26, 3.4, 3, 7, 0x3a5a8a],
        [-5, 33.4, -31, 8, 1.3, 5, 0x2f4a76],
        [5, 33.4, -31, 8, 1.3, 5, 0x2f4a76],
      ],
    },
  ],
}
const turtle: Form = {
  tall: 5,
  near: 130,
  parts: [
    {
      bits: [
        [0, 1.8, 0, 2, 0.4, 2.4, 0xffdaab],
        [0, 2.1, 0, 2.2, 0.4, 2.6, 0x3f6a4a],
        [0, 2.5, 0, 1.6, 0.34, 2, 0x4f8a5a],
        [0, 2.8, 0, 0.9, 0.2, 1.2, 0x6aa870],
        ...[-0.6, 0, 0.6].flatMap((z): Bit[] => [
          [-0.7, 2.44, z, 0.4, 0.12, 0.4, 0x8ac880],
          [0.7, 2.44, z, 0.4, 0.12, 0.4, 0x8ac880],
        ]),
        [0, 2, 1.7, 0.7, 0.6, 0.9, 0x7ab07a],
        [-0.36, 2.3, 1.9, 0.04, 0.16, 0.16, ink],
        [0.36, 2.3, 1.9, 0.04, 0.16, 0.16, ink],
      ],
    },
    ...[-1, 1].flatMap((s): Part[] => [
      {
        joint: [2, s * 0.9, 2.1, s * 0.6],
        bits: [[s * 1.8, 2, 0.9, 1.9, 0.16, 0.7, 0x7ab07a]],
      },
      {
        joint: [2, s * 0.8, 2.1, -s * 0.4],
        bits: [[s * 1.3, 2, -1.2, 0.9, 0.16, 0.6, 0x7ab07a]],
      },
    ]),
  ],
}
const lantern = one(
  4,
  [
    ...[0, 1, 2, 3, 4].flatMap((i) =>
      drum(
        0,
        1 + i * 0.44,
        0,
        [0.62, 0.72, 0.78, 0.76, 0.6][i],
        0.45,
        [0xfff6c6, 0xffe89a, 0xffd97a, 0xffc05a, 0xffa84a][i],
        0.95,
      ),
    ),
    ...drum(0, 0.92, 0, 0.66, 0.12, 0xf9772f, 0.4),
    [0, 0.86, 0, 0.3, 0.3, 0.3, white, 1],
  ],
  { near: 70, round: true },
)
const candle = one(
  3,
  [
    ...[0, 1, 2, 3, 4, 5].map((i): Bit => {
      const a = (i / 6) * PI * 2
      return [
        sin(a) * 0.5,
        0.04,
        cos(a) * 0.5,
        0.42,
        0.3,
        0.42,
        i % 2 ? 0xff9ab8 : 0xffc0d0,
        0.4,
        -a,
      ]
    }),
    [0, 0.1, 0, 0.66, 0.5, 0.66, 0xffe89a, 0.95],
    [0, 0.6, 0, 0.2, 0.36, 0.2, 0xfff6c6, 1],
  ],
  { near: 60, round: true },
)
const packet = one(
  2.1,
  [
    [0, 0.4, 0, 0.8, 0.6, 1.8, 0x5ff2ec, 1],
    [0, 0.5, 0.4, 0.86, 0.4, 0.3, white, 1],
    [0, 0.5, -1.3, 0.4, 0.4, 0.8, 0x2a9ab0, 0.8],
  ],
  { near: 120 },
)
const flutter = (tall: number): Form => ({
  tall,
  near: 40,
  parts: [
    {
      bits: [
        [0, 0.44, 0, 0.08, 0.08, 0.5, ink],
        [0, 0.5, 0.26, 0.03, 0.2, 0.03, ink],
      ],
    },
    ...[-1, 1].map((s): Part => ({
      joint: [2, 0, 0.48, s * 1.1],
      bits: [
        [s * 0.26, 0.47, 0.1, 0.46, 0.03, 0.42, 0xf9a03c],
        [s * 0.46, 0.48, 0.16, 0.12, 0.03, 0.34, ink],
        [s * 0.2, 0.47, -0.2, 0.34, 0.03, 0.3, 0xffc531],
      ],
    })),
  ],
})
const tube = one(
  2.8,
  [
    ...Array.from({ length: 12 }, (_, i): Bit => {
      const a = (i / 12) * PI * 2
      return [
        sin(a) * 0.86,
        0,
        cos(a) * 0.86,
        0.5,
        0.42,
        0.46,
        i % 3 ? 0xff6d62 : white,
        0,
        -a,
      ]
    }),
    [0, 0.24, -0.1, 0.56, 0.3, 0.9, fair],
    [0, 0.26, 0.3, 0.6, 0.32, 0.4, navy],
    [-0.16, 0.36, 0.86, 0.2, 0.2, 0.8, fair],
    [0.16, 0.36, 0.86, 0.2, 0.2, 0.8, fair],
    [0, 0.4, -0.72, 0.42, 0.36, 0.42, fair],
    [0, 0.6, -0.78, 0.8, 0.08, 0.8, gold],
    [0, 0.66, -0.8, 0.44, 0.16, 0.44, gold],
    [-0.6, 0.4, 0, 0.6, 0.16, 0.18, fair],
    [0.72, 0.42, 0.2, 0.2, 0.34, 0.2, 0x5fd0c0],
  ],
  { near: 120, round: true },
)
const drone = one(
  5,
  [
    [0, 2.2, 0, 1.3, 0.5, 1.3, ink],
    [0, 1.8, 0, 0.9, 0.6, 0.9, 0x5ff2ec, 1],
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z): Bit[] => [
        [x * 1, 2.4, z * 1, 1.1, 0.16, 0.16, steel, 0, x * z * 0.785],
        [x * 1.4, 2.6, z * 1.4, 1.3, 0.05, 0.14, pale],
        [x * 1.4, 2.6, z * 1.4, 0.14, 0.05, 1.3, pale],
      ]),
    ),
  ],
  { near: 60 },
)
const rover = one(
  5.6,
  [
    ...[-1, 1].flatMap((x) =>
      [-1.4, 0, 1.4].flatMap((z): Bit[] => [
        [x * 1.2, 0, z, 0.5, 0.9, 0.62, ink],
        [x * 1.2, 0.14, z, 0.5, 0.62, 0.9, ink],
        [x * 1.24, 0.3, z, 0.5, 0.3, 0.3, steel],
        [x * 1, 0.6, z / 2, 0.12, 0.16, 1.7, steel],
      ]),
    ),
    [0, 0.9, 0, 1.7, 0.8, 2.6, white],
    [0, 0.9, 0, 1.74, 0.2, 2.64, pale],
    [0, 1.7, -0.3, 1.9, 0.1, 1.9, 0x3a4a9a],
    ...[-0.6, 0, 0.6].map((x): Bit => [x, 1.72, -0.3, 0.05, 0.1, 1.9, pale]),
    [0.5, 1.7, 1, 0.16, 1.7, 0.16, pale],
    [0.5, 3.3, 1.06, 0.8, 0.5, 0.44, white],
    [0.34, 3.42, 1.3, 0.2, 0.2, 0.06, ink],
    [0.68, 3.42, 1.3, 0.2, 0.2, 0.06, ink],
    [0, 1.1, 1.8, 0.16, 0.16, 1.2, steel],
    [0, 0.8, 2.4, 0.4, 0.5, 0.3, steel],
    [-0.6, 1.8, -1.2, 0.06, 2, 0.06, steel],
    ...drum(-0.6, 3.7, -1.2, 0.46, 0.1, gold),
    [0.87, 1.2, 0, 0.03, 0.3, 0.5, red],
    [-0.87, 1.2, 0, 0.03, 0.3, 0.5, red],
  ],
  { near: 190 },
)
const flag = one(7, [
  ...drum(0, 0, 0, 0.5, 0.24, steel),
  [0, 0, 0, 0.12, 6.4, 0.12, pale],
  [0, 6.4, 0, 0.24, 0.24, 0.24, gold],
  ...Array.from({ length: 6 }, (_, i): Bit => [
    sin(i * 1.1) * 0.12,
    4.3,
    0.36 + i * 0.5,
    0.08,
    1.9,
    0.51,
    red,
  ]),
  ...[-1, 1].flatMap((s): Bit[] => [
    ...[0, 4].map((i): Bit => [
      s * 0.14,
      4.8,
      0.9 + i * 0.3,
      0.12,
      0.9,
      0.28,
      white,
    ]),
    ...[1, 3].map((i): Bit => [
      s * 0.14,
      4.7,
      0.9 + i * 0.3,
      0.12,
      0.3,
      0.32,
      white,
    ]),
    [s * 0.14, 4.8, 1.5, 0.12, 0.6, 0.28, white],
  ]),
])
const hay = one(4, [
  ...[0, 1, 2, 3].map((i): Bit => [
    (i % 2) * 1.5 - 0.75,
    floor(i / 2) * 0.01,
    floor(i / 2) * 1.2 - 0.6,
    1.46,
    0.96,
    1.1,
    i % 2 ? 0xe0b04a : 0xd8a23c,
  ]),
  [0, 0.96, 0, 1.6, 0.9, 1.1, 0xe8bc5a, 0, 0.3],
  ...[-0.4, 0.4].map((x): Bit => [
    x,
    0.95,
    0,
    0.08,
    0.94,
    1.14,
    0x8a5a3e,
    0,
    0.3,
  ]),
  ...[-1.1, -0.4, 0.4, 1.1].flatMap((x): Bit[] => [
    [x, 0, -0.6, 0.08, 0.99, 1.13, 0x8a5a3e],
    [x, 0.01, 0.6, 0.08, 0.99, 1.13, 0x8a5a3e],
  ]),
  ...pumpkin.parts[0].bits.map((b): Bit => {
    const c = [...b] as Bit
    c[0] = b[0] * 0.5 + 1.3
    c[1] = b[1] * 0.5
    c[2] = b[2] * 0.5 + 1.5
    for (const i of [3, 4, 5]) c[i] = (b[i] as number) * 0.5
    return c
  }),
])
const cane = one(4, [
  ...Array.from({ length: 9 }, (_, i): Bit => [
    0,
    i * 0.32,
    0,
    0.36,
    0.33,
    0.36,
    i % 2 ? white : 0xe0384a,
  ]),
  ...[0, 1, 2, 3, 4, 5].map((i): Bit => {
    const a = (i / 5) * PI
    return [
      0,
      2.84 + sin(a) * 0.62,
      0.6 - cos(a) * 0.6,
      0.36,
      0.36,
      0.36,
      i % 2 ? 0xe0384a : white,
    ]
  }),
  [0, 1.9, 0, 0.56, 0.34, 0.56, leaf],
  [0, 1.96, 0.36, 0.7, 0.3, 0.14, leaf],
])
const gumdrop = (c: number) =>
  one(
    4.6,
    [
      ...drum(0, 0, 0, 1.2, 0.6, c),
      ...drum(0, 0.6, 0, 1.1, 0.6, c),
      ...drum(0, 1.2, 0, 0.9, 0.5, c),
      ...drum(0, 1.7, 0, 0.6, 0.36, c),
      ...Array.from({ length: 22 }, (_, i): Bit => {
        const a = i * 2.4,
          q = (i % 7) / 7,
          r = 1.2 * sqrt(1 - q * q * 0.7)
        return [
          sin(a) * r,
          0.1 + q * 1.8,
          cos(a) * r,
          0.12,
          0.12,
          0.12,
          white,
          0.3,
        ]
      }),
    ],
    { round: true },
  )
const sunflower = one(
  4,
  [
    ...(
      [
        [0, 3, 0],
        [-0.7, 2.3, 0.2],
        [0.7, 2, -0.1],
      ] as const
    ).flatMap(([x, y, z]): Bit[] => [
      [x, 0, z, 0.1, y, 0.1, 0x4d8a4e],
      [x + 0.24, y * 0.4, z, 0.5, 0.08, 0.28, 0x5fae72],
      [x - 0.24, y * 0.6, z, 0.5, 0.08, 0.28, 0x5fae72],
      ...Array.from({ length: 8 }, (_, i): Bit => {
        const a = (i / 8) * PI * 2
        return [
          x + sin(a) * 0.38,
          y + cos(a) * 0.38 - 0.12,
          z + 0.1,
          0.27,
          0.27,
          0.08,
          i % 2 ? gold : 0xffd85a,
        ]
      }),
      [x, y - 0.24, z + 0.12, 0.48, 0.48, 0.14, 0x6e4636],
    ]),
  ],
  { near: 90 },
)
const parasol = one(
  4.6,
  [
    [0, 0, 0, 0.12, 4, 0.12, pale],
    ...[0, 1, 2, 3].flatMap((i): Bit[] => {
      const r = 2.3 * (1 - i / 4.4)
      return Array.from({ length: 8 }, (_, j): Bit => {
        const a = ((j + 0.5) / 8) * PI * 2
        return [
          sin(a) * r * 0.62,
          3.2 + i * 0.24 + (j % 2) * 0.03,
          cos(a) * r * 0.62,
          r * 0.82,
          0.25,
          r * 0.74,
          j % 2 ? white : 0xe0384a,
          0,
          -a,
        ]
      })
    }),
    [0, 4.2, 0, 0.24, 0.24, 0.24, gold],
    // Two towels, somebody on one of them, and a cooler.
    [-1.1, 0, 0.6, 1, 0.06, 2.4, 0x35aac8],
    [-1.1, 0.01, 0.6, 0.3, 0.07, 2.4, white],
    [1.1, 0, 0.6, 1, 0.06, 2.4, gold],
    [1.1, 0.06, 0.3, 0.5, 0.26, 0.8, fair],
    [1.1, 0.07, 0.8, 0.54, 0.28, 0.36, 0xe0384a],
    [0.96, 0.06, 1.3, 0.18, 0.2, 0.8, fair],
    [1.24, 0.06, 1.3, 0.18, 0.2, 0.8, fair],
    [1.1, 0.06, -0.4, 0.4, 0.34, 0.4, fair],
    [1.1, 0.2, -0.34, 0.42, 0.12, 0.2, ink],
    [-0.4, 0, -0.9, 0.8, 0.56, 0.5, red],
    [-0.4, 0.56, -0.9, 0.84, 0.1, 0.54, white],
  ],
  { near: 130 },
)
const tractor = one(
  6,
  [
    ...[-1, 1].flatMap((s): Bit[] => [
      [s * 1.05, 0.03, -1, 0.6, 2.24, 0.9, ink],
      [s * 1.05, 0.7, -1, 0.6, 0.9, 2.24, ink],
      [s * 1.05, 0.32, -1, 0.6, 1.66, 1.66, ink],
      [s * 1.1, 0.68, -1, 0.6, 0.94, 0.94, gold],
      [s * 0.8, 0, 1.6, 0.36, 1.2, 0.5, ink],
      [s * 0.8, 0.34, 1.6, 0.36, 0.5, 1.2, ink],
      [s * 0.8, 0.16, 1.6, 0.36, 0.86, 0.86, ink],
      [s * 0.84, 0.36, 1.6, 0.36, 0.46, 0.46, gold],
      [s * 0.9, 2.2, -1, 0.7, 0.16, 1.6, leaf],
    ]),
    [0, 0.8, 0.9, 1, 1, 2.6, leaf],
    [0, 1.8, 0.9, 0.9, 0.16, 2.5, 0x5fae72],
    [0, 0.9, 2.22, 0.8, 0.8, 0.06, ink],
    [-0.32, 1.5, 2.24, 0.22, 0.22, 0.06, 0xfff0be, 0.9],
    [0.32, 1.5, 2.24, 0.22, 0.22, 0.06, 0xfff0be, 0.9],
    [0.3, 1.9, 1.4, 0.14, 1.3, 0.14, ink],
    [0, 0.8, -0.8, 1.2, 1, 1.6, leaf],
    [0, 1.8, -1, 0.9, 0.2, 0.7, ink],
    ...[-1, 1].flatMap((x) =>
      [-1.6, 0].map((z): Bit => [x * 0.76, 1.7, z, 0.1, 2.5, 0.1, ink]),
    ),
    [0, 4.2, -0.8, 2, 0.18, 2.1, leaf],
    ...crew(0, 2, -0.9, 0xb84a41, 1.1),
    [0, 3.26, -0.9, 0.9, 0.08, 0.9, 0xe8c87a],
    [0, 3.34, -0.9, 0.5, 0.2, 0.5, 0xe8c87a],
    [0, 2.3, -0.1, 0.5, 0.5, 0.08, ink],
    [0, 0.8, -2.8, 2.6, 0.16, 2, wood],
    [0, 0.96, -2.8, 2.2, 0.9, 1.7, 0xe0b04a],
  ],
  { near: 190 },
)
const chest = one(3.4, [
  [0, 0, 0, 2.2, 1, 1.4, wood],
  [0, 0.98, -0.46, 2.24, 0.8, 0.5, 0xa36a44],
  [0, 1.7, -0.6, 2.2, 0.3, 0.3, 0xa36a44],
  [0, 0.9, 0.1, 1.9, 0.2, 1.1, gold, 0.6],
  ...[0, 1, 2, 3, 4].map((i): Bit => [
    -0.7 + i * 0.35,
    1.06,
    (i % 2) * 0.3,
    0.26,
    0.2,
    0.26,
    [gold, 0xff5a8a, 0x5ff2ec, gold, 0x8aff9a][i],
    0.7,
  ]),
  ...[-0.8, 0.8].flatMap((x): Bit[] => [
    [x, 0, 0, 0.2, 1.02, 1.44, gold],
    [x, 0.98, -0.46, 0.2, 0.84, 0.54, gold],
  ]),
  [0, 0.6, 0.72, 0.34, 0.4, 0.08, gold],
])
const campfire = one(
  4,
  [
    ...Array.from({ length: 9 }, (_, i): Bit => {
      const a = (i / 9) * PI * 2
      return [
        sin(a) * 1.1,
        0,
        cos(a) * 1.1,
        0.5,
        0.34,
        0.42,
        i % 2 ? steel : 0x6e6884,
        0,
        -a,
      ]
    }),
    [0, 0.1, 0, 1.7, 0.26, 0.28, 0x6e4636, 0, 0.5],
    [0, 0.16, 0, 1.7, 0.26, 0.28, 0x4e3030, 0, -0.6],
    [0, 0.22, 0, 1.6, 0.26, 0.28, 0x6e4636, 0, 1.6],
    ...drum(0, 0.3, 0, 0.56, 0.6, 0xe0384a, 0.95),
    ...drum(0.06, 0.7, 0, 0.42, 0.7, 0xf9772f, 0.95),
    ...drum(-0.04, 0.4, 0.06, 0.34, 0.9, 0xffc531, 1),
    [0.1, 1.3, 0, 0.36, 0.7, 0.36, 0xf9772f, 0.95],
    [-0.14, 1.6, 0.06, 0.2, 0.6, 0.2, 0xffc531, 1],
    [0.24, 2.3, 0.1, 0.1, 0.1, 0.1, 0xffb36a, 1],
    [-0.3, 2.6, -0.1, 0.1, 0.1, 0.1, 0xf9772f, 1],
    // Something to sit on.
    [0, 0, 2.2, 2.2, 0.5, 0.5, 0x6e4636],
    [2.2, 0, 0, 0.5, 0.5, 2, 0x5e3a30],
  ],
  { round: true, near: 130 },
)
const telescope = one(3.4, [
  ...[0, 2.1, 4.2].flatMap((a) =>
    [0, 1, 2, 3].map((i): Bit => [
      sin(a) * (0.7 - i * 0.16),
      i * 0.4,
      cos(a) * (0.7 - i * 0.16),
      0.1,
      0.44,
      0.1,
      steel,
    ]),
  ),
  ...[0, 1, 2, 3, 4, 5, 6].map((i): Bit => [
    0,
    1.3 + i * 0.2,
    -0.5 + i * 0.22,
    0.36,
    0.36,
    0.32,
    i > 5 ? 0x5a62a8 : white,
  ]),
  [0, 1.24, -0.66, 0.2, 0.2, 0.24, ink],
  [0.22, 1.8, 0, 0.1, 0.12, 0.6, ink],
])
const camp = one(
  5,
  [
    ...Array.from({ length: 10 }, (_, i): Bit => [
      0,
      i * 0.3,
      0,
      3.6 * (1 - i / 10.4),
      0.31,
      4,
      i % 3 ? 0xf9772f : 0xe8651f,
    ]),
    ...Array.from({ length: 7 }, (_, i): Bit => [
      0,
      i * 0.3,
      2.01,
      1.3 * (1 - i / 7.6),
      0.31,
      0.04,
      0xffe5aa,
      0.8,
    ]),
    [0, 0, 2.03, 0.06, 2, 0.04, 0xb84a41],
    [0, 3, 0, 0.12, 0.12, 4.4, 0xb84a41],
    ...[-1, 1].flatMap((x) =>
      [-2.3, 2.3].map((z): Bit => [x * 1.9, 0, z, 0.1, 0.3, 0.1, steel]),
    ),
    [1.3, 0, 2.8, 0.5, 0.36, 0.7, leaf],
    [-1.2, 0, 2.9, 0.3, 0.5, 0.3, 0xffd98a, 1],
    [-1.2, 0.5, 2.9, 0.36, 0.1, 0.36, ink],
  ],
  { near: 170 },
)
const crane: Form = one(
  4.2,
  [
    [-0.1, 0, 0, 0.07, 1.5, 0.07, 0x302242],
    [0.12, 0, 0.1, 0.07, 1.5, 0.07, 0x302242],
    [0, 1.4, -0.05, 0.6, 0.6, 1.3, 0xa49db2],
    [0, 1.3, -0.8, 0.5, 0.6, 0.5, steel],
    [-0.32, 1.5, -0.1, 0.08, 0.4, 1.1, steel],
    [0.32, 1.5, -0.1, 0.08, 0.4, 1.1, steel],
    [0, 1.8, 0.62, 0.2, 0.7, 0.22, 0xa49db2],
    [0, 2.4, 0.74, 0.18, 0.6, 0.2, 0xb8b2c4],
    [0, 2.94, 0.84, 0.26, 0.28, 0.4, 0xb8b2c4],
    [0, 3.12, 0.88, 0.27, 0.13, 0.34, 0xe0384a],
    [0, 2.98, 1.24, 0.1, 0.1, 0.5, 0x4a4668],
  ],
  { near: 120 },
)
const scarecrow = one(3.6, [
  [0, 0, 0, 0.14, 2.3, 0.14, 0x6e4636],
  [0, 1.86, 0, 2.3, 0.12, 0.12, 0x6e4636],
  [0, 1, 0, 0.9, 1.04, 0.5, 0xb84a41],
  ...[-0.3, 0, 0.3].map((x): Bit => [x, 1, 0, 0.08, 1.05, 0.52, 0x8c2f44]),
  [0, 1.4, 0, 0.92, 0.08, 0.52, 0x8c2f44],
  [-0.76, 1.7, 0, 0.8, 0.36, 0.4, 0xb84a41],
  [0.76, 1.7, 0, 0.8, 0.36, 0.4, 0xb84a41],
  [-1.24, 1.6, 0, 0.24, 0.46, 0.34, 0xffd97a],
  [1.24, 1.6, 0, 0.24, 0.46, 0.34, 0xffd97a],
  [-0.22, 0.5, 0, 0.36, 0.6, 0.4, 0x5a62a8],
  [0.22, 0.5, 0, 0.36, 0.6, 0.4, 0x5a62a8],
  [0, 0.4, 0, 0.8, 0.16, 0.42, 0xffd97a],
  [0, 2.06, 0, 0.7, 0.66, 0.66, 0xffdaab],
  [-0.17, 2.4, 0.34, 0.13, 0.13, 0.03, ink],
  [0.17, 2.4, 0.34, 0.13, 0.13, 0.03, ink],
  [0, 2.18, 0.34, 0.4, 0.05, 0.03, ink],
  [0, 2.28, 0.36, 0.1, 0.12, 0.08, 0xf07a3c],
  ...drum(0, 2.68, 0, 0.66, 0.1, 0x72455f),
  ...drum(0, 2.78, 0, 0.36, 0.44, 0x72455f),
  [0.9, 2.06, 0, 0.24, 0.24, 0.44, ink],
  [0.9, 2.2, 0.26, 0.18, 0.18, 0.18, ink],
  [0.9, 2.24, 0.4, 0.07, 0.07, 0.14, gold],
])

// The Terrace's sunburst chair: a fan of steel straps in a hoop.
const sunburst = (c: number, dark: number, lite: number): Form => {
  const ray = (a: number, r: number, w: number, tone: number): Bit => [
    sin(a) * r,
    1.12 + cos(a) * r,
    -0.42 - cos(a) * r * 0.18,
    w,
    w,
    0.07,
    tone,
  ]
  return one(
    2.6,
    [
      ...Array.from({ length: 7 }, (_, i): Bit[] => {
        const a = ((i - 3) / 3) * 1.5
        return [0.24, 0.36, 0.48, 0.6, 0.72].map((r) =>
          ray(a, r, 0.13, i % 2 ? c : lite),
        )
      }).flat(),
      ...Array.from({ length: 13 }, (_, i): Bit =>
        ray(((i - 6) / 6) * 1.7, 0.84, 0.2, c),
      ),
      ray(0, 0.08, 0.3, dark),
      [0, 0.8, 0.05, 1.2, 0.09, 1.02, c],
      ...[-0.4, -0.2, 0, 0.2, 0.4].map((x): Bit => [
        x,
        0.885,
        0.05,
        0.07,
        0.02,
        0.9,
        dark,
      ]),
      [0, 0.68, 0.54, 1.2, 0.14, 0.08, dark],
      ...[-0.54, 0.54].flatMap((x): Bit[] => [
        [x, 0, 0.46, 0.09, 0.8, 0.09, dark],
        [x, 0, -0.4, 0.09, 1.2, 0.09, dark],
        [x, 0.02, 0.03, 0.08, 0.08, 0.9, dark],
      ]),
    ],
    { near: 75 },
  )
}
const table = one(
  2.6,
  [
    ...drum(0, 0, 0, 0.46, 0.08, 0x2a2153),
    [0, 0, 0, 0.14, 1.3, 0.14, 0x2a2153],
    ...drum(0, 1.28, 0, 0.98, 0.1, cream),
    ...drum(0, 1.2, 0, 0.92, 0.08, 0xa3676e),
    // A pitcher, two cups and a basket of curds.
    [-0.3, 1.38, 0.1, 0.26, 0.4, 0.26, 0xffb84a, 0.2],
    [-0.3, 1.76, 0.1, 0.28, 0.08, 0.28, white],
    [-0.12, 1.46, 0.1, 0.12, 0.22, 0.06, pale],
    [0.3, 1.38, 0.34, 0.16, 0.24, 0.16, red],
    [0.42, 1.38, -0.1, 0.16, 0.24, 0.16, red],
    [0, 1.38, -0.46, 0.44, 0.12, 0.34, 0xe0384a],
    [0, 1.46, -0.46, 0.34, 0.12, 0.26, 0xffd97a],
  ],
  { near: 75, round: true },
)

// ------------------------------------------------- which picture gets which
const forms: Form[] = []
const formOf = new Int16Array(260).fill(-1)
const add = (kind: number, frames: number, f: Form) => {
  formOf.fill(forms.push(f) - 1, kind, kind + frames)
}
add(8, 1, sunburst(0xffc531, 0xb0705a, 0xffdc7a))
add(9, 1, sunburst(0xf9772f, 0xb84a41, 0xff9a5c))
add(10, 1, sunburst(0x3f8a5e, 0x1d3a40, 0x5fae72))
add(11, 1, table)
add(K.walk, 4, walkers.pack)
add(K.walk + 4, 4, walkers.long)
add(K.walk + 8, 4, walkers.beanie)
add(K.fan, 4, walkers.fan)
add(K.phone, 4, walkers.phone)
add(K.dress, 4, walkers.dress)
add(K.cheer, 2, { ...walkers.fan, mode: 2, near: 80 })
add(K.bike, 2, cyclist)
add(
  K.brolly,
  2,
  withMore(walkers.long, [
    [0.52, 1.3, 0.3, 0.06, 1.9, 0.06, pale],
    ...drum(0.3, 2.9, 0.2, 1.06, 0.2, 0xe0384a),
    ...drum(0.3, 3.1, 0.2, 0.72, 0.18, 0xff6d62),
    ...drum(0.3, 3.28, 0.2, 0.34, 0.12, 0xe0384a),
    [0.3, 3.4, 0.2, 0.08, 0.2, 0.08, pale],
  ]),
)
add(
  K.skate,
  2,
  skates(
    folk({
      coat: 0xe0384a,
      coat2: 0xb8283a,
      legs: 0x302242,
      skin: 0xe29e74,
      hair: 0x4a2c34,
      hat: beanie(0x22406a, white),
      extra: [
        [0, 1.68, 0, 0.62, 0.18, 0.56, gold],
        [-0.2, 1.2, -0.28, 0.2, 0.6, 0.08, gold],
      ],
    }),
  ),
)
add(
  K.hockey,
  1,
  skates(
    withMore(
      folk({
        coat: 0xe9e2f4,
        coat2: red,
        legs: ink,
        skin: fair,
        hair: 0x4a2c34,
        hat: [
          [0, 2.2, -0.02, 0.8, 0.4, 0.8, 0xe0384a],
          [0, 2.1, 0.38, 0.6, 0.12, 0.06, steel],
        ],
        extra: [
          [0, 1.1, 0, 0.82, 0.16, 0.48, 0xe0384a],
          ...W_(1.4, 0.24, red, 0.8),
        ],
      }),
      [
        [0.5, 0.5, 0.62, 0.08, 1, 0.08, plank],
        [0.42, 0.1, 0.86, 0.08, 0.6, 0.08, plank],
        [0.3, 0, 1.02, 0.36, 0.14, 0.1, ink],
      ],
    ),
  ),
)
add(K.red, 1, player(true, 1, 0.3))
add(K.red + 1, 2, player(true, 0))
add(K.red + 3, 1, player(true, 2))
add(K.white, 1, player(false, 1, 0.3))
add(K.white + 1, 2, player(false, 0))
add(K.white + 3, 1, player(false, 2))
add(K.band, 2, bandsman)
add(K.referee, 1, official(false))
add(K.referee + 4, 1, official(true))
add(K.sitting, 1, seated(false))
add(K.sitting + 1, 1, seated(true))
add(K.sitting + 2, 1, seated(false))
add(K.sail, 1, sailboat(0xe0384a, 0xffc531, red))
add(K.sail + 1, 1, sailboat(0x35aac8, 0xf07a3c, navy))
add(K.kayak, 1, kayak)
add(K.sup, 1, board)
add(K.eight, 1, eight)
add(K.iceboat, 1, iceboat)
add(K.fisher, 1, fisher)
add(K.snowman, 1, snowman)
add(K.shanty, 1, shanty)
add(K.flamingo, 1, flamingo)
add(K.pumpkin, 1, pumpkin)
add(K.fir, 2, spruce)
add(K.tentRed, 1, tent(0xe0384a, white))
add(K.tentBlue, 1, tent(0x5a62a8, 0xffdaab))
add(K.cart, 1, cart)
add(K.lantern, 1, lamppost)
add(K.balloon, 1, balloon([0xe0384a, 0xfee9bd, 0xffc531]))
add(K.balloon + 1, 1, balloon([0x5a62a8, 0x7fc0a8, 0xffb284]))
add(K.blimp, 1, blimp)
add(K.kite, 1, kite)
add(K.gull, 2, bird(0xfee9bd, 0x8f88a0, 0xe87a45, 4.6))
add(
  K.ball,
  1,
  one(
    3.4,
    [
      [0, 1.3, 0, 0.5, 0.5, 0.56, 0xa3563a],
      [0, 1.38, 0.42, 0.32, 0.34, 0.34, 0xa3563a],
      [0, 1.38, -0.42, 0.32, 0.34, 0.34, 0xa3563a],
      [0, 1.8, 0, 0.08, 0.03, 0.4, white],
      [0, 1.36, 0.36, 0.42, 0.42, 0.06, white],
      [0, 1.36, -0.36, 0.42, 0.42, 0.06, white],
    ],
    { near: 220 },
  ),
)
add(K.dog, 1, dog)
add(K.badger, 2, badger)
add(K.squirrel, 2, squirrel)
add(K.goose, 2, goose)
add(K.robot, 2, robot)
add(K.turkey, 2, turkey)
add(K.rabbit, 2, rabbit)
// Only in one scene each.
add(
  W.astronaut,
  4,
  folk({
    coat: white,
    coat2: pale,
    legs: pale,
    skin: 0xe0384a,
    hair: white,
    shoe: steel,
    hat: [
      [0, 1.8, 0, 0.96, 0.92, 0.92, white],
      [0, 1.96, 0.4, 0.7, 0.56, 0.16, 0xf9a03c, 0.3],
      [0.14, 2.3, 0.47, 0.3, 0.12, 0.04, 0xffe5aa, 0.6],
    ],
    extra: [
      [0, 0.9, -0.46, 0.74, 1.06, 0.44, 0xb0a6c4],
      [0, 1.2, 0.24, 0.44, 0.3, 0.06, 0x5a62a8],
      [-0.1, 1.28, 0.28, 0.1, 0.1, 0.03, gold, 0.8],
      [0.1, 1.28, 0.28, 0.1, 0.1, 0.03, red, 0.8],
      [0, 1.04, 0, 0.86, 0.08, 0.52, red],
    ],
  }),
)
add(
  W.diver,
  4,
  folk({
    coat: 0x22406a,
    coat2: 0x1f2a4a,
    legs: 0x1f2a4a,
    skin: fair,
    hair: 0x22406a,
    shoe: gold,
    hat: [
      [0, 2.4, -0.02, 0.76, 0.2, 0.72, 0x22406a],
      [0, 2.02, 0.36, 0.62, 0.3, 0.12, 0x5ff2ec, 0.3],
      [0.46, 1.9, 0.1, 0.08, 0.9, 0.08, gold],
    ],
    extra: [
      [0, 0.96, -0.42, 0.42, 0.94, 0.4, gold],
      [0, 1.9, -0.42, 0.2, 0.16, 0.2, steel],
      [0, 1, 0, 0.84, 0.12, 0.5, ink],
    ],
  }),
)
add(
  W.ginger,
  4,
  folk({
    coat: 0xc4763c,
    coat2: 0xc4763c,
    legs: 0xb4682f,
    skin: 0xc4763c,
    hair: 0xc4763c,
    shoe: 0xa35a2c,
    extra: [
      [0, 1.36, 0.24, 0.14, 0.14, 0.05, 0xe0384a],
      [0, 1.06, 0.24, 0.14, 0.14, 0.05, 0x5fae72],
      [0, 1.72, 0, 0.7, 0.14, 0.56, 0xe0384a],
      [-0.52, 1.1, 0, 0.27, 0.08, 0.33, white],
      [0.52, 1.1, 0, 0.27, 0.08, 0.33, white],
      [0, 0.92, 0, 0.84, 0.07, 0.5, white],
      [0, 2.06, 0.36, 0.34, 0.06, 0.03, white],
      [-0.16, 2.2, 0.36, 0.13, 0.13, 0.03, white],
      [0.16, 2.2, 0.36, 0.13, 0.13, 0.03, white],
    ],
  }),
)
add(
  W.gazer,
  4,
  folk(
    {
      long: true,
      extra: [
        [0, 2.1, 0.37, 0.66, 0.2, 0.05, white],
        [-0.16, 2.13, 0.4, 0.22, 0.13, 0.03, ink],
        [0.16, 2.13, 0.4, 0.22, 0.13, 0.03, ink],
      ],
    },
    1,
  ),
)
add(W.mastodon, 2, mastodon)
add(W.cat, 2, cat)
add(W.deer, 2, { tall: 4.4, near: 170, parts: deerBits(0, 0, false, false) })
add(W.bison, 2, bison)
add(W.holstein, 2, cow(white, 0x231a37, 0xcfc6dc))
add(W.jersey, 2, cow(0xd89a62, 0xa86a40, 0xb07a4e))
add(W.rover, 1, rover)
add(W.tent, 1, camp)
add(W.fire, 2, campfire)
add(W.telescope, 1, telescope)
add(W.crane, 2, crane)
add(W.scarecrow, 1, scarecrow)
add(W.hay, 1, hay)
add(W.cane, 1, cane)
add(W.gumdrop, 1, gumdrop(0xe85a8a))
add(W.sunflower, 1, sunflower)
add(W.parasol, 1, parasol)
add(W.tractor, 1, tractor)
add(W.chest, 1, chest)
add(W.flag, 1, flag)
add(W.minnow, 2, fish(0xffc531, 0xf07a3c, 2.2))
add(W.perch, 2, fish(0x5fae72, 0xffc531, 2.4, 1.2))
add(W.jelly, 2, jelly)
add(W.whale, 2, whale)
add(W.turtle, 2, turtle)
add(W.lantern, 1, lantern)
add(W.candle, 1, candle)
add(W.ghost, 2, ghost)
add(W.witch, 2, witch)
add(W.sleigh, 1, sleigh)
add(W.drone, 1, drone)
add(W.ship, 1, ship)
add(W.packet, 1, packet)
add(W.butterfly, 2, flutter(0.9))
add(W.banner, 1, towplane)
add(W.flyer, 2, bird(0x9a8478, ink, ink, 6, 0.7, 0.5))
add(W.tube, 1, tube)
add(W.musky, 2, fish(0x6a8a5a, 0x3f5a3a, 3, 2.6))
// Traffic: five kinds of car, then the bus.
export const traffic = [sedan, wagon, hatch, pickup, van, sedan, wagon].map(
  (f) => forms.push(f) - 1,
)
export const bus = forms.push(metro) - 1
export { forms, formOf }
