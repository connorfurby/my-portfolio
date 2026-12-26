import type { Bit } from "./engine"
import { buy, owns } from "./purse"

// The hangar for dogfight.ts: planes, and everything that can be bolted to one. A new
// plane, gun or gadget is one entry here; Flightline.tsx shows it, and what's fitted is
// drawn on the plane. Prices are in curds.
export type Slot = "plane" | "gun" | "heavy" | "trick" | "paint"
type Item = { id: string; name: string; line: string; price: number }
export type Plane = Item & {
  // Meters a second, turns, and how much it can take.
  speed: number
  turn: number
  armor: number
  // How hard its guns are pushed, and how many of the heavy thing it carries.
  punch: number
  load: number
  tone: number
  trim: number
  shape: Shape
}
type Shape = {
  len: number
  fat: number
  // Height, how far back, span, chord, sweep and how much the tips rise.
  wings: [
    y: number,
    z: number,
    span: number,
    chord: number,
    sweep: number,
    rise: number,
  ][]
  tail: "one" | "twin" | "vee" | "none"
  power: "prop" | "jet" | "push" | "two" | "rocket" | "fold" | "none"
  seat: number
  odd?: "couch" | "paper" | "goose"
}
export const planes: Plane[] = [
  {
    id: "sparrow",
    name: "Sparrow",
    line: "Two wings, one engine, no complaints.",
    price: 0,
    speed: 47,
    turn: 1.5,
    armor: 90,
    punch: 1,
    load: 1,
    tone: 0xc5203a,
    trim: 0xfff6ec,
    shape: {
      len: 6,
      fat: 1,
      wings: [
        [-0.3, 0.4, 8, 1.5, 0, 0],
        [1.5, 0.8, 8.6, 1.5, 0, 0],
      ],
      tail: "one",
      power: "prop",
      seat: -0.4,
    },
  },
  {
    id: "triplet",
    name: "Triplet",
    line: "Three wings. Turns on a nickel and gives you change.",
    price: 900,
    speed: 43,
    turn: 2,
    armor: 80,
    punch: 1,
    load: 1,
    tone: 0xd8303a,
    trim: 0x2a2440,
    shape: {
      len: 5.4,
      fat: 0.95,
      wings: [
        [-0.4, 0.6, 6.6, 1.1, 0, 0],
        [0.7, 0.8, 7, 1.1, 0, 0],
        [1.8, 1, 7.4, 1.1, 0, 0],
      ],
      tail: "one",
      power: "prop",
      seat: -0.5,
    },
  },
  {
    id: "bite",
    name: "Mosquito Bite",
    line: "Tiny, quick and extremely annoying.",
    price: 1400,
    speed: 57,
    turn: 1.8,
    armor: 60,
    punch: 0.9,
    load: 0.8,
    tone: 0x4ac0b0,
    trim: 0xffd04a,
    shape: {
      len: 5,
      fat: 0.8,
      wings: [[0.1, 0.2, 7, 1.2, 0.2, 0.3]],
      tail: "vee",
      power: "prop",
      seat: 0,
    },
  },
  {
    id: "dairy",
    name: "Dairy Air",
    line: "Slow, wide and nearly impossible to upset.",
    price: 1700,
    speed: 41,
    turn: 1.15,
    armor: 170,
    punch: 1.1,
    load: 2,
    tone: 0xfff6ec,
    trim: 0x2a2440,
    shape: {
      len: 8.4,
      fat: 1.7,
      wings: [[1.1, 0.5, 13, 2.2, 0, 0]],
      tail: "twin",
      power: "two",
      seat: 1.8,
    },
  },
  {
    id: "hawk",
    name: "Cheddar Hawk",
    line: "Bent wings and a very loud nose.",
    price: 2400,
    speed: 58,
    turn: 1.55,
    armor: 110,
    punch: 1.2,
    load: 1.2,
    tone: 0xf0963a,
    trim: 0x2a2440,
    shape: {
      len: 7.4,
      fat: 1.15,
      wings: [[-0.4, 0.6, 9.6, 1.9, 0.1, 0.9]],
      tail: "one",
      power: "prop",
      seat: -0.2,
    },
  },
  {
    id: "lakes",
    name: "Twin Lakes",
    line: "One engine for Mendota and one for Monona.",
    price: 3000,
    speed: 60,
    turn: 1.4,
    armor: 125,
    punch: 1.35,
    load: 1.4,
    tone: 0x4a80e0,
    trim: 0xfff6ec,
    shape: {
      len: 6,
      fat: 1.05,
      wings: [[0, 0.3, 11, 1.7, 0, 0.2]],
      tail: "twin",
      power: "two",
      seat: 0.7,
    },
  },
  {
    id: "couch",
    name: "The Flying Couch",
    line: "Move-out day got out of hand.",
    price: 3300,
    speed: 50,
    turn: 1.7,
    armor: 140,
    punch: 1.1,
    load: 1.3,
    tone: 0x7a4a8a,
    trim: 0xffd04a,
    shape: {
      len: 4,
      fat: 1.4,
      wings: [[0.5, 0, 8, 1.4, 0, 0.2]],
      tail: "twin",
      power: "push",
      seat: -0.1,
      odd: "couch",
    },
  },
  {
    id: "badger",
    name: "Badger Mark II",
    line: "A proper jet, with a stripe down its nose.",
    price: 4200,
    speed: 68,
    turn: 1.5,
    armor: 115,
    punch: 1.3,
    load: 1.5,
    tone: 0x3a3448,
    trim: 0xfff6ec,
    shape: {
      len: 8.6,
      fat: 1.1,
      wings: [[0, -0.3, 7.6, 2.4, 0.7, 0]],
      tail: "one",
      power: "jet",
      seat: 1.4,
    },
  },
  {
    id: "paper",
    name: "Paper Airplane",
    line: "College-ruled. Folds around corners.",
    price: 4600,
    speed: 63,
    turn: 2.1,
    armor: 55,
    punch: 1,
    load: 1,
    tone: 0xf8f8ff,
    trim: 0x7ab8ff,
    shape: {
      len: 7,
      fat: 0.5,
      wings: [],
      tail: "none",
      power: "fold",
      seat: 0,
      odd: "paper",
    },
  },
  {
    id: "delta",
    name: "Delta Curd",
    line: "It’s a triangle of cheese at four hundred miles an hour.",
    price: 5600,
    speed: 74,
    turn: 1.45,
    armor: 120,
    punch: 1.4,
    load: 1.6,
    tone: 0xffc83a,
    trim: 0xe08a20,
    shape: {
      len: 8,
      fat: 1,
      wings: [[0, -1, 8.4, 4.2, 0.85, 0]],
      tail: "one",
      power: "jet",
      seat: 1.6,
    },
  },
  {
    id: "loon",
    name: "Night Loon",
    line: "All wing. You hear it after it’s gone.",
    price: 7000,
    speed: 70,
    turn: 1.75,
    armor: 105,
    punch: 1.35,
    load: 1.8,
    tone: 0x26223a,
    trim: 0x7addd6,
    shape: {
      len: 4.4,
      fat: 1,
      wings: [[0, -0.6, 13, 2.4, 0.55, 0.2]],
      tail: "none",
      power: "jet",
      seat: 0.6,
    },
  },
  {
    id: "goose",
    name: "The Goose",
    line: "Not a plane. Nobody’s been brave enough to say so.",
    price: 8500,
    speed: 66,
    turn: 2,
    armor: 150,
    punch: 1.5,
    load: 1.6,
    tone: 0xb89a7a,
    trim: 0x2a2030,
    shape: {
      len: 5.6,
      fat: 1.5,
      wings: [[0.5, 0, 10, 1.8, 0.25, 0.7]],
      tail: "none",
      power: "none",
      seat: -0.6,
      odd: "goose",
    },
  },
]
export type Gun = Item & {
  // Shots a second, what one does, how fast it goes and how wide it strays.
  rate: number
  hurt: number
  fast: number
  stray: number
  // How many leave at once.
  at: number
  ink: number
  size: number
  // Follows whoever's in the ring, a little.
  bend?: number
  sound: "zap" | "zapper" | "pop" | "thump" | "tick"
}
export const guns: Gun[] = [
  {
    id: "peas",
    name: "Pea shooters",
    line: "Two of them. Peas.",
    price: 0,
    rate: 9,
    hurt: 5,
    fast: 320,
    stray: 0.012,
    at: 2,
    ink: 0x9ae06a,
    size: 0.34,
    sound: "tick",
  },
  {
    id: "popcorn",
    name: "Popcorn guns",
    line: "A great deal of popcorn, not very accurately.",
    price: 500,
    rate: 17,
    hurt: 3.6,
    fast: 280,
    stray: 0.035,
    at: 2,
    ink: 0xfff0b0,
    size: 0.4,
    sound: "pop",
  },
  {
    id: "curds",
    name: "Curd cannon",
    line: "Slow, heavy and squeaky.",
    price: 900,
    rate: 3.4,
    hurt: 21,
    fast: 250,
    stray: 0.008,
    at: 1,
    ink: 0xffc83a,
    size: 0.8,
    sound: "thump",
  },
  {
    id: "staples",
    name: "Staple guns",
    line: "Four of them, in the wings.",
    price: 1300,
    rate: 7,
    hurt: 4.4,
    fast: 380,
    stray: 0.016,
    at: 4,
    ink: 0xd8e0f0,
    size: 0.28,
    sound: "tick",
  },
  {
    id: "needle",
    name: "The needle",
    line: "One very exact shot at a time.",
    price: 1800,
    rate: 2.1,
    hurt: 38,
    fast: 620,
    stray: 0.001,
    at: 1,
    ink: 0x8ad8ff,
    size: 0.5,
    sound: "zapper",
  },
  {
    id: "fizz",
    name: "Fizz lasers",
    line: "No drop, no waiting, faint smell of soda.",
    price: 2400,
    rate: 12,
    hurt: 6,
    fast: 560,
    stray: 0.006,
    at: 2,
    ink: 0xff5ad0,
    size: 0.36,
    sound: "zap",
  },
  {
    id: "bees",
    name: "Bee turrets",
    line: "They know who you mean.",
    price: 3200,
    rate: 8,
    hurt: 6.5,
    fast: 210,
    stray: 0.05,
    at: 2,
    ink: 0xffd04a,
    size: 0.4,
    bend: 2.6,
    sound: "zap",
  },
  {
    id: "organ",
    name: "The pipe organ",
    line: "Eight barrels, all at once, in C.",
    price: 4200,
    rate: 2.2,
    hurt: 7,
    fast: 300,
    stray: 0.045,
    at: 8,
    ink: 0xc89aff,
    size: 0.44,
    sound: "thump",
  },
  {
    id: "arc",
    name: "Lightning rods",
    line: "Bends to whoever’s nearest.",
    price: 5400,
    rate: 6,
    hurt: 13,
    fast: 700,
    stray: 0.004,
    at: 2,
    ink: 0x7af0ff,
    size: 0.46,
    bend: 1.4,
    sound: "zapper",
  },
]
export type Heavy = Item & {
  n: number
  // Seconds to get another ready.
  wait: number
  hurt: number
  // How far the bang goes, how fast it flies and how well it follows.
  wide: number
  fast: number
  chase: number
  // How many leave at once.
  at: number
  ink: number
  // Left behind instead of sent ahead.
  drop?: boolean
}
export const heavies: Heavy[] = [
  {
    id: "bottle",
    name: "Bottle rockets",
    line: "Four at a time, roughly forward.",
    price: 0,
    n: 6,
    wait: 5,
    hurt: 20,
    wide: 9,
    fast: 150,
    chase: 0.5,
    at: 4,
    ink: 0xffb03a,
  },
  {
    id: "brat",
    name: "Seeker brats",
    line: "Grilled, smoked and locked on.",
    price: 1000,
    n: 4,
    wait: 7,
    hurt: 48,
    wide: 11,
    fast: 140,
    chase: 2.6,
    at: 1,
    ink: 0xd8703a,
  },
  {
    id: "melon",
    name: "Watermelons",
    line: "Dropped behind you. Nobody expects a watermelon.",
    price: 1200,
    n: 4,
    wait: 6,
    hurt: 60,
    wide: 17,
    fast: 0,
    chase: 0,
    at: 1,
    ink: 0x4aa05a,
    drop: true,
  },
  {
    id: "swarm",
    name: "Hornet swarm",
    line: "Ten small rockets with ten small grudges.",
    price: 2200,
    n: 3,
    wait: 9,
    hurt: 11,
    wide: 6,
    fast: 130,
    chase: 3.2,
    at: 10,
    ink: 0xffd04a,
  },
  {
    id: "wheel",
    name: "The big wheel",
    line: "Forty pounds of cheddar at speed.",
    price: 2800,
    n: 3,
    wait: 8,
    hurt: 110,
    wide: 12,
    fast: 175,
    chase: 0.3,
    at: 1,
    ink: 0xffc83a,
  },
  {
    id: "storm",
    name: "Thunder can",
    line: "Goes off like weather.",
    price: 3800,
    n: 2,
    wait: 11,
    hurt: 70,
    wide: 34,
    fast: 120,
    chase: 1.2,
    at: 1,
    ink: 0x8ad8ff,
  },
  {
    id: "kringle",
    name: "Kringle boomerangs",
    line: "Two go out. They always come round.",
    price: 4600,
    n: 4,
    wait: 7,
    hurt: 42,
    wide: 9,
    fast: 165,
    chase: 4,
    at: 2,
    ink: 0xf0a0c0,
  },
]
export type Trick = Item & { wait: number; secs: number; ink: number }
export const tricks: Trick[] = [
  {
    id: "flares",
    name: "Flares",
    line: "Anything following you follows these instead.",
    price: 0,
    wait: 9,
    secs: 2,
    ink: 0xffd04a,
  },
  {
    id: "boost",
    name: "Afterburner",
    line: "Two seconds of being somewhere else.",
    price: 700,
    wait: 9,
    secs: 2.2,
    ink: 0xff8a3a,
  },
  {
    id: "smoke",
    name: "Fish-fry smoke",
    line: "Nobody can aim through it, or stop thinking about dinner.",
    price: 1100,
    wait: 12,
    secs: 4,
    ink: 0xc8c0d8,
  },
  {
    id: "fix",
    name: "Duct tape",
    line: "Holds the wings on. Mostly.",
    price: 1600,
    wait: 22,
    secs: 0.2,
    ink: 0x7ce0a0,
  },
  {
    id: "hush",
    name: "Static burst",
    line: "Everybody near you forgets how to fly for a moment.",
    price: 2600,
    wait: 16,
    secs: 2.4,
    ink: 0x7af0ff,
  },
  {
    id: "slow",
    name: "The deep breath",
    line: "The whole sky slows down except you.",
    price: 3600,
    wait: 20,
    secs: 3,
    ink: 0xb8a0ff,
  },
]
export type Paint = Item & { tone: number; trim: number }
export const paints: Paint[] = [
  {
    id: "own",
    name: "As it came",
    line: "However it left the barn.",
    price: 0,
    tone: -1,
    trim: -1,
  },
  {
    id: "badger",
    name: "Badger red",
    line: "Red and white. Obviously.",
    price: 200,
    tone: 0xc5203a,
    trim: 0xfff6ec,
  },
  {
    id: "holstein",
    name: "Holstein",
    line: "Camouflage, over the right field.",
    price: 350,
    tone: 0xfff6ec,
    trim: 0x2a2030,
  },
  {
    id: "bee",
    name: "Bumblebee",
    line: "Says don’t, clearly.",
    price: 350,
    tone: 0xffc83a,
    trim: 0x2a2030,
  },
  {
    id: "lake",
    name: "Mendota blue",
    line: "Hard to see from above.",
    price: 450,
    tone: 0x3a78c8,
    trim: 0x8ad8ff,
  },
  {
    id: "terrace",
    name: "Terrace green",
    line: "Matches the chairs.",
    price: 450,
    tone: 0x3aa05a,
    trim: 0xffd04a,
  },
  {
    id: "rose",
    name: "Flamingo",
    line: "One leg not included.",
    price: 600,
    tone: 0xff7ab0,
    trim: 0xfff0f6,
  },
  {
    id: "night",
    name: "Lights out",
    line: "With one stripe you can see.",
    price: 800,
    tone: 0x1e1a2e,
    trim: 0x7addd6,
  },
  {
    id: "gold",
    name: "Solid gold",
    line: "It flies worse. It doesn’t. It just looks like it should.",
    price: 2500,
    tone: 0xf2b93a,
    trim: 0xfff0b0,
  },
]
export const shelf = {
  plane: planes,
  gun: guns,
  heavy: heavies,
  trick: tricks,
  paint: paints,
} as const
export const slots: [Slot, string][] = [
  ["plane", "Plane"],
  ["gun", "Guns"],
  ["heavy", "Heavy"],
  ["trick", "Gadget"],
  ["paint", "Paint"],
]

