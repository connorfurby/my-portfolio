import { NextResponse } from "next/server"

// Current conditions over the Capitol, from Open-Meteo. Cached for ten minutes.
const SOURCE =
  "https://api.open-meteo.com/v1/forecast?latitude=43.0747&longitude=-89.3841&current=temperature_2m,weather_code,is_day&temperature_unit=fahrenheit&timezone=America%2FChicago"
const words: [number, string][] = [
  [0, "clear"],
  [2, "some clouds"],
  [3, "overcast"],
  [48, "fog"],
  [57, "drizzle"],
  [67, "rain"],
  [77, "snow"],
  [82, "showers"],
  [86, "snow showers"],
  [99, "thunderstorm"],
]
export const revalidate = 600
export async function GET() {
  try {
    const r = await fetch(SOURCE, {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(5000),
    })
    if (!r.ok) throw Error(String(r.status))
    const { current } = (await r.json()) as {
      current: { temperature_2m: number; weather_code: number; is_day: number }
    }
    const code = current.weather_code
    return NextResponse.json({
      code,
      temp: Math.round(current.temperature_2m),
      day: current.is_day === 1,
      month: Number(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "America/Chicago",
          month: "numeric",
        }).format(new Date()),
      ),
      sky: words.find(([top]) => code <= top)?.[1] ?? "clear",
    })
  } catch {
    return NextResponse.json({ error: "Weather unavailable" }, { status: 503 })
  }
}
