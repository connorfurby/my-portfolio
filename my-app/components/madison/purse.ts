import { bonus } from "./twists"
import { originals, type OriginalId } from "./originals"
import type { Graded } from "./ladder"
import { read } from "./best"
import { tally, trophies } from "./records"
import { racked } from "./prices"
import { hangers, mine } from "./wardrobe"

// One wallet for the whole city. Everything played pays into it, whatever it
// was, and everything there is to buy comes out of it: clothes, paint, engines
// and blasters. All of it is kept in this browser.
export type Purse = {
  curds: number
  xp: number
  // What has been bought, like "hat:crown", "car:monster" or "arm:rail".
  own: string[]
  // How far each thing has been improved, like "racer.engine".
  up: Record<string, number>
  // Trophies that have already paid out.
  paid: string[]
  // Today's jobs, and what counts toward them.
  day: string
  did: Record<string, number>
  modes: string[]
  claimed: number[]
}
const KEY = "madison-purse"
export const EARNED = "madison-earned",
  SPENT = "madison-spent"
export type Pay = {
  curds: number
  xp: number
  why: string
  // The level somebody has just reached, if they have.
  level?: number
  // Whatever else came with it, a line each.
  extra: string[]
}
const { floor, sqrt, max, min, round } = Math
const now = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-")
}
const none = (): Purse => ({
  curds: 0,
  xp: 0,
  own: [],
  up: {},
  paid: [],
  day: now(),
  did: {},
  modes: [],
  claimed: [],
})
let held: Purse | null = null
const keep = (p: Purse) => {
  held = p
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {}
}
// Whatever is worn when the shop first opens is theirs already.
const worn = () =>
  [mine(), ...hangers()].flatMap((l) =>
    l ? racked.map((part) => part + ":" + l[part]) : [],
  )
export function purse(): Purse {
  if (held) return roll(held)
  let was: Purse | null = null
  try {
    was = JSON.parse(localStorage.getItem(KEY) ?? "null")
  } catch {}
  if (was && typeof was.curds === "number")
    return roll((held = { ...none(), ...was }))
  // Somebody who has been here before gets paid for what they already did.
  const p = none()
  p.own = worn()
  try {
    const t = tally(),
      won = trophies(t).filter((v) => v.now >= v.goal)
    p.paid = won.map((v) => v.name)
    p.curds = min(
      4000,
      won.length * 120 + t.medals * 60 + t.doors * 4 + t.stamps * 15,
    )
    p.xp = p.curds
  } catch {}
  p.curds += 100
  keep(p)
  return p
}
// Jobs change at midnight.
const roll = (p: Purse) => {
  if (p.day === now()) return p
  keep({ ...p, day: now(), did: {}, modes: [], claimed: [] })
  return held!
}
// ------------------------------------------------------------------- levels
export const levelOf = (xp: number) => floor((sqrt(1 + xp / 20) - 1) / 2) + 1
export const xpFor = (level: number) => 80 * (level - 1) * level
const ranks: [number, string][] = [
  [1, "Freshman"],
  [4, "Sophomore"],
  [7, "Junior"],
  [10, "Senior"],
  [14, "Grad student"],
  [18, "Professor"],
  [24, "Dean"],
  [30, "Chancellor"],
]
export const rankOf = (level: number) =>
  ranks.filter(([l]) => l <= level).pop()![1]
