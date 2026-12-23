// The small things that make the big landmarks feel stood next to: the street
// side of Memorial Union, the porches of Union South, the Capitol's grounds, the
// farmers' market round the square, and the Kohl Center's front yard. From
// photos. Positions are metres from the Capitol, x east and z south.
import type { Kit } from "./avenue"
const { sin, cos, PI, abs, floor, max } = Math

const SAND = 0xb08a6c,
  PALE = 0xcdb094,
  STONE = 0xa88468,
  SHADE = 0x7f6252,
  GREEN = 0x2f6a5a,
  INK = 0x2a2440,
  IRON = 0x34304a,
  GLASS = 0x46587e,
  RED = 0xc5203a,
  CREAM = 0xf2e2cc,
  LEAF = 0x3f7a44,
  BRONZE = 0x5a7a68
export function buildDetails(k: Kit) {
  const { PLAIN, LIGHT, LIFT, rand, height } = k
  // Squeezes a whole front to fit between the ground and an existing roof.
  let S = 1
  const box: Kit["box"] = (x, y, z, w, h, d, ...rest) =>
      k.box(x, y * S, z, w, h * S, d, ...rest),
    ring: Kit["ring"] = (x, y, z, r, R, h, ...rest) =>
      k.ring(x, y * S, z, r, R, h * S, ...rest),
    arch: Kit["arch"] = (x, y, z, w, h, ...rest) =>
      k.arch(x, y * S, z, w, h * S, ...rest),
    hip: Kit["hip"] = (x, y, z, w, h, d, ...rest) =>
      k.hip(x, y * S, z, w, h * S, d, ...rest)
  const pick = <T>(a: T[]) => a[floor(rand() * a.length)]
  const up = (x: number, z: number) => height(x, z) / LIFT
  const lit = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = 0xffe5aa,
    g = 0.95,
  ) => box(x, y, z, w, h, d, c, c, LIGHT, g)
  // ---------------------------------------------------------- shared pieces
  // An iron post with a glass lantern on it.
  const lantern = (x: number, y: number, z: number, tall = 4.2) => {
    box(x, y, z, 0.6, 0.4, 0.6, IRON)
    box(x, y + 0.4, z, 0.22, tall, 0.22, IRON)
    box(x, y + tall + 0.4, z, 0.7, 0.14, 0.7, IRON)
    lit(x, y + tall + 0.54, z, 0.5, 0.8, 0.5)
    box(x, y + tall + 1.34, z, 0.74, 0.16, 0.74, IRON)
    box(x, y + tall + 1.5, z, 0.24, 0.24, 0.24, IRON)
  }
  // Stone rail: a bottom, a top, and turned posts between.
  const rail = (
    x: number,
    y: number,
    z: number,
    w: number,
    along: boolean,
    c = PALE,
  ) => {
    const bar = (u: number, v: number, l: number, h: number, t: number) =>
      along
        ? box(x + u, y + v, z, l, h, t, c, c, PLAIN, 0.3)
        : box(x, y + v, z + u, t, h, l, c, c, PLAIN, 0.3)
    bar(0, 0, w, 0.16, 0.5)
    bar(0, 0.94, w, 0.18, 0.54)
    const n = max(1, Math.round(w / 0.62))
    for (let i = 0; i < n; i++)
      bar(-w / 2 + ((i + 0.5) * w) / n, 0.16, 0.26, 0.78, 0.26)
    const m = max(1, Math.round(w / 4.4))
    for (let i = 0; i <= m; i++) bar(-w / 2 + (i * w) / m, 0, 0.56, 1.26, 0.62)
  }
  // A sash window in its frame, on a wall that faces +z.
  const sash = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    glow = rand() < 0.45,
  ) => {
    box(x, y - 0.2, z, w + 0.5, h + 0.4, 0.16, CREAM, CREAM, PLAIN, 0.35)
    box(
      x,
      y,
      z + 0.1,
      w,
      h,
      0.12,
      glow ? 0xffdfa8 : GLASS,
      glow ? 0xffdfa8 : GLASS,
      LIGHT,
      glow ? 0.8 : 0.22,
    )
    box(x, y + h * 0.48, z + 0.18, w, 0.12, 0.1, CREAM)
    box(x, y, z + 0.18, 0.1, h, 0.1, CREAM)
    box(x, y - 0.42, z + 0.16, w + 0.8, 0.24, 0.5, PALE, PALE, PLAIN, 0.4)
  }
  const flag = (x: number, y: number, z: number, tall: number) => {
    box(x, y, z, 1.4, 0.4, 1.4, STONE, PALE)
    box(x, y + 0.4, z, 0.2, tall, 0.2, 0xe4e0ee)
    lit(x, y + tall + 0.4, z, 0.4, 0.4, 0.4, 0xffd04a, 0.8)
    for (let i = 0; i < 7; i++)
      box(
        x + 1.85,
        y + tall - 2.2 + i * 0.3,
        z,
        3.4,
        0.3,
        0.08,
        i % 2 ? 0xf6f0f4 : RED,
        undefined,
        PLAIN,
        0.4,
      )
    box(x + 0.85, y + tall - 1.3, z, 1.42, 1.2, 0.14, 0x2c3f86, 0x2c3f86)
    for (let i = 0; i < 6; i++)
      lit(
        x + 0.4 + (i % 3) * 0.44,
        y + tall - 1.06 + floor(i / 3) * 0.5,
        z,
        0.12,
        0.12,
        0.18,
        0xffffff,
        0.6,
      )
  }
  const blooms = [0xd8344a, 0xf07a9a, 0xffb43c, 0xf6e6f0, 0xc84a8a]
  // A bed of something in flower.
  const bed = (x: number, y: number, z: number, w: number, d: number) => {
    box(x, y, z, w, 0.32, d, 0x5a4034, LEAF)
    const n = Math.round((w * d) / 1.1)
    for (let i = 0; i < n; i++) {
      const u = x + (rand() - 0.5) * (w - 0.5),
        v = z + (rand() - 0.5) * (d - 0.3),
        h = 0.25 + rand() * 0.4
      box(u, y + 0.3, v, 0.36, h, 0.36, rand() < 0.5 ? LEAF : 0x5a9a50)
      if (rand() < 0.75)
        box(
          u,
          y + 0.3 + h,
          v,
          0.3,
          0.24,
          0.3,
          pick(blooms),
          undefined,
          PLAIN,
          0.5,
        )
    }
  }
  const hedge = (x: number, y: number, z: number, w: number, d: number) => {
    const long = max(w, d),
      n = max(1, Math.round(long / 1.5))
    for (let i = 0; i < n; i++) {
      const t = -0.5 + (i + 0.5) / n
      box(
        x + (w > d ? t * w : 0),
        y,
        z + (w > d ? 0 : t * d),
        w > d ? w / n + 0.05 : w,
        1 + rand() * 0.35,
        w > d ? d : d / n + 0.05,
        pick([LEAF, 0x35693c, 0x4a8a4a]),
        pick([0x5a9a50, 0x4a8a4a]),
      )
    }
  }
  // Slats on iron legs, facing +z.
  const bench = (x: number, y: number, z: number, turn = false) => {
    const b = (
      u: number,
      v: number,
      w: number,
      l: number,
      h: number,
      d: number,
      c: number,
    ) =>
      turn
        ? box(x + w, y + v, z + u, d, h, l, c)
        : box(x + u, y + v, z + w, l, h, d, c)
    for (const q of [-0.95, 0.95]) b(q, 0, 0, 0.14, 0.6, 0.7, IRON)
    for (const d of [-0.24, 0, 0.24]) b(0, 0.58, d, 2.4, 0.1, 0.18, 0xa9714e)
    for (const h of [0.86, 1.12]) b(0, h, -0.4, 2.4, 0.16, 0.1, 0xa9714e)
  }
  const cafe = (x: number, y: number, z: number, c: number, open = true) => {
    box(x, y, z, 0.7, 0.1, 0.7, IRON)
    box(x, y, z, 0.12, 1, 0.12, IRON)
    box(x, y + 1, z, 1.5, 0.12, 1.5, 0xcfc4d6, 0xe8dfec)
    if (open) {
      box(x, y + 1.1, z, 0.1, 2.2, 0.1, 0xe4e0ee)
      box(x, y + 3, z, 3.2, 0.24, 3.2, c, c, PLAIN, 0.35)
      box(x, y + 3.24, z, 2.2, 0.26, 2.2, c, CREAM, PLAIN, 0.35)
      box(x, y + 3.5, z, 1.1, 0.26, 1.1, c, c, PLAIN, 0.35)
    } else {
      box(x, y + 1.1, z, 0.1, 0.8, 0.1, 0xe4e0ee)
      box(x, y + 1.8, z, 0.4, 1.7, 0.4, c, c, PLAIN, 0.35)
    }
    for (const [u, v] of [
      [1.2, 0],
      [-1.2, 0.2],
      [0.1, 1.25],
    ]) {
      box(
        x + u,
        y + 0.5,
        z + v,
        0.62,
        0.1,
        0.62,
        pick([0xffc53a, 0x54b86a, 0xff7a3c]),
        undefined,
        PLAIN,
        0.3,
      )
      box(x + u, y, z + v, 0.42, 0.5, 0.42, IRON)
      box(
        x + u * 1.25,
        y + 0.6,
        z + v * 1.25,
        u ? 0.1 : 0.62,
        0.6,
        u ? 0.62 : 0.1,
        pick([0xffc53a, 0x54b86a, 0xff7a3c]),
        undefined,
        PLAIN,
        0.3,
      )
    }
  }
  // Hoops with a few bikes locked to them.
  const bikes = (x: number, y: number, z: number, n: number, turn = false) => {
    for (let i = 0; i < n; i++) {
      const u = turn ? x : x + i * 0.95,
        v = turn ? z + i * 0.95 : z,
        b = (a: number, h: number, l: number, t: number, c: number, w = 0.1) =>
          turn
            ? box(u + a, y + h, v, l, t, w, c)
            : box(u, y + h, v + a, w, t, l, c)
      box(
        u + (turn ? 0 : 0.4),
        y,
        v + (turn ? 0.4 : 0),
        0.12,
        1.1,
        0.12,
        0x9a94ae,
      )
      if (rand() < 0.25) continue
      const c = pick([RED, 0x2f74c0, 0x2f8f66, 0xffc53a, INK, 0xe4e0ee])
      for (const q of [-0.62, 0.62]) {
        b(q, 0.05, 0.3, 0.76, INK)
        b(q, 0.24, 0.76, 0.36, INK, 0.08)
      }
      b(0.05, 0.62, 1.1, 0.12, c, 0.12)
      b(-0.3, 0.4, 0.12, 0.74, c, 0.12)
      b(-0.3, 1.1, 0.42, 0.1, INK, 0.24)
      b(0.62, 0.7, 0.12, 0.56, c, 0.12)
      b(0.62, 1.24, 0.1, 0.1, INK, 0.62)
    }
  }
  const post = (x: number, z: number, y = up(x, z) + 0.2) => {
    box(x, y, z, 0.4, 1, 0.4, 0x8a86a0)
    lit(x, y + 1, z, 0.42, 0.14, 0.42, 0xfff0c8, 0.8)
  }

  // ------------------------------------------- Memorial Union, Langdon side
  // Twin pavilions either side of a five-arched porch, over a broad stair.
  {
    // The street is a storey above the lake.
    const deck = height(-1257, -222) + 3.05 * LIFT
    S = 0.89
    k.place(-1257, -172, 0, deck)
    const F = 20,
      CX = 2
    box(CX, 0, F + 0.2, 48.4, 19.2, 0.5, SAND, SAND, PLAIN, 0.3)
    for (let y = 1.6; y < 18; y += 1.65)
      box(CX, y, F + 0.5, 48.4, 0.1, 0.06, SHADE)
    for (const q of [-1, 1]) {
      const x = CX + q * 18,
        z = F + 4.4
      box(x, 0, F + 2.2, 12.6, 15.6, 4.4, SAND, SAND, PLAIN, 0.34)
      box(x, 0, F + 2.3, 13, 2.6, 4.7, STONE, PALE, PLAIN, 0.3)
      for (let y = 3.2; y < 15; y += 1.2)
        for (const e of [-1, 1])
          box(x + e * 5.7, y, z + 0.05, 1.1, 1, 0.14, PALE, PALE, PLAIN, 0.3)
      box(x, 9.6, z + 0.1, 12.9, 0.4, 0.5, PALE, PALE, PLAIN, 0.42)
      box(x, 10.1, z + 0.05, 12.7, 0.2, 0.3, SHADE)
      // The two big round-headed windows, and three over them.
      for (const e of [-1, 1]) {
        const u = x + e * 2.5
        arch(u, 3.1, z + 0.06, 4, 5.9, [1, 0], PALE, PLAIN, 0.4)
        arch(u, 3.5, z + 0.12, 3.3, 5.1, [1, 0], STONE, PLAIN, 0.3)
        arch(u, 6.6, z + 0.18, 2.5, 1.8, [1, 0], PALE, PLAIN, 0.35)
        box(u, 7.1, z + 0.2, 0.5, 0.7, 0.14, SHADE)
        sash(u, 3.7, z + 0.16, 2, 2.8, rand() < 0.6)
        box(u, 8.7, z + 0.2, 0.7, 0.9, 0.4, PALE, PALE, PLAIN, 0.5)
        box(u, 0.6, z + 0.36, 1.4, 1.3, 0.14, 0x35406a, 0x35406a, LIGHT, 0.2)
      }
      for (const u of [-2.1, 0, 2.1]) sash(x + u, 11.2, z + 0.08, 1.4, 2.3)
      // Cornice, dentils and a crest of carved leaves.
      box(x, 14.4, F + 2.4, 13.4, 0.5, 5.2, PALE, PALE, PLAIN, 0.45)
      for (let i = -9; i <= 9; i++)
        box(
          x + i * 0.7,
          13.95,
          z + 0.24,
          0.34,
          0.42,
          0.34,
          PALE,
          PALE,
          PLAIN,
          0.4,
        )
      box(x, 14.9, F + 2.5, 14.2, 0.55, 5.8, CREAM, 0x5a4d66, PLAIN, 0.5)
      for (let i = -8; i <= 8; i++)
        box(
          x + i * 0.82,
          15.45,
          z + 0.8,
          0.46,
          i % 2 ? 0.8 : 0.5,
          0.3,
          PALE,
          PALE,
          PLAIN,
          0.42,
        )
      lantern(x - q * 7.4, 2.9, F + 9.6, 2.6)
    }
    // The porch: a deep shadow, three green doors, and lamps on chains.
    const P0 = 3,
      PZ = F + 4
    box(CX, 0, F + 2.4, 23.4, P0, 4.8, STONE, 0xb09a88, PLAIN, 0.3)
    box(CX, P0, F + 0.56, 23, 6.6, 0.2, 0x5c4450, undefined, PLAIN, 0.1)
    for (const u of [-9, -4.5, 0, 4.5, 9]) {
      arch(CX + u, P0, F + 0.72, 2.8, 4.8, [1, 0], PALE, PLAIN, 0.3)
      arch(CX + u, P0, F + 0.8, 2.3, 4.4, [1, 0], 0xffdfa8, LIGHT, 0.75)
      box(CX + u, P0, F + 0.9, 2.1, 2.9, 0.12, GREEN)
      for (const e of [-0.5, 0.5])
        lit(CX + u + e, P0 + 0.9, F + 0.98, 0.6, 1.5, 0.08, 0xffcf8a, 0.7)
      lit(CX + u, P0 + 4.4, PZ - 1.6, 0.44, 0.8, 0.44)
      box(CX + u, P0 + 5.2, PZ - 1.6, 0.06, 1.2, 0.06, IRON)
    }
    for (let i = 0; i <= 5; i++) {
      const x = CX - 11.25 + i * 4.5
      box(x, P0, PZ, 0.9, 0.4, 0.9, PALE, PALE, PLAIN, 0.45)
      ring(x, P0 + 0.4, PZ, 0.32, 0.28, 3.4, CREAM, CREAM, 10, PLAIN, 0.6)
      box(x, P0 + 3.8, PZ, 0.86, 0.44, 0.86, CREAM, CREAM, PLAIN, 0.55)
    }
    // Round arches, built the way a mason would, one course at a time.
    const spring = P0 + 4.24,
      R = 1.82
    for (let b = 0; b < 5; b++) {
      const x = CX - 9 + b * 4.5
      for (let i = 0; i < 7; i++) {
        const h = i * 0.3,
          half = Math.sqrt(max(0, R * R - h * h)),
          w = 2.25 - half
        for (const e of [-1, 1])
          box(
            x + e * (half + w / 2),
            spring + h,
            PZ,
            w,
            0.31,
            0.8,
            PALE,
            PALE,
            PLAIN,
            0.42,
          )
      }
      box(
        x,
        spring + R - 0.1,
        PZ + 0.36,
        0.6,
        0.9,
        0.3,
        CREAM,
        CREAM,
        PLAIN,
        0.5,
      )
      ring(
        x + 2.25,
        spring + 1.35,
        PZ + 0.42,
        0.34,
        0.34,
        0.06,
        SHADE,
        SHADE,
        8,
      )
    }
    box(
      CX,
      spring + 2.05,
      PZ - 1.7,
      23.4,
      0.5,
      4.3,
      PALE,
      0x9a8472,
      PLAIN,
      0.42,
    )
    box(CX, spring + 2.55, PZ - 0.1, 23.8, 0.34, 1.5, CREAM, CREAM, PLAIN, 0.5)
    rail(CX, spring + 2.89, PZ + 0.2, 23.4, true)
    // Two more floors behind the balcony.
    for (const [y, h] of [
      [10.9, 1.9],
      [14.7, 2.4],
    ])
      for (let i = -2; i <= 2; i++) sash(CX + i * 3.9, y, F + 0.6, 2, h)
    for (let i = -2.5; i <= 2.5; i++)
      box(CX + i * 3.9, 10.5, F + 0.7, 0.5, 3.2, 0.5, PALE, PALE, PLAIN, 0.4)
    box(CX, 13.7, F + 0.8, 23, 0.4, 0.9, PALE, PALE, PLAIN, 0.42)
    // Deep eaves on brackets, a green tile roof, and pots on the chimneys.
    box(CX, 19.2, F - 0.6, 53.6, 0.5, 7.2, CREAM, GREEN, PLAIN, 0.5)
    box(CX, 19.7, F - 0.6, 54.2, 0.4, 7.6, PALE, GREEN, PLAIN, 0.4)
    for (let i = -16; i <= 16; i++)
      box(CX + i * 1.6, 18.5, F + 1.6, 0.36, 0.7, 2, SHADE, SHADE)
    for (const x of [-7, 11]) {
      box(x, 20, 9, 2.6, 5.6, 1.5, SAND, PALE)
      box(x, 25.6, 9, 3, 0.4, 1.9, PALE, PALE, PLAIN, 0.4)
      for (const e of [-0.65, 0.65])
        ring(x + e, 26, 9, 0.44, 0.36, 1.6, 0xa0503c, 0x7a3a2e, 10)
    }
    // The stair, its cheeks, and the terrace with its long carved wall.
    for (let i = 0; i < 7; i++)
      box(
        CX,
        0,
        PZ + 1.2 + i * 0.75,
        21.6,
        P0 - (i + 1) * 0.4 + 0.02,
        0.76,
        STONE,
        0xc0a890,
        PLAIN,
        0.3,
      )
    for (const q of [-1, 1]) {
      box(CX + q * 11.4, 0, PZ + 3.6, 1.1, 2.5, 6, STONE, PALE, PLAIN, 0.32)
      box(CX + q * 11.4, 2.5, PZ + 3.6, 1.3, 0.24, 6.2, PALE, PALE, PLAIN, 0.4)
    }
    const WZ = F + 12.6
    const G = 0.5
    box(CX, 0, WZ, 19, 1.35 + G, 0.9, STONE, PALE, PLAIN, 0.3)
    box(CX, 1.35 + G, WZ, 19.3, 0.22, 1.2, PALE, PALE, PLAIN, 0.42)
    bed(CX, G, WZ + 1.35, 18.6, 1.6)
    flag(CX + 12.4, G, WZ + 1.2, 15)
    for (const u of [-15, -11.4, 15.4, 19])
      cafe(
        CX + u,
        G - 0.05,
        WZ - 1.4,
        pick([0xffc53a, 0xff7a3c, 0x2f8f66]),
        rand() < 0.5,
      )
    for (const q of [-1, 1]) {
      hedge(CX + q * 21, G, WZ + 1.4, 8, 1.6)
      bench(CX + q * 13.6, G + 0.1, WZ + 3.4)
    }

    // The Commons wing: three arched doors, two stone balconies, four flags.
    const X = 48,
      Z = 21
    box(X, 0, Z + 0.2, 26.4, 15.2, 0.5, SAND, SAND, PLAIN, 0.34)
    for (let y = 1; y < 14.6; y += 1.5) {
      box(X, y, Z + 0.48, 26.4, 0.08, 0.05, SHADE)
      for (const e of [-1, 1])
        box(X + e * 12.6, y, Z + 0.4, 1.3, 1.3, 0.3, PALE, PALE, PLAIN, 0.32)
    }
    box(X, 0, Z + 0.4, 26.8, 4.6, 0.5, STONE, PALE, PLAIN, 0.32)
    for (const u of [-10, 10]) {
      sash(X + u, 1.4, Z + 0.66, 2.4, 2.5)
      for (const y of [5.6, 9.1, 12.3]) sash(X + u, y, Z + 0.46, 2.2, 2.2)
    }
    for (const u of [-4.2, 0, 4.2]) {
      for (const y of [5.7, 9.1, 12.3]) sash(X + u, y, Z + 0.46, 2.1, 2.2)
      arch(X + u, 1, Z + 0.68, 3.2, 3.9, [1, 0], PALE, PLAIN, 0.4)
      arch(X + u, 1, Z + 0.76, 2.6, 3.5, [1, 0], 0xffdfa8, LIGHT, 0.7)
      box(X + u, 1, Z + 0.86, 2.5, 2.3, 0.14, GREEN)
      for (const e of [-0.6, 0.6])
        lit(X + u + e, 1.7, Z + 0.96, 0.7, 1.3, 0.08, 0xffcf8a, 0.65)
      box(X + u, 8.2, Z + 0.56, 1.8, 0.5, 0.14, PALE, PALE, PLAIN, 0.4)
    }
    for (const [y, w, d] of [
      [4.7, 14.6, 1.8],
      [11.1, 13.8, 1.5],
    ]) {
      box(
        X,
        y - 0.5,
        Z + 0.4 + d / 2,
        w + 0.5,
        0.5,
        d + 0.3,
        PALE,
        PALE,
        PLAIN,
        0.42,
      )
      rail(X, y, Z + 0.4 + d, w, true)
      for (const u of [-6.4, -2.1, 2.1, 6.4]) {
        box(X + u, y - 1.5, Z + 0.8, 0.5, 1.1, 0.9, PALE, PALE, PLAIN, 0.38)
        ring(
          X + u,
          y + 1.26,
          Z + 0.4 + d,
          0.2,
          0.36,
          0.5,
          CREAM,
          CREAM,
          8,
          PLAIN,
          0.5,
        )
      }
    }
    ;[0xf0552c, 0xffc53a, 0x7cc05a, 0x35aac8].forEach((c, i) => {
      const u = X - 6.4 + i * 4.27
      box(u, 7.9, Z + 1.3, 0.12, 0.12, 1.9, 0xe4e0ee)
      box(u, 5.9, Z + 2, 0.1, 2.1, 0.9, c, c, PLAIN, 0.45)
      box(u, 6.6, Z + 2, 0.14, 0.7, 0.5, CREAM, CREAM, PLAIN, 0.4)
    })
    for (const u of [-7.6, 7.6]) {
      box(X + u, 3, Z + 1, 0.16, 0.7, 0.5, IRON)
      lit(X + u, 2.6, Z + 1.3, 0.44, 0.8, 0.44)
    }
    box(X, 15, Z - 0.6, 29.4, 0.5, 4, CREAM, GREEN, PLAIN, 0.5)
    for (let i = -14; i <= 14; i++)
      box(X + i * 0.95, 14.6, Z + 0.9, 0.4, 0.44, 0.5, PALE, PALE, PLAIN, 0.4)
    for (let i = -8; i <= 8; i++)
      box(
        X + i * 0.86,
        15.5,
        Z + 1,
        0.5,
        i % 2 ? 0.9 : 0.55,
        0.3,
        PALE,
        PALE,
        PLAIN,
        0.42,
      )
    for (let i = 0; i < 3; i++)
      box(
        X,
        0,
        Z + 1.3 + i * 0.8,
        15 + i,
        1 - i * 0.33,
        0.82,
        STONE,
        0xc0a890,
        PLAIN,
        0.3,
      )
    for (const q of [-1, 1]) {
      box(X + q * 9.6, 0, Z + 3.4, 3.4, 1.1, 5, STONE, LEAF, PLAIN, 0.3)
      hedge(X + q * 9.6, 1, Z + 3.4, 2.8, 4.4)
      lantern(X + q * 7.4, 0.2, Z + 6.8)
      box(X + q * 6.6, 0, Z + 5.4, 0.9, 1.3, 0.9, INK, 0x3a3452)
    }
    // Tonight's poster, and somewhere to leave the bike.
    box(X + 5, 0, Z + 7.6, 1.7, 2.9, 0.24, INK)
    lit(X + 5, 0.4, Z + 7.78, 1.4, 1.9, 0.06, 0x7addd6, 0.5)
    lit(X + 5, 1.4, Z + 7.83, 1, 0.5, 0.06, 0xffd04a, 0.7)
    bikes(X - 12.4, 0.35, Z + 8, 10)
    bikes(X - 12.4, 0.45, Z + 11, 8)
    hip(X, 15.6, 14, 29, 0.6, 16, GREEN, 0.3)
    k.reset()
    // Its name, cut into the terrace wall and read from the street.
    k.place(-1257 + CX, -172 + WZ + 0.5, PI, deck)
    k.letters("MEMORIAL UNION", 0, 1.35, 0, 0.115, SHADE, 0, PLAIN)
    k.reset()
    S = 1
  }

  // ------------------------------------------------------------ Union South
  {
    // Railroad signals where the tracks cross Randall, as they do outside.
    const at = (x: number, z: number, turn = 0) =>
      k.place(x, z, turn, height(x, z) + 0.35)
    // Planters and tables under the eaves, all along the north and west porches.
    const porch: [number, number, number][] = [
      [-1981, 268.6, 0.52],
      [-1967, 275.4, 0.52],
      [-1953, 282, 0.52],
      [-1939, 288.8, 0.52],
      [-1919, 296, 0.52],
      [-1908, 302, 0.52],
    ]
    porch.forEach(([x, z, turn], i) => {
      at(x + 3.5, z - 6.6, turn)
      if (i % 2) {
        cafe(0, 0, 0, RED)
        cafe(4.6, 0, 0.4, 0xffc53a)
      } else {
        box(0, 0, 0, 5.4, 0.9, 1.5, 0xc0a688, LEAF)
        bed(0, 0.75, 0, 5, 1.2)
        bench(0, 0, -1.7)
      }
      k.reset()
    })
    at(-2004.6, 291)
    bed(0, 0, 0, 2.6, 12)
    k.reset()
    at(-2005.4, 308)
    flag(0, 0, 0, 13)
    k.reset()
    at(-2008, 313)
    bikes(0, 0, 0, 9, true)
    k.reset()
    for (let i = 0; i < 6; i++) post(-2009, 283 + i * 5)
    // Red banners on the piers, doors under a glowing sign on the plaza side.
    for (const [x, z, turn] of [
      [-1959, 326.2, -0.32],
      [-1946, 332.4, -0.62],
      [-1935.4, 340.6, -0.9],
    ] as const) {
      at(x, z, turn)
      for (const u of [-1.2, 1.2]) {
        box(u, 0, 0.6, 2.2, 3, 0.2, 0x35304a)
        lit(u, 0.4, 0.74, 1.7, 2.2, 0.06, 0xffcf8a, 0.75)
        box(u + 0.7, 1.2, 0.84, 0.1, 0.9, 0.14, 0xe4e0ee)
      }
      box(0, 3.1, 1.6, 6, 0.3, 2.4, 0x5e4650, 0x8a7a80)
      lit(0, 3.44, 2.7, 4.4, 0.7, 0.14, RED, 0.7)
      k.reset()
    }
    // The dish and the white radome on the roof, up on their frame.
    k.place(-1930, 322, 0, height(-1930, 322) + 0.4)
    box(0, 15.4, 0, 6, 0.6, 6, 0x6a6478)
    for (const [u, v] of [
      [-1.6, -1.6],
      [1.6, -1.6],
      [-1.6, 1.6],
      [1.6, 1.6],
    ])
      box(u, 16, v, 0.24, 5.6, 0.24, 0x8a86a0)
    for (const y of [17.6, 19.6]) box(0, y, 0, 3.4, 0.16, 3.4, 0x8a86a0)
    ring(0, 21.6, 0, 1.3, 2, 1, 0xe8e4f0, 0, 14, PLAIN, 0.6)
    ring(0, 22.6, 0, 2, 2, 1, 0xf4f0fa, 0, 14, PLAIN, 0.65)
    ring(0, 23.6, 0, 2, 1.2, 1, 0xe8e4f0, 0xffffff, 14, PLAIN, 0.7)
    k.reset()
    // Tables out on the curve of the plaza, with bulbs strung over them.
    const hub: [number, number] = [-1966, 366]
    for (let i = 0; i < 9; i++) {
      const a = -1.9 + i * 0.3,
        r = 18 + (i % 2) * 7,
        x = hub[0] + cos(a) * r,
        z = hub[1] + sin(a) * r
      at(x, z)
      cafe(0, 0, 0, i % 3 ? RED : CREAM)
      k.reset()
    }
    for (let i = 0; i < 4; i++) {
      const a = -1.9 + i * 0.8,
        x = hub[0] + cos(a) * 29,
        z = hub[1] + sin(a) * 29
      at(x, z)
      box(0, 0, 0, 0.24, 6.4, 0.24, IRON)
      k.reset()
      const y0 = height(x, z) + 0.35 + 6.2 * LIFT,
        y1 = height(hub[0], hub[1]) + 0.35 + 7.4 * LIFT
      for (let j = 1; j < 16; j++) {
        const t = j / 16
        k.place(
          x + (hub[0] - x) * t,
          z + (hub[1] - z) * t,
          0,
          y0 + (y1 - y0) * t - sin(t * PI) * 1.8,
        )
        lit(0, 0, 0, 0.3, 0.3, 0.3, pick([0xffe5aa, 0xffc98a, 0xffb0a0]), 1)
        k.reset()
      }
    }
    at(hub[0], hub[1])
    box(0, 0, 0, 0.3, 7.6, 0.3, IRON)
    box(0, 0, 0, 4.4, 0.7, 4.4, 0xc0a688, LEAF)
    bed(0, 0.6, 0, 3.6, 3.6)
    k.reset()
  }

  // ------------------------------------------------------------ the Capitol
  {
    k.place(0, 0, 0, height(0, 0))
    // A stone rail round the terrace, open at the four stairs.
    for (const q of [-1, 1])
      for (const e of [-1, 1]) {
        rail(e * 49, 1, q * 74, 50, true, 0xe0c8b0)
        rail(q * 74, 1, e * 49, 50, false, 0xe0c8b0)
      }
    for (let w = 0; w < 4; w++) {
      const turn = (w * PI) / 2
      k.place(0, 0, turn, height(0, 0))
      // Facing +z: cheek walls with globes, bronze doors, carving in the gable.
      for (const q of [-1, 1]) {
        box(q * 18.6, 0, 72, 2.4, 3.2, 12, 0xd8c0a8, 0xe8d4bc, PLAIN, 0.5)
        box(q * 18.6, 3.2, 72, 2.8, 0.4, 12.4, 0xe8d4bc, 0xe8d4bc, PLAIN, 0.6)
        box(q * 18.6, 3.6, 76, 1.2, 0.6, 1.2, BRONZE)
        box(q * 18.6, 4.2, 76, 0.34, 2.4, 0.34, BRONZE)
        for (const [u, v] of [
          [0, 1.4],
          [-0.9, 0.5],
          [0.9, 0.5],
        ]) {
          if (u)
            box(q * 18.6 + u / 2, 6 + v - 0.1, 76, abs(u), 0.14, 0.14, BRONZE)
          ring(
            q * 18.6 + u,
            6 + v,
            76,
            0.34,
            0.5,
            0.4,
            0xfff2cc,
            0,
            10,
            LIGHT,
            1,
          )
          ring(
            q * 18.6 + u,
            6.4 + v,
            76,
            0.5,
            0.3,
            0.4,
            0xfff2cc,
            0xfff2cc,
            10,
            LIGHT,
            1,
          )
        }
      }
      for (const u of [-6, 0, 6]) {
        box(u, 5, 64.1, 3.6, 7.4, 0.3, 0xe8d4bc, 0xe8d4bc, PLAIN, 0.55)
        box(u, 5, 64.3, 2.8, 6.4, 0.3, BRONZE)
        for (const e of [-0.65, 0.65])
          for (const y of [5.6, 8.2])
            lit(u + e, y, 64.48, 0.9, 1.9, 0.08, 0xffd9a0, 0.7)
      }
      // Figures along the pediment, tallest in the middle.
      for (let i = -5; i <= 5; i++) {
        const h = 4.4 - abs(i) * 0.68
        if (h < 0.8) continue
        box(
          i * 2.3,
          21.2,
          67.2,
          1,
          h * 0.72,
          0.8,
          0xf0dcc4,
          0xf0dcc4,
          PLAIN,
          0.65,
        )
        box(
          i * 2.3,
          21.2 + h * 0.72,
          67.3,
          0.62,
          h * 0.22,
          0.6,
          0xf0dcc4,
          0xf0dcc4,
          PLAIN,
          0.7,
        )
        box(
          i * 2.3 + 0.7,
          21.2 + h * 0.4,
          67.4,
          0.8,
          0.26,
          0.4,
          0xf0dcc4,
          0xf0dcc4,
          PLAIN,
          0.6,
        )
      }
      // Dentils under the long cornice.
      for (let i = -9; i <= 9; i++)
        box(i * 2.1, 17.4, 65.9, 0.8, 0.5, 0.5, 0xe8d4bc, 0xe8d4bc, PLAIN, 0.55)
      k.reset()
    }
    // The walk round the bottom of the dome that everybody goes up to see.
    k.place(0, 0, 0, height(0, 0))
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * PI * 2
      box(
        cos(a) * 19.4,
        45.6,
        sin(a) * 19.4,
        0.4,
        1.3,
        0.4,
        0xf0dcc4,
        0xf0dcc4,
        PLAIN,
        0.6,
      )
    }
    ring(0, 46.9, 0, 19.8, 19.8, 0.3, 0xf0dcc4, 0, 48, PLAIN, 0.6)
    // Four small granite pavilions where the wings meet.
    for (const q of [-1, 1])
      for (const e of [-1, 1]) {
        box(q * 25, 18, e * 25, 9, 6, 9, 0xb89a88, 0xe0c8b0, PLAIN, 0.4)
        for (const u of [-3.6, 3.6])
          for (const v of [-3.6, 3.6])
            box(
              q * 25 + u,
              18,
              e * 25 + v,
              1.1,
              6.6,
              1.1,
              0xf0dcc4,
              0xf0dcc4,
              PLAIN,
              0.6,
            )
        k.dome?.(q * 25, 24, e * 25, 4, 3.4, 0xb89a88, 14, 5, 0.4)
      }
    k.reset()
    // "Forward", by Jean Pond Miner: a bronze woman with one arm out, at the
    // head of State Street. And Colonel Heg, who faces King Street.
    const statue = (x: number, z: number, turn: number, arm: boolean) => {
      k.place(x, z, turn, height(x, z) + 0.3)
      for (let i = 0; i < 3; i++)
        box(0, i * 0.35, 0, 5.4 - i, 0.36, 5.4 - i, 0xa89aa0, 0xc4b6bc)
      box(0, 1.05, 0, 2.2, 2.9, 2.2, 0xb8a8ac, 0xd4c6cc)
      box(0, 3.95, 0, 2.6, 0.3, 2.6, 0xd4c6cc, 0xd4c6cc)
      box(0, 1.8, 1.14, 1.4, 0.9, 0.06, 0xd8a84a, undefined, PLAIN, 0.4)
      const c = arm ? BRONZE : 0x4e6a5c
      // Robe or greatcoat, then the figure.
      box(0, 4.25, 0, 1.3, 1.6, 1.1, c)
      box(0, 5.85, 0, 1.06, 1.2, 0.8, c)
      box(0, 7.05, 0, 0.6, 0.7, 0.6, c)
      box(0, 7.6, -0.05, arm ? 0.72 : 1, 0.26, arm ? 0.72 : 1, c)
      if (arm) {
        box(-0.5, 6.6, 0.8, 0.3, 0.3, 1.7, c)
        box(-0.5, 6.7, 1.7, 0.26, 0.4, 0.26, c)
        box(0.7, 5.4, 0.1, 0.34, 1.4, 0.4, c)
        box(0.5, 4.25, 0.6, 0.6, 2.2, 0.3, c)
        box(0, 4.25, -0.7, 1.1, 1.1, 0.6, c)
      } else {
        for (const q of [-0.72, 0.72]) box(q, 5.5, 0.05, 0.36, 1.5, 0.44, c)
        box(0.9, 4.3, 0.2, 0.14, 2.2, 0.14, c)
        box(-0.72, 5.3, 0.4, 0.5, 0.2, 0.6, c)
      }
      for (const [u, v] of [
        [-3.6, -3.6],
        [3.6, -3.6],
        [-3.6, 3.6],
        [3.6, 3.6],
      ])
        bed(u, 0, v, 2.4, 2.4)
      k.reset()
    }
    statue(-101, -1, -PI / 2, true)
    statue(101, 1, PI / 2, false)
    // Badger red and white, planted as a W on the lawn to either side.
    for (const [x, z, turn] of [
      [-88, 34, -PI / 2],
      [88, -34, PI / 2],
      [34, 88, 0],
      [-34, -88, PI],
    ] as const) {
      const plot = (u: number, v: number) => {
        const s = sin(turn),
          c = cos(turn),
          a = x + u * c - v * s,
          b = z + u * s + v * c
        k.place(a, b, turn, height(a, b) + 0.18)
        box(
          0,
          0,
          0,
          1.06,
          0.34,
          1.06,
          0x5a4034,
          rand() < 0.86 ? RED : 0xf07a9a,
          PLAIN,
          0.4,
        )
        box(
          0,
          0.3,
          0,
          0.5,
          0.2,
          0.5,
          pick([RED, 0xe04a5c]),
          undefined,
          PLAIN,
          0.5,
        )
        k.reset()
      }
      for (let i = 0; i < 9; i++)
        for (const [u0, u1] of [
          [-7, -3.6],
          [0, -3.6],
          [0, 3.6],
          [7, 3.6],
        ]) {
          const t = i / 8,
            u = u0 + (u1 - u0) * t,
            v = -4.5 + 9 * t
          for (const e of [-0.55, 0.55]) plot(u + e, v)
        }
    }
    // Lamps and benches along the walks in from the four corners.
    for (let w = 0; w < 4; w++)
      for (let i = 0; i < 4; i++) {
        const a = (w * PI) / 2 + PI / 4,
          r = 84 + i * 9.5
        if (r > 108) continue
        for (const q of [-1, 1]) {
          const x = cos(a) * r - sin(a) * q * 6.4,
            z = sin(a) * r + cos(a) * q * 6.4
          k.place(x, z, a, height(x, z) + 0.2)
          if (i % 2) bench(0, 0, 0)
          else lantern(0, 0, 0, 3.6)
          k.reset()
        }
      }
  }

  // --------------------------------------------- the farmers' market, in full
  // Canopies nose to tail round the inside of the square, each with its own
  // crop. The walk runs one way round, counterclockwise, as everybody learns.
  {
    const canopy = [RED, 0xf4f0fa, 0x2f74c0, 0x2f8f66, 0xffc53a, 0xf07a3c]
    const crops: number[][] = [
      [0xd8344a, 0xc52a3a, 0xe85a4a], // tomatoes
      [0xf07a2c, 0xffa03c, 0xe06a20], // carrots, squash
      [0x54a04a, 0x3f7a44, 0x7cc05a], // greens
      [0xffd04a, 0xf6e6a0, 0xffb43c], // corn, cheese curds
      [0x7a3a8a, 0x9a4aa8, 0x5a2a6a], // eggplant, berries
      [0xc88a5a, 0xa9714e, 0xe0b080], // bread, spicy cheese bread above all
      [0xf07a9a, 0xd8344a, 0xf6e6f0, 0xffb43c], // cut flowers
    ]
    const names = [
      "CURDS",
      "HONEY",
      "BREAD",
      "APPLES",
      "KALE",
      "FLOWERS",
      "CORN",
      "MAPLE",
      "JAM",
      "SQUASH",
      "BERRIES",
      "CIDER",
    ]
    const corners: [number, number][] = [
      [0, -148],
      [148, 0],
      [0, 148],
      [-148, 0],
    ]
    let n = 0
    corners.forEach(([ax, az], e) => {
      const [bx, bz] = corners[(e + 1) % 4],
        // Fronts face out to the sidewalk.
        turn = Math.atan2(-(bz - az), bx - ax)
      for (let i = 0; i < 22; i++) {
        const t = (i + 0.5) / 22
        if (t < 0.12 || t > 0.88 || abs(t - 0.5) < 0.07) continue
        const x = ax + (bx - ax) * t,
          z = az + (bz - az) * t,
          c = canopy[(n * 7) % canopy.length],
          crop = crops[(n * 5) % crops.length],
          name = names[(n * 5) % names.length]
        n++
        // +z has to point away from the dome.
        k.place(x, z, -turn, height(x, z) + 0.2)
        const out = cos(-turn) * z - sin(-turn) * x > 0 ? 1 : -1
        for (const u of [-2.7, 2.7])
          for (const v of [-1.8, 1.8]) box(u, 0, v, 0.14, 3.2, 0.14, 0xe4e0ee)
        box(0, 3.1, 0, 6, 0.5, 4.2, c, c, PLAIN, 0.4)
        for (let s = -4; s <= 4; s += 2)
          box(
            s * 0.66,
            3.08,
            out * 2.14,
            0.66,
            0.54,
            0.06,
            CREAM,
            CREAM,
            PLAIN,
            0.45,
          )
        box(0, 3.6, 0, 4.4, 0.5, 3, c, c, PLAIN, 0.4)
        box(0, 4.1, 0, 2.6, 0.45, 1.6, c, c, PLAIN, 0.4)
        box(0, 4.55, 0, 0.9, 0.3, 0.6, c, c, PLAIN, 0.4)
        // Tables, a cloth, and crates tipped toward whoever is walking by.
        box(0, 0, out * 1.1, 5.2, 1.05, 1.3, CREAM, 0xd8c2a8, PLAIN, 0.3)
        box(0, 0.2, out * 1.78, 5.2, 0.14, 0.05, c)
        for (let q = 0; q < 5; q++) {
          const u = -2.1 + q * 1.05
          box(u, 1.05, out * 1.15, 0.94, 0.3, 1, 0xa9714e, 0x7a4a34)
          for (let m = 0; m < 6; m++)
            box(
              u - 0.28 + (m % 3) * 0.28,
              1.3 + floor(m / 3) * 0.06,
              out * (0.94 + floor(m / 3) * 0.4),
              0.26,
              0.22,
              0.3,
              crop[(q + m) % crop.length],
              undefined,
              PLAIN,
              0.35,
            )
        }
        box(-1.8, 0, out * -1.1, 1.2, 0.7, 0.9, 0xa9714e, crop[0])
        box(1.9, 0, out * -1.2, 1, 1.1, 0.8, 0x8a5238, crop[1])
        // The scale, and a chalkboard with today's word on it.
        box(2.3, 1.05, out * 0.7, 0.4, 0.5, 0.4, 0xc4bcd0)
        box(0, 2.5, out * 1.9, 3.6, 0.62, 0.1, 0x2a3a38)
        k.reset()
        const fx = Math.sign(x) * Math.SQRT1_2,
          fz = Math.sign(z) * Math.SQRT1_2
        k.place(
          x + fx * 1.98,
          z + fz * 1.98,
          Math.atan2(-fx, fz) + PI,
          height(x, z) + 0.2,
        )
        k.letters(name, 0, 3, 0, 0.085, 0xfff1c8, 0, LIGHT)
        k.reset()
      }
    })
  }

  // -------------------------------------------------------- the Kohl Center
  {
    const CX = -1030,
      CZ = 587
    // Angles run clockwise from west, as in kohl.ts.
    const on = (a: number, r: number): [number, number] => [
      CX - cos(a) * r,
      CZ - sin(a) * r,
    ]
    const at = (a: number, r: number, turn = a - PI / 2) => {
      const [x, z] = on(a, r)
      k.place(x, z, turn, height(x, z) + 0.36)
    }
    // Tall banners between the bays of glass, and a mullion on every one.
    for (let i = 0; i < 22; i++) {
      const a = 0.14 + (i * (PI * 0.62 - 0.22)) / 21
      at(a, 67.9)
      box(0, 4, 0, 0.36, 9.2, 0.5, 0xc4c0cc, 0xc4c0cc, PLAIN, 0.4)
      if (i % 4 === 2) {
        box(1.6, 5, -0.5, 2.4, 7, 0.14, RED, RED, PLAIN, 0.45)
        box(1.6, 5, -0.6, 2.4, 0.4, 0.14, CREAM, CREAM, PLAIN, 0.4)
        k.letters("W", 1.6, 11.2, -0.64, 0.36, 0xfff6ec, 0, LIGHT)
        for (const y of [5.8, 6.8, 7.8])
          box(1.6, y, -0.6, 2, 0.4, 0.14, CREAM, CREAM, PLAIN, 0.4)
      }
      k.reset()
    }
    // Turnstiles under the canopy, bollards, and rope lines to the doors.
    for (let i = 0; i < 16; i++) {
      const a = 0.4 + i * 0.088
      at(a, 72.4)
      box(0, 0, 0, 0.5, 1.15, 1.5, 0x8a86a0, 0xe4e0ee)
      lit(0, 0.8, -0.8, 0.3, 0.24, 0.06, i % 3 ? 0x7fe0a0 : 0xff6a5c, 0.9)
      k.reset()
      at(a + 0.04, 80)
      box(0, 0, 0, 0.44, 1.05, 0.44, 0x9a94ae)
      lit(0, 1.05, 0, 0.46, 0.14, 0.46, 0xfff0c8, 0.8)
      k.reset()
    }
    // The ticket windows, a lit board with tonight's game, and hot chocolate.
    at(PI * 0.62, 79)
    box(0, 0, 0, 9, 3.4, 3.4, 0x7a1f2b, 0x4c4956)
    box(0, 3.4, 0, 9.8, 0.4, 4.4, PALE, PALE, PLAIN, 0.4)
    for (const u of [-3, 0, 3]) {
      lit(u, 1.1, -1.76, 2, 1.5, 0.1, 0xffe2b0, 0.85)
      box(u, 0.95, -1.95, 2.3, 0.14, 0.5, CREAM)
    }
    k.letters("TICKETS", 0, 3.3, -1.82, 0.13, 0xfff6ec, 0, LIGHT)
    k.reset()
    at(PI * 0.2, 86)
    box(0, 0, 0, 7.4, 1, 1.2, 0x8f8b98, 0xa29eaa)
    box(0, 1, 0, 6.8, 5, 0.8, INK, IRON)
    lit(0, 1.4, -0.46, 6.2, 4.2, 0.08, 0x1c1838, 0.3)
    k.letters("TONIGHT", 0, 5.2, -0.56, 0.16, 0xffd04a, 0, LIGHT)
    k.letters("BADGERS", 0, 3.9, -0.56, 0.16, 0xff6a6a, 0, LIGHT)
    k.letters("7 PM", 0, 2.6, -0.56, 0.16, 0xfff6ec, 0, LIGHT)
    k.reset()
    for (const [a, c, word] of [
      [PI * 0.27, 0x2f8f66, "COCOA"],
      [PI * 0.55, 0xf07a3c, "BRATS"],
    ] as const) {
      at(a, 88)
      box(0, 0.7, 0, 4.4, 1.3, 2, c, CREAM)
      for (const u of [-1.4, 1.4]) box(u, 0, 0, 0.3, 1.1, 2.2, INK)
      for (const u of [-2, 2]) box(u, 2, 0, 0.14, 1.9, 0.14, 0xe4e0ee)
      for (let i = -3; i <= 3; i++)
        box(
          i * 0.72,
          3.8,
          0,
          0.72,
          0.34,
          3,
          i % 2 ? CREAM : c,
          undefined,
          PLAIN,
          0.4,
        )
      k.letters(word, 0, 1.72, -1.06, 0.12, 0xfff6ec, 0, LIGHT)
      lit(0, 2, 0, 1, 0.5, 0.6, 0xffcf8a, 0.8)
      k.reset()
    }
    // Trees in square planters with a seat all the way round.
    for (let i = 0; i < 7; i++) {
      const a = PI * 0.24 + i * PI * 0.075,
        [x, z] = on(a, 98)
      at(a, 98)
      box(0, 0, 0, 3.6, 0.9, 3.6, 0x9c8e80, LEAF)
      box(0, 0.9, 1.7, 3.8, 0.14, 0.7, 0xa9714e)
      box(0, 0.9, -1.7, 3.8, 0.14, 0.7, 0xa9714e)
      k.reset()
      k.tree(x, height(x, z) + 1.2, z, 3.4 + rand(), 3 + floor(rand() * 5))
    }
    at(PI * 0.4, 90)
    bikes(-6, 0, 0, 13)
    k.reset()
    for (const a of [PI * 0.34, PI * 0.46]) {
      at(a, 86)
      flag(0, 0, 0, 13)
      k.reset()
    }
  }
}
