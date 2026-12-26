import type { Bit, Figure, Limb } from "./engine"
import { footing, openSpot, unstick, walk, type Feet } from "./feet"
import { outfit, person, stance, turned } from "./figures"
import { guard as keeper } from "./guard"
import {
  aim,
  any,
  bag,
  clamp,
  dust,
  ease,
  frame,
  posed,
  wrap,
  type Field,
  type P2,
} from "./play"
import { loadTops, tallAt, type Tops } from "./tops"
import type { Ground } from "./walk"

// What the games played on foot (or on a couch, or a plow) out in the city have in
// common: somebody who runs, jumps and bumps into things, a camera behind them that
// stays out of the walls, people who walk about, lookouts who notice, and a way to
// say "over there". Each game brings its own rules. Copy flamingos.ts for a short one.
const { sin, cos, hypot, atan2, abs, min, max, PI, floor, random } = Math
export type Put = (
  x: number,
  y: number,
  z: number,
  size: number,
  rgb: number,
  glow?: number,
) => void
// The lake counts as floor, for the ones that wait for ice, at this height.
export const ICE = 0.26
export const frozen = (
  g: Ground,
  height: (x: number, z: number) => number,
): Ground => {
  const wet = (x: number, z: number) => height(x, z) < 0.05
  return {
    floor: (x, z, y) => g.floor(x, z, y) ?? (wet(x, z) ? ICE : null),
    low: (x, z) => g.low(x, z) ?? (wet(x, z) ? ICE : null),
    over: (x, z, y) => g.over(x, z, y) ?? (wet(x, z) ? 40 : null),
  }
}
export type Me = Feet & {
  vy: number
  yaw: number
  // How fast, in metres a second, and as something for the legs: 0 to 2.
  go: number
  pace: number
  beat: number
  up: boolean
  stun: number
  duck: number
}
// What a bot in scripts/sports can see of the game that's on.
export const probe: {
  me: Me | null
  to: { x: number; z: number } | null
  yaw: number
  bad: { x: number; z: number }[]
  n: number
} = {
  me: null,
  to: null,
  yaw: 0,
  bad: [],
  n: 0,
}
export type Opts = {
  at: P2
  yaw?: number
  // Metres a second at a jog, and with Shift or the stick right over.
  run?: number
  sprint?: number
  // How far back the camera is, how high, and how wide.
  far?: number
  up?: number
  fov?: number
  body?: Limb[] | null
  size?: number
  // How fat they are, for getting through doors.
  wide?: number
  // No further than this from where they started.
  leash?: number
  // Anything in the way that isn't in the city.
  solid?(x: number, z: number): boolean
  ground?: Ground
  // Indoors, with the camera high and leaning over.
  room?: boolean
  jump?: number
}
export function romp(w: Field, o: Opts) {
  const { engine: e, hands: k } = w,
    g = o.ground ?? w.ground,
    kit = bag(e),
    f = frame(o.fov ?? 58),
    bits = kit.keep(dust(e, 220, 420)),
    self = o.body === null ? null : kit.figure(o.body ?? w.body),
    p = posed(o.size ?? 0.78),
    safe = keeper(e),
    run = o.run ?? 6.2,
    wide = o.wide ?? 0.28,
    start = openSpot(g, o.at[0], o.at[1]) ?? [
      o.at[0],
      g.low(o.at[0], o.at[1]) ?? e.foot(o.at[0], o.at[1]),
      o.at[1],
    ],
    me: Me = {
      x: start[0],
      y: start[1],
      z: start[2],
      safe: [],
      jam: 0,
      vy: 0,
      yaw: o.yaw ?? 0,
      go: 0,
      pace: 0,
      beat: 0,
      up: false,
      stun: 0,
      duck: 0,
    }
  let tops: Tops | null = null,
    cam = o.yaw ?? 0,
    tilt = 0,
    still = 9,
    wind = 1,
    shake = 0
  loadTops()
    .then((t) => (tops = t))
    .catch(() => {})
  probe.me = me
  probe.to = null
  probe.bad = []
  probe.n = 0
  const at = (x: number, z: number, y = me.y) => footing(g, x, z, y, wide),
    ok = (x: number, z: number) =>
      at(x, z) !== null &&
      !o.solid?.(x, z) &&
      (!o.leash || hypot(x - start[0], z - start[2]) < o.leash)
  const r = {
    kit,
    f,
    bits,
    me,
    start,
    ground: g,
    get cam() {
      return cam
    },
    set cam(v: number) {
      cam = v
    },
    // Breath left for sprinting, 0 to 1.
    get wind() {
      return wind
    },
    ok,
    jolt: (v: number) => (shake = max(shake, v)),
    far: (x: number, z: number) => hypot(x - me.x, z - me.z),
    // Somewhere they can really get to and stand.
    open: (x: number, z: number, far = 14) => openSpot(g, x, z, undefined, far),
    // Scattered about, no two too close, all of it reachable.
    strew(n: number, [x, z]: P2, far: number, gap = 5, near = 0) {
      const out: [number, number, number][] = []
      for (let i = 0; i < n * 14 && out.length < n; i++) {
        const a = random() * PI * 2,
          d = near + Math.sqrt(random()) * (far - near),
          s = openSpot(g, x + sin(a) * d, z + cos(a) * d, undefined, 4)
        if (!s || out.some((q) => hypot(q[0] - s[0], q[2] - s[2]) < gap))
          continue
        if (o.solid?.(s[0], s[2])) continue
        if (o.leash && hypot(s[0] - start[0], s[2] - start[2]) > o.leash - 2)
          continue
        out.push(s)
      }
      return out
    },
    // Whether anything stands between two spots at eye height.
    sees(
      ax: number,
      az: number,
      ay: number,
      bx: number,
      bz: number,
      by: number,
    ) {
      const d = hypot(bx - ax, bz - az),
        n = Math.ceil(d / 0.9)
      for (let i = 1; i < n; i++) {
        const t = i / n,
          x = ax + (bx - ax) * t,
          z = az + (bz - az) * t,
          y = ay + (by - ay) * t + 1.2
        if (o.solid?.(x, z)) return false
        const h = g.low(x, z)
        if (
          o.room
            ? h === null
            : e.height(x, z) > y || e.height(x, z) + tallAt(x, z) > y + 0.5
        )
          return false
      }
      return true
    },
    knock(x: number, z: number, v = 5) {
      const a = atan2(me.x - x, me.z - z)
      me.stun = 0.6
      me.vy = 3
      me.up = true
      shake = 0.5
      walk(ok, me, sin(a), cos(a), v * 0.18)
    },
    // One frame of somebody on foot. `slow` is a share of their usual pace.
    step(dt: number, time: number, slow = 1, frozen_ = false) {
      still += dt
      if (abs(k.dx) + abs(k.dy) > 0.0005) still = 0
      me.stun = max(0, me.stun - dt)
      const can = !frozen_ && me.stun <= 0,
        lean = can ? min(1, hypot(k.x, k.y)) : 0
      cam = wrap(cam - k.dx * 2.4)
      tilt = clamp(tilt - k.dy * 1.2, -0.35, 0.7)
      // Going round a corner brings the picture round too.
      if (can && still > 0.7) cam = wrap(cam - k.x * lean * 1.75 * dt)
      const quick = can && !!o.sprint && k.fast && wind > 0.02 && lean > 0.3
      wind = clamp(wind + (quick ? -dt / 4.5 : dt / 6))
      const want = lean * (quick ? (o.sprint ?? run) : run) * slow
      me.go = ease(me.go, want, want > me.go ? 9 : 12, dt)
      if (lean > 0.05) {
        // Up is away from the camera.
        const dir = cam + atan2(-k.x, k.y)
        me.yaw = turned(me.yaw, dir, 1 - Math.exp(-dt * 13))
      }
      if (me.go > 0.15) {
        const ax = sin(me.yaw),
          az = cos(me.yaw),
          ox = me.x,
          oz = me.z
        walk(ok, me, ax, az, me.go * dt)
        const went = hypot(me.x - ox, me.z - oz)
        unstick(ok, me, lean > 0.3, went, dt)
        me.beat += went * 2.1
      }
      const h = at(me.x, me.z) ?? g.floor(me.x, me.z, me.y + 0.6)
      if (o.jump !== 0 && can && k.hits && !me.up && !f.main) {
        me.vy = o.jump ?? 6.6
        me.up = true
        w.sound("dash")
      }
      if (h !== null) {
        if (me.up || me.y > h + 0.35) {
          me.up = true
          me.vy -= 19 * dt
          me.y += me.vy * dt
          if (me.y <= h && me.vy <= 0) {
            me.y = h
            me.vy = 0
            me.up = false
          }
        } else me.y = ease(me.y, h, 18, dt)
      }
      me.pace = ease(me.pace, me.go < 0.3 ? 0 : 0.5 + me.go / 6, 12, dt)
      r.draw(time)
      r.look(dt)
    },
    draw(time: number, more?: Partial<Parameters<Figure["pose"]>[0]>) {
      if (!self) return
      p.x = me.x
      p.y = me.y + abs(cos(me.beat)) * min(0.1, me.pace * 0.06)
      p.z = me.z
      p.yaw = me.yaw
      p.floor = me.y
      p.pitch = me.stun > 0 ? -me.stun * 1.4 : min(0.2, me.pace * 0.07)
      p.roll = 0
      Object.assign(
        p,
        stance(
          { beat: me.beat, pace: me.pace, air: me.up ? 0.8 : 0, duck: me.duck },
          time,
        ),
        more,
      )
      p.flex ??= -1
      self.pose(p)
    },
    look(dt: number, far = o.far ?? 6.4, up = o.up ?? 3.3, ahead = 1.2) {
      const s = sin(cam),
        c = cos(cam),
        ty = me.y + 1.5
      shake = max(0, shake - dt * 1.6)
      const j = shake * 0.25,
        flat = far * cos(tilt * 0.7)
      let eye: [number, number, number] = [
        me.x - s * flat + any(-j, j),
        me.y + up + tilt * far * 0.8 + any(-j, j),
        me.z - c * flat + any(-j, j),
      ]
      if (!o.room && dt > 0) eye = safe(dt, tops, eye, [me.x, ty, me.z])
      aim(
        f,
        eye[0],
        eye[1],
        eye[2],
        me.x + s * ahead,
        ty,
        me.z + c * ahead,
        dt > 0 ? 1 - Math.exp(-dt * 11) : 1,
      )
      f.room = !!o.room
      probe.yaw = cam
    },
    show: (on: boolean) => self?.show(on),
    // A light standing over somewhere, and a mark at their feet that points to it.
    point(
      put: Put,
      x: number,
      z: number,
      y: number,
      time: number,
      ink: number,
    ) {
      probe.to = { x, z }
      const d = r.far(x, z)
      for (let i = 0; i < 9; i++) {
        const u = (i / 9 + time * 0.25) % 1
        put(
          x + sin(i * 2.4) * 0.12,
          y + 2.6 + u * 9,
          z + cos(i * 2.4) * 0.12,
          0.34 * (1 - u) + 0.06,
          ink,
          1,
        )
      }
      if (d < 5) return
      const a = atan2(x - me.x, z - me.z)
      for (let i = 0; i < 5; i++) {
        const u = i - 2,
          b = 1.9 - abs(u) * 0.24
        put(
          me.x + sin(a) * b - cos(a) * u * 0.21,
          me.y + 0.14,
          me.z + cos(a) * b + sin(a) * u * 0.21,
          0.17,
          ink,
          1,
        )
      }
    },
    ring(
      put: Put,
      x: number,
      z: number,
      y: number,
      rad: number,
      ink: number,
      time = 0,
      n = 20,
    ) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + time
        put(x + sin(a) * rad, y + 0.1, z + cos(a) * rad, 0.14, ink, 1)
      }
    },
    drop() {
      kit.drop()
      probe.me = null
    },
  }
  r.look(0)
  return r
}
export type Romp = ReturnType<typeof romp>

