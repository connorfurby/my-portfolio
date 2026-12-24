// The campus and downtown buildings the rides go past, over their map outlines:
// walls, windows, doors and roofs from photos of each one.
import { ShapeUtils, Vector2 } from "three"
import { tools, type Kit } from "./avenue"
import { stateLine } from "./mall"
const { hypot, max, min, round, floor, abs, sin, cos, PI } = Math
export type P2 = [number, number]

// Outlines modelled here.
export const hallIds = [
  1266,
  1003,
  699,
  867,
  736,
  866,
  972,
  974,
  833,
  1024,
  778,
  777,
  740,
  683,
  852,
  883,
  785,
  786,
  671,
  961,
  970,
  980,
  1027,
  1176,
  1144,
  1221,
  268,
  450,
  1153,
  1324,
  988,
  996,
  1000,
  1004,
  ...[
    1094, 1282, 790, 895, 1128, 1185, 782, 859, 648, 869, 796, 1314, 795, 491,
    651, 1465,
  ],
]

type Pane = {
  // Share of the bay, share of the floor, and how far up the floor it starts.
  w?: number
  h?: number
  sill?: number
  lit?: number
  frame?: number
  glass?: number
  // Glazing bars across and up.
  bars?: [number, number]
  bar?: number
  arch?: boolean
  // A ledge below, a lintel above, and a shadow under the lintel.
  ledge?: number
  head?: number
  deep?: boolean
  // A panel that fills the rest of the bay between floors.
  panel?: number
}
export type Skin = {
  low?: number
  first?: number
  floors: number
  tall: number
  wall: number[]
  bay: number
  pane?: Pane
  // One floor or one wall can differ.
  at?: (floor: number, wall: number) => Pane | null | undefined
  bare?: (wall: number, bay: number, floor: number, bays: number) => boolean
  foot?: [height: number, color: number]
  band?: number
  piers?: [width: number, out: number, color: number]
  crown?: [height: number, out: number, color: number]
  corner?: number
  roof?: number | null
  edge?: number
}

export function clad(k: Kit) {
  const { PLAIN, LIGHT, rand, quad, box } = k
  const { pick } = tools(k)
  const warm = [0xffc98a, 0xffdfa8, 0xffb27a, 0xffe9c4, 0xe0c4ff]
  const spot = ([a, b]: P2, [c, d]: P2, u: number): P2 => {
    const l = hypot(c - a, d - b) || 1
    return [a + ((c - a) * u) / l, b + ((d - b) * u) / l]
  }
  // A flat patch on the wall a to b, from u0 to u1 along it. The outside is on
  // the left hand of someone walking from a to b.
  const patch = (
    a: P2,
    b: P2,
    u0: number,
    u1: number,
    y0: number,
    y1: number,
    rgb: number,
    out = 0,
    kind = PLAIN,
    glow = 0.15,
  ) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = (-(b[1] - a[1]) / l) * out,
      nz = ((b[0] - a[0]) / l) * out,
      [p, q] = spot(a, b, u0),
      [r, s] = spot(a, b, u1)
    quad(
      [p + nx, y0, q + nz],
      [r + nx, y0, s + nz],
      [r + nx, y1, s + nz],
      [p + nx, y1, q + nz],
      rgb,
      kind,
      glow,
    )
  }
  // The same with a top and two ends, for ledges, canopies and piers.
  const shelf = (
    a: P2,
    b: P2,
    u0: number,
    u1: number,
    y0: number,
    y1: number,
    out: number,
    rgb: number,
    glow = 0.15,
    top = rgb,
  ) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = (-(b[1] - a[1]) / l) * out,
      nz = ((b[0] - a[0]) / l) * out,
      [p, q] = spot(a, b, u0),
      [r, s] = spot(a, b, u1)
    patch(a, b, u0, u1, y0, y1, rgb, out, PLAIN, glow)
    quad(
      [p + nx, y1, q + nz],
      [r + nx, y1, s + nz],
      [r, y1, s],
      [p, y1, q],
      top,
      PLAIN,
      glow,
    )
    quad(
      [p, y0, q],
      [r, y0, s],
      [r + nx, y0, s + nz],
      [p + nx, y0, q + nz],
      rgb,
      PLAIN,
      0.05,
    )
    quad(
      [p, y0, q],
      [p + nx, y0, q + nz],
      [p + nx, y1, q + nz],
      [p, y1, q],
      rgb,
      PLAIN,
      glow,
    )
    quad(
      [r + nx, y0, s + nz],
      [r, y0, s],
      [r, y1, s],
      [r + nx, y1, s + nz],
      rgb,
      PLAIN,
      glow,
    )
  }
  const pane = (
    a: P2,
    b: P2,
    u: number,
    y: number,
    w: number,
    h: number,
    o: Pane,
  ) => {
    const lit = rand() < (o.lit ?? 0.42),
      c = lit ? pick(warm) : (o.glass ?? 0x2f4258),
      kind = lit ? LIGHT : PLAIN,
      glow = lit ? 0.82 : 0.3,
      x0 = u - w / 2,
      x1 = u + w / 2,
      f = min(0.16, w * 0.12)
    if (o.frame !== undefined) {
      patch(a, b, x0 - f, x1 + f, y - f, y + h + f, o.frame, 0.08)
      if (o.arch) {
        patch(
          a,
          b,
          u - w * 0.42 - f,
          u + w * 0.42 + f,
          y + h + f,
          y + h + w * 0.2 + f,
          o.frame,
          0.08,
        )
        patch(
          a,
          b,
          u - w * 0.25 - f,
          u + w * 0.25 + f,
          y + h + w * 0.2 + f,
          y + h + w * 0.38 + f,
          o.frame,
          0.08,
        )
      }
    }
    patch(a, b, x0, x1, y, y + h, c, 0.14, kind, glow)
    if (o.arch) {
      patch(
        a,
        b,
        u - w * 0.42,
        u + w * 0.42,
        y + h,
        y + h + w * 0.2,
        c,
        0.14,
        kind,
        glow,
      )
      patch(
        a,
        b,
        u - w * 0.25,
        u + w * 0.25,
        y + h + w * 0.2,
        y + h + w * 0.38,
        c,
        0.14,
        kind,
        glow,
      )
    }
    if (o.deep)
      patch(a, b, x0, x1, y + h * 0.74, y + h, 0x1d1a30, 0.17, PLAIN, 0.05)
    const [n, m] = o.bars ?? [2, 2],
      bar = o.bar ?? o.frame ?? 0x3a3448
    for (let i = 1; i < n; i++) {
      const t = x0 + (w * i) / n
      patch(a, b, t - 0.045, t + 0.045, y, y + h, bar, 0.19)
    }
    for (let j = 1; j < m; j++) {
      const t = y + (h * j) / m
      patch(a, b, x0, x1, t - 0.045, t + 0.045, bar, 0.19)
    }
    if (o.ledge !== undefined)
      patch(
        a,
        b,
        x0 - f * 1.6,
        x1 + f * 1.6,
        y - f - 0.2,
        y - f,
        o.ledge,
        0.22,
        PLAIN,
        0.25,
      )
    if (o.head !== undefined)
      patch(
        a,
        b,
        x0 - f * 1.6,
        x1 + f * 1.6,
        y + h + f,
        y + h + f + 0.3,
        o.head,
        0.16,
        PLAIN,
        0.25,
      )
  }
  const lid = (plan: P2[], y: number, rgb: number) => {
    const p = [...plan].reverse()
    for (const [a, b, c] of ShapeUtils.triangulateShape(
      p.map(([x, z]) => new Vector2(x, z)),
      [],
    ))
      quad(
        [p[a][0], y, p[a][1]],
        [p[b][0], y, p[b][1]],
        [p[c][0], y, p[c][1]],
        [p[c][0], y, p[c][1]],
        rgb,
      )
  }
  const skin = (plan: P2[], s: Skin) => {
    const low = s.low ?? -4,
      first = s.first ?? 0,
      top = first + s.floors * s.tall
    plan.forEach((a, n) => {
      const b = plan[(n + 1) % plan.length],
        l = hypot(b[0] - a[0], b[1] - a[1])
      if (l < 0.05) return
      const edge = l > 8 ? (s.edge ?? 0.6) : 0.2,
        bays = max(1, round((l - edge * 2) / s.bay)),
        bay = (l - edge * 2) / bays
      for (let j = 0; j < s.floors; j++)
        patch(
          a,
          b,
          0,
          l,
          j ? first + j * s.tall : low,
          first + (j + 1) * s.tall,
          s.wall[j % s.wall.length],
          0,
        )
      if (s.foot) shelf(a, b, 0, l, low, first + s.foot[0], 0.16, s.foot[1])
      for (let j = 0; j < s.floors; j++) {
        const y = first + j * s.tall,
          own = s.at?.(j, n)
        if (s.band !== undefined && j)
          patch(a, b, 0, l, y - 0.16, y + 0.16, s.band, 0.12, PLAIN, 0.25)
        if (own === null || (l < 2.4 && s.bay < 99)) continue
        const o = { ...s.pane, ...own },
          w = bay * (o.w ?? 0.5),
          h = s.tall * (o.h ?? 0.55),
          v = y + s.tall * (o.sill ?? 0.26)
        for (let i = 0; i < bays; i++) {
          if (s.bare?.(n, i, j, bays)) continue
          const u = edge + (i + 0.5) * bay
          if (o.panel !== undefined)
            patch(a, b, u - w / 2, u + w / 2, y + 0.1, v, o.panel, 0.07)
          pane(a, b, u, v, w, h, o)
        }
      }
      if (s.piers)
        for (let i = 0; i <= bays; i++) {
          const u = edge + i * bay,
            [w, out, c] = s.piers
          shelf(a, b, max(0, u - w / 2), min(l, u + w / 2), low, top, out, c)
        }
      if (s.corner !== undefined && l > 6)
        for (const u of [0, l - 1])
          for (let y = low + 0.3; y < top - 0.6; y += 1.5)
            patch(a, b, u, u + 1, y, y + 0.75, s.corner, 0.07)
      if (s.crown)
        shelf(
          a,
          b,
          -s.crown[1],
          l + s.crown[1],
          top - 0.2,
          top + s.crown[0],
          s.crown[1],
          s.crown[2],
          0.3,
        )
    })
    if (s.roof !== null) lid(plan, top + 0.02, s.roof ?? 0x3a3450)
    return top
  }
  // Listed so that every wall runs with its outside on the left.
  const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [
    [x1, z0],
    [x0, z0],
    [x0, z1],
    [x1, z1],
  ]
  // Fans, ducts and a stair head.
  const units = (
    x: number,
    z: number,
    y: number,
    w: number,
    d: number,
    n = 4,
  ) => {
    box(x, y, z, w * 0.3, 2.6, d * 0.3, 0x6a6078, 0x3a3450)
    for (let i = 0; i < n; i++)
      box(
        x + (rand() - 0.5) * w * 0.8,
        y,
        z + (rand() - 0.5) * d * 0.8,
        1.2 + rand() * 2,
        0.8 + rand(),
        1.2 + rand() * 1.6,
        pick([0x8a8098, 0x7a7088, 0x9a92a6]),
        0x5a5268,
      )
  }
  const steps = (
    x: number,
    z: number,
    w: number,
    n: number,
    dx: number,
    dz: number,
    y: number,
    rgb = 0xa89a9a,
  ) => {
    for (let i = 0; i < n; i++)
      box(
        x + dx * (i + 0.5) * 0.45,
        y - 3,
        z + dz * (i + 0.5) * 0.45,
        dx ? 0.46 : w,
        3 - i * 0.2,
        dx ? w : 0.46,
        i % 2 ? rgb : 0x9a8c90,
        0xb9aebf,
      )
  }
  // A plain block given real walls: one of four looks, picked by its size so it
  // never changes between visits.
  const dress = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    roof: number,
    but?: number,
    // Any other outline that fits the lot better.
    plan: P2[] = rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2),
  ) => {
    const tone = (t: number) =>
        [16, 8, 0].reduce(
          (c, s) => c | (min(255, round(((rgb >> s) & 255) * t)) << s),
          0,
        ),
      pale = [0xd8c8b4, 0xc8b8a8, 0xe0d4cc, 0xb8a898][round(w + d) % 4],
      floors = max(1, round((h + min(0, y)) / 3.8)),
      first = max(0, y),
      tall = (y + h - first) / floors,
      look = round(abs(x) + w * 3 + d) % 4
    skin(plan, {
      low: y,
      first,
      floors,
      tall,
      wall: [tone(1.12), tone(1.05), tone(1.18)],
      bay: [3.3, 3.8, 3, 4.2][look],
      pane: [
        { w: 0.44, h: 0.58, sill: 0.22, frame: pale, ledge: pale, head: pale },
        {
          w: 0.62,
          h: 0.56,
          sill: 0.22,
          frame: 0x3a3444,
          ledge: pale,
          bars: [3, 1],
        },
        { w: 0.42, h: 0.56, sill: 0.2, frame: pale, arch: true, ledge: pale },
        { w: 0.7, h: 0.5, sill: 0.26, frame: pale, bars: [3, 2] },
      ][look] as Pane,
      at: (_, n) => (n === but ? null : undefined),
      band: look === 0 || look === 3 ? tone(1.45) : undefined,
      corner: look === 0 ? tone(1.4) : undefined,
      crown: [0.6, 0.35, tone(1.5)],
      roof,
    })
  }
  return {
    patch,
    shelf,
    pane,
    skin,
    dress,
    lid,
    rect,
    units,
    steps,
    spot,
    warm,
  }
}

