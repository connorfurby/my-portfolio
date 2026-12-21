// Shoreline: a compact display face drawn on an eleven-unit grid.
// Each byte is a row, read from the left edge of an eight-pixel cell.
import fs from "node:fs"
import { deflateSync } from "node:zlib"
const bitmap = {
  A: "387ceec6c6fefec6c6",
  B: "fcfec6c6fcc6c6fefc",
  C: "3c7ee6c0c0c0e67e3c",
  D: "f8fceec6c6c6eefcf8",
  E: "fefec0c0fcc0c0fefe",
  F: "fefec0c0fcfcc0c0c0",
  G: "3c7ee6c0decee67e3c",
  H: "c6c6c6fefec6c6c6c6",
  I: "f8f83030303030f8f8",
  J: "3e3e060606c6ee7c38",
  K: "c6ce dc f8 f0 f8 dc ce c6",
  L: "c0c0c0c0c0c0c0fefe",
  M: "c3e7ffffdbc3c3c3c3",
  N: "c6e6f6fefededec6c6",
  O: "387ceec6c6c6ee7c38",
  P: "fcfec6c6fefcc0c0c0",
  Q: "387ceec6c6dcee7c36",
  R: "fcfec6c6fefcf8dcce",
  S: "7efec0e07c0e06fefc",
  T: "fefe38383838383838",
  U: "c6c6c6c6c6c6ee7c38",
  V: "c6c6c6c6c6ee6c7c38",
  W: "c3c3c3c3dbffffe7c3",
  X: "c6c6ee7c387ceec6c6",
  Y: "c6c6ee7c3838383838",
  Z: "fefe0e1c3870e0fefe",
  a: "000078fc0c7cccfc7c",
  b: "c0c0f8fcccccc cfcf8",
  c: "000078fcc0c0c0fc78",
  d: "0c0c7cfcccccccfc7c",
  e: "000078fccc fcc0fc78",
  f: "387c60f8f860606060",
  g: "00007cfcccc cfc7c0cf878",
  h: "c0c0f8fccccccccccc",
  i: "c000c0c0c0c0c0c0c0",
  j: "180018181818181818f070",
  k: "c0c0ccd8f0e0f0d8cc",
  l: "c0c0c0c0c0c0c0e060",
  m: "0000f6ffdbdbdbdbdb",
  n: "0000f8fccccccccccc",
  o: "000078fcccccccfc78",
  p: "0000f8fcccccccfcf8c0c0",
  q: "00007cfcccccccfc7c0c0c",
  r: "0000d8fce0c0c0c0c0",
  s: "00007cfcc0780cfcf8",
  t: "6060f8f86060607c38",
  u: "0000ccccccccccfc7c",
  v: "0000ccccccccfc7830",
  w: "0000c3c3dbdbff7e66",
  x: "0000cccc783078cccc",
  y: "0000ccccccccccfc7c0cf8",
  z: "0000fcfc183060fcfc",
  0: "78fccccccccc ccfc78",
  1: "3070f030303030fcfc",
  2: "78fccc0c183060fcfc",
  3: "f8fc0c3c380c0cfcf8",
  4: "0c1c3c6cc cfcfc0c0c",
  5: "fcfcc0f8fc0c0cfcf8",
  6: "3870c0f8fcccc cfc78",
  7: "fcfc0c183060606060",
  8: "78fcccfc78ccccfc78",
  9: "78fcccc cfc7c0c1830",
  ".": "00000000000000c0c0",
  "'": "c0c080",
  "’": "c0c080",
  "!": "c0c0c0c0c0c000c0c0",
  "-": "00000000f8f8",
  ":": "0000c0c00000c0c0",
  " ": "00",
}
const concat = (...a) => Buffer.concat(a)
const u16 = (...a) => {
  let b = Buffer.alloc(2 * a.length)
  a.forEach((x, i) => b.writeUInt16BE(x & 65535, i * 2))
  return b
}
const u32 = (...a) => {
  let b = Buffer.alloc(4 * a.length)
  a.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4))
  return b
}
const pad = (b) => concat(b, Buffer.alloc(-b.length & 3))
const sum = (b) => {
  let s = 0
  for (let i = 0; i < b.length; i += 4) s = (s + b.readUInt32BE(i)) >>> 0
  return s
}
const codes = [
  0,
  ...Object.keys(bitmap)
    .map((x) => x.charCodeAt(0))
    .sort((a, b) => a - b),
]
let glyf = Buffer.alloc(0),
  offsets = [],
  metrics = []
