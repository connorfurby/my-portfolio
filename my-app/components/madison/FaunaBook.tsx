"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { bodyOf, looks } from "./beasts"
import { count } from "./count"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { Check, X } from "./icons"
import { keepPet, myPet } from "./pets"
import Turntable from "./Turntable"
import {
  inSet,
  marks,
  met,
  pages,
  rares,
  sets,
  SPOTTED,
  starsOf,
  tame,
  title,
  wild,
  type Beast,
  type Set_,
} from "./wildbook"

// The wildlife book: everybody there is to meet, a shelf at a time. The ones who
// haven't been met yet are only shapes, with a word about where to look.
export const bitsFor = (b: Beast): Bit[] =>
  bodyOf(b.look, /^(leaf|moth|bat|dart)$/.test(looks(b.look).plan)).flatMap(
    (l) => l.bits,
  )
const where: Record<string, string> = {
  l: "on lawns",
  w: "under trees",
  s: "along the shore",
  o: "out on the water",
  r: "on streets and sidewalks",
  g: "round flowers",
  n: "at street lamps after dark",
  a: "overhead",
  t: "on tree trunks",
  h: "up on lamp posts",
  z: "at Henry Vilas Zoo",
}
const seasons: Record<string, string> = {
  S: "spring",
  U: "summer",
  F: "fall",
  W: "winter",
}
const and = (v: string[]) =>
  v.length < 2 ? (v[0] ?? "") : v.slice(0, -1).join(", ") + " and " + v.at(-1)
