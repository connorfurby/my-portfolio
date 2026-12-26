import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import { edge, saw } from "./ladder"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  posed,
  stride,
  wrap,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"

// James Madison Park on a windy afternoon. Every line up there is somebody else's, and
// a fast enough kite goes through one like cheese.
const { sin, cos, hypot, atan2, max, min, abs, floor, ceil, PI } = Math
// The sky is a window: across, and up. Two hundred meters of line at the far end.
const HOME = [66, -738] as const,
  WIDE = 1.15,
  LOW = 0.1,
  TOP = 1.05
const kite = (a: number, b: number): Bit[] => [
  ...[-2, -1, 0, 1, 2].flatMap((i): Bit[] => {
    const h = 2.6 - abs(i) * 1.05
    return h > 0.2
      ? [[i * 0.62, -h * 0.55, 0, 0.62, h, 0.12, i % 2 ? b : a, 0.6]]
      : []
  }),
  [0, -1.6, -0.08, 0.12, 3.2, 0.1, 0x3a2a40],
]
type Kite = {
  u: number
  v: number
  // Which way it's flying, 0 straight up, and how fast.
  a: number
  s: number
  x: number
  out: number
  prop: ReturnType<ReturnType<typeof bag>["make"]>
  body: ReturnType<ReturnType<typeof bag>["figure"]>
  ink: number
  want: number
  t: number
  tail: [number, number, number][]
}
export function dueling(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(60),
    bits = kit.keep(dust(e, 700, 600)),
    p = posed(0.78),
    [X, Z] = w.spot ?? HOME,
    base = e.foot(X, Z),
    inks = [0x4a90e2, 0x7ce0a0, 0xffd04a, 0xb48af0, 0xff8a3a, 0x2aa198],
    fresh = (i: number, mine = false): Kite => ({
      u: mine ? 0 : any(-0.9, 0.9),
      v: mine ? 0.4 : any(0.5, 0.95),
      a: 0,
      s: 0.3,
      x: mine ? X : X + (i % 2 ? 1 : -1) * (4 + i * 3.1),
      out: 0,
      prop: kit.make(
        kite(mine ? 0xc5203a : inks[i % 6], mine ? 0xfff6ec : 0x2a2050),
      ),
      body: kit.figure(mine ? w.body : person(outfit(i * 71 + 9))),
      ink: mine ? 0xffffff : inks[i % 6],
      want: 0,
      t: any(0, 3),
      tail: [],
    }),
    me = fresh(0, true),
    foes: Kite[] = [],
    // Where on that window a kite hangs in the world.
    hang = (
      q: { u: number; v: number },
      far = 62,
    ): [number, number, number] => [
      X + sin(q.u) * cos(q.v) * far,
      base + 3 + sin(q.v) * far,
      Z - cos(q.u) * cos(q.v) * far,
    ]
  let left = 120,
    score = 0,
    over = 0,
    cuts = 0,
    lives = 3,
    streak = 0,
    gust = 0,
    next = 0,
    born = 0,
    pop = 0
  e.fell((x, _y, z) => hypot(x - X, z - Z) < 80 && z < Z + 14)
  w.shout("Wind’s up")
  const fly = (q: Kite, turn: number, pull: number, dt: number) => {
    q.a = wrap(q.a + turn * 3.3 * dt)
    // Fastest low and in the middle of the wind. Hardly moves at the edges.
    const power =
      clamp(
        1.2 - (abs(q.u) / WIDE) ** 2 * 0.75 - clamp((q.v - 0.5) / 0.7) * 0.4,
      ) *
      (1 + gust * 0.25)
    q.s = ease(q.s, (0.34 + pull * 0.42) * power, 2.6, dt)
    q.u += sin(q.a) * q.s * dt
    q.v += cos(q.a) * q.s * dt - (q.s < 0.12 ? dt * 0.1 : 0)
    if (abs(q.u) > WIDE) {
      q.u = clamp(q.u, -WIDE, WIDE)
      q.a = wrap(-q.a)
    }
    if (q.v > TOP) {
      // Straight overhead there's nowhere left to go, so it hangs there.
      q.v = TOP
    }
  }
  return {
    frame(dt, time) {
      if (!over) left -= dt
      gust = ease(
        gust,
        max(0, sin(time * 0.37) + sin(time * 0.91)) * 0.7,
        1,
        dt,
      )
      next -= dt
      if (foes.length < 3 + floor(edge(2.4)) && next <= 0 && !over) {
        foes.push(fresh(++born))
        next = 2.6
      }
      pop = max(0, pop - dt)
      // ------------------------------------------------------------- flying
      if (me.out <= 0) fly(me, over ? 0 : k.x, over ? 0 : k.main ? 1 : 0.25, dt)
      if (me.v < LOW && me.out <= 0 && !over) {
        me.out = 1.8
        lives--
        streak = 0
        saw(false, 2)
        w.sound("crash")
        w.shout("In the lake", true)
      }
      let to: Kite | null = null,
        near = 9
      for (let i = foes.length - 1; i >= 0; i--) {
        const q = foes[i]
        if (q.out > 0) {
          q.out += dt
          q.v -= dt * 0.12
          q.u += dt * 0.16
          if (q.out > 3) {
            q.prop.drop()
            q.body.show(false)
            foes.splice(i, 1)
          }
          continue
        }
        // They wander, and the good ones come looking.
        q.t -= dt
        if (q.t < 0) {
          q.t = any(0.5, 1.4)
          const hunt = Math.random() < 0.2 + edge(0.55)
          q.want = hunt ? atan2(me.u - q.u, me.v - 0.22 - q.v) : any(-PI, PI)
          if (q.v < 0.36) q.want = any(-0.6, 0.6)
          if (q.v > 0.92) q.want = PI + any(-0.7, 0.7)
          if (abs(q.u) > 0.9) q.want = q.u > 0 ? any(-2, -1) : any(1, 2)
        }
        fly(q, clamp(wrap(q.want - q.a) * 2, -1, 1), 0.2 + edge(0.5), dt)
        q.v = max(q.v, LOW + 0.06)
        // A line runs from a kite down to whoever has the other end of it.
        const cross = (a: Kite, b: Kite) => {
          const t = clamp(1 - a.v / b.v),
            u = b.u * (1 - t)
          return (
            a.v < b.v - 0.05 && abs(a.u - u) < 0.035 + a.s * 0.02 && a.v > 0.12
          )
        }
        if (over || me.out > 0) continue
        if (cross(me, q) && me.s > 0.46) {
          q.out = 0.01
          cuts++
          streak++
          const got = 60 + min(60, (streak - 1) * 10) + floor(me.s * 50)
          score += got
          saw(true, 2)
          pop = 0.4
          w.sound("whiz")
          w.sound("coin")
          w.shout(`Cut +${got}`)
          cheer(bits, ...hang(me), 16)
        } else if (
          cross(q, me) &&
          q.s > 0.34 &&
          Math.random() < dt * (1 + edge(2.6))
        ) {
          me.out = 2
          lives--
          streak = 0
          saw(false, 3)
          w.sound("whiz")
          w.shout("They got your line", true)
        }
        const d = hypot(q.u - me.u, q.v - me.v)
        if (d < near) {
          near = d
          to = q
        }
      }
      if (me.out > 0) {
        me.out -= dt
        me.v -= dt * 0.2
        me.u += dt * 0.1
        if (me.out <= 0 && lives > 0)
          Object.assign(me, { u: 0, v: 0.42, a: 0, s: 0.3, out: 0, tail: [] })
      }
      if (!over && (left <= 0 || lives <= 0)) {
        over = 0.01
        w.sound("bells")
        w.done({
          score,
          text:
            cuts > 11
              ? "There’s nothing left up there but clouds, and they’re leaving."
              : cuts > 4
                ? "A good afternoon. Several children are very upset."
                : "It’s mostly about being outside, really.",
          rows: [
            ["Lines cut", String(cuts)],
            ["Kites lost", String(3 - max(0, lives))],
            ["Time", `${floor(120 - max(0, left))}s`],
          ],
        })
      }
      // ------------------------------------------------------------- drawing
      const all = [me, ...foes]
      for (const q of all) {
        const [x, y, z] = hang(q)
        q.prop.show(q !== me || lives > 0)
        q.prop.at(x, y, z, 0, 0, q.a * -1 + (q.out > 0 ? time * 3 : 0), 1.9)
        const foot = e.foot(q.x, Z + 2)
        stride(p, 0, 0, time)
        p.x = q.x
        p.y = p.floor = foot
        p.z = Z + (q === me ? 0 : 2.4)
        p.yaw = PI - q.u * 0.7
        p.pitch = -0.12 - q.s * 0.25
        p.swing[2] = 1.9 + q.v * 0.5 + sin(time * 7) * q.s * 0.3
        p.swing[3] = 1.7 + q.v * 0.5 - sin(time * 7) * q.s * 0.3
        q.body.pose(p)
        if (dt) {
          q.tail.unshift([x, y, z])
          if (q.tail.length > 26) q.tail.pop()
        }
      }
      bits.draw(dt, -1e9, (put) => {
        for (const q of all) {
          const [x, y, z] = hang(q),
            hx = q.x,
            hy = e.foot(q.x, Z) + 1.9,
            hz = Z + (q === me ? 0 : 2.4)
          if (q.out <= 0)
            for (let i = 1; i < 46; i++) {
              const t = i / 46,
                sag = sin(t * PI) * (1.4 - q.s * 2)
              put(
                hx + (x - hx) * t,
                hy + (y - hy) * t - max(0, sag),
                hz + (z - hz) * t,
                0.07 + t * 0.1,
                q.ink,
                0.8,
              )
            }
          q.tail.forEach(
            ([a, b, c], i) =>
              i > 2 &&
              i % 2 &&
              put(
                a,
                b - i * 0.03,
                c,
                0.46 - i * 0.013,
                i % 4 === 1 ? q.ink : 0xfff6ec,
                0.8,
              ),
          )
        }
        if (to) {
          const [x, y, z] = hang(to)
          for (let i = 0; i < 12; i++)
            put(
              x + sin(i * 0.524 + time) * 3.2,
              y + cos(i * 0.524 + time) * 3.2,
              z,
              0.3,
              0xffd04a,
              1,
            )
          // Where to go through it.
          const [a, b, c] = hang({ u: to.u * 0.82, v: to.v * 0.82 })
          put(a, b, c, 0.8 + sin(time * 9) * 0.2, 0xff5a4a, 1)
        }
      })
      const [x, y] = hang(me)
      aim(
        f,
        X + (x - X) * 0.12,
        base + 5,
        Z + 11,
        X + (x - X) * 0.45,
        base + 3 + (y - base) * 0.62,
        Z - 40,
        dt ? 1 - Math.exp(-dt * 4) : 1,
      )
      f.fov = 62 + pop * 6
      // For the bot: the kite is where it stands, and up is ahead.
      probe.me = { x: me.u * 100, z: me.v * 100 } as typeof probe.me
      probe.to = to ? { x: to.u * 82, z: to.v * 82 } : { x: 0, z: 60 }
      probe.yaw = me.a
      probe.n = me.v
      f.big = String(score)
      f.small = over
        ? ""
        : `${"♥".repeat(max(0, lives))} ${ceil(max(0, left))}s${gust > 0.6 ? ", gusty" : ""}`
      f.main = over || me.out > 0 ? "" : "Pull"
      return f
    },
    drop() {
      e.fell()
      kit.drop()
    },
  }
}
