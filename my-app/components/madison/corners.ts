import type { Kit } from "./avenue"
import { flyers } from "./flyers"

// Small scenes on the grass between the big buildings: places somebody was a
// minute ago. Each is on open lawn a few steps off a path,
// clear of streets, walls and anything you have to stand on. The last number
// turns the front toward the path.
const spots: [number, number, number][] = [
  [-1364, 83, 1.57],
  [-1205, -102, 2.15],
  [-1426, 124, -0.82],
  [-2425, -405, 2.17],
  [-1960, 108, -1.55],
  [-1844, -137, -2.85],
  [-1836, -117, 0.28],
  [-2293, -232, -2.3],
  [-2002, -177, -0.0],
  [-1066, 476, 2.03],
  [-21, 94, 1.6],
  [-2275, -209, -2.3],
  [-2439, -324, -1.24],
  [-2288, -317, 0.58],
  [-2599, -221, 1.58],
  [-1411, 177, 0.01],
  [-2379, -322, -1.41],
  [-1025, 451, 0.02],
  [-1806, -141, 0.69],
  [-974, 474, -1.28],
  [18, 116, 2.38],
  [-2308, -221, -1.57],
  [-1903, 131, -3.12],
  [-1452, 175, 0.03],
  [-1781, -140, 1.86],
  [-2365, 373, 2.79],
  [-2356, -146, 1.59],
  [-1664, -151, -3.09],
  [-2408, -416, 3.1],
  [-2454, -312, -0.22],
  [-1012, 378, -3.12],
  [-1564, -20, -0.5],
  [-2377, -289, -2.63],
  [-1245, -100, 1.57],
  [-1808, 3, 1.57],
  [-2373, 415, 0.37],
  [-2245, -159, -1.5],
  [-1251, -63, 1.57],
  [-1953, 128, -3.12],
  [-2397, -385, -1.6],
  [-1750, -113, -2.74],
  [-79, 41, 0.89],
  [-1398, 141, -3.12],
  [-926, -131, -3.1],
  [-1558, -123, 2.24],
  [-1825, -158, 2.92],
  [-974, 496, -2.76],
  [-2256, 404, -0.15],
  [-1731, -96, -1.89],
  [-1044, 454, -1.8],
  [-1439, -163, -0.9],
  [-2303, -174, -1.57],
  [-1587, -33, 2.97],
]
const { sin, cos, PI } = Math
const WOOD = 0xa87a54,
  DARK = 0x6a4434,
  INK = 0x2a2440,
  RED = 0xc5203a,
  WHITE = 0xfff6ec,
  STONE = 0xa89a8c,
  STEEL = 0xb0b4c8,
  LEAF = 0x4f9e58
