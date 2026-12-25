import type { Bit } from "./engine"
import { fit, pendant, plant, sheet, table } from "./interiors"

// Six more real rooms, from photos and from what each place says about itself:
// the Geology Museum in Weeks Hall, the Babcock Dairy Store, the Kohl Center, the
// Field House, the Wisconsin Veterans Museum and the Discovery Building.
const { PI, sin, cos, abs, floor, max, round } = Math
const oak = 0x7a4a30,
  maple = 0xd9a86c,
  ink = 0x1a1433,
  steel = 0xb8bccc,
  iron = 0x4a4660,
  glass = 0x9fc4dc,
  red = 0xc5203a,
  white = 0xfff6ec,
  bone = 0xd8bd92,
  bone2 = 0xb8966a,
  lamp = 0xffe2a0,
  leaf = 0x3f8a5c
// The same dice every time.
const dice = (n: number) => {
  const v = sin(n * 127.1 + 11.7) * 43758.5453
  return v - floor(v)
}
const many = (n: number, make: (i: number) => Bit[]) =>
  Array.from({ length: n }, (_, i) => make(i)).flat()
const shades = [0xc5203a, 0xfff1e2, 0x7d1730, 0xd8303f, 0x2a2440, 0xe8e0e8]
const skins = [0xffcfa8, 0xd79a70, 0x9a6244, 0x6b4030, 0xf2bd94]
// One person in a seat, two boxes and some hair.
const fan = (x: number, y: number, z: number, n: number): Bit[] => {
  const stand = dice(n + 0.5) > 0.7 ? 0.5 : 0
  return [
    [x, y, z, 0.62, 0.9 + stand, 0.62, shades[floor(dice(n) * 6)]],
    [x, y + 0.9 + stand, z, 0.5, 0.5, 0.5, skins[floor(dice(n + 3) * 5)]],
    [
      x,
      y + 1.34 + stand,
      z,
      0.54,
      0.18,
      0.54,
      [0x3a2420, 0x1f1a2a, 0xb87a3c, red][floor(dice(n + 5) * 4)],
    ],
  ]
}
// Letters and logos laid in the floor, a square at a time.
const inlay = (
  rows: string[],
  x: number,
  y: number,
  z: number,
  px: number,
  inks: Record<string, number>,
): Bit[] =>
  rows.flatMap((row, j) => {
    const out: Bit[] = []
    for (let i = 0; i < row.length; i++) {
      const ch = row[i]
      if (!inks[ch]) continue
      let n = 1
      while (row[i + n] === ch) n++
      out.push([
        x - (i + n / 2 - row.length / 2) * px,
        y,
        z - (j - rows.length / 2 + 0.5) * px,
        n * px,
        0.03,
        px,
        inks[ch],
      ])
      i += n - 1
    }
    return out
  })
const bigW = [
  "WWWW.WWWW.WWWW",
  ".WW...WW...WW.",
  ".WW...WW...WW.",
  "..WW.WWWW.WW..",
  "..WW.WWWW.WW..",
  "..WWWW..WWWW..",
  "...WW....WW...",
  "...WW....WW...",
]
// A glass case on a dark plinth, with a light in the lid.
const vitrine = (
  x: number,
  z: number,
  w: number,
  d: number,
  things: Bit[],
): Bit[] => [
  [x, 0, z, w, 1.1, d, 0x3a3048],
  [x, 1.1, z, w + 0.1, 0.08, d + 0.1, 0x5a4c68],
  ...[-1, 1].flatMap((a) =>
    [-1, 1].map((b): Bit => [
      x + (a * (w - 0.08)) / 2,
      1.18,
      z + (b * (d - 0.08)) / 2,
      0.08,
      1.5,
      0.08,
      steel,
    ]),
  ),
  [x, 2.68, z, w + 0.06, 0.16, d + 0.06, 0x3a3048],
  [x, 2.62, z, w * 0.7, 0.06, d * 0.5, lamp, 1],
  ...things,
]
// Crystals: a few leaning blocks and a bright tip.
const crystal = (
  x: number,
  y: number,
  z: number,
  s: number,
  rgb: number,
  n: number,
  glow = 0.35,
): Bit[] =>
  many(4, (i) => {
    const a = i * 1.7 + n,
      r = i ? s * 0.4 : 0,
      h = s * (1.3 - i * 0.22)
    return [
      [x + cos(a) * r, y, z + sin(a) * r, s * 0.42, h, s * 0.42, rgb, glow, a],
      [
        x + cos(a) * r,
        y + h,
        z + sin(a) * r,
        s * 0.24,
        s * 0.2,
        s * 0.24,
        0xffffff,
        glow * 0.8,
        a,
      ],
    ]
  })

