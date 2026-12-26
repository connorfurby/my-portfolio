import { gunplay, type Landed } from "./gunplay"
import { framed, posed, type Posed } from "./lineup"
import {
  armLevel,
  armOf,
  armPaint,
  modelOf,
  punch,
  sharp,
  type Arm,
} from "./arms"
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
  refit,
  reticleOf,
  sightLine,
  type Reticle,
} from "./gear"
import type { Site } from "./invaders"
import { trained } from "./corps"
import { lay, R } from "./lay"
import { hasLearned, type Deed, type Tab } from "./mastery"
import { crispAt, type Hands } from "./siege"
import type { SoundName } from "./sound"
import type { Tops } from "./tops"
import type { Ground } from "./walk"
import { dressed, type Look } from "./wardrobe"

// Laser tag, with whatever is in the armory. Nobody gets hurt: a tag is a tag,
// and everybody is back in three seconds. Tag.tsx puts the glass over it.
const { sin, cos, max, min, hypot, atan2, PI, abs, floor, round, sqrt, exp } =
  Math
const random = () => Math.random()
export type Play = "teams" | "flags" | "free" | "range"
type P2 = [number, number]
type V3 = [number, number, number]
export const WIN: Record<Play, number> = {
  teams: 30,
  flags: 3,
  free: 15,
  range: 0,
}
export const LONG: Record<Play, number> = {
  teams: 240,
  flags: 300,
  free: 210,
  range: 75,
}
const HP = 100,
  BACK = 3,
  N = R * 2
export const teams = [
  { name: "Red", ink: 0xd82a44, css: "#ff7088" },
  { name: "Blue", ink: 0x3f7fd8, css: "#7ab8ff" },
] as const
const regulars =
    "Theo Maya Dee Sam June Owen Priya Nils Rosa Lou Kit Ada".split(" "),
  // What the regulars bring. All of them shoot straight.
  brought = ["zapper", "rifle", "buzzer", "snow", "rifle", "confetti", "sousa"]
const ink = 0x1a1433,
  cream = 0xfff1e2,
  gold = 0xffd04a,
  steel = 0x8f88a0
type Folk = {
  id: number
  name: string
  // Everybody is their own side when there aren't any.
  team: number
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
  safe: number
  down: number
  since: number
  ammo: number
  load: number
  arm: Arm
  gun: Prop
  body: Figure
  tags: number
  outs: number
  caps: number
  run: number
  // For the ones that think for themselves.
  h: number
  path: P2[]
  at: number
  plan: number
  see: Folk | null
  look: number
  sure: number
  ox: number
  oy: number
  side: number
  hold: number
  job: "attack" | "defend" | "roam"
  sore: number
  from: Folk | null
  moved: number
  hit: number
  fallen: number
}
type Bunk = {
  x: number
  y: number
  z: number
  yaw: number
  w: number
  d: number
  h: number
  prop: Prop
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
  seen: number[]
  to: Folk | null
  kind: Arm["kind"]
}
type Trace = { a: V3; b: V3; ink: number; life: number }
type Plate = {
  x: number
  y: number
  z: number
  yaw: number
  life: number
  full: number
  slide: number
  // One of these is Bucky. Leave him alone.
  bucky: boolean
  prop: Prop
  up: number
}
type Flag = {
  home: P2
  y: number
  x: number
  z: number
  fy: number
  by: Folk | null
  loose: number
  prop: Prop
}
const plateBits = (bucky: boolean): Bit[] =>
  bucky
    ? [
        [0, -1.3, 0, 0.12, 1.3, 0.12, 0x8a5238],
        [0, 0, 0, 0.9, 0.9, 0.1, 0x4a3230],
        [0, 0.1, 0.06, 0.26, 0.7, 0.02, cream],
        [-0.3, 0.1, 0.06, 0.16, 0.5, 0.02, cream],
        [0.3, 0.1, 0.06, 0.16, 0.5, 0.02, cream],
        [-0.17, 0.45, 0.075, 0.12, 0.14, 0.02, ink],
        [0.17, 0.45, 0.075, 0.12, 0.14, 0.02, ink],
        [0, -0.3, 0.02, 0.8, 0.3, 0.1, 0xc5203a],
      ]
    : [
        [0, -1.3, 0, 0.12, 1.3, 0.12, steel],
        [0, 0, 0, 1, 1, 0.1, 0xc5203a, 0.4],
        [0, 0.16, 0.055, 0.68, 0.68, 0.02, cream, 0.6],
        [0, 0.32, 0.075, 0.36, 0.36, 0.02, 0xc5203a, 0.7],
        [0, 0.42, 0.09, 0.16, 0.16, 0.02, gold, 1],
      ]
