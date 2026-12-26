import type { Bit } from "./engine"

// Everything that grows, drops or turns up on the ground round here. All of it
// lives in Wisconsin. The models are drawn from a handful of shapes: a new one is
// a line in one of the lists below.
const { sin, cos, PI, round } = Math
export type Sprig = {
  id: string
  name: string
  set: "fungi" | "leaves" | "flowers" | "seeds"
  // When: S spring, U summer, F fall, W winter.
  when: string
  // Where: w under trees, l on a lawn, s by the water, a anywhere there's grass.
  where: string
  rare: number
  line: string
  bits(): Bit[]
}
const inks: Record<string, number> = {
  r: 0xd8323c,
  c: 0x8a1c2c,
  o: 0xf08a34,
  y: 0xf6c83e,
  g: 0x5c9a48,
  d: 0x34663a,
  l: 0xa8d060,
  b: 0x5a86e0,
  i: 0x3a4a9a,
  p: 0x9a6ad0,
  h: 0xf08ab8,
  w: 0xfaf4e6,
  e: 0xe6d2ac,
  t: 0xc09a68,
  n: 0x8a6440,
  k: 0x4a3428,
  x: 0x2a2430,
  a: 0x9a96a0,
  u: 0xb0563a,
  m: 0x7a8a50,
}
const dim = (c: number, k: number) =>
  (round(((c >> 16) & 255) * k) << 16) |
  (round(((c >> 8) & 255) * k) << 8) |
  round((c & 255) * k)
// ------------------------------------------------------------------- shapes
type Shape = (a: number, b: number, c: number, s: number) => Bit[]
const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rgb: number,
  yaw = 0,
): Bit => [x, y, z, w, h, d, rgb, 0.2, yaw]
const disc = (y: number, r: number, h: number, rgb: number): Bit[] => [
  box(0, y, 0, r * 2, h, r * 1.2, rgb),
  box(0, y, 0, r * 1.2, h, r * 2, rgb),
  box(0, y, 0, r * 1.7, h, r * 1.7, rgb),
]
const ring = (n: number, r: number, f: (a: number, i: number) => Bit[]) =>
  Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i)).flat()
const spots = (y: number, r: number, rgb: number): Bit[] =>
  [
    [0, 0],
    [0.5, 0.2],
    [-0.4, 0.45],
    [-0.35, -0.4],
    [0.3, -0.5],
  ].map(([x, z], i) =>
    box(x * r * 1.3, y - (i ? 0.03 : 0), z * r * 1.3, 0.09, 0.05, 0.09, rgb),
  )
const cap =
  (tall: number, wide: number, dots = false, skirt = false): Shape =>
  (a, b, c) => [
    box(0, 0, 0, 0.13, tall, 0.13, b),
    ...(skirt
      ? [
          box(0, tall * 0.6, 0, 0.24, 0.04, 0.24, b),
          box(0, 0, 0, 0.24, 0.1, 0.24, b),
        ]
      : []),
    ...disc(tall, wide, 0.09, dim(a, 0.82)),
    ...disc(tall + 0.07, wide * 0.82, 0.09, a),
    ...disc(tall + 0.14, wide * 0.5, 0.08, a),
    ...(dots ? spots(tall + 0.2, wide, c) : []),
  ]
const crowd =
  (shape: Shape, n: number, spread: number): Shape =>
  (a, b, c, s) =>
    Array.from({ length: n }, (_, i) => {
      const t = i * 2.4 + s,
        r = spread * Math.sqrt((i + 0.3) / n),
        k = 0.55 + ((i * 37) % 10) / 22
      return shape(a, b, c, i).map((q): Bit => {
        const v = [...q] as Bit
        for (const j of [1, 3, 4, 5]) (v as number[])[j] *= k
        v[0] = q[0] * k + cos(t) * r
        v[2] = q[2] * k + sin(t) * r
        return v
      })
    }).flat()
const shelf =
  (n: number, bands = false): Shape =>
  (a, b, c) => [
    box(0, 0, -0.16, 0.34, 1, 0.3, 0x6a5040),
    box(0, 0, -0.16, 0.3, 1.02, 0.34, 0x5a4234),
    ...Array.from({ length: n }, (_, i): Bit[] => {
      const y = 0.16 + (i * 0.74) / n,
        w = 0.5 - (i % 3) * 0.08,
        x = ((i % 3) - 1) * 0.1
      return [
        box(x, y, 0.12, w, 0.06, 0.32, a),
        box(x, y + 0.01, 0.2, w * 0.86, 0.06, 0.3, bands ? b : a),
        box(x, y + 0.02, 0.27, w * 0.66, 0.05, 0.26, bands ? c : b),
      ]
    }).flat(),
  ]
