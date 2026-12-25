"use client"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { count } from "./count"
import {
  districtAt,
  districts,
  H,
  kindOf,
  MARKS,
  scores,
  seen,
  SIZE,
  W,
  within,
  X0,
  Z0,
  type Part,
  type Score,
} from "./districts"
import { ArrowRight, Check, X } from "./icons"
import {
  games,
  letter,
  markOf,
  reached,
  report,
  starsOf,
  titles,
  TOP,
  type Dept,
  type Game,
} from "./ladder"
import { called, itemOf, ledger, upNext, type Track } from "./sums"
import { useLadder } from "./Levels"

// Everything there is to finish, on one screen: how far along it all is, what
// every game has been graded, how much of the city has been walked, and the
// records. The Capitol lights up a block at a time as the number goes up.
type Tab = "all" | "games" | "city" | "records"
const tabs: [Tab, string][] = [
    ["all", "Overview"],
    ["games", "Games"],
    ["city", "City"],
    ["records", "Records"],
  ],
  say = (n: number) => n.toLocaleString("en-US"),
  pct = (a: number, b: number) =>
    b ? Math.min(100, Math.floor((a / b) * 100)) : 100
const ART = [
  "...........w...........",
  "...........w...........",
  "..........www..........",
  "..........w.w..........",
  ".........wwwww.........",
  ".......ddddddddd.......",
  "......ddddddddddd......",
  ".....ddddddddddddd.....",
  ".....ddddddddddddd.....",
  "....sssssssssssssss....",
  ".....s.s.s.s.s.s.s.....",
  ".....s.s.s.s.s.s.s.....",
  "....sssssssssssssss....",
  "...sssssssssssssssss...",
  "sssssssssssssssssssssss",
  "s.s.s.sss.s.s.sss.s.s.s",
  "s.s.s.sss.s.s.sss.s.s.s",
  "sssssssssssssssssssssss",
]
const TONES: Record<string, [string, string]> = {
  w: ["#ffd04a", "#3a3150"],
  d: ["#f2e8da", "#332a58"],
  s: ["#e2c39a", "#2b2350"],
}
function Dome({ v }: { v: number }) {
  const blocks = useMemo(() => {
    const all: [number, number, string][] = []
    // From the ground up, and from the middle of each row outward.
    for (let y = ART.length - 1; y >= 0; y--) {
      const row = Array.from(ART[y])
        .map((c, x): [number, string] => [x, c])
        .filter(([, c]) => c !== ".")
      row.sort((a, b) => Math.abs(a[0] - 11) - Math.abs(b[0] - 11))
      row.forEach(([x, c]) => all.push([x, y, c]))
    }
    return all
  }, [])
  const lit = Math.round((blocks.length * v) / 100)
  return (
    <svg
      className="lgDome"
      viewBox={`0 0 ${ART[0].length} ${ART.length}`}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {blocks.map(([x, y, c], i) => (
        <rect
          key={i}
          x={x + 0.06}
          y={y + 0.06}
          width={0.88}
          height={0.88}
          fill={TONES[c][i < lit ? 0 : 1]}
        />
      ))}
    </svg>
  )
}
const Bar = ({
  v,
  ink,
  ticks,
}: {
  v: number
  ink: string
  ticks?: boolean
}) => (
  <span className="lgBar" aria-hidden>
    <i style={{ width: v + "%", background: ink }} />
    {ticks &&
      MARKS.slice(0, 3).map((m) => <em key={m} style={{ left: m + "%" }} />)}
  </span>
)
const Pic = ({ id }: { id: string }) => (
  <Image
    src={"/imgs/explore/s/" + id + ".webp"}
    width={832}
    height={468}
    unoptimized
    loading="lazy"
    alt=""
  />
)
const STAR = "M4 0h1v2h1v1h3v1H8v1H7v2h1v2H6V8H3v1H1V7h1V5H1V4H0V3h3V2h1z"
const Star = ({ on }: { on: boolean }) => (
  <svg
    viewBox="0 0 9 9"
    width={9}
    height={9}
    shapeRendering="crispEdges"
    data-on={on}
    aria-hidden
  >
    <path d={STAR} />
  </svg>
)

