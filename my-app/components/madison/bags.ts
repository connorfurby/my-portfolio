import { edge, matched, saw, twisted } from "./ladder"
import type { Bit } from "./engine"
import { held } from "./kitroom"
import { beat, opponent } from "./rivals"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  frame,
  mix,
  posed,
  stride,
  wild,
  type Field,
  type Sport,
} from "./play"

// Bags on Library Mall. One for the board, three for the hole, and whatever
// both sides get cancels out. First to seven. Win, and somebody better steps up.
const { sin, cos, abs, min, max, PI, hypot, exp, sqrt } = Math
export const LINE: [number, number] = [-1247, -68]
// Moved before a game when it's played somewhere else.
let [X, Z] = LINE
const // The board, seen from the line: how far to its foot, how long and how wide.
  FOOT = 7.4,
  LONG = 1.22,
  WIDE = 0.61,
  LOW = 0.1,
  HIGH = 0.33,
  HOLE = FOOT + LONG - 0.23,
  RIM = 0.105,
  R = 0.085,
  G = 9.8,
  WIN = 7
export type Sack = {
  x: number
  y: number
  // Across, and whose it is.
  u: number
  vx: number
  vy: number
  vu: number
  mine: boolean
  at: "hand" | "air" | "board" | "in" | "off"
  turn: number
}
const top = (x: number) => mix(LOW, HIGH, clamp((x - FOOT) / LONG))
// One step for everything on the board or on its way to it.
export function slide(all: Sack[], dt: number, slick = 1) {
  let hit = ""
  for (const b of all) {
    if (b.at === "air") {
      b.vy -= G * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.u += b.vu * dt
      b.turn += dt * 5
      const over =
        b.x > FOOT - 0.02 && b.x < FOOT + LONG && abs(b.u) < WIDE / 2 + 0.03
      if (over && b.y < top(b.x) + 0.05 && b.vy < 0) {
        if (hypot(b.x - HOLE, b.u) < RIM) {
          b.at = "in"
          hit = "hole"
        } else {
          b.at = "board"
          b.vx *= 0.42
          b.vu *= 0.5
          b.vy = 0
          hit = "board"
        }
      } else if (b.y < 0.05) {
        b.at = "off"
        b.y = 0.05
        b.vx = b.vu = 0
        hit = "ground"
      }
    } else if (b.at === "board") {
      const v = hypot(b.vx, b.vu)
      if (v > 0.01) {
        const slow = min(v, 3.1 * slick * dt)
        b.vx -= (b.vx / v) * slow
        b.vu -= (b.vu / v) * slow
      }
      b.x += b.vx * dt
      b.u += b.vu * dt
      b.y = top(b.x) + 0.04
      // Too quick, and it skips straight over.
      if (hypot(b.x - HOLE, b.u) < RIM && hypot(b.vx, b.vu) < 1.7) {
        b.at = "in"
        hit = "hole"
      } else if (
        b.x > FOOT + LONG ||
        b.x < FOOT ||
        abs(b.u) > WIDE / 2 + 0.05
      ) {
        b.at = "air"
        b.vy = 0
        // Off the edge, and not straight back on.
        if (abs(b.u) > WIDE / 2) b.u += Math.sign(b.u) * 0.05
        else b.x += b.x < FOOT + 0.1 ? -0.05 : 0.05
      }
    }
  }
  // Bags shove bags.
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i],
        b = all[j]
      if (a.at !== "board" || b.at !== "board") continue
      const dx = b.x - a.x,
        du = b.u - a.u,
        d = hypot(dx, du) || 0.01
      if (d > R * 2) continue
      const nx = dx / d,
        nu = du / d,
        push = (R * 2 - d) / 2,
        v = (a.vx - b.vx) * nx + (a.vu - b.vu) * nu
      a.x -= nx * push
      a.u -= nu * push
      b.x += nx * push
      b.u += nu * push
      if (v > 0) {
        a.vx -= nx * v * 0.8
        a.vu -= nu * v * 0.8
        b.vx += nx * v * 0.8
        b.vu += nu * v * 0.8
      }
    }
  return hit
}
// How hard to throw so that it comes down `far` along.
const LIFT_ = 0.82
const speed = (far: number) => {
  const drop = 1 - top(far),
    c = cos(LIFT_)
  return sqrt((G * far * far) / (2 * c * c * (far * Math.tan(LIFT_) + drop)))
}
const flat = (bits: Bit[]) => bits
const board: Bit[] = flat([
  ...Array.from({ length: 12 }, (_, i): Bit => {
    const q = (i + 0.5) / 12
    return [
      0,
      mix(LOW, HIGH, q) - 0.05,
      q * LONG,
      WIDE,
      0.05,
      LONG / 12 + 0.01,
      i % 6 < 3 ? 0xc5203a : 0xd8324a,
      0.25,
    ]
  }),
  [0, 0, LONG - 0.06, WIDE, HIGH - 0.06, 0.06, 0x9a7a5c],
  [0, HIGH - 0.075, LONG - 0.23, 0.2, 0.045, 0.2, 0x140e24],
  [0, LOW + 0.03, 0.34, 0.34, 0.03, 0.06, 0xfff6ec, 0.5],
])
export function cornhole(w: Field): Sport {
  ;[X, Z] = w.spot ?? LINE
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(44),
    gy = max(g.low(X, Z) ?? -9, e.height(X, Z)) + 0.12,
    bits = kit.keep(dust(e, 120, 60)),
    me = kit.figure(w.body),
    him = opponent(kit, "bags", edge(1)),
    p = posed(0.9),
    // Throwing along +x, with the right hand towards +z.
    wx = (b: { x: number }) => X + b.x,
    sacks = Array.from({ length: 8 }, (_, i) =>
      kit.make(
        i % 2
          ? [
              [0, -0.035, 0, 0.16, 0.07, 0.16, 0x2f74c0, 0.35],
              [0, 0.03, 0, 0.06, 0.012, 0.06, 0xfff6ec, 0.4],
            ]
          : held("sacks"),
      ),
    )
  e.empty([X - 6, X + 11, Z - 4, Z + 4])
  kit.make(board).at(X + FOOT, gy, Z, PI / 2)
  let all: Sack[] = [],
    phase: "aim" | "power" | "fly" | "his" | "count" | "over" = "aim",
    t = 0,
    au = 0,
    power = 0,
    mine = 0,
    his = 0,
    wins = 0,
    score = 0,
    holes = 0,
    // Whose bag is next, out of eight.
    turn = 0,
    first = true,
    rounds = 0
  const lv = edge(1),
    skill = () => min(1, lv * 0.75 + wins * 0.16),
    wind = () => (twisted("wind") ? sin(t0 * 0.7) * 0.26 : 0),
    slick = twisted("slick") ? 0.55 : 1
  let t0 = 0
  const throw_ = (far: number, u: number, own: boolean) => {
      const v = speed(max(3, far)),
        time = far / (v * cos(LIFT_))
      all.push({
        x: 0,
        y: 1,
        u: own ? -0.6 : -1.7,
        vx: v * cos(LIFT_),
        vy: v * sin(LIFT_),
        vu: (u - (own ? -0.6 : -1.7)) / time,
        mine: own,
        at: "air",
        turn: 0,
      })
      w.sound("toss")
    },
    next = () => {
      t = 0
      au = power = 0
      if (turn >= 8) {
        phase = "count"
        return
      }
      phase = turn % 2 === (first ? 0 : 1) ? "aim" : "his"
    }
  const count = () => {
    const sum = (own: boolean) =>
        all.reduce(
          (a, b) =>
            a +
            (b.mine !== own ? 0 : b.at === "in" ? 3 : b.at === "board" ? 1 : 0),
          0,
        ),
      a = sum(true),
      b = sum(false)
    if (a > b) {
      mine += a - b
      score += a - b
      first = true
    } else if (b > a) {
      his += b - a
      first = false
    }
    saw(a >= b)
    w.shout(
      a === b
        ? "All square"
        : a > b
          ? `${a - b} to you`
          : `${b - a} to ${him.who.name}`,
      a < b,
    )
    w.sound(a > b ? "roar" : a < b ? "gasp" : "tap")
    if (a > b) cheer(bits, X + FOOT, gy + 1.4, Z, 26)
  }
  return {
    frame(dt, time) {
      t += dt
      t0 = time
      const sway = sin(time * 1.9) * 0.05 * (1 + lv * 1.2)
      if (phase === "aim") {
        au = clamp(au + k.x * dt * 0.5 + k.dx * 0.8, -0.5, 0.5)
        if (k.hits) {
          phase = "power"
          t = 0
          w.sound("tap")
        }
      } else if (phase === "power") {
        au = clamp(au + k.x * dt * 0.3 + k.dx * 0.5, -0.5, 0.5)
        const q = (t / (1.15 - lv * 0.35)) % 2
        power = q < 1 ? q : 2 - q
        if (k.lets && t > 0.08) {
          throw_(
            mix(4.6, 10.4, power) + wild() * 0.03,
            au + sway + wild() * 0.015,
            true,
          )
          phase = "fly"
          t = 0
        }
      } else if (phase === "his" && t > 0.9) {
        // He knows about the slide, and blocks when the hole is covered.
        const miss = mix(0.95, 0.1, skill() ** 0.7),
          block =
            all.some((b) => b.mine && b.at === "board") &&
            Math.random() < skill() * 0.3
        throw_(
          HOLE - (block ? 1 : slick < 1 ? 0.95 : 0.62) + wild() * miss * 1.3,
          wild() * miss * 0.45,
          false,
        )
        phase = "fly"
        t = 0
      }
      for (let i = 0; i < 4; i++) {
        all.forEach((b) => b.at === "air" && (b.vu += wind() * dt * 0.25))
        const hit = slide(all, dt / 4, slick)
        if (hit === "hole") {
          const b = all.filter((q) => q.at === "in").pop(),
            who = all[all.length - 1]
          w.sound("hole")
          if (who?.mine) holes++
          if (b)
            w.shout(who?.mine ? "In the hole!" : "They drained it", !who?.mine)
        } else if (hit) w.sound(hit === "board" ? "board" : "bounce")
      }
      if (
        phase === "fly" &&
        t > 1.3 &&
        !all.some(
          (b) =>
            b.at === "air" || (b.at === "board" && hypot(b.vx, b.vu) > 0.02),
        )
      ) {
        turn++
        next()
      }
      if (phase === "count" && t > 0.5 && all.length) {
        if (t - dt <= 0.5) count()
        if (t > 2.6) {
          all = []
          turn = 0
          rounds++
          // Twelve times round and it goes to whoever is ahead.
          if (mine >= WIN || his >= WIN || rounds >= 12) {
            rounds = 0
            if (mine > his) {
              beat(him.who)
              wins++
            }
            if (mine > his && wins < 7 && w.endless) {
              score += 10
              mine = his = 0
              him.be((wins + edge(1) * 7) / 7)
              w.shout(`Yours. ${him.who.name} is next`)
              w.sound("all")
              next()
            } else {
              if (mine > his) score += 25
              phase = "over"
              w.done({
                score: w.endless
                  ? score
                  : matched(
                      mine > his,
                      mine > his ? (mine - his) / WIN : mine / WIN,
                    ),
                text:
                  !w.endless && wins
                    ? "The next round’s on them. That’s only fair."
                    : wins >= 7
                      ? "You beat the cow. Nobody beats the cow."
                      : wins
                        ? "The next round’s on them. That’s only fair."
                        : "It’s the bags. Everybody agrees it was the bags.",
                rows: [
                  w.endless
                    ? ["Beaten", String(wins)]
                    : ["Final", `${mine}–${his}`],
                  ["In the hole", String(holes)],
                ],
              })
            }
          } else next()
        }
      }
      // ----------------------------------------------------------- drawing
      sacks.forEach((s, i) => {
        // Gold is yours and blue is his.
        const list = all.filter((b) => b.mine === (i % 2 === 0)),
          b = list[i >> 1]
        s.show(!!b && b.at !== "in")
        if (b)
          s.at(
            wx(b),
            gy + b.y,
            Z + b.u,
            PI / 2 + b.turn,
            b.at === "board" ? -0.19 : b.at === "air" ? b.turn : 0,
            0,
            1.25,
          )
      })
      const own = phase === "aim" || phase === "power",
        wound = phase === "power" ? power : 0,
        out_ = phase === "fly" && t < 0.6 ? 1 - t / 0.6 : 0,
        last = all[all.length - 1]
      stride(p, 0, 0, time)
      p.x = X - 0.1
      p.z = Z - 0.85
      p.y = p.floor = gy - 0.1
      p.yaw = PI / 2
      p.swing[3] = own ? -wound * 1.1 : last?.mine ? out_ * 1.7 : 0
      p.pitch = own ? wound * 0.12 : 0
      me.pose(p)
      stride(p, 0, 0, time + 3)
      p.x = X - 0.1
      p.z = Z - 2
      p.yaw = PI / 2
      p.swing[3] =
        phase === "his"
          ? -min(1, t / 0.8) * 1.1
          : last && !last.mine
            ? out_ * 1.7
            : 0
      him.pose(p)
      bits.draw(dt, gy + 0.03, (put) => {
        if (!own) return
        // Which way it is lined up, on the bricks.
        if (!twisted("dark"))
          for (let i = 1; i < 14; i++)
            put(
              X + i * 0.5,
              gy + 0.06,
              Z - 0.6 + ((au + sway + 0.6) * i * 0.5) / 8.2,
              0.07,
              0xffd04a,
              1,
            )
      })
      const tall = k.aspect < 1,
        near = phase === "fly" || phase === "count" ? 1 : 0
      aim(
        f,
        X + mix(tall ? -4.4 : -3.6, 5, near * 0.85),
        gy + mix(3.3, 2, near),
        Z + mix(0.55, 0.9, near),
        X + mix(6.2, HOLE, near),
        gy + mix(tall ? 0.1 : 0.7, 0.25, near),
        Z,
        1 - exp(-dt * 4),
      )
      f.big = `${mine}–${his}`
      const left = 4 - all.filter((b) => b.mine).length
      f.small = `${him.who.name} · ${left} ${left === 1 ? "bag" : "bags"} left`
      f.bar = phase === "power" ? power : -1
      // Short of the hole, so that it slides in.
      const good = (HOLE - (slick < 1 ? 0.95 : 0.62) - 4.6) / 5.8
      f.lo = twisted("dark") ? 0 : good - 0.05 + lv * 0.018
      f.hi = twisted("dark") ? 0 : good + 0.05 - lv * 0.018
      f.main = phase === "aim" ? "Hold" : phase === "power" ? "Let go" : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
void any
void max
