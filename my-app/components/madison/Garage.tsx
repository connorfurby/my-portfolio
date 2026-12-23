"use client"
import { useEffect, useRef, useState } from "react"
import type { Bit, Prop } from "./engine"
import { count } from "./count"
import { flight } from "./flight"
import { drive as hillRoad } from "./hill"
import { stateLine } from "./mall"
import * as m from "./models"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { current } from "./themes"
import { town } from "./town"
import { loadGround, type Ground } from "./walk"

// Vehicles with a bit of weight to them, four timed courses, and the last ten
// people who ran each one to race against.
const { sin, cos, abs, min, max, hypot, atan2, PI, exp, floor } = Math
export const garage = {
  moped: {
    name: "Moped",
    line: "Quick, narrow and barely legal",
    bits: m.moped,
    top: 19,
    go: 11,
    turn: 1.9,
    long: 1.2,
    wide: 0.45,
    back: 7.5,
    up: 3.2,
    wet: false,
    grip: 7,
  },
  bus: {
    name: "Metro bus",
    line: "Eighteen metres of responsibility",
    bits: m.bus,
    top: 15,
    go: 4.2,
    turn: 0.72,
    long: 8.4,
    wide: 1.4,
    back: 21,
    up: 8,
    wet: false,
    grip: 9,
  },
  boat: {
    name: "Ice boat",
    line: "Fast on the lake, frozen or not",
    bits: m.iceboat,
    top: 36,
    go: 8,
    turn: 1.25,
    long: 3,
    wide: 1.6,
    back: 15,
    up: 5.4,
    wet: true,
    grip: 1.7,
  },
  zamboni: {
    name: "Zamboni",
    line: "Leaves the street better than it found it",
    bits: m.zamboni,
    top: 8.5,
    go: 5,
    turn: 1.3,
    long: 2.4,
    wide: 1.3,
    back: 11,
    up: 5,
    wet: false,
    grip: 8,
  },
} as const
export type Ride = keyof typeof garage
type P2 = [number, number]
type Course = {
  id: string
  name: string
  line: string
  ride: Ride
  gates: P2[]
  wide: number
}
const along = (from: number, to: number, n: number): P2[] =>
  Array.from({ length: n }, (_, i): P2 => {
    const x = from + ((to - from) * i) / (n - 1)
    return [x, stateLine(x)]
  })
export const courses: Course[] = [
  {
    id: "state",
    name: "State Street Sprint",
    line: "Capitol to Library Mall. Mind the café chairs",
    ride: "moped",
    gates: along(-180, -1060, 9),
    wide: 10,
  },
  {
    id: "drive",
    name: "Route 80",
    line: "Observatory Drive, end to end, on schedule",
    ride: "bus",
    gates: Array.from(
      { length: 11 },
      (_, i) =>
        hillRoad[
          floor(((i + 0.6) / 11.4) * (hillRoad.length - 1) * 0.92)
        ] as P2,
    ),
    wide: 12,
  },
  {
    id: "regatta",
    name: "Mendota Regatta",
    line: "Once round off the Terrace",
    ride: "boat",
    gates: [
      [-1330, -420],
      [-1130, -560],
      [-860, -640],
      [-640, -830],
      [-860, -1040],
      [-1180, -1000],
      [-1480, -820],
      [-1620, -560],
      [-1330, -430],
    ],
    wide: 22,
  },
  {
    id: "mall",
    name: "Resurfacing",
    line: "East Campus Mall by Zamboni. Speed is relative",
    ride: "zamboni",
    gates: [
      [-1208, -50],
      [-1208, -16],
      [-1208, 14],
      [-1208, 44],
      [-1208, 74],
      [-1208, 104],
      [-1208, 132],
    ],
    wide: 8,
  },
]
type Run = { name: string; time: number; path: string; day?: string }
type Book = Record<string, { last: Run[]; best: Omit<Run, "path">[] }>
// A run is a spot five times a second, written as steps from the one before.
const pack = (p: number[][]) => {
  let a = 0,
    b = 0,
    c = 0
  return p
    .map(([x, z, yaw]) => {
      const u = Math.round(x * 5),
        v = Math.round(z * 5),
        w = Math.round(yaw * 40),
        s = [u - a, v - b, w - c].map((n) => n.toString(36)).join(",")
      a = u
      b = v
      c = w
      return s
    })
    .join("z.")
}
const unpack = (s: string) => {
  let a = 0,
    b = 0,
    c = 0
  return s.split("z.").map((row) => {
    const [u, v, w] = row.split(",").map((n) => parseInt(n, 36) || 0)
    return [(a += u) / 5, (b += v) / 5, (c += w) / 40]
  })
}
const clock = (t: number) =>
  floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0")
