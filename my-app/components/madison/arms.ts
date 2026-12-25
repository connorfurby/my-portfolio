import type { Bit } from "./engine"
import type { SoundName } from "./sound"
import { arsenal } from "./arsenal"
import { owns, purse, upped } from "./purse"

const { max, min, round } = Math

// Everything there is to defend Madison with. None of it hurts anybody: the
// invaders are made of pixels, and they come apart into them.
export type Kind =
  "ray" | "cone" | "chain" | "arc" | "rocket" | "home" | "disc" | "orb"
export type Arm = {
  id: string
  name: string
  line: string
  rare: 0 | 1 | 2 | 3 | 4
  // What it costs, and how far along somebody must be.
  price: number
  level: number
  kind: Kind
  hurt: number
  // Shots a second, and how many leave at once.
  rate: number
  many?: number
  // How far off they can go, in radians.
  loose: number
  mag: number
  load: number
  far: number
  // How wide a blast is, how fast it flies, and how many it goes through.
  blast?: number
  speed?: number
  through?: number
  slow?: number
  // Takes a moment to get going.
  wind?: number
  kick: number
  // What parts and loads can do to it. See gear.ts.
  burn?: number
  chill?: number
  jolt?: number
  drill?: number
  pop?: number
  feed?: number
  tag?: number
  hip?: number
  stunt?: number
  heavy?: number
  // On to this many more after the first, off whatever it hits.
  bounce?: number
  // How many times harder, for staying on the same one.
  ramp?: number
  // Lands and waits. Comes apart into this many. Pulls them in from this far.
  stick?: boolean
  scatter?: number
  pull?: number
  // Pushes them back, and gives some of it back to whoever is holding it.
  shove?: number
  drain?: number
  // Refills in the sun, likes to stand still, keeps time, knows a weak spot.
  sun?: number
  still?: boolean
  beat?: number
  crit?: number
  fov: number
  ink: number
  sound: SoundName
  // The part that new paint changes, and the rest of it.
  coat: number
  bits: Bit[]
}
export const rarity = [
  ["Common", "#cfc8de"],
  ["Uncommon", "#7ee0a0"],
  ["Rare", "#7ab8ff"],
  ["Epic", "#d59aff"],
  ["Legendary", "#ffcf4a"],
] as const
const ink = 0x1a1433,
  steel = 0x8f88a0,
  pale = 0xe8e4ee,
  red = 0xc5203a,
  cream = 0xfff1e2,
  gold = 0xffd04a,
  wood = 0x8a5238,
  mint = 0x7addd6
