import type { Ground } from "./walk"

// Finds the way on foot from anywhere in the city to anywhere else, over
// four-metre squares. Worked out once, the first time anybody asks.
const { floor, abs, hypot, min } = Math
type P2 = [number, number]
export const EDGE = { x0: -3200, z0: -960, x1: 500, z1: 832 }
const S = 4,
  W = floor((EDGE.x1 - EDGE.x0) / S),
  D = floor((EDGE.z1 - EDGE.z0) / S),
  N = W * D
export type Ways = {
  // Whether somebody can get there from the rest of town.
  open(x: number, z: number): boolean
  // The nearest such place.
  near(x: number, z: number, far?: number): P2 | null
  // Anywhere at all, inside a circle.
  any(x: number, z: number, r: number): P2 | null
  way(ax: number, az: number, bx: number, bz: number, most?: number): P2[]
  // How far down a stretch of the same way a car could go.
  flat(x: number, z: number): boolean
}
let made: Ways | null = null
export const waysOf = (g: Ground) => (made ??= build(g))
function build(g: Ground): Ways {
  const low = new Float32Array(N).fill(NaN),
    town = new Uint8Array(N),
    X = (k: number) => EDGE.x0 + ((k % W) + 0.5) * S,
    Z = (k: number) => EDGE.z0 + (floor(k / W) + 0.5) * S,
    cell = (x: number, z: number) => {
      const i = floor((x - EDGE.x0) / S),
        j = floor((z - EDGE.z0) / S)
      return i < 1 || j < 1 || i >= W - 1 || j >= D - 1 ? -1 : j * W + i
    },
    DX = [1, -1, 0, 0, 1, 1, -1, -1],
    DZ = [0, 0, 1, -1, 1, -1, 1, -1],
    // Which of the eight ways out of a square are clear, once somebody looks.
    doors = new Int16Array(N).fill(-1)
  for (let k = 0; k < N; k++) {
    const h = g.low(X(k), Z(k))
    if (h !== null) low[k] = h
  }
  const out = (k: number) => {
    if (doors[k] >= 0) return doors[k]
    let v = 0
    const x = X(k),
      z = Z(k)
    for (let q = 0; q < 8; q++) {
      const n = k + DZ[q] * W + DX[q]
      if (n < 0 || n >= N || !(abs(low[n] - low[k]) < 2.6)) continue
      let y = low[k],
        ok = true
      for (let i = 1; i <= 6 && ok; i++) {
        const h = g.floor(
          x + (DX[q] * S * i) / 6,
          z + (DZ[q] * S * i) / 6,
          y + 0.2,
        )
        ok = h !== null && h > y - 1.6
        if (h !== null) y = h
        // Room for shoulders.
        if (ok && i % 2) {
          const l = q > 3 ? 0.32 : 0.45,
            u = x + (DX[q] * S * i) / 6,
            v = z + (DZ[q] * S * i) / 6
          ok =
            g.floor(u - DZ[q] * l, v + DX[q] * l, y + 0.3) !== null &&
            g.floor(u + DZ[q] * l, v - DX[q] * l, y + 0.3) !== null
        }
      }
      if (ok) v |= 1 << q
    }
    return (doors[k] = v)
  }
  // Everything that can be walked to from the Capitol lawn.
  const from = (() => {
    for (let r = 0; r < 20; r++)
      for (let i = -r; i <= r; i++) {
        const k = cell(-120 + i * S, 34 + r * S)
        if (k >= 0 && !Number.isNaN(low[k]) && out(k)) return k
      }
    return 0
  })()
  const todo = [from]
  town[from] = 1
  const all: number[] = []
  while (todo.length) {
    const k = todo.pop()!,
      v = out(k)
    all.push(k)
    for (let q = 0; q < 8; q++) {
      const n = k + DZ[q] * W + DX[q]
      if (v & (1 << q) && !town[n]) {
        town[n] = 1
        todo.push(n)
      }
    }
  }
  const cost = new Float32Array(N),
    came = new Int32Array(N),
    seen = new Int32Array(N),
    shut = new Int32Array(N)
  let stamp = 0
  const heap: number[] = [],
    rank: number[] = []
  const push = (k: number, v: number) => {
    let i = heap.length
    heap.push(k)
    rank.push(v)
    while (i) {
      const p = (i - 1) >> 1
      if (rank[p] <= v) break
      heap[i] = heap[p]
      rank[i] = rank[p]
      i = p
    }
    heap[i] = k
    rank[i] = v
  }
  const pull = () => {
    const top = heap[0],
      k = heap.pop()!,
      v = rank.pop()!
    if (heap.length) {
      let i = 0
      for (;;) {
        let c = i * 2 + 1
        if (c >= heap.length) break
        if (c + 1 < heap.length && rank[c + 1] < rank[c]) c++
        if (rank[c] >= v) break
        heap[i] = heap[c]
        rank[i] = rank[c]
        i = c
      }
      heap[i] = k
      rank[i] = v
    }
    return top
  }
  const open = (x: number, z: number) => {
      const k = cell(x, z)
      return k >= 0 && !!town[k]
    },
    near = (x: number, z: number, far = 60): P2 | null => {
      const k = cell(x, z)
      if (k >= 0 && town[k] && g.low(x, z) !== null) return [x, z]
      for (let r = 1; r * S <= far; r++) {
        let best: P2 | null = null,
          d = 1e9
        for (let i = -r; i <= r; i++)
          for (const [u, v] of [
            [i, -r],
            [i, r],
            [-r, i],
            [r, i],
          ]) {
            const n = cell(x + u * S, z + v * S)
            if (n < 0 || !town[n]) continue
            const l = hypot(X(n) - x, Z(n) - z)
            if (l < d) {
              d = l
              best = [X(n), Z(n)]
            }
          }
        if (best) return best
      }
      return null
    }
  return {
    open,
    near,
    any(x, z, r) {
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * 6.283,
          l = Math.sqrt(Math.random()) * r,
          k = cell(x + Math.sin(a) * l, z + Math.cos(a) * l)
        if (k >= 0 && town[k]) return [X(k), Z(k)]
      }
      return near(x, z, 200)
    },
    way(ax, az, bx, bz, most = 9000) {
      const p = near(ax, az, 24),
        q = near(bx, bz, 40)
      if (!p || !q) return []
      const a = cell(...p),
        b = cell(...q),
        ti = b % W,
        tj = floor(b / W),
        guess = (k: number) => {
          const u = abs((k % W) - ti),
            v = abs(floor(k / W) - tj)
          return (u + v - 0.58 * min(u, v)) * 1.25
        }
      stamp++
      heap.length = rank.length = 0
      seen[a] = stamp
      cost[a] = 0
      came[a] = -1
      push(a, guess(a))
      let end = -1,
        best = a,
        least = guess(a)
      while (heap.length && most--) {
        const k = pull()
        if (shut[k] === stamp) continue
        shut[k] = stamp
        if (k === b) {
          end = k
          break
        }
        const h = guess(k)
        if (h < least) {
          least = h
          best = k
        }
        const v = out(k)
        for (let i = 0; i < 8; i++) {
          if (!(v & (1 << i))) continue
          const n = k + DZ[i] * W + DX[i],
            c = cost[k] + (i > 3 ? 1.42 : 1)
          if (seen[n] === stamp && cost[n] <= c) continue
          seen[n] = stamp
          cost[n] = c
          came[n] = k
          push(n, c + guess(n))
        }
      }
      // As near as it got, if it's a long way off.
      const path: P2[] = []
      for (let k = end < 0 ? best : end; k >= 0; k = came[k])
        path.push([X(k), Z(k)])
      return path.reverse().slice(1)
    },
    flat(x, z) {
      const k = cell(x, z)
      if (k < 0 || !town[k]) return false
      for (let q = 0; q < 8; q++) {
        const n = k + DZ[q] * W + DX[q]
        if (!town[n] || abs(low[n] - low[k]) > 0.8) return false
      }
      return true
    },
  }
}
