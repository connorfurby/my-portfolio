"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import { flight, type Track } from "./flight"
import { ChevronRight, MapPin, X } from "./icons"
import { stateLine } from "./mall"
import { base as lobby, room as inHall } from "./morgridge"
import { views } from "./places"
import { at237, boards } from "./spots"
import { sectionOf, stops } from "./stops"
import { looks, town } from "./town"
import { openPanel } from "./travel"
import { walled } from "./yard"
import { loadGround, type Ground } from "./walk"

// Off the rides and on foot. The camera follows a pixel person who can go
// anywhere there is a floor, indoors included.
const den = boards.find((b) => b.id === "about")!
type Place = {
  name: string
  at: [number, number]
  see: [number, number]
  y?: number
}
const places: Place[] = [
  { name: "The Capitol", at: [-150, -14], see: [0, 0] },
  { name: "State Street", at: [-452, stateLine(-452)], see: [-378, -24] },
  { name: "Sigma Phi Epsilon", at: at237(5, 21), see: at237(0, 0) },
  { name: "Library Mall", at: [-1206, -42], see: [-1262, -66] },
  { name: "The Terrace", at: [-1248, -238], see: [-1275, -330] },
  { name: "Bascom Hill", at: [-1400, -70], see: [-1600, -70] },
  { name: "Morgridge Hall", at: inHall(20, 43), see: inHall(0, 43.5) },
  { name: "Union South", at: [-1916, 330], see: [-1962, 278] },
  { name: "Camp Randall", at: [-2322, 480], see: [-2322, 620] },
  { name: "The Observatory", at: [-1955, -132], see: [-1997, -164] },
  { name: "Kronshage", at: [-2530, -372], see: [-2544, -366] },
  {
    name: "My old room, 201",
    at: den.stand,
    see: [den.at[0], den.at[2]],
    y: den.at[1] - 1,
  },
  { name: "The Bakke", at: [-2950, -240], see: [-2985, -255] },
]
const known = [
  ...views.work.concat(views.skills).map((v) => ({ name: v.name, at: v.at })),
  { name: "The Capitol", at: [0, 0] },
  // Streets, for the stretches between anything with a name.
  ...[-180, -270, -480, -620, -800, -1010].map((x) => ({
    name: "State Street",
    at: [x, -14],
  })),
  ...[-1120, -1290, -1470, -1640, -1760].map((x) => ({
    name: "University Avenue",
    at: [x, 150],
  })),
  ...[-960, -1010, -620].map((x) => ({
    name: "Langdon Street",
    at: [x, -135],
  })),
  { name: "East Campus Mall", at: [-1208, 40] },
  { name: "Randall Avenue", at: [-1990, 380] },
  { name: "Morgridge Hall", at: inHall(20, 40) },
  { name: "Observatory Drive", at: [-1800, -160] },
  { name: "Observatory Drive", at: [-2150, -200] },
  { name: "Observatory Drive", at: [-2270, -230] },
  { name: "Swenson House", at: [-2541, -358] },
  { name: "Willow Drive", at: [-2800, -400] },
].filter(
  (v) =>
    !stops.some((s) => s.name === v.name) &&
    !/^(Room 201|Up the stairs)$/.test(v.name),
)
const { sin, cos, hypot, min, max, atan2, PI, abs, exp } = Math
const within = (x: number, z: number, pts: [number, number][]) => {
  let is = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = pts[i],
      [c, d] = pts[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) is = !is
  }
  return is
}
const hall = lobby.map(([u, v]) => inHall(u, v))
// Whether this is indoors, where the camera has to stay close.
const roofed = (x: number, z: number) =>
  (x > -3033 && x < -2850 && z > -345 && z < -247) ||
  (x > -2566 && x < -2516 && z > -366 && z < -350.5) ||
  within(x, z, hall)
