import { armOf } from "./arms"
import type { Bit } from "./engine"
import { snackOf, tossOf } from "./gear"

// Everything lying about the city when fifty people jump off a bus over it:
// what there is, how rare each thing is, and where the good spots are.
const { floor, min } = Math
const random = () => Math.random()
type P2 = [number, number]
export type Spot = { name: string; at: P2; hot: number }
// Places with names of their own for this one, and how much is in each.
export const landings: Spot[] = [
  { name: "Dome Square", at: [-104, 34], hot: 9 },
  { name: "Convention Cliffs", at: [326, 324], hot: 6 },
  { name: "Lakeside East", at: [80, -420], hot: 5 },
  { name: "Mansion Row", at: [-390, -330], hot: 5 },
  { name: "Curtain Call", at: [-352, 0], hot: 7 },
  { name: "Lantern Lane", at: [-720, 0], hot: 8 },
  { name: "Porch Party", at: [-820, -190], hot: 7 },
  { name: "Sunburst Shore", at: [-1236, -240], hot: 8 },
  { name: "Bookend Plaza", at: [-1200, -90], hot: 7 },
  { name: "Abe’s Hill", at: [-1540, -90], hot: 8 },
  { name: "Bell Ridge", at: [-1663, -120], hot: 5 },
  { name: "Stargazer Point", at: [-1978, -146], hot: 6 },
  { name: "Glass Works", at: [-1812, 187], hot: 6 },
  { name: "Beaker Alley", at: [-1520, 250], hot: 5 },
  { name: "Tower Halls", at: [-1247, 386], hot: 8 },
  { name: "Tip-off Tower", at: [-1030, 516], hot: 8 },
  { name: "Balcony Blocks", at: [-560, 380], hot: 7 },
  { name: "Rail Yards", at: [-420, 640], hot: 5 },
  { name: "Greenbush Grove", at: [-1690, 600], hot: 6 },
  { name: "Lucky Lanes", at: [-1936, 300], hot: 7 },
  { name: "The Bowl", at: [-2322, 505], hot: 10 },
  { name: "Gear Works", at: [-2300, 230], hot: 6 },
  { name: "Scoop Corner", at: [-2406, -20], hot: 7 },
  { name: "Willow Woods", at: [-2480, -330], hot: 6 },
  { name: "Swim Deck", at: [-2940, -220], hot: 6 },
  { name: "Winding Heights", at: [-2820, 470], hot: 6 },
]
export type Feed = "light" | "shells" | "medium" | "heavy"
export const feeds: Record<
  Feed,
  { name: string; ink: number; n: number; most: number; bits: Bit[] }
> = {
  light: { name: "Small cells", ink: 0xffe07a, n: 60, most: 400, bits: [] },
  shells: { name: "Party poppers", ink: 0xff8ab0, n: 8, most: 60, bits: [] },
  medium: { name: "Big cells", ink: 0xaee8ff, n: 30, most: 240, bits: [] },
  heavy: { name: "Canisters", ink: 0xff9a4a, n: 5, most: 40, bits: [] },
}
for (const f of Object.values(feeds))
  f.bits = [
    [0, 0, 0, 0.62, 0.4, 0.44, 0x4a3f7a],
    [0, 0.4, 0, 0.66, 0.08, 0.48, 0x2a2350],
    [0, 0.1, 0.23, 0.36, 0.2, 0.02, f.ink, 0.9],
    [-0.16, 0.48, 0, 0.12, 0.2, 0.12, f.ink, 0.9],
    [0.02, 0.48, 0, 0.12, 0.2, 0.12, f.ink, 0.9],
    [0.2, 0.48, 0, 0.12, 0.2, 0.12, f.ink, 0.9],
  ]
// What each blaster eats, and what it is worth here, where everybody has two
// hundred to get through and nothing has been upgraded in the armory.
const eats: Record<string, [Feed, number]> = {
  zapper: ["light", 0.95],
  confetti: ["shells", 0.9],
  buzzer: ["light", 0.88],
  rifle: ["medium", 0.95],
  tee: ["heavy", 0.9],
  snow: ["light", 0.85],
  disc: ["medium", 1],
  curds: ["light", 1],
  rail: ["heavy", 0.74],
  goose: ["heavy", 0.95],
  freeze: ["light", 0.8],
  coil: ["medium", 0.85],
  brat: ["heavy", 0.68],
  sousa: ["light", 0.52],
  big: ["heavy", 0.42],
  typist: ["light", 0.92],
  sixer: ["medium", 0.82],
  doubles: ["light", 0.9],
  clicker: ["medium", 0.92],
  auger: ["shells", 0.82],
  hose: ["light", 0.7],
  duck: ["heavy", 0.95],
  muskie: ["heavy", 0.72],
  harp: ["shells", 0.62],
  thumper: ["heavy", 0.85],
  pizza: ["medium", 0.85],
  tuner: ["medium", 0.7],
  bees: ["medium", 0.75],
  sprinkler: ["light", 0.6],
  pumpkin: ["heavy", 0.55],
  slush: ["medium", 0.72],
  comet: ["heavy", 0.48],
  beacon: ["heavy", 0.5],
}
export const feedOf = (id: string) => (eats[id] ?? eats.rifle)[0]
export const worth = (id: string, rare: number) =>
  (eats[id] ?? eats.rifle)[1] * (1 + 0.08 * (rare - armOf(id).rare))
