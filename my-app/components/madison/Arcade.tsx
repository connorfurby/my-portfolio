"use client"
import { useEffect, useRef, useState } from "react"
import { flight } from "./flight"
import { H, kick, sail, W, wall, type Game } from "./games"
import { RotateCcw, X } from "./icons"
import { count } from "./count"

export const cabinets = {
  kick: {
    name: "Field goal",
    where: "Camp Randall",
    how: "Tap to set your line, then tap again for power. Get past the white mark.",
    make: kick,
    unit: "points",
  },
  sail: {
    name: "Ice boat",
    where: "Lake Mendota",
    how: "Drag, or use the arrow keys, to steer. Aim for the gaps and grab the W flags.",
    make: sail,
    unit: "points",
  },
  wall: {
    name: "Mt. Mendota",
    where: "The Bakke",
    how: "Tap a lit hold to grab it. Green ones rest your grip. Orange ones crumble.",
    make: wall,
    unit: "feet",
  },
} as const
export type Cabinet = keyof typeof cabinets
const key = (id: Cabinet) => "madison-best-" + id
export const best = (id: Cabinet) => {
  try {
    return Number(localStorage.getItem(key(id))) || 0
  } catch {
    return 0
  }
}
export default function Arcade({
  id,
  close,
}: {
  id: Cabinet | null
  close: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    screen = useRef<HTMLCanvasElement>(null),
    line = useRef<HTMLParagraphElement>(null),
    [stage, set] = useState<"start" | "on" | "over">("start"),
    [end, tell] = useState({ line: "", score: 0, best: 0, fresh: false }),
    start = useRef(() => {})
  useEffect(() => {
    if (!id) return
    const c = screen.current!.getContext("2d")!,
      { make } = cabinets[id],
      hear = (s: "good" | "bad" | "hit") =>
        void flight.sfx(
          s === "good" ? "found" : s === "bad" ? "splash" : "chalk",
        )
    let game: Game = make(hear),
      on = false,
      frame = 0,
      last = 0,
      since = 0,
      said = ""
    set("start")
    box.current?.showModal()
    box.current?.focus()
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.034, (now - last) / 1000)
      last = now
      if (on) {
        game.step(dt)
        const why = game.over()
        if (why) {
          on = false
          since = now
          const score = game.score(),
            was = best(id)
          if (score > was)
            try {
              localStorage.setItem(key(id), String(score))
            } catch {}
          tell({
            line: why,
            score,
            best: Math.max(was, score),
            fresh: score > was,
          })
          set("over")
        }
      }
      game.draw(c, now / 1000)
      const text = game.hud()
      if (text !== said && line.current) line.current.textContent = said = text
    }
    start.current = () => {
      // A tap that lands a moment late shouldn't skip the score.
      if (performance.now() - since < 450) return
      game = make(hear)
      on = true
      set("on")
      count("/game/" + id)
      screen.current?.focus()
    }
    frame = requestAnimationFrame((now) => tick((last = now)))
    const el = screen.current!
    const spot = (e: PointerEvent): [number, number] => {
      const r = el.getBoundingClientRect()
      return [
        ((e.clientX - r.left) / r.width) * W,
        ((e.clientY - r.top) / r.height) * H,
      ]
    }
    const down = (e: PointerEvent) => {
      e.preventDefault()
      if (!on) return start.current()
      el.setPointerCapture(e.pointerId)
      game.tap(...spot(e))
    }
    const move = (e: PointerEvent) => {
      if (on) game.move(...spot(e), e.pointerType === "mouse" || e.buttons > 0)
    }
    const keys = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === "escape" || k === "tab") return
      const press = (e.target as HTMLElement).closest?.("button")
      if (press && (k === " " || k === "enter")) return
      if (/^( |enter|arrow.*|a|d|w|s)$/.test(k)) e.preventDefault()
      e.stopPropagation()
      if (e.type === "keydown") {
        if (e.repeat) return
        if (!on && (k === " " || k === "enter")) return start.current()
      }
      if (on) game.key(k, e.type === "keydown")
    }
    const dialog = box.current!
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    dialog.addEventListener("keydown", keys)
    dialog.addEventListener("keyup", keys)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      dialog.removeEventListener("keydown", keys)
      dialog.removeEventListener("keyup", keys)
      dialog.close()
    }
  }, [id])
  const game = id && cabinets[id]
  return (
    <dialog
      className="eggBook arcadeBox"
      ref={box}
      tabIndex={-1}
      aria-label={game ? game.name : "Game"}
      onClose={() => id && close()}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <header>
        <h2>
          {game?.name}
          <small>{game?.where}</small>
        </h2>
        <button aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
      </header>
      <p className="gameLine" ref={line} />
      <div className="gameScreen">
        <canvas
          ref={screen}
          width={W}
          height={H}
          tabIndex={0}
          aria-label={game?.how}
        />
        {stage !== "on" && (
          <div className="gameCard">
            {stage === "start" ? (
              <p>{game?.how}</p>
            ) : (
              <p role="status">
                <b>
                  {end.score} {game?.unit}
                </b>
                {end.line}
                <span>
                  {end.fresh
                    ? "That’s your best yet."
                    : "Your best is " + end.best + "."}
                </span>
              </p>
            )}
            <button onClick={() => start.current()}>
              {stage === "start" ? (
                "Play"
              ) : (
                <>
                  <RotateCcw size={18} /> Again
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </dialog>
  )
}
