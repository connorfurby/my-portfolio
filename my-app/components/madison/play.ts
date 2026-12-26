import type { Bit, Engine, Figure, Limb, Pose, Prop, Swarm } from "./engine"
import { platform, rigs, type Deck, type Rig } from "./rigs"
import type { SoundName } from "./sound"
import { twisted } from "./twists"
import type { Ground } from "./walk"

// What every sport played out in the city has in common. One of these takes the
// camera for as long as it lasts: it is told what both thumbs are doing, and
// answers with where to look from and what to write on the screen. Roam.tsx
// gives it the controls, and SportHud.tsx draws the rest.
const { sin, cos, min, max, PI, exp, abs, tan, floor, hypot } = Math
export type P2 = [number, number]
export type V3 = [number, number, number]
// Keys, mouse and thumbs, all the same by the time they get here. The counts are
// since the last frame, so a quick tap is never missed between two of them.
export type Hands = {
  // The left thumb, WASD or the arrows: right and up are positive.
  x: number
  y: number
  // The big button, whether it is down, and how many times it went down or up.
  main: boolean
  hits: number
  lets: number
  // The smaller one beside it.
  second: boolean
  hits2: number
  // The left hand's own button, for things done with both.
  hitsL: number
  // How far the picture was dragged, in shares of the screen's height.
  dx: number
  dy: number
  // Which of the row of choices was just asked for, or -1.
  pick: number
  // The one still being held down, or -1.
  held: number
  // Shift, and how many times Q went down, for the games with that much to do.
  fast: boolean
  away: number
  // Width over height.
  aspect: number
}
export const hands = (): Hands => ({
  x: 0,
  y: 0,
  main: false,
  hits: 0,
  lets: 0,
  second: false,
  hits2: 0,
  hitsL: 0,
  dx: 0,
  dy: 0,
  pick: -1,
  held: -1,
  fast: false,
  away: 0,
  aspect: 1.6,
})
// Written over every frame rather than made again.
export type Frame = {
  eye: V3
  look: V3
  fov: number
  roll: number
  // Whether there is a roof overhead.
  room: boolean
  // How bright a lamp they are holding, under the lake.
  torch?: number
  // Leaves the lens alone on an upright screen.
  away?: boolean
  // The big number, and the line under it.
  big: string
  small: string
  // Something that fills, 0 to 1, and where in it is good. Below nought hides it.
  bar: number
  lo: number
  hi: number
  // What the buttons say right now. Nothing hides one.
  main: string
  second: string
  // The score so far, for the ones that could go on for ever. The game is over
  // once it reaches what the level asks for.
  score?: number
  // A row of things to choose from, by number, and which one is on. A choice that
  // can't be made just now has an "x" for a note.
  picks?: { name: string; note?: string; ink?: string }[]
  picked?: number
}
export const frame = (fov = 46): Frame => ({
  eye: [0, 0, 0],
  look: [0, 0, 0],
  fov,
  roll: 0,
  room: false,
  big: "",
  small: "",
  bar: -1,
  lo: 0,
  hi: 0,
  main: "",
  second: "",
})
export type Result = {
  score: number
  text: string
  rows: [string, string][]
  // Where they came up, for the ones that carry straight on afterwards.
  to?: { x: number; z: number; yaw: number }
}
// Where somebody was standing, or floating, when they started.
export type From = {
  x: number
  y: number
  z: number
  yaw: number
  boat: boolean
}
export type Field = {
  engine: Engine
  ground: Ground
  // Whoever is playing, as they are dressed.
  body: Limb[]
  hands: Hands
  // Indoors, where in the building it is played.
  at?: V3
  from?: From
  // Somewhere other than where it is usually played, outdoors, and which way
  // the place runs when that isn't north and south. The game never knows: see
  // askew().
  spot?: P2
  turn?: number
  // For one that only knows its own spot: where that is.
  home?: P2
  // For a place without a court of its own: what to put up, and what on.
  rig?: [Rig, Deck]
  // Usually played indoors, and this time it isn’t: how high its own floor is.
  floor?: number
  // And which of those places it is.
  turf?: string
  sound(s: SoundName): void
  // A word in the middle of the screen.
  shout(text: string, bad?: boolean): void
  // Whether to carry on for as long as they keep winning.
  endless: boolean
  // Once, when it is over. Higher is always better.
  done(r: Result): void
}
export type Sport = {
  frame(dt: number, time: number): Frame
  drop(): void
}
// How the thumbs are laid out: a stick and a button, or a button for each hand.
export type Pads = "stick" | "sides"

