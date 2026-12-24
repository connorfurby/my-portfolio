// What is behind the houses: fences, sheds, gardens, a grill, whatever somebody
// left on the grass. And cars in the lots, which otherwise stand empty. Where
// they all go was worked out ahead of time. See scripts/yards.
import type { Kit } from "./avenue"
import { stalls, yards } from "./yardlist"
const { cos, sin, floor, max, min, PI } = Math
type V = [number, number, number]

const read = (s: string) => {
  const b = atob(s),
    v = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) v[i] = b.charCodeAt(i)
  return new Int16Array(v.buffer)
}
const CEDAR = [0xa5744e, 0x946548, 0xb58560, 0x8a6a56, 0x9a8a80],
  WHITE = 0xf0eaf0,
  IRON = 0x2f2c3c,
  LEAF = [0x2f5e34, 0x3a6c38, 0x2a5432],
  BLOOM = [0xe8566a, 0xffc94a, 0xf6f0f4, 0xb36be0, 0xff8a3c, 0xf08ac0],
  RED = 0xc5203a
// Paint as it comes out of the factory: mostly white, black and grey.
const PAINT = [
  0xe6e4ea, 0xd2d0d8, 0x2b2a34, 0x3a3a46, 0x8d8f9a, 0x6f7480, 0xb4b6c0,
  0x9c2432, 0x2d4a7c, 0x5a7fae, 0x3e5a48, 0xb8a488, 0xc5203a, 0xd98a34,
]

