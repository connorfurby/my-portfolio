import type { Bit, Prop } from "./engine"
import { edge, matched, saw, twisted } from "./ladder"
import { athlete, cue, inks, setup } from "./meet"
import {
  aim,
  any,
  cheer,
  clamp,
  mix,
  wild,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"

// Getting closer than somebody else: bocce, shuffleboard and horseshoes. Turn about,
// a line to pick and how hard to send it, and whatever is already down there can be
// knocked somewhere worse.
const { sin, cos, min, max, abs, PI, hypot, floor, exp, sqrt, random, sign } =
  Math
type Piece = {
  side: 0 | 1
  u: number
  v: number
  h: number
  vu: number
  vv: number
  vh: number
  yaw: number
  live: boolean
  prop: Prop
}
type Rules = {
  title: string
  at: [number, number]
  yaw: number
  // Half as wide as the lane, and how long it is.
  half: number
  long: number
  each: number
  ends: number
  r: number
  // How quickly it stops, and the hardest it can be sent.
  drag: number
  vmax: number
  // Sent through the air, at this angle.
  loft?: number
  // Where to get to: something that's put out fresh each end, a peg, or the numbers.
  goal: "jack" | "stake" | "board"
  piece(side: 0 | 1): Bit[]
  lane: Bit[]
  deck: number
  verb: string
  won: string
  lost: string
}
const bowls =
  (R: Rules) =>
  (w: Field): Sport => {
    const { hands: k, engine: e } = w,
      s = setup(w, 42, 160, 90),
      { f, bits, kit } = s,
      lv = edge(1),
      C = cos(R.yaw),
      S = sin(R.yaw),
      X = (u: number, v: number) => R.at[0] - u * C + v * S,
      Z = (u: number, v: number) => R.at[1] + u * S + v * C,
      low = (u: number, v: number) =>
        w.ground.low(X(u, v), Z(u, v)) ?? e.height(X(u, v), Z(u, v)),
      home =
        max(
          ...[0, 0.5, 1].flatMap((q) =>
            [-1, 0, 1].map((i) => low(i * R.half, q * R.long)),
          ),
        ) + R.deck,
      put = (
        p: Prop,
        u: number,
        y: number,
        v: number,
        yaw = 0,
        pitch = 0,
        roll = 0,
      ) => p.at(X(u, v), y, Z(u, v), R.yaw + yaw, pitch, roll),
      mine = kit.figure(w.body),
      foe = kit.figure(
        athlete(500 + floor(lv * 9) * 7, inks[2 + floor(lv * 5)], 0x2a2440),
      ),
      jack =
        R.goal === "jack"
          ? kit.make([
              [0, -0.05, 0, 0.1, 0.1, 0.1, 0xfff6ec, 0.5],
              [0, -0.035, 0, 0.13, 0.07, 0.07, 0xfff6ec, 0.5],
              [0, -0.035, 0, 0.07, 0.07, 0.13, 0xfff6ec, 0.5],
            ])
          : null,
      score = [0, 0]
    put(kit.make(R.lane), 0, home - R.deck, 0)
    const reach = R.long + 6
    e.empty(
      [
        min(X(-4, -4), X(4, reach), X(4, -4), X(-4, reach)),
        max(X(-4, -4), X(4, reach), X(4, -4), X(-4, reach)),
        min(Z(-4, -4), Z(4, reach), Z(4, -4), Z(-4, reach)),
        max(Z(-4, -4), Z(4, reach), Z(4, -4), Z(-4, reach)),
      ],
      [
        min(X(-R.half - 0.3, 0), X(R.half + 0.3, R.long + 1)),
        max(X(-R.half - 0.3, 0), X(R.half + 0.3, R.long + 1)),
        min(Z(-R.half - 0.3, 0), Z(R.half + 0.3, R.long + 1)),
        max(Z(-R.half - 0.3, 0), Z(R.half + 0.3, R.long + 1)),
      ],
    )
    let list: Piece[] = [],
      end = 0,
      turn = 0 as 0 | 1,
      first = 0 as 0 | 1,
      state: "aim" | "power" | "roll" | "tally" | "over" = "aim",
      t = 0,
      angle = 0,
      power = 0,
      up = 0,
      think = 0,
      ju = 0,
      jv = 14,
      jvu = 0,
      jvv = 0,
      took = 0,
      told = false,
      sureA = 0,
      sureP = 0,
      ringers = 0
    // How hard is right to get a certain way, with nothing in between.
    const need = (d: number) =>
      R.loft
        ? sqrt((d * 9.8) / sin(2 * R.loft)) / R.vmax
        : sqrt(2 * R.drag * d) / R.vmax
    const fresh = () => {
      list.forEach((p) => p.prop.drop())
      list = []
      turn = first
      state = "aim"
      t = 0
      angle = any(-0.05, 0.05)
      if (R.goal === "jack") {
        ju = any(-0.6, 0.6) * R.half
        jv = any(R.long * 0.52, R.long * 0.86)
        jvu = jvv = 0
      } else {
        ju = 0
        jv = R.goal === "stake" ? R.long - 1 : R.long - 1.5
      }
      w.shout(end ? `End ${end + 1} of ${R.ends}` : R.title)
    }
    const left = (side: 0 | 1) =>
      R.each - list.filter((p) => p.side === side).length
    // What each side has as things lie.
    const tally = (): [number, number] => {
      const on = list.filter((p) => p.live)
      if (R.goal === "board") {
        const got: [number, number] = [0, 0]
        on.forEach((p) => (got[p.side] += zone(p.u, p.v)))
        return got
      }
      const d = on
        .map((p) => ({ side: p.side, d: hypot(p.u - ju, p.v - jv) }))
        .sort((a, b) => a.d - b.d)
      if (!d.length) return [0, 0]
      if (R.goal === "stake") {
        // Three for a ringer, two for a leaner, one for within six inches.
        const got: [number, number] = [0, 0]
        d.forEach(
          (q) =>
            (got[q.side] +=
              q.d < 0.17 ? 3 : q.d < 0.3 ? 2 : q.d < 0.75 ? 1 : 0),
        )
        // They cancel each other out.
        const m = min(got[0], got[1])
        return [got[0] - m, got[1] - m]
      }
      const own = d[0].side,
        their = d.find((q) => q.side !== own)?.d ?? 1e9,
        n = d.filter((q) => q.side === own && q.d < their).length
      return own ? [0, n] : [n, 0]
    }
    const zone = (u: number, v: number) => {
      // A triangle, point first, with the good bit at the point.
      const d = v - (R.long - 4)
      if (d < 0 || d > 3.9 || abs(u) > 0.2 + (d / 3.9) * (R.half - 0.25))
        return 0
      return d < 1.2 ? 10 : d < 2.1 ? 8 : d < 3 ? 7 : -10
    }
    const send = (a: number, p: number) => {
      const v = p * R.vmax,
        side = turn
      list.push({
        side,
        u: 0,
        v: 0.4,
        h: R.loft ? 0.7 : 0,
        vu: sin(a) * v * (R.loft ? cos(R.loft) : 1),
        vv: cos(a) * v * (R.loft ? cos(R.loft) : 1),
        vh: R.loft ? sin(R.loft) * v : 0,
        yaw: 0,
        live: true,
        prop: kit.make(R.piece(side)),
      })
      state = "roll"
      t = 0
      up = 1
      w.sound(R.loft ? "toss" : "swish")
    }
    fresh()
    const roll = (dt: number) => {
      let moving = false
      for (const p of list) {
        if (!p.live) continue
        if (p.h > 0.001 || p.vh > 0) {
          moving = true
          p.vh -= 9.8 * dt
          p.h += p.vh * dt
          p.u += p.vu * dt
          p.v += p.vv * dt
          p.yaw += dt * 7
          // Round the peg, if it comes down on it.
          if (p.h <= 0) {
            const d = hypot(p.u - ju, p.v - jv),
              ring = R.goal === "stake" && d < 0.3
            p.h = 0
            p.vh = 0
            const keep = ring ? 0 : 0.16
            p.vu *= keep
            p.vv *= keep
            if (ring) {
              p.u = ju
              p.v = jv - 0.06
              if (p.side === 0) ringers++
              w.shout(p.side ? "They got a ringer" : "Ringer!", p.side === 1)
              w.sound("bells")
            } else w.sound("thud")
          }
          continue
        }
        const v = hypot(p.vu, p.vv)
        if (v < 0.02) {
          p.vu = p.vv = 0
          continue
        }
        moving = true
        const slow = max(0, v - R.drag * (twisted("slick") ? 0.8 : 1) * dt) / v
        p.vu *= slow
        p.vv *= slow
        p.u += p.vu * dt
        p.v += p.vv * dt
        p.yaw += v * dt * 1.4
        if (R.goal === "jack") {
          // Boards down both sides.
          if (abs(p.u) > R.half - R.r) {
            p.u = sign(p.u) * (R.half - R.r)
            p.vu *= -0.5
          }
          if (p.v > R.long - R.r) {
            p.v = R.long - R.r
            p.vv *= -0.35
            p.vu *= 0.5
          }
        } else if (
          R.goal === "board" &&
          (abs(p.u) > R.half + 0.1 || p.v > R.long + 0.3)
        ) {
          p.live = false
          p.prop.show(false)
        }
      }
      // Knocking into each other.
      if (!R.loft)
        for (let i = 0; i < list.length; i++)
          for (let j = i + 1; j < list.length; j++) {
            const a = list[i],
              b = list[j],
              du = b.u - a.u,
              dv = b.v - a.v,
              d = hypot(du, dv)
            if (!a.live || !b.live || d > R.r * 2 || d < 1e-6) continue
            const nu = du / d,
              nv = dv / d,
              hit = (a.vu - b.vu) * nu + (a.vv - b.vv) * nv,
              deep = (R.r * 2 - d) / 2
            a.u -= nu * deep
            a.v -= nv * deep
            b.u += nu * deep
            b.v += nv * deep
            if (hit <= 0) continue
            const q = hit * 0.93
            a.vu -= q * nu
            a.vv -= q * nv
            b.vu += q * nu
            b.vv += q * nv
            if (hit > 0.3) w.sound("tick")
          }
      if (jack) {
        for (const p of list) {
          const du = ju - p.u,
            dv = jv - p.v,
            d = hypot(du, dv) || 1e-6
          if (d > R.r + 0.06) continue
          const hit = (p.vu * du + p.vv * dv) / d
          ju = p.u + (du / d) * (R.r + 0.065)
          jv = p.v + (dv / d) * (R.r + 0.065)
          if (hit > 0) {
            jvu = (du / d) * hit * 1.25
            jvv = (dv / d) * hit * 1.25
            p.vu *= 0.82
            p.vv *= 0.82
            w.sound("tick")
          }
        }
        const v = hypot(jvu, jvv)
        if (v > 0.02) {
          moving = true
          const slow = max(0, v - R.drag * 1.1 * dt) / v
          jvu *= slow
          jvv *= slow
          ju = clamp(ju + jvu * dt, -R.half + 0.07, R.half - 0.07)
          jv = clamp(jv + jvv * dt, 2, R.long - 0.07)
        }
      }
      return moving
    }
    // Where it's going to end up, for the marks on the ground and for whoever is
    // playing against you.
    const stop = (p: number) =>
      R.loft
        ? ((p * R.vmax) ** 2 * sin(2 * R.loft)) / 9.8 + 0.9
        : (p * R.vmax) ** 2 / (2 * R.drag) + 0.4
    return {
      frame(dt, time) {
        t += dt
        up = max(0, up - dt * 1.4)
        const yours = turn === 0
        if (state === "aim" && yours) {
          angle = clamp(angle + k.x * dt * 0.16 + k.dx * 0.5, -0.24, 0.24)
          if (k.hits && t > 0.2) {
            state = "power"
            power = 0
            t = 0
          }
        } else if (state === "power" && yours) {
          angle = clamp(angle + k.x * dt * 0.05, -0.24, 0.24)
          // Up, and back down if they wait.
          const q =
            t *
            mix(0.5, 0.78, lv) *
            (R.loft ? 0.62 : 1) *
            (twisted("quick") ? 1.2 : 1)
          power = 1 - abs((q % 2) - 1)
          if (!k.main) send(angle + wild() * 0.004, max(0.12, power))
        } else if (state === "aim") {
          // Theirs. Straight at it, or straight at whatever of yours is closer.
          if (!think) {
            think = any(0.8, 1.4)
            const best = list
                .filter((p) => p.side === 0 && p.live)
                .sort(
                  (a, b) =>
                    hypot(a.u - ju, a.v - jv) - hypot(b.u - ju, b.v - jv),
                )[0],
              bump =
                !R.loft &&
                best &&
                random() < 0.2 + lv * 0.25 &&
                (R.goal === "board"
                  ? zone(best.u, best.v) > 0
                  : hypot(best.u - ju, best.v - jv) < 0.5),
              tu = bump ? best.u : R.goal === "board" ? any(-0.2, 0.2) : ju,
              tv = bump ? best.v + 1.6 : R.goal === "board" ? R.long - 2.4 : jv,
              miss = mix(1.8, 0.36, lv) * (R.loft ? 1.7 : 1)
            sureA = Math.atan2(tu, tv - 0.4) + wild() * 0.045 * miss
            sureP =
              need(hypot(tu, tv - (R.loft ? 0.9 : 0.4))) *
              (1 + wild() * 0.085 * miss)
          }
          if (t > think) {
            think = 0
            send(sureA, clamp(sureP, 0.1, 1))
          }
        } else if (state === "roll") {
          let going = false
          for (let i = 0; i < 4; i++) going = roll(dt / 4) || going
          if ((!going && t > 0.5) || t > 14) {
            // Whoever isn't winning throws, while they have any left.
            const now = tally(),
              ahead =
                now[0] === now[1]
                  ? (list[list.length - 1].side as 0 | 1)
                  : now[0] > now[1]
                    ? 0
                    : 1
            const next = (
              R.goal === "jack" ? 1 - ahead : 1 - list[list.length - 1].side
            ) as 0 | 1
            turn = left(next) ? next : ((1 - next) as 0 | 1)
            state = left(turn) ? "aim" : "tally"
            t = 0
          }
        } else if (state === "tally") {
          if (!took) {
            took = 1
            const got = tally()
            score[0] += got[0]
            score[1] += got[1]
            const d = got[0] - got[1]
            saw(d > 0, 2)
            w.shout(
              d
                ? d > 0
                  ? `${got[0]} to you`
                  : `${got[1]} to them`
                : got[0]
                  ? `${got[0]} each`
                  : "Nothing in it",
              d < 0,
            )
            w.sound(d > 0 ? "all" : "thud")
            if (d > 0) cheer(bits, X(ju, jv), home + 0.6, Z(ju, jv), 30)
            if (d) first = d > 0 ? 0 : 1
          }
          if (t > 2.4) {
            took = 0
            end++
            // Level after the last one means one more.
            if (end >= R.ends && (score[0] !== score[1] || end >= R.ends + 3))
              state = "over"
            else fresh()
          }
        }
        if (state === "over" && !told) {
          told = true
          const d = score[0] - score[1]
          w.shout(d > 0 ? "You win" : d ? "They win" : "All square", d < 0)
          w.sound(d > 0 ? "roar" : "horn")
          w.done({
            score: matched(
              d > 0,
              d > 0
                ? d / (R.goal === "board" ? 40 : 6)
                : clamp(0.8 + d / (R.goal === "board" ? 60 : 10)),
            ),
            text:
              d > 0
                ? R.won
                : d
                  ? R.lost
                  : "Call it a draw, and call it dinner.",
            rows: [
              ["Final", `${score[0]}–${score[1]}`],
              ["Ends", String(end)],
              ...(R.goal === "stake"
                ? ([["Ringers", String(ringers)]] as [string, string][])
                : []),
            ],
          })
        }
        // ------------------------------------------------------------- drawing
        list.forEach((p, i) => {
          const spin = R.goal === "jack" ? p.yaw * 2 : 0
          put(
            p.prop,
            p.u,
            home +
              p.h +
              (R.goal === "jack" ? R.r : 0.02) +
              (R.loft ? i * 0.012 : 0),
            p.v,
            R.goal === "jack" ? 0 : p.yaw * 0.3,
            spin,
          )
        })
        if (jack) put(jack, ju, home + 0.065, jv, 0, (ju + jv) * 14)
        const at = (who: typeof mine, side: 0 | 1) => {
          const on = turn === side && state !== "tally" && state !== "over",
            u = on ? -0.42 : side ? 2.5 : -2.3,
            v = on ? -0.1 : 0.3,
            swing = on ? (state === "power" ? power : up) : 0
          s.pose(who, X(u, v), low(u, v), Z(u, v), R.yaw, 0, 0, time, {
            arm: swing * 0.8,
            pitch: on && up > 0 ? up * 0.4 : 0.05,
            wave:
              state === "over" &&
              (side ? score[1] > score[0] : score[0] > score[1])
                ? 1
                : 0,
          })
        }
        at(mine, 0)
        at(foe, 1)
        const last = list[list.length - 1],
          chase = (state === "roll" && last) || state === "tally"
        if (chase) {
          const v = state === "tally" ? jv - 0.6 : clamp(last.v, 0, R.long),
            u = state === "tally" ? ju : last.u
          aim(
            f,
            X(u * 0.4 + 0.8, max(1, v - 3.1)),
            home + 2,
            Z(u * 0.4 + 0.8, max(1, v - 3.1)),
            X(u * 0.8, max(v + 1.4, 6)),
            home,
            Z(u * 0.8, max(v + 1.4, 6)),
            1 - exp(-dt * (state === "tally" ? 4 : 7)) || 1,
          )
        } else
          aim(
            f,
            X(0.95, -3.7),
            home + 2.7,
            Z(0.95, -3.7),
            X(angle * 3, R.long * 0.62),
            home + 0.1,
            Z(angle * 3, R.long * 0.62),
            1 - exp(-dt * 5) || 1,
          )
        bits.draw(dt, home, (dot) => {
          if (yours && (state === "aim" || state === "power"))
            for (let i = 1; i < 22; i++) {
              const q =
                state === "power"
                  ? (i / 21) * stop(power)
                  : i * 0.42 + ((time * 1.2) % 0.42)
              if (state === "aim" && i > 14) break
              dot(
                X(sin(angle) * q, 0.4 + cos(angle) * q),
                home + 0.05,
                Z(sin(angle) * q, 0.4 + cos(angle) * q),
                i === 21 ? 0.14 : 0.07,
                i === 21 ? 0xff5a6a : 0xffd04a,
                0.9,
              )
            }
          // Whichever is nearest, as it stands.
          if (R.goal !== "board" && state !== "over") {
            const best = list
              .filter((p) => p.live && !p.h)
              .sort(
                (a, b) => hypot(a.u - ju, a.v - jv) - hypot(b.u - ju, b.v - jv),
              )[0]
            if (best && state !== "roll")
              dot(
                X(best.u, best.v),
                home + 0.5 + sin(time * 5) * 0.05,
                Z(best.u, best.v),
                0.12,
                best.side ? 0x6ab8ff : 0xffd04a,
                1,
              )
          }
        })
        // --------------------------------------------------------- for the bots
        const tv = R.goal === "board" ? R.long - 2.4 : jv,
          want = need(tv - (R.loft ? 0.9 : 0.4))
        probe.me = { x: angle, z: power } as typeof probe.me
        probe.to = {
          x: Math.atan2(R.goal === "board" ? 0 : ju, tv - 0.4),
          z: want,
        }
        cue(yours ? (state === "aim" ? 1 : state === "power" ? 2 : 0) : 0)
        const now = tally()
        f.big = `${score[0]}–${score[1]}`
        f.small =
          state === "over"
            ? ""
            : `End ${min(end + 1, R.ends + 3)} of ${R.ends}, ${left(0)} left${now[0] - now[1] ? `, ${now[0] > now[1] ? "you" : "they"} have it` : ""}`
        f.main = yours
          ? state === "aim"
            ? R.verb
            : state === "power"
              ? "Let go"
              : ""
          : ""
        f.second = ""
        f.bar = state === "power" && yours ? power : -1
        // Only the easy levels say how hard is right.
        const help = mix(0.055, 0.02, lv)
        f.lo = want - help
        f.hi = want + help
        return f
      },
      drop() {
        e.empty(null)
        kit.drop()
      },
    }
  }
// ----------------------------------------------------------------- the three
const boule = (c: number): Bit[] => {
  const r = 0.12
  return [
    [0, -r, 0, r * 1.4, r * 2, r * 1.4, c, 0.25],
    [0, -r * 0.7, 0, r * 2, r * 1.4, r * 1.4, c, 0.25],
    [0, -r * 0.7, 0, r * 1.4, r * 1.4, r * 2, 0xfff6ec, 0.25],
  ]
}
export const bocce = bowls({
  title: "Bocce",
  at: [8, -690],
  yaw: PI / 2,
  half: 1.8,
  long: 20,
  each: 4,
  ends: 4,
  r: 0.12,
  drag: 1.5,
  vmax: 8.6,
  goal: "jack",
  piece: (s) => boule(s ? 0x2f74c0 : 0xc5203a),
  lane: [
    [0, 0, 10, 3.8, 0.12, 21, 0xa88a68],
    [-1.95, 0, 10, 0.16, 0.36, 21.2, 0xa8683f],
    [1.95, 0, 10, 0.16, 0.36, 21.2, 0xa8683f],
    [0, 0, 20.5, 4, 0.36, 0.16, 0xa8683f],
    [0, 0.1, 0.35, 3.6, 0.03, 0.08, 0xfff6ec, 0.3],
  ],
  deck: 0.12,
  verb: "How hard",
  won: "Four old men at the next lane nodded. That’s the whole prize.",
  lost: "They brought their own set. That should have been a sign.",
})
export const shuffleboard = bowls({
  title: "Shuffleboard",
  at: [-1217, -31.6],
  yaw: PI / 2,
  half: 0.9,
  long: 12,
  each: 4,
  ends: 3,
  r: 0.15,
  drag: 1.05,
  vmax: 6.1,
  goal: "board",
  piece: (s) => [
    [0, 0, 0, 0.3, 0.06, 0.2, s ? 0x2a2440 : 0xffd04a, 0.3],
    [0, 0, 0, 0.2, 0.06, 0.3, s ? 0x2a2440 : 0xffd04a, 0.3],
    [0, 0.05, 0, 0.12, 0.03, 0.12, s ? 0x6ab8ff : 0xc5203a, 0.4],
  ],
  lane: [
    [0, 0, 6, 2.1, 0.14, 13, 0x2f8f76, 0.1],
    [-1.1, 0, 6, 0.1, 0.18, 13, 0xfff6ec],
    [1.1, 0, 6, 0.1, 0.18, 13, 0xfff6ec],
    ...[
      [8, 1.2, 0xffe07a],
      [9.2, 0.9, 0xffc08a],
      [10.1, 0.9, 0xf0a090],
      [11, 0.9, 0x6a4a6a],
    ].map(([v, d, c], i): Bit => {
      const wide = 0.2 + ((v - 8 + d / 2) / 3.9) * 0.65
      return [
        0,
        0.141 + i * 0.001,
        v + d / 2,
        wide * 2,
        0.012,
        d - 0.05,
        c,
        0.3,
      ]
    }),
  ],
  deck: 0.14,
  verb: "How hard",
  won: "Cruise ships will hear about this.",
  lost: "It’s the ten off at the back that gets everybody.",
})
export const horseshoes = bowls({
  title: "Horseshoes",
  at: [-4, -674],
  yaw: PI / 2,
  half: 1.2,
  long: 12.2,
  each: 2,
  ends: 5,
  r: 0.1,
  drag: 5,
  vmax: 12.4,
  loft: 0.62,
  goal: "stake",
  piece: (s) => {
    const c = s ? 0x4a90e2 : 0xe0364e
    return [
      [-0.09, 0, 0, 0.035, 0.03, 0.2, c, 0.3],
      [0.09, 0, 0, 0.035, 0.03, 0.2, c, 0.3],
      [0, 0, -0.1, 0.15, 0.03, 0.035, c, 0.3],
    ]
  },
  lane: [
    [0, 0, 11.2, 2, 0.1, 2.4, 0xa08258],
    [0, 0, 12.45, 2.2, 0.3, 0.14, 0x8a5636],
    [-1.05, 0, 11.2, 0.12, 0.18, 2.5, 0x8a5636],
    [1.05, 0, 11.2, 0.12, 0.18, 2.5, 0x8a5636],
    [0, 0.1, 11.2, 0.07, 0.46, 0.07, 0xcfd2e4, 0.3],
    [0, 0, 0.35, 1.8, 0.05, 0.08, 0xfff6ec, 0.3],
  ],
  deck: 0.1,
  verb: "How hard",
  won: "Close counts, and so did the ringers.",
  lost: "Close counts. Theirs were closer.",
})
