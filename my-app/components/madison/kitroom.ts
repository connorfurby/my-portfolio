import type { Bit, Limb } from "./engine"
import { markOf, reached, starsOf } from "./ladder"
import { beaten, everybody } from "./rivals"

// What people play with: paddles, rackets, bats, helmets, balls, bags and the
// rest, a dozen ways each. Every one is a small model painted by a pattern, so a
// new one is a line in `racks`, and a new kind of thing is one entry in `kinds`.
const { sin, cos, PI, floor, abs, min, max, hypot, round } = Math
const inks: Record<string, number> = {
  R: 0xc5203a,
  C: 0x8a1428,
  O: 0xf9772f,
  Y: 0xffd04a,
  L: 0xa8e05a,
  G: 0x3f8a5a,
  M: 0x1f6a52,
  T: 0x7addd6,
  A: 0x1fb8c8,
  B: 0x4a90e2,
  N: 0x2c4a8c,
  P: 0x8a6ae0,
  V: 0x4a2a68,
  H: 0xf58cb0,
  F: 0xff5fa2,
  W: 0xfff6ec,
  S: 0xc8cbe0,
  K: 0x2a2440,
  D: 0x101018,
  E: 0x6a4430,
  Z: 0xd8aa70,
  I: 0xbfe8ff,
  U: 0xe0b84a,
}
const hue = [0xff5a5a, 0xff9f4a, 0xffd04a, 0x6ad06a, 0x4aa0ff, 0x9a6ae0]
const dice = (a: number, b: number) => {
  const v = sin(a * 12.9898 + b * 78.233) * 43758.5453
  return v - floor(v)
}
// The W off the helmet, near enough, five across.
const badge = ["10001", "10001", "10101", "11011", "10001"]
// What colour a spot is, across and up from nought to one.
type Paint = (u: number, v: number) => [ink: number, glow: number]
const patterns: Record<
  string,
  (u: number, v: number) => 0 | 1 | 2 | [number, number]
> = {
  plain: () => 0,
  tip: (_, v) => (v > 0.72 ? 1 : 0),
  stripe: (u) => (abs(u - 0.5) < 0.13 ? 1 : 0),
  three: (u) => (abs(u - 0.5) < 0.09 ? 1 : abs(u - 0.5) < 0.24 ? 2 : 0),
  pins: (u) => (floor(u * 9) % 2 ? 1 : 0),
  hoops: (_, v) => (floor(v * 5) % 2 ? 1 : 0),
  check: (u, v) => ((floor(u * 4) + floor(v * 4)) % 2 ? 1 : 0),
  split: (u) => (u < 0.5 ? 0 : 1),
  sash: (u, v) => (abs(u - v) < 0.17 ? 1 : 0),
  dots: (u, v) =>
    hypot(((u * 3) % 1) - 0.5, ((v * 3) % 1) - 0.5) < 0.3 ? 1 : 0,
  star: (u, v) =>
    abs(u - 0.5) + abs(v - 0.5) < 0.3 || abs(u - 0.5) * abs(v - 0.5) < 0.008
      ? 1
      : 0,
  flame: (u, v) => {
    const h = 0.28 + 0.38 * dice(floor(u * 6), 2)
    return v < h * 0.55 ? 2 : v < h ? 1 : 0
  },
  camo: (u, v) => {
    const q = dice(floor(u * 4.4), floor(v * 4.4) + 3)
    return q < 0.4 ? 0 : q < 0.72 ? 1 : 2
  },
  wave: (u, v) => (abs(v - 0.5 - sin(u * PI * 2.4) * 0.2) < 0.13 ? 1 : 0),
  rainbow: (u) => [hue[min(5, floor(u * 6))], 0.4],
  galaxy: (u, v) => {
    const q = dice(floor(u * 9), floor(v * 9) + 1)
    return q > 0.93 ? [0xffffff, 1] : q > 0.86 ? 1 : q > 0.7 ? 2 : 0
  },
  cheese: (u, v) =>
    hypot(u - 0.3, v - 0.68) < 0.15 ||
    hypot(u - 0.72, v - 0.4) < 0.12 ||
    hypot(u - 0.35, v - 0.24) < 0.1
      ? 1
      : 0,
  bucky: (u, v) =>
    badge[4 - min(4, max(0, floor(v * 7 - 1)))]?.[floor(u * 7 - 1)] === "1" &&
    v > 0.14 &&
    v < 0.86
      ? 1
      : 0,
  wood: (u, v) => (dice(floor(u * 7), floor(v * 2)) > 0.62 ? 1 : 0),
  ice: (u, v) => (abs(u + v * 0.6 - 0.8) < 0.07 ? [0xffffff, 0.9] : 0),
  lit: () => 0,
  cow: (u, v) =>
    sin(u * 9 + 1) * cos(v * 8 + 2) + sin((u + v) * 5) * 0.4 > 0.42 ? 1 : 0,
}
const glows: Record<string, number> = { lit: 0.95, ice: 0.45, cheese: 0.4 }
const painter = (s: Skin): Paint => {
  const f = patterns[s.look] ?? patterns.plain,
    at = glows[s.look] ?? (s.rare > 4 ? 0.5 : 0.3)
  return (u, v) => {
    const k = f(max(0, min(0.999, u)), max(0, min(0.999, v)))
    return Array.isArray(k) ? k : [s.ink[k], at]
  }
}
// -------------------------------------------------------------------- models
// A flat face out of cells: `n` across and `m` up, standing in x and y.
const face = (
  P: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
  d: number,
  n: number,
  m: number,
  // Which cells are there at all.
  on: (u: number, v: number) => boolean = () => true,
  z = 0,
): Bit[] =>
  Array.from({ length: n * m }, (_, i): Bit | null => {
    const u = ((i % n) + 0.5) / n,
      v = (floor(i / n) + 0.5) / m
    if (!on(u, v)) return null
    const [ink, glow] = P(u, v)
    return [
      x + (u - 0.5) * w,
      y + (v - 0.5 / m) * h,
      z,
      w / n + 0.001,
      h / m + 0.001,
      d,
      ink,
      glow,
    ]
  }).filter((b): b is Bit => !!b)
// The same lying down, in x and z.
const slab = (
  P: Paint,
  y: number,
  w: number,
  h: number,
  l: number,
  n: number,
  m: number,
  x = 0,
  z = 0,
): Bit[] =>
  Array.from({ length: n * m }, (_, i): Bit => {
    const u = ((i % n) + 0.5) / n,
      v = (floor(i / n) + 0.5) / m,
      [ink, glow] = P(u, v)
    return [
      x + (u - 0.5) * w,
      y,
      z + (v - 0.5) * l,
      w / n + 0.001,
      h,
      l / m + 0.001,
      ink,
      glow,
    ]
  })
