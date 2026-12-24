import type { Engine } from "./engine"
import type { Tops } from "./tops"

// Keeps a camera out of the scenery. Give it where the camera would like to be
// and what it is following: it comes back with the nearest place that is outside
// every building and can still see what it is meant to, by going over the top or
// by coming in closer, whichever moves it less.
const { max, min, hypot, exp, cos, sin } = Math
type V3 = [number, number, number]
// How fat the camera is. Its corners must stay out of the walls as well.
const WIDE = 0.9
export function guard(engine: Engine) {
  let lift = 0,
    near = 1
  const base = (x: number, z: number) => max(0, engine.height(x, z)),
    // How high something stands at a point, or how high the ground is.
    roof = (tops: Tops | null, x: number, z: number, f: number) => {
      const h = tops?.tall(x, z) ?? 0
      return base(x, z) + (h > 1.4 ? h + 0.5 : 0.1 + f * 0.6)
    },
    shut = (tops: Tops | null, [x, y, z]: V3) =>
      [0, 1, 2, 3, 4].some((i) => {
        const u = i ? cos(i * 1.571) * WIDE : 0,
          v = i ? sin(i * 1.571) * WIDE : 0
        return y < roof(tops, x + u, z + v, 0.5)
      }),
    // How much of the way from the subject to the eye is clear, 0 to 1.
    clear = (tops: Tops | null, to: V3, eye: V3) => {
      const dx = eye[0] - to[0],
        dy = eye[1] - to[1],
        dz = eye[2] - to[2],
        flat = hypot(dx, dz),
        long = hypot(flat, dy),
        n = max(3, Math.ceil(long / 1.2)),
        sx = flat > 0.1 ? (-dz / flat) * WIDE : WIDE,
        sz = flat > 0.1 ? (dx / flat) * WIDE : 0
      for (let i = 1; i <= n; i++) {
        const f = i / n
        // The first step or two are the thing itself.
        if (f * long < 1.6) continue
        const x = to[0] + dx * f,
          y = to[1] + dy * f - 0.3,
          z = to[2] + dz * f
        if (
          y < roof(tops, x, z, f) ||
          y < roof(tops, x + sx * f, z + sz * f, f) ||
          y < roof(tops, x - sx * f, z - sz * f, f)
        )
          return max(0, (i - 1.2) / n)
      }
      return 1
    }
  return (dt: number, tops: Tops | null, eye: V3, subject: V3): V3 => {
    const to: V3 = [
      subject[0],
      max(subject[1], base(subject[0], subject[2]) + 1.2),
      subject[2],
    ]
    const long = hypot(eye[0] - to[0], eye[1] - to[1], eye[2] - to[2])
    if (long < 2.5) return eye
    const put = (up: number, k: number): V3 => [
      to[0] + (eye[0] - to[0]) * k,
      to[1] + (eye[1] + up - to[1]) * k,
      to[2] + (eye[2] - to[2]) * k,
    ]
    // The cheapest way out: a little higher, a little closer, or some of both.
    let best = 1e9,
      goal: [number, number] = [0, 1]
    for (let up = 0; up <= 24 && up < best; up += up < 6 ? 1.5 : 3) {
      const k = clear(tops, to, put(up, 1)),
        cost = up + (1 - k) * long * 1.25 + (k * long < 5 ? 14 : 0)
      if (cost < best) {
        best = cost
        goal = [up, max(0.12, k)]
      }
    }
    const [up, k] = goal
    lift += (up - lift) * (1 - exp(-dt * (up > lift ? 7 : 1.3)))
    near += (k - near) * (1 - exp(-dt * (k < near ? 9 : 1.3)))
    let at = put(lift, near)
    // A corner in the way for a moment is hurried past. Being inside something
    // can't wait at all.
    if (clear(tops, to, at) < 1) {
      const q = 1 - exp(-dt * 16)
      lift += max(0, up - lift) * q
      near += min(0, k - near) * q
      at = put(lift, near)
      // The smallest step that gets it back outside.
      for (let i = 1; i < 50 && shut(tops, at); i++) {
        const over = put(lift + i * 0.35, near),
          closer = put(lift, max(0.1, near - i * 0.025))
        if (!shut(tops, over)) {
          lift += i * 0.35
          at = over
        } else if (!shut(tops, closer)) {
          near = max(0.1, near - i * 0.025)
          at = closer
        }
      }
    }
    return at
  }
}
