// The streets as drivers and walkers know them: which ones meet, which way each
// one runs, who has the light, and where the sidewalks are. Everything on them
// moves a step at a time, keeps its distance and waits its turn.
import { EAST_END, GREEN, middle, phaseAt, WEST_END } from "./avenue"
import { langdon } from "./langdon"
import type { Role } from "./liveries"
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
  // How fast the bends let anybody go, every seven metres.
  calm: Float32Array
  // Where cars may not go, because something else drives there already.
  shut: boolean
  // The avenue's own cars leave town this way.
  after: boolean
  // Bends too tight for a bus to share with anybody.
  tight: boolean
  // Shut, but not to buses.
  tram: boolean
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
  // Campus Drive into Johnson, east.
  [
    [-3597, 199],
    [-3331, 170],
    [-2765, 74],
    [-2527, 64],
    [-2445, 70],
    [-2346, 126],
    [-2283, 149],
    [-2148, 157],
    [-2069, 189],
    [-1890, 270],
    [-1754, 283],
    [-1083, 298],
    [-856, 303],
    [-806, 300],
    [-764, 273],
    [1370, -1790],
  ],
  // Gorham, then University, west.
  [
    [1045, -1610],
    [-800, 165],
    [-1080, 161],
    [-2137, 142],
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
// Where the avenue's cars go once they are past the stadium.
export const onward: P2[] = [
  [-2110, 143],
  [-2172, 140],
  [-2208, 139],
  [-2248, 135],
  [-2303, 119],
  [-2351, 92],
  [-2409, 68],
  [-2465, 56],
  [-2532, 53],
  [-2669, 60],
  [-2760, 63],
  [-2889, 76],
  [-2986, 90],
  [-3231, 142],
  [-3330, 158],
  [-3597, 172],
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

// The same line with a point every few metres and its corners rubbed off, so
// whoever follows it turns a little at a time.
export function eased(line: P2[], every = 4, times = 10): P2[] {
  const cut = [0]
  for (let i = 1; i < line.length; i++)
    cut.push(
      cut[i - 1] +
        hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]),
    )
  const long = cut[cut.length - 1],
    n = max(2, Math.round(long / every)),
    from: P2[] = []
  for (let i = 0, k = 1; i <= n; i++) {
    const s = (i / n) * long
    while (k < cut.length - 1 && s > cut[k]) k++
    const t = (s - cut[k - 1]) / (cut[k] - cut[k - 1] || 1),
      [a, b] = line[k - 1],
      [c, d] = line[k]
    from.push([a + (c - a) * t, b + (d - b) * t])
  }
  let to = from
  for (; times > 0; times--)
    to = to.map(([x, z], i): P2 => {
      if (!i || i === n) return [x, z]
      const u = (to[i - 1][0] + x * 2 + to[i + 1][0]) / 4,
        v = (to[i - 1][1] + z * 2 + to[i + 1][1]) / 4,
        d = hypot(u - from[i][0], v - from[i][1]),
        k = d > 0.9 ? 0.9 / d : 1
      // Never far from where the road is painted.
      return [
        from[i][0] + (u - from[i][0]) * k,
        from[i][1] + (v - from[i][1]) * k,
      ]
    })
  return to
}
export function network(streets: Street[]) {
  // Streets only: no driveways, and nothing on foot.
  let lines = streets
    .filter((s) => s.kind < 3 && s.half >= 3.6 && s.line.length > 1)
    // The drives up to the Capitol's doors are not for through traffic.
    .filter((s) => s.line.some(([x, z]) => hypot(x, z) > 104))
    .map((s) => ({ half: s.half, pts: s.line.map((p): P2 => [p[0], p[1]]) }))
  // Wherever one ends against the side of another, the other is cut in two.
  const ends = lines.flatMap((l) => [l.pts[0], l.pts[l.pts.length - 1]])
  // And where two simply cross, both are.
  lines.forEach((l, i) => {
    for (const o of lines.slice(i + 1))
      for (let j = 1; j < l.pts.length; j++)
        for (let k = 1; k < o.pts.length; k++) {
          const [a, b] = l.pts[j - 1],
            [c, d] = o.pts[k - 1],
            ux = l.pts[j][0] - a,
            uz = l.pts[j][1] - b,
            vx = o.pts[k][0] - c,
            vz = o.pts[k][1] - d,
            w = ux * vz - uz * vx
          if (!w) continue
          const t = ((c - a) * vz - (d - b) * vx) / w,
            q = ((c - a) * uz - (d - b) * ux) / w
          if (t < 0 || t > 1 || q < 0 || q > 1) continue
          const p: P2 = [a + ux * t, b + uz * t]
          if (ends.every((e) => hypot(e[0] - p[0], e[1] - p[1]) > 16))
            ends.push(p)
        }
  })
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
    const line: P2[] = eased(
        curve([
          [nodes[a].x, nodes[a].z],
          ...pts.slice(1, -1),
          [nodes[b].x, nodes[b].z],
        ]),
      ),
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
    let one = 0,
      by = 13
    const dx = (line[line.length - 1][0] - line[0][0]) / long,
      dz = (line[line.length - 1][1] - line[0][1]) / long
    for (const w of oneWays) {
      const n = nearest(mx, mz, w),
        d = n.dx * dx + n.dz * dz
      if (n.far < by && abs(d) > 0.75) {
        one = d > 0 ? 1 : -1
        by = n.far
      }
    }
    const flat = abs(dx) > 0.9,
      onState = flat && mx > -1100 && mx < -50 && abs(mz - stateLine(mx)) < 14,
      onAvenue =
        flat &&
        mx > WEST_END - 30 &&
        // The platoons there come in from Frances Street.
        mx < -960 &&
        abs(mz - middle(mx)) < 20,
      after =
        half > 4 &&
        mx < onward[0][0] &&
        // Only the side that runs west. The other has its own cars.
        nearest(mx, mz, onward).far < 5 &&
        abs(dz) < 0.6,
      steps = max(2, Math.round(long / 7)),
      calm = new Float32Array(steps + 1).fill(40)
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
      calm,
      shut: onState || onAvenue || after,
      after,
      // Rapid Route A has State Street to itself as far as Gorham.
      tram: onState && mx > -640,
      tight: false,
      busy: onState || onAvenue || nearest(mx, mz, langdon).far < 16,
    }
    // Round a bend no faster than coffee allows, and ready for it in time.
    const o = [0, 0, 0, 0],
      every = long / steps
    for (let i = 1; i < steps; i++) {
      point(e, (i - 1) * every, 0, o)
      const was = atan2(o[2], o[3])
      point(e, (i + 1) * every, 0, o)
      const turn = abs(turnOf(was, atan2(o[2], o[3]))) / (every * 2)
      calm[i] = min(40, max(3.6, sqrt(2.3 / max(turn, 1e-4))))
    }
    e.tight = calm.some((v) => v < 5.4)
    for (let i = 1; i <= steps; i++)
      calm[i] = min(calm[i], sqrt(calm[i - 1] ** 2 + 3.4 * every))
    for (let i = steps - 1; i >= 0; i--)
      calm[i] = min(calm[i], sqrt(calm[i + 1] ** 2 + 3.4 * every))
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
      (n.x > WEST_END - 20 &&
        n.x < EAST_END + 20 &&
        abs(n.z - middle(n.x)) < 22 &&
        n.arms.some((a) => a.e.shut)) ||
      n.arms.some((a) => a.e.after)
    n.lights = n.arms.length > 2 && big[0] >= 5.2 && big[1] >= 4.4
    const main = n.arms.find((a) => a.e.half === big[0])
    n.axis = main?.way ?? 0
    n.offset = noise(i) * CYCLE
  })
  // A street that comes in along the avenue rather than across it has nowhere
  // to wait that isn't in the way.
  for (const e of edges) {
    if (e.shut) continue
    const o = [0, 0, 0, 0]
    for (const end of [0, 1] as const) {
      if (!nodes[end ? e.b : e.a].avenue) continue
      const s = e.short[end] + 2
      point(e, end ? e.long - s : s, 0, o)
      const far =
        o[0] > onward[0][0]
          ? abs(o[1] - middle(o[0]))
          : nearest(o[0], o[1], onward).far
      if (far < 9 + e.half * 0.5) e.shut = true
    }
  }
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
  // They are evenly spaced, near enough to guess.
  let k = max(
    1,
    min(cut.length - 1, floor((s / e.long) * (cut.length - 1)) + 1),
  )
  while (k > 1 && s < cut[k - 1]) k--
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
// The streets within reach of whoever is looking, worked out again only when they
// have gone somewhere else.
function handy(open: Edge[]) {
  let x = 1e9,
    z = 1e9,
    r = 0,
    near: Edge[] = []
  return (u: number, w: number, reach: number) => {
    if (hypot(u - x, w - z) < 40 && abs(reach - r) < reach * 0.15) return near
    x = u
    z = w
    r = reach
    near = open.filter((e) => {
      const m = e.pts[floor(e.pts.length / 2)]
      return hypot(m[0] - x, m[1] - z) < reach + e.long / 2
    })
    return near
  }
}
// Cars stop this far short of the corner, clear of the crosswalk.
const LINE = 3.6