// ------------------------------------------------------------------ everybody else
export type Npc = {
  x: number
  y: number
  z: number
  yaw: number
  body: Figure
  beat: number
  pace: number
  to: P2 | null
  wait: number
  seed: number
  // For a game to use as it likes.
  mood: string
  n: number
}
export type Doing = Parameters<typeof stance>[0]
export function folk(
  r: Romp,
  n: number,
  spots: [number, number, number][],
  looks?: (i: number) => Limb[],
) {
  const p = posed(0.78)
  const list: Npc[] = spots.slice(0, n).map((s, i) => {
    const seed = floor(random() * 9000)
    return {
      x: s[0],
      y: s[1],
      z: s[2],
      yaw: random() * 6.28,
      body: r.kit.figure(looks ? looks(i) : person(outfit(seed))),
      beat: random() * 6,
      pace: 0,
      to: null,
      wait: any(0, 3),
      seed,
      mood: "",
      n: 0,
    }
  })
  const can = (q: Npc) => (x: number, z: number) =>
    footing(r.ground, x, z, q.y) !== null
  return {
    list,
    // Walks one toward a spot. Says whether it got there.
    go(q: Npc, x: number, z: number, speed: number, dt: number, close = 0.5) {
      const d = hypot(x - q.x, z - q.z)
      if (d < close) {
        q.pace = ease(q.pace, 0, 10, dt)
        return true
      }
      q.yaw = turned(q.yaw, atan2(x - q.x, z - q.z), 1 - Math.exp(-dt * 8))
      const ox = q.x,
        oz = q.z,
        feet = q as unknown as Feet
      walk(can(q), feet, (x - q.x) / d, (z - q.z) / d, min(d, speed * dt))
      const went = hypot(q.x - ox, q.z - oz)
      q.beat += went * 2.1
      q.pace = ease(q.pace, 0.5 + speed / 6, 10, dt)
      const h = r.ground.floor(q.x, q.z, q.y + 0.4)
      if (h !== null) q.y = ease(q.y, h, 14, dt)
      return went < speed * dt * 0.15 && dt > 0 ? (q.n++, false) : false
    },
    // Ambles about near where it started, or stands and looks.
    amble(q: Npc, dt: number, home: P2, far: number, speed = 1.3) {
      if (!q.to) {
        q.pace = ease(q.pace, 0, 8, dt)
        if ((q.wait -= dt) > 0) return
        const s = openSpot(
          r.ground,
          home[0] + any(-far, far),
          home[1] + any(-far, far),
          undefined,
          3,
        )
        q.to = s ? [s[0], s[2]] : null
        q.wait = any(4, 9)
        return
      }
      if (this.go(q, q.to[0], q.to[1], speed, dt) || (q.wait -= dt) < 0) {
        q.to = null
        q.wait = any(1, 5)
      }
    },
    draw(
      q: Npc,
      time: number,
      act: Partial<Doing> = {},
      more?: Partial<Parameters<Figure["pose"]>[0]>,
    ) {
      p.x = q.x
      p.y = q.y + abs(cos(q.beat)) * min(0.1, q.pace * 0.06)
      p.z = q.z
      p.yaw = q.yaw
      p.floor = q.y
      p.size = 0.78
      p.pitch = min(0.2, q.pace * 0.07)
      p.roll = 0
      Object.assign(
        p,
        stance({ beat: q.beat, pace: q.pace, ...act }, time + q.seed),
        more,
      )
      p.flex ??= -1
      q.body.pose(p)
    },
  }
}
// Somebody whose job is to notice: which way they face, how far and how wide they
// see, and how sure they are by now that there's somebody there, 0 to 1.
export function notice(
  r: Romp,
  q: Npc,
  dt: number,
  far: number,
  half: number,
  hidden = 1,
): number {
  const { me } = r,
    d = r.far(q.x, q.z),
    off = abs(wrap(atan2(me.x - q.x, me.z - q.z) - q.yaw)),
    reach = far * hidden,
    in_ = (d < reach && off < half) || d < 1.5 * hidden
  if (in_ && r.sees(q.x, q.z, q.y, me.x, me.z, me.y))
    return min(1, q.n + dt * (0.5 + 2.6 * (1 - d / max(1, reach))))
  return q.n < 0 ? min(0, q.n + dt) : max(0, q.n - dt * 0.45)
}
// Their view, laid out on the ground so it can be walked around.
export function beam(
  r: Romp,
  put: Put,
  q: Npc,
  far: number,
  half: number,
  ink: number,
) {
  if (r.far(q.x, q.z) > 46) return
  for (let i = 1; i <= 7; i++) {
    const d = (i / 7) * far
    if (r.ground.low(q.x + sin(q.yaw) * d, q.z + cos(q.yaw) * d) === null)
      return
    for (let j = -2; j <= 2; j++) {
      const a = q.yaw + (j / 2) * half,
        x = q.x + sin(a) * d,
        z = q.z + cos(a) * d,
        h = r.ground.floor(x, z, q.y + 0.5)
      if (h !== null) put(x, h + 0.08, z, 0.1 + d * 0.012, ink, 0.9)
    }
  }
}
export const lit = (n: number) =>
  n > 0.66 ? 0xff4a3a : n > 0.15 ? 0xffb03a : 0xfff0b0

