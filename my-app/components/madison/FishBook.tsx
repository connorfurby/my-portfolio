"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { baits, catches, fish, heft, likes, model } from "./angling"
import { count } from "./count"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { Check, X } from "./icons"
import { life } from "./lakelife"
import { from } from "./shoals"
import { lakeLog } from "./tackle"
import Turntable from "./Turntable"

// Every fish there is to catch, by the water it belongs in, and the other things
// down there that don't go on a line.
type Swimmer = {
  id: string
  name: string
  water: string
  bits: () => Bit[]
  got: boolean
  best: string
  line: string
  hint: string
}
const waters = [
  { id: "l", name: "Our lakes", ink: "#6ac8ff", deep: "#1c3f6e" },
  { id: "c", name: "Creeks", ink: "#8fe07a", deep: "#27502c" },
  { id: "r", name: "Big rivers", ink: "#e8b86a", deep: "#5a3f22" },
  { id: "g", name: "Great Lakes", ink: "#9fb0ff", deep: "#2c3470" },
  { id: "x", name: "Nowhere on record", ink: "#ff8ad0", deep: "#5c2250" },
  { id: "o", name: "Not fish", ink: "#7ff0d0", deep: "#1c5048" },
]
const reach = (far: [number, number]) =>
  far[1] <= 22
    ? "close to shore"
    : far[0] >= 24
      ? "a long cast out, or from a boat"
      : "anywhere you can reach"
