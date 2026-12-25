import { count } from "./count"
import { deeds, recordOf, type Deed, type Rise, type Tab } from "./mastery"
import { arms } from "./arms"
import { earn } from "./purse"

// The Defense Corps: one rank for everything done with any blaster, a point to
// spend at every rank, orders that change by the day and the week, and a field
// manual that never quite runs out. None of it is for sale.
const { floor, max, min, round } = Math
// ------------------------------------------------------------------ training
export type Branch = "legs" | "hands" | "heart"
export const branches: { id: Branch; name: string; line: string }[] = [
  { id: "legs", name: "Runner", line: "Getting there, and getting out" },
  { id: "hands", name: "Gunner", line: "What comes out of the front" },
  { id: "heart", name: "Keeper", line: "Staying up, and holding on" },
]
export type SkillId =
  | "sprint"
  | "light"
  | "slide"
  | "slip"
  | "double"
  | "dash"
  | "hover"
  | "hands"
  | "steady"
  | "draw"
  | "crisp"
  | "crit"
  | "super"
  | "stow"
  | "last"
  | "health"
  | "scrap"
  | "regen"
  | "pockets"
  | "turret"
  | "steal"
  | "second"
export type Skill = {
  id: SkillId
  branch: Branch
  name: string
  most: number
  // Points already spent on the same branch before this opens.
  need: number
  line: (n: number) => string
}
const s = (
  branch: Branch,
  id: SkillId,
  need: number,
  most: number,
  name: string,
  line: (n: number) => string,
): Skill => ({ id, branch, name, most, need, line })
export const training: Skill[] = [
  s("legs", "sprint", 0, 3, "Hill repeats", (n) => `Run ${n * 4}% faster`),
  s(
    "legs",
    "light",
    0,
    2,
    "Light feet",
    (n) => `Move ${n * 25}% faster while aiming`,
  ),
  s("legs", "slide", 2, 2, "Long slide", (n) => `Slide ${n * 30}% further`),
  s(
    "legs",
    "slip",
    2,
    2,
    "Slippery",
    (n) => `Nothing touches you for ${(0.3 + n * 0.15).toFixed(2)} s of a dash`,
  ),
  s("legs", "double", 4, 1, "Second jump", () => "Jump again in the air"),
  s("legs", "dash", 6, 1, "Second wind", () => "Two dashes before a rest"),
  s(
    "legs",
    "hover",
    8,
    1,
    "Hang time",
    () => "Aim in the air and you barely fall",
  ),
  s(
    "hands",
    "hands",
    0,
    3,
    "Quick fingers",
    (n) => `Reload and swap ${n * 6}% faster`,
  ),
  s("hands", "steady", 0, 3, "Steady arms", (n) => `${n * 10}% less kick`),
  s("hands", "draw", 2, 2, "Quick draw", (n) => `Aim ${n * 25}% sooner`),
  s(
    "hands",
    "crisp",
    3,
    2,
    "Good timing",
    (n) => `A wider green, and perfect reloads hit ${15 + n * 5}% harder`,
  ),
  s(
    "hands",
    "crit",
    4,
    3,
    "Know where",
    (n) => `Weak spots take ${n * 8}% more`,
  ),
  s(
    "hands",
    "super",
    5,
    3,
    "Show-off",
    (n) => `Specials charge ${n * 20}% faster`,
  ),
  s(
    "hands",
    "stow",
    8,
    1,
    "Loads itself",
    () => "Blasters you aren’t holding reload in four seconds",
  ),
  s(
    "hands",
    "last",
    10,
    1,
    "Bottom of the box",
    () => "The last quarter of a magazine hits 25% harder",
  ),
  s("heart", "health", 0, 3, "Second helpings", (n) => `${n * 10} more health`),
  s(
    "heart",
    "scrap",
    0,
    3,
    "Magpie",
    (n) => `${n * 8}% more scrap from everything`,
  ),
  s(
    "heart",
    "regen",
    2,
    2,
    "Walk it off",
    (n) => `Health comes back sooner, and to ${50 + n * 12}% by itself`,
  ),
  s(
    "heart",
    "pockets",
    3,
    2,
    "Cargo pants",
    (n) => `Start with ${n} more of every grenade and snack`,
  ),
  s(
    "heart",
    "turret",
    4,
    3,
    "Shop class",
    (n) => `Turrets hit ${n * 12}% harder`,
  ),
  s(
    "heart",
    "steal",
    6,
    2,
    "Finders keepers",
    (n) => `Every fifth zap is worth ${n * 5} armor`,
  ),
  s(
    "heart",
    "second",
    9,
    1,
    "Not yet",
    () => "The first time you’d go down, you don’t",
  ),
]
export type Trained = Record<SkillId, number>
// -------------------------------------------------------------------- orders
type Tally = Partial<Record<Deed | "games" | "wins" | "specials", number>>
type Order = {
  key: keyof Tally
  goal: number
  line: (n: number) => string
}
const orders: Order[] = [
  { key: "zaps", goal: 60, line: (n) => `Zap ${n} of anything` },
  { key: "aimed", goal: 30, line: (n) => `Zap ${n} while aiming` },
  { key: "hip", goal: 30, line: (n) => `Zap ${n} without aiming` },
  { key: "weak", goal: 15, line: (n) => `Finish ${n} on a weak spot` },
  { key: "far", goal: 12, line: (n) => `Zap ${n} from past 25 meters` },
  { key: "near", goal: 20, line: (n) => `Zap ${n} from inside 7 meters` },
  { key: "crisp", goal: 6, line: (n) => `Nail ${n} perfect reloads` },
  { key: "slide", goal: 8, line: (n) => `Zap ${n} just after a dash or slide` },
  { key: "air", goal: 6, line: (n) => `Zap ${n} in mid jump` },
  { key: "many", goal: 4, line: (n) => `Zap three at once, ${n} times` },
  { key: "waves", goal: 6, line: (n) => `Get through ${n} waves` },
  { key: "specials", goal: 4, line: (n) => `Set off ${n} specials` },
  { key: "games", goal: 3, line: (n) => `Finish ${n} games with a blaster` },
  { key: "flying", goal: 10, line: (n) => `Zap ${n} that fly` },
]
export type Contract = {
  slot: string
  line: string
  goal: number
  now: number
  xp: number
  curds: number
  done: boolean
}
const day = () => {
  const d = new Date()
  return floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5)
}
// Mondays.
const week = () => floor((day() + 3) / 7)
const picked = (from: number, many: number) => {
  const n = orders.length,
    by = [1, 3, 5, 9, 11, 13][from % 6]
  return Array.from({ length: many }, (_, i) => orders[(from * 5 + i * by) % n])
}
// -------------------------------------------------------------- the manual
const tiers = [1, 4, 12, 30, 80],
  base: Record<Deed, number> = {
    zaps: 100,
    aimed: 60,
    hip: 60,
    weak: 30,
    far: 30,
    near: 40,
    flying: 25,
    many: 8,
    streak: 10,
    slide: 15,
    air: 12,
    crisp: 15,
    waves: 15,
    boss: 3,
  },
  worth = [60, 140, 300, 600, 1200]
