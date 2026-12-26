"use client"
import { useState } from "react"
import { armOf, punch, rarity, type Arm, type Kind } from "./arms"
import { flight } from "./flight"
import {
  asIs,
  fill,
  pickFor,
  racks,
  rename,
  sorting,
  sorts,
  sortsOf,
  switchTo,
} from "./racks"
import Turntable from "./Turntable"

export const Heart = ({ on, size = 18 }: { on: boolean; size?: number }) => (
  <svg
    viewBox="0 0 9 8"
    width={size}
    height={size}
    shapeRendering="crispEdges"
    aria-hidden
  >
    <path
      fill={on ? "#ff7a9a" : "none"}
      stroke={on ? "none" : "#cbbfe4"}
      strokeWidth={0.9}
      d="M1 0h2v1h3V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z"
    />
  </svg>
)
// The racks, and the three on the one that's in use.
export function RackBar({
  id,
  mine,
  look,
  changed,
}: {
  id: string
  mine: boolean
  look: (id: string) => void
  changed: (ids: string[]) => void
}) {
  const [k, set] = useState(racks),
    [naming, name] = useState<string | null>(null),
    [slot, aim] = useState(0),
    now = k.list[k.on],
    held = now.ids.indexOf(id)
  const put = (i: number) => {
    const next = [...now.ids],
      was = next.indexOf(id)
    if (was >= 0) next[was] = next[i]
    next[i] = id
    set(fill(next))
    changed(next)
    aim(i)
    flight.sfx("grab")
  }
  return (
    <div className="rackBar">
      <div className="rackTabs" role="group" aria-label="Your racks">
        {k.list.map((r, i) => (
          <button
            key={i}
            aria-pressed={i === k.on}
            onClick={() => {
              const next = switchTo(i)
              set(next)
              name(null)
              changed(next.list[i].ids)
              flight.sfx("click")
            }}
          >
            {r.name}
          </button>
        ))}
      </div>
      <div className="armSlots" role="group" aria-label="What you carry">
        {now.ids.map((v, i) => {
          const a = armOf(v)
          return (
            <div
              key={i}
              data-on={v === id || undefined}
              style={{ ["--rare" as string]: rarity[a.rare][1] }}
            >
              <button
                className="rackGun"
                aria-pressed={v === id}
                onClick={() => {
                  look(v)
                  aim(i)
                  flight.sfx("tap")
                }}
              >
                <Turntable bits={a.bits} wide={96} high={44} />
                <span>
                  {i + 1}. {a.name}
                </span>
              </button>
              {mine && held !== i && (
                <button className="rackPut" onClick={() => put(i)}>
                  {held >= 0 ? "Swap here" : "Put here"}
                </button>
              )}
              {held === i && (
                <em className="rackPut">
                  {slot === i ? "Up now" : "On the rack"}
                </em>
              )}
            </div>
          )
        })}
      </div>
      <div className="rackTools">
        {naming === null ? (
          <button onClick={() => name(now.name)}>Rename</button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              set(rename(naming))
              name(null)
            }}
          >
            <input
              autoFocus
              maxLength={18}
              value={naming}
              aria-label="What to call this rack"
              onChange={(e) => name(e.target.value)}
              onBlur={() => {
                set(rename(naming))
                name(null)
              }}
            />
          </form>
        )}
        <button
          onClick={() => {
            const next = fill(pickFor(k.on))
            set(next)
            changed(next.list[next.on].ids)
            flight.sfx("found")
          }}
        >
          Pick my best three
        </button>
      </div>
    </div>
  )
}
export type Wall = {
  kind: Kind | ""
  own: "all" | "mine" | "left" | "loved"
  by: string
}
export const plainWall: Wall = { kind: "", own: "all", by: "level" }
export const onWall = (
  list: Arm[],
  w: Wall,
  have: (id: string) => boolean,
  loved: string[],
) =>
  list
    .filter(
      (a) =>
        (!w.kind || a.kind === w.kind) &&
        (w.own === "all" ||
          (w.own === "loved"
            ? loved.includes(a.id)
            : have(a.id) === (w.own === "mine"))),
    )
    .map((a) => [sorts[w.by][1](a), a] as const)
    .sort((a, b) => b[0] - a[0])
    .map((v) => v[1])
