import { edge, saw, twisted } from "./ladder"
import { outfit, person } from "./figures"
import { fly, GOAL, strike, type Ball } from "./pitch"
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
  stride,
  type Field,
  type Sport,
} from "./play"

// The other end of a penalty. From behind the net: read the run-up, watch where
// it is going, and get there. Moving the gloves is free, but a dive is a promise.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp } = Math
// A few strides out from the real goal, whose back posts would be in the way.
const [GX, GZ] = [GOAL[0] + 8, GOAL[1]],
  HALF = 3.6,
  BAR = 3.3,
  R = 0.2
type Kind = "penalty" | "drive" | "curler" | "chip" | "header"
// What comes next: all penalties to begin with, and then everything.
export const menu = (n: number): Kind =>
  n < 3
    ? "penalty"
    : (["drive", "penalty", "curler", "chip", "header"] as const)[
        Math.floor(Math.random() * min(5, 2 + n / 3))
      ]
// Seconds of warning, and how close to the corners they can put it.
export const level = (n: number) => {
  const k = 1 - exp(-n / 14)
  return {
    slow: mix(1.75, 1, k),
    wide: mix(2.5, 3.25, k),
    feint: mix(0, 0.45, k),
  }
}
const names: Record<Kind, string> = {
  penalty: "Penalty",
  drive: "From distance",
  curler: "It’s bending",
  chip: "Chip",
  header: "Cross coming in",
}
export function keeping(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(52),
    gy = g.low(GX + 2, GZ) ?? e.height(GX + 2, GZ) + 0.36,
    X = (d: number) => GX + d,
    Z = (u: number) => GZ - u
  e.empty([GX - 8, GX + 44, GZ - 30, GZ + 30])
  const ball = kit.make(round(R, 0xfff6ec, 0x2a2440)),
    paper = kit.keep(dust(e, 140, 260)),
    me = kit.figure(w.body),
    gloves = [0, 1].map(() =>
      kit.make([
        [0, -0.16, 0, 0.32, 0.34, 0.26, 0xffd04a, 0.5],
        [0, -0.24, 0, 0.26, 0.1, 0.24, 0x2a2440],
      ]),
    ),
    them = [12, 45, 78].map((s, i) =>
      kit.figure(
        person({
          ...outfit(s),
          coat: 0x3f8a5a,
          trim: i ? 0xfff6ec : 0xffd04a,
          pants: 0xfff6ec,
          hat: undefined,
          pack: undefined,
          scarf: undefined,
        }),
      ),
    ),
    p = posed(0.9),
    b: Ball = { u: 0, h: R, d: 11, vu: 0, vh: 0, vd: 0 }
  let phase: "wait" | "run" | "fly" | "after" | "over" = "wait",
    t = 0,
    n = 0,
    kind: Kind = "penalty",
    lost = 0,
    saved = 0,
    run = 0,
    longest = 0,
    score = 0,
    u0 = 0,
    d0 = 11,
    tu = 0,
    th = 1,
    curl = 0,
    pace = 1,
    // A look the wrong way on the run-up.
    lie = 0,
    // The gloves: where they are and how fast, and a dive once it has begun.
    hu = 0,
    hh = 1.3,
    dive = 0,
    du = 0,
    dh = 0,
    down = 0,
    slow = 1,
    cross = 0,
    said = ""
  const most = twisted("one") ? 1 : 3
  const next = () => {
    phase = "wait"
    t = 0
    const m = n + edge(42)
    kind = menu(Math.floor(m))
    const l = level(m)
    pace =
      (twisted("quick") ? 0.82 : 1) *
      l.slow *
      (kind === "chip" ? 1.25 : kind === "drive" ? 1.05 : 1)
    d0 =
      kind === "penalty"
        ? 11
        : kind === "drive"
          ? any(18, 24)
          : kind === "curler"
            ? any(16, 21)
            : kind === "chip"
              ? 14
              : 6.5
    u0 = kind === "penalty" ? 0 : any(-7, 7)
    tu = any(0.5, 1) * l.wide * (Math.random() < 0.5 ? -1 : 1)
    if (Math.random() < 0.16) tu *= 0.15
    th =
      kind === "chip"
        ? any(2, 2.9)
        : Math.random() < 0.6
          ? any(0.25, 1)
          : any(1.6, 2.8)
    curl = kind === "curler" ? (tu > 0 ? 1 : -1) * any(0.5, 0.95) : 0
    lie = Math.random() < l.feint ? -Math.sign(tu) : Math.sign(tu)
    b.u = u0
    b.h = kind === "header" ? 2.1 : R
    b.d = d0
    b.vu = b.vh = b.vd = 0
    dive = down = 0
    slow = 1
    cross = u0 > 0 ? -16 : 16
    w.shout(names[kind])
  }
  const settle = (good: boolean, text: string, more = 0) => {
    phase = "after"
    t = 0
    n++
    saw(good)
    said = text
    if (good) {
      saved++
      run++
      longest = max(longest, run)
      const got = more + min(10, (run - 1) * 2)
      score += got
      w.shout(`${text} +${got}`)
      w.sound(run % 3 ? "coin" : "roar")
      cheer(paper, X(0.8), gy + b.h, Z(b.u), 22)
    } else {
      run = 0
      lost++
      w.shout(text, true)
      w.sound("gasp")
    }
  }
  next()
  const reach = () => {
    // Both gloves, then the arms and the body behind them.
    if (hypot(b.u - hu, b.h - hh) < 0.62) return 2
    const low = dive ? 0.25 : 0,
      fu = hu - du * 1.6 * min(1, dive * 3),
      fh = dive ? max(low, hh - 0.3) : 0
    for (let i = 1; i < 6; i++) {
      const q = i / 5
      if (hypot(b.u - mix(hu, fu, q), b.h - mix(hh, fh, q)) < 0.42) return 1
    }
    return 0
  }
  return {
    frame(real, time) {
      const dt = real * slow
      t += dt
      const live = phase !== "over"
      // ----------------------------------------------------------- the gloves
      if (live && !dive) {
        // A shuffle along the line, quicker to change height than place.
        hu = clamp(hu - k.x * 3.6 * dt - k.dx * 5, -2.6, 2.6)
        hh = clamp(ease(hh, 1.25 + k.y * 1.1, 9, dt), 0.3, 2.7)
        if (k.hits && phase !== "wait") {
          dive = 0.001
          const l = hypot(k.x, k.y)
          // Seen from behind, so right is the kicker's left.
          du = l > 0.2 ? -k.x / max(1, l) : 0
          dh = l > 0.2 ? k.y / max(1, l) : 0
          w.sound("swish")
        }
      } else if (dive) {
        dive += dt
        const push = max(0, 1 - dive / 0.42)
        hu = clamp(hu + du * 11.5 * push * dt, -4, 4)
        hh = clamp(
          hh + (dh * 6.5 * push - max(0, dive - 0.2) * 7) * dt,
          0.22,
          3.1,
        )
        if (dive > 0.5) down = ease(down, 1, 8, dt)
        if (dive > 1.15 && phase !== "after") {
          // Up again, for whatever is left of it.
          dive = down = 0
          hh = 1
        }
      }
      // ------------------------------------------------------------ the kick
      if (phase === "wait" && t > 1.1) {
        phase = "run"
        t = 0
      }
      const long = kind === "header" ? 0.95 : kind === "penalty" ? 0.8 : 0.62
      if (phase === "run") {
        if (kind === "header") {
          // It comes over from the wing first.
          const q = clamp(t / long)
          b.u = mix(cross, u0, q)
          b.d = mix(9, d0, q)
          b.h = 2.1 + sin(q * PI) * 3.4
        }
        if (t > long) {
          phase = "fly"
          t = 0
          const power = kind === "chip" ? 0.05 : kind === "drive" ? 0.85 : 0.55
          strike(b, u0, d0, tu, th, power, curl)
          if (kind === "header") {
            const s = 0.72 * pace
            b.h = 2.1
            b.vu = (tu - u0) / s
            b.vd = -d0 / s
            b.vh = (th - 2.1) / s + 4.9 * s
          } else if (kind === "chip") {
            const s = 1.25
            b.vu = (tu - u0) / s
            b.vd = -d0 / s
            b.vh = (th - R) / s + 4.9 * s
          }
          w.sound("toss")
        }
      }
      if (phase === "fly" || phase === "after") {
        // Slowed down a little for the first few, which is only fair.
        const step = (dt / (phase === "fly" ? pace : 1)) * 1
        for (let i = 0; i < 4; i++) {
          const was = b.d
          if (kind === "chip" || kind === "header") {
            b.vh -= 9.8 * (step / 4)
            b.u += b.vu * (step / 4)
            b.h += b.vh * (step / 4)
            b.d += b.vd * (step / 4)
          } else fly(b, phase === "fly" ? curl : 0, step / 4)
          if (b.h < R) {
            b.h = R
            b.vh = abs(b.vh) * 0.5
          }
          if (phase === "fly" && was > 0.7 && b.d <= 0.7) {
            const got = reach()
            if (got) {
              const held = got === 2 && !dive
              if (held) {
                b.vu = b.vh = b.vd = 0
              } else {
                b.vd = any(5, 9)
                b.vu = (b.u - hu * 0.5) * any(1.5, 3)
                b.vh = any(1, 5)
              }
              w.sound("thud")
              const corner = abs(tu) > 2.4 && (th < 0.8 || th > 2)
              settle(
                true,
                held
                  ? "Held"
                  : corner
                    ? "Fingertips"
                    : dive
                      ? "Saved"
                      : "Blocked",
                (corner ? 20 : 10) +
                  (kind === "penalty" ? 0 : 3) +
                  (held ? 3 : 0),
              )
              if (corner) slow = 0.4
            }
          }
          if (phase === "fly" && was > 0 && b.d <= 0)
            settle(
              false,
              abs(tu) > 2.6 ? "In the corner" : dive ? "Under you" : "Goal",
            )
          if (phase === "after" && b.d < -1.3 && b.d > -3) {
            b.d = -1.3
            b.vd = 0.6
            b.vu *= 0.2
          }
        }
      }
      if (phase === "after" && t > 1.25 * slow + 0.4) {
        if (lost >= most) {
          phase = "over"
          w.done({
            score,
            text:
              saved > 18
                ? "They’ve painted your outline on the net."
                : saved > 9
                  ? "Nobody wants to take the next one."
                  : saved > 3
                    ? "Good hands. The corners are a long way apart, though."
                    : "In fairness, it is a very big goal.",
            rows: [
              ["Saves", String(saved)],
              ["Best run", String(longest)],
            ],
          })
        } else {
          hu = 0
          hh = 1.25
          next()
        }
      }
      // ------------------------------------------------------------- drawing
      const lean = dive ? min(1, dive * 4.5) : 0,
        over = atan2(du, max(0.2, dh + 0.35)) * lean,
        fu = hu - sin(over) * 1.95,
        fh = max(0, hh - cos(over) * 1.95 - (dive ? 0 : 5)),
        idle = phase === "wait" || phase === "run"
      stride(p, time * 6, idle ? 0.25 : 0, time)
      p.x = X(0.55)
      p.y = gy + (dive ? max(0, fh) : idle ? abs(sin(time * 5)) * 0.07 : 0)
      p.z = Z(dive ? fu : hu)
      p.yaw = PI / 2
      p.roll = dive ? -over * (1 + down * 0.1) : 0
      p.floor = gy
      const up = clamp(hh / 2.6)
      p.swing[2] = p.swing[3] = dive ? 2.95 : mix(0.5, 2.8, up)
      p.side[2] = dive ? -0.14 : -0.42
      p.side[3] = dive ? 0.14 : 0.42
      if (!dive) p.swing[4] = p.swing[5] = 0.12
      me.pose(p)
      gloves.forEach((q, i) => {
        const s = (i ? 1 : -1) * 0.24
        q.at(X(0.75), gy + hh, Z(hu + s * cos(over)), PI / 2, 0, -over)
      })
      ball.at(X(b.d), gy + b.h, Z(b.u), time * 4, b.d * 2)
      them.forEach((m, i) => {
        const main_ = i === 0,
          q = phase === "run" ? clamp(t / long) : phase === "wait" ? 0 : 1
        if (main_) {
          const from = kind === "header" ? 1.4 : 2.6
          stride(p, q * 7, q > 0 && q < 1 ? 1.7 : 0, time)
          p.x = X(d0 + mix(from, 0.4, q))
          p.z = Z(u0 + mix(-0.9 * lie, -0.25, q))
          p.y =
            gy +
            (kind === "header" && phase !== "wait"
              ? sin(
                  clamp((t + (phase === "run" ? 0 : long)) / (long * 1.3)) * PI,
                ) * 0.9
              : 0)
          // The hips give it away, unless they are lying.
          p.yaw = -PI / 2 + lie * 0.42 * q + atan2(u0, d0) * 0.6
          if (phase === "fly" && t < 0.4 && kind !== "header") p.swing[4] = 1.3
          if (phase === "after" && said && !run) p.swing[2] = p.swing[3] = 2.8
        } else {
          stride(p, 0, 0, time + i)
          p.x = X(d0 + 5 + i * 2)
          p.z = Z(u0 + (i === 1 ? -6 : 6))
          p.y = gy
          p.yaw = -PI / 2
        }
        p.floor = gy
        m.pose(p)
      })
      paper.draw(real, gy + 0.03, (put) => {
        // Goalposts that read from here, and the net between.
        for (let i = 0; i <= 20; i++) {
          const q = i / 20
          for (const s of [-1, 1])
            put(X(0), gy + q * BAR, Z(s * HALF), 0.17, 0xffffff, 0.8)
        }
        for (let i = 0; i <= 40; i++)
          put(X(0), gy + BAR, Z(mix(-HALF, HALF, i / 40)), 0.17, 0xffffff, 0.8)
        for (let i = 1; i < 14; i++)
          for (let j = 1; j < 6; j++)
            put(
              X(-0.05),
              gy + (j / 6) * BAR,
              Z(mix(-HALF, HALF, i / 14)),
              0.03,
              0xfff6ec,
              0.4,
            )
        // Where it is headed, coming into focus as it gets here.
        if (phase === "fly") {
          const s = max(0, (0.7 - b.d) / (b.vd || -1)),
            q = clamp(1 - s / 0.9),
            blur = (1 - q) * 1.3,
            r = 0.35 + (1 - q) * 0.9
          const gu = b.u + b.vu * s + sin(n * 7.3) * blur,
            gh = clamp(b.h + b.vh * s - 4.9 * s * s, 0.2, 3.2)
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * PI * 2 + time
            put(
              X(0.7),
              gy + gh + sin(a) * r,
              Z(gu + cos(a) * r),
              0.09,
              q > 0.7 ? 0xff5a5a : 0xffd04a,
              1,
            )
          }
        }
      })
      aim(
        f,
        X(k.aspect < 1 ? -8.4 : -5.6),
        gy + 2.75,
        Z(hu * 0.35),
        X(9),
        gy + 1.1,
        Z(hu * 0.2 + b.u * 0.08),
        1 - exp(-real * 5),
      )
      f.score = score
      f.big = String(score)
      f.small = `${names[kind]} · ${"●".repeat(max(0, most - lost))}${"○".repeat(lost)}`
      f.main = live ? "Dive" : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
