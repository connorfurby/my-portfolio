import type { Bit } from "./engine"

// The bigger things on the bottom of Lake Mendota, and where. All of them are
// made up except the ideas: there was ice cutting, there were steamers, and a
// good deal has been driven, dropped and carried out there.
const { sin, cos, abs, PI } = Math
export type Site = {
  id: string
  name: string
  said: string
  at: [number, number]
  // How far across it is, for knowing when somebody has got there.
  wide: number
  bits: Bit[]
}
const WOOD = 0x6a4632,
  DARK = 0x4a3426,
  STEEL = 0x5a5468,
  ROCK = 0x5a6278
const steamer = () => {
  const bits: Bit[] = []
  for (let i = -8; i <= 8; i++) {
    const w = 3.6 * (1 - (abs(i) / 9.8) ** 2.4),
      z = i * 1.7
    if (i === 1 || i === 2) {
      bits.push([-w, 0, z, 0.3, 1, 1.66, WOOD])
      continue
    }
    bits.push(
      [-w, 0, z, 0.34, 3.4, 1.72, i % 2 ? WOOD : 0x7a5238],
      [w, 0, z, 0.34, 3.9, 1.72, i % 2 ? WOOD : 0x7a5238],
      [0, -0.2, z, w * 2, 0.4, 1.72, 0x5a3a2a],
    )
    if (i % 3 === 0) bits.push([0, 3.2, z, w * 2, 0.24, 0.4, 0x8a6246])
  }
  bits.push(
    [0.4, 3.4, -4, 4.4, 2.2, 5, 0xb8b0a4],
    [0.4, 5.6, -4, 4.9, 0.2, 5.5, WOOD],
    [0.2, 3.4, 1.8, 1.3, 5.4, 1.3, 0x3a3448],
    [0.2, 8.6, 1.8, 1.5, 0.5, 1.5, 0xc5203a, 0.2],
    [-3.8, 1.2, 9, 0.4, 3, 3, ROCK],
    [0, 3.2, -13, 0.2, 3.8, 0.2, 0x8a6246],
    [0, 0.2, 3, 1.8, 1.2, 3, 0x3f4a5e],
  )
  for (const q of [-1.5, 0, 1.5])
    bits.push([2.62, 4.1, -4 + q, 0.05, 0.9, 0.8, 0xffe88a, 0.7])
  return bits
}
const pilings = () => {
  const bits: Bit[] = []
  for (let i = 0; i < 9; i++)
    for (const q of [-1, 1]) {
      const h = 2 + ((i * 37 + (q > 0 ? 11 : 0)) % 17) / 4
      bits.push(
        [q * 2.2, -0.5, i * 2.6 - 10, 0.5, h, 0.5, DARK, 0, i * 0.3],
        [q * 2.2, h - 0.6, i * 2.6 - 10, 0.56, 0.2, 0.56, 0x3f8a4a, 0.1],
      )
    }
  for (let i = 0; i < 4; i++)
    bits.push([
      0,
      1.6 + (i % 2) * 0.4,
      i * 5.2 - 8,
      4.6,
      0.22,
      0.5,
      WOOD,
      0,
      0.1,
    ])
  return bits
}
const wagon: Bit[] = [
  [0, 0.7, 0, 2.2, 0.24, 4, WOOD],
  ...[-1, 1].flatMap((q): Bit[] => [
    [q * 1.1, 0.9, 0, 0.14, 0.7, 4, 0x7a5238],
    ...[-1.3, 1.3].flatMap((z): Bit[] => [
      [q * 1.3, 0, z, 0.16, 1.4, 0.3, DARK],
      [q * 1.3, 0.55, z, 0.16, 0.3, 1.4, DARK],
      [q * 1.3, 0.5, z, 0.24, 0.36, 0.36, STEEL],
    ]),
  ]),
  [0, 0.7, 2.9, 0.18, 0.18, 2.4, WOOD],
  // The saws and tongs, and one block that by rights should have melted.
  [2.6, 0, -1, 0.1, 0.3, 2.6, STEEL, 0.1, 0.4],
  [-2.4, 0, 1.6, 0.5, 0.1, 1, STEEL, 0, 1],
  [0.3, 0.94, -0.6, 1.1, 0.8, 1.2, 0xc8ecff, 0.7, 0.2],
]
const sedan: Bit[] = [
  [0, 0.3, 0, 1.9, 0.7, 4.6, 0x4a6a8a],
  [0, 1, -0.2, 1.7, 0.6, 2.2, 0x26304a],
  [0, 1.6, -0.2, 1.74, 0.1, 2.1, 0x5a7a9a],
  ...[-1, 1].flatMap((q): Bit[] =>
    [-1.4, 1.5].map((z): Bit => [q * 0.9, 0, z, 0.3, 0.66, 0.7, 0x1f1a2a]),
  ),
  [0.6, 0.6, 2.32, 0.36, 0.24, 0.06, 0xfff0b0, 1],
  [-0.6, 0.6, 2.32, 0.36, 0.24, 0.06, 0x3a3448],
  [0, 0.4, 2.34, 0.8, 0.2, 0.06, 0xcfd2e4],
  // An ice shanty, a little further on.
  [4.4, 0, -1.4, 2, 2.2, 2, 0xc5403a, 0, 0.3],
  [4.4, 2.2, -1.4, 2.3, 0.2, 2.3, 0x7a4a2c, 0, 0.3],
  [4.1, 0.2, -0.38, 0.8, 1.6, 0.08, 0x2a2440, 0, 0.3],
]
const shells = (): Bit[] =>
  [0, 1, 2].flatMap((n): Bit[] =>
    Array.from({ length: 13 }, (_, i): Bit => {
      const z = (i - 6) * 1.3,
        w = 0.62 * (1 - (abs(i - 6) / 6.8) ** 2),
        a = n * 0.5 - 0.4
      return [
        n * 2.4 - 2.4 + sin(a) * z,
        0.2 + n * 0.5,
        cos(a) * z,
        w,
        0.4,
        1.34,
        n % 2 ? 0xfff6ec : 0xc5203a,
        0.1,
        a,
      ]
    }),
  )
