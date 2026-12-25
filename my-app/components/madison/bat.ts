import { edge, saw, twisted } from "./ladder"
import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  frame,
  mix,
  one,
  posed,
  round,
  stride,
  wild,
  type Field,
  type Sport,
} from "./play"

// Home run derby off the Terrace, out over Mendota. The pitcher stands on a raft.
// Early pulls it, late pushes it, under it lifts and over it buries it.
const { sin, cos, abs, min, max, PI, hypot, exp } = Math
export const HOME: [number, number] = [-1287, -259]
let [X, Z] = HOME
const   MOUND = 17,
  R = 0.075,
  G = 9.8,
  FENCE = 76
type Kind = { name: string; pace: number; drop: number; bend: number }
const throws: Kind[] = [
  { name: "Fastball", pace: 1, drop: 0, bend: 0 },
  { name: "Changeup", pace: 0.74, drop: 0.3, bend: 0 },
  { name: "Curve", pace: 0.82, drop: 0.95, bend: 0.25 },
  { name: "Slider", pace: 0.92, drop: 0.2, bend: -0.7 },
]
// Where a ball would come down, for one hit that hard, that high.
export const carry = (v: number, up: number) => {
  let x = 0,
    y = 1,
    a = cos(up) * v,
    b = sin(up) * v
  for (let i = 0; i < 900 && y > 0; i++) {
    const s = hypot(a, b) * 0.0042
    a -= a * s * 0.016
    b -= (G + b * s) * 0.016
    x += a * 0.016
    y += b * 0.016
  }
  return x
}
const wood: Bit[] = [
  [0, 0, 0, 0.06, 0.4, 0.06, 0x8a5a34],
  [0, 0.4, 0, 0.09, 0.3, 0.09, 0xc89a60, 0.2],
  [0, 0.68, 0, 0.13, 0.42, 0.13, 0xd8aa70, 0.2],
]
const raft: Bit[] = [
  [0, -0.1, 0, 4, 0.5, 3.4, 0x9a7a5c],
  [0, 0.4, 0, 3.6, 0.06, 0.5, 0xfff6ec, 0.3],
  [0, 0.1, 1.72, 4, 0.34, 0.12, 0xc5203a, 0.4],
]
// Things to land one on, at three distances. Nearer pays less.
const prize = (ink: number): Bit[] => [
  [0, -0.1, 0, 5.4, 0.5, 5.4, 0xfff6ec, 0.2],
  [0, 0.38, 0, 3.8, 0.1, 3.8, ink, 0.6],
  [0, 0.46, 0, 1.6, 0.1, 1.6, 0xfff6ec, 0.7],
  [0, 0.4, 0, 0.1, 3.6, 0.1, 0x2a2440],
  [0.6, 3.1, 0, 1.2, 0.8, 0.06, ink, 0.7],
]
export function derby(w: Field): Sport {
  ;[X, Z] = w.spot ?? HOME
  // What is out there: the lake, or somebody's seats.
  const lie = (x: number, z: number) =>
    w.engine.height(x, z) < 0 ? 0 : (w.engine.foot(x, z) ?? 0)
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(46),
    y0 = g.low(X, Z) ?? e.height(X, Z) + 0.1,
    bits = kit.keep(dust(e, 200, 150)),
    ball = kit.make(round(R * 1.5, 0xfff6ec, 0xc5203a)),
    lumber = kit.make(wood),
    me = kit.figure(w.body),
    arm = kit.figure(
      person({ ...outfit(21), coat: 0x2f74c0, hat: 0x2f74c0, pack: undefined }),
    ),
    p = posed(0.9)
  kit.make(raft).at(X, lie(X, Z - MOUND), Z - MOUND)
  kit.make([[0, 0, 0, 0.5, 0.05, 0.5, 0xfff6ec, 0.5]]).at(X, y0, Z, PI / 4)
  // The fence is a string of buoys.
  for (let i = -8; i <= 8; i++) {
    const a = i * 0.1
    kit
      .make([
        [0, -0.2, 0, 0.9, 0.8, 0.9, i % 2 ? 0xc5203a : 0xfff6ec, 0.5],
        [0, 0.6, 0, 0.2, 0.7, 0.2, 0x2a2440],
      ])
      .at(
        X + sin(a) * FENCE,
        lie(X + sin(a) * FENCE, Z - cos(a) * FENCE),
        Z - cos(a) * FENCE,
      )
  }
  const lv = edge(1),
    marks = [
      { d: 88, a: any(-0.5, -0.2), ink: 0xffd04a, worth: 8 },
      { d: 97, a: any(0.15, 0.5), ink: 0x7addd6, worth: 12 },
      { d: 108, a: any(-0.15, 0.15), ink: 0xfb829c, worth: 20 },
    ].map((q) => ({
      ...q,
      hit: 0,
      x: X + sin(q.a) * q.d,
      z: Z - cos(q.a) * q.d,
      y: lie(X + sin(q.a) * q.d, Z - cos(q.a) * q.d),
      prop: kit.make(prize(q.ink)),
    })),
    reach = twisted("small") ? 0.21 : 0.29,
    pitches = 14
  let phase: "wait" | "wind" | "pitch" | "fly" | "after" | "over" = "wait",
    t = 0,
    n = 0,
    score = 0,
    far = 0,
    runs = 0,
    streak = 0,
    kind = throws[0],
    // Where it crosses the plate, and where the bat is looking.
    px = 0,
    py = 1,
    ax = 0,
    ay = 1,
    long = 0.6,
    swing = -1,
    bx = 0,
    by = 1,
    bz = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    slow = 1
  const next = () => {
    phase = "wait"
    t = 0
    slow = 1
    swing = -1
    kind = one(throws.slice(0, 1 + min(3, Math.floor(n / 4 + lv * 3))))
    px = any(-0.3, 0.3) * (1 + lv * 0.3)
    py = any(0.7, 1.35)
    long = (0.86 - lv * 0.3) / kind.pace / (twisted("quick") ? 1.16 : 1)
  }
  next()
  const settle = (text: string, got = 0, bad = false) => {
    phase = "after"
    t = 0
    n++
    score += got
    saw(got > 0)
    w.shout(got ? `${text} +${got}` : text, bad)
  }
  return {
    frame(real, time) {
      const dt = real * slow
      t += dt
      // The bat follows the thumb about the strike zone.
      if (phase !== "fly" && phase !== "after") {
        ax = clamp(ax + k.x * dt * 1.7 + k.dx * 1.5, -0.5, 0.5)
        ay = clamp(ay + k.y * dt * 1.7 - k.dy * 1.5, 0.45, 1.6)
        // Left alone it drifts back to the middle.
        if (!k.x && !k.y && phase === "wait") {
          ax *= exp(-dt * 2)
          ay += (1 - ay) * (1 - exp(-dt * 2))
        }
      }
      if (phase === "wait" && t > 0.7) {
        phase = "wind"
        t = 0
      } else if (phase === "wind" && t > 0.75) {
        phase = "pitch"
        t = 0
        w.sound("toss")
      }
      if (k.hits && swing < 0 && (phase === "pitch" || phase === "wind")) {
        swing = 0
        w.sound("swish")
      }
      if (swing >= 0) swing += dt
      if (phase === "pitch") {
        const q = t / long,
          late = max(0, q - 0.35) / 0.65
        bx = mix(0.3, px, q) + kind.bend * (late * late - late) * 1.1
        by = mix(2.35, py, q) + kind.drop * (q - q * q) * 1.9
        bz = -MOUND * (1 - q)
        // The barrel is out over the plate a tenth of a second after the press.
        const when = (swing - 0.11) * 1
        if (swing >= 0.11 && swing - dt < 0.11 && abs(bz) < 3.4) {
          const early = (1 - q) * long,
            off = hypot(ax - bx, (ay - by) * 1.15)
          void when
          if (abs(early) < 0.085 && off < reach + 0.1) {
            const clean = clamp(1 - off / (reach + 0.1)),
              square = 1 - abs(early) / 0.085,
              v = mix(19, 47, 0.62 * clean + 0.38 * square) + wild() * 1.2,
              up = clamp(0.42 + (by - ay) * 2.1 + wild() * 0.05, -0.35, 1.25),
              way = -early * 8.4 + wild() * 0.05
            vx = sin(way) * cos(up) * v
            vz = -cos(way) * cos(up) * v
            vy = sin(up) * v
            phase = "fly"
            t = 0
            w.sound(clean > 0.6 ? "thump" : "tock")
            for (let i = 0; i < 14; i++)
              bits.add(
                X + bx,
                y0 + by,
                Z,
                any(-4, 4),
                any(0, 5),
                any(-7, -1),
                clean > 0.6 ? 0xffd04a : 0xc89a60,
                0.09,
                0.5,
              )
            slow = clean > 0.75 && square > 0.5 ? 0.42 : 1
          }
        }
        if (phase === "pitch" && q > 1.12) {
          streak = 0
          w.sound("grab")
          settle(swing < 0 ? "Watched it" : "Swing and a miss", 0, true)
        }
      }
      if (phase === "fly") {
        if (slow < 1 && t > 0.2) slow = 1
        for (let i = 0; i < 3; i++) {
          const s = dt / 3,
            d = hypot(vx, vy, vz) * 0.0042
          vx -= vx * d * s
          vz -= vz * d * s
          vy -= (G + vy * d) * s
          bx += vx * s
          by += vy * s
          bz += vz * s
        }
        bits.add(X + bx, y0 + by, Z + bz, 0, 0, 0, 0xfff6ec, 0.16, 0.7, 0)
        const wet = e.height(X + bx, Z + bz) < 0,
          at = wet ? -y0 : lie(X + bx, Z + bz) - y0
        if (by < at) {
          const d = Math.round(hypot(bx, bz) * 1.094 * 3.35),
            m = hypot(bx, bz),
            fair = abs(Math.atan2(bx, -bz)) < 0.83 && bz < 0,
            on = marks.find((q) => hypot(X + bx - q.x, Z + bz - q.z) < 3.6)
          for (let i = 0; i < 40; i++)
            bits.add(
              X + bx,
              wet ? 0.2 : y0 + at + 0.2,
              Z + bz,
              any(-3, 3),
              any(3, 11),
              any(-3, 3),
              wet ? (i % 3 ? 0xe8f6ff : 0x7ab8e8) : i % 3 ? 0xffe0a0 : 0xc5203a,
              0.28,
              1.2,
            )
          w.sound(wet ? "splash" : "thud")
          if (fair && m > FENCE) {
            runs++
            streak++
            far = max(far, d)
            let got = 5 + Math.floor((m - FENCE) / 5) + min(5, streak - 1)
            if (on) {
              got += on.worth
              on.hit = 1
              w.sound("bells")
            }
            w.sound("roar")
            cheer(bits, X, y0 + 2.6, Z - 2, 36)
            settle(on ? "On the target!" : `Gone. ${d} feet`, got)
          } else {
            streak = 0
            settle(
              !fair ? "Foul" : m > 50 ? `Off the wall. ${d} feet` : "Easy out",
              fair && m > 50 ? 2 : 0,
              true,
            )
          }
        }
      }
      if (phase === "after" && t > 1.5) {
        if (n >= pitches) {
          phase = "over"
          w.done({
            score,
            text:
              runs >= 10
                ? "The lake would like a word."
                : runs >= 5
                  ? "Somebody in a kayak just waved a white towel."
                  : runs
                    ? "One is all it takes to tell people about it."
                    : "The pitcher asked if you’d like it slower.",
            rows: [
              ["Home runs", `${runs} of ${pitches}`],
              ["Longest", far ? far + " feet" : "None yet"],
            ],
          })
        } else next()
      }
      // ----------------------------------------------------------- drawing
      const fly = phase === "fly" || (phase === "after" && hypot(bx, bz) > 6),
        s = clamp(swing / 0.24, 0, 1),
        turn = swing < 0 ? 0 : s
      stride(p, 0, 0, time)
      p.x = X - 0.85
      p.z = Z + 0.1
      p.y = y0
      p.floor = y0
      p.yaw = PI / 2 + mix(0.35, 1.5, turn)
      p.pitch = 0.12
      p.swing[2] = p.swing[3] = mix(1.5, 1.35, turn)
      p.side[2] = mix(0.5, -0.4, turn)
      p.side[3] = mix(-0.4, 0.5, turn)
      p.swing[4] = 0.25
      p.swing[5] = -0.25
      me.pose(p)
      // The bat: up off the shoulder, then level and round.
      const round_ = mix(-0.3, 3.4, turn),
        flat =
          swing < 0
            ? 0.16 + sin(time * 3) * 0.08
            : sin(min(1, s * 2.2) * PI * 0.5) * 1.55
      lumber.at(
        X - mix(0.12, 0.6, min(1, turn * 2)),
        y0 + mix(1.3, mix(1.1, ay, 0.7), turn),
        Z - 0.1,
        round_,
        flat,
        0,
      )
      stride(p, 0, 0, time + 2)
      const up = phase === "wind" ? t / 0.75 : phase === "pitch" ? 1 : 0
      p.x = X
      p.z = Z - MOUND - 0.4 + up * 0.5
      p.y = p.floor = lie(X, Z - MOUND) + 0.42
      p.yaw = 0
      p.swing[3] = phase === "wind" ? up * 3 : phase === "pitch" ? 0.6 : 0
      p.swing[4] = phase === "wind" ? sin(up * PI) * 1.4 : 0
      p.pitch = phase === "pitch" ? 0.35 : 0
      arm.pose(p)
      const seen = phase === "pitch" || phase === "fly"
      ball.show(seen)
      if (seen) ball.at(X + bx, y0 + by, Z + bz, t * 9, t * 14, 0)
      marks.forEach((q, i) => {
        q.hit = max(0, q.hit - dt * 0.4)
        q.prop.at(
          q.x,
          q.y +
            sin(time * 1.4 + i * 2) * 0.12 + sin(q.hit * 20) * q.hit * 0.8,
          q.z,
          time * 0.1 + i,
        )
      })
      bits.draw(real, -1, (put) => {
        // Where the bat is looking, and where the ball will cross.
        if (phase === "wait" || phase === "wind" || phase === "pitch") {
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * PI * 2
            put(
              X + ax + cos(a) * reach,
              y0 + ay + sin(a) * reach,
              Z,
              0.045,
              0xffd04a,
              1,
            )
          }
          put(X + ax, y0 + ay, Z, 0.05, 0xfff6ec, 1)
          const q = phase === "pitch" ? t / long : 0
          if (phase === "pitch" && !twisted("dark") && q > lv * 0.45)
            for (let i = 0; i < 20; i++) {
              const a = (i / 20) * PI * 2,
                r = R * 1.4 + (1 - min(1, q)) * 0.7
              put(
                X + px + cos(a) * r,
                y0 + py + sin(a) * r,
                Z,
                0.04,
                q > 0.82 ? 0x7ee0a0 : 0x7ab8ff,
                1,
              )
            }
          // The strike zone's corners.
          for (const u of [-0.5, 0.5])
            for (const v of [0.45, 1.6])
              put(X + u, y0 + v, Z, 0.05, 0xfff6ec, 0.7)
        }
      })
      const tall = k.aspect < 1,
        d = fly ? hypot(bx, bz) : 0,
        chase = clamp(d / 90)
      aim(
        f,
        X + mix(0.55, bx * 0.5, chase),
        y0 + mix(1.75, 14, chase),
        Z + mix(tall ? 5 : 3.7, -26, chase),
        X + mix(0, bx, fly ? 0.4 + chase * 0.6 : 0),
        fly ? y0 + mix(1.4, by, 0.75) : y0 + 1.12,
        fly ? Z + bz * mix(0.6, 1, chase) - 6 * (1 - chase) : Z - 10,
        1 - exp(-real * (fly ? 5 : 7)),
      )
      f.big = String(score)
      f.small =
        phase === "pitch" || phase === "wind"
          ? kind.name
          : `${pitches - n} ${pitches - n === 1 ? "pitch" : "pitches"} left`
      f.main =
        phase === "wait" || phase === "wind" || phase === "pitch" ? "Swing" : ""
      return f
    },
    drop: () => kit.drop(),
  }
}
