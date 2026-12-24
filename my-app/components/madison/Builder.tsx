"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import { cats, grounds, PATH, paints, pieces, ROAD, type Cat } from "./burg"
import { count } from "./count"
import { flight } from "./flight"
import { hamlet, type Hamlet, type Hand } from "./hamlet"
import { Copy, Pause, Play, RotateCcw, X } from "./icons"
import {
  allowed,
  fresh,
  goals,
  gripe,
  happen,
  lights,
  look,
  N,
  old,
  open,
  pack,
  pass,
  reached,
  reward,
  served,
  settle,
  unpack,
  widen,
  type Event as News,
  type Town,
} from "./mayor"
import { earn } from "./purse"
import { useStage } from "./stage"
import Stage from "./StageFrame"

// A town of your own on a raft in the middle of Lake Mendota. Run it as its
// mayor, with money and opinions, or just build. Three of them are kept in this
// browser, and any of them fits in a link.
const SAVE = "madison-towns",
  WEEK = 4.6
type Kept = {
  n: string
  d: string
  f: 0 | 1
  s: number[]
  g: string[]
}
const { round, max, min, floor } = Math
const store = (t: Town): Kept => ({
  n: t.name,
  d: pack(t),
  f: t.free ? 1 : 0,
  s: [t.cash, t.week, t.tax, t.wide, t.pop, t.most, t.happy].map(
    (v) => round(v * 100) / 100,
  ),
  g: t.done,
})
const wake = (k: Kept): Town | null => {
  const got = unpack(k.d)
  if (!got) return null
  const t = fresh(!!k.f),
    [cash, week, tax, wide, pop, most, happy] = k.s
  Object.assign(t, got, {
    name: k.n,
    cash,
    week,
    tax,
    wide,
    pop,
    most,
    happy,
    done: k.g,
    next: week + 12,
  })
  // Everybody back where they were, near enough.
  const beds = t.cells.reduce(
    (n, c) => n + (c ? (pieces[c.k].beds?.[c.size - 1] ?? 0) : 0),
    0,
  )
  t.cells.forEach((c, i) => {
    if (c && beds)
      t.folk[i] = ((pieces[c.k].beds?.[c.size - 1] ?? 0) * pop) / beds
  })
  look(t)
  return t
}
type Shelf = { at: number; towns: (Kept | null)[] }
const shelf = (): Shelf => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE) ?? "null") as Shelf | null
    if (s && Array.isArray(s.towns)) return s
    // The one from before there were three.
    const one = localStorage.getItem("madison-town"),
      got = one && old(one)
    if (got && got.cells.some((c) => c && c.k)) {
      const t = Object.assign(fresh(true), got, { name: "The first raft" })
      return { at: 0, towns: [store(t), null, null] }
    }
  } catch {}
  return { at: 0, towns: [null, null, null] }
}
const sent = (s: string): Town | null => {
  if (!s) return null
  const [v, name, data] = s.split("|")
  const got = v === "2" ? unpack(data ?? "") : old(s)
  if (!got) return null
  return Object.assign(fresh(true), got, {
    name:
      v === "2"
        ? name.replace(/[<>|{}\\]/g, "").slice(0, 28) || "Somebody’s town"
        : "Somebody’s town",
  })
}
const money = (n: number) =>
  (n < 0 ? "−$" : "$") + Math.abs(round(n)).toLocaleString("en-US")
