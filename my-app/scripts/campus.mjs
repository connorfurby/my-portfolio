// A school year in Madison, one print per section. Every scene is a stack of
// transparent layers in a single indexed PNG so the page can slide them apart.
// Run "node scripts/campus.mjs" to regenerate public/imgs/campus.
import fs from "node:fs"
import { deflateSync, crc32 } from "node:zlib"
export const W = 1080,
  H = 360,
  Y = 252 // horizon
const { floor, round, cos, sin, max, min, abs, exp, hypot, sqrt, PI } = Math
let seed = 1
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const pick = (a) => a[floor(rand() * a.length)]
const rgb = (c) =>
  typeof c === "string" ? c.match(/../g).map((x) => parseInt(x, 16)) : c
const mix = (a, b, t) => {
  const p = rgb(a),
    q = rgb(b),
    k = max(0, min(1, t))
  return p.map((v, i) => round(v + (q[i] - v) * k))
}
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
// Two-tone ordered dithering between palette steps.
function ramp(stops, v, x, y) {
  let i = 0
  while (i < stops.length - 2 && v > stops[i + 1][0]) i++
  const [a, ca] = stops[i],
    [b, cb] = stops[i + 1]
  const steps = 5,
    t = max(0, min(1, (v - a) / (b - a))) * steps
  const k = min(steps, floor(t + (bayer[(x & 3) + (y & 3) * 4] + 0.5) / 16))
  return mix(ca, cb, k / steps)
}
function layer() {
  const data = new Uint8Array(W * H * 4)
  const put = (x, y, c, a = 1) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return
    const i = (y * W + x) * 4
    if (a < 1 && data[i + 3]) c = mix([data[i], data[i + 1], data[i + 2]], c, a)
    else if (a < 1 && a < (bayer[(x & 3) + (y & 3) * 4] + 0.5) / 16) return
    data[i] = c[0]
    data[i + 1] = c[1]
    data[i + 2] = c[2]
    data[i + 3] = 255
  }
  const L = {
    data,
    put: (x, y, c, a) => put(round(x), round(y), rgb(c), a),
    box(x, y, w, h, c, a) {
      const k = rgb(c)
      x = round(x)
      y = round(y)
      for (let j = y; j < y + round(h); j++)
        for (let i = x; i < x + round(w); i++) put(i, j, k, a)
    },
    line(x, y, u, v, c, w = 1) {
      const n = max(1, abs(u - x), abs(v - y))
      for (let i = 0; i <= n; i++)
        L.box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, w, w, c)
    },
    oval(x, y, w, h, c, a) {
      for (let j = -h; j <= h; j++) {
        const d = round(w * sqrt(max(0, 1 - (j / h) ** 2)))
        L.box(x - d, y + j, 2 * d + 1, 1, c, a)
      }
    },
    // A filled column from a height function to the bottom.
    ground(f, c, rim, end = H) {
      for (let x = 0; x < W; x++) {
        const y = round(f(x))
        L.box(x, y, 1, end - y, typeof c === "function" ? c(x) : c)
        if (rim) L.box(x, y, 1, 1, rim)
      }
    },
  }
  return L
}
const ink = "0b0b1c"

function sky(stops, sun, stars = 260, clouds = []) {
  const L = layer()
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = hypot((x - sun.x) / 1.5, y - sun.y)
      const v = min(1, y / Y) + (sun.warm ?? 0.2) * exp(-((d / 120) ** 2))
      L.put(x, y, ramp(stops, min(1, v), x, y))
    }
  for (let i = 0; i < stars; i++) {
    const x = floor(rand() * W),
      y = floor(rand() ** 1.5 * 190),
      c = mix(stops[1][1], "ffeef0", 0.3 + rand() * 0.6)
    L.box(x, y, 1, 1, c)
    if (i % 22 === 0) {
      L.box(x - 1, y, 3, 1, c)
      L.box(x, y - 2, 1, 5, c)
    }
  }
  if (sun.r)
    for (let j = -sun.r; j <= sun.r; j++) {
      if (sun.bands && j > sun.r * 0.1 && (j + 2) % 8 < 1 + j / 14) continue
      const d = round(sqrt(sun.r ** 2 - j * j))
      L.box(
        sun.x - d,
        sun.y + j,
        2 * d + 1,
        1,
        mix(sun.a, sun.b, round((4 * (j + sun.r)) / (2 * sun.r)) / 4),
      )
    }
  for (const [x, y, w, c, rim] of clouds)
    for (let i = 0; i < 30; i++) {
      const dx = (rand() - 0.5) * w,
        lift = (1 - (2 * abs(dx)) / w) * w * 0.1 * rand(),
        l = w * (0.08 + rand() * 0.2)
      L.box(x + dx - l / 2, y - lift - 1, l, 1, rim)
      L.box(x + dx - l / 2 - 3, y - lift, l + 6, 2 + lift, c)
    }
  return L
}
function pine(L, x, y, h, c, rim) {
  L.box(x - 1, y - h, 2, h, c)
  for (let j = 3; j < h - 2; j++) {
    const w = j * (0.13 + rand() * 0.12) * (j % 7 < 2 ? 0.64 : 1)
    L.box(x - w, y - h + j, 2 * w + 1, 2, c)
    if (rim && j % 4 === 0) L.box(x - w, y - h + j, w * 0.8 + 1, 1, rim)
  }
}
function crown(L, x, y, h, colors, trunk = "24152d", density = 1) {
  L.box(x - max(1, h * 0.025), y - h * 0.5, max(2, h * 0.05), h * 0.5, trunk)
  L.line(x, y - h * 0.34, x - h * 0.16, y - h * 0.56, trunk)
  L.line(x, y - h * 0.38, x + h * 0.17, y - h * 0.6, trunk)
  const n = round(h * 2.2 * density)
  for (let i = 0; i < n; i++) {
    const a = rand() * PI * 2,
      r = sqrt(rand()),
      dx = cos(a) * r * h * 0.32,
      dy = sin(a) * r * h * 0.29,
      s = min(5, max(1, h * (0.02 + rand() * 0.035)))
    const lit = (dx - dy) / (h * 0.6) + 0.5 + (rand() - 0.5) * 0.4
    L.box(
      x + dx,
      y - h * 0.66 + dy,
      s * 1.6,
      s,
      colors[max(0, min(colors.length - 1, floor(lit * colors.length)))],
    )
  }
}
function bare(L, x, y, h, c, snow) {
  const grow = (x, y, a, l, w) => {
    const u = x + cos(a) * l,
      v = y + sin(a) * l
    L.line(x, y, u, v, c, w)
    if (snow && abs(cos(a)) > 0.4) L.line(x, y - 1, u, v - 1, snow)
    if (l < 4) return
    grow(
      u,
      v,
      a - 0.3 - rand() * 0.35,
      l * (0.62 + rand() * 0.16),
      max(1, w - 1),
    )
    grow(
      u,
      v,
      a + 0.3 + rand() * 0.35,
      l * (0.62 + rand() * 0.16),
      max(1, w - 1),
    )
  }
  grow(x, y, -PI / 2 + (rand() - 0.5) * 0.12, h * 0.3, max(1, round(h / 28)))
}
function lamp(L, x, y, h, c = "17112b") {
  L.box(x, y - h, 2, h, c)
  L.box(x - 2, y - 2, 6, 2, c)
  L.box(x - 2, y - h - 5, 6, 6, "ffd98f")
  L.box(x - 1, y - h - 4, 3, 3, "fff6d4")
  L.box(x - 3, y - h - 6, 8, 1, c)
}
function capitol(L, x, y, s, p) {
  const B = (w, a, h, c) =>
    L.box(x - w * s, y - a * s, w * 2 * s + 1, max(1, h * s), c)
  const cols = (w, a, h, gap) => {
    B(w, a, h, p.dark)
    for (let i = -w + 1; i < w; i += gap) {
      L.box(x + i * s, y - a * s, max(1, 1.8 * s), h * s, p.lit)
      L.box(x + (i + 1.8) * s, y - a * s, 1, h * s, p.mid)
    }
  }
  B(62, 30, 30, p.dark)
  cols(58, 27, 21, 5.4)
  B(64, 31, 2.4, p.mid)
  B(64, 31, 1, p.hot)
  for (let i = 0; i < 11 * s; i++)
    L.box(
      x - (30 - i * 1.7) * s,
      y - 31 * s - i,
      (60 - i * 3.4) * s,
      1,
      i ? p.mid : p.hot,
    )
  cols(23, 63, 24, 4.6)
  B(27, 66, 3, p.mid)
  B(27, 66, 1, p.hot)
  B(20, 73, 7, p.mid)
  const n = round(37 * s)
  for (let j = 0; j <= n; j++) {
    const w = 20 * s * sqrt(1 - (j / (n * 1.05)) ** 2)
    L.box(x - w, y - 73 * s - j, 2 * w + 1, 1, p.dome)
    for (let k = -3; k <= 3; k++)
      L.box(x + (k * w) / 3.4, y - 73 * s - j, 1, 1, k < 1 ? p.lit : p.mid)
    L.box(x + w * 0.6, y - 73 * s - j, w * 0.4, 1, p.mid)
  }
  B(5.4, 122, 13, p.lit)
  B(3.4, 120, 8, p.hot)
  B(6.6, 123, 1.6, p.mid)
  B(2.2, 128, 5, p.mid)
  B(0.6, 136, 9, "ffd166")
}

