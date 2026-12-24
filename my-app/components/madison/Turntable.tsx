"use client"
import { useEffect, useRef } from "react"
import type { Bit } from "./engine"
import { portrait } from "./wardrobe"

// Anything made of boxes, drawn small and by hand rather than by the city: on a
// turntable to be spun, or as a still.
const shade = (b: Bit): Bit => {
  const k = [...b] as unknown as Bit
  k[6] = 0x241c40
  k[7] = 0
  return k
}
export type Turn = { yaw: number; held: number; x: number; push: number }
export function sizeUp(bits: readonly Bit[]) {
  let far = 0.6,
    tall = 0.5,
    low = 0
  for (const [x, y, z, w, h, d] of bits) {
    far = Math.max(far, Math.hypot(Math.abs(x) + w / 2, Math.abs(z) + d / 2))
    tall = Math.max(tall, y + h)
    low = Math.min(low, y)
  }
  return { far, tall, low }
}
// Draws it, as big as fits.
export function still(
  el: HTMLCanvasElement,
  bits: Bit[],
  yaw: number,
  size = sizeUp(bits),
  look = 0.28,
) {
  const { far, tall, low } = size,
    { width: wide, height: high } = el,
    // Whichever runs out first: the width, or the height with some of the
    // length showing from above.
    k = Math.min((wide * 0.48) / far, (high * 0.84) / (tall - low + far * 0.5))
  portrait(el, [{ at: [0, 0, 0], bits }], yaw, {
    scale: (k * 3.7) / high,
    drop: low * k - far * 0.26 * k + high * 0.05,
    look,
  })
}
export default function Turntable({
  bits,
  wide,
  high,
  spin = false,
  label,
  dark = false,
}: {
  bits: Bit[]
  wide: number
  high: number
  spin?: boolean
  label?: string
  dark?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    way = useRef<Turn>({ yaw: 0.75, held: -1, x: 0, push: 0 }),
    // Drawn again only when something has moved.
    stir = useRef(() => {})
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const shown = dark ? bits.map(shade) : bits,
      size = sizeUp(bits),
      show = () => still(el, shown, way.current.yaw, size),
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    show()
    stir.current = show
    if (!spin || calm) return
    let frame = 0,
      before = performance.now()
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (now - before < 32) return
      const dt = Math.min(0.1, (now - before) / 1000),
        w = way.current
      before = now
      if (w.held < 0) {
        w.yaw += (0.45 + w.push) * dt
        w.push *= Math.exp(-dt * 2.4)
      }
      show()
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [bits, wide, high, spin, dark])
  return (
    <canvas
      ref={ref}
      width={wide}
      height={high}
      className="mirror"
      role="img"
      aria-label={label}
      aria-hidden={label ? undefined : true}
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
        w.yaw += d * 0.012
        w.push = d * 0.3
        stir.current()
      }}
      onPointerUp={() => (way.current.held = -1)}
      onPointerCancel={() => (way.current.held = -1)}
    />
  )
}
