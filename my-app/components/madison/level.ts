// Streets are cut level into the hills they run along: flat from sidewalk to
// sidewalk, with the ground beside them taking up the difference. This works out
// how far each spot has to go up or down for that, every four metres, from the
// street file and the lie of the land.
import { MAP } from "./extent"
import { curve, DRIVE, type Street } from "./streets"
const { hypot, min, max, floor, ceil, round } = Math
export const STEP = 4,
  WIDE = round(MAP.w / STEP) + 1,
  DEEP = round(MAP.d / STEP) + 1
// Hundredths of a metre, so the whole town fits in two megabytes.
const PART = 100,
  // How far past the sidewalk the bank runs.
  BANK = 11
export type Level = Int16Array
export function levelRoads(
  streets: Street[],
  height: (x: number, z: number) => number,
): Level {
  const size = WIDE * DEEP,
    out = new Int16Array(size),
    // What the streets so far would like, and how badly.
    sum = new Float32Array(size),
    weight = new Float32Array(size),
    pull = new Float32Array(size),
    far = new Float32Array(size).fill(1e9),
    want = new Float32Array(size),
    met: number[] = []
  for (const { half, kind, mark, line, ...bed } of streets) {
    if (kind > 2 || half < 2) continue
    // A point every six metres or so, and a profile without bumps.
    const pts: [number, number][] = [],
      bent = curve(line)
    bent.forEach(([x, z], i) => {
      if (i) {
        const [a, b] = bent[i - 1],
          n = ceil(hypot(x - a, z - b) / 6)
        for (let k = 1; k < n; k++)
          pts.push([a + ((x - a) * k) / n, b + ((z - b) * k) / n])
      }
      pts.push([x, z])
    })
    let y = Float32Array.from(pts, ([x, z]) => height(x, z))
    for (let k = 0; k < 6; k++)
      y = y.map((v, i) =>
        i && i < y.length - 1 ? (y[i - 1] + v * 2 + y[i + 1]) / 4 : v,
      )
    if (bed.raise) y = y.map((v, i) => v + bed.raise!(...pts[i]))
    const flat = bed.flat ?? half + (mark === DRIVE || half < 2.8 ? 1.2 : 4.8),
      reach = flat + BANK
    met.length = 0
    for (let k = 1; k < pts.length; k++) {
      const [ax, az] = pts[k - 1],
        [bx, bz] = pts[k],
        ux = bx - ax,
        uz = bz - az,
        l = ux * ux + uz * uz
      if (l < 0.01) continue
      const i0 = max(0, ceil((min(ax, bx) - reach - MAP.x0) / STEP)),
        i1 = min(WIDE - 1, floor((max(ax, bx) + reach - MAP.x0) / STEP)),
        j0 = max(0, ceil((min(az, bz) - reach - MAP.z0) / STEP)),
        j1 = min(DEEP - 1, floor((max(az, bz) + reach - MAP.z0) / STEP))
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const px = MAP.x0 + i * STEP - ax,
            pz = MAP.z0 + j * STEP - az,
            t = max(0, min(1, (px * ux + pz * uz) / l)),
            d = hypot(px - ux * t, pz - uz * t),
            q = j * WIDE + i
          if (d >= far[q] || d > reach) continue
          if (bed.gap?.(MAP.x0 + i * STEP, MAP.z0 + j * STEP)) continue
          if (far[q] > 1e8) met.push(q)
          far[q] = d
          want[q] = y[k - 1] + (y[k] - y[k - 1]) * t
        }
    }
    for (const q of met) {
      const d = far[q],
        t = max(0, min(1, (d - flat) / BANK)),
        a = 1 - t * t * (3 - 2 * t),
        w = (a * a) / (0.15 + (d / half) ** 2)
      sum[q] += want[q] * w
      weight[q] += w
      pull[q] = max(pull[q], a)
      far[q] = 1e9
    }
  }
  for (let q = 0; q < size; q++) {
    if (!pull[q]) continue
    const h = height(
      MAP.x0 + (q % WIDE) * STEP,
      MAP.z0 + floor(q / WIDE) * STEP,
    )
    // The lake, and anything that crosses it, stay as they are.
    if (h < 0.6) continue
    out[q] = max(
      -900,
      min(900, round((sum[q] / weight[q] - h) * pull[q] * PART)),
    )
  }
  return out
}
// How far a spot has been cut or filled.
export function cut(level: Level, x: number, z: number) {
  const u = (x - MAP.x0) / STEP,
    v = (z - MAP.z0) / STEP,
    i = floor(u),
    j = floor(v)
  if (i < 0 || j < 0 || i > WIDE - 2 || j > DEEP - 2) return 0
  const a = u - i,
    b = v - j,
    q = j * WIDE + i
  return (
    ((level[q] * (1 - a) + level[q + 1] * a) * (1 - b) +
      (level[q + WIDE] * (1 - a) + level[q + WIDE + 1] * a) * b) /
    PART
  )
}
