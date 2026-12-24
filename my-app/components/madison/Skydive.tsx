"use client"
import { useRef, useState } from "react"
import type { Bit, Prop } from "./engine"
import { count } from "./count"
import { finished } from "./purse"
import { dressed, mine } from "./wardrobe"
import { flight } from "./flight"
import * as m from "./models"
import { LIFT } from "./ground"
import { fetchPlans, type Plan } from "./plans"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { town } from "./town"

// Out of the door at three thousand feet, down through a string of rings, and
// onto Bascom Hill as gently as possible.
const { sin, cos, max, min, hypot, atan2, PI, exp, abs, round, random } = Math
const TARGET: [number, number] = [-1500, -74],
  UP = 940,
  FALL = 9,
  GLIDE = 5
const ranks: [number, string][] = [
  [2.5, "Dead center. Lincoln stood up."],
  [8, "On the bullseye. People are clapping."],
  [20, "On the hill, and on your feet."],
  [60, "Close enough to walk it."],
  [200, "Somebody’s roof garden, probably."],
  [1e9, "Technically still Madison."],
]
const hoop = (r: number, tone: number, glow: number): Bit[] =>
  Array.from({ length: 26 }, (_, i): Bit => {
    const a = (i / 26) * PI * 2
    return [
      cos(a) * r,
      0,
      sin(a) * r,
      1.1,
      1.1,
      (r * PI * 2) / 26,
      i % 2 ? tone : 0xfff4e0,
      glow,
      -a,
    ]
  })
