// The streets as drivers and walkers know them: which ones meet, which way each
// one runs, who has the light, and where the sidewalks are. Everything on them
// moves a step at a time, keeps its distance and waits its turn.
import {
  EAST_END,
  GREEN,
  middle,
  phaseAt,
  streetLevel,
  WEST_END,
} from "./avenue"
import { langdon } from "./langdon"
import { stateLine } from "./mall"
import { aside, sidestep, solid } from "./solid"
import { curve, type Street } from "./streets"
const { hypot, min, max, abs, floor, sqrt, PI, atan2, sin, cos } = Math
type P2 = [number, number]
type Height = (x: number, z: number) => number

export type Edge = {
  id: number
  a: number
  b: number
  pts: P2[]
  cut: number[]
  // Which way it heads at each bend, so the outside lane doesn't jump there.
  dirs: P2[]
  long: number
  half: number
  // 1 only from a to b, -1 only from b to a.
  one: number
  // How far short of the corner traffic stops, at each end.
  short: [number, number]
  high: Float32Array
  // Where cars may not go, because something else drives there already.
  shut: boolean
  // Where walkers are already seen to.
  busy: boolean
}
export type Node = {
  x: number
  z: number
  // Streets that meet here, with the way each one leaves.
  arms: { e: Edge; end: 0 | 1; way: number }[]
  lights: boolean
  // The heading that has the green in the first half of the cycle.
  axis: number
  offset: number
  // On University Avenue, which keeps its own time.
  avenue: boolean
}
const noise = (n: number) => {
  const v = sin(n * 91.7 + 1.3) * 43758.5453
  return v - floor(v)
}
const turnOf = (a: number, b: number) =>
  ((((b - a) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI
// How far apart two lines point, never mind which end.
export const skew = (a: number, b: number) => {
  const d = abs(turnOf(a, b))
  return min(d, PI - d)
}
const CYCLE = 26,
  CLEAR = 3

// The big one-way pairs, each drawn the way it runs.
const oneWays: P2[][] = [
  // Johnson, east.
  [
    [-2010, 235],
    [-1788, 281],
    [-805, 300],
    [-745, 262],
    [1370, -1790],
  ],
  // Gorham, then University, west.
  [
    [1045, -1610],
    [-805, 175],
    [-1060, 160],
    [-1995, 180],
  ],
  // Broom up, Bassett down.
  [
    [-200, 540],
    [-680, 60],
  ],
  [
    [-800, 190],
    [-300, 750],
  ],
]
const nearest = (x: number, z: number, line: P2[]) => {
  let far = 1e9,
    dx = 1,
    dz = 0
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      u = line[i][0] - a,
      v = line[i][1] - b,
      l = hypot(u, v) || 1,
      t = min(1, max(0, ((x - a) * u + (z - b) * v) / (l * l))),
      d = hypot(x - a - u * t, z - b - v * t)
    if (d < far) {
      far = d
      dx = u / l
      dz = v / l
    }
  }
  return { far, dx, dz }
}

export function network(streets: Street[], height: Height) {
  // Streets only: no driveways, and nothing on foot.
  let lines = streets
    .filter((s) => s.kind < 3 && s.half >= 3.6 && s.line.length > 1)
    // The drives up to the Capitol's doors are not for through traffic.
    .filter((s) => s.line.some(([x, z]) => hypot(x, z) > 104))
    .map((s) => ({ half: s.half, pts: s.line.map((p): P2 => [p[0], p[1]]) }))
  // Wherever one ends against the side of another, the other is cut in two.
  const ends = lines.flatMap((l) => [l.pts[0], l.pts[l.pts.length - 1]])
  lines = lines.flatMap((l) => {
    const cuts: { k: number; t: number; p: P2 }[] = []
    for (const e of ends) {
      if (e === l.pts[0] || e === l.pts[l.pts.length - 1]) continue
      for (let k = 1; k < l.pts.length; k++) {
        const [a, b] = l.pts[k - 1],
          u = l.pts[k][0] - a,
          v = l.pts[k][1] - b,
          n = u * u + v * v || 1,
          t = ((e[0] - a) * u + (e[1] - b) * v) / n
        if (t < 0 || t > 1) continue
        if (hypot(e[0] - a - u * t, e[1] - b - v * t) > 5) continue
        const p: P2 = [a + u * t, b + v * t]
        if (
          hypot(p[0] - l.pts[0][0], p[1] - l.pts[0][1]) < 8 ||
          hypot(
            p[0] - l.pts[l.pts.length - 1][0],
            p[1] - l.pts[l.pts.length - 1][1],
          ) < 8
        )
          continue
        cuts.push({ k, t, p })
        break
      }
    }
    if (!cuts.length) return [l]
    cuts.sort((a, b) => a.k + a.t - b.k - b.t)
    const out: typeof lines = []
    let from: P2[] = [l.pts[0]],
      k = 1
    for (const c of cuts) {
      while (k < c.k) from.push(l.pts[k++])
      if (hypot(c.p[0] - from[0][0], c.p[1] - from[0][1]) < 8) continue
      out.push({ half: l.half, pts: [...from, c.p] })
      from = [c.p]
    }
    while (k < l.pts.length) from.push(l.pts[k++])
    if (from.length > 1) out.push({ half: l.half, pts: from })
    return out
  })
  // Corners a few metres apart are one corner.
  const nodes: Node[] = [],
    at = (p: P2) => {
      let best = -1,
        far = 15
      nodes.forEach((n, i) => {
        const d = hypot(n.x - p[0], n.z - p[1])
        if (d < far) {
          far = d
          best = i
        }
      })
      if (best >= 0) return best
      nodes.push({
        x: p[0],
        z: p[1],
        arms: [],
        lights: false,
        axis: 0,
        offset: 0,
        avenue: false,
      })
      return nodes.length - 1
    }
  // Short pieces between two corners of one big junction go, and a street that
  // was traced in several pieces is one street again.
  type Rough = { a: number; b: number; half: number; pts: P2[] }
  let rough: Rough[] = lines
    .sort((a, b) => b.half - a.half)
    .map(({ half, pts }) => ({
      a: at(pts[0]),
      b: at(pts[pts.length - 1]),
      half,
      pts,
    }))
    .filter((r) => r.a !== r.b)
  const run = (p: P2[]) => {
      let l = 0
      for (let i = 1; i < p.length; i++)
        l += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
      return l
    },
    count = () => {
      const n = new Int32Array(nodes.length)
      for (const r of rough) {
        n[r.a]++
        n[r.b]++
      }
      return n
    }
  for (let go = true; go;) {
    go = false
    const deg = count()
    for (const r of rough) {
      const l = run(r.pts)
      if (l > 31 || (l > 13 && (deg[r.a] < 3 || deg[r.b] < 3))) continue
      const { a, b } = r
      nodes[a].x =
        (nodes[a].x * deg[a] + nodes[b].x * deg[b]) / (deg[a] + deg[b])
      nodes[a].z =
        (nodes[a].z * deg[a] + nodes[b].z * deg[b]) / (deg[a] + deg[b])
      rough = rough.filter((o) => o !== r)
      for (const o of rough) {
        if (o.a === b) o.a = a
        if (o.b === b) o.b = a
      }
      rough = rough.filter((o) => o.a !== o.b)
      go = true
      break
    }
  }
  for (let go = true; go;) {
    go = false
    const deg = count()
    for (let n = 0; n < nodes.length && !go; n++) {
      if (deg[n] !== 2) continue
      const [r, o] = rough.filter((e) => e.a === n || e.b === n)
      if (!o || abs(r.half - o.half) > 2.2) continue
      const p = r.b === n ? r.pts : [...r.pts].reverse(),
        q = o.a === n ? o.pts : [...o.pts].reverse(),
        a = r.b === n ? r.a : r.b,
        b = o.a === n ? o.b : o.a
      if (a === b) continue
      rough = rough.filter((e) => e !== r && e !== o)
      rough.push({
        a,
        b,
        half: (r.half * run(p) + o.half * run(q)) / (run(p) + run(q)),
        pts: [...p.slice(0, -1), [nodes[n].x, nodes[n].z], ...q.slice(1)],
      })
      go = true
    }
  }
  const edges: Edge[] = []
  const seen = new Set<string>()
  for (const { a, b, half, pts } of rough) {
    const line: P2[] = curve([
        [nodes[a].x, nodes[a].z],
        ...pts.slice(1, -1),
        [nodes[b].x, nodes[b].z],
      ]),
      cut = [0]
    for (let i = 1; i < line.length; i++)
      cut.push(
        cut[i - 1] +
          hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]),
      )
    const long = cut[cut.length - 1],
      mid = line[floor(line.length / 2)],
      mx = line.length > 2 ? mid[0] : (line[0][0] + line[1][0]) / 2,
      mz = line.length > 2 ? mid[1] : (line[0][1] + line[1][1]) / 2,
      key = [min(a, b), max(a, b), Math.round(long / 9)].join()
    // The same street traced twice.
    if (seen.has(key) || long < 9) continue
    seen.add(key)
    let one = 0
    const dx = (line[line.length - 1][0] - line[0][0]) / long,
      dz = (line[line.length - 1][1] - line[0][1]) / long
    for (const w of oneWays) {
      const n = nearest(mx, mz, w),
        d = n.dx * dx + n.dz * dz
      if (n.far < 13 && abs(d) > 0.75) one = d > 0 ? 1 : -1
    }
    const flat = abs(dx) > 0.9,
      onState = flat && mx > -1100 && mx < -50 && abs(mz - stateLine(mx)) < 14,
      onAvenue =
        flat &&
        mx > WEST_END - 30 &&
        // The platoons there come in from Frances Street.
        mx < -960 &&
        abs(mz - middle(mx)) < 20,
      steps = max(1, Math.round(long / 7)),
      high = new Float32Array(steps + 1)
    const e: Edge = {
      id: edges.length,
      a,
      b,
      pts: line,
      cut,
      dirs: line.map((p, i): P2 => {
        const [u, v] = line[max(0, i - 1)],
          [a, b] = line[min(line.length - 1, i + 1)],
          l = hypot(a - u, b - v) || 1
        return [(a - u) / l, (b - v) / l]
      }),
      long,
      half,
      one,
      short: [0, 0],
      high,
      shut: onState || onAvenue,
      busy: onState || onAvenue || nearest(mx, mz, langdon).far < 16,
    }
    const o = [0, 0, 0, 0]
    for (let i = 0; i <= steps; i++) {
      point(e, (i / steps) * long, 0, o)
      high[i] = max(1.5, height(o[0], o[1])) + 0.3
    }
    edges.push(e)
    nodes[a].arms.push({
      e,
      end: 0,
      way: atan2(line[1][1] - line[0][1], line[1][0] - line[0][0]),
    })
    const m = line.length
    nodes[b].arms.push({
      e,
      end: 1,
      way: atan2(
        line[m - 2][1] - line[m - 1][1],
        line[m - 2][0] - line[m - 1][0],
      ),
    })
  }
  nodes.forEach((n, i) => {
    n.arms.sort((a, b) => a.way - b.way)
    for (const { e, end, way } of n.arms) {
      let r = 0
      for (const o of n.arms)
        if (o.e !== e) {
          const k = abs(sin(turnOf(way, o.way)))
          if (k > 0.35) r = max(r, o.e.half / k)
        }
      e.short[end] = n.arms.length > 1 ? min(e.long * 0.42, r + 3) : 2
    }
    const big = n.arms.map((a) => a.e.half).sort((a, b) => b - a)
    n.avenue =
      n.x > WEST_END - 20 &&
      n.x < EAST_END + 20 &&
      abs(n.z - middle(n.x)) < 22 &&
      n.arms.some((a) => a.e.shut)
    n.lights = n.arms.length > 2 && big[0] >= 5.2 && big[1] >= 4.4
    const main = n.arms.find((a) => a.e.half === big[0])
    n.axis = main?.way ?? 0
    n.offset = noise(i) * CYCLE
  })
  return {
    nodes,
    edges,
    // Two for every street, one at each end. Whether somebody is on that
    // crosswalk or waiting to be, and whether something is too close to stop.
    cross: new Uint8Array(edges.length * 2),
    rush: new Uint8Array(edges.length * 2),
  }
}
export type Network = ReturnType<typeof network>

