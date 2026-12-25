import { edge, saw, twisted } from "./ladder"
import type { Bit, Limb } from "./engine"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  bob,
  cheer,
  clamp,
  clock,
  dust,
  frame,
  mix,
  one,
  posed,
  stride,
  type Field,
  type Sport,
} from "./play"

// The two-minute drill at Camp Randall. Four receivers, somebody on each of
// them, and a rush that gets there sooner every level. Yours after the catch.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, round } = Math
export const CX = -2322,
  CZ = 519.5,
  YARD = 0.914,
  // Going towards the scoreboard end. The goal line is nought.
  GOAL = CZ - 45.7,
  EDGE = 23
type Man = {
  x: number
  z: number
  vx: number
  vz: number
  // Fastest it goes, where in its stride, and how long it is on the floor.
  top: number
  beat: number
  down: number
}
// Every route is where to be, in yards from where they lined up, one after the
// other: across, then up the field.
type Route = [number, number][]
const routes: Record<string, Route> = {
  go: [[0, 45]],
  slant: [
    [0, 4],
    [18, 16],
    [26, 24],
  ],
  out: [
    [0, 11],
    [-13, 11.5],
    [-13, 13],
  ],
  dig: [
    [0, 13],
    [22, 13.5],
  ],
  curl: [
    [0, 14],
    [1, 10],
  ],
  post: [
    [0, 13],
    [13, 38],
  ],
  corner: [
    [0, 13],
    [-12, 28],
  ],
  flat: [
    [-9, 2],
    [-13, 8],
  ],
}
export const book: [string, [string, string, string, string]][] = [
  ["Four verticals", ["go", "post", "go", "go"]],
  ["Slants", ["slant", "slant", "flat", "slant"]],
  ["Smash", ["curl", "corner", "corner", "curl"]],
  ["Mesh", ["dig", "slant", "dig", "go"]],
  ["Sticks", ["out", "curl", "dig", "out"]],
  ["Post wheel", ["post", "flat", "go", "dig"]],
]
const suit = (seed: number, home: boolean): Limb[] =>
  person({
    ...outfit(seed),
    coat: home ? 0xc5203a : 0xf0e8dc,
    trim: home ? 0xfff6ec : 0x2f74c0,
    pants: home ? 0xfff6ec : 0x2f74c0,
    hat: home ? 0xfff6ec : 0x2f74c0,
    bobble: undefined,
    pack: undefined,
    scarf: undefined,
  })
