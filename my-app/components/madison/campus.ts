// Madison from map data. Footprints, shorelines, streets and trees were traced
// from OpenStreetMap (public/map) and landmarks are modelled on top in metres.
// The Capitol is the origin. x runs east, z runs south.
import { ShapeUtils, Vector2 } from "three"
type V = [number, number, number]
const { sin, cos, PI, floor, min, max, abs, hypot, exp, round } = Math
const tau = PI * 2
export const PLAIN = 0,
  WINDOWS = 1,
  LIGHT = 2
// Heights are stretched a little so hills and roofs read at a small size.
export const LIFT = 1.3
export const MAP = { x0: -3600, z0: -1800, w: 5300, d: 2900 }

const smooth = (a: number, b: number, v: number) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export type MapData = { pixels: Uint8ClampedArray; w: number; h: number }
export function terrain({ pixels, w, h }: MapData) {
  const shore = (x: number, z: number) => {
    const u = min(w - 1.01, max(0, ((x - MAP.x0) / MAP.w) * w - 0.5)),
      v = min(h - 1.01, max(0, ((z - MAP.z0) / MAP.d) * h - 0.5))
    const i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      at = (i: number, j: number) => pixels[(j * w + i) * 4 + 1]
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    )
  }
  return (x: number, z: number) => {
    const d = shore(x, z)
    const hills =
      24 * exp(-((hypot(x, z) / 430) ** 2)) +
      28 *
        smooth(-1385, -1590, x) *
        (1 - smooth(-1760, -2010, x)) *
        (1 - smooth(95, 210, abs(z + 55))) +
      30 * exp(-(((x + 2000) / 190) ** 2) - ((z + 160) / 90) ** 2) +
      26 * exp(-(((x + 2790) / 300) ** 2) - ((z - 420) / 300) ** 2) +
      7 * exp(-(((x + 170) / 260) ** 2) - ((z + 560) / 200) ** 2)
    return d <= 0.5
      ? -1.4
      : (1.2 + min(d / 22, 7) + hills * smooth(0, 90, d)) * LIFT
  }
}

const glyphs: Record<string, string> = {
  C: "744447",
  I: "722227",
  N: "577775",
  O: "755557",
  S: "744717",
  W: "555775",
}

