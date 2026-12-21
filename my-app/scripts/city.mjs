// Draw the skyline once at build time. All coordinates are in virtual pixels.
import fs from "node:fs"
import { deflateSync, crc32 } from "node:zlib"
const W = 960,
  H = 540,
  Y = 378,
  X = 722
const pixels = Buffer.alloc(W * H * 3)
let seed = 499
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const int = (n) => Math.floor(rand() * n)
const rgb = (c) =>
  typeof c === "string" ? c.match(/../g).map((s) => parseInt(s, 16)) : c
const mix = (a, b, k) =>
  rgb(a).map((n, i) =>
    Math.round(n + (rgb(b)[i] - n) * Math.max(0, Math.min(1, k))),
  )
const get = (x, y) =>
  Array.from(pixels.subarray((y * W + x) * 3, (y * W + x) * 3 + 3))
function rect(x, y, w, h, c) {
  const color = rgb(c)
  for (
    let j = Math.max(0, Math.floor(y));
    j < Math.min(H, Math.floor(y + h));
    j++
  )
    for (
      let i = Math.max(0, Math.floor(x));
      i < Math.min(W, Math.floor(x + w));
      i++
    )
      pixels.set(color, (j * W + i) * 3)
}
function line(x, y, a, b, c) {
  const n = Math.max(Math.abs(a - x), Math.abs(b - y), 1)
  for (let t = 0; t <= n; t++)
    rect(
      Math.round(x + ((a - x) * t) / n),
      Math.round(y + ((b - y) * t) / n),
      1,
      1,
      c,
    )
}
function ellipse(x, y, w, h, c) {
  for (let j = -h; j <= h; j++) {
    let k = Math.round(w * Math.sqrt(1 - (j / h) ** 2))
    rect(x - k, y + j, 2 * k + 1, 1, c)
  }
}
const stops = [
  [0, "0b0c23"],
  [96, "211e51"],
  [180, "453581"],
  [247, "93529e"],
  [303, "f57e91"],
  [360, "ffb47e"],
  [378, "ffca89"],
]
for (let y = 0; y < Y; y++) {
  const j = stops.findIndex((s) => s[0] > y),
    [ya, ca] = stops[j - 1],
    [yb, cb] = stops[j]
  let base = mix(ca, cb, (y - ya) / (yb - ya))
  for (let x = 0; x < W; x++) {
    let k = Math.hypot(x - X, y - 258)
    let color = mix(base, "ff9968", Math.exp((-k * k) / 24000) * 0.85)
    rect(
      x,
      y,
      1,
      1,
      mix(
        "100f2c",
        color,
        0.38 + 0.62 * Math.min(1, Math.max(0, (x - 145) / 490)),
      ),
    )
  }
}
for (let i = 0; i < 780; i++) {
  const x = int(W),
    y = int(264)
  if (y > int(326) + 55) continue
  const c = mix(get(x, y), "ffe7ef", rand() * 0.82 + 0.1)
  rect(x, y, 1, 1, c)
  if (i % 32 === 0) {
    rect(x - 2, y, 5, 1, c)
    rect(x, y - 2, 1, 5, c)
    rect(x, y, 1, 1, "ffffff")
  }
}
for (const [x, y, l] of [
  [565, 96, 60],
  [870, 147, 36],
  [410, 58, 23],
]) {
  for (let i = 0; i < l; i++) {
    const j = x + i,
      k = y - Math.floor(i * 0.44)
    rect(j, k, 1, 1, mix(get(j, k), "ffe6ec", 0.92 * (1 - i / l) ** 2))
  }
  rect(x - 1, y, 3, 1, "fff8ec")
}
// Band the solar disc near the horizon.
for (let j = -87; j <= 87; j++) {
  if (j > 5 && (j + 3) % 11 < Math.ceil((j - 4) / 18)) continue
  const k = Math.round(Math.sqrt(87 ** 2 - j * j))
  rect(X - k, 258 + j, 2 * k + 1, 1, mix("fff6c6", "ff9273", (j + 87) / 160))
}
function cloud(x, y, w, h, base, rim) {
  for (let i = 0; i < 36; i++) {
    const dx = int(w),
      dy = Math.round((1 - Math.abs(dx / w - 0.5) * 2) * h * rand())
    const a = x + dx,
      b = y - dy,
      r = 4 + int(w / 4)
    rect(a, b - 1, r, 2, rim)
    rect(a - 4, b + 1, r + 9, y - b + 1, base)
  }
  for (let i = 0; i < 17; i++)
    rect(x + int(w * 1.36) - w * 0.1, y + int(8), int(w * 0.26), 1, base)
}
cloud(829, 181, 180, 42, "653980", "ae568d")
cloud(778, 189, 138, 16, "a5508b", "eb7990")
cloud(499, 225, 122, 16, "8b4988", "ce648d")
cloud(878, 251, 110, 51, "ad507c", "ff9784")
cloud(527, 271, 116, 10, "eb777e", "ffb580")
cloud(767, 265, 109, 7, "f47e7a", "ffb880")
cloud(31, 263, 235, 60, "332858", "60437d")
cloud(324, 295, 147, 26, "65326b", "9b4b80")
for (let i = 0; i < 46; i++) {
  let x = 380 + int(580),
    y = 202 + int(118)
  rect(x, y, 5 + int(48), 1, mix(get(x, y), "ffb493", 0.34))
}
for (let i = 0; i < 8; i++) {
  let x = 577 + int(78),
    y = 157 + int(43)
  line(x - 4, y - 2, x, y + 1, "302046")
  line(x, y + 1, x + 3, y - 2, "302046")
}
for (let x = 0; x < W; x++) {
  let y = 320 + 13 * Math.sin(x * 0.018) + 7 * Math.sin(x * 0.053) + int(4)
  rect(x, y, 1, Y - y, "924c7a")
}
const lights = ["ffb76f", "ffe5aa", "fd8c6e", "ed8296", "b9a4fb"]
function block(x, y, w, d) {
  const wall = ["683967", "3a2859", "211b40", "16152f"][d],
    shade = ["793f6b", "513261", "372552", "282142"][d]
  rect(x, y, w, Y - y, wall)
  rect(x + (x < X ? w * 0.72 : 0), y, w * 0.28, Y - y, shade)
  rect(x, y, w, 1, d === 0 ? "c36781" : "965379")
  if (w > 11) {
    rect(x + 2, y - 3, w - 6, 3, wall)
    rect(x + 4, y - 5, int(w * 0.5), 3, wall)
  }
  if (rand() < 0.32) {
    const z = int(20) + 6
    rect(x + 4, y - z, 1, z, wall)
    rect(x + 4, y - z, 1, 1, "ff8077")
  }
  let pitch = 3 + int(3)
  for (let j = y + 4; j < Y - 2; j += pitch)
    for (let a = x + 2; a < x + w - 2; a += 4) {
      let c = rand() < 0.31 ? lights[int(5)] : shade
      rect(a, j, 2, 1 + int(2), d === 0 ? mix(wall, c, 0.44) : c)
    }
}
for (let i = 0; i < 2; i++)
  for (let x = -3; x < W;) {
    let w = 6 + int(21)
    block(x, Y - 22 - int(61) + i * 7, w, i)
    x += w - 1
  }
