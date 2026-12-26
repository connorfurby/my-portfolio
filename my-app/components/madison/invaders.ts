import type { Bit, Limb } from "./engine"
import { extras, type Extra, type Habit } from "./menagerie"
import { strays, type Stray } from "./strays"
import type { Art } from "./bossing"
import { giants, type Giant } from "./giants"
import { empty, zamboni } from "./models"

// Who is coming, and what for: robots, critters and saucers. They want the landmark, and they are made of the
// same pixels as everything else.
export type Base =
  | "blip"
  | "skitter"
  | "lobber"
  | "fuse"
  | "boxer"
  | "saucer"
  | "gopher"
  | "chewer"
  | "spotter"
  | "ram"
  | "medic"
  | "warden"
  | "gumdrop"
  | "gnat"
  | "moth"
  | "frost"
  | "chief"
  | "mother"
  | "plow"
export type Foe = Base | Extra | Stray | Giant
export type FoeSpec = {
  // Whose manners it has, when it isn't one of the first ones, and what it does
  // that they don't.
  like?: Base
  habit?: Habit
  name: string
  hp: number
  speed: number
  // What it does to the shield or to somebody in a second, or a blow.
  hurt: number
  wide: number
  tall: number
  size: number
  scrap: number
  // Which wave it first turns up in, and how often after that.
  from: number
  odds: number
  // How far it can throw, and how high it flies.
  far?: number
  high?: number
  ink: number
  limbs: Limb[]
  // What it is for, and what to watch for, in a few words each.
  role: string
  tell: string
  // How much of a wave's budget one of them uses up.
  cost: number
  // Only after dark, or only in the snow.
  only?: "night" | "snow"
  // A soft spot: how high, how far in front (or behind), how wide, and how much
  // more it hurts there.
  weak?: { y: number; ahead: number; r: number; by: number }
  // How much gets through from the front.
  plate?: number
  boss?: boolean
  // What a boss does, in order, from bossing.ts. The later ones wait until it’s cross.
  arts?: Art[]
  // Whoever it calls, whether it slows people down, and whether it leaves out what
  // the one it takes after would do.
  crew?: Foe[]
  cold?: boolean
  calm?: boolean
}
const ink = 0x1a1433,
  white = 0xffffff,
  gold = 0xffd04a,
  steel = 0x8f88a0,
  shade = (n: number, k: number) => {
    const f = (s: number) => Math.min(255, Math.round(((n >> s) & 255) * k))
    return (f(16) << 16) | (f(8) << 8) | f(0)
  }
