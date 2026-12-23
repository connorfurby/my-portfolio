// Works out where somebody can walk, for components/madison/walk.ts.
//
// Run it after changing any building, from the app folder:
//     node --max-old-space-size=8000 scripts/walk/make.mjs path/to/esbuild
// It needs python3 with Pillow to read the map. Writes public/map/walk.bin.gz.
//
// The city is cut into half-metre columns. Every triangle leaves a span in each
// column it crosses. A floor is walkable when nothing hangs between knee and head
// height above it, and only floors that can be reached on foot are kept, so
// there is nowhere to get stuck.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import zlib from "node:zlib"

const app = process.cwd(),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "walk-")),
  entry = path.join(app, ".walk-entry.ts")
fs.writeFileSync(
  entry,
  `export { buildCampus } from "./components/madison/campus"
export { takes } from "./components/madison/drive"
export { boards } from "./components/madison/spots"`,
)
try {
  execFileSync(process.argv[2], [
    entry,
    "--bundle",
    "--format=esm",
    "--platform=node",
    "--log-level=error",
    "--outfile=" + tmp + "/city.mjs",
  ])
} finally {
  fs.unlinkSync(entry)
}
const [w, h] = execFileSync("python3", [
  "-c",
  "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGBA');open(sys.argv[2],'wb').write(i.tobytes());print(*i.size)",
  "public/map/madison.png",
  tmp + "/map.raw",
])
  .toString()
  .split(" ")
  .map(Number)
const { buildCampus, takes, boards } = await import(tmp + "/city.mjs")
const bin = fs.readFileSync("public/map/madison.bin"),
  city = buildCampus(
    bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length),
    { pixels: new Uint8ClampedArray(fs.readFileSync(tmp + "/map.raw")), w, h },
  )
const { position: P, index: I, fx: F, height } = city

const CELL = 0.5,
  X0 = -3200,
  Z0 = -960,
  W = 7168,
  H = 3584,
  REACH = 78,
  // How high somebody steps, and how much room they need above that.
  STEP = 0.62,
  HEAD = 2.05
// Only near the rides. Beyond that the town is a sketch.
const inside = new Uint8Array(W * H),
  R = Math.round(REACH / CELL)
{
  const small = 8,
    seen = new Set()
  const stamp = (x, z, r) => {
    const cx = Math.round((x - X0) / CELL),
      cz = Math.round((z - Z0) / CELL)
    for (let j = Math.max(0, cz - r); j <= Math.min(H - 1, cz + r); j++) {
      const half = Math.floor(Math.sqrt(r * r - (j - cz) ** 2)),
        from = Math.max(0, cx - half),
        to = Math.min(W, cx + half + 1)
      if (to > from) inside.fill(1, j * W + from, j * W + to)
    }
  }
  for (const leg of ["work", "skills"]) {
    const { keys } = takes[leg]
    keys.forEach(({ pos: [x, y, z] }, i) => {
      if (y > 95) return
      const n = keys[i + 1]?.pos ?? [x, y, z],
        steps = Math.ceil(Math.hypot(n[0] - x, n[2] - z) / small) || 1
      for (let s = 0; s < steps; s++) {
        const u = x + ((n[0] - x) * s) / steps,
          v = z + ((n[2] - z) * s) / steps,
          k = Math.round(u / small) + ":" + Math.round(v / small)
        if (seen.has(k)) continue
        seen.add(k)
        stamp(u, v, R)
      }
    })
  }
}
const ground = new Float32Array(W * H).fill(-9)
let area = 0
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++)
    if (inside[j * W + i]) {
      ground[j * W + i] = height(X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL)
      area++
    }
console.log(
  "near the rides",
  ((area * CELL * CELL) / 1e4).toFixed(0),
  "hectares",
)

// ------------------------------------------------------------------ the spans
let room = 1 << 24,
  n = 0,
  low = new Float32Array(room),
  high = new Float32Array(room),
  flat = new Uint8Array(room),
  next = new Int32Array(room)
