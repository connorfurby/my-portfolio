"use client"
import { useEffect, useRef, useState } from "react"
import { bitsFor } from "./creatures"
import { Stars } from "./Marks"
import Turntable from "./Turntable"
import {
  beastOf,
  inSet,
  met,
  rares,
  sets,
  SPOTTED,
  wild,
  type News,
} from "./wildbook"

// The card that comes up when somebody wild has had their picture taken.
export default function Spotted() {
  const [news, tell] = useState<News | null>(null),
    timer = useRef(0)
  useEffect(() => {
    const seen = (e: Event) => {
      const n = (e as CustomEvent<News>).detail
      tell(n)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(
        () => tell(null),
        n.done ? 11000 : n.fresh ? 7500 : 2600,
      )
    }
    addEventListener(SPOTTED, seen)
    return () => {
      removeEventListener(SPOTTED, seen)
      clearTimeout(timer.current)
    }
  }, [])
  const b = news && beastOf(news.id)
  if (!news || !b) return null
  const shelf = sets.find((s) => s.id === b.set)!
  return (
    <div
      className="findCard wildCard"
      data-brief={!news.fresh || undefined}
      role="status"
      key={news.id + news.stars + news.fresh}
      style={{
        ["--tone" as string]: news.gold ? "#ffd04a" : shelf.ink,
        ["--deep" as string]: shelf.deep,
      }}
    >
      <Turntable
        bits={bitsFor(b)}
        wide={104}
        high={news.fresh ? 104 : 72}
        spin={news.fresh}
      />
      <div>
        <small style={{ color: rares[b.rare].ink }}>
          {news.fresh ? "New" : news.better ? "Better picture" : "Got it"},{" "}
          {rares[b.rare].name.toLowerCase()}
        </small>
        <b>
          {news.gold ? "Golden " + b.name.toLowerCase() : b.name}{" "}
          <Stars n={news.stars} />
        </b>
        {news.fresh && <p>{b.line}</p>}
        {news.fresh && (
          <em>
            {met(b.set)} of {inSet(b.set).length} {shelf.name.toLowerCase()},{" "}
            {news.all} of {wild.length} in all
          </em>
        )}
        {news.done && <strong>{news.done}.</strong>}
      </div>
    </div>
  )
}