const spring = (): Bit[] => [
  ...Array.from({ length: 16 }, (_, i): Bit => {
    const a = (i / 16) * PI * 2
    return [
      sin(a) * (4 + (i % 3) * 0.6),
      -0.4,
      cos(a) * (4 + (i % 2) * 0.8),
      1.8,
      0.9 + (i % 4) * 0.35,
      1.4,
      i % 2 ? ROCK : 0x6a7288,
      0,
      a,
    ]
  }),
  [0, -0.1, 0, 6, 0.2, 6, 0xf0e4c0, 0.35],
  [0, 0, 0, 2.6, 0.2, 2.6, 0xfff6e0, 0.6],
]
const torch: Bit[] = [
  // An arm, and what it was holding.
  [0, -1, 0, 5, 1.6, 5, 0x7aa898],
  [0, 0.6, 0, 2.2, 5, 2.2, 0x8fb8a8, 0.1],
  [0, 5.6, 0, 2.6, 0.8, 2.6, 0x8fb8a8, 0.1],
  [0, 6.4, 0, 1.3, 1.6, 1.3, 0x7aa898, 0.1],
  [0, 8, 0, 2.8, 0.4, 2.8, 0x8fb8a8, 0.2],
  [0, 8.4, 0, 1.7, 1.4, 1.7, 0xffd04a, 0.9],
  [0.2, 9.8, 0, 1, 1, 1, 0xff9a3a, 1],
  // And a good part of the crown.
  ...Array.from({ length: 5 }, (_, i): Bit => [
    7 + sin(i - 2) * 1.6,
    0,
    4 + cos(i - 2) * 1.6,
    0.4,
    2.8,
    0.4,
    0x8fb8a8,
    0.1,
    i - 2,
    0,
  ]),
]
const party = (): Bit[] => {
  const bits: Bit[] = [
    [0, 0, 0, 0.3, 1, 0.3, 0xfff6ec],
    [0, 1, 0, 1.8, 0.12, 1.8, 0xfff6ec, 0.2],
    [0.3, 1.12, 0.2, 0.3, 0.5, 0.3, 0xffd890, 0.6],
    [-0.4, 1.12, -0.1, 0.16, 0.3, 0.16, 0xd8f0f4, 0.5],
  ]
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2,
      x = sin(a) * 2.2,
      z = cos(a) * 2.2,
      ink = [0xffb03a, 0x5aa84f, 0xff6a2a][i % 3]
    bits.push(
      [x, 0.5, z, 0.8, 0.1, 0.8, ink, 0.4, a],
      [x + sin(a) * 0.4, 0.6, z + cos(a) * 0.4, 0.8, 0.9, 0.1, ink, 0.4, a],
      [x, 0, z, 0.1, 0.5, 0.1, ink],
    )
  }
  // Whoever set it up left their hat.
  bits.push([2, 0.6, 0.6, 0.5, 0.2, 0.5, 0xc5203a, 0.3])
  return bits
}
const posts: Bit[] = [
  [0, 0, 0, 0.4, 3, 0.4, 0xffd04a, 0.4, 0, 0],
  [0, 3, 0, 5.6, 0.34, 0.34, 0xffd04a, 0.4],
  [-2.7, 3, 0, 0.3, 6, 0.3, 0xffd04a, 0.4],
  [2.7, 3, 0, 0.3, 4.2, 0.3, 0xffd04a, 0.4],
  [3.6, 0, 1.6, 0.3, 0.3, 2, 0xffd04a, 0.4, 0.5],
  [-1.4, 0, 1.8, 0.24, 0.26, 0.4, 0x8a4a2c, 0.2],
]
const arch = (): Bit[] => {
  const bits: Bit[] = []
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * PI,
      s = 2.6 - sin(a) * 0.6
    bits.push([
      cos(a) * 6.4,
      sin(a) * 6.2 - 0.8,
      sin(i * 1.7) * 0.5,
      s,
      s,
      s * 1.2,
      i % 2 ? ROCK : 0x6a7288,
      0,
      i * 0.6,
    ])
  }
  for (let i = 0; i < 9; i++)
    bits.push([
      sin(i * 2.4) * 11,
      -0.5,
      cos(i * 2.4) * 8,
      2 + (i % 3),
      1.4 + (i % 4) * 0.6,
      2.2,
      i % 2 ? 0x6a7288 : ROCK,
      0,
      i,
    ])
  return bits
}
const canoe = (): Bit[] =>
  Array.from({ length: 13 }, (_, i): Bit[] => {
    const w = 0.7 * (1 - (abs(i - 6) / 7.2) ** 2),
      z = (i - 6) * 0.8
    return [
      [-w, 0, z, 0.16, 0.5, 0.82, DARK],
      [w, 0, z, 0.16, 0.5, 0.82, DARK],
      [0, -0.1, z, w * 2, 0.2, 0.82, 0x3a2a20],
    ]
  }).flat()
