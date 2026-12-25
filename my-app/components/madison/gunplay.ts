import type { Arm } from "./arms"
import type { Bit, Prop } from "./engine"
import type { SoundName } from "./sound"
import type { Look } from "./wardrobe"

// How a blaster behaves in somebody's hands, wherever they are using it: the
// kick and how it settles, the weight of it when they turn, what comes out of the
// front and the side, and what happens where it lands. Every game with a blaster
// in it asks here, so all of them feel the same.
const { sin, cos, max, min, hypot, exp, floor, PI, abs, sqrt } = Math
const random = () => Math.random()
type V3 = [number, number, number]
export type Dot = (
  x: number,
  y: number,
  z: number,
  size: number,
  ink: number,
  glow?: number,
) => void
export type Landed = "air" | "wall" | "body"
// Pulls back to nothing, with as much bounce as it is given.
const spring = (stiff: number, damp: number) => {
  const s = {
    x: 0,
    v: 0,
    step(dt: number, to = 0) {
      // Small steps, or a slow frame throws it across the room.
      const n = max(1, Math.ceil(dt / 0.008)),
        q = dt / n
      for (let i = 0; i < n; i++) {
        s.v += ((to - s.x) * stiff - s.v * damp) * q
        s.x += s.v * q
      }
    },
  }
  return s
}
type Bullet = {
  a: V3
  d: V3
  long: number
  at: number
  fast: number
  tail: number
  ink: number
  size: number
  hit: Landed
  hard: number
}
type Beam = { a: V3; b: V3; ink: number; t: number; full: number; wide: number }
// x y z, speeds, life, whole life, size, ink, how heavy, glow
type Bit_ = [
  number,
  number,
  number,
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
type Casing = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  t: number
  size: number
  ink: number
  floor: number
  hops: number
}
type Mark = { x: number; y: number; z: number; t: number; size: number }
export type Handled = {
  turn: number
  tip: number
  pace: number
  beat: number
  vy: number
  air: boolean
  run: boolean
  ads: number
  // How far through a reload, or less than nothing.
  load: number
  swap: number
  tilt: number
}
// Their own two hands, sleeves and all, for looking down at.
const sleeve = (
  coat: number,
  trim: number,
  skin: number,
  far: boolean,
): Bit[] =>
  far
    ? [
        [-0.02, -0.2, 0.46, 0.2, 0.13, 0.2, skin],
        [-0.12, -0.12, 0.46, 0.07, 0.14, 0.19, skin],
        [0.1, -0.13, 0.46, 0.06, 0.1, 0.19, skin],
        [-0.08, -0.27, 0.3, 0.21, 0.19, 0.1, trim],
        [-0.13, -0.33, 0.12, 0.24, 0.22, 0.28, coat],
        [-0.2, -0.42, -0.14, 0.26, 0.24, 0.3, coat],
        [-0.28, -0.52, -0.42, 0.28, 0.26, 0.32, coat],
      ]
    : [
        [0.01, -0.3, -0.05, 0.2, 0.22, 0.2, skin],
        [0.0, -0.13, 0.08, 0.09, 0.07, 0.16, skin],
        [-0.1, -0.26, 0.04, 0.06, 0.18, 0.12, skin],
        [0.03, -0.36, -0.2, 0.22, 0.21, 0.1, trim],
        [0.06, -0.42, -0.38, 0.25, 0.24, 0.28, coat],
        [0.1, -0.5, -0.64, 0.28, 0.26, 0.32, coat],
      ]