const grip: Bit[] = [
  [0, -0.34, -0.04, 0.12, 0.36, 0.16, ink],
  [0, -0.12, 0.14, 0.05, 0.05, 0.22, ink],
]
const all: Arm[] = [
  {
    id: "zapper",
    name: "Pocket zapper",
    line: "Small, polite, never lets you down",
    rare: 0,
    price: 0,
    level: 1,
    kind: "ray",
    hurt: 21,
    rate: 4.6,
    loose: 0.008,
    mag: 14,
    load: 0.9,
    far: 60,
    kick: 0.25,
    fov: 48,
    ink: 0x9fe8f0,
    sound: "zapper",
    coat: mint,
    bits: [
      ...grip,
      [0, 0, 0.18, 0.18, 0.2, 0.62, mint],
      [0, 0.05, 0.56, 0.1, 0.1, 0.2, pale],
      [0, 0.2, 0.06, 0.06, 0.06, 0.1, ink],
      [0, 0.06, 0.68, 0.12, 0.08, 0.05, 0x9fe8f0, 1],
    ],
  },
  {
    id: "confetti",
    name: "Confetti blaster",
    line: "Nine pieces of party at very close range",
    rare: 0,
    price: 0,
    level: 1,
    kind: "ray",
    hurt: 11,
    rate: 1.25,
    many: 9,
    loose: 0.085,
    mag: 6,
    load: 1.5,
    far: 26,
    kick: 0.9,
    fov: 52,
    ink: 0xff8ab0,
    sound: "confettis",
    coat: 0xf9772f,
    bits: [
      ...grip,
      [0, 0, -0.42, 0.14, 0.24, 0.5, wood],
      [0, 0, 0.2, 0.2, 0.22, 0.7, 0xf9772f],
      [-0.06, 0.06, 0.78, 0.1, 0.12, 0.6, steel],
      [0.06, 0.06, 0.78, 0.1, 0.12, 0.6, steel],
      [0, -0.06, 0.66, 0.18, 0.12, 0.34, wood],
      [0, 0.2, 1.02, 0.05, 0.06, 0.05, gold, 0.8],
    ],
  },
  {
    id: "buzzer",
    name: "Badger buzzer",
    line: "Small shots, a great many of them",
    rare: 1,
    price: 220,
    level: 2,
    kind: "ray",
    hurt: 11,
    rate: 12.5,
    loose: 0.032,
    mag: 38,
    load: 1.4,
    far: 45,
    kick: 0.16,
    fov: 50,
    ink: 0xffe07a,
    sound: "buzzer",
    coat: red,
    bits: [
      ...grip,
      [0, -0.02, 0.16, 0.2, 0.26, 0.66, red],
      [0, -0.5, 0.26, 0.12, 0.5, 0.16, ink],
      [0, 0.06, 0.62, 0.1, 0.1, 0.36, steel],
      [0, 0.24, 0.1, 0.06, 0.08, 0.3, ink],
      [0, 0, -0.34, 0.08, 0.1, 0.4, steel],
      [0, -0.06, -0.54, 0.1, 0.24, 0.06, steel],
      [0.105, 0.04, 0.16, 0.01, 0.12, 0.2, cream],
    ],
  },
  {
    id: "rifle",
    name: "Union rifle",
    line: "Does everything well and nothing badly",
    rare: 1,
    price: 380,
    level: 3,
    kind: "ray",
    hurt: 23,
    rate: 7,
    loose: 0.013,
    mag: 28,
    load: 1.6,
    far: 75,
    kick: 0.3,
    fov: 38,
    ink: 0xaee8ff,
    sound: "longshot",
    coat: 0x3f7fd8,
    bits: [
      ...grip,
      [0, -0.02, 0.22, 0.18, 0.26, 0.86, 0x3f7fd8],
      [0, 0, -0.46, 0.14, 0.26, 0.5, 0x3f7fd8],
      [0, -0.44, 0.3, 0.12, 0.44, 0.2, ink],
      [0, 0.05, 0.92, 0.09, 0.1, 0.6, steel],
      [0, 0, 0.78, 0.16, 0.16, 0.3, ink],
      [0, 0.3, 0.16, 0.12, 0.14, 0.34, ink],
      [0, 0.33, 0.34, 0.09, 0.09, 0.02, 0x9fe8f0, 1],
      [0, 0.05, 1.22, 0.12, 0.12, 0.08, 0xaee8ff, 0.8],
    ],
  },
  {
    id: "tee",
    name: "T-shirt cannon",
    line: "One size flattens all",
    rare: 1,
    price: 420,
    level: 4,
    kind: "arc",
    hurt: 70,
    rate: 1.3,
    loose: 0.01,
    mag: 5,
    load: 1.9,
    far: 60,
    blast: 4.2,
    speed: 32,
    kick: 0.9,
    fov: 50,
    ink: 0xfff1e2,
    sound: "mortar",
    coat: red,
    bits: [
      ...grip,
      [0, -0.06, 0.4, 0.34, 0.34, 1.2, red],
      [0, -0.1, 1, 0.42, 0.42, 0.16, cream],
      [0, -0.04, 1.09, 0.3, 0.3, 0.02, ink],
      [0, -0.02, -0.36, 0.26, 0.26, 0.4, steel],
      [0, 0.28, 0.2, 0.08, 0.12, 0.3, ink],
      [0.175, 0.02, 0.4, 0.01, 0.16, 0.5, cream],
    ],
  },
  {
    id: "snow",
    name: "Snow gun",
    line: "Slows them down and never gets tired",
    rare: 2,
    price: 520,
    level: 4,
    kind: "ray",
    hurt: 8,
    rate: 17,
    loose: 0.045,
    mag: 85,
    load: 2.2,
    far: 40,
    slow: 0.45,
    kick: 0.12,
    fov: 50,
    ink: 0xffffff,
    sound: "blower",
    coat: 0x8fd0f0,
    bits: [
      ...grip,
      [0, -0.04, 0.24, 0.26, 0.3, 0.8, 0x8fd0f0],
      [0, 0.26, 0.02, 0.34, 0.4, 0.4, 0xffffff, 0.3],
      [0, 0.02, 0.86, 0.3, 0.3, 0.5, pale],
      [0, 0.06, 1.12, 0.22, 0.22, 0.02, ink],
      [0, 0, -0.34, 0.12, 0.2, 0.36, steel],
    ],
  },
  {
    id: "disc",
    name: "Disc launcher",
    line: "Goes through three of them and comes back for more",
    rare: 2,
    price: 560,
    level: 5,
    kind: "disc",
    hurt: 46,
    rate: 2.4,
    loose: 0.01,
    mag: 9,
    load: 1.6,
    far: 60,
    speed: 40,
    through: 4,
    kick: 0.45,
    fov: 50,
    ink: 0xff9a4a,
    sound: "flinger",
    coat: 0x54b86a,
    bits: [
      ...grip,
      [0, -0.04, 0.2, 0.2, 0.22, 0.8, 0x54b86a],
      [0, 0.18, 0.34, 0.62, 0.08, 0.62, 0xff9a4a, 0.4],
      [0, 0.26, 0.34, 0.4, 0.04, 0.4, 0xffc58a, 0.4],
      [-0.26, 0.02, 0.66, 0.1, 0.14, 0.5, steel],
      [0.26, 0.02, 0.66, 0.1, 0.14, 0.5, steel],
      [0, 0, -0.36, 0.12, 0.22, 0.4, wood],
    ],
  },
  {
    id: "curds",
    name: "Curd thrower",
    line: "Hot, squeaky, and everywhere at once",
    rare: 2,
    price: 680,
    level: 5,
    kind: "cone",
    hurt: 8.5,
    rate: 14,
    loose: 0.2,
    mag: 100,
    load: 2.1,
    far: 13,
    kick: 0.08,
    fov: 54,
    ink: 0xffc53a,
    sound: "fryer",
    coat: 0xffc53a,
    bits: [
      ...grip,
      [0, -0.02, 0.24, 0.22, 0.24, 0.8, 0xffc53a],
      [0, -0.4, 0.4, 0.34, 0.36, 0.46, 0xe09a2a],
      [0, 0.02, 0.86, 0.12, 0.12, 0.5, steel],
      [0, -0.02, 1.12, 0.2, 0.2, 0.08, ink],
      [0, 0.03, 1.18, 0.1, 0.1, 0.05, 0xff7a2c, 1],
      [0, 0, -0.32, 0.14, 0.2, 0.32, steel],
    ],
  },
  {
    id: "shovel",
    name: "Snow shovel",
    line: "Clears the walk in front of you. All of it",
    rare: 1,
    price: 300,
    level: 3,
    kind: "cone",
    hurt: 46,
    rate: 1.9,
    loose: 0.4,
    mag: 24,
    load: 0.9,
    far: 5.4,
    shove: 2.4,
    kick: 0.8,
    fov: 56,
    ink: 0xffffff,
    sound: "swish",
    coat: 0x3f7fd8,
    bits: [
      ...grip,
      [0, 0, 0.3, 0.08, 0.08, 1.3, wood],
      [0, -0.02, -0.4, 0.24, 0.1, 0.1, ink],
      [0, -0.2, 1.04, 0.74, 0.5, 0.08, 0x3f7fd8],
      [0, -0.26, 1.12, 0.78, 0.1, 0.12, steel],
      [0, 0, 0.98, 0.12, 0.3, 0.1, steel],
      [-0.2, -0.02, 1.1, 0.22, 0.2, 0.1, 0xffffff, 0.3],
    ],
  },
  {
    id: "marble",
    name: "Marble popper",
    line: "Hits one, then the one next to it, then the one next to that",
    rare: 2,
    price: 600,
    level: 5,
    kind: "ray",
    hurt: 19,
    rate: 5.2,
    loose: 0.016,
    mag: 22,
    load: 1.7,
    far: 55,
    bounce: 3,
    kick: 0.32,
    fov: 46,
    ink: 0x7eff9a,
    sound: "pop",
    coat: 0x9a5ad8,
    bits: [
      ...grip,
      [0, -0.02, 0.2, 0.2, 0.24, 0.76, 0x9a5ad8],
      [0, 0.24, 0.1, 0.36, 0.34, 0.36, 0xbfeeff, 0.4],
      [-0.08, 0.3, 0.12, 0.13, 0.13, 0.13, 0xff5f78, 0.6],
      [0.08, 0.32, 0.04, 0.13, 0.13, 0.13, 0xffd04a, 0.6],
      [0, 0.42, 0.16, 0.13, 0.13, 0.13, 0x7eff9a, 0.6],
      [0, 0.04, 0.78, 0.16, 0.16, 0.44, steel],
      [0, 0.02, 1.01, 0.2, 0.2, 0.06, 0x7eff9a, 0.9],
      [0, 0, -0.34, 0.12, 0.2, 0.36, wood],
    ],
  },
  {
    id: "potluck",
    name: "Potluck launcher",
    line: "Leaves a hot dish on the ground. Somebody will step in it",
    rare: 2,
    price: 720,
    level: 6,
    kind: "arc",
    hurt: 105,
    rate: 1.7,
    loose: 0.01,
    mag: 6,
    load: 1.9,
    far: 60,
    blast: 4.4,
    speed: 26,
    stick: true,
    kick: 0.6,
    fov: 50,
    ink: 0xffa03a,
    sound: "toss",
    coat: 0x4a90e2,
    bits: [
      ...grip,
      [0, -0.08, 0.36, 0.44, 0.2, 1, 0x4a90e2],
      [0, 0.12, 0.3, 0.4, 0.1, 0.34, gold, 0.4],
      [0, 0.12, 0.72, 0.4, 0.1, 0.34, 0xd8843a, 0.3],
      [-0.26, -0.02, 0.4, 0.08, 0.16, 0.3, 0x3a70b8],
      [0.26, -0.02, 0.4, 0.08, 0.16, 0.3, 0x3a70b8],
      [0, -0.1, 0.94, 0.5, 0.26, 0.12, cream],
      [0, 0, -0.34, 0.16, 0.22, 0.4, wood],
    ],
  },
  {
    id: "rail",
    name: "The Carillon",
    line: "One note. They all hear it",
    rare: 3,
    price: 850,
    level: 6,
    kind: "ray",
    hurt: 150,
    rate: 0.95,
    loose: 0.001,
    mag: 4,
    load: 2,
    far: 120,
    through: 8,
    kick: 1.2,
    fov: 24,
    ink: 0xffe9a0,
    sound: "rail",
    coat: 0xb8915a,
    bits: [
      ...grip,
      [0, -0.02, 0.2, 0.16, 0.24, 0.9, 0xb8915a],
      [0, 0, -0.5, 0.14, 0.28, 0.6, wood],
      [-0.07, 0.03, 1.1, 0.05, 0.14, 1.1, steel],
      [0.07, 0.03, 1.1, 0.05, 0.14, 1.1, steel],
      [0, 0.06, 1.06, 0.05, 0.06, 1, gold, 1],
      [0, 0.3, 0.16, 0.14, 0.16, 0.6, ink],
      [0, 0.33, 0.47, 0.1, 0.1, 0.02, gold, 1],
      [0, -0.2, 0.9, 0.05, 0.2, 0.05, steel],
    ],
  },
  {
    id: "goose",
    name: "Goose launcher",
    line: "Aim roughly. The goose takes it from there",
    rare: 3,
    price: 950,
    level: 7,
    kind: "home",
    hurt: 62,
    rate: 1.7,
    loose: 0.12,
    mag: 6,
    load: 2,
    far: 80,
    blast: 2.4,
    speed: 19,
    kick: 0.6,
    fov: 50,
    ink: 0xf4f2fc,
    sound: "honker",
    coat: 0x5a4a3a,
    bits: [
      ...grip,
      [0, -0.08, 0.3, 0.4, 0.4, 0.96, 0x5a4a3a],
      [0, 0.1, 0.9, 0.18, 0.18, 0.4, ink],
      [0, 0.24, 1.08, 0.2, 0.22, 0.28, ink],
      [0, 0.26, 1.3, 0.12, 0.1, 0.2, 0x3a3448],
      [0.1, 0.36, 1.1, 0.02, 0.05, 0.05, cream],
      [-0.1, 0.36, 1.1, 0.02, 0.05, 0.05, cream],
      [0, 0.28, 0.98, 0.21, 0.12, 0.1, cream],
      [0, 0, -0.34, 0.16, 0.24, 0.4, cream],
    ],
  },
  {
    id: "freeze",
    name: "Mendota freeze",
    line: "February, on demand",
    rare: 3,
    price: 1000,
    level: 8,
    kind: "ray",
    hurt: 6.5,
    rate: 20,
    loose: 0.004,
    mag: 100,
    load: 2,
    far: 34,
    slow: 0.85,
    kick: 0.03,
    fov: 48,
    ink: 0x8fe8ff,
    sound: "freezer",
    coat: 0x4a90e2,
    bits: [
      ...grip,
      [0, -0.04, 0.2, 0.24, 0.28, 0.8, 0x4a90e2],
      [0, 0.24, 0.2, 0.2, 0.16, 0.44, 0x8fe8ff, 0.9],
      ...[0.7, 0.86, 1.02].map((z, i): Bit => [
        0,
        -0.02 + i * 0.02,
        z,
        0.32 - i * 0.07,
        0.32 - i * 0.07,
        0.06,
        pale,
      ]),
      [0, 0.06, 0.86, 0.09, 0.09, 0.5, 0x8fe8ff, 1],
      [0, 0, -0.32, 0.12, 0.2, 0.34, steel],
    ],
  },
  {
    id: "coil",
    name: "Engineering coil",
    line: "Somebody’s senior project. It jumps",
    rare: 3,
    price: 1150,
    level: 9,
    kind: "chain",
    hurt: 27,
    rate: 5.5,
    loose: 0.02,
    mag: 32,
    load: 1.9,
    far: 32,
    through: 4,
    kick: 0.2,
    fov: 50,
    ink: 0xc49aff,
    sound: "coil",
    coat: 0x6a5ac0,
    bits: [
      ...grip,
      [0, -0.04, 0.16, 0.24, 0.26, 0.7, 0x6a5ac0],
      ...[0.56, 0.7, 0.84, 0.98].map((z): Bit => [
        0,
        -0.04,
        z,
        0.28,
        0.28,
        0.06,
        0xd88a3a,
      ]),
      [0, 0.02, 0.8, 0.14, 0.14, 0.6, steel],
      [0, -0.02, 1.16, 0.22, 0.22, 0.2, 0xc49aff, 1],
      [0.13, 0.04, 0.12, 0.02, 0.1, 0.2, 0x7ee0a0, 1],
      [0, 0, -0.32, 0.14, 0.22, 0.34, ink],
    ],
  },
  {
    id: "lens",
    name: "Washburn lens",
    line: "Hardly warm at first. Keep it on one of them and see",
    rare: 3,
    price: 1100,
    level: 8,
    kind: "ray",
    hurt: 4.6,
    rate: 20,
    loose: 0.001,
    mag: 110,
    load: 2.1,
    far: 80,
    ramp: 4.5,
    kick: 0.02,
    fov: 34,
    ink: 0xfff0a0,
    sound: "hum",
    coat: 0xd8c08a,
    bits: [
      ...grip,
      [0, -0.04, 0.3, 0.26, 0.28, 1, 0xd8c08a],
      [0, -0.08, 0.86, 0.36, 0.36, 0.3, 0xb8915a],
      [0, -0.05, 1.02, 0.28, 0.3, 0.03, 0xfff0a0, 1],
      [0, 0, -0.34, 0.16, 0.2, 0.34, 0xb8915a],
      [0, 0.24, 0.1, 0.1, 0.1, 0.5, ink],
      [0.17, 0, 0.3, 0.08, 0.16, 0.16, gold],
      [0, -0.3, 0.7, 0.05, 0.3, 0.05, steel],
    ],
  },
  {
    id: "polka",
    name: "The accordion",
    line: "Pushes them back and makes you feel better. That’s polka",
    rare: 3,
    price: 1250,
    level: 9,
    kind: "cone",
    hurt: 17,
    rate: 5,
    loose: 0.34,
    mag: 44,
    load: 1.8,
    far: 15,
    shove: 0.7,
    drain: 0.1,
    kick: 0.2,
    fov: 54,
    ink: 0xff8ab0,
    sound: "brass",
    coat: red,
    bits: [
      ...grip,
      [-0.28, -0.12, 0.4, 0.16, 0.56, 0.6, red],
      [0.28, -0.12, 0.4, 0.16, 0.56, 0.6, red],
      ...[-0.16, -0.08, 0, 0.08, 0.16].map((x, i): Bit => [
        x,
        -0.1,
        0.4,
        0.06,
        0.5 - (i % 2) * 0.08,
        0.54,
        i % 2 ? cream : ink,
      ]),
      ...[0.2, 0.32, 0.44, 0.56].map((z): Bit => [
        0.37,
        0.1,
        z,
        0.04,
        0.06,
        0.08,
        cream,
        0.5,
      ]),
      [0, 0.06, 0.74, 0.3, 0.2, 0.06, gold, 0.6],
    ],
  },
  {
    id: "brat",
    name: "Brat launcher",
    line: "Fresh off the grill and very loud",
    rare: 3,
    price: 1350,
    level: 10,
    kind: "rocket",
    hurt: 135,
    rate: 0.95,
    loose: 0.006,
    mag: 3,
    load: 2.2,
    far: 90,
    blast: 6,
    speed: 42,
    kick: 1.3,
    fov: 44,
    ink: 0xff9a4a,
    sound: "launcher",
    coat: 0x9a4a3a,
    bits: [
      ...grip,
      [0, -0.06, 0.3, 0.3, 0.32, 1.7, 0x9a4a3a],
      [0, -0.1, -0.6, 0.4, 0.4, 0.2, ink],
      [0, -0.1, 1.1, 0.4, 0.4, 0.16, ink],
      [0, 0, 1.24, 0.2, 0.2, 0.24, 0xc87a3a],
      [0, 0.08, 1.36, 0.06, 0.06, 0.1, gold, 0.5],
      [0.2, 0.1, 0.2, 0.1, 0.18, 0.3, ink],
    ],
  },
  {
    id: "sousa",
    name: "The sousaphone",
    line: "Takes a breath, then doesn’t stop",
    rare: 4,
    price: 1900,
    level: 11,
    kind: "ray",
    hurt: 15,
    rate: 21,
    loose: 0.04,
    mag: 150,
    load: 3,
    far: 60,
    wind: 0.7,
    kick: 0.16,
    fov: 52,
    ink: 0xffe07a,
    sound: "brass",
    coat: 0xd8a03a,
    bits: [
      ...grip,
      [0, -0.12, 0.1, 0.36, 0.4, 0.6, 0xd8a03a],
      ...[
        [-0.1, -0.08],
        [0.1, -0.08],
        [-0.1, 0.12],
        [0.1, 0.12],
      ].map(([x, y]): Bit => [x, y, 0.8, 0.1, 0.1, 0.9, steel]),
      [0, -0.12, 0.7, 0.36, 0.38, 0.08, 0xd8a03a],
      [0, -0.12, 1.16, 0.36, 0.38, 0.08, 0xd8a03a],
      [0.32, -0.2, 0.1, 0.3, 0.5, 0.4, ink],
      [0, 0.34, 0.1, 0.1, 0.12, 0.5, 0xd8a03a],
    ],
  },
  {
    id: "booms",
    name: "Rhythm and boom",
    line: "One goes up. Seven come down",
    rare: 4,
    price: 2100,
    level: 12,
    kind: "rocket",
    hurt: 78,
    rate: 1.15,
    loose: 0.008,
    mag: 4,
    load: 2.3,
    far: 90,
    blast: 4.6,
    speed: 40,
    scatter: 6,
    kick: 1.1,
    fov: 46,
    ink: 0xff5fd0,
    sound: "launcher",
    coat: 0x2a2a6a,
    bits: [
      ...grip,
      ...[
        [-0.14, 0.06],
        [0.14, 0.06],
        [-0.14, -0.2],
        [0.14, -0.2],
      ].map(([x, y]): Bit => [x, y, 0.4, 0.24, 0.24, 1.3, 0x2a2a6a]),
      ...[
        [-0.14, 0.1, 0xff5fd0],
        [0.14, 0.1, gold],
        [-0.14, -0.16, 0x7eff9a],
        [0.14, -0.16, 0x9fe8f0],
      ].map(([x, y, c]): Bit => [x, y, 1.06, 0.14, 0.14, 0.04, c, 1]),
      [0, -0.1, 0.1, 0.6, 0.1, 0.12, gold, 0.3],
      [0, -0.1, 0.8, 0.6, 0.1, 0.12, gold, 0.3],
      [0, 0.34, 0.3, 0.1, 0.12, 0.3, ink],
    ],
  },
  {
    id: "twister",
    name: "The isthmus twister",
    line: "Wanders off and takes them with it",
    rare: 4,
    price: 2500,
    level: 13,
    kind: "orb",
    hurt: 17,
    rate: 0.75,
    loose: 0.01,
    mag: 3,
    load: 2.6,
    far: 60,
    speed: 9,
    pull: 9,
    kick: 1,
    fov: 50,
    ink: 0xb8d8e8,
    sound: "blower",
    coat: 0x5a7a8a,
    bits: [
      ...grip,
      [0, -0.06, 0.2, 0.28, 0.32, 0.7, 0x5a7a8a],
      ...[0, 1, 2, 3].map((i): Bit => [
        0,
        -0.1 - i * 0.05,
        0.62 + i * 0.16,
        0.3 + i * 0.11,
        0.36 + i * 0.11,
        0.1,
        i % 2 ? pale : 0x5a7a8a,
        i % 2 ? 0.4 : 0,
      ]),
      [0, 0, 1.18, 0.3, 0.3, 0.04, 0xb8d8e8, 1],
      [0, 0.28, 0.1, 0.24, 0.2, 0.34, 0xb8d8e8, 0.6],
      [0, 0, -0.32, 0.14, 0.24, 0.36, ink],
    ],
  },
  {
    id: "big",
    name: "The Big Red",
    line: "They only made one. It’s for emergencies",
    rare: 4,
    price: 2800,
    level: 13,
    kind: "orb",
    hurt: 52,
    rate: 6.5,
    loose: 0.012,
    mag: 32,
    load: 2,
    far: 90,
    blast: 2,
    speed: 62,
    kick: 0.4,
    fov: 42,
    ink: 0xff4a62,
    sound: "big",
    coat: red,
    bits: [
      ...grip,
      [0, -0.06, 0.2, 0.28, 0.32, 1, red],
      [0, 0, -0.5, 0.18, 0.28, 0.5, red],
      [0, 0.26, 0.2, 0.14, 0.1, 0.7, cream],
      [-0.17, 0, 0.4, 0.05, 0.12, 0.7, gold, 0.5],
      [0.17, 0, 0.4, 0.05, 0.12, 0.7, gold, 0.5],
      [0, 0, 0.94, 0.2, 0.2, 0.5, cream],
      [0, -0.03, 1.2, 0.28, 0.28, 0.08, gold, 0.5],
      [0, 0.03, 1.24, 0.14, 0.14, 0.06, 0xff4a62, 1],
      [0, -0.46, 0.3, 0.14, 0.42, 0.22, 0xff4a62, 0.7],
    ],
  },
  ...arsenal,
]
// By how far along somebody has to be, and then by what they cost.
export const arms = all.sort((a, b) => a.level - b.level || a.price - b.price)
export const armOf = (id: string) => arms.find((a) => a.id === id) ?? arms[0]
export const armed = (id: string) => !armOf(id).price || owns("arm:" + id)
export const BEST = 5
export const armCost = (level: number) => [110, 190, 300, 450, 700][level] ?? 0
export const armLevel = (id: string) => Math.min(BEST, upped("arm." + id))
// What a blaster wears once there is nothing left for it to learn.
export const golden = 0xffc53a
export const sharp = (a: Arm, level = armLevel(a.id)): Arm => ({
  ...a,
  hurt: a.hurt * (1 + level * 0.14),
  mag: Math.round(a.mag * (1 + level * 0.1)),
  load: a.load * (1 - level * 0.05),
})
// How much good it does in a second, for the bars.
export const punch = (a: Arm) =>
  a.hurt * (a.many ?? 1) * a.rate * (a.blast ? 1.5 : 1) * (a.through ? 1.4 : 1)
