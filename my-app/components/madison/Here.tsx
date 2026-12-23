"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Engine } from "./engine"
import { flight, riding, type Track } from "./flight"
import { dressed, nameOf, town, type Walker } from "./town"

// Everyone else with the city open. Each page says where it is every few
// seconds, and shows the others as people standing where they are looking from.
type Seen = Walker & { to: [number, number, number]; way: number; last: number }
type Row = {
  id: string
  at: [number, number, number]
  way: number
  look: number
  wear?: string
  waves: number
}
const TAGS = 6
export default function Here() {
  const [count, tally] = useState(0),
    [note, tell] = useState(""),
    [waved, wave] = useState(false)
  const tags = useRef<(HTMLParagraphElement | null)[]>([]),
    greet = useRef<() => void>(() => {})
  const hello = useCallback(() => {
    greet.current()
    wave(true)
    setTimeout(() => wave(false), 1600)
  }, [])
  useEffect(() => {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(6)))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(""),
      seen = new Map<string, Seen>()
    let engine: Engine | null = null,
      time = 0,
      before = 0,
      waves = 0,
      timer = 0,
      notes = 0,
      alive = true,
      rest = Date.now(),
      spot = "",
      failed = 0
    const spotNow = () => {
      // Nobody outside can see in.
      if (town.indoors) return null
      if (town.me) {
        const { x, y, z, dx, dz, look, wear } = town.me
        return { x, y, z, way: Math.atan2(dx, dz), look, wear }
      }
      const eye = flight.eye()
      if (!eye || !engine) return null
      const [x, z, u, v, high] = eye,
        ground = Math.max(0.3, engine.height(x, z))
      return {
        x,
        // Up in the air they are shown on the ground below.
        y: high - ground < 9 && high - 2.6 > ground ? high - 2.6 : ground,
        z,
        way: Math.atan2(u - x, v - z),
        look: 0,
        wear: undefined,
      }
    }
    const say = (text: string) => {
      tell(text)
      clearTimeout(notes)
      notes = window.setTimeout(() => tell(""), 5000)
    }
    async function beat() {
      clearTimeout(timer)
      const at = document.hidden || !riding() ? null : spotNow()
      if (at) {
        const now = [at.x, at.z, at.way].map((v) => v.toFixed(0)).join()
        if (now !== spot) rest = Date.now()
        spot = now
      }
      // A page left open and forgotten stops counting as a visitor.
      if (at && Date.now() - rest < 6e5) {
        try {
          const r = await fetch("/api/here", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id,
              x: at.x * 10,
              y: at.y * 10,
              z: at.z * 10,
              way: at.way * 100,
              look: at.look,
              wear: at.wear,
              waves,
            }),
          })
          if (!r.ok) throw Error()
          const { others } = (await r.json()) as { others: Row[] }
          if (!alive) return
          failed = 0
          const now = Date.now()
          others.forEach((o) => {
            const to = o.at.map((v) => v / 10) as Seen["to"],
              was = seen.get(o.id),
              way = o.way / 100
            if (!was)
              return seen.set(o.id, {
                id: o.id,
                x: to[0],
                y: to[1],
                z: to[2],
                dx: Math.sin(way),
                dz: Math.cos(way),
                pace: 0,
                look: o.look,
                wear: o.wear,
                waves: o.waves,
                hop: -9,
                to,
                way,
                last: now,
              })
            if (o.waves > was.waves) {
              was.hop = time
              say(nameOf(o.id) + " waved at you")
              flight.sfx("found")
            }
            was.waves = o.waves
            was.look = o.look
            was.wear = o.wear
            was.to = to
            was.way = way
            was.last = now
          })
          seen.forEach((s) => {
            if (!others.some((o) => o.id === s.id) && now - s.last > 9000)
              seen.delete(s.id)
          })
          tally(seen.size)
        } catch {
          failed++
        }
      }
      if (!alive || failed > 3) return
      // Company is worth checking on more often than an empty street.
      timer = window.setTimeout(beat, seen.size ? 4000 : 13000)
    }
    greet.current = () => {
      waves++
      if (town.me) town.me.hop = time
      void beat()
    }
    const track: Track = (e, leg, p) => {
      if (!e) return
      if (!engine) {
        timer = window.setTimeout(beat, 1500)
        engine = e
      }
      const now = performance.now() / 1000,
        dt = Math.min(0.1, now - before)
      before = now
      time = now
      town.others = Array.from(seen.values())
      town.others.forEach((w) => {
        const s = w as Seen,
          [x, y, z] = s.to,
          far = Math.hypot(x - s.x, z - s.z),
          k = 1 - Math.exp(-dt * (far > 60 ? 9 : 0.9))
        s.pace = far > 60 ? 0 : Math.min(9, far * 0.9)
        s.x += (x - s.x) * k
        s.y += (y - s.y) * k
        s.z += (z - s.z) * k
        const moving = far > 0.8
        s.dx = moving ? (x - s.x) / far : Math.sin(s.way)
        s.dz = moving ? (z - s.z) / far : Math.cos(s.way)
      })
      const list = town.others
        .filter((w) => !town.solid.has(w.id))
        .map((w) => dressed(w, time))
      if (town.me && leg === "roam") {
        town.me.hop = town.me.hop > time ? -9 : town.me.hop
        if (!town.solid.has(town.me.id)) list.unshift(dressed(town.me, time))
      }
      e.guests(town.only ?? town.extra.concat(list))
      // Names over the nearest few.
      const quiet = leg !== "roam" && !!e.reading(leg, p)
      let n = 0
      if (!quiet)
        town.others.forEach((w) => {
          const el = tags.current[n]
          if (!el) return
          const [x, y, far] = e.spot(w.x, w.y + 3.4, w.z, true)
          if (far < 2 || far > 75 || x < 0.03 || x > 0.97 || y < 0.1 || y > 0.9)
            return
          el.hidden = false
          const text = nameOf(w.id)
          if (el.textContent !== text) el.textContent = text
          el.style.translate =
            (x * 100).toFixed(2) + "vw " + (y * 100).toFixed(2) + "lvh"
          n++
        })
      for (; n < TAGS; n++) {
        const el = tags.current[n]
        if (el && !el.hidden) el.hidden = true
      }
    }
    const wake = () => {
      if (!document.hidden && engine) void beat()
    }
    const bye = () => {
      if (engine)
        navigator.sendBeacon("/api/here", JSON.stringify({ id, gone: true }))
    }
    flight.tracks.add(track)
    document.addEventListener("visibilitychange", wake)
    addEventListener("pagehide", bye)
    return () => {
      alive = false
      bye()
      clearTimeout(timer)
      clearTimeout(notes)
      flight.tracks.delete(track)
      document.removeEventListener("visibilitychange", wake)
      removeEventListener("pagehide", bye)
    }
  }, [])
  return (
    <div className="nearby">
      {Array.from({ length: TAGS }, (_, i) => (
        <p
          key={i}
          className="hereTag"
          hidden
          aria-hidden
          ref={(el) => {
            tags.current[i] = el
          }}
        />
      ))}
      {count > 0 && (
        <div className="hereBar" role="status">
          <span>
            <i />
            {note ||
              (count === 1 ? "1 other visitor" : count + " other visitors")}
          </span>
          <button onClick={hello} disabled={waved}>
            {waved ? "Waved" : "Wave"}
          </button>
        </div>
      )}
    </div>
  )
}
