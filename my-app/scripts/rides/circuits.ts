// Street races, laid along the real streets. Each one is a list of corners, by
// the names of the two streets that cross there or by where it is, and the shortest way between
// them is worked out here so the browser never has to.
//     esbuild scripts/rides/circuits.ts --bundle --platform=node --format=esm --outfile=/tmp/circuits.mjs && node /tmp/circuits.mjs > components/madison/circuits.ts
import fs from "node:fs"
import { readNames } from "../../components/madison/streets"
type P2 = [number, number]
type Race = [
  id: string,
  name: string,
  line: string,
  ride: string,
  laps: number,
  at: string[],
]
const races: Race[] = [
  [
    "heights",
    "University Heights",
    "Two laps of the bendiest streets in town. The porches are closer than they look",
    "racer",
    2,
    [
      "-2420,347",
      "-2650,417",
      "-2737,469",
      "-2838,576",
      "-2885,577",
      "-2901,473",
      "-2823,408",
      "-2767,367",
      "-2703,341",
      "-2649,323",
      "-2612,235",
      "-2502,236",
      "-2502,347",
      "-2420,347",
    ],
  ],
  [
    "prospect",
    "Prospect Hill Climb",
    "Regent Street to the top of the Heights, and there is no straight way up",
    "bike",
    1,
    [
      "-2814,762",
      "-2813,669",
      "-2885,577",
      "-2901,473",
      "-2823,408",
      "-2767,367",
      "-2703,341",
      "-2649,323",
      "-2612,235",
    ],
  ],
  [
    "stadium",
    "Stadium Loop",
    "Two laps round Camp Randall, on a day without a game",
    "cruiser",
    2,
    [
      "-2420,491",
      "-2418,143",
      "-2020,146",
      "-2022,513",
      "-2330,766",
      "-2422,768",
      "-2420,491",
    ],
  ],
  [
    "regent",
    "Regent Street Run",
    "Past the Field House and up Park, with every light against you",
    "cab",
    1,
    ["-2814,762", "-1370,782", "-1345,155"],
  ],
  [
    "grid",
    "South Campus Grid",
    "Right angles only. Brake before every one of them",
    "moped",
    1,
    [
      "-1365,782",
      "-1487,780",
      "-1488,598",
      "-1618,592",
      "-1621,412",
      "-1753,410",
      "-1752,668",
      "-1885,664",
      "-1886,566",
      "-2022,563",
      "-2021,771",
    ],
  ],
  [
    "gorham",
    "Johnson and Gorham",
    "Out on one, back on the other, the way everybody learns the isthmus",
    "racer",
    1,
    [
      "W Johnson St/N Park St",
      "W Johnson St/N Bassett St",
      "E Johnson St/N Blair St",
      "N Blair St/E Gorham St",
      "E Gorham St/N Pinckney St",
      "W Gorham St/N Broom St",
      "W Gorham St/University Ave",
    ],
  ],
  [
    "nolen",
    "John Nolen",
    "Monona on your left the whole way and nothing to slow down for",
    "racer",
    1,
    ["466,143", "-50,711", "-110,822"],
  ],
  [
    "outer",
    "The Outer Loop",
    "Two laps one block out from the Square, where the buses go",
    "cruiser",
    2,
    ["-318,-6", "8,-313", "313,-5", "-5,322", "-318,-6"],
  ],
  [
    "flat",
    "Campus Drive Flat Out",
    "No lights, no turns, no excuses",
    "racer",
    1,
    ["-3050,110", "-2350,130", "-1865,283", "-1370,292"],
  ],
  [
    "mansion",
    "Mansion Hill",
    "Old money, narrow streets, two laps",
    "moped",
    2,
    [
      "-280,-475",
      "-370,-382",
      "-440,-455",
      "-535,-365",
      "-465,-292",
      "-610,-155",
      "-543,-80",
      "-207,-400",
      "-280,-475",
    ],
  ],
  [
    "bassett",
    "Bassett Blocks",
    "Lake to lake and back through every four-way stop",
    "moped",
    1,
    [
      "-765,270",
      "-300,750",
      "-157,613",
      "-225,540",
      "-83,400",
      "-150,328",
      "-295,468",
      "-545,205",
    ],
  ],
  [
    "farm",
    "Farm Campus Rally",
    "Three laps round the barns. The cows have seen worse",
    "cruiser",
    3,
    [
      "Linden Dr/Babcock Dr",
      "Linden Dr/Elm Dr",
      "Elm Dr/Observatory Dr",
      "Observatory Dr/Babcock Dr",
      "Linden Dr/Babcock Dr",
    ],
  ],
  [
    "dayton",
    "Dayton Dash",
    "From the Kohl Center to the Square, flat out",
    "kart",
    1,
    ["-955,428", "-160,-162", "-87,-87"],
  ],
  [
    "grand",
    "The Grand Tour",
    "The Heights to the Capitol by way of everything. Pack a lunch",
    "racer",
    1,
    [
      "-2612,235",
      "-2502,236",
      "-2502,765",
      "-2021,771",
      "-1370,782",
      "-1360,293",
      "-800,300",
      "9,-466",
      "214,-665",
      "432,-420",
      "166,-159",
    ],
  ],
]
const { hypot, round, abs, max } = Math
const b = fs.readFileSync("public/map/streets.bin"),
  streets = readNames(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer,
  )
