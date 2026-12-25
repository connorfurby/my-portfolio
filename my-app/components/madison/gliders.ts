import type { Bit } from "./engine"
import { canopy, flamingo } from "./models"
import { owns, purse, levelOf } from "./purse"
import { read } from "./best"

// What somebody hangs from on the way down. They all fly the same; they do not
// all look the same. Bars are where the hands are, a little over the head.
const { abs, cos, sin, PI } = Math
const ink = 0x1a1433,
  red = 0xc5203a,
  cream = 0xfff1e2,
  gold = 0xffd04a,
  sky = 0x4a90e2,
  mint = 0x7addd6,
  steel = 0xb0a8be,
  wood = 0x8a5238,
  green = 0x54b86a,
  pink = 0xfb829c
export type Glider = {
  id: string
  name: string
  line: string
  price: number
  // Or what has to happen first.
  need?: { word: string; now(): number; goal: number }
  bits: Bit[]
  // What comes off the ends of it.
  wake: [number, number]
}
const times = <T>(n: number, f: (i: number) => T) =>
    Array.from({ length: n }, (_, i) => f(i)),
  bar: Bit = [0, 2.98, 0, 1.3, 0.09, 0.09, ink],
  // Two lines from the bar up to a wing.
  lines = (x: number, y: number, z = 0): Bit[] =>
    [-1, 1].flatMap((s) =>
      times(6, (i): Bit => {
        const k = i / 5
        return [
          s * (0.5 + (x - 0.5) * k),
          3 + (y - 3) * k,
          z * k,
          0.05,
          (y - 3) / 5 + 0.05,
          0.05,
          ink,
        ]
      }),
    ),
  // A swept wing, in steps out from the middle.
  wing = (
    span: number,
    deep: number,
    y: number,
    rise: number,
    sweep: number,
    paint: (i: number, n: number) => number,
    n = 7,
    thick = 0.12,
  ): Bit[] =>
    [-1, 1].flatMap((s) =>
      times(n, (i): Bit => {
        const k = (i + 0.5) / n
        return [
          s * k * span,
          y + rise * k,
          -sweep * k,
          span / n + 0.04,
          thick,
          deep * (1 - k * 0.72),
          paint(i, n),
        ]
      }),
    ),
  moved = (bits: Bit[], x: number, y: number, z: number, by = 1): Bit[] =>
    bits.map((b) => {
      const c = [...b] as unknown as Bit
      c[0] = b[0] * by + x
      c[1] = b[1] * by + y
      c[2] = b[2] * by + z
      c[3] = b[3] * by
      c[4] = b[4] * by
      c[5] = b[5] * by
      return c
    })
const goose = (x: number, z: number): Bit[] =>
  moved(
    [
      [0, 0, 0, 0.7, 0.6, 1.5, 0x9a8468],
      [0, 0.02, -0.7, 0.5, 0.3, 0.5, cream],
      [0, 0.5, 0.6, 0.24, 0.9, 0.24, ink],
      [0, 1.3, 0.72, 0.3, 0.32, 0.5, ink],
      [0, 1.32, 0.72, 0.32, 0.14, 0.24, cream],
      [0, 1.34, 1.04, 0.16, 0.12, 0.22, 0x3a3040],
      [-0.8, 0.46, 0, 1.1, 0.12, 0.8, 0x7a6850],
      [0.8, 0.46, 0, 1.1, 0.12, 0.8, 0x7a6850],
      [-1.6, 0.66, -0.1, 0.8, 0.1, 0.6, 0x5a4c40],
      [1.6, 0.66, -0.1, 0.8, 0.1, 0.6, 0x5a4c40],
    ],
    x,
    4.4,
    z,
  )
