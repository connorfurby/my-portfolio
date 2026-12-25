// The apartment towers around campus, each one on its real outline with the
// height, massing and colors it has in photographs. Walls are the same painted
// windows as every plain building, so a tower costs little more than the block
// it replaces: a few masses, some long strips, and balconies drawn as stacks.
import type { Kit } from "./avenue"
import { tools } from "./avenue"
import { areaOf, inset, SKIN, SPAN } from "./blocks"
import { across, PANE, STOREY } from "./panes"
type V = [number, number, number]
type P2 = [number, number]
export type Face = (
  pts: V[],
  rgb: number,
  kind: number,
  glow: number,
  coords: number[],
  seed: number,
) => void
export type Cap = (plan: P2[], y: number, rgb: number) => void
const { hypot, min, max, floor, round, atan2 } = Math

// Outlines these replace.
export const towerIds = [
  980, 988, 1004, 1040, 1047, 1080, 1119, 1153, 1163, 1185, 1217, 1232, 1327,
  1630, 1842, 2031, 3059, 3236, 4082, 4098, 4105, 4112, 4113, 4114, 4115, 4117,
  4118, 4120, 4122, 4123, 4126,
]
// The foot of oLiv, which is narrower than the lot.
export const OLIV: P2[] = [
  [-672, 58],
  [-648, 36],
  [-560, 30],
  [-546, 42],
  [-596, 93],
  [-612, 86],
  [-628, 84],
  [-650, 84],
]
type Strip = {
  // Metres between strips, how wide, and how far the first is from the corner.
  every: number
  wide: number
  from?: number
  rgb: number
  out?: number
  // A strip of glass instead of a plain one.
  skin?: number
  y0?: number
  y1?: number
}
export type Mass = {
  rgb: number
  skin?: number
  // How many rows of windows, when it isn't the usual height for one.
  rows?: number
  // Walls that differ, by their number along the outline.
  walls?: Record<number, Partial<Mass> | null>
  strips?: Strip[]
  // Balconies in stacks: metres between, how wide, and on which walls.
  decks?: { every: number; wide?: number; rgb: number; on?: number[] }
  // Pale lines at some floors.
  lines?: { every: number; rgb: number; from?: number }
  cap?: { h: number; out: number; rgb: number }
  roof?: number
}
const lum = (c: number, f: number) =>
  (min(255, ((c >> 16) & 255) * f) << 16) |
  (min(255, ((c >> 8) & 255) * f) << 8) |
  min(255, (c & 255) * f)

