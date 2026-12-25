// Rooms for the places off State Street that people know by sight. Each keeps to
// what photographs and write-ups agree on: the red stools and checkerboard at
// Mickies, books on one side and a bar on the other at Leopold’s.
import type { Kit, Plan } from "./barrooms"
import { sills } from "./sills"

const { PI, floor, cos, sin } = Math
const ink = 0x1a1624,
  oak = 0x7a4a30,
  honey = 0xa9714e,
  red = 0xb8243a,
  steel = 0x9a98a8,
  white = 0xfff4e6
type Lay = Omit<Plan, "door" | "out" | "label">
const room = (sign: string, p: Lay) => (): Plan => {
  const [x, z, out] = sills[sign]
  return {
    label: "Go into " + p.name.replace(/^The /, "the "),
    ...p,
    door: [x, z],
    out,
  }
}
const people = (
  k: Kit,
  seed: number,
  ...list: [number, number, number, boolean?][]
) =>
  list.forEach(([x, z, f, seat], i) =>
    k.person(x, z, f, seed + i * 9, undefined, undefined, seat),
  )
// Wheels, frame and bars, side on along z.
const bike = (k: Kit, x: number, y: number, z: number, c: number) => {
  for (const q of [-0.55, 0.55])
    for (let i = 0; i < 10; i++)
      k.add([
        x,
        y + 0.36 + sin(i * 0.628) * 0.34,
        z + q + cos(i * 0.628) * 0.34,
        0.06,
        0.1,
        0.14,
        ink,
      ])
  k.add(
    [x, y + 0.72, z, 0.07, 0.07, 0.8, c, 0.1],
    [x, y + 0.36, z - 0.2, 0.07, 0.07, 0.7, c, 0.1],
    [x, y + 0.36, z - 0.12, 0.07, 0.56, 0.07, c, 0.1],
    [x, y + 0.36, z + 0.46, 0.07, 0.62, 0.07, c, 0.1],
    [x, y + 0.94, z - 0.12, 0.14, 0.07, 0.3, ink],
    [x, y + 0.98, z + 0.46, 0.5, 0.06, 0.08, ink],
  )
}
const PAINT = [
  red,
  0x3a7ac8,
  0xe0a83a,
  0x3a9a6a,
  0xe8e0d4,
  0x6a4a9a,
  0xe06a3a,
  0x2a3a5a,
]
const bikes = (sign: string, p: Pick<Lay, "name" | "line" | "words">) =>
  room(sign, {
    ...p,
    size: [16, 22, 5],
    wall: 0xd8d0c4,
    dado: 0x2f4a9a,
    tiles: [0x8a8680, 0x827e78],
    fill(k, w, l, h) {
      const old = sign === "USED BICYCLES",
        fix = sign === "BUDGET SERVICE"
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++) {
          bike(
            k,
            s * (w / 2 - 0.8 - (i % 2) * 0.5),
            0,
            -7.6 + i * 1.7,
            PAINT[(i * 3 + (s > 0 ? 1 : 0)) % 8],
          )
          bike(
            k,
            s * (w / 2 - 0.5),
            2.3,
            -7.6 + i * 1.7,
            PAINT[(i * 5 + (s > 0 ? 4 : 2)) % 8],
          )
        }
      for (const s of [-1, 1]) {
        k.add([s * (w / 2 - 0.4), 2.2, -0.8, 0.7, 0.08, 15.6, steel])
        k.solid(s * (w / 2 - 1), -0.8, 2, 16)
      }
      if (fix)
        for (const z of [-3, 1, 5]) {
          k.add(
            [0, 0, z, 0.9, 0.08, 0.9, ink],
            [0.3, 0, z, 0.1, 1.5, 0.1, steel],
          )
          bike(k, 0, 0.9, z, PAINT[z + 3])
          k.solid(0, z, 1.2, 1.9)
        }
      else if (old) {
        // One big wheel and one very small one.
        k.add([0, 0, 1, 1.8, 0.4, 3.4, oak])
        for (let i = 0; i < 28; i++)
          k.add([
            0,
            1.4 + sin(i * 0.2244) * 0.95,
            1.4 + cos(i * 0.2244) * 0.95,
            0.07,
            0.2,
            0.2,
            ink,
          ])
        for (let i = 0; i < 10; i++)
          k.add([
            0,
            0.66 + sin(i * 0.628) * 0.24,
            0 + cos(i * 0.628) * 0.24,
            0.07,
            0.12,
            0.12,
            ink,
          ])
        k.add(
          [0, 2.36, 1.1, 0.1, 0.1, 0.7, steel],
          [0, 1.6, 0.4, 0.08, 1, 0.08, steel],
          [0, 0.9, 0.16, 0.08, 0.7, 0.08, steel],
          [0, 2.5, 1, 0.24, 0.1, 0.44, 0x5a3424],
          [0, 2.6, 1.6, 0.9, 0.07, 0.08, steel],
        )
        k.solid(0, 1, 2, 3.6)
        for (const z of [-4, 5.6])
          for (const x of [-1.6, 0, 1.6])
            bike(k, x, 0, z, PAINT[Math.floor(Math.abs(z + x + 9)) % 8])
        k.solid(0, -4, 4, 2)
        k.solid(0, 5.6, 4, 2)
      } else
        for (const z of [-4, 0, 4]) {
          for (const x of [-1.4, 0, 1.4])
            bike(k, x, 0, z, PAINT[Math.abs((z + x * 3) | 0) % 8])
          k.solid(0, z, 3.6, 2)
        }
      k.add(
        [0, 0, 8.8, 5, 1.2, 1.1, 0x2f4a9a],
        [0, 1.2, 8.8, 5.2, 0.1, 1.3, honey],
      )
      k.solid(0, 8.8, 5.2, 1.3)
      for (let i = 0; i < 16; i++)
        k.add([
          -6 + i * 0.8,
          2.2 + (i % 3) * 0.5,
          l / 2 - 0.14,
          0.2,
          0.44,
          0.08,
          PAINT[i % 8],
          0.15,
        ])
      for (const x of [-4, 0, 4])
        for (const z of [-7, 0, 7])
          k.add([x, h - 0.16, z, 0.4, 0.08, 3, 0xfffaf0, 1])
      people(k, 1760, [0, 10, PI], [2.8, 2.4, -PI / 2])
    },
  })