const shapes: Record<string, Shape> = {
  cap: cap(0.42, 0.34),
  wart: cap(0.46, 0.38, true, true),
  veil: cap(0.62, 0.32, false, true),
  slim: crowd(cap(0.6, 0.16), 6, 0.3),
  clump: crowd(cap(0.44, 0.3), 9, 0.4),
  bolete: (a, b) => [
    ...disc(0, 0.16, 0.24, b),
    box(0, 0.2, 0, 0.24, 0.24, 0.24, b),
    ...disc(0.42, 0.4, 0.1, dim(b, 0.9)),
    ...disc(0.5, 0.4, 0.13, a),
    ...disc(0.62, 0.28, 0.07, a),
  ],
  ink: (a, b, c) => [
    box(0, 0, 0, 0.12, 0.4, 0.12, b),
    ...disc(0.3, 0.17, 0.62, a),
    ...disc(0.3, 0.19, 0.08, c),
    ...[0.44, 0.58, 0.72].flatMap((y) =>
      ring(5, 0, (t) => [
        box(
          cos(t + y * 9) * 0.17,
          y,
          sin(t + y * 9) * 0.17,
          0.07,
          0.06,
          0.07,
          b,
        ),
      ]),
    ),
  ],
  morel: (a, b, c) => [
    ...disc(0, 0.14, 0.34, b),
    ...disc(0.3, 0.2, 0.52, a),
    ...disc(0.8, 0.11, 0.1, a),
    ...[0.36, 0.48, 0.6, 0.72].flatMap((y, j) =>
      ring(7, 0, (t) => [
        box(
          cos(t + j * 0.45) * 0.19,
          y,
          sin(t + j * 0.45) * 0.19,
          0.08,
          0.08,
          0.08,
          c,
          -t - j * 0.45,
        ),
      ]),
    ),
  ],
  puff: (a) => [
    ...disc(0, 0.34, 0.14, a),
    ...disc(0.1, 0.46, 0.4, a),
    ...disc(0.46, 0.32, 0.16, a),
  ],
  shelf: shelf(4),
  bands: shelf(6, true),
  hoof: (a, b, c) => [
    box(0, 0, -0.16, 0.34, 1, 0.3, 0xe8e0d4),
    ...[0.2, 0.44, 0.7].map((y) =>
      box(0.1, y, -0.06, 0.16, 0.03, 0.12, 0x3a3230),
    ),
    box(0, 0.36, 0.1, 0.46, 0.1, 0.36, c),
    box(0, 0.44, 0.08, 0.42, 0.1, 0.32, b),
    box(0, 0.52, 0.06, 0.34, 0.12, 0.26, a),
  ],
  rose: (a, b) => [
    ...[0, 1, 2, 3].flatMap((j) =>
      ring(9 - j * 2, 0, (t) => [
        box(
          cos(t + j) * (0.42 - j * 0.11),
          0.05 + j * 0.11,
          sin(t + j) * (0.42 - j * 0.11),
          0.1,
          0.08,
          0.26,
          j % 2 ? b : a,
          -t - j,
        ),
      ]),
    ),
    box(0, 0, 0, 0.3, 0.4, 0.3, b),
  ],
  funnel: (a, b) => [
    box(0, 0, 0, 0.14, 0.2, 0.14, b),
    ...disc(0.16, 0.14, 0.12, a),
    ...disc(0.27, 0.22, 0.1, a),
    ...disc(0.36, 0.32, 0.08, a),
    ...ring(10, 0, (t, i) => [
      box(
        cos(t) * 0.33,
        0.4,
        sin(t) * 0.33,
        0.14,
        0.06 + (i % 2) * 0.05,
        0.1,
        a,
        -t,
      ),
    ]),
    ...disc(0.43, 0.14, 0.012, dim(a, 0.55)),
  ],
  cup: (a, b) => [
    box(0, 0, 0, 0.1, 0.12, 0.1, b),
    ...disc(0.1, 0.16, 0.06, b),
    ...ring(12, 0, (t) => [
      box(cos(t) * 0.24, 0.12, sin(t) * 0.24, 0.07, 0.16, 0.16, b, -t),
      box(cos(t) * 0.21, 0.13, sin(t) * 0.21, 0.05, 0.155, 0.13, a, -t),
    ]),
    ...disc(0.13, 0.2, 0.03, a),
  ],
  jelly: (a, _, c) => [
    box(0, 0, 0, 1, 0.16, 0.24, c, 0.3),
    ...ring(11, 0, (t, i) => [
      box(
        cos(t) * 0.16,
        0.13 + (i % 3) * 0.07,
        sin(t) * 0.1,
        0.17,
        0.13,
        0.13,
        i % 2 ? a : dim(a, 0.86),
        t,
      ),
    ]),
  ],
  coral: (a, b) =>
    ring(8, 0, (t, i) => [
      box(cos(t) * 0.09, 0, sin(t) * 0.09, 0.08, 0.3, 0.08, b),
      box(cos(t) * 0.17, 0.26, sin(t) * 0.17, 0.06, 0.28, 0.06, a),
      box(
        cos(t + 0.5) * 0.22,
        0.34,
        sin(t + 0.5) * 0.22,
        0.05,
        0.24 + (i % 3) * 0.06,
        0.05,
        a,
      ),
    ]),
  tooth: (a, _, c) => [
    box(0, 0, -0.18, 0.34, 1, 0.3, c),
    ...Array.from({ length: 26 }, (_, i): Bit => {
      const t = (i / 26) * PI,
        j = i % 3
      return box(
        cos(t) * 0.24,
        0.5 - j * 0.14 - sin(t) * 0.05,
        0.05 + sin(t) * (0.2 - j * 0.03),
        0.05,
        0.2,
        0.05,
        j ? a : dim(a, 0.92),
      )
    }),
    ...disc(0.6, 0.22, 0.14, a).map((q): Bit =>
      box(q[0], q[1], 0.08, q[3], q[4], q[5] * 0.7, a),
    ),
  ],
  star: (a, b) => [
    ...ring(7, 0, (t) => [
      box(cos(t) * 0.28, 0, sin(t) * 0.28, 0.34, 0.05, 0.16, b, -t),
      box(cos(t) * 0.46, 0.02, sin(t) * 0.46, 0.12, 0.05, 0.08, b, -t),
    ]),
    ...disc(0.04, 0.2, 0.24, a),
    box(0, 0.27, 0, 0.08, 0.06, 0.08, dim(a, 0.6)),
  ],
  nest: (a, b) =>
    [
      [-0.24, 0],
      [0.18, 0.16],
      [0.1, -0.22],
    ].flatMap(([x, z]) =>
      [
        ...disc(0, 0.09, 0.08, a),
        ...disc(0.07, 0.14, 0.14, a),
        ...disc(0.16, 0.1, 0.055, dim(a, 0.5)),
        box(-0.03, 0.2, 0.02, 0.05, 0.04, 0.05, b),
        box(0.04, 0.2, -0.02, 0.05, 0.04, 0.05, b),
      ].map((q): Bit => {
        const v = [...q] as Bit
        v[0] += x
        v[2] += z
        return v
      }),
    ),
  horn: (a, b, c) => [
    ...disc(0, 0.13, 0.12, 0xf4ecdc),
    box(0, 0.08, 0, 0.12, 0.5, 0.12, a),
    box(0, 0.56, 0, 0.1, 0.18, 0.1, b),
    box(0, 0.62, 0, 0.12, 0.09, 0.12, c),
  ],
  fingers: (a, b) => [
    box(0, 0, 0, 0.9, 0.12, 0.26, 0x6a4a34, 0.2),
    ...[-0.24, -0.1, 0.05, 0.2].flatMap((x, i) => [
      box(x, 0.08, i % 2 ? 0.06 : -0.04, 0.11, 0.3 + (i % 3) * 0.1, 0.11, a),
      box(x, 0.38 + (i % 3) * 0.1, i % 2 ? 0.06 : -0.04, 0.07, 0.05, 0.07, b),
    ]),
  ],
  slime: (a, _, c) => [
    box(0, 0, 0, 1, 0.1, 0.4, c, 0.4),
    ...ring(10, 0, (t, i) => [
      box(
        cos(t) * 0.2,
        0.09,
        sin(t) * 0.15,
        0.17,
        0.09 + (i % 3) * 0.03,
        0.17,
        i % 2 ? a : dim(a, 0.9),
        t,
      ),
    ]),
  ],
}
// Leaves are pictures: one character a pixel, stood up on the stalk. # is the
// leaf, + a vein, / the stalk.
const picture = (art: string[], a: number, b: number, stalk: number): Bit[] => {
  const s = 0.11,
    n = art.length
  return art.flatMap((row, j) =>
    row.split("").flatMap((c, i): Bit[] => {
      if (c === ".") return []
      const x = (i - (row.length - 1) / 2) * s,
        y = (n - 1 - j) * s,
        ink =
          c === "+"
            ? b
            : c === "/"
              ? stalk
              : (i * 7 + j * 3) % 5
                ? a
                : dim(a, 0.86)
      return [
        box(
          x,
          y,
          -Math.abs(x) * 0.22,
          s + 0.002,
          s + 0.002,
          c === "/" ? 0.05 : 0.06,
          ink,
        ),
      ]
    }),
  )
}
// Drawn as rows of equal width, so none of them can go out of line.
const leaf: Record<string, string[]> = {
  maple: [
    "....#....",
    "..#.#.#..",
    "..#####..",
    "#..#+#..#",
    "####+####",
    ".###+###.",
    "#.##+##.#",
    ".#######.",
    "....#....",
    "..../....",
    "..../....",
  ],
  oak: [
    "....#....",
    "...###...",
    "..##+##..",
    "...#+#...",
    ".###+###.",
    "..##+##..",
    ".###+###.",
    "...#+#...",
    "..##+##..",
    "....#....",
    "..../....",
  ],
  spike: [
    "....#....",
    "..#.#.#..",
    "...###...",
    "#..#+#..#",
    ".###+###.",
    "...#+#...",
    "#.##+##.#",
    ".###+###.",
    "...#+#...",
    "....#....",
    "..../....",
  ],
  oval: [
    "....#....",
    "...###...",
    "..##+##..",
    "..##+##..",
    ".###+###.",
    ".###+###.",
    ".###+###.",
    "..##+##..",
    "...###...",
    "..../....",
    "..../....",
  ],
  round: [
    "....#....",
    "..##+##..",
    ".###+###.",
    ".###+###.",
    "####+####",
    ".###+###.",
    "..##+##..",
    "...###...",
    "..../....",
    "..../....",
  ],
  heart: [
    "....#....",
    "...###...",
    "..##+##..",
    ".###+###.",
    "####+####",
    "####+####",
    ".###+###.",
    ".##./.##.",
    "..../....",
    "..../....",
  ],
  fan: [
    ".##...##.",
    "####.####",
    "#########",
    "#########",
    ".#######.",
    "..#####..",
    "...###...",
    "....#....",
    "..../....",
    "..../....",
  ],
  long: [
    "....#....",
    "....#....",
    "...##....",
    "...#+#...",
    "...#+#...",
    "...#+#...",
    "...#+#...",
    "....##...",
    "....#....",
    "..../....",
  ],
  ladder: [
    "....#....",
    "....#....",
    ".##./.##.",
    "..#.#.#..",
    ".##./.##.",
    "#.#././.#",
    ".##./.##.",
    "..#./.#..",
    ".##./.##.",
    "..../....",
    "..../....",
  ],
  hand: [
    "....#....",
    "..#.#.#..",
    "..#.#.#..",
    "#.##+##.#",
    "##.#+#.##",
    ".###+###.",
    "...###...",
    "..../....",
    "..../....",
    "..../....",
  ],
  three: [
    "....#....",
    "...###...",
    "...#+#...",
    "...#+#...",
    ".##.#.##.",
    "####/####",
    "###./.###",
    ".#../..#.",
    "..../....",
    "..../....",
  ],
  needle: [
    "#...#...#",
    ".#..#..#.",
    ".#..#..#.",
    "..#.#.#..",
    "..#.#.#..",
    "..#.#.#..",
    "...###...",
    "...###...",
    "..../....",
    "..../....",
  ],
}
type Bloom = (a: number, b: number, c: number) => Bit[]
const stem = (tall: number, leaves = 2, rgb = inks.g): Bit[] => [
  box(0, 0, 0, 0.05, tall, 0.05, rgb),
  ...Array.from({ length: leaves }, (_, i): Bit => {
    const s = i % 2 ? 1 : -1
    return box(
      s * 0.13,
      0.1 + i * 0.13,
      0.02,
      0.24,
      0.035,
      0.1,
      dim(rgb, 0.9),
      i * 0.7,
    )
  }),
]
const petals = (
  n: number,
  y: number,
  r: number,
  w: number,
  rgb: number,
  eye: number,
  e = 0.12,
): Bit[] => [
  ...ring(n, 0, (t) => [
    box(cos(t) * r, y, sin(t) * r, r * 1.15, 0.05, w, rgb, -t),
  ]),
  box(0, y + 0.02, 0, e, 0.09, e, eye),
]
const blooms: Record<string, Bloom> = {
  three: (a, b, c) => [
    box(0, 0, 0, 0.05, 0.4, 0.05, c),
    ...ring(3, 0, (t) => [
      box(cos(t) * 0.24, 0.38, sin(t) * 0.24, 0.36, 0.03, 0.26, c, -t),
    ]),
    ...ring(3, 0, (t) => [
      box(
        cos(t + 1) * 0.17,
        0.52,
        sin(t + 1) * 0.17,
        0.28,
        0.04,
        0.18,
        a,
        -t - 1,
      ),
    ]),
    box(0, 0.4, 0, 0.05, 0.12, 0.05, c),
    box(0, 0.54, 0, 0.1, 0.07, 0.1, b),
  ],
  five: (a, b, c) => [...stem(0.5, 3, c), ...petals(5, 0.5, 0.13, 0.15, a, b)],
  eight: (a, b, c) => [
    ...stem(0.36, 2, c),
    ...petals(8, 0.36, 0.15, 0.09, a, b),
  ],
  daisy: (a, b, c) => [
    ...stem(0.72, 3, c),
    ...petals(12, 0.72, 0.18, 0.075, a, b, 0.17),
  ],
  cone: (a, b, c) => [
    ...stem(0.76, 3, c),
    ...ring(10, 0, (t) => [
      box(cos(t) * 0.15, 0.68, sin(t) * 0.15, 0.16, 0.05, 0.08, a, -t),
      box(cos(t) * 0.22, 0.58, sin(t) * 0.22, 0.05, 0.12, 0.08, a, -t),
    ]),
    ...disc(0.7, 0.09, 0.14, b),
  ],
  spike: (a, b, c) => [
    ...stem(0.96, 4, c),
    ...Array.from({ length: 22 }, (_, i): Bit => {
      const t = i * 2.4,
        y = 0.4 + (i / 22) * 0.58,
        r = 0.11 * (1.1 - (i / 22) * 0.7)
      return box(cos(t) * r, y, sin(t) * r, 0.1, 0.07, 0.1, i % 3 ? a : b, t)
    }),
  ],
  bell: (a, b, c) => [
    ...stem(0.62, 2, c),
    ...[-1, 1, 0].flatMap((s, i): Bit[] => [
      box(s * 0.1, 0.6 - i * 0.01, 0, 0.2, 0.035, 0.035, c),
      box(s * 0.19, 0.44, i === 2 ? 0.12 : 0, 0.13, 0.14, 0.13, a),
      box(s * 0.19, 0.39, i === 2 ? 0.12 : 0, 0.16, 0.06, 0.16, b),
    ]),
  ],
  flat: (a, b, c) => [
    ...stem(0.76, 3, c),
    ...ring(9, 0, (t) => [
      box(cos(t) * 0.12, 0.7, sin(t) * 0.12, 0.2, 0.03, 0.03, c, -t),
      box(cos(t) * 0.22, 0.76, sin(t) * 0.22, 0.12, 0.05, 0.12, a),
    ]),
    ...ring(5, 0, (t) => [
      box(cos(t) * 0.1, 0.78, sin(t) * 0.1, 0.11, 0.05, 0.11, a),
    ]),
    box(0, 0.79, 0, 0.06, 0.05, 0.06, b),
  ],
  ball: (a, b, c) => [
    ...stem(0.66, 4, c),
    ...ring(9, 0, (t, i) => [
      box(
        cos(t) * 0.12,
        0.62 + (i % 3) * 0.06,
        sin(t) * 0.12,
        0.1,
        0.08,
        0.1,
        i % 2 ? a : b,
        t,
      ),
    ]),
    box(0, 0.66, 0, 0.18, 0.18, 0.18, a),
  ],
  hood: (a, b, c) => [
    box(0, 0, 0, 0.07, 0.5, 0.07, c),
    ...ring(3, 0, (t) => [
      box(cos(t) * 0.26, 0.58, sin(t) * 0.26, 0.3, 0.03, 0.2, c, -t),
    ]),
    box(0, 0.3, 0.02, 0.17, 0.3, 0.17, a),
    ...[-0.05, 0.05].map((x) => box(x, 0.3, 0.12, 0.02, 0.3, 0.02, b)),
    box(0, 0.6, 0.05, 0.2, 0.05, 0.28, b),
    box(0, 0.42, 0.02, 0.05, 0.24, 0.05, 0xe8e0a0),
  ],
  slipper: (a, b, c) => [
    ...stem(0.6, 4, c),
    box(0, 0.52, 0.1, 0.2, 0.18, 0.22, a),
    box(0, 0.6, 0.12, 0.12, 0.04, 0.12, dim(a, 0.7)),
    box(0, 0.7, 0, 0.16, 0.18, 0.05, b),
    ...[-1, 1].map((s) => box(s * 0.17, 0.64, 0, 0.18, 0.07, 0.05, b, s * 0.3)),
  ],
}
const odd: Record<string, Bloom> = {
  acorn: (a, b, c) => [
    ...disc(0, 0.12, 0.1, a),
    ...disc(0.08, 0.2, 0.26, a),
    ...disc(0.32, 0.24, 0.14, b),
    ...disc(0.44, 0.16, 0.07, b),
    ...ring(10, 0, (t) => [
      box(cos(t) * 0.23, 0.29, sin(t) * 0.23, 0.05, 0.08, 0.05, c),
    ]),
    box(0, 0.5, 0, 0.05, 0.1, 0.05, b),
  ],
  cone: (a, b) => [
    ...Array.from({ length: 8 }, (_, j) => {
      const r = 0.22 * sin(((j + 1.2) / 9.4) * PI) + 0.05
      return ring(8, 0, (t) => [
        box(
          cos(t + j * 0.4) * r,
          j * 0.1,
          sin(t + j * 0.4) * r,
          0.13,
          0.055,
          0.11,
          j % 2 ? a : b,
          -t - j * 0.4,
        ),
      ])
    }).flat(),
    box(0, 0, 0, 0.14, 0.8, 0.14, dim(b, 0.7)),
  ],
  wings: (a, b) => [
    ...[-1, 1].flatMap((s): Bit[] => [
      box(s * 0.07, 0.34, 0, 0.14, 0.16, 0.08, b),
      ...[0, 1, 2, 3].map((i) =>
        box(
          s * (0.17 + i * 0.09),
          0.3 - i * 0.055,
          0,
          0.11,
          0.17 - i * 0.012,
          0.03,
          i % 2 ? a : dim(a, 0.88),
        ),
      ),
    ]),
    box(0, 0.46, 0, 0.03, 0.26, 0.03, b),
  ],
  nut: (a, b) => [
    ...disc(0, 0.16, 0.08, a),
    ...disc(0.06, 0.27, 0.32, a),
    ...disc(0.35, 0.17, 0.09, a),
    ...disc(0.4, 0.1, 0.06, b),
  ],
  pod: (a, b, c) => [
    ...Array.from({ length: 9 }, (_, i): Bit =>
      box(sin(i * 0.36) * 0.12, i * 0.12, 0, 0.13, 0.125, 0.06, i % 2 ? a : b),
    ),
    box(0.02, 1.06, 0, 0.03, 0.12, 0.03, c),
  ],
  floss: (a, b, c) => [
    box(0, 0, 0, 0.04, 0.4, 0.04, c),
    box(-0.08, 0.34, 0, 0.12, 0.4, 0.16, a, 0.2),
    box(0.1, 0.34, 0, 0.1, 0.36, 0.14, a, -0.3),
    ...ring(9, 0, (t, i) => [
      box(
        cos(t) * 0.16,
        0.6 + (i % 4) * 0.1,
        sin(t) * 0.12,
        0.1,
        0.05,
        0.1,
        b,
        t,
      ),
      box(
        cos(t) * 0.16,
        0.57 + (i % 4) * 0.1,
        sin(t) * 0.12,
        0.03,
        0.04,
        0.03,
        0x6a4a34,
      ),
    ]),
  ],
  cattail: (a, b, c) => [
    box(0, 0, 0, 0.04, 1.2, 0.04, c),
    ...disc(0.66, 0.09, 0.36, a),
    box(0, 1.02, 0, 0.05, 0.2, 0.05, b),
    box(0.1, 0, 0, 0.05, 0.9, 0.02, c),
    box(-0.12, 0, 0.03, 0.05, 0.72, 0.02, c),
  ],
  bur: (a, b) => [
    ...disc(0.1, 0.16, 0.26, a),
    ...ring(12, 0, (t, i) => [
      box(
        cos(t) * 0.22,
        0.12 + (i % 4) * 0.07,
        sin(t) * 0.22,
        0.12,
        0.03,
        0.03,
        b,
        -t,
      ),
    ]),
    box(0, 0.36, 0, 0.14, 0.09, 0.14, 0x9a5ab0),
  ],
  berries: (a, b, c) => [
    box(0, 0, 0, 0.06, 0.5, 0.06, c),
    ...Array.from({ length: 24 }, (_, i): Bit => {
      const t = i * 2.4,
        y = 0.3 + (i / 24) * 0.6,
        r = 0.16 * (1.15 - i / 24)
      return box(cos(t) * r, y, sin(t) * r, 0.11, 0.1, 0.11, i % 3 ? a : b)
    }),
  ],
  moss: (a, b) =>
    ring(18, 0, (t, i) => {
      const r = 0.34 * Math.sqrt((i + 0.5) / 18)
      return [
        box(
          cos(t * 5) * r,
          0,
          sin(t * 5) * r,
          0.17,
          0.26 - r * 0.4 + (i % 3) * 0.03,
          0.17,
          i % 2 ? a : b,
          t,
        ),
      ]
    }),
  soldiers: (a, b) =>
    ring(9, 0, (t, i) => {
      const r = 0.26 * Math.sqrt((i + 0.4) / 9),
        h = 0.18 + (i % 4) * 0.06
      return [
        box(cos(t * 4) * r, 0, sin(t * 4) * r, 0.05, h, 0.05, b),
        box(cos(t * 4) * r, h, sin(t * 4) * r, 0.09, 0.07, 0.09, a),
      ]
    }),
  crust: (a, b, c) => [
    ...disc(0, 0.42, 0.2, c),
    ...ring(12, 0, (t, i) => [
      box(
        cos(t) * 0.22 * ((i % 3) * 0.4 + 0.4),
        0.19,
        sin(t) * 0.22 * ((i % 3) * 0.4 + 0.4),
        0.14,
        0.04,
        0.12,
        i % 2 ? a : b,
        t,
      ),
    ]),
  ],
  curl: (a, b, c) => [
    ...ring(9, 0, (t) => [
      box(
        0,
        0.24 + sin(t) * 0.2,
        cos(t) * 0.2,
        0.8,
        0.12,
        0.06,
        sin(t * 2) > 0 ? a : b,
      ),
    ]),
    ...[-0.2, 0.06, 0.26].map((x) => box(x, 0.45, 0, 0.12, 0.03, 0.2, c)),
  ],
  stick: (a, b, c) => [
    ...Array.from({ length: 8 }, (_, i): Bit =>
      box(
        (i - 3.5) * 0.12,
        0.04,
        0,
        0.125,
        0.16,
        0.16,
        i % 2 ? a : dim(a, 0.9),
      ),
    ),
    ...[-1, 1].flatMap((s): Bit[] => [
      box(s * 0.52, 0.055, 0, 0.08, 0.13, 0.13, b),
      box(s * 0.58, 0.08, 0, 0.07, 0.08, 0.08, c),
    ]),
  ],
  shell: (a, b, c) => [
    ...[0, 1, 2, 3, 4].map((i) =>
      box(
        0,
        i * 0.055,
        -0.1 + i * 0.03,
        0.42 - Math.abs(i - 1.4) * 0.09,
        0.057,
        0.16,
        i % 2 ? a : b,
      ),
    ),
    ...[-0.12, 0, 0.12].map((x) => box(x, 0.02, -0.01, 0.03, 0.22, 0.03, c)),
  ],
  snail: (a, b, c) => [
    ...ring(10, 0, (t, i) => [
      box(
        cos(t) * 0.17,
        0.2 + sin(t) * 0.17,
        0,
        0.13,
        0.13,
        0.2 - i * 0.004,
        i % 2 ? a : b,
      ),
    ]),
    box(0, 0.17, 0, 0.18, 0.18, 0.26, b),
    box(0, 0.2, 0, 0.08, 0.08, 0.3, c),
  ],
  husk: (a, b, c) => [
    box(0, 0.1, 0, 0.2, 0.2, 0.5, a),
    box(0, 0.16, -0.16, 0.24, 0.18, 0.2, b),
    box(0, 0.28, -0.02, 0.04, 0.03, 0.34, c),
    ...[-1, 1].flatMap((s) =>
      [-0.14, 0, 0.14].map((z) =>
        box(s * 0.16, 0, z, 0.14, 0.12, 0.04, b, s * 0.5),
      ),
    ),
  ],
}
// -------------------------------------------------------------------- lists
// name | shape | inks | when | where | rare | what's under it
const fungi = `
  Yellow morel | morel | tek | S | w | 4 | Comes up around dying elms in May. Whoever finds a patch takes the address to the grave.
  Black morel | morel | kex | S | w | 4 | A week or two ahead of the yellow ones, and harder to see.
  Giant puffball | puff | www | UF | lw | 3 | Can outgrow a basketball. Inside it is white all the way through, until it isn’t.
  Pear-shaped puffball | puff | tee | F | w | 1 | Step on an old one and it smokes.
  Chicken of the woods | shelf | oyk | UF | w | 3 | Orange shelves on an oak, bright enough to stop a car.
  Hen of the woods | rose | ank | F | w | 3 | Sits at the foot of an old oak and comes back to the same one for years.
  Turkey tail | bands | nab | SUFW | w | 1 | Every band is a different color, and no two are the same.
  Violet-toothed polypore | bands | eph | SUFW | w | 1 | Look underneath. The purple’s on the bottom.
  Pheasant’s back | shelf | tnk | S | w | 2 | Smells like cucumber. Truly.
  Oyster mushroom | shelf | eww | SUFW | w | 2 | Grows on dead hardwoods, even in a January thaw.
  Golden oyster | shelf | yye | SUF | w | 2 | Got loose from grow-your-own kits. Now it’s all over the state’s dead elms.
  Artist’s conk | shelf | nwe | SUFW | w | 2 | Scratch the white side and the line stays brown for good. People draw on them.
  Tinder conk | hoof | ank | SUFW | w | 2 | Hoof-shaped, on birch. It’ll hold a coal for hours.
  Birch polypore | hoof | ewe | SUFW | w | 2 | Only ever on birches.
  Red-belted conk | hoof | kry | SUFW | w | 2 | Adds a layer every year, so it can be read like a tree.
  Fly agaric | wart | yew | UF | w | 3 | The one from the storybooks. Around here it’s more often yellow than red. Poisonous.
  Destroying angel | veil | www | UF | w | 3 | Beautiful, pure white, and the reason nobody should guess. Deadly.
  Green-spored parasol | veil | etg | UF | l | 2 | Pops up in lawns after rain. Makes more people sick than any other mushroom in the country.
  Shaggy mane | ink | wtx | F | l | 1 | Picked at noon, black soup by supper.
  Common ink cap | clump | anx | SUF | lw | 1 | Turns to ink from the edge up. People have written with it.
  Mica cap | clump | ten | SUF | w | 1 | Dusted with something that glitters, until the first rain.
  Fairy ring mushroom | slim | tee | SUF | l | 1 | Grows in circles that get wider every year.
  Haymaker | slim | nte | SU | l | 1 | The little brown one in every mown lawn in June.
  Jack-o’-lantern | clump | ooy | UF | w | 3 | In a truly dark room the gills glow, just barely. Poisonous.
  Honey mushroom | clump | tne | F | w | 1 | Runs underground in black laces that can cover a whole wood.
  Velvet foot | clump | onk | FW | w | 3 | Fruits in winter, with snow on its cap.
  Orange mycena | slim | ooy | SUF | w | 2 | Leaves your fingers orange.
  Bleeding mycena | slim | uce | SUF | w | 2 | Snap the stem and it bleeds dark red.
  Pinwheel | slim | wxw | SU | w | 1 | Dries to nothing, and comes back up when it rains.
  Indigo milk cap | cap | bib | UF | w | 4 | Blue all the way through, and the milk is blue too.
  Emetic russula | cap | rww | UF | w | 1 | Red cap, white stem, and a name that is a warning.
  Quilted green russula | cap | mww | U | w | 2 | Cracked like an old plate.
  Violet cort | cap | pph | F | w | 2 | Slippery and purple. It looks made up.
  Old man of the woods | bolete | xan | U | w | 3 | Shaggy, gray and stooped.
  King bolete | bolete | nte | UF | w | 3 | Pores under the cap, where other mushrooms have gills.
  Slippery jack | bolete | nye | F | w | 1 | Under pines. The cap comes off like a wet sticker.
  Golden chanterelle | funnel | yyo | U | w | 3 | Smells of apricots.
  Black trumpet | funnel | xaa | U | w | 4 | Looks like a hole in the ground. Most people step over them.
  Scarlet cup | cup | rww | S | w | 3 | The first color in the woods, sometimes through the snow.
  Orange peel fungus | cup | oee | F | w | 2 | Everyone picks one up once, thinking somebody littered.
  Witches’ butter | jelly | yyk | SUFW | w | 1 | Shrivels in the sun and plumps back up in the rain.
  Wood ear | jelly | nnk | SUFW | w | 1 | Feels exactly like an ear.
  Crown-tipped coral | coral | eet | SUF | w | 2 | Every tip has its own tiny crown.
  Lion’s mane | tooth | wwn | F | w | 4 | A white pom-pom, high on a wounded tree.
  Bear’s head tooth | tooth | ewk | F | w | 3 | Icicles, on a log, in September.
  Barometer earthstar | star | tnk | SUFW | w | 3 | Opens its arms when it’s wet and folds them when it’s dry.
  Bird’s nest fungus | nest | nea | UF | wl | 3 | A nest a quarter inch wide. A raindrop knocks the eggs out.
  Elegant stinkhorn | horn | oox | UF | l | 2 | Comes up in mulch overnight. You’ll smell it first.
  Dead man’s fingers | fingers | xaw | SUFW | w | 3 | Reaching out of a buried stump.
  Wolf’s milk | slime | hhk | SUF | w | 2 | Pink beads on a log. Not a fungus at all: a slime mold.
  Dog vomit slime mold | slime | yyn | SU | lw | 2 | The name is accurate. It creeps an inch or so a day.`