const scenes = {}
// ------------------------------------------------------------ State Street
scenes.state = () => {
  seed = 77
  const VX = 742,
    VY = 236,
    f = 250
  const S = sky(
    [
      [0, "0b0c23"],
      [0.3, "211c4d"],
      [0.58, "4d347e"],
      [0.8, "a04c84"],
      [0.95, "f07c79"],
      [1, "ffb27c"],
    ],
    { x: VX, y: 206, r: 47, a: "fff3c4", b: "ff9a78", bands: true, warm: 0.3 },
    300,
    [
      [470, 150, 190, "3a2763", "7d4888"],
      [930, 120, 160, "533172", "b9608c"],
      [840, 178, 130, "8c4a80", "ef8580"],
      [600, 196, 110, "a65580", "ff9c85"],
      [150, 170, 200, "241c4c", "4a3672"],
    ],
  )
  const C = layer()
  capitol(C, VX, VY + 5, 0.86, {
    dark: "3c2344",
    mid: "7c4461",
    lit: "ffcf9a",
    hot: "fff0c4",
    dome: "66395c",
  })
  const M = layer()
  const walls = [
    "5b2f55",
    "7a3b52",
    "433060",
    "8a4a4f",
    "523a6e",
    "6b3148",
    "3a2a58",
    "96584f",
  ]
  const shops = ["ffcf85", "ffe5ab", "ff9d74", "8fe3d6", "ffb9c8"]
  const lots = { "-1": [], 1: [] }
  for (const side of [-1, 1]) {
    let z = 0.2
    while (z < 11) {
      const w = 0.42 + rand() * 0.4
      lots[side].push({
        z,
        w,
        h: 0.62 + rand() * 0.5,
        c: pick(walls),
        s: pick(shops),
        a: pick(["c93a48", "2c8c84", "e9a552", "7a4aa0"]),
        k: 3 + floor(rand() * 2),
      })
      z += w
    }
  }
  const X = 0.98,
    eye = 0.3
  for (let x = 0; x < W; x++) {
    const dx = x - VX,
      side = dx < 0 ? -1 : 1
    if (abs(dx) < 24) continue
    const z = (f * X) / abs(dx),
      lot = lots[side].find((l) => z >= l.z && z < l.z + l.w)
    if (!lot) continue
    const u = (z - lot.z) / lot.w,
      fog = min(0.6, z / 14)
    const top = VY - (f * (lot.h - eye * 0)) / z,
      base = VY + (f * eye) / z
    for (let y = max(0, round(top)); y < min(H, base); y++) {
      const v = ((base - y) * z) / f
      let c = mix(lot.c, side < 0 ? "2a1b42" : "ff9a78", side < 0 ? 0.24 : 0.1)
      const bay = (u * lot.k) % 1
      if (v > 0.27 && v < lot.h + eye - 0.08) {
        const row = (v * 5.4) % 1,
          id = floor(u * lot.k) * 7 + floor(v * 5.4) * 13 + round(lot.z * 40)
        if (bay > 0.26 && bay < 0.74 && row > 0.25 && row < 0.8) {
          const on = abs(sin(id * 91.7)) > 0.42
          c = on
            ? abs(sin(id * 13.1)) > 0.8
              ? "b7a2f2"
              : row > 0.5
                ? "ffe0a0"
                : "ffc27a"
            : "1f1636"
          if (z < 1.6 && (abs(bay - 0.5) < 0.02 || abs(row - 0.52) < 0.03))
            c = "3a2040"
          if (z < 1.6 && row < 0.31) c = mix(c, "fff0dc", 0.4)
        }
      } else if (v <= 0.21 && v > 0.02) {
        c =
          bay > 0.08 && bay < 0.92
            ? mix(lot.s, "fff7de", v < 0.12 ? 0 : 0.35)
            : "2a1838"
        if (bay > 0.44 && bay < 0.5) c = mix(c, "2a1838", 0.7)
      } else if (v <= 0.27 && v > 0.21)
        c = floor(u * lot.k * 4) % 2 ? "fff0dc" : lot.a
      if (v > lot.h + eye - 0.05) c = mix(lot.c, "ffc39a", 0.35)
      if (u < 0.02) c = mix(c, ink, 0.5)
      M.put(x, y, mix(c, "b2627f", fog))
    }
    if (abs(dx) > 40 && (lot.z * 100) % 7 < 3.4 && u > 0.42 && u < 0.52)
      for (let y = VY - (f * 0.62) / z; y < VY - (f * 0.16) / z; y++)
        M.put(x, y, floor(y / max(2, 9 / z)) % 3 ? "ff5f73" : "ffe9b0")
  }
  // Wet pavement mirrors the shopfronts in broken columns.
  for (let y = VY + 6; y < H; y++) {
    const z = (f * eye) / (y - VY)
    for (let x = 0; x < W; x++) {
      const wx = ((x - VX) * z) / f
      if (abs(wx) > X) continue
      const walk = abs(wx) > 0.62
      let c = mix(walk ? "6b4a6c" : "35264e", "a7607c", min(0.6, z / 14))
      if (walk && ((z * 9) % 1 < 0.08 || abs(wx) < 0.64))
        c = mix(c, "ffcfa0", 0.18)
      const mz = lots[wx < 0 ? -1 : 1].find((l) => z >= l.z && z < l.z + l.w)
      if (mz && rand() < 0.5 * abs(wx) + 0.1)
        c = mix(c, mz.s, 0.14 + 0.32 * rand() * abs(wx))
      if (abs(wx) < 0.12 && rand() < 0.35) c = mix(c, "ffb98a", 0.5)
      if (abs(wx) < 0.018 && (z * 3.2) % 1 < 0.5) c = "f3cf9a"
      M.put(x, y, c)
    }
  }
  for (const side of [-1, 1])
    for (let k = 0; k < 9; k++) {
      const z = 0.95 + k * 0.72,
        x = VX + (side * f * 0.76) / z,
        y = VY + (f * eye) / z,
        h = (f * 0.62) / z
      crown(
        M,
        x,
        y,
        h,
        k % 2
          ? ["7a2f3f", "b84a41", "e87a45", "ffb25e"]
          : ["7a4030", "c9713a", "f0a24a", "ffd27a"],
      )
      if (k < 5) lamp(M, x + (side * 40) / z, y, (f * 0.44) / z)
    }
  for (let k = 0; k < 6; k++) {
    const z = 0.8 + k * 0.62,
      l = VX - (f * X) / z,
      r = VX + (f * X) / z,
      y = VY - (f * 0.42) / z
    for (let i = 0; i <= 30; i++) {
      const t = i / 30
      const px = l + (r - l) * t,
        py = y + (4 * t * (1 - t) * 34) / z
      M.box(px, py, 1, 1, "3a2444")
      if (i % 2)
        M.box(
          px,
          py + 1,
          z < 1.5 ? 2 : 1,
          z < 1.5 ? 2 : 1,
          i % 4 === 1 ? "ffe6a6" : "ffb870",
        )
    }
  }
  const N = layer()
  crown(
    N,
    1050,
    404,
    330,
    ["1c1128", "2a1630", "46202f", "7a3337"],
    "120b1d",
    2.4,
  )
  for (let i = 0; i < 70; i++) {
    const x = rand() * W
    N.box(
      x,
      348 + rand() * 10,
      3 + rand() * 4,
      2,
      pick(["8c3b35", "c06a3a", "5a2a34", "e09a4c"]),
    )
  }
  return [S, C, M, N]
}
// ------------------------------------------------------- Bascom, first snow
scenes.bascom = () => {
  seed = 1851
  const S = sky(
    [
      [0, "0a0d26"],
      [0.34, "1a2358"],
      [0.62, "3a4590"],
      [0.84, "8a6bb0"],
      [0.96, "e298a8"],
      [1, "ffc9a8"],
    ],
    { x: 520, y: 210, r: 0, warm: 0.16 },
    340,
    [
      [330, 150, 220, "2a3170", "5b62a6"],
      [900, 110, 200, "2c3474", "6a6fb2"],
      [620, 190, 170, "6d5c9e", "b98bb8"],
    ],
  )
  S.oval(420, 78, 17, 17, "f4f1ff")
  S.oval(426, 74, 15, 15, "1c2559")
  const hill = (x) =>
    296 - 88 * exp(-(((x - 742) / 235) ** 4)) + 2 * sin(x / 31)
  const B = layer()
  for (let i = 0; i < 60; i++)
    pine(B, rand() * W, 270, 30 + rand() * 46, "2c3468", "5a65a0")
  B.ground((x) => 266 + 3 * sin(x / 40), "6f7cc0", "a9b6ea")
  // Science Hall and its neighbours sit lower on the slope.
  const block = (x, y, w, h, c, roof, tower) => {
    B.box(x, y - h, w, h + 40, c)
    for (let j = 0; j < 13; j++)
      B.box(x - 2 + j, y - h - j, w + 4 - 2 * j, 1, j > 9 ? "e8efff" : roof)
    B.box(x - 2, y - h, w + 4, 1, "e8efff")
    for (let a = x + 6; a < x + w - 6; a += 10)
      for (let b = y - h + 8; b < y; b += 13) {
        const on = rand() > 0.35
        B.box(a, b, 5, 7, on ? "ffcf86" : "221c3e")
        if (on) B.box(a, b, 5, 3, "ffe9b8")
        B.box(a - 1, b + 7, 7, 1, "dfe8ff")
      }
    if (tower) {
      B.box(x + w - 14, y - h - 28, 16, h + 40, c)
      for (let j = 0; j < 22; j++)
        B.box(
          x + w - 16 + j * 0.45,
          y - h - 28 - j,
          20 - j * 0.9,
          1,
          j % 5 ? roof : "e8efff",
        )
      B.box(x + w - 9, y - h - 18, 6, 10, "ffd995")
    }
  }
  block(486, 262, 84, 62, "7a3440", "35264c", true)
  block(930, 262, 86, 58, "9a7f86", "3b3260", false)
  const cx = 742,
    gy = 213
  // Van Hise stands behind the hall.
  B.box(cx + 58, 62, 34, 150, "38346e")
  B.box(cx + 56, 60, 38, 4, "5a65a0")
  B.box(cx + 66, 54, 18, 6, "2c3468")
  for (let y = 70; y < 200; y += 6)
    for (let x = cx + 61; x < cx + 90; x += 5)
      B.box(x, y, 2, 3, rand() > 0.62 ? "ffcf86" : "262a5c")
  const M = layer()
  const stone = "d8b7a0",
    shade = "9d7b88",
    lit = "fff0d8"
  M.box(cx - 118, gy - 62, 236, 66, shade)
  M.box(cx - 118, gy - 62, 236, 2, "f4f7ff")
  M.box(cx - 120, gy - 65, 240, 3, "e4ecff")
  for (const q of [-1, 1]) {
    M.box(cx + q * 98 - 22, gy - 72, 44, 76, stone)
    M.box(cx + q * 98 - 24, gy - 75, 48, 3, "f4f7ff")
  }
  for (let x = cx - 112; x < cx + 112; x += 11)
    for (const [y, h] of [
      [gy - 56, 11],
      [gy - 38, 12],
      [gy - 19, 13],
    ]) {
      if (abs(x + 3 - cx) < 47) continue
      const on = rand() > 0.28
      M.box(x, y, 6, h, on ? "ffbe72" : "2b2247")
      if (on) {
        M.box(x, y, 6, h * 0.5, "ffe2a4")
        M.box(x + 3, y, 1, h, "a8644f")
      }
      M.box(x - 1, y + h, 8, 1, "eef3ff")
    }
  // White balustrades run along both wings.
  for (const q of [-1, 1])
    for (let i = 0; i < 17; i++)
      M.box(cx + q * (54 + i * 4) - 1, gy - 71, 2, 6, "e4ecff")
  for (const q of [-1, 1]) M.box(cx + q * 84 - 34, gy - 72, 68, 2, "f7f9ff")
  // A low roof sits behind the portico.
  for (let i = 0; i < 20; i++)
    M.box(
      cx - 62 + i * 1.8,
      gy - 82 - i,
      124 - i * 3.6,
      1,
      i > 16 ? "f7f9ff" : "4b4a80",
    )
  M.box(cx - 62, gy - 82, 124, 14, stone)
  M.box(cx - 50, gy - 70, 100, 76, stone)
  M.box(cx - 46, gy - 58, 92, 34, "4a2f4c")
  for (let x = cx - 40; x < cx + 38; x += 16) {
    M.box(x, gy - 52, 9, 25, "ffc77c")
    M.box(x, gy - 52, 9, 8, "fff0bf")
  }
  // Banners between the middle columns.
  for (let i = -1; i <= 1; i++) {
    const x = cx + i * 17.4 - 5
    M.box(x, gy - 55, 11, 27, "c22238")
    M.box(x, gy - 55, 2, 27, "e4505a")
    for (const [a, b, h] of [
      [2, 0, 5],
      [4, 4, 3],
      [5, 2, 3],
      [6, 4, 3],
      [8, 0, 5],
    ])
      M.box(x + a, gy - 47 + b, 1.4, h, "fff6e8")
  }
  // Three arches open at ground level.
  M.box(cx - 52, gy - 25, 104, 4, "f7f1e6")
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 20; j++) {
      const w = j < 8 ? sqrt(64 - (8 - j) ** 2) : 8
      M.box(cx + i * 28 - w, gy - 17 + j, 2 * w, 1, j < 9 ? "ffe2a4" : "ffb765")
    }
  for (let i = 0; i < 24; i++) {
    M.box(
      cx - 54 + i * 2.25,
      gy - 70 - i,
      108 - i * 4.5,
      1,
      i < 3 ? lit : i % 8 === 0 ? shade : stone,
    )
    M.box(cx - 56 + i * 2.25, gy - 72 - i, 4, 2, "f7f9ff")
    M.box(cx + 52 - i * 2.25, gy - 72 - i, 4, 2, "cfdcf8")
  }
  for (let i = 0; i < 6; i++) {
    const x = cx - 46 + i * 17.4
    M.box(x, gy - 58, 6, 34, lit)
    M.box(x + 4, gy - 58, 2, 34, "c79c93")
    M.box(x - 1, gy - 60, 8, 3, "ffffff")
  }
  M.box(cx - 54, gy - 63, 108, 4, lit)
  for (let i = 0; i < 6; i++)
    M.box(
      cx - 50 - i * 3,
      gy + 1 + i * 2,
      100 + i * 6,
      2,
      i % 2 ? "c9d3f0" : "f4f7ff",
    )
  M.box(cx, gy - 122, 1, 28, "2a2248")
  for (let i = 0; i < 15; i++)
    M.box(
      cx + 1 + i,
      gy - 121 + round(sin(i / 3)),
      1,
      8,
      i % 2 ? "d9404a" : "fff2e8",
    )
  const G = layer()
  G.ground(hill, (x) => mix("b9c6ee", "8fa0d8", abs(x - 640) / 640), "ffffff")
  for (let i = 0; i < 1500; i++) {
    const x = rand() * W,
      y = hill(x) + rand() ** 1.4 * 110
    G.box(
      x,
      y,
      3 + rand() * 13,
      1,
      pick(["dbe5ff", "a3b2e2", "8795cd", "ffe2cf", "c7d3f7"]),
      0.8,
    )
  }
  // Shovelled paths and Lincoln with a cap of snow.
  for (let i = 0; i < 96; i++)
    for (const q of [-1, 1]) {
      const w = 3 + i * 0.13,
        x = cx + q * (15 + i * 1.35),
        y = 222 + i * 1.15
      G.box(x - w / 2, y, w, 2, i % 5 ? "7d85bd" : "9aa4d6")
    }
  G.box(cx - 13, 218, 26, 16, "cbb3b4")
  G.box(cx - 15, 216, 30, 3, "f7f9ff")
  const br = "3f6a66",
    hi = "6fa898"
  G.box(cx - 8, 197, 16, 19, "2d4c52")
  G.box(cx - 5, 194, 10, 12, br)
  G.box(cx - 3, 187, 6, 7, br)
  G.box(cx - 3, 187, 2, 7, hi)
  G.box(cx - 4, 185, 8, 2, "f7f9ff")
  G.box(cx - 8, 203, 4, 5, hi)
  G.box(cx + 4, 203, 4, 5, br)
  G.box(cx - 5, 207, 4, 9, hi)
  G.box(cx + 1, 207, 4, 9, br)
  for (let i = 0; i < 7; i++)
    for (const q of [-1, 1]) {
      const x = cx + q * (76 + i * 23)
      bare(G, x, hill(x) + 6 + i * 5, 44 + i * 9, "2b2145", "e6eeff")
      if (i % 2 === 0) lamp(G, cx + q * (48 + i * 20), 236 + i * 13, 20 + i * 3)
    }
  const N = layer()
  N.ground(
    (x) =>
      350 -
      34 * exp(-((x / 300) ** 2)) -
      26 * exp(-(((x - W) / 180) ** 2)) +
      2 * sin(x / 19),
    "46508f",
    "9fb0e6",
  )
  for (let i = 0; i < 8; i++)
    pine(N, rand() * 170, 366, 90 + rand() * 110, "10132f", "56649f")
  for (let i = 0; i < 5; i++)
    pine(N, W - rand() * 90, 366, 80 + rand() * 120, "10132f", "56649f")
  return [S, B, M, G, N]
}
// --------------------------------------------------- Washburn Observatory
scenes.observatory = () => {
  seed = 1881
  const S = sky(
    [
      [0, "070c1f"],
      [0.3, "0b1f3f"],
      [0.6, "12415a"],
      [0.86, "1f7076"],
      [1, "5ec2a8"],
    ],
    { x: 330, y: 250, r: 0, warm: 0.1 },
    620,
  )
  for (let i = 0; i < 900; i++) {
    const t = rand() * W,
      d = (rand() + rand() + rand() - 1.5) * 60
    S.box(
      t,
      150 - t * 0.12 + d,
      1,
      1,
      mix("2a5a70", "d9fff2", rand() * 0.6 * (1 - abs(d) / 100)),
    )
  }
  const B = layer()
  for (let k = 0; k < 2; k++)
    B.ground(
      (x) =>
        236 + k * 7 + 7 * sin(x / 71 + k * 2) + 3 * sin(x / 17) + rand() * 3,
      k ? "0d2a3b" : "17475a",
      null,
      Y + 1,
    )
  for (let i = 0; i < 70; i++)
    B.box(
      rand() * 620,
      240 + rand() * 9,
      1 + rand() * 2,
      1,
      pick(["ffd58a", "ffb077", "b9fff0"]),
    )
  const hill = (x) =>
    300 - 66 * exp(-(((x - 760) / 230) ** 2)) + 2 * sin(x / 23)
  const M = layer()
  const cx = 756,
    y = 240
  const wall = "c9b3a4",
    dim = "71637a"
  M.box(cx - 104, y - 34, 208, 44, wall)
  M.box(cx + 30, y - 34, 74, 44, mix(wall, dim, 0.5))
  M.box(cx - 107, y - 38, 214, 4, "efe0cf")
  M.box(cx - 107, y - 35, 214, 1, dim)
  for (let x = cx - 96; x < cx + 98; x += 17) {
    if (abs(x + 4 - cx) < 32) continue
    M.box(x, y - 27, 9, 20, "ffc67c")
    M.box(x, y - 27, 9, 8, "fff0b8")
    M.box(x + 4, y - 27, 1, 20, "7d4a4c")
    M.box(x - 1, y - 7, 11, 2, "efe0cf")
    M.box(x - 1, y - 29, 11, 2, "efe0cf")
  }
  M.box(cx - 36, y - 54, 72, 64, wall)
  M.box(cx + 10, y - 54, 26, 64, mix(wall, dim, 0.45))
  for (let i = -30; i <= 26; i += 14) {
    M.box(cx + i, y - 46, 6, 14, "2a2a48")
    M.box(cx + i, y - 46, 6, 5, "ffcf8c")
  }
  M.box(cx - 8, y - 22, 16, 32, "4b2f47")
  M.box(cx - 6, y - 20, 12, 30, "ffcf8c")
  M.box(cx - 40, y - 59, 80, 6, "efe0cf")
  const R = 42
  for (let j = 0; j <= R; j++) {
    const w = sqrt(R * R - j * j)
    for (let x = -round(w); x <= w; x++) {
      const t = x / (w || 1)
      const rib = [-0.82, -0.48, 0.48, 0.82].some((r) => abs(t - r) < 0.024)
      M.put(
        cx + x,
        y - 59 - j,
        rib
          ? "8ea6b2"
          : t < -0.3
            ? "f2fbf6"
            : t < 0.35
              ? "cfe4e2"
              : t < 0.7
                ? "94b1bd"
                : "5f7d92",
      )
    }
  }
  // The open slit, with the refractor looking out of it.
  for (let j = 6; j < R; j++)
    M.box(
      cx - 7 + j * 0.16,
      y - 59 - j,
      13 - j * 0.12,
      1,
      j > 34 ? "1a3044" : "13202f",
    )
  for (let i = 0; i < 34; i++)
    M.box(
      cx - 2 + i * 0.62,
      y - 84 - i,
      7,
      2,
      i > 28 ? "ffd893" : i % 9 === 0 ? "8c6a52" : "e2c08a",
    )
  M.box(cx - 44, y - 61, 88, 3, "8ea6b2")
  // Little student observatory beside it.
  M.box(cx + 134, y - 6, 32, 20, dim)
  M.box(cx + 134, y - 7, 32, 2, "efe0cf")
  M.oval(cx + 150, y - 7, 15, 13, "9fbcc2")
  M.box(cx + 134, y - 6, 32, 20, dim)
  M.box(cx + 146, y + 1, 7, 13, "ffc67c")
  M.ground(hill, "0e2632", "2f6a66")
  for (let i = 0; i < 1000; i++) {
    const x = rand() * W
    M.box(
      x,
      hill(x) + 2 + rand() * 60,
      1,
      1 + rand() * 3,
      pick(["153b40", "1d5450", "0b1c2a", "2b7166"]),
    )
  }
  for (let i = 0; i < 60; i++)
    M.box(
      cx - 6 - i * 0.6,
      y + 11 + i,
      12 + i * 1.2,
      1,
      i % 3 ? "5c6a70" : "8c9488",
    )
  for (let i = 0; i < 40; i++) {
    const x = rand() * W
    if (abs(x - cx) > 128 && abs(x - cx - 150) > 28)
      pine(M, x, hill(x) + 4, 26 + rand() * 46, "0a1d2b", "1d4a52")
  }
  lamp(M, cx - 62, y + 28, 24)
  lamp(M, cx + 74, y + 26, 24)
  const N = layer()
  N.ground(
    (x) => 346 - 20 * exp(-((x / 260) ** 2)) + 3 * sin(x / 13) + rand() * 3,
    "06101c",
  )
  for (let i = 0; i < 26; i++) {
    const x = i < 16 ? rand() * 240 : W - rand() * 130
    pine(N, x, 366, 60 + rand() * 120, "06101c")
  }
  return [S, B, M, N]
}
// ------------------------------------------------------------ Camp Randall
scenes.randall = () => {
  seed = 1917
  const S = sky(
    [
      [0, "0d0b26"],
      [0.32, "2a1552"],
      [0.62, "5b1f6a"],
      [0.86, "b0356f"],
      [1, "ff7b72"],
    ],
    { x: 700, y: 250, r: 0, warm: 0.36 },
    260,
    [
      [260, 130, 220, "33195a", "6d2f78"],
      [980, 90, 180, "3b1c60", "7b347c"],
      [560, 170, 170, "6d2668", "b84a78"],
    ],
  )
  const B = layer()
  const fan = () =>
    pick(["e0263a", "c81f33", "f04a55", "fff0e4", "ffffff", "b81a2e", "f2b08a"])
  // Seen from the north: suites on the left, the upper deck on the right.
  // The lower bowl fills the gap between them.
  for (let x = 520; x < 900; x++)
    for (let y = 176; y < 240; y++) {
      B.put(x, y, y % 4 === 3 ? "4a2145" : "6d3558")
      if (y % 4 < 2 && rand() > 0.24) B.put(x, y, fan())
    }
  const wall = (x) => 128 + 10 * ((x - 396) / 140) ** 2
  for (let x = 396; x < 540; x++) {
    const top = wall(x),
      c = x < 440 ? "b98a94" : x < 500 ? "a5788a" : "8a6078"
    B.box(x, top, 1, 160, c)
    B.box(x, top - 5, 1, 6, "2a1c48")
    B.box(x, top + 1, 1, 1, "e8c3ac")
    if (x % 9 === 0) B.box(x, top + 2, 1, 150, "976c80")
  }
  for (let x = 404; x < 534; x += 13)
    for (const y of [22, 36]) {
      B.box(x, wall(x) + y, 6, 6, rand() > 0.3 ? "ffcf87" : "3b1a38")
      B.box(x, wall(x) + y, 6, 1, "5a3a58")
    }
  // Stair towers.
  for (const [x, y, w] of [
    [396, 110, 20],
    [514, 118, 26],
  ]) {
    B.box(x, y, w, 180, "c79aa0")
    B.box(x + w * 0.66, y, w * 0.34, 180, "8a6078")
    B.box(x - 1, y - 3, w + 2, 4, "2a1c48")
  }
  // The raked deck rises to the west, open underneath with concrete ribs.
  for (let x = 846; x < 1062; x++) {
    const u = (x - 846) / 216,
      top = 196 - 84 * u ** 0.62,
      deep = 14 + u * 46
    for (let y = round(top); y < top + deep; y++) {
      const row = round(y - top) % 4
      B.put(x, y, row === 3 ? "4a2145" : "6d3558")
      if (row < 2 && rand() > 0.22) B.put(x, y, fan())
    }
    B.box(x, top - 1, 1, 2, "ffd9c4")
    B.box(x, top + deep, 1, 5, "c79aa0")
    B.box(x, top + deep + 5, 1, 110, x % 22 < 5 ? "8a6078" : "33183f")
  }
  for (let k = 0; k < 4; k++) B.box(930, 208 + k * 18, 140, 6, "8a6078")
  // Press box.
  B.box(944, 104, 100, 26, "7a5470")
  B.box(940, 100, 108, 5, "2a1c48")
  for (let k = 0; k < 2; k++)
    for (let x = 948; x < 1040; x += 7) B.box(x, 108 + k * 10, 5, 6, "ffd79a")
  for (const [x, y] of [
    [428, 116],
    [482, 124],
    [966, 98],
    [1022, 94],
  ]) {
    B.box(x - 14, y - 5, 28, 9, "2a1c48")
    for (let i = 0; i < 6; i++) B.box(x - 12 + i * 4.4, y - 3, 3, 5, "fffbe6")
  }
  // The big board, with its name on the back.
  for (let x = 580; x < 822; x += 30) B.box(x, 190, 4, 40, "2a1c48")
  for (let x = 566; x < 836; x++) {
    const y = 134 - 5 * (1 - ((x - 701) / 135) ** 2)
    B.box(x, y, 1, 66, "a888a8")
    B.box(x, y - 3, 1, 3, "2a1c48")
    B.box(x, y + 64, 1, 3, "5f4470")
  }
  B.box(660, 118, 82, 14, "a888a8")
  B.box(660, 115, 82, 3, "2a1c48")
  const type = {
    A: "257755",
    B: "656556",
    C: "744447",
    D: "655556",
    E: "746447",
    F: "746444",
    G: "744557",
    H: "557555",
    I: "722227",
    M: "577555",
    N: "577775",
    O: "755557",
    R: "756555",
    S: "744717",
    T: "722222",
    W: "555775",
  }
  const write = (text, x, y, p, c) =>
    text.split("").forEach((ch, n) => {
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 3; i++)
          if (type[ch] && (parseInt(type[ch][j], 8) >> (2 - i)) & 1)
            B.box(x + (n * 4 + i) * p, y + j * p, p, p, c)
    })
  write("HOME OF THE", 701 - 43, 141, 2, "8c1f38")
  write("WISCONSIN BADGERS", 701 - 100, 161, 3, "8c1f38")
  // Brick arcade, nine tall arches with glass behind them.
  const M = layer()
  const x0 = 474,
    x1 = 930
  M.box(x0, 214, x1 - x0, 76, "a34f42")
  for (let i = 0; i < 1300; i++)
    M.box(
      x0 + rand() * (x1 - x0 - 4),
      216 + rand() * 72,
      4,
      1,
      pick(["b8604c", "8f3f3c", "c4705a"]),
    )
  M.box(x0 - 4, 208, x1 - x0 + 8, 6, "ecccb4")
  M.box(x0 - 4, 213, x1 - x0 + 8, 1, "8a5260")
  M.box(x0 - 2, 201, x1 - x0 + 4, 1, "2a1c48")
  for (let x = x0; x < x1; x += 7) M.box(x, 201, 1, 7, "2a1c48")
  for (let k = 0; k < 9; k++) {
    const x = x0 + 26 + k * 50.5
    for (let j = 0; j < 66; j++) {
      const w = j < 20 ? sqrt(400 - (20 - j) ** 2) : 20,
        v = j < 17 ? sqrt(max(0, 289 - (19 - j) ** 2)) : 17
      M.box(x - w, 222 + j, 2 * w, 1, "ecccb4")
      if (j > 2) M.box(x - v, 222 + j, 2 * v, 1, j < 30 ? "ffcf87" : "f59a5e")
    }
    for (const q of [-9, 0, 8]) M.box(x + q, 224, 2, 64, "4a1c38")
    for (const y of [242, 262]) M.box(x - 17, y, 34, 2, "4a1c38")
    M.box(x + 23, 220, 5, 12, "e0263a")
  }
  // The memorial arch.
  const ax = 120
  const A = layer()
  for (let y = 150; y < 292; y++)
    for (let x = ax - 74; x <= ax + 74; x++) {
      const dx = abs(x - ax),
        open = y > 196 ? dx < 27 : hypot(dx, y - 196) < 27
      if (open || (y < 168 && dx > 66)) continue
      const side =
        dx > 46 && dx < 62 && (y > 214 ? true : hypot(dx - 54, y - 214) < 8)
      if (side && y > 206) {
        A.put(x, y, y > 214 ? "3b1a38" : "4d2444")
        continue
      }
      const lit = x < ax ? "e9cbb4" : "bd97a0"
      A.put(
        x,
        y,
        (y - 150) % 9 === 0
          ? mix(lit, "8a5e6c", 0.5)
          : (x + floor((y - 150) / 9) * 7) % 15 === 0
            ? mix(lit, "8a5e6c", 0.28)
            : lit,
      )
    }
  A.box(ax - 78, 146, 157, 5, "fff0dc")
  A.box(ax - 70, 141, 141, 5, "d9b5a8")
  A.box(ax - 78, 168, 157, 3, "fff0dc")
  A.box(ax - 44, 153, 89, 13, "8a5e6c")
  for (let i = 0; i < 12; i++)
    A.box(ax - 40 + i * 7, 156, i % 4 === 3 ? 3 : 5, 7, "fff0dc")
  for (const q of [-1, 1]) {
    A.box(ax + q * 54 - 6, 128, 12, 14, "8fc2a8")
    A.box(ax + q * 54 - 3, 118, 6, 10, "8fc2a8")
    A.box(ax + q * 54 - 2, 114, 4, 5, "b5e0c6")
  }
  // The arch stands over on the park side, a little further back.
  for (let y = 0; y < 116; y++)
    for (let x = 0; x < 104; x++) {
      const u = 40 + floor(x / 0.64),
        v = 110 + floor(y / 0.64),
        k = (v * W + u) * 4
      if (v < 292 && A.data[k + 3])
        M.put(958 + x, 288 - 116 + y, [A.data[k], A.data[k + 1], A.data[k + 2]])
    }
  M.ground(() => 286, "2a1740", "a34a6b")
  for (let i = 0; i < 900; i++)
    M.box(
      rand() * W,
      288 + rand() * 70,
      4 + rand() * 24,
      1,
      pick(["3a1f50", "52285a", "231338", "7a3560"]),
    )
  for (let y = 290; y < H; y++)
    M.box(
      700 - 90 - (y - 290) * 1.7,
      y,
      180 + (y - 290) * 3.4,
      1,
      y % 3 ? "7a4562" : "93566c",
    )
  for (let i = 0; i < 9; i++)
    crown(M, 330 - i * 34 + rand() * 12, 292, 62 + rand() * 40, [
      "32173c",
      "5a2242",
      "8c2f44",
      "c44a48",
    ])
  for (const [x, h] of [
    [470, 58],
    [944, 54],
    [1070, 84],
  ])
    crown(M, x, 294, h, ["32173c", "5a2242", "8c2f44", "c44a48"])
  // Fans walk in.
  const N = layer()
  for (let i = 0; i < 84; i++) {
    const k = rand(),
      x = 250 + rand() * 830,
      y = 306 + k * 58,
      s = 0.8 + k * 1.2,
      shirt = pick(["d2203a", "d2203a", "b81a30", "fff0e4", "e84452", "3a2148"])
    N.box(
      x,
      y - 21 * s,
      5 * s,
      5 * s,
      pick(["e8b08a", "8a5542", "c98e6c", "5a3630"]),
    )
    N.box(
      x - 0.6 * s,
      y - 22 * s,
      6.2 * s,
      2 * s,
      pick(["d2203a", "2a1530", "fff0e4", "5a3028"]),
    )
    N.box(x - 1 * s, y - 16 * s, 7 * s, 9 * s, shirt)
    N.box(x, y - 7 * s, 2 * s, 7 * s, "1b1230")
    N.box(x + 3 * s, y - 7 * s, 2 * s, 7 * s, "1b1230")
    if (i % 7 === 0) {
      N.box(x + 6 * s, y - 32 * s, 1, 18 * s, "2a1530")
      N.box(x + 6 * s + 1, y - 32 * s, 11 * s, 7 * s, "e0263a")
      N.box(x + 6 * s + 1, y - 30 * s, 11 * s, 1, "ffd0c8")
    }
  }
  return [S, B, M, N]
}
// -------------------------------------------------------- Memorial Union Terrace
function sunburst(L, x, y, s, c, dark, lite) {
  // The fan of rays, a rim, a hub, then the seat and legs.
  const hub = y - 27 * s
  for (let j = -36 * s; j <= 8 * s; j++)
    for (let i = -34 * s; i <= 34 * s; i++) {
      const r = hypot(i, j) / s,
        a = Math.atan2(i, -j)
      if (abs(a) > 1.86 || r > 32) continue
      const k = (a / 1.86) * 5.5,
        near = abs(k - round(k)) * (r * 0.34)
      const solid = r > 28.4 || r < 8.4 || near < 1.15
      if (!solid) continue
      const tone =
        r > 31 || r < 2 ? lite : r > 28.4 ? c : i + j < -6 * s ? lite : c
      L.put(x + i, hub + j, abs(a) > 1.5 && r > 26 ? dark : tone)
    }
  L.oval(x, y - 16 * s, 24 * s, 6 * s, dark)
  L.oval(x, y - 18 * s, 24 * s, 6 * s, c)
  L.oval(x - 3 * s, y - 19 * s, 17 * s, 3.2 * s, lite)
  for (const q of [-19, -11, 12, 18])
    L.line(
      x + q * s,
      y - 14 * s,
      x + q * 1.16 * s,
      y + (abs(q) > 15 ? 2 : 8) * s,
      abs(q) > 15 ? dark : c,
      max(2, round(2.4 * s)),
    )
}
scenes.terrace = () => {
  seed = 1928
  const S = sky(
    [
      [0, "17143f"],
      [0.26, "3b2a74"],
      [0.5, "8a4596"],
      [0.72, "e8658b"],
      [0.88, "ff9a77"],
      [1, "ffd992"],
    ],
    {
      x: 700,
      y: 212,
      r: 46,
      a: "fffbe0",
      b: "ffb06b",
      bands: true,
      warm: 0.22,
    },
    150,
    [
      [420, 120, 240, "5d3585", "b95a9a"],
      [900, 150, 220, "a54b8a", "ff9b8e"],
      [560, 176, 170, "d8627f", "ffc08c"],
      [980, 196, 140, "e27a7c", "ffd39a"],
      [180, 176, 200, "6f3c86", "cf6f94"],
    ],
  )
  const B = layer()
  B.ground(
    (x) => 243 + 4 * sin(x / 90) + 2 * sin(x / 21) + rand() * 2,
    "9a4f80",
    null,
    Y + 1,
  )
  B.ground(
    (x) =>
      x > 850 ? 246 - 14 * exp(-(((x - 1010) / 90) ** 2)) + rand() * 5 : 300,
    "5a2f66",
    null,
    Y + 1,
  )
  for (let i = 0; i < 60; i++)
    B.box(rand() * W, 245 + rand() * 6, 2, 1, pick(["ffd995", "ffb27c"]))
  // Water stays empty here. The page paints a moving reflection into it.
  const M = layer()
  for (let i = 0; i < 6; i++)
    M.box(
      560 + i * 2 - i * 14,
      262 + i * 9,
      40 + i * 5,
      4 + i * 0.6,
      i % 2 ? "7a4658" : "8d5563",
    )
  for (let j = 0; j < 58; j++) {
    const w = 26 + j * 0.95
    M.box(
      604 - j * 1.36 - w / 2,
      258 + j,
      w,
      1,
      j % 5 === 4 ? "4a2a48" : j % 5 === 0 ? "c98474" : "94596a",
    )
  }
  for (let j = 4; j < 58; j += 13)
    for (const q of [-1, 1]) {
      const w = 26 + j * 0.95,
        x = 604 - j * 1.36 + (q * w) / 2
      M.box(x - 1, 252 + j, 3 + j / 20, 10 + j / 6, "3b2140")
      M.box(x - 1, 251 + j, 3 + j / 20, 1, "ffc38c")
    }
  const sit = (x, y, c) => {
    M.box(x, y - 9, 4, 4, "2a1838")
    M.box(x - 1, y - 5, 6, 5, c)
    M.box(x, y, 2, 5, "2a1838")
  }
  sit(596, 262, "d2404a")
  sit(605, 262, "ffd28c")
  const T = layer()
  T.ground((x) => 316 + 1.4 * sin(x / 40), "8a5566", "ffc89a")
  for (let y = 318; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = (y - 306) / 54,
        gx = (x - 560) / p
      if (
        floor(gx / 58) !== floor((gx - 1.4 / p) / 58) ||
        [318, 326, 339].includes(y)
      )
        T.put(x, y, "6a3f5a")
      else if (rand() > 0.94) T.put(x, y, pick(["a56c74", "774a60"]))
    }
  for (let x = 20; x < W; x += 152) {
    // Globe lamps, each with a banner.
    T.box(x, 210, 3, 108, "2a1838")
    T.box(x - 2, 208, 7, 3, "2a1838")
    T.oval(x + 1, 200, 8, 8, "ffe2a0")
    T.oval(x, 199, 5, 5, "fffbe0")
    T.box(x + 4, 224, 14, 27, x % 304 === 20 ? "2f6a5a" : "b8283a")
    T.box(x + 4, 224, 14, 1, "2a1838")
    T.box(x + 9, 233, 4, 9, "ffd992")
  }
  const Y1 = "ffc52e",
    O1 = "f9772f",
    G1 = "3f9e57"
  sunburst(T, 470, 336, 0.92, G1, "1f5c40", "7ccf7a")
  sunburst(T, 662, 338, 0.96, O1, "a83c2c", "ffb06a")
  sunburst(T, 768, 334, 0.9, Y1, "b8731f", "fff08c")
  sunburst(T, 992, 338, 0.96, G1, "1f5c40", "7ccf7a")
  T.box(714, 306, 4, 30, "3a2140")
  T.oval(716, 306, 25, 5, "a5747c")
  T.oval(716, 304, 25, 5, "ffe9d0")
  T.box(708, 291, 6, 12, "d9404a")
  T.box(708, 291, 2, 12, "ff8f8a")
  T.box(721, 294, 5, 9, "fff6dc")
  const N = layer()
  sunburst(N, 874, 366, 1.9, Y1, "b8731f", "fff08c")
  sunburst(N, 560, 380, 1.7, O1, "a83c2c", "ffb06a")
  // An oak leans in from the corner.
  for (let i = 0; i < 1500; i++) {
    const a = rand(),
      x = W - a ** 1.4 * 330,
      y = rand() * (70 - a * 58)
    N.box(
      x,
      y,
      4 + rand() * 6,
      3 + rand() * 3,
      pick([
        "16283a",
        "1d3a40",
        "2a5046",
        "12202f",
        a < 0.3 ? "3f6a4a" : "1d3a40",
      ]),
    )
  }
  N.line(W, 60, 860, 16, "1b1228", 4)
  return [S, B, M, T, N]
}
// ------------------------------------------------------------ Carillon Tower
scenes.carillon = () => {
  seed = 1935
  const S = sky(
    [
      [0, "0b1030"],
      [0.32, "1c2c66"],
      [0.6, "3c5aa0"],
      [0.84, "8a86c8"],
      [0.95, "f0a3b4"],
      [1, "ffd0b4"],
    ],
    { x: 842, y: 176, r: 25, a: "fffdf0", b: "ffdcd4", warm: 0.1 },
    300,
    [
      [420, 140, 220, "2f4688", "6f86c8"],
      [980, 200, 180, "8a7ab8", "f0b0c0"],
      [600, 196, 200, "6a70b4", "b8a6d8"],
    ],
  )
  const B = layer()
  B.ground(
    (x) => 236 + 8 * sin(x / 80) + 3 * sin(x / 19) + rand() * 3,
    "4a568f",
  )
  const far = (x, w, h) => {
    B.box(x, 262 - h, w, h, "35407a")
    B.box(x, 262 - h, w, 2, "8a93cc")
    for (let a = x + 5; a < x + w - 5; a += 8)
      for (let b = 262 - h + 8; b < 256; b += 9)
        B.box(a, b, 4, 4, rand() > 0.5 ? "ffd79a" : "27305f")
  }
  far(520, 96, 44)
  far(880, 60, 118)
  far(950, 90, 46)
  const hill = (x) =>
    298 - 34 * exp(-(((x - 730) / 210) ** 2)) + 2 * sin(x / 27)
  const M = layer()
  M.ground(hill, "23405a", "5f8f7c")
  for (let i = 0; i < 1700; i++) {
    const x = rand() * W
    M.box(
      x,
      hill(x) + 2 + rand() ** 1.3 * 90,
      1 + rand() * 2,
      1 + rand() * 2,
      pick(["2f5a62", "3f7a6a", "1b3048", "ffb9cf", "2a4c5c"]),
    )
  }
  const cx = 728,
    base = 272
  const lit = "f0d6b4",
    mid = "cda68f",
    dk = "7f6480"
  for (let y = 66; y < base; y++) {
    const w = y > 246 ? 31 : 27
    for (let x = -w; x <= w; x++) {
      const j = floor((y - 66) / 7),
        seam = (y - 66) % 7 === 0 || (x + 40 + (j % 2) * 6) % 13 === 0
      const c = x < -w + 12 ? lit : x < w - 14 ? mix(lit, mid, 0.55) : dk
      M.put(cx + x, y, seam ? mix(c, "5a4468", 0.34) : c)
    }
  }
  for (const x of [-15, 8]) {
    M.box(cx + x, 172, 6, 60, "4a3a5c")
    M.box(cx + x, 172, 2, 60, "2c2444")
  }
  // The belfry opens onto the bells. The page swings them.
  for (const x of [-20, -4, 12])
    for (let y = 92; y < 142; y++) {
      const t = y - 92,
        w = t < 5 ? sqrt(25 - (5 - t) ** 2) : 5
      M.box(cx + x + 4 - w, y, 2 * w, 1, y < 116 ? "ffcf86" : "e8925f")
    }
  M.box(cx - 32, 144, 64, 5, "fff0d4")
  M.box(cx - 32, 149, 64, 2, dk)
  M.box(cx - 33, 62, 66, 6, "fff0d4")
  M.box(cx - 33, 68, 66, 2, dk)
  for (let i = 0; i < 6; i++)
    M.box(cx - 32 + i * 12, 53, 6, 9, i < 4 ? lit : dk)
  M.box(cx - 8, 240, 16, 32, "3a2a4c")
  M.box(cx - 6, 243, 12, 29, "ffc67c")
  M.box(cx - 36, base - 4, 72, 8, lit)
  M.box(cx - 40, base + 3, 80, 4, mid)
  for (let i = 0; i < 80; i++)
    M.box(
      cx - 6 - i * 0.55,
      base + 7 + i,
      12 + i * 1.1,
      1,
      i % 4 ? "7a789e" : "a5a0c0",
    )
  const pink = ["8f4f86", "d9729f", "ff9fbe", "ffd3dc"]
  for (const [x, h] of [
    [610, 78],
    [566, 62],
    [664, 54],
    [812, 70],
    [864, 84],
    [930, 66],
    [996, 82],
    [500, 70],
  ])
    crown(M, x, hill(x) + 6, h, pink, "3a2440", 1.6)
  lamp(M, 676, hill(676) + 12, 28)
  lamp(M, 784, hill(784) + 14, 28)
  const N = layer()
  N.ground(
    (x) => 350 - 16 * exp(-((x / 260) ** 2)) + 2 * sin(x / 15) + rand() * 2,
    "101a34",
  )
  crown(
    N,
    1046,
    400,
    300,
    ["2c2248", "5a3468", "a0527f", "e88aa8"],
    "17132c",
    1.5,
  )
  for (let i = 0; i < 12; i++)
    pine(N, rand() * 190, 366, 60 + rand() * 110, "0d1530")
  for (let i = 0; i < 110; i++)
    N.box(
      rand() * W,
      342 + rand() * 16,
      2,
      1,
      pick(["ffb9cf", "e888a8", "8f4f86"]),
    )
  return [S, B, M, N]
}
// ------------------------------------- Morgridge Hall on University Avenue
scenes.morgridge = () => {
  seed = 1205
  const S = sky(
    [
      [0, "1b1a4a"],
      [0.34, "44307a"],
      [0.62, "96508f"],
      [0.82, "e88a8a"],
      [0.94, "ffc08a"],
      [1, "ffe0ae"],
    ],
    {
      x: 420,
      y: 186,
      r: 34,
      a: "fff6d4",
      b: "ffcf9a",
      bands: true,
      warm: 0.16,
    },
    150,
    [
      [300, 120, 240, "5c3a80", "d98a9c"],
      [900, 96, 260, "4a3478", "b9709a"],
      [520, 176, 180, "b4668a", "ffc49d"],
    ],
  )
  const B = layer()
  B.ground((x) => 238 + 5 * sin(x / 70) + rand() * 3, "7a4a7c")
  const far = (x, w, h, c = "4f3568") => {
    B.box(x, 268 - h, w, h, c)
    B.box(x, 268 - h, w, 2, "c97183")
    for (let a = x + 5; a < x + w - 5; a += 8)
      for (let b = 268 - h + 8; b < 258; b += 9)
        B.box(a, b, 4, 4, rand() > 0.45 ? "ffd79a" : "3a2856")
  }
  far(250, 70, 52)
  far(330, 52, 84, "5a3a70")
  far(930, 80, 60)
  far(1006, 74, 96, "46305f")
  const M = layer()
  const street = 296
  // The two-storey wing, then seven floors on tall columns over the corner.
  const tan = "c98f66",
    lit = "f0bd8a",
    dark = "342a52",
    glass = ["4f86b8", "2f5f96", "7fb0d8", "ffd79a", "ffe9bd"]
  const left = 548,
    right = 846,
    top = 62,
    under = 226
  M.box(left - 96, 214, 100, street - 214, "8d5f58")
  M.box(left - 98, 210, 104, 5, lit)
  for (let x = left - 90; x < left - 4; x += 9)
    M.box(x, 224, 6, 62, pick(glass))
  M.box(left, top, right - left, under - top, dark)
  for (let f = 0; f < 7; f++) {
    const y = top + 6 + f * 23
    for (let x = left + 3, n = 0; x < right - 4; x += 10, n++) {
      const open = (n * 7 + f * 5) % 11 > 3 || x > right - 74
      M.box(x, y, 7, 17, open ? pick(glass) : "4a3a66")
      if (open) M.box(x, y, 7, 1, "bcd6ee")
      // Fins shift by half a bay from floor to floor.
      const fin = x + (f % 2 ? 5 : 0) + 2
      if (fin < right - 4) {
        M.box(fin, y - 2, 3, 21, tan)
        M.box(fin, y - 2, 1, 21, lit)
      }
    }
    M.box(left, y - 5, right - left, 3, tan)
    M.box(left, y - 5, right - left, 1, lit)
  }
  M.box(left - 2, top - 4, right - left + 4, 5, lit)
  M.box(left + 60, top - 16, 120, 12, "5a4468")
  M.box(left, under, right - left, 5, "e0a878")
  // The big square window halfway along.
  M.box(left + 128, top + 74, 40, 41, "ffe9bd")
  for (const a of [0, 13, 26, 39]) M.box(left + 128 + a, top + 74, 2, 41, dark)
  M.box(left + 128, top + 93, 40, 2, dark)
  // Lobby, porch and columns.
  M.box(left, under + 5, 190, street - under - 5, "5b3f5e")
  for (let x = left + 4; x < left + 186; x += 11)
    M.box(
      x,
      under + 9,
      9,
      street - under - 12,
      pick(["ffdf9e", "ffcf86", "ffe9bd", "7fb0d8"]),
    )
  M.box(left + 190, under + 5, right - left - 190, street - under - 5, "4a3158")
  for (let x = left + 200; x < right - 8; x += 12)
    M.box(
      x,
      under + 14,
      8,
      street - under - 18,
      pick(["d99a7c", "ffcf86", "6b4a6c"]),
    )
  for (const x of [left + 196, left + 228, left + 260, right - 8]) {
    M.box(x, under + 4, 6, street - under - 2, lit)
    M.box(x + 4, under + 4, 2, street - under - 2, "8d5f58")
  }
  M.box(left + 86, under + 22, 74, 5, lit)
  // Terrace, lawn edge, then the avenue: lanes read from the far side.
  M.box(0, street, W, H - street, "8a6f92")
  M.box(0, street, W, 2, "d9a9ae")
  for (let x = 0; x < W; x += 16) M.box(x, street + 2, 1, 8, "75597f")
  M.box(0, street + 10, W, 6, "3c6a50")
  for (let i = 0; i < 500; i++)
    M.box(
      rand() * W,
      street + 10 + rand() * 6,
      2,
      1,
      pick(["5a8a5e", "ffb060", "2f5444"]),
    )
  M.box(0, street + 16, W, 50, "4b3d66")
  M.box(0, street + 16, W, 2, "a58cb4")
  M.box(0, street + 19, W, 5, "3f8a66")
  M.box(0, street + 25, W, 1, "ffd166")
  for (let x = 8; x < W; x += 44) M.box(x, street + 36, 20, 1, "f4dfd6")
  const gold = ["7a3b34", "b8562f", "f08a34", "ffc24a", "ffe08a"],
    red = ["5a2338", "9a2f3a", "d8473c", "ff7d4e"]
  for (const [x, h, c] of [
    [120, 96, gold],
    [200, 84, red],
    [286, 104, gold],
    [372, 88, red],
    [432, 78, gold],
    [500, 74, gold],
    [884, 92, red],
    [954, 104, gold],
    [1040, 90, red],
  ])
    crown(M, x, street + 6, h, c, "3a2440", 1.6)
  for (const x of [330, 470, 610, 750, 910]) lamp(M, x, street + 8, 34)
  const N = layer()
  N.ground((x) => 351 + 2 * sin(x / 60), "221a3a", "6b4a72")
  crown(
    N,
    40,
    420,
    320,
    ["3a2030", "7a3b34", "c8642f", "f0a040"],
    "1a1430",
    1.5,
  )
  crown(N, 1064, 400, 230, ["35203a", "7c2f3a", "c8473c"], "1a1430", 1.5)
  for (let i = 0; i < 150; i++)
    N.box(
      rand() * W,
      346 + rand() * 12,
      2,
      1,
      pick(["ffb060", "e0643c", "ffd98a"]),
    )
  return [S, B, M, N]
}
// ------------------------------------------------- Lady Liberty on the ice
scenes.ice = () => {
  seed = 1979
  const S = sky(
    [
      [0, "1c1a4c"],
      [0.28, "4a3786"],
      [0.54, "a8569c"],
      [0.76, "f57f8f"],
      [0.9, "ffb287"],
      [1, "ffe6ae"],
    ],
    {
      x: 850,
      y: 232,
      r: 34,
      a: "fffdf0",
      b: "ffd08a",
      bands: true,
      warm: 0.24,
    },
    130,
    [
      [360, 120, 240, "5e3c8e", "b86aa6"],
      [980, 140, 200, "c05f93", "ffaa9a"],
      [600, 184, 200, "e2788a", "ffcb9c"],
      [170, 190, 190, "9a4f94", "f08f9c"],
    ],
  )
  const B = layer()
  for (let i = 0; i < 2; i++)
    B.ground(
      (x) => 240 + i * 5 + 4 * sin(x / 60 + i) + rand() * 3,
      i ? "7a4a86" : "b0688f",
      null,
      Y + 2,
    )
  // Downtown across the lake.
  for (let x = 455; x < 640; x += 9)
    B.box(x, 250 - 8 - rand() * 15, 9, 30, pick(["6a3f7c", "7a4a86", "5c3872"]))
  capitol(B, 552, 250, 0.36, {
    dark: "5c3872",
    mid: "8c5688",
    lit: "ffd2a8",
    hot: "fff0c8",
    dome: "7a4a80",
  })
  for (let i = 0; i < 40; i++)
    B.box(456 + rand() * 180, 238 + rand() * 11, 1, 1, "ffe0a0")
  for (let i = 0; i < 46; i++)
    pine(B, 900 + rand() * 190, 254, 9 + rand() * 18, "5c3872")
  const M = layer()
  for (let y = Y; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = (y - Y) / (H - Y),
        d = abs(x - 850) / (60 + v * 120)
      let c = ramp(
        [
          [0, "ffd2b0"],
          [0.2, "e8a8c4"],
          [0.55, "a792d8"],
          [1, "5f62b0"],
        ],
        v + min(0.2, d * 0.06),
        x,
        y,
      )
      if (d < 1) c = mix(c, "fff0c8", 0.4 * (1 - d) * (y % 3 ? 1 : 0.4))
      M.put(x, y, c)
    }
  for (let i = 0; i < 520; i++) {
    const v = rand() ** 1.6
    M.box(
      rand() * W,
      Y + 3 + v * 105,
      4 + v * 48 * rand(),
      1,
      pick(["fff6ea", "f7d9e4", "8a84cc", "c9bdf0", "ffffff"]),
      0.75,
    )
  }
  for (let i = 0; i < 9; i++) {
    let x = rand() * W,
      y = 268 + rand() * 80
    for (let j = 0; j < 7; j++) {
      const u = x + 14 + rand() * 26,
        v = y + (rand() - 0.5) * 8
      M.line(x, y, u, v, "746fc0")
      x = u
      y = v
    }
  }
  // Fishing shanties.
  for (const [x, y, s, c] of [
    [492, 270, 0.8, "c2404e"],
    [956, 280, 1.15, "3f8f92"],
    [1024, 268, 0.75, "e0a04a"],
  ]) {
    M.box(x, y - 22 * s, 30 * s, 22 * s, c)
    M.box(x + 20 * s, y - 22 * s, 10 * s, 22 * s, mix(c, "3a2450", 0.45))
    for (let j = 0; j < 9 * s; j++)
      M.box(
        x - 3 + j,
        y - 22 * s - j,
        30 * s + 6 - 2 * j,
        1,
        j < 3 ? "fffaf4" : "e4d4ee",
      )
    M.box(x + 5 * s, y - 14 * s, 8 * s, 14 * s, "3a2450")
    M.box(x + 21 * s, y - 16 * s, 6 * s, 6 * s, "ffe0a0")
    M.box(x + 23 * s, y - 37 * s, 3 * s, 11 * s, "3a2450")
    M.box(x - 6, y, 42 * s, 2, "8a84cc")
  }
  // The statue, up to her nose in the lake.
  const g = "7fc0a8",
    hi = "c2ecd2",
    dk = "3f7f80",
    dd = "2a5668",
    x0 = 724,
    y0 = 286
  M.oval(x0, y0 + 1, 74, 9, "8a84cc")
  M.oval(x0, y0 - 1, 66, 6, "f7e4f0")
  for (let j = 0; j < 62; j++) {
    const w = j < 44 ? 27 + 2 * sin(j / 9) : 27 * sqrt(1 - ((j - 44) / 22) ** 2)
    for (let i = -round(w); i <= w; i++) {
      const t = i / w
      let c = t < -0.45 ? hi : t < 0.25 ? g : t < 0.7 ? dk : dd
      const wave = sin((abs(t) * 9 + j * 0.34) * 1.1)
      if ((abs(t) > 0.72 || j > 40) && wave > 0.35) c = mix(c, dd, 0.55)
      M.put(x0 + i, y0 - j, c)
    }
  }
  for (const q of [-1, 1]) {
    M.box(x0 + q * 11 - 6, y0 - 26, 12, 2, dd)
    M.box(x0 + q * 11 - 5, y0 - 21, 10, 4, dd)
    M.box(x0 + q * 11 - 4, y0 - 20, 7, 2, "e8fff0")
    M.box(x0 + q * 11 - 1, y0 - 20, 3, 3, dd)
  }
  M.box(x0 - 3, y0 - 22, 4, 17, hi)
  M.box(x0 + 1, y0 - 22, 3, 18, dk)
  M.box(x0 - 5, y0 - 6, 11, 3, dk)
  M.box(x0 - 33, y0 - 43, 66, 8, g)
  M.box(x0 - 33, y0 - 43, 66, 2, hi)
  M.box(x0 - 33, y0 - 36, 66, 2, dd)
  for (let i = 0; i < 12; i++) M.box(x0 - 29 + i * 5, y0 - 40, 2, 3, "ffe6ae")
  for (let i = 0; i < 7; i++) {
    const a = -PI / 2 + (i - 3) * 0.42
    for (let r = 32; r < 66; r++) {
      const w = (66 - r) / 9
      M.box(
        x0 + cos(a) * r - w / 2,
        y0 - 40 + sin(a) * r * 0.92,
        w + 1,
        2,
        i < 4 ? (r % 11 ? g : hi) : dk,
      )
    }
  }
  // Torch arm.
  for (let j = 0; j < 74; j++)
    M.box(x0 + 62 + sin(j / 24) * 3, y0 - j, 15 - j * 0.05, 1, dk)
  for (let j = 0; j < 74; j++)
    M.box(x0 + 62 + sin(j / 24) * 3, y0 - j, 6, 1, j % 13 === 0 ? dk : g)
  for (let j = 0; j < 74; j++)
    M.box(x0 + 62 + sin(j / 24) * 3, y0 - j, 2, 1, hi)
  M.box(x0 + 54, y0 - 82, 34, 9, g)
  M.box(x0 + 54, y0 - 82, 10, 9, hi)
  M.box(x0 + 50, y0 - 86, 42, 4, hi)
  M.box(x0 + 60, y0 - 92, 22, 6, dk)
  M.oval(x0 + 70, y0 + 1, 26, 5, "f7e4f0")
  M.box(x0 + 62, y0 - 6, 15, 7, dk)
  M.box(x0 + 62, y0 - 6, 5, 7, g)
  for (let i = 0; i < 90; i++)
    M.box(
      x0 - 66 + rand() * 170,
      y0 + 1 + rand() * 5,
      6 + rand() * 8,
      2,
      pick(["fffaf4", "f0dcee", "c9bdf0"]),
    )
  const N = layer()
  N.ground(
    (x) =>
      348 -
      26 * exp(-((x / 270) ** 2)) -
      18 * exp(-(((x - W) / 160) ** 2)) +
      2 * sin(x / 21),
    "4a478f",
    "e4d8ff",
  )
  for (let i = 0; i < 9; i++)
    pine(N, rand() * 180, 366, 60 + rand() * 120, "17153a", "7a78c0")
  for (let i = 0; i < 4; i++)
    pine(N, W - rand() * 70, 366, 70 + rand() * 90, "17153a", "7a78c0")
  return [S, B, M, N]
}

