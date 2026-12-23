import { get, put } from "@vercel/blob"
import { getCache } from "@vercel/functions"
import { createHash } from "node:crypto"

// What visitors leave behind: the mural, the flamingos and the race times. Blob
// storage keeps it for good. The runtime cache sits in front, so a busy minute
// is one write to storage instead of sixty.
type Kept<T> = { value: T; tag: string; saved: number }
const memory = new Map<string, Kept<unknown>>(),
  FLUSH = 4 * 60_000,
  WEEK = 7 * 86_400
const configured = () => !!process.env.BLOB_READ_WRITE_TOKEN
async function stored<T>(name: string, empty: T): Promise<Kept<T>> {
  if (!configured())
    return (memory.get(name) as Kept<T>) ?? { value: empty, tag: "", saved: 0 }
  const got = await get(`madison/${name}.json`, {
    access: "private",
    useCache: false,
  })
  if (!got?.stream) return { value: empty, tag: "", saved: 0 }
  return {
    value: (await new Response(got.stream).json()) as T,
    tag: got.blob.etag,
    saved: Date.now(),
  }
}
async function load<T>(name: string, empty: T): Promise<Kept<T>> {
  try {
    const kept = (await getCache().get("kept-" + name)) as Kept<T> | null
    if (kept?.value) return kept
  } catch {}
  const kept = await stored(name, empty)
  await hold(name, kept)
  return kept
}
async function hold<T>(name: string, kept: Kept<T>) {
  memory.set(name, kept)
  try {
    await getCache().set("kept-" + name, kept, { ttl: WEEK })
  } catch {}
}
export const read = async <T>(name: string, empty: T) =>
  (await load(name, empty)).value
// Changes one thing. `now` writes straight through to storage, for things that
// don't happen often and shouldn't be lost.
export async function change<T>(
  name: string,
  empty: T,
  edit: (value: T) => T | null,
  now = false,
): Promise<T | null> {
  for (let turn = 0; turn < 3; turn++) {
    const kept = now ? await stored(name, empty) : await load(name, empty),
      value = edit(structuredClone(kept.value))
    if (value === null) return null
    const due = now || Date.now() - kept.saved > FLUSH
    if (!due || !configured()) {
      await hold(name, { ...kept, value })
      return value
    }
    try {
      const done = await put(`madison/${name}.json`, JSON.stringify(value), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        // Fails if somebody else got there first, and then this tries again.
        ...(kept.tag ? { ifMatch: kept.tag } : { allowOverwrite: true }),
        cacheControlMaxAge: 60,
      })
      await hold(name, { value, tag: done.etag, saved: Date.now() })
      return value
    } catch (e) {
      if (turn === 2) {
        console.error("Could not save " + name, e)
        await hold(name, { ...kept, value })
        return value
      }
      const fresh = await stored(name, empty)
      if (!now) await hold(name, { ...kept, tag: fresh.tag, saved: kept.saved })
    }
  }
  return null
}
// Counts tries by address without keeping the address: only a hash of it, mixed
// with the day, for as long as the limit runs.
export async function allowed(
  request: Request,
  what: string,
  most: number,
  seconds: number,
) {
  const from = (request.headers.get("x-forwarded-for") ?? "local").split(
      ",",
    )[0],
    slot = Math.floor(Date.now() / 1000 / seconds),
    key =
      "try-" +
      createHash("sha256")
        .update([what, slot, from.trim()].join("|"))
        .digest("hex")
        .slice(0, 24)
  return bump(key, most, seconds)
}
// The same, for everybody together: a daily ceiling on anything that costs money.
export const under = (what: string, most: number) =>
  bump(
    "day-" + what + "-" + new Date().toISOString().slice(0, 10),
    most,
    90_000,
  )
const tallies = new Map<string, number>()
async function bump(key: string, most: number, seconds: number) {
  let n = tallies.get(key) ?? 0
  try {
    n = Math.max(n, Number(await getCache().get(key)) || 0)
  } catch {}
  if (n >= most) return false
  if (tallies.size > 5000) tallies.clear()
  tallies.set(key, n + 1)
  try {
    await getCache().set(key, n + 1, { ttl: seconds })
  } catch {}
  return true
}
export async function body(request: Request, most: number) {
  const text = await request.text()
  if (text.length > most) return null
  try {
    const v = JSON.parse(text)
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null
  } catch {
    return null
  }
}
// Words other people will read: plain, short, no links, nothing foul.
const foul =
  /\b(f+u+c+k|sh+i+t|c+u+n+t|b+i+t+c+h|n+i+g+|f+a+g+|r+e+t+a+r+d|k+i+k+e|s+p+i+c\b|c+h+i+n+k|w+h+o+r+e|s+l+u+t|p+o+r+n|r+a+p+e|n+a+z+i|kys)/i
export function clean(v: unknown, most: number) {
  if (typeof v !== "string") return ""
  return v
    .normalize("NFKC")
    .replace(new RegExp("[\\p{C}<>]", "gu"), " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, most)
}
export const fine = (v: string) =>
  !foul.test(
    v
      .replace(/[^a-z0-9 ]/gi, "")
      .replace(/0/g, "o")
      .replace(/1/g, "i"),
  ) && !/https?:|www\.|\.(com|net|org|io|ru|xyz)\b/i.test(v)
export const say = (data: unknown, status = 200, keep = 0) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": keep
        ? `public, s-maxage=${keep}, stale-while-revalidate=${keep * 4}`
        : "no-store",
    },
  })
