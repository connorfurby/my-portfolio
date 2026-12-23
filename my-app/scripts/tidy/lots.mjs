// Prints how deep each shop on State Street can be before it runs into the
// building behind it, for the table in components/madison/street.ts.
//     node --max-old-space-size=7000 scripts/tidy/lots.mjs path/to/esbuild
import { city } from "./city.mjs"
const {
    position: P,
    normal: N,
    height,
    shops,
    line,
    marks,
    FRONT,
    corners,
  } = await city(process.argv[2]),
  own = marks.findIndex(([n]) => n === "buildStreet"),
  [from, to] = [marks[own][1], marks[own + 1][1]],
  out = {}
for (const s of shops) {
  const wide = s.from - s.to,
    x = (s.from + s.to) / 2,
    z = line(x) + s.side * FRONT
  let deep = s.look === "red" || s.look === "stone" ? 40 : 26
  for (let v = 0; v + 3 < corners; v += 1) {
    if (v >= from && v < to) continue
    // Upright faces only.
    if (Math.abs(N[v * 4 + 1]) > 12) continue
    const a = [P[v * 3], P[v * 3 + 2]],
      b = [P[v * 3 + 3], P[v * 3 + 5]]
    if (Math.abs(a[0] - x) > 60 || Math.abs(a[1] - z) > 60) continue
    const l = Math.hypot(a[0] - b[0], a[1] - b[1])
    if (l < 3 || l > 90 || Math.abs(P[v * 3 + 7] - P[v * 3 + 1]) < 3) continue
    // Low sheds end up inside the shops, out of sight.
    if (P[v * 3 + 7] - height(...a) < 11.5) continue
    for (let t = 0; t <= 1; t += 0.05) {
      const u = a[0] + (b[0] - a[0]) * t - x,
        d = (a[1] + (b[1] - a[1]) * t - z) * s.side
      if (Math.abs(u) < wide / 2 - 0.3 && d > 5) deep = Math.min(deep, d - 0.4)
    }
  }
  out[s.name] = Math.max(6, Math.floor(deep * 2) / 2)
}
console.log(JSON.stringify(out))
