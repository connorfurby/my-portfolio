import { armOf, armPaint, modelOf, type Arm } from "./arms"
import { quad, rally } from "./autos"
import { sport } from "./cycles"
import type { Bit, Engine, Figure, Free, Prop } from "./engine"
import {
  ease,
  gait,
  HITLONG,
  outfit,
  person,
  stance,
  struck,
  turned,
} from "./figures"
import {
  dressArm,
  fitted,
  reticleOf,
  sightLine,
  type Fitted,
  type Reticle,
} from "./gear"
import { gliders, myGlider } from "./gliders"
import { gunplay, type Landed } from "./gunplay"
import {
  aHeal,
  bitsOf,
  boxes,
  cells,
  crateBits,
  feedOf,
  feeds,
  heals,
  inside,
  landings,
  lobs,
  loose,
  nameOf,
  pad,
  worth,
  type Box,
  type Feed,
  type Item,
} from "./loot"
import * as m from "./models"
import type { Hands } from "./siege"
import type { SoundName } from "./sound"
import type { Tops } from "./tops"
import type { Ground } from "./walk"
import { dressed, type Look } from "./wardrobe"
import { EDGE, waysOf } from "./wayfinding"
import { ride, roll, sprung, type Rolling, type Sprung } from "./wheels"

// Fifty people get on the 80. It flies over the city, everybody jumps, and one
// of them walks home. The glass in front of it is LastBus.tsx, and what there is
// to find is in loot.ts.
const { sin, cos, max, min, hypot, atan2, PI, abs, floor, round, sqrt, exp } =
  Math
const random = () => Math.random()
type P2 = [number, number]
type V3 = [number, number, number]
export const RIDERS = 50
export const SLOTS = 5
const HIGH = 480,
  NEAR = 150,
  // How long each ring waits, how long it closes for, how wide it ends up, and
  // what the cold does to anybody outside it, a second.
  rings: [number, number, number, number][] = [
    [55, 50, 520, 1],
    [45, 45, 300, 2],
    [38, 38, 165, 4],
    [30, 32, 85, 7],
    [24, 28, 38, 10],
    [18, 25, 14, 14],
    [10, 22, 0.5, 20],
  ],
  WIDE = 2600
const names =
  "Theo Maya Dee Sam June Owen Priya Nils Rosa Lou Kit Ada Finn Ivy Otis Wren Hugo Tess Milo Nora Gus Lena Ravi Bea Cole Zora Ezra Faye Hank Isla Jonah Kiki Leif Mabel Nico Opal Pax Quinn Remy Skye Toby Uma Vince Willa Xan Yara Zeke Dot Bram".split(
    " ",
  )
