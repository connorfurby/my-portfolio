import { paint, stampMark, type Poi } from "./atlas"
import { arrow } from "./CityMap"

// The little map in the corner. It turns so that ahead is always up.
const { cos, sin, min, max, abs, PI, round, hypot } = Math
type P2 = [number, number]
const later = () => {}
// How far along the line each little map has got to. Only ever looked for near
// the last place, so where the way crosses itself it doesn't jump to the wrong
// branch, unless they have wandered right off.
const kept = new WeakMap<HTMLCanvasElement, { line: unknown; at: number }>()
function ahead(
  el: HTMLCanvasElement,
  line: ArrayLike<ArrayLike<number>>,
  n: number,
  x: number,
  z: number,
  from?: number,
) {
  const was = kept.get(el),
    same = was?.line === line,
    // The nearest bit of the line, not the nearest corner of it.
    look = (a: number, b: number) => {
      let best = 1e9,
        at = a
      for (let i = max(1, a); i <= min(line.length - 1, b); i++) {
        const u = line[i - 1][0],
          v = line[i - 1][n],
          du = line[i][0] - u,
          dv = line[i][n] - v,
          l = du * du + dv * dv || 1,
          t = max(0, min(1, ((x - u) * du + (z - v) * dv) / l)),
          d = hypot(u + du * t - x, v + dv * t - z)
        if (d < best - 0.01) {
          best = d
          at = i
        }
      }
      return [at, best]
    },
    start = from ?? (same ? was!.at : 0)
  let [at, off] = look(
    max(0, start - 3),
    start + (from === undefined ? 26 : 40),
  )
  if ((!same && from === undefined) || off > 130) {
    const [k, d] = look(0, line.length - 1)
    if (d < off - 20 || !same) [at, off] = [k, d]
  }
  kept.set(el, { line, at })
  return min(line.length - 1, at)
}
export type Mini = {
  x: number
  z: number
  yaw: number
  // Screen pixels to the metre.
  zoom: number
  line?: ArrayLike<ArrayLike<number>>
  // Where in the line they've got to.
  from?: number
  pois?: Poi[]
  // Anybody else worth showing, and where they're all headed.
  dots?: { x: number; z: number; ink: string }[]
  to?: P2 | null
  // The police, who stay on the rim when they are off the map.
  cops?: { x: number; z: number }[]
}
export function drawMini(el: HTMLCanvasElement, m: Mini) {
  const c = el.getContext("2d")!,
    px = min(2, devicePixelRatio || 1),
    size = el.clientWidth
  if (!size) return
  if (el.width !== round(size * px)) el.width = el.height = round(size * px)
  const { x, z, yaw, zoom, line } = m,
    half = size / 2,
    low = half * 1.24,
    reach = (half * 1.45) / zoom
  c.setTransform(px, 0, 0, px, 0, 0)
  c.fillStyle = "#2e5c92"
  c.fillRect(0, 0, size, size)
  c.imageSmoothingEnabled = false
  c.save()
  c.translate(half, low)
  c.rotate(yaw - PI)
  c.scale(zoom, zoom)
  c.translate(-x, -z)
  paint(c, x - reach, z - reach, x + reach, z + reach, 1, later)
  if (line && line.length) {
    const n = line[0].length - 1,
      from = ahead(el, line, n, x, z, m.from)
    // The whole way round, faintly, so a turn can be seen coming.
    c.lineJoin = c.lineCap = "round"
    c.strokeStyle = "#17102d"
    c.globalAlpha = 0.42
    c.lineWidth = 5 / zoom
    c.beginPath()
    for (let i = 0; i < line.length; i += line.length > 200 ? 2 : 1)
      c.lineTo(line[i][0], line[i][n])
    c.stroke()
    c.globalAlpha = 1
    // And the next stretch of it, bright. No further, or a second lap is drawn
    // on top of the first and it points both ways at once.
    const far = (size * 1.6) / zoom
    for (const [w, ink] of [
      [9, "#17102d"],
      [5, "#ffd04a"],
    ] as const) {
      c.strokeStyle = ink
      c.lineWidth = w / zoom
      c.beginPath()
      c.moveTo(x, z)
      let gone = 0,
        px_ = x,
        pz_ = z
      for (let i = from; i < line.length && gone < far; i++) {
        const u = line[i][0],
          v = line[i][n]
        gone += hypot(u - px_, v - pz_)
        px_ = u
        pz_ = v
        c.lineTo(u, v)
      }
      c.stroke()
    }
  }
  c.restore()
  const ca = cos(yaw - PI),
    sa = sin(yaw - PI),
    on = (a: number, b: number): P2 => {
      const u = (a - x) * zoom,
        v = (b - z) * zoom
      return [half + u * ca - v * sa, low + u * sa + v * ca]
    }
  let count = 0
  const pois = m.pois ?? []
  for (let i = pois.length - 1; i >= 0 && count < 26; i--) {
    const p = pois[i]
    if (abs(p.at[0] - x) > reach || abs(p.at[1] - z) > reach) continue
    const [u, v] = on(p.at[0], p.at[1])
    if (u < 8 || v < 8 || u > size - 8 || v > size - 8) continue
    count++
    stampMark(c, p.kind, u, v, p.kind === "shop" || p.kind === "see" ? 9 : 13)
  }
  m.dots?.forEach((d) => {
    const [u, v] = on(d.x, d.z)
    c.fillStyle = "#17102d"
    c.fillRect(u - 5, v - 5, 10, 10)
    c.fillStyle = d.ink
    c.fillRect(u - 3, v - 3, 6, 6)
  })
  const blue = Math.floor(performance.now() / 200) % 2
  m.cops?.forEach((d, i) => {
    let [u, v] = on(d.x, d.z)
    u = max(8, min(size - 8, u))
    v = max(8, min(size - 8, v))
    c.fillStyle = "#fff6ec"
    c.fillRect(u - 7, v - 7, 14, 14)
    c.fillStyle = (blue + i) % 2 ? "#4a86ff" : "#ff3a4a"
    c.fillRect(u - 5, v - 5, 10, 10)
  })
  // Wherever they're headed stays on the edge when it's off the map.
  if (m.to) {
    let [u, v] = on(m.to[0], m.to[1])
    u = max(10, min(size - 10, u))
    v = max(10, min(size - 10, v))
    c.fillStyle = "#17102d"
    c.fillRect(u - 7, v - 7, 14, 14)
    c.fillStyle = "#ffd04a"
    c.fillRect(u - 5, v - 5, 10, 10)
    c.fillStyle = "#17102d"
    c.fillRect(u - 1, v - 3, 2, 4)
    c.fillRect(u - 1, v + 2, 2, 2)
  }
  c.save()
  c.translate(half, low)
  arrow(c, 0.95)
  c.restore()
  const n = [-sin(PI - yaw), -cos(PI - yaw)],
    r = half - 11
  c.fillStyle = "#17102d"
  c.fillRect(half + n[0] * r - 8, half + n[1] * r - 9, 16, 18)
  c.fillStyle = "#fff4e0"
  c.font = "14px " + getComputedStyle(el).fontFamily
  c.textAlign = "center"
  c.textBaseline = "middle"
  c.fillText("N", half + n[0] * r, half + n[1] * r)
  c.textAlign = "left"
}
