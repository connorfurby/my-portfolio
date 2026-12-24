// The Bakke Recreation & Wellbeing Center, outside and in. The outline is from
// OpenStreetMap and the rooms follow photos: a stone base under bronze panels
// and long bands of glass, a wood-ceilinged lobby, four floors of fitness around
// an open atrium with slatted balconies and a folded white stair, the climbing
// wall, the ring-lit Orbit beside the red track, the courts, Sub-Zero Ice Center
// and the Cove Pool. Rooms are placed so one camera can pass through them all.
import { tools, type Cell, type Kit } from "./avenue"
const { sin, cos, max, min, PI, hypot, round, abs, atan2 } = Math
type P2 = [number, number]
type P3 = [number, number, number]
// World height of the ground floor, and metres between floors.
export const FLOOR = 8,
  STORY = 5
export const inside = (level: number) => FLOOR + level * STORY * 1.3
// The atrium opening, and the track around it on the top floor.
// The climbing wall rises through both upper floors here, seen from the well.
export const climb = (a: number) => {
  const t = ((a / Math.PI) % 2) + (a < 0 ? 2 : 0)
  return t > 1.225 && t < 1.655
}
export const WELL = { x: -2992, z: -275, w: 27, d: 16 }
export const RINK = { x: -2894.5, z: -261, w: 30.5, d: 13 }
export const POOL = { x0: -2929, x1: -2907, z0: -326, z1: -299 }
const HALL = { x0: -3033, x1: -2938, z0: -300, z1: -247 }
const INSIDE = 4
export const onBakke = (x: number, z: number) =>
  x > -3052 && x < -2826 && z > -346 && z < -190

// The climbing wall: a grid of corners, each sticking out as far as it likes.
const CRAG = { z: -298, x0: -3016, x1: -2985, cols: 13, rows: 7 },
  jut = (i: number, j: number) => {
    const v = Math.sin(i * 12.9 + j * 78.2) * 43758.5
    return 0.3 + (v - Math.floor(v)) * 1.7 + (i > 6 ? 0.9 : 0)
  }
