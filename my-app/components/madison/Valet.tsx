"use client"
import { useEffect, useRef, useState } from "react"
import { X } from "./icons"
import RideStill from "./RideStill"
import { garage, rides, type Ride } from "./rides"
import {
  favorites,
  keepFavorites,
  lastRide,
  shelfOf,
  type Shelf,
} from "./stable"
import { cost, unlocked } from "./tuning"
import { Curd } from "./Wallet"

// Bring out anything from the garage, right where you are standing. One row to
// thumb through, and it never leaves free roam.
const shelves: [Shelf | "favs", string][] = [
  ["favs", "Favorites"],
  ["bikes", "Bikes"],
  ["cars", "Cars"],
  ["water", "Water"],
  ["air", "Air"],
]
const Star = ({ on }: { on: boolean }) => (
  <svg
    viewBox="0 0 9 9"
    width={18}
    height={18}
    shapeRendering="crispEdges"
    aria-hidden
  >
    <path
      fill={on ? "#ffd04a" : "#8d7fb6"}
      fillRule="evenodd"
      d={
        on
          ? "M4 0h1v2h1v1h3v1H8v1H7v1h1v3H7V8H6V7H3v1H2v1H1V6h1V5H1V4H0V3h3V2h1z"
          : "M4 0h1v2h1v1h3v1H8v1H7v1h1v3H7V8H6V7H3v1H2v1H1V6h1V5H1V4H0V3h3V2h1zM4 3v1H2v1h1v1h3V5h1V4H5V3z"
      }
    />
  </svg>
)
export default function Valet({
  now,
  wet,
  pick,
  off,
  shop,
  close,
}: {
  // What they are on, and whether there is water in reach.
  now: Ride | null
  wet: boolean
  pick: (r: Ride) => void
  off: () => void
  shop: (r?: Ride) => void
  close: () => void
}) {
  const [favs, set] = useState(favorites),
    [last] = useState(lastRide),
    [shelf, turn] = useState<Shelf | "favs">(() =>
      now ? shelfOf(now) : favorites().length ? "favs" : "bikes",
    ),
    row = useRef<HTMLDivElement>(null)
  // Owned ones first, then by price.
  const list =
    shelf === "favs"
      ? [last, ...favs.filter((r) => r !== last)]
      : rides
          .filter((r) => shelfOf(r) === shelf)
          .sort(
            (a, b) =>
              Number(unlocked(b)) - Number(unlocked(a)) || cost(a) - cost(b),
          )
  const shown = useRef(list)
  shown.current = list
  const act = useRef({ pick, shop, close })
  act.current = { pick, shop, close }
  useEffect(() => {
    row.current?.querySelector<HTMLElement>("button")?.focus({
      preventScroll: true,
    })
    const keys = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === "escape" || k === "b") {
        e.preventDefault()
        e.stopImmediatePropagation()
        return act.current.close()
      }
      if (/^[1-9]$/.test(k)) {
        const r = shown.current[Number(k) - 1]
        e.stopImmediatePropagation()
        if (r) (unlocked(r) ? act.current.pick : act.current.shop)(r)
        return
      }
      const by = { arrowright: 1, arrowleft: -1 }[k]
      if (by && row.current) {
        const all = Array.from(
            row.current.querySelectorAll<HTMLElement>("button.valetPick"),
          ),
          i = all.indexOf(document.activeElement as HTMLElement),
          to = all[(i + by + all.length) % all.length]
        to?.focus()
        to?.scrollIntoView({ inline: "center", block: "nearest" })
        e.preventDefault()
      }
      e.stopImmediatePropagation()
    }
    addEventListener("keydown", keys, true)
    return () => removeEventListener("keydown", keys, true)
  }, [])
  const star = (r: Ride) => {
    const next = favs.includes(r) ? favs.filter((v) => v !== r) : [r, ...favs]
    set(next)
    keepFavorites(next)
  }
  return (
    <div className="valet" role="dialog" aria-label="Your rides">
      <header>
        <h2>Your rides</h2>
        {now && (
          <button className="main" onClick={off}>
            Get off
          </button>
        )}
        <button onClick={() => shop()}>Garage</button>
        <button aria-label="Close" onClick={close}>
          <X size={18} />
        </button>
      </header>
      <div className="valetTabs" role="tablist" aria-label="Kinds of ride">
        {shelves.map(([id, name]) => (
          <button
            key={id}
            role="tab"
            aria-selected={shelf === id}
            onClick={() => {
              turn(id)
              row.current?.scrollTo({ left: 0 })
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="valetRow" ref={row} role="tabpanel">
        {list.map((r, i) => {
          const mine = unlocked(r),
            dry = garage[r].wet && !wet
          return (
            <div key={r} data-on={r === now || undefined}>
              <button
                className="valetPick"
                data-dry={dry || undefined}
                onClick={() => (mine ? pick(r) : shop(r))}
              >
                <RideStill ride={r} dark={!mine} />
                <b>{garage[r].name}</b>
                <small>
                  {!mine ? (
                    <>
                      <Curd size={14} /> {cost(r)}
                    </>
                  ) : r === now ? (
                    "Out now"
                  ) : dry ? (
                    "Needs water"
                  ) : shelf === "favs" && r === last ? (
                    "Last used"
                  ) : (
                    ""
                  )}
                </small>
                {i < 9 && <kbd>{i + 1}</kbd>}
              </button>
              {mine && (
                <button
                  className="valetStar"
                  aria-pressed={favs.includes(r)}
                  aria-label={
                    favs.includes(r)
                      ? `Take ${garage[r].name} off your favorites`
                      : `Add ${garage[r].name} to your favorites`
                  }
                  onClick={() => star(r)}
                >
                  <Star on={favs.includes(r)} />
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
