import type { Ground } from "./walk"

// How somebody on foot, or on a bike, gets past things. Kept apart from the
// page so scripts/stuck can walk the whole map with it.
const { sin, cos, hypot, max, PI } = Math

// The floor for a whole person rather than for a point, or null.
export function footing(
  g: Ground,
  x: number,
  z: number,
  y: number,
  r = 0.28,
): number | null {
  let top = -1e9
  for (let i = 0; i < 4; i++) {
    const h = g.floor(
      x + (i === 0 ? r : i === 1 ? -r : 0),
      z + (i === 2 ? r : i === 3 ? -r : 0),
      y,
    )
    if (h === null) return null
    top = max(top, h)
  }
  return top
}
export type Feet = {
  x: number
  y: number
  z: number
  // Places that were roomy, latest last, and how long they have been pushing at
  // something without getting anywhere.
  safe: [number, number, number][]
  jam: number
}
// To either side of where they are headed, nearest first, so a corner, a post or
// a jagged wall is something to slide past.
const turns = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3]
// Moves one way and reports how squarely they were stopped, 0 to 1.
export function walk(
  can: (x: number, z: number) => boolean,
  at: Feet,
  dx: number,
  dz: number,
  far: number,
): number {
  const n = max(1, Math.ceil(far / 0.2)),
    step = far / n
  let hit = 0
  for (let i = 0; i < n; i++) {
    let went = false
    for (const a of turns) {
      const co = cos(a),
        si = sin(a),
        u = dx * co - dz * si,
        v = dx * si + dz * co,
        l = step * co
      if (!can(at.x + u * l, at.z + v * l)) continue
      at.x += u * l
      at.z += v * l
      hit = max(hit, 1 - co)
      went = true
      break
    }
    if (!went) return 1
  }
  return hit
}
// How many of eight ways out are open, a step from here.
export function ways(
  can: (x: number, z: number) => boolean,
  x: number,
  z: number,
  r = 0.7,
) {
  let n = 0
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    if (can(x + cos(a) * r, z + sin(a) * r)) n++
  }
  return n
}
// Remembers good ground, and goes back to it when there is truly no way on.
export function unstick(
  can: (x: number, z: number) => boolean,
  at: Feet,
  wants: boolean,
  went: number,
  dt: number,
): boolean {
  const last = at.safe[at.safe.length - 1]
  if (!last || hypot(at.x - last[0], at.z - last[2]) > 2.5) {
    if (ways(can, at.x, at.z) > 5) {
      at.safe.push([at.x, at.y, at.z])
      if (at.safe.length > 12) at.safe.shift()
    }
  }
  const buried = !can(at.x, at.z)
  at.jam =
    buried || (wants && went < dt * 0.6) ? at.jam + dt : max(0, at.jam - dt * 2)
  if (at.jam < (buried ? 0.35 : 1)) return false
  at.jam = 0
  // Only a wall ahead. There are other ways to go.
  if (!buried && ways(can, at.x, at.z, 0.2) > 2 && ways(can, at.x, at.z) > 2)
    return false
  while (at.safe.length) {
    const [x, y, z] = at.safe.pop()!
    if (hypot(x - at.x, z - at.z) < 0.4) continue
    at.x = x
    at.y = y
    at.z = z
    return true
  }
  return false
}
// The nearest place with room to stand and somewhere to go from it.
export function openSpot(
  g: Ground,
  x: number,
  z: number,
  y?: number,
  far = 40,
): [number, number, number] | null {
  let second: [number, number, number] | null = null
  for (let r = 0; r < far; r += r < 6 ? 0.5 : 1) {
    // Asked for a floor by its height, they meant that room, however small.
    if (y !== undefined && r > 1.6 && second) return second
    for (let i = 0, n = max(1, Math.round(r * 7)); i < n; i++) {
      const a = (i / n) * PI * 2,
        u = x + cos(a) * r,
        v = z + sin(a) * r,
        h = y === undefined ? g.low(u, v) : g.floor(u, v, y)
      if (h === null || (y !== undefined && h < y - 3)) continue
      if (footing(g, u, v, h) === null) continue
      const can = (a: number, b: number) => footing(g, a, b, h) !== null
      // Room for the first small step as well as the first big one.
      if (ways(can, u, v, 0.2) < 6) continue
      if (ways(can, u, v) < 5) {
        second ??= [u, h, v]
        continue
      }
      // Not a pocket: some way leads on.
      let open = 0
      for (let k = 0; k < 8; k++) {
        const to: Feet = { x: u, y: h, z: v, safe: [], jam: 0 }
        walk(can, to, cos(k * 0.785), sin(k * 0.785), 5)
        if (hypot(to.x - u, to.z - v) > 3.4) open++
      }
      if (open > 1) return [u, h, v]
      second ??= [u, h, v]
    }
  }
  return second
}

// How much of their pace a hill leaves them: less going up, a little less coming
// down, and everything on the flat.
export function hilly(
  foot: (x: number, z: number) => number,
  x: number,
  z: number,
  dx: number,
  dz: number,
) {
  const up =
    (foot(x + dx * 0.8, z + dz * 0.8) - foot(x - dx * 0.8, z - dz * 0.8)) / 1.6
  return up > 0 ? max(0.6, 1 - up * 1.5) : max(0.85, 1 + up * 0.4)
}