// ---------------------------------------------------------------------- on wheels
export type Rig = {
  x: number
  y: number
  z: number
  yaw: number
  v: number
  // Sliding sideways, metres a second.
  slip: number
  pitch: number
  roll: number
}
// Something with a front: gas and brake up and down, and a wheel side to side.
export function drive(
  r: Romp,
  c: Rig,
  dt: number,
  o: {
    top: number
    gas: number
    turn: number
    grip?: number
    drag?: number
    long?: number
    wide?: number
    solid?(x: number, z: number): boolean
    hold?: boolean
  },
  k: { x: number; y: number },
) {
  const long = o.long ?? 1.6,
    wide = o.wide ?? 0.8,
    grip = o.grip ?? 9,
    gas = o.hold ? 0 : k.y
  c.v += gas * o.gas * dt * (gas < 0 && c.v > 0 ? 1.8 : 1)
  c.v -= c.v * (o.drag ?? 0.35) * dt * (abs(gas) < 0.1 ? 2 : 1)
  c.v = clamp(c.v, -o.top * 0.35, o.top)
  const was = c.yaw,
    bite = clamp(abs(c.v) / 5) * (c.v < 0 ? -1 : 1)
  c.yaw = wrap(c.yaw - (o.hold ? 0 : k.x) * o.turn * bite * dt)
  // What it was doing keeps going the way it was going.
  c.slip += c.v * sin(c.yaw - was)
  c.slip -= c.slip * (1 - Math.exp(-grip * dt))
  const fx = sin(c.yaw),
    fz = cos(c.yaw),
    // How many of its corners would be somewhere they shouldn't.
    foul = (x: number, z: number, yaw = c.yaw) => {
      const sx = sin(yaw),
        sz = cos(yaw)
      let n = 0
      for (const [a, b] of [
        [long, wide],
        [long, -wide],
        [-long, wide],
        [-long, -wide],
        [0, 0],
      ]) {
        const u = x + sx * a - sz * b,
          v = z + sz * a + sx * b,
          // A hill comes up to meet the nose of anything long.
          up = abs(a) * 0.5,
          h = r.ground.floor(u, v, c.y + 0.4 + up)
        if (h === null || h - c.y > 0.7 + up || o.solid?.(u, v)) n += a ? 1 : 9
      }
      return n
    },
    // Already in something? Then anywhere no worse will do.
    now = foul(c.x, c.z),
    clear = (x: number, z: number) => {
      const n = foul(x, z)
      return !n || (now > 0 && n <= now)
    },
    dx = (fx * c.v - fz * c.slip) * dt,
    dz = (fz * c.v + fx * c.slip) * dt
  let hit = 0
  if (clear(c.x + dx, c.z + dz)) {
    c.x += dx
    c.z += dz
  } else {
    // Caught at an angle, the wall turns it along itself.
    const step = c.v * dt || 0.01,
      side = [0.08, -0.08, 0.2, -0.2, 0.4, -0.4, 0.7, -0.7].find(
        (q) =>
          foul(
            c.x + sin(c.yaw + q) * step,
            c.z + cos(c.yaw + q) * step,
            c.yaw + q,
          ) <= now,
      )
    if (side !== undefined) {
      hit = abs(c.v) * sin(abs(side))
      c.yaw = wrap(c.yaw + side * min(1, dt * 14))
      c.x += sin(c.yaw + side) * step * 0.7
      c.z += cos(c.yaw + side) * step * 0.7
      c.v *= 1 - min(1, abs(side) * 3 * dt)
    } else {
      hit = abs(c.v)
      c.v = -c.v * 0.3
    }
    c.slip = 0
    if (now >= 9) {
      const s = openSpot(r.ground, c.x, c.z, undefined, 8)
      if (s) {
        c.x += (s[0] - c.x) * 0.2
        c.z += (s[2] - c.z) * 0.2
      }
    }
  }
  const y = r.ground.floor(c.x, c.z, c.y + 0.5) ?? c.y,
    a = r.ground.floor(c.x + fx * long, c.z + fz * long, c.y + 0.8) ?? y,
    b = r.ground.floor(c.x - fx * long, c.z - fz * long, c.y + 0.8) ?? y
  c.y = ease(c.y, y, 14, dt)
  c.pitch = ease(c.pitch, -Math.atan2(a - b, long * 2), 9, dt)
  c.roll = ease(c.roll, clamp(c.slip * 0.03, -0.2, 0.2), 9, dt)
  // Everything else that asks where they are is asking about this.
  const { me } = r
  me.x = c.x
  me.y = c.y
  me.z = c.z
  me.yaw = c.yaw
  me.go = abs(c.v)
  r.cam = turned(r.cam, c.yaw, 1 - Math.exp(-dt * 4.5))
  return hit
}
export const paint = (bits: Bit[], from: number, to: number): Bit[] =>
  bits.map((b) =>
    b[6] === from ? (b.map((v, i) => (i === 6 ? to : v)) as unknown as Bit) : b,
  )
