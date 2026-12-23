"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { palette } from "@/components/madison/palette"
import Knob from "./Knob"

// The last step of the renderer, redone in plain JavaScript on one saved frame,
// so its settings can be moved.
const W = 1200,
  H = 675,
  frames = [
    ["state", "State Street"],
    ["langdon", "Langdon Street"],
    ["bascom", "Bascom Hill"],
  ] as const,
  inks = palette.map((h) =>
    [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)),
  )
function nearest(list: number[][], r: number, g: number, b: number) {
  let best = 1e9,
    pick = list[0]
  for (let i = 0; i < list.length; i++) {
    const dr = r - list[i][0],
      dg = g - list[i][1],
      db = b - list[i][2],
      dl = 0.3 * dr + 0.55 * dg + 0.15 * db,
      d = dr * dr * 0.32 + dg * dg * 0.5 + db * db * 0.22 + dl * dl * 1.1
    if (d < best) {
      best = d
      pick = list[i]
    }
  }
  return pick
}
// The four by four pattern that decides which of two inks a pixel gets.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16 - 0.5,
)
// The inks this frame leans on come first, so a short list still suits it.
function rank(px: Uint8ClampedArray) {
  const uses = new Map(inks.map((p) => [p, 0]))
  for (let i = 0; i < px.length; i += 4 * 97) {
    const p = nearest(inks, px[i], px[i + 1], px[i + 2])
    uses.set(p, uses.get(p)! + 1)
  }
  return inks.slice().sort((a, b) => uses.get(b)! - uses.get(a)!)
}
export default function Ink() {
  const out = useRef<HTMLCanvasElement>(null),
    raw = useRef<HTMLImageElement | null>(null),
    [frame, pick] = useState(0),
    [size, scale] = useState(3),
    [many, count] = useState(inks.length),
    [grain, mix] = useState(9),
    [split, slide] = useState(46),
    [loaded, load] = useState(""),
    src = "/imgs/built/" + frames[frame][0] + ".webp"
  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      raw.current = img
      load(src)
    }
    img.src = src
    return () => void (img.onload = null)
  }, [src])
  useEffect(() => {
    const img = raw.current,
      canvas = out.current
    if (!img || !canvas) return
    const id = requestAnimationFrame(() => {
      const w = Math.round(W / size),
        h = Math.round(H / size),
        c = canvas.getContext("2d", { willReadFrequently: true })!
      canvas.width = w
      canvas.height = h
      c.drawImage(img, 0, 0, w, h)
      const data = c.getImageData(0, 0, w, h),
        px = data.data,
        list = rank(px).slice(0, many),
        known = new Map<number, number[]>(),
        // Looked up in a table of 32 steps a side, like the real one.
        step = (v: number) =>
          Math.max(0, Math.min(31, Math.round((v * 31) / 255)))
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          const d = bayer[(y & 3) * 4 + (x & 3)] * grain,
            r = step(px[i] + d),
            g = step(px[i + 1] + d),
            b = step(px[i + 2] + d),
            key = r * 1024 + g * 32 + b
          let p = known.get(key)
          if (!p) {
            p = nearest(list, (r * 255) / 31, (g * 255) / 31, (b * 255) / 31)
            known.set(key, p)
          }
          px[i] = p[0]
          px[i + 1] = p[1]
          px[i + 2] = p[2]
        }
      c.putImageData(data, 0, 0)
    })
    return () => cancelAnimationFrame(id)
  }, [loaded, size, many, grain])
  return (
    <figure className="lab">
      <div className="labPick" role="group" aria-label="Frame">
        {frames.map(([, name], i) => (
          <button key={name} aria-pressed={i === frame} onClick={() => pick(i)}>
            {name}
          </button>
        ))}
      </div>
      <div
        className="inkView"
        style={{ "--split": split + "%" } as CSSProperties}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          width={W}
          height={H}
          alt={frames[frame][1] + " as it is drawn first, in smooth color"}
        />
        <canvas
          ref={out}
          role="img"
          aria-label="The same frame in pixels and a fixed set of inks"
        />
        <i aria-hidden />
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          aria-label="Before and after"
          onChange={(e) => slide(Number(e.target.value))}
        />
      </div>
      <div className="labKeys">
        <Knob name="Pixel size" min={2} max={10} value={size} set={scale} />
        <Knob name="Inks" min={2} max={inks.length} value={many} set={count} />
        <Knob name="Dither" min={0} max={60} value={grain} set={mix} />
      </div>
      <figcaption>
        Drag across the picture to compare. This runs in your browser on a saved
        frame. The city does the same work on the graphics card, every frame.
      </figcaption>
    </figure>
  )
}
