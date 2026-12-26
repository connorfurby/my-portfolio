import type { Bit } from "./engine"
import { edge, matched, saw, twisted } from "./ladder"
import { athlete, cue, inks, setup } from "./meet"
import {
  aim,
  any,
  cheer,
  clamp,
  ease,
  mix,
  round,
  wild,
  type Field,
  type Sport,
} from "./play"

// The smaller courts: pickleball, badminton and squash. Tennis is rally.ts, where the
// ball is let go and has to be chased. Here each shot is laid out whole the moment it's
// struck, so where it can be met, and when, is known from the start.
const { sin, cos, min, max, abs, PI, hypot, exp, random, sign } = Math
type P3 = [number, number, number]
// One stretch of a flight: from here to there, bowed by so much. `drag` is for a
// shuttle, which leaves quickly and arrives slowly.
type Leg = { a: P3; b: P3; T: number; bow: number; drag: number }
type Rules = {
  title: string
  at: [number, number]
  yaw: number
  // Half as wide, and half as long. In squash it's one room.
  wide: number
  long: number
  net: number
  // Nobody volleys from nearer than this.
  kitchen: number
  bounce: boolean
  walls: boolean
  to: number
  ball: Bit[]
  bat: Bit[]
  court: Bit[]
  hard: string
  soft: string
  smash: number
  won: string
  lost: string
}
const at = (l: Leg, s: number): P3 => {
  const q = clamp(s / max(l.T, 0.01)),
    e = l.drag ? (1 - exp(-l.drag * q)) / (1 - exp(-l.drag)) : q
  return [
    mix(l.a[0], l.b[0], e),
    mix(l.a[1], l.b[1], l.drag ? q * q * 0.6 + e * 0.4 : q) +
      4 * l.bow * q * (1 - q),
    mix(l.a[2], l.b[2], e),
  ]
}
const racket =
  (R: Rules) =>
  (w: Field): Sport => {
    const { hands: k, engine: e } = w,
      s = setup(w, 46, 160, 80),
      { f, bits, kit } = s,
      lv = edge(1),
      C = cos(R.yaw),
      S = sin(R.yaw),
      X = (u: number, v: number) => R.at[0] - u * C + v * S,
      Z = (u: number, v: number) => R.at[1] + u * S + v * C,
      low = (u: number, v: number) =>
        w.ground.low(X(u, v), Z(u, v)) ?? e.height(X(u, v), Z(u, v)),
      W = R.wide,
      L = R.long,
      home =
        max(
          ...[-1, 0, 1].flatMap((i) =>
            [-1, 0, 1].map((j) => low(i * (W + 1), j * (L + 1))),
          ),
        ) + 0.12,
      mine = kit.figure(w.body),
      foe = kit.figure(
        athlete(700 + Math.round(lv * 9) * 11, inks[2 + Math.round(lv * 5)]),
      ),
      ball = kit.make(R.ball),
      bats = [kit.make(R.bat), kit.make(R.bat)],
      box = (a: number, b: number): [number, number, number, number] => [
        min(X(-a, -b), X(a, b), X(a, -b), X(-a, b)),
        max(X(-a, -b), X(a, b), X(a, -b), X(-a, b)),
        min(Z(-a, -b), Z(a, b), Z(a, -b), Z(-a, b)),
        max(Z(-a, -b), Z(a, b), Z(a, -b), Z(-a, b)),
      ],
      pace = mix(3.3, 6.6, lv),
      slip = mix(0.13, 0.025, lv),
      quick = mix(1.18, 0.84, lv) * (twisted("quick") ? 0.86 : 1),
      score = [0, 0]
    kit.make(R.court).at(R.at[0], home, R.at[1], R.yaw)
    e.empty(box(W + 3, L + 6), box(W + 1.2, L + 1.6))
    let state: "serve" | "play" | "point" | "over" = "serve",
      t = 0,
      // Since it was last hit.
      now = 0,
      legs: Leg[] = [],
      turn: 0 | 1 = 0,
      server: 0 | 1 = 0,
      due = 0,
      meet: P3 = [0, 1, 0],
      fault: "" | "net" | "out" = "",
      high = false,
      hits = 0,
      longest = 0,
      aces = 0,
      told = false,
      swung = 9,
      his = 9,
      early = 0,
      who: 0 | 1 = 0
    const me = { u: 0, v: -L * 0.7, beat: 0, go: 0 },
      them = { u: 0, v: L * 0.7, beat: 0, go: 0 },
      rest = (side: 0 | 1): [number, number] =>
        R.walls
          ? [side ? 0.9 : -0.9, -0.9]
          : [0, (side ? 1 : -1) * (R.bounce ? L * 0.78 : L * 0.5)]
    const total = () => legs.reduce((a, l) => a + l.T, 0),
      where = (time: number): P3 => {
        let q = time
        for (const l of legs) {
          if (q <= l.T) return at(l, q)
          q -= l.T
        }
        const l = legs[legs.length - 1]
        return l ? l.b : meet
      }
    // Sends it, and works out where the other one has to be.
    const send = (
      side: 0 | 1,
      from: P3,
      tu: number,
      tv: number,
      T: number,
      bow: number,
      bad = false,
    ) => {
      now = 0
      hits++
      longest = max(longest, hits)
      who = side
      turn = side ? 0 : 1
      fault = bad ? "net" : ""
      const d = side ? -1 : 1,
        drag = R.bounce ? 0 : 1.6
      if (R.walls) {
        // Up to the front, then out into the room.
        const wu = mix(from[0], tu, 0.55),
          wh = bad ? 0.3 : clamp(0.75 + bow, 0.6, 4),
          wall: P3 = [wu, wh, L - 0.05],
          up = max(0.16, ((L - from[2]) / (L * 2)) * T),
          back = max(0.2, ((L - tv) / (L * 2)) * T * 1.15),
          lu = clamp(tu, -W + 0.12, W - 0.12),
          far = tv - (L - tv) * 0.34
        legs = [
          { a: from, b: wall, T: up, bow: 0.12, drag: 0 },
          {
            a: wall,
            b: [lu, 0.05, tv],
            T: back,
            bow: 0.22 + bow * 0.2,
            drag: 0,
          },
        ]
        if (!bad)
          legs.push({
            a: [lu, 0.05, tv],
            b: [
              clamp(lu + (lu - wu) * 0.3, -W + 0.12, W - 0.12),
              0.05,
              max(-L + 0.1, far),
            ],
            T: 0.5 + back * 0.32,
            bow: 0.55 + bow * 0.12,
            drag: 0,
          })
        else legs[1].b = [wu, 0.05, L - 1.2]
      } else if (bad) {
        const q = clamp(-from[2] / (tv - from[2])),
          nu = mix(from[0], tu, q)
        legs = [
          {
            a: from,
            b: [nu, R.net * 0.7, -d * 0.06],
            T: T * q,
            bow: 0.1,
            drag: 0,
          },
          {
            a: [nu, R.net * 0.7, -d * 0.06],
            b: [nu, 0.05, -d * 0.6],
            T: 0.36,
            bow: 0,
            drag: 0,
          },
        ]
      } else {
        // Over the net, however much higher that means it has to go.
        const land: P3 = [tu, 0.05, tv]
        let l: Leg = { a: from, b: land, T, bow, drag }
        for (let i = 0; i < 30; i++) {
          let h = 9
          for (let q = 0; q < 1; q += 0.02) {
            const p = at(l, q * l.T)
            if (abs(p[2]) < 0.35) h = min(h, p[1])
          }
          if (h > R.net + 0.14) break
          l = { ...l, bow: l.bow + 0.1, T: l.T + 0.012 }
        }
        legs = [l]
        if (abs(tu) > W + 0.06 || abs(tv) > L + 0.06) fault = "out"
        if (R.bounce)
          legs.push({
            a: land,
            b: [tu + (tu - from[0]) * 0.32, 0.05, tv + (tv - from[2]) * 0.36],
            T: 0.62,
            bow: 0.55 + l.bow * 0.22,
            drag: 0,
          })
      }
      // ------------------------------------------------------------- meeting it
      const one = legs[0].T
      if (R.walls) due = bad ? 9 : legs[0].T + legs[1].T + legs[2].T * 0.5
      else if (!R.bounce) {
        due = one * 0.94
        for (let q = 0.4; q < 0.95; q += 0.01) {
          const a = at(legs[0], q * one),
            b = at(legs[0], (q + 0.01) * one)
          if (b[1] < a[1] && a[1] < 2.35 && a[2] * d > 0.8) {
            due = q * one
            break
          }
        }
      } else {
        due = one + 0.3
        // Up at the line, it can be taken out of the air.
        const him = side ? me : them
        if (abs(him.v) < R.kitchen + 1.3 && !bad)
          for (let q = 0.1; q < 1; q += 0.01) {
            const a = at(legs[0], q * one)
            if (a[2] * d > R.kitchen + 0.1 && a[1] < 2.4) {
              if (a[1] > 0.35 && hits > 2) due = q * one
              break
            }
          }
      }
      meet = where(due)
      high = meet[1] > R.smash
    }
    const serve = () => {
      state = "serve"
      t = 0
      hits = 0
      legs = []
      early = 0
      const [a, b] = rest(0),
        [c, d] = rest(1)
      me.u = server ? a : R.walls ? -1.6 : 1.2
      me.v = server ? b : R.walls ? -0.6 : -L * 0.9
      them.u = server ? (R.walls ? 1.6 : -1.2) : c
      them.v = server ? (R.walls ? -0.6 : L * 0.9) : d
      turn = server
    }
    const point = (side: 0 | 1, text: string) => {
      if (state !== "play") return
      state = "point"
      t = 0
      score[side]++
      server = side
      saw(!side)
      w.shout(text, !!side)
      w.sound(side ? "gasp" : "roar")
      if (!side) {
        if (hits <= 2) aces++
        cheer(bits, X(me.u, me.v), home + 1.8, Z(me.u, me.v), 22)
      }
    }
    // Yours. How good it is comes down to when.
    const strike = (q: number, soft: boolean) => {
      const from = where(now),
        err = 1 - q,
        tu = clamp(
          k.x * W * 0.86 + wild() * (0.12 + err * W * 0.42),
          -W * 1.25,
          W * 1.25,
        ),
        slam = high && !soft && q > 0.3,
        bad = q < 0.3 && random() < 0.4
      swung = 0
      if (R.walls)
        send(
          0,
          from,
          tu,
          soft ? L - 1.5 : mix(-1.2, -L * 0.72, q),
          soft ? 1.9 : mix(1.75, 1.2, q),
          soft ? 0 : 0.7 + max(0, k.y) * 1.6,
          bad,
        )
      else if (slam)
        send(0, from, tu, L * any(0.55, 0.85), R.bounce ? 0.42 : 0.5, 0, bad)
      else if (soft)
        send(
          0,
          from,
          tu,
          R.bounce ? any(1.1, 2) : any(1, 1.8),
          R.bounce ? 0.78 : 0.95,
          R.bounce ? 0.55 : 0.4,
          bad,
        )
      else
        send(
          0,
          from,
          tu,
          L * (0.84 + wild() * err * 0.3),
          R.bounce ? mix(1.1, 0.74, q) : mix(1.5, 1.28, q),
          R.bounce ? mix(0.9, 0.35, q) : 2.1,
          bad,
        )
      w.sound(slam ? "thump" : q > 0.8 ? "thump" : "toss")
      if (slam) w.shout("Smash")
      else if (q > 0.88) w.shout(soft ? "Feathered" : "Clean")
      for (let i = 0; i < (slam ? 12 : 5); i++)
        bits.add(
          X(from[0], from[2]),
          home + from[1],
          Z(from[0], from[2]),
          any(-2, 2),
          any(0, 2),
          any(-2, 2),
          0xffd04a,
          0.07,
          0.4,
        )
    }
    const reply = () => {
      const from = where(due),
        far = hypot(from[0] - them.u, from[2] - them.v)
      if (far > 1.25) return false
      // Being stretched, or rushed, is what makes them miss.
      const rush = clamp(
          (far - 0.4) * 0.7 + clamp((0.95 - due) * 0.9) + clamp(them.go * 0.13),
        ),
        bad =
          random() <
          // Everybody gets tired.
          slip * (1 + hits / 9) +
            hits * 0.003 +
            rush * rush * mix(0.42, 0.24, lv),
        poor = random() < rush * mix(0.75, 0.4, lv),
        away = me.u > 0 ? -1 : 1,
        tu = (random() < 0.7 ? away : -away) * W * any(0.25, mix(0.6, 0.9, lv))
      his = 0
      w.sound("toss")
      if (R.walls) {
        const drop = random() < 0.12 + lv * 0.18
        send(
          1,
          from,
          tu,
          poor ? any(-0.6, 0.6) : drop ? L - 1.8 : -L * any(0.35, 0.75),
          (drop ? 2 : 1.55) * quick,
          poor ? 1.6 : drop ? 0.05 : any(0.5, 1.4),
          bad,
        )
      } else if (poor && !bad)
        // Up in the air, and yours to put away.
        send(1, from, tu * 0.6, -L * any(0.35, 0.55), 1.3, R.bounce ? 2.3 : 2.5)
      else if (high && random() < 0.35 + lv * 0.5)
        send(
          1,
          from,
          tu,
          -L * any(0.5, 0.8),
          (R.bounce ? 0.6 : 0.68) * quick,
          0,
          bad,
        )
      else if (random() < 0.24 + lv * 0.14)
        send(
          1,
          from,
          tu,
          -any(1.1, 2.1),
          (R.bounce ? 0.95 : 1.1) * quick,
          0.5,
          bad,
        )
      else {
        const wide = !bad && random() < slip * 1.4
        send(
          1,
          from,
          wide ? sign(tu) * (W + any(0.2, 0.7)) : tu,
          -L * any(0.7, 0.92),
          (R.bounce ? 1.02 : 1.5) * quick,
          R.bounce ? 0.6 : 2,
          bad,
        )
      }
      return true
    }
    serve()
    w.shout(`${R.title}, first to ${R.to}`)
    const run = (
      m: typeof me,
      tu: number,
      tv: number,
      speed: number,
      dt: number,
    ) => {
      const du = tu - m.u,
        dv = tv - m.v,
        d = hypot(du, dv),
        go = min(speed, d * 7)
      m.go = ease(m.go, go, 14, dt)
      if (d > 0.01) {
        m.u += (du / d) * m.go * dt
        m.v += (dv / d) * m.go * dt
      }
      m.beat += m.go * dt * 2
      if (R.walls) {
        m.u = clamp(m.u, -W + 0.3, W - 0.3)
        m.v = clamp(m.v, -L + 0.3, L - 0.5)
      }
    }
    return {
      frame(dt, time) {
        t += dt
        now += dt
        swung += dt
        his += dt
        early = max(0, early - dt)
        const press = k.hits || k.hits2
        if (state === "serve") {
          const p = (time * 0.9) % 2
          if (server) {
            if (t > 1.2) {
              state = "play"
              his = 0
              const from: P3 = [them.u, 1, them.v]
              if (R.walls) send(1, from, -1.5, -L * 0.5, 1.7, 1.6)
              else
                send(
                  1,
                  from,
                  any(-0.6, 0.6) * W,
                  -L * 0.75,
                  R.bounce ? 1.15 : 1.5,
                  R.bounce ? 0.8 : 2.2,
                )
              w.sound("toss")
            }
          } else if (press && t > 0.35) {
            state = "play"
            swung = 0
            const q = clamp(1 - abs(1 - p) * 1.6),
              from: P3 = [me.u, 1, me.v],
              tu = clamp(
                (k.x || 0.4) * W * 0.8 + wild() * (1 - q) * 0.6,
                -W * 0.95,
                W * 0.95,
              )
            if (R.walls) send(0, from, abs(tu), -L * mix(0.3, 0.7, q), 1.6, 1.5)
            else
              send(
                0,
                from,
                tu,
                L * mix(0.62, 0.88, q),
                R.bounce ? mix(1.2, 0.85, q) : 1.5,
                R.bounce ? 0.6 : 2.2,
              )
            w.sound(q > 0.8 ? "thump" : "toss")
          }
        } else if (state === "play") {
          if (turn === 0) {
            const d = hypot(meet[0] - me.u, meet[2] - me.v)
            if (press && fault !== "net") {
              const off = abs(now - due)
              if (off < 0.3 && d < 1.9 && !early)
                strike(
                  clamp(1.12 - off / 0.24) * (1 - max(0, d - 1.1)),
                  !!k.hits2,
                )
              else if (!early) {
                early = 0.4
                swung = 0
                w.sound("swish")
              }
            }
          } else if (now >= due && his > 0.3 && fault !== "net") {
            // They can tell when it's going out, usually.
            if (!(fault === "out" && random() < 0.6 + lv * 0.35) && !reply())
              his = 0
            else if (turn === 1) his = 0
          }
          if (
            state === "play" &&
            (now > total() || (fault === "net" && now > total() - 0.05))
          ) {
            const good = fault ? who : turn ? 0 : 1
            if (fault)
              point(
                who ? 0 : 1,
                fault === "net" ? (R.walls ? "Tin" : "Net") : "Out",
              )
            else
              point(
                good === 0 ? 0 : 1,
                good === 0
                  ? hits < 2
                    ? "Ace"
                    : "Winner"
                  : R.bounce
                    ? "Twice"
                    : "Down",
              )
          }
        } else if (state === "point" && t > 1.5) {
          const top = max(score[0], score[1]),
            gap = abs(score[0] - score[1])
          if (top >= R.to && (gap > 1 || top >= R.to + 4)) state = "over"
          else serve()
        }
        if (state === "over" && !told) {
          told = true
          const d = score[0] - score[1]
          w.shout(d > 0 ? "Game" : "Their game", d < 0)
          w.sound(d > 0 ? "roar" : "horn")
          w.done({
            score: matched(d > 0, d > 0 ? d / (R.to * 0.8) : score[0] / R.to),
            text: d > 0 ? R.won : R.lost,
            rows: [
              ["Final", `${score[0]}–${score[1]}`],
              ["Longest rally", String(longest)],
              ["Aces", String(aces)],
            ],
          })
        }
        // -------------------------------------------------------------- running
        if (state === "play" && turn === 0 && fault !== "net") {
          if (now > 0.12)
            run(me, meet[0] - 0.45, meet[2] - (R.walls ? 0.2 : 0.35), 6.2, dt)
        } else if (state !== "over" && !(state === "serve" && !server)) {
          const [ru, rv] = rest(0)
          if (abs(k.x) + abs(k.y) > 0.2)
            run(
              me,
              clamp(me.u + k.x, -W, W),
              R.walls
                ? me.v + k.y
                : clamp(me.v + k.y, -L * 1.1, -R.kitchen - 0.4),
              4,
              dt,
            )
          else
            run(
              me,
              ru,
              abs(me.v) < R.kitchen + 1.4 && !R.walls ? me.v : rv,
              3.6,
              dt,
            )
        } else run(me, me.u, me.v, 0, dt)
        if (state === "play" && turn === 1 && fault !== "net") {
          if (now > mix(0.3, 0.1, lv))
            run(them, meet[0] - 0.3, meet[2] + (R.walls ? -0.2 : 0.3), pace, dt)
        } else if (!(state === "serve" && server)) {
          const [ru, rv] = rest(1)
          run(
            them,
            ru,
            R.bounce && !R.walls && hits > 3 ? R.kitchen + 0.5 : rv,
            pace * 0.7,
            dt,
          )
        }
        // -------------------------------------------------------------- drawing
        const up = legs.length && state !== "serve" ? where(now) : null,
          held: P3 = server
            ? [them.u + 0.3, 1, them.v - 0.2]
            : [me.u + 0.35, 1, me.v + 0.35],
          b = up ?? held
        ball.at(
          X(b[0], b[2]),
          home + b[1],
          Z(b[0], b[2]),
          time * 5,
          R.bounce ? time * 7 : 0,
        )
        const body = (
          m: typeof me,
          fig: typeof mine,
          since: number,
          bat: (typeof bats)[0],
          look: number,
          seed: number,
        ) => {
          const arc = since < 0.36 ? since / 0.36 : 0,
            won =
              state === "over" &&
              (seed ? score[1] > score[0] : score[0] > score[1])
          s.pose(
            fig,
            X(m.u, m.v),
            home,
            Z(m.u, m.v),
            R.yaw + look,
            m.beat,
            m.go / 3.4,
            time + seed,
            {
              arm: arc ? 1 - arc : 0.5,
              hold: 0.6,
              wave: won ? 1 : 0,
            },
          )
          const side = look ? -1 : 1,
            a = arc ? mix(-1.4, 1.2, arc) : 0.2
          bat.at(
            X(m.u + side * (0.5 - a * 0.16), m.v + side * (0.2 + a * 0.24)),
            home + (arc ? 0.95 + sin(arc * PI) * 0.5 : 0.95),
            Z(m.u + side * (0.5 - a * 0.16), m.v + side * (0.2 + a * 0.24)),
            R.yaw + look + a * 0.7,
            a * 0.6,
            0.25,
          )
        }
        body(me, mine, swung, bats[0], 0, 0)
        body(them, foe, his, bats[1], R.walls ? 0 : PI, 1)
        const tall = k.aspect < 1
        const back = R.walls
            ? -L - (tall ? 6.4 : 3.6)
            : -L - (tall ? 7.4 : 5.6),
          eye = me.u * (tall ? 0.6 : 0.3)
        aim(
          f,
          X(eye, back),
          home + (R.walls ? (tall ? 6.6 : 5) : tall ? 6.2 : 5.2),
          Z(eye, back),
          X(eye * 0.7 + b[0] * 0.1, R.walls ? 0.8 : 0.4),
          home + (R.walls ? 0.7 : 0.5),
          Z(eye * 0.7 + b[0] * 0.1, R.walls ? 0.8 : 0.4),
          1 - exp(-dt * 5) || 1,
        )
        f.fov = tall ? 52 : R.walls ? 50 : 44
        bits.draw(dt, home, (dot) => {
          if (up)
            dot(X(b[0], b[2]), home + 0.02, Z(b[0], b[2]), 0.12, 0x2a2440, 0)
          if (state === "play" && turn === 0 && fault !== "net") {
            // Closes on where it can be met, as it gets there.
            const r = 0.3 + clamp(due - now, 0, 1) * 1.1
            for (let i = 0; i < 14; i++) {
              const a = (i / 14) * PI * 2
              dot(
                X(meet[0] + cos(a) * r, meet[2] + sin(a) * r),
                home + 0.05,
                Z(meet[0] + cos(a) * r, meet[2] + sin(a) * r),
                0.08,
                abs(now - due) < 0.09 ? 0x7ae08a : high ? 0xff8a3a : 0xffd04a,
                1,
              )
            }
          }
          if (turn === 0 && state !== "over" && state !== "point") {
            const u = k.x * W * 0.86,
              v = R.walls ? L - 0.1 : L * 0.84
            for (let i = 0; i < 4; i++)
              for (const q of [-1, 1])
                if (R.walls)
                  dot(
                    X(u + q * i * 0.1, v),
                    home + 1.5 + q * i * 0.1,
                    Z(u + q * i * 0.1, v),
                    0.07,
                    0x7fe3f4,
                    1,
                  )
                else {
                  const d = 0.1 + i * 0.1
                  dot(
                    X(u + d * q, v + d),
                    home + 0.05,
                    Z(u + d * q, v + d),
                    0.08,
                    0x7fe3f4,
                    1,
                  )
                  dot(
                    X(u + d * q, v - d),
                    home + 0.05,
                    Z(u + d * q, v - d),
                    0.08,
                    0x7fe3f4,
                    1,
                  )
                }
          }
        })
        // ----------------------------------------------------------- the screen
        const mineNow = state === "play" && turn === 0 && fault !== "net"
        cue(
          state === "serve" && !server
            ? 1
            : mineNow && fault !== "out" && now > due - 0.05 && now < due + 0.2
              ? 2
              : 0,
        )
        f.big = `${score[0]}–${score[1]}`
        f.small =
          state === "over"
            ? ""
            : `First to ${R.to}${max(score[0], score[1]) >= R.to - 1 && score[0] === score[1] ? ", win by two" : ""}`
        f.main =
          state === "serve" && !server
            ? "Serve"
            : state === "over"
              ? ""
              : high && mineNow
                ? "Smash"
                : R.hard
        f.second =
          state === "over" || (state === "serve" && !server) ? "" : R.soft
        if (state === "serve" && !server) {
          f.bar = 1 - abs(1 - ((time * 0.9) % 2))
          f.lo = 0.8
          f.hi = 1
        } else {
          f.bar = mineNow ? clamp(1 - (due - now) / 0.8) * 0.86 : -1
          f.lo = 0.86 * (1 - 0.1 / 0.8)
          f.hi = 0.97
        }
        return f
      },
      drop() {
        e.empty(null)
        kit.drop()
      },
    }
  }
