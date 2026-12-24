// Lower State Street, Library Mall and East Campus Mall: everything between
// Lake Street and University Avenue. Modelled from photos over the map.
// Positions are metres from the Capitol, x east and z south, like the map.
import { tools, type Kit } from "./avenue"
import { bend } from "./hill"
const { sin, cos, max, min, PI, floor, abs, round } = Math
type P2 = [number, number]

// The centre line of State Street, and of the mall once cars turn off.
const bends = [
  [-1074, -21.5],
  [-964, -21],
  [-874, -19.1],
  [-545, -11.5],
  [-273, -5.9],
  [-120, -3],
]
export const stateLine = (x: number) => {
  let i = 0
  while (i < bends.length - 2 && x > bends[i + 1][0]) i++
  const [a, u] = bends[i],
    [b, v] = bends[i + 1]
  return u + (v - u) * min(1, max(0, (x - a) / (b - a)))
}
// Lake Street, from the houses down to the avenue.
export const lakeStreet: P2[] = [
  [-1070.5, -178],
  [-1071.5, -104],
  [-1073, -52],
  [-1076, 10],
  [-1079.5, 70],
  [-1081, 132],
]
export const MALL_X = -1208.5
// Food carts: x, z, and which side they serve from.
export const carts: [number, number, number][] = [
  [-1107, -30.6, 1],
  [-1118, -30.6, 1],
  [-1131, -30.6, 1],
  [-1149, -30.6, 1],
  [-1161, -30.6, 1],
  [-1112, -12.9, -1],
  [-1126, -12.9, -1],
  [-1142, -12.9, -1],
  [-1155, -12.9, -1],
  [-1168, -12.9, -1],
]
export const fountain: P2 = [-1212, -76]
// Mapped trees that would stand in the way. This file plants its own.
export function onRoute(x: number, z: number) {
  if (x > -1074 && x < -128 && abs(z - stateLine(x)) < 34) return true
  if (x > -1330 && x < -1066 && z > -44 && z < -4) return true
  if (x > -1312 && x < -1190 && z >= -4 && z < 142) return true
  return x > -1262 && x < -1164 && z > -112 && z <= -44
}

