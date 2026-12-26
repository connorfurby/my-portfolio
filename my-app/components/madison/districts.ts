import { acres } from "./acres"
import { pois, type Poi } from "./atlas"
import { recall } from "./finds"
import { earn } from "./purse"

// The city in seventeen parts, how much of each one somebody has walked, and
// what they have found there. Kept in this browser, a square at a time.
type P2 = [number, number]
export type District = {
  id: string
  name: string
  line: string
  ink: string
  // Its corners, in order.
  edge: P2[]
  // Where its name goes on the map.
  at: P2
  lake?: boolean
}
const box = (a: number, b: number, c: number, d: number): P2[] => [
  [a, b],
  [c, b],
  [c, d],
  [a, d],
]
const TOP = -960,
  LOW = 832,
  WEST = -3200,
  EAST = 384
// The first one a spot is inside is the one it is in, so the small ones that
// sit on top of others come first and the lakes come last.
export const districts: District[] = [
  {
    id: "square",
    name: "Capitol Square",
    line: "The dome, the market and eight streets that all point at it.",
    ink: "#fff0b8",
    edge: box(-190, -190, EAST, 190),
    at: [0, 0],
  },
  {
    id: "state",
    name: "State Street",
    line: "Six blocks, no cars, and most of the food.",
    ink: "#ff8a5c",
    edge: box(-1060, -80, -190, 75),
    at: [-620, 0],
  },
  {
    id: "mall",
    name: "Library Mall and the Terrace",
    line: "Two libraries, a union, a castle and a lot of orange chairs.",
    ink: "#ffc53a",
    edge: box(-1370, -380, -1060, 150),
    at: [-1215, -120],
  },
  {
    id: "langdon",
    name: "Langdon Street",
    line: "Porches, lawns and music from somewhere.",
    ink: "#d58aff",
    edge: [
      [-1060, -420],
      [-600, -640],
      [-600, -80],
      [-1060, -80],
    ],
    at: [-820, -190],
  },
  {
    id: "mansion",
    name: "Mansion Hill",
    line: "Sandstone, turrets and the best porches in town.",
    ink: "#ffb0c8",
    edge: [
      [-600, -640],
      [-190, TOP],
      [-190, -80],
      [-600, -80],
    ],
    at: [-390, -340],
  },
  {
    id: "east",
    name: "James Madison Park",
    line: "The near east side, down to the lake.",
    ink: "#8ae0b0",
    edge: box(-190, TOP, EAST, -190),
    at: [80, -420],
  },
  {
    id: "hill",
    name: "Bascom Hill",
    line: "Up past Abe, and over to the carillon.",
    ink: "#ff6d7a",
    edge: box(-1800, -420, -1370, 150),
    at: [-1580, -110],
  },
  {
    id: "lakeshore",
    name: "Lakeshore",
    line: "Dorms, fields and the path along the water.",
    ink: "#7ee07a",
    edge: box(WEST, -620, -1800, -190),
    at: [-2480, -330],
  },
  {
    id: "ag",
    name: "Henry Mall and the ag campus",
    line: "Barns, greenhouses and ice cream made upstairs.",
    ink: "#c8e06a",
    edge: box(WEST, -190, -1800, 150),
    at: [-2300, 0],
  },
  {
    id: "heights",
    name: "University Heights",
    line: "Quiet streets that go round instead of along.",
    ink: "#a8c8ff",
    edge: box(WEST, 150, -2430, LOW),
    at: [-2820, 470],
  },
  {
    id: "randall",
    name: "Camp Randall",
    line: "The stadium, Union South and the engineers.",
    ink: "#ff4a5c",
    edge: box(-2430, 150, -1990, LOW),
    at: [-2230, 420],
  },
  {
    id: "midtown",
    name: "University and Johnson",
    line: "Computer science, chemistry and the bus.",
    ink: "#7addd6",
    edge: box(-1990, 150, -1060, 360),
    at: [-1540, 250],
  },
  {
    id: "greenbush",
    name: "Regent and Greenbush",
    line: "Little houses, big sandwiches.",
    ink: "#e8b080",
    edge: box(-1990, 360, -1370, LOW),
    at: [-1690, 600],
  },
  {
    id: "kohl",
    name: "Kohl Center",
    line: "Two rinks, one floor and a lot of dorms.",
    ink: "#ff9ab0",
    edge: box(-1370, 360, -790, LOW),
    at: [-1080, 600],
  },
  {
    id: "miffland",
    name: "Mifflin and Bassett",
    line: "Balconies, bicycles and the co-op.",
    ink: "#f0d070",
    edge: [
      [-1060, 75],
      [-190, 75],
      [-190, LOW],
      [-790, LOW],
      [-790, 360],
      [-1060, 360],
    ],
    at: [-560, 380],
  },
  {
    id: "monona",
    name: "Law Park",
    line: "The other lake, and the road beside it.",
    ink: "#80c0ff",
    edge: box(-190, 190, EAST, LOW),
    at: [40, 480],
  },
  {
    id: "mendota",
    name: "Lake Mendota",
    line: "Take something out on it, or just go in.",
    ink: "#5ab4ff",
    edge: box(WEST, TOP, EAST, -190),
    at: [-1700, -700],
    lake: true,
  },
]
export const X0 = WEST,
  Z0 = TOP,
  SIZE = 32,
  W = 112,
  H = 56
