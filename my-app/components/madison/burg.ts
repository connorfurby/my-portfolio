import type { Bit } from "./engine"
import { flamingo } from "./models"

// Everything that can go on a raft: what it looks like at each size, what it
// costs, and what it does for the people around it. See mayor.ts for how a town
// lives, and hamlet.ts for how it is drawn.
const { cos, sin, floor, PI } = Math
export const LOT = 11
const lit = 0xffe9a8,
  brick = 0x9c4a4a,
  stone = 0xe2d2c0,
  cream = 0xfff1e2,
  slate = 0x4a4470,
  dark = 0x2c2a4e,
  steel = 0x8f88a0,
  wood = 0x8a5238,
  leaf = 0x3f8f5c,
  gold = 0xffd04a,
  red = 0xc5203a
export type Cat = "ways" | "homes" | "work" | "town" | "fun" | "ground"
export const cats: { id: Cat; name: string }[] = [
  { id: "ways", name: "Streets" },
  { id: "homes", name: "Homes" },
  { id: "work", name: "Work" },
  { id: "town", name: "Services" },
  { id: "fun", name: "Fun" },
  { id: "ground", name: "Ground" },
]
// What a building can be painted. The first is however it comes.
export const paints = [
  0, 0xc5203a, 0xe8703a, 0xf0b840, 0x5fa86a, 0x3f9a9a, 0x4a8ad8, 0x5a5ab0,
  0x9a5aa8, 0xf08aa8, 0xf4ece0, 0x8a7a94, 0x4a4058, 0x8a5a40, 0x7ac8d8,
  0xb8d870,
]
export type Piece = {
  id: string
  name: string
  cat: Cat
  // To put up, and to run for a week.
  cost: number
  keep: number
  // Beds and jobs, by size. Three numbers if it can grow.
  beds?: number[]
  jobs?: number[]
  // What it makes, or takes if below nought.
  power?: number
  // How much nicer it makes things nearby, and how many lots away that reaches.
  joy?: number
  reach?: number
  // Which service it is, if it is one.
  serves?: "fire" | "health" | "school" | "bus"
  // How many people have to live here first.
  need?: number
  one?: boolean
  line: string
  bits(size: number, paint: number): Bit[]
}
// ------------------------------------------------------------------- drawing
// Walls with rows of lit windows, cheap enough to have two hundred of.
const block = (
  w: number,
  d: number,
  h: number,
  tone: number,
  roof = slate,
  x0 = 0,
  z0 = 0,
  y0 = 0,
): Bit[] => {
  const out: Bit[] = [
      [x0, y0, z0, w, h, d, tone],
      [x0, y0 + h, z0, w + 0.5, 0.5, d + 0.5, roof],
    ],
    nx = floor((w - 1) / 1.9),
    nz = floor((d - 1) / 1.9)
  for (let y = 1; y < h - 1.4; y += 2.3)
    for (const s of [-1, 1]) {
      for (let i = 0; i < nx; i++) {
        const on = (i * 3 + y * 7 + s) % 5 > 1.4
        out.push([
          x0 + (i - (nx - 1) / 2) * 1.9,
          y0 + y,
          z0 + (s * d) / 2,
          1,
          1.3,
          0.16,
          on ? lit : dark,
          on ? 0.9 : 0,
        ])
      }
      for (let i = 0; i < nz; i++) {
        const on = (i * 5 + y * 3 + s) % 5 > 1.8
        out.push([
          x0 + (s * w) / 2,
          y0 + y,
          z0 + (i - (nz - 1) / 2) * 1.9,
          0.16,
          1.3,
          1,
          on ? lit : dark,
          on ? 0.9 : 0,
        ])
      }
    }
  return out
}
const tree = (x: number, z: number, s = 1, ink = leaf): Bit[] => [
    [x, 0, z, 0.5 * s, 2 * s, 0.5 * s, 0x6a4434],
    [x, 1.7 * s, z, 2.8 * s, 1.5 * s, 2.8 * s, ink],
    [x, 3 * s, z, 1.9 * s, 1.2 * s, 1.9 * s, ink],
  ],
  lamp = (x: number, z: number): Bit[] => [
    [x, 0, z, 0.2, 3.2, 0.2, dark],
    [x, 3.2, z, 0.6, 0.6, 0.6, lit, 1],
  ],
  bench = (x: number, z: number, side = false): Bit[] => [
    [x, 0.3, z, side ? 0.6 : 1.9, 0.2, side ? 1.9 : 0.6, wood],
    [
      x - (side ? 0.25 : 0),
      0.5,
      z - (side ? 0 : 0.25),
      side ? 0.12 : 1.9,
      0.6,
      side ? 1.9 : 0.12,
      wood,
    ],
  ],
  roofed = (
    w: number,
    d: number,
    y: number,
    ink: number,
    x = 0,
    z = 0,
  ): Bit[] =>
    [0, 1, 2, 3].map((i): Bit => [
      x,
      y + i * 0.75,
      z,
      w * (1 - i * 0.27),
      0.78,
      d,
      ink,
    ]),
  striped = (w: number, y: number, z: number, a: number): Bit[] =>
    Array.from({ length: Math.round(w) }, (_, i): Bit => [
      i - (Math.round(w) - 1) / 2,
      y,
      z,
      1,
      0.36,
      1.6,
      i % 2 ? cream : a,
    ]),
  turned = (b: Bit[], x: number, z: number, s = 1): Bit[] =>
    b.map(([a, y, c, w, h, d, ink, g]): Bit => [
      x + a * s,
      y * s + 0.14,
      z + c * s,
      w * s,
      h * s,
      d * s,
      ink,
      g,
    ]),
  spin = (n: number, f: (a: number, i: number) => Bit[]): Bit[] =>
    Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i)).flat()
