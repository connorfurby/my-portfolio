"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import type { Free } from "./engine"
import { flight } from "./flight"
import { Pause, Play } from "./icons"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { dated, events, FIRST, LAST, yearSheet } from "./years"

// Winds Madison back to 1848 and lets it grow again.
type Spot = {
  name: string
  at: [number, number, number]
  far: number
  tilt: number
  yaw: number
}
const spots: Spot[] = [
  {
    name: "Bascom Hill",
    at: [-1540, 24, -70],
    far: 330,
    tilt: 0.42,
    yaw: 1.35,
  },
  {
    name: "State Street",
    at: [-620, 14, -10],
    far: 560,
    tilt: 0.55,
    yaw: 0.35,
  },
  { name: "The Capitol", at: [0, 30, 0], far: 420, tilt: 0.36, yaw: 0.7 },
  { name: "West campus", at: [-2250, 16, 60], far: 760, tilt: 0.5, yaw: 0.5 },
  { name: "The isthmus", at: [-900, 0, 0], far: 1500, tilt: 0.62, yaw: 0.25 },
]
const { sin, cos, max, min, exp } = Math
export default function TimeMachine({ leave }: { leave: () => void }) {
  const [year, set] = useState(FIRST),
    [going, go] = useState(true),
    [spot, look] = useState(0),
    [built, tally] = useState(0),
    now = useRef({ year, going, spot }),
    sum = useRef<(y: number) => number>(() => 0),
    exact = useRef(FIRST)
  now.current = { year, going, spot }
  const state = useStage(
    true,
    (kit) => {
      const { engine } = kit
      let alive = true,
        ready = false,
        yaw = spots[0].yaw,
        tilt = spots[0].tilt,
        far = spots[0].far * 1.4,
        zoom = 1,
        at = [...spots[0].at],
        was = 0,
        told = 0
      count("/time")
      void yearSheet(engine.height).then(({ sheet, count }) => {
        if (!alive) return
        sum.current = count
        engine.year(FIRST, sheet)
        ready = true
      })
      return {
        key(k) {
          if (k === " ") {
            go((v) => !v)
            return true
          }
        },
        frame(dt) {
          const { going, spot } = now.current,
            s = spots[spot]
          if (ready && going) {
            exact.current = min(LAST, exact.current + dt * 5.5)
            if (exact.current >= LAST) go(false)
          }
          if (ready) engine.year(exact.current >= LAST ? 0 : exact.current)
          const y = Math.floor(exact.current)
          if (y !== told) {
            told = y
            set(y)
            tally(sum.current(y))
          }
          if (spot !== was) {
            was = spot
            zoom = 1
          }
          const d = kit.drag(),
            st = kit.steer(),
            k = 1 - exp(-dt * 1.8)
          yaw -= d.x * 0.005 + st.x * dt * 0.8 - (going ? dt * 0.03 : 0)
          tilt = max(0.12, min(1.3, tilt + d.y * 0.004))
          zoom = max(
            0.3,
            min(2, zoom * exp(-kit.zoom() * 0.7 - st.y * dt * 0.6)),
          )
          at = at.map((v, i) => v + (s.at[i] - v) * k)
          far +=
            (s.far * zoom * (innerWidth < innerHeight ? 1.35 : 1) - far) * k
          const base = max(0, engine.height(at[0], at[2])),
            view: Free = {
              eye: [
                at[0] + sin(yaw) * cos(tilt) * far,
                base + at[1] + sin(tilt) * far,
                at[2] + cos(yaw) * cos(tilt) * far,
              ],
              look: [at[0], base + at[1], at[2]],
              fov: 40,
              room: false,
            }
          view.eye[1] = max(
            view.eye[1],
            engine.height(view.eye[0], view.eye[2]) + 12,
          )
          kit.view(view)
        },
        stop() {
          alive = false
          engine.year(0)
        },
      }
    },
    leave,
  )
  const news = events.filter(([y]) => y <= year).pop() ?? events[0],
    fresh = dated.filter((d) => d.year === year).map((d) => d.name)
  useEffect(() => {
    if (fresh.length) flight.sfx("bricks")
  }, [fresh.length])
  const wind = (y: number) => {
    exact.current = y
    go(false)
    set(y)
    tally(sum.current(y))
  }
  return (
    <Stage
      title={state === "ready" ? String(year) : "Winding back"}
      line={
        built
          ? `About ${built.toLocaleString("en-US")} buildings standing`
          : "Before any of it"
      }
      leave={leave}
      tools={
        <button onClick={() => look((spot + 1) % spots.length)}>
          {spots[spot].name}
        </button>
      }
    >
      <div className="slate">
        <p aria-live="polite">
          <b>{news[0]}</b> {news[1]}
        </p>
        <div className="wind">
          <button
            onClick={() => {
              if (exact.current >= LAST) exact.current = FIRST
              go(!going)
            }}
            aria-label={going ? "Pause" : "Play"}
          >
            {going ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <input
            type="range"
            min={FIRST}
            max={LAST}
            value={year}
            aria-label="Year"
            onChange={(e) => wind(Number(e.target.value))}
          />
        </div>
        <small>
          {dated.length} landmarks have their real dates. The rest are guesses
          from their size and street.
        </small>
      </div>
    </Stage>
  )
}
