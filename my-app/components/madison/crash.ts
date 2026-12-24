import type { Bit, Engine, Figure, Prop } from "./engine"
import { K } from "./life"
import { bicycle } from "./finds"
import { bodyOf, fan, person, stance } from "./figures"
import { solid } from "./solid"
import type { Ground } from "./walk"
import type { Box } from "./wheels"

// Bumping into people, and what happens to them: they step aside if you stroll,
// go over if you don't, lie there a moment, get up, and have a word with you.
// Nobody is ever hurt. Also the loose things on the sidewalk worth kicking.
const { sin, cos, hypot, abs, min, max, PI, floor, atan2, random } = Math
type Fallen = {
  i: number
  crowd: number
  body: Figure
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
  // Which way over they went: 1 on their face, -1 on their back.
  way: number
  tip: number
  roll: number
  t: number
  down: boolean
  cross: boolean
  wheels: Prop | null
}
export type Mover = Box & {
  y: number
  vx: number
  vz: number
  // On foot, or in something.
  foot: boolean
  // In people. A person is 1.
  mass: number
}
export type Crash = {
  // How many people went over, and what they had to say about it.
  over: number
  said: string
  // Whoever was only walked into, or nobody.
  bumped: number
  // How much of its speed the mover keeps.
  keep: number
}
const words = [
    "Hey! Walk much?",
    "I had a hot chocolate a second ago.",
    "My backpack broke my fall. Thanks, backpack.",
    "That’s going in the group chat.",
    "I’m fine. My dignity isn’t.",
    "Watch it, I have a final in ten minutes!",
    "Ope! Just gonna sneak right past ya next time.",
    "Was that… on purpose?",
    "Ten out of ten hit. Zero out of ten manners.",
    "You play for the Badgers or something?",
  ],
  soft = [
    "Ope, sorry!",
    "Excuse me!",
    "Just gonna squeeze by ya.",
    "Oh! You go ahead.",
  ]
export const cone: Bit[] = [
    [0, 0, 0, 0.8, 0.08, 0.8, 0x2a2440],
    [0, 0.08, 0, 0.5, 0.3, 0.5, 0xff7a2c, 0.35],
    [0, 0.38, 0, 0.38, 0.2, 0.38, 0xfff6ec, 0.4],
    [0, 0.58, 0, 0.26, 0.26, 0.26, 0xff7a2c, 0.35],
    [0, 0.84, 0, 0.14, 0.14, 0.14, 0xff7a2c, 0.35],
  ],
  bin: Bit[] = [
    [0, 0, 0, 0.8, 1.15, 0.8, 0x2f6a4c],
    [0, 0.2, 0, 0.86, 0.1, 0.86, 0x1f4a38],
    [0, 0.9, 0, 0.86, 0.1, 0.86, 0x1f4a38],
    [0, 1.15, 0, 0.9, 0.16, 0.9, 0x24332f],
    [0, 1.31, 0, 0.5, 0.1, 0.5, 0x24332f],
    [0, 0.5, 0.41, 0.36, 0.3, 0.03, 0xfff6ec],
  ],
  news: Bit[] = [
    [0, 0.35, 0, 0.72, 0.95, 0.6, 0xc5203a, 0.1],
    [0, 0.75, 0.31, 0.54, 0.42, 0.04, 0xd8e6f4, 0.2],
    [0, 1.3, 0, 0.76, 0.12, 0.64, 0x8c1526],
    [-0.26, 0, 0, 0.12, 0.35, 0.4, 0x2a2440],
    [0.26, 0, 0, 0.12, 0.35, 0.4, 0x2a2440],
    [0, 0.5, 0.31, 0.5, 0.14, 0.04, 0xffd04a, 0.3],
  ],
  crate: Bit[] = [
    [0, 0, 0, 0.9, 0.6, 0.7, 0xa9714e],
    [0, 0.1, 0, 0.94, 0.08, 0.74, 0x7a4a34],
    [0, 0.42, 0, 0.94, 0.08, 0.74, 0x7a4a34],
    [-0.2, 0.6, 0.1, 0.3, 0.24, 0.3, 0xd84a3a],
    [0.18, 0.6, -0.1, 0.3, 0.24, 0.3, 0xe8a03c],
    [0.1, 0.6, 0.2, 0.26, 0.2, 0.26, 0x6ab04c],
  ]