export type Kindness = "curds" | "brat" | "mitts" | "parka" | "custard"
// Health and warmth. A parka soaks up whatever hits before you do.
export const heals: Record<
  Kindness,
  {
    name: string
    line: string
    rare: number
    hp: number
    warm: number
    // As far as it can take each.
    top: [number, number]
    secs: number
    most: number
    n: number
    bits: Bit[]
  }
> = {
  curds: {
    name: "Cheese curds",
    line: "25 health, up to 75",
    rare: 0,
    hp: 25,
    warm: 0,
    top: [75, 0],
    secs: 1.6,
    most: 8,
    n: 3,
    bits: snackOf("curds").bits,
  },
  mitts: {
    name: "Hand warmers",
    line: "25 warmth, up to 50",
    rare: 1,
    hp: 0,
    warm: 25,
    top: [0, 50],
    secs: 1.5,
    most: 6,
    n: 2,
    bits: [
      [-0.2, 0, 0, 0.32, 0.5, 0.16, 0xff7a3a, 0.7],
      [0.2, 0.06, 0.06, 0.32, 0.5, 0.16, 0xffa04a, 0.7],
      [-0.2, 0.14, 0.09, 0.18, 0.2, 0.02, 0xfff1c0, 1],
      [0.2, 0.2, 0.15, 0.18, 0.2, 0.02, 0xfff1c0, 1],
    ],
  },
  brat: {
    name: "Hot brat",
    line: "All your health back",
    rare: 2,
    hp: 100,
    warm: 0,
    top: [100, 0],
    secs: 4.4,
    most: 3,
    n: 1,
    bits: snackOf("brat").bits,
  },
  parka: {
    name: "Puffy parka",
    line: "50 warmth",
    rare: 2,
    hp: 0,
    warm: 50,
    top: [0, 100],
    secs: 3.4,
    most: 3,
    n: 1,
    bits: snackOf("shield").bits,
  },
  custard: {
    name: "Frozen custard",
    line: "50 health and 50 warmth, fast",
    rare: 3,
    hp: 50,
    warm: 50,
    top: [100, 100],
    secs: 1.6,
    most: 2,
    n: 1,
    bits: snackOf("custard").bits,
  },
}
export type Lob = "foam" | "freeze" | "spring" | "fort"
export const lobs: Record<
  Lob,
  {
    name: string
    line: string
    rare: number
    most: number
    n: number
    bits: Bit[]
  }
> = {
  foam: {
    name: "Foam bomb",
    line: "Goes off where it lands",
    rare: 1,
    most: 5,
    n: 3,
    bits: tossOf("foam").bits,
  },
  freeze: {
    name: "Giant snowball",
    line: "Slows everybody it catches",
    rare: 1,
    most: 4,
    n: 2,
    bits: tossOf("freeze").bits,
  },
  spring: {
    name: "Bounce pad",
    line: "Up you go. Open the glider on the way",
    rare: 3,
    most: 3,
    n: 2,
    bits: [
      [0, 0, 0, 1.1, 0.2, 1.1, 0x2a2350],
      [0, 0.2, 0, 0.9, 0.1, 0.9, 0x7addd6, 1],
      [0, 0.3, 0, 0.5, 0.08, 0.5, 0xfff6e4, 1],
    ],
  },
  fort: {
    name: "Snow fort",
    line: "A wall, wherever you need one",
    rare: 2,
    most: 4,
    n: 2,
    bits: [
      [0, 0, 0, 0.8, 0.3, 0.4, 0xeaf4ff, 0.4],
      [-0.2, 0.3, 0, 0.36, 0.26, 0.38, 0xffffff, 0.4],
      [0.2, 0.3, 0, 0.36, 0.26, 0.38, 0xd6e6fa, 0.4],
    ],
  },
}
export const pad: Bit[] = [
  [0, 0, 0, 2.4, 0.3, 2.4, 0x2a2350],
  [0, 0.3, 0, 2, 0.14, 2, 0x7addd6, 1],
  [0, 0.44, 0, 1.2, 0.1, 1.2, 0xfff6e4, 1],
  [0, 0.54, 0, 0.5, 0.1, 0.5, 0x7addd6, 1],
]
export type Item =
  | { kind: "arm"; id: string; rare: number; n: number }
  | { kind: "feed"; id: Feed; rare: number; n: number }
  | { kind: "heal"; id: Kindness; rare: number; n: number }
  | { kind: "lob"; id: Lob; rare: number; n: number }
