// Works out where somebody can walk, for components/madison/walk.ts.
//
// Run it after changing any building and after scripts/tidy, from the app folder:
//     node --max-old-space-size=8000 scripts/walk/make.mjs path/to/esbuild
// It needs python3 with Pillow to read the map. Writes public/map/walk.bin.gz.
//
// The city is cut into half-metre columns. Every triangle leaves a span in each
// column it crosses. A floor is walkable when nothing hangs between knee and head
// height above it, and only floors that can be reached on foot are kept, so
// there is nowhere to get stuck.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "../tidy/city.mjs"

const look = process.argv.includes("--look"),
  { boards, places, story, takes, marks, ...made } = await city(
    process.argv[2],
    new Int32Array(
      new Uint8Array(zlib.gunzipSync(fs.readFileSync("public/map/tidy.bin.gz")))
        .buffer,
    ),
  ),
  { position: P, index: I, fx: F, height } = made

const CELL = 0.5,
  X0 = -3200,
  Z0 = -960,
  W = 7424,
  H = 3584,
  // How high somebody steps, and how much room they need above that.
  STEP = 0.62,
  HEAD = 2.4
const inside = new Uint8Array(W * H)
{
  // All of it, up to a strip along the edge. It used to be the streets round the
  // rides, and the seams between those were walls nobody could see.
  for (let j = 12; j < H - 12; j++) inside.fill(1, j * W + 12, (j + 1) * W - 6)
}
const ground = new Float32Array(W * H).fill(-9)
let area = 0
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++)
    if (inside[j * W + i]) {
      const x = X0 + (i + 0.5) * CELL,
        z = Z0 + (j + 0.5) * CELL
      // Dug out under the Bakke and the football field, as in campus.ts.
      ground[j * W + i] = Math.min(
        x > -3045 && x < -2835 && z > -345 && z < -225
          ? 6
          : Math.abs(x + 2322) < 72 && Math.abs(z - 521) < 96
            ? height(-2322, 521) - 2.4
            : 1e9,
        height(x, z),
      )
      area++
    }
console.log("open", ((area * CELL * CELL) / 1e4).toFixed(0), "hectares")

// ------------------------------------------------------------------ the spans
let room = 1 << 24,
  n = 0,
  low = new Float32Array(room),
  high = new Float32Array(room),
  flat = new Uint8Array(room),
  next = new Int32Array(room),
  // The corner each span came from.
  src = new Int32Array(room)
const head = new Int32Array(W * H).fill(-1)
const grow = () => {
  room = Math.ceil(room * 1.2)
  const more = (a) => {
    const b = new a.constructor(room)
    b.set(a)
    return b
  }
  low = more(low)
  high = more(high)
  flat = more(flat)
  next = more(next)
  src = more(src)
}
let piece = 0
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
  src[n] = piece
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
  piece = I[f]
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
// Streets and pavements, as opposed to roofs and awnings.
const paved = (s) => F[src[s] * 4] === 3
// The floors in one column, lowest first.
// Worked out once each and kept end to end in one array: fourteen million small
// lists were more than the machine could hold.
const from_ = new Int32Array(W * H).fill(-1),
  many = new Uint8Array(W * H),
  none = []
let kept = new Float32Array(1 << 24),
  used = 0