function capitol() {
  const dark = "322041",
    mid = "76405b",
    lite = "ffbb7f",
    glow = "ffe5a2"
  function bar(w, y, h, c = dark) {
    rect(X - w, y, w * 2 + 1, h, c)
  }
  function columns(w, y, h, n) {
    bar(w, y, h)
    for (let i = -w + 2; i < w; i += n) {
      rect(X + i, y, 2, h, mid)
      rect(X + i + 2, y, 2, h, lite)
      rect(X + i + 2, y, 1, h, glow)
    }
  }
  bar(64, 325, 49)
  bar(68, 322, 4, mid)
  bar(68, 322, 1, lite)
  columns(60, 327, 24, 7)
  bar(61, 350, 4, mid)
  for (let i = 0; i < 12; i++)
    bar(32 - i * 2, 322 - i, 1, i === 0 ? lite : dark)
  columns(27, 292, 23, 5)
  bar(31, 290, 4)
  bar(31, 289, 1, lite)
  columns(24, 282, 7, 4)
  for (let j = 0; j <= 42; j++) {
    const w = Math.round(25 * Math.sqrt(1 - (j / 45) ** 2))
    bar(w, 281 - j, 1)
    for (let i = -3; i <= 3; i++)
      rect(X + Math.round((i * w) / 3.4), 281 - j, 1, 1, i < 1 ? mid : "ac5e56")
    rect(X - w, 281 - j, 2, 1, "ce7059")
  }
  bar(26, 281, 2)
  bar(26, 283, 1, lite)
  bar(10, 239, 3)
  columns(6, 227, 12, 4)
  bar(8, 226, 2)
  bar(5, 222, 4)
  bar(3, 219, 3)
  bar(1, 211, 8)
  rect(X + 1, 213, 2, 3, mid)
}
capitol()
for (let x = -5; x < W;) {
  const w = 10 + int(29)
  let h = 17 + int(46)
  if (Math.abs(x - X) < 66) h = 10 + int(17)
  block(x, Y - h, w, 2)
  x += w - 2
}
for (let [x, y, w] of [
  [509, 291, 29],
  [548, 265, 22],
  [604, 298, 30],
  [828, 282, 33],
  [888, 304, 43],
  [371, 284, 38],
  [83, 264, 30],
])
  block(x, y, w, 2)