export const nameOf = (i: Item) =>
  i.kind === "arm"
    ? armOf(i.id).name
    : i.kind === "feed"
      ? feeds[i.id].name
      : i.kind === "heal"
        ? heals[i.id].name
        : lobs[i.id].name
export const lineOf = (i: Item) =>
  i.kind === "arm"
    ? armOf(i.id).line
    : i.kind === "heal"
      ? heals[i.id].line
      : i.kind === "lob"
        ? lobs[i.id].line
        : ""
export const bitsOf = (i: Item): Bit[] =>
  i.kind === "arm"
    ? armOf(i.id).bits
    : i.kind === "feed"
      ? feeds[i.id].bits
      : i.kind === "heal"
        ? heals[i.id].bits
        : lobs[i.id].bits
const pick = <T>(list: [T, number][]): T => {
  let n = random() * list.reduce((a, [, w]) => a + w, 0)
  for (const [v, w] of list) if ((n -= w) < 0) return v
  return list[0][0]
}
// What is lying loose, what is in a chest and what comes down on a parachute.
export type Where = "floor" | "chest" | "crate"
const odds: Record<Where, [number, number][]> = {
  floor: [
    [0, 50],
    [1, 32],
    [2, 14],
    [3, 4],
  ],
  chest: [
    [0, 10],
    [1, 36],
    [2, 32],
    [3, 17],
    [4, 5],
  ],
  crate: [
    [3, 35],
    [4, 65],
  ],
}
const kinds: Record<Where, [string, number][]> = {
  floor: [
    ["zapper", 24],
    ["confetti", 22],
    ["buzzer", 22],
    ["rifle", 22],
    ["snow", 7],
    ["tee", 6],
    ["typist", 13],
    ["sixer", 12],
    ["doubles", 13],
    ["clicker", 12],
  ],
  chest: [
    ["buzzer", 18],
    ["rifle", 24],
    ["confetti", 16],
    ["snow", 9],
    ["disc", 9],
    ["tee", 8],
    ["curds", 7],
    ["coil", 5],
    ["rail", 5],
    ["goose", 4],
    ["freeze", 4],
    ["brat", 3],
    ["typist", 12],
    ["sixer", 13],
    ["doubles", 11],
    ["clicker", 13],
    ["auger", 9],
    ["hose", 5],
    ["duck", 7],
    ["muskie", 8],
    ["harp", 8],
    ["thumper", 7],
    ["pizza", 5],
    ["tuner", 4],
    ["bees", 4],
    ["slush", 4],
    ["sprinkler", 3],
    ["pumpkin", 3],
  ],
  crate: [
    ["sousa", 24],
    ["big", 24],
    ["brat", 16],
    ["rail", 18],
    ["goose", 10],
    ["coil", 8],
    ["sprinkler", 16],
    ["pumpkin", 14],
    ["bees", 9],
    ["slush", 9],
    ["comet", 14],
    ["beacon", 12],
  ],
}
export const anArm = (where: Where): Item & { kind: "arm" } => {
  const id = pick(kinds[where]),
    a = armOf(id)
  return {
    kind: "arm",
    id,
    rare: min(4, Math.max(a.rare, pick(odds[where]))),
    n: a.mag,
  }
}
export const cells = (id: Feed, k = 1): Item => ({
  kind: "feed",
  id,
  rare: 0,
  n: Math.max(1, floor(feeds[id].n * k)),
})
export const aHeal = (): Item => {
  const id = pick<Kindness>([
    ["curds", 30],
    ["mitts", 32],
    ["parka", 20],
    ["brat", 11],
    ["custard", 7],
  ])
  return { kind: "heal", id, rare: heals[id].rare, n: heals[id].n }
}
export const aLob = (): Item => {
  const id = pick<Lob>([
    ["foam", 38],
    ["freeze", 22],
    ["fort", 22],
    ["spring", 18],
  ])
  return { kind: "lob", id, rare: lobs[id].rare, n: lobs[id].n }
}
export const loose = (): Item[] => {
  const r = random()
  if (r < 0.46) {
    const a = anArm("floor")
    return [a, cells(feedOf(a.id))]
  }
  if (r < 0.62)
    return [
      cells(
        pick<Feed>([
          ["light", 4],
          ["medium", 3],
          ["shells", 2],
          ["heavy", 1],
        ]),
      ),
    ]
  return [r < 0.88 ? aHeal() : aLob()]
}
// What a chest can be. Which one it is says what is likely to be in it.
export type Box = "trunk" | "cooler" | "locker" | "gold" | "crate"
export const inside = (box: Box): Item[] => {
  if (box === "cooler") {
    const out = [aHeal(), aHeal()]
    if (random() < 0.45) out.push(aHeal())
    return out
  }
  if (box === "locker") {
    const all: Feed[] = ["light", "medium", "shells", "heavy"],
      one = floor(random() * 4),
      out = [cells(all[one], 1.5), cells(all[(one + 1) % 4], 1.2), aLob()]
    if (random() < 0.4) out.push(anArm("floor"))
    return out
  }
  const crate = box === "crate",
    a = anArm(crate ? "crate" : "chest"),
    out: Item[] = [a, cells(feedOf(a.id), crate ? 2 : 1.4), aHeal()]
  if (box === "gold") {
    // Never anything ordinary.
    a.rare = Math.max(a.rare, random() < 0.3 ? 4 : 3) as 3 | 4
    out.push(aLob(), { kind: "heal", id: "parka", rare: 2, n: 1 })
  } else if (crate)
    out.push(
      { kind: "heal", id: "custard", rare: 3, n: 1 },
      { kind: "lob", id: "spring", rare: 3, n: 2 },
    )
  else if (random() < 0.5) out.push(aLob())
  return out
}
// Two halves each, so the lid can open. The lid is drawn from its hinge.
const trunk = (
  body: number,
  lid: number,
  band: number,
  glow: number,
): [Bit[], Bit[]] => [
  [
    [0, 0, 0, 1.5, 0.1, 0.92, body],
    [0, 0, 0.42, 1.5, 0.6, 0.08, body],
    [0, 0, -0.42, 1.5, 0.6, 0.08, body],
    [-0.71, 0, 0, 0.08, 0.6, 0.92, body],
    [0.71, 0, 0, 0.08, 0.6, 0.92, body],
    [0, 0.1, 0, 1.3, 0.3, 0.74, glow, 1],
    [-0.6, 0, 0.44, 0.14, 0.62, 0.1, band, 0.4],
    [0.6, 0, 0.44, 0.14, 0.62, 0.1, band, 0.4],
    [0, 0.5, 0.45, 1.56, 0.1, 0.1, band, 0.6],
  ],
  [
    [0, 0, 0.46, 1.56, 0.34, 0.96, lid],
    [0, 0.34, 0.46, 1.3, 0.1, 0.74, lid],
    [-0.6, -0.02, 0.46, 0.14, 0.42, 1, band, 0.4],
    [0.6, -0.02, 0.46, 0.14, 0.42, 1, band, 0.4],
    [0, -0.2, 0.96, 0.32, 0.36, 0.08, glow, 1],
  ],
]
export const boxes: Record<
  Exclude<Box, "crate">,
  { name: string; ink: number; hinge: [number, number]; bits: [Bit[], Bit[]] }
