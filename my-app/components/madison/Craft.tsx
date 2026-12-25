"use client"
import { grade, off, step, type Graded } from "./ladder"
import { Outcome, Pips } from "./Levels"
import { useEffect, useRef, useState } from "react"
import type { Craft, CraftId, End, World } from "./vessel"
import { flying, jetting } from "./air"
import { won } from "./best"
import { count } from "./count"
import { finished, owns } from "./purse"
import { paints } from "./tuning"
import { fleet } from "./fleet"
import { flight } from "./flight"
import { guard } from "./guard"
import { drawMini } from "./minimap"
import { paddling, skiing } from "./sea"
import { driving } from "./rail"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { current, setTheme } from "./themes"
import { loadTops, type Tops } from "./tops"
import { angling } from "./angling"
import { diving } from "./deep"
import { wakesurfing } from "./surf"
import { towing } from "./tow"
import { mine } from "./wardrobe"
import { sailing, surfing } from "./wind"

// Whatever isn't a car. One frame for all of them: a card that says how it is
// worked, the numbers while it goes, and how it went.
const make: Record<CraftId, (w: World) => Craft> = {
  jetski: skiing,
  wake: (w) => towing(w, false),
  ski: (w) => towing(w, true),
  surf: wakesurfing,
  scuba: diving,
  angle: angling,
  kayak: paddling,
  windsurf: surfing,
  sail: sailing,
  plane: flying,
  jet: jetting,
  train: driving,
}
const HUES = "madison-craft-paint",
  hues = (): Record<string, number> => {
    try {
      return JSON.parse(localStorage.getItem(HUES) ?? "{}") ?? {}
    } catch {
      return {}
    }
  }