const EYES = 2.1
const slot = "madison-look"
export default function Roam({
  on,
  leave,
}: {
  on: boolean
  leave: () => void
}) {
  const [state, set] = useState<"" | "loading" | "ready" | "failed">(""),
    [where, name] = useState(""),
    [board, face] = useState(""),
    [list, open] = useState(false),
    [look, wear] = useState(0),
    [hint, tell] = useState(true)
  const pad = useRef<HTMLDivElement>(null),
    knob = useRef<HTMLElement>(null),
    view = useRef<HTMLDivElement>(null),
    jump = useRef<(place: Place) => void>(() => {}),
    act = useRef<() => void>(() => {}),
    hop = useRef<() => void>(() => {}),
    near = useRef("")
  const out = useRef(leave)
  out.current = leave
  const pick = useCallback((i: number) => {
    wear(i)
    if (town.me) town.me.look = i
    try {
      localStorage.setItem(slot, String(i))
    } catch {}
  }, [])
  useEffect(() => {
    if (!on) return
    const html = document.documentElement,
      back = { ...flight.spot }
    let ground: Ground | null = null,
      alive = true
    set("loading")
    tell(true)
    open(false)
    html.dataset.roam = "true"
    let saved = 0
    try {
      saved = Number(localStorage.getItem(slot)) || 0
    } catch {}
    if (!looks[saved]) saved = 0
    wear(saved)
    const me = {
        id: "1000",
        x: 0,
        y: 0,
        z: 0,
        dx: -1,
        dz: 0,
        pace: 0,
        look: saved,
        waves: 0,
        hop: -9,
      },
      held = new Set<string>(),
      stick = { x: 0, y: 0 }
    let yaw = -PI / 2,
      pitch = 0.16,
      rise = 0,
      grounded = true,
      boom = 6,
      high = 0,
      said = "",
      facing = ""
    // Puts somebody down on the nearest floor.
    function land(x: number, z: number, y?: number) {
      for (let r = 0; r < 60; r++)
        for (let i = 0; i < max(1, r * 8); i++) {
          const a = (i / max(1, r * 8)) * PI * 2,
            u = x + cos(a) * r * 0.5,
            v = z + sin(a) * r * 0.5,
            h = y === undefined ? ground!.low(u, v) : ground!.floor(u, v, y)
          if (h === null || (y !== undefined && h < y - 3)) continue
          me.x = u
          me.z = v
          me.y = high = h
          rise = 0
          return true
        }
      return false
    }
    const turn = (x: number, z: number) => {
      yaw = atan2(x - me.x, z - me.z)
      me.dx = sin(yaw)
      me.dz = cos(yaw)
      pitch = 0.12
    }
    jump.current = ({ at, see, y }) => {
      if (!ground || !land(at[0], at[1], y)) return
      turn(see[0], see[1])
      boom = 3
      open(false)
      flight.sfx("swish")
    }
    act.current = () => {
      if (near.current) openPanel(sectionOf(near.current))
    }
    hop.current = () => {
      if (grounded) {
        rise = 6.4
        grounded = false
      }
    }
    const busy = () => !!document.querySelector("dialog[open]")
    const track: Track = (engine, leg, dt) => {
      if (leg !== "roam" || !engine || !ground) return
      const still = busy()
      let sx = stick.x,
        sy = stick.y
      if (held.has("a") || held.has("arrowleft")) sx -= 1
      if (held.has("d") || held.has("arrowright")) sx += 1
      if (held.has("w") || held.has("arrowup")) sy += 1
      if (held.has("s") || held.has("arrowdown")) sy -= 1
      const push = still ? 0 : min(1, hypot(sx, sy))
      // Turning the feet slowly turns the head after them.
      if (push > 0.1) {
        const go = atan2(sx, sy)
        yaw -= sin(go) * (cos(go) < -0.6 ? 0 : 1) * dt * 1.15 * push
        const a = yaw - go,
          fast =
            (held.has("shift") || hypot(stick.x, stick.y) > 0.92 ? 13 : 6.4) *
            push,
          k = 1 - exp(-dt * 12)
        me.dx += (sin(a) - me.dx) * k
        me.dz += (cos(a) - me.dz) * k
        me.pace += (fast - me.pace) * k
      } else me.pace *= exp(-dt * 14)
      // Small moves, so nobody gets through a wall between two frames.
      const n = max(1, Math.ceil((me.pace * dt) / 0.2)),
        stand = (x: number, z: number) => {
          if (walled(x, z)) return null
          let top = -1e9
          for (const [u, v] of [
            [0.28, 0],
            [-0.28, 0],
            [0, 0.28],
            [0, -0.28],
          ]) {
            const h = ground!.floor(x + u, z + v, me.y)
            if (h === null) return null
            top = max(top, h)
          }
          return top
        }
      for (let i = 0; i < n && me.pace > 0.05; i++) {
        const u = (me.dx * me.pace * dt) / n,
          v = (me.dz * me.pace * dt) / n
        if (stand(me.x + u, me.z + v) !== null) {
          me.x += u
          me.z += v
        } else if (stand(me.x + u, me.z) !== null) me.x += u
        else if (stand(me.x, me.z + v) !== null) me.z += v
      }
      const floor = ground.floor(me.x, me.z, me.y) ?? me.y
      rise -= 19 * dt
      me.y += rise * dt
      if (me.y <= floor || (grounded && me.y - floor < 0.7)) {
        me.y = floor
        rise = 0
        grounded = true
      } else grounded = me.y <= floor
      if (me.y > floor + 0.7) grounded = false
      high += (me.y - high) * (1 - exp(-dt * 11))
      // The camera backs off as far as the room allows.
      const inside = roofed(me.x, me.z),
        fx = sin(yaw) * cos(pitch),
        fy = -sin(pitch),
        fz = cos(yaw) * cos(pitch),
        ey = high + EYES,
        most = inside ? 3.7 : 7.2
      let free = most,
        lid = 1e9
      for (let d = 0.4; d <= most; d += 0.25) {
        const y = ey - fy * d
        const top = ground.over(me.x - fx * d, me.z - fz * d, y)
        if (top === null) {
          free = max(0.25, d - 0.45)
          break
        }
        if (d < boom + 0.3) lid = min(lid, top)
      }
      boom = free < boom ? free : boom + (free - boom) * (1 - exp(-dt * 2.6))
      const x = me.x - fx * boom,
        z = me.z - fz * boom,
        under = ground.floor(x, z, me.y),
        y = max(min(ey - fy * boom, lid), (under ?? high) + 0.6)
      flight.free = {
        eye: [x, y, z],
        look: [me.x + fx * 6, ey + fy * 6 + 0.25, me.z + fz * 6],
        fov: 46,
        room: inside,
      }
      town.last = { x: me.x, y: me.y, z: me.z, yaw }
      // Up close it is the camera's own body, so it gets out of the way.
      town.me = boom < 1.6 ? null : me
      let best = "",
        d = 75
      for (const v of known) {
        const e = hypot(v.at[0] - me.x, v.at[1] - me.z)
        if (e < d) {
          d = e
          best = v.name
        }
      }
      if (best && best !== said) name((said = best))
      let at = ""
      for (const b of boards) {
        if (b.leg === "contact") continue
        const u = me.x - b.at[0],
          v = me.z - b.at[2],
          ahead = u * b.face[0] + v * b.face[1]
        if (
          ahead > -1 &&
          hypot(u, v) < max(9, b.wide * 1.15) &&
          abs(me.y + 2 - b.at[1]) < (b.id === "honors" ? 40 : 14)
        )
          at = b.id
      }
      if (at !== facing) face((near.current = facing = at))
    }
    const keys = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || busy()) return held.clear()
      if ((e.target as HTMLElement).closest?.("input,textarea")) return
      const k = e.key.toLowerCase()
      if (k === "escape") return out.current()
      if (k === "e" || (k === "enter" && e.target === document.body))
        return act.current()
      if (k === " ") {
        if ((e.target as HTMLElement).closest?.("button")) return
        e.preventDefault()
        return hop.current()
      }
      if (/^(w|a|s|d|shift|arrow(up|down|left|right))$/.test(k)) {
        held.add(k)
        tell(false)
        e.preventDefault()
      }
    }
    const lift = (e: KeyboardEvent) => held.delete(e.key.toLowerCase())
    const drop = () => held.clear()
    // One finger or the mouse on the picture turns the head. The pad is the feet.
    const eye = view.current!,
      spot = pad.current!,
      grip = { look: -1, x: 0, y: 0, feet: -1 }
    const down = (e: PointerEvent) => {
      if (grip.look >= 0) return
      grip.look = e.pointerId
      grip.x = e.clientX
      grip.y = e.clientY
      eye.setPointerCapture(e.pointerId)
    }
    const drag = (e: PointerEvent) => {
      if (e.pointerId !== grip.look) return
      const slow = e.pointerType === "mouse" ? 0.0042 : 0.0064
      yaw -= (e.clientX - grip.x) * slow
      pitch = min(0.95, max(-0.5, pitch + (e.clientY - grip.y) * slow * 0.7))
      grip.x = e.clientX
      grip.y = e.clientY
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId === grip.look) grip.look = -1
    }
    const feet = (e: PointerEvent) => {
      if (e.type === "pointerdown") {
        grip.feet = e.pointerId
        spot.setPointerCapture(e.pointerId)
        tell(false)
      }
      if (e.pointerId !== grip.feet) return
      const done = e.type === "pointerup" || e.type === "pointercancel",
        r = spot.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5,
        far = max(1, hypot(x, y) / 0.34)
      stick.x = done ? 0 : x / far / 0.34
      stick.y = done ? 0 : -y / far / 0.34
      if (done) grip.feet = -1
      knob.current!.style.translate =
        (stick.x * 34).toFixed(1) + "% " + (-stick.y * 34).toFixed(1) + "%"
    }
    eye.addEventListener("pointerdown", down)
    eye.addEventListener("pointermove", drag)
    eye.addEventListener("pointerup", up)
    eye.addEventListener("pointercancel", up)
    const steps = ["pointerdown", "pointermove", "pointerup", "pointercancel"]
    steps.forEach((s) => spot.addEventListener(s, feet as EventListener))
    addEventListener("keydown", keys)
    addEventListener("keyup", lift)
    addEventListener("blur", drop)
    flight.tracks.add(track)
    void Promise.all([loadGround(), flight.ready()])
      .then(([g]) => {
        if (!alive) return
        ground = g
        const asked = /^walk_(-?\d+)_(-?\d+)_(-?\d+)_(-?\d+)$/.exec(
            new URLSearchParams(location.search).get("spot") ?? "",
          ),
          from = asked && !used,
          put = town.put
        used = true
        town.put = null
        if (put && land(put.x, put.z, put.y))
          turn(me.x + sin(put.yaw), me.z + cos(put.yaw))
        else if (from) {
          const [x, z, y, a] = asked.slice(1).map(Number)
          land(x / 10, z / 10, y / 10 + 0.5)
          turn(me.x + sin(a / 100), me.z + cos(a / 100))
        } else {
          // Steps off wherever the ride happens to be.
          const ride = boards.find((b) => b.leg === back.leg) && back.p > 0.02
          const start = ride ? aboard(back) : null
          if (!start || !land(start[0], start[1])) {
            // Not everybody on the same paving stone.
            const x = -186 - Math.random() * 16
            land(x, stateLine(x) + (Math.random() - 0.5) * 8)
          }
          if (start && hypot(start[0] - me.x, start[1] - me.z) < 40)
            turn(start[2], start[3])
          else turn(-420, stateLine(-420))
        }
        me.y = high = me.y
        flight.free = {
          eye: [me.x, me.y + 3, me.z],
          look: [me.x + sin(yaw), me.y + 3, me.z + cos(yaw)],
          fov: 46,
          room: false,
        }
        flight.wake()
        // The map can beat the city here on a first visit.
        const up = () => {
          if (!alive) return
          if (html.dataset.flight === "on") return set("ready")
          if (html.dataset.flight === "off") return out.current()
          setTimeout(up, 100)
        }
        up()
      })
      .catch(() => alive && set("failed"))
    return () => {
      alive = false
      flight.free = null
      town.me = null
      near.current = ""
      face("")
      name("")
      delete html.dataset.roam
      flight.tracks.delete(track)
      removeEventListener("keydown", keys)
      removeEventListener("keyup", lift)
      removeEventListener("blur", drop)
      eye.removeEventListener("pointerdown", down)
      eye.removeEventListener("pointermove", drag)
      eye.removeEventListener("pointerup", up)
      eye.removeEventListener("pointercancel", up)
      steps.forEach((s) => spot.removeEventListener(s, feet as EventListener))
      set("")
      // The ride is where it was left.
      if (back.leg !== "home")
        scrollTo({ top: flight.whereAt(back.leg, back.p), behavior: "instant" })
      flight.wake()
    }
  }, [on])
  if (!on) return null
  return (
    <div className="roam" role="application" aria-label="Walk around Madison">
      <div className="roamView" ref={view} />
      <p className="roamPlace" aria-live="polite">
        <MapPin size={20} />
        {state === "loading"
          ? "Lacing up. The city is still loading"
          : state === "failed"
            ? "The map didn’t load. Try again in a minute"
            : where || "Madison"}
      </p>
      <div className="roamTop">
        <button
          onClick={() => open(!list)}
          aria-expanded={list}
          aria-controls="roam-places"
        >
          Go to
        </button>
        <button onClick={leave} aria-label="Leave free roam">
          <X size={20} /> <span>Leave</span>
        </button>
      </div>
      {list && (
        <div className="roamList" id="roam-places">
          <h2>Go to</h2>
          <ul>
            {places.map((p) => (
              <li key={p.name}>
                <button onClick={() => jump.current(p)}>
                  {p.name} <ChevronRight size={18} />
                </button>
              </li>
            ))}
          </ul>
          <h2>Walk as</h2>
          <div className="roamLooks">
            {looks.map((l, i) => (
              <button
                key={l.id}
                aria-pressed={i === look}
                onClick={() => pick(i)}
              >
                {l.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {board && !list && (
        <button className="roamOpen" onClick={() => act.current()}>
          <kbd>E</kbd> Open {board === "about" ? "About me" : stopName(board)}
        </button>
      )}
      {hint && state === "ready" && !list && (
        <p className="roamHint">
          <span className="forKeys">
            WASD to walk, Shift to run, Space to jump. Drag to look around.
          </span>
          <span className="forThumbs">
            Left thumb walks. Drag anywhere else to look around.
          </span>
        </p>
      )}
      <div className="roamPad" ref={pad} aria-hidden>
        <i ref={knob} />
      </div>
      <button className="roamJump" onClick={() => hop.current()}>
        Jump
      </button>
    </div>
  )
}
let used = false
const stopName = (id: string) =>
  ({
    internships: "internships",
    jobs: "jobs",
    projects: "projects",
    honors: "honors",
    leadership: "leadership",
    education: "education",
    tools: "live tools",
    skills: "skills",
  })[id] ?? id
// Where the ride is, on the ground, and what it is facing.
function aboard(at: { leg: string }) {
  const here = flight.eye()
  return here && at.leg !== "contact" ? here : null
}
