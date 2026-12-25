import { edge, twisted } from "./ladder"
import type { Bit, Prop } from "./engine"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  frame,
  posed,
  round,
  stride,
  type Field,
  type P2,
  type Sport,
} from "./play"

// Nine holes of mini golf on the Near West Fields, each a bit of Madison in
// painted plywood. Laid out in metres from the tee: across, then away from it.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, floor } = Math
export const LAWN: P2 = [-2738, -264]
const R = 0.13,
  CUP = 0.3,
  CELL = 0.6
type Rect = [number, number, number, number]
type Spinner = {
  at: P2
  long: number
  speed: number
  arms: number
  ink: number
}
type Slider = {
  at: P2
  half: number
  swing: number
  speed: number
  ink: number
  bits?: Bit[]
}
export type Hole = {
  name: string
  par: number
  // The edge, in order round it, which is also the wall.
  edge: P2[]
  tee: P2
  cup: P2
  walls?: [P2, P2][]
  bumps?: [number, number, number][]
  water?: Rect[]
  sand?: Rect[]
  // Tilted ground: where, and how hard it pulls which way.
  hills?: [Rect, number, number][]
  spin?: Spinner[]
  slide?: Slider[]
  slick?: boolean
  // Scenery. Nothing here touches the ball.
  decor?: Bit[]
  tip: string
}
const cream = 0xf0e8dc,
  red = 0xc5203a,
  gold = 0xffd04a,
  stone = 0xc8b8a0