const others: CraftId[][] = [
  ["jetski", "wake", "ski", "surf"],
  ["scuba", "angle"],
  ["kayak", "windsurf", "sail"],
  ["plane", "jet", "train"],
]
export default function CraftStage({
  start,
  leave,
}: {
  start: string
  leave: () => void
}) {
  const [first, firstMode] = start.split("@"),
    [id, pick] = useState<CraftId>(
      first in fleet ? (first as CraftId) : "jetski",
    ),
    spec = fleet[id],
    [mode, choose] = useState(firstMode ?? spec.modes?.[0][0] ?? ""),
    [on, go] = useState(false),
    [round, again] = useState(0),
    [hue, dip] = useState(hues),
    [tops, map] = useState<Tops | null>(null),
    [call, shout] = useState<{ text: string; n: number } | null>(null),
    [note, say] = useState(""),
    [end, finish] = useState<
      (End & { best: number; fresh: boolean; g: Graded | null }) | null
    >(null)
  const big = useRef<HTMLElement>(null),
    rows = useRef<HTMLSpanElement>(null),
    bar = useRef<HTMLElement>(null),
    tank = useRef<HTMLSpanElement>(null),
    good = useRef<HTMLElement>(null),
    goal = useRef<HTMLDivElement>(null),
    words = useRef<HTMLElement>(null),
    needle = useRef<HTMLElement>(null),
    vane = useRef<HTMLElement>(null),
    chart = useRef<HTMLCanvasElement>(null),
    parts = useRef({ id, mode, on, round, tops })
  parts.current = { id, mode, on, round, tops }
  useEffect(() => {
    // How tall everything is only matters to things that leave the ground.
    void loadTops()
      .then(map)
      .catch(() => {})
  }, [])
  // Nobody water-skis in February. The lake thaws for as long as this lasts.
  useEffect(() => {
    if (!fleet[id].wet || current.theme.ice < 0.35) return
    const was = { id: current.theme.id, live: current.live }
    setTheme("summer", false, false)
    return () => setTheme(was.id, was.live, false)
  }, [id])
  useEffect(() => {
    if (!call) return
    const t = setTimeout(() => shout(null), 1500)
    return () => clearTimeout(t)
  }, [call])
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => say(""), 4200)
    return () => clearTimeout(t)
  }, [note])
  const state = useStage(
    !spec.tops || !!tops,
    (kit) => {
      let craft: Craft | null = null,
        key = "",
        was = new Set<string>(),
        told = false,
        inked = 0,
        n = 0,
        glance = 0,
        keep = guard(kit.engine)
      const build = () => {
        craft?.drop()
        const p = parts.current
        step("craft-" + p.id + (p.mode ? "-" + p.mode : ""))
        craft = make[p.id]({
          engine: kit.engine,
          tops: p.tops,
          look: mine(),
          mode: p.mode,
          ink: hues()["craft-" + p.id],
          sfx: (s) => void flight.sfx(s),
          shout: (text) => shout({ text, n: n++ }),
          say,
        })
        told = false
        glance = 0
        keep = guard(kit.engine)
        was = new Set()
      }
      const tapped = new Set<string>()
      return {
        key(k) {
          tapped.add(k)
        },
        frame(dt, now) {
          const p = parts.current,
            want = [p.id, p.mode, p.round, !!p.tops].join()
          if (want !== key) {
            key = want
            build()
          }
          if (!craft) return
          const s = fleet[p.id],
            live = p.on && !kit.busy(),
            held = kit.held,
            { x, y } = live ? kit.steer() : { x: 0, y: 0 },
            drag = kit.drag()
          glance = drag.x
            ? Math.max(-2.6, Math.min(2.6, glance - drag.x * 0.006))
            : glance * Math.exp(-dt * 1.8)
          // Waiting on the start card, everything holds its breath.
          const free = craft.frame(live ? Math.min(dt, 0.05) : 0.0004, now, {
            x,
            y,
            down: (k) => live && held.has(k),
            hit: (k) => live && (tapped.has(k) || (held.has(k) && !was.has(k))),
          })
          was = new Set(held)
          tapped.clear()
          const [sx, sy, sz] = free.on ?? [
            craft.at().x,
            free.look[1],
            craft.at().z,
          ]
          if (Math.abs(glance) > 0.02) {
            const [ex, ey, ez] = free.eye,
              c = Math.cos(glance),
              q = Math.sin(glance),
              dx = ex - sx,
              dz = ez - sz,
              [lx, ly, lz] = free.look
            if (Math.hypot(dx, dz) > 1.5) {
              free.eye = [sx + dx * c + dz * q, ey, sz - dx * q + dz * c]
              const k = Math.min(1, Math.abs(glance) * 1.5)
              free.look = [lx + (sx - lx) * k, ly, lz + (sz - lz) * k]
            } else {
              // From the driver's seat it's the head that turns.
              const u = lx - ex,
                v = lz - ez
              free.look = [ex + u * c - v * q, ly, ez + u * q + v * c]
            }
          }
          // Upright, the picture is narrow, so everything stands further back.
          if (innerHeight > innerWidth && !free.room && !free.set) {
            const [ex, ey, ez] = free.eye,
              // Less of it as the lens widens, and none from inside a cockpit.
              far =
                Math.hypot(ex - sx, ez - sz) > 1.5
                  ? 1 + 0.42 * Math.max(0, Math.min(1, (70 - free.fov) / 12))
                  : 1
            free.eye = [
              sx + (ex - sx) * far,
              ey + (far - 1) * 2.2,
              sz + (ez - sz) * far,
            ]
          }
          free.on = [sx, sy, sz]
          if (!free.room) free.eye = keep(dt, p.tops, free.eye, [sx, sy, sz])
          kit.view(free)
          const i = craft.shown(),
            put = (el: HTMLElement | null, text: string) => {
              if (el && el.textContent !== text) el.textContent = text
            }
          put(big.current, i.big)
          if (rows.current) {
            const text = (i.rows ?? []).filter(Boolean).join("\n")
            put(rows.current, text)
          }
          if (tank.current) {
            tank.current.hidden = i.bar === undefined
            tank.current.dataset.bad = String(!!i.bad)
          }
          if (bar.current && i.bar !== undefined)
            bar.current.style.scale = i.bar.toFixed(3) + " 1"
          if (good.current) {
            good.current.hidden = !i.good
            if (i.good) {
              good.current.style.left = i.good[0] * 100 + "%"
              good.current.style.width = (i.good[1] - i.good[0]) * 100 + "%"
            }
          }
          const at = craft.at()
          if (goal.current) {
            goal.current.hidden = !i.goal || !p.on
            goal.current.dataset.bad = String(!!i.bad)
          }
          put(words.current, i.goal ?? "")
          if (needle.current) {
            needle.current.hidden = !i.to
            if (i.to)
              needle.current.style.rotate =
                (at.yaw - Math.atan2(i.to[0] - at.x, i.to[1] - at.z)).toFixed(
                  2,
                ) + "rad"
          }
          if (vane.current) {
            vane.current.hidden = i.wind === undefined
            if (i.wind !== undefined)
              (vane.current.firstElementChild as HTMLElement).style.rotate =
                (at.yaw - i.wind).toFixed(2) + "rad"
          }
          if (chart.current && now - inked > 0.06) {
            inked = now
            drawMini(chart.current, {
              ...at,
              zoom: s.zoom,
              line: craft.line?.(),
              dots: craft.dots?.(),
              to: i.to,
            })
          }
          const done = craft.end()
          if (done && !told) {
            told = true
            const id_ = "craft-" + p.id + (p.mode ? "-" + p.mode : ""),
              before = Number(localStorage.getItem("madison-best-" + id_)) || 0,
              best = won(id_, done.score)
            won("craft-" + p.id, done.score)
            count("/craft/" + p.id)
            const g = grade(id_, done.score)
            finished(
              id_,
              done.score,
              s.name,
              done.score > before && before > 0,
              g,
            )
            setTimeout(
              () => finish({ ...done, g, best, fresh: done.score > before }),
              900,
            )
          }
        },
        stop() {
          off()
          craft?.drop()
        },
      }
    },
    leave,
  )
  const begin = (next: CraftId, which?: string) => {
      finish(null)
      say("")
      shout(null)
      pick(next)
      choose(which ?? fleet[next].modes?.[0][0] ?? "")
      again((n) => n + 1)
      go(false)
    },
    own = "craft-" + id + (mode ? "-" + mode : ""),
    replay = () => {
      finish(null)
      again((n) => n + 1)
      go(true)
    }
  return (
    <Stage
      title={state !== "ready" ? "Getting it ready" : spec.name}
      line={on ? undefined : spec.line}
      leave={leave}
      pad={on && !end && spec.pad ? (spec.pad === "x" ? "x" : true) : undefined}
      left={on && !end ? spec.left : undefined}
      right={
        on && !end && spec.right.length
          ? spec.right.filter(
              (k) => id !== "plane" || k.k !== " " || mode === "mail",
            )
          : undefined
      }
      tools={
        <>
          {on && <button onClick={replay}>Restart</button>}
          <button onClick={() => begin(id)}>How it works</button>
          <button
            onClick={() =>
              dispatchEvent(new CustomEvent("explore", { detail: "juke" }))
            }
          >
            Radio
          </button>
        </>
      }
    >
      {state === "ready" && (
        <div
          className="miniMap still"
          aria-hidden
          hidden={!on || id === "scuba"}
        >
          <canvas ref={chart} />
        </div>
      )}
      <div className="dash craftDash" aria-hidden hidden={!on}>
        <b ref={big} />
        <span className="craftRows" ref={rows} />
        <span className="tank" ref={tank}>
          <em ref={good} />
          <i ref={bar} />
        </span>
        <span className="vane" ref={vane} hidden>
          <i>↑</i> Wind
        </span>
      </div>
      <div className="goal gateway" ref={goal} hidden>
        <i ref={needle} aria-hidden>
          ↑
        </i>
        <b ref={words} />
      </div>
      {call && on && !end && (
        <p className="callout medium" key={call.n}>
          {call.text}
        </p>
      )}
      {note && on && !end && (
        <p className="toast craftNote" role="status">
          {note}
        </p>
      )}
      {!on && state === "ready" && (
        <div className="finale brief" role="dialog" aria-label={spec.name}>
          <b>{spec.name}</b>
          <p className="forKeys">{spec.keys}</p>
          <p className="forThumbs">{spec.thumbs}</p>
          {spec.modes && (
            <div className="briefModes" role="group" aria-label="What to do">
              {spec.modes.map(([m, name, line]) => (
                <button
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => choose(m)}
                >
                  <b>{name}</b>
                  <small>{line}</small>
                </button>
              ))}
            </div>
          )}
          {id !== "train" && (
            <div className="swatches briefInks" role="group" aria-label="Paint">
              {paints
                .filter(([, ink, cost]) => !cost || owns("paint:" + ink))
                .map(([name, ink]) => (
                  <button
                    key={name}
                    aria-label={name}
                    title={name}
                    aria-pressed={(hue["craft-" + id] ?? 0xc5203a) === ink}
                    style={{
                      background: "#" + ink.toString(16).padStart(6, "0"),
                    }}
                    onClick={() => {
                      const next = { ...hue, ["craft-" + id]: ink }
                      dip(next)
                      try {
                        localStorage.setItem(HUES, JSON.stringify(next))
                      } catch {}
                      again((n) => n + 1)
                    }}
                  />
                ))}
            </div>
          )}
          <Pips id={own} pick={() => again((n) => n + 1)} />
          <button className="main" autoFocus onClick={() => go(true)}>
            Start
          </button>
          <details>
            <summary>Take something else out</summary>
            <div className="briefMore">
              {others.flat().map((o) => (
                <button
                  key={o}
                  aria-pressed={o === id}
                  onClick={() => begin(o)}
                >
                  {fleet[o].name}
                </button>
              ))}
            </div>
          </details>
        </div>
      )}
      {end && (
        <div className="finale" role="status">
          <b>
            {end.score.toLocaleString("en-US")} <small>{spec.unit}</small>
          </b>
          <p>
            {end.text}{" "}
            {end.fresh
              ? "That’s your best yet."
              : `Your best is ${end.best.toLocaleString("en-US")}.`}
          </p>
          <Outcome g={end.g} next={replay} />
          {end.rows && (
            <ol>
              {end.rows.map(([a, b]) => (
                <li key={a}>
                  {a} <span>{b}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="resultKeys">
            <button className="main" onClick={replay}>
              Again
            </button>
            <button onClick={() => begin(id)}>Something else</button>
          </div>
        </div>
      )}
    </Stage>
  )
}
