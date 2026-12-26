"use client"
import { rate, twisted, twistOff } from "./twists"
import { useEffect, useRef, useState } from "react"
import type { Engine, Free } from "./engine"
import { flight, type Track } from "./flight"
import { tilt } from "./tilt"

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
  // Whether the mouse is steering the view rather than pointing at it.
  locked(): boolean
  view(free: Free): void
}
type Run = (kit: Kit) => {
  frame(dt: number, time: number): void
  key?(k: string): boolean | void
  tap?(x: number, y: number): void
  // The main button, down and up: a mouse button once the mouse is steering, or
  // a quick tap on the picture. Having this is what makes a click grab the mouse.
  press?(down: boolean): void
  // The other mouse button.
  second?(down: boolean): void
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
      fingers = new Map<number, [number, number]>(),
      // Which on-screen key each thumb is on.
      thumbs = new Map<number, HTMLElement>(),
      slid = new Map<number, [number, number]>()
    let play: ReturnType<Run> | null = null,
      alive = true,
      time = 0,
      pad = -1,
      press = { id: -1, x: 0, y: 0, far: 0, at: 0 }
    set("loading")
    html.dataset.roam = "true"
    // Looked up every few frames, since it means searching the whole page.
    let shut = false,
      beats = 0
    const busy = () => shut
    const track: Track = (engine, leg, dt) => {
      if (leg !== "roam" || !engine || !alive) return
      if (beats++ % 8 === 0) shut = !!document.querySelector("dialog[open]")
      play ??= latest.current.run({
        engine,
        held,
        stick,
        steer() {
          let { x, y } = stick
          if (tilt.on && !x) x = tilt.x
          if (held.has("a") || held.has("arrowleft")) x -= 1
          if (held.has("d") || held.has("arrowright")) x += 1
          if (held.has("w") || held.has("arrowup")) y += 1
          if (held.has("s") || held.has("arrowdown")) y -= 1
          if (twisted("mirror")) x = -x
          return {
            x: Math.max(-1, Math.min(1, x)),
            y: Math.max(-1, Math.min(1, y)),
          }
        },
        drag() {
          const { x, y } = moved
          moved.x = moved.y = 0
          return { x: twisted("mirror") ? -x : x, y: twisted("flip") ? -y : y }
        },
        zoom() {
          const z = moved.zoom
          moved.zoom = 0
          return z
        },
        busy,
        locked: () => !!document.pointerLockElement,
        view: (free) => void (flight.free = free),
      })
      set("ready")
      time += dt
      play.frame(dt * rate(), time)
    }
    const down = (e: KeyboardEvent) => {
      if (busy() || e.metaKey || e.ctrlKey) return held.clear()
      const el = e.target as HTMLElement
      if (el.closest?.("input,textarea,select")) return
      const k = e.key.toLowerCase()
      if (k === "escape") return latest.current.leave()
      if (!e.repeat && play?.key?.(k)) return e.preventDefault()
      if (/^(w|a|s|d|q|e|c|shift| |arrow(up|down|left|right))$/.test(k)) {
        if (k === " " && el.closest?.("button")) return
        held.add(k)
        e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => held.delete(e.key.toLowerCase()),
      drop = () => {
        held.clear()
        thumbs.forEach((el) => delete el.dataset.on)
        thumbs.clear()
        stick.x = stick.y = 0
      }
    // Browsers that won't hand over the mouse still get to drag.
    let grab = !!document.documentElement.requestPointerLock
    let took = 0
    const lockOn = () => (took = performance.now())
    // On-screen keys are the real ones, held for as long as a thumb is on them.
    // A thumb can slide from one to the next without letting go.
    const press_ = (id: number, el: HTMLElement | null) => {
      const was = thumbs.get(id)
      if (was === el) return
      if (was) {
        delete was.dataset.on
        thumbs.delete(id)
        if (!Array.from(thumbs.values()).includes(was))
          held.delete(was.dataset.key!)
      }
      if (!el || busy()) return
      thumbs.set(id, el)
      el.dataset.on = "true"
      const k = el.dataset.key!
      if (!play?.key?.(k)) held.add(k)
    }
    const feel = (e: PointerEvent) => {
      const el = e.target as HTMLElement
      if (e.type === "pointerdown") {
        const key = el.closest?.<HTMLElement>("[data-key]")
        if (key) {
          e.preventDefault()
          if (key.hasPointerCapture?.(e.pointerId))
            key.releasePointerCapture(e.pointerId)
          slid.set(e.pointerId, [e.clientX, e.clientY])
          return press_(e.pointerId, key)
        }
      } else if (thumbs.has(e.pointerId)) {
        if (e.type !== "pointermove") {
          slid.delete(e.pointerId)
          return press_(e.pointerId, null)
        }
        // A trigger also turns the view, so one thumb can do both.
        if (thumbs.get(e.pointerId)?.dataset.aim) {
          const was = slid.get(e.pointerId) ?? [e.clientX, e.clientY]
          moved.x += e.clientX - was[0]
          moved.y += e.clientY - was[1]
          slid.set(e.pointerId, [e.clientX, e.clientY])
          return
        }
        const under = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>("[data-key]")
        if (under) press_(e.pointerId, under)
        return
      }
      if (document.pointerLockElement && e.pointerType === "mouse") {
        if (e.type === "pointermove") {
          // The first report after the mouse is taken can be a leap from
          // wherever it was, and some mice throw one in later too.
          if (e.timeStamp - took > 60 && Math.abs(e.movementX) < 260) {
            moved.x += e.movementX
            moved.y += Math.max(-160, Math.min(160, e.movementY))
          }
        } else if (e.button === 0)
          play?.press?.(e.type === "pointerdown" && !busy())
        return
      }
      if (
        e.type === "pointerdown" &&
        e.pointerType === "mouse" &&
        e.button === 0 &&
        play?.press &&
        grab &&
        !busy() &&
        el.closest?.("[data-view]")
      ) {
        try {
          const asked = (el as HTMLElement).requestPointerLock() as unknown
          if (asked instanceof Promise) asked.catch(() => (grab = false))
          return
        } catch {
          grab = false
        }
      }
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
          // Some pads only go side to side.
          flat = grip.dataset.pad === "x",
          far = Math.max(1, Math.hypot(x, flat ? 0 : y) / 0.34),
          soft = (v: number) =>
            Math.abs(v) < 0.08 ? 0 : v * (0.55 + 0.45 * Math.abs(v))
        stick.x = done ? 0 : soft(x / far / 0.34)
        stick.y = done || flat ? 0 : soft(-y / far / 0.34)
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
        ) {
          play?.tap?.(e.clientX / innerWidth, e.clientY / innerHeight)
          play?.press?.(true)
          play?.press?.(false)
        }
      }
    }
    // With one button already down, the other only shows up as a mouse event.
    const other = (e: MouseEvent) => {
      if (!document.pointerLockElement) return
      if (e.button === 2) play?.second?.(e.type === "mousedown" && !busy())
      else if (e.button === 0 && e.buttons & 2)
        play?.press?.(e.type === "mousedown" && !busy())
      else if (e.button === 0 && e.type === "mouseup") play?.press?.(false)
    }
    addEventListener("mousedown", other)
    addEventListener("mouseup", other)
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
    document.addEventListener("pointerlockchange", lockOn)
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
      twistOff()
      if (document.pointerLockElement) document.exitPointerLock()
      flight.tracks.delete(track)
      flight.free = null
      delete html.dataset.roam
      kinds.forEach((k) =>
        document.removeEventListener(k, feel as EventListener),
      )
      removeEventListener("wheel", wheel)
      removeEventListener("mousedown", other)
      removeEventListener("mouseup", other)
      removeEventListener("keydown", down)
      removeEventListener("keyup", up)
      removeEventListener("blur", drop)
      document.removeEventListener("pointerlockchange", lockOn)
      set("")
      if (back.leg !== "home")
        scrollTo({ top: flight.whereAt(back.leg, back.p), behavior: "instant" })
      flight.wake()
    }
  }, [on])
  return state
}