// The tools the towers and the bars are both put together with.
export function mason(k: Kit, face: Face, cap: Cap) {
  const { WINDOWS, PLAIN, LIGHT, LIFT, height, quad, box, rand } = k
  const { sign } = tools(k)
  k.reset()
  // Every wall runs with its outside on the left, whichever way it was typed.
  const plan = (p: P2[]) => (areaOf(p) < 0 ? [...p].reverse() : p)
  const box4 = (x0: number, x1: number, z0: number, z1: number) =>
    plan([
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ])
  // A strip d metres deep along the line a to b, on its right hand side.
  const slab = (a: P2, b: P2, d: number): P2[] => {
    const l = hypot(b[0] - a[0], b[1] - a[1]),
      nx = (-(b[1] - a[1]) / l) * d,
      nz = ((b[0] - a[0]) / l) * d
    return plan([a, b, [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]])
  }
  let ground = 0
  const site = (p: P2[]) => {
    ground = max(0.5, min(...p.map(([x, z]) => height(x, z)))) / LIFT
  }
  // A patch of wall from u0 to u1 along a to b, standing out a little.
  const patch = (
    a: P2,
    b: P2,
    u0: number,
    u1: number,
    y0: number,
    y1: number,
    out: number,
    rgb: number,
    kind = PLAIN,
    glow = 0,
  ) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      dx = (b[0] - a[0]) / l,
      dz = (b[1] - a[1]) / l,
      p = (u: number, y: number): V => [
        a[0] + dx * u + dz * out,
        ground + y,
        a[1] + dz * u - dx * out,
      ]
    quad(p(u1, y0), p(u0, y0), p(u0, y1), p(u1, y1), rgb, kind, glow)
  }
  const windows = (
    a: P2,
    b: P2,
    y0: number,
    y1: number,
    rgb: number,
    skin: number,
    rows: number,
    seed: number,
    out = 0,
    low = y0,
  ) => {
    const l = hypot(b[0] - a[0], b[1] - a[1])
    if (l < 0.05) return
    const nx = ((b[1] - a[1]) / l) * out,
      nz = (-(b[0] - a[0]) / l) * out,
      u = skin * SPAN,
      w = across(l),
      h = rows * STOREY
    face(
      [
        [b[0] + nx, (ground + low) * LIFT, b[1] + nz],
        [a[0] + nx, (ground + low) * LIFT, a[1] + nz],
        [a[0] + nx, (ground + y1) * LIFT, a[1] + nz],
        [b[0] + nx, (ground + y1) * LIFT, b[1] + nz],
      ],
      rgb,
      WINDOWS,
      0,
      [u + w, low - y0, u, low - y0, u, h, u + w, h],
      seed,
    )
  }
  const mass = (p: P2[], y0: number, y1: number, o: Mass) => {
    p = plan(p)
    const n = p.length,
      seed = rand(),
      low = y0 < 0.1 ? -1.4 : y0
    p.forEach((a, i) => {
      if (o.walls?.[i] === null) return
      const b = p[(i + 1) % n],
        w: Mass = { ...o, ...o.walls?.[i] },
        l = hypot(b[0] - a[0], b[1] - a[1]),
        rows = w.rows ?? max(1, round((y1 - y0) / 3.1))
      windows(a, b, y0, y1, w.rgb, w.skin ?? SKIN.brick, rows, seed, 0, low)
      if (l > 5)
        for (const s of w.strips ?? [])
          for (
            let u = s.from ?? s.every / 2;
            u + s.wide / 2 < l - 0.1;
            u += s.every
          ) {
            const from = s.y0 ?? y0,
              to = s.y1 ?? y1
            if (to > y1 + 0.01 || from < y0 - 0.01) continue
            if (s.skin) {
              const t = (q: number): P2 => [
                a[0] + ((b[0] - a[0]) * q) / l,
                a[1] + ((b[1] - a[1]) * q) / l,
              ]
              windows(
                t(u - s.wide / 2),
                t(u + s.wide / 2),
                from,
                to,
                s.rgb,
                s.skin,
                max(1, round((rows * (to - from)) / (y1 - y0))),
                seed,
                s.out ?? 0.1,
              )
            } else
              patch(
                a,
                b,
                u - s.wide / 2,
                u + s.wide / 2,
                from,
                to,
                s.out ?? 0.1,
                s.rgb,
              )
          }
      if (w.lines)
        for (let j = w.lines.from ?? 1; j < rows; j += w.lines.every) {
          const y = y0 + ((y1 - y0) * j) / rows
          patch(a, b, 0, l, y - 0.16, y + 0.16, 0.14, w.lines.rgb)
        }
      const d = w.decks
      if (d && l > 6 && (!d.on || d.on.includes(i))) {
        const wide = d.wide ?? 3,
          deep = 1.4,
          many = floor(l / d.every),
          t = (u: number, out: number): P2 => [
            a[0] + ((b[0] - a[0]) * u + (b[1] - a[1]) * out) / l,
            a[1] + ((b[1] - a[1]) * u - (b[0] - a[0]) * out) / l,
          ],
          from = y0 + (y0 < 0.1 ? (y1 - y0) / rows : 0),
          floors = rows - (y0 < 0.1 ? 1 : 0),
          stack = (p: P2, q: P2, w: number) => {
            const s = SKIN.balcony * SPAN,
              h = floors * STOREY
            face(
              [
                [q[0], (ground + from) * LIFT, q[1]],
                [p[0], (ground + from) * LIFT, p[1]],
                [p[0], (ground + y1 - 0.5) * LIFT, p[1]],
                [q[0], (ground + y1 - 0.5) * LIFT, q[1]],
              ],
              d.rgb,
              WINDOWS,
              0,
              [s + w, 0, s, 0, s, h, s + w, h],
              seed,
            )
          }
        for (let j = 0; j < many; j++) {
          const u = ((j + 0.5) / many) * l,
            p0 = t(u - wide / 2, 0),
            p1 = t(u - wide / 2, deep),
            p2 = t(u + wide / 2, deep),
            p3 = t(u + wide / 2, 0)
          stack(p1, p2, PANE)
          stack(p0, p1, PANE * 0.4)
          stack(p2, p3, PANE * 0.4)
          const y = ground + y1 - 0.5
          quad(
            [p0[0], y, p0[1]],
            [p3[0], y, p3[1]],
            [p2[0], y, p2[1]],
            [p1[0], y, p1[1]],
            lum(d.rgb, 1.2),
          )
        }
      }
    })
    if (o.roof !== undefined) cap(p, ground + y1, o.roof)
    const c = o.cap
    if (c) band(p, y1, c.h, c.out, c.rgb)
  }
  const band = (p: P2[], y: number, h: number, out: number, rgb: number) => {
    p = plan(p)
    const grown = out ? (inset(p, -out) ?? p) : p,
      g = ground + y
    grown.forEach(([ax, az], i) => {
      const [bx, bz] = grown[(i + 1) % p.length],
        [cx, cz] = p[i],
        [dx, dz] = p[(i + 1) % p.length]
      quad([bx, g, bz], [ax, g, az], [ax, g + h, az], [bx, g + h, bz], rgb)
      if (!out) return
      quad(
        [bx, g + h, bz],
        [ax, g + h, az],
        [cx, g + h, cz],
        [dx, g + h, dz],
        lum(rgb, 1.1),
      )
      quad([ax, g, az], [bx, g, bz], [dx, g, dz], [cx, g, cz], lum(rgb, 0.7))
    })
  }
  // Turn the kit to a wall: x runs along it from a, and out is -z.
  const on = (a: P2, b: P2, u = 0, y = 0) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1
    k.place(
      a[0] + ((b[0] - a[0]) * u) / l,
      a[1] + ((b[1] - a[1]) * u) / l,
      atan2(b[1] - a[1], b[0] - a[0]),
      (ground + y) * LIFT,
    )
  }
  // A name on a board on the wall from a to b, u metres along, y metres up.
  const name = (
    text: string,
    a: P2,
    b: P2,
    u: number,
    y: number,
    px: number,
    ink: number,
    board?: number,
    out = 0.3,
  ) => {
    on(a, b, u, y)
    const w = (text.length * 4 - 1) * px + px * 4
    if (board !== undefined)
      box(0, 0, -out / 2, w, px * 9, out, board, board, PLAIN, 0.3)
    sign(text, 0, px * 1.5, -out - 0.04, px, ink, [-1, 0], LIGHT, 1)
    k.reset()
  }
  // A lit lobby with a canopy.
  const lobby = (a: P2, b: P2, u: number, w: number, tone: number) => {
    on(a, b, u)
    box(0, 0.1, -0.12, w, 3.2, 0.2, 0xffe2b0, 0, LIGHT, 0.85)
    for (let i = 0; i <= 4; i++)
      box(-w / 2 + (w * i) / 4, 0.1, -0.24, 0.14, 3.2, 0.14, 0x2a2440)
    box(0, 3.3, -1.3, w + 1.6, 0.34, 2.7, tone, lum(tone, 1.2))
    k.reset()
  }
  // Water with loungers round it, y metres up.
  const pool = (
    x: number,
    z: number,
    y: number,
    w: number,
    d: number,
    turn = 0,
  ) => {
    k.place(x, z, turn, (ground + y) * LIFT)
    box(0, 0, 0, w + 5, 0.16, d + 5, 0xb8a894, 0xc8b8a4)
    box(0, 0.16, 0, w + 0.6, 0.12, d + 0.6, 0xe8e0dc)
    box(0, 0.28, 0, w, 0.04, d, 0x3fa8c8, 0x4fc0dc, PLAIN, 0.45)
    for (const q of [-1, 1])
      for (let i = 0; i < 4; i++)
        box(
          -w / 2 + (w * (i + 0.5)) / 4,
          0.16,
          q * (d / 2 + 1.4),
          0.7,
          0.4,
          1.7,
          0xe4dcea,
        )
    k.reset()
  }
  const plant = (
    x: number,
    z: number,
    y: number,
    w: number,
    d: number,
    h = 2.8,
    turn = 0,
  ) => {
    k.place(x, z, turn, (ground + y) * LIFT)
    box(0, 0, 0, w, h, d, 0x6c6878, 0x5a5666)
    box(w * 0.2, h, 0, 1.6, 0.9, 1.6, 0x8c8894)
    k.reset()
  }
  return {
    plan,
    box4,
    slab,
    site,
    patch,
    windows,
    mass,
    band,
    on,
    name,
    lobby,
    pool,
    plant,
    sign,
    // How high the ground is here, in the kit's own metres.
    base: () => ground,
  }
}
export type Mason = ReturnType<typeof mason>

