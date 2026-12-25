"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { X } from "./icons"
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
import { Stars, useLadder } from "./Levels"

// How good somebody is at everything, on one sheet of paper: a grade for every
// game, a grade point average, and what to work on.
const Line = ({ h, ink }: { h: number[]; ink: string }) => {
  // The last dozen, one step each.
  const list = h.length > 1 ? h : [0, h[0] ?? 0],
    top = Math.max(200, ...list)
  return (
    <svg
      className="gradeLine"
      viewBox="0 0 56 16"
      width={84}
      height={24}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {list.map((v, i) => {
        const w = 56 / list.length,
          y = Math.max(1, Math.round((v / top) * 15))
        return (
          <rect
            key={i}
            x={Math.round(i * w)}
            y={16 - y}
            width={Math.max(2, Math.ceil(w) - 1)}
            height={y}
            fill={ink}
            opacity={0.45 + (0.55 * (i + 1)) / list.length}
          />
        )
      })}
    </svg>
  )
}
export default function Transcript({
  can,
  start,
  close,
}: {
  can: boolean
  start: (what: string) => void
  close: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    n = useLadder(),
    [only, see] = useState<Dept | "all">("all"),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    r = useMemo(report, [n])
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
  }, [])
  const go = (v: Game) => {
      box.current?.close()
      setTimeout(() => start(v.go), 30)
    },
    taken = games.filter((v) => markOf(v.id).n),
    by = (f: (v: Game) => number) => [...taken].sort((a, b) => f(b) - f(a)),
    // The weakest thing they have tried, whatever has a level open and not yet
    // passed, and something new in the thinnest department.
    weak = by((v) => -markOf(v.id).r)[0],
    close_ = by((v) => reached(v.id) * 3 - starsOf(v.id)).find(
      (v) => v !== weak,
    ),
    thin = [...r.depts].sort((a, b) => a.now - b.now),
    fresh = thin.flatMap((d) => d.games).find((v) => !markOf(v.id).n),
    best = by((v) => markOf(v.id).r)[0],
    plan = [
      weak && { v: weak, why: "Your lowest grade" },
      close_ && { v: close_, why: "Stars left to get" },
      fresh && { v: fresh, why: "Never tried" },
    ].filter((v): v is { v: Game; why: string } => !!v)
  return (
    <dialog
      className="eggBook packBox gradeBox"
      ref={box}
      tabIndex={-1}
      aria-label="Report card"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) box.current?.close()
      }}
    >
      <header className="packTop">
        <h2>Report card</h2>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="packPage">
        <div className="gradeTop">
          <div>
            <b>{r.taken ? r.gpa.toFixed(2) : "–"}</b>
            <span>
              Grade point average, from {r.taken} of {games.length} games
            </span>
          </div>
          <div>
            <b>{r.stars}</b>
            <span>stars of {r.most.toLocaleString("en-US")}</span>
          </div>
          <div>
            <b>{best ? letter(markOf(best.id).r) : "–"}</b>
            <span>
              {best ? `Best at ${best.name}` : "Play anything to get a grade"}
            </span>
          </div>
        </div>
        {plan.length > 0 && (
          <section>
            <h3>What to work on</h3>
            <div className="gradePlan">
              {plan.map(({ v, why }) => (
                <button key={why} disabled={!can} onClick={() => go(v)}>
                  <small>{why}</small>
                  <b>{v.name}</b>
                  <span>Level {reached(v.id)}</span>
                </button>
              ))}
            </div>
          </section>
        )}
        <section>
          <h3>By department</h3>
          <div className="gradeDepts" role="group" aria-label="Show only">
            {r.depts.map((d) => (
              <button
                key={d.id}
                aria-pressed={only === d.id}
                style={{ "--ink": d.ink } as React.CSSProperties}
                onClick={() => see(only === d.id ? "all" : d.id)}
              >
                <b>
                  {d.name}
                  <small>
                    {d.taken} of {d.games.length}
                  </small>
                </b>
                <em>{d.now ? letter(d.now) : "–"}</em>
                <i aria-hidden>
                  <i style={{ width: d.now / 10 + "%" }} />
                </i>
              </button>
            ))}
          </div>
        </section>
        {r.depts
          .filter((d) => only === "all" || only === d.id)
          .map((d) => (
            <section key={d.id} className="gradeList">
              <h3>
                <i style={{ background: d.ink }} aria-hidden />
                {d.name}
              </h3>
              <ul>
                {d.games.map((v) => {
                  const m = markOf(v.id),
                    far = reached(v.id)
                  return (
                    <li key={v.id}>
                      <button
                        disabled={!can}
                        data-new={!m.n}
                        onClick={() => go(v)}
                      >
                        <em style={{ color: d.ink }}>{letter(m.r)}</em>
                        <span>
                          <b>{v.name}</b>
                          <small>
                            {m.n
                              ? `${titles(m.r)}. Best ${m.b.toLocaleString("en-US")}, played ${m.n === 1 ? "once" : m.n + " times"}`
                              : "Not taken yet"}
                          </small>
                        </span>
                        {m.n > 0 && <Line h={m.h} ink={d.ink} />}
                        <span className="gradeAt">
                          <Stars n={m.s[far - 1] ?? 0} size={9} />
                          <small>
                            Level {far} of {TOP}
                          </small>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        <p className="deskNone">
          One star opens the next level. Grades go up fast and come down slowly,
          and all of it stays in this browser.
        </p>
      </div>
    </dialog>
  )
}