// Every ball is made this big, and `held` brings it down to size.
const BALL = 0.3
// A ball out of cubes, painted all the way round.
const orb = (P: Paint, r: number, n = 4): Bit[] => {
  const out: Bit[] = [],
    s = (r * 2) / n
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++) {
        const x = (i + 0.5) * s - r,
          y = (j + 0.5) * s - r,
          z = (k + 0.5) * s - r,
          far = hypot(x, y, z) / r
        if (far > 1.12 || far < 0.6) continue
        const [ink, glow] = P(
          (Math.atan2(x, z) / (PI * 2) + 0.5) % 1,
          (y / r + 1) / 2,
        )
        out.push([x, y - s / 2, z, s + 0.001, s, s + 0.001, ink, glow])
      }
  return out
}
// A stick, thicker or thinner as it goes, painted along its length.
const rod = (
  P: Paint,
  cuts: [from: number, to: number, wide: number][],
): Bit[] => {
  const top = cuts[cuts.length - 1][1]
  return cuts.flatMap(([a, b, w]) => {
    const n = max(1, round((b - a) / 0.12))
    return Array.from({ length: n }, (_, i): Bit => {
      const y = a + ((b - a) * i) / n,
        [ink, glow] = P(((y / top) * 3) % 1, y / top)
      return [0, y, 0, w, (b - a) / n + 0.001, w, ink, glow]
    })
  })
}
const dim = (c: number, k = 0.7) =>
  (round(((c >> 16) & 255) * k) << 16) |
  (round(((c >> 8) & 255) * k) << 8) |
  round((c & 255) * k)