// Bare earth with a building standing on it: the inside of a shell nobody
// furnished. Eaves, porches and footbridges are narrower than this and are let
// off. The Bakke and the stadium are dug out and have floors of their own.
const shell = new Uint8Array(W * H)
{
  const over = new Uint8Array(W * H),
    dug = (x, z) =>
      (x > -3045 && x < -2835 && z > -345 && z < -225) ||
      (Math.abs(x + 2322) < 110 && Math.abs(z - 521) < 140)
  for (let c = 0; c < W * H; c++) {
    if (!inside[c]) continue
    for (let s = head[c]; s >= 0; s = next[s])
      if (flat[s] && low[s] > ground[c] + 2.9) {
        over[c] = 1
        break
      }
  }
  // Streets go under things: Nolen Drive under Monona Terrace, for one.
  const open = new Uint8Array(W * H),
    raw = fs.readFileSync("public/map/streets.bin")
  for (let n = raw.readUInt16LE(0), at = 2; n > 0; n--) {
    const half = raw[at] / 10 + 5,
      count = raw.readUInt16LE(at + 2),
      r = Math.ceil(half / CELL)
    at += 4
    let last = null
    for (let i = 0; i < count; i++, at += 4) {
      const to = [raw.readInt16LE(at) / 4, raw.readInt16LE(at + 2) / 4],
        long = last ? Math.hypot(to[0] - last[0], to[1] - last[1]) : 0
      for (let d = 0; d <= long; d += 2) {
        const t = long ? d / long : 0,
          x = last ? last[0] + (to[0] - last[0]) * t : to[0],
          z = last ? last[1] + (to[1] - last[1]) * t : to[1],
          u = Math.floor((x - X0) / CELL),
          v = Math.floor((z - Z0) / CELL)
        if (u < 0 || v < 0 || u >= W || v >= H) continue
        if (!over[v * W + u] && !over[Math.min(W * H - 1, v * W + u + r)])
          continue
        for (let b = Math.max(0, v - r); b <= Math.min(H - 1, v + r); b++)
          open.fill(
            1,
            b * W + Math.max(0, u - r),
            b * W + Math.min(W, u + r + 1),
          )
      }
      last = to
    }
  }
  // In by three metres from every edge, then back out again.
  const R = 6
  let bare = 0
  for (let j = R; j < H - R; j++)
    for (let i = R; i < W - R; i++) {
      const c = j * W + i
      if (!over[c] || dug(X0 + i * CELL, Z0 + j * CELL)) continue
      let deep = true
      for (let a = -R; a <= R && deep; a += 2)
        deep =
          over[c + a] === 1 &&
          over[c + a * W] === 1 &&
          over[c + a * W + a] === 1 &&
          over[c + a * W - a] === 1
      if (!deep) continue
      bare++
      for (let b = -R; b <= R; b++)
        for (let a = -R; a <= R; a++)
          if (over[c + b * W + a] && !open[c + b * W + a])
            shell[c + b * W + a] = 1
    }
  console.log("under buildings", (bare * CELL * CELL).toFixed(0), "m²")
}
function floors(c) {
  if (!inside[c]) return none
  if (from_[c] >= 0) {
    const list = []
    for (let i = 0; i < many[c]; i++) list.push(kept[from_[c] + i])
    return list
  }
  const list = []
  const tops = ground[c] > 0.25 ? [ground[c]] : []
  for (let s = head[c]; s >= 0; s = next[s]) if (flat[s]) tops.push(high[s])
  tops.sort((a, b) => a - b)
  for (const y of tops) {
    // Nor is anything the hill has swallowed.
    if (y < ground[c] - 0.3) continue
    let free = true
    // Dirt under a deck, a porch or a street isn't somewhere to walk, and
    // neither is a pavement with another one over it.
    const dirt = Math.abs(y - ground[c]) < 0.05
    if (dirt && shell[c]) continue
    for (let s = head[c]; s >= 0 && free; s = next[s])
      if (
        flat[s] &&
        low[s] > y + STEP &&
        low[s] < (dirt ? ground[c] : y) + 5 &&
        (dirt
          ? low[s] < y + 2.9 || F[src[s] * 4] > 2
          : paved(s) && low[s] < ground[c] + 5)
      )
        free = false
    for (let s = head[c]; s >= 0 && free; s = next[s])
      if (high[s] > y + STEP && low[s] < y + HEAD) free = false
    if (!free) continue
    // Of two floors a step apart, the upper one is the one underfoot.
    if (list.length && y - list[list.length - 1] < STEP) list.pop()
    list.push(y)
  }
  if (list.length > 16) list.length = 16
  if (used + 16 > kept.length) {
    const more = new Float32Array(Math.ceil(kept.length * 1.3))
    more.set(kept)
    kept = more
  }
  from_[c] = used
  many[c] = list.length
  for (let i = 0; i < list.length; i++) list[i] = kept[used++] = list[i]
  return floors(c)
}
const cellAt = (x, z) =>
  Math.floor((z - Z0) / CELL) * W + Math.floor((x - X0) / CELL)
// Which of a column's floors somebody can get to, one bit each.
const been = new Uint16Array(W * H),
  taken = {
    size: 0,
    get(c) {
      return been[c]
        ? floors(c).filter((_, i) => (been[c] >> i) & 1)
        : undefined
    },
    forEach(use) {
      for (let c = 0; c < W * H; c++) if (been[c]) use(taken.get(c), c)
    },
  }
