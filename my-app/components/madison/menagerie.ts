import type { Bit, Limb } from "./engine"
import type { Base, FoeSpec } from "./invaders"

// Everybody else who came. Each of these behaves like one of the first lot, in
// invaders.ts, with a body of its own and a habit of its own on top.
export type Extra =
  | "pincher"
  | "toadstool"
  | "prickle"
  | "boxhead"
  | "wiggler"
  | "strider"
  | "jelly"
  | "telly"
  | "gullbot"
  | "snail"
  | "boo"
  | "roller"
  | "lantern"
  | "walleye"
  | "cheesy"
  | "cone"
  | "mirror"
  | "kettle"
  | "ember"
  | "puddle"
  | "clocker"
  | "twins"
  | "cadet"
  | "brainy"
  | "stacker"
  | "mosquito"
  | "wasp"
  | "drone"
  | "pie"
  | "bishop"
  | "mole"
  | "termite"
  | "sprinter"
  | "tank"
  | "nurse"
  | "umbrella"
  | "goldie"
  | "icicle"
  | "yeti"
  | "bat"
  | "professor"
  | "hodag"
  | "bozho"
  | "bigcheese"
  | "panda"
  | "router"
  | "airdrop"
  | "hype"
  | "meter"
  | "scooter"
  | "recycler"
  | "cooler"
  | "goose"
  | "vending"
  | "bus80"
// What one does besides what it is like.
export type Habit =
  // Goes off when it goes.
  | "pop"
  // Skips forward when nobody expects it.
  | "blink"
  // Gets better if it's left alone.
  | "mend"
  // Leaves something slippery behind.
  | "slick"
  // Gets bigger the longer it's about.
  | "grow"
  // Comes apart into others.
  | "split"
  // Hard to see until it's close.
  | "faint"
  // Hits back at anybody who hits it up close.
  | "thorns"
  // Sets off quicker when it's hurt.
  | "panic"
  // Helps itself to your scrap.
  | "steal"
  // Brings more of them along.
  | "carry"
  // Gets everybody near it going.
  | "cheer"
  // Shuts off whatever you have built.
  | "jam"
const ink = 0x1a1433,
  white = 0xffffff,
  gold = 0xffd04a,
  steel = 0x8f88a0,
  shade = (n: number, k: number) => {
    const f = (s: number) => Math.min(255, Math.round(((n >> s) & 255) * k))
    return (f(16) << 16) | (f(8) << 8) | f(0)
  }
const two = (make: (s: number) => Limb): Limb[] => [-1, 1].map(make)
const eyes = (y: number, z: number, gap: number, c: number, s = 0.24): Bit[] =>
  [-1, 1].flatMap((k): Bit[] => [
    [k * gap, y, z, s, s * 1.1, 0.05, c, 1],
    [k * gap + 0.03, y + 0.04, z + 0.02, s * 0.45, s * 0.6, 0.05, ink],
  ])
const none: Limb = { at: [0, 0, 0], bits: [] }
const legs = (c: number, x = 0.3, tall = 0.7, w = 0.26): Limb[] =>
  two((s) => ({
    at: [s * x, tall, 0],
    bits: [
      [s * x, 0.1, 0, w, tall, w, shade(c, 0.7)],
      [s * x, 0, 0.08, w + 0.1, 0.16, w + 0.22, shade(c, 0.5)],
    ],
  }))
const arms = (c: number, x: number, y: number, long = 0.7, w = 0.24): Limb[] =>
  two((s) => ({
    at: [s * x, y, 0],
    bits: [
      [s * (x + 0.04), y - long, 0, w, long, w, shade(c, 0.78)],
      [s * (x + 0.04), y - long - 0.14, 0.03, w + 0.1, 0.24, w + 0.12, c],
    ],
  }))
