// How anything with wheels gets past things: a box that slides along walls, is
// turned by glancing blows, and can always get out of wherever it got in.
const { sin, cos, max, min, hypot, abs } = Math
export type Box = {
  x: number
  z: number
  yaw: number
  // Half its length and half its width.
  long: number
  wide: number
}
export type Rolling = Box & {
  // Forward, and sideways to its right.
  v: number
  slip: number
  // Seconds spent overlapping something, and the last pose that was clear.
  deep: number
  good: [number, number, number] | null
}
type Open = (x: number, z: number) => boolean
const rows = new Map<number, number[]>()
// Points round the edge, close enough together that no post fits between.
const row = (long: number) => {
  let r = rows.get(long)
  if (!r) {
    const n = max(2, Math.ceil((long * 2) / 1.4))
    r = Array.from({ length: n + 1 }, (_, i) => -1 + (2 * i) / n)
    rows.set(long, r)
  }
  return r
}
const out = { n: 0, x: 0, z: 0, turn: 0 }
// How many points of the box are in something, and which way is out.
function touching(open: Open, b: Box, x: number, z: number, yaw: number) {
  const s = sin(yaw),
    c = cos(yaw)
  out.n = out.x = out.z = out.turn = 0
  for (const f of row(b.long))
    for (const q of abs(f) === 1 ? [-1, 0, 1] : [-1, 1]) {
      const u = s * b.long * f + c * b.wide * q,
        w = c * b.long * f - s * b.wide * q
      if (open(x + u, z + w)) continue
      out.n++
      const l = hypot(u, w) || 1
      out.x -= u / l
      out.z -= w / l
      // A corner in a wall wants to swing away from it.
      out.turn += f * q
    }
  const l = hypot(out.x, out.z)
  if (l > 1e-4) {
    out.x /= l
    out.z /= l
  }
  return out.n
}
export const fits = (open: Open, b: Box, x: number, z: number, yaw: number) =>
  touching(open, b, x, z, yaw) === 0
// One frame of motion. Gives back how hard it hit something, in metres a second.
export function roll(
  open: Open,
  b: Rolling,
  turned: number,
  dt: number,
): number {
  let hard = 0
  const tried = b.v
  const base = touching(open, b, b.x, b.z, b.yaw)
  // Turning on the spot can put a corner through a wall, so it makes room first.
  if (turned) {
    const yaw = b.yaw + turned,
      n = touching(open, b, b.x, b.z, yaw)
    if (n <= base) b.yaw = yaw
    else {
      const px = out.x,
        pz = out.z
      for (const k of [0.08, 0.18, 0.32]) {
        if (touching(open, b, b.x + px * k, b.z + pz * k, yaw) > base) continue
        b.x += px * k
        b.z += pz * k
        b.yaw = yaw
        break
      }
    }
  }
  const far = hypot(b.v, b.slip) * dt,
    n = max(1, Math.ceil(far / 0.25))
  for (let i = 0; i < n; i++) {
    const s = sin(b.yaw),
      c = cos(b.yaw),
      vx = s * b.v + c * b.slip,
      vz = c * b.v - s * b.slip,
      was = touching(open, b, b.x, b.z, b.yaw),
      x = b.x + (vx * dt) / n,
      z = b.z + (vz * dt) / n,
      now = touching(open, b, x, z, b.yaw)
    // Clear, or at least no deeper than it was.
    if (now === 0 || (was > 0 && now <= was)) {
      b.x = x
      b.z = z
      continue
    }
    const nx = out.x,
      nz = out.z,
      swing = out.turn,
      into = -(vx * nx + vz * nz)
    if (into <= 0 || (!nx && !nz)) {
      // Hemmed in evenly on both sides.
      b.v *= 0.3
      b.slip = 0
      break
    }
    hard = max(hard, into)
    // What was going into the wall comes back a little. The rest slides on.
    const bounce = into > 3 ? 1.28 : 1,
      ux = (vx + nx * into * bounce) * (into > 3 ? 0.86 : 0.97),
      uz = (vz + nz * into * bounce) * (into > 3 ? 0.86 : 0.97)
    b.v = ux * s + uz * c
    b.slip = ux * c - uz * s
    // A clipped corner turns it to run along the wall.
    const spin = max(-1, min(1, swing)) * min(0.1, into * 0.012),
      yaw = b.yaw - spin
    if (touching(open, b, b.x, b.z, yaw) <= was) b.yaw = yaw
    let free = false
    for (const k of [1, 0.5]) {
      const u = b.x + ((ux * dt) / n) * k + nx * 0.03,
        w = b.z + ((uz * dt) / n) * k + nz * 0.03
      if (touching(open, b, u, w, b.yaw) > was) continue
      b.x = u
      b.z = w
      free = true
      break
    }
    // Wedged between two things: it wriggles, a little turn and a little shift
    // at a time, always the way it is trying to go.
    if (!free) {
      const push = (tried < 0 ? -1 : 1) * 0.05
      wriggle: for (const a of [0, 0.03, -0.03, 0.07, -0.07, 0.12, -0.12])
        for (const q of [0, 0.06, -0.06, 0.14, -0.14]) {
          const yaw = b.yaw + a,
            u = b.x + sin(yaw) * push + cos(yaw) * q,
            w = b.z + cos(yaw) * push - sin(yaw) * q
          if ((!a && !q) || touching(open, b, u, w, yaw) > was) continue
          b.x = u
          b.z = w
          b.yaw = yaw
          break wriggle
        }
      break
    }
  }
  // Still in something, one way or another: eased out, or put back.
  if (touching(open, b, b.x, b.z, b.yaw)) {
    const had = out.n
    for (const k of [0.1, 0.25, 0.5]) {
      if (touching(open, b, b.x, b.z, b.yaw) === 0) break
      const px = out.x,
        pz = out.z
      if (touching(open, b, b.x + px * k, b.z + pz * k, b.yaw) < had) {
        b.x += px * k
        b.z += pz * k
        break
      }
    }
    b.deep += dt
    if (b.deep > 0.6 && b.good) {
      ;[b.x, b.z, b.yaw] = b.good
      b.v = b.slip = b.deep = 0
    }
  } else {
    b.deep = 0
    if (!b.good || hypot(b.x - b.good[0], b.z - b.good[1]) > 1.5)
      b.good = [b.x, b.z, b.yaw]
  }
  return hard
}
// Two boxes on the ground: the shortest way to push the first out of the second,
// and how far. Null when they don't touch.
export function overlap(
  a: Box,
  b: Box,
): { x: number; z: number; deep: number } | null {
  const dx = a.x - b.x,
    dz = a.z - b.z,
    reach = hypot(a.long, a.wide) + hypot(b.long, b.wide)
  if (dx * dx + dz * dz > reach * reach) return null
  let deep = 1e9,
    nx = 0,
    nz = 0
  for (const p of [a, b])
    for (const side of [0, 1]) {
      const s = sin(p.yaw),
        c = cos(p.yaw),
        x = side ? c : s,
        z = side ? -s : c,
        d = dx * x + dz * z
      let room = -abs(d)
      for (const q of [a, b]) {
        const t = sin(q.yaw),
          e = cos(q.yaw)
        room += abs(t * x + e * z) * q.long + abs(e * x - t * z) * q.wide
      }
      if (room <= 0) return null
      if (room < deep) {
        deep = room
        nx = d < 0 ? -x : x
        nz = d < 0 ? -z : z
      }
    }
  return { x: nx, z: nz, deep }
}

