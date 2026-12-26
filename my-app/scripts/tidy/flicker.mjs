// Looks for surfaces that flash: two pieces facing the same way in the same plane, one
// on top of the other. Walls are nudged apart by make.mjs; this checks everything that
// is left, floors, roofs and paving most of all, as the site draws it.
//     node --max-old-space-size=6500 scripts/tidy/flicker.mjs path/to/esbuild [--write]
// With --write it moves them apart, on the end of public/map/tidy.bin.gz.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "./city.mjs"
const tidy = new Int32Array(
    new Uint8Array(zlib.gunzipSync(fs.readFileSync("public/map/tidy.bin.gz")))
      .buffer,
  ),
  cutoff = tidy.indexOf(-1),
  plain = cutoff < 0 ? tidy : tidy.subarray(0, cutoff),
  // To write a new list, look at the city as it is without the old one.
  m = await city(
    process.argv[2],
    process.argv.includes("--write") ? plain : tidy,
  ),
  { position: P, color: C, fx: F, marks } = m,
  { abs, hypot, floor, round, min, max } = Math,
  cs = C.length / m.corners
const from = (v) => {
  let a = 0,
    b = marks.length - 1
  while (a < b) {
    const c = (a + b + 1) >> 1
    if (marks[c][1] <= v) a = c
    else b = c - 1
  }
  return marks[a][0]
}
const NEAR = +(process.env.NEAR ?? 0.02),
  CELL = 6,
  bins = new Map()
let tris = 0
const T = []
for (const I of [m.index, m.wideIndex, m.tallIndex])
  for (let f = 0; f < I.length; f += 3) {
    const a = I[f] * 3,
      b = I[f + 1] * 3,
      c = I[f + 2] * 3,
      ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2]
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx
    const l = hypot(nx, ny, nz)
    if (l < 0.12) continue
    nx /= l
    ny /= l
    nz /= l
    const d = nx * P[a] + ny * P[a + 1] + nz * P[a + 2],
      t = T.length
    T.push([a, b, c, nx, ny, nz, d, I[f], l / 2])
    tris++
    const X0 = floor(min(P[a], P[b], P[c]) / CELL),
      X1 = floor(max(P[a], P[b], P[c]) / CELL),
      Y0 = floor(min(P[a + 1], P[b + 1], P[c + 1]) / CELL),
      Y1 = floor(max(P[a + 1], P[b + 1], P[c + 1]) / CELL),
      Z0 = floor(min(P[a + 2], P[b + 2], P[c + 2]) / CELL),
      Z1 = floor(max(P[a + 2], P[b + 2], P[c + 2]) / CELL)
    if ((X1 - X0 + 1) * (Y1 - Y0 + 1) * (Z1 - Z0 + 1) > 400) continue
    const n =
      (round(nx * 6) + 6) * 169 + (round(ny * 6) + 6) * 13 + round(nz * 6) + 6
    for (let i = X0; i <= X1; i++)
      for (let j = Y0; j <= Y1; j++)
        for (let k = Z0; k <= Z1; k++) {
          const key = (((i + 800) * 60 + j + 20) * 1200 + k + 400) * 2197 + n,
            had = bins.get(key)
          if (had) had.push(t)
          else bins.set(key, [t])
        }
  }
// How much of one lies over the other, seen along the way they both face.
const clip = (p, ax, ay, bx, by) => {
  const out = []
  for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i],
      [u, v] = p[(i + 1) % p.length],
      s = (bx - ax) * (y - ay) - (by - ay) * (x - ax),
      r = (bx - ax) * (v - ay) - (by - ay) * (u - ax)
    if (s >= 0) out.push([x, y])
    if (s >= 0 !== r >= 0) {
      const t = s / (s - r)
      out.push([x + (u - x) * t, y + (v - y) * t])
    }
  }
  return out
}
const over = (s, t) => {
  const [, , , nx, ny, nz] = s,
    k = abs(ny) > 0.7 ? 1 : abs(nx) > abs(nz) ? 0 : 2,
    f = (v) =>
      k === 1
        ? [P[v], P[v + 2]]
        : k === 0
          ? [P[v + 1], P[v + 2]]
          : [P[v], P[v + 1]],
    area = (p) => {
      let a = 0
      for (let i = 0; i < p.length; i++) {
        const [x, y] = p[i],
          [u, v] = p[(i + 1) % p.length]
        a += x * v - y * u
      }
      return a / 2
    }
  let p = s.slice(0, 3).map(f),
    q = t.slice(0, 3).map(f)
  if (area(p) < 0) p.reverse()
  if (area(q) < 0) q.reverse()
  for (let i = 0; i < 3 && p.length; i++)
    p = clip(p, ...q[i], ...q[(i + 1) % 3])
  return p.length > 2 ? abs(area(p)) / [abs(nx), abs(ny), abs(nz)][k] : 0
}
const ink = (v) => [C[v * cs], C[v * cs + 1], C[v * cs + 2]],
  // The corners of one flat piece, whatever it is made of.
  boss = new Int32Array(m.corners).map((_, i) => i),
  root = (v) => {
    while (boss[v] !== v) v = boss[v] = boss[boss[v]]
    return v
  }
