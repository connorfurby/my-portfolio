"use client"
import { useEffect, useState } from "react"
import { flight } from "./flight"
import { gliders, gotGlider, keepGlider, myGlider } from "./gliders"
import { buy } from "./purse"
import Mirror from "./Mirror"
import Turntable from "./Turntable"
import { Curd, usePurse } from "./Wallet"
import { EVENT, mine } from "./wardrobe"

// What to wear and what to hang from, before getting on the bus.
export default function Hangar() {
  const p = usePurse(),
    [at, turn] = useState(() => Math.max(0, gliders.indexOf(myGlider()))),
    [look, dress] = useState(mine),
    [on, put] = useState(() => myGlider().id),
    g = gliders[at],
    got = gotGlider(g),
    step = (by: number) => {
      const n = (at + by + gliders.length) % gliders.length
      turn(n)
      if (gotGlider(gliders[n])) {
        keepGlider(gliders[n].id)
        put(gliders[n].id)
      }
      flight.sfx("tap")
    }
  useEffect(() => {
    const again = () => dress(mine())
    addEventListener(EVENT, again)
    return () => removeEventListener(EVENT, again)
  }, [])
  return (
    <div className="hangar">
      <div className="hangarYou">
        <Mirror look={look} wide={96} high={120} />
        <button
          onClick={() =>
            dispatchEvent(new CustomEvent("explore", { detail: "wear" }))
          }
        >
          Change outfit
        </button>
      </div>
      <div className="hangarWing">
        <button aria-label="Glider before" onClick={() => step(-1)}>
          <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
            <path d="M6 0h2v9H6V8H5V7H4V6H3V5H2V4h1V3h1V2h1V1h1z" />
          </svg>
        </button>
        <Turntable bits={g.bits} wide={230} high={132} spin label={g.name} />
        <button aria-label="Next glider" onClick={() => step(1)}>
          <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
            <path d="M3 0H1v9h2V8h1V7h1V6h1V5h1V4H6V3H5V2H4V1H3z" />
          </svg>
        </button>
      </div>
      <div className="hangarTag">
        <b>{g.name}</b>
        <span>{g.line}</span>
        {got ? (
          <small>{on === g.id ? "You’re flying this one" : "Yours"}</small>
        ) : g.need ? (
          <small>
            {g.need.word}
            {g.need.goal > 1 && `, ${g.need.now()} of ${g.need.goal}`}
          </small>
        ) : (
          <button
            disabled={p.curds < g.price}
            onClick={() => {
              if (!buy("glide:" + g.id, g.price)) return
              keepGlider(g.id)
              put(g.id)
              flight.sfx("coin")
            }}
          >
            {p.curds < g.price ? "Needs" : "Buy it for"} <Curd /> {g.price}
          </button>
        )}
      </div>
    </div>
  )
}