const skin: Bit[] = [
  [0, -0.12, 0, 0.2, 0.22, 0.32, 0x8a4a2c, 0.2],
  [0, -0.08, 0, 0.14, 0.14, 0.46, 0x8a4a2c, 0.2],
  [0, 0.09, 0, 0.05, 0.03, 0.2, 0xfff6ec, 0.6],
]
export function twoMinutes(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(46),
    gy = g.low(CX, CZ) ?? e.height(CX, CZ) + 0.6,
    lv = edge(1),
    ball = kit.make(skin),
    bits = kit.keep(dust(e, 160, 110)),
    p = posed(0.92),
    man = (top: number): Man => ({
      x: CX,
      z: CZ,
      vx: 0,
      vz: 0,
      top,
      beat: any(0, 6),
      down: 0,
    }),
    qb = man(5.6),
    hands_ = [7.9, 7.5, 7.5, 7.9].map(man),
    // One each, one deep, and two after the quarterback.
    cover = [0, 1, 2, 3].map(() => man(7.35 + lv * 0.6)),
    safety = man(7.9 + lv * 0.5),
    rush = [0, 1].map(() => man(4.6 + lv * 1.3)),
    wall = [0, 1, 2, 3, 4].map(() => man(3)),
    ours = [qb, ...hands_, ...wall],
    theirs = [...cover, safety, ...rush],
    looks = [
      kit.figure(w.body),
      ...ours.slice(1).map((_, i) => kit.figure(suit(i * 5 + 2, true))),
      ...theirs.map((_, i) => kit.figure(suit(i * 7 + 40, false))),
    ]
  e.empty([CX - 30, CX + 30, CZ - 58, CZ + 58])
  let phase: "set" | "look" | "air" | "run" | "dead" | "over" = "set",
    t = 0,
    left = 120,
    // Where the ball is, in yards to go, and the line to gain.
    spot = 75,
    gain = 65,
    down = 1,
    call = book[0],
    on = 0,
    leg = [0, 0, 0, 0],
    power = 0,
    held = false,
    // The ball in the air: from, to and how long.
    from = [0, 0, 0],
    to = [0, 0],
    trip = 1,
    peak = 3,
    who = -1,
    juke = 0,
    jukes = 0,
    score = 0,
    yards = 0,
    tds = 0,
    picks = 0,
    caught = 0,
    thrown = 0,
    next_ = "",
    late = 0
  const Zy = (y: number) => GOAL + y * YARD,
    toGo = (z: number) => (z - GOAL) / YARD,
    side = [-19, -8, 8, 19]
  const line = () => {
    phase = "set"
    t = 0
    call = one(book.filter((b) => b !== call))
    on = Math.floor(Math.random() * 4)
    leg = [0, 0, 0, 0]
    power = 0
    held = false
    who = -1
    juke = 0
    late = 0
    const z = Zy(spot)
    ;[...ours, ...theirs].forEach((m) => {
      m.vx = m.vz = m.down = 0
    })
    qb.x = CX
    qb.z = z + 4.4
    hands_.forEach((m, i) => {
      m.x = CX + side[i] * YARD
      m.z = z + 0.5
    })
    cover.forEach((m, i) => {
      m.x = CX + side[i] * YARD * 0.97
      m.z = z - mix(5.5, 2.6, twisted("crowd") ? 1 : lv)
    })
    safety.x = CX + any(-4, 4)
    safety.z = z - 14
    rush.forEach((m, i) => {
      m.x = CX + (i ? 3.4 : -3.4)
      m.z = z - 0.8
    })
    wall.forEach((m, i) => {
      m.x = CX + (i - 2) * 1.35
      m.z = z + 0.6
    })
  }
  line()
  // Everybody turns and leans before they get anywhere.
  const run = (m: Man, x: number, z: number, dt: number, much = 1) => {
    if (m.down > 0) {
      m.down -= dt
      m.vx *= exp(-dt * 5)
      m.vz *= exp(-dt * 5)
    } else {
      const dx = x - m.x,
        dz = z - m.z,
        d = hypot(dx, dz),
        v = min(m.top * much, d * 3),
        a = 1 - exp(-dt * 3.6)
      m.vx += ((d ? dx / d : 0) * v - m.vx) * a
      m.vz += ((d ? dz / d : 0) * v - m.vz) * a
    }
    m.x += m.vx * dt
    m.z += m.vz * dt
    m.beat += hypot(m.vx, m.vz) * dt * 2.1
  }
  // Whistle: where the next one starts, or what just happened to the drive.
  const dead = (z: number | null, text: string, bad = false, stop = false) => {
    phase = "dead"
    t = 0
    w.sound("whistle")
    if (stop) late = 0
    else late = 1
    if (z !== null) {
      const now = max(1, Math.round(toGo(z)))
      yards += max(0, spot - now)
      score += max(0, spot - now)
      spot = min(99, now)
    }
    if (spot <= gain) {
      down = 1
      gain = max(0, spot - 10)
      next_ = "First down"
      saw(true)
    } else {
      down++
      next_ = ""
      saw(!bad, 0.5)
    }
    if (down > 4) {
      w.shout("Turned over on downs", true)
      reset()
    } else w.shout(next_ && !bad ? next_ : text, bad)
  }
  const reset = () => {
    // The other side has it a while.
    left -= 14
    spot = 75
    gain = 65
    down = 1
  }
  const lead = (i: number, time: number): [number, number] => {
    // Where that one will be, running what he is running.
    let x = hands_[i].x,
      z = hands_[i].z,
      n = leg[i],
      rest = time * hands_[i].top * 0.93
    const r = routes[call[1][i]],
      m = side[i] < 0 ? 1 : -1
    while (rest > 0 && n < r.length) {
      const tx = CX + (side[i] + r[n][0] * m) * YARD,
        tz = Zy(spot) + 0.5 - r[n][1] * YARD,
        d = hypot(tx - x, tz - z),
        go = min(d, rest)
      x += ((tx - x) / (d || 1)) * go
      z += ((tz - z) / (d || 1)) * go
      rest -= go
      if (go === d) n++
      else break
    }
    return [clamp(x, CX - EDGE, CX + EDGE), max(z, GOAL - 8)]
  }
  const throw_ = () => {
    // A tap is a dart, a long hold is a rainbow.
    const m = hands_[on],
      loft = clamp(power),
      d0 = hypot(m.x - qb.x, m.z - qb.z),
      pace = mix(23, 14.5, loft)
    trip = d0 / pace
    for (let i = 0; i < 3; i++) {
      to = lead(on, trip)
      trip = max(0.35, hypot(to[0] - qb.x, to[1] - qb.z) / pace)
    }
    const far = hypot(to[0] - qb.x, to[1] - qb.z),
      moving = hypot(qb.vx, qb.vz) > 2.5 ? 1 : 0,
      off =
        far * mix(0.024, 0.036, lv) * (1 + moving) * (twisted("wind") ? 1.8 : 1)
    // Nudged by the thumb: thrown to one shoulder or the other.
    to = [
      to[0] + k.x * 1.7 + any(-off, off),
      to[1] - k.y * 1.7 + any(-off, off),
    ]
    from = [qb.x, 1.9, qb.z]
    peak = 0.5 + far * mix(0.035, 0.2, loft)
    phase = "air"
    t = 0
    thrown++
    w.sound("toss")
  }
  const high = (q: number) => mix(from[1], 1.4, q) + sin(q * PI) * peak
  return {
    frame(dt, time) {
      t += dt
      if (phase === "look" || phase === "air" || phase === "run") left -= dt
      else if (phase === "dead" && late) left -= dt * 1.6
      left = max(0, left)
      const z0 = Zy(spot)
      if (phase === "set") {
        if (k.hits2) {
          call = one(book.filter((b) => b !== call))
          w.sound("tick")
        }
        if (k.x > 0.6 && t > 0.2) on = 3
        else if (k.x < -0.6 && t > 0.2) on = 0
        if (k.hits && t > 0.25) {
          phase = "look"
          t = 0
          w.sound("tap")
        }
      } else {
        // ------------------------------------------------------ receivers
        hands_.forEach((m, i) => {
          if (phase === "run" && i === who) return
          if (phase === "air" && i === on) return run(m, to[0], to[1], dt, 1.08)
          const r = routes[call[1][i]],
            s = side[i] < 0 ? 1 : -1,
            n = min(leg[i], r.length - 1),
            tx = clamp(
              CX + (side[i] + r[n][0] * s) * YARD,
              CX - EDGE + 1,
              CX + EDGE - 1,
            ),
            tz = max(GOAL - 7, z0 + 0.5 - r[n][1] * YARD)
          if (phase === "run") return run(m, m.x, m.z - 4, dt, 0.7)
          run(m, tx, tz, dt)
          if (hypot(m.x - tx, m.z - tz) < 1.2 && leg[i] < r.length - 1) leg[i]++
        })
        // ------------------------------------------------------- coverage
        const lag = mix(0.5, 0.2, lv) * (twisted("quick") ? 0.75 : 1),
          far = phase === "run" ? hands_[who] : null
        cover.forEach((m, i) => {
          if (far)
            return run(m, far.x + far.vx * 0.3, far.z + far.vz * 0.5, dt, 1.06)
          // In the air, whoever is near enough breaks on it.
          if (
            phase === "air" &&
            t > lag &&
            hypot(m.x - to[0], m.z - to[1]) < 9 + lv * 4
          )
            return run(m, to[0], to[1] - 0.2, dt, 1.04)
          const r = hands_[i]
          run(
            m,
            r.x - r.vx * lag * 0.7,
            r.z - r.vz * lag * 0.7 - mix(1.6, 0.9, lv),
            dt,
          )
        })
        if (far) {
          // An angle, not a chase.
          const d = hypot(far.x - safety.x, far.z - safety.z) * 0.11
          run(safety, far.x + far.vx * d, far.z + far.vz * d, dt, 1.05)
        } else if (phase === "air" && t > lag * 0.8)
          run(safety, to[0], to[1], dt)
        else {
          // Keeps everybody in front of him, and shades the deepest.
          const deep = hands_.reduce((a, b) => (b.z < a.z ? b : a))
          run(safety, mix(CX, deep.x, 0.45), min(z0 - 13, deep.z - 4), dt)
        }
        // ----------------------------------------------------- the pocket
        const hold = mix(3.9, 2.1, lv) - (twisted("quick") ? 0.4 : 0)
        rush.forEach((m, i) => {
          if (far) return run(m, far.x, far.z, dt, 0.8)
          const free = phase === "look" && t > hold + i * 0.7
          run(
            m,
            free ? qb.x : CX + (i ? 3 : -3) + sin(time * 3 + i) * 0.5,
            free ? qb.z : z0 + 0.5 + min(1.8, t * 0.5),
            dt,
          )
        })
        wall.forEach((m, i) =>
          run(m, CX + (i - 2) * 1.5, z0 + 1 + min(1.6, t * 0.5), dt),
        )
        if (phase === "look") {
          if (!held) run(qb, qb.x + k.x * 4, qb.z - k.y * 4, dt)
          else run(qb, qb.x, qb.z, dt)
          qb.x = clamp(qb.x, CX - EDGE, CX + EDGE)
          if (k.hits2 && !held) {
            on = (on + 1) % 4
            w.sound("tick")
          }
          if (k.hits) {
            held = true
            power = 0
          }
          if (held) {
            power = min(1, power + dt / 0.8)
            if (k.lets || !k.main) throw_()
          }
          const got = rush.find((m) => hypot(m.x - qb.x, m.z - qb.z) < 0.95)
          if (phase === "look" && got) {
            w.sound("crash")
            qb.down = 1.5
            dead(qb.z, "Sacked", true)
          } else if (phase === "look" && qb.z < z0 - 0.4) {
            // Over the line with it: he is a runner now.
            const m = hands_[0]
            who = 0
            Object.assign(m, { x: qb.x, z: qb.z, vx: qb.vx, vz: qb.vz })
            qb.z += 2
            phase = "run"
            t = 0
          }
        } else run(qb, qb.x, qb.z, dt)
        // ----------------------------------------------------- in the air
        if (phase === "air") {
          const q = t / trip,
            x = mix(from[0], to[0], q),
            z = mix(from[2], to[1], q)
          // Low ones can be got a hand to on the way.
          const tip =
            q > 0.12 &&
            q < 0.88 &&
            high(q) < 2.3 &&
            theirs.find((m) => hypot(m.x - x, m.z - z) < 0.55)
          if (tip && Math.random() < dt * 9) {
            w.sound("thud")
            dead(null, "Knocked down", true, true)
          } else if (q >= 1) {
            const m = hands_[on],
              mine = hypot(m.x - x, m.z - z),
              best = [...cover, safety].reduce((a, b) =>
                hypot(b.x - x, b.z - z) < hypot(a.x - x, a.z - z) ? b : a,
              ),
              his = hypot(best.x - x, best.z - z)
            if (abs(x - CX) > EDGE) dead(null, "Out of bounds", true, true)
            else if (his < 0.8 && his < mine - 0.45) {
              picks++
              w.shout("Intercepted", true)
              w.sound("gasp")
              saw(false)
              phase = "dead"
              t = 0
              late = 0
              reset()
            } else if (mine > 1.35) dead(null, "Incomplete", true, true)
            else if (his < 1.25 && Math.random() < 0.38 + lv * 0.17)
              dead(null, "Broken up", true, true)
            else {
              caught++
              who = on
              phase = "run"
              t = 0
              jukes = 2
              w.sound("grab")
              w.sound("roar")
              // Whoever was beaten takes a beat to know it.
              if (his < 3) best.down = max(best.down, mix(0.45, 0.1, lv))
            }
          }
        }
        // -------------------------------------------------- after the catch
        if (phase === "run" && who >= 0) {
          const m = hands_[who]
          juke = max(0, juke - dt)
          if (k.hits2 && jukes > 0 && !juke) {
            jukes--
            juke = 0.42
            m.vx += (k.x || (m.x > CX ? -1 : 1)) * 7
            w.sound("skid")
            theirs.forEach((q) => {
              if (hypot(q.x - m.x, q.z - m.z) < 2.6)
                q.down = max(q.down, mix(0.9, 0.45, lv))
            })
          }
          run(
            m,
            m.x + k.x * 5,
            m.z - (k.y || 0.8) * 5,
            dt,
            k.y < -0.3 ? 0.55 : 0.84,
          )
          const hit = theirs.find(
            (q) => q.down <= 0 && hypot(q.x - m.x, q.z - m.z) < 1.05,
          )
          if (m.z <= GOAL) {
            tds++
            const got = spot
            yards += got
            score += got + 40 + Math.round(left / 6)
            w.shout("Touchdown!")
            w.sound("horn")
            w.sound("roar")
            cheer(bits, m.x, gy + 2, m.z, 70)
            saw(true, 1)
            phase = "dead"
            t = -1.4
            late = 0
            spot = 75
            gain = 65
            down = 1
          } else if (abs(m.x - CX) > EDGE)
            dead(m.z, "Out of bounds", false, true)
          else if (hit && t > 0.15) {
            w.sound("crash")
            m.down = 1.6
            dead(m.z, `${max(0, Math.round(spot - toGo(m.z)))} yards`, m.z > z0)
          }
        }
      }
      if (phase === "dead" && t > 1.5) {
        if (left <= 0) {
          phase = "over"
          w.done({
            score: round(score),
            text:
              tds > 2
                ? "They’ll be talking about that drive for years."
                : tds
                  ? "Put it in the paper."
                  : yards > 60
                    ? "Moved the ball. Now finish."
                    : "The headset wasn’t working. Tell them that.",
            rows: [
              ["Touchdowns", String(tds)],
              ["Passing", `${caught} of ${thrown}`],
              ["Yards", String(round(yards))],
              ["Intercepted", String(picks)],
            ],
          })
        } else line()
      }
      // ----------------------------------------------------------- drawing
      const all = [...ours, ...theirs]
      all.forEach((m, i) => {
        const v = hypot(m.vx, m.vz),
          home = i < ours.length
        stride(p, m.beat, min(2, v / 3.4), time + i)
        p.x = m.x
        p.z = m.z
        const flat = m.down > 0.3 && (phase === "dead" || i === 0) ? 1 : 0
        p.y = gy + bob(m.beat, min(2, v / 3.4)) + flat * 0.2
        p.floor = gy
        p.yaw = v > 0.7 ? atan2(m.vx, m.vz) : home ? PI : 0
        if (flat) p.pitch = 1.35
        else if (phase === "set") p.pitch = i && home && i > 4 ? 0.6 : 0.25
        if (i === 0 && held && phase === "look") {
          p.yaw = atan2(hands_[on].x - qb.x, hands_[on].z - qb.z)
          p.swing[3] = 2.6
        }
        // Hands up for it.
        if (phase === "air" && i === on + 1 && t / trip > 0.6)
          p.swing[2] = p.swing[3] = 2.4
        looks[i].pose(p)
      })
      const q = clamp(t / trip),
        carrier = phase === "run" && who >= 0 ? hands_[who] : qb,
        bx = phase === "air" ? mix(from[0], to[0], q) : carrier.x + 0.24,
        bz = phase === "air" ? mix(from[2], to[1], q) : carrier.z,
        by = phase === "air" ? high(q) : held ? 1.75 : 1.05
      ball.show(phase !== "dead")
      ball.at(
        bx,
        gy + by,
        bz,
        phase === "air" ? atan2(to[0] - from[0], to[1] - from[2]) : PI,
        phase === "air" ? -cos(q * PI) * 0.5 : 0,
        phase === "air" ? t * 20 : 0,
        1.1,
      )
      const line_ = Zy(gain)
      bits.draw(dt, gy + 0.03, (put) => {
        // The line to gain, and what everybody is about to run.
        for (let i = -12; i <= 12; i++)
          put(CX + i * 1.9, gy + 0.04, max(GOAL, line_), 0.13, 0xffd04a, 1)
        if (phase === "set" && !twisted("dark"))
          hands_.forEach((m, i) => {
            let x = m.x,
              z = m.z
            routes[call[1][i]].forEach(([a, b]) => {
              const tx = CX + (side[i] + a * (side[i] < 0 ? 1 : -1)) * YARD,
                tz = z0 + 0.5 - b * YARD
              for (let j = 1; j <= 5; j++)
                put(
                  mix(x, tx, j / 5),
                  gy + 0.06,
                  mix(z, tz, j / 5),
                  0.13,
                  i === on ? 0xffd04a : 0xfff6ec,
                  1,
                )
              x = tx
              z = tz
            })
          })
        if (phase === "look" || phase === "set") {
          const m = hands_[on],
            y = gy + 2.5 + sin(time * 6) * 0.08
          for (const [u, v] of [
            [0, 0],
            [-0.16, 0.16],
            [0.16, 0.16],
            [0, 0.16],
          ])
            put(m.x + u, y + v, m.z, 0.16, 0xffd04a, 1)
        }
        if (phase === "air")
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * PI * 2,
              r = 0.5 + (1 - q) * 0.9
            put(
              to[0] + cos(a) * r,
              gy + 0.06,
              to[1] + sin(a) * r,
              0.1,
              0xffd04a,
              1,
            )
          }
      })
      const tall = k.aspect < 1,
        fly = phase === "air" ? clamp(q * 1.2) : phase === "run" ? 1 : 0,
        ex = mix(qb.x, phase === "run" ? carrier.x : bx, fly),
        ez = mix(qb.z, phase === "run" ? carrier.z : bz, fly)
      if (phase !== "dead" || t < 0)
        aim(
          f,
          mix(CX, ex, 0.75),
          gy + mix(tall ? 6.4 : 4.6, 4.4, fly),
          ez + mix(tall ? 9.5 : 7, 8.6, fly),
          mix(CX, ex, 0.6),
          gy + 0.8,
          ez - mix(tall ? 14 : 12, 9, fly),
          1 - exp(-dt * 4.5),
        )
      f.big = clock(Math.ceil(left))
      const n = ["1st", "2nd", "3rd", "4th"][down - 1]
      f.small =
        phase === "set"
          ? `${call[0]} · ${n} and ${gain ? max(1, spot - gain) : "goal"} · ${spot} to go`
          : `${score} points`
      f.bar = held && phase === "look" ? power : -1
      f.lo = f.hi = 0
      f.main =
        phase === "set"
          ? "Hike"
          : phase === "look"
            ? held
              ? "Let go"
              : "Throw"
            : ""
      f.second =
        phase === "set"
          ? "New play"
          : phase === "look"
            ? "Next man"
            : phase === "run" && jukes
              ? "Juke"
              : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
