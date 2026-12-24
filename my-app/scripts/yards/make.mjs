// Finds the back yards and the parking stalls that have nothing in them, so
// components/madison/yards.ts can fence the first and fill some of the second.
//
// Run it after moving houses, paths or streets, then bake again. From the app
// folder:
//     node --max-old-space-size=7000 scripts/yards/make.mjs path/to/esbuild
// Writes components/madison/yardlist.ts. The walking map has to be one without
// any yards in it, so empty both lists there and bake before running this.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import zlib from "node:zlib"
import { pathToFileURL } from "node:url"
import { city } from "../tidy/city.mjs"

const { hypot, min, max, floor, round, abs, cos, sin, atan2 } = Math
const made = await city(process.argv[2]),
  { lines, floor: cover, sprites, height, takes, places } = made
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yards-"))
fs.writeFileSync(
  ".yards-entry.ts",
  `export { loadGround } from "./components/madison/walk"
export { topsOf } from "./components/madison/tops"
export { pois } from "./components/madison/atlas"
export { doors } from "./components/madison/interiors"
export { courses } from "./components/madison/rides"
export { onLangdon } from "./components/madison/langdon"
export { onDorm } from "./components/madison/dorm"
export { COLS, LINES } from "./components/madison/streets"`,
)
execFileSync(process.argv[2], [
  ".yards-entry.ts",
  "--bundle",
  "--format=esm",
  "--platform=node",
  "--log-level=error",
  "--outfile=" + tmp + "/kit.mjs",
])
fs.unlinkSync(".yards-entry.ts")
globalThis.fetch = async () => ({
  ok: true,
  arrayBuffer: async () => {
    const b = fs.readFileSync("public/map/walk.bin.gz")
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
  },
})
const kit = await import(pathToFileURL(tmp + "/kit.mjs").href),
  walk = await kit.loadGround(),
  raw = new Uint8Array(
    zlib.gunzipSync(fs.readFileSync("public/map/tops.bin.gz")),
  )
for (let j = 0; j < 1050; j++)
  for (let k = j * 2650 + 1; k < (j + 1) * 2650; k++)
    raw[k] = (raw[k] + raw[k - 1]) & 255
const tops = kit.topsOf(raw),
  { COLS, LINES } = kit

// ------------------------------------------------------------ what is where
const texel = (x, z) => {
    const i = floor((x + 3600) / 2.5),
      j = floor((z - Z0) / 2.5)
    return i < 0 || j < 0 || i >= COLS || j >= LINES ? -1 : (j * COLS + i) * 4
  },
  Z0 = +/Z0 = (-?\d+)/.exec(
    fs.readFileSync("components/madison/streets.ts", "utf8"),
  )[1],
  past = (n) => (lines[n + 1] - 128) / 7,
  foot = (n) => (cover[n + 3] - 128) / 24
const BIN = 4,
  bins = new Map(),
  put = (x, z, r) => {
    for (let i = floor((x - r) / BIN); i <= floor((x + r) / BIN); i++)
      for (let j = floor((z - r) / BIN); j <= floor((z + r) / BIN); j++) {
        const k = i * 8192 + j
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push([x, z, r])
      }
  },
  taken = (x, z) =>
    (bins.get(floor(x / BIN) * 8192 + floor(z / BIN)) ?? []).some(
      ([a, b, r]) => hypot(a - x, b - z) < r,
    )
for (let i = 0; i < sprites.length; i += 5) put(sprites[i], sprites[i + 2], 1.1)
for (const p of kit.pois()) {
  put(p.at[0], p.at[1], 6)
  if (p.stand) put(p.stand[0], p.stand[1], 6)
}
for (const d of kit.doors()) put(d.door[0], d.door[1], 6)
for (const p of places ?? []) if (p.at) put(p.at[0], p.at[1], 6)
for (const c of kit.courses)
  for (const [x, z] of [...(c.road ?? []), ...c.gates]) put(x, z, 7)
for (const leg of Object.values(takes))
  leg.keys.forEach(({ pos: [x, y, z] }, i) => {
    if (y > 60) return
    const n = leg.keys[i + 1]?.pos ?? [x, y, z],
      s = max(1, floor(hypot(n[0] - x, n[2] - z) / 3))
    for (let k = 0; k < s; k++)
      put(x + ((n[0] - x) * k) / s, z + ((n[2] - z) * k) / s, 5)
  })
// Open ground at its own level, with nothing standing on it or hanging over it.
const open = (x, z, near = false) => {
  const low = walk.low(x, z)
  return (
    low !== null &&
    abs(low - height(x, z)) < 0.5 &&
    // Its squares are two metres wide, so next to a wall they say wall.
    (near || tops.tall(x, z) < 0.6) &&
    !taken(x, z) &&
    !kit.onLangdon(x, z) &&
    !kit.onDorm(x, z)
  )
}
const grass = (x, z) => {
  const n = texel(x, z)
  return n >= 0 && cover[n + 1] < 128 && past(n) > 1.2 && foot(n) > 0.35
}

// ------------------------------------------------------------------ houses
const data = fs.readFileSync("public/map/madison.bin"),
  count = data.readUInt16LE(0),
  yards = [],
  used = new Set(),
  key = (x, z) => floor(x * 2) * 65536 + floor(z * 2)
let at = 4,
  houses = 0