// Where s metres along a street is, and which way it heads there.
export function point(e: Edge, s: number, side: number, out: number[]) {
  const { cut, pts } = e
  let k = 1
  while (k < cut.length - 1 && s > cut[k]) k++
  const [x, z] = pts[k - 1],
    n = cut[k] - cut[k - 1] || 1,
    q = (s - cut[k - 1]) / n,
    t = min(1, max(0, q)),
    [a, b] = e.dirs[k - 1],
    [c, d] = e.dirs[k],
    u = a + (c - a) * t,
    v = b + (d - b) * t,
    l = hypot(u, v) || 1
  out[2] = u / l
  out[3] = v / l
  out[0] = x + (pts[k][0] - x) * q - out[3] * side
  out[1] = z + (pts[k][1] - z) * q + out[2] * side
}
const levelAt = (e: Edge, s: number) => {
  const f = min(1, max(0, s / e.long)) * (e.high.length - 1),
    k = min(e.high.length - 2, floor(f))
  return e.high[k] + (e.high[k + 1] - e.high[k]) * (f - k)
}
// Whether somebody coming in along a heading may go: 1 yes, 0 no.
export function green(n: Node, way: number, t: number) {
  if (n.avenue) {
    const p = phaseAt(n.x, t)[0]
    return p > GREEN + 0.09 && p < 0.93
  }
  if (!n.lights) return true
  const p = (((t + n.offset) % CYCLE) + CYCLE) % CYCLE,
    main = skew(way, n.axis) < 0.7
  return main ? p < CYCLE * 0.55 - CLEAR : p > CYCLE * 0.55 && p < CYCLE - CLEAR
}

