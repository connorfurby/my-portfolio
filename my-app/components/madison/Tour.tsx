"use client"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { flight } from "./flight"
import type { Stopover } from "./guide"
import { ArrowRight, Pause, Play, X } from "./icons"
import { resume } from "./stories"
import { address } from "./travel"
import { count } from "./count"

// The whole portfolio in a minute, for somebody with ten more tabs open. The
// page scrolls itself between the stops that matter. Touching the scroll wheel
// or the screen hands the wheel over on the spot.
type Step = {
  board?: string
  // How many screens before the board to pick up the ride, and how long to
  // take getting there and to stay. Seconds.
  lead: number
  go: number
  stay: number
  title: string
  line: string
}
const highlights: Step[] = [
  {
    board: "internships",
    lead: 0,
    go: 9,
    stay: 6,
    title: "Two internships",
    line: "At DistrictZero, response times for at-risk cases fell by roughly 95%.",
  },
  {
    board: "projects",
    lead: 2.6,
    go: 3.4,
    stay: 5.5,
    title: "Projects",
    line: "SlideCentral made slides for more than 100 activities at a school of about 2,800.",
  },
  {
    board: "honors",
    lead: 2.8,
    go: 3.4,
    stay: 5.5,
    title: "Honors",
    line: "A 4.0 at Wisconsin, on the biggest screen in town.",
  },
  {
    board: "leadership",
    lead: 2.4,
    go: 3.2,
    stay: 5.5,
    title: "Leadership",
    line: "President of my fraternity, and I built the software the chapter runs on.",
  },
  {
    board: "skills",
    lead: 2.2,
    go: 3,
    stay: 5,
    title: "Skills",
    line: "What I reach for, set on a climbing wall.",
  },
  {
    board: "contact",
    lead: 2,
    go: 3,
    stay: 1e9,
    title: "That’s the tour",
    line: "The resume has the rest. Or send me a note.",
  },
]
const CUT = 0.72,
  longOf = (steps: Step[]) =>
    steps.reduce(
      (n, s, i) => n + s.go + (s.stay > 99 ? 0 : s.stay) + (i ? CUT : 0),
      0,
    )
