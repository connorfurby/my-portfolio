// Finds what shouldn't show: windows, sills and trim that another building
// covers or cuts through. Buried pieces are left out of the city, and a window
// that is only half covered is taken out whole.
//
// Run it after changing any building, from the app folder:
//     node --max-old-space-size=7000 scripts/tidy/make.mjs path/to/esbuild
// Writes public/map/tidy.bin.gz. Add --look to print where things clash
// instead, including walls that lie in the same plane, which flicker.
import fs from "node:fs"
import zlib from "node:zlib"
import { city } from "./city.mjs"
const look = process.argv.includes("--look"),
  made = await city(process.argv[2]),
  { position: P, height, normal: N, fx: F, color: C, uv: U, marks } = made,
  { hypot, min, max, abs, floor, round } = Math,
  PANE = 3.1,
  STOREY = 3.7,
  // These have rooms behind glass, where a wall seen from behind is no mistake.
  OPEN = [
    "buildMorgridge",
    "buildDorm",
    "buildBakke",
    "buildBoards",
    "buildOrchard",
  ]

// ------------------------------------------------------- back into flat pieces
const size = new Uint8Array(made.corners)
for (const I of [made.index, made.wideIndex, made.tallIndex])
  for (let i = 0; i < I.length; i += 3) {
    const a = min(I[i], I[i + 1], I[i + 2]),
      b = max(I[i], I[i + 1], I[i + 2])
    if (b - a < 4) size[a] = max(size[a], b - a + 1)
  }
const from = (v) => {
  let n = ""
  for (const [name, at] of marks) if (at <= v) n = name
  return n
}
const walls = []
for (let v = 0; v < made.corners; v++) {
  if (size[v] !== 4 || abs(N[v * 4 + 1]) > 12) continue
  const l = hypot(N[v * 4], N[v * 4 + 2]) || 1,
    nx = N[v * 4] / l,
    nz = N[v * 4 + 2] / l,
    t = [],
    y = []
  for (let k = v; k < v + 4; k++) {
    t.push(P[k * 3] * -nz + P[k * 3 + 2] * nx)
    y.push(P[k * 3 + 1])
  }
  const w = {
    v,
    nx,
    nz,
    lo: min(...t),
    hi: max(...t),
    y0: min(...y),
    y1: max(...y),
    off: P[v * 3] * nx + P[v * 3 + 2] * nz,
    kind: F[v * 4],
  }
  w.wide = w.hi - w.lo
  w.high = w.y1 - w.y0
  w.area = w.wide * w.high
  if (w.wide > 0.02 && w.high > 0.02) walls.push(w)
}
const CELL = 5,
  grid = new Map(),
  key = (i, j) => i * 100003 + j,
  at = (w, t) => [w.nx * w.off - w.nz * t, w.nz * w.off + w.nx * t]
for (const w of walls) {
  if (w.area < 5 || w.high < 1.1 || w.wide < 1.1 || (w.kind > 3 && w.kind < 8))
    continue
  const n = Math.ceil(w.wide / 2)
  let last
  for (let i = 0; i <= n; i++) {
    const [x, z] = at(w, w.lo + (w.wide * i) / n),
      k = key(floor(x / CELL), floor(z / CELL))
    if (k === last) continue
    last = k
    const list = grid.get(k)
    if (list) list.push(w)
    else grid.set(k, [w])
  }
}
const near = (x, z, r) => {
  const out = new Set()
  for (let i = floor((x - r) / CELL); i <= floor((x + r) / CELL); i++)
    for (let j = floor((z - r) / CELL); j <= floor((z + r) / CELL); j++)
      grid.get(key(i, j))?.forEach((w) => out.add(w))
  return out
}
// The first wall straight out from a point. Meeting its back means the point is
// buried inside a building.
const FAR = 34,
  EARTH = { v: 0, earth: true }