export const TIERS = tiers.length
export const featAt = (d: Deed, tier: number) =>
  d === "streak"
    ? [10, 20, 35, 50, 75][tier]
    : base[d] * tiers[min(TIERS - 1, tier)]
// Everything done with every blaster, added up.
export const total = (d: Deed) =>
  arms.reduce((a, v) => {
    const n = recordOf(v.id).d[d] ?? 0
    return d === "streak" ? max(a, n) : a + n
  }, 0)
export const manual = () =>
  (Object.keys(deeds) as Deed[]).map((d) => {
    const now = total(d)
    let tier = 0
    while (tier < TIERS && now >= featAt(d, tier)) tier++
    const goal = featAt(d, min(tier, TIERS - 1))
    return {
      d,
      now,
      tier,
      goal,
      line: deeds[d](goal),
      xp: worth[min(tier, TIERS - 1)],
    }
  })
// ------------------------------------------------------------------ the book
type Book = {
  xp: number
  sp: Partial<Trained>
  day: number
  week: number
  // What has been done toward each order, by its place in the list.
  d: Tally
  w: Tally
  paid: string[]
  feats: Partial<Record<Deed, number>>
}
const KEY = "madison-corps"
export const CORPS = "madison-corps"
let held: Book | null = null
const fresh = (): Book => ({
  // Whatever they did before there was a corps counts.
  xp: round(arms.reduce((a, v) => a + recordOf(v.id).xp, 0)),
  sp: {},
  day: day(),
  week: week(),
  d: {},
  w: {},
  paid: [],
  feats: Object.fromEntries(manual().map((m) => [m.d, m.tier])),
})
const keep = (b: Book) => {
  held = b
  try {
    localStorage.setItem(KEY, JSON.stringify(b))
  } catch {}
  if (typeof window !== "undefined") dispatchEvent(new Event(CORPS))
}
const open = (): Book => {
  if (!held) {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
      if (v && typeof v.xp === "number") held = { ...fresh(), ...v }
    } catch {}
    held ??= fresh()
  }
  if (held.day !== day())
    held = {
      ...held,
      day: day(),
      d: {},
      paid: held.paid.filter((v) => v[0] === "w"),
    }
  if (held.week !== week())
    held = {
      ...held,
      week: week(),
      w: {},
      paid: held.paid.filter((v) => v[0] === "d"),
    }
  return held
}
// --------------------------------------------------------------------- ranks
export const TOP = 50
export const corpsAt = (rank: number) => 300 * (rank - 1) + 55 * (rank - 1) ** 2
export const corpsOf = (xp: number) => {
  let r = 1
  while (r < TOP && xp >= corpsAt(r + 1)) r++
  return r
}
// Past the last rank there is a star every so often.
export const STAR = 15_000
export const starsPast = (xp: number) =>
  max(0, floor((xp - corpsAt(TOP)) / STAR))