// How long a light has left before it changes, in seconds.
export function remains(n: Node, way: number, t: number) {
  if (n.avenue) return max(0, (0.93 - phaseAt(n.x, t)[0]) * 22)
  if (!n.lights) return 1e3
  const p = (((t + n.offset) % CYCLE) + CYCLE) % CYCLE
  return (skew(way, n.axis) < 0.7 ? CYCLE * 0.55 : CYCLE) - CLEAR - p
}
// Cars stop this far short of the corner, clear of the crosswalk.
const LINE = 3.6

type Car = {
  e: Edge
  // 1 from a to b.
  dir: 1 | -1
  // Metres travelled along the street in that direction.
  s: number
  v: number
  lane: number
  bus: boolean
  long: number
  hurry: number
  // The turn it is in the middle of, if any.
  arc: null | {
    to: Edge
    dir: 1 | -1
    lane: number
    p: number[]
    long: number
    at: number
    node: number
    way: number
    left: boolean
  }
  next: Car["arc"]
  stuck: number
  wait: number
  // Could go this moment, if it were its turn.
  able: boolean
  // Shoved out of its lane, and in no state to drive.
  held?: boolean
}
const lanesOf = (e: Edge) =>
  e.one ? (e.half > 6.5 ? 3 : 2) : e.half > 6.5 ? 2 : 1
// How far right of the middle a lane is.
const laneAt = (e: Edge, dir: number, lane: number) => {
  const n = lanesOf(e)
  if (e.one) return dir * ((lane + 0.5) / n - 0.5) * (e.half * 2 - 3)
  return dir * (n === 1 ? min(3.1, e.half * 0.46) : 1.9 + lane * 3.2)
}

