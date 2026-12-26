import type { Bit } from "./engine"
import { rims } from "./models"
import { owns, upped } from "./purse"
import { earnedPart, rankOf, SETUP } from "./miles"
import { garage, type Ride, type Spec } from "./rides"

// What can be done to a vehicle: how it looks, and how it goes.
export type Build = {
  paint?: number
  trim?: number
  finish?: string
  wrap?: string
  decal?: string
  rims?: number
  tires?: string
  pipes?: string
  wing?: string
  plate?: string
  seat?: number
  topper?: string
  glow?: number
  flame?: string
  horn?: string
  // The setup bay, each from -1 to 1. Short or long gears, low or high, and
  // planted or loose.
  gears?: number
  height?: number
  loose?: number
}
export type Slot = keyof Build
export type Pick = { id: string; name: string; price: number; line?: string }
const list = (s: string): Pick[] =>
  s.split(",").map((v) => {
    const [id, name, price, line] = v.split(":")
    return { id, name, price: Number(price) || 0, line }
  })
// The color each one leaves the factory in, which is what new paint changes.
export const coatOf = (r: Ride) => garage[r].coat
export const cost = (r: Ride) => garage[r].cost ?? 0
export const unlocked = (r: Ride) => !cost(r) || owns("car:" + r)
export const paints: [string, number, number?][] = [
  ["Cardinal", 0xc5203a],
  ["Tangerine", 0xf9772f],
  ["Butter", 0xffc53a],
  ["Terrace green", 0x54b86a],
  ["Lake mint", 0x7addd6],
  ["Mendota blue", 0x4a90e2],
  ["Midnight", 0x26407c],
  ["Grape", 0x6a5ac0],
  ["Flamingo", 0xfb829c],
  ["Snow", 0xf4f2fc],
  ["Blackout", 0x2a2440],
  ["Copper dome", 0x5fae9a, 120],
  ["Brick", 0x9a4a3a, 120],
  ["Chrome", 0xcfd8ea, 300],
  ["Neon lime", 0xa8ff3c, 350],
  ["Hot magenta", 0xff3cb4, 350],
  ["Trophy gold", 0xf0b428, 700],
]
// The ones that light up a little.
const shine: Record<number, number> = {
  0xcfd8ea: 0.22,
  0xa8ff3c: 0.45,
  0xff3cb4: 0.45,
  0xf0b428: 0.35,
}
export const wraps = list(
  "none:Plain:0,stripes:Racing stripes:120,two:Two-tone:120,bands:Badger bands:180,checker:Checkerboard:220,flames:Flames:320,stars:Stars:260",
)
export const toppers = list(
  "none:Nothing:0,flag:W flag:80,cone:Traffic cone:60,canoe:Canoe:160,cheese:Cheese wedge:200,siren:Siren:180,pizza:Pizza sign:160,tree:Pine tree:220,flamingo:Flamingo:260,dome:Capitol dome:600,mastodon:Mastodon skull:0",
)
export const wheels: [string, number, number?][] = [
  ["Steel", 0x8f88a0],
  ["Whitewall", 0xfff1e2, 60],
  ["Cardinal", 0xc5203a, 80],
  ["Mint", 0x7addd6, 80],
  ["Gold", 0xffd04a, 240],
  ["Neon", 0xa8ff3c, 300],
  ["Blacklight", 0xb46cff, 300],
]
export const glows: [string, number, number?][] = [
  ["Off", 0],
  ["Mint", 0x7addd6, 180],
  ["Magenta", 0xff3cb4, 180],
  ["Sunset", 0xff9a4a, 180],
  ["Lime", 0xa8ff3c, 180],
  ["Cardinal", 0xff3a50, 180],
  ["Violet", 0x9a6cff, 180],
]
export const flames = list(
  "fire:Fire:0,mint:Mint:120,snow:Snow:120,hearts:Hearts:180,curds:Curds:180,rainbow:Rainbow:420",
)
export const plume: Record<string, number[]> = {
  fire: [0xffd04a, 0xff7a3c, 0xfff4e0],
  mint: [0x7addd6, 0xd8f8ff, 0x4a90e2],
  snow: [0xffffff, 0xdfeaff, 0xc4d8f8],
  hearts: [0xf58cb0, 0xff3a6a, 0xffb8cc],
  curds: [0xffd04a, 0xffe07a, 0xffc02a],
  rainbow: [0xff3a50, 0xff9a4a, 0xffe04a, 0x54d86a, 0x4a90e2, 0x9a6cff],
}
export const horns = list(
  "horn:Factory:0,badger:Bike bell:40,whistle:Referee:60,turkey:Turkey:90,ripples:Loon:120,bells:Carillon:200,roar:Whole stadium:320",
)
export const finishes = list(
  "gloss:Gloss:0,matte:Matte:90,metal:Metallic:160,pearl:Pearl:240,glass:Candy:320",
)
export const decals = list(
  "none:Nothing:0,08:Number 08:60,48:Number 48:60,w:Big W:80,bolt:Lightning:90,paw:Paw print:110,wave:Wave:90,heart:Heart:70,skull:Skull:130",
)
// Tires change how it goes as well as how it looks.
export const tires = list(
  "street:Street:0:As it came,knobby:Knobby:140:More grip on rough ground. A little slower,slick:Slicks:220:Grips the road. Hates everything else,white:Whitewall:100:Only looks,wide:Extra wide:260:Holds on in a corner. Turns in slower",
)
export const pipes = list(
  "stock:Factory:0:As it came,twin:Twin pipes:120:Pulls 2% harder,side:Side pipes:200:Pulls 3% harder,stacks:Stacks:240:Pulls 4% harder. Impossible to ignore",
)
export const wings = list(
  "none:None:0:As it came,lip:Lip:90:3% more grip,duck:Ducktail:140:5% more grip,wing:Wing:260:9% more grip. 1% less speed,tower:Tower wing:420:13% more grip. 2% less speed",
)
export const plates = list(
  "none:None:0,CURDS:CURDS:40,608:608:40,BUCKY:BUCKY:40,ON WIS:ON WIS:40,OPE:OPE:40,JUMP:JUMP:40,LAKE:LAKE:40,NAP 247:NAP 247:40",
)
export const seats: [string, number, number?][] = [
  ["Tan", 0x9a5a34],
  ["Black", 0x2a2440],
  ["Cream", 0xefe0c8, 60],
  ["Cardinal", 0xa8243a, 60],
  ["Navy", 0x26407c, 60],
  ["Mint", 0x6fd0b0, 90],
  ["Flamingo", 0xfb829c, 90],
]
// Which of these make any sense on it.
export const takes = (r: Ride, slot: Slot | "upgrades"): boolean => {
  const { kind, wet } = garage[r],
    road = kind === "car" || kind === "bike",
    rolls = road && !/^(hover|sled)$/.test(r)
  if (
    garage[r].only &&
    /rims|tires|pipes|wing|plate|glow|seat|flame|horn|upgrades/.test(slot)
  )
    return false
  switch (slot) {
    case "rims":
      return rolls && r !== "bike"
    case "tires":
      return rolls
    case "pipes":
      return (
        (road && !/^(bike|bmx|ebike|tall|golf)$/.test(r)) ||
        /^(runabout|wakeboat|airboat|boat)$/.test(r)
      )
    case "wing":
      return kind === "car" && r !== "trolley"
    case "plate":
      return road || kind === "hull"
    case "glow":
      return !wet && road
    case "seat":
      return !!garage[r].seat && garage[r].bits.some((b) => LEATHER.has(b[6]))
    case "flame":
    case "horn":
      return kind !== "paddle"
    default:
      return true
  }
}
const LEATHER = new Set([0x9a5a34])
// ------------------------------------------------------------------ engines
export const upgrades = [
  { id: "engine", name: "Engine", line: "Faster, and faster to get there" },
  { id: "tires", name: "Grip", line: "Turns harder and slides less" },
  { id: "brakes", name: "Brakes", line: "Stops in less road" },
  {
    id: "springs",
    name: "Suspension",
    line: "Softer landings, rougher ground",
  },
  { id: "tank", name: "Boost tank", line: "Boost lasts longer" },
  { id: "hull", name: "Body", line: "Shrugs off a crash" },
] as const
export type Upgrade = (typeof upgrades)[number]["id"]
// What each one is called on something that has no tires or no engine.
export const partName = (r: Ride, u: Upgrade): [string, string] => {
  const { kind, wet } = garage[r],
    own = upgrades.find((v) => v.id === u)!
  if (u === "engine" && (kind === "paddle" || kind === "sail"))
    return kind === "sail"
      ? ["Sails", "More speed from the same wind"]
      : ["Paddle", "More of the lake moved per stroke"]
  if (/^(bike|bmx|tall)$/.test(r) && u === "engine")
    return ["Gears", "Faster, and faster to get there"]
  if (wet && u === "tires") return ["Fins", "Turns harder and slides less"]
  if (u === "hull" && wet) return ["Hull", "Shrugs off a crash"]
  if (!wet && u === "tires" && (kind === "plane" || kind === "lift"))
    return ["Controls", "Turns harder and drifts less"]
  if (u === "springs" && wet) return ["Trim", "Stays flatter over chop"]
  return [own.name, own.line]
}
// Four that can be bought, and one more that has to be driven for.
export const MOST = 4,
  WORKS = 5
