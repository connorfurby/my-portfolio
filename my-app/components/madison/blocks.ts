// Every building nobody modelled by hand. Each one starts as its real outline
// and a height, and a small set of rules splits it up the way buildings are put
// together: a base, a body and a cap, then bays, balconies, a roof and whatever
// lives on the roof.
import type { Kit } from "./avenue"
import { across, PANE, storeys } from "./panes"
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
    0xa8a2aa, 0x7f8c98, 0x8a9478, 0xa08a5c, 0x6a5a74, 0x9c6a5c, 0xb0a8a4,
    0x5c7482, 0x8c5048, 0x74806c, 0xb8ae96, 0x586a5c,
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
const within = (p: P2[], x: number, z: number) => {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
// The outline moved in by d metres, or null when it would tangle.
function inset(p: P2[], d: number): P2[] | null {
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
function boxOf(p: P2[]) {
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

export function blocks(
  k: Kit,
  face: Face,
  cap: (plan: P2[], y: number, rgb: number) => void,
  road: (x: number, z: number) => boolean,
) {
  const { PLAIN, WINDOWS, LIGHT, LIFT, rand, box, quad, height } = k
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
      rise = min(shed ? 1.6 : 5.2, span * (0.34 + rand() * 0.2))
    if (fill > 0.84)
      pitched(o, top, rise, roof, rgb, rand() < 0.3, shed ? 0.2 : 0.45)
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
    if (f < 0) return
    const [ax, az] = p[f],
      [bx, bz] = p[(f + 1) % p.length],
      l = hypot(bx - ax, bz - az),
      wide = min(l * 0.86, 3.4 + rand() * 4),
      deep = 1.9
    // Local x runs along the wall and local -z faces the street.
    k.place((ax + bx) / 2, (az + bz) / 2, atan2(bz - az, bx - ax), 0)
    const y = floor0 + 0.5
    box(0, base, -deep / 2, wide, y - base, deep, shade(rgb, 0.7), 0x8a8078)
    box(0, y + 2.6, -deep / 2 - 0.1, wide + 0.5, 0.28, deep + 0.5, trim, roof)
    for (const q of [-1, 1])
      box(q * (wide / 2 - 0.16), y, -deep + 0.16, 0.2, 2.6, 0.2, trim)
    if (wide > 4.6)
      for (const q of [-1, 1])
        box((q * wide) / 3.4, y + 0.55, -deep + 0.1, wide / 2.6, 0.1, 0.1, trim)
    box(0, base, -deep - 0.5, 1.4, max(0.1, y - base - 0.25), 1, 0x8a8078)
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
      k.place(x, z, o.turn, 0)
      box(0, y, 0, w, h, d, c, r)
      k.reset()
      return true
    }
    if (ramp) {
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
