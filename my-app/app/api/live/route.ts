import { NextResponse } from "next/server"
import { badgers, buses } from "@/lib/madison-live"

// The CDN keeps each answer for a few seconds, so however many people are
// looking, Metro and ESPN only hear from here now and then.
export const dynamic = "force-dynamic"
const held = <T>(get: () => Promise<T>, ms: number) => {
  let at = 0,
    value: Promise<T> | null = null
  return () => {
    if (!value || Date.now() - at > ms) {
      at = Date.now()
      value = get()
    }
    return value
  }
}
const score = held(badgers, 45_000),
  fleet = held(buses, 12_000)
export async function GET() {
  const [game, out] = await Promise.all([score(), fleet()])
  return NextResponse.json(
    { game, buses: out, at: Date.now() },
    {
      headers: {
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
      },
    },
  )
}