function covered(x, y, z, q, list) {
  if (y < height(x, z) + 0.05) return EARTH
  let best = FAR,
    hit = null
  for (const w of list) {
    if (w === q || y <= w.y0 || y >= w.y1) continue
    const d = q.nx * w.nx + q.nz * w.nz
    if (abs(d) < 0.05) continue
    const t = (w.off - x * w.nx - z * w.nz) / d
    if (t < 0.004 || t >= best) continue
    const s = -(x + q.nx * t) * w.nz + (z + q.nz * t) * w.nx
    if (s <= w.lo || s >= w.hi) continue
    // A frame or a ledge laid over it hides nothing it shouldn't.
    if (d > 0 && (t < 0.5 || w.area < 8)) continue
    best = t
    hit = { w, buried: d > 0 }
  }
  if (!hit || hit.w.area < q.area * 1.5) return null
  if (hit.buried) return hit.w
  // Or another building stands right up against it.
  return best < 1.3 && hit.w.area > 25 && hit.w.high > 3.5 && hit.w.wide > 3
    ? hit.w
    : null
}
const GRID = [-0.47, 0, 0.47].flatMap((a) =>
  [-0.47, 0, 0.47].map((b) => [a, b]),
)
function judge(q, lo = q.lo, hi = q.hi, y0 = q.y0, y1 = q.y1) {
  const mid = (lo + hi) / 2,
    [x, z] = at(q, mid),
    list = near(x + q.nx * FAR * 0.5, z + q.nz * FAR * 0.5, FAR * 0.5 + 4)
  let n = 0,
    by = null
  for (const [a, b] of GRID) {
    const [u, v] = at(q, mid + a * (hi - lo)),
      w = covered(u, (y0 + y1) / 2 + b * (y1 - y0), v, q, list)
    if (!w) continue
    n++
    by = w
  }
  return { n, by }
}
// ------------------------------------------------- windows made of many pieces
const stuck = []
for (const q of walls) {
  if (q.area > 40 || (q.kind > 3 && q.kind < 8) || OPEN.includes(from(q.v)))
    continue
  const mid = (q.lo + q.hi) / 2,
    ym = (q.y0 + q.y1) / 2,
    [x, z] = at(q, mid)
  for (const w of near(x, z, 1)) {
    if (w === q || w.area < q.area * 1.4 || ym < w.y0 || ym > w.y1) continue
    if (w.nx * q.nx + w.nz * q.nz < 0.995) continue
    const gap = q.off - w.off,
      s = -x * w.nz + z * w.nx
    if (gap < 0.01 || gap > 0.4 || s <= w.lo || s >= w.hi) continue
    stuck.push(Object.assign(q, { x, z, mid, ym }))
    break
  }
}
const root = (q) => {
    while (q.up) q = q.up
    return q
  },
  boxes = new Map()
const part = (q) => q.wide < 4.6 && q.high < 6.5
for (const q of stuck)
  if (part(q)) {
    const k = [round(q.x / 4), round(q.z / 4)].join()
    boxes.has(k) ? boxes.get(k).push(q) : boxes.set(k, [q])
  }
for (const q of stuck) {
  if (!part(q) || q.area < 0.5 || q.wide < 0.4 || q.high < 0.7) continue
  // q is a pane or its frame. Gather its bars, sill and lintel.
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (const o of boxes.get(
        [round(q.x / 4) + i, round(q.z / 4) + j].join(),
      ) ?? []) {
        if (o === q || o.nx * q.nx + o.nz * q.nz < 0.999) continue
        if (abs(o.off - q.off) > 0.4) continue
        const within =
            o.area <= q.area &&
            o.mid > q.lo &&
            o.mid < q.hi &&
            o.ym > q.y0 &&
            o.ym < q.y1,
          trim =
            o.high < 0.7 &&
            abs(o.mid - q.mid) < 0.12 &&
            (abs(o.y0 - q.y1) < 0.25 || abs(q.y0 - o.y1) < 0.25)
        if (!within && !trim) continue
        const a = root(q),
          b = root(o)
        if (a !== b) b.up = a
      }
}
const groups = new Map(),
  gone = new Set(),
  cut = [],
  add = (r, q) => (groups.has(r) ? groups.get(r).push(q) : groups.set(r, [q]))
