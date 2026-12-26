"use client"
import { useEffect, useMemo, useReducer, useRef, useState } from "react"
import {
  box,
  build,
  buyPack,
  cardOf,
  cards,
  counted,
  finishes,
  give,
  inSet,
  keepBox,
  legal,
  PRICE,
  SIZE,
  sideIds,
  sides,
  studio,
  tear,
  WHOLE,
  type Pull,
  type Side,
} from "./binder"
import CardFace, { Back, Held } from "./CardFace"
import CardTable from "./CardTable"
import { count } from "./count"
import { flight } from "./flight"
import { ArrowLeft, Check } from "./icons"
import Mirror from "./Mirror"
import { earn, purse } from "./purse"
import { lookOf, sharkOf, sharks, type Shark } from "./sharks"
import { series, type SetId } from "./series"
import { Balance } from "./Wallet"

// Everything to do with the trading cards, as the first page of the collections:
// the binder, packs to open, somebody to play, and the decks.
type Tab = "play" | "packs" | "binder" | "decks"
const tabs: [Tab, string][] = [
  ["binder", "Binder"],
  ["packs", "Packs"],
  ["play", "Play"],
  ["decks", "Decks"],
]
type End = {
  shark: Shark
  won: boolean
  even: boolean
  first: boolean
  curds: number
  packs: number
}
const rank = ["", "Common", "Uncommon", "Rare", "Very rare", "Legendary"]
export default function CardRoom({
  first = "",
  back,
  start,
  changed,
}: {
  first?: string
  // To the rest of the collections.
  back(): void
  start(what: string): void
  // Something new was pulled.
  changed(): void
}) {
  const dlg = useRef<HTMLDialogElement>(null),
    [, again] = useReducer((n: number) => n + 1, 0),
    [ready, set] = useState(false),
    [tab, go] = useState<Tab>(() =>
      sharkOf(first)
        ? "play"
        : tabs.some((t) => t[0] === first)
          ? (first as Tab)
          : "binder",
    ),
    [facing, face] = useState<Shark | null>(() => sharkOf(first) ?? null),
    [on, begin] = useState(0),
    [end, finish] = useState<End | null>(null),
    [rules, explain] = useState(() => box().played === 0),
    b = box()
  useEffect(() => {
    count("/cards")
    counted()
    keepBox()
    void studio().then(() => set(true))
  }, [])
  useEffect(() => {
    if (on) dlg.current?.showModal()
  }, [on])
  const deck = b.decks[b.using] ?? b.decks[0],
    wrong = ready ? legal(deck.cards) : "",
    over = useRef<(won: boolean, even: boolean) => void>(() => {})
  over.current = (won, even) => {
    const s = facing!,
      before = b.beat[s.id] ?? 0,
      n = sharks.indexOf(s)
    b.played++
    let packs = 0
    if (won) {
      b.beat[s.id] = before + 1
      packs = before ? 1 : 2
      b.packs += packs
      if (!before) give(s.ace, 1)
    }
    keepBox()
    const curds = earn(
      "cards",
      won ? 40 + n * 12 : even ? 20 : 10,
      won ? `Beat ${s.name} at cards` : "A game of cards",
    )
    flight.sfx(won ? "all" : "bells")
    count("/cards/" + (won ? "won/" : "lost/") + s.id)
    finish({ shark: s, won, even, first: won && !before, curds, packs })
    begin(0)
  }
  const done = useMemo(
    () => (won: boolean, even: boolean) => over.current(won, even),
    [],
  )
  const have = cards.filter((c) => b.own[c.id]).length
  return (
    <div className="abPage tcBase">
      {on > 0 && facing && (
        <dialog
          className="tcRoom tcBase"
          ref={dlg}
          aria-label="A game of cards"
          onClose={() => begin(0)}
        >
          <CardTable
            key={on}
            shark={facing}
            deck={deck.cards}
            foils={b.foil}
            done={done}
            leave={() => over.current(false, false)}
          />
        </dialog>
      )}
      <header>
        <button className="abBack" aria-label="All collections" onClick={back}>
          <ArrowLeft size={22} />
        </button>
        <h2>Trading cards</h2>
        <p>Pull them, trade up, and play them against people around town.</p>
        <em>
          {have} <i>of {cards.length}</i>
        </em>
        <i className="abBar" aria-hidden>
          <i style={{ width: (have / cards.length) * 100 + "%" }} />
        </i>
      </header>
      {!ready ? (
        <p className="tcWait">Shuffling</p>
      ) : (
        <>
          <div className="tcHead">
            <nav role="tablist" aria-label="Trading cards">
              {tabs.map(([id, name]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => {
                    go(id)
                    face(null)
                    finish(null)
                    flight.sfx("tap")
                  }}
                >
                  {name}
                  {id === "packs" && b.packs > 0 && <em>{b.packs}</em>}
                </button>
              ))}
            </nav>
            <Balance />
          </div>
          <div className="tcPage">
            {tab === "play" &&
              (end ? (
                <Over
                  end={end}
                  packs={() => {
                    finish(null)
                    face(null)
                    go("packs")
                  }}
                  back={() => {
                    finish(null)
                    face(null)
                  }}
                  again={() => {
                    finish(null)
                    begin(Date.now())
                  }}
                />
              ) : facing ? (
                <section className="tcFacing">
                  <Mirror look={lookOf(facing)} wide={240} high={280} spin />
                  <div>
                    <h3>{facing.name}</h3>
                    <p className="tcHi">{facing.hi}</p>
                    <p>
                      Plays{" "}
                      {facing.sides
                        .map((s) => sides[s].name.toLowerCase())
                        .join(" and ")}
                      .{" "}
                      {b.beat[facing.id]
                        ? `You’ve won ${b.beat[facing.id]} against ${facing.name === "The Dealer" ? "the Dealer" : facing.name}.`
                        : `Win and their foil ${cardOf(facing.ace).name} is yours, with two packs.`}
                    </p>
                    <p>
                      Your deck: <b>{deck.name}</b>
                      {wrong && <em className="tcWrong"> {wrong}</em>}
                    </p>
                    <p className="tcGo">
                      <button
                        className="tcMain"
                        disabled={!!wrong}
                        onClick={() => begin(Date.now())}
                      >
                        Deal
                      </button>
                      <button onClick={() => go("decks")}>Change deck</button>
                      <button onClick={() => explain(true)}>
                        How it works
                      </button>
                      <button onClick={() => face(null)}>Somebody else</button>
                    </p>
                  </div>
                </section>
              ) : (
                <>
                  <p className="tcLead">
                    Ten people around town will sit down for a game. Find them
                    out there, or start one from here.{" "}
                    <button onClick={() => explain(true)}>How it works</button>
                  </p>
                  <ul className="tcSharks">
                    {sharks.map((s, i) => {
                      const open =
                        i === 0 ||
                        !!b.beat[sharks[i - 1].id] ||
                        !!b.beat[s.id] ||
                        i < 3
                      return (
                        <li key={s.id}>
                          <button disabled={!open} onClick={() => face(s)}>
                            <Mirror
                              look={lookOf(s)}
                              wide={92}
                              high={92}
                              zoom={1.65}
                              drop={34}
                            />
                            <span>
                              <b>{s.name}</b>
                              <small>
                                {open
                                  ? s.place
                                  : `Beat ${sharks[i - 1].name} first`}
                              </small>
                              <span className="tcSides">
                                {s.sides.map((q) => (
                                  <i
                                    key={q}
                                    style={{ background: sides[q].ink }}
                                  />
                                ))}
                                {!!b.beat[s.id] && <em>Won {b.beat[s.id]}</em>}
                              </span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>
              ))}
            {tab === "packs" && (
              <Packs
                changed={() => {
                  again()
                  changed()
                }}
                go={start}
              />
            )}
            {tab === "binder" && <Binder packs={() => go("packs")} />}
            {tab === "decks" && <Decks changed={again} />}
          </div>
        </>
      )}
      {rules && ready && tab === "play" && (
        <Rules close={() => explain(false)} />
      )}
    </div>
  )
}
function Rules({ close }: { close(): void }) {
  return (
    <div className="tcRules" role="dialog" aria-label="How it works">
      <h3>How it works</h3>
      <ol>
        <li>One fighter stands in front. Up to three wait on the bench.</li>
        <li>
          You get one spark a turn. Give it to anybody. Moves need as many as
          they show.
        </li>
        <li>
          Play as many cards from your hand as you like, but only one place.
        </li>
        <li>Then use a move, which ends your turn.</li>
        <li>
          A knockout is a point, or two for the very rare ones. First to four
          wins.
        </li>
      </ol>
      <p className="tcWheel">
        {sideIds.map((s) => (
          <span key={s} style={{ color: sides[s].ink }}>
            {sides[s].name} beats {sides[sides[s].beats].name.toLowerCase()}
          </span>
        ))}
      </p>
      <p>Hitting a side you beat does 20 more.</p>
      <button className="tcMain" onClick={close}>
        Got it
      </button>
    </div>
  )
}
function Over({
  end,
  packs,
  back,
  again,
}: {
  end: End
  packs(): void
  back(): void
  again(): void
}) {
  const s = end.shark
  return (
    <section className="tcOver" data-won={end.won || undefined}>
      <h3>{end.won ? "You win" : end.even ? "A draw" : `${s.name} wins`}</h3>
      <p className="tcHi">{end.won ? s.won : s.lost}</p>
      {end.first && (
        <div className="tcWon">
          <Held id={s.ace} foil={1} />
        </div>
      )}
      <p>
        {end.first ? `Their foil ${cardOf(s.ace).name}, ` : ""}
        {end.packs
          ? `${end.packs} ${end.packs > 1 ? "packs" : "pack"} and `
          : ""}
        {end.curds} curds.
      </p>
      <p className="tcGo">
        {end.packs > 0 && (
          <button className="tcMain" onClick={packs}>
            Open {end.packs > 1 ? "them" : "it"}
          </button>
        )}
        <button className={end.packs ? "" : "tcMain"} onClick={again}>
          Play again
        </button>
        <button onClick={back}>Somebody else</button>
      </p>
    </section>
  )
}
// A pack, in its own wrapper.
const Wrapper = ({ id }: { id: SetId }) => {
  const s = series.find((v) => v.id === id)!
  return (
    <span
      className="tcPack"
      style={{ "--ink": s.ink, "--deep": s.deep } as React.CSSProperties}
    >
      <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
        <path d={s.mark} fill="currentColor" fillRule="evenodd" />
      </svg>
      <b>{s.name}</b>
      <small>5 cards</small>
    </span>
  )
}
let lastSet: SetId = "one"
function Packs({ changed, go }: { changed(): void; go(what: string): void }) {
  const b = box(),
    [set, choose] = useState<SetId>(lastSet),
    [pulls, show] = useState<Pull[]>([]),
    [up, flip] = useState<number[]>([]),
    [torn, rip] = useState(false),
    all = up.length === pulls.length,
    open = () => {
      const got = tear(set)
      if (!got.length) return
      lastSet = set
      rip(true)
      flight.sfx("pop")
      setTimeout(() => {
        rip(false)
        flip([])
        show(got)
        changed()
      }, 520)
    },
    turn = (i: number) => {
      if (up.includes(i)) return
      flip((v) => [...v, i])
      const r = cardOf(pulls[i].id).rare + (pulls[i].foil > 1 ? 2 : 0)
      flight.sfx(r > 4 ? "all" : r > 3 ? "perfect" : r > 2 ? "found" : "tap")
    }
  return pulls.length ? (
    <section className="tcPulls">
      <div>
        {pulls.map((p, i) => (
          <button
            key={i}
            data-up={up.includes(i) || undefined}
            data-rare={cardOf(p.id).rare}
            onClick={() => turn(i)}
            aria-label={up.includes(i) ? cardOf(p.id).name : "Turn it over"}
          >
            <span>
              <Back />
              <CardFace id={p.id} foil={p.foil} />
            </span>
            {up.includes(i) && (
              <small>
                {[
                  p.foil ? finishes[p.foil] : "",
                  p.fresh
                    ? "New"
                    : p.curds
                      ? `Spare, ${p.curds} curds`
                      : p.foil
                        ? ""
                        : "Second one",
                ]
                  .filter(Boolean)
                  .join(", ")}
              </small>
            )}
          </button>
        ))}
      </div>
      <p className="tcGo">
        {!all ? (
          <button
            className="tcMain"
            onClick={() =>
              pulls.forEach((_, i) => setTimeout(() => turn(i), i * 170))
            }
          >
            Turn them all over
          </button>
        ) : (
          <>
            {b.packs > 0 && (
              <button
                className="tcMain"
                onClick={() => {
                  show([])
                  open()
                }}
              >
                Open another ({b.packs})
              </button>
            )}
            <button
              className={b.packs ? "" : "tcMain"}
              onClick={() => show([])}
            >
              Done
            </button>
          </>
        )}
      </p>
    </section>
  ) : (
    <section className="tcStall">
      <div className="tcRack" role="group" aria-label="Which set">
        {series.map((s) => {
          const list = inSet(s.id),
            n = list.filter((c) => b.own[c.id]).length
          return (
            <button
              key={s.id}
              aria-pressed={set === s.id}
              data-torn={(torn && set === s.id) || undefined}
              aria-label={`${s.name}, ${n} of ${list.length}`}
              onClick={() => {
                choose(s.id)
                flight.sfx("tap")
              }}
            >
              <Wrapper id={s.id} />
              <small>
                {n} of {list.length}
              </small>
            </button>
          )
        })}
      </div>
      <div className="tcCounter">
        <h3>
          {b.packs
            ? `${b.packs} ${b.packs > 1 ? "packs" : "pack"} to open`
            : "No packs left"}
        </h3>
        <p className="tcHi">{series.find((s) => s.id === set)!.line}</p>
        <p className="tcGo">
          <button className="tcMain" disabled={!b.packs || torn} onClick={open}>
            Open {series.find((s) => s.id === set)!.name}
          </button>
          <button
            disabled={purse().curds < PRICE}
            onClick={() => {
              if (buyPack()) flight.sfx("coin")
              changed()
            }}
          >
            Buy one for {PRICE} curds
          </button>
          <button onClick={() => go("menu")}>Go and earn some</button>
        </p>
        <p>
          One free every day, one for every 500 curds you earn at anything, and
          one for every game of cards you win. Any pack can be any set.
        </p>
        <details>
          <summary>What are the odds?</summary>
          <p>
            The first four are 78% common, 20% uncommon and 2% rare. The fifth
            is 62% uncommon, 27% rare, 9% very rare and 2% legendary. After ten
            packs with neither of the last two, the next one has one. Any card
            can come out special: 6% are foil, 1.6% are full art and 0.4% are
            gold.
          </p>
        </details>
      </div>
    </section>
  )
}
type Sift = Side | "thing" | "place" | ""
const Sifter = ({ at, to }: { at: Sift; to(v: Sift): void }) => (
  <div className="tcSift" role="group" aria-label="Show">
    {(["", ...sideIds, "thing", "place"] as Sift[]).map((s) => (
      <button
        key={s}
        aria-pressed={at === s}
        style={
          {
            "--ink": s && s in sides ? sides[s as Side].ink : "#f3d6a0",
          } as React.CSSProperties
        }
        onClick={() => to(s)}
      >
        {s === ""
          ? "All"
          : s === "thing"
            ? "Things"
            : s === "place"
              ? "Places"
              : sides[s as Side].name}
      </button>
    ))}
  </div>
)
const sift = (v: Sift) =>
  cards.filter((c) => !v || (c.kind === "who" ? c.side === v : c.kind === v))
type Owned = "all" | "got" | "left"
function Binder({ packs }: { packs(): void }) {
  const b = box(),
    [set, turn] = useState<SetId | "">(""),
    [at, to] = useState<Sift>(""),
    [own, only] = useState<Owned>("all"),
    [up, hold] = useState(""),
    list = sift(at).filter(
      (c) => own === "all" || (own === "got") === !!b.own[c.id],
    ),
    pages = series.filter((s) => !set || s.id === set),
    // What's on either side of the one being held.
    row = pages.flatMap((s) => list.filter((c) => c.set === s.id)),
    step = (by: number) => {
      const i = row.findIndex((c) => c.id === up)
      hold(row[(i + by + row.length) % row.length].id)
      flight.sfx("tap")
    }
  return (
    <section className="tcBinder">
      <div className="tcSets" role="group" aria-label="Sets">
        {series.map((s) => {
          const all = inSet(s.id),
            n = all.filter((c) => b.own[c.id]).length
          return (
            <button
              key={s.id}
              aria-pressed={set === s.id}
              style={
                { "--ink": s.ink, "--deep": s.deep } as React.CSSProperties
              }
              onClick={() => {
                turn(set === s.id ? "" : s.id)
                flight.sfx("tap")
              }}
            >
              <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
                <path d={s.mark} fill="currentColor" fillRule="evenodd" />
              </svg>
              <b>{s.name}</b>
              <small>
                {n === all.length ? (
                  <>
                    <Check size={14} /> All {n}
                  </>
                ) : (
                  `${n} of ${all.length}`
                )}
              </small>
              <i>
                <i style={{ width: (n / all.length) * 100 + "%" }} />
              </i>
            </button>
          )
        })}
      </div>
      <div className="tcFilter">
        <Sifter at={at} to={to} />
        <div className="tcSift tcOwned" role="group" aria-label="Which ones">
          {(
            [
              ["all", "Every card"],
              ["got", "Mine"],
              ["left", "Missing"],
            ] as const
          ).map(([id, name]) => (
            <button key={id} aria-pressed={own === id} onClick={() => only(id)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      {pages.map((s) => {
        const some = list.filter((c) => c.set === s.id)
        if (!some.length) return null
        return (
          <div key={s.id} className="tcLeaf">
            <h3 style={{ color: s.ink }}>
              {s.name}
              <small>
                {b.sets.includes(s.id)
                  ? "The whole set. Nicely done"
                  : `Every card in it pays ${WHOLE.toLocaleString("en-US")} curds`}
              </small>
            </h3>
            <ul className="tcGrid">
              {some.map((c) => {
                const n = b.own[c.id] ?? 0
                return (
                  <li key={c.id}>
                    <button
                      data-none={!n || undefined}
                      onClick={() => (flight.sfx("tap"), hold(c.id))}
                      aria-label={n ? c.name : `Missing: ${c.name}`}
                    >
                      <CardFace id={c.id} foil={b.foil[c.id]} />
                      {n > 1 && <em>×{n}</em>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      {!row.length && (
        <p className="tcLead">
          {own === "got" ? "None of those yet." : "You have all of those."}{" "}
          <button onClick={packs}>Open a pack</button>
        </p>
      )}
      {up && (
        <div
          className="tcUp"
          onClick={(e) => e.target === e.currentTarget && hold("")}
        >
          <Held id={up} foil={b.foil[up]} />
          <p>
            <b>
              {[rank[cardOf(up).rare], finishes[b.foil[up] ?? 0]]
                .filter(Boolean)
                .join(", ")}
            </b>
            {b.own[up]
              ? cardOf(up).line
              : `Still missing. It’s in ${series.find((s) => s.id === cardOf(up).set)!.name} packs.`}
          </p>
          <p className="tcGo">
            <button onClick={() => step(-1)}>Back one</button>
            <button className="tcMain" onClick={() => hold("")}>
              Put it back
            </button>
            <button onClick={() => step(1)}>Next one</button>
          </p>
        </div>
      )}
    </section>
  )
}
function Decks({ changed }: { changed(): void }) {
  const b = box(),
    [at, to] = useState<Sift>(""),
    d = b.decks[b.using],
    n = d.cards.reduce<Record<string, number>>(
      (o, c) => ((o[c] = (o[c] ?? 0) + 1), o),
      {},
    ),
    wrong = legal(d.cards),
    save = () => {
      keepBox()
      changed()
    },
    put = (id: string) => {
      if (d.cards.length >= SIZE || (n[id] ?? 0) >= Math.min(2, b.own[id] ?? 0))
        return flight.sfx("hush")
      d.cards = [...d.cards, id]
      flight.sfx("grab")
      save()
    },
    out = (id: string) => {
      const i = d.cards.indexOf(id)
      d.cards = d.cards.filter((_, j) => j !== i)
      flight.sfx("tap")
      save()
    }
  return (
    <section className="tcDecks">
      <div className="tcDeckTabs" role="group" aria-label="Your decks">
        {b.decks.map((q, i) => (
          <button
            key={i}
            aria-pressed={i === b.using}
            onClick={() => {
              b.using = i
              save()
            }}
          >
            {q.name}
          </button>
        ))}
        {b.decks.length < 5 && (
          <button
            onClick={() => {
              b.decks = [
                ...b.decks,
                { name: `Deck ${b.decks.length + 1}`, cards: build(b.own) },
              ]
              b.using = b.decks.length - 1
              save()
            }}
          >
            New deck
          </button>
        )}
      </div>
      <p className="tcLead">
        <b data-bad={!!wrong || undefined}>
          {wrong || "Ready to play, 20 cards"}
        </b>
        <button
          onClick={() => {
            d.cards = build(b.own)
            flight.sfx("found")
            save()
          }}
        >
          Build the best one I can
        </button>
        <button
          onClick={() => {
            d.cards = []
            save()
          }}
        >
          Empty it
        </button>
      </p>
      <ul className="tcGrid tcIn">
        {Object.keys(n).map((id) => (
          <li key={id}>
            <button
              onClick={() => out(id)}
              aria-label={`Take out ${cardOf(id).name}`}
            >
              <CardFace id={id} foil={b.foil[id]} />
              {n[id] > 1 && <em>×{n[id]}</em>}
            </button>
          </li>
        ))}
      </ul>
      <h3>Tap to add</h3>
      <Sifter at={at} to={to} />
      <ul className="tcGrid">
        {sift(at)
          .filter((c) => b.own[c.id])
          .map((c) => {
            const more = Math.min(2, b.own[c.id]) - (n[c.id] ?? 0)
            return (
              <li key={c.id}>
                <button
                  disabled={more < 1 || d.cards.length >= SIZE}
                  onClick={() => put(c.id)}
                  aria-label={`Add ${c.name}`}
                >
                  <CardFace id={c.id} foil={b.foil[c.id]} />
                  {more > 1 && <em>×{more}</em>}
                </button>
              </li>
            )
          })}
      </ul>
    </section>
  )
}