for (let i = 0; i < count; i++) {
  const n = data[at],
    spec = data[at + 1]
  at += 4
  const p = []
  for (let k = 0; k < n; k++, at += 4)
    p.push([data.readInt16LE(at) / 4, data.readInt16LE(at + 2) / 4])
  if (!(spec & 1) || p[0][0] > 7000) continue
  // The box that lines up with its longest wall.
  let best = 0,
    turn = 0
  p.forEach(([x, z], j) => {
    const [u, v] = p[(j + 1) % n],
      l = hypot(u - x, v - z)
    if (l > best) {
      best = l
      turn = atan2(v - z, u - x)
    }
  })
  const c = cos(turn),
    s = sin(turn),
    a = p.map(([x, z]) => x * c + z * s),
    b = p.map(([x, z]) => z * c - x * s),
    U = (min(...a) + max(...a)) / 2,
    V = (min(...b) + max(...b)) / 2,
    x = U * c - V * s,
    z = V * c + U * s,
    w = max(...a) - min(...a),
    d = max(...b) - min(...b)
  if (w * d < 55 || w * d > 420 || tops.tall(x, z) < 3) continue
  houses++
  // Four ways out. The one with a street nearest is the front.
  const ways = [0, 1, 2, 3].map((q) => {
      const t = turn + (q * Math.PI) / 2,
        // Out is away from the wall: the length to clear, then half the width.
        out = [-sin(t), cos(t)],
        deep = (q % 2 ? w : d) / 2,
        half = (q % 2 ? d : w) / 2
      let street = 99
      for (let r = 1; r < 45; r++) {
        const k = texel(x + out[0] * (deep + r), z + out[1] * (deep + r))
        if (k >= 0 && past(k) < 0.3 && lines[k + 3] !== 22) {
          street = r
          break
        }
      }
      return { t, out, deep, half, street }
    }),
    front = ways.reduce((m, v) => (v.street < m.street ? v : m)),
    back = ways[(ways.indexOf(front) + 2) % 4]
  if (front.street > 40) continue
  // Across is local x, and out of the back door is local z.
  const { t, out, deep, half } = back,
    ax = cos(t),
    az = sin(t),
    free = (u, v) => {
      const px = x + ax * u + out[0] * (deep + v),
        pz = z + az * u + out[1] * (deep + v)
      return open(px, pz, v < 2.6) && !used.has(key(px, pz)) && grass(px, pz)
    }
  let pickd = null
  // How far back each half metre along the wall is clear, then the biggest
  // rectangle under that.
  const from = -half - 2.5,
    clear = []
  for (let u = from; u <= half + 2.51; u += 0.5) {
    let v = 0.9
    while (v < 11.5 && free(u, v)) v += 0.5
    clear.push(v - 0.5)
  }
  for (let i = 0; i < clear.length; i++) {
    let far = 99
    for (let j = i; j < clear.length; j++) {
      far = min(far, clear[j])
      const wide = (j - i) * 0.5,
        area = far * wide
      if (far < 3.8) break
      if (wide >= 4.5 && (!pickd || area > pickd.area))
        pickd = {
          l: -(from + i * 0.5) - half,
          r: from + j * 0.5 - half,
          far: far - 0.4,
          area,
        }
    }
  }
  if (!pickd) continue
  const { l, r, far } = pickd
  // How much of either side of the house is free for the bins.
  const beside = [-1, 1].map((q) => {
    for (let v = -4; v < -1; v += 0.4)
      for (const u of [0.5, 1, 1.5]) if (!free(q * (half + u), v)) return 0
    return 1
  })
  for (let v = 0; v < far + 1; v += 0.4)
    for (let u = -half - l - 0.5; u <= half + r + 0.5; u += 0.4)
      used.add(
        key(x + ax * u + out[0] * (deep + v), z + az * u + out[1] * (deep + v)),
      )
  const mid = (r - l) / 2
  yards.push([
    round((x + ax * mid + out[0] * deep) * 4),
    round((z + az * mid + out[1] * deep) * 4),
    round(((t + 20 * Math.PI) % (2 * Math.PI)) * 1000),
    round((2 * half + l + r) * 5),
    round(far * 10),
    // Where the house's own corners are from the middle, and what is beside it.
    round((half + mid) * 10) * 4 + beside[0] + beside[1] * 2,
  ])
}

// ------------------------------------------------------------------- stalls
// The painter lays them out in rows across the whole map: 2.8 wide, a row either
// side of an aisle every 17 metres.
const stalls = []
const dice = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return v - floor(v)
}
for (let i = floor(-3100 / 2.8); i < 300 / 2.8; i++)
  for (let j = floor(-560 / 17); j < 820 / 17; j++)
    for (const q of [0, 1]) {
      const x = (i + 0.5) * 2.8,
        z = (j + 0.5) * 17 + (q ? 5.7 : -5.7)
      if (dice(i, j * 2 + q) > 0.5) continue
      let ok = true,
        lo = 1e9,
        hi = -1e9
      for (const u of [-1.2, 0, 1.2])
        for (const v of [-2.7, -1.3, 0, 1.3, 2.7]) {
          const n = texel(x + u, z + v)
          ok &&=
            n >= 0 &&
            cover[n + 1] > 127 &&
            past(n) > 1.5 &&
            open(x + u, z + v) &&
            !used.has(key(x + u, z + v))
          if (!ok) break
          const h = height(x + u, z + v)
          lo = min(lo, h)
          hi = max(hi, h)
        }
      if (ok && hi - lo < 0.5) stalls.push([i, j * 2 + q])
    }
const code = (list) =>
  Buffer.from(new Int16Array(list.flat()).buffer).toString("base64")
fs.writeFileSync(
  "components/madison/yardlist.ts",
  `// Written by scripts/yards/make.mjs. See there for what the numbers are.
export const yards =
  "${code(yards)}"
export const stalls =
  "${code(stalls)}"
`,
)
console.log(houses, "houses,", yards.length, "yards,", stalls.length, "cars")
for (const y of yards.filter((_, i) => i % 40 === 0))
  console.log((y[0] / 4) | 0, (y[1] / 4) | 0, y[3] / 5, "by", y[4] / 10)
