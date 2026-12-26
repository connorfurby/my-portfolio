"use client"
import Image from "next/image"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { armOf, rarity } from "./arms"
import { racks, switchTo } from "./racks"
import type { Bit } from "./engine"
import { armRank } from "./mastery"
import { Pips } from "./Levels"
import { Keys, Way } from "./GameMenu"
import Turntable from "./Turntable"

// What a round of anything with a blaster starts from: whoever is playing,
// standing where it will happen, with everything there is to choose around them.
export type MusterMode = { id: string; name: string; line: string; bits: Bit[] }
export type MusterPlace = {
  id: string
  name: string
  // Under the name in the row of places.
  note?: ReactNode
}
const step = <T extends { id: string }>(list: T[], now: string, by: number) =>
  list[(list.findIndex((v) => v.id === now) + by + list.length) % list.length]
export default function Muster({
  modes,
  mode,
  choose,
  places,
  place,
  pick,
  title,
  line,
  stars,
  level,
  kit,
  models,
  keys,
  thumbs,
  go,
  verb,
  badge,
  extra,
  children,
}: {
  modes: MusterMode[]
  mode: string
  choose(id: string): void
  places: MusterPlace[]
  place: string
  pick(id: string): void
  title: string
  line: ReactNode
  stars?: ReactNode
  // What the ladder calls it.
  level: string
  kit: string[]
  models: Bit[][]
  keys: string
  thumbs: string
  go(): void
  verb: string
  badge?: ReactNode
  // Beside the button: the weather, for one.
  extra?: ReactNode
  children?: ReactNode
}) {
  // Which rack is in use, and what's on it once they've switched here.
  const [rack, turn] = useState(racks),
    [swapped, swap] = useState<string[] | null>(null)
  const held = swapped ?? kit
  const strip = useRef<HTMLDivElement>(null),
    list = useRef<HTMLDivElement>(null),
    now = useRef({ modes, mode, choose, places, place, pick, go })
  now.current = { modes, mode, choose, places, place, pick, go }
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (document.querySelector("dialog[open]")) return
      const on = e.target as HTMLElement,
        q = now.current
      if (on.closest?.("input,textarea,select,summary,.pips")) return
      if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        q.pick(step(q.places, q.place, e.key === "ArrowLeft" ? -1 : 1).id)
      else if (e.key === "ArrowUp" || e.key === "ArrowDown")
        q.choose(step(q.modes, q.mode, e.key === "ArrowUp" ? -1 : 1).id)
      else if (e.key === "Enter" && !on.closest?.("button,a")) q.go()
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    addEventListener("keydown", down, true)
    return () => removeEventListener("keydown", down, true)
  }, [])
  // Whatever is chosen is brought into sight, without moving the page.
  useEffect(() => {
    for (const el of [strip.current, list.current]) {
      const it = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (!el || !it) continue
      el.scrollTo({
        left: it.offsetLeft - (el.clientWidth - it.offsetWidth) / 2,
        top: it.offsetTop - (el.clientHeight - it.offsetHeight) / 2,
        behavior: "smooth",
      })
    }
  }, [mode, place])
  const many = places.length > 1
  return (
    <div className="muster" role="group" aria-label={title}>
      <header className="musterHead" key={place}>
        <h2 style={{ ["--n" as string]: title.length }}>{title}</h2>
        {stars}
        <p>{line}</p>
        {many && (
          <>
            <button
              className="musterWay"
              aria-label="Previous place"
              onClick={() => pick(step(places, place, -1).id)}
            >
              <Way back />
            </button>
            <button
              className="musterWay"
              aria-label="Next place"
              onClick={() => pick(step(places, place, 1).id)}
            >
              <Way />
            </button>
          </>
        )}
      </header>
      <div className="musterSheet">
        <div
          className="musterModes"
          ref={list}
          role="group"
          aria-label="What to play"
        >
          {modes.map((m) => (
            <button
              key={m.id}
              aria-pressed={m.id === mode}
              onClick={() => choose(m.id)}
            >
              <Turntable bits={m.bits} wide={54} high={48} />
              <span>
                <b>{m.name}</b>
                <small>{m.line}</small>
              </span>
            </button>
          ))}
        </div>
        {many && (
          <div
            className="musterPlaces"
            ref={strip}
            role="group"
            aria-label="Where"
          >
            {places.map((s) => (
              <button
                key={s.id}
                aria-pressed={s.id === place}
                onClick={() => pick(s.id)}
              >
                <Image
                  src={`/imgs/explore/s-${s.id}.webp`}
                  width={208}
                  height={117}
                  unoptimized
                  alt=""
                />
                <b>{s.name}</b>
                {s.note}
              </button>
            ))}
          </div>
        )}
        <aside className="musterSide">
          <div className="musterKit">
            <div className="musterRacks" role="group" aria-label="Your racks">
              {rack.list.map((r, i) => (
                <button
                  key={i}
                  aria-pressed={i === rack.on}
                  onClick={() => {
                    const next = switchTo(i)
                    turn(next)
                    swap(next.list[i].ids)
                  }}
                >
                  {r.name}
                </button>
              ))}
            </div>
            {held.map((id, i) => {
              const a = armOf(id)
              return (
                <button
                  key={id}
                  style={{ ["--rare" as string]: rarity[a.rare][1] }}
                  aria-label={`${a.name}, rank ${armRank(id)}. Change it in the armory`}
                  onClick={() =>
                    dispatchEvent(
                      new CustomEvent("explore", { detail: "arms" }),
                    )
                  }
                >
                  <Turntable
                    bits={(swapped ? null : models[i]) ?? a.bits}
                    wide={104}
                    high={46}
                  />
                  <span>
                    <b>{a.name}</b>
                    <small>Rank {armRank(id)}</small>
                  </span>
                </button>
              )
            })}
            <button
              className="musterArms"
              onClick={() =>
                dispatchEvent(new CustomEvent("explore", { detail: "arms" }))
              }
            >
              Open the armory
            </button>
          </div>
          <Pips id={level} />
          {children}
          {badge}
          <details>
            <summary>Controls</summary>
            <Keys id={keys} thumbs={thumbs} />
          </details>
        </aside>
      </div>
      <footer className="musterGo">
        {extra}
        <button className="main" onClick={go}>
          {verb}
        </button>
      </footer>
    </div>
  )
}
