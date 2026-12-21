// Shoreline panoramas. The interactive layers sit over these static prints.
import fs from "node:fs"
import { deflateSync, crc32 } from "node:zlib"
const W = 864,
  H = 216
const { floor, round, cos, sin, max, min, abs, exp, hypot } = Math
const data = Buffer.alloc(W * H * 3)
let seed
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const pick = (a) => a[floor(rand() * a.length)]
const color = (v) =>
  typeof v === "string" ? v.match(/../g).map((x) => parseInt(x, 16)) : v
const mix = (a, b, t) =>
  color(a).map((v, i) => round(v + (color(b)[i] - v) * max(0, min(t, 1))))
function box(x, y, w, h, col) {
  x = round(x)
  y = round(y)
  const rgb = color(col)
  for (let j = max(0, y); j < min(H, y + round(h)); j++)
    for (let i = max(0, x); i < min(W, x + round(w)); i++)
      data.set(rgb, (j * W + i) * 3)
}
function stroke(x, y, r, t, col, w = 1) {
  const n = max(1, abs(r - x), abs(t - y))
  for (let i = 0; i <= n; i++)
    box(x + (i * (r - x)) / n, y + (i * (t - y)) / n, w, w, col)
}
function oval(x, y, w, h, col) {
  for (let j = -h; j <= h; j++) {
    const dx = round(w * Math.sqrt(1 - (j / h) ** 2))
    box(x - dx, y + j, 2 * dx + 1, 1, col)
  }
}
function get(x, y) {
  const i = (round(y) * W + round(x)) * 3
  return [...data.subarray(i, i + 3)]
}
function tree(x, y, h, c, rim) {
  box(x - 1, y - h, 2, h, c)
  for (let j = 3; j < h - 2; j++) {
    let w = j * (0.13 + rand() * 0.12) * (j % 7 < 2 ? 0.64 : 1)
    box(x - w, y - h + j, 2 * w + 1, 2, c)
    if (j % 4 === 0) {
      stroke(x - w, y - h + j, x - 1 - w, y - h + j + 2, c)
      if (rim) box(x - w, y - h + j, 2, 1, rim)
    }
  }
}
const ink = "0b0b1c",
  gold = "ffc183",
  lit = "ffe5ae"
