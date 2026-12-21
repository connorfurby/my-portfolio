// Small orthographic software renderer. One unit is two native pixels.
// All faces share a depth buffer, including trees, boats and individual windows.
type Point = [number, number, number]
type Solid = number[]
const { sin, cos, PI, floor } = Math
const tau = PI * 2
function rgba(rgb: number) {
  return (255 << 24) | ((rgb & 255) << 16) | (rgb & 65280) | (rgb >> 16)
}
function tint(rgb: number, k: number) {
  return (
    (floor((rgb >> 16) * k) << 16) |
    (floor(((rgb >> 8) & 255) * k) << 8) |
    floor((rgb & 255) * k)
  )
}
function mesh(f: Solid) {
  function tri(a: Point, b: Point, c: Point, col: number) {
    f.push(...a, ...b, ...c, rgba(col))
  }
  function face(a: Point, b: Point, c: Point, d: Point, col: number) {
    tri(a, b, c, col)
    tri(a, c, d, col)
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    roof = col,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      n = z + d / 2,
      t = y + h
    const A: Point = [l, t, b],
      B: Point = [r, t, b],
      C: Point = [r, t, n],
      D: Point = [l, t, n]
    face(A, B, C, D, roof)
    if (!h) return
    face(A, B, [r, y, b], [l, y, b], tint(col, 0.8))
    face(B, C, [r, y, n], [r, y, b], col)
    face(C, D, [l, y, n], [r, y, n], tint(col, 0.72))
    face(D, A, [l, y, b], [l, y, n], tint(col, 0.52))
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    R: number,
    h: number,
    col: number,
    cap: number,
    n = 16,
  ) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      const A: Point = [x + R * cos(a), y + h, z + R * sin(a)],
        B: Point = [x + R * cos(b), y + h, z + R * sin(b)]
      if (cap) tri([x, y + h, z], A, B, cap)
      face(
        A,
        B,
        [x + r * cos(b), y, z + r * sin(b)],
        [x + r * cos(a), y, z + r * sin(a)],
        tint(col, 0.72 + 0.26 * cos(a + 0.56)),
      )
    }
  }
  return { block, ring, face, tri }
}
export function city(seed = 42) {
  const scene: Solid = []
  const { block, ring, face } = mesh(scene)
  let s = seed
  function rand() {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  // Lakes and layered cut edge.
  ring(0, -17, 0, 93, 100, 11, 0x332651, 0, 64)
  ring(0, -6, 0, 100, 100, 1, 0xe27992, 0, 64)
  ring(0, -5, 0, 100, 100, 5, 0x354586, 0, 64)
  for (let i = 0; i < 860; i++) {
    const x = rand() * 196 - 98,
      z = rand() * 196 - 98
    if (x * x + z * z < 9300 && Math.abs(z) > 32)
      block(
        x,
        0.24 + rand() * 0.2,
        z,
        rand() * 5 + 0.4,
        0,
        0.56,
        rand() > 0.6 ? 0x8482c8 : 0x302f69,
      )
  }
  // Shoreline left open to both lakes, stepping down to little docks.
  for (let x = -91; x <= 91; x += 7) {
    const d = Math.min(
      Math.sqrt(95 ** 2 - x * x),
      35 + Math.abs(x) * 0.18 + rand() * 5,
    )
    block(x, 0, 0, 7, 3, 2 * d, 0xab6990, 0x674570)
    block(x, 3, 0, 7, 0.6, d * 2 - 1, 0x80557a, 0x393660)
  }
  for (const x of [-65, -45, 45, 65])
    block(x, 3.62, 0, 2.75, 0.03, 83, 0x1d1a39)
  for (const n of [-1, 1]) {
    block(0, 3.72, n * 23, 177, 0, 3.4, 0x201c3b)
    for (let x = -87; x <= 87; x += 4)
      block(x, 3.8, 23 * n, 1, 0, 0.36, 0xffbe85)
    for (const x of [-34, -27, 26, 33])
      block(x, 2, n * 47, 2, 0.5, 19, 0xcb7871, 0xffbb91)
  }
  const walls = [0x594483, 0x464076, 0x413963, 0xab5678, 0x644270, 0x39315c]
  function tower(x: number, z: number, w: number, d: number, h: number) {
    const wall = walls[floor(rand() * walls.length)]
    block(x, 3.65, z, w, h, d, wall, 0xbb7097)
    block(x, 3.8 + h, z, w - 1.3, 0.6, d - 1.3, 0x573d71)
    block(x + 1, 4.4 + h, z, 4, 1.7, 4, 0x654674, 0xd78791)
    if (h > 32) {
      block(x, 5 + h, z, 0.54, 6, 0.54, 0x2a2046)
      block(x, 11 + h, z, 0.85, 1, 0.85, 0xff807e)
    }
    for (let side = 0; side < 4; side++) {
      const u = side % 2 ? d : w
      const point = (a: number, b: number): Point =>
        side % 2
          ? [x + (side === 1 ? 1 : -1) * (w / 2 + 0.04), b, z + a]
          : [x + a, b, z + (side === 0 ? 1 : -1) * (d / 2 + 0.04)]
      for (let y = 6; y < h + 2; y += 3.35)
        for (let j = -u / 2 + 1.3; j < u / 2 - 1.4; j += 2.55) {
          const c = rand()
          face(
            point(j, y),
            point(j + 1.36, y),
            point(j + 1.36, y + 1.75),
            point(j, y + 1.75),
            c < 0.18
              ? 0xffc488
              : c < 0.3
                ? 0xff91a4
                : c < 0.43
                  ? 0x9080dc
                  : 0x211d42,
          )
        }
    }
  }
  for (const i of [-1, 1]) {
    for (const x of [35, 55, 75]) {
      for (const z of [-31, -11, 11, 31]) {
        if (x === 75 && Math.abs(z) === 31) continue
        tower(
          i * x,
          z,
          12 + rand() * 4,
          11 + rand() * 4,
          9 + rand() * (z < 0 ? 33 : 18),
        )
      }
    }
  }
  // Capitol Square, four wings, colonnade, drum, ribbed dome and lantern.
  const stone = 0xffb796,
    trim = 0xffddad,
    slate = 0x784e78
  block(0, 3.7, 0, 44, 1, 42, 0x664963, 0x565078)
  for (let j = 0; j < 2; j++) {
    const wing = (
      a: number,
      y: number,
      b: number,
      w: number,
      h: number,
      d: number,
      col: number,
      roof = col,
    ) =>
      j
        ? block(b, y, a, d, h, w, col, roof)
        : block(a, y, b, w, h, d, col, roof)
    wing(0, 4.7, 0, 39, 4, 13, stone, trim)
    wing(0, 8.7, 0, 35, 8, 10, slate)
    wing(0, 16.7, 0, 39, 2, 14, stone, trim)
    for (const k of [-1, 1]) {
      for (let x = 8; x <= 18; x += 2.5)
        for (const z of [-6, 6]) wing(x * k, 8.7, z, 1.15, 8, 1.1, trim)
      for (let z = -4; z <= 4; z += 2) wing(18 * k, 8.7, z, 1.1, 8, 1.1, trim)
      wing(12 * k, 18.7, 0, 13, 2, 11, slate, 0xb27c92)
    }
  }
  ring(0, 16, 0, 12, 11, 5, stone, trim)
  ring(0, 21, 0, 9, 9, 12, slate, stone)
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20
    block(9.65 * cos(a), 21, 9.65 * sin(a), 1.24, 12, 1.24, trim)
  }
  ring(0, 33, 0, 11.5, 11, 2.5, stone, trim)
  ring(0, 35.5, 0, 10, 10, 3, 0xc27c83, trim)
  for (let i = 0; i < 7; i++) {
    const a = (i * PI) / 16,
      b = ((i + 1) * PI) / 16
    ring(
      0,
      38.5 + sin(a) * 14,
      0,
      10.3 * cos(a),
      10.3 * cos(b),
      (sin(b) - sin(a)) * 14,
      0xffca9e,
      trim,
      24,
    )
  }
  for (let j = 0; j < 12; j++) {
    const c = cos((j * tau) / 12),
      v = sin((j * tau) / 12)
    for (let k = 0; k < 13; k++) {
      const a = (k * PI) / 30
      block(
        10.35 * c * cos(a),
        38.5 + 14 * sin(a),
        10.35 * v * cos(a),
        0.48,
        1.6,
        0.48,
        0xffdfab,
      )
    }
  }
  ring(0, 52, 0, 2.7, 2, 4, stone, trim, 8)
  ring(0, 56, 0, 2, 0, 5, 0xffc25c, trim, 8)
  block(0, 60, 0, 1, 1.7, 1, 0xffed9a)
  for (let i = 0; i < 155; i++) {
    const x = rand() * 166 - 83,
      z =
        (rand() > 0.5 ? 1 : -1) *
        (Math.abs(x) < 24 ? 26 + rand() * 10 : 38 + rand() * 5)
    if (x * x + z * z > 8350) continue
    const h = 4 + rand() * 7
    block(x, 3.5, z, 0.9, h * 0.5, 0.9, 0x291c3a)
    ring(
      x,
      5,
      z,
      h * 0.34,
      0,
      h,
      rand() > 0.82 ? 0xe47c81 : rand() > 0.5 ? 0x37275a : 0x55427c,
      0x4f366a,
      6,
    )
  }
  return new Float64Array(scene)
}
export const W = 480,
  H = 324
