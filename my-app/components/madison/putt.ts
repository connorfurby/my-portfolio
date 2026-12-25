import { edge, twisted } from "./ladder"
import type { Bit, Prop } from "./engine"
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
  type P2,
  type Sport,
} from "./play"
import {
  courses,
  sets,
  type Hole,
  type Rect,
  type Slider,
  type Spinner,
} from "./fairway"

// Mini golf. The ball rolls, climbs, flies off ramps, goes down pipes and gets
// hit by things; the holes themselves are in fairway.ts.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, floor } = Math
export const LAWN: P2 = [-2738, -264]
const R = 0.13,
  CUP = 0.3,
  CELL = 0.6,
  G = 9.8
const gold = 0xffd04a,
  cream = 0xf0e8dc,
  red = 0xc5203a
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
// How high the felt is.
export function lie(h: Hole, x: number, z: number) {
  let y = 0
  for (const [r, a, b, way] of h.land ?? [])
    if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3])
      y =
        a +
        (b - a) *
          (way === "z"
            ? (z - r[1]) / (r[3] - r[1])
            : (x - r[0]) / (r[2] - r[0]))
  for (const [cx, cz, r, high, top] of h.cones ?? [])
    y += high * clamp((r - hypot(x - cx, z - cz)) / (r - top))
  return y
}
// Whether a door is up out of the way.
export const ajar = (d: NonNullable<Hole["doors"]>[0], time: number) =>
  (((time / d.every + (d.from ?? 0)) % 1) + 1) % 1 < d.open
export type Ball = {
  x: number
  z: number
  vx: number
  vz: number
  // How high it is, how fast that is changing, and how long it is in a pipe.
  y?: number
  vy?: number
  gone?: number
  pipe?: number
  // How long it has been dithering at the foot of something.
  slow?: number
}
export type Hit =
  "" | "wall" | "water" | "cup" | "arm" | "kick" | "pipe" | "out" | "hop"