const crab = (c: number, eye: number): Limb[] => [
  {
    at: [0, 0.6, 0],
    bits: [
      [0, 0.42, 0, 1.7, 0.5, 1.1, c],
      [0, 0.86, 0, 1.3, 0.2, 0.8, shade(c, 1.2)],
      [0, 0.34, 0, 1.4, 0.12, 0.9, shade(c, 0.7)],
      ...[-1, 1].flatMap((s): Bit[] =>
        [-0.36, 0.02, 0.38].map((z) => [
          s * 0.98,
          0.08,
          z,
          0.36,
          0.4,
          0.14,
          shade(c, 0.75),
        ]),
      ),
    ],
  },
  {
    at: [0, 1, 0.3],
    bits: [
      [-0.26, 1, 0.4, 0.09, 0.34, 0.09, shade(c, 0.8)],
      [0.26, 1, 0.4, 0.09, 0.34, 0.09, shade(c, 0.8)],
      [-0.26, 1.32, 0.42, 0.22, 0.22, 0.2, white],
      [0.26, 1.32, 0.42, 0.22, 0.22, 0.2, white],
      [-0.26, 1.36, 0.53, 0.12, 0.13, 0.03, eye, 1],
      [0.26, 1.36, 0.53, 0.12, 0.13, 0.03, eye, 1],
    ],
  },
  ...two((s) => ({
    at: [s * 0.86, 0.8, 0.3],
    bits: [
      [s * 1.06, 0.6, 0.6, 0.26, 0.26, 0.6, shade(c, 0.85)],
      [s * 1.08, 0.56, 1.06, 0.5, 0.5, 0.42, c],
      [s * 1.2, 0.72, 1.4, 0.16, 0.3, 0.34, shade(c, 1.2)],
      [s * 0.96, 0.62, 1.4, 0.14, 0.18, 0.34, shade(c, 1.2)],
    ],
  })),
]
const shroom = (cap: number, spot: number): Limb[] => [
  {
    at: [0, 0.7, 0],
    bits: [
      [0, 0.4, 0, 0.8, 1, 0.74, 0xf0e4d0],
      [0, 0.4, 0, 0.9, 0.24, 0.84, 0xd8c8b0],
    ],
  },
  {
    at: [0, 1.4, 0],
    bits: [
      [0, 1.36, 0, 1.9, 0.4, 1.8, cap],
      [0, 1.74, 0, 1.5, 0.34, 1.4, cap],
      [0, 2.06, 0, 0.9, 0.2, 0.84, shade(cap, 1.15)],
      [-0.5, 1.7, 0.7, 0.34, 0.3, 0.14, spot, 0.3],
      [0.4, 2, 0.3, 0.36, 0.14, 0.36, spot, 0.3],
      [0.7, 1.6, -0.1, 0.3, 0.3, 0.4, spot, 0.3],
      [-0.4, 2.02, -0.3, 0.32, 0.14, 0.3, spot, 0.3],
      ...eyes(1, 0.38, 0.18, 0xfff6a0, 0.18),
    ],
  },
  ...arms(0xe0d0b8, 0.46, 1.1, 0.4, 0.18),
  ...legs(0xd8c8b0, 0.24, 0.42, 0.26),
]
const cactus = (c: number): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.4, 0, 0.94, 1.9, 0.86, c],
      [0, 2.28, 0, 0.6, 0.2, 0.56, shade(c, 1.15)],
      ...[0.7, 1.2, 1.7].flatMap((y): Bit[] => [
        [-0.3, y, 0.45, 0.05, 0.05, 0.18, 0xfff0c0],
        [0.3, y + 0.2, 0.45, 0.05, 0.05, 0.18, 0xfff0c0],
        [0.52, y, 0.1, 0.18, 0.05, 0.05, 0xfff0c0],
        [-0.52, y + 0.2, -0.1, 0.18, 0.05, 0.05, 0xfff0c0],
      ]),
    ],
  },
  {
    at: [0, 2.2, 0],
    bits: [
      [0, 2.46, 0, 0.44, 0.22, 0.44, 0xf58cb0],
      [0, 2.62, 0, 0.2, 0.12, 0.2, gold],
      ...eyes(1.72, 0.44, 0.2, 0xfff6a0, 0.2),
      [0, 1.5, 0.44, 0.34, 0.07, 0.04, ink],
    ],
  },
  ...two((s) => ({
    at: [s * 0.5, 1.3, 0],
    bits: [
      [s * 0.66, 1.1, 0, 0.4, 0.3, 0.32, c],
      [s * 0.82, 1.2, 0, 0.3, 0.7, 0.32, shade(c, 1.1)],
    ],
  })),
  ...legs(c, 0.24, 0.44, 0.3),
]
const box = (c: number, tape: number, face: number): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.5, 0, 1.1, 0.9, 0.9, c],
      [0, 0.5, 0, 0.2, 0.91, 0.92, tape],
    ],
  },
  {
    at: [0, 1.5, 0],
    bits: [
      [0, 1.46, 0, 1.4, 1.1, 1.2, shade(c, 1.12)],
      [0, 2.54, 0, 0.26, 0.04, 1.22, tape],
      [-0.5, 2.56, 0, 0.5, 0.05, 1.2, shade(c, 0.9), 0, 0, 0.2],
      [0.5, 2.56, 0, 0.5, 0.05, 1.2, shade(c, 0.9), 0, 0, -0.2],
      ...eyes(1.98, 0.61, 0.3, face, 0.26),
      [0, 1.72, 0.61, 0.46, 0.08, 0.03, ink],
    ],
  },
  ...arms(c, 0.68, 1.3),
  ...legs(c, 0.28, 0.6),
]
const worm = (c: number, eye: number): Limb[] => [
  {
    at: [0, 0.3, 0],
    bits: [0, 1, 2, 3].map((i): Bit => [
      0,
      0,
      -0.5 - i * 0.62,
      0.9 - i * 0.13,
      0.66 - i * 0.08,
      0.7,
      i % 2 ? c : shade(c, 1.22),
    ]),
  },
  {
    at: [0, 0.4, 0],
    bits: [
      [0, 0, 0.1, 1, 1, 0.8, c],
      [0, 0.8, 0.24, 0.94, 0.8, 0.76, shade(c, 1.12)],
      ...eyes(1.16, 0.63, 0.24, eye, 0.24),
      [0, 0.9, 0.63, 0.5, 0.14, 0.05, ink],
      [-0.3, 1.6, 0.2, 0.08, 0.34, 0.08, shade(c, 0.7)],
      [0.3, 1.6, 0.2, 0.08, 0.34, 0.08, shade(c, 0.7)],
    ],
  },
]
const stilts = (c: number, eye: number): Limb[] => [
  {
    at: [0, 3, 0],
    bits: [
      [0, 2.9, 0, 0.9, 0.7, 0.8, c],
      [0, 2.8, 0, 0.6, 0.12, 0.5, shade(c, 0.6)],
    ],
  },
  {
    at: [0, 3.6, 0],
    bits: [
      [0, 3.56, 0.1, 0.7, 0.6, 0.8, shade(c, 1.2)],
      [0, 3.72, 0.52, 0.5, 0.28, 0.05, ink],
      [0, 3.78, 0.55, 0.36, 0.15, 0.04, eye, 1],
    ],
  },
  ...arms(c, 0.5, 3.3, 1.2, 0.16),
  ...two((s) => ({
    at: [s * 0.28, 2.8, 0],
    bits: [
      [s * 0.3, 1.5, 0, 0.18, 1.4, 0.18, shade(c, 0.8)],
      [s * 0.3, 1.4, 0, 0.28, 0.2, 0.28, shade(c, 1.2)],
      [s * 0.3, 0.1, 0, 0.16, 1.4, 0.16, shade(c, 0.7)],
      [s * 0.3, 0, 0.1, 0.36, 0.14, 0.5, shade(c, 0.5)],
    ],
  })),
]
const medusa = (c: number, eye: number): Limb[] => [
  {
    at: [0, 0.6, 0],
    bits: [
      [0, 0.7, 0, 1.7, 0.5, 1.7, c, 0.35],
      [0, 1.1, 0, 1.3, 0.4, 1.3, shade(c, 1.2), 0.4],
      [0, 1.44, 0, 0.8, 0.2, 0.8, white, 0.4],
      [0, 0.56, 0, 1.4, 0.16, 1.4, shade(c, 0.7), 0.3],
      ...eyes(0.84, 0.86, 0.3, eye, 0.24),
      ...[-0.5, -0.17, 0.17, 0.5].flatMap((x, i): Bit[] => [
        [
          x,
          -0.3 - (i % 2) * 0.3,
          0.2,
          0.12,
          0.9 + (i % 2) * 0.3,
          0.12,
          shade(c, 1.3),
          0.5,
        ],
        [x, -0.2, -0.36, 0.12, 0.8, 0.12, shade(c, 0.9), 0.4],
      ]),
    ],
  },
]
const tv = (c: number, screen: number): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.6, 0, 0.6, 0.8, 0.4, shade(c, 0.7)],
      [0, 0.8, 0.22, 0.3, 0.3, 0.04, gold, 0.6],
    ],
  },
  {
    at: [0, 1.4, 0],
    bits: [
      [0, 1.4, 0, 1.6, 1.24, 0.8, c],
      [0, 1.54, 0.41, 1.24, 0.92, 0.04, ink],
      [0, 1.58, 0.44, 1.14, 0.82, 0.02, screen, 0.85],
      [-0.26, 1.96, 0.46, 0.2, 0.26, 0.02, ink],
      [0.26, 1.96, 0.46, 0.2, 0.26, 0.02, ink],
      [0, 1.7, 0.46, 0.6, 0.1, 0.02, ink],
      [-0.3, 2.64, 0, 0.07, 0.66, 0.07, steel, 0, 0, 0.4],
      [0.3, 2.64, 0, 0.07, 0.66, 0.07, steel, 0, 0, -0.4],
    ],
  },
  ...arms(c, 0.46, 1.3, 0.6, 0.18),
  ...legs(c, 0.2, 0.66, 0.2),
]
const gull = (c: number, beak: number): Limb[] => [
  {
    at: [0, 0.7, 0],
    bits: [
      [0, 0.5, -0.1, 0.9, 0.8, 1.3, c],
      [0, 0.66, -0.9, 0.6, 0.3, 0.6, shade(c, 0.7)],
    ],
  },
  {
    at: [0, 1.3, 0.4],
    bits: [
      [0, 1.1, 0.5, 0.5, 0.7, 0.5, c],
      [0, 1.7, 0.56, 0.64, 0.56, 0.6, shade(c, 1.05)],
      [0, 1.8, 0.98, 0.26, 0.18, 0.44, beak],
      ...eyes(1.96, 0.87, 0.2, 0xff5f78, 0.14),
    ],
  },
  ...two((s) => ({
    at: [s * 0.46, 1.1, 0],
    bits: [
      [s * 0.54, 0.6, -0.14, 0.14, 0.6, 1, shade(c, 0.8)],
      [s * 0.56, 0.6, -0.7, 0.12, 0.3, 0.5, ink],
    ],
  })),
  ...two((s) => ({
    at: [s * 0.22, 0.54, 0],
    bits: [
      [s * 0.22, 0.06, 0, 0.1, 0.5, 0.1, beak],
      [s * 0.22, 0, 0.1, 0.34, 0.08, 0.4, beak],
    ],
  })),
]
const snail = (c: number, shell: number): Limb[] => [
  {
    at: [0, 0.4, 0],
    bits: [
      [0, 0, 0, 0.8, 0.4, 2.2, c],
      [0, 0.36, -0.3, 0.7, 1.5, 1.5, shell],
      [0, 0.6, -0.3, 0.8, 1, 1, shade(shell, 1.2)],
      [0, 0.84, -0.3, 0.9, 0.5, 0.5, shade(shell, 0.7)],
    ],
  },
  {
    at: [0, 0.6, 1],
    bits: [
      [0, 0.2, 1.04, 0.7, 0.9, 0.54, shade(c, 1.1)],
      [-0.2, 1.1, 1.1, 0.09, 0.5, 0.09, c],
      [0.2, 1.1, 1.1, 0.09, 0.5, 0.09, c],
      ...eyes(1.58, 1.2, 0.2, 0xfff6a0, 0.2),
    ],
  },
]
const sheet = (c: number, eye: number): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.44, 0, 1.2, 1.5, 0.9, c, 0.3],
      [0, 1.9, 0, 0.9, 0.4, 0.74, c, 0.3],
      ...[-0.45, -0.15, 0.15, 0.45].map((x, i): Bit => [
        x,
        0.14 + (i % 2) * 0.14,
        0,
        0.26,
        0.4,
        0.8,
        shade(c, 0.9),
        0.25,
      ]),
      [-0.24, 1.5, 0.46, 0.24, 0.36, 0.04, ink],
      [0.24, 1.5, 0.46, 0.24, 0.36, 0.04, ink],
      [-0.24, 1.6, 0.48, 0.1, 0.12, 0.03, eye, 1],
      [0.24, 1.6, 0.48, 0.1, 0.12, 0.03, eye, 1],
      [0, 1.12, 0.46, 0.24, 0.24, 0.04, ink],
    ],
  },
  none,
  ...arms(c, 0.6, 1.5, 0.4, 0.24),
]
const wheel = (c: number, hub: number): Limb[] => [
  {
    at: [0, 1.3, 0],
    bits: [
      [0, 0.1, 0, 0.7, 2.4, 1.3, c],
      [0, 0.4, 0, 0.72, 1.8, 2, c],
      [0, 0.8, 0, 0.74, 1, 2.4, c],
      [0, 0.9, 0, 0.8, 0.8, 0.8, hub, 0.6],
      ...[0, 1, 2, 3, 4, 5].map((i): Bit => [
        0,
        1.2 + Math.cos(i * 1.047) * 1.1,
        Math.sin(i * 1.047) * 1.1,
        0.82,
        0.24,
        0.24,
        steel,
      ]),
      [0, 0.94, -1.24, 0.5, 0.5, 0.1, 0xffe07a, 1],
    ],
  },
  { at: [0, 1.4, 1], bits: eyes(1.4, 1.22, 0.18, 0xff5f78, 0.2) },
  none,
  none,
  none,
  none,
]
const fishy = (c: number, belly: number): Limb[] => [
  {
    at: [0, 0.9, 0],
    bits: [
      [0, 0.66, 0.1, 0.7, 1.1, 1.8, c],
      [0, 0.6, 0.16, 0.6, 0.5, 1.7, belly],
      [0, 1.76, -0.1, 0.12, 0.5, 0.8, shade(c, 0.7)],
      [0, 0.8, -1.2, 0.14, 1, 0.5, shade(c, 0.7)],
    ],
  },
  {
    at: [0, 1.2, 1],
    bits: [
      [0, 0.8, 1.16, 0.62, 0.8, 0.4, shade(c, 1.1)],
      [-0.33, 1.34, 1.14, 0.06, 0.24, 0.24, 0xfff6c0, 1],
      [0.33, 1.34, 1.14, 0.06, 0.24, 0.24, 0xfff6c0, 1],
      [0, 0.94, 1.37, 0.46, 0.14, 0.06, ink],
      [-0.14, 1, 1.4, 0.07, 0.1, 0.04, white],
      [0.14, 1, 1.4, 0.07, 0.1, 0.04, white],
    ],
  },
  ...arms(c, 0.4, 1.1, 0.4, 0.14),
  ...legs(0x4a4270, 0.2, 0.7, 0.2),
]
const wedge = (c: number, hole: number, tall = 1): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.5, -0.2, 1.7, 0.6 * tall, 1.1, c],
      [0, 0.5 + 0.6 * tall, -0.32, 1.4, 0.5 * tall, 0.86, shade(c, 1.08)],
      [0, 0.5 + 1.1 * tall, -0.44, 1, 0.44 * tall, 0.6, shade(c, 1.15)],
      [-0.5, 0.7, 0.36, 0.3, 0.26, 0.04, hole],
      [0.56, 1.2, 0.12, 0.26, 0.24, 0.04, hole],
      [0.86, 0.8, -0.2, 0.04, 0.3, 0.34, hole],
      ...eyes(0.94, 0.37, 0.26, 0xff5f78, 0.22),
      [0.1, 0.66, 0.36, 0.4, 0.1, 0.04, ink],
    ],
  },
  none,
  ...arms(c, 0.86, 1, 0.5, 0.18),
  ...legs(shade(c, 0.8), 0.34, 0.52, 0.24),
]
const pylon = (): Limb[] => [
  {
    at: [0, 0.6, 0],
    bits: [
      [0, 0.4, 0, 1.5, 0.16, 1.5, 0xd8541a],
      [0, 0.56, 0, 1.1, 0.4, 1.1, 0xff7a2a],
      [0, 0.96, 0, 0.86, 0.34, 0.86, white, 0.2],
      [0, 1.3, 0, 0.66, 0.4, 0.66, 0xff7a2a],
      [0, 1.7, 0, 0.46, 0.34, 0.46, white, 0.2],
      [0, 2.04, 0, 0.28, 0.4, 0.28, 0xff7a2a],
      ...eyes(1.42, 0.34, 0.16, 0xfff6a0, 0.18),
    ],
  },
  none,
  none,
  none,
  ...legs(0x4a4270, 0.3, 0.42, 0.2),
]
const glassy = (c: number): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.4, 0, 1.3, 2.4, 0.16, gold],
      [0, 0.56, 0.05, 1.04, 2.1, 0.12, c, 0.55],
      [-0.2, 1.7, 0.13, 0.14, 0.8, 0.02, white, 0.9],
      [0.1, 1.4, 0.13, 0.08, 0.6, 0.02, white, 0.9],
      ...eyes(1.9, 0.14, 0.24, 0xff5f78, 0.2),
      [0, 1.1, -0.1, 0.7, 0.7, 0.1, 0x8a5238],
    ],
  },
  none,
  ...arms(gold, 0.7, 1.7, 0.6, 0.12),
  ...legs(gold, 0.3, 0.44, 0.16),
]
const pot = (c: number): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.44, 0, 1.4, 1, 1.4, c],
      [0, 1.4, 0, 1.16, 0.24, 1.16, shade(c, 1.2)],
      [0, 1.64, 0, 0.26, 0.24, 0.26, ink],
      [0.92, 0.9, 0, 0.6, 0.2, 0.2, shade(c, 0.8)],
      [1.2, 1.04, 0, 0.18, 0.4, 0.2, shade(c, 0.8)],
      [-0.86, 0.7, 0, 0.18, 0.7, 0.2, shade(c, 0.6)],
      ...eyes(0.9, 0.71, 0.3, 0xff9a4a, 0.24),
      [0, 0.66, 0.71, 0.4, 0.1, 0.04, ink],
    ],
  },
  none,
  none,
  none,
  ...legs(c, 0.36, 0.46, 0.22),
]
const flame = (a: number, b: number): Limb[] => [
  {
    at: [0, 0.5, 0],
    bits: [
      [0, 0.1, 0, 1, 0.7, 0.9, a, 0.9],
      [0, 0.7, 0, 0.8, 0.6, 0.7, b, 1],
      [-0.2, 1.2, 0, 0.36, 0.5, 0.36, a, 1],
      [0.22, 1.2, 0, 0.3, 0.74, 0.3, b, 1],
      [0, 1.4, -0.1, 0.24, 0.8, 0.24, 0xfff4c0, 1],
      [-0.22, 0.7, 0.46, 0.18, 0.24, 0.04, ink],
      [0.22, 0.7, 0.46, 0.18, 0.24, 0.04, ink],
    ],
  },
  none,
  ...arms(a, 0.54, 0.8, 0.3, 0.16),
]
const blob = (c: number, eye: number): Limb[] => [
  {
    at: [0, 0.2, 0],
    bits: [
      [0, 0, 0, 2.2, 0.34, 1.9, c, 0.25],
      [0.1, 0.3, 0, 1.6, 0.4, 1.4, shade(c, 1.15), 0.25],
      [0, 0.66, 0, 1, 0.34, 0.9, shade(c, 1.3), 0.3],
      ...eyes(0.66, 0.62, 0.26, eye, 0.24),
      [0.7, 0.36, 0.5, 0.2, 0.2, 0.2, white, 0.6],
    ],
  },
]
const clockface = (): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.5, 0, 1.5, 1.5, 0.5, 0xd8963a],
      [0, 0.62, 0.26, 1.26, 1.26, 0.04, 0xfff6e0, 0.3],
      [0, 1.24, 0.3, 0.08, 0.5, 0.03, ink],
      [0.16, 1.22, 0.3, 0.4, 0.08, 0.03, ink],
      ...eyes(0.94, 0.29, 0.26, 0xc5203a, 0.18),
      [-0.5, 2, 0, 0.5, 0.36, 0.36, gold],
      [0.5, 2, 0, 0.5, 0.36, 0.36, gold],
      [0, 2.04, 0, 0.12, 0.5, 0.12, steel],
    ],
  },
  none,
  ...arms(0xd8963a, 0.8, 1.4, 0.5, 0.16),
  ...legs(0xd8963a, 0.36, 0.5, 0.2),
]
const pair = (): Limb[] => [
  {
    at: [0, 0.9, 0],
    bits: [
      [-0.42, 0.7, 0, 0.74, 0.9, 0.6, 0xe05a8a],
      [0.42, 0.7, 0, 0.74, 0.9, 0.6, 0x4a90e2],
    ],
  },
  {
    at: [0, 1.6, 0],
    bits: [
      [-0.46, 1.58, 0, 0.78, 0.7, 0.7, 0xf07aa4],
      [0.46, 1.58, 0, 0.78, 0.7, 0.7, 0x6aaaf0],
      [-0.62, 1.86, 0.36, 0.16, 0.2, 0.04, 0xfff6a0, 1],
      [-0.3, 1.86, 0.36, 0.16, 0.2, 0.04, 0xfff6a0, 1],
      [0.62, 1.86, 0.36, 0.16, 0.2, 0.04, 0xfff6a0, 1],
      [0.3, 1.86, 0.36, 0.16, 0.2, 0.04, 0xfff6a0, 1],
    ],
  },
  ...arms(0x8a6ab8, 0.88, 1.5, 0.6, 0.18),
  ...legs(0x4a4270, 0.42, 0.66, 0.24),
]
const cadetBody = (c: number, visor: number): Limb[] => [
  {
    at: [0, 0.9, 0],
    bits: [
      [0, 0.7, 0, 1, 0.94, 0.62, c],
      [0, 0.9, -0.46, 0.8, 0.8, 0.34, shade(c, 0.7)],
      [0, 1.1, 0.33, 0.44, 0.3, 0.04, 0xff5f78, 0.8],
      [-0.2, 0.86, 0.33, 0.14, 0.12, 0.04, gold, 1],
    ],
  },
  {
    at: [0, 1.7, 0],
    bits: [
      [0, 1.64, 0, 1.24, 1.1, 1.1, shade(c, 1.15)],
      [0, 1.84, 0.5, 0.94, 0.64, 0.14, ink],
      [0, 1.88, 0.56, 0.84, 0.54, 0.06, visor, 0.7],
      [-0.24, 2.2, 0.6, 0.2, 0.12, 0.02, white, 1],
    ],
  },
  ...arms(c, 0.64, 1.5, 0.64, 0.28),
  ...legs(c, 0.26, 0.72, 0.32),
]
const brain = (): Limb[] => [
  {
    at: [0, 0.5, 0],
    bits: [
      [0, 0.4, 0, 1.5, 0.7, 1.3, 0xf58cb0, 0.2],
      [0, 1.06, 0, 1.2, 0.3, 1, 0xffa8c8, 0.2],
      [0, 0.44, 0, 0.1, 0.98, 1.34, 0xc85a88],
      [0.4, 0.6, 0, 0.1, 0.6, 1.32, 0xd06a98],
      [-0.4, 0.6, 0, 0.1, 0.6, 1.32, 0xd06a98],
      [0, 0.1, 0, 0.8, 0.34, 0.8, 0x4a4270],
      [0, 0.02, 0, 0.4, 0.12, 0.4, 0x7eff9a, 1],
      ...eyes(0.66, 0.67, 0.28, 0x7eff9a, 0.24),
    ],
  },
]
const totem = (): Limb[] => [
  {
    at: [0, 0.5, 0],
    bits: [0xe05a4a, 0xffb03c, 0x5ac08a, 0x5a9ae0].flatMap((c, i): Bit[] => [
      [
        i % 2 ? 0.08 : -0.08,
        0.3 + i * 0.72,
        0,
        1.1 - i * 0.1,
        0.68,
        0.96 - i * 0.08,
        c,
      ],
      ...eyes(0.52 + i * 0.72, 0.5 - i * 0.04, 0.24, 0xfff6a0, 0.16),
    ]),
  },
  none,
  none,
  none,
  ...legs(0xe05a4a, 0.3, 0.34, 0.26),
]
const flyer = (c: number, eye: number, wing: number, sting = 0): Limb[] => [
  {
    at: [0, 0.5, 0],
    bits: [
      [0, 0.2, 0, 0.44, 0.44, 0.9, c],
      [0, 0.2, -0.24, 0.46, 0.46, 0.16, shade(c, 0.4)],
      [0, 0.2, 0.14, 0.46, 0.46, 0.16, shade(c, 0.4)],
      [0, 0.26, 0.56, 0.42, 0.42, 0.34, shade(c, 1.2)],
      [-0.16, 0.42, 0.74, 0.16, 0.18, 0.04, eye, 1],
      [0.16, 0.42, 0.74, 0.16, 0.18, 0.04, eye, 1],
      ...(sting
        ? ([[0, 0.3, sting > 0 ? 0.98 : -0.66, 0.07, 0.07, 0.5, ink]] as Bit[])
        : []),
    ],
  },
  none,
  ...two((s) => ({
    at: [s * 0.18, 0.6, 0],
    bits: [[s * 0.62, 0.6, 0, 0.9, 0.05, 0.5, wing, 0.4]],
  })),
]
const quad = (c: number, eye: number): Limb[] => [
  {
    at: [0, 0.5, 0],
    bits: [
      [0, 0.3, 0, 0.8, 0.4, 0.9, c],
      [0, 0.2, 0.3, 0.4, 0.34, 0.3, ink],
      [0, 0.28, 0.46, 0.2, 0.2, 0.05, eye, 1],
      ...[
        [-0.8, -0.8],
        [0.8, -0.8],
        [-0.8, 0.8],
        [0.8, 0.8],
      ].flatMap(([x, z]): Bit[] => [
        [x / 2, 0.44, z / 2, 0.5, 0.1, 0.5, steel],
        [x, 0.44, z, 0.2, 0.24, 0.2, ink],
        [x, 0.7, z, 1, 0.04, 0.16, white, 0.5],
        [x, 0.7, z, 0.16, 0.041, 1, white, 0.5],
      ]),
    ],
  },
]
const tin = (): Limb[] => [
  {
    at: [0, 0.4, 0],
    bits: [
      [0, 0.2, 0, 2.6, 0.3, 2, 0xc89048],
      [0, 0.2, 0, 2, 0.3, 2.6, 0xc89048],
      [0, 0.46, 0, 2, 0.2, 2, 0xc5203a, 0.2],
      [0, 0.62, 0, 2, 0.08, 0.2, 0xe0b070],
      [0, 0.62, 0, 0.2, 0.08, 2, 0xe0b070],
      [0, 0.62, 0.6, 1.8, 0.08, 0.2, 0xe0b070],
      [0, 0.62, -0.6, 1.8, 0.08, 0.2, 0xe0b070],
      [0, 0.06, 0, 0.8, 0.14, 0.8, 0x7eff9a, 1],
    ],
  },
]
const robe = (c: number, trim: number): Limb[] => [
  {
    at: [0, 0.9, 0],
    bits: [
      [0, 0.1, 0, 1.3, 0.9, 1.1, c],
      [0, 0.9, 0, 1, 0.9, 0.84, c],
      [0, 0.1, 0, 1.34, 0.12, 1.14, trim],
      [0, 0.2, 0.56, 0.2, 1.5, 0.03, trim],
    ],
  },
  {
    at: [0, 1.8, 0],
    bits: [
      [0, 1.76, 0, 0.9, 0.7, 0.8, shade(c, 0.6)],
      [0, 1.86, 0.36, 0.66, 0.44, 0.1, ink],
      ...eyes(1.98, 0.42, 0.16, trim, 0.14),
      [0, 2.44, 0, 0.8, 0.5, 0.7, trim],
      [0, 2.92, 0, 0.5, 0.4, 0.44, trim],
      [0, 2.6, 0.36, 0.1, 0.4, 0.04, c],
      [0, 2.74, 0.36, 0.28, 0.1, 0.04, c],
    ],
  },
  ...arms(c, 0.6, 1.6, 0.5, 0.26),
]
const heavy = (c: number): Limb[] => [
  {
    at: [0, 0.9, 0],
    bits: [
      [0, 0.7, 0, 1.9, 1.3, 1.2, c],
      [0, 0.9, 0.62, 1.5, 0.9, 0.1, shade(c, 1.3)],
      [0, 1.96, -0.1, 1.4, 0.3, 0.9, shade(c, 0.7)],
      [0, 0.9, -0.66, 0.8, 0.8, 0.14, 0xffe07a, 1],
      ...[-0.6, 0.6].flatMap((x): Bit[] =>
        [1, 1.6].map((y) => [x, y, 0.68, 0.12, 0.12, 0.05, steel]),
      ),
    ],
  },
  {
    at: [0, 2.1, 0],
    bits: [
      [0, 2.1, 0.1, 0.8, 0.6, 0.8, shade(c, 1.15)],
      [0, 2.28, 0.51, 0.66, 0.16, 0.04, 0xff5f78, 1],
    ],
  },
  ...arms(c, 1.14, 1.9, 1, 0.42),
  ...legs(c, 0.5, 0.72, 0.46),
]
const brolly = (): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.5, 0, 0.16, 2, 0.16, 0x8a5238],
      [0, 0.7, 0, 0.6, 0.7, 0.5, 0x4a4270],
      ...eyes(1, 0.27, 0.15, 0xfff6a0, 0.16),
    ],
  },
  {
    at: [0, 2.4, 0],
    bits: [
      [0, 2.3, 0, 2.6, 0.16, 1, 0xc5203a],
      [0, 2.3, 0, 1, 0.161, 2.6, white],
      [0, 2.46, 0, 1.7, 0.16, 1.7, 0xc5203a],
      [0, 2.62, 0, 0.8, 0.16, 0.8, white],
    ],
  },
  none,
  none,
  ...legs(0x4a4270, 0.18, 0.62, 0.18),
]
const furry = (c: number, face: number): Limb[] => [
  {
    at: [0, 0.9, 0],
    bits: [
      [0, 0.7, 0, 1.6, 1.4, 1.1, c],
      [0, 0.8, 0.5, 1.2, 1, 0.16, shade(c, 0.9)],
      [0, 0.56, 0, 1.4, 0.3, 1, shade(c, 0.85)],
    ],
  },
  {
    at: [0, 2, 0],
    bits: [
      [0, 1.96, 0.1, 1.1, 0.9, 0.9, c],
      [0, 2.02, 0.54, 0.78, 0.6, 0.06, face],
      ...eyes(2.3, 0.58, 0.2, 0xfff6a0, 0.18),
      [0, 2.1, 0.58, 0.4, 0.1, 0.04, ink],
      [-0.14, 2.06, 0.59, 0.08, 0.12, 0.04, white],
      [0.14, 2.06, 0.59, 0.08, 0.12, 0.04, white],
    ],
  },
  ...arms(c, 0.96, 1.9, 1.1, 0.4),
  ...legs(c, 0.4, 0.74, 0.44),
]
// The beast of Rhinelander: horns, a spiny back, and a lot of teeth.
const hodag: Limb[] = [
  {
    at: [0, 1, 0],
    bits: [
      [0, 0.7, -0.2, 1.5, 1.1, 2.8, 0x4a7a3a],
      [0, 0.6, -0.1, 1.2, 0.4, 2.5, 0xb8c878],
      ...[-1.4, -0.9, -0.4, 0.1, 0.6].map((z): Bit => [
        0,
        1.8,
        z,
        0.16,
        0.5,
        0.3,
        white,
      ]),
      [0, 0.8, -2, 0.7, 0.6, 1, 0x3f6a32],
      [0, 0.9, -2.8, 0.4, 0.4, 0.9, 0x365c2a],
      [0, 1.3, -3.1, 0.14, 0.4, 0.2, white],
      [0, 0.96, -1.64, 0.7, 0.7, 0.1, 0xffe07a, 1],
    ],
  },
  {
    at: [0, 1.4, 1.2],
    bits: [
      [0, 1, 1.8, 1.4, 1.2, 1, 0x5a8a44],
      [0, 0.8, 2.3, 1.1, 0.5, 0.4, 0x4a7a3a],
      ...[-0.4, -0.14, 0.14, 0.4].map((x): Bit => [
        x,
        0.94,
        2.52,
        0.12,
        0.22,
        0.06,
        white,
      ]),
      [-0.36, 1.78, 2.32, 0.28, 0.24, 0.06, 0xff3a3a, 1],
      [0.36, 1.78, 2.32, 0.28, 0.24, 0.06, 0xff3a3a, 1],
      [-0.7, 2.1, 1.7, 0.24, 0.7, 0.24, white],
      [0.7, 2.1, 1.7, 0.24, 0.7, 0.24, white],
      [-0.86, 2.6, 1.7, 0.2, 0.3, 0.2, white],
      [0.86, 2.6, 1.7, 0.2, 0.3, 0.2, white],
    ],
  },
  ...[
    [-0.6, 0.8],
    [0.6, 0.8],
    [-0.6, -1],
    [0.6, -1],
  ].map(([x, z]): Limb => ({
    at: [x, 0.9, z],
    bits: [
      [x, 0.1, z, 0.44, 0.8, 0.5, 0x3f6a32],
      [x, 0, z + 0.1, 0.54, 0.18, 0.7, white],
    ],
  })),
]
// What the lake has instead of a saucer.
const serpent: Limb[] = [
  {
    at: [0, 0.6, 0],
    bits: [
      ...[0, 1, 2, 3, 4].map((i): Bit => [
        Math.sin(i * 1.2) * 0.5,
        0.2 + Math.abs(Math.sin(i * 1.4)) * 0.6,
        -0.9 * i,
        1.1 - i * 0.14,
        0.9 - i * 0.1,
        1,
        i % 2 ? 0x2f8a7a : 0x3fa894,
      ]),
      [0, 0.5, 0.8, 0.8, 1.6, 0.8, 0x3fa894],
      [0, 1.8, 1.2, 0.9, 0.7, 1.2, 0x4fc0aa],
      [0, 1.8, 1.8, 0.6, 0.3, 0.3, 0x2f8a7a],
      [-0.3, 2.3, 1.7, 0.24, 0.24, 0.1, 0xffe07a, 1],
      [0.3, 2.3, 1.7, 0.24, 0.24, 0.1, 0xffe07a, 1],
      [0, 0.02, 0, 0.8, 0.14, 0.8, 0x7eff9a, 1],
      [-0.9, 0.4, 0, 0.9, 0.1, 0.7, 0x2f8a7a],
      [0.9, 0.4, 0, 0.9, 0.1, 0.7, 0x2f8a7a],
      [0, 2.5, 1, 0.12, 0.4, 0.6, 0xc5203a],
    ],
  },
]
const scholar: Limb[] = (() => {
  const b = robe(0x2a2440, 0xc5203a)
  return b.map((l, i) =>
    i === 1
      ? {
          ...l,
          bits: [
            [0, 1.7, 0, 1.2, 1.1, 1, 0x8fd86a] as Bit,
            [0, 2.7, 0, 1, 0.3, 0.86, 0xa8f07a] as Bit,
            ...eyes(2.2, 0.51, 0.28, 0xfff6a0, 0.3),
            [0, 1.94, 0.51, 0.4, 0.08, 0.04, ink] as Bit,
            [0, 3, 0, 0.9, 0.2, 0.86, ink] as Bit,
            [0, 3.18, 0, 1.5, 0.08, 1.5, ink] as Bit,
            [0.6, 2.8, 0.5, 0.08, 0.4, 0.08, gold] as Bit,
          ],
        }
      : i === 0
        ? {
            ...l,
            bits: [
              ...l.bits,
              [0, 1.06, -0.5, 0.6, 0.6, 0.12, 0xffe07a, 1] as Bit,
              [0, 1.1, 0.44, 0.34, 0.34, 0.05, 0xffb03c, 1] as Bit,
            ],
          }
        : l,
  )
})()

