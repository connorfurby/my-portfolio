import type { P2 } from "./play"

// The courses for free running, and how somebody has done on each. Everything is
// laid out along a line through town: a is how far down it, s is off to the
// right, and the line can bend, go round a tower or never end.
const { sin, cos, abs, min, max, PI, hypot, floor, round, atan2, ceil } = Math
export type Kind =
  | "deck"
  | "beam"
  | "crate"
  | "bar"
  | "wall"
  | "pad"
  | "sway"
  | "loose"
  | "ice"
  | "lift"
  | "spin"
  | "rail"
  | "fan"
export type Block = {
  kind: Kind
  a0: number
  a1: number
  s: number
  w: number
  top: number
  h: number
  // Moving ones: how far each way, and where in the swing they start.
  way?: number
  at?: number
  // Rails: how high the far end is.
  end?: number
  // Loose ones: since when somebody has stood on it.
  gone?: number
}
export type Line = {
  from: [number, number, number]
  to: [number, number, number]
}
export type Laid = {
  blocks: Block[]
  lines: Line[]
  // Bars to swing from: a, height of the bar, s.
  bars: [number, number, number][]
  // Where they come back to, and what is worth picking up.
  gates: [number, number, number][]
  curds: [number, number, number][]
  long: number
}
export type Tier = 0 | 1 | 2 | 3
export const tiers = [
  ["Green", "#4fce72"],
  ["Blue", "#5ab4ff"],
  ["Black", "#e8dff8"],
  ["Double black", "#ff6a7a"],
] as const
export type Plan = Laid & {
  id: string
  name: string
  line: string
  tier: Tier
  road: Road
  // Follows the ground, or stays level above the highest of it.
  follow?: boolean
  wet?: boolean
  // The height everything is measured from, when the ground won't do.
  base?: number
  // What it is hung from, metres in from the line. Nothing means legs.
  hung?: number
  skin?: [number, number, number]
  // Seconds for gold.
  par: number
  // Runs until the clock does.
  ever?: boolean
}
// ----------------------------------------------------------------- the line
export type Road = {
  long: number
  at(a: number, s: number): P2
  yaw(a: number): number
}
// Through some points, with the corners rounded off.
export function road(pts: P2[], r = 8): Road {
  const xs: number[] = [],
    zs: number[] = [],
    ys: number[] = [],
    STEP = 0.5
  let left = 0
  const put = (x: number, z: number, yaw: number) => {
    const n = ys.length
    if (n) while (yaw - ys[n - 1] > PI) yaw -= PI * 2
    if (n) while (yaw - ys[n - 1] < -PI) yaw += PI * 2
    xs.push(x)
    zs.push(z)
    ys.push(yaw)
  }
  const straight = (x: number, z: number, u: number, v: number) => {
    const l = hypot(u - x, v - z),
      yaw = atan2(u - x, v - z)
    let d = left
    for (; d < l; d += STEP) put(x + sin(yaw) * d, z + cos(yaw) * d, yaw)
    left = d - l
  }
  let [x, z] = pts[0]
  for (let i = 1; i < pts.length; i++) {
    const [u, v] = pts[i],
      next = pts[i + 1]
    if (!next) {
      straight(x, z, u, v)
      break
    }
    const one = atan2(u - x, v - z),
      two = atan2(next[0] - u, next[1] - v)
    let turn = two - one
    while (turn > PI) turn -= PI * 2
    while (turn < -PI) turn += PI * 2
    const cut = min(abs(r * Math.tan(turn / 2)), hypot(u - x, v - z) * 0.98)
    straight(x, z, u - sin(one) * cut, v - cos(one) * cut)
    // Round the corner, about a point off to the side it turns to.
    const way = Math.sign(turn) || 1,
      cx = u - sin(one) * cut + cos(one) * r * way,
      cz = v - cos(one) * cut - sin(one) * r * way,
      l = abs(turn) * r
    let d = left
    for (; d < l; d += STEP) {
      const yaw = one + (d / r) * way
      put(cx - cos(yaw) * r * way, cz + sin(yaw) * r * way, yaw)
    }
    left = d - l
    x = u + sin(two) * cut
    z = v + cos(two) * cut
  }
  const n = xs.length - 1,
    find = (a: number) => {
      const q = max(0, min(n, a / STEP)),
        i = min(n - 1, floor(q))
      return [i, q - i] as const
    },
    yaw = (a: number) => {
      const [i, t] = find(a)
      return ys[i] + (ys[i + 1] - ys[i]) * t
    }
  return {
    long: n * STEP,
    yaw,
    at(a, s) {
      const [i, t] = find(a),
        w = yaw(a),
        // Past either end it carries straight on.
        over = a < 0 ? a : max(0, a - n * STEP)
      return [
        xs[i] + (xs[i + 1] - xs[i]) * t + sin(w) * over - cos(w) * s,
        zs[i] + (zs[i + 1] - zs[i]) * t + cos(w) * over + sin(w) * s,
      ]
    },
  }
}
const straight = ([x, z]: P2, yaw: number, long: number) =>
  road([
    [x, z],
    [x + sin(yaw) * long, z + cos(yaw) * long],
  ])
