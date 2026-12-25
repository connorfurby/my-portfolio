import { NextResponse } from "next/server"
import { spotifyPlaylists } from "@/components/portfolio/data"
import { catalogGet } from "@/lib/spotifyCatalog"

// Every song on every tape, once, with which tapes it is on. The jukebox works
// out its charts, posters and mixes from this, so none of them depend on my
// account being signed in to anything.
export const maxDuration = 30
type Raw = {
  id?: string
  name?: string
  artists?: { name: string }[]
  duration_ms?: number
  album?: { images?: { url?: string }[] }
}
type Page = {
  total?: number
  items: { item?: Raw; track?: Raw }[]
}
const ids = spotifyPlaylists.map((p) => p.src.match(/playlist\/(\w+)/)?.[1])
const FIELDS =
  "total,items(item(id,name,duration_ms,artists(name),album(images(url)))," +
  "track(id,name,duration_ms,artists(name),album(images(url))))"
async function page(id: string, offset: number): Promise<Page | null> {
  for (let go = 0; go < 2; go++)
    try {
      const r = await catalogGet(
        `playlists/${id}/items?limit=50&offset=${offset}&fields=${encodeURIComponent(FIELDS)}`,
      )
      if (r?.ok) return (await r.json()) as Page
    } catch {
      /* Once more. */
    }
  return null
}
// One song: id, name, artists, milliseconds, picture, tapes it is on.
type Row = [string, string, string[], number, string, number[]]
const HOST = "https://i.scdn.co/image/"
let kept: { until: number; body: object } | undefined

export async function GET() {
  if (!kept || kept.until < Date.now()) {
    const rows = new Map<string, Row>(),
      jobs: [number, number][] = []
    let missed = 0
    const add = (tape: number, data: Page | null) => {
      if (!data) return void missed++
      for (const { item, track } of data.items) {
        const t = item ?? track
        if (!t?.id || !t.name || !t.artists?.length) continue
        const had = rows.get(t.id)
        if (had) {
          if (had[5].indexOf(tape) < 0) had[5].push(tape)
          continue
        }
        const art = t.album?.images?.slice(-2)[0]?.url ?? ""
        rows.set(t.id, [
          t.id,
          t.name,
          t.artists.map((a) => a.name),
          t.duration_ms ?? 0,
          art.startsWith(HOST) ? art.slice(HOST.length) : "",
          [tape],
        ])
      }
    }
    // The first page of each says how many more there are.
    const firsts = await Promise.all(ids.map((id) => (id ? page(id, 0) : null)))
    firsts.forEach((data, tape) => {
      add(tape, data)
      for (let at = 50; at < Math.min(data?.total ?? 0, 1500); at += 50)
        jobs.push([tape, at])
    })
    // Six at a time, in order, so the list comes out the same every time.
    for (let i = 0; i < jobs.length; i += 6) {
      const some = jobs.slice(i, i + 6)
      const got = await Promise.all(some.map(([t, at]) => page(ids[t]!, at)))
      got.forEach((data, k) => add(some[k][0], data))
    }
    if (!rows.size) return new NextResponse(null, { status: 502 })
    kept = {
      until: Date.now() + (missed ? 60_000 : 6 * 3600_000),
      body: { songs: Array.from(rows.values()), host: HOST, whole: !missed },
    }
    if (missed)
      return NextResponse.json(kept.body, {
        headers: { "Cache-Control": "public, max-age=60, s-maxage=60" },
      })
  }
  return NextResponse.json(kept.body, {
    headers: {
      "Cache-Control":
        "public, max-age=3600, s-maxage=21600, stale-while-revalidate=604800",
    },
  })
}
