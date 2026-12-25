import { corps } from "./corps"
import type { Bit } from "./engine"

// Everything that can be put up around a landmark, and what each one is made
// of. What they get up to is in siege.ts.
const ink = 0x1a1433,
  red = 0xc5203a,
  cream = 0xfff1e2,
  gold = 0xffd04a,
  steel = 0x8f88a0,
  pale = 0xe8e4ee,
  mint = 0x7addd6,
  wood = 0x8a5238,
  ice = 0x9fe8f0
export type GunWork = "turret" | "snower" | "mortar" | "coil" | "nest"
export type HelpWork = "bubbler" | "drums"
export type Built =
  GunWork | HelpWork | "wall" | "zapper" | "trap" | "field" | "fix"
export type Work = {
  name: string
  line: string
  price: number
  most: number
  // Corps rank it comes with.
  rank: number
  // How far it reaches, and how much it can take.
  far?: number
  hp?: number
  base: Bit[]
  // The part that turns.
  head?: Bit[]
  up?: number
}
const foot = (c: number): Bit[] => [
  [0, 0, 0, 1.2, 0.16, 1.2, ink],
  [0, 0.16, 0, 0.5, 0.9, 0.5, steel],
  [0, 1, 0, 0.8, 0.16, 0.8, c],
]
const planks: Bit[] = [
  [0, 0, 0, 4, 0.4, 0.7, wood],
  [0, 0.42, 0, 3.8, 0.4, 0.6, 0x9a6244],
  [0, 0.84, 0, 4, 0.4, 0.7, wood],
  [-1.8, 0, 0, 0.2, 1.7, 0.9, ink],
  [1.8, 0, 0, 0.2, 1.7, 0.9, ink],
  [0, 1.24, 0, 3.6, 0.1, 0.5, gold, 0.3],
  [0, 0.5, 0.33, 0.8, 0.24, 0.06, cream, 0.3],
  [0, 0.5, -0.33, 0.8, 0.24, 0.06, cream, 0.3],
]
export const works: Record<Built, Work> = {
  turret: {
    name: "Turret",
    line: "Shoots whatever is nearest",
    price: 120,
    most: 5,
    rank: 1,
    far: 30,
    hp: 260,
    up: 1.16,
    base: foot(red),
    head: [
      [0, 0, 0, 0.8, 0.6, 0.9, red],
      [0, 0.6, -0.1, 0.4, 0.16, 0.4, cream],
      [-0.2, 0.18, 0.75, 0.14, 0.14, 0.8, steel],
      [0.2, 0.18, 0.75, 0.14, 0.14, 0.8, steel],
      [0, 0.34, 0.46, 0.3, 0.14, 0.04, mint, 1],
    ],
  },
  wall: {
    name: "Wall",
    line: "They have to go round it, or through it",
    price: 40,
    most: 10,
    rank: 1,
    hp: 420,
    base: planks,
  },
  trap: {
    name: "Hot dish",
    line: "Sits on the ground until somebody steps in it",
    price: 30,
    most: 8,
    rank: 1,
    far: 2,
    base: [
      [0, 0, 0, 1.1, 0.2, 0.8, 0x4a90e2],
      [0, 0.18, 0, 0.96, 0.08, 0.66, gold, 0.4],
      [-0.2, 0.25, 0.1, 0.24, 0.08, 0.24, 0xd8843a, 0.3],
      [0.24, 0.25, -0.1, 0.24, 0.08, 0.24, 0xd8843a, 0.3],
      [-0.64, 0.06, 0, 0.2, 0.1, 0.3, 0x3a70b8],
      [0.64, 0.06, 0, 0.2, 0.1, 0.3, 0x3a70b8],
      [0, 0.28, 0, 0.12, 0.12, 0.12, 0xff5f78, 1],
    ],
  },
  field: {
    name: "Fog",
    line: "Anybody walking through it goes at half speed",
    price: 70,
    most: 3,
    rank: 1,
    far: 6.5,
    base: [
      [0, 0, 0, 1, 0.5, 1.2, 0x2f62a8],
      [0, 0.5, 0, 0.7, 0.4, 0.8, cream],
      [0, 0.6, 0.5, 0.5, 0.4, 0.4, steel],
      [0, 0.68, 0.72, 0.34, 0.26, 0.04, ice, 1],
      [0, 0.9, -0.2, 0.1, 0.4, 0.1, ink],
    ],
  },
  snower: {
    name: "Snowmaker",
    line: "Slows a whole crowd and freezes the ones who stay",
    price: 130,
    most: 3,
    rank: 2,
    far: 15,
    hp: 240,
    up: 1.16,
    base: foot(0x4a90e2),
    head: [
      [0, 0, 0.1, 1, 1, 1, 0x4a90e2],
      [0, -0.08, 0.66, 1.16, 1.16, 0.2, pale],
      [0, 0.08, 0.78, 0.8, 0.8, 0.04, ink],
      [0, 0.4, 0.8, 0.9, 0.14, 0.06, ice, 0.9],
      [0, 0.06, 0.8, 0.14, 0.84, 0.06, ice, 0.9],
      [0, 1, -0.1, 0.4, 0.4, 0.4, 0xffffff, 0.4],
    ],
  },
  mortar: {
    name: "Shirt mortar",
    line: "Lobs one over the whole field. Needs some distance",
    price: 170,
    most: 3,
    rank: 3,
    far: 46,
    hp: 240,
    up: 0.9,
    base: [
      [0, 0, 0, 1.5, 0.2, 1.5, ink],
      [0, 0.2, 0, 1.1, 0.7, 1.1, 0x5a5288],
      [0, 0.86, 0, 1.2, 0.1, 1.2, gold, 0.3],
    ],
    head: [
      [0, -0.1, 0.24, 0.62, 1.5, 0.62, red],
      [0, 0, -0.3, 0.8, 0.5, 0.5, steel],
      [0, 0.9, 0.72, 0.5, 0.3, 0.3, cream, 0.3],
    ],
  },
  zapper: {
    name: "Zap fence",
    line: "A wall that hurts to lean on",
    price: 80,
    most: 5,
    rank: 4,
    hp: 360,
    base: [
      [0, 0, 0, 4, 0.16, 0.6, ink],
      ...[-1.8, -0.6, 0.6, 1.8].flatMap((x): Bit[] => [
        [x, 0.1, 0, 0.2, 1.8, 0.2, steel],
        [x, 1.9, 0, 0.3, 0.3, 0.3, 0xc49aff, 1],
      ]),
      ...[0.5, 1, 1.5].map((y): Bit => [0, y, 0, 3.6, 0.08, 0.08, 0xc49aff, 1]),
    ],
  },
  coil: {
    name: "Coil tower",
    line: "Jumps between four of them. Bubbles don’t stop it",
    price: 190,
    most: 3,
    rank: 5,
    far: 17,
    hp: 220,
    base: [
      [0, 0, 0, 1.3, 0.2, 1.3, ink],
      [0, 0.2, 0, 0.5, 2.5, 0.5, 0x6a5ac0],
      ...[0.5, 0.9, 1.3, 1.7, 2.1].map((y, i): Bit => [
        0,
        y,
        0,
        1 - i * 0.1,
        0.16,
        1 - i * 0.1,
        0xd88a3a,
      ]),
      [0, 2.7, 0, 0.9, 0.5, 0.9, 0xc49aff, 1],
      [0, 3.2, 0, 0.5, 0.16, 0.5, 0xe0c8ff, 1],
    ],
  },
  bubbler: {
    name: "Bubbler",
    line: "Mends the shield, your things and you, a little at a time",
    price: 160,
    most: 2,
    rank: 6,
    far: 11,
    hp: 260,
    base: [
      [0, 0, 0, 1.2, 0.2, 1.2, 0x8a8078],
      [0, 0.2, 0, 0.8, 1, 0.8, 0xb8a890],
      [0, 1.2, 0, 1.2, 0.2, 1.2, 0xd8c8b0],
      [0, 1.38, 0, 0.9, 0.06, 0.9, 0x5ab4ff, 0.7],
      [0, 1.4, -0.36, 0.14, 0.34, 0.14, steel],
      [0, 1.44, 0, 0.18, 0.5, 0.18, ice, 1],
    ],
  },
  drums: {
    name: "Drum kit",
    line: "Everything of yours within earshot hits a quarter harder",
    price: 180,
    most: 2,
    rank: 8,
    far: 10,
    hp: 220,
    base: [
      [0, 0, 0, 2.2, 0.14, 1.8, 0x3a3358],
      [0, 0.14, 0, 1, 1, 0.7, red],
      [0, 0.14, 0.37, 0.96, 0.96, 0.04, cream, 0.3],
      [0, 0.4, 0.4, 0.44, 0.44, 0.02, red, 0.4],
      [-0.8, 0.14, 0.2, 0.6, 0.7, 0.6, cream],
      [-0.8, 0.8, 0.2, 0.66, 0.08, 0.66, red],
      [0.8, 0.14, 0.2, 0.6, 0.9, 0.6, cream],
      [0.8, 1, 0.2, 0.66, 0.08, 0.66, red],
      [-0.6, 0.14, -0.5, 0.06, 1.7, 0.06, steel],
      [-0.6, 1.8, -0.5, 0.8, 0.06, 0.8, gold, 0.6],
      [0.6, 0.14, -0.5, 0.06, 1.9, 0.06, steel],
      [0.6, 2, -0.5, 0.9, 0.06, 0.9, gold, 0.6],
    ],
  },
  nest: {
    name: "Goose nest",
    line: "Sends one out every few seconds. They never miss",
    price: 230,
    most: 2,
    rank: 10,
    far: 60,
    hp: 260,
    up: 0.72,
    base: [
      [0, 0, 0, 1.9, 0.3, 1.9, wood],
      [0, 0.24, 0, 1.6, 0.3, 1.6, 0x9a6a44],
      [0, 0.44, 0, 1.2, 0.3, 1.2, 0xc8a870],
      [-0.6, 0.5, 0.5, 0.3, 0.3, 0.3, cream],
      [0.5, 0.5, 0.6, 0.3, 0.3, 0.3, cream],
    ],
    head: [
      [0, 0, -0.1, 0.7, 0.6, 1.1, 0x5a4a3a],
      [0, 0.1, -0.7, 0.4, 0.3, 0.4, ink],
      [0, 0.4, 0.4, 0.24, 0.9, 0.24, ink],
      [0, 1.2, 0.5, 0.3, 0.3, 0.44, ink],
      [0, 1.24, 0.8, 0.18, 0.14, 0.24, 0x3a3448],
      [0, 1.18, 0.44, 0.32, 0.16, 0.2, cream],
    ],
  },
  fix: {
    name: "Mend",
    line: "Some of the shield, and all four posts",
    price: 90,
    most: 99,
    rank: 1,
    base: [
      [0, 0, 0, 0.3, 1.1, 0.24, wood],
      [0, 1, 0, 1, 0.4, 0.4, steel],
      [0, 1.1, 0.21, 0.5, 0.2, 0.02, ice, 1],
    ],
  },
}
export const guns_ = (k: string): k is GunWork =>
  /^(turret|snower|mortar|coil|nest)$/.test(k)
export const stands = (k: string) =>
  guns_(k) || k === "bubbler" || k === "drums"
export const fences = (k: string) => k === "wall" || k === "zapper"
export const workable = (k: Built) => corps().rank >= works[k].rank
// What making one better costs, twice.
export const BETTER = 3
export const betterAt = (k: Built, level: number) =>
  Math.round((works[k].price * (level === 1 ? 0.75 : 1.25)) / 5) * 5
// A gold collar for each time.
export const collar = (level: number): Bit[] =>
  Array.from({ length: level - 1 }, (_, i): Bit => [
    0,
    0.22 + i * 0.26,
    0,
    0.74,
    0.12,
    0.74,
    gold,
    0.7,
  ])
