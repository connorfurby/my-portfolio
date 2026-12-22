// Four single-engine fighters in a diamond, pointing south. Metres, y up.
import { glyphs } from "./glyphs"
type V = [number, number, number]
export function buildJets() {
  const pos: number[] = [],
    nor: number[] = [],
    tint: number[] = [],
    fx: number[] = []
  const tri = (a: V, b: V, c: V, rgb: number, glow = 0) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      n = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ],
      l = Math.hypot(...n) || 1
    for (const p of [a, b, c]) {
      pos.push(...p)
      nor.push(n[0] / l, n[1] / l, n[2] / l)
      tint.push(
        ((rgb >> 16) & 255) / 255,
        ((rgb >> 8) & 255) / 255,
        (rgb & 255) / 255,
        glow,
      )
      fx.push(glow > 0.9 ? 2 : 0, 0)
    }
  }
  const S = 2
  for (const [ox, oy, oz] of [
    [0, 0, 0],
    [-20, -2, -19],
    [20, -2, -19],
    [0, -4, -38],
  ]) {
    const p = (x: number, y: number, z: number): V => [
      ox + x * S,
      oy + y * S,
      oz + z * S,
    ]
    const top = 0x8a90a8,
      low = 0x5f6680,
      dark = 0x3a4058
    // A faceted body: nose, shoulders, tail pipe.
    const ring = (z: number, w: number, h: number, y = 0): V[] => [
      p(0, y + h, z),
      p(w, y, z),
      p(0, y - h * 0.7, z),
      p(-w, y, z),
    ]
    const hoops = [
      ring(7.8, 0.02, 0.02, 0),
      ring(5, 0.75, 0.75),
      ring(1, 1.5, 1.1),
      ring(-4, 1.4, 0.9),
      ring(-7, 0.75, 0.75),
    ]
    for (let i = 1; i < hoops.length; i++)
      for (let j = 0; j < 4; j++) {
        const a = hoops[i - 1][j],
          b = hoops[i - 1][(j + 1) % 4],
          c = hoops[i][(j + 1) % 4],
          d = hoops[i][j],
          rgb = j === 0 || j === 3 ? top : low
        tri(a, b, c, rgb, 0.15)
        tri(a, c, d, rgb, 0.15)
      }
    // Canopy.
    tri(p(0, 1.5, 3.4), p(0.5, 0.8, 4.8), p(-0.5, 0.8, 4.8), 0xe0a848, 0.6)
    tri(p(0, 1.5, 3.4), p(0.6, 0.9, 1.6), p(0.5, 0.8, 4.8), 0xc8903a, 0.6)
    tri(p(0, 1.5, 3.4), p(-0.5, 0.8, 4.8), p(-0.6, 0.9, 1.6), 0xc8903a, 0.6)
    for (const q of [-1, 1]) {
      // Wings, tailplanes and the two canted fins.
      tri(p(q * 1, 0, 2.6), p(q * 5.4, 0, -2), p(q * 5.4, 0, -3), top, 0.15)
      tri(p(q * 1, 0, 2.6), p(q * 5.4, 0, -3), p(q * 1.2, 0, -3.8), low, 0.15)
      tri(
        p(q * 0.9, 0, -4.2),
        p(q * 3.4, 0, -6.8),
        p(q * 3.3, 0, -7.6),
        top,
        0.15,
      )
      tri(
        p(q * 0.9, 0, -4.2),
        p(q * 3.3, 0, -7.6),
        p(q * 0.8, 0, -7),
        low,
        0.15,
      )
      tri(
        p(q * 1, 0.6, -3.4),
        p(q * 2.2, 3.2, -6.4),
        p(q * 1.1, 0.6, -6.6),
        dark,
        0.1,
      )
      // Wing-tip lights.
      tri(
        p(q * 5.3, 0.1, -2),
        p(q * 5.8, 0.3, -2.6),
        p(q * 5.3, 0.1, -3),
        q > 0 ? 0xff4a4a : 0x5fff9a,
        1,
      )
    }
    // Burners.
    for (const [w, len, rgb] of [
      [0.62, 5.4, 0xff9a3a],
      [0.4, 3.2, 0xfff0c4],
    ]) {
      const e = ring(-7, w, w)
      for (let j = 0; j < 4; j++)
        tri(e[j], e[(j + 1) % 4], p(0, 0, -7 - len), rgb, 1)
    }
  }
  return {
    position: new Float32Array(pos),
    normal: new Float32Array(nor),
    tint: new Float32Array(tint),
    fx: new Float32Array(fx),
  }
}

// The video board after the catch, laid over the everyday one.
export function buildBoard([sx, sy, sz]: number[], lift: number) {
  const pos: number[] = [],
    nor: number[] = [],
    tint: number[] = [],
    fx: number[] = []
  const c = Math.cos(-0.44),
    s = Math.sin(-0.44)
  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    z: number,
    rgb: number,
  ) => {
    const at = (u: number, v: number) => [
      sx + 47 + u * c - z * s,
      sy + v * lift,
      sz + 104 + u * s + z * c,
    ]
    const p = [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)]
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(...p[i])
      nor.push(s, 0, -c)
      tint.push(
        ((rgb >> 16) & 255) / 255,
        ((rgb >> 8) & 255) / 255,
        (rgb & 255) / 255,
        1,
      )
      fx.push(2, 0)
    }
  }
  rect(-15.3, 14.6, 30.6, 11.2, -4.75, 0xfff0dc)
  const px = 0.86
  ;["TOUCH", "DOWN"].forEach((word, row) => {
    const from = ((word.length * 4 - 2) / 2) * px
    word.split("").forEach((ch, n) => {
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 3; i++)
          if ((parseInt(glyphs[ch][j], 8) >> (2 - i)) & 1)
            rect(
              from - (n * 4 + i) * px - px / 2,
              22.8 - row * 5.4 + (2.5 - j) * px - px / 2,
              px,
              px,
              -5.05,
              0xc5050c,
            )
    })
  })
  return {
    position: new Float32Array(pos),
    normal: new Float32Array(nor),
    tint: new Float32Array(tint),
    fx: new Float32Array(fx),
  }
}
