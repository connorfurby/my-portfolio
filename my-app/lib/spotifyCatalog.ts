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

export async function catalogGet(resource: string) {
  const token = await catalogToken()
  if (!token) return
  const response = await fetch("https://api.spotify.com/v1/" + resource, {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  })
  if (response.status === 401) cached = undefined
  return response
}
