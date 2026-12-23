"use client"
import { useEffect, useRef, useState } from "react"
import type { Take } from "@/components/madison/drive"
import { loadSight } from "@/components/madison/sight"
import { counts, TOTAL } from "./counts"
import Knob from "./Knob"

// The table the renderer really uses, drawn as a map. Every square is thirty
// metres of city, and the bright ones can be seen from where the camera is.
const BOX = { x: -3150, z: -1000, w: 3500, d: 1750 },
  S = 0.4,
  legs = [
    ["work", "Capitol to Camp Randall"],
    ["skills", "Langdon to the Bakke"],
  ] as const
type Kit = {
  table: NonNullable<Awaited<ReturnType<typeof loadSight>>>
  takes: Record<string, Take>
  town: HTMLCanvasElement
}
// Every building outline on the map, from the same file the city is built from.
async function outlines() {
  const view = new DataView(
      await (await fetch("/map/madison.bin")).arrayBuffer(),
    ),
    canvas = document.createElement("canvas"),
    c = canvas.getContext("2d")!
  canvas.width = BOX.w * S
  canvas.height = BOX.d * S
  c.fillStyle = "#54488a"
  for (let i = 0, at = 4; i < view.getUint16(0, true); i++) {
    const n = view.getUint8(at)
    at += 4
    c.beginPath()
    for (let k = 0; k < n; k++, at += 4)
      c.lineTo(
        (view.getInt16(at, true) / 4 - BOX.x) * S,
        (view.getInt16(at + 2, true) / 4 - BOX.z) * S,
      )
    c.fill()
  }
  return canvas
}
export default function Sight() {
  const screen = useRef<HTMLCanvasElement>(null),
    box = useRef<HTMLElement>(null),
    [kit, set] = useState<Kit | null>(null),
    [leg, ride] = useState(0),
    [at, move] = useState(22),
    [seen, tell] = useState(0)
  // Only fetched once somebody scrolls near it.
  useEffect(() => {
    let alive = true
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        watch.disconnect()
        Promise.all([
          loadSight("/map/"),
          import("@/components/madison/drive"),
          outlines(),
        ])
          .then(([table, { takes }, town]) => {
            if (alive && table) set({ table, takes, town })
          })
          .catch(() => {})
      },
      { rootMargin: "500px" },
    )
    watch.observe(box.current!)
    return () => {
      alive = false
      watch.disconnect()
    }
  }, [])
  const name = legs[leg][0],
    p = at / 100
  useEffect(() => {
    const canvas = screen.current
    if (!kit || !canvas) return
    const c = canvas.getContext("2d")!,
      { table, takes, town } = kit,
      ride = table.legs[name],
      row = ride.first + Math.min(ride.count - 1, Math.floor(p * ride.count)),
      from = row * table.wide,
      lit = new Set<number>()
    let n = 0
    table.keys.forEach((key, k) => {
      if (!((table.rows[from + (k >> 3)] >> (k & 7)) & 1)) return
      n++
      lit.add(Math.floor(key / 4))
    })
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.drawImage(town, 0, 0)
    c.fillStyle = "#ffcf8ac0"
    lit.forEach((cell) =>
      c.fillRect(
        ((Math.floor(cell / 4096) - 2048) * 30 - BOX.x) * S + 0.5,
        (((cell % 4096) - 2048) * 30 - BOX.z) * S + 0.5,
        30 * S - 1,
        30 * S - 1,
      ),
    )
    // The ride, and where on it this is.
    const { keys } = takes[name]
    c.strokeStyle = "#a1f5ec"
    c.lineWidth = 3
    c.beginPath()
    keys.forEach((k) =>
      c.lineTo((k.pos[0] - BOX.x) * S, (k.pos[2] - BOX.z) * S),
    )
    c.stroke()
    let i = 0
    while (i < keys.length - 2 && keys[i + 1].at < p) i++
    const a = keys[i],
      b = keys[i + 1],
      t = Math.max(0, Math.min(1, (p - a.at) / (b.at - a.at))),
      x = (a.pos[0] + (b.pos[0] - a.pos[0]) * t - BOX.x) * S,
      z = (a.pos[2] + (b.pos[2] - a.pos[2]) * t - BOX.z) * S
    c.fillStyle = "#17102d"
    c.fillRect(x - 13, z - 13, 26, 26)
    c.fillStyle = "#ffffff"
    c.fillRect(x - 8, z - 8, 16, 16)
    tell(n)
  }, [kit, name, p])
  const [now, before] = counts[name][Math.min(59, Math.floor(p * 60))],
    rows: [string, number][] = [
      ["The whole city", TOTAL],
      ["In the shot, and big enough to notice", before],
      ["And not hidden behind something", now],
    ],
    pieces = kit?.table.keys.length ?? 0
  return (
    <figure className="lab" ref={box}>
      <div className="labPick" role="group" aria-label="Ride">
        {legs.map(([id, title], i) => (
          <button key={id} aria-pressed={i === leg} onClick={() => ride(i)}>
            {title}
          </button>
        ))}
      </div>
      <canvas
        className="sightMap"
        ref={screen}
        width={BOX.w * S}
        height={BOX.d * S}
        role="img"
        aria-label={`A map of campus. ${seen} of ${pieces} pieces of the city can be seen from here.`}
      />
      <div className="labKeys one">
        <Knob
          name="Along the ride"
          min={0}
          max={99.9}
          step={0.1}
          value={at}
          set={move}
          unit="%"
        />
      </div>
      <dl className="tris">
        {rows.map(([title, n], i) => (
          <div key={title} data-row={i}>
            <dt>{title}</dt>
            <dd>
              <i
                style={{ width: Math.max(0.5, (n / TOTAL) * 100) + "%" }}
                aria-hidden
              />
              {n.toLocaleString("en-US")}
            </dd>
          </div>
        ))}
      </dl>
      <figcaption>
        {pieces > 0 &&
          `${seen.toLocaleString("en-US")} of ${pieces.toLocaleString("en-US")} pieces can be seen from here. `}
        The bars are triangles drawn for one frame, reflections included. The
        engine counted them itself at sixty points along each ride.
      </figcaption>
    </figure>
  )
}
