// Randall Avenue from University to Camp Randall: the engineering site, Union
// South and its plaza, the Memorial Arch and the walk to the stadium. Then the
// markings and benches the game needs. From photos, over the map.
import { tools, type Kit } from "./avenue"
import { glyphs } from "./glyphs"
const { sin, cos, max, PI, floor, abs, hypot, round } = Math
type P2 = [number, number]

export const RANDALL_X = -2026.5
export const DAYTON_Z = 403
export const arch: P2 = [-2055, DAYTON_Z]
// The path the band takes, from the arch to the north gate.
export const march: P2[] = [
  [-2036, 403],
  [-2098, 402],
  [-2146, 384],
  [-2290, 385],
]
// Johnson Street, from University past Union South and behind Morgridge Hall.
export const johnson: P2[] = [
  [-2140, 176],
  [RANDALL_X, 216],
  [-1905, 262],
  [-1884, 269],
  [-1840, 277],
  [-1788, 281],
]
export const plaza: P2 = [-1950, 366]
export function onRandall(x: number, z: number) {
  if (abs(x - RANDALL_X) < 17 && z > 140 && z < 560) return true
  if (x > -2012 && x < -1890 && z > 255 && z < 412) return true
  for (let i = 1; i < march.length; i++) {
    const [a, b] = march[i - 1],
      [c, d] = march[i],
      l = hypot(c - a, d - b),
      t = max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l / l))
    if (hypot(x - a - (c - a) * t, z - b - (d - b) * t) < 11) return true
  }
  return x > -2185 && x < -2036 && z > 172 && z < 274
}