const bunkBits = (w: number, h: number, d: number, c: number): Bit[] => {
  const rows = max(1, round(h / 0.6)),
    t = h / rows
  return Array.from({ length: rows }, (_, i): Bit => [
    0,
    i * t,
    0,
    w - (i % 2 ? 0.12 : 0),
    t - 0.03,
    d - (i % 2 ? 0.12 : 0),
    i % 2 ? cream : c,
    0.12,
  ])
}
const flagBits = (c: number): Bit[] => [
  [0, 0, 0, 0.8, 0.14, 0.8, ink],
  [0, 0.14, 0, 0.12, 3, 0.12, steel, 0.2],
  [0.62, 2.1, 0, 1.2, 0.95, 0.07, c, 0.7],
  [0.55, 2.35, 0.045, 0.4, 0.42, 0.02, cream, 0.7],
  [0, 3.14, 0, 0.22, 0.18, 0.22, gold, 0.8],
]
export type Told = {
  phase: "pick" | "count" | "play" | "over"
  play: Play
  left: number
  score: [number, number]
  hp: number
  full: number
  down: number
  ammo: number
  mag: number
  arm: number
  kit: string[]
  reticle: Reticle
  crisp: number
  run: number
  points: number
  dash: boolean
  // The flags: where each is, 0 home, 1 taken, 2 lying about. And whose is held.
  flags: [number, number] | null
  carry: boolean
  ranks: {
    name: string
    tags: number
    outs: number
    team: number
    me: boolean
  }[]
  goal: { x: number; z: number; word: string } | null
}
export type Tag = ReturnType<typeof tag>
export function tag(w: {
  engine: Pick<
    Engine,
    "height" | "make" | "figure" | "swarm" | "empty" | "traffic" | "fell"
  > &
    Partial<Pick<Engine, "flash">>
  ground: Ground
  tops: Tops | null
  site: Site
  play: Play
  // 0 at the first level, 1 at the last.
  hard: number
  quick?: boolean
  kit: string[]
  look: Look
  first: boolean
  upright?(): boolean
  sfx(s: SoundName): void
  shout(text: string, long?: number): void
  news(text: string, team: number): void
  over(won: boolean): void
}) {
  const { engine, tops } = w,
    tr = trained(),
    [green, over_] = crispAt(tr.crisp),
    mostHp = HP + tr.health * 10,
    [cx, cz] = w.site.at,
    land = lay(engine, w.ground, tops, w.site.at),
    { lie, cellOf, floorAt, homeY, solid } = land,
    shut = new Uint8Array(N * N),
    range = w.play === "range",
    solo = w.play === "free",
    dust = engine.swarm(1700),
    fits = fitted(),
    paint = armPaint()
  engine.empty([cx - R, cx + R, cz - R, cz + R])
  engine.traffic(false)
  // ------------------------------------------------------------- the pitch
  const good = (x: number, z: number) => {
    const k = cellOf(x, z)
    return k >= 0 && !Number.isNaN(lie[k]) && land.dist[k] < 1400 && !shut[k]
  }
  // The two ends: whichever line through the middle is open for longest.
  let ends: [P2, P2] = [
    [cx - 20, cz],
    [cx + 20, cz],
  ]
  {
    let best = -1
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * PI,
        reach = (s: number) => {
          let r = 0
          for (let q = 6; q < 46; q += 2) {
            const u = cx + sin(a) * q * s,
              v = cz + cos(a) * q * s
            if (
              good(u, v) &&
              good(u + 2, v) &&
              good(u, v + 2) &&
              good(u - 2, v)
            )
              r = q
          }
          return r
        },
        p = reach(1),
        q = reach(-1),
        v = min(p, q) * 3 + p + q
      if (v > best) {
        best = v
        ends = [
          [cx + sin(a) * p, cz + cos(a) * p],
          [cx - sin(a) * q, cz - cos(a) * q],
        ]
      }
    }
  }
  const axis = atan2(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]),
    long = hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]),
    midX = (ends[0][0] + ends[1][0]) / 2,
    midZ = (ends[0][1] + ends[1][1]) / 2,
    bunks: Bunk[] = []
  engine.fell(
    (x, _y, z) =>
      hypot(x - midX, z - midZ) < long * 0.5 + 6 &&
      abs((x - midX) * cos(axis) - (z - midZ) * sin(axis)) < 26,
  )
  // Things to hide behind, the same from either end.
  if (!range)
    for (const [along, across, kind, turn] of [
      [0, 0, 2, 0.4],
      [0, 11, 1, 0],
      [0, -11, 1, 0],
      [0, 21, 0, 0.3],
      [0, -21, 0, -0.3],
      [0.24, 5, 0, 0.2],
      [0.24, -7, 2, 0],
      [0.3, 15, 1, 0.5],
      [0.3, -16, 0, -0.4],
      [0.5, 0, 1, 0],
      [0.52, 9, 0, 0.3],
      [0.52, -10, 0, -0.3],
      [0.74, 5, 1, 0.2],
      [0.74, -5, 1, -0.2],
    ])
      for (const s of along ? [1, -1] : [1]) {
        const u = along * s * long * 0.5,
          v = across * s,
          x = midX + sin(axis) * u + cos(axis) * v,
          z = midZ + cos(axis) * u - sin(axis) * v
        if (!good(x, z) || !good(x + 1.5, z) || !good(x, z + 1.5)) continue
        const [bw, bh, bd] = [
            [3.6, 1.35, 0.9],
            [1.9, 2.7, 1.5],
            [1.6, 1.5, 1.6],
          ][kind],
          yaw = axis + turn * s,
          y = floorAt(x, z, homeY),
          prop = engine.make(
            bunkBits(
              bw,
              bh,
              bd,
              s * along > 0 ? teams[1].ink : along ? teams[0].ink : 0x8f6bd8,
            ),
          )
        prop.at(x, y - 0.1, z, yaw)
        bunks.push({ x, y, z, yaw, w: bw, d: bd, h: bh, prop })
      }
  const within = (b: Bunk, x: number, z: number, room: number) => {
    const p = x - b.x,
      q = z - b.z
    return (
      abs(p * cos(b.yaw) - q * sin(b.yaw)) < b.w / 2 + room &&
      abs(p * sin(b.yaw) + q * cos(b.yaw)) < b.d / 2 + room
    )
  }
  for (const b of bunks)
    for (let u = -3; u <= 3; u++)
      for (let v = -3; v <= 3; v++)
        if (within(b, b.x + u, b.z + v, 0.6)) {
          const k = cellOf(b.x + u, b.z + v)
          if (k >= 0) shut[k] = 1
        }
  const blocked = (x: number, y: number, z: number) =>
    solid(x, y, z) || bunks.some((b) => y < b.y + b.h && within(b, x, z, 0.02))
  const clear = (a: V3, b: V3) => {
    const n = Math.ceil(hypot(b[0] - a[0], b[2] - a[2]) / 0.9)
    for (let i = 1; i < n; i++) {
      const f = i / n
      if (
        blocked(
          a[0] + (b[0] - a[0]) * f,
          a[1] + (b[1] - a[1]) * f,
          a[2] + (b[2] - a[2]) * f,
        )
      )
        return false
    }
    return true
  }
  // ----------------------------------------------------------- finding a way
  const came = new Int32Array(N * N),
    cost = new Float32Array(N * N),
    seen = new Int32Array(N * N)
  let stamp = 0
  // Spots still to look at, nearest guess first.
  const heap: number[] = [],
    rank_: number[] = [],
    closed = new Int32Array(N * N)
  const push = (k: number, v: number) => {
    let i = heap.length
    heap.push(k)
    rank_.push(v)
    while (i) {
      const p = (i - 1) >> 1
      if (rank_[p] <= v) break
      heap[i] = heap[p]
      rank_[i] = rank_[p]
      i = p
    }
    heap[i] = k
    rank_[i] = v
  }
  const pull = () => {
    const top = heap[0],
      k = heap.pop()!,
      v = rank_.pop()!
    if (heap.length) {
      let i = 0
      for (;;) {
        let c = i * 2 + 1
        if (c >= heap.length) break
        if (c + 1 < heap.length && rank_[c + 1] < rank_[c]) c++
        if (rank_[c] >= v) break
        heap[i] = heap[c]
        rank_[i] = rank_[c]
        i = c
      }
      heap[i] = k
      rank_[i] = v
    }
    return top
  }
  const steps = [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]
  const way = (ax: number, az: number, bx: number, bz: number): P2[] => {
    const from = cellOf(ax, az),
      to = cellOf(bx, bz)
    if (from < 0 || to < 0) return []
    stamp++
    heap.length = rank_.length = 0
    const tx = to % N,
      tz = floor(to / N),
      guess = (k: number) => hypot((k % N) - tx, floor(k / N) - tz)
    seen[from] = stamp
    cost[from] = 0
    came[from] = -1
    push(from, guess(from))
    let left = 30000,
      end = -1
    while (heap.length && left--) {
      const k = pull()
      if (closed[k] === stamp) continue
      closed[k] = stamp
      if (k === to) {
        end = k
        break
      }
      for (let q = 0; q < 8; q++) {
        const n = k + steps[q]
        if (n < N || n >= N * N - N || Number.isNaN(lie[n]) || shut[n]) continue
        if (abs(lie[n] - lie[k]) > 0.9) continue
        const c = cost[k] + (q > 3 ? 1.42 : 1)
        if (seen[n] === stamp && cost[n] <= c) continue
        seen[n] = stamp
        cost[n] = c
        came[n] = k
        push(n, c + guess(n))
      }
    }
    if (end < 0) return []
    const out: P2[] = []
    for (let k = end, i = 0; k >= 0; k = came[k], i++)
      if (i % 3 === 0 || came[k] < 0)
        out.push([cx - R + (k % N) + 0.5, cz - R + floor(k / N) + 0.5])
    out.reverse()
    // The first of them is where they already are.
    if (out.length > 1) out.shift()
    return out
  }
  // ----------------------------------------------------------------- everybody
  const kit = w.kit.map((id) => {
    const base = armOf(id),
      a = refit(sharp(base, armLevel(id)), fits[id])
    return {
      a,
      // What it does to a person, so nothing is hopeless and nothing is a joke.
      hurt:
        min(
          86,
          (112 * (punch(a) / punch(base)) ** 0.6) /
            max(1, base.many ?? 1) /
            base.rate,
        ) *
        ((base.many ?? 1) / (a.many ?? 1)),
      ammo: a.mag,
      crisp: 0,
      smart: hasLearned(id),
      reticle: reticleOf(id, fits[id]),
      line: sightLine(modelOf(base, paint[id]), fits[id]),
      prop: engine.make(
        dressArm(id, modelOf(base, paint[id]), fits[id]),
        "bright",
      ),
      tab: { xp: 0, d: {} } as Tab,
    }
  })
  kit.forEach((k) => k.prop.show(false))
  const folk: Folk[] = [],
    shots: Shot[] = [],
    traces: Trace[] = [],
    plates: Plate[] = [],
    specks: number[][] = []
  const make = (i: number, team: number, me: boolean, h: number): Folk => {
    const tone = solo
        ? [
            0xd82a44, 0x3f7fd8, 0x4ac06a, 0xffb020, 0x9a5ad8, 0x24b0c8,
            0xff7ab0, 0xf4f2fc,
          ][i % 8]
        : teams[team % 2].ink,
      arm = armOf(brought[(i * 3 + 1) % brought.length]),
      gun = engine.make(arm.bits, "bright"),
      body = engine.figure(
        me
          ? dressed({
              ...w.look,
              coat: tone,
              trim: 0xffffff,
              hand: "none",
              trail: "none",
            })
          : person({
              ...outfit(i * 31 + 7),
              coat: tone,
              trim: 0xffffff,
              scarf: undefined,
              pack: undefined,
            }),
      )
    if (me) gun.show(false)
    return {
      id: i,
      name: me ? "You" : regulars[(i + floor(random() * 3)) % regulars.length],
      team,
      me,
      x: cx,
      y: homeY,
      z: cz,
      vy: 0,
      yaw: 0,
      pitch: 0,
      pace: 0,
      beat: random() * 6,
      duck: 0,
      hp: HP,
      safe: 0,
      down: 0,
      since: 0,
      ammo: arm.mag,
      load: 0,
      arm,
      gun,
      body,
      tags: 0,
      outs: 0,
      caps: 0,
      run: 0,
      h,
      path: [],
      at: 0,
      plan: 0,
      see: null,
      look: 0,
      sure: 0,
      ox: 0,
      oy: 0,
      side: 1,
      hold: 0,
      job: "roam",
      sore: 9,
      from: null,
      moved: 0,
      hit: 0,
      fallen: 0,
    }
  }
  const foeH = w.hard,
    many = range ? 1 : solo ? 8 : 10
  for (let i = 0; i < many; i++) {
    const team = solo ? i : i % 2,
      f = make(i, team, i === 0, i && !solo && team === 0 ? 0.42 : foeH)
    f.job = (["attack", "attack", "defend", "attack", "roam"] as const)[
      floor(i / 2) % 5
    ]
    folk.push(f)
  }
  // Nobody shares a name.
  folk.forEach((f, i) => {
    if (!f.me) f.name = regulars[(i * 5 + floor(cx)) % 12 < 0 ? i : i % 12]
  })
  const me = folk[0]
  const spotFor = (f: Folk): P2 => {
    if (range) return [cx, cz]
    // Next to their own end, or as far from everybody as can be found.
    let best: P2 = ends[f.team % 2],
      most = -1e9
    for (let i = 0; i < 26; i++) {
      const a = random() * PI * 2,
        r = random() * (solo ? 40 : 7),
        [bx, bz] = solo ? [cx, cz] : ends[f.team % 2],
        x = bx + sin(a) * r,
        z = bz + cos(a) * r
      if (!good(x, z)) continue
      let near = 60
      for (const o of folk)
        if (o !== f && o.down <= 0)
          near = min(
            near,
            hypot(o.x - x, o.z - z) * (o.team === f.team ? 6 : 1),
          )
      if (near > most) {
        most = near
        best = [x, z]
      }
    }
    return best
  }
  const spawn = (f: Folk) => {
    ;[f.x, f.z] = spotFor(f)
    f.y = floorAt(f.x, f.z, homeY)
    f.vy = f.down = f.load = f.pace = f.duck = f.hit = f.fallen = 0
    f.hp = f.me ? mostHp : HP
    f.safe = 1.6
    f.ammo = f.arm.mag
    f.path = []
    f.plan = random() * 0.4
    f.see = null
    f.yaw = atan2(midX - f.x, midZ - f.z)
    f.pitch = 0
    if (f.me) {
      kit.forEach((k) => (k.ammo = k.a.mag))
      loading = 0
      if (range) f.yaw = axis
    }
  }
  const flags: Flag[] = []
  if (w.play === "flags")
    for (const t of [0, 1]) {
      // A little way out in front of where everybody comes back.
      let [x, z] = ends[t]
      for (const k of [0.62, 0.7, 0.8, 0.9]) {
        const u = midX + (ends[t][0] - midX) * k,
          v = midZ + (ends[t][1] - midZ) * k
        if (!good(u, v) || !good(u + 1.5, v) || !good(u, v + 1.5)) continue
        x = u
        z = v
        break
      }
      const y = floorAt(x, z, homeY)
      flags.push({
        home: [x, z],
        y,
        x,
        z,
        fy: y,
        by: null,
        loose: 0,
        prop: engine.make(flagBits(teams[t].ink), "bright"),
      })
    }
  // ------------------------------------------------------------------ the match
  const score: [number, number] = [0, 0]
  let phase: Told["phase"] = "pick",
    t = 0,
    clock = 0,
    left = LONG[w.play],
    points = 0,
    combo = 0,
    comboT = 0,
    arm = 0,
    since = 9,
    loading = 0,
    tried = false,
    recoil = 0,
    bloom = 0,
    climb = 0,
    shake = 0,
    swap = 0,
    ads = 0,
    lens = 60,
    spin = 0,
    dashT = 0,
    dashWait = 0,
    dx_ = 0,
    dz_ = 0,
    slid = -9,
    aloft = false,
    first = w.first,
    lastHit = -9,
    lastWeak = -9,
    lastOut = -9,
    painAt = -9,
    painFrom = 0,
    due = 0,
    said = 4,
    sideways = 0,
    thumbs = false,
    burst: number[] = [],
    mark: Folk | Plate | null = null,
    markWeak = false,
    // The same feel as holding a landmark. See siege.ts.
    hop = 9,
    off = 0,
    twice = false,
    vault: { t: number; from: V3; to: V3 } | null = null,
    cool = 0,
    pulled = false,
    sprinting = false,
    lagX = 0,
    lagY = 0,
    tilt = 0,
    dealt = 0,
    dealtAt = -9,
    saved = !tr.second
  const gp = gunplay({
    make: (b, h) => engine.make(b, h),
    look: w.look,
    sfx: (s) => w.sfx(s),
    floor: (x, z) => floorAt(x, z, me.y),
  })
  const gun = () => kit[arm],
    eye: V3 = [cx, homeY + 3, cz],
    muzzle: V3 = [cx, homeY + 1.6, cz]
  const puff = (
    x: number,
    y: number,
    z: number,
    n: number,
    c: number,
    by = 1,
  ) => {
    for (let i = 0; i < n && specks.length < 420; i++) {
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
  const deed = (k: Deed, n = 1) => {
    const { d } = gun().tab
    d[k] = (d[k] ?? 0) + n
  }
  const credit = (x: number, z: number, weak: boolean, xp: number) => {
    const g = gun(),
      far = hypot(x - me.x, z - me.z)
    g.tab.xp += xp * (0.8 + w.hard)
    deed(ads > 0.5 ? "aimed" : "hip")
    if (far > 25) deed("far")
    if (far < 7) deed("near")
    if (weak) deed("weak")
    if (aloft) deed("air")
    if (clock - slid < 1.4) deed("slide")
    burst = burst.filter((v) => clock - v < 1.2)
    burst.push(clock)
    if (burst.length === 3) deed("many")
    combo++
    comboT = range ? 2.6 : 12
    g.tab.d.streak = max(g.tab.d.streak ?? 0, combo)
  }
  const finish = () => {
    if (phase === "over") return
    phase = "over"
    t = 0
    const won = range
      ? true
      : solo
        ? rank() === 1
        : score[0] > score[1] || (score[0] === score[1] && me.tags > me.outs)
    kit.forEach((k) => {
      if (k.tab.xp > 0) k.tab.d.waves = (k.tab.d.waves ?? 0) + 3
    })
    w.sfx(won ? "roar" : "horn")
    w.over(won)
  }
  const rank = () => 1 + folk.filter((f) => !f.me && f.tags > me.tags).length
  const drop = (f: Folk) => {
    for (const g of flags)
      if (g.by === f) {
        g.by = null
        g.loose = 14
        g.x = f.x
        g.z = f.z
        g.fy = f.y
        w.news(`${f.name} dropped the flag`, f.team)
      }
  }
  const out = (f: Folk, by: Folk | null, weak: boolean) => {
    f.down = flags.length && !f.me ? 5.5 : BACK
    f.fallen = 0
    f.outs++
    f.run = 0
    puff(f.x, f.y + 1.4, f.z, 34, solo ? gold : teams[f.team % 2].ink, 1.3)
    drop(f)
    if (by && by !== f) {
      by.tags++
      by.run++
      if (w.play === "teams") score[by.team]++
      if (solo) score[0] = me.tags
      w.news(
        by.me
          ? `You tagged ${f.name}`
          : f.me
            ? `${by.name} tagged you`
            : `${by.name} tagged ${f.name}`,
        by.team,
      )
      if (by.me) {
        lastOut = clock
        credit(f.x, f.z, weak, 26)
        deed("zaps")
        w.sfx("coin")
        if (by.run === 3) w.shout("Three in a row", 1200)
        if (by.run === 5) {
          w.shout("Five. Full charge", 1400)
          kit.forEach((k) => (k.ammo = k.a.mag))
          me.hp = HP
          w.sfx("roar")
        }
        if (by.run === 10) w.shout("Ten. Somebody stop you", 1600)
      }
    }
    if (f.me) {
      combo = 0
      w.sfx("tagged")
      shake = 1
    }
    if (
      (w.play === "teams" && max(...score) >= WIN.teams) ||
      (solo && folk.some((o) => o.tags >= WIN.free))
    )
      finish()
  }
  const hurt = (f: Folk, n: number, by: Folk, weak = false) => {
    if (f.down > 0 || f.safe > 0 || phase !== "play" || f.team === by.team)
      return
    // It takes more to stop somebody when there is ground to cover.
    const by_ =
      n *
      (weak ? 1.6 * (by.me ? 1 + tr.crit * 0.05 : 1) : 1) *
      (flags.length ? 0.42 : 1)
    f.hp -= by_
    if (by.me) {
      dealt = clock - dealtAt > 0.9 ? by_ : dealt + by_
      dealtAt = clock
    }
    if (f.me && f.hp <= 0 && !saved) {
      saved = true
      f.hp = 35
      f.safe = 1.6
      w.shout("Not yet", 1300)
    }
    f.sore = 0
    f.hit = HITLONG
    f.from = by
    if (f.me) {
      painAt = clock
      painFrom = atan2(by.x - f.x, by.z - f.z)
      shake = max(shake, min(0.5, n / 50))
      w.sfx("ouch")
    } else if (!f.see && random() < 0.7) {
      // Somebody who has been hit looks to see where from.
      f.see = by
      f.sure = 0
    }
    if (by.me) {
      lastHit = clock
      if (weak) lastWeak = clock
      w.sfx(weak ? "crit" : "hit")
      const g = gun()
      if (weak && g.a.feed) g.ammo = min(g.a.mag, g.ammo + g.a.feed)
    }
    if (f.hp <= 0) out(f, by, weak)
  }
  // ------------------------------------------------------------------- targets
  const plate = () => {
    for (let i = 0; i < 30; i++) {
      const a = axis + (random() - 0.5) * (1.5 + w.hard),
        r = 8 + random() * (18 + w.hard * 24),
        x = cx + sin(a) * r,
        z = cz + cos(a) * r
      if (!good(x, z) || plates.some((p) => hypot(p.x - x, p.z - z) < 3.4))
        continue
      const y = floorAt(x, z, homeY) + 1.3 + random() * 1.4,
        bucky = random() < 0.12 + w.hard * 0.08,
        life = (3.6 - w.hard * 1.7) * (w.quick ? 0.8 : 1) + r * 0.02
      if (!clear([cx, homeY + 2.3, cz], [x, y + 0.5, z])) continue
      plates.push({
        x,
        y,
        z,
        yaw: atan2(cx - x, cz - z),
        life,
        full: life,
        slide: random() < 0.15 + w.hard * 0.5 ? (random() < 0.5 ? -1 : 1) : 0,
        bucky,
        prop: engine.make(plateBits(bucky), "bright"),
        up: 0,
      })
      return
    }
  }
  const smash = (p: Plate, weak: boolean) => {
    const i = plates.indexOf(p)
    if (i < 0) return
    plates.splice(i, 1)
    p.prop.drop()
    puff(p.x, p.y + 0.5, p.z, 20, p.bucky ? 0x4a3230 : 0xc5203a, 1)
    lastHit = clock
    if (p.bucky) {
      points = max(0, points - 60)
      combo = 0
      w.shout("Not Bucky!", 1100)
      w.sfx("gasp")
      return
    }
    const far = hypot(p.x - me.x, p.z - me.z)
    credit(p.x, p.z, weak, 3.4)
    const got = round(
      (10 + far * 0.6) * (weak ? 2 : 1) * (1 + min(3, combo * 0.12)),
    )
    points += got
    lastOut = clock
    if (weak) lastWeak = clock
    w.sfx(weak ? "found" : "coin")
    if (weak && combo % 5 === 0) w.shout(`${combo} in a row`, 800)
  }
  // ------------------------------------------------------------------ shooting
  const got = {
    at: 0,
    who: null as Folk | null,
    plate: null as Plate | null,
    weak: false,
  }
  const trace = (
    o: V3,
    dx: number,
    dy: number,
    dz: number,
    far: number,
    by: Folk,
    wide = 0,
    skip: number[] = [],
  ) => {
    got.at = far
    got.who = null
    got.plate = null
    got.weak = false
    for (const f of folk) {
      if (f === by || f.down > 0 || f.team === by.team || skip.includes(f.id))
        continue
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
    if (by.me)
      for (const p of plates) {
        const px = p.x - o[0],
          py = p.y + 0.5 - o[1],
          pz = p.z - o[2],
          along = px * dx + py * dy + pz * dz
        if (along < 0.3 || along > got.at) continue
        const off = hypot(px - dx * along, py - dy * along, pz - dz * along)
        if (off > 0.56 + wide) continue
        got.at = along
        got.who = null
        got.plate = p
        got.weak = off < 0.2
      }
    for (let d = 0.8; d < got.at; d += 0.6)
      if (blocked(o[0] + dx * d, o[1] + dy * d, o[2] + dz * d)) {
        got.at = d
        got.who = null
        got.plate = null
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
    }
  const face = (f: Folk): V3 => [
    sin(f.yaw) * cos(f.pitch),
    -sin(f.pitch),
    cos(f.yaw) * cos(f.pitch),
  ]
  const boom = (x: number, y: number, z: number, wide: number, n: number) => {
    gp.boom(x, y, z, wide, gun().a.ink)
    engine.flash?.(x, y + 1, z, 0xffa04a, 17, 0.35)
    w.sfx("boom")
    for (const f of folk) {
      const d = hypot(f.x - x, f.y + 1.2 - y, f.z - z) - 0.5
      if (d < wide) hurt(f, n * (1 - 0.5 * max(0, d / wide)), me)
    }
    for (let i = plates.length - 1; i >= 0; i--)
      if (hypot(plates[i].x - x, plates[i].y + 0.5 - y, plates[i].z - z) < wide)
        smash(plates[i], false)
  }
  const fire = () => {
    const g = gun(),
      { a } = g,
      [fx, fy, fz] = face(me),
      stunt = (aloft || clock - slid < 0.7) && a.stunt ? a.stunt : 0,
      n =
        g.hurt *
        (g.crisp > 0 ? 1.15 + tr.crisp * 0.05 : 1) *
        (tr.last && g.ammo <= a.mag * 0.25 ? 1.15 : 1) *
        (1 + stunt),
      wide = thumbs ? 0.34 : 0.06,
      loose =
        a.loose *
        (1 - ads * 0.65) *
        (a.hip ? a.hip + ads * (1 - a.hip) : 1) *
        (1 + (stunt ? 0 : min(1, me.pace / 9) * 0.5) + bloom)
    g.ammo--
    if (g.crisp > 0) g.crisp--
    const kick = a.kick * (1 - tr.steady * 0.1)
    recoil = min(1.4, recoil + kick)
    gp.fire(a, {
      muzzle,
      dir: [fx, fy, fz],
      yaw: me.yaw,
      ads,
      first: first || ads > 0.4,
      steady: tr.steady,
    })
    bloom = min(1.6, bloom + (a.many ? 0.3 : 0.9 / max(2, a.rate)))
    w.sfx(a.sound)
    engine.flash?.(...muzzle, a.ink, 8 + a.kick * 7, 0.08)
    if (a.kind === "ray" || a.kind === "chain" || a.kind === "cone") {
      const lot = a.kind === "cone" ? 3 : (a.many ?? 1)
      for (let i = 0; i < lot; i++) {
        const [dx, dy, dz] = stray(fx, fy, fz, loose),
          skip: number[] = []
        let at = a.far,
          on: Landed = "air"
        for (let k = 0; k < (a.through ?? 1); k++) {
          const q = trace(
            eye,
            dx,
            dy,
            dz,
            a.far + 5,
            me,
            wide + (a.kind === "ray" ? 0 : 0.35),
            skip,
          )
          at = q.at
          const { who, plate: p, weak } = q
          on = who || p ? "body" : at < a.far + 4.99 ? "wall" : "air"
          if (p) {
            smash(p, weak)
            break
          }
          if (!who) break
          skip.push(who.id)
          hurt(
            who,
            (n / (a.kind === "cone" ? 3 : 1)) *
              (hypot(who.x - me.x, who.z - me.z) > a.far * 0.6 ? 0.7 : 1),
            me,
            weak,
          )
          if (a.kind === "chain") {
            const next = folk.find(
              (o) =>
                !skip.includes(o.id) &&
                o.team !== me.team &&
                o.down <= 0 &&
                hypot(o.x - who.x, o.z - who.z) < 9,
            )
            if (next) hurt(next, n * 0.7, me)
            break
          }
        }
        gp.trace(
          muzzle,
          [eye[0] + dx * at, eye[1] + dy * at, eye[2] + dz * at],
          a,
          on,
        )
      }
      return
    }
    const q = trace(eye, fx, fy, fz, 90, me, wide),
      to = q.who,
      far = max(5, q.at),
      tx = eye[0] + fx * far - muzzle[0],
      ty = eye[1] + fy * far - muzzle[1],
      tz = eye[2] + fz * far - muzzle[2],
      l = hypot(tx, ty, tz) || 1,
      v = a.speed ?? 40
    for (let i = 0; i < (a.many ?? 1); i++) {
      const [dx, dy, dz] = stray(tx / l, ty / l, tz / l, i ? 0.06 : loose)
      shots.push({
        x: muzzle[0],
        y: muzzle[1],
        z: muzzle[2],
        vx: dx * v,
        vy: dy * v + (a.kind === "arc" ? (min(far, 60) / v) * 7 : 0),
        vz: dz * v,
        life: a.kind === "home" ? 4 : 2.6,
        drop: a.kind === "arc" ? 14 : 0,
        hurt: n,
        blast: a.kind === "disc" ? 0 : min(4.5, a.blast ?? 2),
        seen: [],
        to: a.kind === "home" ? to : null,
        kind: a.kind,
      })
    }
  }
  const fly = (b: Shot, dt: number) => {
    b.life -= dt
    const v = hypot(b.vx, b.vy, b.vz),
      n = max(1, Math.ceil((v * dt) / 0.6))
    if (b.kind === "home" && b.to && b.to.down <= 0) {
      const dx = b.to.x - b.x,
        dy = b.to.y + 1.3 - b.y,
        dz = b.to.z - b.z,
        l = hypot(dx, dy, dz) || 1,
        k = ease(4, dt)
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
      const hit = folk.find(
          (f) =>
            f.team !== me.team &&
            f.down <= 0 &&
            !b.seen.includes(f.id) &&
            hypot(f.x - b.x, f.z - b.z) < 0.9 &&
            b.y > f.y - 0.2 &&
            b.y < f.y + 2.8,
        ),
        p = plates.find(
          (o) => hypot(o.x - b.x, o.y + 0.5 - b.y, o.z - b.z) < 0.9,
        ),
        land_ = blocked(b.x, b.y, b.z) || b.y < floorAt(b.x, b.z, homeY)
      if (p) {
        if (b.blast) boom(b.x, b.y, b.z, b.blast, b.hurt)
        else smash(p, false)
        if (b.blast) return true
      }
      if (!hit && !land_) continue
      if (b.blast) {
        boom(b.x, b.y, b.z, b.blast, b.hurt)
        return true
      }
      if (!hit) return true
      hurt(hit, b.hurt, me)
      b.seen.push(hit.id)
      if (b.seen.length > 2) return true
    }
    return b.life <= 0
  }
  const reload = () => {
    const g = gun()
    if (loading > 0) {
      if (tried) return
      tried = true
      const at = 1 - loading / g.a.load
      if (at > green - (thumbs ? 0.04 : 0) && at < over_) {
        loading = 0
        g.ammo = g.crisp = g.a.mag
        deed("crisp")
        g.tab.xp += 2
        w.sfx("coin")
        w.shout("Perfect", 700)
      } else {
        loading += g.a.load * 0.3
        w.sfx("tock")
      }
      return
    }
    if (g.ammo >= g.a.mag || me.down > 0) return
    loading = g.a.load
    tried = false
    g.crisp = 0
    w.sfx("magOut")
  }
  const hold = (i: number) => {
    if (i === arm || !kit[i]) return
    gun().prop.show(false)
    arm = i
    loading = spin = 0
    swap = 0.35 / (1 + tr.hands * 0.06)
    since = 9
    cool = 0
    bloom = 0
    w.sfx("grab")
  }
  // ------------------------------------------------------------------- walking
  const free = (f: Folk, x: number, z: number) => {
    if (!land.open(x, z, f.y) || hypot(x - cx, z - cz) > R - 6) return false
    return !bunks.some((b) => f.y < b.y + b.h - 0.3 && within(b, x, z, 0.42))
  }
  const step = (f: Folk, dx: number, dz: number) => {
    if (free(f, f.x + dx, f.z + dz)) {
      f.x += dx
      f.z += dz
      return true
    }
    if (free(f, f.x + dx, f.z)) {
      f.x += dx
      return true
    }
    if (free(f, f.x, f.z + dz)) {
      f.z += dz
      return true
    }
    if (!land.open(f.x, f.z, f.y)) {
      f.x += (cx - f.x) * 0.04
      f.z += (cz - f.z) * 0.04
      f.y = floorAt(f.x, f.z, f.y)
    }
    return false
  }
  const fall = (f: Folk, dt: number) => {
    let under = floorAt(f.x, f.z, f.y)
    for (const b of bunks)
      if (f.y > b.y + b.h - 0.5 && within(b, f.x, f.z, 0.2))
        under = max(under, b.y + b.h - 0.1)
    f.vy -= 19 * dt
    f.y += f.vy * dt
    if (f.y <= under || (f.vy <= 0 && f.y - under < 0.4)) {
      f.y = under
      f.vy = 0
    }
    return f.y > under + 0.3
  }
  // ----------------------------------------------------- the ones who think
  const chest = (f: Folk): V3 => [f.x, f.y + 1.7 - f.duck * 0.6, f.z],
    foes = (f: Folk) => folk.filter((o) => o.team !== f.team && o.down <= 0)
  const wander = (f: Folk): P2 => {
    // From one thing to hide behind to another, leaning toward trouble.
    let best: P2 = [midX, midZ],
      most = -1e9
    const near = foes(f)
    for (let i = 0; i < 7; i++) {
      const b = bunks[floor(random() * bunks.length)]
      if (!b) break
      const o = near[floor(random() * near.length)],
        a = o ? atan2(b.x - o.x, b.z - o.z) : random() * 6.28,
        x = b.x + sin(a) * (b.d + 0.9),
        z = b.z + cos(a) * (b.d + 0.9)
      if (!good(x, z)) continue
      const v =
        -abs(hypot(x - f.x, z - f.z) - 13) +
        (o ? -abs(hypot(x - o.x, z - o.z) - 17) * 0.7 : 0) +
        random() * 14
      if (v > most) {
        most = v
        best = [x, z]
      }
    }
    return best
  }
  const wants = (f: Folk): P2 => {
    if (f.hp < 38 && f.sore < 4 && f.from) {
      // Behind the nearest thing, on the far side of whoever did that.
      let best: P2 | null = null,
        d = 1e9
      for (const b of bunks) {
        const a = atan2(b.x - f.from.x, b.z - f.from.z),
          x = b.x + sin(a) * (b.d + 0.9),
          z = b.z + cos(a) * (b.d + 0.9),
          l = hypot(x - f.x, z - f.z)
        if (l < d && good(x, z)) {
          d = l
          best = [x, z]
        }
      }
      if (best) return best
    }
    if (flags.length) {
      const mine = flags[f.team],
        theirs = flags[1 - f.team]
      if (theirs.by === f) return mine.home
      // Whoever has ours comes first for anybody who isn't on their way.
      if (mine.by && f.job !== "attack") return [mine.by.x, mine.by.z]
      if (!mine.by && mine.loose > 0 && hypot(mine.x - f.x, mine.z - f.z) < 26)
        return [mine.x, mine.z]
      if (f.job === "attack" && !theirs.by) {
        // Round one side or the other, not straight up the middle.
        if (hypot(theirs.x - f.x, theirs.z - f.z) > long * 0.6) {
          for (const wide of [19, 14, 9]) {
            const v = f.id % 4 < 2 ? wide : -wide,
              x = midX + cos(axis) * v,
              z = midZ - sin(axis) * v
            if (good(x, z)) return [x, z]
          }
        }
        return [theirs.x, theirs.z]
      }
      if (f.job === "attack" && theirs.by)
        return [theirs.by.x + 3 * f.side, theirs.by.z + 3]
      if (f.job === "defend") {
        const a = random() * 6.28
        return [mine.home[0] + sin(a) * 9, mine.home[1] + cos(a) * 9]
      }
    }
    return wander(f)
  }
  const think = (f: Folk, dt: number) => {
    const h = min(1.15, f.h),
      react = 0.6 - h * 0.45,
      a = f.arm
    f.sore += dt
    f.since += dt
    f.safe = max(0, f.safe - dt)
    if (f.sore > 5) f.hp = min(HP, f.hp + 16 * dt)
    // Who can be seen from here, looked at a few times a second.
    f.look -= dt
    if (f.look < 0) {
      f.look = 0.16 + random() * 0.14
      let best: Folk | null = null,
        d = 1e9
      const from = chest(f)
      for (const o of foes(f)) {
        const l = hypot(o.x - f.x, o.z - f.z),
          turn = abs(
            ((((atan2(o.x - f.x, o.z - f.z) - f.yaw + PI) % (PI * 2)) +
              PI * 2) %
              (PI * 2)) -
              PI,
          )
        // Nobody has eyes in the back of their head.
        if (l > 58 || (turn > 1.5 && l > 6 && o !== f.see)) continue
        const v =
          l +
          (o === f.see ? -7 : 0) +
          (o.safe > 0 ? 30 : 0) +
          (flags.some((g) => g.by === o) ? -14 : 0)
        if (v < d && clear(from, chest(o))) {
          d = v
          best = o
        }
      }
      if (best !== f.see) f.sure = 0
      f.see = best
    }
    const foe = f.see && f.see.down <= 0 ? f.see : null,
      range_ = foe ? hypot(foe.x - f.x, foe.z - f.z) : 0
    if (foe) {
      f.sure += dt
      // The aim starts off wild and settles.
      const wild =
        (0.19 - h * 0.13) * exp(-max(0, f.sure - react) * (0.7 + h * 2)) +
        (0.05 - h * 0.036)
      if (random() < dt * 4) {
        f.ox = (random() - 0.5) * 2 * wild
        f.oy = (random() - 0.5) * wild
      }
      const lead = h * 0.08 * foe.pace,
        tx = foe.x + sin(foe.yaw) * lead * 0.2,
        tz = foe.z + cos(foe.yaw) * lead * 0.2,
        ty = foe.y + (h > 0.75 && range_ < 22 ? 1.75 : 1.25) - foe.duck * 0.5
      f.yaw = turned(
        f.yaw,
        atan2(tx - f.x, tz - f.z) + f.ox,
        ease(5 + h * 9, dt),
      )
      f.pitch +=
        (-atan2(ty - f.y - 1.7, max(1, range_)) + f.oy - f.pitch) * ease(9, dt)
    }
    // Where to be.
    f.plan -= dt
    f.hold -= dt
    if (f.plan < 0 || (f.at >= f.path.length && f.hold < 0)) {
      const [x, z] = wants(f)
      f.path = way(f.x, f.z, x, z)
      f.at = 0
      f.plan = flags.length ? 1.6 + random() : 3 + random() * 3
      f.hold = f.job === "defend" ? 1 + random() * 2 : 0.4 + random() * 1.4
    }
    const carry = flags.some((g) => g.by === f),
      // Whoever has a flag to fetch keeps going, shooting on the way.
      busy = flags.length > 0 && f.job === "attack",
      stay =
        !!foe &&
        range_ < a.far * 0.75 &&
        !carry &&
        f.hp > 30 &&
        !(busy && range_ > 9)
    let mx = 0,
      mz = 0
    const next = f.path[f.at]
    if (next && !(stay && random() < 0.4 + h * 0.3 && range_ < 24)) {
      const dx = next[0] - f.x,
        dz = next[1] - f.z,
        l = hypot(dx, dz)
      if (l < 1.1) f.at++
      else {
        mx = dx / l
        mz = dz / l
      }
    }
    if (stay) {
      // Never in a straight line while somebody is looking.
      if (random() < dt * (0.7 + h)) f.side = -f.side
      mx = mx * 0.45 + cos(f.yaw) * f.side * 0.8
      mz = mz * 0.45 - sin(f.yaw) * f.side * 0.8
      if (range_ < 7) {
        mx -= sin(f.yaw) * 0.5
        mz -= cos(f.yaw) * 0.5
      }
    }
    const l = hypot(mx, mz),
      v = (stay ? 4.6 : 6.9) * (0.88 + h * 0.16) * (w.quick && f.team ? 1.1 : 1)
    f.pace += ((l > 0.05 ? v : 0) - f.pace) * ease(9, dt)
    if (l > 0.05) {
      const ok = step(f, (mx / l) * f.pace * dt, (mz / l) * f.pace * dt)
      if (!ok) {
        f.moved += dt
        if (f.moved > 0.5) {
          f.moved = 0
          f.plan = -1
          f.side = -f.side
          // Over the top of it, if it's low enough.
          if (f.vy === 0) f.vy = 6.4
        }
      }
      if (!foe) f.yaw = turned(f.yaw, atan2(mx, mz), ease(7, dt))
    }
    if (!foe) f.pitch *= exp(-dt * 4)
    if (stay && h > 0.5 && f.vy === 0 && random() < dt * (h - 0.4) * 0.5)
      f.vy = 6.4
    fall(f, dt)
    f.beat += f.pace * dt * 1.7
    // And whether to shoot.
    if (f.load > 0) {
      f.load -= dt
      if (f.load <= 0) f.ammo = a.mag
    } else if (f.ammo <= 0 || (!foe && f.ammo < a.mag * 0.4))
      f.load = a.load * (1.25 - h * 0.25)
    if (
      foe &&
      f.load <= 0 &&
      f.sure > react &&
      foe.safe <= 0 &&
      f.since > (1 / a.rate) * (range_ > 26 ? 1.7 : 1.15)
    ) {
      f.since = 0
      f.ammo--
      const [fx, fy, fz] = face(f),
        o: V3 = [
          f.x + fx * 0.9 - cos(f.yaw) * 0.3,
          f.y + 1.55,
          f.z + fz * 0.9 + sin(f.yaw) * 0.3,
        ],
        n =
          min(60, 100 / a.rate / (a.many ?? 1)) *
          (f.team ? 0.55 + h * 0.6 : 0.65)
      for (let i = 0; i < min(3, a.many ?? 1); i++) {
        const [dx, dy, dz] = stray(fx, fy, fz, a.loose + 0.012 * (1.2 - h)),
          q = trace(o, dx, dy, dz, a.far, f)
        const { who, weak } = q,
          end: V3 = [o[0] + dx * q.at, o[1] + dy * q.at, o[2] + dz * q.at]
        gp.trace(
          o,
          end,
          solo ? a : { ...a, ink: teams[f.team % 2].ink },
          who ? "body" : q.at < a.far - 0.01 ? "wall" : "air",
          false,
        )
        if (f.team !== me.team && me.down <= 0 && gp.near(o, end, eye))
          shake = max(shake, 0.12)
        if (who) hurt(who, n * ((a.many ?? 1) > 3 ? a.many! / 3 : 1), f, weak)
      }
      if (hypot(f.x - me.x, f.z - me.z) < 34 && random() < 0.5) w.sfx(a.sound)
    }
  }
  // Up onto a bunker, or anything else that is chest high.
  const climbOver = (dx: number, dz: number) => {
    for (const far of [0.9, 1.5]) {
      const u = me.x + dx * far,
        v = me.z + dz * far,
        b = bunks.find((o) => within(o, u, v, 0)),
        k = cellOf(u, v),
        top = b ? b.y + b.h - 0.1 : k < 0 ? NaN : lie[k],
        rise = top - me.y
      if (!(rise > 0.6 && rise < 2.7)) continue
      vault = { t: 0, from: [me.x, me.y, me.z], to: [u, top, v] }
      w.sfx("grab")
      return
    }
  }
  // --------------------------------------------------------------- the one who
  function mine(dt: number, h: Hands) {
    const g = gun(),
      live = phase === "play" || phase === "count",
      stand = me.down <= 0 && live
    lagX = (h.turn / max(0.004, dt)) * 0.016
    lagY = (h.tip / max(0.004, dt)) * 0.016
    {
      const [p, q] = gp.owe(dt)
      me.pitch = max(-1.2, me.pitch - p)
      climb += p * 0.7
      me.yaw += q
    }
    const drag = h.touch && mark && stand ? (h.aim ? 0.5 : 0.62) : 1
    me.yaw -= h.turn * drag
    if (h.touch && stand) {
      const [fx, fy, fz] = face(me),
        q = trace(eye, fx, fy, fz, 60, me, 1.1),
        to = q.who ?? (q.plate && !q.plate.bucky ? q.plate : null)
      if (to) {
        const dx = to.x - eye[0],
          dz = to.z - eye[2],
          dy = to.y + (q.who ? 1.35 : 0.5) - eye[1],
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
    me.pitch = max(-1.1, min(0.9, me.pitch + h.tip * drag))
    const push = stand && phase === "play" ? min(1, hypot(h.x, h.y)) : 0,
      firing =
        stand &&
        phase === "play" &&
        (h.fire || (h.auto && !!mark && !("bucky" in mark && mark.bucky))),
      run = h.run && h.y > 0 && !firing && !h.aim,
      go =
        push *
        (run ? 9.4 : h.aim ? 4 * (1 + tr.light * 0.25) : 6.6) *
        (1 + tr.sprint * 0.04) *
        (1 - (g.a.heavy ?? 0)) *
        (flags.some((q) => q.by === me) ? 0.93 : 1)
    sprinting = run && push > 0.5
    ads +=
      ((h.aim && stand ? 1 : 0) - ads) * ease(13 * (1 + tr.draw * 0.25), dt)
    me.pace += (go - me.pace) * ease(12, dt)
    sideways = push > 0.02 ? h.x : 0
    if (dashT > 0) {
      dashT -= dt
      step(me, dx_ * 17 * dt, dz_ * 17 * dt)
    } else if (vault) {
      vault.t += dt / 0.26
      const q = min(1, vault.t),
        up = min(1, q * 1.6)
      me.x = vault.from[0] + (vault.to[0] - vault.from[0]) * q
      me.z = vault.from[2] + (vault.to[2] - vault.from[2]) * q
      me.y =
        vault.from[1] + (vault.to[1] - vault.from[1]) * up + sin(q * PI) * 0.5
      me.vy = 0
      if (q >= 1) vault = null
    } else if (push > 0.02) {
      const a = me.yaw - atan2(h.x, h.y),
        px = me.x,
        pz = me.z
      step(me, sin(a) * me.pace * dt, cos(a) * me.pace * dt)
      if (
        push > 0.5 &&
        hypot(me.x - px, me.z - pz) < me.pace * dt * 0.35 &&
        (run || hop < 0.3 || off > 0.05)
      )
        climbOver(sin(a), cos(a))
    }
    dashWait = max(0, dashWait - dt)
    // Down behind something low, when there's nothing to shoot.
    let low = dashT > 0 ? 1 : 0
    if (!firing && ads < 0.3 && me.pace < 5)
      for (const b of bunks)
        if (b.h < 1.6 && within(b, me.x, me.z, 1.3)) low = 1
    me.duck += (low - me.duck) * ease(10, dt)
    const was = floor(me.beat / PI)
    hop += dt
    if (!off) twice = false
    if (hop < 0.14 && stand && !vault) {
      if (off < 0.12) {
        me.vy = 7
        hop = 9
        off = 0.2
        w.sfx("toss")
      } else if (tr.double && !twice) {
        me.vy = 6.6
        hop = 9
        twice = true
        puff(me.x, me.y, me.z, 6, 0xffffff, 0.4)
        w.sfx("toss")
      }
    }
    if (vault) aloft = true
    else {
      if (tr.hover && h.aim && me.vy < 0) me.vy = max(me.vy + 16 * dt, -1.5)
      aloft = fall(me, dt)
    }
    off = me.vy ? off + dt : 0
    me.beat += me.pace * dt * 1.7
    if (me.pace > 2 && !aloft && floor(me.beat / PI) !== was) w.sfx("step")
    me.sore += dt
    me.safe = max(0, me.safe - dt)
    if (me.sore > 4 && me.down <= 0)
      me.hp = min(mostHp, me.hp + (20 + tr.regen * 5) * dt)
    bloom *= exp(-dt * 5)
    recoil *= exp(-dt * 11)
    shake *= exp(-dt * 5)
    swap = max(0, swap - dt)
    since += dt
    if (comboT > 0 && (comboT -= dt) <= 0) combo = 0
    if (loading > 0 && h.fire && !pulled && g.ammo > 0) loading = 0
    pulled = h.fire
    if (loading > 0) {
      loading -= dt * (1 + tr.hands * 0.06)
      if (loading <= 0) {
        g.ammo = g.a.mag
        w.sfx("magIn")
      }
    } else if (stand && !g.ammo) reload()
    if (firing && g.a.wind) spin = min(1, spin + dt / g.a.wind)
    else spin = max(0, spin - dt * 1.6)
    cool = max(cool - dt, -dt)
    for (
      let i = 0;
      i < 4 &&
      firing &&
      cool <= 0 &&
      loading <= 0 &&
      swap <= 0 &&
      g.ammo > 0 &&
      (!g.a.wind || spin >= 1);
      i++
    ) {
      cool += 1 / g.a.rate
      since = 0
      me.safe = 0
      fire()
    }
  }
  function carryOn(dt: number) {
    flags.forEach((g, t_) => {
      if (g.by) {
        g.x = g.by.x
        g.z = g.by.z
        g.fy = g.by.y + 0.6
        const home = flags[g.by.team]
        if (hypot(g.x - home.home[0], g.z - home.home[1]) < 3) {
          const f = g.by
          score[f.team]++
          f.caps++
          g.by = null
          g.x = g.home[0]
          g.z = g.home[1]
          g.fy = g.y
          w.news(`${f.name} brought it home`, f.team)
          w.shout(
            f.me ? "You brought it home" : `${teams[f.team].name} scores`,
            1700,
          )
          w.sfx(f.team ? "horn" : "roar")
          if (f.me) gun().tab.xp += 90
          if (score[f.team] >= WIN.flags) finish()
        }
      } else {
        if (g.loose > 0) {
          g.loose -= dt
          if (g.loose <= 0) {
            g.x = g.home[0]
            g.z = g.home[1]
            g.fy = g.y
          }
        }
        for (const f of folk) {
          if (f.down > 0 || hypot(f.x - g.x, f.z - g.z) > 1.7) continue
          if (f.team !== t_) {
            g.by = f
            g.loose = 0
            w.news(
              `${f.name} has the ${teams[t_].name.toLowerCase()} flag`,
              f.team,
            )
            w.sfx(f.team ? "alarm" : "found")
            if (f.me) w.shout("Take it home", 1500)
            f.plan = -1
            break
          }
          if (g.loose > 0) {
            g.loose = 0
            g.x = g.home[0]
            g.z = g.home[1]
            g.fy = g.y
            w.news(`${f.name} sent the flag back`, f.team)
            break
          }
        }
      }
      g.prop.at(g.x, g.fy, g.z, g.by ? g.by.yaw + PI : axis + sin(clock) * 0.1)
    })
  }
  // Everybody on this side, lined up behind whoever is playing.
  let stand_: Posed | null = null
  const muster = () => {
    stand_ ??= posed(
      [cx, cz],
      w.site.see,
      (x, z) => good(x, z),
      (x, z) => floorAt(x, z, homeY),
      axis,
    )
    const { at, yaw } = stand_
    let n = 0
    for (const f of folk) {
      const with_ = f.me || solo || f.team === 0,
        i = f.me ? 0 : with_ ? ++n : 0
      f.x = at[0]
      f.z = at[1]
      if (i) {
        const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2),
          back = Math.ceil(i / 2) * 1.5
        f.x += cos(yaw) * side * 1.9 - sin(yaw) * back
        f.z += -sin(yaw) * side * 1.9 - cos(yaw) * back
      }
      f.y = floorAt(f.x, f.z, homeY)
      f.yaw = yaw - 0.62 + sin(clock * 0.37 + i * 2) * 0.2
      f.pitch = -0.08
      f.pace = 0
      f.safe = 0
      // The other side is waiting somewhere else.
      if (!with_ || (i && !good(f.x, f.z))) f.y = -60
    }
  }
  // ---------------------------------------------------------------- a moment
  const pose = (f: Folk, dt: number) => {
    if (f.me && (first || ads > 0.4) && f.down <= 0 && phase !== "over") {
      f.body.show(false)
      f.gun.show(false)
      return
    }
    f.body.show(true)
    const p = f.pace / 5,
      { lean, bob } = gait(f.beat, p),
      won =
        phase === "over" &&
        (solo
          ? f.tags >= WIN.free
          : score[f.team % 2] > score[1 - (f.team % 2)]),
      st = stance(
        {
          beat: f.beat,
          pace: p,
          air: f.vy ? 0.7 : 0,
          wave: won ? 1 : 0,
          duck: f.duck > 0.1 ? f.duck : undefined,
        },
        clock + f.id,
      ),
      swing = st.swing!
    if (f.down <= 0 && !won) {
      swing[2] = 1.42 - f.pitch
      swing[3] = (f.load > 0 ? 0.9 : 1.3) - f.pitch
    }
    const blow = struck(
      swing,
      f.down > 0 || won ? st.side : [0, 0, -0.1, -0.5, 0, 0],
      f.hit,
      f.down,
      f.fallen,
      clock,
      f.id,
    )
    f.body.pose({
      x: f.x,
      y: f.y + bob - f.duck * 0.42 + blow.lift,
      z: f.z,
      yaw: f.yaw,
      pitch: blow.pitch + lean * (1 - blow.fall),
      roll: (f.me ? -sideways * 0.06 : 0) + blow.roll,
      floor: f.y,
      // Nobody can be tagged while they are still flickering.
      frost: f.safe > 0 && floor(clock * 10) % 2 ? 0.6 : 0,
      swing: blow.swing,
      side: blow.side,
    })
    if (f.me) return
    f.gun.show(blow.fall < 0.35 && !won)
    f.gun.at(
      f.x + sin(f.yaw) * 0.62 - cos(f.yaw) * 0.34,
      f.y + 1.52 - f.duck * 0.55 - (f.load > 0 ? 0.25 : 0),
      f.z + cos(f.yaw) * 0.62 + sin(f.yaw) * 0.34,
      f.yaw,
      f.pitch + (f.load > 0 ? 0.6 : 0),
      0,
      1,
    )
    void dt
  }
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
      if (n < 1690) dust.set(n++, x, y, z, s, c, glow)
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
        m = min(16, Math.ceil(l / 1.5))
      for (let k = 0; k < m; k++) {
        const f = (k + 0.5) / m
        dot(
          q.a[0] + (q.b[0] - q.a[0]) * f,
          q.a[1] + (q.b[1] - q.a[1]) * f,
          q.a[2] + (q.b[2] - q.a[2]) * f,
          0.1,
          q.ink,
        )
      }
    }
    for (const b of shots) {
      dot(b.x, b.y, b.z, 0.32, gun().a.ink)
      dot(b.x, b.y, b.z, 0.2, 0xffffff)
      gp.tail(b.x, b.y, b.z, gun().a.ink, b.drop > 0)
    }
    // A chevron over everybody on the same side.
    if (!solo && !range)
      for (const f of folk)
        if (!f.me && f.team === 0 && f.down <= 0)
          dot(f.x, f.y + 3.1, f.z, 0.2, teams[0].ink)
    flags.forEach((g, i) => {
      if (g.by) return
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * PI * 2 + clock * 0.6
        dot(
          g.x + sin(a) * 1.8,
          g.fy + 0.2,
          g.z + cos(a) * 1.8,
          0.16,
          teams[i].ink,
        )
      }
    })
    gp.draw(dt, dot, eye, me.down <= 0 && phase === "play" ? muzzle : undefined)
    dust.draw(n)
  }
  const out_: Free = {
      eye,
      look: [0, 0, 0],
      fov: 60,
      room: false,
      set: true,
      roll: 0,
    },
    on_: V3 = [0, 0, 0]
  const camera = (dt: number): Free => {
    gp.grip(false)
    const g = gun()
    if (phase === "pick") {
      const { x, y, z, yaw } = me
      g.prop.show(true)
      g.prop.at(
        x + sin(yaw) * 0.62 - cos(yaw) * 0.34,
        y + 1.52,
        z + cos(yaw) * 0.62 + sin(yaw) * 0.34,
        yaw,
        me.pitch,
        0,
        1,
      )
      return framed(stand_!, clock, y, (u, v) => floorAt(u, v, y))
    }
    if (phase === "over") {
      g.prop.show(false)
      const a = clock * 0.09 + axis + 1.2,
        r = 15,
        [px, pz] = [me.x, me.z]
      let ex = px + sin(a) * r,
        ez = pz + cos(a) * r
      const ey = max(
        homeY + 8,
        max(0, engine.height(ex, ez)) + (tops?.tall(ex, ez) ?? 0) + 5,
      )
      ex = Number.isFinite(ex) ? ex : px
      ez = Number.isFinite(ez) ? ez : pz
      return {
        eye: [ex, ey, ez],
        look: [px, homeY + 1, pz],
        fov: 50,
        room: false,
      }
    }
    const [fx, fy, fz] = face(me),
      up = w.upright?.() ?? false,
      close = (first || ads > 0.4) && me.down <= 0,
      jolt = shake * 0.2,
      { x, y, z, yaw, pitch, duck } = me
    lens +=
      ((ads > 0.4
        ? g.a.fov
        : (up ? 68 : 62) + (dashT > 0 ? 7 : max(0, me.pace - 7) * 1.4)) -
        lens) *
      (ads > 0.4 ? 0.24 : 0.15)
    tilt += (sideways * 0.16 - tilt) * 0.14
    const v = gp.hold(dt, {
      turn: lagX,
      tip: lagY,
      pace: me.pace,
      beat: me.beat,
      vy: me.vy,
      air: aloft,
      run: sprinting,
      ads,
      load: loading > 0 ? 1 - loading / g.a.load : -1,
      swap,
      tilt,
    })
    if (close) {
      eye[0] = x + (random() - 0.5) * jolt
      eye[1] = y + 2.35 - duck * 0.85 + (random() - 0.5) * jolt
      eye[2] = z + (random() - 0.5) * jolt
      const right = (up ? 0.2 : 0.36) * (1 - ads) + v.right,
        low = 0.4 * (1 - ads) + v.low + (g.line * 0.54 + 0.004) * ads,
        ahead = 0.86 - ads * 0.1 + v.ahead,
        ux = sin(yaw) * sin(pitch),
        uy = cos(pitch),
        uz = cos(yaw) * sin(pitch),
        gx = eye[0] + fx * ahead - cos(yaw) * right - ux * low,
        gy = eye[1] + fy * ahead - uy * low,
        gz = eye[2] + fz * ahead + sin(yaw) * right - uz * low
      g.prop.show(g.reticle !== "scope" || ads < 0.82)
      g.prop.at(gx, gy, gz, yaw + v.yaw, pitch + v.pitch, v.roll, 0.54)
      gp.grip(
        g.reticle !== "scope" || ads < 0.82,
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
    } else {
      const back = me.down > 0 ? 7 : (up ? 6.8 : 5.2) - ads * 1.6,
        off = me.down > 0 ? 0 : up ? 1.15 : 1.35,
        px = x - cos(yaw) * off,
        pz = z + sin(yaw) * off,
        py = y + 2.95 - duck * 0.5
      let far = back
      for (let q = 0.4; q <= back; q += 0.3)
        if (blocked(px - fx * q, py - fy * q - 0.3, pz - fz * q)) {
          far = max(0.5, q - 0.5)
          break
        }
      const ex = px - fx * far,
        ez = pz - fz * far
      eye[0] = ex + (random() - 0.5) * jolt
      eye[1] = max(floorAt(ex, ez, y) + 0.5, py - fy * far)
      eye[2] = ez + (random() - 0.5) * jolt
      const hx = x + sin(yaw) * (0.62 - v.push * 0.5) - cos(yaw) * 0.34,
        hz = z + cos(yaw) * (0.62 - v.push * 0.5) + sin(yaw) * 0.34,
        hy = y + 1.52 - duck * 0.55 - (loading > 0 ? 0.25 : 0)
      g.prop.show(me.down <= 0)
      g.prop.at(hx, hy, hz, yaw, pitch - v.lift + (loading > 0 ? 0.6 : 0), 0, 1)
      muzzle[0] = hx + fx * 1.2
      muzzle[1] = hy + fy * 1.2 + 0.08
      muzzle[2] = hz + fz * 1.2
    }
    out_.look[0] = eye[0] + fx * 20
    out_.look[1] = eye[1] + fy * 20
    out_.look[2] = eye[2] + fz * 20
    out_.fov = lens + v.zoom
    out_.roll =
      shake * sin(clock * 40) * 0.015 +
      (close ? tilt * 0.1 * (1 - ads * 0.7) : 0)
    if (close) out_.on = undefined
    else {
      on_[0] = x
      on_[1] = y + 1.6
      on_[2] = z
      out_.on = on_
    }
    return out_
  }
  const hinted = {
    hit: false,
    weak: false,
    out: false,
    who: false,
    soft: false,
    wide: 0,
    ads: 0,
    load: -1,
    tried: false,
    dealt: 0,
  }
  folk.forEach(spawn)
  return {
    frame(dt: number, h: Hands): Free {
      clock += dt
      t += dt
      thumbs = h.touch
      if (phase === "count") {
        const n = Math.ceil(3 - t)
        if (n < said) {
          said = n
          w.shout(n > 0 ? String(n) : range ? "Go!" : "Tag!", 800)
          w.sfx(n > 0 ? "tap" : "whistle")
        }
        if (t > 3) {
          phase = "play"
          t = 0
        }
      }
      if (phase === "play") {
        left -= dt
        if (left <= 0) finish()
      }
      {
        const [fx, fy, fz] = face(me),
          q = trace(eye, fx, fy, fz, 80, me, 0.25)
        mark = phase === "play" ? (q.who ?? q.plate) : null
        markWeak = q.weak
      }
      mine(dt, h)
      for (const f of folk) {
        f.hit = max(0, f.hit - dt)
        if (f.down > 0) {
          f.down -= dt
          f.fallen += dt
          f.pace = 0
          if (f.down <= 0 && phase === "play") spawn(f)
          else if (f.down <= 0) f.down = 0.01
        } else if (!f.me && phase === "play") think(f, dt)
        else if (!f.me) f.pace *= exp(-dt * 6)
      }
      if (phase === "play") {
        carryOn(dt)
        if (range) {
          due -= dt
          const most = 2 + round(w.hard * 3)
          if (due < 0 && plates.length < most) {
            plate()
            due = 0.35 + random() * 0.4
          }
        }
      }
      for (let i = plates.length - 1; i >= 0; i--) {
        const p = plates[i]
        p.life -= dt
        p.up = min(1, p.up + dt * 6)
        if (p.life <= 0 || phase === "over") {
          p.prop.drop()
          plates.splice(i, 1)
          if (!p.bucky && phase === "play") combo = 0
          continue
        }
        if (p.slide) {
          const u = p.x + cos(p.yaw) * p.slide * 2.4 * dt,
            v = p.z - sin(p.yaw) * p.slide * 2.4 * dt
          if (good(u, v)) {
            p.x = u
            p.z = v
          } else p.slide = -p.slide
        }
        const k = min(p.up, min(1, p.life * 6))
        p.prop.at(p.x, p.y - (1 - k) * 1.2, p.z, p.yaw, (1 - k) * 1.4)
      }
      for (let i = shots.length - 1; i >= 0; i--)
        if (fly(shots[i], dt)) shots.splice(i, 1)
      if (phase === "pick") muster()
      for (const f of folk) pose(f, dt)
      draw(dt)
      return camera(dt)
    },
    begin() {
      phase = "count"
      t = 0
      folk.forEach(spawn)
      w.sfx("open")
    },
    reload,
    hold,
    next: (by = 1) => hold((arm + by + kit.length) % kit.length),
    jump() {
      if (me.down <= 0 && phase === "play") hop = 0
    },
    dash(x: number, y: number) {
      if (dashWait > (tr.dash ? 2.2 : 0) || dashT > 0.1) return
      if (me.down > 0 || phase !== "play") return
      const a = me.yaw - atan2(x, y || (x ? 0 : -1))
      dx_ = sin(a)
      dz_ = cos(a)
      dashT = 0.28 * (1 + tr.slide * 0.15)
      dashWait += 2.2
      me.safe = max(me.safe, tr.slip * 0.1)
      slid = clock
      w.sfx("swish")
    },
    view(one: boolean) {
      first = one
    },
    at: () => ({
      x: me.x,
      y: me.y,
      z: me.z,
      yaw: me.yaw,
      pitch: me.pitch,
      eye,
    }),
    folk,
    flags,
    bunks,
    plates,
    pain: () =>
      clock - painAt < 0.9
        ? ((((me.yaw - painFrom + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
        : null,
    marks() {
      hinted.hit = clock - lastHit < 0.09
      hinted.weak = clock - lastWeak < 0.16
      hinted.out = clock - lastOut < 0.22
      hinted.who = !!mark
      hinted.soft = !!mark && markWeak
      hinted.wide =
        gun().a.loose *
        (1 - ads * 0.65) *
        (1 + min(1, me.pace / 9) * 0.5 + bloom)
      hinted.ads = ads
      hinted.load = loading > 0 ? min(1, 1 - loading / gun().a.load) : -1
      hinted.tried = tried
      hinted.dealt = clock - dealtAt < 0.9 ? round(dealt) : 0
      return hinted
    },
    told(): Told {
      const g = gun(),
        has = flags.find((q) => q.by === me),
        goal = !flags.length
          ? null
          : has
            ? { x: flags[0].home[0], z: flags[0].home[1], word: "Take it home" }
            : flags[0].by
              ? { x: flags[0].x, z: flags[0].z, word: "They have your flag" }
              : flags[1].by
                ? { x: flags[1].x, z: flags[1].z, word: "Cover them" }
                : { x: flags[1].x, z: flags[1].z, word: "Get their flag" }
      return {
        phase,
        play: w.play,
        left: max(0, Math.ceil(left)),
        score: [score[0], score[1]],
        hp: max(0, Math.ceil(me.hp)),
        full: mostHp,
        down: max(0, Math.ceil(me.down)),
        ammo: g.ammo,
        mag: g.a.mag,
        arm,
        kit: w.kit,
        reticle: g.reticle,
        crisp: g.crisp,
        run: range ? combo : me.run,
        points,
        dash: dashWait <= (tr.dash ? 2.2 : 0),
        flags: flags.length
          ? (flags.map((q) => (q.by ? 1 : q.loose > 0 ? 2 : 0)) as [
              number,
              number,
            ])
          : null,
        carry: !!has,
        ranks: folk
          .map((f) => ({
            name: f.name,
            tags: f.tags,
            outs: f.outs,
            team: f.team,
            me: f.me,
          }))
          .sort((a, b) => b.tags - a.tags || a.outs - b.outs),
        goal,
      }
    },
    // In the terms it is graded in.
    grade(): number {
      if (range) return points
      if (solo) return 9 - rank()
      if (w.play === "flags")
        return score[0] > score[1] ? 3 + score[0] - score[1] : min(2, score[0])
      return score[0] > score[1]
        ? 11 + score[0] - score[1]
        : min(10, floor(score[0] / 3))
    },
    tabs: () =>
      Object.fromEntries(
        kit.filter((k) => k.tab.xp > 0).map((k) => [k.a.id, k.tab]),
      ) as Record<string, Tab>,
    drop() {
      dust.drop()
      gp.drop()
      kit.forEach((k) => k.prop.drop())
      folk.forEach((f) => {
        f.body.drop()
        f.gun.drop()
      })
      bunks.forEach((b) => b.prop.drop())
      plates.forEach((p) => p.prop.drop())
      flags.forEach((g) => g.prop.drop())
      engine.empty(null)
      engine.traffic(true)
      engine.fell()
    },
  }
}
