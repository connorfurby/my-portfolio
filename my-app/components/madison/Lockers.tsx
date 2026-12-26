"use client"

import { useEffect, useMemo, useReducer, useState } from "react"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { rarity } from "./hoards"
import { send } from "./kitbag"
import {
  earnGear,
  GEARED,
  has,
  kindOf,
  kinds,
  skinsOf,
  stood,
  use,
  using,
  way,
  type Skin,
} from "./kitroom"
import { everybody, rivalAt } from "./rivals"
import Turntable from "./Turntable"
import { dressed } from "./wardrobe"

const useGear = () => {
  const [, again] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    addEventListener(GEARED, again)
    return () => removeEventListener(GEARED, again)
  }, [])
}
// Before a game: who is waiting, and what to play them with.
export function Tonight({ game, level }: { game: string; level: number }) {
  useGear()
  const mine = kinds.filter((k) => k.games.includes(game)),
    foe = mine.find((k) => k.foes)?.foes,
    rival = foe && everybody[foe] ? rivalAt(foe, (level - 1) / 9) : null,
    body = useMemo<Bit[]>(
      () => (rival ? dressed(rival.look).flatMap((l) => l.bits) : []),
      [rival],
    )
  if (!mine.length) return null
  return (
    <section className="tonight">
      {rival && (
        <div className="tonightWho">
          <Turntable key={rival.id} bits={body} wide={72} high={92} />
          <p>
            <b>{rival.name}</b>
            <span>{rival.line}</span>
          </p>
        </div>
      )}
      {mine.map((k) => {
        const all = skinsOf(k.id),
          got = all.filter(has),
          now = using(k.id)
        return (
          <div className="tonightKit" key={k.id}>
            <h3>
              {k.name}
              <button onClick={() => send("album:gear." + now.id)}>
                {got.length} of {all.length}
              </button>
            </h3>
            <div role="group" aria-label={k.name}>
              {got.map((s) => (
                <button
                  key={s.id}
                  aria-pressed={s.id === now.id}
                  aria-label={s.name}
                  title={s.name}
                  style={{ borderColor: rarity[s.rare].ink }}
                  onClick={() => {
                    use(s)
                    flight.sfx("grab")
                  }}
                >
                  <Turntable bits={stood(s)} wide={48} high={48} />
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}
// After one: whatever turned up.
export function Loot({ game, stars }: { game: string; stars: number }) {
  const [got] = useState<Skin[]>(() => earnGear(game, stars)),
    [on, put] = useState("")
  // How close the nearest one still to come is.
  const near = useMemo(() => {
    const left = kinds
      .filter((k) => k.games.includes(game))
      .flatMap((k) => skinsOf(k.id))
      .filter((s) => !has(s) && "lsp".includes(s.how[0]))
      .map((s) => ({ s, w: way(s) }))
      .sort((a, b) => b.w.now / b.w.of - a.w.now / a.w.of)
    return left[0]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [got])
  if (!got.length && !near) return null
  return (
    <section className="loot">
      {got.map((s) => (
        <div key={s.id} style={{ borderColor: rarity[s.rare].ink }}>
          <Turntable bits={stood(s)} wide={84} high={72} spin />
          <p>
            <small>New {kindOf(s.kind).one}</small>
            <b>{s.name}</b>
          </p>
          <button
            aria-pressed={on === s.id}
            onClick={() => {
              use(s)
              put(s.id)
              flight.sfx("grab")
            }}
          >
            {on === s.id ? "Using it" : "Use it"}
          </button>
        </div>
      ))}
      {!got.length && near && (
        <p className="lootNear">
          {near.w.text} for {near.s.name}, a new {kindOf(near.s.kind).one}:{" "}
          {Math.min(near.w.now, near.w.of)} of {near.w.of}
        </p>
      )}
    </section>
  )
}
