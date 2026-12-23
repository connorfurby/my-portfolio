"use client"
import { useRef, useState } from "react"
import { count } from "./count"
import { flight } from "./flight"
import * as m from "./models"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { town } from "./town"

// Out of the door at three thousand feet, with one job: land on Bascom Hill.
const { sin, cos, max, min, hypot, atan2, PI, exp, abs, round } = Math
const TARGET: [number, number] = [-1500, -74],
  UP = 940
const ranks: [number, string][] = [
  [2.5, "Dead center. Lincoln stood up."],
  [8, "On the bullseye. People are clapping."],
  [20, "On the hill, and on your feet."],
  [60, "Close enough to walk it."],
  [200, "Somebody’s roof garden, probably."],
  [1e9, "Technically still Madison."],
]
export default function Skydive({
  leave,
  walk,
}: {
  leave: () => void
  walk: () => void
}) {
  const [stage, set] = useState<"ride" | "fall" | "glide" | "down">("ride"),
    [high, meter] = useState(UP),
    [off, tell] = useState(0),
    [round_, again] = useState(0),
    [record, best] = useState(0),
    go = useRef(() => {}),
    turn = useRef(0)
  turn.current = round_
  const state = useStage(
    true,
    (kit) => {
      const { engine } = kit,
        plane = engine.make(m.plane),
        body = engine.make(m.jumper),
        silk = engine.make(m.canopy),
        rings = [
          engine.make(m.ring(3, 0xffd04a)),
          engine.make(m.ring(8, 0xc5203a)),
          engine.make(m.ring(16, 0xc5203a)),
        ],
        hill = (x: number, z: number) => max(0.2, engine.height(x, z))
      const base = hill(...TARGET)
      rings.forEach((r) => r.at(TARGET[0], base + 1, TARGET[1]))
      let on = -1,
        now: typeof stage = "ride",
        x = 0,
        y = 0,
        z = 0,
        vx = 0,
        vy = 0,
        vz = 0,
        yaw = 0,
        bank = 0,
        nose = 0,
        t = 0,
        open = 0,
        spin = 0,
        tilt = 0.5
      const wind = { x: 0, z: 0 }
      const to = (s: typeof stage) => {
        now = s
        t = 0
        set(s)
      }
      function reset() {
        on = turn.current
        const a = Math.random() * PI * 2,
          w = 2 + Math.random() * 3
        wind.x = sin(a) * w
        wind.z = cos(a) * w
        yaw = -PI / 2 - 0.25
        x = TARGET[0] + 900
        z = TARGET[1] + 330
        y = UP
        vx = sin(yaw) * 46
        vz = cos(yaw) * 46
        vy = bank = nose = open = spin = 0
        plane.show(true)
        body.show(false)
        silk.show(false)
        to("ride")
      }
      go.current = () => {
        if (now === "ride") {
          body.show(true)
          flight.sfx("swish")
          to("fall")
        } else if (now === "fall" && t > 0.8) {
          flight.sfx("petals")
          to("glide")
          silk.show(true)
          body.show(false)
        }
      }
      return {
        key(k) {
          if (k === " " || k === "enter") {
            go.current()
            return true
          }
        },
        frame(dt) {
          if (on !== turn.current) reset()
          t += dt
          const s = kit.steer(),
            d = kit.drag()
          spin += -d.x * 0.006
          tilt = max(-0.2, min(1.25, tilt + d.y * 0.004))
          if (now !== "ride") spin *= exp(-dt * 0.35)
          const px = sin(yaw),
            pz = cos(yaw)
          if (now === "ride") {
            x += vx * dt
            z += vz * dt
            y = UP + sin(t * 0.7) * 1.5
            plane.at(x, y, z, yaw, 0, sin(t * 0.6) * 0.03)
            if (x < TARGET[0] - 700) reset()
            const a = yaw + 2.5 + spin
            kit.view({
              eye: [x + sin(a) * 26, y + 7, z + cos(a) * 26],
              look: [x, y - 1, z],
              fov: 50,
              room: false,
            })
          } else if (now === "fall") {
            // Belly to the wind. Leaning is the only steering there is.
            yaw -= s.x * dt * 1.1
            bank += (s.x * 0.6 - bank) * min(1, dt * 3)
            nose += (s.y * 0.7 - nose) * min(1, dt * 3)
            const run = 12 + s.y * 22
            vx += (px * run + wind.x - vx) * min(1, dt * 0.7)
            vz += (pz * run + wind.z - vz) * min(1, dt * 0.7)
            vy += (-(54 + s.y * 10) - vy) * min(1, dt * 0.55)
            x += vx * dt
            y += vy * dt
            z += vz * dt
            plane.at(x + 200, UP, z, yaw)
            plane.show(t < 2.5)
            body.at(x, y, z, yaw, nose * 0.8, -bank)
            const a = yaw + PI + spin,
              c = 7
            kit.view({
              eye: [
                x + sin(a) * c * cos(tilt),
                y + 1.5 + c * sin(tilt),
                z + cos(a) * c * cos(tilt),
              ],
              look: [x, y, z],
              fov: 62 + min(12, -vy * 0.2),
              room: false,
              roll: bank * 0.3,
            })
            // The other thing that opens a canopy is good sense.
            if (y - hill(x, z) < 190) go.current()
          } else {
            const ground = hill(x, z)
            if (now === "glide") {
              open = min(1, open + dt * 1.2)
              yaw -= s.x * dt * 0.95
              bank += (s.x * 0.5 - bank) * min(1, dt * 2.4)
              // Pulling back flares: slower, and softer near the ground.
              const run = 11 + s.y * 5,
                // Quicker while there is nothing to see but air.
                sink =
                  6.2 +
                  s.y * 2.6 +
                  abs(bank) * 3 +
                  min(16, max(0, y - ground - 90) * 0.05)
              vx += (px * run + wind.x - vx) * min(1, dt * 1.6)
              vz += (pz * run + wind.z - vz) * min(1, dt * 1.6)
              vy += (-sink - vy) * min(1, dt * (0.6 + open * 2))
              x += vx * dt
              y += vy * dt
              z += vz * dt
              if (y <= ground + 0.2) {
                y = ground + 0.2
                const far = hypot(x - TARGET[0], z - TARGET[1])
                tell(far)
                let was = 0
                try {
                  was = Number(localStorage.getItem("madison-dive")) || 0
                  if (!was || far < was) {
                    localStorage.setItem("madison-dive", far.toFixed(1))
                    was = far
                  }
                } catch {}
                best(was)
                count("/skydive")
                flight.sfx(far < 20 ? "all" : "chalk")
                town.last = { x, z, yaw }
                to("down")
              }
            }
            const size =
              now === "down" ? max(0.02, 1 - t * 0.8) : 0.25 + open * 0.75
            silk.at(
              x,
              y,
              z,
              yaw,
              now === "down" ? -min(1.3, t) : s.y * 0.12,
              -bank,
              now === "down" ? 1 : size,
            )
            const a = yaw + PI + spin + (now === "down" ? t * 0.25 : 0),
              c = 21
            kit.view({
              eye: [
                x + sin(a) * c * cos(tilt * 0.6),
                max(ground + 2, y + 5 + c * sin(tilt * 0.6)),
                z + cos(a) * c * cos(tilt * 0.6),
              ],
              look: [x, y + 2.4, z],
              fov: 52,
              room: false,
              roll: bank * 0.14,
            })
          }
          meter(round(y - hill(x, z)))
          const pin = document.querySelector<HTMLElement>(".diveMark")
          if (pin) {
            const [u, v, far] = engine.spot(
                TARGET[0],
                base + 6,
                TARGET[1],
                true,
              ),
              seen = far > 0 && now !== "down"
            pin.hidden = !seen
            const cu = max(0.05, min(0.95, u)),
              cv = max(0.12, min(0.86, v))
            pin.style.translate = `${(cu * 100).toFixed(1)}vw ${(cv * 100).toFixed(1)}lvh`
            pin.textContent = `Bascom Hill ${round(hypot(x - TARGET[0], z - TARGET[1]))} m`
          }
          const flag = document.querySelector<HTMLElement>(".windsock i")
          if (flag)
            flag.style.rotate =
              (atan2(wind.x, -wind.z) - (PI - yaw - spin)).toFixed(2) + "rad"
        },
        stop() {
          ;[plane, body, silk, ...rings].forEach((p) => p.drop())
        },
      }
    },
    leave,
  )
  return (
    <Stage
      title={state === "ready" ? "Skydive" : "Climbing to altitude"}
      line={
        stage === "ride"
          ? "Jump when the hill is ahead of you"
          : stage === "fall"
            ? "Lean to steer. Open the canopy when you like"
            : stage === "glide"
              ? "Steer for the rings. Pull back to slow down"
              : "Down"
      }
      leave={leave}
      pad={stage === "fall" || stage === "glide"}
    >
      <p className="diveMark" hidden aria-hidden />
      <div className="dash" aria-hidden>
        <b>{high} m</b>
        <span className="windsock">
          wind <i>↑</i>
        </span>
      </div>
      {stage !== "down" && stage !== "glide" && state === "ready" && (
        <button className="roamOpen" onClick={() => go.current()}>
          <kbd>Space</kbd> {stage === "ride" ? "Jump" : "Open the canopy"}
        </button>
      )}
      {stage === "down" && (
        <div className="finale" role="status">
          <b>{off.toFixed(1)} m</b>
          <p>{ranks.find(([far]) => off < far)![1]}</p>
          <p>Your best is {record.toFixed(1)} m.</p>
          <div className="resultKeys">
            <button className="main" onClick={() => again((n) => n + 1)}>
              Go again
            </button>
            <button onClick={walk}>Walk from here</button>
          </div>
        </div>
      )}
    </Stage>
  )
}
