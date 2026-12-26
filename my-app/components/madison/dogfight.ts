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
  one,
  wrap,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"
import { knowTops, tallAt } from "./tops"
import { airframe, dressedUp, planes, rigged, spec, spinner } from "./wings"

// The Rind Barons have taken to the sky, and somebody has to go up there. What is flown
// and what is bolted to it come from wings.ts. The place picks the job: waves over the
// lake, stink bombers after the dome, one ace at a time over Camp Randall, or an
// airship over Monona. Nothing that is shot down ever lands: it goes up in cubes.
const {
  sin,
  cos,
  hypot,
  atan2,
  max,
  min,
  abs,
  floor,
  round,
  random,
  PI,
  asin,
  exp,
} = Math
type Job = "waves" | "dome" | "duel" | "ship"
const jobs: Record<string, Job> = {
  dome: "dome",
  stadium: "duel",
  airship: "ship",
}
const MID: Record<Job, [number, number]> = {
  waves: [-1420, -560],
  dome: [0, 0],
  duel: [-2320, 420],
  ship: [240, 520],
}
const WIDE = 520,
  ROOF = 235

type Kind = {
  name: string
  plane: string
  tone: number
  trim: number
  hp: number
  speed: number
  turn: number
  // How often it lets go, and how well.
  rate: number
  eye: number
  rocket?: boolean
  ace?: boolean
  pay: number
}
const grunt: Kind[] = [
  {
    name: "Cracker",
    plane: "sparrow",
    tone: 0x8a6a4a,
    trim: 0xe8d0a0,
    hp: 38,
    speed: 36,
    turn: 0.95,
    rate: 2.2,
    eye: 0.5,
    pay: 60,
  },
  {
    name: "Mold",
    plane: "bite",
    tone: 0x5a8a5a,
    trim: 0xc8f0a0,
    hp: 28,
    speed: 45,
    turn: 1.25,
    rate: 2,
    eye: 0.5,
    pay: 75,
  },
  {
    name: "Rind",
    plane: "lakes",
    tone: 0x9a4a3a,
    trim: 0xffc87a,
    hp: 66,
    speed: 38,
    turn: 0.85,
    rate: 3,
    eye: 0.6,
    pay: 90,
  },
]
const aces: Kind[] = [
  {
    name: "Captain Gouda",
    plane: "triplet",
    tone: 0xf0a030,
    trim: 0xc5203a,
    hp: 110,
    speed: 40,
    turn: 1.45,
    rate: 3.2,
    eye: 0.7,
    ace: true,
    pay: 200,
  },
  {
    name: "Baroness Brie",
    plane: "hawk",
    tone: 0xfff0d8,
    trim: 0x8a5ac8,
    hp: 130,
    speed: 44,
    turn: 1.35,
    rate: 3.4,
    eye: 0.75,
    ace: true,
    rocket: true,
    pay: 240,
  },
  {
    name: "Colonel Colby",
    plane: "badger",
    tone: 0xe07a2a,
    trim: 0x2a2440,
    hp: 150,
    speed: 47,
    turn: 1.3,
    rate: 3.6,
    eye: 0.78,
    ace: true,
    rocket: true,
    pay: 280,
  },
  {
    name: "The Limburger Ghost",
    plane: "loon",
    tone: 0x8a9a6a,
    trim: 0xe8ff9a,
    hp: 150,
    speed: 47,
    turn: 1.55,
    rate: 3.6,
    eye: 0.82,
    ace: true,
    pay: 320,
  },
  {
    name: "Grand Duke Gruyère",
    plane: "delta",
    tone: 0xc5203a,
    trim: 0xffd04a,
    hp: 200,
    speed: 49,
    turn: 1.5,
    rate: 4.2,
    eye: 0.85,
    ace: true,
    rocket: true,
    pay: 400,
  },
]
const tanker: Kind = {
  name: "Stink bomber",
  plane: "dairy",
  tone: 0x7a8a4a,
  trim: 0xd8e08a,
  hp: 90,
  speed: 25,
  turn: 0.6,
  rate: 0,
  eye: 0,
  pay: 110,
}

type Foe = {
  k: Kind
  what: "fly" | "bomb" | "gun" | "core"
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  roll: number
  v: number
  hp: number
  full: number
  // Seconds left of breaking away, of being dazed, and until it may fire.
  shy: number
  daze: number
  hold: number
  burst: number
  side: number
  hurt: number
  sent: number
  prop: Prop | null
  off?: [number, number, number]
}
type Shot = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  hurt: number
  mine: boolean
  ink: number
  size: number
  bend: number
}
type Bomb = Shot & {
  to: Foe | "me" | null
  wide: number
  chase: number
  fast: number
  mine: boolean
  drop: boolean
  age: number
}
type Crate = {
  x: number
  y: number
  z: number
  what: "fix" | "load"
  life: number
}

// A cheese wheel the size of a building, with a basket.
const SHIP: Bit[] = (() => {
  const out: Bit[] = []
  for (let i = -9; i <= 9; i++) {
    const r = 11.5 * Math.sqrt(1 - (i / 10) ** 2)
    out.push([
      0,
      -r,
      i * 3.6,
      r * 1.3,
      r * 2,
      3.7,
      i % 3 ? 0xf0b43a : 0xe8a636,
      0.22,
    ])
    out.push([
      0,
      -r * 0.72,
      i * 3.6,
      r * 2,
      r * 1.44,
      3.7,
      i % 3 ? 0xf0b43a : 0xe8a636,
      0.22,
    ])
  }
  for (const [y, z, x] of [
    [4, 8, 1],
    [-3, -9, 1],
    [3, -20, -1],
    [-4, 14, -1],
    [5, -4, -1],
    [-2, 24, 1],
  ])
    out.push([x * 10, y, z, 1.4, 3, 3, 0xb87018, 0.1])
  out.push(
    [0, -16, 4, 5, 3.6, 18, 0x4a3040],
    [0, -14.4, 12, 5.2, 1.4, 1, 0xffe0a0, 1],
  )
  out.push(
    [0, 6, -36, 0.6, 12, 8, 0xc5203a],
    [0, -2, -36, 18, 0.6, 8, 0xc5203a],
  )
  return out
})()
const TURRET: Bit[] = [
  [0, -1, 0, 3, 2, 3, 0x4a3040],
  [0, 0.4, 1.8, 0.8, 0.8, 3, 0x2a2040],
  [0, 0.5, 3.4, 0.5, 0.5, 0.4, 0xff6a4a, 1],
]
const CORE: Bit[] = [
  [0, -2.4, 0, 4.8, 4.8, 4.8, 0xff7a3a, 0.9],
  [0, -1.6, 0, 6, 3.2, 3.2, 0xffd04a, 1],
]

