// The lie of the land, on its own so anything can ask without loading the city.
const { exp, hypot, abs, min, max } = Math
// Heights are stretched a little so hills and roofs read at a small size.
export const LIFT = 1.3
const smooth = (a: number, b: number, v: number) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// The hills alone, without the shoreline. The camera routes use this too.
export const rise = (x: number, z: number) =>
  24 * exp(-((hypot(x, z) / 430) ** 2)) +
  28 *
    smooth(-1385, -1590, x) *
    (1 - smooth(-1760, -2010, x)) *
    // The slope is done before University Avenue, which runs level.
    (1 - smooth(95, z > -55 ? 184 : 210, abs(z + 55))) +
  30 * exp(-(((x + 2000) / 190) ** 2) - ((z + 160) / 90) ** 2) +
  26 * exp(-(((x + 2790) / 300) ** 2) - ((z - 420) / 300) ** 2) +
  7 * exp(-(((x + 170) / 260) ** 2) - ((z + 560) / 200) ** 2)
// World height of the ground, away from the shore.
export const floorAt = (x: number, z: number) => (8.2 + rise(x, z)) * LIFT