// ------------------------------------------------ Geology Museum, Weeks Hall
// Facing east. Nine and a half feet at the shoulder, as mounted.
const mastodon = (x: number, z: number): Bit[] => [
  [x, 0, z, 8.4, 0.35, 3.4, 0x4a3a48],
  ...[-1.9, 1.5].flatMap((a, i) =>
    [-0.75, 0.75].flatMap((b): Bit[] => [
      [x + a, 0.35, z + b, 0.7, 0.24, 0.7, bone2],
      [x + a + (i ? 0.1 : -0.1), 0.59, z + b, 0.36, 1.1, 0.36, bone],
      [x + a, 1.6, z + b, 0.5, 0.26, 0.5, bone2],
      [x + a + (i ? -0.1 : 0.1), 1.8, z + b, 0.42, 1.3, 0.42, bone],
      [x + a, 2.9, z + b * 0.8, 0.9, 0.7, 0.3, bone],
    ]),
  ),
  ...many(11, (i) => {
    const a = -2.7 + i * 0.44,
      y = 3.65 + sin((i / 10) * PI) * 0.4 + i * 0.03
    return [
      [x + a, y, z, 0.38, 0.32, 0.4, bone],
      [x + a, y + 0.3, z, 0.12, 0.34 + (i > 6 ? 0.2 : 0), 0.14, bone2],
    ]
  }),
  ...many(9, (i) => {
    const a = -1.5 + i * 0.34,
      deep = 1 + sin((i / 8) * PI) * 0.55
    return [-1, 1].flatMap((s): Bit[] => [
      [x + a, 3.4, z + s * 0.5, 0.13, 0.4, 0.8, bone],
      [x + a, 3.5 - deep, z + s * 0.92, 0.13, deep, 0.14, bone],
      [x + a + 0.05, 3.4 - deep, z + s * 0.66, 0.13, 0.16, 0.56, bone2],
    ])
  }),
  // Skull, jaw, and tusks that sweep out and up.
  [x + 2.5, 3.5, z, 0.7, 0.5, 0.5, bone2],
  [x + 3.3, 3.1, z, 1.2, 1.5, 1.3, bone],
  [x + 3.2, 4.6, z, 0.9, 0.3, 1, bone],
  [x + 3.6, 3.9, z, 0.7, 0.3, 1.34, 0x3a2a30],
  [x + 3.5, 2.6, z, 1.1, 0.34, 0.8, bone2],
  ...[-1, 1].flatMap((s) =>
    many(9, (i) => {
      const t = i / 8
      return [
        [
          x + 3.9 + sin(t * 1.9) * 2,
          2.95 - sin(t * PI * 0.55) * 0.7 + t * t * 1.9,
          z + s * (0.44 + sin(t * PI) * 0.6),
          0.5,
          0.3 - t * 0.12,
          0.28 - t * 0.12,
          0xf6e6c4,
          0.1,
        ],
      ]
    }),
  ),
  ...many(6, (i) => [
    [x - 3 - i * 0.16, 3.4 - i * 0.36, z, 0.18, 0.36, 0.18, bone2],
  ]),
]
// Thirty-three feet from bill to tail, and it was the first one on show here.
const duckbill = (x: number, z: number): Bit[] => [
  [x, 0, z, 13.6, 0.35, 3, 0x4a3a48],
  ...[-0.7, 0.7].flatMap((b): Bit[] => [
    [x + 0.6, 0.35, z + b, 1.2, 0.22, 0.6, bone2],
    [x + 0.9, 0.55, z + b, 0.34, 1.3, 0.34, bone],
    [x + 0.5, 1.8, z + b, 0.44, 0.3, 0.44, bone2],
    [x + 0.8, 2, z + b, 0.44, 1.5, 0.4, bone],
    [x + 1, 3.2, z + b * 0.7, 1.5, 0.5, 0.24, bone],
    [x - 2.5, 0.6, z + b, 0.24, 1.4, 0.24, bone],
    [x - 2.7, 1.9, z + b, 0.28, 1, 0.28, bone2],
    [x - 2.7, 0.35, z + b, 0.6, 0.26, 0.4, bone2],
  ]),
  ...many(26, (i) => {
    const t = i / 25,
      a = -4.2 + t * 11,
      y = t < 0.2 ? 3.9 - t * 3.4 : 3.25 + sin((t - 0.2) * PI * 1.1) * 0.35
    return [
      [x + a, y, z, 0.34, 0.34 - t * 0.12, 0.34 - t * 0.16, bone],
      [
        x + a,
        y + 0.3,
        z,
        0.14,
        t < 0.2 ? 0.16 : 0.5 - t * 0.35,
        0.12,
        i % 2 ? bone : bone2,
      ],
    ]
  }),
  ...many(9, (i) => {
    const a = -2.4 + i * 0.34,
      deep = 0.8 + sin((i / 8) * PI) * 0.6
    return [-1, 1].flatMap((s): Bit[] => [
      [x + a, 3.1, z + s * 0.42, 0.12, 0.24, 0.7, bone],
      [x + a, 3.2 - deep, z + s * 0.76, 0.12, deep, 0.12, bone],
    ])
  }),
  [x - 4.6, 4, z, 1, 0.8, 0.7, bone],
  [x - 5.3, 4, z, 0.8, 0.5, 0.6, bone],
  [x - 5.9, 3.86, z, 0.7, 0.24, 0.84, bone2],
  [x - 5, 3.62, z, 1.2, 0.22, 0.6, bone2],
  [x - 4.6, 4.4, z, 0.3, 0.24, 0.74, 0x3a2a30],
]
export const geology = () =>
  fit({
    id: "geology",
    aside: 5,
    name: "UW Geology Museum",
    door: [-1764.4, 446],
    label: "Go into the Geology Museum",
    out: PI / 2,
    words: "Weeks Hall. Free, and older than anything else on campus by far.",
    w: 28,
    l: 38,
    h: 8,
    wall: 0xc8a888,
    dado: 0x7a5a48,
    tiles: [0xb0a096, 0xa6968c],
    solids: [
      [-7.4, 13.4, 9, 4],
      [5.4, 13.4, 14.2, 3.6],
      [7.6, -11.4, 3.6, 3.6],
      [0, -4.6, 7.4, 1.8],
      [0, 0.4, 7.4, 1.8],
      [-11.4, -9, 2.6, 8],
      [12.2, -1.6, 2.2, 10],
      [-7.7, 3.1, 0.8, 8],
      [-13.4, 3.1, 1, 8],
      [4.6, 7.6, 1.2, 1.2],
      [-3.6, 7.8, 2.4, 1.8],
    ],
    spots: [
      {
        at: [4.6, 6],
        r: 2.4,
        label: "Touch a meteorite",
        act: "say:Iron and nickel, and heavier than it looks. It fell a very long way to be here.",
      },
      {
        at: [7.6, -8.6],
        r: 3,
        label: "Find Madison on the globe",
        act: "say:Six feet across and always turning. Madison is the dot between two lakes you can’t see at this scale.",
      },
      {
        at: [-3.6, 6],
        r: 2.6,
        label: "Dig for bones",
        act: "play:dig",
      },
      {
        at: [9.8, -1.6],
        r: 2.6,
        label: "Turn on the black light",
        act: "say:Under ordinary light they’re gray. Under this one they’re the best thing in the building.",
      },
      {
        at: [-7.4, 10.4],
        r: 3,
        label: "Stand under the tusks",
        act: "say:The Boaz mastodon. Farm kids found the bones in a streambed after a storm in 1897.",
      },
    ],
    folk: [
      {
        at: [3, 9.6],
        face: 0,
        seed: 61,
        name: "A docent",
        say: [
          "The duck-billed one is an Edmontosaurus. It was the first dinosaur ever put on display in Wisconsin.",
          "And the mastodon turned out to be parts of two animals. We only worked that out a century later.",
        ],
      },
      { at: [-4.6, 10.2], face: 0.2, seed: 72, wave: true },
      { at: [2.2, -2], face: PI, seed: 90 },
    ],
    bits: [
      ...mastodon(-7.4, 13.4),
      ...duckbill(5.8, 13.4),
      // Rope in front of both.
      ...many(12, (i) => [
        [-12.6 + i * 2.3, 0, 10.9, 0.14, 1.1, 0.14, 0xd8b04a],
        [-11.5 + i * 2.3, 0.86, 10.9, 2.2, 0.08, 0.06, red],
      ]),
      // The globe, turning so slowly you have to take their word for it.
      [7.6, 0, -11.4, 2.6, 0.5, 2.6, 0x3a3048],
      ...many(11, (i) => {
        const a = ((i + 0.5) / 11 - 0.5) * PI,
          r = cos(a) * 1.75,
          y = 2.5 + sin(a) * 1.75
        return [
          [7.6, y - 0.17, -11.4, r * 1.7, 0.33, r * 1.7, 0x3f7fc8, 0.15, 0.2],
          [7.6, y - 0.17, -11.4, r * 1.7, 0.33, r * 1.7, 0x3570b8, 0.15, 0.98],
          ...many(4, (j): Bit[] => {
            const t = j * 1.6 + i * 0.7
            return dice(i * 5 + j) > 0.42 && r > 0.5
              ? [
                  [
                    7.6 + cos(t) * r * 0.72,
                    y - 0.16,
                    -11.4 + sin(t) * r * 0.72,
                    0.9,
                    0.34,
                    0.7,
                    i < 2 || i > 8 ? 0xf2f6ff : 0x6fae5a,
                    0.15,
                    t,
                  ],
                ]
              : []
          }),
        ]
      }),
      // Two long cases of minerals down the middle.
      ...[-4.6, 0.4].flatMap((z, c) =>
        vitrine(
          0,
          z,
          7,
          1.4,
          many(7, (i) =>
            crystal(
              -2.9 + i * 0.96,
              1.18,
              z,
              0.42 + dice(i + c * 9) * 0.22,
              [
                0x8a5ac8, 0xffcf4a, 0x4a8ae0, 0xf08a3c, 0x6ad0b0, 0xfb829c,
                0xe8f0ff,
              ][(i + c * 3) % 7],
              i + c * 4,
            ),
          ),
        ),
      ),
      // Wall cases: fossils on slabs, each with its own light.
      ...many(5, (i) => {
        const z = -12.4 + i * 1.7
        return [
          [-13, 0, z, 1.4, 1, 1.5, 0x3a3048],
          [-13.4, 1.2, z, 0.3, 2.2, 1.4, 0xb8a894],
          ...many(9, (k): Bit[] => {
            const a = k * 0.75,
              r = 0.1 + k * 0.055
            return [
              [
                -13.2,
                2.25 + sin(a) * r,
                z + cos(a) * r,
                0.14,
                0.16,
                0.16,
                i % 2 ? 0x7a6654 : 0x8f7458,
              ],
            ]
          }),
          [-13, 3.5, z, 0.8, 0.1, 1, lamp, 1],
        ]
      }),
      // The black light case.
      [13.4, 0, -1.6, 1.2, 1, 9.6, ink],
      [13.8, 1, -1.6, 0.3, 3, 9.6, 0x140f2c],
      [13.2, 4, -1.6, 1.6, 0.3, 9.8, ink],
      [12.9, 3.86, -1.6, 0.2, 0.14, 9, 0x8f5cff, 1],
      ...many(16, (i) =>
        crystal(
          13.2 + (i % 2) * 0.2,
          1 + (i % 2) * 1.1,
          -5.9 + (i % 8) * 1.2,
          0.36 + dice(i + 40) * 0.2,
          [0xff3a2e, 0x4aff7a, 0x5a6aff, 0xff7ad0, 0xffa03a][i % 5],
          i,
          1,
        ),
      ),
      // The cave: you can walk through it.
      [-10.6, 4.4, 3.1, 7, 0.5, 8, 0x5a4a48],
      [-7.7, 0, 3.1, 0.8, 4.6, 8, 0x6a5850],
      [-13.4, 0, 3.1, 0.9, 4.6, 8, 0x6a5850],
      ...many(34, (i) => {
        const x = -12.7 + dice(i) * 4.4,
          z = -0.5 + dice(i + 60) * 7.2,
          t = 0.4 + dice(i + 30) * 1.2,
          edge = abs(x + 10.6) > 1.5
        return [
          [x, 4.4 - t, z, 0.26, t, 0.26, 0xc8a888, 0.12],
          [x, 4.1 - t, z, 0.14, 0.3, 0.14, 0xe8d0b0, 0.2],
          ...(edge
            ? ([
                [x, 0, z, 0.4, 0.3 + t * 0.6, 0.4, 0xb8967a, 0.1],
                [x, 0.3 + t * 0.6, z, 0.22, 0.3, 0.22, 0xe8d0b0, 0.2],
              ] as Bit[])
            : []),
        ]
      }),
      [-10.6, 4.2, -0.6, 0.4, 0.14, 0.4, 0xffa860, 1],
      [-10.6, 4.2, 5.4, 0.4, 0.14, 0.4, 0xffa860, 1],
      // The meteorite, on its stand, and a sandbox with something in it.
      [4.6, 0, 7.6, 1, 1.4, 1, 0x3a3048],
      [4.6, 1.4, 7.6, 0.8, 0.5, 0.7, 0x4a4650, 0, 0.4],
      [4.7, 1.84, 7.6, 0.5, 0.22, 0.44, 0x6a6470, 0, 0.9],
      [-3.6, 0, 7.8, 2.4, 0.7, 1.8, oak],
      [-3.6, 0.7, 7.8, 2.1, 0.1, 1.5, 0xd8b07a],
      [-3.9, 0.76, 7.7, 0.7, 0.12, 0.2, white, 0, 0.5],
      [-3.2, 0.76, 8, 0.5, 0.12, 0.2, white, 0, -0.4],
    ],
    pictures: [
      {
        wide: 11,
        high: 2.4,
        at: [-7.4, 6.3, 18.86],
        yaw: PI,
        w: 176,
        h: 38,
        draw: sheet(176, 38, "#3a2a30", [
          ["THE BOAZ MASTODON", 14, 6, 14, "#f6e6c4"],
          ["Found by farm kids, 1897", 14, 24, 9, "#d8b07a"],
        ]),
      },
      {
        wide: 11,
        high: 2.4,
        at: [6, 6.3, 18.86],
        yaw: PI,
        w: 176,
        h: 38,
        draw: sheet(176, 38, "#3a2a30", [
          ["EDMONTOSAURUS", 14, 6, 14, "#f6e6c4"],
          ["Wisconsin’s first dinosaur", 14, 24, 9, "#d8b07a"],
        ]),
      },
    ],
  })

