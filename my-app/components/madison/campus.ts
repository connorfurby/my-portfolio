// Madison, modelled in code. One unit is roughly four metres and the map is
// compressed so the Capitol, State Street and campus fit in a single flight.
// x runs west (negative) to east, z runs north (Mendota) to south (Monona).
type V = [number, number, number]
const { sin, cos, PI, floor, min, max, abs, sqrt, hypot, exp } = Math
const tau = PI * 2

// Surface kinds read by the shader in engine.ts.
export const PLAIN = 0,
  WINDOWS = 1,
  LIGHT = 2,
  LEAF = 3

const smooth = (a: number, b: number, v: number) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const northShore = (x: number) =>
  -25 -
  11 * smooth(-58, -78, x) +
  5 * smooth(-160, -185, x) -
  30 * smooth(60, 120, x) +
  1.4 * sin(x * 0.21) +
  0.8 * sin(x * 0.57)
export const southShore = (x: number) =>
  27 +
  70 * smooth(-62, -92, x) +
  34 * smooth(58, 118, x) +
  1.6 * sin(x * 0.17 + 2) +
  0.7 * sin(x * 0.63)
// Picnic Point reaches into Lake Mendota as a thin wooded finger.
function picnic(x: number, z: number) {
  const t = min(1, max(0, (-z - 34) / 46))
  const cx = -176 + 30 * t + 4 * sin(t * 5)
  return z < -26 && z > -82 ? 4.6 - 1.6 * t - abs(x - cx) : -9
}
export function height(x: number, z: number) {
  const inland = max(
    min(z - northShore(x), southShore(x) - z),
    picnic(x, z) * 1.2,
  )
  const shore = smooth(0, 2.6, inland) * 1.5 - 0.9 * (inland < 0 ? 1 : 0)
  const bascom =
    11.5 *
    smooth(-93, -119, x) *
    (1 - smooth(-138, -158, x)) *
    exp(-((z / 17) ** 4))
  const observatory = 7 * exp(-(((x + 152) / 13) ** 2) - ((z + 17) / 11) ** 2)
  return shore + (inland > 0 ? max(bascom, observatory) : 0)
}

const glyphs: Record<string, string> = {
  A: "757755",
  C: "744447",
  I: "722227",
  N: "577775",
  O: "755557",
  S: "744717",
  T: "722222",
  E: "744647",
  W: "555775",
  M: "577555",
  D: "655556",
  U: "555557",
}

