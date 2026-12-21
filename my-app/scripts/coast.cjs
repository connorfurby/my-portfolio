// Build a small indexed scene from the original portfolio photograph.
// The water, cliff and clouds use separate ramps. Coordinates are in source pixels.
const fs = require("node:fs")
const q = require("next/dist/server/lib/squoosh/impl")
const ramps = {
  sky: "181736 292352 433470 654685 955591 c4648f ed7885 ff997d ffc38e ffe6ae fff2c8",
  rock: "090925 181330 2a193d 3f244c 56305a 793b62 9c5367 c46a68 f3916d ffbe85",
  sea: "101136 1b1d4c 273263 304880 3e6199 5484b2 69a7c2 8ccbd0 bae2d6 ffe6c9 fff5d2",
}
const pal = (s) =>
  s.split(" ").map((v) => [0, 2, 4].map((k) => parseInt(v.slice(k, k + 2), 16)))
const sky = pal(ramps.sky),
  rock = pal(ramps.rock),
  sea = pal(ramps.sea)
const limit = (v, a, b) => Math.max(a, Math.min(b, v))
const sample = (p, n) => p[limit(Math.floor(n), 0, p.length - 1)]
const mix = (a, b, t) =>
  a.map((c, i) => Math.round(c + (b[i] - c) * limit(t, 0, 1)))
let seed = 9021
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
async function build() {
  const im = await q.decodeBuffer(fs.readFileSync("public/imgs/banner1.jpg"))
  const full = await q.resize({ image: im, width: 1440 })
  fs.writeFileSync(
    "public/imgs/shore.jpg",
    await q.encodeJpeg(full, { quality: 84 }),
  )
  const scene = await q.resize({ image: im, width: 512 }),
    { width: w, height: h, data } = scene
  const cliff = [
    [119, 97],
    [132, 101],
    [136, 114],
    [140, 117],
    [155, 111],
    [164, 123],
    [177, 115],
    [181, 105],
    [192, 93],
    [219, 86],
    [226, 71],
    [239, 96],
    [242, 87],
    [265, 108],
    [284, 159],
    [290, 185],
  ]
  function edge(y) {
    const j = cliff.findIndex((a) => a[0] >= y)
    if (j < 1) return 0
    const [a, b] = cliff[j - 1],
      [c, d] = cliff[j]
    return b + ((d - b) * (y - a)) / (c - a)
  }
  function dot(x, y, c) {
    if (x >= 0 && x < w && y >= 0 && y < h)
      data.set([...c, 255], (y * w + x) * 4)
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        [r, g, b] = data.subarray(i, i + 3),
        l = 0.26 * r + 0.54 * g + 0.2 * b
      const d = ((x % 2) + (y % 2) * 2 - 1.5) * 0.18 + rand() * 0.16
      const horizon = Math.round(41 - x / 165)
      const t = y - horizon,
        k = Math.abs(x - 354)
      let c
      if (t < 0) {
        c = sample(
          sky,
          3.4 + (3 * y) / 41 + (l - 185) / 19 + 1.3 * Math.exp(-k / 80) + d,
        )
        if ((x - 354) ** 2 + (y - 42) ** 2 < 25 ** 2 && ![29, 35].includes(y))
          c = sky[y < 28 ? 10 : 9]
      } else {
        let band = l - (146 - 0.26 * y)
        c = sample(sea, 3.9 + band / 19 + d - 0.005 * y)
        const glow = Math.exp(-t / 65)
        c = mix(
          c,
          sky[limit(Math.floor(4 + band / 22), 2, 8)],
          Math.round(glow * 8) / 10,
        )
        if (
          k < 10 + t * 0.48 &&
          rand() < 0.64 * glow * (1 - k / (14 + t * 0.6))
        )
          c = sky[6 + Math.floor(rand() * 4)]
        if (
          (r > b + 7 && x < 129 && y > 126) ||
          (y > 130 && x < edge(y) && l < 106)
        )
          c = sample(rock, (l - 10) / 20 + d)
      }
      dot(x, y, c)
    }
  // Restore the tiny seated figure after downsampling.
  const sprite = [
    "...ddd....",
    "..dddd....",
    "..ddds....",
    "...ds.....",
    "..jjo.....",
    ".jjjos....",
    ".jjjo.s...",
    ".jjjjo.s..",
    "..ddddddd.",
    "....dd..dd",
  ]
  sprite.forEach((line, y) =>
    [...line].forEach((v, x) => {
      if (v !== ".")
        dot(
          92 + x,
          118 + y,
          { d: rock[0], j: rock[3], o: rock[7], s: rock[9] }[v],
        )
    }),
  )
  fs.writeFileSync(
    "public/imgs/tide.png",
    await q.encodePng({ width: w, height: h, data }),
  )
}
build().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
