import type { Bit } from "./engine"
import { bucky, fan, person, type Clothes } from "./figures"
import type { Limb } from "./engine"

// Things to pick up and ride on while walking around, and what they earn.
type P2 = [number, number]
// The sunburst chairs that wandered off from the Terrace.
export const strays: [P2, string][] = [
  [[-128, -30], "By the Capitol steps"],
  [[-604, -22], "On State Street"],
  [[-1186, -84], "In Library Mall"],
  [[-744, -150], "Behind the houses on Langdon"],
  [[-1296, -262], "At the water"],
  [[-1470, -118], "Up Bascom Hill"],
  [[-1700, -190], "Off Observatory Drive"],
  [[-1572, 118], "Near Chemistry"],
  [[-1846, 262], "Around Union South"],
  [[-2322, 600], "In the end zone"],
  [[-2330, -262], "In the garden"],
  [[-2720, -404], "On the Lakeshore Path"],
]
export const chair = (tone: number): Bit[] => [
  [0, 0.86, 0, 0.95, 0.1, 0.9, tone, 0.45],
  [-0.4, 0, -0.36, 0.08, 0.9, 0.08, tone, 0.3],
  [0.4, 0, -0.36, 0.08, 0.9, 0.08, tone, 0.3],
  [-0.4, 0, 0.36, 0.08, 0.9, 0.08, tone, 0.3],
  [0.4, 0, 0.36, 0.08, 0.9, 0.08, tone, 0.3],
  // Rays fanning out of the seat.
  ...[-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42].flatMap((x, i): Bit[] => {
    const tall = 1.18 - Math.abs(i - 3) * 0.12
    return [
      [x * 0.55, 0.96, -0.42, 0.1, tall * 0.5, 0.07, tone, 0.45],
      [x, 0.96 + tall * 0.45, -0.46, 0.1, tall * 0.55, 0.07, tone, 0.45],
    ]
  }),
  [0, 1.98, -0.46, 0.5, 0.1, 0.09, tone, 0.45],
  [-0.4, 1.8, -0.46, 0.34, 0.1, 0.09, tone, 0.45],
  [0.4, 1.8, -0.46, 0.34, 0.1, 0.09, tone, 0.45],
]
export const tones = [0xffc53a, 0xff7a3c, 0x54b86a]
// Outfits, and how many chairs each one takes.
export type Outfit = { name: string; need: number; limbs: () => Limb[] }
const wear = (c: Partial<Clothes>) => () => person({ ...fan, ...c })
export const outfits: Outfit[] = [
  { name: "Game day", need: 0, limbs: () => person(fan) },
  {
    name: "Terrace summer",
    need: 3,
    limbs: wear({
      coat: 0xffc53a,
      trim: 0xff7a3c,
      hat: 0x54b86a,
      bobble: undefined,
      scarf: undefined,
      pants: 0x7addd6,
      badge: false,
    }),
  },
  {
    name: "Finals week",
    need: 6,
    limbs: wear({
      coat: 0x6a6480,
      trim: 0x4a4460,
      hat: undefined,
      scarf: undefined,
      pants: 0x8a84a0,
      pack: 0x3a4a8a,
      badge: false,
    }),
  },
  {
    name: "Polar plunge",
    need: 9,
    limbs: wear({
      coat: 0x7addd6,
      trim: 0xffffff,
      hat: 0xffffff,
      bobble: 0x4a90e2,
      scarf: 0x2f62a8,
      pants: 0x2c4a8c,
      badge: false,
    }),
  },
  {
    name: "Golden Bucky",
    need: 12,
    limbs: () =>
      bucky.map((l) => ({
        at: l.at,
        bits: l.bits.map((b): Bit => {
          const c = [...b] as unknown as Bit
          c[6] = c[6] === 0x1a1433 ? 0x7a4a10 : 0xffc53a
          c[7] = 0.35
          return c
        }),
      })),
  },
]
const iron = 0xc5203a,
  dark = 0x1a1433
