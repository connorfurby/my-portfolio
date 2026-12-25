// Goes over every metre of the walkable map and says where somebody could end up
// that they shouldn't: shut in a pocket, deep under a roof with nothing built
// inside, or below the ground. Then drives a car down the middle of every street.
//     bash scripts/dev/sim.sh scripts/stuck/sweep.ts
import fs from "node:fs"
import zlib from "node:zlib"
import { footing, openSpot } from "../../components/madison/feet"
import { floorAt } from "../../components/madison/ground"
import { circuits } from "../../components/madison/circuits"
import { readStreets } from "../../components/madison/streets"
import { topsOf } from "../../components/madison/tops"
import { loadGround, type Ground } from "../../components/madison/walk"
import { fits } from "../../components/madison/wheels"

const g_ = globalThis as unknown as { fetch: unknown }
g_.fetch = async () => ({
  ok: true,
  arrayBuffer: async () => {
    const b = fs.readFileSync("public/map/walk.bin.gz")
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
  },
})
const { hypot, ceil, cos, sin, atan2, round, abs } = Math
const X0 = -3200,
  Z0 = -960,
  W = 3712,
  D = 1790
const tops = () => {
  const v = new Uint8Array(
    zlib.gunzipSync(fs.readFileSync("public/map/tops.bin.gz")),
  )
  for (let j = 0; j < 1050; j++)
    for (let k = j * 2650 + 1; k < (j + 1) * 2650; k++)
      v[k] = (v[k] + v[k - 1]) & 255
  return topsOf(v)
}
type Lump = { n: number; x: number; z: number; y: number }
// Cells that touch, gathered together, biggest first.
function lumps(on: Uint8Array, y: Float32Array, least: number): Lump[] {
  const seen = new Uint8Array(W * D),
    out: Lump[] = [],
    stack: number[] = []
  for (let s = 0; s < on.length; s++) {
    if (!on[s] || seen[s]) continue
    seen[s] = 1
    stack.push(s)
    let n = 0,
      sx = 0,
      sz = 0
    while (stack.length) {
      const k = stack.pop()!,
        i = k % W,
        j = (k - i) / W
      n++
      sx += i
      sz += j
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = i + a,
          v = j + b,
          q = v * W + u
        if (u < 0 || v < 0 || u >= W || v >= D || seen[q] || !on[q]) continue
        seen[q] = 1
        stack.push(q)
      }
    }
    if (n >= least)
      out.push({
        n,
        x: X0 + round(sx / n),
        z: Z0 + round(sz / n),
        y: y[s],
      })
  }
  return out.sort((a, b) => b.n - a.n)
}
const tell = (name: string, list: Lump[], many = 25) => {
  console.log(`${name}: ${list.length}`)
  list
    .slice(0, many)
    .forEach((l) =>
      console.log(`   ${l.x},${l.z}  ${l.n} m²  floor ${l.y.toFixed(1)}`),
    )
}
const main = async () => {
  const g: Ground = await loadGround(),
    t = tops(),
    low = new Float32Array(W * D).fill(NaN)
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const v = g.low(X0 + i + 0.25, Z0 + j + 0.25)
      if (v !== null) low[j * W + i] = v
    }
  // -------------------------------------------------- everywhere on foot
  // Out from the Capitol lawn over every floor, not only the lowest, half a
  // metre at a time so a gate counts as a way through.
  const FW = W * 2,
    LAYERS = 3,
    got = new Uint8Array(W * D),
    been = new Float32Array(FW * D * 2 * LAYERS).fill(NaN),
    fresh = (i: number, j: number, h: number) => {
      const k = (j * FW + i) * LAYERS
      for (let l = 0; l < LAYERS; l++) {
        if (Number.isNaN(been[k + l])) {
          been[k + l] = h
          got[(j >> 1) * W + (i >> 1)] = 1
          return true
        }
        if (abs(been[k + l] - h) < 0.7) return false
      }
      return false
    }
  let open: number[] = []
  const [sx, sy, sz] = openSpot(g, -120, 30)!
  open.push(round((sx - X0) * 2), round((sz - Z0) * 2), sy)
  while (open.length) {
    const ring = open
    open = []
    for (let q = 0; q < ring.length; q += 3)
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const i = ring[q] + a,
          j = ring[q + 1] + b
        if (i < 0 || j < 0 || i >= FW || j >= D * 2) continue
        const h = footing(g, X0 + i / 2, Z0 + j / 2, ring[q + 2])
        if (h !== null && fresh(i, j, h)) open.push(i, j, h)
      }
  }
  const shut = new Uint8Array(W * D),
    deep = new Uint8Array(W * D),
    under = new Uint8Array(W * D)
  let floors = 0
  for (let j = 6; j < D - 6; j++)
    for (let i = 6; i < W - 6; i++) {
      const k = j * W + i,
        h = low[k]
      // The lake is its own business.
      if (Number.isNaN(h) || h < 7) continue
      floors++
      const x = X0 + i + 0.25,
        z = Z0 + j + 0.25
      if (!got[k] && footing(g, x, z, h) !== null) shut[k] = 1
      if (h > 1 && h < floorAt(x, z) - 1.6) under[k] = 1
      // Building overhead here and for four metres every way.
      const over = (u: number, w: number) =>
        t.tall(u, w) > 3.5 + (h - floorAt(x, z))
      if (
        over(x, z) &&
        over(x + 4, z) &&
        over(x - 4, z) &&
        over(x, z + 4) &&
        over(x, z - 4)
      )
        deep[k] = 1
    }
  console.log(
    `${floors} m² of floor, ${got.reduce((a, v) => a + v, 0)} reached on foot`,
  )
  tell("shut in", lumps(shut, low, 3))
  tell("deep under a roof", lumps(deep, low, 6))
  tell("below the ground", lumps(under, low, 6))
  // ------------------------------------------------------- every street
  const raw = fs.readFileSync("public/map/streets.bin"),
    bad: Record<string, string[]> = {},
    say = (what: string, x: number, z: number) => {
      const list = (bad[what] ??= []),
        id = `${round(x / 6) * 6},${round(z / 6) * 6}`
      if (!list.includes(id)) list.push(id)
    }
  const roads: [string, [number, number][]][] = [
    ...readStreets(
      raw.buffer.slice(
        raw.byteOffset,
        raw.byteOffset + raw.length,
      ) as ArrayBuffer,
    )
      .filter((s) => s.half > 2.9)
      .map((s): [string, [number, number][]] => ["street", s.line]),
    ...circuits.map((c): [string, [number, number][]] => [
      "race " + c.id,
      c.path as [number, number][],
    ]),
  ]
  for (const [name, p] of roads) {
    let last: number | null = null
    for (let q = 1; q < p.length; q++) {
      const [a, e] = p[q - 1],
        [u, w] = p[q],
        n = ceil(hypot(u - a, w - e)),
        yaw = atan2(u - a, w - e)
      for (let k = 0; k < n; k++) {
        const x = a + ((u - a) * k) / n,
          z = e + ((w - e) * k) / n,
          h = g.low(x, z)
        // Off the edge of the map.
        if (x < X0 + 12 || x > 495 || z < Z0 + 12 || z > 815) {
          last = null
          continue
        }
        if (h !== null && last !== null && abs(h - last) > 0.66)
          say(name + " jumps", x, z)
        last = h
        let way = false
        for (const off of [0, 2, -2, 4, -4])
          way ||= fits(
            (r, s) => g.floor(r, s, (h ?? 0) + 1) !== null,
            { x, z, yaw, long: 2.3, wide: 0.95 },
            x + cos(yaw) * off,
            z - sin(yaw) * off,
            yaw,
          )
        if (!way) say(name + " blocked right across", x, z)
      }
    }
  }
  Object.entries(bad).forEach(([k, v]) =>
    console.log(`${k}: ${v.length}   ${v.slice(0, 30).join("  ")}`),
  )
  if (!Object.keys(bad).length) console.log("every street is clear")
}
main()
