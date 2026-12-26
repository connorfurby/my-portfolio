import type { Bit, Figure } from "./engine"
import { outfit, person, stance } from "./figures"
import {
  bag,
  clamp,
  dust,
  ease,
  frame,
  posed,
  type Field,
  type Frame,
} from "./play"
import { probe } from "./romp"

// What the real sports in contests.ts share: somebody whose legs go when they're
// told to, everybody else in the lanes, a scoreboard of attempts, and a way for the
// bots to be told when to press.
const { sin, cos, min, max, abs, PI, round, random } = Math
export type Kit = ReturnType<typeof bag>
export type Dust = ReturnType<typeof dust>
export const inks = [
  0xc5203a, 0xffd04a, 0x2f74c0, 0x3f8a5a, 0xff8a3a, 0x9a5ad8, 0x2fb0a8,
  0xff8ab8,
]
// Somebody in kit: a shirt, shorts, and skin where the sleeves would be.
export const athlete = (seed: number, shirt: number, shorts = 0xfff6ec) => {
  const o = outfit(seed)
  return person({
    ...o,
    hat: undefined,
    bobble: undefined,
    trim: shirt,
    coat: shirt,
    pants: shorts,
    pack: undefined,
    scarf: undefined,
    long: false,
  })
}
export const rows = (kit: Kit, n: number, from = 1, shorts?: number) =>
  Array.from({ length: n }, (_, i) =>
    kit.figure(
      athlete(from * 7 + i * 13, inks[(from + i) % inks.length], shorts),
    ),
  )
// Who a bot listens to. 1 is press the small button now, 2 the big one, 0 neither.
export const cue = (v: number) => {
  probe.n = v
}
export type Setup = ReturnType<typeof setup>
export function setup(w: Field, fov = 50, most = 220, room = 200) {
  const kit = bag(w.engine),
    f = frame(fov),
    bits = kit.keep(dust(w.engine, most, room)),
    p = posed(0.86)
  probe.n = 0
  probe.to = null
  probe.bad = []
  probe.me = null
  return {
    kit,
    f,
    bits,
    p,
    // Somebody, in one go: where, which way, how fast their legs are going.
    pose(
      who: Figure | { pose: Figure["pose"] },
      x: number,
      y: number,
      z: number,
      yaw: number,
      beat: number,
      pace: number,
      time: number,
      more: {
        air?: number
        duck?: number
        arm?: number
        hold?: number
        wave?: number
        pitch?: number
        roll?: number
        seat?: number
        size?: number
        swing?: number[]
        side?: number[]
        floor?: number
        flex?: number
      } = {},
    ) {
      p.x = x
      p.y = y + (more.air ? 0 : abs(cos(beat)) * min(0.1, pace * 0.06))
      p.z = z
      p.yaw = yaw
      p.pitch = more.pitch ?? min(0.24, pace * 0.09)
      p.roll = more.roll ?? 0
      p.size = more.size ?? 0.86
      p.floor = more.floor ?? y
      Object.assign(p, stance({ beat, pace, ...more }, time))
      if (more.swing) p.swing = more.swing as typeof p.swing
      if (more.side) p.side = more.side as typeof p.side
      p.flex = more.flex ?? p.flex ?? -1
      who.pose(p)
    },
  }
}
// Legs. Left, right, left, each one as the bar gets into the green. The faster they
// go the sooner the next one is due.
export function legs(top = 12.6) {
  let v = 0,
    since = 9,
    last: "" | "l" | "r" = "",
    beat = 0,
    clean = 0,
    best = 0
  const due = () => 0.4 - min(1, v / top) * 0.19
  return {
    get v() {
      return v
    },
    set v(n: number) {
      v = n
    },
    get beat() {
      return beat
    },
    get clean() {
      return clean
    },
    get best() {
      return best
    },
    // How good that step was, 0 to 1, or -1 if nobody took one.
    step(dt: number, left: boolean, right: boolean, drag = 0.36) {
      since += dt
      v = max(0, v - v * drag * dt)
      beat += v * dt * 1.15
      if (since > due() * 2.4) clean = 0
      if (!left && !right) return -1
      const which = left ? "l" : "r",
        r = since / due()
      if (which === last) {
        clean = 0
        v *= 0.965
        return 0
      }
      const q =
        last === "" ? 1 : r > 0.76 && r < 1.3 ? 1 : r < 0.76 ? 0.25 : 0.6
      if (q === 1) best = max(best, ++clean)
      else clean = 0
      v += (top * (1 + min(0.05, clean * 0.002)) - v) * 0.31 * q
      last = which
      since = 0
      return q
    },
    // Draws the bar, which is where the next step is due.
    show(f: Frame) {
      f.bar = clamp(since / due() / 1.6)
      f.lo = 0.76 / 1.6
      f.hi = 1.3 / 1.6
    },
    stop() {
      v = 0
      since = 9
      last = ""
      clean = 0
    },
  }
}
// Everybody else, who fades and surges and never quite runs away with it.
export const pacer = (v: number, mood = random() * 6) => {
  let now = 0
  return {
    d: 0,
    beat: mood,
    in: 0,
    get v() {
      return now
    },
    step(dt: number, t: number, lead: number, long: number) {
      const want =
        v * (1 + sin(t * 0.8 + mood) * 0.035 - clamp(lead / 60, -0.06, 0.06))
      now = ease(now, want, 1.5, dt)
      this.d = min(long + 8, this.d + now * dt)
      this.beat += now * dt * 1.15
    },
    reset() {
      now = 0
      this.d = this.in = 0
    },
  }
}
export const secs = (t: number) => t.toFixed(2)
export const metres = (d: number) => (round(d * 100) / 100).toFixed(2) + " m"
export const place = (n: number) =>
  ["First", "Second", "Third"][n] ?? n + 1 + "th"

