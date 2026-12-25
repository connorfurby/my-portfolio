import type { Bit, Engine, Free, Prop } from "./engine"
import type { SoundName } from "./sound"
import { tallAt, type Tops } from "./tops"
import type { Look } from "./wardrobe"

// What everything that floats or flies has in common. Each one is a small world
// of its own: told what is being pressed every frame, it answers with where the
// camera goes and what to write on the screen. Craft.tsx does the rest.
const { sin, cos, atan2, hypot, max, min, PI, abs, exp } = Math
export type P2 = [number, number]
export type V3 = [number, number, number]
export type Keys = {
  // Keys and the thumb pad together, right and up being positive.
  x: number
  y: number
  // Held, and pressed since the last frame.
  down(k: string): boolean
  hit(k: string): boolean
}
export type World = {
  engine: Engine
  tops: Tops | null
  look: Look
  mode: string
  // The paint they picked for it, if they did.
  ink?: number
  // Right here, instead of one of the usual places.
  here?: { x: number; y: number; z: number; yaw: number; boat: boolean }
  // What a catch is worth, as it happens.
  paid?(curds: number, what: string): void
  sfx(s: SoundName): void
  // A word in the middle of the screen, and something longer underneath it.
  shout(text: string): void
  say(text: string): void
}
export type Shown = {
  // The big number and the lines under it.
  big: string
  rows?: string[]
  // Something that fills up, 0 to 1, and where in it is good.
  bar?: number
  good?: [number, number]
  bad?: boolean
  goal?: string
  to?: P2 | null
  // Which way the wind is going, in radians.
  wind?: number
}
export type End = { score: number; text: string; rows?: [string, string][] }
export type Craft = {
  frame(dt: number, now: number, keys: Keys): Free
  shown(): Shown
  at(): { x: number; z: number; yaw: number }
  line?(): number[][]
  dots?(): { x: number; z: number; ink: string }[]
  end(): End | null
  // Dragging the picture looks around.
  drop(): void
}
export type Thumb = { k: string; name: string; big?: boolean }
export type CraftId =
  | "jetski"
  | "wake"
  | "ski"
  | "surf"
  | "scuba"
  | "angle"
  | "kayak"
  | "windsurf"
  | "sail"
  | "plane"
  | "jet"
  | "train"
export type Spec = {
  id: CraftId
  name: string
  line: string
  // How it is played, with keys and with thumbs.
  keys: string
  thumbs: string
  pad: "x" | "xy" | ""
  left?: Thumb[]
  right: Thumb[]
  unit: string
  modes?: [string, string, string][]
  zoom: number
  tops?: boolean
  wet?: boolean
}
export const PI2 = PI * 2
export const wrap = (a: number) => ((((a + PI) % PI2) + PI2) % PI2) - PI
export const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
// Eases toward something at the same rate whatever the frame rate.
export const ease = (a: number, b: number, rate: number, dt: number) =>
  a + (b - a) * (1 - exp(-rate * dt))
export const any = (a: number, b: number) => a + Math.random() * (b - a)
export const one = <T>(a: readonly T[]) =>
  a[Math.floor(Math.random() * a.length)]
export const clock = (t: number) =>
  Math.floor(max(0, t) / 60) +
  ":" +
  String(Math.floor(max(0, t) % 60)).padStart(2, "0")
