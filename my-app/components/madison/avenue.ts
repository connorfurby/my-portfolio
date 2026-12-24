// University Avenue from Lake Street to Randall, looking west with traffic.
// Cars run one way, westbound. From south to north: sidewalk, terrace with
// railings, the eastbound contraflow bike lane, a raised median with a yellow
// curb, three westbound lanes, the westbound bike lane, the red-striped bus
// lane, terrace, sidewalk. Offsets are metres from the centre, south positive.
const { sin, cos, max, min, PI, floor, abs, hypot, round } = Math
import { glyphs } from "./glyphs"
import { clad } from "./halls"
type V = [number, number, number]
type P2 = [number, number]
type Height = (x: number, z: number) => number
export const EAST_END = -1080,
  WEST_END = -2070
export const middle = (x: number) => 148.2 + (x + 1855) * 0.0168
export const SLOPE = 0.0168
export const lanes = {
  bus: -6.4,
  bikeWest: -3.2,
  cars: [-0.3, 3.1, 6.6],
  bikeEast: 11.1,
  northWalk: -13.4,
  southWalk: 17,
}
// Cross streets: name, x, and half the width of the opening.
export const crossings: [string, number, number][] = [
  ["Lake", -1081, 6],
  ["Mall", -1208.5, 5],
  ["Park", -1339, 11],
  ["Brooks", -1487, 6],
  ["Mills", -1622, 7],
  ["Charter", -1773, 23],
  ["Orchard", -1890, 6],
  ["Randall", -2020, 8],
]
export const stopsAt = [-1187, -1846]
const level = (height: Height) => (x: number) =>
  max(
    height(x, middle(x)),
    height(x, middle(x) + 14),
    height(x, middle(x) - 12),
  ) + 0.25
export const streetLevel = level
// Signals run on one clock. Westbound cars arrive in platoons on a green wave,
// so each crosswalk is clear for the rest of every cycle.
export const CYCLE = 22,
  PACE = 9,
  GREEN = 0.45
export const phaseAt = (x: number, t: number) => {
  const p = (t - (EAST_END - x) / PACE) / CYCLE
  return [p - floor(p), floor(p)] as const
}

