import { armLevel, armPaint, modelOf, armOf, sharp, type Arm } from "./arms"
import type { Bit, Engine, Figure, Free, Prop } from "./engine"
import { ease, gait, stance, turned } from "./figures"
import { foes, ship, type Foe, type Site } from "./invaders"
import type { SoundName } from "./sound"
import type { Tops } from "./tops"
import type { Ground } from "./walk"
import { dressed, type Look } from "./wardrobe"

// Holding a landmark against whatever comes out of the sky. Everything here is
// the game itself: Defend.tsx puts the numbers and the buttons around it.
const {
  sin,
  cos,
  max,
  min,
  hypot,
  atan2,
  PI,
  abs,
  random,
  floor,
  round,
  sqrt,
} = Math
type V3 = [number, number, number]
export const R = 80
const N = R * 2,
  HOME = 3.4,
  HP = 100
export const levels = {
  easy: { name: "Friendly", hp: 0.75, hurt: 0.6, many: 0.8, pay: 0.8 },
  fair: { name: "Fair", hp: 1, hurt: 1, many: 1, pay: 1 },
  hard: { name: "Finals week", hp: 1.35, hurt: 1.45, many: 1.25, pay: 1.45 },
}
export type Level = keyof typeof levels
export const WAVES = 10
export const builds = {
  turret: { name: "Turret", price: 120, most: 6, key: "Z" },
  wall: { name: "Wall", price: 40, most: 10, key: "X" },
  fix: { name: "Mend", price: 90, most: 99, key: "V" },
  hot: { name: "Overclock", price: 110, most: 5, key: "B" },
} as const
export type Built = keyof typeof builds
type Enemy = {
  kind: Foe
  x: number
  y: number
  z: number
  yaw: number
  hp: number
  full: number
  pace: number
  beat: number
  hurt: number
  cold: number
  // Seconds until it lands, then until it can strike again.
  fall: number
  wait: number
  // After the person rather than the landmark.
  mad: boolean
  arm: number
  spin: number
  // Where it was a while ago, and how long ago that was.
  was: [number, number, number]
  // Whether it has a clear throw at the landmark, and when it last looked.
  clear: boolean
  asked: number
  // How many it has thrown. After a few it loses patience and walks in.
  tosses: number
  body: Figure
  id: number
}
type Shot = {
  kind: "arc" | "rocket" | "home" | "disc" | "orb" | "foe" | "ball"
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  arm: Arm | null
  hurt: number
  ink: number
  seen: number[]
  to?: Enemy
}
type Speck = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
]
type Trace = {
  a: V3
  b: V3
  ink: number
  life: number
  wide: number
  bent?: boolean
}
type Tower = {
  x: number
  y: number
  z: number
  yaw: number
  wait: number
  hp: number
  base: Prop
  head: Prop
}
type Fence = {
  x: number
  y: number
  z: number
  yaw: number
  hp: number
  prop: Prop
  cells: number[]
}
type Gift = {
  kind: "double" | "mend" | "heal" | "jump"
  x: number
  y: number
  z: number
  life: number
  prop: Prop
}
const ink = 0x1a1433,
  red = 0xc5203a,
  cream = 0xfff1e2,
  gold = 0xffd04a,
  steel = 0x8f88a0,
  mint = 0x7addd6
const beacon: Bit[] = [
    [0, 0, 0, 3.2, 0.3, 3.2, 0xd8c8b8],
    [0, 0.3, 0, 2.4, 0.3, 2.4, cream],
    [0, 0.6, 0, 1.2, 0.9, 1.2, red],
    [0, 0.7, 0.61, 0.7, 0.5, 0.03, cream, 0.5],
    [0, 1.5, 0, 0.8, 0.2, 0.8, steel],
    [0, 1.7, 0, 0.44, 1.5, 0.44, 0x9fe8f0, 1],
    [0, 3.2, 0, 0.8, 0.2, 0.8, steel],
    [0, 3.4, 0, 0.3, 0.6, 0.3, gold, 1],
  ],
  towerBase: Bit[] = [
    [0, 0, 0, 1.2, 0.16, 1.2, ink],
    [0, 0.16, 0, 0.5, 0.9, 0.5, steel],
    [0, 1, 0, 0.8, 0.16, 0.8, red],
  ],
  towerHead: Bit[] = [
    [0, 0, 0, 0.8, 0.6, 0.9, red],
    [0, 0.6, -0.1, 0.4, 0.16, 0.4, cream],
    [-0.2, 0.18, 0.75, 0.14, 0.14, 0.8, steel],
    [0.2, 0.18, 0.75, 0.14, 0.14, 0.8, steel],
    [0, 0.34, 0.46, 0.3, 0.14, 0.04, mint, 1],
  ],
  fence: Bit[] = [
    [0, 0, 0, 4, 0.4, 0.7, 0x8a5238],
    [0, 0.42, 0, 3.8, 0.4, 0.6, 0x9a6244],
    [0, 0.84, 0, 4, 0.4, 0.7, 0x8a5238],
    [-1.8, 0, 0, 0.2, 1.7, 0.9, ink],
    [1.8, 0, 0, 0.2, 1.7, 0.9, ink],
    [0, 1.24, 0, 3.6, 0.1, 0.5, gold, 0.3],
    [0, 0.5, 0.33, 0.8, 0.24, 0.06, cream, 0.3],
    [0, 0.5, -0.33, 0.8, 0.24, 0.06, cream, 0.3],
  ],
  gifts: Record<Gift["kind"], Bit[]> = {
    double: [
      [-0.2, 0, 0, 0.3, 1, 0.3, gold, 0.9],
      [0.24, 0, 0, 0.3, 1, 0.3, red, 0.9],
    ],
    mend: [
      [0, 0, 0, 0.9, 0.7, 0.4, 0x9fe8f0, 0.9],
      [0, -0.24, 0, 0.5, 0.3, 0.4, 0x9fe8f0, 0.9],
    ],
    heal: [
      [0, 0, 0, 0.3, 0.9, 0.3, 0x7ee0a0, 0.9],
      [0, 0.3, 0, 0.9, 0.3, 0.3, 0x7ee0a0, 0.9],
    ],
    jump: [
      [0, 0, 0, 1, 1, 0.3, red, 0.7],
      [-0.3, 0.2, 0.17, 0.12, 0.6, 0.04, cream, 1],
      [0.3, 0.2, 0.17, 0.12, 0.6, 0.04, cream, 1],
      [0, 0.2, 0.17, 0.12, 0.4, 0.04, cream, 1],
      [0, 0.12, 0.17, 0.6, 0.12, 0.04, cream, 1],
    ],
  }
