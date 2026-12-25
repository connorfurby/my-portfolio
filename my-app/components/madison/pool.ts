import { edge, matched, twisted } from "./ladder"
import type { Bit } from "./engine"
import { outfit, person } from "./figures"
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
  stride,
  wrap,
  type Field,
  type Sport,
} from "./play"
import { PLACE } from "./rooms"

// Eight ball on the house table. The balls really do roll into each other, so
// what the dotted line says is what happens, if you hit it straight.
const { sin, cos, abs, min, max, hypot, atan2, sqrt, exp } = Math
const [X0, Y0, Z0] = PLACE,
  X = X0 + 5.2,
  Y = Y0 + 1.37,
  Z = Z0 - 1.4
export const W = 1.32,
  L = 2.64,
  R = 0.085
const MOUTH = 0.185,
  HARD = 6.8
export type Ball = {
  n: number
  x: number
  z: number
  vx: number
  vz: number
  in: boolean
  drop: number
}
const holes: [number, number][] = [-1, 0, 1].flatMap((b) =>
  [-1, 1].map((a): [number, number] => [
    a * (W + (b ? 0.03 : 0.09)),
    b * (L + 0.03),
  ]),
)
// The rack: the eight in the middle, and one of each at the back corners.
export const racked = (): Ball[] => {
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 15, 7],
    out: Ball[] = [
      { n: 0, x: 0, z: -L * 0.5, vx: 0, vz: 0, in: false, drop: 0 },
    ]
  let i = 0
  for (let row = 0; row < 5; row++)
    for (let k = 0; k <= row; k++)
      out.push({
        n: order[i++],
        x: (k - row / 2) * R * 2.03 + any(-0.002, 0.002),
        z: L * 0.45 + row * R * 1.78,
        vx: 0,
        vz: 0,
        in: false,
        drop: 0,
      })
  return out
}
export type Told = {
  first: number
  sunk: number[]
  rail: boolean
  knock: number
}
// Everything on the table, for one small moment.
export function roll(balls: Ball[], dt: number, told: Told) {
  for (const b of balls) {
    if (b.in) continue
    const v = hypot(b.vx, b.vz)
    if (v < 0.012) {
      b.vx = b.vz = 0
      continue
    }
    const keep = max(0, 1 - ((0.42 + v * 0.16) * dt) / v)
    b.vx *= keep
    b.vz *= keep
    b.x += b.vx * dt
    b.z += b.vz * dt
    for (const [hx, hz] of holes)
      if (hypot(b.x - hx, b.z - hz) < MOUTH) {
        b.in = true
        b.vx = b.vz = 0
        told.sunk.push(b.n)
      }
    if (b.in) continue
    // No cushion across the mouth of a pocket.
    const open = holes.some(
      ([hx, hz]) => hypot(b.x - hx, b.z - hz) < MOUTH + 0.07,
    )
    if (!open) {
      if (abs(b.x) > W - R) {
        b.x = Math.sign(b.x) * (W - R)
        b.vx *= -0.78
        b.vz *= 0.96
        told.rail = true
      }
      if (abs(b.z) > L - R) {
        b.z = Math.sign(b.z) * (L - R)
        b.vz *= -0.78
        b.vx *= 0.96
        told.rail = true
      }
    }
  }
  for (let i = 0; i < balls.length; i++)
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i],
        b = balls[j]
      if (a.in || b.in) continue
      const dx = b.x - a.x,
        dz = b.z - a.z,
        d = hypot(dx, dz)
      if (d >= R * 2 || !d) continue
      const nx = dx / d,
        nz = dz / d,
        gap = (R * 2 - d) / 2,
        v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
      a.x -= nx * gap
      a.z -= nz * gap
      b.x += nx * gap
      b.z += nz * gap
      if (v <= 0) continue
      const q = v * 0.965
      a.vx -= nx * q
      a.vz -= nz * q
      b.vx += nx * q
      b.vz += nz * q
      told.knock = max(told.knock, v)
      if (!a.n && !told.first) told.first = b.n
      if (!b.n && !told.first) told.first = a.n
    }
}
// Where the cue ball first touches something, going one way.
export function sight(balls: Ball[], a: number) {
  const c = balls[0],
    ux = sin(a),
    uz = cos(a)
  let far = 9,
    hit: Ball | null = null
  for (const b of balls) {
    if (b === c || b.in) continue
    const dx = b.x - c.x,
      dz = b.z - c.z,
      along = dx * ux + dz * uz,
      off = dx * dx + dz * dz - along * along
    if (along <= 0 || off > 4 * R * R) continue
    const d = along - sqrt(4 * R * R - off)
    if (d < far) {
      far = d
      hit = b
    }
  }
  const wall = min(
    ux ? ((ux > 0 ? W - R : -W + R) - c.x) / ux : 9,
    uz ? ((uz > 0 ? L - R : -L + R) - c.z) / uz : 9,
  )
  if (wall < far) return { far: max(0, wall), hit: null }
  return { far, hit }
}
const clear = (
  balls: Ball[],
  ax: number,
  az: number,
  bx: number,
  bz: number,
  skip: Ball[],
) => {
  const l = hypot(bx - ax, bz - az) || 1,
    ux = (bx - ax) / l,
    uz = (bz - az) / l
  return balls.every((b) => {
    if (b.in || skip.includes(b)) return true
    const t = clamp((b.x - ax) * ux + (b.z - az) * uz, 0, l)
    return hypot(b.x - ax - ux * t, b.z - az - uz * t) > R * 2
  })
}
export const kindOf = (n: number) => (n === 8 ? 0 : n < 8 ? 1 : 2)
// The best shot going: which way, and how hard.
export function choose(balls: Ball[], mine: number): { a: number; v: number } {
  const c = balls[0],
    left = balls.filter((b) => b.n && !b.in && kindOf(b.n) === mine),
    want = left.length
      ? left
      : mine
        ? balls.filter((b) => b.n === 8 && !b.in)
        : balls.filter((b) => b.n && b.n !== 8 && !b.in)
  let best = { a: 0, v: 3 },
    most = -1
  for (const b of want)
    for (const [hx, hz] of holes) {
      const l = hypot(hx - b.x, hz - b.z),
        gx = b.x - ((hx - b.x) / l) * R * 2,
        gz = b.z - ((hz - b.z) / l) * R * 2,
        d = hypot(gx - c.x, gz - c.z),
        cut = ((gx - c.x) * (hx - b.x) + (gz - c.z) * (hz - b.z)) / (d * l || 1)
      if (
        cut < 0.25 ||
        !clear(balls, c.x, c.z, gx, gz, [c, b]) ||
        !clear(balls, b.x, b.z, hx, hz, [c, b])
      )
        continue
      const v = cut * 3 - l * 0.5 - d * 0.25
      if (v > most) {
        most = v
        best = {
          a: atan2(gx - c.x, gz - c.z),
          v: min(HARD, 1.5 + (d + l / cut) * 0.62),
        }
      }
    }
  // Nothing on: get to the nearest of theirs, at least.
  if (most < 0 && want.length) {
    const b = want.reduce((p, q) =>
      hypot(p.x - c.x, p.z - c.z) < hypot(q.x - c.x, q.z - c.z) ? p : q,
    )
    best = { a: atan2(b.x - c.x, b.z - c.z), v: 2.6 }
  }
  return best
}
const inks = [
  0xfff6ec, 0xffc53a, 0x3a6ae0, 0xe8384a, 0x8a4ad0, 0xff8a3a, 0x2f9a5a,
  0x9a2a3a, 0x221a38,
]
const drawn = (n: number): Bit[] => {
  const d = R * 2,
    s = d * 0.68,
    ink = inks[n > 8 ? n - 8 : n],
    stripe = n > 8,
    body = stripe ? 0xfff6ec : ink
  return [
    [0, -R * 0.7, 0, s, d * 0.7, d, body, 0.4],
    [0, -R * 0.7, 0, d, d * 0.7, s, body, 0.4],
    [0, -R, 0, s, d, s, body, 0.4],
    ...(stripe
      ? ([
          [0, -R * 0.36, 0, d * 1.02, d * 0.36, s * 1.02, ink, 0.4],
          [0, -R * 0.36, 0, s * 1.02, d * 0.36, d * 1.02, ink, 0.4],
        ] as Bit[])
      : []),
    ...(n ? ([[0, R, 0, 0.05, 0.004, 0.05, 0xffffff, 0.5]] as Bit[]) : []),
  ]
}
const stick: Bit[] = [
  [0, 0, -0.03, 0.022, 0.022, 0.06, 0x7addd6, 0.4],
  [0, -0.002, -0.7, 0.028, 0.028, 1.3, 0xe8c890, 0.2],
  [0, -0.006, -1.75, 0.04, 0.04, 0.85, 0x6a2a34, 0.2],
]
const foes = [
  "Ben",
  "Ben, trying",
  "Ben’s big brother",
  "An alum from 1987",
  "Somebody with their own cue",
]
export function eightBall(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(46)
  f.room = true
  const props = Array.from({ length: 16 }, (_, n) => kit.make(drawn(n))),
    cue = kit.make(stick),
    bits = kit.keep(dust(e, 80, 80)),
    him = kit.figure(person(outfit(41))),
    p = posed(0.8)
  kit
    .make(
      holes.map(([a, b]): Bit => [
        a,
        -0.012,
        b,
        MOUTH * 1.9,
        0.02,
        MOUTH * 1.9,
        0x120c20,
      ]),
    )
    .at(X, Y, Z)
  let balls = racked(),
    phase: "aim" | "pull" | "roll" | "after" | "over" = "aim",
    t = 0,
    me = true,
    a = 0,
    look = 0,
    power = 0,
    told: Told = { first: 0, sunk: [], rail: false, knock: 0 },
    // Which are whose: 0 nobody's yet, 1 solids, 2 stripes. Mine; his is the other.
    mine = 0,
    level = 0,
    wins = 0,
    potted = 0,
    run = 0,
    best = 0,
    score = 0,
    plan = { a: 0, v: 3 },
    turn = 0,
    over = 0,
    fine = 0,
    clicked = 0
  const theirs = () => (mine ? 3 - mine : 0),
    left = (g: number) =>
      balls.filter((b) => b.n && !b.in && kindOf(b.n) === g).length
  const next = () => {
    phase = "aim"
    t = 0
    power = 0
    const c = balls[0]
    if (c.in) {
      // Ball in hand, from behind the line.
      c.in = false
      c.drop = 0
      c.z = -L * 0.5
      c.x = 0
      while (
        balls.some(
          (b) => b !== c && !b.in && hypot(b.x - c.x, b.z - c.z) < R * 2.1,
        )
      )
        c.x += R
    }
    plan = choose(balls, me ? mine : theirs())
    if (me) a = plan.a + (wins < 1 ? 0 : any(-0.12, 0.12))
    else {
      const wild = 0.06 * exp(-(level + edge(6)) * 0.58)
      plan.a += (Math.random() + Math.random() - 1) * wild * 1.6
      plan.v *= any(0.92, 1.1)
    }
  }
  const frameUp = () => {
    balls = racked()
    mine = 0
    me = true
    run = 0
    w.shout(foes[min(4, Math.floor(level + edge(4)))])
    next()
    plan = { a: 0, v: HARD }
    if (me) a = 0
  }
  frameUp()
  const judge = () => {
    const who = me ? mine : theirs(),
      cue_ = told.sunk.includes(0),
      eight = told.sunk.includes(8),
      sunk = told.sunk.filter((n) => n && n !== 8),
      // The eight only counts once the rest are gone.
      ready =
        !!who && left(who) + sunk.filter((n) => kindOf(n) === who).length === 0
    if (eight && !mine) {
      // Off the break it only gets put back.
      const b = balls[balls.findIndex((v) => v.n === 8)]
      b.in = false
      b.drop = 0
      b.x = 0
      b.z = L * 0.5
      while (
        balls.some(
          (v) => v !== b && !v.in && hypot(v.x - b.x, v.z - b.z) < R * 2.1,
        )
      )
        b.z += R * 0.7
      w.shout("The eight goes back")
    } else if (eight) {
      const won = ready && !cue_ ? me : !me
      if (won) {
        wins++
        level++
        const got = 100 + left(theirs()) * 10
        score += got
        w.shout(`You win. +${got}`)
        w.sound("roar")
        cheer(bits, X, Y + 0.8, Z, 50)
        if (w.endless) {
          phase = "after"
          t = 0
        } else {
          phase = "over"
          over = 0.01
        }
      } else {
        w.shout(me ? "The eight, too early" : "He sinks the eight", true)
        w.sound("gasp")
        phase = "over"
        over = 0.01
      }
      return
    }
    if (!mine && sunk.length && !cue_) {
      const g = kindOf(sunk[0])
      mine = me ? g : 3 - g
      w.shout(mine === 1 ? "You’re solids" : "You’re stripes")
    }
    const now = me ? mine : theirs(),
      own = sunk.filter((n) => kindOf(n) === now),
      foul =
        cue_ ||
        !told.first ||
        (!!who && kindOf(told.first) !== who && !(ready && told.first === 8))
    if (me) {
      own.forEach(() => {
        potted++
        run++
        score += 8 + run * 2
      })
      best = max(best, run)
    }
    if (foul) {
      if (me) {
        run = 0
        w.shout(
          cue_
            ? "Scratch"
            : told.first
              ? "Wrong ball first"
              : "Missed everything",
          true,
        )
      } else w.shout(cue_ ? "He scratched" : "His foul")
      balls[0].in = true
      me = !me
    } else if (!own.length) {
      if (me) run = 0
      me = !me
    } else if (me)
      w.shout(
        run > 2
          ? `${run} in a row`
          : own.length > 1
            ? "Two at once"
            : "Good shot",
      )
    next()
  }
  const strike = (way: number, v: number) => {
    told = { first: 0, sunk: [], rail: false, knock: 0 }
    balls[0].vx = sin(way) * v
    balls[0].vz = cos(way) * v
    phase = "roll"
    t = 0
    w.sound("tock")
  }
  return {
    frame(dt, time) {
      t += dt
      clicked = max(0, clicked - dt)
      const on = me && !over
      if (phase === "aim" || phase === "pull") {
        if (on) {
          // Slow at first, for the last hair's width.
          fine = abs(k.x) > 0.2 ? min(1, fine + dt * 1.3) : 0
          a -=
            Math.sign(k.x) *
            max(0, abs(k.x) - 0.15) *
            (0.12 + fine * fine * 1.7) *
            dt
          a -= k.dx * 1.6
          if (phase === "aim" && k.hits) {
            phase = "pull"
            t = 0
          }
          if (phase === "pull") {
            power = (1 - cos(t * 2.3)) / 2
            if (k.lets || !k.main) strike(a, 0.7 + power * power * (HARD - 0.4))
          }
        } else {
          a += wrap(plan.a - a) * min(1, dt * 3)
          if (t > 1.7) {
            a = plan.a
            strike(a, plan.v)
          }
        }
      }
      if (phase === "roll") {
        const was = told.sunk.length
        told.knock = 0
        const n = max(1, Math.ceil(dt / 0.003))
        for (let i = 0; i < n; i++) roll(balls, dt / n, told)
        if (told.knock > 0.15 && !clicked) {
          clicked = 0.05
          w.sound(told.knock > 1.5 ? "tock" : "click")
        }
        if (told.sunk.length > was) w.sound("thump")
        if (balls.every((b) => b.in || (!b.vx && !b.vz)) || t > 16) judge()
      }
      if (phase === "after" && t > 3) frameUp()
      if (over) {
        over += dt
        if (over - dt < 1.6 && over >= 1.6)
          w.done({
            score: w.endless
              ? score
              : matched(!!wins, wins ? left(theirs()) / 5 : 1 - left(mine) / 7),
            text:
              wins > 3
                ? "There’s a trophy on the shelf that’s being quietly moved to your side of it."
                : wins > 1
                  ? "Ben has stopped saying “eight ball, corner pocket.”"
                  : wins
                    ? "One frame up on the house. Nobody’s happy about it."
                    : "The table leans a little toward the stairs. Everyone who loses says so.",
            rows: [
              w.endless
                ? ["Frames won", String(wins)]
                : ["Left on the table", String(left(wins ? theirs() : mine))],
              ["Balls potted", String(potted)],
              ["Best run", String(best)],
            ],
          })
      }
      // ------------------------------------------------------------- drawing
      balls.forEach((b) => {
        if (b.in) b.drop += dt
        const q = b.drop
        props[b.n].at(
          X + b.x,
          q > 0.4 ? -900 : Y + R - q * 0.9,
          Z + b.z,
          b.x * 5,
          0,
          0,
        )
      })
      const c = balls[0],
        aiming = (phase === "aim" || phase === "pull") && !over,
        pull =
          phase === "pull"
            ? power * 0.42
            : me
              ? 0
              : aiming
                ? (1 - cos(max(0, t - 0.6) * 3)) * 0.08
                : 0
      cue.at(
        X + c.x - sin(a) * (R + 0.04 + pull),
        aiming ? Y + R + 0.02 : -900,
        Z + c.z - cos(a) * (R + 0.04 + pull),
        a,
        0.06,
      )
      // He walks round to whichever side the cue ball is on, or waits by the stairs.
      turn = ease(turn, me ? 0 : 1, 3, dt)
      // However far down the table that is, he stays on the floor for it.
      let back = 1.7
      while (
        back < 7 &&
        abs(c.x - sin(a) * back) < W + 0.75 &&
        abs(c.z - cos(a) * back) < L + 0.75
      )
        back += 0.1
      const hx = mix(W + 1.1, c.x - sin(a) * back, turn),
        hz = mix(-0.6, c.z - cos(a) * back, turn),
        gone = hypot(p.x - X - hx, p.z - Z - hz)
      stride(p, time * 8, min(1, gone * 0.6), time)
      p.x = ease(p.x || X + hx, X + hx, 4, dt)
      p.z = ease(p.z || Z + hz, Z + hz, 4, dt)
      p.y = p.floor = Y0
      p.yaw = atan2(X + c.x - p.x, Z + c.z - p.z)
      if (!me && turn > 0.8 && aiming) {
        p.pitch = 0.5
        p.swing[2] = 0.9
        p.swing[3] = 1.3
      }
      him.pose(p)
      bits.draw(dt, Y, (put) => {
        if (!aiming) return
        const { far, hit } = sight(balls, a),
          ux = sin(a),
          uz = cos(a),
          gx = c.x + ux * far,
          gz = c.z + uz * far
        if (!me) return
        for (let i = 1; i < (twisted("dark") ? 6 : 26); i++) {
          const d = i * 0.13 + ((time * 0.2) % 0.13)
          if (d > far) break
          put(X + c.x + ux * d, Y + 0.02, Z + c.z + uz * d, 0.024, 0xffffff, 1)
        }
        for (let i = 0; i < 10; i++)
          put(
            X + gx + cos(i * 0.628) * R,
            Y + 0.02,
            Z + gz + sin(i * 0.628) * R,
            0.02,
            0xffffff,
            1,
          )
        if (hit) {
          const l = hypot(hit.x - gx, hit.z - gz) || 1,
            // Less said about it the better you get.
            long = twisted("dark")
              ? 0
              : [1.3, 0.8, 0.5][min(2, wins)] * (1 - edge(0.7)),
            wrong =
              !!mine && kindOf(hit.n) !== mine && !(hit.n === 8 && !left(mine))
          for (let i = 1; i < long / 0.09; i++)
            put(
              X + hit.x + ((hit.x - gx) / l) * i * 0.09,
              Y + 0.02,
              Z + hit.z + ((hit.z - gz) / l) * i * 0.09,
              0.026,
              wrong ? 0xff5a4a : 0xffd04a,
              1,
            )
        }
        // Mine, when there is any doubt.
        if (mine)
          balls.forEach((b) => {
            if (
              b.in ||
              !b.n ||
              (kindOf(b.n) !== mine && !(b.n === 8 && !left(mine)))
            )
              return
            put(
              X + b.x,
              Y + R * 2 + 0.07 + sin(time * 4 + b.n) * 0.015,
              Z + b.z,
              0.035,
              0x7addd6,
              1,
            )
          })
      })
      look += wrap(a - look) * (1 - exp(-dt * 5))
      const tall = k.aspect < 1,
        high = phase === "roll" || phase === "after" || !me || over
      if (high)
        aim(
          f,
          // From the end on a phone, where the length of it fits.
          X - (tall ? 0 : 3.3),
          Y + (tall ? 1.9 : 2.5),
          Z - (tall ? 5.2 : 0.4),
          X,
          Y - 0.2,
          Z + (tall ? 0.3 : 0),
          1 - exp(-dt * 3),
        )
      else
        aim(
          f,
          X + c.x - sin(look) * (tall ? 1.9 : 1.75),
          Y + (tall ? 1.35 : 1.02),
          Z + c.z - cos(look) * (tall ? 1.9 : 1.75),
          X + c.x + sin(look) * 0.9,
          Y,
          Z + c.z + cos(look) * 0.9,
          1 - exp(-dt * 6),
        )
      f.big = `${wins}`
      f.small = `${me ? "You" : foes[min(4, Math.floor(level + edge(4)))]}${mine ? ` · ${mine === 1 ? "Solids" : "Stripes"}, ${left(mine)} left` : " · Open table"}`
      f.bar = phase === "pull" ? power : -1
      f.lo = 0.3
      f.hi = 0.7
      f.main = on && aiming ? "Hold" : ""
      return f
    },
    drop: () => kit.drop(),
  }
}