const best = (id: string): Run | null => {
  try {
    return JSON.parse(localStorage.getItem("madison-run-" + id) ?? "null")
  } catch {
    return null
  }
}
export default function Drive({
  start,
  leave,
  walk,
}: {
  start: string
  leave: () => void
  walk: () => void
}) {
  const [ride, pick] = useState<Ride>("moped"),
    [course, race] = useState<Course | null>(null),
    [round, again] = useState(0),
    [speed, show] = useState(0),
    [time, tick] = useState(0),
    [at, pass] = useState(0),
    [call, shout] = useState(""),
    [end, finish] = useState<{ time: number; was: number } | null>(null),
    [book, open] = useState<Book>({}),
    [name, sign] = useState(""),
    [sent, post] = useState<"" | "sending" | "sent" | string>(""),
    [menu, list] = useState(false)
  const last = useRef<number[][]>([]),
    ground = useRef<Ground | null>(null),
    parts = useRef({ ride, course, book })
  parts.current = { ride, course, book }
  const [ready, set] = useState(false)
  useEffect(() => {
    const [what, which] = start.split("@"),
      c = courses.find((c) => c.id === what)
    if (c) {
      race(c)
      pick(c.ride)
    } else if (what in garage) pick(what as Ride)
    void which
    try {
      sign(localStorage.getItem("madison-name") ?? "")
    } catch {}
    void loadGround().then((g) => {
      ground.current = g
      set(true)
    })
    fetch("/api/races")
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => r?.book && open(r.book))
      .catch(() => {})
  }, [start])
  const state = useStage(
    ready,
    (kit) => {
      const { engine } = kit,
        map = ground.current!
      let me: Prop | null = null,
        key = "",
        x = 0,
        z = 0,
        y = 0,
        yaw = 0,
        v = 0,
        slip = 0,
        tip = 0,
        lean = 0,
        swing = 0,
        peek = 0.0,
        gates: Prop[] = [],
        next: Prop | null = null,
        // Before the start, a countdown. After it, the clock.
        t = -3.2,
        path: number[][] = [],
        mark = 0,
        done = false,
        said = -1
      const ghosts: { prop: Prop; path: number[][] }[] = [],
        trail: Prop[] = []
      let laid = 0,
        since = 0
      const spec = () => garage[parts.current.ride]
      const open = (u: number, w: number) =>
        spec().wet
          ? engine.height(u, w) < -0.25 &&
            u > -3500 &&
            u < 1600 &&
            w > -1760 &&
            w < 1000
          : map.floor(u, w, y + 0.4) !== null
      const clear = (u: number, w: number, a: number) => {
        const { long, wide } = spec()
        for (const s of [1, -1, 0])
          for (const q of [1, -1])
            if (
              !open(
                u + sin(a) * long * s + cos(a) * wide * q,
                w + cos(a) * long * s - sin(a) * wide * q,
              )
            )
              return false
        return true
      }
      const floorAt = (u: number, w: number) =>
        spec().wet ? 0.05 : (map.floor(u, w, y + 1) ?? y)
      function put(u: number, w: number, a: number) {
        for (let r = 0; r < 80; r++)
          for (let i = 0; i < max(1, r * 6); i++) {
            const g = (i / max(1, r * 6)) * PI * 2,
              px = u + cos(g) * r * 0.8,
              pz = w + sin(g) * r * 0.8
            y = spec().wet ? 0 : (map.low(px, pz) ?? -99)
            if (y < -50 || !clear(px, pz, a)) continue
            x = px
            z = pz
            yaw = a
            v = slip = 0
            return
          }
      }
      function tidy() {
        me?.drop()
        next?.drop()
        next = null
        gates.forEach((g) => g.drop())
        gates = []
        ghosts.forEach((g) => g.prop.drop())
        ghosts.length = 0
      }
      const looks = () => {
        const r = parts.current.ride
        return r === "boat" && current.theme.ice < 0.4
          ? m.speedboat
          : (garage[r].bits as Bit[])
      }
      function begin() {
        tidy()
        me = engine.make(looks())
        const c = parts.current.course
        t = -3.2
        path = []
        mark = 0
        done = false
        said = -1
        pass(0)
        finish(null)
        post("")
        if (!c) {
          const here = town.last
          if (spec().wet) put(-1300, -340, -PI * 0.75)
          else if (here) put(here.x, here.z, here.yaw)
          else put(-240, stateLine(-240), -PI / 2)
          return
        }
        const [a, b] = c.gates,
          turn = atan2(b[0] - a[0], b[1] - a[1])
        put(a[0] - sin(turn) * 9, a[1] - cos(turn) * 9, turn)
        c.gates.forEach((g, i) => {
          const p = engine.make(m.gate(c.wide, false)),
            [u, w] = c.gates[min(i + 1, c.gates.length - 1)],
            [q, r] = c.gates[max(0, i - 1)]
          p.at(
            g[0],
            spec().wet ? 0 : (map.low(g[0], g[1]) ?? engine.height(g[0], g[1])),
            g[1],
            atan2(u - q, w - r),
          )
          gates.push(p)
        })
        next = engine.make(m.gate(c.wide, true))
        aim()
        const mine = best(c.id),
          runs = [
            ...(mine ? [mine] : []),
            ...(parts.current.book[c.id]?.last ?? []).slice(0, 10),
          ]
        runs.forEach((r, i) => {
          try {
            const path = unpack(r.path)
            if (path.length < 10) return
            ghosts.push({
              path,
              prop: engine.make(
                looks().map((b): Bit => {
                  const [x, y, z, w, h, d, , , turn] = b
                  // Yours is gold. Everybody else is ice.
                  return [
                    x,
                    y,
                    z,
                    w,
                    h,
                    d,
                    i || !mine ? 0x9fd8ff : 0xffd04a,
                    0.75,
                    turn,
                  ]
                }),
              ),
            })
          } catch {}
        })
      }
      function aim() {
        const c = parts.current.course
        gates.forEach((g, i) => g.show(i > mark))
        if (!c || !next || mark >= c.gates.length) return next?.show(false)
        const [u, w] = c.gates[min(mark + 1, c.gates.length - 1)],
          [q, r] = c.gates[max(0, mark - 1)],
          [gx, gz] = c.gates[mark]
        next.at(
          gx,
          spec().wet ? 0 : (map.low(gx, gz) ?? engine.height(gx, gz)),
          gz,
          atan2(u - q, w - r),
        )
      }
      return {
        key(k) {
          if (k === "r") {
            again((n) => n + 1)
            return true
          }
        },
        frame(dt, now) {
          const want =
            parts.current.ride +
            (parts.current.course?.id ?? "") +
            document.documentElement.dataset.round
          if (want !== key) {
            key = want
            begin()
          }
          const s = spec(),
            racing = !!parts.current.course,
            { x: sx, y: sy } = kit.steer(),
            held = kit.busy() || (racing && (t < 0 || done)),
            gas = held ? 0 : sy,
            pull = held ? 0 : sx
          if (racing && !done) {
            t += dt
            const n = Math.ceil(-t)
            if (n !== said && n <= 3) {
              said = n
              shout(n > 0 ? String(n) : n === 0 ? "Go!" : "")
              if (n >= 0) flight.sfx(n ? "tap" : "bells")
            }
          }
          // Reverse is slow, and brakes are better than engines.
          const brisk = gas * v < 0 ? s.go * 2.4 : s.go
          v += gas * brisk * dt
          v *= exp(-dt * (gas ? s.go / s.top : s.wet ? 0.25 : 0.7))
          v = max(-s.top * 0.3, min(s.top, v))
          const bite = min(1, abs(v) / (s.top * 0.28)),
            turned = pull * s.turn * bite * dt * (v < 0 ? 1 : -1)
          yaw += turned
          swing += (pull * bite - swing) * min(1, dt * 5)
          // On ice the hull keeps going the way it was going.
          slip += turned * abs(v) * (s.wet ? 0.9 : 0.12)
          slip *= exp(-dt * s.grip)
          const side = slip * (s.wet ? 1.4 : 1),
            dx = (sin(yaw) * v + cos(yaw) * side) * dt,
            dz = (cos(yaw) * v - sin(yaw) * side) * dt,
            steps = max(1, Math.ceil(hypot(dx, dz) / 0.35))
          for (let i = 0; i < steps; i++) {
            if (clear(x + dx / steps, z + dz / steps, yaw)) {
              x += dx / steps
              z += dz / steps
              continue
            }
            // Slides along whatever it hit, and loses most of its speed.
            if (abs(v) > 5) flight.sfx("bricks")
            if (clear(x + dx / steps, z, yaw)) x += dx / steps
            else if (clear(x, z + dz / steps, yaw)) z += dz / steps
            else yaw -= turned
            v *= abs(v) > 3 ? -0.28 : 0.4
            break
          }
          const f = floorAt(x + sin(yaw) * s.long, z + cos(yaw) * s.long),
            b = floorAt(x - sin(yaw) * s.long, z - cos(yaw) * s.long)
          y += ((f + b) / 2 - y) * min(1, dt * 9)
          tip += (-atan2(f - b, s.long * 2) - tip) * min(1, dt * 7)
          const bob =
            s.wet && current.theme.ice < 0.4 ? sin(now * 1.7) * 0.12 : 0
          lean +=
            (swing *
              (parts.current.ride === "moped" ? 0.42 : s.wet ? 0.2 : 0.05) *
              min(1, abs(v) / 8) -
              lean) *
            min(1, dt * 6)
          me?.at(x, y + bob, z, yaw, tip - (s.wet ? v * 0.002 : 0), lean)
          // What the Zamboni leaves behind it.
          since += abs(v) * dt
          if (parts.current.ride === "zamboni" && since > 1.5) {
            since = 0
            let p = trail[laid % 70]
            if (!p)
              p = trail[laid] = engine.make([
                [0, 0, 0, 2.7, 0.05, 1.7, 0xd9f1ff, 0.65],
              ])
            p.at(x - sin(yaw) * 3, b + 0.04, z - cos(yaw) * 3, yaw)
            laid = (laid + 1) % 70
          }
          const c = parts.current.course
          if (c && t >= 0 && !done) {
            if (floor(t * 5) >= path.length) path.push([x, z, yaw])
            tick(t)
            const [gx, gz] = c.gates[mark]
            if (hypot(gx - x, gz - z) < c.wide * 0.72 + s.long * 0.5) {
              mark++
              pass(mark)
              flight.sfx("found")
              if (mark >= c.gates.length) {
                done = true
                last.current = path
                const was = best(c.id)
                finish({ time: t, was: was?.time ?? 0 })
                count("/race/" + c.id)
                if (!was || t < was.time)
                  try {
                    localStorage.setItem(
                      "madison-run-" + c.id,
                      JSON.stringify({
                        name: "You",
                        time: t,
                        path: pack(path),
                      }),
                    )
                  } catch {}
                flight.sfx("all")
              }
              aim()
            }
          }
          ghosts.forEach((g) => {
            const q = max(0, t) * 5,
              i = min(g.path.length - 2, floor(q)),
              k = min(1, q - i),
              [a, b2, c2] = g.path[i],
              [d, e, f2] = g.path[i + 1],
              u = a + (d - a) * k,
              w = b2 + (e - b2) * k
            g.prop.at(
              u,
              s.wet ? 0 : (map.low(u, w) ?? engine.height(u, w)),
              w,
              c2 + (f2 - c2) * k,
            )
            // One right on top of you would only be in the way.
            g.prop.show(hypot(u - x, w - z) > 2.5)
          })
          const drag = kit.drag()
          peek = drag.x
            ? max(-2.4, min(2.4, peek - drag.x * 0.006))
            : peek * exp(-dt * (abs(v) > 2 ? 1.6 : 0.2))
          const a = yaw - swing * 0.22 + peek,
            back = s.back * (1 + abs(v) / 90)
          let far = back
          if (!s.wet)
            for (let d = 2; d < back; d += 0.5)
              if (map.over(x - sin(a) * d, z - cos(a) * d, y + s.up) === null) {
                far = max(s.long + 1.5, d - 1)
                break
              }
          kit.view({
            eye: [x - sin(a) * far, y + s.up, z - cos(a) * far],
            look: [x + sin(a) * 9, y + s.up * 0.42, z + cos(a) * 9],
            fov: 46 + (abs(v) / s.top) * 9,
            room: false,
            roll: -lean * 0.16,
          })
          town.last = { x, z, yaw }
          show(Math.round(abs(v) * 2.237))
        },
        stop() {
          tidy()
          trail.forEach((p) => p?.drop())
        },
      }
    },
    leave,
  )
  // Read by the frame loop, so a restart is a fresh start.
  useEffect(() => {
    document.documentElement.dataset.round = String(round)
    return () => void delete document.documentElement.dataset.round
  }, [round, course, ride])
  async function send() {
    if (!course || !end) return
    post("sending")
    try {
      localStorage.setItem("madison-name", name)
    } catch {}
    try {
      const r = await fetch("/api/races", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            course: course.id,
            time: end.time,
            path: pack(last.current),
            name,
          }),
        }),
        got = await r.json()
      if (!r.ok) return post(got.error ?? "That didn’t send")
      open(got.book)
      post("sent")
    } catch {
      post("That didn’t send")
    }
  }
  const board = course ? (book[course.id]?.best ?? []) : []
  return (
    <Stage
      title={
        state !== "ready"
          ? "Turning the key"
          : (course?.name ??
            (ride === "boat" && current.theme.ice < 0.4
              ? "Speedboat"
              : garage[ride].name))
      }
      line={
        course
          ? `Gate ${min(at + 1, course.gates.length)} of ${course.gates.length}`
          : garage[ride].line
      }
      leave={leave}
      pad
      tools={
        <>
          {!garage[ride].wet && !course && (
            <button onClick={walk}>Hop off</button>
          )}
          <button onClick={() => list(!menu)} aria-expanded={menu}>
            Garage
          </button>
        </>
      }
    >
      <div className="dash" aria-hidden>
        {course && <b>{clock(max(0, end?.time ?? time))}</b>}
        <span>{speed} mph</span>
      </div>
      {call && !end && (
        <p className="callout" key={call}>
          {call}
        </p>
      )}
      {menu && (
        <div className="roamList">
          <h2>Take out</h2>
          <ul>
            {(Object.keys(garage) as Ride[]).map((id) => (
              <li key={id}>
                <button
                  aria-pressed={ride === id && !course}
                  onClick={() => {
                    race(null)
                    pick(id)
                    again((n) => n + 1)
                    list(false)
                  }}
                >
                  {garage[id].name}
                </button>
              </li>
            ))}
          </ul>
          <h2>Race</h2>
          <ul>
            {courses.map((c) => (
              <li key={c.id}>
                <button
                  aria-pressed={course?.id === c.id}
                  onClick={() => {
                    race(c)
                    pick(c.ride)
                    again((n) => n + 1)
                    list(false)
                  }}
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {state === "ready" && !course && !menu && (
        <p className="roamHint fades">
          <span className="forKeys">
            WASD to drive. Drag to look back. The Garage has races.
          </span>
          <span className="forThumbs">
            Left thumb drives. The Garage has races.
          </span>
        </p>
      )}
      {end && course && (
        <div className="result" role="status">
          <b>{clock(end.time)}</b>
          <p>
            {!end.was
              ? "That’s the time to beat."
              : end.time < end.was
                ? `Your best, by ${(end.was - end.time).toFixed(1)} seconds.`
                : `${(end.time - end.was).toFixed(1)} seconds off your best.`}
          </p>
          {board.length > 0 && (
            <ol>
              {board.slice(0, 5).map((r, i) => (
                <li key={i}>
                  {r.name} <span>{clock(r.time)}</span>
                </li>
              ))}
            </ol>
          )}
          {sent === "sent" ? (
            <p>You’re one of the ghosts now.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void send()
              }}
            >
              <input
                value={name}
                maxLength={18}
                placeholder="Name on the board"
                aria-label="Name on the board"
                onChange={(e) => sign(e.target.value)}
              />
              <button disabled={sent === "sending"}>Post it</button>
            </form>
          )}
          {sent && sent !== "sent" && sent !== "sending" && (
            <p className="oops">{sent}</p>
          )}
          <div className="resultKeys">
            <button className="main" onClick={() => again((n) => n + 1)}>
              Race again
            </button>
            <button onClick={() => race(null)}>Just drive</button>
          </div>
        </div>
      )}
    </Stage>
  )
}