const S = LOT - 0.3,
  lawn: Bit = [0, 0, 0, S, 0.14, S, 0x3f7a50],
  plaza: Bit = [0, 0, 0, S, 0.16, S, 0x8a7a94],
  yard: Bit = [0, 0, 0, S, 0.13, S, 0xb09a80]
// ------------------------------------------------------------ the first twelve
// These keep their places in the list, because towns sent before there was a
// mayor only say which number each one is.
export const pieces: Piece[] = [
  {
    id: "road",
    name: "Street",
    cat: "ways",
    cost: 10,
    keep: 0.3,
    line: "Joins up with whatever is next to it. Nothing opens without one.",
    bits: () => [[0, 0, 0, LOT, 0.12, LOT, 0x3a3458]],
  },
  {
    id: "house",
    name: "House",
    cat: "homes",
    cost: 60,
    keep: 0,
    beds: [5, 9, 16],
    power: -1,
    joy: 0.4,
    reach: 1,
    line: "A family, then two, then somebody’s cousins.",
    bits: (n, p) => {
      const c = p || [0xd8a078, 0xc8b098, 0xb88a78][n - 1]
      return n === 1
        ? [
            lawn,
            ...block(5.6, 5, 4.4, c, brick),
            ...roofed(5.8, 5.4, 4.8, brick),
            [1.7, 5.4, 1.2, 0.7, 2.6, 0.7, 0x5a3640],
            [0, 0, 2.6, 1.1, 2.1, 0.2, 0x5a3640],
            [0, 0, 4, 1, 0.18, 2.8, 0xb8a898],
            ...tree(-4, 3.6, 0.8),
          ]
        : n === 2
          ? [
              lawn,
              ...block(7, 5.6, 6.8, c, brick),
              ...roofed(7.3, 6, 7.2, slate),
              [2.4, 7.4, 1.2, 0.8, 3.2, 0.8, 0x5a3640],
              [0, 2.6, 3.5, 5, 0.3, 1.9, cream],
              ...[-2.2, 2.2].map((x): Bit => [x, 0, 4.2, 0.3, 2.6, 0.3, cream]),
              [0, 0, 2.9, 1.1, 2.1, 0.2, 0x5a3640],
              ...tree(-4.2, 3.8, 0.8),
              ...tree(4.2, -3.8, 0.9),
            ]
          : [
              lawn,
              ...block(4.2, 7, 9.2, c, brick, -2.4),
              ...block(4.2, 7, 9.2, p || 0xc8a888, slate, 2.4),
              ...roofed(4.4, 7.4, 9.6, brick, -2.4),
              ...roofed(4.4, 7.4, 9.6, slate, 2.4),
              ...[-2.4, 2.4].flatMap((x): Bit[] => [
                [x, 0, 4, 2.4, 0.6, 1.4, stone],
                [x, 0.5, 3.55, 1.1, 2.1, 0.2, 0x5a3640],
              ]),
              ...tree(0, 4.4, 0.6),
            ]
    },
  },
  {
    id: "flats",
    name: "Apartments",
    cat: "homes",
    cost: 380,
    keep: 1,
    beds: [30, 55, 90],
    power: -4,
    need: 40,
    line: "Lots of people on one lot. They will want somewhere to go.",
    bits: (n, p) => [
      plaza,
      ...block(8, 7.6, [10.6, 15.2, 22][n - 1], p || brick),
      [0, 0, 4, 2.6, 2.4, 0.6, stone],
      [2, [11, 15.6, 22.4][n - 1], 1, 2, 1.6, 2, slate],
      ...Array.from({ length: 2 + n * 2 }, (_, i): Bit => [
        i % 2 ? 2.8 : -2.8,
        3.2 + floor(i / 2) * 4.6,
        4.4,
        2,
        0.8,
        1.1,
        cream,
      ]),
      ...tree(-4.4, 4.4, 0.6),
    ],
  },
  {
    id: "tower",
    name: "Tower",
    cat: "homes",
    cost: 1500,
    keep: 4,
    beds: [120, 180, 260],
    power: -12,
    joy: -0.6,
    reach: 2,
    need: 400,
    line: "A whole neighborhood, straight up. Throws a long shadow.",
    bits: (n, p) => {
      const h = [26, 35, 46][n - 1],
        c = p || 0x5f6fa8
      return [
        plaza,
        ...block(7.4, 7.4, h * 0.7, c),
        ...block(5.4, 5.4, h * 0.3, c, slate, 0, 0, h * 0.7 + 0.4),
        [0, h + 0.8, 0, 0.3, 5, 0.3, steel],
        [0, h + 5.6, 0, 0.7, 0.7, 0.7, 0xff5454, 1],
        [0, 0, 4, 4, 2.8, 0.8, cream],
        [0, 0.2, 4.44, 3, 2.2, 0.1, lit, 1],
      ]
    },
  },
  {
    id: "hall",
    name: "Lecture hall",
    cat: "town",
    cost: 420,
    keep: 9,
    jobs: [14],
    power: -3,
    joy: 1.4,
    reach: 4,
    serves: "school",
    need: 60,
    line: "A school for everyone within four lots. Columns included.",
    bits: (_, p) => [
      lawn,
      ...block(9, 6.6, 7.6, p || stone, wood),
      ...[-3.2, -1.1, 1.1, 3.2].map((x): Bit => [
        x,
        0,
        4.3,
        0.7,
        6,
        0.7,
        cream,
      ]),
      [0, 6, 4.1, 8.4, 0.9, 1.6, cream],
      [0, 7, 4.1, 5, 0.8, 1.4, cream],
      [0, 0, 4.6, 8.6, 0.5, 1.6, stone],
    ],
  },
  {
    id: "dome",
    name: "Capitol",
    cat: "fun",
    cost: 6000,
    keep: 20,
    jobs: [60],
    power: -8,
    joy: 4,
    reach: 7,
    need: 1500,
    one: true,
    line: "One to a town. People move across the lake to be near it.",
    bits: (_, p) => [
      plaza,
      ...block(8.4, 8.4, 6, p || cream),
      [0, 6.4, 0, 5.4, 3.6, 5.4, p || cream],
      ...Array.from({ length: 6 }, (_, i): Bit => {
        const r = 4.8 * cos((i / 6) * 1.45)
        return [0, 10 + i * 0.8, 0, r, 0.85, r, 0xf2e4d4]
      }),
      [0, 14.8, 0, 0.9, 1.6, 0.9, cream],
      [0, 16.4, 0, 0.4, 1.4, 0.4, gold, 0.8],
      ...spin(4, (a) => [[cos(a) * 4.2, 0, sin(a) * 4.2, 2.4, 1, 2.4, stone]]),
    ],
  },
  {
    id: "shop",
    name: "Coffee shop",
    cat: "work",
    cost: 110,
    keep: 2,
    jobs: [4, 8, 14],
    power: -1,
    joy: 0.9,
    reach: 2,
    line: "Work for a few people, and a reason to leave the house for the rest.",
    bits: (n, p) => [
      plaza,
      ...block(8, 6, [4.6, 7.4, 10.4][n - 1], p || 0x8f5a70),
      ...striped(8, 2.8, 3.8, red),
      [0, 0.4, 3.04, 6, 2, 0.2, lit, 1],
      ...[-2.6, 2.4].flatMap((x): Bit[] => [
        [x, 0.1, 4.7, 0.3, 1, 0.3, dark],
        [x, 1.05, 4.7, 1.3, 0.14, 1.3, cream],
      ]),
      [-2.8, [5.1, 7.9, 10.9][n - 1], 0, 1.3, 1.5, 1.3, cream],
      [-1.9, [5.4, 8.2, 11.2][n - 1], 0, 0.5, 0.8, 0.3, cream],
    ],
  },
  {
    id: "stage",
    name: "Stadium",
    cat: "fun",
    cost: 2600,
    keep: 14,
    jobs: [30],
    power: -6,
    joy: 3,
    reach: 5,
    need: 700,
    line: "Saturdays pay for themselves. Sundays take some cleaning up.",
    bits: (_, p) => [
      [0, 0, 0, LOT - 0.4, 0.16, LOT - 0.4, leaf],
      ...[1, 2, 3, 4].flatMap((k): Bit[] => {
        const r = 3.2 + k * 0.5
        return [
          [-r, 0, 0, 0.55, k * 1.1, 9.4, k % 2 ? p || red : cream],
          [r, 0, 0, 0.55, k * 1.1, 9.4, k % 2 ? p || red : cream],
        ]
      }),
      [0, 0, -4.8, 6, 5.4, 0.6, dark],
      [0, 2.4, -4.45, 5, 2.4, 0.1, 0xffb03c, 1],
      ...[-3, -1, 1, 3].map((z): Bit => [
        0,
        0.17,
        z,
        5.4,
        0.03,
        0.2,
        0xffffff,
        0.5,
      ]),
    ],
  },
  {
    id: "park",
    name: "Park",
    cat: "fun",
    cost: 80,
    keep: 1.5,
    joy: 1.6,
    reach: 3,
    line: "Trees, a path and a bench. It fixes more than you’d think.",
    bits: () => [
      lawn,
      ...tree(-3, -3, 1.2),
      ...tree(3, -2.4, 1),
      ...tree(-2.6, 3, 0.9, 0xd0693e),
      ...tree(3, 3.4, 1.1),
      [0, 0.14, 0, 1.2, 0.06, LOT - 0.4, 0xc9a98e],
      ...bench(1.6, 0, true),
    ],
  },
  {
    id: "pond",
    name: "Pond",
    cat: "fun",
    cost: 70,
    keep: 1,
    joy: 1.3,
    reach: 2,
    line: "Comes with one swan. The swan is in charge.",
    bits: () => [
      lawn,
      [0, 0.05, 0, 8, 0.14, 6, 0x4a90e2, 0.2],
      [0, 0.05, 0, 6, 0.14, 8, 0x4a90e2, 0.2],
      [1.5, 0.2, 1, 0.8, 0.5, 0.5, 0xffffff],
      [1.9, 0.6, 1, 0.3, 0.5, 0.3, dark],
      ...tree(-4, -4, 0.8),
    ],
  },
  {
    id: "carillon",
    name: "Bell tower",
    cat: "fun",
    cost: 480,
    keep: 4,
    joy: 2.2,
    reach: 5,
    need: 150,
    line: "Heard five lots away, whether they asked or not.",
    bits: (_, p) => [
      lawn,
      [0, 0, 0, 3.6, 17, 3.6, p || stone],
      [0, 17, 0, 4.2, 0.6, 4.2, cream],
      ...[-1.4, 1.4].flatMap((x): Bit[] =>
        [-1.4, 1.4].map((z): Bit => [x, 17.6, z, 0.8, 3.6, 0.8, p || stone]),
      ),
      [0, 18.4, 0, 1.3, 1.5, 1.3, 0xffb03c, 0.7],
      [0, 21.2, 0, 4.2, 0.6, 4.2, cream],
      ...tree(3.8, 3.4, 0.8),
    ],
  },
  {
    id: "birds",
    name: "Flamingos",
    cat: "fun",
    cost: 40,
    keep: 0.2,
    joy: 0.9,
    reach: 2,
    line: "Nobody ever admits to putting them there.",
    bits: () => [
      lawn,
      ...[
        [-3, -2.6],
        [0.4, -3.6],
        [3.4, -1],
        [-1.6, 0.8],
        [1.8, 2.6],
        [-3.6, 3.6],
      ].flatMap(([x, z], i) =>
        i % 2
          ? turned(flamingo, x, z, 1.6)
          : turned(
              flamingo.map(([a, b, c, w, h, d, ink]): Bit => [
                c,
                b,
                a,
                d,
                h,
                w,
                ink,
              ]),
              x,
              z,
              1.6,
            ),
      ),
    ],
  },
  // ------------------------------------------------------------------ streets
  {
    id: "path",
    name: "Bike path",
    cat: "ways",
    cost: 6,
    keep: 0.1,
    joy: 0.25,
    reach: 1,
    line: "Homes can open onto one, and nobody has to listen to a truck.",
    bits: () => [
      lawn,
      [0, 0.05, 0, 3.4, 0.14, LOT, 0xc9a98e],
      [0, 0.1, 0, LOT, 0.1, 3.4, 0xc9a98e],
      ...tree(-4, 4, 0.6),
      ...tree(4, -4, 0.7),
      ...lamp(-2.4, -2.4),
    ],
  },
  {
    id: "stop",
    name: "Bus station",
    cat: "ways",
    cost: 160,
    keep: 4,
    jobs: [3],
    power: -1,
    joy: 0.5,
    reach: 5,
    serves: "bus",
    need: 80,
    line: "Everyone within five lots drives less and complains about the 80.",
    bits: (_, p) => [
      plaza,
      [0, 3.6, -1.6, 9.4, 0.4, 3, p || 0x3f9a9a],
      ...[-4, 0, 4].map((x): Bit => [x, 0, -2.6, 0.3, 3.6, 0.3, steel]),
      ...bench(-2, -2),
      ...bench(2, -2),
      [0.4, 0.5, 2.8, 7, 2.6, 2.4, cream],
      [0.4, 0.5, 2.8, 7.06, 0.7, 2.46, red],
      [0.4, 1.7, 2.8, 6.6, 0.9, 2.46, dark, 0.2],
      ...[-2, 2.6].map((x): Bit => [x, 0.12, 2.8, 0.9, 0.9, 2.5, 0x1a1433]),
      ...lamp(-4.8, 4.6),
    ],
  },
  // -------------------------------------------------------------------- homes
  {
    id: "dorm",
    name: "Dorm",
    cat: "homes",
    cost: 520,
    keep: 3,
    beds: [45, 70, 105],
    power: -5,
    joy: 0.3,
    reach: 2,
    need: 120,
    line: "Forty-five students and one microwave.",
    bits: (n, p) => {
      const h = [7.6, 10, 14.4][n - 1],
        c = p || 0xb8875f
      return [
        lawn,
        ...block(9.4, 3.6, h, c, wood, 0, -3),
        ...block(3.6, 6, h - 2.3, c, wood, -2.9, 1.8),
        ...block(3.6, 6, h - 2.3, c, wood, 2.9, 1.8),
        ...bench(0, 2),
        ...lamp(0, 4),
      ]
    },
  },
  {
    id: "coop",
    name: "Lake house",
    cat: "homes",
    cost: 260,
    keep: 1,
    beds: [8, 14, 20],
    power: -1,
    joy: 1,
    reach: 2,
    need: 60,
    line: "Not many beds, but everybody wants one of them.",
    bits: (n, p) => {
      const h = 3.6 + n * 1.6
      return [
        lawn,
        ...block(6.6, 5.6, h, p || 0x6a9ab8, cream, 0.6),
        ...roofed(7, 6, h + 0.4, 0x5a4a6a, 0.6),
        [0.6, 0, 3.6, 6.6, 0.8, 2, wood],
        ...[-2.4, 0.6, 3.6].map((x): Bit => [
          x,
          0.8,
          4.4,
          0.24,
          2.4,
          0.24,
          cream,
        ]),
        [0.6, 3.2, 3.6, 7, 0.3, 2.2, cream],
        [-4.2, 0, 0, 1.4, 0.9, 4, red],
        ...tree(-4, -4, 1),
      ]
    },
  },
  // --------------------------------------------------------------------- work
  {
    id: "market",
    name: "Farmers’ market",
    cat: "work",
    cost: 90,
    keep: 1,
    jobs: [6],
    joy: 1.2,
    reach: 3,
    line: "Walk it counterclockwise or people will talk.",
    bits: () => [
      yard,
      ...[
        [-3, -3, red],
        [3, -3, leaf],
        [-3, 3, gold],
        [3, 3, 0x4a8ad8],
        [0, 0, 0xf08aa8],
      ].flatMap(([x, z, c]): Bit[] => [
        [x, 0, z, 2.6, 1, 1.6, wood],
        [x, 1, z, 2.3, 0.35, 1.3, c, 0.1],
        [x, 2.8, z, 3.2, 0.3, 2.6, c],
        [x, 3.1, z, 2, 0.3, 1.6, cream],
        ...[-1.4, 1.4].map((a): Bit => [
          x + a,
          0,
          z + 1,
          0.14,
          2.8,
          0.14,
          steel,
        ]),
      ]),
    ],
  },
  {
    id: "diner",
    name: "Diner",
    cat: "work",
    cost: 240,
    keep: 3,
    jobs: [9, 16, 24],
    power: -2,
    joy: 1,
    reach: 3,
    need: 90,
    line: "Open until the last person goes home. Nobody goes home.",
    bits: (n, p) => [
      plaza,
      ...block(9, 5.4, 4 + (n - 1) * 2.4, p || 0x7ac8d8, cream),
      [0, 0.8, 2.74, 8, 1.8, 0.14, lit, 1],
      [0, 4.6 + (n - 1) * 2.4, 1.4, 6.6, 2, 0.4, red, 0.5],
      [0, 5 + (n - 1) * 2.4, 1.64, 5.4, 1.1, 0.1, lit, 1],
      [0, 2.9, 3, 9.3, 0.3, 1, red],
      ...[-3, 0, 3].flatMap((x): Bit[] => [
        [x, 0.1, 4.4, 0.3, 0.9, 0.3, steel],
        [x, 1, 4.4, 1.4, 0.14, 1.2, red],
      ]),
    ],
  },
  {
    id: "brewery",
    name: "Brewery",
    cat: "work",
    cost: 620,
    keep: 6,
    jobs: [22, 34, 50],
    power: -4,
    joy: 0.8,
    reach: 2,
    need: 260,
    line: "Copper kettles in the window, and a smell the neighbors have opinions on.",
    bits: (n, p) => [
      plaza,
      ...block(6.4, 7.6, 5 + n * 2, p || brick, slate, -1.6),
      ...[0, 1].flatMap((i): Bit[] => [
        [3.4, 0, -2.4 + i * 3.6, 2.6, 6 + n, 2.6, 0xd8924a, 0.15],
        [3.4, 6 + n, -2.4 + i * 3.6, 1.6, 0.8, 1.6, 0xe8a85a, 0.2],
      ]),
      [-3.4, 5 + n * 2, -2, 1, 4, 1, 0x6a3a3a],
      [-1.6, 0, 4, 2.4, 2.4, 0.4, lit, 1],
    ],
  },
  {
    id: "lab",
    name: "Research lab",
    cat: "work",
    cost: 1100,
    keep: 10,
    jobs: [45, 70, 110],
    power: -8,
    joy: 0.4,
    reach: 2,
    need: 350,
    line: "They invented vitamin D in one of these. Yours is mostly emails.",
    bits: (n, p) => [
      plaza,
      ...block(9, 6, 6 + n * 3, p || 0xd8e0ea, steel, 0, -1),
      [0, 0.4, 2.1, 7.4, 4 + n * 3, 0.3, 0x5aa8d8, 0.5],
      [-2.6, 6.4 + n * 3, -1, 2, 2.4, 2, steel],
      [2.4, 6.4 + n * 3, -1, 3, 0.6, 3, steel],
      [2.4, 7 + n * 3, -1, 2.2, 1.6, 0.4, cream],
      ...tree(-4, 4, 0.7),
      ...tree(4, 4, 0.7),
    ],
  },
  {
    id: "offices",
    name: "Offices",
    cat: "work",
    cost: 1900,
    keep: 12,
    jobs: [90, 140, 210],
    power: -12,
    joy: -0.2,
    reach: 1,
    need: 650,
    line: "Glass, elevators and a plant somebody else waters.",
    bits: (n, p) => {
      const h = [18, 26, 36][n - 1]
      return [
        plaza,
        [0, 0, 0, 8, h, 8, p || 0x4a7ab0],
        ...Array.from({ length: floor(h / 2.3) }, (_, i): Bit => [
          0,
          1 + i * 2.3,
          0,
          8.1,
          1.4,
          8.1,
          (i * 7) % 3 ? 0x8ad0f0 : lit,
          (i * 7) % 3 ? 0.35 : 0.9,
        ]),
        ...[-4, 4].flatMap((x) =>
          [-4, 4].map((z): Bit => [x, 0, z, 0.5, h + 0.4, 0.5, cream]),
        ),
        [0, h, 0, 4, 1.4, 4, slate],
      ]
    },
  },
  {
    id: "barn",
    name: "Dairy barn",
    cat: "work",
    cost: 180,
    keep: 2,
    jobs: [8],
    joy: 0.5,
    reach: 2,
    need: 30,
    line: "Red, obviously. The cows clock in at five.",
    bits: (_, p) => [
      lawn,
      ...block(6, 7, 4.6, p || 0xb03038, cream, -1.4),
      ...roofed(6.4, 7.4, 5, 0x5a4a5a, -1.4),
      [-1.4, 0, 3.6, 2.4, 3, 0.2, cream],
      [3.6, 0, -2.4, 2.6, 9, 2.6, 0xd8d0dc],
      [3.6, 9, -2.4, 1.8, 0.9, 1.8, steel],
      ...[
        [3.2, 2],
        [4, 4],
      ].flatMap(([x, z]): Bit[] => [
        [x, 0.6, z, 1.6, 0.9, 0.8, 0xffffff],
        [x + 0.3, 0.8, z, 0.6, 0.6, 0.84, 0x1a1433],
        [x + 1, 1.1, z, 0.5, 0.5, 0.5, 0xffffff],
        ...[-0.6, 0.6].map((a): Bit => [x + a, 0, z, 0.2, 0.6, 0.6, 0xffffff]),
      ]),
    ],
  },
  // ----------------------------------------------------------------- services
  {
    id: "wind",
    name: "Windmill",
    cat: "town",
    cost: 220,
    keep: 2,
    power: 14,
    joy: -0.2,
    reach: 1,
    line: "Power for fourteen houses, as long as there’s a lake.",
    bits: () => [
      lawn,
      [0, 0, 0, 1.4, 6, 1.4, cream],
      [0, 6, 0, 1, 8, 1, cream],
      [0, 13.6, 0.2, 1.2, 1.2, 2, cream],
      [0, 0.1, 4, 3, 0.8, 1.4, steel],
    ],
  },
  {
    id: "sun",
    name: "Solar field",
    cat: "town",
    cost: 520,
    keep: 2,
    power: 30,
    need: 150,
    line: "Quiet, flat, and does nothing at all in January.",
    bits: () => [
      lawn,
      ...[-3.6, 0, 3.6].flatMap((z) =>
        [-3.4, 0, 3.4].flatMap((x): Bit[] => [
          [x, 0, z, 0.2, 1.2, 0.2, steel],
          [x, 1.1, z + 0.4, 3, 0.16, 1.1, 0x26407c, 0.35],
          [x, 1.5, z - 0.5, 3, 0.16, 1, 0x3a5aa8, 0.35],
        ]),
      ),
    ],
  },
  {
    id: "plant",
    name: "Power plant",
    cat: "town",
    cost: 900,
    keep: 12,
    jobs: [18],
    power: 90,
    joy: -2.4,
    reach: 3,
    need: 250,
    line: "Runs the whole raft. Nobody wants to live beside it.",
    bits: (_, p) => [
      yard,
      ...block(6, 8, 6, p || 0x8a7a94, slate, -2),
      ...[-2.6, 1].flatMap((z): Bit[] => [
        [3, 0, z, 2.2, 13, 2.2, stone],
        [3, 11, z, 2.3, 1, 2.3, red],
        [3, 13, z, 1.4, 0.3, 1.4, dark],
      ]),
      [3, 0, 4, 3, 1.6, 1.6, dark],
    ],
  },
  {
    id: "fire",
    name: "Fire station",
    cat: "town",
    cost: 260,
    keep: 7,
    jobs: [8],
    power: -1,
    joy: 0.6,
    reach: 5,
    serves: "fire",
    need: 100,
    line: "Two doors, one pole, and a Dalmatian on nights.",
    bits: (_, p) => [
      plaza,
      ...block(8.6, 6, 5, p || brick, cream, 0, -1),
      ...[-2.2, 2.2].map((x): Bit => [x, 0.1, 2.06, 3, 3.4, 0.16, red, 0.2]),
      [3.2, 5.4, -2, 2.2, 5.4, 2.2, p || brick],
      [3.2, 10.8, -2, 2.6, 0.5, 2.6, cream],
      [-2.2, 0.4, 3.8, 1.8, 1.6, 3, red],
      [-2.2, 1.2, 4.6, 1.84, 0.7, 1, 0x8ad0f0, 0.4],
      [-2.2, 2, 4.4, 1, 0.3, 0.4, 0x4a8aff, 1],
    ],
  },
  {
    id: "clinic",
    name: "Clinic",
    cat: "town",
    cost: 340,
    keep: 9,
    jobs: [14],
    power: -3,
    joy: 0.7,
    reach: 5,
    serves: "health",
    need: 160,
    line: "The waiting room has one magazine. It’s about boats.",
    bits: (_, p) => [
      plaza,
      ...block(8.4, 6.6, 7.4, p || cream, 0x5aa8a8),
      [0, 8, 0, 2.6, 2.6, 0.5, cream],
      [0, 8.9, 0.3, 1.9, 0.6, 0.1, red, 0.8],
      [0, 8.25, 0.3, 0.6, 1.9, 0.1, red, 0.8],
      [0, 2.8, 4, 4.4, 0.3, 2, 0x5aa8a8],
      ...[-1.8, 1.8].map((x): Bit => [x, 0, 4.7, 0.24, 2.8, 0.24, steel]),
    ],
  },
  {
    id: "books",
    name: "Library",
    cat: "town",
    cost: 780,
    keep: 9,
    jobs: [16],
    power: -3,
    joy: 2,
    reach: 5,
    serves: "school",
    need: 300,
    line: "A school and a quiet place. Mostly quiet.",
    bits: (_, p) => [
      lawn,
      ...block(9.6, 7, 9.8, p || 0xc8b8a8, 0x6a8a7a, 0, -1),
      [0, 0, 3.2, 9.8, 1, 1.8, stone],
      ...[-3.8, -1.9, 0, 1.9, 3.8].map((x): Bit => [
        x,
        1,
        3.2,
        0.7,
        7,
        0.7,
        cream,
      ]),
      [0, 8, 3.1, 9.6, 1.2, 1.6, cream],
      ...tree(-4.6, 4.8, 0.5),
      ...tree(4.6, 4.8, 0.5),
    ],
  },
  {
    id: "observe",
    name: "Observatory",
    cat: "town",
    cost: 700,
    keep: 4,
    jobs: [6],
    power: -1,
    joy: 2.4,
    reach: 4,
    need: 220,
    line: "The one tall thing nobody complains about.",
    bits: (_, p) => [
      lawn,
      ...block(6, 6, 5, p || stone, cream),
      ...Array.from({ length: 4 }, (_, i): Bit => {
        const r = 4.8 * cos((i / 4) * 1.4)
        return [0, 5.4 + i * 0.9, 0, r, 0.95, r, 0x8ab0a8]
      }),
      [0, 6, 1.6, 0.7, 2.6, 1.6, dark],
      [0, 6.6, 2.4, 0.5, 0.5, 1.8, cream],
      ...tree(-4.2, 3.6, 0.7),
    ],
  },
  // ---------------------------------------------------------------------- fun
  {
    id: "terrace",
    name: "Terrace",
    cat: "fun",
    cost: 300,
    keep: 3,
    jobs: [5],
    joy: 2.6,
    reach: 4,
    need: 110,
    line: "Sunburst chairs in three colors. There are never enough.",
    bits: () => [
      yard,
      ...[
        [-3, -3],
        [0.4, -3.4],
        [3, -1.4],
        [-2.6, 0.6],
        [1, 1],
        [3, 3.2],
        [-3, 3.8],
        [-0.4, 4],
      ].flatMap(([x, z], i): Bit[] => {
        const c = [0xf9772f, 0x54b86a, gold][i % 3]
        return [
          [x, 0.8, z, 1.3, 0.1, 1.3, cream],
          [x, 0.1, z, 0.16, 0.7, 0.16, steel],
          ...[-1, 1].flatMap((s): Bit[] => [
            [x + s * 1.2, 0.45, z, 0.7, 0.12, 0.7, c],
            [x + s * 1.5, 0.55, z, 0.1, 0.9, 0.7, c],
          ]),
        ]
      }),
      ...tree(-4.4, -4.4, 0.8),
      ...lamp(4.8, -4.8),
    ],
  },
  {
    id: "rink",
    name: "Ice rink",
    cat: "fun",
    cost: 360,
    keep: 5,
    jobs: [4],
    power: -4,
    joy: 1.8,
    reach: 3,
    need: 180,
    line: "Frozen all year, which the power bill will mention.",
    bits: () => [
      plaza,
      [0, 0.1, 0, 9, 0.16, 7, 0xe8f6ff, 0.35],
      [0, 0.27, 0, 0.16, 0.02, 7, red, 0.4],
      ...[-3, 3].map((x): Bit => [x, 0.27, 0, 0.14, 0.02, 7, 0x4a8ad8, 0.4]),
      ...[-3.6, 3.6].map((z): Bit => [0, 0.1, z, 9.2, 0.9, 0.2, cream]),
      ...[-4.6, 4.6].map((x): Bit => [x, 0.1, 0, 0.2, 0.9, 7.2, cream]),
      ...lamp(-4.8, -4.8),
      ...lamp(4.8, 4.8),
    ],
  },
  {
    id: "wheel",
    name: "Ferris wheel",
    cat: "fun",
    cost: 850,
    keep: 7,
    jobs: [6],
    power: -5,
    joy: 3,
    reach: 5,
    need: 320,
    line: "The county fair never quite left.",
    bits: () => [
      plaza,
      ...[-1.4, 1.4].flatMap((z): Bit[] => [
        [-1.8, 0, z, 0.4, 7.4, 0.4, cream],
        [1.8, 0, z, 0.4, 7.4, 0.4, cream],
        [0, 7, z, 4, 0.5, 0.4, cream],
      ]),
      [0, 0, 4, 3, 2.2, 1.6, red],
      ...striped(3, 2.2, 4, gold),
    ],
  },
  {
    id: "beach",
    name: "Beach",
    cat: "fun",
    cost: 130,
    keep: 1,
    joy: 1.7,
    reach: 3,
    need: 50,
    line: "Somebody trucked the sand in. Nobody asks from where.",
    bits: () => [
      [0, 0, 0, S, 0.14, S, 0xf0d8a0],
      [0, 0.02, 3.8, S, 0.14, 3, 0x4a90e2, 0.2],
      ...[
        [-3, -1, red],
        [1, -2.6, 0x4a8ad8],
        [3.6, 0.4, gold],
      ].flatMap(([x, z, c]): Bit[] => [
        [x, 0, z, 0.16, 2.8, 0.16, cream],
        [x, 2.6, z, 2.8, 0.3, 2.8, c],
        [x, 2.9, z, 1.6, 0.3, 1.6, cream],
        [x + 1, 0.14, z + 1.2, 0.9, 0.08, 1.8, c],
      ]),
      [-3.4, 0, -4.4, 1.6, 3.4, 1.6, cream],
      [-3.4, 3.4, -4.4, 2.4, 0.4, 2.4, red],
    ],
  },
  {
    id: "garden",
    name: "Garden",
    cat: "fun",
    cost: 100,
    keep: 1.5,
    joy: 1.5,
    reach: 2,
    line: "Peonies in June, and good intentions the rest of the year.",
    bits: () => [
      lawn,
      ...[-3.4, 0, 3.4].flatMap((z, j) =>
        [-3.4, 0, 3.4].flatMap((x, i): Bit[] =>
          i === 1 && j === 1
            ? [
                [0, 0, 0, 3, 0.6, 3, stone],
                [0, 0.5, 0, 2.4, 0.2, 2.4, 0x4a90e2, 0.3],
                [0, 0.5, 0, 0.4, 1.8, 0.4, stone],
                [0, 2.2, 0, 0.9, 0.3, 0.9, 0xa8e0ff, 0.5],
              ]
            : [
                [x, 0, z, 2.6, 0.5, 2.6, 0x5a4034],
                [
                  x,
                  0.4,
                  z,
                  2.3,
                  0.6,
                  2.3,
                  [0xf08aa8, gold, 0xb06ad8, red][(i + j * 2) % 4],
                  0.12,
                ],
                [x, 0.9, z, 1.4, 0.3, 1.4, leaf],
              ],
        ),
      ),
    ],
  },
  {
    id: "abe",
    name: "Statue",
    cat: "fun",
    cost: 150,
    keep: 0.5,
    joy: 1.4,
    reach: 3,
    need: 70,
    line: "Sits, thinks, gets his foot rubbed before exams.",
    bits: () => [
      plaza,
      [0, 0, 0, 5, 0.6, 5, stone],
      [0, 0.6, 0, 3, 2, 3, stone],
      [0, 2.6, -0.4, 2.2, 1.3, 1.8, 0x5a8a78],
      [0, 3.6, -0.7, 1.6, 2, 1, 0x5a8a78],
      [0, 5.6, -0.6, 0.8, 1, 0.8, 0x5a8a78],
      [0, 3.4, 0.6, 1.4, 0.6, 1.2, 0x5a8a78],
      [0, 2.6, 1.1, 1.3, 1, 0.4, 0x5a8a78],
      ...bench(-4, 0, true),
      ...bench(4, 0, true),
      ...lamp(-4.6, -4.6),
      ...lamp(4.6, 4.6),
    ],
  },
  {
    id: "camp",
    name: "Campfire",
    cat: "fun",
    cost: 45,
    keep: 0.4,
    joy: 1,
    reach: 2,
    line: "S’mores and somebody’s guitar. The guitar is optional.",
    bits: () => [
      lawn,
      ...spin(7, (a) => [[cos(a) * 1, 0.1, sin(a) * 1, 0.6, 0.4, 0.6, steel]]),
      [0, 0.1, 0, 1.2, 0.4, 0.4, wood],
      [0, 0.4, 0, 0.8, 1, 0.8, 0xff7a3a, 1],
      [0, 1.2, 0, 0.4, 0.8, 0.4, gold, 1],
      ...spin(5, (a) => [[cos(a) * 3, 0.1, sin(a) * 3, 1.5, 0.6, 1.1, wood]]),
      ...tree(-4.2, -4.2, 1.1),
      ...tree(4.2, 4, 1),
    ],
  },
]
export const kOf = (id: string) => pieces.findIndex((p) => p.id === id)
export const ROAD = kOf("road"),
  PATH = kOf("path"),
  WIND = kOf("wind"),
  WHEEL = kOf("wheel")
