// Allen Centennial Garden and the old dean's house: the pond and its red
// bridge, the French garden, the gazebo and the long borders, from photos.
import { tools, type Kit } from "./avenue"
import { clad, type P2 } from "./halls"
import { GARDEN } from "./west"
const { sin, cos, PI, max, abs, hypot, round, sqrt } = Math

// Where the paths run. The visitors use the first one.
export const stroll: P2[] = [
  [-2384, -211],
  [-2384, -224],
  [-2390, -240],
  [-2396, -252],
  [-2392, -266],
  [-2380, -276],
  [-2362, -282],
  [-2332, -286],
]
const loops: P2[][] = [
  [
    [-2384, -224],
    [-2374, -228],
    [-2370, -238],
    [-2368, -247],
    [-2356, -249],
    [-2336, -248],
  ],
  [
    [-2390, -240],
    [-2394, -228],
    [-2404, -219],
    [-2420, -219],
    [-2432, -228],
    [-2432, -244],
    [-2420, -254],
    [-2406, -258],
    [-2396, -252],
  ],
  [
    [-2374, -216],
    [-2340, -216],
    [-2334, -230],
    [-2336, -248],
  ],
  [
    [-2392, -266],
    [-2404, -274],
    [-2418, -276],
    [-2432, -270],
    [-2432, -244],
  ],
]

