"use client"
import { useEffect, useMemo, useReducer, useState } from "react"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { purse, SPENT } from "./purse"
import Turntable from "./Turntable"
import {
  dressedUp,
  fit,
  mineTo,
  planes,
  purchase,
  rigged,
  shelf,
  slots,
  spec,
  type Gun,
  type Heavy,
  type Plane,
  type Rigged,
  type Slot,
  type Trick,
} from "./wings"

// The hangar, on the card before a dogfight: a plane on a stand, and everything that
// can be bolted to it. Trying something on shows it. Buying it keeps it.
const most = (f: (p: Plane) => number) => Math.max(...planes.map(f))
const TOP = {
  speed: most((p) => p.speed),
  turn: most((p) => p.turn),
  armor: most((p) => p.armor),
  punch: most((p) => p.punch * 100),
}
const facts = (slot: Slot, i: { id: string }): string => {
  if (slot === "gun") {
    const g = i as Gun
    return `${Math.round(g.rate * g.at * g.hurt)} damage a second, ${g.rate * g.at < 6 ? "slow and heavy" : "quick"}${g.bend ? ", bends toward them" : ""}`
  }
  if (slot === "heavy") {
    const h = i as Heavy
    return `Carries ${h.n}${h.at > 1 ? `, ${h.at} at a time` : ""}${h.drop ? ", dropped behind" : h.chase > 2 ? ", follows them" : ""}`
  }
  if (slot === "trick") return `Ready again in ${(i as Trick).wait}s`
  return ""
}
export default function Flightline() {
  const [, again] = useReducer((n: number) => n + 1, 0),
    [slot, open] = useState<Slot>("plane"),
    [now, try_] = useState<Rigged>(rigged)
  useEffect(() => {
    addEventListener(SPENT, again)
    return () => removeEventListener(SPENT, again)
  }, [])
  const bits = useMemo<Bit[]>(() => dressedUp(now), [now]),
    s = spec(now),
    list = shelf[slot] as readonly {
      id: string
      name: string
      line: string
      price: number
    }[],
    pick = list.find((i) => i.id === now[slot])!,
    mine = mineTo(slot, pick),
    curds = purse().curds,
    take = (id: string) => {
      try_({ ...now, [slot]: id })
      const i = list.find((q) => q.id === id)!
      if (mineTo(slot, i)) {
        fit(slot, id)
        flight.sfx("grab")
      } else flight.sfx("tap")
    },
    bars: [string, number][] = [
      ["Speed", s.plane.speed / TOP.speed],
      ["Turning", s.plane.turn / TOP.turn],
      ["Armor", s.plane.armor / TOP.armor],
      ["Firepower", (s.plane.punch * 100) / TOP.punch],
    ]
  return (
    <section className="flightline">
      <div className="flightlineStand">
        <Turntable
          bits={bits}
          wide={340}
          high={190}
          spin
          label={s.plane.name}
        />
        <dl>
          {bars.map(([n, v]) => (
            <div key={n}>
              <dt>{n}</dt>
              <dd>
                <i style={{ transform: `scaleX(${v})` }} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div
        className="flightlineTabs"
        role="tablist"
        aria-label="What to change"
      >
        {slots.map(([id, name]) => (
          <button
            key={id}
            role="tab"
            aria-selected={slot === id}
            onClick={() => open(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        className="flightlineRow"
        role="group"
        aria-label={slots.find((q) => q[0] === slot)![1]}
      >
        {list.map((i) => {
          const got = mineTo(slot, i)
          return (
            <button
              key={i.id}
              aria-pressed={now[slot] === i.id}
              data-got={got}
              onClick={() => take(i.id)}
            >
              {slot === "plane" && (
                <Turntable
                  bits={dressedUp({ ...now, plane: i.id })}
                  wide={92}
                  high={54}
                />
              )}
              {slot === "paint" && (
                <span
                  className="flightlineInk"
                  style={{
                    background: `linear-gradient(100deg, ${hue((i as unknown as { tone: number }).tone, s.plane.tone)} 62%, ${hue((i as unknown as { trim: number }).trim, s.plane.trim)} 62%)`,
                  }}
                />
              )}
              <b>{i.name}</b>
              <small>{got ? "Yours" : i.price.toLocaleString("en-US")}</small>
            </button>
          )
        })}
      </div>
      <div className="flightlineSay" aria-live="polite">
        <p>
          <b>{pick.name}.</b> {pick.line} <span>{facts(slot, pick)}</span>
        </p>
        {!mine && (
          <button
            disabled={curds < pick.price}
            onClick={() => {
              if (purchase(slot, pick.id)) flight.sfx("found")
            }}
          >
            {curds < pick.price
              ? `${(pick.price - curds).toLocaleString("en-US")} curds short`
              : `Buy for ${pick.price.toLocaleString("en-US")}`}
          </button>
        )}
      </div>
    </section>
  )
}
const hue = (v: number, own: number) =>
  "#" + (v < 0 ? own : v).toString(16).padStart(6, "0")
