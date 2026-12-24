import type { Bit, Limb } from "./engine"

// Who is coming, and what for. They want the landmark, and they are made of the
// same pixels as everything else.
export type Foe =
  | "blip"
  | "skitter"
  | "lobber"
  | "fuse"
  | "boxer"
  | "saucer"
  | "chief"
  | "mother"
export type FoeSpec = {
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
}
const ink = 0x1a1433,
  white = 0xffffff,
  shade = (n: number, k: number) => {
    const f = (s: number) => Math.min(255, Math.round(((n >> s) & 255) * k))
    return (f(16) << 16) | (f(8) << 8) | f(0)
  }
// Body, head, two arms, two legs, all swinging from where they join.
const walker = (
  c: number,
  eye: number,
  o: { fat?: number; horn?: boolean } = {},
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
export const foes: Record<Foe, FoeSpec> = {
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
  },
  chief: {
    name: "The Chief",
    hp: 2100,
    speed: 1.9,
    hurt: 48,
    wide: 2.7,
    tall: 8.2,
    size: 3,
    scrap: 220,
    from: 99,
    odds: 0,
    ink: 0xffd04a,
    limbs: walker(0xc5203a, 0xffe07a, { fat: 1.15, horn: true }),
  },
  mother: {
    name: "Mother Saucer",
    hp: 2700,
    speed: 3.4,
    hurt: 20,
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
  },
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
]
