import type { Bit } from "./engine"
import { fit, sheet } from "./interiors"

// Three more rooms with a history: the map library on the third floor of Science
// Hall, the drill hall in the Red Gym, and Shannon Hall in the Union Theater.
const { PI, sin, cos, abs, floor } = Math
const oak = 0x7a4a30,
  maple = 0xd9a86c,
  ink = 0x1a1433,
  iron = 0x4a4660,
  red = 0xc5203a,
  white = 0xfff6ec,
  lamp = 0xffe2a0,
  brick = 0xd08a6c
const dice = (n: number) => {
  const v = sin(n * 91.7 + 5.3) * 43758.5453
  return v - floor(v)
}
const many = (n: number, make: (i: number) => Bit[]) =>
  Array.from({ length: n }, (_, i) => make(i)).flat()

// ------------------------------------------------------------ Science Hall
// The continents, as rows of land on a 60 by 30 grid. Close enough to steer by.
const land: [row: number, from: number, to: number][] = [
  [2, 18, 24],
  [3, 8, 15],
  [3, 18, 23],
  [3, 33, 36],
  [3, 41, 56],
  [4, 5, 17],
  [4, 19, 22],
  [4, 31, 57],
  [5, 6, 17],
  [5, 29, 56],
  [6, 8, 18],
  [6, 28, 53],
  [7, 9, 18],
  [7, 28, 51],
  [8, 9, 17],
  [8, 28, 50],
  [9, 10, 16],
  [9, 28, 32],
  [9, 34, 49],
  [10, 10, 14],
  [10, 27, 48],
  [11, 11, 13],
  [11, 26, 38],
  [11, 41, 47],
  [12, 12, 15],
  [12, 26, 37],
  [12, 41, 43],
  [12, 45, 47],
  [13, 14, 18],
  [13, 26, 37],
  [13, 42, 42],
  [13, 46, 48],
  [14, 15, 20],
  [14, 27, 36],
  [14, 46, 50],
  [15, 15, 22],
  [15, 31, 36],
  [15, 47, 51],
  [16, 15, 22],
  [16, 31, 35],
  [17, 16, 21],
  [17, 31, 35],
  [17, 48, 51],
  [18, 16, 20],
  [18, 31, 34],
  [18, 37, 37],
  [18, 47, 53],
  [19, 16, 19],
  [19, 32, 34],
  [19, 46, 53],
  [20, 16, 18],
  [20, 32, 33],
  [20, 46, 53],
  [21, 15, 17],
  [21, 51, 53],
  [22, 15, 16],
  [22, 56, 57],
  [23, 15, 16],
  [25, 6, 52],
  [26, 4, 55],
]
// Pinched toward the poles, the way Robinson liked it.
const world = (
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
) => {
  for (let j = 0; j < 28; j++) {
    const k = 0.56 + 0.44 * Math.sqrt(Math.max(0, 1 - ((j - 13.5) / 15) ** 2))
    c.fillStyle = "#7fb2cc"
    c.fillRect(x + 30 * s - 30 * k * s, y + j * s, 60 * k * s, s)
    if (j % 5 === 3) {
      c.fillStyle = "#a4cade"
      c.fillRect(x + 30 * s - 30 * k * s, y + j * s, 60 * k * s, 1)
    }
    c.fillStyle = j > 24 ? "#f4f6fa" : j < 5 ? "#c8c6a0" : "#8fa86a"
    land.forEach(([r, a, b]) => {
      if (r !== j) return
      const u = x + (30 + (a - 30) * k) * s
      c.fillRect(Math.round(u), y + j * s, Math.round((b - a + 1) * k * s), s)
    })
  }
}
const drawers = (x: number, z: number, long: number, tint: number): Bit[] => [
  [x, 0, z, 2.6, 1.9, long, tint],
  [x, 1.9, z, 2.8, 0.14, long + 0.2, maple],
  ...[-1, 1].flatMap((s) =>
    many(7, (r) =>
      many(floor(long / 2.1), (i): Bit[] => [
        [
          x + s * 1.32,
          0.16 + r * 0.25,
          z - long / 2 + 1.05 + i * 2.1,
          0.05,
          0.2,
          1.9,
          tint + 0x101010,
        ],
        [
          x + s * 1.36,
          0.22 + r * 0.25,
          z - long / 2 + 1.05 + i * 2.1,
          0.05,
          0.07,
          0.4,
          0xd8b04a,
          0.1,
        ],
      ]),
    ),
  ),
]
const orb = (x: number, y: number, z: number, r: number, n: number): Bit[] => [
  [x, y - r - 0.5, z, r * 0.9, 0.12, r * 0.9, oak],
  [x, y - r - 0.4, z, 0.12, 0.44, 0.12, 0xd8b04a],
  ...many(7, (i) => {
    const a = ((i + 0.5) / 7 - 0.5) * PI,
      q = cos(a) * r
    return [
      [
        x,
        y + sin(a) * r - r * 0.21,
        z,
        q * 1.7,
        r * 0.42,
        q * 1.7,
        i % 2 ? 0x4a86b0 : 0x4078a4,
        0.1,
        0.3,
      ],
      [
        x + cos(i * 1.9 + n) * q * 0.6,
        y + sin(a) * r - r * 0.2,
        z + sin(i * 1.9 + n) * q * 0.6,
        q * 0.8,
        r * 0.42,
        q * 0.8,
        0x8fa86a,
        0.1,
      ],
    ]
  }),
]
export const maps = () =>
  fit({
    id: "maps",
    name: "The map library",
    door: [-1355, -128],
    label: "Go up to the map library",
    out: PI / 2,
    words:
      "Room 310, Science Hall, the way it was before the movers came in 2026.",
    w: 28,
    l: 34,
    h: 7.6,
    wall: 0xd8c4a4,
    dado: oak,
    tiles: [0xa87850, 0xa07048],
    aside: 3,
    solids: [
      [-9.4, -3, 3, 15],
      [-4.6, -3, 3, 15],
      [6, -5, 7, 3],
      [6, 3, 7, 3],
      [0, 12, 9, 2],
      [11.6, 8, 2.4, 2.4],
      [-11.6, 10, 2.4, 2.4],
      [12.9, -4, 1.6, 12],
    ],
    spots: [
      {
        at: [0.4, 14.6],
        r: 3,
        label: "Read the big map",
        act: "say:It’s a Robinson projection. Arthur Robinson taught here, and drew it so the world would look right rather than measure right.",
      },
      {
        at: [-7, 6],
        r: 3,
        label: "Open a drawer",
        act: "say:About 300,000 maps in these cases. This drawer is all Wisconsin lakes, and it’s the third one.",
      },
      {
        at: [6, -1],
        r: 2.6,
        label: "Look at the air photos",
        act: "say:Farm fields from above, decades apart. You can find the same oak in every one.",
      },
      {
        at: [11.6, 5],
        r: 2.6,
        label: "Spin the globe",
        act: "say:Your finger landed on Mendota. It usually does. The varnish is worn off right there.",
      },
    ],
    folk: [
      {
        at: [1.6, 10],
        face: PI,
        seed: 41,
        name: "The map librarian",
        say: [
          "Science Hall is closed for renovation, so all this moved to Computer Sciences on Dayton Street. We’ll be back in a few years.",
          "Somebody asked me for a map of the maps once. We had one.",
        ],
      },
      { at: [6, -6.95], face: 0, seed: 23, seat: true },
      { at: [6, 5.6], face: PI, seed: 58 },
    ],
    bits: [
      ...drawers(-9.4, -3, 14.7, 0x7a5a44),
      ...drawers(-4.6, -3, 14.7, 0x6a5e50),
      // Sheets left out on top.
      ...many(12, (i) => [
        [
          (i % 2 ? -4.6 : -9.4) + (dice(i) - 0.5) * 0.7,
          2.05 + (i % 3) * 0.02,
          -9.4 + i * 1.15,
          1.5,
          0.03,
          1.1,
          [0xf4e8cc, 0xd8e4d0, 0xe8d8b8][i % 3],
          0.08,
          (dice(i + 9) - 0.5) * 0.5,
        ],
      ]),
      ...many(8, (i) => [
        [
          i % 2 ? -4.6 : -9.4,
          2.06,
          -8.6 + i * 1.8,
          0.18,
          0.18,
          1.5,
          0xf8f0dc,
          0.1,
          1.4,
        ],
      ]),
      // Two reading tables, each with a map under glass and green lamps.
      ...[-5, 3].flatMap((z, t): Bit[] => [
        [6, 1.2, z, 6.6, 0.18, 2.6, maple],
        ...[-2.8, 2.8].map((u): Bit => [6 + u, 0, z, 0.3, 1.2, 2, oak]),
        [6, 1.4, z, 4.6, 0.03, 1.9, t ? 0x9ab07a : 0xe8dcc0, 0.12],
        ...many(18, (i) => [
          [
            4 + dice(i + t * 40) * 4,
            1.43,
            z - 0.8 + dice(i + 80 + t * 9) * 1.6,
            0.3 + dice(i + 3) * 0.7,
            0.02,
            0.12 + dice(i + 5) * 0.4,
            t
              ? [0x7a965e, 0xc8c080, 0x5a7a4a][i % 3]
              : [0x7fb2cc, 0xc8a878, 0x9aa870][i % 3],
            0.12,
          ],
        ]),
        ...[-2.4, 2.4].flatMap((u): Bit[] => [
          [6 + u, 1.38, z, 0.36, 0.08, 0.36, 0xd8b04a],
          [6 + u, 1.46, z, 0.08, 0.7, 0.08, 0xd8b04a],
          [6 + u, 2.1, z, 1, 0.26, 0.5, 0x2f8060, 0.3],
          [6 + u, 2.04, z, 0.8, 0.06, 0.34, lamp, 1],
        ]),
      ]),
      [6, 0.7, -6.6, 0.8, 0.14, 0.8, oak],
      [6, 0, -6.6, 0.16, 0.7, 0.16, iron],
      // The desk, stacked.
      [0, 0, 12, 8.6, 1.6, 1.6, oak],
      [0, 1.6, 12, 8.9, 0.16, 1.9, maple],
      ...many(9, (i) => [
        [
          -3.4 + (i % 3) * 0.8,
          1.76 + floor(i / 3) * 0.16,
          12,
          0.74,
          0.15,
          1,
          [0x7a2f34, 0x2f4a7a, 0x3f6a4c, 0xb8863c][i % 4],
        ],
      ]),
      ...orb(3, 2.9, 12, 0.5, 1),
      ...orb(11.6, 2.5, 8, 1.15, 2),
      ...orb(-11.6, 2.5, 10, 1.15, 4),
      // Atlases down the right-hand wall.
      [13.1, 0, -4, 1.3, 4.4, 12, oak],
      ...many(4, (r) =>
        many(20, (i): Bit[] => [
          [
            12.5,
            0.3 + r * 1.04,
            -9.6 + i * 0.58,
            0.5,
            0.62 + dice(i + r * 7) * 0.24,
            0.42,
            [0x7a2f34, 0x2f4a7a, 0x3f6a4c, 0xb8863c, 0x5a3a6a, 0xd8c8a8][
              (i * 5 + r) % 6
            ],
            0.08,
          ],
        ]),
      ),
      // What holds the place up: iron columns and riveted beams, on show.
      ...[-7, 1.4, 9.8].flatMap((z): Bit[] => [
        [0, 6.7, z, 28, 0.16, 1, 0x5a4a48],
        [0, 6.86, z, 28, 0.5, 0.24, 0x4a3c3c],
        [0, 7.3, z, 28, 0.14, 1, 0x5a4a48],
        ...many(14, (i) => [
          [-13 + i * 2, 6.6, z, 0.14, 0.1, 0.14, 0x8a7068] as Bit,
        ]),
        [0.8, 0, z, 0.5, 6.7, 0.5, 0x5a4a48],
        [0.8, 6.1, z, 0.9, 0.6, 0.9, 0x6a5854],
        [0.8, 0, z, 0.9, 0.4, 0.9, 0x6a5854],
      ]),
      // Round-arched windows on the hill side.
      ...many(5, (i) => {
        const z = -13 + i * 6.2
        return [
          [-13.94, 1.8, z, 0.14, 3.2, 2.6, 0xbcd8f0, 0.7],
          [-13.94, 5, z, 0.14, 0.6, 1.9, 0xbcd8f0, 0.7],
          [-13.94, 5.6, z, 0.14, 0.3, 1.1, 0xbcd8f0, 0.7],
          [-13.86, 1.8, z, 0.14, 4, 0.12, white],
          [-13.86, 3.4, z, 0.14, 0.12, 2.6, white],
          [-13.8, 1.6, z, 0.3, 0.2, 3, 0xb8a084],
        ]
      }),
    ],
    pictures: [
      {
        wide: 13,
        high: 5,
        at: [0, 4.5, 16.86],
        yaw: PI,
        w: 260,
        h: 100,
        draw: (c) => {
          c.fillStyle = "#efe2c4"
          c.fillRect(0, 0, 260, 100)
          c.fillStyle = "#7a5a3c"
          c.fillRect(0, 0, 260, 2)
          c.fillRect(0, 98, 260, 2)
          world(c, 10, 8, 3)
          c.fillStyle = "#c5203a"
          c.fillRect(62, 34, 4, 4)
          c.fillStyle = "#5a3f2c"
          c.textBaseline = "top"
          c.font = "bold 11px monospace"
          c.fillText("THE WORLD", 196, 12)
          c.font = "8px monospace"
          ;["on a", "Robinson", "projection", "", "Red dot:", "you"].forEach(
            (t, i) => c.fillText(t, 198, 28 + i * 10),
          )
        },
      },
      {
        wide: 4.6,
        high: 4.6,
        at: [13.6, 3.7, 8],
        yaw: -PI / 2,
        w: 80,
        h: 80,
        // Four lakes and an isthmus.
        draw: sheet(
          80,
          80,
          "#dfe0b8",
          [["MADISON 1890s", 4, 70, 8, "#5a3f2c"]],
          (c) => {
            c.fillStyle = "#7fb2cc"
            c.fillRect(6, 8, 34, 24)
            c.fillRect(14, 4, 22, 32)
            c.fillRect(44, 36, 26, 18)
            c.fillRect(50, 32, 14, 26)
            c.fillRect(4, 48, 9, 8)
            c.fillStyle = "#c8a878"
            for (let i = 0; i < 9; i++) c.fillRect(30 + i * 3, 40 - i * 2, 2, 7)
            c.fillStyle = "#c5203a"
            c.fillRect(42, 32, 3, 3)
          },
        ),
      },
    ],
  })

