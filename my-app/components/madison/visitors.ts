// The big things that turn up in the stranger scenes: a flying saucer, and the
// glass domes a town would need on Mars.
const { cos, sin, PI, sqrt } = Math
export function buildSaucer() {
  const position: number[] = [],
    normal: number[] = [],
    tint: number[] = [],
    fx: number[] = []
  const N = 28
  // A lathe: each ring is a radius, a height, a colour and how much it glows.
  const rings: [number, number, number, number][] = [
    [0.05, -0.16, 0xd8ffd0, 1],
    [0.3, -0.16, 0x6aff7a, 0.95],
    [0.34, -0.12, 0x3a4258, 0],
    [0.7, -0.05, 0x78829a, 0],
    [0.98, 0.03, 0xc8d0dc, 0.1],
    [1, 0.06, 0xc8d0dc, 0.1],
    [0.8, 0.13, 0x78829a, 0],
    [0.44, 0.2, 0xc8d0dc, 0.05],
    [0.4, 0.22, 0x3a4258, 0],
    [0.36, 0.34, 0x8ae0ff, 0.75],
    [0.2, 0.45, 0xd8ffd0, 0.8],
    [0.02, 0.48, 0xffffff, 0.8],
  ]
  const push = (p: number[], n: number[], rgb: number, glow: number) => {
    position.push(...p)
    normal.push(...n)
    tint.push(
      ((rgb >> 16) & 255) / 255,
      ((rgb >> 8) & 255) / 255,
      (rgb & 255) / 255,
      glow,
    )
    fx.push(0, 0)
  }
  for (let i = 0; i + 1 < rings.length; i++) {
    const [r, y] = rings[i],
      [s, z, rgb, glow] = rings[i + 1],
      up = r - s,
      out = z - y,
      len = sqrt(up * up + out * out) || 1
    for (let j = 0; j < N; j++) {
      const a = (j / N) * PI * 2,
        b = ((j + 1) / N) * PI * 2,
        m = (a + b) / 2,
        n = [(cos(m) * out) / len, up / len, (sin(m) * out) / len],
        // Running lights round the rim, two colours in turn.
        lamp = i === 4 && j % 2 === 0,
        c = lamp
          ? j % 4
            ? 0xff6ad0
            : 0x6aff7a
          : j % 7 === 3 && i > 2 && i < 7
            ? 0x78829a
            : rgb,
        g = lamp ? 1 : glow,
        p = [
          [cos(a) * r, y, sin(a) * r],
          [cos(b) * r, y, sin(b) * r],
          [cos(b) * s, z, sin(b) * s],
          [cos(a) * s, z, sin(a) * s],
        ]
      for (const k of [0, 1, 2, 0, 2, 3]) push(p[k], n, c, g)
    }
  }
  return {
    position: new Float32Array(position),
    normal: new Float32Array(normal),
    tint: new Float32Array(tint),
    fx: new Float32Array(fx),
  }
}
// Middle, radius and floor of each dome: the Capitol, State Street, the hill,
// the avenue, the stadium and the western halls.
const domes: [number, number, number, number][] = [
  [0, 0, 175, 20],
  [-420, -8, 130, 10],
  [-1190, -40, 150, 8],
  [-1540, -80, 165, 24],
  [-1830, 180, 150, 12],
  [-2322, 521, 210, 6],
  [-640, -250, 120, 8],
  [-2560, -340, 170, 8],
  [-2960, -260, 130, 8],
]
export function domeLines() {
  const out: number[] = []
  for (const [x, z, r, y] of domes) {
    const at = (a: number, b: number) => [
      x + cos(a) * cos(b) * r,
      y + sin(b) * r * 0.82,
      z + sin(a) * cos(b) * r,
    ]
    const rows = 7,
      cols = 20
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        // Every other row is turned half a pane, which makes the triangles.
        const step = (PI * 2) / cols,
          a = (i + (j % 2) / 2) * step,
          b = (j / rows) * (PI / 2),
          c = ((j + 1) / rows) * (PI / 2)
        out.push(...at(a, b), ...at(a + step, b))
        out.push(...at(a, b), ...at(a + step / 2, c))
        out.push(...at(a, b), ...at(a - step / 2, c))
      }
  }
  return new Float32Array(out)
}