export function buildGarden(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, height, box, ring, gable, hip, quad } = k
  const { pick, up, lay, walk, sign } = tools(k)
  const { skin, rect, pane, shelf, steps } = clad(k)
  const { x0, x1, z0, z1 } = GARDEN,
    iron = 0x2a2640,
    white = 0xe8e0e4,
    rocks = [0x9a8c84, 0x8a7c78, 0xaa9a8e, 0x7f7478]
  k.reset()
  lay(x0, x1, z0, z1, 0x3f6048, 0.3, PLAIN, 0.6)
  const all = [stroll, ...loops]
  // Gravel, edged with stone.
  for (const path of all)
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]]
      walk(a, b, 1.75, 0x7d7078, 0.4)
      walk(a, b, 1.4, 0xb8a48e, 0.46)
      ring(
        b[0],
        up(b[0], b[1]) + 0.3,
        b[1],
        1.6,
        1.6,
        0.17,
        0xb8a48e,
        0xb8a48e,
        10,
        PAVE,
      )
    }
  const off = (x: number, z: number) => {
    let best = 1e9
    for (const path of all)
      for (let i = 1; i < path.length; i++) {
        const [a, b] = path[i - 1],
          [c, d] = path[i],
          l = hypot(c - a, d - b),
          t = max(
            0,
            Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l / l),
          )
        best = Math.min(best, hypot(x - a - (c - a) * t, z - b - (d - b) * t))
      }
    return best
  }
  const P = { x: -2414, z: -236 }
  const wet = (x: number, z: number) =>
    hypot((x - P.x) / 12, (z - P.z) / 9.5) < 1.12
  const taken = (x: number, z: number) =>
    (x > -2370 && x < -2343 && z > -270 && z < -250) ||
    (x > -2368 && x < -2338 && z > -247 && z < -218) ||
    (x < -2408 && z < -288) ||
    (x > -2348 && z < -290) ||
    hypot(x + 2404, z + 266) < 6.5

  // ------------------------------------------------------------- the borders
  // Drifts of one flower at a time, low by the path and tall behind.
  const kinds: [color: number, tall: number, leaf: number][] = [
    [0x9a6ae0, 1.1, 0x4a7a5a],
    [0xf08a3a, 0.8, 0x4f7f4a],
    [0xf07a9a, 0.9, 0x3f7050],
    [0xffd45a, 0.75, 0x5a8a48],
    [0xf4eaf2, 1, 0x4a7a5a],
    [0xd8407a, 1.2, 0x3a6a50],
    [0x5f7fe0, 0.9, 0x4a7a5a],
    [0xc83a4a, 0.7, 0x4a7048],
  ]
  let drift = kinds[0]
  for (const path of all)
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [c, d] = path[i],
        l = hypot(c - a, d - b),
        nx = -(d - b) / l,
        nz = (c - a) / l
      for (const s of [-1, 1])
        for (let u = 0; u < l; u += 1.5) {
          if (rand() < 0.22) drift = pick(kinds as never) as never
          for (let r = 0; r < 3; r++) {
            const v = 2.35 + r * 1.15 + rand() * 0.5,
              x = a + ((c - a) * u) / l + nx * v * s + rand() * 0.5,
              z = b + ((d - b) * u) / l + nz * v * s + rand() * 0.5
            if (x < x0 + 1.5 || x > x1 - 1 || z > z1 - 1.5 || z < z0 + 1)
              continue
            if (off(x, z) < 2 || wet(x, z) || taken(x, z)) continue
            const y = up(x, z) + 0.3,
              h = drift[1] * (0.6 + r * 0.4) * (0.8 + rand() * 0.4)
            if (!r) box(x, y - 0.1, z, 1.7, 0.16, 1.7, 0x4a3a40)
            box(x, y, z, 1.05, h * 0.62, 1.05, drift[2], drift[2], PLAIN, 0.5)
            for (let q = 0; q < 2; q++)
              box(
                x + (rand() - 0.5) * 0.8,
                y + h * 0.5,
                z + (rand() - 0.5) * 0.8,
                0.44,
                h * 0.5,
                0.44,
                drift[0],
                drift[0],
                PLAIN,
                0.95,
              )
          }
        }
    }
  // Shrubs clipped round and pointed, and the tall conifers behind them.
  for (let i = 0; i < 90; i++) {
    const x = x0 + 4 + rand() * (x1 - x0 - 8),
      z = z0 + 4 + rand() * (z1 - z0 - 8)
    if (off(x, z) < 5.4 || wet(x, z) || taken(x, z)) continue
    const y = up(x, z) + 0.2,
      c = pick([0x35604a, 0x3f6e50, 0x2f5648, 0x567a4a])
    if (i % 3 === 0) {
      const h = 3.2 + rand() * 3.4
      ring(x, y, z, 1.5, 0.12, h, c, 0, 8, PLAIN, 0.4)
      ring(x, y + h * 0.3, z, 1.3, 0.1, h * 0.85, c, 0, 8, PLAIN, 0.5)
    } else {
      const r = 0.8 + rand() * 0.8
      ring(x, y, z, r * 0.8, r, r * 0.6, c, 0, 8, PLAIN, 0.4)
      ring(x, y + r * 0.6, z, r, r * 0.4, r * 0.7, c, c, 8, PLAIN, 0.5)
    }
  }
  for (const [x, z, s, t] of [
    [-2436, -260, 11, 7],
    [-2437, -218, 10, 6],
    [-2400, -286, 11, 7],
    [-2374, -300, 12, 6],
    [-2390, -304, 11, 7],
    [-2331, -262, 10, 5],
    [-2332, -272, 9, 7],
    [-2425, -284, 9, 6],
  ])
    k.tree(x, height(x, z), z, s, t)
  // A clipped hedge just inside the fence, open at the gate.
  for (let x = x0 + 1.4; x < x1; x += 2)
    if (abs(x + 2384) > 5)
      box(
        x,
        up(x, -213),
        -213.2,
        2.04,
        1.15 + (round(x) % 3) * 0.05,
        1.2,
        0x2f5a48,
        0x4a7a5a,
        PLAIN,
        0.4,
      )
  for (let z = -300; z < z1 - 1; z += 2)
    box(
      x1 - 1.2,
      up(x1 - 1.2, z),
      z,
      1.2,
      1.2,
      2.04,
      0x2f5a48,
      0x4a7a5a,
      PLAIN,
      0.4,
    )

  // ---------------------------------------------------------------- the pond
  {
    const { x, z } = P,
      y = up(x, z) + 0.36
    for (const [dx, dz, r] of [
      [0, 0, 7.6],
      [-5, 1.4, 5.6],
      [5.4, -1.6, 5.4],
      [2, 3, 5.6],
    ]) {
      ring(
        x + dx,
        y - 0.3,
        z + dz,
        r + 0.9,
        r + 0.9,
        0.42,
        0x8a7c78,
        0x8a7c78,
        20,
      )
      ring(x + dx, y, z + dz, r, r, 0.2, 0x3a7a96, 0x3f86a4, 20, PLAIN, 0.75)
    }
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * PI * 2,
        far = [
          [0, 0, 7.6],
          [-5, 1.4, 5.6],
          [5.4, -1.6, 5.4],
          [2, 3, 5.6],
        ].reduce((m, [dx, dz, r]) => {
          // How far out the water's edge is this way.
          const b = dx * cos(a) + dz * sin(a),
            q = b * b - dx * dx - dz * dz + r * r
          return q < 0 ? m : max(m, b + sqrt(q))
        }, 0)
      box(
        x + cos(a) * (far + 0.4),
        y - 0.1,
        z + sin(a) * (far + 0.4),
        0.9 + rand() * 0.8,
        0.4 + rand() * 0.6,
        0.9 + rand() * 0.8,
        pick(rocks),
      )
    }
    // A stony fall at the back, and reeds.
    for (let i = 0; i < 26; i++) {
      const t = rand()
      box(
        x - 7 + (rand() - 0.5) * 6,
        y,
        z - 6.4 - t * 3,
        1.4 + rand(),
        0.6 + t * 2.4,
        1.2 + rand(),
        pick(rocks),
      )
    }
    for (let j = 0; j < 4; j++)
      box(
        x - 7,
        y + 0.3 + j * 0.55,
        z - 5.4 - j * 0.8,
        1.3,
        0.6,
        0.9,
        0xa8dcec,
        0xc8ecf4,
        PLAIN,
        0.9,
      )
    for (let i = 0; i < 46; i++) {
      const a = 0.3 + rand() * 1.1 + (i % 2) * 2.2,
        r = 9 + rand() * 1.4
      box(
        x + cos(a) * r,
        y,
        z + sin(a) * r * 0.8,
        0.12,
        1 + rand() * 1.4,
        0.12,
        pick([0x6a9a50, 0x5a8a4a, 0x8aa850]),
        0,
        PLAIN,
        0.6,
      )
    }
    for (let i = 0; i < 22; i++) {
      const a = rand() * PI * 2,
        r = rand() * 6.6,
        u = x + cos(a) * r,
        v = z + sin(a) * r * 0.8
      if (abs(u - x - 1) < 1.8) continue
      ring(u, y + 0.2, v, 0.5, 0.5, 0.05, 0x5f9a58, 0x6aa85f, 7, PLAIN, 0.4)
      if (i % 3 === 0)
        box(
          u,
          y + 0.25,
          v,
          0.34,
          0.3,
          0.34,
          pick([0xf5c6dc, 0xfff0f4]),
          undefined,
          PLAIN,
          0.9,
        )
    }
    for (let i = 0; i < 7; i++)
      box(
        x - 4 + i * 1.3,
        y + 0.2,
        z + 2 + sin(i * 2) * 2,
        0.7,
        0.05,
        0.24,
        pick([0xf08a3a, 0xf4eaf2]),
        undefined,
        PLAIN,
        0.9,
      )
    // The red bridge humps over the middle.
    const bx = x + 1,
      n = 18,
      half = 10.4,
      hump = (t: number) => y + 0.35 + 1.5 * (1 - t * t)
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * 2 - 1,
        v = z + t * half
      box(
        bx,
        hump(t) - 0.2,
        v,
        2.3,
        0.24,
        (half * 2) / n + 0.1,
        0x8a4a3a,
        0xa8745a,
        PLAIN,
        0.3,
      )
      for (const s of [-1, 1]) {
        box(
          bx + s * 1.12,
          hump(t) + 0.9,
          v,
          0.14,
          0.16,
          (half * 2) / n + 0.14,
          0xc8323a,
          0xd8424a,
          PLAIN,
          0.6,
        )
        if (i % 2 === 0)
          box(
            bx + s * 1.12,
            hump(t),
            v,
            0.14,
            i % 6 === 0 ? 1.4 : 0.95,
            0.14,
            0xc8323a,
            0xd8424a,
            PLAIN,
            0.6,
          )
        box(
          bx + s * 1.12,
          hump(t) + 0.42,
          v,
          0.08,
          0.08,
          (half * 2) / n + 0.1,
          0xa82832,
          0,
          PLAIN,
          0.5,
        )
      }
    }
  }

  // ----------------------------------------------------- the French garden
  {
    const cx = -2353,
      cz = -232.6,
      y = up(cx, cz) + 0.42
    lay(cx - 14, cx + 14, cz - 13, cz + 13, 0xc0ac98, 0.42)
    for (const s of [-1, 1]) {
      for (let i = -13; i < 13; i += 1.3) {
        box(
          cx + i + 0.6,
          y,
          cz + s * 13,
          1.34,
          0.8,
          0.9,
          0x2f5a48,
          0x4a7a5a,
          PLAIN,
          0.45,
        )
        if (abs(i + 0.6) > 1.8)
          box(
            cx + s * 14,
            y,
            cz + i + 0.6,
            0.9,
            0.8,
            1.34,
            0x2f5a48,
            0x4a7a5a,
            PLAIN,
            0.45,
          )
      }
    }
    // Four swirls of box, filled with white and purple.
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = cx + sx * 7,
          z = cz + sz * 6.4
        ring(x, y - 0.05, z, 5, 5, 0.1, 0x4a3a40, 0x5a4a48, 20)
        for (let i = 0; i < 62; i++) {
          const t = i / 62,
            a = t * PI * 4.2 * sx * sz + (sz > 0 ? 0 : PI),
            r = 4.8 - t * 3.9
          box(
            x + cos(a) * r,
            y,
            z + sin(a) * r,
            0.62,
            0.6,
            0.62,
            0x35664e,
            0x558a62,
            PLAIN,
            0.5,
          )
          if (i % 2 === 0 && r > 1.4) {
            const q = r - 0.72,
              c = pick([0xf4eaf2, 0xf4eaf2, 0x9a6ae0, 0xb88af0])
            box(
              x + cos(a) * q,
              y,
              z + sin(a) * q,
              0.46,
              0.4,
              0.46,
              c,
              c,
              PLAIN,
              0.95,
            )
          }
        }
        ring(x, y, z, 0.7, 0.1, 2.2, 0x2f5a48, 0, 8, PLAIN, 0.5)
      }
    // The statue in the middle and an urn at each corner.
    ring(cx, y, cz, 1.7, 1.7, 0.4, 0xb8acb0, 0xc8bcc0, 14)
    box(cx, y + 0.4, cz, 0.9, 1.4, 0.9, 0xb8acb0, 0xc8bcc0)
    box(cx, y + 1.8, cz, 0.5, 1.2, 0.4, white, white, PLAIN, 0.5)
    box(cx, y + 3, cz, 0.36, 0.4, 0.36, white, white, PLAIN, 0.5)
    box(cx + 0.3, y + 2.5, cz + 0.2, 0.6, 0.14, 0.14, white)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = cx + sx * 12.6,
          z = cz + sz * 11.6
        box(x, y, z, 0.8, 0.8, 0.8, 0xb8acb0)
        ring(x, y + 0.8, z, 0.3, 0.7, 0.7, 0xc8bcc0, 0x5a8a48, 10)
        for (let i = 0; i < 5; i++)
          box(
            x + (rand() - 0.5) * 0.8,
            y + 1.5,
            z + (rand() - 0.5) * 0.8,
            0.34,
            0.4,
            0.34,
            pick([0xf07a9a, 0xf4eaf2, 0x9a6ae0]),
            undefined,
            PLAIN,
            0.95,
          )
      }
  }

  // ------------------------------------------------- gazebo, pergola, benches
  {
    const x = -2404,
      z = -266,
      y = up(x, z) + 0.3
    ring(x, y - 0.4, z, 4.4, 4.4, 0.8, 0xa89a9a, 0xb8a894, 8)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2,
        b = ((i + 1) / 8) * PI * 2,
        u = x + cos(a) * 4,
        v = z + sin(a) * 4
      box(u, y + 0.4, v, 0.26, 3.2, 0.26, white, white, PLAIN, 0.6)
      if (i !== 0 && i !== 6)
        for (let j = 1; j < 7; j++) {
          const t = j / 7
          box(
            u + (x + cos(b) * 4 - u) * t,
            y + 0.5,
            v + (z + sin(b) * 4 - v) * t,
            0.1,
            0.9,
            0.1,
            white,
            white,
            PLAIN,
            0.6,
          )
        }
    }
    ring(x, y + 3.5, z, 4.3, 4.3, 0.4, white, 0, 8, PLAIN, 0.6)
    ring(x, y + 3.9, z, 5, 1.1, 2, 0x6a5a62, 0, 8, PLAIN, 0.25)
    ring(x, y + 5.9, z, 0.9, 0.9, 0.7, white, 0, 8, PLAIN, 0.6)
    ring(x, y + 6.6, z, 1.3, 0.1, 1.2, 0x6a5a62, 0, 8, PLAIN, 0.25)
    box(x, y + 3.1, z, 0.5, 0.5, 0.5, 0xffe5aa, 0, LIGHT, 1)
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      x = -2391 + t * 10.6,
      z = -267.6 - t * 8.4,
      y = up(x, z) + 0.3
    for (const s of [-1, 1])
      box(
        x - s * 1.4,
        y,
        z - s * 1.8,
        0.26,
        3.1,
        0.26,
        white,
        white,
        PLAIN,
        0.6,
      )
    k.place(x, z, -0.9, height(x, z))
    box(0, 3.3, 0, 5.4, 0.2, 0.18, white, white, PLAIN, 0.6)
    for (let j = 0; j < 4; j++)
      box(
        (rand() - 0.5) * 5,
        3.4,
        (rand() - 0.5) * 1,
        0.9,
        0.34,
        0.9,
        pick([0x4a7a5a, 0x5a8a58, 0xb88af0]),
        undefined,
        PLAIN,
        0.6,
      )
    k.reset()
  }
  for (const [x, z, t] of [
    [-2378.6, -220.6, 0.4],
    [-2427.4, -224.6, -0.9],
    [-2398.6, -245.6, 1.1],
    [-2344, -251, 0],
  ]) {
    k.place(x, z, t, height(x, z) + 0.4)
    box(0, 0.5, 0, 2, 0.12, 0.6, 0xa87a58)
    box(0, 0.7, -0.28, 2, 0.5, 0.1, 0xa87a58)
    for (const q of [-0.8, 0.8]) box(q, 0, 0, 0.12, 0.5, 0.5, iron)
  }
  k.reset()
  for (const path of all)
    path.forEach(([x, z], i) => {
      if (!i) return
      const [a, b] = path[i - 1],
        l = hypot(x - a, z - b),
        u = (x + a) / 2 + (-(z - b) / l) * 2,
        v = (z + b) / 2 + ((x - a) / l) * 2
      box(u, up(u, v), v, 0.12, 1.1, 0.12, iron)
      box(u, up(u, v) + 1.1, v, 0.4, 0.34, 0.4, 0xffe5aa, 0, LIGHT, 1)
    })
  // Bulbs strung from the gate to the gazebo.
  for (const [a, b, c, d] of [
    [-2379, -216, -2399, -250],
    [-2390, -214, -2422, -252],
    [-2368, -217, -2338, -247],
    [-2338, -217, -2368, -247],
  ]) {
    for (let i = 0; i <= 30; i++) {
      const t = i / 30,
        x = a + (c - a) * t,
        z = b + (d - b) * t
      box(
        x,
        up(x, z) + 5.2 - sin(t * PI) * 1.2,
        z,
        0.22,
        0.22,
        0.22,
        pick([0xffe5aa, 0xffd166, 0xfff4dc]),
        0,
        LIGHT,
        1,
      )
      if (i % 30 === 0) box(x, up(x, z), z, 0.16, 5.4, 0.16, iron)
    }
  }

  // ------------------------------------------------------- the dean's house
  {
    k.place(-2356.5, -260, 0, height(-2356.5, -260) + 0.4)
    const buff = [0xb89a74, 0xb0926c],
      trim = 0xb8503a,
      roof = 0x3f3a54,
      look = {
        w: 0.46,
        h: 0.62,
        sill: 0.2,
        frame: trim,
        ledge: 0xd0bca0,
        bars: [2, 2] as [number, number],
        lit: 0.6,
      }
    skin(rect(-7.6, 6.6, -6, 5), {
      first: 0.8,
      floors: 2,
      tall: 3.4,
      wall: buff,
      bay: 2.6,
      pane: look,
      foot: [0.1, 0x8a7c78],
      band: 0xa88660,
      corner: 0xd0bca0,
      roof: null,
    })
    skin(rect(6.6, 10.6, -5, 2.6), {
      first: 0.8,
      floors: 2,
      tall: 3,
      wall: buff,
      bay: 2.2,
      pane: look,
      foot: [0.1, 0x8a7c78],
      roof: null,
    })
    hip(-0.5, 7.6, -0.5, 16.4, 7.4, 13, roof, 0.2)
    hip(8.4, 6.8, -1.2, 5.6, 4.4, 9, roof, 0.2)
    // Half-timbered gables, cream between red-brown beams.
    const timber = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      y: number,
    ) => {
      gable(x, y, z, w, h, d, roof, false, 0xe0cda8, 0.35)
      const f = z + d / 2 + 0.06
      box(x, y - 0.1, f, w, 0.34, 0.16, trim, trim, PLAIN, 0.4)
      for (let i = -2; i <= 2; i++) {
        const u = (i * w) / 6
        box(
          x + u,
          y,
          f,
          0.2,
          h * (1 - (abs(u) * 2) / w) - 0.2,
          0.12,
          trim,
          trim,
          PLAIN,
          0.4,
        )
      }
      box(x, y + h * 0.42, f, w * 0.52, 0.2, 0.13, trim, trim, PLAIN, 0.4)
      pane([x - 0.8, f], [x + 0.8, f], 0.8, y + 0.5, 1.1, h * 0.28, {
        frame: white,
        bars: [2, 1],
        lit: 1,
      })
    }
    timber(-4.2, 3.2, 6, 5.6, 5, 7.6)
    timber(3.6, 3.6, 4.6, 4.4, 4.4, 7.6)
    // A bay two floors tall, and the arched window over the door.
    const drum = (x: number, z: number, r: number, top: number) => {
      const plan = Array.from({ length: 8 }, (_, i): P2 => {
        const a = -((i + 0.5) / 8) * PI * 2
        return [x + cos(a) * r, z + sin(a) * r]
      })
      skin(plan, {
        first: 0.8,
        floors: 2,
        tall: (top - 0.8) / 2,
        wall: buff,
        bay: 9,
        pane: { ...look, w: 0.62 },
        foot: [0.1, 0x8a7c78],
        band: trim,
        roof: null,
      })
    }
    drum(-4.2, 5, 2.5, 7.4)
    ring(-4.2, 7.3, 5, 2.9, 2.9, 0.3, trim, trim, 8)
    drum(8.6, 2.8, 1.8, 7.6)
    ring(8.6, 7.5, 2.8, 2.3, 0.1, 5, roof, 0, 8, PLAIN, 0.25)
    box(8.6, 12.4, 2.8, 0.14, 1.4, 0.14, 0xe0a848)
    pane([0, 5.06], [1.8, 5.06], 0.9, 4.6, 1.4, 1.5, {
      frame: white,
      arch: true,
      bars: [3, 2],
      lit: 1,
    })
    // The porch and the balcony on top of it.
    box(1.4, -1, 6.6, 6.6, 1.7, 3.2, 0x8a7c78, 0xa8866e)
    for (const u of [-1.6, 0.4, 2.4, 4.4])
      box(u, 0.7, 7.9, 0.24, 2.8, 0.24, trim, trim, PLAIN, 0.4)
    box(1.4, 3.5, 6.6, 7, 0.34, 3.4, trim, roof, PLAIN, 0.4)
    for (let i = 0; i < 17; i++)
      box(-1.9 + i * 0.41, 3.8, 8.1, 0.08, 0.8, 0.08, trim)
    box(1.4, 4.6, 8.1, 6.8, 0.1, 0.14, trim, trim, PLAIN, 0.4)
    box(0.9, 0.7, 5.1, 1.3, 2.4, 0.2, 0x6a3a30)
    box(0.9, 1.8, 5.24, 0.8, 1.1, 0.1, 0xffdfa8, 0, LIGHT, 0.9)
    steps(1.4, 10.4, 3, 5, 0, -1, -0.3)
    for (const [x, z] of [
      [-6.4, -3],
      [2.6, -4],
      [9.6, -3.4],
    ]) {
      box(x, 7, z, 1.3, 8.6, 1.3, 0x9a5a48, 0x8a4a3e)
      box(x, 15, z, 1.7, 0.6, 1.7, 0xb87a60)
    }
    shelf([-7.6, 5], [6.6, 5], 0, 14.2, 7.3, 7.7, 0.5, trim, 0.3)
    k.reset()
    lay(-2366, -2343, -254, -248.6, 0x9a5a50, 0.5)
  }

  // ----------------------------------------------------- the fence and gate
  for (let x = x0; x < x1; x += 1.3)
    if (abs(x + 2384) > 3) box(x, up(x, -211), -211, 0.12, 1.2, 0.12, iron)
  lay(x0, x1, -211.1, -210.9, iron, 1.5)
  for (const q of [-3.4, 3.4]) {
    const x = -2384 + q
    box(x, up(x, -211), -211, 1, 2.8, 1, 0xb89a74, 0xd0bca0)
    box(x, up(x, -211) + 2.8, -211, 0.6, 0.7, 0.6, 0xffe5aa, 0, LIGHT, 1)
  }
  k.place(-2384, -211, 0, height(-2384, -211) + 0.3)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI,
      b = ((i + 1) / 12) * PI,
      p = (t: number, r: number): [number, number, number] => [
        -cos(t) * r,
        3 + sin(t) * r * 0.42,
        0,
      ]
    quad(p(a, 3.2), p(b, 3.2), p(b, 3.5), p(a, 3.5), iron)
    quad(p(b, 3.2), p(a, 3.2), p(a, 3.5), p(b, 3.5), iron)
  }
  box(0, 3.1, 0.06, 6.4, 0.95, 0.1, iron)
  sign("ALLEN GARDEN", 0, 3.25, 0.14, 0.13, 0xffe5aa, [1, 0])
  k.reset()
}