const leaves = `
  Sugar maple | maple | oyn | F | wl | 1 | The state tree. Orange, red and gold on the same branch.
  Red maple | maple | rcn | SF | w | 1 | Toothed edges, red stalks, first to turn.
  Silver maple | maple | yan | F | w | 1 | Flip it over. That’s the silver.
  Norway maple | maple | ygc | F | l | 1 | Street tree. Still green when everything else is bare.
  Boxelder | three | ygg | F | w | 1 | A maple in disguise. It gets mistaken for poison ivy.
  Red oak | spike | ukn | F | w | 1 | Points on every lobe, each with a bristle.
  White oak | oak | cun | F | w | 1 | Round lobes. Some hang on brown until spring.
  Bur oak | oak | tnk | F | wl | 2 | The oaks on Observatory Hill were here before the state was.
  Black oak | spike | onk | F | w | 2 | Shinier than a red oak and cut deeper.
  American elm | oval | ygn | F | w | 2 | Lopsided at the bottom, always.
  White ash | ladder | pyn | F | w | 2 | Turns purple. There are fewer every year.
  Basswood | heart | ygm | F | w | 1 | A lopsided heart.
  Shagbark hickory | hand | yon | F | w | 2 | Five leaflets, gold, on a tree that’s peeling.
  Black walnut | ladder | ygm | F | w | 1 | First to drop. Often by Labor Day.
  Paper birch | oval | yym | F | w | 1 | Small, bright yellow, double-toothed.
  River birch | oval | yem | F | s | 1 | From along the water, where the bark hangs in curls.
  Quaking aspen | round | yye | F | w | 1 | The stalk is flat, so it shakes in no wind at all.
  Eastern cottonwood | heart | yyg | UF | s | 1 | Sounds like rain when it blows.
  Ginkgo | fan | yym | F | l | 3 | The tree drops all of them in a single day.
  Honey locust | ladder | yyn | F | l | 1 | Confetti for the sidewalk.
  Hackberry | oval | gmn | UF | w | 1 | Covered in little bumps. That’s an insect’s apartment.
  Northern catalpa | heart | lgn | UF | l | 2 | Big enough to use as an umbrella.
  Sycamore | maple | tnm | F | l | 2 | Wider than your hand, on a tree in camouflage.
  Eastern redbud | heart | ygu | F | l | 2 | A perfect valentine.
  Ohio buckeye | hand | oun | F | l | 2 | Five fingers. Admired, on this campus, through gritted teeth.
  Staghorn sumac | ladder | rrc | F | wl | 1 | The first red thing on the roadside in September.
  Virginia creeper | hand | rcc | F | w | 1 | Five leaflets. Not the one to worry about.
  Poison ivy | three | rgc | SUF | w | 2 | Leaves of three. Look, take a picture, and leave it there.
  Black willow | long | ygm | UF | s | 1 | Long, thin and always near the water.
  White pine | needle | ddm | SUFW | w | 1 | Needles in fives, one for every letter of “white”.
  Red pine | needle | ggn | SUFW | w | 1 | Needles in twos. Bend one and it snaps.
  Tamarack | needle | yyn | F | s | 3 | A conifer that turns gold and drops every needle.`
