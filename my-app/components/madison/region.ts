// Everything past the edge of the detailed map, out to the horizon: Lake
// Monona's far shore, Middleton, the east side and the farms beyond. Water,
// built-up land and woods were traced from OpenStreetMap at about 65 metres to
// a pixel (public/map/region.png: red water, green towns, blue woods). Heights,
// houses and field lines are made up.
import { LIFT, MAP, type MapData } from "./campus"
const { floor, min, max, hypot, sin, cos } = Math

// Half the width of the square it covers, centred on the Capitol.
export const REACH = 12800
const smooth = (a: number, b: number, v: number) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// How far outside the detailed map a spot is.
const beyond = (x: number, z: number) =>
  hypot(
    max(MAP.x0 - x, 0, x - MAP.x0 - MAP.w),
    max(MAP.z0 - z, 0, z - MAP.z0 - MAP.d),
  )
const roll = (x: number, z: number) =>
  0.5 +
  0.26 * sin(x * 0.00151 + 1.3) * cos(z * 0.00127) +
  0.16 * sin(x * 0.0039 - z * 0.0031) +
  0.08 * sin(z * 0.0083 + x * 0.0061)

// Left clear for places that are built for themselves. See outdoors.ts.
const CLEAR = [
    [-2130, 1800, 90],
    [-3431, 3780, 110],
  ],
  clear = (x: number, z: number) =>
    CLEAR.some(([u, v, r]) => hypot(x - u, z - v) < r)

export function buildRegion({ pixels, w, h }: MapData) {
  const at = (x: number, z: number, c: number) => {
    const u = min(w - 1.01, max(0, ((x + REACH) / (2 * REACH)) * w - 0.5)),
      v = min(h - 1.01, max(0, ((z + REACH) / (2 * REACH)) * h - 0.5)),
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      p = (i: number, j: number) => pixels[(j * w + i) * 4 + c]
    return (
      ((p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) +
        (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b) /
      255
    )
  }
  const height = (x: number, z: number) => {
    const far = beyond(x, z)
    return (
      1.5 +
      9.1 * (1 - smooth(0.12, 0.5, at(x, z, 0))) +
      // The Driftless hills start west of town.
      roll(x, z) * smooth(200, 2600, far) * (x < -4500 ? 62 : 30)
    )
  }
  // Ground, finer near town.
  const lines = (lo: number, hi: number) => {
    const list: number[] = []
    for (let v = -REACH; v <= REACH;) {
      list.push(v)
      const near = v > lo - 1500 && v < hi + 1500
      v += near ? 100 : 200
    }
    return list
  }
  const xs = lines(MAP.x0, MAP.x0 + MAP.w),
    zs = lines(MAP.z0, MAP.z0 + MAP.d),
    nx = xs.length,
    ground = new Float32Array(nx * zs.length * 3),
    faces: number[] = []
  zs.forEach((z, j) =>
    xs.forEach((x, i) => ground.set([x, height(x, z), z], (j * nx + i) * 3)),
  )
  const inside = (x: number, z: number) =>
    x > MAP.x0 && x < MAP.x0 + MAP.w && z > MAP.z0 && z < MAP.z0 + MAP.d
  for (let j = 0; j < zs.length - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      if (inside(xs[i], zs[j]) && inside(xs[i + 1], zs[j + 1])) continue
      const mx = (xs[i] + xs[i + 1]) / 2,
        mz = (zs[j] + zs[j + 1]) / 2
      if (at(mx, mz, 0) > 0.98) continue
      const a = j * nx + i,
        c = a + nx
      faces.push(a, c, a + 1, a + 1, c, c + 1)
    }
  // Houses and blocks where people live, thinning out with distance.
  let s = 4391
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
  const position: number[] = [],
    normal: number[] = [],
    tint: number[] = [],
    uv: number[] = [],
    fx: number[] = [],
    index: number[] = [],
    trees: number[] = []
  const inks = [0x211b40, 0x2a2153, 0x3a2859, 0x412c4c, 0x282046, 0x523456]
  const quad = (
    pts: number[][],
    n: number[],
    rgb: number,
    kind: number,
    long: number,
    tall: number,
    seed: number,
  ) => {
    const k = position.length / 3
    pts.forEach((p, i) => {
      position.push(...p)
      normal.push(...n)
      tint.push(((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255)
      tint.push((rgb & 255) / 255, 0)
      uv.push(i === 1 || i === 2 ? long : 0, i > 1 ? tall : 0)
      fx.push(kind, seed)
    })
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const block = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn: number,
  ) => {
    const y = height(x, z) - 1.5,
      c = cos(turn),
      t = sin(turn),
      seed = rand() * 255,
      rgb = inks[floor(rand() * inks.length)],
      H = h * LIFT + 1.5,
      p = (u: number, v: number, q: number) => [
        x + u * c - v * t,
        y + q,
        z + u * t + v * c,
      ],
      a = w / 2,
      b = d / 2
    if (clear(x, z)) return
    quad(
      [p(-a, b, H), p(a, b, H), p(a, -b, H), p(-a, -b, H)],
      [0, 1, 0],
      rgb,
      0,
      0,
      0,
      seed,
    )
    for (const [u0, v0, u1, v1, l] of [
      [-a, b, a, b, w],
      [a, -b, -a, -b, w],
      [a, b, a, -b, d],
      [-a, -b, -a, b, d],
    ]) {
      const nu = (v1 - v0) / l,
        nv = -(u1 - u0) / l
      quad(
        [p(u0, v0, 0), p(u1, v1, 0), p(u1, v1, H), p(u0, v0, H)],
        [-(nu * c - nv * t), 0, -(nu * t + nv * c)],
        rgb,
        1,
        l,
        H / LIFT,
        seed,
      )
    }
  }
  for (let i = 0; i < 26000; i++) {
    const a = rand() * Math.PI * 2,
      r = 1200 + rand() ** 1.5 * 8200,
      x = -950 + cos(a) * r,
      z = -350 + sin(a) * r
    if (beyond(x, z) < 26 || at(x, z, 0) > 0.06) continue
    const town = at(x, z, 1),
      woods = at(x, z, 2)
    if (trees.length < 2600 * 5 && rand() < 0.22 + woods * 0.7) {
      const pine = rand() < 0.3,
        tall = 13 + rand() * 9,
        kind = pine ? floor(rand() * 3) : 3 + floor(rand() * 4)
      if (clear(x, z)) continue
      trees.push(x, height(x, z) - 0.4, z, tall, kind)
    } else if (rand() < town * 1.1 && position.length < 3400 * 60) {
      // Streets run with the compass out here.
      const big = rand()
      if (big > 0.985) block(x, z, 26, 26 + rand() * 24, 22, 0)
      else if (big > 0.86)
        block(x, z, 34 + rand() * 50, 8 + rand() * 7, 22 + rand() * 20, 0)
      else block(x, z, 10 + rand() * 7, 5 + rand() * 4, 9 + rand() * 4, 0)
    }
  }
  return {
    ground,
    faces: new Uint32Array(faces),
    houses: {
      position: new Float32Array(position),
      normal: new Float32Array(normal),
      tint: new Float32Array(tint),
      uv: new Float32Array(uv),
      fx: new Float32Array(fx),
      index: new Uint32Array(index),
    },
    trees: new Float32Array(trees),
  }
}