// ------------------------------------------------------- Babcock Dairy Store
const flavors: [string, number][] = [
  ["Orange Custard Choc Chip", 0xffb050],
  ["Badger Blast", 0x7a4a34],
  ["Union Utopia", 0xe8c890],
  ["Blue Moon", 0x6ab8ea],
  ["Mocha Macchiato", 0xa87850],
  ["Strawberry", 0xff9ab0],
  ["Mint Choc Chip", 0x9adcb0],
  ["Cookies & Cream", 0xd8d4dc],
  ["Butter Pecan", 0xe8c078],
  ["Vanilla", 0xfff0cc],
]
export const babcock = () =>
  fit({
    id: "babcock",
    name: "Babcock Dairy Store",
    door: [-2406, -35],
    label: "Go into the Babcock Dairy Store",
    out: PI,
    words: "Milk, cheese and ice cream, all made in this building since 1951.",
    w: 24,
    l: 26,
    h: 6.6,
    wall: 0xf4ecdc,
    dado: maple,
    tiles: [0xf2e6cc, 0xe2707a],
    solids: [
      [0, 9.4, 17, 2.2],
      [11, -1, 1.8, 11],
      [-6.6, -5.6, 3, 3],
      [-6.6, 0.4, 3, 3],
      [-1.4, -3.4, 3, 3],
      [6, -8.6, 2.4, 1.6],
    ],
    spots: [
      {
        at: [2.4, 7.4],
        r: 2.6,
        label: "Work the scoop line",
        act: "play:scoop",
      },
      { at: [-3.4, 7.4], r: 2.6, label: "Get a cone", act: "cone" },
      {
        at: [-10, 1],
        r: 3,
        label: "Watch the dairy plant",
        act: "say:That’s the real plant behind the glass. Today’s milk is tomorrow’s orange custard chocolate chip.",
      },
      {
        at: [9, -1],
        r: 2.6,
        label: "Look at the cheese",
        act: "say:More than ten kinds, and the students make them.",
      },
    ],
    folk: [
      {
        at: [2.4, 11.2],
        face: PI,
        seed: 21,
        name: "Behind the counter",
        say: [
          "The recipe for the mix hasn’t changed since 1951.",
          "If you can’t choose, it’s orange custard chocolate chip. It’s always orange custard chocolate chip.",
        ],
      },
      { at: [-3.4, 11.2], face: PI, seed: 63 },
      { at: [-6.6, -6.95], face: 0, seed: 37, seat: true },
      { at: [-1.4, -4.75], face: 0, seed: 55, seat: true },
    ],
    bits: [
      // Freezers with sloped glass, and twenty tubs in two rows.
      [0, 0, 9.4, 16.4, 1.5, 1.8, white],
      [0, 0.3, 8.46, 16.4, 0.3, 0.06, red],
      [0, 1.5, 9.4, 16.4, 0.1, 1.9, steel],
      ...many(20, (i) => {
        const x = -7.4 + (i % 10) * 1.64,
          z = 9 + floor(i / 10) * 0.8,
          c = flavors[(i * 3) % 10][1]
        return [
          [x, 1.5, z, 1.2, 0.26, 0.66, 0x8a8c9c],
          [x, 1.62, z, 1.04, 0.24, 0.54, c, 0.12],
          [x + 0.2, 1.84, z, 0.4, 0.12, 0.34, c, 0.25],
        ]
      }),
      ...[-8.2, 0, 8.2].map((x): Bit => [x, 1.6, 8.6, 0.1, 1.1, 0.1, steel]),
      [0, 2.66, 8.9, 16.5, 0.06, 0.24, glass, 0.3],
      // Waffle cones in stacks, and the till.
      ...many(5, (i) => [
        [6.4 + (i % 3) * 0.5, 2.74, 9, 0.34, 0.7 + dice(i) * 0.5, 0.34, maple],
      ]),
      [-7.2, 2.74, 9, 0.7, 0.5, 0.5, ink],
      [-7.2, 2.9, 8.72, 0.5, 0.3, 0.04, 0x7affc0, 1],
      // The back wall: maple shelves with pints and half gallons.
      [0, 1.4, 12.6, 16, 0.14, 0.7, maple],
      ...many(22, (i) => [
        [
          -7.4 + i * 0.7,
          1.54,
          12.6,
          0.46,
          0.56 + (i % 3 ? 0 : 0.3),
          0.46,
          flavors[i % 10][1],
        ],
        [-7.4 + i * 0.7, 1.7, 12.36, 0.4, 0.18, 0.04, red],
      ]),
      // Coolers of milk and cheese down the right.
      [11.3, 0, -1, 1.4, 4, 10.6, white],
      ...many(4, (r) => [
        [10.7, 0.5 + r * 0.86, -1, 0.7, 0.08, 10, steel],
        ...many(13, (i): Bit[] => [
          [
            10.7,
            0.58 + r * 0.86,
            -5.6 + i * 0.77,
            0.4,
            r < 2 ? 0.6 : 0.34,
            r < 2 ? 0.34 : 0.56,
            r < 2
              ? i % 3
                ? 0xffffff
                : 0x8a5a3c
              : [0xffcf4a, 0xf08a3c, 0xfff0c0][i % 3],
            0.18,
          ],
          ...(r < 2
            ? ([
                [
                  10.7,
                  1.18 + r * 0.86,
                  -5.6 + i * 0.77,
                  0.2,
                  0.1,
                  0.2,
                  red,
                  0.2,
                ],
              ] as Bit[])
            : []),
        ]),
      ]),
      [10.5, 4, -1, 0.3, 0.12, 10.4, 0xeaf6ff, 1],
      // The window on the plant, with the tanks beyond it.
      [-11.9, 1.1, 1, 0.3, 3.6, 12.4, steel],
      [-11.8, 1.3, 1, 0.2, 3.2, 12, 0x5a7a98, 0.35],
      ...many(4, (i) => [
        [-11.66, 1.3, -3.4 + i * 3, 0.06, 2.2, 1.7, 0xd8dee8, 0.35],
        [-11.64, 3.5, -3.4 + i * 3, 0.06, 0.3, 1.1, 0xf2f6fa, 0.35],
        [-11.6, 1.9, -3.4 + i * 3, 0.06, 0.3, 0.5, red, 0.3],
        [-11.62, 3.9, -2 + i * 3, 0.06, 0.12, 2.8, 0xc0c8d6, 0.35],
      ]),
      ...table(-6.6, -5.6, maple),
      ...table(-6.6, 0.4, maple),
      ...table(-1.4, -3.4, maple),
      ...pendant(-6.6, -5.6, 6.6, red),
      ...pendant(-6.6, 0.4, 6.6, 0x3f7fc8),
      ...pendant(-1.4, -3.4, 6.6, 0xffcf4a),
      // A cow, at three-quarter size, for photographs.
      [6, 0, -8.6, 2.4, 0.14, 1.6, leaf],
      ...[-0.7, 0.7].flatMap((a) =>
        [-0.3, 0.3].map((b): Bit => [
          6 + a,
          0.14,
          -8.6 + b,
          0.24,
          0.9,
          0.24,
          white,
        ]),
      ),
      [6, 1, -8.6, 2, 1, 0.9, white],
      [5.7, 1.3, -8.6, 0.6, 0.72, 0.94, ink],
      [6.6, 1.1, -8.6, 0.4, 0.5, 0.94, ink],
      [7.3, 1.6, -8.6, 0.7, 0.66, 0.6, white],
      [7.6, 1.6, -8.6, 0.24, 0.3, 0.62, 0xffb0b8],
      [7.2, 2.1, -8.6, 0.26, 0.2, 0.9, ink],
      ...plant(-10.6, -11.4),
      ...plant(10.6, 11.4),
    ],
    pictures: [
      {
        wide: 16,
        high: 2.6,
        at: [0, 4.2, 12.86],
        yaw: PI,
        w: 256,
        h: 42,
        draw: sheet(
          256,
          42,
          "#17141f",
          [
            ["BABCOCK", 6, 4, 15, "#ff5a68"],
            ["ICE CREAM", 6, 22, 11, "#fff4e0"],
            ...flavors
              .slice(0, 8)
              .map(([name], i): [string, number, number, number, string] => [
                name,
                76 + (i % 2) * 96,
                4 + floor(i / 2) * 9,
                6,
                "#" + flavors[i][1].toString(16).padStart(6, "0"),
              ]),
          ],
          (c) => {
            c.fillStyle = "#3a3448"
            c.fillRect(70, 3, 1, 36)
          },
        ),
      },
    ],
  })