export const hint = (b: Beast) => {
  const at = and(
      b.at
        .split("")
        .slice(0, 2)
        .map((c) => where[c]),
    ),
    in_ =
      b.when.length === 4
        ? ""
        : ", in " + and(b.when.split("").map((c) => seasons[c])),
    hour =
      b.hours === "n" ? ", only after dark" : b.hours === "d" ? ", by day" : ""
  return `Look ${at}${in_}${hour}.`
}
const Star = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 9 9" shapeRendering="crispEdges" data-on={on} aria-hidden>
    <path d="M4 0h1v2h1v1h3v1H8v1H7v1h1v3H6V8H3v1H1V6h1V5H1V4H0V3h3V2h1z" />
  </svg>
)
export const Stars = ({ n }: { n: number }) => (
  <span className="wildStars" role="img" aria-label={`${n} of 3 stars`}>
    {[1, 2, 3].map((i) => (
      <Star key={i} on={n >= i} />
    ))}
  </span>
)
// Drawn once it's about to be seen, and not before: there are hundreds.
function Card({
  b,
  on,
  pick,
}: {
  b: Beast
  on: boolean
  pick: (id: string) => void
}) {
  const el = useRef<HTMLButtonElement>(null),
    [near, come] = useState(false),
    page = pages()[b.id],
    bits = useMemo(() => (near ? bitsFor(b) : null), [near, b])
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
      aria-label={page ? b.name : `Not met yet. ${hint(b)}`}
      data-gold={page?.gold}
      style={{ ["--rare" as string]: rares[b.rare].ink }}
      onClick={() => pick(b.id)}
    >
      {bits ? (
        <Turntable bits={bits} wide={92} high={80} dark={!page} />
      ) : (
        <i className="wildHold" />
      )}
      <span>{page ? b.name : "?"}</span>
      {page && <Stars n={page.best} />}
    </button>
  )
}
type Show = "all" | "met" | "left"
export default function WildBook({
  can,
  first,
  close,
  walk,
}: {
  can: boolean
  first?: string
  close: () => void
  walk: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    page_ = useRef<HTMLDivElement>(null),
    [, again] = useState(0),
    [show, only] = useState<Show>("all"),
    [who, pick] = useState<string>(() => {
      if (first && wild.some((b) => b.id === first)) return first
      const p = pages(),
        last = Object.keys(p).sort((a, b) => p[b].at - p[a].at)[0]
      return last ?? "american-robin"
    }),
    b = wild.find((v) => v.id === who)!,
    [set, turn] = useState<Set_>(b.set),
    [pal, keep] = useState(myPet)
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/wildlife")
    const more = () => again((n) => n + 1)
    addEventListener(SPOTTED, more)
    return () => removeEventListener(SPOTTED, more)
  }, [])
  const shelf = sets.find((s) => s.id === set)!,
    p = pages()[b.id],
    all = met(),
    next = marks.find((m) => m.n > all),
    list = useMemo(
      () =>
        inSet(set).filter((v) =>
          show === "all" ? true : (show === "met") === !!pages()[v.id],
        ),
      [set, show, all],
    ),
    bits = useMemo(() => bitsFor(b), [b])
  const go = (to: Set_) => {
    turn(to)
    pick((inSet(to).find((v) => pages()[v.id]) ?? inSet(to)[0]).id)
    page_.current?.scrollTo({ top: 0 })
    document
      .getElementById("wild-" + to)
      ?.scrollIntoView({ inline: "center", block: "nearest" })
  }
  return (
    <dialog
      className="eggBook caseBox wildBox"
      ref={box}
      tabIndex={-1}
      aria-label="Wildlife"
      onClose={close}
      style={{
        ["--tone" as string]: shelf.ink,
        ["--deep" as string]: shelf.deep,
      }}
    >
      <header>
        <h2>
          Wildlife
          <small>
            {all} of {wild.length} met, {starsOf()} stars.{" "}
            {all ? `You’re a ${title(all)}.` : "They live all over the map."}
          </small>
        </h2>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="caseTabs" role="tablist" aria-label="Kinds">
        {sets.map((s, i) => {
          const n = met(s.id),
            of = inSet(s.id).length
          return (
            <button
              key={s.id}
              role="tab"
              id={"wild-" + s.id}
              aria-selected={set === s.id}
              aria-controls="wild-page"
              tabIndex={set === s.id ? 0 : -1}
              style={{
                ["--tone" as string]: s.ink,
                ["--deep" as string]: s.deep,
              }}
              onClick={() => {
                go(s.id)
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
                const to = sets[(i + by + sets.length) % sets.length].id
                go(to)
                document.getElementById("wild-" + to)?.focus()
              }}
            >
              <b>{s.name}</b>
              <span>
                {n === of ? <Check size={16} /> : null}
                {n} of {of}
              </span>
              <i aria-hidden>
                <i style={{ width: (n / of) * 100 + "%" }} />
              </i>
            </button>
          )
        })}
      </div>
      <div
        className="casePage"
        id="wild-page"
        role="tabpanel"
        aria-labelledby={"wild-" + set}
        ref={page_}
      >
        <div className="caseLook">
          <div className="caseGlass wildGlass">
            <Turntable
              key={b.id + !!p}
              bits={bits}
              wide={280}
              high={210}
              spin={!!p}
              dark={!p}
              label={p ? b.name : "Not met yet"}
            />
          </div>
          <div className="caseCard" aria-live="polite">
            <small style={{ color: rares[b.rare].ink }}>
              {rares[b.rare].name}
            </small>
            <b>{p ? b.name : "Not met yet"}</b>
            {p ? <p>{b.line}</p> : <p>{hint(b)}</p>}
            {p && (
              <span className="wildBest">
                <Stars n={p.best} />
                {p.n} {p.n === 1 ? "picture" : "pictures"}
                {p.gold && <em>Met a golden one</em>}
              </span>
            )}
            {p &&
              (tame(b.id) ? (
                <button
                  className="wildWalk"
                  aria-pressed={pal === "wild:" + b.id}
                  onClick={() => {
                    const to = pal === "wild:" + b.id ? "" : "wild:" + b.id
                    keepPet(to)
                    keep(to)
                    flight.sfx("grab")
                  }}
                >
                  {pal === "wild:" + b.id ? "Send it home" : "Walk with it"}
                </button>
              ) : (
                <span>
                  Get closer without scaring it. Three stars and it’ll walk with
                  you.
                </span>
              ))}
          </div>
        </div>
        <div className="wildSift" role="group" aria-label="Show">
          {(
            [
              ["all", "Everybody"],
              ["met", "Met"],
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
          {next && (
            <span>
              {next.n - all} more to be a {next.name}
            </span>
          )}
        </div>
        <ul className="caseRow wildRow" aria-label={shelf.name}>
          {list.map((v) => (
            <li key={v.id}>
              <Card
                b={v}
                on={v.id === b.id}
                pick={(id) => {
                  pick(id)
                  page_.current?.scrollTo({ top: 0, behavior: "smooth" })
                  flight.sfx(pages()[id] ? "grab" : "tap")
                }}
              />
            </li>
          ))}
        </ul>
        {!list.length && (
          <p className="wildNone">
            {show === "met"
              ? "Nobody from this shelf yet."
              : "That’s all of them. Really."}
          </p>
        )}
      </div>
      <footer>
        <button className="main" disabled={!can} onClick={walk}>
          {can ? "Go outside and look" : "Turn motion on to go looking"}
        </button>
      </footer>
    </dialog>
  )
}