const PAINT = "madison-arm-paint",
  KIT = "madison-loadout"
export function armPaint(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(PAINT) ?? "{}") ?? {}
  } catch {
    return {}
  }
}
export function paintArm(id: string, coat: number) {
  try {
    localStorage.setItem(PAINT, JSON.stringify({ ...armPaint(), [id]: coat }))
  } catch {}
}
// Patterns, kept in the same place as paint: anything past the last color there
// is. Won with the blaster that wears them. See skins in mastery.ts.
export const PATTERN = 0x1000000
export const patterns: {
  name: string
  inks: number[]
  glow: number
  // Which ink goes where: how far along, and which side.
  at: (i: number, side: number) => number
}[] = [
  { name: "Game day", inks: [red, cream], glow: 0, at: (i) => i >> 1 },
  {
    name: "Old brick",
    inks: [0xb8623c, 0xd88a5c, 0x8a4a30],
    glow: 0,
    at: (i, s) => (i * 7 + s * 3) % 5,
  },
  {
    name: "Frozen lake",
    inks: [0xe4f6ff, 0x9adcf4, 0x5ab4ff],
    glow: 0.35,
    at: (i, s) => i * 2 + s,
  },
  {
    name: "Bonfire",
    inks: [0xff5a2a, 0xffa03a, 0xffe07a, 0x6a1a1a],
    glow: 0.8,
    at: (i, s) => (i * 3 + s * 2) % 7,
  },
  {
    name: "Swiss",
    inks: [0xffd04a, 0xffd04a, 0xd89a1a],
    glow: 0.1,
    at: (i, s) => (i * 5 + s * 4) % 6,
  },
  { name: "Finish line", inks: [ink, 0xffffff], glow: 0, at: (i, s) => i + s },
  {
    name: "Northern lights",
    inks: [0x2affb0, 0x24c8d8, 0x7a5aff, 0x1a2a5a],
    glow: 0.9,
    at: (i, s) => (i + s) >> 1,
  },
  {
    name: "Neon sign",
    inks: [0xff3ad0, 0x18e0ff, 0x1a1433],
    glow: 1,
    at: (i) => i,
  },
  {
    name: "Clear night",
    inks: [0x141a4a, 0x1c2460, 0x141a4a, 0xfff4c0],
    glow: 0.7,
    at: (i, s) => (i * 11 + s * 5) % 9,
  },
  {
    name: "Badger stripes",
    inks: [0x16141c, 0xf4f2fc, 0x16141c, red],
    glow: 0.15,
    at: (i) => i >> 1,
  },
]
const worked = (b: Bit, n: number): Bit[] => {
  const { inks, glow, at } = patterns[n] ?? patterns[0],
    [x, y, z, w, h, d] = b,
    turned = b.length > 8 && !!(b[8] || b[9]),
    // Along whichever way it is longest, and two across if there is room.
    many = turned ? 1 : max(1, min(14, round(d / 0.075))),
    wide = turned || w < 0.14 ? 1 : 2,
    out: Bit[] = []
  for (let i = 0; i < many; i++)
    for (let q = 0; q < wide; q++) {
      const c = inks[at(i, q) % inks.length],
        k = [...b] as unknown as Bit
      k[0] = x + ((q + 0.5) / wide - 0.5) * w
      k[1] = y
      k[2] = z - d / 2 + ((i + 0.5) * d) / many
      k[3] = w / wide
      k[4] = h
      k[5] = d / many
      k[6] = c
      k[7] = c === ink || c === 0x16141c ? 0 : glow
      out.push(k)
    }
  return out
}
export const modelOf = (a: Arm, coat = armPaint()[a.id]): Bit[] =>
  coat === undefined
    ? a.bits
    : a.bits.flatMap((b): Bit[] => {
        if (b[6] !== a.coat) return [b]
        if (coat >= PATTERN) return worked(b, coat - PATTERN)
        const k = [...b] as unknown as Bit
        k[6] = coat
        return [k]
      })
// The three they carry.
export function carried(): string[] {
  let v: string[] = []
  try {
    v = JSON.parse(localStorage.getItem(KIT) ?? "[]")
  } catch {}
  const have = (Array.isArray(v) ? v : []).filter(
    (id) => arms.some((a) => a.id === id) && armed(id),
  )
  for (const a of arms)
    if (have.length < 3 && armed(a.id) && !have.includes(a.id)) have.push(a.id)
  return have.slice(0, 3)
}
export function carry(ids: string[]) {
  try {
    localStorage.setItem(KIT, JSON.stringify(ids))
  } catch {}
}
export const collection = () =>
  arms.filter((a) => !a.price || purse().own.includes("arm:" + a.id)).length