export type Told = {
  phase: "pick" | "rest" | "wave" | "over"
  wave: number
  left: number
  rest: number
  shield: number
  most: number
  hp: number
  down: number
  scrap: number
  ammo: number
  mag: number
  loading: number
  arm: number
  kit: string[]
  ball: number
  double: number
  hot: number
  turrets: number
  walls: number
  zaps: number
  first: boolean
  boss: { name: string; hp: number } | null
}
export type Hands = {
  x: number
  y: number
  // How far the view has been turned since last time, in radians.
  turn: number
  tip: number
  fire: boolean
  aim: boolean
  run: boolean
  touch: boolean
  auto: boolean
}
export function siege(w: {
  engine: Engine
  ground: Ground
  tops: Tops | null
  site: Site
  level: Level
  endless: boolean
  kit: string[]
  look: Look
  first: boolean
  most: number
  sfx(s: SoundName): void
  shout(text: string, long?: number): void
  over(won: boolean): void
}) {
  const { engine, ground, tops } = w,
    [cx, cz] = w.site.at,
    hard = levels[w.level]
  // ----------------------------------------------------------------- the ground
  const lie = new Float32Array(N * N).fill(NaN),
    over = new Float32Array(N * N),
    cellOf = (x: number, z: number) => {
      const i = floor(x - cx + R),
        j = floor(z - cz + R)
      return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? -1 : j * N + i
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const h = ground.low(cx - R + i + 0.5, cz - R + j + 0.5)
      if (h === null) continue
      lie[j * N + i] = h
      // Under a porch or an arch there is air up to here.
      over[j * N + i] =
        ground.over(cx - R + i + 0.5, cz - R + j + 0.5, h + 1.6) ?? h + 1.8
    }
  const dist = new Float32Array(N * N),
    fenced = new Uint8Array(N * N),
    home = cellOf(cx, cz),
    homeY = Number.isNaN(lie[home]) ? engine.height(cx, cz) : lie[home]
  // How far every spot is from the landmark on foot, going round what's in the
  // way, and through a wall if that is much the shorter way.
  const chart = () => {
    dist.fill(1e9)
    const rings: number[][] = [[home]]
    dist[home] = 0
    for (let d = 0; d < rings.length; d++) {
      const ring = rings[d]
      if (!ring) continue
      for (const k of ring) {
        if (dist[k] < d) continue
        for (let q = 0; q < 8; q++) {
          const dx = [1, -1, 0, 0, 1, 1, -1, -1][q],
            dz = [0, 0, 1, -1, 1, -1, 1, -1][q],
            i = (k % N) + dx,
            j = floor(k / N) + dz,
            n = j * N + i
          if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) continue
          if (Number.isNaN(lie[n]) || abs(lie[n] - lie[k]) > 0.9) continue
          // No cutting the corner of a building.
          if (
            q > 3 &&
            (Number.isNaN(lie[k + dx]) || Number.isNaN(lie[k + dz * N]))
          )
            continue
          // Keep a little way off the walls.
          const tight =
              Number.isNaN(lie[n + 1]) ||
              Number.isNaN(lie[n - 1]) ||
              Number.isNaN(lie[n + N]) ||
              Number.isNaN(lie[n - N]),
            e = d + (q > 3 ? 14 : 10) + (tight ? 12 : 0) + (fenced[n] ? 90 : 0)
          if (e < dist[n]) {
            dist[n] = e
            ;(rings[e] ??= []).push(n)
          }
        }
      }
    }
  }
  chart()
  // Where they can be set down: far off, but somewhere they can walk in from.
  const doors: [number, number, number][] = []
  for (let k = 0; k < N * N; k += 1) {
    if (dist[k] > 1500 || dist[k] < 430) continue
    const x = (k % N) - R + 0.5,
      z = floor(k / N) - R + 0.5,
      far = hypot(x, z)
    if (far > 38 && far < 66 && (k * 7) % 5 === 0)
      doors.push([cx + x, cz + z, atan2(x, z)])
  }
  const floorAt = (x: number, z: number, y: number) => {
    const k = cellOf(x, z)
    if (k < 0) return ground.low(x, z) ?? engine.height(x, z)
    const u = x - cx + R - 0.5,
      v = z - cz + R - 0.5,
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      q = j * N + i,
      c = Number.isNaN(lie[k]) ? y : lie[k],
      at = (n: number) => {
        const h = lie[n]
        return Number.isNaN(h) || abs(h - c) > 1 ? c : h
      }
    return (
      (at(q) * (1 - a) + at(q + 1) * a) * (1 - b) +
      (at(q + N) * (1 - a) + at(q + N + 1) * a) * b
    )
  }
  const open = (x: number, z: number, y: number) => {
    const k = cellOf(x, z)
    return k >= 0 && !Number.isNaN(lie[k]) && abs(lie[k] - y) < 1.3
  }
  // Whether something flying has hit a building or the ground.
  const solid = (x: number, y: number, z: number) => {
    const g = max(0, engine.height(x, z)),
      t = tops?.tall(x, z) ?? 0,
      k = cellOf(x, z)
    if (k >= 0 && !Number.isNaN(lie[k]))
      return y < lie[k] - 0.3 || (t > 1.4 && y > over[k] && y < g + t)
    return y < g || (t > 1.4 && y < g + t)
  }
  // ---------------------------------------------------------------- what's there
  const dust = engine.swarm(1300),
    heart = engine.make(beacon, "bright"),
    mother = engine.make(ship, "bright"),
    me = engine.figure(dressed({ ...w.look, hand: "none", trail: "none" })),
    kit = w.kit.map((id) => {
      const a = armOf(id)
      return {
        a: sharp(a, armLevel(id)),
        ammo: 0,
        hot: 0,
        prop: engine.make(modelOf(a, armPaint()[id]), "bright"),
      }
    })
  kit.forEach((k) => {
    k.ammo = k.a.mag
    k.prop.show(false)
  })
  heart.at(cx, homeY, cz)
  engine.empty([cx - R, cx + R, cz - R, cz + R])
  engine.traffic(false)
  // Nothing growing right on top of the thing they're guarding.
  engine.fell((x, _y, z) => hypot(x - cx, z - cz) < 13)
  const spare: Partial<Record<Foe, Figure[]>> = {},
    list: Enemy[] = [],
    shots: Shot[] = [],
    specks: Speck[] = [],
    traces: Trace[] = [],
    towers: Tower[] = [],
    walls: Fence[] = [],
    loot: Gift[] = []
  let phase: Told["phase"] = "pick",
    wave = 0,
    rest = 0,
    queue: Foe[] = [],
    due = 0,
    shield = 1000,
    scrap = 120,
    zaps = 0,
    ids = 0,
    clock = 0,
    double = 0,
    ballWait = 0,
    alarmed = 0,
    front = random() * 6.28,
    lastHit = -9,
    lastOut = -9,
    painFrom = 0,
    painAt = -9,
    done = false,
    paid = 0
  // The person.
  const start = doors.length ? doors[floor(random() * doors.length)][2] : 0
  let x = cx + sin(start) * 7,
    z = cz + cos(start) * 7,
    y = floorAt(x, z, homeY),
    vy = 0,
    yaw = start,
    pitch = 0.02,
    pace = 0,
    beat = 0,
    hp = HP,
    down = 0,
    sore = 0,
    arm = 0,
    since = 9,
    spin = 0,
    loading = 0,
    recoil = 0,
    shake = 0,
    swap = 0,
    lens = 60,
    first = w.first,
    ads = 0,
    eye: V3 = [x, y + 3, z],
    muzzle: V3 = [x, y + 1.6, z]
  if (!open(x, z, homeY)) {
    x = cx + 4
    z = cz
    y = floorAt(x, z, homeY)
  }
  const gun = () => kit[arm]
  const puff = (
    px: number,
    py: number,
    pz: number,
    n: number,
    c: number,
    hard = 1,
    glow = 0.5,
    size = 0.2,
  ) => {
    for (let i = 0; i < n && specks.length < 620; i++) {
      const a = random() * PI * 2,
        v = (1 + random() * 4.5) * hard
      specks.push([
        px,
        py,
        pz,
        cos(a) * v,
        (0.5 + random() * 4.5) * hard,
        sin(a) * v,
        c,
        0.45 + random() * 0.6,
        size * (0.6 + random() * 0.8) * (glow ? 1 : 1),
      ])
    }
  }
  // ----------------------------------------------------------------- them
  const place = (kind: Foe) => {
    const s = foes[kind],
      body = spare[kind]?.pop() ?? engine.figure(s.limbs),
      // Mostly from one side, so a front forms, with a few from elsewhere.
      from =
        doors.length > 0
          ? Array.from(
              { length: 7 },
              () => doors[floor(random() * doors.length)],
            ).sort(
              (a, b) =>
                (random() < 0.24 ? -1 : 1) *
                (abs(turn(a[2] - front)) - abs(turn(b[2] - front))),
            )[0]
          : ([cx + 40, cz, 0] as [number, number, number]),
      boss = kind === "chief" || kind === "mother",
      grow = 1 + (wave - 1) * 0.1 + max(0, wave - 10) * 0.09,
      full = s.hp * hard.hp * (boss ? 0.65 + wave * 0.07 : grow),
      gy = floorAt(from[0], from[1], ground.low(from[0], from[1]) ?? homeY)
    body.show(true)
    list.push({
      kind,
      x: from[0],
      z: from[1],
      y: gy + (s.high ?? 0),
      yaw: atan2(cx - from[0], cz - from[1]),
      hp: full,
      full,
      pace: 0,
      beat: random() * 6,
      hurt: 0,
      cold: 0,
      fall: s.high ? 0 : 1,
      wait: 1 + random() * 2,
      mad: kind === "skitter" ? random() < 0.55 : random() < 0.18,
      arm: 0,
      spin: random() < 0.5 ? -1 : 1,
      was: [from[0], from[1], clock],
      clear: false,
      asked: -9,
      tosses: 0,
      body,
      id: ++ids,
    })
    if (boss) {
      w.shout(s.name, 2200)
      w.sfx("alarm")
    }
  }
  const turn = (a: number) => ((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
  const away = (e: Enemy) => {
    e.body.show(false)
    ;(spare[e.kind] ??= []).push(e.body)
    list.splice(list.indexOf(e), 1)
  }
  const mid = (e: Enemy) => e.y + foes[e.kind].tall * 0.52
  const kill = (e: Enemy, mine: boolean) => {
    const s = foes[e.kind],
      big = e.kind === "chief" || e.kind === "mother"
    puff(
      e.x,
      mid(e),
      e.z,
      big ? 130 : 18 + s.size * 8,
      s.ink,
      big ? 2.4 : 1.15,
      0.5,
      big ? 0.6 : 0.26,
    )
    puff(e.x, mid(e), e.z, big ? 40 : 6, 0xffffff, big ? 2 : 1)
    away(e)
    zaps++
    scrap += round(s.scrap * (0.9 + random() * 0.2))
    paid += s.scrap
    w.sfx("pop")
    if (mine) lastOut = clock
    if (big) {
      shake = 1
      w.sfx("roar")
      w.shout("Down it goes", 1800)
    }
    // A Fuse goes off wherever it is stopped.
    if (e.kind === "fuse") blast(e.x, mid(e), e.z, 4, 55, false)
    if (random() < (big ? 1 : 0.055) && loot.length < 3) {
      const kinds: Gift["kind"][] = ["double", "mend", "heal", "jump"],
        kind = big ? "jump" : kinds[floor(random() * (random() < 0.3 ? 4 : 3))],
        gy = floorAt(e.x, e.z, e.y)
      loot.push({
        kind,
        x: e.x,
        y: gy,
        z: e.z,
        life: 16,
        prop: engine.make(gifts[kind], "bright"),
      })
    }
  }
  const strike = (e: Enemy, n: number, mine = true, cold = 0) => {
    if (e.fall > 0.6) return
    e.hp -= n * (mine && double > 0 ? 2 : 1)
    e.hurt = 0.12
    if (cold) e.cold = max(e.cold, cold)
    if (mine) {
      if (clock - lastHit > 0.07) w.sfx("tock")
      lastHit = clock
    }
    if (e.hp <= 0 && list.includes(e)) kill(e, mine)
  }
  function blast(
    px: number,
    py: number,
    pz: number,
    wide: number,
    n: number,
    mine: boolean,
    c = 0xffa04a,
  ) {
    puff(px, py, pz, 14 + wide * 5, c, 0.7 + wide * 0.22, 0.8, 0.34)
    puff(px, py, pz, 8, 0xfff4e0, 0.6 + wide * 0.16, 1, 0.3)
    w.sfx("boom")
    shake = max(shake, min(0.7, (wide * 2.4) / max(4, hypot(px - x, pz - z))))
    for (const e of [...list]) {
      const d = hypot(e.x - px, mid(e) - py, e.z - pz) - foes[e.kind].wide
      if (d < wide) strike(e, n * (1 - 0.55 * max(0, d / wide)), mine)
    }
  }
  const ouch = (n: number, fx: number, fz: number) => {
    if (down > 0 || phase === "over") return
    hp -= n * hard.hurt
    sore = 4.5
    shake = max(shake, min(0.6, n / 40))
    painFrom = atan2(fx - x, fz - z)
    painAt = clock
    w.sfx("gasp")
    if (hp <= 0) {
      hp = 0
      down = 5
      loading = 0
      w.shout("Down", 1200)
      puff(x, y + 1.4, z, 26, 0xffffff, 1.1)
    }
  }
  const chip = (n: number) => {
    if (phase === "over") return
    shield = max(0, shield - n * hard.hurt)
    if (clock - alarmed > 7) {
      alarmed = clock
      w.sfx("alarm")
      if (shield < 300) w.shout("The shield is going", 1600)
    }
    if (shield <= 0) end(false)
  }
  function end(won: boolean) {
    if (done) return
    done = true
    phase = "over"
    if (!won) {
      puff(cx, homeY + 2, cz, 160, 0x9fe8f0, 2.6, 1, 0.5)
      heart.show(false)
      w.sfx("horn")
    } else {
      w.sfx("roar")
      for (const e of [...list]) kill(e, false)
    }
    w.over(won)
  }
  // ---------------------------------------------------------------- the waves
  const muster = () => {
    wave++
    phase = "wave"
    front = random() * 6.28
    const many = round((7 + wave * 3.6) * hard.many),
      pool = (Object.keys(foes) as Foe[]).filter((k) => foes[k].from <= wave)
    queue = Array.from({ length: min(70, many) }, () => {
      let r = random() * pool.reduce((s, k) => s + foes[k].odds, 0)
      return pool.find((k) => (r -= foes[k].odds) < 0) ?? "blip"
    })
    if (wave % 5 === 0)
      queue.splice(floor(queue.length * 0.4), 0, wave % 10 ? "chief" : "mother")
    due = 0.6
    w.shout(wave === WAVES && !w.endless ? "Last wave" : `Wave ${wave}`, 1500)
    w.sfx("whistle")
  }
  const calm = () => {
    phase = "rest"
    rest = wave ? 15 : 7
    if (!wave) return
    scrap += 40 + wave * 8
    hp = HP
    w.shout(`Wave ${wave} held`, 1700)
    w.sfx("found")
  }
  const sees = (e: Enemy) => {
    if (clock - e.asked < 0.6) return e.clear
    e.asked = clock
    const sy = e.y + foes[e.kind].tall * 0.8,
      dx = cx - e.x,
      dy = homeY + 2 - sy,
      dz = cz - e.z,
      n = Math.ceil(hypot(dx, dz) / 1.2)
    e.clear = true
    for (let i = 1; i < n && e.clear; i++) {
      const f = i / n
      if (solid(e.x + dx * f, sy + dy * f, e.z + dz * f)) e.clear = false
    }
    return e.clear
  }
  // ----------------------------------------------------------------- shooting
  const face = (): V3 => [
    sin(yaw) * cos(pitch),
    -sin(pitch),
    cos(yaw) * cos(pitch),
  ]
  // What a line from here meets first: an invader, or the city.
  const look = (
    from: V3,
    [fx, fy, fz]: V3,
    far: number,
    wide: number,
    skip: number[] = [],
  ) => {
    let hit: Enemy | null = null,
      at = far
    for (const e of list) {
      if (e.fall > 0.6 || skip.includes(e.id)) continue
      const s = foes[e.kind],
        // A tall one is a stack of spheres. Two are enough.
        r = s.wide + wide
      for (const h of s.tall > 2 ? [0.28, 0.72] : [0.5]) {
        const dx = e.x - from[0],
          dy = e.y + s.tall * h - from[1],
          dz = e.z - from[2],
          along = dx * fx + dy * fy + dz * fz
        if (along < 0.4 || along - r > at) continue
        const off = hypot(dx - fx * along, dy - fy * along, dz - fz * along),
          rr = max(r, s.tall * 0.26)
        if (off > rr) continue
        const d = max(0.3, along - sqrt(max(0, rr * rr - off * off)))
        if (d < at) {
          at = d
          hit = e
        }
      }
    }
    // Then whether the city got in the way.
    for (let d = 1.5; d < at; d += 0.8)
      if (solid(from[0] + fx * d, from[1] + fy * d, from[2] + fz * d))
        return { at: d, hit: null }
    return { at, hit }
  }
  const spread = ([fx, fy, fz]: V3, by: number): V3 => {
    if (!by) return [fx, fy, fz]
    const a = random() * 6.28,
      r = sqrt(random()) * by,
      // Two directions square to where it points.
      l = hypot(fx, fz) || 1,
      ux = fz / l,
      uz = -fx / l,
      q = [fx + ux * cos(a) * r, fy + sin(a) * r, fz + uz * cos(a) * r],
      n = hypot(q[0], q[1], q[2])
    return [q[0] / n, q[1] / n, q[2] / n]
  }
  let touch = false
  const fire = () => {
    const g = gun(),
      { a } = g,
      hurt = a.hurt * (1 + g.hot * 0.18),
      wide = touch ? 0.5 : 0.12,
      f = face(),
      loose = a.loose * (1 - ads * 0.6) * (1 + min(1, pace / 9) * 0.5)
    g.ammo--
    recoil = min(1.4, recoil + a.kick)
    pitch = max(-1.2, pitch - a.kick * 0.012)
    w.sfx(a.sound)
    puff(
      muzzle[0],
      muzzle[1],
      muzzle[2],
      a.kick > 0.5 ? 7 : 2,
      a.ink,
      0.45,
      1,
      0.13,
    )
    if (a.kind === "ray") {
      for (let i = 0; i < (a.many ?? 1); i++) {
        const d = spread(f, loose),
          seen: number[] = []
        let at = a.far
        for (let k = 0; k < (a.through ?? 1); k++) {
          const got = look(eye, d, a.far + 4, wide, seen)
          at = got.at
          if (!got.hit) break
          seen.push(got.hit.id)
          const far = hypot(got.hit.x - x, got.hit.z - z)
          strike(
            got.hit,
            hurt * (far > a.far * 0.6 ? 0.7 : 1),
            true,
            a.slow ? 0.9 : 0,
          )
        }
        const to: V3 = [
          eye[0] + d[0] * at,
          eye[1] + d[1] * at,
          eye[2] + d[2] * at,
        ]
        traces.push({
          a: [...muzzle],
          b: to,
          ink: a.ink,
          life: a.through ? 0.3 : 0.09,
          wide: a.through ? 0.22 : 0.11,
        })
        if (at < a.far)
          puff(to[0], to[1], to[2], a.many ? 2 : 3, a.ink, 0.4, 1, 0.12)
      }
      return
    }
    if (a.kind === "cone") {
      for (let i = 0; i < 4; i++) {
        const d = spread(f, a.loose),
          v = 15 + random() * 6
        specks.push([
          muzzle[0],
          muzzle[1],
          muzzle[2],
          d[0] * v,
          d[1] * v + 1.5,
          d[2] * v,
          [0xffd04a, 0xffa03a, 0xffe07a][i % 3],
          0.5 + random() * 0.2,
          (first ? 0.13 : 0.3) + random() * 0.14,
        ])
      }
      for (const e of [...list]) {
        const dx = e.x - eye[0],
          dy = mid(e) - eye[1],
          dz = e.z - eye[2],
          l = hypot(dx, dy, dz) || 1
        if (
          l < a.far + foes[e.kind].wide + (first ? 0 : 4) &&
          (dx * f[0] + dy * f[1] + dz * f[2]) / l >
            0.9 - foes[e.kind].wide * 0.04
        )
          strike(e, hurt)
      }
      return
    }
    if (a.kind === "chain") {
      const got = look(eye, spread(f, loose), a.far, wide + 0.5)
      let from: V3 = [...muzzle],
        e = got.hit
      const seen: number[] = []
      if (!e)
        traces.push({
          a: from,
          b: [
            eye[0] + f[0] * got.at,
            eye[1] + f[1] * got.at,
            eye[2] + f[2] * got.at,
          ],
          ink: a.ink,
          life: 0.12,
          wide: 0.13,
          bent: true,
        })
      for (let k = 0; e && k < (a.through ?? 1); k++) {
        const at: V3 = [e.x, mid(e), e.z]
        traces.push({
          a: from,
          b: at,
          ink: a.ink,
          life: 0.14,
          wide: 0.15,
          bent: true,
        })
        seen.push(e.id)
        strike(e, hurt * (1 - k * 0.18))
        from = at
        e =
          list
            .filter((o) => !seen.includes(o.id) && o.fall < 0.5)
            .map((o) => ({
              o,
              d: hypot(o.x - at[0], mid(o) - at[1], o.z - at[2]),
            }))
            .filter((o) => o.d < 9)
            .sort((p, q) => p.d - q.d)[0]?.o ?? null
      }
      return
    }
    // Everything else has to get there first.
    const got = look(eye, f, 90, wide),
      far = max(6, got.at),
      tx = eye[0] + f[0] * far - muzzle[0],
      ty = eye[1] + f[1] * far - muzzle[1],
      tz = eye[2] + f[2] * far - muzzle[2],
      l = hypot(tx, ty, tz) || 1,
      d = spread([tx / l, ty / l, tz / l], loose),
      v = a.speed ?? 40
    shots.push({
      kind: a.kind,
      x: muzzle[0],
      y: muzzle[1],
      z: muzzle[2],
      vx: d[0] * v,
      // Lobbed so that it comes down where the sights are.
      vy: d[1] * v + (a.kind === "arc" ? (min(far, 60) / v) * 7 : 0),
      vz: d[2] * v,
      life: a.kind === "home" ? 4 : 2.6,
      arm: a,
      hurt,
      ink: a.ink,
      seen: [],
      to: a.kind === "home" ? (got.hit ?? undefined) : undefined,
    })
  }
  const reload = () => {
    const g = gun()
    if (loading > 0 || g.ammo >= g.a.mag || down > 0) return
    loading = g.a.load
    w.sfx("click")
  }
  const hold = (i: number) => {
    if (i === arm || !kit[i]) return
    gun().prop.show(false)
    arm = i
    loading = 0
    spin = 0
    swap = 0.35
    since = 9
    w.sfx("grab")
  }
  // ---------------------------------------------------------------- building
  const near = (k: Built): boolean => {
    const b = builds[k]
    if (scrap < b.price || phase === "over" || phase === "pick") return false
    if (k === "turret") return towers.length < b.most
    if (k === "wall") return walls.length < b.most
    if (k === "fix") return shield < w.most
    return gun().hot < b.most
  }
  const build = (k: Built) => {
    if (!near(k) || down > 0) {
      w.sfx("tock")
      return false
    }
    const bx = x + sin(yaw) * 3.2,
      bz = z + cos(yaw) * 3.2
    if (k === "turret" || k === "wall") {
      const c = cellOf(bx, bz)
      if (
        c < 0 ||
        !open(bx, bz, y) ||
        fenced[c] ||
        hypot(bx - cx, bz - cz) < 3.4 ||
        towers.some((t) => hypot(t.x - bx, t.z - bz) < 2)
      ) {
        w.shout("No room there", 900)
        return false
      }
    }
    scrap -= builds[k].price
    w.sfx("coin")
    if (k === "turret") {
      const by = floorAt(bx, bz, y),
        base = engine.make(towerBase, "bright"),
        head = engine.make(towerHead, "bright")
      base.at(bx, by, bz, yaw)
      towers.push({ x: bx, y: by, z: bz, yaw, wait: 0.5, hp: 240, base, head })
    } else if (k === "wall") {
      const by = floorAt(bx, bz, y),
        prop = engine.make(fence, "bright"),
        cells: number[] = []
      prop.at(bx, by, bz, yaw)
      for (let u = -2; u <= 2; u += 0.5) {
        const c = cellOf(bx + cos(yaw) * u, bz - sin(yaw) * u)
        if (c >= 0 && !cells.includes(c)) cells.push(c)
      }
      cells.forEach((c) => (fenced[c] = 1))
      walls.push({ x: bx, y: by, z: bz, yaw, hp: 420, prop, cells })
      chart()
    } else if (k === "fix") {
      shield = min(w.most, shield + 280)
      puff(cx, homeY + 2, cz, 30, 0x9fe8f0, 1.4, 1)
    } else {
      gun().hot++
      w.shout("Overclocked", 1000)
    }
    return true
  }
  const topple = (f: Fence) => {
    puff(f.x, f.y + 0.8, f.z, 24, 0x8a5238, 1.2, 0)
    f.cells.forEach((c) => (fenced[c] = 0))
    f.prop.drop()
    walls.splice(walls.indexOf(f), 1)
    walls.forEach((o) => o.cells.forEach((c) => (fenced[c] = 1)))
    chart()
    w.sfx("crash")
  }
  const toss = () => {
    if (ballWait > 0 || down > 0 || phase === "over" || phase === "pick") return
    ballWait = 9
    const f = face()
    shots.push({
      kind: "ball",
      x: muzzle[0],
      y: muzzle[1] + 0.4,
      z: muzzle[2],
      vx: f[0] * 21,
      vy: f[1] * 21 + 5,
      vz: f[2] * 21,
      life: 3,
      arm: null,
      hurt: 90,
      ink: 0xffffff,
      seen: [],
    })
    w.sfx("toss")
  }
  shield = w.most
  // ------------------------------------------------------------------ a moment
  function frame(dt: number, now: number, h: Hands): Free {
    clock += dt
    touch = h.touch
    const playing = phase === "wave" || phase === "rest",
      g = gun(),
      stand = down <= 0 && phase !== "pick"
    // ------------------------------------------------------------- the waves
    if (phase === "rest") {
      rest -= dt
      if (rest <= 0) muster()
    } else if (phase === "wave") {
      due -= dt
      const cap = h.touch ? 18 : 24
      if (due <= 0 && queue.length && list.length < cap) {
        const n = min(
          queue.length,
          1 + floor(random() * (1.6 + wave * 0.22)),
          cap - list.length,
        )
        for (let i = 0; i < n; i++) place(queue.shift()!)
        due = max(0.7, 2.5 - wave * 0.13)
      }
      if (!queue.length && !list.length) {
        if (wave >= WAVES && !w.endless) end(true)
        else calm()
      }
    }
    // -------------------------------------------------------------- the person
    yaw -= h.turn
    // A little help holding on to something, for a thumb.
    if (h.touch && playing) {
      const got = look(eye, face(), 60, 1.6).hit
      if (got) {
        const dx = got.x - eye[0],
          dz = got.z - eye[2],
          dy = mid(got) - eye[1],
          k = min(1, dt * (h.fire || h.auto ? 3.4 : 1.6))
        yaw += turn(atan2(dx, dz) - yaw) * k
        pitch += (-atan2(dy, hypot(dx, dz)) - pitch) * k
      }
    }
    pitch = max(-1.1, min(0.9, pitch + h.tip))
    if (down > 0) {
      down -= dt
      if (down <= 0 && playing) {
        hp = HP
        x = cx + sin(yaw) * 5
        z = cz + cos(yaw) * 5
        if (!open(x, z, homeY)) {
          x = cx + 4
          z = cz
        }
        y = floorAt(x, z, homeY)
        kit.forEach((k) => (k.ammo = k.a.mag))
      }
    }
    const push = stand && phase !== "over" ? min(1, hypot(h.x, h.y)) : 0,
      firing =
        stand &&
        playing &&
        (h.fire || (h.auto && !!look(eye, face(), min(g.a.far, 60), 0.35).hit)),
      run = h.run && h.y > 0 && !firing && !h.aim,
      go = push * (run ? 9.4 : h.aim ? 4 : 6.6)
    ads += ((h.aim && stand ? 1 : 0) - ads) * ease(12, dt)
    pace += (go - pace) * ease(12, dt)
    if (pace > 0.05 && push > 0.02) {
      const a = yaw - atan2(h.x, h.y),
        dx = sin(a) * pace * dt,
        dz = cos(a) * pace * dt,
        free = (u: number, v: number) =>
          open(u, v, y) &&
          hypot(u - cx, v - cz) > 2.1 &&
          hypot(u - cx, v - cz) < R - 6 &&
          !walls.some((f) => {
            const p = u - f.x,
              q = v - f.z,
              along = p * cos(f.yaw) - q * sin(f.yaw),
              out = p * sin(f.yaw) + q * cos(f.yaw)
            return abs(along) < 2.3 && abs(out) < 0.75 && y < f.y + 1.2
          })
      if (free(x + dx, z + dz)) {
        x += dx
        z += dz
      } else if (free(x + dx, z)) x += dx
      else if (free(x, z + dz)) z += dz
      else if (!open(x, z, y)) {
        // Somewhere they shouldn't be: back toward the middle.
        x += (cx - x) * min(1, dt * 2)
        z += (cz - z) * min(1, dt * 2)
      }
    }
    const under = floorAt(x, z, y)
    vy -= 19 * dt
    y += vy * dt
    if (y <= under || (vy <= 0 && y - under < 0.4)) {
      y = under
      vy = 0
    }
    const air = y > under + 0.12,
      step = floor(beat / PI)
    beat += pace * dt * 1.7
    if (pace > 2 && !air && floor(beat / PI) !== step) w.sfx("step")
    sore -= dt
    if (sore <= 0 && stand) hp = min(HP, hp + 16 * dt)
    double = max(0, double - dt)
    ballWait = max(0, ballWait - dt)
    swap = max(0, swap - dt)
    since += dt
    if (loading > 0) {
      loading -= dt
      if (loading <= 0) {
        g.ammo = g.a.mag
        w.sfx("click")
      }
    } else if (stand && !g.ammo) reload()
    if (firing && g.a.wind) spin = min(1, spin + dt / g.a.wind)
    else spin = max(0, spin - dt * 1.6)
    if (
      firing &&
      loading <= 0 &&
      swap <= 0 &&
      g.ammo > 0 &&
      since >= 1 / g.a.rate &&
      (!g.a.wind || spin >= 1)
    ) {
      since = 0
      fire()
    }
    recoil *= Math.exp(-dt * 11)
    shake *= Math.exp(-dt * 5)
    // ------------------------------------------------------------------- them
    for (const e of [...list]) {
      const s = foes[e.kind],
        slow = e.cold > 0 ? 0.42 : 1,
        boss = e.kind === "chief" || e.kind === "mother",
        slower = boss && e.cold > 0 ? 0.75 : slow,
        toX = x - e.x,
        toZ = z - e.z,
        near = hypot(toX, toZ),
        home_ = hypot(cx - e.x, cz - e.z)
      e.cold -= dt
      e.hurt -= dt
      e.wait -= dt * slower
      e.arm = max(0, e.arm - dt * 2.4)
      if (e.fall > 0) {
        e.fall -= dt * 1.25
        if (e.fall <= 0) puff(e.x, e.y + 0.2, e.z, 8, s.ink, 0.7)
      } else if (phase === "over") {
        e.pace = 0
      } else if (s.high) {
        // Round and round, closing in, and up over whatever is underneath.
        const ring = boss ? 26 : 15,
          a =
            atan2(e.x - cx, e.z - cz) +
            e.spin * (home_ > ring + 6 ? 0.12 : 0.5),
          r = max(ring, home_ - 8),
          gx = cx + sin(a) * r - e.x,
          gz = cz + cos(a) * r - e.z,
          l = hypot(gx, gz) || 1,
          v = s.speed * slower,
          lift = max(0, engine.height(e.x, e.z)) + (tops?.tall(e.x, e.z) ?? 0),
          want = max(homeY + s.high, lift + 4) + sin(clock * 1.7 + e.id) * 0.7
        e.x += (gx / l) * v * dt
        e.z += (gz / l) * v * dt
        e.y += (want - e.y) * min(1, dt * 1.6)
        e.yaw += dt * 1.4 * e.spin
        e.pace = v
        if (e.wait <= 0 && home_ < s.far!) {
          const at =
            !down && phase === "wave" && near < s.far! && random() < 0.55
          e.wait = boss ? 0.55 : 2.1 + random()
          lob(e, at ? [x, y + 1.6, z] : [cx, homeY + 2, cz], s.hurt, 24, 0)
        }
      } else {
        // On foot. The ones that are cross come for whoever is shooting.
        const chase =
            (e.mad || (boss && near < 9)) &&
            !down &&
            near < 22 &&
            abs(y - e.y) < 3,
          reach = s.wide + (chase ? 1.1 : HOME * 0.62),
          there = chase ? near < reach + 0.4 : home_ < reach + 1
        let a = e.yaw
        const c = cellOf(e.x, e.z)
        if (chase && near < 12) a = atan2(toX, toZ)
        else if (c >= 0) {
          // Downhill on the map of how far off everything is.
          let best = dist[c],
            bx = 0,
            bz = 0
          for (let q = 0; q < 8; q++) {
            const u = [1, -1, 0, 0, 1, 1, -1, -1][q],
              v = [0, 0, 1, -1, 1, -1, 1, -1][q],
              d = dist[c + v * N + u]
            if (d < best) {
              best = d
              bx = u
              bz = v
            }
          }
          a = bx || bz ? atan2(bx, bz) : atan2(cx - e.x, cz - e.z)
        }
        const wall = walls.find((f) => {
            const p = e.x + sin(a) * 0.9 - f.x,
              q = e.z + cos(a) * 0.9 - f.z
            return (
              abs(p * cos(f.yaw) - q * sin(f.yaw)) < 2.3 + s.wide * 0.5 &&
              abs(p * sin(f.yaw) + q * cos(f.yaw)) < 0.7 + s.wide * 0.6
            )
          }),
          tower = towers.find((t) => hypot(t.x - e.x, t.z - e.z) < s.wide + 1),
          throws =
            !!s.far && home_ < s.far * 0.8 && !chase && e.tosses < 4 && sees(e)
        const stop = there || !!wall || !!tower || throws
        // Wedged somewhere: picked up and set down nearer.
        if (stop || hypot(e.x - e.was[0], e.z - e.was[1]) > 1.6)
          e.was = [e.x, e.z, clock]
        else if (clock - e.was[2] > 5 && doors.length) {
          const d = doors[floor(random() * doors.length)]
          e.x = d[0]
          e.z = d[1]
          e.y = ground.low(d[0], d[1]) ?? homeY
          e.fall = 1
          e.was = [e.x, e.z, clock]
        }
        e.yaw = turned(
          e.yaw,
          throws || there
            ? chase
              ? atan2(toX, toZ)
              : atan2(cx - e.x, cz - e.z)
            : a,
          ease(7, dt),
        )
        e.pace += ((stop ? 0 : s.speed * slower) - e.pace) * ease(8, dt)
        if (e.pace > 0.05) {
          // Shoulder room.
          let px = 0,
            pz = 0
          for (const o of list) {
            if (o === e || foes[o.kind].high) continue
            const u = e.x - o.x,
              v = e.z - o.z,
              d = hypot(u, v),
              room = s.wide + foes[o.kind].wide
            if (d < room && d > 0.01) {
              px += (u / d) * (room - d) * 3
              pz += (v / d) * (room - d) * 3
            }
          }
          const nx = e.x + (sin(a) * e.pace + px) * dt,
            nz = e.z + (cos(a) * e.pace + pz) * dt,
            ok = (u: number, v: number) => {
              const k = cellOf(u, v)
              return k >= 0 && !Number.isNaN(lie[k]) && abs(lie[k] - e.y) < 1.4
            }
          if (ok(nx, nz)) {
            e.x = nx
            e.z = nz
          } else if (ok(nx, e.z)) e.x = nx
          else if (ok(e.x, nz)) e.z = nz
          else {
            e.x += sin(a) * e.pace * dt * 0.6
            e.z += cos(a) * e.pace * dt * 0.6
          }
          e.y += (floorAt(e.x, e.z, e.y) - e.y) * min(1, dt * 12)
          e.beat += e.pace * dt * (1.9 / s.size)
        }
        if (e.wait <= 0 && phase === "wave") {
          if (e.kind === "fuse" && (there || wall || tower)) {
            if (home_ < HOME + 3) chip(s.hurt)
            if (near < 5) ouch(38, e.x, e.z)
            if (wall) {
              wall.hp -= 220
              if (wall.hp <= 0) topple(wall)
            }
            if (tower) tower.hp -= 160
            kill(e, false)
            zaps--
            continue
          }
          if (wall || tower || there) {
            e.wait = boss ? 1.5 : 1
            e.arm = 1
            if (wall) {
              wall.hp -= s.hurt * 1.4
              puff(
                wall.x + (e.x - wall.x) * 0.3,
                wall.y + 0.8,
                wall.z + (e.z - wall.z) * 0.3,
                4,
                0x8a5238,
                0.6,
              )
              if (wall.hp <= 0) topple(wall)
            } else if (tower) tower.hp -= s.hurt * 1.3
            else if (chase) ouch(s.hurt * 1.5, e.x, e.z)
            else {
              chip(s.hurt)
              puff(
                cx + (e.x - cx) * 0.4,
                homeY + 1.4,
                cz + (e.z - cz) * 0.4,
                5,
                0x9fe8f0,
                0.7,
                1,
              )
            }
            if (boss) {
              shake = max(shake, 0.5)
              if (near < 7) ouch(24, e.x, e.z)
              w.sfx("thump")
            }
          } else if (throws) {
            e.wait = 2.6 + random() * 1.2
            e.tosses++
            e.arm = 1
            const at = !down && near < 24 && random() < 0.5
            lob(e, at ? [x, y + 1.4, z] : [cx, homeY + 1.6, cz], s.hurt, 15, 7)
          }
        }
      }
      const f = gait(e.beat, e.pace / 5),
        st = stance(
          {
            beat: e.beat,
            pace: e.pace / 4.5,
            arm: e.arm || undefined,
            hold: e.arm ? undefined : 0.55,
          },
          clock,
        ),
        drop = max(0, e.fall)
      e.body.pose({
        x: e.x,
        y: e.y + (s.high ? 0 : f.bob * s.size) + drop * drop * 26,
        z: e.z,
        yaw: e.yaw,
        pitch: s.high ? sin(clock * 2 + e.id) * 0.06 : f.lean,
        roll: s.high ? cos(clock * 1.6 + e.id) * 0.08 : 0,
        size: s.size,
        floor: s.high ? undefined : e.y,
        frost: e.hurt > 0 ? 0.75 : e.cold > 0 ? 0.5 : 0,
        swing: s.high ? undefined : st.swing,
        side: s.high ? undefined : st.side,
      })
    }
    // --------------------------------------------------------------- turrets
    for (const t of [...towers]) {
      t.wait -= dt
      if (t.hp <= 0) {
        puff(t.x, t.y + 1, t.z, 26, red, 1.2)
        t.base.drop()
        t.head.drop()
        towers.splice(towers.indexOf(t), 1)
        w.sfx("crash")
        continue
      }
      let aim: Enemy | null = null,
        d = 30
      for (const e of list) {
        const l = hypot(e.x - t.x, e.z - t.z)
        if (l < d && e.fall < 0.3) {
          d = l
          aim = e
        }
      }
      if (aim) {
        t.yaw = turned(t.yaw, atan2(aim.x - t.x, aim.z - t.z), ease(9, dt))
        if (t.wait <= 0 && phase === "wave") {
          const from: V3 = [
              t.x + sin(t.yaw) * 1,
              t.y + 1.45,
              t.z + cos(t.yaw) * 1,
            ],
            to: V3 = [aim.x, mid(aim), aim.z],
            l = hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]),
            got = look(
              from,
              [
                (to[0] - from[0]) / l,
                (to[1] - from[1]) / l,
                (to[2] - from[2]) / l,
              ],
              l + 2,
              0.4,
            )
          t.wait = 0.3
          if (got.hit) {
            traces.push({ a: from, b: to, ink: mint, life: 0.08, wide: 0.1 })
            strike(got.hit, 9 + wave * 0.9, false)
          }
        }
      }
      t.head.at(t.x, t.y + 1.16, t.z, t.yaw)
    }
    // ----------------------------------------------------------------- flying
    for (let i = shots.length - 1; i >= 0; i--) {
      const b = shots[i],
        v = hypot(b.vx, b.vy, b.vz),
        steps = max(1, Math.ceil((v * dt) / 0.7))
      let gone = false
      b.life -= dt
      if (b.kind === "home") {
        if (!b.to || b.to.hp <= 0)
          b.to = list
            .filter((e) => e.fall < 0.3)
            .sort(
              (p, q) =>
                hypot(p.x - b.x, p.z - b.z) - hypot(q.x - b.x, q.z - b.z),
            )[0]
        if (b.to) {
          const dx = b.to.x - b.x,
            dy = mid(b.to) - b.y,
            dz = b.to.z - b.z,
            l = hypot(dx, dy, dz) || 1,
            k = ease(6, dt)
          b.vx += ((dx / l) * v - b.vx) * k
          b.vy += ((dy / l) * v - b.vy) * k
          b.vz += ((dz / l) * v - b.vz) * k
        }
      }
      for (let k = 0; k < steps && !gone; k++) {
        const q = dt / steps
        if (b.kind === "arc" || b.kind === "ball") b.vy -= 14 * q
        if (b.kind === "foe") b.vy -= b.seen[0] * q
        b.x += b.vx * q
        b.y += b.vy * q
        b.z += b.vz * q
        const land = b.y < floorAt(b.x, b.z, homeY) || solid(b.x, b.y, b.z)
        if (b.kind === "foe") {
          if (!down && hypot(b.x - x, b.y - y - 1.4, b.z - z) < 1.1) {
            ouch(b.hurt, b.x - b.vx, b.z - b.vz)
            gone = true
          } else if (hypot(b.x - cx, b.z - cz) < 1.9 && b.y < homeY + 4) {
            chip(b.hurt)
            gone = true
          } else if (
            land ||
            walls.some(
              (f) => hypot(f.x - b.x, f.z - b.z) < 1.9 && b.y < f.y + 1.4,
            )
          )
            gone = true
          if (gone) puff(b.x, b.y, b.z, 7, b.ink, 0.6, 1)
          continue
        }
        const hit = list.find(
          (e) =>
            e.fall < 0.6 &&
            !b.seen.includes(e.id) &&
            hypot(e.x - b.x, e.z - b.z) < foes[e.kind].wide + 0.45 &&
            b.y > e.y - 0.3 &&
            b.y < e.y + foes[e.kind].tall + 0.3,
        )
        if (b.kind === "disc") {
          if (hit) {
            b.seen.push(hit.id)
            strike(hit, b.hurt)
            // On to the next one, if there is a next one.
            const on = list
              .filter(
                (e) =>
                  !b.seen.includes(e.id) && hypot(e.x - b.x, e.z - b.z) < 14,
              )
              .sort(
                (p, r) =>
                  hypot(p.x - b.x, p.z - b.z) - hypot(r.x - b.x, r.z - b.z),
              )[0]
            if (b.seen.length >= (b.arm?.through ?? 1)) gone = true
            else if (on) {
              const dx = on.x - b.x,
                dy = mid(on) - b.y,
                dz = on.z - b.z,
                l = hypot(dx, dy, dz) || 1
              b.vx = (dx / l) * v
              b.vy = (dy / l) * v
              b.vz = (dz / l) * v
            }
          } else if (land) gone = true
          if (gone) puff(b.x, b.y, b.z, 8, b.ink, 0.6)
        } else if (hit || land || (b.kind === "ball" && b.life <= 0)) {
          gone = true
          if (b.kind === "ball") {
            blast(b.x, b.y, b.z, 7, b.hurt * (1 + wave * 0.06), true, 0xffffff)
            for (const e of list)
              if (hypot(e.x - b.x, e.z - b.z) < 8) e.cold = 3.5
          } else blast(b.x, b.y, b.z, b.arm?.blast ?? 2, b.hurt, true, b.ink)
        }
      }
      if (gone || b.life < 0) shots.splice(i, 1)
    }
    // ------------------------------------------------------------ lying around
    for (const q of [...loot]) {
      q.life -= dt
      q.prop.at(q.x, q.y + 0.8 + sin(clock * 3) * 0.12, q.z, clock * 2)
      q.prop.show(q.life > 4 || floor(clock * 8) % 2 === 0)
      const got = !down && hypot(q.x - x, q.z - z) < 1.9
      if (!got && q.life > 0) continue
      q.prop.drop()
      loot.splice(loot.indexOf(q), 1)
      if (!got) continue
      w.sfx("found")
      if (q.kind === "double") {
        double = 12
        w.shout("Double damage", 1300)
      } else if (q.kind === "mend") {
        shield = min(w.most, shield + 220)
        w.shout("Shield up", 1300)
      } else if (q.kind === "heal") {
        hp = HP
        kit.forEach((k) => (k.ammo = k.a.mag))
        w.shout("Good as new", 1300)
      } else {
        w.shout("Jump Around!", 1800)
        w.sfx("roar")
        shake = 1
        for (const e of [...list])
          strike(
            e,
            e.kind === "chief" || e.kind === "mother" ? e.full * 0.2 : 400,
            false,
          )
      }
    }
    // ---------------------------------------------------------------- the dust
    let n = 0
    for (let i = specks.length - 1; i >= 0; i--) {
      const p = specks[i]
      p[7] -= dt
      if (p[7] < 0) {
        specks[i] = specks[specks.length - 1]
        specks.pop()
        continue
      }
      p[4] -= 12 * dt
      p[0] += p[3] * dt
      p[1] = max(homeY - 30, p[1] + p[4] * dt)
      p[2] += p[5] * dt
      dust.set(n++, p[0], p[1], p[2], p[8] * min(1, p[7] * 3), p[6], 0.6)
    }
    for (let i = traces.length - 1; i >= 0; i--) {
      const t = traces[i]
      t.life -= dt
      if (t.life <= 0) {
        traces.splice(i, 1)
        continue
      }
      const dx = t.b[0] - t.a[0],
        dy = t.b[1] - t.a[1],
        dz = t.b[2] - t.a[2],
        l = hypot(dx, dy, dz),
        m = min(
          t.wide > 0.2 ? 60 : 16,
          Math.ceil(l / (t.wide > 0.2 ? 0.7 : 1.4)),
        )
      for (let k = 0; k < m && n < 1200; k++) {
        const f = (k + 0.5) / m,
          j = t.bent ? (random() - 0.5) * 0.9 * sin(f * PI) : 0
        dust.set(
          n++,
          t.a[0] + dx * f + j,
          t.a[1] + dy * f + j * 0.7,
          t.a[2] + dz * f - j,
          t.wide,
          t.ink,
          1,
        )
      }
    }
    for (const b of shots) {
      const big =
          b.kind === "foe"
            ? 0.4
            : b.kind === "orb"
              ? 0.42
              : b.kind === "ball"
                ? 0.55
                : 0.36,
        v = hypot(b.vx, b.vy, b.vz) || 1
      if (n > 1240) break
      dust.set(n++, b.x, b.y, b.z, big, b.ink, 1)
      for (let k = 1; k < 4; k++)
        dust.set(
          n++,
          b.x - (b.vx / v) * k * 0.5,
          b.y - (b.vy / v) * k * 0.5,
          b.z - (b.vz / v) * k * 0.5,
          big * (0.8 - k * 0.18),
          b.kind === "rocket" || b.kind === "arc" ? 0xffd04a : b.ink,
          0.9,
        )
      if (b.kind === "home") {
        const flap = sin(clock * 22) * 0.4,
          l = hypot(b.vx, b.vz) || 1
        for (const s of [-1, 1])
          dust.set(
            n++,
            b.x + (b.vz / l) * s * 0.5,
            b.y + flap * 0.6,
            b.z - (b.vx / l) * s * 0.5,
            0.3,
            0x8a7a6a,
            0.3,
          )
        dust.set(
          n++,
          b.x + (b.vx / v) * 0.5,
          b.y + 0.14,
          b.z + (b.vz / v) * 0.5,
          0.22,
          ink,
          0,
        )
      }
    }
    // A light over each of them, so nobody has to hunt for the last one.
    for (const e of list)
      if (e.fall <= 0 && n < 1210) {
        const s = foes[e.kind]
        dust.set(
          n++,
          e.x,
          e.y + s.tall + 0.7 + sin(clock * 5 + e.id) * 0.1,
          e.z,
          0.26 + min(0.5, hypot(e.x - x, e.z - z) * 0.008),
          e.cold > 0 ? 0x8fe8ff : 0xff4a62,
          1,
        )
      }
    // Beams under whoever is on the way down.
    for (const e of list)
      if (e.fall > 0 && n < 1220)
        for (let k = 0; k < 9; k++)
          dust.set(
            n++,
            e.x,
            e.y + k * 2.2 * (1 - e.fall * 0.3),
            e.z,
            0.34,
            0x7eff9a,
            1,
          )
    // The shield, as a ring of light that thins out as it goes.
    if (phase !== "over" || shield > 0) {
      const many = floor(34 * max(0.12, shield / w.most)),
        c = shield < w.most * 0.3 ? 0xff5f78 : 0x9fe8f0
      for (let k = 0; k < many && n < 1290; k++) {
        const a = (k / many) * PI * 2 + clock * 0.6
        dust.set(
          n++,
          cx + sin(a) * HOME,
          homeY + 0.5 + sin(clock * 2 + k * 1.7) * 0.35,
          cz + cos(a) * HOME,
          0.24,
          c,
          1,
        )
      }
    }
    dust.draw(n)
    mother.at(
      cx + sin(clock * 0.05) * 16,
      homeY + 92,
      cz - 40 + cos(clock * 0.06) * 12,
      clock * 0.08,
    )
    mother.show(phase !== "over" || shield <= 0)
    // --------------------------------------------------------------- the camera
    if (phase === "pick" || phase === "over") {
      me.show(phase === "over")
      if (phase === "over") bodyPose(dt, false, air)
      gun().prop.show(false)
      const a = clock * 0.09 + start,
        [sx, sz] = w.site.see,
        r = phase === "over" ? 24 : 46
      let ex = cx + sin(a) * r,
        ez = cz + cos(a) * r,
        ey = homeY + (phase === "over" ? 13 : 24)
      ey = max(
        ey,
        max(0, engine.height(ex, ez)) + (tops?.tall(ex, ez) ?? 0) + 5,
      )
      if (!Number.isFinite(ey)) ey = homeY + 30
      ex = Number.isFinite(ex) ? ex : cx
      ez = Number.isFinite(ez) ? ez : cz
      const k = phase === "over" ? 0 : 0.35
      return {
        eye: [ex, ey, ez],
        look: [cx + (sx - cx) * k, homeY + 2, cz + (sz - cz) * k],
        fov: 50,
        room: false,
      }
    }
    const [fx, fy, fz] = face(),
      up = innerWidth < innerHeight,
      jolt = shake * 0.22,
      sway = first && !air ? sin(beat) * min(1, pace / 6) : 0
    lens += ((ads > 0.5 ? g.a.fov : up ? 68 : 62) - lens) * ease(14, dt)
    if (first && down <= 0) {
      eye = [
        x + (random() - 0.5) * jolt,
        y + 2.35 + abs(sway) * 0.05 + (random() - 0.5) * jolt,
        z + (random() - 0.5) * jolt,
      ]
      me.show(false)
      // Held out in front, dropping away to reload or swap.
      const right = (up ? 0.2 : 0.36) * (1 - ads * 0.92),
        low =
          0.4 -
          ads * 0.16 +
          (loading > 0 ? sin((1 - loading / g.a.load) * PI) * 0.4 : 0) +
          swap * 1.4 +
          sway * 0.012,
        ahead = 0.86 - recoil * 0.16,
        // Up, square to where it points.
        ux = sin(yaw) * sin(pitch),
        uy = cos(pitch),
        uz = cos(yaw) * sin(pitch),
        gx = eye[0] + fx * ahead - cos(yaw) * right - ux * low,
        gy = eye[1] + fy * ahead - uy * low,
        gz = eye[2] + fz * ahead + sin(yaw) * right - uz * low
      g.prop.show(ads < 0.9 || g.a.fov > 30)
      g.prop.at(
        gx,
        gy,
        gz,
        yaw,
        pitch - recoil * 0.12 + (loading > 0 ? 0.5 : 0),
        0,
        0.54,
      )
      muzzle = [
        gx + fx * 0.8 + ux * 0.05,
        gy + fy * 0.8 + uy * 0.05,
        gz + fz * 0.8 + uz * 0.05,
      ]
    } else {
      const back = down > 0 ? 7 : (up ? 6.8 : 5.2) - ads * (up ? 3.2 : 2.3),
        out = down > 0 ? 0 : (up ? 1.15 : 1.35) - ads * 0.25,
        px = x - cos(yaw) * out,
        pz = z + sin(yaw) * out,
        py = y + 2.95
      let far = back
      for (let q = 0.4; q <= back; q += 0.3) {
        const u = px - fx * q,
          v = pz - fz * q,
          h = py - fy * q
        if (
          solid(u, h - 0.3, v) ||
          walls.some((f) => {
            const p = u - f.x,
              q_ = v - f.z
            return (
              h < f.y + 1.9 &&
              abs(p * cos(f.yaw) - q_ * sin(f.yaw)) < 2.3 &&
              abs(p * sin(f.yaw) + q_ * cos(f.yaw)) < 0.7
            )
          }) ||
          towers.some((t) => h < t.y + 2.3 && hypot(u - t.x, v - t.z) < 0.9)
        ) {
          far = max(0.5, q - 0.5)
          break
        }
      }
      const ex = px - fx * far,
        ez = pz - fz * far
      eye = [
        ex + (random() - 0.5) * jolt,
        max(floorAt(ex, ez, y) + 0.5, py - fy * far) + (random() - 0.5) * jolt,
        ez + (random() - 0.5) * jolt,
      ]
      me.show(true)
      bodyPose(dt, true, air)
      const hx = x + sin(yaw) * (0.62 - recoil * 0.1) - cos(yaw) * 0.34,
        hz = z + cos(yaw) * (0.62 - recoil * 0.1) + sin(yaw) * 0.34,
        hy = y + 1.52 - (loading > 0 ? 0.25 : 0)
      g.prop.show(down <= 0)
      g.prop.at(
        hx,
        hy,
        hz,
        yaw,
        pitch - recoil * 0.1 + (loading > 0 ? 0.6 : 0),
        0,
        1,
      )
      muzzle = [hx + fx * 1.2, hy + fy * 1.2 + 0.08, hz + fz * 1.2]
    }
    return {
      eye,
      look: [eye[0] + fx * 20, eye[1] + fy * 20, eye[2] + fz * 20],
      fov: lens,
      room: false,
      set: true,
      roll: shake * sin(clock * 40) * 0.015,
      on: first ? undefined : [x, y + 1.6, z],
    }
  }
  function lob(e: Enemy, to: V3, hurt: number, v: number, g: number) {
    const s = foes[e.kind],
      sy = e.y + (s.high ? 0 : s.tall * 0.8),
      dx = to[0] - e.x,
      dz = to[2] - e.z,
      flat = hypot(dx, dz) || 1,
      t = flat / v,
      dy = to[1] - sy
    shots.push({
      kind: "foe",
      x: e.x,
      y: sy,
      z: e.z,
      vx: dx / t + (random() - 0.5) * 1.6,
      vy: dy / t + (g * t) / 2,
      vz: dz / t + (random() - 0.5) * 1.6,
      life: t + 1.2,
      arm: null,
      hurt,
      ink: s.high ? 0xff5f9a : 0xff9a4a,
      // How hard it falls.
      seen: [g],
    })
  }
  function bodyPose(dt: number, armed: boolean, air: boolean) {
    const p = pace / 5,
      { lean, bob } = gait(beat, p),
      flat = down > 0 ? min(1, (5 - down) * 3) : 0,
      cheer = phase === "over" && shield > 0,
      st = stance(
        { beat, pace: p, air: air ? 1 : 0, wave: cheer ? 1 : 0 },
        clock,
      ),
      swing = [...(st.swing as number[])]
    if (armed && !flat) {
      swing[2] = 1.42 - pitch - recoil * 0.25
      swing[3] = (loading > 0 ? 0.9 : 1.3) - pitch
    }
    me.pose({
      x,
      y: y + bob + flat * 0.25 + (cheer ? abs(sin(clock * 6)) * 0.7 : 0),
      z,
      yaw,
      pitch: flat * -PI * 0.48 + lean * (1 - flat),
      floor: y,
      frost: 0,
      swing,
      side: armed && !flat ? [0, 0, -0.1, -0.5, 0, 0] : (st.side as number[]),
    })
    void dt
  }
  return {
    frame,
    build,
    can: near,
    reload,
    toss,
    hold,
    next: (by = 1) => hold((arm + by + kit.length) % kit.length),
    jump() {
      if (down <= 0 && y <= floorAt(x, z, y) + 0.1) vy = 7
    },
    begin() {
      phase = "rest"
      rest = 6
    },
    // Straight on with it.
    skip() {
      if (phase === "rest") rest = 0
    },
    view(one: boolean) {
      first = one
    },
    at: () => ({ x, y, z, yaw, pitch, eye }),
    list,
    towers,
    walls,
    // Which way the last blow came from, against which way they're facing.
    pain: () => (clock - painAt < 0.9 ? turn(yaw - painFrom) : null),
    marks: () => ({
      hit: clock - lastHit < 0.09,
      out: clock - lastOut < 0.22,
      who: phase === "wave" && !!look(eye, face(), 90, 0.1).hit,
    }),
    told: (): Told => {
      const b = list.find((e) => e.kind === "chief" || e.kind === "mother")
      return {
        phase,
        wave,
        left: queue.length + list.length,
        rest: max(0, Math.ceil(rest)),
        shield: Math.ceil(shield),
        most: w.most,
        hp: Math.ceil(hp),
        down: max(0, Math.ceil(down)),
        scrap,
        ammo: gun().ammo,
        mag: gun().a.mag,
        loading: loading > 0 ? 1 - loading / gun().a.load : 0,
        arm,
        kit: kit.map((k) => k.a.id),
        ball: ballWait > 0 ? 1 - ballWait / 9 : 1,
        double: Math.ceil(double),
        hot: gun().hot,
        turrets: towers.length,
        walls: walls.length,
        zaps,
        first,
        boss: b ? { name: foes[b.kind].name, hp: b.hp / b.full } : null,
      }
    },
    paid: () => paid,
    drop() {
      dust.drop()
      heart.drop()
      mother.drop()
      me.drop()
      kit.forEach((k) => k.prop.drop())
      list.forEach((e) => e.body.drop())
      Object.values(spare).forEach((l) => l?.forEach((b) => b.drop()))
      towers.forEach((t) => {
        t.base.drop()
        t.head.drop()
      })
      walls.forEach((f) => f.prop.drop())
      loot.forEach((q) => q.prop.drop())
      engine.empty(null)
      engine.traffic(true)
      engine.fell()
    },
  }
}
export type Siege = ReturnType<typeof siege>
