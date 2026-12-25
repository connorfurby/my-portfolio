import { edge, twisted } from "./ladder"
import type { Bit, Limb } from "./engine"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  mix,
  posed,
  wrap,
  type Field,
  type P2,
  type Sport,
} from "./play"
import type { SoundName } from "./sound"

// Birding in Muir Woods, the strip of old forest below the Social Science
// building. Stand still, listen for which way it came from, and bring the
// glasses up slowly. Birds don't care for sudden moves.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, floor } = Math
export const STAND: P2 = [-1797, -217]
type Kind = {
  name: string
  worth: number
  // How long it sits, and how close to it you have to hold the glasses.
  sits: number
  size: number
  call: SoundName
  // Back, belly, head, beak, and anything on top.
  ink: [number, number, number, number, number?]
}
export const kinds: Kind[] = [
  {
    name: "Robin",
    worth: 10,
    sits: 9,
    size: 1,
    call: "petals",
    ink: [0x6a5a58, 0xe0703a, 0x3a3038, 0xffc53a],
  },
  {
    name: "Chickadee",
    worth: 12,
    sits: 6.5,
    size: 0.78,
    call: "petals",
    ink: [0x8a8a9a, 0xf0e4d0, 0x1a1433, 0x1a1433],
  },
  {
    name: "Blue jay",
    worth: 15,
    sits: 7,
    size: 1.1,
    call: "goose",
    ink: [0x3f74d0, 0xe8ecf8, 0x3f74d0, 0x1a1433, 0x3f74d0],
  },
  {
    name: "Cardinal",
    worth: 18,
    sits: 7,
    size: 1.05,
    call: "petals",
    ink: [0xc5203a, 0xe0384a, 0xd02a40, 0xff9a3a, 0xc5203a],
  },
  {
    name: "Goldfinch",
    worth: 20,
    sits: 5,
    size: 0.75,
    call: "stars",
    ink: [0x2a2440, 0xffd83a, 0xffd83a, 0xff9a5a],
  },
  {
    name: "Pileated woodpecker",
    worth: 35,
    sits: 6,
    size: 1.5,
    call: "tock",
    ink: [0x1a1433, 0x2a2440, 0xf0e4d0, 0x6a6480, 0xe02a3a],
  },
  {
    name: "Barred owl",
    worth: 50,
    sits: 8,
    size: 1.7,
    call: "ripples",
    ink: [0x7a6250, 0xd8c8b0, 0x8a7260, 0xffc53a],
  },
]
const feathered = ({ ink: [back, belly, head, beak, crest] }: Kind): Limb[] => [
  {
    at: [0, 0.2, 0],
    bits: [
      [0, 0.1, 0, 0.3, 0.32, 0.46, back],
      [0, 0.08, 0.1, 0.26, 0.28, 0.32, belly, 0.1],
      [0, 0.2, -0.36, 0.16, 0.08, 0.36, back],
    ],
  },
  {
    at: [0, 0.42, 0.14],
    bits: [
      [0, 0.38, 0.16, 0.26, 0.24, 0.26, head],
      [0, 0.44, 0.33, 0.09, 0.08, 0.14, beak, 0.3],
      [-0.135, 0.48, 0.2, 0.02, 0.06, 0.06, 0xfff6ec, 0.6],
      [0.135, 0.48, 0.2, 0.02, 0.06, 0.06, 0xfff6ec, 0.6],
      ...(crest === undefined
        ? []
        : ([[0, 0.6, 0.1, 0.09, 0.16, 0.2, crest, 0.2]] as Bit[])),
    ],
  },
  { at: [-0.15, 0.36, 0], bits: [[-0.17, 0.12, -0.04, 0.06, 0.26, 0.4, back]] },
  { at: [0.15, 0.36, 0], bits: [[0.17, 0.12, -0.04, 0.06, 0.26, 0.4, back]] },
  { at: [-0.07, 0.1, 0], bits: [[-0.07, 0, 0.04, 0.03, 0.12, 0.05, beak]] },
  { at: [0.07, 0.1, 0], bits: [[0.07, 0, 0.04, 0.03, 0.12, 0.05, beak]] },
]
// A dead trunk with an arm out to one side.
const snag = (tall: number, side: number): Bit[] => [
  [0, -0.6, 0, 0.34, tall * 0.6 + 0.6, 0.34, 0x5a4048],
  [0, tall * 0.6, 0, 0.24, tall * 0.4 + 0.3, 0.24, 0x6a4c50],
  [side * 0.55, tall - 0.12, 0, 1.3, 0.12, 0.14, 0x6a4c50],
  [-side * 0.3, tall * 0.62, 0, 0.6, 0.1, 0.1, 0x5a4048],
]
export function birding(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(46),
    [X, Z] = STAND,
    Y = (g.low(X, Z) ?? e.height(X, Z)) + 2.1,
    // Into the woods, and away from the building.
    HOME = PI * 0.56,
    H = (x: number, z: number) => max(0, e.height(x, z)) + 0.1
  const perches = Array.from({ length: 11 }, (_, i) => {
    const a = HOME + ((i - 5) / 5) * 1.25,
      r = 9 + ((i * 7) % 11) * 1.15,
      tall = [2.4, 1.3, 3.6, 1.8, 3, 0.9, 4, 2.1, 3.3, 1.5, 2.7][i],
      side = i % 2 ? 1 : -1,
      x = X + sin(a) * r,
      z = Z + cos(a) * r,
      y = H(x, z)
    kit.make(snag(tall, side)).at(x, y, z, a)
    return {
      x: x + cos(a) * side * 0.8,
      y: y + tall,
      z: z - sin(a) * side * 0.8,
      busy: false,
    }
  })
  // Whatever is right in front of them steps aside.
  e.fell((x, _y, z) => {
    if (hypot(x - X, z - Z) < 6) return true
    return perches.some((p) => {
      const dx = p.x - X,
        dz = p.z - Z,
        l2 = dx * dx + dz * dz,
        q = clamp(((x - X) * dx + (z - Z) * dz) / l2)
      return q < 0.99 && hypot(x - X - dx * q, z - Z - dz * q) < 3.4
    })
  })
  e.empty([X - 5, X + 5, Z - 5, Z + 5])
  const bits = kit.keep(dust(e, 70, 50)),
    p = posed(1),
    flock = kinds.map((kind) => ({
      kind,
      body: kit.figure(feathered(kind)),
      // Nought when it isn't about: on the wing, or sitting.
      state: "off" as "off" | "in" | "sit" | "out",
      t: 0,
      from: -1,
      to: 0,
      x: 0,
      y: -90,
      z: 0,
      ax: 0,
      ay: 0,
      az: 0,
      yaw: 0,
      stay: 0,
      focus: 0,
      call: 0,
      got: 0,
    }))
  let left = 80 - edge(20),
    yaw = HOME,
    pitch = 0,
    glass = 0,
    score = 0,
    seen = 0,
    streak = 0,
    fled = 0,
    next = 0.8,
    t = 0,
    over = 0,
    calls = "",
    called = 0,
    whip = 0,
    lit = 0,
    bar = -1
  const spare = () => {
    const open = perches.map((_, i) => i).filter((i) => !perches[i].busy)
    return open[floor(Math.random() * open.length)] ?? 0
  }
  type Bird = (typeof flock)[0]
  function arrive(b: Bird) {
    const i = spare(),
      q = perches[i],
      a = Math.random() * PI * 2
    q.busy = true
    b.state = "in"
    b.t = 0
    b.to = i
    b.ax = q.x + sin(a) * 16
    b.ay = q.y + 8
    b.az = q.z + cos(a) * 16
    b.focus = 0
    b.stay =
      b.kind.sits *
      mix(1.25, 0.6, clamp((seen + edge(26)) / 20)) *
      any(0.85, 1.2) *
      (twisted("quick") ? 0.78 : 1)
    b.call = any(0.2, 0.9)
  }
  function leave(b: Bird) {
    perches[b.to].busy = false
    b.state = "out"
    b.t = 0
    const a = Math.random() * PI * 2
    b.ax = b.x + sin(a) * 20
    b.ay = b.y + 10
    b.az = b.z + cos(a) * 20
  }
  // The good ones take longer to turn up.
  function pick() {
    const off = flock.filter((b) => b.state === "off")
    if (!off.length) return
    const rare = 1 + t / 25
    let r = Math.random() * off.reduce((s, b) => s + chance(b, rare), 0)
    for (const b of off) if ((r -= chance(b, rare)) <= 0) return arrive(b)
  }
  const chance = (b: Bird, rare: number) =>
    (b.kind.worth > 30 ? 0.35 * rare : b.kind.worth > 14 ? 0.9 : 1.2) /
    (1 + b.got * 0.7)
  w.shout("Listen first")
  return {
    frame(dt, time) {
      t += dt
      if (over) over += dt
      else {
        left -= dt
        if (left <= 0) {
          over = 0.01
          left = 0
          w.sound("bells")
          const species = flock.filter((b) => b.got).length
          w.done({
            score,
            text:
              species === kinds.length
                ? "Every bird in the woods. That’s a page of the notebook, full."
                : score > 180
                  ? "The Audubon table on Library Mall would like you to sign up."
                  : score > 60
                    ? "A good morning in the woods."
                    : "They saw you first.",
            rows: [
              ["Birds", String(seen)],
              ["Kinds", `${species} of ${kinds.length}`],
              ["Flushed", String(fled)],
            ],
          })
        }
      }
      next -= dt
      if (next < 0 && !over) {
        const about = flock.filter((b) => b.state !== "off").length
        if (about < 3) pick()
        next = about ? any(1.6, 3.4) : 0.4
      }
      // Up with the glasses, and everything slows down.
      const up = k.main && !over
      glass = ease(glass, up ? 1 : 0, up ? 7 : 10, dt)
      const slow = mix(1, 0.34, glass),
        ty = -k.x * 1.9 * slow * dt - k.dx * 2.3 * slow,
        tp = k.y * 1.1 * slow * dt - k.dy * 1.6 * slow
      yaw = HOME + clamp(wrap(yaw + ty - HOME), -1.75, 1.75)
      pitch = clamp(pitch + tp, -0.75, 0.8)
      whip = ease(whip, dt ? hypot(ty, tp) / dt : 0, 8, dt)
      // ------------------------------------------------------------ the birds
      const lx = sin(yaw) * cos(pitch),
        ly = sin(pitch),
        lz = cos(yaw) * cos(pitch)
      let best: Bird | null = null,
        close = 1e9
      for (const b of flock) {
        const { kind } = b
        if (b.state === "off") {
          b.body.show(false)
          continue
        }
        b.t += dt
        const q = perches[b.to]
        let fly = 0
        if (b.state === "in") {
          const s = clamp(b.t / 1.5),
            m = 1 - (1 - s) ** 2
          b.yaw = atan2(q.x - b.ax, q.z - b.az)
          b.x = mix(b.ax, q.x, m)
          b.y = mix(b.ay, q.y, m) - sin(s * PI) * 1.4
          b.z = mix(b.az, q.z, m)
          fly = 1
          if (s >= 1) {
            b.state = "sit"
            b.t = 0
            b.yaw = atan2(X - q.x, Z - q.z) + any(-1.3, 1.3)
          }
        } else if (b.state === "out") {
          const s = clamp(b.t / 1.3)
          b.yaw = atan2(b.ax - q.x, b.az - q.z)
          b.x = mix(q.x, b.ax, s * s)
          b.y = mix(q.y, b.ay, s)
          b.z = mix(q.z, b.az, s * s)
          fly = 1
          if (s >= 1) b.state = "off"
        } else {
          b.x = q.x
          b.y = q.y
          b.z = q.z
          b.call -= dt
          if (b.call < 0 && !over) {
            b.call = any(2.2, 4)
            w.sound(kind.call)
            calls = kind.name
            called = 2.6
            // Which way to look, in a word.
            const off = wrap(atan2(b.x - X, b.z - Z) - yaw)
            calls +=
              abs(off) < 0.28
                ? ", dead ahead"
                : off > 0
                  ? ", to the left"
                  : ", to the right"
            for (let i = 0; i < 4; i++)
              bits.add(
                b.x,
                b.y + 0.9,
                b.z,
                any(-0.4, 0.4),
                any(0.7, 1.3),
                any(-0.4, 0.4),
                0xffd04a,
                0.12,
                1,
                0,
              )
          }
          if (b.t > b.stay && !over && b.focus < 0.6) leave(b)
          const dx = b.x - X,
            dy = b.y + 0.35 - Y,
            dz = b.z - Z,
            l = hypot(dx, dy, dz),
            off = Math.acos(clamp((dx * lx + dy * ly + dz * lz) / l, -1, 1))
          if (off < close) {
            close = off
            best = b
          }
        }
        // Hops about, looks around, flaps when it has to.
        const hop = b.state === "sit" ? max(0, sin(time * 2.3 + kind.worth)) : 0
        p.x = b.x
        p.y = b.y + (hop > 0.96 ? 0.07 : 0)
        p.z = b.z
        p.yaw =
          b.yaw +
          (b.state === "sit"
            ? floor(sin(time * 0.7 + kind.worth) * 2.4) * 0.35
            : 0)
        p.pitch = fly
          ? 0.25
          : kind.call === "tock"
            ? max(0, sin(time * 22)) * 0.3
            : 0
        p.size = 1.15 * kind.size
        const beat = fly ? sin(time * 26) * 1.2 : 0
        p.side[2] = fly ? -1.3 + beat : 0
        p.side[3] = fly ? 1.3 - beat : 0
        p.floor = -90
        b.body.show(true)
        b.body.pose(p)
      }
      // -------------------------------------------------------- the glasses
      bar = -1
      lit = max(0, lit - dt)
      for (const b of flock)
        if (b !== best || !up) b.focus = max(0, b.focus - dt * 0.7)
      if (up && glass > 0.55 && best && !over) {
        const b: Bird = best,
          room = 0.075
        if (close < 0.2 && whip > 0.62 && b.t > 0.5) {
          fled++
          streak = 0
          leave(b)
          w.shout("Too quick. Flushed it", true)
          w.sound("swish")
        } else if (close < room) {
          // Quicker the steadier it is held on it.
          b.focus += dt * mix(1.25, 0.55, close / room)
          bar = clamp(b.focus)
          if (b.focus >= 1) {
            seen++
            streak++
            const fresh = !b.got
            b.got++
            const got =
              floor(b.kind.worth * (fresh ? 1 : 0.6)) +
              (fresh ? 10 : 0) +
              min(10, (streak - 1) * 2)
            score += got
            // Worth less as the morning goes on.
            left = min(80, left + (fresh ? 5 : 3) * max(0.1, 1 - seen / 18))
            lit = 0.4
            w.shout(`${fresh ? "New: " : ""}${b.kind.name} +${got}`)
            w.sound(fresh ? "found" : "coin")
            if (b.kind.worth > 30) cheer(bits, b.x, b.y + 0.6, b.z, 20)
            b.focus = 0
            leave(b)
          }
        } else if (close < 0.3) bar = clamp(b.focus)
      }
      called -= dt
      bits.draw(dt, -1e9, (put) => {
        if (glass < 0.3) return
        // The edge of the glasses, floating a little way off.
        const far = 5,
          r = far * 0.145,
          ink =
            lit > 0 ? 0xffffff : bar >= 0 && close < 0.075 ? 0x7fe0a0 : 0xffd04a
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * PI * 2,
            u = cos(a) * r,
            v = sin(a) * r
          put(
            X + lx * far - cos(yaw) * u - sin(yaw) * sin(pitch) * v,
            Y + ly * far + cos(pitch) * v,
            Z + lz * far + sin(yaw) * u - cos(yaw) * sin(pitch) * v,
            0.035,
            ink,
            1,
          )
        }
      })
      const sway = 0.004 + glass * 0.0035,
        sx = sin(time * 1.1) * sway,
        sy = cos(time * 1.7) * sway
      aim(
        f,
        X,
        Y,
        Z,
        X + (lx + cos(yaw) * sx) * 20,
        Y + (ly + sy) * 20,
        Z + (lz - sin(yaw) * sx) * 20,
      )
      f.fov = mix(46, k.aspect < 1 ? 17 : 21, glass * (1 - 0.1 * exp(-t)))
      f.big = String(score)
      f.small = over
        ? "Time"
        : called > 0
          ? `${floor(left)} s · ${calls}`
          : `${floor(left)} s · ${flock.filter((b) => b.got).length} of ${kinds.length} kinds`
      f.bar = bar
      f.lo = 0.94
      f.hi = 1
      f.main = over ? "" : "Glasses"
      return f
    },
    drop() {
      e.fell()
      e.empty(null)
      kit.drop()
    },
  }
}