// ------------------------------------------------------------------ what's laid
const line = (
  u: number,
  v: number,
  wide: number,
  long: number,
  c = 0xfff6ec,
): Bit => [u, 0.001, v, wide, 0.02, long, c, 0.2]
const floorOf = (a: number, b: number, c: number, out: number): Bit[] => [
  [0, -0.9, 0, (a + 1) * 2, 0.88, (b + 1.4) * 2, out],
  [0, -0.05, 0, a * 2, 0.045, b * 2, c],
]
const netOf = (a: number, h: number, c: number): Bit[] => [
  ...[-a - 0.25, a + 0.25].map((x): Bit => [
    x,
    0,
    0,
    0.09,
    h + 0.06,
    0.09,
    0x2a2440,
  ]),
  [0, h - 0.05, 0, a * 2 + 0.4, 0.07, 0.05, 0xfff6ec, 0.3],
  ...Array.from({ length: Math.round(a * 5) }, (_, i): Bit => [
    -a + ((i + 0.5) / Math.round(a * 5)) * a * 2,
    h > 1.2 ? h - 0.75 : 0.05,
    0,
    0.025,
    h > 1.2 ? 0.7 : h - 0.1,
    0.025,
    c,
  ]),
  ...Array.from({ length: 3 }, (_, i): Bit => [
    0,
    (h > 1.2 ? h - 0.75 : 0.08) + i * 0.24,
    0,
    a * 2,
    0.025,
    0.025,
    c,
  ]),
]
export const pickleball = racket({
  title: "Pickleball",
  at: [22, -688],
  yaw: PI / 2,
  wide: 3.05,
  long: 6.7,
  net: 0.9,
  kitchen: 2.13,
  bounce: true,
  walls: false,
  to: 7,
  ball: round(0.13, 0xe4ff4a),
  bat: [
    [0, 0, 0, 0.05, 0.18, 0.05, 0x2a2440],
    [0, 0.16, 0, 0.26, 0.34, 0.04, 0xc5203a, 0.2],
    [0, 0.24, 0, 0.12, 0.16, 0.045, 0xffd04a, 0.3],
  ],
  court: [
    ...floorOf(3.05, 6.7, 0x3a78b8, 0x3f8a6a),
    [0, -0.003, 0, 6.1, 0.012, 4.26, 0xd87848],
    ...[-3.02, 3.02].map((u) => line(u, 0, 0.06, 13.4)),
    ...[-6.67, -2.13, 2.13, 6.67].map((v) => line(0, v, 6.1, 0.06)),
    ...[-4.4, 4.4].map((v) => line(0, v, 0.06, 4.5)),
    ...netOf(3.05, 0.9, 0x4a4464),
  ],
  hard: "Drive",
  soft: "Dink",
  smash: 1.35,
  won: "You are now legally required to bring it up at parties.",
  lost: "They were seventy. They have been doing this every morning since seven.",
})
export const badminton = racket({
  title: "Badminton",
  at: [-2692, -392],
  yaw: 0,
  wide: 2.6,
  long: 6.7,
  net: 1.55,
  kitchen: 0.4,
  bounce: false,
  walls: false,
  to: 7,
  ball: [
    [0, -0.05, 0, 0.09, 0.07, 0.09, 0xc5203a, 0.3],
    [0, 0.02, 0, 0.13, 0.06, 0.13, 0xfff6ec, 0.6],
    [0, 0.08, 0, 0.2, 0.06, 0.2, 0xfff6ec, 0.6],
  ],
  bat: [
    [0, 0, 0, 0.035, 0.4, 0.035, 0x2a2440],
    [0, 0.4, 0, 0.26, 0.04, 0.03, 0x2fb0a8, 0.3],
    [0, 0.68, 0, 0.26, 0.04, 0.03, 0x2fb0a8, 0.3],
    [-0.13, 0.42, 0, 0.04, 0.28, 0.03, 0x2fb0a8, 0.3],
    [0.13, 0.42, 0, 0.04, 0.28, 0.03, 0x2fb0a8, 0.3],
    [0, 0.43, 0, 0.22, 0.26, 0.01, 0xfff6ec, 0.2],
  ],
  court: [
    ...floorOf(2.6, 6.7, 0x2f8f62, 0x2a5a58),
    ...[-2.57, 2.57].map((u) => line(u, 0, 0.05, 13.4)),
    ...[-6.67, -5.9, -1.98, 1.98, 5.9, 6.67].map((v) => line(0, v, 5.2, 0.05)),
    ...[-4.3, 4.3].map((v) => line(0, v, 0.05, 4.7)),
    ...netOf(2.6, 1.55, 0x8a86a8),
  ],
  hard: "Clear",
  soft: "Drop",
  smash: 1.9,
  won: "Everybody else thought it was a picnic game.",
  lost: "It’s a much faster sport than your uncle’s backyard let on.",
})
const W = 3.2,
  L = 4.875