// ------------------------------------------------------------------- output
function num(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(key, buf) {
  const b = Buffer.concat([Buffer.from(key), buf])
  return Buffer.concat([num(buf.length), b, num(crc32(b))])
}
// Indexed PNG. Nearby colours share an entry until the palette fits.
function png(data, w, h) {
  let index, palette, bits
  for (bits = 0; bits < 6; bits++) {
    palette = new Map([["-", 0]])
    index = new Uint8Array(w * h)
    let ok = true
    const m = 255 << bits
    for (let i = 0; i < w * h && ok; i++) {
      const k = i * 4
      if (!data[k + 3]) continue
      const key =
        ((data[k] & m) << 16) | ((data[k + 1] & m) << 8) | (data[k + 2] & m)
      let v = palette.get(key)
      if (v === undefined) {
        if (palette.size > 255) ok = false
        v = palette.size
        palette.set(key, v)
      }
      index[i] = v
    }
    if (ok) break
  }
  const colors = Buffer.alloc(palette.size * 3)
  const half = bits ? 1 << (bits - 1) : 0
  for (const [key, i] of palette)
    if (i)
      colors.set(
        [
          min(255, (key >> 16) + half),
          min(255, ((key >> 8) & 255) + half),
          min(255, (key & 255) + half),
        ],
        i * 3,
      )
  const rows = Buffer.alloc((w + 1) * h)
  for (let y = 0; y < h; y++)
    rows.set(index.subarray(y * w, y * w + w), y * (w + 1) + 1)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk(
      "IHDR",
      Buffer.concat([num(w), num(h), Buffer.from([8, 3, 0, 0, 0])]),
    ),
    chunk("PLTE", colors),
    chunk("tRNS", Buffer.from([0])),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ])
}
const out = "public/imgs/campus/"
fs.mkdirSync(out, { recursive: true })
for (const [name, draw] of Object.entries(scenes)) {
  const layers = draw(),
    stack = new Uint8Array(W * H * 4 * layers.length),
    flat = new Uint8Array(W * H * 4)
  layers.forEach((l, i) => {
    stack.set(l.data, W * H * 4 * i)
    for (let k = 0; k < flat.length; k += 4)
      if (l.data[k + 3]) flat.set(l.data.subarray(k, k + 4), k)
  })
  const a = png(stack, W, H * layers.length),
    b = png(flat, W, H)
  fs.writeFileSync(out + name + "-layers.png", a)
  fs.writeFileSync(out + name + ".png", b)
  console.log(
    name,
    layers.length,
    "layers",
    round(a.length / 1024) + " kB",
    "print",
    round(b.length / 1024) + " kB",
  )
}