// -------------------------------------------------------------------- jobs
type Job = { id: string; line: string; goal: number; pay: number }
const jobs: Job[] = [
  { id: "modes", line: "Play three different things", goal: 3, pay: 90 },
  { id: "podium", line: "Finish a race in the top three", goal: 1, pay: 100 },
  { id: "races", line: "Finish two races", goal: 2, pay: 90 },
  { id: "best", line: "Beat one of your own bests", goal: 1, pay: 110 },
  { id: "waves", line: "Hold off five waves", goal: 5, pay: 130 },
  { id: "zaps", line: "Zap 60 invaders", goal: 60, pay: 120 },
  { id: "earned", line: "Earn 250 curds", goal: 250, pay: 80 },
  { id: "lake", line: "Finish something on the lake", goal: 1, pay: 90 },
  { id: "air", line: "Finish something in the air", goal: 1, pay: 90 },
  { id: "arcade", line: "Play two sports", goal: 2, pay: 80 },
  {
    id: "foot",
    line: "Finish an errand or an outing on foot",
    goal: 1,
    pay: 90,
  },
]
// The same three for everybody on the same day.
export const todays = () => {
  const day = floor(
      (Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5,
    ),
    n = jobs.length,
    // Steps that share nothing with eleven never pick the same one twice.
    from = (day * 7) % n,
    by = 1 + (day % (n - 1))
  return [0, 1, 2].map((i) => jobs[(from + i * by) % n])
}
export const doneOf = (p: Purse, j: Job) =>
  min(j.goal, j.id === "modes" ? p.modes.length : (p.did[j.id] ?? 0))
// ------------------------------------------------------------------ earning
const lake =
    /^craft-(jetski|wake|ski|surf|scuba|angle|kayak|windsurf|sail)|^out-(crew|swim)$/,
  air = /^craft-(plane|jet)|^dive$/,
  cabinets =
    /^out-(kicks|saves|boot|bat|bags|lanes|drill|gridiron|jump|hoops|rally|volley|puck|hill|putt|swim|skate|climb|crew|kohl|barn|vault|pool|pong)$/
// Something finished. `mode` is what it was, and `did` is what else happened.
export function earn(
  mode: string,
  curds: number,
  why: string,
  did: Record<string, number> = {},
) {
  const p = { ...purse() },
    // Picking a curd up off the sidewalk isn't playing something.
    first = mode !== "loose" && !p.modes.includes(mode),
    extra: string[] = []
  let pay = max(0, round(curds)),
    xp = pay
  // Stars are paid for once, along with whatever they came with.
  if (did.starPay) {
    pay += did.starPay
    xp += did.starPay
    extra.push(
      `${did.stars} new ${did.stars === 1 ? "star" : "stars"}, +${did.starPay}`,
    )
  }
  p.did = { ...p.did }
  for (const k of Object.keys(did)) p.did[k] = (p.did[k] ?? 0) + did[k]
  const tick = (k: string) => (p.did[k] = (p.did[k] ?? 0) + 1)
  if (lake.test(mode)) tick("lake")
  if (air.test(mode)) tick("air")
  if (cabinets.test(mode)) tick("arcade")
  if (/^out-/.test(mode)) tick("foot")
  if (first && pay > 0) {
    p.modes = [...p.modes, mode]
    pay += 20
    extra.push("First one today, +20")
  }
  p.did.earned = (p.did.earned ?? 0) + pay
  for (const [i, j] of Array.from(todays().entries()))
    if (!p.claimed.includes(i) && doneOf(p, j) >= j.goal) {
      p.claimed = [...p.claimed, i]
      pay += j.pay
      xp += j.pay
      extra.push(`${j.line}, +${j.pay}`)
    }
  try {
    for (const t of trophies(tally()))
      if (t.now >= t.goal && !p.paid.includes(t.name)) {
        p.paid = [...p.paid, t.name]
        pay += 150
        xp += 150
        extra.push(`Trophy: ${t.name}, +150`)
      }
  } catch {}
  const was = levelOf(p.xp)
  p.xp += xp
  const level = levelOf(p.xp)
  if (level > was) {
    const gift = (level - was) * 60
    pay += gift
    extra.push(`Level ${level}, +${gift}`)
  }
  p.curds += pay
  keep(p)
  if (pay > 0)
    dispatchEvent(
      new CustomEvent<Pay>(EARNED, {
        detail: {
          curds: pay,
          xp,
          why,
          level: level > was ? level : undefined,
          extra,
        },
      }),
    )
  return pay
}
// What a middling score at each thing is, so an hour at any of them pays about
// the same.
const pars: Record<string, number> = {
  "out-climb": 160,
  "out-crew": 170,
  "out-kohl": 65,
  "out-barn": 120,
  "out-scoop": 160,
  "out-dig": 80,
  "out-vault": 620,
  "out-pool": 150,
  "out-pong": 120,
  "out-chess": 130,
  "out-checkers": 130,
  "out-four": 130,
  dive: 1500,
  royale: 48,
  "tag-teams": 110,
  "tag-flags": 100,
  "tag-free": 110,
  "tag-range": 3000,
  "defend-rush": 4500,
  "defend-show": 1650,
  "defend-zone": 1800,
  "defend-lone": 2200,
  "out-kicks": 100,
  "out-saves": 90,
  "out-boot": 45,
  "out-bat": 60,
  "out-bags": 45,
  "out-lanes": 120,
  "out-drill": 300,
  "out-jump": 500,
  "out-volley": 120,
  "out-puck": 90,
  "out-hill": 700,
  "out-putt": 170,
  "out-hoops": 65,
  "out-rally": 80,
  "out-swim": 250,
  "out-skate": 200,
  "out-tray": 800,
  "out-birds": 250,
  "out-safari": 420,
  "out-feed": 700,
  "out-geese": 40,
  "out-papers": 48,
  "out-lunch": 55,
  "out-photos": 16,
  "out-sprint": 40,
  "out-discs": 40,
  "craft-ski": 18,
  "craft-wake": 2400,
  "craft-surf": 2200,
  "craft-scuba": 2200,
  "craft-angle-pier": 500,
  "craft-angle-boat": 900,
  "craft-plane-rings": 5000,
  "craft-train-loop": 5000,
  "craft-train-short": 2500,
  "craft-sail": 1200,
}
export const starred = (g: Graded | null): Record<string, number> =>
  g?.fresh ? { stars: g.fresh, starPay: g.pay } : {}
export function finished(
  mode: string,
  score: number,
  why: string,
  fresh = false,
  // Stars they had not had before pay on top.
  graded: Graded | null = null,
) {
  if (score <= 0) return 0
  const par =
      pars[mode] ??
      originals[mode.slice(4) as OriginalId]?.stars[1] ??
      max(1, read("madison-best-" + mode) * 0.8 || score),
    pay =
      (12 + 33 * min(2.4, score / par) + (fresh ? 20 : 0)) *
      max(0.4, 1 + bonus())
  return earn(mode, pay, why, {
    ...(fresh ? { best: 1 } : {}),
    ...starred(graded),
  })
}
// ----------------------------------------------------------------- spending
export const owns = (id: string) => purse().own.includes(id)
const spent = () => dispatchEvent(new Event(SPENT))
export function buy(id: string, price: number) {
  const p = purse()
  if (p.own.includes(id)) return true
  if (p.curds < price) return false
  keep({ ...p, curds: p.curds - price, own: [...p.own, id] })
  spent()
  return true
}
// Something won rather than bought.
export function gift(id: string) {
  const p = purse()
  if (p.own.includes(id)) return
  keep({ ...p, own: [...p.own, id] })
  spent()
}
// A ticket. Nobody pays more than they have.
export function pay(price: number) {
  const p = purse(),
    gone = min(p.curds, max(0, round(price)))
  keep({ ...p, curds: p.curds - gone })
  spent()
  return gone
}
export const upped = (id: string) => purse().up[id] ?? 0
export function improve(id: string, price: number) {
  const p = purse()
  if (p.curds < price) return false
  keep({
    ...p,
    curds: p.curds - price,
    up: { ...p.up, [id]: (p.up[id] ?? 0) + 1 },
  })
  spent()
  return true
}