export function renderer(seed = 42) {
  const staticMesh = city(seed)
  const depths = new Float32Array(W * H)
  return (pixels: Uint32Array, angle: number, pitch: number, time: number) => {
    pixels.fill(0)
    depths.fill(-Infinity)
    const ca = cos(angle),
      sa = sin(angle),
      cp = cos(pitch),
      sp = sin(pitch)
    const scale = 2.22,
      centerY = H * 0.58
    // Solve the horizontal lake plane directly instead of overdrawing a fan of triangles.
    const radius = 100 * scale
    for (
      let y = Math.ceil(centerY - radius * sp);
      y <= centerY + radius * sp;
      y++
    ) {
      const depth = (y - centerY) / (scale * sp),
        half = scale * Math.sqrt(1e4 - depth * depth)
      for (let x = Math.ceil(W / 2 - half); x <= W / 2 + half; x++) {
        const dx = (x - W / 2) / scale,
          r2 = depth * depth + dx * dx
        const idx = y * W + x
        depths[idx] = cp * depth
        const glint = dx - 16 - 5 * sin(y * 34 + time)
        const shine =
          Math.abs(glint) < 4 + Math.abs(depth) * 0.22 &&
          sin(y * 12.63 + time * 1.6 + dx * 0.29) > 0.1
        pixels[idx] = rgba(
          r2 > 9410
            ? 0x6a60a7
            : r2 > 8540
              ? 0x4e559f
              : shine
                ? Math.abs(glint) < 6
                  ? 0xe9909a
                  : 0x9d6fa5
                : depth > 30
                  ? 0x424787
                  : 0x393879,
        )
      }
    }
    const moving: Solid = []
    const { block, tri } = mesh(moving)
    for (let i = 0; i < 5; i++) {
      const t = time * 0.085 + i * 2.3
      const x = sin(t) * 52,
        z = (i % 2 ? 1 : -1) * (60 + 5 * cos(t * 3) + i * 2)
      const y = 1 + sin(time * 2 + i) * 0.42
      block(x, y, z, 8, 1.4, 2.6, 0x241733, 0xff977b)
      block(x, y + 1, z, 0.45, 9, 0.45, 0x291734)
      tri([x, y + 11, z], [x - 4, y + 3, z + 2.8], [x, y + 3, z], 0xffe1ab)
      tri(
        [x + 0.6, y + 9, z],
        [x + 0.6, y + 3, z],
        [x + 4, y + 3, z + 2.2],
        0xff9387,
      )
    }
    for (let i = 0; i < 65; i++) {
      const x = 78 * sin(i * 7.74 + time * 0.06),
        z = sin(i * 3.6) * 42 + 54
      if (x * x + z * z < 9480 && z > 44)
        block(
          x,
          0.55,
          z,
          (1.1 + sin(time * 2 + i)) * 2,
          0,
          0.6,
          i % 3 ? 0x9981cb : 0xffb3a5,
        )
    }
    for (let i = 0; i < 9; i++)
      block(
        ((time * 8 + i * 32) % 166) - 83,
        4,
        (i % 2 ? 1 : -1) * 23,
        1.6,
        0.6,
        0.7,
        i % 2 ? 0xff9981 : 0xffeda9,
      )
    function paint(data: Float64Array | number[]) {
      for (let i = 0; i < data.length; i += 10) {
        const za = data[i] * sa + data[i + 2] * ca,
          zb = data[i + 3] * sa + data[i + 5] * ca,
          zc = data[i + 6] * sa + data[i + 8] * ca
        const x0 = W / 2 + scale * (data[i] * ca - data[i + 2] * sa),
          y0 = centerY + scale * (za * sp - data[i + 1] * cp)
        const x1 = W / 2 + scale * (data[i + 3] * ca - data[i + 5] * sa),
          y1 = centerY + scale * (zb * sp - data[i + 4] * cp)
        const x2 = W / 2 + scale * (data[i + 6] * ca - data[i + 8] * sa),
          y2 = centerY + scale * (zc * sp - data[i + 7] * cp)
        const a = x1 - x0,
          b = y1 - y0,
          c = x2 - x0,
          d = y2 - y0,
          det = a * d - b * c
        if (Math.abs(det) < 0.001) continue
        const left = Math.max(0, Math.ceil(Math.min(x0, x1, x2))),
          right = Math.min(W - 1, floor(Math.max(x0, x1, x2)))
        const bottom = Math.min(H - 1, floor(Math.max(y0, y1, y2)))
        const h0 = za * cp + data[i + 1] * sp,
          h1 = zb * cp + data[i + 4] * sp - h0,
          h2 = zc * cp + data[i + 7] * sp - h0
        const du = d / det,
          dv = -b / det
        for (
          let y = Math.max(0, Math.ceil(Math.min(y0, y1, y2)));
          y <= bottom;
          y++
        ) {
          let u = ((left - x0) * d - (y - y0) * c) / det,
            v = (a * (y - y0) - b * (left - x0)) / det
          for (let x = left; x <= right; x++, u += du, v += dv) {
            if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue
            const z = h0 + u * h1 + v * h2,
              idx = y * W + x
            if (z > depths[idx]) {
              pixels[idx] = data[i + 9]
              depths[idx] = z
            }
          }
        }
      }
    }
    paint(staticMesh)
    paint(moving)
  }
}