// --------------------------------------------------------------- what's fitted
export type Rigged = Record<Slot, string>
const KEY = "madison-wings",
  START: Rigged = {
    plane: "sparrow",
    gun: "peas",
    heavy: "bottle",
    trick: "flares",
    paint: "own",
  }
export const RIGGED = "madison-rigged"
export const mineTo = (slot: Slot, i: Item) =>
  i.price === 0 || owns(`wing:${slot}.${i.id}`)
export function rigged(): Rigged {
  let v: Partial<Rigged> = {}
  try {
    v = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}
  } catch {}
  const out = { ...START }
  for (const [s] of slots) {
    const i = (shelf[s] as readonly Item[]).find((q) => q.id === v[s])
    if (i && mineTo(s, i)) out[s] = i.id
  }
  return out
}
export function fit(slot: Slot, id: string) {
  const i = (shelf[slot] as readonly Item[]).find((q) => q.id === id)
  if (!i || !mineTo(slot, i)) return
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...rigged(), [slot]: id }))
  } catch {}
  dispatchEvent(new Event(RIGGED))
}
export function purchase(slot: Slot, id: string) {
  const i = (shelf[slot] as readonly Item[]).find((q) => q.id === id)
  if (!i || !buy(`wing:${slot}.${i.id}`, i.price)) return false
  fit(slot, id)
  return true
}
const of = <T extends Item>(a: readonly T[], id: string) =>
  a.find((v) => v.id === id) ?? a[0]
