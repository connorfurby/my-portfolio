import type { Bit, Prop } from "./engine"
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
  type Field,
  type Sport,
} from "./play"
import { type Larder, type Morsel, morsels } from "./morsels"
import { probe } from "./romp"
import { knowTops, tallAt } from "./tops"

// One cheese curd, dropped on the Capitol lawn on the hottest day of the year.
// Anything a good deal smaller than it sticks, and then it's bigger. The small stuff is
// put out for it. The trees and the buildings are the real ones: see morsels.ts.
const { sin, cos, hypot, atan2, max, min, floor, PI, sqrt, ceil } = Math
type Sort = { name: string; size: number; bits: Bit[]; ink: number }
const walls = [0xc88a6a, 0xe8d0a8, 0xb8a8a8, 0xa85a48, 0xd8dce8, 0x9a7a68]
const skin = 0xe29e74
const sorts: Sort[] = [
  {
    name: "a crouton",
    size: 0.16,
    ink: 0xd0a060,
    bits: [[0, 0, 0, 0.16, 0.16, 0.16, 0xd0a060, 0.2]],
  },
  {
    name: "an acorn",
    size: 0.2,
    ink: 0x8a5a38,
    bits: [
      [0, 0, 0, 0.16, 0.16, 0.16, 0xc8863c, 0.2],
      [0, 0.14, 0, 0.2, 0.08, 0.2, 0x6a4630],
    ],
  },
  {
    name: "a coffee cup",
    size: 0.32,
    ink: 0xfff4e0,
    bits: [
      [0, 0, 0, 0.22, 0.3, 0.22, 0xfff4e0, 0.2],
      [0, 0.08, 0, 0.24, 0.12, 0.24, 0x8a5636],
      [0, 0.3, 0, 0.25, 0.05, 0.25, 0x1a1433],
    ],
  },
  {
    name: "a squirrel",
    size: 0.45,
    ink: 0x9a6a44,
    bits: [
      [0, 0.06, 0, 0.2, 0.24, 0.4, 0x9a6a44],
      [0, 0.2, 0.24, 0.2, 0.2, 0.2, 0x9a6a44],
      [0, 0.1, -0.26, 0.16, 0.44, 0.18, 0xb8845a],
    ],
  },
  {
    name: "a gnome",
    size: 0.7,
    ink: 0xc5203a,
    bits: [
      [0, 0, 0, 0.34, 0.34, 0.3, 0x4a80e0],
      [0, 0.34, 0, 0.3, 0.22, 0.28, skin],
      [0, 0.32, 0.12, 0.26, 0.16, 0.1, 0xfff6ec],
      [0, 0.56, 0, 0.3, 0.12, 0.3, 0xc5203a],
      [0, 0.68, 0, 0.16, 0.2, 0.16, 0xc5203a],
    ],
  },
  {
    name: "a flamingo",
    size: 0.9,
    ink: 0xf58cb0,
    bits: [
      [0, 0, 0, 0.05, 0.5, 0.05, 0xb8a8b0],
      [0, 0.46, 0, 0.26, 0.28, 0.5, 0xf58cb0, 0.4],
      [0, 0.66, 0.24, 0.1, 0.4, 0.1, 0xf58cb0, 0.4],
      [0, 0.98, 0.3, 0.12, 0.12, 0.24, 0xf58cb0, 0.4],
    ],
  },
  {
    name: "a goose",
    size: 1.05,
    ink: 0x9a8478,
    bits: [
      [0, 0.2, 0, 0.4, 0.36, 0.7, 0x9a8478],
      [0, 0.4, 0.34, 0.14, 0.5, 0.14, 0x1a1433],
      [0, 0.84, 0.4, 0.2, 0.2, 0.28, 0x1a1433],
      [0, 0.84, 0.4, 0.22, 0.1, 0.14, 0xfff6ec],
    ],
  },
  {
    name: "a sunburst chair",
    size: 1.3,
    ink: 0xf07a3c,
    bits: [
      [0, 0.46, 0, 0.6, 0.06, 0.56, 0xf07a3c, 0.3],
      [0, 0.5, -0.26, 0.6, 0.6, 0.06, 0xf07a3c, 0.3],
      [-0.24, 0, 0.2, 0.06, 0.46, 0.06, 0xf07a3c],
      [0.24, 0, 0.2, 0.06, 0.46, 0.06, 0xf07a3c],
    ],
  },
  {
    name: "somebody’s bike",
    size: 1.7,
    ink: 0x3a8ad0,
    bits: [
      [0, 0, -0.5, 0.1, 0.7, 0.7, 0x1a1433],
      [0, 0, 0.5, 0.1, 0.7, 0.7, 0x1a1433],
      [0, 0.5, 0, 0.1, 0.1, 1, 0x3a8ad0, 0.2],
      [0, 0.9, 0.4, 0.6, 0.08, 0.08, 0x1a1433],
    ],
  },
  {
    name: "a freshman",
    size: 2.1,
    ink: 0x4a80e0,
    bits: [
      [0, 0, 0, 0.46, 0.8, 0.34, 0x364274],
      [0, 0.8, 0, 0.6, 0.7, 0.4, 0x4a80e0],
      [0, 1.5, 0, 0.5, 0.48, 0.48, skin],
      [0, 1.9, 0, 0.54, 0.14, 0.52, 0x4a3024],
      [0, 0.9, -0.3, 0.44, 0.5, 0.24, 0xc5203a],
    ],
  },
  {
    name: "a senator",
    size: 2.2,
    ink: 0x2a3050,
    bits: [
      [0, 0, 0, 0.46, 0.8, 0.34, 0x22263e],
      [0, 0.8, 0, 0.62, 0.7, 0.42, 0x2a3050],
      [0, 0.95, 0.22, 0.1, 0.5, 0.03, 0xc5203a],
      [0, 1.5, 0, 0.5, 0.48, 0.48, skin],
      [0, 1.86, -0.04, 0.54, 0.16, 0.5, 0xc8c4d0],
    ],
  },
  {
    name: "a food cart",
    size: 3.4,
    ink: 0xffc53a,
    bits: [
      [0, 0.4, 0, 2.6, 1.2, 1.4, 0xffc53a, 0.2],
      [0, 1.6, 0.2, 2.8, 0.1, 1.8, 0xc5203a, 0.3],
      [-1, 1.6, 0, 0.08, 1.2, 0.08, 0xfff6ec],
      [1, 1.6, 0, 0.08, 1.2, 0.08, 0xfff6ec],
      [0, 2.8, 0, 3, 0.24, 2, 0xc5203a, 0.3],
      [-0.9, 0, 0, 0.3, 0.6, 0.6, 0x1a1433],
      [0.9, 0, 0, 0.3, 0.6, 0.6, 0x1a1433],
    ],
  },
  {
    name: "a market stand",
    size: 4.4,
    ink: 0x2f8f66,
    bits: [
      [0, 0, 0, 4, 1, 1.4, 0xf4ecdc, 0.2],
      [0, 1, 0, 3.8, 0.4, 1.2, 0xd8344a, 0.3],
      [-1.9, 0, 0, 0.12, 2.8, 0.12, 0xe4e0ee],
      [1.9, 0, 0, 0.12, 2.8, 0.12, 0xe4e0ee],
      [0, 2.8, 0, 4.4, 0.4, 3, 0x2f8f66, 0.3],
      [0, 3.2, 0, 2.6, 0.4, 1.8, 0x2f8f66, 0.3],
    ],
  },
  {
    name: "a hatchback",
    size: 5,
    ink: 0x4a90e2,
    bits: [
      [0, 0.4, 0, 2, 0.8, 4.2, 0x4a90e2, 0.2],
      [0, 1.2, -0.3, 1.8, 0.7, 2.4, 0x9ad0f0, 0.4],
      [0, 1.9, -0.3, 1.8, 0.1, 2.4, 0x4a90e2, 0.2],
      [-0.9, 0, 1.3, 0.4, 0.8, 0.8, 0x1a1433],
      [0.9, 0, 1.3, 0.4, 0.8, 0.8, 0x1a1433],
      [-0.9, 0, -1.3, 0.4, 0.8, 0.8, 0x1a1433],
      [0.9, 0, -1.3, 0.4, 0.8, 0.8, 0x1a1433],
    ],
  },
  {
    name: "a cow",
    size: 3,
    ink: 0xfff6ec,
    bits: [
      [0, 0.9, 0, 1, 1, 2, 0xfff6ec, 0.2],
      [0.1, 1.2, 0.3, 0.96, 0.72, 0.6, 0x1a1433],
      [0, 1.5, 1.2, 0.6, 0.7, 0.6, 0xfff6ec, 0.2],
      [0, 1.5, 1.54, 0.5, 0.3, 0.2, 0xf0a0a8],
      [-0.36, 0, 0.7, 0.24, 0.9, 0.24, 0xfff6ec],
      [0.36, 0, 0.7, 0.24, 0.9, 0.24, 0xfff6ec],
      [-0.36, 0, -0.7, 0.24, 0.9, 0.24, 0x1a1433],
      [0.36, 0, -0.7, 0.24, 0.9, 0.24, 0xfff6ec],
    ],
  },
  {
    name: "the 80",
    size: 10,
    ink: 0xc5203a,
    bits: [
      [0, 0.5, 0, 2.6, 2.6, 10, 0xfff6ec, 0.2],
      [0, 0.9, 0, 2.64, 0.5, 10.04, 0xc5203a, 0.2],
      [0, 1.8, 0, 2.66, 0.9, 9.4, 0x9ad0f0, 0.4],
      [-1.1, 0, 3, 0.5, 1, 1, 0x1a1433],
      [1.1, 0, 3, 0.5, 1, 1, 0x1a1433],
      [-1.1, 0, -3, 0.5, 1, 1, 0x1a1433],
      [1.1, 0, -3, 0.5, 1, 1, 0x1a1433],
    ],
  },
]
type Thing = {
  s: Sort
  x: number
  y: number
  z: number
  yaw: number
  prop: Prop
  k: number
}
// Turning, as nine numbers, so that what's stuck on goes round with it.
type M = number[]
const times = (a: M, b: M): M =>
  [0, 1, 2].flatMap((i) =>
    [0, 1, 2].map(
      (j) =>
        a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j],
    ),
  )