export const nextCost = (level: number) => [90, 170, 300, 480][level] ?? 0
export type Levels = Record<Upgrade, number>
export const levelsOf = (r: Ride) =>
  Object.fromEntries(
    upgrades.map((u) => {
      const n = Math.min(MOST, upped(r + "." + u.id))
      return [u.id, n === MOST && earnedPart(r, u.id) ? WORKS : n]
    }),
  ) as Levels
const factory = Object.fromEntries(upgrades.map((u) => [u.id, 0])) as Levels
export type Tuned = Spec & {
  tank: number
  stop: number
  tough: number
  // How much of a bad landing the springs take, and how rough it can go.
  soften: number
  // More of it on tarmac, or more of it off.
  slick: number
  knobby: number
  // How it was set up.
  gears: number
  height: number
  loose: number
}
// How it goes with everything on it. Anything can be tried first by passing it.
export function tuned(
  r: Ride,
  stock = false,
  l: Levels = stock ? factory : levelsOf(r),
  b: Build = stock ? {} : (builds()[r] ?? {}),
): Tuned {
  const g = garage[r],
    pull = { twin: 1.02, side: 1.03, stacks: 1.04 }[b.pipes ?? ""] ?? 1,
    [hold, drag] = (
      {
        lip: [1.03, 1],
        duck: [1.05, 1],
        wing: [1.09, 0.99],
        tower: [1.13, 0.98],
      } as Record<string, number[]>
    )[b.wing ?? ""] ?? [1, 1],
    [bite, quick, way] = (
      {
        knobby: [1, 0.97, 1],
        slick: [1.14, 1.01, 1],
        wide: [1.18, 0.99, 0.95],
      } as Record<string, number[]>
    )[b.tires ?? ""] ?? [1, 1, 1],
    rank = stock ? 0 : rankOf(r),
    set = (v: number | undefined, from: number) =>
      rank >= from ? Math.max(-1, Math.min(1, v ?? 0)) : 0,
    gears = set(b.gears, SETUP.gears),
    height = set(b.height, SETUP.height),
    loose = set(b.loose, SETUP.loose)
  return {
    ...g,
    top: g.top * (1 + l.engine * 0.035) * drag * quick * (1 + gears * 0.05),
    go: g.go * (1 + l.engine * 0.08) * pull * (1 - gears * 0.13),
    turn: g.turn * (1 + l.tires * 0.04) * way * (1 + loose * 0.07),
    grip:
      g.grip *
      (1 + l.tires * 0.12) *
      hold *
      bite *
      (1 - loose * 0.2) *
      (1 - height * 0.05),
    tank: 1 + l.tank * 0.28,
    stop: 1 + l.brakes * 0.2,
    tough: 1 + l.hull * 0.28,
    soften: (g.soft ?? 1) * (1 + l.springs * 0.22) * (1 + height * 0.18),
    slick: b.tires === "slick" ? 1 : 0,
    knobby: b.tires === "knobby" ? 1 : 0,
    gears,
    height,
    loose,
  }
}
export const isStock = (r: Ride) => {
  const b = builds()[r] ?? {}
  return (
    Object.values(levelsOf(r)).every((n) => n === 0) &&
    (b.tires ?? "street") === "street" &&
    (b.pipes ?? "stock") === "stock" &&
    (b.wing ?? "none") === "none"
  )
}
// Which of the bars to fill, 0 to 1, next to the best there is, and the number
// to write beside it.
export type Bar = { name: string; k: number; say: string }
export const bars = (t: Tuned): Bar[] => {
  const pct = (v: number) => Math.round(v * 100) + ""
  const put = (name: string, k: number, say?: string): Bar => ({
    name,
    k: Math.min(1, k),
    say: say ?? pct(Math.min(1, k)),
  })
  return [
    put("Top speed", t.top / 48, Math.round(t.top * 2.237) + " mph"),
    put("Pull", t.go / 24),
    put("Turning", t.turn / 3.5),
    put(t.wet || t.climb ? "Hold" : "Grip", t.grip / 16),
    put("Brakes", (t.stop * Math.min(1.4, 0.6 + t.go / 20)) / 2.6),
    t.climb
      ? put("Climb", t.climb / 14)
      : put("Boost", t.tank / 2.12, (2.6 * t.tank).toFixed(1) + " s"),
  ]
}
// ------------------------------------------------------------------- saving
const KEY = "madison-builds"
export function builds(): Partial<Record<Ride, Build>> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (v) return v
    // Before there was a workshop there was only paint.
    const old = JSON.parse(localStorage.getItem("madison-paint") ?? "{}") ?? {}
    return Object.fromEntries(
      Object.keys(old).map((k) => [k, { paint: old[k] }]),
    )
  } catch {
    return {}
  }
}
export const TUNED = "madison-tuned"
export function save(r: Ride, b: Build) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...builds(), [r]: b }))
  } catch {}
  dispatchEvent(new Event(TUNED))
}
// ------------------------------------------------------------------ dressing
const { abs, max, min, floor, round, sin, cos, PI } = Math
const red = 0xc5203a,
  cream = 0xfff1e2,
  ink = 0x1a1433,
  gold = 0xffd04a
