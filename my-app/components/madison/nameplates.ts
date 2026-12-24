import type { Named } from "./streets"

// Street names on the map, set along the middle of each street and turned to
// run with it, the way a paper map does. Wide streets get theirs first, and a
// name is left off where it would land on something or go round a corner.
const { hypot, atan2, max, cos, sin, abs, PI } = Math
const lengths = new WeakMap<Named, number[]>()
// How far along each point of a street is, in metres.
const run = (s: Named) => {
  let l = lengths.get(s)
  if (!l) {
    l = [0]
    for (let i = 1; i < s.line.length; i++)
      l.push(
        l[i - 1] +
          hypot(
            s.line[i][0] - s.line[i - 1][0],
            s.line[i][1] - s.line[i - 1][1],
          ),
      )
    lengths.set(s, l)
  }
  return l
}
const along = (s: Named, l: number[], d: number): [number, number] => {
  let i = 1
  while (i < l.length - 1 && l[i] < d) i++
  const t = (d - l[i - 1]) / (l[i] - l[i - 1] || 1),
    [a, b] = s.line[i - 1],
    [p, q] = s.line[i]
  return [a + (p - a) * t, b + (q - b) * t]
}
export function signs(
  c: CanvasRenderingContext2D,
  streets: Named[],
  k: number,
  X: (x: number) => number,
  Y: (z: number) => number,
  W: number,
  H: number,
  taken: number[][],
) {
  const size = Math.round(max(12, Math.min(19, 9 + k * 3))),
    was = c.font,
    said: [string, number, number][] = []
  c.font = was.replace(/^\d+px/, size + "px")
  c.textAlign = "center"
  c.lineJoin = "round"
  for (const s of streets) {
    // Lanes and drives wait until there is room for them.
    if (k < 1.5 && s.half < 5) continue
    const l = run(s),
      all = l[l.length - 1],
      w = c.measureText(s.name).width,
      need = (w + 12) / k
    if (all < need) continue
    const every = max(need * 2.2, 420 / k),
      n = max(1, Math.floor(all / every))
    for (let i = 0; i < n; i++) {
      const d = (all * (i + 0.5)) / n,
        [mx, mz] = along(s, l, d),
        x = X(mx),
        y = Y(mz)
      if (x < 20 || y < 12 || x > W - 20 || y > H - 12) continue
      const [ax, az] = along(s, l, d - need / 2),
        [bx, bz] = along(s, l, d + need / 2),
        chord = hypot(bx - ax, bz - az)
      // Round a corner, or bowed too far off its own street.
      if (chord < need * 0.96) continue
      if (hypot((ax + bx) / 2 - mx, (az + bz) / 2 - mz) * k > size * 0.45)
        continue
      if (said.some(([t, u, v]) => t === s.name && hypot(u - x, v - y) < 300))
        continue
      let a = atan2(bz - az, bx - ax)
      if (a > PI / 2) a -= PI
      if (a < -PI / 2) a += PI
      const hw = (abs(cos(a)) * w + abs(sin(a)) * size) / 2,
        hh = (abs(sin(a)) * w + abs(cos(a)) * size) / 2
      // Checked a piece at a time, so a slanted name doesn't claim a whole square.
      const bits = max(1, Math.ceil(w / (size * 1.4)))
      let hit = false
      for (let j = 0; j < bits && !hit; j++) {
        const o = ((j + 0.5) / bits - 0.5) * w,
          px = x + cos(a) * o,
          py = y + sin(a) * o,
          r = size * 0.7
        hit = taken.some(
          (b) =>
            px + r > b[0] &&
            px - r < b[0] + b[2] &&
            py + r > b[1] &&
            py - r < b[1] + b[3],
        )
      }
      if (hit || hw > W || hh > H) continue
      for (let j = 0; j < bits; j++) {
        const o = ((j + 0.5) / bits - 0.5) * w
        taken.push([
          x + cos(a) * o - size * 0.7,
          y + sin(a) * o - size * 0.7,
          size * 1.4,
          size * 1.4,
        ])
      }
      said.push([s.name, x, y])
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.lineWidth = 4
      c.strokeStyle = "#2b2440"
      c.strokeText(s.name, 0, 0)
      c.fillStyle = "#fff4e0"
      c.fillText(s.name, 0, 0)
      c.restore()
    }
  }
  c.textAlign = "left"
  c.font = was
}