const bus = (): Bit[] => [
  [0, 0.5, 0, 2.6, 2.7, 11, 0x3a5a9a],
  [0, 1.7, 0, 2.66, 1, 10.4, 0x16202e],
  [0, 3.2, 0, 2.5, 0.16, 10.8, 0xd8dce8],
  [0, 1.9, 5.52, 2.2, 1.2, 0.08, 0x9ad0e8, 0.3],
  [0, 3, 5.54, 1.5, 0.34, 0.08, 0xffb03a, 1],
  ...[-1, 1].flatMap((q): Bit[] =>
    [-3.4, 3.4].map((z): Bit => [q * 1.2, 0, z, 0.4, 1, 1, 0x1f1a2a]),
  ),
  ...Array.from({ length: 6 }, (_, i): Bit => [
    i % 2 ? 1.34 : -1.34,
    0.6,
    i * 1.7 - 4.4,
    0.1,
    1.6 + (i % 3) * 0.7,
    0.2,
    0x3f8a4a,
    0.1,
  ]),
]
export const sites: Site[] = [
  {
    id: "pilings",
    name: "The old boathouse piers",
    said: "Whatever stood on these has been gone longer than the Union has been here.",
    at: [-1395, -352],
    wide: 13,
    bits: pilings(),
  },
  {
    id: "party",
    name: "Table for five",
    said: "Somebody carried a whole Terrace table down here and set it. The pitcher’s still full. Of lake.",
    at: [-1262, -372],
    wide: 6,
    bits: party(),
  },
  {
    id: "posts",
    name: "Goalposts",
    said: "Nobody’s admitting to anything.",
    at: [-1070, -430],
    wide: 7,
    bits: posts,
  },
  {
    id: "steamer",
    name: "An excursion steamer",
    said: "Boats like this ran picnickers round the lake every summer. This one stopped here.",
    at: [-1180, -640],
    wide: 15,
    bits: steamer(),
  },
  {
    id: "wagon",
    name: "An ice wagon",
    said: "They cut the lake into blocks every winter and hauled it away. Not this load.",
    at: [-1690, -560],
    wide: 7,
    bits: wagon,
  },
  {
    id: "sedan",
    name: "A car, and a shanty",
    said: "The ice was fine yesterday. That’s what everybody says.",
    at: [-2090, -640],
    wide: 8,
    bits: sedan,
  },
  {
    id: "shells",
    name: "Three crew shells",
    said: "A bad storm and a long time ago. Someone kept the oars.",
    at: [-2330, -540],
    wide: 9,
    bits: shells(),
  },
  {
    id: "spring",
    name: "A spring",
    said: "Cold, clear water, coming straight up out of the sand. The lake starts here.",
    at: [-2700, -560],
    wide: 8,
    bits: spring(),
  },
  {
    id: "canoe",
    name: "A dugout canoe",
    said: "People paddled this lake thousands of years ago, and some of the canoes are still here. This one stays put.",
    at: [-2480, -760],
    wide: 7,
    bits: canoe(),
  },
  {
    id: "arch",
    name: "The arch",
    said: "The glacier left this. It wasn’t trying to make anything.",
    at: [-1880, -900],
    wide: 13,
    bits: arch(),
  },
  {
    id: "torch",
    name: "A very large torch",
    said: "There was a statue out on the ice once. She only came up as far as the nose.",
    at: [-1440, -860],
    wide: 11,
    bits: torch,
  },
  {
    id: "bus",
    name: "The other 80",
    said: "It’s on time. It’s just early for next century.",
    at: [-900, -720],
    wide: 9,
    bits: bus(),
  },
]
export const siteOf = (id: string) => sites.find((s) => s.id === id)!
// ------------------------------------------------------------ not through them
// What is big enough to bump into, as plain boxes: lows, then highs.
export type Solid = [number, number, number, number, number, number]
export const solids = (
  bits: readonly Bit[],
  x: number,
  y: number,
  z: number,
  turn = 0,
): Solid[] =>
  bits
    .filter((b) => b[3] * b[4] * b[5] > 0.5)
    .map((b): Solid => {
      const a = (b[8] ?? 0) + turn,
        // Whatever it is turned to, the box that goes round it.
        w = (abs(cos(a)) * b[3] + abs(sin(a)) * b[5]) / 2,
        d = (abs(cos(a)) * b[5] + abs(sin(a)) * b[3]) / 2,
        u = x + b[0] * cos(turn) + b[2] * sin(turn),
        v = z + b[2] * cos(turn) - b[0] * sin(turn)
      return [u - w, y + b[1], v - d, u + w, y + b[1] + b[4], v + d]
    })