export function buildCampus(data: ArrayBuffer, map: MapData) {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    uv: number[] = [],
    fx: number[] = [],
    idx: number[] = []
  const height = terrain(map)
  let s = 1848 // The year the university was founded.
  const rand = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  const pick = <T>(a: T[]) => a[floor(rand() * a.length)]
  // Models are written in local metres, then turned and set on the ground.
  let ox = 0,
    oy = 0,
    oz = 0,
    ca = 1,
    sa = 0
  function place(x: number, z: number, turn = 0, y = height(x, z)) {
    ox = x
    oy = y
    oz = z
    ca = cos(turn)
    sa = sin(turn)
  }
  function reset() {
    ox = oy = oz = sa = 0
    ca = 1
  }
  const move = (p: V): V => [
    ox + p[0] * ca - p[2] * sa,
    oy + p[1] * LIFT,
    oz + p[0] * sa + p[2] * ca,
  ]
  function face(
    pts: V[],
    rgb: number,
    kind: number,
    glow: number,
    coords: number[],
    seed: number,
  ) {
    const [a, b, c] = pts,
      d = pts[pts.length - 1]
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2]
    let vx = d[0] - a[0],
      vy = d[1] - a[1],
      vz = d[2] - a[2]
    if (!ux && !uy && !uz) return
    if (!vx && !vy && !vz) {
      vx = c[0] - a[0]
      vy = c[1] - a[1]
      vz = c[2] - a[2]
    }
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx,
      l = hypot(nx, ny, nz) || 1,
      n = pos.length / 3
    pts.forEach((p, i) => {
      pos.push(p[0], p[1], p[2])
      nor.push((nx / l) * 127, (ny / l) * 127, (nz / l) * 127)
      col.push(
        (rgb >> 16) & 255,
        (rgb >> 8) & 255,
        rgb & 255,
        min(255, glow * 255),
      )
      fx.push(kind, seed * 255)
      uv.push(coords[i * 2] ?? 0, coords[i * 2 + 1] ?? 0)
    })
    for (let i = 1; i < pts.length - 1; i++) idx.push(n, n + i, n + i + 1)
  }
  function quad(
    a: V,
    b: V,
    c: V,
    d: V,
    rgb: number,
    kind = PLAIN,
    glow = 0,
    w = 0,
    h = 0,
    seed = 0,
  ) {
    face(
      [move(a), move(b), move(c), move(d)],
      rgb,
      kind,
      glow,
      [0, 0, w, 0, w, h, 0, h],
      seed,
    )
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    roof = rgb,
    kind = PLAIN,
    glow = 0,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h,
      seed = rand(),
      top = kind === WINDOWS ? PLAIN : kind
    quad([l, t, f], [r, t, f], [r, t, b], [l, t, b], roof, top, glow)
    quad(
      [l, y, f],
      [r, y, f],
      [r, t, f],
      [l, t, f],
      rgb,
      kind,
      glow,
      w,
      h,
      seed,
    )
    quad(
      [r, y, b],
      [l, y, b],
      [l, t, b],
      [r, t, b],
      rgb,
      kind,
      glow,
      w,
      h,
      seed,
    )
    quad(
      [r, y, f],
      [r, y, b],
      [r, t, b],
      [r, t, f],
      rgb,
      kind,
      glow,
      d,
      h,
      seed,
    )
    quad(
      [l, y, b],
      [l, y, f],
      [l, t, f],
      [l, t, b],
      rgb,
      kind,
      glow,
      d,
      h,
      seed,
    )
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    R: number,
    h: number,
    rgb: number,
    cap = 0,
    n = 24,
    kind = PLAIN,
    glow = 0,
  ) {
    const seed = rand()
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      const A: V = [x + r * cos(a), y, z + r * sin(a)],
        B: V = [x + r * cos(b), y, z + r * sin(b)],
        C: V = [x + R * cos(b), y + h, z + R * sin(b)],
        D: V = [x + R * cos(a), y + h, z + R * sin(a)],
        u = (tau * r) / n
      face(
        [move(B), move(A), move(D), move(C)],
        rgb,
        kind,
        glow,
        [u * (i + 1), 0, u * i, 0, u * i, h, u * (i + 1), h],
        seed,
      )
      if (cap && R > 0)
        face([move([x, y + h, z]), move(C), move(D)], cap, PLAIN, glow, [], 0)
    }
  }
  function dome(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    rgb: number,
    n = 40,
    bands = 12,
    glow = 0,
  ) {
    for (let i = 0; i < bands; i++) {
      const a = (i * PI) / 2 / bands,
        b = ((i + 1) * PI) / 2 / bands
      ring(
        x,
        y + sin(a) * h,
        z,
        r * cos(a),
        r * cos(b),
        (sin(b) - sin(a)) * h,
        rgb,
        0,
        n,
        PLAIN,
        glow,
      )
    }
  }
  function gable(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    alongX: boolean,
    end = rgb,
    glow = 0,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h
    if (alongX) {
      quad([l, y, f], [r, y, f], [r, t, z], [l, t, z], rgb)
      quad([r, y, b], [l, y, b], [l, t, z], [r, t, z], rgb)
      face(
        [move([r, y, f]), move([r, y, b]), move([r, t, z])],
        end,
        PLAIN,
        glow,
        [],
        0,
      )
      face(
        [move([l, y, b]), move([l, y, f]), move([l, t, z])],
        end,
        PLAIN,
        glow,
        [],
        0,
      )
    } else {
      quad([r, y, f], [r, y, b], [x, t, b], [x, t, f], rgb)
      quad([l, y, b], [l, y, f], [x, t, f], [x, t, b], rgb)
      face(
        [move([l, y, f]), move([r, y, f]), move([x, t, f])],
        end,
        PLAIN,
        glow,
        [],
        0,
      )
      face(
        [move([r, y, b]), move([l, y, b]), move([x, t, b])],
        end,
        PLAIN,
        glow,
        [],
        0,
      )
    }
  }

  // Ground. The mask texture cuts the exact shoreline in the shader.
  const cell = 20
  const nx = round(MAP.w / cell),
    nz = round(MAP.d / cell)
  const lift = new Float32Array((nx + 1) * (nz + 1))
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++)
      lift[j * (nx + 1) + i] = height(MAP.x0 + i * cell, MAP.z0 + j * cell)
  const gp: number[] = [],
    gi: number[] = []
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++)
      gp.push(
        MAP.x0 + i * cell,
        max(0.3, lift[j * (nx + 1) + i]),
        MAP.z0 + j * cell,
      )
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        b = a + 1,
        c = a + nx + 1,
        d = c + 1
      if (max(lift[a], lift[b], lift[c], lift[d]) < 0) continue
      gi.push(a, c, b, b, c, d)
    }

  // Every footprint on the map -------------------------------------------
  const view = new DataView(data)
  const buildings = view.getUint16(0, true),
    treeCount = view.getUint16(2, true)
  let at = 4
  const brick = [0x211b40, 0x2a2153, 0x3a2859, 0x211b40, 0x412c4c, 0x282046]
  for (let i = 0; i < buildings; i++) {
    const n = view.getUint8(at),
      house = view.getUint8(at + 1),
      tall = view.getUint16(at + 2, true) / 10
    at += 4
    const p: [number, number][] = []
    for (let k = 0; k < n; k++, at += 4)
      p.push([view.getInt16(at, true) / 4, view.getInt16(at + 2, true) / 4])
    let mx = 0,
      mz = 0,
      base = 1e9
    for (const [x, z] of p) {
      mx += x / n
      mz += z / n
      base = min(base, height(x, z))
    }
    base = max(0.5, base) - 1
    // State law keeps downtown below the columns of the Capitol dome.
    const law = height(0, 0) + (hypot(mx, mz) < 420 ? 17 : 23) * LIFT,
      south = mx > -420 && mz > 70 && mx * 0.5 + mz > 0 ? 0.55 : 1
    const top =
        hypot(mx, mz) < 1650
          ? min(law, height(mx, mz) + tall * south * LIFT)
          : height(mx, mz) +
            (hypot(mx + 1990, mz + 130) < 130 ? min(tall, 8) : tall) * LIFT,
      seed = rand(),
      c = house ? pick([0x3a2859, 0x412c4c, 0x4a2c52, 0x362450]) : pick(brick)
    let run = 0
    for (let k = 0; k < n; k++) {
      const [x, z] = p[k],
        [u, v] = p[(k + 1) % n],
        l = hypot(u - x, v - z)
      face(
        [
          [u, base, v],
          [x, base, z],
          [x, top, z],
          [u, top, v],
        ],
        c,
        WINDOWS,
        0,
        [
          run + l,
          0,
          run,
          0,
          run,
          (top - base) / LIFT,
          run + l,
          (top - base) / LIFT,
        ],
        seed,
      )
      run += l
    }
    if (house && n === 4) {
      const a =
        hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) >=
        hypot(p[2][0] - p[1][0], p[2][1] - p[1][1])
          ? 0
          : 1
      const q = [0, 1, 2, 3].map((k) => p[(k + a) % 4]),
        r =
          top +
          min(5, hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]) * 0.45) * LIFT
      const A: V = [(q[0][0] + q[3][0]) / 2, r, (q[0][1] + q[3][1]) / 2],
        B: V = [(q[1][0] + q[2][0]) / 2, r, (q[1][1] + q[2][1]) / 2]
      const P = (k: number): V => [q[k][0], top, q[k][1]],
        roof = pick([0x2a2153, 0x231a37, 0x3a2450, 0x201a41])
      face([P(1), P(0), A, B], roof, PLAIN, 0, [], 0)
      face([P(3), P(2), B, A], roof, PLAIN, 0, [], 0)
      face([P(0), P(3), A], c, PLAIN, 0, [], 0)
      face([P(2), P(1), B], c, PLAIN, 0, [], 0)
    } else {
      const shape = p.map(([x, z]) => new Vector2(x, z))
      const start = pos.length / 3
      for (const [x, z] of p) {
        pos.push(x, top, z)
        nor.push(0, 127, 0)
        col.push(0x24, 0x1d, 0x48, 0)
        fx.push(PLAIN, 0)
        uv.push(0, 0)
      }
      for (const [a, b, c] of ShapeUtils.triangulateShape(shape, []))
        idx.push(start + a, start + b, start + c)
      if (!house && tall > 17) {
        reset()
        const w = 7 + rand() * 7
        box(mx, top / LIFT, mz, w, 3.4, w * 0.8, 0x2a2153, 0x231d4b)
        if (tall > 34 && rand() > 0.5) {
          box(mx, top / LIFT + 3, mz, 0.7, 13, 0.7, 0x2a2153)
          box(
            mx,
            top / LIFT + 16,
            mz,
            1.5,
            1.2,
            1.5,
            0xff6d62,
            0xff6d62,
            LIGHT,
            1,
          )
        }
      }
    }
  }

  // Wisconsin State Capitol ------------------------------------------------
  // Wings point along the compass. State Street leaves from the west corner.
  const ink = 0x322041,
    stone = 0x76405b,
    warm = 0xffbb7f,
    pale = 0xffe5a2
  place(0, 0)
  oy = height(0, 0)
  box(0, -6, 0, 150, 7, 150, 0x3a2859, 0x2a2350)
  for (const along of [true, false]) {
    const bar = (
      a: number,
      y: number,
      b: number,
      w: number,
      h: number,
      d: number,
      c: number,
      roof = c,
      kind = PLAIN,
      glow = 0,
    ) =>
      along
        ? box(a, y, b, w, h, d, c, roof, kind, glow)
        : box(b, y, a, d, h, w, c, roof, kind, glow)
    bar(0, 0, 0, 133, 5, 42, stone, warm, PLAIN, 0.3)
    bar(0, 5, 0, 127, 13, 36, ink, stone, WINDOWS, 0.25)
    bar(0, 18, 0, 131, 2, 40, stone, stone, PLAIN, 0.5)
    bar(0, 20, 0, 131, 0.7, 40, warm, stone, PLAIN, 0.8)
    for (const k of [-1, 1]) {
      for (let i = -16; i <= 16; i += 4)
        bar(66 * k, 5, i, 1.9, 13, 1.9, pale, pale, PLAIN, 1)
      for (let i = 27; i < 64; i += 4.6)
        for (const q of [-19.4, 19.4])
          bar(i * k, 5, q, 1.7, 13, 1.7, warm, warm, PLAIN, 0.95)
      if (along) gable(52 * k, 20.6, 0, 30, 7, 40, 0x3a2450, true, warm, 0.62)
      else gable(0, 20.6, 52 * k, 40, 7, 30, 0x3a2450, false, warm, 0.62)
      for (let i = 0; i < 5; i++)
        bar(
          (68 + i * 2) * k,
          0,
          0,
          2,
          4.4 - i,
          34,
          0xb57272,
          0xcc9175,
          PLAIN,
          0.6,
        )
    }
  }
  ring(0, 18, 0, 27, 24, 10, stone, ink, 8, PLAIN, 0.3)
  ring(0, 28, 0, 16.4, 16.4, 17, ink, stone, 40, WINDOWS, 0.3)
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    box(18.6 * cos(a), 28, 18.6 * sin(a), 1.5, 16, 1.5, pale, pale, PLAIN, 1)
  }
  ring(0, 44, 0, 20.6, 20, 1.6, warm, stone, 40, PLAIN, 0.8)
  ring(0, 45.6, 0, 17, 16.6, 5, stone, warm, 40, PLAIN, 0.42)
  dome(0, 50.6, 0, 16, 18.5, 0x4a2c52, 48, 14, 0.12)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16 + 0.1
    for (let j = 0; j < 22; j++) {
      const t = (j * PI) / 46
      box(
        16.2 * cos(a) * cos(t),
        50.6 + 18.5 * sin(t),
        16.2 * sin(a) * cos(t),
        0.7,
        1.7,
        0.7,
        0xce7059,
        0xce7059,
        PLAIN,
        0.72,
      )
    }
  }
  ring(0, 68.6, 0, 5.4, 5.2, 1.4, warm, stone, 16, PLAIN, 0.8)
  ring(0, 70, 0, 2.6, 2.6, 6.5, 0xffc49d, 0, 12, LIGHT, 1)
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    box(3.9 * cos(a), 70, 3.9 * sin(a), 0.8, 6.5, 0.8, pale, pale, PLAIN, 1)
  }
  ring(0, 76.5, 0, 4.8, 1, 4, stone, warm, 14, PLAIN, 0.5)
  box(0, 80.5, 0, 1.5, 5.4, 1.5, 0xffce5c, 0xffce5c, LIGHT, 0.95)
  box(1, 84.6, 1.4, 0.7, 0.7, 3, 0xffce5c, 0xffce5c, LIGHT, 0.95)

  // Monona Terrace -----------------------------------------------------------
  place(338, 336, -PI / 4, 1.6)
  for (let i = -9; i <= 9; i++) {
    const a = (i / 9) * 1.5,
      r = 62
    const x = sin(a) * r,
      z = cos(a) * r * 0.62
    box(x, 0, z - 14, 8, 15, 30, stone, 0x603c5b, PLAIN, 0.2)
    box(x, 4, z + 1.4, 5, 8, 0.8, pale, pale, LIGHT, 0.95)
  }
  box(0, 0, -16, 124, 15, 34, stone, 0x603c5b, WINDOWS, 0.2)
  for (const q of [-34, 0, 34])
    ring(q, 15, 6, 6, 6, 1, warm, 0x533569, 18, PLAIN, 0.7)

  // Bascom Hall, facing east down the hill ---------------------------------
  const tan = 0xb57272,
    cream = 0xffc49d
  place(-1643, -70)
  box(0, -8, 0, 24, 24, 96, 0x603c5b, 0x362450, WINDOWS, 0.24)
  box(0, 16, 0, 26, 1.4, 98, tan, 0x362450, PLAIN, 0.6)
  for (const q of [-1, 1]) {
    box(1.5, -8, q * 39, 27, 27, 18, 0x72455f, 0x362450, WINDOWS, 0.3)
    box(1.5, 19, q * 39, 28, 1.2, 19, tan, 0x362450, PLAIN, 0.6)
  }
  box(4, -8, 0, 26, 28, 34, 0x72455f, 0x362450, WINDOWS, 0.3)
  gable(12, 20, 0, 15, 7.4, 38, 0x412c4c, true, cream, 0.75)
  box(18, 18, 0, 4, 2.2, 38, cream, cream, PLAIN, 0.85)
  for (let i = -15; i <= 15; i += 5)
    box(19, 2, i, 2, 16, 2, pale, pale, PLAIN, 1)
  for (let i = -12.5; i <= 12.5; i += 5)
    box(17.2, 2.6, i, 0.4, 4.6, 1.7, 0xffc49d, 0xffc49d, LIGHT, 0.95)
  for (let i = 0; i < 6; i++)
    box(
      22 + i * 1.4,
      -3,
      0,
      1.6,
      5 - i * 0.9,
      40 + i,
      0x935d6b,
      tan,
      PLAIN,
      0.4,
    )
  // Two walks climb the hill from Park Street.
  reset()
  for (let i = 0; i < 62; i++)
    for (const q of [-1, 1]) {
      const x = -1392 - i * 3.1,
        z = -66 + q * (31 - i * 0.24)
      box(
        x,
        height(x, z) / LIFT - 0.5,
        z,
        3.2,
        0.9,
        3,
        0x7f5767,
        0x935d6b,
        PLAIN,
        0.25,
      )
      if (i % 9 === 4) {
        box(x, height(x, z) / LIFT, z + q * 3, 0.35, 4.4, 0.35, 0x18163c)
        box(
          x,
          height(x, z) / LIFT + 4.4,
          z + q * 3,
          1,
          1,
          1,
          0xffe5a2,
          0xffe5a2,
          LIGHT,
          1,
        )
      }
    }
  // Abraham Lincoln.
  place(-1598, -70)
  box(0, 0, 0, 7, 1.4, 7, 0xa3676e, tan, PLAIN, 0.5)
  box(0, 1.4, 0, 3.6, 3, 3.4, 0xa3676e, tan, PLAIN, 0.6)
  box(-0.6, 4.4, 0, 1.7, 4, 2.4, 0x3f7f80, 0x3f7f80, PLAIN, 0.7)
  box(0.7, 4.4, 0, 2.2, 1.9, 1.8, 0x5f9f90, 0x5f9f90, PLAIN, 0.75)
  box(-0.4, 8.4, 0, 1, 1.4, 1, 0x7fc0a8, 0x7fc0a8, PLAIN, 0.8)
  // The hill's neighbours.
  place(-1399, 9)
  box(14, 0, -9, 8, 27, 8, tan, 0x412c4c, PLAIN, 0.4)
  ring(14, 27, -9, 6.4, 0, 10, 0x412c4c, 0, 4)
  box(18.3, 19, -9, 0.4, 4, 4, pale, pale, LIGHT, 1)
  place(-1377, -141)
  for (const [x, z] of [
    [-14, -16],
    [14, -16],
    [14, 16],
  ]) {
    ring(x, 0, z, 4.6, 4.6, 25, 0x8c3b45, 0, 14, WINDOWS, 0.3)
    ring(x, 25, z, 5.6, 0, 9, 0x412c4c, 0, 14)
  }
  // Van Hise is the tallest tower on campus. Van Vleck stands behind Bascom.
  place(-1849, -100, 0.06)
  box(0, 0, 0, 62, 73, 18, 0x442c5a, 0x2a2153, WINDOWS)
  box(0, 73, 0, 34, 5, 14, 0x362450)
  for (const q of [-31, 31]) box(q, 0, 0, 3, 75, 19, 0x603c5b)
  // Carillon Tower.
  place(-1663, -116)
  box(0, -2, 0, 7, 20, 7, tan, tan, PLAIN, 0.42)
  for (const [a, b] of [
    [-2.8, -2.8],
    [2.8, -2.8],
    [-2.8, 2.8],
    [2.8, 2.8],
  ])
    box(a, 18, b, 1.4, 6, 1.4, cream, cream, PLAIN, 0.6)
  // Louvred slots down each face and courses in the sandstone.
  for (const q of [-3.56, 3.56])
    for (const a of [-1.6, 0, 1.6]) {
      box(a, 4, q, 0.8, 12, 0.2, 0x302242, 0x302242, PLAIN, 0.9)
      box(q, 4, a, 0.2, 12, 0.8, 0x302242, 0x302242, PLAIN, 0.9)
    }
  for (let y = 0; y < 18; y += 3)
    box(0, y, 0, 7.4, 0.4, 7.4, 0x935d6b, 0x935d6b, PLAIN, 0.6)
  box(0, 18.4, 0, 3.4, 4.6, 3.4, 0xffc49d, 0xffc49d, LIGHT, 1)
  box(0, 24, 0, 8.4, 1.6, 8.4, cream, tan, PLAIN, 0.7)
  for (const a of [-3.4, 0, 3.4])
    for (const b of [-3.4, 0, 3.4])
      if (a || b) box(a, 25.6, b, 1.6, 1.5, 1.6, tan, tan, PLAIN, 0.6)

  // Washburn Observatory ----------------------------------------------------
  place(-1997, -164)
  box(2, -3, 0, 34, 10.5, 11, tan, 0x533569, WINDOWS, 0.4)
  box(2, 7.5, 0, 35.4, 0.9, 12.4, cream, 0x533569, PLAIN, 0.8)
  box(0, -3, 0, 13, 15, 13, tan, 0x533569, WINDOWS, 0.45)
  ring(0, 12, 0, 7, 7, 1.4, cream, 0, 28, PLAIN, 0.8)
  dome(0, 13.4, 0, 6.8, 6.6, 0xa189ba, 36, 10, 0.72)
  for (let j = 1; j < 12; j++) {
    const t = (j * PI) / 25
    box(
      sin(0.5) * 6.9 * cos(t),
      13.4 + 6.7 * sin(t),
      cos(0.5) * 6.9 * cos(t),
      1.7,
      1.3,
      1.7,
      0x201a41,
      0x201a41,
      PLAIN,
      0.9,
    )
  }
  for (const z of [-3, 0, 3])
    for (const x of [-10, 12]) box(x, 1, z + 0, 0.1, 0.1, 0.1, ink)

  // Memorial Union, the Terrace and the Red Gym -----------------------------
  place(-1273, -190)
  box(-6, -2, 0, 62, 19, 26, 0x874a66, 0x623d79, WINDOWS, 0.26)
  gable(-6, 17, 0, 63, 6, 27, 0x874a66, true, tan, 0.4)
  box(-6, -2, -3, 26, 23, 26, 0xa3676e, 0x623d79, WINDOWS, 0.28)
  gable(-6, 21, -3, 27, 6, 27, 0x935d6b, true, cream, 0.5)
  for (let i = -7; i <= 7; i++)
    box(
      -6 + i * 4.2,
      -0.4,
      abs(i) < 4 ? -16.3 : -13.4,
      1.2,
      4,
      0.5,
      0xffdaab,
      0xffdaab,
      LIGHT,
      0.95,
    )
  box(48, -2, 6, 44, 18, 34, 0x72455f, 0x442c5a, WINDOWS, 0.26)
  const spots: {
    x: number
    y: number
    z: number
    tile: number
    size: number
  }[] = []
  const terrace = height(-1262, -232)
  reset()
  for (let r = 0; r < 4; r++)
    box(
      -1262,
      (terrace - 1.2 - r * 0.9) / LIFT,
      -219 - r * 9.4,
      118,
      1.8,
      10,
      0x603c5b,
      r % 2 ? 0x72455f : 0x7f5767,
      PLAIN,
      0.22,
    )
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 27; i++) {
      if (rand() < 0.22) continue
      const x = -1318 + i * 4.3 + rand() * 1.8,
        z = -215 - r * 7.4 - rand() * 2
      spots.push({
        x,
        y: terrace + 0.9 * LIFT - ((-214 - z) / 9.4) * 0.9,
        z,
        tile: rand() < 0.2 ? 11 : 8 + ((i + r * 2) % 3),
        size: rand() < 0.2 ? 3 : 2.7,
      })
    }
  const lamps: V[] = []
  for (let i = 0; i < 9; i++)
    for (const z of [-216, -251])
      lamps.push([-1320 + i * 14.4, terrace + 6.4 * LIFT, z])
  for (const [x, y, z] of lamps) {
    box(x, terrace / LIFT, z, 0.3, 6.4, 0.3, 0x2a2153)
    box(x, y / LIFT, z, 0.9, 0.9, 0.9, pale, pale, LIGHT, 1)
  }
  for (let i = 0; i < 8; i++)
    for (const z of [-216, -251])
      for (let k = 1; k < 9; k++) {
        const t = k / 9
        box(
          -1320 + (i + t) * 14.4,
          (terrace + 6.4 * LIFT - t * (1 - t) * 11) / LIFT,
          z,
          0.42,
          0.42,
          0.42,
          0xffdaab,
          0xffdaab,
          LIGHT,
          1,
        )
      }
  box(-1236, 0.7, -276, 5, 0.9, 44, 0x603c5b, 0x7f5767, PLAIN, 0.2)
  box(-1236, 0.7, -297, 26, 0.9, 5, 0x603c5b, 0x7f5767, PLAIN, 0.2)
  place(-1174, -177)
  const red = 0x8c3b45
  box(0, -2, 0, 56, 17, 32, red, 0x442c5a, WINDOWS, 0.36)
  gable(0, 15, 0, 48, 7, 26, 0x362450, true, red, 0.3)
  for (const x of [-28, 28])
    for (const z of [-15, 15]) {
      ring(x, -2, z, 4.6, 4.6, 24, red, 0x442c5a, 16, WINDOWS, 0.4)
      for (let i = 0; i < 8; i++)
        box(
          x + 4.4 * cos((tau * i) / 8),
          22,
          z + 4.4 * sin((tau * i) / 8),
          1.6,
          1.8,
          1.6,
          0xb55a55,
          0xb55a55,
          PLAIN,
          0.45,
        )
    }
  for (const x of [-9, 9])
    ring(x, -2, 16, 3.4, 3.4, 22, red, 0x442c5a, 14, PLAIN, 0.4)

  // Camp Randall, a horseshoe that opens toward the Field House --------------
  const fx0 = -2320,
    fz = 520,
    ground = height(fx0, fz)
  place(fx0, fz, 0, ground)
  box(0, 0.1, 0, 60, 0.5, 124, 0x2a6a4a, 0x2f7a52, PLAIN, 0.55)
  for (let i = 0; i < 10; i += 2)
    box(0, 0.4, -41 + i * 9.14, 48, 0.3, 9.14, 0x3a8a5a, 0x3a8a5a, PLAIN, 0.6)
  for (let i = 0; i <= 10; i++)
    box(0, 0.6, -45.7 + i * 9.14, 48, 0.2, 0.9, 0xfee9bd, 0xfee9bd, PLAIN, 0.95)
  for (const q of [-1, 1]) {
    box(0, 0.6, q * 50.3, 48, 0.2, 9, 0xb8283a, 0xb8283a, PLAIN, 0.8)
    box(q * 24, 0.65, 0, 0.8, 0.2, 110, 0xfee9bd, 0xfee9bd, PLAIN, 0.95)
    box(0, 1, q * 56, 0.6, 4, 0.6, 0xffce5c, 0xffce5c, LIGHT, 1)
    box(0, 4.6, q * 56, 7, 0.5, 0.5, 0xffce5c, 0xffce5c, LIGHT, 1)
    for (const p of [-1, 1])
      box(p * 3.4, 5, q * 56, 0.5, 8, 0.5, 0xffce5c, 0xffce5c, LIGHT, 1)
  }
  const crowd: number[] = []
  const rows = 30
  // Seats follow a rounded rectangle, sampled as points around the bowl.
  const lap = (r: number, t: number): [number, number] => {
    const a = t * tau,
      w = 33 + r * 1.75,
      d = 64 + r * 1.5,
      p = 0.55
    const c = cos(a),
      s = sin(a)
    return [Math.sign(c) * abs(c) ** p * w, Math.sign(s) * abs(s) ** p * d]
  }
  const seat = (r: number, x: number, z: number) => {
    const south = smooth(58, 74, z)
    return (
      (2 + r * 0.82 + (x > 30 && r > 17 ? (r - 17) * 0.75 : 0)) *
      (1 - south * 0.62)
    )
  }
  const around = 88
  for (let r = 0; r < rows; r += 2)
    for (let i = 0; i < around; i++) {
      const [x0, z0] = lap(r, i / around),
        [x1, z1] = lap(r, (i + 1) / around),
        [x2, z2] = lap(r + 2, (i + 1) / around),
        [x3, z3] = lap(r + 2, i / around)
      quad(
        [x0, seat(r, x0, z0), z0],
        [x3, seat(r + 2, x3, z3), z3],
        [x2, seat(r + 2, x2, z2), z2],
        [x1, seat(r, x1, z1), z1],
        r % 4 ? 0x4a2c52 : 0x533569,
        PLAIN,
        0.2,
      )
      if (r === rows - 2)
        quad(
          [x2, -3, z2],
          [x3, -3, z3],
          [x3, seat(rows, x3, z3) + 1.5, z3],
          [x2, seat(rows, x2, z2) + 1.5, z2],
          0x603c5b,
          WINDOWS,
          0.2,
          9,
          24,
          0.4,
        )
    }
  for (let r = 0; r < rows; r++) {
    const count = floor(190 + r * 6)
    for (let i = 0; i < count; i++) {
      const [x, z] = lap(r + 0.5, (i + rand() * 0.6) / count)
      if (rand() < 0.1) continue
      crowd.push(
        fx0 + x,
        ground + (seat(r + 0.5, x, z) + 0.9) * LIFT,
        fz + z,
        rand(),
      )
    }
  }
  box(-92, 0, 0, 12, 38, 100, 0x72455f, 0x442c5a, WINDOWS, 0.3)
  place(fx0, 676, 0, ground)
  box(0, 0, 0, 58, 16, 60, red, 0x442c5a, WINDOWS, 0.36)
  gable(0, 16, 0, 58, 9, 60, 0x362450, false, 0xb55a55, 0.4)
  place(fx0, 628, 0, ground)
  box(0, 9, 0, 62, 22, 3, 0x201a41, 0xb8283a)
  box(0, 11, -1.8, 58, 18, 0.6, 0x3d1230, 0x3d1230, PLAIN, 1)
  const letters = (text: string, x: number, y: number, px: number) => {
    text.split("").forEach((ch, n) => {
      const g = glyphs[ch]
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 3; i++)
          if ((parseInt(g[j], 8) >> (2 - i)) & 1)
            box(
              x - (n * 4 + i) * px,
              y - j * px,
              -2.4,
              px,
              px,
              0.4,
              0xfee9bd,
              0xfee9bd,
              LIGHT,
              1,
            )
    })
  }
  letters("ON", 5, 27, 1.35)
  letters("WISCONSIN", 23, 18.4, 1.35)
  const beams: V[] = []
  for (const x of [-92, 104])
    for (const z of [-66, 58]) {
      place(fx0 + x, fz + z, 0, ground)
      box(0, 0, 0, 2, 50, 2, 0x442c5a)
      box(0, 48, 0, 2.4, 8, 20, 0xfee9bd, 0xfee9bd, LIGHT, 1)
      beams.push([fx0 + x, ground + 52 * LIFT, fz + z])
    }
  // Kohl Center.
  place(-1035, 587)
  ring(0, -2, 0, 62, 62, 19, 0x603c5b, 0, 44, WINDOWS, 0.3)
  dome(0, 17, 0, 64, 15, 0x935d6b, 44, 8, 0.34)
  ring(0, 31.4, 0, 8, 7, 2, cream, tan, 20, PLAIN, 0.7)
  // Orpheum's vertical sign on State Street.
  place(-384, -21)
  box(0, 6, 0, 1.4, 19, 3.4, 0x8c2f44, 0x8c2f44, LIGHT, 0.9)
  for (let i = 0; i < 6; i++)
    box(0, 7.6 + i * 2.9, 0, 1.8, 1.7, 2, pale, pale, LIGHT, 1)
  // String lights and shopfronts along State Street.
  reset()
  for (let x = -150; x > -1090; x -= 11)
    for (const q of [-1, 1]) {
      const z = -5 - 0.0135 * abs(x) + q * 9.6,
        y = height(x, z) / LIFT
      box(
        x,
        y + 0.4,
        z,
        6.6,
        2.7,
        0.5,
        pick([0xffc49d, 0xffdaab, 0xffb284, 0x8fd8cf, 0xf58c79]),
        0,
        LIGHT,
        0.95,
      )
      if (rand() > 0.6)
        box(
          x + 3,
          y + 4,
          z - q * 0.8,
          0.6,
          2.4,
          2,
          pick([0xff5f73, 0x8fe3d6, 0xffd166]),
          0,
          LIGHT,
          1,
        )
    }

  // Trees become painted sprites.
  const kept: number[] = []
  const clear: [number, number, number][] = [
    [-1960, -185, 62],
    [-1663, -116, 34],
    [-1666, -190, 46],
    [-1598, -70, 30],
    [-1262, -232, 30],
    [-1974, -112, 38],
    [-1625, -172, 32],
  ]
  for (let i = 0; i < treeCount; i++, at += 6) {
    const x = view.getInt16(at, true) / 4,
      z = view.getInt16(at + 2, true) / 4
    if (clear.some(([a, b, r]) => hypot(x - a, z - b) < r)) continue
    const pine = view.getUint8(at + 5)
    kept.push(
      x,
      height(x, z) - 0.6,
      z,
      (view.getUint8(at + 4) / 10) * 1.45,
      pine ? floor(rand() * 3) : 3 + floor(rand() * 5),
    )
  }
  for (const p of spots) kept.push(p.x, p.y, p.z, p.size, p.tile)
  // A few people out on the hill and the terrace.
  for (let i = 0; i < 90; i++) {
    const t = rand(),
      hill = i < 40
    const x = hill ? -1580 + t * 190 : -1320 + t * 116,
      z = hill ? -70 + (rand() - 0.5) * 46 : -217 - rand() * 34
    kept.push(
      x,
      hill ? height(x, z) : terrace + 1,
      z,
      2.5,
      12 + floor(rand() * 3),
    )
  }
  return {
    position: new Float32Array(pos),
    normal: new Int8Array(nor),
    color: new Uint8Array(col),
    uv: new Float32Array(uv),
    fx: new Uint8Array(fx),
    index: new Uint32Array(idx),
    ground: new Float32Array(gp),
    groundIndex: new Uint32Array(gi),
    sprites: new Float32Array(kept),
    crowd: new Float32Array(crowd),
    beams,
    stadium: [fx0, ground, fz] as V,
    height,
  }
}
