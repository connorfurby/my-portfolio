import { people } from "./forms"
import { K } from "./life"
import { stateLine } from "./mall"
import type { Glow, Put } from "./patrol"
import { eased, green, point, type Edge, type Network } from "./roads"
import { solid } from "./solid"
import { FRONT } from "./street"
import { TRAIL } from "./streets"

// Small things that go on whether or not anybody is watching: a dog with a
// theory about squirrels, geese who own the road, a question on the Terrace.
// Each is worked out from the clock, so it costs nothing until somebody is near
// enough to see it, and picks up wherever it would have got to.
const { abs, atan2, cos, floor, hypot, max, min, PI, sin, sqrt } = Math
type P2 = [number, number]
type Height = (x: number, z: number) => number
type Look = { x: number; y: number; z: number; dx: number; dz: number }
const SIZE = 3.1,
  FAR = 150
const noise = (n: number) => {
  const v = sin(n * 45.164 + 2.7) * 43758.5453
  return v - floor(v)
}
const ease = (v: number) => {
  const q = max(0, min(1, v))
  return q * q * (3 - 2 * q)
}

// The Lakeshore Path, roughly, from the creek to Memorial Union. The painted
// path is found from this, so it stays on it when somebody traces it better.
const rough: P2[] = [
  [-3150, -402],
  [-3085, -368],
  [-3020, -358],
  [-2965, -358],
  [-2915, -374],
  [-2876, -404],
  [-2846, -444],
  [-2818, -482],
  [-2790, -492],
  [-2752, -484],
  [-2683, -440],
  [-2639, -418],
  [-2604, -408],
  [-2549, -403],
  [-2508, -400],
  [-2470, -411],
  [-2400, -418],
  [-2350, -414],
  [-2334, -425],
  [-2200, -428],
  [-2155, -430],
  [-2100, -401],
  [-2060, -375],
  [-2000, -357],
  [-1900, -327],
  [-1800, -311],
  [-1700, -308],
  [-1620, -300],
  [-1560, -285],
  [-1510, -285],
  [-1480, -291],
  [-1400, -284],
  [-1330, -268],
  [-1240, -249],
  [-1180, -246],
  [-1120, -246],
]
export function shoreline(trail: Uint8Array): P2[] {
  const at = (x: number, z: number) => {
      const i = floor((x - TRAIL.x) / TRAIL.step),
        j = floor((z - TRAIL.z) / TRAIL.step)
      return i < 0 || j < 0 || i >= TRAIL.wide || j >= TRAIL.deep
        ? -1
        : trail[j * TRAIL.wide + i]
    },
    line = eased(rough, 5, 4)
  let last = 0
  const found = line.map(([x, z], i): P2 => {
    const [a, b] = line[max(0, i - 1)],
      [c, d] = line[min(line.length - 1, i + 1)],
      l = hypot(c - a, d - b) || 1,
      nx = -(d - b) / l,
      nz = (c - a) / l
    let best = last,
      cost = 1e9
    for (let k = -22; k <= 22; k++) {
      const q = k * 0.75,
        v = at(x + nx * q, z + nz * q)
      // Off the edge of the picture there is nothing to go by.
      if (v < 0) continue
      const c = max(112, v) + abs(q - last) * 5 + abs(q) * 0.4
      if (c < cost) {
        cost = c
        best = q
      }
    }
    if (cost > 1e8) best *= 0.8
    last = best
    return [x + nx * best, z + nz * best]
  })
  return eased(found, 5, 8)
}