for (let i = 0; i < 400; i++) {
  let x = int(W)
  ellipse(x, Y - 4, 2 + int(8), 2 + int(9), "10112b")
}
rect(0, Y - 5, W, 6, "100f28")
for (let i = 0; i < 150; i++) rect(int(W), Y - 3, 1 + int(4), 1, lights[int(5)])
for (let j = 0; j < H - Y; j++) {
  let shift = 0
  for (let x = 0; x < W; x++) {
    if (rand() < 0.23) shift = Math.round((rand() - 0.5) * (5 + j * 0.32))
    let a = get(Math.max(0, Math.min(W - 1, x + shift)), Y - 1 - j)
    let b = mix("834583", "10102e", j / 148)
    rect(x, Y + j, 1, 1, mix(b, a, 0.84 - j / 280))
  }
}
for (let i = 0; i < 4600; i++) {
  const x = int(W),
    y = Y + int(H - Y),
    c = get(x, y)
  let hot = Math.abs(x - X) < rand() * 120
  rect(
    x,
    y,
    1 + int(21),
    1,
    mix(
      c,
      rand() < 0.48 ? "14142e" : hot ? "ffb074" : "bc7bcb",
      rand() * (hot ? 0.85 : 0.47),
    ),
  )
}
function pine(x, y, h, c) {
  rect(x - 1, y - h, 3, h, c)
  for (let j = 4; j < h; j++) {
    let k = Math.floor(j * 0.21 * (0.35 + rand() * 0.65))
    rect(x - k, y - h + j, 2 * k + 1, 2, c)
    if (j % 6 === 0) {
      line(x, y - h + j, x + k + 4, y - h + j + 6, c)
      line(x, y - h + j, x - k - 3, y - h + j + 4, c)
    }
  }
}
for (let i = 0; i < 72; i++) {
  let x = int(250)
  pine(x, 402 + int(30), 20 + int(68) + (250 - x) * 0.41, "111129")
}
for (let x = 0; x < 320; x++) {
  const y = Math.floor(358 + x * 0.19 + 5 * Math.sin(x / 20))
  rect(x, y, 2, 540 - y, "0b0b20")
}
for (let i = 0; i < 100; i++) {
  let x = int(380)
  ellipse(x, 455 + Math.floor(x * 0.18) + int(30), 30, 15 + int(31), "0b0b20")
}
for (let i = 0; i < 45; i++) {
  let x = int(130)
  pine(W - x, 506 - int(32), 29 + int(44) + Math.max(0, 90 - x) * 1.5, "0c0c21")
}
for (let x = 0; x < W; x++) {
  let y = 535 - 138 * Math.pow(x / W, 13) - 25 * Math.sin(x / 80)
  rect(x, y, 1, 155, "0b0b20")
}
function num(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(key, data) {
  const b = Buffer.concat([Buffer.from(key), data])
  return Buffer.concat([num(data.length), b, num(crc32(b))])
}
const rows = Array.from({ length: H }, (_, y) =>
  Buffer.concat([
    Buffer.from([0]),
    pixels.subarray(y * W * 3, (y + 1) * W * 3),
  ]),
)
fs.writeFileSync(
  "public/madison.png",
  Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk(
      "IHDR",
      Buffer.concat([num(W), num(H), Buffer.from([8, 2, 0, 0, 0])]),
    ),
    chunk("IDAT", deflateSync(Buffer.concat(rows), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]),
)