const flowers = `
  Wood violet | five | iyg | S | wl | 1 | The state flower. Schoolchildren picked it in 1909.
  Large-flowered trillium | three | wyg | S | w | 2 | Three of everything. It can take seven years to bloom.
  Trout lily | bell | yyg | S | w | 2 | Leaves speckled like a brook trout.
  Bloodroot | eight | wyg | S | w | 2 | Open for a day or two. The root bleeds orange.
  Hepatica | eight | pwg | S | w | 2 | Wears a fur coat, because it blooms in the cold.
  Marsh marigold | five | yyg | S | s | 1 | A puddle of yellow wherever the ground is wet.
  Jack-in-the-pulpit | hood | gcg | S | w | 3 | Jack’s the one inside.
  Wild geranium | five | hwg | S | w | 1 | Its seeds are thrown by a spring.
  Shooting star | bell | hyg | S | w | 3 | Petals swept back like it’s falling.
  Wild columbine | bell | ryg | S | w | 2 | Five red spurs with nectar at the tip, just the length of a hummingbird’s tongue.
  Pasque flower | five | pyg | S | l | 4 | First bloom on the prairie, some years through snow.
  Prairie smoke | ball | hcg | S | l | 3 | Goes to seed in pink wisps, and the whole hill looks like it’s smoldering.
  Wild ginger | cup | cug | S | w | 3 | The flower’s on the ground, under the leaves, for the beetles.
  Virginia bluebells | bell | bhg | S | w | 2 | Pink in the bud, blue in the bloom.
  Wild lupine | spike | bpg | S | l | 3 | The only thing a Karner blue caterpillar will eat.
  Spiderwort | three | pyg | SU | l | 1 | Open in the morning, closed by lunch.
  Showy lady’s slipper | slipper | hwg | U | s | 5 | An orchid. Can take fifteen years to flower, so leave it where it stands.
  Common milkweed | ball | hpg | U | l | 1 | Monarchs lay their eggs on this and nothing else.
  Butterfly weed | flat | oog | U | l | 2 | Orange enough to hear.
  Wild bergamot | ball | pwg | U | l | 1 | Bee balm. Smells like Earl Grey.
  Pale purple coneflower | cone | hug | U | l | 2 | Petals hang down like a shuttlecock.
  Black-eyed Susan | daisy | ykg | U | l | 1 | Nobody’s sure who Susan was.
  Compass plant | daisy | yyg | U | l | 3 | Leaves line up north and south. Roots go down fifteen feet.
  Prairie blazing star | spike | phg | U | l | 2 | Blooms from the top down.
  Joe-Pye weed | flat | hpg | U | s | 2 | Taller than you are.
  Queen Anne’s lace | flat | wcg | U | l | 1 | One dark dot in the middle. A drop of blood, they say.
  Chicory | daisy | bwg | U | l | 1 | Bluest thing in the ditch.
  Stiff goldenrod | flat | yyg | F | l | 1 | Takes the blame for ragweed’s work.
  New England aster | daisy | pyg | F | l | 1 | Last call for the bees.
  Bottle gentian | ball | ibg | F | s | 4 | Never opens. Only a bumblebee’s strong enough to get in.
  Dandelion | daisy | yyg | SU | l | 1 | One head, a couple hundred flowers.
  White clover | ball | whg | SU | l | 1 | Look for four. Go on.
  Witch hazel | eight | yug | FW | w | 3 | Blooms in November, when everybody else has gone home.`
