"use client"
import { TUNED } from "./tuning"
import {
  gameOf,
  goalsAt,
  endless,
  playing,
  twistAt,
  twists,
  type Graded,
} from "./ladder"
import Finale from "./Finale"
import Flightline from "./Flightline"
import { Paused, StartCard, type Mode } from "./GameMenu"
import { keyOf, turfsOf } from "./turfs"
import { bestOf, book, choose as setCourse, menu, tiers } from "./planks"
import { useEffect, useRef, useState } from "react"
import { X } from "./icons"
import type { Spec } from "./pastimes"
import type { Frame, Result } from "./play"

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
const medals = ["Finished", "Bronze", "Silver", "Gold"]
const factsOf = (id: string): [string, string][] => {
  const c = menu.find((c) => c.id === id) ?? menu[0],
    best = bestOf(c.id),
    ever = c.id === "ever"
  return [
    ["Course", tiers[c.tier][0]],
    [
      "Your best",
      ever
        ? best?.far
          ? best.far + " m"
          : "None yet"
        : best?.t
          ? best.t.toFixed(1) + " s"
          : "None yet",
    ],
    ever
      ? ["Finish", "There isn’t one"]
      : best?.t
        ? ["Medal", medals[best.m]]
        : ["Gold time", c.par ? c.par + " s" : "New today"],
  ]
}
export default function SportHud({
  spec,
  shown,
  end,
  press,
  stop,
  again,
  turf,
  shift,
  choose: take,
  wait,
}: {
  spec: Spec
  shown: Shown
  end: Ended | null
  press(which: "main" | "second" | "left", down: boolean): void
  stop(): void
  again(): void
  // Which court it is on, and how to go to another.
  turf: string
  shift(key: string): void
  // One of the numbered choices.
  choose(n: number, on: boolean): void
  // Hold everything still behind a card.
  wait(on: boolean): void
}) {
  const big = useRef<HTMLElement>(null),
    small = useRef<HTMLSpanElement>(null),
    bar = useRef<HTMLDivElement>(null),
    fill = useRef<HTMLElement>(null),
    good = useRef<HTMLElement>(null),
    main = useRef<HTMLButtonElement>(null),
    second = useRef<HTMLButtonElement>(null),
    word = useRef<HTMLParagraphElement>(null),
    row = useRef<HTMLDivElement>(null),
    [chips, deal] = useState<{ name: string; ink?: string }[]>([]),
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
    let had: HTMLElement | null = null
    const put = (k: string, v: string, set: (v: string) => void) => {
      if (was[k] === v) return
      was[k] = v
      set(v)
    }
    const paint = () => {
      raf = requestAnimationFrame(paint)
      const f = shown.frame
      if (!f) return
      // The buttons go away behind a card, and come back with nothing on them.
      if (main.current !== had) {
        had = main.current
        for (const k of ["main", "second", "on", "fill", "good", "ripe"])
          delete was[k]
      }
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
      put("picks", (f.picks ?? []).map((v) => v.name).join("|"), () =>
        deal((f.picks ?? []).map(({ name, ink }) => ({ name, ink }))),
      )
      if (f.picks && row.current)
        f.picks.forEach((v, i) => {
          const b = row.current!.children[i] as HTMLElement | undefined
          if (!b) return
          // Straight off the page, since the buttons themselves come and go.
          const note = v.note === "x" ? "" : (v.note ?? ""),
            on = String(f.picked === i),
            out = String(v.note === "x"),
            word = b.lastElementChild!
          if (word.textContent !== note) word.textContent = note
          if (b.dataset.on !== on) b.dataset.on = on
          if (b.dataset.out !== out) b.dataset.out = out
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
    // The card before it starts, and whenever they want another level.
    [brief, open] = useState(!spec.loose),
    now = game ? playing() : 0,
    elsewhere = spec.loose ? [] : turfsOf("" + spec.id),
    held = brief,
    // Free running has courses where the others have levels.
    [line, onto] = useState(() => (spec.lines ? book().at : "")),
    hold_ = useRef(wait)
  hold_.current = wait
  useEffect(() => {
    hold_.current(held)
  }, [held])
  useEffect(() => () => hold_.current(false), [])
  // New paint in the garage goes straight on what's standing behind the card.
  const redo = useRef(again)
  redo.current = again
  useEffect(() => {
    if (!brief) return
    const fresh = () => redo.current()
    addEventListener(TUNED, fresh)
    return () => removeEventListener(TUNED, fresh)
  }, [brief])
  // On to the next course, once this one has been finished.
  const at = spec.lines && end ? menu.findIndex((c) => c.id === book().at) : -1,
    after =
      at >= 0 && at < menu.length - 3 && bestOf(menu[at].id)?.m
        ? menu[at + 1]
        : null
  return (
    <div className="spHud" data-pads={spec.pads} data-over={!!end}>
      <div className="spScore">
        <b ref={big}>0</b>
        <span ref={small}>{spec.name}</span>
      </div>
      {spec.loose ? (
        <button className="spStop" onClick={stop}>
          <X size={18} /> Done
        </button>
      ) : (
        <Paused
          name={
            spec.name +
            (game && !endless(game.id) && !spec.lines ? ", level " + now : "")
          }
          keys={"" + spec.id}
          thumbs={spec.thumbs}
          live={!end && !held}
          again={again}
          quit={stop}
          choose={() => open(true)}
        />
      )}
      {brief && (
        <StartCard
          id={"" + spec.id}
          name={spec.name}
          line={spec.goal}
          sport
          wet={!!spec.wet}
          keys={"" + spec.id}
          thumbs={spec.thumbs}
          leave={stop}
          facts={spec.lines ? factsOf(line) : undefined}
          verb={spec.lines ? "Run it" : undefined}
          modes={
            spec.lines
              ? menu.map((c): Mode => {
                  const best = bestOf(c.id)
                  return [
                    c.id,
                    c.name,
                    c.line,
                    "v-" + c.id,
                    tiers[c.tier][1],
                    c.id === "ever"
                      ? best?.far
                        ? best.far + " m"
                        : ""
                      : best?.t
                        ? `${best.t.toFixed(1)} s, ${medals[best.m].toLowerCase()}`
                        : "",
                  ]
                })
              : elsewhere.length
                ? [
                    ["", spec.name, spec.line, "o-" + spec.id],
                    ...elsewhere.map((t): Mode => [
                      keyOf(t),
                      t.name,
                      t.line,
                      t.shot ?? "t-" + t.id,
                    ]),
                  ]
                : undefined
          }
          mode={spec.lines ? line : turf}
          choose={(key) => {
            if (!spec.lines) return key !== turf && shift(key)
            setCourse(key)
            onto(key)
            again()
          }}
          start={() => {
            open(false)
            again()
          }}
        >
          {spec.id === "dogfight" && <Flightline />}
        </StartCard>
      )}
      {chips.length > 0 && !end && !held && (
        <div
          className="spPicks"
          data-few={chips.length < 3}
          ref={row}
          role="group"
          aria-label="Choose"
        >
          {chips.map((c, i) => (
            <button
              key={c.name}
              style={{ "--ink": c.ink ?? "#ffcf8a" } as React.CSSProperties}
              onPointerDown={(e) => {
                e.preventDefault()
                e.currentTarget.setPointerCapture(e.pointerId)
                take(i, true)
              }}
              onPointerUp={() => take(i, false)}
              onPointerCancel={() => take(i, false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              <kbd>{i + 1}</kbd>
              <b>{c.name}</b>
              <small />
            </button>
          ))}
        </div>
      )}
      <p className="spCall" ref={word} aria-live="polite" />
      {!end && !held && (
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
          {hint && (
            <p className="roamHint spHint">
              <b>{spec.goal}</b>
              {game && !spec.lines && !endless(game.id) && (
                <span className="spAim">
                  {twistAt(game, now)
                    .map((t) => twists[t][0] + ". ")
                    .join("")}
                  Stars at {goalsAt(game, now).join(", ")}
                </span>
              )}
              {/* The card it started from already said how. */}
              {!game && (
                <>
                  <span className="forKeys">{spec.keys}</span>
                  <span className="forThumbs">{spec.thumbs}</span>
                </>
              )}
            </p>
          )}
        </>
      )}
      {end && !held && (
        <Finale
          name={spec.name}
          big={end.score}
          line={end.text}
          fresh={end.fresh}
          g={spec.lines ? null : end.g}
          next={again}
          rows={[...end.rows, ["Your best", end.best]]}
          pay={end.paid}
          again={{ label: "Again", go: again }}
          others={[
            ...(after
              ? [
                  {
                    label: "Next: " + after.name,
                    go: () => {
                      setCourse(after.id)
                      onto(after.id)
                      again()
                    },
                  },
                ]
              : []),
            spec.lines
              ? { label: "Courses", go: () => open(true) }
              : { label: "Levels", go: () => open(true) },
            { label: "Done", go: stop },
          ]}
        />
      )}
    </div>
  )
}
