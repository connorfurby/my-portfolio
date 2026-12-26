import type { Bit } from "./engine"
import { gearSpots } from "./hides"
import { gnomes, gnomeSets } from "./gnomes"
import { everySkin, has, kindOf, kinds, stood, take } from "./kitroom"
import { lids, lidSets, stoodUp } from "./lids"
import { eateries } from "./eateries"
import { dishes, foodSets, fruits, produce, togo } from "./larder"
import { earn } from "./purse"
import { sprigs } from "./sprigs"
import { valuables, valueSets } from "./valuables"

// What somebody has come across on foot: things that grow, gnomes, covers and
// markers, and whatever else is lying about. strewn.ts puts them in the city;
// this knows what they are and remembers which ones have been found.
export type Find = {
  id: string
  name: string
  // The collection and the part of it. See hoards.ts.
  hoard: "nature" | "gnomes" | "lids" | "gear" | "food" | "loot"
  set: string
  rare: number
  line: string
  // What the button says.
  verb: string
  bits(): Bit[]
  // How to show it on a card, when that isn't how it lies on the ground.
  shown?(): Bit[]
}
type Shelf = { id: string; name: string; ink: string; deep: string }
export const natureSets: Shelf[] = [
  { id: "fungi", name: "Fungi", ink: "#ffb48a", deep: "#5a2c20" },
  { id: "leaves", name: "Leaves", ink: "#ffcf5a", deep: "#5a4014" },
  { id: "flowers", name: "Wildflowers", ink: "#f0a0e0", deep: "#5a2450" },
  {
    id: "seeds",
    name: "Seeds, cones and bits",
    ink: "#b8d88a",
    deep: "#38501e",
  },
]
const verbs: Record<string, string> = {
  fungi: "Sketch the mushroom",
  leaves: "Pick up the leaf",
  flowers: "Sketch the flower",
  seeds: "Pick it up",
}
export const finds: Find[] = [
  ...sprigs.map((s): Find => ({
    ...s,
    hoard: "nature",
    verb: verbs[s.set],
    bits: s.bits,
  })),
  ...gnomes.map((g): Find => ({
    ...g,
    hoard: "gnomes",
    verb: "Greet the gnome",
  })),
  ...lids.map((l): Find => ({
    ...l,
    hoard: "lids",
    verb: l.set === "iron" ? "Make a rubbing" : "Read the marker",
    shown: () => stoodUp(l),
  })),
  ...[...dishes, ...produce, ...fruits].map((d): Find => ({
    id: d.id,
    name: d.name,
    hoard: "food",
    set: d.set,
    rare: d.rare,
    line: d.line,
    verb: "Take a look",
    bits: d.bits,
  })),
  ...eateries.map(([door, name, , band, ink], i): Find => ({
    id: "togo." + door,
    name,
    hoard: "food",
    set: "togo",
    rare: 1,
    line: `A bag, a box or a cup from ${name}. Good for a shelf.`,
    verb: "Take it",
    bits: () => togo(name, band, ink, i),
  })),
  ...valuables.map((v): Find => ({ ...v, hoard: "loot", verb: "Take it" })),
  ...everySkin()
    .filter((s) => gearSpots[s.id])
    .map((s): Find => ({
      id: s.id,
      name: s.name,
      hoard: "gear",
      set: s.kind,
      rare: s.rare,
      line: s.line,
      verb: `Pick up the ${kindOf(s.kind).one}`,
      bits: () => stood(s),
    })),
]
const byId = new Map(finds.map((f) => [f.id, f]))
export const findOf = (id: string) => byId.get(id)
export const shelfOf = (f: Find): Shelf =>
  (f.hoard === "nature"
    ? natureSets
    : f.hoard === "gnomes"
      ? gnomeSets
      : f.hoard === "lids"
        ? lidSets
        : f.hoard === "food"
          ? foodSets
          : f.hoard === "loot"
            ? valueSets
            : kinds
  ).find((s) => s.id === f.set)!
export const grades = [
  "",
  "Common",
  "Uncommon",
  "Rare",
  "Very rare",
  "Legendary",
]
export const PAY = [0, 6, 12, 25, 60, 150]

// ------------------------------------------------------------ what's been found
const KEY = "madison-satchel"
export const PICKED = "madison-picked"
type Bag = {
  // How many, and when the first was.
  got: Record<string, [number, number]>
  // Which spots have been picked over today.
  day: string
  bare: string[]
  sets: string[]
}
let bag_: Bag | null = null
export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}
export const satchel = (): Bag => {
  if (!bag_) {
    bag_ = { got: {}, day: today(), bare: [], sets: [] }
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
      if (v && typeof v === "object")
        bag_ = {
          got: v.got && typeof v.got === "object" ? v.got : {},
          day: String(v.day ?? ""),
          bare: Array.isArray(v.bare) ? v.bare : [],
          sets: Array.isArray(v.sets) ? v.sets : [],
        }
    } catch {}
  }
  if (bag_.day !== today()) {
    bag_.day = today()
    bag_.bare = []
  }
  return bag_
}
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(bag_))
  } catch {}
}
export const foundIt = (f: Find) => {
  if (f.hoard !== "gear") return !!satchel().got[f.id]
  const s = everySkin().find((s) => s.id === f.id)
  return !!s && has(s)
}
export const tally = (hoard: Find["hoard"], set?: string) => {
  const all = finds.filter((f) => f.hoard === hoard && (!set || f.set === set))
  return { done: all.filter(foundIt).length, of: all.length }
}
export type Picked = {
  id: string
  fresh: boolean
  n: number
  pay: number
  done: number
  of: number
  // A whole set, or a round number of gnomes, just now.
  whole: string
}
const rounds = [10, 25, 50, 75, 100]
export function pickUp(id: string, spot = ""): Picked | null {
  const f = findOf(id)
  if (!f) return null
  const b = satchel(),
    fresh = !foundIt(f),
    old = b.got[id],
    n = (old?.[0] ?? 0) + 1
  if (spot) b.bare.push(spot)
  b.got[id] = [n, old?.[1] ?? Date.now()]
  if (f.hoard === "gear") {
    const s = everySkin().find((s) => s.id === id)
    if (s) take(s)
  }
  let pay = fresh ? PAY[f.rare] : f.rare,
    whole = ""
  const set = tally(f.hoard, f.set),
    all = tally(f.hoard),
    key = f.hoard + "." + f.set
  if (
    fresh &&
    f.hoard !== "gear" &&
    set.done === set.of &&
    !b.sets.includes(key)
  ) {
    b.sets.push(key)
    whole = `That’s all of them: ${shelfOf(f).name.toLowerCase()}`
    pay += 300
  } else if (fresh && f.hoard === "gnomes" && rounds.includes(all.done)) {
    whole = `${all.done} gnomes`
    pay += all.done * 4
  }
  keep()
  earn("loose", pay, f.name)
  const news: Picked = { id, fresh, n, pay, done: set.done, of: set.of, whole }
  dispatchEvent(new CustomEvent<Picked>(PICKED, { detail: news }))
  dispatchEvent(new Event("madison-found"))
  return news
}