// Round and round a box, starting partway up its first side.
const around = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  r: number,
  laps: number,
) => {
  const pts: P2[] = [[x1, z1 - r]]
  for (let i = 0; i < laps; i++)
    pts.push([x1, z0], [x0, z0], [x0, z1], [x1, z1])
  pts.push([x1, z0 + r])
  return road(pts, r)
}
const ring = (x: number, z: number, r: number, turns: number) => {
  const pts: P2[] = [],
    n = ceil(turns * 72)
  for (let i = 0; i <= n; i++) {
    const t = (i / 72) * PI * 2
    pts.push([x + sin(t) * r, z + cos(t) * r])
  }
  return road(pts, r * 0.6)
}
// ------------------------------------------------------------ what is on it
// What comes next, how far off, how much higher, how long, how wide, and how far
// to the right. A bang on the end is a place to come back to. For high bars, the
// number after the name is how many and the first figure is how far apart.
export type Step = [string, number, number, number, number, number]
export function lay(steps: Step[]): Laid {
  const blocks: Block[] = [],
    lines: Line[] = [],
    bars: Laid["bars"] = [],
    gates: Laid["gates"] = [],
    curds: Laid["curds"] = []
  let a = 0,
    y = 0,
    s = 0
  for (const [raw, gap, rise, long, wide, shift] of steps) {
    const what = raw.replace(/[!\d]/g, ""),
      many = Number(raw.replace(/\D/g, "")) || 1,
      put = (kind: Kind, top: number, h: number, more: Partial<Block> = {}) =>
        blocks.push({ kind, a0: a, a1: a + long, s, w: wide, top, h, ...more }),
      wall = (side: number, a0: number, a1: number, top: number, h: number) =>
        blocks.push({ kind: "wall", a0, a1, s: side, w: 0.4, top, h })
    const b = a,
      was = y,
      from = s
    a += what === "swing" ? 3.2 + (many - 1) * gap + 3.4 : gap
    y += rise
    s += shift
    if (what === "zip")
      lines.push({
        from: [b - 0.6, was + 2.5, from],
        to: [a + 1.2, y + 2.7, s],
      })
    if (what === "run")
      // Something to run along, on whichever side the next one isn't.
      wall(
        (from + s) / 2 + (shift < 0 ? 1.9 : -1.9),
        b + 0.6,
        a - 0.6,
        max(was, y) + 5.4,
        5.2 + abs(rise),
      )
    if (what === "kick")
      // Two of them facing, to go up between.
      for (const q of [-1, 1])
        wall((from + s) / 2 + q * 1.75, b + 0.6, a - 0.5, y + 3.4, rise + 4.4)
    if (what === "swing")
      for (let i = 0; i < many; i++)
        bars.push([
          b + 3.2 + i * gap,
          was + 3.4 + (rise * i) / many,
          from + (shift * i) / many,
        ])
    if (what === "fan")
      blocks.push({
        kind: "fan",
        a0: b + 1.4,
        a1: a - 1.6,
        s: (from + s) / 2,
        w: 3.6 + abs(shift),
        top: max(was, y) + 2.4,
        h: max(was, y) - min(was, y) + 7,
      })
    if (what === "sway")
      put("sway", y, 0.4, { way: 2.6, at: blocks.length * 1.3 })
    else if (what === "lift")
      put("lift", y, 0.4, { way: 1.7, at: blocks.length * 1.7 })
    else if (what === "loose") put("loose", y, 0.3, { gone: 0 })
    else if (what === "beam") put("beam", y, 0.3)
    else if (what === "pad") put("pad", y, 0.5)
    else if (what === "ice") put("ice", y, 0.4)
    else if (what === "spin") put("spin", y, 0.4, { at: blocks.length * 2.1 })
    else if (what === "rail") {
      // Starts where they are and ends where the next one does.
      blocks.push({
        kind: "rail",
        a0: a,
        a1: a + long,
        s,
        w: 0.3,
        top: was,
        end: y,
        h: 0.2,
      })
    } else put("deck", y, 0.4)
    if (what === "crates")
      for (let u = a + 5; u < a + long - 4.4; u += 6.5)
        blocks.push({
          kind: "crate",
          a0: u,
          a1: u + 1,
          s,
          w: wide,
          top: y + 1,
          h: 1,
        })
    if (what === "bars")
      for (let u = a + 5; u < a + long - 3; u += 8)
        blocks.push({
          kind: "bar",
          a0: u,
          a1: u + 0.5,
          s,
          w: wide + 0.6,
          top: y + 2.6,
          h: 1.5,
        })
    if (raw.endsWith("!") || !gates.length)
      gates.push([a + min(what === "spin" ? 1 : 2, long / 2), y, s])
    // One on the ground, and one at the top of the jump there.
    if (gap > 2 && !/zip|run|swing|kick|fan/.test(what))
      curds.push([a - gap / 2, max(was, y) + 1.9, s - shift / 2])
    if (long > 9)
      curds.push([
        a + long * 0.5,
        (what === "rail" ? (was + y) / 2 : y) + (what === "crates" ? 1.9 : 0.9),
        s,
      ])
    a += long
  }
  return { blocks, lines, bars, gates, curds, long: a }
}
// ------------------------------------------------------- made up on the spot
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
// Any number of pieces, harder as it goes: from and to run nought to one.
// `quick` is how many pieces it takes to get there.
export function drawn(
  seed: number,
  many: number,
  from: number,
  to: number,
  quick = 80,
) {
  const r = dice(seed),
    out: Step[] = [["deck", 0, 3, 12, 5, 0]]
  let last = "",
    since = 0,
    high = 3
  for (let i = 1; i < many; i++) {
    const d = from + (to - from) * min(1, i / min(many, quick)),
      side = () => round((r() - 0.5) * 2 * (0.8 + d * 1.6) * 10) / 10,
      gap = 3 + d * 1.9 + r() * 0.8,
      wide = 4 - d * 1.4,
      // Keeps the whole thing between the lake and the clouds.
      up = high > 16 ? -1 : high < 4 ? 1 : r() < 0.55 ? 1 : -1
    const pool: [string, number, () => Step][] = [
      [
        "deck",
        max(0.7, 2.4 - d * 1.6),
        () => ["deck", gap, up * r() * 1.6, 6 - d * 2, wide, side()],
      ],
      [
        "loose",
        1 + d * 2,
        () => ["loose", gap, up * 0.4, 4, 2.6 - d * 0.5, side()],
      ],
      ["crates", 1.2, () => ["crates", gap - 0.4, 0, 15 + d * 7, 3.4, 0]],
      ["bars", 1.2, () => ["bars", gap - 0.4, 0, 14 + d * 8, 3.4, 0]],
      ["beam", 1.2, () => ["beam", 2.4 + d, 0, 9 + d * 5, 0.9 - d * 0.3, 0]],
      ["sway", 0.8 + d, () => ["sway", 4, 0, 5 - d, 3.4, 0]],
      ["pad", high < 18 ? 0.9 : 0, () => ["pad", 3.4, 0, 5, 2.8 - d * 0.6, 0]],
      [
        "run",
        1.2 + d,
        () => ["run", 11 + d * 1.6, 0, 7, 3.8, r() < 0.5 ? 1.5 : -1.5],
      ],
      ["lift", d * 1.6, () => ["lift", 3.6, 0, 5, 3.4, 0]],
      ["ice", d * 1.6, () => ["ice", gap - 0.4, 0, 11, 3.4, 0]],
      ["spin", d * 1.8, () => ["spin", 3.4, 0, 12, 4.4, 0]],
      [
        "rail",
        0.6 + d * 1.6,
        () => [
          "rail",
          2.6,
          -min(max(0, high - 3), 1 + r() * 2.4),
          14 + r() * 8,
          0.3,
          0,
        ],
      ],
      ["swing", d * 2.2, () => [`swing${1 + round(d * 2)}`, 5.4, 0, 7, 4, 0]],
      ["fan", d * 1.4, () => ["fan", 13 + d * 3, 1, 7, 4, side()]],
      ["kick", high < 14 ? d * 1.6 : 0, () => ["kick", 17, 4.4, 7, 3.8, 0]],
      ["zip", high > 9 ? 1.4 : 0, () => ["zip", 26 + r() * 12, -6, 8, 4.4, 0]],
    ]
    // After being thrown up there has to be something up there.
    let s: Step
    if (last === "pad") s = ["deck", 3.4, 3.8 + r() * 0.5, 7, 4, 0]
    else {
      const some = pool.filter(
        ([k, v]) =>
          v > 0 && k !== last && (since < 46 || /^(deck|crates|bars)$/.test(k)),
      )
      let t = r() * some.reduce((q, v) => q + v[1], 0)
      s = (some.find((v) => (t -= v[1]) <= 0) ?? some[0])[2]()
    }
    last = s[0].replace(/\d/g, "")
    since += s[1] + s[3]
    high += s[2] as number
    // Never one that moves, falls or slides away.
    if (since > 46 && /^(deck|crates|bars)$/.test(last)) {
      s[0] += "!"
      since = 0
    }
    out.push(s)
  }
  out.push(["deck!", 3.4, 0, 12, 5, 0])
  return lay(out)
}
// ---------------------------------------------------------------- the courses
const make = (v: Omit<Plan, keyof Laid>, steps: Step[] | Laid): Plan => ({
  ...v,
  ...(Array.isArray(steps) ? lay(steps) : steps),
})
const state = make(
  {
    id: "state",
    name: "Over State Street",
    line: "Planks and scaffolding above the shops. Learn to fall here.",
    tier: 0,
    par: 36,
    road: straight([-330, -5.6], -PI / 2, 240),
  },
  [
    ["deck", 0, 5, 14, 5, 0],
    ["deck", 3, 0, 8, 4, 0],
    ["deck", 4, 0.6, 8, 3.4, 1.4],
    ["crates", 3.4, 0, 21, 3.4, 0],
    ["deck!", 0.4, 2, 7, 4, 0],
    ["deck", 5, 0, 6, 3, -2.4],
    ["beam", 2.4, 0, 9, 0.8, 0],
    ["run", 11, 0, 7, 4, 1.2],
    ["bars!", 3, 0, 22, 3.4, 0],
    ["pad", 3.4, 0, 5, 2.4, 0],
    ["deck", 3, 4.4, 8, 4, 0],
    ["sway", 4, 0, 5, 3.4, 0],
    ["deck!", 4, 0, 7, 4, 1.4],
    ["loose", 4.4, 0, 4, 2.6, 0],
    ["loose", 4.4, 0.3, 4, 2.6, -1],
    ["loose", 4.4, 0.3, 4, 2.6, 0],
    ["deck", 3, 0, 6, 4, 0],
    ["zip!", 30, -7, 10, 5, 0],
    ["crates", 3, 0.6, 15, 3.4, 0],
    ["deck", 0.4, 2.2, 5, 4, 0],
    ["deck", 0.4, 2.2, 5, 4, 0],
    ["run", 12, 0.4, 8, 4, -1.4],
    ["deck!", 5.4, 0, 12, 5, 0],
  ],
)
const hill = make(
  {
    id: "hill",
    name: "Down Bascom Hill",
    line: "From Abe’s feet to Park Street without touching the grass.",
    tier: 0,
    par: 27,
    follow: true,
    road: straight([-1512, -73], PI / 2, 200),
  },
  [
    ["deck", 0, 4.4, 12, 5, 0],
    ["crates", 4, 0, 22, 3, 0],
    ["beam", 3, 0, 10, 0.8, 1.4],
    ["loose", 4.4, 0, 4, 2.4, 0],
    ["sway", 4, 0, 4.4, 3, 0],
    ["deck!", 4.4, 0.4, 7, 4, 0],
    ["run", 12.4, 0.2, 6, 3.4, 1.8],
    ["run", 12.4, 0.2, 6, 3.4, -1.8],
    ["pad!", 3.4, 0, 5, 2.4, 0],
    ["loose", 5.4, 3.4, 4, 2.4, 0],
    ["loose", 4.4, 0.4, 4, 2.4, 1.4],
    ["bars", 4, 0, 14, 3, 0],
    ["deck!", 5.4, 1.2, 12, 5, 0],
  ],
)
const terrace = make(
  {
    id: "terrace",
    name: "Off the Terrace",
    line: "Rafts, bounce pads and a lake that forgives everything.",
    tier: 1,
    par: 34,
    wet: true,
    road: straight([-1330, -300], -PI / 2, 260),
  },
  [
    ["deck", 0, 1.4, 12, 5, 0],
    ["sway", 4, 0, 5, 3.6, 0],
    ["deck", 4, 0, 5, 3, 0],
    ["loose", 4.4, 0, 4, 2.8, 1.4],
    ["loose", 4.4, 0, 4, 2.8, 1.4],
    ["loose", 4.4, 0, 4, 2.8, -1.4],
    ["deck!", 3.4, 0.6, 7, 4, -1.4],
    ["pad", 3.4, -0.6, 5, 2.6, 0],
    ["deck", 3.4, 4.2, 6, 3.6, 0],
    ["beam", 1.6, 0, 11, 0.8, 0],
    ["run", 12, 0, 6, 3.6, 1.6],
    ["run!", 12, 0, 8, 3.6, -1.6],
    ["sway", 4.4, 0, 4.4, 3, 0],
    ["sway", 4.6, 0, 4.4, 3, 0],
    ["bars", 4, 0.4, 14, 3.4, 0],
    ["pad!", 3.4, 0, 5, 3, 0],
    ["pad", 6, 3, 5, 3, 1.4],
    ["deck", 6, 3.4, 7, 4, 0],
    ["zip", 38, -9, 9, 5, 0],
    ["crates!", 4, 0.6, 22, 3.2, 0],
    ["loose", 4.4, 0, 4, 2.4, 0],
    ["loose", 4.4, 0.4, 4, 2.4, 0],
    ["deck!", 4, 0.6, 12, 5, 0],
  ],
)
const square = make(
  {
    id: "square",
    name: "Around the Square",
    line: "Once round the Capitol, above the market. Rails and high bars.",
    tier: 1,
    par: 64,
    skin: [0xb89a68, 0xa88a5a, 0x2f8f6a],
    road: ring(0, 0, 88, 1.05),
  },
  [
    ["deck", 0, 16, 14, 5, 0],
    ["crates", 3.4, 0, 21, 3.6, 0],
    ["swing1", 5.4, 0, 9, 4.4, 0],
    ["deck!", 3.4, 0.6, 8, 4, 1.2],
    ["rail", 2.6, 0, 18, 0.3, 0],
    ["deck", 3, 0, 8, 4, 0],
    ["lift", 3.4, 0, 6, 3.6, 0],
    ["deck!", 3.4, 0.4, 8, 4, -1.2],
    ["swing2", 5.4, 0, 9, 4.4, 0],
    ["bars", 3.4, 0, 22, 3.6, 0],
    ["pad!", 3.4, 0, 5, 3, 0],
    ["deck", 3.4, 4, 8, 4, 0],
    ["rail", 2.6, -3, 24, 0.3, 0],
    ["deck!", 3, 0, 9, 4, 0],
    ["run", 11.4, 0, 7, 4, 1.4],
    ["run", 11.4, 0, 7, 4, -1.4],
    ["spin!", 3.4, 0, 13, 5, 0],
    ["loose", 4, 0, 4, 2.8, 0],
    ["loose", 4.2, 0.4, 4, 2.8, 1],
    ["loose", 4.2, 0.4, 4, 2.8, -1],
    ["deck!", 3.6, 0, 8, 4, 0],
    ["kick", 17, 4.4, 8, 4.4, 0],
    ["swing2", 5.4, 0, 9, 4.4, 0],
    ["zip!", 34, -7, 10, 5, 0],
    ["fan", 13, 1, 8, 4.4, 0],
    ["crates", 3.4, 0, 21, 3.6, 0],
    ["sway!", 4, 0, 6, 4, 0],
    ["deck!", 4, 0, 8, 4, 0],
    ["rail", 2.6, 0, 16, 0.3, 0],
    ["rail", 3, -1, 16, 0.3, 0],
    ["deck!", 3.4, 0, 14, 5, 0],
  ],
)
const bells = make(
  {
    id: "bells",
    name: "Up the Carillon",
    line: "Three and a half times round the tower, then onto the roof of it.",
    tier: 2,
    par: 43,
    hung: 3.4,
    skin: [0xb08a5c, 0xa07c50, 0x7a5ac0],
    road: around(-1676, -129, -1652, -103, 8, 4),
  },
  [
    ["deck", 0, 1.6, 10, 4, 0],
    ["deck", 3, 1.6, 7, 3, 0],
    ["loose", 3.8, 0.6, 4, 2.6, 0],
    ["deck", 3.6, 1.8, 7, 3, 0],
    ["pad", 3, 0, 4.6, 2.8, 0],
    ["deck!", 3, 4.2, 9, 3, 0],
    ["beam", 2.6, 0, 12, 0.8, 0],
    ["deck", 3, 1.9, 7, 3, 0],
    ["swing1", 5.4, 0, 8, 3.4, 0],
    ["lift", 3.2, 1.6, 5, 3, 0],
    ["deck!", 3.4, 1.8, 8, 3, 0],
    ["kick", 16, 4.6, 7, 3.4, 0],
    ["rail", 2.6, -1, 15, 0.3, 0],
    ["pad", 3, 0, 4.6, 2.8, 0],
    ["deck!", 3, 4.2, 8, 3, 0],
    ["loose", 4.2, 1.2, 4, 2.4, 0],
    ["loose", 4.2, 1.2, 4, 2.4, 0],
    ["loose", 4.2, 1.2, 4, 2.4, 0],
    ["deck", 4, 1, 7, 3, 0],
    ["swing2", 5.4, 0, 8, 3.4, 0],
    ["pad!", 3, 0, 4.6, 2.8, 0],
    ["pad", 4.4, 3.8, 4.6, 2.6, 0],
    ["deck", 3.6, 4.2, 8, 3, 0],
    ["spin!", 3.4, 0.4, 12, 4, 0],
    ["kick", 16, 4.6, 7, 3.4, 0],
    ["deck", 3.6, 1.6, 6, 3, 0],
    ["zip!", 12, -6, 9, 6, -12],
  ],
)
const camp = make(
  {
    id: "camp",
    name: "The rim of Camp Randall",
    line: "Along the upper deck, over the field on a wire, up the press box.",
    tier: 2,
    par: 58,
    base: 58.6,
    hung: 0,
    skin: [0xa49cc0, 0x948cb0, 0xc5203a],
    road: road(
      [
        // Clear of the back of the scoreboards.
        [-2241.5, 592],
        [-2238.5, 540],
        [-2236, 432],
        [-2398, 432],
        [-2398, 590],
      ],
      14,
    ),
  },
  [
    ["deck", 0, 1, 12, 4.4, 0],
    ["crates", 3.4, 0, 21, 3.4, 0],
    ["run", 12, 0, 7, 3.6, 1.6],
    ["swing2", 5.4, 0, 8, 3.8, 0],
    ["rail!", 2.6, 1, 18, 0.3, 0],
    ["ice", 3, 0, 13, 3.6, 0],
    ["loose", 4.4, 0.4, 4, 2.4, 0],
    ["deck!", 4.2, 1, 8, 3.4, 0],
    ["pad", 3.4, 0, 5, 2.8, 0],
    ["deck", 3.4, 4.2, 9, 3.4, 0],
    ["deck!", 3.4, 1.8, 10, 4, 0],
    ["zip!", 92, -5, 11, 5, 0],
    ["spin", 3.6, 0, 12, 4.2, 0],
    ["kick", 16, 4.4, 7, 3.6, 0],
    ["beam!", 2.8, 0, 13, 0.7, 0],
    ["sway", 4, 0, 5, 3.2, 0],
    ["pad", 4, 0, 5, 2.8, 0],
    ["deck", 3.4, 4.2, 8, 3.4, 0],
    ["swing3!", 5.4, 0, 8, 3.8, 0],
    ["run", 12, 1, 7, 3.6, -1.6],
    ["pad", 3.4, 0, 5, 2.8, 0],
    ["deck!", 3.4, 4.2, 9, 4, 0],
  ],
)
const hise = make(
  {
    id: "hise",
    name: "Up Van Hise",
    line: "The tallest building on campus, by the outside.",
    tier: 3,
    par: 84,
    hung: 7.6,
    skin: [0x8f9cc0, 0x808cb0, 0xff6a7a],
    road: around(-1851, -141, -1809, -84, 9, 4),
  },
  [
    ["deck", 0, 2.4, 12, 4, 0],
    ["pad", 3.4, 0, 5, 2.6, 0],
    ["pad", 4.4, 3.8, 5, 2.4, 0],
    ["loose", 3.6, 4, 4, 2.2, 0],
    ["loose", 4.6, 1.4, 4, 2.2, 1],
    ["deck!", 4.4, 1.6, 7, 3, -1],
    ["swing3", 5.4, 0, 7, 3.4, 0],
    ["ice", 3.6, 1.6, 12, 3, 0],
    ["kick", 17, 5, 7, 3.4, 0],
    ["spin!", 3.4, 0, 12, 3.8, 0],
    ["beam", 3.4, 0, 14, 0.5, 0],
    ["lift", 3.8, 1.6, 4.4, 2.8, 0],
    ["lift", 4, 1.6, 4.4, 2.8, 0],
    ["pad", 3.8, 1.4, 5, 2.4, 0],
    ["deck!", 3.4, 4.3, 8, 3, 0],
    ["rail", 3, 0, 16, 0.3, 0],
    ["rail", 3.4, 0, 14, 0.3, 1.4],
    ["rail", 3.4, 0, 14, 0.3, -1.4],
    ["kick!", 17, 5, 8, 3.4, 0],
    ["loose", 5, 1, 4, 2, 0],
    ["loose", 5, 1, 4, 2, 0],
    ["loose", 5, 1, 4, 2, 0],
    ["loose", 5, 1, 4, 2, 0],
    ["deck!", 4.4, 1.8, 7, 3, 0],
    ["run", 13, 0.4, 5, 3, 1.6],
    ["run", 13, 0.4, 8, 3.2, -1.6],
    ["swing2", 5.4, 1, 7, 3.4, 0],
    ["pad!", 3.4, 0, 5, 2.4, 0],
    ["pad", 5, 3.8, 4.6, 2.2, 0],
    ["pad", 5, 3.8, 4.6, 2.2, 0],
    ["deck!", 4, 4.2, 9, 3, 0],
    ["bars", 4, 0, 22, 3, 0],
    ["kick", 17, 5, 7, 3.4, 0],
    ["swing3!", 5.4, 0, 8, 3.4, 0],
    ["sway", 4.4, 0, 4.4, 2.8, 0],
    ["sway", 4.4, 0.6, 4.4, 2.8, 0],
    ["spin", 4, 0.6, 12, 3.8, 0],
    ["pad", 3.6, 0, 5, 2.4, 0],
    ["deck!", 3.4, 4.3, 8, 3, 0],
    ["kick", 17, 5, 7, 3.4, 0],
    ["beam", 3.4, 0, 12, 0.5, 0],
    ["pad", 3.4, 0, 5, 2.4, 0],
    ["pad", 5, 3.8, 4.6, 2.2, 0],
    ["deck!", 4, 4.2, 9, 3.4, 0],
    ["deck", 3.6, 1.9, 6, 3, 0],
    ["deck", 3.6, 1.9, 6, 3, 0],
    ["zip!", 22, -2, 10, 7, -17],
  ],
)
// The same for everybody until midnight.
export const dayNo = () => {
  const d = new Date()
  return floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5)
}
const lake = (z: number, long: number) =>
  road(
    [
      [-1290, z],
      [-2000, z],
      [-2000, z - 260],
      [-1200, z - 260],
      [-1200, z - 520],
      [-2600, z - 520],
    ].slice(0, long > 700 ? 6 : 2) as P2[],
    60,
  )
