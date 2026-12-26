import { held } from "./kitroom"
import { edge, saw, twisted } from "./ladder"
import type { Bit } from "./engine"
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
  type Field,
  type Sport,
} from "./play"
import { PLACE } from "./rooms"

// Ten frames under Union South. Pick a line, pick an angle, let it go, and lean
// on it while it rolls. Scored the way the sheet on the wall says.
const { sin, cos, abs, min, max, PI, hypot, exp, floor } = Math
const [X, Y, Z] = PLACE,
  FOUL = -4.6,
  DECK = 10.2,
  PIN = 0.075,
  BALL = 0.15,
  GAP = 0.42
type Pin = {
  x: number
  z: number
  vx: number
  vz: number
  // How far over it is, and which way it went.
  fall: number
  way: number
  gone: boolean
}
export const rack = (): Pin[] =>
  [0, 1, 2, 3].flatMap((r) =>
    Array.from({ length: r + 1 }, (_, i) => ({
      x: (i - r / 2) * GAP,
      z: DECK + r * GAP * 0.87,
      vx: 0,
      vz: 0,
      fall: 0,
      way: 0,
      gone: false,
    })),
  )
export type Rock = { x: number; z: number; vx: number; vz: number }
// One small step of the ball and everything it has knocked about.
export function strike(b: Rock, pins: Pin[], dt: number, bend: number) {
  let hit = 0
  b.x += b.vx * dt
  b.z += b.vz * dt
  const gutter = abs(b.x) > 0.95
  if (gutter) {
    b.x = Math.sign(b.x) * 1.22
    b.vx = 0
  } else b.vx += bend * dt
  const knock = (p: Pin, dx: number, dz: number, v: number) => {
    const l = hypot(dx, dz) || 1
    p.vx += (dx / l) * v
    p.vz += (dz / l) * v
    if (!p.fall) {
      p.fall = 0.01
      p.way = Math.atan2(p.vx, p.vz)
      hit++
    }
  }
  for (const p of pins) {
    if (p.gone) continue
    const dx = p.x - b.x,
      dz = p.z - b.z,
      d = hypot(dx, dz)
    if (!gutter && d < BALL + PIN + 0.05 && p.fall < 0.6) {
      const v = (b.vx * dx + b.vz * dz) / (d || 1)
      if (v > 0) {
        knock(p, dx, dz, v * 1.02)
        b.vx -= (dx / (d || 1)) * v * 0.16
        b.vz -= (dz / (d || 1)) * v * 0.16
      }
    }
    if (!p.vx && !p.vz) continue
    p.x += p.vx * dt
    p.z += p.vz * dt
    p.vx *= 1 - dt * 2.4
    p.vz *= 1 - dt * 2.4
    if (p.z > DECK + 2.3) p.vz = -abs(p.vz) * 0.3
    if (abs(p.x) > 1.45) p.vx *= -0.35
    const v = hypot(p.vx, p.vz)
    if (v < 0.5) continue
    // A pin on its way down is as long as it is tall.
    for (const q of pins) {
      if (q === p || q.gone || q.fall) continue
      const ex = q.x - p.x,
        ez = q.z - p.z,
        l = hypot(ex, ez)
      if (l < 0.24 + min(1, p.fall) * 0.1 && p.vx * ex + p.vz * ez > 0) {
        knock(q, ex, ez, v * 0.72)
        p.vx *= 0.7
        p.vz *= 0.7
      }
    }
  }
  return hit
}
// The sheet: every ball so far, and what it comes to.
export function tally(balls: number[]) {
  let i = 0,
    sum = 0
  for (let n = 0; n < 10 && i < balls.length; n++) {
    const a = balls[i],
      b = balls[i + 1] ?? 0,
      c = balls[i + 2] ?? 0
    if (a === 10) {
      sum += 10 + b + c
      i++
    } else {
      sum += a + b + (a + b === 10 ? c : 0)
      i += 2
    }
  }
  return sum
}
const skittle: Bit[] = [
  [0, 0, 0, 0.13, 0.2, 0.13, 0xfff6ec, 0.35],
  [0, 0.12, 0, 0.17, 0.2, 0.17, 0xfff6ec, 0.35],
  [0, 0.32, 0, 0.1, 0.1, 0.1, 0xc5203a, 0.5],
  [0, 0.4, 0, 0.12, 0.16, 0.12, 0xfff6ec, 0.35],
]
export function tenPins(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(46),
    lv = edge(1),
    gy = Y + 0.1,
    ball = kit.make(held("bowl", BALL)),
    set = Array.from({ length: 10 }, () => kit.make(skittle)),
    bits = kit.keep(dust(e, 140, 60)),
    me = kit.figure(w.body),
    p = posed(0.9)
  f.room = true
  let pins = rack(),
    phase: "line" | "angle" | "power" | "roll" | "count" | "over" = "line",
    t = 0,
    x = 0,
    a = 0,
    power = 0,
    lean = 0,
    b: Rock = { x: 0, z: FOUL, vx: 0, vz: 0 },
    balls: number[] = [],
    // Frame, and which ball of it.
    n = 1,
    go = 1,
    before = 0,
    strikes = 0,
    spares = 0,
    row = 0,
    say = ""
  const down = () => pins.filter((q) => q.fall > 0).length,
    fresh = () => {
      pins = rack()
      before = 0
    },
    ready = () => {
      phase = "line"
      t = power = a = lean = 0
      b = { x: x, z: FOUL, vx: 0, vz: 0 }
    }
  const finish = () => {
    phase = "over"
    const score = tally(balls)
    w.done({
      score,
      text:
        score >= 200
          ? "The league has been asking who you are."
          : score >= 140
            ? "They let you pick the music."
            : score >= 90
              ? "Better than the shoes would suggest."
              : "The gutters had a wonderful night.",
      rows: [
        ["Strikes", String(strikes)],
        ["Spares", String(spares)],
      ],
    })
  }
  // The end of a ball: what it was, and whose turn the pins are.
  const settle = () => {
    const got = down() - before,
      all = down() === 10
    balls = [...balls, got]
    saw(got > 5 || all)
    if (all && go === 1) {
      strikes++
      row++
      say = row > 2 ? "Turkey!" : row > 1 ? "Two in a row!" : "Strike!"
    } else if (all) {
      spares++
      row = 0
      say = "Spare!"
    } else {
      if (go > 1 || got < 10) row = 0
      say = got ? `${got} down` : "Gutter"
    }
    w.shout(say, !got)
    w.sound(all ? "roar" : got ? "everyone" : "gasp")
    if (all) cheer(bits, X, gy + 1.4, Z + DECK - 1, 40)
    phase = "count"
    t = 0
  }
  const onward = () => {
    const all = down() === 10,
      // The tenth has a third ball in it for a strike or a spare.
      last = n === 10,
      bonus = last && go < 3 && (all || (go === 2 && balls.slice(-2)[0] === 10))
    if (last ? !(go === 1 || bonus) : go === 2 || all) {
      if (last) return finish()
      n++
      go = 1
      fresh()
    } else {
      go++
      if (all) fresh()
      else {
        pins.forEach((q) => (q.gone = q.gone || q.fall > 0))
        before = down()
      }
    }
    ready()
  }
  return {
    frame(dt, time) {
      t += dt
      if (phase === "line") {
        x = clamp(x + k.x * dt * 0.9 + k.dx * 1.6, -0.75, 0.75)
        b.x = x
        if (k.hits) {
          phase = "angle"
          t = 0
          w.sound("tap")
        }
      } else if (phase === "angle") {
        a = sin(t * (1.7 + lv * 1.3)) * 0.105
        if (k.hits) {
          phase = "power"
          t = 0
          w.sound("tap")
        }
      } else if (phase === "power") {
        const q = (t / (1.05 - lv * 0.3)) % 2
        power = q < 1 ? q : 2 - q
        if ((k.lets && t > 0.1) || t > 6) {
          phase = "roll"
          t = 0
          // Overcooked, and it goes where it likes.
          const v = mix(6, 13, min(power, 0.92)),
            wild_ = power > 0.92 ? any(-0.05, 0.05) : 0
          b = { x, z: FOUL, vx: sin(a + wild_) * v, vz: cos(a + wild_) * v }
          w.sound("toss")
        }
      } else if (phase === "roll") {
        // Leaning on it only counts for so much, and less on fresh oil.
        lean += (k.x - lean) * (1 - exp(-dt * 5))
        const oil = twisted("slick") && b.z < 3 ? 0.15 : 1,
          bend = -lean * (1.5 - lv * 0.5) * oil
        for (let i = 0; i < 8; i++)
          if (strike(b, pins, dt / 8, b.z < DECK - 0.3 ? bend : 0)) {
            w.sound("crash")
            for (let j = 0; j < 5; j++)
              bits.add(
                X + b.x,
                gy + 0.3,
                Z + b.z,
                any(-3, 3),
                any(1, 4),
                any(0, 4),
                0xfff6ec,
                0.07,
                0.5,
              )
          }
        if (b.z > DECK + 2.2) {
          b.vz = 0
          b.z = 99
        }
        pins.forEach((q) => q.fall && (q.fall = min(1, q.fall + dt * 4.5)))
        const busy = pins.some((q) => !q.gone && hypot(q.vx, q.vz) > 0.35)
        if ((b.z > 50 && !busy && t > 1.6) || t > 6) settle()
      } else if (phase === "count" && t > 1.5) onward()
      // ----------------------------------------------------------- drawing
      const own = phase === "line" || phase === "angle" || phase === "power",
        wound = phase === "power" ? power : 0,
        after = phase === "roll" ? max(0, 1 - t * 1.6) : 0
      stride(p, 0, 0, time)
      p.x = X + x - 0.32
      p.z = Z + FOUL - 0.35
      p.y = p.floor = Y
      p.yaw = 0
      p.pitch = 0.16 + wound * 0.18
      p.swing[2] = -wound * 1.6 + after * 1.9
      p.swing[4] = after * -0.6
      me.pose(p)
      ball.show(b.z < 50)
      if (own)
        ball.at(X + x, gy + BALL + wound * 0.35, Z + FOUL - wound * 0.5, 0, 0)
      else
        ball.at(
          X + b.x,
          gy + (abs(b.x) > 1 ? 0.06 : BALL),
          Z + b.z,
          0,
          t * b.vz * 3,
          0,
        )
      set.forEach((s, i) => {
        const q = pins[i]
        s.show(!q.gone)
        if (!q.gone)
          s.at(
            X + q.x,
            gy + q.fall * 0.06,
            Z + q.z,
            q.way,
            (q.fall * PI) / 2,
            0,
          )
      })
      bits.draw(dt, gy, (put) => {
        if (!own) return
        const show = twisted("dark") ? 4 : 13
        for (let i = 1; i < show; i++)
          put(
            X + x + sin(phase === "line" ? 0 : a) * i * 0.7,
            gy + 0.03,
            Z + FOUL + i * 0.7,
            0.05,
            phase === "line" ? 0xfff6ec : 0xffd04a,
            1,
          )
      })
      const tall = k.aspect < 1,
        far = phase === "roll" || phase === "count" ? 1 : 0,
        ride = far ? min(b.z, DECK - 5.2) : FOUL
      aim(
        f,
        X + (far ? 0.3 : x * 0.5 + 0.5),
        Y + mix(2.75, 1.75, far),
        Z + max(FOUL - (tall ? 3.6 : 3), ride - (tall ? 3.4 : 2.6)),
        X + (far ? 0 : x * 0.3),
        Y + 0.5,
        Z + (far ? DECK + 0.4 : 5),
        1 - exp(-dt * 5),
      )
      f.big = String(tally(balls))
      f.small = `Frame ${n} of 10 · ${phase === "count" ? say : go === 1 ? "First ball" : 10 - before + " standing"}`
      f.bar = phase === "power" ? power : -1
      f.lo = 0.66
      f.hi = 0.92
      f.main =
        phase === "line"
          ? "Stand here"
          : phase === "angle"
            ? "This way"
            : phase === "power"
              ? "Let go"
              : ""
      return f
    },
    drop: () => kit.drop(),
  }
}
void floor
