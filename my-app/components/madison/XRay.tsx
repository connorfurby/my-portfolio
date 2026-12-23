"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import type { Engine } from "./engine"
import { flight, type Track } from "./flight"
import { X } from "./icons"

// Splits the ride down the middle: the finished city on one side, and what it
// is made of on the other. The page still scrolls under it.
const layers: [string, string][] = [
  [
    "Before the pixels",
    "The city as it’s drawn, before the palette. A shader then snaps every frame to 67 inks.",
  ],
  [
    "Wireframe",
    "Every triangle in the city. A worker builds them in your browser from a map file.",
  ],
  [
    "Pieces",
    "The city arrives in one download and is cut into blocks. Each color is one block, and the ones you can’t see are skipped.",
  ],
  [
    "The map",
    "What the ground reads: streets, paths, lawns and water, drawn into two small textures from OpenStreetMap.",
  ],
  [
    "Depth",
    "How far away everything is. The outlines around each building come from this.",
  ],
]
export default function XRay({ leave }: { leave: () => void }) {
  const [layer, pick] = useState(1),
    [split, slide] = useState(0.5),
    [drawn, tell] = useState(""),
    now = useRef({ layer, split })
  now.current = { layer, split }
  useEffect(() => {
    let on: Engine | null = null
    const track: Track = (engine) => {
      on = engine
      const { layer, split } = now.current
      engine?.xray(layer + 1, split)
    }
    count("/xray")
    void flight.ready().then(() => {
      // The first screen is a painting. There is nothing behind it.
      if (flight.spot.leg === "home")
        scrollTo({ top: flight.whereAt("work", 0.27), behavior: "instant" })
    })
    flight.tracks.add(track)
    flight.wake()
    const key = (e: KeyboardEvent) => e.key === "Escape" && leave()
    addEventListener("keydown", key)
    document.documentElement.dataset.xray = "on"
    return () => {
      flight.tracks.delete(track)
      on?.xray(0, 2)
      removeEventListener("keydown", key)
      delete document.documentElement.dataset.xray
      flight.wake()
    }
  }, [leave])
  useEffect(() => {
    tell(layers[layer][1])
    flight.wake()
  }, [layer, split])
  return (
    <div className="xray">
      <div
        className="xraySplit"
        style={{ left: split * 100 + "%" }}
        role="slider"
        tabIndex={0}
        aria-label="Where the X-ray starts"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(split * 100)}
        onKeyDown={(e) => {
          const d = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key]
          if (d) {
            e.preventDefault()
            slide(Math.max(0, Math.min(0.98, split + d)))
          }
        }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.buttons || e.pointerType === "touch")
            slide(Math.max(0, Math.min(0.98, e.clientX / innerWidth)))
        }}
      >
        <i />
      </div>
      <section className="tray" aria-label="X-ray">
        <button
          className="trayShut"
          onClick={leave}
          aria-label="Turn X-ray off"
        >
          <X size={20} />
        </button>
        <div className="chips">
          {layers.map(([name], i) => (
            <button
              key={name}
              aria-pressed={i === layer}
              onClick={() => pick(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {drawn} Keep scrolling, it works on the whole ride.
        </p>
      </section>
    </div>
  )
}
