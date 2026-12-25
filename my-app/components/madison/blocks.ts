// Every building nobody modelled by hand. Each one starts as its real outline
// and a height, and a small set of rules splits it up the way buildings are put
// together: a base, a body and a cap, then bays, balconies, a roof and whatever
// lives on the roof.
import { rooftop } from "./rooftop"
import type { Kit } from "./avenue"
import { across, PANE, STOREY, storeys } from "./panes"
type V = [number, number, number]
type P2 = [number, number]
const { hypot, min, max, floor, round, atan2, cos, sin } = Math

// How a wall is drawn. The shader reads this off the texture coordinates: every
// style starts another two hundred and fifty-six windows along.
export const SKIN = {
  brick: 1,
  office: 2,
  glass: 3,
  boards: 4,
  ramp: 5,
  stone: 6,
  panel: 7,
  concrete: 8,
  shop: 9,
  balcony: 10,
  greenhouse: 11,
} as const
export const SPAN = PANE * 256

// What the map file says about a wall, in the same order as the script.
const RED = [0x7a3f3c, 0x6b3a3a, 0x823f3a, 0x643638, 0x70443c],
  TAN = [0x9a7a62, 0x8a6c58, 0xa28066, 0x94755e],
  LIME = [0xa8988a, 0x9c8f88, 0xb0a08c, 0xa49684],
  GREY = [0x8a8490, 0x7c7684, 0x968e96],
  BLUE = [0x3e5468, 0x44607a, 0x3a4c60],
  METAL = [0x5a5a6a, 0x8c8c98, 0x44425a, 0x6e6a78],
  WOOD = [
    0xa8a2aa, 0x7f8c98, 0x6f9a8e, 0xa08a5c, 0x6a5a74, 0x9c6a5c, 0xb0a8a4,
    0x5c7482, 0x8c5048, 0x9aa8b8, 0xb8ae96, 0x4f7480,
  ],
  DARK = [0x4a2c34, 0x51382f, 0x54433b, 0x5c3a34]
const walls = [RED, TAN, LIME, GREY, BLUE, METAL, WOOD, DARK],
  skins = [
    SKIN.brick,
    SKIN.brick,
    SKIN.stone,
    SKIN.concrete,
    SKIN.glass,
    SKIN.panel,
    SKIN.boards,
    SKIN.brick,
  ]
const SHINGLE = [0x3c3444, 0x4a3a3c, 0x40382f, 0x34323c, 0x54443e],
  DECK = [0x4a4456, 0x565062, 0x403c4c, 0x5c5660],
  CARS = [0x8c2f3a, 0x35507a, 0xc8c4cc, 0x2c2a38, 0x7a7a86, 0x4a6a54],
  LAMP = 0xffdaab

export type Block = {
  // Corners in order, with the outside to the left.
  plan: P2[]
  // Metres tall, and the most it may stand above sea level here.
  tall: number
  law: number
  wall: number
  // 1 parking, 2 flats, 3 church, 4 barn, 5 greenhouse, 6 offices, 7 dorm.
  kind: number
  house: boolean
  color?: number
  // Whether anybody gets close enough to see the small things.
  close: boolean
  // Shops along the ground floor.
  shops: boolean
}
type Face = (
  pts: V[],
  rgb: number,
  kind: number,
  glow: number,
  coords: number[],
  seed: number,
) => void

