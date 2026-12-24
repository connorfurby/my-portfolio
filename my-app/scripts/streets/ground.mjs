// Writes down every upward face of the drawn city that lies near the ground, so
// check.ts can tell where a tyre or a shoe really is. Run by check.sh.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "../tidy/city.mjs"
const m = await city(
    process.argv[2],
    new Int32Array(
      new Uint8Array(zlib.gunzipSync(fs.readFileSync("public/map/tidy.bin.gz")))
        .buffer,
    ),
  ),
  { position: P, normal: N, fx, ground: G, height } = m,
  cols = G.findIndex((v, i) => i % 3 === 2 && v !== G[2]) / 3 - 2 / 3,
  out = []
for (const I of [m.index, m.wideIndex, m.tallIndex])
  for (let f = 0; f < I.length; f += 3) {
    const a = I[f],
      b = I[f + 1],
      c = I[f + 2]
    if (N[a * 4 + 1] < 90) continue
    const y = P[a * 3 + 1],
      g = height(P[a * 3], P[a * 3 + 2])
    if (y > g + 2.2 || y < g - 1.5) continue
    for (const k of [a, b, c]) out.push(P[k * 3], P[k * 3 + 1], P[k * 3 + 2])
    out.push(fx[a * 4])
  }
fs.writeFileSync(process.argv[3] + "/faces.f32", new Float32Array(out))
fs.writeFileSync(process.argv[3] + "/mesh.f32", G)
fs.writeFileSync(process.argv[3] + "/mesh.json", JSON.stringify({ cols }))
console.log(out.length / 10, "faces near the ground, mesh", cols, "across")
// And what the site itself works from.
const save = (name, a) =>
  fs.writeFileSync(
    process.argv[3] + "/" + name,
    new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
  )
save("finer.i32", m.finer)
save("fine.f32", m.fine)
save("position.f32", P)
save("normal.i8", N)
save("fx.u8", fx)
save("index.u32", m.index)
save("solid.bin", zlib.gunzipSync(fs.readFileSync("public/map/solid.bin.gz")))