export function WallBar({
  w,
  set,
  n,
}: {
  w: Wall
  set: (w: Wall) => void
  n: number
}) {
  const owns: [Wall["own"], string][] = [
    ["all", "All"],
    ["mine", "Mine"],
    ["loved", "Favorites"],
    ["left", "Not yet"],
  ]
  return (
    <div className="wallBar">
      <div role="group" aria-label="Which ones">
        {owns.map(([v, say]) => (
          <button
            key={v}
            aria-pressed={w.own === v}
            onClick={() => set({ ...w, own: v })}
          >
            {say}
          </button>
        ))}
      </div>
      <label>
        Kind
        <select
          value={w.kind}
          onChange={(e) => set({ ...w, kind: e.target.value as Kind | "" })}
        >
          <option value="">Every kind</option>
          {(Object.keys(sorting) as Kind[]).map((v) => (
            <option key={v} value={v}>
              {sorting[v]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Sort by
        <select
          value={w.by}
          onChange={(e) => set({ ...w, by: e.target.value })}
        >
          {sortsOf.map((v) => (
            <option key={v} value={v}>
              {sorts[v][0]}
            </option>
          ))}
        </select>
      </label>
      <span>{n}</span>
    </div>
  )
}
// How this one does, next to one that's already carried.
const rows: [
  string,
  (a: Arm) => number,
  (a: Arm) => number,
  (a: Arm) => string,
  boolean?,
][] = [
  [
    "Damage",
    (a) => punch(a),
    (a) => Math.sqrt(punch(a) / 700),
    (a) => `${Math.round(punch(a))} a second`,
  ],
  [
    "Each hit",
    (a) => a.hurt * (a.many ?? 1),
    (a) => Math.sqrt((a.hurt * (a.many ?? 1)) / 400),
    (a) => `${Math.round(a.hurt * (a.many ?? 1))}`,
  ],
  [
    "Speed",
    (a) => a.rate,
    (a) => Math.sqrt(a.rate / 20),
    (a) => `${a.rate < 10 ? a.rate.toFixed(1) : Math.round(a.rate)} a second`,
  ],
  [
    "Reach",
    (a) => a.far,
    (a) => a.far / 120,
    (a) => `${Math.round(a.far)} meters`,
  ],
  [
    "Accuracy",
    (a) => -a.loose,
    (a) => 1 - Math.min(0.97, a.loose * 7),
    (a) => `${Math.round(100 * (1 - Math.min(0.97, a.loose * 7)))} of 100`,
  ],
  ["Magazine", (a) => a.mag, (a) => Math.sqrt(a.mag / 200), (a) => `${a.mag}`],
  [
    "Reload",
    (a) => -a.load,
    (a) => 1 - a.load / 3.6,
    (a) => `${a.load.toFixed(1)} seconds`,
  ],
]
const show = (v: number) => Math.max(3, Math.min(1, v) * 100) + "%"
export function Numbers({ id, kit }: { id: string; kit: string[] }) {
  const others = kit.filter((k) => k !== id),
    [with_, set] = useState(""),
    other = others.includes(with_) ? with_ : (others[0] ?? ""),
    a = asIs(armOf(id)),
    b = other ? asIs(armOf(other)) : null
  return (
    <>
      {others.length > 0 && (
        <label className="numWith">
          Next to
          <select value={other} onChange={(e) => set(e.target.value)}>
            {others.map((o) => (
              <option key={o} value={o}>
                {armOf(o).name}
              </option>
            ))}
          </select>
        </label>
      )}
      {rows.map(([name, value, bar, say]) => {
        const d = b ? value(a) - value(b) : 0,
          near = b ? Math.abs(d) < Math.abs(value(b)) * 0.02 : true
        return (
          <div key={name} data-way={near ? undefined : d > 0 ? "up" : "down"}>
            <span>{name}</span>
            <i aria-hidden>
              <i style={{ width: show(bar(a)) }} />
              {b && <u style={{ left: show(bar(b)) }} />}
            </i>
            <small>
              {say(a)}
              {!near && (
                <em aria-label={d > 0 ? "better" : "worse"}>
                  {d > 0 ? " ▲" : " ▼"}
                </em>
              )}
            </small>
          </div>
        )
      })}
    </>
  )
}
