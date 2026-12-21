"use client"
import { useEffect, useRef } from "react"

type Launch = { x: number; y: number; start: number; kind: number }
const colors = ["#ffb484", "#f19bc4", "#a1f5ec"]

// A short ascent, then ballistic sparks with drag. No idle render loop.
export function fireworks(
  ctx: CanvasRenderingContext2D,
  shots: Launch[],
  now: number,
) {
  ctx.clearRect(0, 0, 960, 540)
  for (const { x, y, start, kind } of shots) {
    const age = (now - start) / 1000
    const dot = (u: number, v: number, size: number, color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(Math.round(u), Math.round(v), size, size)
    }
    if (age < 0.34) {
      for (let i = 0; i < 13; i++) {
        const p = Math.max(0, (age - i * 0.007) / 0.34)
        ctx.globalAlpha = 1 - i / 13
        dot(
          x + Math.sin(p * 5) * 7 * (1 - p),
          y + (372 - y) * (1 - p) ** 2,
          i < 4 ? 3 : 2,
          i < 4 ? "#fff8d3" : colors[kind],
        )
      }
      continue
    }
    for (let i = 0; i < 64; i++) {
      const a = (i * Math.PI) / 32,
        ring = i % 2
      let dx = Math.cos(a),
        dy = Math.sin(a)
      if (kind === 1) {
        dx = Math.sin(a) ** 3
        dy =
          -(
            13 * Math.cos(a) -
            5 * Math.cos(2 * a) -
            2 * Math.cos(3 * a) -
            Math.cos(4 * a)
          ) / 16
      }
      const speed = ring ? 45 : kind === 2 ? 76 + 22 * Math.cos(5 * a) : 80
      for (let k = 0; k < 4; k++) {
        const t = age - 0.34 - k * 0.028
        if (t < 0) continue
        const r = speed * (1 - Math.exp(-2.6 * t))
        ctx.globalAlpha =
          Math.max(0, Math.min(1, 1.24 - t - 0.14 * (i % 3))) * (1 - k / 4)
        dot(
          x + dx * r,
          y + dy * r + 46 * t * t,
          k ? 1 : 2,
          k || ring ? colors[kind] : "#fff9ce",
        )
      }
    }
  }
  ctx.globalAlpha = 1
}

export default function Fireworks({
  source,
}: {
  source: HTMLCanvasElement | null
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!source) return
    const canvas = source,
      overlay = ref.current!
    let shots: Launch[] = [],
      index = 0,
      id = 0
    function draw(now: number) {
      id = 0
      const ctx = overlay.getContext("2d")
      if (!ctx) return
      shots = shots.filter((s) => now - s.start < 1700)
      fireworks(ctx, shots, now)
      if (shots.length) id = requestAnimationFrame(draw)
    }
    function launch(x: number, y: number) {
      shots.push({
        x,
        y: Math.max(55, Math.min(y, 265)),
        start: performance.now(),
        kind: index++ % 3,
      })
      if (shots.length > 4) shots.shift()
      if (!id) id = requestAnimationFrame(draw)
    }
    function click(e: MouseEvent) {
      const rect = canvas.getBoundingClientRect()
      const y = ((e.clientY - rect.top) * 540) / rect.height
      if (y < 378) launch(((e.clientX - rect.left) * 960) / rect.width, y)
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        if (!e.repeat) launch(616 + (index % 3) * 81, 146)
      }
    }
    canvas.addEventListener("click", click)
    canvas.addEventListener("keydown", key)
    return () => {
      cancelAnimationFrame(id)
      canvas.removeEventListener("click", click)
      canvas.removeEventListener("keydown", key)
    }
  }, [source])
  return (
    <canvas
      ref={ref}
      aria-hidden
      width={960}
      height={540}
      style={{
        position: "absolute",
        inset: 0,
        opacity: 1,
        pointerEvents: "none",
      }}
    />
  )
}
