// The Kohl Center, LaBahn Arena and the pavilion between them, from photos and
// the map. Two sweeps of glass, north and south, wrapped round a stack of pale
// concrete drums with a big flat box on top.
import type { Kit } from "./avenue"
import { SKIN, SPAN } from "./blocks"
import { PANE, STOREY } from "./panes"
type V = [number, number, number]
type P2 = [number, number]
type Face = (
  pts: V[],
  rgb: number,
  kind: number,
  glow: number,
  coords: number[],
  seed: number,
) => void
const { PI, cos, sin, hypot, round, max, min, atan2 } = Math

const CX = -1030,
  CZ = 587,
  R = 67.5
const LABAHN: P2[] = [
    [-1194, 502.6],
    [-1128.6, 528.4],
    [-1139.6, 556.4],
    [-1154.4, 550.6],
    [-1171.8, 594.4],
    [-1202.6, 582.4],
    [-1210.4, 575],
    [-1210.4, 543],
  ],
  PAVILION: P2[] = [
    [-1153.6, 552.4],
    [-1097.6, 574.8],
    [-1097.6, 602],
    [-1079, 602.2],
    [-1079, 641.6],
    [-1117, 626],
    [-1117, 604.4],
    [-1126, 597.4],
    [-1158, 595.6],
    [-1169, 589],
  ]
// Outlines on the map that this replaces.
export const onKohl = (p: P2[]) => {
  let x = 0,
    z = 0
  for (const [a, b] of p) {
    x += a / p.length
    z += b / p.length
  }
  return (
    hypot(x - CX, z - CZ) < 58 ||
    hypot(x + 1172, z - 548) < 40 ||
    hypot(x + 1118, z - 598) < 34
  )
}