// Everything with wheels.
export function traffic(
  { nodes, edges, cross, rush }: Network,
  height: Height,
  many: number,
) {
  const open = edges.filter((e) => !e.shut && e.long > 24),
    cars: Car[] = [],
    level = streetLevel(height)
  const weight = open.map(
    (e) => e.long * (e.half > 6 ? 3 : e.half > 5 ? 1.8 : 0.8),
  )
  const o = [0, 0, 0, 0],
    q = [0, 0, 0, 0]
  let roll = 7
  const rand = () => noise((roll = (roll + 1) % 1e6))
  // Somewhere on the streets, near enough to matter and not in plain sight.
  function settle(c: Car, x: number, z: number, near: number, reach: number) {
    for (let tries = 0; tries < 40; tries++) {
      const pick = floor(rand() * open.length),
        e = open[pick]
      if (rand() * 3 > weight[pick] / e.long) continue
      const dir = (e.one || (rand() < 0.5 ? 1 : -1)) as 1 | -1,
        s = e.short[0] + rand() * max(1, e.long - e.short[0] - e.short[1])
      point(e, dir > 0 ? s : e.long - s, 0, o)
      const d = hypot(o[0] - x, o[1] - z)
      if (d > reach || d < near) continue
      const lane = floor(rand() * lanesOf(e))
      if (
        cars.some(
          (k) =>
            k !== c &&
            !k.arc &&
            k.e === e &&
            k.dir === dir &&
            k.lane === lane &&
            abs(k.s - s) < 16,
        )
      )
        continue
      Object.assign(c, {
        e,
        dir,
        s,
        lane,
        v: 5,
        arc: null,
        next: null,
        stuck: 0,
        wait: 0,
      })
      return true
    }
    return false
  }
  for (let i = 0; i < many; i++) {
    const bus = i % 17 === 5,
      c: Car = {
        e: open[0],
        dir: 1,
        s: 0,
        v: 0,
        lane: 0,
        bus,
        long: bus ? 19 : 5.8,
        hurry: 0.82 + noise(i * 3 + 1) * 0.36,
        arc: null,
        next: null,
        stuck: 0,
        wait: 0,
        able: false,
      }
    cars.push(c)
    settle(c, -900, 60, 0, 2600)
  }
  // Which way next. Mostly straight on, now and then a turn, never back.
  function choose(c: Car): Car["arc"] {
    const end = c.dir > 0 ? 1 : 0,
      n = nodes[c.dir > 0 ? c.e.b : c.e.a],
      mine = n.arms.find((a) => a.e === c.e && a.end === end)!,
      heading = mine.way + PI
    let best: (typeof n.arms)[0] | null = null,
      score = -1
    for (const a of n.arms) {
      if (a.e === c.e || a.e.shut || a.e.long < 14) continue
      // Only onto a street that runs that way, and only if it goes somewhere.
      if (a.e.one && a.e.one !== (a.end === 0 ? 1 : -1)) continue
      const far = nodes[a.end === 0 ? a.e.b : a.e.a]
      if (far.arms.length < 2) continue
      const t = abs(turnOf(heading, a.way))
      if (t > 2.45 || (c.bus && t > 1.9 && a.e.half < 5)) continue
      const v =
        (t < 0.5 ? 1.5 : 0.62) * (0.5 + a.e.half * 0.1) * (0.35 + rand())
      if (v > score) {
        score = v
        best = a
      }
    }
    if (!best) return null
    const dir = best.end === 0 ? 1 : -1,
      turn = turnOf(heading, best.way),
      most = lanesOf(best.e),
      lane = abs(turn) < 0.5 ? min(c.lane, most - 1) : turn > 0 ? most - 1 : 0,
      from = c.e.long - c.e.short[end],
      into = best.e.short[best.end]
    point(
      c.e,
      c.dir > 0 ? from : c.e.long - from,
      laneAt(c.e, c.dir, c.lane),
      o,
    )
    point(
      best.e,
      dir > 0 ? into : best.e.long - into,
      laneAt(best.e, dir, lane),
      q,
    )
    const ax = o[0],
      az = o[1],
      ux = o[2] * c.dir,
      uz = o[3] * c.dir,
      bx = q[0],
      bz = q[1],
      vx = q[2] * dir,
      vz = q[3] * dir,
      d = hypot(bx - ax, bz - az),
      k = d * (abs(turn) < 0.5 ? 0.33 : 0.42)
    // A smooth curve that leaves one lane straight and joins the other straight.
    const p: number[] = []
    let long = 0
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        r = 1 - t,
        a = r * r * r,
        b = 3 * r * r * t,
        e = 3 * r * t * t,
        f = t * t * t,
        x = a * ax + b * (ax + ux * k) + e * (bx - vx * k) + f * bx,
        z = a * az + b * (az + uz * k) + e * (bz - vz * k) + f * bz
      if (i) long += hypot(x - p[(i - 1) * 2], z - p[(i - 1) * 2 + 1])
      p.push(x, z)
    }
    return {
      to: best.e,
      dir,
      lane,
      p,
      long: max(0.5, long),
      at: 0,
      node: c.dir > 0 ? c.e.b : c.e.a,
      way: heading,
      left: turn < -0.5,
    }
  }
  const place = new Float32Array(many * 3),
    turn = new Float32Array(many * 2),
    row = new Map<number, Car[]>(),
    inside: Car[][] = nodes.map(() => [])
  function where(c: Car, i: number) {
    let x, y, z, dx, dz
    if (c.arc) {
      const { p, long, at, to, dir } = c.arc,
        f = min(13.999, max(0, (at / long) * 14)),
        k = floor(f),
        t = f - k
      x = p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * t
      z = p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * t
      dx = p[k * 2 + 2] - p[k * 2]
      dz = p[k * 2 + 3] - p[k * 2 + 1]
      const l = hypot(dx, dz) || 1
      dx /= l
      dz /= l
      const end = c.dir > 0 ? 1 : 0,
        s0 = c.dir > 0 ? c.e.long - c.e.short[end] : c.e.short[end],
        s1 = dir > 0 ? to.short[0] : to.long - to.short[1],
        a = levelAt(c.e, s0),
        b = levelAt(to, s1)
      y = a + (b - a) * (at / long)
      if (nodes[c.arc.node].avenue) y = max(y, level(x) + 0.05)
    } else {
      const s = c.dir > 0 ? c.s : c.e.long - c.s
      point(c.e, s, laneAt(c.e, c.dir, c.lane), o)
      x = o[0]
      z = o[1]
      dx = o[2] * c.dir
      dz = o[3] * c.dir
      y = levelAt(c.e, s)
    }
    place[i * 3] = x
    place[i * 3 + 1] = y
    place[i * 3 + 2] = z
    // Steers into a new heading instead of snapping to it.
    const u = turn[i * 2],
      v = turn[i * 2 + 1],
      m = u || v ? 0.35 : 1,
      a = u + (dx - u) * m,
      b = v + (dz - v) * m,
      l = hypot(a, b) || 1
    turn[i * 2] = a / l
    turn[i * 2 + 1] = b / l
  }
  cars.forEach(where)
  function step(
    t: number,
    dt: number,
    eye: { x: number; y: number; z: number; dx: number; dz: number },
    who: P2[] | null,
  ) {
    rush.fill(0)
    // Who is behind whom.
    row.forEach((l) => (l.length = 0))
    inside.forEach((l) => (l.length = 0))
    for (const c of cars) {
      if (c.arc) inside[c.arc.node].push(c)
      const k = c.e.id * 8 + (c.dir > 0 ? 4 : 0) + c.lane
      if (c.arc) continue
      const queue = row.get(k)
      if (queue) queue.push(c)
      else row.set(k, [c])
    }
    row.forEach((l) => l.sort((a, b) => b.s - a.s))
    const last = (e: Edge, dir: number, lane: number) => {
      const l = row.get(e.id * 8 + (dir > 0 ? 4 : 0) + lane)
      return l?.length ? l[l.length - 1] : null
    }
    const reach = min(2600, 520 + eye.y * 9)
    cars.forEach((c, i) => {
      const x = place[i * 3],
        z = place[i * 3 + 2],
        ux = x - eye.x,
        uz = z - eye.z,
        far = hypot(ux, uz)
      if (c.held) {
        c.v = 0
        c.stuck = 0
        return
      }
      // Gone out of sight, so it comes back somewhere it is needed.
      if (far > reach * 1.15 || c.stuck > 30) {
        if (
          (c.stuck > 30 && far < 150 && ux * eye.dx + uz * eye.dz > 0) ||
          !settle(c, eye.x, eye.z, eye.y > 60 ? 0 : 170, reach)
        )
          c.stuck *= 0.5
        turn[i * 2] = turn[i * 2 + 1] = 0
        where(c, i)
        return
      }
      const cruise =
        (c.bus ? 8 : c.e.half > 6 ? 12.5 : c.e.half > 5 ? 10.5 : 8.2) * c.hurry
      // Room ahead, and how fast whatever is there is going.
      let gap = 1e3,
        lead = cruise,
        want = cruise
      const front = c.long / 2
      if (c.arc) {
        const a = c.arc,
          onto = a.to.id * 2 + (a.dir > 0 ? 0 : 1)
        want = min(want, abs(a.long) < 16 ? 5.2 : 7.6)
        // Turning gives way to whoever is on the crosswalk.
        if (cross[onto]) {
          gap = max(0.4, a.long - a.at - front - 1)
          lead = 0
        } else if (c.v > 1) rush[onto] = 1
        const l = last(a.to, a.dir, a.lane),
          s0 = a.to.short[a.dir > 0 ? 0 : 1]
        if (l && a.long - a.at + (l.s - s0) - front - l.long / 2 < gap) {
          gap = a.long - a.at + (l.s - s0) - front - l.long / 2
          lead = l.v
        }
        for (const k of inside[a.node])
          if (k !== c && k.arc && k.arc.to === a.to && k.arc.lane === a.lane) {
            const d = a.long - a.at - (k.arc.long - k.arc.at)
            if (d > 0 && d - front - k.long / 2 < gap) {
              gap = d - front - k.long / 2
              lead = k.v
            }
          }
      } else {
        const l = row.get(c.e.id * 8 + (c.dir > 0 ? 4 : 0) + c.lane)!,
          j = l.indexOf(c)
        if (j > 0) {
          gap = l[j - 1].s - c.s - front - l[j - 1].long / 2
          lead = l[j - 1].v
        }
        const end = c.dir > 0 ? 1 : 0,
          left = c.e.long - c.e.short[end] - c.s
        if (left < 60 && !c.next) {
          c.next = choose(c)
          // Nowhere to go: a dead end, so it turns up elsewhere.
          if (!c.next) c.stuck = left < 12 ? 99 : c.stuck
        }
        const n = nodes[c.dir > 0 ? c.e.b : c.e.a]
        if (left < 45) {
          let go = !!c.next
          const a = c.next,
            here = c.e.id * 2 + end,
            line = n.arms.length > 2 ? LINE : 0,
            // Too late to stop at the line without standing on the brakes.
            late = left - front - line < (c.v * c.v) / 11 && c.v > 2
          if (a && n.arms.length > 2) {
            const ends = remains(n, a.way, t)
            // Yellow: whoever can't stop carries on.
            if (!green(n, a.way, t) && !(late && ends <= 0 && ends > -CLEAR))
              go = false
            // Somebody is crossing here, or on the street it is turning into.
            if (!late && cross[here]) go = false
            else if (go && cross[a.to.id * 2 + (a.dir > 0 ? 0 : 1)]) go = false
            else if (go && c.v > 1.5 && left - front - line < 9 + c.v)
              rush[here] = 1
            // Nobody crossing, nobody coming the other way if turning left.
            for (const k of inside[c.dir > 0 ? c.e.b : c.e.a]) {
              if (!k.arc) continue
              const b = k.arc,
                same = abs(turnOf(a.way, b.way)) < 0.6,
                facing = abs(turnOf(a.way, b.way)) > 2.5
              if (same) {
                if (b.to === a.to && b.lane === a.lane && b.at < c.long + 2)
                  go = false
              } else if (facing ? a.left || b.left : true) go = false
            }
            // Never into a box there is no way out of.
            const l = last(a.to, a.dir, a.lane)
            if (
              l &&
              l.s - a.to.short[a.dir > 0 ? 0 : 1] < c.long + l.long / 2
            ) {
              go = false
              // Somewhere else, then.
              if (c.v < 0.3 && rand() < dt * 0.5) c.next = null
            }
            c.able = go
            // Without lights, whoever has waited longest goes first.
            if (go && !n.lights && !n.avenue)
              for (const w of cars) {
                if (w === c || w.arc || !w.next || w.next.node !== a.node)
                  continue
                const e = w.dir > 0 ? 1 : 0,
                  d = w.e.long - w.e.short[e] - w.s
                if (d > 9 || skew(w.next.way, a.way) < 0.6) continue
                if (
                  w.e.half > c.e.half + 0.6 ||
                  (abs(w.e.half - c.e.half) <= 0.6 &&
                    (w.wait > c.wait || (w.wait === c.wait && w.e.id < c.e.id)))
                )
                  go = false
              }
          }
          c.wait = left < 9 && c.v < 1 ? c.wait + dt : go ? c.wait : 0
          if (!go) {
            // A little past the line already: up to the corner, then.
            const room = left - front - line,
              to = room > -1 ? max(0.4, room) : left - front
            if (to < gap) {
              gap = to
              lead = 0
            }
          } else if (a && a.long < 17) want = min(want, 5 + left * 0.3)
        }
      }
      // Somebody on foot in the way.
      for (let w = 0; who && w < who.length; w++) {
        const a = who[w][0] - x,
          b = who[w][1] - z,
          dx = turn[i * 2],
          dz = turn[i * 2 + 1],
          ahead = a * dx + b * dz
        if (ahead > 0 && ahead < 30 && abs(a * dz - b * dx) < 2.4) {
          const d = ahead - front - 1.6
          if (d < gap) {
            gap = d
            lead = 0
          }
        }
      }
      // The intelligent driver model: speed up toward a cruise, ease off as the
      // room ahead runs out.
      const brake = 3.2,
        pull = 2.1,
        keep =
          2.2 +
          max(0, c.v * 1.1 + (c.v * (c.v - lead)) / (2 * sqrt(brake * pull))),
        a =
          pull *
          (1 -
            (c.v / max(0.5, want)) ** 4 -
            (gap < 900 ? (keep / max(0.3, gap)) ** 2 : 0))
      c.v = max(0, min(cruise, c.v + max(-9, a) * dt))
      if (gap < 0.5) c.v = 0
      c.stuck = c.v < 0.2 ? c.stuck + dt : 0
      const go = c.v * dt
      if (c.arc) {
        c.arc.at += go
        if (c.arc.at >= c.arc.long) {
          const { to, dir, lane, at, long } = c.arc
          c.e = to
          c.dir = dir
          c.lane = lane
          c.s = to.short[dir > 0 ? 0 : 1] + at - long
          c.arc = c.next = null
          c.wait = 0
        }
      } else {
        c.s += go
        const stop = c.e.long - c.e.short[c.dir > 0 ? 1 : 0]
        if (c.s >= stop) {
          if (c.next) {
            c.next.at = c.s - stop
            c.arc = c.next
          } else c.s = stop
        }
      }
      where(c, i)
    })
  }
  return { cars, place, turn, step }
}