const wins = () => {
  try {
    return Number(localStorage.getItem("madison-bus-wins")) || 0
  } catch {
    return 0
  }
}
const level = () => levelOf(purse().xp)
export const gliders: Glider[] = [
  {
    id: "canopy",
    name: "The old faithful",
    line: "Red, cream and very hard to break.",
    price: 0,
    bits: canopy.slice(0, -5),
    wake: [red, cream],
  },
  {
    id: "brolly",
    name: "Good umbrella",
    line: "Not what it’s for. Works anyway.",
    price: 120,
    bits: [
      ...times(9, (i): Bit => {
        const a = (i / 8) * PI * 2
        return i === 8
          ? [0, 5.5, 0, 1.3, 0.3, 1.3, cream]
          : [
              sin(a) * 1.35,
              5.1,
              cos(a) * 1.35,
              1.25,
              0.26,
              1.25,
              i % 2 ? red : cream,
            ]
      }),
      ...times(8, (i): Bit => {
        const a = ((i + 0.5) / 8) * PI * 2
        return [
          sin(a) * 2.1,
          4.74,
          cos(a) * 2.1,
          0.9,
          0.24,
          0.9,
          i % 2 ? cream : red,
        ]
      }),
      [0, 3, 0, 0.1, 2.6, 0.1, steel],
      [0, 5.8, 0, 0.12, 0.5, 0.12, steel],
      [0, 2.86, 0, 0.5, 0.14, 0.14, wood],
    ],
    wake: [cream, red],
  },
  {
    id: "delta",
    name: "Bluff runner",
    line: "Built for Blackhawk Ridge, borrowed for this.",
    price: 260,
    bits: [
      ...wing(4.6, 2.7, 4.6, 0.5, 1.9, (i) =>
        i % 3 === 0 ? 0xf9772f : i % 3 === 1 ? gold : cream,
      ),
      [0, 4.56, 0.1, 0.18, 0.2, 3.2, ink],
      ...lines(1.2, 4.6),
      bar,
    ],
    wake: [0xf9772f, gold],
  },
  {
    id: "cheese",
    name: "Two-year cheddar",
    line: "Aged, sharp, and surprisingly aerodynamic.",
    price: 380,
    bits: [
      ...times(7, (i): Bit => [
        0,
        4.5,
        1.8 - i * 0.6,
        0.7 + i * 0.86,
        0.9,
        0.62,
        i % 2 ? 0xffc53a : 0xffb82a,
        0.15,
      ]),
      ...(
        [
          [-0.7, -0.9],
          [1.1, -1.5],
          [0.2, 0.3],
          [-1.9, -1.8],
          [1.9, -1.9],
        ] as const
      ).map(([x, z]): Bit => [x, 4.46, z, 0.5, 0.06, 0.4, 0xd88a1a]),
      [0, 5.38, -1.5, 5.2, 0.08, 1, 0xfff0a0, 0.2],
      ...lines(1.3, 4.5, -0.8),
      bar,
    ],
    wake: [0xffc53a, 0xfff0a0],
  },
  {
    id: "paper",
    name: "Lecture notes",
    line: "Week nine. You weren’t using them.",
    price: 220,
    bits: [
      ...times(9, (i): Bit => [
        0,
        4.7 + i * 0.02,
        2.6 - i * 0.6,
        0.3 + i * 0.62,
        0.08,
        0.62,
        i % 2 ? 0xf4f0ff : 0xffffff,
      ]),
      [0, 4.1, -0.4, 0.12, 0.7, 4.6, 0xdcd6ee],
      ...times(5, (i): Bit => [
        0,
        4.92,
        0.4 - i * 0.6,
        1.1 + i * 0.5,
        0.03,
        0.08,
        0x8ab0ff,
      ]),
      ...lines(0.7, 4.6),
      bar,
    ],
    wake: [0xffffff, 0x8ab0ff],
  },
  {
    id: "chair",
    name: "Balcony seating",
    line: "One Terrace chair, eleven balloons.",
    price: 420,
    bits: [
      ...(
        [
          [-1.2, 0, 0, red],
          [0, 0.4, 0.3, gold],
          [1.2, 0, 0, green],
          [-0.6, 0.9, 0.7, sky],
          [0.7, 0.9, 0.6, 0xf9772f],
          [0, 1.4, 0, pink],
          [-1.8, 0.8, -0.4, cream],
          [1.8, 0.8, -0.4, 0x8f6bd8],
          [-0.7, 0.7, -1, green],
          [0.7, 0.7, -1, red],
          [0, 0.1, -0.7, mint],
        ] as const
      ).flatMap(([x, y, z, c]): Bit[] => [
        [x, 5 + y, z, 0.96, 0.96, 0.96, c, 0.12],
        [x, 4.86 + y, z, 0.5, 0.2, 0.5, c],
        [x - 0.2, 5.6 + y, z + 0.44, 0.2, 0.2, 0.12, cream, 0.4],
        [x * 0.6, 3.3, z * 0.6, 0.04, 1.7 + y, 0.04, cream],
      ]),
      // The seat it all hangs from.
      [0, 3.2, 0, 1.1, 0.12, 0.9, gold],
      ...times(5, (i): Bit => [
        -0.44 + i * 0.22,
        3.3,
        -0.42,
        0.1,
        0.8 + sin((i / 4) * PI) * 0.4,
        0.08,
        gold,
      ]),
      [-0.48, 2.9, 0, 0.1, 0.36, 0.8, 0xe0a820],
      [0.48, 2.9, 0, 0.1, 0.36, 0.8, 0xe0a820],
    ],
    wake: [gold, green],
  },
  {
    id: "flamingo",
    name: "Pool party",
    line: "Escaped from Bascom Hill in 1979.",
    price: 480,
    bits: [
      ...moved(flamingo.slice(2), 0, 2.9, 0, 2.2),
      ...wing(3.2, 2, 5.1, 0.7, 1, (i) => (i % 2 ? 0xffa8bc : pink)),
      ...lines(0.9, 4.6),
      bar,
    ],
    wake: [pink, 0xffd0dc],
  },
  {
    id: "canoe",
    name: "Portage",
    line: "Upside down is the right way up.",
    price: 360,
    bits: [
      ...times(11, (i): Bit => {
        const u = (i - 5) / 5
        return [
          0,
          4.3 - u * u * 0.7,
          u * 3.3,
          1.7 * (1 - u * u * 0.8),
          0.62,
          0.68,
          i % 5 === 0 ? gold : 0x2f7a5a,
        ]
      }),
      [0, 4.86, 0, 0.16, 0.14, 5.4, wood],
      [-2, 4.3, 0.3, 3, 0.1, 0.14, wood],
      [2, 4.3, 0.3, 3, 0.1, 0.14, wood],
      [-3.5, 4.24, 0.3, 0.9, 0.12, 0.5, red],
      [3.5, 4.24, 0.3, 0.9, 0.12, 0.5, red],
      ...lines(0.7, 4.3),
      bar,
    ],
    wake: [0x9fd8ff, cream],
  },
  {
    id: "geese",
    name: "Two geese",
    line: "They were going this way. Mostly.",
    price: 640,
    bits: [...goose(-1.7, 0), ...goose(1.7, 0.4), ...lines(1.6, 4.4), bar],
    wake: [cream, 0x9a8468],
  },
  {
    id: "carpet",
    name: "Rathskeller rug",
    line: "Has seen things. Smells like it.",
    price: 560,
    bits: [
      ...times(11, (i): Bit => {
        const u = i - 5
        return [
          0,
          4.5 + sin(u * 1.1) * 0.16,
          u * 0.42,
          3.4,
          0.12,
          0.44,
          abs(u) === 5 ? gold : u % 2 ? 0x8a1428 : 0x6a1040,
        ]
      }),
      [0, 4.68, 0, 1.6, 0.05, 1.6, gold],
      [0, 4.7, 0, 1.1, 0.05, 1.1, 0x2c4a8c],
      [0, 4.72, 0, 0.5, 0.05, 0.5, gold, 0.4],
      ...lines(1.5, 4.5),
      bar,
    ],
    wake: [gold, 0x8a1428],
  },
  {
    id: "butterfly",
    name: "Olbrich in July",
    line: "Four wings and no idea where it’s going.",
    price: 700,
    bits: [
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 0.9, 4.7, 0.6, 1.4, 0.1, 1.7, 0xf9772f],
        [s * 2.1, 4.95, 0.9, 1.3, 0.1, 2.1, 0xf9772f],
        [s * 3.1, 5.2, 1.1, 0.9, 0.1, 1.7, ink],
        [s * 3.15, 5.24, 1.3, 0.3, 0.1, 0.3, cream],
        [s * 3.15, 5.24, 0.7, 0.3, 0.1, 0.3, cream],
        [s * 2.1, 5.0, 1, 0.6, 0.1, 1.1, gold, 0.2],
        [s * 1, 4.6, -0.8, 1.4, 0.1, 1.2, gold],
        [s * 1.9, 4.75, -1.1, 0.9, 0.1, 1, ink],
        [s * 1.1, 4.68, -0.9, 0.6, 0.08, 0.6, 0xf9772f],
        [s * 0.16, 5.1, 1.4, 0.06, 0.06, 0.8, ink],
      ]),
      [0, 4.6, 0, 0.34, 0.34, 2.6, ink],
      ...lines(0.8, 4.6),
      bar,
    ],
    wake: [0xf9772f, gold],
  },
  {
    id: "cloud",
    name: "Your own weather",
    line: "Sixty percent chance of you.",
    price: 780,
    bits: [
      ...(
        [
          [0, 4.6, 0, 3.4, 1, 1.8],
          [-1.3, 4.9, 0.1, 1.6, 1, 1.5],
          [1.2, 5, -0.1, 1.7, 1.1, 1.5],
          [0, 5.4, 0, 1.8, 0.9, 1.4],
          [-2.1, 4.6, 0, 1, 0.7, 1.2],
          [2.1, 4.6, 0, 1, 0.7, 1.2],
        ] as const
      ).map((b, i): Bit => [
        b[0],
        b[1],
        b[2],
        b[3],
        b[4],
        b[5],
        i % 2 ? 0x8a86a8 : 0x6c688c,
      ]),
      [-1.2, 3.9, 0, 0.26, 0.8, 0.2, gold, 1],
      [-1.4, 3.3, 0, 0.26, 0.7, 0.2, gold, 1],
      [1.4, 4, 0.1, 0.22, 0.7, 0.2, gold, 1],
      [1.2, 3.5, 0.1, 0.22, 0.6, 0.2, gold, 1],
      ...lines(0.8, 4.6),
      bar,
    ],
    wake: [0x9fd8ff, gold],
  },
  {
    id: "saucer",
    name: "Loaner saucer",
    line: "They want it back by Tuesday.",
    price: 950,
    bits: [
      ...times(5, (i): Bit => {
        const r = [2, 2.8, 3.1, 2.4, 1.3][i]
        return [0, 4.3 + i * 0.2, 0, r * 1.5, 0.22, r, i % 2 ? steel : 0x8f88a0]
      }),
      ...times(5, (i): Bit => {
        const r = [2, 2.8, 3.1, 2.4, 1.3][i]
        return [0, 4.3 + i * 0.2, 0, r, 0.21, r * 1.5, i % 2 ? steel : 0x8f88a0]
      }),
      [0, 5.3, 0, 1.4, 0.7, 1.4, mint, 0.5],
      ...times(8, (i): Bit => {
        const a = (i / 8) * PI * 2
        return [
          sin(a) * 2,
          4.62,
          cos(a) * 2,
          0.3,
          0.18,
          0.3,
          i % 2 ? 0xa8ff8a : gold,
          1,
        ]
      }),
      [0, 3.1, 0, 0.8, 1.2, 0.8, 0xa8ff8a, 0.9],
      bar,
    ],
    wake: [0xa8ff8a, mint],
  },
  {
    id: "dragon",
    name: "Lake Monona rumor",
    line: "Nobody at the DNR will comment.",
    price: 1200,
    bits: [
      ...wing(
        4.8,
        2.6,
        4.7,
        1.1,
        1.5,
        (i, n) => (i === n - 1 ? 0x1f5a4a : i % 2 ? 0x2f8a6a : 0x3aa87e),
        8,
      ),
      ...times(4, (i): Bit => [
        0,
        4.6 - i * 0.04,
        -1 - i * 0.6,
        0.8 - i * 0.18,
        0.6 - i * 0.12,
        0.66,
        0x2f8a6a,
      ]),
      [0, 4.5, 0.2, 1, 0.8, 2, 0x2f8a6a],
      [0, 4.46, 0.2, 0.7, 0.1, 1.9, gold],
      [0, 4.9, 1.5, 0.5, 0.5, 1, 0x3aa87e],
      [0, 5.1, 2.2, 0.76, 0.6, 0.9, 0x3aa87e],
      [0, 5.06, 2.74, 0.6, 0.34, 0.5, 0x2f8a6a],
      [-0.26, 5.5, 2.4, 0.16, 0.2, 0.16, gold, 1],
      [0.26, 5.5, 2.4, 0.16, 0.2, 0.16, gold, 1],
      [-0.26, 5.66, 1.8, 0.12, 0.5, 0.12, cream],
      [0.26, 5.66, 1.8, 0.12, 0.5, 0.12, cream],
      ...times(4, (i): Bit => [
        0,
        5.3 - i * 0.12,
        0.8 - i * 0.7,
        0.12,
        0.36,
        0.3,
        gold,
      ]),
      ...lines(0.9, 4.6),
      bar,
    ],
    wake: [0xffa04a, 0x3aa87e],
  },
  {
    id: "biplane",
    name: "Barnstormer",
    line: "Two wings, one prop, no license.",
    price: 0,
    need: { word: "Reach level 8", now: level, goal: 8 },
    bits: [
      ...[4.4, 5.6].flatMap((y): Bit[] => [
        [0, y, 0.2, 8, 0.12, 1.5, red],
        [-3.4, y + 0.02, 0.2, 0.9, 0.14, 1.52, cream],
        [3.4, y + 0.02, 0.2, 0.9, 0.14, 1.52, cream],
      ]),
      ...[-2.8, -1.4, 1.4, 2.8].flatMap((x): Bit[] => [
        [x, 4.4, 0.7, 0.08, 1.2, 0.08, wood],
        [x, 4.4, -0.3, 0.08, 1.2, 0.08, wood],
      ]),
      [0, 4.3, 0, 0.7, 0.7, 3.4, cream],
      [0, 4.4, 1.9, 0.6, 0.5, 0.5, ink],
      [0, 3.7, 2.2, 0.18, 1.9, 0.08, wood],
      [0, 4.6, -1.7, 2.2, 0.1, 0.6, red],
      [0, 4.7, -1.8, 0.1, 0.8, 0.6, red],
      ...lines(0.7, 4.3),
      bar,
    ],
    wake: [red, cream],
  },
  {
    id: "wedge",
    name: "Flying W",
    line: "For people who finished in the top ten.",
    price: 0,
    need: {
      word: "Finish in the top ten",
      now: () => (read("madison-best-royale") >= 41 ? 1 : 0),
      goal: 1,
    },
    bits: [
      ...[-1, 1].flatMap((s): Bit[] => [
        ...times(6, (i): Bit => [
          s * (3.5 - i * 0.32),
          4.6 + i * 0.02,
          1.6 - i * 0.6,
          0.9,
          0.16,
          0.62,
          red,
        ]),
        ...times(5, (i): Bit => [
          s * (0.3 + i * 0.34),
          4.6 + i * 0.02,
          0.9 - i * 0.6,
          0.8,
          0.16,
          0.62,
          red,
        ]),
        [s * 3.5, 4.58, 1.98, 1.7, 0.14, 0.4, red],
      ]),
      ...[-1, 1].flatMap((s): Bit[] =>
        times(6, (i): Bit => [
          s * (3.5 - i * 0.32),
          4.54 + i * 0.02,
          1.6 - i * 0.6,
          1.2,
          0.1,
          0.66,
          cream,
        ]),
      ),
      ...lines(1.6, 4.5),
      bar,
    ],
    wake: [red, cream],
  },
  {
    id: "eagle",
    name: "Old Abe",
    line: "Only for the last one standing.",
    price: 0,
    need: { word: "Win one", now: wins, goal: 1 },
    bits: [
      ...wing(
        5.4,
        2.4,
        4.8,
        0.9,
        0.9,
        (i, n) => (i >= n - 2 ? 0x3a2a24 : i % 2 ? 0x6c4a34 : 0x5a3c2c),
        9,
      ),
      [0, 4.6, 0, 1.1, 0.8, 2.6, 0x5a3c2c],
      [0, 4.9, 1.5, 0.7, 0.7, 0.8, cream],
      [0, 5, 2, 0.4, 0.34, 0.6, gold],
      [0, 4.86, 2.3, 0.3, 0.3, 0.2, gold],
      [-0.3, 5.26, 1.8, 0.1, 0.14, 0.2, ink],
      [0.3, 5.26, 1.8, 0.1, 0.14, 0.2, ink],
      [0, 4.7, -1.7, 1.6, 0.16, 1.2, cream],
      ...lines(0.6, 4.6),
      bar,
    ],
    wake: [gold, cream],
  },
  {
    id: "comet",
    name: "Five star",
    line: "Five wins, five points, one tail.",
    price: 0,
    need: { word: "Win five", now: wins, goal: 5 },
    bits: [
      ...times(5, (i): Bit => {
        const a = (i / 5) * PI * 2
        return [sin(a) * 1.7, 4.7, cos(a) * 1.7, 1.1, 0.3, 1.1, gold, 0.8]
      }),
      ...times(5, (i): Bit => {
        const a = (i / 5) * PI * 2
        return [sin(a) * 2.6, 4.75, cos(a) * 2.6, 0.6, 0.24, 0.6, 0xfff1c0, 1]
      }),
      [0, 4.66, 0, 2.2, 0.4, 2.2, gold, 0.8],
      ...times(4, (i): Bit => [
        0,
        4.8,
        -2.8 - i * 0.8,
        1.6 - i * 0.36,
        0.2,
        0.8,
        [0xffa04a, 0xff7a3a, 0xff5f78, 0x8f6bd8][i],
        0.9,
      ]),
      ...lines(0.9, 4.7),
      bar,
    ],
    wake: [gold, 0xff7a3a],
  },
]
const KEY = "madison-glider"
export const gliderOf = (id: string) =>
  gliders.find((g) => g.id === id) ?? gliders[0]
export const gotGlider = (g: Glider) =>
  g.need ? g.need.now() >= g.need.goal : !g.price || owns("glide:" + g.id)
export const myGlider = (): Glider => {
  try {
    const g = gliderOf(localStorage.getItem(KEY) ?? "")
    return gotGlider(g) ? g : gliders[0]
  } catch {
    return gliders[0]
  }
}
export const keepGlider = (id: string) => {
  try {
    localStorage.setItem(KEY, id)
  } catch {}
}
export const wonOne = () => {
  try {
    localStorage.setItem("madison-bus-wins", String(wins() + 1))
  } catch {}
}