export function buildCampus() {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    uv: number[] = [],
    fx: number[] = [],
    idx: number[] = []
  let s = 1848 // The year the university was founded.
  const rand = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  const pick = <T>(a: T[]) => a[floor(rand() * a.length)]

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
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = d[0] - a[0],
      vy = d[1] - a[1],
      vz = d[2] - a[2]
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx
    if (!nx && !ny && !nz) {
      const wx = c[0] - a[0],
        wy = c[1] - a[1],
        wz = c[2] - a[2]
      nx = wy * vz - wz * vy
      ny = wz * vx - wx * vz
      nz = wx * vy - wy * vx
    }
    const l = hypot(nx, ny, nz) || 1
    const n = pos.length / 3
    for (const p of [a, b, c, d]) {
      pos.push(p[0], p[1], p[2])
      nor.push((nx / l) * 127, (ny / l) * 127, (nz / l) * 127)
      col.push((rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255)
      fx.push(kind, min(255, glow * 255), seed * 255)
    }
    uv.push(0, 0, w, 0, w, h, 0, h)
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  // An upright box. x and z are the centre, y is the base.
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
      seed = kind === WINDOWS ? rand() : 0
    const roofKind = kind === WINDOWS ? PLAIN : kind
    quad([l, t, f], [r, t, f], [r, t, b], [l, t, b], roof, roofKind, glow)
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
  // Frustum between two radii, with an optional cap.
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    R: number,
    h: number,
    rgb: number,
    cap = 0,
    n = 16,
    kind = PLAIN,
    glow = 0,
  ) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      const A: V = [x + r * cos(a), y, z + r * sin(a)],
        B: V = [x + r * cos(b), y, z + r * sin(b)],
        C: V = [x + R * cos(b), y + h, z + R * sin(b)],
        D: V = [x + R * cos(a), y + h, z + R * sin(a)]
      quad(B, A, D, C, rgb, kind, glow)
      if (cap && R > 0)
        quad([x, y + h, z], [x, y + h, z], C, D, cap, kind, glow)
    }
  }
  function dome(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    rgb: number,
    n = 20,
    bands = 6,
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
  // Pitched roof. along = 1 runs the ridge on x, 0 on z.
  function gable(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    along: 0 | 1,
    end = rgb,
    glow = 0,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h
    if (along) {
      quad([l, y, f], [r, y, f], [r, t, z], [l, t, z], rgb)
      quad([r, y, b], [l, y, b], [l, t, z], [r, t, z], rgb)
      quad([r, y, f], [r, y, b], [r, t, z], [r, t, z], end, PLAIN, glow)
      quad([l, y, b], [l, y, f], [l, t, z], [l, t, z], end, PLAIN, glow)
    } else {
      quad([r, y, f], [r, y, b], [x, t, b], [x, t, f], rgb)
      quad([l, y, b], [l, y, f], [x, t, f], [x, t, b], rgb)
      quad([l, y, f], [r, y, f], [x, t, f], [x, t, f], end, PLAIN, glow)
      quad([r, y, b], [l, y, b], [x, t, b], [x, t, b], end, PLAIN, glow)
    }
  }
  function tree(
    x: number,
    z: number,
    h: number,
    pine = false,
    fall = true,
    full = false,
  ) {
    const y = height(x, z) - 0.1
    if (y < 0.4) return
    if (pine) {
      const c = pick([0x1f3a45, 0x1c2f44, 0x28434a])
      ring(x, y + h * 0.12, z, h * 0.27, h * 0.1, h * 0.45, c, 0, 6, LEAF)
      ring(x, y + h * 0.45, z, h * 0.2, 0, h * 0.55, c, 0, 6, LEAF)
      return
    }
    const c = fall
      ? pick([0xe8743f, 0xd9503f, 0xf0a045, 0xb93f4a, 0xf3b95a, 0x8a5a4a])
      : pick([0x3f6a58, 0x4c7a5a, 0x35585a])
    box(x, y, z, h * 0.07, h * 0.5, h * 0.07, 0x3a2538)
    if (full) {
      // Close to the camera the crown is a loose cloud of leaf voxels.
      for (let i = 0; i < 46; i++) {
        const a = rand() * tau,
          v = rand() * 2 - 1,
          r = h * 0.31 * Math.cbrt(rand()) * sqrt(1 - v * v * 0.72),
          q = h * (0.1 + rand() * 0.07),
          shade = 0.74 + 0.3 * (v * 0.5 + 0.5) + rand() * 0.12
        const mixed =
          (min(255, floor(((c >> 16) & 255) * shade)) << 16) |
          (min(255, floor(((c >> 8) & 255) * shade)) << 8) |
          min(255, floor((c & 255) * shade))
        box(
          x + r * cos(a),
          y + h * (0.62 + v * 0.24),
          z + r * sin(a),
          q,
          q,
          q,
          mixed,
          mixed,
          LEAF,
          0.3,
        )
      }
      return
    }
    ring(x, y + h * 0.3, z, h * 0.16, h * 0.32, h * 0.24, c, 0, 7, LEAF)
    ring(x, y + h * 0.54, z, h * 0.32, h * 0.1, h * 0.36, c, c, 7, LEAF)
  }
  // Small voxel lettering on a wall that faces -z, +z, +x.
  function letters(
    text: string,
    x: number,
    y: number,
    z: number,
    px: number,
    rgb: number,
    face: "x" | "north" | "south",
    vertical = false,
  ) {
    let row = 0,
      column = 0
    for (const ch of text) {
      const g = glyphs[ch]
      if (g)
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 3; i++) {
            if (!((parseInt(g[j], 8) >> (2 - i)) & 1)) continue
            const u = (column + i) * px,
              v = y - (row + j) * px
            if (face === "x") box(x, v, z - u, 0.12, px, px, rgb, rgb, LIGHT, 1)
            else
              box(
                face === "south" ? x + u : x - u,
                v,
                z,
                px,
                px,
                0.12,
                rgb,
                rgb,
                LIGHT,
                1,
              )
          }
      if (vertical) row += 7
      else column += ch === " " ? 2 : 4
    }
  }
  function lamp(x: number, z: number, h = 2.6) {
    const y = height(x, z)
    box(x, y, z, 0.12, h, 0.12, 0x1a1530)
    box(x, y + h, z, 0.42, 0.42, 0.42, 0xffdf9e, 0xffdf9e, LIGHT, 1)
  }
  function strand(a: V, b: V, sag: number, n: number, rgb = 0xffd58a) {
    for (let i = 0; i <= n; i++) {
      const t = i / n
      box(
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
        a[2] + (b[2] - a[2]) * t,
        0.16,
        0.16,
        0.16,
        rgb,
        rgb,
        LIGHT,
        1,
      )
    }
  }

  // Ground -----------------------------------------------------------------
  const step = 2
  for (let x = -214; x < 150; x += step)
    for (let z = -96; z < 110; z += step) {
      const a = height(x, z),
        b = height(x + step, z),
        c = height(x + step, z + step),
        d = height(x, z + step)
      if (max(a, b, c, d) < 0) continue
      const top = min(a, b, c, d)
      const onHill = x < -92 && x > -122 && abs(z) < 9
      const wild = x < -140 || z > 74 || x > 92
      const rgb =
        top < 0.6
          ? 0x8a6470
          : onHill
            ? (x / 2 + z / 2) % 2 === 0
              ? 0x5fa069
              : 0x55955f
            : wild
              ? 0x2c4650
              : x < -80
                ? 0x3f6655
                : 0x3d3358
      quad(
        [x, d, z + step],
        [x + step, c, z + step],
        [x + step, b, z],
        [x, a, z],
        rgb,
      )
    }

  // Capitol ----------------------------------------------------------------
  const stone = 0xf4d8c4,
    trim = 0xffeed6,
    slate = 0xb58d95
  box(0, 1.4, 0, 34, 0.6, 34, 0x5b7a5e, 0x4b7a5c)
  box(0, 1.6, 0, 6, 0.6, 34, 0xb99aa2)
  box(0, 1.62, 0, 34, 0.6, 6, 0xb99aa2)
  for (const ax of [1, 0]) {
    const bar = (
      along: number,
      y: number,
      across: number,
      w: number,
      h: number,
      d: number,
      c: number,
      roof = c,
      kind = PLAIN,
      glow = 0.18,
    ) =>
      box(
        ax ? along : across,
        y,
        ax ? across : along,
        ax ? w : d,
        h,
        ax ? d : w,
        c,
        roof,
        kind,
        glow,
      )
    bar(0, 2, 0, 29, 2.2, 8.6, stone, trim)
    bar(0, 4.2, 0, 27, 4.6, 7, stone, slate, WINDOWS, 0.18)
    bar(0, 8.8, 0, 28.4, 0.8, 8.2, trim, slate, PLAIN, 0.3)
    for (const k of [-1, 1]) {
      for (let i = -3; i <= 3; i += 1.2)
        bar(13.9 * k, 4.2, i, 0.55, 4.6, 0.55, trim, trim, PLAIN, 0.55)
      for (let i = 6; i < 14; i += 1.6)
        for (const q of [-3.8, 3.8])
          bar(i * k, 4.2, q, 0.45, 4.6, 0.45, trim, trim, PLAIN, 0.4)
      for (let i = 0; i < 4; i++)
        bar((15 + i * 0.6) * k, 2 - i * 0.02, 0, 0.6, 1.9 - i * 0.5, 7, trim)
      gable(
        ax ? 11 * k : 0,
        9.6,
        ax ? 0 : 11 * k,
        ax ? 6.5 : 8,
        2.1,
        ax ? 8 : 6.5,
        slate,
        ax ? 1 : 0,
        trim,
        0.4,
      )
    }
  }
  ring(0, 9, 0, 8, 7, 3, stone, trim, 8, PLAIN, 0.25)
  ring(0, 12, 0, 5.4, 5.4, 6.2, 0x8c6f86, trim, 20, WINDOWS, 0.3)
  for (let i = 0; i < 20; i++) {
    const a = (tau * i) / 20
    box(6.1 * cos(a), 12, 6.1 * sin(a), 0.6, 6, 0.6, trim, trim, PLAIN, 0.7)
  }
  ring(0, 18, 0, 6.9, 6.7, 1, trim, trim, 24, PLAIN, 0.45)
  ring(0, 19, 0, 5.8, 5.6, 1.8, stone, trim, 24, PLAIN, 0.35)
  dome(0, 20.8, 0, 5.5, 7.2, 0xf6dccb, 24, 7, 0.34)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    for (let j = 0; j < 9; j++) {
      const t = (j * PI) / 20
      box(
        5.62 * cos(a) * cos(t),
        20.8 + 7.2 * sin(t),
        5.62 * sin(a) * cos(t),
        0.3,
        0.85,
        0.3,
        trim,
        trim,
        PLAIN,
        0.6,
      )
    }
  }
  ring(0, 27.6, 0, 1.6, 1.5, 0.6, trim, trim, 10, PLAIN, 0.5)
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6
    box(1.1 * cos(a), 28.2, 1.1 * sin(a), 0.3, 1.8, 0.3, trim, trim, PLAIN, 0.8)
  }
  box(0, 28.2, 0, 1, 1.8, 1, 0xffd98a, 0xffd98a, LIGHT, 1)
  ring(0, 30, 0, 1.5, 0.35, 1.1, stone, trim, 10, PLAIN, 0.4)
  // The gilded statue on the dome points toward Lake Monona.
  box(0, 31.1, 0, 0.5, 1.5, 0.5, 0xffce5c, 0xffce5c, LIGHT, 0.85)
  box(0.3, 32, 0.45, 0.2, 0.2, 0.9, 0xffce5c, 0xffce5c, LIGHT, 0.85)

  // Downtown. Nothing rises past the base of the Capitol's dome.
  const brick = [
    0x9a5a60, 0x7a4c6a, 0xa8705f, 0x5f4a78, 0x6d5688, 0xb98a72, 0x4e4470,
    0x8a4f63,
  ]
  function tower(x: number, z: number, w: number, d: number, h: number) {
    const y = max(0.8, height(x, z) - 0.4)
    const c = pick(brick)
    box(x, y, z, w, h, d, c, 0x4a3b63, WINDOWS)
    box(x, y + h, z, w + 0.3, 0.35, d + 0.3, 0xc68b8a, 0x54446c)
    box(x + w * 0.15, y + h + 0.3, z - d * 0.1, w * 0.4, 0.9, d * 0.4, 0x5b4872)
    if (h > 10 && rand() > 0.7) {
      box(x, y + h + 1, z, 0.16, 3, 0.16, 0x2a2046)
      box(x, y + h + 4, z, 0.3, 0.3, 0.3, 0xff6d62, 0xff6d62, LIGHT, 1)
    }
  }
  for (let x = -58; x <= 88; x += 7.6)
    for (const z of [-19.4, -13, 14, 20.6]) {
      if (abs(x) < 20 && (abs(z) < 19 || z > 0)) continue
      const near = 1 - min(1, abs(x) / 90)
      tower(
        x + rand(),
        z + rand(),
        5 + rand() * 1.6,
        4.4 + rand(),
        3.4 + rand() * 8.2 * (0.45 + near * 0.7),
      )
    }
  for (let x = 22; x <= 88; x += 7.4)
    for (const z of [-5.5, 5.5])
      tower(x, z, 5.4, 5, 3.6 + rand() * 7 * (1.2 - x / 110))
  // Monona Terrace, the long curved convention centre on the south shore.
  for (let i = -6; i <= 6; i++) {
    const zz = 29.5 + 3.6 * sqrt(1 - (i / 7) ** 2)
    box(i * 2, 0.2, zz - 2.5, 2, 2.6, 5, 0xe2c3b4, 0xcbaab0, PLAIN, 0.12)
    box(i * 2, 0.9, zz + 0.05, 1.3, 1.1, 0.12, 0xffc77f, 0xffc77f, LIGHT, 0.9)
  }

  // State Street -------------------------------------------------------------
  box(-49, 1.52, 0, 64, 0.08, 4.4, 0x57496b, 0x5f5074)
  for (let x = -18; x > -80; x -= 1.6)
    box(x, 1.58, 0, 0.7, 0.05, 0.14, 0xe9c79a, 0xe9c79a, PLAIN, 0.2)
  for (const side of [-1, 1]) {
    box(-49, 1.5, side * 3.4, 64, 0.2, 2.4, 0x8a7288, 0x927a90)
    let x = -19
    while (x > -76) {
      const w = 3.4 + rand() * 2.4,
        h = 3.6 + rand() * 4.4,
        c = pick(brick),
        cx = x - w / 2,
        front = side * 4.7
      box(cx, 1.4, side * 7.4, w, h, 5.4, c, 0x4a3b63, WINDOWS)
      box(
        cx,
        1.4 + h,
        side * 7.3,
        w + 0.1,
        0.4,
        5.9,
        pick([trim, 0xcf8f7f, 0x6a5380]),
      )
      box(
        cx,
        1.6,
        front - side * 0.06,
        w * 0.8,
        1.35,
        0.12,
        pick([0xffca7a, 0xffe0a0, 0xff9f7c, 0x9ee6df]),
        0,
        LIGHT,
        0.95,
      )
      // Striped awnings.
      const a = pick([0xd43f4b, 0x2f8f86, 0xf2b45c, 0xb64a77])
      for (let k = 0; k < 6; k++)
        box(
          cx - w * 0.4 + ((k + 0.5) * w * 0.8) / 6,
          3.02,
          front - side * 0.55,
          (w * 0.8) / 6,
          0.28,
          1.1,
          k % 2 ? 0xfff0dc : a,
          k % 2 ? 0xfff0dc : a,
          PLAIN,
          0.25,
        )
      if (rand() > 0.45) {
        const sign = pick([0xff5f6d, 0x7af0dc, 0xffcf6b, 0xff9ad0])
        box(
          cx + w * 0.42,
          3.9,
          front - side * 0.5,
          0.14,
          1 + rand(),
          0.8,
          sign,
          sign,
          LIGHT,
          1,
        )
      }
      x -= w + 0.12
    }
    for (let k = -22; k > -80; k -= 6.4) {
      lamp(k, side * 2.7, 2.5)
      tree(k - 3.2, side * 3.5, 3.2 + rand(), false, true, true)
    }
  }
  // A theatre marquee, in lights.
  box(-34, 4.4, 4.1, 0.5, 6.4, 1.5, 0x7d2236, 0x7d2236, PLAIN, 0.4)
  letters("STATE", -33.7, 10.2, 4.6, 0.17, 0xffe7a8, "x", true)
  box(-34, 3.3, 3.7, 4.6, 0.8, 2, 0xffe0a0, 0x7d2236, LIGHT, 0.95)
  for (let k = -26; k > -78; k -= 7.5)
    strand([k, 5.6, -4.6], [k - 3, 5.6, 4.6], 0.8, 12)

  // Library Mall and the two unions of brick at its edge.
  box(-85, 1.45, 0, 11, 0.12, 15, 0x9c8396, 0xa58c9c)
  ring(-85, 1.5, 0, 2.1, 2.1, 0.6, 0xd9bfb6, 0x6fb6d8, 14)
  box(-80, 1.2, 17, 13, 9, 10, 0xb39a96, 0x5b4a6b, WINDOWS)
  box(-79, 1.2, -11.8, 9, 5, 5, 0xe3cbbb, 0x7a6078, WINDOWS, 0.2)
  for (let i = -3; i <= 3; i += 1.2)
    box(-79 + i, 1.6, -9, 0.45, 4.2, 0.45, trim, trim, PLAIN, 0.4)

  // The Red Gym, with its castle turrets.
  const red = 0xb2484a
  box(-64, 1, -24.5, 15, 6.4, 8, red, 0x5b3a54, WINDOWS)
  gable(-64, 7.4, -24.5, 13, 2.8, 7, 0x4a3350, 1, red)
  for (const tx of [-71.5, -56.5])
    for (const tz of [-28.3, -20.7]) {
      ring(tx, 1, tz, 1.6, 1.6, 9, red, 0x4a3350, 10)
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6
        box(tx + 1.5 * cos(a), 10, tz + 1.5 * sin(a), 0.7, 0.8, 0.7, 0xc65c56)
      }
      box(
        tx,
        6,
        tz + (tz < -24 ? -1.6 : 1.6),
        0.5,
        1.2,
        0.12,
        0xffc77f,
        0xffc77f,
        LIGHT,
        1,
      )
    }

  // Memorial Union and the Terrace ---------------------------------------
  const cream = 0xeccaa6
  box(-91, 1, -17.5, 27, 7, 8, cream, 0x8a4a4e, WINDOWS, 0.15)
  gable(-91, 8, -17.5, 27.6, 2.4, 8.6, 0xa85550, 1, cream)
  box(-91, 1, -18.5, 10, 9, 10.4, cream, 0x8a4a4e, WINDOWS, 0.2)
  gable(-91, 10, -18.5, 10.6, 2.6, 11, 0xb05a52, 1, cream)
  for (let i = -5; i <= 5; i++) {
    box(
      -91 + i * 2.3,
      1.5,
      -22.1 - (abs(i) < 3 ? 1.7 : 0),
      1.3,
      2.7,
      0.14,
      0xffcf86,
      0xffcf86,
      LIGHT,
      0.95,
    )
    box(
      -91 + i * 2.3 + 1.15,
      1.4,
      -22.3 - (abs(i) < 3 ? 1.7 : 0),
      0.4,
      3.2,
      0.4,
      trim,
      trim,
      PLAIN,
      0.4,
    )
  }
  for (let i = 0; i < 4; i++)
    box(
      -90,
      0.9 - i * 0.18,
      -26.5 - i * 2.4,
      34,
      0.9,
      3.4,
      0xa88a90,
      i % 2 ? 0xb69aa0 : 0xc0a4a6,
    )
  box(-88, 0.35, -42, 2.2, 0.35, 15, 0x8f6a60, 0xb08672)
  for (let i = 0; i < 6; i++)
    for (const q of [-1, 1])
      box(-88 + q * 0.9, -0.8, -36 - i * 2.4, 0.22, 2, 0.22, 0x4a3440)
  // The sunburst chairs: a fan of rays above a round seat.
  const burst = [0xffc531, 0xff7a2f, 0x3fae5a]
  function chair(x: number, y: number, z: number, turn: number, c: number) {
    const cx = cos(turn),
      sx = sin(turn)
    // Points on the reclined back: u across, v up from the hub of the sunburst.
    const at = (u: number, v: number): V => {
      const w = -0.42 - v * 0.24
      return [x + u * cx - w * sx, y + 0.62 + v, z + u * sx + w * cx]
    }
    const fan = (a: number, b: number, r: number, R: number) =>
      quad(
        at(sin(a) * r, cos(a) * r),
        at(sin(b) * r, cos(b) * r),
        at(sin(b) * R, cos(b) * R),
        at(sin(a) * R, cos(a) * R),
        c,
        PLAIN,
        0.42,
      )
    for (let i = 0; i < 8; i++) {
      const a = -1.75 + (i * 3.5) / 8
      fan(a, a + 3.5 / 8, 0.86, 1.08)
      fan(a, a + 3.5 / 8, 0, 0.26)
    }
    for (let i = 0; i < 7; i++) {
      const a = -1.5 + i * 0.5
      fan(a - 0.1, a + 0.1, 0.2, 0.9)
    }
    ring(x, y + 0.52, z, 0.62, 0.66, 0.12, c, c, 10, PLAIN, 0.4)
    for (const q of [-1, 1]) {
      const px = x + q * 0.42 * cx,
        pz = z + q * 0.42 * sx
      box(px + 0.34 * sx, y, pz - 0.34 * cx, 0.09, 0.56, 0.09, c)
      box(px - 0.34 * sx, y, pz + 0.34 * cx, 0.09, 0.56, 0.09, c)
    }
  }
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 11; i++) {
      const x = -103.5 + i * 2.75 + (r % 2) * 1.2,
        z = -26.3 - r * 2.4,
        y = 1.8 - r * 0.18
      if (abs(x + 88) < 1.3 && r > 1) continue
      if (rand() < 0.36) {
        ring(x, y + 0.72, z, 0.72, 0.72, 0.1, 0xfff0dc, 0xfff0dc, 8, PLAIN, 0.2)
        box(x, y, z, 0.12, 0.72, 0.12, 0x3a2b45)
        if (rand() < 0.6)
          box(x, y + 0.82, z, 0.2, 0.26, 0.2, 0xffc97a, 0xffc97a, LIGHT, 1)
      } else
        chair(x, y, z, PI * 0.72 + (rand() - 0.5) * 1.1, burst[(i + r * 2) % 3])
    }
  for (let i = 0; i < 6; i++) {
    const x = -104 + i * 5.6
    for (const z of [-24.5, -34.6]) box(x, 1, z, 0.09, 5, 0.09, 0x3a2e52)
    strand([x, 6, -24.5], [x + 2.8, 6, -34.6], 1, 12)
    if (i < 5) strand([x, 6, -34.6], [x + 5.6, 6, -34.6], 0.7, 7)
  }
  for (let i = 0; i < 4; i++)
    tree(-105.5 + i * 8.4, -29.6, 5.6 + rand() * 1.4, false, i % 2 === 0, true)

  // Bascom Hill --------------------------------------------------------------
  function hall(
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    roof = 0x5a4260,
  ) {
    const y = height(x, z)
    box(x, y - 3, z, w, h + 3, d, c, roof, WINDOWS, 0.1)
    box(x, y + h, z, w + 0.4, 0.35, d + 0.4, trim, roof, PLAIN, 0.15)
    gable(x, y + h + 0.35, z, w, 1.8, d, roof, w > d ? 1 : 0, c)
    return y
  }
  hall(-97, -15.6, 9, 8, 7, 0xa8473f, 0x4b3350) // Science Hall
  const sci = height(-97, -15.6)
  ring(-93, sci - 1, -12.6, 1.5, 1.5, 11, 0xa8473f, 0, 10)
  ring(-93, sci + 10, -12.6, 1.9, 0, 3, 0x4b3350, 0, 10)
  hall(-98, 15.4, 9, 5.4, 7, 0xd8b894) // Music Hall
  const mus = height(-98, 15.4)
  box(-94, mus - 1, 12.6, 2.6, 12, 2.6, 0xd8b894, 0x5a4260)
  ring(-94, mus + 11, 12.6, 1.9, 0, 3.4, 0x5a4260, 0, 4)
  box(-92.65, mus + 8.4, 12.6, 0.12, 1.3, 1.3, 0xffe9b0, 0xffe9b0, LIGHT, 1)
  hall(-109, -15.4, 9, 6.6, 6.4, 0xdcc0a0) // North Hall
  hall(-109, 15.4, 9, 6.6, 6.4, 0xdcc0a0) // South Hall
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++) {
      tree(
        -95.6 - i * 3.2,
        side * (8 + (i % 2) * 1.8),
        3.8 + rand() * 1.4,
        false,
        true,
        true,
      )
      if (i % 2) lamp(-94 - i * 3.3, side * 4.9, 1.9)
    }
  // Two walks converge on the hall.
  for (let i = 0; i < 40; i++) {
    const x = -93 - i * 0.68
    for (const side of [-1, 1]) {
      const z = side * (6.4 - i * 0.085)
      box(
        x,
        height(x, z) - 0.2,
        z,
        0.75,
        0.32,
        1,
        0xc9a9a6,
        0xd6b8b0,
        PLAIN,
        0.1,
      )
    }
  }
  const bx = -127.5,
    by = height(-123, 0) - 0.4
  box(bx, by - 4, 0, 8, 12, 30, 0xe6c49c, 0x6d4d62, WINDOWS, 0.2)
  box(bx, by + 8, 0, 8.6, 0.5, 30.6, trim, 0x6d4d62, PLAIN, 0.3)
  for (const q of [-1, 1])
    box(bx + 0.6, by - 4, q * 13, 9, 12.6, 5, 0xe6c49c, 0x6d4d62, WINDOWS, 0.2)
  box(bx + 1.2, by - 4, 0, 9, 13.4, 11, 0xe6c49c, 0x6d4d62, WINDOWS, 0.2)
  gable(bx + 3.6, by + 8.6, 0, 6.4, 2.6, 12, 0x7a5a70, 1, trim, 0.6)
  box(bx + 5.6, by + 7.8, 0, 2.6, 0.9, 12, trim, trim, PLAIN, 0.6)
  for (let i = -5; i <= 5; i += 2)
    box(bx + 6.4, by + 1, i, 0.8, 6.8, 0.8, 0xfff4e2, 0xfff4e2, PLAIN, 0.75)
  for (let i = 0; i < 5; i++)
    box(
      bx + 7 + i * 0.5,
      by - 1,
      0,
      1,
      2 - i * 0.4,
      12 + i * 0.6,
      0xd9bfb0,
      0xe3cbbb,
      PLAIN,
      0.2,
    )
  for (let i = -4; i <= 4; i += 2)
    box(bx + 5.75, by + 1.2, i, 0.12, 2.6, 1, 0xffcf86, 0xffcf86, LIGHT, 1)
  // Abraham Lincoln, seated above the hill.
  const lx = -115.4,
    ly = height(-115.4, 0)
  const bronze = 0x8fc2a8
  box(lx, ly - 0.4, 0, 3.6, 0.8, 3.6, 0xd9bfb0, 0xe3cbbb, PLAIN, 0.25)
  box(lx, ly + 0.4, 0, 1.9, 1.5, 1.7, 0xd9bfb0, 0xe3cbbb, PLAIN, 0.35)
  box(lx - 0.4, ly + 1.9, 0, 0.9, 1.1, 1.2, bronze, bronze, PLAIN, 0.3)
  box(lx - 0.75, ly + 1.9, 0, 0.25, 2, 1.3, bronze, bronze, PLAIN, 0.3)
  box(lx - 0.35, ly + 2.8, 0, 0.6, 1.1, 0.8, bronze, bronze, PLAIN, 0.4)
  box(lx - 0.3, ly + 3.9, 0, 0.46, 0.56, 0.42, bronze, bronze, PLAIN, 0.5)
  for (const q of [-1, 1]) {
    box(
      lx + 0.35,
      ly + 2.5,
      q * 0.32,
      0.95,
      0.34,
      0.3,
      bronze,
      bronze,
      PLAIN,
      0.4,
    )
    box(
      lx + 0.75,
      ly + 1.7,
      q * 0.32,
      0.28,
      1,
      0.28,
      bronze,
      bronze,
      PLAIN,
      0.4,
    )
    box(
      lx - 0.05,
      ly + 2.9,
      q * 0.58,
      0.8,
      0.26,
      0.24,
      bronze,
      bronze,
      PLAIN,
      0.4,
    )
  }
  // Van Hise, the Carillon Tower and Washburn Observatory.
  box(-147, 2, 9, 7, 27, 12, 0x9d8fb0, 0x5a4a72, WINDOWS)
  box(-147, 29, 9, 5, 1.6, 6, 0x6b5a84)
  const cy = height(-140, -13)
  box(-140, cy - 2, -13, 3.6, 14, 3.6, 0xd8b894, trim, PLAIN, 0.22)
  for (const [a, b] of [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ])
    box(-140 + a, cy + 12, -13 + b, 0.8, 3.4, 0.8, 0xd8b894, trim, PLAIN, 0.3)
  box(-140, cy + 12.6, -13, 1.6, 1.8, 1.6, 0xffc97a, 0xffc97a, LIGHT, 0.9)
  box(-140, cy + 15.4, -13, 4.2, 0.7, 4.2, trim, 0x7a5a70, PLAIN, 0.3)
  const oy = height(-153, -18)
  box(-153, oy - 1, -18, 9, 4, 5, 0xdcc0a0, 0x6d4d62, WINDOWS, 0.2)
  ring(-153, oy + 3, -18, 2.6, 2.6, 1.6, 0xefe2dc, 0, 14, PLAIN, 0.3)
  dome(-153, oy + 4.6, -18, 2.7, 2.7, 0xf3ece8, 14, 5, 0.4)

  // Camp Randall -----------------------------------------------------------
  const cx = -128,
    cz = 54
  box(cx, 1.4, cz, 15, 0.25, 32, 0x2f8a52, 0x2f9a58, PLAIN, 0.1)
  for (let i = 0; i < 10; i++)
    if (i % 2)
      box(
        cx,
        1.5,
        cz - 11.7 + i * 2.6,
        13,
        0.18,
        2.6,
        0x48b46a,
        0x48b46a,
        PLAIN,
        0.1,
      )
  for (let i = 0; i <= 10; i++)
    box(
      cx,
      1.55,
      cz - 13 + i * 2.6,
      13,
      0.18,
      0.26,
      0xffffff,
      0xffffff,
      PLAIN,
      0.3,
    )
  for (const q of [-1, 1]) {
    box(cx, 1.55, cz + q * 14.4, 13, 0.18, 2.6, 0xc9202f, 0xc9202f, PLAIN, 0.35)
    box(cx + q * 6.6, 1.56, cz, 0.2, 0.18, 31.4, 0xffffff, 0xffffff, PLAIN, 0.3)
    for (const p of [-1, 1])
      box(
        cx + p,
        3,
        cz + q * 16,
        0.12,
        3.2,
        0.12,
        0xffe27a,
        0xffe27a,
        LIGHT,
        0.7,
      )
    box(cx, 3, cz + q * 16, 2.1, 0.12, 0.12, 0xffe27a, 0xffe27a, LIGHT, 0.7)
    box(cx, 1.5, cz + q * 16, 0.14, 1.6, 0.14, 0xffe27a, 0xffe27a, LIGHT, 0.7)
  }
  const crowd: number[] = []
  for (let r = 0; r < 12; r++) {
    const h = 1.2 + r * 0.72,
      a = 8.6 + r * 0.92,
      b = 17.6 + r * 0.92,
      c = r % 2 ? 0x8b7f98 : 0x9d90a6
    for (const q of [-1, 1]) {
      box(cx + q * a, 0.8, cz, 0.95, h, 2 * b, c, c, PLAIN, 0.12)
      if (q === 1 || r < 6)
        box(cx, 0.8, cz + q * b, 2 * a, h, 0.95, c, c, PLAIN, 0.12)
      for (let i = -b + 0.5; i < b; i += 0.62)
        if (rand() > 0.08) crowd.push(cx + q * a, 1.15 + h, cz + i, rand())
      if (q === 1 || r < 6)
        for (let i = -a + 0.5; i < a; i += 0.62)
          if (rand() > 0.08) crowd.push(cx + i, 1.15 + h, cz + q * b, rand())
    }
  }
  // Press box, scoreboard, light towers, and the brick Field House.
  box(cx - 20.4, 1, cz, 2.6, 13.6, 24, 0xb9a5b4, 0x6a5878, WINDOWS, 0.2)
  box(cx, 1, cz + 29.6, 22, 11, 1.4, 0x3a2b45)
  box(cx, 11.4, cz + 29.6, 23, 7.4, 1.4, 0x1c1630, 0xc9202f)
  box(cx, 11.7, cz + 28.8, 22, 6.8, 0.12, 0x5a1424, 0x5a1424, LIGHT, 0.8)
  letters("ON", cx + 1.3, 17.6, cz + 28.7, 0.44, 0xfff1d0, "north")
  letters("WISCONSIN", cx + 7.6, 14.6, cz + 28.7, 0.44, 0xffffff, "north")
  const beams: V[] = []
  for (const q of [-1, 1])
    for (const p of [-1, 1]) {
      const x = cx + q * 21.5,
        z = cz + p * 21
      box(x, 1, z, 0.6, 20, 0.6, 0x6a5f80)
      box(x, 20.4, z, 1, 2.4, 4.6, 0xfff8e2, 0xfff8e2, LIGHT, 1)
      beams.push([x, 21.6, z])
    }
  box(cx, 1, cz + 36, 24, 6, 9, 0xa04a48, 0x5a4260, WINDOWS)
  gable(cx, 7, cz + 36, 24, 3.6, 9.4, 0x59405c, 1, 0xa04a48)
  // The arch.
  for (const q of [-1, 1])
    box(
      cx + 27 + q * 1.8,
      1,
      cz - 20,
      1.3,
      4.6,
      1.4,
      0xd9bfb0,
      trim,
      PLAIN,
      0.3,
    )
  box(cx + 27, 5.4, cz - 20, 5.2, 1.4, 1.6, 0xd9bfb0, trim, PLAIN, 0.3)
  // Kohl Center.
  ring(-98, 1, 52, 9, 9, 5, 0xe8dce4, 0, 24, WINDOWS, 0.25)
  dome(-98, 6, 52, 9.3, 3.4, 0xb8a9c6, 24, 5, 0.1)

  // Neighbourhoods fill the gaps around campus.
  const taken = (x: number, z: number) =>
    (abs(x - cx) < 27 && abs(z - cz) < 45) ||
    hypot(x + 98, z - 52) < 12 ||
    (x < -90 && x > -160 && z < 24)
  for (let x = -196; x < -68; x += 8)
    for (let z = 26; z < 88; z += 7.6) {
      const a = x + rand() * 2.4,
        b = z + rand() * 2.4
      if (taken(a, b) || height(a - 3, b) < 1.3 || height(a + 3, b + 3) < 1.3)
        continue
      if (rand() > 0.4) {
        const w = 3.4 + rand() * 1.4,
          c = pick(brick)
        box(a, 1, b, w, 2.2, 3.4, c, c, WINDOWS)
        gable(
          a,
          3.2,
          b,
          w + 0.4,
          1.7,
          3.9,
          pick([0x4a3a5c, 0x6a3f52, 0x39355a]),
          1,
          c,
        )
      } else tower(a, b, 4.6, 4.6, 3 + rand() * 5)
      tree(a + 3.4, b + 2.8, 3.4 + rand() * 2)
    }
  for (let i = 0; i < 620; i++) {
    const x = rand() * 340 - 200,
      z = rand() * 190 - 92,
      y = height(x, z)
    if (y < 1.2) continue
    if (x > -62 && x < 92 && abs(z) < 24.5) continue
    if (x > -108 && x < -52 && z < 24) continue
    if (taken(x, z) && !(x < -130 && abs(z) > 14 && z < 24)) continue
    if (hypot(x + 153, z + 18) < 7 || hypot(x + 147, z - 9) < 8) continue
    tree(x, z, 4 + rand() * 4, x < -156 || x > 96 || rand() > 0.72)
  }
  for (let x = -56; x < 90; x += 2.7) {
    tree(x, northShore(x) + 2.6, 2.6 + rand() * 1.7)
    if (abs(x) > 15) tree(x, southShore(x) - 2.5, 2.6 + rand() * 1.7)
  }
  // Lady Liberty visits Lake Mendota, a student prank from 1979.
  const g = 0x86c9b2
  const qx = -72,
    qz = -58
  ring(qx, -0.4, qz, 1.9, 1.5, 2.2, g, 0, 10, PLAIN, 0.25)
  box(qx, 1.4, qz, 2, 2.1, 2.1, g, g, PLAIN, 0.3)
  for (const q of [-0.45, 0.45])
    box(qx - 1.03, 2.5, qz + q, 0.1, 0.24, 0.4, 0x2c4a52)
  box(qx - 1.1, 1.9, qz, 0.24, 0.6, 0.3, g, g, PLAIN, 0.4)
  box(qx, 3.5, qz, 2.3, 0.4, 2.4, g, g, PLAIN, 0.4)
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 4; j++)
      box(
        qx,
        3.9 + j * 0.36 * cos(i * 0.4),
        qz + i * 0.34 + sin(i * 0.4) * j * 0.36,
        0.18,
        0.4,
        0.18,
        g,
        g,
        PLAIN,
        0.4,
      )
  box(qx, -0.4, qz + 4, 0.8, 5.4, 0.8, g, g, PLAIN, 0.3)
  ring(qx, 5, qz + 4, 0.5, 1, 0.8, g, g, 8, PLAIN, 0.3)
  ring(qx, 5.8, qz + 4, 0.7, 0, 1.6, 0xffc65c, 0, 6, LIGHT, 1)

  return {
    position: new Float32Array(pos),
    normal: new Int8Array(nor),
    color: new Uint8Array(col),
    uv: new Float32Array(uv),
    fx: new Uint8Array(fx),
    index: new Uint32Array(idx),
    crowd: new Float32Array(crowd),
    beams,
    stadium: [cx, 1.6, cz] as V,
  }
}