export function dogfight(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(70),
    bits = kit.keep(dust(e, 420, 1500)),
    job = jobs[w.turf ?? ""] ?? "waves",
    [CX, CZ] = MID[job],
    gear = rigged(),
    { plane: P, gun: G, heavy: H, trick: T } = spec(gear),
    self = kit.make(dressedUp(gear)),
    prop = spinner(P),
    under = (x: number, z: number) => max(0, e.height(x, z)) + tallAt(x, z),
    hard = edge(1),
    pool = new Map<string, Prop[]>()
  void knowTops().catch(() => {})
  // ------------------------------------------------------------------ the state
  let x = CX,
    z = CZ + 330,
    y = under(CX, CZ + 330) + 85,
    yaw = PI,
    pitch = 0,
    roll = 0,
    v = P.speed,
    armor = P.armor,
    lives = 3,
    out = 0,
    safe = 2,
    t = 0,
    over = 0,
    score = 0,
    downs = 0,
    streak = 0,
    most = 0,
    fired = 0,
    landed = 0,
    cool = 0,
    load = max(1, round(H.n * P.load)),
    again = 0,
    lock = 0,
    trick = 0,
    on = 0,
    flip = 0,
    flipped = 0,
    from = 0,
    shake = 0,
    wave = 0,
    pause = 1.6,
    stink = 0,
    turning = false,
    warned = 0,
    kick = 0,
    zoom = 0
  const full = load,
    foes: Foe[] = [],
    shots: Shot[] = [],
    bombs: Bomb[] = [],
    crates: Crate[] = [],
    lure: { x: number; y: number; z: number; life: number }[] = [],
    ship = { x: CX, y: under(CX, CZ) + 105, z: CZ, yaw: 1.25 },
    hull = job === "ship" ? kit.make(SHIP) : null,
    waves = job === "duel" ? 5 : job === "ship" ? 2 : 5
  let mark: Foe | null = null

  const body = (kind: Kind) => {
    const id = kind.plane + kind.tone,
      free = pool.get(id) ?? []
    pool.set(id, free)
    return (
      free.pop() ??
      kit.make(
        airframe(
          planes.find((p) => p.id === kind.plane)!,
          kind.tone,
          kind.trim,
        ),
      )
    )
  }
  const send = (
    kind: Kind,
    what: Foe["what"] = "fly",
    a = yaw + any(-1, 1) * (wave < 2 ? 0.25 : 0.7),
    d = wave < 2 ? any(170, 240) : any(300, 360),
  ) => {
    let sx = clamp(x + sin(a) * d, CX - WIDE, CX + WIDE),
      sz = clamp(z + cos(a) * d, CZ - WIDE, CZ + WIDE)
    if (what === "bomb") {
      sx = CX + sin(a) * 440
      sz = CZ + cos(a) * 440
    }
    const hp = kind.hp * (1.35 + hard * 0.55)
    foes.push({
      k: kind,
      what,
      x: sx,
      z: sz,
      y: max(under(sx, sz) + 45, y + any(-20, 40)),
      yaw: atan2(
        (what === "bomb" ? CX : x) - sx,
        (what === "bomb" ? CZ : z) - sz,
      ),
      pitch: 0,
      roll: 0,
      v: kind.speed,
      hp,
      full: hp,
      shy: 0,
      daze: 0,
      hold: any(1, 2.4),
      burst: 0,
      side: random() < 0.5 ? -1 : 1,
      hurt: 0,
      sent: any(5, 9),
      prop: body(kind),
    })
  }
  const next = () => {
    wave++
    const more = floor(hard * 2)
    if (job === "waves") {
      const n = [3, 4, 4, 6, 5][wave - 1] + more
      for (let i = 0; i < n; i++)
        send(grunt[min(2, floor(random() * (0.8 + wave * 0.5)))])
      if (wave === 2 || wave === 4) send(grunt[2])
      if (wave === 3) send(aces[floor(random() * 2)])
      if (wave === 5) send(aces[4])
      w.shout(wave === 5 ? "Here comes the Duke" : `Wave ${wave}`)
    } else if (job === "duel") {
      send(aces[wave - 1], "fly", yaw, 340)
      w.shout(aces[wave - 1].name)
    } else if (job === "dome") {
      const n = [1, 2, 2, 3, 4][wave - 1] + (more > 1 ? 1 : 0),
        a = any(0, PI * 2)
      for (let i = 0; i < n; i++)
        send(tanker, "bomb", a + (i - (n - 1) / 2) * 0.5)
      for (let i = 0; i < min(3, wave - 1) + more; i++) send(one(grunt))
      w.shout(wave === 5 ? "The last of the stink" : "Stink bombers inbound")
    } else if (wave === 1) {
      for (const off of [
        [10.5, 1, 18],
        [-10.5, 1, 18],
        [10.5, 1, -18],
        [-10.5, 1, -18],
      ] as [number, number, number][])
        part("gun", off, 150)
      send(grunt[0])
      send(grunt[1])
      w.shout("Take out its guns")
    } else {
      part("core", [0, -20, 4], 620)
      send(aces[1])
      w.shout("The engine’s open")
    }
    w.sound("horn")
  }
  const part = (
    what: "gun" | "core",
    off: [number, number, number],
    hp: number,
  ) => {
    const h = hp * (1 + hard * 0.5)
    foes.push({
      k: {
        ...grunt[0],
        name: what === "gun" ? "Turret" : "The engine",
        rate: 2,
        eye: 0.6,
        pay: what === "gun" ? 130 : 500,
        ace: what === "core",
      },
      what,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      v: 0,
      hp: h,
      full: h,
      shy: 0,
      daze: 0,
      hold: any(1, 3),
      burst: 0,
      side: 1,
      hurt: 0,
      sent: 0,
      prop: kit.make(what === "gun" ? TURRET : CORE),
      off,
    })
  }
  const bang = (
    bx: number,
    by: number,
    bz: number,
    big: number,
    ink = 0xffa03a,
  ) => {
    for (let i = 0; i < 12 + big * 14; i++) {
      const s = 5 + big * 9
      bits.add(
        bx,
        by,
        bz,
        any(-s, s),
        any(-s, s),
        any(-s, s),
        [0xfff0b0, ink, 0xff5a3a, 0x4a4058][i % 4],
        0.5 + big * 0.7,
        any(0.4, 1.1),
        3,
      )
    }
    shake = max(shake, clamp((big * 60) / max(20, hypot(bx - x, bz - z)), 0, 1))
  }
  const fall = (foe: Foe) => {
    foes.splice(foes.indexOf(foe), 1)
    foe.prop?.show(false)
    if (foe.off) foe.prop?.drop()
    else if (foe.prop) pool.get(foe.k.plane + foe.k.tone)!.push(foe.prop)
    if (mark === foe) mark = null
  }
  const down = (foe: Foe) => {
    downs++
    streak++
    most = max(most, streak)
    const got = round(foe.k.pay * (1 + min(1, (streak - 1) * 0.1)))
    score += got
    saw(true)
    bang(foe.x, foe.y, foe.z, foe.k.ace ? 2 : 1)
    w.sound(foe.k.ace ? "all" : "wreck")
    w.shout(
      foe.k.ace
        ? `${foe.k.name} is out`
        : streak > 2
          ? `${streak} in a row`
          : one(["Splash one", "Got one", "Down it goes"]),
    )
    if (crates.length < 3 && (foe.k.ace || random() < 0.45))
      crates.push({
        x: foe.x,
        y: max(foe.y, under(foe.x, foe.z) + 20),
        z: foe.z,
        what: armor < P.armor * 0.6 || random() < 0.4 ? "fix" : "load",
        life: 22,
      })
    fall(foe)
  }
  const strike = (foe: Foe, n: number) => {
    if (foe.hp <= 0) return
    foe.hp -= n
    foe.hurt = 0.14
    if (foe.what === "fly" && random() < n / 30)
      foe.shy = max(foe.shy, any(0.9, 1.8))
    if (foe.hp <= 0) down(foe)
  }
  const ouch = (n: number) => {
    if (safe > 0 || out > 0 || over || flipped > 0) return
    armor -= n
    shake = max(shake, min(1, 0.25 + n / 30))
    if (n > 6) w.sound("ouch")
    if (armor <= 0) lose("They got you")
  }
  const lose = (why: string) => {
    lives--
    streak = 0
    saw(false, 2)
    out = 2
    bang(x, y, z, 1.4, P.tone)
    w.sound("boom")
    w.shout(
      lives > 0
        ? `${why}. ${lives} ${lives > 1 ? "planes" : "plane"} left`
        : why,
      true,
    )
  }
  const finish = (won: boolean) => {
    if (over) return
    over = 0.01
    const hit = fired ? landed / fired : 0
    if (won)
      score +=
        lives * 80 +
        round(max(0, 200 - t)) * 2 +
        (job === "dome" ? (5 - stink) * 60 : 0)
    if (won) {
      cheer(bits, x, y, z, 60)
      w.sound("all")
    }
    w.done({
      score,
      text: won
        ? {
            waves:
              "The sky over Mendota is yours, and it smells faintly of toast.",
            dome: "The dome is still white, and nobody downtown will ever know why.",
            duel: "Five aces went up. You’re the only one who came back with wings.",
            ship: "The biggest cheese in the sky is now the biggest fondue in the lake’s memory.",
          }[job]
        : lives <= 0
          ? "Out of planes. The parachute works, at least."
          : job === "dome" && stink >= 5
            ? "The Capitol is going to need every window open until spring."
            : "Out of fuel. Whoever’s left is calling it a draw.",
      rows: [
        ["Shot down", String(downs)],
        ["Best run", String(most)],
        ["On target", `${round(hit * 100)}%`],
        ["Flown", P.name],
      ],
    })
  }
  // Where to shoot so that it and the shot get there together.
  const lead = (foe: Foe, fast: number) => {
    const d = hypot(foe.x - x, foe.y - y, foe.z - z),
      s = foe.off ? 0 : (d / fast) * foe.v
    return {
      x: foe.x + sin(foe.yaw) * cos(foe.pitch) * s,
      y: foe.y + sin(foe.pitch) * s,
      z: foe.z + cos(foe.yaw) * cos(foe.pitch) * s,
      d,
    }
  }
  // How far off the nose something is, in radians.
  const wide = (p: { x: number; y: number; z: number }) => {
    const d = hypot(p.x - x, p.y - y, p.z - z) || 1,
      c =
        ((p.x - x) * sin(yaw) * cos(pitch) +
          (p.y - y) * sin(pitch) +
          (p.z - z) * cos(yaw) * cos(pitch)) /
        d
    return Math.acos(clamp(c, -1, 1))
  }
  // Along whichever way it is facing, and off to its side.
  const nose = (out_: number, side: number, up = 0) => ({
    x: x + sin(yaw) * cos(pitch) * out_ - cos(yaw) * cos(roll) * side,
    y: y + sin(pitch) * out_ + up - sin(roll) * side,
    z: z + cos(yaw) * cos(pitch) * out_ + sin(yaw) * cos(roll) * side,
  })
  w.shout("Wheels up")

  // -------------------------------------------------------------------- a frame
  return {
    frame(dt, time) {
      if (!over) t += dt
      const flying = !over && out <= 0,
        slow = T.id === "slow" && on > 0 ? 0.32 : 1,
        et = dt * slow
      safe -= dt
      cool -= dt
      trick -= dt
      flip -= dt
      on = max(0, on - dt)
      shake = max(0, shake - dt * 1.7)
      kick = max(0, kick - dt * 9)
      if (load < full) {
        again += dt
        if (again > H.wait) {
          again = 0
          load++
        }
      } else again = 0
      // ------------------------------------------------------------ the player
      const burn = T.id === "boost" && on > 0 ? 1 : 0
      zoom = ease(zoom, burn, 6, dt)
      if (flying && flipped > 0) {
        // Up, over and back the way it came.
        flipped = max(0, flipped - dt / 0.95)
        const a = PI * (1 - flipped)
        x += sin(from) * cos(a) * v * dt
        z += cos(from) * cos(a) * v * dt
        y = min(ROOF + 40, y + sin(a) * v * 0.8 * dt)
        if (!flipped) {
          yaw = wrap(from + PI)
          pitch = 0
          roll = PI
          safe = max(safe, 0.4)
        }
      } else if (flying) {
        let sx = clamp(k.x + k.dx * 26, -1.5, 1.5),
          sy = clamp(k.y - k.dy * 26, -1.4, 1.4)
        const off = hypot(x - CX, z - CZ)
        // Too far out, it comes round by itself.
        if (off > WIDE + 90) turning = true
        if (off < WIDE - 40) turning = false
        if (turning) {
          if (warned <= 0) w.shout("Back to the fight", true)
          warned = 4
          sx = clamp(-wrap(atan2(CX - x, CZ - z) - yaw) * 1.6, -1, 1)
        }
        warned -= dt
        // The ground coming up pulls the nose up with it, if there's time.
        const far = v * 0.95,
          ahead = max(
            under(x + sin(yaw) * far * 0.5, z + cos(yaw) * far * 0.5),
            under(x + sin(yaw) * far, z + cos(yaw) * far),
          ),
          soon = y + sin(pitch) * far
        if (soon < ahead + 7)
          sy = max(sy, clamp((ahead + 9 - soon) / 9, 0, 1.4))
        if (y > ROOF) sy = min(sy, -0.25)
        yaw = wrap(yaw - sx * P.turn * 0.92 * dt)
        pitch = clamp(
          ease(pitch, sy * 0.86, 1.5 + P.turn * 1.7, dt),
          -1.05,
          1.05,
        )
        roll = ease(roll > PI ? roll - PI * 2 : roll, sx * 1.05, 5.5, dt)
        v = ease(
          v,
          P.speed * (1 - abs(sx) * 0.13) + burn * 46 - pitch * 13,
          1.8,
          dt,
        )
        x += sin(yaw) * cos(pitch) * v * dt
        z += cos(yaw) * cos(pitch) * v * dt
        y += sin(pitch) * v * dt
        if (y < under(x, z) + 1.2) {
          y = under(x, z) + 1.2
          armor = 0
          lose("That was the ground")
        }
        if (hull) {
          // Solid cheese.
          const c = cos(ship.yaw),
            s = sin(ship.yaw),
            hx = (x - ship.x) * c - (z - ship.z) * s,
            hz = (x - ship.x) * s + (z - ship.z) * c,
            hy = y - ship.y,
            q = hypot(hx / 14, hy / 14, hz / 39)
          if (q < 1) {
            ouch(34 * dt)
            y += (hy < 0 ? -1 : 1) * 40 * dt
            shake = max(shake, 0.4)
          }
        }
        // Wing tips, in a hard turn.
        if (abs(sx) > 0.75 || burn)
          for (const q of [-1, 1]) {
            const p = nose(-1, q * 4)
            bits.add(
              p.x,
              p.y,
              p.z,
              0,
              0,
              0,
              burn ? T.ink : 0xe8f0ff,
              0.15,
              0.45,
              0,
            )
          }
        if (armor < P.armor * 0.4 && random() < dt * 26)
          bits.add(
            x,
            y,
            z,
            any(-1, 1),
            any(1, 3),
            any(-1, 1),
            armor < P.armor * 0.2 ? 0x3a3448 : 0x8a84a0,
            any(0.6, 1.2),
            1.3,
            -1,
          )
        // ------------------------------------------------- who is in the ring
        let best = 9,
          pick: Foe | null = null
        for (const foe of foes) {
          const d = hypot(foe.x - x, foe.y - y, foe.z - z),
            a = wide(foe)
          if (d > 460 || a > 0.95) continue
          const s =
            a * 1.6 +
            d / 700 -
            (foe === mark ? 0.22 : 0) -
            (foe.what === "bomb" ? 0.1 : 0)
          if (s < best) {
            best = s
            pick = foe
          }
        }
        if (pick !== mark) lock = 0
        mark = pick
        lock =
          mark && wide(mark) < 0.42
            ? min(1, lock + dt / 0.75)
            : max(0, lock - dt * 2)
        // --------------------------------------------------------------- guns
        if (k.main && cool <= 0) {
          cool = 1 / G.rate
          kick = 1
          const p = mark ? lead(mark, G.fast) : null,
            near = p && p.d < 430 && wide(p) < 0.15 + (G.bend ? 0.06 : 0)
          for (let i = 0; i < G.at; i++) {
            const side =
                G.at === 1 ? 0 : (i / (G.at - 1) - 0.5) * (G.at > 2 ? 6 : 4.4),
              o = nose(3.6, side, -0.2)
            let dx = sin(yaw) * cos(pitch),
              dy = sin(pitch),
              dz = cos(yaw) * cos(pitch)
            if (near) {
              const l = hypot(p.x - o.x, p.y - o.y, p.z - o.z)
              dx = (p.x - o.x) / l
              dy = (p.y - o.y) / l
              dz = (p.z - o.z) / l
            }
            const s = G.stray
            fired++
            shots.push({
              x: o.x,
              y: o.y,
              z: o.z,
              vx: (dx + any(-s, s)) * G.fast,
              vy: (dy + any(-s, s)) * G.fast,
              vz: (dz + any(-s, s)) * G.fast,
              life: 460 / G.fast,
              hurt: G.hurt * P.punch,
              mine: true,
              ink: G.ink,
              size: G.size,
              bend: G.bend ?? 0,
            })
            bits.add(
              o.x,
              o.y,
              o.z,
              sin(yaw) * v,
              0,
              cos(yaw) * v,
              0xfff0b0,
              0.5 + G.size * 0.5,
              0.06,
              0,
            )
          }
          w.sound(G.sound)
        }
        // ------------------------------------------------------------- the big one
        if (k.hits2) {
          if (load > 0) {
            load--
            w.sound(H.drop ? "thump" : "launcher")
            for (let i = 0; i < H.at; i++) {
              const side = H.at === 1 ? 0 : (i / (H.at - 1) - 0.5) * 6,
                o = nose(H.drop ? -5 : 2, side, -0.8),
                a = yaw - (H.at > 1 ? side * 0.035 : 0)
              bombs.push({
                x: o.x,
                y: o.y,
                z: o.z,
                vx: sin(a) * cos(pitch) * (H.drop ? v * 0.25 : H.fast),
                vy: H.drop ? -1 : sin(pitch) * H.fast,
                vz: cos(a) * cos(pitch) * (H.drop ? v * 0.25 : H.fast),
                life: H.drop ? 7 : 4.2,
                hurt: H.hurt * P.punch,
                mine: true,
                ink: H.ink,
                size: H.hurt > 80 ? 1.7 : H.at > 3 ? 0.5 : 0.9,
                bend: 0,
                to: lock > 0.9 || H.chase > 3 ? mark : null,
                wide: H.wide,
                chase: H.chase,
                fast: H.fast,
                drop: !!H.drop,
                age: 0,
              })
            }
          } else w.sound("click")
        }
        // ----------------------------------------------------------------- gadgets
        if (k.pick === 0 && trick <= 0) {
          trick = T.wait
          on = T.secs
          w.sound(
            T.id === "fix" ? "perfect" : T.id === "boost" ? "whiz" : "pop",
          )
          if (T.id === "fix") {
            armor = min(P.armor, armor + P.armor * 0.45)
            w.shout("Good as taped")
          }
          if (T.id === "hush") {
            for (const foe of foes)
              if (hypot(foe.x - x, foe.y - y, foe.z - z) < 280)
                foe.daze = foe.what === "core" ? 0 : 2.8
            for (let i = 0; i < 40; i++)
              bits.add(
                x,
                y,
                z,
                sin(i) * 90,
                any(-14, 14),
                cos(i) * 90,
                T.ink,
                0.9,
                0.9,
                0,
              )
          }
          if (T.id === "flares")
            for (let i = 0; i < 8; i++) {
              const o = nose(-6, 0)
              lure.push({ ...o, life: 2.4 })
              bits.add(
                o.x,
                o.y,
                o.z,
                any(-16, 16),
                any(-8, 8),
                any(-16, 16),
                T.ink,
                0.9,
                2,
                4,
              )
            }
        }
        if ((k.pick === 1 || k.away) && flip <= 0) {
          flip = 6.5
          flipped = 1
          from = yaw
          w.sound("whiz")
        }
        if (T.id === "smoke" && on > 0) {
          const o = nose(-5, any(-2, 2))
          bits.add(
            o.x,
            o.y,
            o.z,
            any(-2, 2),
            any(-1, 2),
            any(-2, 2),
            [0xc8c0d8, 0x9a92b0][floor(random() * 2)],
            any(1.4, 2.8),
            2.6,
            -0.4,
          )
        }
      } else if (out > 0 && !over) {
        out -= dt
        if (out <= 0) {
          if (lives <= 0) finish(false)
          else {
            armor = P.armor
            const a = random() * PI * 2
            x = CX + sin(a) * 340
            z = CZ + cos(a) * 340
            y = under(x, z) + 95
            yaw = a + PI
            pitch = roll = 0
            v = P.speed
            safe = 3
            load = max(load, 2)
          }
        }
      } else if (over && lives > 0) {
        // A lap of honor.
        yaw += dt * 0.35
        roll = ease(roll, -0.4, 3, dt)
        pitch = ease(pitch, 0.1, 2, dt)
        x += sin(yaw) * v * dt
        z += cos(yaw) * v * dt
        y = max(y + dt * 5, under(x, z) + 25)
      }
      // ----------------------------------------------------------------- the ship
      if (hull) {
        ship.yaw = wrap(ship.yaw + et * 0.05)
        ship.x = CX + sin(t * 0.05) * 60
        const gone =
          over && wave >= 2 && !foes.some((q) => q.what === "core") && lives > 0
        hull.show(!gone)
        hull.at(ship.x, ship.y, ship.z, ship.yaw)
      }
      // ------------------------------------------------------------------ the foes
      let after = 0
      const blind = T.id === "smoke" && on > 0
      foes.slice().forEach((foe, i) => {
        foe.hurt -= dt
        foe.daze -= et
        foe.shy -= et
        foe.hold -= et
        foe.sent -= et
        if (foe.off) {
          const c = cos(ship.yaw),
            s = sin(ship.yaw)
          foe.x = ship.x + foe.off[0] * c + foe.off[2] * s
          foe.y = ship.y + foe.off[1]
          foe.z = ship.z - foe.off[0] * s + foe.off[2] * c
          foe.yaw = atan2(x - foe.x, z - foe.z)
          foe.prop?.at(
            foe.x,
            foe.y,
            foe.z,
            foe.what === "gun" ? foe.yaw : time,
            0,
            0,
            foe.hurt > 0 ? 1.12 : 1,
          )
          foe.prop?.show(true)
        }
        const d = hypot(x - foe.x, y - foe.y, z - foe.z)
        if (!foe.off) {
          // Somewhere to be: after the player, round them, away, or over the dome.
          let gx = x + sin(yaw) * v * 0.4,
            gy = y,
            gz = z + cos(yaw) * v * 0.4
          const chasing =
            foe.what === "fly" &&
            foe.shy <= 0 &&
            after < 2 + floor(hard * 1.5) &&
            out <= 0 &&
            !over &&
            safe < 1.5
          if (foe.what === "bomb") {
            gx = CX
            gz = CZ
            gy = under(CX, CZ) + 38
          } else if (chasing) {
            after++
            if (d < 42) foe.shy = any(1.6, 2.8)
          } else if (foe.shy > 0) {
            gx = foe.x + sin(foe.yaw + foe.side * 1.4) * 90
            gz = foe.z + cos(foe.yaw + foe.side * 1.4) * 90
            gy = foe.y + sin(time * 1.7 + i) * 50
          } else {
            const a = time * 0.22 * foe.side + i * 1.9
            gx = (x + CX) / 2 + sin(a) * 210
            gz = (z + CZ) / 2 + cos(a) * 210
            gy = y + sin(a * 2) * 25 + 15
          }
          if (hypot(foe.x - CX, foe.z - CZ) > WIDE + 40) {
            gx = CX
            gz = CZ
          }
          const fx = sin(foe.yaw),
            fz = cos(foe.yaw),
            deck =
              max(
                under(foe.x, foe.z),
                under(foe.x + fx * 35, foe.z + fz * 35),
                under(foe.x + fx * 70, foe.z + fz * 70),
              ) + (foe.what === "bomb" ? 24 : 16),
            turn = foe.k.turn * (0.82 + hard * 0.3) * (foe.daze > 0 ? 0 : 1),
            da = wrap(atan2(gx - foe.x, gz - foe.z) - foe.yaw),
            // It flies straight for a moment now and then: that's the opening.
            lazy =
              foe.what === "fly" &&
              (t + i * 2.7) % 7.5 < (foe.k.ace ? 1.7 : 2.4),
            go = lazy && foe.y > deck ? 0 : clamp(da * 1.8, -1, 1) * turn,
            level = hypot(gx - foe.x, gz - foe.z)
          gy = clamp(gy, deck, ROOF)
          foe.yaw = wrap(foe.yaw + go * et)
          foe.pitch = ease(
            foe.pitch,
            foe.y < deck
              ? 0.8
              : clamp(atan2(gy - foe.y, max(30, level)), -0.7, 0.7),
            foe.y < deck ? 5 : 2,
            et,
          )
          if (foe.daze > 0) foe.roll += et * 5
          else
            foe.roll = ease(
              wrap(foe.roll),
              clamp(-go / foe.k.turn, -1, 1) * 1.05,
              4,
              et,
            )
          foe.v = ease(
            foe.v,
            foe.k.speed * (foe.shy > 0 ? 1.12 : 1) * (1 + hard * 0.12),
            1.5,
            et,
          )
          foe.x += fx * cos(foe.pitch) * foe.v * et
          foe.z += fz * cos(foe.pitch) * foe.v * et
          foe.y = max(
            under(foe.x, foe.z) + 5,
            foe.y + sin(foe.pitch) * foe.v * et,
          )
          foe.prop?.show(true)
          foe.prop?.at(
            foe.x,
            foe.y,
            foe.z,
            foe.yaw,
            -foe.pitch,
            foe.roll,
            foe.hurt > 0 ? 1.1 : 1,
          )
          if (foe.hp < foe.full * 0.5 && random() < et * 20)
            bits.add(
              foe.x,
              foe.y,
              foe.z,
              any(-1, 1),
              any(0, 2),
              any(-1, 1),
              foe.hp < foe.full * 0.25 ? 0x3a3448 : 0x9a94b0,
              any(0.7, 1.4),
              1.2,
              -1,
            )
          if (foe.what === "bomb" && level < 26 && !over) {
            stink++
            streak = 0
            saw(false, 2)
            bang(CX, under(CX, CZ) + 4, CZ, 1.6, 0x9ac04a)
            w.sound("boom")
            w.shout(
              stink >= 5
                ? "The dome’s done for"
                : `The dome stinks. ${5 - stink} left`,
              true,
            )
            fall(foe)
            if (stink >= 5) finish(false)
            return
          }
          // Two planes in one place.
          if (d < 6 && flying && flipped <= 0) {
            ouch(28)
            strike(foe, 40)
            foe.shy = 2
          }
        }
        // --------------------------------------------------------------- it shoots
        if (
          foe.k.rate &&
          foe.daze <= 0 &&
          flying &&
          !blind &&
          foe.what !== "core"
        ) {
          const px = x + sin(yaw) * cos(pitch) * v * (d / 210),
            py = y + sin(pitch) * v * (d / 210),
            pz = z + cos(yaw) * cos(pitch) * v * (d / 210),
            l = hypot(px - foe.x, py - foe.y, pz - foe.z) || 1,
            dot = foe.off
              ? 1
              : ((px - foe.x) * sin(foe.yaw) * cos(foe.pitch) +
                  (py - foe.y) * sin(foe.pitch) +
                  (pz - foe.z) * cos(foe.yaw) * cos(foe.pitch)) /
                l
          if (foe.hold <= 0 && foe.burst <= 0 && d < 270 && dot > 0.965)
            foe.burst = foe.k.ace ? 6 : 4
          if (foe.burst > 0 && foe.hold <= 0) {
            foe.burst--
            foe.hold =
              foe.burst > 0
                ? 0.13
                : any(1, 2.2) / (foe.k.rate / 3) / (1 + hard * 0.5)
            const s = 0.062 * (1.35 - foe.k.eye) * (1.25 - min(1, hard) * 0.5)
            shots.push({
              x: foe.x,
              y: foe.y,
              z: foe.z,
              vx: ((px - foe.x) / l + any(-s, s)) * 210,
              vy: ((py - foe.y) / l + any(-s, s)) * 210,
              vz: ((pz - foe.z) / l + any(-s, s)) * 210,
              life: 1.5,
              hurt: (foe.k.ace ? 5 : 4) * (1 + hard * 0.5),
              mine: false,
              ink: 0xff5a4a,
              size: 0.42,
              bend: 0,
            })
          }
          if (foe.k.rocket && foe.sent <= 0 && d > 70 && d < 300 && dot > 0.9) {
            foe.sent = any(8, 12) / (1 + hard * 0.4)
            bombs.push({
              x: foe.x,
              y: foe.y,
              z: foe.z,
              vx: sin(foe.yaw) * 80,
              vy: 0,
              vz: cos(foe.yaw) * 80,
              life: 6,
              hurt: 26,
              mine: false,
              ink: 0xff7a5a,
              size: 0.8,
              bend: 0,
              to: "me",
              wide: 8,
              chase: 1.25 + hard * 0.5,
              fast: 78,
              drop: false,
              age: 0,
            })
            w.sound("launcher")
            w.shout("Something’s following you", true)
          }
        }
      })
      // ----------------------------------------------------------------- the shots
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i],
          st = s.mine ? dt : et
        s.life -= st
        if (s.bend && mark) {
          const dx = mark.x - s.x,
            dy = mark.y - s.y,
            dz = mark.z - s.z,
            l = hypot(dx, dy, dz) || 1,
            q = hypot(s.vx, s.vy, s.vz),
            b = min(1, s.bend * st)
          s.vx += ((dx / l) * q - s.vx) * b
          s.vy += ((dy / l) * q - s.vy) * b
          s.vz += ((dz / l) * q - s.vz) * b
        }
        // The nearest it came to anybody on the way.
        const near = (ox: number, oy: number, oz: number) => {
          const ax = s.vx * st,
            ay = s.vy * st,
            az = s.vz * st,
            q = clamp(
              ((ox - s.x) * ax + (oy - s.y) * ay + (oz - s.z) * az) /
                (ax * ax + ay * ay + az * az || 1),
            )
          return hypot(s.x + ax * q - ox, s.y + ay * q - oy, s.z + az * q - oz)
        }
        let gone = s.life <= 0
        if (s.mine) {
          for (const foe of foes)
            if (
              near(foe.x, foe.y, foe.z) <
              (foe.what === "bomb" ? 5 : foe.what === "core" ? 4.6 : 3.7)
            ) {
              landed++
              bits.add(
                foe.x,
                foe.y,
                foe.z,
                any(-9, 9),
                any(-4, 9),
                any(-9, 9),
                s.ink,
                0.5,
                0.4,
                6,
              )
              w.sound("tick")
              strike(foe, s.hurt)
              gone = true
              break
            }
        } else if (flying && near(x, y, z) < 2.5) {
          ouch(s.hurt)
          bits.add(
            x,
            y,
            z,
            any(-8, 8),
            any(0, 8),
            any(-8, 8),
            0xffb04a,
            0.4,
            0.4,
            6,
          )
          gone = true
        }
        s.x += s.vx * st
        s.y += s.vy * st
        s.z += s.vz * st
        if (!gone && s.y < under(s.x, s.z)) gone = true
        if (gone) {
          shots[i] = shots[shots.length - 1]
          shots.pop()
        }
      }
      // ------------------------------------------------------------- the big shots
      for (let i = lure.length - 1; i >= 0; i--)
        if ((lure[i].life -= dt) <= 0) lure.splice(i, 1)
      for (let i = bombs.length - 1; i >= 0; i--) {
        const b = bombs[i],
          st = b.mine ? dt : et
        b.life -= st
        b.age += st
        if (b.to && b.to !== "me" && !foes.includes(b.to)) {
          // Whoever it wanted is gone. The nearest will do.
          b.to =
            b.chase > 2
              ? (foes
                  .slice()
                  .sort(
                    (p, q) =>
                      hypot(p.x - b.x, p.z - b.z) - hypot(q.x - b.x, q.z - b.z),
                  )[0] ?? null)
              : null
        }
        const g =
          !b.mine && lure.length
            ? lure[i % lure.length]
            : b.to === "me"
              ? flipped > 0 || !flying
                ? null
                : { x, y, z }
              : b.to
        if (g && b.age > 0.15) {
          const dx = g.x - b.x,
            dy = g.y - b.y,
            dz = g.z - b.z,
            l = hypot(dx, dy, dz) || 1,
            q = 1 - exp(-b.chase * st)
          b.vx += ((dx / l) * b.fast - b.vx) * q
          b.vy += ((dy / l) * b.fast - b.vy) * q
          b.vz += ((dz / l) * b.fast - b.vz) * q
        }
        if (b.drop) b.vy = ease(b.vy, -7, 1, st)
        b.x += b.vx * st
        b.y += b.vy * st
        b.z += b.vz * st
        if (random() < st * 45 && !b.drop)
          bits.add(
            b.x,
            b.y,
            b.z,
            0,
            0,
            0,
            b.mine ? 0xd8d0e8 : 0xffa08a,
            b.size * 0.8,
            0.8,
            -0.6,
          )
        let boom = b.life <= 0 || b.y < under(b.x, b.z)
        const reach = b.drop ? 15 : 5
        if (b.mine)
          boom ||= foes.some(
            (q) =>
              hypot(q.x - b.x, q.y - b.y, q.z - b.z) <
              reach + (q.what === "core" ? 2 : 0),
          )
        else {
          boom ||= flying && hypot(x - b.x, y - b.y, z - b.z) < 4
          boom ||= lure.some((q) => hypot(q.x - b.x, q.y - b.y, q.z - b.z) < 6)
        }
        if (boom) {
          bombs.splice(i, 1)
          bang(b.x, b.y, b.z, 0.4 + b.wide / 26, b.ink)
          w.sound("boom")
          if (b.mine) {
            for (const foe of foes.slice()) {
              const d = hypot(foe.x - b.x, foe.y - b.y, foe.z - b.z)
              if (d < b.wide + 2)
                strike(foe, b.hurt * (1 - (d / (b.wide + 2)) * 0.55))
            }
          } else if (hypot(x - b.x, y - b.y, z - b.z) < b.wide) ouch(b.hurt)
        }
      }
      // -------------------------------------------------------------- the crates
      for (let i = crates.length - 1; i >= 0; i--) {
        const c = crates[i]
        c.life -= dt
        c.y = max(under(c.x, c.z) + 14, c.y - dt * 1.5)
        const d = hypot(c.x - x, c.y - y, c.z - z)
        if (d < 34 && flying) {
          // Leans toward whoever's nearly got it.
          c.x += (x - c.x) * min(1, dt * 3)
          c.y += (y - c.y) * min(1, dt * 3)
          c.z += (z - c.z) * min(1, dt * 3)
        }
        if (d < 9 && flying) {
          if (c.what === "fix") armor = min(P.armor, armor + P.armor * 0.35)
          else load = min(full + 2, load + 2)
          score += 25
          w.sound("found")
          w.shout(c.what === "fix" ? "Patched up" : `${H.name}, restocked`)
          crates.splice(i, 1)
        } else if (c.life <= 0) crates.splice(i, 1)
      }
      // --------------------------------------------------------------- what's next
      if (!over) {
        const left = job === "ship" ? foes.some((q) => q.off) : foes.length > 0
        if (
          left &&
          job === "ship" &&
          wave &&
          foes.filter((q) => !q.off).length < 1 + floor(hard * 2) &&
          random() < dt * 0.12
        )
          send(one(grunt))
        if (!left && wave > 0 && wave >= waves) finish(true)
        else if (!left) {
          pause -= dt
          if (pause <= 0) {
            if (wave) {
              score += 40 + wave * 15
              armor = min(
                P.armor,
                armor + P.armor * (job === "duel" ? 0.6 : 0.3),
              )
            }
            pause = 1.8
            next()
          }
        }
        if (t > 210) finish(false)
      }
      // ----------------------------------------------------------------- the picture
      const show =
        out <= 0 &&
        !(over && lives <= 0) &&
        !(safe > 0 && t > 2 && safe % 0.24 < 0.1)
      self.show(show)
      const up = flipped > 0 ? PI * (1 - flipped) : 0
      self.at(
        x,
        y,
        z,
        flipped > 0 ? from : yaw,
        -(flipped > 0 ? up : pitch),
        roll,
        1,
      )
      bits.draw(dt, -1e9, (put) => {
        // Propellers, as a blur.
        if (prop && show)
          for (const px of prop.xs)
            for (let i = 0; i < 6; i++) {
              const a = time * 47 + (i * PI) / 3,
                r = prop.r * (i % 2 ? 0.95 : 0.5),
                sx = px + sin(a) * r,
                sy = prop.y + cos(a) * r,
                p = nose(
                  prop.z,
                  sx * cos(roll) + sy * sin(roll),
                  sy * cos(roll),
                )
              put(p.x, p.y, p.z, 0.2, i % 2 ? 0xe8e0f0 : 0xb0a8c0, 0.4)
            }
        if (show && (P.shape.power === "jet" || burn)) {
          const p = nose(-P.shape.len * 0.6 - random() * 0.8, 0, 0)
          put(p.x, p.y, p.z, 0.6 + burn * 0.8, burn ? T.ink : 0xffa04a, 1)
        }
        for (const s of shots) {
          const l = hypot(s.vx, s.vy, s.vz) || 1
          for (let i = 0; i < 3; i++)
            put(
              s.x - (s.vx / l) * i * s.size * 1.5,
              s.y - (s.vy / l) * i * s.size * 1.5,
              s.z - (s.vz / l) * i * s.size * 1.5,
              s.size * (1 - i * 0.2) * (s.mine ? 1 : 1.5),
              i ? s.ink : s.mine ? 0xffffff : 0xffb08a,
              1,
            )
        }
        for (const b of bombs) {
          put(b.x, b.y, b.z, b.size, b.ink, 0.5)
          if (b.drop)
            for (const q of [-0.7, 0, 0.7])
              put(
                b.x + q * 1.4,
                b.y + 2.4 - abs(q) * 0.7,
                b.z,
                1,
                0xfff6ec,
                0.4,
              )
          else {
            const l = hypot(b.vx, b.vy, b.vz) || 1
            put(
              b.x - (b.vx / l) * b.size,
              b.y - (b.vy / l) * b.size,
              b.z - (b.vz / l) * b.size,
              b.size * 0.8,
              0xfff0a0,
              1,
            )
          }
        }
        for (const c of crates) {
          if (c.life < 4 && c.life % 0.4 < 0.15) continue
          put(c.x, c.y, c.z, 2.2, c.what === "fix" ? 0x7ce0a0 : 0xffb03a, 0.8)
          for (let i = 0; i < 6; i++)
            put(
              c.x + sin(time + i * 1.05) * 1.5,
              c.y + 4.4 + (i % 2) * 0.8,
              c.z + cos(time + i * 1.05) * 1.5,
              1.7,
              i % 2 ? 0xc5203a : 0xfff6ec,
              0.6,
            )
        }
        if (job === "dome")
          for (let i = 0; i < stink * 8; i++)
            put(
              CX + sin(time * 0.3 + i) * (14 + (i % 5) * 3),
              under(CX, CZ) + ((time * 2 + i * 1.7) % 16),
              CZ + cos(time * 0.3 + i) * (14 + (i % 5) * 3),
              1.1,
              0x9ac04a,
              0.4,
            )
        if (!flying) return
        // Square brackets round the one in the ring, how much is left of it, and
        // where to shoot. All of it is turned to face the camera and sized by how
        // far off it is.
        const rx = -cos(yaw),
          rz = sin(yaw),
          spot = (
            o: { x: number; y: number; z: number },
            a: number,
            b: number,
            s: number,
            ink: number,
          ) => put(o.x + rx * a, o.y + b, o.z + rz * a, s, ink, 1)
        if (mark) {
          const d = hypot(mark.x - x, mark.y - y, mark.z - z),
            u = max(0.24, d / 230),
            r = 4 + d / 45 + (1 - lock) * 3,
            ink = lock > 0.95 ? 0xff5a4a : 0xffd04a
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              for (let i = 0; i < 3; i++) {
                spot(mark, a * (r - i * u), b * r, u, ink)
                if (i) spot(mark, a * r, b * (r - i * u), u, ink)
              }
          const n = 9
          for (let i = 0; i < n; i++)
            spot(
              mark,
              (i - (n - 1) / 2) * u * 1.1,
              r + u * 2.4,
              u * 0.9,
              i / n < mark.hp / mark.full ? 0x7ce0a0 : 0x4a3a5a,
            )
          const p = lead(mark, G.fast)
          if (!mark.off && p.d < 430) {
            const hot = wide(p) < 0.15
            for (let i = 0; i < 8; i++)
              spot(
                p,
                sin(i * 0.785) * u * 3,
                cos(i * 0.785) * u * 3,
                u * 0.8,
                hot ? 0xffffff : 0x8ad8ff,
              )
          }
        }
        // Everybody else gets a dot, and whoever's nearest and out of sight an arrow.
        let lost: Foe | null = null,
          far = 1e9
        for (const foe of foes) {
          const d = hypot(foe.x - x, foe.y - y, foe.z - z)
          if (foe !== mark)
            for (const i of [-1, 0, 1])
              spot(
                foe,
                (i * d) / 190,
                6 + d / 60 + (abs(i) * d) / 190,
                d / 210,
                foe.what === "bomb" ? 0x9ae06a : 0xff6a5a,
              )
          if (d < far) {
            far = d
            lost = foe
          }
        }
        if (lost && !mark) {
          // Beside the plane, pointing the way to turn. Two of them for behind.
          const a = wrap(atan2(lost.x - x, lost.z - z) - yaw),
            way = a > 0 ? -1 : 1,
            u = clamp((lost.y - y) / 50, -1, 1) * 2
          for (let n = 0; n < (abs(a) > 1.9 ? 2 : 1); n++)
            for (let i = -3; i <= 3; i++)
              spot(
                { x, y, z },
                way * (6.4 + n * 1.3 - abs(i) * 0.34),
                1.4 + u + i * 0.34,
                0.34,
                0xff6a5a,
              )
        }
      })
      // ------------------------------------------------------------------- the camera
      const cy =
          flipped > 0
            ? from + PI * min(1, max(0, (1 - flipped - 0.35) / 0.65))
            : yaw,
        back = 14 + P.shape.len * 0.35 + zoom * 4,
        ex = x - sin(cy) * back,
        ez = z - cos(cy) * back,
        s = shake * shake
      aim(
        f,
        ex + any(-s, s),
        max(y + 4.6 - pitch * 8, under(ex, ez) + 1.5) + any(-s, s),
        ez + any(-s, s),
        x + sin(cy) * 22,
        y + 1.6 + pitch * 15 - (k.aspect < 1 ? 7 : 0),
        z + cos(cy) * 22,
        dt ? 1 - exp(-dt * 13) : 1,
      )
      f.roll = ease(f.roll, flipped > 0 ? 0 : -wrap(roll) * 0.3, 5, dt)
      f.fov = 70 + zoom * 22 - kick * 0.35 + (v - P.speed) * 0.12
      // ---------------------------------------------------------------- for the bots
      const to = mark ?? foes[0]
      if (to) {
        const p = to.off ? to : lead(to, G.fast)
        probe.to = { x: p.x, z: p.z }
        probe.n = asin(
          clamp((p.y - y) / max(5, hypot(p.x - x, p.y - y, p.z - z)), -1, 1),
        )
      }
      probe.yaw = yaw
      probe.me = { x, y, z } as typeof probe.me
      f.big = String(score)
      f.small = over
        ? ""
        : [
            job === "duel"
              ? (foes[0]?.k.name ?? "Next ace")
              : job === "ship"
                ? wave < 2
                  ? `Guns ${foes.filter((q) => q.what === "gun").length}`
                  : "The engine"
                : `Wave ${max(1, wave)} of ${waves}, ${foes.length} up`,
            job === "dome" ? `dome ${5 - stink} of 5` : "",
            `${lives} ${lives === 1 ? "plane" : "planes"}`,
          ]
            .filter(Boolean)
            .join(", ")
      f.bar = over ? -1 : clamp(armor / P.armor)
      f.lo = 0.35
      f.hi = 1
      f.main = over ? "" : "Fire"
      f.second = over
        ? ""
        : load
          ? `${H.name.split(" ").pop()} ${load}`
          : "Loading"
      f.picks = over
        ? undefined
        : [
            {
              name: T.name,
              note: trick > 0 ? "x" : "",
              ink: "#" + T.ink.toString(16).padStart(6, "0"),
            },
            { name: "Flip", note: flip > 0 ? "x" : "", ink: "#8ad8ff" },
          ]
      return f
    },
    drop() {
      kit.drop()
    },
  }
}