export function buildHalls(k: Kit, plans: P2[][]) {
  const { PLAIN, LIGHT, rand, quad, box, ring, gable, hip, height, place } = k
  const { pick, sign } = tools(k)
  const { patch, shelf, skin, rect, units, steps, pane, spot } = clad(k)
  const cream = 0xd9c4a4,
    white = 0xe4dcd8,
    slate = 0x3a3450,
    tile = 0x8a4638,
    lamp = 0xffdfa8
  // Stand on the ground in the middle of an outline.
  const stand = (plan: P2[], lift = 0) => {
    const x = plan.reduce((s, p) => s + p[0], 0) / plan.length,
      z = plan.reduce((s, p) => s + p[1], 0) / plan.length
    place(0, 0, 0, height(x, z) + lift)
    return [x, z]
  }
  // These two would otherwise stand out in Lake Street and Randall Avenue.
  const curbs: Record<number, number> = { 974: -1095, 1128: -2035.5 }
  const of = (id: number) =>
    [...(plans[id] ?? [])]
      .reverse()
      .map(([x, z]): P2 => [min(x, curbs[id] ?? 1e9), z])
  const on = (id: number, s: Skin, lift = 0) => {
    const plan = of(id),
      [x, z] = stand(plan, lift),
      top = skin(plan, s)
    units(x, z, top, 16, 12, 5)
    return { plan, x, z, top }
  }
  const doors = (
    x: number,
    z: number,
    y: number,
    n: number,
    rgb: number,
    dx: number,
    dz: number,
  ) => {
    // n leaves side by side; the wall runs along (dx, dz).
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) / 2) * 1.5
      box(x + dx * t, y, z + dz * t, dx ? 1.3 : 0.16, 2.7, dx ? 0.16 : 1.3, rgb)
      box(
        x + dx * t,
        y + 1.2,
        z + dz * t,
        dx ? 0.8 : 0.24,
        1.1,
        dx ? 0.24 : 0.8,
        lamp,
        lamp,
        LIGHT,
        0.8,
      )
    }
  }

  // ------------------------------------------------------- Engineering Hall
  {
    stand(rect(-2202, -2040, 278, 369), 0.3)
    const brick = [0xa0604a, 0x985844, 0xa56650],
      steel = 0xb4b4c4,
      paneled: Pane = {
        w: 0.62,
        h: 0.62,
        sill: 0.2,
        bars: [3, 2],
        frame: 0xd8c8a8,
        ledge: 0xd8c8a8,
        panel: 0xc8b48c,
        lit: 0.4,
      }
    const wing = (
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      floors: number,
      bare?: Skin["bare"],
    ) => {
      const top = skin(rect(x0, x1, z0, z1), {
        floors,
        tall: 4.1,
        wall: brick,
        bay: 3.6,
        pane: paneled,
        piers: [0.7, 0.3, 0xc4a486],
        foot: [0.5, 0x9a8c84],
        crown: [0.9, 0.35, 0x54404a],
        roof: 0x4a3838,
        bare,
      })
      units(
        (x0 + x1) / 2,
        (z0 + z1) / 2,
        top,
        (x1 - x0) * 0.7,
        (z1 - z0) * 0.7,
        5,
      )
    }
    wing(-2202, -2166, 281, 366, 3)
    wing(-2166, -2084, 306, 366, 4)
    wing(-2084, -2060, 284, 366, 4)
    // Three fingers toward Randall Avenue, with courts between them.
    for (const [z0, z1] of [
      [281, 300],
      [315, 334],
      [349, 367],
    ])
      wing(-2060, -2040, z0, z1, 3)
    // The long silver bar over an open ground floor, facing Engineering Drive.
    const bar = rect(-2168, -2082, 283, 306)
    skin(bar, {
      low: 4.6,
      first: 4.6,
      floors: 2,
      tall: 4,
      wall: [steel, 0xa6a6b8],
      bay: 2.7,
      pane: {
        w: 0.7,
        h: 0.42,
        sill: 0.3,
        bars: [2, 1],
        frame: 0x5a5a70,
        lit: 0.55,
      },
      band: 0x8a8aa0,
      crown: [0.7, 0.5, 0xd0d0dc],
      roof: 0x5a5a6e,
    })
    k.quad(
      [-2168, 4.6, 283],
      [-2082, 4.6, 283],
      [-2082, 4.6, 306],
      [-2168, 4.6, 306],
      0x8a8098,
    )
    for (let i = 0; i < 12; i++) {
      const x = -2164 + i * 7.1
      ring(x, -1, 285.4, 0.5, 0.5, 5.6, white, 0, 10)
      patch(
        [-2082, 292],
        [-2168, 292],
        i * 7.1 + 0.6,
        i * 7.1 + 6.8,
        0,
        4.4,
        pick([0xffdfa8, 0xffc98a, 0x4a6a80]),
        0,
        LIGHT,
        0.55,
      )
      patch(
        [-2082, 292],
        [-2168, 292],
        i * 7.1 + 3.6,
        i * 7.1 + 3.8,
        0,
        4.4,
        0x4a4a5e,
        0.1,
      )
    }
    box(-2125, -1, 292.4, 86, 1.05, 14, 0x9a8c90, 0xa89ca4)
    // The red canopy over the way in.
    box(-2125, 4.1, 279, 20, 1.5, 7, 0xb02438, 0x7a1c2c, PLAIN, 0.35)
    for (const x of [-2134, -2116])
      ring(x, -1, 276.4, 0.34, 0.34, 5.2, white, 0, 8)
    sign("ENGINEERING HALL", -2125, 4.4, 275.3, 0.24, 0xfff4e4, [-1, 0])
    // Labs and fans up on the roof.
    skin(rect(-2150, -2100, 316, 346), {
      low: 16.4,
      first: 16.4,
      floors: 1,
      tall: 5,
      wall: [0xb49a7c],
      bay: 6,
      at: () => null,
      band: 0x9a8468,
      crown: [0.4, 0.2, 0x8a745c],
      roof: 0x5a4a4a,
    })
    for (let i = 0; i < 7; i++) {
      ring(-2146 + i * 7, 21.4, 331, 0.9, 0.7, 3.4, 0xb8b4c4, 0x6a6478, 10)
      for (let j = 0; j < 6; j++)
        patch(
          [-2100, 316],
          [-2150, 316],
          2 + i * 7,
          7 + i * 7,
          17 + j * 0.6,
          17.3 + j * 0.6,
          0x8a745c,
          0.1,
        )
    }
  }

  // ------------------------------------------------------------- Birge Hall
  {
    const stone = [0xa48a6a, 0x9c8262, 0xaa9070, 0xa0866a]
    on(1003, {
      floors: 4,
      tall: 4.4,
      first: 1,
      wall: stone,
      bay: 4.6,
      foot: [0.4, 0x8a745c],
      pane: {
        w: 0.42,
        h: 0.6,
        sill: 0.2,
        frame: white,
        bars: [2, 2],
        ledge: cream,
        lit: 0.45,
      },
      at: (f) =>
        f === 1 ? { arch: true, w: 0.48, h: 0.58, bars: [3, 3] } : undefined,
      piers: [0.9, 0.42, 0xb49a78],
      crown: [1.4, 0.8, 0xc8b08c],
      roof: slate,
      bare: (w, i, f, n) => w === 0 && f === 0 && abs(i - (n - 1) / 2) < 3,
    })
    const x = -1598,
      z = 14.6
    for (let i = 0; i < 5; i++) {
      box(
        x + (i - 2) * 4,
        0.6,
        z - 0.4,
        2.2,
        3.4,
        0.4,
        0xa82a38,
        0xa82a38,
        PLAIN,
        0.3,
      )
      box(x + (i - 2) * 4, 2.2, z - 0.6, 1.5, 1.4, 0.2, lamp, lamp, LIGHT, 0.75)
      box(x + (i - 2) * 4, 4.2, z - 0.5, 2.8, 0.4, 0.6, cream)
    }
    steps(x, z - 7.4, 26, 8, 0, 1, -1.2)
    box(x, -2, z - 2, 26, 2.5, 4, 0xa89a9a, 0xb9aebf)
    box(x, 5.9, 11.2, 13, 1.3, 0.5, 0xc8b08c)
    sign("BIRGE HALL", x, 6.1, 10.9, 0.15, 0x4a3a34, [-1, 0], PLAIN, 0.1)
    // Greenhouses behind.
    for (let i = 0; i < 3; i++)
      gable(-1625 + i * 16, 0, 72, 12, 4, 10, 0xa8d0c8, false, 0xc8e0d8, 0.5)
  }

  // -------------------------------------------------------- Helen C. White
  {
    const plan = of(699),
      [x, z] = stand(plan, 0.2),
      raw = [0xa39080, 0x9a8878, 0xa89686]
    skin(plan, {
      floors: 3,
      tall: 3.9,
      wall: raw,
      bay: 4.8,
      pane: {
        w: 0.72,
        h: 0.62,
        sill: 0.24,
        glass: 0x2a2c44,
        bars: [2, 1],
        bar: 0x3a3448,
        deep: true,
        ledge: 0xc4b4a2,
        lit: 0.35,
        frame: 0x5a4e58,
      },
      piers: [0.9, 0.7, 0xb09e8c],
      roof: 0x7a6e72,
    })
    // A dark band of glass on columns, and the reading floors that hang over it.
    skin(plan, {
      low: 11.7,
      first: 11.7,
      floors: 1,
      tall: 3,
      wall: [0x2c2a40],
      bay: 4.8,
      pane: {
        w: 0.94,
        h: 0.86,
        sill: 0.06,
        bars: [2, 1],
        bar: 0x2a2634,
        lit: 0.8,
      },
      roof: null,
    })
    const wide = plan.map(([a, b]): P2 => [
      x + (a - x) * 1.05,
      z + (b - z) * 1.06,
    ])
    const top = skin(wide, {
      low: 14.7,
      first: 14.7,
      floors: 2,
      tall: 4.2,
      wall: [0xb09e8c, 0xa89684],
      bay: 5.2,
      pane: {
        w: 0.66,
        h: 0.72,
        sill: 0.14,
        glass: 0x262840,
        bars: [3, 1],
        bar: 0x3a3448,
        deep: true,
        lit: 0.6,
        frame: 0x54485a,
      },
      piers: [1.3, 0.9, 0xb8a694],
      crown: [1.3, 0.95, 0xbcaa98],
      roof: 0x5a5064,
    })

    for (const [a, b] of [
      [-1384, -240],
      [-1430, -236],
      [-1410, -186],
      [-1362, -210],
    ])
      box(a, -3, b, 8, top + 7, 7, 0xb4a290, 0x5a5064)
    sign("HELEN C WHITE", -1351.2, 23.4, -222, 0.24, 0xf0e4d4, [0, -1])
    units(x, z, top, 40, 30, 8)
  }

  // --------------------------------------------------------- Ingraham Hall
  {
    const buff = [0xa88f6c, 0xa08664]
    on(867, {
      floors: 4,
      tall: 3.8,
      wall: buff,
      bay: 3.2,
      pane: {
        w: 0.94,
        h: 0.46,
        sill: 0.3,
        frame: 0x3a3440,
        bars: [2, 1],
        bar: 0x3a3440,
        lit: 0.45,
        panel: 0xb8ac9c,
      },
      foot: [0.6, 0x9a8c84],
      crown: [0.9, 0.3, 0xb8a888],
      roof: slate,
      edge: 2.4,
    })
    // A blank limestone cube over the door, on brick piers.
    box(-1698, 4.4, -90, 8, 9, 16, 0xc4b8a4, 0xa89c94, PLAIN, 0.3)
    for (const z of [-96.6, -90, -83.4])
      box(-1695.4, -3, z, 1.6, 7.6, 1.6, 0x9a8060)
    for (let i = 0; i < 9; i++)
      box(-1693.8, 5, -97 + i * 1.75, 0.5, 7.8, 0.18, 0x2a2634)
    box(-1701, 0, -90, 0.4, 3.8, 12, lamp, lamp, LIGHT, 0.7)
    sign("INGRAHAM HALL", -1693.5, 13.6, -90, 0.24, 0xf0e4d4, [0, -1])
  }

  // ------------------------------------------------------ Soils and King Hall
  on(736, {
    floors: 3,
    tall: 3.8,
    first: 0.8,
    wall: [0xa98a62, 0xb0926a, 0xa4855e],
    bay: 3.9,
    pane: {
      w: 0.46,
      h: 0.58,
      sill: 0.22,
      frame: white,
      ledge: cream,
      head: cream,
      lit: 0.45,
    },
    at: (f) => (f === 2 ? { arch: true, h: 0.46 } : undefined),
    foot: [0.3, 0x8a7a70],
    band: cream,
    crown: [0.8, 0.9, 0x6a4a40],
    roof: tile,
  })

  // ------------------------------------------------- Nancy Nicholas Hall
  {
    const { plan, top } = on(866, {
      floors: 4,
      tall: 4,
      wall: [0xb8aa94, 0xa88f6c, 0xb0987a],
      bay: 2.9,
      pane: {
        w: 0.42,
        h: 0.72,
        sill: 0.14,
        frame: 0x4a4250,
        bars: [1, 3],
        bar: 0x4a4250,
        lit: 0.5,
      },
      foot: [0.8, 0xb4a89c],
      band: 0xc4b8a4,
      roof: 0x5a4a50,
    })
    const cx = -1990,
      cz = -109,
      inner = plan.map(([a, b]): P2 => [
        cx + (a - cx) * 0.975,
        cz + (b - cz) * 0.84,
      ])
    skin(inner, {
      low: top,
      first: top,
      floors: 1,
      tall: 3.8,
      wall: [0x8a2f38],
      bay: 2.9,
      pane: {
        w: 0.6,
        h: 0.7,
        sill: 0.14,
        bars: [2, 1],
        bar: 0x3a2a34,
        lit: 0.7,
      },
      crown: [0.6, 2.6, 0x322c3c],
      roof: 0x322c3c,
    })
    box(-1984, 4.2, -127, 34, 0.5, 6, 0x3a3444, 0x3a3444)
    for (let i = 0; i < 6; i++)
      box(-1999 + i * 6, -2, -129, 0.4, 6.2, 0.4, 0x4a4454)
    k.place(-1984, -124.6, 0, height(-1984, -124))
    k.reset()
  }

  // ------------------------------------------------------------- Law School
  {
    const plan = of(972)
    stand(plan, 0.4)
    const buff = [0xa88c68, 0xa08462]
    const a = skin(rect(-1515, -1478, -11, 45), {
      floors: 5,
      tall: 3.9,
      wall: buff,
      bay: 2.6,
      pane: {
        w: 0.3,
        h: 0.78,
        sill: 0.12,
        frame: 0x4a4048,
        bars: [1, 3],
        lit: 0.45,
      },
      foot: [0.6, 0x9a8c84],
      crown: [1, 0.3, 0xc0b090],
      roof: slate,
    })
    units(-1496, 16, a, 26, 40, 6)
    skin(rect(-1478, -1457, -9, 49), {
      floors: 3,
      tall: 4.2,
      wall: [0xb49c7c, 0xbca486],
      bay: 3.4,
      pane: {
        w: 0.5,
        h: 0.62,
        sill: 0.2,
        frame: 0x5a5a6c,
        bars: [2, 2],
        lit: 0.5,
      },
      band: 0x9a866c,
      roof: slate,
    })
    skin(rect(-1477, -1458, -6, 46), {
      low: 12.6,
      first: 12.6,
      floors: 1,
      tall: 3.6,
      wall: [0x6a6a7c],
      bay: 2.4,
      pane: {
        w: 0.86,
        h: 0.8,
        sill: 0.08,
        bars: [2, 1],
        bar: 0x8a8a9c,
        lit: 0.8,
      },
      crown: [0.4, 1, 0x8a8a9c],
      roof: slate,
    })
    // The library's glass reading room, under a barrel of steel.
    const R = rect(-1457, -1431, 0, 47)
    skin(R, {
      floors: 3,
      tall: 4.4,
      wall: [0x5a6478],
      bay: 3.1,
      pane: {
        w: 0.94,
        h: 0.9,
        sill: 0.06,
        bars: [2, 2],
        bar: 0x9a9aae,
        lit: 0.8,
        glass: 0x4a7088,
      },
      piers: [0.3, 0.3, 0xa8a8b8],
      foot: [0.8, 0xb49c7c],
      roof: null,
    })
    for (let i = 0; i < 10; i++) {
      const p = (i / 10) * PI,
        q = ((i + 1) / 10) * PI,
        at = (t: number, z: number): [number, number, number] => [
          -1444 + cos(t) * 13.4,
          13.2 + sin(t) * 5.6,
          z,
        ]
      quad(
        at(p, 47.6),
        at(p, -0.6),
        at(q, -0.6),
        at(q, 47.6),
        i % 2 ? 0x8a8a9e : 0x9a9aae,
        PLAIN,
        0.2,
      )
      for (const z of [-0.2, 47.2]) {
        const c: [number, number, number] = [-1444, 13.2, z],
          s = [at(p, z), at(q, z)]
        if (z < 0) quad(c, s[1], s[0], s[0], 0xffdfa8, LIGHT, 0.6)
        else quad(c, s[0], s[1], s[1], 0xffdfa8, LIGHT, 0.6)
      }
    }
    for (let i = 0; i < 4; i++)
      box(-1476 + i * 5.4, 5, -9.7, 1.4, 5, 0.2, 0xb8283a, 0xb8283a, PLAIN, 0.4)
    sign("LAW", -1467, 11, -9.6, 0.4, 0xf4e8d8, [-1, 0])
  }

  // ----------------------------------------------- State and Lake, south side
  {
    const plan = of(974)
    stand(plan)
    skin(plan, {
      first: 4.2,
      floors: 2,
      tall: 4,
      wall: [0xb8aa94, 0xb0a28c],
      bay: 4.2,
      pane: {
        w: 0.66,
        h: 0.62,
        sill: 0.2,
        frame: 0x4a4250,
        bars: [3, 1],
        ledge: cream,
        lit: 0.5,
      },
      band: 0xcabca4,
      crown: [0.9, 0.5, 0xcabca4],
      roof: slate,
    })
    const t = skin(rect(-1133, -1098, -3, 26), {
      low: 12,
      first: 12.2,
      floors: 4,
      tall: 3.3,
      wall: [0x8a4f44, 0x92574a],
      bay: 3.7,
      pane: {
        w: 0.6,
        h: 0.68,
        sill: 0.12,
        frame: 0x3a3440,
        bars: [2, 1],
        lit: 0.5,
      },
      band: 0xb09a84,
      crown: [0.7, 0.3, 0x3a3444],
      roof: slate,
    })
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        shelf(
          [-1098, -3],
          [-1133, -3],
          3.4 + i * 8.6,
          6.8 + i * 8.6,
          12.4 + j * 3.3,
          13.4 + j * 3.3,
          1.3,
          0x4a4454,
        )
    units(-1115, 12, t, 24, 18, 6)
  }

  // --------------------------------------------------------- Education
  {
    const plan = of(833)
    stand(plan, 0.6)
    const brick = [0xa8705c, 0xb07a64, 0xa46a58]
    const body = rect(-1499, -1446, -125, -91)
    skin(body, {
      first: 1.6,
      floors: 3,
      tall: 4.3,
      wall: brick,
      bay: 3.7,
      foot: [0.2, 0xb8a898],
      pane: {
        w: 0.44,
        h: 0.6,
        sill: 0.2,
        frame: white,
        ledge: cream,
        head: cream,
        lit: 0.45,
      },
      at: (f) => (f === 2 ? { arch: true, h: 0.48 } : undefined),
      band: 0xc8b49c,
      crown: [0.9, 0.9, 0xd4c4ac],
      corner: 0xc8b49c,
      roof: null,
    })
    hip(-1472.5, 15.4, -108, 55, 7, 36, 0x4a4460)
    for (const z of [-124.4, -91.6])
      for (let i = 0; i < 7; i++) {
        const x = -1492 + i * 6.6,
          s = z < -100 ? 1 : -1
        box(x, 15.6, z + s * 3.4, 2.4, 2.6, 3, 0xb8a898)
        gable(
          x,
          18.2,
          z + s * 3.4,
          2.8,
          1.4,
          3.4,
          0x4a4460,
          false,
          0xb8a898,
          0.2,
        )
        box(x, 16.2, z + s * 1.8, 1.4, 1.6, 0.2, lamp, lamp, LIGHT, 0.7)
      }
    skin(rect(-1461, -1450.6, -142, -125), {
      first: 1.6,
      floors: 2,
      tall: 4.3,
      wall: brick,
      bay: 3.6,
      pane: {
        w: 0.44,
        h: 0.6,
        sill: 0.2,
        frame: white,
        ledge: cream,
        lit: 0.45,
      },
      crown: [0.7, 0.5, 0xd4c4ac],
      roof: 0x4a4460,
    })
    // A white Doric porch over four red doors, on both long sides.
    for (const [z, s] of [
      [-125, -1],
      [-91, 1],
    ]) {
      box(-1472, 5.6, z + s * 1.6, 13, 1.3, 3.4, white, 0xc4bcc4, PLAIN, 0.4)
      for (const q of [-5.4, -2, 2, 5.4])
        ring(
          -1472 + q,
          0.2,
          z + s * 2.6,
          0.42,
          0.42,
          5.5,
          white,
          0,
          10,
          PLAIN,
          0.4,
        )
      doors(-1472, z + s * 0.25, 0.4, 4, 0xa82a38, 1, 0)
      steps(-1472, z + s * 7, 13, 7, 0, -s, -0.8)
      sign(
        "EDUCATION",
        -1472,
        5.9,
        z + s * 3.4,
        0.2,
        0x54444c,
        [s, 0],
        PLAIN,
        0.1,
      )
    }
  }

  // ------------------------------------------------ Pres House Apartments
  on(1024, {
    first: 3.6,
    floors: 6,
    tall: 3,
    wall: [0x8e5a4a, 0x96624f],
    bay: 3.1,
    pane: {
      w: 0.62,
      h: 0.62,
      sill: 0.18,
      frame: 0xc8c0c8,
      bars: [2, 1],
      lit: 0.5,
    },
    at: (f) => (f === 5 ? { panel: 0xb4a894 } : undefined),
    band: 0xb8a48c,
    crown: [0.6, 0.9, 0x4a4454],
    roof: slate,
  })

  // ---------------------------------------------- Vet Med, and its new wing
  for (const [id, floors, wall] of [
    [777, 3, [0x935a48, 0x9b624e]],
    [778, 3, [0xa8a0a4, 0x9a9298]],
  ] as [number, number, number[]][])
    on(id, {
      floors,
      tall: 4.4,
      wall,
      bay: 4,
      edge: 2,
      pane: {
        w: 0.92,
        h: 0.4,
        sill: 0.34,
        frame: 0x3a3444,
        bars: [3, 1],
        bar: 0x5a5468,
        lit: 0.45,
      },
      band: 0xb8a898,
      piers: id === 778 ? [0.4, 0.5, 0xb84a3a] : undefined,
      foot: [0.7, 0x9a8c84],
      crown: [0.9, 0.3, 0xc4b4a2],
      roof: 0x4a4458,
    })
  sign("VETERINARY MEDICINE", -2970, 13.2, -178.4, 0.34, 0xf4e8d8, [-1, 0])

  // ------------------------------------- Sewell Social Sciences
  for (const [id, floors] of [
    [740, 3],
    [683, 4],
  ])
    on(id, {
      floors,
      tall: 3.9,
      wall: [0x4a4a5c],
      bay: 1.7,
      pane: {
        w: 0.96,
        h: 0.88,
        sill: 0.06,
        bars: [1, 2],
        bar: 0x3a3444,
        lit: 0.55,
        glass: 0x3a5670,
      },
      piers: [0.22, 0.7, 0x9a6a48],
      foot: [1, 0xc0b49c],
      crown: [0.8, 0.9, 0x5a4a48],
      roof: slate,
    })

  // --------------------------------------------- Agricultural Hall
  {
    const body = rect(-2154, -2091, -124, -92)
    stand(body, 0.4)
    const brick = [0x93503f, 0x9b5846, 0x8c4a3a]
    skin(body, {
      first: 2.2,
      floors: 3,
      tall: 4,
      wall: brick,
      bay: 3.8,
      foot: [0.2, 0xb0a08c],
      pane: {
        w: 0.44,
        h: 0.6,
        sill: 0.2,
        frame: white,
        ledge: cream,
        head: cream,
        lit: 0.45,
      },
      crown: [0.9, 1, 0xd4c4ac],
      corner: 0xb0a08c,
      roof: null,
    })
    hip(-2122.5, 15.1, -108, 66, 6.4, 35, tile, 0.25)
    for (const x of [-2144, -2130, -2115, -2101])
      box(x, 17, -108, 1.6, 6.6, 2.4, 0x93503f, 0xc8b49c)
    // The bowed library behind and the portico in front.
    ring(-2122, -3, -124, 11, 11, 14, 0x9b5846, 0, 18)
    ring(-2122, 11, -124, 11.8, 0.4, 5, tile, 0, 18, PLAIN, 0.2)
    for (let i = 0; i < 7; i++) {
      const a = PI + ((i + 0.5) / 7) * PI,
        x = -2122 + cos(a) * 11.1,
        z = -124 + sin(a) * 11.1,
        tx = -sin(a),
        tz = cos(a)
      pane(
        [x - tx * 1.4, z - tz * 1.4],
        [x + tx * 1.4, z + tz * 1.4],
        1.4,
        2.4,
        1.6,
        6.4,
        { frame: white, arch: true, bars: [2, 4], lit: 0.7 },
      )
    }
    box(-2122.5, -2, -89.6, 21, 4.4, 5, 0xb0a08c, cream)
    for (const q of [-7.5, -2.5, 2.5, 7.5]) {
      ring(-2122.5 + q, 2.4, -88.6, 0.8, 0.66, 9.4, white, 0, 14, PLAIN, 0.4)
      box(-2122.5 + q, 11.8, -88.6, 2, 0.6, 1.5, white)
    }
    box(-2122.5, 12.4, -89.6, 21, 1.7, 5, cream, cream, PLAIN, 0.35)
    gable(-2122.5, 14.1, -89.6, 22, 4, 5.4, tile, false, cream, 0.3)
    doors(-2122.5, -91.7, 2.4, 3, 0x5a3a34, 1, 0)
    steps(-2122.5, -82, 18, 10, 0, -1, 0.2)
  }

  // -------------------------------------------------- Animal Science
  {
    const plan = of(785)
    stand(plan)
    skin(plan, {
      floors: 1,
      tall: 5.4,
      wall: [0x8c4a3e],
      bay: 5,
      pane: {
        w: 0.5,
        h: 0.4,
        sill: 0.4,
        frame: 0x3a3444,
        bars: [3, 1],
        lit: 0.5,
      },
      crown: [0.8, 0.4, 0xb4a698],
      roof: 0x4a4458,
    })
    const top = skin(rect(-2456, -2414, -170, -150), {
      low: 5.4,
      first: 5.8,
      floors: 6,
      tall: 3.6,
      wall: [0x92503f, 0x8a4a3c],
      bay: 3.4,
      pane: {
        w: 0.24,
        h: 0.8,
        sill: 0.1,
        bars: [1, 2],
        frame: 0x3a3040,
        lit: 0.45,
      },
      piers: [1.1, 0.8, 0xb8aa9a],
      crown: [2, 0.9, 0xb8aa9a],
      roof: slate,
    })
    box(-2435, top, -160, 20, 4, 9, 0xa89a8c, slate)
    sign("ANIMAL SCIENCES", -2434, 5.7, -176.6, 0.24, 0xf4e8d8, [-1, 0])
  }

  // ------------------------------------------------------ Steenbock Library
  {
    const plan = of(786)
    stand(plan, 0.2)
    const main = rect(-2394, -2350, -175, -152)
    skin(main, {
      floors: 1,
      tall: 4.6,
      wall: [0x8c4a3e],
      bay: 4.4,
      pane: {
        w: 0.7,
        h: 0.72,
        sill: 0.06,
        frame: 0x3a3444,
        bars: [2, 1],
        lit: 0.75,
      },
      roof: null,
    })
    const top = skin(rect(-2397, -2347, -178, -149), {
      low: 4.6,
      first: 4.6,
      floors: 3,
      tall: 3.7,
      wall: [0xb0a294, 0xa89a8c],
      bay: 3.3,
      pane: {
        w: 0.6,
        h: 0.58,
        sill: 0.2,
        frame: 0x4a4250,
        deep: true,
        bars: [2, 1],
        lit: 0.6,
      },
      piers: [0.5, 0.9, 0xbcae9e],
      crown: [1.4, 1.1, 0x7a2f34],
      roof: 0x5a3440,
    })
    k.quad(
      [-2397, 4.6, -178],
      [-2347, 4.6, -178],
      [-2347, 4.6, -149],
      [-2397, 4.6, -149],
      0x7a6e78,
    )
    for (let i = 0; i < 8; i++)
      box(-2394 + i * 6.3, -3, -176.8, 1, 7.6, 1.6, 0xbcae9e)
    units(-2372, -163, top, 30, 16, 5)
    steps(-2372, -185, 24, 8, 0, 1, -1)
    sign("STEENBOCK LIBRARY", -2372, 15.8, -179.3, 0.25, 0xf4e8d8, [-1, 0])
  }

  // ------------------------------------------------- Medical Sciences
  on(961, {
    first: 0.8,
    floors: 5,
    tall: 4,
    wall: [0x9c7a62, 0xa4826a, 0x967460],
    bay: 3.7,
    pane: {
      w: 0.46,
      h: 0.6,
      sill: 0.2,
      frame: 0xcfc4bc,
      ledge: cream,
      bars: [2, 3],
      lit: 0.45,
    },
    at: (f) => (f === 4 ? { h: 0.44, w: 0.4 } : undefined),
    foot: [0.6, 0xb0a294],
    piers: [0.8, 0.28, 0xa98a70],
    crown: [1.1, 0.5, 0xc4b49c],
    corner: 0xb8a48c,
    roof: slate,
  })

  // --------------------------------------------- Van Vleck's low wing
  on(970, {
    floors: 2,
    tall: 4,
    wall: [0xb0a294],
    bay: 2.6,
    pane: {
      w: 0.5,
      h: 0.6,
      sill: 0.2,
      frame: 0x54485a,
      deep: true,
      bars: [1, 1],
    },
    crown: [0.6, 0.6, 0xc0b2a2],
    roof: slate,
  })

  // ----------------------------------------------- Around University Avenue
  on(980, {
    first: 4.6,
    floors: 6,
    tall: 3.2,
    wall: [0x7a4a44, 0x7a4a44, 0x7a4a44, 0x7a4a44, 0xa89c98, 0xa89c98],
    bay: 3.4,
    pane: {
      w: 0.62,
      h: 0.66,
      sill: 0.14,
      frame: 0x3a3444,
      bars: [2, 1],
      lit: 0.5,
      panel: 0x5a5468,
    },
    band: 0x9a8c8c,
    piers: [0.6, 0.3, 0x8a5a50],
    crown: [0.6, 1, 0x3a3444],
    roof: slate,
  })
  {
    // The Lake Street ramp: open decks behind concrete rails.
    const plan = of(1027)
    stand(plan)
    skin(plan, {
      first: 4,
      floors: 5,
      tall: 3.2,
      wall: [0x2c2840],
      bay: 7,
      at: () => null,
      piers: [0.9, 0.5, 0xa89c9c],
      crown: [1, 0.5, 0xa89c9c],
      roof: 0x5a5468,
    })
    plan.forEach((a, i) => {
      const b = plan[(i + 1) % plan.length],
        l = hypot(b[0] - a[0], b[1] - a[1])
      for (let j = 0; j < 5; j++) {
        shelf(a, b, 0, l, 3.7 + j * 3.2, 5.2 + j * 3.2, 0.36, 0xa89c9c)
        for (let u = 3; u < l - 3; u += 7)
          patch(
            a,
            b,
            u,
            u + 2.4,
            6.3 + j * 3.2,
            6.5 + j * 3.2,
            0xffe9c4,
            0.1,
            LIGHT,
            0.9,
          )
        for (let u = 2; u < l - 5; u += 3.4)
          if (rand() < 0.6)
            patch(
              a,
              b,
              u,
              u + 2.4,
              5.2 + j * 3.2,
              5.8 + j * 3.2,
              pick([0x8a3440, 0x5a6a8a, 0xa8a4b4, 0x3a3a50]),
              0.08,
            )
      }
    })
  }
  for (const [id, floors, wall, trim] of [
    [1176, 3, [0xa88c68, 0xa08462], cream],
    [1144, 3, [0x8e5446, 0x965c4c], cream],
    [1221, 5, [0xa07a62, 0x98725c], 0xc4b49c],
    [1153, 4, [0x8a4a42, 0x92524a], cream],
    [268, 5, [0x92604e, 0x9a6856], cream],
  ] as [number, number, number[], number][])
    on(id, {
      first: 0.8,
      floors,
      tall: 3.7,
      wall,
      bay: 3.8,
      pane: {
        w: 0.5,
        h: 0.58,
        sill: 0.22,
        frame: white,
        ledge: trim,
        head: id === 1153 ? trim : undefined,
        lit: 0.45,
      },
      foot: [0.4, 0xa09088],
      band: id === 1144 ? undefined : trim,
      corner: id === 268 ? trim : undefined,
      crown: [0.9, 0.5, trim],
      roof: slate,
    })
  on(1324, {
    floors: 5,
    tall: 3.9,
    wall: [0xa8856a, 0xa07d64],
    bay: 3,
    pane: {
      w: 0.42,
      h: 0.76,
      sill: 0.12,
      frame: 0x4a4048,
      bars: [1, 2],
      deep: true,
      lit: 0.55,
    },
    piers: [0.7, 0.45, 0xb8967a],
    foot: [0.8, 0x9a8c84],
    crown: [1.4, 0.5, 0xc0b0a0],
    roof: slate,
  })

  // The rest of what stands beside the road: floors, brick, trim, window look.
  const looks: Pane[] = [
    { w: 0.48, h: 0.58, sill: 0.22, frame: white, ledge: cream, lit: 0.45 },
    {
      w: 0.92,
      h: 0.42,
      sill: 0.32,
      frame: 0x3a3444,
      bars: [3, 1],
      bar: 0x5a5468,
      lit: 0.45,
    },
    { w: 0.4, h: 0.72, sill: 0.14, frame: 0x4a4250, bars: [1, 3], lit: 0.5 },
  ]
  for (const [id, floors, tall, rgb, trim, look] of [
    [1094, 4, 3.8, 0xa98468, cream, 0],
    [790, 3, 3.9, 0x8f4e40, 0xc4b4a2, 1],
    [895, 5, 3.2, 0x8a5a4a, cream, 0],
    [1128, 4, 3.8, 0x9a7a64, 0xc4b4a2, 2],
    [1185, 4, 3.8, 0x8a4a42, cream, 0],
    [782, 1, 5.2, 0x8a4a40, 0xc4b4a2, 1],
    [859, 4, 3.4, 0x92604e, cream, 0],
    [648, 3, 3.6, 0x9a7a60, cream, 0],
    [869, 4, 3.9, 0xa08464, 0xc4b49c, 2],
    [796, 3, 3.8, 0x8f5444, cream, 0],
    [1314, 5, 3.8, 0x9a8a80, 0xc4b4a2, 1],
    [795, 5, 3.9, 0xa89a90, 0xc4b4a2, 1],
    [491, 4, 3.6, 0x9a7458, cream, 0],
    [651, 4, 3.4, 0x9a8468, cream, 0],
    [1465, 2, 3.6, 0x8a5a4a, cream, 0],
    [1282, 4, 3.4, 0x9a9098, 0xb0a6aa, 1],
  ])
    on(id, {
      first: 0.6,
      floors,
      tall,
      wall: [rgb, rgb + 0x060504],
      bay: look === 1 ? 4.2 : 3.6,
      pane: looks[look],
      foot: [0.5, 0x9a8c84],
      band: look === 2 ? undefined : trim,
      piers: look === 2 ? [0.6, 0.35, trim] : undefined,
      crown: [0.8, 0.45, trim],
      roof: slate,
    })

  // --------------------------------------------------------- Quisling Towers
  {
    const { plan } = on(450, {
      first: 1,
      floors: 6,
      tall: 3.1,
      wall: [0xb09a7c, 0xa89274],
      bay: 3.4,
      pane: {
        w: 0.72,
        h: 0.5,
        sill: 0.28,
        frame: 0xe8dcc4,
        ledge: 0xe8dcc4,
        bars: [3, 2],
        bar: 0x8a4a40,
        lit: 0.55,
      },
      crown: [0.7, 0.4, 0xe8dcc4],
      roof: slate,
    })
    plan.forEach((a, i) => {
      if (i % 2) return
      for (let j = 1; j < 6; j++)
        ring(
          a[0],
          1.2 + j * 3.1,
          a[1],
          2.4,
          2.4,
          0.9,
          0xe8dcc4,
          0xc8bca4,
          14,
          PLAIN,
          0.3,
        )
    })
  }

  // ------------------------------------------ Downtown, south of the Square
  // Each big block on the map is a row of buildings, so it gets one.
  const styles: Omit<Skin, "floors" | "tall">[] = [
    {
      wall: [0x8a4a42, 0x92524a],
      bay: 2.9,
      pane: {
        w: 0.5,
        h: 0.6,
        sill: 0.2,
        frame: cream,
        ledge: cream,
        head: cream,
      },
      crown: [1.1, 0.7, cream],
      band: undefined,
    },
    {
      wall: [0xb0a08a, 0xa89882],
      bay: 3.4,
      pane: {
        w: 0.6,
        h: 0.6,
        sill: 0.2,
        frame: 0x5a4e58,
        bars: [3, 2],
        ledge: 0xd0c0a8,
      },
      crown: [1.3, 0.8, 0xc8b8a0],
      band: 0xc8b8a0,
    },
    {
      wall: [0x6a4a50],
      bay: 2.7,
      pane: { w: 0.52, h: 0.62, sill: 0.18, frame: 0xb8a490, arch: true },
      crown: [1.2, 0.8, 0x9a8478],
    },
    {
      wall: [0x5a6078],
      bay: 2.4,
      pane: {
        w: 0.92,
        h: 0.84,
        sill: 0.08,
        bars: [2, 1],
        bar: 0x8a90a4,
        glass: 0x3f5f7c,
        lit: 0.55,
      },
      crown: [0.6, 0.3, 0xa0a4b4],
    },
    {
      wall: [0xa08064, 0x98785e],
      bay: 3.1,
      pane: { w: 0.44, h: 0.62, sill: 0.2, frame: 0x3a3444, ledge: 0xc8b49c },
      piers: [0.7, 0.35, 0xb49478],
      crown: [1, 0.5, 0xc8b49c],
    },
    {
      wall: [0x7a5a68, 0x826270],
      bay: 3.6,
      pane: { w: 0.7, h: 0.52, sill: 0.26, frame: 0xd0c8d0, bars: [3, 1] },
      band: 0xa898a4,
      crown: [0.7, 0.4, 0xa898a4],
    },
  ]
  for (const id of [988, 996, 1000, 1004]) {
    const plan = of(id)
    if (!plan.length) continue
    stand(plan)
    skin(
      plan.map(([x, z]): P2 => [x, z]),
      {
        // Mostly behind the shops, but a few sides of it look onto a street.
        floors: 2,
        tall: 4,
        wall: [0x7e6660, 0x765f5a],
        bay: 4.6,
        pane: { w: 0.5, h: 0.6, sill: 0.2, frame: 0xc8b8a8, bars: [2, 2] },
        crown: [0.5, 0.25, 0xb8a89a],
        roof: 0x3a3450,
      },
    )
    plan.forEach((a, n) => {
      const b = plan[(n + 1) % plan.length],
        l = hypot(b[0] - a[0], b[1] - a[1])
      if (l < 9) return
      const count = max(1, round(l / 17)),
        nx = (b[1] - a[1]) / l,
        nz = -(b[0] - a[0]) / l
      // street.ts builds the side that faces State Street.
      if (nz > 0.6 && min(a[1], b[1]) < 45 && a[0] < -200 && a[0] > -1075)
        return
      for (let i = 0; i < count; i++) {
        const u = (l * i) / count + 0.15,
          v = (l * (i + 1)) / count - 0.15,
          p = spot(a, b, u),
          q = spot(a, b, v),
          deep = 11,
          s = styles[floor(rand() * styles.length)],
          floors = 2 + floor(rand() * 3.4),
          o = 0.2
        const plot: P2[] = [
          [p[0] - nx * o, p[1] - nz * o],
          [q[0] - nx * o, q[1] - nz * o],
          [q[0] + nx * deep, q[1] + nz * deep],
          [p[0] + nx * deep, p[1] + nz * deep],
        ]
        // And all of the Overture Center.
        if (
          plot.some(
            ([x, z]) => x > -447 && x < -335 && z > stateLine(x) && z < 66,
          )
        )
          continue
        skin(plot, {
          ...s,
          first: 4.3,
          floors,
          tall: 3.5,
          // The ends of a row get windows as well, in case nothing is next door.
          at: (_, w) =>
            w === 0 || (w === 3 && !i) || (w === 1 && i === count - 1)
              ? undefined
              : null,
          piers: undefined,
          roof: slate,
        })
        // The shop at street level: glass, a sign band and an awning.
        const w = v - u
        patch(
          plot[0],
          plot[1],
          0.6,
          w - 0.6,
          0.6,
          3.3,
          pick([0xffdfa8, 0xffc98a, 0xffe9c4, 0x4a6a80]),
          0.1,
          LIGHT,
          0.6,
        )
        for (let t = 0.6; t < w; t += 2.6)
          patch(plot[0], plot[1], t, t + 0.16, 0, 3.4, 0x3a3040, 0.2)
        const c = pick([
          0x8c2f44, 0x2f6a6a, 0x3a4a80, 0x9a6a2a, 0x4a3a50, 0x2f5a44,
        ])
        shelf(plot[0], plot[1], 0.4, w - 0.4, 3.3, 4.1, 0.3, c, 0.3)
        if (rand() < 0.6)
          shelf(plot[0], plot[1], 1, w - 1, 2.9, 3.2, 1.5, c, 0.3)
      }
    })
  }
  k.reset()
}

