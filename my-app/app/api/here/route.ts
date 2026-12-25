import { getCache } from "@vercel/functions"
import { NextResponse } from "next/server"

// Who has the city open right now. There is no database: everyone's last spot
// sits in Vercel's runtime cache for half a minute and then is gone. If two
// people write at once one of them is lost, and the next beat puts it back.
// Nothing here says who anybody is. The id is made up fresh for each visit.
export const dynamic = "force-dynamic"
export const runtime = "nodejs"
const KEY = "town",
  STAY = 26_000,
  MOST = 40
// Where everyone is, in tenths of a metre, which way they face, what they look
// like, how often they have waved, and when they were last heard from.
type Row = {
  id: string
  at: [number, number, number]
  way: number
  look: number
  // What they are wearing, folded up small. See wardrobe.ts.
  wear?: string
  waves: number
  seen: number
}
const whole = (v: unknown, from: number, to: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.round(Math.min(to, Math.max(from, v)))
    : null
// How many people are in town, for checking that this works.
export async function GET(request: Request) {
  // Whether something written here can be read back, which is all any of the
  // shared parts of the city rest on.
  if (new URL(request.url).searchParams.has("check")) {
    const word = String(Date.now())
    try {
      await getCache().set("check", word, { ttl: 30 })
      return NextResponse.json({
        works: (await getCache().get("check")) === word,
      })
    } catch {
      return NextResponse.json({ works: false }, { status: 503 })
    }
  }
  let rows: Row[] = []
  try {
    const known = await getCache().get(KEY)
    if (Array.isArray(known)) rows = known as Row[]
  } catch {
    return NextResponse.json({ error: "No cache" }, { status: 503 })
  }
  return NextResponse.json(
    { here: rows.filter((r) => Date.now() - r.seen < STAY).length },
    { headers: { "Cache-Control": "no-store" } },
  )
}
export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    const text = await request.text()
    if (text.length > 400) throw Error("Too long")
    body = JSON.parse(text)
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 })
  }
  const id = body?.id
  if (typeof id !== "string" || !/^[0-9a-f]{12}$/.test(id))
    return NextResponse.json({ error: "Bad id" }, { status: 400 })
  const now = Date.now(),
    cache = getCache()
  let rows: Row[] = []
  try {
    const known = await cache.get(KEY)
    if (Array.isArray(known)) rows = known as Row[]
  } catch {}
  rows = rows.filter((r) => r.id !== id && now - r.seen < STAY)
  const others = rows.slice(0, MOST)
  if (body.gone !== true) {
    const at = [body.x, body.y, body.z].map((v) => whole(v, -40000, 40000)),
      way = whole(body.way, -400, 400),
      look = whole(body.look, 0, 4),
      waves = whole(body.waves, 0, 9999)
    if (at.includes(null) || way === null || look === null || waves === null)
      return NextResponse.json({ error: "Bad spot" }, { status: 400 })
    rows.unshift({
      id,
      at: at as Row["at"],
      way,
      look,
      wear:
        typeof body.wear === "string" && /^[0-9a-zA-Z]{57}$/.test(body.wear)
          ? body.wear
          : undefined,
      waves,
      seen: now,
    })
  }
  try {
    await cache.set(KEY, rows.slice(0, MOST), { ttl: 60 })
  } catch {}
  return NextResponse.json(
    {
      others: others.map(({ id, at, way, look, wear, waves }) => ({
        id,
        at,
        way,
        look,
        wear,
        waves,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}