let queue = []
function reach(c, y) {
  const i = floors(c).findIndex((v) => Math.abs(v - y) < 0.05)
  if (i < 0 || (been[c] >> i) & 1) return
  if (!been[c]) taken.size++
  been[c] |= 1 << i
  queue.push(c, y)
}
function flood() {
  // Outward a ring at a time, so the waiting list stays short.
  while (queue.length) {
    const ring = queue
    queue = []
    for (let q = 0; q < ring.length; q += 2) {
      const c = ring[q],
        y = ring[q + 1]
      for (const d of [1, -1, W, -W])
        for (const v of floors(c + d))
          if (Math.abs(v - y) <= STEP) reach(c + d, v)
    }
  }
}
// Starts from the street, then from inside the rooms, in case a door is shut.
const starts = [
  ["State Street", -700, -14],
  ["Langdon Street", -760, -84],
  ["Library Mall", -1186, -60],
  ["Bascom Hill", -1530, -72],
  ["University Avenue", -1700, 168],
  ["Camp Randall", -2322, 500],
  ["Dayton Street", -1000, 432],
  ["Kohl Center", -1030, 470],
  ["West Washington", -330, 330],
  ["Regent Street", -1500, 690],
]
for (const b of boards)
  if (b.leg !== "contact") starts.push([b.id, b.stand[0], b.stand[1], b.eye])
const report = [],
  origins = []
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
  origins.push(best)
  if (known) continue
  reach(...best)
  const before = taken.size
  flood()
  report.push("   +" + ((taken.size - before) * CELL * CELL).toFixed(0) + " m²")
}
console.log(report.join("\n"))
// All of that was for a point. Somebody has shoulders, so it is done again two
// columns wide, and whatever only a cat could have got to is taken out. What is
// left has no pockets in it.
{
  const fits = new Uint16Array(W * H),
    keep = new Uint16Array(W * H),
    // The nearest of a column's floors that was reached, to one at some height.
    near = (c, y) => {
      for (let i = 0; i < many[c]; i++)
        if ((been[c] >> i) & 1 && Math.abs(kept[from_[c] + i] - y) <= STEP)
          return i
      return -1
    },
    // Where all four columns of a square metre have it, that is standing room.
    room = (c, i) => {
      const y = kept[from_[c] + i]
      return (
        near(c + 1, y) >= 0 && near(c + W, y) >= 0 && near(c + W + 1, y) >= 0
      )
    }
  let line = []
  const visit = (c, i) => {
    if ((fits[c] >> i) & 1 || !room(c, i)) return
    fits[c] |= 1 << i
    const y = kept[from_[c] + i]
    keep[c] |= 1 << i
    for (const d of [1, W, W + 1]) keep[c + d] |= 1 << near(c + d, y)
    line.push(c, i)
  }
  for (const [c, y] of origins)
    for (let j = -8; j <= 8; j++)
      for (let i = -8; i <= 8; i++) {
        const q = c + j * W + i,
          k = many[q] ? near(q, y) : -1
        if (k >= 0) visit(q, k)
      }
  while (line.length) {
    const ring = line
    line = []
    for (let q = 0; q < ring.length; q += 2) {
      const c = ring[q],
        y = kept[from_[c] + ring[q + 1]]
      for (const d of [1, -1, W, -W]) {
        const k = near(c + d, y)
        if (k >= 0) visit(c + d, k)
      }
    }
  }
  let gone = 0
  taken.size = 0
  for (let c = 0; c < W * H; c++) {
    if (been[c] && !keep[c]) gone++
    been[c] &= keep[c]
    if (been[c]) taken.size++
  }
  console.log("too narrow for anybody", (gone * CELL * CELL).toFixed(0), "m²")
}

