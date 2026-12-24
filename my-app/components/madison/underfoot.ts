// What a wheel or a shoe really stands on. The land is drawn as one big sheet of
// twenty-metre squares with paving laid on top, which is not quite the same as
// the smooth hill it was cut from: on a crest the two can be a metre apart. This
// answers with the drawn one.
import type { Ground } from "./walk"
const { abs, floor, min, max } = Math
type Height = (x: number, z: number) => number
type Drawn = {
  ground: Float32Array
  position: Float32Array
  normal: Int8Array | Float32Array
  fx: Uint8Array
  index: Uint32Array
  height: Height
  // The squares that are drawn in smaller pieces, and the heights of those.
  finer?: Int32Array
  fine?: Float32Array
}
const CELL = 4,
  // How many pieces to a side in a square that is cut up.
  BITS = 5,
  // What paving is marked with, in campus.ts.
  PAVE = 3,
  // Paving further off the ground than this is a bridge or a roof.
  LOW = -0.4,
  HIGH = 1.25
export function underfoot(world: Drawn): Height {
  const { ground, position: p, normal, fx, index, height, finer, fine } = world,
    x0 = ground[0],
    z0 = ground[2],
    step = ground[3] - x0
  let cols = 1
  while (ground[cols * 3 + 2] === z0) cols++
  const rows = floor(ground.length / 3 / cols),
    sheet = (x: number, z: number) => {
      const u = (x - x0) / step,
        v = (z - z0) / step,
        i = floor(u),
        j = floor(v)
      if (i < 0 || j < 0 || i > cols - 2 || j > rows - 2)
        return max(0.3, height(x, z))
      const a = u - i,
        b = v - j,
        small = finer && fine ? finer[j * (cols - 1) + i] : -1
      if (small >= 0 && fine) {
        const s = min(BITS - 1, floor(a * BITS)),
          t = min(BITS - 1, floor(b * BITS)),
          c = a * BITS - s,
          d = b * BITS - t,
          k = small * (BITS + 1) ** 2 + t * (BITS + 1) + s,
          e = fine[k + 1],
          f = fine[k + BITS + 1]
        if (c + d < 1) return fine[k] + (e - fine[k]) * c + (f - fine[k]) * d
        const o = fine[k + BITS + 2]
        return o + (f - o) * (1 - c) + (e - o) * (1 - d)
      }
      const k = (j * cols + i) * 3 + 1,
        n = ground[k + 3],
        w = ground[k + cols * 3]
      if (a + b < 1) {
        const o = ground[k]
        return o + (n - o) * a + (w - o) * b
      }
      const o = ground[k + cols * 3 + 3]
      return o + (w - o) * (1 - a) + (n - o) * (1 - b)
    }
  // Every piece of paving, as a plane, filed by the squares it touches.
  const planes: number[] = [],
    wide = Math.ceil(((cols - 1) * step) / CELL),
    deep = Math.ceil(((rows - 1) * step) / CELL),
    head = new Int32Array(wide * deep).fill(-1),
    next: number[] = [],
    which: number[] = []
  for (let f = 0; f < index.length; f += 3) {
    const a = index[f]
    if (fx[a * 4] !== PAVE || normal[a * 4 + 1] < 80) continue
    const b = index[f + 1],
      c = index[f + 2],
      ax = p[a * 3],
      ay = p[a * 3 + 1],
      az = p[a * 3 + 2],
      ux = p[b * 3] - ax,
      uz = p[b * 3 + 2] - az,
      vx = p[c * 3] - ax,
      vz = p[c * 3 + 2] - az,
      d = ux * vz - vx * uz
    if (d < 0.02 && d > -0.02) continue
    const up = ay - sheet(ax, az)
    if (up < LOW - 1 || up > HIGH + 1) continue
    const id = planes.length,
      uy = (p[b * 3 + 1] - ay) / d,
      vy = (p[c * 3 + 1] - ay) / d
    // Two shares across the triangle, then the height, each as ax + bz + c.
    const s = [vz / d, -vx / d, 0],
      t = [-uz / d, ux / d, 0]
    s[2] = -(s[0] * ax + s[1] * az)
    t[2] = -(t[0] * ax + t[1] * az)
    const hx = uy * vz - vy * uz,
      hz = vy * ux - uy * vx
    planes.push(...s, ...t, hx, hz, ay - hx * ax - hz * az)
    const i0 = max(0, floor((ax + min(0, ux, vx) - x0) / CELL)),
      i1 = min(wide - 1, floor((ax + max(0, ux, vx) - x0) / CELL)),
      j0 = max(0, floor((az + min(0, uz, vz) - z0) / CELL)),
      j1 = min(deep - 1, floor((az + max(0, uz, vz) - z0) / CELL))
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        next.push(head[j * wide + i])
        which.push(id)
        head[j * wide + i] = next.length - 1
      }
  }
  const flat = new Float64Array(planes),
    then = new Int32Array(next),
    what = new Int32Array(which)
  return (x, z) => {
    const g = sheet(x, z),
      i = floor((x - x0) / CELL),
      j = floor((z - z0) / CELL)
    if (i < 0 || j < 0 || i >= wide || j >= deep) return g
    let best = g
    for (let n = head[j * wide + i]; n >= 0; n = then[n]) {
      const k = what[n],
        s = flat[k] * x + flat[k + 1] * z + flat[k + 2]
      if (s < -1e-3) continue
      const t = flat[k + 3] * x + flat[k + 4] * z + flat[k + 5]
      if (t < -1e-3 || s + t > 1.002) continue
      const y = flat[k + 6] * x + flat[k + 7] * z + flat[k + 8]
      if (y > best && y < g + HIGH) best = y
    }
    return best
  }
}
// How a thing with four wheels sits: the middle of it, how far its nose is up,
// and how far its right side is up, both in radians. Fills y, pitch, roll.
export function perch(
  foot: Height,
  x: number,
  z: number,
  dx: number,
  dz: number,
  front: number,
  back: number,
  wide: number,
  out: number[],
) {
  const fx = x + dx * front,
    fz = z + dz * front,
    bx = x - dx * back,
    bz = z - dz * back,
    // To its right.
    rx = -dz * wide,
    rz = dx * wide,
    a = foot(fx + rx, fz + rz),
    b = foot(fx - rx, fz - rz),
    c = foot(bx + rx, bz + rz),
    d = foot(bx - rx, bz - rz),
    f = (a + b) / 2,
    r = (c + d) / 2
  out[0] = r + ((f - r) * back) / (front + back)
  out[1] = Math.atan2(f - r, front + back)
  out[2] = wide ? Math.atan2(a + c - b - d, wide * 4) : 0
}
// The walking map is in half-metre squares and ten-centimetre steps, which is
// plenty for walls and a staircase for wheels. Out on the ground it says where
// somebody can go, and this says exactly how high that is.
export function smoothed(g: Ground, foot: Height): Ground {
  const true_ = (x: number, z: number, h: number | null) => {
    if (h === null) return null
    const f = foot(x, z)
    return abs(f - h) < 0.42 ? f : h
  }
  return {
    ...g,
    floor: (x, z, y) => true_(x, z, g.floor(x, z, y)),
    low: (x, z) => true_(x, z, g.low(x, z)),
  }
}
