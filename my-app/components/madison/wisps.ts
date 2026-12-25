import type { Swarm } from "./engine"

// Small things over the grass: butterflies in the day, fireflies once it's dark.
// Each keeps to its own few square metres, so walking away and back finds the
// same ones.
const { floor, sin, cos, abs, max, min } = Math
const CELL = 7,
  AROUND = 4,
  dyes = [0xffa03a, 0xfff6e4, 0x8fb8ff, 0xffd04a, 0xf58cb0]
type Home = { x: number; y: number; z: number; r: number; s: number }
const mix = (i: number, j: number, k: number) => {
  let h =
    Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export function wisps(
  dots: Swarm,
  grass: (x: number, z: number) => number | null,
) {
  let homes: Home[] = [],
    ci = 1e9,
    cj = 0
  return (
    time: number,
    x: number,
    y: number,
    z: number,
    // How dark it is, and how much of a summer's day.
    dark: number,
    day: number,
  ) => {
    if (dark < 0.3 && day < 0.3) return dots.draw(0)
    const i = floor(x / CELL),
      j = floor(z / CELL)
    if (i !== ci || j !== cj) {
      ci = i
      cj = j
      homes = []
      for (let a = -AROUND; a <= AROUND; a++)
        for (let b = -AROUND; b <= AROUND; b++)
          for (let k = 0; k < 2; k++) {
            const u = (i + a + mix(i + a, j + b, k)) * CELL,
              v = (j + b + mix(i + a, j + b, k + 5)) * CELL,
              g = grass(u, v)
            if (g !== null)
              homes.push({
                x: u,
                y: g,
                z: v,
                r: mix(i + a, j + b, k + 9),
                s: mix(i + a, j + b, k + 13),
              })
          }
    }
    let n = 0
    for (const h of homes) {
      const t = time * (0.5 + h.s * 0.5) + h.r * 40,
        u = h.x + sin(t * 0.7) * 1.7 + sin(t * 1.9 + h.s * 9) * 0.5,
        v = h.z + cos(t * 0.6 + h.s * 5) * 1.7 + cos(t * 2.3) * 0.4,
        up = 0.7 + h.s * 1.1 + sin(t * 1.3) * 0.35
      if (abs(u - x) < 0.8 && abs(v - z) < 0.8 && abs(h.y - y) < 2) continue
      if (dark > 0.3) {
        // A slow pulse: up quickly, out gently, and then nothing for a while.
        const p = (time * 0.32 + h.r * 7) % 1,
          lit = p < 0.08 ? p / 0.08 : max(0, 1 - (p - 0.08) / 0.4)
        if (lit < 0.05 || h.s < 0.12) continue
        dots.set(n++, u, h.y + up, v, 0.05 + 0.045 * lit, 0xe8ff7a, 1)
        if (lit > 0.6) dots.set(n++, u, h.y + up, v, 0.045, 0xffffff, 1)
      } else {
        if (h.r > 0.3) continue
        const c = dyes[floor(h.s * 5)],
          way = Math.atan2(cos(t * 0.7), -sin(t * 0.6 + h.s * 5)),
          flap = abs(sin(time * 13 + h.r * 30)),
          w = 0.03 + 0.07 * (1 - flap),
          lift = flap * 0.08
        for (const s of [-1, 1]) {
          dots.set(
            n++,
            u + cos(way) * s * w,
            h.y + up + lift,
            v - sin(way) * s * w,
            0.085,
            c,
            0.35,
          )
          dots.set(
            n++,
            u + cos(way) * s * w * 0.8 - sin(way) * 0.05,
            h.y + up + lift * 0.7,
            v - sin(way) * s * w * 0.8 - cos(way) * 0.05,
            0.055,
            c,
            0.2,
          )
        }
        dots.set(n++, u, h.y + up, v, 0.04, 0x2a2440, 0)
      }
    }
    dots.draw(min(n, 400))
  }
}