// ------------------------------------------------------------- The Red Gym
export const drill = () =>
  fit({
    id: "red-gym",
    name: "The Red Gym, upstairs",
    door: [-1148, -145.4],
    label: "Go up to the drill hall",
    out: 0,
    words: "The drill hall, around 1904. Mind the ropes, and the politicians.",
    w: 42,
    l: 58,
    h: 17.5,
    wall: brick,
    dado: 0x6a3a30,
    tiles: [0xdca878, 0xd2a070],
    tile: 3,
    dark: true,
    solids: [
      [0, 26, 22, 7],
      [-13, -6, 4, 7],
      [12, -8, 2.4, 5],
      [-13, 6, 2, 5.4],
      ...[-1, 1].flatMap((s) =>
        [-18, -6, 6, 18].map((z): [number, number, number, number] => [
          s * 16.4,
          z,
          0.9,
          0.9,
        ]),
      ),
      [0, 13, 17, 6.4],
    ],
    spots: [
      {
        at: [0, 20.6],
        r: 3.4,
        label: "Step up to the lectern",
        act: "say:The 1904 Republican state convention met in this room. Robert La Follette’s Progressives walked out running the party.",
      },
      {
        at: [4, -4],
        r: 2.6,
        label: "Climb the rope",
        act: "say:You got about eight feet. The ceiling is forty-three.",
      },
      {
        at: [11.4, -4],
        r: 2.8,
        label: "Try the rowing machine",
        act: "say:Damper on ten, like everybody’s first time. The real boats are at Porter Boathouse.",
      },
      {
        at: [-9.8, -6],
        r: 2.8,
        label: "Try the parallel bars",
        act: "say:Mostly swinging. Some dignity. A drill sergeant wrote something down.",
      },
    ],
    folk: [
      {
        at: [-7, 1],
        face: 0.8,
        seed: 17,
        name: "A cadet",
        say: [
          "They built the stairs wide enough for a battalion, four across. We’re usually late anyway.",
          "There’s a swimming tank on the first floor, and bowling. It’s a castle with bowling.",
        ],
      },
      { at: [0, 24.4], face: PI, seed: 91, wave: true },
      ...[-6, -3.4, 3.4, 6].map((x, i) => ({
        at: [x, 11 + (i % 2) * 2.1] as [number, number],
        face: 0,
        seed: 30 + i * 13,
        seat: true,
      })),
    ],
    bits: [
      // The running track, hung round the walls on iron rods.
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 18.6, 7.6, 0, 4.8, 0.4, 57, 0x9a6a48],
        [s * 16.3, 8.9, 0, 0.14, 0.14, 57, oak],
        ...many(38, (i): Bit[] => [
          [s * 16.3, 8, -27.7 + i * 1.5, 0.08, 1, 0.08, iron],
        ]),
        ...[-18, -6, 6, 18].flatMap((z): Bit[] => [
          [s * 16.4, 0, z, 0.5, 7.6, 0.5, 0x5a3a34],
          [s * 16.4, 7, z, 1.1, 0.6, 1.1, 0x6a463e],
        ]),
        // Tall windows above it, in pairs.
        ...many(7, (i): Bit[] => {
          const z = -24 + i * 8
          return [
            [s * 20.9, 9.4, z, 0.2, 4, 2.8, 0xffe0a8, 0.8],
            [s * 20.9, 13.4, z, 0.2, 0.7, 2, 0xffe0a8, 0.8],
            [s * 20.8, 9.4, z, 0.2, 4.6, 0.14, 0x5a3028],
            [s * 20.8, 11.4, z, 0.2, 0.14, 2.8, 0x5a3028],
            [s * 20.9, 2, z, 0.2, 3.4, 2.4, 0xffe0a8, 0.6],
            [s * 20.8, 2, z, 0.2, 3.4, 0.14, 0x5a3028],
          ]
        }),
      ]),
      [0, 7.6, -27, 33, 0.4, 3.6, 0x9a6a48],
      [0, 8.9, -25.2, 33, 0.14, 0.14, oak],
      // Trusses, high and dark.
      ...many(7, (i) => {
        const z = -24 + i * 8
        return [
          [0, 14.6, z, 42, 0.44, 0.5, 0x5a3a34],
          ...many(10, (k): Bit[] => {
            const x = -18.9 + k * 4.2,
              y = 15 + (1 - abs(x) / 21) * 2
            return [
              [x, y, z, 4.3, 0.36, 0.44, 0x6a463e],
              [x, 15, z, 0.22, y - 15, 0.22, 0x5a3a34],
            ]
          }),
          ...[-8, 8].flatMap((x): Bit[] => [
            [x, 11.6, z, 0.08, 3, 0.08, ink],
            [x, 11.2, z, 1, 0.4, 1, 0x3a5a4a],
            [x, 11.1, z, 0.7, 0.1, 0.7, lamp, 1],
          ]),
        ]
      }),
      // Climbing ropes and a pair of rings.
      ...[2, 4, 6].flatMap((x): Bit[] => [
        [x, 0.6, -6.4, 0.16, 14, 0.16, 0xd8b888],
        [x, 0.3, -6.4, 0.3, 0.4, 0.3, 0xb8946a],
      ]),
      ...[-1.4, -3].flatMap((x): Bit[] => [
        [x, 4, -6.4, 0.06, 10.6, 0.06, 0xd8b888],
        [x, 3.3, -6.4, 0.5, 0.1, 0.1, 0x8a5a3c],
        [x - 0.24, 3.3, -6.4, 0.1, 0.7, 0.1, 0x8a5a3c],
        [x + 0.24, 3.3, -6.4, 0.1, 0.7, 0.1, 0x8a5a3c],
        [x, 3.9, -6.4, 0.5, 0.1, 0.1, 0x8a5a3c],
      ]),
      [2.4, 0, -6.4, 12, 0.2, 4, 0x8a8468],
      // Parallel bars, a horse, a rowing machine, Indian clubs on the wall.
      [-13, 0, -6, 3.6, 0.2, 6.6, 0x8a8468],
      ...[-0.7, 0.7].flatMap((u): Bit[] => [
        [-13 + u, 2, -6, 0.16, 0.16, 5, maple],
        [-13 + u, 0.2, -8, 0.14, 1.8, 0.14, iron],
        [-13 + u, 0.2, -4, 0.14, 1.8, 0.14, iron],
      ]),
      [-13, 1.1, 6, 1, 0.9, 3.6, 0x7a4a34],
      ...[-1.3, 1.3].flatMap((v): Bit[] => [
        [-13.3, 0, 6 + v, 0.16, 1.1, 0.16, oak],
        [-12.7, 0, 6 + v, 0.16, 1.1, 0.16, oak],
      ]),
      [-13, 2, 5.5, 0.9, 0.3, 0.14, 0x5a3424],
      [-13, 2, 6.5, 0.9, 0.3, 0.14, 0x5a3424],
      [12, 0.2, -8, 0.5, 0.2, 4.8, oak],
      [12, 0.4, -7.4, 0.8, 0.2, 0.8, 0x7a4a34],
      [12, 0.3, -9.8, 1.3, 0.8, 0.4, iron],
      ...[-1, 1].map((s): Bit => [12 + s * 0.9, 0.8, -8.6, 0.1, 0.1, 2, maple]),
      // Folding chairs in rows, some with somebody on them.
      ...many(4, (r) =>
        many(12, (i): Bit[] => {
          const x = -7.4 + i * 1.35,
            z = 10.9 + r * 1.4
          return [
            [x, 0.6, z, 0.8, 0.12, 0.8, oak],
            [x, 0.7, z - 0.4, 0.8, 0.9, 0.1, oak],
            [x, 0, z, 0.6, 0.6, 0.1, 0x5a3824],
            ...(dice(i + r * 12) > 0.45
              ? ([
                  [
                    x,
                    0.72,
                    z,
                    0.7,
                    1,
                    0.56,
                    [0x2a2838, 0x4a3a38, 0x3a4048, 0x5a4a44][(i + r) % 4],
                  ],
                  [
                    x,
                    1.72,
                    z,
                    0.5,
                    0.5,
                    0.5,
                    [0xffcfa8, 0xf2bd94, 0xd79a70][(i * 3 + r) % 3],
                  ],
                  [x, 2.16, z, 0.74, 0.1, 0.74, 0x2a2030],
                  [x, 2.24, z, 0.5, 0.26, 0.5, 0x2a2030],
                ] as Bit[])
              : []),
          ]
        }),
      ),
      // The platform, in more bunting than anybody needed.
      [0, 0, 26, 21, 1.3, 6, 0x8a5a3c],
      [0, 1.3, 26, 21.2, 0.1, 6.2, maple],
      ...many(14, (i) => [
        [
          -9.75 + i * 1.5,
          0.5,
          22.9,
          1.4,
          0.8,
          0.1,
          [red, white, 0x2f4a80][i % 3],
          0.2,
        ],
      ]),
      [0, 1.4, 24, 1.3, 1.9, 0.9, oak],
      [0, 3.3, 24, 1.6, 0.14, 1.2, maple],
      ...[-7, 7].flatMap((x): Bit[] => [
        [x, 1.4, 27.6, 0.14, 7, 0.14, 0xd8b04a],
        ...many(6, (r): Bit[] => [
          [
            x + 1.2,
            5 + r * 0.42,
            27.6,
            2.4,
            0.42,
            0.08,
            r % 2 ? white : red,
            0.2,
          ],
        ]),
        [x + 0.6, 6.3, 27.54, 1.2, 1.26, 0.1, 0x2f4a80, 0.2],
      ]),
    ],
    pictures: [
      {
        wide: 15,
        high: 2.4,
        at: [0, 9.8, 28.86],
        yaw: PI,
        w: 240,
        h: 38,
        draw: sheet(
          240,
          38,
          "#f2e6cc",
          [["STATE CONVENTION 1904", 22, 11, 16, "#7a2430"]],
          (c) => {
            for (let i = 0; i < 40; i++) {
              c.fillStyle = ["#c5203a", "#fff6ec", "#2f4a80"][i % 3]
              c.fillRect(i * 6, 0, 6, 4)
              c.fillRect(i * 6, 34, 6, 4)
            }
          },
        ),
      },
    ],
  })