const daily = (): Plan => {
  const n = dayNo(),
    v = drawn(n * 7919, 27, 0.25 + ((n * 3) % 7) * 0.05, 0.85)
  return make(
    {
      id: "daily",
      name: "Today’s line",
      line: "A new one every midnight, the same for everybody.",
      tier: 2,
      par: round(v.long / 8.8),
      wet: true,
      skin: [0xffd98a, 0xf0c46a, 0x17102d],
      road: lake(-340, 400),
    },
    v,
  )
}
const ever = (): Plan => {
  const v = drawn(floor(Math.random() * 1e9), 230, 0.12, 1.22, 34)
  return make(
    {
      id: "ever",
      name: "Until you fall behind",
      line: "No finish. Three hearts, less time at every checkpoint, and it gets nasty.",
      tier: 3,
      par: 0,
      wet: true,
      ever: true,
      skin: [0xb8a0e8, 0xa48ad8, 0x7addd6],
      road: lake(-380, 3000),
    },
    v,
  )
}
export const plans: Plan[] = [state, hill, terrace, square, bells, camp, hise]
// The ones that are drawn when they are asked for come after the rest.
export const menu: {
  id: string
  name: string
  line: string
  tier: Tier
  long: number
  par: number
}[] = [
  ...plans.map(({ id, name, line, tier, long, par }) => ({
    id,
    name,
    line,
    tier,
    long,
    par,
  })),
  {
    id: "daily",
    name: "Today’s line",
    line: "A new one every midnight, the same for everybody.",
    tier: 2,
    long: 0,
    par: 0,
  },
  {
    id: "ever",
    name: "Until you fall behind",
    line: "No finish. Three hearts, less time at every checkpoint, and it gets nasty.",
    tier: 3,
    long: 0,
    par: 0,
  },
]
export const planOf = (id: string): Plan =>
  id === "daily"
    ? daily()
    : id === "ever"
      ? ever()
      : (plans.find((p) => p.id === id) ?? state)
