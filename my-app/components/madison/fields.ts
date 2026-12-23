// The Lakeshore halls around the East Recreation Fields, from photos and the
// map: Dejope and its two wings, Bradley, Phillips, Friedrick, and the brick
// research buildings across Observatory Drive.
import { tools, type Kit } from "./avenue"
const { hypot, max, round, atan2, sin, cos } = Math
type P2 = [number, number]

// Outlines modelled here.
export const fieldHalls = [371, 421, 469, 536]
// Outlines that keep their map shape but not its guess at how tall they are.
export const trueHeights: Record<number, [tall: number, color: number]> = {
  781: [10.5, 0x6b5a5c],
  782: [5.4, 0x7a3f3c],
  784: [8.6, 0x7a3f3c],
  793: [8.6, 0x823f3a],
  856: [8.6, 0x7a3f3c],
  790: [12.4, 0x874a40],
  785: [12.4, 0x874a40],
  // The School of Veterinary Medicine and the ramp beside it.
  777: [14, 0x7a4a40],
  778: [10, 0x7a7078],
  855: [8, 0x7a4a40],
  920: [11, 0x7a4a40],
  871: [9, 0x7a3f3c],
  879: [6, 0x7a3f3c],
  905: [11, 0x874a40],
}

export function buildFields(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, quad, box, height } = k
  const { pick, sign } = tools(k)
  const LIT = [0xffc98a, 0xffdfa8, 0xffb27a, 0xe0c4ff],
    glass = 0x2f4a58
  // A pane of glass or stone on a wall that runs a to b, outside to the left
  // hand of someone walking it.
  const pane = (
    [a, b]: P2,
    [c, d]: P2,
    y0: number,
    y1: number,
    rgb: number,
    out = 0,
    kind = PLAIN,
    glow = 0.15,
  ) => {
    const l = hypot(c - a, d - b) || 1,
      nx = (-(d - b) / l) * out,
      nz = ((c - a) / l) * out
    quad(
      [a + nx, y0, b + nz],
      [c + nx, y0, d + nz],
      [c + nx, y1, d + nz],
      [a + nx, y1, b + nz],
      rgb,
      kind,
      glow,
    )
  }
  const part = ([a, b]: P2, [c, d]: P2, t: number): P2 => [
    a + (c - a) * t,
    b + (d - b) * t,
  ]
  const window = (a: P2, b: P2, y: number, h: number, share: number) => {
    const lit = rand() < share
    pane(
      a,
      b,
      y,
      y + h,
      lit ? pick(LIT) : glass,
      0.07,
      lit ? LIGHT : PLAIN,
      lit ? 0.85 : 0.3,
    )
  }
  const roof = (pts: P2[], y: number, rgb: number) => {
    for (let i = 1; i < pts.length - 1; i++)
      quad(
        [pts[0][0], y, pts[0][1]],
        [pts[i][0], y, pts[i][1]],
        [pts[i + 1][0], y, pts[i + 1][1]],
        [pts[i + 1][0], y, pts[i + 1][1]],
        rgb,
      )
  }

  // ------------------------------------------------------------------ Dejope
  const stone = 0x968a80,
    pale = 0xa3978b,
    tan = 0xa87a50,
    rust = 0x8f5238,
    bronze = 0x4a4048,
    base = height(-2740, -318) + 0.2
  // One length of a wing: limestone below, tan brick, a limestone top floor
  // under a deep flat eave. `u` runs along the wing.
  const bay = (
    x: number,
    z: number,
    turn: number,
    long: number,
    proud: boolean,
  ) => {
    k.place(x, z, turn, base)
    const deep = proud ? 18.4 : 16,
      top = 18.6
    box(0, -1.5, 0, long, 5.9, deep, stone, stone)
    box(0, 4.4, 0, long, proud ? 10.6 : 14.2, deep, tan, tan)
    if (proud) box(0, 15, 0, long, top - 15, deep + 0.1, pale, pale)
    for (const y of [1.4, 2.8])
      box(0, y, 0, long + 0.02, 0.06, deep + 0.06, 0x82766e)
    box(0, 4.3, 0, long + 0.1, 0.3, deep + 0.3, pale)
    box(
      0,
      top,
      0,
      long + (proud ? 2 : 0),
      0.5,
      deep + (proud ? 3 : 0.8),
      bronze,
      0x3a3448,
    )
    const n = max(1, round(long / 3.3))
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const u = -long / 2 + ((i + 0.5) * long) / n,
          at = (q: number): P2 => [u - s * q, (s * deep) / 2]
        const a = (w: number) => at(w),
          b = (w: number) => at(-w)
        for (let j = 0; j < 4; j++) {
          const y = 5.4 + j * 3.4,
            up = proud && j === 3
          if (!up) pane(a(0.95), b(0.95), y - 1, y + 2.1, rust, 0.04)
          window(a(0.55), b(0.55), y, 1.9, 0.5)
          pane(a(0.03), b(0.03), y, y + 1.9, 0x2a2c3c, 0.09)
          pane(a(0.7), b(0.7), y - 0.16, y, pale, 0.12)
        }
        window(a(0.8), b(0.8), 0.7, 2.5, 0.6)
        pane(a(0.95), b(0.95), 3.3, 3.45, bronze, 0.5)
      }
  }
  const panels = (x: number, z: number, turn: number) => {
    k.place(x, z, turn, base)
    for (let i = 0; i < 4; i++) {
      const u = -5.4 + i * 3.6
      quad(
        [u - 1.65, 19.4, 2.6],
        [u + 1.65, 19.4, 2.6],
        [u + 1.65, 21.6, 0.4],
        [u - 1.65, 21.6, 0.4],
        i % 2 ? 0x2f6f9c : 0x2a648f,
        PLAIN,
        0.25,
      )
      for (const q of [-1.5, 1.5])
        box(u + q, 19, 0.5, 0.12, 2.6, 0.12, 0x8a86a0)
    }
  }
  // The straight wing, west to east along the fields.
  for (let i = 0, x = -2757; i < 9; i++) {
    const proud = i % 2 === 0,
      long = proud ? 14 : 6.4
    bay(x + long / 2, -312, 0, long, proud)
    if (proud && i < 8) panels(x + long / 2, -312, 0)
    x += long
  }
  // The other wing bends north toward the lake.
  {
    let x = -2771.5,
      z = -323
    for (let i = 0; i < 7; i++) {
      const proud = i % 2 === 0,
        long = proud ? 11.4 : 5,
        turn = -1.72 - i * 0.075,
        dx = cos(turn),
        dz = sin(turn)
      bay(x + (dx * long) / 2, z + (dz * long) / 2, turn, long + 0.6, proud)
      x += dx * long
      z += dz * long
      if (i < 6) continue
      // The end wall toward the lake: a tall stone fin and lounge windows.
      k.place(x + dx * 0.4, z + dz * 0.4, turn, base)
      box(0.3, -1.5, 5.4, 1.6, 21.6, 4.4, pale, 0x3a3448)
      for (let j = 0; j < 5; j++)
        for (const v of [-7, -3.4, 0.2])
          window([0.1, v + 2.6], [0.1, v], 1 + j * 3.6, 2.4, 0.6)
    }
  }
  // Where they meet: a stone tower with a strip of glass up its corner.
  k.place(-2768, -311, 0, base)
  box(1, -1.5, -1, 22, 20.6, 17, 0x86735a, 0x3a3448)
  box(-1.5, -1.5, 6.4, 11.4, 25.6, 9, pale, 0x4a4458)
  // Bronze panels and glass on the side toward Willow Drive.
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 4; i++) {
      const v = -8.6 + i * 2.9
      window([-10, v], [-10, v + 1.9], 1.2 + j * 3.6, 2.1, 0.55)
      pane(
        [-10, v - 0.2],
        [-10, v + 2.1],
        3.3 + j * 3.6,
        3.45 + j * 3.6,
        bronze,
        0.5,
      )
    }
    pane([-10, -9.5], [-10, 7.5], 4.2 + j * 3.6, 4.35 + j * 3.6, 0x6b5a48, 0.05)
    for (let i = 0; i < 5; i++)
      window([10 - i * 4, -9.5], [7.8 - i * 4, -9.5], 1.2 + j * 3.6, 2.1, 0.5)
  }
  for (let y = 1.4; y < 23.6; y += 1.5)
    box(-1.5, y, 6.4, 11.5, 0.05, 9.1, 0x82766e)
  for (const [a, b] of [
    [
      [-7.2, 8.4],
      [-7.2, 10.9],
    ],
    [
      [-7.2, 10.9],
      [-4.4, 10.9],
    ],
    [
      [-0.6, 10.9],
      [0.8, 10.9],
    ],
  ] as [P2, P2][])
    for (let j = 0; j < 12; j++) {
      const lit = rand() < 0.45
      pane(
        a,
        b,
        1.2 + j * 1.75,
        2.8 + j * 1.75,
        lit ? 0xffdfa8 : 0x3f6a68,
        0.08,
        lit ? LIGHT : PLAIN,
        lit ? 0.75 : 0.35,
      )
      if (j % 2 === 0) pane(a, b, 2.8 + j * 1.75, 2.95 + j * 1.75, bronze, 0.55)
    }
  // A red shield near the top, then the lobby under its long canopy.
  box(2.7, 17.6, 10.95, 1.5, 1.9, 0.2, 0xb8283a, 0xb8283a, PLAIN, 0.4)
  box(2.7, 17, 10.95, 0.8, 0.6, 0.2, 0xb8283a, 0xb8283a, PLAIN, 0.4)
  box(15, 4.6, 12.6, 25, 0.6, 8, bronze, 0x3a3448)
  for (let i = 0; i < 9; i++) {
    const u = 4.4 + i * 2.7
    pane([u, 10.4], [u + 2.5, 10.4], 0, 4.4, pick(LIT), 0, LIGHT, 0.75)
    box(u, 0, 10.5, 0.16, 4.6, 0.16, bronze)
  }
  for (const u of [4.4, 26]) box(u, 0, 15, 1.6, 4.6, 1.6, pale)
  k.place(-2753, -294.6, Math.PI, base)
  k.letters("DEJOPE", 0, 5.5, 0, 0.32, 0xf4ead8, 0, PLAIN)
  // The east end: glass corner, stone fin, and the front door's canopy.
  k.place(-2655, -312, 0, base)
  box(1.6, -1.5, 0, 5, 20.6, 15, pale, 0x3a3448)
  box(1.6, 19, 0, 8.4, 0.5, 19, bronze, 0x3a3448)
  // Joints between the stone panels.
  for (let j = 0; j < 11; j++)
    box(1.6, 0.6 + j * 1.7, 0, 5.08, 0.09, 15.08, 0x7f746c)
  for (const u of [-0.1, 1.6, 3.3])
    for (const q of [-1, 1]) box(u, -1.5, q * 7.5, 0.09, 20.5, 0.08, 0x7f746c)
  for (let j = 0; j < 5; j++) {
    window([4.1, -2.4], [4.1, -7.3], 1 + j * 3.6, 2.7, 0.75)
    window([4.1, 6], [4.1, 3.2], 1 + j * 3.6, 2.7, 0.6)
    pane([4.1, -2.4], [4.1, -7.3], 3.8 + j * 3.6, 4.4 + j * 3.6, 0x9a7f4a, 0.1)
  }
  box(9, 4.5, -8, 13, 0.6, 12, bronze, 0x3a3448)
  for (const [u, v] of [
    [13.6, -12.6],
    [13.6, -3.6],
    [6, -12.6],
  ])
    box(u, 0, v, 1.2, 4.5, 1.2, pale)
  // The dining hall in the crook, one storey under a meadow.
  {
    const hall: P2[] = [
      [-2700.6, -329],
      [-2688.4, -347.4],
      [-2748.6, -381.8],
      [-2768, -352],
      [-2760, -322],
      [-2706, -322],
    ]
    k.place(0, 0, 0, base)
    hall.forEach((a, i) => {
      const b = hall[(i + 1) % hall.length],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        n = max(2, round(l / 3.6))
      pane(a, b, -1.5, 5.6, stone)
      pane(a, b, 5.2, 6.2, pale, 0.9)
      if (i !== 1 && i !== 2) return
      for (let j = 0; j < n; j++) {
        const p = part(a, b, (j + 0.08) / n),
          q = part(a, b, (j + 0.92) / n)
        pane(p, q, 0.3, 4.6, pick(LIT), 0.08, LIGHT, 0.7)
        const c = part(a, b, j / n),
          t = atan2(b[1] - a[1], b[0] - a[0])
        box(c[0] - sin(t) * 1.4, 0, c[1] + cos(t) * 1.4, 0.5, 5.4, 0.5, pale)
      }
    })
    roof([...hall].reverse(), 5.9, 0x5a6638)
    for (let i = 0; i < 150; i++) {
      const s = rand(),
        t = rand(),
        [ax, az] = part([-2752, -368], [-2764, -330], s),
        [bx, bz] = part([-2699, -344], [-2708, -326], s)
      box(
        ax + (bx - ax) * t,
        5.9,
        az + (bz - az) * t,
        1.6 + rand() * 3,
        0.12 + rand() * 0.25,
        1.4 + rand() * 2.4,
        pick([0x6f7a3c, 0x7f5a3a, 0x566a3c, 0x8a6a3e]),
      )
    }
    k.place(-2730, -350, 0.5, base)
    box(0, 5.9, 0, 5, 1.5, 22, pale, 0x5a6638)
    // Round tables out on the terrace.
    k.reset()
    for (let i = 0; i < 16; i++) {
      const x = -2716 + (i % 6) * 5 - (i % 2) * 2,
        z = -368 - ((i / 6) | 0) * 5 + (i % 6) * 2.6,
        y = height(x, z) / k.LIFT
      box(x, y + 0.2, z, 0.2, 0.8, 0.2, 0x8a86a0)
      box(x, y + 1, z, 1.7, 0.1, 1.7, 0xd8d2de, 0xe6e0ec, PAVE, 0.3)
    }
  }

  // ----------------------------------------- Bradley, Phillips and Friedrick
  // Buff brick from around 1960: flat roofs, and bands of dark windows over
  // pale panels.
  const old = (pts: P2[], floors: number) => {
    const y = height(pts[0][0], pts[0][1]),
      brick = pick([0x8f7c66, 0x96826b, 0x897660]),
      top = floors * 3.1 + 0.9
    k.place(0, 0, 0, y + 0.2)
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        n = max(1, round(l / 3.6))
      pane(a, b, -2, top, brick)
      pane(a, b, top - 0.35, top + 0.25, 0x5b5064, 0.25)
      if (l < 9) return
      for (let j = 0; j < n; j++)
        for (let f = 0; f < floors; f++) {
          const p = part(a, b, (j + 0.12) / n),
            q = part(a, b, (j + 0.88) / n),
            v = 1.2 + f * 3.1
          pane(p, q, v - 0.75, v, pick([0xa9b0bc, 0xb4b8c2, 0x9aa4b2]), 0.05)
          window(p, q, v, 1.45, 0.45)
          const m = part(a, b, (j + 0.5) / n),
            o = part(a, b, (j + 0.53) / n)
          pane(m, o, v, v + 1.45, 0xb4b8c2, 0.1)
        }
    })
    roof([...pts].reverse(), top, 0x4a4458)
    const [cx, cz] = part(pts[0], pts[floor2(pts.length)], 0.5)
    box(cx, top, cz, 5, 2, 4, 0x8a8098, 0x4a4458)
  }
  const floor2 = (n: number) => (n / 2) | 0
  // An L, listed from its northeast corner round by the west.
  const ell = (
    [x0, x1, z0, z1]: number[],
    [sx0, sx1, sz0]: number[],
    floors: number,
  ) =>
    old(
      [
        [sx1, sz0],
        [sx0, sz0],
        [sx0, z0],
        [x0, z0],
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [sx1, z0],
      ],
      floors,
    )
  ell([-2657, -2602, -354, -341.6], [-2633, -2621, -385], 4)
  ell([-2765, -2729, -430, -414.5], [-2760, -2747, -457], 4)
  ell([-2817, -2779, -457, -444], [-2806, -2793, -468], 3)

  // ----------------------------------------------- across Observatory Drive
  // Meat Science and Animal Biologics: brick piers, tall glass, dark stone.
  {
    const x0 = -2836,
      x1 = -2785,
      z = -178.6,
      y = height(-2810, z) / k.LIFT
    k.reset()
    pane([x1, z], [x0, z], y - 1, y + 3.2, 0x5a5660, 0.1)
    pane([x1, z], [x0, z], y + 3.2, y + 10.4, 0x4a4650, 0.1)
    for (let i = 0; i < 13; i++) {
      const x = x1 - 1 - i * 4.05,
        tall = i < 5
      box(x, y - 1, z - 0.3, 1, 11.4, 0.8, 0x8f4a3a, 0x8f4a3a)
      if (i === 12) continue
      const a: P2 = [x - 0.7, z],
        b: P2 = [x - 3.4, z]
      if (tall)
        for (let j = 0; j < 4; j++)
          pane(
            a,
            b,
            y + 0.4 + j * 2.4,
            y + 2.6 + j * 2.4,
            j % 2 ? 0xffdfa8 : 0xffc98a,
            0.2,
            LIGHT,
            0.6,
          )
      else {
        window([a[0], z - 0.15], [b[0], z - 0.15], y + 5.6, 3, 0.5)
        if (i > 6) window([a[0], z - 0.15], [b[0], z - 0.15], y + 0.8, 2, 0.3)
      }
    }
    box((x0 + x1) / 2, y + 10.4, z + 1, x1 - x0 + 2.4, 0.9, 5, 0x34303e)
    box(x1 - 24, y + 4, z - 2, 9, 0.4, 4, 0x34303e)
    sign("MEAT SCIENCE", x1 - 24, y + 4.5, z - 4, 0.16, 0xf4ead8, [-1, 0])
  }
  // The engineering and poultry labs: long, low and red.
  for (const [x0, x1, z, h] of [
    [-2770, -2716, -128.6, 0],
    [-2688, -2618, -132.6, 8.6],
    [-2564, -2485, -174.6, 12.4],
  ]) {
    if (!h) continue
    const y = height((x0 + x1) / 2, z) / k.LIFT
    for (let x = x0 + 3; x < x1; x += 6)
      box(x, y, z - 0.3, 0.7, h, 0.5, 0x9a5a48)
    box((x0 + x1) / 2, y + h, z, x1 - x0 + 0.8, 0.5, 0.9, 0xc4b4a4)
  }
}
