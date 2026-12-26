// The lie of Picnic Point, in metres from the middle of its far end, x east and z
// south: where the paths run, where it is open, and where every tree stands. The
// city's builder plants the trees and picnic.ts puts everything under them, so
// both of them read it from here.
type P2 = [number, number]
export const POINT: P2 = [-2592, -1604]
const { hypot, floor, sin, cos, atan2, abs, max, min } = Math
// Out from the wide end, down through the Narrows, and up to the tip.
const main: P2[] = [
    [-350, 244],
    [-322, 233],
    [-292, 219],
    [-264, 207],
    [-240, 192],
    [-218, 176],
    [-196, 163],
    [-170, 146],
    [-140, 126],
    [-112, 102],
    [-88, 78],
    [-64, 56],
    [-42, 34],
    [-22, 8],
    [-4, -18],
    [14, -40],
    [32, -60],
    [46, -76],
  ],
  // The narrow one, along the south shore and back.
  side: P2[] = [
    [-128, 116],
    [-104, 112],
    [-78, 106],
    [-52, 96],
    [-32, 82],
    [-16, 66],
    [-6, 48],
    [6, 28],
    [18, 6],
    [28, -16],
    [34, -36],
    [32, -58],
  ],
  // Down to the sand.
  beach: P2[] = [
    [-292, 219],
    [-298, 208],
    [-306, 198],
  ]
// Bent smoothly through every corner, a point every couple of metres.
const bend = (p: P2[]): P2[] => {
  const out: P2[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[min(p.length - 1, i + 2)],
      n = Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / 2)
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = (j: 0 | 1) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
      out.push([f(0), f(1)])
    }
  }
  out.push(p[p.length - 1])
  return out
}
export const TRAIL = bend(main),
  SIDE = bend(side),
  SAND = bend(beach)
export const FIRE: P2 = [50, -80]
// Fire rings and other openings in the trees: middle and how far across.
export const GLADES: [number, number, number][] = [
  [FIRE[0], FIRE[1], 13],
  [-158, 118 + 34, 10],
  [-60, 84, 11],
  [-6, 22, 9],
  [-300, 238, 13],
  [-304, 198, 15],
  [-262, 197, 9],
  [-338, 238, 9],
]
// The one view: from the fire at the tip, straight at the Capitol.
const VIEW = atan2(-POINT[0] - FIRE[0], -POINT[1] - FIRE[1])
export const inView = (x: number, z: number) => {
  const u = x - FIRE[0],
    v = z - FIRE[1],
    d = u * sin(VIEW) + v * cos(VIEW),
    off = abs(u * cos(VIEW) - v * sin(VIEW))
  return d > 0 && off < 9 + d * 0.3
}
const near = (p: P2[], x: number, z: number, r: number) =>
  p.some(
    ([a, b]) => abs(a - x) < r && abs(b - z) < r && hypot(a - x, b - z) < r,
  )
export const onTrail = (x: number, z: number, more = 0) =>
  near(TRAIL, x, z, 1.7 + more) ||
  near(SIDE, x, z, 0.9 + more) ||
  near(SAND, x, z, 1 + more)
// Whether it is part of the peninsula at all, water included.
export const onPoint = (x: number, z: number) =>
  x > -640 && x < 100 && z > -115 && z < 370
export type Tree = { x: number; z: number; tall: number; kind: number }
const dice = (a: number, b: number, c: number) => {
  const s = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return s - floor(s)
}
let grown: Tree[] | null = null
// Oaks, maples and basswoods, close enough together to shut out the sky, with
// younger ones under them and a few pines. Some of these are over water: whoever
// plants them checks.
export const grove = (): Tree[] => {
  if (grown) return grown
  const out: Tree[] = []
  for (let i = -72; i < 12; i++)
    for (let j = -13; j < 42; j++) {
      const far = i * 8.6 < -400,
        q = dice(i, j, 1)
      if (far && q < 0.35) continue
      const x = (i + 0.12 + 0.76 * dice(i, j, 2)) * 8.6,
        z = (j + 0.12 + 0.76 * dice(i, j, 3)) * 8.6
      if (onTrail(x, z, 1.5) || inView(x, z)) continue
      if (GLADES.some(([a, b, r]) => hypot(a - x, b - z) < r)) continue
      const young = dice(i, j, 4) < 0.26,
        pine = dice(i, j, 5) < 0.09
      out.push({
        x,
        z,
        tall: young
          ? 8 + dice(i, j, 6) * 5
          : (pine ? 21 : 17) + dice(i, j, 6) * 8,
        kind: pine
          ? floor(dice(i, j, 7) * 3)
          : 3 + [0, 0, 0, 1, 1, 2, 3, 4][floor(dice(i, j, 7) * 8)],
      })
    }
  return (grown = out)
}
// Whether a trunk is standing there.
const EACH = 9
let kept: Map<number, Tree[]> | null = null
export const trunk = (x: number, z: number) => {
  if (!kept) {
    kept = new Map()
    for (const t of grove()) {
      const k = floor(t.x / EACH) * 1000 + floor(t.z / EACH)
      kept.set(k, [...(kept.get(k) ?? []), t])
    }
  }
  const i = floor(x / EACH),
    j = floor(z / EACH)
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (const t of kept.get((i + a) * 1000 + j + b) ?? [])
        if (hypot(t.x - x, t.z - z) < 0.25 + t.tall * 0.018) return true
  return false
}