export type Mind = (x: number, y: number, z: number) => void
type Scene = {
  what: string
  // Worked out the first time it is needed, when the walls are known.
  at: P2
  when?: "snow" | "warm"
  // Seconds since the clock started, at a spot known to be clear.
  go: (t: number, x: number, z: number) => void
}
export function happenings(net: Network, foot: Height, shore: P2[]) {
  let snowy = false,
    put: Put = () => false,
    glow: Glow = () => {},
    mind: Mind = () => {}
  // Whoever is standing in the road, for traffic to wait for.
  const inRoad: P2[] = Array.from({ length: 16 }, (): P2 => [0, 0])
  let holding = 0
  const hold = (x: number, z: number) => {
    if (holding === inRoad.length) return
    inRoad[holding][0] = x
    inRoad[holding++][1] = z
  }
  // Somebody, facing a way, walking or not.
  function who(
    k: number,
    x: number,
    z: number,
    dx: number,
    dz: number,
    pace = 0,
    t = 0,
    look = 0.3,
    size = SIZE,
    up = 0,
  ) {
    const y = foot(x, z) + up,
      quick = 5.4 + pace * 0.9
    put(
      k,
      x,
      y,
      z,
      size,
      dx,
      dz,
      t * quick,
      -1,
      look,
      pace ? -min(0.14, pace * 0.03) : 0,
      0,
      pace ? min(1.15, (pace * 5.3) / (quick * 2.38)) : 0,
    )
    mind(x, y, z)
  }
  const arms = -1 - people.hands,
    armsToo = -1 - people.handsLong,
    folk = [K.walk, K.walk + 4, K.walk + 8, K.phone, K.dress],
    any = (n: number) => folk[floor(noise(n) * 5)]
  // A line across a street, right by a corner: both ends, and the way over.
  function crossing(x: number, z: number, lit: boolean) {
    let best: [Edge, 0 | 1, number] | null = null,
      far = 1e9
    for (const e of net.edges) {
      if (e.shut || e.long < 50) continue
      for (const end of [0, 1] as const) {
        const n = net.nodes[end ? e.b : e.a],
          d = hypot(n.x - x, n.z - z)
        if (n.lights === lit && n.arms.length > 2 && d < far) {
          far = d
          best = [e, end, end ? e.b : e.a]
        }
      }
    }
    const [e, end, node] = best!,
      o = [0, 0, 0, 0],
      s = e.short[end] + 1.6
    point(e, end ? e.long - s : s, 0, o)
    return { x: o[0], z: o[1], dx: -o[3], dz: o[2], half: e.half, node }
  }
  // The middle of a street, away from its corners.
  function midway(x: number, z: number) {
    const o = [0, 0, 0, 0]
    let far = 1e9,
      at = { x, z, dx: 1, dz: 0, half: 4 }
    for (const e of net.edges) {
      if (e.long < 70 || e.shut) continue
      for (let s = 32; s < e.long - 32; s += 12) {
        point(e, s, 0, o)
        const d = hypot(o[0] - x, o[1] - z)
        if (d >= far) continue
        far = d
        at = { x: o[0], z: o[1], dx: -o[3], dz: o[2], half: e.half }
      }
    }
    return at
  }
  const geese = midway(-2240, -205),
    ducks = midway(-1700, -140),
    drums = crossing(-1085, 160, true),
    band = crossing(-900, 300, true),
    paths = [geese, ducks]
  const scenes: Scene[] = []
  const add = (
    what: string,
    x: number,
    z: number,
    go: Scene["go"],
    when?: Scene["when"],
  ) => void scenes.push({ what, at: [x, z], go, when })

  // -------------------------------------------------- one dog, several squirrels
  const chase = (t: number, x: number, z: number) => {
    // Round and round, then up a tree. The dog waits at the bottom, certain.
    const span = 19,
      n = floor(t / span),
      s = t - n * span,
      from = noise(n) * PI * 2,
      dir = noise(n + 3) > 0.5 ? 1 : -1,
      ring = (u: number, r: number): P2 => {
        const a = from + dir * u * 0.62
        return [
          x + cos(a) * (r + sin(u * 2.1) * 2.6),
          z + sin(a) * (r * 0.75 + cos(u * 1.7) * 2),
        ]
      },
      run = min(s, 11),
      [a, b] = ring(run, 8.5),
      [c, d] = ring(run - 0.62, 8.5),
      [e, f] = ring(run + 0.1, 8.5),
      up =
        s > 11
          ? min(4.6, (s - 11) * 3.4) * (s > 17 ? max(0, 19 - s) / 2 : 1)
          : 0,
      hop = s < 11 ? abs(sin(t * 11)) * 0.3 : 0
    put(
      K.squirrel + (floor(t * 9) % 2),
      a,
      foot(a, b) + up + hop,
      b,
      1.8,
      e - a,
      f - b,
      t * 14,
      -1,
      0.4,
      up && s < 13 ? 1.2 : 0,
    )
    // Its tree, which is only there because it was needed.
    const [u, v] = ring(11, 8.5)
    if (s < 11) {
      const g = foot(c, d) + abs(sin(t * 9)) * 0.22
      put(K.dog, c, g, d, 2.6, a - c, b - d, t * 13, -1, 0.5, 0, 0, 1.1)
    } else {
      const q = noise(n + 9) * 6,
        w = u + cos(q) * 1.4,
        y = v + sin(q) * 1.4
      put(
        K.dog,
        w,
        foot(w, y) + abs(sin(t * 7)) * 0.34,
        y,
        2.6,
        u - w,
        v - y,
        t * 9,
        -1,
        0.5,
        0.35,
        0,
        0.5,
      )
    }
    put(snowy ? K.fir : -1 - people.oak, u, foot(u, v), v, 7, 1, 0, 0, -1, 0.2)
    mind(u, foot(u, v), v)
    // And whoever let go of the lead, some way behind.
    const late = max(0, min(run - 1.9, 9.6)),
      [h, i] = ring(late, 6.4),
      [j, k] = ring(late + 0.1, 6.4)
    if (s < 11.4) who(armsToo, h, i, j - h, k - i, 4, t, 0.62)
    else who(K.walk + 4, h, i, u - h, v - i, 0, t, 0.62)
  }
  add("squirrel", -1452, -58, chase, "warm")
  add("squirrel", -1236, -54, chase)
  add("squirrel", -2150, -345, chase)

  // ----------------------------------------------------- there goes the thesis
  const papers = (t: number, x: number, z: number) => {
    const span = 26,
      s = t % span,
      n = floor(t / span),
      walk = min(s, 5) * 1.3 - 6.5,
      gone = s > 5
    // Up the walk, a stumble, and then a lot of picking up.
    if (s < 23) {
      const bent = gone && s > 7 && floor(s * 0.8) % 2
      who(
        bent ? -1 - people.kneel : n % 2 ? K.phone : K.dress,
        x + walk + (s > 7 ? sin(s * 0.8) * 2 : 0),
        z + (s > 7 ? cos(s * 0.6) * 1.6 - 1.6 : 0),
        s > 7 ? cos(s * 0.8) : 1,
        s > 7 ? -sin(s * 0.6) : 0,
        s < 5 ? 1.3 : 0,
        t,
        noise(n),
      )
    }
    // Somebody kind.
    const q = ease((s - 8) / 3)
    if (s > 8 && s < 25)
      who(
        q < 1
          ? K.walk + 8
          : floor(s * 0.7) % 2
            ? -1 - people.kneel
            : K.walk + 8,
        x + 9 - q * 7,
        z + 3 - q * 1.6,
        -1,
        -0.2,
        q < 1 ? 2 : 0,
        t,
        0.71,
      )
    for (let i = 0; i < 11; i++) {
      const out = min(1, max(0, (s - 5) / (1.6 + noise(i) * 1.4))),
        a = noise(i + 20) * PI * 2,
        r = (1 + noise(i + 40) * 3.4) * sqrt(out),
        back = s > 10 + i * 1.1
      if (!gone || back) continue
      const u = x + cos(a) * r + out * 1.4,
        w = z + sin(a) * r
      put(
        -1 - people.sheet,
        u,
        foot(u, w) + 0.04 + (1 - out) * out * 9 * (0.4 + noise(i + 8)),
        w,
        1,
        cos(t * (1 - out) * 5 + i),
        sin(t * (1 - out) * 5 + i),
        0,
        -1,
        0,
        (1 - out) * sin(t * 6 + i) * 0.7,
        0,
      )
    }
  }
  add("papers", -1436, -14, papers)
  add("papers", -1205, 40, papers)

  // --------------------------------------------------------- a crowd, one by one
  const song = (t: number, x: number, z: number) => {
    const span = 80,
      s = t % span,
      n = floor(t / span)
    who(-1 - people.singer, x, z, 0, 1, 0, t, 0.2, SIZE, abs(sin(t * 3)) * 0.06)
    // The open case.
    put(
      -1 - people.sheet,
      x + 0.4,
      foot(x, z) + 0.03,
      z + 1.5,
      3,
      1,
      0.2,
      0,
      -1,
      0,
    )
    for (let i = 0; i < 15; i++) {
      const came = 3 + i * 2.7 + noise(i + n) * 3,
        left = 62 + noise(i * 3 + n) * 14,
        q = ease((s - came) / 5) * (1 - ease((s - left) / 5))
      if (q <= 0.001) continue
      const a = PI * (0.06 + ((i * 0.382) % 1) * 0.88),
        r = 3.4 + (i % 3) * 1.35,
        u = x + cos(a) * r,
        w = z + sin(a) * r,
        side = i % 2 ? 1 : -1,
        px = u + (1 - q) * side * 13,
        pz = w + (1 - q) * 4,
        still = q > 0.99,
        clap = still && s > 54 && s < 61
      who(
        clap ? (i % 2 ? arms : armsToo) : any(i + n * 7),
        px,
        pz,
        still ? x - u : s < left ? -side : side,
        still ? z - w : -0.3,
        still ? 0 : 2.6,
        t,
        noise(i + n * 5),
        SIZE,
        clap ? abs(sin(t * 8 + i)) * 0.16 : 0,
      )
    }
    // Notes, and a few coins.
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.4 + i * 0.25) % 1
      glow(
        x + sin(i * 2 + t) * 0.7,
        foot(x, z) + 2.6 + q * 2.2,
        z + cos(i * 3) * 0.4,
        0.2 * (1 - q),
        [0xffd04a, 0xff6f91, 0x8ee6f0, 0xfff6ec][i],
      )
    }
  }
  add("song", -1228, -30, song)
  add("song", -905, stateLine(-905) - 5.6, song)

  // ----------------------------------------------------------- right of way: geese
  const waddle = (c: typeof geese) => (t: number) => {
    const span = 64,
      s = t % span,
      n = floor(t / span),
      dir = n % 2 ? 1 : -1,
      wide = c.half + 5
    for (let i = 0; i < 8; i++) {
      // The one in front stops in the middle, looks at the traffic, goes on.
      const own = s - i * 1.25,
        far = own < 9 ? own * 0.95 : own < 15 ? 8.55 : 8.55 + (own - 15) * 0.95,
        d = min(wide * 2, max(0, far)) - wide,
        going = far > 0 && d < wide && (own < 9 || own > 15),
        u = c.x + c.dx * d * dir + -c.dz * sin(i * 2.2) * 0.5,
        w = c.z + c.dz * d * dir + c.dx * sin(i * 2.2) * 0.5,
        turn = !going && abs(d) < c.half ? sin(t * 0.8 + i) : 0
      put(
        K.goose + (going ? floor(t * 6 + i) % 2 : 0),
        u,
        foot(u, w),
        w,
        i ? 1.5 : 2.6,
        c.dx * dir * (1 - abs(turn)) - c.dz * turn,
        c.dz * dir * (1 - abs(turn)) + c.dx * turn,
        t * 9 + i,
        -1,
        0.3,
        0,
        going ? sin(t * 9 + i) * 0.08 : 0,
        going ? 0.8 : 0,
      )
      if (abs(d) < c.half + 0.6 && far > 0 && i % 2 === 0) hold(u, w)
    }
  }
  paths.forEach((c) => add("geese", c.x, c.z, waddle(c), "warm"))

  // ------------------------------------------------------ the band has the light
  const marchers = (c: typeof band) => {
    // They set off when the light says so, and never in the middle of it.
    let since = -1
    return (t: number) => {
      const wide = c.half + 13,
        n = net.nodes[c.node],
        way = atan2(c.dz, c.dx)
      if (since < 0 || t - since > 46 || t < since) {
        since = -1
        if (green(n, way, t)) since = t
      }
      const s = since < 0 ? 0 : t - since
      for (let i = 0; i < 21; i++) {
        const row = i ? floor((i - 1) / 4) + 1 : 0,
          file = i ? ((i - 1) % 4) - 1.5 : 0,
          d = min(wide * 2 + 8, max(0, s * 1.9 - row * 1.7)) - wide,
          // Lined up along the curb until then, marking time.
          along = d - (s ? 0 : row * 1.7),
          u = c.x + c.dx * along - c.dz * file * 1.3,
          w = c.z + c.dz * along + c.dx * file * 1.3,
          out = d >= wide + 7
        if (out) continue
        who(
          i ? K.band + (floor(t * 3.4) % 2) : arms,
          u,
          w,
          c.dx,
          c.dz,
          1.9,
          t,
          i ? 0.4 : 0.9,
          i ? SIZE : 3.3,
          i ? abs(sin(t * 6.4)) * 0.05 : 0,
        )
        if (s && abs(along) < c.half + 0.8 && i % 4 === 1) hold(u, w)
      }
    }
  }
  add("band", band.x, band.z, marchers(band))
  add("band", drums.x, drums.z, marchers(drums))

  // ---------------------------------------------------------------- fifty cents
  // Out by the curb, where the customers are. `u` runs along the sidewalk and
  // `v` toward the street.
  const lemons = (c: typeof geese) => {
    const off = c.half + 3.4,
      ox = c.x + c.dx * off,
      oz = c.z + c.dz * off,
      ax = -c.dz,
      az = c.dx,
      fx = -c.dx,
      fz = -c.dz,
      X = (u: number, v: number) => ox + ax * u + fx * v,
      Z = (u: number, v: number) => oz + az * u + fz * v
    return (t: number) => {
      const y = foot(ox, oz)
      put(-1 - people.stand, ox, y, oz, 2.4, fx, fz, 0, -1, 0)
      mind(X(-0.6, 0), y, Z(-0.6, 0))
      mind(X(0.6, 0), y, Z(0.6, 0))
      who(
        floor(t / 5) % 3 ? K.dress : armsToo,
        X(-0.6, -1),
        Z(-0.6, -1),
        fx,
        fz,
        0,
        t,
        0.2,
        2,
      )
      // The one with the sign jumps up and down whenever anybody comes past.
      const jump = floor(t / 7) % 2
      who(
        jump ? arms : K.walk + 8,
        X(2, 0.7),
        Z(2, 0.7),
        fx,
        fz,
        0,
        t,
        0.8,
        1.9,
        jump ? abs(sin(t * 7)) * 0.45 : 0,
      )
      // One customer after another.
      for (let i = 0; i < 3; i++) {
        const s = (t + i * 11) % 33,
          n = floor((t + i * 11) / 33) * 3 + i,
          inn = ease(s / 6),
          out = ease((s - 12) / 6),
          going = inn < 1 || out > 0,
          u = -0.2 - (1 - inn) * 10 + out * 10,
          v = 1.7 + i * 0.12
        if (s > 18) continue
        who(
          any(n),
          X(u, v),
          Z(u, v),
          going ? ax : -fx,
          going ? az : -fz,
          going ? 2.2 : 0,
          t,
          noise(n + 2),
        )
      }
    }
  }
  for (const [x, z] of [
    [-560, -330],
    [-2648, 380],
    [60, 420],
    [-1890, 210],
  ]) {
    const c = midway(x, z)
    add(
      "lemonade",
      c.x + c.dx * (c.half + 3.4),
      c.z + c.dz * (c.half + 3.4),
      lemons(c),
      "warm",
    )
  }

  // -------------------------------------------------------------- clean windows
  const wash = (t: number, x: number, z: number) => {
    const side = z > stateLine(x) ? 1 : -1,
      // Up, a while at the glass, down, along a bit.
      s = t % 40,
      up = ease(s / 5) * (1 - ease((s - 33) / 5)) * 1.9,
      u = x + sin(s * 0.9) * 0.4
    put(-1 - people.ladder, x, foot(x, z), z, 5, 0, side, 0, -1, 0, -0.16)
    mind(x, foot(x, z), z)
    who(
      up > 0.4 ? -1 - people.washer : K.walk + 4,
      up > 0.4 ? u : x - 0.4,
      z - side * 0.55,
      0,
      side,
      0,
      t,
      0.5,
      SIZE,
      up,
    )
    if (up > 1.8)
      for (let i = 0; i < 3; i++) {
        const q = (t * 0.9 + i / 3) % 1
        glow(
          u + sin(i * 4) * 0.5,
          foot(x, z) + 4.2 - q * q * 4,
          z + side * 0.2,
          0.12,
          0xcff2ff,
        )
      }
  }
  for (const [x, side] of [
    [-342, 1],
    [-702, -1],
    [-812, 1],
  ])
    add("windows", x, stateLine(x) + side * (FRONT - 1.5), wash)

  // -------------------------------------------------------------- the question
  const ask = (t: number, x: number, z: number) => {
    const span = 52,
      s = t % span,
      n = floor(t / span),
      // Two times in three.
      yes = noise(n * 3.1) < 0.67,
      told = 19
    if (s > 46) return
    const walk = ease(s / 6),
      px = x - 9 * (1 - walk)
    // One of them.
    if (s < 7.5 || (!yes && s > told + 3)) {
      const away = !yes ? ease((s - told - 6) / 14) * 16 : 0
      who(
        K.walk,
        px - away,
        z,
        away ? -1 : 1,
        0,
        s < 6 ? 1.7 : away ? 1.2 : 0,
        t,
        0.44,
      )
    } else if (s < told + 1.4 || !yes)
      who(-1 - people.kneel, x, z, 1, 0, 0, t, 0.44)
    else who(arms, x, z, 1, 0, 0, t, 0.44, SIZE, abs(sin(t * 6)) * 0.4)
    // The other one.
    const back = !yes ? ease((s - told - 2) / 12) * 14 : 0,
      shake = !yes && s > told && s < told + 2 ? sin(t * 12) * 0.4 : 0
    who(
      yes && s > told ? armsToo : K.dress,
      px + 1.7 + back,
      z,
      back ? 1 : -1,
      shake,
      s < 6 || back ? 1.7 : 0,
      t,
      0.13,
      SIZE,
      yes && s > told ? abs(sin(t * 6 + 1)) * 0.5 : 0,
    )
    // Everybody nearby pretends not to look, and then doesn't pretend.
    for (let i = 0; i < 9; i++) {
      const a = 0.5 + i * 0.62,
        r = 5.6 + (i % 3) * 1.1,
        u = x + 0.8 + cos(a) * r,
        w = z + sin(a) * r * 0.8,
        see = s > 8 + i * 0.5,
        wild = yes && s > told + 0.4 && s < 40
      who(
        wild ? (i % 2 ? arms : armsToo) : any(i + 60),
        u,
        w,
        see ? x - u : cos(i * 9),
        see ? z - w : sin(i * 9),
        0,
        t,
        noise(i + 60),
        SIZE,
        wild ? abs(sin(t * 7 + i)) * 0.3 : 0,
      )
    }
    if (yes && s > told && s < 42)
      for (let i = 0; i < 26; i++) {
        const q = ((s - told) * 0.34 + i / 26) % 1,
          a = i * 2.4
        glow(
          x + 0.8 + cos(a) * (0.8 + q * 3.4),
          foot(x, z) + 3 + sin(q * PI) * 3.4,
          z + sin(a) * (0.8 + q * 3.4),
          0.2,
          [0xff4a6a, 0xffd04a, 0xfff6ec, 0xff9ab0][i % 4],
        )
      }
    // A small gray cloud, for the other answer.
    else if (!yes && s > told && s < told + 9)
      for (let i = 0; i < 5; i++)
        glow(
          x + (i - 2) * 0.36,
          foot(x, z) + 3.1 + (i % 2) * 0.2,
          z,
          0.44,
          0x8a84a0,
        )
  }
  // By the water, where the tables stop.
  for (const x of [-1345, -1420, -2010]) {
    const [u, w] = shore.reduce((a, b) =>
      abs(b[0] - x) < abs(a[0] - x) ? b : a,
    )
    add("question", u, w + 1, ask)
  }

  // -------------------------------------------------------- the beat, on foot
  const beat = (from: number, to: number, off: number, form: number) => {
    const long = abs(to - from)
    return (t: number) => {
      const d = (t * 1.15 + off * 40) % (long * 2),
        back = d > long,
        at = back ? long * 2 - d : d,
        x = from + at * (to > from ? 1 : -1),
        way = (back ? -1 : 1) * (to > from ? 1 : -1)
      for (const q of [0, 1]) {
        const u = x - way * q * 0.25,
          z = stateLine(u) + (way > 0 ? 6.3 : -6.3) + q * 1.25
        who(form, u, z, way, 0, 1.15, t + q * 0.4, 0.35 + q * 0.4)
      }
    }
  }
  const pair = beat(-190, -590, 0, -1 - people.officer),
    more = beat(-1060, -640, 1, -1 - people.officer)
  // Long beats have more than one place to notice them from.
  let walked = -1
  for (const x of [-250, -390, -530])
    add("beat", x, stateLine(x), (t) => {
      if (walked === t) return
      walked = t
      pair(t)
    })
  add("beat", -850, stateLine(-850), more)

  // ------------------------------------------------------------- on the lake path
  // Friends at the edge of it, who wave at anybody running.
  const cheer = (t: number, x: number, z: number) => {
    const wave = t % 13 < 3.4
    for (let i = 0; i < 3; i++)
      who(
        wave ? (i % 2 ? armsToo : arms) : any(i + 90),
        x + i * 1.35,
        z + (i % 2) * 0.6,
        -0.2 + i * 0.2,
        -1,
        0,
        t,
        noise(i + 90),
        SIZE,
        wave ? abs(sin(t * 5 + i)) * 0.2 : 0,
      )
  }
  for (const q of [0.18, 0.42, 0.6, 0.8]) {
    const i = floor(q * shore.length),
      [x, z] = shore[i]
    add("cheer", x, z + 2.7, cheer)
  }
  // ------------------------------------------------------------------ snow days
  const fight = (t: number, x: number, z: number) => {
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1,
        u = x + side * (6 + (i % 3)),
        w = z + (i - 2.5) * 1.7,
        s = (t + i * 0.7) % 3.2
      who(
        s < 1.1 ? (i % 2 ? arms : armsToo) : any(i + 30),
        u + sin(t * 0.7 + i) * 1.2,
        w,
        -side,
        0,
        0,
        t,
        noise(i + 30),
      )
      const q = (s - 1) / 0.9
      if (q > 0 && q < 1)
        glow(
          u - side * q * 12,
          foot(x, z) + 2 + sin(q * PI) * 2.2,
          w + sin(i) * q,
          0.26,
          0xfdfdff,
        )
    }
    put(K.snowman, x, foot(x, z), z + 7, 3.6, 0, -1, 0, 3, 0.4)
  }
  add("snowballs", -1236, -84, fight, "snow")
  add("snowballs", -1420, -44, fight, "snow")

  // ---------------------------------------------------------- finding them a spot
  // The nearest clear bit of ground, a few metres each way.
  const spots = new Map<Scene, P2>(),
    steady = new Set(["geese", "band", "beat", "windows", "lemonade", "cheer"])
  function spot(s: Scene): P2 {
    const [x, z] = s.at
    if (steady.has(s.what)) return s.at
    const had = spots.get(s)
    if (had) return had
    if (!solid.ready) return s.at
    let best: P2 = [x, z],
      cost = 1e9
    const room = 4
    for (let r = 0; r <= 18; r += 1.5)
      for (let a = 0; a < 6.2; a += r ? 0.5 : 9) {
        const u = x + cos(a) * r,
          w = z + sin(a) * r
        let bad = 0
        for (let i = -room; i <= room; i += 1)
          for (let j = -room; j <= room; j += 1)
            if (solid.at(u + i, w + j)) bad++
        const c = bad * 3 + r
        if (c < cost) {
          cost = c
          best = [u, w]
        }
      }
    spots.set(s, best)
    return best
  }
  return {
    draw(
      t: number,
      eye: Look,
      snow: boolean,
      reach: number,
      to: { put: Put; glow: Glow; mind: Mind },
    ) {
      put = to.put
      glow = to.glow
      mind = to.mind
      holding = 0
      snowy = snow
      const far = FAR * min(1.6, reach)
      for (const s of scenes) {
        if (abs(s.at[0] - eye.x) > far || abs(s.at[1] - eye.z) > far) continue
        if (s.when && (s.when === "snow") !== snow) continue
        const [x, z] = spot(s)
        s.go(t, x, z)
      }
    },
    // Whoever is in the road just now.
    inRoad: () => holding,
    road: inRoad,
    // Where each one is, for a camera or a check.
    scenes: () =>
      scenes.map((s) => ({ what: s.what, at: spot(s), when: s.when })),
  }
}
