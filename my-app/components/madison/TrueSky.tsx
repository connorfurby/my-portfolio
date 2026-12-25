"use client"
import { useEffect } from "react"
import type { Engine } from "./engine"
import { flight, type Track } from "./flight"
import { heavens, joins, rows } from "./sky"

// Hangs the sky the way it is over Madison at some moment.
export function hangSky(engine: Engine, t: number) {
  const h = heavens(t)
  engine.sky({
    sun: h.sun,
    moon: [h.moon[0], h.moon[1], h.phase],
    dark: h.dark * 0.92,
  })
  const list = rows(h)
  // A line with one end under the ground would run off to nowhere.
  engine.stars(
    h.dark > 0.35 ? list : null,
    joins.filter(([a, b]) => list[a][1] > 0.012 && list[b][1] > 0.012),
  )
  return h
}
export const dropSky = (engine: Engine) => {
  engine.sky(null)
  engine.stars(null)
}
// Keeps it there, minute by minute. The scene stays whichever one was picked.
export default function TrueSky() {
  useEffect(() => {
    let at = 0,
      hung: Engine | null = null
    const track: Track = (engine) => {
      if (!engine || document.documentElement.dataset.sky === "held") return
      hung = engine
      const now = Date.now()
      if (now - at < 20_000) return
      at = now
      hangSky(engine, now)
    }
    const again = () => (at = 0)
    addEventListener("skyfree", again)
    flight.tracks.add(track)
    flight.wake()
    return () => {
      removeEventListener("skyfree", again)
      flight.tracks.delete(track)
      if (hung) dropSky(hung)
      flight.wake()
    }
  }, [])
  return null
}