// A line on the ground, by how far along it somebody is.
export function route(pts: readonly (readonly [number, number])[]) {
  const at: number[] = [0]
  for (let i = 1; i < pts.length; i++)
    at.push(
      at[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
    )
  const long = at[at.length - 1]
  const find = (s: number) => {
    let i = 1
    while (i < pts.length - 1 && at[i] < s) i++
    return i
  }
  return {
    long,
    // Where that is, and which way it heads.
    spot(s: number, side = 0): [number, number, number] {
      const i = find(clamp(s, 0, long)),
        [ax, az] = pts[i - 1],
        [bx, bz] = pts[i],
        l = at[i] - at[i - 1] || 1,
        t = clamp((s - at[i - 1]) / l),
        dx = (bx - ax) / l,
        dz = (bz - az) / l
      return [
        ax + (bx - ax) * t - dz * side,
        az + (bz - az) * t + dx * side,
        atan2(dx, dz),
      ]
    },
    // How far along the nearest bit is, looking near where they were last.
    near(x: number, z: number, was = 0, look = 60) {
      let best = was,
        d = 1e9
      for (let s = max(0, was - look); s <= min(long, was + look); s += 2) {
        const [u, v] = this.spot(s),
          q = hypot(u - x, v - z)
        if (q < d) {
          d = q
          best = s
        }
      }
      return [best, d] as const
    },
  }
}
export const rig = (r: Romp, yaw: number): Rig => ({
  x: r.me.x,
  y: r.me.y,
  z: r.me.z,
  yaw,
  v: 0,
  slip: 0,
  pitch: 0,
  roll: 0,
})