for (const q of stuck) {
  Object.assign(q, judge(q))
  if (q.n === GRID.length) gone.add(q.v)
  add(root(q), q)
}
const buried = gone.size
for (const [, list] of groups) {
  if (!list.some((q) => part(q) && q.area > 0.5 && q.high > 0.7)) continue
  const hit = list.find((q) => q.n && part(q))
  if (!hit || list.every((q) => q.n === GRID.length)) continue
  cut.push(hit)
  for (const q of list) if (part(q)) gone.add(q.v)
}
console.log("pieces", walls.length, "buried", buried, "windows cut", cut.length)
// --------------------------------------------------------- windows in the paint
const bricked = []
for (const q of walls) {
  if (q.kind !== 1 || abs(N[q.v * 4 + 1]) > 4) continue
  const u = [U[q.v * 2], U[q.v * 2 + 2]],
    foot = U[q.v * 2 + 1],
    high = U[q.v * 2 + 5],
    cols = round(abs(u[1] - u[0]) / PANE),
    rows = round(high / STOREY),
    rise = (v) => q.y0 + (q.high * (v * STOREY - foot)) / (high - foot)
  if (!cols || !rows || abs(high / rows - STOREY) > 0.01) continue
  // Sheets of glass, car parks, shop fronts and balconies have no windows to
  // brick up. See SKIN in components/madison/blocks.ts.
  // The campus halls' own come after those: slots, ribbons, whole panes and
  // blank walls are left alone. See weave in components/madison/edifice.ts.
  const skin = floor((min(...u) + 0.01) / (PANE * 256))
  if (
    [3, 5, 9, 10, 11].includes(skin) ||
    (skin > 11 && [0, 1, 4, 6].includes((skin - 12) % 8))
  )
    continue
  // Which way along the wall the pattern runs.
  const a = -P[q.v * 3] * q.nz + P[q.v * 3 + 2] * q.nx,
    b = -P[q.v * 3 + 3] * q.nz + P[q.v * 3 + 5] * q.nx,
    way = u[1] > u[0] === b > a
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const s0 = (i + 0.24) / cols,
        s1 = (i + 0.84) / cols,
        lo = q.lo + q.wide * (way ? s0 : 1 - s1),
        hi = q.lo + q.wide * (way ? s1 : 1 - s0),
        y0 = rise(j + (j ? 0.26 : 0.38)),
        y1 = rise(j + 0.76),
        { n, by } = judge({ ...q, area: 3 }, lo, hi, y0, y1)
      if (!n || n === GRID.length) continue
      const [x, z] = at(q, (lo + hi) / 2)
      bricked.push([q.v, i, j])
      cut.push({ v: q.v, x, z, ym: (y0 + y1) / 2, by })
    }
}
console.log(
  "painted windows cut",
  bricked.length,
  "by the ground",
  cut.filter((c) => c.by?.earth && !c.q && c.wide === undefined).length,
)

// ------------------------------------------------------------ in the same plane
const fights = []
for (const q of walls) {
  if (q.area < 1.2 || (q.kind > 3 && q.kind < 8)) continue
  const [x, z] = at(q, (q.lo + q.hi) / 2)
  for (const w of near(x, z, 2)) {
    if (w === q || w.area < q.area || (w.area === q.area && w.v < q.v)) continue
    if (w.nx * q.nx + w.nz * q.nz < 0.9995 || abs(w.off - q.off) > 0.006)
      continue
    const a = min(w.hi, q.hi) - max(w.lo, q.lo),
      b = min(w.y1, q.y1) - max(w.y0, q.y0)
    if (a < 0.5 || b < 0.5) continue
    if (
      q.kind === w.kind &&
      [0, 1, 2].every((k) => abs(C[q.v * 4 + k] - C[w.v * 4 + k]) < 9)
    )
      continue
    const { n } = judge(
      q,
      max(w.lo, q.lo),
      min(w.hi, q.hi),
      max(w.y0, q.y0),
      min(w.y1, q.y1),
    )
    if (n === GRID.length) continue
    fights.push({ v: q.v, x, z, ym: (q.y0 + q.y1) / 2, by: w })
    break
  }
}
// -------------------------------------------------------- walls left in mid air
// On a slope the downhill side of a foundation can stop short of the grass.
const hang = [],
  sides = []
for (const q of walls) {
  if (q.area < 9 || q.wide < 1.5 || q.high < 2.4 || q.kind > 1) continue
  if (OPEN.includes(from(q.v)) || gone.has(q.v)) continue
  let most = 0,
    least = 99
  for (const f of [0.04, 0.5, 0.96]) {
    const [u, v] = at(q, q.lo + q.wide * f),
      up = q.y0 - height(u, v),
      i = u - q.nx * 0.4,
      k = v - q.nz * 0.4
    least = min(least, up)
    if (up < 0.25) continue
    // Something else holds it up.
    if (covered(i, q.y0 - 0.2, k, { ...q, area: 0.1 }, near(i, k, 30))) continue
    most = max(most, up)
  }
  const [x, z] = at(q, (q.lo + q.hi) / 2)
  sides.push({ q, v: q.v, x, z, ym: most, down: least < 0.25 })
}
// The same wall turns a corner. If any side of it stands on the ground, the
// rest should too; if none does and it is high up, it is meant to hang over.
{
  const ends = new Map(),
    key = (q, t) => [...at(q, t), q.y0].map((v) => round(v * 4)).join()
  for (const s of sides)
    for (const t of [s.q.lo, s.q.hi]) {
      const k = key(s.q, t),
        list = ends.get(k)
      if (list) list.push(s)
      else ends.set(k, [s])
    }
  const next = sides.filter((s) => s.down)
  while (next.length) {
    const s = next.pop()
    for (const t of [s.q.lo, s.q.hi])
      for (const o of ends.get(key(s.q, t)))
        if (!o.down) {
          o.down = true
          next.push(o)
        }
  }
}
for (const s of sides)
  if (s.ym > 0 && (s.ym < 3.4 || (s.down && s.ym < 14))) hang.push(s)