// --------------------------------------------------------------- Kohl Center
const stands = (
  from: number,
  mid: number,
  long: number,
  rows: number,
  rise: number,
  base: number,
  seat: number,
  salt: number,
  full: number,
): Bit[] =>
  [-1, 1].flatMap((s) =>
    many(rows, (r) => {
      const x = s * (from + r * 1.15),
        y = base + r * rise
      return [
        [x, 0, mid, 1.15, y + 0.4, long, r % 2 ? 0x4a4458 : 0x524c60],
        [x + s * 0.36, y + 0.4, mid, 0.3, 0.5, long, seat],
        ...many(floor(long / 1.5), (i): Bit[] =>
          dice(i * 3.1 + r * 17 + s * 50 + salt) < full
            ? fan(
                x - s * 0.1,
                y + 0.4,
                mid - long / 2 + 0.9 + i * 1.5,
                i + r * 40 + s * 7 + salt,
              )
            : [],
        ),
      ]
    }),
  )
const hoop = (z: number, s: number): Bit[] => [
  [0, 0, z + s * 3.4, 1.6, 1.2, 2.4, red],
  [0, 1.2, z + s * 3, 0.4, 3.4, 0.4, ink],
  [0, 4.3, z + s * 1.7, 0.36, 0.36, 3, ink],
  [0, 3.9, z, 2.7, 1.7, 0.1, 0xa8b8d0, 0.1],
  [0, 3.8, z, 2.8, 0.12, 0.14, red],
  [0, 4.3, z - s * 0.08, 0.9, 0.08, 0.1, red],
  [0, 4.9, z - s * 0.08, 0.9, 0.08, 0.1, red],
  ...[-0.42, 0.42].map((x): Bit => [
    x,
    4.3,
    z - s * 0.08,
    0.08,
    0.66,
    0.1,
    red,
  ]),
  ...many(10, (i) => {
    const a = (i / 10) * PI * 2
    return [
      [
        cos(a) * 0.42,
        4.14,
        z - s * (0.62 + sin(a) * 0.42),
        0.24,
        0.09,
        0.12,
        0xff7a2e,
        0.5,
        a + PI / 2,
      ],
      [
        cos(a) * 0.32,
        3.56,
        z - s * (0.62 + sin(a) * 0.32),
        0.06,
        0.58,
        0.06,
        white,
        0.2,
      ],
    ]
  }),
]
const ring = (
  x: number,
  z: number,
  r: number,
  rgb: number,
  from = 0,
  to = PI * 2,
  n = 28,
): Bit[] =>
  many(n, (i) => {
    const a = from + ((i + 0.5) / n) * (to - from)
    return [
      [
        x + cos(a) * r,
        0.07,
        z + sin(a) * r,
        0.12,
        0.03,
        ((to - from) * r) / n + 0.06,
        rgb,
        0,
        a,
      ],
    ]
  })
export const kohl = () =>
  fit({
    id: "kohl",
    aside: 5,
    name: "The Kohl Center",
    door: [-1030, 515.6],
    label: "Go into the Kohl Center",
    out: PI,
    words: "Section 101, row floor. The ball’s still bouncing.",
    w: 52,
    l: 66,
    h: 24,
    wall: 0x4a3a50,
    dado: 0x7d1730,
    tiles: [0x5a5468, 0x544e62],
    tile: 4,
    dark: true,
    solids: [
      [-19, 3, 14, 52],
      [19, 3, 14, 52],
      [0, 30, 26, 6],
      [0, 27.6, 2, 3.4],
      [0, -21.6, 2, 3.4],
      [-11.6, 3, 1.2, 14],
    ],
    spots: [
      { at: [0, 14], r: 5, label: "Play a game", act: "play:kohl" },
      {
        at: [0, 3],
        r: 3.4,
        label: "Stand on the W",
        act: "say:Seventeen thousand seats, and tonight they’re all looking at your shoes.",
      },
    ],
    folk: [
      {
        at: [-8, 9],
        face: 1,
        seed: 14,
        name: "A manager",
        say: [
          "Shoot all you want. Just don’t run across the W in wet boots.",
          "Hockey nights we take the whole floor up. There’s ice under there.",
        ],
      },
      { at: [6, 20], face: 3.6, seed: 29 },
      { at: [3.4, 21.4], face: 4, seed: 66, wave: true },
    ],
    bits: [
      // Maple, in long boards, inside a red border.
      [0, 0, 3, 24.6, 0.03, 45.4, 0xa81c34],
      ...many(22, (i) => [
        [
          -10.5 + i,
          0.02,
          3,
          1,
          0.035,
          41.6,
          [0xe0b078, 0xd8a66c, 0xe6b980][(i * 7) % 3],
        ],
      ]),
      // Lines: midcourt, lanes, arcs.
      [0, 0.06, 3, 22, 0.03, 0.12, white],
      ...ring(0, 3, 3.9, white),
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 11, 0.06, 3, 0.12, 0.03, 41.6, white],
        [0, 0.06, 3 + s * 20.8, 22, 0.03, 0.12, white],
        [0, 0.055, 3 + s * 17.1, 7, 0.03, 7.4, 0xb8263c],
        [0, 0.065, 3 + s * 13.4, 7, 0.03, 0.12, white],
        ...ring(0, 3 + s * 13.4, 2.6, white),
        ...ring(
          0,
          3 + s * 18.6,
          9.6,
          white,
          s > 0 ? PI * 1.08 : PI * 0.08,
          s > 0 ? PI * 1.92 : PI * 0.92,
          30,
        ),
      ]),
      [0, 0.065, 3, 7.4, 0.03, 0.2, 0xe0b078],
      ...inlay(bigW, 0, 0.09, 3, 0.52, { W: red }),
      ...hoop(25.4, 1),
      ...hoop(-19.4, -1),
      // Benches and the scorer's table.
      [-11.6, 0, 3, 0.9, 1.4, 9, red],
      [-11.1, 0.4, 3, 0.1, 0.7, 8.6, 0xffe6ea, 0.7],
      ...many(8, (i) => [
        [-11.6, 0, -8.5 + i * 0.9 - (i > 3 ? -15.6 : 0), 0.8, 0.8, 0.7, ink],
      ]),
      ...stands(13.2, 3, 50, 7, 0.72, 0.6, 0xb8202e, 1, 0.72),
      // The deck above, with a lit ribbon along its lip.
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 23.4, 9.2, 3, 5.4, 1.2, 56, 0x3f394e],
        [s * 20.6, 9.5, 3, 0.2, 0.7, 56, 0xff3a4c, 1],
        ...many(4, (r): Bit[] => [
          [s * (21.4 + r * 1.2), 10.4, 3, 1.2, r * 1 + 0.3, 56, 0x4a4458],
          ...many(34, (i): Bit[] =>
            dice(i * 5.3 + r * 9 + s * 21) < 0.66
              ? fan(
                  s * (21.4 + r * 1.2),
                  10.7 + r,
                  -23.6 + i * 1.6,
                  i * 2 + r * 60 + s * 3,
                )
              : [],
          ),
        ]),
      ]),
      // The student end.
      ...many(5, (r) => [
        [0, 0, 28.4 + r * 1.1, 25, 0.8 + r * 0.9, 1.1, 0x4a4458],
        ...many(17, (i): Bit[] =>
          dice(i + r * 31) < 0.92
            ? fan(-12 + i * 1.5, 0.8 + r * 0.9, 28.4 + r * 1.1, i * 6 + r)
            : [],
        ),
      ]),
      // The big board in the middle, hung on cables.
      ...[-1, 1].flatMap((a) =>
        [-1, 1].map((b): Bit => [
          a * 2.6,
          17.4,
          3 + b * 2.6,
          0.12,
          6.6,
          0.12,
          iron,
        ]),
      ),
      [0, 13, 3, 7.4, 4.4, 7.4, ink],
      [0, 12.4, 3, 8, 0.6, 8, red],
      [0, 17.4, 3, 7.8, 0.4, 7.8, red],
      // Trusses and rows of white light.
      ...many(8, (i) => [
        [0, 21.6, -28 + i * 8.4, 52, 0.5, 0.5, iron],
        ...many(6, (k): Bit[] => [
          [-20 + k * 8, 21.2, -28 + i * 8.4, 2.4, 0.3, 0.9, 0xf4f8ff, 1],
        ]),
      ]),
    ],
    pictures: [
      ...[PI, 0].map((yaw, i) => ({
        wide: 6.8,
        high: 3.8,
        at: [0, 15.2, 3 + (i ? 3.76 : -3.76)] as [number, number, number],
        yaw,
        w: 136,
        h: 76,
        draw: sheet(
          136,
          76,
          "#0c0a1e",
          [
            ["BADGERS", 10, 8, 14, "#ff5a68"],
            ["VISITORS", 78, 11, 10, "#c8c0e0"],
            ["68", 18, 28, 26, "#ffd04a"],
            ["67", 84, 28, 26, "#ffd04a"],
            ["2ND HALF  0:00", 28, 60, 10, "#7addd6"],
          ],
          (c) => {
            c.fillStyle = "#c5203a"
            c.fillRect(0, 0, 136, 3)
            c.fillRect(0, 73, 136, 3)
            c.fillRect(67, 8, 1, 44)
          },
        ),
      })),
      ...(
        [
          ["NCAA", "CHAMPIONS", "1941"],
          ["FINAL FOUR", "2000", "MEN"],
          ["FINAL FOUR", "2014 2015", "MEN"],
        ] as const
      ).map(([a, b, d], i) => ({
        wide: 5.4,
        high: 3.6,
        at: [-8 + i * 8, 15.4, 32.8] as [number, number, number],
        yaw: PI,
        w: 90,
        h: 60,
        draw: sheet(90, 60, i ? "#fff6ec" : "#c5203a", [
          [a, 45 - a.length * 3.6, 8, 12, i ? "#c5203a" : "#fff6ec"],
          [b, 45 - b.length * 3.6, 25, 12, i ? "#241c3a" : "#fff6ec"],
          [d, 45 - d.length * 3.6, 42, 12, i ? "#c5203a" : "#ffd04a"],
        ]),
      })),
    ],
  })

