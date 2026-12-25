// Finds the flat roofs nothing stands on, so campus.ts can furnish them. The
// hand-built towers lay their own roofs and know nothing of rooftop.ts.
//
// Run it after changing any building, from the app folder:
//     node --max-old-space-size=6000 scripts/roofs/make.mjs path/to/esbuild
// Writes components/madison/bare.ts.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "../tidy/city.mjs"
const OUT = "components/madison/bare.ts"
const write = (rows) =>
  fs.writeFileSync(
    OUT,
    "// Flat roofs with nothing on them: how high, then the outline.\n// Written by scripts/roofs/make.mjs.\nexport const bare: number[][] = " +
      JSON.stringify(rows) +
      "\n",
  )
write([])
const {
  position: P,
  index: I,
  fx: F,
} = await city(
  process.argv[2],
  new Int32Array(
    new Uint8Array(zlib.gunzipSync(fs.readFileSync("public/map/tidy.bin.gz")))
      .buffer,
  ),
)
// flat roof marks: group by y
const C = 2,
  W = 1950,
  H = 950,
  X0 = -3400,
  Z0 = -1000
const top = new Float32Array(W * H).fill(-9),
  who = new Int32Array(W * H).fill(-1),
  cov = new Map()
const flat = []
for (let f = 0; f < I.length; f += 3) {
  if (F[I[f] * 4] > 7) continue
  const v = [0, 1, 2].map((k) => {
    const i = I[f + k] * 3
    return [(P[i] - X0) / C, P[i + 1], (P[i + 2] - Z0) / C]
  })
  const [a, b, c] = v,
    den = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])
  if (Math.abs(den) < 1e-6) continue
  const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)),
    x1 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5)),
    z0 = Math.max(0, Math.ceil(Math.min(a[2], b[2], c[2]) - 0.5)),
    z1 = Math.min(H - 1, Math.floor(Math.max(a[2], b[2], c[2]) - 0.5))
  const isf = F[I[f] * 4] < 0.5 && F[I[f] * 4 + 1] === 240
  for (let j = z0; j <= z1; j++)
    for (let i = x0; i <= x1; i++) {
      const p = i + 0.5,
        q = j + 0.5
      const u = ((p - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (q - a[2])) / den,
        w = ((b[0] - a[0]) * (q - a[2]) - (p - a[0]) * (b[2] - a[2])) / den
      if (u < 0 || w < 0 || u + w > 1) continue
      const y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w,
        k = j * W + i
      if (y > top[k]) {
        top[k] = y
        who[k] = isf ? 1 : 0
      }
    }
}
// connected areas of bare roof (3m cells), biggest interior
const seen = new Uint8Array(W * H),
  out = []
