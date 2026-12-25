import { fish, model } from "./angling"
import type { Bit, Prop } from "./engine"
import {
  any,
  bag,
  clamp,
  dust,
  ease,
  frame,
  wrap,
  type Field,
  type Sport,
} from "./play"
import { earn } from "./purse"
import { gear, lakeLog, reachedSite, sighted } from "./tackle"
import { animal, live, pickLife, place, study, type Animal } from "./lakelife"
import { shove, sightline, sites, solids, type Solid } from "./wrecks"

// Going under, anywhere there is lake. The bottom is worked out from where the
// shore really is, a patch at a time as somebody swims over it, and the same
// spot always has the same things lying on it. It is built out east past the
// rooms, with the surface at 640, and comes back up wherever they do.
const { sin, cos, abs, min, max, PI, hypot, atan2, floor, exp, round } = Math
const X = 18000,
  TOP = 640,
  CELL = 4,
  SIDE = 6,
  PATCH = CELL * SIDE
// The same number for the same spot, every time.
const lot = (x: number, z: number, k = 0) => {
  const s = sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453
  return s - floor(s)
}
const wavy = (x: number, z: number) =>
  sin(x * 0.061 + z * 0.023) * 0.5 +
  sin(z * 0.083 - x * 0.031 + 1.7) * 0.3 +
  sin(x * 0.19 + z * 0.17) * 0.2
type Thing = {
  name: string
  worth: number
  // How common it is, and how deep it has to be.
  often: number
  deep: number
  // Seconds of digging before it comes free.
  dig?: number
  // Stays where it is: looking at it is the prize.
  stays?: boolean
  said?: string
  bits: Bit[]
}
const chest = (ink: number, lid: number): Bit[] => [
  [0, 0, 0, 1.3, 0.6, 0.8, ink],
  [0, 0.6, -0.1, 1.34, 0.34, 0.7, lid, 0, 0, 0.25],
  [0, 0.05, 0.41, 0.24, 0.5, 0.06, 0xffd04a, 0.6],
  [-0.5, 0, 0, 0.12, 0.64, 0.86, 0xffd04a, 0.35],
  [0.5, 0, 0, 0.12, 0.64, 0.86, 0xffd04a, 0.35],
  [0, 0.62, 0.3, 1, 0.12, 0.2, 0xffe88a, 1],
]
const wheel = (z: number): Bit[] =>
  [0, 1, 2, 3].map((i): Bit => [
    0,
    0.36,
    z,
    0.07,
    0.74,
    0.2,
    0x2a2440,
    0,
    0,
    (i * PI) / 4,
  ])