export type Skin = {
  id: string
  kind: string
  name: string
  look: string
  ink: [number, number, number]
  rare: number
  // How it's come by. See `way`.
  how: string
  line: string
}
export type Kind = {
  id: string
  name: string
  // One of them, for a sentence.
  one: string
  ink: string
  deep: string
  games: string[]
  // Whose challengers count for the ones that are won off somebody.
  foes?: string
  bits(s: Skin, P: Paint): Bit[]
  // Goes on somebody and not in their hands: over the head, or on the feet.
  worn?: "head" | "feet"
}
export const kinds: Kind[] = [
  {
    id: "paddle",
    name: "Paddles",
    one: "paddle",
    ink: "#ff9a8a",
    deep: "#5c2226",
    games: ["pong"],
    foes: "pong",
    bits: (s, P) => [
      [0, 0, 0, 0.05, 0.16, 0.05, s.ink[2]],
      ...face(P, 0, 0.12, 0.25, 0.27, 0.04, 7, 7, (u, v) => {
        return hypot(u - 0.5, v - 0.5) < 0.56
      }),
    ],
  },
  {
    id: "racket",
    name: "Rackets",
    one: "racket",
    ink: "#d6f07a",
    deep: "#44561c",
    games: ["rally"],
    foes: "rally",
    bits: (s, P) => [
      [0, 0, 0, 0.08, 0.3, 0.08, s.ink[2]],
      [0, 0.28, 0, 0.06, 0.24, 0.06, s.ink[0]],
      ...Array.from({ length: 16 }, (_, i): Bit => {
        const a = (i / 16) * PI * 2,
          [ink, glow] = P(i / 16, (sin(a) + 1) / 2)
        return [
          cos(a) * 0.25,
          0.79 + sin(a) * 0.32,
          0,
          0.1,
          0.13,
          0.075,
          ink,
          glow,
        ]
      }),
      ...[-0.12, -0.04, 0.04, 0.12].map((x): Bit => [
        x,
        0.54,
        0,
        0.012,
        0.5,
        0.015,
        s.ink[1],
        0.3,
      ]),
      ...[0.6, 0.7, 0.8, 0.9, 1].map((y): Bit => [
        0,
        y,
        0,
        0.42,
        0.012,
        0.015,
        s.ink[1],
        0.3,
      ]),
    ],
  },
  {
    id: "bat",
    name: "Bats",
    one: "bat",
    ink: "#ffcf8a",
    deep: "#5a3a1a",
    games: ["bat"],
    foes: "pitcher",
    bits: (s, P) => [
      [0, -0.03, 0, 0.1, 0.05, 0.1, s.ink[2]],
      [0, 0, 0, 0.06, 0.34, 0.06, s.ink[2]],
      ...rod(P, [
        [0.34, 0.52, 0.08],
        [0.52, 0.7, 0.105],
        [0.7, 1.08, 0.135],
      ]),
    ],
  },
  {
    id: "helmet",
    name: "Football helmets",
    one: "helmet",
    ink: "#ff8a8a",
    deep: "#5a1626",
    games: ["gridiron", "drill", "boot"],
    worn: "head",
    bits: (s, P) => [
      // The shell, front to back over the top, then the sides.
      ...slab(P, 2.42, 0.84, 0.16, 0.82, 7, 7, 0, -0.02),
      ...slab(P, 2.58, 0.62, 0.09, 0.6, 7, 7, 0, -0.03),
      ...face(P, 0, 2.02, 0.84, 0.5, 0.1, 7, 5, () => true, -0.42),
      ...[-1, 1].flatMap((q): Bit[] => [
        ...Array.from({ length: 25 }, (_, i): Bit => {
          const u = ((i % 5) + 0.5) / 5,
            v = (floor(i / 5) + 0.5) / 5,
            [ink, glow] = P(u, v)
          return [
            q * 0.42,
            2 + (v - 0.1) * 0.52,
            -0.36 + u * 0.62,
            0.1,
            0.106,
            0.126,
            ink,
            glow,
          ]
        }),
        [q * 0.44, 1.86, 0.1, 0.1, 0.2, 0.42, s.ink[0], 0.3],
        [q * 0.485, 2.16, 0.02, 0.02, 0.12, 0.12, s.ink[2], 0.2],
        // The mask.
        [q * 0.4, 1.9, 0.44, 0.05, 0.34, 0.05, s.ink[2], 0.3],
      ]),
      [0, 2.4, 0.38, 0.84, 0.14, 0.1, s.ink[0], 0.3],
      [0, 1.88, 0.47, 0.8, 0.05, 0.05, s.ink[2], 0.3],
      [0, 2.0, 0.49, 0.76, 0.05, 0.05, s.ink[2], 0.3],
      [0, 1.88, 0.48, 0.05, 0.16, 0.05, s.ink[2], 0.3],
    ],
  },
  {
    id: "football",
    name: "Footballs",
    one: "football",
    ink: "#e8a87a",
    deep: "#4a2a1a",
    games: ["gridiron", "drill", "boot"],
    bits: (s, P) => [
      ...[
        [-0.22, 0.1],
        [-0.14, 0.18],
        [-0.05, 0.25],
        [0.05, 0.25],
        [0.14, 0.18],
        [0.22, 0.1],
      ].flatMap(([z, w], i): Bit[] => {
        const [ink, glow] = P((i + 0.5) / 6, 0.5)
        return [[0, -w / 2, z, w, w, 0.092, ink, glow]]
      }),
      [0, 0.12, 0, 0.05, 0.03, 0.2, s.ink[2], 0.5],
      ...[-0.06, 0, 0.06].map((z): Bit => [
        0,
        0.125,
        z,
        0.12,
        0.03,
        0.025,
        s.ink[2],
        0.5,
      ]),
    ],
  },
  {
    id: "basket",
    name: "Basketballs",
    one: "basketball",
    ink: "#ffb070",
    deep: "#5a3216",
    games: ["hoops", "kohl"],
    foes: "hoops",
    bits: (_, P) => orb(P, BALL, 6),
  },
  {
    id: "soccer",
    name: "Soccer balls",
    one: "soccer ball",
    ink: "#e8f0ff",
    deep: "#2c3858",
    games: ["kicks", "saves"],
    foes: "keeper",
    bits: (_, P) => orb(P, BALL, 5),
  },
  {
    id: "gloves",
    name: "Keeper’s gloves",
    one: "pair of gloves",
    ink: "#ffe08a",
    deep: "#5a4a16",
    games: ["saves"],
    bits: (s, P) => [
      ...face(P, 0, -0.1, 0.32, 0.22, 0.24, 4, 3),
      ...[-0.12, -0.04, 0.04, 0.12].map((x): Bit => [
        x,
        0.12,
        0,
        0.07,
        0.12 - abs(x) * 0.2,
        0.2,
        s.ink[0],
        0.4,
      ]),
      [0.19, -0.04, 0, 0.08, 0.14, 0.18, s.ink[0], 0.4],
      [0, -0.24, 0, 0.27, 0.14, 0.24, s.ink[2]],
    ],
  },
  {
    id: "volley",
    name: "Volleyballs",
    one: "volleyball",
    ink: "#ffe9b0",
    deep: "#54481c",
    games: ["volley", "barn"],
    bits: (_, P) => orb(P, BALL, 5),
  },
  {
    id: "stick",
    name: "Hockey sticks",
    one: "hockey stick",
    ink: "#9fd8ff",
    deep: "#1e3c5c",
    games: ["puck"],
    foes: "goalie",
    bits: (s, P) => [
      ...rod(P, [[0, 1.3, 0.07]]),
      [0, 1.3, 0, 0.085, 0.22, 0.085, s.ink[2]],
      ...Array.from({ length: 4 }, (_, i): Bit => [
        0.02,
        -0.02,
        0.06 + i * 0.13,
        0.07,
        0.15,
        0.131,
        i % 2 ? s.ink[2] : s.ink[1],
        0.3,
      ]),
    ],
  },
  {
    id: "skates",
    name: "Skates",
    one: "pair of skates",
    ink: "#c8f0ff",
    deep: "#24485a",
    games: ["puck", "skate"],
    worn: "feet",
    // One of them, standing in the middle.
    bits: (s, P) => [
      ...face(P, 0, 0.04, 0.38, 0.34, 0.44, 3, 3),
      [0, 0, 0.24, 0.37, 0.16, 0.16, s.ink[0], 0.3],
      [0, 0.33, 0, 0.4, 0.06, 0.46, s.ink[2], 0.3],
      [0, -0.09, 0.04, 0.05, 0.1, 0.68, 0xdfe6f6, 0.6],
    ],
  },
  {
    id: "bowl",
    name: "Bowling balls",
    one: "bowling ball",
    ink: "#c0a0ff",
    deep: "#33205c",
    games: ["lanes"],
    bits: (s, P) => [
      ...orb(P, BALL, 6),
      [-0.05, 0.285, 0.04, 0.05, 0.025, 0.05, s.ink[2]],
      [0.05, 0.285, 0.04, 0.05, 0.025, 0.05, s.ink[2]],
      [0, 0.285, -0.06, 0.055, 0.025, 0.055, s.ink[2]],
    ],
  },
  {
    id: "sacks",
    name: "Cornhole bags",
    one: "set of bags",
    ink: "#ffc0a0",
    deep: "#5a3224",
    games: ["bags"],
    foes: "bags",
    bits: (_, P) => [
      ...slab(P, -0.035, 0.17, 0.07, 0.17, 5, 5),
      ...slab(P, -0.022, 0.19, 0.045, 0.15, 5, 5),
    ],
  },
  {
    id: "putter",
    name: "Putters",
    one: "putter",
    ink: "#a8f0b0",
    deep: "#1e4c30",
    games: ["putt"],
    bits: (s, P) => [
      [0, 0.1, 0, 0.045, 0.7, 0.045, 0xcfd2e4, 0.3],
      ...rod(P, [[0.78, 1.08, 0.07]]).slice(-3),
      ...slab(P, -0.02, 0.11, 0.12, 0.38, 2, 5, 0, 0.1),
      [0, 0.1, 0.1, 0.03, 0.015, 0.3, s.ink[1], 0.6],
    ],
  },
  {
    id: "golf",
    name: "Golf balls",
    one: "golf ball",
    ink: "#ffffff",
    deep: "#40445c",
    games: ["putt"],
    bits: (_, P) => orb(P, BALL, 4),
  },
  {
    id: "disc",
    name: "Golf discs",
    one: "disc",
    ink: "#ff9a6a",
    deep: "#5a2c1c",
    games: ["discs"],
    bits: (s, P) => [
      ...Array.from({ length: 25 }, (_, i): Bit | null => {
        const u = ((i % 5) + 0.5) / 5,
          v = (floor(i / 5) + 0.5) / 5
        if (hypot(u - 0.5, v - 0.5) > 0.54) return null
        const [ink, glow] = P(u, v)
        return [
          (u - 0.5) * 0.62,
          0.02,
          (v - 0.5) * 0.62,
          0.125,
          0.09,
          0.125,
          ink,
          max(glow, 0.5),
        ]
      }).filter((b): b is Bit => !!b),
      [0, 0, 0, 0.64, 0.07, 0.36, dim(s.ink[0]), 0.5],
      [0, 0, 0, 0.36, 0.07, 0.64, dim(s.ink[0]), 0.5],
    ],
  },
  {
    id: "cue",
    name: "Pool cues",
    one: "cue",
    ink: "#e8c890",
    deep: "#4a3420",
    games: ["pool"],
    foes: "pool",
    // Points along z, tip at nought.
    bits: (s, P) => [
      [0, 0, -0.03, 0.022, 0.022, 0.06, 0x7addd6, 0.4],
      [0, 0, -0.085, 0.024, 0.024, 0.05, 0xfff6ec, 0.3],
      [0, -0.002, -0.7, 0.028, 0.028, 1.2, s.ink[1], 0.2],
      ...Array.from({ length: 9 }, (_, i): Bit => {
        const [ink, glow] = P(((i * 0.37) % 1) * 0.99, (i + 0.5) / 9)
        return [0, -0.006, -1.35 - i * 0.095, 0.042, 0.042, 0.096, ink, glow]
      }),
      [0, -0.006, -2.2, 0.046, 0.046, 0.04, s.ink[2]],
    ],
  },
  {
    id: "board",
    name: "Chess boards",
    one: "board",
    ink: "#f0d8b8",
    deep: "#4c3424",
    games: ["chess", "checkers", "four"],
    foes: "board",
    // Two colours of square and a rim. See tables.ts.
    bits: (s) => [
      [0, 0, 0, 1.1, 0.08, 1.1, s.ink[2]],
      ...Array.from({ length: 64 }, (_, i): Bit => [
        ((i & 7) - 3.5) * 0.125,
        0.08,
        ((i >> 3) - 3.5) * 0.125,
        0.125,
        0.02,
        0.125,
        s.ink[((i & 7) + (i >> 3)) % 2],
        0.25,
      ]),
    ],
  },
  {
    id: "planks",
    name: "Skis and boards",
    one: "pair of skis",
    ink: "#a0e8ff",
    deep: "#1c4458",
    games: ["hill"],
    // Four of them side by side would be a snowboard. slope.ts lays them out.
    bits: (_, P) => slab(P, 0, 0.62, 0.07, 1.9, 5, 14),
  },
  {
    id: "tray",
    name: "Trays",
    one: "tray",
    ink: "#ffb0b0",
    deep: "#5a1c28",
    games: ["tray"],
    bits: (s, P) => [
      ...slab(P, 0.04, 1.15, 0.08, 1.5, 7, 9),
      ...[-1, 1].flatMap((q): Bit[] => [
        [0, 0.08, q * 0.76, 1.15, 0.2, 0.08, s.ink[2], 0.3],
        [q * 0.58, 0.08, 0, 0.08, 0.2, 1.5, s.ink[2], 0.3],
      ]),
    ],
  },
  {
    id: "oar",
    name: "Oars",
    one: "set of oars",
    ink: "#b0c8ff",
    deep: "#22305c",
    games: ["crew"],
    // The blade alone, facing z. crew.ts puts it on the end of the shaft.
    bits: (_, P) => face(P, 0, -0.12, 0.72, 0.32, 0.06, 6, 3),
  },
  {
    id: "cap",
    name: "Swim caps",
    one: "swim cap",
    ink: "#8ae8e0",
    deep: "#14484c",
    games: ["swim"],
    worn: "head",
    bits: (s, P) => [
      ...slab(P, 2.48, 0.78, 0.12, 0.74, 6, 6, 0, -0.02),
      ...face(P, 0, 2.2, 0.78, 0.3, 0.06, 6, 3, () => true, -0.38),
      ...[-1, 1].flatMap((q): Bit[] => [
        [q * 0.38, 2.24, -0.06, 0.05, 0.28, 0.62, s.ink[0], 0.3],
        [q * 0.17, 2.08, 0.36, 0.24, 0.16, 0.06, s.ink[1], 0.8],
        [q * 0.17, 2.05, 0.35, 0.29, 0.22, 0.03, s.ink[2]],
      ]),
      [0, 2.38, 0.34, 0.76, 0.12, 0.06, s.ink[0], 0.3],
      [0, 2.14, 0.37, 0.1, 0.04, 0.04, s.ink[2]],
    ],
  },
]