export const spec = (r: Rigged) => ({
  plane: of(planes, r.plane),
  gun: of(guns, r.gun),
  heavy: of(heavies, r.heavy),
  trick: of(tricks, r.trick),
  paint: of(paints, r.paint),
})

// ------------------------------------------------------------------ the planes
const { abs, sign } = Math
const GLASS = 0x8ad0f0,
  INK = 0x1e1a2e,
  STEEL = 0xa8a4bc
export function airframe(
  p: Plane,
  tone = p.tone,
  trim = p.trim,
  extras?: { gun?: Gun; heavy?: Heavy },
): Bit[] {
  const { shape: s } = p,
    out: Bit[] = [],
    add = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rgb: number,
      glow = 0.34,
    ) => out.push([x, y - h / 2, z, w, h, d, rgb, glow]),
    { len: L, fat: F } = s
  if (s.odd === "paper") {
    // Two folds and a crease.
    for (let i = 0; i < 9; i++) {
      const z = L / 2 - 0.4 - i * 0.78,
        w = 0.5 + i * 0.86
      add(
        -w / 2 - 0.08,
        0.3 + i * 0.02,
        z,
        w,
        0.1,
        0.8,
        i % 3 ? tone : trim,
        0.35,
      )
      add(
        w / 2 + 0.08,
        0.3 + i * 0.02,
        z,
        w,
        0.1,
        0.8,
        i % 3 ? tone : trim,
        0.35,
      )
      add(
        0,
        0.3 - (0.14 + i * 0.09) / 2,
        z,
        0.14,
        0.14 + i * 0.09,
        0.8,
        tone,
        0.25,
      )
    }
  } else if (s.odd === "couch") {
    add(0, 0.2, 0, 2.6, 0.7, 2, tone)
    add(0, 0.9, -0.85, 2.6, 1.2, 0.5, tone)
    add(-1.35, 0.5, 0, 0.4, 0.9, 2, tone)
    add(1.35, 0.5, 0, 0.4, 0.9, 2, tone)
    add(-0.6, 0.6, 0.15, 1.1, 0.24, 1.4, trim, 0.25)
    add(0.6, 0.6, 0.15, 1.1, 0.24, 1.4, trim, 0.25)
    add(0, 0.1, 1.7, 1, 0.5, 1.6, STEEL)
    add(0, 0.4, -2, 0.3, 0.3, 2.2, STEEL)
  } else if (s.odd === "goose") {
    add(0, 0.2, -0.2, 1.7, 1.4, 3.4, tone)
    add(0, 0.1, -2.2, 1.2, 0.9, 1.2, 0xfff6ec)
    add(0, 0.3, -3, 1.6, 0.2, 0.9, trim)
    add(0, 0.6, 1.8, 0.6, 0.6, 1.4, trim)
    add(0, 0.9, 2.7, 0.55, 0.55, 0.9, trim)
    add(0, 1, 3.3, 0.7, 0.7, 0.8, trim)
    add(0, 0.8, 3.3, 0.74, 0.24, 0.5, 0xfff6ec, 0.4)
    add(0, 0.9, 3.9, 0.4, 0.26, 0.6, 0x3a3040)
    add(-0.32, 1.14, 3.5, 0.1, 0.14, 0.14, 0xffffff, 0.8)
    add(0.32, 1.14, 3.5, 0.1, 0.14, 0.14, 0xffffff, 0.8)
  } else {
    // Nose to tail, thinner as it goes.
    add(0, 0, L * 0.18, F, F, L * 0.42, tone)
    add(0, 0.05, -L * 0.14, F * 0.86, F * 0.84, L * 0.28, tone)
    add(0, 0.1, -L * 0.36, F * 0.56, F * 0.56, L * 0.26, tone)
    add(0, 0, L * 0.4, F * 0.78, F * 0.78, L * 0.12, trim, 0.2)
    add(0, F * 0.02, L * 0.18, F * 1.03, F * 0.2, L * 0.4, trim, 0.2)
    add(0, F * 0.6, s.seat, F * 0.62, F * 0.5, 1.3, GLASS, 0.4)
    add(0, F * 0.56, s.seat - 0.9, F * 0.5, F * 0.36, 0.7, tone)
  }
  for (const [y, z, span, chord, sweep, rise] of s.wings) {
    const n = 5,
      w = span / 2 / n
    for (const e of [-1, 1])
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n
        add(
          e * (q * (span / 2)),
          y + rise * q * q,
          z - sweep * q * (span / 2) * 0.62,
          w + 0.02,
          0.18,
          chord * (1 - q * (sweep > 0.3 ? 0.62 : 0.2)),
          i === n - 1 ? trim : tone,
          0.36,
        )
      }
  }
  // Struts, wherever there's one wing over another.
  if (s.wings.length > 1) {
    const lo = s.wings[0],
      hi = s.wings[s.wings.length - 1]
    for (const e of [-1, 1])
      for (const z of [-0.4, 0.4])
        add(
          e * lo[2] * 0.33,
          (lo[0] + hi[0]) / 2,
          lo[1] + z,
          0.1,
          hi[0] - lo[0],
          0.1,
          STEEL,
        )
  }
  const back = -L * 0.45
  if (s.tail === "one") {
    add(0, F * 0.5 + 0.6, back, 0.16, 1.5, 1, trim)
    add(0, 0.3, back + 0.05, 3.2, 0.14, 0.9, tone)
  } else if (s.tail === "twin") {
    for (const e of [-1, 1]) {
      add(e * 1.5, 0.7, back - 0.2, 0.16, 1.4, 0.9, trim)
      if (s.odd !== "couch")
        add(e * 1.5, 0.2, back * 0.5, 0.36, 0.36, L * 0.5, tone)
    }
    add(0, 0.5, back - 0.2, 3.1, 0.14, 0.8, tone)
  } else if (s.tail === "vee")
    for (const e of [-1, 1])
      for (let i = 0; i < 3; i++)
        add(
          e * (0.3 + i * 0.36),
          0.3 + i * 0.4,
          back,
          0.4,
          0.2,
          0.8,
          i > 1 ? trim : tone,
        )
  if (s.power === "jet") {
    add(0, 0.1, -L * 0.52, F * 0.6, F * 0.6, 0.5, INK)
    add(0, 0.1, -L * 0.56, F * 0.4, F * 0.4, 0.2, 0xffa04a, 1)
    for (const e of [-1, 1])
      add(e * F * 0.62, 0, L * 0.12, F * 0.34, F * 0.56, 1.3, INK)
  }
  if (s.power === "two")
    for (const e of [-1, 1]) {
      add(e * 2.2, 0.4 + s.wings[0][0] * 0.5, 0.8, 0.8, 0.8, 2, trim)
      add(e * 2.2, 0.4 + s.wings[0][0] * 0.5, 1.9, 0.3, 0.3, 0.3, INK)
    }
  if (s.power === "prop") add(0, 0, L * 0.49, 0.4, 0.4, 0.4, INK)
  // Whatever's been bolted on.
  const wing = s.wings[0] ?? [0.2, -0.4, 5.4, 1, 0, 0]
  if (extras?.gun) {
    const n = Math.min(4, Math.max(2, extras.gun.at)),
      far = wing[2] * 0.24
    for (let i = 0; i < n; i++) {
      const x =
          extras.gun.at === 1
            ? i
              ? 0.34
              : -0.34
            : sign(i % 2 ? 1 : -1) * (far + Math.floor(i / 2) * 0.7),
        k = 0.12 + extras.gun.size * 0.16
      add(
        x,
        wing[0] - 0.12,
        wing[1] + wing[3] * 0.4,
        k + 0.08,
        k + 0.08,
        1.2,
        INK,
      )
      add(
        x,
        wing[0] - 0.12,
        wing[1] + wing[3] * 0.4 + 0.75,
        k,
        k,
        0.34,
        extras.gun.ink,
        0.8,
      )
    }
  }
  if (extras?.heavy) {
    const h = extras.heavy,
      n = h.at > 3 ? 6 : h.at > 1 ? 4 : 2
    for (let i = 0; i < n; i++) {
      const x = (i % 2 ? 1 : -1) * (wing[2] * 0.15 + Math.floor(i / 2) * 0.55),
        k = h.hurt > 80 ? 0.8 : h.at > 3 ? 0.26 : 0.46
      add(
        x,
        wing[0] - 0.2 - k / 2,
        wing[1] - 0.1,
        k,
        k,
        k > 0.7 ? 0.8 : 1.3,
        h.ink,
        0.35,
      )
    }
  }
  void abs
  return out
}
// What goes round at the front.
export const spinner = (
  p: Plane,
): { z: number; y: number; xs: number[]; r: number } | null =>
  p.shape.power === "prop"
    ? { z: p.shape.len * 0.53, y: 0, xs: [0], r: 1.5 }
    : p.shape.power === "two"
      ? { z: 2.1, y: 0.4 + p.shape.wings[0][0] * 0.5, xs: [-2.2, 2.2], r: 1.2 }
      : p.shape.power === "push"
        ? { z: -3, y: 0.4, xs: [0], r: 1.4 }
        : null
export const dressedUp = (r: Rigged): Bit[] => {
  const s = spec(r)
  return airframe(
    s.plane,
    s.paint.tone < 0 ? undefined : s.paint.tone,
    s.paint.trim < 0 ? undefined : s.paint.trim,
    { gun: s.gun, heavy: s.heavy },
  )
}
