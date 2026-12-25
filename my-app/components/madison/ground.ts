// The lie of the land, on its own so anything can ask without loading the city.
import { LAND, land } from "./land"
const { exp, hypot, abs, min, max, floor } = Math
// Heights are stretched a little so hills and roofs read at a small size.
export const LIFT = 1.3
const smooth = (a: number, b: number, v: number) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// The survey, smoothed over the nine posts around a spot so nothing creases.
const posts = (() => {
  const raw = atob(land),
    out = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i) / 4 - 1
  return out
})()
// Metres above Lake Mendota.
export function survey(x: number, z: number) {
  const u = min(LAND.wide - 2.01, max(1, (x - LAND.x0) / LAND.step)),
    v = min(LAND.deep - 2.01, max(1, (z - LAND.z0) / LAND.step)),
    i = floor(u + 0.5),
    j = floor(v + 0.5),
    a = u - i,
    b = v - j,
    p = 0.5 * (0.5 - a) * (0.5 - a),
    q = 0.75 - a * a,
    r = 0.5 * (0.5 + a) * (0.5 + a),
    row = (k: number) => {
      const n = k * LAND.wide + i
      return posts[n - 1] * p + posts[n] * q + posts[n + 1] * r
    }
  return (
    row(j - 1) * 0.5 * (0.5 - b) * (0.5 - b) +
    row(j) * (0.75 - b * b) +
    row(j + 1) * 0.5 * (0.5 + b) * (0.5 + b)
  )
}
// Campus, from Park Street to the creek and Camp Randall, is modelled by hand on
// ground that is level where its streets are. Everywhere else is the survey.
// So is everything behind Bascom Hall: Charter Street runs in a valley there,
// with Observatory Hill on the far side.
const byHand = (x: number, z: number) =>
  (1 -
    smooth(-1655, -1700, x) *
      smooth(-2335, -2280, x) *
      (1 - smooth(100, 145, z))) *
  smooth(-1000, -1120, x) *
  smooth(-3080, -2960, x) *
  // South of University Avenue only the strip round the stadium is, and it runs
  // on without a break: Breese Terrace and Monroe Street cross the join.
  max(
    1 - smooth(330, 400, z),
    smooth(230, 170, abs(x + 2330)) * (1 - smooth(700, 760, z)),
  )
const sculpted = (x: number, z: number) =>
  24 * exp(-((hypot(x, z) / 430) ** 2)) +
  // The survey has the top of Bascom Hill thirty-one metres above the lake.
  26 *
    smooth(-1300, -1590, x) *
    (1 - smooth(-1760, -2010, x)) *
    // The slope is done before University Avenue, which runs level.
    (1 - smooth(95, z > -55 ? 184 : 210, abs(z + 55))) +
  30 * exp(-(((x + 2000) / 190) ** 2) - ((z + 160) / 90) ** 2) +
  26 * exp(-(((x + 2790) / 300) ** 2) - ((z - 420) / 300) ** 2) +
  7 * exp(-(((x + 170) / 260) ** 2) - ((z + 560) / 200) ** 2)
// Height over Library Mall, which is where the hand-made ground is zero.
const MALL = 4.2
// The hills alone, without the shoreline. The camera routes use this too.
export function rise(x: number, z: number) {
  const k = byHand(x, z)
  if (k >= 1) return sculpted(x, z)
  const real = max(-3.4, survey(x, z) - MALL)
  return k <= 0 ? real : real + (sculpted(x, z) - real) * k
}
// World height of the ground, away from the shore.
export const floorAt = (x: number, z: number) => (8.2 + rise(x, z)) * LIFT