// By the sign over the door.
export const stores: Record<string, () => Plan> = {
  LEOPOLDS: room("LEOPOLDS", {
    name: "Leopold’s",
    line: "Books, bar and coffee until midnight.",
    words: "The books are shelved by country. The bar is shelved by proof.",
    size: [15, 20, 5],
    wall: 0x2f4a4a,
    dado: 0x5a3a28,
    tiles: [0x8a5a3a, 0x805234],
    till: [3.4, 3],
    buy: "a coffee",
    fill(k, w) {
      k.bar("z", 4.6, 3, 9, -1, 0x7a4a2c, 0xc99a62, 0xc8782e, {
        back: true,
        wall: 2,
        shelf: 0x5a3a28,
      })
      // The tall brass espresso machine.
      k.add(
        [4.6, 1.5, 6.6, 0.8, 0.5, 0.8, 0xd8a84a, 0.2],
        [4.6, 2, 6.6, 0.6, 0.9, 0.6, 0xe0b860, 0.25],
        [4.6, 2.9, 6.6, 0.7, 0.14, 0.7, 0xd8a84a, 0.2],
        [4.6, 3.04, 6.6, 0.2, 0.3, 0.2, 0xe0b860, 0.3],
      )
      // Shelves by country, each with its little flag.
      const flags = [
        [0xc8283a, white, 0xc8283a],
        [0x2f7a4a, white, red],
        [0x2a4a9a, white, red],
        [0xe0b83a, red, 0x2f7a4a],
        [white, red, white],
        [0x3a8ac8, white, 0x3a8ac8],
      ]
      for (let i = 0; i < 6; i++) {
        const z = -7 + i * 2.7
        k.add([-w / 2 + 0.4, 0, z, 0.6, 3.2, 2.5, 0x5a3a28])
        for (let r = 0; r < 5; r++)
          for (let j = 0; j < 10; j++)
            if ((i * 3 + r + j * 5) % 9)
              k.add([
                -w / 2 + 0.66,
                0.2 + r * 0.6,
                z - 1.05 + j * 0.23,
                0.2,
                0.36 + (j % 3) * 0.05,
                0.18,
                [0x8a3a34, 0x3a5a7a, 0xe0b04a, 0x4a7a5a, 0xe8dcc8, 0x7a4a7a][
                  (i + r * 2 + j) % 6
                ],
                0.06,
              ])
        flags[i].forEach((c, j) =>
          k.add([
            -w / 2 + 0.74,
            3.3,
            z - 0.3 + j * 0.3,
            0.05,
            0.4,
            0.3,
            c,
            0.3,
          ]),
        )
      }
      k.solid(-w / 2 + 0.5, -0.3, 1, 16.4)
      for (const z of [-3, 1, 5]) k.four(-2.6, z, 0x9a6238, 0xc8782e, 0, 1.1)
      for (let i = 0; i < 5; i++) k.lamp(3.2, -0.6 + i * 1.8, 0xe0a04a, 3, 0.6)
      for (const z of [-3, 1, 5]) k.lamp(-2.6, z, 0xc8a04a, 3.2, 0.9)
      k.words(2, 0, 3.6, 6, 0.8, "BOOKS BAR CAFFE", "#2f4a4a", "#ffd890", 12)
      k.plant(6.4, -8)
      people(
        k,
        1400,
        [6.2, 2, -PI / 2],
        [-2.6, -4, 0, true],
        [-2.6, 6, PI, true],
        [-5.4, -4, -PI / 2],
      )
    },
  }),
  MICKIES: room("MICKIES", {
    name: "Mickies Dairy Bar",
    line: "Breakfast across from Camp Randall since 1946.",
    words:
      "Red stools, checkerboard floor, and nobody has changed the menu board.",
    size: [13, 20, 5],
    wall: 0xe8d8c4,
    dado: 0x9a5a3a,
    tiles: [0xb02a34, 0x241c22],
    tile: 1,
    till: [1.2, 0],
    buy: "a slice",
    fill(k, w, l, h) {
      k.bar("z", 2.6, 0, 13, -1, 0xd8ccb8, 0xe8e0d4, red, {
        wall: 1.9,
        shelf: 0xc8b8a0,
      })
      // The menu, by hand, over the grill.
      k.words(
        1,
        0,
        3.8,
        9,
        0.9,
        "EGGS  CAKES  MALTS  SCRAMBLERS",
        "#f4ead4",
        "#7a2430",
        11,
      )
      for (const z of [-6, -2.6, 0.8, 4.2])
        k.booth(-5.1, z, -1, 0x8a5430, 0xd8c8b0)
      // Globes under a coffered ceiling.
      for (let x = -w / 2 + 2; x < w / 2; x += 2.2)
        k.add([x, h - 0.24, 0, 0.16, 0.24, l, white])
      for (let z = -9; z < 10; z += 2.2)
        k.add([0, h - 0.24, z, w, 0.24, 0.16, white])
      for (const z of [-6, -1, 4])
        for (const x of [-3, 2])
          k.add(
            [x, 3.7, z, 0.05, h - 3.7, 0.05, 0xc8a04a],
            [x, 3.2, z, 0.6, 0.55, 0.6, 0xfffaf0, 1],
          )
      // Teams, and wooden badgers between them.
      k.frames(-1, -8, 7, 2.6, 2, 0.9)
      for (const x of [-4, 4])
        k.add(
          [x, 2.4, l / 2 - 0.16, 0.8, 1.2, 0.1, 0x3a2a24],
          [x, 2.4, l / 2 - 0.24, 0.7, 0.7, 0.08, red],
          [x, 3.6, l / 2 - 0.16, 0.7, 0.6, 0.1, 0x2a2228],
          [x, 3.6, l / 2 - 0.24, 0.24, 0.6, 0.08, white],
        )
      // Malt cups and a mixer.
      for (let i = 0; i < 6; i++)
        k.add([2.6, 1.5, -5.6 + i * 0.4, 0.2, 0.36, 0.2, steel, 0.3])
      people(
        k,
        1430,
        [4.2, 0, -PI / 2],
        [1.25, -2, PI / 2, true],
        [1.25, 2.2, PI / 2, true],
        [-5, -6.9, 0, true],
      )
    },
  }),
  "GREAT DANE": room("GREAT DANE", {
    name: "The Great Dane",
    line: "A brewpub in what was the Fess Hotel, from the 1850s.",
    words: "Copper behind the glass, brick everywhere else.",
    size: [18, 26, 5.4],
    wall: 0x8a5a44,
    dado: 0x4a2e22,
    tiles: [0x6a4632, 0x60402c],
    till: [2.8, -2],
    fill(k, w) {
      k.brick(-1, 0x9a5c44)
      k.brick(2, 0x90543c, -w / 2 + 0.4, w / 2 - 0.4)
      k.bar("z", 4.6, -2, 12, -1, 0x4a2c1c, 0x7a4a2c, 0x3a2a28, {
        back: true,
        wall: 2.2,
      })
      // The brewhouse, behind glass at the back.
      for (const x of [-5.6, -2.2, 1.2])
        k.add(
          [x, 0.5, 10.6, 2, 2, 2, 0xc87a3a, 0.2],
          [x, 2.5, 10.6, 1.6, 0.5, 1.6, 0xd88a4a, 0.25],
          [x, 3, 10.6, 0.5, 1.2, 0.5, 0xc87a3a, 0.2],
          [x - 0.6, 0, 10, 0.16, 0.5, 0.16, steel],
          [x + 0.6, 0, 10, 0.16, 0.5, 0.16, steel],
          [x, 1.3, 9.56, 0.7, 0.7, 0.08, 0xe8a860, 0.4],
        )
      k.add(
        [-2.2, 0, 9.2, 11, 0.9, 0.16, 0x3a2a28],
        [-2.2, 3.4, 9.2, 11, 0.12, 0.16, 0x3a2a28],
      )
      for (const x of [-7.6, -4, -0.4, 3.2])
        k.add([x, 0.9, 9.2, 0.12, 2.5, 0.12, 0x3a2a28])
      k.solid(-2.2, 10.6, 11.2, 3)
      for (const z of [-7, -3.2, 0.6, 4.4])
        k.booth(-7.2, z, -1, 0x3a4a3a, 0x7a4a2c)
      for (const z of [-6, -1.6, 2.8]) k.four(-2.2, z, 0x7a4a2c, 0x3a2a28)
      k.joists(0x3a2418, 1.7)
      for (const z of [-6, -1.6, 2.8]) k.lamp(-2.2, z, 0x3a5a3a, 3.2, 1.1)
      k.tv(-2, 6, 3, 2)
      // The dog himself.
      k.add(
        [7.4, 0, -10.6, 0.5, 1.1, 0.4, 0x6a6a72],
        [7.4, 0.9, -10.2, 0.6, 0.6, 1.3, 0x6a6a72],
        [7.4, 1.5, -9.6, 0.4, 0.5, 0.6, 0x5a5a62],
        [7.2, 1.9, -9.8, 0.12, 0.3, 0.12, 0x5a5a62],
        [7.6, 1.9, -9.8, 0.12, 0.3, 0.12, 0x5a5a62],
        [7.4, 0, -9.8, 0.5, 0.9, 0.2, 0x6a6a72],
      )
      k.solid(7.4, -10.2, 0.9, 1.8)
      people(
        k,
        1490,
        [6.4, -2, -PI / 2],
        [3.2, -5, PI / 2, true],
        [-7.2, -8.1, 0, true],
        [-2.2, -0.5, PI, true],
        [-2.2, 1.7, 0, true],
      )
    },
  }),
  LUCILLE: room("LUCILLE", {
    name: "Lucille",
    line: "Steel-pan pizza in an old bank.",
    words: "The ceiling is a bank’s. The oven is not.",
    size: [18, 24, 8.4],
    wall: 0x4a4852,
    dado: 0x2a2830,
    tiles: [0xb0a8a0, 0x3a3840],
    till: [-3.6, 0],
    buy: "a slice",
    fill(k, w, l, h) {
      k.bar("z", -5.4, 0, 12, 1, 0x2a2a34, 0xc8c0b4, 0xb8642e, {
        back: true,
        wall: 2.2,
        shelf: 0x2a2830,
      })
      // Tall windows on the corner, and the mezzanine across the back.
      for (const z of [-8, -4, 0, 4])
        k.add(
          [w / 2 - 0.12, 1, z, 0.16, 6, 2.6, 0x24222c],
          [w / 2 - 0.22, 1.1, z, 0.08, 5.8, 2.3, 0x9ac0e0, 0.8],
        )
      k.add(
        [0, 4, 9.4, w, 0.36, 5, 0x2a2830],
        [0, 5.4, 6.9, w, 0.1, 0.1, 0xc8904a],
      )
      for (let x = -8.5; x < 9; x += 0.8)
        k.add([x, 4.36, 6.9, 0.06, 1, 0.06, ink])
      for (const x of [-6, 0, 6]) {
        k.add([x, 0, 7, 0.5, 4, 0.5, 0x3a3842])
        k.solid(x, 7, 0.7, 0.7)
      }
      // The oven, tiled, with a fire in it.
      k.add(
        [4, 0, 10.6, 5, 3.4, 2, 0x8a2a2a],
        [4, 1.3, 9.56, 2, 1, 0.1, ink],
        [4, 1.34, 9.5, 1.6, 0.5, 0.06, 0xff8a3a, 1],
        [4, 0.9, 9.2, 5, 0.2, 0.7, steel],
      )
      k.solid(4, 10.4, 5.2, 2.6)
      for (let i = 0; i < 40; i++)
        k.add([
          1.8 + (i % 10) * 0.48,
          2.5 + floor(i / 10) * 0.2,
          9.56,
          0.44,
          0.17,
          0.06,
          i % 3 ? 0x9a3230 : 0x7a2426,
          0.1,
        ])
      for (const z of [-7, -3, 1, 4.6]) k.booth(7.2, z, 1, 0xb8642e, 0x5a4a44)
      for (const z of [-5, -0.6, 3.6]) k.four(1.6, z, 0x5a4a44, 0x2a2a34)
      for (const z of [-5, -0.6, 3.6]) {
        k.add([1.6, 5, z, 0.05, h - 5, 0.05, ink])
        for (let i = 0; i < 6; i++)
          k.add([
            1.6 + cos(i * 1.05) * 0.8,
            4.7,
            z + sin(i * 1.05) * 0.8,
            0.2,
            0.24,
            0.2,
            0xffe2a0,
            1,
          ])
      }
      people(
        k,
        1520,
        [-7, 0, PI / 2],
        [-4, -3, -PI / 2, true],
        [1.6, -6, 0, true],
        [7.2, 2.1, PI, true],
        [2.2, 8.6, 0],
      )
    },
  }),
  GENNAS: room("GENNAS", {
    name: "Genna’s Lounge",
    line: "Two narrow floors in a flatiron, across from the Capitol.",
    words: "The room gets thinner as you go. So does the crowd.",
    size: [10, 22, 5.6],
    wall: 0x2f4a40,
    dado: 0x4a2e20,
    tiles: [0x5a3a2a, 0x523424],
    till: [0.4, -2],
    fill(k, w, l, h) {
      k.bar("z", -1.6, -2, 10, 1, 0x4a2a1c, 0x7a4a2c, 0x1f4a3c, {
        back: true,
        wall: 2,
        shelf: 0x3a2218,
      })
      for (const z of [-7, -3, 1, 5])
        k.add(
          [w / 2 - 0.14, 1.2, z, 0.14, 2.6, 2.4, 0x3a2a22],
          [w / 2 - 0.22, 1.3, z, 0.06, 2.4, 2.1, 0x8ab0d8, 0.7],
        )
      k.high("z", 3.6, -4, 2.4, 0x7a4a2c, 0x1f4a3c)
      k.high("z", 3.6, 0.6, 2.4, 0x7a4a2c, 0x1f4a3c)
      k.stairs(-2, 6, 2, 3.6)
      for (const x of [1.6, 3.6])
        k.four(x === 1.6 ? 2.6 : 2.6, x === 1.6 ? 5 : 8.6, 0x7a4a2c, 0x1f4a3c)
      k.bulbs(-6, [0xffe2a0], h - 0.6)
      k.bulbs(2, [0xffe2a0], h - 0.6)
      k.frames(-1, -9, -5, 2.4, 2)
      people(
        k,
        1610,
        [-3, -2, PI / 2],
        [-0.2, -5, -PI / 2, true],
        [-0.2, 1, -PI / 2, true],
        [2.6, 4, 0, true],
      )
    },
  }),
  PARADISE: room("PARADISE", {
    name: "Paradise Lounge",
    line: "Dark, cheap and proud of both.",
    words: "It takes your eyes a minute.",
    size: [11, 22, 4.4],
    wall: 0x3a3430,
    dado: 0x241f1e,
    tiles: [0x4a4440, 0x423c38],
    till: [-0.4, -2],
    fill(k) {
      k.bar("z", -2.4, -2, 12, 1, 0x2a2220, 0x5a3a28, 0x6a1f2a, {
        back: true,
        wall: 1.9,
      })
      for (const z of [-5.6, -1.8, 2]) k.booth(4, z, 1, 0x5a1f2a, 0x4a3024)
      k.pool(2, 7.6, 0x8a2a34)
      k.neon(1, -8, 2.2, 0xff6a5a)
      k.neon(1, 4.6, 2.2, 0x6aff9a, 1.4)
      k.neon(-1, 6, 2.2, 0x6ac8ff)
      k.neon(2, -2.6, 2.2, 0xffb04a, 1.6)
      // A jukebox that still takes ones.
      k.add(
        [-4.6, 0, 9.4, 1.4, 2, 1, 0x5a2a1c],
        [-4.6, 0.8, 8.86, 1, 1, 0.06, 0xffb04a, 1],
        [-4.6, 2, 9.4, 1.1, 0.4, 0.9, 0xff6a5a, 0.9],
      )
      k.solid(-4.6, 9.4, 1.5, 1.2)
      for (const z of [-5.6, -1.8, 2]) k.lamp(4, z, 0x8a2a2a, 2.8, 0.7)
      people(
        k,
        1640,
        [-3.8, -2, PI / 2],
        [-1, -4, -PI / 2, true],
        [4, 0, 0, true],
      )
    },
  }),
  FROMAGINATION: room("FROMAGINATION", {
    name: "Fromagination",
    line: "Cheese, cut to order, across from the Capitol.",
    words: "Say what you like and they’ll find the farm it came from.",
    size: [12, 18, 5],
    wall: 0xe8d8b0,
    dado: 0x8a5a34,
    tiles: [0x9a6a44, 0x90623e],
    till: [0, 2.6],
    buy: "something good",
    fill(k, w, l) {
      k.add(
        [0, 0, 4.4, 8, 1.2, 1.4, honey],
        [0, 1.2, 4.4, 8.2, 0.12, 1.6, white],
        [0, 1.32, 4.4, 7.8, 0.8, 1, 0xd8ecff, 0.2],
      )
      k.solid(0, 4.4, 8.2, 1.7)
      const c = [0xf0c04a, 0xf4e4b0, 0xe89a3a, 0xf8f0d8, 0xd8b06a, 0xc8783a]
      for (let i = 0; i < 12; i++)
        k.add([
          -3.6 + i * 0.65,
          1.34,
          4.2,
          0.5,
          0.26 + (i % 3) * 0.1,
          0.6,
          c[i % 6],
          0.15,
        ])
      // Wheels on the back wall, whole.
      for (let r = 0; r < 4; r++) {
        k.add([0, 0.8 + r * 0.9, l / 2 - 0.4, w - 2, 0.1, 0.8, oak])
        for (let i = 0; i < 10; i++)
          k.add([
            -4.4 + i * 0.98,
            0.9 + r * 0.9,
            l / 2 - 0.4,
            0.8,
            0.3 + ((i + r) % 3) * 0.14,
            0.7,
            c[(i * 5 + r) % 6],
            0.1,
          ])
      }
      for (const s of [-1, 1]) {
        k.add([s * (w / 2 - 0.5), 0, -2, 0.8, 2.6, 7, 0x7a4a2c])
        for (let r = 0; r < 4; r++)
          for (let i = 0; i < 13; i++)
            k.add([
              s * (w / 2 - 0.86),
              0.2 + r * 0.6,
              -5.2 + i * 0.52,
              0.2,
              0.4,
              0.3,
              [0x8a2a2a, 0xe0c890, 0x4a6a3a, 0xc8903a, 0x3a2a2a][
                (i * 3 + r) % 5
              ],
              0.15,
            ])
        k.solid(s * (w / 2 - 0.5), -2, 1, 7.1)
      }
      k.add([0, 0, -2, 2.6, 0.9, 1.8, honey])
      for (let i = 0; i < 9; i++)
        k.add([
          -0.9 + (i % 3) * 0.9,
          0.9,
          -2.5 + floor(i / 3) * 0.5,
          0.6,
          0.2 + (i % 2) * 0.2,
          0.36,
          c[(i * 2) % 6],
          0.1,
        ])
      k.solid(0, -2, 2.8, 2)
      k.words(2, 0, 4.5, 6, 0.5, "WISCONSIN CHEESE", "#7a4a2c", "#ffe2a0", 11)
      people(k, 1670, [0.6, 6, PI], [-2.4, 1.8, 0])
    },
  }),
  "BUDGET BICYCLE": bikes("BUDGET BICYCLE", {
    name: "Budget Bicycle Center",
    line: "New bikes on Regent, in business since 1979.",
    words: "Every one of these is lighter than the one you have.",
  }),
  "BUDGET SERVICE": bikes("BUDGET SERVICE", {
    name: "Budget Bicycle, repairs",
    line: "Truing stands, tires and somebody who can fix that noise.",
    words: "Bring it in clicking. It leaves quiet.",
  }),
  "USED BICYCLES": bikes("USED BICYCLES", {
    name: "Budget Bicycle, used and vintage",
    line: "Thousands of old bikes, and a museum of the oldest.",
    words:
      "The penny-farthing on the stand is not for sale. Everything else is.",
  }),
  "GREENBUSH BAR": room("GREENBUSH BAR", {
    name: "Greenbush Bar",
    line: "Thin pizza down the stairs of the Italian Workmen’s Club.",
    words: "Down the steps, under the club. The bulbs are up all year.",
    size: [12, 20, 4.2],
    wall: 0x7a4a3a,
    dado: 0x3a2420,
    tiles: [0x5a3a2e, 0x523428],
    till: [-0.6, 3],
    buy: "a slice",
    fill(k, w, l, h) {
      k.bar("z", -2.8, 3, 9, 1, 0x4a2a1e, 0x8a5434, 0x7a2f2c, {
        back: true,
        wall: 2,
      })
      for (const z of [-5, -1.4, 2.2, 5.8])
        k.four(3.2, z, 0x8a5434, 0x7a2f2c, 0, 1.1)
      for (let z = -8; z < 10; z += 2)
        k.bulbs(z, [red, 0xffe2a0, 0x3aa05a, 0xffe2a0], h - 0.4, 0.4)
      k.frames(1, -7, 8, 1.9, 1, 1.1)
      for (const z of [-6, 0, 6]) k.add([0, h - 0.4, z, w, 0.4, 0.4, 0x3a2420])
      people(
        k,
        1730,
        [-4.6, 3, PI / 2],
        [3.2, -6, 0, true],
        [3.2, 3.2, PI, true],
      )
    },
  }),
  "STADIUM LOFTS": room("STADIUM LOFTS", {
    name: "Stadium Lofts",
    line: "The lobby at Monroe and Regent, looking at the stadium.",
    words: "It was HotelRED until 2020. Now fifty people get this view every Saturday.",
    size: [18, 22, 5.6],
    wall: 0xa8a4a4,
    dado: 0x3a3840,
    tiles: [0x6a6668, 0x605c60],
    fill(k, w, l, h) {
      k.add(
        [0, 0, 8.4, 6, 1.3, 1.3, red, 0.05],
        [0, 1.3, 8.4, 6.2, 0.1, 1.5, white],
      )
      k.solid(0, 8.4, 6.2, 1.5)
      for (let i = 0; i < 12; i++)
        k.add([
          -6.6 + i * 1.2,
          1.8 + (i % 2) * 1,
          l / 2 - 0.14,
          1,
          0.9,
          0.08,
          [red, 0x8a1f2e, 0xc8c4c4, 0x3a3840][(i * 3) % 4],
          0.12,
        ])
      k.bar("z", -6, -1, 8, 1, 0x3a3840, 0xd8d0c8, red, {
        back: true,
        wall: 1.9,
      })
      for (const z of [-7, -3, 1, 5])
        k.add(
          [w / 2 - 0.12, 0.6, z, 0.16, 4.2, 3.4, 0x2a2830],
          [w / 2 - 0.22, 0.7, z, 0.08, 4, 3.1, 0xa8ccec, 0.8],
          [w / 2 - 0.27, 0.7, z, 0.05, 1.7, 3.1, 0xa86a50, 0.6],
        )
      for (const z of [-4, 2]) {
        k.add(
          [5.6, 0, z, 1.2, 0.6, 3.4, 0x4a4850],
          [6.1, 0.6, z, 0.3, 0.7, 3.4, 0x4a4850],
          [3.4, 0, z, 1.2, 0.5, 1.6, white],
          [1.4, 0, z, 1.1, 0.6, 1.1, red],
          [0.9, 0.6, z, 0.2, 0.7, 1.1, red],
        )
        k.solid(3.6, z, 5.6, 3.5)
      }
      for (const z of [-4, 0, 4]) k.lamp(-4.6, z, red, 3.2, 0.7)
      k.add([3.4, h - 0.2, -1, 7, 0.08, 9, 0xfff0e0, 0.6])
      people(
        k,
        1700,
        [0, 9.8, PI],
        [-7.4, -1, PI / 2],
        [-4.6, -3, -PI / 2, true],
      )
    },
  }),
}
