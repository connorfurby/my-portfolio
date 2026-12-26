import { fromGarage } from "./tuning"
import type { Bit } from "./engine"
import { edge, saw } from "./ladder"
import { zamboni } from "./models"
import { any, cheer, clamp, ease, type Field, type Sport } from "./play"
import { drive, probe, rig, romp, route } from "./romp"

// The rink door was open, the brake was not on, and Frances Street runs downhill to
// the lake. There is no stopping it. There is only steering it.
const { sin, cos, hypot, max, floor, abs, ceil } = Math
const WAY: [number, number][] = [
  [-982, 474],
  [-966, 444],
  [-957, 410],
  [-956, 380],
  [-956, 330],
  [-951, 280],
  [-950, 200],
  [-946, 150],
  [-948, 110],
  [-948, 30],
  [-946, 0],
  [-938, -22],
  [-918, -32],
  [-911, -60],
  [-912, -100],
  [-917, -140],
  [-921, -170],
  [-916, -210],
  [-911, -245],
  [-909, -284],
]
const cone: Bit[] = [
    [0, 0, 0, 0.7, 0.07, 0.7, 0xf07a3c],
    [0, 0.07, 0, 0.42, 0.4, 0.42, 0xf07a3c, 0.3],
    [0, 0.4, 0, 0.32, 0.2, 0.32, 0xfff6ec, 0.4],
    [0, 0.6, 0, 0.18, 0.3, 0.18, 0xf07a3c, 0.3],
  ],
  crate: Bit[] = [
    [0, 0, 0, 1.3, 1.1, 1.3, 0xc89a62, 0.1],
    [0, 0.4, 0, 1.36, 0.16, 1.36, 0x9a7040],
    [0, 1.1, 0, 1.1, 0.3, 1.1, 0xc5203a, 0.2],
  ],
  car: Bit[] = [
    [0, 0.4, 0, 2, 0.8, 4.2, 0x4a90e2, 0.2],
    [0, 1.2, -0.3, 1.8, 0.7, 2.4, 0x9ad0f0, 0.4],
    [0, 1.9, -0.3, 1.8, 0.1, 2.4, 0x4a90e2, 0.2],
    [-0.6, 0.7, 2.1, 0.4, 0.2, 0.06, 0xfff2c0, 1],
    [0.6, 0.7, 2.1, 0.4, 0.2, 0.06, 0xfff2c0, 1],
    ...[-0.9, 0.9].flatMap((x) =>
      [-1.3, 1.3].map((z): Bit => [x, 0, z, 0.4, 0.8, 0.8, 0x1a1433]),
    ),
  ],
  puck: Bit[] = [
    [0, 0, 0, 0.9, 0.24, 0.6, 0x1a1433, 0.1],
    [0, 0, 0, 0.6, 0.24, 0.9, 0x1a1433, 0.1],
    [0, 0.24, 0, 0.44, 0.03, 0.44, 0xffd04a, 0.8],
  ]