// ------------------------------------------------------------------ the oval
// Rolled out on the rec fields in front of Dejope, because the real one at McClimon
// is just off the edge of the map. Runs the way they all do, left turns only.
export const OVAL = { x: -2692, z: -257, half: 39, r: 28, lane: 1.12, n: 6 }
export const around = (n: number, o = OVAL) =>
  o.half * 4 + 2 * PI * (o.r + (n + 0.5) * o.lane)
// From the start of the front straight, heading east.
export const oval = (d: number, n: number, o = OVAL) => {
  const R = o.r + (n + 0.5) * o.lane,
    bend = PI * R,
    long = o.half * 4 + 2 * bend
  let s = ((d % long) + long) % long
  if (s < o.half * 2) return { x: o.x - o.half + s, z: o.z + R, yaw: PI / 2 }
  s -= o.half * 2
  if (s < bend) {
    const a = s / R
    return {
      x: o.x + o.half + sin(a) * R,
      z: o.z + cos(a) * R,
      yaw: PI / 2 + a,
    }
  }
  s -= bend
  if (s < o.half * 2) return { x: o.x + o.half - s, z: o.z - R, yaw: -PI / 2 }
  s -= o.half * 2
  const a = s / R
  return { x: o.x - o.half - sin(a) * R, z: o.z - cos(a) * R, yaw: -PI / 2 + a }
}
// The track itself, from the middle of the oval, with a chute for the sprints.
export const surface = (red = 0xb8543c, line = 0xfff0e4, o = OVAL): Bit[] => {
  const wide = o.n * o.lane,
    mid = o.r + wide / 2,
    out: Bit[] = [
      [-19, 0, mid, o.half * 2 + 38, 0.05, wide, red],
      [0, 0, -mid, o.half * 2, 0.05, wide, red],
    ]
  for (let i = 0; i <= o.n; i++) {
    const r = o.r + i * o.lane
    out.push([-19, 0.05, r, o.half * 2 + 38, 0.015, 0.06, line, 0.3])
    out.push([0, 0.05, -r, o.half * 2, 0.015, 0.06, line, 0.3])
  }
  const steps = 22
  for (const q of [-1, 1])
    for (let i = 0; i < steps; i++) {
      const a = ((i + 0.5) / steps) * PI,
        x = q * (o.half + sin(a) * mid),
        z = cos(a) * mid,
        turn = q * a
      out.push([
        x,
        0.001 * (i % 2),
        z,
        ((PI * (mid + wide / 2)) / steps) * 1.03,
        0.05,
        wide,
        red,
        0,
        turn,
      ])
      for (let j = 0; j <= o.n; j++) {
        const r = o.r + j * o.lane
        out.push([
          q * (o.half + sin(a) * r),
          0.052,
          cos(a) * r,
          ((PI * r) / steps) * 1.01,
          0.013,
          0.06,
          line,
          0.3,
          turn,
        ])
      }
    }
  return out
}
// A white line across the lanes.
export const stripe = (
  x: number,
  z: number,
  wide: number,
  long = 0.12,
): Bit => [x, 0.066, z, long, 0.012, wide, 0xffffff, 0.5]
