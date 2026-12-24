import type { Kit } from "./avenue"
import { clad } from "./halls"

// The shore between the Kronshage houses and the woods, from photos and the
// county's outlines: the crew's boathouse, and Adams and Tripp, two rings of
// sandstone houses with red tile roofs.
type P2 = [number, number]
const { max, abs } = Math
export const HOUSE: P2 = [-2304, -400]
// Where the crew carries boats down to the water.
export const APRON: P2 = [-2304, -430]
// Outlines on the map that these stand in for.
export const onShore = (p: P2[]) => {
  const x = p.reduce((s, q) => s + q[0], 0) / p.length,
    z = p.reduce((s, q) => s + q[1], 0) / p.length
  return x > -2326 && x < -2140 && z > -426 && z < -330
}
// The apron and the lawn in front, where no tree stands.
export const inYard = (x: number, z: number) =>
  x > -2326 && x < -2282 && z > -444 && z < -374
export function buildShore(k: Kit) {
  const { box, quad, hip, gable, height, letters, PLAIN, LIGHT } = k,
    { skin, rect } = clad(k)
  crew()
  quads()

  // ------------------------------------------------------- Porter Boathouse
  function crew() {
    const STONE = 0xc4b49a,
      PALE = 0xdccdb2,
      GLASS = 0x7fa6b8,
      LIT = 0xffe0ae,
      STEEL = 0x8c96a0,
      WHITE = 0xfff4e4,
      RED = 0xc5203a,
      WOOD = 0xb08a68,
      INK = 0x2a2440,
      [x, z] = HOUSE,
      W = 38.4,
      N = -22.6,
      S = 21.8,
      y0 = max(height(x, z - 22), 0) + 0.2
    k.place(x, z, 0, y0)
    // Two storeys of limestone, longer than it looks from the water.
    const mid = (N + S) / 2,
      deep = S - N
    box(0, -4, mid, W, 12.4, deep, STONE, 0x8a8c94)
    for (const y of [4.1, 8.1])
      box(0, y, mid, W + 0.5, 0.36, deep + 0.5, PALE, PALE)
    // Courses in the stone.
    for (let y = 0.7; y < 8; y += 0.8)
      if (abs(y - 4.3) > 0.5)
        box(0, y, mid, W + 0.06, 0.07, deep + 0.06, 0xa89878, 0xa89878)
    // Eight glass doors onto the apron, two of them up with the shells inside.
    for (let i = 0; i < 8; i++) {
      const u = -15.6 + i * 4.46,
        open = i === 2 || i === 5
      box(u, 0, N - 0.06, 3.5, 3.3, 0.2, INK)
      if (open) {
        box(u, 2.9, N - 0.2, 3.5, 0.4, 0.3, RED)
        for (let r = 0; r < 3; r++)
          for (const q of [-1, 0, 1]) {
            box(
              u + q,
              0.4 + r * 0.82,
              N - 0.24,
              0.66,
              0.28,
              0.5,
              WHITE,
              i === 2 ? RED : 0x2f4a80,
              PLAIN,
              0.35,
            )
            box(u + q, 0.34 + r * 0.82, N - 0.18, 0.86, 0.06, 0.4, 0x6a6480)
          }
        continue
      }
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 4; b++)
          box(
            u - 1.23 + a * 0.82,
            0.18 + b * 0.78,
            N - 0.2,
            0.7,
            0.66,
            0.06,
            (a + b * 3 + i) % 4 ? GLASS : LIT,
            GLASS,
            LIGHT,
            (a + b * 3 + i) % 4 ? 0.28 : 0.6,
          )
    }
    // The long window over the doors, with the rowing room behind it.
    box(0, 4.9, N - 0.05, W - 4, 1.7, 0.2, INK)
    for (let i = 0; i < 22; i++)
      box(
        -16.4 + i * 1.56,
        5,
        N - 0.18,
        1.36,
        1.5,
        0.08,
        i % 5 ? 0x9ac0cc : LIT,
        GLASS,
        LIGHT,
        i % 5 ? 0.4 : 0.7,
      )
    // The terrace on the roof, and the glass rooms behind it. They run the whole
    // width, stepping up and back, and lean like a line of sails.
    for (let i = 0; i <= 32; i++)
      box(-W / 2 + (i * W) / 32, 8.4, N + 0.3, 0.07, 1, 0.07, STEEL)
    box(0, 9.4, N + 0.3, W, 0.1, 0.12, STEEL)
    for (const [a, h] of [
      [N + 9, 4.4],
      [N + 19, 5],
      [N + 29, 5],
      [N + 38.5, 4.6],
    ]) {
      const L = -W / 2 + 0.6,
        R = W / 2 - 0.6,
        y = 8.4
      // Glass to the north, metal down the back.
      quad(
        [R, y, a],
        [L, y, a],
        [L, y + h, a - 1.1],
        [R, y + h, a - 1.1],
        0x8fb4c4,
        LIGHT,
        0.42,
      )
      quad(
        [L, y, a + 5.6],
        [R, y, a + 5.6],
        [R, y + h, a - 1.1],
        [L, y + h, a - 1.1],
        0xa8b0b6,
        PLAIN,
        0.3,
      )
      for (const [u, q] of [
        [L, -1],
        [R, 1],
      ])
        quad(
          q < 0 ? [u, y, a] : [u, y, a + 5.6],
          q < 0 ? [u, y, a + 5.6] : [u, y, a],
          [u, y + h, a - 1.1],
          [u, y + h, a - 1.1],
          0x8c96a0,
          PLAIN,
          0.2,
        )
      for (let i = 0; i <= 24; i++) {
        const u = L + ((R - L) * i) / 24
        box(u, y, a - 0.62, 0.1, h, 0.34, WHITE)
      }
      for (const t of [0.34, 0.68])
        box(0, y + h * t, a - 1.1 * t - 0.08, R - L, 0.1, 0.12, WHITE)
      box(0, y + h - 0.1, a - 1.1, R - L + 0.5, 0.26, 0.5, STEEL, STEEL)
    }
    // The tall glass corner room, on the west end over the water.
    const cx = -W / 2 + 5.4
    box(cx, 8.4, N + 7, 9.4, 6.6, 11, 0x8fb4c4, 0x9aa4ac, LIGHT, 0.4)
    for (let i = 0; i <= 6; i++) {
      box(cx - 4.7 + i * 1.57, 8.4, N + 1.44, 0.1, 6.6, 0.12, WHITE)
      box(cx - 4.76, 8.4, N + 1.5 + i * 1.83, 0.12, 6.6, 0.1, WHITE)
    }
    for (const y of [10.6, 12.8]) box(cx, y, N + 7, 9.6, 0.1, 11.2, WHITE)
    box(cx, 15, N + 7, 10, 0.3, 11.6, STEEL, STEEL)
    // Its name, over the long window.
    letters("PORTER BOATHOUSE", 0, 7.5, N - 0.16, 0.2, INK, 0, PLAIN)
    k.reset()
    k.place(x, z, Math.PI, y0)
    // The road side: a stone front, one tall window, and the way in.
    const back = -S
    box(0, 0, back - 0.1, 3.4, 3.1, 0.3, INK)
    for (const u of [-0.8, 0.8])
      box(u, 0.1, back - 0.3, 1.3, 2.7, 0.1, LIT, LIT, LIGHT, 0.7)
    box(0, 3.2, back - 1, 5.4, 0.26, 2.2, PALE)
    for (const u of [-14, -9, 9, 14]) {
      box(u, 1, back - 0.06, 2.6, 2, 0.16, LIT, LIT, LIGHT, 0.5)
      box(u, 5, back - 0.06, 2.6, 2.2, 0.16, GLASS, GLASS, LIGHT, 0.4)
    }
    letters("PORTER BOATHOUSE", 0, 7.4, back - 0.14, 0.13, INK, 0, PLAIN)
    k.reset()
    // The concrete apron, down to the water.
    const ap = z + N - 7.4,
      top = height(x, ap)
    k.place(x, ap, 0, Math.min(top, y0))
    box(0, -2.4, 0, W, 2.5, 14, 0xb8b0a8, 0xc8c0b6)
    k.reset()
    // Two long narrow docks and the club's lifts. They float, so they are
    // measured from the lake.
    for (const u of [-2316.4, -2297]) {
      k.place(u, -452, 0, 0.36)
      box(0, -0.4, 0, 4, 0.46, 33, WOOD, 0xc49a74)
      for (let i = 0; i < 16; i++)
        box(0, 0.07, -15.4 + i * 2.06, 3.9, 0.03, 0.07, 0x8a6a4c)
      for (let i = 0; i < 5; i++)
        for (const q of [-2.1, 2.1]) {
          box(q, -2, -15 + i * 7.4, 0.24, 3, 0.24, 0x6a4a38)
          box(q, 1, -15 + i * 7.4, 0.3, 0.1, 0.3, WHITE)
        }
      k.reset()
    }
    k.place(-2306.6, -455, Math.PI / 2, 0.3)
    // Two eights between the docks: long, thin and very white, oars out.
    for (const [v, c] of [
      [-2.4, RED],
      [2.6, 0x2f4a80],
    ]) {
      box(0, -0.3, v, 18, 0.34, 0.62, WHITE, WHITE, PLAIN, 0.35)
      box(0, 0.04, v, 13, 0.06, 0.4, c, c)
      for (const s of [-1, 1])
        box(s * 9.7, -0.26, v, 1.6, 0.24, 0.3, WHITE, WHITE, PLAIN, 0.35)
      for (let i = 0; i < 8; i++) {
        const s = i % 2 ? 1 : -1
        box(-5.6 + i * 1.6, 0.1, v + s, 0.08, 0.08, 1.6, 0xe0b078)
        box(-5.6 + i * 1.6, 0.02, v + s * 1.9, 0.34, 0.1, 0.5, RED, RED)
      }
    }
    k.reset()
    // Boat lifts in a row, under white canopies.
    k.place(-2258.6, -449, 0, 0.36)
    box(0, -0.4, 4.4, 61, 0.42, 2, 0xc8c4c0, 0xdcd8d0)
    for (let i = 0; i < 11; i++) {
      const u = -27.6 + i * 5.5
      gable(u, 2.7, -0.6, 4.2, 0.9, 7.6, 0xe8e4e0, false, 0xd0ccc8)
      for (const a of [-1.9, 1.9])
        for (const b of [-4, 2.8]) box(u + a, -1.6, b, 0.14, 4.3, 0.14, STEEL)
      if (i % 3 !== 1) {
        box(u, -0.2, -0.6, 2.1, 0.9, 6, WHITE, i % 2 ? 0x2f4a80 : RED)
        box(u, 0.7, 0.4, 1.7, 0.6, 1.4, 0x5a7a90, 0x5a7a90)
      }
    }
    k.reset()
    // Oars standing against the wall.
    k.place(x, z, 0, y0)
    for (let i = 0; i < 12; i++) {
      box(W / 2 + 0.3, 0, -16 + i * 0.42, 0.08, 3.4, 0.08, 0xe0b078)
      box(W / 2 + 0.3, 3, -16 + i * 0.42, 0.08, 0.7, 0.26, RED, RED, PLAIN, 0.4)
    }
    k.reset()
  }

  // ---------------------------------------------------------- Adams and Tripp
  function quads() {
    const STONE = [0xb59a70, 0xae936a, 0xb8a078],
      CREAM = 0xdccfb0,
      TILE = 0x9a5a46,
      BRICK = 0x9c5844,
      FRAME = 0x4e4a48,
      DOOR = 0x9a6a38,
      TALL = 3.35
    // One house: four floors, the top one half stucco, under a wide tile roof.
    const house = (
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      base: number,
      ends: "hip" | "gable" = "hip",
      stacks: P2[] = [],
    ) => {
      k.place(0, 0, 0, base)
      const w = x1 - x0,
        d = z1 - z0,
        cx = (x0 + x1) / 2,
        cz = (z0 + z1) / 2,
        top = TALL * 4
      skin(rect(x0, x1, z0, z1), {
        low: -4,
        floors: 3,
        tall: TALL,
        wall: STONE,
        bay: 3.1,
        pane: {
          w: 0.36,
          h: 0.56,
          sill: 0.24,
          frame: FRAME,
          bars: [2, 2],
          bar: FRAME,
          ledge: CREAM,
          head: 0xa88c64,
          lit: 0.4,
        },
        foot: [0.4, 0x9a8662],
        roof: null,
      })
      skin(rect(x0, x1, z0, z1), {
        low: TALL * 3,
        first: TALL * 3,
        floors: 1,
        tall: TALL,
        wall: [CREAM],
        bay: 3.1,
        pane: {
          w: 0.36,
          h: 0.58,
          sill: 0.22,
          frame: FRAME,
          bars: [2, 2],
          bar: FRAME,
          panel: BRICK,
          lit: 0.4,
        },
        corner: STONE[1],
        roof: null,
      })
      // The stone line under the stucco.
      box(cx, TALL * 3 - 0.16, cz, w + 0.4, 0.34, d + 0.4, CREAM, CREAM)
      // Rafters, then the roof.
      const eave = 1.15,
        up = Math.min(w, d) * 0.29
      box(cx, top - 0.02, cz, w + eave * 1.7, 0.2, d + eave * 1.7, CREAM, TILE)
      if (ends === "hip")
        hip(cx, top + 0.16, cz, w + eave * 2, up, d + eave * 2, TILE, 0.2)
      else
        gable(
          cx,
          top + 0.16,
          cz,
          w + eave * 2,
          up,
          d + eave * 2,
          TILE,
          w > d,
          CREAM,
          0.2,
        )
      for (let i = 0; i * 1.5 < w; i++)
        for (const v of [z0 - 0.6, z1 + 0.6])
          box(x0 + 0.5 + i * 1.5, top - 0.3, v, 0.22, 0.3, 0.9, CREAM)
      for (let i = 0; i * 1.5 < d; i++)
        for (const v of [x0 - 0.6, x1 + 0.6])
          box(v, top - 0.3, z0 + 0.5 + i * 1.5, 0.9, 0.3, 0.22, CREAM)
      for (const [u, v] of stacks) {
        box(u, top - 1, v, 1.7, up + 3.4, 1.2, STONE[1], 0x8a7a5c)
        box(u, top + up + 1.7, v, 1.9, 0.5, 1.4, BRICK, BRICK)
        for (const q of [-0.4, 0.4])
          box(u + q, top + up + 2.4, v, 0.4, 0.8, 0.4, 0xa8432e)
      }
      k.reset()
    }
    // The gatehouse: one storey, a gable over double doors with brick round them.
    const gate = (
      x: number,
      z: number,
      w: number,
      d: number,
      base: number,
      name: string,
      way: 1 | -1,
    ) => {
      k.place(x, z, way > 0 ? 0 : Math.PI, base)
      box(0, -3, 0, w, 6.4, d, STONE[1], TILE)
      gable(0, 3.3, 0, w + 1.6, 3, d + 1.8, 0xc07858, false, STONE[1], 0.2)
      const f = d / 2
      box(0, 0, f + 0.06, 4.6, 3.7, 0.2, BRICK, BRICK)
      box(0, 0, f + 0.14, 2.9, 2.6, 0.2, CREAM)
      for (const u of [-0.62, 0.62]) {
        box(u, 0.05, f + 0.24, 1.12, 2.3, 0.1, DOOR, DOOR)
        box(u, 1.1, f + 0.3, 0.66, 0.9, 0.06, 0xffdfa8, 0xffdfa8, LIGHT, 0.6)
        box(u * 4.4, 2, f + 0.3, 0.3, 0.6, 0.3, 0xffe0a8, 0x2a2440, LIGHT, 1)
      }
      box(0, 2.7, f + 0.22, 2, 0.8, 0.1, 0xffe8c4, 0xffe8c4, LIGHT, 0.6)
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          box(s * (1 + i * 1.5), 5.7 - i * 1.02, f + 1.1, 0.24, 0.3, 0.8, CREAM)
      k.reset()
      k.place(x, z, way > 0 ? Math.PI : 0, base)
      letters(name, 0, 3.7, -d / 2 - 1, 0.1, 0xfff0d0, 0, LIGHT)
      k.reset()
    }
    // Everything in a ring shares one level, taken from the ground round it.
    const level = (x: number, z: number) => height(x, z) + 0.35
    // Adams Hall, the west ring.
    const a = level(-2252, -318)
    house(-2279.6, -2239.8, -384.8, -370.6, a, "hip", [
      [-2268, -377.4],
      [-2251, -377.4],
    ])
    house(-2291.4, -2278, -368.2, -331.6, a, "hip", [[-2284.8, -356]])
    house(-2257.4, -2243.6, -369.6, -314.6, a, "gable", [
      [-2250.4, -355],
      [-2250.4, -334],
    ])
    house(-2278, -2260, -340, -326.4, a, "hip", [[-2272, -333]])
    gate(-2263, -323, 7.4, 6.4, a, "ADAMS HALL", 1)
    // Tripp Hall, the east ring, opening onto Tripp Circle.
    const t = level(-2200, -333)
    house(-2212.8, -2198.8, -387.2, -348.4, t, "gable", [
      [-2205.8, -378],
      [-2205.8, -360],
    ])
    house(-2195, -2141, -386, -372.6, t, "hip", [
      [-2181, -379.4],
      [-2160, -379.4],
    ])
    house(-2165.6, -2151.6, -371.4, -351.8, t, "hip", [[-2158.6, -362]])
    house(-2195, -2157.4, -350.6, -337.6, t, "hip", [
      [-2186, -344],
      [-2168, -344],
    ])
    gate(-2202, -342, 8, 9.4, t, "TRIPP HALL", 1)
  }
}