export function buildTowers(k: Kit, face: Face, cap: Cap, plans: P2[][]) {
  const { PLAIN, LIGHT, LIFT, quad, box } = k
  const m = mason(k, face, cap)
  const { plan, box4, slab, patch, windows, mass, band, on, name } = m
  const { lobby, pool, plant } = m
  let ground = 0
  const site = (p: P2[]) => {
    m.site(p)
    ground = m.base()
  }
  const glassy = 0x35506a,
    char = 0x24262e,
    deck = 0x565062

  // ------------------------------------------------------------------ The Hub
  // 437 North Frances: twelve floors round a courtyard over the shops of the
  // 500 block, tan piers between bands of blue glass, dark at the top.
  {
    const west = box4(-938.4, -918.5, 11.4, 75.6),
      north = box4(-918.5, -857, 11.4, 30),
      east = plan([
        [-872, 30],
        [-857.4, 30],
        [-857.4, 33.8],
        [-840, 52.2],
        [-876.5, 87.2],
        [-889, 75],
        [-872, 58],
      ])
    site(west)
    const tan: Mass = {
      rgb: 0x44587a,
      skin: SKIN.glass,
      strips: [{ every: 3.1, wide: 1.5, from: 0.9, rgb: 0xb09a80 }],
      lines: { every: 3, rgb: 0x8c7a68, from: 3 },
    }
    for (const p of [west, north, east]) {
      mass(p, 0, 9.4, {
        rgb: 0x4a3a38,
        skin: SKIN.brick,
        rows: 2,
        cap: { h: 0.6, out: 0.25, rgb: 0x2c2a34 },
        roof: deck,
      })
      const up = inset(p, 1.2) ?? p
      mass(up, 9.4, 35.4, { ...tan, rows: 8 })
      mass(up, 35.4, 39, {
        rgb: char,
        skin: SKIN.panel,
        rows: 1,
        cap: { h: 0.7, out: 0.9, rgb: 0x2c2a34 },
        roof: deck,
      })
    }
    // The court between them, up on the second floor, with its pool.
    mass(box4(-918.5, -872, 30, 62), 0, 7.6, {
      rgb: 0x4a3a38,
      rows: 2,
      roof: 0x7a6e68,
    })
    pool(-893, 46, 7.6, 14, 7)
    // Steel and frosted glass over the sidewalk on Frances, with the sign on it.
    const a: P2 = [-938.4, 75.6],
      b: P2 = [-938.4, 11.4]
    lobby(a, b, 26, 8, 0x2c2a34)
    on(a, b, 26)
    for (let i = 0; i < 7; i++)
      box(
        -7.5 + i * 2.5,
        4.4,
        -1.8,
        2.2,
        0.08,
        3.4,
        0xc8dcd8,
        0xc8dcd8,
        PLAIN,
        0.4,
      )
    box(0, 4.5, -3.5, 18, 0.4, 0.3, 0x2c2a34)
    k.reset()
    name("HUB", a, b, 26, 5.2, 0.42, 0x4a4470, 0xf2ece4, 3.4)
    name("MADISON", a, b, 26, 4.9, 0.14, 0xfff6ec, 0xb8283a, 3.6)
    plant(-928, 42, 39, 8, 12)
    plant(-884, 20, 39, 14, 7)
  }
  // ---------------------------------------------------------------- The Towers
  // 502 North Frances, from 1969: two pale slabs of nine floors, end on to
  // State and standing over the shops, with a court between them at the back.
  for (const [w, e] of [
    [-958, -946],
    [-937, -921.4],
  ]) {
    const p = box4(w, e, -72, -32.5)
    site(p)
    mass(p, 0, 28.6, {
      rgb: 0xc9bca6,
      skin: SKIN.concrete,
      rows: 9,
      strips: [{ every: 4.2, wide: 0.9, from: 0.2, rgb: 0xe2d8c4, out: 0.3 }],
      cap: { h: 0.8, out: 0.2, rgb: 0xb0a48e },
      roof: deck,
    })
    plant((w + e) / 2, -52, 28.6, 6, 14)
    if (e > -930) {
      // The way in is round the corner from State, under a flat canopy.
      const a: P2 = [e, -72],
        b: P2 = [e, -32.5]
      lobby(a, b, 20, 7, 0x2c2a34)
      on(a, b, 20)
      box(0, 3.5, -1.5, 9, 0.35, 3, 0x2c2a34)
      k.reset()
      name("THE TOWERS", a, b, 20, 4, 0.16, 0xfff6ec, 0x5a4a5a, 0.4)
    }
  }
  // ------------------------------------------------------------ The Statesider
  // 505 North Frances: red brick, four floors in front of two offset shafts.
  {
    const low = box4(-906, -884, -57, -28)
    site(low)
    const brick: Mass = {
      rgb: 0x7e4336,
      rows: 4,
      cap: { h: 0.5, out: 0.1, rgb: 0x8a5a4a },
      roof: deck,
    }
    mass(low, 0, 13.4, brick)
    mass(box4(-902, -885, -40, -29.5), 13.4, 31, { ...brick, rows: 6 })
    mass(box4(-905, -887, -55, -43), 13.4, 31, { ...brick, rows: 6 })
    const a: P2 = [-906, -28],
      b: P2 = [-906, -57]
    on(a, b, 6)
    box(0, 0, 0.05, 8, 3, 0.2, 0x2a2434)
    box(2, 0.2, -0.1, 1.2, 2.4, 0.1, 0xffdaab, 0, LIGHT, 0.8)
    box(-3.8, 0, -0.4, 0.7, 3.2, 0.7, 0xd8d0c8)
    box(1.6, 0, -1.2, 5.4, 1.1, 0.3, 0x7e4336)
    k.reset()
    name("THE STATESIDER", a, b, 6.4, 3.3, 0.12, 0xfff6ec, 0xc5203a, 0.5)
  }
  // --------------------------------------------------------------------- oLiv
  // 339 West Gorham: maroon brick on the Broom corner, a long tan slab with a
  // rounded glass end up Johnson, and black metal between the two.
  {
    const lot = plans[988]
    site(lot)
    const roof = deck,
      base = plan(OLIV)
    mass(base, 0, 5.4, {
      rgb: 0x5a4640,
      skin: SKIN.shop,
      rows: 1,
      cap: { h: 0.5, out: 0.2, rgb: 0x34303a },
      roof,
    })
    mass(box4(-650, -563, 28, 47), 5.4, 31, {
      rgb: 0x202228,
      skin: SKIN.panel,
      rows: 8,
      decks: { every: 13, rgb: 0x2a2a34 },
      cap: { h: 0.8, out: 0.2, rgb: 0x2a2a34 },
      roof,
    })
    mass(
      [
        [-671, 58],
        [-649, 38],
        [-631, 58],
        [-653, 79],
      ],
      5.4,
      32,
      {
        rgb: 0x432626,
        rows: 9,
        strips: [
          { every: 5.4, wide: 1.9, rgb: 0x2f3440, skin: SKIN.glass, out: 0.12 },
        ],
        lines: { every: 1, rgb: 0x74504a },
        cap: { h: 1, out: 0.1, rgb: 0x2f2c36 },
        roof,
      },
    )
    const long: P2[] = plan([
      [-552, 40],
      [-548, 43],
      [-549, 48],
      [-596, 92],
      [-610, 79],
      [-562, 33],
      [-557, 34],
    ])
    mass(long, 5.4, 34, {
      rgb: 0x9a8474,
      rows: 9,
      strips: [
        { every: 4.4, wide: 1.5, rgb: 0x2f3440, skin: SKIN.glass, out: 0.12 },
      ],
      lines: { every: 1, rgb: 0xac9786 },
      cap: { h: 0.8, out: 0.15, rgb: 0x4a444c },
      roof,
    })
    // The curved end: glass in tall bays under pale bands.
    for (const [p, q] of [
      [
        [-562, 33],
        [-557, 34],
      ],
      [
        [-557, 34],
        [-552, 40],
      ],
      [
        [-552, 40],
        [-548, 43],
      ],
      [
        [-548, 43],
        [-549, 48],
      ],
    ] as P2[][])
      windows(p, q, 5.4, 33.2, glassy, SKIN.glass, 9, 0.3, 0.2)
    plant(-606, 38, 31, 18, 8)
    pool(-624, 38, 31, 9, 5)
    const a: P2 = [-650, 84],
      b: P2 = [-672, 58]
    lobby(a, b, 26, 6, 0x2a2a34)
    name("OLIV", a, b, 17, 5.9, 0.3, 0xfff0d8, 0x34303a)
  }
  // ---------------------------------------------------------------- The James
  // 432 West Gorham: charcoal and pale metal in a scatter, red brick piers up
  // the avenue side, a sharp prow with balconies, three floors of framed glass
  // below, and the round pool on top of those.
  {
    const lot = plans[1047]
    site(lot)
    mass(lot, 0, 12.6, {
      rgb: 0x3a4250,
      skin: SKIN.glass,
      rows: 3,
      strips: [{ every: 6.2, wide: 0.5, from: 0.4, rgb: 0x24242e, out: 0.3 }],
      lines: { every: 1, rgb: 0x24242e },
      cap: { h: 1.1, out: 0.2, rgb: 0x24242e },
      roof: 0x8a7c70,
    })
    const metal: Mass = {
      rgb: 0x282d38,
      skin: SKIN.panel,
      rows: 9,
      strips: [
        { every: 5.2, wide: 0.9, from: 1.2, rgb: 0x9aa0ac },
        { every: 7.7, wide: 0.7, from: 4.1, rgb: 0x6c7484 },
      ],
      cap: { h: 0.9, out: 0.15, rgb: 0x2c2e38 },
      roof: deck,
    }
    const prow = slab([-806, 139], [-842, 102], 15)
    mass(prow, 12.6, 41, metal)
    // Brick piers on both long sides, as on the avenue.
    prow.forEach((a, i) => {
      const b = prow[(i + 1) % 4],
        l = hypot(b[0] - a[0], b[1] - a[1])
      if (l < 30) return
      for (let u = 14; u < l - 4; u += 4.6)
        patch(a, b, u, u + 1.9, 12.6, 35, 0.3, 0x9a4436)
      patch(a, b, 12, l - 2, 35, 35.8, 0.36, 0x24242e)
    })
    mass(slab([-840, 101], [-858, 119], 13), 12.6, 38, {
      ...metal,
      decks: { every: 12, rgb: 0xb0b4bc },
    })
    pool(-800, 131, 12.6, 9, 9, 0.8)
    pool(-829, 143, 12.6, 3, 3, 0.8)
    const a: P2 = [-788, 137],
      b: P2 = [-770, 122]
    lobby(a, b, 9, 6, 0x24242e)
    name("THE JAMES", a, b, 9, 4, 0.2, 0xffffff, 0x24242e)
  }
  // ------------------------------------------------------------------ Equinox
  // 409 West Gorham: ten floors of brick with the top three in tan, a glass bay
  // up the middle and flat roofs that reach out over it all.
  {
    const p = plan(plans[1080])
    site(p)
    mass(p, 0, 6.2, {
      rgb: 0x8a5646,
      rows: 2,
      lines: { every: 0.34, rgb: 0xb48a72, from: 0.34 },
      cap: { h: 0.4, out: 0.2, rgb: 0xb89a84 },
    })
    mass(p, 6.2, 24.6, {
      rgb: 0x8a4a3a,
      rows: 6,
      decks: { every: 9.5, rgb: 0x3a3440 },
      lines: { every: 1, rgb: 0x9a6250 },
    })
    mass(p, 24.6, 27.6, {
      rgb: 0xa88a74,
      skin: SKIN.panel,
      rows: 1,
      roof: deck,
    })
    const top = inset(p, 1.2) ?? p
    mass(top, 27.6, 33.6, {
      rgb: 0xa88a74,
      rows: 2,
      strips: [{ every: 3.4, wide: 1.7, rgb: glassy, skin: SKIN.glass }],
      cap: { h: 0.5, out: 1.1, rgb: 0x6a4a40 },
      roof: deck,
    })
    // The front is the side toward Gorham.
    const a: P2 = [-738, 130],
      b: P2 = [-710, 102]
    windows(a, b, 0, 6, glassy, SKIN.glass, 2, 0.6, 0.05)
    lobby(a, b, 19.5, 6, 0x6a3a30)
    name("EQUINOX", a, b, 19.5, 4.2, 0.18, 0xffe9c4, 0x5a342c)
  }
  // ----------------------------------------------------------------- La Ville
  // 431 West Gorham: pale stucco on posts, a blade of glass up the corner, and
  // a tilted red-edged roof.
  {
    const p = plan([
      [-748, 135],
      [-722, 163],
      [-733, 174],
      [-760, 147],
    ])
    site(p)
    mass(p, 0, 4, { rgb: 0x4a5668, skin: SKIN.glass, rows: 1 })
    mass(p, 4, 26, {
      rgb: 0xa89a8c,
      skin: SKIN.concrete,
      rows: 8,
      strips: [{ every: 9, wide: 0.7, from: 7, rgb: 0x8a7464 }],
      cap: { h: 0.6, out: 0.2, rgb: 0x8a7464 },
      roof: deck,
    })
    for (const [a, b] of [
      [
        [-760, 147],
        [-756.5, 143.4],
      ],
      [
        [-757.6, 149.4],
        [-760, 147],
      ],
    ] as P2[][])
      windows(a, b, 0, 29, glassy, SKIN.glass, 10, 0.4, 0.4)
    const corner = plan([
      [-759, 146],
      [-749, 136],
      [-741, 145],
      [-750, 155],
    ])
    mass(corner, 26, 28.6, { rgb: glassy, skin: SKIN.glass, rows: 1 })
    band(corner, 28.6, 0.5, 1, 0x9a3a34)
    cap(corner, ground + 29.05, 0x9a3a34)
    name("LA VILLE", [-760, 147], [-748, 135], 9, 4.2, 0.17, 0xffe9c4, 0x6a4a40)
  }
  // ----------------------------------------------------------------- Aberdeen
  // 437 West Gorham, where Gorham becomes University Avenue.
  {
    const p = plans[3059]
    site(p)
    mass(p, 0, 4.2, {
      rgb: 0x7a6a60,
      skin: SKIN.shop,
      rows: 1,
      cap: { h: 0.4, out: 0.2, rgb: 0xa89888 },
    })
    mass(p, 4.2, 31.4, {
      rgb: 0x8a6656,
      rows: 9,
      decks: { every: 11, rgb: 0x8a8078 },
      lines: { every: 1, rgb: 0x9c7a68 },
      cap: { h: 0.9, out: 0.3, rgb: 0xb8a590 },
      roof: deck,
    })
    name("ABERDEEN", [-789, 192], [-789, 174], 9, 4.4, 0.2, 0xffe9c4, 0x4a3a38)
  }
  // -------------------------------------------------------------- 420 West
  // Two brick fronts with a stair between them up to the court.
  {
    const p = plan(plans[1040])
    site(p)
    mass(p, 0, 14, {
      rgb: 0x8a4434,
      rows: 4,
      decks: { every: 13, rgb: 0x9a8a80 },
      cap: { h: 0.4, out: 0.8, rgb: 0x6a4038 },
      roof: deck,
    })
    const up = inset(p, 1.6)
    if (up)
      mass(up, 14, 17, {
        rgb: 0xa89a88,
        skin: SKIN.panel,
        rows: 1,
        cap: { h: 0.4, out: 0.2, rgb: 0x8a7c70 },
        roof: deck,
      })
  }
  // -------------------------------------------------------------- 437 to 525
  // West Johnson by the corner of Bassett. The long building here was taller
  // than its neighbors before any of the new ones.
  {
    const p = plans[1163]
    site(p)
    mass(p, 0, 4.4, {
      rgb: 0x6a5a56,
      skin: SKIN.shop,
      rows: 1,
      cap: { h: 0.4, out: 0.2, rgb: 0x9a8a80 },
    })
    mass(p, 4.4, 36, {
      rgb: 0x8a5a4a,
      rows: 10,
      decks: { every: 12, rgb: 0x8a8088 },
      strips: [{ every: 12, wide: 2.4, from: 1.6, rgb: 0xa89684 }],
      cap: { h: 0.9, out: 0.3, rgb: 0xa89684 },
      roof: deck,
    })
    plant(-770, 232, 36, 9, 7, 3, 0.75)
  }
  // -------------------------------------------------------------- The Domain
  // 420 West Dayton through to Johnson and Broom: a six-floor corner of glass
  // and red, then twelve floors of tan brick with red bays, dark at the top.
  {
    const p = plan(plans[1119]),
      q = plan(plans[4098])
    site(p)
    const tower: Mass = {
      rgb: 0xa8785a,
      rows: 6,
      strips: [{ every: 7.4, wide: 2, from: 2.4, rgb: 0x94222c, out: 0.14 }],
      decks: { every: 7.4, wide: 2.6, rgb: 0x9a96a4 },
    }
    for (const w of [slab([-640, 170], [-674, 204], -28), q]) {
      mass(w, 0, 19, { ...tower })
      mass(w, 19, 32, {
        rgb: 0xb09c86,
        skin: SKIN.panel,
        rows: 4,
        decks: { every: 7.4, wide: 2.6, rgb: 0x44464f },
      })
      mass(w, 32, 38, {
        rgb: 0x2a2c33,
        skin: SKIN.panel,
        rows: 2,
        cap: { h: 0.7, out: 0.5, rgb: 0x34363e },
        roof: deck,
      })
    }
    const front = plan([
      [-618, 150],
      [-594, 175],
      [-618, 198],
      [-641, 172],
    ])
    mass(front, 0, 21, {
      rgb: 0x4c6c88,
      skin: SKIN.glass,
      rows: 6,
      strips: [
        { every: 11, wide: 1.8, from: 8, rgb: 0x9a1f2c, out: 0.14 },
        { every: 11, wide: 1.2, from: 11.4, rgb: 0x9a1f2c, out: 0.14 },
      ],
      lines: { every: 1, rgb: 0x4a4048 },
      cap: { h: 0.6, out: 0.3, rgb: 0x34303a },
      roof: deck,
    })
    pool(-616, 178, 21, 9, 5, 0.8)
    const a: P2 = [-641, 172],
      b: P2 = [-618, 150]
    on(a, b, 26)
    box(0, 4, -1.4, 13, 0.5, 3, 0x24222c)
    k.reset()
    name("DOMAIN", a, b, 26, 4.5, 0.22, 0xf4f0ea, 0x34303a, 2.8)
  }
  // ----------------------------------------------------------- Verve Madison
  // 506 West Johnson: dark brick to a sharp corner, glass bays right up it, and
  // white legs that lean out in a V over the door.
  {
    const p = plan(plans[1232])
    site(p)
    const small = inset(p, 2.2) ?? p
    mass(small, 0, 5.4, { rgb: 0x46505c, skin: SKIN.glass, rows: 1 })
    mass(p, 5.4, 36.6, {
      rgb: 0x352a29,
      rows: 11,
      strips: [
        { every: 6.6, wide: 1.6, from: 3.4, rgb: 0x34424e, skin: SKIN.glass },
      ],
      cap: { h: 0.9, out: 0.1, rgb: 0x443a3c },
      roof: deck,
    })
    windows(
      [-797, 252.5],
      [-788, 261],
      5.4,
      36.6,
      0x34424e,
      SKIN.glass,
      11,
      0.7,
      0.3,
    )
    windows(
      [-788, 261],
      [-782, 267],
      5.4,
      36.6,
      0x34424e,
      SKIN.glass,
      11,
      0.7,
      0.3,
    )
    windows(
      [-782, 269],
      [-789, 275],
      5.4,
      36.6,
      0x34424e,
      SKIN.glass,
      11,
      0.7,
      0.3,
    )
    // The V.
    for (const [x, z] of [
      [-786.5, 263],
      [-787, 270.5],
    ]) {
      k.place(x, z, -0.8, ground * LIFT)
      for (const q of [-1, 1])
        for (let i = 0; i < 6; i++)
          box(q * (0.4 + i * 0.32), i * 0.92, 0, 0.7, 0.94, 0.7, 0xf0ece8)
      k.reset()
    }
    name(
      "VERVE",
      [-797, 252.5],
      [-786, 263],
      6,
      4,
      0.2,
      0xffe2a8,
      0x2c2830,
      0.5,
    )
    name("VERVE", [-783, 270], [-796, 281], 9, 4, 0.2, 0xffe2a8, 0x2c2830, 0.5)
    plant(-822, 256, 36.6, 12, 8)
  }
  // ------------------------------------------------------ Hub Madison Bassett
  // Opened 2026 at Johnson and Bassett: three pale towers in white frames on
  // three floors of bronze brick.
  {
    const lot = plan([
      [-752, 266],
      [-712, 228],
      [-693, 249],
      [-712, 268],
      [-698, 283],
      [-719, 302],
    ])
    site(lot)
    const base: Mass = {
      rgb: 0x6e4e3c,
      skin: SKIN.shop,
      rows: 3,
      lines: { every: 1, rgb: 0x8a6a52 },
      cap: { h: 0.6, out: 0.2, rgb: 0x5a4034 },
      roof: 0x7a7068,
    }
    const tower: Mass = {
      rgb: 0x9a96a4,
      skin: SKIN.panel,
      rows: 9,
      strips: [
        { every: 5.6, wide: 0.45, from: 0.3, rgb: 0xe4e0ea, out: 0.22 },
        { every: 18, wide: 1.6, from: 13, rgb: 0xb08a5c, out: 0.12 },
      ],
      lines: { every: 3, rgb: 0xe4e0ea, from: 3 },
      cap: { h: 0.9, out: 0.3, rgb: 0xe4e0ea },
      roof: deck,
    }
    mass(lot, 0, 10.4, base)
    mass(slab([-750, 266], [-730, 247], 20), 10.4, 38.4, tower)
    mass(slab([-725, 243], [-712, 230], 18), 10.4, 38.4, tower)
    mass(slab([-721, 299], [-738, 281], 17), 10.4, 38.4, tower)
    const back = plan([
      [-664, 250],
      [-637, 277],
      [-661, 301],
      [-689, 273],
    ])
    mass(back, 0, 10.4, base)
    mass(slab([-664, 252], [-640, 277], 17), 10.4, 38.4, tower)
    pool(-722, 266, 10.4, 9, 5, 0.8)
    name(
      "HUB MADISON",
      [-752, 266],
      [-712, 228],
      16,
      4.1,
      0.2,
      0xfff6ec,
      0x3a2e2c,
    )
  }
  // ----------------------------------------------------------------- Palisade
  // 535 West Johnson: tan brick, green barrel roofs, white fins, and a pool on
  // the corner of the roof.
  {
    const p = plan(plans[1327])
    site(p)
    mass(p, 0, 24.6, {
      rgb: 0xa08258,
      rows: 8,
      decks: { every: 10, rgb: 0x3f7a72 },
      cap: { h: 0.7, out: 0.5, rgb: 0x3f7a72 },
      roof: 0xb0a090,
    })
    k.place(-888, 333, 0, (ground + 24.6) * LIFT)
    box(0, 0, 0, 14, 3.4, 11, 0xa8885c)
    // Two barrel roofs crossing, then a taller drum of the same.
    for (let i = 0; i < 6; i++) {
      const t = (q: number) => -1 + (2 * q) / 6,
        u = t(i),
        v = t(i + 1),
        h = (q: number) => 3.4 + 2 * Math.sqrt(max(0, 1 - q * q))
      quad(
        [u * 8, h(u), 6.4],
        [v * 8, h(v), 6.4],
        [v * 8, h(v), -6.4],
        [u * 8, h(u), -6.4],
        0x4c9084,
      )
      quad(
        [-8.4, h(u), u * 6],
        [-8.4, h(v), v * 6],
        [8.4, h(v), v * 6],
        [8.4, h(u), u * 6],
        0x468a7e,
      )
    }
    box(0, 4, 0, 7, 4, 6, 0xa8885c, 0x4c9084)
    k.reset()
    pool(-878, 344, 24.6, 7, 4)
    for (const [x, z] of [
      [-871.6, 340],
      [-871.6, 351],
    ])
      for (let i = 0; i < 2; i++) {
        k.place(x + i * 0.9, z, 0, (ground + 15 - i * 3) * LIFT)
        box(0, 0, 0, 0.9, 12.6 - i * 2, 1.6, 0xe4e0e0)
        k.reset()
      }
    name("PALISADE", [-872, 315.6], [-900, 315], 14, 4, 0.2, 0xfff0d0, 0x2f5a56)
    lobby([-872, 315.6], [-900, 315], 14, 5, 0x2f5a56)
  }
  // -------------------------------------------------------------- DoubleTree
  // 525 West Johnson: a gray slab over a low porch on brick piers.
  {
    const p = plan(plans[3236])
    site(p)
    mass(p, 0, 21, {
      rgb: 0x8a8088,
      skin: SKIN.panel,
      rows: 6,
      lines: { every: 1, rgb: 0x9c929a },
      cap: { h: 0.6, out: 0.2, rgb: 0xc8c0c0 },
      roof: deck,
    })
    const a: P2 = [-810, 352],
      b: P2 = [-768, 311]
    on(a, b, 0)
    for (let i = 0; i < 7; i++) {
      box(6 + i * 7.6, 0, -7, 1.6, 3.6, 1.6, 0x8a5a42)
      box(6 + i * 7.6, 0.1, -0.2, 5, 3, 0.2, 0xffd9a0, 0, LIGHT, 0.7)
    }
    box(29, 3.6, -4, 56, 1.3, 8, 0xd8d0c8, 0x8a8088)
    k.reset()
    name("DOUBLETREE", a, b, 47, 17, 0.26, 0xfff6ec, 0x8a8088)
  }
  // ------------------------------------------------------------ Ovation 309
  // 309 West Johnson: a white and green-glass tower of fourteen floors between
  // two long wings of tan panels and red bays.
  {
    const p = plan(plans[1004])
    site(p)
    const wing: Mass = {
      rgb: 0x9a8c74,
      skin: SKIN.panel,
      rows: 5,
      strips: [
        { every: 8.4, wide: 2.2, from: 3, rgb: 0x94222c },
        { every: 8.4, wide: 0.5, from: 7, rgb: 0xe4e0dc, out: 0.3 },
      ],
      lines: { every: 1, rgb: 0xb4a894 },
      cap: { h: 0.8, out: 0.4, rgb: 0xe0dcd8 },
      roof: deck,
    }
    mass(p, 0, 4.4, { rgb: 0x5a6a70, skin: SKIN.shop, rows: 1 })
    mass(p, 4.4, 18.6, wing)
    const top = slab([-540, 78], [-509, 47], 20)
    mass(top, 18.6, 22, {
      rgb: 0x9ab0b0,
      skin: SKIN.glass,
      rows: 1,
      cap: { h: 0.6, out: 1, rgb: 0x6a6470 },
      roof: deck,
    })
    mass(slab([-506, 45], [-488, 27], 24), 18.6, 46, {
      rgb: 0x6c948c,
      skin: SKIN.glass,
      rows: 9,
      strips: [{ every: 6, wide: 0.5, from: 0.3, rgb: 0xf0eeea, out: 0.3 }],
      lines: { every: 1, rgb: 0xe4e4e0 },
      cap: { h: 0.6, out: 1.2, rgb: 0xe8e4e0 },
      roof: deck,
    })
    name("OVATION", [-543, 79], [-470, 9], 49, 4.6, 0.2, 0xfff0d8, 0x4a4450)
  }
  // ------------------------------------------------------------------- Theory
  // The student tower over the new Lake Street garage and bus terminal, 2026:
  // five floors of teal glass and brown brick, white and maroon wings above,
  // and a pool deck open toward the lake road.
  {
    const lot = box4(-1066, -1017, 31, 108)
    site(lot)
    mass(lot, 0, 5, {
      rgb: 0x6a6470,
      skin: SKIN.shop,
      rows: 1,
      cap: { h: 0.5, out: 0.2, rgb: 0xb0a8a4 },
    })
    mass(lot, 5, 19, {
      rgb: 0x3f7a78,
      skin: SKIN.glass,
      rows: 4,
      strips: [
        { every: 9.6, wide: 1.5, from: 0.8, rgb: 0x6a4a42, out: 0.2 },
        { every: 9.6, wide: 0.6, from: 5.4, rgb: 0xe4e0dc, out: 0.2 },
      ],
      lines: { every: 1, rgb: 0x8a807c },
      cap: { h: 1, out: 0.2, rgb: 0x6a4a42 },
      roof: 0x8a8078,
    })
    const wing: Mass = {
      rgb: 0xc8c0bc,
      skin: SKIN.panel,
      rows: 8,
      strips: [{ every: 9, wide: 3, from: 6, rgb: 0x3c1e22, skin: SKIN.brick }],
      lines: { every: 2, rgb: 0xdcd6d2 },
      cap: { h: 1, out: 0.2, rgb: 0xe4deda },
      roof: deck,
    }
    mass(box4(-1064, -1035, 33, 51), 19, 43, wing)
    mass(box4(-1064, -1035, 88, 106), 19, 43, wing)
    mass(box4(-1035, -1019, 33, 106), 19, 43, wing)
    pool(-1050, 69, 19, 12, 6)
    name("THEORY", [-1066, 108], [-1066, 31], 38, 5.4, 0.3, 0xfff6ec, 0x4a3438)
    name(
      "BUS TERMINAL",
      [-1066, 108],
      [-1066, 31],
      62,
      3.6,
      0.16,
      0xffffff,
      0x2f5a94,
    )
    plant(-1027, 70, 43, 7, 16)
  }
  // --------------------------------------------------- Lucky, University Square
  // 777 University Avenue: twelve floors of orange brick piers, the last four
  // in white-framed glass, over three floors of shops and offices.
  {
    const lot = box4(-1205, -1096, 186, 285)
    site(lot)
    mass(lot, 0, 11.4, {
      rgb: 0x5a6a78,
      skin: SKIN.glass,
      rows: 3,
      strips: [{ every: 7.2, wide: 1.6, from: 0.9, rgb: 0x9a5038, out: 0.24 }],
      lines: { every: 1, rgb: 0xc0b4a8 },
      cap: { h: 0.6, out: 0.2, rgb: 0xc0b4a8 },
      roof: 0x6a6470,
    })
    const lower: Mass = {
      rgb: 0x9c5438,
      rows: 5,
      strips: [
        { every: 3.6, wide: 1.1, from: 1.8, rgb: 0x3c4c5c, skin: SKIN.glass },
      ],
      decks: { every: 26, rgb: 0x8a8890 },
    }
    const upper: Mass = {
      rgb: 0x5a88a8,
      skin: SKIN.glass,
      rows: 4,
      strips: [{ every: 6.2, wide: 0.4, from: 0.3, rgb: 0xe8e4e0, out: 0.16 }],
      lines: { every: 1, rgb: 0xe0dcd8 },
      cap: { h: 0.9, out: 0.3, rgb: 0x5a3a34 },
      roof: deck,
    }
    for (const w of [
      box4(-1204, -1097, 187, 206),
      box4(-1119, -1097, 206, 284),
      box4(-1204, -1136, 253, 284),
    ]) {
      mass(w, 11.4, 26.6, lower)
      mass(w, 26.6, 39, upper)
    }
    // Maroon corner blades that carry the U.
    for (const [x, z] of [
      [-1096.6, 187.4],
      [-1153, 185.8],
      [-1096.4, 246],
    ]) {
      k.place(x, z, 0, ground * LIFT)
      box(0, 11.4, 0, 3, 29.6, 3, 0x5a2f34)
      k.reset()
      name(
        "U",
        [x + 1.5, z - 1.5],
        [x - 1.5, z - 1.5],
        1.5,
        37.4,
        0.42,
        0xfff6ec,
      )
    }
    name(
      "LUCKY",
      [-1096, 186],
      [-1205, 186],
      22,
      11.9,
      0.34,
      0xfff6ec,
      0x2c2830,
    )
    name(
      "UNIVERSITY SQUARE",
      [-1096, 186],
      [-1205, 186],
      56,
      4.6,
      0.2,
      0xffe9c4,
      0x4a3034,
    )
    lobby([-1096, 186], [-1205, 186], 56, 9, 0x4a3034)
  }
  // --------------------------------------------------------------------- X01
  // 1001 University Avenue: tan and brown brick with a glass corner that stands
  // a floor over the rest, and a blue star of light on it.
  {
    const back = box4(-1537, -1496, 202, 223),
      front = box4(-1515, -1496, 178, 202)
    site(front)
    const brick: Mass = {
      rgb: 0x9a7a64,
      rows: 7,
      strips: [{ every: 8, wide: 2.4, rgb: glassy, skin: SKIN.glass }],
      decks: { every: 13, rgb: 0x8a8890 },
      cap: { h: 0.7, out: 0.2, rgb: 0xb09a84 },
      roof: deck,
    }
    for (const p of [back, front]) {
      mass(p, 0, 4.2, { rgb: 0x5a5058, skin: SKIN.glass, rows: 1 })
      mass(p, 4.2, 26, brick)
    }
    mass(box4(-1509, -1495.6, 183, 201), 4.2, 30.4, {
      rgb: 0x4c74a0,
      skin: SKIN.glass,
      rows: 8,
      cap: { h: 0.5, out: 0.2, rgb: 0x3a4a60 },
      roof: deck,
    })
    on([-1495.6, 183], [-1495.6, 201], 5, 15)
    for (const [w, h] of [
      [3.4, 0.5],
      [0.5, 3.4],
      [1.6, 1.6],
    ])
      box(0, -h / 2, -0.4, w, h, 0.2, 0x5ab8ff, 0, LIGHT, 1)
    k.reset()
    name("X01", [-1496, 178], [-1515, 178], 9, 4, 0.26, 0xffffff, 0x2c3440)
  }
  // ------------------------------------------------------------ Grand Central
  // 1022 West Johnson: cream stone at the street, red brick above, and two
  // cream floors under wide flat eaves.
  {
    const p = plan(plans[1217])
    site(p)
    const cream = 0xb8a074
    mass(p, 0, 11, {
      rgb: cream,
      skin: SKIN.stone,
      rows: 3,
      cap: { h: 0.5, out: 0.9, rgb: 0xd0bc8c },
      roof: deck,
    })
    const body = box4(-1603, -1572, 235, 268)
    mass(body, 11, 36, {
      rgb: 0x8a4232,
      rows: 9,
      decks: { every: 9, rgb: 0x9a8a84 },
      strips: [
        { every: 15, wide: 2.6, from: 7.5, rgb: glassy, skin: SKIN.glass },
      ],
      cap: { h: 0.4, out: 0.3, rgb: cream },
      roof: deck,
    })
    const up = inset(body, 1.6) ?? body
    mass(up, 36, 42, {
      rgb: cream,
      skin: SKIN.stone,
      rows: 2,
      cap: { h: 0.5, out: 1.6, rgb: 0xd0bc8c },
      roof: deck,
    })
    k.place(-1568, 274, 2.36, ground * LIFT)
    box(0, 0, 1, 10, 13, 6, cream, 0xd0bc8c)
    for (const q of [-2.4, 2.4])
      k.arch(q, 0.2, -2.1, 3, 5.4, [-1, 0], 0x3a3440, PLAIN, 0.2)
    k.reset()
    name("GRAND CENTRAL", [-1566, 272], [-1585, 274], 9, 7, 0.17, 0x3a3440)
  }
  // --------------------------------------------------------------- Humbucker
  // 1216 Spring Street: gray concrete, three floors in front and eight behind,
  // rust balconies, a blue panel by the door.
  {
    const p = plan(plans[1630])
    site(p)
    mass(p, 0, 9.8, {
      rgb: 0x7a7470,
      skin: SKIN.concrete,
      rows: 3,
      lines: { every: 1, rgb: 0xb0a48c },
      cap: { h: 0.8, out: 0.3, rgb: 0xe4e0dc },
      roof: deck,
    })
    mass(box4(-1823, -1797, 515, 540), 9.8, 25, {
      rgb: 0x857d74,
      skin: SKIN.concrete,
      rows: 5,
      decks: { every: 9, wide: 5, rgb: 0x8a4038 },
      cap: { h: 0.6, out: 0.3, rgb: 0xe4e0dc },
      roof: deck,
    })
    const a: P2 = [-1792, 552],
      b: P2 = [-1824, 552]
    on(a, b, 9)
    box(0, 0, -0.3, 4, 10, 0.6, 0x2f4f74)
    k.reset()
    lobby(a, b, 4, 4.4, 0xe4e0dc)
    name("HUMBUCKER", a, b, 4.2, 3.7, 0.11, 0xffffff, 0x3a3a48, 1.4)
  }
  // ----------------------------------------------------------- Chapter Madison
  // 802 Regent: orange brick and gray metal, a story of glass along the top.
  {
    const p = plan(plans[2031])
    site(p)
    mass(p, 0, 4.6, { rgb: 0x5a5a64, skin: SKIN.shop, rows: 1 })
    mass(p, 4.6, 21.4, {
      rgb: 0xa85c38,
      rows: 5,
      strips: [
        {
          every: 23,
          wide: 8,
          from: 14,
          rgb: 0x5a5e6a,
          skin: SKIN.panel,
          out: 0.16,
        },
        {
          every: 23,
          wide: 2.6,
          from: 3,
          rgb: 0x34363e,
          skin: SKIN.balcony,
          out: 0.16,
        },
      ],
      lines: { every: 5, rgb: 0x5a5e6a, from: 2 },
      cap: { h: 0.6, out: 0.2, rgb: 0x5a5e6a },
      roof: deck,
    })
    const top = inset(p, 1.4) ?? p
    mass(top, 21.4, 25.4, {
      rgb: 0x9ab0bc,
      skin: SKIN.glass,
      rows: 1,
      cap: { h: 0.8, out: 0.6, rgb: 0x4a4e58 },
      roof: deck,
    })
    name(
      "CHAPTER",
      [-1236, 774],
      [-1349, 769],
      104,
      4.6,
      0.24,
      0xfff6ec,
      0x4a4e58,
    )
    lobby([-1236, 774], [-1349, 769], 104, 7, 0x4a4e58)
  }
  // ------------------------------------------------------------------- Axton
  // 750 Regent, beside the tracks: terra cotta fins top to bottom on black.
  {
    const p = plan(plans[1842])
    site(p)
    mass(p, 0, 4.8, { rgb: 0x24242c, skin: SKIN.glass, rows: 1 })
    mass(p, 4.8, 38, {
      rgb: 0x1c1c24,
      skin: SKIN.panel,
      rows: 11,
      strips: [
        { every: 3.1, wide: 0.9, from: 0.5, rgb: 0xa84e34, out: 0.2 },
        { every: 3.1, wide: 0.5, from: 1.6, rgb: 0xc06a48, out: 0.24 },
      ],
      lines: { every: 5, rgb: 0x5a5c68, from: 4 },
      cap: { h: 1.4, out: 0.2, rgb: 0xa84e34 },
      roof: deck,
    })
    name("AXTON", [-1123, 704], [-1212, 666], 80, 5, 0.3, 0xffffff, 0x24242e)
    lobby([-1123, 704], [-1212, 666], 80, 8, 0x24242e)
  }
  k.reset()
}