const head = new Int32Array(W * H).fill(-1)
const grow = () => {
  room *= 2
  const more = (a) => {
    const b = new a.constructor(room)
    b.set(a)
    return b
  }
  low = more(low)
  high = more(high)
  flat = more(flat)
  next = more(next)
}
function leave(c, a, b, f) {
  if (!inside[c]) return
  if (a > ground[c] + 48 || b < ground[c] - 3) return
  // Pieces of one wall mostly repeat each other.
  for (let s = head[c], k = 0; s >= 0 && k < 6; s = next[s], k++)
    if (flat[s] === f && low[s] <= a + 0.02 && high[s] >= b - 0.02) return
  if (n === room) grow()
  low[n] = a
  high[n] = b
  flat[n] = f
  next[n] = head[c]
  head[c] = n++
}
// Cuts a polygon at a line and keeps one side.
function cut(poly, axis, at, sign) {
  const out = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      u = (a[axis] - at) * sign,
      v = (b[axis] - at) * sign
    if (u >= 0) out.push(a)
    if (u >= 0 !== v >= 0) {
      const t = u / (u - v)
      out.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t))
    }
  }
  return out
}
for (let f = 0; f < I.length; f += 3) {
  const a = I[f] * 3,
    b = I[f + 1] * 3,
    c = I[f + 2] * 3,
    kind = F[I[f] * 4]
  // Party lasers don't stop anybody.
  if (kind > 7) continue
  const xs = [P[a], P[b], P[c]],
    ys = [P[a + 1], P[b + 1], P[c + 1]],
    zs = [P[a + 2], P[b + 2], P[c + 2]]
  const x0 = Math.floor((Math.min(...xs) - X0) / CELL),
    x1 = Math.floor((Math.max(...xs) - X0) / CELL),
    z0 = Math.floor((Math.min(...zs) - Z0) / CELL),
    z1 = Math.floor((Math.max(...zs) - Z0) / CELL)
  if (x1 < 0 || z1 < 0 || x0 >= W || z0 >= H) continue
  const ux = xs[1] - xs[0],
    uy = ys[1] - ys[0],
    uz = zs[1] - zs[0],
    vx = xs[2] - xs[0],
    vy = ys[2] - ys[0],
    vz = zs[2] - zs[0],
    nx = uy * vz - uz * vy,
    ny = uz * vx - ux * vz,
    nz = ux * vy - uy * vx,
    level = Math.abs(ny) > 0.62 * Math.hypot(nx, ny, nz) ? 1 : 0
  if (x0 === x1 && z0 === z1) {
    leave(z0 * W + x0, Math.min(...ys), Math.max(...ys), level)
    continue
  }
  let rows = [
    [xs[0], ys[0], zs[0]],
    [xs[1], ys[1], zs[1]],
    [xs[2], ys[2], zs[2]],
  ]
  for (let j = Math.max(0, z0); j <= Math.min(H - 1, z1); j++) {
    let strip = cut(rows, 2, Z0 + j * CELL, 1)
    strip = cut(strip, 2, Z0 + (j + 1) * CELL, -1)
    if (strip.length < 3) continue
    let l = 1e9,
      r = -1e9
    for (const q of strip) {
      l = Math.min(l, q[0])
      r = Math.max(r, q[0])
    }
    for (
      let i = Math.max(0, Math.floor((l - X0) / CELL));
      i <= Math.min(W - 1, Math.floor((r - X0) / CELL));
      i++
    ) {
      let bit = cut(strip, 0, X0 + i * CELL, 1)
      bit = cut(bit, 0, X0 + (i + 1) * CELL, -1)
      if (bit.length < 3) continue
      let lo = 1e9,
        hi = -1e9,
        // Slivers that only touch a corner of the cell don't count as floor.
        s = 0
      for (let k = 0; k < bit.length; k++) {
        const q = bit[k],
          o = bit[(k + 1) % bit.length]
        lo = Math.min(lo, q[1])
        hi = Math.max(hi, q[1])
        s += q[0] * o[2] - o[0] * q[2]
      }
      if (level && Math.abs(s) < 0.02) continue
      leave(j * W + i, lo, hi, level)
    }
  }
}
console.log("spans", n)

// ------------------------------------------------------------- standing room
// The floors in one column, lowest first.
const spare = new Map()
function floors(c) {
  let list = spare.get(c)
  if (list) return list
  list = []
  if (!inside[c]) return list
  const tops = ground[c] > 0.25 ? [ground[c]] : []
  for (let s = head[c]; s >= 0; s = next[s]) if (flat[s]) tops.push(high[s])
  tops.sort((a, b) => a - b)
  for (const y of tops) {
    let free = true
    for (let s = head[c]; s >= 0 && free; s = next[s])
      if (high[s] > y + STEP && low[s] < y + HEAD) free = false
    if (!free) continue
    // Of two floors a step apart, the upper one is the one underfoot.
    if (list.length && y - list[list.length - 1] < STEP) list.pop()
    list.push(y)
  }
  spare.set(c, list)
  return list
}
const cellAt = (x, z) =>
  Math.floor((z - Z0) / CELL) * W + Math.floor((x - X0) / CELL)
const taken = new Map(),
  queue = []