const seeds = `
  Bur oak acorn | acorn | tnk | F | wl | 1 | Wears a fringed hat.
  Red oak acorn | acorn | unn | F | w | 1 | Takes two summers to ripen.
  White pine cone | cone | tne | SUFW | w | 1 | Long, bent and sticky.
  Red pine cone | cone | nkn | SUFW | w | 1 | A round one that fits in a fist.
  Norway spruce cone | cone | otn | SUFW | wl | 1 | The longest cones in the neighborhood.
  Maple key | wings | lgg | SU | wl | 1 | A helicopter. Throw it up.
  Buckeye | nut | keu | F | l | 2 | Shiny, lucky and from Ohio.
  Black walnut | nut | lmk | F | w | 1 | Stains your hands for a week.
  Hickory nut | nut | tnk | F | w | 1 | Squirrels get nearly all of them.
  Catalpa bean | pod | nkm | FW | l | 1 | A foot and a half long. Not a bean.
  Honey locust pod | pod | ckn | FW | l | 1 | Twisted, and rattles.
  Milkweed pod | floss | mwg | F | l | 1 | Children stuffed life jackets with this in the 1940s.
  Cattail | cattail | kng | UFW | s | 1 | A couple hundred thousand seeds, packed in felt.
  Burdock bur | bur | nte | F | wl | 1 | What gave somebody the idea for Velcro.
  Sumac cone | berries | crk | FW | wl | 1 | Fuzzy, sour and red all winter.
  Pincushion moss | moss | lgm | SUFW | w | 1 | Pale, round and soft as it looks.
  Haircap moss | moss | dgm | SUFW | w | 1 | A tiny pine forest.
  British soldiers | soldiers | rag | SUFW | w | 3 | A lichen, in uniform.
  Sunburst lichen | crust | yoa | SUFW | wls | 2 | Orange, on stone, wherever birds like to sit.
  Reindeer lichen | coral | wag | SUFW | w | 3 | Grows a few millimeters a year.
  Birch bark curl | curl | wuk | SUFW | w | 1 | Off the ground, never off the tree.
  Oak apple gall | nut | tue | SU | w | 2 | A wasp made this. The oak just went along with it.
  Beaver stick | stick | ewt | SUFW | s | 3 | Chewed clean at both ends.
  Cicada shell | husk | tok | U | w | 2 | Somebody grew out of this last night.
  Mystery snail | snail | nkt | SUF | s | 1 | Big as a golf ball. It isn’t from here.
  Zebra mussel | shell | exn | SUF | s | 1 | Small, striped and into everything.
  Fatmucket | shell | tne | SUF | s | 3 | A native mussel with a name nobody forgets.`
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z]+/g, "-")
const read = (set: Sprig["set"], s: string): Sprig[] =>
  s
    .trim()
    .split("\n")
    .map((row, i): Sprig => {
      const [name, shape, ink, when, where, rare, line] = row
          .trim()
          .split("|")
          .map((v) => v.trim()),
        [a, b, c] = ink.split("").map((k) => inks[k])
      let made: Bit[] | null = null
      return {
        id: set + "." + slug(name),
        name,
        set,
        when,
        where,
        rare: +rare,
        line,
        bits: () =>
          (made ??=
            set === "fungi"
              ? shapes[shape](a, b, c, i)
              : set === "leaves"
                ? picture(leaf[shape], a, b, c)
                : set === "flowers" && blooms[shape]
                  ? blooms[shape](a, b, c)
                  : (odd[shape] ?? ((p, q, r) => shapes[shape](p, q, r, i)))(
                      a,
                      b,
                      c,
                    )),
      }
    })
export const sprigs: Sprig[] = [
  ...read("fungi", fungi),
  ...read("leaves", leaves),
  ...read("flowers", flowers),
  ...read("seeds", seeds),
]
export const sprigOf = (id: string) => sprigs.find((s) => s.id === id)