// ------------------------------------------------------------ how it has gone
// 3 for gold, down to 1 for finishing at all.
export const medalAt = (t: number, par: number) =>
  t <= par ? 3 : t <= par * 1.3 ? 2 : 1
export type Best = { t: number; m: number; far: number; day?: number }
const KEY = "madison-vault",
  GHOST = "madison-vault-ghost-"
type Book = { at: string; best: Record<string, Best> }
export const book = (): Book => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    return {
      at: typeof v?.at === "string" ? v.at : "state",
      best: v?.best && typeof v.best === "object" ? v.best : {},
    }
  } catch {
    return { at: "state", best: {} }
  }
}
const write = (b: Book) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(b))
  } catch {}
}
export const choose = (id: string) => write({ ...book(), at: id })
export const bestOf = (id: string): Best | null => {
  const b = book().best[id]
  return b && (id !== "daily" || b.day === dayNo()) ? b : null
}
// Keeps it if it is better, and says whether it was.
export function keepRun(plan: Plan, t: number, far: number, ghost: number[]) {
  const b = book(),
    was = bestOf(plan.id),
    better = plan.ever ? far > (was?.far ?? 0) : !was?.t || t < was.t
  if (!better) return false
  b.best[plan.id] = {
    t,
    far,
    m: plan.ever ? min(3, floor(far / 250)) : medalAt(t, plan.par),
    day: dayNo(),
  }
  write(b)
  if (!plan.ever)
    try {
      localStorage.setItem(
        GHOST + plan.id,
        JSON.stringify({ day: dayNo(), at: ghost }),
      )
    } catch {}
  return true
}
export const ghostOf = (id: string): number[] => {
  try {
    const v = JSON.parse(localStorage.getItem(GHOST + id) ?? "null")
    return Array.isArray(v?.at) && (id !== "daily" || v.day === dayNo())
      ? v.at
      : []
  } catch {
    return []
  }
}
// For the trophies.
export const runs = () => {
  const { best } = book(),
    of = (id: string) => best[id]?.t ?? 0
  return {
    lines: plans.filter((p) => of(p.id)).length,
    linesGold: plans.filter((p) => best[p.id]?.m === 3).length,
    hise: of("hise") ? 1 : 0,
    ever: floor(best.ever?.far ?? 0),
  }
}
