import type { Bit, Prop } from "./engine"
import { edge, matched, saw, twisted } from "./ladder"
import { athlete, cue, inks, setup } from "./meet"
import {
  aim,
  any,
  cheer,
  clamp,
  clock,
  ease,
  mix,
  wild,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { probe } from "./romp"

// Two sides and a ball. Soccer, field hockey, lacrosse, broomball, water polo,
// ultimate and rugby are all this file with different rules turned on: what carries
// the ball, how anybody may move while they have it, and what counts as a score.
// You are always whoever is on the ball, or nearest to it.
const { sin, cos, min, max, abs, PI, hypot, atan2, sign, random, floor } = Math
type Rules = {
  title: string
  // The middle of it, which way it runs, and half how long and wide it is.
  at: P2
  turn: number
  long: number
  wide: number
  // A mouth to put it in, half as wide as this and this high, or an end to carry it to.
  goal?: { half: number; high: number; in: number }
  end?: number
  // Metres a second, and how quickly anybody changes their mind.
  run: number
  grip: number
  // How far off the ground it's carried, how hard it goes, and what stops it.
  carry: "feet" | "stick" | "hand" | "head"
  hold: number
  pass: number
  loft: number
  shot: number
  drag: number
  // Standing still with it, and for how long.
  stall?: number
  // Nothing thrown forward, and this many tackles.
  tackles?: number
  // It has to come down in somebody's hands.
  drops?: boolean
  on: "turf" | "lawn" | "ice" | "water"
  ball: Bit[]
  tool?: Bit[]
  half: number
  worth: number
  word: string
  // What to say about it afterwards.
  won: string
  lost: string
}
type Man = {
  x: number
  z: number
  vx: number
  vz: number
  yaw: number
  beat: number
  side: 0 | 1
  keep: boolean
  // Where they belong, as shares of the pitch.
  hx: number
  hz: number
  stun: number
  cool: number
  reach: number
  think: number
  dive: number
}
const angle = (a: number) => atan2(sin(a), cos(a))
export const squad =
  (R: Rules) =>
  (w: Field): Sport => {
    const { engine: e, hands: k } = w,
      s = setup(w, 48, 200, 140),
      { f, bits, kit } = s,
      lv = edge(1),
      C = cos(R.turn),
      S = sin(R.turn),
      // From the pitch to the city. It runs along its own x.
      X = (x: number, z: number) => R.at[0] + x * C + z * S,
      Z = (x: number, z: number) => R.at[1] - x * S + z * C,
      level =
        R.on === "ice"
          ? 0.3
          : R.on === "water"
            ? -0.62
            : max(
                ...[-1, 0, 1].flatMap((i) =>
                  [-1, 0, 1].map(
                    (j) =>
                      w.ground.low(
                        X((i * R.long) / 2, (j * R.wide) / 2),
                        Z((i * R.long) / 2, (j * R.wide) / 2),
                      ) ?? -9,
                  ),
                ),
              ),
      Y = (x: number, z: number) =>
        (R.on === "lawn" ? (w.ground.low(X(x, z), Z(x, z)) ?? level) : level) +
        0.03,
      put = (
        p: Prop,
        x: number,
        y: number,
        z: number,
        yaw = 0,
        pitch = 0,
        roll = 0,
      ) => p.at(X(x, z), y, Z(x, z), yaw + R.turn, pitch, roll),
      // Their shirts are never yours.
      theirs = inks[2 + floor(lv * 5)],
      N = 5,
      // A disc takes its time coming down.
      G = R.stall ? 6 : 9.8,
      GX = R.long - (R.goal?.in ?? 0),
      bodies = Array.from({ length: N * 2 }, (_, i) =>
        kit.figure(
          i < N
            ? athlete(40 + i * 7, i ? 0xc5203a : 0xffd04a, 0xfff6ec)
            : athlete(90 + i * 5, i === N ? 0x2fb0a8 : theirs, 0x2a2440),
        ),
      ),
      mine = kit.figure(w.body),
      tools = R.tool ? bodies.map(() => kit.make(R.tool!)) : [],
      myTool = R.tool ? kit.make(R.tool) : null,
      ball = kit.make(R.ball),
      men: Man[] = Array.from({ length: N * 2 }, (_, i) => {
        const j = i % N,
          spots: P2[] = R.goal
            ? [
                [-0.93, 0],
                [-0.42, -0.42],
                [-0.42, 0.42],
                [0.18, -0.32],
                [0.18, 0.38],
              ]
            : [
                [-0.3, 0],
                [-0.36, -0.42],
                [-0.36, 0.42],
                [-0.44, -0.78],
                [-0.44, 0.78],
              ]
        return {
          x: 0,
          z: 0,
          vx: 0,
          vz: 0,
          yaw: 0,
          beat: random() * 6,
          side: i < N ? 0 : 1,
          keep: !!R.goal && j === 0,
          hx: spots[j][0],
          hz: spots[j][1],
          stun: 0,
          cool: 0,
          reach: 0,
          think: 0,
          dive: 0,
        } as Man
      })
    // ------------------------------------------------------------ the pitch
    const L = R.long,
      W = R.wide,
      ink = R.on === "ice" ? 0xc5203a : 0xfff6ec,
      lines: Bit[] = []
    if (R.on === "water") {
      for (let i = 0; i <= 26; i++)
        for (const q of [-1, 1]) {
          lines.push([
            -L + (i / 26) * L * 2,
            0.5,
            q * W,
            0.5,
            0.24,
            0.24,
            i % 4 ? 0xfff6ec : 0xc5203a,
            0.4,
          ])
          if (i <= 14)
            lines.push([
              q * L,
              0.5,
              -W + (i / 14) * W * 2,
              0.24,
              0.24,
              0.5,
              0xffd04a,
              0.4,
            ])
        }
    } else {
      const y = R.on === "ice" ? 0.01 : 0.02,
        bar = (x: number, z: number, a: number, b: number): Bit => [
          x,
          y,
          z,
          a,
          0.03,
          b,
          ink,
          0.35,
        ]
      if (R.on === "ice")
        lines.push([0, -0.05, 0, L * 2 + 2, 0.06, W * 2 + 2, 0xe4f2ff, 0.2])
      lines.push(
        bar(0, -W, L * 2, 0.12),
        bar(0, W, L * 2, 0.12),
        bar(-L, 0, 0.12, W * 2),
        bar(L, 0, 0.12, W * 2),
        bar(0, 0, 0.12, W * 2),
      )
      if (R.end)
        lines.push(
          bar(-L + R.end, 0, 0.12, W * 2),
          bar(L - R.end, 0, 0.12, W * 2),
        )
      if (R.goal)
        for (const q of [-1, 1])
          lines.push(
            bar(q * (GX - 4.5), 0, 0.12, 11),
            bar(q * (GX - 2.25), 5.5, 4.5, 0.12),
            bar(q * (GX - 2.25), -5.5, 4.5, 0.12),
          )
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * PI * 2
        lines.push([
          cos(a) * 3.4,
          y,
          sin(a) * 3.4,
          0.12,
          0.03,
          1.08,
          ink,
          0.35,
          a,
        ])
      }
      // Something to bounce it off, on the ice.
      if (R.on === "ice")
        for (const q of [-1, 1])
          lines.push(
            [0, 0, q * (W + 0.3), L * 2 + 1.2, 0.8, 0.4, 0xfffaff, 0.3],
            [q * (L + 0.3), 0, 0, 0.4, 0.8, W * 2 + 1.2, 0xfffaff, 0.3],
          )
    }
    if (R.goal) {
      const { half: h, high: H } = R.goal,
        lift = R.on === "water" ? 0.5 : 0
      for (const q of [-1, 1]) {
        const p = 0.14
        lines.push(
          [q * GX, lift, -h, p, H, p, white(q), 0.4],
          [q * GX, lift, h, p, H, p, white(q), 0.4],
          [q * GX, lift + H - p, 0, p, p, h * 2 + p, white(q), 0.4],
          ...Array.from({ length: 7 }, (_, i): Bit => [
            q * (GX + 1.1),
            lift,
            -h + (i / 6) * h * 2,
            0.04,
            H * 0.85,
            0.04,
            0xcfc6e0,
          ]),
          ...Array.from({ length: 5 }, (_, i): Bit => [
            q * (GX + 1.1),
            lift + 0.2 + (i / 5) * H * 0.85,
            0,
            0.04,
            0.04,
            h * 2,
            0xcfc6e0,
          ]),
          ...[-1, 1].flatMap((z): Bit[] =>
            Array.from({ length: 3 }, (_, i): Bit => [
              q * (GX + 0.55),
              lift + 0.2 + (i / 3) * H * 0.85,
              z * h,
              1.1,
              0.04,
              0.04,
              0xcfc6e0,
            ]),
          ),
        )
      }
    } else if (R.tackles)
      for (const q of [-1, 1])
        for (const z of [-2.8, 2.8])
          lines.push(
            [q * L, 0, z, 0.2, 7.5, 0.2, white(q), 0.4],
            [q * L, 3, 0, 0.2, 0.2, 5.6, white(q), 0.4],
          )
    put(kit.make(lines), 0, level + (R.on === "water" ? 0 : 0.03), 0)
    const r = max(L, W) + 6
    e.empty([R.at[0] - r, R.at[0] + r, R.at[1] - r, R.at[1] + r])
    // --------------------------------------------------------------- the ball
    const b = {
        x: 0,
        z: 0,
        h: 0,
        vx: 0,
        vz: 0,
        vh: 0,
        who: -1,
        last: 0,
        to: -1,
        spin: 0,
        free: 0,
      },
      score = [0, 0]
    let me = 3,
      phase: "kick" | "play" | "scored" | "ruck" | "break" | "over" = "kick",
      t = 0,
      left = R.half,
      part = 1,
      wind = -1,
      stall = 0,
      downs = 0,
      poss = 0 as 0 | 1,
      shots = 0,
      steals = 0,
      passes = 0,
      told = false,
      extra = false,
      cx = 0,
      cz = 0,
      fend = 0,
      // How long whoever has it has had it. Nobody loses it in the first half second.
      held = 0
    const lineUp = (first: 0 | 1) => {
      poss = first
      phase = "kick"
      t = 0
      men.forEach((m) => {
        const d = m.side ? -1 : 1
        m.x = m.hx * L * d * (R.goal ? (m.hx > 0 ? -0.12 : 1) : 1.4)
        m.z = m.hz * W
        m.vx = m.vz = m.stun = m.cool = m.dive = 0
        m.yaw = m.side ? -PI / 2 : PI / 2
      })
      const c = first * N + (R.goal ? 3 : 0)
      men[c].x = 0
      men[c].z = 0
      give(c)
      downs = 0
      wind = -1
    }
    const give = (i: number) => {
      const was = b.who
      b.who = i
      b.to = -1
      b.vx = b.vz = b.vh = 0
      b.h = R.hold
      stall = 0
      held = 0
      const m = men[i]
      m.think = any(0.35, 0.9)
      if (men[i].side !== men[b.last].side || was < 0) wind = -1
      if (men[i].side !== poss) {
        poss = men[i].side
        downs = 0
        if (poss === 0) steals++
      } else if (b.last !== i && poss === 0) passes++
      b.last = i
      if (m.side === 0) me = i
    }
    const loose = (vx: number, vz: number, vh: number, cool = 0.35) => {
      if (b.who >= 0) {
        men[b.who].cool = cool
        b.last = b.who
      }
      b.who = -1
      b.vx = vx
      b.vz = vz
      b.vh = vh
      b.free = 0
    }
    // Where it will come down to somebody's hands, or near enough.
    const lands = (): P2 => {
      const s_ =
        R.stall && b.who < 0
          ? max(
              0,
              (b.vh + Math.sqrt(max(0, b.vh ** 2 + 2 * G * (b.h - 1.2)))) / G,
            )
          : 0.3
      return [b.x + b.vx * s_, b.z + b.vz * s_]
    }
    // Leads them a little, and gets it over anybody close.
    const passTo = (i: number, j: number, err = 0) => {
      const a = men[i],
        c = men[j],
        d = hypot(c.x - a.x, c.z - a.z),
        time = d / R.pass,
        brim = R.stall ? 1.6 : 0.5,
        tx = clamp(
          c.x + c.vx * time * 0.85 + wild() * err,
          -L + brim,
          L - brim,
        ),
        tz = clamp(
          c.z + c.vz * time * 0.85 + wild() * err,
          -W + brim,
          W - brim,
        ),
        far = hypot(tx - a.x, tz - a.z) || 1
      loose(
        ((tx - a.x) / far) * R.pass,
        ((tz - a.z) / far) * R.pass,
        R.loft ? (G * (far / R.pass)) / 2 + R.loft * 0.1 : 0,
      )
      b.to = j
      w.sound(R.carry === "feet" ? "thud" : "toss")
    }
    const shoot = (i: number, power: number, z: number) => {
      const a = men[i],
        q = a.side ? -1 : 1,
        v = R.shot * mix(0.66, 1.08, power),
        d = hypot(q * GX - a.x, z - a.z) || 1,
        time = d / v,
        rise = power > 0.92 ? 1 + (power - 0.92) * 14 : power
      const gone = clamp(time, 0.12, 2)
      loose(
        ((q * GX - a.x) / d) * v,
        ((z - a.z) / d) * v,
        (R.goal!.high * 0.62 * rise - R.hold + 4.9 * gone * gone) / gone,
      )
      w.sound(R.carry === "feet" ? "thump" : "toss")
      if (!a.side) shots++
    }
    // Whoever is best placed in the direction somebody is pushing.
    const mate = (i: number, ax: number, az: number) => {
      const a = men[i]
      let best = -1,
        most = -1e9
      men.forEach((c, j) => {
        if (j === i || c.side !== a.side || c.stun > 0) return
        const dx = c.x - a.x,
          dz = c.z - a.z,
          d = hypot(dx, dz) || 1,
          q = a.side ? -1 : 1
        if (R.tackles && dx * q > -0.2) return
        if (d < 3 || d > (R.loft ? 34 : 26)) return
        // Somebody standing in the way is worth a good deal.
        let clear = 1
        for (const o of men) {
          if (o.side === a.side) continue
          const u = clamp(((o.x - a.x) * dx + (o.z - a.z) * dz) / (d * d)),
            near = hypot(a.x + dx * u - o.x, a.z + dz * u - o.z)
          if (u > 0.1) clear = min(clear, near / 2.4)
        }
        const v =
          ((dx * ax + dz * az) / d) * 2.2 +
          clear * 1.5 -
          abs(d - 12) * 0.03 +
          ((dx * q) / d) * 0.4 -
          (c.keep ? 1.2 : 0)
        if (v > most) {
          most = v
          best = j
        }
      })
      return best
    }
    const goalFor = (side: 0 | 1, n: number, text?: string) => {
      score[side] += n
      phase = "scored"
      t = 0
      b.who = -1
      saw(side === 0, 2)
      w.shout(
        text ??
          (side
            ? `They score. ${score[0]}–${score[1]}`
            : `${R.word} ${score[0]}–${score[1]}`),
        side === 1,
      )
      w.sound(side ? "gasp" : "roar")
      if (!side) cheer(bits, X(b.x, b.z), level + 2, Z(b.x, b.z), 60)
    }
    const out = (to: 0 | 1, x: number, z: number, text: string) => {
      // The other side's, from there.
      w.sound("whistle")
      w.shout(text, to === 1)
      let n = -1,
        d = 1e9
      men.forEach((m, i) => {
        const l = hypot(m.x - x, m.z - z)
        if (m.side === to && !m.keep && l < d) {
          d = l
          n = i
        }
      })
      men[n].x = clamp(x, -L + 0.6, L - 0.6)
      men[n].z = clamp(z, -W + 0.6, W - 0.6)
      men.forEach((m) => {
        const l = hypot(m.x - men[n].x, m.z - men[n].z)
        if (m.side !== to && l < 4) {
          m.x += ((m.x - men[n].x) / (l || 1)) * (4 - l)
          m.cool = 0.8
        }
      })
      give(n)
      t = 0
    }
    lineUp(0)
    w.shout(R.title)
    let down = -1
    const step = (dt: number, time: number) => {
      const live = phase === "play"
      // ------------------------------------------------------------ who I am
      if (b.who >= 0 && men[b.who].side === 0) me = b.who
      else if (live) {
        let n = me,
          d =
            hypot(men[me].x - b.x - b.vx * 0.3, men[me].z - b.z - b.vz * 0.3) -
            1.4
        men.slice(0, N).forEach((m, i) => {
          if (m.keep || m.stun > 0) return
          const l = hypot(m.x - b.x - b.vx * 0.3, m.z - b.z - b.vz * 0.3)
          if (l < d) {
            d = l
            n = i
          }
        })
        if (b.to >= 0 && men[b.to].side === 0) n = b.to
        me = n
      }
      // ------------------------------------------------- everybody, one at a time
      const chaser = [-1, -1]
      for (const side of [0, 1]) {
        let d = 1e9
        men.forEach((m, i) => {
          if (m.side !== side || m.keep || m.stun > 0) return
          const l = hypot(m.x - b.x - b.vx * 0.35, m.z - b.z - b.vz * 0.35)
          if (l < d) {
            d = l
            chaser[side] = i
          }
        })
      }
      men.forEach((m, i) => {
        m.stun = max(0, m.stun - dt)
        m.cool = max(0, m.cool - dt)
        m.think -= dt
        m.dive = max(0, m.dive - dt)
        m.reach = max(0, m.reach - dt * 3)
        const q = m.side ? -1 : 1,
          has = b.who === i,
          ours = poss === m.side,
          skill = m.side ? mix(0.25, 1, lv) : 0.62
        let tx = 0,
          tz = 0,
          v = R.run * (m.side ? mix(0.86, 1.05, lv) : 0.92)
        if (i === me && live) {
          // Yours. Up the screen is away from us.
          tx = k.x
          tz = -k.y
          const l = max(1, hypot(tx, tz))
          v =
            R.run *
            (k.fast ? 1.16 : 1) *
            (has ? (R.tackles ? 0.83 : 0.92) : 1.02)
          tx = (tx / l) * v
          tz = (tz / l) * v
          if (R.stall && b.to === i && b.who < 0 && !k.x && !k.y) {
            // Under it, unless they have a better idea.
            const [u, v_] = lands(),
              d = hypot(u - m.x, v_ - m.z) || 1
            tx = ((u - m.x) / d) * v * min(1, d)
            tz = ((v_ - m.z) / d) * v * min(1, d)
          }
          if (R.stall && has) tx = tz = 0
        } else if (live) {
          let gx = 0,
            gz = 0
          if (m.keep) {
            // Off the line a little, square to the ball.
            const a = atan2(b.z, b.x + q * GX)
            gx = -q * GX + q * 1.2
            gz = clamp(
              b.z * 0.34 + sin(a) * 0.6,
              -R.goal!.half * 0.85,
              R.goal!.half * 0.85,
            )
            if (b.who < 0 && b.vx * q < -3) {
              const s_ = (-q * GX - b.x) / b.vx
              if (s_ > 0 && s_ < 1.2)
                gz = clamp(b.z + b.vz * s_, -R.goal!.half, R.goal!.half)
            }
            v = R.run * mix(0.62, 0.98, skill)
          } else if (has) {
            // Toward the other end, round whoever is in front.
            gx = q * L
            gz = m.z * (R.goal ? 0.4 : 0.9) + sin(time * 0.6 + i) * 3
            for (const o of men) {
              if (o.side === m.side || o.stun > 0) continue
              const dx = o.x - m.x,
                dz = o.z - m.z
              if (dx * q > -1 && hypot(dx, dz) < 6)
                gz += (dz > 0 ? -1 : 1) * (6 - hypot(dx, dz)) * 2.4
            }
            v *= 0.9
            if (R.stall) v = 0
          } else if (b.who < 0 && (b.to === i || i === chaser[m.side])) {
            const [u, v_] = lands()
            gx = u
            gz = v_
          } else if (
            !ours &&
            b.who >= 0 &&
            i === chaser[m.side] &&
            !(R.stall && hypot(m.x - b.x, m.z - b.z) < 2.6)
          ) {
            // Between them and home.
            const c = men[b.who]
            gx = c.x - q * 1
            gz = c.z
          } else if (!ours) {
            // Everybody else picks somebody up.
            const c = men[(m.side ? 0 : N) + (i % N)]
            gx = mix(c.x, -q * L * 0.6, R.stall ? 0.12 : 0.34)
            gz = mix(c.z, 0, 0.16)
          } else {
            // Ours, so get open.
            const c = b.who >= 0 ? men[b.who] : { x: b.x, z: b.z },
              lane = clamp(
                m.hz * W + sin(time * 0.5 + i * 2.1) * 4,
                -W + 1.4,
                W - 1.4,
              )
            gx = R.tackles
              ? c.x - q * (2.2 + (i % N) * 0.9)
              : clamp(
                  c.x +
                    q *
                      (m.hx * 13 +
                        (R.stall ? 7 + sin(time * 0.9 + i * 1.7) * 8 : 4)),
                  -L + 2,
                  L - (R.end ? 2.4 : 3),
                )
            gz = R.tackles ? clamp(c.z + m.hz * 12, -W + 1.2, W - 1.2) : lane
          }
          const dx = gx - m.x,
            dz = gz - m.z,
            d = hypot(dx, dz) || 1,
            s_ = min(1, d / 1.2)
          tx = (dx / d) * v * s_
          tz = (dz / d) * v * s_
        } else if (phase === "scored" || phase === "break") tx = tz = 0
        if (m.stun > 0) tx = tz = 0
        const g = R.grip * (twisted("slick") ? 0.5 : 1)
        m.vx = ease(m.vx, tx, g, dt)
        m.vz = ease(m.vz, tz, g, dt)
        // Elbow room.
        for (const o of men) {
          if (o === m) continue
          const dx = m.x - o.x,
            dz = m.z - o.z,
            d = hypot(dx, dz)
          if (d < 0.9 && d > 0.01) {
            m.x += (dx / d) * (0.9 - d) * 0.5
            m.z += (dz / d) * (0.9 - d) * 0.5
          }
        }
        // Whoever catches a disc keeps their feet in.
        const tight = R.stall && has ? 0.4 : R.on === "water" ? 0.3 : 0,
          ends = R.on === "water" ? L - 0.3 : tight ? L - 0.2 : L + 0.8
        m.x = clamp(m.x + m.vx * dt, -ends, ends)
        m.z = clamp(m.z + m.vz * dt, -W - 0.4 + tight * 2, W + 0.4 - tight * 2)
        const sp = hypot(m.vx, m.vz)
        m.beat += sp * dt * 1.25
        const face =
          has && i === me && R.stall
            ? atan2(k.x || 0.01, -k.y)
            : sp > 0.5
              ? atan2(m.vx, m.vz)
              : atan2(b.x - m.x, b.z - m.z)
        m.yaw += angle(face - m.yaw) * min(1, dt * 9)
      })
      if (!live) return
      // -------------------------------------------------------- with the ball
      if (b.who >= 0) {
        const i = b.who,
          m = men[i],
          q = m.side ? -1 : 1
        held += dt
        b.x = m.x + sin(m.yaw) * (R.carry === "head" ? 0.45 : 0.55)
        b.z = m.z + cos(m.yaw) * (R.carry === "head" ? 0.45 : 0.55)
        b.h = R.hold + (R.carry === "feet" ? abs(sin(m.beat)) * 0.06 : 0)
        if (R.end && !R.stall && m.x * q > L) {
          // Over the line with it.
          b.x = m.x
          return goalFor(m.side, R.worth)
        }
        if (abs(m.z) > W + 0.1 || abs(m.x) > L + 0.3)
          return out(m.side ? 0 : 1, m.x, m.z, "Out")
        if (R.stall) {
          stall += dt
          if (stall > R.stall)
            return out(m.side ? 0 : 1, m.x, m.z, "Stalled out")
        }
        // Somebody wants it back.
        men.forEach((o, j) => {
          if (o.side === m.side || o.stun > 0 || o.cool > 0 || b.who !== i)
            return
          const d = hypot(o.x - m.x, o.z - m.z)
          if (R.stall || held < 0.55) return
          const near = R.tackles ? 1.35 : 1.15,
            eager = (o.side ? mix(0.6, 2.2, lv) : 1.3) * (R.tackles ? 2.2 : 1)
          const tries =
            j === me
              ? k.hits > 0 && d < near + 0.9
              : d < near && random() < eager * dt
          if (!tries) return
          o.reach = 1
          if (R.tackles) {
            if (
              i === me &&
              fend > 0 &&
              j !== me &&
              random() < mix(0.7, 0.4, lv)
            ) {
              o.stun = 1.3
              fend = 0
              w.shout("Fended off")
              w.sound("thump")
              return
            }
            // Down, and the ball stays where it is for a moment.
            m.stun = o.stun = 0.9
            down = i
            downs++
            phase = "ruck"
            t = 0
            w.sound("thump")
            if (downs >= R.tackles) {
              w.shout("Turned over", m.side === 0)
              poss = m.side ? 0 : 1
            } else if (m.side === 0 && downs > 2)
              w.shout(`${R.tackles - downs} left`)
            return
          }
          const win =
            j === me ? mix(0.62, 0.42, lv) : o.side ? mix(0.22, 0.5, lv) : 0.3
          if (random() < win) {
            m.stun = 0.35
            m.cool = 0.9
            give(j)
            w.sound("tap")
            if (o.side === 0) w.shout("Won it")
          } else {
            o.cool = j === me ? 0.8 : 1.3
            if (j === me) o.stun = 0.35
            w.sound("thud")
          }
        })
        if (b.who !== i || phase !== "play") return
        if (i === me) {
          // ------------------------------------------------- my turn with it
          fend = max(0, fend - dt)
          if (R.goal) {
            if (k.hits) wind = 0
            if (wind >= 0) {
              wind = min(1, wind + dt / 0.75)
              if (k.lets || (!k.main && wind > 0.05)) {
                const p = wind
                wind = -1
                shoot(
                  i,
                  p,
                  -k.y * R.goal.half * 0.86 +
                    wild() * mix(0.3, 1.1, clamp((GX - m.x) / 22)),
                )
                return
              }
            }
          } else if (R.tackles) {
            if (k.hits && fend <= 0 && m.cool <= 0) {
              fend = 0.34
              m.cool = 2.4
              m.reach = 1
              w.sound("swish")
            }
          }
          if (k.hits2 || (R.stall && k.hits)) {
            const j = mate(
              i,
              k.x || (R.stall ? 0.4 : 0.2) * (R.tackles ? -1 : 1),
              -k.y,
            )
            if (j >= 0) {
              wind = -1
              passTo(i, j, R.stall ? 0.9 : 0.3)
            } else
              w.shout(R.tackles ? "Nobody behind you" : "Nobody open", true)
          }
        } else if (m.think < 0) {
          // --------------------------------------------- everybody else's turn
          m.think = any(0.25, 0.6)
          let press = 99
          for (const o of men)
            if (o.side !== m.side)
              press = min(press, hypot(o.x - m.x, o.z - m.z))
          const d = GX - m.x * q,
            skill = m.side ? lv : 0.5
          if (
            R.goal &&
            !m.keep &&
            d < 17 &&
            random() < (d < 10 ? 0.85 : 0.3 + skill * 0.3)
          )
            shoot(
              i,
              any(0.45, 0.88),
              (random() < 0.5 ? -1 : 1) * R.goal.half * mix(0.3, 0.82, skill) +
                wild() * mix(1.6, 0.6, skill),
            )
          else if (
            R.stall
              ? stall > mix(2.2, 0.8, skill)
              : m.keep || press < 2.4 || random() < 0.12
          ) {
            const j = mate(i, q, any(-0.7, 0.7))
            if (j >= 0) passTo(i, j, mix(1.9, 0.5, skill))
          }
        }
        return
      }
      // ------------------------------------------------------------- on its own
      b.free += dt
      const px = b.x
      b.x += b.vx * dt
      b.z += b.vz * dt
      b.h += b.vh * dt
      if (b.h > 0.12 || b.vh > 0) b.vh -= G * dt
      if (b.h <= 0.12 && b.vh < 0) {
        b.h = 0.12
        if (R.drops && b.free > 0.1)
          return out(men[b.last].side ? 0 : 1, b.x, b.z, "On the ground")
        b.vh = b.vh < -2 ? -b.vh * 0.42 : 0
        if (b.vh > 1) w.sound("tick")
      }
      const slow = Math.exp(-dt * (b.h > 0.2 ? 0.12 : R.drag))
      b.vx *= slow
      b.vz *= slow
      b.spin += hypot(b.vx, b.vz) * dt * 2
      // In, over or wide.
      if (R.goal)
        for (const q of [-1, 1]) {
          if ((px * q - GX) * (b.x * q - GX) > 0 || b.x * q < GX) continue
          const side: 0 | 1 = q > 0 ? 0 : 1,
            keep = men[side ? 0 : N],
            skill = side ? mix(0.55, 0.4, lv) : mix(0.3, 0.9, lv)
          if (abs(b.z) < R.goal.half && b.h < R.goal.high) {
            const far = abs(keep.z - b.z),
              quick = clamp(hypot(b.vx, b.vz) / R.shot, 0.4, 1.1)
            if (
              keep.stun <= 0 &&
              far <
                mix(0.75, 1.7, skill) *
                  (1.45 - quick * 0.5) *
                  (b.h > 1.7 ? 0.7 : 1)
            ) {
              keep.dive = 0.7
              keep.z = mix(keep.z, b.z, 0.8)
              give(side ? 0 : N)
              men[b.who].think = 0.9
              w.shout(side ? "Saved!" : "Saved", side === 0)
              w.sound(side ? "roar" : "gasp")
              return
            }
            return goalFor(side, R.worth)
          }
        }
      if (abs(b.x) > L || abs(b.z) > W) {
        if (R.on === "ice") {
          if (abs(b.x) > L) {
            b.x = sign(b.x) * L
            b.vx *= -0.55
          }
          if (abs(b.z) > W) {
            b.z = sign(b.z) * W
            b.vz *= -0.55
          }
        } else {
          const to: 0 | 1 = men[b.last].side ? 0 : 1
          if (R.goal && abs(b.x) > L - 0.1 && to === (b.x > 0 ? 1 : 0)) {
            // A goal kick.
            give(b.x > 0 ? N : 0)
            men[b.who].think = 0.8
            w.sound("whistle")
          } else out(to, b.x, b.z, R.stall ? "Out of bounds" : "Out")
          return
        }
      }
      // Whoever gets there.
      let who = -1,
        near = R.on === "water" ? 1.25 : R.stall ? 1.35 : 0.95
      men.forEach((m, i) => {
        if (m.stun > 0 || m.cool > 0 || b.h > (R.stall ? 2.7 : 2)) return
        if (R.stall && b.free < 0.12) return
        const d =
            hypot(m.x - b.x, m.z - b.z) +
            (i === b.to ? -0.3 : 0) +
            (m.side !== men[b.last].side
              ? mix(0.42, 0.12, m.side ? lv : 0.5)
              : 0),
          fast = hypot(b.vx, b.vz) > 15 && i !== b.to ? 0.35 : 0
        if (d + fast < near) {
          near = d + fast
          who = i
        }
      })
      if (who >= 0) {
        const m = men[who],
          q = m.side ? -1 : 1
        give(who)
        w.sound("tap")
        if (R.stall && R.end && m.x * q > L - R.end)
          return goalFor(m.side, R.worth)
      }
    }
    return {
      frame(dt, time) {
        t += dt
        f.big = `${score[0]}–${score[1]}`
        f.small = `${extra ? "Next one wins" : clock(left)}${R.tackles && poss === 0 ? `, tackle ${downs + 1} of ${R.tackles}` : ""}${R.stall && b.who === me ? `, stall ${floor(stall) + 1}` : ""}`
        const have = b.who === me && poss === 0
        f.main = have
          ? R.goal
            ? "Shoot"
            : R.tackles
              ? "Fend"
              : "Throw"
          : R.stall
            ? "Jump"
            : "Tackle"
        f.second = have ? "Pass" : "Switch"
        f.bar = wind >= 0 ? wind : -1
        f.lo = 0.62
        f.hi = 0.9
        cue(0)
        if (phase === "kick" && t > 1.1) {
          phase = "play"
          w.sound("whistle")
        } else if (phase === "ruck") {
          if (t > 0.95) {
            // Out to the nearest of whoever's it is now.
            let n = -1,
              d = 1e9
            const p = men[down]
            men.forEach((m, i) => {
              const l = hypot(m.x - p.x, m.z - p.z)
              if (m.side === poss && i !== down && l < d) {
                d = l
                n = i
              }
            })
            men[n].x = mix(men[n].x, p.x - (poss ? -1.6 : 1.6), 0.8)
            men[n].z = mix(men[n].z, p.z, 0.8)
            men[n].stun = 0
            men.forEach((m) => {
              // Everybody back onside.
              if (m.side !== poss && hypot(m.x - p.x, m.z - p.z) < 4) {
                m.cool = 0.7
                m.vx = poss ? -5 : 5
              }
            })
            if (men[n].side === poss && poss !== men[down].side) downs = 0
            const keep = downs
            give(n)
            downs = keep
            phase = "play"
          }
        } else if (phase === "scored" && t > 2.4) {
          if (extra) finish()
          else lineUp(b.x > 0 ? 1 : 0)
        } else if (phase === "break" && t > 2.4) {
          part++
          left = R.half
          lineUp(1)
          w.shout("Second half")
        }
        if (phase === "play" && !extra) {
          left -= dt
          if (left <= 0) {
            w.sound("whistle")
            if (part === 1) {
              phase = "break"
              t = 0
              w.shout("Half time")
            } else if (score[0] === score[1]) {
              extra = true
              left = 45
              w.shout("Next one wins")
            } else finish()
          }
        } else if (phase === "play" && extra && (left -= dt) <= 0) finish()
        if (k.hits2 && poss === 1 && phase === "play") {
          // The next nearest, for somebody who knows better.
          const o = men
            .map((m, i) => ({ i, d: hypot(m.x - b.x, m.z - b.z) }))
            .filter((v) => v.i < N && v.i !== me && !men[v.i].keep)
          me = o.sort((p, q) => p.d - q.d)[0].i
        }
        const n = max(1, Math.ceil(dt / 0.02))
        for (let i = 0; i < n; i++) step(dt / n, time)
        k.hits = 0
        // ------------------------------------------------------------ for the bots
        const m0 = men[me],
          foeD = min(...men.slice(N).map((m) => hypot(m.x - m0.x, m.z - m0.z)))
        probe.me = { x: m0.x, z: m0.z } as typeof probe.me
        probe.to = have
          ? {
              x: R.goal ? GX - 7 : L + 4,
              z: R.goal
                ? 0
                : m0.z +
                  (men
                    .slice(N)
                    .some(
                      (m) =>
                        m.x > m0.x && abs(m.z - m0.z) < 3 && m.x - m0.x < 7,
                    )
                    ? m0.z > 0
                      ? -9
                      : 9
                    : 0),
            }
          : {
              x: lands()[0] - (b.who >= N ? 0.4 : 0),
              z: lands()[1],
            }
        probe.n = have
          ? R.goal && GX - m0.x < 11
            ? 2
            : R.stall
              ? stall > 0.7
                ? 1
                : 0
              : foeD < 1.9
                ? R.tackles
                  ? 3
                  : 1
                : 0
          : b.who >= N && hypot(b.x - m0.x, b.z - m0.z) < 1.9
            ? 2
            : 0
        // ---------------------------------------------------------------- drawing
        men.forEach((m, i) => {
          const body = i === me ? mine : bodies[i],
            y = Y(m.x, m.z),
            sp = hypot(m.vx, m.vz),
            swim = R.on === "water",
            dive = m.dive > 0 ? sin(min(1, m.dive / 0.7) * PI) : 0
          bodies[i].show(i !== me)
          s.pose(
            body,
            X(m.x, m.z),
            y + (swim ? sin(time * 2 + i) * 0.06 : dive * 0.4),
            Z(m.x, m.z),
            m.yaw + R.turn,
            m.beat,
            swim ? 0.4 : min(2, sp / 4.2),
            time,
            {
              pitch: m.stun > 0.3 && R.tackles ? -1.3 : swim ? 0.2 : undefined,
              roll: m.keep ? dive * (b.z > m.z ? 1 : -1) * 1.2 : 0,
              arm:
                b.who === i && wind >= 0 && i === me && R.carry !== "feet"
                  ? wind
                  : 0,
              hold:
                (R.carry === "head" || R.carry === "hand") && b.who === i
                  ? 0.7
                  : m.reach > 0
                    ? 0.9
                    : 0,
              wave:
                phase === "scored" && t > 0.3 && m.side === (b.x > 0 ? 0 : 1)
                  ? 1
                  : 0,
              floor: swim ? -1 : y,
            },
          )
          const tool = i === me ? myTool : tools[i]
          if (tools[i]) tools[i].show(i !== me)
          if (tool) {
            const a = m.yaw,
              up = b.who === i && i === me && wind > 0 ? wind * 1.4 : 0,
              tx = m.x + sin(a) * 0.45 - cos(a) * 0.28,
              tz = m.z + cos(a) * 0.45 + sin(a) * 0.28
            put(
              tool,
              tx,
              y + (R.carry === "hand" ? 1.1 : 0.05 + up * 0.4),
              tz,
              a,
              R.carry === "hand" ? -0.5 + sin(m.beat) * 0.1 : 0.42 - up,
              0,
            )
          }
        })
        if (phase === "ruck" && down >= 0) {
          b.x = men[down].x
          b.z = men[down].z
          b.h = 0.3
        }
        const by = Y(b.x, b.z) + b.h
        put(
          ball,
          b.x,
          by,
          b.z,
          R.stall ? time * 12 : atan2(b.vx, b.vz),
          R.stall ? 0.1 : b.spin,
        )
        if (R.on === "water")
          for (const m of men)
            if (random() < hypot(m.vx, m.vz) * dt * 1.4)
              bits.add(
                X(m.x, m.z),
                0.1,
                Z(m.x, m.z),
                any(-1, 1),
                any(1, 2.4),
                any(-1, 1),
                0xe8f6ff,
                0.14,
                0.5,
              )
        bits.draw(dt, level, (dot) => {
          // Who you are, who you'd be passing to, and where the ball will come down.
          const y = Y(m0.x, m0.z)
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * PI * 2 + time * 1.5
            dot(
              X(m0.x + cos(a) * 0.75, m0.z + sin(a) * 0.75),
              y + (R.on === "water" ? 0.7 : 0.08),
              Z(m0.x + cos(a) * 0.75, m0.z + sin(a) * 0.75),
              0.13,
              0xffd04a,
              0.9,
            )
          }
          if (have) {
            const j = mate(me, k.x || (R.tackles ? -0.2 : 0.2), -k.y)
            if (j >= 0)
              dot(
                X(men[j].x, men[j].z),
                Y(men[j].x, men[j].z) + 2.5 + sin(time * 5) * 0.1,
                Z(men[j].x, men[j].z),
                0.26,
                0x7addd6,
                0.9,
              )
          }
          if (b.who < 0 && b.h > 0.6)
            dot(X(b.x, b.z), Y(b.x, b.z) + 0.06, Z(b.x, b.z), 0.3, 0x2a2440, 0)
        })
        cx = ease(
          cx,
          clamp(b.x + b.vx * 0.2, -L * 0.72, L * 0.72),
          3.2,
          dt || 1,
        )
        cz = ease(cz, b.z * 0.55, 3.2, dt || 1)
        const back = f.eye[0] === 0 ? 1 : 1 - Math.exp(-dt * 9),
          narrow = k.aspect < 1 ? 1.25 : 1,
          dz = (R.on === "water" ? 15 : 17.5) * narrow,
          dy = (R.on === "water" ? 9 : 10.5) * narrow
        aim(
          f,
          X(cx - 1, cz + dz),
          level + dy,
          Z(cx - 1, cz + dz),
          X(cx, cz),
          level + 0.8,
          Z(cx, cz),
          back,
        )
        return f
      },
      drop: () => {
        e.empty(null)
        kit.drop()
      },
    }
    function finish() {
      if (told) return
      told = true
      phase = "over"
      const won = score[0] > score[1],
        tie = score[0] === score[1],
        by = (score[0] - score[1]) / R.worth
      w.shout(
        won ? "Full time. You win" : tie ? "A draw" : "Full time",
        !won && !tie,
      )
      w.sound(won ? "all" : "horn")
      if (won) cheer(bits, X(cx, cz), level + 3, Z(cx, cz), 80)
      w.done({
        score: matched(won, won ? by / 4 : tie ? 0.9 : clamp(0.75 + by * 0.15)),
        text: won
          ? R.won
          : tie
            ? "Nobody goes home happy, and everybody shakes hands."
            : R.lost,
        rows: [
          ["Final", `${score[0]}–${score[1]}`],
          [R.goal ? "Shots" : "Passes", String(R.goal ? shots : passes)],
          ["Won back", String(steals)],
        ],
      })
    }
    function white(q: number) {
      return q > 0 ? 0xfff6ec : 0xffe8d8
    }
  }