const seasons = ["Spring", "Summer", "Fall", "Winter"]
const Face = ({ at }: { at: number }) => (
  <svg
    viewBox="0 0 9 9"
    width={22}
    height={22}
    shapeRendering="crispEdges"
    aria-hidden
  >
    <path
      fill={at > 0.7 ? "#7fe08a" : at > 0.5 ? "#ffd04a" : "#ff7a6a"}
      d="M2 0h5v1h1v1h1v5H8v1H7v1H2V8H1V7H0V2h1V1h1z"
    />
    <path
      fill="#17102d"
      d={
        "M2 3h1v1H2zM6 3h1v1H6z" +
        (at > 0.7
          ? "M2 5h1v1H2zM6 5h1v1H6zM3 6h3v1H3z"
          : at > 0.5
            ? "M3 6h3v1H3z"
            : "M3 5h3v1H3zM2 6h1v1H2zM6 6h1v1H6z")
      }
    />
  </svg>
)
export default function Builder({
  start,
  leave,
}: {
  start: string
  leave: () => void
}) {
  const kept = useRef<Shelf>(null as unknown as Shelf)
  kept.current ??= shelf()
  const town = useRef<Town>(null as unknown as Town),
    // Nothing chosen yet: whether to be mayor, or which town to go back to.
    [door, setDoor] = useState(() => {
      const t = sent(start)
      if (t) {
        town.current = t
        return false
      }
      town.current = fresh()
      return true
    }),
    guest = useRef(!!sent(start)),
    [, tick] = useState(0),
    [cat, setCat] = useState<Cat>("homes"),
    [tool, setTool] = useState(-2),
    [turn, setTurn] = useState(0),
    [hue, setHue] = useState(0),
    [picked, pick] = useState(-1),
    [speed, setSpeed] = useState(1),
    [brush, setBrush] = useState(false),
    [map, setMap] = useState(false),
    [walk, setWalk] = useState(false),
    [sheet, setSheet] = useState<"" | "goals" | "town">(""),
    [news, setNews] = useState<News | null>(null),
    [note, setNote] = useState(
      start ? "Somebody built this and sent it to you. Change anything." : "",
    ),
    past = useRef<string[]>([]),
    edits = useRef(1),
    three = useRef<Hamlet | null>(null),
    hand = useRef<Hand>(null as unknown as Hand),
    fade = useRef(0)
  const t = town.current
  hand.current = {
    town: t,
    tool,
    turn,
    hue,
    picked,
    brush: brush && !walk,
    map,
    walk,
    edits: edits.current,
  }
  const live = useRef({ speed, door, news, sheet })
  live.current = { speed, door, news, sheet }
  useEffect(() => count("/builder"), [])
  const tell = useCallback((s: string) => {
    setNote(s)
    clearTimeout(fade.current)
    fade.current = window.setTimeout(() => setNote(""), 5200)
  }, [])
  const save = useCallback(() => {
    if (live.current.door || guest.current) return
    const s = kept.current
    s.towns[s.at] = store(town.current)
    try {
      localStorage.setItem(SAVE, JSON.stringify(s))
    } catch {}
  }, [])
  useEffect(() => {
    addEventListener("pagehide", save)
    return () => {
      removeEventListener("pagehide", save)
      save()
    }
  }, [save])
  const redo = () => {
    edits.current++
    look(town.current)
    tick((v) => v + 1)
  }
  // ----------------------------------------------------------------- building
  const back = () => {
    past.current.push(
      JSON.stringify([
        pack(town.current),
        town.current.cash,
        town.current.wide,
      ]),
    )
    if (past.current.length > 40) past.current.shift()
  }
  const tap = (i: number, more: boolean) => {
    const t = town.current,
      was = t.cells[i]
    if (!open(t, i)) return
    if (tool === -2) return pick(was && picked !== i ? i : -1)
    if (tool <= -10) {
      const g = -10 - tool
      if (was) return more ? undefined : tell("Clear the lot first.")
      if (t.land[i] === g) return
      if (!t.free && g && t.cash < 4) return tell("Not enough in the bank.")
      back()
      if (!t.free && g) t.cash -= 4
      t.land[i] = g
      flight.sfx("step")
      return redo()
    }
    if (tool === -1) {
      if (!was) return
      back()
      if (!t.free) t.cash += round(pieces[was.k].cost / 2)
      t.cells[i] = null
      t.folk[i] = 0
      flight.sfx("snow")
      return redo()
    }
    const p = pieces[tool]
    if (was) {
      if (more) return
      if (was.k !== tool)
        return tell(
          `There’s a ${pieces[was.k].name.toLowerCase()} there already. Clear it first.`,
        )
      // Tapped again, it turns.
      if (tool === ROAD || tool === PATH) return
      was.turn = (was.turn + 1) % 4
      setTurn(was.turn)
      flight.sfx("tick")
      return redo()
    }
    if (p.one && t.cells.some((c) => c?.k === tool))
      return tell("One to a town.")
    if (!t.free && t.cash < p.cost) {
      flight.sfx("thud")
      return tell(
        `${p.name} costs ${money(p.cost)}. You have ${money(t.cash)}.`,
      )
    }
    back()
    if (!t.free) t.cash -= p.cost
    t.cells[i] = { k: tool, turn, size: 1, hue }
    t.land[i] = 0
    flight.sfx(tool === ROAD || tool === PATH ? "step" : "bricks")
    if (!t.free && (p.beds || p.jobs) && !reached(t, i))
      tell(
        p.beds
          ? "It needs a street or a path beside it."
          : "It needs a street beside it.",
      )
    redo()
    cheer()
  }
  const cheer = () => {
    const g = reward(town.current)
    if (!g) return
    tell(`${g.name}: ${g.line.toLowerCase()}. +${money(g.pay)}`)
    earn("town", 12, g.name)
    flight.sfx("all")
    tick((v) => v + 1)
  }
  const act = useRef(tap)
  act.current = tap
  const each = useRef(cheer)
  each.current = cheer
  const state = useStage(
    true,
    (kit) => {
      let clock = 0
      const h = hamlet(
        kit,
        () => hand.current,
        (i, more) => act.current(i, more),
      )
      three.current = h
      look(town.current)
      return {
        key(k) {
          if (k === "r") {
            setTurn((v) => (v + 1) % 4)
            return true
          }
          if (k === " " && hand.current.walk) {
            h.jump()
            return true
          }
          if (k === "p") {
            setSpeed((v) => (v ? 0 : 1))
            return true
          }
        },
        tap: (u, v) => h.tap(u, v),
        frame(dt, time) {
          const { speed, door, news } = live.current,
            t = town.current
          if (
            !door &&
            !news &&
            !kit.busy() &&
            (!t.free || t.pop < 1 || time % 1 < 2)
          ) {
            clock += dt * speed
            if (clock > WEEK) {
              clock = 0
              const grew = pass(t)
              if (grew.length) {
                edits.current++
                hand.current.edits = edits.current
                flight.sfx("bricks")
              }
              const e = happen(t)
              if (e) {
                flight.sfx("open")
                setNews(e)
              }
              each.current()
              if (t.week % 4 === 0) save()
              tick((v) => v + 1)
            }
          }
          h.frame(dt, time)
        },
        stop() {
          h.stop()
          three.current = null
        },
      }
    },
    leave,
  )
  // -------------------------------------------------------------------- towns
  const begin = (next: Town, at = kept.current.at) => {
    kept.current.at = at
    guest.current = false
    town.current = next
    past.current = []
    pick(-1)
    setNews(null)
    setSheet("")
    setDoor(false)
    setTool(next.free ? 1 : -2)
    look(next)
    redo()
    flight.sfx("open")
  }
  const slot = () => {
    const s = kept.current.towns.findIndex((v) => !v)
    return s < 0 ? kept.current.at : s
  }
  async function share() {
    const link = `${location.origin}/#build:${encodeURIComponent(`2|${t.name}|${pack(t)}`)}`
    try {
      if (navigator.share && matchMedia("(hover: none)").matches)
        await navigator.share({
          title: `${t.name}, a town I built on Lake Mendota`,
          url: link,
        })
      else {
        await navigator.clipboard.writeText(link)
        tell("Link copied. The whole town is in it.")
      }
    } catch {}
  }
  const lit = lights(t),
    due = goals.filter((g) => !t.done.includes(g.id)),
    c = picked >= 0 ? t.cells[picked] : null,
    p = c && pieces[c.k],
    shown = tool >= 0 ? pieces[tool] : null,
    grown = widen[(t.wide - 10) / 2],
    trouble =
      c && p && !t.free
        ? [
            (p.beds || p.jobs) &&
              !reached(t, picked) &&
              (p.beds ? "No street or path beside it" : "No street beside it"),
            lit < 0.98 && (p.power ?? 0) < 0 && "Not enough power",
            p.beds &&
              t.pop > 110 &&
              !served(t, picked, "fire") &&
              "No fire station nearby",
            p.beds &&
              t.pop > 160 &&
              !served(t, picked, "health") &&
              "No clinic nearby",
            p.beds &&
              t.pop > 110 &&
              !served(t, picked, "school") &&
              "No school nearby",
            p.beds && t.nice[picked] < 0.45 && "Not much to do around here",
          ].filter(Boolean)
        : []
  return (
    <Stage
      title={door ? "Build a town" : t.name}
      line={
        state !== "ready"
          ? "Launching the raft"
          : door
            ? "A raft in the middle of Lake Mendota, and nothing on it"
            : walk
              ? "Out for a walk"
              : ""
      }
      leave={leave}
      pad={walk}
      right={walk ? [{ k: " ", name: "Jump", big: true }] : undefined}
      tools={
        door ? undefined : (
          <>
            <button onClick={() => void share()}>
              <Copy size={18} /> <span>Share</span>
            </button>
            {!walk && (
              <button
                onClick={() => {
                  three.current?.land(t)
                  setWalk(true)
                  pick(-1)
                  setSheet("")
                }}
              >
                <span>Walk around in it</span>
              </button>
            )}
            <button aria-pressed={map} onClick={() => setMap(!map)}>
              <span>{map ? "Hide the mood map" : "Mood map"}</span>
            </button>
            <button onClick={() => setSheet(sheet === "town" ? "" : "town")}>
              <span>Town hall</span>
            </button>
          </>
        )
      }
    >
      {state === "ready" && door && (
        <div className="burgDoor" role="dialog" aria-label="Start a town">
          <div>
            <button onClick={() => begin(fresh(), slot())}>
              <b>Be the mayor</b>
              <span>
                $1,500, one street, and everybody’s opinion. Grow it to 3,000
                people.
              </span>
            </button>
            <button onClick={() => begin(fresh(true), slot())}>
              <b>Just build</b>
              <span>No money, nothing locked, and the whole raft to fill.</span>
            </button>
          </div>
          {kept.current.towns.some(Boolean) && (
            <ul>
              {kept.current.towns.map(
                (k, i) =>
                  k && (
                    <li key={i}>
                      <button
                        onClick={() => {
                          const w = wake(k)
                          if (w) begin(w, i)
                        }}
                      >
                        <b>{k.n}</b>
                        <span>
                          {k.f
                            ? "Just building"
                            : `${round(k.s[4]).toLocaleString("en-US")} people, week ${k.s[1]}`}
                        </span>
                      </button>
                      <button
                        aria-label={`Forget ${k.n}`}
                        onClick={() => {
                          kept.current.towns[i] = null
                          try {
                            localStorage.setItem(
                              SAVE,
                              JSON.stringify(kept.current),
                            )
                          } catch {}
                          tick((v) => v + 1)
                        }}
                      >
                        <X size={16} />
                      </button>
                    </li>
                  ),
              )}
            </ul>
          )}
        </div>
      )}
      {!door && !walk && (
        <>
          <div className="burgStats">
            {!t.free && (
              <>
                <p>
                  <b data-bad={t.cash < 0 || undefined}>{money(t.cash)}</b>
                  <span data-bad={t.income < 0 || undefined}>
                    {t.income < 0 ? "−" : "+"}
                    {money(Math.abs(t.income))} a week
                  </span>
                </p>
                <p>
                  <b>{round(t.pop).toLocaleString("en-US")}</b>
                  <span>people</span>
                </p>
                <p>
                  <b>
                    <Face at={t.happy} /> {round(t.happy * 100)}%
                  </b>
                  <span>happy</span>
                </p>
                <p>
                  <b data-bad={lit < 0.98 || undefined}>
                    {round(t.used)}/{t.made}
                  </b>
                  <span>power</span>
                </p>
                <div
                  role="group"
                  aria-label={`${seasons[floor(t.week / 13) % 4]}, year ${floor(t.week / 52) + 1}`}
                >
                  <button
                    aria-pressed={!speed}
                    aria-label="Pause"
                    onClick={() => setSpeed(0)}
                  >
                    <Pause size={16} />
                  </button>
                  <button
                    aria-pressed={speed === 1}
                    aria-label="Normal speed"
                    onClick={() => setSpeed(1)}
                  >
                    <Play size={16} />
                  </button>
                  <button
                    aria-pressed={speed > 1}
                    aria-label="Fast"
                    onClick={() => setSpeed(4)}
                  >
                    <Play size={16} />
                    <Play size={16} />
                  </button>
                </div>
                <button
                  className="burgGoals"
                  aria-expanded={sheet === "goals"}
                  onClick={() => setSheet(sheet === "goals" ? "" : "goals")}
                >
                  <b>
                    {t.done.length}/{goals.length}
                  </b>
                  <span>goals</span>
                </button>
              </>
            )}
          </div>
          {sheet && (
            <section
              className="burgSheet"
              aria-label={sheet === "goals" ? "Goals" : "Town hall"}
            >
              <button
                className="burgShut"
                aria-label="Close"
                onClick={() => setSheet("")}
              >
                <X size={18} />
              </button>
              {sheet === "goals" ? (
                <>
                  <h3>What’s next</h3>
                  {due.length ? (
                    <ol>
                      {due.slice(0, 4).map((g) => {
                        const at = min(g.of, max(0, g.now(t)))
                        return (
                          <li key={g.id}>
                            <b>{g.name}</b>
                            <span>{g.line}</span>
                            <em>+{money(g.pay)}</em>
                            <i
                              style={
                                { "--at": at / g.of } as React.CSSProperties
                              }
                              role="img"
                              aria-label={`${at} of ${g.of}`}
                            />
                          </li>
                        )
                      })}
                    </ol>
                  ) : (
                    <p>That’s all of them. They’ve named a street after you.</p>
                  )}
                </>
              ) : (
                <>
                  <h3>Town hall</h3>
                  <label>
                    Name
                    <input
                      value={t.name}
                      maxLength={28}
                      onChange={(e) => {
                        t.name = e.target.value
                        tick((v) => v + 1)
                      }}
                    />
                  </label>
                  {!t.free && (
                    <>
                      <label>
                        Taxes, {t.tax}%
                        <input
                          type="range"
                          min={3}
                          max={18}
                          value={t.tax}
                          onChange={(e) => {
                            t.tax = Number(e.target.value)
                            tick((v) => v + 1)
                          }}
                        />
                      </label>
                      <dl>
                        <div>
                          <dt>Looking for work</dt>
                          <dd>
                            {max(
                              0,
                              round(t.pop * 0.55 - t.work),
                            ).toLocaleString("en-US")}
                          </dd>
                        </div>
                        <div>
                          <dt>Jobs open</dt>
                          <dd>
                            {max(0, t.jobs - t.work).toLocaleString("en-US")}
                          </dd>
                        </div>
                        <div>
                          <dt>Date</dt>
                          <dd>
                            {seasons[floor(t.week / 13) % 4]}, year{" "}
                            {floor(t.week / 52) + 1}
                          </dd>
                        </div>
                      </dl>
                    </>
                  )}
                  {t.wide < N && (
                    <button
                      disabled={t.cash < grown}
                      onClick={() => {
                        back()
                        t.cash -= grown
                        t.wide += 2
                        flight.sfx("all")
                        redo()
                      }}
                    >
                      Build the raft out, {money(grown)}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      save()
                      setSheet("")
                      setTool(-2)
                      pick(-1)
                      guest.current = false
                      setDoor(true)
                    }}
                  >
                    My towns
                  </button>
                </>
              )}
            </section>
          )}
          {news && (
            <section className="burgNews" role="dialog" aria-label={news.title}>
              <h3>{news.title}</h3>
              <p>{news.text}</p>
              <div>
                {news.picks.map((k) => (
                  <button
                    key={k.say}
                    onClick={() => {
                      settle(t, k)
                      setNews(null)
                      tell(k.after)
                      flight.sfx(k.cash && k.cash > 0 ? "coin" : "tap")
                      tick((v) => v + 1)
                    }}
                  >
                    <b>{k.say}</b>
                    <small>
                      {[
                        k.cash && (k.cash > 0 ? "+" : "") + money(k.cash),
                        k.mood && (k.mood > 0 ? "Happier" : "Grumpier"),
                        k.boom && "Shops do well",
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </small>
                  </button>
                ))}
              </div>
            </section>
          )}
          <div className="burgDock" hidden={!!sheet}>
            <p className="burgSay">
              {note ||
                gripe(t) ||
                `${pieces.length} things to build, and nobody to pay for them`}
            </p>
            {c && p ? (
              <div className="burgCard">
                <div>
                  <b>
                    {p.name}
                    {(p.beds || (p.jobs?.length ?? 0) > 1) && (
                      <small> size {c.size} of 3</small>
                    )}
                  </b>
                  <span>
                    {t.free
                      ? p.line
                      : p.beds
                        ? `${round(t.folk[picked])} of ${p.beds[c.size - 1]} beds taken`
                        : p.jobs
                          ? `${p.jobs[min(c.size, p.jobs.length) - 1]} jobs`
                          : p.line}
                  </span>
                  {trouble.map((v) => (
                    <em key={String(v)}>{v}</em>
                  ))}
                </div>
                <div className="burgActs">
                  {t.free && (p.beds || (p.jobs?.length ?? 0) > 1) && (
                    <button
                      onClick={() => {
                        back()
                        c.size = (c.size % 3) + 1
                        redo()
                      }}
                    >
                      Size
                    </button>
                  )}
                  <button
                    onClick={() => {
                      back()
                      c.turn = (c.turn + 1) % 4
                      redo()
                    }}
                  >
                    Turn
                  </button>
                  <button
                    onClick={() => {
                      back()
                      if (!t.free) t.cash += round(p.cost / 2)
                      t.cells[picked] = null
                      t.folk[picked] = 0
                      pick(-1)
                      flight.sfx("snow")
                      redo()
                    }}
                  >
                    Clear{t.free ? "" : `, +${money(p.cost / 2)}`}
                  </button>
                  <button aria-label="Close" onClick={() => pick(-1)}>
                    <X size={16} />
                  </button>
                </div>
                {c.k !== ROAD && c.k !== PATH && (
                  <div className="burgPaints" role="group" aria-label="Paint">
                    {paints.map((ink, i) => (
                      <button
                        key={i}
                        aria-label={i ? `Paint ${i}` : "As it came"}
                        aria-pressed={c.hue === i}
                        data-plain={!i || undefined}
                        style={
                          i
                            ? {
                                background:
                                  "#" + ink.toString(16).padStart(6, "0"),
                              }
                            : undefined
                        }
                        onClick={() => {
                          c.hue = i
                          redo()
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              shown && (
                <div className="burgCard brush">
                  <div>
                    <b>
                      {shown.name}
                      {!t.free && (
                        <small>
                          {" "}
                          {money(shown.cost)}
                          {shown.keep >= 1
                            ? `, ${money(shown.keep)} a week`
                            : ""}
                        </small>
                      )}
                    </b>
                    <span>{shown.line}</span>
                  </div>
                  {tool !== ROAD && tool !== PATH && (
                    <div className="burgPaints" role="group" aria-label="Paint">
                      {paints.map((ink, i) => (
                        <button
                          key={i}
                          aria-label={i ? `Paint ${i}` : "As it comes"}
                          aria-pressed={hue === i}
                          data-plain={!i || undefined}
                          style={
                            i
                              ? {
                                  background:
                                    "#" + ink.toString(16).padStart(6, "0"),
                                }
                              : undefined
                          }
                          onClick={() => setHue(i)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
            <div className="burgKit">
              <button aria-pressed={tool === -2} onClick={() => setTool(-2)}>
                Look
              </button>
              <button
                aria-pressed={tool === -1}
                onClick={() => {
                  setTool(-1)
                  pick(-1)
                }}
              >
                Clear
              </button>
              <button aria-pressed={brush} onClick={() => setBrush(!brush)}>
                {brush ? "Drag builds" : "Drag moves"}
              </button>
              <button
                aria-label="Undo"
                disabled={!past.current.length}
                onClick={() => {
                  const was = past.current.pop()
                  if (!was) return
                  const [d, cash, wide] = JSON.parse(was) as [
                      string,
                      number,
                      number,
                    ],
                    got = unpack(d)
                  if (!got) return
                  t.cells = got.cells
                  t.land = got.land
                  t.cash = cash
                  t.wide = wide
                  pick(-1)
                  redo()
                }}
              >
                <RotateCcw size={18} />
              </button>
              <button
                aria-label="Turn the view left"
                onClick={() => three.current?.turn(-Math.PI / 4)}
              >
                <svg
                  viewBox="0 0 9 9"
                  width={20}
                  height={20}
                  shapeRendering="crispEdges"
                  aria-hidden
                >
                  <path
                    fill="currentColor"
                    d="M3 0h1v5H3zM2 1h1v3H2zM1 2h1v1H1zM4 2h3v1H4zM7 3h1v4H7zM4 7h3v1H4z"
                  />
                </svg>
              </button>
              <button
                aria-label="Turn the view right"
                onClick={() => three.current?.turn(Math.PI / 4)}
              >
                <svg
                  viewBox="0 0 9 9"
                  width={20}
                  height={20}
                  shapeRendering="crispEdges"
                  aria-hidden
                >
                  <path
                    fill="currentColor"
                    d="M5 0h1v5H5zM6 1h1v3H6zM7 2h1v1H7zM2 2h3v1H2zM1 3h1v4H1zM2 7h3v1H2z"
                  />
                </svg>
              </button>
            </div>
            <div className="burgTabs" role="tablist" aria-label="What to build">
              {cats.map((v) => (
                <button
                  key={v.id}
                  role="tab"
                  aria-selected={cat === v.id}
                  onClick={() => setCat(v.id)}
                >
                  {v.name}
                </button>
              ))}
            </div>
            <div className="burgRack">
              {cat === "ground"
                ? grounds.map((g, i) => (
                    <button
                      key={g.id}
                      aria-pressed={tool === -10 - i}
                      onClick={() => {
                        setTool(-10 - i)
                        pick(-1)
                      }}
                    >
                      <i
                        style={{
                          background: "#" + g.ink.toString(16).padStart(6, "0"),
                        }}
                      />
                      <b>{g.name}</b>
                      {!t.free && <small>{i ? "$4" : "Free"}</small>}
                    </button>
                  ))
                : pieces.map((v, i) => {
                    if (v.cat !== cat) return null
                    const ok = allowed(t, v)
                    return (
                      <button
                        key={v.id}
                        aria-pressed={tool === i}
                        disabled={!ok}
                        data-dear={
                          (!t.free && ok && t.cash < v.cost) || undefined
                        }
                        onClick={() => {
                          setTool(i)
                          pick(-1)
                          flight.sfx("tap")
                        }}
                      >
                        <Thumb k={i} />
                        <b>{v.name}</b>
                        {!t.free && (
                          <small>
                            {ok ? money(v.cost) : `${v.need} people`}
                          </small>
                        )}
                      </button>
                    )
                  })}
            </div>
          </div>
        </>
      )}
      {walk && (
        <button
          className="burgBack"
          onClick={() => {
            setWalk(false)
          }}
        >
          Back to building
        </button>
      )}
    </Stage>
  )
}
// A picture of one, from its own boxes: seen from above and to one side, nearest
// drawn last. Done once and kept.
const drawn = new Map<number, string>()
function Thumb({ k }: { k: number }) {
  const [src, set] = useState(drawn.get(k) ?? "")
  useEffect(() => {
    if (drawn.has(k)) return
    const c = document.createElement("canvas"),
      W = 66,
      H = 54
    c.width = W
    c.height = H
    const g = c.getContext("2d")!,
      bits = pieces[k].bits(1, 0),
      tall = Math.max(...bits.map((b) => b[1] + b[4])),
      s = min(3.3, 44 / (tall + 7)),
      at = (x: number, y: number, z: number): [number, number] => [
        W / 2 + (x - z) * 0.78 * s,
        H - 4 - 5.6 * s + (x + z) * 0.42 * s - y * s,
      ],
      tone = (n: number, q: number) =>
        `rgb(${[16, 8, 0].map((v) => min(255, ((n >> v) & 255) * q) | 0).join()})`,
      face = (ink: string, ...p: [number, number][]) => {
        g.fillStyle = ink
        g.beginPath()
        p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
        g.fill()
      }
    bits
      .slice()
      .sort(
        (a, b) =>
          a[0] +
          a[2] +
          a[1] * 0.6 +
          (a[3] + a[5]) * 0.1 -
          (b[0] + b[2] + b[1] * 0.6 + (b[3] + b[5]) * 0.1) -
          (a[3] > 10 ? 40 : 0) +
          (b[3] > 10 ? 40 : 0),
      )
      .forEach(([x, y, z, w, h, d, ink, glow = 0]) => {
        const a = x - w / 2,
          b = x + w / 2,
          e = z - d / 2,
          f = z + d / 2,
          t = y + h,
          up = glow > 0.6 ? 1.1 : 1
        face(
          tone(ink, 1.12 * up),
          at(a, t, e),
          at(b, t, e),
          at(b, t, f),
          at(a, t, f),
        )
        face(
          tone(ink, 0.88 * up),
          at(a, t, f),
          at(b, t, f),
          at(b, y, f),
          at(a, y, f),
        )
        face(
          tone(ink, 0.66 * up),
          at(b, t, f),
          at(b, t, e),
          at(b, y, e),
          at(b, y, f),
        )
      })
    drawn.set(k, c.toDataURL())
    set(drawn.get(k)!)
  }, [k])
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} width={66} height={54} alt="" /> : <i />
}
