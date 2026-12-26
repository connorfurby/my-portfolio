import { fromGarage } from "./tuning"
import type { Bit } from "./engine"
import { edge, saw } from "./ladder"
import { pickup } from "./models"
import { any, clamp, ease, wrap, type Field, type P2, type Sport } from "./play"
import { drive, paint, probe, rig, romp } from "./romp"

// Out past the marsh, with a truck full of instruments and a sky the color of a bruise.
// The closer the probe, the better the science. The closer the truck, the worse the truck.
const { sin, cos, hypot, atan2, max, min, abs, floor, ceil, PI, random } = Math
const MID: P2 = [-2690, -238],
  BOX = [-2785, -2590, -296, -182]
const truck = () =>
    fromGarage("pickup", pickup, undefined, paint(pickup, 0x4a90e2, 0xe8e4f0)),
  dish: Bit[] = [
    [0, 0, 0, 0.2, 1.1, 0.2, 0x8a8098],
    [0, 1, 0.1, 1.3, 1, 0.2, 0xfff6ec, 0.3],
    [0, 1.3, 0.4, 0.2, 0.3, 0.5, 0xc5203a, 0.6],
  ],
  can: Bit[] = [
    [0, 0, 0, 0.9, 0.9, 0.9, 0xff8a3a, 0.4],
    [0, 0.9, 0, 0.6, 0.3, 0.6, 0x3a3450],
    [0, 1.2, 0, 0.1, 0.9, 0.1, 0xb0a8c0],
    [0, 2.1, 0, 0.26, 0.26, 0.26, 0x7addd6, 1],
  ],
  // Things that have no business being up there.
  junk: Bit[][] = [
    [
      [0, 0, 0, 1.6, 1, 0.8, 0xf4f0e8, 0.2],
      [0, 0.2, 0.9, 0.7, 0.7, 0.6, 0x2a2030],
      [0.4, -0.6, 0.3, 0.2, 0.6, 0.2, 0xf4f0e8],
      [-0.4, -0.6, -0.3, 0.2, 0.6, 0.2, 0xf4f0e8],
    ],
    [
      [0, 0, 0, 0.9, 0.08, 0.9, 0x2f9a5a, 0.3],
      [0, 0, -0.42, 0.9, 1, 0.08, 0x2f9a5a, 0.3],
      [0, -0.6, 0, 0.8, 0.6, 0.1, 0x2f9a5a],
    ],
    [
      [0, 0, 0, 1.4, 0.12, 0.7, 0xd84a4a, 0.3],
      [0, 0.1, 0, 0.2, 0.9, 0.2, 0xfff6ec],
    ],
    [
      [0, 0, 0, 0.8, 1, 0.8, 0x2f7a4a, 0.2],
      [0, 1, 0, 0.9, 0.12, 0.9, 0x1f5a36],
    ],
  ]