const box = (
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  ink: number,
  y = 0,
  glow = 0,
): Bit => [x, y, z, w, h, d, ink, glow]
const dome = (x: number, z: number, s: number): Bit[] => [
  box(x, z, 2.2 * s, 1.6 * s, 0.9 * s, cream, 1.3 * s),
  box(x, z, 1.3 * s, 1.3 * s, 0.7 * s, cream, 2.2 * s),
  box(x, z, 1.1 * s, 1.1 * s, 0.5 * s, 0xe8f0f8, 2.9 * s, 0.2),
  box(x, z, 0.7 * s, 0.7 * s, 0.4 * s, 0xe8f0f8, 3.4 * s, 0.2),
  box(x, z, 0.16 * s, 0.16 * s, 0.7 * s, gold, 3.8 * s, 0.8),
]
export const course: Hole[] = [
  {
    name: "Library Mall",
    par: 2,
    edge: [
      [-1.6, -1],
      [1.6, -1],
      [1.6, 12],
      [-1.6, 12],
    ],
    tee: [0, 0],
    cup: [0.4, 10.4],
    bumps: [[-0.3, 6, 0.5]],
    decor: [
      box(-0.3, 6, 0.5, 0.5, 1.1, stone),
      box(-0.3, 6, 0.9, 0.9, 0.2, 0x8fd8f0, 1.1, 0.5),
    ],
    tip: "Around the fountain, or off it.",
  },
  {
    name: "State Street",
    par: 3,
    edge: [
      [-1.4, -1],
      [1.4, -1],
      [1.4, 6.4],
      [7.4, 6.4],
      [7.4, 14],
      [4.6, 14],
      [4.6, 9.2],
      [-1.4, 9.2],
    ],
    tee: [0, 0],
    cup: [6, 12.6],
    walls: [
      [
        [-1.4, 7.6],
        [0.2, 9.2],
      ],
    ],
    decor: [
      box(-2.4, 3, 1.4, 2.4, 2.6, 0xb5654a),
      box(-2.4, 5.4, 1.4, 2, 2, 0x5a7a9a),
      box(2.6, 2, 1.8, 3, 2.4, stone),
      box(3.2, 11.4, 1.6, 3, 3, 0xb5654a),
    ],
    tip: "The corner wall is there to be used.",
  },
  {
    name: "The isthmus",
    par: 3,
    edge: [
      [-3.4, -1],
      [3.4, -1],
      [3.4, 14],
      [-3.4, 14],
    ],
    tee: [0, 0],
    cup: [0, 12.4],
    water: [
      [-3.4, 3, -0.95, 10],
      [0.95, 3, 3.4, 10],
    ],
    decor: dome(0, 15.4, 0.8),
    tip: "Lake on the left, lake on the right.",
  },
  {
    name: "The Capitol",
    par: 3,
    edge: [
      [-2.2, -1],
      [2.2, -1],
      [2.2, 14],
      [-2.2, 14],
    ],
    tee: [0, 0],
    cup: [0, 12.2],
    walls: [
      [
        [-2.2, 7],
        [-0.75, 7],
      ],
      [
        [0.75, 7],
        [2.2, 7],
      ],
      [
        [-0.75, 7],
        [-0.75, 8.6],
      ],
      [
        [0.75, 7],
        [0.75, 8.6],
      ],
    ],
    spin: [{ at: [0, 6.1], long: 1.25, speed: 1.5, arms: 4, ink: gold }],
    decor: [
      box(-1.5, 7.8, 1.4, 1.6, 1.3, cream),
      box(1.5, 7.8, 1.4, 1.6, 1.3, cream),
      ...dome(0, 7.8, 1),
    ],
    tip: "Through the doors, between the arms.",
  },
  {
    name: "Bascom Hill",
    par: 3,
    edge: [
      [-2, -1],
      [2, -1],
      [2, 13.4],
      [-2, 13.4],
    ],
    tee: [0, 0],
    cup: [0, 11.6],
    hills: [[[-2, 3, 2, 9], 0, -2.3]],
    decor: [
      ...[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((x) =>
        box(x, 14.4, 0.24, 0.24, 1.8, cream),
      ),
      box(0, 14.4, 4, 0.7, 0.4, cream, 1.8),
      box(0, 14.4, 2.6, 0.6, 0.4, stone, 2.2),
      box(-1.6, 12.6, 0.4, 0.4, 0.5, stone),
      box(-1.6, 12.6, 0.3, 0.3, 0.6, 0x5a8a7a, 0.5),
    ],
    tip: "It rolls back. Give it more than you think.",
  },
  {
    name: "Frozen Mendota",
    par: 3,
    edge: [
      [-3, -1],
      [3, -1],
      [3, 11],
      [-3, 11],
    ],
    tee: [-2, 0],
    cup: [2, 9.6],
    slick: true,
    bumps: [
      [0, 4.6, 0.55],
      [-1.6, 7.4, 0.4],
      [1.7, 6.3, 0.4],
    ],
    decor: [
      box(0, 4.6, 0.9, 0.9, 0.9, red),
      box(0, 4.6, 1, 1, 0.14, cream, 0.9),
      box(-1.6, 7.4, 0.5, 0.5, 0.7, 0x6a4632),
      box(1.7, 6.3, 0.5, 0.5, 0.7, 0x6a4632),
    ],
    tip: "Ice. A tap goes a long way.",
  },
  {
    name: "The 80 bus",
    par: 3,
    edge: [
      [-2.2, -1],
      [2.2, -1],
      [2.2, 13],
      [-2.2, 13],
    ],
    tee: [0, 0],
    cup: [-1, 11.6],
    slide: [
      { at: [0, 4.4], half: 0.95, swing: 1.25, speed: 1.3, ink: red },
      { at: [0, 8.2], half: 0.95, swing: 1.25, speed: -1.7, ink: 0x26407c },
    ],
    tip: "It’s never on time, so watch it for a bit.",
  },
  {
    name: "The Terrace",
    par: 4,
    edge: [
      [-3.4, -1],
      [-0.6, -1],
      [-0.6, 7],
      [0.6, 7],
      [0.6, -1],
      [3.4, -1],
      [3.4, 10],
      [-3.4, 10],
    ],
    tee: [-2, 0],
    cup: [2, 0.4],
    bumps: [
      [-2.2, 4.4, 0.34],
      [0, 8.6, 0.34],
      [2.2, 5.4, 0.34],
      [1.4, 3.4, 0.34],
    ],
    sand: [[-3.4, 8.4, -1.6, 10]],
    decor: [
      [-2.2, 4.4, gold],
      [0, 8.6, 0xff7a3a],
      [2.2, 5.4, 0x5aa84f],
      [1.4, 3.4, gold],
    ].flatMap(([x, z, ink]): Bit[] => [
      box(x, z, 0.6, 0.6, 0.08, ink, 0.4, 0.4),
      box(x, z + 0.28, 0.6, 0.07, 0.7, ink, 0.45, 0.4),
      box(x, z, 0.1, 0.1, 0.4, ink),
    ]),
    tip: "Out, round the end, and back past the chairs.",
  },
  {
    name: "Camp Randall",
    par: 4,
    edge: [
      [-1.4, -1],
      [1.4, -1],
      [1.4, 4],
      [4, 6.4],
      [4, 12],
      [1.8, 14.4],
      [-1.8, 14.4],
      [-4, 12],
      [-4, 6.4],
      [-1.4, 4],
    ],
    tee: [0, 0],
    cup: [0, 10.2],
    // A bowl: everything runs to the middle, and past it.
    hills: [
      [[-4, 6, -1.4, 13], 1.1, 0],
      [[1.4, 6, 4, 13], -1.1, 0],
      [[-1.4, 11.6, 1.4, 14.4], 0, -1.1],
    ],
    spin: [{ at: [0, 7.6], long: 1.5, speed: -1.1, arms: 2, ink: red }],
    decor: [
      ...[-1, 1].flatMap((s) => [
        box(s * 4.9, 9.2, 1.4, 6, 1.2, red),
        box(s * 5.7, 9.2, 1.4, 6.4, 2.1, 0xa81a30),
      ]),
      box(0, 15.4, 4.4, 1.2, 1.5, red),
      box(-0.8, 15, 0.12, 0.12, 2.8, gold, 0, 0.6),
      box(0.8, 15, 0.12, 0.12, 2.8, gold, 0, 0.6),
      box(0, 15, 1.7, 0.12, 0.12, gold, 1.2, 0.6),
    ],
    tip: "Into the bowl, and it finds its own way down.",
  },
]
export const within = (edge: P2[], x: number, z: number) => {
  let is = false
  for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
    const [a, b] = edge[i],
      [c, d] = edge[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) is = !is
  }
  return is
}
const inRect = ([a, b, c, d]: Rect, x: number, z: number) =>
  x > a && x < c && z > b && z < d
