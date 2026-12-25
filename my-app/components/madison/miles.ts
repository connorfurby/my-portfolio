import { garage, type Ride } from "./rides"
import type { Upgrade } from "./tuning"

// What every vehicle has been through. Driving one teaches it things that can't
// be bought: a rank, the setup bay, and one last step for each of its parts.
const { floor, min, max, round } = Math
export type Deed = "far" | "drift" | "stops" | "air" | "boosts" | "knocks"
export type Log = Partial<Record<Deed, number>>
const KEY = "madison-miles"
export const DROVE = "madison-miles"
let book: Record<string, Log> | null = null
const open = () => {
  if (book) return book
  book = {}
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    if (v && typeof v === "object") book = v
  } catch {}
  return book!
}
export const logOf = (r: Ride): Log => open()[r] ?? {}
export function log(r: Ride, more: Log) {
  const was = logOf(r),
    now: Log = { ...was }
  let any = false
  for (const k of Object.keys(more) as Deed[])
    if (more[k]) {
      now[k] = round(((now[k] ?? 0) + more[k]!) * 10) / 10
      any = true
    }
  if (!any) return
  open()[r] = now
  try {
    localStorage.setItem(KEY, JSON.stringify(open()))
  } catch {}
  dispatchEvent(new Event(DROVE))
}
export const RANKS = 10
const worth = (l: Log) =>
  (l.far ?? 0) / 40 +
  (l.drift ?? 0) / 12 +
  (l.air ?? 0) * 3 +
  (l.stops ?? 0) * 1.5 +
  (l.boosts ?? 0)
const at = (rank: number) => 26 * (rank - 1) ** 1.7
export const rankOf = (r: Ride) => {
  const v = worth(logOf(r))
  let n = 1
  while (n < RANKS && v >= at(n + 1)) n++
  return n
}
// How far it is to the next one, 0 to 1.
export const toNext = (r: Ride) => {
  const n = rankOf(r)
  return n >= RANKS
    ? 1
    : max(0, min(1, (worth(logOf(r)) - at(n)) / (at(n + 1) - at(n))))
}
// What the setup bay needs before each of its sliders does anything.
export const SETUP = { gears: 2, height: 3, loose: 4 } as const
// The last step for each part, and what earns it.
type Ask = { deed: Deed; goal: number; line: string }
export const asks = (r: Ride, u: Upgrade): Ask => {
  const { kind, wet } = garage[r],
    road = !wet && kind !== "plane" && kind !== "lift"
  const km = (goal: number): Ask => ({
    deed: "far",
    goal: goal * 1000,
    line: `Take it ${goal} kilometers`,
  })
  if (!road) {
    const i = ["engine", "tires", "tank", "brakes", "springs", "hull"].indexOf(
      u,
    )
    return km(6 + i * 4)
  }
  switch (u) {
    case "tires":
      return { deed: "drift", goal: 1500, line: "Slide it 1,500 meters" }
    case "brakes":
      return { deed: "stops", goal: 30, line: "Stop hard from speed 30 times" }
    case "springs":
      return { deed: "air", goal: 30, line: "Spend 30 seconds off the ground" }
    case "tank":
      return { deed: "boosts", goal: 60, line: "Boost 60 times" }
    case "hull":
      return { deed: "knocks", goal: 25, line: "Live through 25 good knocks" }
  }
  return km(12)
}
export const earnedPart = (r: Ride, u: Upgrade) => {
  const a = asks(r, u)
  return (logOf(r)[a.deed] ?? 0) >= a.goal
}
export const sofar = (r: Ride, u: Upgrade) => {
  const a = asks(r, u),
    n = min(a.goal, floor(logOf(r)[a.deed] ?? 0))
  return a.deed === "far"
    ? `${(n / 1000).toFixed(1)} of ${a.goal / 1000} km`
    : `${n.toLocaleString("en-US")} of ${a.goal.toLocaleString("en-US")}`
}
