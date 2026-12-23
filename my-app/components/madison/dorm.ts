// The way home: the path past Cole and Leopold into the Kronshage courtyard, in
// through the right-hand door of Swenson House, up the stairs and into the
// room, then out the window to the Lakeshore Path. Outlines and paths are from
// OpenStreetMap, the halls follow University Housing's photos, and the room
// follows Connor's own pictures. It is drawn a third larger than life, as the
// people are. Posters and logos in it are invented.
import { tools, type Kit } from "./avenue"
import { bend } from "./hill"
import { letterW } from "./glyphs"
const { sin, cos, PI, floor, min, max, abs, hypot, round } = Math
type P2 = [number, number]
type P3 = [number, number, number]
// World height of the ground here, and the floors above it in model metres.
export const BASE = 4
export const floors = [0.9, 4.3, 7.7]
const ROOF = 11.1
export const homeEye = (y: number) => BASE + y * 1.3
// Swenson House, its stair, and the room.
const S = { x0: -2549.7, x1: -2515.4, z0: -366.5, z1: -353.5 }
export const STAIR = { up: -2546.6, down: -2544.6, foot: -361, head: -364.9 }
// The room is on the stair side of the hall: up the stairs, turn left, first door
// on the left. It was drawn facing the other way, so it is turned around on the
// spot. inRoom goes from the drawing to the map.
const ROOM = { x0: -2544.4, x1: -2538.4, z0: -358.9, z1: -353.7 },
  TURN: P2 = [-5081.8, -720]
export const inRoom = (x: number, z: number): P2 => [TURN[0] - x, TURN[1] - z]
const PANE = { x: -2540.55, z: -353.5 }
const [wx, wz] = inRoom(PANE.x, PANE.z)
export const WINDOW = { x: wx, z: wz }
// Its door, on the north side of the hall.
export const DOOR = TURN[0] + 2542.8
// Where Connor waits in the hall.
export const HELLO: P2 = [-2536.9, -359.75]
export const ENTRY: P2 = [-2544.6, -366.5]
// From Observatory Drive to the courtyard, and along the lake afterward.
export const homeward: [number, number, number?][] = [
  [-2471.6, -262, 14],
  [-2468.8, -282, 14],
  [-2468.6, -313, 7],
  [-2489.5, -321.5, 9],
  [-2501, -342, 12],
  [-2508.5, -362, 12],
  [-2513.5, -376.6, 8],
  [STAIR.down, -376.6, 7],
]
export const lakePath: P2[] = [
  [-2508, -400],
  [-2549, -403.6],
  [-2578.4, -406.2],
  [-2604.6, -407.9],
  [-2639.5, -418.4],
  [-2683, -440.2],
  [-2726.7, -469],
  [-2768, -490.5],
  [-2805, -492],
  [-2827, -477.7],
  [-2851, -448],
]
// The drive ends in a turnaround by the lake. A footpath goes the last stretch.
export const willow = bend([
  [-2805, -424],
  [-2811, -394],
  [-2816, -362],
  [-2805, -320],
  [-2795, -284],
  [-2795, -198],
])
const shortcut = bend([
  [-2851, -447],
  [-2828, -436],
  [-2806, -430],
])
const near = (list: P2[], x: number, z: number, r: number) =>
  list.some(([a, b], i) => {
    if (!i) return false
    const [c, d] = list[i - 1],
      l = hypot(a - c, b - d),
      t = max(0, min(1, ((x - c) * (a - c) + (z - d) * (b - d)) / (l * l)))
    return hypot(x - c - (a - c) * t, z - d - (b - d) * t) < r
  })
const walkIn: P2[] = [[-2471.6, -200], ...homeward.map(([x, z]): P2 => [x, z])]
// Trees keep off the halls and out of the way of the camera.
export const onDorm = (x: number, z: number) =>
  (x > -2578 && x < -2412 && z > -390 && z < -286) ||
  (x > -2562 && x < -2521 && z > -404 && z < -386) ||
  near(walkIn, x, z, 6) ||
  near(lakePath, x, z, 5) ||
  near(willow, x, z, 10) ||
  // The way out of the window and over the roofs.
  (x > -2600 && x < -2530 && z > -410 && z < -330)
// Outlines on the map that are modelled here instead.
export const rebuilt = [
  342, 470, 495, 499, 500, 514, 522, 529, 538, 550, 571, 602, 613, 617,
]
// The rest of the lakeshore halls share the stone.
export const lakeshoreStone = [
  485, 534, 565, 583, 564, 553, 520, 605, 536, 421, 469, 409,
]

