import {
  armed,
  armLevel,
  arms,
  carried,
  carry,
  punch,
  sharp,
  type Arm,
  type Kind,
} from "./arms"
import { fitted, refit } from "./gear"
import { armRank } from "./mastery"

// Five racks of three to switch between, the ones marked as favorites, and the
// ways to go through everything on the wall.
const KEY = "madison-racks"
export type Rack = { name: string; ids: string[] }
type Kept = { on: number; list: Rack[]; loved: string[] }
export const names = [
  "Everyday",
  "Up close",
  "From far off",
  "Crowds",
  "Just for fun",
]
export function racks(): Kept {
  let v: Partial<Kept> | null = null
  try {
    v = JSON.parse(localStorage.getItem(KEY) ?? "null")
  } catch {}
  const list = names.map((name, i): Rack => {
      const r = Array.isArray(v?.list) ? v?.list[i] : undefined
      return {
        name:
          typeof r?.name === "string" && r.name ? r.name.slice(0, 18) : name,
        ids: (Array.isArray(r?.ids) ? r.ids : []).filter(
          (id) => arms.some((a) => a.id === id) && armed(id),
        ),
      }
    }),
    on = Math.min(4, Math.max(0, Number(v?.on) || 0))
  // Whatever is being carried is what's on the rack in use.
  list[on].ids = carried()
  return { on, list, loved: Array.isArray(v?.loved) ? v.loved : [] }
}
const keep = (k: Kept) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(k))
  } catch {}
  return k
}
// How it does with everything that's on it.
export const asIs = (a: Arm): Arm =>
  refit(sharp(a, armLevel(a.id)), fitted()[a.id])
const worth: ((a: Arm) => number)[] = [
  (a) => punch(a) * (0.5 + Math.min(1, a.far / 60)),
  (a) => punch(a) * (a.far < 45 ? 1.6 : 0.6) * (a.many ? 1.2 : 1),
  (a) => Math.sqrt(punch(a)) * a.far * (1 - Math.min(0.8, a.loose * 8)),
  (a) =>
    punch(a) *
    ((a.blast ?? 0) * 0.5 + (a.through ?? 0) + (a.pull ? 2 : 0) + 0.4),
  (a) => a.rare * 10 + (Math.sin(a.price * 7.3) + 1) * 14,
]
// The best three they own for what a rack is for, no two of a kind if it can help it.
export function pickFor(i: number): string[] {
  const mine = arms.filter((a) => armed(a.id)),
    best = [...mine].sort((a, b) => worth[i](asIs(b)) - worth[i](asIs(a))),
    out: Arm[] = []
  for (const a of best)
    if (out.length < 3 && !out.some((o) => o.kind === a.kind)) out.push(a)
  for (const a of best) if (out.length < 3 && !out.includes(a)) out.push(a)
  return out.map((a) => a.id)
}
export function switchTo(i: number): Kept {
  const k = racks()
  if (k.list[i].ids.length < 3) k.list[i].ids = pickFor(i)
  k.on = i
  carry(k.list[i].ids)
  return keep(k)
}
export function fill(ids: string[]): Kept {
  const k = racks()
  carry(ids)
  k.list[k.on].ids = ids
  return keep(k)
}
export function rename(name: string): Kept {
  const k = racks()
  k.list[k.on].name = name.trim().slice(0, 18) || names[k.on]
  return keep(k)
}
export function love(id: string): Kept {
  const k = racks()
  k.loved = k.loved.includes(id)
    ? k.loved.filter((v) => v !== id)
    : [...k.loved, id]
  return keep(k)
}
// ---------------------------------------------------------------- the wall
export const sorts: Record<string, [string, (a: Arm) => number]> = {
  level: ["Level", (a) => -a.level],
  rare: ["Rarity", (a) => a.rare * 1000 - a.level],
  punch: ["Damage", (a) => punch(asIs(a))],
  far: ["Reach", (a) => asIs(a).far],
  true: ["Accuracy", (a) => -asIs(a).loose],
  mag: ["Magazine", (a) => asIs(a).mag],
  rank: ["Rank", (a) => (armed(a.id) ? armRank(a.id) : -1)],
}
export const sortsOf = Object.keys(sorts)
export const sorting: Record<Kind, string> = {
  ray: "Beams",
  cone: "Sprays",
  chain: "Jumpers",
  arc: "Lobbers",
  rocket: "Rockets",
  home: "Seekers",
  disc: "Bouncers",
  orb: "Orbs",
}