// ------------------------------------------------------------ The Field House
export const field = () =>
  fit({
    id: "field-house",
    name: "The Field House",
    door: [-2289.4, 672],
    label: "Go into the Field House",
    out: PI / 2,
    words: "Open since 1930, and everybody calls it the Barn.",
    w: 46,
    l: 54,
    h: 19,
    wall: 0xa8745a,
    dado: 0x7a4a3c,
    tiles: [0x7a6a64, 0x72625e],
    tile: 4,
    dark: true,
    solids: [
      [-16.4, 3, 13, 42],
      [16.4, 3, 13, 42],
      [0, 3, 17, 1],
      [0, 24.6, 20, 5],
    ],
    spots: [
      { at: [0, -3], r: 4.6, label: "Play volleyball", act: "play:barn" },
      {
        at: [0, 13],
        r: 4,
        label: "Listen to the room",
        act: "say:Steel, brick and a balcony on both sides. Seven thousand people sound like twenty in here.",
      },
    ],
    folk: [
      {
        at: [-6, -7],
        face: 0.7,
        seed: 19,
        name: "The libero",
        say: [
          "Everything’s playable. Everything.",
          "They built it for basketball in 1930. We’ve had it to ourselves since the Kohl Center opened.",
        ],
      },
      { at: [4.4, 9], face: PI, seed: 47 },
      { at: [-3.4, 11], face: PI, seed: 83, wave: true },
    ],
    bits: [
      // The court, nine metres by eighteen, with a red apron.
      [0, 0, 3, 19.4, 0.03, 33, 0xb8263c],
      [0, 0.02, 3, 13, 0.04, 26, 0xe0a468],
      ...many(13, (i) => [[-6 + i, 0.03, 3, 0.06, 0.035, 26, 0xc88c54] as Bit]),
      ...[-6.5, 6.5].map((x): Bit => [x, 0.05, 3, 0.14, 0.03, 26, white]),
      ...[-13, -4.3, 0, 4.3, 13].map((z): Bit => [
        0,
        0.05,
        3 + z,
        13,
        0.03,
        0.14,
        white,
      ]),
      ...inlay(bigW, 0, 0.07, -5.6, 0.32, { W: red }),
      // Net, tape, antennae, posts in padding, and the stand to call it from.
      ...[-7.6, 7.6].flatMap((x): Bit[] => [
        [x, 0, 3, 0.7, 2.2, 0.7, red],
        [x, 2.2, 3, 0.2, 0.8, 0.2, steel],
      ]),
      [0, 2.7, 3, 15.2, 0.12, 0.08, white, 0.2],
      [0, 1.4, 3, 15.2, 0.08, 0.06, white, 0.2],
      ...many(37, (i) => [[-7.2 + i * 0.4, 1.4, 3, 0.04, 1.3, 0.03, 0xd8d4e0]]),
      ...many(4, (i) => [
        [0, 1.68 + i * 0.27, 3, 15, 0.03, 0.03, 0xd8d4e0] as Bit,
      ]),
      ...[-6.5, 6.5].flatMap((x) =>
        many(6, (i) => [
          [x, 1.5 + i * 0.36, 3, 0.07, 0.36, 0.07, i % 2 ? red : white, 0.3],
        ]),
      ),
      [8.7, 0, 3, 0.9, 2.4, 0.9, iron],
      [8.7, 2.4, 3, 1.1, 0.12, 1.1, red],
      ...many(3, (i) => [
        [
          -9.4,
          0.6 + (i % 2) * 0.44,
          -9 + i * 0.5,
          0.44,
          0.44,
          0.44,
          [white, 0xffcf4a, 0x3f7fc8][i],
          0.15,
          i,
        ] as Bit,
      ]),
      [-9.4, 0, -8.5, 1, 0.6, 1.8, iron],
      // Bleachers below, the 1930s balcony above on steel posts.
      ...stands(10.6, 3, 40, 6, 0.8, 0.5, 0xb8202e, 9, 0.8),
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 20.4, 7.4, 3, 5.4, 0.7, 48, 0x5a4a52],
        [s * 17.7, 7.6, 3, 0.2, 1.3, 48, 0x8a2434],
        [s * 17.6, 8.7, 3, 0.24, 0.2, 48, 0xf2ddc0, 0.2],
        ...many(7, (i): Bit[] => [
          [s * 17.9, 0, -19 + i * 7.3, 0.4, 7.4, 0.4, 0x8a5a48],
        ]),
        ...many(3, (r): Bit[] => [
          [s * (18.6 + r * 1.2), 8.1, 3, 1.2, 0.2 + r * 0.9, 48, 0x6a5258],
          ...many(30, (i): Bit[] =>
            dice(i * 4.7 + r * 13 + s * 33) < 0.7
              ? fan(
                  s * (18.6 + r * 1.2),
                  8.3 + r * 0.9,
                  -20 + i * 1.6,
                  i * 3 + r * 50 + s * 5,
                )
              : [],
          ),
        ]),
      ]),
      ...many(4, (r) => [
        [0, 0, 22.6 + r * 1.1, 19, 0.7 + r * 0.8, 1.1, 0x5a4a52],
        ...many(12, (i): Bit[] =>
          dice(i + r * 23 + 5) < 0.85
            ? fan(-8.6 + i * 1.55, 0.7 + r * 0.8, 22.6 + r * 1.1, i * 7 + r)
            : [],
        ),
      ]),
      // Riveted trusses, in steps, under a pitched roof.
      ...many(7, (i) => {
        const z = -22 + i * 7.6
        return [
          [0, 13.6, z, 46, 0.4, 0.4, 0x8a4a3c],
          ...many(12, (k): Bit[] => {
            const x = -20.9 + k * 3.8,
              y = 14 + (1 - abs(x) / 23) * 3.8
            return [
              [x, y, z, 3.9, 0.4, 0.4, 0x9a5444],
              [x, 14, z, 0.24, y - 14, 0.24, 0x8a4a3c],
            ]
          }),
          ...[-11, 0, 11].flatMap((x): Bit[] => [
            [x, 12.5, z, 0.08, 1.1, 0.08, ink],
            [x, 12.1, z, 1.5, 0.5, 1.5, iron],
            [x, 12, z, 1.1, 0.12, 1.1, 0xfff2d0, 1],
          ]),
        ]
      }),
      // Tall arched windows at the far end.
      ...many(5, (i) => {
        const x = -12 + i * 6
        return [
          [x, 6.4, 26.7, 3.2, 6, 0.2, 0xffd9a0, 0.8],
          [x, 12.4, 26.7, 2.3, 0.7, 0.2, 0xffd9a0, 0.8],
          [x, 6.4, 26.6, 0.16, 6.6, 0.2, 0x6a3a34],
          ...[8, 9.6, 11.2].map((y): Bit => [
            x,
            y,
            26.6,
            3.2,
            0.14,
            0.2,
            0x6a3a34,
          ]),
        ]
      }),
    ],
    pictures: [
      {
        wide: 12,
        high: 2.4,
        at: [0, 5.1, 26.55],
        yaw: PI,
        w: 200,
        h: 40,
        draw: sheet(200, 40, "#c5203a", [
          ["NATIONAL CHAMPIONS", 16, 5, 15, "#fff6ec"],
          ["VOLLEYBALL 2021", 42, 23, 13, "#ffd04a"],
        ]),
      },
    ],
  })