console.log("brought down to the ground", hang.length)
// ----------------------------------------------------- streets through buildings
const roads = []
{
  const bin = fs.readFileSync("public/map/streets.bin")
  let o = 2
  for (let n = bin.readUInt16LE(0); n > 0; n--) {
    const kind = bin[o + 1] & 15,
      half = bin[o] / 10,
      many = bin.readUInt16LE(o + 2),
      line = []
    o += 4
    for (let i = 0; i < many; i++, o += 4)
      line.push([bin.readInt16LE(o) / 4, bin.readInt16LE(o + 2) / 4])
    if (kind > 2) continue
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [c, d] = line[i],
        l = hypot(c - a, d - b)
      for (let t = 1.5; t < l; t += 3)
        for (const side of [-0.7, 0, 0.7]) {
          const x = a + ((c - a) * t) / l - ((d - b) / l) * half * side,
            z = b + ((d - b) * t) / l + ((c - a) / l) * half * side,
            y = height(x, z) + 2.2,
            list = near(x, z, 30)
          let n = 0,
            by = null
          for (const [nx, nz] of [
            [1, 0.02],
            [-1, 0.02],
            [0.02, 1],
            [0.02, -1],
          ]) {
            const w = covered(x, y, z, { nx, nz, area: 0.1 }, list)
            if (!w || w.earth) continue
            n++
            by = w
          }
          if (n > 2) roads.push({ v: by.v, x, z, ym: side, by })
        }
    }
  }
}
// ------------------------------------------------- lamps and poles in the road
// Anything thin and upright that stands past the kerb comes out, with whatever
// it carries.
{
  const X0 = -3600,
    Z0 = -1800,
    past = (x, z) => {
      const i = floor((x - X0) / 2.5),
        j = floor((z - Z0) / 2.5)
      return i < 0 || j < 0 || i >= 2120 || j >= 1160
        ? 99
        : (made.lines[(j * 2120 + i) * 4 + 1] - 128) / 7
    },
    poles = new Map(),
    cell = (x, z) => round(x / 2) * 100003 + round(z / 2)
  const middle = (v) => {
    let x = 0,
      y = 1e9,
      top = -1e9,
      z = 0,
      a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9
    for (let k = v; k < v + 4; k++) {
      x += P[k * 3] / 4
      z += P[k * 3 + 2] / 4
      y = min(y, P[k * 3 + 1])
      top = max(top, P[k * 3 + 1])
      a = min(a, P[k * 3])
      b = max(b, P[k * 3])
      c = min(c, P[k * 3 + 2])
      d = max(d, P[k * 3 + 2])
    }
    return { x, z, y, top, wide: hypot(b - a, d - c) }
  }
  for (let v = 0; v < made.corners; v++) {
    if (size[v] !== 4 || abs(N[v * 4 + 1]) > 12) continue
    const q = middle(v),
      g = height(q.x, q.z)
    if (q.wide > 0.7 || q.top - q.y < 2.4 || q.y > g + 1 || q.y < g - 1.4)
      continue
    if (past(q.x, q.z) > -1.1) continue
    poles.set(cell(q.x, q.z), q)
  }
  const had = gone.size
  for (let v = 0; v < made.corners; v++) {
    if (size[v] !== 4 || gone.has(v)) continue
    const q = middle(v)
    if (q.wide > 4.5 || q.top < height(q.x, q.z) + 0.9) continue
    search: for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1]) {
        const p = poles.get(cell(q.x + i * 2, q.z + j * 2))
        if (!p || hypot(p.x - q.x, p.z - q.z) > 1.3 || q.y > p.top + 2.5)
          continue
        gone.add(v)
        break search
      }
  }
  console.log("poles in the road", poles.size, "pieces out", gone.size - had)
}
// ----------------------------------------------------------- posts off the ground
// Lamps, poles, legs and bollards that stop short of the grass, with nothing
// under them to stand on.
{
  const flats = new Map(),
    spot = (x, z) => floor(x / 6) * 100003 + floor(z / 6),
    thin = []
  for (let v = 0; v < made.corners; v++) {
    if (size[v] < 3 || gone.has(v)) continue
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9,
      y0 = 1e9,
      y1 = -1e9
    for (let k = v; k < v + size[v]; k++) {
      a = min(a, P[k * 3])
      b = max(b, P[k * 3])
      c = min(c, P[k * 3 + 2])
      d = max(d, P[k * 3 + 2])
      y0 = min(y0, P[k * 3 + 1])
      y1 = max(y1, P[k * 3 + 1])
    }
    if (N[v * 4 + 1] > 80) {
      if (b - a > 90 || d - c > 90) continue
      for (let i = floor(a / 6); i <= floor(b / 6); i++)
        for (let j = floor(c / 6); j <= floor(d / 6); j++) {
          const k = i * 100003 + j,
            list = flats.get(k)
          if (list) list.push([a, b, c, d, y0, y1])
          else flats.set(k, [[a, b, c, d, y0, y1]])
        }
    } else if (
      size[v] === 4 &&
      abs(N[v * 4 + 1]) < 12 &&
      hypot(b - a, d - c) < 1.3 &&
      y1 - y0 > 1.2
    ) {
      const x = (a + b) / 2,
        z = (c + d) / 2,
        up = y0 - height(x, z)
      if (up > 0.06 && up < 1.3 && height(x, z) > -0.3)
        thin.push({ v, x, z, y0 })
    }
  }
  let n = 0
  for (const q of thin) {
    const held = flats
      .get(spot(q.x, q.z))
      ?.some(
        ([a, b, c, d, y0, y1]) =>
          q.x > a - 0.2 &&
          q.x < b + 0.2 &&
          q.z > c - 0.2 &&
          q.z < d + 0.2 &&
          q.y0 > y0 - 0.4 &&
          q.y0 < y1 + 0.12,
      )
    if (held) continue
    hang.push({ v: q.v, x: q.x, z: q.z, ym: 0 })
    n++
  }
  console.log("posts stood on the ground", n)
}
if (look) {
  const say = (title, list) => {
    const spots = new Map()
    for (const r of list) {
      const k = [
          from(r.v),
          r.by ? from(r.by.v) : "",
          round(r.x / 14),
          round(r.z / 14),
        ].join("|"),
        s = spots.get(k) ?? { n: 0, x: 0, y: 0, z: 0 }
      s.n++
      s.x += r.x
      s.y += r.ym
      s.z += r.z
      spots.set(k, s)
    }
    console.log("\n" + title, list.length)
    ;[...spots]
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 60)
      .forEach(([k, s]) => {
        const [a, b] = k.split("|")
        console.log(
          String(s.n).padStart(4),
          a.replace("build", ""),
          "/",
          b.replace("build", ""),
          round(s.x / s.n),
          round(s.z / s.n),
          "up " + round(s.y / s.n),
        )
      })
  }
  if (process.env.AT) {
    const [x, z, r] = process.env.AT.split(",").map(Number)
    const d = (w) =>
      `${w.wide?.toFixed(2)}x${w.high?.toFixed(2)} y${w.y0?.toFixed(1)} n${w.nx?.toFixed(1)},${w.nz?.toFixed(1)} off ${w.off?.toFixed(2)} [${w.lo?.toFixed(1)} ${w.hi?.toFixed(1)}] #${C[w.v * 4].toString(16)}${C[w.v * 4 + 1].toString(16)}${C[w.v * 4 + 2].toString(16)}`
    for (const q of cut)
      if (hypot(q.x - x, q.z - z) < (r || 7))
        console.log(d(q), q.n, "BY", d(q.by))
  }
  say("windows cut", cut)
  say("same plane", fights)
  say("in mid air", hang)
  say("standing in a street", roads)
  if (process.env.ROADS)
    for (const r of roads)
      if (r.x > -2900 && r.x < -200 && Math.abs(r.z) < 460)
        console.log(
          "ROAD",
          round(r.x),
          round(r.z),
          from(r.v),
          "wall at",
          at(r.by, (r.by.lo + r.by.hi) / 2)
            .map(round)
            .join(),
          "facing",
          r.by.nx.toFixed(1),
          r.by.nz.toFixed(1),
          r.by.wide.toFixed(1) + "x" + r.by.high.toFixed(1),
        )
} else {
  const list = [...gone].sort((a, b) => a - b),
    ahead = fights.map((q) => q.v).filter((v) => !gone.has(v)),
    out = new Int32Array([
      made.corners,
      list.length,
      ahead.length,
      hang.length,
      ...list,
      ...ahead,
      ...hang.map((q) => q.v),
      ...bricked.flat(),
    ]),
    packed = zlib.gzipSync(Buffer.from(out.buffer), { level: 9 })
  fs.writeFileSync("public/map/tidy.bin.gz", packed)
  console.log("left out", list.length, "size", packed.length)
}