// ----------------------------------------------------------------- arithmetic
export const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (a: number, b: number, rate: number, dt: number) =>
  a + (b - a) * (1 - exp(-rate * dt))
export const any = (a: number, b: number) => a + Math.random() * (b - a)
export const one = <T>(a: readonly T[]) => a[floor(Math.random() * a.length)]
export const wrap = (a: number) =>
  ((((a + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
// A bell curve, near enough, one wide.
export const wild = () =>
  (Math.random() + Math.random() + Math.random() - 1.5) * 1.15
export const clock = (s: number) =>
  `${floor(max(0, s) / 60)}:${String(floor(max(0, s)) % 60).padStart(2, "0")}`

// -------------------------------------------------------------------- camera
// How far off half a width of `wide` metres just fits across the screen. Upright
// screens get a longer lens from the engine, so that is allowed for.
export const fit = (wide: number, fov: number, aspect: number) => {
  const f = aspect < 1 ? min(68, fov * 1.55) : fov
  return wide / (tan((f * PI) / 360) * aspect)
}
export function aim(
  f: Frame,
  ex: number,
  ey: number,
  ez: number,
  lx: number,
  ly: number,
  lz: number,
  k = 1,
) {
  const { eye, look } = f
  // The first frame, or a cut.
  if (hypot(eye[0] - ex, eye[2] - ez) > 60) k = 1
  eye[0] += (ex - eye[0]) * k
  eye[1] += (ey - eye[1]) * k
  eye[2] += (ez - eye[2]) * k
  look[0] += (lx - look[0]) * k
  look[1] += (ly - look[1]) * k
  look[2] += (lz - look[2]) * k
}

// --------------------------------------------------------------------- people
// One pose, written over and over.
export const posed = (size = 0.78): Required<Pose> => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
  size,
  swing: [0, 0, 0, 0, 0, 0],
  side: [0, 0, 0, 0, 0, 0],
  frost: 0,
  floor: 0,
  flex: -1,
})
// Standing, walking or flat out: pace is 0, 1 or 2.
export function stride(p: Required<Pose>, beat: number, pace: number, t = 0) {
  const w = min(1.25, pace * 0.75),
    s = sin(beat) * w,
    idle = sin(t * 2) * 0.04 * (1 - min(1, pace)),
    { swing: q, side: o } = p
  q[0] = q[1] = 0
  q[2] = -s * 0.9 + idle
  q[3] = s * 0.9 - idle
  q[4] = s
  q[5] = -s
  o[0] = o[1] = o[4] = o[5] = 0
  o[2] = -0.06 - idle
  o[3] = 0.06 + idle
  p.pitch = min(0.22, pace * 0.08)
  p.roll = 0
}
export const bob = (beat: number, pace: number) =>
  abs(cos(beat)) * min(0.1, pace * 0.06)

// ---------------------------------------------------------------------- props
// Everything one game puts in the world, so that all of it goes again.
export function bag(engine: Engine) {
  const all: { drop(): void }[] = []
  const keep = <T extends { drop(): void }>(v: T) => {
    all.push(v)
    return v
  }
  return {
    make: (bits: Bit[]): Prop => keep(engine.make(bits)),
    figure: (limbs: Limb[]): Figure => keep(engine.figure(limbs)),
    swarm: (n: number): Swarm => keep(engine.swarm(n)),
    keep,
    drop: () => all.splice(0).forEach((v) => v.drop()),
  }
}
// A ball out of boxes: near enough round at this size.
export const round = (r: number, ink: number, seam?: number): Bit[] => {
  const d = r * 2,
    s = d * 0.68
  return [
    [0, -r * 0.7, 0, s, d * 0.7, d, ink, 0.35],
    [0, -r * 0.7, 0, d, d * 0.7, s, ink, 0.35],
    [0, -r, 0, s, d, s, ink, 0.35],
    ...(seam === undefined
      ? []
      : ([
          [0, -r * 0.12, 0, s * 1.02, d * 0.12, d * 1.03, seam, 0.2],
          [0, -r * 0.12, 0, d * 1.03, d * 0.12, s * 1.02, seam, 0.2],
          [0, -r * 1.02, 0, d * 0.12, d * 1.03, s * 1.02, seam, 0.2],
        ] as Bit[])),
  ]
}
// A sign on a post: what is played here, in words. Faces +z.
export function signpost(engine: Engine, name: string, line: string): Prop {
  const sheet = document.createElement("canvas"),
    W = 132,
    H = 58
  sheet.width = W
  sheet.height = H
  const c = sheet.getContext("2d")!
  c.fillStyle = "#17102d"
  c.fillRect(0, 0, W, H)
  c.fillStyle = "#7addd6"
  c.fillRect(3, 3, W - 6, H - 6)
  c.fillStyle = "#0c3f44"
  c.fillRect(5, 5, W - 10, H - 10)
  c.textAlign = "center"
  c.textBaseline = "middle"
  const face =
    getComputedStyle(document.body).getPropertyValue("--font-pixel") ||
    "monospace"
  const fitted = (text: string, size: number, y: number, ink: string) => {
    for (; size > 8; size--) {
      c.font = `${size}px ${face}`
      if (c.measureText(text).width < W - 18) break
    }
    c.fillStyle = ink
    c.fillText(text, W / 2, y)
  }
  fitted(name, 24, 23, "#fff4e0")
  fitted(line, 13, 43, "#7addd6")
  const post = engine.make([
      [-0.9, 0, 0, 0.14, 2.7, 0.1, 0x6a4434],
      [0.9, 0, 0, 0.14, 2.7, 0.1, 0x6a4434],
      [0, 1.36, 0, 2.7, 1.24, 0.1, 0x17102d],
      [0, 2.6, 0, 2.84, 0.1, 0.24, 0x8a5a40],
    ]),
    front = engine.panel(sheet, 2.6, 1.142),
    back = engine.panel(sheet, 2.6, 1.142)
  return {
    at(x, y, z, yaw = 0) {
      post.at(x, y, z, yaw)
      front.at(x + sin(yaw) * 0.09, y + 1.98, z + cos(yaw) * 0.09, yaw)
      back.at(x - sin(yaw) * 0.09, y + 1.98, z - cos(yaw) * 0.09, yaw + PI)
    },
    show(on) {
      post.show(on)
      front.show(on)
      back.show(on)
    },
    drop() {
      post.drop()
      front.drop()
      back.drop()
    },
  }
}
// Dust, splashes, ice and confetti: a fixed number of cubes that each live a
// moment and fall. Anything else can be drawn along with them.
export function dust(engine: Engine, most = 160, room = 0) {
  const cubes = engine.swarm(most + room),
    // x y z, speeds, life left, whole life, size, pull.
    s = new Float32Array(most * 10),
    ink = new Uint32Array(most)
  let live = 0,
    n = 0
  const put = (
    x: number,
    y: number,
    z: number,
    size: number,
    rgb: number,
    glow = 0.3,
  ) => {
    if (n < most + room) cubes.set(n++, x, y, z, size, rgb, glow)
  }
  return {
    add(
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      rgb: number,
      size = 0.12,
      life = 0.7,
      pull = 9,
    ) {
      if (live >= most) return
      const k = live * 10
      s[k] = x
      s[k + 1] = y
      s[k + 2] = z
      s[k + 3] = vx
      s[k + 4] = vy
      s[k + 5] = vz
      s[k + 6] = s[k + 7] = life
      s[k + 8] = size
      s[k + 9] = pull
      ink[live++] = rgb
    },
    draw(dt: number, floor_ = -1e9, more?: (p: typeof put) => void) {
      n = 0
      for (let i = live - 1; i >= 0; i--) {
        const k = i * 10
        s[k + 6] -= dt
        if (s[k + 6] <= 0) {
          live--
          s.copyWithin(k, live * 10, live * 10 + 10)
          ink[i] = ink[live]
          continue
        }
        s[k + 4] -= s[k + 9] * dt
        s[k] += s[k + 3] * dt
        s[k + 1] = max(floor_, s[k + 1] + s[k + 4] * dt)
        s[k + 2] += s[k + 5] * dt
        put(
          s[k],
          s[k + 1],
          s[k + 2],
          s[k + 8] * min(1, (s[k + 6] / s[k + 7]) * 2),
          ink[i],
          0.4,
        )
      }
      more?.(put)
      cubes.draw(n)
    },
    drop: () => cubes.drop(),
  }
}
const bright = [0xc5203a, 0xfff6ec, 0xffd04a, 0x7addd6]
// Paper in the air, for the good ones.
export const cheer = (
  d: ReturnType<typeof dust>,
  x: number,
  y: number,
  z: number,
  n = 40,
) => {
  for (let i = 0; i < n; i++)
    d.add(
      x,
      y,
      z,
      any(-4, 4),
      any(2, 7),
      any(-4, 4),
      bright[i % 4],
      0.14,
      any(0.9, 1.9),
      5,
    )
}

// ----------------------------------------------- somewhere else, or some other way
// Every game is written for one spot, and to run north and south. This is one of
// them stood somewhere else, some other way round, or with one of the twists on:
// whatever it puts in the world is moved on the way out, and whatever it asks about
// the ground is moved on the way in. The game never knows.
export function askew(make: (w: Field) => Sport): (w: Field) => Sport {
  return (w) => {
    const turn = w.turn ?? 0,
      to = w.spot ?? [0, 0],
      from = w.home ?? to,
      heads = twisted("heads"),
      scale = twisted("tiny") ? 0.56 : twisted("giant") ? 1.7 : 1,
      quake = twisted("quake"),
      box_ = twisted("box")
    if (!turn && !w.home && !w.rig && !heads && scale === 1 && !quake && !box_)
      return make(w)
    const c = cos(turn),
      s = sin(turn),
      [A, B] = from,
      [TX, TZ] = to,
      X = (x: number, z: number) => TX + (x - A) * c + (z - B) * s,
      Z = (x: number, z: number) => TZ - (x - A) * s + (z - B) * c,
      e = w.engine,
      g = w.ground,
      // Where nothing was built for it, something level is laid down first, and
      // as far as the game knows that is the ground.
      gear = w.rig && rigs[w.rig[0]],
      on = w.rig?.[1] ?? "lawn",
      deck = !gear
        ? undefined
        : on === "ice"
          ? 0.26
          : on === "float"
            ? 0.75
            : on === "field"
              ? (g.low(TX, TZ) ?? e.height(TX, TZ))
              : 0.12 +
                max(
                  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
                    const [a, b, p, q] = gear.area,
                      x = A + a + ((i % 3) / 2) * (b - a),
                      z = B + p + (floor(i / 3) / 2) * (q - p)
                    // Camp Randall's field is laid over the ground, not cut
                    // into it.
                    return max(
                      e.height(X(x, z), Z(x, z)),
                      g.low(X(x, z), Z(x, z)) ?? -9,
                    )
                  }),
                ),
      // From the floor it was written on to the ground it is on now.
      rise =
        w.floor === undefined
          ? 0
          : max(
              ...[-1, 0, 1].flatMap((i) =>
                [-1, 0, 1].map((j) => e.height(TX + i, TZ + j)),
              ),
            ) - w.floor,
      laid = (x: number, z: number) => {
        if (deck === undefined || !gear) return false
        const [a, b, p, q] = gear.area,
          u = x - A,
          v = z - B
        return (
          (u > a && u < b && v > p && v < q) ||
          (on !== "lawn" && on !== "field" && e.height(X(x, z), Z(x, z)) < 0.1)
        )
      },
      prop = (p: Prop): Prop => ({
        at: (x, y, z, yaw = 0, pitch, roll, size) =>
          p.at(X(x, z), y + rise, Z(x, z), yaw + turn, pitch, roll, size),
        show: (on) => p.show(on),
        drop: () => p.drop(),
      }),
      grown = (limbs: Limb[]) =>
        heads
          ? limbs.map((l, i) =>
              i === 1
                ? {
                    ...l,
                    bits: l.bits.map((b): Bit => {
                      const q = [...b] as Bit
                      for (let k = 0; k < 6; k++) (q as number[])[k] *= 1.8
                      return q
                    }),
                  }
                : l,
            )
          : limbs,
      kept: Pose = { x: 0, y: 0, z: 0, yaw: 0 },
      engine: Engine = {
        ...e,
        height: (x, z) =>
          laid(x, z) ? deck! - gear!.sunk : e.height(X(x, z), Z(x, z)),
        foot: (x, z) => (laid(x, z) ? deck! : e.foot(X(x, z), Z(x, z))),
        make: (...a) => prop(e.make(...a)),
        panel: (...a) => {
          const p = e.panel(...a)
          return { ...p, ...prop(p) }
        },
        figure: (limbs, ...a) => {
          const f = e.figure(grown(limbs), ...a)
          return {
            pose(p) {
              Object.assign(kept, p)
              kept.x = X(p.x, p.z)
              kept.z = Z(p.x, p.z)
              if (rise) {
                kept.y = p.y + rise
                if (p.floor !== undefined) kept.floor = p.floor + rise
              }
              kept.yaw = p.yaw + turn
              if (scale !== 1) kept.size = (p.size ?? 1) * scale
              f.pose(kept)
            },
            show: (on) => f.show(on),
            drop: () => f.drop(),
          }
        },
        swarm: (n) => {
          const q = e.swarm(n)
          return {
            set: (i, x, y, z, ...rest) =>
              q.set(i, X(x, z), y + rise, Z(x, z), ...rest),
            draw: (k) => q.draw(k),
            drop: () => q.drop(),
          }
        },
        empty(area) {
          if (!area) return e.empty(area)
          const [a, b, p, q] = area,
            u = [X(a, p), X(a, q), X(b, p), X(b, q)],
            v = [Z(a, p), Z(a, q), Z(b, p), Z(b, q)]
          e.empty([min(...u), max(...u), min(...v), max(...v)])
        },
        fell(gone) {
          // The other way round: it is told about real trees.
          e.fell(
            gone &&
              ((x, y, z, size) => {
                const u = x - TX,
                  v = z - TZ
                return gone(A + u * c - v * s, y, B + u * s + v * c, size)
              }),
          )
        },
      },
      ground: Ground = {
        ...g,
        floor: (x, z, y) => (laid(x, z) ? deck! : g.floor(X(x, z), Z(x, z), y)),
        low: (x, z) => (laid(x, z) ? deck! : g.low(X(x, z), Z(x, z))),
        over: (x, z, y) => g.over(X(x, z), Z(x, z), y),
      },
      game = make({
        ...w,
        spot: w.home ? undefined : w.spot,
        engine,
        ground,
        done: (r) =>
          w.done(
            r.to
              ? {
                  ...r,
                  to: {
                    x: X(r.to.x, r.to.z),
                    z: Z(r.to.x, r.to.z),
                    yaw: r.to.yaw + turn,
                  },
                }
              : r,
          ),
      }),
      stand =
        gear &&
        engine.make([...platform(w.rig![0], on), ...gear.bits(on)] as Bit[]),
      seen = frame()
    stand?.at(A, deck!, B)
    // Nobody strolls through a game that was carried outdoors.
    if (rise) e.empty([TX - 4, TX + 4, TZ - 4, TZ + 4])
    return {
      frame(dt, time) {
        const f = game.frame(dt, time)
        Object.assign(seen, f)
        const [ex, ey, ez] = f.eye,
          [lx, ly, lz] = f.look,
          up = box_ ? 9 : scale > 1 ? 1.6 : 0,
          k = box_ ? 1.5 : scale > 1 ? 1.45 : 1,
          x = lx + (ex - lx) * k,
          z = lz + (ez - lz) * k
        seen.eye = [X(x, z), ey + up + rise, Z(x, z)]
        seen.look = [X(lx, lz), ly + rise, Z(lx, lz)]
        if (rise) seen.room = false
        if (quake) {
          seen.roll = f.roll + sin(time * 13) * 0.018 + sin(time * 2.1) * 0.03
          seen.eye[1] += sin(time * 17) * 0.07
          seen.look[0] += sin(time * 11) * 0.12
          seen.look[1] += sin(time * 15) * 0.1
        }
        return seen
      },
      drop() {
        stand?.drop()
        if (rise) e.empty(null)
        game.drop()
      },
    }
  }
}
