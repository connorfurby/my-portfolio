"use client"
import { useEffect, useRef, useState } from "react"
import {
  bitsOf,
  COLLECTED,
  inSet,
  kept,
  rares,
  shelves,
  treasureOf,
  treasures,
  type News,
} from "./treasures"
import { Turntable } from "./Workshop"

// The card that comes up when something is found: what it is, why it's worth
// having, and how the set is coming along.
export default function Finding() {
  const [news, tell] = useState<News | null>(null),
    timer = useRef(0)
  useEffect(() => {
    const found = (e: Event) => {
      const n = (e as CustomEvent<News>).detail
      tell(n)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => tell(null), n.done ? 13000 : 9500)
    }
    addEventListener(COLLECTED, found)
    return () => {
      removeEventListener(COLLECTED, found)
      clearTimeout(timer.current)
    }
  }, [])
  const t = news && treasureOf(news.id)
  if (!news || !t) return null
  const shelf = shelves.find((s) => s.id === t.set)!,
    rare = rares[t.rare],
    { got } = kept()
  return (
    <div
      className="findCard"
      role="status"
      key={t.id}
      style={{
        ["--tone" as string]: shelf.ink,
        ["--deep" as string]: shelf.deep,
      }}
    >
      <Turntable bits={bitsOf(t.id)} wide={104} high={104} spin />
      <div>
        <small style={{ color: rare.ink }}>
          {rare.name} · {shelf.name}
        </small>
        <b>{t.name}</b>
        <p>{t.fact}</p>
        <span
          className="findPips"
          aria-label={`${news.all} of ${treasures.length} found`}
        >
          {inSet(t.set).map((v) => (
            <i key={v.id} data-on={!!got[v.id]} />
          ))}
          <em>
            {news.all} of {treasures.length}
          </em>
        </span>
        {news.done && (
          <strong>
            Set complete. You won:{" "}
            {news.done.prizes.map((p) => p.name).join(" and ")}.
          </strong>
        )}
      </div>
    </div>
  )
}