export type Ball = { x: number; z: number; vx: number; vz: number }
// One step of a rolling ball on a hole at a given moment. Says what it hit.
export function roll(
  h: Hole,
  b: Ball,
  dt: number,
  time: number,
): "" | "wall" | "water" | "cup" | "arm" {
  let hit: "" | "wall" | "arm" = ""
  const v = hypot(b.vx, b.vz)
  let gx = 0,
    gz = 0
  for (const [r, a, c] of h.hills ?? [])
    if (inRect(r, b.x, b.z)) {
      gx += a
      gz += c
    }
  const rough = (h.sand ?? []).some((r) => inRect(r, b.x, b.z))
      ? 5.5
      : h.slick || twisted("slick")
        ? 0.34
        : 1.25 - edge(0.5),
    slow = max(
      0,
      1 - ((rough + v * (h.slick ? 0.06 : 0.22)) * dt) / max(v, 0.01),
    )
  b.vx = b.vx * slow + gx * dt
  b.vz = b.vz * slow + gz * dt
  b.x += b.vx * dt
  b.z += b.vz * dt
  const lines: [P2, P2][] = h.edge.map((p, i) => [
    p,
    h.edge[(i + 1) % h.edge.length],
  ])
  const bounce = ([a, b_]: [P2, P2], keep = 0.72) => {
    const dx = b_[0] - a[0],
      dz = b_[1] - a[1],
      t = clamp(((b.x - a[0]) * dx + (b.z - a[1]) * dz) / (dx * dx + dz * dz)),
      nx = b.x - a[0] - dx * t,
      nz = b.z - a[1] - dz * t,
      l = hypot(nx, nz)
    if (l > R || l < 1e-6) return false
    b.x += (nx / l) * (R - l)
    b.z += (nz / l) * (R - l)
    const into = (b.vx * nx + b.vz * nz) / l
    if (into < 0) {
      b.vx -= (nx / l) * into * (1 + keep)
      b.vz -= (nz / l) * into * (1 + keep)
      return into < -0.25
    }
    return false
  }
  for (const l of lines) if (bounce(l)) hit = "wall"
  for (const l of h.walls ?? []) if (bounce(l)) hit = "wall"
  for (const [x, z, r] of h.bumps ?? []) {
    const dx = b.x - x,
      dz = b.z - z,
      l = hypot(dx, dz)
    if (l < r + R && l > 0) {
      b.x = x + (dx / l) * (r + R)
      b.z = z + (dz / l) * (r + R)
      const into = (b.vx * dx + b.vz * dz) / l
      if (into < 0) {
        b.vx -= (dx / l) * into * 1.85
        b.vz -= (dz / l) * into * 1.85
        hit = "wall"
      }
    }
  }
  for (const s of h.spin ?? [])
    for (let i = 0; i < s.arms; i++) {
      const a = time * s.speed + (i / s.arms) * PI * 2,
        end: P2 = [s.at[0] + sin(a) * s.long, s.at[1] + cos(a) * s.long]
      if (bounce([s.at, end], 0.6)) {
        // And a push, the way the arm is going.
        b.vx += cos(a) * s.speed * 0.9
        b.vz -= sin(a) * s.speed * 0.9
        hit = "arm"
      }
    }
  for (const s of h.slide ?? []) {
    const cx = s.at[0] + sin(time * s.speed) * s.swing
    for (const z of [s.at[1] - 0.45, s.at[1] + 0.45])
      if (
        bounce(
          [
            [cx - s.half, z],
            [cx + s.half, z],
          ],
          0.6,
        )
      )
        hit = "arm"
    for (const x of [cx - s.half, cx + s.half])
      if (
        bounce(
          [
            [x, s.at[1] - 0.45],
            [x, s.at[1] + 0.45],
          ],
          0.6,
        )
      ) {
        b.vx += cos(time * s.speed) * s.speed * s.swing * 0.8
        hit = "arm"
      }
  }
  if ((h.water ?? []).some((r) => inRect(r, b.x, b.z))) return "water"
  const dx = h.cup[0] - b.x,
    dz = h.cup[1] - b.z,
    far = hypot(dx, dz),
    now = hypot(b.vx, b.vz)
  if (far < CUP) {
    // Slow enough and it drops. Too quick and it only feels the edge.
    if (now < 3.1) return "cup"
    b.vx += (dx / far) * 9 * dt
    b.vz += (dz / far) * 9 * dt
  }
  return hit
}
export const HIT = 9.5
export function minigolf(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(50),
    // Level, on trestles, so the ground under it doesn't matter.
    Y =
      max(
        ...[-6, 0, 6].flatMap((a) =>
          [-8, 0, 8].map((b) => e.height(LAWN[0] + a, LAWN[1] + b)),
        ),
      ) + 0.72,
    X = (x: number) => LAWN[0] + x,
    // Away from the tee is toward the lake.
    Z = (z: number) => LAWN[1] + 7 - z,
    me = kit.figure(w.body),
    club = kit.make([
      [0, 0, 0, 0.06, 1.05, 0.06, 0xcfd2e4, 0.3],
      [0, -0.02, 0.1, 0.09, 0.12, 0.36, gold, 0.4],
    ]),
    ball = kit.make(round(R, 0xffffff)),
    dots = kit.keep(dust(e, 80, 90)),
    p = posed(0.86)
  e.empty([LAWN[0] - 16, LAWN[0] + 16, LAWN[1] - 18, LAWN[1] + 18])
  let deck: Prop | null = null,
    arms: { prop: Prop; s: Spinner }[] = [],
    buses: { prop: Prop; s: Slider }[] = [],
    n = 0,
    phase: "aim" | "power" | "roll" | "in" | "over" = "aim",
    t = 0,
    strokes = 0,
    total = 0,
    par = 0,
    score = 0,
    aces = 0,
    a = 0,
    power = 0,
    still = 0,
    safe: P2 = [0, 0],
    swing = 9,
    wet = 0,
    drop_ = 0
  const b: Ball = { x: 0, z: 0, vx: 0, vz: 0 }
  const hole = () => course[n]
  const lay = () => {
    const h = hole(),
      bits: Bit[] = []
    deck?.drop()
    arms.forEach((q) => q.prop.drop())
    buses.forEach((q) => q.prop.drop())
    const xs = h.edge.map((q) => q[0]),
      zs = h.edge.map((q) => q[1])
    for (let x = min(...xs); x < max(...xs); x += CELL)
      for (let z = min(...zs); z < max(...zs); z += CELL) {
        const cx = x + CELL / 2,
          cz = z + CELL / 2
        if (![0, 0.24].some((q) => within(h.edge, cx + (cx < 0 ? q : -q), cz)))
          continue
        const water = (h.water ?? []).some((r) => inRect(r, cx, cz)),
          soft = (h.sand ?? []).some((r) => inRect(r, cx, cz)),
          odd = (floor(x / CELL + 99) + floor(z / CELL + 99)) % 2,
          slope = (h.hills ?? []).find(([r]) => inRect(r, cx, cz))
        bits.push([
          cx,
          water ? -0.34 : -0.3,
          -cz,
          CELL + 0.01,
          water ? 0.2 : 0.3,
          CELL + 0.01,
          water
            ? odd
              ? 0x3a8ad0
              : 0x4a9ae0
            : soft
              ? 0xe0c890
              : h.slick
                ? odd
                  ? 0xd8ecf8
                  : 0xc4e0f0
                : slope
                  ? odd
                    ? 0x5ab868
                    : 0x68c878
                  : odd
                    ? 0x3f9a5a
                    : 0x48a864,
          water ? 0.35 : 0.12,
        ])
      }
    const wall = (p0: P2, p1: P2, ink: number, high = 0.3) => {
      const dx = p1[0] - p0[0],
        dz = p1[1] - p0[1],
        l = hypot(dx, dz)
      bits.push([
        (p0[0] + p1[0]) / 2,
        -0.3,
        -(p0[1] + p1[1]) / 2,
        l + 0.2,
        0.3 + high,
        0.2,
        ink,
        0.1,
        atan2(-dz, dx),
      ])
    }
    h.edge.forEach((q, i) =>
      wall(q, h.edge[(i + 1) % h.edge.length], i % 2 ? 0xa86a40 : 0xb87848),
    )
    h.walls?.forEach(([q, r]) => wall(q, r, cream, 0.5))
    // Which way a slope runs, painted on it.
    for (const [[x0, z0, x1, z1], gx, gz] of h.hills ?? [])
      for (let i = 1; i < 4; i++)
        bits.push([
          (x0 + x1) / 2 + (gx ? 0 : 0),
          0.005,
          -(z0 + ((z1 - z0) * i) / 4),
          gx ? 0.7 : 0.16,
          0.02,
          gz ? 0.7 : 0.16,
          0xfff6ec,
          0.4,
        ])
    // The cup, its flag, and a mat to start from.
    bits.push(
      [h.cup[0], -0.02, -h.cup[1], CUP * 1.7, 0.03, CUP * 1.7, 0x17102d],
      [h.tee[0], 0.004, -h.tee[1], 0.9, 0.02, 0.7, 0x2f74c0, 0.2],
      ...(h.decor ?? []).map((q): Bit => {
        const c = [...q] as unknown as Bit
        c[2] = -c[2]
        return c
      }),
    )
    for (const [x, z] of [
      [min(...xs), min(...zs)],
      [max(...xs), min(...zs)],
      [min(...xs), max(...zs)],
      [max(...xs), max(...zs)],
    ])
      bits.push([x, -1.2, -z, 0.24, 1, 0.24, 0x6a4632])
    deck = kit.make(bits)
    deck.at(X(0), Y, Z(0))
    arms = (h.spin ?? []).map((s) => ({
      s,
      prop: kit.make([
        ...Array.from({ length: s.arms }, (_, i): Bit => {
          const q = (i / s.arms) * PI * 2
          return [
            sin(q) * s.long * 0.5,
            0.06,
            cos(q) * s.long * 0.5,
            0.16,
            0.24,
            s.long,
            i % 2 ? cream : s.ink,
            0.4,
            -q,
          ]
        }),
        [0, 0, 0, 0.3, 0.5, 0.3, 0x2a2440],
      ]),
    }))
    buses = (h.slide ?? []).map((s) => ({
      s,
      prop: kit.make([
        [0, 0.12, 0, s.half * 2, 0.62, 0.86, s.ink, 0.2],
        [0, 0.42, 0, s.half * 2 + 0.02, 0.22, 0.88, 0x8fb0e0, 0.3],
        [0, 0.74, 0, s.half * 2 - 0.1, 0.06, 0.8, cream],
        ...[-0.6, 0.6].map((x): Bit => [
          x * s.half,
          0,
          0,
          0.26,
          0.24,
          0.9,
          0x17102d,
        ]),
      ]),
    }))
  }
  const start = () => {
    const h = hole()
    lay()
    b.x = h.tee[0]
    b.z = h.tee[1]
    b.vx = b.vz = 0
    safe = [b.x, b.z]
    a = atan2(h.cup[0] - b.x, h.cup[1] - b.z)
    // Nobody wants to start out aimed at a wall.
    if (n === 1 || n === 7) a = 0
    strokes = 0
    phase = "aim"
    t = 0
    drop_ = 0
    w.shout(`${n + 1}. ${h.name}`)
  }
  start()
  const holed = () => {
    const h = hole(),
      d = strokes - h.par
    phase = "in"
    t = 0
    total += strokes
    par += h.par
    if (strokes === 1) aces++
    const got = strokes === 1 ? 60 : max(5, 30 - d * 10)
    score += got
    w.shout(
      `${strokes === 1 ? "Hole in one" : d < -1 ? "Eagle" : d < 0 ? "Birdie" : d === 0 ? "Par" : d === 1 ? "Bogey" : `${d} over`} +${got}`,
      d > 1,
    )
    w.sound(d < 1 ? "roar" : "coin")
    if (d < 1) cheer(dots, X(h.cup[0]), Y + 1, Z(h.cup[1]), 40)
  }
  return {
    frame(dt, time) {
      const h = hole()
      t += dt
      swing += dt
      if (phase === "aim") {
        a += k.x * dt * 1.5 + k.dx * 2.4
        if (k.hits && t > 0.2) {
          phase = "power"
          t = 0
          power = 0
        }
      }
      if (phase === "power") {
        a += k.x * dt * 0.5
        const q = (t / 1.3) % 2
        power = q < 1 ? q : 2 - q
        if (k.lets && t > 0.06) {
          const v = 0.7 + power * power * HIT
          b.vx = sin(a) * v
          b.vz = cos(a) * v
          strokes++
          swing = 0
          safe = [b.x, b.z]
          phase = "roll"
          t = still = 0
          w.sound("tick")
        }
      }
      if (phase === "roll") {
        const steps = 8
        for (let i = 0; i < steps && phase === "roll"; i++) {
          const hit = roll(h, b, dt / steps, time - dt + (dt * i) / steps)
          if (hit === "wall") w.sound("tap")
          else if (hit === "arm") w.sound("thud")
          else if (hit === "cup") holed()
          else if (hit === "water") {
            w.sound("splash")
            w.shout("In the lake. One more stroke", true)
            strokes++
            wet = 1
            for (let j = 0; j < 14; j++)
              dots.add(
                X(b.x),
                Y,
                Z(b.z),
                any(-2, 2),
                any(2, 4),
                any(-2, 2),
                0x8fd8f0,
                0.1,
                0.7,
              )
            b.x = safe[0]
            b.z = safe[1]
            b.vx = b.vz = 0
          }
        }
        const v = hypot(b.vx, b.vz)
        still = v < 0.09 ? still + dt : 0
        if (phase === "roll" && (still > 0.25 || t > 14)) {
          b.vx = b.vz = 0
          if (strokes >= 8) {
            w.shout("Eight’s plenty. Next hole")
            holed()
          } else {
            phase = "aim"
            t = 0
            const to = atan2(h.cup[0] - b.x, h.cup[1] - b.z)
            // Faces the hole again, unless there's a corner in the way.
            if (within(h.edge, (b.x + h.cup[0]) / 2, (b.z + h.cup[1]) / 2))
              a = to
          }
        }
      }
      if (phase === "in" && t > 2.3) {
        if (n === course.length - 1) {
          phase = "over"
          const d = total - par
          w.done({
            score,
            text:
              d < -3
                ? "They’re naming the windmill after you, and there isn’t even a windmill."
                : d <= 0
                  ? "Under control, which is more than most people can say."
                  : d < 8
                    ? "Respectable. The bus gets everybody."
                    : "A scenic round.",
            rows: [
              ["Strokes", String(total)],
              ["Against par", d === 0 ? "Even" : d > 0 ? "+" + d : String(d)],
              ["Holes in one", String(aces)],
            ],
          })
        } else {
          n++
          start()
        }
      }
      wet = max(0, wet - dt)
      // ------------------------------------------------------------- drawing
      const q = hole(),
        bx = X(b.x),
        bz = Z(b.z)
      for (const { prop, s } of arms)
        prop.at(X(s.at[0]), Y, Z(s.at[1]), PI - time * s.speed)
      for (const { prop, s } of buses)
        prop.at(X(s.at[0] + sin(time * s.speed) * s.swing), Y, Z(s.at[1]))
      drop_ = phase === "in" ? min(1, drop_ + dt * 5) : 0
      ball.at(
        phase === "in" ? X(q.cup[0]) : bx,
        Y + R - drop_ * 0.3,
        phase === "in" ? Z(q.cup[1]) : bz,
        time * 2,
        t * 8 * min(1, hypot(b.vx, b.vz)),
      )
      const hand = phase === "aim" || phase === "power" || swing < 0.5,
        face = atan2(sin(a), -cos(a)),
        ax = X(safe[0]),
        az = Z(safe[1]),
        px = hand ? (swing < 0.5 ? ax : bx) : ax,
        pz = hand ? (swing < 0.5 ? az : bz) : az,
        // Beside the ball, side on to the line.
        sx = px - cos(face) * -0.62,
        sz = pz + sin(face) * -0.62
      stride(p, 0, 0, time)
      p.x = sx
      p.y = Y
      p.z = sz
      p.yaw = face + PI / 2
      p.pitch = 0.3
      p.floor = Y
      const back = phase === "power" ? power * 0.9 : swing < 0.22 ? -0.7 : 0
      p.swing[2] = p.swing[3] = 0.75
      p.side[2] = 0.3 - back * 0.5
      p.side[3] = -0.3 - back * 0.5
      if (phase === "in" && t < 1.6 && strokes <= q.par) {
        p.swing[2] = p.swing[3] = 2.8
        p.pitch = 0
      }
      me.pose(p)
      club.at(
        px - sin(face) * (0.16 + back * 0.5),
        Y + 0.04 + abs(back) * 0.12,
        pz - cos(face) * (0.16 + back * 0.5),
        face + PI / 2,
        0,
        back * 0.8,
      )
      dots.draw(dt, -1e9, (put) => {
        // The flag, which leans out of the way as the ball gets there.
        for (let i = 0; i < 9; i++)
          put(X(q.cup[0]), Y + i * 0.2, Z(q.cup[1]), 0.07, 0xfff6ec, 0.7)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 3; j++)
            put(
              X(q.cup[0]) + 0.1 + i * 0.13,
              Y + 1.36 + j * 0.13 + sin(time * 5 + i) * 0.02,
              Z(q.cup[1]),
              0.13,
              red,
              0.8,
            )
        if (phase !== "aim" && phase !== "power") return
        // The line, bounced off whatever it meets.
        const g: Ball = { x: b.x, z: b.z, vx: sin(a) * 5.2, vz: cos(a) * 5.2 }
        const still_ = {
          ...q,
          hills: [],
          slick: true,
          spin: [],
          slide: [],
          water: [],
        }
        for (let i = 0; i < 34; i++) {
          for (let j = 0; j < 3; j++)
            if (roll(still_, g, 0.016, 0) === "cup") return
          put(
            X(g.x),
            Y + 0.06,
            Z(g.z),
            0.09 - i * 0.0016,
            phase === "power" ? 0xffd04a : 0xffffff,
            1,
          )
        }
      })
      const tall = k.aspect < 1,
        free = phase === "roll" || phase === "in",
        cx = phase === "in" ? X(q.cup[0]) : bx,
        cz = phase === "in" ? Z(q.cup[1]) : bz,
        way = free ? atan2(X(q.cup[0]) - ax, Z(q.cup[1]) - az) : face,
        r = tall ? 7.4 : 5.6
      aim(
        f,
        cx - sin(way) * r + (free ? 0 : 0.5 * cos(way)),
        Y + (tall ? 5.4 : 3.9),
        cz - cos(way) * r,
        cx + sin(way) * 3.2,
        Y - 0.2,
        cz + cos(way) * 3.2,
        1 - exp(-dt * (free ? 2.6 : 5)),
      )
      const vs = total - par
      f.big = `${n + 1}/9`
      f.small = `Par ${q.par} · Stroke ${strokes + (phase === "aim" || phase === "power" ? 1 : 0)}${n ? ` · ${vs === 0 ? "Even" : vs > 0 ? "+" + vs : vs}` : ""}${strokes ? "" : " · " + q.tip}`
      f.bar = phase === "power" ? power : -1
      f.lo = 0
      f.hi = 1
      f.main = phase === "aim" ? "Hold" : phase === "power" ? "Let go" : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
