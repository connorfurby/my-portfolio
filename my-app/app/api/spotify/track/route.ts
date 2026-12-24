import { NextResponse } from "next/server"
import { Buffer } from "node:buffer"

// Track names and artists are catalog data. They don't require a listener's
// private refresh token or depend on the availability of the dashboard.
let cached: { value: string; expires: number } | undefined
let refreshing: Promise<string | undefined> | undefined
async function authorizeCatalog() {
  const id = process.env.SPOTIFY_CLIENT_ID?.trim()
  const secret = process.env.SPOTIFY_CLIENT_SECRET?.trim()
  if (!id || !secret) return
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + Buffer.from(id + ":" + secret).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
    signal: AbortSignal.timeout(3000),
    cache: "no-store",
  })
  if (!response.ok) return
  const token: { access_token?: string; expires_in?: number } =
    await response.json()
  if (!token.access_token) return
  cached = {
    value: token.access_token,
    expires: Date.now() + Math.max(0, (token.expires_in ?? 3600) - 60) * 1000,
  }
  return cached.value
}
function catalogToken() {
  if (cached && cached.expires > Date.now()) return cached.value
  refreshing ??= authorizeCatalog().finally(() => {
    refreshing = undefined
  })
  return refreshing
}

// Only public track metadata crosses the server boundary.
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id")
  if (!id || !/^[a-zA-Z0-9]{22}$/.test(id))
    return new NextResponse(null, { status: 400 })

  const url = "https://open.spotify.com/track/" + id
  const send = (song: string, by: string, art: string) =>
    NextResponse.json(
      { song, by, art },
      {
        headers: {
          "Cache-Control": by
            ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400"
            : "public, max-age=60, s-maxage=300",
        },
      },
    )
  try {
    const token = await catalogToken()
    if (token) {
      const response = await fetch("https://api.spotify.com/v1/tracks/" + id, {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      })
      if (response.status === 401) cached = undefined
      if (response.ok) {
        const track: {
          name?: string
          artists?: { name: string }[]
          album?: { images?: { url: string }[] }
        } = await response.json()
        if (track.name)
          return send(
            track.name,
            track.artists?.map((a) => a.name).join(", ") ?? "",
            track.album?.images?.[0]?.url ?? "",
          )
      }
    }
  } catch {
    // The catalog may be unavailable. Spotify also publishes an oEmbed title.
  }
  try {
    const response = await fetch(
      "https://open.spotify.com/oembed?url=" + encodeURIComponent(url),
      {
        signal: AbortSignal.timeout(3500),
      },
    )
    if (response.ok) {
      const track = await response.json()
      if (track.title) return send(track.title, "", track.thumbnail_url ?? "")
    }
  } catch {
    // Leave Spotify's own player available even when metadata is unavailable.
  }
  return new NextResponse(null, { status: 502 })
}