// One way through a corner, from a lane to a lane.
export type Move = {
  id: number
  from: Edge
  out: 1 | -1
  leave: number
  to: Edge
  dir: 1 | -1
  lane: number
  // A curve, fifteen points of it.
  p: number[]
  long: number
  fast: number
  node: number
  way: number
  turn: number
}
export type Car = {
  e: Edge
  // 1 from a to b.
  dir: 1 | -1
  // Metres the front axle has travelled along the street in that direction.
  s: number
  v: number
  // How hard it is pulling or braking, so neither starts with a jerk.
  a: number
  lane: number
  // How far right of the middle it is, which takes a while to change.
  off: number
  bus: boolean
  // From the front axle: to the bumper ahead, and to the bumper behind.
  nose: number
  tail: number
  // Between the axles.
  base: number
  hurry: number
  // The turn it is in the middle of, how far round, and how far off its line.
  arc: Move | null
  at: number
  drift: number
  // What it means to do at the corner, and whether the corner is its own yet.
  next: Move | null
  mine: Move | null
  halted: boolean
  stuck: number
  wait: number
  // Up or down: how steep the road under it is, along the way it is going.
  grade: number
  // Shoved out of its lane, and in no state to drive.
  held?: boolean
  // For patrol.ts. How much faster than most, how far over to the right it
  // means to be, how long it is stopping for, and whether it has its siren on.
  haste: number
  berth: number
  rest: number
  siren: boolean
  // Kept where it is, however far away the visitor goes.
  keep: boolean
  // Going along the edge so slowly that everybody passes it.
  crawl: boolean
  // What it does for a living, if it is anything in particular.
  role?: Role
}
const lanesOf = (e: Edge) =>
  e.one ? (e.half > 6.5 ? 3 : 2) : e.half > 6.5 ? 2 : 1
