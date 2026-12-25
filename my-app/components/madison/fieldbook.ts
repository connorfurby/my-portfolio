import { foes, type Foe } from "./invaders"
import { earn } from "./purse"

// Everybody who has turned up, and how many of each have been sent home. Kept in
// this browser.
type Entry = { n: number; met: number }
const KEY = "madison-visitors"
let book: Record<string, Entry> | null = null
const open = () => {
  if (book) return book
  book = {}
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    if (v && typeof v === "object")
      for (const k of Object.keys(v))
        if (k in foes)
          book[k] = { n: Number(v[k].n) || 0, met: Number(v[k].met) || 0 }
  } catch {}
  return book
}
let due = 0
const keep = () => {
  // A wave can be a hundred of them, so this is only written now and then.
  if (due) return
  due = window.setTimeout(flush, 1500)
}
export const flush = () => {
  if (due) clearTimeout(due)
  due = 0
  try {
    localStorage.setItem(KEY, JSON.stringify(book ?? {}))
  } catch {}
}
export const everyone = Object.keys(foes) as Foe[]
export const entry = (k: Foe): Entry => open()[k] ?? { n: 0, met: 0 }
export const steps = [1, 25, 100, 500, 2000]
export const marks = ["Met", "Bronze", "Silver", "Gold", "Legend"]
const pays = [15, 40, 90, 220, 600]
// How far along one is: nought to five. The big ones come one at a time.
export const goals = (k: Foe) =>
  foes[k].boss
    ? [1, 3, 8, 20, 50]
    : k === "goldie"
      ? [1, 5, 15, 40, 100]
      : steps
export const tier = (k: Foe) => goals(k).filter((v) => entry(k).n >= v).length
// True the first time they've ever been seen.
export function meet(k: Foe) {
  const b = open()
  if (b[k]) return false
  b[k] = { n: 0, met: Date.now() }
  keep()
  return true
}
// What it was worth, when that was the one that made a mark.
export function bagged(
  k: Foe,
): { name: string; mark: string; pay: number } | null {
  const b = open(),
    e = (b[k] ??= { n: 0, met: Date.now() })
  e.n++
  keep()
  const at = goals(k).indexOf(e.n)
  if (at < 0) return null
  earn("loose", pays[at], `${marks[at]}: ${foes[k].name}`)
  return { name: foes[k].name, mark: marks[at], pay: pays[at] }
}
export const found = () =>
  everyone.filter((k) => entry(k).n || entry(k).met).length
export const total = () => everyone.reduce((a, k) => a + entry(k).n, 0)
