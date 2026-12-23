"use client"
import { useEffect, useRef } from "react"
import { stance } from "./figures"
import { dressed, portrait, type Look } from "./wardrobe"

// Somebody in the round on a small canvas: a still one for a button, or one
// that turns, walks and can be spun by hand.
export default function Mirror({
  look,
  wide,
  high,
  spin = false,
  zoom = 1,
  drop = 0,
  yaw = -0.55,
}: {
  look: Look
  wide: number
  high: number
  spin?: boolean
  zoom?: number
  drop?: number
  yaw?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    way = useRef({ yaw, held: -1, x: 0, push: 0, hop: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const limbs = dressed(look),
      still = matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!spin || still) {
      portrait(el, limbs, way.current.yaw, { scale: zoom, drop })
      if (!spin) return
    }
    way.current.hop = 1
    let frame = 0,
      before = performance.now()
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      // A pixel picture doesn't need sixty of these a second.
      if (now - before < 32) return
      const dt = Math.min(0.1, (now - before) / 1000),
        w = way.current,
        t = now / 1000
      before = now
      if (w.held < 0) {
        w.yaw += (still ? 0 : 0.5 + w.push) * dt
        w.push *= Math.exp(-dt * 2.4)
      }
      w.hop = Math.max(0, w.hop - dt * 1.5)
      const pose = stance(
        {
          beat: t * 5.4,
          pace: still || w.held >= 0 ? 0 : 0.62,
          wave: w.hop > 0.35 ? 1 : 0,
        },
        t,
      )
      portrait(el, limbs, w.yaw, {
        scale: zoom,
        drop: drop - Math.abs(Math.sin(w.hop * 6)) * w.hop * 12,
        swing: pose.swing as number[],
      })
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [look, spin, zoom, drop])
  return (
    <canvas
      ref={ref}
      width={wide}
      height={high}
      className="mirror"
      role="img"
      aria-label="You, as you look now"
      onPointerDown={(e) => {
        if (!spin) return
        e.currentTarget.setPointerCapture(e.pointerId)
        way.current.held = e.pointerId
        way.current.x = e.clientX
      }}
      onPointerMove={(e) => {
        const w = way.current
        if (w.held !== e.pointerId) return
        const d = e.clientX - w.x
        w.x = e.clientX
        w.yaw += d * 0.014
        w.push = d * 0.35
      }}
      onPointerUp={() => (way.current.held = -1)}
      onPointerCancel={() => (way.current.held = -1)}
    />
  )
}