// How far right of the middle a lane is, for somebody driving in it.
export const laneAt = (e: Edge, lane: number) => {
  const n = lanesOf(e)
  if (e.one) return (lane - (n - 1) / 2) * min(3.5, (e.half * 2 - 2.6) / n)
  // A road this wide has a median.
  if (e.half > 11) return 3.9 + lane * 3.4
  return n === 1 ? min(3.1, max(1.85, e.half * 0.46)) : 1.9 + lane * 3.2
}
const slow = (e: Edge, s: number) => {
  const f = min(1, max(0, s / e.long)) * (e.calm.length - 1),
    k = min(e.calm.length - 2, floor(f))
  return e.calm[k] + (e.calm[k + 1] - e.calm[k]) * (f - k)
}
type Look = { x: number; y: number; z: number; dx: number; dz: number }

// Everything with wheels.
export function traffic(
  { nodes, edges, cross, rush }: Network,
  many: number,
  // Whether something that isn't one of these is in a corner already.
  taken: (n: Node) => boolean = () => false,
) {
  const open = edges.filter((e) => (!e.shut || e.tram) && e.long > 24),
    cars: Car[] = []
  const popular = (e: Edge) => (e.half > 6 ? 3 : e.half > 5 ? 1.8 : 0.8)
  const o = [0, 0, 0, 0],
    q = [0, 0, 0, 0],
    around = handy(open),
    // How many are on each street, so a quiet one isn't filled up.
    load = new Uint16Array(edges.length)
  let roll = 7,
    // How much looking for places there is time for this frame.
    patience = 1e9
  const rand = () => noise((roll = (roll + 1) % 1e6))
  const place = new Float32Array(many * 3),
    turn = new Float32Array(many * 2),
    // Where each back axle is. The front one steers and the back one follows.
    rear = new Float32Array(many * 2),
    rows: (Car[] | undefined)[] = Array.from({ length: edges.length * 8 }),
    // The ones with anybody in them this frame.
    queues: Car[][] = [],
    waits: number[] = [],
    ahead_ = (a: Car, b: Car) => b.s - a.s,
    row = (e: Edge, dir: number, lane: number) =>
      rows[e.id * 8 + (dir > 0 ? 4 : 0) + lane],
    // Whose turn it is at every corner, and who is on the way to it.
    claims: Car[][] = nodes.map(() => []),
    coming: Car[][] = nodes.map(() => [])
  const nodeOf = (c: Car) => (c.dir > 0 ? c.e.b : c.e.a),
    endOf = (c: Car): 0 | 1 => (c.dir > 0 ? 1 : 0),
    leftOf = (c: Car) => c.e.long - c.e.short[endOf(c)] - c.s,
    // How far through its corner it is, even once it is out the other side.
    through = (c: Car, m: Move) =>
      c.arc === m
        ? c.at
        : c.e === m.to && c.dir === m.dir
          ? m.long + c.s - m.to.short[m.dir > 0 ? 0 : 1]
          : c.e === m.from
            ? -leftOf(c)
            : 1e3
  // ---------------------------------------------------------- ways round corners
  const moves = new Map<number, Move>(),
    clashes = new Map<number, boolean>()
  function moveTo(
    from: Edge,
    out: 1 | -1,
    leave: number,
    to: Edge,
    dir: 1 | -1,
    lane: number,
    way: number,
    bend: number,
  ) {
    const key =
        (from.id * 8 + (out > 0 ? 4 : 0) + leave) * 8192 +
        to.id * 8 +
        (dir > 0 ? 4 : 0) +
        lane,
      had = moves.get(key)
    if (had) return had
    const end = out > 0 ? 1 : 0,
      s0 = from.long - from.short[end],
      s1 = to.short[dir > 0 ? 0 : 1]
    point(from, out > 0 ? s0 : from.long - s0, out * laneAt(from, leave), o)
    point(to, dir > 0 ? s1 : to.long - s1, dir * laneAt(to, lane), q)
    const ux = o[2] * out,
      uz = o[3] * out,
      vx = q[2] * dir,
      vz = q[3] * dir,
      d = hypot(q[0] - o[0], q[1] - o[1]),
      k = from === to ? 9 : d * (abs(bend) < 0.5 ? 0.33 : 0.42),
      // A smooth curve that leaves one lane straight and joins the other straight.
      p: number[] = []
    let long = 0
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        r = 1 - t,
        a = r * r * r,
        b = 3 * r * r * t,
        e = 3 * r * t * t,
        f = t * t * t,
        x = a * o[0] + b * (o[0] + ux * k) + e * (q[0] - vx * k) + f * q[0],
        z = a * o[1] + b * (o[1] + uz * k) + e * (q[1] - vz * k) + f * q[1]
      if (i) long += hypot(x - p[i * 2 - 2], z - p[i * 2 - 1])
      p.push(x, z)
    }
    long = max(0.5, long)
    const m: Move = {
      id: moves.size,
      from,
      out,
      leave,
      to,
      dir,
      lane,
      p,
      long,
      fast: max(2.4, min(12.5, sqrt((2.3 * long) / max(0.05, abs(bend))))),
      node: out > 0 ? from.b : from.a,
      way,
      turn: bend,
    }
    moves.set(key, m)
    return m
  }
  const apart = (m: Move, n: Move) => {
    let far = 1e9
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 14; j++) {
        const x = m.p[i * 2],
          z = m.p[i * 2 + 1],
          a = n.p[j * 2],
          b = n.p[j * 2 + 1],
          u = n.p[j * 2 + 2] - a,
          v = n.p[j * 2 + 3] - b,
          t = min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
        far = min(far, hypot(x - a - u * t, z - b - v * t))
      }
    return far
  }
  // Whether two ways through a corner get in each other's way.
  function clash(m: Move, n: Move) {
    if (m === n || (m.from === n.from && m.leave === n.leave)) return false
    const key = min(m.id, n.id) * 65536 + max(m.id, n.id)
    let v = clashes.get(key)
    if (v === undefined) {
      v = apart(m, n) < (m.from === n.from ? 2.3 : 3)
      clashes.set(key, v)
    }
    return v
  }
  // Which way next. Mostly straight on, now and then a turn, never back.
  function choose(c: Car): Move | null {
    const end = endOf(c),
      n = nodes[nodeOf(c)],
      mine = n.arms.find((a) => a.e === c.e && a.end === end)
    if (!mine) return null
    const heading = mine.way + PI,
      here = lanesOf(c.e)
    let best: (typeof n.arms)[0] | null = null,
      score = -1
    for (const a of n.arms) {
      if (a.e === c.e || (a.e.shut && !(c.bus && a.e.tram)) || a.e.long < 14)
        continue
      // Only onto a street that runs that way, and only if it goes somewhere.
      if (a.e.one && a.e.one !== (a.end === 0 ? 1 : -1)) continue
      if (c.bus && a.e.tight) continue
      const far = nodes[a.end === 0 ? a.e.b : a.e.a]
      if (far.arms.length < 2) continue
      const w = turnOf(heading, a.way),
        t = abs(w)
      if (t > 2.45 || (c.bus && t > 1.9 && a.e.half < 5)) continue
      let v = (t < 0.5 ? 1.5 : 0.62) * (0.5 + a.e.half * 0.1) * (0.35 + rand())
      // Left from the left lane, right from the right one.
      if ((w > 0.5 && c.lane < here - 1) || (w < -0.5 && c.lane > 0)) v *= 0.02
      if (a.e.tram) v *= 6
      if (v > score) {
        score = v
        best = a
      }
    }
    if (!best) {
      // The end of the road. Round it goes, if there is a way back.
      if (c.e.one || c.bus) return null
      const back = -c.dir as 1 | -1
      return moveTo(c.e, c.dir, c.lane, c.e, back, 0, heading, PI)
    }
    const dir = best.end === 0 ? 1 : -1,
      bend = turnOf(heading, best.way),
      most = lanesOf(best.e),
      lane = abs(bend) < 0.5 ? min(c.lane, most - 1) : bend > 0 ? most - 1 : 0
    return moveTo(c.e, c.dir, c.lane, best.e, dir, lane, heading, bend)
  }
  // ------------------------------------------------------------- where it all is
  // The front axle is on its line. The back one is towed along behind, which is
  // what makes a turn look driven rather than spun.
  function where(c: Car, i: number, fresh = false) {
    let x, z, dx, dz
    if (c.arc) {
      const { p, long } = c.arc,
        f = min(13.999, max(0, (c.at / long) * 14)),
        k = floor(f),
        t = f - k
      x = p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * t
      z = p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * t
      dx = p[k * 2 + 2] - p[k * 2]
      dz = p[k * 2 + 3] - p[k * 2 + 1]
      const l = hypot(dx, dz) || 1,
        w = c.drift * max(0, 1 - c.at / long)
      dx /= l
      dz /= l
      x -= dz * w
      z += dx * w
    } else {
      const s = c.dir > 0 ? c.s : c.e.long - c.s
      point(c.e, s, c.dir * c.off, o)
      x = o[0]
      z = o[1]
      dx = o[2] * c.dir
      dz = o[3] * c.dir
    }
    let a = x - rear[i * 2],
      b = z - rear[i * 2 + 1],
      l = hypot(a, b)
    if (fresh || l < 0.01 || l > c.base * 2) {
      a = dx
      b = dz
      l = 1
    }
    a /= l
    b /= l
    rear[i * 2] = x - a * c.base
    rear[i * 2 + 1] = z - b * c.base
    turn[i * 2] = a
    turn[i * 2 + 1] = b
    // It is drawn from its middle.
    const mid = c.bus ? 6.2 : c.base / 2
    place[i * 3] = x - a * mid
    place[i * 3 + 2] = z - b * mid
  }
  const drop = (c: Car) => {
    if (!c.mine) return
    const l = claims[c.mine.node],
      i = l.indexOf(c)
    if (i >= 0) l.splice(i, 1)
    c.mine = null
  }
  // Puts one down on a street, if there is room for it there.
  function set(c: Car, e: Edge, dir: 1 | -1, s: number, lane: number, v = 5) {
    for (const k of cars) {
      if (k === c || k.arc || k.e !== e || k.dir !== dir || k.lane !== lane)
        continue
      if (abs(k.s - s) < 16 + (k.bus ? 12 : 0) + (c.bus ? 12 : 0)) return false
    }
    drop(c)
    load[e.id]++
    c.e = e
    c.dir = dir
    c.s = s
    c.lane = lane
    c.off = laneAt(e, lane)
    c.v = v
    c.a = c.at = c.drift = c.stuck = c.wait = c.berth = c.rest = 0
    c.siren = c.crawl = false
    c.haste = 1
    c.arc = c.next = null
    c.halted = false
    where(c, cars.indexOf(c), true)
    return true
  }
  // Somewhere on the streets, near enough to matter and not in plain sight.
  function settle(c: Car, eye: Look, near: number, reach: number) {
    const list = around(eye.x, eye.z, reach)
    if (!list.length) return false
    for (let tries = 0; tries < 24; tries++) {
      if (patience-- <= 0) return false
      const e = list[floor(rand() * list.length)]
      if (load[e.id] >= max(1, (e.long * lanesOf(e) * (e.one ? 1 : 2)) / 34))
        continue
      if (c.bus ? e.tight : e.tram) continue
      if (rand() * 3 > popular(e) && !e.tram) continue
      const dir = (e.one || (rand() < 0.5 ? 1 : -1)) as 1 | -1,
        room = e.long - e.short[0] - e.short[1] - c.tail - c.nose - LINE
      if (room < 4 || nodes[dir > 0 ? e.b : e.a].arms.length < 2) continue
      const s = e.short[dir > 0 ? 0 : 1] + c.tail + rand() * room
      point(e, dir > 0 ? s : e.long - s, 0, o)
      const u = o[0] - eye.x,
        w = o[1] - eye.z,
        d = hypot(u, w)
      if (d > reach || d < near) continue
      // Ahead of whoever is looking, only when it is too far off to notice.
      if (near && d < 420 && u * eye.dx + w * eye.dz > d * 0.3) continue
      const ahead = e.long - e.short[dir > 0 ? 1 : 0] - c.nose - LINE - s
      if (
        set(
          c,
          e,
          dir,
          s,
          floor(rand() * lanesOf(e)),
          min(6, sqrt(3 * max(0, ahead))),
        )
      )
        return true
    }
    return false
  }
  for (let i = 0; i < many; i++) {
    const bus = i % 14 === 5,
      c: Car = {
        e: open[0],
        dir: 1,
        s: 0,
        v: 0,
        a: 0,
        lane: 0,
        off: 0,
        bus,
        nose: bus ? 3.8 : 1.25,
        tail: bus ? 15.6 : 4.6,
        base: bus ? 12.2 : 3.4,
        hurry: 0.82 + noise(i * 3 + 1) * 0.36,
        arc: null,
        at: 0,
        drift: 0,
        next: null,
        mine: null,
        halted: false,
        stuck: 0,
        wait: 0,
        grade: 0,
        haste: 1,
        berth: 0,
        rest: 0,
        siren: false,
        keep: false,
        crawl: false,
      }
    cars.push(c)
    settle(c, { x: -900, y: 0, z: 60, dx: 1, dz: 0 }, 0, 2600)
  }
  // Only the smaller street has a stop sign, and only where there are no lights.
  const signed = (n: Node, e: Edge) => {
    if (n.lights || n.avenue || n.arms.length < 3) return false
    let big = 0
    for (const a of n.arms) big = max(big, a.e.half)
    return !(n.arms.length === 3 && e.half > big - 0.4)
  }
  // Whether the corner is free for the way it wants to go.
  function may(c: Car, m: Move, t: number, room: number) {
    const n = nodes[m.node],
      list = claims[m.node],
      here = c.e.id * 2 + endOf(c)
    for (const k of list) if (k !== c && clash(k.mine!, m)) return false
    if (c.siren) return true
    if (m.from === m.to && (cross[here] || list.length)) return false
    if (n.arms.length < 3) return true
    if (cross[here] || cross[m.to.id * 2 + (m.dir > 0 ? 0 : 1)]) return false
    // Never into a corner there is no way out of.
    const s0 = m.to.short[m.dir > 0 ? 0 : 1],
      l = row(m.to, m.dir, m.lane)
    let space = l?.length ? l[l.length - 1].s - s0 - l[l.length - 1].tail : 1e3
    if (l?.length) space += l[l.length - 1].v * 1.2
    for (const k of list)
      if (k.mine!.to === m.to && k.mine!.lane === m.lane && k.e !== m.to)
        space -= k.nose + k.tail + 2.5
    if (space < c.nose + c.tail + 2.5) {
      // Somewhere else, then.
      if (c.v < 0.3 && c.wait > 6 && rand() < 0.01) c.next = null
      return false
    }
    const lit = n.lights || n.avenue
    if (lit) {
      if (!green(n, m.way, t)) return false
      if (remains(n, m.way, t) < room / max(4, c.v) - 1.6) return false
      if (n.avenue && taken(n)) return false
    }
    const stop = signed(n, c.e)
    if (stop && !c.halted) return false
    if (c.wait > 14) return true
    for (const w of coming[m.node]) {
      if (w === c || w.mine || !w.next || !clash(w.next, m)) continue
      const d = leftOf(w) - w.nose
      if (lit) {
        // Turning left waits for whoever is coming straight on.
        if (
          green(n, w.next.way, t) &&
          m.turn < -0.5 &&
          w.next.turn > -0.5 &&
          d < 34 &&
          w.wait < 3
        )
          return false
      } else {
        const theirs = signed(n, w.e)
        if (stop && !theirs) {
          if (d / max(3, w.v) < 4 && w.wait < 3) return false
        } else if (
          stop === theirs &&
          d < 12 &&
          (w.wait > c.wait ||
            (w.wait === c.wait &&
              (d < room || (d === room && w.e.id < c.e.id))))
        )
          return false
      }
    }
    return true
  }
  // Room ahead of whoever is being moved, and how fast what is there is going.
  let gap = 1e3,
    lead = 0,
    want = 0
  const see = (room: number, v: number) => {
      if (room >= gap) return
      gap = room
      lead = v
    },
    // As fast as still leaves room to be down to v by then.
    by = (room: number, v: number, brake: number) => {
      want = min(want, sqrt(v * v + 2 * brake * max(0, room)))
    }
  function step(t: number, dt: number, eye: Look, who: P2[] | null) {
    rush.fill(0)
    // Who is behind whom.
    for (let i = 0; i < queues.length; i++) queues[i].length = 0
    for (let i = 0; i < waits.length; i++) coming[waits[i]].length = 0
    queues.length = waits.length = 0
    load.fill(0)
    patience = 40
    for (const c of cars) {
      load[c.e.id]++
      if (c.arc) continue
      const k = c.e.id * 8 + (c.dir > 0 ? 4 : 0) + c.lane
      const l = (rows[k] ??= [])
      if (!l.length) queues.push(l)
      l.push(c)
      if (c.next && leftOf(c) < 60) {
        const n = nodeOf(c)
        if (!coming[n].length) waits.push(n)
        coming[n].push(c)
      }
    }
    for (let i = 0; i < queues.length; i++)
      if (queues[i].length > 1) queues[i].sort(ahead_)
    const reach = min(2600, 520 + eye.y * 9)
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i],
        x = place[i * 3],
        z = place[i * 3 + 2],
        ux = x - eye.x,
        uz = z - eye.z,
        far = hypot(ux, uz)
      if (c.held) {
        c.v = c.a = c.stuck = 0
        continue
      }
      // Gone out of sight, so it comes back somewhere it is needed.
      if (!c.keep && (far > reach * 1.15 || c.stuck > 45)) {
        const plain = far < 420 && ux * eye.dx + uz * eye.dz > -8
        if (
          (c.stuck > 45 && plain && eye.y < 60) ||
          !settle(c, eye, eye.y > 60 ? 0 : 170, reach)
        )
          c.stuck *= 0.5
        continue
      }
      const steep = c.grade,
        cruise =
          (c.bus ? 8.2 : c.e.half > 6 ? 12 : c.e.half > 5 ? 10.2 : 8.2) *
          c.hurry *
          c.haste *
          // Slower going up, and careful going down.
          (steep > 0
            ? max(0.55, 1 - steep * (c.bus ? 3.4 : 2.2))
            : max(0.7, 1 + steep * 1.5))
      gap = 1e3
      lead = want = cruise
      let side = 0
      if (c.arc) {
        const m = c.arc,
          onto = m.to.id * 2 + (m.dir > 0 ? 0 : 1),
          s0 = m.to.short[m.dir > 0 ? 0 : 1]
        want = min(want, m.fast * (c.siren ? 1.25 : 1))
        // Turning gives way to whoever is on the crosswalk.
        if (cross[onto] && m.long - c.at > c.nose + 0.4)
          by(m.long - c.at - c.nose - 0.8, 0, 3.4)
        else if (c.v > 1) rush[onto] = 1
        const l = row(m.to, m.dir, m.lane)
        if (l?.length) {
          const k = l[l.length - 1]
          see(m.long - c.at + k.s - s0 - k.tail - c.nose, k.v)
        }
        for (const k of claims[m.node]) {
          if (k === c || k.mine!.from !== m.from || k.mine!.leave !== m.leave)
            continue
          const p = through(k, k.mine!)
          if (p > c.at && (k.mine === m || p - k.tail < 8))
            see(p - k.tail - c.at - c.nose, k.v)
        }
      } else {
        const l = row(c.e, c.dir, c.lane)!,
          n = nodes[nodeOf(c)],
          left = leftOf(c),
          here = c.e.id * 2 + endOf(c)
        let j = l.indexOf(c) - 1
        for (; j >= 0; j--) {
          const k = l[j]
          // Pulled over with room to get by: a little to the left, and past it.
          if (
            (k.rest > 0 || k.crawl) &&
            k.off - laneAt(c.e, k.lane) > 0.8 &&
            !c.bus
          ) {
            const need = k.off - 2.75
            if (k.s - k.tail - c.s < 26) {
              side = min(side, need - laneAt(c.e, c.lane))
              if (c.off > need + 0.5) {
                by(k.s - k.tail - c.s - c.nose - 2.5, 1.6, 2.2)
                see(k.s - k.tail - c.s - c.nose, 1)
              } else want = min(want, 5)
            }
            continue
          }
          see(k.s - k.tail - c.s - c.nose, k.v)
          break
        }
        want = min(
          want,
          slow(c.e, c.dir > 0 ? c.s : c.e.long - c.s) * (c.siren ? 1.2 : 1),
        )
        if (c.rest > 0) {
          c.rest -= dt
          want = 0
        }
        // A better lane, now and then, if there is a gap in it.
        if (
          !c.bus &&
          lanesOf(c.e) > 1 &&
          left > 45 &&
          !c.next &&
          c.v > 4 &&
          !c.berth
        ) {
          if (rand() < dt * 0.12) {
            const lane = c.lane + (rand() < 0.5 ? 1 : -1),
              other = lane >= 0 && lane < lanesOf(c.e)
            let clear = other
            for (const k of (other && row(c.e, c.dir, lane)) || [])
              if (abs(k.s - c.s) < 13 + (k.bus ? 14 : 0) + (c.bus ? 14 : 0))
                clear = false
            if (clear) c.lane = lane
          }
        }
        if (left < 60 && !c.next && !c.rest) c.next = choose(c)
        if (left < 60 && !c.next && n.arms.length < 2 && left < 12) c.stuck = 99
        if (left < 60) {
          const m = c.next,
            line = n.arms.length > 2 ? LINE : 0,
            room = left - c.nose - line,
            // Where it has to have made up its mind by.
            sure = (c.v * c.v) / 5 + 7
          if (m && !c.mine) {
            if (room < 2.5 && c.v < 0.8) c.halted = true
            if (room < sure && c.rest <= 0 && j < 0 && may(c, m, t, room)) {
              c.mine = m
              claims[m.node].push(c)
            }
          }
          if (c.mine) {
            by(left, c.mine.fast, 2)
            if (left < 26 && c.v > 1.5) rush[here] = 1
            // Whoever is still in the way out, and whoever went first.
            const k = row(c.mine.to, c.mine.dir, c.mine.lane)
            if (k?.length && c.mine.from !== c.mine.to) {
              const e = k[k.length - 1]
              see(
                left +
                  c.mine.long +
                  e.s -
                  c.mine.to.short[c.mine.dir > 0 ? 0 : 1] -
                  e.tail -
                  c.nose,
                e.v,
              )
            }
          } else {
            by(room, 0, 2.3)
            if (c.v > 5.5 && room < 14) rush[here] = 1
          }
          for (const k of claims[m ? m.node : nodeOf(c)]) {
            if (k === c || k.mine!.from !== c.e || k.mine!.leave !== c.lane)
              continue
            const p = through(k, k.mine!)
            if (p > -left && p - k.tail < 8 + (c.mine === k.mine ? 40 : 0))
              see(left + p - k.tail - c.nose, k.v)
          }
          c.wait = room < 7 && c.v < 1 ? c.wait + dt : c.mine ? c.wait : 0
        }
      }
      // Somebody on foot in the way.
      for (let w = 0; who && w < who.length; w++) {
        const a = who[w][0] - x,
          b = who[w][1] - z,
          dx = turn[i * 2],
          dz = turn[i * 2 + 1],
          ahead = a * dx + b * dz,
          front = c.nose + (c.bus ? 6.2 : c.base / 2)
        if (ahead > 0 && ahead < 34 && abs(a * dz - b * dx) < 2.4)
          see(ahead - front - 1.6, 0)
      }
      // The intelligent driver model: speed up toward a cruise, ease off as the
      // room ahead runs out.
      const brake = 2.8,
        pull = c.bus ? 1.3 : 2.1,
        keep =
          2.2 +
          max(0, c.v * 1.1 + (c.v * (c.v - lead)) / (2 * sqrt(brake * pull))),
        free =
          c.v > want
            ? max(c.rest > 0 ? -2.6 : -7, (want - c.v) * 3.4 - 0.6)
            : pull * (1 - (c.v / max(0.5, want)) ** 4),
        a = gap < 900 ? free - pull * (keep / max(0.3, gap)) ** 2 : free,
        // Pedals take a moment. The brake is quicker, and quickest in a pinch.
        press = a > c.a ? 4.5 : a < -4 ? 60 : 11
      c.a += max(-press * dt, min(press * dt, max(-9, a) - c.a))
      if (c.v < 0.05 && a <= 0) c.a = 0
      c.v = max(
        0,
        min(c.v + c.a * dt, sqrt(14 * max(0, gap - 0.4)), max(c.v, cruise)),
      )
      if (want < 0.12 && c.v < 0.2) c.v = 0
      c.stuck = c.v < 0.2 && !c.rest ? c.stuck + dt : 0
      if (c.rest < 0) c.rest = 0
      const go = c.v * dt
      if (c.arc) {
        c.at += go
        if (c.at >= c.arc.long) {
          const m = c.arc
          c.e = m.to
          c.dir = m.dir
          c.lane = m.lane
          c.s = m.to.short[m.dir > 0 ? 0 : 1] + c.at - m.long
          c.off = laneAt(c.e, c.lane)
          c.arc = c.next = null
          c.wait = 0
          c.halted = false
        }
      } else {
        // The inside of a bend is shorter than the middle of the road, and the
        // outside longer, so see how far a step really goes.
        if (go > 0) {
          const s0 = c.dir > 0 ? c.s : c.e.long - c.s,
            line = c.dir * c.off
          let far = go
          point(c.e, s0, line, o)
          for (let k = 0; k < 2; k++) {
            point(c.e, s0 + far * c.dir, line, q)
            far *= max(
              0.4,
              min(2.4, go / hypot(q[0] - o[0], q[1] - o[1], 1e-3)),
            )
          }
          c.s += far
        }
        const goal = laneAt(c.e, c.lane) + (c.berth || side),
          // Nobody slides sideways: only as fast as the wheels would bring it.
          most = min(1.5, c.v * 0.2) * dt
        c.off += max(-most, min(most, goal - c.off))
        const stop = c.e.long - c.e.short[endOf(c)]
        if (c.s >= stop) {
          if (c.mine) {
            c.at = c.s - stop
            c.arc = c.mine
            c.drift = c.off - laneAt(c.e, c.lane)
          } else c.s = stop
        }
      }
      if (c.mine && through(c, c.mine) - c.tail > c.mine.long) drop(c)
      if (c.v || dt === 0) where(c, i)
    }
  }
  return { cars, place, turn, step, set, rand, open }
}
export type Town = ReturnType<typeof traffic>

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
  // Just put here, so there is nothing to walk over from.
  fresh: boolean
  // How steep it is, the way they are headed.
  grade: number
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
  foot: Height,
  many: number,
) {
  const open = edges.filter((e) => !e.busy && e.long > 30),
    folk: Walker[] = [],
    o = [0, 0, 0, 0]
  const around = handy(open)
  let roll = 31,
    sorted = false,
    patience = 1e9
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
  const closed = (e: Edge, side: 1 | -1) =>
    folded(e, side) || (bend(e, side)?.lost ?? 0) > 0.04
  // The inside of a tight ring has hardly any sidewalk, and nowhere to go on it.
  const folds = new Map<number, boolean>()
  function folded(e: Edge, side: 1 | -1) {
    const id = e.id * 2 + (side > 0 ? 1 : 0)
    let v = folds.get(id)
    if (v === undefined) {
      let long = 0,
        x = 0,
        z = 0
      const n = max(6, floor(e.long / 5))
      for (let i = 0; i <= n; i++) {
        point(e, (i / n) * e.long, side * (e.half + 2.5), o)
        if (i) long += hypot(o[0] - x, o[1] - z)
        x = o[0]
        z = o[1]
      }
      v = long < e.long * 0.62
      folds.set(id, v)
    }
    return v
  }
  // How many are on each street, so a short one never fills up.
  const on = new Uint16Array(edges.length),
    full = (e: Edge) => on[e.id] >= max(2, e.long / 12)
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
    ux = 0,
    uz = 0,
  ) {
    const list = around(x, z, reach)
    if (!list.length) return false
    for (let tries = 0; tries < 40; tries++) {
      if (patience-- <= 0) return false
      const e = list[floor(rand() * list.length)]
      // Longer streets get more of them.
      if (full(e) || rand() * 160 > e.long) continue
      const s =
        e.short[0] + 4 + rand() * max(1, e.long - e.short[0] - e.short[1] - 8)
      point(e, s, 0, o)
      const d = hypot(o[0] - x, o[1] - z)
      if (d > reach || d < near) continue
      // Nobody turns up in front of whoever is looking.
      if (near && d < 260 && (o[0] - x) * ux + (o[1] - z) * uz > d * 0.2)
        continue
      const side = rand() < 0.5 ? 1 : -1
      if (closed(e, side)) continue
      if (!w.fresh) on[w.e.id]--
      on[e.id]++
      w.e = e
      w.s = s
      w.side = side
      w.dir = rand() < 0.5 ? 1 : -1
      w.hop = null
      w.shy = 0
      w.fresh = true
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
      fresh: true,
      grade: 0,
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
    if (next.e.busy || full(next.e) || closed(w.hop.then[0], w.hop.then[1])) {
      w.hop = null
      w.dir = -w.dir as 1 | -1
    }
  }
  function step(t: number, dt: number, eye: Look, who: P2[] | null) {
    const reach = min(900, 330 + eye.y * 3)
    if (solid.ready && !sorted) {
      sorted = true
      folk.forEach((w) => {
        if (closed(w.e, w.side)) settle(w, eye.x, eye.z, 60, reach)
      })
    }
    cross.fill(0)
    patience = 60
    on.fill(0)
    for (const w of folk) on[w.e.id]++
    folk.forEach((w, i) => {
      if (w.held) return
      const px = w.x,
        pz = w.z
      if (hypot(px - eye.x, pz - eye.z) > reach * 1.2)
        settle(w, eye.x, eye.z, eye.y > 40 ? 0 : 90, reach, eye.dx, eye.dz)
      // Hills take longer, and turning round takes a moment.
      const pace =
        w.pace *
        (w.grade > 0 ? max(0.55, 1 - w.grade * 2.2) : max(0.75, 1 + w.grade))
      let go = pace * dt
      // Where they are making for, and which way that is.
      let gx, gz, hx, hz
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
            remains(n, h.way, t) < (h.long - h.at) / pace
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
        gx = ax + (bx - ax) * min(1, f)
        gz = az + (bz - az) * min(1, f)
        hx = (bx - ax) / l
        hz = (bz - az) / l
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
        gx = o[0]
        gz = o[1]
        hx = o[2] * w.dir
        hz = o[3] * w.dir
        w.still = 0
        if (w.dir > 0 ? w.s >= hi : w.s <= lo) corner(w)
      }
      if (w.fresh) {
        w.fresh = false
        w.x = gx
        w.z = gz
        w.y = foot(gx, gz)
        w.dx = hx
        w.dz = hz
        return
      }
      // They walk to it, rather than turning up on it.
      const ux = gx - px,
        uz = gz - pz,
        far = hypot(ux, uz),
        most = w.pace * dt * (far > 1 ? 1.7 : 1.35),
        k = far > most ? most / far : 1
      w.x = px + ux * k
      w.z = pz + uz * k
      // Eyes on the way they are really going, a bit at a time.
      if (far > 0.4 * w.pace * dt) {
        hx = ux / far
        hz = uz / far
      }
      const spin = min(1, dt * 5.5),
        side = w.dx * hz - w.dz * hx,
        front = w.dx * hx + w.dz * hz
      // Straight behind them there is no nearer way round, so pick one.
      let nx = w.dx + (hx - w.dx) * spin,
        nz = w.dz + (hz - w.dz) * spin
      if (front < -0.7) {
        const q = (side < 0 ? -1 : 1) * spin
        nx = w.dx - w.dz * q
        nz = w.dz + w.dx * q
      }
      const l = hypot(nx, nz) || 1
      w.dx = nx / l
      w.dz = nz / l
      const y = foot(w.x, w.z),
        went = hypot(w.x - px, w.z - pz)
      if (went > 0.002)
        w.grade +=
          (max(-0.4, min(0.4, (y - w.y) / went)) - w.grade) * min(1, dt * 3)
      w.y =
        abs(y - w.y) > 1.2 ? y : w.y + max(-1.9 * dt, min(1.9 * dt, y - w.y))
    })
  }
  return { folk, step }
}