// Body, head, two arms, two legs, all swinging from where they join.
const walker = (
  c: number,
  eye: number,
  o: { fat?: number; horn?: boolean; cross?: boolean; dish?: boolean } = {},
) => {
  const f = o.fat ?? 1,
    d = shade(c, 0.72),
    l = shade(c, 1.25)
  return [
    {
      at: [0, 1, 0],
      bits: [
        [0, 0.72, 0, 1.1 * f, 0.9, 0.72 * f, c],
        [0, 0.6, 0, 0.8 * f, 0.16, 0.6 * f, d],
        [0, 0.86, 0.37 * f, 0.62 * f, 0.5, 0.03, l],
        [0, 1.56, 0, 1.3 * f, 0.14, 0.8 * f, d],
        // The battery, for the ones that keep it out of sight.
        ...(o.horn
          ? ([
              [0, 0.86, -0.46 * f, 0.6, 0.6, 0.24, ink],
              [0, 0.96, -0.6 * f, 0.4, 0.4, 0.08, 0xffe07a, 1],
              [0, 0.98, 0.4 * f, 0.34, 0.34, 0.05, 0xffb03c, 1],
            ] as Bit[])
          : []),
        ...(o.cross
          ? ([
              [0, 0.92, 0.4, 0.42, 0.14, 0.04, 0x2fae62, 1],
              [0, 0.78, 0.4, 0.14, 0.42, 0.04, 0x2fae62, 1],
              [0, 0.7, -0.5, 0.7, 0.9, 0.34, 0x2fae62],
            ] as Bit[])
          : []),
      ],
    },
    {
      at: [0, 1.7, 0],
      bits: [
        [0, 1.68, 0, 1.34 * f, 0.74, 0.9 * f, c],
        [0, 2.4, 0, 0.96 * f, 0.16, 0.7 * f, c],
        [-0.3 * f, 1.92, 0.46 * f, 0.28, 0.3, 0.03, eye, 1],
        [0.3 * f, 1.92, 0.46 * f, 0.28, 0.3, 0.03, eye, 1],
        [-0.26 * f, 1.94, 0.475 * f, 0.12, 0.16, 0.03, ink],
        [0.34 * f, 1.94, 0.475 * f, 0.12, 0.16, 0.03, ink],
        [0, 1.74, 0.46 * f, 0.5, 0.08, 0.03, ink],
        ...(o.dish
          ? ([
              [0, 2.5, 0, 0.12, 0.3, 0.12, white],
              [0, 2.8, 0, 0.9, 0.1, 0.9, white],
              [0, 2.9, 0, 0.5, 0.3, 0.5, 0x9fe8f0, 1],
            ] as Bit[])
          : []),
        ...(o.horn
          ? ([
              [-0.5 * f, 2.44, 0, 0.16, 0.42, 0.16, white],
              [0.5 * f, 2.44, 0, 0.16, 0.42, 0.16, white],
            ] as Bit[])
          : ([
              [-0.34, 2.5, 0, 0.1, 0.34, 0.1, d],
              [0.34, 2.5, 0, 0.1, 0.34, 0.1, d],
              [-0.42, 2.8, 0, 0.2, 0.18, 0.18, eye, 1],
              [0.42, 2.8, 0, 0.2, 0.18, 0.18, eye, 1],
            ] as Bit[])),
      ],
    },
    ...[-1, 1].map((s): Limb => ({
      at: [s * 0.66 * f, 1.5, 0],
      bits: [
        [s * 0.7 * f, 0.8, 0, 0.26 * f, 0.76, 0.28 * f, d],
        [s * 0.7 * f, 0.58, 0.04, 0.36 * f, 0.28, 0.4 * f, c],
      ],
    })),
    ...[-1, 1].map((s): Limb => ({
      at: [s * 0.3 * f, 0.76, 0],
      bits: [
        [s * 0.3 * f, 0.1, 0, 0.28 * f, 0.66, 0.3 * f, d],
        [s * 0.32 * f, 0, 0.08, 0.38 * f, 0.18, 0.5 * f, c],
      ],
    })),
  ] as Limb[]
}
const saucer = (c: number, eye: number): Limb[] => [
  {
    at: [0, 0.4, 0],
    bits: [
      [0, 0.3, 0, 3, 0.3, 1.9, c],
      [0, 0.3, 0, 1.9, 0.3, 3, c],
      [0, 0.3, 0, 2.5, 0.32, 2.5, c],
      [0, 0.12, 0, 1.7, 0.2, 1.7, shade(c, 0.6)],
      [0, 0.02, 0, 0.8, 0.12, 0.8, eye, 1],
      [0, 0.6, 0, 1.5, 0.14, 1.5, shade(c, 1.25)],
      [0, 0.72, 0, 1.1, 0.5, 1.1, 0x9fe8f0, 0.35],
      [0, 1.2, 0, 0.7, 0.14, 0.7, 0x9fe8f0, 0.35],
      ...Array.from({ length: 8 }, (_, i): Bit => {
        const a = (i / 8) * Math.PI * 2
        return [
          Math.cos(a) * 1.36,
          0.36,
          Math.sin(a) * 1.36,
          0.2,
          0.16,
          0.2,
          i % 2 ? eye : 0xffe07a,
          1,
        ]
      }),
    ],
  },
]
// Four short legs' worth of digger, or of something that eats fences.
const critter = (c: number, eye: number, digs: boolean): Limb[] => {
  const d = shade(c, 0.7),
    l = shade(c, 1.3)
  return [
    {
      at: [0, 0.8, 0],
      bits: [
        [0, 0.4, -0.1, 1.1, 0.95, 1.3, c],
        [0, 0.36, 0.1, 0.8, 0.5, 1.2, l],
        ...((digs
          ? [[0, 0.5, -0.86, 0.24, 0.24, 0.4, d]]
          : [
              [0, 0.3, -1.2, 0.9, 0.16, 1, 0x3a2c30],
              [0, 0.47, -1.2, 0.6, 0.04, 0.8, d],
              [0, 1.34, -0.2, 0.5, 0.2, 0.6, steel],
            ]) as Bit[]),
      ],
    },
    {
      at: [0, 1.2, 0.4],
      bits: [
        [0, 1.16, 0.56, 0.96, 0.8, 0.8, c],
        [0, 1.24, 1, 0.5, 0.36, 0.26, l],
        [0, 1.02, 1.08, 0.3, 0.3, 0.1, white],
        [0, 1.5, 1.12, 0.2, 0.14, 0.1, ink],
        [-0.28, 1.62, 0.97, 0.2, 0.22, 0.04, eye, 1],
        [0.28, 1.62, 0.97, 0.2, 0.22, 0.04, eye, 1],
        [-0.36, 1.94, 0.5, 0.24, 0.22, 0.14, d],
        [0.36, 1.94, 0.5, 0.24, 0.22, 0.14, d],
        ...((digs
          ? [
              [0, 1.92, 0.6, 0.8, 0.2, 0.7, gold],
              [0, 2.08, 0.9, 0.24, 0.2, 0.14, 0xfff0be, 1],
            ]
          : []) as Bit[]),
      ],
    },
    ...[-1, 1].map((s): Limb => ({
      at: [s * 0.6, 0.9, 0.4],
      bits: [
        [s * 0.64, 0.36, 0.5, 0.26, 0.56, 0.3, d],
        [s * 0.64, 0.24, 0.66, 0.38, 0.16, 0.5, digs ? steel : d],
      ],
    })),
    ...[-1, 1].map((s): Limb => ({
      at: [s * 0.36, 0.5, -0.3],
      bits: [
        [s * 0.36, 0.06, -0.3, 0.34, 0.5, 0.4, d],
        [s * 0.36, 0, -0.16, 0.38, 0.14, 0.6, d],
      ],
    })),
  ]
}
// A camera on three legs, more or less.
const tripod: Limb[] = [
  {
    at: [0, 1.6, 0],
    bits: [
      [0, 1.3, 0, 0.5, 1.2, 0.5, 0x4a4270],
      [0, 1.1, 0, 0.8, 0.3, 0.8, 0x3a3358],
    ],
  },
  {
    at: [0, 2.5, 0],
    bits: [
      [0, 2.4, 0, 0.9, 0.8, 1, 0x5a5288],
      [0, 2.5, 0.6, 0.6, 0.6, 0.4, ink],
      [0, 2.58, 0.8, 0.44, 0.44, 0.06, 0xff3a5a, 1],
      [0, 3.2, -0.2, 0.5, 0.2, 0.5, 0x3a3358],
      [0.36, 3.2, -0.3, 0.06, 0.6, 0.06, white],
    ],
  },
  {
    at: [0, 1.4, -0.3],
    bits: [[0, 0, -0.62, 0.16, 1.4, 0.16, steel, 0, 0, -0.3]],
  },
  { at: [0, 1.4, -0.3], bits: [] },
  {
    at: [-0.3, 1.4, 0.2],
    bits: [
      [-0.46, 0, 0.3, 0.18, 1.4, 0.18, steel],
      [-0.46, 0, 0.36, 0.3, 0.12, 0.4, ink],
    ],
  },
  {
    at: [0.3, 1.4, 0.2],
    bits: [
      [0.46, 0, 0.3, 0.18, 1.4, 0.18, steel],
      [0.46, 0, 0.36, 0.3, 0.12, 0.4, ink],
    ],
  },
]
const bull: Limb[] = [
  {
    at: [0, 1, 0],
    bits: [
      [0, 0.8, 0, 1.5, 1.2, 2, 0x8a84a8],
      [0, 1.1, 0.7, 1.7, 1.1, 0.9, 0xa8a2c4],
      [0, 1.9, 0, 1, 0.2, 1.6, 0x5a5288],
      [0, 0.96, -1.04, 0.8, 0.8, 0.12, ink],
      [0, 1.06, -1.12, 0.56, 0.56, 0.06, 0xffe07a, 1],
    ],
  },
  {
    at: [0, 1.4, 1],
    bits: [
      [0, 1, 1.4, 1.1, 0.9, 0.7, 0xcfd8ea],
      [0, 0.94, 1.8, 0.7, 0.5, 0.2, 0x5a5288],
      [-0.7, 1.6, 1.4, 0.5, 0.24, 0.3, white],
      [0.7, 1.6, 1.4, 0.5, 0.24, 0.3, white],
      [-0.88, 1.3, 1.6, 0.24, 0.5, 0.4, white],
      [0.88, 1.3, 1.6, 0.24, 0.5, 0.4, white],
      [-0.3, 1.5, 1.77, 0.24, 0.16, 0.04, 0xff5f78, 1],
      [0.3, 1.5, 1.77, 0.24, 0.16, 0.04, 0xff5f78, 1],
    ],
  },
  ...[
    [-0.5, 0.7],
    [0.5, 0.7],
    [-0.5, -0.7],
    [0.5, -0.7],
  ].map(([x, z]): Limb => ({
    at: [x, 0.9, z],
    bits: [
      [x, 0.1, z, 0.4, 0.8, 0.44, 0x6a6490],
      [x, 0, z + 0.04, 0.46, 0.18, 0.54, ink],
    ],
  })),
]
const drop: Limb[] = [
  {
    at: [0, 0.2, 0],
    bits: [
      [0, 0, 0, 1.9, 0.6, 1.9, 0x9a5ac8],
      [0, 0.5, 0, 1.7, 0.8, 1.7, 0xb070e0],
      [0, 1.3, 0, 1.3, 0.6, 1.3, 0xc48af0],
      [0, 1.9, 0, 0.7, 0.4, 0.7, 0xd8a8ff],
      [-0.34, 1.2, 0.76, 0.26, 0.34, 0.14, white],
      [0.34, 1.2, 0.76, 0.26, 0.34, 0.14, white],
      [-0.32, 1.22, 0.84, 0.14, 0.2, 0.06, ink],
      [0.36, 1.22, 0.84, 0.14, 0.2, 0.06, ink],
      [0, 0.86, 0.86, 0.6, 0.1, 0.06, ink],
    ],
  },
]
// Something small with two wings. The arms are what flap.
const flapper = (c: number, eye: number, wing: number): Limb[] => [
  {
    at: [0, 0.5, 0],
    bits: [
      [0, 0.2, 0, 0.5, 0.5, 1.1, c],
      [0, 0.28, 0.6, 0.44, 0.44, 0.3, shade(c, 1.3)],
      [-0.14, 0.44, 0.76, 0.14, 0.16, 0.04, eye, 1],
      [0.14, 0.44, 0.76, 0.14, 0.16, 0.04, eye, 1],
      [0, 0.24, -0.6, 0.3, 0.3, 0.3, eye, 0.9],
    ],
  },
  { at: [0, 0, 0], bits: [] },
  ...[-1, 1].map((s): Limb => ({
    at: [s * 0.2, 0.6, 0],
    bits: [
      [s * 0.7, 0.58, 0.1, 1, 0.06, 0.8, wing, 0.3],
      [s * 0.6, 0.56, -0.5, 0.7, 0.06, 0.5, wing, 0.2],
    ],
  })),
]
const machine: Limb[] = [
  {
    at: [0, 0.5, 0],
    bits: [
      ...empty(zamboni),
      [-0.5, 1.5, 2.35, 0.4, 0.3, 0.1, 0xff5f78, 1],
      [0.5, 1.5, 2.35, 0.4, 0.3, 0.1, 0xff5f78, 1],
      [0, 0.7, -2.3, 1.2, 1, 0.16, ink],
      [0, 0.84, -2.4, 0.8, 0.7, 0.08, 0xffe07a, 1],
    ],
  },
]
const first: Record<Base, FoeSpec> = {
  blip: {
    name: "Blip",
    hp: 60,
    speed: 3,
    hurt: 7,
    wide: 0.75,
    tall: 2.7,
    size: 1,
    scrap: 9,
    from: 1,
    odds: 10,
    ink: 0x7ee05a,
    limbs: walker(0x5fc04a, 0xfff6a0),
    role: "Walks up and leans on the shield",
    tell: "Raises an arm before it hits",
    cost: 1,
  },
  skitter: {
    name: "Skitter",
    hp: 34,
    speed: 5.8,
    hurt: 6,
    wide: 0.7,
    tall: 1.6,
    size: 0.66,
    scrap: 8,
    from: 2,
    odds: 6,
    ink: 0xff8ac8,
    limbs: walker(0xe0609a, 0xffffff),
    role: "Quick, and usually after you",
    tell: "Low and pink, comes in a zigzag",
    cost: 0.8,
  },
  lobber: {
    name: "Lobber",
    hp: 78,
    speed: 2.6,
    hurt: 15,
    wide: 0.8,
    tall: 2.7,
    size: 1,
    scrap: 14,
    from: 3,
    odds: 4,
    far: 26,
    ink: 0x8ab0ff,
    limbs: walker(0x4a6ad8, 0xff9a4a),
    role: "Throws from a distance",
    tell: "Stops and winds up before each throw",
    cost: 1.5,
  },
  fuse: {
    name: "Fuse",
    hp: 46,
    speed: 4.7,
    hurt: 75,
    wide: 0.8,
    tall: 2,
    size: 0.8,
    scrap: 13,
    from: 4,
    odds: 3.5,
    ink: 0xff7a3c,
    limbs: walker(0xe0562a, 0xffe07a, { fat: 1.35 }),
    role: "Goes off beside whatever is in its way",
    tell: "Hisses and blinks. Stop it early and it takes others along",
    cost: 1.4,
  },
  boxer: {
    name: "Boxer",
    hp: 360,
    speed: 2.1,
    hurt: 22,
    wide: 1.5,
    tall: 4.3,
    size: 1.6,
    scrap: 40,
    from: 5,
    odds: 1.8,
    ink: 0xb88aff,
    limbs: walker(0x7a4ac8, 0xff5f78, { fat: 1.2, horn: true }),
    role: "Armored in front",
    tell: "The battery on its back is bare",
    cost: 4.5,
    plate: 0.45,
    weak: { y: 1.25, ahead: -0.62, r: 0.62, by: 2.4 },
  },
  saucer: {
    name: "Saucer",
    hp: 95,
    speed: 6,
    hurt: 9,
    wide: 1.5,
    tall: 1.4,
    size: 1,
    scrap: 18,
    from: 4,
    odds: 3,
    far: 30,
    high: 9,
    ink: 0xcfd8ea,
    limbs: saucer(0x8a84a8, 0xff5f9a),
    role: "Circles overhead and shoots",
    tell: "The light underneath is its weak spot",
    cost: 2,
    weak: { y: 0.1, ahead: 0, r: 0.6, by: 1.8 },
  },
  gopher: {
    name: "Gopher",
    hp: 82,
    speed: 4.4,
    hurt: 10,
    wide: 0.75,
    tall: 2.2,
    size: 0.85,
    scrap: 13,
    from: 5,
    odds: 3,
    ink: 0xc98a4a,
    limbs: critter(0xb8803a, 0xffe07a, true),
    role: "Tunnels under walls and comes up close",
    tell: "Follow the dirt it kicks up",
    cost: 1.6,
  },
  chewer: {
    name: "Chewer",
    hp: 105,
    speed: 3.8,
    hurt: 26,
    wide: 0.8,
    tall: 2.2,
    size: 0.95,
    scrap: 14,
    from: 6,
    odds: 2.4,
    ink: 0x8a6a5a,
    limbs: critter(0x7a4a3a, 0x7eff9a, false),
    role: "Goes for turrets and walls first",
    tell: "Big flat tail and a green eye",
    cost: 1.6,
  },
  spotter: {
    name: "Spotter",
    hp: 88,
    speed: 2.7,
    hurt: 26,
    wide: 0.75,
    tall: 3.4,
    size: 1,
    scrap: 18,
    from: 6,
    odds: 2,
    far: 40,
    ink: 0xff5f78,
    limbs: tripod,
    role: "One heavy shot from far away",
    tell: "A red line settles on you first. Dash, or break the lens",
    cost: 2.4,
    weak: { y: 2.8, ahead: 0.7, r: 0.5, by: 2.6 },
  },
  ram: {
    name: "Ram",
    hp: 330,
    speed: 2.8,
    hurt: 34,
    wide: 1.25,
    tall: 2.9,
    size: 1.35,
    scrap: 36,
    from: 8,
    odds: 1.4,
    ink: 0xcfd8ea,
    limbs: bull,
    role: "Lowers its head and charges in a line",
    tell: "Stamps first. Once it misses, its back glows and stays open",
    cost: 4.2,
    plate: 0.4,
    weak: { y: 1.35, ahead: -1.05, r: 0.62, by: 2.4 },
  },
  medic: {
    name: "Medic",
    hp: 92,
    speed: 3,
    hurt: 5,
    wide: 0.75,
    tall: 2.7,
    size: 1,
    scrap: 20,
    from: 7,
    odds: 1.5,
    ink: 0x7eff9a,
    limbs: walker(0xe8e4ee, 0x7eff9a, { cross: true }),
    role: "Patches up the others",
    tell: "A green beam runs to whoever it is helping. Stop it first",
    cost: 2.4,
  },
  warden: {
    name: "Warden",
    hp: 150,
    speed: 2.3,
    hurt: 12,
    wide: 0.95,
    tall: 3.1,
    size: 1.12,
    scrap: 28,
    from: 9,
    odds: 1.3,
    ink: 0x7ab8ff,
    limbs: walker(0x2f62a8, 0x9fe8f0, { fat: 1.15, dish: true }),
    role: "Carries a bubble that covers its friends",
    tell: "Get inside the blue ring, or hit the dish on its head",
    cost: 3.4,
    weak: { y: 3, ahead: 0, r: 0.5, by: 2.2 },
  },
  gumdrop: {
    name: "Gumdrop",
    hp: 130,
    speed: 2.5,
    hurt: 11,
    wide: 1,
    tall: 2.5,
    size: 1,
    scrap: 12,
    from: 7,
    odds: 2.2,
    ink: 0xd59aff,
    limbs: drop,
    role: "Splits into three when it pops",
    tell: "Round, purple and wobbly",
    cost: 2.4,
  },
  gnat: {
    name: "Gnat",
    hp: 16,
    speed: 7.4,
    hurt: 3.5,
    wide: 0.45,
    tall: 0.8,
    size: 0.6,
    scrap: 3,
    from: 5,
    odds: 5,
    high: 2.2,
    far: 0,
    ink: 0xffe07a,
    limbs: flapper(0x4a4270, 0xffe07a, 0x9fe8f0),
    role: "Comes in clouds and pesters you",
    tell: "Anything that covers a wide area clears them",
    cost: 0.45,
  },
  moth: {
    name: "Lamp moth",
    hp: 70,
    speed: 5,
    hurt: 9,
    wide: 0.9,
    tall: 1.2,
    size: 1.3,
    scrap: 14,
    from: 2,
    odds: 5,
    high: 4,
    far: 0,
    ink: 0xfff0be,
    limbs: flapper(0xb8a890, 0xff9a4a, 0xe8dcc0),
    role: "Drains the brightest thing around",
    tell: "Only out at night. Turrets draw it in",
    cost: 1.5,
    only: "night",
  },
  frost: {
    name: "Frostling",
    hp: 100,
    speed: 2.6,
    hurt: 11,
    wide: 0.85,
    tall: 2.8,
    size: 1,
    scrap: 15,
    from: 2,
    odds: 5,
    far: 24,
    ink: 0xffffff,
    limbs: walker(0xdff2fc, 0x4a90e2, { fat: 1.2 }),
    role: "Its snowballs slow you down",
    tell: "Only out in the snow, and cold doesn’t bother it",
    cost: 1.7,
    only: "snow",
  },
  plow: {
    name: "The Runaway Zamboni",
    hp: 2900,
    speed: 4.2,
    hurt: 38,
    wide: 2.6,
    tall: 4.6,
    size: 1.7,
    scrap: 280,
    from: 99,
    odds: 0,
    ink: 0x9fe8f0,
    limbs: machine,
    role: "Boss. Charges, and leaves ice behind it",
    tell: "Its engine cover pops open after every charge",
    cost: 0,
    boss: true,
    plate: 0.6,
    weak: { y: 1.2, ahead: -2.3, r: 0.8, by: 2.3 },
  },
  chief: {
    name: "The Chief",
    hp: 2100,
    speed: 1.9,
    hurt: 40,
    wide: 2.7,
    tall: 8.2,
    size: 3,
    scrap: 220,
    from: 99,
    odds: 0,
    ink: 0xffd04a,
    limbs: walker(0xc5203a, 0xffe07a, { fat: 1.15, horn: true }),
    role: "Boss. Leaps, slams, and calls for help",
    tell: "A ring shows where it will land. Its chest opens when it winds up",
    cost: 0,
    boss: true,
    weak: { y: 1.2, ahead: 0.45, r: 0.5, by: 2 },
  },
  mother: {
    name: "Mother Saucer",
    hp: 2700,
    speed: 3.4,
    hurt: 13,
    wide: 5,
    tall: 4.6,
    size: 3.4,
    scrap: 260,
    from: 99,
    odds: 0,
    far: 48,
    high: 15,
    ink: 0xffd04a,
    limbs: saucer(0x5a4a94, 0x7eff9a),
    role: "Boss. Drops others off, then turns the beam on",
    tell: "Keep out of the green ring. Shoot the light underneath",
    cost: 0,
    boss: true,
    weak: { y: 0.1, ahead: 0, r: 0.7, by: 1.7 },
  },
}
export const foes: Record<Foe, FoeSpec> = {
  ...first,
  ...extras,
  ...strays,
  ...giants,
}
export const ship: Bit[] = [
  [0, 0, 0, 58, 5, 34, 0x3a3358],
  [0, 0, 0, 34, 5, 58, 0x3a3358],
  [0, -0.2, 0, 48, 5.4, 48, 0x3a3358],
  [0, -3.4, 0, 28, 3.4, 28, 0x2a2440],
  [0, -4.6, 0, 11, 1.3, 11, 0x7eff9a, 1],
  [0, 5, 0, 30, 3.4, 30, 0x4a4270],
  [0, 8.4, 0, 18, 6, 18, 0x6fb0c8, 0.4],
  [0, 14, 0, 10, 2.4, 10, 0x6fb0c8, 0.4],
  ...Array.from({ length: 16 }, (_, i): Bit => {
    const a = (i / 16) * Math.PI * 2
    return [
      Math.cos(a) * 26,
      1.6,
      Math.sin(a) * 26,
      2.4,
      1.8,
      2.4,
      i % 2 ? 0x7eff9a : 0xffe07a,
      1,
    ]
  }),
]
// ------------------------------------------------------------- where it happens
export type Site = {
  id: string
  name: string
  line: string
  at: [number, number]
  // Something to look at from above while choosing.
  see: [number, number]
}
export const sites: Site[] = [
  {
    id: "capitol",
    name: "The Capitol",
    line: "They’ve come for the dome. Wide lawn, long sightlines.",
    at: [-99, 24],
    see: [0, 0],
  },
  {
    id: "library",
    name: "Library Mall",
    line: "Open on every side. Mind the fountain.",
    at: [-1236, -68],
    see: [-1212, -62],
  },
  {
    id: "bascom",
    name: "Bascom Hill",
    line: "The high ground, with Abe right behind you.",
    at: [-1560, -80],
    see: [-1600, -70],
  },
  {
    id: "sigep",
    name: "237 Langdon",
    line: "Sigma Phi Epsilon. Nobody touches the porch.",
    at: [-788, -136],
    see: [-773, -119],
  },
  {
    id: "terrace",
    name: "The Terrace",
    line: "The lake at your back and the chairs to save.",
    at: [-1274, -216],
    see: [-1290, -260],
  },
  {
    id: "kohl",
    name: "Kohl Center",
    line: "Tip-off’s at seven. Clear the plaza by then.",
    at: [-1254, 564],
    see: [-1180, 620],
  },
  {
    id: "randall",
    name: "Camp Randall",
    line: "Fifty-yard line. Nowhere to hide, for anybody.",
    at: [-2322, 505],
    see: [-2322, 505],
  },
  {
    id: "union",
    name: "Union South",
    line: "The plaza out back. Walls on two sides, and the lanes below.",
    at: [-1962, 366],
    see: [-1936, 344],
  },
  {
    id: "market",
    name: "East Campus Mall",
    line: "Long and straight. You’ll see them coming, and they’ll see you.",
    at: [-1208, 112],
    see: [-1208, 60],
  },
  {
    id: "mall",
    name: "Linden Drive",
    line: "The lawn in front of Nancy Nicholas Hall. Nothing to hide behind.",
    at: [-1950, -72],
    see: [-1955, -112],
  },
  {
    id: "engineers",
    name: "Engineering Mall",
    line: "Between the labs and the building site. Mind the cranes.",
    at: [-2158, 204],
    see: [-2206, 192],
  },
  {
    id: "hill",
    name: "Observatory Hill",
    line: "The best view in town, which is why they came here.",
    at: [-1978, -182],
    see: [-2026, -166],
  },
]