export type Gunplay = ReturnType<typeof gunplay>
// How a blaster climbs: straight up at first, then wandering. The same for the
// same one every time, so it can be learned.
const seedOf = (id: string) => {
  let n = 7
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 997
  return n
}
export function gunplay(w: {
  sfx(s: SoundName): void
  // What something dropped here would come to rest on.
  floor(x: number, z: number, y: number): number
  // For hands to hold it with.
  make?(bits: Bit[], how?: "bright"): Prop
  look?: Look
}) {
  const back = spring(240, 19),
    up = spring(210, 17),
    side = spring(170, 15),
    roll = spring(190, 14),
    pitch = spring(260, 20),
    swayX = spring(150, 19),
    swayY = spring(150, 19),
    drop = spring(120, 15),
    zoom = spring(170, 20),
    run_ = spring(110, 20),
    bullets: Bullet[] = [],
    beams: Beam[] = [],
    bits: Bit_[] = [],
    casings: Casing[] = [],
    marks: Mark[] = [],
    flash = {
      t: 0,
      x: 0,
      y: 0,
      z: 0,
      d: [0, 0, 1] as V3,
      ink: 0,
      size: 0,
      a: 0,
    }
  const bare = !!w.look && w.look.who === "person",
    hands =
      w.make && w.look
        ? [false, true].map((far) =>
            w.make!(
              sleeve(
                w.look!.coat || 0xc5203a,
                w.look!.trim || 0xfff6ec,
                bare ? w.look!.skin || 0xe29e74 : 0xfff6ec,
                far,
              ),
              "bright",
            ),
          )
        : []
  hands.forEach((h) => h.show(false))
  let handsOn = false
  let owedP = 0,
    owedY = 0,
    string = 0,
    since = 9,
    heat = 0,
    clock = 0,
    pump = 9,
    pumps = false,
    was = -1,
    whizzed = -9
  const bit = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    ink: number,
    heavy = 12,
    glow = 1,
  ) => {
    if (bits.length < 420)
      bits.push([x, y, z, vx, vy, vz, life, life, size, ink, heavy, glow])
  }
  // Where one lands: sparks back the way it came, a little dust and a dark mark.
  const land = (b: Bullet) => {
    const [dx, dy, dz] = b.d,
      x = b.a[0] + dx * (b.long - 0.12),
      y = b.a[1] + dy * (b.long - 0.12),
      z = b.a[2] + dz * (b.long - 0.12),
      n = min(9, 3 + floor(b.hard * 5))
    if (b.hit === "wall") {
      for (let i = 0; i < n; i++)
        bit(
          x,
          y,
          z,
          -dx * (2 + random() * 5) + (random() - 0.5) * 6,
          -dy * 3 + 1 + random() * 4,
          -dz * (2 + random() * 5) + (random() - 0.5) * 6,
          0.16 + random() * 0.3,
          0.05 + random() * 0.05,
          i % 3 ? b.ink : 0xffffff,
        )
      for (let i = 0; i < 2 + b.hard * 3; i++)
        bit(
          x,
          y,
          z,
          -dx * 0.9 + (random() - 0.5) * 1.2,
          0.5 + random() * 0.8,
          -dz * 0.9 + (random() - 0.5) * 1.2,
          0.5 + random() * 0.5,
          0.16 + random() * 0.14,
          0xb8aec4,
          -0.6,
          0,
        )
      if (marks.length > 70) marks.shift()
      marks.push({ x, y, z, t: 0, size: 0.1 + b.hard * 0.09 })
    } else
      for (let i = 0; i < n + 2; i++) {
        // Through and out of the far side, mostly.
        const a = random() * PI * 2,
          r = 1 + random() * 3
        bit(
          x,
          y,
          z,
          dx * (1 + random() * 4) + cos(a) * r,
          1 + random() * 3.5,
          dz * (1 + random() * 4) + sin(a) * r,
          0.25 + random() * 0.3,
          0.07 + random() * 0.07,
          i % 2 ? 0xffffff : b.ink,
        )
      }
  }
  return {
    // One shot has gone. Says nothing about whether it hit.
    fire(
      a: Arm,
      o: {
        muzzle: V3
        dir: V3
        yaw: number
        ads: number
        first: boolean
        steady?: number
      },
    ) {
      const { muzzle, dir, yaw, ads, first } = o,
        k = a.kick * (1 - (o.steady ?? 0) * 0.1),
        seed = seedOf(a.id),
        still = 1 - ads * 0.45
      string = since > max(0.28, 1.7 / a.rate) ? 0 : string + 1
      since = 0
      // The view climbs, more for the first few and then less, and wanders.
      owedP += k * 0.02 * (1 - ads * 0.3) * (string < 5 ? 1.15 : 0.7)
      owedY +=
        k *
        0.0125 *
        (1 - ads * 0.3) *
        (sin(string * 0.62 + seed) * min(1, string / 3) +
          (random() - 0.5) * 0.7)
      back.v += (2.4 + k * 4.6) * (0.55 + 0.45 * still)
      up.v += (0.5 + k * 1.7) * still
      pitch.v += (1.6 + k * 5.4) * still
      side.v += (random() - 0.5) * (0.4 + k * 1.3) * still
      roll.v += (random() < 0.5 ? -1 : 1) * (0.8 + k * 3.2) * still
      zoom.v += min(70, 14 + k * 46)
      heat = min(1.6, heat + 0.1 + k * 0.22)
      // Slow ones have to be worked again before the next.
      pumps = a.rate < 1.9 && a.kind !== "cone"
      if (pumps) pump = 0
      flash.t = 0.055 + k * 0.02
      flash.x = muzzle[0]
      flash.y = muzzle[1]
      flash.z = muzzle[2]
      flash.d = [...dir]
      flash.ink = a.ink
      flash.size = (first ? 0.55 : 1) * (0.5 + min(1.1, k) * 0.7)
      flash.a = random() * 6
      const s = first ? 0.42 : 1
      for (let i = 0; i < 2 + k * 6; i++)
        bit(
          ...muzzle,
          dir[0] * (4 + random() * 9) + (random() - 0.5) * 3,
          dir[1] * 8 + (random() - 0.4) * 3,
          dir[2] * (4 + random() * 9) + (random() - 0.5) * 3,
          0.08 + random() * 0.12,
          (0.06 + random() * 0.06) * s,
          i % 2 ? a.ink : 0xffffff,
          4,
        )
      if (a.kind !== "ray" && a.kind !== "rocket" && a.kind !== "arc") return
      const c = pumps ? 0.26 : 0,
        go = () => {
          if (casings.length > 26) casings.shift()
          const x = muzzle[0] - dir[0] * (first ? 0.62 : 0.8),
            y = muzzle[1] - dir[1] * 0.6 + 0.04,
            z = muzzle[2] - dir[2] * (first ? 0.62 : 0.8),
            v = 1.9 + random() * 1.3
          casings.push({
            x,
            y,
            z,
            vx: -cos(yaw) * v + dir[0] * 0.5,
            vy: 2.2 + random() * 1.2,
            vz: sin(yaw) * v + dir[2] * 0.5,
            t: -c,
            size: (first ? 0.028 : 0.07) * (1 + min(1, k) * 0.7),
            ink: a.many ? 0xff6a8a : 0xffc53a,
            floor: w.floor(x, z, y),
            hops: 0,
          })
        }
      go()
    },
    // Something quick from here to there. A beam stays a moment; everything else
    // is a streak that takes a little time to arrive.
    trace(from: V3, to: V3, a: Arm, hit: Landed, mine = true) {
      const dx = to[0] - from[0],
        dy = to[1] - from[1],
        dz = to[2] - from[2],
        long = hypot(dx, dy, dz)
      if (!(long > 0.05)) return
      if (a.through || a.ramp || a.kind === "chain") {
        const full = a.ramp ? 0.07 : 0.34
        if (beams.length < 40)
          beams.push({
            a: [...from],
            b: [...to],
            ink: a.ink,
            t: full,
            full,
            wide: a.ramp ? 0.1 : 0.16,
          })
        if (hit !== "air")
          land({
            a: [...from],
            d: [dx / long, dy / long, dz / long],
            long,
            at: 0,
            fast: 1,
            tail: 0,
            ink: a.ink,
            size: 0,
            hit,
            hard: a.ramp ? 0 : 1,
          })
        return
      }
      if (bullets.length > 70) return
      bullets.push({
        a: [...from],
        d: [dx / long, dy / long, dz / long],
        long,
        at: mine ? 1.2 : 0,
        fast: mine ? 300 : 190,
        tail: a.many ? 2.6 : 4.2,
        ink: a.ink,
        size: a.many ? 0.065 : 0.085 + a.kick * 0.03,
        hit,
        hard: min(1, a.kick),
      })
    },
    // Whether something just went past somebody's ear.
    near(from: V3, to: V3, ear: V3) {
      const dx = to[0] - from[0],
        dy = to[1] - from[1],
        dz = to[2] - from[2],
        l = hypot(dx, dy, dz) || 1,
        t =
          ((ear[0] - from[0]) * dx +
            (ear[1] - from[1]) * dy +
            (ear[2] - from[2]) * dz) /
          l
      if (t < 3 || t > l + 1 || clock - whizzed < 0.16) return false
      if (
        hypot(
          from[0] + (dx / l) * t - ear[0],
          from[1] + (dy / l) * t - ear[1],
          from[2] + (dz / l) * t - ear[2],
        ) > 1.7
      )
        return false
      whizzed = clock
      w.sfx("whiz")
      roll.v += (random() - 0.5) * 3
      return true
    },
    bump(v: number) {
      drop.v -= v
    },
    // How much the view climbs and wanders this frame. It is paid out over a few
    // of them rather than jumping.
    owe(dt: number): [number, number] {
      const k = 1 - exp(-dt * 34),
        p = owedP * k,
        y = owedY * k
      owedP -= p
      owedY -= y
      return [p, y]
    },
    // Where the blaster sits, on top of wherever the game holds it.
    hold(dt: number, h: Handled) {
      clock += dt
      since += dt
      pump += dt
      heat = max(0, heat - dt * 0.55)
      const free = 1 - h.ads * 0.82,
        walk = h.air ? 0 : min(1, h.pace / 6)
      swayX.step(dt, max(-0.11, min(0.11, h.turn * 1.7)))
      swayY.step(dt, max(-0.09, min(0.09, h.tip * 1.7)))
      back.step(dt)
      up.step(dt)
      side.step(dt)
      roll.step(dt)
      pitch.step(dt)
      zoom.step(dt)
      drop.step(dt, h.air ? max(-0.09, min(0.09, -h.vy * 0.011)) : 0)
      // Tucked in, to run.
      run_.step(dt, h.run && h.load < 0 && since > 0.25 ? 1 : 0)
      // A reload has beats: over on its side, out, in, and shut with a slap.
      const l = h.load
      let rx = 0,
        rr = 0,
        ry = 0
      if (l >= 0) {
        const dip = sin(min(1, l) * PI)
        ry = dip * 0.24 + (l > 0.2 && l < 0.7 ? 0.05 * sin(l * 40) * dip : 0)
        rr = -0.75 * min(1, dip * 1.5)
        rx = 0.42 * dip
        if (was < 0.78 && l >= 0.78) {
          up.v += 1.6
          pitch.v += 2.6
          roll.v += 3
        }
      }
      was = l
      // And a pump has two: back, and home.
      let px = 0
      if (pumps && pump < 0.5) {
        const k = pump / 0.5
        px = sin(k * PI) * 0.5
        if (pump - dt < 0.2 && pump >= 0.2) {
          w.sfx("rack")
          back.v += 1.3
        }
      }
      const breath = sin(clock * 1.5),
        r = max(0, run_.x),
        shake = h.ads * 0.0012
      return {
        right:
          (cos(h.beat / 2) * walk * (0.017 + r * 0.03) - swayX.x) * free +
          side.x * 0.06 * free +
          breath * 0.002 * free -
          r * 0.12,
        low:
          (swayY.x * 0.85 +
            abs(sin(h.beat / 2)) * walk * (0.014 + r * 0.02) +
            sin(clock * 1.05) * 0.003) *
            free +
          drop.x * free +
          ry +
          h.swap * 1.1 -
          up.x * 0.035 * free +
          px * 0.05 +
          r * 0.1 +
          sin(clock * 2.3) * shake,
        ahead:
          -min(0.3, max(0, back.x) * 0.95) * (0.45 + 0.55 * free) - px * 0.07,
        yaw: swayX.x * 1.25 * free + side.x * 0.12 * free + r * 0.62,
        pitch:
          -pitch.x * 0.5 * (0.25 + 0.75 * free) +
          rx -
          swayY.x * free +
          r * 0.28 +
          h.swap * 1.6 +
          px * 0.1,
        roll:
          (h.tilt * 0.5 + swayX.x * 0.9 + sin(h.beat / 2) * walk * 0.02) *
            free +
          roll.x * 0.07 * free +
          rr +
          px * 0.28 +
          h.swap * 0.8,
        // Third person only wants the big parts of it.
        push: max(0, back.x),
        lift: pitch.x * 0.35,
        zoom: min(5, zoom.x),
      }
    },
    // Where the hands go: on the blaster, except the front one while it is busy
    // with a reload or a pump.
    grip(
      on: boolean,
      x = 0,
      y = 0,
      z = 0,
      yaw = 0,
      tip = 0,
      roll = 0,
      size = 1,
    ) {
      if (!hands.length) return
      if (on !== handsOn) hands.forEach((h) => h.show(on))
      handsOn = on
      if (!on) return
      hands[0].at(x, y, z, yaw, tip, roll, size)
      const l = was >= 0 ? sin(min(1, max(0, was)) * PI) : 0,
        tug = was >= 0 ? abs(sin(was * PI * 3)) * l : 0,
        p = pumps && pump < 0.5 ? sin((pump / 0.5) * PI) * 0.13 : 0,
        b = -(0.05 * l + p)
      hands[1].at(
        x + sin(yaw) * b,
        y - tug * 0.2,
        z + cos(yaw) * b,
        yaw + l * 0.25,
        tip + tug * 0.3,
        roll,
        size,
      )
    },
    drop() {
      hands.forEach((h) => h.drop())
    },
    // Something going off: a bright middle, a ring along the ground, and smoke
    // that hangs about after.
    boom(x: number, y: number, z: number, wide: number, ink: number) {
      const n = min(46, 14 + floor(wide * 6))
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2,
          v = wide * (2.6 + random() * 0.8)
        bit(
          x,
          y + 0.25,
          z,
          cos(a) * v,
          0.4,
          sin(a) * v,
          0.22 + random() * 0.1,
          0.24,
          i % 3 ? 0xfff1c0 : ink,
          1,
        )
      }
      for (let i = 0; i < n; i++) {
        const a = random() * PI * 2,
          u = random(),
          v = wide * (0.8 + random() * 1.8)
        bit(
          x,
          y + 0.4,
          z,
          cos(a) * v * (1 - u * 0.5),
          v * (0.4 + u),
          sin(a) * v * (1 - u * 0.5),
          0.3 + random() * 0.5,
          0.14 + random() * 0.24,
          i % 4 === 0 ? 0xffffff : i % 2 ? ink : 0xffb03c,
          11,
        )
      }
      for (let i = 0; i < 7 + wide * 3; i++) {
        const a = random() * PI * 2,
          v = wide * 0.35 * random()
        bit(
          x + cos(a) * v,
          y + 0.4 + random() * wide * 0.3,
          z + sin(a) * v,
          cos(a) * v,
          0.8 + random() * 1.2,
          sin(a) * v,
          0.9 + random() * 0.9,
          0.26 + random() * 0.34,
          [0x9a93b0, 0x7a7394, 0xbdb5cc][i % 3],
          -0.7,
          0,
        )
      }
    },
    // A trail behind something slow enough to watch.
    tail(x: number, y: number, z: number, ink: number, smoke = false) {
      bit(
        x,
        y,
        z,
        (random() - 0.5) * 0.7,
        random() * 0.5,
        (random() - 0.5) * 0.7,
        smoke ? 0.6 : 0.26,
        smoke ? 0.2 : 0.17,
        smoke ? 0xa89fb8 : ink,
        -0.4,
        smoke ? 0 : 1,
      )
    },
    draw(dt: number, dot: Dot, eye: V3, muzzle?: V3) {
      // Hot barrels smoke, once it goes quiet.
      if (muzzle) {
        if (heat > 0.7 && since > 0.12 && random() < dt * 11 * heat)
          bit(
            ...muzzle,
            (random() - 0.5) * 0.12,
            0.5 + random() * 0.3,
            (random() - 0.5) * 0.12,
            0.7 + random() * 0.5,
            0.014 + random() * 0.016,
            0x9a90ae,
            -0.3,
            0,
          )
      }
      if (flash.t > 0) {
        flash.t -= dt
        // A star with a bright middle, turned a little differently every time.
        const [dx, dy, dz] = flash.d,
          l = hypot(dx, dz) || 1,
          x = muzzle?.[0] ?? flash.x,
          y = muzzle?.[1] ?? flash.y,
          z = muzzle?.[2] ?? flash.z,
          s = flash.size
        dot(x + dx * 0.05, y + dy * 0.05, z + dz * 0.05, 0.16 * s, 0xffffff)
        for (let i = 0; i < 5; i++) {
          const a = flash.a + (i / 5) * PI * 2
          for (let k = 1; k < 3; k++) {
            const r = k * 0.075 * s,
              q = cos(a) * r,
              v = sin(a) * r
            dot(
              x + (-dz / l) * q + dx * 0.04 * k,
              y + v,
              z + (dx / l) * q + dz * 0.04 * k,
              (0.1 - k * 0.025) * s,
              k > 1 ? flash.ink : 0xfff1c0,
            )
          }
        }
        for (let k = 1; k < 5; k++)
          dot(
            x + dx * k * 0.11 * s,
            y + dy * k * 0.11 * s,
            z + dz * k * 0.11 * s,
            (0.13 - k * 0.022) * s,
            k > 2 ? flash.ink : 0xfff1c0,
          )
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i]
        b.at += b.fast * dt
        if (b.at >= b.long && b.hit !== "air") {
          land(b)
          b.hit = "air"
        }
        if (b.at - b.tail > b.long) {
          bullets[i] = bullets[bullets.length - 1]
          bullets.pop()
          continue
        }
        const n = 7
        for (let k = 0; k < n; k++) {
          const at = b.at - (k / n) * b.tail
          if (at < 0 || at > b.long) continue
          const x = b.a[0] + b.d[0] * at,
            y = b.a[1] + b.d[1] * at,
            z = b.a[2] + b.d[2] * at,
            away = hypot(x - eye[0], y - eye[1], z - eye[2])
          dot(
            x,
            y,
            z,
            (b.size + away * 0.0015) * (1 - k / n) * min(1, 0.25 + away * 0.1),
            k < 2 ? 0xffffff : b.ink,
          )
        }
      }
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i]
        b.t -= dt
        if (b.t <= 0) {
          beams[i] = beams[beams.length - 1]
          beams.pop()
          continue
        }
        const f = b.t / b.full,
          dx = b.b[0] - b.a[0],
          dy = b.b[1] - b.a[1],
          dz = b.b[2] - b.a[2],
          long = hypot(dx, dy, dz),
          l = hypot(dx, dz) || 1,
          n = min(46, Math.ceil(long / 0.8))
        for (let k = 0; k < n; k++) {
          const q = (k + 0.5) / n,
            // It unwinds as it goes.
            a = k * 0.9 + clock * 9,
            r = b.wide * (1 - f) * 2.4 + 0.02
          dot(
            b.a[0] + dx * q + (-dz / l) * cos(a) * r,
            b.a[1] + dy * q + sin(a) * r,
            b.a[2] + dz * q + (dx / l) * cos(a) * r,
            b.wide * f,
            k % 3 ? b.ink : 0xffffff,
          )
        }
      }
      for (let i = casings.length - 1; i >= 0; i--) {
        const c = casings[i]
        c.t += dt
        if (c.t < 0) continue
        if (c.t > 2.2) {
          casings.splice(i, 1)
          continue
        }
        if (c.hops < 3) {
          c.vy -= 13 * dt
          c.x += c.vx * dt
          c.y += c.vy * dt
          c.z += c.vz * dt
          if (c.y < c.floor + 0.04) {
            c.y = c.floor + 0.04
            c.vy = abs(c.vy) * 0.42
            c.vx *= 0.55
            c.vz *= 0.55
            if (!c.hops && random() < 0.35) w.sfx("shell")
            c.hops++
          }
        }
        const s = c.size * min(1, (2.2 - c.t) * 3),
          a = c.t * 21,
          o = c.hops < 3 ? s * 0.7 : s * 0.7
        // Long and thin, and turning over.
        dot(c.x + cos(a) * o, c.y + sin(a) * o, c.z, s, c.ink, 0.5)
        dot(c.x - cos(a) * o, c.y - sin(a) * o, c.z, s, 0xd8903a, 0.2)
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        b[6] -= dt
        if (b[6] <= 0) {
          bits[i] = bits[bits.length - 1]
          bits.pop()
          continue
        }
        b[4] -= b[10] * dt
        if (b[10] <= 0) {
          const e = exp(-dt * 2)
          b[3] *= e
          b[5] *= e
        }
        b[0] += b[3] * dt
        b[1] += b[4] * dt
        b[2] += b[5] * dt
        const f = b[6] / b[7]
        // Smoke spreads. Sparks only go out.
        dot(
          b[0],
          b[1],
          b[2],
          b[8] * (b[10] < 0 ? sqrt(f) * (2 - f) : min(1, f * 2)),
          b[9],
          b[11],
        )
      }
      for (let i = marks.length - 1; i >= 0; i--) {
        const m = marks[i]
        m.t += dt
        if (m.t > 9) {
          marks.splice(i, 1)
          continue
        }
        if (hypot(m.x - eye[0], m.z - eye[2]) > 60) continue
        dot(m.x, m.y, m.z, m.size * min(1, 9 - m.t), 0x1a1433, 0)
        if (m.t < 0.5) dot(m.x, m.y, m.z, m.size * 0.6, 0xff9a4a)
      }
    },
  }
}
