import { edge, twisted } from "./ladder"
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
  round,
  type Field,
  type Sport,
} from "./play"
import { PLACE } from "./rooms"

// Ping pong in the corner of the house. The bat follows by itself; when to swing
// and where to put it is up to you. First to seven.
const { sin, cos, abs, min, max, PI, exp } = Math
const [X0, Y0, Z0] = PLACE,
  X = X0 + 5,
  Y = Y0 + 1.06,
  Z = Z0 + 7.4,
  HALF = 1,
  LONG = 1.85,
  NET = 0.17,
  G = 5.4,
  R = 0.05,
  // Where the bats meet it, past the end of the table.
  END = LONG + 0.38
export const foe = (n: number) => ({
  name: [
    "Danny",
    "Danny, shoes off",
    "The treasurer",
    "Two-time house champ",
    "A guy named Lin",
  ][min(4, Math.floor(n))],
  // How often it comes back, how fast, and how close to the edges.
  get: 1 - 0.24 * exp(-n * 0.55),
  pace: 1 + min(1.1, n * 0.15),
  wide: 0.5 + min(5.5, n) * 0.09,
})
const bat = (ink: number): Bit[] => [
  [0, 0, 0, 0.05, 0.16, 0.05, 0xc89a60],
  [0, 0.14, 0, 0.24, 0.2, 0.04, ink, 0.4],
  [0, 0.11, 0, 0.16, 0.27, 0.041, ink, 0.4],
]
export function pingPong(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(46)
  f.room = true
  const ball = kit.make(round(R, 0xffb03a)),
    mine = kit.make(bat(0xd8324a)),
    his = kit.make(bat(0x3a6ae0)),
    bits = kit.keep(dust(e, 90, 30)),
    him = kit.figure(person({ ...outfit(12), hat: undefined })),
    p = posed(0.8)
  // From here: u is to the right, v is away, h is up off the table.
  let u = 0,
    v = -END,
    h = 0.4,
    vu = 0,
    vv = 0,
    vh = 0,
    spin = 0,
    phase: "serve" | "play" | "point" | "over" = "serve",
    toMe = true,
    bounced = 0,
    t = 0,
    serving = true,
    a = 0,
    b = 0,
    level = 0,
    wins = 0,
    score = 0,
    shots = 0,
    longest = 0,
    bu = 0,
    ou = 0,
    swing = 0,
    swing2 = 0,
    // Whether he is getting this one.
    will = true,
    said = ""
  const nextUp = () => {
    const r = foe(level + edge(5.5))
    return { ...r, pace: r.pace * (twisted("quick") ? 1.18 : 1) }
  }
  let rival = foe(edge(5.5))
  // From here to a spot on the other side, over the net, in so many seconds.
  const send = (tu: number, tv: number, long: number, sp: number) => {
    vu = (tu - u) / long
    vv = (tv - v) / long
    spin = sp
    const g = G + sp
    vh = (R - h) / long + (g * long) / 2
    // Over the tape, whatever it takes.
    const q = -v / vv
    if (h + vh * q - (g * q * q) / 2 < NET + 0.1) {
      const more = long * 1.18
      if (long < 1.4) send(tu, tv, more, sp)
    }
    bounced = 0
  }
  const serve = () => {
    phase = "serve"
    t = 0
    shots = 0
    vu = vv = vh = 0
    toMe = !serving
    will = true
  }
  const point = (won: boolean, why: string) => {
    if (phase !== "play") return
    phase = "point"
    t = 0
    longest = max(longest, shots)
    if (won) {
      a++
      const got = 5 + min(20, shots)
      score += got
      w.shout(`${why} +${got}`)
      w.sound("coin")
    } else {
      b++
      w.shout(why, true)
      w.sound("thud")
    }
    said = ""
  }
  // How good a swing is: how far the ball is from where the bat wants it.
  const meet = () => abs(v + END) / abs(vv || 1)
  const reach_ = () => max(0.1, 0.175 - level * 0.012)
  const strike = () => {
    if (swing > 0.25) return
    swing = 1
    const off = meet(),
      near = toMe && phase === "play" && bounced === 1 && abs(u - bu) < 0.5
    if (!near || off > reach_()) {
      w.sound("swish")
      return
    }
    const late = v < -END ? 1 : -1,
      clean = off < 0.075,
      hard = clamp(k.y),
      soft = clamp(-k.y),
      // Late goes wide of where it was meant, and so does greedy.
      stray = (off / reach_()) * 0.5 * late + (hard ? any(-0.12, 0.12) : 0),
      tu = clamp(k.x * 0.78, -0.86, 0.86) + stray
    shots++
    toMe = false
    send(
      tu,
      mix(LONG * 0.72, LONG * 0.36, soft),
      mix(0.62, 0.43, hard) + soft * 0.16 - (clean ? 0.04 : 0),
      hard * 3 - soft,
    )
    w.sound(clean ? "tock" : "click")
    if (clean) {
      score += 1
      for (let i = 0; i < 6; i++)
        bits.add(
          X - u,
          Y + h,
          Z + v,
          any(-1, 1),
          any(0, 1.5),
          any(-1, 1),
          0xffd04a,
          0.04,
          0.4,
        )
    }
    // Hard ones and corners get past people.
    const d = abs(tu - ou)
    will =
      Math.random() <
      rival.get -
        max(0, d - 0.6) * 0.42 -
        hard * 0.12 -
        (clean ? 0.04 : 0) -
        soft * 0.1 +
        (shots < 3 ? 0.12 : 0)
  }
  const reply = () => {
    if (!will) return
    swing2 = 1
    shots++
    toMe = true
    const wide = rival.wide * any(-1, 1)
    send(
      wide,
      -LONG * any(0.5, 0.8),
      (0.78 - min(0.2, shots * 0.006)) / rival.pace,
      any(0, 1.2),
    )
    w.sound("click")
    // Everybody misses sometimes.
    if (Math.random() < 0.035) vu += any(-1, 1) * 1.4
  }
  serve()
  w.shout(rival.name)
  return {
    frame(dt, time) {
      t += dt
      swing = max(0, swing - dt * 4.2)
      swing2 = max(0, swing2 - dt * 4.2)
      if (phase === "serve") {
        v = serving ? -END + 0.1 : END - 0.1
        u = serving ? bu - 0.02 : ou
        h = 0.42 + sin(time * 3) * 0.015
        if (serving ? k.hits : t > 1.3) {
          phase = "play"
          t = 0
          if (serving) {
            swing = 1
            shots = 1
            toMe = false
            send(
              clamp(k.x * 0.7, -0.8, 0.8) + any(-0.05, 0.05),
              LONG * 0.6,
              0.72,
              0,
            )
            will = Math.random() < 0.96
          } else {
            toMe = true
            swing2 = 1
            shots = 1
            send(rival.wide * any(-1, 1), -LONG * 0.62, 0.84 / rival.pace, 0)
          }
          w.sound("click")
        }
      } else {
        if (phase === "play" && k.hits) strike()
        const n = max(1, Math.ceil(dt / 0.006)),
          q = dt / n
        for (let i = 0; i < n; i++) {
          const was = v
          u += vu * q
          v += vv * q
          vh -= (G + spin) * q
          h += vh * q
          if (phase === "play" && was * v < 0 && h < NET + R) {
            point(toMe, toMe ? "Into the net" : "In the net")
            vv *= -0.12
            vu *= 0.2
          }
          if (h < R && vh < 0 && abs(u) < HALF + 0.03 && abs(v) < LONG + 0.03) {
            h = R
            vh *= -0.86
            // Topspin kicks forward.
            vv *= 1 + spin * 0.03
            spin = 0
            w.sound("pop")
            bounced++
            const ok = v > 0 !== toMe
            if (phase === "play" && (!ok || bounced > 1))
              point(
                !ok ? toMe : !toMe,
                !ok
                  ? toMe
                    ? "He put it down short"
                    : "Short"
                  : toMe
                    ? "Two bounces"
                    : "Winner",
              )
          }
          if (h < -0.95 && vh < 0) {
            h = -0.95
            vh *= -0.55
            vu *= 0.7
            vv *= 0.7
          }
          if (phase === "play") {
            if (!toMe && will && bounced === 1 && v > END) reply()
            const gone = v < -END - 0.9 || v > END + 0.9 || h < -0.6
            if (gone) {
              if (!bounced) point(toMe, toMe ? "Long" : "Off the table")
              else point(!toMe, toMe ? "Past you" : "Past him")
            }
          }
        }
      }
      if (phase === "point" && t > 1.4) {
        const top = max(a, b)
        if (top >= 7 && abs(a - b) > 1) {
          if (a > b) {
            wins++
            const got = 60 + (a - b) * 5
            score += got
            w.shout(`Game. +${got}`)
            w.sound("roar")
            cheer(bits, X, Y + 1, Z, 40)
            level++
            rival = nextUp()
            a = b = 0
            serving = false
            serve()
            t = -1.6
            said = rival.name
          } else {
            phase = "over"
            t = 0
          }
        } else {
          if ((a + b) % 2 === 0) serving = !serving
          serve()
        }
      }
      if (said && t > -0.4) {
        w.shout("Next up: " + said)
        said = ""
      }
      if (phase === "over" && t - dt < 0.9 && t >= 0.9)
        w.done({
          score,
          text:
            wins > 3
              ? "They’re engraving something."
              : wins > 1
                ? "The line for next game got very quiet."
                : wins
                  ? "Winner stays on. You stayed on, once."
                  : "In fairness, he practices instead of studying.",
          rows: [
            ["Games won", String(wins)],
            ["Longest rally", String(longest)],
          ],
        })
      // Both bats go where the ball will be.
      const ahead = (end: number) => {
        const q = (end - v) / (vv || 1)
        return q > 0 && q < 1.4 ? u + vu * q : u
      }
      bu = ease(
        bu,
        phase === "serve" && serving
          ? k.x * 0.5
          : toMe
            ? clamp(ahead(-END), -1.35, 1.35)
            : 0,
        toMe ? 9 : 3,
        dt,
      )
      ou = ease(
        ou,
        toMe
          ? 0
          : will || phase !== "play"
            ? clamp(ahead(END), -1.3, 1.3)
            : ahead(END) * 0.45,
        toMe ? 2.5 : 6,
        dt,
      )
      // u goes right as they see it, and they are looking toward +z.
      ball.at(X - u, Y + h, Z + v)
      const at = toMe && phase === "play" ? clamp(h, 0.12, 0.7) : 0.3
      mine.at(
        X - bu - 0.02,
        Y + at - 0.24,
        Z - END - 0.06 + sin(swing * PI) * 0.3,
        (1 - swing) * 0.2,
        -0.25 + sin(swing * PI) * 0.6,
        k.x * 0.25,
      )
      his.at(
        X - ou,
        Y + (toMe ? 0.3 : clamp(h, 0.12, 0.7)) - 0.24,
        Z + END + 0.06 - sin(swing2 * PI) * 0.3,
        PI,
        -0.25 + sin(swing2 * PI) * 0.6,
      )
      p.x = X - ou - 0.3
      p.y = p.floor = Y0
      p.z = Z + END + 0.62
      p.yaw = PI
      p.pitch = 0.16
      p.roll = (toMe ? 0 : clamp(ahead(END) - ou, -1, 1)) * -0.14
      p.swing[2] = 0.55
      p.swing[3] = 1.05 + sin(swing2 * PI) * 0.7
      p.side[2] = -0.25
      p.swing[4] = 0.35 + sin(time * 5) * 0.06
      p.swing[5] = 0.3 - sin(time * 5) * 0.06
      him.pose(p)
      bits.draw(dt, Y - 1, (put) => {
        // Where it will come down, and a shadow under it.
        if (h > 0 && abs(u) < HALF && abs(v) < LONG)
          put(X - u, Y + 0.008, Z + v, 0.05, 0x14213a)
        if (toMe && phase === "play" && !bounced) {
          const g = G + spin,
            q = (vh + Math.sqrt(max(0, vh * vh + 2 * g * (h - R)))) / g,
            lu = u + vu * q,
            lv = v + vv * q
          for (let i = 0; i < 8; i++)
            put(
              X - lu + cos(i * 0.785) * 0.12,
              Y + 0.012,
              Z + lv + sin(i * 0.785) * 0.12,
              0.03,
              0xffd04a,
              1,
            )
        }
      })
      const slim = k.aspect < 1
      aim(
        f,
        X - bu * 0.35,
        Y + (slim ? 1.75 : 1.2),
        Z - END - (slim ? 2.5 : 1.75),
        X - bu * 0.15,
        Y - 0.05,
        Z + 0.4,
        1 - exp(-dt * 7),
      )
      f.big = `${a}–${b}`
      f.small = rival.name
      const due = toMe && phase === "play" && bounced === 1
      f.bar = due ? clamp(0.8 * (1 - (v + END) / abs(vv || 1) / 0.55)) : -1
      f.lo = 0.68
      f.hi = 0.92
      f.main =
        phase === "over"
          ? ""
          : phase === "serve"
            ? serving
              ? "Serve"
              : "Wait"
            : "Swing"
      return f
    },
    drop: () => kit.drop(),
  }
}