// ------------------------------------------------ Wisconsin Veterans Museum
const camel = (x: number, y: number, z: number): Bit[] => [
  // Pointing at the door, a little nose-down.
  [x, y, z, 0.9, 0.9, 4.6, 0x7a6a44],
  [x, y + 0.1, z + 2.7, 0.6, 0.6, 1.4, 0x86754c],
  [x, y - 0.1, z - 2.6, 1.2, 1.2, 0.7, 0xb8bccc],
  [x, y + 0.4, z - 3.05, 0.24, 0.24, 0.3, ink],
  [x, y + 0.42, z - 3.16, 3, 0.2, 0.08, oak, 0, 0],
  [x, y - 0.3, z - 1.2, 9, 0.14, 1.7, 0x86754c],
  [x, y + 1.9, z - 1.5, 9, 0.14, 1.7, 0x86754c],
  ...[-3.8, -1.6, 1.6, 3.8].flatMap((a): Bit[] => [
    [x + a, y - 0.2, z - 0.7, 0.1, 2.1, 0.1, 0xc8a878],
    [x + a, y - 0.2, z - 1.9, 0.1, 2.1, 0.1, 0xc8a878],
  ]),
  ...[-3.6, 3.6].flatMap((a): Bit[] => [
    [x + a, y - 0.32, z - 1.2, 1.3, 0.05, 1.3, 0x3f5fa8],
    [x + a, y - 0.35, z - 1.2, 0.9, 0.05, 0.9, white],
    [x + a, y - 0.38, z - 1.2, 0.44, 0.05, 0.44, red],
  ]),
  [x, y + 0.5, z + 3.2, 3, 0.1, 0.9, 0x86754c],
  [x, y + 0.5, z + 3.3, 0.1, 1.2, 0.9, 0x3f5fa8],
  [x, y + 0.5, z + 3.6, 0.12, 1.2, 0.3, red],
  ...[-0.8, 0.8].map((a): Bit => [
    x + a,
    y - 1.3,
    z - 1.7,
    0.16,
    0.9,
    0.9,
    ink,
  ]),
]
const mustang = (x: number, y: number, z: number): Bit[] => [
  [x, y, z, 1, 1.1, 6.4, 0xc8ccd8],
  [x, y + 0.1, z - 3.6, 0.8, 0.8, 1, 0x3a5a8a],
  [x, y + 0.3, z - 4.2, 0.4, 0.4, 0.3, 0xffcf4a],
  [x, y + 0.42, z - 4.3, 3.4, 0.24, 0.1, ink],
  [x, y + 1.1, z + 0.1, 0.7, 0.5, 1.8, glass, 0.35],
  [x, y - 0.3, z + 0.8, 0.7, 0.4, 1.6, 0xa8acba],
  [x, y + 0.1, z - 0.3, 10, 0.16, 1.9, 0xc8ccd8],
  ...[-3.4, 3.4].flatMap((a): Bit[] => [
    [x + a, y + 0.05, z - 0.3, 1.2, 0.05, 1.2, 0x2f4a80],
    [x + a, y + 0.02, z - 0.3, 0.7, 0.05, 0.7, white],
  ]),
  ...[-1.6, -1.2, 1.2, 1.6].map((a): Bit => [
    x + a,
    y + 0.04,
    z - 0.3,
    0.3,
    0.2,
    1.95,
    ink,
  ]),
  [x, y + 0.5, z + 3, 3.4, 0.12, 0.9, 0xc8ccd8],
  [x, y + 0.6, z + 3, 0.12, 1.5, 1, 0xc8ccd8],
]
const huey = (x: number, y: number, z: number): Bit[] => [
  [x, y, z, 2.2, 1.9, 3.8, 0x4a5a3c],
  [x, y + 0.1, z - 2.2, 1.9, 1.2, 0.8, 0x4a5a3c],
  [x, y + 0.8, z - 2.1, 1.8, 0.9, 0.7, glass, 0.35],
  [x, y + 0.3, z + 0.2, 2.24, 1.2, 1.5, 0x2a3028],
  [x, y + 1.9, z + 0.4, 1.2, 0.6, 2.2, 0x55664a],
  [x, y + 1, z + 4, 0.7, 0.7, 4.6, 0x4a5a3c],
  [x, y + 1.2, z + 6.2, 0.24, 1.7, 0.8, 0x4a5a3c],
  [x + 0.3, y + 2.3, z + 6.3, 0.08, 1.6, 0.16, ink, 0, 0],
  [x, y + 2.5, z + 0.3, 0.2, 0.5, 0.2, ink],
  [x, y + 3, z + 0.3, 11, 0.08, 0.4, ink, 0, 0.5],
  ...[-1, 1].flatMap((a): Bit[] => [
    [x + a, y - 0.7, z, 0.14, 0.14, 4.4, ink],
    [x + a, y - 0.6, z - 0.9, 0.12, 0.7, 0.12, ink],
    [x + a, y - 0.6, z + 0.9, 0.12, 0.7, 0.12, ink],
  ]),
]
export const veterans = () =>
  fit({
    id: "veterans",
    aside: -4,
    name: "Wisconsin Veterans Museum",
    door: [-164.6, -30.6],
    label: "Go into the Veterans Museum",
    out: PI / 4,
    words: "Founded in 1901 by veterans of the Civil War. Admission is free.",
    w: 28,
    l: 42,
    h: 11.5,
    wall: 0x8a7f98,
    dado: 0x565070,
    tiles: [0x968ca0, 0x8c8296],
    dark: true,
    solids: [
      [-12, -8, 3, 14],
      [12, -8, 3, 14],
      [-12, 10, 3, 12],
      [12, 10, 3, 12],
      [0, 2, 3, 3],
      [0, -9, 4.6, 1.8],
      [5, 17, 3, 3],
    ],
    spots: [
      {
        at: [0, 4.6],
        r: 2.8,
        label: "Look through the periscope",
        act: "say:It goes up through the roof. Turn it slowly and the Capitol fills the whole glass.",
      },
      {
        at: [-9, -8],
        r: 3.4,
        label: "Read about the flags",
        act: "say:Regimental colors that Wisconsin soldiers carried in the Civil War, kept in the dark so the silk lasts.",
      },
      {
        at: [5, 14],
        r: 3,
        label: "Read a letter home",
        act: "say:A case of letters, all from different wars. Most of them ask about the weather, and the farm.",
      },
    ],
    folk: [
      {
        at: [3, -6],
        face: PI,
        seed: 88,
        name: "A volunteer",
        say: [
          "The biplane is a Sopwith Camel, the silver one’s a Mustang, and the helicopter flew in Vietnam.",
          "Take your time. Most people come in for ten minutes and stay an hour.",
        ],
      },
      { at: [-8.6, 9], face: -PI / 2, seed: 12 },
    ],
    bits: [
      ...camel(-4, 6.2, -7),
      ...mustang(5, 6.6, 3),
      ...huey(-5.4, 5.6, 11),
      // Wires up to the ceiling.
      ...(
        [
          [-6.6, 8.2, -8.4],
          [-1.4, 8.2, -8.4],
          [2.4, 7, 2.6],
          [7.6, 7, 2.6],
          [-5.4, 8.6, 11.3],
        ] as const
      ).map(([x, y, z]): Bit => [x, y, z, 0.05, 11.5 - y, 0.05, 0x9a9cb0]),
      // Bays down both walls: flags, uniforms, helmets, photographs.
      ...[-1, 1].flatMap((s) =>
        many(6, (i) => {
          const z = -13 + i * 5.2,
            x = s * 12.9
          return [
            [x, 0, z, 1.6, 0.9, 4.4, 0x3a3450],
            [x + s * 0.7, 0.9, z, 0.3, 4, 4.4, [0x9a8a94, 0x808ca0][i % 2]],
            [x - s * 0.3, 5, z, 1.4, 0.24, 4.6, 0x2a2440],
            [x - s * 0.4, 4.9, z, 0.5, 0.1, 3, lamp, 1],
            ...(i < 3
              ? [
                  // A flag on its staff.
                  [x, 0.9, z - 1.3, 0.1, 3.6, 0.1, 0xc8a050] as Bit,
                  ...many(5, (r): Bit[] => [
                    [
                      x,
                      2.4 + r * 0.38,
                      z - 0.2,
                      0.08,
                      0.38,
                      2.1,
                      s > 0 ? (r % 2 ? 0xe8dcc8 : 0x9a2f3c) : 0x2f4470,
                    ],
                  ]),
                  [
                    x,
                    3.3,
                    z - 0.8 + (s < 0 ? 0.6 : 0),
                    0.12,
                    1,
                    0.9,
                    s > 0 ? 0x2f4470 : 0xd8b04a,
                  ] as Bit,
                ]
              : [
                  // A uniform on a stand, and a helmet beside it.
                  [x, 0.9, z - 1, 0.5, 1.2, 0.6, 0x55583c] as Bit,
                  [
                    x,
                    2.1,
                    z - 1,
                    0.6,
                    1.1,
                    0.9,
                    [0x55583c, 0x3a4668, 0x6a6448][i % 3],
                  ] as Bit,
                  [
                    x,
                    2.2,
                    z - 1.6,
                    0.3,
                    0.9,
                    0.26,
                    [0x55583c, 0x3a4668, 0x6a6448][i % 3],
                  ] as Bit,
                  [
                    x,
                    2.2,
                    z - 0.4,
                    0.3,
                    0.9,
                    0.26,
                    [0x55583c, 0x3a4668, 0x6a6448][i % 3],
                  ] as Bit,
                  [x, 0.9, z + 1, 0.7, 0.8, 0.8, 0x2a2440] as Bit,
                  [x, 1.7, z + 1, 0.6, 0.36, 0.7, 0x4a5238] as Bit,
                  [x + s * 0.5, 2.8, z + 1, 0.1, 1.1, 1.4, 0xe8dcc8] as Bit,
                  [x + s * 0.44, 2.95, z + 1, 0.1, 0.8, 1.1, 0x7a7068] as Bit,
                ]),
          ]
        }),
      ),
      // The desk, and the periscope running up through the ceiling.
      [0, 0, -9, 4.4, 1.6, 1.6, 0x5a4a3c],
      [0, 1.6, -9, 4.6, 0.14, 1.8, maple],
      [0, 0, 2, 2.2, 0.3, 2.2, iron],
      [0, 0.3, 2, 0.6, 11.2, 0.6, steel],
      [0, 1.8, 2, 0.9, 1, 0.9, iron],
      [0, 2.1, 2.5, 0.5, 0.3, 0.3, ink],
      ...[-0.8, 0.8].map((x): Bit => [x, 1.9, 2, 0.8, 0.16, 0.16, 0xd8b04a]),
      ...vitrine(5, 17, 2.6, 2.4, [
        ...many(6, (i) => [
          [
            4.3 + (i % 3) * 0.7,
            1.2,
            16.4 + floor(i / 3) * 1,
            0.5,
            0.04,
            0.7,
            i % 2 ? 0xf2e6cc : 0xe8d8b8,
            0.1,
            dice(i) * 0.5,
          ] as Bit,
        ]),
      ]),
      ...many(10, (i) => [
        [
          i % 2 ? 7 : -7,
          11.2,
          -17 + floor(i / 2) * 8,
          0.8,
          0.16,
          0.8,
          0xfff2d8,
          1,
        ],
      ]),
    ],
    pictures: [
      {
        wide: 14,
        high: 3,
        at: [0, 7.6, 20.86],
        yaw: PI,
        w: 224,
        h: 48,
        draw: sheet(224, 48, "#2a2440", [
          ["WISCONSIN VETERANS", 16, 8, 17, "#f2ddb0"],
          ["1861 to today", 16, 30, 11, "#c8b8d8"],
        ]),
      },
    ],
  })