// What a bare lot is covered in.
export const grounds: {
  id: string
  name: string
  ink: number
  bits?: Bit[]
}[] = [
  { id: "grass", name: "Grass", ink: 0x37604c },
  { id: "sand", name: "Sand", ink: 0xe8d09a },
  { id: "brick", name: "Paving", ink: 0x9a7a88 },
  { id: "water", name: "Water", ink: 0x4a90e2 },
  {
    id: "bloom",
    name: "Flowers",
    ink: 0x4a8a58,
    bits: Array.from({ length: 16 }, (_, i): Bit => [
      ((i % 4) - 1.5) * 2.5 + sin(i * 9) * 0.6,
      0.1,
      (floor(i / 4) - 1.5) * 2.5 + cos(i * 7) * 0.6,
      0.6,
      0.5,
      0.6,
      [0xf08aa8, gold, cream, 0xb06ad8][(i * 7) % 4],
      0.2,
    ]),
  },
  {
    id: "woods",
    name: "Woods",
    ink: 0x2f5644,
    bits: [
      ...tree(-3, -3, 1.3),
      ...tree(2, -3.6, 1.1),
      ...tree(-0.4, 0.4, 1.5, 0x357a50),
      ...tree(3.6, 1, 1.2),
      ...tree(-3.4, 3.4, 1.1, 0x357a50),
      ...tree(1.4, 3.8, 1.3),
    ],
  },
  { id: "snow", name: "Snow", ink: 0xf0f4ff },
]
// Streets draw themselves by which sides they carry on to: north, east, south,
// west, as bits.
export const street = (sides: number, walk: boolean): Bit[] => {
  const kerb = 0xb8a8b8,
    out: Bit[] = walk
      ? [lawn, [0, 0.03, 0, 3.4, 0.14, 3.4, 0xc9a98e]]
      : [[0, 0, 0, LOT, 0.12, LOT, 0x3a3458]],
    n = [1, 2, 4, 8].filter((b) => sides & b).length
  ;[0, 1, 2, 3].forEach((q) => {
    const on = sides & (1 << q),
      // Out from the middle toward that side.
      u = [0, 1, 0, -1][q],
      v = [-1, 0, 1, 0][q],
      along = u !== 0
    if (walk) {
      if (on || !sides)
        out.push([
          u * 3.6,
          0.03,
          v * 3.6,
          along ? 3.8 : 3.4,
          0.14,
          along ? 3.4 : 3.8,
          0xc9a98e,
        ])
      return
    }
    if (!on) {
      // A sidewalk where it stops, with a lamp on two of them.
      out.push([
        u * 4.75,
        0,
        v * 4.75,
        along ? 1.5 : LOT,
        0.26,
        along ? LOT : 1.5,
        kerb,
      ])
      if (q > 1)
        out.push(...lamp(u * 4.9 + (along ? 0 : 3), v * 4.9 + (along ? 3 : 0)))
      else
        out.push(
          ...tree(u * 4.9 - (along ? 0 : 3), v * 4.9 - (along ? 3 : 0), 0.5),
        )
      return
    }
    for (const s of [-1, 1])
      out.push([
        u * 4.75 + (along ? 0 : s * 4.75),
        0,
        v * 4.75 + (along ? s * 4.75 : 0),
        1.5,
        0.26,
        1.5,
        kerb,
      ])
    if (n > 2)
      // Crosswalks at the corners.
      for (let i = -2; i <= 2; i++)
        out.push([
          u * 3.4 + (along ? 0 : i * 1.3),
          0.12,
          v * 3.4 + (along ? i * 1.3 : 0),
          along ? 1.3 : 0.7,
          0.02,
          along ? 0.7 : 1.3,
          cream,
          0.3,
        ])
    else
      for (const d of [1.4, 4.2])
        out.push([
          u * d,
          0.12,
          v * d,
          along ? 1.6 : 0.28,
          0.02,
          along ? 0.28 : 1.6,
          gold,
          0.3,
        ])
  })
  return out
}