// ------------------------------------------------------------------- the seven
const pill = (c: number, d: number): Bit[] => [
  [0, -0.14, 0, 0.2, 0.28, 0.34, c, 0.3],
  [0, -0.1, 0, 0.14, 0.2, 0.52, d, 0.3],
]
const sphere = (r: number, c: number, d: number): Bit[] => [
  [0, -r, 0, r * 1.4, r * 2, r * 1.4, c, 0.4],
  [0, -r * 0.7, 0, r * 2, r * 1.4, r * 1.4, c, 0.4],
  [0, -r * 0.7, 0, r * 1.4, r * 1.4, r * 2, d, 0.4],
]
const base = {
  run: 6.4,
  grip: 8,
  pass: 14,
  loft: 0,
  shot: 21,
  drag: 0.9,
  half: 62,
  worth: 1,
}
export const soccer = squad({
  ...base,
  title: "Kickoff",
  at: [-2738, -256],
  turn: 0,
  long: 25,
  wide: 15,
  goal: { half: 3, high: 2.3, in: 0 },
  carry: "feet",
  hold: 0.2,
  on: "turf",
  ball: sphere(0.3, 0xfffaf4, 0x2a2440),
  word: "Goal!",
  won: "Three points, and somebody’s buying at the Union.",
  lost: "The better team didn’t win. That’s what we’re telling people.",
})
export const fieldHockey = squad({
  ...base,
  title: "Push back",
  at: [-2646, -256],
  turn: 0,
  long: 25,
  wide: 14,
  goal: { half: 1.9, high: 2.1, in: 0 },
  run: 6.2,
  pass: 17,
  shot: 24,
  drag: 0.55,
  carry: "stick",
  hold: 0.12,
  on: "turf",
  ball: sphere(0.22, 0xffd04a, 0xffe07a),
  tool: [
    [0, 0, 0, 0.07, 1.1, 0.07, 0xc5203a],
    [0, 0.8, 0, 0.09, 0.34, 0.09, 0x2a2440],
    [0, 0, 0.12, 0.08, 0.1, 0.3, 0xf0d8b0],
  ],
  word: "In!",
  won: "Flat side only, and you never forgot.",
  lost: "Shins heal.",
})
export const lacrosse = squad({
  ...base,
  title: "Face-off",
  at: [-2746, -153],
  turn: 0,
  long: 21,
  wide: 10.5,
  goal: { half: 1.1, high: 1.9, in: 3.4 },
  run: 7,
  pass: 17,
  loft: 6,
  shot: 26,
  drag: 1.4,
  carry: "hand",
  hold: 1.9,
  on: "lawn",
  ball: sphere(0.2, 0xfff6ec, 0xffe07a),
  tool: [
    [0, 0, 0, 0.06, 0.06, 1.2, 0xb8b2c4],
    [0, 0, 0.74, 0.34, 0.07, 0.36, 0xfff6ec, 0.3],
    [0, 0.05, 0.74, 0.2, 0.06, 0.24, 0xc5203a, 0.3],
  ],
  word: "Top cheddar!",
  won: "Cradled it the whole way home.",
  lost: "It’s a stick with a net on it. It takes a while.",
})
export const broomball = squad({
  ...base,
  title: "Broomball",
  at: [-1290, -330],
  turn: 0,
  long: 21,
  wide: 11,
  goal: { half: 1.9, high: 1.9, in: 1.6 },
  run: 6.6,
  grip: 1.9,
  pass: 14,
  shot: 20,
  drag: 0.28,
  carry: "stick",
  hold: 0.24,
  on: "ice",
  ball: sphere(0.32, 0xff7a3a, 0xffa05a),
  tool: [
    [0, 0, 0, 0.07, 1.2, 0.07, 0xf0d8b0],
    [0, -0.04, 0.1, 0.34, 0.3, 0.22, 0x3b6ab8, 0.2],
  ],
  word: "Swept in!",
  won: "Nobody fell down that they’ll admit to.",
  lost: "Sneakers on ice. What did anybody expect?",
})
export const waterPolo = squad({
  ...base,
  title: "Swim for it",
  at: [-1330, -330],
  turn: 0,
  long: 14,
  wide: 9,
  goal: { half: 1.7, high: 1.4, in: 0.6 },
  run: 3.5,
  grip: 2.6,
  pass: 12,
  loft: 4,
  shot: 17,
  drag: 2.6,
  carry: "head",
  hold: 1.5,
  on: "water",
  ball: sphere(0.32, 0xffd04a, 0x3b6ab8),
  half: 66,
  word: "Goal!",
  won: "Seven minutes of treading water. You can have a towel.",
  lost: "Half of Mendota is in your ears.",
})
export const ultimate = squad({
  ...base,
  title: "Ultimate",
  at: [20, -696],
  turn: PI / 2,
  long: 24,
  wide: 10,
  end: 5.5,
  run: 7,
  grip: 6,
  pass: 13,
  loft: 9,
  shot: 0,
  carry: "hand",
  hold: 1.3,
  stall: 8,
  drops: true,
  on: "lawn",
  ball: [
    [0, -0.03, 0, 0.72, 0.08, 0.48, 0xfffaf4, 0.8],
    [0, -0.03, 0, 0.48, 0.08, 0.72, 0xfffaf4, 0.8],
    [0, 0.01, 0, 0.32, 0.07, 0.32, 0xc5203a, 0.6],
  ],
  half: 75,
  word: "Point!",
  won: "Spirit of the game, and also you won.",
  lost: "Good spirit though. They always say that.",
})
export const rugby = squad({
  ...base,
  title: "Sevens, near enough",
  at: [-2322, 519],
  turn: PI / 2,
  long: 30,
  wide: 17,
  end: 0.01,
  run: 6.8,
  pass: 12,
  loft: 3,
  shot: 0,
  carry: "hand",
  hold: 1.2,
  tackles: 6,
  on: "turf",
  ball: pill(0xfff6ec, 0xc5203a),
  half: 75,
  worth: 5,
  word: "Try!",
  won: "Backwards, backwards, backwards, and then all the way forwards.",
  lost: "You’re allowed to throw it backwards. Encouraged, even.",
})
