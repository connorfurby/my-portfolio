// Writes the built city out as plain arrays for make.py.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "../tidy/city.mjs"

const [, , esbuild, out] = process.argv,
  made = await city(
    esbuild,
    new Int32Array(
      new Uint8Array(zlib.gunzipSync(fs.readFileSync("public/map/tidy.bin.gz")))
        .buffer,
    ),
  )
const put = (name, a) =>
  fs.writeFileSync(
    `${out}/${name}.raw`,
    Buffer.from(a.buffer, a.byteOffset, a.byteLength),
  )
put("pos", made.position)
put("col", made.color)
put("fx", made.fx)
put("uv", made.uv)
put("idx", Uint32Array.from(made.index))
put("trees", made.sprites)
// The lie of the land, every four metres.
const [X0, Z0, W, H] = process.argv.slice(4, 8).map(Number),
  land = new Float32Array(W * H)
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++)
    land[j * W + i] = made.height(X0 + i * 4, Z0 + j * 4)
put("land", land)
