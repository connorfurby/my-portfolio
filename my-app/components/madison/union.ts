// Union South, traced from the air and matched to photos: a stone wall on
// Randall, a long porch by the tracks, and a building that bends round its
// plaza. Then the plaza itself, and the walk where Orchard Street used to be.
import { tools, type Kit } from "./avenue"
const { sin, cos, max, min, PI, hypot, round, atan2 } = Math
type P2 = [number, number]
type V = [number, number, number]

// Five lines that run the same way round the bend, a point each. From the
// outside in: the edge of the building, the tall part's two faces, and the brick
// terrace over the plaza.
const edge: P2[] = [
  [-1997, 261.6],
  [-1978, 269.6],
  [-1960, 277.2],
  [-1941, 285.2],
  [-1918, 295],
  [-1904.5, 307],
  [-1904.5, 330],
  [-1904.5, 352],
  [-1904.5, 374],
]
const outer: P2[] = [
  [-1988, 289],
  [-1972, 291],
  [-1958, 296],
  [-1945, 303],
  [-1933, 313],
  [-1923, 326],
  [-1915, 341],
  [-1909.5, 357],
  [-1906.5, 374],
]
const inner: P2[] = [
  [-1988, 309],
  [-1975, 311],
  [-1962, 316],
  [-1951, 323.5],
  [-1942, 333],
  [-1934, 344],
  [-1928.5, 355],
  [-1925, 365],
  [-1923.5, 374],
]
export const terrace: P2[] = [
  [-1998, 323.5],
  [-1982, 324.5],
  [-1967, 328],
  [-1955, 334],
  [-1946, 342],
  [-1940, 351],
  [-1936, 361],
  [-1934, 370],
  [-1933, 379],
]
// How far east the plaza goes before it meets the terrace.
const shore = (z: number) => {
  for (let i = 1; i < terrace.length; i++) {
    const [a, b] = terrace[i - 1],
      [c, d] = terrace[i]
    if (z <= d) return a + ((c - a) * max(0, z - b)) / (d - b)
  }
  return z < 386 ? -1929 : -1904
}
export function buildUnion(k: Kit, floor: number) {
  const { PLAIN, LIGHT, PAVE, rand, height, quad, box } = k
  const { wall, lamp, pick, up, lay, course, sign } = tools(k)
  const flat = () => k.place(0, 0, 0, height(floor, 300) + 0.4)
  const stone = 0xb99c78,
    lime = 0xc4b8a4,
    bronze = 0x5e4650,
    metal = 0xa8a2ae,
    dark = 0x8a828e,
    wood = 0xb06c3c,
    brick = 0x8e4a3e,
    glass = 0x2f5a86,
    rail = 0xc8c2d0,
    sedum = 0x7a4a3c
  // A deck between two of the lines, and a wall standing on one.
  const deck = (
    a: P2[],
    b: P2[],
    y: number,
    rgb: number | ((i: number) => number),
    kind = PLAIN,
    glow = 0.12,
  ) => {
    for (let i = 1; i < a.length; i++) {
      const p = ([x, z]: P2): V => [x, y, z]
      quad(
        p(a[i - 1]),
        p(a[i]),
        p(b[i]),
        p(b[i - 1]),
        typeof rgb === "number" ? rgb : rgb(i - 1),
        kind,
        glow,
      )
    }
  }
  const back = (l: P2[]) => [...l].reverse()
  type Cell = [number, number?, number?]
  const along = (
    l: P2[],
    y0: number,
    y1: number,
    bay: number,
    floors: number,
    cell: (i: number, j: number, part: number) => Cell,
  ) => {
    let n = 0
    for (let i = 1; i < l.length; i++) {
      const long = hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]),
        m = max(1, round(long / bay)),
        from = n
      wall(l[i - 1], l[i], y0, y1, m, floors, (u, j) => cell(from + u, j, i))
      n += m
    }
  }
  // Something every so often along a line, turned to face out of it.
  const every = (
    l: P2[],
    gap: number,
    out: number,
    put: (x: number, z: number, turn: number, i: number) => void,
  ) => {
    let left = gap / 2,
      n = 0
    for (let i = 1; i < l.length; i++) {
      const [a, b] = l[i - 1],
        [c, d] = l[i],
        long = hypot(c - a, d - b),
        nx = -(d - b) / long,
        nz = (c - a) / long
      while (left <= long) {
        const t = left / long
        put(
          a + (c - a) * t + nx * out,
          b + (d - b) * t + nz * out,
          atan2(nx, nz),
          n++,
        )
        left += gap
      }
      left -= long
    }
  }
  const shift = (l: P2[], by: number) =>
    l.map(([x, z], i): P2 => {
      const [a, b] = l[max(0, i - 1)],
        [c, d] = l[min(l.length - 1, i + 1)],
        long = hypot(c - a, d - b)
      return [x - ((d - b) / long) * by, z + ((c - a) / long) * by]
    })
  // A box out along a line needs its own place, or it stands square.
  const stand = (
    x: number,
    z: number,
    turn: number,
    y: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    top = rgb,
    kind = PLAIN,
    glow = 0.12,
  ) => {
    k.place(x, z, turn, height(floor, 300) + 0.4)
    box(0, y, 0, w, h, d, rgb, top, kind, glow)
    flat()
  }

  flat()
  // ---------------------------------------------------- the wall on Randall
  box(-1996.5, 0, 303.3, 17, 15.6, 40.5, lime, dark)
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 5; j++)
      if (rand() < 0.5)
        box(
          -2005.05,
          j * 3.1,
          285.4 + i * 4.5,
          0.12,
          3,
          4.4,
          pick([0xcabfae, 0xb8ac98, 0xbfb29c]),
        )
  // Piers and blades of metal round the corner, over the way in.
  for (let i = 0; i < 6; i++) {
    box(-2003.4 + i * 2.9, 0, 324, 1.1, 14.4, 1.1, i % 2 ? stone : 0xc8aa84)
    box(-2003.4 + i * 2.9, 11.6, 325.2, 0.24, 0.5, 2.6, dark)
    box(-2003.4 + i * 2.9, 13, 325.2, 0.24, 0.5, 2.6, dark)
  }
  // ------------------------------------------- the low part, and its porches
  along(back(edge), 0, 4.8, 3.1, 1, (i) =>
    i % 4 === 0 ? [stone, PLAIN, 0.08] : lamp(0.7, 0x35406a, 0.25),
  )
  along(back(edge), 4.8, 9.6, 3.1, 1, (i, _, part) =>
    part < 5 && i % 3 === 1
      ? lamp(0.5, 0x35406a, 0.25)
      : [i % 2 ? bronze : 0x6a4e58, PLAIN, 0.08],
  )
  wall([-1997, 261.6], [-1997, 283], 0, 9.6, 5, 2, (i, j) =>
    j ? [bronze, PLAIN, 0.08] : i % 2 ? lamp(0.7, 0x35406a) : [stone],
  )
  // Ledgestone piers all along, standing clear of the wall to hold the roof.
  every(back(edge), 6.6, 1.9, (x, z, turn) => {
    stand(x, z, turn, 0, 1.5, 9.8, 1.5, stone)
    for (let y = 0.5; y < 9.4; y += 1.1)
      stand(
        x,
        z,
        turn,
        y,
        1.58,
        0.34,
        1.58,
        pick([0xcaa880, 0xa88a68, 0xbd9c74]),
      )
  })
  const lip = shift(edge, -3.6)
  deck(edge, lip, 9.7, wood, PLAIN, 0.2)
  deck(outer, lip, 10.7, (i) => (i < 4 ? 0xb8b0b4 : i === 4 ? 0xa89a94 : sedum))
  along(back(lip), 9.7, 10.7, 5, 1, () => [bronze, PLAIN, 0.1])
  wall(lip[0], outer[0], 9.7, 10.7, 4, 1, () => [bronze, PLAIN, 0.1])
  // Seams in the planting, the way the trays are laid.
  for (let i = 5; i < 9; i++)
    for (const t of [0.12, 0.5, 0.88]) {
      const a = outer[i],
        b = edge[i],
        p = (u: number): V => [
          a[0] + (b[0] - a[0]) * u,
          10.76,
          a[1] + (b[1] - a[1]) * u + (t - 0.5) * 14,
        ],
        [x0, y, z0] = p(0.06),
        [x1, , z1] = p(0.94)
      quad(
        [x0, y, z0 + 0.2],
        [x1, y, z1 + 0.2],
        [x1, y, z1 - 0.2],
        [x0, y, z0 - 0.2],
        0x5a4a44,
      )
    }
  // -------------------------------------------- the tall part, round the bend
  along(back(outer), 10.7, 15.4, 2.6, 1, (i) =>
    i % 3 === 1 ? lamp(0.4, 0x35406a, 0.3) : [i % 2 ? lime : 0xbcb09c],
  )
  // Brick and doors on the terrace, then two floors of glass between fins.
  along(inner, 4.8, 8.4, 2.5, 1, (i, _, part) =>
    part < 3
      ? i % 3
        ? lamp(0.5, glass, 0.35)
        : [lime]
      : i % 3 === 1
        ? lamp(0.7, 0x35406a, 0.3)
        : [i % 2 ? brick : 0x99544a],
  )
  along(inner, 8.4, 14.2, 1.7, 4, (_, j, part) =>
    j === 2 && part > 2
      ? [0x8f8a94, PLAIN, 0.1]
      : lamp(0.42, j % 2 ? 0x37689a : glass, 0.35),
  )
  every(inner, 5.1, 0.35, (x, z, turn) =>
    stand(x, z, turn, 8.4, 0.5, 5.8, 0.9, bronze),
  )
  const eave = shift(inner, 3),
    gutter = shift(outer, -1)
  deck(eave, inner, 14.2, wood, PLAIN, 0.35)
  deck(eave, gutter, 15.4, (i) => (i % 2 ? 0xc6c0c8 : 0xbcb6c0))
  along(eave, 14.2, 15.4, 5, 1, () => [bronze, PLAIN, 0.12])
  along(back(gutter), 14.8, 15.4, 5, 1, () => [bronze, PLAIN, 0.12])
  // Lights under the wood, a long row of them.
  every(inner, 3.4, 1.6, (x, z, turn) =>
    stand(x, z, turn, 14, 0.5, 0.16, 0.5, 0xfff0d0, 0xfff0d0, LIGHT, 1),
  )
  // The hotel floor and the plant behind a grey screen, set back again.
  const a = shift(outer, 3).slice(2),
    b = shift(inner, -5).slice(2)
  along(b, 15.4, 20.4, 3.2, 2, (_, j) => [j ? metal : dark, PLAIN, 0.1])
  along(back(a), 15.4, 20.4, 3, 2, (i, j) =>
    j || i % 3 ? [j ? metal : 0x9a949e, PLAIN, 0.1] : lamp(0.5, 0x35406a, 0.3),
  )
  wall(a[0], b[0], 15.4, 20.4, 3, 2, (_, j) => [j ? metal : dark, PLAIN, 0.1])
  deck(b, a, 20.4, (i) => (i % 2 ? 0xb4aeba : 0xaca6b2))
  // The south end: a tower of grey panels, glass at the corner.
  box(-1914, 0, 379.6, 19, 15.4, 11.4, metal, 0xb4aeba)
  box(-1914.4, 15.4, 379, 11, 3.4, 8, dark, 0x5a4d66)
  wall([-1923.6, 385.45], [-1904.4, 385.45], 0.4, 14.6, 8, 4, (i, j) =>
    i < 3 ? lamp(0.5, glass, 0.35) : [(i + j) % 2 ? metal : 0xb2acb8],
  )
  wall([-1904.35, 385.3], [-1904.35, 374], 0.4, 14.6, 4, 4, (i, j) =>
    i === 0 ? lamp(0.5, glass, 0.35) : [(i + j) % 2 ? metal : 0xb2acb8],
  )
  // ------------------------------------------------- the terrace, and its brick
  along(terrace, 0, 4, 3, 1, (i, _, part) =>
    part < 3
      ? i % 4 === 3
        ? [lime]
        : lamp(0.6, 0x35406a, 0.3)
      : i % 3
        ? [i % 2 ? brick : 0x99544a, PLAIN, 0.1]
        : lamp(0.8, 0x35406a, 0.3),
  )
  along(terrace, 4, 5, 6, 1, () => [bronze, PLAIN, 0.12])
  wall([-1933, 379], [-1923.6, 385.4], 0, 5, 4, 1, (i) => [
    i % 2 ? brick : 0x99544a,
  ])
  deck(terrace, inner, 5, 0xb9aeb4, PAVE)
  deck(
    [terrace[8], [-1923.6, 385.4]],
    [inner[8], [-1923.5, 374.2]],
    5,
    0xb9aeb4,
    PAVE,
  )
  every(terrace, 2.4, -0.2, (x, z, turn) => {
    stand(x, z, turn, 5, 0.12, 1.2, 0.12, rail)
    stand(x, z, turn, 5.5, 2.5, 0.08, 0.06, rail)
    stand(x, z, turn, 6.1, 2.5, 0.12, 0.14, rail)
  })
  // Yellow chairs, the ones in every photo.
  every(terrace, 6.2, -2.9, (x, z, turn, i) => {
    stand(x, z, turn, 5, 0.14, 0.9, 0.14, 0x3a3452)
    stand(x, z, turn, 5.9, 1.4, 0.1, 1.4, 0xcfc4d6)
    k.place(x, z, turn, height(floor, 300) + 0.4)
    for (const u of [-1.1, 1.1]) {
      box(u, 5, 0, 0.6, 0.5, 0.6, i % 4 ? 0xffc53a : 0xc5203a)
      box(u * 1.24, 5.5, 0, 0.1, 0.6, 0.6, i % 4 ? 0xffc53a : 0xc5203a)
    }
    flat()
  })
  // A stair from the terrace down to the plaza.
  {
    const [x, z] = [-1953.4, 336.4],
      turn = -0.72
    k.place(x, z, turn, height(floor, 300) + 0.4)
    for (let i = 0; i < 9; i++)
      box(0, 0, 0.6 + i * 0.62, 4.6, 5 - i * 0.55, 0.64, 0xcfc4bc)
    for (const q of [-2.4, 2.4])
      for (let i = 0; i < 9; i += 2)
        box(q, 5 - i * 0.55, 0.6 + i * 0.62, 0.12, 1.2, 0.12, rail)
    flat()
  }
  // The sunburst and the name.
  k.place(-2005.4, 303, 0, height(floor, 303) + 0.4)
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * PI * 2
    for (let r = 0.9; r < 2.6; r += 0.34)
      box(-0.1, 10 + cos(t) * r, sin(t) * r, 0.2, 0.3, 0.3, 0x4a4060)
  }
  box(-0.14, 9.7, 0, 0.2, 0.9, 0.9, 0xffd166, 0xffd166, LIGHT, 0.8)
  sign("UNION SOUTH", -0.2, 4.6, 0, 0.46, 0x3a3052, [0, 1], PLAIN, 0.2)
  flat()

  // ----------------------------------------------------------------- the plaza
  k.reset()
  const pale = 0xb8aeb8,
    seam = 0x7a7088,
    warm = 0x9c5f54
  for (let z = 325; z < 397; z += 4) {
    const to = max(shore(z), shore(z + 4)) + 0.6,
      from = z > 391 ? -2010 : -1972
    if (to > from + 1) lay(from, to, z, z + 4, pale, 0.34)
  }
  // Rings of brick that follow the building, and joints that cross them.
  for (const [off, w] of [
    [4, 0.8],
    [11, 0.8],
    [18, 0.8],
  ])
    course(
      shift(terrace, off).filter(([x, z]) => x > -1971 && z < 380),
      w,
      warm,
      0.4,
    )
  terrace.forEach(([x, z], i) => {
    if (i < 2) return
    const [u, v] = shift(terrace, 24)[i],
      t = min(1, u < -1971 ? (x + 1971) / (x - u) : 1)
    course(
      [
        [x, z],
        [x + (u - x) * t, z + (v - z) * t],
      ],
      0.16,
      seam,
      0.41,
    )
  })
  // Low stone seats in arcs, a step up each time.
  const seat = (off: number, from: number, to: number, h: number) =>
    every(shift(terrace, off).slice(from, to), 2.1, 0, (x, z, turn) => {
      k.place(x, z, turn, height(x, z) + 0.3)
      box(0, 0, 0, 2.16, h, 0.9, 0xcabfae, 0xd8cebe)
      k.reset()
    })
  seat(8, 3, 6, 0.6)
  seat(14.6, 4, 7, 0.6)
  seat(16.4, 4, 7, 1.1)
  // Long beds with prairie in them, on the corner by the steps to Dayton.
  const beds: P2[][] = [
    [
      [-1947, 359],
      [-1940.5, 368],
      [-1939, 381],
      [-1949, 381],
      [-1953, 372],
    ],
    [
      [-1949, 383.5],
      [-1939, 383.5],
      [-1938.6, 392],
      [-1951.5, 392],
    ],
    [
      [-1966, 392],
      [-1955, 392],
      [-1954, 384],
    ],
    [
      [-1934, 388],
      [-1908, 388],
      [-1908, 392.5],
      [-1934, 392.5],
    ],
  ]
  for (const p of beds) {
    const at = ([x, z]: P2, lift = 0.75): V => [x, up(x, z) + lift, z]
    for (let i = 1; i < p.length - 1; i++)
      quad(
        at(p[0]),
        at(p[i]),
        at(p[i + 1]),
        at(p[i + 1]),
        0x5a7a48,
        PLAIN,
        0.08,
      )
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length],
        long = hypot(r[0] - q[0], r[1] - q[1]),
        x = (q[0] + r[0]) / 2,
        z = (q[1] + r[1]) / 2
      k.place(x, z, atan2(-(r[1] - q[1]), r[0] - q[0]), height(x, z) + 0.2)
      box(0, 0, 0, long + 0.5, 0.75, 0.5, 0xcabfae, 0xd8cebe)
      k.reset()
    })
    const xs = p.map((v) => v[0]),
      zs = p.map((v) => v[1]),
      inside = (x: number, z: number) => {
        let odd = false
        for (let i = 0, j = p.length - 1; i < p.length; j = i++)
          if (
            p[i][1] > z !== p[j][1] > z &&
            x <
              ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) +
                p[i][0]
          )
            odd = !odd
        return odd
      }
    for (let i = 0; i < 150; i++) {
      const x = min(...xs) + rand() * (max(...xs) - min(...xs)),
        z = min(...zs) + rand() * (max(...zs) - min(...zs))
      if (!inside(x, z)) continue
      box(
        x,
        up(x, z) + 0.7,
        z,
        0.2,
        0.3 + rand() * 0.8,
        0.2,
        pick([0x7a8a4a, 0xa89a58, 0xc8a868, 0x8a5a6a, 0x5f8a54]),
      )
    }
  }
  for (const [x, z, s] of [
    [-1945, 368, 5.4],
    [-1946, 377, 6.4],
    [-1945, 388, 5.8],
    [-1958, 389.6, 5.4],
    [-1928, 390.4, 5.6],
    [-1914, 390.4, 6],
    [-1968.6, 334, 5.6],
    [-2009, 330, 6],
    [-2009, 350, 6],
  ])
    k.tree(x, height(x, z) + 0.3, z, s + rand() * 1.4, 3 + round(rand() * 4))
  // Steps down to the sidewalk between the beds.
  for (let i = 0; i < 4; i++)
    box(
      -1953.2,
      up(-1953, 393) + 0.1,
      392.6 + i * 0.7,
      3.2,
      0.5 - i * 0.1,
      0.72,
      0xcabfae,
    )

  // --------------------------------------- Orchard Street, now for walking on
  for (let z = 303; z < 397; z += 6)
    lay(-1904.4, -1878.4, z, min(397, z + 6), pale, 0.33)
  lay(-1892.6, -1884, 303, 397, warm, 0.38)
  for (let z = 306; z < 396; z += 7.5)
    lay(-1904, -1878.8, z, z + 0.4, seam, 0.4)
  for (const x of [-1892.6, -1884.2]) lay(x, x + 0.3, 303, 397, 0xcabfae, 0.41)
  const mall = (x: number, z: number, turn = 0) =>
    k.place(x, z, turn, height(x, z) + 0.36)
  for (let i = 0; i < 9; i++) {
    const z = 308.5 + i * 10
    mall(-1897, z)
    box(0, 0, 0, 3, 0.7, 3, 0xcabfae, 0x5a4034)
    box(0, 0.7, 0, 2.3, 0.3, 2.3, 0x5a7a48)
    k.reset()
    k.tree(
      -1897,
      height(-1897, z) + 0.9,
      z,
      5.2 + rand() * 1.2,
      3 + round(rand() * 4),
    )
    // A bench between each two, looking across at the walkers.
    if (i < 8) {
      mall(-1896.6, z + 5)
      box(0, 0.55, 0, 0.9, 0.14, 3, 0x9a6440)
      box(-0.42, 0.7, 0, 0.12, 0.8, 3, 0x9a6440)
      for (const q of [-1.2, 1.2]) box(0, 0, q, 0.8, 0.55, 0.14, 0x3a3452)
      k.reset()
    }
    // Lamps with a banner each, and racks against the computer scientists.
    if (i % 2) {
      mall(-1882.4, z)
      box(0, 0, 0, 0.6, 0.5, 0.6, 0x3a3452)
      box(0, 0.5, 0, 0.2, 5, 0.2, 0x3a3452)
      box(0, 5.5, 0, 0.9, 0.2, 0.9, 0x3a3452)
      box(0, 5.1, 0, 0.6, 0.4, 0.6, 0xfff0c8, 0xfff0c8, LIGHT, 1)
      box(0, 2.6, 0.7, 0.08, 1.9, 1, 0xc5203a, 0xc5203a, PLAIN, 0.35)
      k.reset()
    } else if (i) {
      mall(-1880.6, z - 3)
      for (let n = 0; n < 7; n++) {
        const c = pick([0xc5203a, 0x3f7fd8, 0x35304a, 0x4a9a6a, 0xe8a030])
        box(0, 0, n * 0.9, 0.1, 0.9, 0.1, 0xb8b2c4)
        box(0, 0.62, n * 0.9 + 0.3, 1, 0.1, 0.1, c)
        for (const q of [-0.62, 0.62])
          box(q, 0.05, n * 0.9 + 0.3, 0.66, 0.66, 0.08, 0x2b2440)
        box(0.5, 0.7, n * 0.9 + 0.3, 0.1, 0.4, 0.4, 0x2b2440)
      }
      k.reset()
    }
  }
  // Nothing with an engine past here.
  for (const z of [303.6, 396])
    for (let x = -1902; x < -1879; x += 2.9) {
      mall(x, z)
      box(0, 0, 0, 0.44, 1.1, 0.44, 0x8a86a0)
      box(0, 1.1, 0, 0.46, 0.14, 0.46, 0xfff0c8, 0xfff0c8, LIGHT, 0.8)
      k.reset()
    }
}
