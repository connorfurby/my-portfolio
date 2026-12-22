// Bozho, the sea serpent of Lake Mendota. Metres, y up, swimming west.
export function buildSerpent() {
  const pos: number[] = [],
    nor: number[] = [],
    tint: number[] = [],
    fx: number[] = []
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    glow = 0.42,
  ) => {
    for (const axis of [0, 1, 2])
      for (const s of [-1, 1]) {
        const half = [w / 2, h / 2, d / 2],
          [u, v] = [(axis + 1) % 3, (axis + 2) % 3],
          at = (a: number, b: number) => {
            const p = [x, y, z]
            p[axis] += s * half[axis]
            p[u] += a * half[u]
            p[v] += b * half[v]
            return p
          },
          n = [0, 0, 0]
        n[axis] = s
        for (const p of [
          at(-1, -1),
          at(1, -1),
          at(1, 1),
          at(-1, -1),
          at(1, 1),
          at(-1, 1),
        ]) {
          pos.push(...p)
          nor.push(...n)
          tint.push(
            ((rgb >> 16) & 255) / 255,
            ((rgb >> 8) & 255) / 255,
            (rgb & 255) / 255,
            glow,
          )
          fx.push(0, 0)
        }
      }
  }
  const skin = 0x4fc08a,
    belly = 0xd8e08c,
    fin = 0xe0705c
  // Three humps, each lower than the last, then the tip of the tail.
  for (const [hx, r] of [
    [7, 4.4],
    [17, 3.6],
    [25.5, 2.6],
  ])
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI,
        x = hx - Math.cos(a) * r,
        y = Math.sin(a) * r * 1.05 - 0.5
      box(x, y, 0, 1.5, 1.5, 2, skin)
      box(x, y - 0.5, 0, 1.3, 0.8, 2.08, belly)
      if (i % 3 === 0 && i && i < 12) box(x, y + 1.2, 0, 0.8, 1.1, 0.4, fin)
    }
  box(31.5, 1, 0, 0.9, 3, 0.9, skin)
  box(32, 2.9, 0, 2.4, 1.1, 0.5, fin)
  // Neck and head.
  for (let i = 0; i < 9; i++) {
    const x = 0.4 - Math.sin(i * 0.36) * 1.5
    box(x, i * 1.05 - 0.4, 0, 1.9 - i * 0.04, 1.15, 1.9, skin)
    box(x - 0.5, i * 1.05 - 0.4, 0, 1.1, 0.9, 1.7, belly)
    if (i % 2) box(x + 1.25, i * 1.05, 0, 0.8, 0.8, 0.4, fin)
  }
  box(-1.2, 9.4, 0, 4.4, 2, 2.5, skin)
  box(-1.8, 8.3, 0, 3.4, 0.5, 2.2, belly)
  box(-3.5, 9.9, 0, 0.3, 0.35, 1.4, 0x1c3a34)
  for (const s of [-1, 1]) {
    box(-0.9, 10.8, s * 0.9, 1.1, 1.1, 0.8, 0xfff6e0, 0.6)
    box(-1.35, 10.8, s * 0.9, 0.4, 0.6, 0.85, 0x18163c)
    box(0.6, 10.9, s * 0.9, 0.5, 1.3, 0.5, fin)
  }
  return {
    position: new Float32Array(pos),
    normal: new Float32Array(nor),
    tint: new Float32Array(tint),
    fx: new Float32Array(fx),
  }
}