export const squash = racket({
  title: "Squash",
  at: [-2646, -252],
  yaw: PI,
  wide: W,
  long: L,
  net: 0.48,
  kitchen: 0,
  bounce: true,
  walls: true,
  to: 5,
  ball: round(0.11, 0xffe84a),
  bat: [
    [0, 0, 0, 0.04, 0.36, 0.04, 0x2a2440],
    [0, 0.34, 0, 0.24, 0.32, 0.03, 0xff8a3a, 0.3],
    [0, 0.38, 0, 0.17, 0.24, 0.035, 0xfff6ec, 0.2],
  ],
  court: [
    ...floorOf(W, L, 0xb8865a, 0x4a4464),
    // The front wall, its tin, the line it can't go over, and the glass.
    [0, 0, L + 0.1, W * 2 + 0.4, 4.7, 0.2, 0xe8e0d0],
    [0, 0, L - 0.02, W * 2, 0.48, 0.05, 0xc5203a],
    [0, 4.5, L - 0.01, W * 2, 0.06, 0.04, 0xc5203a, 0.4],
    [0, 1.75, L - 0.01, W * 2, 0.05, 0.04, 0xc5203a, 0.4],
    line(0, 0.65, W * 2, 0.05, 0xc5203a),
    line(0, -2.1, 0.05, 5.5, 0xc5203a),
    ...[-W - 0.08, W + 0.08].flatMap((u): Bit[] => [
      ...Array.from({ length: 5 }, (_, i): Bit => [
        u,
        0,
        -L + (i / 4) * L * 2,
        0.1,
        4.5 - (4 - i) * 0.6,
        0.1,
        0x9aa0c0,
        0.2,
      ]),
      [u, 0, 0, 0.06, 0.2, L * 2, 0x9aa0c0, 0.2],
      ...Array.from({ length: 4 }, (_, i): Bit => [
        u,
        2.35 + i * 0.6,
        -L + ((i + 0.5) / 4) * L * 2,
        0.07,
        0.07,
        (L * 2) / 4,
        0x9aa0c0,
        0.3,
      ]),
    ]),
  ],
  hard: "Drive",
  soft: "Drop shot",
  smash: 9,
  won: "Glass walls, a crowd, and they all saw it.",
  lost: "Glass walls, a crowd, and they all saw it.",
})