for (const t of T) {
  const a = root(t[0] / 3)
  boss[root(t[1] / 3)] = a
  boss[root(t[2] / 3)] = a
}
const pieces = new Map()
for (const t of T) {
  const r = root(t[7]),
    p = pieces.get(r) ?? { r, n: t, w: 0, flat: true, up: 0, over: [] }
  if (!pieces.has(r)) pieces.set(r, p)
  p.w += t[8]
  if (p.n[3] * t[3] + p.n[4] * t[4] + p.n[5] * t[5] < 0.995) p.flat = false
}
// One set only holds so many.
const seen = Array.from({ length: 64 }, () => new Set()),
  pairs = new Map(),
  bad = [],
  STEP = 0.03
for (const list of bins.values())
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const s = T[list[i]],
        t = T[list[j]]
      if (s[3] * t[3] + s[4] * t[4] + s[5] * t[5] < 0.9995) continue
      // How far t stands in front of s.
      const gap =
        s[3] * (P[t[0]] - P[s[0]]) +
        s[4] * (P[t[0] + 1] - P[s[0] + 1]) +
        s[5] * (P[t[0] + 2] - P[s[0] + 2])
      if (abs(gap) > 0.06) continue
      const a = ink(s[7]),
        b = ink(t[7]),
        same =
          abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) < 14 &&
          F[s[7] * 4] === F[t[7] * 4] &&
          F[s[7] * 4] === 0
      if (same) continue
      const id = min(list[i], list[j]) * 16777216 + max(list[i], list[j])
      if (seen[id % 64].has(id)) continue
      const w = over(s, t)
      if (w < 0.05) continue
      seen[id % 64].add(id)
      const p = pieces.get(root(s[7])),
        q = pieces.get(root(t[7]))
      if (p === q) continue
      if (abs(gap) <= NEAR)
        bad.push({ s, t, w, x: P[s[0]], y: P[s[0] + 1], z: P[s[0] + 2] })
      const k = p.r < q.r ? p.r * 16777216 + q.r : q.r * 16777216 + p.r,
        e = pairs.get(k) ?? { p, q, w: 0, g: 0 }
      if (!pairs.has(k)) pairs.set(k, e)
      e.w += w
      e.g += gap * w * (e.p === p ? 1 : -1)
    }
let runsOut = []
if (process.argv.includes("--write")) {
  // What already stands in front stays in front. Dead level, the smaller piece does.
  const rules = []
  for (const { p, q, w, g } of pairs.values()) {
    const gap = g / w,
      front =
        abs(gap) > 0.002
          ? gap > 0
          : abs(p.w - q.w) > 0.02
            ? q.w < p.w
            : q.r > p.r,
      [lo, hi] = front ? [p, q] : [q, p]
    if (!hi.flat && !lo.flat) continue
    rules.push([lo, hi, abs(gap)])
  }
  for (let turn = 0; turn < 10; turn++) {
    let moved = 0
    for (const [lo, hi, gap] of rules) {
      const want = min(0.24, lo.up + STEP - gap)
      if (hi.flat && hi.up < want - 0.002) {
        hi.up = want
        moved++
      }
    }
    if (!moved) break
  }
  const out = []
  for (let v = 0; v < m.corners; v++) {
    const p = pieces.get(boss[v] === v ? v : root(v))
    if (p?.up > 0.002) out.push(v, round(p.up * 1000))
  }
  // Runs of corners that move together, then how far, in millimetres.
  const runs = []
  for (let i = 0; i < out.length; i += 2) {
    const l = runs.length
    if (l && runs[l - 3] + runs[l - 2] === out[i] && runs[l - 1] === out[i + 1])
      runs[l - 2]++
    else runs.push(out[i], 1, out[i + 1])
  }
  runsOut = runs
}
const by = new Map()
for (const q of bad) {
  const k =
      [from(q.s[7]), from(q.t[7])].sort().join(" / ") +
      (abs(q.s[4]) > 0.7 ? " flat" : " wall"),
    e = by.get(k) ?? { n: 0, w: 0, at: [] }
  e.n++
  e.w += q.w
  e.at.push(q)
  by.set(k, e)
}
console.log(
  tris,
  "triangles,",
  bad.length,
  "pairs flash,",
  round(bad.reduce((n, q) => n + q.w, 0)),
  "m2",
)
;[...by]
  .sort((a, b) => b[1].w - a[1].w)
  .slice(0, 45)
  .forEach(([k, e]) => {
    const at = e.at.sort((a, b) => b.w - a.w).slice(0, 3)
    console.log(
      String(round(e.w)).padStart(6),
      "m2",
      String(e.n).padStart(5),
      k,
      at.map((q) => `${round(q.x)},${q.y.toFixed(1)},${round(q.z)}`).join("  "),
    )
  })