// ------------------------------------------------------ The Discovery Building
const frond = (
  x: number,
  y: number,
  z: number,
  long: number,
  n: number,
  rgb: number,
  arms = 7,
): Bit[] =>
  many(arms, (i) => {
    const a = (i / arms) * PI * 2 + n
    return many(3, (k) => [
      [
        x + cos(a) * long * (0.2 + k * 0.32),
        y + (k === 1 ? 0.2 : k ? -0.05 : 0.08),
        z + sin(a) * long * (0.2 + k * 0.32),
        long * 0.36,
        0.1,
        0.34 - k * 0.07,
        k % 2 ? rgb : rgb + 0x0a1408,
        0.05,
        a,
      ],
    ])
  })
const ginkgo = (x: number, z: number, tall: number, n: number): Bit[] => [
  [x, 0.5, z, 0.44, tall * 0.7, 0.44, 0x6a5444],
  ...many(16, (i) => {
    const a = i * 2.4 + n,
      h = 0.45 + (i / 16) * 0.55,
      r = (1 - abs(h - 0.68) * 1.5) * tall * 0.26
    return [
      [
        x + cos(a) * r,
        tall * h,
        z + sin(a) * r,
        1.3,
        0.8,
        1.2,
        [0x8ac05a, 0xa8d06a, 0x6faa4c][i % 3],
        0.06,
        a,
      ],
    ]
  }),
]
export const discovery = () =>
  fit({
    id: "discovery",
    name: "The Discovery Building",
    door: [-1946, 162.4],
    label: "Go into the Discovery Building",
    out: PI,
    words: "The Town Center: science upstairs, a prehistoric garden down here.",
    w: 38,
    l: 40,
    h: 15,
    wall: 0xe6dccb,
    dado: 0xa8653f,
    tiles: [0xd6ccc0, 0xcec4b8],
    solids: [
      [13, 4, 11, 27],
      [-17.6, 0, 1.6, 14],
      [-9, 14, 9, 2.4],
      [-8, -7, 3, 3],
      [-8, 1, 3, 3],
      [-1.4, -4, 3, 3],
      [1.4, 6.6, 3, 3],
    ],
    spots: [
      {
        at: [-15, 0],
        r: 3,
        label: "Put a hand on the water wall",
        act: "say:The water splits around your fingers and joins up again underneath.",
      },
      {
        at: [2.6, 12],
        r: 3,
        label: "Find a fossil in the floor",
        act: "say:There’s one set into the tile right here. People walk over it all day with coffee.",
      },
      {
        at: [6, -4],
        r: 3,
        label: "Smell the garden",
        act: "say:Ferns, cycads and ginkgoes. Nothing in this bed would have surprised a dinosaur.",
      },
      { at: [-9, 11.6], r: 2.8, label: "Order a coffee", act: "coffee" },
    ],
    folk: [
      {
        at: [-9, 15.8],
        face: PI,
        seed: 31,
        name: "The barista",
        say: [
          "Half the building runs on the garden. The other half runs on this machine.",
        ],
      },
      { at: [-8, -8.35], face: 0, seed: 50, seat: true },
      { at: [-1.4, -5.35], face: 0, seed: 71, seat: true },
      {
        at: [4.6, 1],
        face: PI / 2,
        seed: 94,
        name: "A grad student",
        say: [
          "I come down here when an experiment fails. I know every fern by name.",
        ],
      },
    ],
    bits: [
      // The garden bed: soil in a stone kerb, water through the middle.
      [13, 0, 4, 11, 0.5, 27, 0x9a8878],
      [13, 0.5, 4, 10.4, 0.06, 26.4, 0x4a3a34],
      [12.6, 0.54, 4, 2, 0.06, 25, 0x5ab0c8, 0.4],
      [13.4, 0.55, -3, 2.6, 0.06, 4, 0x6ac0d4, 0.4],
      ...many(26, (i) => {
        const x = dice(i * 3) < 0.5 ? 8.6 + dice(i) * 2.6 : 14.6 + dice(i) * 3,
          z = -8.6 + dice(i + 77) * 25
        return i % 4 === 3
          ? [
              // Cycads: a fat trunk with a crown.
              [x, 0.5, z, 0.7, 1.2, 0.7, 0x5a4638],
              ...frond(x, 1.8, z, 1.5, i, 0x2f7a4a, 8),
            ]
          : frond(
              x,
              0.7 + dice(i + 9) * 0.5,
              z,
              1 + dice(i + 5) * 0.5,
              i,
              [0x4f9e58, 0x3f8a50, 0x6ab05a][i % 3],
              6,
            )
      }),
      ...ginkgo(9.4, -4, 9.6, 1),
      ...ginkgo(16.4, 3, 11.4, 2),
      ...ginkgo(9.8, 9.4, 10.4, 5),
      ...many(14, (i) => [
        [
          12.6 + (dice(i) - 0.5) * 3,
          0.56,
          -7 + i * 1.7,
          0.7 + dice(i + 4) * 0.5,
          0.3 + dice(i + 8) * 0.3,
          0.6,
          0x8a8078,
          0,
          i,
        ],
      ]),
      // The water wall.
      [-18.4, 0, 0, 1, 9, 13.4, 0x4a5a68],
      ...many(26, (i) => [
        [
          -17.86,
          0.5 + dice(i) * 1.6,
          -6.3 + i * 0.5,
          0.08,
          6.4 + dice(i + 3) * 1.6,
          0.24,
          i % 3 ? 0x8ad0e4 : 0xd8f4fa,
          0.45,
        ],
      ]),
      [-17.6, 0, 0, 1.4, 0.5, 13.4, 0x6a7a88],
      [-17.6, 0.5, 0, 1.2, 0.05, 13, 0x7accd8, 0.5],
      // Fossils set in the floor.
      ...many(4, (f) => {
        const x = [2.6, -3.6, -11.6, 3.4][f],
          z = [12, 9.4, -12, -11][f]
        return [
          [x, 0, z, 1.9, 0.02, 1.9, 0x8a7a6c],
          ...many(14, (k): Bit[] => {
            const a = k * 0.62,
              r = 0.12 + k * 0.05
            return [
              [
                x + cos(a) * r,
                0.02,
                z + sin(a) * r,
                0.2,
                0.02,
                0.2,
                0xe8d8bc,
                0.05,
                a,
              ],
            ]
          }),
        ]
      }),
      // Balconies up the far wall, glass and a warm soffit.
      ...[4.6, 8.4, 12.2].flatMap((y): Bit[] => [
        [-5, y, 18.6, 27, 0.5, 2.8, 0xf2e8d8],
        [-5, y + 0.5, 17.3, 27, 1.1, 0.1, glass, 0.2],
        [-5, y - 0.1, 18.6, 26, 0.1, 1.6, 0xffdca0, 0.8],
        ...many(5, (i): Bit[] => [
          [-16 + i * 5.6, y + 0.5, 19.7, 3.4, 2.6, 0.2, 0xffe6b8, 0.55],
        ]),
      ]),
      // The coffee bar.
      [-9, 0, 14, 9, 1.6, 1.8, 0xa8653f],
      [-9, 1.6, 14, 9.3, 0.16, 2.1, white],
      [-6.4, 1.76, 14.2, 1.7, 1.1, 1, steel],
      [-6.4, 2, 13.66, 1.2, 0.3, 0.1, red, 0.4],
      ...many(5, (i) => [
        [-12.6 + i * 0.5, 1.76, 14, 0.34, 0.44, 0.34, white] as Bit,
      ]),
      [-9.6, 1.76, 14, 1.6, 0.8, 0.9, glass, 0.3],
      ...table(-8, -7, white),
      ...table(-8, 1, white),
      ...table(-1.4, -4, white),
      ...table(1.4, 6.6, white),
      // Long lamps, hung at different heights.
      ...many(9, (i) => [
        [
          -13 + (i % 3) * 7,
          8 + (i % 4) * 0.9,
          -10 + floor(i / 3) * 9,
          0.3,
          2.2,
          0.3,
          0xfff0cc,
          1,
        ],
        [
          -13 + (i % 3) * 7,
          10.2 + (i % 4) * 0.9,
          -10 + floor(i / 3) * 9,
          0.05,
          max(0.2, 4.6 - (i % 4) * 0.9),
          0.05,
          iron,
        ],
      ]),
    ],
    pictures: [
      {
        wide: 11,
        high: 2.4,
        at: [-9, 3.1, 19.84],
        yaw: PI,
        w: 176,
        h: 38,
        draw: sheet(
          176,
          38,
          "#22303a",
          [["EXPLORE  ENGAGE  DISCOVER", 10, 13, 11, "#f2f6e8"]],
          (c) => {
            for (let i = 0; i < 40; i++) {
              c.fillStyle = ["#7addd6", "#ffd04a", "#fb829c"][i % 3]
              c.fillRect(
                round(dice(i) * 172),
                round(dice(i + 50) * 9) + (i % 2 ? 28 : 0),
                2,
                2,
              )
            }
          },
        ),
      },
    ],
  })
