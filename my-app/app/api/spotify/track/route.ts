import { NextResponse } from "next/server"
import { getSpotifyAccessToken } from "@/lib/spotify"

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
          "Cache-Control":
            "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
        },
      },
    )
  try {
    const token = await getSpotifyAccessToken()
    if (token?.access_token) {
      const response = await fetch("https://api.spotify.com/v1/tracks/" + id, {
        headers: { Authorization: "Bearer " + token.access_token },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      })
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
    // The dashboard may not be connected. Spotify also publishes an oEmbed title.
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