// Streets that cross without a point in common get one.
for (const s of streets)
  for (const o of streets) {
    if (s === o) continue
    for (let i = 1; i < s.line.length; i++)
      for (let j = 1; j < o.line.length; j++) {
        const [a, c] = s.line[i - 1],
          [d, e] = s.line[i],
          [f, g] = o.line[j - 1],
          [h, k] = o.line[j]
        if (
          max(a, d) < Math.min(f, h) ||
          max(f, h) < Math.min(a, d) ||
          max(c, e) < Math.min(g, k) ||
          max(g, k) < Math.min(c, e)
        )
          continue
        const n = (d - a) * (k - g) - (e - c) * (h - f)
        if (abs(n) < 1e-6) continue
        const t = ((f - a) * (k - g) - (g - c) * (h - f)) / n,
          u = ((f - a) * (e - c) - (g - c) * (d - a)) / n,
          l = hypot(d - a, e - c),
          m = hypot(h - f, k - g)
        if (t * l < 1 || t * l > l - 1 || u * m < -1 || u * m > m + 1) continue
        const p: P2 =
          u * m < 1
            ? [f, g]
            : u * m > m - 1
              ? [h, k]
              : [a + (d - a) * t, c + (e - c) * t]
        s.line.splice(i, 0, p)
        if (u * m >= 1 && u * m <= m - 1) o.line.splice(j, 0, [...p])
      }
  }
const key = (p: P2) => `${round(p[0] * 2) / 2},${round(p[1] * 2) / 2}`
const spots = new Map<string, P2>(),
  next = new Map<string, Map<string, number>>()
for (const s of streets)
  for (let i = 0; i < s.line.length; i++) {
    const k = key(s.line[i])
    spots.set(k, s.line[i])
    if (!i) continue
    const j = key(s.line[i - 1]),
      l = hypot(
        s.line[i][0] - s.line[i - 1][0],
        s.line[i][1] - s.line[i - 1][1],
      )
    for (const [a, c] of [
      [j, k],
      [k, j],
    ]) {
      if (!next.has(a)) next.set(a, new Map())
      next.get(a)!.set(c, l * (s.half < 3 ? 1.15 : 1))
    }
  }
