"use client"
import {
  gameOf,
  goalsAt,
  playing,
  twistAt,
  twists,
  type Graded,
} from "./ladder"
import { Outcome, Pips } from "./Levels"
import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { X } from "./icons"
import type { Spec } from "./pastimes"
import type { Frame, Result } from "./play"

const Lines = dynamic(() => import("./Lines"), { ssr: false })
// What goes over the picture during a sport: the score, a bar for the timing,
// the buttons, and how it went. The numbers change every frame, so they are
// written straight to the page and only when they are different.
export type Shown = {
  frame: Frame | null
  // The word in the middle, counted so the same one can come twice.
  call: string
  bad: boolean
  calls: number
}
export type Ended = Result & {
  best: number
  fresh: boolean
  paid: number
  g: Graded | null
}
export default function SportHud({
  spec,
  shown,
  end,
  press,
  stop,
  again,
}: {
  spec: Spec
  shown: Shown
  end: Ended | null
  press(which: "main" | "second" | "left", down: boolean): void
  stop(): void
  again(): void
}) {
  const big = useRef<HTMLElement>(null),
    small = useRef<HTMLSpanElement>(null),
    bar = useRef<HTMLDivElement>(null),
    fill = useRef<HTMLElement>(null),
    good = useRef<HTMLElement>(null),
    main = useRef<HTMLButtonElement>(null),
    second = useRef<HTMLButtonElement>(null),
    word = useRef<HTMLParagraphElement>(null),
    [hint, tell] = useState(true)
  useEffect(() => {
    // Once is enough for the ones that come and go.
    const t = setTimeout(() => tell(false), spec.loose ? 7000 : 11_000)
    return () => clearTimeout(t)
  }, [spec])
  useEffect(() => {
    let raf = 0,
      calls = 0,
      gone = 0
    const was: Record<string, string> = {}
    const put = (k: string, v: string, set: (v: string) => void) => {
      if (was[k] === v) return
      was[k] = v
      set(v)
    }
    const paint = () => {
      raf = requestAnimationFrame(paint)
      const f = shown.frame
      if (!f) return
      put("big", f.big, (v) => big.current && (big.current.textContent = v))
      put(
        "small",
        f.small,
        (v) => small.current && (small.current.textContent = v),
      )
      put("on", String(f.bar >= 0), (v) => {
        if (bar.current) bar.current.dataset.on = v
      })
      if (f.bar >= 0) {
        put("fill", f.bar.toFixed(3), (v) => {
          if (fill.current) fill.current.style.transform = `scaleX(${v})`
        })
        put("good", `${f.lo.toFixed(3)} ${f.hi.toFixed(3)}`, () => {
          const s = good.current?.style
          if (!s) return
          s.left = f.lo * 100 + "%"
          s.right = (1 - f.hi) * 100 + "%"
        })
        put("ripe", String(f.bar >= f.lo && f.bar <= f.hi), (v) => {
          if (bar.current) bar.current.dataset.ripe = v
        })
      }
      // A label that comes and goes leaves its button where it was.
      put("main", f.main, (v) => {
        const b = main.current
        if (!b) return
        b.dataset.idle = String(!v)
        if (v) b.lastElementChild!.textContent = v
      })
      put("second", f.second, (v) => {
        const b = second.current
        if (!b) return
        b.dataset.idle = String(!v)
        if (v) b.lastElementChild!.textContent = v
      })
      if (shown.calls !== calls && word.current) {
        calls = shown.calls
        word.current.textContent = shown.call
        word.current.dataset.bad = String(shown.bad)
        // Starts the little jump over.
        word.current.getAnimations().forEach((a) => {
          a.cancel()
          a.play()
        })
        gone = performance.now() + 1500
      }
      if (gone && performance.now() > gone && word.current) {
        gone = 0
        word.current.textContent = ""
      }
    }
    paint()
    return () => cancelAnimationFrame(raf)
  }, [shown])
  // A thumb on a button stays on it until it lifts, wherever it slides.
  const hold = (which: "main" | "second" | "left") => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button) return
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.dataset.on = "true"
      press(which, true)
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      delete e.currentTarget.dataset.on
      press(which, false)
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      delete e.currentTarget.dataset.on
      press(which, false)
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  })
  const sides = spec.pads === "sides",
    game = spec.loose ? undefined : gameOf("" + spec.id),
    // Picking another level stops the clock and starts over.
    [picking, choose] = useState(false),
    now = game ? playing() : 0,
    // Which course, before the first one and whenever they like after that.
    [course, courses] = useState(!!spec.lines),
    [fresh, begun] = useState(true)
  return (
    <div className="spHud" data-pads={spec.pads} data-over={!!end}>
      <div className="spScore">
        <b ref={big}>0</b>
        <span ref={small}>{spec.name}</span>
      </div>
      <button className="spStop" onClick={stop}>
        <X size={18} /> {spec.loose ? "Done" : "Stop"}
      </button>
      {game && !end && (
        <button className="spLevel" onClick={() => choose((v) => !v)}>
          Level {now}
        </button>
      )}
      {game && picking && !end && (
        <div className="finale spPick" role="dialog" aria-label="Level">
          <b>{spec.name}</b>
          <Pips id={game.id} />
          <div className="resultKeys">
            <button
              className="main"
              onClick={() => {
                choose(false)
                again()
              }}
            >
              Start over at this level
            </button>
            <button onClick={() => choose(false)}>Back</button>
          </div>
        </div>
      )}
      {spec.lines && !end && !picking && (
        <button className="spLevel spLines" onClick={() => courses((v) => !v)}>
          Courses
        </button>
      )}
      {spec.lines && course && (
        <Lines
          pick={() => {
            courses(false)
            begun(false)
            again()
          }}
          close={fresh ? undefined : () => courses(false)}
        />
      )}
      <p className="spCall" ref={word} aria-live="polite" />
      {!end && (
        <>
          <div className="spBar" ref={bar} aria-hidden>
            <em ref={good} />
            <i ref={fill} />
          </div>
          {sides && (
            <button className="spLeft" {...hold("left")}>
              <kbd>A</kbd> <span>{spec.left}</span>
            </button>
          )}
          <button className="spMain" ref={main} {...hold("main")}>
            <kbd>{sides ? "D" : "Space"}</kbd> <span />
          </button>
          <button className="spSecond" ref={second} {...hold("second")}>
            <kbd>{sides ? "Space" : "E"}</kbd> <span />
          </button>
          {hint && !course && (
            <p className="roamHint spHint">
              <b>{spec.goal}</b>
              {game && (
                <span className="spAim">
                  {twistAt(game, now)
                    .map((t) => twists[t][0] + ". ")
                    .join("")}
                  Stars at {goalsAt(game, now).join(", ")}
                </span>
              )}
              <span className="forKeys">{spec.keys}</span>
              <span className="forThumbs">{spec.thumbs}</span>
            </p>
          )}
        </>
      )}
      {end && !course && (
        <div className="finale spEnd" role="dialog" aria-label="How it went">
          <b>{end.score}</b>
          <p>{end.text}</p>
          <Outcome g={end.g} next={again} />
          <ol>
            {end.rows.map(([k, v]) => (
              <li key={k}>
                <span>{k}</span>
                <span>{v}</span>
              </li>
            ))}
            <li>
              <span>{end.fresh ? "New best" : "Your best"}</span>
              <span>{end.best}</span>
            </li>
            <li>
              <span>Curds</span>
              <span>+{end.paid}</span>
            </li>
          </ol>
          <div className="resultKeys">
            <button className="main" autoFocus onClick={again}>
              Again
            </button>
            {spec.lines && (
              <button onClick={() => courses(true)}>Courses</button>
            )}
            <button onClick={stop}>Done</button>
          </div>
        </div>
      )}
    </div>
  )
}
