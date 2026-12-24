import type { Bit } from "./engine"
import { pois } from "./atlas"

// Curds somebody dropped, all over town. New ones every day, and the same ones
// for everybody.
const KEY = "madison-loose",
  MANY = 40,
  day = () => {
    const d = new Date()
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-")
  }
export const PAY = 6
export const curd: Bit[] = [
  [0, 0, 0, 0.62, 0.42, 0.5, 0xffd04a, 0.7],
  [0.1, 0.34, 0.04, 0.4, 0.24, 0.36, 0xffe07a, 0.7],
  [-0.24, 0.08, 0.16, 0.3, 0.26, 0.34, 0xffc02a, 0.7],
]
let made = "",
  spots: [number, number][] = [],
  got = new Set<number>()
export function dropped() {
  if (made === day()) return { spots, got }
  made = day()
  let seed = 7
  for (const c of made) seed = (seed * 31 + c.charCodeAt(0)) % 233280
  const next = () => (seed = (seed * 9301 + 49297) % 233280) / 233280,
    all = pois().map((p) => p.stand ?? p.at)
  spots = Array.from({ length: MANY }, (): [number, number] => {
    const [x, z] = all[Math.floor(next() * all.length)],
      a = next() * 6.28,
      r = 5 + next() * 16
    return [x + Math.cos(a) * r, z + Math.sin(a) * r]
  })
  got = new Set()
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (v?.day === made) got = new Set(v.got)
  } catch {}
  return { spots, got }
}
export function pocket(i: number) {
  got.add(i)
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ day: made, got: Array.from(got) }),
    )
  } catch {}
  return got.size
}