const kinds: [readonly Bit[], number, number][] = [
  // What it is, its size, and how easily it flies.
  [cone, 0.4, 1.5],
  [bin, 0.45, 0.7],
  [news, 0.4, 0.6],
  [cone, 0.4, 1.5],
  [crate, 0.45, 0.9],
]
type Loose = {
  id: number
  kind: number
  prop: Prop
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
  tip: number
  roll: number
  va: number
  vr: number
  // Hasn't been touched yet.
  still: boolean
}
const noise = (n: number) => {
  const v = sin(n * 78.233 + 4.1) * 43758.5453
  return v - floor(v)
}
const MOST = 12
export function crashes(engine: Engine, ground: Ground) {
  const { folk } = engine
  let fallen: Fallen[] = [],
    near: number[] = [],
    quiet = 0,
    looked = 0
  const loose = new Map<number, Loose>(),
    // Kicked and then left behind: it stays gone until the page is reloaded.
    spots = engine.curbs()
  const floorAt = (x: number, z: number, y: number) =>
    ground.floor(x, z, y + 0.6) ?? ground.low(x, z)
  const hard = (x: number, z: number, y: number) =>
    solid.at(x, z) || ground.floor(x, z, y + 0.7) === null
  function topple(i: number, vx: number, vz: number, up: number) {
    if (fallen.length >= MOST) {
      const old = fallen.shift()!
      stand(old)
    }
    const a = folk.at(i),
      v = hypot(vx, vz) || 1,
      cyclist = a.kind >= K.bike && a.kind < K.bike + 2
    folk.take(i)
    const yaw = atan2(vx, vz) + (random() - 0.5) * 0.7,
      back = random() < 0.6
    fallen.push({
      i,
      crowd: folk.crowd(),
      body: engine.figure(
        a.kind >= K.fan && a.kind < K.fan + 4 && a.seed % 3
          ? person(fan)
          : bodyOf(0, 2 + a.seed),
      ),
      x: a.x,
      y: a.y,
      z: a.z,
      vx: vx * (0.9 + random() * 0.2),
      vy: min(7, up + v * 0.16),
      vz: vz * (0.9 + random() * 0.2),
      // On their back they face whoever did it.
      yaw: back ? yaw + PI : yaw,
      way: back ? -1 : 1,
      tip: 0,
      roll: 0,
      t: 0,
      down: false,
      cross: random() < 0.75,
      wheels: cyclist ? engine.make(bicycle) : null,
    })
  }
  function stand(f: Fallen) {
    if (f.crowd === folk.crowd()) folk.give(f.i, f.x, f.z)
    f.body.drop()
    f.wheels?.drop()
  }
  function step(dt: number, time: number, me: Mover | null): Crash {
    const out: Crash = { over: 0, said: "", keep: 1, bumped: -1 }
    quiet = max(0, quiet - dt)
    if (me) {
      const reach = hypot(me.long, me.wide) + 1.2,
        s = sin(me.yaw),
        c = cos(me.yaw),
        speed = hypot(me.vx, me.vz)
      near = folk.near(me.x, me.z, reach, near)
      for (const i of near) {
        const a = folk.at(i)
        if (abs(a.y - me.y) > 2.2) continue
        const u = a.x - me.x,
          w = a.z - me.z,
          ahead = u * s + w * c,
          side = u * c - w * s,
          room = me.foot ? 0.34 : 0.4
        if (abs(ahead) > me.long + room || abs(side) > me.wide + room) continue
        // How fast the two are closing.
        const l = hypot(u, w) || 1,
          closing = me.foot ? (me.vx * u + me.vz * w) / l : speed
        if (closing > (me.foot ? 8.5 : 4)) {
          const k = me.foot ? 0.62 : min(1.05, 0.75 + me.mass * 0.04),
            // Off to whichever side of the hood they were on.
            off = side * (me.foot ? 1.6 : 1.9)
          topple(
            i,
            me.vx * k + c * off,
            me.vz * k - s * off,
            me.foot ? 1.6 : 2.4,
          )
          out.over++
          out.keep *= max(0.35, 1 - 0.42 / me.mass)
          if (quiet <= 0 && random() < 0.8) {
            quiet = 5
            out.said = words[floor(random() * words.length)]
          }
        } else {
          // Room made, politely.
          const push = me.foot ? 2.6 : 4,
            q = side >= 0 ? 1 : -1
          folk.shove(
            i,
            (c * q + (u / l) * 0.6) * push * dt * 2.2,
            (-s * q + (w / l) * 0.6) * push * dt * 2.2,
          )
          if (me.foot) out.keep = min(out.keep, 1 - dt * 1.6)
          if (speed > 2 && quiet <= 0 && random() < (me.foot ? 0.5 : 0.25)) {
            quiet = 2.5
            if (me.foot) out.bumped = i
            else {
              quiet = 9
              out.said = soft[floor(random() * soft.length)]
            }
          }
        }
      }
    }
    fallen = fallen.filter((f) => {
      f.t += dt
      // The scene changed under them.
      if (f.crowd !== folk.crowd()) {
        f.body.drop()
        f.wheels?.drop()
        return false
      }
      const v = hypot(f.vx, f.vz)
      if (!f.down || v > 0.15) {
        const x = f.x + f.vx * dt,
          z = f.z + f.vz * dt
        if (hard(x, z, f.y)) {
          f.vx *= -0.3
          f.vz *= -0.3
        } else {
          f.x = x
          f.z = z
        }
        f.vy -= 19 * dt
        f.y += f.vy * dt
        const g = floorAt(f.x, f.z, f.y) ?? f.y
        if (f.y <= g) {
          f.y = g
          // One small bounce, then a slide.
          f.vy = f.vy < -4 ? -f.vy * 0.24 : 0
          f.down = true
          const slow = max(0, 1 - (dt * 9) / max(0.05, v))
          f.vx *= slow
          f.vz *= slow
        }
      }
      if (me) {
        // Rolled along by whatever is still coming.
        const u = f.x - me.x,
          w = f.z - me.z,
          s = sin(me.yaw),
          c = cos(me.yaw)
        if (
          !me.foot &&
          abs(u * s + w * c) < me.long + 0.5 &&
          abs(u * c - w * s) < me.wide + 0.6 &&
          abs(f.y - me.y) < 2
        ) {
          const q = u * c - w * s >= 0 ? 1 : -1
          f.vx = me.vx * 0.7 + c * q * 4
          f.vz = me.vz * 0.7 - s * q * 4
          f.t = min(f.t, 0.6)
        }
      }
      const RISE = 2.1,
        ON = 3,
        END = f.cross ? 4.8 : 3.3,
        up = max(0, min(1, (f.t - RISE) / (ON - RISE))),
        flat = f.t < RISE ? 1 : 1 - up * up * (3 - 2 * up),
        aim = f.way * (PI / 2) * flat
      f.tip += (aim - f.tip) * min(1, dt * (f.t < RISE ? 9 : 14))
      f.roll *= max(0, 1 - dt * 3)
      // Up again, and facing whoever it was.
      const angry = f.cross && f.t > ON && !!me
      if (angry) {
        const want = atan2(me!.x - f.x, me!.z - f.z)
        let d = (want - f.yaw) % (PI * 2)
        if (d > PI) d -= PI * 2
        if (d < -PI) d += PI * 2
        f.yaw += d * min(1, dt * 7)
      }
      const flail = f.t < 1 ? 1 - f.t : 0,
        pose = stance(
          {
            beat: time * 9,
            pace: 0,
            air: flail,
            duck: up > 0 && up < 1 ? sin(up * PI) : 0,
            wave: angry ? 1 : 0,
          },
          time * 1.4,
        )
      if (flail) {
        // Arms everywhere.
        pose.swing![2] += sin(f.t * 26) * 1.4 * flail
        pose.swing![3] -= sin(f.t * 23) * 1.4 * flail
        pose.swing![4] += sin(f.t * 19) * 0.7 * flail
        pose.swing![5] -= sin(f.t * 21) * 0.7 * flail
      }
      f.body.pose({
        x: f.x,
        y: f.y + abs(sin(f.tip)) * 0.34,
        z: f.z,
        yaw: f.yaw,
        pitch: f.tip,
        roll: f.roll,
        floor: floorAt(f.x, f.z, f.y) ?? f.y,
        ...pose,
      })
      f.wheels?.at(
        f.x + cos(f.yaw) * 1.2,
        f.y + 0.1,
        f.z - sin(f.yaw) * 1.2,
        f.yaw,
        0,
        min(1, f.t * 3) * (PI / 2) * (f.t < RISE ? 1 : flat),
      )
      if (f.t < END) return true
      stand(f)
      return false
    })
    // Cones, bins and paper boxes, near enough to kick.
    if (me && (looked -= dt) <= 0) {
      looked = 0.4
      for (let k = 0; k < spots.length; k += 2) {
        const id = k / 2,
          x = spots[k],
          z = spots[k + 1],
          far = hypot(x - me.x, z - me.z)
        if (far > 62 || loose.has(id)) continue
        const y = ground.low(x, z)
        if (y === null || solid.at(x, z)) continue
        const kind = floor(noise(id) * kinds.length)
        loose.set(id, {
          id,
          kind,
          prop: engine.make(kinds[kind][0].slice()),
          x,
          y,
          z,
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: noise(id + 9) * 6,
          tip: 0,
          roll: 0,
          va: 0,
          vr: 0,
          still: true,
        })
      }
    }
    loose.forEach((o) => {
      if (!me || hypot(o.x - me.x, o.z - me.z) > 85) {
        o.prop.drop()
        loose.delete(o.id)
        return
      }
      const [, size, light] = kinds[o.kind],
        u = o.x - me.x,
        w = o.z - me.z,
        s = sin(me.yaw),
        c = cos(me.yaw),
        ahead = u * s + w * c,
        side = u * c - w * s
      if (
        abs(ahead) < me.long + size &&
        abs(side) < me.wide + size &&
        abs(o.y - me.y) < 1.6
      ) {
        const v = hypot(me.vx, me.vz),
          kick =
            min(20, v * (me.foot ? 0.75 : 1.05) * (0.7 + light * 0.3)) + 0.6
        // Pushed out of the way, and sent off if there is any speed behind it.
        const q = side >= 0 ? 1 : -1
        if (v > 0.6) {
          o.vx = (me.vx / v) * kick + c * q * kick * 0.3
          o.vz = (me.vz / v) * kick - s * q * kick * 0.3
          if (v > 5) o.vy = min(6, v * 0.24 * light)
          o.va = (random() - 0.5) * kick
          o.vr = (random() < 0.5 ? -1 : 1) * min(12, kick * light)
          if (o.still || v > 6) flight_(v)
          o.still = false
          if (me.foot) out.keep = min(out.keep, 0.96)
        } else {
          o.x += c * q * dt * 2
          o.z -= s * q * dt * 2
        }
      }
      const v = hypot(o.vx, o.vz)
      if (v > 0.05 || o.vy) {
        const x = o.x + o.vx * dt,
          z = o.z + o.vz * dt
        if (hard(x, z, o.y)) {
          o.vx *= -0.45
          o.vz *= -0.45
          o.vr *= -0.6
        } else {
          o.x = x
          o.z = z
        }
        o.vy -= 19 * dt
        o.y += o.vy * dt
        const g = floorAt(o.x, o.z, o.y) ?? o.y
        if (o.y <= g) {
          o.y = g
          o.vy = o.vy < -3 ? -o.vy * 0.35 : 0
          const slow = max(0, 1 - (dt * 6) / max(0.05, v))
          o.vx *= slow
          o.vz *= slow
          o.va *= max(0, 1 - dt * 3)
          o.vr *= max(0, 1 - dt * 4)
          // Ends up on its side or on its feet, never on a corner.
          if (v < 3) {
            const rest = Math.round(o.roll / (PI / 2)) * (PI / 2)
            o.roll += (rest - o.roll) * min(1, dt * 9)
          }
        }
        o.yaw += o.va * dt
        o.roll += o.vr * dt
      }
      // Turned about its middle rather than its feet.
      const h = size * 1.1,
        r = o.roll
      o.prop.at(
        o.x + cos(o.yaw) * sin(r) * h,
        o.y + h - cos(r) * h + abs(sin(r)) * size * 0.1,
        o.z - sin(o.yaw) * sin(r) * h,
        o.yaw,
        0,
        r,
      )
    })
    return out
  }
  let rattle: (v: number) => void = () => {}
  const flight_ = (v: number) => rattle(v)
  return {
    step,
    // Told when something gets kicked.
    onKick(f: (v: number) => void) {
      rattle = f
    },
    // Where traffic should stop for somebody lying down.
    lying: () => fallen.map((f): [number, number] => [f.x, f.z]),
    drop() {
      fallen.forEach(stand)
      fallen = []
      loose.forEach((o) => o.prop.drop())
      loose.clear()
    },
  }
}
export type Crashes = ReturnType<typeof crashes>