type It = {
  s: number
  u: number
  kind: "cone" | "crate" | "car" | "puck"
  v: number
  gone: number
  prop: ReturnType<ReturnType<typeof romp>["kit"]["make"]>
}
export function runaway(w: Field): Sport {
  const { hands: k } = w,
    way = route(WAY),
    r = romp(w, {
      at: WAY[0],
      yaw: way.spot(2)[2],
      body: null,
      jump: 0,
      far: 10,
      up: 5.4,
      fov: 60,
    }),
    { me, f, bits, kit } = r,
    big = kit.make(fromGarage("zamboni", zamboni)),
    c = rig(r, way.spot(2)[2]),
    items: It[] = []
  w.engine.empty([-1040, -870, -300, 560])
  for (let s = 46; s < way.long - 40; s += any(9, 15) - edge(3.4)) {
    const q = Math.random(),
      kind = q < 0.42 ? "puck" : q < 0.62 ? "cone" : q < 0.82 ? "crate" : "car"
    items.push({
      s,
      u: any(-4.6, 4.6),
      kind,
      v: kind === "car" ? any(5, 8) : 0,
      gone: 0,
      prop: kit.make({ puck, cone, crate, car }[kind]),
    })
  }
  let s = 0,
    t = 0,
    score = 0,
    health = 100,
    water = 1,
    over = 0,
    got = 0,
    bumps = 0,
    wet = false,
    wild = 6.5,
    streak = 0
  const wake: [number, number, number, number][] = []
  c.v = 6
  w.shout("No brakes")
  return {
    frame(dt, time) {
      if (!over) t += dt
      // It only ever wants to go faster. The scraper drags, while there's water in it.
      const scrape = k.second && water > 0 && !over
      water = clamp(water + (scrape ? -dt / 3.2 : dt / 14))
      wild += dt * (0.13 + edge(0.09))
      const want = over
        ? 0
        : clamp(wild + (k.y > 0.3 ? 2.5 : 0), 6, 17) * (scrape ? 0.55 : 1)
      c.v = ease(c.v, want, scrape ? 2.2 : 1, dt)
      const hit = drive(
        r,
        c,
        dt,
        {
          top: 20,
          gas: 0,
          turn: 1.25,
          grip: 3.4,
          drag: 0,
          long: 2.4,
          wide: 1.2,
          hold: over > 1,
        },
        { x: over ? 0 : k.x, y: 0 },
      )
      if (hit > 4 && !over) {
        health -= hit * 1.6
        bumps++
        streak = 0
        saw(false)
        r.jolt(0.7)
        w.sound("crash")
        w.shout("Off the wall", true)
        c.v = max(c.v, 3)
      }
      s = way.near(c.x, c.z, s, 40)[0]
      if (k.hits && !over) w.sound("horn")
      // ------------------------------------------------------------ in the road
      let line = 0,
        close = 1e9
      for (const i of items) {
        if (i.gone) {
          i.gone += dt
          if (i.kind === "puck" || i.gone > 1.2) i.prop.show(false)
          else {
            const [x, z] = way.spot(i.s, i.u),
              y = r.ground.low(x, z) ?? c.y
            i.prop.at(
              x + sin(c.yaw) * i.gone * 14,
              y + sin(i.gone * 2.6) * 4,
              z + cos(c.yaw) * i.gone * 14,
              i.gone * 7,
              i.gone * 5,
            )
          }
          continue
        }
        if (i.v && i.s - s < 95) i.s -= i.v * dt
        // Whoever hears the horn gets out of the way of it.
        if (i.v && k.hits && i.s > s && i.s - s < 40)
          i.u += (i.u > 0 ? 1 : -1) * 2.6
        i.u = clamp(i.u, -6.2, 6.2)
        const [x, z, d] = way.spot(i.s, i.u),
          y = r.ground.low(x, z) ?? c.y
        i.prop.at(
          x,
          y + (i.kind === "puck" ? 0.3 + sin(time * 4 + i.s) * 0.12 : 0),
          z,
          i.kind === "puck" ? time * 2 : d + (i.v ? Math.PI : 0),
        )
        const ahead = i.s - s
        if (ahead > 2 && ahead < close && ahead < 40) {
          close = ahead
          line = i.kind === "puck" ? i.u : i.u + (i.u > 0 ? -3.6 : 3.6)
        }
        const dx = x - c.x,
          dz = z - c.z,
          lx = dx * cos(c.yaw) - dz * sin(c.yaw),
          lz = dx * sin(c.yaw) + dz * cos(c.yaw)
        if (
          over ||
          abs(lx) > (i.kind === "car" ? 2.2 : 1.8) ||
          abs(lz) > (i.kind === "car" ? 4 : 2.9)
        )
          continue
        i.gone = 0.01
        if (i.kind === "puck") {
          got++
          streak++
          score += 40 + Math.min(60, streak * 5)
          saw(true)
          w.sound("coin")
        } else {
          bumps++
          streak = 0
          saw(false, i.kind === "car" ? 2 : 1)
          health -= i.kind === "car" ? 24 : i.kind === "crate" ? 12 : 6
          c.v *= i.kind === "car" ? 0.5 : 0.8
          r.jolt(i.kind === "car" ? 1 : 0.5)
          w.sound(i.kind === "car" ? "wreck" : "crash")
          w.shout(
            i.kind === "car"
              ? "He’ll want to exchange numbers"
              : i.kind === "crate"
                ? "Somebody’s groceries"
                : "Cone",
            true,
          )
          for (let j = 0; j < 14; j++)
            bits.add(
              x,
              y + 1,
              z,
              any(-4, 4),
              any(2, 6),
              any(-4, 4),
              i.kind === "crate" ? 0xc89a62 : 0xf07a3c,
              0.2,
              1,
            )
        }
      }
      if (dt && c.v > 3)
        wake.push([c.x - sin(c.yaw) * 2.8, c.y, c.z - cos(c.yaw) * 2.8, c.yaw])
      if (wake.length > 90) wake.shift()
      const end = (made: boolean, text: string) => {
        over = 0.01
        const care = made ? floor(health * 6) : 0,
          quick = made ? max(0, floor((95 - t) * 8)) : 0
        score += care + quick + (made ? 300 : 0)
        w.done({
          score,
          text,
          rows: [
            ["Pucks", String(got)],
            ["Zamboni", `${max(0, ceil(health))}% intact`],
            ["Things hit", String(bumps)],
            ["Time", `${floor(t)}s`],
          ],
        })
      }
      if (!over && health <= 0) {
        w.sound("wreck")
        end(false, "It stopped in the end. In several places.")
      }
      if (!over && s > way.long - 14) {
        w.sound("splash")
        w.sound("all")
        wet = true
        cheer(bits, c.x, c.y + 3, c.z, 50)
        end(
          true,
          health > 70
            ? "Off the end of Frances and onto the lake, hardly a scratch on it. It’s the smoothest ice in Dane County."
            : "It made it to the lake. The insurance company would like a word about the way it did.",
        )
      }
      if (!over && t > 170)
        end(false, "The rink sent somebody to come and get you.")
      if (over) over += dt
      big.at(
        c.x,
        c.y + (wet ? -clamp(over * 0.4) * 0.8 : abs(sin(time * 22)) * 0.03),
        c.z,
        c.yaw,
        c.pitch,
        c.roll + (health < 40 ? sin(time * 14) * 0.02 : 0),
      )
      if (health < 50 && Math.random() < 0.4)
        bits.add(
          c.x,
          c.y + 3,
          c.z,
          any(-0.5, 0.5),
          any(1, 2),
          any(-0.5, 0.5),
          0x5a5468,
          0.4,
          1.2,
          -1,
        )
      r.look(dt, 10 + c.v * 0.2, 5.4)
      bits.draw(dt, -1e9, (put) => {
        wake.forEach(([x, y, z, a], i) => {
          for (const q of [-1, 0, 1])
            put(
              x + cos(a) * q,
              y + 0.05,
              z - sin(a) * q,
              0.62,
              i % 2 ? 0xd8f0ff : 0xbfe4fa,
              0.5,
            )
        })
        const [ex, ez] = way.spot(way.long - 8)
        if (hypot(ex - c.x, ez - c.z) < 200)
          r.point(put, ex, ez, 1, time, 0x7addd6)
      })
      const [ax, az] = way.spot(s + 13, line)
      probe.to = { x: ax, z: az }
      probe.yaw = c.yaw
      f.big = String(score)
      f.small = over
        ? ""
        : `${ceil(max(0, health))}% left of it, ${ceil(max(0, way.long - s))} m to the lake`
      f.main = over ? "" : "Horn"
      f.second = over ? "" : "Scraper"
      f.bar = water
      f.lo = 0.2
      f.hi = 1
      void me
      return f
    },
    drop() {
      w.engine.empty(null)
      r.drop()
    },
  }
}