export function buildMall(k: Kit) {
  const {
    PLAIN,
    LIGHT,
    PAVE,
    LIFT,
    rand,
    height,
    quad,
    box,
    ring,
    gable,
    hip,
    arch,
    letters,
  } = k
  const { wall, lamp, pick, up, lay, walk: path, course } = tools(k)
  const NORTH = [-1, 0],
    SOUTH = [1, 0],
    EAST = [0, -1],
    WEST = [0, 1]

  // ------------------------------------------------------------------ paving
  k.reset()
  const pale = 0x85799c,
    dark = 0x574d73,
    road = 0x54476e,
    grass = 0x3a6a52,
    white = 0xe6def2
  // Lake Street.
  const lake = bend(lakeStreet)
  course(lake.slice(0, -12), 9.6, pale, 0.28)
  course(lake, 6, road, 0.38)
  for (const x of [-1082.6, -1066.2])
    for (let z = -29; z < -11; z += 1.7)
      lay(x - 1.5, x + 1.5, z, z + 0.85, white, 0.52, PAVE, 0.7)
  // The pedestrian mall: light concrete, darker granite bands, the bike line.
  lay(-1262, -1083.6, -34, -9, pale, 0.3)
  for (let x = -1087; x > -1258; x -= 7.5) lay(x - 0.5, x, -34, -9, dark, 0.35)
  for (let x = -1098; x > -1176; x -= 5)
    lay(x - 2.6, x, -21.7, -21.4, white, 0.38, PAVE, 0.6)
  // East Campus Mall runs south to the avenue in long narrow pavers.
  lay(-1220, -1198, -9, 142.8, pale, 0.3)
  lay(-1198, -1190, 56, 120, pale, 0.3)
  for (let i = 0; i < 420; i++) {
    const x = -1218.4 + floor(rand() * 40) * 0.5,
      z = -8 + rand() * 138,
      long = 1.2 + rand() * 4.4
    lay(x, x + 0.42, z, z + long, pick([dark, 0x665b81, 0xa296b3]), 0.35)
  }
  for (let z = 10; z < 132; z += 5)
    lay(MALL_X - 0.14, MALL_X + 0.14, z, z + 2.6, white, 0.38, PAVE, 0.6)

  // ------------------------------------------------------------ Library Mall
  const [fx, fz] = fountain
  lay(-1256, -1165, -110, -34, grass, 0.12, PLAIN, 0.05)
  lay(-1165, -1140, -40, -34, pale, 0.3)
  // Walks: around the lawn, across it, and a fan toward State Street.
  const walk = (a: P2, b: P2, w: number) => path(a, b, w, pale)
  walk([-1256, -106], [-1166, -106], 2)
  walk([-1168, -108], [-1168, -34], 2.6)
  walk([-1253, -108], [-1253, -34], 2.6)
  for (const [x, z] of [
    [-1168, -104],
    [-1253, -104],
    [-1168, -36],
    [-1253, -36],
    [-1212, -36],
    [-1168, -76],
    [-1253, -76],
  ] as P2[])
    walk(x < fx ? [x, z] : [fx, fz], x < fx ? [fx, fz] : [x, z], 1.7)
  // Hagenah Fountain, 1958.
  k.place(fx, fz)
  ring(0, 0.2, 0, 13, 13, 0.25, pale, pale, 28)
  ring(0, 0.4, 0, 7.6, 7.4, 0.9, 0xc8bccb, 0x8f84a4, 28)
  ring(0, 1.32, 0, 6.6, 6.6, 0.06, 0x4f86b8, 0x5f9fd0, 28, PLAIN, 0.55)
  ring(0, 1.2, 0, 2.2, 2, 0.9, 0xc8bccb, 0xb0a5bd, 20)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2
    for (let j = 0; j < 5; j++) {
      const t = j / 4,
        r = 1.5 + t * 3.6
      box(
        cos(a) * r,
        1.6 + 3.4 * (1 - (t * 1.5 - 0.4) ** 2),
        sin(a) * r,
        0.32,
        0.6,
        0.32,
        0xd6ecff,
        0xffffff,
        PLAIN,
        0.8,
      )
    }
  }
  box(0, 1.8, 0, 0.6, 4.6, 0.6, 0xe6f6ff, 0xffffff, PLAIN, 0.9)

  // --------------------------------------------------------------- furniture
  const ground = up(-1208, 20) * LIFT
  // From here on x and z are world metres, y is metres above the paving.
  const flat = () => k.place(0, 0, 0, ground + 0.3 * LIFT)
  flat()
  const tree = (x: number, z: number, size: number) =>
    k.tree(x, height(x, z) + 0.3, z, size + rand() * 1.6, 3 + floor(rand() * 5))
  // The tall grey light columns with one arm, on both malls.
  const mast = (x: number, z: number, dx: number, dz: number) => {
    box(x, 0, z, 0.32, 6.4, 0.32, 0x8a86a0)
    box(
      x + dx * 1.2,
      6.3,
      z + dz * 1.2,
      0.3 + abs(dx) * 2.4,
      0.26,
      0.3 + abs(dz) * 2.4,
      0x8a86a0,
    )
    box(
      x + dx * 1.7,
      6.12,
      z + dz * 1.7,
      0.24 + abs(dx) * 1.3,
      0.16,
      0.24 + abs(dz) * 1.3,
      0xffe5aa,
      0xffe5aa,
      LIGHT,
      1,
    )
  }
  const bench = (x: number, z: number, along: boolean) => {
    box(
      x,
      0.45,
      z,
      along ? 2.4 : 0.6,
      0.14,
      along ? 0.6 : 2.4,
      0xa9714e,
      0xc08a5e,
    )
    for (const q of [-0.9, 0.9])
      box(
        x + (along ? q : 0),
        0,
        z + (along ? 0 : q),
        0.16,
        0.45,
        0.16,
        0x2b2440,
      )
  }
  // A bed with a rusted steel edge, shrubs and a tree or two.
  const bed = (x: number, z: number, w: number, d: number) => {
    box(x, 0, z, w, 0.45, d, 0x7a4c44, 0x33584a)
    const n = max(3, round((w * d) / 3))
    for (let i = 0; i < n; i++)
      box(
        x + (rand() - 0.5) * (w - 1),
        0.4,
        z + (rand() - 0.5) * (d - 1),
        0.7 + rand() * 0.8,
        0.5 + rand() * 0.7,
        0.7 + rand() * 0.8,
        pick([0x3f7a58, 0x4c8a5f, 0x376b50, 0x9a4f58, 0xc98a4a]),
      )
  }
  const bikes = (x: number, z: number, n: number, along: boolean) => {
    for (let i = 0; i < n; i++) {
      const u = x + (along ? i * 0.95 : 0),
        w = z + (along ? 0 : i * 0.95),
        c = pick([0xe0384a, 0x5f9fd0, 0xffd166, 0x7fc0a8, 0xd7cfe6])
      for (const q of [-0.55, 0.55])
        box(
          u + (along ? 0 : q),
          0.1,
          w + (along ? q : 0),
          along ? 0.09 : 0.62,
          0.62,
          along ? 0.62 : 0.09,
          0x2b2440,
        )
      box(u, 0.62, w, along ? 0.1 : 1.1, 0.12, along ? 1.1 : 0.1, c)
      box(u, 0, w, along ? 0.08 : 0.7, 0.86, along ? 0.7 : 0.08, 0x8a86a0)
    }
  }
  // Two rows of trees down the pedestrian mall, with benches between them.
  for (let x = -1102, n = 0; x > -1262; x -= 11, n++) {
    if (x < -1196 && x > -1232) {
      tree(x, -32.4, 6.4)
      continue
    }
    tree(x, -32.6, 6.2)
    if (x > -1190 || x < -1236) tree(x, -10.6, 5.6)
    bench(x - 5, -27.4, true)
    if (n % 2 && x > -1190) mast(x - 5.5, -14.6, 0, -1)
  }
  // Memorial Library's dark information pillars with a lit poster.
  for (const [x, z] of [
    [-1099, -26],
    [-1138, -28.2],
    [-1176, -28.4],
    [-1100, -15],
  ] as P2[]) {
    box(x, 0, z, 0.5, 3.4, 1.5, 0x3a3658)
    for (const q of [-1, 1]) {
      box(
        x + q * 0.27,
        0.8,
        z,
        0.06,
        1.7,
        1.1,
        pick([0xffd98a, 0x9fd8e8, 0xff8f7a]),
        0,
        LIGHT,
        0.9,
      )
      box(
        x + q * 0.27,
        2.75,
        z,
        0.06,
        0.35,
        1.3,
        0xfff0d0,
        0xfff0d0,
        PLAIN,
        0.7,
      )
    }
  }
  // Food carts, each with its own colours, hatch, menu board and umbrella.
  const liveries = [
    [0xf2b632, 0xc5203a],
    [0x3f9a6a, 0xfff0d0],
    [0x3b7fc0, 0xffd166],
    [0xe8743a, 0xfff0d0],
    [0xb03a5e, 0xffd9a0],
    [0x2fa39a, 0xf58c79],
    [0xfff0d0, 0xc5203a],
    [0x7a4fa0, 0xffd166],
  ]
  carts.forEach(([x, z, q], i) => {
    const [body, trim] = liveries[(i * 3) % 8]
    box(x, 0.55, z, 4.2, 2.3, 2.2, body, 0xd7cfe6, PLAIN, 0.25)
    box(x, 2.85, z, 4.5, 0.2, 2.5, trim, trim, PLAIN, 0.3)
    box(x - 1, 3, z, 0.9, 0.5, 0.9, 0x8a86a0)
    box(x + 0.2, 1.35, z + q * 1.12, 2.7, 1.1, 0.08, 0xffe5aa, 0, LIGHT, 1)
    box(x + 0.2, 1.2, z + q * 1.3, 2.9, 0.12, 0.5, 0xd7cfe6)
    for (let s = 0; s < 6; s++)
      box(
        x - 1.05 + s * 0.5,
        2.42,
        z + q * 1.7,
        0.5,
        0.16,
        1.3,
        s % 2 ? trim : 0xfff6e6,
        s % 2 ? trim : 0xfff6e6,
        PLAIN,
        0.4,
      )
    for (const u of [-1.4, 1.4])
      box(x + u, 0, z + q * 1.02, 0.8, 0.8, 0.3, 0x2b2440)
    box(x + 2.8, 0, z + q * 1.8, 0.7, 1.2, 0.12, 0x2b2440)
    if (i % 2) {
      ring(x - 3.6, 0, z + q * 2, 0.06, 0.06, 2.6, 0xd7cfe6, 0, 5)
      ring(x - 3.6, 2.3, z + q * 2, 1.7, 0.05, 0.7, trim, 0, 8, PLAIN, 0.35)
      ring(x - 3.6, 0.7, z + q * 2, 0.7, 0.7, 0.1, 0xd7cfe6, 0xd7cfe6, 8)
    }
  })

  // Both limestone neighbours are built from walls with real depth: piers stand
  // out, windows sit back. A wall runs a to b with the outside on its left.
  const slabOn = (
    [a, b]: P2,
    [c, d]: P2,
    y0: number,
    y1: number,
    rgb: number,
    out: number,
    kind = PLAIN,
    glow = 0.12,
  ) => {
    const l = Math.hypot(c - a, d - b),
      nx = (-(d - b) / l) * out,
      nz = ((c - a) / l) * out
    quad(
      [a + nx, y0, b + nz],
      [c + nx, y0, d + nz],
      [c + nx, y1, d + nz],
      [a + nx, y1, b + nz],
      rgb,
      kind,
      glow,
    )
  }
  const along2 = ([a, b]: P2, [c, d]: P2, t: number, out = 0): P2 => {
    const l = Math.hypot(c - a, d - b)
    return [
      a + (c - a) * t - ((d - b) / l) * out,
      b + (d - b) * t + ((c - a) / l) * out,
    ]
  }
  // The four sides of a block, listed so the outside stays outside.
  const sides = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
  ): [P2, P2][] => [
    [
      [x1, z0],
      [x0, z0],
    ],
    [
      [x0, z0],
      [x0, z1],
    ],
    [
      [x0, z1],
      [x1, z1],
    ],
    [
      [x1, z1],
      [x1, z0],
    ],
  ]
  const pane = (a: P2, b: P2, y0: number, y1: number, share: number) => {
    const lit = rand() < share
    slabOn(
      a,
      b,
      y0,
      y1,
      lit ? pick([0xffdaab, 0xffc98a, 0xffe5aa]) : 0x33476a,
      0,
      lit ? LIGHT : PLAIN,
      lit ? 0.8 : 0.3,
    )
  }
  // --------------------------------------------------------- Memorial Library
  // Pale Bedford stone from 1953: tall bays of glass between flat piers, a pink
  // granite door on the mall, and the stacks stepping up behind.
  {
    const lime = 0x93857c,
      light = 0xa4968a,
      shade = 0x776a68,
      spandrel = 0x55637c
    k.place(0, 0, 0, height(-1120, -60))
    const bays = (
      a: P2,
      b: P2,
      top: number,
      { gap = 4.2, base = 4.4, share = 0.4, rows = 3 } = {},
    ) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = max(1, round((l - 5) / gap)),
        edge = (l - n * gap) / 2,
        at = (u: number, out = 0) => along2(a, b, u / l, out)
      slabOn(a, b, -2, top, lime, 0)
      // Courses in the stone.
      for (let y = 1.2; y < top; y += 1.6)
        slabOn(a, b, y, y + 0.07, shade, 0.03)
      slabOn(a, b, base - 0.5, base, light, 0.35)
      slabOn(a, b, top - 1.1, top - 0.8, light, 0.3)
      for (let i = 0; i < n; i++) {
        const u = edge + i * gap
        // Low windows in the base.
        pane(at(u + 1, 0.05), at(u + gap - 1, 0.05), 1.3, 2.9, 0.5)
        // The tall bay: glass, blue panels between floors, thin mullions.
        const h = (top - 2 - base) / rows
        for (let j = 0; j < rows; j++) {
          const y = base + j * h
          slabOn(
            at(u + 0.7),
            at(u + gap - 0.7),
            y,
            y + h * 0.26,
            spandrel,
            0.06,
          )
          pane(
            at(u + 0.7, 0.06),
            at(u + gap - 0.7, 0.06),
            y + h * 0.26,
            y + h,
            share,
          )
          slabOn(
            at(u + 0.7),
            at(u + gap - 0.7),
            y + h * 0.62,
            y + h * 0.66,
            0x3c4258,
            0.09,
          )
        }
        for (const q of [1 / 3, 2 / 3]) {
          const m = u + 0.7 + (gap - 1.4) * q
          slabOn(at(m - 0.06), at(m + 0.06), base, top - 2, 0x4a4e64, 0.12)
        }
      }
      // Piers, proud of the glass, with a cap.
      for (let i = 0; i <= n; i++) {
        const [x, z] = at(edge + i * gap, 0.3)
        box(x, base, z, 1.3, top - 2 - base, 1.3, light, light)
      }
    }
    const block = (
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      top: number,
      skip: number[] = [],
    ) => {
      sides(x0, x1, z0, z1).forEach(([a, b], i) => {
        if (!skip.includes(i)) bays(a, b, top)
      })
      box(
        (x0 + x1) / 2,
        top,
        (z0 + z1) / 2,
        x1 - x0 + 0.9,
        0.7,
        z1 - z0 + 0.9,
        light,
        0x5b5064,
      )
    }
    // Wings on the mall and on Lake Street, and the long side on Langdon.
    // Lake Street and its sidewalk run along x = -1093.
    block(-1162, -1141, -107, -40, 17)
    block(-1116, -1095, -107, -34, 17)
    block(-1141, -1116, -107, -57, 18.4, [1, 3])
    // Setbacks: each tier has its own ribbon of dark glass.
    for (const [x0, x1, z0, z1, y, h] of [
      [-1156, -1101, -101, -62, 17.6, 4.6],
      [-1146, -1103, -98, -66, 22.2, 4.6],
      [-1130, -1105, -96, -70, 26.8, 6.4],
    ]) {
      box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0, lime, 0x5b5064)
      box(
        (x0 + x1) / 2,
        y + h,
        (z0 + z1) / 2,
        x1 - x0 + 0.6,
        0.4,
        z1 - z0 + 0.6,
        light,
        0x5b5064,
      )
      for (const [a, b] of sides(x0, x1, z0, z1)) {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = round(l / 2.6)
        for (let i = 1; i < n - 1; i++)
          pane(
            along2(a, b, (i + 0.14) / n, 0.06),
            along2(a, b, (i + 0.86) / n, 0.06),
            y + 1.4,
            y + 3.3,
            0.3,
          )
      }
    }
    // The pink granite door on the mall, up its steps.
    box(-1163.6, 0, -73.5, 4, 7.4, 17, 0xb08484, 0x9a7274)
    box(-1165.8, 0.9, -73.5, 0.5, 5, 7.4, 0xffe5aa, 0xffe5aa, LIGHT, 0.85)
    for (const q of [-3.8, -1.3, 1.3, 3.8])
      box(-1166, 0.9, -73.5 + q, 0.4, 5.2, 0.35, 0x8a6468)
    for (let i = 0; i < 5; i++)
      box(-1167.5 - i * 0.5, 0, -73.5, 5.4 - i, 0.9 - i * 0.18, 20, 0xb9aebf)
    k.place(-1165.8, -73.5, -PI / 2, height(-1120, -60))
    letters("LIBRARY", 0, 6.2, 0, 0.2, 0x4a3038, 0, PLAIN)
    k.place(0, 0, 0, height(-1120, -60))
    // The State Street doors, in the court between the wings.
    for (let i = 0; i < 5; i++)
      box(-1128.5, i * 0.28, -44.5 - i * 0.6, 25, 0.28, 24 - i * 1.2, 0xb9aebf)
    box(-1128.5, 4.9, -44, 24, 0.6, 7, 0xd0c2c4, 0x8f84a4)
    for (let i = 0; i < 6; i++)
      box(-1139 + i * 4.2, 1.4, -41.2, 0.5, 3.6, 0.5, 0x8a86a0)
    box(-1128.5, 4.75, -44, 22, 0.12, 5.4, 0xffe5aa, 0xffe5aa, LIGHT, 0.8)
    k.place(-1128.5, -40.2, PI, height(-1120, -60))
    letters("LIBRARY", 0, 7.4, 0, 0.62, 0x3a3658, 0, PLAIN)
  }
  // ----------------------------------------------- Wisconsin Historical Society
  // Beaux-Arts limestone from 1900. A rusticated base, two tall storeys of
  // pedimented windows between pilasters, an attic, and a balustrade. The front
  // on Library Mall trades its pilasters for a row of Ionic columns.
  {
    const lime = 0x90826f,
      trim = 0xa99b86,
      shade = 0x6b5f56,
      [x0, x1, z0, z1] = [-1322, -1262, -106, -46]
    k.place(0, 0, 0, height(-1262, -76))
    const front = (a: P2, b: P2, columns: boolean) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = 11,
        end = 7.2,
        gap = (l - end * 2) / n,
        at = (u: number, out = 0) => along2(a, b, u / l, out)
      slabOn(a, b, -3, 19, lime, 0)
      // Deep joints in the base, then a wide belt.
      for (let j = 0; j < 7; j++)
        slabOn(a, b, 0.2 + j * 0.72, 0.32 + j * 0.72, shade, 0.62)
      for (let j = 0; j < 7; j++)
        slabOn(a, b, -0.4 + j * 0.72, 0.2 + j * 0.72, lime, 0.6)
      slabOn(a, b, 4.9, 5.7, trim, 0.9)
      const bay = (u: number, w: number, first: boolean) => {
        const p = (q: number, out: number) => at(u + q, out)
        pane(p(-w, 0.68), p(w, 0.68), 1.1, 3.6, 0.45)
        slabOn(p(-w - 0.25, 0), p(w + 0.25, 0), 3.6, 4.1, trim, 0.72)
        // Principal floor, with a pediment, and a square window above.
        slabOn(p(-w - 0.35, 0), p(w + 0.35, 0), 6.2, 11.2, trim, 0.05)
        pane(p(-w, 0.1), p(w, 0.1), 6.8, 10.7, 0.5)
        slabOn(p(-0.06, 0), p(0.06, 0), 6.8, 10.7, 0x4a4a60, 0.14)
        slabOn(p(-w, 0), p(w, 0), 9.2, 9.35, 0x4a4a60, 0.14)
        slabOn(p(-w - 0.6, 0), p(w + 0.6, 0), 11.2, 11.6, trim, 0.4)
        if (first) {
          const [s, e, m] = [p(-w - 0.6, 0.4), p(w + 0.6, 0.4), p(0, 0.4)]
          quad(
            [s[0], 11.6, s[1]],
            [e[0], 11.6, e[1]],
            [m[0], 12.6, m[1]],
            [m[0], 12.6, m[1]],
            trim,
          )
        }
        slabOn(p(-w - 0.2, 0), p(w + 0.2, 0), 12.9, 15.1, trim, 0.05)
        pane(p(-w + 0.1, 0.1), p(w - 0.1, 0.1), 13.1, 14.9, 0.4)
      }
      for (let i = 0; i < n; i++) bay(end + (i + 0.5) * gap, 0.95, i % 2 === 0)
      for (const u of [end * 0.55, l - end * 0.55]) bay(u, 1.1, true)
      for (let i = 0; i <= n; i++) {
        const u = end + i * gap,
          [x, z] = at(u, columns ? 1.5 : 0.25)
        if (columns) {
          ring(x, 5.7, z, 0.66, 0.54, 9.6, trim, 0, 12)
          box(x, 5.7, z, 1.6, 0.4, 1.6, trim)
          box(x, 15, z, 1.8, 0.5, 1.2, trim)
        } else {
          box(x, 5.7, z, 0.9, 9.4, 0.9, trim)
          box(x, 15.1, z, 1.2, 0.4, 1.2, trim)
        }
      }
      // Quoins on the corners.
      for (let j = 0; j < 14; j++)
        for (const [s, e] of [
          [0, j % 2 ? 1 : 1.5],
          [l - (j % 2 ? 1 : 1.5), l],
        ])
          slabOn(at(s), at(e), 5.9 + j * 0.7, 6.45 + j * 0.7, trim, 0.12)
      // Frieze windows, cornice with its dentils, and the balustrade.
      slabOn(a, b, 15.5, 15.9, trim, columns ? 2.2 : 0.9)
      for (let i = 0; i < 22; i++) {
        const u = ((i + 0.5) * l) / 22
        pane(at(u - 0.5, 0.06), at(u + 0.5, 0.06), 16.4, 17.5, 0.3)
      }
      for (let u = 0.6; u < l; u += 1.3)
        slabOn(at(u), at(u + 0.6), 17.9, 18.4, trim, 1)
    }
    sides(x0, x1, z0, z1).forEach(([a, b], i) => front(a, b, i === 3))
    // The porch the columns stand on.
    box(x1 + 1.2, 0, -76, 3, 5.7, 47, lime, trim)
    box(x1 + 1.1, 15.5, -76, 3.4, 3.4, 47, lime, trim)
    for (let i = 0; i < 11; i++) {
      const z = -97.5 + i * 4.3
      if (abs(z + 76) < 9) continue
      arch(
        x1 + 2.76,
        0.9,
        z,
        1.9,
        3.1,
        EAST,
        rand() < 0.6 ? 0xffc49d : 0x4a4670,
      )
    }
    for (let j = 1; j < 7; j++)
      box(x1 + 2.7, j * 0.8, -76, 0.12, 0.1, 47, shade)
    // The name, cut into the frieze.
    k.place(x1 + 2.86, -76, PI / 2, height(-1262, -76))
    letters("HISTORICAL SOCIETY", 0, 16.4, 0, 0.3, 0x4a4048, 0, PLAIN)
    k.place(0, 0, 0, height(-1262, -76))
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2]
    box(mx, 18.4, mz, x1 - x0 + 3, 0.9, z1 - z0 + 3, trim, shade)
    for (const [a, b] of sides(x0 - 0.8, x1 + 0.8, z0 - 0.8, z1 + 0.8)) {
      const n = 46
      for (let i = 0; i <= n; i++) {
        const [x, z] = along2(a, b, i / n)
        box(x, 19.3, z, i % 6 ? 0.28 : 0.9, 1.2, i % 6 ? 0.28 : 0.9, trim)
      }
      const [x, z] = along2(a, b, 0.5),
        flat2 = a[1] === b[1]
      box(x, 20.5, z, flat2 ? 62 : 0.7, 0.3, flat2 ? 0.7 : 62, trim)
    }
    box(mx, 19.3, mz, 40, 2.6, 34, shade, 0x5b5064)
    // The steps on the mall.
    for (let i = 0; i < 6; i++)
      box(
        x1 + 5.4 + i * 0.7,
        0,
        -76,
        5 - i * 0.6,
        3 - i * 0.5,
        16,
        trim,
        0xb9aebf,
      )
    box(x1 + 2.9, 0.6, -76, 0.4, 3.9, 3, 0xffe5aa, 0xffe5aa, LIGHT, 0.85)
  }

  // ------------------------------------------------- the south side of the mall
  flat()
  // University Book Store block: a glass front and a red sign band.
  wall([-1095, -9.3], [-1113, -9.3], 0, 4.4, 10, 1, (i) =>
    i % 7 === 6 ? [0x8c2f44, PLAIN, 0.2] : lamp(0.5, 0x35527c, 0.3),
  )
  box(-1104.2, 4.4, -9.7, 18.6, 3.6, 1, 0xb8283a, 0xb8283a, PLAIN, 0.4)
  k.place(-1104.2, -10.3, 0, ground + 0.4)
  letters("BOOK STORE", 0, 6.2, 0, 0.4, 0xfff0dc, 0, PLAIN)
  flat()
  wall([-1115, -9.3], [-1137, -9.3], 0, 4, 9, 1, (i) =>
    i % 3 === 2 ? [0x7a5a50, PLAIN, 0.1] : lamp(0.9, 0x35527c, 0.3),
  )
  for (const [x, c] of [
    [-1120, 0x2fa39a],
    [-1127, 0xe8743a],
    [-1133.5, 0x3b7fc0],
  ])
    box(x, 3.7, -10.2, 5, 0.3, 1.8, c, c, PLAIN, 0.4)

  // St. Paul's: dark brick banded with cream stone, an arcade, a glowing
  // mosaic in a great round arch, and an open belfry under a small gable.
  {
    const brick = 0x74383f,
      cream = 0xd9bfa4
    const banded = (x: number, z: number, w: number, d: number, h: number) => {
      for (let y = 0; y < h; y += 1.5) {
        box(x, y, z, w, min(1.15, h - y), d, brick, 0x5a4458)
        if (h - y > 1.2) box(x, y + 1.15, z, w + 0.06, 0.35, d + 0.06, cream)
      }
      box(x, h, z, w + 0.8, 0.5, d + 0.8, cream, 0x5a4458)
    }
    banded(-1156.5, 5, 23, 28, 11)
    banded(-1156.5, 4, 13, 28, 17)
    const f = -10.1
    box(-1156.5, 0, f, 22.6, 4.6, 0.9, cream, cream)
    for (let i = 0; i < 5; i++)
      arch(-1156.5 + (i - 2) * 4.3, 0.2, f - 0.5, 3, 4, NORTH, 0xffd09a)
    // The arch, its ring of stone, and the mosaic.
    arch(-1156.5, 5.4, f - 0.06, 9.4, 10.6, NORTH, cream, PLAIN, 0.2)
    arch(-1156.5, 5.6, f - 0.1, 8, 9.7, NORTH, 0x4a2838, PLAIN, 0.1)
    for (let i = 0; i < 3; i++)
      arch(-1156.5 + (i - 1) * 2.2, 5.9, f - 0.16, 1.2, 2.5, NORTH)
    const disc = (r: number, out: number, c: number, glow: number) => {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * PI * 2,
          b = ((i + 1) / 20) * PI * 2,
          y = 11.7,
          x = -1156.5
        quad(
          [x, y, f - out],
          [x - cos(a) * r, y + sin(a) * r, f - out],
          [x - cos(b) * r, y + sin(b) * r, f - out],
          [x - cos(b) * r, y + sin(b) * r, f - out],
          c,
          glow > 0.6 ? LIGHT : PLAIN,
          glow,
        )
      }
    }
    disc(2.9, 0.14, 0xffc24a, 0.9)
    disc(2.3, 0.18, 0x3b6fb0, 0.55)
    for (let i = 0; i < 26; i++) {
      const a = rand() * PI * 2,
        r = 0.5 + rand() * 1.7
      box(
        -1156.5 + cos(a) * r,
        11.55 + sin(a) * r,
        f - 0.24,
        0.34,
        0.34,
        0.06,
        pick([0xffd98a, 0xffffff, 0xff9a6a, 0x9fd8e8]),
        0,
        LIGHT,
        0.9,
      )
    }
    // Belfry.
    box(-1156.5, 17.5, -7.4, 9.4, 0.5, 4, cream)
    for (let i = 0; i < 6; i++)
      box(-1161 + i * 1.8, 18, -7.4, 0.5, 2.9, 3.4, brick)
    for (let i = 0; i < 5; i++)
      arch(-1160.1 + i * 1.8, 18, -8.6, 1.3, 2.7, NORTH, 0x2b2440, PLAIN)
    box(-1156.5, 20.9, -7.4, 9.8, 0.5, 4.2, cream)
    gable(-1156.5, 21.4, -7.4, 9.8, 2, 4.2, 0x5a4458, false, brick)
    box(-1156.5, 23.2, -9, 0.25, 2.4, 0.25, 0xffe9c4, 0xffe9c4, PLAIN, 0.7)
    box(-1156.5, 24.4, -9, 1.3, 0.25, 0.25, 0xffe9c4, 0xffe9c4, PLAIN, 0.7)
  }

  // Pres House: rough pale Lannon stone with yellow seams, slate gables, and a
  // square tower tucked into the corner.
  {
    const lannon = 0x9c8068,
      seam = 0xb08f5e,
      slate = 0x4c4668,
      trim = 0xb09e8d
    const rough = (
      x0: number,
      x1: number,
      z: number,
      y0: number,
      y1: number,
      out: number,
      n: number,
    ) => {
      for (let i = 0; i < n; i++)
        box(
          x0 + rand() * (x1 - x0),
          y0 + rand() * (y1 - y0),
          z + out,
          1 + rand(),
          0.4,
          0.1,
          pick([seam, 0x7b7080, 0xa99c92]),
        )
    }
    // Student centre, its gable end to the mall.
    box(-1180, 0, 6, 11, 9, 28, lannon)
    gable(-1180, 9, 6, 12, 7.6, 28.6, slate, false, lannon)
    rough(-1185, -1175, -8, 0.6, 8.4, -0.06, 80)
    for (const x of [-1185.4, -1174.6]) {
      box(x, 0, -8.4, 1.1, 7, 1.6, lannon, trim)
      box(x, 7, -8.2, 0.9, 0.6, 1.1, trim)
    }
    // The stone oriel, and doors and bays below it.
    box(-1180, 5.6, -8.9, 5.4, 4.4, 1.9, trim, slate)
    wall([-1177.6, -9.9], [-1182.4, -9.9], 6.4, 9.6, 5, 3, () =>
      lamp(0.75, 0x4a5f86, 0.3),
    )
    for (const x of [-1183, -1180, -1177])
      arch(x, 1.2, -8.2, 1.9, 3.4, NORTH, rand() < 0.8 ? 0xffc49d : 0x4a5f86)
    arch(-1180, 11.6, -8.45, 0.7, 2.4, NORTH, 0x2b2440, PLAIN)
    // Tower.
    const tx = -1190,
      tz = -0.6
    box(tx, 0, tz, 7.4, 20, 7.4, lannon)
    for (let i = 0; i < 140; i++) {
      const side = floor(rand() * 3),
        u = (rand() - 0.5) * 6,
        y = 0.8 + rand() * 18
      const c = pick([seam, 0x7b7080, 0xa99c92])
      if (side === 0) box(tx + u, y, tz - 3.74, 1 + rand(), 0.4, 0.1, c)
      else
        box(
          tx + (side === 1 ? 3.74 : -3.74),
          y,
          tz + u,
          0.1,
          0.4,
          1 + rand(),
          c,
        )
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        box(tx + a * 3.6, 0, tz + b * 3.6, 1.5, 18, 1.5, lannon, trim)
        box(tx + a * 3.6, 18, tz + b * 3.6, 1, 4, 1, trim)
        ring(tx + a * 3.6, 22, tz + b * 3.6, 0.7, 0, 1.7, trim, 0, 4)
      }
    arch(tx, 0, tz - 3.8, 3.2, 4.4, NORTH, trim, PLAIN)
    arch(tx, 0, tz - 3.86, 2.3, 3.7, NORTH, 0x6b3f34, PLAIN, 0.15)
    box(tx, 6, tz - 4.1, 2.8, 3, 1.1, trim, slate)
    box(tx, 6.6, tz - 4.7, 2.1, 1.9, 0.1, 0xffdaab, 0, LIGHT, 0.8)
    for (const [x, z, d] of [
      [tx, tz - 3.82, NORTH],
      [tx + 3.82, tz, EAST],
      [tx - 3.82, tz, WEST],
      [tx, tz + 3.82, SOUTH],
    ] as [number, number, number[]][]) {
      arch(x, 13, z, 3.2, 5.4, d, trim, PLAIN)
      arch(
        x * 1 + d[1] * -0.06,
        13.4,
        z + d[0] * 0.06,
        2.3,
        4.6,
        d,
        0x3a3658,
        PLAIN,
      )
    }
    box(tx, 20, tz, 8, 0.7, 8, trim, slate)
    ring(tx, 20.7, tz, 1.5, 1.4, 2.4, trim, 0, 8)
    ring(tx, 23.1, tz, 1.8, 0, 3.2, 0x6f9a8c, 0, 8)
    // Chapel: its west gable faces East Campus Mall over three arched doors.
    box(-1184, 0, 18, 23, 8.6, 15, lannon)
    gable(-1184, 8.6, 18, 23.6, 8.8, 16, slate, true, lannon)
    const w = -1195.6
    arch(w, 6.4, 18, 5, 8, WEST, trim, PLAIN)
    arch(w - 0.08, 6.7, 18, 4, 7, WEST, 0xffb98a, LIGHT, 0.7)
    for (const q of [-1, 0, 1])
      box(w - 0.14, 6.7, 18 + q * 1.1, 0.1, 6, 0.2, trim)
    box(w - 0.6, 0, 18, 1.8, 5, 11, lannon, trim)
    for (const q of [-1, 0, 1]) {
      arch(w - 1.55, 0, 18 + q * 3.2, 2.5, 4, WEST, trim, PLAIN)
      arch(w - 1.62, 0, 18 + q * 3.2, 1.8, 3.4, WEST, 0x6b3f34, PLAIN, 0.15)
    }
    for (let i = 0; i < 130; i++)
      box(
        w,
        1 + rand() * 7,
        11 + rand() * 14,
        0.12,
        0.4,
        1 + rand(),
        pick([seam, 0x7b7080, 0xa99c92]),
      )
  }

  // University Club: dark red brick, cream window groups, steep gables.
  {
    const brick = 0x7d4046,
      cream = 0xe2cdb2,
      slate = 0x6f6a88
    box(-1231.5, 0, 16, 24, 11, 47, brick)
    box(-1231.5, 3.6, 16, 24.3, 0.4, 47.3, cream)
    box(-1231.5, 10.8, 16, 25, 0.5, 48, cream)
    gable(-1231.5, 11.3, 16, 25, 7, 48, slate, false, brick)
    const group = (x: number, y: number, z: number, d: number[]) => {
      const e = d[0] ? 0 : 1
      box(x, y - 0.3, z, e ? 0.12 : 3.2, 2.6, e ? 3.2 : 0.12, cream)
      for (const q of [-0.95, 0, 0.95])
        box(
          x + (e ? (d[1] < 0 ? 0.1 : -0.1) : q),
          y,
          z + (e ? q : -0.1),
          e ? 0.06 : 0.75,
          2,
          e ? 0.75 : 0.06,
          rand() < 0.55 ? pick([0xffdaab, 0xffc49d]) : 0x4a5f86,
          0,
          LIGHT,
          rand() < 0.5 ? 0.9 : 0.4,
        )
    }
    // Cross gables, two over the mall and one over State Street.
    for (const z of [2, 30]) {
      box(-1220, 0, z, 3, 11, 10, brick)
      gable(-1223, 11, z, 9, 7.6, 10, slate, true, brick)
      box(-1218.4, 11.8, z, 0.12, 2.6, 2.6, cream)
      box(-1218.3, 12.1, z, 0.06, 1.9, 1.9, 0xffdaab, 0, LIGHT, 0.8)
      box(-1218.7, 18.5, z, 0.7, 1.1, 0.5, cream)
      for (const y of [1, 4.8, 8])
        for (const q of [-2.4, 2.4]) group(-1218.45, y, z + q, EAST)
    }
    for (const y of [4.8, 8])
      for (const z of [10.5, 16, 21.5]) group(-1219.4, y, z, EAST)
    // The canted bay at the corner, and the arched porch.
    ring(-1238, 0, -7.6, 3.6, 3.6, 9.6, brick, slate, 8)
    ring(-1238, 9.6, -7.6, 3.9, 0, 3, slate, 0, 8)
    box(-1226, 0, -8, 10, 11, 2.6, brick)
    gable(-1226, 11, -4, 10, 7.4, 10.6, slate, false, brick)
    for (const y of [1, 4.8, 8]) {
      for (const q of [-2.3, 2.3]) group(-1226 + q, y, -9.36, NORTH)
      group(-1238, y, -11.3, NORTH)
    }
    group(-1226, 12, -9.36, NORTH)
    box(-1217, 0, 16, 3.4, 3.8, 11, cream, slate)
    for (const q of [-1, 0, 1])
      arch(-1215.2, 0, 16 + q * 3.4, 2.5, 3.2, EAST, 0xffc49d, LIGHT, 0.7)
    for (const [x, z] of [
      [-1236, 8],
      [-1236, 26],
    ])
      box(x, 14, z, 1.8, 6.4, 1.8, brick, cream)
  }

  // ------------------------------------------------------------- the junction
  // "Both/And": two perforated steel profiles, an orange disc, and a boulder.
  {
    const x = -1228,
      z = -19.5,
      steel = 0xb9bdd0
    ring(x, 0, z, 7.4, 7.4, 0.7, 0xd8cedd, 0x33584a, 22)
    ring(x, 0.7, z, 5.6, 5.6, 0.05, pale, pale, 22)
    for (const [dz, flip] of [
      [-1.3, 1],
      [1.3, -1],
    ]) {
      // A face in profile, in courses.
      const nose = [2.2, 2.3, 2.4, 1.9, 2.5, 3, 2.3, 2.6, 2.2, 1.6, 0.9]
      nose.forEach((n, i) => {
        box(
          x + (flip * (n - 2.6)) / 2,
          0.7 + i * 0.92,
          z + dz,
          2.6 + n,
          0.93,
          0.34,
          steel,
          steel,
          PLAIN,
          0.2,
        )
        for (let s = 0; s < 4; s++)
          for (const q of [-1, 1])
            box(
              x + (flip * (n - 2.6)) / 2 + (rand() - 0.5) * (n + 1.6),
              0.9 + i * 0.92,
              z + dz + q * 0.19,
              0.16,
              0.55,
              0.04,
              0x54506e,
            )
      })
    }
    for (const q of [-1, 1])
      box(
        x - 0.6,
        8,
        z + q * 1.55,
        1.3,
        1.3,
        0.14,
        0xff8f2f,
        0xff8f2f,
        LIGHT,
        1,
      )
    ring(x + 4.4, 0.6, z + 1.6, 1.8, 1.3, 2.6, 0x5b5062, 0, 7)
    ring(x + 4.4, 3.2, z + 1.6, 1.3, 0.3, 1.9, 0x8a6a4e, 0x8a6a4e, 7)
    for (let i = 0; i < 5; i++) bench(x + 9.6, z - 5 + i * 2.8, false)
  }
  // Raised planters with pale curved seat walls hold the corners.
  const planter = (x: number, z: number, r: number, trees: number) => {
    ring(x, 0, z, r, r, 0.75, 0xddd3e0, 0x33584a, 20)
    ring(x, 0.75, z, r - 0.5, r - 0.5, 0.05, 0x3a6a52, 0x3a6a52, 20)
    for (let i = 0; i < r * 3; i++) {
      const a = rand() * PI * 2,
        d = rand() * (r - 1)
      box(
        x + cos(a) * d,
        0.7,
        z + sin(a) * d,
        0.8,
        0.5 + rand() * 0.7,
        0.8,
        pick([0x3f7a58, 0x4c8a5f, 0xc98a4a, 0x9a4f58, 0xb98ac0]),
      )
    }
    for (let i = 0; i < trees; i++)
      tree(x + (i - (trees - 1) / 2) * 3.4, z + (i % 2) * 1.4, 5.4)
  }
  planter(-1250, -20, 4.6, 2)
  planter(-1222.4, -36, 3.4, 1)
  planter(-1192, -35.5, 3.2, 1)

  // ---------------------------------------------------------- East Campus Mall
  for (let z = 26, n = 0; z < 132; z += 13, n++) {
    // The gallery bridge crosses here.
    if (z > 88) continue
    bed(-1216.6, z, 2.4, 7)
    tree(-1216.8, z - 2, 5)
    tree(-1216.8, z + 2.4, 4.6)
    mast(-1217.8, z + 6.4, 1, 0)
    if (n % 2) bikes(-1200, z - 4, 9, false)
    else {
      bed(-1200, z, 2, 5)
      tree(-1199.4, z, 4.8)
    }
    bench(-1201.2, z + 5.6, false)
  }
  mast(-1201.5, 6, -1, 0)
  // Class of 1920 Memorial Plaza, with its two sculptures.
  lay20()
  function lay20() {
    k.reset()
    lay(-1268, -1220, 42, 69, grass, 0.2, PLAIN, 0.05)
    walk([-1262, 56], [-1220, 56], 3)
    lay(-1270, -1246, -8, 42, grass, 0.2, PLAIN, 0.05)
    // Lawns facing the avenue.
    lay(-1262, -1220, 118, 142.6, grass, 0.2, PLAIN, 0.05)
    lay(-1198, -1158, 120, 142.6, grass, 0.2, PLAIN, 0.05)
    flat()
  }
  for (const [x, z] of [
    [-1226, 46],
    [-1237, 47],
    [-1248, 46],
    [-1259, 48],
    [-1230, 65],
    [-1243, 66],
    [-1256, 65],
    [-1257, 4],
    [-1258, 18],
    [-1256, 32],
    [-1240, 122],
    [-1254, 122],
    [-1190, 126],
    [-1176, 127],
    [-1164, 126],
  ])
    tree(x, z, 5.8)
  box(-1231, 0, 57, 2, 1, 2, 0xc8bccb)
  ring(-1231, 1, 57, 0.8, 0.5, 1.7, 0x6a5a52, 0, 8)
  ring(-1231, 2.7, 57, 0.55, 0.2, 0.9, 0x7a675a, 0x7a675a, 8)
  ring(-1230.2, 1.6, 57.4, 0.4, 0.2, 1, 0x7a675a, 0x7a675a, 7)
  box(-1246, 0, 55, 2, 0.8, 2, 0xc8bccb)
  for (let i = 0; i < 6; i++)
    box(
      -1246 + sin(i) * 0.4,
      0.8 + i * 0.6,
      55 + cos(i * 1.3) * 0.3,
      1.3 - i * 0.13,
      0.62,
      0.8,
      0x5f7a72,
    )

  // The museums. Rough warm limestone boxes float over a recessed ground floor.
  const copper = 0x8a5648,
    patina = 0x6f9a8c
  const museum = (
    x: number,
    z: number,
    w: number,
    d: number,
    under: number,
    top: number,
  ) => {
    const lime = 0x917c74
    box(x, under, z, w, top - under, d, lime, 0x6b5a6e)
    // Split-face blocks in buff, gold and grey.
    const n = round((w + d) * (top - under) * 0.42)
    for (let i = 0; i < n; i++) {
      const y = under + 0.5 + floor(rand() * (top - under - 1)) * 1,
        c = pick([0xac9072, 0x857a86, 0xa88458, 0x8d776c, 0xb8a68f]),
        s = floor(rand() * 4),
        long = 1.1 + rand() * 1.5
      if (s < 2)
        box(
          x + (rand() - 0.5) * (w - 3),
          y,
          z + (s ? 1 : -1) * (d / 2 + 0.04),
          long,
          0.8,
          0.08,
          c,
        )
      else
        box(
          x + (s === 2 ? 1 : -1) * (w / 2 + 0.04),
          y,
          z + (rand() - 0.5) * (d - 3),
          0.08,
          0.8,
          long,
          c,
        )
    }
    box(x, under - 0.5, z, w + 0.7, 0.6, d + 0.7, 0x988d9e, 0x988d9e)
    // Concrete ribs under the overhang.
    for (let u = -d / 2 + 1; u < d / 2; u += 1.5)
      for (const q of [-1, 1])
        box(x + q * (w / 2 - 1.6), under - 0.95, z + u, 3, 0.45, 0.35, 0x7f7488)
    for (let u = -w / 2 + 1; u < w / 2; u += 1.5)
      for (const q of [-1, 1])
        box(x + u, under - 0.95, z + q * (d / 2 - 1.6), 0.35, 0.45, 3, 0x7f7488)
  }
  {
    // Elvehjem, 1970.
    const x = -1239,
      z = 93
    museum(x, z, 40, 46, 6, 15.4)
    box(x, 0, z, 33, 5, 39, 0x8d7c78)
    const cell = (i: number, j: number): [number, number?, number?] =>
      i % 5 === 4
        ? [0x988c94, PLAIN, 0.1]
        : j === 2
          ? lamp(0.45, 0x35527c, 0.3)
          : [pick([0xa38865, 0x8d776c, 0x917c74]), PLAIN, 0.05]
    wall([x + 16.6, z + 19], [x + 16.6, z - 19], 0.2, 4.9, 20, 3, cell)
    wall([x - 16, z + 19.6], [x + 16, z + 19.6], 0.2, 4.9, 20, 3, cell)
    wall([x + 16, z - 19.6], [x - 16, z - 19.6], 0.2, 4.9, 20, 3, cell)
    // The door on the mall.
    wall([x + 16.8, z - 8], [x + 16.8, z - 16], 0.2, 4.4, 6, 1, () =>
      lamp(0.95, 0x35527c),
    )
    box(x, 15.4, z, 33, 1.2, 39, patina, 0x57796f)
    for (let i = 0; i < 4; i++)
      hip(x, 16.6, z - 14 + i * 9.4, 24, 3, 7.6, patina, 0.25)
  }
  {
    // Chazen, 2011: copper, limestone, and a two-storey glass lobby.
    const x = -1178,
      z = 92
    museum(x, z, 40, 52, 8.4, 17)
    box(x + 1, 0, z, 33, 7.4, 46, copper, copper)
    wall([x - 16.2, z - 22], [x - 16.2, z + 22], 0.2, 7.2, 22, 3, (i) =>
      i % 11 === 10 ? [copper, PLAIN, 0.2] : lamp(0.82, 0x4c7f8e, 0.3),
    )
    wall([x - 15, z + 23.2], [x + 17, z + 23.2], 0.2, 7.2, 16, 3, (i) =>
      i < 7
        ? lamp(0.8, 0x4c7f8e, 0.3)
        : [i % 2 ? copper : 0x9c6450, PLAIN, 0.2],
    )
    for (let i = 0; i < 6; i++)
      box(x - 19, 0, z - 23 + i * 9.2, 0.7, 7.6, 0.7, 0x988d9e)
    box(x + 2, 17, z, 28, 3.2, 38, copper, 0x6b4440)
    for (let i = 0; i < 18; i++)
      box(x + 2, 17, z - 18.4 + i * 2.15, 28.3, 3.2, 0.25, 0x9c6450)
    box(x - 20.3, 10.4, z - 14, 0.4, 4.6, 5, 0xffe5aa, 0xffe5aa, LIGHT, 0.8)
    k.place(x + 9, z + 26.4, PI, ground + 0.4)
    letters("CHAZEN", 0, 10.4, 0, 0.62, 0x6b3f3a, 0, PLAIN)
    flat()
  }
  {
    // The third-floor gallery bridge: translucent yellow glass, lit within.
    const x0 = -1219,
      x1 = -1198,
      mid = (x0 + x1) / 2,
      z0 = 96,
      z1 = 111,
      b = 9.2,
      t = 15
    box(
      mid,
      b - 0.7,
      (z0 + z1) / 2,
      x1 - x0,
      0.7,
      z1 - z0 + 0.8,
      copper,
      copper,
    )
    box(mid, t, (z0 + z1) / 2, x1 - x0, 0.6, z1 - z0 + 0.8, copper, 0x6b4440)
    const pane = (i: number, j: number): [number, number, number] => [
      pick([0xffcf6e, 0xffd98a, 0xffc25a]),
      LIGHT,
      0.55 + ((i + j) % 3) * 0.1,
    ]
    wall([x1, z0], [x0, z0], b, t, 12, 3, pane)
    wall([x0, z1], [x1, z1], b, t, 12, 3, pane)
    for (let i = 0; i <= 12; i++)
      for (const z of [z0 - 0.08, z1 + 0.08])
        box(x0 + ((x1 - x0) * i) / 12, b, z, 0.2, t - b, 0.16, 0xa87048)
    // Downlights in the copper soffit.
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        box(
          x0 + 3.4 + i * 4.7,
          b - 0.8,
          z0 + 2.8 + j * 4.7,
          0.7,
          0.12,
          0.7,
          0xffe5aa,
          0xffe5aa,
          LIGHT,
          1,
        )
  }

  // Mosse Humanities: concrete columns, fins of brown glass set far back, a
  // sandstone parapet and a row of dark copper monitors on the roof.
  {
    const concrete = 0x8a7f8c,
      sand = 0xa58d75,
      fins = 0x5a3a3c,
      x = -1290,
      z = 64,
      w = 37,
      d = 122
    const E = x + w / 2,
      S = z + d / 2
    // Battered stone base.
    quad([E + 3, 0, S], [E + 3, 0, S - d], [E, 3.6, S - d], [E, 3.6, S], sand)
    quad([E - w, 0, S + 3], [E, 0, S + 3], [E, 3.6, S], [E - w, 3.6, S], sand)
    box(x, 0, z, w, 3.6, d, sand, concrete)
    box(x, 3.6, z, w - 7, 9, d - 7, fins)
    const fin = (i: number): [number, number?, number?] =>
      i % 3 === 0
        ? [0x7a5246, PLAIN, 0.1]
        : lamp(0.3, i % 3 === 1 ? 0x3a2a3c : fins, 0.1)
    wall([E - 3.4, S - 4], [E - 3.4, S - d + 4], 4.4, 12, 84, 2, fin)
    wall([E - w + 4, S - 3.4], [E - 4, S - 3.4], 4.4, 12, 27, 2, fin)
    wall([E - 4, S - d + 3.4], [E - w + 4, S - d + 3.4], 4.4, 12, 27, 2, fin)
    for (let i = 0; i <= 14; i++)
      box(E - 0.7, 0, S - 1 - i * 8.57, 1.3, 13, 1.3, concrete)
    for (let i = 1; i < 5; i++) {
      box(E - i * 8.4, 0, S - 0.7, 1.3, 13, 1.3, concrete)
      box(E - i * 8.4, 0, S - d + 0.7, 1.3, 13, 1.3, concrete)
    }
    box(E - 1.6, 8, z, 3, 0.7, d, concrete)
    box(x, 12.6, z, w + 0.6, 3.6, d + 0.6, concrete, concrete)
    for (let i = 0; i < 60; i++)
      box(E + 0.7, 16, S - 1 - i * 2, 1, 0.6, 0.6, concrete)
    for (let i = 0; i < 18; i++)
      box(E - 1 - i * 2, 16, S + 0.7, 0.6, 0.6, 1, concrete)
    box(x, 16.6, z, w + 1.4, 4.6, d + 1.4, sand, 0x6b5a6e)
    for (let i = 0; i < 130; i++) {
      const c = pick([0xdcc49c, 0xb79c80, 0xd0ab78])
      if (i % 4)
        box(
          E + 0.74,
          17 + floor(rand() * 4),
          S - rand() * d,
          0.1,
          0.8,
          1.6 + rand(),
          c,
        )
      else
        box(
          E - rand() * w,
          17 + floor(rand() * 4),
          S + 0.74,
          1.6 + rand(),
          0.8,
          0.1,
          c,
        )
    }
    for (let i = 0; i < 11; i++)
      hip(E - 6, 21.2, S - 8 - i * 10.6, 8, 2.8, 7.4, 0x4f5a58, 0.12)
    box(x - 6, 21.2, z, 12, 4.4, 26, 0x4f5a58, 0x3f4a48)
  }
}