let ground: Uint8Array | null = null
const bytes = (s: string) => {
  const b = atob(s),
    a = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i)
  return a
}
// Nothing, land or lake.
export const kindOf = (c: number) =>
  ((ground ??= bytes(acres))[c >> 2] >> ((c & 3) * 2)) & 3
export const within = (edge: P2[], x: number, z: number) => {
  let inside = false
  for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
    const [a, b] = edge[i],
      [c, d] = edge[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a)
      inside = !inside
  }
  return inside
}
const LAKE = districts.length - 1
// Which part of town every square belongs to, worked out once.
let owners: Int8Array | null = null
const share = () => {
  if (owners) return owners
  owners = new Int8Array(W * H).fill(-1)
  for (let c = 0; c < W * H; c++) {
    const kind = kindOf(c)
    if (!kind) continue
    const x = X0 + ((c % W) + 0.5) * SIZE,
      z = Z0 + (Math.floor(c / W) + 0.5) * SIZE
    if (kind === 2) {
      if (z < 0) owners[c] = LAKE
      continue
    }
    owners[c] = districts.findIndex((d) => !d.lake && within(d.edge, x, z))
  }
  return owners
}
export function districtAt(x: number, z: number): District | null {
  const i = Math.floor((x - X0) / SIZE),
    j = Math.floor((z - Z0) / SIZE)
  if (i < 0 || j < 0 || i >= W || j >= H) return null
  const k = share()[j * W + i]
  if (k >= 0) return districts[k]
  return districts.find((d) => !d.lake && within(d.edge, x, z)) ?? null
}
// ------------------------------------------------------------ where they've been
const KEY = "madison-trod",
  PAID = "madison-trod-paid"
