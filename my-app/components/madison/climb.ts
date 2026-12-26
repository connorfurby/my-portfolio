import { edge, saw, twisted } from "./ladder"
import { scarp, tall } from "./bakke"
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
  type Field,
  type P2,
  type Sport,
} from "./play"
import { skill } from "./training"

// Mt. Mendota, on the wall it is built on. Lean toward a hold, coil up, and let go
// with just enough to get there. Tapping gets nobody anywhere. Up one line, down on the rope, and
// over to a harder one.
const { sin, min, max, abs, PI, hypot, exp, floor } = Math
const FOOT = tall(10.62),
  TOP = tall(19.1),
  // Either side of the banner across the middle.
  sides: P2[] = [
    [-3014.6, -3007],
    [-2993.2, -2986.4],
  ]
export const REACH = 1.72
export type Hold = {
  x: number
  y: number
  z: number
  kind: 0 | 1 | 2
  at: number
}
// A way up that can always be climbed, with a few holds beside it that may not
// be worth the trouble. Kinds: ordinary, a jug to rest on, and one that is loose.
export function set(n: number): Hold[] {
  const [a, b] = sides[floor(n) % 2],
    hard = 1 - exp(-n / 5),
    all: Hold[] = [],
    put = (x: number, y: number, kind: 0 | 1 | 2) =>
      all.push({ x, y, z: scarp(x, y) + 0.12, kind, at: 0 })
  let x = mix(a, b, any(0.35, 0.65)),
    y = FOOT + 1.3,
    i = 0
  put(x, y, 1)
  while (y < TOP - 0.1) {
    const dy = min(TOP - y, any(0.55, 0.85 + hard * 0.35)),
      room =
        Math.sqrt(max(0, (REACH - 0.12) ** 2 - dy * dy)) * mix(0.75, 1, hard)
    x = clamp(x + any(-room, room), a, b)
    y += dy
    i++
    put(
      x,
      y,
      y >= TOP - 0.1 || i % 4 === 0 ? 1 : Math.random() < hard * 0.5 ? 2 : 0,
    )
    if (Math.random() < 0.6)
      put(
        clamp(x + any(0.7, 1.3) * (x > (a + b) / 2 ? -1 : 1), a, b),
        y - any(0.1, 0.5),
        Math.random() < 0.25 ? 1 : 2,
      )
  }
  return all
}
// The one they mean: near the way they are leaning, and up if they aren't.
export function meant(all: Hold[], at: Hold, sx: number, sy: number) {
  const l = hypot(sx, sy),
    ux = l > 0.25 ? sx / l : 0,
    uy = l > 0.25 ? sy / l : 1
  let best: Hold | null = null,
    most = 0.15
  for (const h of all) {
    const dx = h.x - at.x,
      dy = h.y - at.y,
      far = hypot(dx, dy)
    if (h === at || h.at >= 1 || far > REACH || far < 0.05) continue
    const v =
      ((dx * ux + dy * uy) / far) * (0.6 + 0.4 * (far / REACH)) + dy * 0.12
    if (v > most) {
      most = v
      best = h
    }
  }
  return best
}
const inks = [0x4f8ae0, 0x4fce72, 0xff8a3a]
export function mendota(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(48)
  f.room = true
  // What the finger boards were for.
  const hold = [1, 0.88, 0.76, 0.62][skill("hands")]
  e.empty([-3018, -2984, -299, -286])
  const me = kit.figure(w.body),
    bits = kit.keep(dust(e, 120, 130)),
    rope = kit.keep(e.swarm(70)),
    bell = kit.make([
      [0, 0, 0, 0.34, 0.3, 0.34, 0xffd04a, 0.6],
      [0, 0.3, 0, 0.2, 0.12, 0.2, 0xffd04a, 0.6],
      [0, -0.12, 0, 0.1, 0.12, 0.1, 0x6a4434],
    ]),
    p = posed(0.8)
  let phase: "climb" | "fall" | "top" | "over" = "climb",
    t = 0,
    route = 0,
    base = 0,
    tops = 0,
    feet = 0,
    high = 0,
    bonus = 0,
    falls = 0,
    grip = 1,
    flow = 0,
    long = 0,
    since = 9,
    swing = 1,
    side = 1,
    chalked = false,
    // How much of a jump is in the legs, or -1, and which hold it's for.
    coil = -1,
    goal: Hold | null = null,
    holds: Hold[] = [],
    at: Hold,
    from: Hold,
    x = 0,
    y = 0,
    z = 0,
    vy = 0
  const start = () => {
    phase = "climb"
    t = 0
    at = from = holds[0]
    holds.forEach((h) => (h.at = 0))
    grip = 1
    flow = 0
    since = 9
    swing = 1
    chalked = false
    high = at.y
    coil = -1
    goal = null
  }
  const next = () => {
    base = edge(9)
    holds = set(route + base)
    start()
    const last = holds.filter((h) => h.y >= TOP - 0.11)[0]
    bell.at(last.x, last.y + 0.75, last.z)
    w.shout(route ? `Route ${route + 1}. Harder` : "On belay")
  }
  next()
  const reach = (h: Hold) => {
    from = at
    side = h.x < at.x ? -1 : 1
    at = h
    swing = 0
    flow = since < 1.5 ? flow + 1 : 0
    long = max(long, flow)
    if (flow > 1) bonus += min(6, flow)
    grip = min(1, grip + (h.kind === 1 ? 0.3 : 0.1) + min(6, flow) * 0.012)
    since = 0
    chalked = false
    w.sound(h.kind === 1 ? "coin" : "tick")
    if (h.y > high) {
      feet += (h.y - high) * 3.28
      high = h.y
    }
    if (h.y >= TOP - 0.11) {
      phase = "top"
      t = 0
      tops++
      saw(true, 4)
      const got = 25 + min(6, route) * 5
      bonus += got
      w.shout(`Topped out +${got}`)
      w.sound("toll")
      cheer(bits, h.x, h.y + 0.5, h.z + 0.6, 46)
    }
  }
  const drop = (why: string) => {
    phase = "fall"
    t = 0
    vy = 0
    falls++
    saw(false, 1.5)
    w.shout(why, true)
    w.sound("gasp")
  }
  const most = twisted("one") ? 1 : 3,
    // The further it is, the longer it takes to coil up for it, and going up costs
    // more than going across.
    need = (h: Hold) =>
      clamp(
        0.26 +
          (hypot(h.x - at.x, h.y - at.y) / REACH) * 0.56 +
          max(0, h.y - at.y) * 0.1,
        0.3,
        0.98,
      ),
    coiling = mix(0.95, 0.62, edge(1)),
    tight = mix(0.18, 0.085, edge(1)) * (twisted("small") ? 0.7 : 1)
  const total = () => floor(feet + bonus)
  return {
    frame(dt, time) {
      t += dt
      since += dt
      let aimed: Hold | null = null
      if (phase === "climb") {
        aimed = goal ?? meant(holds, at, k.x, k.y)
        const settled = since > 0.32
        if (k.hits && coil < 0) {
          if (!settled) {
            // Both hands were still moving.
            grip -= 0.16
            flow = 0
            w.shout("Get set first", true)
            w.sound("thud")
          } else if (aimed) {
            goal = aimed
            coil = 0
          } else {
            w.shout("Nothing there", true)
            w.sound("thud")
          }
        }
        if (coil >= 0 && goal) {
          coil = min(1.25, coil + dt / coiling)
          const want = need(goal)
          if (!k.main || coil >= 1.25) {
            const off = coil - want,
              to = goal
            goal = null
            coil = -1
            if (abs(off) < tight) {
              if (abs(off) < tight * 0.4) {
                bonus += 2
                grip = min(1, grip + 0.06)
              } else flow = min(flow, 2)
              reach(to)
            } else {
              // Slaps at it, and comes back to where they were.
              grip -= mix(0.16, 0.26, edge(1))
              flow = 0
              since = 0
              w.shout(off < 0 ? "Short" : "Too far", true)
              w.sound("thud")
            }
          }
        }
        if (k.hits2 && phase === "climb") {
          // One shake-out a hold, and only where there is something to hold.
          if (at.kind === 1 && !chalked) {
            chalked = true
            grip = min(1, grip + 0.45)
            w.shout("Chalked up")
            w.sound("chalk")
            for (let i = 0; i < 16; i++)
              bits.add(
                x,
                y + 1.6,
                z + 0.3,
                any(-1, 1),
                any(0, 1.4),
                any(0, 1),
                0xfff6ec,
                0.1,
                0.8,
                1,
              )
          } else
            w.shout(at.kind === 1 ? "Keep moving" : "Not on that one", true)
        }
      }
      if (phase === "climb" && at !== holds[0]) {
        grip -=
          dt *
          (0.075 + 0.2 * (1 - exp(-(route + edge(12)) / 5))) *
          hold *
          (twisted("heavy") ? 1.25 : 1)
        if (at.kind === 2) {
          at.at = min(1, at.at + dt / 1.7)
          if (at.at >= 1) drop("It came off")
        }
      }
      if (grip <= 0 && phase === "climb") drop("Pumped out")
      if (phase === "fall") {
        // The rope takes it, and stretches.
        if (t < 0.55) {
          vy -= 9.8 * dt
          y += vy * dt
        } else y = ease(y, FOOT, 1.6, dt)
        if (y < FOOT) y = FOOT
        if (t > 2.1) {
          if (falls >= most) {
            phase = "over"
            t = 0
            w.done({
              score: total(),
              text:
                tops > 5
                  ? "The route setters are taking notes."
                  : tops > 2
                    ? "Your forearms will hear about this tomorrow."
                    : tops
                      ? "Rang the bell. It counts."
                      : "The mat is deep for a reason.",
              rows: [
                ["Feet climbed", String(floor(feet))],
                ["Bells rung", String(tops)],
                ["Best flow", String(long)],
              ],
            })
          } else start()
        }
      }
      if (phase === "top" && t > 1.5) {
        route++
        next()
      }
      if (coil > 0.8) grip -= dt * 0.1
      swing = min(1, swing + dt * 5.5)
      const q = swing * swing * (3 - 2 * swing)
      if (phase === "climb" || phase === "top") {
        const hx = mix(from.x, at.x, q),
          hy = mix(from.y, at.y, q) + sin(q * PI) * 0.12,
          hz = max(from.z, at.z, scarp(hx, max(FOOT, hy - 1)) + 0.1)
        x = ease(x || hx, hx - side * 0.24, 14, dt)
        y = ease(y || hy - 2, max(FOOT, hy - 2.02), 14, dt)
        z = ease(z || hz, hz + 0.34, 12, dt)
      }
      const hang = phase === "fall",
        near = grip < 0.3 && phase === "climb",
        shake = near ? sin(time * 38) * 0.05 : 0
      p.x = x + shake * 0.4
      p.y = y
      p.z = z
      p.yaw = PI + (hang ? sin(t * 3) * 0.5 : 0)
      p.pitch = hang ? -0.3 : -0.04
      p.roll = (1 - q) * side * 0.22 + sin(time * 1.6) * 0.03
      p.swing[2] = hang ? 2.2 : side < 0 ? 2.95 : 2.2 + q * 0.4
      p.swing[3] = hang ? 2.2 : side < 0 ? 2.2 + q * 0.4 : 2.95
      p.side[2] = side < 0 ? 0 : -0.35
      p.side[3] = side < 0 ? 0.35 : 0
      p.swing[4] = hang ? 0.9 : 0.7 + sin(q * PI) * 0.6 + shake
      p.swing[5] = hang ? 0.6 : 0.4 - sin(q * PI) * 0.3 - shake
      p.side[4] = -0.22
      p.side[5] = 0.22
      if (phase === "top")
        p.swing[side < 0 ? 3 : 2] = 2.9 + sin(time * 16) * 0.3
      p.floor = FOOT
      me.pose(p)
      // Up to the anchor.
      let n = 0
      for (let i = 0; i < 60; i++) {
        const u = y + 1 + i * 0.16
        if (u > TOP + 1.4) break
        rope.set(n++, x, u, z + 0.22, 0.05, 0xffd04a, 0.4)
      }
      rope.draw(n)
      bits.draw(dt, FOOT, (put) => {
        holds.forEach((h) => {
          if (h.at >= 1) return
          const lit = h === aimed,
            j = h.at ? sin(time * 50) * h.at * 0.05 : 0,
            near_ =
              phase === "climb" &&
              h !== at &&
              (h.x - at.x) ** 2 + (h.y - at.y) ** 2 < REACH * REACH,
            s =
              (h.kind === 1 ? 0.38 : 0.29) *
              (near_ ? 1 + sin(time * 7) * 0.1 : 0.85)
          put(
            h.x + j,
            h.y,
            h.z,
            s,
            lit ? 0xfff6ec : inks[h.kind],
            lit || near_ ? 1 : 0.35,
          )
          if (lit) {
            // The corners close in on it, and meet it when it's time.
            const r = goal
              ? 0.24 + abs(need(h) - coil) * 1.5
              : 0.3 + sin(time * 9) * 0.04
            for (let i = 0; i < 4; i++)
              put(
                h.x + (i % 2 ? r : -r),
                h.y + (i > 1 ? r : -r),
                h.z + 0.16,
                0.09,
                0xffd04a,
                1,
              )
          }
        })
      })
      const slim = k.aspect < 1,
        mid =
          (sides[floor(route + base) % 2][0] +
            sides[floor(route + base) % 2][1]) /
          2
      aim(
        f,
        mix(mid, x, 0.55),
        max(FOOT + 2.2, y + 1.6),
        -298 + (slim ? 9.6 : 8.2),
        mix(mid, x, 0.8),
        y + 2.1,
        -297,
        1 - exp(-dt * 5),
      )
      f.score = total()
      f.big = String(total())
      f.small = `Route ${route + 1} · ${"●".repeat(max(0, most - falls))}${"○".repeat(min(most, falls))}${goal ? ` · Grip ${floor(clamp(grip) * 100)}%` : ""}${flow > 1 ? ` · Flow ${flow}` : ""}`
      // The bar is grip while they hang there, and the jump while they coil.
      if (goal && phase === "climb") {
        const want = need(goal)
        f.bar = min(1, coil)
        f.lo = want - tight
        f.hi = min(1, want + tight)
      } else {
        f.bar = phase === "climb" ? clamp(grip) : -1
        f.lo = 0.3
        f.hi = 1
      }
      f.main = phase === "climb" ? (goal ? "Let go" : "Hold") : ""
      f.second =
        phase === "climb" && at.kind === 1 && !chalked ? "Chalk up" : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
