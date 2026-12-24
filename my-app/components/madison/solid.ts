import { unpack } from "./sight"

// Where townspeople can't stand: walls, benches, planters and trunks, one bit
// for every metre. scripts/walk works it out along with the walking map.
const WIDE = 3440,
  DEEP = 1584,
  X = -3200,
  Z = -760
let bits: Uint8Array | null = null
export const solid = {
  ready: false,
  at(x: number, z: number) {
    if (!bits) return false
    const i = Math.floor(x - X),
      j = Math.floor(z - Z)
    if (i < 0 || j < 0 || i >= WIDE || j >= DEEP) return false
    const k = j * WIDE + i
    return (bits[k >> 3] >> (k & 7)) % 2 === 1
  },
  async load(root: string) {
    if (bits) return
    try {
      const got = new Uint8Array(await unpack(root + "solid.bin.gz"))
      if (got.length !== (WIDE * DEEP) / 8) return
      bits = got
      solid.ready = true
    } catch {
      // People just walk straight on, as they did before.
    }
  },
  // For tests.
  put(b: Uint8Array) {
    bits = b
    solid.ready = true
  },
}
const { floor, min, max, abs } = Math
const EVERY = 1.5
// How far to step aside at every point of a path, so whoever follows it goes
// round what is in the way rather than through it.
export function sidestep(
  at: (d: number, side: number, o: number[]) => void,
  long: number,
  side: number,
  room: number,
): { line: Float32Array | null; lost: number } {
  const n = floor(long / EVERY) + 2,
    want = new Float32Array(n),
    o = [0, 0, 0, 0]
  let any = false,
    last = 0,
    lost = 0
  const shut = (d: number, s: number) => {
    at(d, s, o)
    return solid.at(o[0], o[1])
  }
  for (let i = 0; i < n; i++) {
    const d = min(long, i * EVERY)
    if (!shut(d, side)) {
      last *= 0.5
      continue
    }
    // The nearest clear line, favouring the way they already leaned.
    let best = 0,
      cost = 1e9
    for (let k = 1; k <= 20; k++)
      for (const s of [k * 0.6, -k * 0.6]) {
        if (abs(side + s) > room) continue
        const c = abs(s) + abs(s - last) * 0.4
        if (c < cost && !shut(d, side + s)) {
          cost = c
          best = s
        }
      }
    if (best) {
      want[i] = last = best
      any = true
    } else lost++
  }
  if (!any) return { line: null, lost: lost / n }
  // Start leaning a few steps early, and ease back after.
  const wide = new Float32Array(n),
    out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    let v = want[i]
    for (let k = 1; k <= 2; k++) {
      const a = want[max(0, i - k)],
        b = want[min(n - 1, i + k)]
      if (abs(a) > abs(v)) v = a
      if (abs(b) > abs(v)) v = b
    }
    wide[i] = v
  }
  for (let i = 0; i < n; i++)
    out[i] = (wide[max(0, i - 1)] + wide[i] * 2 + wide[min(n - 1, i + 1)]) / 4
  // Nobody hops sideways: further out means setting off for it sooner.
  const most = EVERY * 0.75
  for (let i = 1; i < n; i++)
    out[i] = max(out[i - 1] - most, min(out[i - 1] + most, out[i]))
  for (let i = n - 2; i >= 0; i--) {
    const v = out[i + 1]
    if (abs(v) - most > abs(out[i]) || out[i] * v < 0)
      out[i] = max(v - most, min(v + most, out[i]))
  }
  return { line: out, lost: lost / n }
}
export const aside = (line: Float32Array | null, d: number) => {
  if (!line) return 0
  const u = max(0, d / EVERY),
    i = min(line.length - 2, floor(u)),
    f = min(1, u - i)
  return line[i] + (line[i + 1] - line[i]) * f
}

// The nearest clear spot to one that isn't, remembered for each metre.
const near = new Map<number, [number, number]>()
export function clear(x: number, z: number): [number, number] {
  const id = floor(x) * 4096 + floor(z)
  let v = near.get(id)
  if (!v) {
    v = [0, 0]
    find: for (let r = 1; r <= 5; r++)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2,
          u = Math.cos(a) * r,
          w = Math.sin(a) * r
        if (!solid.at(x + u, z + w)) {
          v = [u, w]
          break find
        }
      }
    near.set(id, v)
  }
  return v
}