// --------------------------------------------------------------- Monona Terrace
// The long lobby behind the arches: aqua glass from the floor up, columns that
// open like flowers, and a carpet out of one of Wright's own drawings.
export const commons = () =>
  fit({
    id: "commons",
    name: "Monona Terrace",
    door: [284, 338.5],
    label: "Go into Monona Terrace",
    out: -PI * 0.75,
    words: "Drawn in 1938. Finished in 1997. The view was worth waiting for.",
    w: 46,
    l: 26,
    h: 11,
    wall: 0xd9a08c,
    dado: 0xc48a78,
    tiles: [0x9a3f4a, 0x8c3844],
    tile: 2,
    solids: [
      ...[-18, -9, 0, 9, 18].map((x): [number, number, number, number] => [
        x,
        2,
        1.4,
        1.4,
      ]),
      [0, -7.6, 9, 2],
      [-16, -8, 5, 3],
      [16, -8, 5, 3],
    ],
    spots: [
      {
        at: [0, 9.6],
        r: 4,
        label: "Look at the lake",
        act: "say:Lake Monona. On a clear morning you can see all the way to where the sun comes from.",
      },
      {
        at: [-16, -5.4],
        r: 2.6,
        label: "Read about Wright",
        act: "say:He drew it eight different ways over twenty-one years, and signed the last one seven weeks before he died.",
      },
      {
        at: [16, -5.4],
        r: 2.6,
        label: "Read about Otis Redding",
        act: "say:His plane went down in this lake on December 10, 1967. There’s a bench for him up in the garden.",
      },
    ],
    folk: [
      {
        at: [0, -9.2],
        face: 0,
        seed: 73,
        name: "The front desk",
        say: [
          "The garden’s on the roof. Take the bridge from the end of the boulevard and you’ll walk straight out onto it.",
          "There’s yoga up top in summer. Bring a mat. It’s windy.",
        ],
      },
      { at: [-11, 8], face: 0, seed: 31 },
      { at: [7, 7.4], face: 0.4, seed: 58, wave: true },
      { at: [12.4, 5], face: 3, seed: 90 },
    ],
    bits: [
      // The window wall: seven arches, with the lake and the sky behind them.
      [0, 0, 12.7, 46, 11, 0.2, 0xe9dcc6, 0.2],
      ...many(7, (i): Bit[] => {
        const x = -19.7 + i * 6.57
        return [
          ...many(12, (j): Bit[] => {
            const u = -2.75 + j * 0.5,
              h = 8.4 * Math.sqrt(max(0, 1 - (u / 3.1) ** 2)) + 0.6
            return [
              [
                x + u,
                0.3,
                12.55,
                0.5,
                2.5,
                0.1,
                j % 3 ? 0x2f7fb0 : 0x3a8cbc,
                0.9,
              ],
              [
                x + u,
                2.8,
                12.55,
                0.5,
                max(0.1, h - 2.8),
                0.1,
                h > 6 ? 0x9fdcec : 0x86cfe4,
                1,
              ],
            ]
          }),
          ...[-2, -1, 0, 1, 2].map((u): Bit => [
            x + u,
            0.3,
            12.42,
            0.08,
            8.4 * Math.sqrt(max(0, 1 - (u / 3.1) ** 2)) + 0.3,
            0.08,
            0xf2fbf8,
            0.5,
          ]),
          [x, 2.8, 12.42, 5.8, 0.1, 0.08, 0xf2fbf8, 0.5],
          [x, 5.8, 12.42, 4.6, 0.1, 0.08, 0xf2fbf8, 0.5],
          // A sail, here and there.
          ...(i % 2
            ? ([
                [x - 1, 2.5, 12.48, 0.5, 0.12, 0.04, 0xfff6ec, 0.9],
                [x - 1, 2.6, 12.48, 0.34, 0.7, 0.04, 0xfff6ec, 0.9],
              ] as Bit[])
            : []),
        ]
      }),
      // Columns that open out at the top.
      ...[-18, -9, 0, 9, 18].flatMap((x): Bit[] => [
        [x, 0, 2, 0.9, 7.4, 0.9, 0xf2e6cf],
        [x, 7.2, 2, 1.5, 0.8, 1.5, 0xf2e6cf],
        [x, 8, 2, 2.5, 0.8, 2.5, 0xf7eedb],
        [x, 8.8, 2, 4, 0.7, 4, 0xf7eedb],
        [x, 9.5, 2, 6, 0.5, 6, 0xfff6e8, 0.2],
        [x, 7.05, 2, 1.7, 0.14, 1.7, 0xffe2a0, 1],
      ]),
      // The carpet: circles inside circles.
      ...[-13.5, -4.5, 4.5, 13.5].flatMap((x, i) => [
        ...ring(x, 5.6, 2.6, 0xe8b84a),
        ...ring(x, 5.6, 1.8, i % 2 ? 0x2f6a8a : 0x3f8a6a),
        ...ring(x, 5.6, 1, 0xf2e6cf),
      ]),
      // The desk.
      [0, 0, -7.6, 9, 1.3, 1.6, oak],
      [0, 1.3, -7.6, 9.4, 0.16, 2, bone],
      [0, 0.3, -6.74, 8.4, 0.6, 0.08, 0xffd890, 0.6],
      // The model, and the bench.
      [-16, 0, -8, 5, 1, 3, oak],
      [-16, 1, -8, 4.8, 0.1, 2.8, 0x6fb0d0, 0.2],
      [-16, 1.1, -8.4, 3.2, 0.34, 1.2, 0xf2e6cf],
      [-17.8, 1.1, -8.4, 0.7, 0.5, 0.7, 0xf2e6cf],
      [-14.2, 1.1, -8.4, 0.7, 0.5, 0.7, 0xf2e6cf],
      [16, 0, -8, 5, 1, 3, oak],
      [16, 1, -8, 3, 0.7, 0.3, 0x4a4456],
      [16, 1.7, -8, 2.2, 0.9, 0.12, 0xc9a23a, 0.3],
      ...plant(-21.4, 10.6, 1.4),
      ...plant(21.4, 10.6, 1.4),
      ...plant(-6.4, -8, 1.2),
      ...plant(6.4, -8, 1.2),
    ],
    pictures: [
      {
        at: [0, 6.4, -12.7],
        yaw: 0,
        wide: 13,
        high: 2.8,
        w: 176,
        h: 38,
        draw: sheet(176, 38, "#5a2a34", [
          ["LAKESIDE COMMONS", 14, 13, 13, "#ffe2a0"],
          ["The garden is upstairs", 14, 28, 8, "#f2d8c8"],
        ]),
      },
    ],
  })
