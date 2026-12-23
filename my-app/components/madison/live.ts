import type { Bus, Game } from "@/lib/madison-live"
import { MAP } from "./extent"

// What is really happening in Madison, asked for twice a minute while the city
// is on screen.
export type Live = {
  game: { last: Game | null; next: Game | null } | null
  buses: Bus[] | null
}
export const live = {
  now: null as Live | null,
  // The buses that are on this map, moved along between reports.
  fleet: [] as {
    id: string
    route: string
    x: number
    z: number
    dx: number
    dz: number
  }[],
}
type Leg = { from: [number, number]; to: [number, number]; at: number }
const legs = new Map<string, Leg>(),
  EVERY = 30_000
export async function refresh() {
  const r = await fetch("/api/live")
  if (!r.ok) throw Error(String(r.status))
  const next = (await r.json()) as Live
  live.now = next
  const now = Date.now(),
    kept = new Set<string>()
  ;(next.buses ?? []).forEach((b) => {
    if (
      // No route means it is out of service, usually at the garage.
      !b.route ||
      b.x < MAP.x0 + 60 ||
      b.x > MAP.x0 + MAP.w - 60 ||
      b.z < MAP.z0 + 60 ||
      b.z > MAP.z0 + MAP.d - 60 ||
      // One that hasn't reported in five minutes is parked at the garage.
      (b.at && now / 1000 - b.at > 300)
    )
      return
    kept.add(b.id)
    const here = live.fleet.find((f) => f.id === b.id),
      far = here ? Math.hypot(b.x - here.x, b.z - here.z) : 1e9
    if (!here || far > 900) {
      const a = ((b.way ?? 270) * Math.PI) / 180,
        spot = { ...b, dx: Math.sin(a), dz: -Math.cos(a) }
      if (here) Object.assign(here, spot)
      else live.fleet.push(spot)
      legs.set(b.id, { from: [b.x, b.z], to: [b.x, b.z], at: now })
      return
    }
    here.route = b.route
    legs.set(b.id, { from: [here.x, here.z], to: [b.x, b.z], at: now })
    if (far > 12) {
      here.dx = (b.x - here.x) / far
      here.dz = (b.z - here.z) / far
    }
  })
  live.fleet = live.fleet.filter((f) => kept.has(f.id))
  dispatchEvent(new Event("live"))
}
export function drive() {
  const now = Date.now()
  live.fleet.forEach((f) => {
    const leg = legs.get(f.id)
    if (!leg) return
    const k = Math.min(1, (now - leg.at) / EVERY)
    f.x = leg.from[0] + (leg.to[0] - leg.from[0]) * k
    f.z = leg.from[1] + (leg.to[1] - leg.from[1]) * k
  })
}
// One line about the football team.
export function headline(game: Live["game"] | undefined) {
  if (!game) return null
  const { last, next } = game,
    where = (g: Game) => (g.home ? "vs " : "at ") + g.them
  if (next?.state === "in")
    return {
      top: `Wisconsin ${next.us ?? 0}, ${next.them} ${next.they ?? 0}`,
      under: next.note || "Playing right now",
      now: true,
    }
  const day = (g: Game, time: boolean) =>
    new Date(g.date).toLocaleString("en-US", {
      timeZone: "America/Chicago",
      weekday: time ? "short" : undefined,
      month: "short",
      day: "numeric",
      ...(time ? { hour: "numeric", minute: "2-digit" } : {}),
    })
  const was = last
    ? `${last.won ? "Won" : "Lost"} ${last.us}–${last.they} ${where(last)}, ${day(last, false)}`
    : ""
  if (next)
    return {
      top: "Next: " + (next.bowl ? next.them + ", " + next.bowl : where(next)),
      under: day(next, true) + (was ? ". " + was : ""),
      now: false,
    }
  return was
    ? {
        top: `Final: ${last!.us}–${last!.they} ${where(last!)}`,
        under: was,
        now: false,
      }
    : null
}