const tops: Record<string, Bit[]> = {
  flag: [
    [0, 0, 0, 0.08, 1.9, 0.08, ink],
    [0, 1.2, -0.55, 0.05, 0.66, 1.05, red, 0.3],
    [0, 1.36, -0.4, 0.07, 0.36, 0.1, cream, 0.5],
    [0, 1.36, -0.56, 0.07, 0.22, 0.1, cream, 0.5],
    [0, 1.36, -0.72, 0.07, 0.36, 0.1, cream, 0.5],
  ],
  cone: [
    [0, 0, 0, 0.9, 0.08, 0.9, 0xff7a2c],
    [0, 0.08, 0, 0.6, 0.3, 0.6, 0xff7a2c],
    [0, 0.38, 0, 0.44, 0.2, 0.44, cream],
    [0, 0.58, 0, 0.3, 0.34, 0.3, 0xff7a2c],
  ],
  canoe: [
    [0, 0.1, 0, 0.8, 0.36, 2.2, 0x3f8a5c],
    [0, 0.16, 1.3, 0.56, 0.36, 0.5, 0x3f8a5c],
    [0, 0.16, -1.3, 0.56, 0.36, 0.5, 0x3f8a5c],
    [0, 0.46, 0, 0.5, 0.06, 2, 0x8a5238],
    [0, 0, 0.7, 0.9, 0.1, 0.1, ink],
    [0, 0, -0.7, 0.9, 0.1, 0.1, ink],
  ],
  cheese: [
    [0, 0, -0.4, 1.1, 0.8, 0.4, gold, 0.25],
    [0, 0, 0, 1, 0.58, 0.4, gold, 0.25],
    [0, 0, 0.38, 0.8, 0.36, 0.38, gold, 0.25],
    [0, 0, 0.7, 0.5, 0.18, 0.28, gold, 0.25],
    [0.56, 0.3, -0.4, 0.03, 0.22, 0.22, 0xe09a2a],
    [-0.5, 0.16, 0, 0.03, 0.2, 0.2, 0xe09a2a],
  ],
  siren: [
    [0, 0, 0, 1.3, 0.14, 0.4, ink],
    [-0.36, 0.14, 0, 0.5, 0.26, 0.34, 0xff3a50, 1],
    [0.36, 0.14, 0, 0.5, 0.26, 0.34, 0x5fa0ff, 1],
  ],
  pizza: [
    [0, 0, 0, 0.7, 0.14, 0.3, ink],
    [0, 0.14, 0, 1.1, 0.62, 0.2, cream, 0.5],
    [0, 0.2, 0.11, 0.72, 0.16, 0.03, 0xd8903a, 0.4],
    [0, 0.36, 0.11, 0.5, 0.14, 0.03, gold, 0.6],
    [0, 0.5, 0.11, 0.26, 0.14, 0.03, gold, 0.6],
    [0.1, 0.38, 0.13, 0.1, 0.08, 0.02, red, 0.5],
  ],
  tree: [
    [0, 0, 0, 0.2, 0.3, 0.2, 0x6a4430],
    [0, 0.26, 0, 1, 0.4, 1, 0x2f7a4c],
    [0, 0.62, 0, 0.74, 0.4, 0.74, 0x3a8a58],
    [0, 0.98, 0, 0.46, 0.4, 0.46, 0x48a068],
    [0, 1.36, 0, 0.2, 0.2, 0.2, gold, 1],
    [0.4, 0.4, 0.3, 0.12, 0.12, 0.12, red, 0.9],
    [-0.34, 0.76, 0.2, 0.12, 0.12, 0.12, 0x5fa0ff, 0.9],
  ],
  flamingo: [
    [0, 0, 0, 0.07, 0.7, 0.07, ink],
    [0, 0.66, -0.05, 0.46, 0.46, 0.9, 0xfb829c, 0.35],
    [0, 1, 0.4, 0.15, 0.8, 0.15, 0xfb829c, 0.35],
    [0, 1.7, 0.52, 0.22, 0.22, 0.38, 0xfb829c, 0.35],
    [0, 1.66, 0.78, 0.11, 0.15, 0.2, ink],
  ],
  dome: [
    [0, 0, 0, 1.1, 0.2, 1.1, cream],
    [0, 0.2, 0, 0.8, 0.4, 0.8, cream],
    [0, 0.6, 0, 0.96, 0.08, 0.96, 0xd8c8b8],
    [0, 0.68, 0, 0.76, 0.26, 0.76, 0xe8e4ee],
    [0, 0.94, 0, 0.5, 0.18, 0.5, 0xe8e4ee],
    [0, 1.12, 0, 0.2, 0.26, 0.2, cream],
    [0, 1.38, 0, 0.09, 0.26, 0.09, gold, 0.9],
  ],
}
tops.mastodon = [
  [0, 0, 0.1, 0.7, 0.7, 0.8, 0xe2cba0],
  [0, 0.66, 0, 0.56, 0.2, 0.6, 0xf0dcb4],
  [0, 0.3, 0.52, 0.74, 0.2, 0.06, ink],
  [0, 0, 0.56, 0.4, 0.3, 0.24, 0xcbb088],
  [0, -0.02, -0.4, 0.4, 0.3, 0.3, 0xcbb088],
  ...[-1, 1].flatMap((s): Bit[] => [
    [s * 0.26, 0.04, 0.72, 0.15, 0.15, 0.44, 0xfff4dc, 0.1],
    [s * 0.36, 0.06, 1.06, 0.14, 0.14, 0.34, 0xfff4dc, 0.1],
    [s * 0.38, 0.16, 1.32, 0.12, 0.14, 0.26, 0xfff4dc, 0.1],
    [s * 0.32, 0.3, 1.48, 0.1, 0.24, 0.12, 0xffffff, 0.2],
  ]),
]
export const topper = (id: string) => tops[id] ?? []
// Small pictures for the doors and the plate.
const art: Record<string, string> = {
  w: "#...#/#...#/#.#.#/##.##/#...#",
  bolt: "..##./.##../####./..##./.##../.#...",
  paw: ".#.#./#.#.#/.###./#####/.#.#.",
  wave: "...##..../..#..#..#/##....##.",
  heart: ".#.#./#####/#####/.###./..#..",
  skull: ".###./#.#.#/#####/.###./.#.#.",
}
const FONT: Record<string, string> = {
  A: "757755",
  B: "656556",
  C: "744447",
  D: "655556",
  E: "746447",
  I: "722227",
  J: "111157",
  K: "556655",
  L: "444447",
  M: "577755",
  N: "577755",
  O: "755557",
  P: "755744",
  R: "755665",
  S: "744117",
  U: "555557",
  W: "555775",
  Y: "555222",
  0: "755557",
  2: "711747",
  4: "555711",
  6: "744757",
  7: "711222",
  8: "755757",
}
const write = (text: string) => {
  const rows = ["", "", "", "", "", ""]
  for (const ch of text.split(""))
    for (let y = 0; y < 6; y++) {
      const v = parseInt(FONT[ch]?.[y] ?? "0", 8)
      rows[y] +=
        (ch === " "
          ? ".."
          : [4, 2, 1].map((b) => (v & b ? "#" : ".")).join("")) + "."
    }
  return rows.map((r) => r.slice(0, -1)).join("/")
}
// Lays one on a flat face: runs of squares, each a thin box.
const stencil = (
  rows: string[],
  cell: number,
  put: (across: number, up: number, wide: number) => void,
) =>
  rows.forEach((row, j) => {
    for (const m of Array.from(row.matchAll(/#+/g))) {
      const n = m[0].length
      put(
        (m.index! + n / 2 - row.length / 2) * cell,
        (rows.length - 1 - j) * cell,
        n * cell,
      )
    }
  })
// The back of it and how high things are there, worked out from the boxes.
const stern = (bits: readonly Bit[]) => {
  let z = 0
  for (const b of bits)
    if (b[3] > 0.28 && b[1] < 1.5 && b[4] > 0.12) z = min(z, b[2] - b[5] / 2)
  let top = 0.4,
    wide = 0.4
  for (const b of bits)
    if (b[2] - b[5] / 2 < z + 0.5 && b[3] > 0.5 && b[1] < 2.2) {
      top = max(top, b[1] + b[4])
      wide = max(wide, b[3])
    }
  return { z, top, wide }
}
// What paint does once it is dry.
const cured = (ink: number, finish: string | undefined): [number, number] => {
  const mix = (to: number, k: number) =>
    [16, 8, 0].reduce((v, s) => {
      const a = (ink >> s) & 255,
        b = (to >> s) & 255
      return v | (round(a + (b - a) * k) << s)
    }, 0)
  switch (finish) {
    case "matte":
      return [mix(0x5a5468, 0.26), 0]
    case "metal":
      return [mix(0xffffff, 0.2), 0.14]
    case "pearl":
      return [mix(0xffe8ff, 0.38), 0.22]
    case "glass":
      return [ink, 0.34]
  }
  return [ink, 0]
}
// What a game puts on the road: the model it brings, or the garage's, wearing whatever
// has been done to it there. `was` is the color on the model that new paint goes over.
export const fromGarage = (
  r: Ride,
  own: readonly Bit[] = garage[r].bits,
  was = garage[r].coat,
  // What it looks like until somebody has been at it.
  stock = own,
): Bit[] => {
  const b = builds()[r]
  if (!b || !unlocked(r)) return [...stock]
  const { coat } = garage[r]
  return dress(
    r,
    was === coat
      ? own
      : own.map((v): Bit => {
          const k = [...v] as unknown as Bit
          if (k[6] === was) k[6] = coat
          return k
        }),
    b,
  )
}
// A vehicle's boxes, dressed up.
// The same without its lamps, for a picture with no road to light.
export const unlit = (bits: readonly Bit[]) =>
  bits.filter((b) => (b[7] ?? 0) < 2)
export function dress(r: Ride, bits: readonly Bit[], b: Build): Bit[] {
  const spec = garage[r],
    [coat, sheen] = cured(b.paint ?? spec.coat, b.finish),
    second = b.trim ?? 0xfff1e2,
    body = bits.filter((v) => v[6] === spec.coat && !v[8] && !v[9]),
    repaint = b.paint !== undefined || (b.finish ?? "gloss") !== "gloss",
    out = bits.map((v): Bit => {
      const k = [...v] as unknown as Bit
      if (rims.has(v) && b.rims !== undefined) {
        k[6] = b.rims
        if (b.rims !== 0x8f88a0) k[7] = b.rims === 0xfff1e2 ? 0.1 : 0.6
      } else if (v[6] === spec.coat && repaint) {
        k[6] = coat
        const lit = shine[b.paint ?? 0]
        if (lit || sheen) k[7] = max(v[7] ?? 0, lit ?? 0, sheen)
      } else if (b.seat !== undefined && LEATHER.has(v[6])) k[6] = b.seat
      return k
    })
  const flat = body.filter((v) => v[3] > 0.7 && v[5] > 0.55),
    // The longest side there is to paint on.
    side = [...body].sort((p, q) => q[5] * q[4] - p[5] * p[4])[0]
  if (b.wrap === "stripes")
    for (const [x, y, z, w, h, d] of flat)
      for (const s of [-0.15, 0.15])
        out.push([x + s * w, y + h - 0.01, z, w * 0.15, 0.04, d * 0.99, second])
  if (b.wrap === "two")
    for (const [x, y, z, w, h, d] of body)
      if (h > 0.25)
        out.push([x, y - 0.005, z, w + 0.03, h * 0.45, d + 0.03, second])
  if (b.wrap === "bands")
    for (const [x, y, z, w, h, d] of flat) {
      const n = max(1, round(d / 1.1))
      for (let i = 0; i < n; i++)
        out.push([
          x,
          y - 0.005,
          z - d / 2 + ((i + 0.5) * d) / n,
          w + 0.03,
          h + 0.02,
          (d / n) * 0.36,
          second,
        ])
    }
  if (b.wrap === "checker")
    for (const [x, y, z, w, h, d] of flat) {
      const n = max(2, min(5, round(w / 0.45))),
        m = max(1, min(14, round((d / w) * n)))
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          if ((i + j) % 2)
            out.push([
              x - w / 2 + ((i + 0.5) * w) / n,
              y + h - 0.01,
              z - d / 2 + ((j + 0.5) * d) / m,
              w / n,
              0.04,
              d / m,
              second,
            ])
    }
  if (side && (b.wrap === "flames" || b.wrap === "stars")) {
    const [x, y, z, w, h, d] = side,
      n = max(5, min(12, floor(d / 0.32)))
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const u = z + d / 2 - ((i + 0.5) * d) / n,
          e = x + s * (w / 2 + 0.015)
        if (b.wrap === "stars") {
          if (i % 2) continue
          const c = y + h * (i % 4 ? 0.62 : 0.4),
            q = min(0.24, h * 0.34)
          out.push(
            [e, c - q / 6, u, 0.03, q / 3, q, second, 0.4],
            [e, c - q / 2, u, 0.03, q, q / 3, second, 0.4],
          )
          continue
        }
        // Tall at the nose, licking back to nothing.
        const k = 1 - i / n,
          tall = h * min(1, k * (i % 2 ? 1.25 : 0.7))
        out.push([e, y + h * 0.04, u, 0.03, tall * 0.94, d / n, 0xff7a2c, 0.5])
        out.push([
          e + s * 0.012,
          y + h * 0.04,
          u,
          0.03,
          tall * 0.52,
          d / n,
          gold,
          0.7,
        ])
      }
  }
  const [rx, ry, rz, k] = garage[r].roof
  for (const [x, y, z, w, h, d, c, g, t] of topper(b.topper ?? "none"))
    out.push([
      rx + x * k,
      ry + y * k,
      rz + z * k,
      w * k,
      h * k,
      d * k,
      c,
      g ?? 0,
      t ?? 0,
    ])
  // Tires: whatever each wheel has, a bit more or a bit less of it.
  if (b.tires && b.tires !== "street")
    for (const v of bits) {
      if (!rims.has(v)) continue
      const [x, y, z, w, h] = v,
        tread = h / 0.8,
        mid = y + h / 2
      if (b.tires === "knobby")
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * PI * 2
          out.push([
            x,
            mid + sin(a) * tread * 0.98 - 0.05,
            z + cos(a) * tread * 0.98,
            w + 0.04,
            0.1,
            0.1,
            0x0f0b20,
          ])
        }
      if (b.tires === "white")
        out.push(
          [
            x,
            mid - tread * 0.62,
            z,
            w - 0.02,
            tread * 1.24,
            tread * 0.9,
            cream,
          ],
          [
            x,
            mid - tread * 0.45,
            z,
            w - 0.02,
            tread * 0.9,
            tread * 1.24,
            cream,
          ],
        )
      if (b.tires === "slick" || b.tires === "wide") {
        const more = b.tires === "wide" ? 0.2 : 0.1,
          far = x + Math.sign(x) * more * 0.5
        out.push(
          [
            far,
            mid - tread,
            z,
            w + more - 0.08,
            tread * 2,
            tread * 1.4,
            0x120e24,
          ],
          [
            far,
            mid - tread * 0.7,
            z,
            w + more - 0.08,
            tread * 1.4,
            tread * 2,
            0x120e24,
          ],
          [far, y, z, w + more, h, h, b.rims ?? 0x8f88a0],
        )
      }
    }
  const end = stern(bits),
    chrome = 0xcfd2e4,
    slim = spec.kind === "bike"
  if (b.pipes === "twin")
    for (const s of [-1, 1])
      out.push(
        slim
          ? [s * 0.24, 0.42, -0.7, 0.14, 0.14, 1.1, chrome]
          : [s * end.wide * 0.3, 0.3, end.z - 0.06, 0.2, 0.18, 0.42, chrome],
        slim
          ? [s * 0.24, 0.44, -1.27, 0.09, 0.09, 0.04, 0xff8a3a, 0.8]
          : [
              s * end.wide * 0.3,
              0.34,
              end.z - 0.28,
              0.12,
              0.1,
              0.03,
              0xff8a3a,
              0.8,
            ],
      )
  if (b.pipes === "side")
    for (const s of [-1, 1])
      out.push(
        [
          s * (slim ? 0.28 : spec.wide + 0.06),
          0.3,
          -0.1,
          0.13,
          0.16,
          spec.long * 1.05,
          chrome,
        ],
        [
          s * (slim ? 0.28 : spec.wide + 0.06),
          0.27,
          -0.1 - spec.long * 0.5,
          0.18,
          0.2,
          0.3,
          0x2a2440,
        ],
      )
  if (b.pipes === "stacks")
    for (const s of [-1, 1]) {
      const x = s * (slim ? 0.2 : max(0.4, spec.wide * 0.72)),
        high = slim ? 1.1 : end.top + 1.2
      out.push(
        [x, 0.6, end.z + 0.5, 0.14, high - 0.4, 0.14, chrome],
        [x, high + 0.2, end.z + 0.46, 0.18, 0.12, 0.2, 0x2a2440],
        [x, high + 0.3, end.z + 0.46, 0.1, 0.05, 0.1, 0xff8a3a, 0.8],
      )
    }
  if (b.wing && b.wing !== "none") {
    const w = min(2.2, max(0.8, end.wide)),
      z = end.z + 0.22
    if (b.wing === "lip")
      out.push([0, end.top - 0.01, z - 0.08, w * 0.94, 0.09, 0.2, coat, sheen])
    if (b.wing === "duck")
      out.push([
        0,
        end.top - 0.04,
        z,
        w * 0.94,
        0.09,
        0.5,
        coat,
        sheen,
        0,
        -0.5,
      ])
    if (b.wing === "wing" || b.wing === "tower") {
      const up = b.wing === "tower" ? 1.05 : 0.5
      for (const s of [-1, 1])
        out.push(
          [s * w * 0.34, end.top - 0.05, z, 0.07, up, 0.22, 0x2a2440],
          [s * w * 0.55, end.top + up - 0.2, z, 0.05, 0.34, 0.6, second],
        )
      out.push([0, end.top + up - 0.05, z, w * 1.1, 0.07, 0.48, coat, sheen])
      if (b.wing === "tower")
        out.push([0, end.top + up - 0.3, z - 0.04, w * 1.06, 0.05, 0.3, second])
    }
  }
  if (b.plate && b.plate !== "none") {
    const rows = write(b.plate).split("/"),
      cell = 0.034,
      wide = rows[0].length * cell + 0.1,
      y = slim ? 0.72 : spec.wet ? 0.36 : 0.5,
      z = end.z - 0.05
    out.push(
      [0, y, z, wide, 0.32, 0.04, 0xf4f2fc, 0.1],
      [0, y - 0.02, z + 0.015, wide + 0.05, 0.36, 0.03, 0x2a2440],
    )
    // Read from behind, so it runs the other way.
    stencil(rows, cell, (u, v, w) =>
      out.push([u, y + 0.06 + v, z - 0.025, w, cell, 0.02, 0xa8243a]),
    )
  }
  if (b.decal && b.decal !== "none" && side) {
    const [x, y, z, w, h, d] = side,
      rows = (art[b.decal] ?? write(b.decal)).split("/"),
      tall = min(0.66, max(0.24, h * 0.8)),
      cell = tall / rows.length
    if (rows[0].length * cell < d * 1.1)
      for (const s of [-1, 1]) {
        const e = x + s * (max(w / 2, slim ? 0.2 : w / 2) + 0.02),
          low = y + (h - tall) / 2
        if (/^\d/.test(b.decal))
          out.push([
            x + s * (max(w / 2, slim ? 0.2 : w / 2) + 0.008),
            low - tall * 0.12,
            z,
            0.02,
            tall * 1.24,
            rows[0].length * cell + tall * 0.3,
            second,
          ])
        stencil(rows, cell, (u, v, wide) =>
          out.push([
            e,
            low + v,
            z - s * u,
            0.03,
            cell,
            wide,
            /^\d/.test(b.decal!) ? 0x1a1433 : second,
            0.12,
          ]),
        )
      }
  }
  {
    const { long, wide, wet } = garage[r]
    // Tubes along both sides, tucked up under the sills, and light that goes
    // where light would: over the road, the kerb and anybody standing near.
    if (b.glow) {
      const x = wide * (slim ? 0 : 0.97),
        y = wet ? 0.5 : 0.3
      for (const s of slim ? [0] : [-1, 1])
        out.push([
          s * x,
          y,
          0,
          slim ? 3.4 : 2.6,
          0.1,
          long * 1.7,
          b.glow,
          wet ? 7 : 5.4,
        ])
      if (!slim && !wet)
        for (const s of [-1, 1])
          out.push([s * x, y - 0.05, 0, 0.07, 0.07, long * 1.62, b.glow, 1])
    }
    // Headlights reach down the road.
    if (!wet) out.push([0, 0.9, long + 6.5, 1.3, 0.1, 7, 0xffe6bc, 7.5])
  }
  return out.filter((v) => abs(v[3]) > 0.005)
}