const all = (): Swimmer[] => {
  const caught = catches(),
    seen = lakeLog().life
  return [
    ...fish.map((f): Swimmer => {
      const eats = baits.filter((b) => likes(b.id, f)).map((b) => b.name)
      return {
        id: f.id,
        name: f.name,
        water: f.home ?? "l",
        bits: () => model(f),
        got: !!caught[f.id],
        best: caught[f.id] ? "Best: " + heft(caught[f.id]) : "",
        line: f.said,
        hint: `Bait: ${(eats[0] ?? "anything").toLowerCase()}. Cast ${reach(f.far)}${
          f.when === "n"
            ? ", after dark"
            : f.when === "w"
              ? ", while it’s snowing"
              : ""
        }.`,
      }
    }),
    ...life.map((l): Swimmer => ({
      id: l.id,
      name: l.name,
      water: "o",
      bits: () => l.bits,
      got: !!seen[l.id],
      best: seen[l.id]
        ? seen[l.id] > 1
          ? `Seen ${seen[l.id]} times`
          : "Seen once"
        : "",
      line: l.said,
      hint: `Dive for this one, in water ${Math.round(l.deep[0] * 3.3)} to ${Math.round(l.deep[1] * 3.3)} feet deep.`,
    })),
  ]
}
function Card({
  s,
  on,
  pick,
}: {
  s: Swimmer
  on: boolean
  pick: (id: string) => void
}) {
  const el = useRef<HTMLButtonElement>(null),
    [near, come] = useState(false),
    bits = useMemo(() => (near ? s.bits() : null), [near, s])
  useEffect(() => {
    if (!el.current) return
    const eye = new IntersectionObserver(
      (v) => {
        if (!v.some((e) => e.isIntersecting)) return
        come(true)
        eye.disconnect()
      },
      { rootMargin: "300px" },
    )
    eye.observe(el.current)
    return () => eye.disconnect()
  }, [])
  return (
    <button
      ref={el}
      aria-pressed={on}
      aria-label={s.got ? s.name : `Not caught yet. ${s.hint}`}
      onClick={() => pick(s.id)}
    >
      {bits ? (
        <Turntable bits={bits} wide={104} high={74} dark={!s.got} />
      ) : (
        <i className="wildHold" />
      )}
      <span>{s.got ? s.name : "?"}</span>
    </button>
  )
}
export default function FishBook({
  can,
  close,
  go,
}: {
  can: boolean
  close: () => void
  go: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLDivElement>(null),
    list = useMemo(all, []),
    [show, only] = useState<"all" | "met" | "left">("all"),
    [who, pick] = useState(
      () => (list.find((s) => s.got && s.water !== "o") ?? list[0]).id,
    ),
    s = list.find((q) => q.id === who)!,
    [water, turn] = useState(s.water),
    bits = useMemo(() => s.bits(), [s]),
    shelf = waters.find((w) => w.id === water)!,
    shown = list.filter(
      (q) =>
        q.water === water && (show === "all" || (show === "met") === q.got),
    ),
    got = list.filter((q) => q.got && q.water !== "o").length
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/fish")
  }, [])
  const to = (id: string) => {
    turn(id)
    const some = list.filter((q) => q.water === id)
    pick((some.find((q) => q.got) ?? some[0]).id)
    page.current?.scrollTo({ top: 0 })
    document
      .getElementById("water-" + id)
      ?.scrollIntoView({ inline: "center", block: "nearest" })
  }
  return (
    <dialog
      className="eggBook caseBox wildBox fishBox"
      ref={box}
      tabIndex={-1}
      aria-label="Fish"
      onClose={close}
      style={{
        ["--tone" as string]: shelf.ink,
        ["--deep" as string]: shelf.deep,
      }}
    >
      <header>
        <h2>
          Fish
          <small>
            {got} of {fish.length} caught. Cast from any shore, pier or boat.
          </small>
        </h2>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="caseTabs" role="tablist" aria-label="Waters">
        {waters.map((w, i) => {
          const some = list.filter((q) => q.water === w.id),
            n = some.filter((q) => q.got).length
          return (
            <button
              key={w.id}
              role="tab"
              id={"water-" + w.id}
              aria-selected={water === w.id}
              aria-controls="fish-page"
              tabIndex={water === w.id ? 0 : -1}
              style={{
                ["--tone" as string]: w.ink,
                ["--deep" as string]: w.deep,
              }}
              onClick={() => {
                to(w.id)
                flight.sfx("tap")
              }}
              onKeyDown={(e) => {
                const by = {
                  ArrowRight: 1,
                  ArrowDown: 1,
                  ArrowLeft: -1,
                  ArrowUp: -1,
                }[e.key]
                if (!by) return
                e.preventDefault()
                const id = waters[(i + by + waters.length) % waters.length].id
                to(id)
                document.getElementById("water-" + id)?.focus()
              }}
            >
              <b>{w.name}</b>
              <span>
                {n === some.length ? <Check size={16} /> : null}
                {n} of {some.length}
              </span>
              <i aria-hidden>
                <i style={{ width: (n / some.length) * 100 + "%" }} />
              </i>
            </button>
          )
        })}
      </div>
      <div
        className="casePage"
        id="fish-page"
        role="tabpanel"
        aria-labelledby={"water-" + water}
        ref={page}
      >
        <div className="caseLook">
          <div className="caseGlass wildGlass fishGlass">
            <Turntable
              key={s.id}
              bits={bits}
              wide={280}
              high={210}
              spin={s.got}
              dark={!s.got}
              label={s.got ? s.name : "Not caught yet"}
            />
          </div>
          <div className="caseCard" aria-live="polite">
            {s.water !== "o" && (
              <small>
                {s.water === "x"
                  ? "From nobody knows where"
                  : s.water === "l"
                    ? "Lives here"
                    : "Visiting from " + from[s.water]}
              </small>
            )}
            <b>
              {s.got
                ? s.name
                : s.water === "o"
                  ? "Not seen yet"
                  : "Not caught yet"}
            </b>
            <p>{s.got ? s.line : s.hint}</p>
            {s.got && <span>{s.best}</span>}
          </div>
        </div>
        <div className="wildSift" role="group" aria-label="Show">
          {(
            [
              ["all", "All"],
              ["met", water === "o" ? "Seen" : "Caught"],
              ["left", "Still out there"],
            ] as const
          ).map(([id, name]) => (
            <button
              key={id}
              aria-pressed={show === id}
              onClick={() => only(id)}
            >
              {name}
            </button>
          ))}
        </div>
        <ul className="caseRow wildRow" aria-label={shelf.name}>
          {shown.map((q) => (
            <li key={q.id}>
              <Card
                s={q}
                on={q.id === s.id}
                pick={(id) => {
                  pick(id)
                  page.current?.scrollTo({ top: 0, behavior: "smooth" })
                  flight.sfx(q.got ? "grab" : "tap")
                }}
              />
            </li>
          ))}
        </ul>
        {!shown.length && (
          <p className="wildNone">
            {show === "met"
              ? "Nothing from here yet."
              : "That’s all of them. Really."}
          </p>
        )}
      </div>
      <footer>
        <button className="main" disabled={!can} onClick={go}>
          {can ? "Go fishing" : "Turn motion on to go fishing"}
        </button>
      </footer>
    </dialog>
  )
}
