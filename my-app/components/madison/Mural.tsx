"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import { flight } from "./flight"
import { Minus, Plus, X } from "./icons"
import { drawWall, loadWall, MH, MW, paintNames, paints, yard } from "./yard"

// Everybody's wall. What you paint goes up on Library Mall for the next person.
export default function Mural({ leave }: { leave: () => void }) {
  const box = useRef<HTMLDialogElement>(null),
    view = useRef<HTMLDivElement>(null),
    sheet = useRef<HTMLCanvasElement>(null),
    [ink, dip] = useState(4),
    [size, widen] = useState(1),
    [zoom, scale] = useState(1),
    [hand, grab] = useState(false),
    [note, tell] = useState("Loading the wall")
  const now = useRef({ ink, size, hand })
  now.current = { ink, size, hand }
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/mural")
    let alive = true,
      timer = 0,
      sending = 0
    const wall = { px: (yard.wall || "0".repeat(MW * MH)).split("") },
      wet = new Map<number, number>(),
      el = sheet.current!
    const show = () => {
      wet.forEach((v, k) => (wall.px[k] = v.toString(16)))
      yard.wall = wall.px.join("")
      drawWall(el, yard.wall)
      yard.fresh()
    }
    show()
    const pull = async () => {
      clearTimeout(timer)
      try {
        await loadWall()
        if (!alive) return
        wall.px = yard.wall.split("")
        show()
        tell("")
      } catch {
        if (alive) tell("The wall didn’t load. Your paint may not stick.")
      }
      if (alive) timer = window.setTimeout(pull, 9000)
    }
    void pull()
    const send = async () => {
      sending = 0
      const dabs = Array.from(wet.entries()).slice(0, 400)
      if (!dabs.length) return
      try {
        const r = await fetch("/api/mural", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dabs }),
          }),
          got = await r.json()
        if (!r.ok) throw Error(got.error)
        dabs.forEach(([k, v]) => wet.get(k) === v && wet.delete(k))
        wall.px = got.wall.split("")
        if (alive) show()
        tell("On the wall. Everybody can see it.")
        if (wet.size && !sending) sending = window.setTimeout(send, 900)
      } catch (e) {
        tell((e as Error).message || "That didn’t stick. Try again")
        wet.clear()
        void pull()
      }
    }
    let last: [number, number] | null = null
    const dab = (e: PointerEvent) => {
      if (now.current.hand) return
      const down = e.type === "pointerdown"
      if (!down && !last) return
      if (e.type === "pointerup" || e.type === "pointercancel") {
        last = null
        return
      }
      e.preventDefault()
      if (down) el.setPointerCapture(e.pointerId)
      const r = el.getBoundingClientRect(),
        x = Math.floor(((e.clientX - r.left) / r.width) * MW),
        y = Math.floor(((e.clientY - r.top) / r.height) * MH),
        [a, b] = last ?? [x, y],
        n = Math.max(1, Math.abs(x - a), Math.abs(y - b)),
        { ink, size } = now.current
      for (let i = 0; i <= n; i++) {
        const u = Math.round(a + ((x - a) * i) / n),
          v = Math.round(b + ((y - b) * i) / n),
          o = Math.floor((size - 1) / 2)
        for (let q = 0; q < size; q++)
          for (let p = 0; p < size; p++) {
            const px = u + p - o,
              py = v + q - o
            if (px < 0 || py < 0 || px >= MW || py >= MH) continue
            wet.set(py * MW + px, ink)
          }
      }
      last = [x, y]
      show()
      if (!sending) sending = window.setTimeout(send, 1200)
    }
    const kinds = ["pointerdown", "pointermove", "pointerup", "pointercancel"]
    kinds.forEach((k) => el.addEventListener(k, dab as EventListener))
    return () => {
      alive = false
      clearTimeout(timer)
      if (sending) {
        clearTimeout(sending)
        void send()
      }
      kinds.forEach((k) => el.removeEventListener(k, dab as EventListener))
    }
  }, [])
  return (
    <dialog
      ref={box}
      tabIndex={-1}
      className="eggBook makeBox muralBox"
      aria-label="Paint the wall"
      onClose={leave}
    >
      <header>
        <h2>
          The wall
          <small>
            One mural, painted by everyone. It stands on Library Mall.
          </small>
        </h2>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="muralView" ref={view} data-hand={hand}>
        <canvas
          ref={sheet}
          width={MW}
          height={MH}
          style={{ width: zoom * 100 + "%" }}
          aria-label="The wall, 128 by 64 pixels"
        />
      </div>
      <div className="paints" role="group" aria-label="Paint">
        {paints.map((p, i) => (
          <button
            key={p}
            style={{ background: p }}
            aria-label={paintNames[i]}
            aria-pressed={ink === i && !hand}
            onClick={() => {
              dip(i)
              grab(false)
              flight.sfx("tap")
            }}
          />
        ))}
      </div>
      <div className="makeKeys">
        {[1, 2, 4].map((n) => (
          <button key={n} aria-pressed={size === n} onClick={() => widen(n)}>
            {n === 1 ? "Fine" : n === 2 ? "Medium" : "Wide"}
          </button>
        ))}
        <button
          aria-label="Zoom out"
          onClick={() => scale(Math.max(1, zoom / 1.6))}
        >
          <Minus size={18} />
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => scale(Math.min(6.5, zoom * 1.6))}
        >
          <Plus size={18} />
        </button>
        {zoom > 1 && (
          <button aria-pressed={hand} onClick={() => grab(!hand)}>
            Move
          </button>
        )}
      </div>
      <p className="makeNote" role="status">
        {note || "Pick a paint and draw. Be kind to what’s already there."}
      </p>
    </dialog>
  )
}
