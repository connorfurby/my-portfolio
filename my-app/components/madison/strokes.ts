import type { Pose } from "./engine"

// How somebody swims on top of the water: treading, a crawl, a butterfly when
// they are in a hurry, on their back in reverse, and out of it like a dolphin.
// Everything hangs from the chest, which is what floats, rather than the feet.
const { sin, cos, asin, atan2, min, max, abs, PI, exp } = Math
const CHEST = 1.42
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (rate: number, dt: number) => 1 - exp(-rate * dt)
// Tips a body over by `pitch` and turns it about its own length by `twist`.
// The figures only know yaw, pitch and roll, so this works out which of those
// come to the same thing.
export function lay(
  p: Pose,
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  twist: number,
  tilt = 0,
) {
  const sp = sin(pitch),
    cp = cos(pitch),
    sr = sin(twist),
    cr = cos(twist)
  p.yaw = yaw + atan2(sr, cp * cr)
  p.pitch = asin(max(-1, min(1, sp * cr)))
  p.roll = atan2(sp * sr, cp) + tilt
  const h = CHEST * (p.size ?? 1)
  p.x = x - sin(yaw) * sp * h
  p.y = y - cp * h
  p.z = z - cos(yaw) * sp * h
}
export type Swimmer = ReturnType<typeof strokes>
export type Doing = {
  // Forward speed, and how hard it is turning, -1 to 1.
  v: number
  turn: number
  // Off the water: how fast it is going up, and how far round it has flipped.
  air: boolean
  rise: number
  flip: number
  sprint: boolean
}
// A hand or a foot going into the water, for whoever draws the spray: how far
// ahead, how far to the right, and how big.
type Splash = (ahead: number, right: number, big: number) => void
export function strokes() {
  // How far down flat, how much butterfly, and how much on their back.
  let flat = 0,
    fly = 0,
    back = 0,
    lean = 0,
    beat = 0,
    kick = 0,
    head = 0,
    was = 0
  const pose: Required<Pose> = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    size: 1,
    swing: [0, 0, 0, 0, 0, 0],
    side: [0, 0, 0, 0, 0, 0],
    frost: 0,
    flex: -1,
    floor: -90,
  }
  return {
    pose,
    get flat() {
      return flat
    },
    step(
      dt: number,
      now: number,
      at: { x: number; y: number; z: number; yaw: number },
      d: Doing,
      splash: Splash,
    ) {
      const quick = abs(d.v),
        moving = quick > 0.55
      flat += ((moving || d.air ? 1 : 0) - flat) * ease(moving ? 4.2 : 2.6, dt)
      fly += ((d.sprint && moving ? 1 : 0) - fly) * ease(5, dt)
      back += ((d.v < -0.3 ? 1 : 0) - back) * ease(3.4, dt)
      lean += (d.turn - lean) * ease(5, dt)
      // Arms go round as fast as the water going past, and never stop dead.
      const rate = mix(0.5 + quick * 0.2, 0.42 + quick * 0.13, fly)
      beat += rate * dt * (0.25 + 0.75 * flat)
      kick += dt * mix(9, 12, flat) * (1 - fly * 0.45)
      const { swing: q, side: o } = pose,
        turn = PI * 2,
        a = beat * turn,
        flick = sin(kick)
      // Both hands in once a go for a butterfly, one after the other for a crawl.
      const n = Math.floor(beat * (fly > 0.5 ? 1 : 2) + 0.02)
      if (n !== was) {
        was = n
        if (flat > 0.6 && !d.air)
          if (fly > 0.5) {
            splash(1.15, -0.42, 1.5)
            splash(1.15, 0.42, 1.5)
          } else splash(back > 0.5 ? -1.1 : 1.15, n % 2 ? -0.4 : 0.4, 0.8)
      }
      // ------------------------------------------------------- upright
      const scull = sin(now * 3.1),
        tread: number[] = [0, 0, 0.75 + scull * 0.22, 0.75 - scull * 0.22],
        wide: number[] = [0, 0, -0.75 - scull * 0.3, 0.75 + scull * 0.3]
      // ---------------------------------------------------------- flat
      // An arm hangs at nought and reaches ahead at half a turn. Down through
      // the water in front, back to the hip, and over the top.
      const crawl = (w: number) => PI - (((w % turn) + turn) % turn),
        dolphin = sin(a),
        left = crawl(a),
        right = mix(crawl(a + PI), left, fly > 0.5 ? 1 : 0)
      const dir = back > 0.5 ? -1 : 1
      const arms = d.air ? [PI - 0.12, PI - 0.12] : [left * dir, right * dir]
      // They pull a little out to the side, and the way round is wider.
      const out = mix(0.1, 0.42, fly)
      q[0] = 0
      q[1] = 0
      q[2] = mix(tread[2], arms[0], flat)
      q[3] = mix(tread[3], arms[1], flat)
      q[4] = mix(flick * 0.55 + 0.25, d.air ? -0.12 : flick * 0.3, flat)
      q[5] = mix(-flick * 0.55 + 0.25, d.air ? -0.12 : -flick * 0.3, flat)
      if (fly > 0.5 && !d.air) q[4] = q[5] = sin(kick * 0.55) * 0.34
      o[2] = mix(wide[2], d.air ? 0.1 : -out, flat)
      o[3] = mix(wide[3], d.air ? -0.1 : out, flat)
      o[4] = mix(-0.12, 0, flat)
      o[5] = mix(0.12, 0, flat)
      // Eyes on where they are going, and round to the side for air every third.
      const third = Math.floor(beat) % 3 === 0 && fly < 0.5 && back < 0.5,
        look = third ? max(0, sin(a - 0.6)) : 0
      head += (look - head) * ease(9, dt)
      q[1] = mix(0, back > 0.5 ? -0.3 : 0.98 - head * 0.3, flat)
      pose.flex = flat > 0.5 ? (d.air ? 0 : -1) : 0.7
      // The body rolls onto whichever arm is reaching.
      const roll = d.air ? 0 : sin(a) * 0.4 * (1 - fly) * flat + head * 0.3
      const level = PI / 2 - 0.13,
        air = PI / 2 - atan2(d.rise, max(1.5, quick)),
        wave = fly * dolphin * 0.2,
        pitch = d.air
          ? air + d.flip
          : mix(0.1, back > 0.5 ? -level : level + wave, flat),
        // How high the chest rides: shoulders out, or the whole back.
        ride = d.air
          ? 0.1
          : mix(
              -0.16 + sin(now * 1.9) * 0.05,
              0.1 + fly * max(0, dolphin) * 0.26 + abs(sin(a)) * 0.03,
              flat,
            )
      lay(
        pose,
        at.x,
        at.y + ride,
        at.z,
        at.yaw,
        pitch,
        roll * (back > 0.5 ? -1 : 1) - lean * 0.35 * flat,
      )
      // Feet, churning.
      if (flat > 0.7 && !d.air && Math.random() < dt * (10 + quick * 3))
        splash(back > 0.5 ? 1 : -1.25, (Math.random() - 0.5) * 0.5, 0.45)
      return pose
    },
  }
}
