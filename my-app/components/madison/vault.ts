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
  type Sport,
} from "./play"
import {
  bestOf,
  book,
  ghostOf,
  keepRun,
  medalAt,
  planOf,
  type Block,
  type Kind,
  type Line,
  type Plan,
} from "./planks"
import { tallAt } from "./tops"

// Free running over the top of town. Everything is worked out along the line of
// the course, which planks.ts lays out: a is how far down it, s is off to the
// right. One thing done after another without stopping builds up flow, and flow
// is speed.
const { sin, cos, abs, min, max, PI, exp, hypot, floor, ceil, round } = Math
export const RUN = 8.6,
  LEAP = 8.3,
  PULL = 20,
  // As high as hands can reach from the feet.
  GRAB = 2.35
const HIGH = 1.85,
  LOW = 0.85,
  LIP = 0.32,
  R = 0.26,
  // The arm that goes round: how long, how high, and how fast.
  ARM = 4.1,
  ARM_Y = 0.5,
  FAST = 2.1
// Where the runner is, for anything that wants to watch.
export const seen = { a: 0, s: 0, plan: null as Plan | null }
const inks: Record<Kind, number> = {
  deck: 0xc08a58,
  beam: 0xffd04a,
  crate: 0xa86a40,
  bar: 0xc5203a,
  wall: 0x4a8ae0,
  pad: 0x4fce72,
  sway: 0x7a5ac0,
  loose: 0xff8a3a,
  ice: 0x9adcf4,
  lift: 0x5ab4ff,
  spin: 0x8f88a0,
  rail: 0xe8ecf8,
  fan: 0x7addd6,
}
// One piece of one, `l` long. On a bend a thing is made of several.
const looks = (
  b: Block,
  l: number,
  drop: number,
  plan: Plan,
  end: boolean,
): Bit[] => {
  if (b.kind === "fan") return []
  const [one, two, trim] = plan.skin ?? [0xc8925e, 0xb8804e, 0xc5203a],
    hung = plan.hung,
    flat = b.kind === "deck" || b.kind === "spin",
    ink = inks[b.kind],
    out: Bit[] = [[0, -b.h, 0, b.w, b.h, l, flat ? 0x7a5238 : ink, 0.12]]
  if (flat) {
    const n = max(1, Math.round(l / 1.1))
    for (let i = 0; i < n; i++)
      out.push([
        0,
        0,
        -l / 2 + ((i + 0.5) * l) / n,
        b.w,
        0.06,
        l / n - 0.1,
        i % 2 ? one : two,
        0.15,
      ])
    for (const q of [-1, 1]) {
      out.push([q * (b.w / 2), -0.34, 0, 0.12, 0.34, l, trim, 0.3])
      for (const e of hung || !end ? [] : [-1, 1])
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
    // Held off the side of a tower: an arm each end, and a stay under it.
    if (hung && end)
      out.push(
        [b.w / 2 + hung / 2, -0.5, 0, hung + 0.4, 0.22, 0.26, 0x8f88a0],
        [b.w / 2 + hung * 0.72, -1.5, 0, hung * 0.5, 0.18, 0.2, 0x8f88a0],
      )
    if (drop > 4 && !hung && end)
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
  if (b.kind === "ice")
    out.push(
      [0, 0, 0, b.w - 0.3, 0.05, l, 0xe8faff, 0.8],
      [-b.w * 0.2, 0.05, 0, 0.12, 0.02, l * 0.6, 0xffffff, 1],
    )
  if (b.kind === "lift")
    out.push(
      [0, 0, 0, b.w - 0.5, 0.06, l - 0.5, 0xc8e6ff, 0.9],
      [0, -0.9, 0, 0.8, 0.5, 0.8, 0x3a4a7a],
    )
  if (b.kind === "beam" && !hung)
    for (const e of [-1, 1])
      out.push([0, -drop, e * (l / 2 - 0.4), 0.2, drop - 0.2, 0.2, 0x8f88a0])
  return out
}
const solid = (b: Block) => b.kind !== "bar" && b.kind !== "fan"
// How high the top of a thing is, partway along it.
const crest = (b: Block, a: number) =>
  b.end === undefined
    ? b.top
    : b.top + (b.end - b.top) * clamp((a - b.a0) / (b.a1 - b.a0))
export function freerun(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(52),
    p = posed(0.82),
    q_ = posed(0.82),
    me = kit.figure(w.body),
    bits = kit.keep(dust(e, 220, 320)),
    plan = planOf(book().at),
    { road } = plan,
    seed = plan.ever ? 0 : edge(9),
    // Harder levels give less time from one checkpoint to the next.
    pace =
      (4.1 + seed * 0.2 + (plan.tier === 0 ? 0.3 : 0)) *
      (twisted("quick") ? 1.18 : 1)
  // The highest ground anywhere under it.
  let base = plan.base ?? 0
  if (plan.base === undefined && !plan.wet && !plan.follow) {
    base = -1e9
    for (let u = 0; u < plan.long; u += 10)
      base = max(base, e.height(...road.at(u, 0)))
  }
  const lie = (a_: number) => (plan.follow ? e.height(...road.at(a_, 0)) : base)
  const blocks = plan.blocks.map((b) => {
      const up = lie((b.a0 + b.a1) / 2)
      return {
        ...b,
        gone: 0,
        top: b.top + up,
        rest: b.top + up,
        end: b.end === undefined ? undefined : b.end + up,
      }
    }),
    bars = plan.bars.map(([a, y, s]) => [a, y + lie(a), s]),
    curds = plan.curds.map(([a, y, s]) => [a, y + lie(a), s])
  // What is standing: only what is near enough to see is built.
  type Piece = { prop: Prop; a: number; still: boolean }
  const up: (Piece[] | null)[] = blocks.map(() => null),
    arms = new Map<number, Prop>(),
    poles: (Prop | null)[] = bars.map(() => null)
  kit.keep({
    drop() {
      up.forEach((v) => v?.forEach((q) => q.prop.drop()))
      arms.forEach((v) => v.drop())
      poles.forEach((v) => v?.drop())
    },
  })
  const under = (a_: number, s_: number, top: number) => {
    const [x, z] = road.at(a_, s_),
      floor_ = plan.wet ? -1.4 : e.height(x, z) + tallAt(x, z)
    return min(13, max(0.5, top - floor_))
  }
  const near = (from: number, to: number, a_: number) =>
    to > a_ - 45 && from < a_ + 120
  const raise = (a_: number) => {
    let made = 0
    blocks.forEach((b, i) => {
      const on = near(b.a0, b.a1, a_)
      if (!on) {
        if (up[i]) {
          up[i]!.forEach((v) => v.prop.drop())
          up[i] = null
          arms.get(i)?.drop()
          arms.delete(i)
        }
        return
      }
      // A few at a time, so none of them is ever felt.
      if (up[i] || b.kind === "fan" || made > 5) return
      made++
      const l = b.a1 - b.a0,
        bend = abs(road.yaw(b.a1) - road.yaw(b.a0)),
        n =
          b.kind === "sway" || b.kind === "lift"
            ? 1
            : max(1, ceil(bend / 0.14), b.end === undefined ? 1 : 1),
        still = !/sway|lift|loose/.test(b.kind)
      up[i] = Array.from({ length: n }, (_, j) => {
        const a1 = b.a0 + ((j + 0.5) * l) / n,
          prop = e.make(
            looks(
              b,
              l / n + (n > 1 ? 0.12 : 0),
              under(a1, b.s, crest(b, a1)),
              plan,
              j === 0 || j === n - 1,
            ),
          )
        const [x, z] = road.at(a1, b.s)
        prop.at(
          x,
          crest(b, a1),
          z,
          road.yaw(a1),
          b.end === undefined ? 0 : Math.atan2(b.top - b.end, l),
        )
        return { prop, a: a1, still }
      })
      if (b.kind === "spin")
        arms.set(
          i,
          e.make([
            [0, -0.5, 0, 0.7, 1.5, 0.7, 0x4a3f70],
            [0, 0, 0, ARM * 2, 0.3, 0.3, 0xff6a5a, 0.7],
            [ARM - 0.5, -0.02, 0, 0.9, 0.34, 0.34, 0xfff6ec, 0.9],
            [0.5 - ARM, -0.02, 0, 0.9, 0.34, 0.34, 0xfff6ec, 0.9],
          ]),
        )
    })
    bars.forEach(([a1, y1, s1], i) => {
      const on = near(a1, a1, a_)
      if (!on) {
        poles[i]?.drop()
        poles[i] = null
        return
      }
      if (poles[i]) return
      const [x, z] = road.at(a1, s1),
        legs = min(5.4, under(a1, s1, y1))
      poles[i] = e.make([
        [0, -0.07, 0, 3.4, 0.14, 0.14, 0xffd04a, 0.8],
        ...[-1, 1].map((q): Bit => [
          q * 1.7,
          -legs,
          0,
          0.16,
          legs + 0.2,
          0.16,
          0xc5203a,
          0.3,
        ]),
      ])
      poles[i]!.at(x, y1, z, road.yaw(a1))
    })
  }
  const got = new Set<number>(),
    old = plan.ever ? [] : ghostOf(plan.id),
    rival = old.length > 9 ? kit.figure(w.body) : null,
    track: number[] = []
  // How long there is to get from one checkpoint to the next.
  const allow = (i: number) => {
    const g = plan.gates[i],
      n = plan.gates[i + 1]
    // It gives a little less every time on the one that never ends.
    return n
      ? (n[0] - g[0]) / (plan.ever ? 5 + min(5.6, i * 0.4) : pace) + 1.6
      : 0
  }
  let left = allow(0) + (plan.ever ? 9 : 14 - seed * 0.8),
    score = 0,
    picked = 0,
    tricks = 0,
    falls = 0,
    // On the one that never ends, how many more times they can come off.
    hearts = 3,
    moves = 0,
    done = 0,
    over = 0,
    gate = 0,
    clock = 0,
    going = false,
    // One thing after another.
    flow = 0,
    since_ = 0,
    lastMove = "",
    most = 0,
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
    under_ = 9,
    long_ = false,
    wall = 0,
    wallAt = 0,
    wallOf: Block | null = null,
    climb: {
      t: number
      long: number
      from: [number, number, number]
      to: [number, number, number]
    } | null = null,
    zip: { line: Line; t: number } | null = null,
    hang: { i: number; t: number; w: number; da: number; dy: number } | null =
      null,
    bar_ = -1,
    barAt = 0,
    grind: Block | null = null,
    flip = 0,
    flips = 0,
    turn: "front" | "back" | "side" = "front",
    tuck = 0,
    rolled = 0,
    dazed = 0,
    air = 0,
    beat = 0,
    lost = 0,
    stamp = 0,
    lift_ = 0
  function back() {
    const g = plan.gates[gate]
    a = g[0]
    s = g[2]
    const b = blocks.find(
      (v) =>
        solid(v) &&
        v.kind !== "crate" &&
        v.kind !== "wall" &&
        a >= v.a0 &&
        a <= v.a1,
    )
    y = b ? b.top : g[1] + lie(g[0])
    va = vs = vy = 0
    ground = true
    climb = zip = hang = grind = null
    slide = wall = flip = tuck = rolled = dazed = 0
    flips = 0
    flow = 0
    lastMove = ""
    blocks.forEach((v) => (v.gone = 0))
  }
  // Something done well. The longer they keep it up, the more it is worth.
  const did = (what: string, points: number, say = "") => {
    flow = min(5, flow + (what === lastMove ? 0.18 : 0.5))
    most = max(most, flow)
    lastMove = what
    since_ = 0
    moves++
    const won = round(points * (1 + flow))
    score += won
    if (say) w.shout(`${say} +${won}`)
  }
  const at = (b: Block, time: number) =>
    b.kind === "sway" ? b.s + sin(time * 1.1 + (b.at ?? 0)) * (b.way ?? 0) : b.s
  // The highest thing to stand on, and the first thing in the way.
  const stood = (time: number) => {
    let best_: Block | null = null
    for (const b of blocks)
      if (
        a > b.a0 - R &&
        a < b.a1 + R &&
        solid(b) &&
        (b.gone ?? 0) < 0.75 &&
        abs(s - at(b, time)) < (b.kind === "rail" ? 0.75 : b.w / 2 + R) &&
        crest(b, a) <= y + LIP &&
        (!best_ || crest(b, a) > crest(best_, a))
      )
        best_ = b
    return best_
  }
  const stops = (u: number, v: number, tall: number, time: number) =>
    blocks.find(
      (b) =>
        u > b.a0 - R &&
        u < b.a1 + R &&
        b.kind !== "fan" &&
        b.kind !== "rail" &&
        (b.gone ?? 0) < 0.75 &&
        abs(v - at(b, time)) < b.w / 2 + R &&
        b.top > y + LIP &&
        b.top - b.h < y + tall,
    )
  // Where the arm of a spinner is pointing.
  const swung = (b: Block, time: number) =>
    time * (FAST + seed * 0.08) + (b.at ?? 0)
  const finish = (won: boolean) => {
    const far = floor(a),
      medal = won && !plan.ever ? medalAt(clock, plan.par) : 0,
      was = bestOf(plan.id)
    if (won) score += 80 + medal * 40 + plan.tier * 35
    else score += floor((a / plan.long) * 60)
    if (plan.ever) score += floor(far / 3)
    const fresh = won || plan.ever ? keepRun(plan, clock, far, track) : false,
      gap = was?.t && won ? clock - was.t : 0
    w.done({
      score: floor(score),
      text: plan.ever
        ? far > 700
          ? "The fish have started following you."
          : far > 300
            ? "People on the pier are filming this."
            : "The lake wins again. It always does."
        : !won
          ? a > plan.long * 0.7
            ? "So close that the finish could hear you."
            : "Everyone falls off the first few planks."
          : medal === 3
            ? "People on the sidewalk have stopped pretending not to watch."
            : medal === 2
              ? "Clean. A gold is in there somewhere."
              : "You got there, which is more than most people try.",
      rows: [
        ["Course", plan.name],
        plan.ever
          ? ["Distance", far + " m"]
          : [
              "Time",
              won
                ? clock.toFixed(1) +
                  " s" +
                  (gap ? ` (${gap > 0 ? "+" : ""}${gap.toFixed(1)})` : "")
                : floor((a / plan.long) * 100) + " of 100 there",
            ],
        ...(plan.ever
          ? []
          : ([
              ["Medal", ["None", "Bronze", "Silver", "Gold"][medal]],
              ["Gold is", plan.par + " s"],
            ] as [string, string][])),
        ["Moves", `${moves}, ${tricks} ${tricks === 1 ? "flip" : "flips"}`],
        ["Best flow", most.toFixed(1)],
        ["Curds found", String(picked)],
        ["Falls", String(falls)],
        ...(fresh && was
          ? ([["Record", "Yours, just now"]] as [string, string][])
          : []),
      ],
    })
  }
  e.empty(null)
  back()
  for (let i = 0; i < 40; i++) raise(a)
  w.shout(plan.name)
  seen.plan = plan
  return {
    frame(dt, time) {
      if (!going && (abs(k.x) > 0.1 || abs(k.y) > 0.1 || k.hits)) going = true
      since += dt
      want += dt
      since_ += dt
      under_ += dt
      if (over) over += dt
      else if (!done && going) {
        clock += dt
        left -= dt
      }
      if (k.hits) want = 0
      if (k.hits2) under_ = 0
      const on = !over && !done,
        kx = on ? k.x : 0,
        ky = on ? k.y : 0
      // It drains if nothing happens for a while.
      if (since_ > 2.4 || (ground && hypot(va, vs) < 3))
        flow = max(0, flow - dt * (since_ > 2.4 ? 0.9 : 2.4))
      if (on && left <= 0) {
        over = dt
        w.sound("horn")
        finish(false)
      }
      // The ones that go up and down.
      blocks.forEach((b) => {
        if (b.kind !== "lift") return
        const was = b.top
        b.top = b.rest + sin(time * 1.15 + (b.at ?? 0)) * (b.way ?? 0)
        if (ground && a > b.a0 - R && a < b.a1 + R && abs(y - was) < 0.05)
          y = b.top
      })
      raise(a)
      // ------------------------------------------------------------- moving
      const steps = max(1, ceil(dt / 0.012)),
        h = dt / steps,
        top_ = RUN * (1 + flow * 0.034)
      for (let i = 0; i < steps; i++) {
        if (climb) {
          climb.t += h
          const q = min(1, climb.t / climb.long),
            up1 = min(1, q * 1.5),
            in_ = max(0, (q - 0.35) / 0.65)
          a = mix(climb.from[0], climb.to[0], in_)
          s = mix(climb.from[2], climb.to[2], in_)
          y = mix(climb.from[1], climb.to[1], up1 * up1 * (3 - 2 * up1))
          if (q >= 1) {
            climb = null
            ground = true
            vy = 0
            va = max(va, 4 + flow * 0.5)
          }
          continue
        }
        if (zip) {
          const { from, to } = zip.line,
            l = hypot(to[0] - from[0], to[1] - from[1])
          zip.t += ((9 + zip.t * 9) / l) * h
          const q = zip.t
          a = mix(from[0], to[0], q)
          y = mix(from[1] + lie(from[0]), to[1] + lie(to[0]), q) - 2.35
          s = mix(from[2], to[2], q)
          if (q >= 0.985 || (want < 0.05 && q > 0.2)) {
            vy = want < 0.05 ? 5 : 0
            want = 9
            zip = null
            va = 8
            vs = 0
            ground = false
            did("zip", 5)
          }
          continue
        }
        if (hang) {
          const [ba, by, bs] = bars[hang.i]
          hang.w -= (PULL / 2.3) * sin(hang.t) * h
          // Pushing forward on the way through keeps it going.
          if (ky > 0.2 && abs(hang.t) < 0.5)
            hang.w += Math.sign(hang.w || 1) * 1.5 * h
          // Never so hard that they go over the top.
          const most_ = Math.sqrt(max(0.01, 17.4 * (cos(hang.t) - cos(1.3))))
          hang.w = clamp(hang.w, -most_, most_)
          hang.t += hang.w * h
          hang.da *= exp(-14 * h)
          hang.dy *= exp(-14 * h)
          a = ba + 2.3 * sin(hang.t) + hang.da
          y = by - 2.3 * cos(hang.t) + hang.dy
          s = ease(s, bs, 10, h)
          if (want < 0.14) {
            want = 9
            const good = hang.t > 0.42 && hang.w > 0
            va = max(4.5, hang.w * 2.3 * cos(hang.t) + 1.4)
            vy = clamp(hang.w * 2.3 * sin(hang.t) + 3.6, 2.4, 7)
            vs = kx * 3
            ground = false
            bar_ = hang.i
            barAt = 0
            hang = null
            w.sound("swish")
            did("bar", good ? 7 : 3)
          }
          continue
        }
        barAt += h
        slide = max(0, slide - h)
        dazed = max(0, dazed - h)
        rolled = max(0, rolled - h)
        const below = stood(time),
          ice = ground && below?.kind === "ice",
          quick = top_ * (slide > 0 ? 1.12 : 1) * (dazed > 0 ? 0.35 : 1),
          grip = ice ? 1.7 : ground ? 11 : 4.6
        if (grind) {
          // Feet locked on, and downhill is quicker.
          const drop =
            (grind.top - (grind.end ?? grind.top)) / (grind.a1 - grind.a0)
          va = ease(va, 11 + drop * 14, 3, h)
          vs = 0
          s = ease(s, grind.s, 14, h)
        } else if (slide <= 0 || !ground) {
          va += (ky * quick - va) * (1 - exp(-grip * h))
          vs += (kx * 6.2 - vs) * (1 - exp(-grip * h))
        }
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
        // Another wall is a fresh start.
        if (side && side !== wallOf) {
          wallOf = side
          wallAt = 0
        }
        if (side && !ground && va > 4 && wallAt < 1.35 && vy < 5.5) {
          if (!wall) did("wall", 3)
          wall = s > side.s ? -1 : 1
          wallAt += h
          vy = max(vy - 5.5 * h, -1.2 - wallAt)
          vs = 0
          s = ease(s, side.s - wall * (side.w / 2 + R + 0.02), 14, h)
          va = max(va, RUN)
          if (want < 0.14) {
            want = 9
            vy = LEAP * 0.98
            vs = -wall * 6
            wall = 0
            wallAt = 9
            w.sound("swish")
            did("kick", 4)
          }
        } else {
          wall = 0
          // Air coming up from below.
          const fan = blocks.find(
            (b) =>
              b.kind === "fan" &&
              a > b.a0 &&
              a < b.a1 &&
              abs(s - b.s) < b.w / 2 &&
              y < b.top &&
              y > b.top - b.h,
          )
          if (fan) {
            if (lift_ <= 0) did("fan", 3)
            lift_ = 0.6
            vy = min(5.6, vy + 58 * h)
          } else lift_ -= h
          if (!fan)
            vy -=
              PULL * (vy > 0 && !k.main && !flip && vy < LEAP ? 1.35 : 1) * h
        }
        if (want < 0.13 && (ground || since < 0.11)) {
          // Out of a slide it goes further and not as high.
          long_ = slide > 0.05
          vy = long_ ? LEAP * 0.86 : LEAP
          if (long_) {
            va = max(va, top_ * 1.28)
            did("long", 3)
          }
          if (grind) did("rail", 6)
          grind = null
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
          const rise = b.top - y
          if (
            b.kind === "bar" ||
            b.kind === "wall" ||
            rise > GRAB ||
            rise < LIP
          )
            return false
          const quickly = 1 - flow * 0.05
          climb = {
            t: 0,
            long: (rise < 1.25 && ground ? 0.22 : 0.18 + rise * 0.12) * quickly,
            from: [a, y, s],
            to: [u, b.top, v],
          }
          flips = 0
          flip = 0
          did(b.kind === "crate" ? "vault" : "climb", 2)
          w.sound("grab")
          return true
        }
        if (hitA) {
          if (!(va > 1 && on && pull(hitA, na + 0.6, s))) {
            if (va > 6 && hitA.kind === "bar") w.shout("Duck", true)
            if (va > 5) flow = max(0, flow - 1.5)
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
        const b = stood(time),
          up1 = b ? crest(b, a) : 0
        if (b && vy <= 0 && y <= up1 + (ground ? 0.3 : 0)) {
          y = up1
          if (b.kind === "pad") {
            vy = 14.2
            ground = false
            since = 9
            w.sound("pop")
            did("pad", 2)
            flip = flips = 0
            for (let j = 0; j < 12; j++) spray(0xc8ffd8, 3)
          } else {
            if (!ground) {
              if (flips) {
                if (flip < flips * PI * 2 - 1.1) {
                  w.shout("Not all the way round", true)
                  va *= 0.2
                  flow = 0
                  dazed = 0.5
                  w.sound("thud")
                } else {
                  tricks += flips
                  did(
                    "flip" + turn + flips,
                    16 * flips,
                    (flips > 1 ? "Double " : "") +
                      {
                        front: "front flip",
                        back: "back flip",
                        side: "side flip",
                      }[turn].replace(/^./, (v) =>
                        flips > 1 ? v : v.toUpperCase(),
                      ),
                  )
                  w.sound("coin")
                }
              } else if (fell < -12.4) {
                // From high up it wants a roll.
                if (tuck > 0 || under_ < 0.3) {
                  rolled = 0.5
                  va = max(va, top_)
                  did("roll", 8, "Roll")
                  w.sound("swish")
                } else {
                  va *= 0.25
                  dazed = 0.55
                  flow = max(0, flow - 2)
                  w.shout("Roll out of the big ones", true)
                  w.sound("thud")
                }
              } else w.sound("step")
              for (let j = 0; j < 5; j++) spray(0xd8c8b8, 1.4)
            }
            flip = 0
            flips = 0
            tuck = 0
            vy = 0
            ground = true
            since = 0
            wallAt = 0
            wallOf = null
            bar_ = -1
            if (b.kind === "rail") {
              if (grind !== b) w.sound("skid")
              grind = b
              slide = 0
            } else {
              if (grind) did("rail", 6)
              grind = null
            }
            if (b.kind === "loose") b.gone = max(b.gone ?? 0, 0.001)
          }
        } else if (ground && !b) {
          ground = false
          if (grind) did("rail", 6)
          grind = null
        } else if (ground && b && y > up1 + 0.3) {
          ground = false
          grind = null
        }
        // Round it comes. Over or under.
        if (b?.kind === "spin" && !dazed && going) {
          const t = swung(b, time),
            u = a - (b.a0 + b.a1) / 2,
            v = s - b.s,
            along = u * sin(t) + v * cos(t),
            off = u * cos(t) - v * sin(t),
            feet = y - b.top
          if (
            abs(along) < ARM &&
            abs(off) < 0.42 &&
            feet < ARM_Y + 0.75 &&
            feet + (slide > 0 ? 0.7 : 1.7) > ARM_Y + 0.35 &&
            !(slide > 0 && feet < 0.1)
          ) {
            va = -5
            vy = 4.6
            ground = false
            dazed = 0.7
            flow = 0
            flips = flip = 0
            w.shout("Jump it, or slide under", true)
            w.sound("thud")
          }
        }
        // Anything overhead to grab hold of.
        if (!ground && on) {
          for (const l of plan.lines)
            if (
              abs(a - l.from[0]) < 0.9 &&
              abs(s - l.from[2]) < 1.5 &&
              abs(y + 2.35 - lie(l.from[0]) - l.from[1]) < 1.7
            ) {
              zip = { line: l, t: 0 }
              flip = flips = 0
              w.sound("grab")
              break
            }
          if (!zip)
            for (let j = 0; j < bars.length; j++) {
              const [ba, by, bs] = bars[j]
              if (
                (j !== bar_ || barAt > 0.8) &&
                abs(a + 0.2 - ba) < 0.9 &&
                abs(s - bs) < 1.7 &&
                y + 2.3 - by > -1.05 &&
                y + 2.3 - by < 1.9 &&
                vy < 5
              ) {
                const t = Math.asin(clamp((a - ba) / 2.3, -0.9, 0.9))
                hang = {
                  i: j,
                  t,
                  w: max(3.3, va / 2.3),
                  // How far off the bar they were, gone in a moment.
                  da: a - ba - 2.3 * sin(t),
                  dy: y - by + 2.3 * cos(t),
                }
                flip = flips = 0
                w.sound("grab")
                break
              }
            }
        }
      }
      function spray(ink: number, up1: number) {
        const [x, z] = road.at(a, s)
        bits.add(
          x,
          y + 0.1,
          z,
          any(-2, 2),
          any(0.4, up1),
          any(-2, 2),
          ink,
          any(0.07, 0.14),
          0.5,
        )
      }
      // Close to a hard landing, the same button is a roll.
      const under1 = !ground ? stood(time) : null,
        soon = !!under1 && vy < -9 && y - crest(under1, a) < 5 && !flips
      if (k.hits2 && on) {
        if (ground && !grind && (va > 3 || k.y > 0.2)) {
          if (slide <= 0) w.sound("skid")
          slide = 0.72
          va = max(va, top_ * 1.12)
        } else if (soon) tuck = 1
        else if (
          !ground &&
          !wall &&
          !zip &&
          !hang &&
          !climb &&
          flips < 2 &&
          flip >= (flips - 0.3) * PI * 2
        ) {
          if (!flips)
            turn =
              abs(kx) > 0.55 && abs(kx) > ky
                ? "side"
                : ky < -0.3
                  ? "back"
                  : "front"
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
      curds.forEach((c, i) => {
        if (got.has(i) || abs(a - c[0]) > 1.2) return
        if (hypot(a - c[0], s - c[2]) < 1.1 && abs(y + 1 - c[1]) < 1.7) {
          got.add(i)
          picked++
          score += 4
          w.sound("coin")
        }
      })
      for (let i = gate + 1; i < plan.gates.length; i++) {
        if (!(a > plan.gates[i][0] - 0.8 && ground && on)) break
        gate = i
        left = min(plan.ever ? max(9, 24 - i) : 75, left + allow(i))
        // One back for every five, and never more than three.
        if (plan.ever && i % 5 === 0 && hearts < 3) hearts++
        if (i === plan.gates.length - 1) {
          done = dt
          w.shout(clock.toFixed(1) + " seconds")
          w.sound("roar")
          const [x, z] = road.at(a, s)
          cheer(bits, x, y + 2, z, 60)
          finish(true)
        } else {
          w.shout(plan.ever ? floor(a) + " metres" : "Checkpoint")
          w.sound("found")
        }
      }
      if (done) done += dt
      // Out of reach of everything, whatever is down there.
      const [gx, gz] = road.at(a, s),
        lowest = plan.wet
          ? -0.3
          : max(e.height(gx, gz) + 0.1, min(...near3(blocks, a)) - 9)
      if (y < lowest && on) {
        lost = 0.5
        falls++
        left -= plan.ever ? 1.5 : 3
        if (plan.ever && --hearts <= 0) left = 0
        for (let j = 0; j < 26; j++)
          bits.add(
            gx,
            max(0, y) + 0.1,
            gz,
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
      seen.a = a
      seen.s = s
      // Where they were, eight times a second, for next time.
      if (going && on && clock >= stamp && track.length < 4500) {
        stamp += 0.125
        track.push(round(a * 20), round(s * 20), round((y - base) * 20))
      }
      // ------------------------------------------------------------- drawing
      up.forEach((v, i) => {
        if (!v) return
        const b = blocks[i],
          g = b.gone ?? 0
        if (b.kind === "spin") {
          const m = (b.a0 + b.a1) / 2,
            [x, z] = road.at(m, b.s)
          // Its own right is the course's right when it points across.
          arms
            .get(i)
            ?.at(x, b.top + ARM_Y, z, road.yaw(m) + PI - swung(b, time))
        }
        for (const q of v) {
          if (q.still) continue
          const [x, z] = road.at(q.a, at(b, time)),
            drop = g > 0.75 ? (g - 0.75) ** 2 * 9 : 0
          q.prop.at(
            x + (g && g < 0.75 ? sin(time * 60) * 0.05 : 0),
            b.top - drop,
            z,
            road.yaw(q.a),
            0,
            drop * 0.05,
          )
        }
      })
      const v = hypot(va, vs)
      if (v > 0.6 && !dazed) {
        const to = Math.atan2(vs, va)
        yaw = ease(yaw, abs(va) < 0.5 && va < 0 ? yaw : to, 12, dt)
      }
      beat += v * dt * 1.65
      stride(p, beat, ground ? min(1.9, v / 4.6) : 0, time)
      const [x, z] = road.at(a, s),
        way = road.yaw(a)
      p.x = x
      p.z = z
      p.y = y + (ground ? bob(beat, v / 5) : 0)
      p.yaw = way - yaw
      p.flex = ground && v > 3 ? 1.2 : -1
      const floor_ = stood(time)
      p.floor = floor_ ? crest(floor_, a) : y - 3
      // Turned about the middle, not the feet.
      const spin = (by: number, sideways = false) => {
        if (sideways) {
          p.roll = by
          p.x -= sin(by) * cos(p.yaw) * -0.95
          p.z -= sin(by) * sin(p.yaw) * 0.95
        } else {
          p.pitch = by
          p.x -= sin(by) * sin(p.yaw) * 0.95
          p.z -= sin(by) * cos(p.yaw) * 0.95
        }
        p.y += (1 - cos(by)) * 0.95
        p.swing[4] = p.swing[5] = 1.7
        p.swing[2] = p.swing[3] = 1.1
      }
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
      } else if (hang) {
        const c = hang as { t: number; w: number }
        p.yaw = way
        p.pitch = -c.t
        p.swing[2] = p.swing[3] = 3.05
        p.swing[4] = p.swing[5] = clamp(c.w * 0.22, -0.5, 0.9)
      } else if (grind) {
        p.yaw = way - PI / 2
        p.roll = sin(time * 5) * 0.07
        p.swing[4] = 0.4
        p.swing[5] = -0.4
        p.swing[2] = p.swing[3] = 0
        p.side[2] = -1.2 + sin(time * 5) * 0.2
        p.side[3] = 1.2 + sin(time * 5) * 0.2
        p.side[4] = -0.3
        p.side[5] = 0.3
        spray(0xffe06a, 2)
      } else if (rolled > 0) {
        spin((1 - rolled / 0.5) * PI * 2)
        p.y -= 0.55 * sin((rolled / 0.5) * PI)
      } else if (slide > 0 && ground) {
        p.pitch = -1.05
        p.y += 0.1
        p.swing[4] = 0.5
        p.swing[5] = 1.1
        p.swing[2] = -0.5
        p.swing[3] = 1.4
      } else if (wall) {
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
        if (long_) {
          p.pitch = -0.35 * q
          p.swing[4] = p.swing[5] = 1.3 * q
        }
        if (lift_ > 0) {
          p.side[2] = -1.4
          p.side[3] = 1.4
          p.side[4] = -0.4
          p.side[5] = 0.4
          p.pitch = 0.5
        }
        if (flip && flips)
          spin(
            turn === "back"
              ? -flip
              : turn === "side"
                ? flip * Math.sign(kx || 1)
                : flip,
            turn === "side",
          )
      } else if (dazed > 0.05) {
        p.pitch = 0.7
        p.swing[2] = p.swing[3] = 1.3
      }
      if (done) p.swing[2] = p.swing[3] = 2.9
      me.pose(p)
      if (flow > 2.5 && v > 6 && Math.random() < dt * 26)
        spray(flow > 4 ? 0xffd04a : 0x7addd6, 1)
      if (rival) {
        // The best run so far, a little see-through and always in a hurry.
        const n = clock / 0.125,
          i = min(old.length / 3 - 2, floor(n)),
          t = min(1, n - i),
          g = (j: number) => mix(old[i * 3 + j], old[i * 3 + 3 + j], t) / 20,
          ga = g(0),
          [u, q] = road.at(ga, g(1)),
          gone = (old[i * 3 + 3] - old[i * 3]) / 20 / 0.125,
          rise = (old[i * 3 + 5] - old[i * 3 + 2]) / 20
        stride(q_, n * 1.7, abs(rise) > 0.12 ? 0 : min(1.9, gone / 4.6), time)
        q_.x = u
        q_.z = q
        q_.y = g(2) + base
        q_.yaw = road.yaw(ga)
        q_.frost = 0.85
        q_.floor = q_.y - 3
        // Out of the way when it would only be in the picture.
        const far = abs(ga - a)
        q_.size = far < 1.6 || far > 70 ? 0.001 : 0.82
        rival.pose(q_)
      }
      bits.draw(dt, -1e9, (put) => {
        curds.forEach((c, i) => {
          if (got.has(i) || c[0] < a - 12 || c[0] > a + 60) return
          const [u, q] = road.at(c[0], c[2])
          put(u, c[1] + sin(time * 3 + i) * 0.1, q, 0.42, 0xffc53a, 0.8)
        })
        for (const b of blocks) {
          if (b.kind !== "fan" || b.a1 < a - 10 || b.a0 > a + 60) continue
          for (let j = 0; j < 34; j++) {
            const t = (time * 0.8 + j * 0.37) % 1,
              [u, q] = road.at(
                mix(b.a0, b.a1, (j * 0.618) % 1),
                b.s + (((j * 0.387) % 1) - 0.5) * b.w,
              )
            put(u, b.top - b.h * (1 - t), q, 0.1 + t * 0.08, 0xc8fff8, 0.8)
          }
        }
        for (let i = gate + 1; i < min(gate + 3, plan.gates.length); i++) {
          const g = plan.gates[i]
          if (g[0] > a + 90) break
          const gy =
              (blocks.find((b) => solid(b) && g[0] >= b.a0 && g[0] <= b.a1)
                ?.top ?? g[1] + lie(g[0])) + 0.1,
            last = i === plan.gates.length - 1
          for (let j = 0; j < 13; j++) {
            const t = (j / 12) * PI,
              [u, q] = road.at(g[0], g[2] + cos(t) * 1.9)
            put(u, gy + sin(t) * 3.2, q, 0.2, last ? 0xffd04a : 0x7addd6, 1)
          }
        }
        plan.lines.forEach((l) => {
          if (l.to[0] < a - 20 || l.from[0] > a + 70) return
          for (let j = 0; j <= 40; j++) {
            const t = j / 40,
              [u, q] = road.at(
                mix(l.from[0], l.to[0], t),
                mix(l.from[2], l.to[2], t),
              )
            put(
              u,
              mix(l.from[1] + lie(l.from[0]), l.to[1] + lie(l.to[0]), t),
              q,
              0.09,
              0xfff6ec,
              0.7,
            )
          }
        })
      })
      const slim = k.aspect < 1,
        // Outside the bend, so a tower is never in the way.
        bow = plan.hung ? 2.6 : 0,
        [ex, ez] = road.at(a - (slim ? 8.6 : 7.4), s * 0.72 + bow),
        [lx, lz] = road.at(a + 7, s * 0.8 + bow * 0.2)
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
      f.fov = ease(f.fov, 52 + v * 0.7 + flow * 0.8, 3, dt)
      f.big = plan.ever ? floor(a) + " m" : clock.toFixed(1)
      f.small = `${going ? ceil(max(0, left)) + " s left" : plan.name}${plan.ever ? ` · ${"♥".repeat(max(0, hearts))}${"♡".repeat(max(0, 3 - hearts))}` : ""}${flow >= 0.5 ? ` · flow ×${(1 + flow).toFixed(1)}` : ""}`
      f.bar = plan.ever ? clamp(flow / 5) : clamp(a / plan.long)
      f.lo = f.hi = 0
      f.main = on ? (wall ? "Kick off" : zip || hang ? "Let go" : "Jump") : ""
      f.second =
        !on || grind || hang || zip
          ? ""
          : ground
            ? "Slide"
            : soon
              ? "Roll"
              : "Flip"
      return f
    },
    drop() {
      e.empty(null)
      seen.plan = null
      kit.drop()
    },
  }
}
// How high the nearest things to stand on are.
const near3 = (blocks: Block[], a: number) => {
  const out: number[] = []
  for (const b of blocks)
    if (solid(b) && b.kind !== "wall" && b.a1 > a - 14 && b.a0 < a + 14)
      out.push(min(b.top, b.end ?? b.top))
  return out.length ? out : [-1e9]
}