// How the body sits on its springs. The wheels stay on the road, the body
// follows a moment later, and it only leaves the ground where the ground really
// falls away faster than it can.
export type Sprung = {
  y: number
  vy: number
  // Nose up and right side up, in radians, and how fast each is changing.
  nose: number
  side: number
  vn: number
  vs: number
  // The road under it, climbed at a rate a tyre could manage.
  road: number
  // Seconds since a wheel touched anything.
  air: number
  // How hard it has just come down.
  bump: number
}
export const sprung = (y = 0): Sprung => ({
  y,
  vy: 0,
  nose: 0,
  side: 0,
  vn: 0,
  vs: 0,
  road: y,
  air: 0,
  bump: 0,
})
const STIFF = 170,
  DAMP = 22,
  FALL = 19,
  // How far a wheel hangs down before it leaves the road.
  TRAVEL = 0.14
export function ride(
  b: Sprung,
  road: number,
  nose: number,
  side: number,
  v: number,
  dt: number,
) {
  b.bump = 0
  if (dt <= 0) return
  // Put down somewhere else.
  if (abs(road - b.road) > 3) Object.assign(b, sprung(road), { nose, side })
  const raw = (road - b.road) / dt,
    most = abs(v) * 0.5 + 1.2,
    climb = max(-most, min(most, raw)),
    // A kerb is a thump. Only a hill throws anybody.
    rise = abs(raw) > abs(v) * 0.32 + 0.6 ? climb * 0.2 : climb,
    n = max(1, Math.ceil(dt * 120)),
    h = dt / n
  for (let i = 0; i < n; i++) {
    b.road += climb * h
    const gap = b.y - b.road
    if (gap > TRAVEL) {
      b.vy -= FALL * h
      b.air += h
      // Heavier at the front.
      b.vn += (-0.6 - b.vn) * min(1, h * 1.2)
      b.vs *= 1 - h
    } else {
      if (b.air > 0.12) b.bump = max(b.bump, rise - b.vy)
      b.air = 0
      b.vy += max(-FALL, -STIFF * gap - DAMP * (b.vy - rise)) * h
      b.vn += (STIFF * (nose - b.nose) - DAMP * b.vn) * h
      b.vs += (STIFF * (side - b.side) - DAMP * b.vs) * h
    }
    b.y += b.vy * h
    b.nose += b.vn * h
    b.side += b.vs * h
    // Down on the stops.
    if (b.y < b.road - 0.12) {
      b.y = b.road - 0.12
      b.vy = max(b.vy, rise)
    }
  }
}