for (let k = 0; k < W * H; k++) {
  if (who[k] !== 1 || seen[k]) continue
  const st = [k],
    cells = []
  seen[k] = 1
  while (st.length) {
    const q = st.pop()
    cells.push(q)
    for (const d of [1, -1, W, -W]) {
      const r = q + d
      if (who[r] === 1 && !seen[r] && Math.abs(top[r] - top[q]) < 0.05) {
        seen[r] = 1
        st.push(r)
      }
    }
  }
  for (const s of pieces(new Set(cells))) {
    let open = 0,
      ox = 0,
      oz = 0
    for (const q of s) {
      let ok = 1
      for (let a = -3; a < 4 && ok; a++)
        for (let b = -3; b < 4; b++)
          if (!s.has(q + a * W + b)) {
            ok = 0
            break
          }
      if (ok) {
        open++
        ox += q % W
        oz += Math.floor(q / W)
      }
    }
    if (open < 12) continue
    const mx = X0 + (ox / open) * C,
      mz = Z0 + (oz / open) * C
    // Only where somebody can walk, and not on the building going up.
    if (mx < -3250 || mx > 450 || mz > 830 || mz < -840) continue
    if (Math.hypot(mx + 2129, mz - 237) < 40) continue
    out.push([Math.round(top[k] * 100) / 100, ...outline(s)])
  }
}
// An outline can't have a hole in it, so a patch with one is cut through the
// middle of the hole until none are left.
function pieces(s) {
  const parts = []
  const left = new Set(s)
  while (left.size) {
    const first = left.values().next().value,
      stack = [first],
      part = new Set()
    left.delete(first)
    while (stack.length) {
      const q = stack.pop()
      part.add(q)
      for (const d of [1, -1, W, -W]) if (left.delete(q + d)) stack.push(q + d)
    }
    if (part.size > 49) parts.push(part)
  }
  return parts.flatMap((part) => {
    let x0 = 1e9,
      x1 = 0,
      z0 = 1e9,
      z1 = 0
    for (const q of part) {
      const x = q % W,
        z = Math.floor(q / W)
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      z0 = Math.min(z0, z)
      z1 = Math.max(z1, z)
    }
    const out = new Set([(z0 - 1) * W + x0 - 1]),
      stack = [...out]
    while (stack.length) {
      const q = stack.pop()
      for (const d of [1, -1, W, -W]) {
        const r = q + d,
          x = r % W,
          z = Math.floor(r / W)
        if (x < x0 - 1 || x > x1 + 1 || z < z0 - 1 || z > z1 + 1) continue
        if (part.has(r) || out.has(r)) continue
        out.add(r)
        stack.push(r)
      }
    }
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++)
        if (!part.has(z * W + x) && !out.has(z * W + x)) {
          const across = x1 - x0 > z1 - z0,
            a = new Set(),
            b = new Set()
          for (const q of part)
            (across ? q % W < x : Math.floor(q / W) < z) ? a.add(q) : b.add(q)
          return a.size && b.size ? [...pieces(a), ...pieces(b)] : []
        }
    return [part]
  })
}
// Walks round the outside of a patch, then straightens the stairs.
function outline(s) {
  const has = (x, z) => s.has(z * W + x)
  let k = Math.min(...s),
    x = k % W,
    z = Math.floor(k / W)
  const x0 = x,
    z0 = z,
    pts = []
  let d = 0
  const D = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]
  // On corners of cells, with the patch on the right.
  do {
    pts.push([x, z])
    const [a, b] = D[d]
    // The cells ahead, right and left of the way we are going.
    const R = [
        [x, z],
        [x - 1, z],
        [x - 1, z - 1],
        [x, z - 1],
      ][d],
      L = [
        [x, z - 1],
        [x, z],
        [x - 1, z],
        [x - 1, z - 1],
      ][d]
    if (has(...L)) d = (d + 3) % 4
    else if (!has(...R)) {
      d = (d + 1) % 4
      pts.pop()
      continue
    }
    x += D[d][0]
    z += D[d][1]
  } while ((x !== x0 || z !== z0) && pts.length < 4000)
  const far = (p, a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return l
      ? Math.abs(
          (b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1]),
        ) / l
      : Math.hypot(p[0] - a[0], p[1] - a[1])
  }
  const dp = (q) => {
    if (q.length < 3) return q
    let m = 0,
      at = 0
    for (let i = 1; i < q.length - 1; i++) {
      const f = far(q[i], q[0], q[q.length - 1])
      if (f > m) {
        m = f
        at = i
      }
    }
    return m > 0.9
      ? [...dp(q.slice(0, at + 1)).slice(0, -1), ...dp(q.slice(at))]
      : [q[0], q[q.length - 1]]
  }
  const h = pts.reduce(
    (b, p, i) =>
      Math.hypot(p[0] - x0, p[1] - z0) >
      Math.hypot(pts[b][0] - x0, pts[b][1] - z0)
        ? i
        : b,
    0,
  )
  const q = [
    ...dp(pts.slice(0, h + 1)).slice(0, -1),
    ...dp([...pts.slice(h), pts[0]]).slice(0, -1),
  ]
  return q.flatMap(([a, b]) => [X0 + a * C, Z0 + b * C])
}
write(out)
console.log(out.length, "bare roofs")