// One step of a rolling ball on a hole at a given moment. Says what it hit.
export function roll(h: Hole, b: Ball, dt: number, time: number): Hit {
  let hit: Hit = ""
  b.vy ??= 0
  if (b.gone) {
    b.gone = max(0, b.gone - dt)
    const p = h.pipes![b.pipe!]
    b.x = p.to[0]
    b.z = p.to[1]
    b.y = lie(h, b.x, b.z)
    if (b.gone) return ""
    b.vx = sin(p.way) * p.speed
    b.vz = cos(p.way) * p.speed
    return "pipe"
  }
  const here = lie(h, b.x, b.z)
  b.y ??= here
  const up = b.y > here + 0.025,
    v = hypot(b.vx, b.vz)
  if (!up) {
    if (b.vy < -1.1) {
      // Down, and up again a bit.
      b.vy *= -0.34
      b.y = here + 0.03
      return "hop"
    }
    b.vy = 0
    let gx = 0,
      gz = 0
    for (const [r, a, c] of h.hills ?? [])
      if (inRect(r, b.x, b.z)) {
        gx += a
        gz += c
      }
    // Downhill, if there is one.
    if (h.land || h.cones) {
      const s = 0.06,
        dx = lie(h, b.x + s, b.z) - lie(h, b.x - s, b.z),
        dz = lie(h, b.x, b.z + s) - lie(h, b.x, b.z - s)
      if (abs(dx) < 0.09) gx -= (dx / (2 * s)) * G * 0.62
      if (abs(dz) < 0.09) gz -= (dz / (2 * s)) * G * 0.62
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
    for (const [r, a] of h.boost ?? [])
      if (inRect(r, b.x, b.z)) {
        const now = b.vx * sin(a) + b.vz * cos(a)
        if (now < 7.5) {
          b.vx += sin(a) * 26 * dt
          b.vz += cos(a) * 26 * dt
        }
        // And straightened up a little.
        const off = b.vx * cos(a) - b.vz * sin(a)
        b.vx -= cos(a) * off * 5 * dt
        b.vz += sin(a) * off * 5 * dt
      }
  }
  b.slow = v < 0.5 && !up ? (b.slow ?? 0) + dt : 0
  if (b.slow > 1.4) b.vx = b.vz = 0
  const px = b.x,
    pz = b.z
  b.x += b.vx * dt
  b.z += b.vz * dt
  let next = lie(h, b.x, b.z)
  // A step up is a wall, unless it is already over it.
  if (next > b.y + 0.1) {
    if (lie(h, b.x, pz) > b.y + 0.1) b.vx *= -0.6
    if (lie(h, px, b.z) > b.y + 0.1) b.vz *= -0.6
    b.x = px
    b.z = pz
    next = here
    hit = "wall"
  }
  if (up) {
    b.vy -= G * dt
    b.y += b.vy * dt
    if (b.y <= next) {
      b.y = next
      if (b.vy < -1.1) {
        b.vy *= -0.34
        b.y = next + 0.03
        hit = "hop"
      } else b.vy = 0
    }
  } else if (next < b.y - 0.012 && v > 0.6 && (here - next) / dt > 0) {
    // Over the lip of something: whatever it was climbing at, it leaves at.
    const was = (here - lie(h, px - b.vx * dt, pz - b.vz * dt)) / dt,
      fall = (next - here) / dt
    if (was - fall > 0.55) {
      b.vy = max(0, was)
      b.y = here + 0.03
    } else b.y = next
  } else b.y = next
  const over = b.y - next
  if (over < 0.42) {
    const bounce = ([a, b_]: [P2, P2], keep = 0.72) => {
      const dx = b_[0] - a[0],
        dz = b_[1] - a[1],
        t = clamp(
          ((b.x - a[0]) * dx + (b.z - a[1]) * dz) / (dx * dx + dz * dz),
        ),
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
    const e = h.edge
    for (let i = 0; i < e.length; i++)
      if (bounce([e[i], e[(i + 1) % e.length]])) hit = "wall"
    for (const l of h.walls ?? []) if (bounce(l)) hit = "wall"
    for (const d of h.doors ?? [])
      if (
        !ajar(d, time) &&
        bounce([
          [d.at[0] - d.half, d.at[1]],
          [d.at[0] + d.half, d.at[1]],
        ])
      )
        hit = "arm"
    const post = (x: number, z: number, r: number, keep: number, least = 0) => {
      const dx = b.x - x,
        dz = b.z - z,
        l = hypot(dx, dz)
      if (l >= r + R || l <= 0) return false
      b.x = x + (dx / l) * (r + R)
      b.z = z + (dz / l) * (r + R)
      const into = (b.vx * dx + b.vz * dz) / l
      if (into >= 0) return false
      const out = max(least, -into * keep)
      b.vx += (dx / l) * (out - into)
      b.vz += (dz / l) * (out - into)
      return true
    }
    for (const [x, z, r] of h.bumps ?? []) if (post(x, z, r, 0.85)) hit = "wall"
    for (const [x, z, r] of h.kicks ?? [])
      if (post(x, z, r, 0.9, 3.6)) hit = "kick"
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
  }
  if (!within(h.edge, b.x, b.z)) {
    // Squeezed into a corner is one thing. Gone over the side is another.
    if (over > 0.2) return "out"
    b.x = px
    b.z = pz
    b.vx *= -0.4
    b.vz *= -0.4
  }
  if (over < 0.06) {
    if ((h.water ?? []).some((r) => inRect(r, b.x, b.z))) return "water"
    for (let i = 0; i < (h.pipes?.length ?? 0); i++) {
      const p = h.pipes![i]
      if (hypot(p.from[0] - b.x, p.from[1] - b.z) < 0.36) {
        b.gone = 0.75
        b.pipe = i
        return "pipe"
      }
    }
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
  }
  return hit
}
export const HIT = 9.5
export function minigolf(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(50),
    which: keyof typeof courses =
      w.turf === "isthmus" || w.turf === "barge" ? w.turf : "near",
    course = courses[which],
    [LX, LZ] = w.spot ?? LAWN,
    // Level, on trestles, so the ground under it doesn't matter.
    Y =
      max(
        which === "barge" ? 0.5 : -99,
        ...[-6, 0, 6].flatMap((a) =>
          [-8, 0, 8].map((b) => e.height(LX + a, LZ + b)),
        ),
      ) + 0.72,
    X = (x: number) => LX + x,
    // Away from the tee is toward the lake.
    Z = (z: number) => LZ + 7 - z,
    me = kit.figure(w.body),
    club = kit.make([
      [0, 0, 0, 0.06, 1.05, 0.06, 0xcfd2e4, 0.3],
      [0, -0.02, 0.1, 0.09, 0.12, 0.36, gold, 0.4],
    ]),
    ball = kit.make(round(R, 0xffffff)),
    shade = kit.make([[0, 0, 0, R * 1.9, 0.012, R * 1.9, 0x1c3a2c]]),
    dots = kit.keep(dust(e, 170, 130)),
    p = posed(0.86),
    // Things on the course hurry up with the level.
    pace = 0.85 + edge(0.45)
  if (which === "barge") {
    // Something for it all to stand on.
    const deck: Bit[] = [[0, -0.5, 0, 17, 1.02, 26, 0x6a4a38]]
    for (let i = 0; i < 26; i++)
      deck.push([
        0,
        0.5,
        -12.5 + i,
        16.8,
        0.06,
        0.94,
        i % 2 ? 0x9a7250 : 0x8a6446,
      ])
    for (const q of [-1, 1])
      for (let i = 0; i < 9; i++)
        deck.push(
          [q * 8.2, 0.5, -12 + i * 3, 0.24, 1.1, 0.24, 0x5a3e2e],
          [
            q * 8.2,
            1.62,
            -12 + i * 3,
            0.5,
            0.5,
            0.5,
            [red, gold, 0x7addd6][i % 3],
            0.8,
          ],
        )
    kit.make(deck).at(LX, 0, LZ)
  }
  e.empty([LX - 16, LX + 16, LZ - 18, LZ + 18])
  let deck: Prop | null = null,
    arms: { prop: Prop; s: Spinner }[] = [],
    buses: { prop: Prop; s: Slider }[] = [],
    doors: { prop: Prop; up: number }[] = [],
    kicks: { prop: Prop; hit: number }[] = [],
    n = 0,
    phase: "look" | "aim" | "power" | "roll" | "in" | "over" = "look",
    t = 0,
    clock_ = 0,
    strokes = 0,
    total = 0,
    par = 0,
    score = 0,
    aces = 0,
    a = 0,
    power = 0,
    soft = false,
    still = 0,
    safe: P2 = [0, 0],
    swing = 9,
    drop_ = 0,
    high = 0
  const card: number[] = [],
    b: Ball = { x: 0, z: 0, vx: 0, vz: 0 }
  const hole = () => course[n],
    top = (x: number, z: number) => Y + lie(hole(), x, z)
  const lay = () => {
    const h = hole(),
      bits: Bit[] = []
    deck?.drop()
    ;[...arms, ...buses, ...doors, ...kicks].forEach((q) => q.prop.drop())
    const xs = h.edge.map((q) => q[0]),
      zs = h.edge.map((q) => q[1]),
      size = h.cones ? CELL / 2 : CELL
    high = 0
    for (let x = min(...xs); x < max(...xs) - 0.01; x += size)
      for (let z = min(...zs); z < max(...zs) - 0.01; z += size) {
        const cx = x + size / 2,
          cz = z + size / 2
        if (![0, 0.24].some((q) => within(h.edge, cx + (cx < 0 ? q : -q), cz)))
          continue
        const water = (h.water ?? []).some((r) => inRect(r, cx, cz)),
          soft = (h.sand ?? []).some((r) => inRect(r, cx, cz)),
          odd = (floor(x / CELL + 99) + floor(z / CELL + 99)) % 2,
          slope = (h.hills ?? []).find(([r]) => inRect(r, cx, cz)),
          y = lie(h, cx, cz),
          s = size * 0.48,
          dx = lie(h, cx + s, cz) - lie(h, cx - s, cz),
          dz = lie(h, cx, cz + s) - lie(h, cx, cz - s),
          tilted =
            h.land &&
            (abs(dx) > 0.02 || abs(dz) > 0.02) &&
            abs(dx) + abs(dz) < 0.5,
          across = abs(dx) > abs(dz)
        high = max(high, y)
        bits.push([
          cx,
          water ? -0.34 : -0.3,
          -cz,
          size + 0.01,
          water ? 0.2 : 0.3 + y,
          size + 0.01,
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
                : slope || tilted
                  ? odd
                    ? 0x5ab868
                    : 0x68c878
                  : y > 0.05
                    ? odd
                      ? 0x4aa866
                      : 0x54b670
                    : odd
                      ? 0x3f9a5a
                      : 0x48a864,
          water ? 0.35 : 0.12,
          tilted && across ? PI / 2 : 0,
          tilted ? (across ? dx : -dz) / (s * 2) : 0,
        ])
      }
    const wall = (p0: P2, p1: P2, ink: number, tall = 0.3) => {
      const dx = p1[0] - p0[0],
        dz = p1[1] - p0[1],
        l = hypot(dx, dz),
        many = h.land || h.cones ? max(1, Math.ceil(l / 0.6)) : 1
      for (let i = 0; i < many; i++) {
        const u = (i + 0.5) / many,
          x = p0[0] + dx * u,
          z = p0[1] + dz * u,
          y = max(
            ...[-0.2, 0, 0.2].map((q) =>
              max(
                lie(h, x - (dz / l) * q, z + (dx / l) * q),
                lie(h, x + (dx / l) * q, z + (dz / l) * q),
              ),
            ),
          )
        bits.push([
          x,
          -0.3,
          -z,
          l / many + (many > 1 ? 0.02 : 0.2),
          0.3 + tall + y,
          0.2,
          ink,
          0.1,
          atan2(-dz, dx) * -1,
        ])
      }
    }
    h.edge.forEach((q, i) =>
      wall(q, h.edge[(i + 1) % h.edge.length], i % 2 ? 0xa86a40 : 0xb87848),
    )
    h.walls?.forEach(([q, r]) => wall(q, r, cream, 0.5))
    // Which way a slope runs, painted on it.
    for (const [[x0, z0, x1, z1], gx, gz] of h.hills ?? [])
      for (let i = 1; i < 4; i++)
        for (const j of gx ? [0.25, 0.5, 0.75] : [0.5])
          arrow(
            bits,
            x0 + (x1 - x0) * j,
            z0 + ((z1 - z0) * i) / 4,
            atan2(gx, gz),
            0xfff6ec,
          )
    for (const [[x0, z0, x1, z1], way] of h.boost ?? [])
      for (let i = 1; i < 4; i++)
        arrow(
          bits,
          x0 + (x1 - x0) * (sin(way) ? i / 4 : 0.5),
          z0 + ((z1 - z0) * i) / 4,
          way,
          gold,
          1.5,
        )
    for (const q of h.pipes ?? [])
      for (const [[x, z], out] of [
        [q.from, false],
        [q.to, true],
      ] as const)
        bits.push(
          [x, 0.004, -z, 0.78, 0.02, 0.78, q.ink, 0.5],
          [x, 0.02, -z, 0.52, 0.02, 0.52, out ? 0x4a4660 : 0x17102d],
        )
    // The cup, its flag, and a mat to start from.
    const cup = lie(h, ...h.cup),
      mat = lie(h, ...h.tee)
    bits.push(
      [h.cup[0], cup - 0.02, -h.cup[1], CUP * 1.7, 0.03, CUP * 1.7, 0x17102d],
      [h.tee[0], mat + 0.004, -h.tee[1], 0.9, 0.02, 0.7, 0x2f74c0, 0.2],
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
      prop: kit.make(
        s.bits ?? [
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
        ],
      ),
    }))
    doors = (h.doors ?? []).map((d) => ({
      up: 0,
      prop: kit.make([
        [0, 0, 0, d.half * 2, 0.5, 0.14, d.ink, 0.35],
        ...[-0.5, 0, 0.5].map((q): Bit => [
          q * d.half,
          0.04,
          0,
          0.1,
          0.42,
          0.18,
          0x2a2440,
        ]),
      ]),
    }))
    kicks = (h.kicks ?? []).map(([, , r, ink]) => ({
      hit: 0,
      prop: kit.make([
        [0, 0, 0, r * 1.5, 0.5, r * 2, ink, 0.3],
        [0, 0, 0, r * 2, 0.5, r * 1.5, ink, 0.3],
        [0, 0.5, 0, r * 1.5, 0.08, r * 1.5, 0xfff6ec, 0.7],
        [0, 0.12, 0, r * 2.06, 0.1, r * 1.56, 0xfff6ec, 0.6],
        [0, 0.12, 0, r * 1.56, 0.1, r * 2.06, 0xfff6ec, 0.6],
      ]),
    }))
  }
  const face_ = () => {
    // At the cup, or at the first turn on the way to it.
    const h = hole()
    if (within(h.edge, (b.x + h.cup[0]) / 2, (b.z + h.cup[1]) / 2))
      a = atan2(h.cup[0] - b.x, h.cup[1] - b.z)
    else a = 0
  }
  const start = () => {
    const h = hole()
    lay()
    b.x = h.tee[0]
    b.z = h.tee[1]
    b.vx = b.vz = b.vy = 0
    b.y = lie(h, b.x, b.z)
    b.gone = 0
    safe = [b.x, b.z]
    a = 0
    // Nobody wants to start out aimed at a wall.
    if (!h.walls && !h.kicks && !h.spin) face_()
    strokes = 0
    phase = "look"
    t = 0
    drop_ = 0
    w.shout(`${n + 1}. ${h.name}`)
  }
  start()
  const holed = (gave = false) => {
    const h = hole(),
      d = strokes - h.par
    phase = "in"
    t = 0
    total += strokes
    par += h.par
    card.push(strokes)
    if (strokes === 1 && !gave) aces++
    const got = gave
      ? 0
      : strokes === 1
        ? 40
        : d <= -2
          ? 28
          : d < 0
            ? 20
            : d === 0
              ? 12
              : d === 1
                ? 6
                : 2
    score += got
    if (gave) w.shout("Eight’s plenty. Next hole", true)
    else
      w.shout(
        `${strokes === 1 ? "Hole in one" : d < -1 ? "Eagle" : d < 0 ? "Birdie" : d === 0 ? "Par" : d === 1 ? "Bogey" : `${d} over`} +${got}`,
        d > 1,
      )
    w.sound(gave ? "gasp" : d < 1 ? "roar" : "coin")
    if (d < 1)
      cheer(
        dots,
        X(h.cup[0]),
        top(...h.cup) + 1,
        Z(h.cup[1]),
        strokes === 1 ? 110 : 40,
      )
  }
  return {
    frame(dt, time) {
      const h = hole()
      t += dt
      swing += dt
      // The machinery's own clock. It stops while the course is shown.
      clock_ += dt * pace
      if (phase === "look" && (t > 2.6 || (t > 0.3 && k.hits))) {
        phase = "aim"
        t = 0
      } else if (phase === "aim") {
        a += k.x * dt * 1.5 + k.dx * 2.4
        soft = false
        if ((k.hits || k.hits2) && t > 0.2) {
          phase = "power"
          soft = !!k.hits2
          t = 0
          power = 0
        }
      }
      if (phase === "power") {
        a += k.x * dt * 0.5
        const q = (t / (1.3 - edge(0.3))) % 2
        power = q < 1 ? q : 2 - q
        if (soft ? !k.second && t > 0.05 : k.lets && t > 0.06) {
          const v = 0.7 + power * power * HIT * (soft ? 0.4 : 1)
          b.vx = sin(a) * v
          b.vz = cos(a) * v
          b.slow = 0
          strokes++
          swing = 0
          safe = [b.x, b.z]
          phase = "roll"
          t = still = 0
          w.sound("tick")
        }
      }
      if (phase === "roll") {
        const steps = 10
        for (let i = 0; i < steps && phase === "roll"; i++) {
          const hit = roll(
            h,
            b,
            dt / steps,
            clock_ - (dt - (dt * i) / steps) * pace,
          )
          if (hit === "wall") w.sound("tap")
          else if (hit === "arm") w.sound("thud")
          else if (hit === "hop") w.sound("tap")
          else if (hit === "pipe") w.sound(b.gone ? "swish" : "coin")
          else if (hit === "kick") {
            w.sound("pins")
            let near = 0
            h.kicks!.forEach(([x, z], j) => {
              const [u, v] = h.kicks![near]
              if (hypot(x - b.x, z - b.z) < hypot(u - b.x, v - b.z)) near = j
            })
            kicks[near].hit = 1
          } else if (hit === "cup") holed()
          else if (hit === "water" || hit === "out") {
            w.sound(hit === "water" ? "splash" : "gasp")
            w.shout(
              hit === "water"
                ? "In the lake. One more stroke"
                : "Over the side. One more stroke",
              true,
            )
            strokes++
            for (let j = 0; j < 16; j++)
              dots.add(
                X(b.x),
                Y,
                Z(b.z),
                any(-2, 2),
                any(2, 4.4),
                any(-2, 2),
                hit === "water" ? 0x8fd8f0 : 0xfff6ec,
                0.1,
                0.7,
              )
            b.x = safe[0]
            b.z = safe[1]
            b.vx = b.vz = b.vy = 0
            b.y = lie(h, b.x, b.z)
          }
        }
        const v = hypot(b.vx, b.vz)
        still = v < 0.09 && !b.gone && !b.vy ? still + dt : 0
        if (phase === "roll" && (still > 0.25 || t > 16)) {
          b.vx = b.vz = 0
          if (strokes >= 8) holed(true)
          else {
            phase = "aim"
            t = 0
            face_()
          }
        }
      }
      if (phase === "in" && t > 2.3) {
        if (n === course.length - 1) {
          phase = "over"
          const d = total - par,
            word = (s: number, i: number) => {
              const q = s - course[i].par
              return `${s}${q ? ` (${q > 0 ? "+" + q : q})` : ""}`
            }
          w.done({
            score,
            text:
              d < -5
                ? "They’re naming the windmill after you."
                : d <= 0
                  ? "Under control, which is more than most people can say."
                  : d < 8
                    ? "Respectable. The bus gets everybody."
                    : "A scenic round.",
            rows: [
              [sets[which], `${total} strokes`],
              ["Against par", d === 0 ? "Even" : d > 0 ? "+" + d : String(d)],
              ["Holes in one", String(aces)],
              ["Out", card.slice(0, 5).map(word).join(", ")],
              [
                "In",
                card
                  .slice(5)
                  .map((s, i) => word(s, i + 5))
                  .join(", "),
              ],
            ],
          })
        } else {
          n++
          start()
        }
      }
      // ------------------------------------------------------------- drawing
      const q = hole(),
        bx = X(b.x),
        bz = Z(b.z),
        by = Y + (b.y ?? 0)
      for (const { prop, s } of arms)
        prop.at(X(s.at[0]), top(...s.at), Z(s.at[1]), PI - clock_ * s.speed)
      for (const { prop, s } of buses) {
        const u = s.at[0] + sin(clock_ * s.speed) * s.swing
        prop.at(X(u), Y, Z(s.at[1]))
      }
      doors.forEach((d, i) => {
        const s = q.doors![i]
        d.up = ease(d.up, ajar(s, clock_) ? 1 : 0, 14, dt)
        d.prop.at(X(s.at[0]), top(...s.at) + d.up * 0.85, Z(s.at[1]))
      })
      kicks.forEach((d, i) => {
        const [x, z] = q.kicks![i]
        d.hit = max(0, d.hit - dt * 4)
        d.prop.at(X(x), top(x, z), Z(z), 0, 0, 0, 1 + d.hit * 0.25)
      })
      drop_ = phase === "in" ? min(1, drop_ + dt * 5) : 0
      const cy = top(...q.cup)
      ball.show(!b.gone)
      ball.at(
        phase === "in" ? X(q.cup[0]) : bx,
        (phase === "in" ? cy : by) + R - drop_ * 0.3,
        phase === "in" ? Z(q.cup[1]) : bz,
        time * 2,
        t * 8 * min(1, hypot(b.vx, b.vz)),
      )
      const floor_ = top(b.x, b.z)
      shade.show(phase === "roll" && by > floor_ + 0.05)
      shade.at(bx, floor_ + 0.012, bz)
      const hand = phase === "aim" || phase === "power" || swing < 0.5,
        face = atan2(sin(a), -cos(a)),
        ax = X(safe[0]),
        az = Z(safe[1]),
        px = hand ? (swing < 0.5 ? ax : bx) : ax,
        pz = hand ? (swing < 0.5 ? az : bz) : az,
        py = top(px - LX, LZ + 7 - pz),
        // Beside the ball, side on to the line.
        sx = px - cos(face) * -0.62,
        sz = pz + sin(face) * -0.62
      stride(p, 0, 0, time)
      p.x = sx
      p.y = p.floor = py
      p.z = sz
      p.yaw = face + PI / 2
      p.pitch = 0.3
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
        py + 0.04 + abs(back) * 0.12,
        pz - cos(face) * (0.16 + back * 0.5),
        face + PI / 2,
        0,
        back * 0.8,
      )
      // A tail, once it is really moving.
      if (phase === "roll" && !b.gone && hypot(b.vx, b.vz) > 3)
        dots.add(bx, by + R, bz, 0, 0, 0, 0xfff6ec, 0.09, 0.3, 0)
      dots.draw(dt, -1e9, (put) => {
        // The flag, which leans out of the way as the ball gets there.
        for (let i = 0; i < 9; i++)
          put(X(q.cup[0]), cy + i * 0.2, Z(q.cup[1]), 0.07, 0xfff6ec, 0.7)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 3; j++)
            put(
              X(q.cup[0]) + 0.1 + i * 0.13,
              cy + 1.36 + j * 0.13 + sin(time * 5 + i) * 0.02,
              Z(q.cup[1]),
              0.13,
              red,
              0.8,
            )
        if (phase !== "aim" && phase !== "power") return
        // Where it would go: as hard as the bar says, or a middling putt. The
        // machinery isn't in it, and the line gets shorter every level.
        const v =
            phase === "power"
              ? 0.7 + power * power * HIT * (soft ? 0.4 : 1)
              : 5.2,
          g: Ball = { x: b.x, z: b.z, vx: sin(a) * v, vz: cos(a) * v },
          still_: Hole = { ...q, spin: [], slide: [], doors: [] },
          many = Math.round(mix(52, 14, edge(1)))
        for (let i = 0; i < many; i++) {
          for (let j = 0; j < 3; j++) {
            const r = roll(still_, g, 0.016, 0)
            if (r === "cup" || r === "water" || r === "out" || g.gone) return
          }
          if (hypot(g.vx, g.vz) < 0.1) return
          put(
            X(g.x),
            Y + (g.y ?? 0) + 0.06,
            Z(g.z),
            0.1 - i * 0.0012,
            phase === "power" ? 0xffd04a : 0xffffff,
            1,
          )
        }
      })
      const tall = k.aspect < 1,
        free = phase === "roll" || phase === "in"
      if (phase === "look") {
        // In over the cup and back to the tee.
        const u = clamp(t / 2.4),
          s = u * u * (3 - 2 * u),
          lx = mix(q.cup[0], q.tee[0], s),
          lz = mix(q.cup[1], q.tee[1], s)
        aim(
          f,
          X(lx) + mix(3.6, 0, s),
          Y + high + mix(3.4, tall ? 5.4 : 4.2, s),
          Z(lz) + mix(4.4, tall ? 7.4 : 5.6, s),
          X(lx),
          Y + 0.2,
          Z(lz) - 1.4,
          t < 0.05 ? 1 : 1 - exp(-dt * 6),
        )
      } else if (phase === "aim" && k.y > 0.4) {
        // W looks down the hole from above.
        const mx = (b.x + q.cup[0]) / 2,
          mz = (b.z + q.cup[1]) / 2
        aim(
          f,
          X(mx),
          Y + (tall ? 17 : 13),
          Z(mz) + 4,
          X(mx),
          Y,
          Z(mz),
          1 - exp(-dt * 6),
        )
      } else {
        const cx = phase === "in" ? X(q.cup[0]) : bx,
          cz = phase === "in" ? Z(q.cup[1]) : bz,
          way = free ? atan2(X(q.cup[0]) - ax, Z(q.cup[1]) - az) : face,
          r = tall ? 7.4 : 5.6,
          y = phase === "in" ? cy : by
        aim(
          f,
          cx - sin(way) * r + (free ? 0 : 0.5 * cos(way)),
          y + (tall ? 5.4 : 3.9),
          cz - cos(way) * r,
          cx + sin(way) * 3.2,
          y - 0.2,
          cz + cos(way) * 3.2,
          1 - exp(-dt * (free ? 2.6 : 5)),
        )
      }
      const vs = total - par,
        shot = phase === "aim" || phase === "power"
      f.big = `Hole ${n + 1}`
      f.small = `Par ${q.par} · Stroke ${strokes + (shot ? 1 : 0)}${n ? ` · ${vs === 0 ? "Even" : vs > 0 ? "+" + vs : vs}` : ""}${strokes ? "" : " · " + q.tip}`
      f.bar = phase === "power" ? power : -1
      f.lo = 0
      f.hi = 1
      f.main =
        phase === "aim" ? "Hold" : phase === "power" && !soft ? "Let go" : ""
      f.second =
        phase === "aim"
          ? "Hold for a tap"
          : phase === "power" && soft
            ? "Let go"
            : ""
      if (phase === "look") f.main = "Skip"
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
// An arrow on the felt: three boards.
function arrow(
  bits: Bit[],
  x: number,
  z: number,
  way: number,
  ink: number,
  s = 1,
) {
  const c = cos(way),
    d = sin(way)
  bits.push([x, 0.005, -z, 0.12 * s, 0.02, 0.55 * s, ink, 0.5, -way])
  for (const q of [-1, 1])
    bits.push([
      x + d * 0.17 * s + c * q * 0.12 * s,
      0.005,
      -(z + c * 0.17 * s - d * q * 0.12 * s),
      0.12 * s,
      0.02,
      0.32 * s,
      ink,
      0.5,
      -way - q * -0.8,
    ])
}
