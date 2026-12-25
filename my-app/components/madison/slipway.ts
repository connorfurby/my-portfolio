import type { Ground } from "./walk"

// Getting from the shore onto the water, and off it again. Anything that floats
// uses these, whoever is building it.
const { sin, cos, hypot, PI, max, min } = Math
type Height = (x: number, z: number) => number
// How high the bottom is for a hull: the smooth hill or the drawn one, whichever
// comes up first, so nothing sails through a bank it can see.
export const bed =
  (engine: { height: Height; foot: Height }): Height =>
  (x, z) => {
    const drawn = engine.foot(x, z)
    // Out on the open lake that one only ever says "about the surface".
    return drawn > 0.4 ? max(drawn, engine.height(x, z)) : engine.height(x, z)
  }
export type Berth = { x: number; z: number; yaw: number; far: number }
// The two lakes as far as they are drawn.
export const inLake = (x: number, z: number) =>
  x > -3450 && x < 1560 && z > -1740 && z < 1000
// Deep enough to float in, and not under a pier.
export const floats = (
  height: Height,
  map: Ground | null,
  x: number,
  z: number,
) =>
  inLake(x, z) &&
  height(x, z) < -0.25 &&
  (!map || map.low(x, z) === null || map.low(x, z)! < 0.2)
// A box that size, afloat all the way round.
export const afloat = (
  height: Height,
  map: Ground | null,
  x: number,
  z: number,
  yaw: number,
  long: number,
  wide: number,
) => {
  const n = Math.ceil(long / 0.6)
  for (let i = -n; i <= n; i++)
    for (const q of [-1, 0, 1]) {
      const f = i / n
      if (
        !floats(
          height,
          map,
          x + sin(yaw) * long * f + cos(yaw) * wide * q,
          z + cos(yaw) * long * f - sin(yaw) * wide * q,
        )
      )
        return false
    }
  return true
}
// The nearest water to somewhere on the bank with room for a boat, pointing out
// from the shore. Null when there isn't any within reach.
export function launch(
  height: Height,
  map: Ground | null,
  x: number,
  z: number,
  long: number,
  wide: number,
  reach = 26,
  // Which way to point when it's open water all round.
  way = 0,
): Berth | null {
  for (let r = 0; r <= reach; r += 1.5)
    for (let i = 0, n = max(1, Math.round(r * 3)); i < n; i++) {
      const a = (i / n) * PI * 2,
        u = x + cos(a) * r,
        v = z + sin(a) * r
      if (!floats(height, map, u, v)) continue
      // Whichever way the bottom falls off is out.
      const e = 7,
        gx = height(u + e, v) - height(u - e, v),
        gz = height(u, v + e) - height(u, v - e),
        out =
          hypot(gx, gz) > 0.02
            ? Math.atan2(-gx, -gz)
            : r
              ? Math.atan2(u - x, v - z)
              : way
      for (const t of [0, 0.5, -0.5, 1, -1, 1.57, -1.57]) {
        const yaw = out + t,
          // Pushed off far enough to be all the way in.
          px = u + sin(yaw) * long * 0.9,
          pz = v + cos(yaw) * long * 0.9
        if (
          afloat(height, map, px, pz, yaw, long, wide) &&
          // And a clear way out from there.
          [4, 9, 15].every((d) =>
            afloat(
              height,
              map,
              px + sin(yaw) * d,
              pz + cos(yaw) * d,
              yaw,
              long,
              wide,
            ),
          )
        )
          return { x: px, z: pz, yaw, far: r }
      }
    }
  return null
}
// The nearest place to step ashore, piers included: x, z and how far off it is.
export function ashore(
  height: Height,
  map: Ground,
  x: number,
  z: number,
  reach = 14,
): Berth | null {
  for (let r = 0; r <= reach; r += r < 20 ? 1 : 4)
    for (let i = 0, n = max(8, min(64, Math.round(r * 5))); i < n; i++) {
      const a = (i / n) * PI * 2,
        u = x + cos(a) * r,
        v = z + sin(a) * r,
        low = map.low(u, v)
      if (low === null || low < 0.2) continue
      // Another step the same way has to be there too.
      const next = map.low(u + cos(a) * 1.2, v + sin(a) * 1.2)
      if (next === null || next < 0.2) continue
      return { x: u + cos(a) * 0.8, z: v + sin(a) * 0.8, yaw: a, far: r }
    }
  return null
}