// ------------------------------------------------------------------- on foot
// Somebody walking a sidewalk: which street, which side of it, which way.
type Walker = {
  e: Edge
  side: 1 | -1
  dir: 1 | -1
  s: number
  pace: number
  // How far out from the kerb they keep, and how far they have been pushed.
  out: number
  shy: number
  x: number
  z: number
  y: number
  dx: number
  dz: number
  held?: boolean
  // Rounding a corner or crossing: from here to there.
  hop: null | {
    pts: number[]
    at: number
    long: number
    then: [Edge, 1 | -1, 1 | -1, number]
    // Waiting for the light at this corner, facing this way.
    wait: number
    way: number
    // Where along it the road begins.
    kerb: number
    // Which end of which street they are crossing.
    over: number
  }
  still: number
}
export function walkers(
  { nodes, edges, cross, rush }: Network,
  height: Height,
  many: number,
) {
  const open = edges.filter((e) => !e.busy && e.long > 30),
    folk: Walker[] = [],
    o = [0, 0, 0, 0]
  let roll = 31,
    sorted = false
  const rand = () => noise((roll = (roll + 1) % 1e6) + 0.37)
  // The middle of the sidewalk, and how far to bend round what stands on it.
  const bends = new Map<number, { line: Float32Array | null; lost: number }>()
  function bend(e: Edge, side: 1 | -1) {
    if (!solid.ready) return null
    const id = e.id * 2 + (side > 0 ? 1 : 0)
    let b = bends.get(id)
    if (!b) {
      b = sidestep(
        (d, s, to) => point(e, d, side * (e.half + 2.5 + s), to),
        e.long,
        0,
        6,
      )
      bends.set(id, b)
    }
    return b
  }
  // Some sidewalks are fenced off or built over the whole way across.
  const closed = (e: Edge, side: 1 | -1) => (bend(e, side)?.lost ?? 0) > 0.04
  const lane = (w: Walker) => {
    const lean = aside(bend(w.e, w.side)?.line ?? null, w.s)
    return (
      w.side *
      (w.e.half + 2.5 + w.out * (1 - min(0.8, abs(lean))) + w.shy + lean)
    )
  }
  function settle(
    w: Walker,
    x: number,
    z: number,
    near: number,
    reach: number,
  ) {
    for (let tries = 0; tries < 30; tries++) {
      const e = open[floor(rand() * open.length)],
        s =
          e.short[0] + 4 + rand() * max(1, e.long - e.short[0] - e.short[1] - 8)
      point(e, s, 0, o)
      const d = hypot(o[0] - x, o[1] - z)
      if (d > reach || d < near) continue
      const side = rand() < 0.5 ? 1 : -1
      if (closed(e, side)) continue
      w.e = e
      w.s = s
      w.side = side
      w.dir = rand() < 0.5 ? 1 : -1
      w.hop = null
      w.shy = 0
      return true
    }
    return false
  }
  for (let i = 0; i < many; i++) {
    const w: Walker = {
      e: open[0],
      side: 1,
      dir: 1,
      s: 0,
      pace: 1.05 + rand() * 0.65,
      out: 0,
      shy: 0,
      x: 0,
      z: 0,
      y: 0,
      dx: 1,
      dz: 0,
      hop: null,
      still: 0,
    }
    folk.push(w)
    settle(w, -900, 60, 0, 1400)
  }
  // At a corner the sidewalk carries on round it. The next arm on this side of
  // the street is the one to follow, or else they cross.
  function corner(w: Walker) {
    const end = w.dir > 0 ? 1 : 0,
      ni = w.dir > 0 ? w.e.b : w.e.a,
      n = nodes[ni],
      i = n.arms.findIndex((a) => a.e === w.e && a.end === end),
      many = n.arms.length
    if (i < 0 || many < 2) {
      w.dir = -w.dir as 1 | -1
      return
    }
    // Which side of the arm they are on, looking out from the corner: 1 is the
    // side toward the next arm round.
    const outward = end === 0 ? w.side : -w.side,
      cross = rand() < 0.34 && many > 2,
      next = n.arms[(i + (outward > 0 ? 1 : many - 1)) % many],
      // Their side of the next arm faces back toward this one.
      sideOut = outward > 0 ? -1 : 1
    const spot = (
      a: (typeof n.arms)[0],
      side: number,
      far: number,
    ): [number, number] => {
      const s = a.end === 0 ? far : a.e.long - far
      point(a.e, s, (a.end === 0 ? side : -side) * (a.e.half + 2.5 + w.out), o)
      return [o[0], o[1]]
    }
    if (cross && !closed(w.e, -w.side as 1 | -1)) {
      // Over this street, right by the corner, to the same sidewalk opposite.
      const arm = n.arms[i],
        far = min(arm.e.long * 0.4, arm.e.short[arm.end] + 1.4),
        [ax, az] = spot(arm, outward, far),
        [bx, bz] = spot(arm, -outward, far),
        long = hypot(bx - ax, bz - az)
      w.hop = {
        pts: [w.x, w.z, ax, az, bx, bz],
        at: 0,
        long: hypot(ax - w.x, az - w.z) + long,
        then: [
          w.e,
          -w.side as 1 | -1,
          rand() < 0.5 ? w.dir : (-w.dir as 1 | -1),
          arm.end === 0 ? far : arm.e.long - far,
        ],
        wait: ni,
        way: arm.way + PI / 2,
        kerb: hypot(ax - w.x, az - w.z) + 0.8,
        over: arm.e.id * 2 + arm.end,
      }
      return
    }
    const far = next.e.short[next.end],
      [bx, bz] = spot(next, sideOut, far),
      [ax, az] = spot(n.arms[i], outward, w.e.short[end]),
      // Where the two sidewalks would meet.
      p = n.arms[i].way,
      q = next.way,
      d = sin(turnOf(p, q))
    let mx = (ax + bx) / 2,
      mz = (az + bz) / 2
    if (abs(d) > 0.3) {
      const t = ((bx - ax) * sin(q) - (bz - az) * cos(q)) / d
      if (abs(t) < 40) {
        mx = ax + cos(p) * t
        mz = az + sin(p) * t
      }
    }
    w.hop = {
      pts: [w.x, w.z, mx, mz, bx, bz],
      at: 0,
      long: hypot(mx - w.x, mz - w.z) + hypot(bx - mx, bz - mz),
      then: [
        next.e,
        (next.end === 0 ? sideOut : -sideOut) as 1 | -1,
        next.end === 0 ? 1 : -1,
        next.end === 0 ? far : next.e.long - far,
      ],
      wait: -1,
      way: 0,
      kerb: 0,
      over: -1,
    }
    if (next.e.busy || closed(w.hop.then[0], w.hop.then[1])) {
      w.hop = null
      w.dir = -w.dir as 1 | -1
    }
  }
  function step(
    t: number,
    dt: number,
    eye: { x: number; y: number; z: number },
    who: P2[] | null,
  ) {
    const reach = min(900, 330 + eye.y * 3)
    if (solid.ready && !sorted) {
      sorted = true
      folk.forEach((w) => {
        if (closed(w.e, w.side)) settle(w, eye.x, eye.z, 60, reach)
      })
    }
    cross.fill(0)
    folk.forEach((w, i) => {
      if (w.held) return
      if (hypot(w.x - eye.x, w.z - eye.z) > reach * 1.2) {
        settle(w, eye.x, eye.z, eye.y > 40 ? 0 : 90, reach)
        w.x = 1e6
      }
      let go = w.pace * dt
      if (w.hop) {
        const h = w.hop
        // Wait at the kerb for the light.
        if (h.wait >= 0 && h.at + go > h.kerb && h.at <= h.kerb) {
          const n = nodes[h.wait]
          if (n.lights || n.avenue) {
            // Only on a fresh light, with time to get across.
            if (!green(n, h.way, t) || remains(n, h.way, t) < 4.5) go = 0
          } else {
            // Steps up, looks, and goes once whatever is coming has stopped.
            cross[h.over] = 1
            if (w.still < 0.7 || rush[h.over]) go = 0
          }
        } else if (h.over >= 0 && h.at > h.kerb && h.at < h.long - 1) {
          cross[h.over] = 1
          // Caught out by the light: a bit of a jog.
          const n = nodes[h.wait]
          if (
            (n.lights || n.avenue) &&
            remains(n, h.way, t) < (h.long - h.at) / w.pace
          )
            go *= 1.6
        }
        h.at += go
        w.still = go ? 0 : w.still + dt
        const [x0, z0, x1, z1, x2, z2] = h.pts,
          l0 = hypot(x1 - x0, z1 - z0),
          f = h.at < l0 ? h.at / (l0 || 1) : (h.at - l0) / (h.long - l0 || 1),
          [ax, az, bx, bz] = h.at < l0 ? [x0, z0, x1, z1] : [x1, z1, x2, z2]
        const l = hypot(bx - ax, bz - az) || 1
        w.x = ax + (bx - ax) * min(1, f)
        w.z = az + (bz - az) * min(1, f)
        w.dx = (bx - ax) / l
        w.dz = (bz - az) / l
        if (h.at >= h.long) {
          ;[w.e, w.side, w.dir, w.s] = h.then
          w.hop = null
          w.shy = 0
        }
      } else {
        w.s += go * w.dir
        const lo = w.e.short[0],
          hi = w.e.long - w.e.short[1]
        // People keep right, so two streams pass without meeting.
        const keep =
          (w.dir * w.side > 0 ? 0.75 : -0.55) + (noise(i) - 0.5) * 0.7
        w.out += (keep - w.out) * min(1, dt * 1.4)
        point(w.e, min(w.e.long, max(0, w.s)), lane(w), o)
        const nx = -o[3] * w.side,
          nz = o[2] * w.side
        let push = 0
        for (let k = 0; who && k < who.length; k++) {
          const a = o[0] - who[k][0],
            b = o[1] - who[k][1],
            d = hypot(a, b)
          if (d < 1.5) push += (a * nx + b * nz >= 0 ? 1 : -1) * (1.5 - d) * 1.6
        }
        // Anything solid on this bit of sidewalk sends them to the curb.
        if (
          solid.ready &&
          (solid.at(o[0], o[1]) ||
            solid.at(o[0] + o[2] * w.dir * 1.6, o[1] + o[3] * w.dir * 1.6))
        )
          push -= 1.4
        w.shy = push
          ? w.shy + push * min(1, dt * 5)
          : w.shy * max(0, 1 - dt * 0.5)
        w.shy = max(-2.4, min(4.2, w.shy))
        point(w.e, min(w.e.long, max(0, w.s)), lane(w), o)
        w.x = o[0]
        w.z = o[1]
        w.dx = o[2] * w.dir
        w.dz = o[3] * w.dir
        w.still = 0
        if (w.dir > 0 ? w.s >= hi : w.s <= lo) corner(w)
      }
      w.y = max(0.3, height(w.x, w.z)) + 0.12
    })
  }
  return { folk, step }
}
