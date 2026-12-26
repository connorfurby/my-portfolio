"use client"

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { flight } from "./flight"
import {
  choose,
  depts,
  gameOf,
  letter,
  matching,
  titles,
  TOP,
  type Graded,
} from "./ladder"
import { STAR } from "./Levels"
import { Loot } from "./Lockers"
import { Curd } from "./Wallet"

// How it went, for every game there is: the score running up, the stars landing
// one after another, the grade getting stamped, and then what it was worth.
const say = (n: number) => n.toLocaleString("en-US"),
  moving = () =>
    document.documentElement.dataset.motion === "on" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
// When each part comes in, in seconds.
const COUNT = 0.9,
  FIRST = 0.55,
  EACH = 0.32
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !moving() || !to) return
    let frame = 0
    const from = performance.now(),
      run = (t: number) => {
        const k = Math.min(1, (t - from) / (COUNT * 1000)),
          v = 1 - (1 - k) ** 3
        el.textContent = say(Math.round(to * v))
        if (k < 1) frame = requestAnimationFrame(run)
      }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return (
    <>
      <span ref={ref} aria-hidden>
        {say(to)}
      </span>
      <span className="sr-only">{say(to)}</span>
    </>
  )
}
// Paper squares, off both edges of the screen.
function Confetti({ inks }: { inks: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current,
      c = el?.getContext("2d")
    if (!el || !c || !moving()) return
    // A low picture blown up, so every scrap is a real pixel.
    const W = (el.width = Math.ceil(el.clientWidth / 4)),
      H = (el.height = Math.ceil(el.clientHeight / 4)),
      bits = Array.from({ length: 150 }, (_, i) => {
        const left = i % 2 === 0
        return {
          x: left ? -4 : W + 4,
          y: H * (0.35 + Math.random() * 0.4),
          u: (left ? 1 : -1) * (30 + Math.random() * W * 0.75),
          v: -(50 + Math.random() * 110),
          ink: inks[i % inks.length],
          s: 1 + (i % 3 ? 1 : 2),
          at: FIRST + 0.2 + Math.random() * 0.9,
          spin: Math.random() * 6,
        }
      })
    let frame = 0,
      was = performance.now(),
      t = 0
    const run = (now: number) => {
      const dt = Math.min(0.05, (now - was) / 1000)
      was = now
      t += dt
      c.clearRect(0, 0, W, H)
      let busy = false
      for (const b of bits) {
        if (t < b.at) {
          busy = true
          continue
        }
        if (b.y > H + 6) continue
        busy = true
        b.u *= Math.exp(-dt * 1.5)
        b.v += (46 - b.v) * Math.min(1, dt * 1.7)
        b.x += (b.u + Math.sin(t * 4 + b.spin) * 9) * dt
        b.y += b.v * dt
        c.fillStyle = b.ink
        // Turning over: thin, then wide.
        const turn = Math.abs(Math.sin(t * 6 + b.spin))
        c.fillRect(
          Math.round(b.x),
          Math.round(b.y),
          b.s,
          Math.max(1, Math.round(b.s * turn * 1.5)),
        )
      }
      if (busy) frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
    // Only once, for the screen it arrived on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <canvas className="fnPaper" ref={ref} aria-hidden />
}
export type Key = { label: string; go: () => void }
export default function Finale({
  name,
  big,
  unit,
  line,
  fresh = false,
  won,
  g = null,
  next,
  rows = [],
  pay,
  again,
  others = [],
  children,
  kind,
}: {
  // What it was, for the top corner. The ladder's name for it when left out.
  name?: string
  // The one thing they want to know.
  big: number | string
  unit?: string
  line?: ReactNode
  // Better than they had ever done.
  fresh?: boolean
  won?: boolean
  g?: Graded | null
  // Starts whatever level has just been picked.
  next?: () => void
  rows?: readonly (readonly [string, ReactNode])[]
  pay?: number
  again: Key
  others?: Key[]
  children?: ReactNode
  kind?: string
}) {
  const game = g ? gameOf(g.id) : undefined,
    ink = game ? depts[game.dept].ink : "#ffcf8a",
    stars = g?.stars ?? 0,
    great = won ?? (stars === 3 || fresh),
    up = g ? g.now - g.was : 0,
    raised = g ? letter(g.now) !== letter(g.was) && up > 0 : false,
    more = g && next && stars > 0 && g.level < TOP ? g.level + 1 : 0,
    short = g
      ? (game?.words?.[stars] ??
        say(g.goals[stars] ?? 0) + (game?.unit ? " " + game.unit : ""))
      : "",
    first = useRef<HTMLButtonElement>(null),
    [landed, land] = useState(false)
  useEffect(() => {
    // Not straight away, or a thumb still on Fire picks something.
    const timers = [
      setTimeout(() => {
        land(true)
        first.current?.focus({ preventScroll: true })
      }, 650),
    ]
    if (moving())
      for (let i = 0; i < stars; i++)
        timers.push(
          setTimeout(
            () => flight.sfx(i === 2 ? "all" : "found"),
            (FIRST + EACH * i + 0.12) * 1000,
          ),
        )
    return () => timers.forEach(clearTimeout)
  }, [stars])
  return (
    <div
      className="finale grand"
      role="status"
      data-great={great || undefined}
      data-kind={kind}
      data-ready={landed || undefined}
      style={{ "--ink": ink } as CSSProperties}
    >
      {great && <Confetti inks={["#ffd04a", "#c5203a", "#fff4e0", ink]} />}
      <div className="fnSheet">
        <header className="fnTop">
          <p className="fnName">
            {name ?? game?.name}
            {g && <span>Level {g.level}</span>}
          </p>
          <div className="fnScore">
            <b data-long={String(big).length > 9 || undefined}>
              {typeof big === "number" ? <Count to={big} /> : big}
              {unit && <small>{unit}</small>}
            </b>
            {fresh && <em>New best</em>}
          </div>
          {g && (
            <div
              className="fnStars"
              role="img"
              aria-label={`${stars} of 3 stars`}
            >
              {[0, 1, 2].map((i) => (
                <i
                  key={i}
                  data-on={i < stars || undefined}
                  style={{ "--at": FIRST + EACH * i + "s" } as CSSProperties}
                >
                  <svg viewBox="0 0 9 9" shapeRendering="crispEdges">
                    <path d={STAR} />
                  </svg>
                </i>
              ))}
              <span>
                {stars === 3
                  ? "All three"
                  : `${short} for ${stars ? "the next" : "a star"}`}
              </span>
            </div>
          )}
          {line && <p className="fnLine">{line}</p>}
        </header>
        <div className="fnBody">
          {g && (
            <section className="fnGrade" data-up={raised || undefined}>
              <em>{letter(g.now)}</em>
              <div>
                <p>
                  <b>{titles(g.now)}</b>
                  <span data-down={up < 0 || undefined}>
                    {up > 0 ? `+${up}` : up || "No change"}
                  </span>
                </p>
                <span className="fnBar" aria-hidden>
                  <i style={{ width: Math.min(g.was, g.now) / 10 + "%" }} />
                  {up > 0 && <u style={{ width: up / 10 + "%" }} />}
                </span>
              </div>
            </section>
          )}
          {(rows.length > 0 || !!pay) && (
            <dl className="fnRows">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dd>{typeof v === "number" ? say(v) : v}</dd>
                  <dt>{k}</dt>
                </div>
              ))}
              {!!pay && (
                <div data-pay>
                  <dd>
                    <Curd size={20} /> {say(pay)}
                  </dd>
                  <dt>Curds earned</dt>
                </div>
              )}
            </dl>
          )}
          {g && <Loot game={g.id.replace(/^out-/, "")} stars={stars} />}
          {children}
        </div>
        <footer className="fnKeys">
          {more > 0 && (
            <button
              className="nextUp"
              ref={first}
              onClick={() => {
                choose(g!.id, more)
                next!()
              }}
            >
              {g!.opened ? `Level ${more} is open` : `Play level ${more}`}
            </button>
          )}
          <button
            className={more ? undefined : "main"}
            ref={more ? undefined : first}
            onClick={() => {
              // The same level again, though the next one is open.
              if (g && !matching(g.id) && /again/i.test(again.label))
                choose(g.id, g.level)
              again.go()
            }}
          >
            {again.label}
          </button>
          {others.map((o) => (
            <button key={o.label} onClick={o.go}>
              {o.label}
            </button>
          ))}
        </footer>
      </div>
    </div>
  )
}