export function buildDorm(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, quad, box, ring, height } = k
  const { pick, sign, walk, up, lay } = tools(k)
  const INSIDE = 4,
    CARPET = 6
  const stone = [
      0x9c8668, 0x8d7658, 0xa8916f, 0x84694f, 0x9a7f5e, 0x705a45, 0xa08a6c,
    ],
    buff = 0xa58c66,
    bronze = 0x3c3038,
    white = 0xd8d0dc,
    oak = 0xb87238,
    walnut = 0x57392a,
    dark = 0x2a2634
  // A run of wall between two points, outside on the left of travel's right.
  const pane = (
    [a, b]: P2,
    [c, d]: P2,
    y0: number,
    y1: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], rgb, kind, glow)
  const slab = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], rgb, kind, glow)
  const lid = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    rgb: number,
  ) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], rgb, INSIDE)
  const prop = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    kind = INSIDE,
    glow = 0,
  ) => box(x, y, z, w, h, d, rgb, rgb, kind, glow)

  // ------------------------------------------------------------- the halls
  // Rubble laid between two heights, block by block near the camera.
  const rubble = (a: P2, b: P2, y0: number, y1: number, fine: number) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]),
      rows = max(1, round((y1 - y0) / (0.5 * fine))),
      ux = (b[0] - a[0]) / l,
      uz = (b[1] - a[1]) / l
    for (let j = 0; j < rows; j++) {
      const p = y0 + ((y1 - y0) * j) / rows,
        q = y0 + ((y1 - y0) * (j + 1)) / rows
      for (let u = 0; u < l - 0.01;) {
        const v = min(l, u + (0.7 + rand() * 1.1) * fine),
          e = l - v < 0.4 ? l : v
        pane(
          [a[0] + ux * u, a[1] + uz * u],
          [a[0] + ux * e, a[1] + uz * e],
          p,
          q,
          pick(stone),
          PLAIN,
          0.2,
        )
        u = e
      }
    }
  }
  // A pair of double-hung windows on a wall whose outside normal is (nx, nz).
  const sash = (
    x: number,
    z: number,
    nx: number,
    nz: number,
    y: number,
    w = 1.9,
    h = 1.55,
  ) => {
    const at = (u: number, off: number): P2 => [
      x - nz * u + nx * off,
      z + nx * u + nz * off,
    ]
    const flat = (
      u0: number,
      u1: number,
      y0: number,
      y1: number,
      off: number,
      rgb: number,
      kind = PLAIN,
      glow = 0.3,
    ) => pane(at(u0, off), at(u1, off), y0, y1, rgb, kind, glow)
    flat(-w / 2 - 0.12, w / 2 + 0.12, y - 0.1, y + h + 0.1, 0.04, 0xc0b4ac)
    for (const q of [-1, 1]) {
      const lit = rand() < 0.55,
        c = lit ? pick([0xffc98a, 0xffdfa8, 0xffb27a, 0xe0c4ff]) : 0x3b4468,
        a = q < 0 ? -w / 2 : 0.05,
        b = q < 0 ? -0.05 : w / 2
      flat(a, b, y, y + h, 0.06, c, lit ? LIGHT : PLAIN, lit ? 0.85 : 0.3)
      flat(a, b, y + h * 0.48, y + h * 0.54, 0.08, 0x5a4c50)
      flat((a + b) / 2 - 0.02, (a + b) / 2 + 0.02, y, y + h, 0.08, 0x8a7c80)
      if (rand() < 0.4) flat(a, b, y + h * 0.62, y + h, 0.07, 0xb9a898)
    }
    flat(-w / 2 - 0.2, w / 2 + 0.2, y - 0.24, y - 0.1, 0.12, 0xc6b496)
  }
  const doorway = (
    x: number,
    z: number,
    nx: number,
    nz: number,
    open = false,
  ) => {
    const at = (u: number, off: number): P2 => [
      x - nz * u + nx * off,
      z + nx * u + nz * off,
    ]
    const block = (
      u: number,
      off: number,
      y: number,
      w: number,
      h: number,
      d: number,
      rgb: number,
      kind = PLAIN,
      glow = 0.2,
    ) => {
      const [a, b] = at(u, off)
      box(a, y, b, nx ? d : w, h, nx ? w : d, rgb, rgb, kind, glow)
    }
    // A flat bronze canopy on buff piers, two steps and a pair of rails.
    block(0, 1.2, 2.72, 4.2, 0.34, 2.6, bronze)
    block(0, 1.2, 2.66, 3.6, 0.06, 2, 0xffe2b0, LIGHT, 0.7)
    for (const q of [-1.55, 1.55]) {
      for (let y = 0; y < 5; y++)
        block(q, 0.7, y * 0.53, 0.66, 0.53, 1.5, y % 2 ? buff : 0x9a815d)
      block(q * 0.72, 0.1, 0.3, 0.3, 2.2, 0.1, 0x8fb0c8, LIGHT, 0.5)
      for (let i = 0; i < 5; i++)
        block(q * 1.02, 1.7 + i * 0.4, -0.3, 0.05, 1.2, 0.05, dark)
      block(q * 1.02, 2.5, 0.86, 0.07, 0.07, 1.8, dark)
      block(q, 1.5, 1.9, 0.2, 0.36, 0.2, 0xffe2a0, LIGHT, 1)
    }
    block(0, 1.1, -0.8, 3.4, 1.08, 2.4, 0xa89a9a)
    block(0, 2.6, -0.8, 3.4, 0.86, 0.7, 0x9a8c90)
    if (!open) {
      block(0, 0.08, 0.3, 1.9, 2.2, 0.1, 0x33262c)
      for (const q of [-0.48, 0.48]) {
        block(q, 0.16, 1.1, 0.5, 1.1, 0.06, 0xffd49a, LIGHT, 0.7)
        block(q * 0.2, 0.18, 1, 0.05, 0.5, 0.08, 0xc8b070)
      }
    }
    // Glass block lights the stair above.
    const [a, b] = at(0, 0.05)
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 9; j++) {
        const u = -0.75 + i * 0.3
        pane(
          at(u, 0.06),
          at(u + 0.27, 0.06),
          3.5 + j * 0.3,
          3.77 + j * 0.3,
          pick([0xa8c8d8, 0xc0d8e0, 0xf0e0b8, 0x90b4cc]),
          LIGHT,
          0.7,
        )
      }
    box(a, 3.36, b, nx ? 0.2 : 1.9, 0.14, nx ? 1.9 : 0.2, 0xc6b496)
  }
  // One stone hall: three floors, a band above the second, flat roof.
  const hall = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    base: number,
    o: {
      doors?: [number, number, number, number][]
      fine?: number
      faces?: string
    } = {},
  ) => {
    k.place(0, 0, 0, base)
    const fine = o.fine ?? 2.4
    const sides: [string, P2, P2, number, number][] = [
      ["n", [x1, z0], [x0, z0], 0, -1],
      ["s", [x0, z1], [x1, z1], 0, 1],
      ["w", [x0, z0], [x0, z1], -1, 0],
      ["e", [x1, z1], [x1, z0], 1, 0],
    ]
    for (const [name, a, b, nx, nz] of sides) {
      if (o.faces && !o.faces.includes(name)) continue
      rubble(a, b, -2.5, ROOF - 0.4, fine)
      const l = hypot(b[0] - a[0], b[1] - a[1]),
        n = max(1, round(l / 4.1))
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          x = a[0] + (b[0] - a[0]) * t,
          z = a[1] + (b[1] - a[1]) * t
        const door = (o.doors ?? []).some(
          ([dx, dz]) => hypot(dx - x, dz - z) < 2.4,
        )
        for (const y of floors) if (!door || y > 7) sash(x, z, nx, nz, y + 1.1)
      }
      const mx = (a[0] + b[0]) / 2,
        mz = (a[1] + b[1]) / 2
      box(
        mx + nx * 0.08,
        7.5,
        mz + nz * 0.08,
        nx ? 0.26 : l + 0.2,
        0.26,
        nx ? l + 0.2 : 0.26,
        0xc6b496,
        0xc6b496,
        PLAIN,
        0.3,
      )
      box(
        mx,
        ROOF - 0.4,
        mz,
        nx ? 0.5 : l + 0.5,
        0.5,
        nx ? l + 0.5 : 0.5,
        0xb9a78c,
        0xc6b496,
        PLAIN,
        0.3,
      )
    }
    quad(
      [x0, ROOF - 0.1, z1],
      [x1, ROOF - 0.1, z1],
      [x1, ROOF - 0.1, z0],
      [x0, ROOF - 0.1, z0],
      0x3a3050,
      PLAIN,
      0.1,
    )
    for (let i = 0; i < 4; i++)
      box(
        x0 + 4 + ((x1 - x0 - 8) * i) / 3,
        ROOF - 0.1,
        (z0 + z1) / 2,
        1.4,
        1.2,
        1.4,
        0x6a6078,
        0x7a7088,
      )
    for (const [dx, dz, nx, nz] of o.doors ?? []) doorway(dx, dz, nx, nz)
  }
  hall(-2574.6, -2563.2, -386, -351.6, BASE, {
    fine: 1.5,
    doors: [
      [-2563.2, -380, 1, 0],
      [-2563.2, -358, 1, 0],
    ],
  })
  hall(-2558.8, -2524.8, -400.9, -390.4, BASE - 1, {
    fine: 1.4,
    doors: [
      [-2552.5, -390.4, 0, 1],
      [-2530, -390.4, 0, 1],
    ],
  })
  hall(-2504.3, -2464, -386.5, -375, BASE, {
    fine: 1.6,
    doors: [
      [-2497, -375, 0, 1],
      [-2473, -375, 0, 1],
    ],
  })
  hall(-2464, -2415.8, -387.5, -375.3, BASE + 0.6, {
    doors: [[-2440, -375.3, 0, 1]],
  })
  hall(-2546.6, -2472.9, -301.4, -288.8, BASE + 4, {
    doors: [[-2508, -301.4, 0, -1]],
  })
  hall(-2571.5, -2558.8, -335.9, -296.2, BASE + 3, {})
  hall(-2558.8, -2521, -335.9, -323.2, BASE + 2.6, {
    fine: 1.8,
    doors: [[-2540, -335.9, 0, -1]],
  })
  // Leopold, newer and taller: brick, zinc and big windows.
  for (const [x0, x1, z0, z1] of [
    [-2435.8, -2419.7, -349.9, -307],
    [-2465.5, -2415.8, -307.5, -292.7],
  ]) {
    k.place(0, 0, 0, BASE + 3.4)
    const tones = [0x8a4f48, 0x94584e, 0x7e4643, 0x9a6254]
    for (const [a, b, nx, nz] of [
      [[x1, z0], [x0, z0], 0, -1],
      [[x0, z1], [x1, z1], 0, 1],
      [[x0, z0], [x0, z1], -1, 0],
      [[x1, z1], [x1, z0], 1, 0],
    ] as [P2, P2, number, number][]) {
      const l = hypot(b[0] - a[0], b[1] - a[1]),
        n = round(l / 3.6)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 4; j++) {
          const p = (t: number): P2 => [
            a[0] + ((b[0] - a[0]) * t) / n,
            a[1] + ((b[1] - a[1]) * t) / n,
          ]
          pane(
            p(i),
            p(i + 1),
            j ? j * 3.5 : -3,
            (j + 1) * 3.5,
            i % 5 === 4 ? 0x9a94a8 : pick(tones),
            PLAIN,
            0.2,
          )
          const [x, z] = p(i + 0.5)
          sash(x, z, nx, nz, 1 + j * 3.4, 1.7, 1.9)
        }
      pane(a, b, 13, 14.2, 0x9a94a8, PLAIN, 0.3)
    }
    quad([x0, 14, z1], [x1, 14, z1], [x1, 14, z0], [x0, 14, z0], 0x3a3050)
  }
  // Holt Center: buff brick, with white fins between tall panes of glass.
  k.place(0, 0, 0, BASE + 1)
  for (const [x0, x1, z0, z1, h] of [
    [-2485, -2450, -355, -325, 7.6],
    [-2464, -2448, -375, -355, 6],
  ]) {
    const buff = 0x94815f,
      white = 0xb0a8b0
    for (const [a, b, glassy] of [
      [[x1, z0], [x0, z0], true],
      [[x0, z1], [x1, z1], true],
      [[x0, z0], [x0, z1], false],
      [[x1, z1], [x1, z0], false],
    ] as [P2, P2, boolean][]) {
      const l = hypot(b[0] - a[0], b[1] - a[1]),
        n = round(l / 3.5),
        ox = -(b[1] - a[1]) / l,
        oz = (b[0] - a[0]) / l,
        p = (t: number, out = 0): P2 => [
          a[0] + ((b[0] - a[0]) * t) / n + ox * out,
          a[1] + ((b[1] - a[1]) * t) / n + oz * out,
        ]
      pane(a, b, -2.5, h, buff, PLAIN, 0.12)
      for (let j = 0; j < 6; j++)
        pane(p(0, 0.02), p(n, 0.02), -1 + j * 1.5, -0.94 + j * 1.5, 0x9a866c)
      pane(p(0, 0.3), p(n, 0.3), h - 0.5, h + 0.2, white, PLAIN, 0.3)
      if (!glassy) continue
      for (let i = 0; i < n; i++) {
        const [x, z] = p(i, 0.5)
        box(x, -1, z, 0.34, h + 0.8, 1.2, white, white)
        for (const [y0, y1] of [
          [0, 2.6],
          [3.7, h - 0.7],
        ]) {
          if (y1 - y0 < 1) continue
          const lit = rand() < 0.7
          pane(
            p(i + 0.1, 0.06),
            p(i + 0.9, 0.06),
            y0,
            y1,
            lit ? pick([0xffc98a, 0xffdfa8, 0xffb27a]) : 0x35556a,
            lit ? LIGHT : PLAIN,
            lit ? 0.75 : 0.35,
          )
          pane(p(i + 0.48, 0.1), p(i + 0.52, 0.1), y0, y1, 0x3a3448)
          pane(
            p(i + 0.1, 0.1),
            p(i + 0.9, 0.1),
            (y0 + y1) / 2,
            (y0 + y1) / 2 + 0.1,
            0x3a3448,
          )
        }
      }
    }
    quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], 0x4a4068)
    box(
      (x0 + x1) / 2,
      h,
      (z0 + z1) / 2,
      (x1 - x0) * 0.4,
      1.6,
      5,
      0x9a8ea0,
      0x4a4068,
    )
  }

  // -------------------------------------------------------- Swenson House
  k.place(0, 0, 0, BASE)
  {
    const { x0, x1, z0, z1 } = S,
      [ex] = ENTRY,
      hole = 0.95
    // North wall around the open door.
    const f = floors[1],
      lo = WINDOW.x - 0.68,
      hi = lo + 2.96
    // Around the window that opens, and the one beside it with its blinds down.
    rubble([x1, z0], [hi, z0], -2, ROOF - 0.4, 0.9)
    rubble([lo, z0], [ex + hole, z0], -2, ROOF - 0.4, 0.9)
    rubble([hi, z0], [lo, z0], -2, f + 1.15, 0.9)
    rubble([hi, z0], [lo, z0], f + 2.5, ROOF - 0.4, 0.9)
    pane(
      [hi - 1.34, z0],
      [hi - 1.6, z0],
      f + 1.15,
      f + 2.5,
      0x5a4236,
      PLAIN,
      0.2,
    )
    pane(
      [hi, z0 - 0.02],
      [hi - 1.34, z0 - 0.02],
      f + 1.15,
      f + 2.5,
      0xffdca0,
      LIGHT,
      0.8,
    )
    box((lo + hi) / 2, f + 0.98, z0 - 0.1, hi - lo + 0.3, 0.17, 0.3, 0xc6b496)
    rubble([ex - hole, z0], [x0, z0], -2, ROOF - 0.4, 0.9)
    rubble([ex + hole, z0], [ex - hole, z0], 2.5, ROOF - 0.4, 0.9)
    rubble([ex + hole, z0], [ex - hole, z0], -2, 0.3, 0.9)
    rubble([x0, z0], [x0, z1], -2, ROOF - 0.4, 1)
    rubble([x1, z1], [x1, z0], -2, ROOF - 0.4, 1)
    rubble([x0, z1], [x1, z1], -2, ROOF - 0.4, 1)
    for (const [y, l, x, z, w, d] of [
      [7.5, 0, (x0 + x1) / 2, z0 - 0.08, x1 - x0, 0.26],
      [7.5, 0, (x0 + x1) / 2, z1 + 0.08, x1 - x0, 0.26],
      [7.5, 0, x0 - 0.08, (z0 + z1) / 2, 0.26, z1 - z0],
      [7.5, 0, x1 + 0.08, (z0 + z1) / 2, 0.26, z1 - z0],
      [ROOF - 0.4, 0, (x0 + x1) / 2, z0, x1 - x0 + 0.5, 0.5],
      [ROOF - 0.4, 0, (x0 + x1) / 2, z1, x1 - x0 + 0.5, 0.5],
      [ROOF - 0.4, 0, x0, (z0 + z1) / 2, 0.5, z1 - z0 + 0.5],
      [ROOF - 0.4, 0, x1, (z0 + z1) / 2, 0.5, z1 - z0 + 0.5],
    ])
      box(x, y + l, z, w, y > 8 ? 0.5 : 0.26, d, 0xb9a78c, 0xc6b496, PLAIN, 0.3)
    quad(
      [x0, ROOF - 0.1, z1],
      [x1, ROOF - 0.1, z1],
      [x1, ROOF - 0.1, z0],
      [x0, ROOF - 0.1, z0],
      0x3a3050,
    )
    for (let i = 0; i < 5; i++)
      box(x0 + 5 + i * 6, ROOF - 0.1, -360, 1.4, 1.2, 1.4, 0x6a6078, 0x7a7088)
    // Windows, leaving the two entries their glass block.
    for (let i = 0; i < 7; i++) {
      const x = -2538.8 + i * 3.6
      for (const y of floors)
        if ((abs(x + 2521.4) > 2.2 || y > 7) && (i || y !== f))
          sash(x, z0, 0, -1, y + 1.1)
    }
    sash(ex, z0, 0, -1, floors[2] + 1.1)
    for (let i = 0; i < 9; i++)
      for (const y of floors) {
        const x = -2547.4 + i * 3.7
        sash(x, z1, 0, 1, y + 1.1)
      }
    for (const z of [-363.5, -357])
      for (const y of floors) {
        sash(x0, z, -1, 0, y + 1.1, 1.4)
        sash(x1, z, 1, 0, y + 1.1, 1.4)
      }
    doorway(ex, z0, 0, -1, true)
    doorway(-2521.4, z0, 0, -1)
    // The two leaves stand open.
    for (const q of [-1, 1]) {
      box(
        ex + q * 0.93,
        0.3,
        z0 + 0.5,
        0.07,
        2.2,
        0.92,
        0x33262c,
        0x33262c,
        INSIDE,
      )
      box(
        ex + q * 0.88,
        1.1,
        z0 + 0.5,
        0.05,
        1,
        0.5,
        0xc8dce4,
        0xc8dce4,
        INSIDE,
      )
    }
    sign(
      "SWENSON HOUSE",
      ex,
      2.8,
      z0 - 2.54,
      0.066,
      0xf0e4c8,
      [-1, 0],
      LIGHT,
      0.9,
    )
  }

  // ------------------------------------------------------------- the stair
  const plaster = 0xc3b6a4,
    trim = 0x3a2c30
  {
    const { up: west, down: east } = STAIR,
      mid = (west + east) / 2,
      a = west - 1,
      b = east + 1,
      n = -366.3,
      [f1, f2] = floors,
      land = (f1 + f2) / 2
    // Walls, with the glass block glowing on the landing.
    pane([a, -361], [a, n], -0.2, 7.3, plaster)
    pane([b, n], [b, -361], -0.2, 7.3, 0xb8ab9a)
    pane([a, n], [b, n], 2.5, 7.3, plaster)
    pane([a, n], [east - 0.95, n], 0.3, 2.5, plaster)
    lid(a, b, n, -361, 7.3, 0xc8bdb0)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 9; j++)
        pane(
          [east - 0.9 + i * 0.3, n + 0.03],
          [east - 0.63 + i * 0.3, n + 0.03],
          3.5 + j * 0.3,
          3.77 + j * 0.3,
          pick([0xb8d4e0, 0xd0e4ea, 0xf4e8c8, 0x9cc0d4]),
          LIGHT,
          0.8,
        )
    // Entry mat, three steps, first floor.
    slab(a, b, n, -364.2, 0.3, 0x6d6272, CARPET)
    slab(east - 0.8, east + 0.8, n + 0.2, -364.6, 0.32, 0x8c2434, CARPET)
    const tread = (x: number, z: number, y: number, d: number, h: number) => {
      box(x, y - h, z, 1.9, h, d, 0x8f8590, 0xa79cab, INSIDE)
      box(x, y - 0.05, z, 1.92, 0.06, d + 0.03, 0x4a4250, 0x6a6072, INSIDE)
    }
    for (let i = 0; i < 3; i++)
      tread(east, -364 + i * 0.4, 0.5 + i * 0.2, 0.42, 0.3)
    slab(a, b, -363, -361, f1, 0x7d7078, CARPET)
    slab(a, west + 1, -364.2, -363, 0.3, 0x5a5060)
    pane([west - 1, -363.02], [west + 1, -363.02], 0.3, f1, 0x8f8590)
    const run = (x: number, y0: number, from: number, to: number) => {
      const m = 9
      for (let i = 0; i < m; i++)
        tread(
          x,
          from + ((to - from) * (i + 0.5)) / m,
          y0 + ((land - f1) * (i + 1)) / m,
          abs(to - from) / m + 0.02,
          0.24,
        )
    }
    run(west, f1, -361.9, STAIR.head)
    run(east, land, STAIR.head, -361.9)
    box(
      (a + b) / 2,
      land - 0.12,
      (n + STAIR.head) / 2,
      b - a,
      0.12,
      abs(n - STAIR.head),
      0x9a90a0,
      0x8a7f8e,
      INSIDE,
    )
    // Steel balusters and an oak rail up both flights.
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        z = -361.9 + (STAIR.head + 361.9) * t
      box(
        mid - 0.06,
        f1 + (land - f1) * t,
        z,
        0.04,
        1,
        0.04,
        dark,
        dark,
        INSIDE,
      )
      box(
        mid + 0.06,
        f2 - (f2 - land) * t,
        z,
        0.04,
        1,
        0.04,
        dark,
        dark,
        INSIDE,
      )
    }
    for (const [x, y0, y1] of [
      [mid - 0.06, f1, land],
      [mid + 0.06, f2, land],
      [a + 0.1, f1, land],
      [b - 0.1, f2, land],
    ]) {
      const p = (q: number, t: number, y: number): P3 => [
        x + q,
        y0 + (y1 - y0) * t + 0.95 + y,
        -361.9 + (STAIR.head + 361.9) * t,
      ]
      quad(
        p(-0.05, 0, 0.08),
        p(0.05, 0, 0.08),
        p(0.05, 1, 0.08),
        p(-0.05, 1, 0.08),
        oak,
        INSIDE,
      )
      for (const q of [-0.05, 0.05])
        quad(
          p(q, 0, 0),
          p(q, 1, 0),
          p(q, 1, 0.08),
          p(q, 0, 0.08),
          0x9a5c2c,
          INSIDE,
        )
    }
    // Boards on the landing wall.
    prop(west, land + 1.1, n + 0.05, 1.3, 1, 0.05, 0xa97c50)
    for (let i = 0; i < 9; i++)
      prop(
        west - 0.45 + (i % 3) * 0.42,
        land + 1.2 + floor(i / 3) * 0.3,
        n + 0.09,
        0.3,
        0.22,
        0.02,
        pick([0xf5e6b8, 0x8ed0c0, 0xf0a0a0, 0xc0b0f0, 0xffffff]),
      )
    sign(
      "FLOOR 2",
      b - 0.02,
      f2 + 0.95,
      -363.2,
      0.05,
      0x8c2434,
      [0, 1],
      INSIDE,
      0,
    )
    // Two corridors.
    for (const f of [f1, f2]) {
      const top = f + 3
      if (f === f2) {
        slab(S.x0 + 0.2, S.x1 - 0.2, -361, ROOM.z0, f, 0x7a6e68, CARPET)
        slab(a, b, -361.9, -361, f, 0x7a6e68, CARPET)
        box(
          (a + b) / 2,
          f - 0.3,
          -361.88,
          b - a,
          0.28,
          0.06,
          trim,
          trim,
          INSIDE,
        )
      } else {
        slab(S.x0 + 0.2, S.x1 - 0.2, -361, ROOM.z0, f, 0x7a6e68, CARPET)
        lid(S.x0 + 0.2, S.x1 - 0.2, -361.9, ROOM.z0, f2 - 0.3, 0xc8bdb0)
      }
      for (let i = 0; i < 44; i++) {
        const z = -361 + (i % 11) * 0.19
        slab(
          S.x0 + 0.3 + floor(i / 11) * 8.4,
          S.x0 + 8.6 + floor(i / 11) * 8.4,
          z,
          z + 0.07,
          f + 0.012,
          0x695e5a,
          CARPET,
        )
      }
      if (f === f2) lid(S.x0 + 0.2, S.x1 - 0.2, -361, ROOM.z0, top, 0xc8bdb0)
      if (f === f1) pane([b, -361], [S.x1 - 0.2, -361], f, top, plaster)
      else {
        // The one door that matters.
        pane([b, -361], [DOOR - 0.58, -361], f, top, plaster)
        pane([DOOR + 0.58, -361], [S.x1 - 0.2, -361], f, top, plaster)
        pane([DOOR - 0.58, -361], [DOOR + 0.58, -361], f + 2.35, top, plaster)
      }
      pane([S.x0 + 0.2, -361], [a, -361], f, top, plaster)
      pane([S.x0 + 0.2, ROOM.z0], [S.x0 + 0.2, -361], f, top, 0xb8ab9a)
      pane([S.x1 - 0.2, -361], [S.x1 - 0.2, ROOM.z0], f, top, 0xb8ab9a)
      // The south wall and its doors.
      const dx = -2542.8,
        z = ROOM.z0 - 0.12
      pane([S.x1, z], [S.x0, z], f, top, plaster)
      box(
        (S.x0 + S.x1) / 2,
        f,
        z - 0.02,
        S.x1 - S.x0,
        f === f1 ? 0.16 : 0.01,
        0.04,
        trim,
        trim,
        INSIDE,
      )
      const frame = (x: number, zz: number, side: number) => {
        for (const q of [-0.64, 0.64])
          box(x + q, f, zz, 0.14, 2.42, 0.2, trim, trim, INSIDE)
        box(x, f + 2.35, zz, 1.42, 0.14, 0.2, trim, trim, INSIDE)
        box(
          x + side * 0.98,
          f + 1.45,
          zz - side * 0.04,
          0.3,
          0.17,
          0.12,
          0xa8a0a4,
          0xa8a0a4,
          INSIDE,
        )
      }
      for (let i = -1; i < 7; i++) {
        const x = dx + i * 3.7
        if (x < S.x0 + 1 || x > S.x1 - 1) continue
        frame(x, z, 1)
        box(
          x,
          f,
          z,
          1.14,
          2.35,
          0.12,
          pick([0x8a5630, 0x82502c, 0x925c36]),
          0x8a5630,
          INSIDE,
        )
        box(
          x + 0.42,
          f + 1.05,
          z - 0.09,
          0.06,
          0.16,
          0.06,
          0xc8c0c4,
          0xc8c0c4,
          INSIDE,
        )
        for (let j = 0; j < 2; j++)
          box(
            x - 0.24 + j * 0.44,
            f + 1.5,
            z - 0.08,
            0.26,
            0.32,
            0.03,
            pick([0xf5e6b8, 0x8ed0c0, 0xf0a0a0, 0xc0b0f0]),
            0xffffff,
            INSIDE,
          )
      }
      if (f === f2) frame(DOOR, -361, -1)
      for (let i = 0; i < 6; i++) {
        const x = S.x0 + 3 + i * 5.6
        slab(
          x,
          x + 1.8,
          -360.2,
          -359.8,
          top - 0.02 - (f === f1 ? 0.32 : 0),
          0xfff6e0,
          LIGHT,
          1,
        )
      }
    }
    // Connor, facing the stairs. Dark jacket, white tee, blue shorts.
    const [cx, cz] = HELLO,
      y = f2,
      part = (
        u: number,
        v: number,
        w: number,
        h: number,
        d: number,
        rgb: number,
        o = 0,
      ) => box(cx + o, y + v, cz - u, d, h, w, rgb, rgb, INSIDE)
    for (const q of [-0.16, 0.16]) {
      part(q, 0, 0.2, 0.1, 0.36, 0xeae4e4, -0.05)
      part(q, 0.06, 0.12, 0.05, 0.12, 0xc03040, -0.14)
      part(q, 0.1, 0.13, 0.12, 0.14, 0xf0eaea)
      part(q, 0.2, 0.13, 0.36, 0.14, 0xd59a72)
      part(q * 1.05, 0.52, 0.27, 0.32, 0.28, 0x7fa4b8)
      part(q * 2.1, 0.8, 0.14, 0.52, 0.24, 0x2b3142)
    }
    part(0, 0.8, 0.5, 0.56, 0.26, 0x2b3142)
    part(0, 0.8, 0.24, 0.54, 0.02, 0xf2ede2, -0.14)
    part(0.2, 1.12, 0.1, 0.05, 0.02, 0xc8c8b0, -0.15)
    part(0, 1.35, 0.14, 0.08, 0.14, 0xd59a72)
    part(0, 1.4, 0.34, 0.34, 0.3, 0xe0a67e)
    part(0, 1.64, 0.4, 0.16, 0.36, 0x5b3f2c, 0.02)
    part(-0.05, 1.78, 0.3, 0.07, 0.28, 0x6f4e36, 0.02)
    part(0.1, 1.62, 0.14, 0.1, 0.08, 0x6f4e36, -0.15)
    part(0, 1.5, 0.4, 0.2, 0.1, 0x5b3f2c, 0.15)
    for (const q of [-0.08, 0.08])
      part(q, 1.55, 0.05, 0.05, 0.02, 0x2a1c18, -0.16)
    part(0, 1.45, 0.14, 0.04, 0.02, 0xffffff, -0.16)
    // One arm up to say hello.
    part(0.36, 1.22, 0.14, 0.16, 0.2, 0x2b3142)
    part(0.42, 1.36, 0.13, 0.3, 0.16, 0x2b3142)
    part(0.43, 1.66, 0.12, 0.13, 0.12, 0xe0a67e)
  }

  // -------------------------------------------------------------- the room
  k.place(...TURN, PI, BASE)
  {
    const { x0, x1, z0, z1 } = ROOM,
      f = floors[1],
      top = f + 3,
      wall = 0xc9bca6,
      shade = 0xbdb09c,
      dx = -2542.8,
      wa = PANE.x - 0.68,
      wb = PANE.x + 0.68,
      va = wa - 1.6,
      vb = wa - 0.26
    const P = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rgb: number,
      kind = INSIDE,
      glow = 0,
    ) => prop(x, f + y, z, w, h, d, rgb, kind, glow)
    const glowing = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rgb: number,
    ) => P(x, y, z, w, h, d, rgb, LIGHT, 1)
    // Striped carpet, walls, ceiling.
    const stripes = [
      0x8a7a5c, 0x6d6250, 0x9c8c6c, 0x57504a, 0x7f7458, 0xa39476, 0x646050,
    ]
    for (let z = z0; z < z1; z += 0.1)
      slab(x0, x1, z, min(z1, z + 0.1), f + 0.005, pick(stripes), CARPET)
    pane([dx + 0.58, z0], [x1, z0], f, top, wall)
    pane([x0, z0], [dx - 0.58, z0], f, top, wall)
    pane([dx - 0.58, z0], [dx + 0.58, z0], f + 2.35, top, wall)
    for (const q of [-0.64, 0.64])
      P(dx + q, 0, z0 + 0.02, 0.14, 2.42, 0.1, trim)
    P(dx, 2.35, z0 + 0.02, 1.42, 0.14, 0.1, trim)
    pane([x1, z0], [x1, z1], f, top, shade)
    pane([x0, z1], [x0, z0], f, top, 0x3c2a22)
    pane([x1, z1], [wb, z1], f, top, wall)
    pane([va, z1], [x0, z1], f, top, wall)
    pane([wb, z1], [va, z1], f, f + 1.15, wall)
    pane([wb, z1], [va, z1], f + 2.5, top, wall)
    lid(x0, x1, z0, z1, top, 0xcbc2b8)
    // Tube light.
    P(-2541.4, 2.82, -356.4, 0.9, 0.18, 1.9, 0xd8d2cc)
    for (const q of [-0.2, 0.2])
      glowing(-2541.4 + q, 2.79, -356.4, 0.24, 0.05, 1.7, 0xffffff)

    // The door, swung in against the closet, with its two name tags.
    P(dx - 0.62, 0, z0 + 0.62, 0.06, 2.32, 1.1, 0x8a5630)
    for (let i = 0; i < 6; i++)
      P(dx - 0.585, 0.02, z0 + 0.16 + i * 0.18, 0.012, 2.28, 0.03, 0x80502e)
    P(dx - 0.57, 1.5, z0 + 0.86, 0.02, 0.38, 0.28, white)
    P(dx - 0.555, 1.62, z0 + 0.86, 0.02, 0.2, 0.16, dark)
    P(dx - 0.555, 1.8, z0 + 0.8, 0.02, 0.05, 0.05, dark)
    P(dx - 0.555, 1.8, z0 + 0.92, 0.02, 0.05, 0.05, dark)
    sign(
      "CONNOR",
      dx - 0.55,
      f + 1.53,
      z0 + 0.86,
      0.011,
      dark,
      [0, -1],
      INSIDE,
      0,
    )
    P(dx - 0.57, 1.5, z0 + 0.42, 0.02, 0.36, 0.28, white)
    P(dx - 0.555, 1.6, z0 + 0.42, 0.02, 0.2, 0.22, 0x7fb0d8)
    P(dx - 0.545, 1.63, z0 + 0.42, 0.02, 0.09, 0.16, 0xc03040)
    P(dx - 0.55, 1.02, z0 + 1.05, 0.08, 0.05, 0.14, 0xc8c0c4)

    // -------------------------------------------- built-ins along the west
    const deep = x0 + 0.95
    const uprights = [z0 + 0.06, -357.2, -355.6, z1 - 0.05]
    for (const z of uprights) P(x0 + 0.48, 0, z, 0.95, 2.86, 0.08, walnut)
    P(x0 + 0.48, 2.78, (z0 + z1) / 2, 0.98, 0.12, z1 - z0, 0x4a3024)
    P(x0 + 0.48, 2.1, (z0 + z1) / 2, 0.95, 0.06, z1 - z0, 0x64432f)
    // Two closets full of clothes.
    const light = [
        0xc8bca4, 0x9ab4cc, 0xc02838, 0xb82030, 0xb0a8ac, 0x2b3350, 0x9a6a48,
        0xd8907c, 0xd6b060, 0x7a745c, 0x8f8a70, 0x26304a, 0xb52436, 0xe4dcc8,
        0xd8cfb8, 0xf0e8d8,
      ],
      night = [
        0x8a8490, 0x262230, 0xd0c4a8, 0x1f4a3c, 0x26222c, 0xa02838, 0x2a2834,
        0x3a3e52, 0x8f98a4, 0x4a4a78, 0xb0a0c8, 0x5a7898, 0x2f5a9a,
      ]
    for (const [from, to, set] of [
      [-357.1, -355.75, light],
      [-358.7, -357.35, night],
    ] as [number, number, number[]][]) {
      P(x0 + 0.5, 2, (from + to) / 2, 0.04, 0.04, to - from, 0x3a3644)
      const n = 20
      for (let i = 0; i < n; i++) {
        const z = from + 0.05 + ((to - from - 0.1) * i) / n,
          c = set[floor((i / n) * set.length)],
          h = 0.72 + rand() * 0.36
        P(x0 + 0.5, 1.92 - h, z, 0.56, h, 0.045, c)
        P(x0 + 0.5, 1.92, z, 0.4, 0.04, 0.015, 0xe8e2e6)
        // Plaid and a stripe here and there.
        if (i % 6 === 3)
          for (let j = 0; j < 4; j++)
            P(
              x0 + 0.792,
              1.92 - h + 0.1 + j * 0.2,
              z,
              0.01,
              0.05,
              0.046,
              0xe0d8c8,
            )
      }
    }
    P(x0 + 0.5, 0, -356.8, 0.8, 0.86, 0.5, oak)
    P(x0 + 0.5, 0.86, -356.8, 0.84, 0.05, 0.54, dark)
    P(x0 + 0.91, 0.56, -356.8, 0.02, 0.02, 0.46, 0x7a4420)
    // The laundry bag, patterned in triangles.
    ring(x0 + 0.62, f, -356.1, 0.3, 0.38, 0.5, 0xc8c2cc, 0, 10, INSIDE)
    ring(x0 + 0.62, f + 0.5, -356.1, 0.38, 0.1, 0.42, 0xb0a8b8, 0, 10, INSIDE)
    for (let i = 0; i < 20; i++) {
      const a = -0.9 + (i % 5) * 0.42,
        y = 0.06 + floor(i / 5) * 0.16
      P(
        x0 + 0.62 + cos(a) * 0.385,
        y,
        -356.1 + sin(a) * 0.385,
        0.03,
        0.08,
        0.1,
        i % 2 ? 0x5a5464 : 0x8a8494,
      )
    }
    P(x0 + 0.6, 0, -358.1, 0.5, 0.66, 0.6, 0xb8b0bc)
    for (let i = 0; i < 3; i++)
      P(x0 + 0.86, 0.05 + i * 0.21, -358.1, 0.02, 0.17, 0.52, 0x4a4454)
    // Up top: bins, soap and a cooler.
    for (let i = 0; i < 4; i++) {
      const z = -355.35 + i * 0.43
      P(
        x0 + 0.55,
        2.16,
        z,
        0.6,
        0.42,
        0.4,
        i < 3 && i > 0 ? 0x9a2434 : i ? 0x9a2434 : 0x8a8490,
      )
      ring(
        x0 + 0.86,
        f + 2.32,
        z,
        0.05,
        0.05,
        0.02,
        0xc8c0c8,
        0xc8c0c8,
        6,
        INSIDE,
      )
    }
    for (const [z, y, w, h, c] of [
      [-355.95, 2.16, 0.3, 0.3, 0xd8d4e0],
      [-356.5, 2.16, 0.5, 0.36, 0x26222c],
      [-357, 2.16, 0.2, 0.34, 0xe06030],
      [-357.45, 2.16, 0.09, 0.3, 0xe08090],
      [-357.6, 2.16, 0.09, 0.32, 0x2f4a8a],
      [-357.95, 2.16, 0.36, 0.38, 0x8a8490],
      [-358.3, 2.16, 0.14, 0.32, 0xd8c040],
      [-358.52, 2.16, 0.12, 0.34, 0x3a7ac0],
    ])
      P(x0 + 0.6, y, z, 0.24, h, w, c)
    // Basket lights along the beam.
    for (let i = 0; i < 10; i++) {
      const z = z0 + 0.35 + i * 0.5
      ring(
        deep + 0.03,
        f + 2.56,
        z,
        0.09,
        0.04,
        0.09,
        0xd8a840,
        0xffe8a0,
        7,
        LIGHT,
        0.9,
      )
    }
    // Dresser, television, lava lamp.
    const dz = -354.65,
      dw = 1.75
    P(x0 + 0.5, 0, dz, 0.94, 1.08, dw, 0x6a4630)
    P(x0 + 0.5, 1.08, dz, 1, 0.05, dw + 0.04, 0x7a5236)
    for (let i = 0; i < 5; i++)
      for (const q of [-1, 1]) {
        const y = 0.05 + i * 0.2
        P(
          deep + 0.03,
          y,
          dz + q * 0.44,
          0.03,
          0.17,
          0.82,
          i % 2 ? 0x7a5034 : 0x70492f,
        )
        for (const s of [-0.2, 0.2])
          P(
            deep + 0.06,
            y + 0.07,
            dz + q * 0.44 + s,
            0.03,
            0.03,
            0.12,
            0x2a2028,
          )
      }
    k.fit("wide", () => {
      P(x0 + 0.42, 1.2, dz - 0.18, 0.05, 0.6, 1.08, 0x1c1a28)
      P(x0 + 0.45, 1.23, dz - 0.18, 0.02, 0.54, 1.02, 0x2a2844)
      glowing(x0 + 0.465, 1.6, dz - 0.5, 0.01, 0.09, 0.09, 0xa070f0)
      P(x0 + 0.5, 1.13, dz - 0.18, 0.2, 0.07, 0.4, 0x8a8490)
    })
    P(x0 + 0.55, 1.13, dz + 0.5, 0.24, 0.07, 0.24, 0xe4e0e8)
    ring(
      x0 + 0.62,
      f + 1.13,
      dz + 0.68,
      0.07,
      0.07,
      0.08,
      0x3a3644,
      0,
      8,
      INSIDE,
    )
    ring(
      x0 + 0.62,
      f + 1.21,
      dz + 0.68,
      0.06,
      0.05,
      0.3,
      0x58d0f0,
      0xa0f0ff,
      8,
      LIGHT,
      1,
    )
    P(x0 + 0.72, 1.13, dz - 0.76, 0.1, 0.12, 0.1, 0xe8e0e0)
    P(x0 + 0.72, 1.25, dz - 0.76, 0.08, 0.01, 0.08, 0x8c2434)
    P(x0 + 0.28, 1.72, dz, 0.4, 0.04, dw, walnut)
    P(x0 + 0.05, 1.78, dz + 0.1, 0.02, 0.32, 0.46, 0xb8c8d8)
    for (let i = 0; i < 8; i++)
      P(
        x0 + 0.32,
        1.76,
        dz + 0.32 + i * 0.07,
        0.07,
        0.12 + rand() * 0.14,
        0.05,
        pick([0xf0f0f0, 0x60a0d0, 0xe080a0, 0xe0c060, 0x80c0a0]),
      )
    for (const [i, c] of [
      [0, 0xb02434],
      [1, 0xe8e4e8],
      [2, 0x26222c],
    ]) {
      ring(
        x0 + 0.34,
        f + 1.76 + i * 0.09,
        dz - 0.5 + i * 0.05,
        0.15,
        0.08,
        0.12,
        c,
        c,
        8,
        INSIDE,
      )
      P(x0 + 0.5, 1.77 + i * 0.09, dz - 0.5 + i * 0.05, 0.14, 0.02, 0.2, c)
    }
    // A red flag with a big W sags from the ceiling.
    {
      const fl = (u: number, v: number): P3 => [
        -2543.4 + u * 1.5,
        top - 0.04 - sin(u * PI) * 0.3 - (1 - u) * 0.05,
        -357.9 + v * 2.3,
      ]
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 12; j++) {
          const on =
            i > 1 &&
            i < 7 &&
            letterW[min(7, floor((6.99 - i) * 1.6))]?.[j] === "1"
          quad(
            fl(i / 8, j / 12),
            fl((i + 1) / 8, j / 12),
            fl((i + 1) / 8, (j + 1) / 12),
            fl(i / 8, (j + 1) / 12),
            on ? 0xf0e4e0 : 0xa82034,
            INSIDE,
          )
        }
    }

    // ---------------------------------------------- windows on the south
    P((va + wb) / 2, 1.1, z1 - 0.14, wb - va + 0.24, 0.06, 0.3, 0x3a3034)
    P((va + wb) / 2, 2.48, z1 - 0.08, wb - va + 0.24, 0.14, 0.16, 0x6a3c24)
    for (const x of [va - 0.06, (vb + wa) / 2, wb + 0.06])
      P(
        x,
        1.15,
        z1 - 0.05,
        x === (vb + wa) / 2 ? 0.26 : 0.12,
        1.36,
        0.12,
        0x6a3c24,
      )
    // Blinds down on one, and up on the one that stands open.
    glowing((va + vb) / 2, 1.16, z1 + 0.06, vb - va, 1.32, 0.02, 0xd8f0b8)
    for (let i = 0; i < 20; i++)
      P(
        (va + vb) / 2,
        1.18 + i * 0.066,
        z1 - 0.06,
        vb - va,
        0.022,
        0.07,
        0x7a4a2c,
      )
    for (const q of [0.3, 0.7])
      P(va + (vb - va) * q, 1.16, z1 - 0.03, 0.03, 1.32, 0.02, 0xd8c8b0)
    P(PANE.x, 2.36, z1 - 0.06, 1.34, 0.13, 0.1, 0x7a4a2c)
    // Box fan on the sill.
    {
      const x = (va + vb) / 2 + 0.16,
        z = z1 - 0.32
      for (const q of [-0.36, 0.36]) {
        P(x + q, 1.17, z, 0.05, 0.74, 0.16, white)
        P(x, 1.5 + q, z, 0.76, 0.05, 0.16, white)
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2,
          p = (t: number, r: number): P3 => [
            x + cos(t) * r,
            f + 1.54 + sin(t) * r,
            z,
          ]
        quad(
          p(a, 0.05),
          p(a - 0.28, 0.31),
          p(a + 0.28, 0.31),
          p(a + 0.1, 0.05),
          0xb8b4c4,
          INSIDE,
        )
      }
      for (let i = -4; i <= 4; i++)
        P(x + i * 0.075, 1.2, z - 0.09, 0.012, 0.68, 0.01, 0xd8d4e0)
      P(x, 1.5, z - 0.1, 0.12, 0.08, 0.02, white)
    }
    // Fridge, microwave, toaster, pitcher.
    const fx = -2543.15
    P(fx, 0, z1 - 0.38, 0.58, 0.92, 0.6, 0x1f1c28)
    P(fx, 0.6, z1 - 0.69, 0.56, 0.015, 0.02, 0x3a3648)
    P(fx - 0.08, 0.22, z1 - 0.69, 0.12, 0.28, 0.01, 0xf0e8e8)
    ring(
      fx + 0.12,
      f + 0.7,
      z1 - 0.69,
      0.07,
      0.07,
      0.03,
      0xc02838,
      0xc02838,
      8,
      INSIDE,
    )
    P(fx, 0.96, z1 - 0.38, 0.6, 0.04, 0.6, 0x2a2634)
    P(fx, 1, z1 - 0.38, 0.54, 0.3, 0.42, 0x2a2430)
    P(fx - 0.06, 1.04, z1 - 0.6, 0.34, 0.2, 0.01, 0x4a3a34)
    glowing(fx + 0.2, 1.2, z1 - 0.6, 0.08, 0.04, 0.01, 0x80f0c0)
    P(fx, 1.34, z1 - 0.38, 0.62, 0.04, 0.6, 0x2a2634)
    P(fx - 0.18, 1.38, z1 - 0.42, 0.24, 0.19, 0.18, 0xe4e0e8)
    P(fx - 0.18, 1.44, z1 - 0.52, 0.06, 0.06, 0.01, 0xc02838)
    P(fx + 0.06, 1.38, z1 - 0.42, 0.16, 0.26, 0.2, 0x5f9ac0)
    P(fx + 0.24, 1.38, z1 - 0.36, 0.2, 0.26, 0.26, 0xb0acb8)
    // Three sticker-covered crates and a speaker.
    const cx = -2542.4
    for (let i = 0; i < 3; i++) {
      const y = i * 0.32
      P(cx, y, z1 - 0.42, 0.66, 0.27, 0.56, 0x26222e)
      P(cx, y + 0.27, z1 - 0.42, 0.7, 0.05, 0.6, 0xe4e0e8)
      P(cx, y + 0.03, z1 - 0.71, 0.05, 0.2, 0.02, 0x8a5234)
      for (let j = 0; j < 6; j++)
        P(
          cx - 0.24 + (j % 3) * 0.08 + (j > 2 ? 0.32 : 0) - (j > 2 ? 0.02 : 0),
          y + 0.05 + rand() * 0.12,
          z1 - 0.71,
          0.075,
          0.075,
          0.015,
          pick([0xf0c040, 0x60c0a0, 0xe06080, 0xf0f0f0, 0x6080e0, 0xe08040]),
        )
    }
    P(cx, 0.97, z1 - 0.46, 0.36, 0.17, 0.16, 0x2a3440)
    glowing(cx, 1.03, z1 - 0.545, 0.1, 0.035, 0.01, 0xe8f4ff)
    // The wave, after Hokusai, and a cork board of photos.
    {
      const wx = -2543.75,
        z = z1 - 0.03
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 9; j++) {
          const u = i / 15,
            crest =
              0.34 +
              0.5 * Math.exp(-(((u - 0.26) / 0.17) ** 2)) +
              0.1 * sin(u * 13),
            v = j / 8,
            c =
              v > crest + 0.1
                ? 0xe0d2ac
                : v > crest - 0.04
                  ? 0xf4f0e4
                  : (i + j) % 3
                    ? 0x2c4a7a
                    : 0x6f9ab8
          P(wx - 0.45 + i * 0.06, 1.85 + j * 0.075, z, 0.06, 0.075, 0.01, c)
        }
      P(wx, 1.18, z, 0.92, 0.6, 0.03, 0xc09a60)
      for (let i = 0; i < 20; i++)
        P(
          wx - 0.38 + (i % 5) * 0.18,
          1.22 + floor(i / 5) * 0.135,
          z - 0.02,
          0.14,
          0.11,
          0.01,
          pick([0x7090b0, 0xc08070, 0x90a870, 0xd8c8a8, 0x8a5a7a, 0xb03040]),
        )
    }
    // Round chairs: one under the window, one by the other desk.
    const saucer = (
      x: number,
      z: number,
      face: number,
      cushion: () => void,
    ) => {
      const r = 0.46
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < 3; j++) {
          const p = (a: number, q: number): P3 => {
            const u = cos(a) * r * q,
              v = sin(a) * r * q
            return [
              x + u * cos(face) - v * 0.7 * sin(face),
              f + 0.38 + v * 0.55 + q * q * 0.16,
              z + u * sin(face) + v * 0.7 * cos(face),
            ]
          }
          const a = (i / 14) * PI * 2,
            b = ((i + 1) / 14) * PI * 2
          quad(
            p(a, j / 3),
            p(b, j / 3),
            p(b, (j + 1) / 3),
            p(a, (j + 1) / 3),
            [0x24202c, 0x2c2836, 0x363242][j],
            INSIDE,
          )
        }
      for (const [u, v] of [
        [-0.3, -0.25],
        [0.3, -0.25],
        [-0.3, 0.3],
        [0.3, 0.3],
      ])
        P(x + u, 0, z + v, 0.03, 0.4, 0.03, 0x16141c)
      cushion()
    }
    saucer(-2540.75, z1 - 0.62, 0, () => {
      P(-2540.75, 0.4, z1 - 0.62, 0.4, 0.12, 0.36, 0xc02430)
      for (const [u, w, c] of [
        [-0.09, 0.09, 0x26222c],
        [0, 0.07, 0xf0ece8],
        [0.09, 0.09, 0x26222c],
      ])
        P(-2540.75 + u, 0.52, z1 - 0.62, w, 0.02, 0.24, c)
    })

    // ------------------------------------------ the loft over the desk, east
    const bed = (
      x: number,
      z: number,
      w: number,
      d: number,
      sheets: number[],
      along: "x" | "z",
      spread: number,
    ) => {
      const y = 1.72
      for (const u of [-w / 2 + 0.05, w / 2 - 0.05])
        for (const v of [-d / 2 + 0.05, d / 2 - 0.05])
          P(x + u, 0, z + v, 0.1, y + 0.4, 0.1, oak)
      P(x, y - 0.12, z, w - 0.06, 0.12, d - 0.06, 0x1c1a26)
      const n = 18
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5
        if (along === "z")
          P(
            x,
            y,
            z + t * (d - 0.14),
            w - 0.1,
            0.22,
            (d - 0.14) / n + 0.005,
            sheets[i % sheets.length],
          )
        else
          P(
            x + t * (w - 0.14),
            y,
            z,
            (w - 0.14) / n + 0.005,
            0.22,
            d - 0.1,
            sheets[i % sheets.length],
          )
      }
      // A comforter in a heap and two pillows.
      const long = along === "z" ? d : w,
        put = (
          t: number,
          s: number,
          h: number,
          l: number,
          m: number,
          yy: number,
          c: number,
        ) =>
          along === "z"
            ? P(x + s, yy, z + t * long, m, h, l, c)
            : P(x + t * long, yy, z + s, l, h, m, c)
      for (let i = 0; i < 9; i++)
        put(
          -0.32 + rand() * 0.2,
          (rand() - 0.5) * 0.5,
          0.1 + rand() * 0.16,
          0.3 + rand() * 0.3,
          0.3 + rand() * 0.25,
          y + 0.2 + (i % 3) * 0.06,
          i % 3 ? spread : spread - 0x101010,
        )
      put(0.4, 0.12, 0.12, 0.34, 0.6, y + 0.22, 0x5a6880)
      put(0.34, -0.12, 0.12, 0.3, 0.5, y + 0.3, 0xb8b4c0)
    }
    const bx = x1 - 0.68,
      bz = -355.15
    bed(
      bx,
      bz,
      1.28,
      2.7,
      [0x9a96a0, 0x9a96a0, 0xd8d4d8, 0x9a96a0, 0xb0acb6, 0xd8d4d8],
      "z",
      0x6a6672,
    )
    // The oval guard rail, held by two black straps.
    const rail = (x: number, z: number, alongZ: boolean) => {
      const m = 10
      for (let i = 0; i < m; i++) {
        const t = (i + 0.5) / m - 0.5,
          h =
            0.36 * Math.sqrt(max(0.12, 1 - max(0, abs(t) * 2 - 0.62) ** 2 * 6))
        if (alongZ)
          P(x, 1.98 + (0.36 - h) / 2, z + t * 0.9, 0.05, h, 0.092, 0xc98440)
        else P(x + t * 0.9, 1.98 + (0.36 - h) / 2, z, 0.092, h, 0.05, 0xc98440)
      }
      for (const q of [-0.22, 0.22])
        if (alongZ) P(x, 1.6, z + q, 0.06, 0.4, 0.05, 0x1c1a26)
        else P(x + q, 1.6, z, 0.05, 0.4, 0.06, 0x1c1a26)
    }
    rail(bx - 0.68, bz + 0.3, true)
    for (let i = 0; i < 4; i++)
      P(bx, 0.3 + i * 0.36, bz - 1.3, 1.2, 0.07, 0.05, oak)
    // The desk, and everything on it.
    P(bx + 0.18, 0.72, bz + 0.1, 0.86, 0.05, 2.3, 0x2c2a38)
    for (const q of [-0.95, 0.1, 1.1])
      P(bx + 0.2, 0, bz + 0.1 + q, 0.78, 0.72, 0.05, oak)
    P(bx + 0.22, 0, bz + 0.75, 0.74, 0.7, 0.55, 0xb06c34)
    P(bx - 0.16, 0.42, bz + 0.75, 0.02, 0.02, 0.5, 0x7a4420)
    P(bx - 0.18, 0.5, bz + 0.62, 0.03, 0.05, 0.05, 0xc8b070)
    // Purple light on the wall behind the screens.
    pane(
      [x1 - 0.02, bz - 1.2],
      [x1 - 0.02, bz + 1.25],
      f + 0.77,
      f + 1.6,
      0x6a4ab0,
      LIGHT,
      0.7,
    )
    for (let i = 0; i < 5; i++)
      pane(
        [x1 - 0.03, bz - 0.25 - i * 0.1],
        [x1 - 0.03, bz + 0.25 + i * 0.1],
        f + 0.77,
        f + 1.55 - i * 0.05,
        0x7c56cc,
        LIGHT,
        0.7,
      )
    // Portrait screen, code, and a wide one with a forest.
    k.fit("wide", () => {
      P(x1 - 0.42, 0.82, bz - 0.82, 0.05, 0.74, 0.44, 0x16141e)
      for (let i = 0; i < 6; i++)
        glowing(
          x1 - 0.45,
          0.85 + i * 0.115,
          bz - 0.82,
          0.01,
          0.115,
          0.4,
          [0x7a98a8, 0x98b0b8, 0xb8c8cc, 0xc8d4d4, 0xd4dcdc, 0xdce4e4][i],
        )
      P(x1 - 0.4, 0.98, bz - 0.22, 0.05, 0.42, 0.66, 0x16141e)
      glowing(x1 - 0.43, 1, bz - 0.22, 0.01, 0.38, 0.62, 0x252a3c)
      for (let i = 0; i < 9; i++) {
        const w = 0.08 + rand() * 0.24
        glowing(
          x1 - 0.44,
          1.03 + i * 0.036,
          bz - 0.48 + w / 2 + (i % 3) * 0.05,
          0.01,
          0.014,
          w,
          pick([0x9adcf0, 0xf0c080, 0xc0a0f0, 0x90e0a0, 0xe0e4f0]),
        )
      }
      P(x1 - 0.42, 0.92, bz + 0.72, 0.05, 0.5, 0.98, 0x16141e)
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 5; j++) {
          const trunk = i % 3 === 1 && j > 0,
            c = trunk
              ? 0x4a5648
              : j < 2
                ? pick([0x3f6a34, 0x547f3c, 0x35562e])
                : pick([0x9ab0a0, 0xb0c0b0, 0xc8d4c8])
          glowing(
            x1 - 0.455,
            0.95 + j * 0.088,
            bz + 0.28 + i * 0.08,
            0.01,
            0.088,
            0.08,
            c,
          )
        }
    })
    // The round lamp, and an engraved light.
    for (const [r, h] of [
      [0.07, -0.1],
      [0.12, -0.05],
      [0.13, 0],
      [0.12, 0.05],
      [0.07, 0.1],
    ])
      ring(
        x1 - 0.3,
        f + 1.5 + h,
        bz + 0.17,
        r,
        r,
        0.05,
        0xf4e4ff,
        0xffffff,
        10,
        LIGHT,
        1,
      )
    glowing(x1 - 0.42, 1.0, bz + 0.17, 0.02, 0.2, 0.18, 0xe8a050)
    P(x1 - 0.42, 0.77, bz + 0.17, 0.2, 0.2, 0.24, 0x5a3a90)
    // Red desk mat, keyboard, mouse.
    P(bx, 0.775, bz - 0.12, 0.34, 0.01, 1, 0x9a2034)
    P(bx, 0.785, bz - 0.36, 0.3, 0.005, 0.4, 0x2a2634)
    P(bx - 0.02, 0.785, bz - 0.22, 0.17, 0.035, 0.52, 0x26222e)
    for (let i = 0; i < 40; i++)
      P(
        bx - 0.08 + floor(i / 10) * 0.04,
        0.82,
        bz - 0.455 + (i % 10) * 0.052,
        0.032,
        0.012,
        0.042,
        (i * 7) % 11 < 4 ? 0x9a80f0 : (i * 5) % 9 < 2 ? 0xe05070 : 0xd8d0ec,
        LIGHT,
        0.7,
      )
    P(bx - 0.02, 0.785, bz + 0.24, 0.1, 0.035, 0.07, 0x1c1a26)
    P(bx - 0.04, 0.775, bz + 0.62, 0.18, 0.025, 0.24, 0xe8e4ea)
    // A lanyard in a loop.
    for (let i = 0; i < 9; i++)
      P(
        bx - 0.08 + cos(i * 0.7) * 0.07,
        0.78,
        bz + 0.92 + sin(i * 0.7) * 0.1,
        0.05,
        0.015,
        0.05,
        0xd83040,
      )
    // The computer glows under the desk.
    P(bx + 0.1, 0.02, bz + 0.34, 0.46, 0.46, 0.22, 0x14121c)
    for (const [i, c] of [
      [0, 0xf050a0],
      [1, 0x60c8f0],
      [2, 0xb060f0],
    ])
      ring(
        bx - 0.135,
        f + 0.1 + i * 0.14,
        bz + 0.34,
        0.05,
        0.05,
        0.02,
        c,
        c,
        8,
        LIGHT,
        1,
      )
    P(bx + 0.1, 0, bz - 0.4, 0.4, 0.18, 0.5, 0xd0ccd8)
    // Desk chair.
    const kx = bx - 0.78,
      kz = bz - 0.12
    P(kx, 0.44, kz, 0.42, 0.06, 0.44, 0x9a9284)
    P(kx - 0.24, 0.66, kz, 0.05, 0.34, 0.46, 0x1c1a26)
    for (const u of [-0.2, 0.2])
      for (const v of [-0.2, 0.2])
        P(kx + u, 0, kz + v, 0.03, 0.44, 0.03, 0x16141c)
    for (const v of [-0.2, 0.2])
      P(kx - 0.24, 0.4, kz + v, 0.03, 0.3, 0.03, 0x16141c)

    // ------------------------------------- the wall between the two beds
    const wz = -356.98
    // An invented gig poster: a moon over purple mountains.
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 13; j++) {
        const ridge = 3.2 + abs(((i * 3) % 7) - 3) * 0.9,
          moon = hypot(i - 5.6, j - 9.6) < 1.5,
          c =
            j < ridge - 1.6
              ? 0x4c3a80
              : j < ridge
                ? 0x7a68b0
                : moon
                  ? 0xf0b050
                  : (i * 5 + j * 3) % 13 === 0
                    ? 0xe8e0f0
                    : 0x2c2654
        P(
          x1 - 0.015,
          1.2 + j * 0.075,
          wz - 0.31 + i * 0.07,
          0.01,
          0.075,
          0.07,
          c,
        )
      }
    sign(
      "NIGHT OWLS",
      x1 - 0.03,
      f + 2.02,
      wz,
      0.014,
      0xf08040,
      [0, 1],
      INSIDE,
      0,
    )
    P(x1 - 0.02, 0.98, wz, 0.02, 0.15, 0.34, 0x1f6a48)
    sign(
      "MADISON",
      x1 - 0.035,
      f + 1.01,
      wz,
      0.011,
      0xf0e8b0,
      [0, 1],
      INSIDE,
      0,
    )
    P(x1 - 0.25, 0, wz - 0.18, 0.36, 0.72, 0.34, 0x2a2634)
    for (let i = 0; i < 3; i++)
      P(x1 - 0.44, 0.05 + i * 0.22, wz - 0.18, 0.02, 0.18, 0.3, 0xb8b8c4)
    for (const [r, h] of [
      [0.1, 0.8],
      [0.14, 0.86],
      [0.14, 0.92],
      [0.1, 0.98],
    ])
      ring(
        x1 - 0.25,
        f + h,
        wz - 0.18,
        r,
        r,
        0.06,
        0xe4e0e8,
        0xe4e0e8,
        10,
        INSIDE,
      )
    ring(
      x1 - 0.24,
      f,
      wz + 0.16,
      0.13,
      0.17,
      0.46,
      0x2f4f98,
      0x1f3568,
      8,
      INSIDE,
    )
    ring(
      x1 - 0.24,
      f,
      wz + 0.44,
      0.13,
      0.17,
      0.52,
      0x26222c,
      0x16141c,
      8,
      INSIDE,
    )
    // Pennant, plate and photographs above.
    {
      const p = (t: number, q: number): P3 => [
        x1 - 0.02,
        f + 2.62 + q * 0.13 * (1 - t),
        -356.3 + t * 0.95,
      ]
      for (let i = 0; i < 12; i++)
        quad(
          p(i / 12, -1),
          p((i + 1) / 12, -1),
          p((i + 1) / 12, 1),
          p(i / 12, 1),
          0xb02034,
          INSIDE,
        )
      P(x1 - 0.03, 2.49, -356.31, 0.01, 0.26, 0.03, 0xf0e8e4)
      sign(
        "WISCONSIN",
        x1 - 0.04,
        f + 2.59,
        -355.98,
        0.012,
        0xffffff,
        [0, 1],
        INSIDE,
        0,
      )
      P(x1 - 0.03, 2.5, -354.95, 0.02, 0.14, 0.52, 0xe8e8ec)
      P(x1 - 0.045, 2.5, -355.18, 0.01, 0.14, 0.05, 0x2848a0)
      sign(
        "BERLIN",
        x1 - 0.05,
        f + 2.53,
        -354.92,
        0.015,
        dark,
        [0, 1],
        INSIDE,
        0,
      )
      for (let i = 0; i < 14; i++)
        P(
          x1 - 0.02,
          2.46,
          -357.75 + i * 0.075,
          0.01,
          0.26,
          0.075,
          [0x2a2634, 0x4a3a58, 0x8a5a48, 0x3a4a68][i % 4],
        )
      for (let i = 0; i < 7; i++)
        P(
          x1 - 0.035,
          2.54,
          -357.7 + i * 0.15,
          0.01,
          0.12,
          0.09,
          pick([0xe08050, 0x60a060, 0x6080d0, 0xd05060, 0xe0c050]),
        )
    }

    // ------------------------------------------------ the other loft, north
    const nx = -2540.1,
      nz = z0 + 0.68
    bed(nx, nz, 2.5, 1.26, [0xb0aab6, 0xa8a2ae], "x", 0xb8ac98)
    rail(nx + 0.2, nz + 0.67, false)
    for (let i = 0; i < 4; i++)
      P(nx - 1.24, 0.3 + i * 0.36, nz, 0.05, 0.07, 1.2, oak)
    // Blue light, a desk, a round poster and a street sign.
    pane(
      [nx - 1.1, z0 + 0.02],
      [nx + 1.2, z0 + 0.02],
      f + 0.7,
      f + 1.58,
      0x8a9cc8,
      LIGHT,
      0.45,
    )
    for (let i = 0; i < 9; i++)
      glowing(nx + 0.62, 0.8 + i * 0.08, z0 + 0.04, 0.03, 0.04, 0.03, 0x90d8ff)
    for (const [r, c] of [
      [0.3, 0x1c2440],
      [0.27, 0xd8a030],
      [0.22, 0x2a6a8a],
      [0.17, 0xc04050],
      [0.11, 0xe8c850],
      [0.05, 0x2a2654],
    ]) {
      const m = 14
      for (let i = 0; i < m; i++) {
        const p = (a: number, q: number): P3 => [
          nx - 0.7 + cos(a) * q,
          f + 1.2 + sin(a) * q,
          z0 + 0.06 - (0.3 - r) * -0.05,
        ]
        quad(
          p((i / m) * PI * 2, 0),
          p((i / m) * PI * 2, r),
          p(((i + 1) / m) * PI * 2, r),
          p(((i + 1) / m) * PI * 2, 0),
          c,
          INSIDE,
        )
      }
    }
    P(nx + 0.12, 1.12, z0 + 0.05, 0.84, 0.15, 0.02, 0x1f6048)
    sign(
      "LAKESHORE",
      nx + 0.12,
      f + 1.15,
      z0 + 0.07,
      0.016,
      0xf4f0e4,
      [1, 0],
      INSIDE,
      0,
    )
    P(nx + 0.72, 0.72, nz - 0.1, 0.96, 0.05, 0.8, 0x2c2a38)
    for (const q of [0.27, 1.17]) P(nx + q, 0, nz - 0.1, 0.05, 0.72, 0.76, oak)
    P(nx + 0.72, 0.77, nz, 0.36, 0.02, 0.26, 0x1c1a26)
    P(nx + 0.72, 0.79, nz - 0.14, 0.36, 0.24, 0.02, 0x1c1a26)
    glowing(nx + 0.72, 0.81, nz - 0.125, 0.33, 0.2, 0.01, 0x6a90d8)
    ring(nx + 1.02, f + 0.77, nz + 0.1, 0.05, 0.05, 0.2, 0x8a8490, 0, 8, INSIDE)
    P(nx + 0.4, 0.77, nz + 0.16, 0.12, 0.01, 0.1, 0xf0f060)
    P(nx - 1, 0, nz - 0.2, 0.42, 0.86, 0.7, oak)
    P(nx - 1, 0.86, nz - 0.2, 0.44, 0.04, 0.74, dark)
    saucer(nx - 0.32, nz + 0.14, 0.4, () => {
      P(nx - 0.32, 0.42, nz + 0.18, 0.34, 0.1, 0.3, 0xe4ecf4)
      for (let i = 0; i < 4; i++)
        P(nx - 0.44 + i * 0.08, 0.52, nz + 0.18, 0.04, 0.005, 0.3, 0x9ac0dc)
    })
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++)
        P(
          nx - 0.56 + i * 0.12,
          0.78 + j * 0.1,
          nz - 0.32,
          0.12,
          0.1,
          0.05,
          (i + j) % 2 ? 0xe4dce0 : i % 2 ? 0x2a3458 : 0x8a2a3a,
        )
    // Fairy lights along the east wall and over the windows.
    const bulbs = (a: P2, b: P2, n: number, sags: number) => {
      for (let i = 0; i <= n; i++) {
        const t = i / n
        glowing(
          a[0] + (b[0] - a[0]) * t,
          2.86 - abs(sin(t * PI * sags)) * 0.16,
          a[1] + (b[1] - a[1]) * t,
          0.03,
          0.045,
          0.03,
          i % 2 ? 0xffe8a8 : 0xffd070,
        )
      }
    }
    bulbs([x1 - 0.06, -356.9], [x1 - 0.06, z1 - 0.1], 34, 3)
    bulbs([x1 - 0.1, z1 - 0.18], [va - 0.7, z1 - 0.18], 44, 4)
    // A backpack and two pairs of shoes on the floor.
    P(-2542.05, 0, -357.05, 0.34, 0.46, 0.24, 0x1f1c28)
    P(-2542.05, 0.08, -356.91, 0.24, 0.22, 0.08, 0x2c2936)
    P(-2542.05, 0.46, -357.05, 0.1, 0.05, 0.04, 0x16141c)
    for (const [x, z, c] of [
      [-2541.72, -356.55, 0xe4e0e0],
      [-2541.56, -356.5, 0xe4e0e0],
      [-2542.75, -355.5, 0x5a4038],
      [-2542.6, -355.4, 0x5a4038],
    ]) {
      P(x, 0, z, 0.1, 0.03, 0.26, 0xf4f0f0)
      P(x, 0.03, z, 0.1, 0.07, 0.24, c)
      P(x, 0.1, z - 0.06, 0.09, 0.05, 0.1, c)
    }
  }

  // --------------------------------------------- the courtyard and the paths
  k.reset()
  const concrete = 0x9d93a6
  lay(-2580, -2412, -404, -282, 0x46684a, 0.14, PLAIN, 0.35)
  for (let i = 1; i < walkIn.length; i++)
    walk(walkIn[i - 1], walkIn[i], 1.7, concrete, 0.34)
  for (const [a, b, w] of [
    [[-2571, -297], [-2415, -290], 1.3],
    [[-2510, -369.6], [-2561, -369.6], 1.5],
    [[-2510, -388], [-2561, -388], 1.4],
    [[-2561, -389], [-2561, -353], 1.4],
    [[-2510, -389], [-2510, -366], 1.6],
    [[-2510, -371], [-2412, -371.4], 1.4],
    [[-2521.4, -369], [-2521.4, -367.4], 1.6],
    [[STAIR.down, -375], [STAIR.down, -367.4], 1.9],
    [[-2552.5, -388], [-2552.5, -389.6], 1.5],
    [[-2530, -388], [-2530, -389.6], 1.5],
    [[-2510, -389], [-2508, -400], 1.3],
    [[-2509, -355], [-2509, -318], 1.3],
    [[-2509, -340], [-2562, -344], 1.3],
    [[-2562, -353], [-2575, -406], 1.2],
  ] as [P2, P2, number][])
    walk(a, b, w, concrete, 0.33)
  // The lakeshore path is packed gravel.
  for (let i = 1; i < lakePath.length; i++)
    walk(lakePath[i - 1], lakePath[i], 2, 0xa08c70, 0.4, PAVE, 0.2)
  for (let i = 1; i < shortcut.length; i++)
    walk(shortcut[i - 1], shortcut[i], 2, 0xa08c70, 0.38, PAVE, 0.2)
  // Willow Drive.
  {
    const [cx, cz] = willow[0]
    for (const [r, rgb, lift] of [
      [10.4, 0x85799c, 0.28],
      [8.6, 0x54476e, 0.42],
    ])
      for (let i = 0; i < 12; i++) {
        const p = (t: number, q: number): P3 => {
          const x = cx + cos(t) * q,
            z = cz + sin(t) * q
          return [x, up(x, z) + lift, z]
        }
        const a = (i / 12) * PI * 2,
          b = ((i + 1) / 12) * PI * 2
        quad(p(a, r), p(a, 0), p(b, 0), p(b, r), rgb, PAVE, 0.1)
      }
  }
  for (let i = 1; i < willow.length; i++) {
    walk(willow[i - 1], willow[i], 5.6, 0x85799c, 0.3)
    walk(willow[i - 1], willow[i], 3.8, 0x54476e, 0.44)
    walk(willow[i - 1], willow[i], 0.1, 0xffc531, 0.52, PAVE, 0.7)
  }
  // Bikes in the racks. Everyone here has one.
  const bike = (x: number, z: number, turn: number, c: number) => {
    k.place(x, z, turn, height(x, z) + 0.5)
    for (const q of [-0.62, 0.62])
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2,
          b = ((i + 1) / 10) * PI * 2,
          p = (t: number, r: number): P3 => [
            q + cos(t) * r,
            0.36 + sin(t) * r,
            0,
          ]
        quad(p(a, 0.3), p(b, 0.3), p(b, 0.36), p(a, 0.36), 0x2a2634)
      }
    quad([-0.62, 0.34, 0], [-0.1, 0.32, 0], [-0.1, 0.4, 0], [-0.6, 0.42, 0], c)
    quad(
      [-0.12, 0.34, 0],
      [-0.02, 0.34, 0],
      [-0.18, 0.9, 0],
      [-0.26, 0.9, 0],
      c,
    )
    quad([-0.1, 0.34, 0], [0, 0.34, 0], [0.5, 0.86, 0], [0.42, 0.86, 0], c)
    quad([-0.2, 0.8, 0], [0.46, 0.8, 0], [0.46, 0.88, 0], [-0.2, 0.88, 0], c)
    quad([0.56, 0.36, 0], [0.66, 0.36, 0], [0.5, 0.98, 0], [0.42, 0.98, 0], c)
    box(-0.24, 0.9, 0, 0.26, 0.06, 0.12, 0x1c1a26)
    box(0.42, 0.98, 0, 0.06, 0.05, 0.5, 0x1c1a26)
  }
  const paints = [
    0xc03040, 0x3a70b0, 0x3f8a5a, 0xe0a030, 0xd8d0d8, 0x7a50a0, 0x2a2634,
    0xe07040,
  ]
  for (let i = 0; i < 26; i++) {
    const row = i % 2
    bike(
      -2529 - floor(i / 2) * 1.5,
      row ? -379.6 : -384.4,
      PI / 2 + (rand() - 0.5) * 0.3,
      pick(paints),
    )
  }
  k.reset()
  for (const z of [-379.6, -384.4])
    for (let x = -2548; x < -2528; x += 1.5) {
      for (const q of [-0.5, 0.5])
        box(x + 0.7, up(x, z) + 0.2, z + q, 0.07, 0.9, 0.07, 0x8a8498)
      box(x + 0.7, up(x, z) + 1.05, z, 0.07, 0.07, 1.07, 0x8a8498)
    }
  lay(-2556, -2520, -386.6, -378.4, 0x4a6a48, 0.2, PLAIN, 0.3)
  // Hedges against the walls, lamps along the way, maples in between.
  const shrub = (x: number, z: number, w: number, d: number) => {
    for (let i = 0; i < 5; i++)
      box(
        x + (rand() - 0.5) * w,
        up(x, z),
        z + (rand() - 0.5) * d,
        0.9 + rand() * 0.7,
        0.7 + rand() * 0.6,
        0.9 + rand() * 0.4,
        pick([0x3f6a48, 0x4a7a50, 0x35583f, 0x8a4040]),
        pick([0x5a8a58, 0x4a7a50]),
        PLAIN,
        0.2,
      )
  }
  for (let x = -2540; x < -2517; x += 2.7)
    if (abs(x + 2521.4) > 2.6) shrub(x, -367.6, 2.4, 0.7)
  for (let x = -2556; x < -2526; x += 2.8)
    if (abs(x + 2552.5) > 2.6 && abs(x + 2530) > 2.6) shrub(x, -389.2, 2.4, 0.7)
  for (let z = -384; z < -352; z += 3)
    if (abs(z + 380) > 2.6 && abs(z + 358) > 2.6) shrub(-2562, z, 0.7, 2.4)
  for (let x = -2549; x < -2516; x += 3.2) shrub(x, -352.4, 2.6, 0.7)
  const post = (x: number, z: number) => {
    box(x, up(x, z), z, 0.16, 3.4, 0.16, dark)
    box(x, up(x, z) + 3.4, z, 0.5, 0.5, 0.5, 0xffe5aa, dark, LIGHT, 1)
  }
  for (const [x, z] of [
    [-2474.4, -226],
    [-2468.6, -252],
    [-2474.6, -276],
    [-2464.5, -300],
    [-2480, -311],
    [-2493, -334],
    [-2512.4, -345],
    [-2505, -368],
    [-2533, -373],
    [-2556, -373.4],
    [-2558, -386],
    [-2600, -404],
    [-2640, -415],
    [-2684, -437],
    [-2725, -465.4],
    [-2766, -487],
    [-2806, -487.6],
    [-2822.5, -475],
  ])
    post(x, z)
  for (const [x, z, s] of [
    [-2524, -382, 5.4],
    [-2541, -382, 6],
    [-2553.5, -382, 5.6],
    [-2500, -352, 6.6],
    [-2516, -345, 6.4],
    [-2486, -365, 6],
    [-2540, -345.5, 5.4],
    [-2582, -372, 7],
    [-2584, -350, 6.6],
    [-2490, -316, 6],
    [-2508, -309, 6.4],
    [-2532, -312, 6],
  ])
    k.tree(x, height(x, z), z, s, 3 + floor(rand() * 5))
  // Benches that look at the water, and the pier below them.
  for (const [x, z] of [
    [-2592, -411.5],
    [-2622, -417],
    [-2662, -433.5],
    [-2706, -459],
  ]) {
    k.place(x, z, 0.35, height(x, z) + 0.4)
    box(0, 0.4, 0, 2, 0.1, 0.5, 0x9a6a44)
    box(0, 0.5, 0.24, 2, 0.5, 0.08, 0x9a6a44)
    for (const q of [-0.8, 0.8]) box(q, 0, 0, 0.1, 0.4, 0.5, dark)
  }
  k.reset()
  for (let i = 0; i < 16; i++)
    box(-2603, 0.9, -416 - i * 1.7, 2.4, 0.16, 1.6, i % 2 ? 0x9a7a5c : 0x8a6c50)
  for (let i = 0; i < 6; i++)
    for (const q of [-1.1, 1.1])
      box(-2603 + q, -1, -417 - i * 5, 0.24, 2.6, 0.24, 0x5a4a50)
}
