// Builds the city and writes down what lies and stands on the ground, for check.py.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "../tidy/city.mjs"
const GEO = (process.env.GEO ?? "/tmp/geo") + "/"
const m = await city(
  process.argv[2],
  new Int32Array(
    new Uint8Array(zlib.gunzipSync(fs.readFileSync("public/map/tidy.bin.gz")))
      .buffer,
  ),
)
const { position: P, normal: N, fx: F, color: C, height, marks } = m,
  S = 0.5,
  X0 = -3225,
  Z0 = -660,
  W = 6750,
  H = 2940
const top = new Float32Array(W * H).fill(-9),
  col = new Uint8Array(W * H * 3),
  who = new Uint8Array(W * H),
  any = new Float32Array(W * H).fill(-9)
const names = marks.map((a) => a[0])
let mi = (v) => {
  let a = 0,
    b = marks.length - 1
  while (a < b) {
    const c = (a + b + 1) >> 1
    marks[c][1] <= v ? (a = c) : (b = c - 1)
  }
  return a
}
const cs = C.length / m.corners
for (const I of [m.index, m.wideIndex, m.tallIndex])
  for (let f = 0; f < I.length; f += 3) {
    const a = I[f],
      b = I[f + 1],
      c = I[f + 2]
    if (F[a * 4] > 7) continue
    const ax = (P[a * 3] - X0) / S,
      az = (P[a * 3 + 2] - Z0) / S,
      bx = (P[b * 3] - X0) / S,
      bz = (P[b * 3 + 2] - Z0) / S,
      cx = (P[c * 3] - X0) / S,
      cz = (P[c * 3 + 2] - Z0) / S
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
      x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))),
      z0 = Math.max(0, Math.floor(Math.min(az, bz, cz))),
      z1 = Math.min(H - 1, Math.ceil(Math.max(az, bz, cz)))
    if (x1 < x0 || z1 < z0) continue
    const d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(d) < 0.05) continue
    const ya = P[a * 3 + 1],
      yb = P[b * 3 + 1],
      yc = P[c * 3 + 1],
      w = mi(a)
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const px = i + 0.5,
          pz = j + 0.5,
          u = ((px - ax) * (cz - az) - (cx - ax) * (pz - az)) / d,
          v = ((bx - ax) * (pz - az) - (px - ax) * (bz - az)) / d
        if (u < 0 || v < 0 || u + v > 1) continue
        const y = ya + (yb - ya) * u + (yc - ya) * v,
          n = j * W + i
        if (y > any[n]) any[n] = y
        if (y > top[n]) {
          const g = height(X0 + px * S, Z0 + pz * S)
          if (y - g > 1.3 || y - g < -0.6) continue
          top[n] = y
          who[n] = w + 1
          for (let k = 0; k < 3; k++) col[n * 3 + k] = C[a * cs + k]
        }
      }
  }
const g = new Float32Array(W * H)
for (let j = 0; j < H; j += 1)
  for (let i = 0; i < W; i++)
    g[j * W + i] =
      i & 1 || j & 1 ? 0 : height(X0 + (i + 0.5) * S, Z0 + (j + 0.5) * S)
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++)
    if (i & 1 || j & 1) g[j * W + i] = g[(j & ~1) * W + (i & ~1)]
fs.writeFileSync(GEO + "top.f32", Buffer.from(top.buffer))
fs.writeFileSync(GEO + "any.f32", Buffer.from(any.buffer))
fs.writeFileSync(GEO + "g.f32", Buffer.from(g.buffer))
fs.writeFileSync(GEO + "col.u8", Buffer.from(col.buffer))
fs.writeFileSync(GEO + "who.u8", Buffer.from(who.buffer))
fs.writeFileSync(GEO + "names.json", JSON.stringify(names))
{
  // upright quads, joined into posts by centre
  const size = new Uint8Array(m.corners)
  for (const I of [m.index, m.wideIndex, m.tallIndex])
    for (let i = 0; i < I.length; i += 3) {
      const a = Math.min(I[i], I[i + 1], I[i + 2]),
        b = Math.max(I[i], I[i + 1], I[i + 2])
      if (b - a < 4) size[a] = Math.max(size[a], b - a + 1)
    }
  const seen = new Set(),
    out = []
  for (let v = 0; v < m.corners; v++) {
    if (size[v] !== 4 || Math.abs(N[v * 4 + 1]) > 12) continue
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9,
      z0 = 1e9,
      z1 = -1e9
    for (let k = v; k < v + 4; k++) {
      x0 = Math.min(x0, P[k * 3])
      x1 = Math.max(x1, P[k * 3])
      y0 = Math.min(y0, P[k * 3 + 1])
      y1 = Math.max(y1, P[k * 3 + 1])
      z0 = Math.min(z0, P[k * 3 + 2])
      z1 = Math.max(z1, P[k * 3 + 2])
    }
    if (Math.hypot(x1 - x0, z1 - z0) > 1.1 || y1 - y0 < 1.8) continue
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      g = height(x, z)
    if (y0 > g + 1 || y1 < g + 1.5 || g < -0.3) continue
    const id = Math.round(x) + "," + Math.round(z)
    if (seen.has(id)) continue
    seen.add(id)
    let who = ""
    for (const [n, at] of marks) if (at <= v) who = n
    out.push([
      +x.toFixed(1),
      +z.toFixed(1),
      +(y1 - y0).toFixed(1),
      +(y0 - g).toFixed(1),
      who,
    ])
  }
  const trees = []
  for (let i = 0; i < m.sprites.length; i += 5)
    if (m.sprites[i + 4] < 7.5 && m.sprites[i + 3])
      trees.push([
        +m.sprites[i].toFixed(1),
        +m.sprites[i + 2].toFixed(1),
        +m.sprites[i + 3].toFixed(1),
        +(m.sprites[i + 1] - height(m.sprites[i], m.sprites[i + 2])).toFixed(1),
        "tree",
      ])
  const ppl = []
  for (let i = 0; i < m.sprites.length; i += 5)
    if (m.sprites[i + 4] >= 12 && m.sprites[i + 3])
      ppl.push([
        +m.sprites[i].toFixed(1),
        +m.sprites[i + 2].toFixed(1),
        +m.sprites[i + 3].toFixed(1),
        +(m.sprites[i + 1] - height(m.sprites[i], m.sprites[i + 2])).toFixed(1),
        "person",
      ])
  fs.writeFileSync(
    GEO + "props.json",
    JSON.stringify({ posts: out, trees, ppl }),
  )
  console.log(out.length, trees.length, ppl.length)
}