let trod: Uint8Array | null = null
export const steps = () => {
  if (trod) return trod
  try {
    const v = localStorage.getItem(KEY)
    trod = v ? bytes(v) : null
  } catch {}
  if (trod?.length !== (W * H) / 8) trod = new Uint8Array((W * H) / 8)
  return trod
}
export const seen = (c: number) => (steps()[c >> 3] >> (c & 7)) & 1
let due: ReturnType<typeof setTimeout> | undefined
const save = () => {
  clearTimeout(due)
  due = undefined
  try {
    localStorage.setItem(
      KEY,
      btoa(String.fromCharCode.apply(null, Array.from(steps()))),
    )
  } catch {}
}
export const TROD = "madison-trod"
// Somebody is here. Marks what they can see from it, and says so if that made a
// difference: anywhere on foot, further from the water and the air.
let lastCell = -1
export function tread(x: number, z: number, wide = 40) {
  const i = Math.floor((x - X0) / 8),
    j = Math.floor((z - Z0) / 8),
    cell = j * 4096 + i
  if (cell === lastCell) return false
  lastCell = cell
  let fresh = false
  const a = steps(),
    n = Math.ceil(wide / SIZE),
    ci = Math.floor((x - X0) / SIZE),
    cj = Math.floor((z - Z0) / SIZE)
  for (let v = cj - n; v <= cj + n; v++)
    for (let u = ci - n; u <= ci + n; u++) {
      if (u < 0 || v < 0 || u >= W || v >= H) continue
      const c = v * W + u
      if (seen(c) || !kindOf(c)) continue
      if (
        Math.hypot(X0 + (u + 0.5) * SIZE - x, Z0 + (v + 0.5) * SIZE - z) > wide
      )
        continue
      a[c >> 3] |= 1 << (c & 7)
      fresh = true
    }
  if (fresh) due ??= setTimeout(save, 4000)
  return fresh
}
// ---------------------------------------------------------------- how it's going
export type Part = { done: number; of: number }
export type Score = {
  d: District
  walked: Part
  // Doors and sights, people, and things to play.
  places: Part
  folks: Part
  games: Part
  // Nought to a hundred.
  all: number
  next: Poi | null
}
const groups = {
  places: /inside|shop|see|work/,
  folks: /talk/,
  games: /do|water/,
}
const played = (p: Poi, found: Set<string>) => {
  if (found.has(p.id)) return true
  // Games that keep a best score count from the first go.
  const m = p.go?.match(/^(?:roam:(out-.+)|(craft):(.+))$/)
  if (!m) return false
  try {
    return !!localStorage.getItem(
      "madison-best-" + (m[1]?.split("@")[0] ?? "craft-" + m[3]),
    )
  } catch {
    return false
  }
}
export function scores(): { list: Score[]; all: number } {
  const own = share(),
    found = recall(),
    list = districts.map((d): Score => ({
      d,
      walked: { done: 0, of: 0 },
      places: { done: 0, of: 0 },
      folks: { done: 0, of: 0 },
      games: { done: 0, of: 0 },
      all: 0,
      next: null,
    }))
  for (let c = 0; c < own.length; c++) {
    if (own[c] < 0) continue
    const w = list[own[c]].walked
    w.of++
    w.done += seen(c)
  }
  for (const p of pois()) {
    if (p.kind === "bike") continue
    const d =
        p.kind === "water" ? districts[LAKE] : districtAt(p.at[0], p.at[1]),
      s = d && list[districts.indexOf(d)]
    if (!s) continue
    const which = groups.places.test(p.kind)
        ? s.places
        : groups.folks.test(p.kind)
          ? s.folks
          : s.games,
      got = played(p, found)
    which.of++
    if (got) which.done++
    else s.next ??= p
  }
  // Seeing all of it is worth as much as everything in it.
  const of = (p: Part) => (p.of ? p.done / p.of : 1)
  for (const s of list) {
    const things = s.places.of + s.folks.of + s.games.of,
      had = s.places.done + s.folks.done + s.games.done
    s.all = Math.floor(
      // The last few squares are behind somebody's shed.
      (things
        ? Math.min(1, of(s.walked) / 0.92) * 0.5 + (had / things) * 0.5
        : Math.min(1, of(s.walked) / 0.92)) * 100,
    )
  }
  return {
    list,
    all: Math.floor(list.reduce((n, s) => n + s.all, 0) / list.length),
  }
}
export const MARKS = [25, 50, 75, 100] as const
const PAY = [40, 80, 140, 400]
// Pays for whatever has been passed since the last look, and says what it was.
export function settle(): { d: District; mark: number; pay: number }[] {
  let paid: Record<string, number> = {}
  try {
    paid = JSON.parse(localStorage.getItem(PAID) ?? "{}") ?? {}
  } catch {}
  const out: { d: District; mark: number; pay: number }[] = []
  for (const s of scores().list) {
    const n = MARKS.filter((m) => s.all >= m).length,
      was = paid[s.d.id] ?? 0
    if (n <= was) continue
    const pay = PAY.slice(was, n).reduce((a, b) => a + b, 0)
    paid[s.d.id] = n
    earn("explore", pay, `${s.d.name}, ${MARKS[n - 1]}%`)
    out.push({ d: s.d, mark: MARKS[n - 1], pay })
  }
  if (out.length)
    try {
      localStorage.setItem(PAID, JSON.stringify(paid))
    } catch {}
  return out
}
export const finished = () => scores().list.filter((s) => s.all >= 100).length
export const visited = () =>
  scores().list.filter((s) => s.walked.done > 0).length