function reach(c, y) {
  let was = taken.get(c)
  if (!was) taken.set(c, (was = []))
  if (was.some((v) => Math.abs(v - y) < 0.05)) return
  was.push(y)
  queue.push(c, y)
}
function flood() {
  for (let q = 0; q < queue.length; q += 2) {
    const c = queue[q],
      y = queue[q + 1]
    for (const d of [1, -1, W, -W])
      for (const v of floors(c + d))
        if (Math.abs(v - y) <= STEP) reach(c + d, v)
  }
  queue.length = 0
}
// Starts from the street, then from inside the rooms, in case a door is shut.
const starts = [
  ["State Street", -700, -14],
  ["Langdon Street", -760, -84],
  ["Library Mall", -1186, -60],
  ["Bascom Hill", -1530, -72],
  ["University Avenue", -1700, 168],
]
for (const b of boards)
  if (b.leg !== "contact") starts.push([b.id, b.stand[0], b.stand[1], b.eye])
const report = []
for (const [name, x, z, eye] of starts) {
  let best = null
  for (let r = 0; r < 14 && !best; r++)
    for (let j = -r; j <= r && !best; j++)
      for (let i = -r; i <= r && !best; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue
        const c = cellAt(x + i * CELL, z + j * CELL)
        for (const y of floors(c))
          if (eye === undefined || (y < eye && y > eye - 6)) best = [c, y]
      }
  if (!best) {
    report.push(name + ": nowhere to stand")
    continue
  }
  const known = taken.get(best[0])?.some((v) => Math.abs(v - best[1]) < 0.05)
  report.push(name + (known ? ": on foot" : ": its own start"))
  if (known) continue
  reach(...best)
  const before = taken.size
  flood()
  report.push("   +" + ((taken.size - before) * CELL * CELL).toFixed(0) + " m²")
}
console.log(report.join("\n"))

// Bare ground right under a floor somebody can also stand on is only the dirt
// below a building.
let buried = 0
taken.forEach((list, c) => {
  const i = list.findIndex((y) => Math.abs(y - ground[c]) < 0.01)
  if (i >= 0 && list.some((y) => y > list[i] + STEP && y < list[i] + 3.4)) {
    list.splice(i, 1)
    buried++
  }
})
console.log("buried", buried)
// Whether something hangs low enough overhead to be in a camera's way.
const LOW = 4.4
const snug = (c, y) => {
  for (let s = head[c]; s >= 0; s = next[s])
    if (high[s] > y + HEAD && low[s] < y + LOW) return true
  return false
}

// ------------------------------------------------------------------- packing
const T = 32,
  tiles = []
for (let tz = 0; tz < H / T; tz++)
  for (let tx = 0; tx < W / T; tx++) {
    const columns = []
    let most = 0
    for (let j = 0; j < T; j++)
      for (let i = 0; i < T; i++) {
        const c = (tz * T + j) * W + tx * T + i,
          list = (taken.get(c) ?? []).slice().sort((a, b) => a - b)
        columns.push([c, list])
        most = Math.max(most, list.length)
      }
    for (let layer = 0; layer < Math.min(most, 8); layer++) {
      const hs = columns
          .map(([, l]) => l[layer])
          .filter((v) => v !== undefined),
        base = Math.floor(Math.min(...hs) * 10)
      const data = new Uint8Array(T * T + (T * T) / 8)
      columns.forEach(([c, l], k) => {
        const v = l[layer]
        if (v !== undefined) {
          const u = Math.round(v * 10) - base + 2
          data[k] = u < 256 ? u : 0
          if (snug(c, v)) data[T * T + (k >> 3)] |= 1 << (k & 7)
        } else if (!layer) {
          // Too low to stand in, but the camera sees over it.
          let open = true
          const g = Math.max(0, ground[c])
          for (let s = head[c]; s >= 0 && open; s = next[s])
            if (high[s] > g + 1.7 && low[s] < g + 4.2) open = false
          data[k] = open ? 1 : 0
        }
      })
      tiles.push({ id: tz * (W / T) + tx, layer, base, data })
    }
  }
// Heights, then a bit for each column with something low above it.
const EACH = T * T + (T * T) / 8,
  out = Buffer.alloc(16 + tiles.length * (8 + EACH))
out.writeInt32LE(X0, 0)
out.writeInt32LE(Z0, 4)
out.writeInt32LE(W / T, 8)
out.writeInt32LE(tiles.length, 12)
tiles.forEach((t, i) => {
  const o = 16 + i * 8
  out.writeInt32LE(t.id, o)
  out.writeInt16LE(t.base, o + 4)
  out.writeInt16LE(t.layer, o + 6)
  let was = 0
  t.data.forEach((v, k) => {
    out[16 + tiles.length * 8 + i * EACH + k] = k < T * T ? (v - was) & 255 : v
    was = v
  })
})
const packed = zlib.gzipSync(out, { level: 9 })
fs.writeFileSync("public/map/walk.bin.gz", packed)
console.log(tiles.length, "tiles,", (packed.length / 1024).toFixed(0), "KB")
fs.rmSync(tmp, { recursive: true })
