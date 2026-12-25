import { arms, type Arm, type Kind } from "./arms"
import { count } from "./count"

// What somebody has done with each blaster, and what that has earned. Parts
// can't be bought: every one is won by doing something with the blaster it is
// going on. Kept in this browser.
const { floor, max, min, round } = Math
export type Deed =
  | "zaps"
  | "aimed"
  | "hip"
  | "weak"
  | "far"
  | "near"
  | "flying"
  | "many"
  | "streak"
  | "slide"
  | "air"
  | "crisp"
  | "waves"
  | "boss"
export const deeds: Record<Deed, (n: number) => string> = {
  zaps: (n) => `Zap ${n} with it`,
  aimed: (n) => `Zap ${n} while aiming`,
  hip: (n) => `Zap ${n} without aiming`,
  weak: (n) => `Finish ${n} on a weak spot`,
  far: (n) => `Zap ${n} from past 25 meters`,
  near: (n) => `Zap ${n} from inside 7 meters`,
  flying: (n) => `Zap ${n} that fly`,
  many: (n) => `Zap three at once, ${n} ${n === 1 ? "time" : "times"}`,
  streak: (n) => `Zap ${n} in a row`,
  slide: (n) => `Zap ${n} just after a dash or slide`,
  air: (n) => `Zap ${n} in mid jump`,
  crisp: (n) => `Nail ${n} perfect reloads`,
  waves: (n) => `Get through ${n} waves with it`,
  boss: (n) => `Finish ${n} ${n === 1 ? "boss" : "bosses"}`,
}
export type Record_ = {
  xp: number
  // How much of each deed has been done.
  d: Partial<Record<Deed, number>>
}
export const RANKS = 25
// How much it takes to get to a rank.
export const xpAt = (rank: number) => 45 * (rank - 1) + 11 * (rank - 1) ** 2
export const rankOf = (xp: number) => {
  let r = 1
  while (r < RANKS && xp >= xpAt(r + 1)) r++
  return r
}
const KEY = "madison-mastery"
export const GREW = "madison-mastery"
let book: Record<string, Record_> | null = null
const open = () => {
  if (book) return book
  book = {}
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    if (v && typeof v === "object") book = v as Record<string, Record_>
  } catch {}
  return book
}
export const recordOf = (id: string): Record_ => open()[id] ?? { xp: 0, d: {} }
export const armRank = (id: string) => rankOf(recordOf(id).xp)
export const did = (id: string, deed: Deed) => recordOf(id).d[deed] ?? 0
// ---------------------------------------------------------- what ranks open up
// How far it can be sharpened. Curds still pay for it.
export const sharpest = (rank: number) => min(5, floor((rank + 1) / 3))
export const nextSharp = (level: number) => level * 3 + 2
// The one thing each kind learns, half way up.
export const LEARNS = 10,
  GOLD = RANKS
export const learned: Record<Kind, [name: string, line: string]> = {
  ray: ["In the groove", "Every fifth hit in a row on the same one is double"],
  cone: ["Slow cooker", "Whatever it touches keeps cooking for three seconds"],
  chain: ["Long jump", "Jumps to two more of them, and jumps farther"],
  arc: ["Bonus pack", "Bursts into three little ones where it lands"],
  rocket: ["Second helping", "Goes off again, half as hard, a moment later"],
  home: ["The whole flock", "Every other shot brings a friend"],
  disc: ["One more bounce", "Goes on to four more before it’s done"],
  orb: ["Undertow", "Pulls everything nearby in as it bursts"],
}
export const hasLearned = (id: string) => armRank(id) >= LEARNS
// Everything a rank brings, for the list in the armory.
export const rewards = (a: Arm): { rank: number; name: string }[] =>
  [
    ...[2, 5, 8, 11, 14].map((rank, i) => ({
      rank,
      name: `Sharpening ${i + 1}`,
    })),
    { rank: 4, name: "Hot loads" },
    { rank: 7, name: "Cold loads" },
    { rank: LEARNS, name: learned[a.kind][0] },
    { rank: 13, name: "Static loads" },
    { rank: 16, name: "Drill loads" },
    { rank: 19, name: "Pop loads" },
    { rank: GOLD, name: "Solid gold" },
  ].sort((p, q) => p.rank - q.rank)
// Patterns for it, each won with the blaster that wears it. The last one takes
// all of the others.
export const skins: { deed: Deed; goal: number }[] = [
  { deed: "aimed", goal: 60 },
  { deed: "hip", goal: 60 },
  { deed: "far", goal: 40 },
  { deed: "near", goal: 60 },
  { deed: "waves", goal: 15 },
  { deed: "crisp", goal: 25 },
  { deed: "air", goal: 25 },
  { deed: "streak", goal: 40 },
  { deed: "flying", goal: 60 },
]
export const hasSkin = (id: string, i: number): boolean =>
  i < skins.length
    ? did(id, skins[i].deed) >= skins[i].goal
    : skins.every((s) => did(id, s.deed) >= s.goal)
export const skinsOf = (id: string) =>
  skins.filter((_, i) => hasSkin(id, i)).length
// ------------------------------------------------------------------ earning it
export type Tab = { xp: number; d: Partial<Record<Deed, number>> }
export type Rise = {
  id: string
  from: number
  to: number
  xp: number
  // Parts that were finished off this time, by what they asked for.
  done: string[]
}
// Adds what was done in one go of something to the book. `parts` says which
// part each deed wins, so this needn't know about them.
export function bank(
  tabs: Record<string, Tab>,
  parts: { id: string; deed: Deed; goal: number }[],
): Rise[] {
  const all = open(),
    out: Rise[] = []
  for (const id of Object.keys(tabs)) {
    const t = tabs[id],
      was = recordOf(id),
      now: Record_ = { xp: round(was.xp + t.xp), d: { ...was.d } }
    for (const k of Object.keys(t.d) as Deed[]) {
      const n = t.d[k] ?? 0
      // A streak is the longest one. The rest add up.
      now.d[k] = k === "streak" ? max(now.d[k] ?? 0, n) : (now.d[k] ?? 0) + n
    }
    all[id] = now
    const from = rankOf(was.xp),
      to = rankOf(now.xp),
      done = parts
        .filter(
          (p) =>
            (was.d[p.deed] ?? 0) < p.goal && (now.d[p.deed] ?? 0) >= p.goal,
        )
        .map((p) => p.id)
    if (t.xp || done.length) out.push({ id, from, to, xp: round(t.xp), done })
    if (to > from) count("/arm/" + id + "/" + to)
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {}
  if (typeof window !== "undefined") dispatchEvent(new Event(GREW))
  return out
}
export const mastered = () => arms.filter((a) => armRank(a.id) >= GOLD).length