export function buildYards(k: Kit) {
  const { quad, height, LIFT, PLAIN, LIGHT } = k
  // Told apart by the shader, which would otherwise lay them in courses.
  let grain = 245 / 239
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    roof = rgb,
    kind = PLAIN,
    glow = 0,
  ) => {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h,
      go = (p: V, q: V, u: V, v: V, ink: number) =>
        quad(p, q, u, v, ink, kind, glow, 0, 0, grain)
    go([l, t, f], [r, t, f], [r, t, b], [l, t, b], roof)
    go([l, y, f], [r, y, f], [r, t, f], [l, t, f], rgb)
    go([r, y, b], [l, y, b], [l, t, b], [r, t, b], rgb)
    go([r, y, f], [r, y, b], [r, t, b], [r, t, f], rgb)
    go([l, y, b], [l, y, f], [l, t, f], [l, t, b], rgb)
  }
  // Dice of its own, so nothing built after it changes.
  let s = 237
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647,
    pick = <T>(a: T[]) => a[floor(rand() * a.length)],
    any = (a: number, b: number) => a + rand() * (b - a)

  const list = read(yards)
  for (let i = 0; i < list.length; i += 6) {
    const x = list[i] / 4,
      z = list[i + 1] / 4,
      t = list[i + 2] / 1000,
      wide = list[i + 3] / 5,
      deep = list[i + 4] / 10,
      sides = list[i + 5] & 3,
      c = cos(t),
      n = sin(t),
      y0 = height(x, z),
      L = -wide / 2,
      R = wide / 2
    s = 1 + ((i * 7919 + 101) % 2147483000)
    for (let j = 0; j < 4; j++) rand()
    // How far the ground is above or below the back step, in the kit's metres.
    const up = (u: number, v: number) =>
        (height(x + u * c - v * n, z + u * n + v * c) - y0) / LIFT,
      put = (
        u: number,
        v: number,
        y: number,
        w: number,
        h: number,
        d: number,
        rgb: number,
        top = rgb,
        kind = PLAIN,
        glow = 0,
      ) => box(u, up(u, v) + y, v, w, h, d, rgb, top, kind, glow)
    k.place(x, z, t, y0)

    // -------------------------------------------------------------- the fence
    const kind = floor(rand() * 10),
      wood = pick(CEDAR),
      gate = rand() < 0.5 ? L : R
    // Boards, pickets, chain link, a hedge, or nothing at all.
    const style = kind < 4 ? 0 : kind < 6 ? 1 : kind < 8 ? 2 : kind < 9 ? 3 : 4
    const run = (
      u0: number,
      v0: number,
      u1: number,
      v1: number,
      skip: boolean,
    ) => {
      const l = max(Math.abs(u1 - u0), Math.abs(v1 - v0)),
        along = u1 !== u0,
        m = max(1, Math.round(l / 2.3))
      for (let j = 0; j < m; j++) {
        // The first panel by the house is the gate, and it's open.
        if (skip && j === 0) continue
        const a = (j + 0.5) / m,
          u = u0 + (u1 - u0) * a,
          v = v0 + (v1 - v0) * a,
          w = l / m
        const bar = (y: number, h: number, thick: number, rgb: number) =>
          put(u, v, y, along ? w : thick, h, along ? thick : w, rgb)
        if (style === 0) {
          grain = 243 / 239
          bar(0.02, 1.32, 0.07, wood)
          grain = 245 / 239
          bar(1.3, 0.09, 0.15, CEDAR[4])
        } else if (style === 1) {
          bar(0.3, 0.09, 0.05, WHITE)
          bar(0.68, 0.09, 0.05, WHITE)
          for (let q = 0; q < 6; q++) {
            const o = ((q + 0.5) / 6 - 0.5) * w
            put(
              u + (along ? o : 0),
              v + (along ? 0 : o),
              0.04,
              along ? 0.13 : 0.04,
              0.88,
              along ? 0.04 : 0.13,
              WHITE,
            )
          }
        } else if (style === 2) {
          bar(0.95, 0.05, 0.05, 0x9a9aa8)
          bar(0.5, 0.025, 0.025, 0x8a8a98)
          bar(0.12, 0.025, 0.025, 0x8a8a98)
        } else if (style === 3) {
          bar(-0.05, any(1, 1.25), 0.75, pick(LEAF))
        }
        if (style < 3)
          put(
            u + (along ? w / 2 : 0),
            v + (along ? 0 : w / 2),
            -0.1,
            0.12,
            style === 0 ? 1.55 : 1.12,
            0.12,
            style === 0 ? CEDAR[4] : style === 1 ? WHITE : 0x8a8a98,
          )
      }
    }
    if (style < 4) {
      run(L, deep, R, deep, false)
      run(L, 0.4, L, deep, gate === L)
      run(R, 0.4, R, deep, gate === R)
    }

    // --------------------------------------------------------- the back step
    put(0, 0.75, 0, min(3, wide - 1), 0.12, 1.5, 0x9c9094, 0xa89c9e)
    // Then a few things from the list, each in its own part of the lawn.
    const part = max(1, floor(wide / 3.4)),
      far = deep - 1.5,
      jobs = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    for (let j = jobs.length - 1; j > 0; j--) {
      const q = floor(rand() * (j + 1))
      ;[jobs[j], jobs[q]] = [jobs[q], jobs[j]]
    }
    for (let j = 0; j < part; j++) {
      const u = L + ((j + 0.5) / part) * wide,
        v = far > 3 ? any(2.8, far) : far
      switch (jobs[j]) {
        case 0: {
          // A shed, up against the back.
          const ink = pick([0x8c3f3c, 0x7f8c98, 0x8a9478, 0xb0a8a4]),
            w = deep - 1.25
          put(u, w, 0, 2.2, 1.6, 1.8, ink)
          k.gable(
            u,
            up(u, w) + 1.6,
            w,
            2.5,
            0.65,
            2.1,
            0x4a3a3c,
            true,
            ink,
            0,
            0,
            244 / 239,
          )
          put(u, w - 0.92, 0, 0.9, 1.35, 0.04, WHITE)
          break
        }
        case 1:
          // Raised beds, with something in them.
          for (const q of [-0.75, 0.75]) {
            put(u + q, v, 0, 1.1, 0.28, 2, CEDAR[1], 0x4a3428)
            for (let r = 0; r < 4; r++)
              put(
                u + q,
                v - 0.7 + r * 0.46,
                0.28,
                0.7,
                any(0.15, 0.5),
                0.26,
                pick(LEAF),
              )
            put(u + q + 0.2, v + 0.3, 0.55, 0.16, 0.16, 0.16, RED)
          }
          break
        case 2: {
          // A kettle grill and the chair that goes with it.
          put(u, v, 0, 0.09, 0.55, 0.09, IRON)
          put(u, v, 0.5, 0.62, 0.34, 0.62, IRON, 0x3c3848)
          put(u, v, 0.84, 0.44, 0.12, 0.44, RED)
          put(u + 1.1, v, 0.32, 0.55, 0.07, 0.55, RED)
          put(u + 1.1, v + 0.27, 0.34, 0.55, 0.55, 0.06, RED)
          break
        }
        case 3:
          // A picnic table, and who knows how old it is.
          put(u, v, 0.55, 1.7, 0.07, 0.75, CEDAR[3])
          for (const q of [-0.65, 0.65]) {
            put(u, v + q, 0.3, 1.7, 0.06, 0.26, CEDAR[3])
            put(u + q, v, 0, 0.08, 0.56, 1.3, CEDAR[1])
          }
          break
        case 4:
          // A fire ring with four chairs pulled up.
          put(u, v, 0, 0.95, 0.24, 0.95, 0x8a8088, 0x2c2430)
          put(u, v, 0.2, 0.4, 0.1, 0.12, 0xff9a4a, 0xffc46a, LIGHT, 0.9)
          for (const [a, b] of [
            [1.25, 0],
            [-1.25, 0],
            [0, 1.15],
          ]) {
            const ink = pick([RED, WHITE, 0x3f6f8c, 0x4c8a42])
            put(u + a, v + b, 0.24, 0.55, 0.07, 0.55, ink)
            put(
              u + a * 1.2,
              v + b * 1.22,
              0.26,
              a ? 0.07 : 0.55,
              0.6,
              a ? 0.55 : 0.07,
              ink,
            )
          }
          break
        case 5:
          // A tree somebody planted when they moved in.
          put(u, v, -0.1, 0.24, 1.5, 0.24, 0x5a4034)
          put(u, v, 1.2, 1.9, 1.1, 1.9, pick(LEAF))
          put(u + 0.1, v - 0.1, 2.1, 1.25, 0.8, 1.25, pick(LEAF))
          break
        case 6:
          // A line of washing.
          for (const q of [-1.3, 1.3]) {
            put(u + q, v, 0, 0.08, 1.45, 0.08, WHITE)
            put(u + q, v, 1.4, 0.06, 0.06, 0.8, WHITE)
          }
          put(u, v, 1.42, 2.6, 0.02, 0.02, WHITE)
          for (let q = 0; q < 4; q++)
            put(
              u - 0.9 + q * 0.6,
              v,
              0.95,
              0.42,
              0.46,
              0.03,
              pick([RED, WHITE, 0x5a7fae, 0xffc94a]),
            )
          break
        case 7:
          // Cornhole, both ends of it.
          for (const q of [-1, 1]) {
            const w = min(1.6, (deep - 3) / 2) * q
            quad(
              [u + 0.3, up(u, v) + (q > 0 ? 0.08 : 0.34), v + w * 0.9 - 0.55],
              [u - 0.3, up(u, v) + (q > 0 ? 0.08 : 0.34), v + w * 0.9 - 0.55],
              [u - 0.3, up(u, v) + (q > 0 ? 0.34 : 0.08), v + w * 0.9 + 0.55],
              [u + 0.3, up(u, v) + (q > 0 ? 0.34 : 0.08), v + w * 0.9 + 0.55],
              q > 0 ? RED : WHITE,
            )
          }
          break
        default:
          // A kayak on two sawhorses, waiting for May.
          for (const q of [-0.9, 0.9]) put(u + q, v, 0, 0.1, 0.5, 0.8, CEDAR[1])
          put(
            u,
            v,
            0.5,
            2.7,
            0.26,
            0.56,
            pick([0xffc23a, 0xe8566a, 0x4a9a8c]),
            0x2c2a38,
          )
          put(u, v, 0.56, 3.2, 0.14, 0.24, pick([0xffc23a, 0xe8566a]))
      }
    }
    // Flowers along the wall either side of the step.
    for (const q of [-1, 1]) {
      const a = min(3, wide - 1) / 2 + 0.3,
        b = wide / 2 - 0.5
      if (b - a < 0.8) continue
      put((q * (a + b)) / 2, 0.45, 0, b - a, 0.12, 0.5, 0x4a3428)
      for (let u = a + 0.2; u < b; u += 0.45)
        put(
          q * u,
          0.45,
          0.1,
          0.3,
          any(0.2, 0.42),
          0.34,
          pick(LEAF),
          pick(BLOOM),
        )
    }
    // The bins, down whichever side of the house has room: trash and recycling.
    if (sides) {
      const half = (list[i + 5] >> 2) / 10,
        q = sides & 1 ? -1 : 1,
        u = q * (half + 0.55)
      if (Math.abs(u) < wide / 2 + 3)
        for (const [r, ink, lid] of [
          [0, 0x3c5a48, 0x2f4a3a],
          [1, 0x3f5a7c, 0x2f4866],
        ]) {
          put(u, -1.6 - r * 0.8, 0.04, 0.6, 0.86, 0.6, ink)
          put(u, -1.6 - r * 0.8, 0.9, 0.66, 0.08, 0.68, lid)
        }
    }
  }

  // ------------------------------------------------------------------- lots
  const cars = read(stalls)
  for (let i = 0; i < cars.length; i += 2) {
    s = 1 + ((i * 6271 + 77) % 2147483000)
    for (let j = 0; j < 4; j++) rand()
    const q = cars[i + 1] & 1,
      x = (cars[i] + 0.5) * 2.8 + any(-0.12, 0.12),
      z = ((cars[i + 1] >> 1) + 0.5) * 17 + (q ? 5.7 : -5.7) + any(-0.3, 0.3)
    // Nose in, nearly always.
    k.place(
      x,
      z,
      (q ? PI / 2 : -PI / 2) + (rand() < 0.12 ? PI : 0) + any(-0.03, 0.03),
      height(x, z) + 0.1,
    )
    const ink = pick(PAINT),
      kind = rand(),
      glass = 0x1c2230,
      // Sedan, crossover, pickup, van.
      [l, high, cab, at, roof] =
        kind < 0.42
          ? [4.4, 0.62, 2.1, -0.15, 0.48]
          : kind < 0.8
            ? [4.4, 0.72, 2.7, -0.45, 0.56]
            : kind < 0.92
              ? [5, 0.74, 1.7, 0.35, 0.56]
              : [4.7, 0.82, 3.4, -0.4, 0.62]
    box(0, 0.22, 0, l, high, 1.76, ink)
    box(at, 0.22 + high, 0, cab, roof, 1.56, glass, ink)
    box(at, 0.2 + high + roof, 0, cab - 0.25, 0.06, 1.5, ink)
    if (kind >= 0.8 && kind < 0.92)
      box(-1.55, 0.24 + high, 0, 1.6, 0.02, 1.4, 0x24222e)
    for (const a of [-l * 0.31, l * 0.31])
      for (const b of [-0.8, 0.8]) box(a, 0, b, 0.6, 0.5, 0.2, 0x1c1a26)
    for (const b of [-0.6, 0.6]) {
      box(l / 2, 0.55, b, 0.05, 0.16, 0.36, 0xf6f0dc)
      box(-l / 2, 0.55, b, 0.05, 0.16, 0.36, 0xb8283a)
    }
  }
  k.reset()
}
