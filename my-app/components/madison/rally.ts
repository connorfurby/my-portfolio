import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import { LIFT } from "./ground"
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
  one,
  posed,
  round,
  stride,
  wild,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { COURTS } from "./west"

// Tennis on the Cole courts, over the fence from the sand. Across is u, to the
// right; v is up the court, with the net at nought and the far side positive.
// The court runs downhill a little, as it does, so heights are the city's own.
const { sin, cos, abs, min, max, PI, hypot, exp } = Math
const [CX, CZ] = COURTS[4],
  WIDE = 5.5,
  LONG = 12,
  G = 11,
  R = 0.12,
  // How long after the press the racket gets there, and how far off is forgiven.
  MEET = 0.15,
  SLACK = 0.2
export const BASE: P2 = [CX, CZ + 10.4]
export const NET: P2 = [CX, CZ]
export type Rival = {
  name: string
  pace: number
  wild: number
  // How much a hard one, or a long run for it, bothers them.
  nerve: number
  // How long their shots take to arrive.
  time: number
  // How far from the middle, and from whoever is playing, they put it.
  wide: number
}
export const rivalOf = (n: number): Rival => {
  const k = 1 - exp(-n / 3.4)
  return {
    name: [
      "Roommate",
      "Intramurals",
      "Club team",
      "Varsity",
      "Coach",
      "Ranked",
    ][min(5, n)],
    pace: mix(3, 7.4, k) + n * 0.32,
    wild: mix(0.17, 0.015, k),
    nerve: mix(1, 0.22, k),
    time: mix(1.75, 1.02, k) - min(0.3, n * 0.03),
    wide: mix(2.4, 5.2, k),
  }
}
const racket: Bit[] = [
  [0, 0, 0, 0.07, 0.5, 0.07, 0x2a2440],
  [0, 0.48, 0, 0.5, 0.08, 0.07, 0xffd04a, 0.4],
  [0, 1.06, 0, 0.5, 0.08, 0.07, 0xffd04a, 0.4],
  [-0.24, 0.5, 0, 0.08, 0.6, 0.07, 0xffd04a, 0.4],
  [0.24, 0.5, 0, 0.08, 0.6, 0.07, 0xffd04a, 0.4],
  [0, 0.56, 0, 0.4, 0.5, 0.02, 0xfff6ec, 0.2],
]
export function rally(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(46),
    lie = Array.from({ length: 45 }, (_, i) => {
      const z = CZ - (i - 22)
      return g.low(CX, z) ?? e.height(CX, z) + 0.65
    }),
    floor = (v: number) => {
      const q = clamp(v + 22, 0, 43.99),
        i = q | 0
      return mix(lie[i], lie[i + 1], q - i)
    },
    net = e.height(CX, CZ) + 1.62 * LIFT,
    X = (u: number) => CX + u,
    Z = (v: number) => CZ - v
  e.empty([CX - 6.9, CX + 6.9, CZ - 17, CZ + 15])
  const ball = kit.make(round(R * 1.5, 0xe4ff4a)),
    mine = kit.make(racket),
    theirs = kit.make(racket),
    bits = kit.keep(dust(e, 90, 40)),
    me = kit.figure(w.body),
    looks = [7, 19, 44].map((s, i) =>
      kit.figure(
        person({
          ...outfit(s),
          coat: [0xfff6ec, 0x2f74c0, 0x2a2440][i],
          trim: [0x3f8a5a, 0xfff6ec, 0xffd04a][i],
          pack: undefined,
          scarf: undefined,
        }),
      ),
    ),
    p = posed(0.9)
  let phase: "feed" | "play" | "point" | "over" = "feed",
    t = 0,
    level = 0,
    foe = rivalOf(0),
    won = 0,
    lost = 0,
    score = 0,
    hits = 0,
    longest = 0,
    // The player.
    u = 0,
    v = -11.5,
    vu = 0,
    vv = 0,
    beat = 0,
    yaw = PI,
    swing = 9,
    spent = true,
    lob = false,
    // Across the net.
    ou = 0,
    ov = 11.5,
    ovu = 0,
    obeat = 0,
    oswing = 9,
    // The ball, and who has to hit it next.
    bu = 0,
    bh = 0,
    bv = 10,
    bvu = 0,
    bvh = 0,
    bvv = 0,
    turn: "me" | "them" = "me",
    bounces = 0,
    live = false,
    // Where it is going to be when it gets there.
    mu = 0,
    mv = 0,
    ripe = -1
  // Sends it to a spot in a given time, or slower if the net is in the way.
  function send(tu: number, tv: number, time: number) {
    for (let i = 0; i < 14; i++) {
      bvu = (tu - bu) / time
      bvv = (tv - bv) / time
      bvh = (floor(tv) + R - bh) / time + (G * time) / 2
      const s = -bv / bvv
      if (s < 0 || s > time) break
      if (bh + bvh * s - (G * s * s) / 2 > net + 0.3) break
      time += 0.1
    }
    bounces = 0
  }
  // Where the ball will cross somebody's reach, for whoever has to get there.
  function meet(line: number) {
    const s = (line - bv) / bvv
    mu = bu + bvu * max(0, s)
    mv = line
  }
  function feed() {
    phase = "feed"
    t = 0
    live = false
    turn = "me"
    bu = any(-1.5, 1.5)
    bv = 10.8
    bh = floor(bv) + 2.2
    ou = bu
    ov = 11.4
    swing = 9
    hits = 0
  }
  function point(good: boolean, text: string) {
    if (phase !== "play") return
    phase = "point"
    t = 0
    live = false
    longest = max(longest, hits)
    if (good) {
      won++
      const more = 5 + min(12, hits)
      score += more
      w.shout(`${text} +${more}`)
      w.sound("roar")
      cheer(bits, X(u), floor(v) + 2.2, Z(v), 24)
      if (won % 3 === 0) {
        level++
        foe = rivalOf(level)
        score += 10
      }
    } else {
      lost++
      w.shout(text, true)
      w.sound("gasp")
    }
  }
  function strike(q: number) {
    // Clean, or off the frame.
    hits++
    score++
    spent = true
    const err = 1 - q,
      drop = k.y < -0.55 && !lob,
      tu = clamp(k.x * 4.45 + wild() * (0.28 + err * 2.6), -7.5, 7.5),
      tv = drop
        ? 3.4 + wild() * (0.3 + err * 2)
        : (lob ? 10.2 : 9 + max(0, k.y) * 1.8) + wild() * (0.3 + err * 2.4)
    send(tu, max(1.6, tv), lob ? 2.15 : drop ? 1.2 : mix(1.55, 0.86, q * q))
    // Off the frame it can go straight into the tape.
    if (q < 0.3 && Math.random() < 0.3) bvh *= 0.45
    turn = "them"
    meet(clamp(bv + bvv * 1.35, 5.5, 13))
    ripe = -1
    w.sound(q > 0.8 ? "thump" : "toss")
    if (q > 0.86) {
      w.shout(lob ? "Up and over" : drop ? "Feathered" : "Clean")
      for (let i = 0; i < 7; i++)
        bits.add(
          X(bu),
          bh,
          Z(bv),
          any(-3, 3),
          any(0, 3),
          any(-3, 3),
          0xffd04a,
          0.1,
          0.4,
        )
    }
  }
  function reply() {
    const reach = abs(bu - ou),
      hard = clamp((hypot(bvu, bvv) - 12) / 16)
    if (reach > 1.55) return
    oswing = 0
    if (Math.random() < foe.wild + (reach * 0.09 + hard * 0.13) * foe.nerve) {
      // Long, wide, or the tape.
      const how = Math.random()
      if (how < 0.4) {
        send(any(-3, 3), -9, 1.4)
        bvh *= 0.4
      } else
        send(
          how < 0.7 ? one([-6.6, 6.6]) : any(-3, 3),
          how < 0.7 ? -8 : -14,
          1.3,
        )
    } else {
      // Mostly to wherever nobody is.
      const away = u > 0 ? -1 : 1,
        side = Math.random() < 0.68 ? away : -away
      send(
        side * any(foe.wide * 0.45, foe.wide),
        Math.random() < 0.12 + level * 0.02 ? any(-4.5, -3) : any(-10.6, -7.5),
        foe.time * any(0.92, 1.1),
      )
    }
    w.sound("toss")
    turn = "me"
  }
  function step(dt: number) {
    const was = bv
    bvh -= G * dt
    bu += bvu * dt
    bh += bvh * dt
    bv += bvv * dt
    // The net.
    if (was * bv <= 0 && was !== bv && bh < net + 0.02 && abs(bu) < 6.2) {
      if (bh > net - 0.12) {
        // Clips the tape and dribbles over.
        bvh = 2.2
        bvv *= 0.4
        w.sound("tick")
      } else {
        bv = was
        bvv *= -0.12
        bvu *= 0.3
        w.sound("thud")
        point(turn === "me", turn === "me" ? "Into the net" : "Net")
      }
    }
    const low = floor(bv) + R
    if (bh < low) {
      bh = low
      bvh = abs(bvh) * 0.74
      bvu *= 0.86
      bvv *= 0.82
      if (abs(bvh) > 1) w.sound("step")
      bits.add(
        X(bu),
        low,
        Z(bv),
        any(-1, 1),
        1.2,
        any(-1, 1),
        0xfff6ec,
        0.09,
        0.3,
      )
      if (phase !== "play") return
      bounces++
      const out = abs(bu) > WIDE + 0.1 || abs(bv) > LONG + 0.1,
        // Whoever hit it last wants it in.
        mineLast = turn === "them"
      if (bounces === 1) {
        if (out || (mineLast ? bv < 0 : bv > 0))
          point(
            !mineLast,
            out ? (abs(bu) > WIDE + 0.1 ? "Wide" : "Long") : "Net",
          )
      } else
        point(
          mineLast,
          mineLast ? (hits < 2 ? "Winner" : "Too good") : "Two bounces",
        )
    }
  }
  feed()
  w.shout(foe.name)
  return {
    frame(dt, time) {
      t += dt
      swing += dt
      oswing += dt
      if (phase === "feed" && t > 1.1) {
        phase = "play"
        live = true
        oswing = 0
        send(any(-2.4, 2.4), any(-9, -7.4), foe.time * 1.12)
        w.sound("toss")
      }
      if (phase === "point") {
        if (t > 1.7) {
          if (lost >= 3) {
            phase = "over"
            t = 0
            w.done({
              score,
              text:
                level > 3
                  ? "They’ve started putting your matches on the good court."
                  : level > 1
                    ? "You’ve got a serve-and-volley problem, and it’s theirs."
                    : won > 1
                      ? "A decent hit. Same time tomorrow?"
                      : "The balls are over the fence, by the sand.",
              rows: [
                ["Points won", String(won)],
                ["Longest rally", String(longest)],
                ["Beaten by", foe.name],
              ],
            })
          } else {
            if (won && won % 3 === 0 && t < 1.75)
              w.shout("Next up: " + foe.name)
            feed()
          }
        }
      }
      if (live || phase === "point") for (let i = 0; i < 4; i++) step(dt / 4)
      // ----------------------------------------------------------- the player
      if (phase !== "over") {
        const slow = swing < 0.22 ? 0.35 : 1
        let gx = k.x * 6.9 * slow,
          gv = k.y * 4.6 * slow
        // Left to themselves, the feet find the right depth.
        if (abs(k.y) < 0.2) {
          const want =
            phase === "play" && turn === "me"
              ? bounces || bvv >= 0
                ? clamp(bv - 1.6, -14, -3)
                : clamp(bv + bvv * 0.4, -12.6, -9.6)
              : -11.4
          gv = clamp((want - v) * 3, -4.8, 4.8)
        }
        if (abs(k.x) < 0.15 && phase === "play" && turn === "me") {
          // And they lean toward it, though not all the way.
          meet(v + 0.6)
          if (bvv < 0) gx = clamp((mu - 0.1 - u) * 2, -2.3, 2.3)
        }
        const j = 1 - exp(-dt * 11)
        vu += (gx - vu) * j
        vv += (gv - vv) * j
        u = clamp(u + vu * dt, -7, 7)
        v = clamp(v + vv * dt, -14.6, -1.6)
        beat += hypot(vu, vv) * dt * 2
        if ((k.hits || k.hits2) && swing > 0.5) {
          swing = 0
          spent = false
          lob = !!k.hits2
          w.sound("swish")
        }
        if (phase === "play" && turn === "me" && bvv < 0) {
          const plane = v + 0.6,
            due = (bv - plane) / -bvv,
            off = abs(bu + bvu * due - u),
            high = bh - floor(v)
          // How close it is to being time, for the bar.
          ripe = off < 2.2 && due < 0.9 ? clamp(1 - due / 0.9) : -1
          // The racket and the ball arrive together, or nearly.
          if (!spent && due <= dt && due > -0.16 && off < 1.75 && high < 3.4) {
            const miss = abs(swing - MEET)
            if (miss < SLACK) {
              bv = max(bv, plane)
              strike(
                clamp(1.08 - miss / SLACK) * (1 - max(0, off - 0.95) * 0.7),
              )
            }
          }
        } else ripe = -1
      }
      // ------------------------------------------------------------- the rival
      {
        let tu = 0,
          tv = 11.2
        if (phase === "play" && turn === "them") {
          tu = mu
          tv = mv
          // Reads it a moment late.
          if (bv < -4) tu = mix(0, mu, 0.4)
        }
        const go = clamp((tu - ou) * 5, -foe.pace, foe.pace)
        ovu += (go - ovu) * (1 - exp(-dt * 8))
        ou += ovu * dt
        ov += clamp((tv - ov) * 4, -foe.pace, foe.pace) * dt
        obeat += abs(ovu) * dt * 2
        if (phase === "play" && turn === "them" && bv > ov - 0.5 && bvv > 0)
          reply()
        // Past them.
        if (phase === "play" && turn === "them" && bv > 19)
          point(bounces > 0, bounces ? "Winner" : "Long")
        if (phase === "play" && turn === "me" && bv < -19)
          point(!bounces, bounces ? "Past you" : "Long")
      }
      // -------------------------------------------------------------- drawing
      const pace = hypot(vu, vv) / 3.4,
        y = floor(v),
        fore = bu >= u - 0.1 || swing < 0.4
      yaw = ease(
        yaw,
        PI + (pace > 0.6 ? clamp(-vu * 0.12, -0.7, 0.7) : 0),
        9,
        dt,
      )
      stride(p, beat, pace, time)
      p.x = X(u)
      p.y = y + bob(beat, pace)
      p.z = Z(v)
      p.yaw = yaw
      p.floor = y
      // Drawn back, through, and over the shoulder.
      const s = clamp(swing / 0.34),
        arc = swing < 0.5 ? mix(-0.9, 2.3, s) : 0.9
      p.swing[2] = arc
      p.side[2] = swing < 0.5 ? mix(-1.1, 0.5, s) : -0.25
      p.swing[3] = 0.6
      if (phase === "over") p.swing[3] = 2.8
      me.pose(p)
      const ra = yaw + (fore ? mix(1.5, -1, s) * (swing < 0.5 ? 1 : 0.4) : 0),
        hx = X(u) - cos(yaw) * 0.6 + sin(ra) * 0.55,
        hz = Z(v) + sin(yaw) * 0.6 + cos(ra) * 0.55
      mine.at(
        hx,
        y + (swing < 0.5 ? mix(0.95, 1.9, s) : 1.15),
        hz,
        yaw + PI,
        0,
        swing < 0.5 ? mix(-1.7, 0.6, s) : -0.6,
        1.15,
      )
      looks.forEach((m, i) => {
        const on = i === level % 3
        m.show(on)
        if (!on) return
        stride(p, obeat, abs(ovu) / 3.4, time + 1)
        p.x = X(ou)
        p.y = floor(ov) + bob(obeat, abs(ovu) / 3.4)
        p.z = Z(ov)
        p.yaw = 0
        p.floor = floor(ov)
        p.swing[2] = oswing < 0.4 ? mix(-0.8, 2.4, oswing / 0.4) : 0.9
        m.pose(p)
      })
      theirs.at(
        X(ou) - 0.7,
        floor(ov) + (oswing < 0.4 ? 1.5 : 1.1),
        Z(ov) + 0.5,
        0,
        0,
        oswing < 0.4 ? mix(1.6, -0.8, oswing / 0.4) : 0.5,
        1.15,
      )
      ball.at(X(bu), bh, Z(bv), time * 6, time * 9)
      bits.draw(dt, -1e9, (put) => {
        // Its shadow, and a ring where it comes down on this side.
        put(X(bu), floor(bv) + 0.02, Z(bv), 0.16, 0x2a2440, 0)
        if (phase !== "play" || turn !== "me" || bounces || bvv >= 0) return
        const drop = bh - floor(-9) - R,
          s_ = (bvh + Math.sqrt(max(0, bvh * bvh + 2 * G * drop))) / G,
          lu = bu + bvu * s_,
          lv = bv + bvv * s_,
          r = 0.35 + s_ * 0.5
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * PI * 2
          put(
            X(lu + cos(a) * r),
            floor(lv + sin(a) * r) + 0.05,
            Z(lv + sin(a) * r),
            0.1,
            abs(lu) > WIDE || lv < -LONG ? 0xff5a5a : 0xffd04a,
            1,
          )
        }
      })
      // From over the back fence.
      const tall = k.aspect < 1,
        base = floor(-12)
      aim(
        f,
        X(u * (tall ? 0.82 : 0.4)),
        base + (tall ? 8 : 7.4),
        Z(tall ? -19 : -17.8),
        X(mix(u * (tall ? 0.7 : 0.3), bu, 0.12)),
        base + (tall ? -0.6 : 0.2),
        Z(tall ? 0 : -1.4),
        1 - exp(-dt * 4.5),
      )
      f.big = String(score)
      f.small = `${foe.name} · ${"●".repeat(max(0, 3 - lost))}${"○".repeat(lost)}`
      f.bar = ripe
      f.lo = 1 - (MEET + 0.09) / 0.9
      f.hi = 1 - (MEET - 0.07) / 0.9
      f.main = phase === "over" ? "" : "Swing"
      f.second = phase === "over" ? "" : "Lob"
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
