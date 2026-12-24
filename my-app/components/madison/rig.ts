import type { Free } from "./engine"
import { tallAt } from "./tops"
import type { Ground } from "./walk"

// The camera behind anything somebody is driving. It stands on an arm from the
// vehicle, so there are only two things it can do about something in the way:
// swing up over it, or come in along the arm. It never comes in further than a
// length of the vehicle, it eases into both, and it is never inside anything
// for long enough to notice.
const { sin, cos, hypot, atan2, min, max, exp, PI, ceil, abs } = Math
type V3 = [number, number, number]
export const looks = ["behind", "far", "hood"] as const
export type Look = (typeof looks)[number]
const KEY = "madison-view"
export const lookNames: Record<Look, string> = {
  behind: "Behind",
  far: "Far",
  hood: "Up front",
}
export const savedLook = (): Look => {
  try {
    const v = localStorage.getItem(KEY) as Look
    return looks.includes(v) ? v : "behind"
  } catch {
    return "behind"
  }
}
export const keepLook = (v: Look) => {
  try {
    localStorage.setItem(KEY, v)
  } catch {}
}
export type Shot = {
  x: number
  y: number
  z: number
  yaw: number
  // Nose up, in radians, for the view from up front.
  nose: number
  // How far back and how far up it would like to be, and half the length of
  // whatever it is following.
  back: number
  up: number
  long: number
  // The view from up front: how far ahead of the middle, and how high.
  ahead: number
  high: number
  look: Look
  // How far round it has been dragged.
  peek: number
  fov: number
  roll: number
  tall: boolean
}
const wrap = (a: number) => ((((a + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
// How fat the lens is, and how much room it likes to keep, so that it starts
// getting out of the way before it has to.
const FAT = 0.45,
  ROOM = 1.25,
  STEP = 0.8,
  // As steep as the arm ever goes.
  STEEP = 1.28
const AROUND = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]
export function rig(
  height: (x: number, z: number) => number,
  foot: (x: number, z: number) => number,
  map: Ground,
) {
  let lift = 0,
    dist = 0,
    way = 0,
    sy = 0,
    base = 0,
    // Round to one side, when neither over nor closer will do.
    veer = 0,
    fresh = true,
    cuts = 0,
    lx = 0,
    lz = 0,
    under = false,
    behind = true
  const eye: V3 = [0, 0, 0],
    look: V3 = [0, 0, 0],
    on: V3 = [0, 0, 0],
    free: Free = { eye, look, on, fov: 46, room: false, roll: 0 }
  // Whether a spot is inside something. Under a bridge or a porch it goes by
  // the walking map. Anywhere else the roofs settle it, so a hedge or a bench
  // is something to look over rather than something to flinch from.
  const shut = (x: number, y: number, z: number) => {
    const ground = max(0, height(x, z))
    if (y < max(ground, foot(x, z)) + 0.45) return true
    if (under) {
      const lid = map.over(x, z, y)
      return lid === null || y > lid - 0.2
    }
    const up = tallAt(x, z)
    return up > 2.2 && y < ground + up + 0.35
  }
  // How far along the arm is clear, up to as far as asked.
  const reach = (
    x: number,
    y: number,
    z: number,
    a: number,
    e: number,
    far: number,
    from: number,
    fat = ROOM,
  ) => {
    const ux = -sin(a) * cos(e),
      uz = -cos(a) * cos(e),
      uy = sin(e),
      n = ceil((far - from) / STEP)
    for (let i = 0; i <= n; i++) {
      const d = min(far, from + i * STEP),
        px = x + ux * d,
        py = y + uy * d,
        pz = z + uz * d
      if (
        shut(px, py, pz) ||
        shut(px + cos(a) * fat, py, pz - sin(a) * fat) ||
        shut(px - cos(a) * fat, py, pz + sin(a) * fat)
      )
        return max(0, d - STEP)
    }
    return far
  }
  return {
    // After being put somewhere else.
    cut() {
      fresh = true
    },
    // What the test wants to know.
    state: () => ({ dist, lift, under, cuts, least: base }),
    shut,
    aim(dt: number, s: Shot): Free {
      if (hypot(s.x - lx, s.z - lz) > 14 + abs(dt) * 90) fresh = true
      lx = s.x
      lz = s.z
      if (fresh) {
        cuts++
        way = s.yaw
        sy = s.y
      }
      const spin = wrap(s.yaw - way)
      // Round after it, but never in a whirl.
      const whirl = min(3, 24 / max(1, dist)) * dt
      way += max(-whirl, min(whirl, spin * (1 - exp(-dt * 5.5))))
      sy += (s.y - sy) * (1 - exp(-dt * 13))
      // Never far behind on a big drop.
      sy = max(s.y - 1.6, min(s.y + 1.6, sy))
      let a = way + s.peek + veer
      free.fov = s.fov
      free.roll = s.roll
      on[0] = s.x
      on[1] = s.y + 1.2
      on[2] = s.z
      if (s.look === "hood") {
        // Out in front of its own glass, inside its own outline, so there is
        // nothing it could be in and nowhere for it to go.
        const p = s.nose * 0.7,
          h = s.high,
          f = s.ahead
        eye[0] = s.x + sin(s.yaw) * (f * cos(p) - h * sin(p) * 0.3)
        eye[1] = sy + h * cos(p) + f * sin(p)
        eye[2] = s.z + cos(s.yaw) * (f * cos(p) - h * sin(p) * 0.3)
        const v = s.yaw + s.peek
        look[0] = eye[0] + sin(v) * 12
        look[1] = eye[1] + sin(p) * 12 - 0.7
        look[2] = eye[2] + cos(v) * 12
        behind = false
        return free
      }
      if (!behind) {
        behind = true
        way = s.yaw
        fresh = true
      }
      const wide = s.look === "far" ? 1.75 : 1,
        back = s.back * wide * (s.tall ? 1.28 : 1),
        up = s.up * (s.look === "far" ? 1.9 : 1) * (s.tall ? 1.1 : 1),
        // The arm hangs off a point a bit above it, so it clears the roof.
        root = min(1.5, s.up * 0.36),
        flat = atan2(up - root, back),
        long = hypot(back, up - root),
        // Closer than this and it is a picture of a seat.
        least = max(3.6, min(long * 0.7, s.long * 1.25 + 1.6)),
        from = min(least * 0.6, s.long + 0.4)
      base = least
      under = (() => {
        const t = tallAt(s.x, s.z)
        if (t < 2.6) return false
        return s.y < max(0, height(s.x, s.z)) + t - 1
      })()
      const y = sy + root,
        a0 = way + s.peek
      let e = flat,
        d = reach(s.x, y, s.z, a0, flat, long, from),
        to = 0
      if (d < long - 0.01) {
        // The cheapest way round: a bit steeper, a bit closer, or both. What it
        // is doing already is worth something, so it doesn't dither.
        let best = 1e9
        const weigh = (turn: number, fat: number) => {
          // Under a bridge there is only room lower down.
          for (let k = under ? -3 : 0; k <= 9; k++) {
            const q =
                k < 0
                  ? max(0.04, flat + k * 0.11)
                  : flat + ((STEEP - flat) * k) / 9,
              g = reach(s.x, y, s.z, a0 + turn, q, long, from, fat),
              cost =
                abs(q - flat) * 6 +
                (1 - g / long) * 9 +
                abs(turn) * 8 +
                (g < least ? 40 + (least - g) * 4 : 0) +
                abs(q - lift) * 1.4 +
                abs(turn - veer) * 1.4
            if (cost < best) {
              best = cost
              e = q
              d = g
              to = turn
            }
          }
        }
        for (const turn of AROUND) if (!turn || best > 40) weigh(turn, ROOM)
        // No room anywhere to be comfortable, so somewhere it just fits.
        if (best > 40) {
          best = 1e9
          for (const turn of AROUND) if (!turn || best > 40) weigh(turn, FAT)
        }
      }
      d = max(least, d)
      if (fresh) {
        lift = e
        dist = d
        veer = to
        fresh = false
      } else {
        // Eased, and never quicker than an eye can follow, however long the arm.
        const most = (12 / dist) * dt,
          held = (v: number, m: number) => max(-m, min(m, v))
        lift += held(
          (e - lift) * (1 - exp(-dt * (e > lift || under ? 7 : 1.5))),
          most,
        )
        veer += held((to - veer) * (1 - exp(-dt * (to ? 5 : 2))), most)
        const was = dist
        dist += held(
          (d - dist) * (1 - exp(-dt * (d < dist ? 9 : 1.7))),
          30 * dt,
        )
        // Not through a wall, though: whatever is still in the way pushes it
        // along that bit faster.
        const clear = reach(s.x, y, s.z, a0 + veer, lift, dist, from, FAT)
        if (clear < dist - 0.01) {
          dist = max(least, clear, was - dt * 40)
          if (clear < least) lift = min(max(e, lift), lift + most * 0.5)
        }
      }
      a = a0 + veer
      eye[0] = s.x - sin(a) * cos(lift) * dist
      eye[1] = sy + root + sin(lift) * dist
      eye[2] = s.z - cos(a) * cos(lift) * dist
      // On a crest the ground behind can be higher than the arm.
      eye[1] = max(eye[1], foot(eye[0], eye[2]) + 0.5)
      const k = max(0, min(1, (lift - flat) / (STEEP - flat))),
        ahead = 9 - k * 7
      look[0] = s.x + sin(a) * ahead
      look[1] = sy + s.up * 0.42 * (1 - k * 0.5)
      look[2] = s.z + cos(a) * ahead
      return free
    },
  }
}
export type Rig = ReturnType<typeof rig>