export type Screen = "wide" | "tall"
export type Kit = {
  PLAIN: number
  WINDOWS: number
  LIGHT: number
  PAVE: number
  LIFT: number
  rand: () => number
  height: Height
  place: (x: number, z: number, turn?: number, y?: number) => void
  reset: () => void
  // Something only there on a wide screen, or only on an upright one.
  fit: (screen: Screen, build: () => void) => void
  quad: (
    a: V,
    b: V,
    c: V,
    d: V,
    rgb: number,
    kind?: number,
    glow?: number,
    w?: number,
    h?: number,
    seed?: number,
  ) => void
  box: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    roof?: number,
    kind?: number,
    glow?: number,
  ) => void
  ring: (
    x: number,
    y: number,
    z: number,
    r: number,
    R: number,
    h: number,
    rgb: number,
    cap?: number,
    n?: number,
    kind?: number,
    glow?: number,
  ) => void
  gable: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    alongX: boolean,
    end?: number,
    glow?: number,
    shine?: number,
  ) => void
  hip: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    glow?: number,
  ) => void
  arch: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    dir: number[],
    rgb?: number,
    kind?: number,
    glow?: number,
  ) => void
  letters: (
    text: string,
    x: number,
    y: number,
    z: number,
    px: number,
    rgb: number,
    flat?: number,
    kind?: number,
  ) => void
  tree: (x: number, y: number, z: number, size: number, tile: number) => void
  dome?: (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    rgb: number,
    n: number,
    m: number,
    glow: number,
  ) => void
}
const LAMPS = [0xffdaab, 0xffc49d, 0xffe5aa, 0xfee9bd]
export type Cell = [color: number, kind?: number, glow?: number]
// Shared by every hand-built block.
export function tools(k: Kit) {
  const { quad, rand, PLAIN, LIGHT, PAVE, LIFT, height } = k
  const pick = (a: number[]) => a[floor(rand() * a.length)]
  // A wall split into bays and floors. Runs from a to b, outside on the right
  // of travel reversed, as in box().
  function wall(
    [ax, az]: P2,
    [bx, bz]: P2,
    y0: number,
    y1: number,
    bays: number,
    floors: number,
    cell: (bay: number, floor: number) => Cell,
  ) {
    for (let i = 0; i < bays; i++)
      for (let j = 0; j < floors; j++) {
        const [c, kind = PLAIN, glow = 0.1] = cell(i, j),
          u = i / bays,
          v = (i + 1) / bays,
          b = y0 + ((y1 - y0) * j) / floors,
          t = y0 + ((y1 - y0) * (j + 1)) / floors
        const x0 = ax + (bx - ax) * u,
          z0 = az + (bz - az) * u,
          x1 = ax + (bx - ax) * v,
          z1 = az + (bz - az) * v
        quad([x0, b, z0], [x1, b, z1], [x1, t, z1], [x0, t, z0], c, kind, glow)
      }
  }
  const lamp = (share: number, dark: number, glow = 0.12): Cell =>
    rand() < share ? [pick(LAMPS), LIGHT, 0.85] : [dark, PLAIN, glow]
  const up = (x: number, z: number) => height(x, z) / LIFT
  // Paving that follows the ground. Call it with the origin reset.
  const lay = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    rgb: number,
    lift: number,
    kind = PAVE,
    glow = 0.1,
    line: (x: number) => number = () => 0,
  ) => {
    const n = max(1, round((x1 - x0) / 16)),
      m = max(1, round((z1 - z0) / 16))
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = x0 + ((x1 - x0) * i) / n,
          b = x0 + ((x1 - x0) * (i + 1)) / n,
          c = z0 + ((z1 - z0) * j) / m,
          d = z0 + ((z1 - z0) * (j + 1)) / m
        const p = (x: number, z: number): V => [
          x,
          up(x, z + line(x)) + lift,
          z + line(x),
        ]
        quad(p(a, d), p(b, d), p(b, c), p(a, c), rgb, kind, glow)
      }
  }
  // The same between any two points, w metres either side of the line.
  const walk = (
    a: P2,
    b: P2,
    w: number,
    rgb: number,
    lift = 0.26,
    kind = PAVE,
    glow = 0.1,
  ) => {
    const d = hypot(b[0] - a[0], b[1] - a[1]),
      nx = (-(b[1] - a[1]) / d) * w,
      nz = ((b[0] - a[0]) / d) * w,
      n = max(1, round(d / 10))
    for (let i = 0; i < n; i++) {
      const p = (t: number, q: number): V => {
        const x = a[0] + (b[0] - a[0]) * t + nx * q,
          z = a[1] + (b[1] - a[1]) * t + nz * q
        return [x, up(x, z) + lift, z]
      }
      quad(
        p(i / n, 1),
        p((i + 1) / n, 1),
        p((i + 1) / n, -1),
        p(i / n, -1),
        rgb,
        kind,
        glow,
      )
    }
  }
  // One band along a whole line. Neighbouring pieces share their corners, so a
  // bend has no wedge missing from its outside.
  const course = (
    pts: P2[],
    w: number,
    rgb: number,
    lift = 0.26,
    kind = PAVE,
    glow = 0.1,
  ) => {
    const line = pts.flatMap(([a, b], i): P2[] => {
      if (!i) return [[a, b]]
      const [c, d] = pts[i - 1],
        n = max(1, round(hypot(a - c, b - d) / 9))
      return Array.from({ length: n }, (_, j) => [
        c + ((a - c) * (j + 1)) / n,
        d + ((b - d) * (j + 1)) / n,
      ])
    })
    const sides = line.map(([x, z], i): [V, V] => {
      const [a, b] = line[max(0, i - 1)],
        [c, d] = line[min(line.length - 1, i + 1)],
        l = hypot(c - a, d - b) || 1,
        nx = (-(d - b) / l) * w,
        nz = ((c - a) / l) * w,
        at = (q: number): V => [
          x + nx * q,
          up(x + nx * q, z + nz * q) + lift,
          z + nz * q,
        ]
      return [at(1), at(-1)]
    })
    for (let i = 1; i < sides.length; i++)
      quad(
        sides[i - 1][0],
        sides[i][0],
        sides[i][1],
        sides[i - 1][1],
        rgb,
        kind,
        glow,
      )
  }
  // Flat lettering. dir runs along the wall the way the words read.
  const sign = (
    text: string,
    x: number,
    y: number,
    z: number,
    px: number,
    rgb: number,
    [dx, dz]: number[],
    kind = LIGHT,
    glow = 1,
  ) => {
    const from = (-(text.length * 4 - 1) / 2) * px
    text.split("").forEach((ch, n) => {
      const g = glyphs[ch]
      if (!g) return
      for (let j = 0; j < 6; j++) {
        const bits = parseInt(g[j], 8)
        for (let i = 0; i < 3; i++) {
          if (!((bits >> (2 - i)) & 1)) continue
          let run = 1
          while (i + run < 3 && (bits >> (2 - i - run)) & 1) run++
          const a = from + (n * 4 + i) * px,
            b = a + run * px,
            t = y + (6 - j) * px
          quad(
            [x + dx * a, t - px, z + dz * a],
            [x + dx * b, t - px, z + dz * b],
            [x + dx * b, t, z + dz * b],
            [x + dx * a, t, z + dz * a],
            rgb,
            kind,
            glow,
          )
          i += run - 1
        }
      }
    })
  }
  return { wall, lamp, pick, up, lay, walk, course, sign }
}
export function buildAvenue(k: Kit) {
  const { PLAIN, LIGHT, PAVE, LIFT, rand, quad, box, ring, gable, hip } = k
  const ground = level(k.height)

  // ------------------------------------------------------------------ street
  k.reset()
  const strip = (
    a: number,
    b: number,
    from: number,
    to: number,
    rgb: number,
    up = 0,
    kind = PAVE,
    glow = 0.1,
  ) => {
    // World metres. The kit lifts heights, so undo that here.
    for (let x = from; x > to; x -= 15) {
      const u = max(to, x - 15),
        y = (ground(x) + up) / LIFT,
        v = (ground(u) + up) / LIFT
      quad(
        [u, v, middle(u) + b],
        [x, y, middle(x) + b],
        [x, y, middle(x) + a],
        [u, v, middle(u) + a],
        rgb,
        kind,
        glow,
      )
    }
  }
  const road = 0x54476e,
    walk = 0x8d7f9e,
    white = 0xe6def2,
    yellow = 0xffc531,
    red = 0xb8283a
  strip(-8.4, 12.6, EAST_END + 14, WEST_END, road)
  // The bus lane is a shade darker with a red line along its edge.
  strip(-8.4, -4.6, EAST_END, WEST_END, 0x4b3d62, 0.03)
  strip(9.6, 12.6, EAST_END, WEST_END, 0x655a80, 0.03)
  const blocks: P2[] = []
  let edge = EAST_END
  for (const [, x, half] of crossings) {
    if (x + half < edge) blocks.push([edge, x + half + 5])
    edge = x - half - 5
  }
  blocks.push([edge, WEST_END])
  for (const [from, to] of blocks) {
    if (from - to < 8) continue
    strip(-11, -8.4, from, to, 0x3a5a52, 0.18, PLAIN)
    strip(-16.2, -11, from + 3, to - 3, walk, 0.2)
    strip(12.6, 15, from, to, 0x3a5a52, 0.18, PLAIN)
    strip(15, 19, from + 3, to - 3, walk, 0.2)
    strip(8.4, 9.6, from, to, 0x9a8f86, 0.32)
    strip(8.3, 8.75, from, to, yellow, 0.36, PAVE, 0.75)
    strip(12.5, 12.75, from, to, 0xb9adc6, 0.3)
    strip(-8.55, -8.3, from, to, 0xb9adc6, 0.3)
    // Paint.
    strip(-4.65, -4.25, from, to, red, 0.08, PAVE, 0.8)
    strip(-4.2, -3.95, from, to, white, 0.08, PAVE, 0.7)
    strip(-2.25, -1.95, from, to, white, 0.08, PAVE, 0.7)
    for (const lane of [1.4, 4.85])
      for (let x = from - 4; x > to + 4; x -= 9)
        strip(lane - 0.14, lane + 0.14, x, x - 3.4, white, 0.08, PAVE, 0.7)
    // Arrows: every car lane points west, the far bike lane points east.
    const arrow = (x: number, off: number, way: number, s: number) => {
      const y = (ground(x) + 0.1) / LIFT,
        z = middle(x) + off
      quad(
        [x, y, z + 0.16 * s],
        [x + 2.4 * s * way, y, z + 0.16 * s],
        [x + 2.4 * s * way, y, z - 0.16 * s],
        [x, y, z - 0.16 * s],
        white,
        PAVE,
        0.8,
      )
      quad(
        [x + 2.2 * s * way, y, z + 0.62 * s],
        [x + 3.9 * s * way, y, z],
        [x + 3.9 * s * way, y, z],
        [x + 2.2 * s * way, y, z - 0.62 * s],
        white,
        PAVE,
        0.8,
      )
    }
    for (let x = from - 16; x > to + 12; x -= 46) {
      for (const off of lanes.cars) arrow(x, off, -1, 1)
      arrow(x, lanes.bikeWest, -1, 0.55)
      arrow(x, lanes.bikeEast, 1, 0.62)
    }
  }
  for (const [name, x, half] of crossings) {
    // Both bike lanes are green where cars can cross them.
    strip(9.8, 12.4, x + half + 4, x - half - 4, 0x3f8a5e, 0.07, PAVE, 0.45)
    strip(-4, -2.3, x + half + 4, x - half - 4, 0x3f8a5e, 0.07, PAVE, 0.45)
    if (name !== "Lake")
      for (const q of [-1, 1]) {
        const at = x + q * (half + 2.2)
        for (let off = -8; off < 12.4; off += 1.6)
          strip(off, off + 0.8, at + 1.5, at - 1.5, white, 0.1, PAVE, 0.7)
      }
    // Side streets ramp from the avenue down to their own pavement. Charter
    // Street jogs: its two halves meet the avenue twenty metres apart.
    const y = ground(x),
      side = name === "Mall" ? 0x85799c : road,
      half2 = name === "Charter" ? 5.6 : half
    k.place(x, middle(x), SLOPE, y)
    for (const [u, v, from, to] of [
      [
        name === "Charter" ? -17.5 : 0,
        name === "Charter" ? -17.5 : 0,
        -8,
        -11.4,
      ],
      [name === "Charter" ? 5 : 0, name === "Charter" ? 7 : 0, 12.4, 15.4],
    ]) {
      const drop = (q: number) =>
        (k.height(x + v + q, middle(x + v) + to) + 0.07 - y) / LIFT
      const near: V[] = [
          [u - half2, 0, from],
          [u + half2, 0, from],
        ],
        far: V[] = [
          [v + half2, drop(half2), to],
          [v - half2, drop(-half2), to],
        ]
      if (from < 0) quad(near[0], near[1], far[0], far[1], side, PAVE, 0.1)
      else quad(far[1], far[0], near[1], near[0], side, PAVE, 0.1)
    }
    // Signals hang over the lanes on the far side and face oncoming traffic.
    const far = -half - 5
    box(far, 0, 13.4, 0.3, 7.2, 0.3, 0x8a86a0)
    box(far, 6.6, 6.8, 0.22, 0.22, 13.4, 0x8a86a0)
    box(far, 0, -9.4, 0.3, 5.4, 0.3, 0x8a86a0)
    for (const z of [0, 3.4, 6.8]) {
      box(far + 0.1, 5.5, z, 0.42, 1.6, 0.6, 0x2b2440)
      box(far + 0.35, 5.65, z, 0.2, 0.4, 0.4, 0x7fe0a0, 0x7fe0a0, LIGHT, 1)
    }
    box(far + 0.1, 3.9, -9.4, 0.42, 1.5, 0.6, 0x2b2440)
    box(far + 0.35, 4.05, -9.4, 0.2, 0.4, 0.4, 0x7fe0a0, 0x7fe0a0, LIGHT, 1)
    // The street sign.
    box(far, 5.1, 10.6, 0.14, 0.7, 3.2, 0x3f8a5e, 0x3f8a5e, PLAIN, 0.5)
    k.reset()
  }
  // Railings, lamps and honey locusts line both terraces.
  for (const [from, to] of blocks)
    for (const [off, side] of [
      [-9.4, -1],
      [13.9, 1],
    ]) {
      const long = from - to
      if (long < 30) continue
      let n = 0
      for (let x = from - 6; x > to + 6; x -= 4.2, n++) {
        const near = side < 0 && stopsAt.some((s) => abs(s - x) < 13),
          y = ground(x) / LIFT,
          z = middle(x) + off
        if (!near) {
          box(x, y, z, 0.16, 0.95, 0.16, 0x2b2440)
          box(x - 2.1, y + 0.85, z, 4.2, 0.12, 0.12, 0x2b2440)
        }
        // The corner stays open where the flight turns in from the mall.
        const corner = side < 0 && x < -1196 && x > -1280
        if (
          n % 5 === 2 &&
          !near &&
          !corner &&
          !(side > 0 && x < -1800 && x > -1838)
        )
          k.tree(
            x,
            ground(x),
            z + side * 0.6,
            (side < 0 ? 6.4 : 8) + rand() * 2.4,
            3 + floor(rand() * 5),
          )
        if (n % 9 === 5) {
          box(x, y, z - side * 0.3, 0.2, 7.4, 0.2, 0x6f6a86)
          box(x, y + 7.3, z - side * 1.6, 0.16, 0.16, 2.8, 0x6f6a86)
          box(
            x,
            y + 7.15,
            z - side * 2.8,
            0.7,
            0.2,
            0.9,
            0xffe5aa,
            0xffe5aa,
            LIGHT,
            1,
          )
        }
      }
    }
  // Rapid Route A stations.
  for (const x of stopsAt) {
    k.place(x, middle(x), SLOPE, ground(x))
    box(0, 0.2, -10.4, 20, 0.35, 3.4, 0xa79bb6)
    box(0, 3.3, -10.9, 17, 0.3, 3, 0x26407e)
    box(0, 0.5, -12.1, 17, 2.8, 0.12, 0x5a7ea8, 0x5a7ea8, PLAIN, 0.4)
    box(0, 3.1, -10.6, 16, 0.14, 0.3, 0xfff0d0, 0xfff0d0, LIGHT, 1)
    for (const u of [-8.2, -2.8, 2.8, 8.2])
      box(u, 0.5, -11.9, 0.2, 2.8, 0.2, 0xd7cfe6)
    box(9.4, 0.5, -9.8, 0.5, 4.4, 1.1, 0x26407e)
    box(9.7, 3.6, -9.8, 0.1, 0.9, 0.9, 0xffffff, 0xffffff, LIGHT, 0.9)
  }

  // ------------------------------------------------------------- buildings
  const { dress } = clad(k)
  const { wall, lamp } = tools(k)
  const slab = (pts: P2[], y: number, rgb: number) => {
    for (let i = 1; i < pts.length - 1; i++)
      quad(
        [pts[0][0], y, pts[0][1]],
        [pts[i][0], y, pts[i][1]],
        [pts[i + 1][0], y, pts[i + 1][1]],
        [pts[i + 1][0], y, pts[i + 1][1]],
        rgb,
      )
  }
  const set = (x: number, z: number, turn = SLOPE) =>
    k.place(x, z, turn, ground(x) + 0.1)

  // Brogden Psychology: blank lecture halls in tawny brick, and behind them six
  // floors where white panels and windows run in stripes between brick piers.
  {
    set(-1791, 236)
    const brick = 0xa06b50,
      trim = 0xc4b2a4
    box(0, 0, 0, 50, 7.4, 44, brick, 0x6b5f66)
    box(0, 7.4, 0, 50.8, 0.7, 44.8, trim, 0x6b5f66)
    // Brick piers and shadow joints, so the long walls are not one flat sheet.
    for (let i = 0; i < 9; i++) {
      box(-24 + i * 6, 0, -22.15, 0.7, 7.4, 0.5, 0x8b5a44)
      box(25.15, 0, -21 + i * 5.2, 0.5, 7.4, 0.7, 0x8b5a44)
    }
    for (const y of [2.4, 4.9]) {
      box(0, y, -22.1, 49.6, 0.16, 0.3, 0x7d4f3d)
      box(25.1, y, 0, 0.3, 0.16, 43.6, 0x7d4f3d)
    }
    // Loading dock and roller doors toward the avenue.
    box(-12, 0, -25.4, 22, 4.8, 7, 0xb08468, 0x6b5f66)
    box(-12, 4.8, -25.4, 22.6, 0.5, 7.6, trim, 0x6b5f66)
    for (const u of [-18.6, -12, -5.4]) {
      box(u, 0, -29, 4.6, 3.6, 0.2, 0xa79b96)
      for (let j = 1; j < 5; j++)
        box(u, j * 0.72, -29.12, 4.4, 0.1, 0.1, 0x7f747c)
    }
    // The office block.
    const c: P2[] = [
      [-21, -7],
      [21, -7],
      [21, 17],
      [-21, 17],
    ]
    c.forEach((a, i) => {
      const bays = i % 2 ? 13 : 25
      wall(c[(i + 1) % 4], a, 8, 27, bays, 12, (n, j) =>
        n % 3 !== 1
          ? [n % 3 ? brick : 0x96634a, PLAIN, 0.06]
          : j % 2
            ? [0xd8cabd, PLAIN, 0.1]
            : lamp(0.3, 0x3b4c66, 0.2),
      )
    })
    slab(c, 27, 0x5f5563)
    box(0, 27, 5, 45, 1.3, 27, trim, 0x5f5563)
    box(0, 26.5, 5, 44, 0.5, 26, 0x6f5647)
    box(4, 28.3, 5, 22, 3.6, 12, 0x96634a, 0x5f5563)
    for (const u of [-6, 2, 10]) box(u, 31.9, 5, 1.6, 1.4, 1.6, 0x8d8892)
    // The porch on Charter Street, its sign, and stone planters.
    box(29, 5.2, 12, 8, 0.7, 15, trim, 0x6b5f66)
    for (const v of [6, 12, 18]) box(32.2, 0, v, 0.7, 5.2, 0.7, trim)
    for (const v of [8.6, 11.4, 14.2])
      box(25.3, 0.2, v, 0.3, 3.8, 2.2, 0xffdaab, 0xffdaab, LIGHT, 0.8)
    box(29, 0, -7, 6, 0.9, 19, 0xb8a898, 0x3a5a52)
    box(14, 0, -25, 17, 0.9, 4, 0xb8a898, 0x3a5a52)
    box(32.4, 1.2, -4, 0.3, 1.9, 7, 0x2b2440)
    box(32.6, 2.5, -4, 0.1, 0.35, 5.6, 0xf2ecff, 0xf2ecff, LIGHT, 0.7)
    box(32.6, 1.8, -4, 0.1, 0.25, 4.2, 0xe0384a, 0xe0384a, LIGHT, 0.7)
  }

  // Wisconsin Institute for Discovery: a wedge of glass and pale panels.
  {
    set(-1903, middle(-1903) + 18.5)
    const plan: P2[] = [
      [-97, 0],
      [0, 0],
      [0, 74],
      [-34, 66],
      [-97, 30],
    ]
    plan.forEach((a, i) => {
      const b = plan[(i + 1) % 5],
        bays = max(6, round(hypot(b[0] - a[0], b[1] - a[1]) / 3))
      wall(b, a, 4.6, 21, bays, 5, (n, j) =>
        j === 4 || n % 7 === 0
          ? [0x9a5644, PLAIN, 0.1]
          : lamp(0.2, (n + j) % 3 ? 0x4c7f8e : 0x3a5f7c, 0.28),
      )
      wall(b, a, 0, 4.6, bays, 1, (n) =>
        n % 4 === 3 ? [0x8a4c3e, PLAIN, 0.1] : lamp(0.75, 0x35527c),
      )
    })
    slab(plan, 21, 0x5a5f80)
    box(-40, 21, 26, 50, 4.4, 20, 0x8fa0b6, 0x5a5f80)
  }

  // Chemistry: the nine-storey teaching tower at Mills Street.
  {
    set(-1666, middle(-1666) + 41)
    const face = (n: number, j: number): Cell =>
      n % 4 === 0
        ? [0xb59a8c, PLAIN, 0.04]
        : j % 2
          ? lamp(0.2, 0x5b8fb4, 0.2)
          : lamp(0.16, 0x44739c, 0.2)
    const c: P2[] = [
      [-35, -21],
      [35, -21],
      [35, 21],
      [-35, 21],
    ]
    c.forEach((a, i) =>
      wall(c[(i + 1) % 4], a, 5, 38, i % 2 ? 24 : 40, 9, face),
    )
    slab(c, 38, 0x4a4468)
    box(0, 0, 1, 66, 5, 38, 0x4a3a56, 0x4a3a56)
    wall([34, -21.2], [-34, -21.2], 0.3, 5, 17, 1, (n) =>
      n % 4 === 0 ? [0xb59a8c, PLAIN, 0.04] : lamp(0.8, 0x35527c),
    )
    // Wisconsin red at the corner entrance.
    box(29, 0, -18, 13, 9.6, 8, 0xb8283a, 0x8c2f44, PLAIN, 0.3)
    box(29, 0.3, -22.2, 8, 6, 0.3, 0xffe5aa, 0xffe5aa, LIGHT, 0.95)
    box(-6, 38, 4, 44, 5, 24, 0x8fa0b6, 0x4a4468)
  }
  // Older laboratory wings behind it.
  set(-1683, 247)
  dress(0, 0, 0, 100, 19, 46, 0xa3859a, 0x4a3a56)
  dress(-36, 0, 2, 26, 30, 44, 0x9fb0c4, 0x4a4468)

  // The Crossing, the small Gothic church on the Charter Street corner.
  set(-1727, 192)
  box(0, 0, 0, 15, 8, 26, 0xb08a78)
  gable(0, 8, 0, 16, 7, 27, 0x5a3f56, false, 0xb08a78)
  dress(-11, 0, 6, 9, 6.4, 14, 0xb08a78, 0x5a3f56)
  k.arch(0, 2.6, -13.2, 5.4, 8.4, [-1, 0], 0xffc49d)
  for (const u of [-6.4, 6.4]) box(u, 0, -13.2, 1.3, 10, 1.3, 0xc9a48e)

  // Luther Memorial: buff stone, a steep green roof, the tower at the back.
  {
    set(-1561, middle(-1561) + 41)
    const stone = 0xb08e7a,
      roof = 0x2f6a5c
    box(0, 0, 0, 17, 15, 44, stone)
    gable(0, 15, 0, 18, 11, 45, roof, false, stone, 0, 0.1)
    for (const q of [-1, 1]) {
      box(q * 11, 0, 3, 6, 7, 36, stone)
      quad(
        [q * 14, 7, 21],
        [q * 8.4, 10.4, 21],
        [q * 8.4, 10.4, -15],
        [q * 14, 7, -15],
        0x2a5046,
        PLAIN,
        0.05,
      )
      for (let i = 0; i < 6; i++) {
        box(q * 9, 0, -15 + i * 6.6, 1.4, 14, 1.4, 0xc7a48a)
        const dir = q > 0 ? [0, -1] : [0, 1]
        k.arch(q * 8.72, 9.6, -11.6 + i * 6.6, 2.8, 5, dir, 0xffc49d)
        k.arch(q * 14.1, 1.6, -11.6 + i * 6.6, 2.6, 4.2, dir, 0xffb284)
      }
      box(q * 8.6, 0, -22.4, 2.6, 19, 2.6, 0xc7a48a)
      ring(q * 8.6, 19, -22.4, 1.5, 0, 4, 0xc7a48a, 0, 4)
    }
    // The great north window and the doors on the avenue.
    k.arch(0, 7, -22.2, 9.4, 14.6, [-1, 0], 0xc9a48e, PLAIN, 0.2)
    k.arch(0, 7.6, -22.35, 8, 13.4, [-1, 0], 0xb8a2f8, LIGHT, 0.85)
    for (const u of [-2.6, 0, 2.6]) box(u, 7.6, -22.5, 0.4, 11, 0.2, stone)
    k.arch(0, 0, -22.4, 5, 6.2, [-1, 0], 0x8c2f44, PLAIN, 0.3)
    box(0, 26, -22, 0.5, 3.4, 0.5, 0xfee9bd)
    box(0, 27.8, -22, 2, 0.5, 0.5, 0xfee9bd)
    box(-13, 0, 18, 9, 28, 9, stone)
    for (const [u, v] of [
      [-17, 14],
      [-9, 14],
      [-17, 22],
      [-9, 22],
    ])
      ring(u, 28, v, 0.9, 0, 5, 0xc7a48a, 0, 4)
    k.arch(-13, 20, 13.4, 3.4, 6.4, [-1, 0], 0x4a3a56, PLAIN)
    for (let i = 0; i < 5; i++)
      box(0, i * 0.24, -24.6 - (4 - i) * 0.6, 12 - i, 0.26, 1.2, 0xb9a7b2)
  }
  // St. Francis House next door.
  set(-1529, 192)
  dress(0, 0, 0, 14, 7, 20, 0xb58a72, 0x5a3f56)
  gable(0, 7, 0, 15, 6, 21, 0x5a3f56, false, 0xb58a72)

  // Grainger Hall: two drums on the corners, a colonnade between them.
  {
    set(-1417, middle(-1417) + 19)
    const stone = 0xa98c84,
      maroon = 0x6b4350,
      tile = 0x8a5648,
      glass = 0x2f3358
    // Wings.
    dress(2, 0, 60, 98, 17, 86, stone, 0x6b5a6e)
    box(0, 17, 60, 100, 1.4, 88, stone)
    hip(0, 18.4, 40, 96, 6, 40, tile)
    // Centre block with its arcade.
    box(0, 5.4, 16, 70, 11, 14, stone, stone)
    wall([35, 8.8], [-35, 8.8], 5.6, 6.8, 1, 1, () => [maroon, PLAIN, 0.2])
    wall([34, 8.7], [-20, 8.7], 7.6, 9.8, 23, 1, (n) =>
      n % 2 ? [stone, PLAIN, 0.1] : lamp(0.4, glass),
    )
    wall([34, 8.7], [-20, 8.7], 11.6, 13.8, 23, 1, (n) =>
      n % 2 ? [stone, PLAIN, 0.1] : lamp(0.4, glass),
    )
    wall([-6, 8.5], [-16, 8.5], 7.6, 14.6, 4, 4, () => lamp(0.7, 0x4c7f8e, 0.3))
    box(0, 0, 17, 70, 5.4, 10, 0x4a3a56)
    for (let i = 0; i < 12; i++) box(-33 + i * 6, 0, 9.4, 1.4, 5.5, 1.4, stone)
    box(0, 16.4, 16, 71, 1.2, 15, stone)
    hip(0, 17.6, 18, 68, 5, 16, tile)
    // Lantern tower.
    box(-8, 17, 30, 8, 13, 8, stone, stone)
    for (const [u, v, w, d] of [
      [-8, 25.9, 5, 0.2],
      [-8, 34.1, 5, 0.2],
    ])
      box(u, 21, v, w, 8, d, 0xffdaab, 0xffdaab, LIGHT, 0.8)
    ring(-8, 30, 30, 5.6, 0, 6, 0x5a6c94, 0, 4)
    box(-8, 36, 30, 0.2, 5, 0.2, 0xd7cfe6)
    for (const u of [-28, 14, 30]) {
      box(u, 21, 20, 4.4, 3, 4.4, 0x4a5a7c)
      ring(u, 24, 20, 3.2, 0, 1.6, 0x5a6c94, 0, 4)
    }
    // The drums. Park Street has the crest and the name.
    for (const [u, v, r, h, main] of [
      [41, 15, 16, 19, 1],
      [-45, 15, 13, 17, 0],
    ]) {
      ring(u, 0, v, r - 1.6, r - 1.6, 5, 0x3b3050, 0, 24)
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * PI * 2
        box(u + cos(a) * r, 0, v + sin(a) * r, 1.5, 5.4, 1.5, stone)
        box(u + cos(a) * r, 5.4, v + sin(a) * r, 1.3, h - 7, 1.3, 0xc0a294)
      }
      ring(u, 5.2, v, r, r, 1.8, stone, 0, 28)
      for (let i = 0; i < 28; i++)
        for (let j = 0; j < 3; j++) {
          const a = (i / 28) * PI * 2,
            b = ((i + 1) / 28) * PI * 2,
            y = 7 + (j * (h - 10)) / 3,
            [c, kind, glow] = lamp(0.42, j === 1 ? 0xb9adc6 : glass)
          quad(
            [u + cos(b) * (r - 0.3), y, v + sin(b) * (r - 0.3)],
            [u + cos(a) * (r - 0.3), y, v + sin(a) * (r - 0.3)],
            [u + cos(a) * (r - 0.3), y + (h - 10) / 3, v + sin(a) * (r - 0.3)],
            [u + cos(b) * (r - 0.3), y + (h - 10) / 3, v + sin(b) * (r - 0.3)],
            c,
            kind,
            glow,
          )
        }
      ring(u, h - 3, v, r + 0.3, r + 0.3, 3, stone, 0x7d6a78, 28)
      if (main) {
        ring(u, h, v, 9, 9, 3.6, stone, 0, 22)
        ring(u, h + 3.6, v, 9.6, 0, 2.6, tile, 0, 22)
        box(u, h + 6, v, 0.2, 5, 0.2, 0xd7cfe6)
      } else ring(u, h, v, r + 0.6, 0, 4.4, tile, 0, 24)
    }
  }
  k.place(-1366, middle(-1366) + 23.4, SLOPE + 0.78, ground(-1366) + 0.1)
  k.letters("GRAINGER", 0, 9.4, -6.6, 0.42, 0x4a2333, 0, PLAIN)
  box(0, 11.6, -6.7, 2.6, 3.4, 0.4, 0xb8283a, 0xb8283a, PLAIN, 0.5)

  // Vilas Hall: brown brick towers and long concrete overhangs.
  {
    set(-1287, middle(-1287) + 24)
    const brick = 0x8a6a58,
      concrete = 0xa3958e
    box(0, 0, 30, 62, 5, 78, brick, 0x6b5f72)
    quad([-31, 5, -9], [31, 5, -9], [31, 6.4, -6], [-31, 6.4, -6], concrete)
    dress(0, 5, 42, 56, 9.5, 66, 0x3b3050, 0x3b3050)
    wall([27, 8.9], [-27, 8.9], 6.4, 13.6, 18, 3, (n) =>
      n % 6 === 0 ? [concrete, PLAIN, 0.1] : lamp(0.45, 0x3a4468),
    )
    box(0, 14.4, 40, 64, 1.6, 74, concrete)
    box(0, 16, 40, 62, 4.6, 72, brick, 0x5a4a5e)
    wall([30.6, 3.9], [-30.6, 3.9], 17, 19.6, 41, 1, (n) =>
      n % 2 ? [concrete, PLAIN, 0.1] : lamp(0.4, 0x2f3358),
    )
    box(0, 20.6, 40, 63, 0.9, 73, concrete)
    dress(-4, 21, 44, 40, 5, 40, brick, 0x5a4a5e)
    for (const [u, v, w, h, d] of [
      [6, 0, 9, 30, 11],
      [-20, 2, 8, 24, 9],
      [30, 30, 8, 26, 10],
    ]) {
      box(u, 0, v, w, h, d, 0x9a7763, 0x5a4a5e)
      box(u, h, v, w + 0.8, 0.8, d + 0.8, concrete)
    }
    ring(1, 26, -4, 0.3, 2, 0.9, 0xd7cfe6, 0xd7cfe6, 12)
  }

  // Hamel Music Center on the Lake Street corner.
  set(-1124, middle(-1124) - 44)
  box(-6, 0, 0, 40, 15, 44, 0xa3939a, 0x6b5a6e)
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 4; j++)
      if ((i + j) % 2)
        box(-23 + i * 4.3, 2 + j * 3.2, 22.1, 1.7, 1.7, 0.2, 0xa79aa4)
  box(20, 0, 6, 14, 10, 34, 0x35527c, 0x6b5a6e)
  wall([13, 23.2], [27.2, 23.2], 0.3, 9.6, 6, 3, () => lamp(0.8, 0x4c7f8e, 0.3))
  wall([27.2, 23.2], [27.2, -11], 0.3, 9.6, 12, 3, () =>
    lamp(0.7, 0x4c7f8e, 0.3),
  )
  box(-8, 15, -4, 26, 5, 24, 0xb9aeb4, 0x6b5a6e)

  // Lathrop Hall: arched windows, deep white cornice, low red roof.
  {
    set(-1532, middle(-1532) - 36)
    const buff = 0xc99a72,
      base = 0xb58763
    for (const [u, w, h, d, v] of [
      [0, 40, 13.6, 24, 0],
      [-29, 20, 18, 28, 0],
      [29, 20, 18, 28, 0],
    ]) {
      dress(u, 0, v, w, 6, d, base, base)
      box(u, 6, v, w, h - 6, d, buff)
      box(u, h, v, w + 2.6, 0.9, d + 2.6, 0xd6c2bc)
      hip(u, h + 0.9, v, w + 1.6, 3, d + 1.6, 0xa3503c)
      const n = w > 30 ? 7 : 1
      for (let i = 0; i < n; i++) {
        const at = u + (n > 1 ? (i - (n - 1) / 2) * 5.4 : 0),
          big = n > 1 ? 3 : 5
        k.arch(at, 7.4, v + d / 2 + 0.15, big, n > 1 ? 5.4 : 8, [1, 0])
      }
      if (n === 1)
        for (const q of [-6.6, 6.6])
          box(
            u + q,
            9,
            v + d / 2 + 0.1,
            1.4,
            2,
            0.2,
            0xffc49d,
            0xffc49d,
            LIGHT,
            0.8,
          )
    }
    for (let i = 0; i < 6; i++)
      box(0, i * 0.4, 13 + (5 - i) * 1, 9, 0.42, 1.4, 0xb9a7b2)
    box(0, 2.4, 12.3, 3, 3.6, 0.3, 0xffe5aa, 0xffe5aa, LIGHT, 0.9)
  }

  // Chamberlin Hall: paired Ionic columns above three doors.
  {
    set(-1730, middle(-1730) - 50)
    const buff = 0xb9ab98
    dress(0, 0, 0, 92, 5, 40, 0xa89a88, 0xa89a88)
    dress(0, 5, 0, 92, 13, 40, buff, 0x6b5a6e)
    box(0, 15, 0, 94, 0.9, 42, 0xd2c6b4)
    box(0, 18, 0, 92.6, 1, 40.6, 0xd2c6b4)
    box(0, 0, 21, 36, 19.4, 3, buff, 0x6b5a6e)
    box(0, 15, 21.4, 38, 1.4, 5, 0xd2c6b4)
    for (const u of [-14, -6.2, -4, 4, 6.2, 14]) {
      ring(u, 5.4, 24, 0.85, 0.75, 9.4, 0xcfc3b2, 0, 10)
      box(u, 14.4, 24, 2.2, 0.7, 2, 0xcfc3b2)
    }
    for (const u of [-10, 0, 10]) {
      // Doors under a stone hood, then two tall windows with their glazing bars.
      box(u, 0.3, 22.55, 3.6, 4.6, 0.3, 0xcfc3b2)
      box(u, 0.6, 22.75, 2.6, 3.6, 0.1, 0x5a3f38)
      box(u, 3.1, 22.8, 2.4, 0.9, 0.1, 0xffe5aa, 0xffe5aa, LIGHT, 0.8)
      box(u, 0.6, 22.82, 0.1, 2.5, 0.08, 0x2b2440)
      box(u, 4.9, 22.8, 4.2, 0.35, 0.9, 0xd2c6b4)
      for (const [y, h] of [
        [6.1, 3.8],
        [10.7, 3.4],
      ]) {
        box(u, y - 0.2, 22.55, 3.3, h + 0.5, 0.3, 0xcfc3b2)
        box(u, y, 22.74, 2.7, h, 0.1, 0x4a5a78)
        for (const q of [-0.45, 0.45])
          box(u + q, y, 22.8, 0.12, h, 0.1, 0xe4dac8)
        for (const q of [0.33, 0.66])
          box(u, y + h * q, 22.8, 2.7, 0.12, 0.1, 0xe4dac8)
        box(u, y - 0.35, 22.8, 3.5, 0.25, 0.6, 0xd2c6b4)
      }
    }
    // The bays either side of the columns have theirs too.
    for (const u of [-16.2, 16.2])
      for (const y of [1.6, 6.4, 10.9]) {
        box(u, y - 0.2, 22.55, 2.2, 3.4, 0.3, 0xcfc3b2)
        box(u, y, 22.74, 1.6, 2.9, 0.1, 0x4a5a78)
        box(u, y, 22.8, 0.12, 2.9, 0.1, 0xe4dac8)
        box(u, y + 1.4, 22.8, 1.6, 0.12, 0.1, 0xe4dac8)
      }
    for (let i = 0; i < 6; i++)
      box(0, i * 0.3 - 1.2, 24.6 + (5 - i) * 0.9, 34 - i, 0.32, 1.2, 0xb9a7b2)
  }
  k.reset()
  return ground
}
export const avenuePath = (off: number): P2[] => [
  [WEST_END, middle(WEST_END) + off],
  [EAST_END, middle(EAST_END) + off],
]