export const areaOf = (p: P2[]) => {
  let a = 0
  p.forEach(([x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    a += x * v - u * z
  })
  return a / 2
}
export const within = (p: P2[], x: number, z: number) => {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
// The outline moved in by d metres, or null when it would tangle.
export function inset(p: P2[], d: number): P2[] | null {
  const n = p.length,
    out: P2[] = []
  for (let i = 0; i < n; i++) {
    const [ax, az] = p[(i + n - 1) % n],
      [bx, bz] = p[i],
      [cx, cz] = p[(i + 1) % n],
      l = hypot(bx - ax, bz - az),
      m = hypot(cx - bx, cz - bz)
    if (l < 0.5 || m < 0.5) return null
    // Inward normals of the walls either side.
    const nx = -(bz - az) / l,
      nz = (bx - ax) / l,
      ox = -(cz - bz) / m,
      oz = (cx - bx) / m,
      k = 1 + nx * ox + nz * oz
    if (k < 0.3) return null
    out.push([bx + ((nx + ox) * d) / k, bz + ((nz + oz) * d) / k])
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    if (
      (out[j][0] - out[i][0]) * (p[j][0] - p[i][0]) +
        (out[j][1] - out[i][1]) * (p[j][1] - p[i][1]) <
      1
    )
      return null
  }
  return areaOf(out) > 12 ? out : null
}
// The tightest box around it that lines up with its longest wall.
export function boxOf(p: P2[]) {
  let best = 0,
    turn = 0
  p.forEach(([x, z], i) => {
    const [u, v] = p[(i + 1) % p.length],
      l = hypot(u - x, v - z)
    if (l > best) {
      best = l
      turn = atan2(v - z, u - x)
    }
  })
  const c = cos(turn),
    s = sin(turn),
    a = p.map(([x, z]) => x * c + z * s),
    b = p.map(([x, z]) => z * c - x * s),
    a0 = min(...a),
    a1 = max(...a),
    b0 = min(...b),
    b1 = max(...b),
    u = (a0 + a1) / 2,
    v = (b0 + b1) / 2
  return {
    turn,
    x: u * c - v * s,
    z: v * c + u * s,
    w: a1 - a0,
    d: b1 - b0,
  }
}

// Where cars park on the roof, for anyone who would put something else there.
export const ramps: P2[][] = []
export function blocks(
  k: Kit,
  face: Face,
  cap: (plan: P2[], y: number, rgb: number) => void,
  road: (x: number, z: number) => boolean,
) {
  const { PLAIN, WINDOWS, LIGHT, LIFT, rand, box, quad, height } = k,
    furnish = rooftop(k, within)
  const pick = (a: number[]) => a[floor(rand() * a.length)]
  const shade = (c: number, f: number) =>
    (min(255, ((c >> 16) & 255) * f) << 16) |
    (min(255, ((c >> 8) & 255) * f) << 8) |
    min(255, (c & 255) * f)

  // One wall from corner to corner, painted with whole windows.
  function side(
    [ax, az]: P2,
    [bx, bz]: P2,
    y0: number,
    y1: number,
    rgb: number,
    skin: number,
    seed: number,
    out = 0,
    lift = 0,
  ) {
    const l = hypot(bx - ax, bz - az)
    if (l < 0.05 || y1 - y0 < 0.05) return
    const nx = ((bz - az) / l) * out,
      nz = (-(bx - ax) / l) * out,
      u = skin * SPAN,
      w = across(l),
      h = storeys(y1 - y0 - lift)
    face(
      [
        [bx + nx, y0 * LIFT, bz + nz],
        [ax + nx, y0 * LIFT, az + nz],
        [ax + nx, y1 * LIFT, az + nz],
        [bx + nx, y1 * LIFT, bz + nz],
      ],
      rgb,
      WINDOWS,
      0,
      [u + w, -lift, u, -lift, u, h, u + w, h],
      seed,
    )
  }
  // A plain band around the outline, standing out a little.
  function band(p: P2[], y: number, h: number, out: number, rgb: number) {
    const n = p.length
    const grown = out ? (inset(p, -out) ?? p) : p
    for (let i = 0; i < n; i++) {
      const [ax, az] = grown[i],
        [bx, bz] = grown[(i + 1) % n],
        [cx, cz] = p[i],
        [dx, dz] = p[(i + 1) % n]
      quad([bx, y, bz], [ax, y, az], [ax, y + h, az], [bx, y + h, bz], rgb)
      if (out)
        quad(
          [bx, y + h, bz],
          [ax, y + h, az],
          [cx, y + h, cz],
          [dx, y + h, dz],
          shade(rgb, 1.08),
        )
    }
  }
  const flat = (p: P2[], y: number, rgb: number) => cap(p, y, rgb)

  // A pitched roof over a box, with eaves.
  function pitched(
    b: ReturnType<typeof boxOf>,
    y: number,
    rise: number,
    rgb: number,
    end: number,
    hipped: boolean,
    over = 0.45,
    laps = false,
  ) {
    const long = b.w >= b.d
    k.place(b.x, b.z, b.turn, 0)
    if (hipped) k.hip(0, y, 0, b.w + over * 2, rise, b.d + over * 2, rgb, 0)
    else
      k.gable(
        0,
        y,
        0,
        b.w + (long ? over * 1.4 : over * 2),
        rise,
        b.d + (long ? over * 2 : over * 1.4),
        rgb,
        long,
        end,
        0,
        0,
        // Siding carries on up to the peak.
        laps ? 244 / 239 : 0,
      )
    // The underside, so the eaves have some depth from the street.
    const w = b.w / 2 + over,
      d = b.d / 2 + over
    quad([-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d], shade(rgb, 0.7))
    k.reset()
  }

  // Which wall faces the street, for the porch and the front door.
  function front(p: P2[]) {
    let best = -1,
      near = 1e9
    p.forEach(([x, z], i) => {
      const [u, v] = p[(i + 1) % p.length],
        l = hypot(u - x, v - z)
      if (l < 3.4) return
      const nx = (v - z) / l,
        nz = -(u - x) / l
      for (let r = 3; r < 34; r += 3)
        if (road((x + u) / 2 + nx * r, (z + v) / 2 + nz * r)) {
          if (r < near) {
            near = r
            best = i
          }
          break
        }
    })
    return best
  }

  // No underside and no dice.
  function lump(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    top = shade(c, 1.1),
    kind = PLAIN,
    glow = 0,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h
    quad([l, t, f], [r, t, f], [r, t, b], [l, t, b], top, kind, glow)
    quad([l, y, f], [r, y, f], [r, t, f], [l, t, f], c, kind, glow)
    quad([r, y, b], [l, y, b], [l, t, b], [r, t, b], c, kind, glow)
    quad([r, y, f], [r, y, b], [r, t, b], [r, t, f], c, kind, glow)
    quad([l, y, b], [l, y, f], [l, t, f], [l, t, b], c, kind, glow)
  }
  // The trim on a house: corner boards, a stone foot, a board under the eaves,
  // a downspout, windows in the attic, dormers and a bay.
  function dress(
    b: Block,
    base: number,
    floor0: number,
    rgb: number,
    roof: number,
    seed: number,
    o: ReturnType<typeof boxOf> | null,
    rise: number,
    hipped: boolean,
    f: number,
  ) {
    const p = b.plan,
      n = p.length,
      top = floor0 + b.tall,
      paint = chance(seed, 3) < 0.55 ? 0xf0eaf0 : shade(rgb, 1.35),
      wood = skins[b.wall] === SKIN.boards,
      GLASS = 0x26304a
    // Glass set in a frame, on whatever faces local -z at z.
    const pane = (
      u: number,
      y: number,
      z: number,
      w: number,
      h: number,
      warm: boolean,
    ) => {
      const go = (
        g: number,
        out: number,
        c: number,
        kind = PLAIN,
        glow = 0,
        mark = 0,
      ) =>
        quad(
          [u + w / 2 + g, y - g, z - out],
          [u - w / 2 - g, y - g, z - out],
          [u - w / 2 - g, y + h + g, z - out],
          [u + w / 2 + g, y + h + g, z - out],
          c,
          kind,
          glow,
          0,
          0,
          mark,
        )
      go(0.12, 0.03, paint)
      if (warm) go(0, 0.05, LAMP, LIGHT, 0.75)
      else go(0, 0.05, GLASS, PLAIN, 0, 247.5 / 239)
    }
    let bay = -1
    for (let i = 0; i < n; i++) {
      const [ax, az] = p[i],
        [bx, bz] = p[(i + 1) % n],
        l = hypot(bx - ax, bz - az)
      if (l < 1.2) continue
      k.place(ax, az, atan2(bz - az, bx - ax), 0)
      const strip = (
        x0: number,
        x1: number,
        y0: number,
        y1: number,
        out: number,
        c: number,
      ) =>
        quad([x1, y0, -out], [x0, y0, -out], [x0, y1, -out], [x1, y1, -out], c)
      strip(-0.04, l + 0.04, base, floor0 + 0.32, 0.05, 0x8a8078)
      strip(0, l, top - 0.34, top, 0.05, paint)
      if (wood) {
        strip(-0.03, 0.2, floor0 + 0.32, top, 0.04, paint)
        strip(l - 0.2, l + 0.03, floor0 + 0.32, top, 0.04, paint)
      }
      if (i === f) strip(l - 0.44, l - 0.3, floor0, top, 0.12, paint)
      else if (bay < 0 && l > 7.5 && chance(seed, 20 + i) < 0.3) {
        bay = i
        // The bay goes up one floor or two, with a little roof of its own.
        const u = l * (0.3 + chance(seed, 40) * 0.4),
          h = b.tall > 5.4 && chance(seed, 41) < 0.5 ? 5.3 : 2.75
        lump(u, base, -0.45, 2.5, floor0 + 0.5 - base, 0.9, 0x8a8078)
        lump(u, floor0 + 0.5, -0.45, 2.4, h, 0.9, shade(rgb, 1.06))
        k.hip(u, floor0 + 0.5 + h, -0.45, 2.8, 0.6, 1.3, roof)
        for (let y = floor0 + 1.2; y < floor0 + h; y += 2.7)
          for (const q of [-0.58, 0.58])
            pane(u + q, y, -0.9, 0.8, 1.5, chance(seed, y * 7 + q) < 0.3)
      }
    }
    k.reset()
    if (!o || hipped || rise < 2.1) return
    // Up in the roof. Local x runs along the ridge from here on.
    const long = o.w >= o.d,
      L = long ? o.w : o.d,
      D = long ? o.d : o.w,
      turn = o.turn + (long ? 0 : Math.PI / 2),
      over = 0.45,
      run = D / 2 + over
    for (const e of [0, 1]) {
      // Each gable end: a window, and a vent over it if there is the height.
      k.place(
        o.x + cos(turn + e * Math.PI) * (L / 2 + over * 0.7),
        o.z + sin(turn + e * Math.PI) * (L / 2 + over * 0.7),
        turn + e * Math.PI + Math.PI / 2,
        0,
      )
      const w = min(1.1, D * 0.16)
      pane(
        0,
        top + rise * 0.16,
        -0.02,
        w,
        rise * 0.34,
        chance(seed, 50 + e) < 0.4,
      )
      if (rise > 3.2)
        quad(
          [0.2, top + rise * 0.68, -0.05],
          [-0.2, top + rise * 0.68, -0.05],
          [-0.2, top + rise * 0.8, -0.05],
          [0.2, top + rise * 0.8, -0.05],
          shade(rgb, 0.62),
        )
    }
    const many =
      L > 9 && rise > 2.9 && chance(seed, 60) < 0.34 ? (L > 13 ? 2 : 1) : 0
    for (const e of [0, 1])
      for (let i = 0; i < many; i++) {
        k.place(o.x, o.z, turn + e * Math.PI, 0)
        const u = many === 1 ? 0 : (i - 0.5) * L * 0.44,
          z = -(D / 2 - 0.7),
          at = (h: number) => -run + (h / rise) * run,
          y0 = top + ((run + z) / run) * rise,
          h = min(1.35, top + rise - 0.9 - y0),
          back = min(-0.2, at(y0 + h - top))
        if (h < 0.8) continue
        lump(u, y0 - 0.2, (z + back) / 2, 1.7, h + 0.2, back - z, rgb)
        k.gable(
          u,
          y0 + h,
          (z + back + 0.6) / 2 - 0.12,
          2.1,
          0.75,
          back + 0.6 - z + 0.24,
          roof,
          false,
          rgb,
        )
        pane(u, y0 + 0.16, z, 0.9, h - 0.34, chance(seed, 70 + i + e * 3) < 0.4)
      }
    k.reset()
  }

  function house(b: Block, base: number, floor0: number) {
    const p = b.plan,
      size = areaOf(p),
      shed = size < 48,
      rgb = b.color ?? pick(walls[b.wall]),
      skin = shed ? SKIN.boards : skins[b.wall],
      top = floor0 + b.tall,
      seed = rand(),
      trim = shade(rgb, 1.35),
      roof = pick(SHINGLE)
    p.forEach((a, i) =>
      side(
        a,
        p[(i + 1) % p.length],
        base,
        top,
        rgb,
        skin,
        seed,
        0,
        floor0 - base,
      ),
    )
    const o = boxOf(p),
      fill = size / (o.w * o.d),
      span = min(o.w, o.d),
      rise = min(shed ? 1.6 : 5.2, span * (0.34 + rand() * 0.2)),
      square = fill > 0.84,
      hipped = square && rand() < 0.3
    if (square)
      pitched(
        o,
        top,
        rise,
        roof,
        rgb,
        hipped,
        shed ? 0.2 : 0.45,
        skin === SKIN.boards,
      )
    else {
      // Bays and wings: every wall leans in to one ridge if it can.
      let cx = 0,
        cz = 0
      for (const [x, z] of p) {
        cx += x / p.length
        cz += z / p.length
      }
      const fan = p.every(([x, z], i) => {
        const [u, v] = p[(i + 1) % p.length]
        return (u - x) * (cz - z) - (v - z) * (cx - x) > 0.4
      })
      if (fan) {
        const grown = inset(p, -0.4) ?? p
        grown.forEach(([x, z], i) => {
          const [u, v] = grown[(i + 1) % p.length]
          face(
            [
              [u, top * LIFT, v],
              [x, top * LIFT, z],
              [cx, (top + rise * 0.9) * LIFT, cz],
            ],
            roof,
            PLAIN,
            0,
            [],
            0,
          )
        })
      } else {
        flat(p, top, roof)
        const s = { ...o, w: o.w * 0.72, d: o.d * 0.72 }
        if (within(p, o.x, o.z))
          pitched(s, top, rise * 0.8, roof, rgb, true, 0.2)
      }
    }
    if (shed || !b.close) return
    // Chimney, porch, steps and a lit door.
    const sx = o.x + cos(o.turn) * o.w * 0.24,
      sz = o.z + sin(o.turn) * o.w * 0.24
    if (within(p, sx, sz) && rand() < 0.7) {
      k.place(sx, sz, o.turn, 0)
      box(0, top, 0, 0.9, rise + 0.9, 0.9, 0x6a3f3c, 0x3a2c30)
      k.reset()
    }
    const f = front(p)
    dress(b, base, floor0, rgb, roof, seed, square ? o : null, rise, hipped, f)
    if (f < 0) return
    const [ax, az] = p[f],
      [bx, bz] = p[(f + 1) % p.length],
      l = hypot(bx - ax, bz - az),
      wide = min(l * 0.86, 3.4 + rand() * 4),
      deep = 1.9
    // Local x runs along the wall and local -z faces the street.
    k.place((ax + bx) / 2, (az + bz) / 2, atan2(bz - az, bx - ax), 0)
    const y = floor0 + 0.5,
      paint = chance(seed, 3) < 0.55 ? 0xf0eaf0 : trim,
      half = wide / 2
    // Box draws a number each time, and everything after this counts on that.
    for (let i = 0; i < (wide > 4.6 ? 7 : 5); i++) rand()
    lump(0, base, -deep / 2, wide, y - base, deep, shade(rgb, 0.62), 0x9a8a80)
    // A roof that sheds its rain toward the street, with a beam under it.
    quad(
      [half + 0.3, y + 2.75, -deep - 0.3],
      [-half - 0.3, y + 2.75, -deep - 0.3],
      [-half - 0.3, y + 3.35, 0],
      [half + 0.3, y + 3.35, 0],
      roof,
    )
    quad(
      [half + 0.3, y + 2.72, 0],
      [-half - 0.3, y + 2.72, 0],
      [-half - 0.3, y + 2.72, -deep - 0.3],
      [half + 0.3, y + 2.72, -deep - 0.3],
      shade(paint, 0.72),
    )
    for (const q of [-1, 1]) {
      const e = q * (half + 0.3)
      face(
        [
          [...atOf(e, 0), y + 2.72],
          [...atOf(e, 0), y + 3.35],
          [...atOf(e, -deep - 0.3), y + 2.75],
        ]
          .map(([x, z, h]): V => [x, h * LIFT, z])
          [q > 0 ? "slice" : "reverse"](),
        rgb,
        PLAIN,
        0,
        [],
        0,
      )
    }
    // Only the face of it shows.
    const plate = (
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      z: number,
      c: number,
    ) => quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], c)
    plate(-half, half, y + 2.4, y + 2.76, -deep, paint)
    const gap = 0.85,
      posts =
        wide > 5
          ? [-half + 0.14, -gap, gap, half - 0.14]
          : [-half + 0.14, half - 0.14]
    for (const u of posts) {
      lump(u, y, -deep + 0.14, 0.18, 2.5, 0.18, paint)
    }
    // Rails and balusters either side of the steps.
    const stair = wide > 5 ? gap : 0.8
    for (const q of [-1, 1]) {
      const a = q * (half - 0.14),
        c = q * stair,
        m = (a + c) / 2,
        w = Math.abs(a - c)
      if (w < 0.5) continue
      plate(m - w / 2, m + w / 2, y + 0.78, y + 0.9, -deep + 0.09, paint)
      const n = max(2, floor(w / 0.42))
      for (let i = 1; i < n; i++) {
        const u = c + ((a - c) * i) / n
        quad(
          [u + 0.035, y + 0.06, -deep + 0.1],
          [u - 0.035, y + 0.06, -deep + 0.1],
          [u - 0.035, y + 0.82, -deep + 0.1],
          [u + 0.035, y + 0.82, -deep + 0.1],
          paint,
        )
      }
    }
    for (let i = 0; i < 2; i++)
      lump(
        0,
        base,
        -deep - 0.2 - i * 0.4,
        1.5,
        max(0.1, y - base - 0.2 - i * 0.2),
        0.42,
        0x8a8078,
        0xa89c94,
      )
    // What the people here keep on the porch.
    const own = chance(seed, 11),
      left = -half + 1
    if (wide > 4.4 && own < 0.34) {
      // The couch.
      const c = [0x7a4a3a, 0x4a6a54, 0x8a3a44, 0x4a5a7a][floor(own * 11)]
      lump(left, y, -0.5, 1.5, 0.42, 0.7, c)
      lump(left, y + 0.42, -0.24, 1.5, 0.42, 0.2, shade(c, 1.15))
    } else if (wide > 4.4 && own < 0.6)
      for (const q of [0, 0.85]) {
        lump(left + q, y + 0.3, -0.7, 0.55, 0.08, 0.5, 0xf0eaf0)
        lump(left + q, y + 0.3, -0.45, 0.55, 0.6, 0.08, 0xf0eaf0)
      }
    if (chance(seed, 12) < 0.24) {
      // A flag for game day, hung from the beam.
      const u = half - 1
      for (const q of [1, -1])
        quad(
          [u + 0.5 * q, y + 1.35, -deep + 0.02 - 0.02 * q],
          [u - 0.5 * q, y + 1.35, -deep + 0.02 - 0.02 * q],
          [u - 0.5 * q, y + 2.42, -deep + 0.02 - 0.02 * q],
          [u + 0.5 * q, y + 2.42, -deep + 0.02 - 0.02 * q],
          0xc5203a,
          PLAIN,
          0.1,
        )
      quad(
        [u + 0.24, y + 1.7, -deep - 0.03],
        [u - 0.24, y + 1.7, -deep - 0.03],
        [u - 0.24, y + 2.05, -deep - 0.03],
        [u + 0.24, y + 2.05, -deep - 0.03],
        0xfff4e4,
        PLAIN,
        0.2,
      )
    }
    plate(-0.72, 0.72, y, y + 2.28, -0.04, paint)
    const lit = rand() < 0.7
    quad(
      [0.55, y, -0.05],
      [-0.55, y, -0.05],
      [-0.55, y + 2.1, -0.05],
      [0.55, y + 2.1, -0.05],
      pick([0x7c2f38, 0x35507a, 0x3c5a48, 0x5a4034]),
    )
    if (lit)
      quad(
        [0.3, y + 1.35, -0.08],
        [-0.3, y + 1.35, -0.08],
        [-0.3, y + 1.85, -0.08],
        [0.3, y + 1.85, -0.08],
        LAMP,
        LIGHT,
        0.9,
      )
    k.reset()
  }

  function church(b: Block, base: number, floor0: number) {
    const p = b.plan,
      rgb = b.color ?? pick(walls[b.wall]),
      o = boxOf(p),
      wall = floor0 + b.tall * 0.62,
      seed = rand()
    p.forEach((a, i) =>
      side(
        a,
        p[(i + 1) % p.length],
        base,
        wall,
        rgb,
        SKIN.stone,
        seed,
        0,
        floor0 - base,
      ),
    )
    flat(p, wall, pick(DECK))
    const long = o.w >= o.d,
      nave = {
        ...o,
        w: o.w * (long ? 0.94 : 0.56),
        d: o.d * (long ? 0.56 : 0.94),
      }
    pitched(
      nave,
      wall,
      min(9, min(nave.w, nave.d) * 0.55),
      pick(SHINGLE),
      rgb,
      false,
      0.3,
    )
    // The tower stands at the end by the street.
    let f = front(p)
    if (f < 0) f = 0
    const [ax, az] = p[f],
      [bx, bz] = p[(f + 1) % p.length],
      mx = (ax + bx) / 2,
      mz = (az + bz) / 2,
      q = 5 / max(5, hypot(o.x - mx, o.z - mz)),
      t = 5.4
    k.place(mx + (o.x - mx) * q, mz + (o.z - mz) * q, o.turn, 0)
    box(0, base, 0, t, wall + 7 - base, t, rgb, 0x3a3444)
    for (const s of [-1, 1]) {
      box(
        0,
        wall + 3,
        (s * t) / 2,
        1.5,
        2.6,
        0.2,
        0xffcf98,
        0xffcf98,
        LIGHT,
        0.8,
      )
      box(
        (s * t) / 2,
        wall + 3,
        0,
        0.2,
        2.6,
        1.5,
        0xffcf98,
        0xffcf98,
        LIGHT,
        0.8,
      )
    }
    k.hip(0, wall + 7, 0, t + 0.6, 13, t + 0.6, 0x3f4a54)
    box(0, wall + 19.8, 0, 0.22, 2.6, 0.22, 0xd8c48a)
    box(0, wall + 21.2, 0, 1.3, 0.22, 0.22, 0xd8c48a)
    k.reset()
  }

  function barn(b: Block, base: number, floor0: number) {
    const p = b.plan,
      rgb = b.color ?? pick(walls[b.wall]),
      o = boxOf(p),
      wall = floor0 + b.tall * 0.6,
      seed = rand()
    p.forEach((a, i) =>
      side(
        a,
        p[(i + 1) % p.length],
        base,
        wall,
        rgb,
        skins[b.wall],
        seed,
        0,
        floor0 - base,
      ),
    )
    flat(p, wall, 0x4a4048)
    const span = min(o.w, o.d),
      rise = min(9, span * 0.42)
    pitched(o, wall, rise, 0x5c4a4c, rgb, false, 0.6)
    k.place(o.x, o.z, o.turn, 0)
    for (const q of [-0.28, 0, 0.28]) {
      const u = o.w >= o.d ? q * o.w : 0,
        v = o.w >= o.d ? 0 : q * o.d
      box(u, wall + rise - 0.4, v, 1.7, 1.9, 1.7, 0xb8b0b0)
      k.hip(u, wall + rise + 1.5, v, 2.3, 1.3, 2.3, 0x46504e)
    }
    k.reset()
  }

  // The same answer for the same building every time, without disturbing the
  // dice that everything after it depends on.
  const chance = (seed: number, i: number) => {
    const v = sin(seed * 913.7 + i * 78.233) * 43758.5453
    return v - floor(v)
  }
  // What people do to a building once they live in it.
  function lived(
    b: Block,
    floor0: number,
    lower: number,
    body: number,
    rgb: number,
    trim: number,
    seed: number,
  ) {
    const p = b.plan,
      n = p.length,
      flats = b.kind === 2,
      brick = b.wall === 0 || b.wall === 1 || b.wall === 7,
      door = front(p),
      lit = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        c = 0xffe2b0,
        g = 0.85,
      ) => box(x, y, z, w, h, d, c, c, LIGHT, g)
    p.forEach(([ax, az], i) => {
      const [bx, bz] = p[(i + 1) % n],
        l = hypot(bx - ax, bz - az)
      if (l < 6) return
      const dice = (j: number) => chance(seed + i * 0.37, j)
      k.place(ax, az, atan2(bz - az, bx - ax), 0)
      // Out is -z from here. The ground may slope along the wall.
      const ground = (u: number, out: number) => {
        const q = atOf(u, -out)
        return max(floor0 - 1, height(q[0], q[1]) / LIFT)
      }
      if (i === door && !b.shops) {
        // The front door: a stone surround, a glowing lobby, a canopy with the
        // number on it, and planters either side.
        const u = l * (0.42 + dice(1) * 0.16),
          y = ground(u, 1),
          accent = pickOf(
            [0x7a1f2b, 0x26407c, 0x2f6a5a, 0x3a3452, 0xc8641e, 0x44425a],
            dice(2),
          )
        box(u, y - 0.6, -0.22, 5, 4, 0.5, trim)
        lit(u, y + 0.1, -0.5, 4, 2.9, 0.12)
        for (const q of [-1, 0, 1])
          box(u + q, y + 0.1, -0.58, 0.12, 2.9, 0.12, 0x2a2440)
        for (const q of [-0.24, 0.24])
          box(u + q, y + 1, -0.68, 0.08, 0.8, 0.08, 0xe4e0ee)
        box(u, y - 0.4, -1.2, 5.6, 0.5, 1.7, 0xa89a94, 0xb8aaa2)
        box(u, y + 3.2, -1.3, 5.8, 0.36, 2.5, accent)
        box(u, y + 3.56, -1.3, 6, 0.1, 2.7, trim)
        lit(u, y + 3.62, -2.5, 2.6 + dice(3) * 1.4, 0.5, 0.12, 0xfff0c8, 0.9)
        // The street number, as three dark smudges.
        for (const q of [-0.5, 0, 0.5])
          box(u + q, y + 3.72, -2.58, 0.24, 0.3, 0.04, 0x3a3452)
        for (const q of [-2.6, 2.6]) {
          box(u + q, y, -2.4, 0.14, 3.2, 0.14, 0x3a3452)
          lit(u + q * 0.98, y + 2, -0.55, 0.3, 0.6, 0.3)
          box(u + q * 1.5, y - 0.3, -0.9, 1.6, 0.95, 1, 0x8c8078, 0x3f7a44)
          box(
            u + q * 1.5,
            y + 0.65,
            -0.9,
            1.3,
            0.4 + dice(4 + q) * 0.5,
            0.6,
            0x4a8a4a,
          )
        }
        // A bench on one side, a rack of bikes on the other.
        if (l > 17) {
          const s = u + (u > l / 2 ? -6.6 : 6.6),
            g = ground(s, 1.4)
          box(s, g + 0.5, -1.2, 2.2, 0.12, 0.7, 0xa9714e)
          for (const q of [-0.8, 0.8])
            box(s + q, g, -1.2, 0.14, 0.5, 0.6, 0x34304a)
          box(s, g + 0.85, -0.86, 2.2, 0.34, 0.1, 0xa9714e)
        }
      } else if (i === door && b.shops) {
        // Blade signs over the sidewalk, and a sandwich board or two.
        for (let u = 4 + dice(1) * 3, j = 0; u < l - 3; u += 12.4, j++) {
          const y = ground(u, 1),
            c = pickOf(
              [0xc5203a, 0xffc53a, 0x2f8f66, 0x2f74c0, 0xf07a3c, 0x7a3a8a],
              dice(10 + j),
            )
          box(u, y + 3.9, -0.8, 0.1, 0.1, 1.5, 0x34304a)
          box(u, y + 2.7, -1, 0.14, 1.15, 1.1, c)
          lit(u, y + 3, -1, 0.18, 0.5, 0.6, 0xfff0c8, 0.8)
          if (dice(30 + j) < 0.4) {
            const v = u + 2.6,
              g = ground(v, 1.6)
            box(v, g, -1.5, 0.8, 1.1, 0.4, 0x2a3a38, 0xa9714e)
            box(v, g + 0.3, -1.74, 0.5, 0.5, 0.06, 0xfff6ec)
          }
        }
      }
      // Life on the balconies: a flag, a row of herbs, a chair, a bike.
      if (flats && body - floor0 > 9) {
        const many = floor(l / (PANE * 4)),
          y0 = lower + (lower > floor0 + 1 ? 0.4 : 3.4)
        if (l >= 11 && many)
          for (let j = 0; j < many; j++)
            for (let f = 0; y0 + (f + 1) * STOREY < body - 0.6; f++) {
              const d = dice(50 + j * 31 + f * 7),
                u = ((j + 0.5) / many) * l,
                y = y0 + f * STOREY
              if (d < 0.12)
                box(
                  u - 0.3,
                  y + 0.35,
                  -1.41,
                  1.5,
                  0.72,
                  0.05,
                  d < 0.07 ? 0xc5203a : 0x26407c,
                  undefined,
                  PLAIN,
                  0.4,
                )
              if (d < 0.07)
                box(u - 0.3, y + 0.52, -1.45, 0.5, 0.36, 0.04, 0xfff6ec)
              else if (d < 0.36) {
                box(
                  u + 0.5,
                  y + 1.02,
                  -1.42,
                  1.5,
                  0.24,
                  0.3,
                  0xa9714e,
                  0x5a4034,
                )
                for (const q of [0, 1])
                  box(
                    u + 0.14 + q * 0.72,
                    y + 1.24,
                    -1.42,
                    0.66,
                    0.2 + dice(q + j + f * 5) * 0.34,
                    0.26,
                    q ? 0xf07a9a : 0x4a8a4a,
                  )
              } else if (d < 0.46)
                for (let q = 0; q < 4; q++)
                  lit(
                    u - 1.2 + q * 0.8,
                    y + 2.3 - (q % 2) * 0.12,
                    -1.38,
                    0.16,
                    0.16,
                    0.16,
                    0xffd98a,
                    1,
                  )
            }
      }
      // Old brick gets a fire escape round the side, and a few window units.
      else if (brick && i !== door && body - floor0 < 24 && l > 9) {
        if (dice(5) < 0.28 && !b.shops) {
          const u = l * (0.3 + dice(6) * 0.4),
            iron = 0x34304a
          let f = 0
          for (let y = floor0 + 3.6; y < body - 1.4; y += STOREY, f++) {
            box(u, y, -0.75, 4.2, 0.1, 1.4, iron)
            box(u, y + 0.95, -1.42, 4.2, 0.08, 0.08, iron)
            for (const q of [-2, 0, 2])
              box(u + q, y, -1.42, 0.07, 1, 0.07, iron)
            const way = f % 2 ? 1 : -1
            if (y + STOREY < body - 1.4) {
              // One flight of stairs is two slanted faces from down here.
              const a = u - way * 1.6,
                c = u + way * 1.7,
                up = y + STOREY
              quad(
                [a, y, -0.5],
                [c, up, -0.5],
                [c, up, -1.1],
                [a, y, -1.1],
                iron,
              )
              quad(
                [a, y - 0.3, -1.12],
                [c, up - 0.3, -1.12],
                [c, up + 0.1, -1.12],
                [a, y + 0.1, -1.12],
                shade(iron, 1.5),
              )
            }
          }
        }
        for (let j = 0; j < l / 5; j++) {
          if (dice(80 + j) > 0.22) continue
          const f = 1 + floor(dice(90 + j) * 3)
          if (floor0 + f * STOREY > body - 2) continue
          box(
            2 + j * 5,
            floor0 + f * STOREY + 0.5,
            -0.24,
            0.9,
            0.55,
            0.5,
            0xc8c2ce,
          )
        }
      }
      // A rainwater pipe down one corner.
      if (brick && l > 12 && dice(7) < 0.2)
        box(
          0.35,
          floor0 - 0.5,
          -0.12,
          0.18,
          body - floor0,
          0.18,
          shade(rgb, 0.7),
        )
      k.reset()
    })
  }
  const pickOf = (a: number[], t: number) => a[floor(t * a.length) % a.length]
  // Everything with a flat roof.
  function slab(b: Block, base: number, floor0: number, top: number) {
    const p = b.plan,
      n = p.length,
      size = areaOf(p),
      tall = top - floor0,
      ramp = b.kind === 1,
      flats = b.kind === 2,
      glasshouse = b.kind === 5,
      rgb = b.color ?? pick(walls[b.wall]),
      skin = ramp
        ? SKIN.ramp
        : glasshouse
          ? SKIN.greenhouse
          : b.kind === 6 && b.wall !== 4 && (b.wall === 3 || rand() < 0.35)
            ? SKIN.office
            : skins[b.wall],
      seed = rand(),
      trim = shade(rgb, b.wall === 4 ? 1.5 : 1.28),
      deck = pick(DECK)
    if (glasshouse) {
      const o = boxOf(p)
      p.forEach((a, i) =>
        side(a, p[(i + 1) % n], base, top - 1.6, 0x7c98a0, skin, seed),
      )
      const rows = max(1, round(min(o.w, o.d) / 9)),
        long = o.w >= o.d
      k.place(o.x, o.z, o.turn, 0)
      for (let i = 0; i < rows; i++) {
        const q = (i + 0.5) / rows - 0.5
        k.gable(
          long ? 0 : q * o.w,
          top - 1.6,
          long ? q * o.d : 0,
          long ? o.w : o.w / rows,
          2.4,
          long ? o.d / rows : o.d,
          0x93b4b4,
          long,
          0x7c98a0,
          0.2,
          0.15,
        )
      }
      k.reset()
      return
    }
    // A shop floor or a stone base, then the body, then a cap.
    const foot = b.shops && tall > 6.5 ? 4.3 : !ramp && tall > 11 ? 3.9 : 0,
      top2 = flats && tall > 27 && size > 420 ? inset(p, 2.6) : null,
      body = top2 ? top - 6.6 : top,
      lower = floor0 + foot
    if (foot)
      p.forEach((a, i) =>
        side(
          a,
          p[(i + 1) % n],
          base,
          lower,
          b.shops
            ? shade(rgb, 0.8)
            : b.wall === 2
              ? shade(rgb, 0.86)
              : shade(pick(LIME), 0.8),
          b.shops ? SKIN.shop : SKIN.stone,
          seed,
          0.02,
          floor0 - base,
        ),
      )
    p.forEach((a, i) =>
      side(
        a,
        p[(i + 1) % n],
        foot ? lower : base,
        body,
        rgb,
        skin,
        seed,
        0,
        foot ? 0 : floor0 - base,
      ),
    )
    if (foot && b.close) band(p, lower - 0.22, 0.4, 0.22, trim)
    // The parapet hides the edge of the roof, as it does from the street.
    const lip = ramp ? 1.05 : 0.85
    band(p, body, lip, b.close && !ramp ? 0.2 : 0, ramp ? rgb : trim)
    if (b.close && size > 90) {
      const inner = inset(p, 0.35)
      if (inner)
        inner.forEach(([x, z], i) => {
          const [u, v] = inner[(i + 1) % n]
          quad(
            [x, body, z],
            [u, body, v],
            [u, body + lip, v],
            [x, body + lip, z],
            shade(trim, 0.7),
          )
        })
    }
    flat(p, body, deck)
    let roof = p,
      sky = body
    if (top2) {
      top2.forEach((a, i) =>
        side(
          a,
          top2[(i + 1) % n],
          body,
          top,
          shade(rgb, 0.8),
          SKIN.glass,
          seed,
        ),
      )
      band(top2, top, 0.5, 0.7, trim)
      flat(top2, top + 0.02, deck)
      roof = top2
      sky = top
    }
    // Balconies stacked up the long walls.
    if (flats && tall > 9)
      p.forEach(([ax, az], i) => {
        const [bx, bz] = p[(i + 1) % n],
          l = hypot(bx - ax, bz - az),
          many = floor(l / (PANE * 4))
        if (l < 11 || !many) return
        k.place(ax, az, atan2(bz - az, bx - ax), 0)
        for (let j = 0; j < many; j++) {
          const u = ((j + 0.5) / many) * l,
            w = 3.1,
            d = 1.35,
            y0 = lower + (foot ? 0.4 : 3.4),
            s = SKIN.balcony * SPAN,
            h = storeys(body - y0)
          if (body - y0 < 3) break
          const tone = shade(rgb, 0.85)
          quad2(
            [u + w / 2, -d],
            [u - w / 2, -d],
            y0,
            body - 0.6,
            tone,
            s,
            h,
            PANE,
          )
          quad2(
            [u - w / 2, -d],
            [u - w / 2, 0],
            y0,
            body - 0.6,
            tone,
            s,
            h,
            PANE * 0.4,
          )
          quad2(
            [u + w / 2, 0],
            [u + w / 2, -d],
            y0,
            body - 0.6,
            tone,
            s,
            h,
            PANE * 0.4,
          )
          quad(
            [u - w / 2, body - 0.6, 0],
            [u + w / 2, body - 0.6, 0],
            [u + w / 2, body - 0.6, -d],
            [u - w / 2, body - 0.6, -d],
            trim,
          )
        }
        k.reset()
      })
    if (b.close && !ramp && size > 110 && tall > 7)
      lived(b, floor0, lower, body, rgb, trim, seed)
    // Lift housings, air handlers, skylights, and cars on the ramp.
    const o = boxOf(roof)
    const put = (
      u: number,
      v: number,
      w: number,
      h: number,
      d: number,
      c: number,
      r = shade(c, 0.85),
      y = sky,
    ) => {
      const x = o.x + cos(o.turn) * u * o.w - sin(o.turn) * v * o.d,
        z = o.z + sin(o.turn) * u * o.w + cos(o.turn) * v * o.d,
        m = hypot(w, d) / 2 + 0.4
      for (let i = 0; i < 4; i++) {
        const t = o.turn + 0.785 + i * 1.5708
        if (!within(roof, x + cos(t) * m, z + sin(t) * m)) return false
      }
      // Close to, rooftop.ts does this part properly. The number is still
      // drawn, or every wall after this one would change color.
      if (rough) {
        rand()
        return true
      }
      k.place(x, z, o.turn, 0)
      box(0, y, 0, w, h, d, c, r)
      k.reset()
      return true
    }
    let rough = false
    if (ramp) {
      ramps.push(p)
      put(0.38, 0.36, 6, 3.4, 5, 0x7a7480)
      if (b.close)
        for (let i = 0; i < min(26, size / 90); i++)
          put(
            rand() * 0.86 - 0.43,
            (floor(rand() * 4) - 1.5) * 0.23,
            1.9,
            1.3,
            4.3,
            pick(CARS),
            0x2c2a38,
          )
      return
    }
    rough = b.close
    if (size > 170 && tall > 8)
      put(
        rand() * 0.3 - 0.15,
        rand() * 0.2 - 0.1,
        3.6 + rand() * 3.4,
        2.6 + rand(),
        3.2 + rand() * 2.4,
        0x6c6474,
      )
    if (size > 260)
      for (let i = 0; i < min(b.close ? 9 : 3, size / 260); i++)
        put(
          rand() * 0.8 - 0.4,
          rand() * 0.8 - 0.4,
          1.4 + rand() * 2.4,
          1 + rand() * 0.9,
          1.4 + rand() * 1.6,
          pick([0x8c8894, 0x7a7684, 0xa09aa4]),
        )
    if (b.close && size > 90 && rand() < 0.4)
      put(rand() * 0.6 - 0.3, rand() * 0.6 - 0.3, 0.5, 1.6, 0.5, 0x5a5460)
    rough = false
    const lounge = b.close && flats && tall > 13 && size > 300
    if (b.close)
      furnish(
        roof,
        sky + 0.04,
        o,
        areaOf(roof),
        tall,
        seed,
        lounge
          ? [
              [-0.24 * o.w, 0.2 * o.d, 8, 7],
              [0.09 * o.w, 0.3 * o.d, 0.2 * o.w + 2, 4],
              [0.24 * o.w, -0.26 * o.d, 4, 4],
              [-0.08 * o.w, -0.3 * o.d, 3.4, 3.4],
            ]
          : [],
        rgb,
      )
    // Somewhere to sit with a view: decking, loungers, a pergola and bulbs.
    if (lounge) {
      const n = chance(seed, 71)
      if (put(-0.24, 0.2, 6.4, 0.16, 5.4, 0xa9714e, 0xb98460)) {
        for (const [u, v] of [
          [-0.2, 0.14],
          [-0.2, 0.26],
          [-0.28, 0.14],
          [-0.28, 0.26],
        ])
          put(u, v, 0.22, 2.7, 0.22, 0xe4d6c4, undefined, sky + 0.1)
        for (let i = 0; i < 4; i++)
          put(
            -0.2 - i * 0.026,
            0.2,
            0.2,
            0.2,
            5,
            0xe4d6c4,
            undefined,
            sky + 2.8,
          )
      }
      for (let i = 0; i < 3; i++) {
        const c = [0xc5203a, 0x35aac8, 0xffc53a, 0x54b86a][floor(n * 4 + i) % 4]
        if (put(0.02 + i * 0.07, 0.3, 0.8, 0.4, 2, c))
          put(0.02 + i * 0.07, 0.34, 0.8, 0.5, 0.5, c, undefined, sky + 0.4)
      }
      if (n > 0.4) {
        put(0.24, -0.26, 2.8, 0.8, 2.8, 0xa9714e, 0x58c4e0)
        put(-0.08, -0.3, 0.12, 2.3, 0.12, 0xe4e0ee)
        put(-0.08, -0.3, 2.8, 0.3, 2.8, 0xf07a3c, undefined, sky + 2.2)
      }
    }
    if (tall > 34) {
      put(0.1, 0.1, 0.4, 7, 0.4, 0x3a3444)
      put(0.1, 0.1, 0.8, 0.6, 0.8, 0xff6d62, 0xff6d62, sky + 7)
    }
    function quad2(
      [x0, z0]: P2,
      [x1, z1]: P2,
      y0: number,
      y1: number,
      c: number,
      u: number,
      h: number,
      w: number,
    ) {
      // The kit starts a painted wall at nought, so this one is laid by hand.
      const t = atOf(x0, z0),
        q = atOf(x1, z1)
      face(
        [
          [t[0], y0 * LIFT, t[1]],
          [q[0], y0 * LIFT, q[1]],
          [q[0], y1 * LIFT, q[1]],
          [t[0], y1 * LIFT, t[1]],
        ],
        c,
        WINDOWS,
        0,
        [u, 0, u + w, 0, u + w, h, u, h],
        seed,
      )
    }
  }
  let ax0 = 0,
    az0 = 0,
    ac = 1,
    as = 0
  const plainPlace = k.place
  k = {
    ...k,
    place: (x, z, turn = 0, y) => {
      ax0 = x
      az0 = z
      ac = cos(turn)
      as = sin(turn)
      plainPlace(x, z, turn, y)
    },
  }
  const atOf = (x: number, z: number): P2 => [
    ax0 + x * ac - z * as,
    az0 + x * as + z * ac,
  ]

  return function block(b: Block) {
    let mx = 0,
      mz = 0,
      low = 1e9
    for (const [x, z] of b.plan) {
      mx += x / b.plan.length
      mz += z / b.plan.length
      low = min(low, height(x, z))
    }
    const floor0 = max(0.5, low) / LIFT,
      base = floor0 - 1,
      top = min(b.law / LIFT, height(mx, mz) / LIFT + b.tall)
    k.reset()
    if (b.house) house(b, base, max(floor0, height(mx, mz) / LIFT - 1.2))
    else if (b.kind === 3) church(b, base, floor0)
    else if (b.kind === 4) barn(b, base, floor0)
    else slab(b, base, floor0, max(top, floor0 + 3))
    k.reset()
  }
}
