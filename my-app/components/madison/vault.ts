import { edge, twisted } from "./ladder"
import type { Bit, Prop } from "./engine"
import {
  aim,
  any,
  bag,
  bob,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  mix,
  posed,
  stride,
  type Field,
  type P2,
  type Sport,
} from "./play"

// Free running over the top of town: planks and scaffolding above State Street,
// rafts off the Terrace, and all the way down Bascom Hill. Everything is worked
// out along the line of the course: a is how far down it, s is off to the right.
const { sin, cos, abs, min, max, PI, exp, hypot, floor } = Math
export const RUN = 8.6,
  LEAP = 8.3,
  PULL = 20,
  // As high as hands can reach from the feet.
  GRAB = 2.35
const HIGH = 1.85,
  LOW = 0.85,
  LIP = 0.32,
  R = 0.26
export type Kind =
  "deck" | "beam" | "crate" | "bar" | "wall" | "pad" | "sway" | "loose"
export type Block = {
  kind: Kind
  a0: number
  a1: number
  s: number
  w: number
  top: number
  h: number
  // Moving ones: how far to each side, and where in the swing they start.
  way?: number
  at?: number
  // Loose ones: since when somebody has stood on it.
  gone?: number
}
export type Line = {
  from: [number, number, number]
  to: [number, number, number]
}
export type Plan = {
  name: string
  blocks: Block[]
  lines: Line[]
  // Where they come back to, and what is worth picking up.
  gates: [number, number, number][]
  curds: [number, number, number][]
  long: number
  origin: P2
  yaw: number
  // Above the lowest ground, or following it.
  follow: boolean
  wet?: boolean
}
// What comes next, how far off, how much higher, how long, how wide, and how far
// to the right. A bang on the end is a place to come back to.
type Step = [string, number, number, number, number, number]
const lay = (
  steps: Step[],
): Omit<Plan, "name" | "origin" | "yaw" | "follow"> => {
  const blocks: Block[] = [],
    lines: Line[] = [],
    gates: Plan["gates"] = [],
    curds: Plan["curds"] = []
  let a = 0,
    y = 0,
    s = 0
  for (const [raw, gap, rise, long, wide, shift] of steps) {
    const what = raw.replace("!", ""),
      put = (kind: Kind, top: number, h: number, more: Partial<Block> = {}) =>
        blocks.push({ kind, a0: a, a1: a + long, s, w: wide, top, h, ...more })
    const b = a,
      was = y,
      from = s
    a += gap
    y += rise
    s += shift
    if (what === "zip")
      lines.push({
        from: [b - 0.6, was + 2.5, from],
        to: [a + 1.2, y + 2.7, s],
      })
    if (what === "run")
      // Something to run along, on whichever side the next one isn't.
      blocks.push({
        kind: "wall",
        a0: b + 0.6,
        a1: a - 0.6,
        s: (from + s) / 2 + (shift < 0 ? 1.9 : -1.9),
        w: 0.4,
        top: was + 5.4,
        h: 5.2,
      })
    if (what === "sway")
      put("sway", y, 0.4, { way: 2.6, at: blocks.length * 1.3 })
    else if (what === "loose") put("loose", y, 0.3, { gone: 0 })
    else if (what === "beam") put("beam", y, 0.3)
    else if (what === "pad") put("pad", y, 0.5)
    else put("deck", y, 0.4)
    if (what === "crates")
      for (let u = a + 5; u < a + long - 3; u += 6.5)
        blocks.push({
          kind: "crate",
          a0: u,
          a1: u + 1,
          s,
          w: wide,
          top: y + 1,
          h: 1,
        })
    if (what === "bars")
      for (let u = a + 5; u < a + long - 3; u += 8)
        blocks.push({
          kind: "bar",
          a0: u,
          a1: u + 0.5,
          s,
          w: wide + 0.6,
          top: y + 2.6,
          h: 1.5,
        })
    if (raw.endsWith("!") || !gates.length)
      gates.push([a + min(2, long / 2), y, s])
    // One on the ground, and one at the top of the jump there.
    if (gap > 2 && what !== "zip" && what !== "run")
      curds.push([a - gap / 2, max(was, y) + 1.9, s - shift / 2])
    if (long > 9)
      curds.push([a + long * 0.5, y + (what === "crates" ? 1.9 : 0.9), s])
    a += long
  }
  return { blocks, lines, gates, curds, long: a }
}
export const plans: Plan[] = [
  {
    name: "Over State Street",
    origin: [-330, -5.6],
    yaw: -PI / 2,
    follow: false,
    ...lay([
      ["deck", 0, 5, 14, 5, 0],
      ["deck", 3, 0, 8, 4, 0],
      ["deck", 4, 0.6, 8, 3.4, 1.4],
      ["crates", 3.4, 0, 21, 3.4, 0],
      ["deck!", 0.4, 2, 7, 4, 0],
      ["deck", 5, 0, 6, 3, -2.4],
      ["beam", 2.4, 0, 9, 0.8, 0],
      ["run", 11, 0, 7, 4, 1.2],
      ["bars!", 3, 0, 22, 3.4, 0],
      ["pad", 3.4, 0, 5, 2.4, 0],
      ["deck", 3, 4.4, 8, 4, 0],
      ["sway", 4, 0, 5, 3.4, 0],
      ["deck!", 4, 0, 7, 4, 1.4],
      ["loose", 4.4, 0, 4, 2.6, 0],
      ["loose", 4.4, 0.3, 4, 2.6, -1],
      ["loose", 4.4, 0.3, 4, 2.6, 0],
      ["deck", 3, 0, 6, 4, 0],
      ["zip!", 30, -7, 10, 5, 0],
      ["crates", 3, 0.6, 15, 3.4, 0],
      ["deck", 0.4, 2.2, 5, 4, 0],
      ["deck", 0.4, 2.2, 5, 4, 0],
      ["run", 12, 0.4, 8, 4, -1.4],
      ["deck!", 5.4, 0, 12, 5, 0],
    ]),
  },
  {
    name: "Off the Terrace",
    origin: [-1330, -300],
    yaw: -PI / 2,
    follow: false,
    wet: true,
    ...lay([
      ["deck", 0, 1.4, 12, 5, 0],
      ["sway", 4, 0, 5, 3.6, 0],
      ["deck", 4, 0, 5, 3, 0],
      ["loose", 4.4, 0, 4, 2.8, 1.4],
      ["loose", 4.4, 0, 4, 2.8, 1.4],
      ["loose", 4.4, 0, 4, 2.8, -1.4],
      ["deck!", 3.4, 0.6, 7, 4, -1.4],
      ["pad", 3.4, -0.6, 5, 2.6, 0],
      ["deck", 3.4, 4.2, 6, 3.6, 0],
      ["beam", 1.6, 0, 11, 0.8, 0],
      ["run", 12, 0, 6, 3.6, 1.6],
      ["run!", 12, 0, 8, 3.6, -1.6],
      ["sway", 4.4, 0, 4.4, 3, 0],
      ["sway", 4.6, 0, 4.4, 3, 0],
      ["bars", 4, 0.4, 14, 3.4, 0],
      ["pad!", 3.4, 0, 5, 3, 0],
      ["pad", 6, 3, 5, 3, 1.4],
      ["deck", 6, 3.4, 7, 4, 0],
      ["zip", 38, -9, 9, 5, 0],
      ["crates!", 4, 0.6, 22, 3.2, 0],
      ["loose", 4.4, 0, 4, 2.4, 0],
      ["loose", 4.4, 0.4, 4, 2.4, 0],
      ["deck!", 4, 0.6, 12, 5, 0],
    ]),
  },
  {
    name: "Down Bascom Hill",
    origin: [-1512, -73],
    yaw: PI / 2,
    follow: true,
    ...lay([
      ["deck", 0, 4.4, 12, 5, 0],
      ["crates", 4, 0, 22, 3, 0],
      ["beam", 3, 0, 10, 0.8, 1.4],
      ["loose", 4.4, 0, 4, 2.4, 0],
      ["sway", 4, 0, 4.4, 3, 0],
      ["deck!", 4.4, 0.4, 7, 4, 0],
      ["run", 12.4, 0.2, 6, 3.4, 1.8],
      ["run", 12.4, 0.2, 6, 3.4, -1.8],
      ["pad!", 3.4, 0, 5, 2.4, 0],
      ["loose", 5.4, 3.4, 4, 2.4, 0],
      ["loose", 4.4, 0.4, 4, 2.4, 1.4],
      ["bars", 4, 0, 14, 3, 0],
      ["deck!", 5.4, 1.2, 12, 5, 0],
    ]),
  },
]
const inks: Record<Kind, number> = {
  deck: 0xc08a58,
  beam: 0xffd04a,
  crate: 0xa86a40,
  bar: 0xc5203a,
  wall: 0x4a8ae0,
  pad: 0x4fce72,
  sway: 0x7a5ac0,
  loose: 0xff8a3a,
}
const looks = (b: Block, drop: number): Bit[] => {
  const l = b.a1 - b.a0,
    ink = inks[b.kind],
    out: Bit[] = [
      [0, -b.h, 0, b.w, b.h, l, b.kind === "deck" ? 0x7a5238 : ink, 0.12],
    ]
  if (b.kind === "deck") {
    const n = max(1, Math.round(l / 1.1))
    for (let i = 0; i < n; i++)
      out.push([
        0,
        0,
        -l / 2 + ((i + 0.5) * l) / n,
        b.w,
        0.06,
        l / n - 0.1,
        i % 2 ? 0xc8925e : 0xb8804e,
        0.15,
      ])
    for (const q of [-1, 1]) {
      out.push([q * (b.w / 2), -0.34, 0, 0.12, 0.34, l, 0xc5203a, 0.3])
      for (const e of [-1, 1])
        out.push([
          q * (b.w / 2 - 0.14),
          -drop,
          e * (l / 2 - 0.3),
          0.16,
          drop - 0.3,
          0.16,
          0x8f88a0,
        ])
    }
    if (drop > 4)
      for (const e of [-1, 1])
        out.push([0, -drop * 0.55, e * (l / 2 - 0.3), b.w, 0.1, 0.1, 0x8f88a0])
  }
  if (b.kind === "crate")
    out.push(
      [0, 0, 0, b.w + 0.06, 0.06, l + 0.06, 0xffd04a, 0.5],
      [0, -0.6, 0, b.w + 0.04, 0.12, l + 0.04, 0x7a4a30],
    )
  if (b.kind === "bar")
    out.push(
      ...[-1, 1].map((q): Bit => [
        q * (b.w / 2),
        -2.6,
        0,
        0.16,
        2.6,
        0.2,
        0x8f88a0,
      ]),
      [0, -b.h - 0.02, 0, b.w, 0.16, l + 0.06, 0xfff6ec, 0.7],
    )
  if (b.kind === "wall")
    for (let i = 0; i < 4; i++)
      out.push([
        0,
        -b.h + 1 + i * 1.1,
        0,
        b.w + 0.06,
        0.16,
        l,
        i % 2 ? 0xfff6ec : 0x8ab8ff,
        0.7,
      ])
  if (b.kind === "pad")
    out.push(
      [0, 0, 0, b.w - 0.4, 0.08, l - 0.4, 0xc8ffd8, 1],
      [0, -drop, 0, 0.5, drop - 0.4, 0.5, 0x8f88a0],
    )
  if (b.kind === "beam")
    for (const e of [-1, 1])
      out.push([0, -drop, e * (l / 2 - 0.4), 0.2, drop - 0.2, 0.2, 0x8f88a0])
  return out
}
export function freerun(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(52),
    p = posed(0.82),
    me = kit.figure(w.body),
    bits = kit.keep(dust(e, 160, 160)),
    boxes = kit.keep({
      now: [] as Prop[],
      drop() {
        this.now.splice(0).forEach((v) => v.drop())
      },
    })
  let n = 0,
    plan = plans[0],
    blocks: Block[] = [],
    base = 0,
    under: number[] = [],
    got = new Set<number>(),
    left = twisted("quick") ? 30 : 45 - edge(12),
    score = 0,
    picked = 0,
    best = 0,
    tricks = 0,
    done = 0,
    over = 0,
    gate = 0,
    clock = 0,
    // Where they are, and how fast.
    a = 1,
    s = 0,
    y = 0,
    va = 0,
    vs = 0,
    vy = 0,
    yaw = 0,
    ground = true,
    since = 0,
    want = 9,
    slide = 0,
    wall = 0,
    wallAt = 0,
    climb: {
      t: number
      long: number
      from: [number, number, number]
      to: [number, number, number]
    } | null = null,
    zip: { line: Line; t: number } | null = null,
    flip = 0,
    flips = 0,
    air = 0,
    beat = 0,
    lost = 0
  const world = (a_: number, s_: number): P2 => [
      plan.origin[0] + sin(plan.yaw) * a_ - cos(plan.yaw) * s_,
      plan.origin[1] + cos(plan.yaw) * a_ + sin(plan.yaw) * s_,
    ],
    lie = (a_: number) => {
      if (!plan.follow) return base
      const [x, z] = world(a_, 0)
      return e.height(x, z)
    }
  const open = () => {
    boxes.drop()
    plan = plans[n % plans.length]
    base = 0
    if (!plan.wet) {
      base = -1e9
      for (let u = 0; u < plan.long; u += 10)
        base = max(base, e.height(...world(u, 0)))
    }
    blocks = plan.blocks.map((b) => ({
      ...b,
      gone: 0,
      top: b.top + lie((b.a0 + b.a1) / 2),
    }))
    under = blocks.map((b) => {
      const [x, z] = world((b.a0 + b.a1) / 2, b.s)
      return b.top - (plan.wet ? -1.4 : e.height(x, z))
    })
    boxes.now = blocks.map((b, i) => e.make(looks(b, under[i])))
    got = new Set()
    gate = 0
    clock = 0
    done = 0
    lost = 0
    e.empty(null)
    back()
    w.shout(n < plans.length ? plan.name : plan.name + ", faster")
  }
  const top = (g: [number, number, number]) => g[1] + (plan.follow ? 0 : base)
  function back() {
    const g = plan.gates[gate]
    a = g[0]
    s = g[2]
    // Following ground, a deck's own top is what counts.
    const b = blocks.find(
      (v) => v.kind !== "bar" && v.kind !== "crate" && a >= v.a0 && a <= v.a1,
    )
    y = b ? b.top : top(g)
    va = vs = vy = 0
    ground = true
    climb = zip = null
    slide = wall = flip = 0
    flips = 0
    blocks.forEach((v) => (v.gone = 0))
  }
  const at = (b: Block, time: number) =>
    b.kind === "sway" ? b.s + sin(time * 1.1 + (b.at ?? 0)) * (b.way ?? 0) : b.s
  // The highest thing to stand on, and the first thing in the way.
  const stood = (time: number) => {
    let best_: Block | null = null
    for (const b of blocks)
      if (
        b.kind !== "bar" &&
        (b.gone ?? 0) < 0.75 &&
        a > b.a0 - R &&
        a < b.a1 + R &&
        abs(s - at(b, time)) < b.w / 2 + R &&
        b.top <= y + LIP &&
        (!best_ || b.top > best_.top)
      )
        best_ = b
    return best_
  }
  const stops = (u: number, v: number, tall: number, time: number) =>
    blocks.find(
      (b) =>
        (b.gone ?? 0) < 0.75 &&
        u > b.a0 - R &&
        u < b.a1 + R &&
        abs(v - at(b, time)) < b.w / 2 + R &&
        b.top > y + LIP &&
        b.top - b.h < y + tall,
    )
  open()
  return {
    frame(dt, time) {
      clock += dt
      since += dt
      want += dt
      if (over) over += dt
      else if (!done) left -= dt
      if (k.hits) want = 0
      const on = !over && !done,
        kx = on ? k.x : 0,
        ky = on ? k.y : 0
      if (on && left <= 0) {
        over = dt
        w.sound("horn")
        w.done({
          score: score + floor(a / 4),
          text:
            n > 3
              ? "People on the sidewalk have stopped pretending not to watch."
              : n > 1
                ? "The scaffolding company would like its planks back, and your autograph."
                : n
                  ? "One whole course, and only a few splinters."
                  : "Everyone falls off the first plank.",
          rows: [
            ["Courses finished", String(n)],
            ["Fastest", best ? best.toFixed(1) + " s" : "None"],
            ["Curds", String(picked)],
            ["Flips landed", String(tricks)],
          ],
        })
      }
      // ------------------------------------------------------------- moving
      const steps = max(1, Math.ceil(dt / 0.012)),
        h = dt / steps
      for (let i = 0; i < steps; i++) {
        if (climb) {
          climb.t += h
          const q = min(1, climb.t / climb.long),
            up = min(1, q * 1.5),
            in_ = max(0, (q - 0.35) / 0.65)
          a = mix(climb.from[0], climb.to[0], in_)
          s = mix(climb.from[2], climb.to[2], in_)
          y = mix(climb.from[1], climb.to[1], up * up * (3 - 2 * up))
          if (q >= 1) {
            climb = null
            ground = true
            vy = 0
            va = max(va, 4)
          }
          continue
        }
        if (zip) {
          const { from, to } = zip.line,
            l = hypot(to[0] - from[0], to[1] - from[1])
          zip.t += ((9 + zip.t * 9) / l) * h
          const q = zip.t
          a = mix(from[0], to[0], q)
          y = mix(from[1], to[1], q) + (plan.follow ? 0 : base) - 2.35
          s = mix(from[2], to[2], q)
          if (q >= 0.985 || (k.hits && q > 0.2)) {
            zip = null
            va = 8
            vy = k.hits ? 5 : 0
            vs = 0
            ground = false
          }
          continue
        }
        slide = max(0, slide - h)
        const quick = RUN * (slide > 0 ? 1.12 : 1),
          grip = ground ? 11 : 4.6
        if (slide <= 0 || !ground) {
          va += (ky * quick - va) * (1 - exp(-grip * h))
          vs += (kx * 6.2 - vs) * (1 - exp(-grip * h))
        }
        const under_ = stood(time)
        // Along the side of something, feet on the bricks.
        const side = blocks.find(
          (b) =>
            b.kind === "wall" &&
            a > b.a0 - 0.2 &&
            a < b.a1 + 0.2 &&
            abs(abs(s - b.s) - b.w / 2) < 0.75 &&
            y < b.top - 1 &&
            y > b.top - b.h - 0.6,
        )
        if (side && !ground && va > 4 && wallAt < 1.35 && vy < 5.5) {
          wall = s > side.s ? -1 : 1
          wallAt += h
          vy = max(vy - 5.5 * h, -1.2 - wallAt)
          vs = 0
          s = ease(s, side.s - wall * (side.w / 2 + R + 0.02), 14, h)
          va = max(va, RUN)
          if (want < 0.12) {
            want = 9
            vy = LEAP * 0.94
            vs = -wall * 5.4
            wall = 0
            wallAt = 9
            w.sound("swish")
          }
        } else {
          wall = 0
          vy -= PULL * (vy > 0 && !k.main && !flip && vy < LEAP ? 1.35 : 1) * h
        }
        if (want < 0.13 && (ground || since < 0.11) && slide < 0.5) {
          vy = LEAP
          want = 9
          ground = false
          since = 9
          slide = 0
          w.sound("toss")
        }
        // Forward, then across, so one never stops the other.
        const tall = slide > 0 ? LOW : HIGH,
          na = a + va * h,
          hitA = stops(na, s, tall, time)
        const pull = (b: Block, u: number, v: number) => {
          const up = b.top - y
          if (b.kind === "bar" || b.kind === "wall" || up > GRAB || up < LIP)
            return false
          climb = {
            t: 0,
            long: up < 1.25 && ground ? 0.24 : 0.2 + up * 0.13,
            from: [a, y, s],
            to: [u, b.top, v],
          }
          if (up < 1.25) score += 2
          w.sound("grab")
          return true
        }
        if (hitA) {
          if (!(va > 1 && on && pull(hitA, na + 0.6, s))) {
            if (va > 6 && hitA.kind === "bar") w.shout("Duck", true)
            va = min(0, va) - (va > 5 ? 2 : 0)
          }
        } else a = na
        if (climb) continue
        const ns = s + vs * h,
          hitS = stops(a, ns, tall, time)
        if (hitS) {
          if (!(
            abs(vs) > 3 &&
            on &&
            !ground &&
            pull(hitS, a, ns + Math.sign(vs) * 0.5)
          ))
            vs = 0
        } else s = ns
        if (climb) continue
        const fell = vy
        y += vy * h
        const b = stood(time)
        if (b && vy <= 0 && y <= b.top + (ground ? 0.3 : 0)) {
          y = b.top
          if (b.kind === "pad") {
            vy = 14.2
            ground = false
            since = 9
            w.sound("pop")
            for (let j = 0; j < 12; j++) spray(0xc8ffd8, 3)
          } else {
            if (!ground) {
              if (flips) {
                if (flip < flips * PI * 2 - 1.1) {
                  w.shout("Not all the way round", true)
                  va *= 0.2
                  w.sound("thud")
                } else {
                  tricks += flips
                  score += 25 * flips
                  w.shout(
                    flips > 1 ? "Double front flip +50" : "Front flip +25",
                  )
                  w.sound("coin")
                }
              } else if (fell < -11) w.sound("thud")
              else w.sound("step")
              for (let j = 0; j < 5; j++) spray(0xd8c8b8, 1.4)
            }
            flip = 0
            flips = 0
            vy = 0
            ground = true
            since = 0
            wallAt = 0
            if (b.kind === "loose") b.gone = max(b.gone ?? 0, 0.001)
          }
        } else if (ground && !under_) {
          ground = false
        } else if (!b) ground = false
        // Anything overhead to grab hold of.
        if (!ground && on)
          for (const l of plan.lines) {
            const up = y + 2.35 - (plan.follow ? 0 : base)
            if (
              abs(a - l.from[0]) < 0.9 &&
              abs(s - l.from[2]) < 1.5 &&
              abs(up - l.from[1]) < 1.7
            ) {
              zip = { line: l, t: 0 }
              flip = flips = 0
              w.sound("grab")
              break
            }
          }
      }
      function spray(ink: number, up: number) {
        const [x, z] = world(a, s)
        bits.add(
          x,
          y + 0.1,
          z,
          any(-2, 2),
          any(0.4, up),
          any(-2, 2),
          ink,
          any(0.07, 0.14),
          0.5,
        )
      }
      if (k.hits2 && on) {
        if (ground && (va > 3 || k.y > 0.2)) {
          slide = 0.72
          va = max(va, RUN * 1.12)
          w.sound("skid")
        } else if (
          !ground &&
          !wall &&
          !zip &&
          !climb &&
          flips < 2 &&
          flip >= (flips - 0.3) * PI * 2
        ) {
          flips++
          w.sound("swish")
        }
      }
      if (flips) flip = min(flips * PI * 2, flip + 8.8 * dt)
      air = ground ? 0 : air + dt
      blocks.forEach((b) => {
        if (b.kind === "loose" && b.gone) b.gone += dt
      })
      // ------------------------------------------------------ what they reach
      plan.curds.forEach((c, i) => {
        if (got.has(i)) return
        const cy = c[1] + (plan.follow ? lie(c[0]) : base)
        if (hypot(a - c[0], s - c[2]) < 1.1 && abs(y + 1 - cy) < 1.7) {
          got.add(i)
          picked++
          score += 5
          w.sound("coin")
        }
      })
      plan.gates.forEach((g, i) => {
        if (i > gate && a > g[0] - 0.8 && ground && on) {
          gate = i
          left = min(75, left + max(3.4, 12 - (n + edge(6)) * 1.2))
          if (i === plan.gates.length - 1) {
            done = dt
            const fast = max(0, floor(70 - clock) * 2)
            score += 100 + fast
            best = best ? min(best, clock) : clock
            n++
            w.shout(`${clock.toFixed(1)} seconds +${100 + fast}`)
            w.sound("roar")
            const [x, z] = world(a, s)
            cheer(bits, x, y + 2, z, 60)
          } else {
            w.shout("Checkpoint")
            w.sound("found")
          }
        }
      })
      if (done) {
        done += dt
        if (done > 2.6) {
          left = min(75, left + max(5, 20 - (n + edge(6)) * 2))
          open()
        }
      }
      const lowest = plan.wet ? -0.3 : e.height(...world(a, s)) + 0.1
      if (y < lowest && on) {
        lost = 0.5
        left -= 3
        const [x, z] = world(a, s)
        for (let j = 0; j < 26; j++)
          bits.add(
            x,
            max(0, y) + 0.1,
            z,
            any(-3, 3),
            any(2, 6),
            any(-3, 3),
            plan.wet ? 0xe8f6ff : 0xd8c8b8,
            0.16,
            0.8,
          )
        w.sound(plan.wet ? "splash" : "thud")
        w.shout("Back to the checkpoint", true)
        back()
      }
      lost = max(0, lost - dt)
      // ------------------------------------------------------------- drawing
      blocks.forEach((b, i) => {
        const g = b.gone ?? 0,
          [x, z] = world((b.a0 + b.a1) / 2, at(b, time)),
          drop = g > 0.75 ? (g - 0.75) ** 2 * 9 : 0
        boxes.now[i]?.at(
          x + (g && g < 0.75 ? sin(time * 60) * 0.05 : 0),
          b.top - drop,
          z,
          plan.yaw,
          0,
          drop * 0.05,
        )
      })
      const v = hypot(va, vs)
      if (v > 0.6) {
        const to = Math.atan2(vs, va)
        yaw = ease(yaw, abs(va) < 0.5 && va < 0 ? yaw : to, 12, dt)
      }
      beat += v * dt * 1.65
      stride(p, beat, ground ? min(1.9, v / 4.6) : 0, time)
      const [x, z] = world(a, s)
      p.x = x
      p.z = z
      p.y = y + (ground ? bob(beat, v / 5) : 0)
      p.yaw = plan.yaw - yaw
      p.flex = ground && v > 3 ? 1.2 : -1
      p.floor = stood(time)?.top ?? y - 3
      if (climb) {
        const c = climb as {
            t: number
            long: number
            from: number[]
            to: number[]
          },
          q = c.t / c.long,
          low = c.to[1] - c.from[1] < 1.25
        p.swing[2] = p.swing[3] = low ? mix(1.6, -0.5, q) : mix(3, -0.3, q)
        p.swing[4] = low ? 1.7 * sin(q * PI) : 1.5 * q
        p.swing[5] = low ? 1.3 * sin(q * PI) : 0
        p.pitch = low ? 0.5 * sin(q * PI) : 0.25
        if (low) p.side[4] = p.side[5] = 0.5 * sin(q * PI)
      } else if (zip) {
        p.swing[2] = p.swing[3] = 3
        p.swing[4] = 0.9
        p.swing[5] = 0.5
        p.pitch = -0.2
      } else if (slide > 0 && ground) {
        p.pitch = -1.05
        p.y += 0.1
        p.swing[4] = 0.5
        p.swing[5] = 1.1
        p.swing[2] = -0.5
        p.swing[3] = 1.4
      } else if (wall) {
        p.roll = -wall * 0.55
        stride(p, beat * 1.2, 1.8, time)
        p.roll = -wall * 0.55
        p.side[wall < 0 ? 3 : 2] = wall < 0 ? 1.2 : -1.2
      } else if (!ground) {
        const q = clamp(air * 5)
        p.swing[2] = mix(0, vy > 0 ? 2.1 : 1.2, q)
        p.swing[3] = mix(0, vy > 0 ? 1.2 : 2, q)
        p.side[2] = -0.5 * q
        p.side[3] = 0.5 * q
        p.swing[4] = 1.2 * q
        p.swing[5] = -0.5 * q
        if (flip && flips) {
          p.pitch = flip
          // Turned about the middle, not the feet.
          p.y += (1 - cos(flip)) * 0.95
          p.x -= sin(flip) * sin(p.yaw) * 0.95
          p.z -= sin(flip) * cos(p.yaw) * 0.95
          p.swing[4] = p.swing[5] = 1.7
          p.swing[2] = p.swing[3] = 1.1
        }
      }
      if (done) p.swing[2] = p.swing[3] = 2.9
      me.pose(p)
      bits.draw(dt, -1e9, (put) => {
        plan.curds.forEach((c, i) => {
          if (got.has(i) || abs(c[0] - a) > 60) return
          const [u, q] = world(c[0], c[2])
          put(
            u,
            c[1] + (plan.follow ? lie(c[0]) : base) + sin(time * 3 + i) * 0.1,
            q,
            0.42,
            0xffc53a,
            0.8,
          )
        })
        plan.gates.forEach((g, i) => {
          if (i <= gate || i > gate + 2) return
          const gy =
            (plan.follow
              ? (blocks.find((b) => g[0] >= b.a0 && g[0] <= b.a1)?.top ?? 0)
              : g[1] + base) + 0.1
          for (let j = 0; j < 13; j++) {
            const t = (j / 12) * PI,
              [u, q] = world(g[0], g[2] + cos(t) * 1.9)
            put(
              u,
              gy + sin(t) * 3.2,
              q,
              0.2,
              i === plan.gates.length - 1 ? 0xffd04a : 0x7addd6,
              1,
            )
          }
        })
        plan.lines.forEach((l) => {
          for (let j = 0; j <= 40; j++) {
            const t = j / 40,
              [u, q] = world(
                mix(l.from[0], l.to[0], t),
                mix(l.from[2], l.to[2], t),
              )
            put(
              u,
              mix(l.from[1], l.to[1], t) + (plan.follow ? 0 : base),
              q,
              0.09,
              0xfff6ec,
              0.7,
            )
          }
        })
      })
      const slim = k.aspect < 1,
        [ex, ez] = world(a - (slim ? 8.6 : 7.4), s * 0.72),
        [lx, lz] = world(a + 7, s * 0.8)
      aim(
        f,
        ex,
        y + (slim ? 5 : 3.9),
        ez,
        lx,
        y + 0.8,
        lz,
        lost ? 0.35 : 1 - exp(-dt * 8),
      )
      f.roll = ease(f.roll, wall * 0.06, 6, dt)
      f.fov = ease(f.fov, 52 + v * 0.7, 3, dt)
      f.big = String(score)
      f.small = `${Math.ceil(max(0, left))} s · ${plan.name}`
      f.bar = clamp(a / plan.long)
      f.lo = f.hi = 0
      f.main = on ? (wall ? "Jump off" : zip ? "Let go" : "Jump") : ""
      f.second = on ? (ground ? "Slide" : "Flip") : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
