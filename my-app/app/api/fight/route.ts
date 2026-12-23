import { getCache } from "@vercel/functions"
import { body, say } from "@/lib/shared"

// The snowball fight. Everyone in it says where they are, what they threw and
// who hit them about once a second, and hears the same back about the others.
// Rounds run off the clock, so nobody has to start one.
export const dynamic = "force-dynamic"
const ROUND = 150_000,
  KEY = "fight"
type Row = {
  id: string
  team: 0 | 1
  at: number[]
  // [number, x, y, z, vx, vy, vz], newest last.
  throws: number[][]
  // How often each other player has hit this one this round.
  hits: Record<string, number>
  round: number
  seen: number
}
const list = (v: unknown, n: number, most: number) =>
  Array.isArray(v) &&
  v.length === n &&
  v.every(
    (k) => typeof k === "number" && Number.isFinite(k) && Math.abs(k) < most,
  )
export async function POST(request: Request) {
  const v = await body(request, 2500),
    now = Date.now(),
    round = Math.floor(now / ROUND)
  if (
    typeof v?.id !== "string" ||
    !/^[0-9a-f]{12}$/.test(v.id) ||
    !list(v.at, 4, 90000)
  )
    return say({ error: "Bad request" }, 400)
  const throws = (Array.isArray(v.throws) ? v.throws : [])
      .filter((t) => list(t, 7, 1e6))
      .slice(-4) as number[][],
    hits: Row["hits"] = {}
  Object.entries(v.hits && typeof v.hits === "object" ? (v.hits as object) : {})
    .slice(0, 24)
    .forEach(([k, n]) => {
      if (/^[0-9a-f]{12}$/.test(k) && Number.isInteger(n) && n > 0 && n < 200)
        hits[k] = n
    })
  let rows: Row[] = []
  const cache = getCache()
  try {
    const known = await cache.get(KEY)
    if (Array.isArray(known)) rows = known as Row[]
  } catch {}
  rows = rows.filter((r) => now - r.seen < 9000)
  const mine = rows.find((r) => r.id === v.id),
    others = rows.filter((r) => r.id !== v.id),
    red = others.filter((r) => r.team === 0).length,
    // New arrivals go wherever they are needed.
    team = mine?.team ?? (red * 2 > others.length ? 1 : 0)
  if (v.gone !== true && others.length < 24)
    others.push({
      id: v.id,
      team,
      at: v.at as number[],
      throws,
      hits,
      round,
      seen: now,
    })
  try {
    await cache.set(KEY, others, { ttl: 60 })
  } catch {}
  const score = [0, 0]
  others.forEach((r) => {
    if (r.round === round)
      score[1 - r.team] += Object.values(r.hits).reduce((a, b) => a + b, 0)
  })
  return say({
    team,
    round,
    left: ROUND - (now % ROUND),
    score,
    others: others
      .filter((r) => r.id !== v.id)
      .map(({ id, team, at, throws }) => ({ id, team, at, throws })),
  })
}