export type Who = {
  id: number
  name: string
  me: boolean
  x: number
  y: number
  z: number
  vy: number
  yaw: number
  pitch: number
  pace: number
  beat: number
  duck: number
  hp: number
  warm: number
  // On the bus, in the air, on the ground, or gone.
  at: "bus" | "air" | "ground" | "out"
  place: number
  outs: number
  dealt: number
  chests: number
  arm: Item & { kind: "arm" }
  ammo: number
  load: number
  since: number
  slow: number
  // Coming down: from, to, how far along and how long it takes.
  from: V3
  to: V3
  drop: number
  long: number
  leap: number
  path: P2[]
  step: number
  goal: "loot" | "ring" | "hunt" | "wait"
  wait: number
  chest: Chest | null
  see: Who | null
  look: number
  sure: number
  ox: number
  oy: number
  side: number
  sore: number
  hit: number
  by: Who | null
  stuck: number
  heal: number
  nerve: number
  // Shoved by something, and wearing off.
  kx: number
  kz: number
  // Sent flying on the way out.
  fling: { vx: number; vy: number; vz: number; t: number } | null
  body: Figure | null
  gun: Prop | null
  silk: Prop | null
  held: string
  duel: { foe: Who; left: number } | null
  // When they touched down.
  landed: number
}
export type Chest = {
  x: number
  y: number
  z: number
  yaw: number
  crate: boolean
  kind: Box
  // On a roof, where only somebody with a glider gets to it.
  up: boolean
  // Still coming down.
  high: number
  open: boolean
  // How far up the lid is, and whether what was in it is out yet.
  lift: number
  out: Item[] | null
  prop: Prop | null
  lid: Prop | null
  silk: Prop | null
}
type Lying = {
  id: number
  item: Item
  // Where it is off to, while it is still in the air.
  vx?: number
  vz?: number
  bounced?: boolean
  x: number
  y: number
  z: number
  vy: number
  born: number
  prop: Prop | null
  // Where its feet should end up.
  floor: number
  // Put down on purpose, so it isn't picked straight back up.
  left?: boolean
}
export type Car = Rolling & {
  kind: number
  y: number
  sit: Sprung
  hp: number
  prop: Prop | null
  steer: number
  dead: number
}
type Shot = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  drop: number
  hurt: number
  blast: number
  by: Who
  to: Who | null
  ink: number
  seen: number[]
  // Something thrown, which does its own thing when it lands.
  lob?: "foam" | "freeze" | "spring" | "fort"
  // What fired it, for anything it does besides.
  arm?: Arm
  prop?: Prop
}
type Wall = { x: number; y: number; z: number; yaw: number; prop: Prop }
type Trace = { a: V3; b: V3; ink: number; life: number }
export type Ring = { x: number; z: number; r: number }
const vehicles: {
  name: string
  bits: Bit[]
  long: number
  wide: number
  top: number
  go: number
  turn: number
  grip: number
  hp: number
  // Sitting out in the open.
  seat?: [number, number]
}[] = [
  {
    name: "Pickup",
    bits: m.pickup,
    long: 2.7,
    wide: 1.05,
    top: 27,
    go: 10,
    turn: 1.7,
    grip: 6,
    hp: 320,
  },
  {
    name: "Rally car",
    bits: rally,
    long: 2.1,
    wide: 1,
    top: 33,
    go: 14,
    turn: 2,
    grip: 5,
    hp: 240,
  },
  {
    name: "Four-wheeler",
    bits: quad,
    long: 1.2,
    wide: 0.75,
    top: 25,
    go: 15,
    turn: 2.5,
    grip: 7,
    hp: 180,
    seat: [0.5, -0.2],
  },
  {
    name: "Sport bike",
    bits: sport,
    long: 1.3,
    wide: 0.4,
    top: 37,
    go: 17,
    turn: 2.1,
    grip: 8,
    hp: 140,
    seat: [0.42, -0.3],
  },
]
export type Told = {
  phase: "lobby" | "bus" | "air" | "ground" | "out" | "over"
  alive: number
  outs: number
  hp: number
  warm: number
  slot: number
  slots: (Item | null)[]
  ammo: number
  mag: number
  spare: number
  feed: Record<Feed, number>
  reticle: Reticle
  // The storm: which ring, what it is doing, and how long that takes.
  ring: number
  closing: boolean
  left: number
  outside: boolean
  far: number
  place: number
  near: { word: string; item: Item | null; key: boolean } | null
  busy: { word: string; at: number } | null
  high: number
  glide: boolean
  // Miles an hour, and whether it is going up.
  fast: number
  rising: boolean
  car: { name: string; hp: number; kmh: number } | null
  watch: string | null
  where: string
}
export type Royale = ReturnType<typeof royale>
export function royale(w: {
  engine: Pick<
    Engine,
    "height" | "make" | "figure" | "swarm" | "empty" | "traffic" | "fell"
  > &
    Partial<Pick<Engine, "flash">>
  ground: Ground
  tops: Tops | null
  hard: number
  quick?: boolean
  gusty?: boolean
  look: Look
  first: boolean
  upright?(): boolean
  sfx(s: SoundName): void
  shout(text: string, long?: number): void
  news(text: string, kind: "me" | "them" | "ring"): void
  // Somebody is out of it, or has won it.
  over(place: number): void
  ended(name: string): void
}) {
  const { engine, ground, tops } = w,
    town = waysOf(ground),
    dust = engine.swarm(2800),
    fits = fitted(),
    paint = armPaint(),
    pace = w.quick ? 0.78 : 1
  engine.empty([EDGE.x0 - 400, EDGE.x1 + 400, EDGE.z0 - 400, EDGE.z1 + 400])
  engine.traffic(false)
  // -------------------------------------------------------------- the ground
  const walls: Wall[] = [],
    inWall = (b: Wall, x: number, z: number, room: number) => {
      const p = x - b.x,
        q = z - b.z
      return (
        abs(p * cos(b.yaw) - q * sin(b.yaw)) < 4.6 + room &&
        abs(p * sin(b.yaw) + q * cos(b.yaw)) < 0.5 + room
      )
    },
    WALL = 2,
    roofAt = (x: number, z: number) => {
      const t = tops?.tall(x, z) ?? 0
      return t > 2.4 ? max(0, engine.height(x, z)) + t : -1
    },
    // What somebody whose feet are at y would be standing on. Null is a wall.
    under = (x: number, z: number, y: number): number | null => {
      let h = ground.floor(x, z, y + 0.25)
      const r = roofAt(x, z)
      if (r > 0 && y > r - 1.1 && (h === null || r > h)) h = r
      if (h === null && r < 0) {
        const g = engine.height(x, z)
        // Down onto something low from above. From beside it, it's a wall.
        if (g < 0) h = -1.25
        else {
          const up = g + max(1.4, tops?.tall(x, z) ?? 0)
          if (y > up - 0.6) h = up
        }
      }
      for (const b of walls)
        if (inWall(b, x, z, 0.1)) {
          if (y > b.y + WALL - 0.7) h = max(h ?? -9, b.y + WALL)
          else return null
        }
      return h
    },
    can = (x: number, z: number, y: number, r = 0.3) => {
      if (x < EDGE.x0 || x > EDGE.x1 || z < EDGE.z0 || z > EDGE.z1) return false
      for (let i = 0; i < 4; i++)
        if (
          under(
            x + (i === 0 ? r : i === 1 ? -r : 0),
            z + (i === 2 ? r : i === 3 ? -r : 0),
            y,
          ) === null
        )
          return false
      return true
    },
    solid = (x: number, y: number, z: number) => {
      const g = engine.height(x, z),
        t = tops?.tall(x, z) ?? 0,
        low = ground.low(x, z)
      if (y < WALL + 60)
        for (const b of walls)
          if (y < b.y + WALL && y > b.y - 1 && inWall(b, x, z, 0)) return true
      if (low === null) return y < g || (t > 1.4 && y < max(0, g) + t)
      if (y < low - 0.3) return true
      if (!(t > 1.4 && y < max(0, g) + t)) return false
      return y > (ground.over(x, z, low + 1.6) ?? low + 1.8)
    },
    clear = (a: V3, b: V3) => {
      const n = Math.ceil(hypot(b[0] - a[0], b[2] - a[2]) / 1)
      for (let i = 1; i < n; i++) {
        const f = i / n
        if (
          solid(
            a[0] + (b[0] - a[0]) * f,
            a[1] + (b[1] - a[1]) * f,
            a[2] + (b[2] - a[2]) * f,
          )
        )
          return false
      }
      return true
    }
  // ----------------------------------------------------------- the 80's route
  const line: { a: P2; b: P2; yaw: number; long: number; secs: number } =
      (() => {
        const ax = -1450 + (random() - 0.5) * 1300,
          az = 40 + (random() - 0.5) * 420,
          turn = random() * PI * 2,
          reach = (s: number) => {
            let l = 0
            while (
              l < 3000 &&
              ax + sin(turn) * s * l > EDGE.x0 &&
              ax + sin(turn) * s * l < EDGE.x1 &&
              az + cos(turn) * s * l > EDGE.z0 &&
              az + cos(turn) * s * l < EDGE.z1
            )
              l += 20
            return l
          },
          p = reach(-1),
          q = reach(1),
          long = p + q
        return {
          a: [ax - sin(turn) * p, az - cos(turn) * p],
          b: [ax + sin(turn) * q, az + cos(turn) * q],
          yaw: turn,
          long,
          secs: max(22, min(44, long / 72)),
        }
      })(),
    bus = { x: line.a[0], y: HIGH + 40, z: line.a[1], t: 0, on: true },
    busProp = engine.make(
      [
        ...m.bus,
        // Its number down both sides, the right way round from each.
        ...[-1, 1].flatMap((side) =>
          ["111101111101111", "111101101101111"].flatMap((d, i) =>
            d
              .split("")
              .flatMap((on, k): Bit[] =>
                on === "0"
                  ? []
                  : [
                      [
                        side * 1.52,
                        0.52 + (4 - floor(k / 3)) * 0.28,
                        -side * (i * 1.2 - 1.1 + (k % 3) * 0.28) - 1,
                        0.06,
                        0.28,
                        0.28,
                        0xc5203a,
                        0.3,
                      ],
                    ],
              ),
          ),
        ),
        // What holds it up: a rotor at each end, and a good deal of optimism.
        [0, 4.2, 5.4, 0.5, 1.6, 0.5, 0x8f88a0],
        [0, 4.2, -6, 0.5, 1.6, 0.5, 0x8f88a0],
        [-1.9, 1.6, -7.6, 0.9, 0.9, 2.4, 0xc5203a],
        [1.9, 1.6, -7.6, 0.9, 0.9, 2.4, 0xc5203a],
        [-1.9, 1.7, -9, 0.6, 0.6, 0.6, 0xffb03c, 1],
        [1.9, 1.7, -9, 0.6, 0.6, 0.6, 0xffb03c, 1],
        [-3.6, 1.7, 0, 4.4, 0.24, 3, 0xfff1e2],
        [3.6, 1.7, 0, 4.4, 0.24, 3, 0xfff1e2],
        [-5.6, 1.7, 0, 0.4, 0.9, 3, 0xc5203a],
        [5.6, 1.7, 0, 0.4, 0.9, 3, 0xc5203a],
      ],
      "bright",
    ),
    blade: Bit[] = [
      [0, 0, 0, 11, 0.12, 0.7, 0x2a2350],
      [0, 0, 0, 0.7, 0.12, 11, 0x2a2350],
      [-5.2, 0.02, 0, 0.6, 0.14, 0.72, 0xffd04a, 0.8],
      [5.2, 0.02, 0, 0.6, 0.14, 0.72, 0xffd04a, 0.8],
    ],
    blades = [engine.make(blade), engine.make(blade)]
  // --------------------------------------------------------------- the storm
  const circles: Ring[] = [{ x: -1400, z: 0, r: WIDE }]
  {
    const f = 0.3 + random() * 0.4,
      x = line.a[0] + (line.b[0] - line.a[0]) * f,
      z = line.a[1] + (line.b[1] - line.a[1]) * f,
      first = town.any(
        max(-2750, min(-60, x + (random() - 0.5) * 500)),
        max(-160, min(480, z + (random() - 0.5) * 200)),
        120,
      ) ?? [-1500, 0]
    circles.push({ x: first[0], z: first[1], r: rings[0][2] })
    for (let i = 1; i < rings.length; i++) {
      const c = circles[i],
        [px, pz] = town.any(c.x, c.z, (c.r - rings[i][2]) * 0.94) ?? [c.x, c.z]
      circles.push({ x: px, z: pz, r: rings[i][2] })
    }
  }
  const storm = { i: 0, t: 0, closing: false, x: -1400, z: 0, r: WIDE },
    whole = rings.reduce((a, r) => a + r[0] + r[1], 0) * pace,
    aim = () => circles[min(circles.length - 1, storm.i + 1)],
    outside = (x: number, z: number) =>
      hypot(x - storm.x, z - storm.z) > storm.r
  // ------------------------------------------------------------ what's lying
  let serial = 0,
    clock = 0
  const chests: Chest[] = [],
    lying: Lying[] = [],
    cars: Car[] = [],
    pads: { x: number; y: number; z: number; prop: Prop }[] = []
  const chestAt = (x: number, z: number, kind: Box = "trunk", roof = false) => {
    if (chests.some((c) => hypot(c.x - x, c.z - z) < 9)) return null
    // Backed up against a wall, if there is one.
    let yaw = random() * PI * 2,
      px = x,
      pz = z
    if (!roof)
      find: for (let r = 1; r < 6; r += 0.5)
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * PI * 2
          if (ground.low(x + sin(a) * r, z + cos(a) * r) !== null) continue
          yaw = a + PI
          px = x + sin(a) * max(0, r - 1.1)
          pz = z + cos(a) * max(0, r - 1.1)
          break find
        }
    const y = roof ? roofAt(px, pz) : ground.low(px, pz)
    if (y === null) return null
    const c: Chest = {
      x: px,
      y,
      z: pz,
      yaw,
      crate: false,
      kind,
      up: roof,
      high: 0,
      open: false,
      lift: 0,
      out: null,
      prop: null,
      lid: null,
      silk: null,
    }
    chests.push(c)
    return c
  }
  const lay = (item: Item, x: number, z: number, y?: number, born = -9) => {
    const f = y ?? ground.low(x, z)
    if (f === null) return
    lying.push({
      id: ++serial,
      item,
      x,
      y: f,
      z,
      vy: 0,
      born,
      prop: null,
      floor: f,
    })
  }
  // Thrown from one place to another, along a proper curve.
  const toss = (item: Item, from: V3, to: V3, up = 4, left = false): Lying => {
    const long =
        (up + sqrt(max(0, up * up + 2 * 16 * (from[1] - to[1])))) / 16 || 0.3,
      l: Lying = {
        id: ++serial,
        item,
        x: from[0],
        y: from[1],
        z: from[2],
        vx: (to[0] - from[0]) / long,
        vz: (to[2] - from[2]) / long,
        vy: up,
        born: clock,
        prop: null,
        floor: to[1],
        left: left || undefined,
      }
    lying.push(l)
    return l
  }
  const strew = (x: number, z: number) =>
    loose().forEach((i, k) => lay(i, x + k * 1.1, z + k * 0.5))
  // One golden trunk at each of the good stops, and a couple more besides.
  for (const s of landings) {
    for (let i = 0; i < (s.hot > 6 ? 2 : 1); i++) {
      const p = town.any(...s.at, 60)
      if (p) chestAt(...p, i ? "trunk" : "gold")
    }
    for (let i = 0; i < s.hot * 0.5; i++) {
      const p = town.any(...s.at, 80)
      if (p) chestAt(...p)
    }
    for (let i = 0; i < s.hot * 0.7; i++) {
      const p = town.any(...s.at, 85)
      if (p) strew(...p)
    }
  }
  // Then something in every block of the map, so nowhere is a bad place to land.
  {
    const each = 96
    for (let x = EDGE.x0 + each / 2; x < EDGE.x1; x += each)
      for (let z = EDGE.z0 + each / 2; z < EDGE.z1; z += each) {
        const p = town.any(x, z, each * 0.45)
        if (!p || hypot(p[0] - x, p[1] - z) > each * 0.6) continue
        const r = random()
        chestAt(
          ...p,
          r < 0.56
            ? "trunk"
            : r < 0.77
              ? "cooler"
              : r < 0.97
                ? "locker"
                : "gold",
        )
        if (random() < 0.12) strew(...p)
      }
    // And some up on the flat roofs, for people who aim.
    for (let i = 0, n = 0; i < 4000 && n < 44; i++) {
      const x = -2900 + random() * 3200,
        z = -420 + random() * 1100,
        h = roofAt(x, z)
      if (h < 7 || h > 70) continue
      if (
        [
          [2, 0],
          [-2, 0],
          [0, 2],
          [0, -2],
        ].some(([u, v]) => abs(roofAt(x + u, z + v) - h) > 0.2)
      )
        continue
      if (chestAt(x, z, n % 3 ? "trunk" : "gold", true)) n++
    }
  }
  for (let i = 0; i < 1400 && cars.length < 46; i++) {
    const s = landings[floor(random() * landings.length)],
      p = i % 3 ? town.any(...s.at, 150) : town.any(-1400, 0, 1800),
      kind = floor(random() * vehicles.length),
      v = vehicles[kind]
    if (!p || !town.flat(...p)) continue
    if (cars.some((c) => hypot(c.x - p[0], c.z - p[1]) < 45)) continue
    const y = ground.low(...p)!
    let yaw = 0,
      best = 0
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * PI * 2
      let r = 0
      while (r < 40 && can(p[0] + sin(a) * r, p[1] + cos(a) * r, y + 0.6, 1))
        r += 2
      if (r > best) {
        best = r
        yaw = a
      }
    }
    if (best < 16) continue
    cars.push({
      x: p[0],
      z: p[1],
      y,
      yaw,
      long: v.long,
      wide: v.wide,
      v: 0,
      slip: 0,
      deep: 0,
      good: null,
      kind,
      sit: sprung(y),
      hp: v.hp,
      prop: null,
      steer: 0,
      dead: 0,
    })
  }
  // ------------------------------------------------------------- the riders
  const pocket = (): Item & { kind: "arm" } => ({
    kind: "arm",
    id: "zapper",
    rare: 0,
    n: 14,
  })
  const folk: Who[] = Array.from({ length: RIDERS }, (_, i) => ({
    id: i,
    name: i ? names[(i - 1) % names.length] : "You",
    me: !i,
    x: bus.x,
    y: bus.y,
    z: bus.z,
    vy: 0,
    yaw: line.yaw,
    pitch: 0,
    pace: 0,
    beat: random() * 6,
    duck: 0,
    hp: 100,
    warm: 0,
    at: "bus",
    place: 0,
    outs: 0,
    dealt: 0,
    chests: 0,
    arm: pocket(),
    ammo: 14,
    load: 0,
    since: 9,
    slow: 0,
    from: [0, 0, 0],
    to: [0, 0, 0],
    drop: 0,
    long: 1,
    leap: 0,
    path: [],
    step: 0,
    goal: "loot",
    wait: 0,
    chest: null,
    see: null,
    look: random(),
    sure: 0,
    ox: 0,
    oy: 0,
    side: random() < 0.5 ? -1 : 1,
    sore: 9,
    hit: 0,
    by: null,
    stuck: 0,
    heal: 0,
    nerve: random(),
    kx: 0,
    kz: 0,
    fling: null,
    body: null,
    gun: null,
    silk: null,
    held: "",
    duel: null,
    landed: 1e9,
  }))
  const me = folk[0],
    // How far along the line somebody should jump for a spot.
    along = (x: number, z: number) =>
      max(
        0.04,
        min(
          0.96,
          ((x - line.a[0]) * sin(line.yaw) + (z - line.a[1]) * cos(line.yaw)) /
            line.long,
        ),
      )
  // Everybody lands beside a chest of their own, spread over the whole city, with
  // only so many to a stop. Nobody comes down on top of anybody.
  const full = new Map<string, number>(),
    bound: P2[] = [],
    spare = () => {
      let best: Chest | null = null,
        most = -1e9,
        name = ""
      for (let i = 0; i < 26; i++) {
        const c = chests[floor(random() * chests.length)]
        if (c.up || c.open || c.crate) continue
        if (bound.some((p) => hypot(p[0] - c.x, p[1] - c.z) < 34)) continue
        const u = along(c.x, c.z),
          off = hypot(
            c.x - line.a[0] - (line.b[0] - line.a[0]) * u,
            c.z - line.a[1] - (line.b[1] - line.a[1]) * u,
          ),
          stop = landings.find(
            (s) => hypot(s.at[0] - c.x, s.at[1] - c.z) < 110,
          ),
          had = stop ? (full.get(stop.name) ?? 0) : 0
        if (stop && had >= 1 + floor(stop.hot / 4)) continue
        const v =
          (stop ? stop.hot * 7 : 0) -
          had * 26 -
          max(0, off - 650) * 0.5 -
          hypot(c.x - circles[1].x, c.z - circles[1].z) * 0.05 +
          random() * 130
        if (v > most) {
          most = v
          best = c
          name = stop?.name ?? ""
        }
      }
      if (best && name) full.set(name, (full.get(name) ?? 0) + 1)
      return best as Chest | null
    },
    send_ = (f: Who, c: Chest | null) => {
      const [x, z] = c
        ? [c.x + sin(c.yaw) * 1.6, c.z + cos(c.yaw) * 1.6]
        : (town.any(-1400, 0, 1500) ?? [-1500, 0])
      bound.push([x, z])
      f.to = [x, ground.low(x, z) ?? c?.y ?? 0, z]
      f.chest = c
      return [x, z] as P2
    }
  for (const f of folk) {
    if (f.me) continue
    const [x, z] = send_(f, spare())
    f.leap = along(x, z) - random() * 0.05
  }
  // Whoever is still in the air and headed for the same corner as the player goes
  // somewhere else, past the first two.
  const elbows = (x: number, z: number) => {
    const near = folk
      .filter(
        (f) => !f.me && f.at === "air" && hypot(f.to[0] - x, f.to[2] - z) < 80,
      )
      .sort((a, b) => b.drop - a.drop)
    for (const f of near.slice(2)) {
      send_(f, spare())
      f.from = [f.x, f.y, f.z]
      f.drop = 0
      f.long = max(4, f.long * 0.6)
    }
  }
  // ------------------------------------------------------------- how it goes
  const kit: {
      slots: (Item | null)[]
      slot: number
      last: number
      feed: Record<Feed, number>
    } = {
      slots: [null, null, null, null, null],
      slot: 0,
      last: 0,
      feed: { light: 0, shells: 0, medium: 0, heavy: 0 },
    },
    shots: Shot[] = [],
    traces: Trace[] = [],
    specks: number[][] = [],
    booms: { x: number; z: number; y: number; life: number }[] = [],
    ping: { at: P2 | null; prop: Prop } = {
      at: null,
      prop: engine.make(
        Array.from({ length: 14 }, (_, i): Bit => [
          0,
          i * 5,
          0,
          0.7,
          2.8,
          0.7,
          i % 2 ? 0x7addd6 : 0xfff6e4,
          1,
        ]),
        "bright",
      ),
    }
  ping.prop.show(false)
  let phase: Told["phase"] = "lobby",
    since = 9,
    loading = 0,
    recoil = 0,
    bloom = 0,
    climb = 0,
    shake = 0,
    swap = 0,
    ads = 0,
    lens = 60,
    spin = 0,
    cool = 0,
    dashT = 0,
    dashWait = 0,
    dx_ = 0,
    dz_ = 0,
    hop = 9,
    off = 0,
    glide = false,
    vx = 0,
    vz = 0,
    // On the ground: which way they are really going, however they are pushing.
    ux = 0,
    uz = 0,
    skid = 0,
    // How far their knees have given, and how fast.
    sag = 0,
    sagV = 0,
    // Under a wing: how fast, which way it points, how far over and how far down.
    air_ = 18,
    head = 0,
    bank = 0,
    nose = 0,
    // How far open it is.
    opened = 0,
    lifted = 0,
    crowded = false,
    vault: { t: number; from: V3; to: V3 } | null = null,
    car: Car | null = null,
    busy: { t: number; full: number; slot: number } | null = null,
    first = w.first,
    sideways = 0,
    sprinting = false,
    lagX = 0,
    lagY = 0,
    tilt = 0,
    lastHit = -9,
    lastWeak = -9,
    lastOut = -9,
    painAt = -9,
    painFrom = 0,
    dealt = 0,
    dealtAt = -9,
    thumbs = false,
    mark: Who | null = null,
    markWeak = false,
    watch: Who | null = null,
    alive = RIDERS,
    nip = 0,
    hum = 0,
    far_ = 0,
    turns = 0,
    asked = 0,
    where = "",
    ran = 0,
    lived = 0,
    chill = 0,
    drops = 0,
    done = false
  const gust = { x: 0, z: 0 },
    // Where the ground is warm enough to fly on.
    warm = [...landings]
      .filter((s) => s.hot > 6)
      .map((s) => ({
        x: s.at[0] + (random() - 0.5) * 60,
        z: s.at[1] + (random() - 0.5) * 60,
        r: 24,
        top: 125,
      })),
    eye: V3 = [bus.x, bus.y + 12, bus.z],
    muzzle: V3 = [0, 0, 0],
    eyes = () => watch ?? me,
    held = () => kit.slots[kit.slot],
    armedNow = () =>
      phase === "ground" && !car && held()?.kind === "arm" ? true : false,
    gp = gunplay({
      make: (b, h) => engine.make(b, h),
      look: w.look,
      sfx: (s) => w.sfx(s),
      floor: (x, z, y) => under(x, z, y) ?? max(0, engine.height(x, z)),
    }),
    looks = new Map<string, { prop: Prop; reticle: Reticle; line: number }>()
  const lookOf = (i: Item) => {
    const k = i.kind + i.id
    let v = looks.get(k)
    if (!v) {
      const arm = i.kind === "arm",
        bits = arm ? modelOf(armOf(i.id), paint[i.id]) : bitsOf(i),
        on: Fitted | undefined = arm ? fits[i.id] : undefined
      v = {
        prop: engine.make(arm ? dressArm(i.id, bits, on) : bits, "bright"),
        reticle: arm ? reticleOf(i.id, on) : "post",
        line: arm ? sightLine(bits, on) : 0,
      }
      v.prop.show(false)
      looks.set(k, v)
    }
    return v
  }
  const showHeld = (on: Item | null) =>
    looks.forEach((v, k) => v.prop.show(!!on && k === on.kind + on.id))
  const puff = (
    x: number,
    y: number,
    z: number,
    n: number,
    c: number,
    by = 1,
  ) => {
    if (hypot(x - eye[0], z - eye[2]) > 220) return
    for (let i = 0; i < n && specks.length < 480; i++) {
      const a = random() * PI * 2,
        v = (1 + random() * 4) * by
      specks.push([
        x,
        y,
        z,
        cos(a) * v,
        (1 + random() * 4) * by,
        sin(a) * v,
        0.4 + random() * 0.5,
        c,
        0.1 + random() * 0.16,
      ])
    }
  }
  const heard = (x: number, z: number, s: SoundName, far = 60) => {
    if (hypot(x - eye[0], z - eye[2]) < far) w.sfx(s)
  }
  // --------------------------------------------------------------- going out
  const spill = (f: Who) => {
    const lot: Item[] = f.me
      ? [
          ...kit.slots.filter((i): i is Item => !!i),
          ...(Object.keys(feeds) as Feed[])
            .filter((k) => kit.feed[k] > 0)
            .map((k): Item => ({
              kind: "feed",
              id: k,
              rare: 0,
              n: kit.feed[k],
            })),
        ]
      : [
          { ...f.arm, n: armOf(f.arm.id).mag },
          cells(feedOf(f.arm.id), 1.3),
          ...(random() < 0.7 ? [aHeal()] : []),
        ]
    lot.forEach((item, i) => {
      const a = (i / lot.length) * PI * 2 + f.id,
        x = f.x + sin(a) * 1.3,
        z = f.z + cos(a) * 1.3,
        y = under(x, z, f.y + 0.3) ?? f.y
      toss(item, [f.x, f.y + 1.2, f.z], [x, y, z], 4 + random() * 1.5)
    })
  }
  const gone = (f: Who, by: Who | null, how: string, weak = false) => {
    if (f.at === "out") return
    f.place = alive--
    f.at = "out"
    f.duel = null
    spill(f)
    if (f.body && !f.me && by && by !== f) {
      // Off their feet and over, before they come apart.
      const l = hypot(f.x - by.x, f.z - by.z) || 1,
        k = 4.5 + min(7, hypot(f.kx, f.kz))
      f.fling = {
        vx: ((f.x - by.x) / l) * k,
        vy: 5.4,
        vz: ((f.z - by.z) / l) * k,
        t: 0,
      }
    } else {
      puff(f.x, f.y + 1.4, f.z, 40, 0xffd04a, 1.3)
      f.body?.show(false)
    }
    f.gun?.show(false)
    f.silk?.show(false)
    if (by && by !== f) {
      by.outs++
      by.see = null
    }
    const far = by ? round(hypot(by.x - f.x, by.z - f.z)) : 0
    w.news(
      by && by !== f
        ? by.me
          ? `You sent ${f.name} home${far > 60 ? ` from ${far} m` : ""}`
          : f.me
            ? `${by.name} sent you home`
            : `${by.name} ${how} ${f.name}`
        : f.me
          ? `The cold got you`
          : `${f.name} ${how}`,
      f.me || by?.me ? "me" : "them",
    )
    if (by?.me) {
      lastOut = clock
      w.sfx("coin")
      if (weak) w.sfx("crit")
      w.shout(`${f.name} is out. ${alive} left`, 1300)
    }
    if (f.me) {
      phase = "out"
      lived = clock
      car = null
      busy = null
      showHeld(null)
      watch = by && by !== me && by.at !== "out" ? by : null
      watch ??= folk.find((o) => o.at === "ground") ?? null
      w.sfx("burstOut")
      w.over(f.place)
    } else if (watch === f)
      watch =
        by && by.at !== "out"
          ? by
          : (folk.find((o) => o.at === "ground") ?? null)
    if (alive <= 1 && !done) {
      done = true
      const last = folk.find((o) => o.at !== "out")
      if (!last) return
      last.place = 1
      if (last.me) {
        phase = "over"
        lived = clock
        w.sfx("won")
        w.over(1)
      } else w.ended(last.name)
    }
  }
  const hurt = (f: Who, n: number, by: Who | null, weak = false) => {
    if (f.at === "out" || f.at === "bus" || done) return
    if (f === me && car) {
      // Whatever they are driving takes most of it.
      car.hp -= n * 0.8
      n *= 0.35
    }
    const by_ = n * (weak ? 1.6 : 1),
      soaked = by ? min(f.warm, by_) : 0
    f.warm -= soaked
    f.hp -= by_ - soaked
    f.heal = 0
    f.hit = HITLONG
    if (by) {
      f.sore = 0
      f.by = by
      by.dealt += by_
    }
    if (f.me) {
      painAt = clock
      if (by) {
        painFrom = atan2(by.x - f.x, by.z - f.z)
        shake = max(shake, min(0.5, n / 50))
        w.sfx(soaked && f.warm <= 0 ? "shatter" : "ouch")
      }
    } else if (by && !f.see && random() < 0.75) {
      f.see = by
      f.sure = 0
      f.look = 0.8
    }
    if (by?.me) {
      dealt = clock - dealtAt > 0.9 ? by_ : dealt + by_
      dealtAt = lastHit = clock
      if (weak) lastWeak = clock
      w.sfx(soaked > 0 && f.warm <= 0 ? "shatter" : weak ? "crit" : "hit")
    }
    if (by && by !== f) {
      const l = hypot(f.x - by.x, f.z - by.z) || 1,
        k = min(3.4, by_ * 0.045)
      f.kx += ((f.x - by.x) / l) * k
      f.kz += ((f.z - by.z) / l) * k
    }
    if (f.hp <= 0) gone(f, by, "sent home", weak)
  }
  // --------------------------------------------------------------- shooting
  const got = {
    at: 0,
    who: null as Who | null,
    weak: false,
    car: null as Car | null,
  }
  const trace = (
    o: V3,
    dx: number,
    dy: number,
    dz: number,
    far: number,
    by: Who,
    wide = 0,
    skip: number[] = [],
  ) => {
    got.at = far
    got.who = null
    got.car = null
    got.weak = false
    for (const f of folk) {
      if (f === by || f.at === "out" || f.at === "bus" || skip.includes(f.id))
        continue
      if (abs(f.x - o[0]) > far || abs(f.z - o[2]) > far) continue
      const low = f.duck * 0.7
      for (const [h, r, weak] of [
        [1.15, 0.62, 0],
        [2.15 - low, 0.44, 1],
      ]) {
        const px = f.x - o[0],
          py = f.y + h - (weak ? 0 : low * 0.4) - o[1],
          pz = f.z - o[2],
          along = px * dx + py * dy + pz * dz
        if (along < 0.3 || along > got.at + 0.6) continue
        const off = hypot(px - dx * along, py - dy * along, pz - dz * along)
        if (off > r + (weak ? wide * 0.3 : wide)) continue
        if (got.who === f && !weak) continue
        got.at = min(got.at, along)
        got.who = f
        got.weak = !!weak
      }
    }
    for (const c of cars) {
      if (c === car || c.dead || abs(c.x - o[0]) > far) continue
      const px = c.x - o[0],
        py = c.y + 0.9 - o[1],
        pz = c.z - o[2],
        along = px * dx + py * dy + pz * dz
      if (along < 0.3 || along > got.at) continue
      if (
        hypot(px - dx * along, py - dy * along, pz - dz * along) >
        c.long * 0.7
      )
        continue
      got.at = along
      got.who = null
      got.weak = false
      got.car = c
    }
    for (let d = 0.8; d < got.at; d += 0.6)
      if (solid(o[0] + dx * d, o[1] + dy * d, o[2] + dz * d)) {
        got.at = d
        got.who = null
        got.car = null
        got.weak = false
        break
      }
    return got
  }
  const aimed: V3 = [0, 0, 0],
    stray = (fx: number, fy: number, fz: number, by: number): V3 => {
      const a = random() * 6.28,
        r = sqrt(random()) * by,
        l = hypot(fx, fz) || 1,
        x = fx + (fz / l) * cos(a) * r,
        y = fy + sin(a) * r,
        z = fz - (fx / l) * cos(a) * r,
        n = hypot(x, y, z)
      aimed[0] = x / n
      aimed[1] = y / n
      aimed[2] = z / n
      return aimed
    },
    face = (f: Who): V3 => [
      sin(f.yaw) * cos(f.pitch),
      -sin(f.pitch),
      cos(f.yaw) * cos(f.pitch),
    ]
  const boom = (
    x: number,
    y: number,
    z: number,
    wide: number,
    n: number,
    by: Who,
    ink = 0xffa04a,
  ) => {
    if (hypot(x - eye[0], z - eye[2]) < 240) gp.boom(x, y, z, wide, ink)
    engine.flash?.(x, y + 1, z, ink, 18, 0.38)
    if (wide > 2.5)
      shake = max(shake, min(0.9, 9 / (4 + hypot(x - me.x, z - me.z))))
    heard(x, z, "boom", 110)
    for (const f of folk) {
      if (f.at === "out" || f.at === "bus") continue
      const d = hypot(f.x - x, f.y + 1.2 - y, f.z - z) - 0.5
      if (d < wide && clear([x, y + 0.6, z], [f.x, f.y + 1.4, f.z])) {
        // Up and away from the middle of it. Handy, for somebody in a hurry.
        const l = hypot(f.x - x, f.z - z) || 1,
          k = (1 - max(0, d) / wide) * min(1.4, 0.5 + n / 90)
        f.kx += ((f.x - x) / l) * 11 * k
        f.kz += ((f.z - z) / l) * 11 * k
        if (f.at === "ground") {
          f.vy = max(f.vy, 8.5 * k)
          f.y += 0.05
          if (f.me) off = max(off, 0.1)
        }
        hurt(f, n * (f === by ? 0.5 : 1) * (1 - 0.5 * max(0, d / wide)), by)
      }
    }
    for (const c of cars) {
      const l = hypot(c.x - x, c.z - z)
      if (c.dead || l > wide + 1.5) continue
      c.hp -= n
      const k = (1 - l / (wide + 1.5)) * 7,
        a = atan2(c.x - x, c.z - z) - c.yaw
      c.v += cos(a) * k
      c.slip += sin(a) * k
    }
  }
  // Whatever has shoved somebody, until it wears off.
  const shoved = (f: Who, dt: number) => {
    const k = hypot(f.kx, f.kz)
    if (k < 0.15) {
      f.kx = f.kz = 0
      return
    }
    if (!step(f, f.kx * dt, f.kz * dt)) f.kx = f.kz = 0
    const e = exp(-dt * (f.vy ? 1.6 : 5.5))
    f.kx *= e
    f.kz *= e
  }
  const wreck = (c: Car) => {
    if (c.dead) return
    c.dead = 1
    boom(c.x, c.y + 1, c.z, 6, 60, me, 0xff7a3a)
    if (car === c) leaveCar()
    c.prop?.drop()
    c.prop = null
  }
  const loadOf = (a: Arm) => a.load
  const send = (
    by: Who,
    o: V3,
    fx: number,
    fy: number,
    fz: number,
    a: Arm,
    n: number,
    wide: number,
    loose_: number,
  ) => {
    if (a.kind === "ray" || a.kind === "chain" || a.kind === "cone") {
      const lot =
          a.kind === "cone" ? 3 : by.me ? (a.many ?? 1) : min(3, a.many ?? 1),
        from: V3 = by.me ? eye : o,
        // Counted from the blaster, not from wherever the camera is.
        reach_ =
          a.far * 1.15 +
          (by.me ? hypot(eye[0] - o[0], eye[1] - o[1], eye[2] - o[2]) : 0)
      for (let i = 0; i < lot; i++) {
        const [dx, dy, dz] = stray(fx, fy, fz, loose_),
          skip: number[] = []
        let at = reach_,
          on: Landed = "air"
        for (let k = 0; k < (a.through ?? 1); k++) {
          const q = trace(
              from,
              dx,
              dy,
              dz,
              reach_,
              by,
              wide + (a.kind === "ray" ? 0 : 0.35),
              skip,
            ),
            { who, weak } = q
          at = q.at
          on = who ? "body" : q.car || at < reach_ - 0.01 ? "wall" : "air"
          if (q.car) {
            q.car.hp -= n
            if (by.me) {
              lastHit = clock
              w.sfx("clang")
            }
            break
          }
          if (!who) break
          skip.push(who.id)
          hurt(
            who,
            (n / (a.kind === "cone" ? 3 : 1)) * (at > a.far * 0.6 ? 0.7 : 1),
            by,
            weak,
          )
          if (a.shove) {
            who.kx += dx * a.shove * 2.4
            who.kz += dz * a.shove * 2.4
          }
          if (a.slow) who.slow = max(who.slow, 1.2)
          if (a.kind === "chain") {
            const next = folk.find(
              (f) =>
                f !== by &&
                !skip.includes(f.id) &&
                f.at === "ground" &&
                hypot(f.x - who.x, f.z - who.z) < 9,
            )
            if (next) hurt(next, n * 0.7, by)
            break
          }
        }
        const end: V3 = [
          from[0] + dx * at,
          from[1] + dy * at,
          from[2] + dz * at,
        ]
        gp.trace(o, end, a, on, by.me)
        if (!by.me && !car && phase === "ground" && gp.near(o, end, eye))
          shake = max(shake, 0.12)
      }
      return
    }
    let to: Who | null = by.see,
      tx = fx,
      ty = fy,
      tz = fz,
      far = 30
    if (by.me) {
      // From the end of the blaster to wherever the sights are.
      const q = trace(eye, fx, fy, fz, 100, by, wide)
      to = q.who
      far = max(5, q.at)
      tx = eye[0] + fx * far - o[0]
      ty = eye[1] + fy * far - o[1]
      tz = eye[2] + fz * far - o[2]
    } else if (to) far = hypot(to.x - o[0], to.z - o[2])
    const l = hypot(tx, ty, tz) || 1,
      v = a.speed ?? 40
    for (let i = 0; i < (a.many ?? 1); i++) {
      const [dx, dy, dz] = stray(tx / l, ty / l, tz / l, i ? 0.06 : loose_)
      shots.push({
        x: o[0],
        y: o[1],
        z: o[2],
        vx: dx * v,
        vy: dy * v + (a.kind === "arc" ? (min(far, 60) / v) * 7 : 0),
        vz: dz * v,
        life: a.kind === "home" ? 4 : 2.8,
        drop: a.kind === "arc" ? 14 : 0,
        hurt: n,
        blast: a.kind === "disc" ? 0 : min(5, a.blast ?? 2),
        by,
        to: a.kind === "home" ? to : null,
        ink: a.ink,
        seen: [],
        arm: a,
      })
    }
  }
  const fire = (i: Item & { kind: "arm" }) => {
    const a = armOf(i.id),
      [fx, fy, fz] = face(me),
      wide = thumbs ? 0.34 : 0.06,
      loose_ =
        a.loose *
        (1 - ads * 0.65) *
        (1 + min(1, me.pace / 9) * 0.5 + bloom + (off > 0.1 ? 0.8 : 0))
    i.n--
    recoil = min(1.4, recoil + a.kick)
    gp.fire(a, {
      muzzle,
      dir: [fx, fy, fz],
      yaw: me.yaw,
      ads,
      first: first || ads > 0.4,
    })
    bloom = min(1.6, bloom + (a.many ? 0.3 : 0.9 / max(2, a.rate)))
    w.sfx(a.sound)
    engine.flash?.(...muzzle, a.ink, 8 + a.kick * 7, 0.08)
    booms.push({ x: me.x, y: me.y, z: me.z, life: 0.5 })
    send(
      me,
      [...muzzle],
      fx,
      fy,
      fz,
      a,
      a.hurt * worth(i.id, i.rare),
      wide,
      loose_,
    )
  }
  const land = (b: Shot) => {
    if (b.lob === "foam") boom(b.x, b.y, b.z, 4.8, 78, b.by, 0xff8ab0)
    else if (b.lob === "freeze") {
      puff(b.x, b.y, b.z, 36, 0xffffff, 1.3)
      heard(b.x, b.z, "freezer", 90)
      for (const f of folk)
        if (
          f.at === "ground" &&
          f !== b.by &&
          hypot(f.x - b.x, f.y - b.y, f.z - b.z) < 6.5
        ) {
          f.slow = 5
          hurt(f, 24, b.by)
        }
    } else if (b.lob === "spring") {
      const y = under(b.x, b.z, b.y + 1) ?? b.y,
        prop = engine.make(pad, "bright")
      prop.at(b.x, y, b.z, 0)
      pads.push({ x: b.x, y, z: b.z, prop })
      heard(b.x, b.z, "shieldUp", 60)
    } else if (b.lob === "fort") {
      const y = under(b.x, b.z, b.y + 1) ?? b.y,
        yaw = atan2(b.vx, b.vz),
        prop = engine.make(m.fort(0xc5203a))
      prop.at(b.x, y - 0.15, b.z, yaw)
      walls.push({ x: b.x, y, z: b.z, yaw, prop })
      if (walls.length > 14) walls.shift()!.prop.drop()
      heard(b.x, b.z, "thump", 60)
    } else {
      boom(b.x, b.y, b.z, b.blast, b.hurt, b.by, b.ink)
      const a = b.arm
      if (a?.slow || a?.chill)
        for (const f of folk)
          if (
            f !== b.by &&
            f.at === "ground" &&
            hypot(f.x - b.x, f.y - b.y, f.z - b.z) < b.blast + 1
          )
            f.slow = max(f.slow, 3)
      // And whatever it comes apart into.
      if (a?.scatter)
        for (let i = 0; i < a.scatter; i++) {
          const q = (i / a.scatter) * PI * 2 + random()
          shots.push({
            x: b.x,
            y: b.y + 0.6,
            z: b.z,
            vx: cos(q) * 5,
            vy: 7 + random() * 3,
            vz: sin(q) * 5,
            life: 2.4,
            drop: 17,
            hurt: b.hurt * 0.35,
            blast: 2.2,
            by: b.by,
            to: null,
            ink: b.ink,
            seen: [],
          })
        }
    }
    b.prop?.drop()
    return true
  }
  const fly = (b: Shot, dt: number) => {
    b.life -= dt
    const v = hypot(b.vx, b.vy, b.vz),
      n = max(1, Math.ceil((v * dt) / 0.6))
    if (b.to && b.to.at !== "out") {
      const dx = b.to.x - b.x,
        dy = b.to.y + 1.3 - b.y,
        dz = b.to.z - b.z,
        l = hypot(dx, dy, dz) || 1,
        k = ease(b.by.me ? 4 : 2.2, dt)
      b.vx += ((dx / l) * v - b.vx) * k
      b.vy += ((dy / l) * v - b.vy) * k
      b.vz += ((dz / l) * v - b.vz) * k
    }
    for (let i = 0; i < n; i++) {
      const q = dt / n
      b.vy -= b.drop * q
      b.x += b.vx * q
      b.y += b.vy * q
      b.z += b.vz * q
      const hit =
        b.lob && b.lob !== "foam" && b.lob !== "freeze"
          ? undefined
          : folk.find(
              (f) =>
                f !== b.by &&
                f.at !== "out" &&
                f.at !== "bus" &&
                !b.seen.includes(f.id) &&
                abs(f.x - b.x) < 0.95 &&
                abs(f.z - b.z) < 0.95 &&
                b.y > f.y - 0.2 &&
                b.y < f.y + 2.8,
            )
      if (!hit && !solid(b.x, b.y, b.z) && b.y > -1.1) continue
      if (!hit) {
        b.x -= b.vx * q
        b.y -= b.vy * q
        b.z -= b.vz * q
      }
      if (b.lob || b.blast) return land(b)
      if (!hit) return true
      hurt(hit, b.hurt, b.by)
      b.seen.push(hit.id)
      if (b.seen.length > 2) return true
    }
    if (b.prop) b.prop.at(b.x, b.y, b.z, clock * 5, clock * 7)
    if (b.life > 0) return false
    return b.lob ? land(b) : true
  }
  // ----------------------------------------------------------- their pockets
  const top = (i: Item) =>
      i.kind === "heal"
        ? heals[i.id].most
        : i.kind === "lob"
          ? lobs[i.id].most
          : i.kind === "feed"
            ? feeds[i.id].most
            : 1,
    // Whether it goes in without having to put anything down.
    fits_ = (i: Item) =>
      i.kind === "feed"
        ? kit.feed[i.id] < feeds[i.id].most
        : kit.slots.some(
            (s) =>
              !s ||
              (s.kind === i.kind &&
                s.kind !== "arm" &&
                s.id === i.id &&
                s.n < top(s)),
          ),
    take = (l: Lying) => {
      const i = l.item
      if (i.kind === "feed") {
        const n = min(i.n, feeds[i.id].most - kit.feed[i.id])
        kit.feed[i.id] += n
        i.n -= n
        if (i.n > 0) return
      } else {
        const same =
          i.kind === "arm"
            ? undefined
            : kit.slots.find(
                (s) => s && s.kind === i.kind && s.id === i.id && s.n < top(s),
              )
        if (same) {
          const n = min(i.n, top(same) - same.n)
          same.n += n
          i.n -= n
          if (i.n > 0) return
        } else {
          let at = kit.slots.findIndex((s) => !s)
          if (at < 0) {
            at = kit.slot
            put(at)
          }
          kit.slots[at] = { ...i }
          // The first blaster goes straight into their hands.
          const now = held()
          if (i.kind === "arm" && (!now || now.kind !== "arm")) hold(at)
          else if (at === kit.slot) swap = 0.3
        }
      }
      l.prop?.drop()
      lying.splice(lying.indexOf(l), 1)
      w.sfx(i.kind === "arm" ? "draw" : "grab")
    },
    put = (at: number) => {
      const i = kit.slots[at]
      if (!i) return
      kit.slots[at] = null
      if (at === kit.slot) loading = spin = 0
      const [fx, , fz] = face(me),
        x = me.x + fx * 1.6,
        z = me.z + fz * 1.6,
        y = under(x, z, me.y + 0.3)
      toss(
        i,
        [me.x, me.y + 1.2, me.z],
        [y === null ? me.x : x, y ?? me.y, y === null ? me.z : z],
        2.6,
        true,
      )
    },
    onGround = (i: Item) => {
      const a = me.yaw + (random() - 0.5) * 1.4,
        x = me.x + sin(a) * 1.8,
        z = me.z + cos(a) * 1.8,
        y = under(x, z, me.y + 0.3)
      toss(
        i,
        [me.x, me.y + 1.2, me.z],
        [y === null ? me.x : x, y ?? me.y, y === null ? me.z : z],
        2.6,
        true,
      )
      w.sfx("toss")
    },
    hold = (at: number) => {
      if (at === kit.slot || at < 0 || at >= SLOTS || busy) return
      kit.last = kit.slot
      kit.slot = at
      loading = spin = 0
      swap = 0.3
      since = 9
      cool = bloom = 0
      w.sfx("draw")
    },
    reload = () => {
      const i = held()
      if (!i || i.kind !== "arm" || loading > 0) return
      const a = armOf(i.id)
      if (i.n >= a.mag || !kit.feed[feedOf(i.id)]) {
        if (!i.n) w.sfx("dry")
        return
      }
      loading = loadOf(a)
      w.sfx("magOut")
    },
    eat = (at: number) => {
      const i = kit.slots[at]
      if (!i || i.kind !== "heal" || busy || car) return false
      const h = heals[i.id]
      if (!(h.hp && me.hp < h.top[0]) && !(h.warm && me.warm < h.top[1])) {
        w.shout("You’re full of that already", 900)
        return false
      }
      busy = { t: 0, full: h.secs, slot: at }
      loading = 0
      w.sfx("fizz")
      return true
    },
    lobIt = (at: number) => {
      const i = kit.slots[at]
      if (!i || i.kind !== "lob" || busy || car || me.at !== "ground") return
      const [fx, fy, fz] = face(me),
        v = i.id === "fort" || i.id === "spring" ? 12 : 25
      if (--i.n <= 0) kit.slots[at] = null
      swap = 0.35
      w.sfx("toss")
      shots.push({
        x: me.x + fx * 0.8,
        y: me.y + 2.2,
        z: me.z + fz * 0.8,
        vx: fx * v,
        vy: fy * v + 5,
        vz: fz * v,
        life: 4,
        drop: 19,
        hurt: 0,
        blast: 0,
        by: me,
        to: null,
        ink: 0xffffff,
        seen: [],
        lob: i.id,
        prop: engine.make(lobs[i.id].bits, "bright"),
      })
    }
  const openChest = (c: Chest, by: Who) => {
    if (c.open || c.high > 0) return
    c.open = true
    by.chests++
    const a = c.yaw,
      lot = inside(c.kind)
    if (c.crate) {
      c.prop?.drop()
      c.prop = null
    }
    if (!by.me) {
      // Whatever suits them best goes with them, and the rest is left.
      c.lift = 1
      let k = 0
      for (const i of lot) {
        if (i.kind === "arm" && i.rare >= f_(by)) {
          const had = by.arm
          by.arm = i
          by.ammo = armOf(i.id).mag
          if (had.rare || had.id !== "zapper")
            lay({ ...had }, c.x + sin(a) * 1.4, c.z + cos(a) * 1.4, c.y)
        } else if (i.kind === "heal") {
          by.hp = min(100, by.hp + heals[i.id].hp)
          by.warm = min(100, by.warm + heals[i.id].warm * (0.4 + w.hard * 0.8))
        } else if (random() < 0.4) {
          const q = a + (k++ - 0.5) * 0.7
          lay(i, c.x + sin(q) * 1.7, c.z + cos(q) * 1.7, c.y)
        }
      }
      return
    }
    w.sfx("chest")
    c.out = lot
    if (c.crate) spew(c)
  }
  // Once the lid is up, out it comes.
  const spew = (c: Chest) => {
    const lot = c.out,
      a = c.yaw,
      ink = c.crate ? 0x7ab8ff : boxes[c.kind as "trunk"].ink
    c.out = null
    if (!lot) return
    puff(c.x, c.y + 0.8, c.z, c.kind === "gold" ? 60 : 30, ink, 1)
    engine.flash?.(c.x, c.y + 1.4, c.z, ink, 12, 0.9)
    lot.forEach((item, i, all) => {
      const q = a + (i - (all.length - 1) / 2) * 0.62,
        x = c.x + sin(q) * 1.9,
        z = c.z + cos(q) * 1.9,
        y = under(x, z, c.y + 0.4)
      toss(
        item,
        [c.x, c.y + 0.7, c.z],
        [
          y === null ? c.x + sin(a) : x,
          y ?? c.y,
          y === null ? c.z + cos(a) : z,
        ],
        5 + i * 0.3,
      )
    })
  }
  const f_ = (f: Who) => f.arm.rare
  // What E would do right now.
  const reach = ():
    { chest: Chest } | { lying: Lying } | { car: Car } | null => {
    if (car || me.at !== "ground") return null
    let best: { chest: Chest } | { lying: Lying } | { car: Car } | null = null,
      d = 1e9
    const [fx, , fz] = face(me),
      try_ = (
        x: number,
        y: number,
        z: number,
        far: number,
        v: { chest: Chest } | { lying: Lying } | { car: Car },
      ) => {
        const u = x - me.x,
          k = z - me.z,
          l = hypot(u, k)
        if (l > far || abs(y - me.y) > 2.4) return
        // Whatever they're looking at comes first.
        const s = l - ((u * fx + k * fz) / (l || 1)) * 1.3
        if (s < d) {
          d = s
          best = v
        }
      }
    for (const c of chests)
      if (!c.open && !c.high)
        try_(c.x, c.y, c.z, c.crate ? 3.6 : 3, { chest: c })
    for (const l of lying)
      if (l.item.kind !== "feed" && clock - l.born > 0.45)
        try_(l.x, l.y, l.z, 2.5, { lying: l })
    for (const c of cars)
      if (!c.dead) try_(c.x, c.y, c.z, c.long + 2.2, { car: c })
    return best
  }
  function leaveCar() {
    const c = car
    if (!c) return
    car = null
    me.at = "ground"
    ux = sin(c.yaw) * c.v * 0.6
    uz = cos(c.yaw) * c.v * 0.6
    for (const q of [-1, 1, -1.6, 1.6, 0])
      for (const l of [0, c.long + 1, -c.long - 1]) {
        const x = c.x + cos(c.yaw) * q * (c.wide + 0.9) + sin(c.yaw) * l,
          z = c.z - sin(c.yaw) * q * (c.wide + 0.9) + cos(c.yaw) * l
        if (!can(x, z, c.y + 0.5)) continue
        me.x = x
        me.z = z
        me.y = under(x, z, c.y + 0.5) ?? c.y
        me.vy = 0
        w.sfx("door")
        return
      }
    me.x = c.x
    me.z = c.z
    me.y = c.y + 1.6
  }
  const use = () => {
    if (phase !== "ground") return
    if (car) return leaveCar()
    const r = reach()
    if (!r) return
    busy = null
    if ("chest" in r) openChest(r.chest, me)
    else if ("lying" in r) take(r.lying)
    else {
      car = r.car
      car.v = car.slip = 0
      loading = 0
      me.yaw = car.yaw
      me.pitch = 0.14
      showHeld(null)
      w.sfx("door")
    }
  }
  // ------------------------------------------------------------------ moving
  const step = (f: Who, dx: number, dz: number) => {
    const { x, z, y } = f
    if (can(x + dx, z + dz, y)) {
      f.x += dx
      f.z += dz
      return true
    }
    // Along the wall, whichever way gives.
    for (const a of [0.5, -0.5, 1, -1, 1.35, -1.35]) {
      const c = cos(a),
        s = sin(a),
        u = (dx * c - dz * s) * c,
        v = (dx * s + dz * c) * c
      if (!can(x + u, z + v, y)) continue
      f.x += u
      f.z += v
      return true
    }
    if (!can(x, z, y, 0.05)) {
      // In something. The nearest open ground will do.
      const p = town.near(x, z, 60)
      if (p) {
        const l = hypot(p[0] - x, p[1] - z) || 1,
          k = min(1, 0.4 / l)
        f.x += (p[0] - x) * k
        f.z += (p[1] - z) * k
      }
    }
    return false
  }
  const fall = (f: Who, dt: number) => {
    const u = under(f.x, f.z, f.y) ?? f.y
    f.vy -= 19 * dt
    f.y += f.vy * dt
    if (f.y <= u || (f.vy <= 0 && f.y - u < 0.4)) {
      const hard = f.vy
      f.y += (u - f.y) * (abs(u - f.y) < 0.7 ? min(1, dt * 22) : 1)
      f.vy = 0
      if (f.me && hard < -4) sagV -= min(7, -hard * 0.42)
      if (f.me && hard < -9) {
        w.sfx("landing")
        shake = max(shake, 0.4)
        puff(f.x, f.y, f.z, 10, 0xe8e0d0, 0.6)
        // Off a roof is a long way to go without a glider.
        if (hard < -17) hurt(f, (-hard - 16) * 3, null)
      }
    }
    return f.y > u + 0.35
  }
  const climbOver = (dx: number, dz: number) => {
    // Out of the lake is a longer haul, over whatever the shore is made of.
    const wet = me.y < -0.8
    for (const far of wet ? [0.9, 1.5, 2.5, 3.5, 5] : [0.9, 1.5]) {
      const u = me.x + dx * far,
        v = me.z + dz * far,
        top_ = under(u, v, me.y + (wet ? 4.4 : 2.4))
      if (top_ === null) continue
      const rise = top_ - me.y
      if (!(rise > 0.6 && rise < (wet ? 5 : 2.7))) continue
      vault = { t: 0, from: [me.x, me.y, me.z], to: [u, top_, v] }
      w.sfx("grab")
      return
    }
  }
  const board = () => {
    phase = "bus"
    clock = 0
    folk.forEach((f) => (f.at = "bus"))
    w.sfx("horn")
  }
  const leap = () => {
    if (phase !== "bus") return
    phase = "air"
    me.at = "air"
    me.x = bus.x
    me.y = bus.y - 2
    me.z = bus.z
    me.vy = 0
    me.pitch = 0.4
    bank = nose = 0
    vx = sin(line.yaw) * 46
    vz = cos(line.yaw) * 46
    glide = crowded = false
    w.sfx("swish")
  }
  const jump = () => {
    if (phase === "bus") {
      if (bus.t > 0.03) leap()
    } else if (phase === "air") {
      if (glide) {
        glide = false
        w.sfx("slip")
      } else if (high() > 9) open()
    } else if (phase === "ground") {
      if (car) return
      if (off > 0.35 && high() > 11) {
        // Any long way down is a chance to open it again.
        phase = "air"
        me.at = "air"
        vx = ux + sin(me.yaw) * 5
        vz = uz + cos(me.yaw) * 5
        open()
      } else hop = 0
    }
  }
  const high = () => {
    const r = roofAt(me.x, me.z)
    return (
      me.y - max(r > 0 && me.y > r - 1 ? r : 0, engine.height(me.x, me.z), 0)
    )
  }
  // -------------------------------------------------------- the one who plays
  // The same air as Skydive.tsx: left and right turn the whole body, forward
  // tucks and goes, back spreads out and slows. Under a glider it is the same
  // hands, and pulling back flares it.
  function sky(dt: number, h: Hands) {
    me.pitch = max(-0.5, min(1.25, me.pitch + h.tip))
    const swung = h.turn / max(dt, 0.004)
    me.yaw -= h.turn + h.x * (glide ? 1.25 : 1.5) * dt
    head = me.yaw
    lifted = 0
    // How far over: from the keys, or from how fast the mouse is swinging it.
    const lean = max(-1, min(1, h.x + swung * 0.45)),
      px = sin(me.yaw),
      pz = cos(me.yaw)
    if (glide) {
      opened = min(1, opened + dt * 1.2)
      bank += (lean * 0.5 - bank) * min(1, dt * 2.8)
      nose += (h.y * 0.24 - nose) * min(1, dt * 3)
      // Warm air going up. It carries anybody who circles in it.
      for (const t of warm)
        if (me.y < t.top) {
          const d = hypot(me.x - t.x, me.z - t.z)
          if (d < t.r) lifted = max(lifted, 13 * (1 - (d / t.r) ** 2))
        }
      const run = (22 + h.y * 10) * (h.run && h.y > 0 ? 1.15 : 1),
        sink = 6.4 + h.y * 3.2 + abs(bank) * 3 + (h.run ? 3 : 0)
      if (w.gusty) {
        gust.x += (sin(clock * 0.31) * 5 - gust.x) * dt
        gust.z += (cos(clock * 0.23) * 5 - gust.z) * dt
      } else gust.x = gust.z = 0
      vx += (px * run - vx) * min(1, dt * 1.8)
      vz += (pz * run - vz) * min(1, dt * 1.8)
      me.vy += (lifted - sink - me.vy) * min(1, dt * (0.6 + opened * 2.4))
    } else {
      bank += (lean * 0.7 - bank) * min(1, dt * 4)
      nose += (h.y * 0.7 - nose) * min(1, dt * 4)
      const run = 13 + h.y * 24
      vx += (px * run - pz * h.x * 9 - vx) * min(1, dt * 1.5)
      vz += (pz * run + px * h.x * 9 - vz) * min(1, dt * 1.5)
      me.vy += (-(46 + abs(h.y) * 9) - me.vy) * min(1, dt * 0.8)
      gust.x = gust.z = 0
    }
    air_ = hypot(vx, vz)
    const nx = me.x + (vx + gust.x) * dt,
      nz = me.z + (vz + gust.z) * dt,
      roof = roofAt(nx, nz)
    // Into the side of a building: bounce off it, and lose most of the speed.
    if (roof > me.y + 1.2) {
      const side = roofAt(nx, me.z) > me.y + 1.2
      if (side) vx *= -0.4
      if (!side || roofAt(me.x, nz) > me.y + 1.2) vz *= -0.4
      if (glide) {
        if (air_ > 12) {
          w.sfx("thud")
          shake = max(shake, 0.5)
        }
        air_ = hypot(vx, vz)
        // Swings round to face the way it bounced.
        if (air_ > 3) me.yaw = turned(me.yaw, atan2(vx, vz), 0.6)
        head = me.yaw
      }
    } else {
      me.x = max(EDGE.x0 + 6, min(EDGE.x1 - 6, nx))
      me.z = max(EDGE.z0 + 6, min(EDGE.z1 - 6, nz))
    }
    me.y = min(HIGH + 60, me.y + me.vy * dt)
    sideways = max(-1, min(1, bank))
    const up = high()
    if (!glide && up < 38 + -me.vy && me.vy < -14) open()
    if (!crowded && up < 90) {
      crowded = true
      elbows(me.x, me.z)
    }
    const u = under(me.x, me.z, me.y + 0.6)
    if (me.y <= (u ?? max(0, engine.height(me.x, me.z))) + 0.1) {
      const down = me.vy
      phase = "ground"
      me.at = "ground"
      glide = false
      me.vy = 0
      // They hit the ground running, or sliding if they came in hot.
      const fast = hypot(vx, vz),
        k = min(1, 14 / (fast || 1))
      ux = vx * k
      uz = vz * k
      if (fast > 15) {
        skid = 0.9
        w.sfx("slip")
      }
      sagV -= min(8, -down * 0.5)
      if (u === null) {
        const p = town.near(me.x, me.z, 90)
        if (p) {
          me.x = p[0]
          me.z = p[1]
        }
        me.y = under(me.x, me.z, me.y + 1) ?? ground.low(me.x, me.z) ?? me.y
      } else me.y = u
      me.pitch = 0.05
      w.sfx("landing")
      puff(me.x, me.y, me.z, 16, 0xe8e0d0, 0.8)
      if (!turns++) {
        me.landed = clock
        w.shout(where || "Find a blaster", 1700)
        // Never out in the open with nothing to find.
        if (
          !chests.some((c) => !c.open && hypot(c.x - me.x, c.z - me.z) < 45) &&
          me.y - (ground.low(me.x, me.z) ?? me.y) < 2
        ) {
          const p = town.any(
            me.x - sin(me.yaw) * 18,
            me.z - cos(me.yaw) * 18,
            14,
          )
          if (p) chestAt(...p)
        }
      }
    }
  }
  // The wing goes up, and catches them.
  function open() {
    glide = true
    head = me.yaw
    opened = 0
    shake = max(shake, 0.35)
    w.sfx("canopy")
  }
  function drive(dt: number, h: Hands) {
    const c = car!,
      k = vehicles[c.kind],
      wet = (under(c.x, c.z, c.y + 0.5) ?? 0) < -1
    c.steer += (h.x - c.steer) * ease(8, dt)
    const top_ = k.top * (h.run ? 1.18 : 1) * (wet ? 0.25 : 1)
    if (h.y > 0.05) c.v += k.go * h.y * (1 - max(0, c.v) / top_) * dt
    else if (h.y < -0.05) c.v -= (c.v > 0 ? 26 : 7 * (1 + c.v / 9)) * -h.y * dt
    else c.v *= exp(-dt * 0.5)
    if (c.v > top_) c.v += (top_ - c.v) * ease(1.5, dt)
    const sway = -c.steer * k.turn * min(1, abs(c.v) / 7) * (c.v < 0 ? -1 : 1),
      slide = h.fire ? 0.35 : 1
    c.slip *= exp(-dt * k.grip * slide)
    if (h.fire) c.v *= exp(-dt * 0.5)
    const was = c.yaw,
      s0 = sin(c.yaw) * c.v + cos(c.yaw) * c.slip,
      c0 = cos(c.yaw) * c.v - sin(c.yaw) * c.slip,
      hit = roll(
        (x, z) =>
          x > EDGE.x0 &&
          x < EDGE.x1 &&
          z > EDGE.z0 &&
          z < EDGE.z1 &&
          under(x, z, c.y + 0.35) !== null,
        c,
        sway * (h.fire ? 1.3 : 1) * dt,
        dt,
      )
    // Turning leaves some of the speed going the way it was.
    if (c.yaw !== was && hit < 1) {
      const f = sin(c.yaw) * s0 + cos(c.yaw) * c0,
        q = cos(c.yaw) * s0 - sin(c.yaw) * c0
      c.v = f
      c.slip = q * 0.94
    }
    if (hit > 5) {
      c.hp -= hit * 1.6
      shake = max(shake, min(1, hit / 16))
      w.sfx("crash")
    }
    const at = (l: number, q: number) =>
        under(
          c.x + sin(c.yaw) * l + cos(c.yaw) * q,
          c.z + cos(c.yaw) * l - sin(c.yaw) * q,
          c.y + 0.6,
        ) ?? c.y,
      a = at(c.long * 0.7, 0),
      b = at(-c.long * 0.7, 0),
      l = at(0, -c.wide),
      r = at(0, c.wide)
    ride(
      c.sit,
      (a + b) / 2,
      atan2(a - b, c.long * 1.4),
      atan2(r - l, c.wide * 2) -
        (c.wide < 0.5 ? c.steer * 0.4 * min(1, c.v / 14) : 0),
      c.v,
      dt,
    )
    c.y = c.sit.y
    // Anybody in the way.
    if (abs(c.v) > 7)
      for (const f of folk)
        if (
          f !== me &&
          f.at === "ground" &&
          f.slow < 90 &&
          abs(f.x - c.x) < 3 &&
          abs(f.z - c.z) < 3 &&
          abs(f.y - c.y) < 2 &&
          hypot(f.x - c.x, f.z - c.z) < c.wide + 1.1
        ) {
          hurt(f, abs(c.v) * 2.6, me)
          const q = atan2(f.x - c.x, f.z - c.z)
          step(f, sin(q) * 2, cos(q) * 2)
          f.vy = 6
          c.v *= 0.82
          c.hp -= 8
          w.sfx("thud")
        }
    me.x = c.x
    me.z = c.z
    me.y = c.y
    me.pace = 0
    // The view swings round behind, unless they're looking about.
    if (h.turn || h.tip) hum = 1.4
    me.yaw -= h.turn
    me.pitch = max(-0.3, min(0.8, me.pitch + h.tip))
    hum = max(0, hum - dt)
    if (!hum && abs(c.v) > 2) {
      me.yaw = turned(me.yaw, c.v < -2 ? c.yaw + PI : c.yaw, ease(3.4, dt))
      me.pitch += (0.17 - me.pitch) * ease(2, dt)
    }
    if (c.hp <= 0) wreck(c)
  }
  function mine(dt: number, h: Hands) {
    const i = held(),
      a = i?.kind === "arm" ? armOf(i.id) : null
    lagX = (h.turn / max(0.004, dt)) * 0.016
    lagY = (h.tip / max(0.004, dt)) * 0.016
    {
      const [p, y] = gp.owe(dt)
      me.pitch = max(-1.2, me.pitch - p)
      climb += p * 0.7
      me.yaw += y
    }
    const drag = h.touch && mark ? (h.aim ? 0.5 : 0.62) : 1
    me.yaw -= h.turn * drag
    if (h.touch && a) {
      const [fx, fy, fz] = face(me),
        { who } = trace(eye, fx, fy, fz, 60, me, 1.1)
      if (who) {
        const dx = who.x - eye[0],
          dz = who.z - eye[2],
          dy = who.y + 1.35 - eye[1],
          k = min(1, dt * (h.fire || h.auto ? 3.4 : 1.5) * (h.aim ? 0.7 : 1))
        me.yaw = turned(me.yaw, atan2(dx, dz), k)
        me.pitch += (-atan2(dy, hypot(dx, dz)) - me.pitch) * k
      }
    }
    if (climb > 0) {
      const back = min(climb, dt * (since > 0.12 ? 0.5 : 0.12))
      climb -= back
      me.pitch += back
    }
    me.pitch = max(-1.1, min(0.95, me.pitch + h.tip * drag))
    const wet = me.y < -0.9,
      push = min(1, hypot(h.x, h.y)),
      firing = !!a && !busy && (h.fire || (h.auto && !!mark)),
      run = h.run && h.y > 0 && !firing && !h.aim && !busy,
      go =
        push *
        (run ? 9.6 : h.aim ? 4 : 6.7) *
        (busy ? 0.55 : 1) *
        (wet ? 0.6 : 1) *
        (me.slow > 0 ? 0.5 : 1)
    me.slow = max(0, me.slow - dt)
    sprinting = run && push > 0.5
    ads += ((h.aim && !!a ? 1 : 0) - ads) * ease(13, dt)
    sideways = push > 0.02 ? h.x : 0
    const aloft_ = off > 0.1,
      q = me.yaw - atan2(h.x, h.y),
      tx = push > 0.02 ? sin(q) * go : 0,
      tz = push > 0.02 ? cos(q) * go : 0
    // How the ground leans, from a step either side.
    const lean = (x: number, z: number) => {
        const a = under(me.x + x, me.z + z, me.y + 0.4),
          b = under(me.x - x, me.z - z, me.y + 0.4)
        return a === null || b === null || abs(a - b) > 1.2 ? 0 : (a - b) / 1.6
      },
      sx = aloft_ ? 0 : lean(0.8, 0),
      sz = aloft_ ? 0 : lean(0, 0.8)
    if (vault) {
      vault.t += dt / 0.28
      const q = min(1, vault.t),
        up = min(1, q * 1.6)
      me.x = vault.from[0] + (vault.to[0] - vault.from[0]) * q
      me.z = vault.from[2] + (vault.to[2] - vault.from[2]) * q
      me.y =
        vault.from[1] + (vault.to[1] - vault.from[1]) * up + sin(q * PI) * 0.4
      me.vy = 0
      if (q >= 1) vault = null
    } else {
      if (skid > 0) {
        // On their knees: quick going down, short going up.
        const v = hypot(ux, uz) || 1
        ux += -sx * 34 * dt - (ux / v) * 6.2 * dt + (tx / 9.6) * 5 * dt
        uz += -sz * 34 * dt - (uz / v) * 6.2 * dt + (tz / 9.6) * 5 * dt
        const top_ = 19,
          now = hypot(ux, uz)
        if (now > top_) {
          ux *= top_ / now
          uz *= top_ / now
        }
        skid -= dt * (sx * ux + sz * uz < -0.5 ? 0.2 : 1)
        if (now < 4.6 || aloft_ || wet) skid = 0
        if (beat % 3 === 0) puff(me.x, me.y + 0.1, me.z, 1, 0xe8e0d0, 0.5)
      } else if (dashT > 0) {
        dashT -= dt
        ux = dx_ * 16
        uz = dz_ * 16
      } else {
        // Feet grip. Air doesn't, much, so whatever they left the ground with
        // goes with them.
        const k = ease(aloft_ ? 1.5 : push > 0.02 ? 11 : 14, dt),
          up = go > 0.1 ? (sx * tx + sz * tz) / go : 0,
          // Hills count, a bit.
          hill = 1 - max(-0.22, min(0.3, up * 0.55))
        if (!aloft_ || push > 0.02) {
          ux += (tx * (aloft_ ? 1 : hill) - ux) * k
          uz += (tz * (aloft_ ? 1 : hill) - uz) * k
        }
      }
      const px = me.x,
        pz = me.z,
        want = hypot(ux, uz) * dt,
        n = max(1, Math.ceil(want / 0.25))
      if (want > 1e-4)
        for (let k = 0; k < n; k++) step(me, (ux * dt) / n, (uz * dt) / n)
      const went = hypot(me.x - px, me.z - pz)
      ran += went
      if (want > 0.02 && went < want * 0.5) {
        // Into something. What is left goes along it.
        const f = went / want
        ux *= 0.35 + f * 0.6
        uz *= 0.35 + f * 0.6
        if (went < want * 0.2) skid = 0
      }
      if (
        push > 0.5 &&
        went < go * dt * 0.35 &&
        (run || hop < 0.3 || off > 0.05 || wet)
      )
        climbOver(sin(q), cos(q))
      shoved(me, dt)
    }
    me.pace = hypot(ux, uz)
    // The knees: a spring that every landing pushes down on.
    sagV += (-sag * 190 - sagV * 17) * dt
    sag = max(-0.7, min(0.2, sag + sagV * dt))
    dashWait = max(0, dashWait - dt)
    me.duck += ((skid > 0 || dashT > 0 ? 1 : 0) - me.duck) * ease(12, dt)
    const was = floor(me.beat / PI)
    hop += dt
    if (hop < 0.14 && !vault && off < 0.12) {
      // Out of a slide they keep all of it.
      me.vy = skid > 0 ? 7.9 : 7.2
      skid = 0
      hop = 9
      off = 0.2
      w.sfx("toss")
    }
    const aloft = vault ? true : fall(me, dt)
    off = me.vy ? off + dt : 0
    me.beat += me.pace * dt * 1.7
    if (me.pace > 2 && !aloft && skid <= 0 && floor(me.beat / PI) !== was)
      w.sfx(wet ? "splash" : "step")
    for (const p of pads)
      if (hypot(p.x - me.x, p.z - me.z) < 1.5 && abs(p.y - me.y) < 1.2) {
        me.vy = 31
        me.y += 0.6
        off = 0.2
        w.sfx("shieldUp")
        w.shout("Space opens the glider", 1200)
      }
    bloom *= exp(-dt * 5)
    recoil *= exp(-dt * 11)
    swap = max(0, swap - dt)
    since += dt
    me.since += dt
    if (busy) {
      const item = kit.slots[busy.slot]
      busy.t += dt
      if (!item || item.kind !== "heal") busy = null
      else if (busy.t >= busy.full) {
        const v = heals[item.id]
        if (v.hp) me.hp = max(me.hp, min(v.top[0], me.hp + v.hp))
        if (v.warm) me.warm = max(me.warm, min(v.top[1], me.warm + v.warm))
        if (--item.n <= 0) kit.slots[busy.slot] = null
        busy = null
        w.sfx("mend")
      }
    }
    if (i?.kind === "heal" && h.fire && !busy) eat(kit.slot)
    if (i?.kind === "lob" && h.fire && cool <= 0) {
      lobIt(kit.slot)
      cool = 0.6
    }
    if (loading > 0) {
      loading -= dt
      if (loading <= 0 && i?.kind === "arm" && a) {
        const f = feedOf(i.id),
          n = min(a.mag - i.n, kit.feed[f])
        i.n += n
        kit.feed[f] -= n
        loading = 0
        w.sfx("magIn")
      }
    } else if (
      i?.kind === "arm" &&
      !i.n &&
      kit.feed[feedOf(i.id)] &&
      since > 0.2
    )
      reload()
    if (firing && a?.wind) spin = min(1, spin + dt / a.wind)
    else spin = max(0, spin - dt * 1.6)
    cool = max(cool - dt, -dt)
    if (!a || i?.kind !== "arm") return
    if (firing && !i.n && loading <= 0 && cool <= 0) {
      w.sfx("dry")
      cool = 0.35
    }
    for (
      let k = 0;
      k < 4 &&
      firing &&
      cool <= 0 &&
      loading <= 0 &&
      swap <= 0 &&
      i.n > 0 &&
      (!a.wind || spin >= 1);
      k++
    ) {
      cool += 1 / a.rate
      since = me.since = 0
      fire(i)
    }
  }
  // ----------------------------------------------------------- everybody else
  const H = min(1.1, 0.1 + w.hard * 0.95)
  // Somewhere to be, and how to get there. Only so many a frame.
  const plan = (f: Who) => {
    if (asked <= 0) return
    const next = aim(),
      late =
        storm.closing ||
        storm.t > rings[min(storm.i, rings.length - 1)][0] * pace * 0.45,
      inNext = hypot(f.x - next.x, f.z - next.z) < next.r * 0.92
    asked--
    f.chest = null
    let to: P2 | null = null
    if (!inNext && (late || random() < 0.35)) {
      to = town.any(next.x, next.z, next.r * 0.8)
      f.goal = "ring"
    }
    if (!to && random() < (storm.i < 3 ? 0.8 : 0.4)) {
      let d = storm.i < 3 ? 170 : 60
      for (const c of chests) {
        if (c.open || c.high > 0 || c.up) continue
        const l = hypot(c.x - f.x, c.z - f.z)
        if (l > d || outside(c.x, c.z)) continue
        d = l
        f.chest = c
      }
      if (f.chest) {
        to = [f.chest.x + sin(f.chest.yaw), f.chest.z + cos(f.chest.yaw)]
        f.goal = "loot"
      }
    }
    if (!to) {
      // The bold go looking for the others.
      const foe =
        f.nerve > 0.45
          ? folk.find(
              (o) =>
                o !== f &&
                o.at === "ground" &&
                hypot(o.x - f.x, o.z - f.z) < 90,
            )
          : null
      f.goal = "hunt"
      to = foe
        ? town.any(foe.x, foe.z, 14)
        : town.any(next.x, next.z, max(4, next.r * 0.85))
    }
    if (!to) return
    f.path = town.way(f.x, f.z, to[0], to[1])
    f.step = 0
  }
  const settle = (f: Who) => {
    f.wait = f.goal === "loot" ? 1 + random() * 2 : 0.5 + random() * 3.5
    if (f.chest && !f.chest.open && hypot(f.chest.x - f.x, f.chest.z - f.z) < 7)
      openChest(f.chest, f)
    f.chest = null
    f.path = []
  }
  // Out of sight, so all they need is to be somewhere sensible.
  const drift = (f: Who, dt: number) => {
    f.see = null
    f.sore += dt
    f.hit = max(0, f.hit - dt)
    if (f.sore > 8 && f.hp < 100) f.hp = min(100, f.hp + 9 * dt)
    if (f.sore > 8 && f.warm < 50) f.warm = min(50, f.warm + 3 * dt)
    if (f.duel) return
    if (f.wait > 0) {
      f.wait -= dt
      return
    }
    let left = (outside(f.x, f.z) ? 8.6 : 6.8) * dt
    while (left > 0) {
      const p = f.path[f.step]
      if (!p) break
      const dx = p[0] - f.x,
        dz = p[1] - f.z,
        l = hypot(dx, dz)
      if (l <= left) {
        f.x = p[0]
        f.z = p[1]
        f.step++
        left -= l
      } else {
        f.x += (dx / l) * left
        f.z += (dz / l) * left
        f.yaw = atan2(dx, dz)
        left = 0
      }
    }
    f.y = ground.floor(f.x, f.z, f.y + 1.5) ?? ground.low(f.x, f.z) ?? f.y
    if (f.step >= f.path.length) {
      if (f.path.length) settle(f)
      else plan(f)
    }
  }
  const chestOf = (f: Who): V3 => [f.x, f.y + 1.7 - f.duck * 0.6, f.z]
  const think = (f: Who, dt: number) => {
    const h = min(1.15, H * (0.75 + f.nerve * 0.5)),
      react = 0.9 - h * 0.6,
      a = armOf(f.arm.id)
    f.sore += dt
    f.hit = max(0, f.hit - dt)
    f.since += dt
    f.slow = max(0, f.slow - dt)
    f.look -= dt
    if (f.look < 0) {
      f.look = 0.2 + random() * 0.2
      let best: Who | null = null,
        d = 1e9
      const from = chestOf(f)
      for (const o of folk) {
        if (o === f || (o.at !== "ground" && o.at !== "air")) continue
        const l = hypot(o.x - f.x, o.z - f.z)
        if (l > 75 || abs(o.y - f.y) > 45) continue
        const turn = abs(
          ((((atan2(o.x - f.x, o.z - f.z) - f.yaw + PI) % (PI * 2)) + PI * 2) %
            (PI * 2)) -
            PI,
        )
        if (turn > 1.4 && l > 7 && o !== f.see && f.by !== o) {
          // Unless they've just heard it.
          if (!(o.me && booms.length && l < 45)) continue
        }
        const v =
          l + (o === f.see ? -9 : 0) + (o === f.by && f.sore < 4 ? -12 : 0)
        if (v < d && clear(from, chestOf(o))) {
          d = v
          best = o
        }
      }
      if (best !== f.see) f.sure = 0
      f.see = best
    }
    const foe = f.see && f.see.at !== "out" ? f.see : null,
      range = foe ? hypot(foe.x - f.x, foe.z - f.z) : 0
    if (foe) {
      f.sure += dt
      const wild =
        (0.2 - h * 0.12) * exp(-max(0, f.sure - react) * (0.6 + h * 1.8)) +
        (0.06 - h * 0.042)
      if (random() < dt * 4) {
        f.ox = (random() - 0.5) * 2 * wild
        f.oy = (random() - 0.5) * wild
      }
      const lead =
          foe.me && car
            ? (range / 60) * abs(car.v) * 0.7
            : h * 0.016 * foe.pace,
        q = foe.me && car ? car.yaw : foe.yaw
      f.yaw = turned(
        f.yaw,
        atan2(foe.x + sin(q) * lead - f.x, foe.z + cos(q) * lead - f.z) + f.ox,
        ease(5 + h * 8, dt),
      )
      f.pitch +=
        (-atan2(foe.y + 1.25 - foe.duck * 0.5 - f.y - 1.7, max(1, range)) +
          f.oy -
          f.pitch) *
        ease(9, dt)
    } else f.pitch *= exp(-dt * 4)
    // A bite to eat, if nobody is about.
    if (!foe && f.sore > 2.5 && (f.hp < 70 || (f.warm < 25 && f.nerve < 0.6))) {
      f.heal += dt
      if (f.heal > 3.2) {
        f.heal = 0
        f.hp = min(100, f.hp + 35)
        f.warm = min(100, f.warm + 25)
        heard(f.x, f.z, "fizz", 16)
      }
    } else f.heal = 0
    let mx = 0,
      mz = 0
    const cold = outside(f.x, f.z),
      stay = !!foe && range < a.far * 0.8 && !cold && f.goal !== "ring"
    if (f.wait > 0 && !foe && !cold) f.wait -= dt
    else if (!f.heal || cold) {
      const next = f.path[f.step]
      if (!next) {
        if (f.path.length) settle(f)
        else plan(f)
      } else {
        const dx = next[0] - f.x,
          dz = next[1] - f.z,
          l = hypot(dx, dz)
        if (l < 1.6) f.step++
        else {
          mx = dx / l
          mz = dz / l
        }
      }
    }
    if (stay) {
      if (random() < dt * (0.7 + h)) f.side = -f.side
      const close = range > a.far * 0.45 ? 0.6 : range < 8 ? -0.6 : 0
      mx = cos(f.yaw) * f.side * 0.85 + sin(f.yaw) * close
      mz = -sin(f.yaw) * f.side * 0.85 + cos(f.yaw) * close
    }
    const l = hypot(mx, mz),
      v =
        (stay ? 4.6 : cold ? 8.8 : 7.2) *
        (f.slow > 0 ? 0.45 : 1) *
        (f.y < -0.9 ? 0.6 : 1)
    f.pace += ((l > 0.05 ? v : 0) - f.pace) * ease(9, dt)
    if (l > 0.05) {
      const px = f.x,
        pz = f.z
      step(f, (mx / l) * f.pace * dt, (mz / l) * f.pace * dt)
      if (hypot(f.x - px, f.z - pz) < f.pace * dt * 0.3) {
        f.stuck += dt
        if (f.stuck > 0.35) f.side = -f.side
        if (f.stuck > 0.35 && !f.vy) f.vy = 6.4
        if (f.stuck > 1.1) {
          f.stuck = 0
          f.path = []
          // Back onto the way they came by.
          if (!stay) {
            const p = town.near(f.x, f.z)
            if (p) f.path = [p]
            if (p && f.y < -0.9) {
              f.x = p[0]
              f.z = p[1]
              f.y = ground.low(...p) ?? f.y
            }
            f.step = 0
          }
        }
      } else f.stuck = max(0, f.stuck - dt)
      if (!foe) f.yaw = turned(f.yaw, atan2(mx, mz), ease(7, dt))
    }
    if (stay && h > 0.5 && !f.vy && random() < dt * (h - 0.4) * 0.5) f.vy = 6.4
    shoved(f, dt)
    fall(f, dt)
    f.beat += f.pace * dt * 1.7
    if (f.load > 0) {
      f.load -= dt
      if (f.load <= 0) f.ammo = a.mag
    } else if (f.ammo <= 0 || (!foe && f.ammo < a.mag * 0.4))
      f.load = a.load * (1.3 - h * 0.25)
    if (
      foe &&
      f.load <= 0 &&
      f.sure > react &&
      // Nobody opens fire on somebody who has only just landed, or before they
      // have had time to look round themselves.
      clock - f.landed > 4 &&
      (clock - foe.landed > 7 || foe.since < 2) &&
      range < a.far * 1.1 &&
      f.since > (1 / a.rate) * (range > 26 ? 1.8 : 1.2)
    ) {
      f.since = 0
      f.ammo--
      const [fx, fy, fz] = face(f),
        o: V3 = [
          f.x + fx * 0.9 - cos(f.yaw) * 0.3,
          f.y + 1.55,
          f.z + fz * 0.9 + sin(f.yaw) * 0.3,
        ],
        many = a.many ?? 1,
        n = min(
          // Nobody is out of it in one go, however good the blaster.
          foe.me ? 30 + h * 24 : 80,
          a.hurt *
            worth(f.arm.id, f.arm.rare) *
            (a.kind === "cone" ? 1 : many / min(3, many)) *
            (foe.me ? 0.12 + h * 0.44 : 0.5),
        )
      send(f, o, fx, fy, fz, a, n, 0, a.loose + 0.012 * (1.2 - h))
      heard(f.x, f.z, a.sound, 48)
      engine.flash?.(...o, a.ink, 7, 0.08)
      if (hypot(f.x - eye[0], f.z - eye[2]) >= 48 && random() < 0.2)
        w.sfx("distant")
    }
  }
  // Two people nobody is watching, settling it between themselves. How many are
  // left follows the clock, so there is always somebody at the end.
  const wanted = () => {
    const at = (lapsed() + 14) / (whole + 14)
    return 2 + (RIDERS - 2) * (1 - min(1, at)) ** 1.45
  }
  const lapsed = () => {
    let s =
      storm.t +
      (storm.closing ? rings[min(storm.i, rings.length - 1)][0] * pace : 0)
    for (let i = 0; i < storm.i; i++) s += (rings[i][0] + rings[i][1]) * pace
    return s
  }
  const settleUp = (dt: number, far: Who[]) => {
    const over = alive - wanted()
    for (const f of far) {
      const d = f.duel
      if (!d) continue
      const { foe } = d
      if (foe.at === "out" || foe.duel?.foe !== f) {
        f.duel = null
        continue
      }
      if (f.id > foe.id) continue
      d.left -= dt
      if (random() < dt * 5) {
        const a: V3 = [f.x, f.y + 1.6, f.z],
          b: V3 = [foe.x, foe.y + 1.6, foe.z],
          flip_ = random() < 0.5
        if (hypot(f.x - eye[0], f.z - eye[2]) < 700)
          traces.push({
            a: flip_ ? a : b,
            b: flip_ ? b : a,
            ink: armOf((flip_ ? f : foe).arm.id).ink,
            life: 0.14,
          })
        if (random() < 0.3 && hypot(f.x - eye[0], f.z - eye[2]) < 520)
          w.sfx("distant")
      }
      if (d.left > 0) continue
      const strong = (o: Who) =>
          (o.hp + o.warm) * (0.6 + o.arm.rare * 0.28) * (0.7 + o.nerve * 0.6),
        p = strong(f) / (strong(f) + strong(foe)),
        [win, lose] = random() < p ? [f, foe] : [foe, f]
      f.duel = foe.duel = null
      win.hp = max(18, win.hp - 20 - random() * 50)
      win.warm = max(0, win.warm - random() * 60)
      win.sore = 0
      win.wait = 2
      win.path = []
      if (lose.arm.rare > win.arm.rare) win.arm = lose.arm
      gone(lose, win, how[floor(random() * how.length)])
    }
    if (over < 1) return
    for (let k = 0; k < 6; k++) {
      const f = far[floor(random() * far.length)]
      if (!f || f.duel || f.at !== "ground") continue
      const reach_ = 45 + over * 14
      for (const o of far) {
        if (o === f || o.duel || o.at !== "ground") continue
        if (hypot(o.x - f.x, o.z - f.z) > reach_) continue
        const left = 3 + random() * 7
        f.duel = { foe: o, left }
        o.duel = { foe: f, left }
        break
      }
      break
    }
  }
  const how = ["sent home", "outplayed", "caught out", "got the drop on"]
  // ------------------------------------------------------------- the weather
  const weather = (dt: number) => {
    // Once the last ring has shut there is only the cold.
    const over = storm.i >= rings.length,
      [wait, close, , sting] = rings[min(storm.i, rings.length - 1)],
      from = circles[storm.i],
      to = circles[storm.i + 1]
    storm.t += dt / pace
    if (over) {
      storm.closing = true
    } else if (!storm.closing) {
      if (storm.t >= wait) {
        storm.closing = true
        storm.t = 0
        w.news("The blizzard is closing in", "ring")
        w.shout("The blizzard is moving", 1500)
        w.sfx("closing")
      }
    } else {
      const k = min(1, storm.t / close),
        // The first one starts at the edge of the map, not out past it.
        r0 = storm.i ? from.r : 1900
      storm.x = from.x + (to.x - from.x) * k
      storm.z = from.z + (to.z - from.z) * k
      storm.r = r0 + (to.r - r0) * k
      if (k >= 1) {
        storm.i++
        storm.t = 0
        storm.closing = false
        if (storm.i < rings.length)
          w.news(
            storm.i === rings.length - 1
              ? "Last ring"
              : `Ring ${storm.i + 1} is on the map`,
            "ring",
          )
        if (storm.i === 1 || storm.i === 3 || storm.i === 4) crate()
      }
    }
    nip -= dt
    if (nip > 0) return
    nip = 1
    for (const f of folk)
      if (f.at === "ground" && outside(f.x, f.z)) {
        // Nobody else hangs about in it for long.
        if (!f.me && storm.i < 2 && random() < 0.6) continue
        f.hp -= sting
        if (f.me) {
          chill = 1
          w.sfx("tick")
          busy = null
        }
        if (f.hp <= 0) gone(f, null, "got lost in the blizzard")
      }
  }
  const crate = () => {
    const c = aim(),
      p = town.any(c.x, c.z, max(6, c.r * 0.8))
    if (!p) return
    chests.push({
      x: p[0],
      y: ground.low(...p) ?? 0,
      z: p[1],
      yaw: random() * 6,
      crate: true,
      kind: "crate",
      up: false,
      high: 150,
      open: false,
      lift: 0,
      out: null,
      prop: null,
      lid: null,
      silk: null,
    })
    drops++
    w.news("Care package on the way down", "ring")
    w.shout("Care package on the map", 1400)
    w.sfx("siren")
  }
  // ---------------------------------------------------------------- a moment
  const dressUp = (f: Who) => {
    if (f.body) return
    f.body = engine.figure(
      f.me
        ? dressed({ ...w.look, hand: "none", trail: "none" })
        : person(outfit(f.id * 31 + 7)),
    )
  }
  const undress = (f: Who) => {
    f.body?.drop()
    f.gun?.drop()
    f.silk?.drop()
    f.body = null
    f.gun = f.silk = null
    f.held = ""
  }
  const silk: Bit[] = m.canopy.slice(0, -5),
    mine_ = myGlider(),
    // Whatever everybody else turned up with.
    wingOf = (f: Who) => (f.me ? mine_ : gliders[(f.id * 7) % gliders.length])
  const pose = (f: Who) => {
    if (f.fling && f.body) {
      const q = f.fling
      f.gun?.show(false)
      f.silk?.show(false)
      f.body.pose({
        x: f.x,
        y: f.y + min(1.1, q.t * 3),
        z: f.z,
        yaw: atan2(-q.vx, -q.vz),
        pitch: -min(1.5, q.t * 4.2),
        roll: sin(f.id) * q.t,
        floor: -99,
        swing: [
          0,
          0,
          1.4 + sin(q.t * 20) * 0.5,
          1.6 - sin(q.t * 18) * 0.5,
          0.5,
          -0.4,
        ],
      })
      return
    }
    if (f.at === "out" || f.at === "bus") {
      if (f.body) undress(f)
      return
    }
    const mine_ = f.me,
      inside_ = mine_ && car && !vehicles[car.kind].seat
    if (
      inside_ ||
      (mine_ &&
        f.at === "ground" &&
        !car &&
        (first || ads > 0.4) &&
        phase === "ground")
    ) {
      f.body?.show(false)
      f.silk?.show(false)
      return
    }
    dressUp(f)
    const body = f.body!
    body.show(true)
    const air = f.at === "air",
      open = mine_ ? air && glide : air && f.drop > 0.35
    if (open && !f.silk) f.silk = engine.make(wingOf(f).bits, "bright")
    f.silk?.show(open)
    const p = f.pace / 5,
      { lean, bob } = gait(f.beat, p),
      seat = mine_ && car ? vehicles[car.kind].seat : undefined,
      won = phase === "over" && mine_,
      st = seat
        ? stance({ beat: 0, pace: 0, seat: 1 }, clock)
        : stance(
            {
              beat: f.beat,
              pace: p,
              air: f.vy || air ? 0.8 : 0,
              wave: won ? 1 : 0,
              duck: f.duck > 0.1 ? f.duck : undefined,
              hold: open ? 1 : undefined,
            },
            clock + f.id,
          ),
      swing = st.swing!,
      item = mine_ ? held() : f.arm,
      armed_ = !air && !won && !seat && item?.kind === "arm"
    if (armed_) {
      swing[2] = 1.42 - f.pitch
      swing[3] = ((mine_ ? loading : f.load) > 0 ? 0.9 : 1.3) - f.pitch
    }
    if (open) swing[2] = swing[3] = 2.8
    let side = st.side
    if (mine_ && air) {
      const flap = sin(clock * 21) * 0.09,
        kick = sin(clock * 2.2) * 0.12
      // Flat out on the wind, or hanging with the legs trailing.
      const pose = open
        ? [0, 0, 2.9, 2.9, 0.3 + kick, 0.3 - kick]
        : [0, -0.7, 0.5 + flap, 0.5 - flap, -0.5 - flap, -0.5 + flap]
      pose.forEach((v, i) => (swing[i] = v))
      side = open
        ? [0, 0, -0.2, 0.2, 0, 0]
        : [0, 0, -1.25 + flap, 1.25 + flap, -0.3, 0.3]
    }
    const blow =
      !air && !open && !seat
        ? struck(swing, side, f.hit, 0, 0, clock, f.id)
        : null
    body.pose({
      x: f.x + (seat ? sin(car!.yaw) * seat[1] : 0),
      y:
        f.y +
        bob -
        f.duck * 0.42 +
        (seat ? seat[0] - 0.3 : 0) +
        (blow ? blow.lift : 0),
      z: f.z + (seat ? cos(car!.yaw) * seat[1] : 0),
      yaw: seat ? car!.yaw : mine_ && open ? head : f.yaw,
      pitch:
        air && !open
          ? mine_
            ? PI * 0.46 + nose * 0.5
            : 1.35
          : open
            ? 0.12 + (mine_ ? nose * 0.5 : 0)
            : lean - (mine_ && skid > 0 ? 0.55 : 0) + (blow ? blow.pitch : 0),
      roll:
        (mine_
          ? open
            ? -bank * 0.8
            : air
              ? -bank * 0.9
              : -sideways * 0.06
          : open
            ? sin(clock * 0.7 + f.id) * 0.3
            : 0) + (blow ? blow.roll : 0),
      floor: air ? -99 : f.y,
      frost: f.slow > 0 ? 0.6 : outside(f.x, f.z) ? 0.3 : 0,
      swing: blow ? blow.swing : swing,
      side: blow ? blow.side : side,
    })
    if (open)
      f.silk!.at(
        f.x,
        f.y - 0.4,
        f.z,
        mine_ ? head : f.yaw,
        mine_ ? nose * 0.5 : 0.05,
        mine_ ? -bank : sin(clock * 0.7 + f.id) * 0.3,
      )
    if (mine_) return
    if (f.held !== f.arm.id) {
      f.gun?.drop()
      f.gun = engine.make(armOf(f.arm.id).bits, "bright")
      f.held = f.arm.id
    }
    f.gun!.show(armed_)
    f.gun!.at(
      f.x + sin(f.yaw) * 0.62 - cos(f.yaw) * 0.34,
      f.y + 1.52 - f.duck * 0.55 - (f.load > 0 ? 0.25 : 0),
      f.z + cos(f.yaw) * 0.62 + sin(f.yaw) * 0.34,
      f.yaw,
      f.pitch + (f.load > 0 ? 0.6 : 0),
      0,
      1,
    )
  }
  const glow = [0xcfc8de, 0x7ee0a0, 0x7ab8ff, 0xd59aff, 0xffcf4a]
  // Things only exist on screen near whoever is looking.
  const stock = (dt: number) => {
    const e = eyes(),
      from = phase === "bus" ? bus : e
    let room = 3
    for (const l of lying) {
      const d = hypot(l.x - from.x, l.z - from.z)
      if (l.vy || l.y > l.floor) {
        l.vy -= 16 * dt
        l.y += l.vy * dt
        l.x += (l.vx ?? 0) * dt
        l.z += (l.vz ?? 0) * dt
        if (l.y <= l.floor) {
          l.y = l.floor
          // One hop, and then it stays put.
          l.vy = l.bounced ? 0 : 2.2
          l.bounced = true
          l.vx = l.vz = 0
        }
      }
      if (d > 74 && l.prop) {
        l.prop.drop()
        l.prop = null
      } else if (d < 62 && !l.prop && room > 0) {
        l.prop = engine.make(bitsOf(l.item), "bright")
        room--
      }
      if (l.prop) {
        const arm = l.item.kind === "arm"
        l.prop.at(
          l.x,
          l.y + (arm ? 0.8 : 0.4) + sin(clock * 2 + l.x) * 0.1,
          l.z,
          clock * 1.1 + l.x,
          0,
          0,
          arm ? 1.15 : 0.9,
        )
      }
    }
    for (const c of chests) {
      if (c.high > 0) {
        c.high = max(0, c.high - 7.5 * dt)
        if (!c.high) {
          c.silk?.drop()
          c.silk = null
          puff(c.x, c.y, c.z, 30, 0xfff6e4, 1)
          heard(c.x, c.z, "thump", 140)
        }
      }
      const d = hypot(c.x - from.x, c.z - from.z),
        far = c.crate ? 700 : c.open ? 50 : 110
      if (c.crate && c.open) continue
      if (c.open && c.lift < 1) {
        // Slow to start, then all at once.
        c.lift = min(1, c.lift + dt * 3.6)
        if (c.lift > 0.55 && c.out) spew(c)
      }
      if (d > far + 12 && c.prop) {
        c.prop.drop()
        c.prop = null
        c.lid?.drop()
        c.lid = null
        c.silk?.drop()
        c.silk = null
      } else if (d < far && !c.prop && room > 0) {
        const [base, lid] = c.crate
          ? [crateBits, null]
          : boxes[c.kind as "trunk"].bits
        c.prop = engine.make(base, "bright")
        c.prop.at(c.x, c.y, c.z, c.yaw)
        if (lid) c.lid = engine.make(lid, "bright")
        room--
      }
      if (c.lid) {
        const k = c.lift,
          // Past where it stops, and back again.
          up = k * k * (3 - 2 * k) + sin(k * PI) * 0.16,
          [hy, hz] = boxes[c.kind as "trunk"].hinge
        c.lid.at(
          c.x + sin(c.yaw) * hz,
          c.y + hy,
          c.z + cos(c.yaw) * hz,
          c.yaw,
          -up * 1.9,
        )
      }
      if (c.crate && c.high && c.prop) {
        c.silk ??= engine.make(silk, "bright")
        c.silk.at(c.x, c.y + c.high + 1, c.z, c.yaw)
        c.prop.at(c.x, c.y + c.high, c.z, c.yaw + sin(clock) * 0.1)
      }
    }
    for (const c of cars) {
      const d = hypot(c.x - from.x, c.z - from.z)
      if (c.dead) continue
      if (c !== car && c.hp <= 0) wreck(c)
      if (d > 215 && c.prop) {
        c.prop.drop()
        c.prop = null
      } else if (d < 200 && !c.prop && room > 0) {
        c.prop = engine.make(m.empty(vehicles[c.kind].bits), "bright")
        c.prop.at(c.x, c.y, c.z, c.yaw)
        room--
      }
      if (c === car)
        c.prop?.at(c.x, c.sit.y, c.z, c.yaw, -c.sit.nose, c.sit.side)
    }
  }
  const flake = [0xffffff, 0xd8ecff, 0xb8c8ff, 0xe8d8ff]
  const draw = (dt: number) => {
    let n = 0
    const dot = (
      x: number,
      y: number,
      z: number,
      s: number,
      c: number,
      glow = 1,
    ) => {
      if (n < 2790) dust.set(n++, x, y, z, s, c, glow)
    }
    for (let i = specks.length - 1; i >= 0; i--) {
      const s = specks[i]
      s[6] -= dt
      if (s[6] < 0) {
        specks[i] = specks[specks.length - 1]
        specks.pop()
        continue
      }
      s[4] -= 12 * dt
      s[0] += s[3] * dt
      s[1] += s[4] * dt
      s[2] += s[5] * dt
      dot(s[0], s[1], s[2], s[8] * min(1, s[6] * 3), s[7])
    }
    for (let i = traces.length - 1; i >= 0; i--) {
      const q = traces[i]
      q.life -= dt
      if (q.life <= 0) {
        traces[i] = traces[traces.length - 1]
        traces.pop()
        continue
      }
      const l = hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]),
        away = hypot(q.a[0] - eye[0], q.a[2] - eye[2]),
        k_ = min(16, Math.ceil(l / 1.5))
      for (let k = 0; k < k_; k++) {
        const f = (k + 0.5) / k_
        dot(
          q.a[0] + (q.b[0] - q.a[0]) * f,
          q.a[1] + (q.b[1] - q.a[1]) * f,
          q.a[2] + (q.b[2] - q.a[2]) * f,
          0.1 + away * 0.0016,
          q.ink,
        )
      }
    }
    for (const b of shots) {
      if (!b.lob) {
        dot(b.x, b.y, b.z, 0.32, b.ink)
        dot(b.x, b.y, b.z, 0.2, 0xffffff)
      }
      if (hypot(b.x - eye[0], b.z - eye[2]) < 120)
        gp.tail(b.x, b.y, b.z, b.ink, !!b.lob || b.drop > 0)
    }
    // How good a thing is, as a little pillar of light over it.
    for (const l of lying)
      if (l.prop && l.item.kind !== "feed")
        for (let k = 0; k < 2 + l.item.rare; k++)
          dot(
            l.x,
            l.y +
              0.12 +
              ((k * 0.42 + clock * 0.5) % (0.6 + l.item.rare * 0.42)),
            l.z,
            0.09,
            glow[l.item.rare],
          )
    for (const c of chests) {
      if (!c.prop) continue
      if (c.open) {
        // Dust in the light, for a while.
        if (c.lift < 1)
          for (let k = 0; k < 10; k++)
            dot(
              c.x + sin(k * 2.1 + clock * 3) * 0.6,
              c.y + 0.6 + ((k * 0.3 + clock * 3) % 2.4),
              c.z + cos(k * 2.1 + clock * 3) * 0.6,
              0.1,
              boxes[c.kind as "trunk"]?.ink ?? 0xffd04a,
            )
        continue
      }
      if (c.crate)
        for (let k = 0; k < 24; k++)
          dot(
            c.x + sin(clock + k) * 0.6,
            c.y + c.high + 3 + ((k * 2.4 + clock * 4) % 58),
            c.z + cos(clock + k) * 0.6,
            0.8,
            k % 2 ? 0x7ab8ff : 0xffcf4a,
          )
      else if (hypot(c.x - eye[0], c.z - eye[2]) < 45)
        for (let k = 0; k < 6; k++)
          dot(
            c.x + sin(k * 2.1 + clock) * 0.7,
            c.y + 0.6 + ((k * 0.5 + clock * 0.7) % 2.2),
            c.z + cos(k * 2.1 + clock) * 0.7,
            0.08,
            boxes[c.kind as "trunk"].ink,
          )
      // The golden ones can be seen from the air.
      if (c.kind === "gold" && phase !== "ground")
        for (let k = 0; k < 8; k++)
          dot(
            c.x,
            c.y + 2 + ((k * 3 + clock * 6) % 24),
            c.z,
            0.5,
            k % 2 ? 0xffd04a : 0xfff1c0,
          )
    }
    if (phase === "air") {
      for (const t of warm) {
        if (hypot(t.x - me.x, t.z - me.z) > 330) continue
        const y0 = max(0, engine.height(t.x, t.z))
        for (let k = 0; k < 40; k++) {
          const y = ((k * 7.1 + clock * 11) % t.top) + y0,
            a = k * 2.4 + y * 0.05,
            r = t.r * (0.25 + ((k * 0.37) % 0.7))
          dot(
            t.x + sin(a) * r,
            y,
            t.z + cos(a) * r,
            0.42,
            k % 3 ? 0xffe0b0 : 0xffc07a,
          )
        }
      }
      if (glide) {
        // Off the tips, thicker the faster it goes.
        const ink = mine_.wake,
          n_ = floor(max(0, min(10, (air_ - 14) * 0.5)))
        for (const s of [-1, 1])
          for (let k = 0; k < n_; k++) {
            const b = 0.6 + k * 0.7 + ((clock * 9) % 0.7),
              o = s * 3.6
            dot(
              me.x - cos(head) * o - sin(head) * b,
              me.y + 4.6 + s * sin(bank) * -2.4 + sin(nose) * b,
              me.z + sin(head) * o - cos(head) * b,
              0.16 * (1 - k / 12),
              ink[k % 2],
            )
          }
      } else
        // Air going past.
        for (let k = 0; k < 16; k++) {
          const a = k * 2.4,
            r = 1.6 + ((k * 1.7) % 3.4)
          dot(
            me.x + sin(a) * r,
            me.y - 6 + ((k * 3.1 + clock * -me.vy * 0.8) % 14),
            me.z + cos(a) * r,
            0.07,
            0xffffff,
          )
        }
    }
    if (bus.on && phase !== "lobby")
      for (let k = 0; k < 26; k++) {
        const s = (k * 1.9 + clock * 40) % 50
        for (const q of [-1.9, 1.9])
          dot(
            bus.x - sin(line.yaw) * (9 + s) + cos(line.yaw) * q,
            bus.y + 2 + sin(k * 3 + clock * 6) * s * 0.03,
            bus.z - cos(line.yaw) * (9 + s) - sin(line.yaw) * q,
            0.8 - s * 0.012,
            s < 12 ? 0xffb03c : 0xf4ecff,
          )
      }
    // The wall of snow itself: tall and thick up close, and the whole ring of it
    // from up in the air.
    if (storm.r < 1900) {
      const up = eye[1] > 90,
        dx = eye[0] - storm.x,
        dz = eye[2] - storm.z,
        off_ = abs(hypot(dx, dz) - storm.r),
        a0 = atan2(dx, dz)
      if (up || off_ < 260) {
        const wide = up ? PI : min(PI, 120 / max(6, storm.r)),
          cols = up ? 170 : 112,
          rows = up ? 3 : 19
        for (let i = 0; i < cols; i++) {
          const u = ((i + 0.5) / cols - 0.5) * 2,
            // Thickest where it's closest.
            a = a0 + (up ? u : u * abs(u) ** 0.8) * wide,
            x = storm.x + sin(a) * storm.r,
            z = storm.z + cos(a) * storm.r,
            y = max(0, engine.height(x, z))
          if (up && (x < -3400 || x > 700 || abs(z) > 1100)) continue
          for (let j = 0; j < rows; j++) {
            const v =
                ((j + ((clock * 0.9 + i * 0.37) % 1)) / rows) * (up ? 60 : 34),
              q = sin(i * 12.9 + j * 4.1) * (up ? 4 : 1.4)
            dot(
              x + sin(a) * q,
              y + v,
              z + cos(a) * q,
              up ? 5 : 0.3 + ((i * 7 + j * 3) % 5) * 0.11,
              flake[(i + j) % 4],
            )
          }
        }
      }
      // Out in it, it's all round.
      if (!up && phase === "ground" && outside(me.x, me.z))
        for (let k = 0; k < 150; k++) {
          const a = k * 2.4 + clock * 0.4,
            r = 2 + ((k * 7.3) % 22)
          dot(
            eye[0] + sin(a) * r,
            eye[1] + 7 - ((k * 1.7 + clock * 9) % 14),
            eye[2] + cos(a) * r,
            0.1,
            flake[k % 4],
          )
        }
    }
    gp.draw(dt, dot, eye, armedNow() ? muzzle : undefined)
    dust.draw(n)
  }
  // --------------------------------------------------------------- the camera
  const out_: Free = {
      eye,
      look: [0, 0, 0],
      fov: 60,
      room: false,
      set: true,
      roll: 0,
    },
    on_: V3 = [0, 0, 0]
  const behind = (
    x: number,
    y: number,
    z: number,
    back: number,
    fx: number,
    fy: number,
    fz: number,
    snug: boolean,
  ) => {
    let far = back
    if (snug)
      for (let q = 0.4; q <= back; q += 0.4)
        if (solid(x - fx * q, y - fy * q - 0.3, z - fz * q)) {
          far = max(0.5, q - 0.6)
          break
        }
    eye[0] = x - fx * far
    eye[1] = y - fy * far
    eye[2] = z - fz * far
    const g = max(0, engine.height(eye[0], eye[2])) + 0.6
    if (eye[1] < g) eye[1] = g
    out_.look[0] = eye[0] + fx * 20
    out_.look[1] = eye[1] + fy * 20
    out_.look[2] = eye[2] + fz * 20
    on_[0] = x
    on_[1] = y
    on_[2] = z
    out_.on = on_
    out_.roll = 0
  }
  // How far back the camera hangs in the air, and how far down it looks.
  let hang = 0,
    slope = 0.6
  const camera = (dt: number): Free => {
    gp.grip(false)
    const [fx, fy, fz] = face(me),
      up = w.upright?.() ?? false
    if (phase === "lobby") {
      const a = clock * 0.05,
        x = bus.x + sin(line.yaw) * 60,
        z = bus.z + cos(line.yaw) * 60
      eye[0] = x + sin(a) * 34
      eye[1] = bus.y + 9
      eye[2] = z + cos(a) * 34
      return { eye, look: [x, bus.y + 1, z], fov: up ? 74 : 52, room: false }
    }
    if (phase === "bus") {
      behind(bus.x, bus.y + 5, bus.z, up ? 40 : 31, fx, fy, fz, false)
      out_.fov = up ? 74 : 62
      return out_
    }
    if (phase === "out" && watch) {
      const e = watch,
        q = clock * 0.12
      behind(e.x, e.y + 3, e.z, 11, sin(q) * 0.93, -0.36, cos(q) * 0.93, true)
      out_.fov = 56
      return out_
    }
    if (phase === "out" || phase === "over") {
      const q = clock * 0.35
      behind(
        me.x,
        me.y + 2.2,
        me.z,
        8,
        sin(q) * 0.96,
        -0.28,
        cos(q) * 0.96,
        true,
      )
      out_.fov = 52
      return out_
    }
    if (phase === "air") {
      showHeld(null)
      // From behind and above, further back once there is a wing to see.
      const wide = glide ? opened : 0,
        down = glide ? me.pitch * 0.7 + 0.1 : me.pitch * 0.8 + 0.4
      hang += (wide - hang) * ease(3, dt)
      slope += (down - slope) * ease(8, dt)
      behind(
        me.x + vx * 0.06 * (1 - hang),
        me.y + 1.5 + hang * 2.4,
        me.z + vz * 0.06 * (1 - hang),
        9 + hang * 8,
        sin(me.yaw) * cos(slope),
        -sin(slope),
        cos(me.yaw) * cos(slope),
        high() < 90,
      )
      lens +=
        ((glide ? 56 + air_ * 0.12 : 62 + min(14, -me.vy * 0.22)) - lens) *
        ease(4, dt)
      out_.fov = lens + (up ? 8 : 0)
      out_.roll = bank * (glide ? 0.14 : 0.24)
      const rush = glide ? 0 : max(0, (-me.vy - 44) * 0.004)
      eye[0] += (random() - 0.5) * (rush + shake * 0.2)
      eye[1] += (random() - 0.5) * (rush + shake * 0.2)
      return out_
    }
    if (car) {
      const k = vehicles[car.kind],
        jolt = shake * 0.2
      behind(
        me.x,
        me.y + 2.5,
        me.z,
        (k.seat ? 6.4 : 8.4) + min(3, abs(car.v) * 0.09),
        fx,
        fy,
        fz,
        true,
      )
      eye[1] += (random() - 0.5) * jolt
      lens += (60 + min(16, abs(car.v) * 0.45) - lens) * ease(4, dt)
      out_.fov = lens
      return out_
    }
    const item = held(),
      a = item?.kind === "arm" ? armOf(item.id) : null,
      g = item ? lookOf(item) : null,
      close = first || ads > 0.4,
      jolt = shake * 0.2,
      { x, y, z, yaw, pitch, duck } = me,
      v = gp.hold(dt, {
        turn: lagX,
        tip: lagY,
        pace: me.pace,
        beat: me.beat,
        vy: me.vy,
        air: off > 0.05,
        run: sprinting && !busy,
        ads,
        load: a && loading > 0 ? 1 - loading / a.load : -1,
        swap,
        tilt: tilt + (skid > 0 ? 0.5 : 0),
      })
    lens +=
      ((ads > 0.4 && a
        ? a.fov
        : (up ? 68 : 62) + (dashT > 0 ? 7 : max(0, me.pace - 7) * 1.4)) -
        lens) *
      ease(ads > 0.4 ? 16 : 9, dt)
    tilt += (sideways * 0.16 - tilt) * ease(9, dt)
    showHeld(item)
    if (close) {
      eye[0] = x + (random() - 0.5) * jolt
      eye[1] = y + 2.35 + sag - duck * 0.85 + (random() - 0.5) * jolt
      eye[2] = z + (random() - 0.5) * jolt
      out_.look[0] = eye[0] + fx * 20
      out_.look[1] = eye[1] + fy * 20
      out_.look[2] = eye[2] + fz * 20
      out_.on = undefined
      out_.roll = tilt * 0.1 * (1 - ads * 0.7)
      if (g) {
        const right = (up ? 0.2 : 0.36) * (1 - ads) + v.right,
          low =
            0.4 * (1 - ads) +
            v.low +
            (g.line * 0.54 + 0.004) * ads +
            (busy ? sin(clock * 9) * 0.03 - 0.1 : 0),
          ahead = 0.86 - ads * 0.1 + v.ahead,
          ux = sin(yaw) * sin(pitch),
          uy = cos(pitch),
          uz = cos(yaw) * sin(pitch),
          gx = eye[0] + fx * ahead - cos(yaw) * right - ux * low,
          gy = eye[1] + fy * ahead - uy * low,
          gz = eye[2] + fz * ahead + sin(yaw) * right - uz * low
        g.prop.show(g.reticle !== "scope" || ads < 0.82)
        g.prop.at(
          gx,
          gy,
          gz,
          yaw + v.yaw,
          pitch + v.pitch,
          v.roll,
          a ? 0.54 : 0.34,
        )
        gp.grip(
          !!a && (g.reticle !== "scope" || ads < 0.82),
          gx,
          gy,
          gz,
          yaw + v.yaw,
          pitch + v.pitch,
          v.roll,
          0.54,
        )
        muzzle[0] = gx + fx * 0.8 + ux * 0.05
        muzzle[1] = gy + fy * 0.8 + uy * 0.05
        muzzle[2] = gz + fz * 0.8 + uz * 0.05
      }
    } else {
      const side = up ? 1.15 : 1.35
      behind(
        x - cos(yaw) * side,
        y + 2.95 + sag * 0.6 - duck * 0.5,
        z + sin(yaw) * side,
        (up ? 6.8 : 5.4) - ads * 1.6,
        fx,
        fy,
        fz,
        true,
      )
      eye[1] += (random() - 0.5) * jolt
      on_[0] = x
      on_[1] = y + 1.6
      on_[2] = z
      out_.roll = shake * sin(clock * 40) * 0.015
      if (g) {
        const hx = x + sin(yaw) * (0.62 - v.push * 0.5) - cos(yaw) * 0.34,
          hz = z + cos(yaw) * (0.62 - v.push * 0.5) + sin(yaw) * 0.34,
          hy = y + 1.52 - duck * 0.55 - (loading > 0 ? 0.25 : 0)
        g.prop.at(
          hx,
          hy,
          hz,
          yaw,
          pitch - v.lift + (loading > 0 ? 0.6 : 0),
          0,
          a ? 1 : 0.6,
        )
        muzzle[0] = hx + fx * 1.2
        muzzle[1] = hy + fy * 1.2 + 0.08
        muzzle[2] = hz + fz * 1.2
      }
    }
    out_.fov = lens + v.zoom
    return out_
  }
  // ------------------------------------------------------------- frame by frame
  let beat = 0,
    late = 0
  const place = () => {
      const e = eyes()
      let best = "",
        d = 190
      for (const s of landings) {
        const l = hypot(s.at[0] - e.x, s.at[1] - e.z)
        if (l < d) {
          d = l
          best = s.name
        }
      }
      where = best
    },
    hinted = {
      hit: false,
      weak: false,
      out: false,
      who: false,
      soft: false,
      wide: 0,
      ads: 0,
      load: -1,
      dealt: 0,
      chill: 0,
    }
  return {
    frame(dt: number, h: Hands): Free {
      clock += dt
      thumbs = h.touch
      beat++
      asked = 2
      shake *= exp(-dt * 5)
      chill *= exp(-dt * 1.4)
      if (beat % 20 === 1) place()
      if (phase === "lobby") {
        busProp.at(
          bus.x + sin(line.yaw) * 60,
          bus.y + sin(clock) * 0.6,
          bus.z + cos(line.yaw) * 60,
          line.yaw,
        )
        for (const [i, l] of [
          [0, 5.4],
          [1, -6],
        ])
          blades[i].at(
            bus.x + sin(line.yaw) * (60 + l),
            bus.y + 5.9 + sin(clock) * 0.6,
            bus.z + cos(line.yaw) * (60 + l),
            clock * 14,
          )
        return camera(dt)
      }
      // The 80, running to schedule for once.
      if (bus.on) {
        bus.t += dt / line.secs
        bus.x = line.a[0] + (line.b[0] - line.a[0]) * bus.t
        bus.z = line.a[1] + (line.b[1] - line.a[1]) * bus.t
        busProp.at(
          bus.x,
          bus.y + sin(clock * 1.4) * 0.5,
          bus.z,
          line.yaw,
          0.05,
          sin(clock * 0.9) * 0.03,
        )
        for (const [i, l] of [
          [0, 5.4],
          [1, -6],
        ])
          blades[i].at(
            bus.x + sin(line.yaw) * l,
            bus.y + 5.9 + sin(clock * 1.4) * 0.5,
            bus.z + cos(line.yaw) * l,
            clock * 17,
          )
        for (const f of folk)
          if (!f.me && f.at === "bus" && bus.t > max(0.03, f.leap)) {
            f.at = "air"
            f.from = [bus.x, bus.y, bus.z]
            f.drop = 0
            f.long =
              9 + hypot(f.to[0] - bus.x, f.to[2] - bus.z) / 26 + random() * 5
          }
        if (bus.t > 0.97 && phase === "bus") leap()
        if (bus.t > 1.25) {
          bus.on = false
          busProp.show(false)
          blades.forEach((b) => b.show(false))
        }
      }
      if (phase === "bus") {
        me.yaw -= h.turn
        me.pitch = max(-0.3, min(1.1, me.pitch + h.tip))
        me.x = bus.x
        me.y = bus.y
        me.z = bus.z
      } else if (phase === "air") sky(dt, h)
      else if (phase === "ground") {
        me.sore += dt
        me.hit = max(0, me.hit - dt)
        if (car) drive(dt, h)
        else mine(dt, h)
        for (let i = lying.length - 1; i >= 0; i--) {
          const l = lying[i]
          if (
            clock - l.born < (l.born < 0 ? 0 : 0.6) ||
            abs(l.x - me.x) > 1.5 ||
            abs(l.z - me.z) > 1.5 ||
            abs(l.floor - me.y) > 1.6 ||
            car
          )
            continue
          // Cells and seconds go straight in. Anything they put down doesn't.
          if (!l.left && fits_(l.item)) take(l)
        }
        // Chests hum.
        if (!car && beat % 95 === 0)
          for (const c of chests)
            if (!c.open && hypot(c.x - me.x, c.z - me.z) < 16) {
              w.sfx("hush")
              break
            }
        if (me.hp < 35 && beat % 60 === 0) w.sfx("heart")
      }
      weather(dt)
      const e = phase === "bus" ? bus : eyes(),
        far: Who[] = [],
        close: [number, Who][] = []
      far_++
      for (const f of folk) {
        if (f.me || f.at === "out" || f.at === "bus") continue
        const d = hypot(f.x - e.x, f.z - e.z)
        if (f.at === "air") {
          f.drop += dt / f.long
          const k = min(1, f.drop),
            // Quick at first, then hanging about.
            s = k * k * (3 - 2 * k),
            v = k < 0.35 ? k * 1.75 : 0.6125 + ((k - 0.35) / 0.65) * 0.3875
          f.x = f.from[0] + (f.to[0] - f.from[0]) * s
          f.z = f.from[2] + (f.to[2] - f.from[2]) * s
          f.y = f.from[1] + (f.to[1] - f.from[1]) * v
          f.yaw = atan2(f.to[0] - f.from[0], f.to[2] - f.from[2])
          if (k >= 1) {
            f.at = "ground"
            f.y = f.to[1]
            f.landed = clock
            f.goal = "loot"
            f.wait = 1.4 + random() * 2
            // Straight into whatever they were aiming for.
            if (f.chest && !f.chest.open) openChest(f.chest, f)
            f.chest = null
          }
          close.push([d * 0.4, f])
          continue
        }
        if (d < NEAR) {
          if (f.duel) f.duel = null
          think(f, dt)
          if (d < 135) close.push([d, f])
        } else {
          far.push(f)
          // Taking turns, since nobody is there to see.
          if ((f.id + far_) % 6 === 0) drift(f, dt * 6)
        }
      }
      settleUp(dt, far)
      close.sort((a, b) => a[0] - b[0])
      const shown = close.slice(0, 15).map((c) => c[1])
      for (const f of folk) {
        const q = f.fling
        if (!q) continue
        q.t += dt
        q.vy -= 17 * dt
        const nx = f.x + q.vx * dt,
          nz = f.z + q.vz * dt
        if (!solid(nx, f.y + 1, nz)) {
          f.x = nx
          f.z = nz
        } else q.vx = q.vz = 0
        const low = under(f.x, f.z, f.y + 0.5) ?? f.y
        f.y = max(low, f.y + q.vy * dt)
        if (f.y <= low) {
          q.vy = 0
          q.vx *= exp(-dt * 6)
          q.vz *= exp(-dt * 6)
        }
        if (q.t > 0.85) {
          puff(f.x, f.y + 0.6, f.z, 40, 0xffd04a, 1.3)
          f.fling = null
        }
      }
      for (const f of folk)
        if (f.me || f.fling) pose(f)
        else if (shown.includes(f)) pose(f)
        else if (f.body) undress(f)
      for (let i = shots.length - 1; i >= 0; i--)
        if (fly(shots[i], dt)) shots.splice(i, 1)
      for (let i = booms.length - 1; i >= 0; i--)
        if ((booms[i].life -= dt) < 0) booms.splice(i, 1)
      if (phase === "ground" && !car) {
        const [fx, fy, fz] = face(me),
          q = trace(eye, fx, fy, fz, 90, me, 0.25)
        mark = q.who
        markWeak = q.weak
      } else mark = null
      stock(dt)
      if (ping.at) {
        const [x, z] = ping.at,
          l = hypot(x - me.x, z - me.z)
        ping.prop.at(x, max(0, engine.height(x, z)) + 2, z, clock)
        if (l < 9 && phase === "ground") {
          ping.at = null
          ping.prop.show(false)
        }
      }
      draw(dt)
      late = dt
      return camera(late)
    },
    begin: board,
    driving: () => !!car,
    jump,
    use,
    hold,
    reload,
    last: () => hold(kit.last),
    next: (by = 1) => {
      // Past the empty ones.
      for (let i = 1; i <= SLOTS; i++) {
        const k = (kit.slot + by * i + SLOTS * 5) % SLOTS
        if (kit.slots[k]) return hold(k)
      }
    },
    drop: () => put(kit.slot),
    // ------------------------------------------------------- the bag
    // Swaps two pockets. Whatever was in hand stays in hand.
    move(a: number, b: number) {
      if (a === b || busy) return
      const v = kit.slots
      ;[v[a], v[b]] = [v[b], v[a]]
      const p = v[b],
        q = v[a]
      // The same thing twice goes in one pile.
      if (p && q && p.kind !== "arm" && p.kind === q.kind && p.id === q.id) {
        const n = min(q.n, top(p) - p.n)
        p.n += n
        q.n -= n
        if (q.n <= 0) v[a] = null
      }
      if (kit.slot === a) kit.slot = b
      else if (kit.slot === b) kit.slot = a
      loading = 0
      w.sfx("grab")
    },
    toss: put,
    // Half of a pile, on the ground, for a friend or for later.
    split(i: number) {
      const it = kit.slots[i]
      if (!it || it.kind === "arm" || it.n < 2 || busy) return
      const n = floor(it.n / 2)
      it.n -= n
      onGround({ ...it, n })
    },
    dump(k: Feed) {
      const n = min(kit.feed[k], feeds[k].n)
      if (!n) return
      kit.feed[k] -= n
      onGround({ kind: "feed", id: k, rare: 0, n })
    },
    // Blasters first, best first, then food, then things to throw.
    tidy() {
      if (busy) return
      const now = held(),
        rank = (i: Item | null) =>
          !i
            ? 99
            : i.kind === "arm"
              ? 10 - i.rare - worth(i.id, i.rare) * 0.1
              : i.kind === "heal"
                ? 30 - i.rare
                : 40 - i.rare
      kit.slots.sort((a, b) => rank(a) - rank(b))
      const at = now ? kit.slots.indexOf(now) : 0
      kit.slot = max(0, at)
      loading = 0
      w.sfx("grab")
    },
    // What is within arm's reach.
    around() {
      if (me.at !== "ground" || car) return []
      return lying
        .filter(
          (l) =>
            hypot(l.x - me.x, l.z - me.z) < 5 &&
            abs(l.floor - me.y) < 2 &&
            clock - l.born > 0.4,
        )
        .sort(
          (a, b) =>
            hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z),
        )
        .slice(0, 8)
        .map((l) => ({ id: l.id, item: { ...l.item } }))
    },
    // Picks one of those up, into a pocket of their choosing if they like.
    pick(id: number, slot = -1) {
      const l = lying.find((v) => v.id === id)
      if (!l || busy || hypot(l.x - me.x, l.z - me.z) > 6) return
      if (slot >= 0 && l.item.kind !== "feed") {
        const there = kit.slots[slot]
        if (
          there &&
          !(
            there.kind !== "arm" &&
            there.kind === l.item.kind &&
            there.id === l.item.id
          )
        )
          put(slot)
        if (!kit.slots[slot]) {
          kit.slots[slot] = { ...l.item }
          l.prop?.drop()
          lying.splice(lying.indexOf(l), 1)
          w.sfx("draw")
          return
        }
      }
      take(l)
    },
    lob: () => lobIt(kit.slots.findIndex((s) => s?.kind === "lob")),
    heal() {
      // Whatever does the most good for what they're short of.
      let best = -1,
        most = 0
      kit.slots.forEach((s, i) => {
        if (s?.kind !== "heal") return
        const v = heals[s.id],
          n =
            (max(0, min(v.top[0], me.hp + v.hp) - me.hp) *
              (me.hp < 50 ? 1.6 : 1) +
              max(0, min(v.top[1], me.warm + v.warm) - me.warm)) /
            v.secs
        if (n > most) {
          most = n
          best = i
        }
      })
      if (best >= 0) eat(best)
      else w.shout(me.hp > 99 ? "Nothing to mend" : "Nothing to eat", 900)
    },
    dash(x: number, y: number) {
      if (dashWait > 0 || phase !== "ground" || car) return
      const a = me.yaw - atan2(x, y || (x ? 0 : 1))
      dx_ = sin(a)
      dz_ = cos(a)
      if (me.pace > 7.4 && off < 0.1 && ux * dx_ + uz * dz_ > 5) {
        // Already running: down and slide.
        const v = max(13.2, me.pace * 1.25)
        ux = dx_ * v
        uz = dz_ * v
        skid = 1.05
        dashWait = 1.1
        w.sfx("slip")
        return
      }
      dashT = 0.3
      dashWait = 1.9
      w.sfx("dash")
    },
    view(one: boolean) {
      first = one
    },
    ping(x: number, z: number) {
      const same = ping.at && hypot(ping.at[0] - x, ping.at[1] - z) < 26
      ping.at = same ? null : [x, z]
      ping.prop.show(!same)
    },
    pinged: () => ping.at,
    spectate(by = 1) {
      const up = folk.filter((f) => f.at === "ground" && !f.me),
        i = watch ? up.indexOf(watch) : -1
      watch = up[(i + by + up.length) % up.length] ?? null
    },
    line,
    storm,
    circles,
    folk,
    chests,
    cars,
    walls,
    kit,
    me,
    bus,
    at: () => {
      const e = phase === "out" ? eyes() : me
      return { x: e.x, y: e.y, z: e.z, yaw: me.yaw, pitch: me.pitch, eye }
    },
    pain: () =>
      clock - painAt < 0.9 && me.by
        ? ((((me.yaw - painFrom + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
        : null,
    marks() {
      const i = held(),
        a = i?.kind === "arm" ? armOf(i.id) : null
      hinted.hit = clock - lastHit < 0.09
      hinted.weak = clock - lastWeak < 0.16
      hinted.out = clock - lastOut < 0.3
      hinted.who = !!mark
      hinted.soft = !!mark && markWeak
      hinted.wide =
        (a?.loose ?? 0.01) *
        (1 - ads * 0.65) *
        (1 + min(1, me.pace / 9) * 0.5 + bloom)
      hinted.ads = ads
      hinted.load = a && loading > 0 ? min(1, 1 - loading / a.load) : -1
      hinted.dealt = clock - dealtAt < 0.9 ? round(dealt) : 0
      hinted.chill = chill
      return hinted
    },
    told(): Told {
      const i = held(),
        a = i?.kind === "arm" ? armOf(i.id) : null,
        r = phase === "ground" ? reach() : null,
        next = aim(),
        ring = rings[min(storm.i, rings.length - 1)],
        e = eyes()
      return {
        phase,
        alive,
        outs: me.outs,
        hp: max(0, Math.ceil(me.hp)),
        warm: max(0, Math.ceil(me.warm)),
        slot: kit.slot,
        slots: kit.slots.map((s) => (s ? { ...s } : null)),
        ammo: i?.kind === "arm" ? i.n : 0,
        mag: a?.mag ?? 0,
        spare: a ? kit.feed[feedOf(a.id)] : 0,
        feed: { ...kit.feed },
        reticle: i ? lookOf(i).reticle : "post",
        ring: min(storm.i + 1, rings.length),
        closing: storm.closing,
        left:
          storm.i >= rings.length
            ? 0
            : max(0, Math.ceil((ring[storm.closing ? 1 : 0] - storm.t) * pace)),
        outside: phase === "ground" && outside(me.x, me.z),
        far: max(0, round(hypot(e.x - next.x, e.z - next.z) - next.r)),
        place: me.place,
        near: car
          ? { word: "Get out", item: null, key: true }
          : !r
            ? null
            : "chest" in r
              ? {
                  word: r.chest.crate
                    ? "Open the package"
                    : "Open the " + boxes[r.chest.kind as "trunk"].name,
                  item: null,
                  key: true,
                }
              : "car" in r
                ? {
                    word:
                      "Drive the " + vehicles[r.car.kind].name.toLowerCase(),
                    item: null,
                    key: true,
                  }
                : {
                    word:
                      (fits_(r.lying.item) ? "" : "Swap for ") +
                      nameOf(r.lying.item),
                    item: { ...r.lying.item },
                    key: true,
                  },
        busy: busy
          ? {
              word: kit.slots[busy.slot] ? nameOf(kit.slots[busy.slot]!) : "",
              at: round((busy.t / busy.full) * 20) / 20,
            }
          : null,
        high: phase === "air" ? round(high() / 5) * 5 : 0,
        glide,
        fast:
          phase === "air"
            ? round((glide ? air_ : hypot(vx, vz, me.vy)) * 0.45) * 5
            : 0,
        rising: phase === "air" && glide && lifted > 2,
        car: car
          ? {
              name: vehicles[car.kind].name,
              hp: max(0, round((car.hp / vehicles[car.kind].hp) * 100)),
              kmh: round(abs(car.v) * 2.24),
            }
          : null,
        watch: phase === "out" ? (watch?.name ?? null) : null,
        where,
      }
    },
    // What it is graded on: how many people they outlasted, and the win.
    grade: () => (me.place ? RIDERS + 1 - me.place : 0),
    tally: () => ({
      place: me.place || alive,
      outs: me.outs,
      dealt: round(me.dealt),
      chests: me.chests,
      ran: round(ran),
      secs: round(lived || clock),
      drops,
    }),
    // For the page to try things out with, and for the bots that test it.
    give(i: Item) {
      const at = kit.slots.findIndex((s) => !s)
      kit.slots[at < 0 ? kit.slot : at] = i
      if (i.kind === "arm") kit.feed[feedOf(i.id)] += 60
    },
    close() {
      dust.drop()
      gp.drop()
      looks.forEach((v) => v.prop.drop())
      folk.forEach(undress)
      lying.forEach((l) => l.prop?.drop())
      chests.forEach((c) => {
        c.prop?.drop()
        c.lid?.drop()
        c.silk?.drop()
      })
      cars.forEach((c) => c.prop?.drop())
      pads.forEach((p) => p.prop.drop())
      walls.forEach((b) => b.prop.drop())
      shots.forEach((b) => b.prop?.drop())
      busProp.drop()
      blades.forEach((b) => b.drop())
      ping.prop.drop()
      engine.empty(null)
      engine.traffic(true)
      engine.fell()
    },
  }
}