if (look) {
  // Floors with a sheet of something just over them.
  const from = (v) => {
      let n = ""
      for (const [name, at] of marks) if (at <= v) n = name
      return n.replace("build", "")
    },
    spots = new Map(),
    sunk = new Map()
  taken.forEach((list, c) => {
    for (const y of list) {
      if (y < ground[c] - 0.25) {
        const k = [
            Math.round((X0 + (c % W) * CELL) / 25) * 25,
            Math.round((Z0 + Math.floor(c / W) * CELL) / 25) * 25,
          ].join(),
          o = sunk.get(k) ?? [0, 0]
        o[0]++
        o[1] = Math.max(o[1], ground[c] - y)
        sunk.set(k, o)
      }
      let best = null
      for (let s = head[c]; s >= 0; s = next[s])
        if (
          flat[s] &&
          low[s] > y + STEP &&
          low[s] < y + 4 &&
          low[s] < ground[c] + 5
        )
          if (best === null || low[s] < low[best]) best = s
      if (best === null) continue
      const x = X0 + (c % W) * CELL,
        z = Z0 + Math.floor(c / W) * CELL,
        k = [
          from(src[best]),
          F[src[best] * 4],
          Math.round(x / 20),
          Math.round(z / 20),
        ].join(),
        o = spots.get(k) ?? { n: 0, x: 0, z: 0, up: 0, dirt: 0 }
      o.n++
      o.x += x
      o.z += z
      o.up += low[best] - y
      o.dirt += Math.abs(y - ground[c]) < 0.05 ? 1 : 0
      spots.set(k, o)
    }
  })
  console.log(
    "below the ground",
    [...sunk]
      .sort((a, b) => b[1][0] - a[1][0])
      .slice(0, 60)
      .map(([k, o]) => `${k}: ${o[0] / 4}m2 ${o[1].toFixed(1)}`)
      .join(" | "),
  )
  ;[...spots]
    .sort((a, b) => b[1].n - a[1].n)
    .slice(0, 90)
    .forEach(([k, o]) =>
      console.log(
        k.split(",").slice(0, 2).join(" kind "),
        "at",
        (o.x / o.n).toFixed(0),
        (o.z / o.n).toFixed(0),
        (o.n / 4).toFixed(0) + " m2",
        "gap",
        (o.up / o.n).toFixed(1),
        "dirt",
        (o.dirt / o.n).toFixed(1),
      ),
    )
  process.exit()
}
// Everywhere the walk or the story sets somebody down has to have a floor.
{
  const points = [],
    gather = (name, v) => {
      if (!v || typeof v !== "object") return
      if (Array.isArray(v.at) && v.at.length === 2 && !v.room)
        points.push([v.name ?? name, ...v.at])
      for (const o of Object.values(v)) gather(v.name ?? name, o)
    }
  places.forEach((p) => gather(p.name, p))
  gather("story", story)
  const lost = points.filter(([, x, z]) => {
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        if (taken.get(cellAt(x + i, z + j))?.length) return false
    return true
  })
  console.log(points.length, "places to stand,", lost.length, "without a floor")
  lost.forEach((l) => console.log("  NO FLOOR", ...l))
  if (lost.length) process.exitCode = 1
}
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

// ---------------------------------------------------- where townspeople can't go
// One bit for every metre: walls, benches, planters and trunks. Small enough to
// load for everyone, so nobody in the street walks through anything.
{
  const wide = 3440,
    deep = 1584,
    x0 = -3200,
    z0 = -760,
    bits = new Uint8Array((wide * deep) / 8)
  let shut = 0
  for (let j = 0; j < deep; j++)
    for (let i = 0; i < wide; i++) {
      let known = 0,
        clear = 0
      for (const u of [0.25, 0.75])
        for (const v of [0.25, 0.75]) {
          const c = cellAt(x0 + i + u, z0 + j + v)
          if (!inside[c]) continue
          known++
          if (taken.get(c)?.some((y) => Math.abs(y - ground[c]) < 1.5)) clear++
        }
      if (known > 2 && clear < 2) {
        bits[(j * wide + i) >> 3] |= 1 << ((j * wide + i) & 7)
        shut++
      }
    }
  const S = made.sprites
  for (let k = 0; k < S.length; k += 5) {
    if (S[k + 4] > 7.5) continue
    const i = Math.floor(S[k] - x0),
      j = Math.floor(S[k + 2] - z0)
    if (i >= 0 && j >= 0 && i < wide && j < deep)
      bits[(j * wide + i) >> 3] |= 1 << ((j * wide + i) & 7)
  }
  const small = zlib.gzipSync(bits, { level: 9 })
  fs.writeFileSync("public/map/solid.bin.gz", small)
  console.log("solid", shut, "m²,", (small.length / 1024).toFixed(0), "KB")
}
