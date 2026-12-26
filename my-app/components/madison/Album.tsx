"use client"

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { hoards, rarity, type Hoard, type Piece } from "./hoards"
import { count } from "./count"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { ArrowLeft, Check, X } from "./icons"
import { Mark } from "./kitbag"
import { Stars } from "./Marks"
import { everySkin, GEARED, take, use } from "./kitroom"
import { PICKED } from "./satchel"
import { keepPet, myPet } from "./pets"
import { buy, purse } from "./purse"
import { box as cardBox, cards } from "./binder"
import CardRoom from "./CardRoom"
import { Back } from "./CardFace"
import { COLLECTED } from "./treasures"
import Turntable from "./Turntable"
import { SPOTTED } from "./wildbook"
import Prize from "./Prize"

// Everything anybody can collect, in one room: a wall of collections, and behind
// each one its shelves. Whatever hasn't turned up yet is only a shape.
const tone = (ink: string, deep: string) =>
    ({ "--tone": ink, "--deep": deep }) as CSSProperties,
  day = (at?: number) =>
    at && at > 1e12
      ? new Date(at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      : "",
  got = (v: Piece[]) => v.filter((p) => p.got)
type Shown = Hoard & { all: Piece[]; have: number }
// Drawn once it's about to be seen, and not before: there are thousands.
function Standing({
  p,
  on,
  pick,
}: {
  p: Piece
  on: boolean
  pick: (p: Piece) => void
}) {
  const el = useRef<HTMLButtonElement>(null),
    [near, come] = useState(false),
    bits = useMemo<Bit[] | null>(() => (near ? p.bits() : null), [near, p])
  useEffect(() => {
    if (!el.current) return
    const eye = new IntersectionObserver(
      (v) => {
        if (!v.some((e) => e.isIntersecting)) return
        come(true)
        eye.disconnect()
      },
      { rootMargin: "240px" },
    )
    eye.observe(el.current)
    return () => eye.disconnect()
  }, [])
  return (
    <button
      ref={el}
      className="abPiece"
      aria-pressed={on}
      aria-label={p.got ? p.name : `Still missing. ${p.hint}`}
      data-got={p.got || undefined}
      data-rare={p.rare}
      data-gold={p.gold || undefined}
      style={{ "--rare": rarity[p.rare].ink } as CSSProperties}
      onClick={() => pick(p)}
    >
      {bits ? (
        <Turntable bits={bits} wide={96} high={84} dark={!p.got} />
      ) : (
        <i className="abHold" />
      )}
      <span>{p.got ? p.name : "?"}</span>
      {p.got && !!p.stars && <Stars n={p.stars} />}
    </button>
  )
}
const Bar = ({ n, of }: { n: number; of: number }) => (
  <i className="abBar" aria-hidden>
    <i style={{ width: (of ? (n / of) * 100 : 0) + "%" }} />
  </i>
)
type Show = "all" | "got" | "left"
export default function Album({
  can,
  first = "",
  close,
  start,
}: {
  can: boolean
  // A collection, or a collection and a piece: "wild", "wild.robin".
  first?: string
  close: () => void
  start: (what: string) => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLDivElement>(null),
    [turned, again] = useState(0),
    [at, go] = useState(() => {
      const id = first.split(".")[0]
      return id === "cards" || hoards.some((h) => h.id === id) ? id : ""
    }),
    [set, shelve] = useState(""),
    [show, only] = useState<Show>("all"),
    [who, pick] = useState(() => first.split(".").slice(1).join(".")),
    [pal, keep] = useState(myPet),
    all = useMemo<Shown[]>(
      () =>
        hoards.map((h) => {
          const list = h.pieces()
          return { ...h, all: list, have: got(list).length }
        }),
      // Counted again when something turns up behind it.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [turned],
    ),
    h = all.find((v) => v.id === at),
    held = cards.filter((c) => cardBox().own[c.id]).length,
    have = all.reduce((n, v) => n + v.have, held),
    total = all.reduce((n, v) => n + v.all.length, cards.length)
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/collections")
    const more = () => again((n) => n + 1),
      told = [SPOTTED, COLLECTED, GEARED, PICKED]
    told.forEach((t) => addEventListener(t, more))
    return () => told.forEach((t) => removeEventListener(t, more))
  }, [])
  const list = h
      ? h.all.filter(
          (p) =>
            (!set || p.set === set) &&
            (show === "all" || (show === "got") === p.got),
        )
      : [],
    p = h?.all.find((v) => v.id === who),
    shelf = h?.sets.find((s) => s.id === (p?.set ?? set)) ?? h,
    move = (id: string) => {
      go(id)
      shelve("")
      only("all")
      pick("")
      page.current?.scrollTo({ top: 0 })
      flight.sfx("tap")
    },
    see = (id: string, q: Piece) => {
      if (id !== at) {
        go(id)
        shelve("")
        only("all")
      }
      pick(q.id)
      flight.sfx(q.got ? "grab" : "tap")
    },
    bits = useMemo(() => p?.bits() ?? [], [p]),
    // For the front wall: the latest things in, and the shelves nearly done.
    latest = useMemo(
      () =>
        all
          .flatMap((v) =>
            got(v.all)
              .filter((q) => (q.at ?? 0) > 1e12)
              .map((q) => ({ h: v, p: q })),
          )
          .sort((a, b) => b.p.at! - a.p.at!)
          .slice(0, 8),
      [all],
    ),
    close_ = useMemo(
      () =>
        all
          .flatMap((v) =>
            v.sets.map((s) => {
              const some = v.all.filter((q) => q.set === s.id),
                n = got(some).length
              return { h: v, s, n, of: some.length }
            }),
          )
          .filter((v) => v.n > 0 && v.n < v.of)
          .sort((a, b) => a.of - a.n - (b.of - b.n))
          .slice(0, 4),
      [all],
    )
  return (
    <dialog
      className="album"
      ref={box}
      tabIndex={-1}
      aria-label="Collections"
      onClose={(e) => e.target === e.currentTarget && close()}
      style={
        at === "cards"
          ? tone("#ff9ae0", "#5c2250")
          : tone(h?.ink ?? "#ffcf8a", h?.deep ?? "#3a2a5e")
      }
    >
      <nav className="abSide" aria-label="Collections">
        <button
          className="abHome"
          aria-current={!at ? "page" : undefined}
          onClick={() => move("")}
        >
          <b>Collections</b>
          <span>
            {have.toLocaleString("en-US")} of {total.toLocaleString("en-US")}
          </span>
        </button>
        <button
          aria-current={at === "cards" ? "page" : undefined}
          style={tone("#ff9ae0", "#5c2250")}
          onClick={() => move("cards")}
        >
          <Mark id="cards" size={24} />
          <span>Trading cards</span>
          <small>{Math.floor((held / cards.length) * 100)}%</small>
          <Bar n={held} of={cards.length} />
        </button>
        {all.map((v) => (
          <button
            key={v.id}
            aria-current={v.id === at ? "page" : undefined}
            style={tone(v.ink, v.deep)}
            onClick={() => move(v.id)}
          >
            <Mark id={v.id} size={24} />
            <span>{v.name}</span>
            <small>{Math.floor((v.have / v.all.length) * 100)}%</small>
            <Bar n={v.have} of={v.all.length} />
          </button>
        ))}
      </nav>
      <button
        className="abOut"
        aria-label="Close"
        onClick={() => box.current?.close()}
      >
        <X size={22} />
      </button>
      {at === "cards" ? (
        <CardRoom
          first={who}
          back={() => move("")}
          changed={() => again((n) => n + 1)}
          start={(what) => {
            box.current?.close()
            start(what)
          }}
        />
      ) : !h ? (
        <div className="abPage abFront" ref={page}>
          <header>
            <h2>Everything you’ve found</h2>
            <p>
              {have
                ? `${have.toLocaleString("en-US")} down, ${(total - have).toLocaleString("en-US")} still out there.`
                : "Nothing yet. It’s all out there, all over the map."}
            </p>
          </header>
          <div className="abWall">
            <button
              className="abCase"
              style={tone("#ff9ae0", "#5c2250")}
              onClick={() => move("cards")}
            >
              <span className="abWindow abFan" aria-hidden>
                <Back />
                <Back />
                <Back />
              </span>
              <b>Trading cards</b>
              <small>
                {cardBox().packs
                  ? `${cardBox().packs} ${cardBox().packs > 1 ? "packs" : "pack"} waiting to be opened`
                  : "Five sets, and ten people to play"}
              </small>
              <em>
                {held} <i>of {cards.length}</i>
              </em>
              <Bar n={held} of={cards.length} />
            </button>
            {all.map((v) => {
              // Three to stand in the window: the best ones, or shapes.
              const best = [...v.all]
                .sort(
                  (a, b) =>
                    Number(b.got) - Number(a.got) ||
                    b.rare - a.rare ||
                    (b.stars ?? 0) - (a.stars ?? 0),
                )
                .slice(0, 3)
              return (
                <button
                  key={v.id}
                  className="abCase"
                  style={tone(v.ink, v.deep)}
                  onClick={() => move(v.id)}
                >
                  <span className="abWindow" aria-hidden>
                    {best.map((q) => (
                      <Turntable
                        key={q.id}
                        bits={q.bits()}
                        wide={116}
                        high={104}
                        dark={!q.got}
                      />
                    ))}
                  </span>
                  <b>{v.name}</b>
                  <small>{v.line}</small>
                  <em>
                    {v.have} <i>of {v.all.length}</i>
                  </em>
                  <Bar n={v.have} of={v.all.length} />
                </button>
              )
            })}
          </div>
          {latest.length > 0 && (
            <section>
              <h3>Latest in</h3>
              <ul className="abShelf">
                {latest.map(({ h: v, p: q }) => (
                  <li key={v.id + q.id}>
                    <Standing p={q} on={false} pick={() => see(v.id, q)} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {close_.length > 0 && (
            <section>
              <h3>Nearly full</h3>
              <div className="abNear">
                {close_.map(({ h: v, s, n, of }) => (
                  <button
                    key={v.id + s.id}
                    style={tone(s.ink, s.deep)}
                    onClick={() => {
                      move(v.id)
                      shelve(s.id)
                      only("left")
                    }}
                  >
                    <Mark id={v.id} size={24} />
                    <b>{s.name}</b>
                    <span>{of - n} to go</span>
                    <Bar n={n} of={of} />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <>
          <div className="abPage" ref={page}>
            <header>
              <button
                className="abBack"
                aria-label="All collections"
                onClick={() => move("")}
              >
                <ArrowLeft size={22} />
              </button>
              <h2>{h.name}</h2>
              <p>{h.line}</p>
              <em>
                {h.have} <i>of {h.all.length}</i>
              </em>
              <Bar n={h.have} of={h.all.length} />
            </header>
            <div className="abSets" role="group" aria-label="Shelves">
              <button aria-pressed={!set} onClick={() => shelve("")}>
                All
              </button>
              {h.sets.map((s) => {
                const some = h.all.filter((q) => q.set === s.id),
                  n = got(some).length
                if (!some.length) return null
                return (
                  <button
                    key={s.id}
                    aria-pressed={set === s.id}
                    style={tone(s.ink, s.deep)}
                    onClick={() => {
                      shelve(set === s.id ? "" : s.id)
                      flight.sfx("tap")
                    }}
                  >
                    {n === some.length && <Check size={16} />}
                    {s.name}
                    <small>
                      {n}/{some.length}
                    </small>
                  </button>
                )
              })}
            </div>
            <div className="abSift">
              {(
                [
                  ["all", "Everything"],
                  ["got", h.verb[0].toUpperCase() + h.verb.slice(1)],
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
              <button
                className="main"
                disabled={!can}
                onClick={() => {
                  box.current?.close()
                  start(h.go.to)
                }}
              >
                {can ? h.go.label : "Turn motion on to go looking"}
              </button>
            </div>
            {h.sets
              .filter((s) => list.some((q) => q.set === s.id))
              .map((s) => {
                const some = h.all.filter((q) => q.set === s.id),
                  full = some.every((q) => q.got)
                return (
                  <section key={s.id} style={tone(s.ink, s.deep)}>
                    <h3>
                      {s.name}
                      {s.prizes && (
                        <span className="abPrize" data-won={full || undefined}>
                          {s.prizes.map((z) => (
                            <Prize key={z.id} prize={z} />
                          ))}
                          {full
                            ? "Yours to keep"
                            : "For the whole set: " +
                              s.prizes.map((z) => z.name).join(" and ")}
                        </span>
                      )}
                    </h3>
                    <ul className="abShelf">
                      {list
                        .filter((q) => q.set === s.id)
                        .map((q) => (
                          <li key={q.id}>
                            <Standing
                              p={q}
                              on={q.id === who}
                              pick={() => see(h.id, q)}
                            />
                          </li>
                        ))}
                    </ul>
                  </section>
                )
              })}
            {!list.length && (
              <p className="abNone">
                {show === "got"
                  ? "Nothing on these shelves yet."
                  : "That’s all of them. Really."}
              </p>
            )}
          </div>
          {p && shelf && (
            <aside
              className="abLook"
              aria-live="polite"
              data-got={p.got || undefined}
              style={
                {
                  ...tone(shelf.ink, shelf.deep),
                  "--rare": rarity[p.rare].ink,
                } as CSSProperties
              }
            >
              <button
                className="abPut"
                aria-label="Put it back"
                onClick={() => pick("")}
              >
                <X size={20} />
              </button>
              <div className="abGlass">
                <Turntable
                  key={h.id + p.id + p.got}
                  bits={bits}
                  wide={300}
                  high={250}
                  spin={p.got}
                  dark={!p.got}
                  label={p.got ? p.name : "Still missing"}
                />
              </div>
              <small className="abRare">
                {rarity[p.rare].name}
                {p.gold && ", golden"}
              </small>
              <b>{p.got ? p.name : "Still out there"}</b>
              {p.got && !!p.stars && <Stars n={p.stars} />}
              <p>{p.got ? p.line : p.hint}</p>
              {p.got && !!p.tags?.length && (
                <ul>
                  {p.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                  {day(p.at) && <li>{day(p.at)}</li>}
                </ul>
              )}
              {p.kit && !p.got && p.kit.of > 1 && (
                <Bar n={Math.min(p.kit.far, p.kit.of)} of={p.kit.of} />
              )}
              {p.kit && !p.got && p.kit.price > 0 && (
                <button
                  className="main"
                  disabled={purse().curds < p.kit.price}
                  onClick={() => {
                    const s = everySkin().find((v) => v.id === p.id)!
                    if (!buy("gear:" + s.id, p.kit!.price)) return
                    take(s)
                    use(s)
                    flight.sfx("all")
                  }}
                >
                  {purse().curds < p.kit.price
                    ? `${p.kit.price - purse().curds} curds short`
                    : `Buy for ${p.kit.price} curds`}
                </button>
              )}
              {p.kit && p.got && (
                <button
                  className="main"
                  aria-pressed={p.kit.on}
                  disabled={p.kit.on}
                  onClick={() => {
                    use(everySkin().find((v) => v.id === p.id)!)
                    flight.sfx("grab")
                  }}
                >
                  {p.kit.on ? "You’re using this one" : "Use this one"}
                </button>
              )}
              {p.pal && (
                <button
                  className="main"
                  aria-pressed={pal === p.pal}
                  onClick={() => {
                    const to = pal === p.pal ? "" : p.pal!
                    keepPet(to)
                    keep(to)
                    flight.sfx("grab")
                  }}
                >
                  {pal === p.pal ? "Send it home" : "Walk with it"}
                </button>
              )}
            </aside>
          )}
        </>
      )}
    </dialog>
  )
}