for (const code of codes) {
  offsets.push(glyf.length)
  const rows = Buffer.from(
    (bitmap[String.fromCharCode(code)] || "fc84b4b48484fc").replaceAll(" ", ""),
    "hex",
  )
  const pts = []
  let width = 0
  rows.forEach((row, y) => {
    for (let x = 0; x < 8; x++) {
      if (!(row & (128 >> x))) continue
      const start = x
      while (x < 8 && row & (128 >> x)) x++
      width = Math.max(width, x)
      const l = 100 * start,
        r = 100 * x,
        t = 900 - y * 100
      pts.push([l, t], [r, t], [r, t - 100], [l, t - 100])
    }
  })
  metrics.push((width || 3) * 100 + 125, 0)
  if (!pts.length) continue
  const ys = pts.map((p) => p[1])
  const deltas = (n) =>
    u16(...pts.map((p, i) => p[n] - (i ? pts[i - 1][n] : 0)))
  glyf = concat(
    glyf,
    pad(
      concat(
        u16(pts.length / 4, 0, Math.min(...ys), width * 100, Math.max(...ys)),
        u16(...Array.from({ length: pts.length / 4 }, (_, i) => 4 * i + 3)),
        u16(0),
        Buffer.alloc(pts.length, 1),
        deltas(0),
        deltas(1),
      ),
    ),
  )
}
offsets.push(glyf.length)
let n = codes.length
const ends = [...codes.slice(1), 65535],
  power = 2 ** Math.floor(Math.log2(n))
const cmap = concat(
  u16(0, 1, 3, 1),
  u32(12),
  u16(
    4,
    16 + 8 * n,
    0,
    2 * n,
    2 * power,
    Math.log2(power),
    2 * n - 2 * power,
    ...ends,
    0,
    ...ends,
    ...ends.map((c, i) => (c === 65535 ? 1 : i + 1 - c)),
  ),
  Buffer.alloc(2 * n),
)
let strings = Buffer.alloc(0),
  records = []
for (const [i, v] of [
  "Connor Furby portfolio",
  "Shoreline",
  "Regular",
  "Shoreline1",
  "Shoreline Regular",
  "Version 1.0",
  "Shoreline-Regular",
].entries()) {
  const b = Buffer.from(v, "utf16le").swap16()
  records.push(3, 1, 1033, i, b.length, strings.length)
  strings = concat(strings, b)
}
const tables = {
  "OS/2": concat(
    u16(0, 680, 400, 5, 0, 650, 600, 0, 80, 650, 600, 0, 300, 50, 300, 0),
    Buffer.alloc(10),
    u32(1, 0, 0, 0),
    Buffer.from("CFBY"),
    u16(64, 32, 8217, 975, -250, 0, 975, 250),
  ),
  cmap,
  glyf,
  head: concat(
    u32(65536, 65536, 0, 0x5f0f3cf5),
    u16(3, 1200),
    u32(0, 3800000000, 0, 3800000000),
    u16(0, -200, 800, 900, 0, 8, 2, 1, 0),
  ),
  hhea: concat(
    u32(65536),
    u16(975, -250, 0, 925, 0, 125, 800, 1, 0, 0, 0, 0, 0, 0, 0, n),
  ),
  hmtx: u16(...metrics),
  loca: u32(...offsets),
  maxp: concat(u32(65536), u16(n, 160, 40, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)),
  name: concat(u16(0, 7, 90, ...records), strings),
  post: concat(u32(0x30000, 0), u16(-100, 50), Buffer.alloc(20)),
}
const keys = Object.keys(tables).sort()
let pos = 12 + keys.length * 16,
  check = sum(concat(u32(65536), u16(10, 128, 3, 32)))
for (const k of keys) {
  const t = tables[k],
    b = pad(t),
    s = sum(b)
  check += sum(concat(Buffer.from(k), u32(s, pos, t.length))) + s
  pos += b.length
}
const dirs = [],
  data = []
let at = 44 + 20 * keys.length
for (const k of keys) {
  const raw = tables[k],
    s = sum(pad(raw))
  if (k === "head") raw.writeUInt32BE((0xb1b0afba - check) >>> 0, 8)
  const z = deflateSync(raw),
    b = z.length < raw.length ? z : raw
  dirs.push(Buffer.from(k), u32(at, b.length, raw.length, s))
  data.push(pad(b))
  at += pad(b).length
}
fs.writeFileSync(
  "app/fonts/Shoreline.woff",
  concat(
    Buffer.from("wOFF"),
    u32(65536, at),
    u16(keys.length, 0),
    u32(pos, 65536, 0, 0, 0, 0, 0),
    ...dirs,
    ...data,
  ),
)
