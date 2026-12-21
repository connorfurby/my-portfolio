"use client"
import { useEffect, useRef, useState } from "react"
import Image from "next/image"

const clamp = (x: number) => Math.min(1, Math.max(0, x))
// The wipe follows a staircase of pixel columns across the horizon.
function wipe(p: number) {
  if (p === 1) return "none"
  const points = ["0 100%"]
  for (let i = 0; i < 32; i++) {
    const y =
      100 -
      Math.round(
        40 *
          clamp(
            p * 1.38 -
              0.19 -
              (Math.sin(i * 27) * 0.11 + Math.sin(i * 4) * 0.07),
          ),
      ) *
        2.5
    points.push(i * 3.125 + "% " + y + "%", (i + 1) * 3.125 + "% " + y + "%")
  }
  return "polygon(" + points.join(",") + ",100% 100%)"
}

function surf(ctx: CanvasRenderingContext2D, t: number, progress: number) {
  const { sin, cos, round } = Math
  ctx.clearRect(0, 0, 512, 288)
  // Perspective compresses the wavelength toward the horizon.
  for (let i = 0; i < 520; i++) {
    const z = ((i * 137) % 521) / 521,
      phase = t * (1.6 + z) + i * 72
    const y = 42 + z * z * 246 + z * 3 * sin(phase)
    const x =
      (i % 3 === 0 ? 354 + sin(i * 93) * (9 + z * 88) : (i * 177.4) % 512) +
      z * 4 * cos(phase * 0.6)
    if ((x < 126 && y > 113) || (x < 175 && y > 250)) continue
    const glow = Math.abs(x - 354) < 12 + z * 65
    ctx.fillStyle = glow ? "#fff3b7" : i % 2 ? "#b0f7ff" : "#352561"
    ctx.globalAlpha = (glow ? 0.94 : 0.54) * Math.pow(0.5 + 0.5 * sin(phase), 3)
    ctx.fillRect(round(x), round(y), 1 + round(z * z * 9), 1)
  }
  ctx.globalAlpha = 1
  // Breakers curl out from the base of the cliff.
  for (let j = 0; j < 4; j++) {
    const age = (t * 0.21 + j * 0.25) % 1
    ctx.globalAlpha = 0.82 * Math.sin(Math.PI * age)
    ctx.fillStyle = "#fffae3"
    for (let i = 0; i < 78; i++) {
      const a = i * 0.024 - 1.28
      const r = age * 74 + 3 * sin(i * 0.4 + t * 3) + 2 * cos(i * 31)
      ctx.fillRect(round(99 + cos(a) * r), round(234 + sin(a) * r * 0.38), 3, 1)
    }
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = "#271637"
  for (let i = 0; i < 7; i++) {
    const x = round((t * 10 + progress * 117 + 56 + i * 19) % 550) - 17
    const y = round(20 + Math.abs(i - 3) * 5 + sin(t + i) * 3)
    for (let k = -4; k <= 4; k++) {
      const wing = round(
        Math.abs(k) * (0.63 * sin(t * 5 + i) - 0.28) + 0.09 * k * k,
      )
      ctx.fillRect(x + k, y + wing, 1, 1)
    }
  }
}
export default function Coast() {
  const root = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    art = useRef<HTMLDivElement>(null),
    sea = useRef<HTMLCanvasElement>(null)
  const [mode, set] = useState("Scroll")
  useEffect(() => {
    const el = root.current!,
      frame = stage.current!,
      layer = art.current!
    let visible = false,
      id = 0,
      last = 0,
      p = 1,
      dirty = true,
      time = 0
    let ctx: CanvasRenderingContext2D | null | undefined
    const motion = () => document.documentElement.dataset.motion === "on"
    function schedule() {
      if (!id && visible && !document.hidden) id = requestAnimationFrame(draw)
    }
    function update() {
      dirty = true
      schedule()
    }
    function draw(now: number) {
      id = 0
      const active = motion()
      if (dirty) {
        const rect = el.getBoundingClientRect()
        const top = parseFloat(getComputedStyle(frame).top) || 0
        const travel = rect.height - frame.offsetHeight
        p =
          mode === "Photo"
            ? 0
            : mode === "Pixels" || !active
              ? 1
              : clamp((top - rect.top + travel * 0.18) / (travel * 1.03 || 1))
        layer.style.clipPath = wipe(p)
        dirty = false
      }
      if (!active || p === 0) {
        ctx?.clearRect(0, 0, 512, 288)
        return
      }
      if (now - last >= 40) {
        time += Math.min(0.08, (now - last) / 1000)
        last = now
        if (ctx === undefined) ctx = sea.current!.getContext("2d")
        if (ctx) surf(ctx, time, p)
      }
      schedule()
    }
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      update()
    })
    observer.observe(el)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    window.addEventListener("scenechange", update)
    document.addEventListener("visibilitychange", update)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(id)
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      window.removeEventListener("scenechange", update)
      document.removeEventListener("visibilitychange", update)
    }
  }, [mode])
  return (
    <figure ref={root} className="coast">
      <div ref={stage} className="postcard">
        <Image
          src="/imgs/shore.jpg"
          width={1440}
          height={810}
          unoptimized
          alt="Me sitting on a rocky ledge above the waves, from my original homepage."
        />
        <div ref={art} className="sunset" aria-hidden>
          <Image
            src="/imgs/tide.png"
            width={512}
            height={288}
            unoptimized
            alt=""
          />
          <canvas ref={sea} width={512} height={288} />
        </div>
        <div className="film">
          <div className="wide">
            <span>My original homepage photo</span>
            <div role="group" aria-label="Coast rendering">
              {["Photo", "Scroll", "Pixels"].map((name) => (
                <button
                  key={name}
                  aria-pressed={mode === name}
                  onClick={() => set(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </figure>
  )
}