export const mph = (v: number) => Math.round(abs(v) * 2.237) + " mph"
// The camera, eased, so nothing a vehicle does ever snaps the picture.
export function chase(rate = 5) {
  let eye: V3 | null = null,
    look: V3 | null = null
  return (dt: number, e: V3, l: V3, hard = 1): [V3, V3] => {
    if (!eye || !look || hypot(eye[0] - e[0], eye[2] - e[2]) > 90) {
      eye = [...e]
      look = [...l]
    }
    const k = 1 - exp(-rate * hard * dt),
      j = 1 - exp(-rate * 1.7 * hard * dt)
    for (const i of [0, 1, 2]) {
      eye[i] += (e[i] - eye[i]) * k
      look[i] += (l[i] - look[i]) * j
    }
    return [[...eye], [...look]]
  }
}
// Loose bits: spray, sparks, smoke. Each lives a moment and falls.
export function spray(engine: Engine, most = 420, floor = 0.02) {
  const cubes = engine.swarm(most),
    bits: number[][] = []
  return {
    add(
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      ink: number,
      size = 0.3,
      life = 0.8,
      fall = 9,
    ) {
      if (bits.length < most - 160)
        bits.push([x, y, z, vx, vy, vz, ink, size, life, life, fall])
    },
    // Moves them on, then draws them along with anything else asked for.
    draw(
      dt: number,
      more?: (
        put: (
          x: number,
          y: number,
          z: number,
          size: number,
          ink: number,
          glow?: number,
        ) => void,
      ) => void,
    ) {
      let n = 0
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        b[8] -= dt
        if (b[8] <= 0) {
          bits[i] = bits[bits.length - 1]
          bits.pop()
          continue
        }
        b[4] -= b[10] * dt
        b[0] += b[3] * dt
        b[1] = max(floor, b[1] + b[4] * dt)
        b[2] += b[5] * dt
        cubes.set(
          n++,
          b[0],
          b[1],
          b[2],
          b[7] * min(1, (b[8] / b[9]) * 2),
          b[6],
          0.35,
        )
      }
      more?.((x, y, z, size, ink, glow = 0.3) => {
        if (n < most) cubes.set(n++, x, y, z, size, ink, glow)
      })
      cubes.draw(n)
    },
    drop: () => cubes.drop(),
  }
}
// A closed or open curve through a list of points, stepped evenly.
export function curve(pts: P2[], step: number, closed = false): P2[] {
  const n = pts.length,
    at = (i: number) =>
      closed ? pts[(i + n * 2) % n] : pts[max(0, min(n - 1, i))],
    fine: P2[] = []
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < 16; k++) {
      const t = k / 16,
        f = (j: 0 | 1) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
      fine.push([f(0), f(1)])
    }
  }
  if (!closed) fine.push(at(n - 1))
  const out: P2[] = [fine[0]]
  let left = step
  for (let i = 1; i <= fine.length - (closed ? 0 : 1); i++) {
    let [x, z] = fine[i - 1]
    const [u, w] = fine[i % fine.length]
    let l = hypot(u - x, w - z)
    while (l >= left && l > 0) {
      const t = left / l
      x += (u - x) * t
      z += (w - z) * t
      out.push([x, z])
      l -= left
      left = step
    }
    left -= l
  }
  return out
}
// A buoy, a mark, a pair of posts with a banner.
export const buoy = (ink: number, tall = 1.7): Bit[] => [
  [0, -0.3, 0, 1.3, 0.6, 1.3, 0xfff6ec],
  [0, 0.3, 0, 1.1, tall * 0.45, 1.1, ink, 0.45],
  [0, 0.3 + tall * 0.45, 0, 0.8, tall * 0.3, 0.8, 0xfff6ec, 0.3],
  [0, 0.3 + tall * 0.75, 0, 0.5, tall * 0.3, 0.5, ink, 0.45],
  [0, 0.3 + tall * 1.05, 0, 0.1, 0.8, 0.1, 0x2a2440],
  [0, 1.1 + tall * 1.05, 0, 0.3, 0.3, 0.3, 0xffd04a, 1],
]
export const tetra = (ink: number): Bit[] =>
  [0, 1, 2, 3, 4, 5].map((i): Bit => [
    0,
    -0.2 + i * 0.75,
    0,
    3.4 - i * 0.56,
    0.77,
    3.4 - i * 0.56,
    i % 3 === 2 ? 0xfff6ec : ink,
    0.4,
  ])
export const props = (engine: Engine) => {
  const all = new Set<Prop>()
  return {
    make(bits: Bit[]) {
      const p = engine.make(bits, "bright")
      all.add(p)
      return p
    },
    toss(p: Prop) {
      p.drop()
      all.delete(p)
    },
    drop() {
      all.forEach((p) => p.drop())
      all.clear()
    },
  }
}
// Small waves, the same for everybody on them. Two lakes' worth of chop.
export const swell = (x: number, z: number, t: number, rough = 1) =>
  rough *
  (0.11 * sin(x * 0.19 + z * 0.11 + t * 1.5) +
    0.07 * sin(x * -0.13 + z * 0.31 + t * 2.1) +
    0.045 * sin(x * 0.61 + z * 0.4 + t * 3.2))
export const onLake = (engine: Engine, x: number, z: number) =>
  x > -3450 &&
  x < 1560 &&
  z > -1740 &&
  z < 1000 &&
  engine.height(x, z) < -0.35 &&
  // A pier is as solid as the shore is.
  tallAt(x, z) < 0.6
// The way round to the open side when there's a shore ahead: which way the lake
// falls off, worked out from the ground on either side.
export function shore(engine: Engine, x: number, z: number): P2 {
  const e = 4,
    up = (a: number, b: number) => engine.height(a, b) + tallAt(a, b) * 4,
    gx = up(x + e, z) - up(x - e, z),
    gz = up(x, z + e) - up(x, z - e),
    l = hypot(gx, gz) || 1
  return [-gx / l, -gz / l]
}
export const facing = (a: P2, b: P2) => atan2(b[0] - a[0], b[1] - a[1])
export const ahead = (yaw: number, d: number): P2 => [
  sin(yaw) * d,
  cos(yaw) * d,
]
// To the right hand of somebody facing that way.
export const aside = (yaw: number, d: number): P2 => [
  -cos(yaw) * d,
  sin(yaw) * d,
]