export const things: Thing[] = [
  {
    name: "Sunglasses",
    worth: 15,
    often: 9,
    deep: 0,
    said: "The lake is mostly these.",
    bits: [
      [-0.2, 0.05, 0, 0.3, 0.2, 0.05, 0x2a2440, 0.3],
      [0.2, 0.05, 0, 0.3, 0.2, 0.05, 0x2a2440, 0.3],
      [0, 0.16, 0, 0.7, 0.05, 0.05, 0xc5203a, 0.5],
    ],
  },
  {
    name: "Somebody’s phone",
    worth: 25,
    often: 6,
    deep: 0,
    said: "Eleven percent battery. Unbelievable.",
    bits: [
      [0, 0, 0, 0.4, 0.7, 0.1, 0x2a2440, 0.2],
      [0, 0.08, 0.05, 0.3, 0.5, 0.03, 0x7ee0ff, 1],
    ],
  },
  {
    name: "A Terrace pitcher",
    worth: 30,
    often: 6,
    deep: 2,
    bits: [
      [0, 0, 0, 0.4, 0.6, 0.4, 0xd8f0f4, 0.4],
      [0.28, 0.16, 0, 0.16, 0.34, 0.08, 0xd8f0f4, 0.4],
    ],
  },
  {
    name: "A class ring",
    worth: 60,
    often: 3,
    deep: 3,
    bits: [
      [0, 0, 0, 0.4, 0.4, 0.14, 0xffd04a, 0.5],
      [0, 0.4, 0, 0.2, 0.16, 0.18, 0xc5203a, 0.9],
    ],
  },
  {
    name: "A Terrace chair",
    worth: 70,
    often: 3,
    deep: 3,
    said: "The sunburst kind. They’ve been looking for this.",
    bits: [
      [0, 0.5, 0, 0.8, 0.1, 0.8, 0xffb03a, 0.5],
      [0, 0.6, -0.4, 0.8, 0.9, 0.08, 0xffb03a, 0.5],
      ...[-0.34, 0.34].flatMap((x): Bit[] =>
        [-0.34, 0.34].map((z): Bit => [
          x,
          0,
          z,
          0.07,
          0.5,
          0.07,
          0xffb03a,
          0.3,
        ]),
      ),
    ],
  },
  {
    name: "A bicycle",
    worth: 50,
    often: 3,
    deep: 2,
    dig: 1,
    said: "Locked, too. To nothing.",
    bits: [
      ...wheel(-0.6),
      ...wheel(0.6),
      [0, 0.7, 0, 0.08, 0.1, 1, 0x3f8a5a, 0.2],
      [0, 0.6, 0.45, 0.08, 0.6, 0.08, 0x3f8a5a, 0.2],
      [0, 1.15, 0.45, 0.6, 0.07, 0.07, 0x2a2440],
      [0, 1, -0.3, 0.16, 0.08, 0.3, 0x2a2440],
    ],
  },
  {
    name: "An outboard motor",
    worth: 90,
    often: 2,
    deep: 6,
    dig: 1.4,
    bits: [
      [0, 0.9, 0, 0.5, 0.6, 0.7, 0x26407c, 0.2],
      [0, 0, 0, 0.18, 1, 0.24, 0x3a3448],
      [0, 0, -0.24, 0.5, 0.12, 0.08, 0xcfd2e4, 0.3],
    ],
  },
  {
    name: "A crew oar",
    worth: 80,
    often: 2,
    deep: 4,
    bits: [
      [0, 0.1, 0, 0.12, 0.12, 3.6, 0xc99a62],
      [0, 0, 2, 0.5, 0.26, 0.9, 0xc5203a, 0.4],
    ],
  },
  {
    name: "An anchor",
    worth: 110,
    often: 2,
    deep: 7,
    dig: 1.6,
    bits: [
      [0, 0.1, 0, 0.16, 1.5, 0.16, 0x5a5468],
      [0, 0.1, 0, 1.2, 0.18, 0.18, 0x5a5468],
      [-0.6, 0.2, 0, 0.16, 0.44, 0.16, 0x5a5468],
      [0.6, 0.2, 0, 0.16, 0.44, 0.16, 0x5a5468],
      [0, 1.6, 0, 0.5, 0.14, 0.14, 0x5a5468],
    ],
  },
  {
    name: "A ship’s bell",
    worth: 160,
    often: 1.2,
    deep: 9,
    dig: 1.8,
    bits: [
      [0, 0, 0, 0.9, 0.24, 0.9, 0xc99a3a, 0.4],
      [0, 0.24, 0, 0.7, 0.4, 0.7, 0xd8a840, 0.4],
      [0, 0.64, 0, 0.4, 0.2, 0.4, 0xe0b84a, 0.4],
    ],
  },
  {
    name: "A chest",
    worth: 260,
    often: 1.4,
    deep: 6,
    dig: 2.4,
    bits: chest(0x7a4a2c, 0x8f5a34),
  },
  {
    name: "An iron strongbox",
    worth: 420,
    often: 0.5,
    deep: 14,
    dig: 3,
    bits: chest(0x3f4a5e, 0x5a6278),
  },
]
const GOT = "madison-dredged"
const taken = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(GOT) ?? "[]") ?? []
  } catch {
    return []
  }
}
export function plunge(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(60),
    // Lit like the inside of something, which is how the lake gets its colour.
    bright = (bits: Bit[]) => e.make(bits, "bright"),
    from = w.from ?? { x: -1300, z: -420, y: 0, yaw: PI, boat: false },
    body = kit.figure(w.body),
    motes = kit.keep(dust(e, 520)),
    fins = [-1, 1].map(() =>
      bright([[0, -0.5, 0.06, 0.26, 0.6, 0.06, 0x24b0c8, 0.3]]),
    ),
    // The underside of the boat they came off, if there was one.
    boat = bright([
      [0, -0.5, 0, 2.2, 0.6, 6, 0x26407c],
      [0, -0.4, 3.4, 1.4, 0.5, 1.2, 0x26407c],
      [0, 0.1, 0, 2.4, 0.3, 6.2, 0xfff1e2, 0.3],
      [0, -6, 1, 0.07, 6, 0.07, 0xffd04a, 0.7],
      [0, -6.2, 1, 0.4, 0.4, 0.4, 0xffd04a, 1],
    ]),
    had = new Set(taken())
  boat.show(from.boat)
  // How far it is to the bank, near enough, on an eight-metre grid.
  const banks = new Map<string, number>()
  const bank = (i: number, j: number) => {
    const key = i + "," + j,
      was = banks.get(key)
    if (was !== undefined) return was
    const u = i * 8,
      v = j * 8
    let far = 150
    if (e.height(u, v) > -0.3) far = 0
    else
      search: for (const r of [5, 10, 17, 26, 38, 54, 76, 108])
        for (let a = 0; a < 12; a++)
          if (
            e.height(u + cos((a * PI) / 6) * r, v + sin((a * PI) / 6) * r) >
            -0.3
          ) {
            far = r
            break search
          }
    banks.set(key, far)
    return far
  }
  const deep = (x: number, z: number) => {
    const u = x / 8,
      v = z / 8,
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      far =
        (bank(i, j) * (1 - a) + bank(i + 1, j) * a) * (1 - b) +
        (bank(i, j + 1) * (1 - a) + bank(i + 1, j + 1) * a) * b
    return (
      0.5 +
      (1 - exp(-far / 30)) * 11 +
      clamp((far - 60) / 90) * 9 -
      wavy(x, z) * min(2, far * 0.05)
    )
  }
  const bed = (x: number, z: number) => TOP - deep(x, z),
    // Where something is drawn, which is a long way from where it is.
    at = (x: number) => X + x - from.x
  // ------------------------------------------------------- a patch of bottom
  type Lying = {
    what: Thing
    key: string
    prop: Prop
    x: number
    z: number
    dug: number
    got: number
  }
  type Swimmer = {
    prop: Prop
    f: (typeof fish)[number]
    home: [number, number]
    r: number
    off: number
    size: number
    x: number
    y: number
    z: number
    yaw: number
    shy: number
    met: boolean
  }
  type Patch = {
    land: Prop
    lying: Lying[]
    school: Swimmer[]
    beasts: Animal[]
    coins: { x: number; y: number; z: number; key: string }[]
  }
  const patches = new Map<string, Patch>()
  const lay = (i: number, j: number): Patch => {
    const x0 = i * PATCH,
      z0 = j * PATCH,
      base = bed(x0, z0),
      bits: Bit[] = [],
      put = (x: number, z: number, b: Bit) => {
        const c = [...b] as unknown as Bit
        c[0] += x - x0
        c[1] += bed(x, z) - base
        c[2] += z - z0
        bits.push(c)
      }
    for (let a = 0; a < SIDE; a++)
      for (let b = 0; b < SIDE; b++) {
        const x = x0 + (a + 0.5) * CELL,
          z = z0 + (b + 0.5) * CELL,
          d = deep(x, z),
          g = lot(x, z),
          ink = d > 15 ? 0x6a6a5a : d < 2.6 || g > 0.93 ? 0x7a7a80 : 0xc8b48a,
          shade = 0.86 + g * 0.22,
          c =
            (min(255, ((ink >> 16) & 255) * shade) << 16) |
            (min(255, ((ink >> 8) & 255) * shade) << 8) |
            min(255, (ink & 255) * shade)
        put(x, z, [0, -5, 0, CELL + 0.02, 5, CELL + 0.02, c])
        // Stones: a few everywhere, more of them close to the bank.
        if (g > (d < 5 ? 0.55 : 0.84))
          for (let n = 0; n < 2; n++) {
            const s = 0.4 + lot(x, z, n + 1) * (d < 5 ? 1.1 : 1.9)
            put(
              x + lot(x, z, n + 5) * 3 - 1.5,
              z + lot(x, z, n + 9) * 3 - 1.5,
              [
                0,
                -0.25,
                0,
                s,
                s * 0.66,
                s * 0.8,
                n ? 0x5a6278 : 0x6a7288,
                0,
                g * 6 + n,
              ],
            )
          }
        // Weed likes light, so it stops where the light does.
        if (d > 2 && d < 11 && lot(z, x) > 0.42)
          for (let n = 0; n < 2 + floor(g * 3); n++)
            put(
              x + lot(x, z, n + 20) * 3.6 - 1.8,
              z + lot(x, z, n + 30) * 3.6 - 1.8,
              [
                0,
                -0.2,
                0,
                0.24,
                min(d - 0.6, 1.4 + lot(x, z, n + 40) * 3.6),
                0.1,
                n % 2 ? 0x3f8a4a : 0x5aa84f,
                0.08,
                n,
                0.12,
              ],
            )
        // Mussels, which got here in boats and stayed.
        if (d > 3 && g < 0.12)
          for (let n = 0; n < 4; n++)
            put(x + n * 0.4 - 0.8, z + lot(x, z, n) - 0.5, [
              0,
              -0.02,
              0,
              0.18,
              0.12,
              0.26,
              n % 2 ? 0x3a3448 : 0xd8d0c0,
              0.1,
              n * 1.3,
            ])
        // A tree that came down off the bank a long time ago.
        if (d > 2.5 && d < 9 && g > 0.36 && g < 0.375) {
          put(x, z, [0, 0.1, 0, 0.7, 0.7, 8, 0x5a4234, 0, g * 60, 0.05])
          for (let n = 0; n < 3; n++)
            put(x + n - 1, z + n * 1.2 - 1, [
              0,
              0.5,
              0,
              0.22,
              1.8,
              0.22,
              0x4a3426,
              0,
              n,
              0.4,
            ])
        }
      }
    const land = bright(bits)
    land.at(at(x0), base, z0)
    const lying: Lying[] = [],
      school: Swimmer[] = [],
      coins: Patch["coins"] = []
    // One thing on about half of them, by how deep it is.
    const lx = x0 + 3 + lot(i, j, 3) * (PATCH - 6),
      lz = z0 + 3 + lot(i, j, 4) * (PATCH - 6),
      d = deep(lx, lz),
      key = i + "," + j
    if (lot(i, j, 1) < 0.58 && d > 1.6 && !had.has(key)) {
      const can = things.filter((t) => t.deep <= d)
      let n = lot(i, j, 2) * can.reduce((s, t) => s + t.often, 0)
      const what = can.find((t) => (n -= t.often) < 0) ?? can[0],
        prop = bright(what.bits)
      prop.at(at(lx), bed(lx, lz) - 0.05, lz, lot(i, j, 6) * 6, 0.1, 0.08)
      lying.push({ what, key, prop, x: lx, z: lz, dug: 0, got: 0 })
    }
    if (lot(i, j, 11) < 0.4)
      for (let n = 0; n < 5; n++) {
        const a = lot(i, j, 12) * 6.28,
          x = x0 + PATCH / 2 + cos(a) * (n - 2) * 2.4,
          z = z0 + PATCH / 2 + sin(a) * (n - 2) * 2.4,
          name = key + "c" + n
        if (deep(x, z) > 1.8 && !had.has(name))
          coins.push({
            x,
            z,
            y: bed(x, z) + 0.9 + sin(n * 1.3) * 0.4,
            key: name,
          })
      }
    if (lot(i, j, 21) < 0.62 && d > 2) {
      const small = fish.filter((s) => s.high < 7),
        big = fish.filter((s) => s.high >= 7),
        huge = d > 8 && lot(i, j, 22) < 0.42,
        pool = huge ? big : small,
        kind = pool[floor(lot(i, j, 23) ** 1.6 * pool.length)],
        n = huge ? 1 : 3 + floor(lot(i, j, 24) * 4)
      for (let q = 0; q < n; q++)
        school.push({
          prop: bright(model(kind)),
          f: kind,
          home: [x0 + PATCH / 2, z0 + PATCH / 2],
          r: (huge ? 11 : 6) * (0.75 + lot(q, i, j) * 0.5),
          off: (q / n) * (huge ? 6 : 1.3) + i,
          size:
            (huge ? 1.6 + min(3, kind.high * 0.05) : 0.9) *
            (0.85 + lot(q, j) * 0.3),
          x: x0 + PATCH / 2,
          y: bed(x0 + PATCH / 2, z0 + PATCH / 2) + 1.5,
          z: z0 + PATCH / 2,
          yaw: 0,
          shy: 0,
          met: false,
        })
    }
    // And one or two of whatever else lives at that depth.
    const beasts: Animal[] = []
    for (let q = 0; q < 2; q++) {
      if (lot(i, j, 31 + q) > 0.42) continue
      const x = x0 + 4 + lot(i, j, 33 + q) * (PATCH - 8),
        z = z0 + 4 + lot(i, j, 35 + q) * (PATCH - 8),
        l = pickLife(deep(x, z), lot(i, j, 37 + q))
      if (l) beasts.push(animal(l, bright(l.bits), x, z, lot(i, j, 39 + q) * 9))
    }
    return { land, lying, school, beasts, coins }
  }
  const lift = (p: Patch) => {
    p.land.drop()
    p.lying.forEach((v) => v.prop.drop())
    p.school.forEach((v) => v.prop.drop())
    p.beasts.forEach((v) => v.prop.drop())
  }
  let x = from.x,
    z = from.z,
    y = TOP - 1.4,
    yaw = from.yaw,
    pitch = 0.4,
    vx = 0,
    vy = -2.2,
    vz = 0,
    roll = 0,
    kick = 0,
    breath = 1,
    t = 0,
    puff = 0.4,
    worth = 0,
    lowest = 0,
    // What they are wearing: air, fins, lamp, bag and something that beeps.
    lit = 0,
    looking: Animal | null = null,
    ping = 0,
    warned = false,
    gone = false,
    black = 0,
    cut = true,
    dig: Lying | null = null,
    said = "",
    until = 0
  const lungs = [1, 2.1, 3.6, 5.4][gear("dive.tank")],
    kicks = 1 + gear("dive.fins") * 0.14,
    lamp = 0.55 + gear("dive.lamp") * 0.35,
    finer = 1 + gear("dive.bag") * 0.12,
    nose = [46, 80, 130, 220][gear("dive.finder")],
    log = lakeLog(),
    // The wrecks. Only the ones near enough to matter are ever built.
    wrecks = sites.map((s) => ({
      s,
      prop: null as Prop | null,
      walls: [] as Solid[],
      gone: hypot(s.at[0] - from.x, s.at[1] - from.z) > 1500,
      found: log.sites.includes(s.id),
    }))
  const names: string[] = [],
    met = new Set<string>(),
    bubbles: number[][] = [],
    keep = (key: string) => {
      had.add(key)
      try {
        // The oldest go back down in the end, so the lake never runs out.
        localStorage.setItem(GOT, JSON.stringify(Array.from(had).slice(-900)))
      } catch {}
    }
  const up = (why = "") => {
    if (gone) return
    gone = true
    // A better bag holds on to more of it.
    if (black) worth = round(worth * (0.5 + gear("dive.bag") * 0.16))
    if (worth) earn("diving", min(400, worth), names[0] ?? "Off the bottom")
    w.sound("splash")
    w.done({
      score: worth,
      text:
        why ||
        (names.length
          ? `Brought up ${names.length > 2 ? names.length + " things" : names.join(" and ").toLowerCase()}. ${round(lowest)} m down.`
          : `${round(lowest)} m down and back.`),
      rows: [],
      to: { x, z, yaw },
    })
  }
  w.sound("splash")
  return {
    frame(dt, now) {
      t += dt
      // The patches round here, one new one a frame.
      const pi = floor(x / PATCH),
        pj = floor(z / PATCH)
      let laid = cut ? -99 : 0
      for (const [a, b] of around) {
        const key = pi + a + "," + (pj + b)
        if (patches.has(key) || laid > 0) continue
        laid++
        patches.set(key, lay(pi + a, pj + b))
      }
      patches.forEach((p, key) => {
        const [i, j] = key.split(",").map(Number)
        if (max(abs(i - pi), abs(j - pj)) < 4) return
        lift(p)
        patches.delete(key)
      })
      const go = !black && !gone,
        rise = go ? (k.main ? 1 : 0) - (k.second ? 1 : 0) : 0,
        fwd = go ? max(-0.4, k.y) : 0,
        turn = go ? k.x : 0,
        power = 5.6 * kicks
      yaw -= turn * dt * 1.8 + k.dx * 2.4
      pitch = ease(pitch, clamp(rise * 0.8, -0.85, 0.85), 3, dt)
      vx += (sin(yaw) * fwd * power - vx) * (1 - exp(-1.8 * dt))
      vz += (cos(yaw) * fwd * power - vz) * (1 - exp(-1.8 * dt))
      vy += (rise * power * 0.78 - vy) * (1 - exp(-(t < 1 ? 0.8 : 2.2) * dt))
      if (dig) vx = vz = vy = 0
      const nx = x + vx * dt,
        nz = z + vz * dt
      // Too shallow to be under is as good as a wall.
      if (deep(nx, nz) > 1.5) {
        x = nx
        z = nz
      } else {
        vx *= -0.2
        vz *= -0.2
        if (t > 1.5) up("Ran out of deep water.")
      }
      y += vy * dt
      const low = bed(x, z) + 0.8
      if (y < low) {
        y = low
        vy = max(0, vy)
      }
      // Round the wrecks, not through them.
      for (const q of wrecks)
        if (q.prop) {
          const me: [number, number, number] = [x, y, z]
          if (!shove(me, q.walls, 0.6)) continue
          if (me[0] !== x) vx = 0
          if (me[2] !== z) vz = 0
          ;[x, y, z] = me
        }
      const down = TOP - y
      lowest = max(lowest, down)
      const speed = hypot(vx, vy, vz)
      kick += dt * (2.4 + speed * 1.5)
      roll = ease(roll, turn * 0.42, 4, dt)
      // A good lungful is most of a minute, and digging uses it up.
      if (go) breath = clamp(breath - dt / ((dig ? 34 : 48) * lungs))
      if (breath < 0.25 && !warned) {
        warned = true
        w.sound("whistle")
        w.shout("Go up", true)
      }
      if (breath <= 0 && !black) {
        black = 0.01
        w.sound("gasp")
      }
      if (black) {
        black += dt
        y += (2 + black * 3) * dt
      }
      if (y > TOP - 0.55 && t > 1)
        up(black ? "Up just in time. Some of it slipped." : "")
      // ------------------------------------------------------ what is down here
      dig = null
      let nearest: Lying | null = null,
        best = 40
      patches.forEach((p) => {
        for (const h of p.lying) {
          if (h.got) {
            h.got += dt
            if (h.what.stays) continue
            h.prop.show(h.got < 1.2)
            h.prop.at(
              at(x),
              y + 0.6 + h.got,
              z,
              now * 4,
              0,
              0,
              max(0.02, 1 - h.got * 0.8),
            )
            continue
          }
          const d = hypot(x - h.x, z - h.z, y - bed(h.x, h.z) - 0.6)
          if (d < best) {
            best = d
            nearest = h
          }
          if (d > 3.2 || !go) {
            h.dug = max(0, h.dug - dt)
            continue
          }
          if (h.what.dig && h.dug < h.what.dig) {
            if (!rise && abs(fwd) < 0.2) {
              dig = h
              h.dug += dt
              if (Math.random() < dt * 10)
                bubbles.push([
                  h.x + any(-1, 1),
                  bed(h.x, h.z),
                  h.z + any(-1, 1),
                  0.2,
                  1,
                ])
            }
            continue
          }
          h.got = 0.001
          if (!h.what.stays) keep(h.key)
          names.push(h.what.name)
          worth += round(h.what.worth * finer)
          w.shout(`${h.what.name}  +${round(h.what.worth * finer)}`)
          if (h.what.said) f.small = h.what.said
          w.sound(h.what.worth > 200 ? "all" : "found")
        }
        for (let i = p.coins.length - 1; i >= 0; i--) {
          const c = p.coins[i]
          if (hypot(x - c.x, y - c.y, z - c.z) > 1.9) continue
          p.coins.splice(i, 1)
          keep(c.key)
          worth += 5
          w.sound("coin")
        }
        for (const s of p.school) {
          const a = now * (1.1 / s.r) * (0.7 + s.f.wild * 0.4) + s.off,
            near = hypot(s.x - x, s.y - y, s.z - z)
          s.shy = ease(s.shy, near < 5 && s.size < 3 ? 1 : 0, 2.5, dt)
          const r = s.r + s.shy * 5,
            tx = s.home[0] + cos(a) * r,
            tz = s.home[1] + sin(a) * r * 0.8,
            px = s.x,
            pz = s.z,
            q = cut ? 1 : 1 - exp(-3 * dt)
          s.x += (tx - s.x) * q
          s.z += (tz - s.z) * q
          s.y +=
            (min(
              TOP - 0.8,
              bed(s.x, s.z) +
                1 +
                s.size * 0.5 +
                (sin(now * 0.4 + s.off * 2) + 1) * 1.1,
            ) -
              s.y) *
            q
          if (hypot(s.x - px, s.z - pz) > 0.0005)
            s.yaw +=
              wrap(atan2(s.x - px, s.z - pz) - s.yaw) * (1 - exp(-6 * dt))
          s.prop.at(
            at(s.x),
            s.y,
            s.z,
            s.yaw + sin(now * (7 - s.size * 0.7) + s.off * 5) * 0.16,
            0,
            0,
            s.size,
          )
          if (near < 4 + s.size && !s.met) {
            s.met = true
            if (!met.has(s.f.id)) {
              met.add(s.f.id)
              worth += round(4 + s.f.high)
              w.shout(s.f.name)
            }
          }
        }
      })
      // -------------------------------------------------- what else lives here
      const you: [number, number, number] = [x, y, z],
        beasts: Animal[] = []
      patches.forEach((p) => {
        for (const a of p.beasts) {
          live(a, now, dt, you, bed, TOP, cut)
          place(a, now, at)
          beasts.push(a)
        }
      })
      const was = looking
      looking = go
        ? study(beasts, dt, you, [sin(yaw), cos(yaw)], (a) => {
            const fresh = sighted(a.l.id),
              pays = fresh ? a.l.worth : round(a.l.worth * 0.25)
            worth += pays
            w.shout(`${a.l.name}  +${pays}`)
            w.sound(fresh ? "all" : "found")
            said = a.l.said
            until = now + 5
          })
        : null
      if (looking && looking !== was) w.sound("tick")
      // ------------------------------------------------------------ the wrecks
      let near_: (typeof wrecks)[number] | null = null,
        far_ = 1e9
      for (const q of wrecks) {
        const [sx, sz] = q.s.at,
          d = hypot(sx - x, sz - z)
        if (d < 85 && !q.prop) {
          q.prop = bright(q.s.bits)
          q.prop.at(at(sx), bed(sx, sz) - 0.3, sz, 0)
          q.walls = solids(q.s.bits, sx, bed(sx, sz) - 0.3, sz)
        } else if (d > 120 && q.prop) {
          q.prop.drop()
          q.prop = null
        }
        if (!q.found && d < q.s.wide + 5 && down > 2) {
          q.found = true
          reachedSite(q.s.id)
          worth += 120
          w.shout(`${q.s.name}  +120`)
          w.sound("all")
          said = q.s.said
          until = now + 7
        }
        if (!q.found && d < far_) {
          far_ = d
          near_ = q
        }
      }
      // The finder ticks faster the closer something is.
      if (near_ && far_ < nose * 3 && gear("dive.finder")) {
        ping -= dt
        if (ping < 0) {
          ping = max(0.35, far_ / 90)
          w.sound("tick")
        }
      }
      // --------------------------------------------------------------- drawing
      const lying = clamp(speed / 3, 0.25, 1) * (PI / 2 - 0.12),
        lean = lying - pitch * (0.5 + speed * 0.08),
        flap = sin(kick * 2.2) * (0.24 + min(0.3, speed * 0.05)),
        fx = sin(yaw),
        fz = cos(yaw),
        hx = at(x),
        by = y - 0.7 * cos(lean) - 0.1
      body.pose({
        x: hx,
        y: by,
        z,
        yaw,
        pitch: lean,
        roll,
        floor: -90,
        size: 1,
        swing: [
          0,
          -0.6 * clamp(speed / 3),
          dig ? 1.2 + sin(now * 14) * 0.5 : 2.6 * clamp(speed / 4),
          dig ? 1.2 - sin(now * 14) * 0.5 : 2.6 * clamp(speed / 4),
          flap,
          -flap,
        ],
        side: [0, 0, -0.25, 0.25, 0, 0],
      })
      fins.forEach((q, i) => {
        const s = i ? 0.15 : -0.15
        q.at(
          hx + fx * 0.12 * sin(lean) + cos(yaw) * s,
          by + 0.12 * cos(lean),
          z + fz * 0.12 * sin(lean) - sin(yaw) * s,
          yaw,
          lean + (i ? flap : -flap) * 1.6,
          0,
        )
      })
      boat.at(at(from.x), TOP + 0.2, from.z, from.yaw)
      puff -= dt
      if (puff < 0) {
        puff = any(2.4, 4)
        for (let i = 0; i < 4; i++)
          bubbles.push([
            x + fx * 0.8 + any(-0.2, 0.2),
            y + 0.2 + i * 0.16,
            z + fz * 0.8 + any(-0.2, 0.2),
            any(0.08, 0.18),
            0,
          ])
      }
      motes.draw(dt, -1e9, (put) => {
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i]
          b[1] += (b[4] ? 0.7 : 3.2) * dt
          b[0] += sin(now * 5 + i) * dt * 0.5
          if (b[1] > TOP || (b[4] && (b[4] -= dt * 0.8) <= 0)) {
            bubbles[i] = bubbles[bubbles.length - 1]
            bubbles.pop()
            continue
          }
          put(at(b[0]), b[1], b[2], b[3], b[4] ? 0xc8b48a : 0xd8f8ff, 0.6)
        }
        patches.forEach((p) => {
          for (const c of p.coins)
            put(
              at(c.x),
              c.y,
              c.z,
              0.26 + abs(sin(now * 2 + c.x)) * 0.14,
              0xffd04a,
              1,
            )
          // A thread of light over anything worth having.
          for (const h of p.lying)
            if (!h.got && hypot(h.x - x, h.z - z) < nose)
              for (let i = 0; i < 6; i++)
                put(
                  at(h.x) + sin(now + i * 0.9) * 0.4,
                  bed(h.x, h.z) + 1.4 + ((now * 0.9 + i) % 6) * 0.8,
                  h.z + cos(now + i * 0.9) * 0.4,
                  0.15,
                  0xffe88a,
                  1,
                )
        })
        for (let i = 0; i < 70; i++) {
          const round_ = (v: number, c: number, q: number) =>
            ((((v - c) % q) + q * 1.5) % q) - q / 2 + c
          put(
            at(round_(i * 7.31 + sin(now * 0.2 + i), x, 26)),
            min(TOP - 0.2, round_(i * 3.17 - now * 0.1, y, 14)),
            round_(i * 5.77 + now * 0.2, z, 26),
            0.045,
            0xbfe8e8,
            0.6,
          )
        }
      })
      const far = k.aspect < 1 ? 6.6 : 5.4,
        ex = x - fx * far,
        ez = z - fz * far,
        ey = min(
          TOP - 0.4,
          max(
            y + 1.5 - pitch * 2,
            bed(ex, ez) + 0.8,
            // Over anything between the camera and the diver, not through it.
            ...[0.3, 0.55, 0.8].map(
              (s) =>
                (bed(x - fx * far * s, z - fz * far * s) +
                  0.7 -
                  (y + 0.4) * (1 - s)) /
                s,
            ),
          ),
        ),
        q = cut ? 1 : 1 - exp(-4 * dt),
        near__ = wrecks.flatMap((v) => (v.prop ? v.walls : [])),
        clear = (a: number, b: number, c: number) =>
          sightline([x, y + 0.4, z], [a, b, c], near__),
        c0 = clear(ex, ey, ez),
        want = [
          at(x + (ex - x) * c0),
          y + 0.4 + (ey - y - 0.4) * c0,
          z + (ez - z) * c0,
        ],
        look = [at(x + fx * 5), y + 0.3 + pitch * 3, z + fz * 5]
      for (const i of [0, 1, 2]) {
        f.eye[i] += (want[i] - f.eye[i]) * q
        f.look[i] += (look[i] - f.look[i]) * q
      }
      {
        // Still in the way, so straight there.
        const [a, b, c] = f.eye,
          u = a - at(0)
        if (near__.length && clear(u, b, c) < 1)
          for (const i of [0, 1, 2]) f.eye[i] = want[i]
      }
      cut = false
      f.fov = k.aspect < 1 ? 76 : 58
      f.roll = -roll * 0.12
      f.room = true
      f.away = true
      // On by itself, once there is a reason for it.
      lit = ease(lit, clamp((down - 6) / 6) * lamp, 2, dt)
      f.torch = lit
      f.big = round(down) + " m"
      const n = nearest as Lying | null
      f.small = dig
        ? "Digging. Hold still"
        : breath < 0.25
          ? "Go up for air"
          : looking
            ? `Looking at something. Keep it in front of you ${".".repeat(1 + floor(looking.seen * 3))}`
            : now < until
              ? said
              : near_ && far_ < nose * 3
                ? `Something big, ${round(far_)} m ${bearing(yaw, near_.s.at[0] - x, near_.s.at[1] - z)}`
                : n
                  ? n.what.dig && best < 3.2
                    ? "Let go of everything to dig"
                    : `Something ${round(best)} m away`
                  : worth
                    ? `${worth} curds’ worth`
                    : "Look for a thread of light"
      f.bar = breath
      f.lo = 0.25
      f.hi = 1
      f.main = "Up"
      f.second = "Down"
      return f
    },
    drop() {
      fins.forEach((q) => q.drop())
      boat.drop()
      patches.forEach(lift)
      wrecks.forEach((q) => q.prop?.drop())
      patches.clear()
      kit.drop()
    },
  }
}
// Which way something is, for somebody facing the way they are facing.
const bearing = (yaw: number, dx: number, dz: number) => {
  const a = wrap(atan2(dx, dz) - yaw)
  return abs(a) < 0.5
    ? "ahead"
    : abs(a) > 2.5
      ? "behind you"
      : a > 0
        ? "to your left"
        : "to your right"
}
// Nearest first, so what is underneath is there before what is ahead.
const around = Array.from({ length: 49 }, (_, i) => [
  (i % 7) - 3,
  floor(i / 7) - 3,
]).sort((a, b) => hypot(a[0], a[1]) - hypot(b[0], b[1]))