// ------------------------------------------------------------------ the games
type Sort = "all" | "new" | "near" | "done"
const sorts: [Sort, string][] = [
  ["all", "All"],
  ["new", "Not played"],
  ["near", "Stars left"],
  ["done", "Finished"],
]
function Games({ can, play }: { can: boolean; play: (v: Game) => void }) {
  const r = report(),
    [only, see] = useState<Dept | "all">("all"),
    [by, sort] = useState<Sort>("all"),
    keep = (v: Game) =>
      by === "all" ||
      (by === "new"
        ? !markOf(v.id).n
        : by === "done"
          ? starsOf(v.id) === TOP * 3
          : markOf(v.id).n > 0 && starsOf(v.id) < TOP * 3),
    shown = r.depts
      .filter((d) => only === "all" || only === d.id)
      .map((d) => ({ ...d, games: d.games.filter(keep) }))
      .filter((d) => d.games.length)
  return (
    <>
      <div className="lgDepts" role="group" aria-label="Show one kind">
        <button aria-pressed={only === "all"} onClick={() => see("all")}>
          <em>{r.taken ? r.gpa.toFixed(2) : "–"}</em>
          <b>Everything</b>
          <small>
            {r.taken} of {games.length} played
          </small>
        </button>
        {r.depts.map((d) => (
          <button
            key={d.id}
            aria-pressed={only === d.id}
            style={{ "--ink": d.ink } as React.CSSProperties}
            onClick={() => see(only === d.id ? "all" : d.id)}
          >
            <em>{d.now ? letter(d.now) : "–"}</em>
            <b>{d.name}</b>
            <small>
              {d.taken} of {d.games.length} played
            </small>
          </button>
        ))}
      </div>
      <div className="lgSort" role="group" aria-label="Which ones">
        {sorts.map(([k, name]) => (
          <button key={k} aria-pressed={by === k} onClick={() => sort(k)}>
            {name}
          </button>
        ))}
      </div>
      {!shown.length && <p className="lgNone">Nothing here yet.</p>}
      {shown.map((d) => (
        <section key={d.id} style={{ "--ink": d.ink } as React.CSSProperties}>
          <h3>
            <i aria-hidden />
            {d.name}
          </h3>
          <ul className="lgGames">
            {d.games.map((v) => {
              const m = markOf(v.id),
                far = reached(v.id),
                item = itemOf(v.id)
              return (
                <li key={v.id}>
                  <button
                    disabled={!can}
                    data-new={!m.n}
                    onClick={() => play(v)}
                  >
                    <span className="lgPic">
                      <Pic id={item ? (item.shot ?? item.id) : "roam"} />
                      <em>{m.n ? letter(m.r) : "New"}</em>
                    </span>
                    <span className="lgSay">
                      <b>{v.name}</b>
                      <small>
                        {m.n
                          ? `${titles(m.r)}. Best ${say(m.b)}`
                          : (item?.line ?? "Not played yet")}
                      </small>
                    </span>
                    <span
                      className="lgLevels"
                      role="img"
                      aria-label={`Level ${far} of ${TOP}, ${starsOf(v.id)} of ${TOP * 3} stars`}
                    >
                      {Array.from({ length: TOP }, (_, i) => (
                        <i key={i} data-n={m.s[i] ?? 0} data-open={i < far} />
                      ))}
                    </span>
                    <span className="lgStars">
                      <Star on={starsOf(v.id) > 0} />
                      {starsOf(v.id)} of {TOP * 3}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <p className="lgNote">
        One star opens the next level. Grades go up fast and come down slowly.
      </p>
    </>
  )
}

// ------------------------------------------------------------------- the city
const mix = (ink: string, k: number) => {
  const n = parseInt(ink.slice(1), 16),
    f = (s: number, dark: number) =>
      Math.round(((n >> s) & 255) * k + dark * (1 - k))
  return `rgb(${f(16, 22)},${f(8, 18)},${f(0, 41)})`
}
const kinds: [keyof Pick<Score, "places" | "folks" | "games">, string][] = [
  ["places", "Places"],
  ["folks", "People"],
  ["games", "Things to do"],
]
const share = (p: Part) => (p.of ? Math.floor((p.done / p.of) * 100) : 100)
function City({ can, go }: { can: boolean; go: (what: string) => void }) {
  const sheet = useRef<HTMLCanvasElement>(null),
    { list } = useMemo(scores, []),
    [pick, choose] = useState(() => {
      // Wherever they have got furthest without finishing.
      const best = list
        .filter((s) => s.all < 100)
        .sort((a, b) => b.all - a.all)[0]
      return list.indexOf(best ?? list[0])
    }),
    s = list[pick]
  // Four pixels to a square, blown up in blocks.
  useEffect(() => {
    const c = sheet.current?.getContext("2d")
    if (!c) return
    c.fillStyle = "#0e0b1c"
    c.fillRect(0, 0, W * 4, H * 4)
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const cell = j * W + i,
          kind = kindOf(cell)
        if (!kind) continue
        const x = X0 + (i + 0.5) * SIZE,
          z = Z0 + (j + 0.5) * SIZE,
          d = kind === 2 ? districts[districts.length - 1] : districtAt(x, z)
        if (!d) continue
        const on = seen(cell),
          mine = d === s.d
        c.fillStyle = mix(
          d.ink,
          (on ? (mine ? 1 : 0.72) : mine ? 0.34 : 0.17) *
            ((i + j) % 2 && on ? 0.94 : 1),
        )
        c.fillRect(i * 4, j * 4, 4, 4)
        if (!on && (i + j) % 2) {
          c.fillStyle = "#0e0b1c50"
          c.fillRect(i * 4, j * 4, 4, 4)
        }
      }
    // Round the one that is picked.
    c.strokeStyle = "#fff4e0"
    c.lineWidth = 2
    if (!s.d.lake) {
      c.beginPath()
      s.d.edge.forEach(([x, z], i) => {
        const u = ((x - X0) / SIZE) * 4,
          v = ((z - Z0) / SIZE) * 4
        if (i) c.lineTo(u, v)
        else c.moveTo(u, v)
      })
      c.closePath()
      c.stroke()
    }
  }, [s])
  const tap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect(),
      x = X0 + ((e.clientX - r.left) / r.width) * W * SIZE,
      z = Z0 + ((e.clientY - r.top) / r.height) * H * SIZE,
      i = districts.findIndex((d) => within(d.edge, x, z))
    if (i >= 0) choose(i)
  }
  // The nearest square of it nobody has stood in yet.
  const fresh = useMemo(() => {
    if (s.d.lake) return "ride-swim"
    let best = "",
      near = 1e9
    for (let c = 0; c < W * H; c++) {
      if (kindOf(c) !== 1 || seen(c)) continue
      const x = X0 + ((c % W) + 0.5) * SIZE,
        z = Z0 + (Math.floor(c / W) + 0.5) * SIZE
      if (districtAt(x, z) !== s.d) continue
      const far = Math.hypot(x - s.d.at[0], z - s.d.at[1])
      if (far < near) {
        near = far
        best = `at-xy_${Math.round(x)}_${Math.round(z)}`
      }
    }
    return best
  }, [s])
  return (
    <div className="lgCity">
      <div className="lgMap">
        <canvas
          ref={sheet}
          width={W * 4}
          height={H * 4}
          onClick={tap}
          aria-hidden
        />
        <div
          className="lgPick"
          style={{ "--ink": s.d.ink } as React.CSSProperties}
        >
          <h3>
            {s.d.name}
            <b>{s.all}%</b>
          </h3>
          <Bar v={s.all} ink={s.d.ink} ticks />
          <p>{s.d.line}</p>
          <dl>
            <div>
              <dt>{s.d.lake ? "Water covered" : "Streets walked"}</dt>
              <dd>{share(s.walked)}%</dd>
            </div>
            {kinds.map(
              ([k, name]) =>
                s[k].of > 0 && (
                  <div key={k}>
                    <dt>{name}</dt>
                    <dd>
                      {s[k].done === s[k].of && <Check size={16} />}
                      {s[k].done} of {s[k].of}
                    </dd>
                  </div>
                ),
            )}
          </dl>
          <div className="lgGo">
            {s.next && (
              <button
                disabled={!can}
                onClick={() => go("roam:at-" + s.next!.id)}
              >
                <small>Not found yet</small>
                {s.next.name}
              </button>
            )}
            {fresh && (
              <button disabled={!can} onClick={() => go("roam:" + fresh)}>
                <small>{s.d.lake ? "Get in" : "Somewhere new"}</small>
                {s.d.lake ? "Swim out" : "Put me there"}
              </button>
            )}
          </div>
        </div>
      </div>
      <ul className="lgHoods">
        {list.map((v, i) => (
          <li key={v.d.id}>
            <button aria-pressed={i === pick} onClick={() => choose(i)}>
              <span>
                {v.d.name}
                <b>{v.all >= 100 ? <Check size={18} /> : v.all + "%"}</b>
              </span>
              <Bar v={v.all} ink={v.d.ink} />
            </button>
          </li>
        ))}
      </ul>
      <p className="lgNote">
        Walk, ride or paddle through somewhere to fill it in. Every quarter of a
        neighborhood pays, and finishing one pays 400 curds.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- the whole of it
export default function Ledger({
  can,
  first = "all",
  start,
  close,
}: {
  can: boolean
  first?: string
  start: (what: string) => void
  close: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLDivElement>(null),
    n = useLadder(),
    [tab, turn] = useState<Tab>(tabs.find(([k]) => k === first)?.[0] ?? "all"),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    book = useMemo(ledger, [n]),
    [shown, climb] = useState(0)
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/progress")
  }, [])
  // The number counts up to where it is, and the blocks with it.
  useEffect(() => {
    if (document.documentElement.dataset.motion !== "on") return climb(book.all)
    let v = 0
    const t = setInterval(() => {
      v = Math.min(book.all, v + Math.max(1, book.all / 24))
      climb(Math.floor(v))
      if (v >= book.all) clearInterval(t)
    }, 34)
    return () => clearInterval(t)
  }, [book.all])
  const go = (what: string) => {
      box.current?.close()
      if (what) setTimeout(() => start(what), 30)
    },
    to = (k: Tab) => {
      turn(k)
      page.current?.scrollTo({ top: 0 })
    },
    open = (t: Track) =>
      tabs.some(([k]) => k === t.go) ? to(t.go as Tab) : go(t.go),
    best = [...games]
      .filter((v) => markOf(v.id).n && starsOf(v.id) < TOP * 3)
      // One short of three stars on the level they are on.
      .sort((a, b) => {
        const f = (v: Game) =>
          (markOf(v.id).s[reached(v.id) - 1] ?? 0) * 100 + starsOf(v.id)
        return f(b) - f(a)
      })[0],
    fresh = games.find((v) => !markOf(v.id).n),
    after = upNext(book.all),
    whole = book.tracks.filter((t) => t.done >= t.of).length
  return (
    <dialog
      className="ledger"
      ref={box}
      tabIndex={-1}
      aria-label="Your progress"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) box.current?.close()
      }}
    >
      <header>
        <h2>Your Madison</h2>
        <nav aria-label="Pages">
          {tabs.map(([k, name]) => (
            <button key={k} aria-pressed={tab === k} onClick={() => to(k)}>
              {name}
            </button>
          ))}
        </nav>
        <button
          className="lgShut"
          aria-label="Close"
          onClick={() => box.current?.close()}
        >
          <X size={20} />
        </button>
      </header>
      <div className="lgPage" ref={page}>
        {tab === "all" && (
          <>
            <div className="lgHero">
              <Dome v={shown} />
              <div>
                <b className="lgAll">
                  {shown}
                  <i>%</i>
                </b>
                <h3>{called(book.all)}</h3>
                <p>
                  {after
                    ? `${after[1]} at ${after[0]}%.`
                    : "Every last block of it."}{" "}
                  {whole > 0 && `${whole} of ${book.tracks.length} finished.`}
                </p>
              </div>
              <div className="lgNext">
                <h4>Closest to done</h4>
                {book.next.map((m) => (
                  <button
                    key={m.name}
                    disabled={!can}
                    onClick={() =>
                      m.go === "progress" ? to("city") : go(m.go)
                    }
                  >
                    <span>
                      <b>{m.name}</b>
                      <small>{m.line}</small>
                    </span>
                    <em>
                      {say(m.now)} of {say(m.goal)}
                    </em>
                    <Bar v={pct(m.now, m.goal)} ink="#ffd04a" />
                  </button>
                ))}
                {[
                  best && { v: best, why: "Stars left to get" },
                  fresh && { v: fresh, why: "Never played" },
                ]
                  .filter((v): v is { v: Game; why: string } => !!v)
                  .slice(0, Math.max(1, 5 - book.next.length))
                  .map(({ v, why }) => (
                    <button key={why} disabled={!can} onClick={() => go(v.go)}>
                      <span>
                        <b>{v.name}</b>
                        <small>{why}</small>
                      </span>
                      <em>Level {reached(v.id)}</em>
                      <ArrowRight size={16} />
                    </button>
                  ))}
              </div>
            </div>
            <ul className="lgTracks">
              {book.tracks.map((t) => {
                const v = pct(t.done, t.of)
                return (
                  <li
                    key={t.id}
                    style={{ "--ink": t.ink } as React.CSSProperties}
                  >
                    <button
                      data-done={v >= 100}
                      disabled={
                        !t.go || (!can && !tabs.some(([k]) => k === t.go))
                      }
                      onClick={() => open(t)}
                    >
                      <Pic id={t.shot} />
                      <span>
                        <b>{t.name}</b>
                        <em>{v >= 100 ? <Check size={20} /> : v + "%"}</em>
                      </span>
                      <Bar v={v} ink={t.ink} />
                      <small>
                        {t.id === "city"
                          ? t.line
                          : `${say(t.done)} of ${say(t.of)}. ${t.line}`}
                      </small>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
        {tab === "games" && <Games can={can} play={(v) => go(v.go)} />}
        {tab === "city" && <City can={can} go={go} />}
        {tab === "records" && (
          <ul className="lgMarks">
            {[...book.marks]
              .sort((a, b) => b.now / b.goal - a.now / a.goal)
              .map((m) => {
                const done = m.now >= m.goal
                return (
                  <li key={m.name}>
                    <button
                      data-done={done}
                      disabled={!can}
                      onClick={() =>
                        m.go === "progress" ? to("city") : go(m.go)
                      }
                    >
                      <i aria-hidden>{done ? <Check size={20} /> : null}</i>
                      <span>
                        <b>{m.name}</b>
                        <small>{m.line}</small>
                      </span>
                      <em>
                        {done
                          ? "Done"
                          : m.goal > 1
                            ? `${say(m.now)} of ${say(m.goal)}`
                            : ""}
                      </em>
                      <Bar
                        v={pct(m.now, m.goal)}
                        ink={done ? "#7ce0a0" : "#ff9a5a"}
                      />
                    </button>
                  </li>
                )
              })}
          </ul>
        )}
      </div>
    </dialog>
  )
}
