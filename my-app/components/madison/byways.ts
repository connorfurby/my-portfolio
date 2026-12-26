import { readStreets } from "./streets"

// The way there by road, for anything with wheels: corner to corner over the real
// street map. Loaded once, the first time a game wants it.
const { hypot, round } = Math
type P2 = [number, number]
export type Byways = {
  // Points every few meters, from the nearest bit of road to the nearest bit of road.
  way(from: P2, to: P2): P2[]
  // The nearest bit of road, and which way it runs.
  near(x: number, z: number): [x: number, z: number, yaw: number] | null
}
let soon: Promise<Byways> | null = null
export const byways = () =>
  (soon ??= fetch("/map/streets.bin")
    .then((r) => r.arrayBuffer())
    .then(build)
    .catch((e) => {
      soon = null
      throw e
    }))
const EVERY = 9
function build(data: ArrayBuffer): Byways {
  const at: P2[] = [],
    next: [number, number][][] = [],
    cells = new Map<string, number[]>(),
    key = (x: number, z: number) => round(x / 40) + "," + round(z / 40),
    around = (x: number, z: number, far = 1) => {
      const out: number[] = []
      for (let i = -far; i <= far; i++)
        for (let j = -far; j <= far; j++)
          out.push(...(cells.get(key(x + i * 40, z + j * 40)) ?? []))
      return out
    },
    add = (x: number, z: number) => {
      at.push([x, z])
      next.push([])
      const k = key(x, z),
        c = cells.get(k)
      if (c) c.push(at.length - 1)
      else cells.set(k, [at.length - 1])
      return at.length - 1
    },
    join = (a: number, b: number) => {
      const d = hypot(at[a][0] - at[b][0], at[a][1] - at[b][1])
      next[a].push([b, d])
      next[b].push([a, d])
    }
  for (const s of readStreets(data)) {
    // Footpaths and alleys are for feet.
    if (s.kind > 2 || s.half < 3) continue
    let was = -1
    for (let i = 1; i < s.line.length; i++) {
      const [ax, az] = s.line[i - 1],
        [bx, bz] = s.line[i],
        n = Math.max(1, Math.ceil(hypot(bx - ax, bz - az) / EVERY))
      for (let q = i === 1 ? 0 : 1; q <= n; q++) {
        const k = add(ax + ((bx - ax) * q) / n, az + ((bz - az) * q) / n)
        if (was >= 0) join(was, k)
        was = k
      }
    }
  }
  // Corners: wherever two streets come within a few steps of each other.
  at.forEach(([x, z], i) => {
    for (const j of around(x, z))
      if (
        j > i &&
        hypot(at[j][0] - x, at[j][1] - z) < 6 &&
        !next[i].some((e) => e[0] === j)
      )
        join(i, j)
  })
  const nearest = (x: number, z: number) => {
    let b = -1,
      bd = 1e9
    for (const far of [1, 3, 8]) {
      for (const j of around(x, z, far)) {
        const d = hypot(at[j][0] - x, at[j][1] - z)
        if (d < bd) {
          bd = d
          b = j
        }
      }
      if (b >= 0) break
    }
    return b
  }
  return {
    near(x, z) {
      const i = nearest(x, z)
      if (i < 0) return null
      const o = next[i][0]?.[0] ?? i
      return [...at[i], Math.atan2(at[o][0] - at[i][0], at[o][1] - at[i][1])]
    },
    way(from, to) {
      const a = nearest(...from),
        b = nearest(...to)
      if (a < 0 || b < 0) return [from, to]
      // Straight-line distance left keeps it from looking all over town.
      const left = (i: number) =>
          hypot(at[i][0] - at[b][0], at[i][1] - at[b][1]),
        cost = new Map<number, number>([[a, 0]]),
        was = new Map<number, number>(),
        open: [number, number][] = [[left(a), a]]
      let close = a
      for (let q = 0; open.length && q < 9000; q++) {
        let m = 0
        for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i
        const [, k] = open[m]
        open[m] = open[open.length - 1]
        open.pop()
        if (left(k) < left(close)) close = k
        if (k === b) break
        const c = cost.get(k)!
        for (const [j, d] of next[k]) {
          const v = c + d
          if (v >= (cost.get(j) ?? 1e9)) continue
          cost.set(j, v)
          was.set(j, k)
          open.push([v + left(j), j])
        }
      }
      const out: P2[] = []
      for (let k: number | undefined = close; k !== undefined; k = was.get(k))
        out.unshift(at[k])
      out.push(to)
      return out
    },
  }
}
