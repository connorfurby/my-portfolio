"use client"
import { useEffect, useRef, useState } from "react"

type Props = {
  running: boolean
  visible: boolean
  active: boolean
  onActive: (active: boolean) => void
}
const clamp = (n: number) => Math.min(1, Math.max(0, n))
export default function Orbit({ running, visible, active, onActive }: Props) {
  const field = useRef<HTMLCanvasElement>(null)
  const [fixed, choose] = useState<boolean | null>(null)
  const [failed, fail] = useState(false)
  const camera = useRef({
    angle: 0.54,
    clock: 0,
    velocity: 0,
    x: 0,
    stamp: 0,
    pointer: -1,
    until: 0,
  })
  const wake = useRef(() => {})
  const [auto, spin] = useState(true)
  const forced = useRef(fixed)
  const rotating = useRef(auto)
  useEffect(() => {
    forced.current = fixed
    rotating.current = auto
    wake.current()
  }, [fixed, auto])
  useEffect(() => {
    if (!visible || failed) return
    const canvas = field.current!,
      hero = canvas.closest<HTMLElement>(".hero")!,
      track = hero.parentElement!
    const c = camera.current
    let id = 0,
      live = true,
      dirty = true,
      started = false,
      last = 0,
      progress = 0,
      mix = 0,
      previous: boolean | undefined
    let render: ((a: number, p: number, t: number) => void) | undefined
    let step = 1000 / 30
    let lastProgress = -1
    function schedule() {
      if (live && !id && !document.hidden) id = requestAnimationFrame(draw)
    }
    function update() {
      dirty = true
      schedule()
    }
    wake.current = update
    function geometry() {
      const h = hero.offsetHeight,
        top = Math.min(0, innerHeight - h)
      hero.style.top = running ? top + "px" : ""
      const length = track.offsetHeight - h
      progress =
        running && length > 0
          ? clamp((top - track.getBoundingClientRect().top) / length)
          : 0
      mix =
        forced.current === null
          ? clamp((progress - 0.025) * 2.9)
          : Number(forced.current)
      dirty = false
    }
    function start() {
      started = true
      import("./isthmus")
        .then(({ renderer, W, H }) => {
          if (!live) return
          const context = canvas.getContext("2d")
          if (!context) throw Error("Canvas unavailable")
          const image = context.createImageData(W, H)
          const pixels = new Uint32Array(image.data.buffer)
          const paint = renderer()
          render = (a, p, t) => {
            paint(pixels, a, p, t)
            context.putImageData(image, 0, 0)
          }
          update()
        })
        .catch(() => {
          if (live) {
            fail(true)
            onActive(false)
            hero.style.removeProperty("--orbit")
          }
        })
    }
    function draw(now: number) {
      id = 0
      const changed = dirty
      if (dirty) geometry()
      if (mix > 0 && !started) start()
      if (!render && mix > 0) return
      const showing = mix > 0.48
      if (showing !== previous) {
        onActive(showing)
        previous = showing
      }
      if (
        changed &&
        (lastProgress !== progress ||
          hero.style.getPropertyValue("--orbit") !== mix.toFixed(3))
      ) {
        lastProgress = progress
        hero.style.setProperty("--orbit", mix.toFixed(3))
        hero.style.setProperty("--turn", progress.toFixed(4))
      }
      if (!mix) return
      if (!running || now - last >= step - 1 || c.pointer !== -1) {
        const dt = Math.min(0.06, (now - last) / 1000)
        last = now
        if (running) {
          c.clock += dt
          if (c.pointer === -1) {
            if (rotating.current && now > c.until) c.angle += dt * 0.21
            c.angle += dt * c.velocity
            c.velocity *= Math.exp(-dt * 4.7)
          }
        }
        const start = performance.now()
        render?.(
          c.angle + progress * 3.85,
          0.33 + 0.13 * Math.sin(progress * 2.64 + 0.4),
          c.clock,
        )
        const elapsed = performance.now() - start
        if (elapsed > 16) step = 50
      }
      if (running) schedule()
    }
    const resize =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update)
    resize?.observe(hero)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    document.addEventListener("visibilitychange", update)
    update()
    return () => {
      live = false
      c.pointer = -1
      wake.current = () => {}
      resize?.disconnect()
      cancelAnimationFrame(id)
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      document.removeEventListener("visibilitychange", update)
    }
  }, [visible, running, onActive, failed])
  const c = camera.current
  function release() {
    c.pointer = -1
    c.until = performance.now() + 1800
    wake.current()
  }
  if (failed) return null
  return (
    <>
      <div className="observatory" aria-hidden={!active}>
        <canvas
          width={480}
          height={324}
          ref={field}
          tabIndex={active ? 0 : -1}
          role="group"
          aria-label="Madison in 3D. Drag horizontally or use left and right arrows to rotate."
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            c.pointer = e.pointerId
            c.velocity = 0
            c.x = e.clientX
            c.stamp = e.timeStamp
          }}
          onPointerMove={(e) => {
            if (c.pointer !== e.pointerId) return
            const delta = ((c.x - e.clientX) * 5) / e.currentTarget.clientWidth
            c.angle += delta
            c.velocity = Math.max(
              -4,
              Math.min(4, (delta * 1000) / Math.max(10, e.timeStamp - c.stamp)),
            )
            c.stamp = e.timeStamp
            c.x = e.clientX
            wake.current()
          }}
          onLostPointerCapture={(e) => {
            if (e.timeStamp - c.stamp > 100 || !rotating.current) c.velocity = 0
            release()
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault()
              c.angle += e.key === "ArrowRight" ? 0.25 : -0.25
              c.velocity = 0
              release()
            }
          }}
        />
      </div>
      <div className="orbitBar">
        {active && (
          <span aria-hidden className="dragHint">
            ↔ Drag to turn
          </span>
        )}
        {active && running && (
          <button
            aria-pressed={auto}
            onClick={() => {
              spin(!auto)
              c.velocity = 0
              c.until = 0
            }}
          >
            {auto ? "Stop spin" : "Spin"}
          </button>
        )}
        <button
          className="orbitSwitch"
          aria-pressed={active}
          onClick={(e) => {
            if (!active && e.detail === 0)
              requestAnimationFrame(() =>
                field.current?.focus({ preventScroll: true }),
              )
            choose(!active)
            onActive(!active)
          }}
        >
          <svg
            width="23"
            height="20"
            viewBox="0 0 24 20"
            aria-hidden
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M12 2l6 3v8l-6 3-6-3V5zM6 5l6 3 6-3M12 8v8" />
            <path d="M3 9c-6 7 18 10 20 2M20 10l3 1-1 3" />
          </svg>
          {active ? "Skyline" : "Spin Madison"}
        </button>
      </div>
    </>
  )
}