const titles: [number, string][] = [
  [1, "Volunteer"],
  [4, "Hall monitor"],
  [8, "Crossing guard"],
  [12, "Bike patrol"],
  [16, "Block captain"],
  [20, "Usher in chief"],
  [25, "Lake warden"],
  [30, "Marshal of State Street"],
  [36, "Keeper of the Terrace"],
  [42, "Defender of the Dome"],
  [50, "Legend of Madison"],
]
export const titleOf = (rank: number) =>
  titles.filter(([r]) => r <= rank).pop()![1]
export const nextTitle = (rank: number) => titles.find(([r]) => r > rank)
export const corps = () => {
  const b = open(),
    rank = corpsOf(b.xp),
    spent = training.reduce((a, v) => a + (b.sp[v.id] ?? 0), 0)
  return {
    xp: b.xp,
    rank,
    stars: starsPast(b.xp),
    from: corpsAt(rank),
    to: rank >= TOP ? corpsAt(TOP) + STAR : corpsAt(rank + 1),
    title: titleOf(rank),
    points: rank - 1 - spent,
    spent,
  }
}
export const trained = (): Trained => {
  const { sp } = open()
  return Object.fromEntries(
    training.map((v) => [v.id, min(v.most, sp[v.id] ?? 0)]),
  ) as Trained
}
export const inBranch = (id: Branch) => {
  const { sp } = open()
  return training
    .filter((v) => v.branch === id)
    .reduce((a, v) => a + (sp[v.id] ?? 0), 0)
}
export const canTrain = (v: Skill) =>
  corps().points > 0 &&
  (open().sp[v.id] ?? 0) < v.most &&
  inBranch(v.branch) >= v.need
export function train(id: SkillId) {
  const v = training.find((t) => t.id === id)!
  if (!canTrain(v)) return false
  const b = open()
  keep({ ...b, sp: { ...b.sp, [id]: (b.sp[id] ?? 0) + 1 } })
  return true
}
// Free, any time. Nobody gets it right the first time.
export const untrain = () => keep({ ...open(), sp: {} })
// What each order stands at.
export function contracts(): Contract[] {
  const b = open()
  return [
    ...picked(b.day, 3).map((o, i) => {
      const now = min(o.goal, b.d[o.key] ?? 0)
      return {
        slot: "d" + i,
        line: o.line(o.goal),
        goal: o.goal,
        now,
        xp: 350,
        curds: 70,
        done: b.paid.includes("d" + i),
      }
    }),
    ...picked(b.week * 3 + 1, 3).map((o, i) => {
      const goal = o.goal * 8,
        now = min(goal, b.w[o.key] ?? 0)
      return {
        slot: "w" + i,
        line: o.line(goal),
        goal,
        now,
        xp: 1600,
        curds: 260,
        done: b.paid.includes("w" + i),
      }
    }),
  ]
}
export type Report = {
  xp: number
  from: number
  to: number
  orders: string[]
  feats: string[]
  curds: number
}
// One game, written up. Call it once, after the blasters have been paid.
export function report(
  tabs: Record<string, Tab>,
  rises: Rise[],
  more: { won: boolean; specials: number },
): Report {
  const b = open(),
    did: Tally = { games: 1, wins: Number(more.won), specials: more.specials }
  for (const t of Object.values(tabs))
    for (const k of Object.keys(t.d) as Deed[])
      did[k] =
        k === "streak"
          ? max(did[k] ?? 0, t.d[k] ?? 0)
          : (did[k] ?? 0) + (t.d[k] ?? 0)
  const add = (t: Tally): Tally => {
    const out = { ...t }
    for (const k of Object.keys(did) as (keyof Tally)[])
      out[k] = (out[k] ?? 0) + (did[k] ?? 0)
    return out
  }
  held = { ...b, d: add(b.d), w: add(b.w), paid: [...b.paid] }
  let xp = round(rises.reduce((a, r) => a + r.xp, 0)),
    curds = 0
  const done: string[] = [],
    feats: string[] = []
  for (const c of contracts())
    if (!c.done && c.now >= c.goal) {
      held.paid.push(c.slot)
      done.push(c.line)
      xp += c.xp
      curds += c.curds
    }
  const now = { ...held.feats }
  for (const m of manual()) {
    for (let t = now[m.d] ?? 0; t < m.tier; t++) {
      feats.push(deeds[m.d](featAt(m.d, t)))
      xp += worth[t]
      curds += round(worth[t] / 6)
    }
    now[m.d] = m.tier
  }
  const from = corpsOf(b.xp),
    to = corpsOf(b.xp + xp)
  for (let r = from + 1; r <= to; r++) curds += 20 + r * 3
  curds += (starsPast(b.xp + xp) - starsPast(b.xp)) * 300
  keep({ ...held, feats: now, xp: b.xp + xp })
  if (to > from) count("/corps/" + to)
  if (curds) earn("loose", curds, to > from ? `Corps rank ${to}` : "Orders")
  return { xp, from, to, orders: done, feats, curds }
}