export const bicycle: Bit[] = [
  // Two wheels, squared off, a step-through frame and a basket.
  ...[-0.85, 0.85].flatMap((z): Bit[] => [
    [0, 0, z, 0.12, 0.16, 0.5, dark],
    [0, 0.84, z, 0.12, 0.16, 0.5, dark],
    [0, 0.25, z - 0.42, 0.12, 0.5, 0.16, dark],
    [0, 0.25, z + 0.42, 0.12, 0.5, 0.16, dark],
    [0, 0.44, z, 0.16, 0.12, 0.12, 0xcfc8de],
    [0, 0.12, z, 0.04, 0.76, 0.05, 0x9a92b0],
    [0, 0.48, z, 0.04, 0.05, 0.76, 0x9a92b0],
  ]),
  [0, 0.5, 0.36, 0.14, 0.16, 1, iron, 0.15],
  [0, 0.5, -0.2, 0.14, 0.9, 0.16, iron, 0.15],
  [0, 0.42, -0.5, 0.12, 0.12, 0.7, iron, 0.15],
  [0, 1.38, -0.24, 0.36, 0.14, 0.5, dark],
  [0, 0.5, 0.8, 0.14, 1.2, 0.14, iron, 0.15],
  [0, 1.66, 0.74, 1, 0.1, 0.12, dark],
  [0, 1.1, 1.14, 0.62, 0.42, 0.5, 0xe8dccb],
  [0, 1.2, 1.42, 0.16, 0.16, 0.06, 0xfff2c0, 1],
  [0, 0.86, -1.2, 0.3, 0.1, 0.4, iron, 0.15],
  [0, 0.8, -1.42, 0.12, 0.12, 0.06, 0xff4a5c, 1],
]
export const rack: Bit[] = [
  [0, 0, 0, 5.4, 0.16, 0.7, 0x8a84a0],
  ...[-1.9, -0.65, 0.65].flatMap((x): Bit[] => [
    [x, 0.16, 0.2, 0.2, 0.9, 0.3, 0xe8e2f0],
    ...bicycle.map((b): Bit => {
      const c = [...b] as unknown as Bit
      c[0] += x
      c[2] -= 1.1
      return c
    }),
  ]),
  // The post, with a light on it.
  [2.2, 0, 0, 0.7, 2.6, 0.5, 0x2c4a8c],
  [2.2, 1.5, 0.28, 0.5, 0.7, 0.06, 0x7addd6, 0.9],
  [2.2, 2.6, 0, 0.9, 0.7, 0.6, iron, 0.4],
  [2.2, 2.8, 0.32, 0.5, 0.12, 0.04, 0xffffff, 1],
]
// Marks that hang over a door and over something to do.
export const doorMark: Bit[] = [
  [0, 0.5, 0, 0.9, 1.2, 0.16, 0xffcf8a, 0.9],
  [0, 0.62, 0.05, 0.62, 0.96, 0.16, 0x7a4a18, 0.4],
  [0.2, 1, 0.1, 0.12, 0.14, 0.14, 0xfff2c0, 1],
  [0, 0, 0, 0.36, 0.2, 0.16, 0xffcf8a, 0.9],
  [0, -0.18, 0, 0.16, 0.2, 0.16, 0xffcf8a, 0.9],
]
export const playMark: Bit[] = [
  [-0.4, 0.2, 0, 0.26, 1.2, 0.18, 0x7addd6, 0.9],
  [-0.14, 0.34, 0, 0.26, 0.92, 0.18, 0x7addd6, 0.9],
  [0.12, 0.5, 0, 0.26, 0.6, 0.18, 0x7addd6, 0.9],
  [0.38, 0.66, 0, 0.26, 0.28, 0.18, 0x7addd6, 0.9],
]
// ---------------------------------------------------------- what's been found
const KEPT = "madison-found"
export const recall = (): Set<string> => {
  try {
    const v = JSON.parse(localStorage.getItem(KEPT) ?? "[]")
    return new Set(Array.isArray(v) ? v.map(String) : [])
  } catch {
    return new Set()
  }
}
export const keep = (s: Set<string>) => {
  try {
    localStorage.setItem(KEPT, JSON.stringify(Array.from(s)))
  } catch {}
}