export function buildRandall(k: Kit, fx: number, turf: number, fz: number) {
  const { PLAIN, WINDOWS, LIGHT, PAVE, rand, height, quad, box, ring } = k
  const { wall, lamp, pick, up, lay, walk, sign } = tools(k)
  k.reset()
  const X = RANDALL_X,
    road = 0x54476e,
    side = 0x85799c,
    white = 0xe6def2,
    grass = 0x3a6a52

  // ------------------------------------------------------------------ street
  lay(X - 14.5, X + 14.5, 172, 560, side, 0.3)
  lay(X - 7.6, X + 7.6, 160, 560, road, 0.42)
  for (const q of [-1, 1]) {
    lay(
      X + q * 7.7 - 0.2,
      X + q * 7.7 + 0.2,
      176,
      560,
      0xb9adc6,
      0.5,
      PAVE,
      0.2,
    )
    lay(
      X + q * 6.7 - 0.8,
      X + q * 6.7 + 0.8,
      176,
      560,
      0x3f8a5e,
      0.46,
      PAVE,
      0.35,
    )
    lay(X + q * 5.7 - 0.1, X + q * 5.7 + 0.1, 176, 560, white, 0.5, PAVE, 0.7)
    lay(
      X + q * 0.3 - 0.1,
      X + q * 0.3 + 0.1,
      184,
      560,
      0xffc531,
      0.5,
      PAVE,
      0.7,
    )
    lay(X + q * 9.4 - 1.3, X + q * 9.4 + 1.3, 186, 392, grass, 0.4, PLAIN, 0.05)
  }
  // Johnson Street cuts across on a slant, with the tracks just behind it.
  for (let i = 1; i < johnson.length; i++) {
    const [a, b] = [johnson[i - 1], johnson[i]],
      l = hypot(b[0] - a[0], b[1] - a[1]),
      dx = (b[0] - a[0]) / l,
      dz = (b[1] - a[1]) / l,
      off = (p: P2, q: number): P2 => [p[0] - dz * q, p[1] + dx * q]
    for (const q of [-9.6, 9.6]) walk(off(a, q), off(b, q), 2, side, 0.38)
    walk(a, b, 6.4, road, 0.44)
    // Lane lines, and a green bike lane against the south curb.
    walk(off(a, 5.3), off(b, 5.3), 0.8, 0x3f8a5e, 0.48, PAVE, 0.35)
    walk(off(a, 4.3), off(b, 4.3), 0.1, white, 0.52, PAVE, 0.7)
    for (let u = 2; u < l - 3; u += 7)
      for (const q of [-2.2, 1.2]) {
        const p: P2 = [a[0] + dx * u, a[1] + dz * u]
        walk(
          off(p, q),
          off([p[0] + dx * 2.8, p[1] + dz * 2.8], q),
          0.09,
          white,
          0.52,
          PAVE,
          0.7,
        )
      }
    for (let u = 8; u < l; u += 19) {
      const [x, z] = off([a[0] + dx * u, a[1] + dz * u], u % 2 ? 9 : -9)
      if (abs(x - X) < 18) continue
      box(x, up(x, z), z, 0.2, 6.6, 0.2, 0x2b2440)
      box(x, up(x, z) + 6.4, z, 0.7, 0.26, 0.7, 0xffe5aa, 0, LIGHT, 1)
      box(
        x + 0.6,
        up(x, z) + 3.4,
        z,
        0.1,
        2.2,
        1,
        0xb8283a,
        0xb8283a,
        PLAIN,
        0.6,
      )
    }
  }
  walk([-2070, 220], [-1905, 292], 2.4, 0x4a3f4c, 0.47)
  for (const q of [-0.8, 0.8])
    walk([-2070, 220 + q], [-1905, 292 + q], 0.12, 0xb0a8c0, 0.56, PAVE, 0.4)
  lay(-2160, X - 7, 269, 277, road, 0.44)
  lay(X + 6, -1890, 398, 408, road, 0.44)
  for (const z of [204, 229, 266, 280, 394, 412])
    for (let u = -7; u < 7; u += 1.7)
      lay(X + u, X + u + 0.85, z - 1.5, z + 1.5, white, 0.56, PAVE, 0.7)
  for (let u = -5; u < 5; u += 1.7)
    lay(
      X - 11,
      X - 8,
      DAYTON_Z + u,
      DAYTON_Z + u + 0.85,
      white,
      0.56,
      PAVE,
      0.7,
    )
  const flat = () => k.place(0, 0, 0, height(X, 300) + 0.4)
  flat()
  const tree = (x: number, z: number, size: number) =>
    k.tree(x, height(x, z) + 0.3, z, size + rand() * 1.8, 3 + floor(rand() * 5))
  for (let z = 190, n = 0; z < 540; z += 11, n++)
    for (const q of [-1, 1]) {
      if ((z > 205 && z < 285) || (z > 384 && z < 424)) continue
      const x = X + q * 9.6
      if ((n + (q > 0 ? 1 : 0)) % 2) tree(x + q * 1.4, z, 5.6)
      else {
        box(x, 0, z, 0.2, 6.6, 0.2, 0x2b2440)
        box(x - q * 0.9, 6.5, z, 2, 0.16, 0.2, 0x2b2440)
        box(x - q * 1.7, 6.3, z, 0.9, 0.2, 0.4, 0xffe5aa, 0, LIGHT, 1)
        box(x + q * 0.7, 3.4, z, 1.1, 2.2, 0.1, 0xb8283a, 0xb8283a, PLAIN, 0.6)
      }
    }
  for (const z of [201, 232, 390, 415])
    for (const q of [-1, 1]) {
      box(X + q * 9, 0, z, 0.28, 8.2, 0.28, 0x8a86a0)
      box(X + q * 5, 7.9, z, 8, 0.2, 0.2, 0x8a86a0)
      box(X + q * 3, 6.7, z, 0.6, 1.5, 0.44, 0x2b2440)
      box(X + q * 3, 6.8, z - 0.26, 0.36, 0.36, 0.06, 0x7fe0a0, 0, LIGHT, 1)
    }

  // The new engineering building, under construction since 2025.
  {
    const x0 = -2164,
      x1 = -2046,
      z0 = 214,
      z1 = 262
    for (let j = 0; j <= 6; j++) {
      const inset = j > 4 ? 34 : 0
      box(
        (x0 + x1 - inset) / 2,
        j * 4.3,
        238,
        x1 - x0 - inset,
        0.55,
        z1 - z0,
        0x9a8c98,
        0x857a92,
      )
      if (j === 6) continue
      for (let i = 0; i <= 13; i++) {
        const x = x0 + 1 + i * 8.9
        if (x > x1 - (j > 3 ? 34 : 0)) continue
        for (const z of [z0 + 1, 238, z1 - 1])
          box(x, j * 4.3 + 0.5, z, 0.8, 3.8, 0.8, 0x7d7488)
        if (rand() < 0.5)
          box(x + 4, j * 4.3 + 3.6, 250, 0.5, 0.3, 0.5, 0xffe5aa, 0, LIGHT, 1)
      }
      // The first floors already have their glass and brick.
      if (j < 3)
        wall(
          [x1 + 0.4, z1],
          [x1 + 0.4, z0],
          j * 4.3 + 0.5,
          j * 4.3 + 4.2,
          14,
          1,
          (i) =>
            i % 4 === 3
              ? [0x8a4a3c, PLAIN, 0.1]
              : j < 2 || i < 7
                ? lamp(0.16, 0x35618c, 0.3)
                : [0xd8c56a, PLAIN, 0.15],
        )
    }
    box((x0 + x1) / 2, 0, z1 + 4, 124, 2, 0.2, 0x3f7a5a, 0x3f7a5a, PLAIN, 0.2)
    box(x1 + 4, 0, 238, 0.2, 2, 52, 0x3f7a5a, 0x3f7a5a, PLAIN, 0.2)
    const crane = (
      x: number,
      z: number,
      h: number,
      reach: number,
      turn: number,
    ) => {
      const c = 0xf0b030
      k.place(x, z, turn, height(x, z))
      for (const a of [-0.8, 0.8])
        for (const b of [-0.8, 0.8])
          box(a, 0, b, 0.36, h, 0.36, c, c, PLAIN, 0.4)
      for (let y = 2; y < h; y += 3.4)
        box(0, y, 0, 1.8, 0.24, 1.8, c, c, PLAIN, 0.4)
      box(reach / 2 - 6, h, 0, reach + 12, 0.7, 0.7, c, c, PLAIN, 0.5)
      box(reach / 2, h + 1.6, 0, reach * 0.9, 0.3, 0.3, c, c, PLAIN, 0.5)
      box(-10, h - 1.6, 0, 4, 2.6, 1.6, 0x8a86a0)
      box(0, h, 0, 0.8, 6, 0.8, c, c, PLAIN, 0.5)
      box(reach * 0.7, h - 17, 0, 0.14, 17, 0.14, 0x2b2440)
      box(reach * 0.7, h - 18.4, 0, 3, 1.2, 1.2, 0xb8283a)
      for (const u of [reach, 0])
        box(u, h + (u ? 0.8 : 6), 0, 0.8, 0.8, 0.8, 0xff6d62, 0, LIGHT, 1)
    }
    crane(-2070, 208, 52, 46, 2.6)
    crane(-2136, 256, 62, 50, -0.5)
    flat()
  }

  // ------------------------------------------------------------- Union South
  // Buff stone piers, bronze shingles and glass under long prairie eaves. The
  // south side curves around the plaza.
  {
    const stone = 0xa88f74,
      pale = 0x978a8a,
      bronze = 0x5e4650,
      metal = 0x9a94a8,
      wood = 0xa5663e,
      red = 0x7c4238
    const rim: P2[] = [
      [-1991, 264],
      [-1991, 280],
      [-2000, 281],
      [-2000, 319],
      [-1984, 319],
      [-1969, 321],
      [-1953, 326],
      [-1940, 334],
      [-1932, 343],
      [-1928, 353],
      [-1925, 366],
      [-1925, 378],
      [-1909, 382],
      [-1896, 379],
      [-1895, 328],
      [-1900, 305],
      [-1932, 289],
    ]
    rim.forEach((a, e) => {
      const b = rim[(e + 1) % rim.length],
        long = hypot(b[0] - a[0], b[1] - a[1]),
        n = max(2, round(long / 2.1)),
        south = e >= 4 && e <= 10,
        nx = -(b[1] - a[1]) / long,
        nz = (b[0] - a[0]) / long
      const A: P2 = [a[0], a[1]],
        B: P2 = [b[0], b[1]]
      if (e === 2) {
        // The blank stone wall on Randall that carries the name.
        wall(A, B, 0, 15.4, 12, 9, () => [
          pick([pale, 0x9f9292, 0x8c8084]),
          PLAIN,
          0.08,
        ])
        return
      }
      wall(A, B, 0, 4.4, n, 1, (i) =>
        i % 3 === 0
          ? [south ? red : stone, PLAIN, 0.08]
          : lamp(0.72, 0x35406a, 0.25),
      )
      wall(A, B, 4.4, 8.8, n, 2, (i, j) =>
        south
          ? j
            ? lamp(0.5, 0x35618c, 0.3)
            : [red, PLAIN, 0.08]
          : i % 4 === 3
            ? lamp(0.5, 0x35406a, 0.25)
            : [i % 2 ? bronze : 0x6a4e58, PLAIN, 0.08],
      )
      wall(A, B, 8.8, 15.4, n, 3, (i, j) =>
        south
          ? j < 2
            ? i % 3 === 2
              ? [0x6f86a8, PLAIN, 0.2]
              : lamp(0.45, 0x2f5a86, 0.35)
            : [metal, PLAIN, 0.1]
          : i % 5 === 4
            ? [stone, PLAIN, 0.08]
            : lamp(0.4, 0x35406a, 0.3),
      )
      // Stone piers stand clear of the wall and hold the eaves.
      if (!south)
        for (let u = 0; u <= long; u += 6.4) {
          const x = a[0] + ((b[0] - a[0]) * u) / long - nx * -2.6 * -1,
            z = a[1] + ((b[1] - a[1]) * u) / long - nz * -2.6 * -1
          box(x, 0, z, 1.3, 13.6, 1.3, stone, stone)
          for (let y = 0.6; y < 13; y += 1.1)
            box(x, y, z, 1.36, 0.3, 1.36, pick([0xc0a688, 0x957c66, 0xb09a86]))
        }
      else {
        // A deck runs along the curve above the plaza.
        const p = (u: number, off: number): [number, number, number] => [
          a[0] + (b[0] - a[0]) * u - nx * -off * -1,
          4.5,
          a[1] + (b[1] - a[1]) * u - nz * -off * -1,
        ]
        quad(p(0, 7), p(1, 7), p(1, 0), p(0, 0), 0x9a8c90, PAVE, 0.1)
        const q0 = p(0, 7),
          q1 = p(1, 7)
        quad(
          [q0[0], 3.8, q0[2]],
          [q1[0], 3.8, q1[2]],
          [q1[0], 5.7, q1[2]],
          [q0[0], 5.7, q0[2]],
          bronze,
        )
        box(q0[0], 0, q0[2], 0.7, 4, 0.7, bronze)
      }
    })
    const plate = (pts: P2[], y: number, rgb: number) => {
      for (let i = 1; i < pts.length - 1; i++)
        quad(
          [pts[0][0], y, pts[0][1]],
          [pts[i][0], y, pts[i][1]],
          [pts[i + 1][0], y, pts[i + 1][1]],
          [pts[i + 1][0], y, pts[i + 1][1]],
          rgb,
        )
    }
    const west: P2[] = [
        [-2006, 324],
        [-1969, 326],
        [-1936, 339],
        [-1926, 284],
        [-1990, 257],
        [-2006, 272],
      ],
      east: P2[] = [
        [-1933, 384],
        [-1890, 386],
        [-1889, 326],
        [-1895, 300],
        [-1938, 284],
        [-1946, 330],
        [-1936, 345],
      ]
    for (const pts of [west, east]) {
      plate(pts, 14.2, wood)
      plate(pts, 15.5, metal)
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length]
        quad(
          [a[0], 14.2, a[1]],
          [b[0], 14.2, b[1]],
          [b[0], 15.5, b[1]],
          [a[0], 15.5, a[1]],
          metal,
        )
      })
    }
    // The hotel floor, set back, and a green roof.
    box(-1912, 15.5, 340, 22, 6.4, 62, metal, 0x4a6a58, WINDOWS, 0.1)
    box(-1968, 15.6, 298, 38, 0.4, 26, 0x4a7a58, 0x4a7a58)
    box(-1956, 15.5, 306, 16, 4.6, 14, pale, 0x5a4d66)
    // The sunburst and the name.
    k.place(-2000.3, 300, 0, height(X, 300) + 0.4)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2
      for (let r = 0.9; r < 2.6; r += 0.34)
        box(-0.1, 10 + cos(a) * r, sin(a) * r, 0.2, 0.3, 0.3, 0x4a4060)
    }
    box(-0.14, 9.7, 0, 0.2, 0.9, 0.9, 0xffd166, 0xffd166, LIGHT, 0.8)
    sign("UNION SOUTH", -0.2, 4.6, 0, 0.46, 0x3a3052, [0, 1], PLAIN, 0.2)
    flat()
  }
  // The plaza on a game day: steps, tents, a screen and the band's banner.
  k.reset()
  lay(-1972, -1926, 322, 396, 0x9a8fae, 0.34)
  lay(-2012, -1900, 386, 397, side, 0.36)
  for (let i = 0; i < 30; i++) {
    const x = -1970 + rand() * 42,
      z = 330 + rand() * 62
    lay(x, x + 5, z, z + 0.4, 0x6d6387, 0.4)
  }
  flat()
  for (const [x, z] of [
    [-1966, 336],
    [-1964, 391],
    [-1932, 391],
    [-1942, 392],
    [-2009, 330],
    [-2009, 350],
  ])
    tree(x, z, 6)
  for (const [x, z, c] of [
    [-1960, 340, 0xb8283a],
    [-1953, 345, 0xfff0dc],
    [-1946, 351, 0xb8283a],
    [-1938, 384, 0xfff0dc],
    [-1946, 388, 0xb8283a],
  ]) {
    for (const a of [-2.4, 2.4])
      for (const b of [-2.4, 2.4])
        box(x + a, 0, z + b, 0.16, 2.7, 0.16, 0xd7cfe6)
    ring(x, 2.7, z, 3.7, 0, 1.9, c, 0, 4, PLAIN, 0.35)
    box(x, 0, z - 1.6, 4, 1, 0.8, c === 0xfff0dc ? 0xb8283a : 0xfff0dc)
  }
  // Wendt Commons, a concrete drum in bands, with the Badger Bash banner.
  {
    const concrete = 0x948892,
      x = -1989,
      z = 361
    for (const [y, h, grow, rgb, kind] of [
      [0, 4.4, -3, 0x35304a, WINDOWS],
      [4.4, 2.6, 0, concrete, PLAIN],
      [7, 3.4, -1.6, 0x35304a, WINDOWS],
      [10.4, 2.8, 0.6, concrete, PLAIN],
      [13.2, 3.2, -1.6, 0x35304a, WINDOWS],
      [16.4, 2.6, 0.6, concrete, PLAIN],
    ] as number[][]) {
      box(x, y, z, 34 + grow, h, 38 + grow, rgb, concrete, kind)
      box(x, y, z, 24 + grow, h, 49 + grow, rgb, concrete, kind)
    }
    box(x, 19, z, 16, 3.4, 22, 0x857a86, 0x5a4d66)
    box(-1971.4, 9, 368, 0.4, 8.6, 16, 0xb8283a, 0xb8283a, PLAIN, 0.5)
    sign("BADGER", -1971.1, 13.4, 368, 0.52, 0xfff0dc, [0, -1])
    sign("BASH", -1971.1, 9.6, 368, 0.52, 0xfff0dc, [0, -1])
    // The big screen by the steps.
    box(-1968, 1.4, 352, 0.7, 5.4, 9, 0x2b2440)
    box(-1967.6, 1.9, 352, 0.1, 4.4, 8.2, 0xc8384a, 0, LIGHT, 0.9)
    for (let i = 0; i < 26; i++)
      box(
        -1967.5,
        2 + floor(rand() * 8) * 0.5,
        348.4 + rand() * 7.4,
        0.1,
        0.4,
        0.5,
        pick([0xffffff, 0xffb284, 0x8c1f30]),
        0,
        LIGHT,
        0.9,
      )
  }

  // ------------------------------------------------------- the Memorial Arch
  // Granite, 1912. A young recruit on one side and an old veteran on the other,
  // with Old Abe the eagle on top. Drawn a little large so the flight fits.
  {
    const [ax, az] = arch
    k.place(ax, az, 0, height(ax, az) + 0.4)
    const stone = 0x9a93a2,
      light = 0xb0a8b6,
      dark = 0x827a90,
      r = 4.1,
      spring = 5.2,
      top = 12.4,
      half = 9
    for (const q of [-1, 1]) {
      // Piers in courses, wider at the foot.
      for (let j = 0; j < 8; j++) {
        const y = (j * spring) / 8,
          out = half + 1.1 - j * 0.12
        box(
          0,
          y,
          (q * (r + out)) / 2,
          5.2 - j * 0.06,
          spring / 8 - 0.05,
          out - r,
          j % 2 ? stone : 0x948c9c,
          light,
        )
      }
      box(
        0,
        spring,
        (q * (r + half + 0.5)) / 2,
        5.4,
        0.6,
        half + 0.7 - r,
        light,
      )
      // The wall around the arch.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * (PI / 2),
          b = ((i + 1) / 9) * (PI / 2),
          p = (t: number): P2 => [cos(t) * r, spring + 0.6 + sin(t) * r]
        const [u, v] = p(a),
          [w, y] = p(b)
        for (const s of [-1, 1]) {
          const x = s * 2.4
          // Stone fans out from the opening to the corner.
          const o = (t: number): P2 => {
            const c = cos(t),
              n = sin(t),
              m = Math.min(
                (half - 0.3) / max(c, 0.001),
                (top - spring - 0.6) / max(n, 0.001),
              )
            return [c * m, spring + 0.6 + n * m]
          }
          const [g, h] = o(a),
            [e, f] = o(b)
          quad(
            [x, v, q * u],
            [x, y, q * w],
            [x, f, q * e],
            [x, h, q * g],
            i % 2 ? stone : dark,
            PLAIN,
            0.06,
          )
          // A pale ring of voussoirs.
          const R = r + 1.3
          quad(
            [x * 1.02, v, q * u],
            [x * 1.02, y, q * w],
            [x * 1.02, spring + 0.6 + sin(b) * R, q * cos(b) * R],
            [x * 1.02, spring + 0.6 + sin(a) * R, q * cos(a) * R],
            i % 2 ? light : 0xa39bac,
            PLAIN,
            0.08,
          )
        }
        quad(
          [-2.4, v, q * u],
          [2.4, v, q * u],
          [2.4, y, q * w],
          [-2.4, y, q * w],
          0x746c84,
          PLAIN,
          0.06,
        )
      }
      quad(
        [-2.4, spring + 0.6, q * (half - 0.3)],
        [2.4, spring + 0.6, q * (half - 0.3)],
        [2.4, top, q * (half - 0.3)],
        [-2.4, top, q * (half - 0.3)],
        stone,
      )
      // The two soldiers, facing Randall.
      const z = q * (r + 2)
      box(3.4, 0, z, 1.8, 1.5, 2, light)
      box(3.4, 1.5, z, 0.9, 1.7, 1, 0xc4bcc8)
      box(3.4, 3, z, 1, 1.8, 1.3, 0xd0c8d2)
      box(3.4, 4.8, z, 0.6, 0.7, 0.6, 0xd0c8d2)
      box(3.4, 5.4, z, q > 0 ? 0.7 : 1.1, 0.3, q > 0 ? 0.7 : 1.1, 0xb8b0be)
      if (q > 0) box(3.9, 1.5, z - 0.7, 0.14, 3.8, 0.14, 0x9a93a2)
    }
    box(0, top, 0, 5.8, 0.7, half * 2 + 1, light)
    box(0, top + 0.7, 0, 6.4, 0.6, half * 2 + 1.8, stone, 0x746c84)
    for (let i = 0; i < 26; i++)
      for (const s of [-1, 1])
        box(s * 2.95, top - 0.4, -9 + i * 0.72, 0.3, 0.4, 0.36, light)
    sign("CAMP RANDALL", 2.52, 10.4, 0, 0.26, 0x4a4260, [0, -1], PLAIN, 0.1)
    // Old Abe.
    box(0, top + 1.3, 0, 1.4, 1, 1.4, light)
    box(0, top + 2.3, 0, 0.8, 1.3, 0.8, 0x7a6a6a)
    box(0.2, top + 3.5, 0, 0.6, 0.6, 0.5, 0xf0e8e0)
    for (const q of [-1, 1])
      box(-0.1, top + 2.5, q * 0.8, 0.4, 1.3, 0.9, 0x6a5a5c)
  }
  // The park: brick walk with cream bands, cannons, tall old trees.
  k.reset()
  for (let i = 1; i < march.length; i++) {
    walk(march[i - 1], march[i], 4, 0x7a4a48, 0.36)
    const [a, b] = march[i - 1],
      [c, d] = march[i],
      l = hypot(c - a, d - b)
    for (let u = 3; u < l; u += 6) {
      const x = a + ((c - a) * u) / l,
        z = b + ((d - b) * u) / l
      walk(
        [x, z],
        [x + ((c - a) / l) * 0.7, z + ((d - b) / l) * 0.7],
        4,
        0xb0a3a8,
        0.42,
      )
    }
    for (const q of [-1, 1])
      for (let u = 7; u < l; u += 14) {
        const x = a + ((c - a) * u) / l - (q * (d - b) * 5.4) / l,
          z = b + ((d - b) * u) / l + (q * (c - a) * 5.4) / l,
          y = up(x, z) + 0.3
        // The ride cuts this corner on its way in from Randall.
        if (x > -2048 && z < 400) continue
        box(x, y, z, 0.2, 4.2, 0.2, 0x2b2440)
        box(x, y + 4.2, z, 0.7, 0.9, 0.7, 0xffe5aa, 0x2b2440, LIGHT, 1)
        box(x, y + 2.2, z, 0.14, 1.6, 0.9, 0xb8283a, 0xb8283a, PLAIN, 0.6)
        if (i < 3)
          k.tree(
            x - (q * (d - b) * 9) / l,
            height(x, z),
            z + (q * (c - a) * 9) / l,
            8 + rand() * 3,
            rand() < 0.3 ? floor(rand() * 3) : 3 + floor(rand() * 5),
          )
      }
  }
  lay(-2140, -2042, 410, 420, grass, 0.2, PLAIN, 0.05)
  for (const [x, z, t] of [
    [-2074, 392, 0.2],
    [-2082, 414, -0.3],
    [-2104, 414, 0.5],
  ]) {
    k.place(x, z, t, height(x, z) + 0.2)
    box(0, 0, 0, 3.4, 0.7, 2.4, 0x9a93a2)
    for (const q of [-0.9, 0.9])
      ring(0, 0.7, q, 0.2, 0.2, 0.1, 0x3a3052, 0x3a3052, 8)
    for (const q of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2
        box(cos(a) * 0.7, 1.5 + sin(a) * 0.7, q, 0.34, 0.34, 0.16, 0x5a4038)
      }
    box(0.7, 1.5, 0, 3.6, 0.6, 0.6, 0x4a5a58)
  }
  // The gate at the end of the walk.
  k.place(-2262, 385, 0, height(-2262, 385) + 0.3)
  for (const q of [-1, 1]) {
    box(0, 0, q * 7, 2.4, 7.6, 2.4, 0x9a4f42, 0xb0a3a8)
    box(0, 7.6, q * 7, 2.9, 0.6, 2.9, 0xb0a3a8)
    box(0, 8.2, q * 7, 0.9, 1, 0.9, 0xffe5aa, 0, LIGHT, 1)
    for (let i = 0; i < 12; i++)
      box(0, 0, q * (9 + i), 0.12, 2.6, 0.12, 0x2b2440)
    box(0, 2.3, q * 14.6, 0.14, 0.14, 12, 0x2b2440)
  }
  box(0, 6, 0, 0.9, 1.9, 12.4, 0x2b2440)
  sign("CAMP RANDALL", 0.5, 6.25, 0, 0.23, 0xffe5aa, [0, -1])

  // ------------------------------------------------------------ on the field
  k.place(fx, fz, 0, turf)
  const chalk = 0xfff3dc
  const flatText = (
    t: string,
    x: number,
    z: number,
    px: number,
    turn: number,
  ) =>
    t.split("").forEach((ch, n) => {
      const g = glyphs[ch]
      if (!g) return
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 3; i++)
          if ((parseInt(g[j], 8) >> (2 - i)) & 1)
            box(
              x + turn * (2.5 - j) * px,
              0.62,
              z + turn * ((n - (t.length - 1) / 2) * 4 + i - 1) * px,
              px,
              0.06,
              px,
              chalk,
              chalk,
              PLAIN,
              0.9,
            )
    })
  for (let i = 1; i < 10; i++) {
    const yard = String(i <= 5 ? i * 10 : (10 - i) * 10)
    for (const q of [-1, 1]) flatText(yard, q * 17, -45.7 + i * 9.14, 0.34, q)
  }
  for (let i = 1; i < 100; i++)
    if (i % 5)
      for (const x of [-23.4, -6, 6, 23.4])
        box(
          x,
          0.58,
          -45.7 + i * 0.914,
          0.7,
          0.08,
          0.14,
          chalk,
          chalk,
          PLAIN,
          0.85,
        )
  // Benches, coolers and cables down both sidelines.
  for (const q of [-1, 1]) {
    box(q * 29, 0.1, 0, 5.4, 0.3, 58, 0x3a2a4a, 0x4a3a5c)
    for (let i = 0; i < 7; i++) {
      box(q * 30.4, 0.4, -24 + i * 8, 0.7, 0.6, 6, 0xc4bcd0)
      box(q * 30.9, 0.9, -24 + i * 8, 0.16, 0.9, 6, q > 0 ? 0xb8283a : 0xc4bcd0)
    }
    for (let i = 0; i < 4; i++)
      box(q * 28.4, 0.4, -21 + i * 13, 0.9, 1.2, 0.9, 0xf0823a, 0xffffff)
    for (const z of [-45.7, 45.7, 54.9, -54.9])
      box(q * 24.4, 0.4, z, 0.5, 1.4, 0.5, 0xffa030, 0xffa030, PLAIN, 0.8)
  }
}
