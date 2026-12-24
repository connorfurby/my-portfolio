import { NextResponse } from "next/server"
import { catalogGet } from "@/lib/spotifyCatalog"

// Only these tapes are public. A fixed image source also keeps cross-origin
// image restrictions from tainting the canvas used by the Madison scene.
const covers = new Map([
  [
    "4moPgBwt9bJWz3UgFhJTd3",
    "https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da84791621441b4f6f1854bc5b67",
  ],
  [
    "48LiOY4hhigjbcIFvzOsPd",
    "https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da8436a376451ade9650bf0a44ab",
  ],
  [
    "1mVVns1bUDQBd14TnNOu1I",
    "https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da84000c39574cdc47c39effde43",
  ],
  [
    "13rpdI6FfxWz00Tewy3oET",
    "https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da846467dc5ec9197dfcd98e62db",
  ],
  [
    "22ERbOrEj9yqv23bjjvF6d",
    "https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da840a52af52784f643349eb0e9e",
  ],
  [
    "3X0sQxZeAuKjAhhbh9ALfS",
    "https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da84e9becd9f6d67163e97750d4b",
  ],
  [
    "0SrjhscyqcEnqTtmN3JCO8",
    "https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da843661b2610c664d215a12e2fd",
  ],
  [
    "0RX9koMMo64jyG5TiDD0Fa",
    "https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da849c6b1f36252d1210fea512dc",
  ],
  [
    "1JscdfEvSbqcCvfhqPVLza",
    "https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da844bee0763a155b2d1434227ca",
  ],
])

async function cover(id: string, fallback: string) {
  // Refresh custom artwork when the owner changes the playlist cover.
  let src = fallback
  try {
    const response = await fetch(
      "https://open.spotify.com/oembed?url=" +
        encodeURIComponent("https://open.spotify.com/playlist/" + id),
      {
        cache: "no-store",
        signal: AbortSignal.timeout(1800),
      },
    )
    if (response.ok) {
      const { thumbnail_url } = await response.json()
      if (
        typeof thumbnail_url === "string" &&
        /^https:\/\/(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com)\/image\/[0-9a-f]+$/i.test(
          thumbnail_url,
        )
      )
        src = thumbnail_url
    }
  } catch {
    /* The verified cover still works if oEmbed is unavailable. */
  }
  for (const url of src === fallback ? [src] : [src, fallback]) {
    try {
      const image = await fetch(url, {
        signal: AbortSignal.timeout(4000),
        redirect: "error",
        cache: "no-store",
      })
      const type = image.headers.get("content-type")?.split(";")[0] ?? ""
      if (image.ok && ["image/jpeg", "image/png", "image/webp"].includes(type))
        return new Response(image.body, {
          headers: {
            "Content-Type": type,
            "Cache-Control":
              "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400",
          },
        })
    } catch {
      /* Try the verified image next. */
    }
  }
  return new NextResponse(null, { status: 502 })
}

type Item = {
  id?: string
  name?: string
  artists?: { name: string }[]
  duration_ms?: number
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const id = params.get("id") ?? ""
  const src = covers.get(id)
  if (!src) return new NextResponse(null, { status: 404 })
  if (params.get("cover") === "1") return cover(id, src)
  const offset = Number(params.get("offset") ?? "0")
  if (
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > 10000 ||
    offset % 50 !== 0
  )
    return new NextResponse(null, { status: 400 })
  try {
    const response = await catalogGet(
      "playlists/" + id + "/items?limit=50&offset=" + offset,
    )
    if (response?.ok) {
      const data: {
        total?: number
        next?: string | null
        items: { item?: Item; track?: Item }[]
      } = await response.json()
      const tracks = data.items.map((row) => {
        const t = row.item ?? row.track
        if (!t?.id || !t.name || !t.artists?.length) return null
        return {
          id: t.id,
          song: t.name,
          by: t.artists.map((a) => a.name).join(", "),
          ms: t.duration_ms ?? 0,
        }
      })
      const next =
        data.items.length &&
        (data.next || (data.total ?? 0) > offset + data.items.length)
          ? offset + 50
          : null
      if (next || tracks.some(Boolean))
        return NextResponse.json(
          { tracks, next },
          {
            headers: {
              "Cache-Control":
                "public, max-age=300, s-maxage=900, stale-while-revalidate=1800",
            },
          },
        )
    }
  } catch {
    /* Individual track lookups remain available. */
  }
  return new NextResponse(null, { status: 502 })
}
