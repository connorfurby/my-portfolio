"use client"
import { useEffect, useRef, useState } from "react"
import { flight } from "./flight"
import {
  EARNED,
  levelOf,
  purse,
  rankOf,
  SPENT,
  xpFor,
  type Pay,
  type Purse,
} from "./purse"

// A cheese curd, which is what everything here costs.
export const Curd = ({ size = 18 }: { size?: number }) => (
  <svg
    className="curd"
    width={size}
    height={size}
    viewBox="0 0 9 9"
    shapeRendering="crispEdges"
    aria-hidden
  >
    <path fill="#e09a2a" d="M2 1h4v1h2v2h1v3H8v1H6v1H3V8H1V6H0V3h1V2h1z" />
    <path fill="#ffd04a" d="M2 1h4v1h2v2H7v2H5v1H2V6H1V3h1z" />
    <path fill="#fff0a8" d="M2 2h2v1H3v1H2z" />
    <path fill="#e09a2a" d="M5 3h1v1H5zM3 5h1v1H3z" />
  </svg>
)
export function usePurse() {
  const [p, set] = useState<Purse>(purse)
  useEffect(() => {
    const look = () => set(purse())
    addEventListener(EARNED, look)
    addEventListener(SPENT, look)
    return () => {
      removeEventListener(EARNED, look)
      removeEventListener(SPENT, look)
    }
  }, [])
  return p
}
export function Balance() {
  const p = usePurse()
  return (
    <span className="balance" aria-label={`${p.curds} curds`}>
      <Curd /> {p.curds.toLocaleString("en-US")}
    </span>
  )
}
export function Level({ p }: { p: Purse }) {
  const n = levelOf(p.xp),
    from = xpFor(n),
    to = xpFor(n + 1)
  return (
    <div className="levelBar">
      <b>
        Level {n} <span>{rankOf(n)}</span>
      </b>
      <i aria-hidden>
        <i style={{ width: ((p.xp - from) / (to - from)) * 100 + "%" }} />
      </i>
      <small>
        {(to - p.xp).toLocaleString("en-US")} to level {n + 1}
      </small>
    </div>
  )
}
// Says what was just earned, whatever it was earned at.
export default function Payday() {
  const [list, set] = useState<(Pay & { id: number })[]>([]),
    n = useRef(0)
  useEffect(() => {
    const paid = (e: Event) => {
      const id = ++n.current,
        pay = (e as CustomEvent<Pay>).detail
      set((l) => [...l.slice(-1), { ...pay, id }])
      setTimeout(() => flight.sfx(pay.level ? "all" : "coin"), 350)
      setTimeout(
        () => set((l) => l.filter((v) => v.id !== id)),
        pay.extra.length ? 6500 : 4200,
      )
    }
    addEventListener(EARNED, paid)
    return () => removeEventListener(EARNED, paid)
  }, [])
  return (
    <div className="payday" role="status">
      {list.map((p) => (
        <div key={p.id} data-level={p.level ? true : undefined}>
          <b>
            <Curd size={27} /> +{p.curds}
          </b>
          <span>
            {p.level ? `Level ${p.level}! ${rankOf(p.level)}` : p.why}
          </span>
          {p.extra.slice(0, 3).map((x) => (
            <small key={x}>{x}</small>
          ))}
        </div>
      ))}
    </div>
  )
}