// --------------------------------------------- Shannon Hall, Union Theater
export const shannon = () =>
  fit({
    id: "shannon",
    name: "Shannon Hall",
    door: [-1326.6, -195],
    label: "Go into the Union Theater",
    out: -PI / 2,
    words: "Open since 1939, with 1,165 seats. The stage is yours.",
    w: 40,
    l: 54,
    h: 17,
    wall: 0xd8a884,
    dado: 0x5a3040,
    tiles: [0x7a3444, 0x74303f],
    tile: 3,
    dark: true,
    solids: [
      [-10.6, -4, 17, 26],
      [10.6, -4, 17, 26],
      [-11, 18.2, 17, 17],
      [11, 18.2, 17, 17],
      [0, 24.6, 8, 5],
      [-19.4, 0, 1, 54],
      [19.4, 0, 1, 54],
    ],
    spots: [
      {
        at: [0, 16.6],
        r: 4,
        label: "Take a bow",
        act: "cheer:The whole house gets up. You haven’t done anything yet.",
      },
      {
        at: [0, -18],
        r: 4,
        label: "Look at the ceiling",
        act: "say:Every curve is there for the sound. In 1940 this was named one of the 25 most distinguished buildings in the world.",
      },
    ],
    folk: [
      {
        at: [-1.4, 8],
        face: PI,
        seed: 52,
        name: "The stage manager",
        say: [
          "Places in five. That means you, apparently.",
          "They say there are two ghosts. They’ve never missed a cue.",
        ],
      },
    ],
    bits: [
      // Seats in long rows, stepping down toward the stage, half of them taken.
      ...many(13, (r) => {
        const z = -16 + r * 2,
          y = Math.max(0, (12 - r) * 0.16)
        return [-1, 1].flatMap((s): Bit[] => [
          [s * 10.6, 0, z, 16.6, y + 0.06, 2, 0x5a2a38],
          [s * 10.6, y + 0.5, z, 16, 0.24, 0.8, 0xa82a40],
          [s * 10.6, y + 0.6, z - 0.5, 16, 1.1, 0.2, 0x9a2438],
          ...many(11, (i): Bit[] => {
            const x = s * (3.2 + i * 1.46)
            return [
              [x + s * 0.72, y, z, 0.12, 1.1, 0.8, 0x3a2030],
              ...(dice(i * 3 + r * 17 + s * 5) > 0.46
                ? ([
                    [
                      x,
                      y + 0.74,
                      z,
                      0.8,
                      0.9,
                      0.5,
                      [0x3a4a8a, 0x8a3a5a, 0x4a8a6e, 0xd6963e, 0x5a5a7a, red][
                        floor(dice(i + r * 9 + s) * 6)
                      ],
                    ],
                    [
                      x,
                      y + 1.64,
                      z,
                      0.52,
                      0.52,
                      0.52,
                      [0xffcfa8, 0xd79a70, 0x9a6244, 0x6b4030][
                        floor(dice(i * 7 + r) * 4)
                      ],
                    ],
                    [
                      x,
                      y + 2.1,
                      z - 0.05,
                      0.58,
                      0.18,
                      0.58,
                      [0x2e2034, 0x6c423a, 0xdaaa6e, 0xa65034][
                        floor(dice(i + r * 3) * 4)
                      ],
                    ],
                  ] as Bit[])
                : []),
            ]
          }),
        ])
      }),
      [0, 0.02, -4, 3.6, 0.04, 28, 0x8a2a3c],
      ...many(12, (i) => [
        [
          (i % 2 ? 1 : -1) * 2,
          0.1,
          -16 + floor(i / 2) * 4.4,
          0.2,
          0.14,
          0.4,
          lamp,
          1,
        ],
      ]),
      // The proscenium: soft shells of plaster, one inside another.
      ...many(5, (i) => {
        const z = 2 + i * 2.1,
          inn = 1.1 * i,
          c = [0xe8c8a0, 0xdcb890, 0xd0a880, 0xc49a72, 0xb88c66][i]
        return [
          [-18.6 + inn / 2, 0, z, 2.2 + inn, 16.4 - i * 0.5, 1.9, c],
          [18.6 - inn / 2, 0, z, 2.2 + inn, 16.4 - i * 0.5, 1.9, c],
          [0, 15.6 - i * 0.8, z, 40, 1.4 + i * 0.8, 1.9, c],
          [-17.4 + inn, 0.6, z + 1, 0.14, 14.4 - i * 0.6, 0.14, lamp, 1],
          [17.4 - inn, 0.6, z + 1, 0.14, 14.4 - i * 0.6, 0.14, lamp, 1],
        ]
      }),
      // Ribs across the ceiling over the seats.
      ...many(7, (i) => [
        [0, 15.6 + (i % 2) * 0.5, -24 + i * 3.6, 40, 1.4, 1.5, 0xc89a74],
        [0, 15.4 + (i % 2) * 0.5, -23 + i * 3.6, 34, 0.16, 0.2, lamp, 0.9],
      ]),
      // Stage: boards, wings, a curtain in folds, a piano in the light.
      [0, 0, 19.6, 30, 0.05, 14.6, maple],
      ...many(30, (i) => [
        [-14.5 + i, 0.05, 19.6, 0.05, 0.02, 14.6, 0xb8864e] as Bit,
      ]),
      ...[-1, 1].flatMap((s) =>
        many(9, (i): Bit[] => [
          [
            s * (14.4 - i * 0.95),
            0,
            14 + (i % 2) * 0.4,
            1,
            12.4,
            0.7,
            i % 2 ? 0xb8203a : 0x961a30,
          ],
        ]),
      ),
      ...many(30, (i) => [
        [
          -14.5 + i,
          10.4,
          13.6 + (i % 2) * 0.3,
          1,
          2.6,
          0.5,
          i % 2 ? 0xc02440 : 0xa01c34,
        ] as Bit,
        [
          -14.5 + i,
          10.2,
          13.6 + (i % 2) * 0.3,
          1,
          0.22,
          0.54,
          0xe0aa4a,
          0.2,
        ] as Bit,
      ]),
      [0, 0, 26.5, 28, 12.4, 0.3, 0x2a3060],
      ...many(40, (i) => [
        [
          -13 + dice(i) * 26,
          2 + dice(i + 50) * 9,
          26.3,
          0.14,
          0.14,
          0.1,
          0xffe8b8,
          1,
        ],
      ]),
      [0, 1.4, 24.6, 3, 0.7, 4, ink],
      [0, 2.1, 25, 3, 0.12, 3.2, 0x241d42],
      [0.9, 2.2, 25, 0.1, 1.8, 3, 0x241d42, 0, 0.1],
      [0, 1.5, 22.5, 2.8, 0.2, 0.5, white, 0.2],
      ...[-1.2, 1.2].map((x): Bit => [x, 0, 23.2, 0.24, 1.4, 0.24, ink]),
      [0, 0, 26, 0.24, 1.4, 0.24, ink],
      [0, 0.6, 21.4, 1.6, 0.2, 0.8, 0x3a2030],
      ...[-0.6, 0.6].map((x): Bit => [x, 0, 21.4, 0.12, 0.6, 0.5, ink]),
      // Footlights, and lamps on a bar.
      ...many(12, (i) => [
        [-5.5 + i, 0.05, 12.5, 0.5, 0.2, 0.3, lamp, 1] as Bit,
      ]),
      [0, 13.2, 9.4, 30, 0.16, 0.16, ink],
      ...many(9, (i) => [
        [-12 + i * 3, 12.4, 9.4, 0.7, 0.8, 0.9, ink],
        [
          -12 + i * 3,
          12.3,
          9.6,
          0.5,
          0.12,
          0.6,
          [0xfff2d0, 0xffb8c8, 0xa8d8ff][i % 3],
          1,
        ],
      ]),
    ],
  })
