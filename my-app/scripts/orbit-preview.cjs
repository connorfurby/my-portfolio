// Make a local review loop from the same renderer used by the homepage.
// All frames use the same color table to preserve the pixel edges.
const fs = require("node:fs"),
  ts = require("typescript")
const engine = {}
const source = fs.readFileSync("components/madison/isthmus.ts", "utf8")
new Function(
  "exports",
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText,
)(engine)
const { renderer, W, H } = engine
const paint = renderer(),
  frame = new Uint32Array(W * H)
const colors = new Map(),
  matte = new Uint32Array(frame.length)
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = y * W + x
    const k = Math.max(
      0,
      Math.floor(18 - Math.hypot(x - W * 0.5, (y - 127) * 1.3) / 15),
    )
    matte[i] =
      (i * 715621) % 1777 < 2 && y < 220
        ? 0xffd9bed6
        : (0xff21101a + k * 0x030104) >>> 0
  }
const total = 120
function render(i) {
  const turn = (i * Math.PI * 2) / total
  paint(frame, 0.55 + turn, 0.39 + 0.065 * Math.cos(turn * 2), i / 20)
  for (let k = 0; k < frame.length; k++) if (!frame[k]) frame[k] = matte[k]
}
for (let i = 0; i < total; i += 10) {
  render(i)
  for (const v of frame) colors.set(v, (colors.get(v) || 0) + 1)
}
const palette = [...colors.keys()]
  .sort((a, b) => colors.get(b) - colors.get(a))
  .slice(0, 256)
const rgb = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]
const index = new Map(palette.map((v, i) => [v, i]))
function closest(v) {
  if (index.has(v)) return index.get(v)
  const [r, g, b] = rgb(v)
  let score = Infinity,
    match = 0
  for (let j = 0; j < palette.length; j++) {
    const [x, y, z] = rgb(palette[j])
    const error = (x - r) ** 2 + (y - g) ** 2 + (z - b) ** 2
    if (error < score) {
      score = error
      match = j
    }
  }
  index.set(v, match)
  return match
}
const u16 = (v) => [v & 255, v >> 8]
const parts = [
  Buffer.from("GIF89a"),
  Buffer.from([
    ...u16(W),
    ...u16(H),
    247,
    0,
    0,
    ...Array.from({ length: 256 }, (_, i) => rgb(palette[i])).flat(),
  ]),
  Buffer.from([33, 255, 11]),
  Buffer.from("NETSCAPE2.0"),
  Buffer.from([3, 1, 0, 0, 0]),
]
function compress() {
  const dictionary = new Map(),
    bytes = []
  let size = 9,
    next = 258,
    bits = 0,
    count = 0
  function emit(value) {
    bits |= value << count
    count += size
    while (count >= 8) {
      bytes.push(bits & 255)
      bits >>>= 8
      count -= 8
    }
  }
  emit(256)
  let code = closest(frame[0])
  for (let i = 1; i < frame.length; i++) {
    const v = closest(frame[i]),
      pair = code * 256 + v
    const known = dictionary.get(pair)
    if (known !== undefined) {
      code = known
      continue
    }
    emit(code)
    if (next === 1 << size && size < 12) size++
    if (next < 4096) dictionary.set(pair, next++)
    else {
      emit(256)
      dictionary.clear()
      next = 258
      size = 9
    }
    code = v
  }
  emit(code)
  emit(257)
  if (count > 0) bytes.push(bits & 255)
  const out = Buffer.from(bytes)
  for (let j = 0; j < out.length; j += 255) {
    const block = out.subarray(j, j + 255)
    parts.push(Buffer.from([block.length]), block)
  }
  parts.push(Buffer.from([0]))
}
for (let i = 0; i < total; i++) {
  render(i)
  parts.push(
    Buffer.from([
      33,
      249,
      4,
      4,
      5,
      0,
      0,
      0,
      44,
      0,
      0,
      0,
      0,
      ...u16(W),
      ...u16(H),
      0,
      8,
    ]),
  )
  compress()
}
parts.push(Buffer.from([59]))
fs.writeFileSync("Madison-orbit.gif", Buffer.concat(parts))
