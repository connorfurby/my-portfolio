import { NextResponse } from "next/server"

import { exchangeSpotifyCodeForTokens } from "@/lib/spotify"

// A page somebody can use on a phone: what happened, what to do, one button.
const page = (title: string, body: string, status = 200) =>
  new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>body{margin:0;padding:32px 20px;background:#16112b;color:#fff6e6;font:17px/1.5 system-ui,sans-serif}main{max-width:34rem;margin:auto}h1{font-size:24px}textarea{box-sizing:border-box;width:100%;height:7rem;padding:12px;background:#2a2148;color:#fff6e6;border:2px solid #6a5a9a;font:14px monospace}button,a.go{display:inline-block;margin:14px 0;padding:14px 20px;background:#ffc77d;color:#1a1433;border:0;font:600 17px system-ui;text-decoration:none}li{margin:8px 0}</style><main><h1>${title}</h1>${body}</main>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
      },
    },
  )
const again = `<p><a class="go" href="/api/spotify/login">Try again</a></p>`
const safe = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get("code")
  const state = url.searchParams.get("state")
  const storedState = request.headers
    .get("cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((entry) => entry.startsWith("spotify_oauth_state="))
    ?.split("=")[1]

  if (!code || !state || !storedState || state !== storedState) {
    return page(
      "That sign-in ran out",
      `<p>It only lasts ten minutes, and it has to finish in the browser it started in.</p>${again}`,
      400,
    )
  }

  try {
    const tokenPayload = await exchangeSpotifyCodeForTokens(code, url.origin)
    const refreshToken = tokenPayload.refresh_token ?? ""

    const response = refreshToken
      ? page(
          "Spotify is connected",
          `<p>Copy this. Don’t share it with anyone.</p><textarea id="t" readonly>${safe(refreshToken)}</textarea><button onclick="t.select();navigator.clipboard.writeText(t.value).then(()=>this.textContent='Copied')">Copy</button><ol><li>In Vercel, open my-portfolio, then Settings, then Environment Variables.</li><li>Edit SPOTIFY_REFRESH_TOKEN and paste it in.</li><li>Redeploy.</li></ol>`,
        )
      : page(
          "Spotify didn’t send a token",
          `<p>Remove this app under Apps in your Spotify account, then sign in again.</p>${again}`,
        )

    response.cookies.set("spotify_oauth_state", "", {
      httpOnly: true,
      sameSite: "lax",
      secure: url.protocol === "https:",
      path: "/",
      maxAge: 0,
    })

    return response
  } catch {
    return page(
      "Spotify said no",
      `<p>The code was probably used already or too old.</p>${again}`,
      500,
    )
  }
}
