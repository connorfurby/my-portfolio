import { paint, stampMark, type Poi } from "./atlas"
import { arrow } from "./CityMap"

// The little map in the corner. It turns so that ahead is always up.
const { cos, sin, min, max, abs, PI, round } = Math
type P2 = [number, number]
const later = () => {}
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
  const { x, z, yaw, zoom, line, from = 0 } = m,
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
    const n = line[0].length - 1
    c.lineJoin = "round"
    for (const [w, ink] of [
      [9, "#17102d"],
      [5, "#ffd04a"],
    ] as const) {
      c.strokeStyle = ink
      c.lineWidth = w / zoom
      c.beginPath()
      c.moveTo(x, z)
      for (let i = from; i < line.length; i += 2)
        c.lineTo(line[i][0], line[i][n])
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