> = {
  trunk: {
    name: "trunk",
    ink: 0xffd04a,
    hinge: [0.6, -0.46],
    bits: trunk(0xc5203a, 0x9a1830, 0xffd04a, 0xfff1c0),
  },
  gold: {
    name: "golden trunk",
    ink: 0xff8a3a,
    hinge: [0.6, -0.46],
    bits: trunk(0xffb82a, 0xffd04a, 0xc5203a, 0xffffff),
  },
  cooler: {
    name: "cooler",
    ink: 0x9fe8f0,
    hinge: [0.6, -0.46],
    bits: trunk(0x2f7fc8, 0xfff6e4, 0xfff6e4, 0xc8f4ff),
  },
  locker: {
    name: "parts box",
    ink: 0xa8e05a,
    hinge: [0.6, -0.46],
    bits: trunk(0x4a6a4a, 0x3a543c, 0x2a2440, 0xd8ffa0),
  },
}
export const crateBits: Bit[] = [
  [0, 0, 0, 2.2, 1.9, 2.2, 0x3f7fd8],
  [0, 0.8, 0, 2.26, 0.3, 2.26, 0xfff6e4, 0.6],
  [-0.95, 0, 0, 0.24, 1.96, 2.28, 0xffd04a, 0.6],
  [0.95, 0, 0, 0.24, 1.96, 2.28, 0xffd04a, 0.6],
  [0, 1.9, 0, 2.3, 0.14, 2.3, 0xffd04a, 0.8],
]
