import type { Kit } from "./avenue"

// Monona Terrace, from photographs and from what has been written about it: a
// bowed wall of aqua glass over the lake under a row of wide arches, a drum and
// a dome at each end, a spiral ramp beyond those, and a garden on the roof that
// the street walks straight out onto.
const { sin, cos, PI, sqrt, abs, max, min, floor } = Math
type V = [number, number, number]
const X = 338,
  Z = 336,
  C = Math.SQRT1_2
// From the middle of it: along the shore, and out towards the lake.
const plan = (x: number, z: number) => [
  (x - X - (z - Z)) * C,
  (x - X + (z - Z)) * C,
]
export const mononaAt = (u: number, v: number): [number, number] => [
  X + (u + v) * C,
  Z + (v - u) * C,
]
const HALF = 66,
  BACK = -33,
  DECK = 14.8,
  ARCHES = 7
// How far out the glass is.
export const bow = (u: number) => 35 - 17 * (u / HALF) ** 2
// Nothing grows here.
export const onMonona = (x: number, z: number) => {
  const [u, v] = plan(x, z)
  return (
    (abs(u) < 80 && v > BACK - 4 && v < bow(min(HALF, abs(u))) + 5) ||
    (abs(u) < 112 && abs(v + 8) < 27) ||
    (abs(u) < 11 && v > -100 && v < BACK + 2)
  )
}
export function buildMonona(k: Kit) {
  const { PLAIN, LIGHT, WINDOWS, LIFT, quad, box, ring, height, rand } = k,
    WALL = 0xe9dcc6,
    PALE = 0xf7eedb,
    SHADE = 0xcbb9a2,
    FLOOR = 0xd9c8ac,
    GLASS = 0x58b4c0,
    DEEP = 0x2f8294,
    BAR = 0xd8f0ec,
    LAMP = 0xfff0c0,
    LEAF = 0x4f8a50,
    base = 1.6
  k.place(X, Z, -PI / 4, base)
  const N = 132,
    at = (i: number) => -HALF + (i * HALF * 2) / N,
    // Under the arches: how high the opening is, there.
    span = (HALF * 2) / ARCHES,
    open = (u: number) => {
      const q = ((u + HALF) % span) / span,
        d = abs(q - 0.5) * 2
      return 2.6 + 9.6 * sqrt(max(0, 1 - (d * 1.04) ** 2))
    }
  // ---------------------------------------------------------- the lake side
  for (let i = 0; i < N; i++) {
    const a = at(i),
      b = at(i + 1),
      za = bow(a),
      zb = bow(b),
      ha = open(a + 0.001),
      hb = open(b - 0.001),
      // A course at a time: the plinth, what is over the arch, and the glass.
      wall = (
        y0: number,
        y1: number,
        y2: number,
        y3: number,
        o: number,
        rgb: number,
        kind = PLAIN,
        glow = 0.5,
      ) =>
        quad(
          [a, y0, za + o],
          [b, y1, zb + o],
          [b, y3, zb + o],
          [a, y2, za + o],
          rgb,
          kind,
          glow,
        )
    wall(-3, -3, 2.2, 2.2, 0.5, SHADE, PLAIN, 0.35)
    quad(
      [a, 2.2, za + 0.5],
      [b, 2.2, zb + 0.5],
      [b, 2.2, zb - 1.4],
      [a, 2.2, za - 1.4],
      PALE,
      PLAIN,
      0.7,
    )
    wall(ha, hb, 13, 13, 0, WALL, PLAIN, 0.62)
    // The inside of the arch, seen from below.
    quad(
      [a, ha, za - 1.3],
      [b, hb, zb - 1.3],
      [b, hb, zb],
      [a, ha, za],
      SHADE,
      PLAIN,
      0.4,
    )
    const tone = floor(i / 2) % 2 ? GLASS : 0x66c2cc
    for (const [y0, y1, rgb] of [
      [2.2, 5.6, DEEP],
      [5.6, 9.2, tone],
      [9.2, 12.6, 0x7ad0d6],
    ] as const) {
      if (min(ha, hb) <= y0) continue
      quad(
        [a, y0, za - 1.25],
        [b, y0, zb - 1.25],
        [b, min(y1, hb), zb - 1.25],
        [a, min(y1, ha), za - 1.25],
        rgb,
        LIGHT,
        0.42,
      )
    }
    // Two floors behind it, as pale lines, and a mullion every other metre.
    if (i % 2 === 0) {
      const h = open(a + 0.001)
      if (h > 3.4)
        box(a, 2.2, za - 1.1, 0.16, h - 2.2, 0.16, BAR, BAR, PLAIN, 0.8)
    }
    for (const y of [5.6, 9.2])
      if (min(ha, hb) > y + 0.2)
        quad(
          [a, y, za - 1.05],
          [b, y, zb - 1.05],
          [b, y + 0.28, zb - 1.05],
          [a, y + 0.28, za - 1.05],
          BAR,
          PLAIN,
          0.8,
        )
    // The lip of the roof hangs out over it, with a shadow line underneath.
    wall(13, 13, 13.7, 13.7, 0.5, PALE, PLAIN, 0.9)
    wall(13.7, 13.7, 15.8, 15.8, 1.5, WALL, PLAIN, 0.75)
    quad(
      [a, 13.7, za],
      [b, 13.7, zb],
      [b, 13.7, zb + 1.5],
      [a, 13.7, za + 1.5],
      SHADE,
      PLAIN,
      0.3,
    )
    quad(
      [a, 15.8, za + 1.5],
      [b, 15.8, zb + 1.5],
      [b, 15.8, zb + 0.9],
      [a, 15.8, za + 0.9],
      PALE,
      PLAIN,
      0.95,
    )
    quad(
      [b, DECK, zb + 0.9],
      [a, DECK, za + 0.9],
      [a, 15.8, za + 0.9],
      [b, 15.8, zb + 0.9],
      SHADE,
      PLAIN,
      0.5,
    )
    // The roof, in bands of pavers.
    const lawn = abs((a + b) / 2) > 26 && abs((a + b) / 2) < 58
    for (const [z0, z1, rgb] of [
      [BACK, -12, FLOOR],
      [-12, 6, lawn ? LEAF : FLOOR],
    ] as const)
      quad(
        [a, DECK, z1],
        [b, DECK, z1],
        [b, DECK, z0],
        [a, DECK, z0],
        rgb,
        PLAIN,
        0.55,
      )
    quad(
      [a, DECK, za + 0.9],
      [b, DECK, zb + 0.9],
      [b, DECK, 6],
      [a, DECK, 6],
      i % 8 < 4 ? FLOOR : 0xcfbda2,
      PLAIN,
      0.55,
    )
  }
  // A pier between each arch and the next, coming down to a point.
  for (let i = 0; i <= ARCHES; i++) {
    const u = -HALF + i * span,
      z = bow(u)
    box(u, -3, z - 0.3, 1.5, 6.4, 1.6, PALE, PALE, PLAIN, 0.75)
    ring(u, 13.95, z + 1.62, 0.7, 0.7, 0.1, 0xc9a23a, 0xc9a23a, 10, PLAIN, 0.9)
  }
  // Saucers of light along the edge.
  const lamp = (u: number, y: number, z: number, r = 1) => {
    ring(u, y, z, 0.3 * r, 0.3 * r, 0.7 * r, WALL, 0, 8, PLAIN, 0.6)
    ring(
      u,
      y + 0.7 * r,
      z,
      0.5 * r,
      1.25 * r,
      0.4 * r,
      PALE,
      PALE,
      14,
      PLAIN,
      0.8,
    )
    ring(u, y + 1.1 * r, z, 0.72 * r, 0.6 * r, 0.34 * r, LAMP, 0, 12, LIGHT, 1)
    ring(
      u,
      y + 1.44 * r,
      z,
      0.6 * r,
      0.2 * r,
      0.3 * r,
      LAMP,
      LAMP,
      12,
      LIGHT,
      1,
    )
  }
  for (let i = 0; i <= 12; i++) {
    const u = -60 + i * 10
    lamp(u, 15.8, bow(u) + 1.1)
  }
  // ----------------------------------------------- the street side and ends
  // John Nolen Drive runs under the back of it.
  box(
    0,
    5.2,
    (BACK - 8) / 2,
    HALF * 2,
    DECK - 5.2,
    -8 - BACK,
    WALL,
    FLOOR,
    PLAIN,
    0.45,
  )
  box(0, -3, -4, HALF * 2, 9, 12, SHADE, SHADE, PLAIN, 0.35)
  for (const s of [-1, 1]) {
    box(s * (HALF - 0.5), 2, 5, 1, DECK - 2, 26, WALL, WALL, PLAIN, 0.55)
    quad(
      ...((s > 0
        ? [
            [HALF, -3, 18],
            [HALF, -3, -8],
            [HALF, DECK, -8],
            [HALF, DECK, 18],
          ]
        : [
            [-HALF, -3, -8],
            [-HALF, -3, 18],
            [-HALF, DECK, 18],
            [-HALF, DECK, -8],
          ]) as [V, V, V, V]),
      WALL,
      PLAIN,
      0.55,
    )
  }
  for (let i = 0; i < 16; i++) {
    const u = -60 + i * 8
    // Portholes over the road, with a rim round each.
    for (const [r, o, rgb, kind] of [
      [1.7, 0.1, PALE, PLAIN],
      [1.3, 0.2, 0x7ad0d6, LIGHT],
    ] as const)
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * PI * 2,
          b = ((j + 1) / 8) * PI * 2
        quad(
          [u + cos(b) * r, 9.6 + sin(b) * r, BACK - o],
          [u + cos(a) * r, 9.6 + sin(a) * r, BACK - o],
          [u, 9.6, BACK - o],
          [u, 9.6, BACK - o],
          rgb,
          kind,
          0.7,
        )
      }
  }
  for (const s of [-1, 1])
    box(
      s * (HALF / 2 + 4.2),
      DECK,
      BACK + 0.4,
      HALF - 8.4,
      1,
      0.8,
      WALL,
      PALE,
      PLAIN,
      0.7,
    )
  // The way in from the road: a glass front under a round canopy.
  box(-40, -0.4, BACK - 0.3, 9, 4.6, 0.5, PALE, PALE, PLAIN, 0.7)
  for (let i = 0; i < 4; i++)
    box(-43 + i * 2, -0.2, BACK - 0.6, 1.7, 3.7, 0.2, GLASS, GLASS, LIGHT, 0.55)
  ring(-40, 4.3, BACK - 1, 5, 5, 0.6, PALE, PALE, 22, PLAIN, 0.9)
  // ------------------------------------------------- drums, domes and ramps
  for (const s of [-1, 1]) {
    const drum = (u: number, z: number, r: number, h: number) => {
      ring(u, -3, z, r, r, h + 3, WALL, 0, 28, PLAIN, 0.55)
      for (const y of [4.4, 8.6, 12.4])
        if (y < h - 1)
          ring(u, y, z, r + 0.12, r + 0.12, 0.5, PALE, 0, 28, PLAIN, 0.85)
      // A strip of glass right round, and a brim over it.
      ring(u, h - 2.6, z, r + 0.08, r + 0.08, 1.5, GLASS, 0, 28, LIGHT, 0.5)
      ring(u, h, z, r + 0.9, r + 0.9, 0.7, PALE, PALE, 28, PLAIN, 0.9)
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 12,
          b = ((i + 1) * PI) / 12
        ring(
          u,
          h + 0.7 + sin(a) * r * 0.42,
          z,
          r * cos(a),
          max(0.05, r * cos(b)),
          (sin(b) - sin(a)) * r * 0.42,
          0xf2e6cf,
          0,
          28,
          PLAIN,
          0.7,
        )
      }
      ring(
        u,
        h + 0.7 + r * 0.42,
        z,
        0.5,
        0.3,
        1.4,
        0xc9a23a,
        0xc9a23a,
        8,
        LIGHT,
        0.9,
      )
    }
    drum(s * (HALF + 5), 9, 7.4, 17.4)
    drum(s * (HALF + 6), -13, 6, 16.2)
    // The ramp: turns of parapet, with the dark showing between them.
    const u = s * 94,
      z = -8,
      R = 14.5,
      turns = 5
    ring(u, -3, z, 5.4, 5.4, 19, SHADE, SHADE, 20, PLAIN, 0.4)
    for (let i = 0; i < turns * 32; i++) {
      const a = (i / 32) * PI * 2 * s,
        b = ((i + 1) / 32) * PI * 2 * s,
        y = (i / 32) * 3.1 - 0.4,
        y2 = ((i + 1) / 32) * 3.1 - 0.4,
        p = (r: number, q: number, h: number): V => [
          u + cos(q) * r,
          h,
          z + sin(q) * r,
        ],
        // Whichever way it winds, the face has to look outwards.
        [c, d, h, g] = s > 0 ? [b, a, y2, y] : [a, b, y, y2]
      void d
      quad(
        p(R, c, h),
        p(R, s > 0 ? a : b, g),
        p(R, s > 0 ? a : b, g + 1.25),
        p(R, c, h + 1.25),
        i % 8 < 4 ? WALL : PALE,
        PLAIN,
        0.7,
      )
      quad(
        p(R, s > 0 ? a : b, g + 1.25),
        p(R, c, h + 1.25),
        p(R - 0.6, c, h + 1.25),
        p(R - 0.6, s > 0 ? a : b, g + 1.25),
        PALE,
        PLAIN,
        0.9,
      )
      // The road itself, from above.
      quad(
        p(R, s > 0 ? a : b, g + 0.1),
        p(R, c, h + 0.1),
        p(5.4, c, h + 0.1),
        p(5.4, s > 0 ? a : b, g + 0.1),
        0x8d8492,
        PLAIN,
        0.3,
      )
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2
      box(
        u + cos(a) * (R - 0.8),
        -3,
        z + sin(a) * (R - 0.8),
        0.7,
        17,
        0.7,
        SHADE,
        SHADE,
        PLAIN,
        0.4,
      )
    }
    lamp(u, 16, z, 2)
    // Decks of parking between it and the hall, over the road.
    for (let i = 0; i < 3; i++) {
      const y = 5 + i * 3.6
      box(s * 76, y, -24, 26, 1.3, 18, WALL, 0x8d8492, PLAIN, 0.55)
      box(s * 76, y + 1.3, -24, 25, 2.3, 17, 0x3a3450, 0x3a3450, PLAIN, 0.1)
      for (let j = 0; j < 5; j++)
        box(
          s * (65.5 + j * 5.2),
          y + 1.3,
          -32.6,
          0.6,
          2.3,
          0.6,
          PALE,
          PALE,
          PLAIN,
          0.6,
        )
    }
    box(s * 76, 15.4, -24, 26, 0.9, 18, WALL, FLOOR, PLAIN, 0.6)
  }
  // ------------------------------------------------------------ on the roof
  // A fountain in a saucer, wide enough to read from the Capitol.
  ring(0, DECK, 4, 5.2, 7.4, 1, PALE, 0, 32, PLAIN, 0.85)
  ring(0, DECK + 0.55, 4, 6.6, 6.6, 0.05, 0x6fc4dc, 0x6fc4dc, 32, LIGHT, 0.55)
  for (let i = 0; i < 5; i++) {
    const a = (i * PI) / 10,
      b = ((i + 1) * PI) / 10
    ring(
      0,
      DECK + 0.6 + sin(a) * 2.4,
      4,
      3 * cos(a),
      max(0.05, 3 * cos(b)),
      (sin(b) - sin(a)) * 2.4,
      i % 2 ? 0xc8f0f4 : 0x9fdfe8,
      0,
      20,
      LIGHT,
      0.7,
    )
  }
  for (const s of [-1, 1]) {
    // The way down, in a round pavilion each side, and the café in one.
    const u = s * 19
    ring(
      u,
      DECK,
      -20,
      5,
      5,
      3.4,
      s < 0 ? GLASS : WALL,
      0,
      22,
      s < 0 ? LIGHT : PLAIN,
      0.5,
    )
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2
      box(
        u + cos(a) * 5.1,
        DECK,
        -20 + sin(a) * 5.1,
        0.5,
        3.4,
        0.5,
        PALE,
        PALE,
        PLAIN,
        0.8,
      )
    }
    ring(u, DECK + 3.4, -20, 6.4, 6.4, 0.6, PALE, PALE, 22, PLAIN, 0.9)
    ring(u, DECK + 4, -20, 5, 0.4, 1.7, 0xf2e6cf, 0, 22, PLAIN, 0.7)
    // Round planters of prairie, and benches that follow them.
    for (const [a, z, r] of [
      [34, -3, 4.4],
      [50, -4, 3.6],
      [42, 12, 3],
      [30, 18, 2.4],
      [14, 20, 2.2],
    ]) {
      ring(s * a, DECK, z, r, r + 0.3, 0.9, WALL, 0x5a4034, 20, PLAIN, 0.7)
      for (let j = 0; j < 16; j++) {
        const q = rand() * PI * 2,
          m = sqrt(rand()) * (r - 0.4),
          h = 0.5 + rand() * 1.1
        box(
          s * a + cos(q) * m,
          DECK + 0.8,
          z + sin(q) * m,
          0.5,
          h,
          0.5,
          [LEAF, 0x6aa85a, 0xe8b84a, 0xc86a9a, 0x7a9a4a][floor(rand() * 5)],
          undefined,
          PLAIN,
          0.4,
        )
      }
    }
    // Café tables with umbrellas.
    for (let i = 0; i < 6; i++) {
      const x = s * (12 + (i % 3) * 5),
        z = -9 + floor(i / 3) * 5
      ring(x, DECK, z, 0.12, 0.12, 2.3, PALE, 0, 6, PLAIN, 0.7)
      ring(x, DECK + 0.75, z, 0.7, 0.7, 0.1, PALE, PALE, 12, PLAIN, 0.8)
      ring(
        x,
        DECK + 2,
        z,
        1.5,
        0.1,
        0.6,
        i % 2 ? 0xc5203a : 0x7addd6,
        0,
        8,
        PLAIN,
        0.6,
      )
    }
    for (const z of [-28, -14, 0]) lamp(s * 62, DECK, z, 1.1)
  }
  // Otis Redding's bench, on the west side, looking at the water he fell into.
  box(-20, DECK, 25, 3.4, 0.5, 0.9, 0x6a6474, 0x8a8494, PLAIN, 0.5)
  box(-20, DECK + 0.5, 25.4, 2.2, 1, 0.16, 0x4a4456, 0xc9a23a, PLAIN, 0.6)
  // ------------------------------------- the walk out from Olin Terrace
  // Level with the street up the hill, so the garden is only a stroll away.
  const y = base + DECK * LIFT,
    [ex, ez] = mononaAt(0, -98),
    top = max(y, height(ex, ez)),
    L = -98 - BACK,
    parts = 13
  for (let i = 0; i < parts; i++) {
    const v0 = BACK + (L * i) / parts,
      v1 = BACK + (L * (i + 1)) / parts,
      h0 = DECK + ((top - y) / LIFT) * (i / parts),
      h1 = DECK + ((top - y) / LIFT) * ((i + 1) / parts)
    quad(
      [-8, h0, v0],
      [8, h0, v0],
      [8, h1, v1],
      [-8, h1, v1],
      i % 2 ? FLOOR : 0xcfbda2,
      PLAIN,
      0.6,
    )
    for (const s of [-1, 1]) {
      const m = (v0 + v1) / 2,
        h = (h0 + h1) / 2
      box(
        s * 8,
        h - 1.4,
        m,
        0.7,
        2.4,
        abs(v1 - v0) + 0.02,
        WALL,
        PALE,
        PLAIN,
        0.7,
      )
      if (i % 3 === 1) lamp(s * 8, h + 1, m, 0.8)
      const [px, pz] = mononaAt(s * 7, m),
        g = (height(px, pz) - base) / LIFT
      if (i % 3 === 2 && g < h - 3)
        box(s * 6.6, g - 1, m, 1.2, h - g, 1.2, SHADE, SHADE, PLAIN, 0.4)
    }
    quad(
      [-8, h1 - 0.6, v1],
      [8, h1 - 0.6, v1],
      [8, h0 - 0.6, v0],
      [-8, h0 - 0.6, v0],
      SHADE,
      PLAIN,
      0.2,
    )
  }
  void WINDOWS
  k.reset()
}
