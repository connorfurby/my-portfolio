// Which 32-metre squares of the map can be stood in, and which are lake, for
// keeping track of how much of the city somebody has seen.
//
// Run it after the walking map changes. From the app folder:
//     node scripts/districts/make.mjs path/to/esbuild
// Writes components/madison/acres.ts.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "../tidy/city.mjs"

const made = await city(process.argv[2])
const X0 = -3200,
  Z0 = -960,
  W = 112,
  H = 56,
  SIZE = 32
const raw = zlib.gunzipSync(fs.readFileSync("public/map/walk.bin.gz")),
  wx = raw.readInt32LE(0),
  wz = raw.readInt32LE(4),
  across = raw.readInt32LE(8),
  n = raw.readInt32LE(12),
  T = 32,
  EACH = 1152
const open = new Uint16Array(W * H)
for (let i = 0; i < n; i++) {
  const id = raw.readInt32LE(16 + i * 8),
    x = wx + (id % across) * 16,
    z = wz + Math.floor(id / across) * 16,
    c = Math.floor((z - Z0) / SIZE) * W + Math.floor((x - X0) / SIZE)
  // The walk runs a little farther east than the parts of town do.
  if (x >= X0 + W * SIZE) continue
  let v = 0
  for (let k = 0; k < T * T; k++) {
    v = (v + raw[16 + n * 8 + i * EACH + k]) & 255
    if (v > 1) open[c]++
  }
}
// Four squares to a byte: nothing, land or lake.
const out = Buffer.alloc((W * H) / 4),
  sum = [0, 0, 0]
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    const c = j * W + i,
      x = X0 + (i + 0.5) * SIZE,
      z = Z0 + (j + 0.5) * SIZE,
      wet = [-10, 0, 10].every((a) =>
        [-10, 0, 10].every((b) => made.height(x + a, z + b) < -0.3),
      ),
      // A good corner of it, rather than one paving stone behind a fence.
      kind = open[c] > 500 ? 1 : wet ? 2 : 0
    sum[kind]++
    out[c >> 2] |= kind << ((c & 3) * 2)
  }
fs.writeFileSync(
  "components/madison/acres.ts",
  `// Written by scripts/districts/make.mjs. See there for what it is.
export const acres =
  "${out.toString("base64")}"
`,
)
console.log("neither, land, lake:", sum.join(", "))
