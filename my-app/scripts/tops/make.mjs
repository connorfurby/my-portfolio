// How high the city stands, for anything that flies over it. The top of every
// triangle in two-metre squares, in half metres above the ground or the lake.
//
// Run it after changing any building, from the app folder:
//     node --max-old-space-size=7000 scripts/tops/make.mjs path/to/esbuild
// Writes public/map/tops.bin.gz, for components/madison/tops.ts.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "../tidy/city.mjs"

const {
    position: P,
    index: I,
    fx: F,
    height,
  } = await city(
    process.argv[2],
    new Int32Array(
      new Uint8Array(zlib.gunzipSync(fs.readFileSync("public/map/tidy.bin.gz")))
        .buffer,
    ),
  ),
  CELL = 2,
  X0 = -3600,
  Z0 = -1000,
  W = 2650,
  H = 1050
const top = new Float32Array(W * H).fill(-99)
for (let f = 0; f < I.length; f += 3) {
  if (F[I[f] * 4] > 7) continue
  const v = [0, 1, 2].map((k) => {
      const i = I[f + k] * 3
      return [(P[i] - X0) / CELL, P[i + 1], (P[i + 2] - Z0) / CELL]
    }),
    [a, b, c] = v,
    x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
    x1 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], c[0]))),
    z0 = Math.max(0, Math.floor(Math.min(a[2], b[2], c[2]))),
    z1 = Math.min(H - 1, Math.floor(Math.max(a[2], b[2], c[2]))),
    most = Math.max(a[1], b[1], c[1]),
    area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])
  if (x1 < x0 || z1 < z0) continue
  // Anything small or upright just marks the squares under it.
  if ((x1 - x0 < 2 && z1 - z0 < 2) || Math.abs(area) < 0.4) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2))
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ])
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          i = Math.floor(p[0] + (q[0] - p[0]) * t),
          j = Math.floor(p[2] + (q[2] - p[2]) * t)
        if (i < 0 || j < 0 || i >= W || j >= H) continue
        top[j * W + i] = Math.max(top[j * W + i], p[1] + (q[1] - p[1]) * t)
      }
    continue
  }
  for (let j = z0; j <= z1; j++)
    for (let i = x0; i <= x1; i++) {
      const x = i + 0.5,
        z = j + 0.5,
        u =
          ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area,
        w = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area
      if (u < -0.05 || w < -0.05 || u + w > 1.05) continue
      const y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w
      top[j * W + i] = Math.max(top[j * W + i], Math.min(most, y))
    }
}
const out = new Uint8Array(W * H)
let tall = 0
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    const g = Math.max(
        0,
        height(X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL),
      ),
      y = top[j * W + i] - g
    out[j * W + i] = y > 1.2 ? Math.min(255, Math.round(y * 2)) : 0
    tall = Math.max(tall, y)
  }
// Each square as a step from the one before packs far smaller.
for (let k = W * H - 1; k > 0; k--) if (k % W) out[k] = (out[k] - out[k - 1]) & 255
const small = zlib.gzipSync(out, { level: 9 })
fs.writeFileSync("public/map/tops.bin.gz", small)
console.log("tallest", tall.toFixed(0), "size", small.length)
