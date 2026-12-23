"use client"
import { useEffect, useRef, useState } from "react"
import { flight, type Track } from "./flight"
import { drive, headline, live, refresh } from "./live"
import { hang, pinned, type Pin } from "./pins"

const TAGS = 4
const press: Pin = { leg: "work", sign: "Camp Randall", high: 34, early: 0.6 }
// Real buses on the streets, and the real score over the stadium.
export default function LiveCity() {
  const tags = useRef<(HTMLParagraphElement | null)[]>([]),
    board = useRef<HTMLAnchorElement>(null),
    [, turn] = useState(0)
  useEffect(() => {
    let timer = 0,
      alive = true,
      misses = 0,
      begun = false
    async function ask() {
      clearTimeout(timer)
      if (!document.hidden)
        try {
          await refresh()
          misses = 0
        } catch {
          misses++
        }
      if (alive && misses < 4) timer = window.setTimeout(ask, 30_000)
    }
    const track: Track = (engine, leg, p, opening) => {
      if (!engine) return
      if (!begun) {
        begun = true
        void ask()
      }
      drive()
      engine.buses(live.fleet)
      if (board.current) {
        const at = pinned(press, engine, leg, p, opening)
        hang(board.current, at && [0.5, Math.max(0.17, Math.min(0.3, at[1]))])
      }
      let n = 0
      if (leg === "roam" || !engine.reading(leg, p))
        live.fleet.forEach((b) => {
          const el = tags.current[n]
          if (!el) return
          const [x, y, far] = engine.spot(b.x, 5.4, b.z)
          if (
            far < 6 ||
            far > 130 ||
            x < 0.04 ||
            x > 0.96 ||
            y < 0.1 ||
            y > 0.85
          )
            return
          el.hidden = false
          const text = (b.route ? "Route " + b.route : "Metro bus") + ", live"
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
    const fresh = () => turn((n) => n + 1),
      wake = () => begun && !document.hidden && void ask()
    flight.tracks.add(track)
    addEventListener("live", fresh)
    document.addEventListener("visibilitychange", wake)
    return () => {
      alive = false
      clearTimeout(timer)
      flight.tracks.delete(track)
      removeEventListener("live", fresh)
      document.removeEventListener("visibilitychange", wake)
    }
  }, [])
  const news = headline(live.now?.game)
  return (
    <div className="liveCity">
      {Array.from({ length: TAGS }, (_, i) => (
        <p
          key={i}
          className="busTag"
          hidden
          aria-hidden
          ref={(el) => {
            tags.current[i] = el
          }}
        />
      ))}
      {news && (
        <a
          ref={board}
          hidden
          className={"realScore" + (news.now ? " on" : "")}
          href="https://www.espn.com/college-football/team/_/id/275/wisconsin-badgers"
          target="_blank"
          rel="noreferrer"
        >
          <b>{news.top}</b>
          <span>{news.under}</span>
        </a>
      )}
    </div>
  )
}