// --------------------------------------------------------------------- racks
// name | pattern | three inks | rare | how | what's written under it
//
// How it's come by:
//   -        theirs from the start
//   l5       reaching level 5 of any of its games
//   s12      twelve stars across its games
//   p8       playing eight times
//   c400     bought, for 400 curds
//   d        turns up now and then after a good game
//   f        lying about somewhere in the city. See strewn.ts
//   b3       won off the third challenger
//   x        won off the last one
const racks: Record<string, string> = {
  paddle: `
    House paddle | plain | R W Z | 1 | - | The rubber’s peeling. It has never lost its owner a game, he says.
    Blue side | plain | B W Z | 1 | p3 | Slightly less peeling.
    Danny’s spare | split | R B E | 1 | b1 | He wants it back.
    Pinstripe | pins | W N K | 2 | l3 | Very serious about a very small sport.
    Checkerboard | check | K W R | 2 | c250 | Counts as two games.
    Racing stripe | stripe | G W Z | 2 | d | Goes faster. Everyone agrees.
    Sandpaper | wood | Z E E | 2 | f | From before rubber. Sounds like a door knock.
    Lin’s own | flame | K R Y | 3 | b5 | He shook your hand first.
    Cheese grater | cheese | Y U E | 3 | d | Smells like the Capitol Square on a Saturday.
    Ice cold | ice | I T N | 4 | c900 | Keep it out of the sun.
    Night shift | galaxy | D P V | 4 | l8 | There’s a comet on the back.
    The unbeaten | lit | U W K | 5 | x | Solid gold. Terrible paddle. Wonderful paddle.`,
  racket: `
    Closet racket | plain | Y W K | 1 | - | Came with the dorm room.
    Clay season | plain | O W E | 1 | p3 | Red dust never quite comes out.
    Club issue | split | T W N | 1 | b3 | They have a van and everything.
    Candy cane | hoops | R W K | 2 | c250 | Only in season for a month. Used all year.
    Grass court | pins | L M E | 2 | l3 | Whites not included.
    Wooden | wood | Z E E | 2 | f | Weighs as much as a chair, and hits like one.
    Badger bite | stripe | C W K | 2 | d | Leaves a mark.
    Coach’s | check | G W K | 3 | b5 | He says you may keep it, if you move your feet.
    Neon | lit | F Y D | 3 | d | You can see it from the parking lot.
    Prism | rainbow | R Y B | 4 | c900 | Every string a different note.
    Deep space | galaxy | D T V | 4 | l8 | No drag at all.
    Seed one | lit | U W K | 5 | x | You can keep the ball, too.`,
  bat: `
    Ash | wood | Z E K | 1 | - | It’s a good stick.
    Painted black | plain | K S R | 1 | p3 | You can’t see it coming either.
    Barber pole | hoops | R W K | 2 | c250 | A little off the top.
    Fence post | wood | E Z E | 2 | f | Somebody’s cow is loose.
    Tipped | tip | Z R K | 2 | l3 | Dipped like an ice cream cone.
    Lefty’s | split | G W K | 1 | b2 | Works fine right-handed.
    Bratwurst | wave | E U E | 3 | d | Grilled, not boiled.
    Flamethrower | flame | K O Y | 3 | d | Warm to the touch.
    The knuckleball | dots | C W K | 3 | b4 | Nobody knows why this one works.
    Icicle | ice | I T N | 4 | c900 | Off the eaves of the boathouse.
    Milky Way | galaxy | D H V | 4 | l8 | For the ones that don’t come down.
    Lightning | lit | Y W K | 5 | x | Carved from a tree on Observatory Hill that was having a bad night.`,
  helmet: `
    Cardinal | plain | R W W | 1 | - | The regular Saturday one.
    Practice | plain | S W K | 1 | p2 | Dented by somebody much bigger.
    White and a stripe | stripe | W R K | 2 | l2 | Clean until the first series.
    Leather | wood | E Z E | 3 | f | No mask, no pads, no problem. Well, some problems.
    Throwback | three | C W Y | 2 | c300 | Off a team photo with mustaches in it.
    Blackout | stripe | D C K | 2 | l4 | Night games only.
    Big W | bucky | R W W | 3 | s9 | On both sides, so nobody has to ask.
    Woodland | camo | M G E | 2 | d | Opening day of a different season.
    Cheesehead | cheese | Y U K | 3 | d | Regulation size. Not regulation.
    Holstein | cow | W K S | 3 | c500 | Sixteen hundred pounds of blocking.
    Frozen field | ice | I W N | 4 | l7 | Breath included.
    Chrome | lit | S W K | 4 | c1100 | Blinds the secondary.
    Constellation | galaxy | D Y V | 4 | d | Best seen under the lights.
    The golden one | lit | U R R | 5 | s24 | Only comes out when you win by three scores.`,
  football: `
    Game ball | plain | E W W | 1 | - | Pebbled, brown, reliable.
    Beach ball | hoops | B W W | 1 | p3 | Floats, if you overthrow it.
    College stripes | tip | E W W | 2 | l2 | Easier to see coming.
    Snow game | plain | O W W | 2 | f | Orange, so somebody can find it.
    Midnight | pins | K P W | 2 | c250 | Hard on receivers.
    Candy | hoops | H W F | 2 | d | Tastes like leather.
    Tiger tail | pins | O K W | 3 | d | Bites back.
    Brat and bun | wave | U E R | 3 | c500 | Mustard on the laces.
    Comet | lit | T W W | 4 | l8 | Leaves the hand early.
    Prism | rainbow | R Y W | 4 | d | Six colors, one spiral.
    Trophy ball | lit | U W W | 5 | s24 | Heavier than it looks. Everything about it is.`,
  basket: `
    Blacktop | pins | O K K | 1 | - | Gone smooth on one side.
    Fresh out of the box | three | O E K | 1 | p3 | It still squeaks.
    Two-tone | split | O W K | 1 | b2 | Marcus from 4C had two.
    Red, white | hoops | R W K | 2 | l3 | The old league one, nearly.
    Quiet hours | plain | K S S | 2 | b3 | Bounces without a sound. The RA checked.
    Watermelon | pins | G M R | 2 | d | Do not drop it.
    Chalk | plain | W S K | 2 | f | Leaves a print on the backboard.
    Eight ball | star | D W K | 3 | c450 | Corner pocket.
    Lava | flame | K O Y | 3 | d | Game’s to eleven. Hurry.
    Moon | dots | S K W | 4 | c900 | Comes down in its own time.
    Aurora | wave | D L P | 4 | l8 | Only bounces after dark.
    Gold | lit | U W K | 5 | x | Seven feet of him handed it down to you.`,
  soccer: `
    Classic | dots | W K K | 1 | - | Black and white, like the films.
    Training | plain | Y K K | 1 | p3 | Bright enough for November.
    Red card | split | R W K | 2 | l3 | It’s not a threat. It’s a color.
    Muddy | camo | E Z G | 2 | f | It was white once.
    Terrace | three | G Y O | 2 | c250 | Sunburst yellow and John Deere green, like the chairs.
    Watercolor | wave | T H W | 2 | d | Don’t kick it in the rain.
    Ladybug | dots | R K K | 3 | d | Good luck, unless you’re the keeper.
    Varsity | hoops | O K W | 3 | b4 | It has your last five on it.
    Snow globe | ice | I W T | 4 | c900 | Shake before use.
    Night match | galaxy | D B V | 4 | l8 | Curls round the moon.
    The thirty-first | lit | U W K | 5 | x | A clean sheet, broken.`,
  gloves: `
    Loaners | plain | Y W K | 1 | - | A bit damp.
    Oven mitts | check | R W W | 1 | f | Surprisingly good at low ones.
    Traffic | plain | O W K | 1 | p3 | Stop.
    Frog | dots | L M M | 2 | d | Sticky.
    Zebra | pins | W K K | 2 | c250 | Hard to look at. That’s the point.
    Lobster | tip | R C C | 3 | d | Pinches on corners.
    Snow day | ice | I W N | 3 | l6 | Two pairs of socks inside.
    Bear paws | camo | E K E | 3 | c600 | Do not wave at bears.
    Gold hands | lit | U W K | 5 | l10 | Nothing gets past them. Not even salt.`,
  volley: `
    Beach | three | W Y B | 1 | - | There’s sand in it, somehow.
    Gym | plain | W S K | 1 | p3 | Leaves the good kind of sting.
    Sunset | hoops | O H Y | 2 | l3 | Match the sky. Win the point.
    Lime | split | L W K | 2 | c250 | Easy to find in the reeds.
    Barn board | wood | E Z K | 2 | f | From the rafters of the Field House.
    Badger | bucky | R W W | 3 | d | Twelve thousand people know how to say its name.
    Jellyfish | wave | P T W | 3 | d | Sets softly.
    Coconut | camo | E Z K | 3 | c500 | Bring your own beach.
    Northern lights | wave | D L T | 4 | l8 | Best at ten at night.
    Championship | lit | U R W | 5 | s18 | Signed by everybody on the floor.`,
  stick: `
    Garage | wood | Z W K | 1 | - | Has met the garage door.
    Shinny | hoops | R W K | 1 | p3 | Tape all the way up. All of it.
    Beer league | plain | G Y K | 1 | b2 | It’s seen eleven forty at night.
    Sherwood green | pins | M W K | 2 | l3 | Whippy.
    Hollow | plain | K R W | 2 | c250 | Weighs about what a sandwich does.
    Candy cane | hoops | W R G | 2 | d | Regulation curve.
    Driftwood | camo | Z E S | 2 | f | Mendota gave it back in April.
    Junior | split | T N W | 3 | b3 | Two hundred shots before breakfast.
    Frostbite | ice | I W N | 4 | c900 | Never needs wax.
    Red line | lit | R W D | 4 | l8 | Leaves a streak.
    Yeti’s | lit | W T T | 5 | x | It’s his lake, technically. It was his stick, too.`,
  skates: `
    Rentals | plain | E Z W | 1 | - | Size: close enough.
    Hockey | plain | K S W | 1 | p3 | They don’t do toe loops.
    Figure | plain | W S S | 1 | l2 | They do nothing but.
    Hot pink | plain | F W W | 2 | c250 | You will not be missed.
    Plaid | check | R K W | 2 | f | Somebody left them on the boathouse bench.
    Racing green | stripe | M Y Y | 2 | d | Long blades, short patience.
    Rocket | flame | N O Y | 3 | d | Point away from friends.
    Glass | ice | I W W | 4 | c900 | Back by midnight.
    Winged | lit | W U U | 5 | s18 | Off a statue, by the look of them.`,
  bowl: `
    House ball | plain | P Y K | 1 | - | Twelve pounds and three holes for somebody else’s hand.
    Swirl | wave | N T K | 1 | p3 | Look at it too long and you’ll miss your turn.
    Fourteen-pounder | plain | K S S | 2 | l3 | Arrives.
    Marble | camo | S W K | 2 | c250 | Off the Capitol floor, it isn’t.
    Pumpkin | pins | O E M | 2 | f | Won’t last past November.
    Cherry | tip | R G K | 2 | d | On top.
    Disco | check | S F K | 3 | d | Goes with the lights on league night.
    Wheel of cheddar | cheese | Y O E | 3 | c500 | Rolls true. Crumbles.
    Crystal | ice | I H N | 4 | c900 | It says you’ll pick up the spare.
    Planet | hoops | O U K | 4 | l8 | Has a ring, when nobody’s looking.
    Two hundred | lit | U W K | 5 | l10 | For the ones who don’t leave the ten pin.`,
  sacks: `
    Corn-filled | plain | Y W W | 1 | - | Actual corn. Squirrels know.
    Tailgate | split | R W W | 1 | p3 | One side slides, one side sticks.
    Gingham | check | R W W | 2 | c200 | Doubles as a very small picnic.
    Denim | plain | N O O | 2 | b3 | Cut from the lucky jorts.
    Hay bale | wood | U Z Z | 2 | f | Itchy.
    Pizza | dots | Y R R | 2 | d | Eight slices. Eight bags.
    Sunflower | star | Y E M | 3 | d | Follows the sun into the hole.
    Undefeated | bucky | N Y Y | 3 | b4 | Since May.
    Ice packs | ice | I W W | 4 | c700 | Good for the shoulder afterward.
    Holstein | cow | W K K | 5 | x | Moo.`,
  putter: `
    Rental | plain | S R K | 1 | - | It’s chained to the hut. It was.
    Blade | plain | U W K | 1 | p3 | Thin, and honest.
    Lawn chair | hoops | G Y K | 2 | f | Bent aluminum and webbing. Reads greens.
    Croquet | hoops | R W E | 2 | c250 | Wrong sport. Right attitude.
    Mallet | wood | Z E E | 2 | l3 | For tent pegs and birdies.
    Flamingo | plain | H F F | 3 | d | Hold it by the feet.
    Racing flag | check | K W R | 3 | d | The hole is the finish.
    Windmill | star | W R B | 3 | c500 | Wins its own hole.
    Laser | lit | L D D | 4 | l8 | Straight. Straighter than that.
    Gold standard | lit | U W K | 5 | s18 | Twenty-seven holes, one club.`,
  golf: `
    Range ball | stripe | W R R | 1 | - | One red stripe and no future.
    Yellow | plain | Y W W | 1 | p2 | Hard to lose.
    Blue | plain | B W W | 1 | p4 | Hard to find in the lake.
    Pink | plain | F W W | 2 | l3 | Everyone wants the pink one.
    Beach ball | pins | R W B | 2 | c200 | A very small beach.
    Eyeball | dots | W A D | 2 | f | It’s watching the hole.
    Pokeberry | split | V H H | 2 | d | Stains the green.
    Globe | camo | B G W | 3 | d | You are here.
    Curd | cheese | W Y U | 3 | c450 | Squeaks when it drops.
    Firefly | lit | L Y Y | 4 | l8 | Made for the late tee time.
    Pearl | lit | W I I | 5 | s15 | Out of the lake, off the barge, into the hole.`,
  disc: `
    Loaner | plain | O W W | 1 | - | Somebody’s phone number is on the bottom.
    Mendota blue | plain | B W W | 1 | p2 | The lake has several like it.
    Bullseye | star | R W W | 2 | l2 | Aim for the basket. It aims back.
    Tie-dye | rainbow | R Y B | 3 | d | Made on somebody’s porch on Mifflin.
    Pizza pan | dots | U R E | 2 | f | It flew once. That was enough.
    Pinwheel | check | T W W | 2 | c250 | Hypnotizes squirrels.
    Bark | camo | E G Z | 2 | d | Good luck finding it.
    Saucer | hoops | S T T | 4 | c800 | It came from somewhere over Picnic Point.
    Sundial | lit | Y O O | 5 | s6 | Always lands at noon.`,
  cue: `
    House cue | plain | C Z K | 1 | - | It rolls a little. So does the table.
    Straight one | plain | N Z K | 1 | p3 | You checked three.
    Ben’s second best | pins | R K K | 1 | b1 | He’s looking for it.
    Pool hall green | hoops | M W K | 2 | l3 | Chalk all down one side.
    Broom handle | wood | Z E R | 2 | f | From the back of the Plaza, probably.
    Barber | wave | R W B | 2 | c250 | Trims the rail.
    Rattlesnake | check | U E K | 3 | d | Bites on the break.
    1987 | three | V Y T | 3 | b4 | The alum would like you to have it.
    Wizard’s | galaxy | N Y U | 4 | c900 | Point it at the eight.
    Glass | ice | I W S | 4 | l8 | Hold it like you mean it.
    The quiet one | lit | D R W | 5 | x | He put it on the rail and left.`,
  board: `
    Coffee table | plain | W E E | 1 | - | Cream and walnut, one ring from a mug.
    Park bench | plain | S N K | 1 | b1 | Weatherproof, more or less.
    Forest | plain | W M E | 2 | l3 | Green felt and patience.
    Cardinal | plain | W R C | 2 | c300 | Every square a home game.
    Cherry | plain | H C E | 2 | d | Somebody’s grandfather made it.
    Lake and sand | plain | Z B N | 2 | f | Folded up in a jacket pocket on the Terrace.
    Night | plain | S K D | 3 | b4 | He plays without the lights on.
    Candy | plain | H T W | 3 | d | No eating the pieces.
    Frozen | plain | I A N | 4 | c900 | Move before it melts.
    The machine’s | plain | L D G | 5 | x | It has been thinking about this since 1974.`,
  planks: `
    Hill rentals | tip | A Y K | 1 | - | Tuned in a decade.
    Orange | tip | O Y K | 1 | p3 | So they can find you.
    Racing | pins | R W K | 2 | l3 | They only know one direction.
    Barrel staves | wood | Z E E | 2 | f | How it was done in 1912.
    Birch | wood | W S K | 2 | c250 | Smells like a sauna.
    Trout | dots | G H Y | 3 | d | Rainbow, by the spots.
    Hot sauce | flame | K R Y | 3 | d | Two of them. Shake well.
    Glacier | ice | I W T | 4 | c900 | Ten thousand years of wax.
    Starfall | galaxy | N Y P | 4 | l8 | Best on the last run.
    Gold medal | lit | U W W | 5 | l10 | Bascom Hill has never seen a time like it.`,
  tray: `
    Dining hall | plain | R C O | 1 | - | Borrowed. They know.
    Lunch lady blue | plain | B N N | 1 | p3 | Still has the menu on it.
    Cookie sheet | plain | S W W | 2 | f | Faster than it should be.
    Cafeteria check | check | W R R | 2 | c200 | Racing colors.
    Turf | pins | G M W | 2 | l3 | For the summer runs.
    Taco Tuesday | wave | Y R G | 3 | d | Hold on to the lettuce.
    Toboggan | wood | Z E E | 3 | d | Curls up at the front, if you squint.
    Bucky’s own | bucky | R W W | 3 | s9 | Do not return to dish room.
    Hovering | lit | T W W | 4 | c900 | A half inch off the snow.
    Silver platter | lit | S U U | 5 | l10 | Observatory Hill, served.`,
  oar: `
    Boathouse red | plain | R W W | 1 | - | Dipped the same way since the first boat.
    Navy | sash | N W W | 1 | p3 | A visiting crew left them.
    Hatchet white | tip | W R W | 2 | l3 | Bites clean.
    Lake chop | wave | A W W | 2 | c250 | Six-foot seas, painted small.
    Old spruce | wood | Z E E | 2 | f | Hung over the bar for fifty years.
    Bumblebee | hoops | Y K W | 2 | d | Rate forty and climbing.
    Heron | split | S B W | 3 | d | Goes in without a splash.
    Eight strong | three | R W Y | 3 | s9 | One for every seat.
    Aurora | wave | D L P | 4 | c900 | For the five a.m. row.
    Gold blades | lit | U R W | 5 | l10 | Nobody heard you go by.`,
  cap: `
    Pool rules | plain | B T K | 1 | - | No running.
    Team red | plain | R Y K | 1 | p3 | Everybody’s got one. That’s what makes it a team.
    Shark | tip | S K D | 2 | l3 | Other swimmers speed up.
    Lemon | plain | Y L M | 2 | c200 | Zest.
    Polka | dots | H W V | 2 | f | From 1961, on a hook at the Union pier.
    Watermelon | pins | G R K | 2 | d | Seedless.
    Goldfish | hoops | O W K | 3 | d | Forgets how tired it is.
    Octopus | wave | P H K | 3 | c450 | Eight kicks to everyone else’s two.
    Bioluminescent | lit | T L N | 4 | l8 | Follow the glow.
    Channel gold | lit | U W K | 5 | l10 | Dock to dock to dock to dock.`,
}
const read = (kind: string, s: string): Skin[] =>
  s
    .trim()
    .split("\n")
    .map((row) => {
      const [name, look, c, rare, how, line] = row
          .split("|")
          .map((v) => v.trim()),
        ink = c.split(" ").map((k) => inks[k]) as [number, number, number]
      return {
        id:
          kind +
          "." +
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        kind,
        name,
        look,
        ink,
        rare: +rare,
        how,
        line,
      }
    })
