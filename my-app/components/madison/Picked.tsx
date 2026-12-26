"use client"
import { useEffect, useRef, useState } from "react"
import { findOf, grades, PICKED, shelfOf, type Picked } from "./satchel"
import Turntable from "./Turntable"
import { rares } from "./wildbook"

// The card that comes up when somebody has come across something on foot.
export default function PickedCard() {
  const [news, tell] = useState<Picked | null>(null),
    timer = useRef(0)
  useEffect(() => {
    const got = (e: Event) => {
      const n = (e as CustomEvent<Picked>).detail
      tell(n)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(
        () => tell(null),
        n.whole ? 10000 : n.fresh ? 7000 : 2200,
      )
    }
    addEventListener(PICKED, got)
    return () => {
      removeEventListener(PICKED, got)
      clearTimeout(timer.current)
    }
  }, [])
  const f = news && findOf(news.id)
  if (!news || !f) return null
  const shelf = shelfOf(f)
  return (
    <div
      className="findCard wildCard"
      data-brief={!news.fresh || undefined}
      role="status"
      key={news.id + news.n}
      style={{
        ["--tone" as string]: shelf.ink,
        ["--deep" as string]: shelf.deep,
      }}
    >
      <Turntable
        bits={(f.shown ?? f.bits)()}
        wide={104}
        high={news.fresh ? 104 : 72}
        spin={news.fresh}
      />
      <div>
        <small style={{ color: rares[f.rare].ink }}>
          {news.fresh
            ? "New, " + grades[f.rare].toLowerCase()
            : f.hoard === "gnomes"
              ? "An old friend"
              : `That’s ${news.n}`}
        </small>
        <b>{f.name}</b>
        {news.fresh && <p>{f.line}</p>}
        {news.fresh && (
          <em>
            {shelf.name}: {news.done} of {news.of}
          </em>
        )}
        {news.whole && <strong>{news.whole}.</strong>}
      </div>
    </div>
  )
}
