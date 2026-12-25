import type { Engine } from "./engine"
import type { Tops } from "./tops"
import type { Ground } from "./walk"

// The lie of the land around one landmark, a metre at a time: where anybody can
// stand, how far each spot is from the middle on foot, and which way to go.
const { floor, hypot, abs, max, atan2 } = Math
export const R = 80
const N = R * 2,
  // Eight ways to step, and the turn for each.
  DX = [1, -1, 0, 0, 1, 1, -1, -1],
  DZ = [0, 0, 1, -1, 1, -1, 1, -1],
  WAY = DX.map((x, i) => atan2(x, DZ[i]))
export type Lay = ReturnType<typeof lay>
export function lay(
  engine: Pick<Engine, "height">,
  ground: Ground,
  tops: Tops | null,
  [cx, cz]: [number, number],
) {
  const lie = new Float32Array(N * N).fill(NaN),
    over = new Float32Array(N * N),
    dist = new Float32Array(N * N),
    fenced = new Uint8Array(N * N),
    way = new Int8Array(N * N).fill(-1),
    cellOf = (x: number, z: number) => {
      const i = floor(x - cx + R),
        j = floor(z - cz + R)
      return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? -1 : j * N + i
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const h = ground.low(cx - R + i + 0.5, cz - R + j + 0.5)
      if (h === null) continue
      lie[j * N + i] = h
      // Under a porch or an arch there is air up to here.
      over[j * N + i] =
        ground.over(cx - R + i + 0.5, cz - R + j + 0.5, h + 1.6) ?? h + 1.8
    }
  let goal = cellOf(cx, cz)
  const home = goal,
    homeY = Number.isNaN(lie[home]) ? engine.height(cx, cz) : lie[home],
    rings: number[][] = []
  // How far every spot is from the landmark, going round what is in the way, and
  // through a wall if that is much the shorter way. A wall going up means doing
  // it all again, so it is done a little at a time and swapped in when ready.
  const next = new Float32Array(N * N)
  let d = -1,
    v = 0,
    row = 0,
    stale = false
  const restart = () => {
    stale = false
    next.fill(1e9)
    for (const r of rings) if (r) r.length = 0
    ;(rings[0] ??= []).push(goal)
    next[goal] = 0
    d = v = 0
    row = 0
  }
  // Works through this many spots, and says whether there is any left to do.
  const work = (many: number) => {
    if (d < 0) {
      if (!stale) return false
      restart()
    }
    for (; d < rings.length; d++, v = 0) {
      const ring = rings[d]
      if (!ring) continue
      for (; v < ring.length; v++) {
        const k = ring[v]
        if (next[k] < d) continue
        if (many-- < 0) return true
        for (let q = 0; q < 8; q++) {
          const dx = DX[q],
            dz = DZ[q],
            i = (k % N) + dx,
            j = floor(k / N) + dz,
            n = j * N + i
          if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) continue
          if (Number.isNaN(lie[n]) || abs(lie[n] - lie[k]) > 0.9) continue
          // No cutting the corner of a building.
          if (
            q > 3 &&
            (Number.isNaN(lie[k + dx]) || Number.isNaN(lie[k + dz * N]))
          )
            continue
          // Keep a little way off the walls.
          const tight =
              Number.isNaN(lie[n + 1]) ||
              Number.isNaN(lie[n - 1]) ||
              Number.isNaN(lie[n + N]) ||
              Number.isNaN(lie[n - N]),
            e = d + (q > 3 ? 14 : 10) + (tight ? 12 : 0) + (fenced[n] ? 90 : 0)
          if (e < next[n]) {
            next[n] = e
            ;(rings[e] ??= []).push(n)
          }
        }
      }
    }
    // And the best next step from each, so nobody has to look around for it.
    if (!row) row = 1
    for (; row < N - 1; row++) {
      if (many < 0) return true
      many -= N / 4
      for (let i = 1; i < N - 1; i++) {
        const k = row * N + i
        let best = next[k],
          to = -1
        for (let q = 0; q < 8; q++) {
          const f = next[k + DZ[q] * N + DX[q]]
          if (f < best) {
            best = f
            to = q
          }
        }
        way[k] = to
        dist[k] = next[k]
      }
    }
    d = -1
    return stale
  }
  const chart = () => {
    stale = true
  }
  restart()
  dist.fill(1e9)
  while (work(1e9));
  // Where they can be set down: far off, but somewhere they can walk in from.
  const doors: [number, number, number][] = []
  for (const [lo, hi] of [
    [38, 66],
    [24, 74],
    [14, 76],
  ]) {
    if (doors.length > 30) break
    for (let k = 0; k < N * N; k++) {
      if (dist[k] > 1500 || dist[k] < lo * 9) continue
      const x = (k % N) - R + 0.5,
        z = floor(k / N) - R + 0.5,
        far = hypot(x, z)
      if (far > lo && far < hi && (k * 7) % 5 === 0)
        doors.push([cx + x, cz + z, atan2(x, z)])
    }
  }
  const floorAt = (x: number, z: number, y: number) => {
    const k = cellOf(x, z)
    if (k < 0) return ground.low(x, z) ?? engine.height(x, z)
    const u = x - cx + R - 0.5,
      v = z - cz + R - 0.5,
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      q = j * N + i,
      c = Number.isNaN(lie[k]) ? y : lie[k]
    let p0 = lie[q],
      p1 = lie[q + 1],
      p2 = lie[q + N],
      p3 = lie[q + N + 1]
    if (!(abs(p0 - c) <= 1)) p0 = c
    if (!(abs(p1 - c) <= 1)) p1 = c
    if (!(abs(p2 - c) <= 1)) p2 = c
    if (!(abs(p3 - c) <= 1)) p3 = c
    return (p0 * (1 - a) + p1 * a) * (1 - b) + (p2 * (1 - a) + p3 * a) * b
  }
  return {
    lie,
    dist,
    fenced,
    doors,
    homeY,
    chart,
    work,
    // Sends everybody somewhere else instead, once it has been worked out.
    aim(x: number, z: number) {
      const k = cellOf(x, z)
      if (k < 0 || k === goal || Number.isNaN(lie[k])) return
      goal = k
      stale = true
    },
    cellOf,
    floorAt,
    // The turn that leads toward the middle from here.
    toward(x: number, z: number) {
      const k = cellOf(x, z),
        q = k < 0 ? -1 : way[k]
      return q < 0 ? atan2(cx - x, cz - z) : WAY[q]
    },
    open(x: number, z: number, y: number) {
      const k = cellOf(x, z)
      return k >= 0 && !Number.isNaN(lie[k]) && abs(lie[k] - y) < 1.3
    },
    // Whether something flying has hit a building or the ground.
    solid(x: number, y: number, z: number) {
      const g = max(0, engine.height(x, z)),
        t = tops?.tall(x, z) ?? 0,
        k = cellOf(x, z)
      if (k >= 0 && !Number.isNaN(lie[k]))
        return y < lie[k] - 0.3 || (t > 1.4 && y > over[k] && y < g + t)
      return y < g || (t > 1.4 && y < g + t)
    },
  }
}