const cross = (what: string): string => {
  // Or simply where it is.
  if (/^-?\d/.test(what)) {
    const [x, z] = what.split(",").map(Number)
    let k = "",
      far = 1e9
    spots.forEach((p, n) => {
      const d = hypot(p[0] - x, p[1] - z)
      if (d < far) [far, k] = [d, n]
    })
    if (far > 25) console.error("  nothing at", what, round(far))
    return k
  }
  const [a, c] = what.split("/").map((n) => {
    const all = streets.filter((s) => s.name === n)
    if (!all.length) throw Error("No street called " + n)
    return all.flatMap((s) => s.line)
  })
  let best: P2 = a[0],
    far = 1e9
  for (const p of a)
    for (const q of c) {
      const d = hypot(p[0] - q[0], p[1] - q[1])
      if (d < far) [far, best] = [d, p]
    }
  if (far > 12) console.error("  they don’t meet:", what, round(far))
  return key(best)
}
const route = (from: string, to: string): P2[] => {
  const dist = new Map([[from, 0]]),
    was = new Map<string, string>(),
    open = new Set([from])
  while (open.size) {
    let at = ""
    open.forEach((k) => {
      if (!at || dist.get(k)! < dist.get(at)!) at = k
    })
    open.delete(at)
    if (at === to) break
    next.get(at)?.forEach((l, k) => {
      const d = dist.get(at)! + l
      if (d < (dist.get(k) ?? 1e9)) {
        dist.set(k, d)
        was.set(k, at)
        open.add(k)
      }
    })
  }
  const out: P2[] = []
  for (let k: string | undefined = to; k; k = was.get(k))
    out.unshift(spots.get(k)!)
  if (key(out[0]) !== from) throw Error("No way from " + from + " to " + to)
  return out
}
const made = races.map(([id, name, line, ride, laps, at]) => {
  const c = at.map(cross),
    lap = c.slice(1).flatMap((k, i) => route(c[i], k).slice(i ? 1 : 0))
  let path = lap
  for (let n = 1; n < laps; n++) path = [...path, ...lap.slice(1)]
  // These two have grass down the middle, so keep to the right of it.
  const split = new Set(
    streets
      .filter((s) => /E Washington|John Nolen|Campus Dr/.test(s.name))
      .flatMap((s) => s.line.map(key)),
  )
  const plain = path
  path = plain.map((p, i): P2 => {
    const a = plain[max(0, i - 1)],
      c = plain[Math.min(plain.length - 1, i + 1)]
    if (![a, p, c].every((q) => split.has(key(q)))) return p
    const l = hypot(c[0] - a[0], c[1] - a[1]) || 1
    return [p[0] - ((c[1] - a[1]) / l) * 6.5, p[1] + ((c[0] - a[0]) / l) * 6.5]
  })
  // A gate every so often, and never right on top of a corner.
  const run = [0]
  for (let i = 1; i < path.length; i++)
    run.push(
      run[i - 1] +
        hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]),
    )
  const long = run[run.length - 1],
    turn = (i: number) => {
      if (!i || i > path.length - 2) return 0
      const u = path[i][0] - path[i - 1][0],
        v = path[i][1] - path[i - 1][1],
        p = path[i + 1][0] - path[i][0],
        q = path[i + 1][1] - path[i][1]
      return abs(Math.atan2(u * q - v * p, u * p + v * q))
    },
    corners = run.filter((_, i) => turn(i) > 0.6),
    many = max(7, round(long / 125)),
    at_ = (d: number): P2 => {
      let i = 1
      while (i < path.length - 1 && run[i] < d) i++
      const t = (d - run[i - 1]) / (run[i] - run[i - 1] || 1),
        [a, c] = path[i - 1],
        [p, q] = path[i]
      return [a + (p - a) * t, c + (q - c) * t]
    }
  const gates = Array.from({ length: many }, (_, i) => {
    let d = 14 + ((long - 20) * i) / (many - 1)
    // Straight up the street after a corner, rather than across it.
    const near = corners.find((k) => abs(k - d) < 20)
    if (near !== undefined && i && i < many - 1) d = near + 24
    return at_(d)
  })
  const start = 14,
    from = run.findIndex((d) => d > start),
    fix = (p: P2): P2 => [round(p[0] * 4) / 4, round(p[1] * 4) / 4]
  console.error(
    id,
    round(long) + " m",
    many + " gates",
    corners.length + " corners",
  )
  return {
    id,
    name,
    line,
    ride,
    long: round(long),
    laps,
    gates: gates.map(fix),
    path: [gates[0], ...path.slice(from)].map(fix),
  }
})
console.log(`// Made by scripts/rides/circuits.ts from the street map. Don't edit it by hand.
type P2 = [number, number]
export type Circuit = {
  id: string
  name: string
  line: string
  // What it is usually raced on, and how far it is in metres.
  ride: "racer" | "moped" | "cruiser" | "cab" | "bike" | "kart"
  long: number
  gates: P2[]
  // Every bend in the road, in order.
  path: P2[]
}
export const circuits: Circuit[] = ${JSON.stringify(made.map(({ laps, ...m }) => (void laps, m)))}`)
