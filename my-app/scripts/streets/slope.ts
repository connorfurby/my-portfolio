// How far each street leans to one side, on the ground as it is drawn. Bundle it
// and run it from the app folder after check.sh has written the ground down:
//     node slope.js /tmp/streets [before]
// With "before" it measures the plain hills, with no street cut into them. The
// height of the game is stretched by LIFT, and so are these slopes.
import fs from "node:fs"
import { terrain } from "../../components/madison/campus"
import { curve, readStreets } from "../../components/madison/streets"
import { truth } from "./truth"
const [, , dir, before] = process.argv,
  { hypot, abs, floor } = Math,
  raw = (f: string) => {
    const b = fs.readFileSync(f)
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer
  },
  px = new Uint8ClampedArray(raw(dir + "/map.raw")),
  wide = Math.round(Math.sqrt((px.length / 4) * (5300 / 2900))),
  plain = terrain({ pixels: px, w: wide, h: px.length / 4 / wide }),
  T = truth(dir)
const old = (x: number, z: number) => {
    const u = (x + 3600) / 20,
      v = (z + 1800) / 20,
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      y = (p: number, q: number) =>
        Math.max(0.3, plain(-3600 + (i + p) * 20, -1800 + (j + q) * 20))
    return a + b < 1
      ? y(0, 0) + (y(1, 0) - y(0, 0)) * a + (y(0, 1) - y(0, 0)) * b
      : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - a) + (y(1, 0) - y(1, 1)) * (1 - b)
  },
  sheet = before ? old : T.sheet,
  file = before && before !== "before" ? before : "public/map/streets.bin"
let n = 0
const bad: [number, number, number][] = [],
  over = [4, 6, 8, 12].map((v) => [v, 0])
for (const s of readStreets(raw(file))) {
  if (s.kind > 2 || s.half < 2.2) continue
  const l = curve(s.line)
  let run = 0
  for (let i = 1; i < l.length; i++) {
    const [a, b] = l[i - 1],
      [c, d] = l[i],
      long = hypot(c - a, d - b)
    for (; run < long; run += 8) {
      const x = a + ((c - a) * run) / long,
        z = b + ((d - b) * run) / long,
        nx = (-(d - b) / long) * s.half * 0.9,
        nz = ((c - a) / long) * s.half * 0.9
      if (x < -3560 || x > 1660 || z < -1760 || z > 1060) continue
      if (plain(x, z) < 0.8) continue
      const lean =
        (100 * abs(sheet(x + nx, z + nz) - sheet(x - nx, z - nz))) /
        (s.half * 1.8)
      n++
      for (const o of over) if (lean > o[0]) o[1]++
      if (lean > 4) bad.push([lean, x, z])
    }
    run -= long
  }
}
bad.sort((a, b) => b[0] - a[0])
const seen: number[][] = []
for (const b of bad)
  if (seen.every((q) => hypot(q[1] - b[1], q[2] - b[2]) > 60)) seen.push(b)
console.log(
  `${n} spots. Leaning more than`,
  over.map(([v, k]) => `${v}%: ${((100 * k) / n).toFixed(2)}%`).join(", "),
)
console.log(
  "worst",
  seen
    .slice(0, 16)
    .map(([v, x, z]) => `${v.toFixed(0)}% at ${x.toFixed(0)},${z.toFixed(0)}`)
    .join("  "),
)