type Ring = {
  x: number
  y: number
  z: number
  r: number
  yaw: number
  pitch: number
  prop: Prop
  lit: Prop
  // 0 waiting, 1 through it, 2 missed.
  got: number
}
type Stagey = "ride" | "fall" | "glide" | "down"
export default function Skydive({
  leave,
  walk,
}: {
  leave: () => void
  walk: () => void
}) {
  const [stage, set] = useState<Stagey>("ride"),
    [high, meter] = useState(UP),
    [score, tally] = useState(0),
    [end, tell] = useState({
      off: 0,
      rings: 0,
      total: 0,
      best: 0,
      fresh: false,
    }),
    [round_, again] = useState(0),
    [cheer, shout] = useState(""),
    [gust, blow] = useState(0),
    go = useRef(() => {}),
    turn = useRef(0),
    pin = useRef<HTMLParagraphElement>(null),
    sock = useRef<HTMLElement>(null)
  turn.current = round_
  const state = useStage(
    true,
    (kit) => {
      let roofs: Plan[] = []
      void fetchPlans()
        .then((all) => {
          roofs = all.filter(
            ({ p }) => hypot(p[0][0] - TARGET[0], p[0][1] - TARGET[1]) < 420,
          )
        })
        .catch(() => {})
      const { engine } = kit,
        plane = engine.make(m.plane, "bright"),
        body = engine.figure(dressed({ ...mine(), hand: "none" })),
        silk = engine.make(m.canopy.slice(0, -5), "bright"),
        marks = [
          engine.make(m.ring(3, 0xffd04a), "bright"),
          engine.make(m.ring(8, 0xc5203a), "bright"),
          engine.make(m.ring(16, 0xc5203a), "bright"),
        ],
        air = engine.swarm(420),
        // The ground, or the roof of whatever stands there.
        hill = (x: number, z: number) => {
          let top = max(0.2, engine.height(x, z))
          for (const { p, tall } of roofs) {
            if (abs(p[0][0] - x) > 130 || abs(p[0][1] - z) > 130) continue
            let is = false
            for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
              const [a, b] = p[i],
                [c, d] = p[j]
              if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a)
                is = !is
            }
            if (is)
              top = max(top, engine.height(p[0][0], p[0][1]) + tall * LIFT)
          }
          return top
        },
        base = hill(...TARGET)
      marks.forEach((r) => r.at(TARGET[0], base + 1, TARGET[1]))
      let on = -1,
        now: Stagey = "ride",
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
        tilt = 0.5,
        rings: Ring[] = [],
        coins: number[][] = [],
        points = 0,
        streak = 0,
        next = 0,
        said = 0,
        painted = 0,
        flash = 0
      const wind = { x: 0, z: 0 },
        // Bits of cloud going past, so the speed shows.
        fluff = Array.from({ length: 90 }, () => [
          (random() - 0.5) * 120,
          (random() - 0.5) * 140,
          (random() - 0.5) * 120,
          0.3 + random() * 0.5,
        ])
      const to = (s: Stagey) => {
        now = s
        t = 0
        set(s)
      }
      const cry = (text: string) => {
        shout(text)
        clearTimeout(said)
        said = window.setTimeout(() => shout(""), 1100)
      }
      const clear = () => {
        rings.forEach((r) => {
          r.prop.drop()
          r.lit.drop()
        })
        rings = []
        coins = []
      }
      const add = (
        x: number,
        y: number,
        z: number,
        r: number,
        yaw: number,
        pitch: number,
      ) => {
        const prop = engine.make(hoop(r, 0x8f6bd8, 0.7), "bright"),
          lit = engine.make(hoop(r, 0xffd04a, 1), "bright")
        prop.at(x, y, z, yaw, pitch)
        lit.at(x, y, z, yaw, pitch)
        rings.push({ x, y, z, r, yaw, pitch, prop, lit, got: 0 })
      }
      // The rings go in once they've jumped, starting from wherever that was.
      function string() {
        clear()
        next = 0
        const floor = base + 250,
          drop = (y - 95 - floor) / (FALL - 1),
          a = atan2(TARGET[0] - x, TARGET[1] - z),
          // Where the last one goes: short of the hill, with room to glide.
          ex = TARGET[0] - sin(a) * 230,
          ez = TARGET[1] - cos(a) * 230,
          sx = x + vx * 1.7,
          sz = z + vz * 1.7,
          twist = random() * PI * 2
        for (let i = 0; i < FALL; i++) {
          const k = i / (FALL - 1),
            sway = sin(k * PI) * 34,
            q = twist + k * PI * 2.3
          add(
            sx + (ex - sx) * k + cos(q) * sway,
            y - 95 - drop * i,
            sz + (ez - sz) * k + sin(q) * sway,
            11 - k * 2.4,
            0,
            0,
          )
        }
        for (let i = 0; i < GLIDE; i++) {
          const k = (i + 1) / (GLIDE + 0.6),
            side = sin(i * 2.1 + twist) * 26
          add(
            ex + (TARGET[0] - ex) * k + cos(a) * side,
            base + 150 * (1 - k) + 10,
            ez + (TARGET[1] - ez) * k - sin(a) * side,
            10,
            a,
            PI / 2,
          )
        }
        rings.forEach((r, i) => {
          const p = rings[i - 1]
          if (!p) return
          for (let k = 1; k < 5; k++) {
            const f = k / 5
            coins.push([
              p.x + (r.x - p.x) * f,
              p.y + (r.y - p.y) * f,
              p.z + (r.z - p.z) * f,
              0,
            ])
          }
        })
      }
      function reset() {
        on = turn.current
        const a = random() * PI * 2,
          w = 1.5 + random() * 3
        wind.x = sin(a) * w
        wind.z = cos(a) * w
        blow(w)
        yaw = -PI / 2 - 0.25
        x = TARGET[0] + 640
        z = TARGET[1] + 240
        y = UP
        vx = sin(yaw) * 46
        vz = cos(yaw) * 46
        vy = bank = nose = open = spin = points = streak = 0
        tally(0)
        clear()
        plane.show(true)
        body.show(false)
        silk.show(false)
        to("ride")
      }
      go.current = () => {
        if (now === "ride") {
          body.show(true)
          string()
          flight.sfx("swish")
          to("fall")
        } else if (now === "fall" && t > 0.8) {
          flight.sfx("petals")
          to("glide")
          silk.show(true)
        }
      }
      const win = (n: number) => {
        points += n
        tally(points)
      }
      // Whether the last step went through a ring, or past it.
      function thread(px: number, py: number, pz: number) {
        while (next < rings.length) {
          const r = rings[next],
            flat = r.pitch === 0
          let k: number
          if (flat) {
            if (y > r.y) return
            k = (py - r.y) / (py - y || 1)
          } else {
            const nx = sin(r.yaw),
              nz = cos(r.yaw),
              a = (px - r.x) * nx + (pz - r.z) * nz,
              b = (x - r.x) * nx + (z - r.z) * nz
            if (b < 0 && y > r.y - 14) return
            k = a < 0 && b > 0 ? a / (a - b) : 1
          }
          k = max(0, min(1, k))
          const u = px + (x - px) * k,
            v = py + (y - py) * k,
            w = pz + (z - pz) * k,
            off = hypot(u - r.x, flat ? 0 : v - r.y, w - r.z)
          r.got = off < r.r + 1.4 ? 1 : 2
          r.prop.show(false)
          r.lit.show(false)
          next++
          if (r.got === 1) {
            streak++
            const n = 100 * min(5, streak)
            win(n)
            cry(streak > 1 ? `${streak} in a row, +${n}` : `+${n}`)
            flight.sfx(streak > 2 ? "all" : "found")
            flash = 1
            for (let i = 0; i < 26; i++) {
              const a = (i / 26) * PI * 2
              sparks.push([
                r.x + cos(a) * r.r,
                r.y + (flat ? 0 : sin(a) * r.r),
                r.z + (flat ? sin(a) * r.r : 0),
                cos(a) * 9,
                4,
                sin(a) * 9,
                0.9,
              ])
            }
          } else {
            streak = 0
            flight.sfx("gasp")
          }
        }
      }
      const sparks: number[][] = []
      return {
        key(k) {
          if (k === " " || k === "enter") {
            go.current()
            return true
          }
          if (k === "r") {
            again((n) => n + 1)
            return true
          }
        },
        frame(dt, clock) {
          if (on !== turn.current) reset()
          t += dt
          flash *= exp(-dt * 4)
          const s = kit.steer(),
            d = kit.drag(),
            [ax, ay, az] = [x, y, z]
          spin += -d.x * 0.006
          tilt = max(-0.2, min(1.25, tilt + d.y * 0.004))
          if (now !== "ride") spin *= exp(-dt * 0.5)
          const px = sin(yaw),
            pz = cos(yaw)
          if (now === "ride") {
            x += vx * dt
            z += vz * dt
            y = UP + sin(t * 0.7) * 1.5
            plane.at(x, y, z, yaw, 0, sin(t * 0.6) * 0.03)
            // The pilot isn't going round twice.
            if (hypot(x - TARGET[0], z - TARGET[1]) < 260) go.current()
            const a = yaw + 2.5 + spin
            kit.view({
              eye: [x + sin(a) * 26, y + 7, z + cos(a) * 26],
              look: [x, y - 1, z],
              fov: 50,
              room: false,
            })
          } else if (now === "fall") {
            // Tuck and it's quicker, spread out and it's slower.
            yaw -= s.x * dt * 1.5
            bank += (s.x * 0.7 - bank) * min(1, dt * 4)
            nose += (s.y * 0.7 - nose) * min(1, dt * 4)
            const run = 13 + s.y * 24
            vx += (px * run + pz * -s.x * 9 + wind.x - vx) * min(1, dt * 1.5)
            vz += (pz * run + px * s.x * 9 + wind.z - vz) * min(1, dt * 1.5)
            vy += (-(46 + abs(s.y) * 9) - vy) * min(1, dt * 0.8)
            x += vx * dt
            y += vy * dt
            z += vz * dt
            thread(ax, ay, az)
            plane.at(x + 200, UP, z, yaw)
            plane.show(t < 2.5)
            const flap = sin(clock * 21) * 0.09
            body.pose({
              x,
              y,
              z,
              yaw,
              pitch: PI * 0.46 + nose * 0.5,
              roll: -bank * 0.9,
              floor: -90,
              size: 1.15,
              swing: [
                0,
                -0.7,
                0.5 + flap,
                0.5 - flap,
                -0.5 - flap,
                -0.5 + flap,
              ],
              side: [0, 0, -1.25 + flap, 1.25 + flap, -0.3, 0.3],
            })
            const a = yaw + PI + spin,
              c = 9
            kit.view({
              eye: [
                x + sin(a) * c * cos(tilt + 0.35),
                y + 1.5 + c * sin(tilt + 0.35),
                z + cos(a) * c * cos(tilt + 0.35),
              ],
              look: [x + vx * 0.12, y - 3, z + vz * 0.12],
              fov: 62 + min(14, -vy * 0.22) - flash * 5,
              room: false,
              roll: bank * 0.24,
            })
            // The other thing that opens a canopy is good sense.
            if (y - hill(x, z) < 175) go.current()
          } else {
            const ground = hill(x, z)
            if (now === "glide") {
              open = min(1, open + dt * 1.2)
              yaw -= s.x * dt * 1.25
              bank += (s.x * 0.5 - bank) * min(1, dt * 2.8)
              // Pulling back flares: slower, and softer near the ground.
              const run = 14 + s.y * 6,
                sink = 7 + s.y * 3.2 + abs(bank) * 3
              vx += (px * run + wind.x - vx) * min(1, dt * 1.8)
              vz += (pz * run + wind.z - vz) * min(1, dt * 1.8)
              vy += (-sink - vy) * min(1, dt * (0.6 + open * 2.4))
              x += vx * dt
              y += vy * dt
              z += vz * dt
              thread(ax, ay, az)
              if (y <= ground + 0.2) {
                y = ground + 0.2
                const far = hypot(x - TARGET[0], z - TARGET[1]),
                  hits = rings.filter((r) => r.got === 1).length,
                  bonus = round(max(0, 1000 - far * 14) / 10) * 10,
                  total = points + bonus
                let was = 0
                try {
                  was = Number(localStorage.getItem("madison-dive-score")) || 0
                  if (total > was)
                    localStorage.setItem("madison-dive-score", String(total))
                } catch {}
                finished("dive", total, "Skydive", total > was && was > 0)
                tell({
                  off: far,
                  rings: hits,
                  total,
                  best: max(was, total),
                  fresh: total > was && was > 0,
                })
                rings.forEach((r) => {
                  r.prop.show(false)
                  r.lit.show(false)
                })
                count("/skydive")
                flight.sfx(far < 20 ? "roar" : "thud")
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
              size,
            )
            const kickLegs = now === "glide" ? sin(clock * 2.2) * 0.12 : 0
            body.pose({
              x,
              y: y + (now === "glide" ? 0.2 : 0),
              z,
              yaw,
              roll: now === "glide" ? -bank * 0.8 : 0,
              pitch: 0,
              floor: now === "down" ? ground : -90,
              swing:
                now === "glide"
                  ? [0, 0, 2.9, 2.9, 0.3 + kickLegs, 0.3 - kickLegs]
                  : [
                      0,
                      0,
                      2.7 + sin(clock * 9) * 0.3,
                      2.7 - sin(clock * 9) * 0.3,
                      0,
                      0,
                    ],
              side: now === "glide" ? [0, 0, -0.2, 0.2, 0, 0] : undefined,
            })
            const a = yaw + PI + spin + (now === "down" ? t * 0.25 : 0),
              c = now === "down" ? 12 : 21
            kit.view({
              eye: [
                x + sin(a) * c * cos(tilt * 0.6),
                max(ground + 2, y + 5 + c * sin(tilt * 0.6)),
                z + cos(a) * c * cos(tilt * 0.6),
              ],
              look: [x, y + 2.4, z],
              fov: 52 - flash * 4,
              room: false,
              roll: bank * 0.14,
            })
          }
          // -------------------------------------------------- what's in the air
          let n = 0
          if (now === "fall" || now === "glide") {
            rings.forEach((r, i) => {
              if (r.got) return
              r.lit.show(i === next)
              r.prop.show(i !== next && i < next + 4)
            })
            coins.forEach((c) => {
              if (c[3] || abs(c[1] - y) > 190) return
              if (hypot(c[0] - x, c[1] - y, c[2] - z) < 5) {
                c[3] = 1
                win(25)
                flight.sfx("coin")
                return
              }
              const w = 0.7 + sin(clock * 5 + c[1]) * 0.25
              air.set(n++, c[0], c[1], c[2], w + 0.5, 0xffd04a, 1)
            })
          }
          if (now !== "down")
            fluff.forEach((f) => {
              // Wraps round whoever is falling.
              const wrap = (v: number, c: number, r: number) =>
                ((((v - c) % r) + r * 1.5) % r) - r / 2 + c
              air.set(
                n++,
                wrap(f[0], x, 120),
                wrap(f[1], y, 140),
                wrap(f[2], z, 120),
                f[3],
                0xffffff,
                0.5,
              )
            })
          for (let i = sparks.length - 1; i >= 0; i--) {
            const p = sparks[i]
            p[6] -= dt
            if (p[6] < 0) {
              sparks[i] = sparks[sparks.length - 1]
              sparks.pop()
              continue
            }
            p[0] += p[3] * dt
            p[1] += (p[4] + vy * 0.7) * dt
            p[2] += p[5] * dt
            if (n < 418) air.set(n++, p[0], p[1], p[2], p[6] * 0.9, 0xffd04a, 1)
          }
          air.draw(n)
          if (++painted % 3 === 0) meter(round(y - hill(x, z)))
          if (sock.current)
            sock.current.style.rotate =
              (atan2(wind.x, wind.z) * -1 + yaw + PI).toFixed(2) + "rad"
          // What to steer for: the next ring, and then the hill.
          const el = pin.current
          if (el) {
            const r = now === "fall" || now === "glide" ? rings[next] : null,
              at: [number, number, number] = r
                ? [r.x, r.y, r.z]
                : [TARGET[0], base + 6, TARGET[1]],
              [u, v, far] = engine.spot(...at, true),
              seen = far > 0 && now !== "down"
            el.hidden = !seen
            const cu = max(0.05, min(0.95, u)),
              cv = max(0.12, min(0.86, v))
            el.style.translate = `${(cu * 100).toFixed(1)}vw ${(cv * 100).toFixed(1)}lvh`
            const text = r
              ? `Ring ${next + 1} of ${rings.length}`
              : `Bascom Hill ${round(hypot(x - TARGET[0], z - TARGET[1]))} m`
            if (el.textContent !== text) el.textContent = text
          }
        },
        stop() {
          clearTimeout(said)
          clear()
          ;[plane, silk, ...marks].forEach((p) => p.drop())
          body.drop()
          air.drop()
        },
      }
    },
    leave,
  )
  return (
    <Stage
      title={
        state !== "ready"
          ? "Climbing"
          : stage === "ride"
            ? "The door’s open"
            : stage === "fall"
              ? "Falling"
              : stage === "glide"
                ? "Under canopy"
                : "Down"
      }
      line={
        stage === "ride"
          ? "Aim for the bullseye on Bascom Hill"
          : stage === "fall"
            ? "Steer through the rings"
            : stage === "glide"
              ? "Last few rings, then the bullseye"
              : undefined
      }
      leave={leave}
      pad={stage === "fall" || stage === "glide"}
    >
      <p className="diveMark" ref={pin} hidden />
      {state === "ready" && stage !== "down" && (
        <div className="dash" aria-hidden>
          <b>{score}</b>
          <span>{high} m up</span>
          <span className="windsock">
            <i ref={sock}>↑</i> Wind {gust.toFixed(0)} m/s
          </span>
        </div>
      )}
      {cheer && stage !== "down" && (
        <p className="callout small" key={cheer}>
          {cheer}
        </p>
      )}
      {state === "ready" && (stage === "ride" || stage === "fall") && (
        <button className="roamOpen" onClick={() => go.current()}>
          <kbd>Space</kbd> {stage === "ride" ? "Jump" : "Open the canopy"}
        </button>
      )}
      {state === "ready" && stage === "fall" && (
        <p className="roamHint fades">
          <span className="forKeys">
            A and D steer. W dives forward, S holds back.
          </span>
          <span className="forThumbs">Left thumb steers.</span>
        </p>
      )}
      {stage === "down" && (
        <div className="finale" role="status">
          <b>{end.total}</b>
          <p>
            {end.fresh ? "Your best yet. " : ""}
            {ranks.find(([far]) => end.off < far)![1]}
          </p>
          <ol>
            <li>
              Rings{" "}
              <span>
                {end.rings} of {FALL + GLIDE}
              </span>
            </li>
            <li>
              From the bullseye <span>{end.off.toFixed(1)} m</span>
            </li>
            <li>
              Best score <span>{end.best}</span>
            </li>
          </ol>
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
