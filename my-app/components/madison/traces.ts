import type { Engine } from "./engine"
import { current } from "./themes"

// What feet and wheels do to the ground: prints and tyre tracks in snow, black
// marks on the road after a slide, and whatever is lying there kicked up. A mark is a small cube with only its top showing, so all of them
// together are one thing to draw.
const { sin, cos, min, max, random, hypot, PI } = Math
const MARKS = 420,
  BITS = 90,
  // How long a mark stays, and how long it takes to go.
  STAY = 34,
  GO = 5
export type Under = "snow" | "grass" | "wet" | "road"
const flecks: Record<Under, number[]> = {
  snow: [0xffffff, 0xdfeaff, 0xc8d8f4],
  grass: [0x5a9a44, 0x7ab84a, 0x8a6a48],
  wet: [0x9fc8e8, 0xd8f0ff, 0x7aa8d8],
  road: [0xc8b8a8, 0xa89a94, 0xe0d4c4],
}
export function traces(engine: Engine) {
  const ground = engine.swarm(MARKS),
    air = engine.swarm(BITS),
    marks: {
      x: number
      y: number
      z: number
      s: number
      c: number
      t: number
    }[] = [],
    bits: number[][] = []
  let next = 0,
    gone = 0,
    lastX = 0,
    lastZ = 0,
    idle = true
  const under = (x: number, z: number): Under => {
    if (engine.mood().snow > 0.4) return "snow"
    if (engine.grass(x, z) !== null) return "grass"
    return current.theme.fall === "rain" ? "wet" : "road"
  }
  const mark = (x: number, y: number, z: number, s: number, c: number) => {
    marks[next] = { x, y, z, s, c, t: 0 }
    next = (next + 1) % MARKS
    idle = false
  }
  const puff = (
    x: number,
    y: number,
    z: number,
    n: number,
    hard: number,
    on: Under = under(x, z),
  ) => {
    const inks = flecks[on]
    for (let i = 0; i < n && bits.length < BITS; i++) {
      const a = random() * PI * 2,
        v = hard * (0.4 + random() * 0.8)
      bits.push([
        x + sin(a) * 0.12,
        y + 0.06,
        z + cos(a) * 0.12,
        sin(a) * v,
        hard * (on === "wet" ? 1.5 : 0.9) * (0.4 + random()),
        cos(a) * v,
        inks[i % inks.length],
        0.3 + random() * 0.4,
        y,
      ])
    }
    idle = false
  }
  return {
    under,
    puff,
    // One foot put down.
    foot(
      x: number,
      y: number,
      z: number,
      yaw: number,
      left: boolean,
      pace: number,
    ) {
      const on = under(x, z),
        q = left ? 0.15 : -0.15,
        u = x + cos(yaw) * q,
        v = z - sin(yaw) * q
      if (on === "snow") {
        // Heel and toe.
        for (const [f, s] of [
          [-0.09, 0.13],
          [0.08, 0.16],
        ])
          mark(u + sin(yaw) * f, y, v + cos(yaw) * f, s, 0x8fa4d0)
      } else if (on === "wet") mark(u, y, v, 0.16, 0x3a4468)
      if (pace > 4.2 || on === "wet" || on === "snow")
        puff(u, y, v, pace > 6 ? 4 : 2, 0.5 + pace * 0.09, on)
    },
    // Down from a height.
    thump(x: number, y: number, z: number, fell: number) {
      const n = min(20, Math.round(fell * 1.6))
      puff(x, y, z, n, 0.8 + fell * 0.16)
    },
    // Both wheels of an axle, or the only one, as it rolls along.
    wheels(
      x: number,
      z: number,
      yaw: number,
      wide: number,
      slide: boolean,
      floor: (x: number, z: number) => number | null,
    ) {
      gone += min(2, hypot(x - lastX, z - lastZ))
      lastX = x
      lastZ = z
      if (gone < 0.22) return
      gone = 0
      const on = under(x, z)
      if (on !== "snow" && !slide) return
      for (const q of wide > 0.6 ? [-1, 1] : [0]) {
        const u = x + cos(yaw) * wide * 0.8 * q,
          v = z - sin(yaw) * wide * 0.8 * q,
          y = floor(u, v)
        if (y === null) continue
        mark(
          u,
          y,
          v,
          wide > 0.6 ? 0.24 : 0.16,
          on === "snow" ? 0x93a8d2 : on === "grass" ? 0x4a4a30 : 0x241f34,
        )
        if (slide && random() < 0.5) puff(u, y, v, 1, 1.3, on)
      }
    },
    step(dt: number) {
      if (idle) return
      let n = 0
      for (const m of marks) {
        if (!m) continue
        m.t += dt
        if (m.t > STAY + GO) continue
        // Goes by getting smaller, so nothing ever sinks in halfway.
        const s = m.s * (1 - max(0, m.t - STAY) / GO)
        ground.set(n++, m.x, m.y - s / 2 + 0.03, m.z, s, m.c)
      }
      ground.draw(n)
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        if ((b[7] -= dt) < 0) {
          bits[i] = bits[bits.length - 1]
          bits.pop()
          continue
        }
        b[4] -= 8 * dt
        b[0] += b[3] * dt
        b[1] = max(b[8] + 0.03, b[1] + b[4] * dt)
        b[2] += b[5] * dt
      }
      bits.forEach((b, i) =>
        air.set(i, b[0], b[1], b[2], 0.1 * min(1, b[7] * 4), b[6], 0.1),
      )
      air.draw(bits.length)
      if (!n && !bits.length) idle = true
    },
    drop() {
      ground.drop()
      air.drop()
    },
  }
}
export type Traces = ReturnType<typeof traces>