export function buildKohl(
  k: Kit,
  face: Face,
  cap: (p: P2[], y: number, rgb: number) => void,
) {
  const { PLAIN, WINDOWS, LIGHT, PAVE, LIFT, quad, box, height, rand } = k
  const PALE = 0x8f8b98,
    PALER = 0xa29eaa,
    SEAM = 0x74707e,
    ROOF = 0x4c4956,
    RED = 0xb3202e,
    GLASS = 0x46617a,
    g = height(CX, CZ - 78) / LIFT + 0.25
  k.reset()
  const wall = (
    [ax, az]: P2,
    [bx, bz]: P2,
    y0: number,
    y1: number,
    rgb: number,
    skin: number,
  ) => {
    const w = max(1, round(hypot(bx - ax, bz - az) / PANE)) * PANE,
      h = max(1, round((y1 - y0) / STOREY)) * STOREY,
      u = skin * SPAN
    face(
      [
        [bx, y0 * LIFT, bz],
        [ax, y0 * LIFT, az],
        [ax, y1 * LIFT, az],
        [bx, y1 * LIFT, bz],
      ],
      rgb,
      skin ? WINDOWS : PLAIN,
      0,
      skin ? [u + w, 0, u, 0, u, h, u + w, h] : [],
      0.3,
    )
  }
  // Angles run clockwise from west, so north is a quarter turn in.
  const on = (a: number, r: number): P2 => [CX - cos(a) * r, CZ - sin(a) * r]
  const sweep = (
    a0: number,
    a1: number,
    r: number,
    y0: number,
    y1: number,
    rgb: number,
    skin: number,
    n = round((Math.abs(a1 - a0) * r) / 6.2),
  ) => {
    for (let i = 0; i < n; i++)
      wall(
        on(a0 + ((a1 - a0) * i) / n, r),
        on(a0 + ((a1 - a0) * (i + 1)) / n, r),
        y0,
        y1,
        rgb,
        skin,
      )
  }
  const disc = (a0: number, a1: number, r: number, y: number, rgb: number) => {
    const p: P2[] = [],
      n = 40
    for (let i = 0; i <= n; i++) p.push(on(a0 + ((a1 - a0) * i) / n, r))
    cap(p, y, rgb)
  }
  const W = 0.06, // where the glass starts in the west
    E = PI * 0.62, // and stops, at the wall with the crest on it
    END = PI * 0.79
  // The front: red doors, a white canopy, two storeys of glass, a deep fascia.
  sweep(W, E, R - 0.4, g - 1, g + 3.4, 0x352a3c, 0)
  sweep(W, E, R, g + 4.1, g + 13, GLASS, SKIN.glass)
  sweep(W, E, R + 0.5, g + 3.4, g + 4.3, PALER, 0)
  sweep(W, E, R + 0.35, g + 13, g + 17, PALE, 0)
  sweep(E, END, R + 0.35, g - 1, g + 17, PALE, 0)
  for (let i = 1; i < 6; i++)
    sweep(E, END, R + 0.42, g + i * 2.9, g + i * 2.9 + 0.12, SEAM, 0, 5)
  for (let i = 0; i < 30; i++) {
    const a = W + 0.2 + ((E - W - 0.3) * i) / 29,
      [x, z] = on(a, R - 0.25)
    if (i % 5 === 4) continue
    k.place(x, z, a - PI / 2, 0)
    box(0, g, 0, 2.3, 2.5, 0.2, RED)
    box(0, g + 0.4, -0.12, 1.7, 1.7, 0.1, 0xffcf9a, 0xffcf9a, LIGHT, 0.8)
    k.reset()
  }
  // The name along the fascia, a letter at a time so it follows the curve.
  "KOHL CENTER".split("").forEach((ch, i) => {
    if (ch === " ") return
    const a = PI * 0.33 + (10 - i) * 0.047,
      [x, z] = on(a, R + 0.75)
    k.place(x, z, a - PI / 2, 0)
    k.letters(ch, 0, g + 14.9, 0, 0.5, 0xe0303c, 0, LIGHT)
    k.reset()
  })
  // The crest on the blank wall by Frances Street.
  {
    const a = PI * 0.7,
      [x, z] = on(a, R + 0.6)
    k.place(x, z, a - PI / 2, 0)
    box(0, g + 7.6, 0, 5, 5.6, 0.3, 0x7a1f2b)
    box(0, g + 6.6, 0, 3.2, 1.1, 0.3, 0x7a1f2b)
    box(0, g + 8.1, -0.1, 4.2, 4.6, 0.3, 0xe9e2e2)
    k.letters("W", 0, g + 10.4, -0.3, 0.62, RED, 0, PLAIN)
    k.reset()
  }
  // Out the back, the same again over the tracks.
  const S0 = PI * 1.36,
    S1 = PI * 1.72
  sweep(S0, S1, R + 3, g - 1.5, g + 3.6, 0x8a7a6c, SKIN.stone)
  sweep(S0, S1, R + 3, g + 3.6, g + 13, GLASS, SKIN.glass)
  sweep(S0, S1, R + 3.3, g + 13, g + 17, PALE, 0)
  sweep(S1, PI * 2 + W, R + 0.35, g - 1.5, g + 17, PALE, 0)
  // The square shoulder on Frances Street, glazed at its corner.
  const ex = -966.8,
    en: P2 = on(END, R + 0.35),
    es: P2 = on(S0, R + 3)
  const shoulder: P2[] = [en, [ex, en[1]], [ex, es[1]], es]
  wall(shoulder[0], shoulder[1], g - 1, g + 17, PALE, 0)
  wall(shoulder[1], shoulder[2], g - 1, g + 17, PALE, 0)
  wall(shoulder[2], shoulder[3], g - 1.5, g + 17, PALE, 0)
  wall(
    [ex - 9, en[1] - 0.1],
    [ex + 0.1, en[1] - 0.1],
    g + 1,
    g + 13,
    GLASS,
    SKIN.glass,
  )
  wall(
    [ex + 0.1, en[1] - 0.1],
    [ex + 0.1, en[1] + 13],
    g + 1,
    g + 13,
    GLASS,
    SKIN.glass,
  )
  for (let i = 0; i < 6; i++)
    wall(
      [ex + 0.1, en[1] + 24 + i * 12],
      [ex + 0.1, en[1] + 30 + i * 12],
      g + 6,
      g + 13,
      GLASS,
      SKIN.glass,
    )
  // One roof over all of that.
  {
    const p: P2[] = []
    for (let i = 0; i <= 30; i++) p.push(on(W + ((END - W) * i) / 30, R + 0.3))
    p.push([ex, en[1]], [ex, es[1]])
    for (let i = 0; i <= 14; i++) p.push(on(S0 + ((S1 - S0) * i) / 14, R + 3.2))
    for (let i = 1; i < 8; i++)
      p.push(on(S1 + ((PI * 2 + W - S1) * i) / 8, R + 0.3))
    cap(p, g + 16.9, ROOF)
  }
  // Two more drums, each set back, then the box over the arena.
  sweep(-0.1, PI * 0.86, R - 8, g + 16.9, g + 21.4, PALER, 0)
  disc(-0.1, PI * 0.86, R - 8, g + 21.3, ROOF)
  sweep(0.02, PI * 0.8, R - 15, g + 21.3, g + 25.6, PALE, 0)
  disc(0.02, PI * 0.8, R - 15, g + 25.5, ROOF)
  const top: P2[] = [
    [-1079, 549],
    [-979, 549],
    [-979, 641],
    [-1079, 641],
  ]
  top.forEach((a, i) => wall(a, top[(i + 1) % 4], g + 16.8, g + 29.4, PALE, 0))
  top.forEach((a, i) => {
    const b = top[(i + 1) % 4],
      l = hypot(b[0] - a[0], b[1] - a[1])
    k.place(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      atan2(b[1] - a[1], b[0] - a[0]),
      0,
    )
    for (const y of [20, 23.2, 26.4]) box(0, g + y, -0.02, l, 0.14, 0.16, SEAM)
    box(0, g + 28.7, -0.05, l + 0.4, 0.9, 0.5, PALER)
    k.reset()
  })
  cap(top, g + 29.2, ROOF)
  for (let i = 0; i < 4; i++) {
    k.place(-1044 + i * 7, 616, 0, 0)
    box(0, g + 29.2, 0, 3.4, 1.6, 3.4, 0x9a96a2)
    k.ring(0, g + 30.8, 0, 1.3, 1.1, 1.4, 0xc4c0c8, 0x8a8692, 12)
    k.reset()
  }
  for (let i = 0; i < 7; i++) {
    k.place(-1066 + rand() * 74, 562 + rand() * 40, 0, 0)
    box(0, g + 29.2, 0, 2.2, 1.1, 1.6, 0x7a7684)
    k.reset()
  }

  // LaBahn and the pavilion: the same pale panels, lower, with long windows.
  const low = (p: P2[], h: number, glassy: number[]) => {
    const f = min(...p.map(([x, z]) => height(x, z))) / LIFT
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length],
        l = hypot(b[0] - a[0], b[1] - a[1])
      if (glassy.includes(i)) {
        wall(a, b, f - 1, f + h * 0.66, GLASS, SKIN.glass)
        wall(a, b, f + h * 0.66, f + h, PALER, 0)
      } else {
        wall(a, b, f - 1, f + h, PALE, l > 14 ? SKIN.panel : 0)
      }
      k.place(
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        atan2(b[1] - a[1], b[0] - a[0]),
        0,
      )
      box(0, f + h, 0, l, 0.7, 0.4, PALER)
      k.reset()
    })
    cap(p, f + h, ROOF)
    return f
  }
  const lf = low(LABAHN, 13.4, [1, 2]),
    pf = low(PAVILION, 11, [0])
  k.place(-1161, 515.6, atan2(25.8, 65.4), 0)
  k.letters("LABAHN ARENA", 0, lf + 11.4, -0.4, 0.42, 0xe0303c, 0, LIGHT)
  k.reset()
  // The rink's long barrel over its flat roof.
  k.place(-1168, 545, atan2(25.8, 65.4), 0)
  box(0, lf + 13.4, 0, 46, 3.6, 34, PALER, 0x5c5866)
  k.reset()
  k.place(-1124, 580, 0, 0)
  box(0, pf + 11, 0, 9, 2.2, 6, 0x8a8692)
  k.reset()

  // The plaza: pale slabs in rings, darker spokes, and a lawn down to Dayton.
  const up = (x: number, z: number) => height(x, z) / LIFT
  for (let ring = 0; ring < 5; ring++) {
    const r0 = R + 0.6 + ring * 6.2,
      r1 = r0 + (ring === 4 ? 4.4 : 5.9)
    for (let i = 0; i < 34; i++) {
      const a0 = 0.12 + (PI * 0.62 * i) / 34,
        a1 = 0.12 + (PI * 0.62 * (i + 1)) / 34,
        p = (a: number, r: number): V => {
          const [x, z] = on(a, r)
          return [x, up(x, z) + 0.24, z]
        }
      quad(
        p(a0, r0),
        p(a1, r0),
        p(a1, r1),
        p(a0, r1),
        i % 6 === 5 ? 0x9a8c88 : ring % 2 ? 0xb4a69c : 0xbcaea2,
        PAVE,
        0.06,
      )
    }
  }
  // Banners on poles, and stone posts along the lawn.
  for (let i = 0; i < 9; i++) {
    const [x, z] = on(PI * 0.31 + i * 0.05, R + 27)
    k.place(x, z, 0, height(x, z) + 0.3)
    box(0, 0, 0, 0.22, 8.4, 0.22, 0x3c3844)
    box(0.75, 5, 0, 1.2, 2.9, 0.08, i % 2 ? 0xb3202e : 0xe9e2e2)
    k.reset()
  }
  for (let i = 0; i < 13; i++) {
    const x = -1066 + i * 6.2,
      z = 487.5 - sin((i / 12) * PI) * 2.4
    k.place(x, z, 0, height(x, z) + 0.2)
    box(0, 0, 0, 1.2, 1.5, 1.2, 0x9c8e80, 0xb4a698)
    k.reset()
  }
  // Two rows of lamps up the walks.
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = CX + 12 + s * (31 - i * 2.6),
        z = 452 + i * 13
      k.place(x, z, 0, height(x, z) + 0.2)
      box(0, 0, 0, 0.24, 5.4, 0.24, 0x2c2836)
      box(0, 5.4, 0, 0.8, 0.8, 0.8, 0xffe5aa, 0xffe5aa, LIGHT, 1)
      k.reset()
    }
}