export function chasing(w: Field): Sport {
  const { hands: k, engine: e } = w,
    r = romp(w, {
      at: [-2574, -226],
      yaw: -PI / 2,
      body: null,
      jump: 0,
      far: 10.5,
      up: 4.6,
      fov: 64,
    }),
    { f, bits, kit } = r,
    body = kit.make([
      ...truck(),
      ...dish.map((b): Bit => [
        b[0],
        b[1] + 1.3,
        b[2] - 1.5,
        b[3],
        b[4],
        b[5],
        b[6],
        b[7],
      ]),
    ]),
    c = rig(r, -PI / 2),
    air = kit.swarm(620),
    fly = Array.from({ length: 9 }, (_, i) => ({
      prop: kit.make(junk[i % 4]),
      a: any(0, 6),
      h: any(2, 20),
      s: any(1.4, 2.6),
    })),
    drops: {
      x: number
      y: number
      z: number
      prop: ReturnType<typeof kit.make>
      got: number
      t: number
    }[] = [],
    long = 120,
    T = { x: MID[0], z: MID[1], a: any(0, 6), v: 6, big: 1 }
  e.empty([BOX[0] - 30, BOX[1] + 60, BOX[2] - 30, BOX[3] + 40])
  let t = 0,
    score = 0,
    cans = 6,
    health = 100,
    over = 0,
    close = 1e9,
    load = 0,
    spin = 0,
    bump = 0
  w.shout("There it is")
  return {
    frame(dt, time) {
      if (!over) t += dt
      // ---------------------------------------------------------- the tornado
      T.a += (any(-2.4, 2.4) + (random() < dt * 0.3 ? any(-3, 3) : 0)) * dt
      T.v = ease(T.v, 5 + sin(time * 0.3) * 2.6 + edge(5), 0.8, dt)
      const out = T.x < BOX[0] || T.x > BOX[1] || T.z < BOX[2] || T.z > BOX[3]
      if (out) T.a += wrap(atan2(MID[0] - T.x, MID[1] - T.z) - T.a) * dt * 2
      T.x += sin(T.a) * T.v * dt
      T.z += cos(T.a) * T.v * dt
      T.big = 1 + sin(time * 0.21) * 0.25
      const ty = e.height(T.x, T.z),
        d = hypot(T.x - c.x, T.z - c.z),
        pull = clamp(1 - (d - 9) / 34)
      close = min(close, d)
      const hit = drive(
        r,
        c,
        dt,
        {
          top: 23,
          gas: 9,
          turn: 1.6,
          grip: 4 - pull * 2.4,
          drag: 0.4,
          long: 2.4,
          wide: 0.95,
          hold: !!over || spin > 0,
        },
        k,
      )
      // It pulls sideways, round and in.
      if (pull > 0 && d > 1) {
        const a = atan2(T.x - c.x, T.z - c.z),
          s = pull * pull * (7 + edge(5)) * dt,
          nx = c.x + sin(a - 0.9) * s,
          nz = c.z + cos(a - 0.9) * s
        if (r.ground.low(nx, nz) !== null) {
          c.x = nx
          c.z = nz
        }
        r.jolt(pull * 0.4)
      }
      bump = max(0, bump - dt)
      if (hit > 6 && !bump && !over) {
        bump = 0.9
        health -= min(7, hit * 0.35)
        w.sound("crash")
      }
      if (d < 8.5 * T.big && spin <= 0 && !over) {
        spin = 1.7
        health -= 34
        saw(false, 3)
        w.sound("gasp")
        w.shout("Too close", true)
      }
      if (spin > 0) {
        spin -= dt
        c.yaw += dt * 9
        if (spin <= 0) {
          const s = r.open(
            c.x + (c.x - T.x) * 3 + any(-10, 10),
            c.z + (c.z - T.z) * 2 + any(-10, 10),
            30,
          )
          if (s) [c.x, c.y, c.z] = s
          c.v = 0
        }
      }
      // ------------------------------------------------------------- the science
      load = max(0, load - dt)
      if (k.hits && cans > 0 && load <= 0 && spin <= 0 && !over) {
        cans--
        load = 1.4
        const x = c.x - sin(c.yaw) * 3.4,
          z = c.z - cos(c.yaw) * 3.4
        drops.push({
          x,
          y: r.ground.low(x, z) ?? c.y,
          z,
          prop: kit.make(can),
          got: 0,
          t: 0,
        })
        w.sound("thud")
        w.shout(cans ? `${cans} probes left` : "That’s the last one")
      }
      for (const q of drops) {
        q.t += dt
        const u = hypot(q.x - T.x, q.z - T.z),
          v = clamp(1 - (u - 4) / 42)
        if (!over && v > 0 && q.got < 260) {
          const add = v * v * 95 * dt
          q.got += add
          score += add
          if (random() < v * dt * 8) w.sound("pip")
        }
        if (u < 7 && q.t > 1 && q.got >= 0 && q.t < 900) {
          // Straight up. That's what they're for.
          q.t = 1000
          score += 120
          saw(true, 3)
          w.sound("found")
          w.shout("Right up the middle +120")
        }
        if (q.t > 1000) q.y += dt * 22
        q.prop.at(q.x, q.y, q.z, q.t > 1000 ? time * 12 : 0)
        q.prop.show(q.t < 1004)
      }
      if (!over && pull > 0.25 && spin <= 0) score += pull * 9 * dt
      if (
        !over &&
        (t >= long ||
          health <= 0 ||
          (cans <= 0 &&
            load <= 0 &&
            drops.every((q) => q.t > 1000 || q.got >= 260 || q.t > 26)))
      ) {
        over = 0.01
        const n = floor(score)
        w.sound("bells")
        w.done({
          score: n,
          text:
            health <= 0
              ? "The truck’s in a tree. The data’s excellent."
              : n > 900
                ? "The best readings anybody’s ever brought back, and one very confused cow."
                : "Some numbers, a dent and a good story.",
          rows: [
            ["Closest", `${floor(close)} meters`],
            ["Probes out", String(drops.length)],
            ["Went up", String(drops.filter((q) => q.t > 1000).length)],
            ["Truck", `${max(0, ceil(health))}%`],
          ],
        })
      }
      body.at(
        c.x,
        c.y + (spin > 0 ? sin(spin * 1.85) * 5 : 0),
        c.z,
        c.yaw,
        c.pitch,
        c.roll + (spin > 0 ? spin : sin(time * 20) * pull * 0.03),
      )
      fly.forEach((q) => {
        q.a += dt * q.s * (1.6 + 10 / (4 + q.h))
        const rad = (4 + q.h * 0.42) * T.big
        q.prop.at(
          T.x + sin(q.a) * rad,
          ty + q.h + sin(time * 2 + q.s * 9) * 2,
          T.z + cos(q.a) * rad,
          q.a * 2,
          q.a * 1.3,
          q.a,
        )
        if (
          !over &&
          spin <= 0 &&
          hypot(T.x + sin(q.a) * rad - c.x, T.z + cos(q.a) * rad - c.z) < 2 &&
          q.h < 4 &&
          random() < dt * 3
        ) {
          health -= 6
          w.sound("clang")
        }
      })
      for (let i = 0; i < 600; i++) {
        const u = (i * 0.618034) % 1,
          h = u * u * 74,
          rad = (2.2 + h * 0.21 + sin(i) * 0.5) * T.big,
          a = i * 1.7 + (i % 7) + time * (7 - u * 4),
          lean = h * 0.16
        air.set(
          i,
          T.x + sin(a) * rad + sin(time * 0.6 + h * 0.05) * lean,
          ty + h,
          T.z + cos(a) * rad + cos(time * 0.5 + h * 0.05) * lean,
          0.8 + u * 3.6,
          i % 3 ? 0xa89cb4 : i % 2 ? 0x6e6480 : 0xd0c4d0,
          0.4,
        )
      }
      air.draw(600)
      if (dt)
        for (let i = 0; i < 3; i++)
          bits.add(
            T.x + any(-9, 9),
            ty + 0.3,
            T.z + any(-9, 9),
            any(-9, 9),
            any(1, 7),
            any(-9, 9),
            i ? 0x8a7a64 : 0x5a7a3a,
            any(0.3, 0.8),
            0.9,
          )
      r.look(dt, 10.5 + abs(c.v) * 0.16, 4.6, 4)
      bits.draw(dt, -1e9, (put) => {
        for (const q of drops)
          if (q.t < 1000)
            r.ring(
              put,
              q.x,
              q.z,
              q.y,
              1.5,
              q.got >= 260 ? 0x7ce0a0 : 0xffb03a,
              time,
              12,
            )
        r.point(put, T.x, T.z, ty, time, 0xffb03a)
      })
      probe.to = { x: T.x + sin(T.a) * 22, z: T.z + cos(T.a) * 22 }
      probe.yaw = c.yaw
      probe.n = d
      f.big = String(floor(score))
      f.small = over
        ? ""
        : `${ceil(max(0, long - t))}s, ${floor(d)} m away, ${cans} probes, truck ${max(0, ceil(health))}%`
      f.main = over || !cans || load > 0 ? "" : "Drop a probe"
      f.bar = pull
      f.lo = 0.3
      f.hi = 0.78
      return f
    },
    drop() {
      e.empty(null)
      r.drop()
    },
  }
}