// How high something up there really stands, and how far out the face is.
export const tall = (y: number) => FLOOR + y * 1.3
export function scarp(x: number, y: number) {
  const u = Math.max(
      0,
      Math.min(
        CRAG.cols - 0.001,
        ((x - CRAG.x0) / (CRAG.x1 - CRAG.x0)) * CRAG.cols,
      ),
    ),
    v = Math.max(
      0,
      Math.min(
        CRAG.rows - 0.001,
        (((y - FLOOR) / 1.3 - 10.3) * CRAG.rows) / 9.4,
      ),
    ),
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    o = jut(i, j),
    c = jut(i + 1, j + 1)
  // Two flat triangles to a square, split from the top left to the bottom right.
  return (
    CRAG.z +
    (a + b < 1
      ? o + (jut(i + 1, j) - o) * a + (jut(i, j + 1) - o) * b
      : c + (jut(i, j + 1) - c) * (1 - a) + (jut(i + 1, j) - c) * (1 - b))
  )
}
export function buildBakke(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, quad, box, ring } = k
  const { pick, sign, up } = tools(k)
  k.place(0, 0, 0, FLOOR)
  const wood = [0xc08a52, 0xb07a46, 0xcc9860],
    pale = 0xb8b0be,
    white = 0xc6bed0,
    charcoal = 0x3a3648,
    rubber = 0x6a6676,
    steel = 0xaaa4b6,
    stoneTones = [0xa89878, 0xb2a284, 0x9c8c70, 0xae9c7c],
    bronze = [0x5f4a4e, 0x6a5458, 0x57444a, 0x735c60, 0x634e52],
    copper = 0xa85a34,
    glass = 0x3f6f84
  const wall = (
    [a, b]: P2,
    [c, d]: P2,
    y0: number,
    y1: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], rgb, kind, glow)
  const slab = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], rgb, kind, glow)
  const lid = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], rgb, kind, glow)
  const prop = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => box(x, y, z, w, h, d, rgb, rgb, kind, glow)
  // A flat disc, for lights and court circles.
  const disc = (
    x: number,
    y: number,
    z: number,
    r: number,
    rgb: number,
    kind = LIGHT,
    glow = 1,
    hole = 0,
    n = 14,
  ) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2,
        b = ((i + 1) / n) * PI * 2,
        p = (t: number, q: number): P3 => [x + cos(t) * q, y, z + sin(t) * q]
      quad(p(b, r), p(a, r), p(a, hole), p(b, hole), rgb, kind, glow)
    }
  }
  // Splits a run of wall into panels, each painted by its own rule.
  const strip = (
    pts: P2[],
    y0: number,
    y1: number,
    wide: number,
    paint: (u: number, i: number) => Cell | null,
  ) => {
    let u = 0,
      n = 0
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i - 1],
        [c, d] = pts[i],
        l = hypot(c - a, d - b),
        m = max(1, round(l / wide))
      for (let j = 0; j < m; j++, n++) {
        const cell = paint(u + (l * j) / m, n)
        if (!cell) continue
        const p = (t: number): P2 => [a + (c - a) * t, b + (d - b) * t]
        wall(p(j / m), p((j + 1) / m), y0, y1, cell[0], cell[1], cell[2])
      }
      u += l
    }
  }
  const arc = (
    x: number,
    z: number,
    r: number,
    from: number,
    to: number,
    n = 8,
  ): P2[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / n
      return [x + cos(a) * r, z + sin(a) * r]
    })
  // Mullions with nothing between them, so each side sees the other.
  const mullions = (
    a: P2,
    b: P2,
    y0: number,
    y1: number,
    gap = 2.6,
    skip: (at: number) => boolean = () => false,
    rgb = 0x8a7f86,
  ) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]),
      n = max(1, round(l / gap)),
      turn = abs(b[0] - a[0]) > abs(b[1] - a[1])
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n,
        z = a[1] + ((b[1] - a[1]) * i) / n
      if (!skip(turn ? x : z)) prop(x, y0, z, 0.16, y1 - y0, 0.16, rgb)
    }
    for (
      let y = y0;
      y <= y1 + 0.01;
      y += (y1 - y0) / max(1, round((y1 - y0) / 2.6))
    )
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          x = a[0] + (b[0] - a[0]) * t,
          z = a[1] + (b[1] - a[1]) * t
        if (skip(turn ? x : z)) continue
        if (turn) prop(x, y - 0.06, z, l / n, 0.12, 0.12, rgb)
        else prop(x, y - 0.06, z, 0.12, 0.12, l / n, rgb)
      }
  }

  // ---------------------------------------------------------------- outside
  // The low two floors, then the glassy top set back behind terraces.
  const south: P2[] = [
      [-3033, -292],
      [-3033, -234],
      ...arc(-3023, -234, 10, PI, PI / 2),
      [-3002, -224],
      ...arc(-3002, -236, 12, PI / 2, 0),
      [-2990, -246],
    ],
    east: P2[] = [
      [-2941, -246],
      ...arc(-2929, -236, 12, PI, PI / 2),
      [-2846, -224],
      [-2839, -226],
      [-2839, -336],
      [-2976, -336],
      [-2976, -300],
    ],
    tiles = (list: number[]) => (): Cell => [pick(list), PLAIN, 0.34]
  for (const line of [south, east]) {
    for (let y = -4; y < 5; y += 1.5)
      strip(line, y, min(5.2, y + 1.5), 2.6, tiles(stoneTones))
    strip(line, 5.2, 6.6, 1.3, tiles(bronze))
    strip(line, 9.8, 11.2, 1.3, tiles(bronze))
  }
  // Second-floor glass: long ribbons between stretches of panel.
  const ribbon =
    (glassy: (u: number) => boolean) =>
    (u: number): Cell =>
      glassy(u)
        ? rand() < 0.42
          ? [0xffdfae, LIGHT, 0.75]
          : [glass, PLAIN, 0.5]
        : [pick(bronze), PLAIN, 0.34]
  strip(
    south.slice(1),
    6.6,
    9.8,
    1.3,
    ribbon((u) => u > 22),
  )
  strip(
    east,
    6.6,
    9.8,
    1.3,
    ribbon((u) => u < 14 || (u > 78 && u < 96) || (u > 130 && u < 190)),
  )
  // Ground-floor windows in the stone, to the left of the doors.
  strip(
    [
      [-3016, -223.8],
      [-3002, -223.8],
    ],
    1,
    4,
    1.4,
    (_, i) => (i % 3 ? [0xffdfae, LIGHT, 0.75] : [glass, PLAIN, 0.5]),
  )
  for (let x = -3033; x < -2839; x += 1.4)
    if ((x < -3001 && x > -3022) || (x > -2929 && x < -2842))
      prop(x, 6.6, -223.86, 0.12, 3.2, 0.1, 0x3a3038, PLAIN, 0.1)
  // The corrugated screen by the corner.
  for (let x = -2927; x < -2908; x += 0.5)
    prop(x, 6.2, -223.7, 0.26, 4, 0.2, x % 1 ? 0x54424a : 0x443640, PLAIN, 0.1)
  // Name on the stone, in dark letters.
  sign(
    "BAKKE RECREATION",
    -2898,
    3.1,
    -223.7,
    0.26,
    0x2b2030,
    [1, 0],
    PLAIN,
    0.1,
  )
  sign(
    "WELLBEING CENTER",
    -2898,
    1.3,
    -223.7,
    0.22,
    0x2b2030,
    [1, 0],
    PLAIN,
    0.1,
  )
  // Terraces, then the upper floors with a copper soffit under a deep eave.
  slab(-3032, -2990, -236, -224, 11.2, 0x7a7484, PLAIN)
  slab(-2941, -2840, -238, -225, 11.2, 0x5f7a58, PLAIN)
  slab(-3032, -2940, -248, -235, 11.2, 0x7a7484, PLAIN)
  const crown: P2[] = [
    [-3031, -290],
    [-3031, -244],
    ...arc(-3021, -244, 10, PI, PI / 2),
    [-2990, -234],
    [-2962, -240],
    [-2938, -239],
    [-2841, -236],
    [-2841, -334],
    [-2976, -334],
  ]
  strip(crown, 11.2, 12, 1.3, tiles(bronze))
  strip(crown.slice(1), 12, 19, 1.4, (u, i) =>
    (u > 52 && u < 60) || (u > 100 && u < 130) || (u > 156 && u < 250)
      ? [pick(bronze), PLAIN, 0.34]
      : rand() < 0.4
        ? [pick([0xffe2b4, 0xffd49a, 0xf2c890]), LIGHT, 0.7]
        : [i % 2 ? glass : 0x4a7f92, PLAIN, 0.5],
  )
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = crown[i - 1],
      [c, d] = crown[i],
      l = hypot(c - a, d - b),
      nx = -(d - b) / l,
      nz = (c - a) / l,
      p = (t: number, q: number): P2 => [
        a + (c - a) * t + nx * q,
        b + (d - b) * t + nz * q,
      ],
      A = p(0, 1.8),
      B = p(1, 1.8)
    quad(
      [a, 19, b],
      [c, 19, d],
      [B[0], 19, B[1]],
      [A[0], 19, A[1]],
      copper,
      PLAIN,
      0.5,
    )
    wall(A, B, 18.9, 19.3, copper, PLAIN, 0.5)
    wall(A, B, 19.3, 21.2, pick(bronze), PLAIN, 0.34)
  }
  // Roof.
  slab(-3033, -2838, -336, -233, 21.2, 0x4a4454, PLAIN)
  for (let i = 0; i < 9; i++)
    prop(-3010 + i * 19, 21.2, -290 + (i % 3) * 14, 5, 2, 4, 0x6a6476, PLAIN)
  // The canopy, wood underneath, over the doors.
  slab(-2992, -2940, -247, -236, 6.8, 0x6a5458, PLAIN)
  lid(-2992, -2940, -247, -236, 5.3, 0xa8683c, PLAIN, 0.5)
  wall([-2992, -236], [-2940, -236], 5.3, 6.8, 0x6a5458, PLAIN, 0.34)
  wall([-2992, -236], [-2940, -236], 5.2, 5.5, copper, PLAIN, 0.6)
  for (let x = -2988; x < -2942; x += 5)
    for (const z of [-239, -243]) disc(x, 5.28, z, 0.32, 0xffe5aa)
  strip(
    [
      [-2990, -246],
      [-2941, -246],
    ],
    6.8,
    11.2,
    1.4,
    (_, i) => (i % 3 ? [glass, PLAIN, 0.5] : [0xffdfae, LIGHT, 0.75]),
  )
  // The glazed front either side of the open doors.
  const door = (x: number) => abs(x + 2965) < 5.4
  mullions([-2990, -246], [-2941, -246], 0, 5.3, 1.75, door, 0x54444a)
  // The plaza: pale paving, stone-edged planters, bollard lights, bike racks.
  const pave = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    rgb: number,
    lift = 0,
  ) => {
    const n = max(1, round((x1 - x0) / 8)),
      m = max(1, round((z1 - z0) / 6))
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const at = (u: number, v: number): P3 => {
          const x = x0 + ((x1 - x0) * u) / n,
            z = z0 + ((z1 - z0) * v) / m,
            // Rises from the road to the doors.
            t = min(1, max(0, (-212 - z) / 14))
          return [
            x,
            (up(x, -210) - FLOOR / 1.3 + 0.36) * (1 - t) - 0.06 * t + lift,
            z,
          ]
        }
        quad(
          at(i, j + 1),
          at(i + 1, j + 1),
          at(i + 1, j),
          at(i, j),
          rgb,
          PAVE,
          0.12,
        )
      }
  }
  pave(-3040, -2834, -236, -210, 0x9d95a8)
  pave(-2990, -2941, -247, -236, 0xa8a0b2, 0.02)
  for (const [x, z, r] of [
    [-2982, -226, 6],
    [-2944, -221, 4.4],
    [-3010, -217, 4],
  ]) {
    ring(x, -0.6, z, r, r, 1.3, 0xb09c7c, 0x4a4038, 18, PLAIN, 0.1)
    ring(x, 0.6, z, r - 0.7, r - 0.7, 0.16, 0x4f6a50, 0x4f6a50, 18, PLAIN, 0.1)
    for (let i = 0; i < r * 3; i++) {
      const a = rand() * PI * 2,
        q = rand() * (r - 1.2)
      prop(
        x + cos(a) * q,
        0.7,
        z + sin(a) * q,
        0.7,
        0.4 + rand() * 0.9,
        0.7,
        pick([0x4a7a58, 0x5f8a54, 0xc87a4a, 0xd8b060]),
        PLAIN,
        0.2,
      )
    }
  }
  for (let x = -3028; x < -2844; x += 11) {
    if (abs(x + 2965) < 9) continue
    prop(x, -0.4, -214, 0.24, 3.6, 0.24, 0x2b2440, PLAIN)
    prop(x, 2.2, -214, 0.3, 1.2, 0.3, 0xfff0d0, LIGHT, 1)
  }
  for (let x = -2920; x < -2850; x += 1.6) {
    prop(x, -0.1, -221, 0.07, 0.8, 0.9, 0x8a8098, PLAIN)
    if (rand() < 0.6) {
      const c = pick([0xb8283a, 0x3b7fc0, 0x3f9a6a, 0xe0a526])
      prop(x + 0.4, 0.4, -221, 0.1, 0.14, 1.4, c, PLAIN, 0.3)
      for (const q of [-0.5, 0.5])
        prop(x + 0.4, 0, -221 + q, 0.08, 0.6, 0.6, 0x2b2440, PLAIN)
    }
  }

  // ------------------------------------------------------------------ lobby
  // Terrazzo with chips in it, a wood ceiling with three lines of light, and a
  // white desk against dark stone.
  slab(-2992, -2938, -262, -246, 0.02, 0xb8b2be)
  for (let i = 0; i < 260; i++) {
    const x = -2990 + rand() * 50,
      z = -261 + rand() * 14,
      s = 0.1 + rand() * 0.16
    slab(
      x,
      x + s,
      z,
      z + s,
      0.04,
      pick([0x8a8494, 0xd8d2dc, 0x6a6476, 0xc8a878]),
    )
  }
  for (let i = 0; i < 18; i++)
    lid(
      -2990 + i * 2.9,
      -2987.1 + i * 2.9,
      -258,
      -246,
      5,
      pick([0x9a6a40, 0xa87848, 0x8c5f38]),
    )
  for (const x of [-2982, -2965, -2948])
    lid(x - 0.2, x + 0.2, -257, -247, 4.96, 0xfff4e0, LIGHT, 1)
  wall([-2992, -258], [-2938, -258], 5, 6.4, white)
  // The west wall of the lobby is stone, with the desk in a dark alcove.
  for (let y = 0; y < 5; y += 1.25)
    strip(
      [
        [-2990, -258],
        [-2990, -246],
      ],
      y,
      y + 1.25,
      2,
      () => [pick(stoneTones), INSIDE],
    )
  wall([-2989.9, -256], [-2989.9, -248.4], 0, 3.9, charcoal)
  prop(-2984, 0, -252, 2.4, 1.2, 7, white)
  prop(-2984, 1.2, -252, 2.8, 0.12, 7.4, 0xb8b0c0)
  for (const z of [-254.4, -252, -249.6]) {
    prop(-2984.4, 1.32, z, 0.12, 0.7, 1, 0x2b2838)
    prop(-2984.6, 1.4, z, 0.06, 0.54, 0.84, 0x7fc8e8, LIGHT, 0.8)
  }
  const plane = (
    text: string,
    x: number,
    y: number,
    z: number,
    px: number,
    rgb: number,
    dir: number[],
  ) => sign(text, x, y, z, px, rgb, dir, LIGHT, 0.95)
  plane("BAKKE", -2989.8, 2.9, -252, 0.2, 0xffffff, [0, -1])
  // East side: the way to the ice.
  for (let y = 0; y < 5; y += 1.25)
    strip(
      [
        [-2938.2, -246],
        [-2938.2, -262],
      ],
      y,
      y + 1.25,
      2,
      () => [pick(stoneTones), INSIDE],
    )
  prop(-2938.6, 0, -254, 0.4, 3.6, 5, 0x2b2838)
  plane("SUB ZERO", -2938.9, 2.5, -254, 0.13, 0x9fd8f0, [0, 1])
  for (const [x, z] of [
    [-2944, -250],
    [-2944, -253.4],
  ]) {
    prop(x, 0, z, 2, 0.5, 1.2, 0x3f7a9a)
    prop(x, 0.5, z + 0.5, 2, 0.6, 0.24, 0x3f7a9a)
  }

  // ----------------------------------------------------------------- atrium
  const { x: wx, z: wz, w: ww, d: wd } = WELL,
    around = (a: number, s = 1): P2 => [
      wx + cos(a) * ww * s,
      wz + sin(a) * wd * s,
    ],
    // Where a line from the middle leaves the hall.
    edge = (a: number): P2 => {
      const c = cos(a),
        s = sin(a),
        t = min(
          abs(c) < 1e-6 ? 1e9 : ((c > 0 ? HALL.x1 : HALL.x0) - wx) / c,
          abs(s) < 1e-6 ? 1e9 : ((s > 0 ? HALL.z1 : HALL.z0) - wz) / s,
        )
      return [wx + c * t, wz + s * t]
    }
  slab(HALL.x0, -2938, HALL.z0, -258, 0, rubber)
  const N = 96
  for (let level = 1; level <= 4; level++) {
    const y = level * STORY,
      top = level === 4
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2,
        b = ((i + 1) / N) * PI * 2
      if (top) break
      const [A, B, C, D] = [around(a), around(b), edge(b), edge(a)]
      // The climbing wall takes both upper floors on the north side.
      const gap = level === 3 && climb(a + 0.01)
      if (!gap) {
        quad(
          [A[0], y, A[1]],
          [D[0], y, D[1]],
          [C[0], y, C[1]],
          [B[0], y, B[1]],
          level === 3 ? 0x5f5b6c : 0x4f4b5e,
          INSIDE,
        )
        quad(
          [B[0], y - 0.7, B[1]],
          [C[0], y - 0.7, C[1]],
          [D[0], y - 0.7, D[1]],
          [A[0], y - 0.7, A[1]],
          white,
          INSIDE,
        )
      }
      // Slats of oak and pale maple around the edge.
      if (!gap)
        for (let j = 0; j < 3; j++) {
          const u = a + ((b - a) * j) / 3,
            v = a + ((b - a) * (j + 1)) / 3,
            m = u + (v - u) * 0.62
          wall(
            around(u, 0.995),
            around(m, 0.995),
            y - 1.15,
            y + 0.3,
            pick(wood),
          )
          wall(around(m, 1.004), around(v, 1.004), y - 1.15, y + 0.3, pale)
        }
      const p = around(a, 1.01),
        q = around(b, 1.01)
      if (!gap) {
        wall(p, q, y + 1.34, y + 1.44, steel)
        if (i % 1 === 0)
          for (const t of [0, 0.5]) {
            const e = around(a + (b - a) * t, 1.01)
            prop(e[0], y + 0.3, e[1], 0.07, 1.06, 0.07, steel)
          }
      }
    }
    // Round lights in every ceiling.
    if (level < 5)
      for (let i = 0; i < 70; i++) {
        const a = rand() * PI * 2,
          [ex, ez] = edge(a),
          [ix, iz] = around(a, 1.12),
          t = rand()
        if (level === 4) continue
        disc(
          ix + (ex - ix) * t,
          y - 0.72,
          iz + (ez - iz) * t,
          0.2 + rand() * 0.35,
          0xfff6e4,
          LIGHT,
          1,
          0,
          8,
        )
      }
  }
  // Roof deck with white joists, ducts and hanging lamps.
  lid(HALL.x0, HALL.x1, HALL.z0, HALL.z1, 20.7, 0x837b92)
  for (let x = -3030; x < -2938; x += 4)
    prop(x, 19.9, -273.5, 0.4, 0.8, 53, white)
  for (const z of [-290, -256]) {
    for (let i = 0; i < 24; i++)
      ring(-3030 + i * 4, 18.6, z, 0.01, 0.01, 0.01, white)
    prop(-2986, 18.7, z, 92, 1.1, 1.1, 0xc8c2d0)
  }
  for (let x = -3026; x < -2942; x += 7)
    for (const z of [-294, -284, -266, -254]) {
      prop(x, 18.2, z, 0.06, 2, 0.06, steel)
      prop(x, 17.8, z, 0.34, 0.7, 0.34, 0xfff4dc, LIGHT, 1)
    }
  // White columns, dark at the foot.
  for (const [x, z] of [
    [-3020.5, -291],
    [-2981, -294],
    [-2974, -293],
    [-3022, -262],
    [-2958, -262],
    [-3000, -257],
    [-2956, -284],
  ] as P2[]) {
    ring(x, 0, z, 0.8, 0.8, 20.6, white, 0, 12, INSIDE)
    ring(x, 0, z, 0.86, 0.86, 1, charcoal, 0, 12, INSIDE)
  }
  // Outer walls. Glass runs along the west and north, onto the bay.
  for (let level = 0; level < 4; level++) {
    const y = level * STORY
    for (const [a, b] of [
      [
        [-3032.6, -248],
        [-3032.6, -299],
      ],
      [
        [-3032.6, -299.6],
        [-2977, -299.6],
      ],
    ] as [P2, P2][]) {
      wall(a, b, y, y + 0.8, white)
      wall(a, b, y + 4.2, y + 5, white)
      mullions(a, b, y + 0.8, y + 4.2)
    }
    wall(
      [-2977, -299.6],
      [-2938, -299.6],
      y,
      y + 5,
      level % 2 ? 0x8a8494 : 0xa8a0b0,
    )
    wall(
      [-2990, -247.4],
      [-3033, -247.4],
      y,
      y + 5,
      level > 1 ? 0xb8aa90 : 0xa09aaa,
    )
    if (level) wall([-2938.4, -247.4], [-2990, -247.4], y, y + 5, 0xa09aaa)
  }
  // The east wall, open at the top for the walk to the courts.
  wall([-2938.3, -299], [-2938.3, -258], 0, 15, 0x8f8a9c)
  wall([-2938.3, -288], [-2938.3, -247], 15, 20.7, 0x5a5468)
  for (let i = 0; i < 3; i++) {
    prop(-2938.7, i * 5, -272, 0.4, 3, 3, 0x2b2838)
    prop(-2938.9, i * 5 + 0.1, -272, 0.1, 2.7, 1.3, steel)
  }
  // The folded stair: two flights a floor, wide landings, light underneath.
  const flight = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    z: number,
  ) => {
    const n = 14
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n,
        y = y0 + ((y1 - y0) * i) / n
      prop(
        x,
        y - 0.5,
        z,
        abs(x1 - x0) / n + 0.02,
        0.62 + (y1 - y0) / n,
        2.6,
        i % 2 ? 0xd2ccd8 : white,
      )
    }
    for (const q of [-1.35, 1.35]) {
      quad(
        [x0, y0 - 1, z + q],
        [x1, y1 - 1, z + q],
        [x1, y1 + 0.5, z + q],
        [x0, y0 + 0.5, z + q],
        white,
        INSIDE,
      )
      quad(
        [x0, y0 + 1.4, z + q],
        [x1, y1 + 1.4, z + q],
        [x1, y1 + 1.52, z + q],
        [x0, y0 + 1.52, z + q],
        wood[0],
        INSIDE,
      )
      for (let i = 0; i <= 16; i++) {
        const t = i / 16
        prop(
          x0 + (x1 - x0) * t,
          y0 + (y1 - y0) * t + 0.4,
          z + q,
          0.06,
          1.05,
          0.06,
          steel,
        )
      }
      quad(
        [x0, y0 - 1.02, z + q * 0.7 - 0.12],
        [x1, y1 - 1.02, z + q * 0.7 - 0.12],
        [x1, y1 - 1.02, z + q * 0.7 + 0.12],
        [x0, y0 - 1.02, z + q * 0.7 + 0.12],
        0xfff8ea,
        LIGHT,
        1,
      )
    }
  }
  const landing = (x: number, y: number, z: number, w: number, d: number) => {
    prop(x, y - 0.7, z, w, 0.8, d, white)
    lid(
      x - w / 2 + 0.3,
      x + w / 2 - 0.3,
      z - d / 2 + 0.3,
      z - d / 2 + 0.55,
      y - 0.72,
      0xfff8ea,
      LIGHT,
      1,
    )
    lid(
      x - w / 2 + 0.3,
      x + w / 2 - 0.3,
      z + d / 2 - 0.55,
      z + d / 2 - 0.3,
      y - 0.72,
      0xfff8ea,
      LIGHT,
      1,
    )
    for (let i = -d / 2; i <= d / 2; i += 0.5)
      prop(x + (x < -2980 ? -w / 2 : w / 2), y, z + i, 0.06, 1.15, 0.06, steel)
    prop(x + (x < -2980 ? -w / 2 : w / 2), y + 1.15, z, 0.1, 0.12, d, wood[0])
  }
  for (let level = 0; level < 3; level++) {
    const y = level * STORY
    flight(-2976, y, -2987, y + 2.5, -276.6)
    landing(-2989, y + 2.5, -278.2, 4, 6)
    flight(-2987, y + 2.5, -2976, y + 5, -279.8)
    landing(-2974, y + 5, -278.2, 4, 6)
    // A bridge from the stair to the balcony.
    prop(-2968, y + 4.4, -278.2, 9, 0.6, 3.2, white)
    for (const q of [-1.6, 1.6]) {
      for (let x = -2972; x < -2963.6; x += 0.5)
        prop(x, y + 5, -278.2 + q, 0.06, 1.15, 0.06, steel)
      prop(-2968, y + 6.15, -278.2 + q, 9, 0.1, 0.1, wood[0])
    }
  }
  ring(-2981.5, 0, -278.2, 0.5, 0.5, 18, white, 0, 10, INSIDE)

  // Ground floor: racks, benches, plates, dumbbells along a mirror.
  const rack = (x: number, z: number) => {
    for (const u of [-1, 1])
      for (const v of [-0.8, 0.8])
        prop(x + u, 0, z + v, 0.16, 2.8, 0.16, 0x211d2c)
    for (const v of [-0.8, 0.8]) prop(x, 2.7, z + v, 2.1, 0.14, 0.14, 0x211d2c)
    prop(x, 0.04, z, 2.6, 0.08, 3, pick([0xa87848, 0x3a3648]))
    prop(x, 1.3, z + 0.9, 2.6, 0.07, 0.07, steel)
    for (const u of [-1.2, 1.2]) {
      ring(x + u, 1.32, z + 0.9, 0.01, 0.01, 0.01, steel)
      prop(
        x + u,
        0.98,
        z + 0.9,
        0.18,
        0.7,
        0.7,
        pick([0xb8283a, 0x2f5fa8, 0xe0a526, 0x211d2c]),
      )
    }
    prop(x, 0.45, z, 0.4, 0.12, 1.4, 0x2a2636)
  }
  const bench = (x: number, z: number, y = 0) => {
    prop(x, y + 0.42, z, 0.42, 0.14, 1.5, 0x2a2636)
    prop(x, y, z - 0.5, 0.5, 0.42, 0.1, 0x211d2c)
    prop(x, y, z + 0.5, 0.5, 0.42, 0.1, 0x211d2c)
  }
  for (let i = 0; i < 6; i++)
    for (const z of [-292, -287]) rack(-3027 + i * 5.4, z)
  for (let i = 0; i < 5; i++)
    for (const z of [-267, -262]) bench(-3024 + i * 5, z)
  for (let i = 0; i < 4; i++) rack(-3026 + i * 7, -276)
  for (let i = 0; i < 3; i++) {
    // Cable towers.
    const x = -2968 + i * 9
    prop(x, 0, -291, 0.9, 2.9, 0.9, 0x2a2636)
    prop(x, 0.2, -290.5, 0.5, 2, 0.1, steel)
    prop(x + 2.4, 0, -291, 0.9, 2.9, 0.9, 0x2a2636)
    prop(x + 1.2, 2.8, -291, 3, 0.2, 0.4, 0x2a2636)
  }
  wall([-2994, -247.8], [-3030, -247.8], 0.8, 3.2, 0x9fb4c4, INSIDE, 0)
  for (let x = -3030; x < -2994; x += 0.55)
    for (const y of [0.4, 0.85])
      prop(x, y, -249, 0.34, 0.26, 0.5, x % 1.1 < 0.55 ? 0x211d2c : 0x3a3648)
  prop(-3012, 0, -249, 37, 0.36, 0.9, 0x3a3648)
  for (const x of [-3024, -3012, -3000]) {
    prop(x, 3.4, -248, 3.4, 1.4, 0.2, 0x18162a)
    prop(
      x,
      3.55,
      -248.14,
      3,
      1.1,
      0.06,
      pick([0x3b5fc0, 0x8c2f8a, 0x2f8a9a]),
      LIGHT,
      0.7,
    )
  }
  // Upper floors: treadmills and bikes facing the glass.
  const treadmill = (x: number, y: number, z: number, way: number) => {
    prop(x, y, z, 0.9, 0.24, 2, 0x2a2636)
    for (const q of [-0.42, 0.42])
      prop(x + q, y + 0.2, z + way * 0.8, 0.08, 1.2, 0.1, 0x4a4458)
    prop(x, y + 1.3, z + way * 0.8, 0.9, 0.12, 0.3, 0x2a2636)
    prop(x, y + 1.45, z + way * 0.9, 0.6, 0.44, 0.08, 0x7fc8e8, LIGHT, 0.75)
  }
  for (const y of [5, 10])
    for (let x = -3024; x < -2980; x += 1.9)
      if (y < 10 || x < -3020 || x > -2982) treadmill(x, y, -297, -1)
  for (let z = -292; z < -258; z += 2)
    for (const y of [5, 10]) {
      prop(-3030, y, z, 1.6, 0.3, 0.5, 0x2a2636)
      prop(-3030, y + 0.3, z, 0.3, 0.8, 0.2, 0x4a4458)
      prop(-3030.8, y + 1.1, z, 0.1, 0.4, 0.6, 0x7fc8e8, LIGHT, 0.75)
    }
  // Mt. Mendota: a faceted face with bolted holds, ropes and a deep black mat.
  {
    const { z, x0, x1, cols, rows } = CRAG,
      p = (i: number, j: number): P3 => [
        x0 + ((x1 - x0) * i) / cols,
        10.3 + (j * 9.4) / rows,
        z + jut(i, j),
      ],
      faces = [0xd8d2dc, 0xc8c2ce, 0x9a94a4, 0xe0dae4]
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const c = i === 4 || i + j === 9 ? 0xb82438 : pick(faces)
        quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i, j + 1), c, INSIDE)
        quad(
          p(i + 1, j),
          p(i, j + 1),
          p(i + 1, j + 1),
          p(i + 1, j + 1),
          c === 0xb82438 ? 0xa01f32 : pick(faces),
          INSIDE,
        )
        for (let h = 0; h < 4; h++) {
          const u = rand(),
            v = rand(),
            [a, b, d] = p(i, j),
            [e, , f] = p(i + 1, j + 1),
            s = 0.18 + rand() * 0.36
          prop(
            a + (e - a) * u,
            b + v * 1.2,
            max(d, f) + 0.05,
            s,
            s * 0.8,
            0.5,
            pick([
              0x2f7fd0, 0xe8388a, 0x3fa878, 0xf0b030, 0xd83a4a, 0x2a2636,
              0x7ad0a0,
            ]),
            INSIDE,
            0,
          )
        }
      }
    prop(-3000.5, 10, z + 3.4, 32, 0.6, 5, 0x211d2c)
    for (let i = 0; i < 5; i++)
      prop(
        -3012 + i * 3,
        10.6,
        z + 3,
        0.06,
        9.4,
        0.06,
        pick([0x7a4fc0, 0xe0a526, 0x3b9fd8]),
      )
    wall([x0 - 0.4, -299.2], [x1 + 0.4, -299.2], 10, 20.6, 0xa8a0b0)
    prop(-3000, 17.7, -295.3, 11.4, 1.7, 0.3, 0xb82438)
    plane("MT MENDOTA", -3000, 18.05, -295.1, 0.25, 0xffffff, [1, 0])
  }
  // Orbit: a drum of slats over a glowing ring, beside the track.
  {
    const cx = -2950.5,
      cz = -277.5,
      r = 8.6,
      y = 15
    disc(cx, y + 3.9, cz, r - 0.2, white, INSIDE, 0, 6.4, 36)
    disc(cx, y + 4.1, cz, 6.4, 0xfffaf0, LIGHT, 1, 2.6, 36)
    disc(cx, y + 3.95, cz, 2.6, 0x8a8494, INSIDE, 0, 1.9, 24)
    disc(cx, y + 4.05, cz, 1.9, 0xffffff, LIGHT, 1, 0, 24)
    for (let i = 0; i < 110; i++) {
      const a = (i / 110) * PI * 2,
        b = a + 0.034,
        P = (t: number, q: number): P2 => [cx + cos(t) * q, cz + sin(t) * q]
      wall(P(a, r), P(b, r), y + 3.7, y + 5.6, pick(wood))
      wall(P(b, r - 0.15), P(a + PI / 55, r - 0.15), y + 3.7, y + 5.6, 0x3a2f38)
    }
    for (let i = -7; i <= 7; i++) {
      const a = PI * 1.2 + i * 0.045
      wall(
        [cx + cos(a) * (r + 0.1), cz + sin(a) * (r + 0.1)],
        [cx + cos(a + 0.046) * (r + 0.1), cz + sin(a + 0.046) * (r + 0.1)],
        y + 3.8,
        y + 4.8,
        0x211d2c,
      )
    }
    {
      const a = PI * 1.2
      plane(
        "ORBIT",
        cx + cos(a) * (r + 0.24),
        y + 4.0,
        cz + sin(a) * (r + 0.24),
        0.11,
        0xffffff,
        [sin(a), -cos(a)],
      )
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.4,
        x = cx + cos(a) * 5.4,
        z = cz + sin(a) * 5.4
      prop(x, y, z, 1.1, 2.3, 1.1, 0x2a2636)
      prop(x + 0.8, y + 0.4, z, 0.5, 0.2, 1.1, 0x4a4458)
      prop(x, y + 0.3, z + 0.6, 0.6, 1.6, 0.06, steel)
    }
  }
  // Three red lanes round the well.
  for (let i = 0; i < N; i++) {
    const a = (i / N) * PI * 2,
      b = ((i + 1) / N) * PI * 2
    if (climb(a + 0.01)) continue
    const lane = (s: number, e: number, y: number, c: number) => {
      const [A, B, C, D] = [
        around(a, s),
        around(b, s),
        around(b, e),
        around(a, e),
      ]
      quad(
        [A[0], y, A[1]],
        [D[0], y, D[1]],
        [C[0], y, C[1]],
        [B[0], y, B[1]],
        c,
        INSIDE,
      )
    }
    lane(1.05, 1.26, 15.04, 0x9a2436)
    for (const s of [1.05, 1.12, 1.19, 1.26]) lane(s, s + 0.006, 15.07, white)
  }

  // ----------------------------------------------------------------- courts
  const C0 = -2938,
    C1 = -2841,
    CZ0 = -334,
    CZ1 = -284
  for (let x = C0; x < C1; x += 1.6)
    slab(
      x,
      min(C1, x + 1.6),
      CZ0,
      CZ1,
      10,
      pick([0xb8824a, 0xc08a50, 0xb07a44, 0xc89458]),
    )
  const line = (x0: number, x1: number, z0: number, z1: number, c = 0x2b2838) =>
    slab(x0, x1, z0, z1, 10.05, c)
  for (let i = 0; i < 4; i++)
    for (const cz of [-322, -298]) {
      const cx = C0 + 14 + i * 23,
        w = 9.4,
        d = 10.6
      for (const q of [-1, 1]) {
        line(cx + q * w - 0.12, cx + q * w + 0.12, cz - d, cz + d)
        line(cx - w, cx + w, cz + q * d - 0.12, cz + q * d + 0.12)
        slab(
          cx - 2.4,
          cx + 2.4,
          min(cz + q * d, cz + q * (d - 5.6)),
          max(cz + q * d, cz + q * (d - 5.6)),
          10.04,
          0x9a2436,
        )
        // Hoops hang from the roof on folded arms.
        prop(cx, 13.2, cz + q * (d - 1), 1.9, 1.2, 0.1, 0xcfe0e8, INSIDE)
        prop(cx, 13.35, cz + q * (d - 1.06), 0.7, 0.5, 0.12, 0xd8323a)
        disc(cx, 13.1, cz + q * (d - 1.6), 0.48, 0xf0602a, INSIDE, 0, 0.36, 10)
        for (const u of [-0.7, 0.7])
          prop(cx + u, 14.4, cz + q * (d - 0.8), 0.12, 6, 0.12, white)
      }
      line(cx - w, cx + w, cz - 0.1, cz + 0.1)
      disc(cx, 10.06, cz, 2.1, 0xb82438, INSIDE, 0, 1.8, 20)
      disc(cx, 10.07, cz, 1.5, 0xb82438, INSIDE, 0, 0, 20)
    }
  const block = (a: P2, b: P2, y0: number, y1: number) => {
    for (let y = y0; y < y1; y += 0.9)
      strip([a, b], y, min(y1, y + 0.9), 1.8, () => [
        pick([0xb09c78, 0xc0ae8a, 0xa08c6c, 0xb8a682]),
        INSIDE,
      ])
  }
  block([C0 + 0.2, CZ0 + 0.3], [C1, CZ0 + 0.3], 10, 14.4)
  block([C1 - 0.3, CZ0], [C1 - 0.3, CZ1], 10, 14.4)
  block([C0 + 0.3, -303], [C0 + 0.3, CZ0], 10, 15)
  wall([C0 + 0.3, -284], [C0 + 0.3, -303], 10, 15, 0x5a5468)
  // The hall from the track to the courts: block, doors, a mural of stripes.
  block([-2976.8, -299.3], [-2938.6, -299.3], 15, 20.6)
  block([-2938.6, -258], [-2938.6, -247.2], 0, 5)
  for (let i = 0; i < 9; i++)
    prop(
      -2974 + i * 1.1,
      16 + abs(i - 4) * 0.34,
      -299,
      0.7,
      3.4 - abs(i - 4) * 0.3,
      0.2,
      i % 2 ? 0xb82438 : 0x3a3648,
    )
  plane("YOU BELONG", -2953.4, 17.8, -299, 0.24, 0xffffff, [1, 0])
  prop(-2953.4, 17.4, -299.15, 11, 2.2, 0.16, 0xb82438)
  for (const x of [-2962.6, -2943.4]) {
    prop(x, 15, -299.1, 1.8, 2.7, 0.2, 0x4a4458)
    prop(x, 15.2, -299, 1.4, 2.2, 0.14, 0xffdfae, LIGHT, 0.7)
  }
  // A gallery rail and high windows all round.
  for (const [a, b] of [
    [
      [C0, CZ0 + 0.4],
      [C1, CZ0 + 0.4],
    ],
    [
      [C1 - 0.4, CZ0],
      [C1 - 0.4, CZ1],
    ],
  ] as [P2, P2][]) {
    wall(a, b, 14.4, 15.4, 0x4a4660)
    mullions(a, b, 15.4, 19.4, 3)
    wall(a, b, 19.4, 20.7, white)
  }
  lid(C0, C1, CZ0, CZ1, 20.7, 0xc0b4a4)
  for (let x = C0 + 3; x < C1; x += 6) {
    prop(x, 19.5, -309, 0.24, 0.24, 50, white)
    for (let z = CZ0; z < CZ1; z += 2.4)
      prop(x, 19.7, z + 1.2, 0.1, 1, 0.1, white)
  }
  for (const z of [-326, -309, -292]) prop(-2890, 18.6, z, 96, 1, 1, 0xd2c8bc)
  for (let x = C0 + 6; x < C1; x += 9)
    for (let z = CZ0 + 5; z < CZ1; z += 9)
      prop(x, 19.3, z, 1.5, 0.14, 0.9, 0xfffaf0, LIGHT, 1)
  for (let i = 0; i < 4; i++) {
    prop(C1 - 0.7, 11.4, CZ0 + 8 + i * 12, 0.2, 2, 5, 0x5f7390)
    plane(
      String(i + 1),
      C1 - 0.9,
      14.55,
      CZ0 + 8 + i * 12,
      0.12,
      0xffd98a,
      [0, 1],
    )
  }
  // Curtains between the courts, half drawn.
  for (const x of [-2915, -2869]) {
    wall([x, -334], [x, -318], 10, 13, 0x6a6680)
    wall([x, -334], [x, -318], 13, 16, 0x9a96ac)
  }

  // -------------------------------------------------------------------- ice
  const I0 = -2937.7,
    I1 = -2841,
    IZ0 = -283.4,
    IZ1 = -236,
    { x: rx, z: rz, w: rw, d: rd } = RINK,
    round8 = (s: number): P2[] => {
      const c = 8,
        w = rw + s,
        d = rd + s,
        out: P2[] = []
      for (const [sx, sz, from] of [
        [1, 1, 0],
        [-1, 1, PI / 2],
        [-1, -1, PI],
        [1, -1, PI * 1.5],
      ])
        for (let i = 0; i <= 6; i++) {
          const a = from + ((PI / 2) * i) / 6
          out.push([
            rx + sx * (w - c) + cos(a) * c,
            rz + sz * (d - c) + sin(a) * c,
          ])
        }
      out.push(out[0])
      return out
    }
  slab(I0, I1, IZ0, IZ1, 0, 0x5a5468)
  {
    const rim = round8(0)
    for (let i = 1; i < rim.length; i++)
      quad(
        [rx, 0.06, rz],
        [rim[i][0], 0.06, rim[i][1]],
        [rim[i - 1][0], 0.06, rim[i - 1][1]],
        [rx, 0.06, rz],
        0xdce8f2,
        INSIDE,
      )
    const mark = (x0: number, x1: number, z0: number, z1: number, c: number) =>
      slab(x0, x1, z0, z1, 0.1, c)
    mark(rx - 0.2, rx + 0.2, rz - rd, rz + rd, 0xc8283a)
    for (const q of [-1, 1]) {
      mark(rx + q * 9 - 0.2, rx + q * 9 + 0.2, rz - rd, rz + rd, 0x2f5fc0)
      mark(
        rx + q * 26.6 - 0.08,
        rx + q * 26.6 + 0.08,
        rz - rd + 2,
        rz + rd - 2,
        0xc8283a,
      )
      disc(rx + q * 26, 0.11, rz, 1.8, 0x7ab8e8, INSIDE, 0, 0, 14)
      prop(rx + q * 27.2, 0.06, rz, 0.9, 1.3, 1.9, 0xe8e0ea)
      for (const s of [-1, 1]) {
        prop(rx + q * 26.7, 0.06, rz + s * 0.95, 0.12, 1.3, 0.12, 0xd8283a)
        disc(rx + q * 19, 0.1, rz + s * 7, 4.4, 0xc8283a, INSIDE, 0, 4.24, 24)
        disc(rx + q * 19, 0.1, rz + s * 7, 0.4, 0xc8283a, INSIDE, 0, 0, 8)
      }
      prop(rx + q * 26.7, 1.3, rz, 0.12, 0.12, 2, 0xd8283a)
    }
    disc(rx, 0.1, rz, 4.4, 0x2f5fc0, INSIDE, 0, 4.24, 28)
    disc(rx, 0.1, rz, 2.6, 0xb82438, INSIDE, 0, 0, 24)
    disc(rx, 0.12, rz, 1.8, 0xf0ecf4, INSIDE, 0, 1.5, 24)
    // Scuffs from the skates.
    for (let i = 0; i < 160; i++) {
      const x = rx + (rand() - 0.5) * rw * 1.7,
        z = rz + (rand() - 0.5) * rd * 1.6,
        l = 0.6 + rand() * 2.4
      slab(x, x + l, z, z + 0.07, 0.09, rand() < 0.5 ? 0xffffff : 0xb8cce0)
    }
    // Boards: white over a yellow kick plate with a red cap, glass posts above.
    const b = round8(0.2)
    for (let i = 1; i < b.length; i++) {
      wall(b[i], b[i - 1], 0, 0.3, 0xe8b830)
      wall(b[i], b[i - 1], 0.3, 1.2, 0xe4dfe8)
      wall(b[i], b[i - 1], 1.2, 1.36, 0xb82438)
      const l = hypot(b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1])
      for (let u = 0; u < l; u += 2.6) {
        const t = u / l,
          x = b[i - 1][0] + (b[i][0] - b[i - 1][0]) * t,
          z = b[i - 1][1] + (b[i][1] - b[i - 1][1]) * t
        // The camera passes through here.
        if (z < rz && x < -2911 && x > -2926) continue
        prop(x, 1.36, z, 0.08, 1.5, 0.08, 0xc8dce8)
      }
    }
  }
  // Tan block walls with a charcoal and red band around the hall.
  const band = (a: P2, b: P2, y: number) =>
    strip([a, b], y, y + 2.4, 3.4, (_, i) => [
      [0x3a3a4c, 0x32323f, 0x44445a, 0xb82438, 0x2a2a38][(i * 7) % 5],
      INSIDE,
    ])
  block([I0, IZ1 - 0.2], [I1, IZ1 - 0.2], 0, 9)
  block([I0 + 0.2, IZ0], [I0 + 0.2, IZ1], 0, 9)
  block([I1 - 0.3, IZ1], [I1 - 0.3, IZ0], 0, 9)
  for (const [a, b] of [
    [I0, -2924.5],
    [-2911.5, I1],
  ])
    block([b, IZ0 + 0.1], [a, IZ0 + 0.1], 0, 9)
  wall([-2911.5, IZ0 + 0.1], [-2924.5, IZ0 + 0.1], 6.6, 9, 0x4a4660)
  band([I1, IZ1 - 0.4], [I0, IZ1 - 0.4], 4.6)
  band([I0 + 0.4, IZ1], [I0 + 0.4, IZ0], 4.6)
  band([I1, IZ0 + 0.3], [-2911.5, IZ0 + 0.3], 4.6)
  band([I1 - 0.5, IZ0], [I1 - 0.5, IZ1], 4.6)
  prop(I0 + 0.8, 3.8, rz, 0.3, 4, 9, 0x18162a)
  plane("SUB ZERO", I0 + 1, 5.6, rz, 0.27, 0xffffff, [0, -1])
  plane("ICE CENTER", I0 + 1, 4.3, rz, 0.17, 0x7fc8f0, [0, -1])
  // A scoreboard, and benches for whoever is watching.
  prop(-2890, 5, IZ1 - 0.7, 9, 3, 0.4, 0x18162a)
  plane("HOME 4", -2892.2, 6.2, IZ1 - 0.95, 0.15, 0xffd166, [-1, 0])
  plane("AWAY 1", -2887.4, 6.2, IZ1 - 0.95, 0.15, 0xffd166, [-1, 0])
  for (let r = 0; r < 3; r++)
    prop(-2894, 0, -244.4 + r * 2, 56, 0.5 + r * 0.5, 0.9, 0xb82438)
  // Flags and long banners down from the roof.
  for (let i = 0; i < 9; i++) {
    prop(
      I0 + 0.7,
      11.4,
      IZ0 + 6 + i * 4.6,
      0.16,
      6.6,
      2.4,
      [0xb82438, 0x3a3a4c, 0xe0d8e4][i % 3],
    )
    prop(
      I0 + 0.84,
      12.2,
      IZ0 + 6 + i * 4.6,
      0.1,
      0.5,
      1.6,
      [0xffffff, 0xb82438, 0xb82438][i % 3],
    )
    prop(
      I0 + 0.84,
      13.2,
      IZ0 + 6 + i * 4.6,
      0.1,
      3.4,
      0.4,
      [0xffffff, 0xb82438, 0xb82438][i % 3],
    )
  }
  for (let i = 0; i < 12; i++) {
    const x = I0 + 8 + i * 7.6,
      c = [0xb82438, 0xe0d8e4, 0x2f5fa8][i % 3]
    prop(x, 15.6, -259.6, 0.1, 2.4, 3.6, c)
    prop(x, 16.3, -259.6, 0.14, 0.6, 3.6, [0xffffff, 0xb82438, 0xffffff][i % 3])
  }
  // Glass from the courts and the terrace side, then the roof.
  const gate = (x: number) => x > -2864 && x < -2848
  wall([I1, IZ0], [I0, IZ0], 9, 11.6, white)
  mullions([I1, IZ0], [I0, IZ0], 11.6, 19.6, 3.4, gate)
  wall([I1, IZ0], [I0, IZ0], 19.6, 20.7, white)
  wall([I0, IZ1 - 0.2], [I1, IZ1 - 0.2], 9, 12, white)
  mullions([I0, IZ1 - 0.2], [I1, IZ1 - 0.2], 12, 19, 3.4)
  wall([I0, IZ1 - 0.2], [I1, IZ1 - 0.2], 19, 20.7, white)
  wall([I0 + 0.2, IZ0], [I0 + 0.2, IZ1], 9, 20.7, 0xc8c2d0)
  wall([I1 - 0.3, IZ1], [I1 - 0.3, IZ0], 9, 20.7, 0xc8c2d0)
  lid(I0, I1, IZ0, IZ1, 20.7, 0xd2ccd8)
  for (let x = I0 + 4; x < I1; x += 6.6) {
    prop(x, 18.6, -259.6, 0.2, 0.2, 47, white)
    prop(x, 20, -259.6, 0.2, 0.2, 47, white)
    for (let z = IZ0; z < IZ1; z += 2.4)
      prop(x, 18.7, z + 1, 0.1, 1.4, 0.1, white)
    for (let z = IZ0 + 6; z < IZ1; z += 9)
      prop(x + 3, 18.3, z, 1.8, 0.14, 1, 0xffffff, LIGHT, 1)
  }

  // ------------------------------------------------------------------- pool
  // Eight lanes under a rippling blue ceiling, with the bay at the far end.
  const P0 = -2937.6,
    P1 = -2897,
    PZ0 = -334,
    PZ1 = -283.6
  for (let x = P0; x < P1; x += 1.7)
    for (let z = PZ0; z < PZ1; z += 1.7) {
      const cx = x + 0.85,
        cz = z + 0.85
      if (cx > POOL.x0 && cx < POOL.x1 && cz > POOL.z0 && cz < POOL.z1) continue
      slab(
        x,
        x + 1.7,
        z,
        z + 1.7,
        0.02,
        pick([0x6a6a7c, 0x7a7a8c, 0x5c5c6e, 0x86869a]),
      )
    }
  const { x0, x1, z0, z1 } = POOL
  for (const [a, b, c, d] of [
    [x0 - 1, x1 + 1, z0 - 1, z0],
    [x0 - 1, x1 + 1, z1, z1 + 1],
    [x0 - 1, x0, z0, z1],
    [x1, x1 + 1, z0, z1],
  ])
    slab(a, b, c, d, 0.08, 0xe4dcd4)
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 27; j++)
      slab(
        x0 + i,
        x0 + i + 1,
        z0 + j,
        z0 + j + 1,
        -0.12,
        pick([0x4fb8dc, 0x58c0e2, 0x48aed4, 0x62c8e6, 0x4fb8dc]),
        INSIDE,
      )
  for (let i = 0; i <= 8; i++) {
    const x = x0 + ((x1 - x0) * i) / 8
    if (i < 8) slab(x + 1.2, x + 1.55, z0 + 2, z1 - 2, -0.1, 0x2f6f9a)
    if (i && i < 8)
      for (let z = z0 + 0.3, j = 0; z < z1; z += 0.6, j++) {
        const red = z - z0 < 4 || z1 - z < 4
        prop(
          x,
          -0.12,
          z,
          0.2,
          0.2,
          0.5,
          red ? 0x2446c8 : j % 4 < 2 ? 0x2f5fe0 : 0xf0ecf4,
        )
      }
  }
  // Pennants across both ends.
  for (const z of [z0 + 5, z1 - 5]) {
    prop((x0 + x1) / 2, 3.9, z, x1 - x0 + 2, 0.05, 0.05, white)
    for (let i = 0; i < 26; i++) {
      const x = x0 + 0.4 + i * 0.84,
        c = i % 2 ? 0xf0ecf4 : 0x2446c8
      quad(
        [x, 3.9, z],
        [x + 0.64, 3.9, z],
        [x + 0.32, 3, z],
        [x + 0.32, 3, z],
        c,
        INSIDE,
      )
    }
  }
  for (let i = 0; i < 8; i++)
    prop(x0 + 1.4 + i * 2.75, 0.08, z1 + 1.5, 0.8, 0.6, 0.8, 0xd8d2dc)
  prop(x1 + 3, 0, z0 + 9, 1, 2.4, 1.2, white)
  prop(x1 + 3, 2.4, z0 + 9, 1.2, 0.14, 1.4, 0xc8283a)
  // The ceiling hangs in waves.
  const wave = (x: number, z: number) =>
    7.6 + sin(z * 0.24 + x * 0.05) * 0.7 + sin(x * 0.17) * 0.35
  for (let x = P0 + 2; x < P1 - 2; x += 2.6)
    for (let z = PZ0 + 2; z < PZ1 - 2; z += 2.4) {
      const t = 0.5 + 0.5 * sin(z * 0.24 + x * 0.05 + 1.4),
        c =
          t > 0.8
            ? 0xb8e0f0
            : t > 0.55
              ? 0x8cc8e0
              : t > 0.25
                ? 0x68b0d2
                : 0x5098c0
      quad(
        [x, wave(x, z), z],
        [x + 2.6, wave(x + 2.6, z), z],
        [x + 2.6, wave(x + 2.6, z + 2.4), z + 2.4],
        [x, wave(x, z + 2.4), z + 2.4],
        c,
        INSIDE,
      )
      if (abs((x - P0) % 7.8) < 1.4)
        prop(x, wave(x, z) - 0.12, z + 1.2, 0.14, 0.1, 2.4, 0xe0e8f0)
    }
  lid(P0, P1, PZ0, PZ1, 9, 0x8a9ab0)
  // Tile shades from white down to charcoal.
  const tiled = (a: P2, b: P2) => {
    for (let j = 0; j < 9; j++)
      strip([a, b], j * 0.42, (j + 1) * 0.42, 1.4, () => [
        [
          0x33323f, 0x3c3b4a, 0x4a4a5a, 0x5a5a6c, 0x6c6c80, 0x808094, 0x9696a8,
          0xacacbc, 0xc0c0ce,
        ][min(8, max(0, j + round((rand() - 0.5) * 1.6)))],
        INSIDE,
      ])
    wall(a, b, 3.78, 9, 0xd6d2de)
    wall(a, b, 5.2, 5.34, 0xfff8ea, LIGHT, 0.9)
  }
  tiled([P0 + 0.2, PZ1], [P0 + 0.2, PZ0])
  tiled([P1, PZ0], [P1, PZ1])
  tiled([-2911.5, PZ1], [P1, PZ1])
  tiled([P0, PZ1], [-2924.5, PZ1])
  wall([-2924.5, PZ1], [-2911.5, PZ1], 6.6, 9, 0xd6d2de)
  tiled([P0, PZ0 + 0.2], [-2929, PZ0 + 0.2])
  tiled([-2907, PZ0 + 0.2], [P1, PZ0 + 0.2])
  mullions([-2929, PZ0 + 0.2], [-2907, PZ0 + 0.2], 0.4, 7, 2.2)
  wall([-2929, PZ0 + 0.2], [-2907, PZ0 + 0.2], 7, 9, 0xd6d2de)
  sign("COVE POOL", P1 - 0.2, 6.2, -306, 0.26, 0x2446c8, [0, 1], INSIDE, 0)
  k.reset()
  void atan2
}