const about = (x: number, z: number, a: number): M => {
  // Round a level line.
  const c = cos(a),
    s = sin(a),
    t = 1 - c
  return [
    t * x * x + c,
    -s * z,
    t * x * z,
    s * z,
    c,
    -s * x,
    t * x * z,
    s * x,
    t * z * z + c,
  ]
}
export function rolling(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(56),
    bits = kit.keep(dust(e, 160, 60)),
    cheese = kit.swarm(620),
    long = 150 - edge(35),
    // The curd itself: lumps all over a ball one across.
    lumps = Array.from({ length: 210 }, (_, i) => {
      const y = 1 - (i / 209) * 2,
        q = sqrt(1 - y * y),
        a = i * 2.39996
      return [
        cos(a) * q,
        y,
        sin(a) * q,
        i % 5 ? (i % 3 ? 0xffdc7a : 0xffe8a4) : 0xf0b840,
      ] as const
    }),
    stuck: {
      v: [number, number, number]
      ink: number
      r: number
      far: number
    }[] = [],
    things: Thing[] = [],
    // Buildings on their way in, and how far along.
    going = new Map<Morsel, number>(),
    felled = new Set<string>(),
    root = (u: number, v: number) => `${u.toFixed(1)},${v.toFixed(1)}`
  let town: Larder | null = null,
    gone = false,
    chop = 0,
    owed = 0,
    look = 0,
    scout = 0,
    blocks = 0,
    trees = 0,
    grandest = 0,
    prize = "",
    meal: Morsel | null = null
  void morsels(e.height)
    .then(async (t) => {
      if (gone) return
      // Whose is every wall in town? Anything flat on the ground stays put.
      await e.gulps.sort((u, y, v) => {
        const id = t.lotAt(u, v)
        return id && y > e.height(u, v) + 0.5 ? id : 0
      })
      town = t
    })
    .catch(() => {})
  // How much building is still standing over a spot.
  const high = (u: number, v: number) => {
    const m = town?.of(town.lotAt(u, v))
    return m?.eaten ? 0 : tallAt(u, v)
  }
  const gain = (big: number) => {
    r = (r ** 3 + (big * 0.5) ** 3 * 1.5 * clamp((62 - r) / 42)) ** (1 / 3)
  }
  void knowTops().catch(() => {})
  let x = -90,
    z = 12,
    r = 0.34,
    y = (w.ground.low(x, z) ?? e.foot(x, z)) + r,
    vx = 0,
    vz = 0,
    vy = 0,
    cam = 0.9,
    tilt = 0.1,
    turn: M = [1, 0, 0, 0, 1, 0, 0, 0, 1],
    left = long,
    over = 0,
    got = 0,
    last = "",
    best = 0,
    shove = 0,
    won = 0,
    bump = 0
  const base = (u: number, v: number) =>
    max(w.ground.low(u, v) ?? -9, e.height(u, v), 0)
  // Where something stuck, in the ball's own turning.
  const stick = (u: number, h: number, v: number, big: number, ink: number) => {
    const d = [u - x, clamp(h - y, -r, r), v - z],
      l = hypot(d[0], d[1], d[2]) || 1,
      q = d.map((n) => n / l)
    stuck.push({
      v: [0, 1, 2].map(
        (j) => turn[j] * q[0] + turn[3 + j] * q[1] + turn[6 + j] * q[2],
      ) as [number, number, number],
      ink,
      r: big,
      far: r,
    })
    if (stuck.length > 180) stuck.shift()
  }
  const burst = (
    u: number,
    h: number,
    v: number,
    ink: number,
    n: number,
    size: number,
  ) => {
    for (let i = 0; i < n; i++)
      bits.add(
        u + any(-1, 1) * size * 5,
        h + any(-1, 1) * size * 5,
        v + any(-1, 1) * size * 5,
        any(-5, 5),
        any(2, 9),
        any(-5, 5),
        i % 3 ? ink : 0xb8a8a0,
        size * any(0.5, 1.2),
        any(0.6, 1.4),
      )
  }
  // The bigger it is, the fewer little things are worth putting out.
  const scarce = (i: number) => i > 64 * clamp(6 / r, 0.22, 1)
  const place = (t: Thing, first = false) => {
    if (scarce(things.indexOf(t))) {
      t.x = t.z = 1e6
      t.prop.at(0, -90, 0, 0)
      return
    }
    // Mostly things it can take, some it nearly can.
    const reach = r * 2 * any(0.25, 1.25),
      fit = sorts.filter((s) => s.size < reach * 1.25 && s.size > reach * 0.1),
      s =
        fit[floor(Math.random() * fit.length)] ??
        (r < 1 ? sorts[0] : sorts[sorts.length - 1]),
      far = clamp(r * 12, 9, 170)
    for (let i = 0; i < 9; i++) {
      const a = any(0, PI * 2),
        d = (first ? any(0.12, 1) : any(0.65, 1.05)) * far,
        u = x + sin(a) * d,
        v = z + cos(a) * d
      if (d < r * 2.2 + s.size) continue
      if (high(u, v) > 1.2) continue
      if (e.height(u, v) < 0.1) continue
      t.x = u
      t.z = v
      break
    }
    t.y = max(w.ground.low(t.x, t.z) ?? -9, e.height(t.x, t.z))
    t.yaw = any(0, 6.28)
    if (t.s !== s) {
      t.prop.drop()
      t.prop = e.make(s.bits)
      t.s = s
    }
    t.k = 0
    t.prop.at(t.x, t.y, t.z, t.yaw)
  }
  for (let i = 0; i < 64; i++) {
    const t: Thing = {
      s: sorts[0],
      x,
      y,
      z,
      yaw: 0,
      prop: e.make(sorts[0].bits),
      k: 0,
    }
    place(t, true)
    things.push(t)
  }
  w.engine.empty([-260, 60, -160, 180])
  w.shout("Roll")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      cam -= k.dx * 2.4 + k.x * dt * 0.9
      tilt = clamp(tilt - k.dy * 1.2, -0.25, 0.6)
      shove = max(0, shove - dt)
      bump = max(0, bump - dt)
      // ------------------------------------------------------------ rolling
      const scale = sqrt(r / 0.34),
        top = 6.4 * scale,
        s = sin(cam),
        c = cos(cam)
      if (!over && dt) {
        const ax = s * k.y - c * k.x,
          az = c * k.y + s * k.x
        vx += ax * top * 2.3 * dt
        vz += az * top * 2.3 * dt
        if (k.hits && shove <= 0) {
          shove = 1.5
          const d = hypot(ax, az)
          vx += (d > 0.2 ? ax / d : s) * top * 0.95
          vz += (d > 0.2 ? az / d : c) * top * 0.95
          w.sound("launcher")
        }
      }
      const drag = Math.exp(-dt * (over ? 2.4 : 1.25))
      vx *= drag
      vz *= drag
      let nx = x + vx * dt,
        nz = z + vz * dt
      // Walls hold it until it's most of the way up them.
      const wall = (u: number, v: number) => {
        const h = high(u, v)
        return h > 1.4 && h > r * 1.3
      }
      const dir = hypot(vx, vz) || 1,
        px = nx + (vx / dir) * r * 0.8,
        pz = nz + (vz / dir) * r * 0.8
      if (
        dt &&
        (wall(px, pz) ||
          (e.height(px, pz) < 0.02 && w.ground.low(px, pz) === null && r < 9))
      ) {
        if (bump <= 0 && dir > top * 0.5) {
          bump = 0.7
          w.sound("thud")
        }
        const ox = wall(px, z)
        vx *= ox ? -0.5 : 0.7
        vz *= ox ? 0.7 : -0.5
        nx = x + vx * dt * 2
        nz = z + vz * dt * 2
      }
      const went = hypot(nx - x, nz - z)
      if (went > 1e-5)
        turn = times(about((nz - z) / went, -(nx - x) / went, -went / r), turn)
      x = nx
      z = nz
      const roofs = r > 3 ? min(high(x, z), r * 0.5) : 0,
        floor_ = base(x, z) + roofs * 0.7 + r
      if (y > floor_ + 0.05) {
        vy -= 22 * scale * dt
        y = max(floor_, y + vy * dt)
      } else {
        y = ease(y, floor_, 14, dt)
        vy = 0
      }
      // --------------------------------------------------------- picking up
      for (const t of things) {
        const d = hypot(t.x - x, t.z - z),
          big = t.s.size,
          can = big < r * 1.7
        if (d > clamp(r * 14, 14, 230)) place(t)
        else if (d < r + big * 0.3 && y - r < t.y + big && !over) {
          if (can) {
            got++
            gain(big)
            last = t.s.name
            if (big > best) {
              best = big
              w.sound(big > 4 ? "boom" : "found")
              w.shout(`Got ${t.s.name}`)
              saw(true)
            } else w.sound(big > 3 ? "thump" : "pop")
            // Where it stuck, in the ball's own turning.
            stick(t.x, t.y + big * 0.4, t.z, big, t.s.ink)
            place(t)
          } else if (bump <= 0) {
            bump = 0.9
            const a = atan2(x - t.x, z - t.z)
            vx = sin(a) * top * 0.55
            vz = cos(a) * top * 0.55
            r *= 0.985
            saw(false)
            stuck.splice(-4)
            w.sound("crash")
            w.shout(`Bounced off ${t.s.name}`, true)
            for (let i = 0; i < 14; i++)
              bits.add(
                x,
                y,
                z,
                any(-3, 3) * scale,
                any(1, 5) * scale,
                any(-3, 3) * scale,
                0xffdc7a,
                r * 0.24,
                0.9,
              )
          }
        }
      }
      // The trees.
      if (!over && r > 1.6 && time > look) {
        look = time + 0.06
        for (const [u, v0, v, size] of e.trees(x, z, r + 1.5)) {
          if (size * 0.62 > r * 1.7 || felled.has(root(u, v))) continue
          felled.add(root(u, v))
          owed++
          trees++
          got++
          gain(size * 0.62)
          stick(u, v0 + size * 0.6, v, size * 0.7, 0x4a8a4a)
          last = "a tree"
          w.sound("thump")
          if (trees === 1) w.shout("Got a tree")
          burst(u, v0 + size * 0.6, v, 0x5aa050, 8, size * 0.09)
        }
      }
      if (owed && time > chop) {
        chop = time + 0.12
        owed = 0
        e.fell((u, _y, v) => felled.has(root(u, v)))
      }
      // And the buildings, which come up by the roots.
      if (town && !over)
        for (const [m] of town.near(x, z, r * 0.96)) {
          const dome = m.id === 1
          if (dome ? r < 17 || hypot(x, z) > 64 + r * 0.9 : m.size > r * 1.9)
            continue
          if (y - r > m.low + m.tall) continue
          m.eaten = 1
          going.set(m, 0)
          got++
          blocks++
          last = m.name
          const ink = dome ? 0xfff6ec : walls[m.id % walls.length],
            mid = m.low + m.tall * 0.4
          for (let i = 0; i < 4; i++)
            stick(
              m.x + any(-1, 1) * m.far * 0.5,
              mid + any(-1, 1) * m.tall * 0.3,
              m.z + any(-1, 1) * m.far * 0.5,
              m.size * any(0.5, 1),
              i === 3 ? 0x5a4a5a : ink,
            )
          burst(m.x, mid, m.z, ink, 22, min(1.6, m.size * 0.05))
          if (dome) {
            won = 0.01
            w.sound("boom")
            w.shout("You’ve swallowed the Capitol")
            r = (r ** 3 + 21 ** 3) ** (1 / 3)
            cheer(bits, x, y + r, z, 60)
            prize = m.name
            grandest = 1e9
            continue
          }
          gain(m.size)
          w.sound(m.size > 14 ? "boom" : "crash")
          if (m.size > grandest * 1.12) {
            grandest = m.size
            if (m.name !== prize) {
              w.shout(`Got ${m.name}`)
              saw(true)
            }
            prize = m.name
          }
        }
      Array.from(going.entries()).forEach(([m, k]) => {
        const to = min(1, k + dt / 0.6)
        e.gulps.set(m.id, to)
        if (to < 1) going.set(m, to)
        else going.delete(m)
      })
      e.gulps.at(x, y, z)
      if (!over && left <= 0) {
        over = 0.01
        w.sound("bells")
        const across = floor(r * 2)
        w.done({
          score: across,
          text: won
            ? "The state legislature is meeting inside a cheese curd until further notice."
            : across > 25
              ? "They’re going to need a much bigger fryer."
              : across > 9
                ? "It’s blocking all eight streets, and it’s delicious."
                : "A good-sized curd. It still squeaks.",
          rows: [
            ["Across", `${(r * 2).toFixed(1)} meters`],
            ["Things picked up", String(got)],
            ["Buildings eaten", String(blocks)],
            [
              "Biggest",
              prize || (sorts.find((q) => q.size === best)?.name ?? "nothing"),
            ],
          ],
        })
      }
      // ------------------------------------------------------------- drawing
      let n = 0
      const lump = r * 0.3
      for (const [a, b, d, ink] of lumps)
        cheese.set(
          n++,
          x + (turn[0] * a + turn[1] * b + turn[2] * d) * r * 0.9,
          y + (turn[3] * a + turn[4] * b + turn[5] * d) * r * 0.9 - lump / 2,
          z + (turn[6] * a + turn[7] * b + turn[8] * d) * r * 0.9,
          lump,
          ink,
          0.25,
        )
      for (const q of stuck) {
        const [a, b, d] = q.v,
          size = min(q.r * 0.5, r * 0.34),
          out = r * 0.96
        if (size < r * 0.02) continue
        for (let i = 0; i < 2; i++)
          cheese.set(
            n++,
            x +
              (turn[0] * a + turn[1] * b + turn[2] * d) *
                (out + i * size * 0.8),
            y +
              (turn[3] * a + turn[4] * b + turn[5] * d) *
                (out + i * size * 0.8) -
              size / 2,
            z +
              (turn[6] * a + turn[7] * b + turn[8] * d) *
                (out + i * size * 0.8),
            size * (i ? 0.7 : 1),
            i && q.r < 3 ? 0xfff6ec : q.ink,
            0.25,
          )
      }
      cheese.draw(n)
      // The nearest thing it could take, for whoever is lost.
      let near: Thing | null = null
      if (time > scout) {
        scout = time + 0.5
        meal =
          r < 3
            ? null
            : (town
                ?.near(x, z, r * 5 + 40)
                .find(([m]) =>
                  m.id === 1 ? r > 17 : m.size < r * 1.8 && m.size > r * 0.4,
                )?.[0] ?? null)
        if (r > 17 && !won) meal = town?.of(1) ?? null
      }
      for (const t of things)
        if (
          t.s.size < r * 1.6 &&
          t.s.size > r * 0.3 &&
          (!near || hypot(t.x - x, t.z - z) < hypot(near.x - x, near.z - z))
        )
          near = t
      probe.to = meal && !meal.eaten ? meal : near
      probe.yaw = cam
      probe.me = { x, z } as typeof probe.me
      bits.draw(dt, -1e9, (put) => {
        if (r > 17 && !won)
          for (let i = 0; i < 12; i++)
            put(
              sin(i) * 2,
              96 + ((i / 12 + time * 0.2) % 1) * 60,
              cos(i) * 2,
              3,
              0xffd04a,
              1,
            )
      })
      const far = r * 5.2 + 2.6
      aim(
        f,
        x - s * far,
        max(
          y + far * (0.42 + tilt),
          base(x - s * far, z - c * far) + 1.2,
          high(x - s * far, z - c * far) +
            e.height(x - s * far, z - c * far) +
            1,
        ),
        z - c * far,
        x + s * r * 2,
        y + r * 0.4,
        z + c * r * 2,
        dt ? 1 - Math.exp(-dt * 7) : 1,
      )
      f.big = r < 1 ? `${floor(r * 200)} cm` : `${(r * 2).toFixed(1)} m`
      f.small = over ? "" : `${ceil(max(0, left))}s${last ? `, ${last}` : ""}`
      f.main = over ? "" : "Shove"
      f.bar = shove > 0 ? 1 - shove / 1.5 : -1
      f.lo = 0.99
      f.hi = 1
      return f
    },
    drop() {
      w.engine.empty(null)
      gone = true
      e.gulps.back()
      e.fell()
      things.forEach((t) => t.prop.drop())
      kit.drop()
    },
  }
}