if (process.env.OUT)
  fs.writeFileSync(
    process.env.OUT,
    JSON.stringify(
      bad.map((q) => ({
        a: q.s[7],
        b: q.t[7],
        w: q.w,
        x: q.x,
        y: q.y,
        z: q.z,
        up: q.s[4],
      })),
    ),
  )
// And the ground itself coming up through what is laid on it.
{
  const G = m.ground,
    X = -3300,
    Z = -1300,
    W = 5400,
    H = 2900,
    top = new Float32Array(W * H).fill(-99),
    deep = new Int32Array(W * H).fill(-1),
    fill = (A, a, b, c, then) => {
      const x0 = max(0, Math.ceil(min(A[a], A[b], A[c]) - X)),
        x1 = min(W - 1, floor(max(A[a], A[b], A[c]) - X)),
        z0 = max(0, Math.ceil(min(A[a + 2], A[b + 2], A[c + 2]) - Z)),
        z1 = min(H - 1, floor(max(A[a + 2], A[b + 2], A[c + 2]) - Z)),
        d =
          (A[b] - A[a]) * (A[c + 2] - A[a + 2]) -
          (A[c] - A[a]) * (A[b + 2] - A[a + 2])
      if (abs(d) < 1e-4) return
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) {
          const px = i + X - A[a],
            pz = j + Z - A[a + 2],
            u = (px * (A[c + 2] - A[a + 2]) - (A[c] - A[a]) * pz) / d,
            v = ((A[b] - A[a]) * pz - px * (A[b + 2] - A[a + 2])) / d
          if (u < 0 || v < 0 || u + v > 1) continue
          then(
            j * W + i,
            A[a + 1] + u * (A[b + 1] - A[a + 1]) + v * (A[c + 1] - A[a + 1]),
          )
        }
    }
  for (let f = 0; f < m.groundIndex.length; f += 3)
    fill(
      G,
      m.groundIndex[f] * 3,
      m.groundIndex[f + 1] * 3,
      m.groundIndex[f + 2] * 3,
      (k, y) => {
        if (y > top[k]) {
          top[k] = y
          deep[k] = f
        }
      },
    )
  // The highest thing laid near the ground, and who laid it.
  const laid = new Float32Array(W * H).fill(-99),
    who = new Int32Array(W * H),
    lower = new Map()
  for (const t of T) {
    if (abs(t[4]) < 0.9) continue
    fill(P, t[0], t[1], t[2], (k, y) => {
      if (y > laid[k] && y < top[k] + 0.7) {
        laid[k] = y
        who[k] = t[7]
      }
    })
  }
  const by = new Map()
  let n = 0
  for (let j = 1; j < H - 1; j++)
    for (let i = 1; i < W - 1; i++) {
      const k = j * W + i,
        gap = laid[k] - top[k]
      // Under it here, over it next door.
      if (gap > 0.008 || gap < -0.4) continue
      if (
        ![1, -1, W, -W].some(
          (o) =>
            laid[k + o] - top[k + o] > 0.02 && laid[k + o] - top[k + o] < 0.7,
        )
      )
        continue
      n++
      // All three corners of the ground go down by what sticks out here.
      if (gap > -0.3)
        for (let q = 0; q < 3; q++) {
          const v = m.groundIndex[deep[k] + q]
          lower.set(v, max(lower.get(v) ?? 0, 0.03 - gap))
        }
      const name = from(who[k]),
        e = by.get(name) ?? { n: 0, at: new Map() },
        c = floor((i + X) / 30) * 30 + "," + floor((j + Z) / 30) * 30
      e.n++
      e.at.set(c, (e.at.get(c) ?? 0) + 1)
      by.set(name, e)
    }
  console.log("ground through what is laid on it:", n, "m2")
  ;[...by]
    .sort((a, b) => b[1].n - a[1].n)
    .slice(0, 16)
    .forEach(([k, e]) =>
      console.log(
        String(e.n).padStart(6),
        k,
        [...e.at]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([c, v]) => c + ":" + v)
          .join("  "),
      ),
    )
  if (process.argv.includes("--write")) {
    const packed = zlib.gzipSync(
      Buffer.from(
        new Int32Array([
          ...plain,
          -1,
          m.corners,
          ...runsOut,
          -1,
          ...[...lower]
            .sort((a, b) => a[0] - b[0])
            .flatMap(([v, d]) => [v, round(d * 1000)]),
        ]).buffer,
      ),
      { level: 9 },
    )
    fs.writeFileSync("public/map/tidy.bin.gz", packed)
    console.log("lowered", lower.size, "corners of ground, size", packed.length)
  }
}
