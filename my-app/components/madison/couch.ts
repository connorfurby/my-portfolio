import { fromGarage } from "./tuning"
import { couch as model } from "./autos"
import type { Bit } from "./engine"
import { edge, saw } from "./ladder"
import { stateLine } from "./mall"
import {
  any,
  bag,
  aim,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  posed,
  stride,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"
import { guard } from "./guard"
import { loadTops, type Tops } from "./tops"

// Moving day. State Street runs downhill from the Capitol, near enough, and there
// is a couch with wheels on it.
const { sin, cos, max, min, abs, PI, floor, atan2, ceil } = Math
const FROM = -236,
  TO = -1036,
  WIDE = 4.7
type Kind =
  | "box"
  | "lamp"
  | "plant"
  | "cone"
  | "bike"
  | "mover"
  | "ramp"
  | "tv"
  | "mattress"
const bitsOf: Record<Kind, Bit[]> = {
  box: [
    [0, 0, 0, 0.9, 0.7, 0.8, 0xc89a62, 0.1],
    [0, 0.7, 0, 0.92, 0.03, 0.16, 0xe8d0a0, 0.2],
  ],
  lamp: [
    [0, 0, 0, 0.5, 0.1, 0.5, 0x3a3040],
    [0, 0.1, 0, 0.08, 1.3, 0.08, 0x3a3040],
    [0, 1.3, 0, 0.6, 0.46, 0.6, 0xffdb96, 0.8],
  ],
  plant: [
    [0, 0, 0, 0.5, 0.42, 0.5, 0xb0603a],
    [0, 0.42, 0, 0.8, 0.4, 0.8, 0x4a9a58, 0.2],
    [0.1, 0.8, 0, 0.5, 0.4, 0.5, 0x6ac06a, 0.2],
  ],
  tv: [
    [0, 0.1, 0, 1.2, 0.8, 0.2, 0x1a1433],
    [0, 0.17, 0.11, 1.06, 0.64, 0.02, 0x4a7ad0, 0.8],
    [0, 0, 0, 0.6, 0.1, 0.4, 0x1a1433],
  ],
  cone: [
    [0, 0, 0, 0.7, 0.07, 0.7, 0xf07a3c],
    [0, 0.07, 0, 0.42, 0.4, 0.42, 0xf07a3c, 0.3],
    [0, 0.4, 0, 0.32, 0.2, 0.32, 0xfff6ec, 0.4],
    [0, 0.6, 0, 0.18, 0.3, 0.18, 0xf07a3c, 0.3],
  ],
  bike: [
    [0, 0.1, -0.5, 0.1, 0.7, 0.7, 0x1a1433],
    [0, 0.1, 0.5, 0.1, 0.7, 0.7, 0x1a1433],
    [0, 0.6, 0, 0.1, 0.1, 1, 0x3a8ad0, 0.2],
    [0, 0.9, 0.4, 0.6, 0.08, 0.08, 0x1a1433],
  ],
  mattress: [
    [0, 0.2, 0, 3, 1.5, 0.34, 0xe8ecf4, 0.2],
    [0, 0.9, 0, 3.02, 0.12, 0.36, 0x7ab0e0, 0.2],
    [-1, 0, 0.1, 0.24, 1.8, 0.3, 0x364274],
    [1, 0, 0.1, 0.24, 1.8, 0.3, 0x867070],
    [-1, 1.8, 0.1, 0.44, 0.44, 0.44, 0xe29e74],
    [1, 1.8, 0.1, 0.44, 0.44, 0.44, 0xa0664c],
  ],
  mover: [
    [0, 0, 0, 0.5, 0.8, 0.36, 0x364274],
    [0, 0.8, 0, 0.64, 0.74, 0.44, 0xc5203a, 0.1],
    [0, 1.54, 0, 0.5, 0.5, 0.5, 0xe29e74],
    [0, 0.9, 0.5, 0.9, 0.7, 0.6, 0xc89a62],
  ],
  ramp: [
    ...Array.from({ length: 9 }, (_, i): Bit => [
      0,
      0,
      -1.6 + i * 0.4,
      3,
      0.1 + i * 0.13,
      0.42,
      i % 2 ? 0xe8b070 : 0xd8984e,
      0.2,
    ]),
    [0, 1.16, 1.62, 3, 0.05, 0.12, 0xffd04a, 0.8],
  ],
}
type It = {
  k: Kind
  s: number
  u: number
  gone: number
  prop: ReturnType<ReturnType<typeof bag>["make"]> | null
}
const loot: Kind[] = ["box", "box", "lamp", "plant", "tv"]
export function surfing(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(62),
    bits = kit.keep(dust(e, 200, 260)),
    ride = kit.make(fromGarage("couch", model)),
    rider = kit.figure(w.body),
    p = posed(0.78),
    safe = guard(e),
    yAt = (x: number, z: number) => w.ground.low(x, z) ?? e.foot(x, z),
    lineAt = (s: number) => {
      const x = FROM - s
      return [x, stateLine(x)] as const
    },
    LONG = FROM - TO,
    items: It[] = []
  let tops: Tops | null = null
  loadTops()
    .then((t) => (tops = t))
    .catch(() => {})
  // Laid out before it starts: something to grab or to miss every few yards.
  const gap = 15 - edge(5)
  for (let s = 44, n = 0; s < LONG - 24; s += any(0.7, 1.25) * gap, n++) {
    const roll = Math.random(),
      u = any(-WIDE + 1, WIDE - 1),
      bad: Kind =
        roll < 0.4
          ? "cone"
          : roll < 0.62
            ? "bike"
            : roll < 0.84
              ? "mover"
              : "mattress"
    if (n % 7 === 4) {
      items.push({ k: "ramp", s, u: u * 0.6, gone: 0, prop: null })
      // Something worth jumping for.
      items.push({ k: loot[n % 5], s: s + 13, u: u * 0.6, gone: 0, prop: null })
      s += 9
    } else if (n % 2)
      items.push({
        k: bad,
        s,
        u: bad === "mattress" ? (u > 0 ? 2.6 : -2.6) : u,
        gone: 0,
        prop: null,
      })
    else {
      const c = loot[floor(any(0, loot.length))]
      items.push({ k: c, s, u, gone: 0, prop: null })
      if (Math.random() < 0.4)
        items.push({
          k: "box",
          s: s + 3.4,
          u: clamp(u + any(-1, 1), -WIDE + 1, WIDE - 1),
          gone: 0,
          prop: null,
        })
    }
  }
  const stack: { k: Kind; t: number }[] = []
  let s = 0,
    u = 0,
    v = 4,
    side = 0,
    y = 0,
    vy = 0,
    air = false,
    spin = 0,
    turning = 0,
    score = 0,
    over = 0,
    t = 0,
    hits = 0,
    top = 0,
    flips = 0,
    hurt = 0,
    kickAt = 0,
    heading = 0
  const piled: Record<string, ReturnType<typeof kit.make>[]> = {}
  w.engine.empty([TO - 20, FROM + 30, -40, 40])
  const lose = (n: number) => {
    for (let i = 0; i < n && stack.length; i++) {
      stack.pop()
      const [x, z0] = lineAt(s)
      for (let j = 0; j < 9; j++)
        bits.add(
          x,
          y + 1.4,
          z0 + u,
          any(-4, 4),
          any(2, 6),
          any(-4, 4),
          [0xc89a62, 0xffdb96, 0x4a9a58][j % 3],
          0.2,
          1.2,
        )
    }
  }
  w.shout("Everything must go")
  return {
    frame(dt, time) {
      if (!over) t += dt
      const [x, zc] = lineAt(s),
        z = zc + u,
        ground = yAt(x, z),
        [x2, z2] = lineAt(s + 3),
        way = atan2(x2 - x, z2 - zc)
      if (!y) y = ground
      hurt = max(0, hurt - dt)
      // ------------------------------------------------------------- the ride
      if (!over) {
        if (!air) {
          v +=
            (1.9 +
              edge(0.8) +
              (k.y > 0.2 ? 3.4 : 0) -
              (k.y < -0.2 ? 9 : 0) -
              v * v * 0.0065) *
            dt
          if (k.y > 0.2 && time - kickAt > 0.5) {
            kickAt = time
            w.sound("step")
          }
        }
        v = clamp(v, 2.5, 21)
        side += ((k.x * (6.5 + v * 0.26) - side) *
          (1 - Math.exp(-dt * (air ? 1.6 : 7)))) as number
        // Down the street is toward -x, so their right is toward -z.
        u -= side * dt
        if (abs(u) > WIDE) {
          u = clamp(u, -WIDE, WIDE)
          side *= -0.4
          v *= 1 - dt * 1.6
          if (!air && Math.random() < 0.3)
            bits.add(
              x,
              y + 0.2,
              z,
              any(-1, 1),
              any(1, 3),
              any(-1, 1),
              0xffd04a,
              0.08,
              0.3,
            )
        }
        s += v * dt
        top = max(top, v)
        if (!air && k.hits) {
          vy = 5.6
          air = true
          w.sound("dash")
        }
        if (air) {
          vy -= 15 * dt
          y += vy * dt
          turning += k.x * 7.4 * dt
          spin = -turning
          if (y <= ground) {
            y = ground
            air = false
            const n = floor(abs(turning) / (PI * 1.75)),
              off = abs(Math.atan2(sin(turning), cos(turning)))
            if (off > 1.15) {
              hits++
              saw(false, 2)
              lose(2)
              v *= 0.5
              hurt = 0.7
              w.sound("crash")
              w.shout("Landed it sideways", true)
            } else if (n) {
              flips += n
              score += n * 150
              saw(true, 2)
              w.sound("coin")
              w.shout(`${n * 360}, on a couch +${n * 150}`)
            } else w.sound("thud")
            turning = 0
            spin = 0
          }
        } else {
          y = ease(y, ground, 16, dt)
        }
      }
      // -------------------------------------------------------------- the street
      let next = 1e9,
        dodge = 0
      for (const i of items) {
        const d = i.s - s
        if (d < -14 || d > 95) {
          i.prop?.drop()
          i.prop = null
          continue
        }
        const [ix, iz] = lineAt(i.s),
          iy = yAt(ix, iz + i.u)
        if (!i.prop && !i.gone) i.prop = kit.make(bitsOf[i.k])
        const good = loot.includes(i.k)
        if (d > 0 && d < next && !i.gone && d < 34) {
          next = d
          dodge = good || i.k === "ramp" ? i.u : i.u > 0 ? i.u - 2.7 : i.u + 2.7
        }
        if (i.gone) {
          i.gone += dt
          i.prop?.at(
            ix - i.gone * 6,
            iy + sin(min(1, i.gone) * PI) * 3,
            iz + i.u,
            i.gone * 5,
            i.gone * 4,
            0,
            1,
          )
          if (i.gone > 1) {
            i.prop?.drop()
            i.prop = null
          }
          continue
        }
        i.prop?.at(
          ix,
          iy + (good ? 0.12 + sin(time * 4 + i.s) * 0.1 : 0),
          iz + i.u,
          i.k === "ramp" ? way : i.k === "mattress" ? way : good ? time : i.s,
        )
        if (over || abs(d) > 1.3) continue
        const reach =
          i.k === "ramp" ? 1.9 : i.k === "mattress" ? 2.4 : good ? 1.4 : 1.5
        if (abs(i.u - u) > reach) continue
        const high = y - iy
        if (i.k === "ramp") {
          if (!air) {
            vy = 6.2 + v * 0.19
            air = true
            i.gone = -99
            w.sound("launcher")
            w.shout("Air")
          }
        } else if (good) {
          if (high < 3.4) {
            i.gone = 2
            i.prop?.drop()
            i.prop = null
            stack.push({ k: i.k, t: time })
            score += 60
            saw(true)
            w.sound("grab")
          }
        } else if (high < (i.k === "mattress" ? 1.7 : 1)) {
          i.gone = 0.01
          score = max(0, score - 110)
          hits++
          hurt = 0.7
          saw(false, 2)
          v *= 0.42
          lose(i.k === "cone" ? 1 : 2)
          w.sound(i.k === "mattress" ? "thump" : "crash")
          w.shout(
            i.k === "mattress"
              ? "Mattress"
              : i.k === "mover"
                ? "Sorry! Sorry"
                : i.k === "bike"
                  ? "That was a bike"
                  : "Cone",
            true,
          )
        }
      }
      probe.to = { x: 0, z: dodge }
      probe.n = u
      probe.me = null
      // ---------------------------------------------------------------- drawing
      heading = ease(heading, -side * 0.035, 9, dt)
      const yaw = way + heading + spin,
        roll =
          clamp(side * 0.022, -0.3, 0.3) + (hurt ? sin(time * 40) * 0.1 : 0),
        wob = sin(time * v * 1.4) * 0.03
      // Straightens up as the couch's own front: it faces +z.
      ride.at(x, y + 0.06 + abs(wob), z, yaw, air ? -vy * 0.03 : 0, roll)
      stride(p, 0, 0, time)
      p.x = x
      p.y = y + 0.98 + abs(wob)
      p.z = z
      p.yaw = yaw + 0.9
      p.roll = roll * 1.4
      p.pitch = 0.1
      p.side[2] = -1.2 + sin(time * 5) * 0.2 - side * 0.05
      p.side[3] = 1.2 + sin(time * 5 + 1) * 0.2 - side * 0.05
      p.swing[4] = 0.35
      p.swing[5] = -0.35
      p.floor = ground
      rider.pose(p)
      // Everything they've picked up, in a tower on the end of it.
      for (const kk of loot) {
        const n = stack.filter((q) => q.k === kk).length,
          have = (piled[kk] ??= [])
        while (have.length < min(n, 9)) have.push(kit.make(bitsOf[kk]))
        have.forEach((q, i) => i >= n && q.show(false))
      }
      const used: Record<string, number> = {}
      stack.slice(-16).forEach((q, i) => {
        const j = (used[q.k] = (used[q.k] ?? -1) + 1),
          prop = piled[q.k][j]
        if (!prop) return
        const h = 1.1 + floor(i / 2) * 0.66,
          lx = (i % 2 ? 0.62 : -0.62) + sin(time * 3 + i) * 0.02 * i,
          lz = -0.45,
          c = cos(yaw),
          d = sin(yaw)
        prop.show(true)
        prop.at(
          x + lx * c + lz * d,
          y + h,
          z - lx * d + lz * c,
          yaw + i,
          0,
          roll + sin(time * 4 + i * 0.4) * 0.03 * floor(i / 2),
          0.8,
        )
      })
      if (!air && v > 9 && dt)
        for (let i = 0; i < 2; i++)
          bits.add(
            x + any(-0.8, 0.8),
            y + 0.1,
            z + any(-0.8, 0.8),
            3 + any(0, 2),
            any(0.3, 1),
            any(-0.6, 0.6),
            0xd8c8b8,
            0.1,
            0.4,
            1,
          )
      if (!over && s >= LONG - 6) {
        over = 0.01
        const time_ = max(0, floor((78 - t) * 18))
        score += stack.length * 45 + time_
        if (stack.length > 8) cheer(bits, x, y + 2, z, 50)
        w.sound("all")
        w.done({
          score,
          text:
            stack.length > 14
              ? "The whole apartment, in one trip. They said it couldn’t be done. The landlord said it shouldn’t be."
              : stack.length > 6
                ? "Most of a living room. The lamp made it, and that’s what matters."
                : "You arrived with a couch. Technically, you had that when you left.",
          rows: [
            ["Furniture", `${stack.length} pieces`],
            ["Bumps", String(hits)],
            ["Top speed", `${Math.round(top * 2.237)} mph`],
            ["Spins", String(flips)],
            ["Time", `${floor(t)}s`],
          ],
        })
      }
      if (over) {
        over += dt
        v = max(0, v - dt * 12)
        s += v * dt
      }
      bits.draw(dt, -1e9, (put) => {
        const [gx, gz] = lineAt(LONG - 6)
        if (s > LONG - 130)
          for (let i = -8; i <= 8; i++)
            put(
              gx,
              yAt(gx, gz + i * 0.7) + 4 + (i % 2) * 0.3,
              gz + i * 0.7,
              0.4,
              i % 2 ? 0xffffff : 0xc5203a,
              0.8,
            )
      })
      const back = 7.4 + v * 0.13,
        fx = sin(way),
        fz = cos(way),
        eye = dt
          ? safe(
              dt,
              tops,
              [
                x - fx * back,
                y + 3.7 + (air ? 0.8 : 0),
                zc + u * 0.6 - fz * back,
              ],
              [x, y + 1.4, z],
            )
          : [x - fx * back, y + 3.7, zc + u * 0.6 - fz * back]
      aim(
        f,
        eye[0],
        eye[1],
        eye[2],
        x + fx * 6,
        y + 1.1,
        zc + u * 0.75 + fz * 6,
        dt ? 1 - Math.exp(-dt * 9) : 1,
      )
      f.roll = ease(f.roll, -side * 0.006, 6, dt)
      f.big = String(score)
      f.small = over ? "" : `${stack.length} aboard, ${ceil(LONG - s)} m to go`
      f.main = over ? "" : "Hop"
      f.bar = -1
      return f
    },
    drop() {
      w.engine.empty(null)
      kit.drop()
    },
  }
}