const rack: Record<string, Skin[]> = {}
for (const k of kinds) rack[k.id] = read(k.id, racks[k.id])
export const kindOf = (id: string) => kinds.find((k) => k.id === id)!
export const skinsOf = (kind: string) => rack[kind]
export const everySkin = () => kinds.flatMap((k) => rack[k.id])
const drawn = new Map<string, Bit[]>()
export const modelOf = (s: Skin): Bit[] => {
  let b = drawn.get(s.id)
  if (!b) drawn.set(s.id, (b = kindOf(s.kind).bits(s, painter(s))))
  return b
}
// The same, stood in the middle of a shelf at a size worth looking at. Anything
// that lies along the floor is stood on its end.
const stands = new Map<string, Bit[]>()
export const stood = (s: Skin): Bit[] => {
  const was = stands.get(s.id)
  if (was) return was
  const flat = ["cue", "planks", "tray"].includes(s.kind),
    b = modelOf(s).map((q): Bit => {
      if (!flat) return [...q] as Bit
      const c = [...q] as Bit
      // All stick and no picture at its real length.
      if (s.kind === "cue") {
        q = [...q] as Bit
        q[2] *= q[2] < -1.25 ? 1 : 0.3
        if (q[2] < -0.5) q[2] += 0.83
        q[5] *= c[2] < -1.25 ? 1 : 0.32
        c[0] *= 1.8
        c[3] *= 1.8
      }
      ;[c[1], c[2]] = [q[2] - q[5] / 2, -q[1] - q[4] / 2]
      ;[c[4], c[5]] = [q[5], q[4] * (s.kind === "cue" ? 1.8 : 1)]
      return c
    }),
    low = (i: 0 | 2) => min(...b.map((q) => q[i] - q[(i + 3) as 3 | 5] / 2)),
    high = (i: 0 | 2) => max(...b.map((q) => q[i] + q[(i + 3) as 3 | 5] / 2)),
    y0 = min(...b.map((q) => q[1])),
    tall = max(...b.map((q) => q[1] + q[4])) - y0,
    wide = max(high(0) - low(0), high(2) - low(2)),
    k = 1.5 / max(tall, wide),
    mx = (low(0) + high(0)) / 2,
    mz = (low(2) + high(2)) / 2
  for (const q of b) {
    q[0] = (q[0] - mx) * k
    q[1] = (q[1] - y0) * k
    q[2] = (q[2] - mz) * k
    q[3] *= k
    q[4] *= k
    q[5] *= k
  }
  stands.set(s.id, b)
  return b
}
// ------------------------------------------------------------ what they have
type Bag = {
  // What they have, and when it turned up.
  got: Record<string, number>
  // Which of each they are using.
  use: Record<string, string>
  // How many of each kind of game they have finished.
  n: Record<string, number>
}
const KEY = "madison-gear"
export const GEARED = "madison-geared"
let held_: Bag | null = null
const bag = (): Bag => {
  if (held_) return held_
  held_ = { got: {}, use: {}, n: {} }
  try {
    held_ = { ...held_, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }
  } catch {}
  return held_!
}
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(held_))
  } catch {}
  if (typeof window !== "undefined") {
    dispatchEvent(new Event(GEARED))
    dispatchEvent(new Event("madison-found"))
  }
}
export const has = (s: Skin) => s.how === "-" || !!bag().got[s.id]
export const since = (s: Skin) => bag().got[s.id]
export const using = (kind: string): Skin =>
  rack[kind].find((s) => s.id === bag().use[kind] && has(s)) ?? rack[kind][0]
