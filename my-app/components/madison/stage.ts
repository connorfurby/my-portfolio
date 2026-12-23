"use client"
import { useEffect, useRef, useState } from "react"
import type { Engine, Free } from "./engine"
import { flight, type Track } from "./flight"

// Takes the city away from the scroll bar for as long as something else is
// using it: driving, falling out of a plane, building. Whoever takes it draws
// the camera, and the ride is back where it was afterwards.
export type Kit = {
  engine: Engine
  held: Set<string>
  // The pad under the left thumb, -1 to 1 each way.
  stick: { x: number; y: number }
  // Keys and the pad together.
  steer(): { x: number; y: number }
  // How far the picture has been dragged since last asked, in pixels.
  drag(): { x: number; y: number }
  // Pinches and the wheel, since last asked.
  zoom(): number
  // Whether a dialog is open, so nothing should move.
  busy(): boolean
  view(free: Free): void
}
type Run = (kit: Kit) => {
  frame(dt: number, time: number): void
  key?(k: string): boolean | void
  tap?(x: number, y: number): void
  stop?(): void
}
export function useStage(on: boolean, run: Run, leave: () => void) {
  const [state, set] = useState<"" | "loading" | "ready" | "failed">("")
  const latest = useRef({ run, leave })
  latest.current = { run, leave }
  useEffect(() => {
    if (!on) return
    const html = document.documentElement,
      back = { ...flight.spot },
      held = new Set<string>(),
      stick = { x: 0, y: 0 },
      moved = { x: 0, y: 0, zoom: 0 },
      fingers = new Map<number, [number, number]>()
    let play: ReturnType<Run> | null = null,
      alive = true,
      time = 0,
      pad = -1,
      press = { id: -1, x: 0, y: 0, far: 0, at: 0 }
    set("loading")
    html.dataset.roam = "true"
    const busy = () => !!document.querySelector("dialog[open]")
    const track: Track = (engine, leg, dt) => {
      if (leg !== "roam" || !engine || !alive) return
      play ??= latest.current.run({
        engine,
        held,
        stick,
        steer() {
          let { x, y } = stick
          if (held.has("a") || held.has("arrowleft")) x -= 1
          if (held.has("d") || held.has("arrowright")) x += 1
          if (held.has("w") || held.has("arrowup")) y += 1
          if (held.has("s") || held.has("arrowdown")) y -= 1
          return {
            x: Math.max(-1, Math.min(1, x)),
            y: Math.max(-1, Math.min(1, y)),
          }
        },
        drag() {
          const { x, y } = moved
          moved.x = moved.y = 0
          return { x, y }
        },
        zoom() {
          const z = moved.zoom
          moved.zoom = 0
          return z
        },
        busy,
        view: (free) => void (flight.free = free),
      })
      set("ready")
      time += dt
      play.frame(dt, time)
    }
    const down = (e: KeyboardEvent) => {
      if (busy() || e.metaKey || e.ctrlKey) return held.clear()
      const el = e.target as HTMLElement
      if (el.closest?.("input,textarea,select")) return
      const k = e.key.toLowerCase()
      if (k === "escape") return latest.current.leave()
      if (!e.repeat && play?.key?.(k)) return e.preventDefault()
      if (/^(w|a|s|d|q|e|shift| |arrow(up|down|left|right))$/.test(k)) {
        if (k === " " && el.closest?.("button")) return
        held.add(k)
        e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => held.delete(e.key.toLowerCase()),
      drop = () => held.clear()
    const feel = (e: PointerEvent) => {
      const el = e.target as HTMLElement
      if (e.type === "pointerdown") {
        const grip = el.closest?.("[data-pad]")
        if (grip) {
          pad = e.pointerId
          grip.setPointerCapture(pad)
        } else if (el.closest?.("[data-view]")) {
          fingers.set(e.pointerId, [e.clientX, e.clientY])
          el.setPointerCapture(e.pointerId)
          press = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            far: 0,
            at: e.timeStamp,
          }
        }
      }
      const done = e.type === "pointerup" || e.type === "pointercancel"
      if (e.pointerId === pad) {
        const grip = document.querySelector<HTMLElement>("[data-pad]")
        if (!grip) return
        const r = grip.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5,
          far = Math.max(1, Math.hypot(x, y) / 0.34)
        stick.x = done ? 0 : x / far / 0.34
        stick.y = done ? 0 : -y / far / 0.34
        if (done) pad = -1
        ;(grip.firstElementChild as HTMLElement).style.translate =
          (stick.x * 34).toFixed(1) + "% " + (-stick.y * 34).toFixed(1) + "%"
        return
      }
      const was = fingers.get(e.pointerId)
      if (!was) return
      if (fingers.size === 2) {
        const [a, b] = Array.from(fingers.values()),
          before = Math.hypot(a[0] - b[0], a[1] - b[1])
        fingers.set(e.pointerId, [e.clientX, e.clientY])
        const [c, d] = Array.from(fingers.values())
        moved.zoom += (Math.hypot(c[0] - d[0], c[1] - d[1]) - before) / 160
      } else {
        moved.x += e.clientX - was[0]
        moved.y += e.clientY - was[1]
        press.far += Math.hypot(e.clientX - was[0], e.clientY - was[1])
        fingers.set(e.pointerId, [e.clientX, e.clientY])
      }
      if (done) {
        fingers.delete(e.pointerId)
        if (
          e.type === "pointerup" &&
          e.pointerId === press.id &&
          press.far < 8 &&
          e.timeStamp - press.at < 500
        )
          play?.tap?.(e.clientX / innerWidth, e.clientY / innerHeight)
      }
    }
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest?.("[data-view]"))
        moved.zoom -= e.deltaY / 500
    }
    const kinds = ["pointerdown", "pointermove", "pointerup", "pointercancel"]
    kinds.forEach((k) => document.addEventListener(k, feel as EventListener))
    addEventListener("wheel", wheel, { passive: true })
    addEventListener("keydown", down)
    addEventListener("keyup", up)
    addEventListener("blur", drop)
    void flight.ready().then(() => {
      if (!alive) return
      flight.free = {
        eye: [-420, 160, 420],
        look: [0, 60, 0],
        fov: 40,
        room: false,
      }
      flight.tracks.add(track)
      flight.wake()
      const wait = () => {
        if (!alive || play) return
        if (html.dataset.flight === "off") return set("failed")
        setTimeout(wait, 200)
      }
      wait()
    })
    return () => {
      alive = false
      play?.stop?.()
      flight.tracks.delete(track)
      flight.free = null
      delete html.dataset.roam
      kinds.forEach((k) =>
        document.removeEventListener(k, feel as EventListener),
      )
      removeEventListener("wheel", wheel)
      removeEventListener("keydown", down)
      removeEventListener("keyup", up)
      removeEventListener("blur", drop)
      set("")
      if (back.leg !== "home")
        scrollTo({ top: flight.whereAt(back.leg, back.p), behavior: "instant" })
      flight.wake()
    }
  }, [on])
  return state
}