// `trees` is x, y, z, size and picture, five at a time.
export function buildCorners(k: Kit, trees: number[]) {
  for (let i = trees.length - 5; i >= 0; i -= 5)
    if (
      trees[i + 4] < 8 &&
      (spots.some(
        ([x, z]) => Math.hypot(x - trees[i], z - trees[i + 2]) < 5.5,
      ) ||
        flyers.some(
          ({ at }) => Math.hypot(at[0] - trees[i], at[1] - trees[i + 2]) < 4.5,
        ))
    )
      trees.splice(i, 5)
  const { box, ring, gable, quad, height, rand, PLAIN, LIGHT } = k
  const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)]
  const books = [0x7a2f34, 0x2f4a7a, 0x3f6a4c, 0xe0aa4a, 0x8a5ac8, 0xe8743a]
  const bench = (x: number, z: number, wide = 2.4) => {
    box(x, 0.62, z, wide, 0.12, 0.6, WOOD, 0xb88a62)
    box(x, 0.95, z + 0.34, wide, 0.5, 0.1, WOOD)
    for (const s of [-1, 1])
      box(x + s * (wide / 2 - 0.2), 0, z, 0.12, 0.62, 0.6, INK)
  }
  const scenes: (() => void)[] = [
    // A little library on a post.
    () => {
      box(0, 0, 0, 0.2, 1.3, 0.2, DARK)
      box(0, 1.3, 0, 1.3, 1.1, 0.9, pick([0x3f7fc8, RED, 0x3f8a6a, 0xe0aa4a]))
      gable(0, 2.4, 0, 1.6, 0.55, 1.2, 0x4a4660, true, WHITE)
      box(0, 1.42, -0.42, 1.06, 0.84, 0.1, INK)
      for (let i = 0; i < 7; i++)
        box(
          -0.42 + i * 0.14,
          1.46,
          -0.48,
          0.11,
          0.4 + rand() * 0.3,
          0.06,
          pick(books),
        )
      bench(2.2, 0.4)
    },
    // Two chess tables, one game in progress.
    () => {
      for (const u of [-1.7, 1.7]) {
        ring(u, 0, 0, 0.2, 0.2, 0.95, STONE, 0, 6)
        box(u, 0.95, 0, 1.3, 0.12, 1.3, STONE, 0xc8bcac)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++)
            if ((i + j) % 2)
              box(
                u - 0.36 + i * 0.24,
                1.07,
                -0.36 + j * 0.24,
                0.24,
                0.02,
                0.24,
                INK,
                INK,
              )
        for (const s of [-1, 1])
          box(u, 0, s * 1.15, 0.7, 0.55, 0.6, STONE, 0xb8aa9a)
      }
      for (let i = 0; i < 9; i++)
        box(
          -2.1 + rand() * 0.9,
          1.08,
          -0.42 + rand() * 0.84,
          0.1,
          0.2 + rand() * 0.14,
          0.1,
          i % 2 ? WHITE : 0x3a2430,
        )
    },
    // A picnic table, abandoned mid-lunch.
    () => {
      box(0, 0.95, 0, 3, 0.12, 1.2, WOOD, 0xb88a62)
      for (const s of [-1, 1]) {
        box(0, 0.55, s * 1.15, 3, 0.1, 0.45, WOOD, 0xb88a62)
        box(s * 1.1, 0, 0, 0.14, 0.95, 2.3, DARK)
      }
      box(-0.7, 1.07, 0.1, 0.8, 0.09, 0.8, RED, 0xe0c08a)
      box(-0.7, 1.16, 0.1, 0.6, 0.03, 0.6, 0xffcf4a, 0xffcf4a)
      box(0.5, 1.07, -0.2, 0.2, 0.36, 0.2, WHITE)
      box(0.9, 1.07, 0.2, 0.2, 0.36, 0.2, RED)
      box(1.9, 0, 1.2, 0.6, 0.8, 0.5, 0x3f7fc8)
    },
    // Bike repair: a stand, a pump, somebody's back wheel.
    () => {
      box(0, 0, 0, 0.4, 2, 0.3, 0xe8743a)
      box(0, 1.8, 0, 1.5, 0.14, 0.14, STEEL)
      box(0, 2, 0, 0.7, 0.5, 0.1, WHITE)
      box(-0.6, 1.3, 0, 0.06, 0.5, 0.06, INK)
      box(0.6, 1.2, 0, 0.06, 0.6, 0.06, INK)
      box(1.5, 0, 0, 0.3, 1.1, 0.3, 0x3f7fc8)
      box(1.5, 1.1, 0, 0.7, 0.1, 0.1, INK)
      ring(-1.5, 0, 0.2, 0.55, 0.55, 0.1, INK, INK, 10)
      ring(-1.5, 0.1, 0.2, 0.4, 0.4, 0.03, LEAF, LEAF, 10)
      box(-0.8, 0, -0.9, 0.7, 0.3, 0.4, RED)
    },
    // A slackline between two posts, and shoes left at one end.
    () => {
      for (const s of [-1, 1]) {
        box(s * 2.4, 0, 0, 0.3, 1.5, 0.3, DARK)
        box(s * 2.4, 0.7, 0, 0.4, 0.3, 0.4, 0x7addd6)
      }
      box(0, 0.82, 0, 4.8, 0.05, 0.14, 0x7addd6, 0x7addd6, PLAIN, 0.4)
      for (const u of [2.2, 2.5]) box(u, 0, -0.8, 0.2, 0.18, 0.5, WHITE)
      box(-1.8, 0, 1.3, 2.4, 0.05, 1.4, 0xb8503c, 0xd8705a)
    },
    // Hammocks: two poles, one stripe of color sagging between.
    () => {
      for (const s of [-1, 1]) box(s * 2.1, 0, 0, 0.26, 2.3, 0.26, DARK)
      const c = pick([RED, 0x3f8a6a, 0x3f7fc8, 0xe0aa4a])
      for (let i = 0; i < 9; i++) {
        const u = -1.6 + i * 0.4
        box(
          u,
          0.6 + u * u * 0.4,
          0,
          0.42,
          0.14 + Math.abs(u) * 0.34,
          1,
          i % 2 ? c : WHITE,
          i % 2 ? c : WHITE,
        )
      }
      box(0.4, 0.9, 0.1, 0.4, 0.1, 0.5, pick(books))
    },
    // Raised beds: rows of something, with labels.
    () => {
      for (const u of [-1.6, 1.6]) {
        box(u, 0, 0, 2.6, 0.6, 1.6, WOOD, 0x4a3228)
        for (let i = 0; i < 8; i++) {
          const a = u - 0.95 + (i % 4) * 0.63,
            b = i < 4 ? -0.35 : 0.35
          box(a, 0.6, b, 0.34, 0.3 + rand() * 0.4, 0.34, LEAF, 0x6ab85a)
          if (rand() < 0.6)
            box(
              a,
              0.95 + rand() * 0.2,
              b,
              0.2,
              0.18,
              0.2,
              pick([RED, 0xffcf4a, 0xff9ac0, 0xe8743a]),
              0xffe0a0,
            )
        }
        box(u + 1.1, 0.6, -0.7, 0.05, 0.4, 0.05, DARK)
        box(u + 1.1, 0.9, -0.72, 0.4, 0.24, 0.04, WHITE)
      }
      box(3.4, 0, 0.4, 0.5, 0.5, 0.5, 0x6a9a8a)
      box(3.75, 0.3, 0.4, 0.4, 0.1, 0.1, 0x6a9a8a)
    },
    // Newspaper boxes in a row, not one of them straight.
    () => {
      ;[RED, 0x3f7fc8, 0xffcf4a, 0x3f8a6a].forEach((c, i) => {
        const u = -1.5 + i,
          d = (rand() - 0.5) * 0.3
        box(u, 0.3, d, 0.72, 0.95, 0.6, c, c)
        box(u, 0, d, 0.5, 0.3, 0.4, INK)
        box(u, 0.72, d - 0.32, 0.52, 0.4, 0.04, 0xe8f0f8, 0xe8f0f8, PLAIN, 0.4)
        box(u, 0.78, d - 0.35, 0.4, 0.05, 0.03, INK)
      })
      box(2.1, 0, 0.2, 0.9, 0.12, 0.7, WHITE)
      box(2.1, 0.12, 0.2, 0.86, 0.1, 0.66, 0xe0d8cc)
    },
    // A boulder with a plaque, and flowers round it.
    () => {
      ring(0, 0, 0, 1.5, 1, 0.8, 0x8f8580, 0x9f958e, 7)
      ring(0.1, 0.8, 0, 1, 0.5, 0.5, 0x9a908a, 0xaca29a, 7)
      box(0, 0.45, -1.2, 0.8, 0.5, 0.16, 0xc89a4a, 0xc89a4a, PLAIN, 0.3)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2
        box(cos(a) * 1.9, 0, sin(a) * 1.9, 0.3, 0.3, 0.3, LEAF, LEAF)
        box(
          cos(a) * 1.9,
          0.3,
          sin(a) * 1.9,
          0.22,
          0.18,
          0.22,
          pick([RED, WHITE, 0xffcf4a]),
          0xffe8b0,
        )
      }
    },
    // Cornhole.
    () => {
      for (const s of [-1, 1]) {
        quad(
          [-0.7, 0.1, s * 2.4 - 1],
          [0.7, 0.1, s * 2.4 - 1],
          [0.7, s < 0 ? 0.1 : 0.7, s * 2.4 + 1],
          [-0.7, s < 0 ? 0.1 : 0.7, s * 2.4 + 1],
          s < 0 ? RED : WHITE,
          PLAIN,
          0.3,
        )
        box(0, 0, s * 2.4, 1.4, s < 0 ? 0.08 : 0.3, 1.9, s < 0 ? RED : WHITE)
        box(0, s < 0 ? 0.09 : 0.42, s * 2.9, 0.4, 0.06, 0.4, INK, INK)
      }
      for (let i = 0; i < 6; i++)
        box(
          (rand() - 0.5) * 2,
          0.05,
          2 + rand() * 2.4,
          0.3,
          0.12,
          0.3,
          i % 2 ? RED : 0x3f7fc8,
        )
    },
    // An easel, facing whatever is worth painting.
    () => {
      for (const s of [-1, 1]) box(s * 0.4, 0, 0, 0.09, 1.9, 0.09, DARK)
      box(0, 0, 0.6, 0.09, 1.5, 0.09, DARK)
      box(0, 0.9, -0.08, 1.4, 1, 0.08, WHITE)
      box(0, 1.35, -0.14, 1.2, 0.4, 0.03, 0x8ad0f0, 0, PLAIN, 0.4)
      box(0, 1, -0.14, 1.2, 0.35, 0.03, 0x4a86b0, 0, PLAIN, 0.4)
      box(0.3, 1.5, -0.17, 0.2, 0.2, 0.03, 0xffcf4a, 0, LIGHT, 0.8)
      box(-1.3, 0, 0.1, 0.6, 0.6, 0.6, WOOD)
      for (let i = 0; i < 5; i++)
        box(
          -1.5 + i * 0.1,
          0.6,
          0.1,
          0.07,
          0.24,
          0.07,
          pick([RED, 0xffcf4a, 0x3f7fc8, LEAF]),
        )
    },
    // A tent for some club, with a table of free pens.
    () => {
      const c = pick([RED, 0x3f7fc8, 0x3f8a6a, 0x8a5ac8])
      for (const u of [-1.7, 1.7])
        for (const v of [-1.3, 1.3]) box(u, 0, v, 0.12, 2.5, 0.12, STEEL)
      box(0, 2.5, 0, 3.8, 0.3, 3, c, c)
      box(0, 2.8, 0, 2.6, 0.35, 2, WHITE, WHITE)
      box(0, 3.15, 0, 1.2, 0.35, 0.9, c, c)
      box(0, 0, -0.7, 2.8, 1, 0.8, WHITE, WHITE)
      box(0, 0.15, -1.12, 2.4, 0.6, 0.04, c, 0, PLAIN, 0.3)
      for (let i = 0; i < 7; i++)
        box(
          -1.1 + i * 0.36,
          1,
          -0.7,
          0.2,
          0.1 + rand() * 0.25,
          0.3,
          pick(books),
        )
    },
    // Boxes for bees.
    () => {
      for (const [u, n, c] of [
        [-1.2, 3, WHITE],
        [0, 2, 0xffcf4a],
        [1.2, 4, 0x8ad0f0],
      ]) {
        box(u, 0, 0, 0.9, 0.3, 0.8, STONE)
        for (let i = 0; i < n; i++)
          box(u, 0.3 + i * 0.4, 0, 0.8, 0.37, 0.7, c, c)
        box(u, 0.3 + n * 0.4, 0, 0.95, 0.1, 0.85, STEEL)
        box(u, 0.34, -0.38, 0.5, 0.08, 0.06, INK)
      }
      for (let i = 0; i < 10; i++)
        box(
          (rand() - 0.5) * 4,
          0.8 + rand() * 1.4,
          -0.8 - rand(),
          0.07,
          0.07,
          0.07,
          0xffcf4a,
          0xffcf4a,
          LIGHT,
          0.8,
        )
    },
    // A telescope somebody set up early.
    () => {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2
        box(cos(a) * 0.35, 0, sin(a) * 0.35, 0.08, 1.2, 0.08, INK)
      }
      box(0, 1.2, 0, 0.3, 0.3, 0.3, INK)
      for (let i = 0; i < 6; i++)
        box(
          0,
          1.3 + i * 0.17,
          0.4 - i * 0.26,
          0.3 + i * 0.03,
          0.3,
          0.3,
          i > 4 ? RED : WHITE,
        )
      box(1.3, 0, 0.4, 1, 0.45, 0.8, 0x3f6a4c)
      box(1.3, 0.45, 0.4, 0.4, 0.3, 0.3, STEEL)
      bench(-1.9, 0.6, 1.8)
    },
  ]
  spots.forEach(([x, z, turn], i) => {
    k.place(x, z, turn, height(x, z) + 0.05)
    // Never the same thing next door.
    scenes[(i * 5 + Math.floor(i / 14)) % scenes.length]()
    k.reset()
  })
}