const bandit = (): Limb[] => [
  {
    at: [0, 0.7, 0],
    bits: [
      [0, 0.5, -0.1, 1, 0.8, 1.2, 0x7a7488],
      [0, 0.44, 0.1, 0.7, 0.5, 1, 0xb8b2c4],
      ...[0, 1, 2, 3].map((i): Bit => [
        0,
        0.8 + i * 0.12,
        -0.8 - i * 0.3,
        0.42,
        0.4,
        0.32,
        i % 2 ? ink : 0x9a94a8,
      ]),
      // What it got away with last time.
      [0, 1.24, -0.3, 0.8, 0.7, 0.7, 0x5a4a3a],
      [0, 1.9, -0.3, 0.3, 0.2, 0.3, 0x4a3a2a],
      [0, 1.4, 0.07, 0.3, 0.3, 0.04, gold, 0.8],
    ],
  },
  {
    at: [0, 1.2, 0.6],
    bits: [
      [0, 1, 0.7, 0.9, 0.66, 0.66, 0x8a8498],
      [0, 1.24, 1.04, 0.92, 0.24, 0.06, ink],
      [0, 1.02, 1.1, 0.34, 0.24, 0.24, white],
      [0, 1.14, 1.24, 0.14, 0.1, 0.06, ink],
      ...eyes(1.27, 1.08, 0.24, 0xfff6a0, 0.16),
      [-0.34, 1.62, 0.7, 0.24, 0.24, 0.16, 0x5a5468],
      [0.34, 1.62, 0.7, 0.24, 0.24, 0.16, 0x5a5468],
    ],
  },
  ...arms(0x7a7488, 0.46, 0.9, 0.4, 0.2),
  ...legs(0x5a5468, 0.28, 0.5, 0.26),
]
const routed = (): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.7, 0, 1.5, 0.5, 1, 0x2a2440],
      [0, 1.2, 0, 1.3, 0.1, 0.84, 0x3a3358],
      ...[-0.5, -0.25, 0, 0.25, 0.5].map((x, i): Bit => [
        x,
        0.86,
        0.51,
        0.12,
        0.12,
        0.03,
        i % 2 ? 0x7eff9a : 0xff5f78,
        1,
      ]),
      [0, 1.02, 0.51, 0.7, 0.05, 0.03, 0xff5f78, 0.9],
    ],
  },
  {
    at: [0, 1.3, 0],
    bits: [
      ...[-0.6, -0.2, 0.2, 0.6].map((x, i): Bit => [
        x,
        1.26,
        -0.3,
        0.12,
        1.3 + (i % 2) * 0.24,
        0.12,
        0x4a4470,
        0,
        0,
        (1.5 - i) * 0.12,
      ]),
      [0, 2.7, -0.3, 0.3, 0.3, 0.3, 0xff5f78, 1],
      ...eyes(1.32, 0.3, 0.3, 0xff5f78, 0.2),
    ],
  },
  ...arms(0x2a2440, 0.7, 1.1, 0.5, 0.16),
  ...legs(0x2a2440, 0.4, 0.7, 0.18),
]
const lifter = (): Limb[] => [
  {
    at: [0, 0.6, 0],
    bits: [
      [0, 0.5, 0, 1.5, 0.6, 2.2, 0x4a6a4a],
      [0, 1, 0.3, 1.1, 0.4, 1, 0x5a7a5a],
      [0, 1.04, 0.82, 0.8, 0.26, 0.04, 0x9fe8f0, 0.8],
      // The door they come out of.
      [0, 0.4, 0, 0.9, 0.12, 1.1, 0xff9a4a, 1],
      ...[-1, 1].flatMap((x): Bit[] =>
        [-0.9, 0.9].flatMap((z): Bit[] => [
          [x * 1.2, 0.96, z, 1, 0.12, 0.2, ink],
          [x * 1.66, 1.08, z, 0.2, 0.24, 0.2, steel],
          [x * 1.66, 1.34, z, 1.2, 0.05, 0.14, white, 0.3],
          [x * 1.66, 1.34, z, 0.14, 0.05, 1.2, white, 0.3],
        ]),
      ),
    ],
  },
]
const cheers = (): Limb[] => [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.6, 0, 0.8, 0.9, 0.5, 0xffd04a],
      [0, 0.5, 0, 1.1, 0.3, 0.8, 0xff5fa0],
      [0, 0.9, 0.26, 0.4, 0.4, 0.03, 0xff5fa0, 0.4],
    ],
  },
  {
    at: [0, 1.5, 0],
    bits: [
      [0, 1.5, 0, 0.9, 0.76, 0.76, 0xffe07a],
      [0, 2.2, 0, 1, 0.16, 0.84, 0xff5fa0],
      [-0.5, 2.1, -0.1, 0.24, 0.5, 0.24, 0xff5fa0],
      [0.5, 2.1, -0.1, 0.24, 0.5, 0.24, 0xff5fa0],
      ...eyes(1.86, 0.39, 0.22, 0xffffff, 0.2),
      [0, 1.62, 0.39, 0.36, 0.14, 0.03, 0xc5203a],
    ],
  },
  ...two((s) => ({
    at: [s * 0.46, 1.4, 0],
    bits: [
      [s * 0.52, 1, 0, 0.18, 0.5, 0.18, 0xffe07a],
      [s * 0.54, 0.6, 0.04, 0.6, 0.6, 0.6, white, 0.4],
      [s * 0.54, 0.66, 0.04, 0.68, 0.3, 0.42, 0xff5fa0, 0.6],
    ],
  })),
  ...legs(0xffe07a, 0.2, 0.6, 0.2),
]
const meter = (): Limb[] => [
  {
    at: [0, 0.9, 0],
    bits: [
      [0, 0.5, 0, 0.3, 1.2, 0.3, steel],
      [0, 1, 0, 0.44, 0.1, 0.44, ink],
    ],
  },
  {
    at: [0, 1.7, 0],
    bits: [
      [0, 1.7, 0, 1, 1, 0.6, 0x5a6a8a],
      [0, 2.6, 0, 0.8, 0.24, 0.5, 0x6a7a9a],
      [0, 2.1, 0.31, 0.76, 0.5, 0.03, ink],
      [0, 2.4, 0.33, 0.6, 0.12, 0.02, 0xff3a4a, 1],
      ...eyes(2.14, 0.34, 0.18, 0xff9a4a, 0.18),
      [0, 1.86, 0.32, 0.24, 0.05, 0.02, gold, 0.8],
    ],
  },
  ...arms(0x5a6a8a, 0.4, 1.6, 0.6, 0.16),
  ...legs(0x4a5a7a, 0.2, 0.5, 0.2),
]
const rental = (): Limb[] => [
  {
    at: [0, 0.4, 0],
    bits: [
      [0, 0.34, 0, 0.44, 0.14, 1.9, 0x7eff5a, 0.3],
      [0, 0, 1, 0.2, 0.6, 0.6, ink],
      [0, 0, -1, 0.2, 0.6, 0.6, ink],
      [0, 0.24, 1, 0.24, 0.14, 0.14, steel],
      [0, 0.4, 0.94, 0.14, 1.7, 0.14, white],
      [0, 2.06, 0.94, 1.1, 0.12, 0.12, ink],
      [0, 1.8, 1.06, 0.3, 0.3, 0.1, 0xffe07a, 1],
      [0, 0.44, -0.7, 0.36, 0.3, 0.3, 0xffe07a, 1],
    ],
  },
  {
    at: [0, 1.5, 0],
    bits: [
      [0, 0.48, -0.1, 0.5, 1, 0.4, 0x5a4a94],
      [0, 1.5, -0.1, 0.7, 0.6, 0.6, 0x8aff6a],
      [0, 2.06, -0.1, 0.76, 0.2, 0.7, white],
      ...eyes(1.72, 0.22, 0.18, 0xffffff, 0.18),
    ],
  },
]
const sorted = (): Limb[] => [
  {
    at: [0, 0.6, 0],
    bits: [
      [0, 0.3, 0, 1.3, 1.5, 1.1, 0x3a7ad8],
      [0, 1.8, 0, 1.44, 0.16, 1.24, 0x2f62a8],
      [0, 0.8, 0.56, 0.6, 0.5, 0.03, white, 0.5],
      [0, 0.94, 0.58, 0.3, 0.2, 0.02, 0x3a7ad8, 0.6],
    ],
  },
  {
    at: [0, 1.9, -0.5],
    bits: [
      [0, 1.96, 0, 1.4, 0.2, 1.2, 0x3a7ad8, 0, 0.2],
      ...eyes(1.5, 0.58, 0.3, 0xfff6a0, 0.22),
      [-0.3, 1.9, 0.1, 0.4, 0.3, 0.4, 0xb8915a],
      [0.3, 1.9, 0, 0.3, 0.4, 0.3, 0x9fe8f0, 0.4],
    ],
  },
  ...arms(0x3a7ad8, 0.66, 1.3, 0.6, 0.22),
  ...legs(0x2f62a8, 0.36, 0.34, 0.26),
]
const igloo = (): Limb[] => [
  {
    at: [0, 0.7, 0],
    bits: [
      [0, 0.5, 0, 1.6, 1, 1.1, 0xe0483a],
      [0, 0.44, 0, 1.64, 0.14, 1.14, 0xb03028],
      [0, 1.5, 0, 1.7, 0.36, 1.2, white],
      [0, 0.9, 0.56, 0.5, 0.2, 0.05, white],
    ],
  },
  {
    at: [0, 1.8, 0],
    bits: [
      ...eyes(1.2, 0.57, 0.4, 0x9fe8f0, 0.24),
      [-0.4, 1.84, 0.1, 0.24, 0.4, 0.24, 0x9fe8f0, 0.6],
      [0.1, 1.84, -0.1, 0.24, 0.5, 0.24, 0x7eff9a, 0.5],
      [0.5, 1.84, 0.1, 0.24, 0.36, 0.24, 0xffd04a, 0.5],
      [0, 1.86, 0.3, 1.2, 0.14, 0.4, 0xe4f6ff, 0.5],
    ],
  },
  ...arms(0xe0483a, 0.86, 1.3, 0.7, 0.28),
  ...legs(0xb03028, 0.4, 0.5, 0.36),
]
// ------------------------------------------------------------- more big ones
const matriarch: Limb[] = [
  {
    at: [0, 0.4, 0],
    bits: [
      [0, 0, -0.2, 1.4, 1, 2.6, 0x6a5a48],
      [0, -0.16, -0.1, 1.1, 0.4, 2.2, 0xd8ccb8],
      [0, 0.6, -1.7, 0.9, 0.4, 0.9, ink],
      [0, 0.4, 1.3, 0.5, 0.9, 0.6, ink],
      [0, 1, 1.7, 0.44, 0.9, 0.44, ink],
      [0, 1.7, 1.9, 0.6, 0.56, 0.7, ink],
      [0, 1.66, 1.84, 0.64, 0.3, 0.4, 0xf6f0e4],
      [0, 1.74, 2.44, 0.34, 0.24, 0.6, 0x3a3448],
      [-0.31, 1.94, 2.1, 0.04, 0.16, 0.18, 0xff3a3a, 1],
      [0.31, 1.94, 2.1, 0.04, 0.16, 0.18, 0xff3a3a, 1],
      [0, 2.26, 1.9, 0.5, 0.14, 0.5, gold, 0.6],
      ...[-0.2, 0, 0.2].map((x): Bit => [
        x,
        2.38,
        1.9,
        0.1,
        0.2,
        0.4,
        gold,
        0.8,
      ]),
      [0, -0.3, 0, 0.7, 0.24, 0.7, 0xff7a3a, 1],
    ],
  },
  none,
  ...two((s) => ({
    at: [s * 0.7, 0.7, 0],
    bits: [
      [s * 1.6, 0.6, -0.1, 1.9, 0.2, 1.7, 0x7a6a56],
      [s * 2.8, 0.62, -0.3, 1, 0.16, 1.3, 0x5a4a3a],
      [s * 3.4, 0.64, -0.5, 0.6, 0.12, 0.9, ink],
    ],
  })),
]
const machine: Limb[] = [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.4, 0, 1.6, 2.6, 1.1, 0xc5203a],
      [-0.2, 0.9, 0.56, 1, 1.8, 0.03, 0x1a2a4a],
      ...[0, 1, 2, 3].flatMap((j): Bit[] =>
        [-0.54, -0.2, 0.14].map((x, i) => [
          x,
          1 + j * 0.42,
          0.58,
          0.24,
          0.28,
          0.04,
          [0xffd04a, 0x7eff9a, 0x9fe8f0, 0xff8ab0, 0xffa03a][(i + j * 2) % 5],
          0.9,
        ]),
      ),
      [0.56, 1.6, 0.57, 0.3, 0.6, 0.04, 0xe8e4ee, 0.4],
      [0.56, 1.3, 0.58, 0.2, 0.1, 0.03, 0x7eff9a, 1],
      [-0.1, 0.5, 0.57, 1, 0.26, 0.04, ink],
      [0, 3, 0, 1.7, 0.16, 1.2, 0x8c1428],
      // The plug, at the back.
      [0, 0.7, -0.62, 0.6, 0.6, 0.16, 0xffe07a, 1],
    ],
  },
  {
    at: [0, 2.6, 0.5],
    bits: [
      [0, 2.76, 0.56, 1.4, 0.26, 0.05, 0xfff1e2, 0.9],
      [-0.34, 2.5, 0.58, 0.3, 0.26, 0.05, 0xfff6a0, 1],
      [0.34, 2.5, 0.58, 0.3, 0.26, 0.05, 0xfff6a0, 1],
      [-0.32, 2.54, 0.62, 0.12, 0.16, 0.04, ink],
      [0.36, 2.54, 0.62, 0.12, 0.16, 0.04, ink],
    ],
  },
  ...arms(0xc5203a, 0.9, 2, 1.1, 0.34),
  ...legs(0x8c1428, 0.46, 0.4, 0.44),
]
const runaway: Limb[] = [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.4, 0, 1.6, 0.6, 4.6, 0x2f62a8],
      [0, 1, 0, 1.6, 0.66, 4.5, 0x1a2a4a],
      ...[-1.8, -1.1, -0.4, 0.3, 1, 1.7].flatMap((z, i): Bit[] =>
        [-0.81, 0.81].map((x) => [
          x,
          1.06,
          z,
          0.03,
          0.5,
          0.56,
          i % 3 ? 0xffe5a0 : 0x9fe8f0,
          0.8,
        ]),
      ),
      [0, 1.66, 0, 1.62, 0.2, 4.6, 0xf2ead8],
      [0, 0.76, 0, 1.63, 0.12, 4.62, 0xf2ead8],
      [0, 1.86, -1.2, 1, 0.2, 1.4, 0xc8c0d0],
      // The engine is in the back.
      [0, 0.6, -2.32, 1.1, 0.7, 0.1, 0xffe07a, 1],
    ],
  },
  {
    at: [0, 1, 2],
    bits: [
      [0, 1, 2.3, 1.4, 0.6, 0.06, 0x24406a, 0.4],
      [0, 1.64, 2.32, 0.9, 0.2, 0.06, ink],
      [-0.14, 1.67, 2.36, 0.2, 0.15, 0.03, 0xffa03a, 1],
      [0.14, 1.67, 2.36, 0.2, 0.15, 0.03, 0xffa03a, 1],
      [-0.5, 0.56, 2.33, 0.34, 0.24, 0.06, 0xff3a3a, 1],
      [0.5, 0.56, 2.33, 0.34, 0.24, 0.06, 0xff3a3a, 1],
      ...[-0.45, -0.15, 0.15, 0.45].map((x): Bit => [
        x,
        0.34,
        2.36,
        0.2,
        0.2,
        0.06,
        white,
      ]),
    ],
  },
  ...[
    [-0.7, 1.5],
    [0.7, 1.5],
    [-0.7, -1.4],
    [0.7, -1.4],
  ].map(([x, z]): Limb => ({
    at: [x, 0.4, z],
    bits: [
      [x, 0, z, 0.34, 0.8, 0.6, ink],
      [x, 0.1, z, 0.34, 0.6, 0.8, ink],
      [x * 1.24, 0.3, z, 0.04, 0.24, 0.24, steel],
    ],
  })),
]
const like = (
  base: Base,
  name: string,
  limbs: Limb[],
  ink_: number,
  n: Partial<FoeSpec> & { from: number; role: string; tell: string },
): FoeSpec => ({
  name,
  like: base,
  limbs,
  ink: ink_,
  hp: 60,
  speed: 3,
  hurt: 7,
  wide: 0.8,
  tall: 2.5,
  size: 1,
  scrap: 10,
  odds: 2.4,
  cost: 1.1,
  ...n,
})
export const extras: Record<Extra, FoeSpec> = {
  // ------------------------------------------------------------- on foot
  pincher: like("blip", "Pincher", crab(0xe0563a, 0x1a1433), 0xff7a5a, {
    hp: 90,
    speed: 2.7,
    hurt: 11,
    wide: 1.1,
    tall: 1.6,
    scrap: 13,
    from: 3,
    cost: 1.5,
    plate: 0.45,
    role: "Armored in front, and it pinches",
    tell: "Go round it, or shoot over the claws",
  }),
  toadstool: like("blip", "Toadstool", shroom(0xc5203a, 0xfff6ec), 0xff8aa0, {
    hp: 70,
    speed: 2.4,
    scrap: 12,
    from: 4,
    cost: 1.4,
    habit: "pop",
    wide: 0.95,
    tall: 2.3,
    role: "Goes off in a cloud when it’s beaten",
    tell: "Red cap, white spots. Don’t be standing next to it",
  }),
  prickle: like("blip", "Prickle", cactus(0x4f9e58), 0x7fe08a, {
    hp: 110,
    speed: 2.1,
    hurt: 10,
    scrap: 13,
    from: 5,
    cost: 1.7,
    habit: "thorns",
    tall: 2.7,
    role: "Hurts anybody who gets close to it",
    tell: "It’s a cactus. Shoot it from over there",
  }),
  boxhead: like(
    "blip",
    "Returned mail",
    box(0xc89a60, 0xe8d8b0, 0xff5f78),
    0xe0b070,
    {
      hp: 74,
      speed: 3.1,
      scrap: 16,
      from: 2,
      role: "A box with legs. Pays a little better",
      tell: "Looks like a delivery",
    },
  ),
  strider: like("spotter", "Strider", stilts(0x5a5288, 0xff3a5a), 0xb0a8ff, {
    hp: 84,
    speed: 3.4,
    hurt: 17,
    wide: 0.7,
    tall: 4.2,
    scrap: 18,
    from: 8,
    cost: 2.2,
    far: 46,
    odds: 1.4,
    weak: { y: 3.8, ahead: 0.4, r: 0.45, by: 2.4 },
    role: "Very tall, and it lines you up from up there",
    tell: "A red line. Its one eye is the soft spot",
  }),
  telly: like("lobber", "Rerun", tv(0x8a5238, 0x7addd6), 0x7addd6, {
    hp: 66,
    speed: 2.6,
    hurt: 9,
    tall: 2.7,
    scrap: 14,
    from: 4,
    cost: 1.4,
    far: 26,
    role: "Throws static at the shield",
    tell: "The screen goes white first",
  }),
  gullbot: like("skitter", "Terrace gull", gull(0xf4f2fc, 0xffb03c), 0xffffff, {
    hp: 40,
    speed: 5.6,
    hurt: 6,
    wide: 0.6,
    tall: 2.2,
    scrap: 9,
    from: 3,
    cost: 0.9,
    size: 0.8,
    odds: 3,
    role: "Fast, rude, and after your lunch",
    tell: "They never come straight at you",
  }),
  snail: like("blip", "Late fee", snail(0xb8c878, 0x8a5238), 0xd8e09a, {
    hp: 170,
    speed: 1.4,
    hurt: 14,
    wide: 0.95,
    tall: 1.9,
    scrap: 18,
    from: 6,
    cost: 2.1,
    habit: "slick",
    odds: 1.8,
    role: "Slow. Leaves the ground slippery",
    tell: "Follow the shine back to it",
  }),
  boo: like("skitter", "Study ghost", sheet(0xe8e4ff, 0x7addd6), 0xd8d0ff, {
    hp: 46,
    speed: 4.2,
    hurt: 9,
    tall: 2.4,
    scrap: 13,
    from: 6,
    cost: 1.3,
    habit: "faint",
    odds: 2,
    role: "Hard to make out until it’s close",
    tell: "It flickers. Wait for it",
  }),
  wiggler: like("gopher", "Night crawler", worm(0xd07a8a, 0xfff6a0), 0xf0a0b0, {
    hp: 78,
    speed: 3.6,
    hurt: 10,
    tall: 1.7,
    wide: 0.7,
    scrap: 13,
    from: 6,
    cost: 1.4,
    odds: 1.8,
    role: "Comes up out of the lawn, late",
    tell: "Watch the dirt jump",
  }),
  mole: like("gopher", "Tunnel mole", worm(0x5a4a68, 0xff9a4a), 0xa08ab8, {
    hp: 130,
    speed: 3,
    hurt: 13,
    tall: 1.8,
    wide: 0.9,
    size: 1.2,
    scrap: 17,
    from: 10,
    cost: 2,
    odds: 1.3,
    role: "The steam tunnels had something in them",
    tell: "Bigger spray of dirt, bigger teeth",
  }),
  walleye: like("lobber", "Walleye", fishy(0x8a9a4a, 0xf0e0a8), 0xc8d878, {
    hp: 80,
    speed: 2.8,
    hurt: 11,
    tall: 2.3,
    scrap: 15,
    from: 7,
    cost: 1.6,
    far: 24,
    role: "Has legs now. Spits",
    tell: "It smells the same as ever",
  }),
  cheesy: like("gumdrop", "Curdling", wedge(0xffc53a, 0xd8963a), 0xffd96a, {
    hp: 120,
    speed: 2.5,
    hurt: 10,
    wide: 1,
    tall: 2.2,
    scrap: 15,
    from: 8,
    cost: 2.4,
    odds: 1.8,
    role: "Breaks into three smaller problems",
    tell: "Yellow, holes, squeaks",
  }),
  cone: like("blip", "Lane closed", pylon(), 0xff9a5a, {
    hp: 96,
    speed: 1.9,
    hurt: 8,
    tall: 2.5,
    scrap: 11,
    from: 3,
    cost: 1.3,
    role: "Doesn’t move much. There’s always another",
    tell: "They come in rows",
  }),
  mirror: like("boxer", "Looking glass", glassy(0xbff0ff), 0xbff0ff, {
    hp: 150,
    speed: 2.2,
    hurt: 14,
    wide: 0.9,
    tall: 2.9,
    scrap: 20,
    from: 9,
    cost: 2.6,
    plate: 0.2,
    odds: 1.4,
    role: "Almost nothing gets through the front",
    tell: "The back is only wood",
  }),
  kettle: like("fuse", "Kettle", pot(0xc5203a), 0xff8a6a, {
    hp: 62,
    speed: 3.4,
    hurt: 30,
    wide: 0.95,
    tall: 1.9,
    scrap: 12,
    from: 5,
    cost: 1.4,
    odds: 2,
    role: "Comes to the boil by the shield",
    tell: "It whistles. Stop it before it gets there",
  }),
  ember: like("skitter", "Ember", flame(0xff5a2a, 0xffb03c), 0xffb03c, {
    hp: 42,
    speed: 5,
    hurt: 9,
    wide: 0.6,
    tall: 2.1,
    size: 0.85,
    scrap: 11,
    from: 7,
    cost: 1.2,
    habit: "pop",
    odds: 2,
    role: "Small, fast, on fire",
    tell: "Cold loads put it straight out",
  }),
  puddle: like("skitter", "Puddle", blob(0x4a90e2, 0xfff6a0), 0x7ab8ff, {
    hp: 84,
    speed: 3.2,
    hurt: 7,
    wide: 1,
    tall: 1.1,
    scrap: 11,
    from: 5,
    cost: 1.3,
    habit: "slick",
    role: "Flat, wet and in the way",
    tell: "Aim low",
  }),
  clocker: like("blip", "Deadline", clockface(), 0xffd96a, {
    hp: 88,
    speed: 2,
    hurt: 12,
    tall: 2.6,
    scrap: 16,
    from: 9,
    cost: 1.9,
    habit: "panic",
    odds: 1.7,
    role: "Gets quicker the closer it is to done",
    tell: "Hurt it all at once, or not at all",
  }),
  twins: like("gumdrop", "Roommates", pair(), 0xf0a0d0, {
    hp: 140,
    speed: 2.7,
    hurt: 11,
    wide: 1.1,
    tall: 2.5,
    scrap: 18,
    from: 10,
    cost: 2.5,
    odds: 1.4,
    role: "They go everywhere together, until they don’t",
    tell: "Two heads. Three more where that came from",
  }),
  cadet: like("blip", "Cadet", cadetBody(0xe8e4ee, 0x4a90e2), 0xffffff, {
    hp: 100,
    speed: 3.3,
    hurt: 10,
    tall: 2.8,
    scrap: 15,
    from: 8,
    cost: 1.7,
    habit: "blink",
    odds: 2,
    role: "Skips a few steps when you look away",
    tell: "Two pops of light, and it’s nearer",
  }),
  stacker: like("gumdrop", "Totem", totem(), 0xffb03c, {
    hp: 180,
    speed: 2,
    hurt: 14,
    wide: 0.8,
    tall: 3.4,
    scrap: 20,
    from: 11,
    cost: 2.9,
    odds: 1.2,
    role: "Four of them standing on each other",
    tell: "It leans before it lunges",
  }),
  bishop: like("medic", "Bishop", robe(0xf4ecff, 0xd8963a), 0xfff0b0, {
    hp: 130,
    speed: 2.1,
    hurt: 5,
    tall: 3.3,
    scrap: 26,
    from: 12,
    cost: 3,
    odds: 0.9,
    habit: "mend",
    role: "Mends the others, and itself",
    tell: "Moves in straight lines, mostly",
  }),
  nurse: like("medic", "Night nurse", cadetBody(0x7fe0b0, 0xffffff), 0x7fe0b0, {
    hp: 90,
    speed: 3,
    hurt: 5,
    tall: 2.8,
    scrap: 21,
    from: 9,
    cost: 2.5,
    odds: 1.2,
    role: "Runs from one patient to the next",
    tell: "Stop it first and the rest get easier",
  }),
  termite: like("chewer", "Termite", crab(0xd8b48a, 0xc5203a), 0xf0d0a0, {
    hp: 64,
    speed: 4,
    hurt: 8,
    wide: 0.7,
    tall: 1.2,
    size: 0.7,
    scrap: 9,
    from: 7,
    cost: 1.1,
    odds: 1.8,
    role: "Eats walls and turrets, quickly",
    tell: "Small. There’s never only one",
  }),
  sprinter: like("skitter", "Intramural", gull(0xc5203a, 0xffffff), 0xff6a7a, {
    hp: 52,
    speed: 6.6,
    hurt: 8,
    wide: 0.6,
    tall: 2.2,
    scrap: 13,
    from: 11,
    cost: 1.4,
    odds: 1.7,
    role: "The fastest thing on two legs here",
    tell: "You’ll hear it before you see it",
  }),
  tank: like("boxer", "Linebacker", heavy(0x4a4a6a), 0x9a9ac8, {
    hp: 320,
    speed: 1.8,
    hurt: 24,
    wide: 1.4,
    tall: 3,
    size: 1.1,
    scrap: 34,
    from: 12,
    cost: 4.6,
    plate: 0.25,
    odds: 1,
    weak: { y: 1.3, ahead: -0.7, r: 0.5, by: 2.4 },
    role: "All shoulder. Won’t stop for a wall",
    tell: "There’s a battery on its back",
  }),
  umbrella: like("warden", "Doorman", brolly(), 0xff8a9a, {
    hp: 120,
    speed: 2.4,
    hurt: 8,
    wide: 0.9,
    tall: 2.9,
    scrap: 25,
    from: 11,
    cost: 3.1,
    odds: 1,
    role: "Keeps the weather off its friends",
    tell: "Get under the umbrella with them",
  }),
  roller: like("ram", "Runaway tire", wheel(0x2a2440, 0x7addd6), 0x7addd6, {
    hp: 210,
    speed: 2.8,
    hurt: 24,
    wide: 1.1,
    tall: 2.6,
    scrap: 26,
    from: 10,
    cost: 3.6,
    odds: 1.1,
    weak: { y: 1.2, ahead: -1.2, r: 0.5, by: 2.4 },
    role: "Winds up, then rolls straight through",
    tell: "Step aside and shoot the hub",
  }),
  goldie: like(
    "skitter",
    "Golden curd",
    wedge(0xffe07a, 0xc98a2a, 0.7),
    0xffe07a,
    {
      hp: 150,
      speed: 6,
      hurt: 3,
      wide: 0.7,
      tall: 1.6,
      size: 0.7,
      scrap: 120,
      from: 4,
      cost: 1.5,
      odds: 0.45,
      habit: "blink",
      role: "Worth more than everybody else put together",
      tell: "Hear a squeak? Drop everything",
    },
  ),
  // ------------------------------------------------------------ off the ground
  jelly: like("saucer", "Drifter", medusa(0xb070e0, 0xfff6a0), 0xd8a8ff, {
    hp: 74,
    speed: 3,
    hurt: 8,
    wide: 1,
    tall: 1.6,
    scrap: 14,
    from: 6,
    cost: 1.8,
    high: 6,
    far: 26,
    odds: 1.8,
    role: "Floats over everything and drips",
    tell: "Glows. Easy to hit, if you look up",
  }),
  brainy: like("saucer", "Big idea", brain(), 0xffa8c8, {
    hp: 130,
    speed: 3.2,
    hurt: 11,
    wide: 1,
    tall: 1.4,
    scrap: 22,
    from: 11,
    cost: 2.7,
    high: 6.5,
    far: 30,
    odds: 1.2,
    habit: "mend",
    role: "Thinks its way back to full health",
    tell: "Don’t give it time",
  }),
  pie: like("saucer", "Flying pie", tin(), 0xffb070, {
    hp: 60,
    speed: 6,
    hurt: 7,
    wide: 1.2,
    tall: 0.9,
    size: 0.8,
    scrap: 14,
    from: 8,
    cost: 1.5,
    high: 5,
    far: 28,
    odds: 1.7,
    role: "Cherry. Quick",
    tell: "It throws itself around",
  }),
  drone: like("saucer", "Delivery drone", quad(0x3a3358, 0xff3a5a), 0xff7a8a, {
    hp: 52,
    speed: 5,
    hurt: 8,
    wide: 1,
    tall: 0.9,
    scrap: 12,
    from: 5,
    cost: 1.4,
    high: 6,
    far: 28,
    odds: 1.8,
    role: "Drops off things nobody ordered",
    tell: "Four small propellers",
  }),
  mosquito: like(
    "gnat",
    "State bird",
    flyer(0x6a5a70, 0xff5f78, 0xd8e8ff, 1),
    0xd8c0d8,
    {
      hp: 20,
      speed: 7.8,
      hurt: 4,
      wide: 0.45,
      tall: 0.8,
      size: 0.7,
      scrap: 4,
      from: 6,
      cost: 0.55,
      high: 2.2,
      far: 0,
      odds: 2.4,
      role: "A Wisconsin mosquito, life size",
      tell: "Clouds of them. Use something wide",
    },
  ),
  wasp: like(
    "gnat",
    "Wasp",
    flyer(0xffc53a, 0xc5203a, 0xffffff, -1),
    0xffd96a,
    {
      hp: 34,
      speed: 8.4,
      hurt: 6,
      wide: 0.45,
      tall: 0.8,
      size: 0.75,
      scrap: 6,
      from: 12,
      cost: 0.8,
      high: 2.4,
      far: 0,
      odds: 1.8,
      role: "Angrier than the others",
      tell: "Yellow and black. You know",
    },
  ),
  // ------------------------------------------------------ after dark, in the snow
  lantern: like(
    "lobber",
    "Jack",
    (() => {
      const b = shroom(0xf9772f, 0xffd04a)
      b[1] = {
        at: [0, 1.4, 0],
        bits: [
          [0, 1.2, 0, 1.5, 1.1, 1.3, 0xf9772f],
          [0, 1.24, 0, 1.3, 1, 1.5, 0xe0651f],
          [0, 2.3, 0, 0.2, 0.3, 0.2, 0x4f7a3a],
          [-0.34, 1.78, 0.76, 0.3, 0.26, 0.04, 0xffe07a, 1],
          [0.34, 1.78, 0.76, 0.3, 0.26, 0.04, 0xffe07a, 1],
          [0, 1.42, 0.76, 0.8, 0.16, 0.04, 0xffe07a, 1],
        ],
      }
      return b
    })(),
    0xffb03c,
    {
      hp: 80,
      speed: 2.7,
      hurt: 10,
      tall: 2.6,
      scrap: 15,
      from: 2,
      cost: 1.5,
      far: 26,
      odds: 4,
      only: "night",
      role: "Throws its candles",
      tell: "Only after dark. You can’t miss the grin",
    },
  ),
  bat: like(
    "gnat",
    "Belfry bat",
    flyer(0x3a2a4a, 0xff5f78, 0x5a3a6a),
    0xa080c0,
    {
      hp: 24,
      speed: 8,
      hurt: 5,
      wide: 0.45,
      tall: 0.8,
      size: 0.8,
      scrap: 5,
      from: 3,
      cost: 0.6,
      high: 2.6,
      far: 0,
      odds: 4,
      only: "night",
      role: "Out of the carillon, a dozen at a time",
      tell: "Only after dark",
    },
  ),
  icicle: like("skitter", "Icicle", flame(0x9fe0ff, 0xe8f8ff), 0xe8f8ff, {
    hp: 50,
    speed: 4.6,
    hurt: 8,
    wide: 0.6,
    tall: 2.1,
    size: 0.9,
    scrap: 12,
    from: 3,
    cost: 1.2,
    odds: 4,
    only: "snow",
    habit: "split",
    role: "Breaks when you hit it. Into more",
    tell: "Only in the snow",
  }),
  yeti: like("boxer", "Yeti", furry(0xe8f0ff, 0x8fb8e0), 0xffffff, {
    hp: 260,
    speed: 2.4,
    hurt: 22,
    wide: 1.2,
    tall: 3,
    size: 1.15,
    scrap: 32,
    from: 5,
    cost: 3.8,
    odds: 2.4,
    only: "snow",
    habit: "grow",
    role: "Bigger every time you look",
    tell: "Only in the snow. Get it early",
  }),
  // ----------------------------------------------- the ones with a plan
  panda: like("skitter", "Trash panda", bandit(), 0xb8b2c4, {
    hp: 70,
    speed: 5.6,
    hurt: 5,
    wide: 0.7,
    tall: 1.8,
    size: 0.9,
    scrap: 12,
    from: 5,
    cost: 1.5,
    odds: 1.5,
    habit: "steal",
    role: "Takes your scrap and keeps coming back for more",
    tell: "Zap it and you get it all back, with interest",
  }),
  router: like("lobber", "Dead zone", routed(), 0xff8a9a, {
    hp: 120,
    speed: 2.3,
    hurt: 8,
    wide: 0.8,
    tall: 2.8,
    scrap: 24,
    from: 8,
    cost: 2.6,
    far: 24,
    odds: 1.2,
    habit: "jam",
    weak: { y: 2.8, ahead: 0, r: 0.4, by: 2.4 },
    role: "Shuts off everything you’ve built near it",
    tell: "Four antennas and one red light. Shoot the light",
  }),
  airdrop: like("saucer", "Airdrop", lifter(), 0x9ac89a, {
    hp: 170,
    speed: 2.6,
    hurt: 7,
    wide: 1.4,
    tall: 1.6,
    size: 1.1,
    scrap: 30,
    from: 10,
    cost: 3.4,
    high: 8,
    far: 20,
    odds: 1,
    habit: "carry",
    role: "Keeps letting more of them out",
    tell: "Four big propellers and an open door",
  }),
  hype: like("blip", "Hype squad", cheers(), 0xffd04a, {
    hp: 76,
    speed: 3.3,
    hurt: 6,
    wide: 0.7,
    tall: 2.4,
    scrap: 18,
    from: 7,
    cost: 2,
    odds: 1.4,
    habit: "cheer",
    role: "Everybody near it runs half again as fast",
    tell: "Pompoms. Do that one first",
  }),
  meter: like("lobber", "Parking meter", meter(), 0x9ab0d8, {
    hp: 92,
    speed: 2.5,
    hurt: 12,
    wide: 0.6,
    tall: 2.9,
    scrap: 17,
    from: 6,
    cost: 1.8,
    far: 30,
    odds: 1.6,
    role: "Writes you up from across the street",
    tell: "Expired",
  }),
  scooter: like("ram", "Rental scooter", rental(), 0x8aff6a, {
    hp: 120,
    speed: 3.6,
    hurt: 18,
    wide: 0.7,
    tall: 2.3,
    size: 0.95,
    scrap: 20,
    from: 8,
    cost: 2.4,
    odds: 1.3,
    weak: { y: 0.6, ahead: -0.7, r: 0.5, by: 2.4 },
    role: "Never on the sidewalk where it should be",
    tell: "Small for something that charges. The battery is at the back",
  }),
  recycler: like("chewer", "Recycler", sorted(), 0x7ab8ff, {
    hp: 170,
    speed: 2.6,
    hurt: 14,
    wide: 0.9,
    tall: 2.2,
    scrap: 24,
    from: 10,
    cost: 2.8,
    odds: 1.2,
    habit: "grow",
    role: "Eats what you build and gets bigger",
    tell: "Bigger bin, bigger problem",
  }),
  cooler: like("boxer", "Tailgate cooler", igloo(), 0xff9a8a, {
    hp: 240,
    speed: 2.1,
    hurt: 18,
    wide: 1.1,
    tall: 2.4,
    size: 1.05,
    scrap: 28,
    from: 9,
    cost: 3.4,
    odds: 1.3,
    plate: 0.4,
    habit: "slick",
    weak: { y: 1.9, ahead: 0, r: 0.5, by: 2.2 },
    role: "Leaks. You slip, it doesn’t",
    tell: "The lid is the soft part",
  }),
  // ------------------------------------------------------------- the big ones
  goose: like("mother", "Mother Goose", matriarch, 0xffb070, {
    hp: 2600,
    speed: 4.4,
    hurt: 14,
    wide: 3.6,
    tall: 4,
    size: 2.4,
    scrap: 280,
    from: 99,
    odds: 0,
    cost: 0,
    boss: true,
    high: 13,
    far: 46,
    habit: "carry",
    weak: { y: -0.1, ahead: 0, r: 0.7, by: 1.8 },
    role: "Boss. It has been waiting on that path for years",
    tell: "Quicker than the saucer, and it never comes alone",
  }),
  vending: like("chief", "Out of Order", machine, 0xff7a8a, {
    hp: 2900,
    speed: 1.6,
    hurt: 40,
    wide: 2.6,
    tall: 8.6,
    size: 2.8,
    scrap: 300,
    from: 99,
    odds: 0,
    cost: 0,
    boss: true,
    habit: "carry",
    weak: { y: 1, ahead: -0.7, r: 0.6, by: 2.2 },
    role: "Boss. Took your dollar in September",
    tell: "Keeps dispensing. Get behind it and pull the plug",
  }),
  bus80: like("plow", "The other 80", runaway, 0x7ab8ff, {
    hp: 3000,
    speed: 3.6,
    hurt: 46,
    wide: 3,
    tall: 4.4,
    size: 2,
    scrap: 320,
    from: 99,
    odds: 0,
    cost: 0,
    boss: true,
    plate: 0.35,
    habit: "carry",
    weak: { y: 0.95, ahead: -2.3, r: 0.6, by: 2.2 },
    role: "Boss. Express service. People get off at every stop",
    tell: "It backs up, then floors it. The engine is in the back",
  }),
  professor: like("chief", "The Dean", scholar, 0xa8f07a, {
    hp: 2300,
    speed: 2.1,
    hurt: 38,
    wide: 2.4,
    tall: 9,
    size: 2.8,
    scrap: 240,
    from: 99,
    odds: 0,
    cost: 0,
    boss: true,
    weak: { y: 1.2, ahead: 0.45, r: 0.5, by: 2 },
    role: "Boss. Leaps, lands on you, and calls for assistants",
    tell: "A ring shows where it will land. Tenure is on its back",
  }),
  hodag: like("plow", "The Hodag", hodag, 0x9fe07a, {
    hp: 2500,
    speed: 3.2,
    hurt: 40,
    wide: 3,
    tall: 5,
    size: 2.1,
    scrap: 260,
    from: 99,
    odds: 0,
    cost: 0,
    boss: true,
    plate: 0.35,
    weak: { y: 1.3, ahead: -1.6, r: 0.6, by: 2.2 },
    role: "Boss. Down from Rhinelander, horns first",
    tell: "It paws the ground, then charges. Shoot the back end",
  }),
  bozho: like("mother", "Bozho", serpent, 0x7fe8d0, {
    hp: 2800,
    speed: 3.6,
    hurt: 13,
    wide: 4,
    tall: 5,
    size: 3,
    scrap: 270,
    from: 99,
    odds: 0,
    cost: 0,
    boss: true,
    high: 14,
    far: 48,
    weak: { y: 0.1, ahead: 0, r: 0.7, by: 1.7 },
    role: "Boss. The lake monster, out of the lake",
    tell: "Stay out of the green ring. Shoot the light underneath",
  }),
  bigcheese: like(
    "chief",
    "The Big Cheese",
    wedge(0xffc53a, 0xc98a2a, 1.3),
    0xffe07a,
    {
      hp: 2700,
      speed: 1.7,
      hurt: 44,
      wide: 3.2,
      tall: 7,
      size: 3.2,
      scrap: 320,
      from: 99,
      odds: 0,
      cost: 0,
      boss: true,
      weak: { y: 1.1, ahead: 0.4, r: 0.6, by: 1.8 },
      role: "Boss. Exactly what it sounds like",
      tell: "It squeaks before it jumps",
    },
  ),
}