// The old buildings on the hill and by the lake, each on its own spot.
export function buildOld(k: Kit) {
  const { PLAIN, LIGHT, rand, box, ring, gable, hip, place, height } = k
  const { pick, sign } = tools(k)
  const { patch, skin, rect, units, steps, pane } = clad(k)
  const cream = 0xd9c4a4,
    white = 0xe8dedc,
    slate = 0x3a3450,
    lamp = 0xffdfa8
  // A round tower, one window to a side.
  const drum = (
    x: number,
    z: number,
    r: number,
    n: number,
    s: Omit<Skin, "bay">,
  ) =>
    skin(
      Array.from({ length: n }, (_, i): P2 => {
        const a = -(i / n) * PI * 2
        return [x + cos(a) * r, z + sin(a) * r]
      }),
      { bay: 99, edge: 0, ...s },
    )
  const sand = [0xa88c6c, 0xa08464, 0xb09474],
    sash: Pane = {
      w: 0.46,
      h: 0.62,
      sill: 0.2,
      frame: white,
      ledge: cream,
      bars: [2, 3],
      lit: 0.5,
    }

  // ------------------------------------------------------------ Bascom Hall
  place(-1643, -70)
  for (const q of [-1, 1]) {
    const body = rect(-10, 10, min(q * 14, q * 38), max(q * 14, q * 38)),
      end = rect(-10.5, 13.5, min(q * 37.5, q * 52.5), max(q * 37.5, q * 52.5))
    for (const plan of [body, end])
      skin(plan, {
        low: -8,
        first: -0.4,
        floors: 4,
        tall: 3.85,
        wall: sand,
        bay: 3.5,
        pane: sash,
        at: (f) =>
          f === 1 ? { head: cream } : f === 3 ? { h: 0.5 } : undefined,
        corner: plan === end ? 0xc4a886 : undefined,
        foot: [0.2, 0x98805f],
        roof: slate,
      })
  }
  skin(rect(-10.5, 14.5, -15, 15), {
    low: -8,
    first: -0.6,
    floors: 4,
    tall: 4.5,
    wall: sand,
    bay: 4.2,
    pane: sash,
    corner: 0xc4a886,
    roof: null,
  })

  // --------------------------------------------------- North and South Hall
  for (const [x, z, north] of [
    [-1526, -112, 1],
    [-1547, -12, 0],
  ]) {
    place(x, z)
    const rough = [0x9a7f62, 0x927659, 0xa2876a, 0x967b5e],
      plan = rect(-7, 7, -18, 18)
    skin(plan, {
      low: -4,
      first: 0.4,
      floors: 4,
      tall: 3.55,
      wall: rough,
      bay: 4.4,
      pane: {
        w: 0.28,
        h: 0.62,
        sill: 0.18,
        frame: white,
        ledge: 0xc4ac8c,
        head: 0xc4ac8c,
        bars: [2, 4],
        lit: 0.5,
      },
      foot: [0.3, 0x86705a],
      corner: 0xb89c7c,
      roof: null,
    })
    // Blocks laid rough, and ivy up North Hall.
    plan.forEach((a, i) => {
      const b = plan[(i + 1) % 4],
        l = i % 2 ? 36 : 14
      for (let n = 0; n < l * 2.4; n++) {
        const u = rand() * (l - 1.6),
          y = -1 + rand() * 14.6
        patch(
          a,
          b,
          u,
          u + 0.8 + rand() * 0.9,
          y,
          y + 0.5,
          pick([0x857055, 0xae9474, 0x8f7a5e]),
          0.03,
        )
      }
      if (north)
        for (let v = 0; v < l / 2.6; v++) {
          const at = rand() * l,
            wide = 1 + rand() * 1.8,
            tall = 3 + rand() * 11
          for (let y = -2; y < tall; y += 0.55) {
            const w = wide * (1 - (y / tall) * 0.6) + rand() * 0.7
            patch(
              a,
              b,
              max(0, at - w),
              min(l, at + w * (0.6 + rand() * 0.4)),
              y,
              y + 0.6,
              pick([0x3f6e46, 0x47774a, 0x35603e, 0x3f6e46, 0x9a4a3a]),
              0.05 + rand() * 0.02,
              PLAIN,
              0.4,
            )
          }
        }
      const m = l / 2
      if (i === 1 || i === 3) {
        patch(a, b, m - 1.1, m + 1.1, 0.3, 3.7, white, 0.24)
        patch(a, b, m - 0.75, m + 0.75, 0.3, 2.7, 0x6a2f36, 0.28)
        patch(a, b, m - 0.75, m + 0.75, 2.85, 3.4, lamp, 0.28, LIGHT, 0.9)
      }
    })
    box(0, 14.1, 0, 14.5, 0.7, 36.5, 0xb88a80, slate)
    sign(
      north ? "NORTH HALL" : "SOUTH HALL",
      7.32,
      14.2,
      0,
      0.11,
      0x4a3438,
      [0, -1],
      PLAIN,
      0.1,
    )
  }

  // ------------------------------------------------------------- Music Hall
  place(-1392, 14)
  {
    const trim = 0x9a4a3c
    skin(rect(-11, 11, -19, 19), {
      low: -3,
      first: 0,
      floors: 1,
      tall: 8,
      wall: [0xa88a68],
      bay: 5.4,
      pane: {
        w: 0.44,
        h: 0.5,
        sill: 0.16,
        frame: trim,
        arch: true,
        bars: [2, 4],
        lit: 0.8,
        glass: 0x54486a,
      },
      bare: (w) => w === 0,
      piers: [0.9, 0.7, 0xb89a78],
      foot: [0.4, 0x8a745c],
      crown: [0.4, 0.5, trim],
      roof: null,
    })
    gable(0, 8, 0, 25, 15, 39, 0x3f3a54, false, 0xa88a68, 0.25)
    gable(0, 7, 8, 32, 11, 13, 0x3f3a54, true, 0xa88a68, 0.25)
    // The great north window and the door under it.
    pane([3.4, -19.1], [-10.4, -19.1], 6.6, 4.6, 6, 7, {
      frame: trim,
      arch: true,
      bars: [5, 4],
      bar: 0x5a3a40,
      lit: 1,
    })
    pane([3.4, -19.1], [-10.4, -19.1], 6.6, 0, 3, 3, {
      frame: trim,
      bars: [2, 1],
      lit: 0,
      glass: 0x5a2f34,
    })
    for (const s of [-1, 1])
      pane(
        s > 0 ? [16.05, 14] : [-16.05, 2],
        s > 0 ? [16.05, 2] : [-16.05, 14],
        6,
        2,
        4,
        5.4,
        { frame: trim, arch: true, bars: [3, 4], lit: 1 },
      )
    // The clock tower.
    const T = rect(4, 12, -25, -17)
    skin(T, {
      low: -3,
      first: 0,
      floors: 3,
      tall: 6,
      wall: [0xa88a68, 0xb09270],
      bay: 6,
      pane: {
        w: 0.22,
        h: 0.55,
        sill: 0.2,
        frame: trim,
        arch: true,
        bars: [1, 3],
      },
      corner: 0xc0a280,
      band: trim,
      roof: null,
    })
    skin(T, {
      low: 18,
      first: 18,
      floors: 1,
      tall: 8,
      wall: [0xb09270],
      bay: 8,
      at: () => null,
      corner: 0xc0a280,
      crown: [0.8, 0.7, 0xc8aa88],
      roof: null,
    })
    T.forEach((a, i) => {
      const b = T[(i + 1) % 4]
      // A white face, stepped round, with its hands at ten to two.
      for (const [w, h] of [
        [2.9, 1.2],
        [2.4, 2],
        [2, 2.4],
        [1.2, 2.9],
      ])
        patch(a, b, 4 - w, 4 + w, 21.9 - h, 21.9 + h, trim, 0.1)
      for (const [w, h] of [
        [2.5, 0.9],
        [2.1, 1.7],
        [1.7, 2.1],
        [0.9, 2.5],
      ])
        patch(
          a,
          b,
          4 - w,
          4 + w,
          21.9 - h,
          21.9 + h,
          0xfff4dc,
          0.14,
          LIGHT,
          0.95,
        )
      patch(a, b, 3.9, 4.1, 21.9, 23.8, 0x2a2434, 0.2)
      patch(a, b, 2.8, 4.1, 21.9, 22.12, 0x2a2434, 0.2)
      for (const [u, v] of [
        [0, 2.1],
        [2.1, 0],
        [0, -2.1],
        [-2.1, 0],
      ])
        patch(a, b, 3.86 + u, 4.14 + u, 21.76 + v, 22.04 + v, 0x2a2434, 0.18)
    })
    hip(8, 26.6, -21, 9.6, 13, 9.6, 0x3f3a54, 0.25)
    for (const x of [4.4, 11.6])
      for (const z of [-24.6, -17.4]) hip(x, 26.6, z, 1.6, 3.4, 1.6, 0xb09270)
    box(8, 39, -21, 0.3, 3.4, 0.3, 0xe0a848)
  }

  // ----------------------------------------------------------- Science Hall
  place(-1382, -128)
  {
    const red = [0x9a4038, 0xa2483e, 0x943a34],
      stone = 0xa39a98,
      look: Pane = {
        w: 0.5,
        h: 0.62,
        sill: 0.18,
        frame: white,
        ledge: stone,
        bars: [2, 2],
        lit: 0.5,
      },
      round_: Pane = { ...look, arch: true, h: 0.52 },
      roof = 0x54546c
    skin(rect(1.5, 18.5, -30, 30), {
      low: -3,
      first: 0,
      floors: 4,
      tall: 5,
      wall: red,
      bay: 3.7,
      pane: look,
      at: (f) => (f === 2 ? round_ : undefined),
      foot: [1.4, stone],
      band: 0xb8685a,
      crown: [0.8, 0.6, 0xb8685a],
      roof: null,
    })
    hip(10, 20.6, 0, 19, 8, 62, roof, 0.25)
    for (const q of [-1, 1]) {
      skin(rect(-24, 4, q * 23 - 7.5, q * 23 + 7.5), {
        low: -3,
        first: 0,
        floors: 4,
        tall: 4.75,
        wall: red,
        bay: 3.5,
        pane: look,
        foot: [1.4, stone],
        band: 0xb8685a,
        crown: [0.7, 0.6, 0xb8685a],
        roof: null,
      })
      hip(-10, 19.5, q * 23, 30, 7, 17, roof, 0.25)
      // The end pavilions step forward under steep pyramids.
      skin(rect(14, 21, q * 23.5 - 5, q * 23.5 + 5), {
        low: -3,
        first: 0,
        floors: 5,
        tall: 4.6,
        wall: red,
        bay: 3.1,
        pane: look,
        at: (f) => (f === 4 ? round_ : undefined),
        foot: [1.4, stone],
        band: 0xb8685a,
        crown: [0.6, 0.5, stone],
        roof: null,
      })
      hip(17.5, 23.6, q * 23.5, 8.4, 9, 11.4, roof, 0.25)
      drum(18, q * 30, 3.4, 10, {
        low: -3,
        first: 0,
        floors: 5,
        tall: 4.6,
        wall: red,
        pane: { ...look, w: 0.5 },
        foot: [1.4, stone],
        band: 0xb8685a,
        roof: null,
      })
      ring(18, 23, q * 30, 4.2, 0.1, 9, roof, 0, 10, PLAIN, 0.25)
      for (const z of [q * 9, q * 13.4]) {
        box(17, 20.8, z, 3, 3, 2.4, 0xb8685a)
        box(18.6, 21.2, z, 0.2, 1.9, 1.5, lamp, lamp, LIGHT, 0.75)
        gable(17, 23.8, z, 3.4, 1.8, 3, roof, true, 0xb8685a, 0.25)
      }
    }
    // The middle tower: triple windows, two slate-capped turrets, a stone arch.
    const mid = rect(13, 24, -5.6, 5.6)
    skin(mid, {
      low: -3,
      first: 0,
      floors: 6,
      tall: 4.8,
      wall: red,
      bay: 3.4,
      pane: look,
      at: (f, w) =>
        f === 0 && w === 3 ? null : f === 2 || f === 5 ? round_ : undefined,
      foot: [1.4, stone],
      band: 0xb8685a,
      roof: null,
    })
    gable(18.5, 28.8, 0, 11.6, 9, 11.8, roof, true, red[0], 0.25)
    pane([24.06, 3], [24.06, -3], 3, 30, 2, 3, { ...round_ })
    for (const s of [-1, 1]) {
      drum(23.6, s * 5.4, 1.7, 8, {
        low: 12,
        first: 13,
        floors: 4,
        tall: 4.6,
        wall: red,
        pane: { ...look, w: 0.4 },
        band: 0xb8685a,
        roof: null,
      })
      ring(23.6, 31.2, s * 5.4, 2.3, 0.1, 7, roof, 0, 8, PLAIN, 0.3)
    }
    for (const [w, y, h] of [
      [5, -1, 5.4],
      [4.4, 4.4, 1.4],
      [3.4, 5.8, 1],
    ])
      box(24.6, y, 0, 1.6, h, w * 2, stone, 0xb8b0ac)
    for (const [w, y, h] of [
      [2.4, -1, 4],
      [2, 3, 0.8],
      [1.3, 3.8, 0.7],
    ])
      box(25.1, y, 0, 0.8, h, w * 2, 0x2f2638, 0x2f2638)
    box(25.55, -0.2, 0, 0.1, 2.8, 2.6, lamp, lamp, LIGHT, 0.7)
    sign("SCIENCE HALL", 25.45, 5.5, 0, 0.19, 0x3a2f3a, [0, -1], PLAIN, 0.1)
    steps(30.4, 0, 9, 9, -1, 0, -1.6)
  }

  // --------------------------------------------------------------- Van Hise
  place(-1849, -100, 0.06)
  {
    const frame = 0xb8a48c
    skin(rect(-27, 27, -11, 11), {
      low: -5,
      first: 0,
      floors: 1,
      tall: 4.6,
      wall: [0x3a3448],
      bay: 3,
      pane: { w: 0.9, h: 0.8, sill: 0.08, lit: 0.8, bars: [1, 1] },
      roof: null,
    })
    for (let i = 0; i < 9; i++)
      for (const z of [-12, 12]) box(-28 + i * 7, -4, z, 1.4, 8.8, 1.4, frame)
    k.quad(
      [-29, 4.6, -12.5],
      [29, 4.6, -12.5],
      [29, 4.6, 12.5],
      [-29, 4.6, 12.5],
      0x5a5064,
    )
    const top = skin(rect(-29, 29, -12.5, 12.5), {
      low: 4.6,
      first: 4.8,
      floors: 17,
      tall: 3.86,
      wall: [frame],
      bay: 2.9,
      edge: 2.6,
      pane: {
        w: 0.62,
        h: 0.6,
        sill: 0.2,
        bars: [1, 1],
        glass: 0x2a2c44,
        lit: 0.34,
        frame: 0x8a7664,
      },
      piers: [0.4, 0.4, 0xc4b098],
      crown: [2.2, 0.5, 0xc4b098],
      roof: slate,
    })
    skin(rect(-17, 17, -7.5, 7.5), {
      low: top,
      first: top,
      floors: 1,
      tall: 5.6,
      wall: [0x9a8874],
      bay: 4,
      at: () => null,
      roof: slate,
    })
    units(0, 0, top + 5.6, 24, 9, 4)
    skin(rect(29, 47, -8, 10), {
      low: -5,
      first: 0,
      floors: 2,
      tall: 4,
      wall: [0x9a5f4c],
      bay: 3,
      pane: { w: 0.24, h: 0.7, sill: 0.14, bars: [1, 1], lit: 0.5 },
      crown: [0.6, 0.4, 0xb8a48c],
      roof: slate,
    })
  }

  // ------------------------------------------------------------ The Red Gym
  // It stands a little east of its real spot to leave Alumni Park open.
  place(-1148, -177)
  {
    const red = [0x9c4238, 0xa44a40, 0x943c34],
      trim = 0xb86a5a,
      look: Pane = {
        w: 0.44,
        h: 0.6,
        sill: 0.2,
        frame: 0xd8c4b0,
        ledge: 0xc4a890,
        bars: [2, 3],
        lit: 0.55,
      }
    skin(rect(-15, 15, -27, 17), {
      low: -3,
      first: 0,
      floors: 3,
      tall: 4.3,
      wall: red,
      bay: 4.4,
      pane: look,
      at: (f) => (f === 1 ? { arch: true, h: 0.56, w: 0.56 } : undefined),
      foot: [0.8, 0x8a7a78],
      band: trim,
      piers: [1, 0.4, 0x8c3a34],
      crown: [0.5, 0.5, trim],
      roof: null,
    })
    gable(0, 13, -5, 31, 8, 45, 0x4a4460, false, red[0], 0.25)
    skin(rect(-16, 16, 16, 28), {
      low: -3,
      first: 0,
      floors: 4,
      tall: 4.25,
      wall: red,
      bay: 4,
      pane: look,
      at: (f, w) =>
        f === 0 && w === 2
          ? null
          : f === 3
            ? { arch: true, h: 0.5 }
            : undefined,
      foot: [0.8, 0x8a7a78],
      band: trim,
      roof: slate,
    })
    // Battlements all round, the big round arch, and the four towers.
    for (let i = 0; i < 13; i++)
      for (const z of [16.4, 27.8])
        box(-15 + i * 2.5, 17, z, 1.4, 1.3, 0.7, trim)
    for (let i = 0; i < 5; i++)
      for (const x of [-15.8, 15.8])
        box(x, 17, 17 + i * 2.4, 0.7, 1.3, 1.4, trim)
    for (const [r, c, o] of [
      [4.6, 0xc4a890, 28.1],
      [3.4, 0x3a2830, 28.25],
    ])
      for (const [w, h] of [
        [1, 0.55],
        [0.84, 0.8],
        [0.56, 1],
      ])
        patch(
          [-16, o],
          [16, o],
          16 - r * w,
          16 + r * w,
          0,
          2.4 + r * h,
          c,
          0,
          PLAIN,
          0.2,
        )
    patch([-16, 28.4], [16, 28.4], 14, 18, 0, 3, 0x8c5a3c)
    patch([-16, 28.4], [16, 28.4], 13.6, 18.4, 3.3, 4.6, lamp, 0, LIGHT, 0.85)
    box(0, 8.2, 28.3, 13.6, 1.1, 0.4, 0xb86a5a)
    sign("ARMORY GYMNASIUM", 0, 8.4, 28.56, 0.13, 0xf4e0c8, [1, 0], PLAIN, 0.4)
    for (const x of [-16, 16])
      for (const z of [-27, 27]) {
        const tall = z > 0 ? 6 : 4,
          top = drum(x, z, 4.4, 12, {
            low: -3,
            first: 0,
            floors: tall,
            tall: 4.25,
            wall: red,
            pane: { ...look, w: 0.4 },
            at: (f) => (f === tall - 1 ? { arch: true, h: 0.46 } : undefined),
            foot: [0.8, 0x8a7a78],
            band: trim,
            roof: 0x4a4460,
          })
        ring(x, top - 0.6, z, 4.6, 5.2, 1.1, trim, 0, 12)
        ring(x, top + 0.5, z, 5.2, 5.2, 0.7, trim, 0x4a4460, 12)
        for (let i = 0; i < 10; i++)
          box(
            x + 4.8 * cos((i / 10) * PI * 2),
            top + 1.1,
            z + 4.8 * sin((i / 10) * PI * 2),
            1.3,
            1.4,
            1.3,
            trim,
          )
      }
  }

  // -------------------------------------------------------- The Pyle Center
  place(-1106, -170)
  {
    const buff = [0xb0946e, 0xa88c66],
      band = 0xa8a0a4,
      glass: Pane = {
        w: 0.95,
        h: 0.92,
        sill: 0.04,
        bars: [2, 2],
        bar: white,
        frame: white,
        glass: 0x4a7490,
        lit: 0.6,
      }
    // The tall blocky end on Lake Street, buff brick with bands of grey stone.
    const east = skin(rect(6, 22, -30, 27), {
      low: -3,
      first: 0,
      floors: 4,
      tall: 3.7,
      wall: buff,
      bay: 6.4,
      pane: {
        w: 0.52,
        h: 0.52,
        sill: 0.26,
        frame: 0x4a4454,
        bars: [3, 2],
        ledge: band,
        lit: 0.55,
      },
      bare: (w, i, f) => w === 2 && f < 3 && i !== 1,
      band,
      foot: [1.1, band],
      crown: [0.9, 0.5, band],
      roof: slate,
    })
    units(14, -4, east, 10, 36, 6)
    skin(rect(-22, 6, -30, 14), {
      low: -3,
      first: 0,
      floors: 3,
      tall: 3.9,
      wall: buff,
      bay: 4.2,
      pane: {
        w: 0.6,
        h: 0.56,
        sill: 0.24,
        frame: 0x4a4454,
        bars: [3, 2],
        ledge: band,
        lit: 0.55,
      },
      band,
      foot: [1.1, band],
      crown: [0.7, 0.4, band],
      roof: slate,
    })
    // Three floors of glass over the way in, then the low glass wing.
    skin(rect(-8, 6, 13, 25), {
      low: -3,
      first: 0,
      floors: 3,
      tall: 4,
      wall: [0x54607a],
      bay: 2.3,
      pane: glass,
      piers: [0.24, 0.2, white],
      crown: [0.9, 0.5, band],
      roof: slate,
    })
    skin(rect(-22, -8, 13, 24), {
      low: -3,
      first: 0,
      floors: 1,
      tall: 4.6,
      wall: [0x54607a],
      bay: 2.3,
      pane: glass,
      foot: [1, band],
      crown: [0.7, 0.9, band],
      roof: slate,
    })
    // A shallow arch of pale concrete with the name across it.
    for (const s of [-1, 1])
      box(-1 + s * 6.4, -2, 28.4, 1.6, 6.2, 1.8, buff[0], band)
    for (let i = 0; i < 12; i++) {
      const t = ((i + 0.5) / 12) * 2 - 1
      box(
        -1 + t * 7.4,
        4 + 1.1 * (1 - t * t),
        27.6,
        1.26,
        1.7 - 0.5 * (1 - t * t),
        5.4,
        0xd8c8ac,
        0xc8bca4,
        PLAIN,
        0.4,
      )
    }
    sign("THE PYLE CENTER", -1, 5.15, 30.42, 0.17, 0x3a3040, [1, 0], PLAIN, 0.1)
    for (let i = 0; i < 6; i++)
      box(
        -1,
        -3,
        32.6 - i * 0.5,
        13,
        1.8 + i * 0.22,
        0.52,
        i % 2 ? 0xa89a9a : 0x9a8c90,
        0xb9aebf,
      )
    for (let i = 0; i < 4; i++)
      box(-4 + i * 2, 0, 25.4, 1.6, 2.8, 0.14, lamp, lamp, LIGHT, 0.75)
    box(-16, -2, 29, 8, 3.4, 0.6, 0x2a2434, 0x2a2434)
    box(-16, 1.4, 29, 8, 0.4, 0.7, 0xb8283a)
    sign("PYLE CENTER", -16, 0, 29.4, 0.16, 0xf4e8d8, [1, 0], PLAIN, 0.5)
  }

  // -------------------------------------------------------- The Round House
  place(-1003, -152, 0, height(-1003, -152) + 0.3)
  drum(0, 0, 14.4, 28, {
    low: -3,
    first: 0,
    floors: 8,
    tall: 3,
    wall: [0x96705c, 0x8e6856],
    pane: {
      w: 0.62,
      h: 0.56,
      sill: 0.24,
      frame: 0xc4b4a4,
      bars: [2, 1],
      lit: 0.5,
    },
    band: 0xb8a490,
    crown: [0.8, 0.5, 0xb8a490],
    roof: slate,
  })
  units(0, 0, 24, 12, 12, 4)
  skin(rect(12, 21, -7, 15), {
    low: -3,
    first: 0,
    floors: 3,
    tall: 3.6,
    wall: [0x96705c],
    bay: 3.4,
    pane: {
      w: 0.62,
      h: 0.56,
      sill: 0.24,
      frame: 0xc4b4a4,
      bars: [2, 1],
      lit: 0.5,
    },
    band: 0xb8a490,
    crown: [0.6, 0.4, 0xb8a490],
    roof: slate,
  })
  k.reset()
}