function skyline(i, y, x) {
  for (let j = 0; j < 2; j++) {
    let l = -12
    while (l < W) {
      const w = 7 + floor(rand() * 16),
        h = floor(6 + rand() * (j ? 43 : 63))
      const c = j ? pick(["211b3b", "261941", "321f49"]) : "593567"
      box(l, y - h, w, h, c)
      box(l, y - h, 2, h, j ? "523369" : "714277")
      box(l + 3, y - h - 3, w / 2, 3, c)
      box(l, y - h, w, 1, "b56080")
      if (rand() > 0.8) {
        box(l + 4, y - h - 13, 1, 13, c)
        box(l + 4, y - h - 13, 1, 1, "ff7264")
      }
      for (let m = l + 3; m < l + w - 2; m += 4)
        for (let k = y - h + 4; k < y; k += 4)
          if (rand() > 0.55)
            box(
              m,
              k,
              2,
              1,
              pick(
                j
                  ? ["dc7882", "efa280", "8561af", "4d4279", "764375"]
                  : ["835388", "945385"],
              ),
            )
      l += w
    }
  }
  // Capitol colonnades and lantern.
  box(x - 57, y - 25, 114, 25, ink)
  box(x - 57, y - 26, 114, 1, gold)
  for (let j = -51; j < 52; j += 5) {
    box(x + j, y - 21, 3, 18, "af5f6f")
    box(x + j, y - 21, 1, 18, lit)
  }
  for (let j = 0; j < 10; j++)
    box(x - 59 + j * 4, y - 25 - j, 118 - j * 8, 1, j === 9 ? "bf7d82" : ink)
  box(x - 19, y - 53, 38, 24, ink)
  for (let j = -17; j < 19; j += 4) {
    box(x + j, y - 51, 2, 16, gold)
    box(x + j + 1, y - 51, 1, 16, "b76575")
  }
  for (let j = 0; j < 31; j++) {
    let d = round(18 * Math.sqrt(1 - (j / 31) ** 2))
    box(x - d, y - 55 - j, 2 * d + 1, 1, ink)
    for (let k = -2; k <= 2; k++)
      box(x + d * k * 0.44, y - 55 - j, 1, 1, k <= 0 ? "d58279" : "7d5179")
  }
  box(x - 22, y - 56, 45, 2, gold)
  box(x - 4, y - 92, 9, 8, ink)
  box(x - 2, y - 91, 2, 4, lit)
  box(x, y - 102, 1, 11, lit)
}
function cabin(x, y, snow) {
  box(x - 38, y - 37, 76, 37, "291935")
  for (let j = 0; j < 9; j++) box(x - 38, y - j * 4, 76, 1, "66354b")
  box(x + 20, y - 65, 8, 40, "38203a")
  for (let i = 0; i < 29; i++) {
    box(x - 47 + i * 1.45, y - 31 - i, 94 - i * 2.9, 1, "231834")
    box(x - 47 + i * 1.45, y - 34 - i, 6, 2, snow ? "b8d5f6" : "e68567")
    box(x + 41 - i * 1.45, y - 34 - i, 6, 2, snow ? "7983c4" : "8f4961")
  }
  for (let j of [-29, 12]) {
    box(x + j, y - 23, 17, 14, "9f4258")
    box(x + j + 1, y - 22, 14, 12, "ffac6e")
    box(x + j + 2, y - 21, 12, 6, "ffda93")
    box(x + j + 7, y - 23, 2, 14, ink)
    box(x + j, y - 17, 16, 1, ink)
  }
  box(x - 6, y - 21, 13, 21, ink)
  box(x - 4, y - 20, 9, 18, "64314e")
  box(x + 3, y - 11, 1, 2, lit)
  oval(x, y - 40, 5, 5, gold)
  box(x, y - 46, 1, 12, ink)
  box(x - 5, y - 40, 11, 1, ink)
}
function dish(x, y) {
  for (let j = -1; j <= 1; j += 2) {
    stroke(x, y - 35, x + 22 * j, y, "251736", 4)
    stroke(x, y - 23, x + 17 * j, y, "ad789d")
  }
  box(x - 19, y - 18, 40, 4, "302347")
  for (let i = -41; i <= 41; i++) {
    const v = y - 31 - i * i * 0.014 + i * 0.48
    stroke(x + i, y - 58 + i * 0.48, x + i, v, "201937")
    box(x + i, v, 2, 2, "735075")
    if (i % 6 === 0) stroke(x + i, y - 58 + i * 0.48, x + i, v, "49305b")
    box(x + i, y - 60 + i * 0.48, 2, 2, "ffbba3")
  }
  stroke(x - 40, y - 78, x + 18, y - 91, "fa9989")
  stroke(x + 36, y - 43, x + 18, y - 91, "c96e9b")
  box(x + 16, y - 92, 6, 5, "ffa98e")
}
function wheel(x, y) {
  const cy = y - 54
  for (let i of [-1, 1]) stroke(x, cy, x + 20 * i, y, "291840", 4)
  oval(x, cy, 6, 6, ink)
  oval(x, cy, 3, 3, lit)
  for (let j = 0; j < 3; j++) {
    let l = x + 53 + j * 23
    box(l, y - 25, 20, 25, "302044")
    box(l + 3, y - 13, 14, 8, gold)
    for (let i = 0; i <= 11; i++)
      box(
        l + 9 - i,
        y - 36 + i,
        2 * i + 1,
        1,
        (i + j) % 4 ? "d65a78" : "ffcf8d",
      )
  }
}
function lighthouse(x, y) {
  for (let j = 0; j < 54; j++)
    box(
      x - 13 + j * 0.11,
      y - j,
      26 - j * 0.22,
      1,
      floor(j / 11) % 2 ? "bc4967" : "ffbf95",
    )
  box(x - 9, y - 65, 18, 12, ink)
  box(x - 7, y - 64, 14, 8, lit)
  box(x - 13, y - 55, 26, 2, ink)
  for (let i = 0; i < 10; i++) box(x - 11 + i, y - 66 - i, 23 - 2 * i, 1, ink)
  box(x, y - 83, 1, 10, ink)
  for (let j = 8; j < 54; j += 17) box(x - 1, y - j, 3, 5, ink)
}
const sections = [
  ["city", "28204f", "ae4e88", "ff976b", "703963", 592],
  ["rail", "20234f", "5a548d", "ffad83", "483467", 647],
  ["signal", "102c4a", "286e85", "75dec8", "234465", 565],
  ["arcade", "312065", "bc539b", "ff9e80", "6d3476", 618],
  ["camp", "1f2054", "6360a0", "fd9591", "383263", 568],
  ["beacon", "182b52", "3a699e", "ff9d91", "3d416e", 651],
  ["dawn", "432554", "cd5975", "ffbc80", "84405f", 574],
]
for (let id = 0; id < sections.length; id++) {
  seed = 127 + id * 391
  const [name, a, b, c, d, sx] = sections[id],
    sy = id === 0 ? 89 : 101,
    Y = 155
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const light = exp(-(((x - sx) / 142) ** 2 + ((y - sy) / 77) ** 2))
      const v =
        y < 70
          ? mix(ink, a, y / 70)
          : y < 120
            ? mix(a, b, (y - 70) / 50)
            : mix(b, c, (y - 120) / 36)
      box(x, y, 1, 1, mix(v, c, 0.6 * light + rand() * 0))
    }
  for (let j = 0; j < 710; j++) {
    const x = rand() * W,
      y = rand() * 121
    box(x, y, 1, 1, mix(get(x, y), "ffebd8", rand() * 0.75))
    if (j % 65 === 0) {
      box(x - 1, y, 3, 1, "fbd5e4")
      box(x, y - 2, 1, 5, "ffcde8")
    }
  }
  if (id === 2 || id === 4) {
    for (let x = 0; x < W; x++) {
      let h = sin(x / 51) + 0.45 * sin(x / 23),
        y = 80 + 23 * h
      for (let j = 0; j < 50; j++)
        box(
          x - j * 0.15,
          y - j,
          1,
          1,
          mix(
            get(x, y - j),
            id === 2 ? "65ffc7" : "c18ee6",
            0.46 * (1 - j / 50) ** 2 * (0.74 + 0.26 * sin(x * 17)),
          ),
        )
    }
  }
  const radius = [37, 26, 17, 34, 22, 20, 39][id]
  for (let j = -radius; j <= radius; j++) {
    let dr = round(Math.sqrt(radius * radius - j * j))
    if (j > 9 && j % 5 === 1) continue
    box(
      sx - dr,
      sy + j,
      2 * dr + 1,
      1,
      mix(
        "fff3cf",
        id === 2 ? "baefe2" : "ffb580",
        (j + radius) / (2 * radius),
      ),
    )
  }
  for (let j = 0; j < 42; j++) {
    const x = rand() * W,
      y = 40 + rand() * 89,
      k = mix(get(x, y), b, 0.27)
    for (let i = 0; i < 6; i++)
      box(
        x + rand() * 39,
        y + i * 1.6,
        20 + rand() * 53,
        i === 5 ? 1 : 2,
        i === 5 ? mix(k, c, 0.35) : k,
      )
  }
  for (let k = 0; k < 3; k++) {
    const m = mix(d, ink, k * 0.27)
    for (let x = 0; x < W; x++) {
      const z =
        123 +
        11 * k +
        sin(x / 53 + k) * 14 +
        cos(x / 13) * 4 +
        sin(x / 6) * 2 +
        rand() * 3
      box(x, z, 1, Y - z + 1, m)
      if (x % 3 === 0) tree(x, z + 3, 3 + rand() * 10, m)
    }
  }
  if (id === 0) skyline(id, Y, 592)
  if (id === 2) dish(640, Y)
  if (id === 3) wheel(585, Y)
  if (id === 4) cabin(624, Y, true)
  if (id === 5) {
    oval(580, Y, 62, 16, "261e41")
    lighthouse(579, Y - 10)
  }
  if (id === 6) {
    cabin(663, Y, false)
    for (let i = 0; i < 20; i++)
      tree(720 + rand() * 70, Y, 20 + rand() * 56, ink)
  }
  if (id === 1) {
    for (let j = 0; j < 11; j++) {
      let x = 85 * j
      for (let i = -42; i <= 42; i++) {
        const h = 29 - Math.sqrt(42 ** 2 - i ** 2) * 0.56
        box(x + i, 116, 1, h, "271c40")
        box(x + i, 116 + h, 1, 2, "583457")
      }
      box(x - 43, 116, 5, 46, ink)
    }
    box(0, 111, W, 7, ink)
    box(0, 111, W, 1, "db958c")
    for (let i = 0; i < W; i += 70) {
      box(i, 91, 2, 20, ink)
      box(i, 91, 8, 1, ink)
      box(i + 5, 92, 3, 1, lit)
    }
  }
  const water = mix(a, ink, 0.5)
  for (let j = 0; j < H - Y; j++)
    for (let x = 0; x < W; x++) {
      const offset = round(sin(j * 17) * 4 + (rand() - 0.5) * j * 0.34)
      const rgb = get(min(W - 1, max(0, x + offset)), Y - 1 - round(j * 1.25))
      box(x, Y + j, 1, 1, mix(rgb, water, 0.32 + j * 0.009 + rand() * 0.18))
    }
  for (let i = 0; i < 2900; i++) {
    let x = rand() * W,
      j = rand() * 60
    box(
      x,
      Y + j,
      rand() * 7,
      1,
      mix(
        get(x, Y + j),
        abs(x - sx) < 30 ? lit : pick([b, ink, d]),
        rand() * 0.59,
      ),
    )
  }
  for (let sign of [1, -1])
    for (let i = 0; i < 108; i++) {
      let x = rand() * 166
      tree(
        sign === 1 ? x : W - x,
        H,
        16 + rand() * 79 * (1 - x / 166) + 26 * (1 - x / 166),
        i < 50 ? mix(a, ink, 0.56) : ink,
      )
    }
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++) {
      const f = min(1, max(0, (y - 173) / 42), 1)
      const shade = 0.66 * exp(-(((x - 240) / 216) ** 2))
      box(
        x,
        y,
        1,
        1,
        mix(get(x, y), ink, max(f, shade, (34 - y) / 34)).map((v) => v & 252),
      )
    }
  save(name)
}
function num(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(key, buf) {
  const b = Buffer.concat([Buffer.from(key), buf])
  return Buffer.concat([num(buf.length), b, num(crc32(b))])
}
function save(name) {
  let rows = Array.from({ length: H }, (_, j) =>
    Buffer.concat([
      Buffer.from([0]),
      data.subarray(j * W * 3, (j + 1) * W * 3),
    ]),
  )
  fs.writeFileSync(
    "public/imgs/route/" + name + ".png",
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk(
        "IHDR",
        Buffer.concat([num(W), num(H), Buffer.from([8, 2, 0, 0, 0])]),
      ),
      chunk("IDAT", deflateSync(Buffer.concat(rows), { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  )
}