export function use(s: Skin) {
  if (!has(s)) return
  bag().use[s.kind] = s.id
  keep()
}
export function take(s: Skin) {
  if (has(s)) return false
  bag().got[s.id] = Date.now()
  keep()
  return true
}
// What to put in somebody's hand. Balls come in the size the game wants.
export function held(kind: string, r?: number): Bit[] {
  const b = modelOf(using(kind))
  if (!r) return b
  const k = r / BALL
  return b.map((q) => {
    const c = [...q] as Bit
    for (let i = 0; i < 6; i++) (c as number[])[i] *= k
    return c
  })
}
// Whatever is worn for a game goes on over the clothes.
export function suited(game: string, limbs: Limb[], bare: Limb[]): Limb[] {
  const on = kinds.filter((k) => k.worn && k.games.includes(game))
  if (!on.length) return limbs
  const head = on.find((k) => k.worn === "head"),
    feet = on.find((k) => k.worn === "feet"),
    from = head ? bare : limbs
  return from.map((l, i) =>
    i === 1 && head
      ? { ...l, bits: [...l.bits, ...modelOf(using(head.id))] }
      : i > 3 && i < 6 && feet
        ? {
            ...l,
            bits: [
              ...l.bits,
              ...modelOf(using(feet.id)).map((b): Bit => {
                const q = [...b] as Bit
                q[0] += l.at[0]
                return q
              }),
            ],
          }
        : l,
  )
}
// --------------------------------------------------------------- winning them
const games = (k: Kind) => k.games.map((g) => "out-" + g)
const good = (id: string) => ({
  level: markOf(id).n ? reached(id) : 0,
  stars: starsOf(id),
})
// How far along one is: what they have done, and what it takes.
export function way(s: Skin): { now: number; of: number; text: string } {
  const k = kindOf(s.kind),
    n = +s.how.slice(1) || 0,
    all = [...k.games, ...games(k)].map(good),
    foe = k.foes ? everybody[k.foes] : []
  switch (s.how[0]) {
    case "l":
      return {
        now: max(...all.map((v) => v.level)),
        of: n,
        text: `Reach level ${n}`,
      }
    case "s":
      return {
        now: all.reduce((a, v) => a + v.stars, 0),
        of: n,
        text: `Earn ${n} stars`,
      }
    case "p":
      return {
        now: k.games.reduce((a, g) => a + (bag().n[g] ?? 0), 0),
        of: n,
        text: `Finish ${n} games`,
      }
    case "c":
      return { now: 0, of: 1, text: `Buy it for ${n} curds` }
    case "b":
    case "x": {
      const who = foe[s.how === "x" ? foe.length - 1 : n - 1]
      return {
        now: who && beaten()[who.id] ? 1 : 0,
        of: 1,
        text: who ? `Win it off ${lower(who.name)}` : "Beat everybody",
      }
    }
    case "f":
      return { now: 0, of: 1, text: "Lying about somewhere in the city" }
    case "d":
      return { now: 0, of: 1, text: "Turns up after a good game" }
    default:
      return { now: 1, of: 1, text: "Yours from the start" }
  }
}
const lower = (s: string) =>
  s.replace(/^(A|An|The|Somebody|Nobody)\b/, (v) => v.toLowerCase())
export const priceOf = (s: Skin) =>
  s.how[0] === "c" ? +s.how.slice(1) || 0 : 0
// After a game: whatever has been earned by now, and now and then something that
// was just lying in the grass afterward.
export function earnGear(game: string, stars: number): Skin[] {
  const b = bag(),
    mine = kinds.filter((k) => k.games.includes(game)),
    out: Skin[] = []
  b.n[game] = (b.n[game] ?? 0) + 1
  for (const k of mine)
    for (const s of rack[k.id]) {
      if (has(s) || !"lspbx".includes(s.how[0])) continue
      const w = way(s)
      if (w.now >= w.of) out.push(s)
    }
  const left = mine.flatMap((k) =>
    rack[k.id].filter((s) => s.how === "d" && !has(s)),
  )
  if (left.length && Math.random() < 0.12 + stars * 0.1) {
    const heavy = left.map((s) => 1 / s.rare ** 1.6),
      total = heavy.reduce((a, v) => a + v, 0)
    let at = Math.random() * total
    const i = heavy.findIndex((v) => (at -= v) < 0)
    out.push(left[max(0, i)])
  }
  for (const s of out) b.got[s.id] = Date.now()
  keep()
  return out
}