// Moves a point out of anything it is in, the short way. Says whether it had to.
export function shove(p: [number, number, number], all: Solid[], r: number) {
  let hit = false
  for (const s of all) {
    const out = [
      p[0] - (s[0] - r),
      p[1] - (s[1] - r),
      p[2] - (s[2] - r),
      s[3] + r - p[0],
      s[4] + r - p[1],
      s[5] + r - p[2],
    ]
    if (out.some((v) => v <= 0)) continue
    hit = true
    let k = 0
    // Never down, or somebody ends up under the lake bed.
    out.forEach((v, i) => {
      if (i !== 1 && v < out[k]) k = i
    })
    if (k < 3) p[k] = s[k] - r
    else p[k - 3] = s[k] + r
  }
  return hit
}
// How far back a camera can go from somebody before something is in the way.
export function sightline(
  a: [number, number, number],
  b: [number, number, number],
  all: Solid[],
  r = 0.35,
) {
  if (!all.length) return 1
  for (let i = 1; i <= 12; i++) {
    const t = i / 12,
      x = a[0] + (b[0] - a[0]) * t,
      y = a[1] + (b[1] - a[1]) * t,
      z = a[2] + (b[2] - a[2]) * t
    if (
      all.some(
        (s) =>
          x > s[0] - r &&
          y > s[1] - r &&
          z > s[2] - r &&
          x < s[3] + r &&
          y < s[4] + r &&
          z < s[5] + r,
      )
    )
      return Math.max(0.22, (i - 1) / 12)
  }
  return 1
}
