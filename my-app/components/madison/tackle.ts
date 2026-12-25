import { improve, upped } from "./purse"

// What a diver and somebody with a rod can spend curds on, and the log of
// everything either of them has come across.
export type Gear = {
  id: string
  name: string
  // What each step up is called, starting with what everybody begins with.
  steps: [string, string, string, string]
  line: string
}
export const dive: Gear[] = [
  {
    id: "dive.tank",
    name: "Air",
    steps: ["Nothing extra", "Pony bottle", "Single tank", "Twin tanks"],
    line: "How long you can stay under",
  },
  {
    id: "dive.fins",
    name: "Fins",
    steps: ["Pool fins", "Split fins", "Long blades", "Monofin"],
    line: "How quick you are",
  },
  {
    id: "dive.lamp",
    name: "Lamp",
    steps: ["Keychain light", "Dive torch", "Canister light", "Video lights"],
    line: "How far you can see in the dark",
  },
  {
    id: "dive.bag",
    name: "Bag",
    steps: ["Pockets", "Mesh bag", "Lift bag", "Salvage crate"],
    line: "What finds are worth, and what you keep if you black out",
  },
  {
    id: "dive.finder",
    name: "Finder",
    steps: ["Squinting", "Metal detector", "Side scan", "The old charts"],
    line: "How far off it can tell there’s something",
  },
]
export const rod: Gear[] = [
  {
    id: "rod.reel",
    name: "Reel",
    steps: ["Push button", "Spinning reel", "Baitcaster", "Musky reel"],
    line: "How fast it comes in",
  },
  {
    id: "rod.line",
    name: "Line",
    steps: ["Six pound", "Ten pound", "Braid", "Steel leader"],
    line: "How much it takes before it breaks",
  },
  {
    id: "rod.hook",
    name: "Hooks",
    steps: ["Rusty", "Sharp", "Circle", "Chemically sharp"],
    line: "How long you have to strike",
  },
  {
    id: "rod.pole",
    name: "Rod",
    steps: ["Dock rod", "Medium action", "Long caster", "Hand built"],
    line: "How far you can throw",
  },
]
export const price = (level: number) => [90, 200, 420][level] ?? 0
export const TOP_GEAR = 3
export const gear = (id: string) => Math.min(TOP_GEAR, upped(id))
export const better = (id: string) => {
  const at = gear(id)
  return at < TOP_GEAR && improve(id, price(at))
}
// ------------------------------------------------------------------- the log
const LOG = "madison-lakelog"
export type Log = {
  // How many times each animal has been seen up close.
  life: Record<string, number>
  // Every wreck and oddity swum up to.
  sites: string[]
}
export const lakeLog = (): Log => {
  try {
    const v = JSON.parse(localStorage.getItem(LOG) ?? "{}") ?? {}
    return { life: v.life ?? {}, sites: v.sites ?? [] }
  } catch {
    return { life: {}, sites: [] }
  }
}
const keep = (v: Log) => {
  try {
    localStorage.setItem(LOG, JSON.stringify(v))
  } catch {}
}
// Whether it was the first of its kind.
export const sighted = (id: string) => {
  const v = lakeLog(),
    was = v.life[id] ?? 0
  v.life[id] = was + 1
  keep(v)
  return !was
}
export const reachedSite = (id: string) => {
  const v = lakeLog()
  if (v.sites.includes(id)) return false
  v.sites.push(id)
  keep(v)
  return true
}