const ease = (t: number) => t * t * (3 - 2 * t)
// A shorter one, with only the stops somebody asked for.
const build = (list: Stopover[]): Step[] => [
  ...list.map((s, i) => ({
    ...s,
    lead: i ? 2.5 : 1.2,
    go: 3.2,
    stay: 6.5,
  })),
  highlights[highlights.length - 1],
]
export default function Tour({
  on,
  end,
  only,
}: {
  on: boolean
  end: () => void
  only?: Stopover[] | null
}) {
  const steps = useMemo(() => (only ? build(only) : highlights), [only]),
    length = longOf(steps)
  const [step, at] = useState(0),
    [paused, hold] = useState(false),
    [left, clock] = useState(Math.round(length)),
    [handed, hand] = useState(false),
    [ready, begin] = useState(false)
  const go = useRef({
      skip: () => {},
      pause: (() => {}) as (v: boolean) => void,
    }),
    bar = useRef<HTMLDivElement>(null),
    stop = useRef(end)
  stop.current = end
  const quit = useCallback(() => {
    delete document.documentElement.dataset.warp
    stop.current()
  }, [])
  useEffect(() => {
    if (!on) return
    const html = document.documentElement
    let frame = 0,
      alive = true,
      last = 0,
      i = 0,
      // Cutting, driving, reading.
      phase: "cut" | "go" | "stay" = "go",
      t = 0,
      spent = 0,
      from = 0,
      to = 0,
      still = false,
      told = -1
    at(0)
    hold(false)
    hand(false)
    begin(false)
    html.dataset.tour = "true"
    const jump = (y: number) => scrollTo({ top: y, behavior: "instant" })
    function aim() {
      const s = steps[i]
      to = flight.where(s.board!)
      from =
        i || steps !== highlights ? Math.max(0, to - s.lead * innerHeight) : 0
      jump(from)
    }
    function next() {
      if (i >= steps.length - 1) return
      spent = steps
        .slice(0, i + 1)
        .reduce((n, s, k) => n + s.go + s.stay + (k ? CUT : 0), 0)
      i++
      phase = "cut"
      t = 0
      html.dataset.warp = "out"
      flight.sfx("swish")
    }
    go.current = {
      skip: next,
      pause: (v) => {
        still = v
        hold(v)
      },
    }
    const tick = (now: number) => {
      if (!alive) return
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.1, (now - last) / 1000 || 0)
      last = now
      if (still || document.hidden) return
      t += dt
      const s = steps[i]
      if (s.stay < 99 || phase !== "stay") spent += dt
      if (phase === "cut") {
        if (t > 0.3 && html.dataset.warp === "out") {
          aim()
          at(i)
          html.dataset.warp = "in"
        }
        if (t > CUT) {
          delete html.dataset.warp
          phase = "go"
          t = 0
        }
      }
      if (phase === "go") {
        // Phones change height as they scroll, so the target is measured again.
        to = flight.where(s.board!)
        jump(from + (to - from) * ease(Math.min(1, t / s.go)))
        if (t >= s.go) {
          phase = "stay"
          t = 0
          count("/tour/" + s.board)
        }
      } else if (phase === "stay" && t > s.stay) next()
      const part =
        phase === "cut"
          ? 0
          : phase === "go"
            ? (t / s.go) * 0.4
            : 0.4 + 0.6 * Math.min(1, t / (s.stay > 99 ? 0.01 : s.stay))
      bar.current?.style.setProperty("--part", part.toFixed(3))
      const rest = Math.max(0, Math.ceil(length - spent))
      if (rest !== told) clock((told = rest))
    }
    // Any scroll of their own means they would rather drive.
    const take = (e: Event) => {
      if ((e.target as Element).closest?.(".tour,.board,dialog,header")) return
      if (
        e instanceof KeyboardEvent &&
        !/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| |Escape)$/.test(e.key)
      )
        return
      alive = false
      cancelAnimationFrame(frame)
      delete html.dataset.warp
      delete html.dataset.tour
      count("/tour/took-over")
      if (e instanceof KeyboardEvent && e.key === "Escape") return quit()
      hand(true)
      setTimeout(() => stop.current(), 3600)
    }
    const takes = ["wheel", "touchmove", "keydown"]
    void flight.ready().then(() => {
      if (!alive) return
      if (location.hash) address("/")
      // Held up until the city is really there to drive through.
      const wait = () => {
        if (!alive) return
        if (html.dataset.flight !== "on" && performance.now() - began < 12000)
          return setTimeout(wait, 120)
        takes.forEach((k) => addEventListener(k, take, { passive: true }))
        begin(true)
        aim()
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
      const began = performance.now()
      wait()
    })
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      takes.forEach((k) => removeEventListener(k, take))
      delete html.dataset.tour
      delete html.dataset.warp
    }
  }, [on, quit, steps, length])
  if (!on) return null
  if (handed)
    return (
      <div className="tour handed" role="status">
        <p>
          <b>You’re driving</b>
          <span>Scroll to keep going. The tour is in the compass menu.</span>
        </p>
      </div>
    )
  const s = steps[step],
    final = step === steps.length - 1
  return (
    <section className="tour" aria-label="Tour">
      <div className="tourBar" ref={bar} aria-hidden>
        {steps.map((_, i) => (
          <i
            key={i}
            data-at={i < step ? "done" : i === step ? "now" : "next"}
          />
        ))}
      </div>
      <p aria-live="polite">
        <b>{ready ? s.title : "Warming up the bus"}</b>
        <span>{ready ? s.line : "The city is loading. It won’t be long."}</span>
      </p>
      <div className="tourKeys">
        {final ? (
          <>
            <a
              className="tourMain"
              href={resume}
              target="_blank"
              rel="noreferrer"
            >
              Open resume
            </a>
            <a href="mailto:cfurby@wisc.edu">Email me</a>
          </>
        ) : (
          <>
            <button
              onClick={() => go.current.pause(!paused)}
              aria-label={paused ? "Continue the tour" : "Pause the tour"}
            >
              {paused ? <Play size={20} /> : <Pause size={20} />}
              <span>{left}s</span>
            </button>
            <button onClick={() => go.current.skip()} aria-label="Next stop">
              Next <ArrowRight size={18} />
            </button>
          </>
        )}
        <button onClick={quit} aria-label="End the tour">
          <X size={20} />
        </button>
      </div>
    </section>
  )
}
