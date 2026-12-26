import { kohl } from "./arena"
import { outdoors } from "./outdoors"
import { counterOf } from "./larder"
import type { Bit } from "./engine"
import { annex } from "./annex"
import { barIds, barroom, planOf, schoolIds } from "./barrooms"
import { stateLine } from "./mall"
import {
  rooms as first,
  type Folk,
  type Picture,
  type Room,
  type Spot,
} from "./rooms"
import { drill, maps, shannon } from "./landmarks"
import * as big from "./museums"
import { sills } from "./sills"
import { at237 } from "./spots"
import { stores } from "./storerooms"
import { venues } from "./storefronts"
import { suite } from "./suites"
import type { Trade } from "./trades"
import { shops } from "./street"

// Everywhere with a door. The first four rooms are in rooms.ts, the big ones here
// are furnished by hand, and every shop on State Street gets fitted out from what
// it sells and the colours on its own sign. Rooms are only built on the way in.
export type Door = {
  id: string
  name: string
  // Where to stand in the city, what the door says, and which way out faces.
  door: [number, number]
  label: string
  line: string
  shop?: boolean
  room(): Room
}
const { PI, abs, floor, sin, cos, max } = Math
const oak = 0x7a4a30,
  honey = 0xa9714e,
  dim = 0x4a2c24,
  gold = 0xe0aa4a,
  lamp = 0xffe2a0,
  red = 0xc5203a,
  ink = 0x1a1433,
  leaf = 0x3f8a5c
type Solid = [number, number, number, number]
type Fit = {
  id: string
  name: string
  door: [number, number]
  label: string
  out: number
  words: string
  // Metres across, deep and high. The door is in the middle of the near end.
  w: number
  l: number
  h: number
  wall: number
  dado?: number
  tiles: [number, number]
  bits: Bit[]
  solids: Solid[]
  pictures?: Picture[]
  spots?: Spot[]
  folk?: Folk[]
  // Leave out the ceiling's own lamps.
  dark?: boolean
  // How far to one side of the door you come in.
  aside?: number
  // How big a floor tile is.
  tile?: number
}
export const fit = (f: Fit): Room => {
  const { w, l, h } = f,
    nx = Math.round(w / (f.tile ?? 2)),
    nz = Math.round(l / (f.tile ?? 2)),
    solid = (x: number, z: number, room: number) =>
      f.solids.some(
        ([a, b, c, d]) =>
          abs(x - a) < c / 2 + room && abs(z - b) < d / 2 + room,
      )
  return {
    id: f.id,
    name: f.name,
    door: f.door,
    label: f.label,
    out: f.out,
    start: [f.aside ?? 0, -l / 2 + 4.6, 0],
    lid: h - 0.5,
    words: f.words,
    folk: f.folk,
    inside: (x, z) => abs(x) < w / 2 - 0.5 && abs(z) < l / 2 - 0.5,
    floor: (x, z) =>
      abs(x) < w / 2 - 0.6 && abs(z) < l / 2 - 0.6 && !solid(x, z, 0.1)
        ? 0
        : null,
    spots: [
      ...(f.spots ?? []),
      { at: [0, -l / 2 + 1], r: 2.4, label: "Back outside", act: "out" },
    ],
    pictures: f.pictures ?? [],
    bits: [
      ...Array.from({ length: nx * nz }, (_, i): Bit => {
        const a = i % nx,
          b = floor(i / nx)
        return [
          -w / 2 + ((a + 0.5) * w) / nx,
          -0.4,
          -l / 2 + ((b + 0.5) * l) / nz,
          w / nx,
          0.4,
          l / nz,
          f.tiles[(a + b) % 2],
        ]
      }),
      [0, 0, -l / 2 - 0.3, w, h, 0.6, f.wall],
      [0, 0, l / 2 + 0.3, w, h, 0.6, f.wall],
      [-w / 2 - 0.3, 0, 0, 0.6, h, l + 1.2, f.wall],
      [w / 2 + 0.3, 0, 0, 0.6, h, l + 1.2, f.wall],
      [0, h, 0, w + 1.2, 0.4, l + 1.2, 0x5a4a58],
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * (w / 2 - 0.06), 0, 0, 0.2, 1.3, l, f.dado ?? oak],
        [s * (w / 2 - 0.1), 1.3, 0, 0.3, 0.14, l, 0xfff0dc, 0.1],
        [s * (w / 2 - 0.1), h - 0.4, 0, 0.3, 0.4, l, 0xfff0dc, 0.1],
      ]),
      // The door, with the street behind the glass, and a window either side.
      [0, 0, -l / 2 + 0.06, 2.6, 3.6, 0.3, ink],
      [0, 0.25, -l / 2 + 0.2, 2, 3.1, 0.12, 0x7a9ad8, 0.8],
      ...(w > 9
        ? [-1, 1].flatMap((s): Bit[] => [
            [s * w * 0.31, 1.2, -l / 2 + 0.06, w * 0.24, 2.6, 0.3, ink],
            [
              s * w * 0.31,
              1.4,
              -l / 2 + 0.2,
              w * 0.24 - 0.5,
              2.2,
              0.12,
              0x7a9ad8,
              0.8,
            ],
          ])
        : []),
      ...(f.dark
        ? []
        : Array.from({ length: floor(l / 4) }, (_, i): Bit[] => {
            const z = -l / 2 + 2.5 + i * 4
            return [-1, 1].map((s): Bit => [
              s * w * 0.24,
              h - 0.2,
              z,
              1.5,
              0.16,
              0.5,
              lamp,
              1,
            ])
          }).flat()),
      ...f.bits,
    ],
  }
}
// Writing on a sheet the walls can carry.
export const sheet =
  (
    w: number,
    h: number,
    ground: string,
    lines: [string, number, number, number, string][],
    more?: (c: CanvasRenderingContext2D) => void,
  ) =>
  (c: CanvasRenderingContext2D) => {
    c.fillStyle = ground
    c.fillRect(0, 0, w, h)
    more?.(c)
    c.textBaseline = "top"
    lines.forEach(([text, x, y, size, colour]) => {
      c.fillStyle = colour
      c.font = `bold ${size}px monospace`
      c.fillText(text, x, y)
    })
  }
export const table = (x: number, z: number, top: number, seats = 4): Bit[] => [
  [x, 1.2, z, 1.7, 0.16, 1.7, top],
  [x, 0, z, 0.24, 1.2, 0.24, ink],
  [x, 0, z, 0.9, 0.1, 0.9, ink],
  ...(
    [
      [-1.35, 0],
      [1.35, 0],
      [0, 1.35],
      [0, -1.35],
    ] as const
  )
    .slice(0, seats)
    .flatMap(([a, b]): Bit[] => [
      [x + a, 0.7, z + b, 0.7, 0.14, 0.7, oak],
      [x + a, 0, z + b, 0.16, 0.7, 0.16, dim],
      [
        x + a * 1.24,
        0.84,
        z + b * 1.24,
        a ? 0.1 : 0.7,
        0.8,
        b ? 0.1 : 0.7,
        oak,
      ],
    ]),
]
export const plant = (x: number, z: number, tall = 1): Bit[] => [
  [x, 0, z, 0.7, 0.7, 0.7, 0xa65a3c],
  [x, 0.7, z, 0.9 * tall, 0.9 * tall, 0.9 * tall, leaf],
  [x + 0.2, 0.7 + 0.7 * tall, z - 0.1, 0.6, 0.8 * tall, 0.6, 0x4f9e68],
]
export const pendant = (
  x: number,
  z: number,
  h: number,
  shade: number,
): Bit[] => [
  [x, 3.6, z, 0.06, h - 3.6, 0.06, ink],
  [x, 3.2, z, 0.9, 0.44, 0.9, shade, 0.2],
  [x, 3.1, z, 0.6, 0.12, 0.6, lamp, 1],
]
// Things on a shelf, in whatever colours are handed over.
const shelf = (
  x: number,
  z: number,
  long: number,
  side: number,
  inks: number[],
  rows = 3,
  seed = 1,
): Bit[] => [
  [x, 0, z, 0.9, 0.3 + rows * 0.95, long, oak],
  ...Array.from({ length: rows * floor(long / 0.62) }, (_, i): Bit => {
    const r = i % rows,
      k = floor(i / rows),
      t = 0.34 + (((i * 7 + seed * 3) % 5) / 5) * 0.4
    return [
      x + side * 0.3,
      0.36 + r * 0.95,
      z - long / 2 + 0.4 + k * 0.62,
      0.52,
      t,
      0.44,
      inks[(i * 5 + seed + k) % inks.length],
      0.12,
    ]
  }),
]
// ------------------------------------------------------------ 237 Langdon
const chapter = () =>
  fit({
    id: "chapter",
    name: "Sigma Phi Epsilon",
    door: at237(0, 7),
    label: "Go into the house",
    out: -2.4,
    words: "Sixty roommates. Somebody is always cooking something.",
    w: 20,
    l: 22,
    h: 6.4,
    wall: 0x5f3a52,
    tiles: [0x8a5a3c, 0x7c5036],
    solids: [
      [-7.4, 1, 2.6, 6.2],
      [-3.6, 5.4, 5.4, 1.9],
      [-4.4, 1, 2.6, 2.6],
      [5.2, -1.4, 3.6, 6.2],
      [5, 7.4, 2.3, 3.9],
      [-9, -5.4, 1.4, 3.4],
      [0, 10.4, 5.6, 1.6],
    ],
    spots: [
      { at: [0, 8.4], r: 3.4, label: "Open leadership", act: "leadership" },
      { at: [2.6, -1.4], r: 2.6, label: "Play eight ball", act: "play:pool" },
      { at: [5, 4.4], r: 2.4, label: "Play ping pong", act: "play:pong" },
      { at: [-4.4, -1], r: 2.2, label: "Play chess", act: "play:chess" },
      { at: [-2.2, 1], r: 1.9, label: "Play checkers", act: "play:checkers" },
      {
        at: [-5.6, 3.2],
        r: 1.8,
        label: "Play four in a row",
        act: "play:four",
      },
    ],
    folk: [
      {
        at: [2.6, -0.4],
        face: PI / 2,
        seed: 41,
        name: "Ben",
        say: [
          "Eight ball, corner pocket. I’ve been saying that for ten minutes.",
        ],
      },
      { at: [7.8, -2.6], face: -PI / 2, seed: 77 },
      {
        at: [-7.2, 0],
        face: PI / 2,
        seed: 23,
        seat: true,
        name: "Marcus",
        say: [
          "The chapter budget did itself this month. I don’t ask questions.",
          "Okay, I asked one. Connor built the thing that does it.",
        ],
      },
      { at: [-7.2, 2.4], face: PI / 2, seed: 58, seat: true },
      { at: [3.2, 7.4], face: PI / 2, seed: 12 },
      { at: [7, 7.4], face: -PI / 2, seed: 95 },
    ],
    bits: [
      // A rug, and the letters over the fire.
      [-4.4, 0, 1, 8, 0.06, 8.4, 0x6a2a6e],
      [-4.4, 0.06, 1, 7.2, 0.04, 7.6, 0xb8324a],
      [0, 0, 10.6, 5.4, 4, 1.4, 0x8c7c78],
      [0, 0, 9.96, 2.6, 2.2, 0.3, ink],
      [-0.4, 0.2, 9.86, 0.7, 1.2, 0.3, 0xff9a4a, 1],
      [0.4, 0.2, 9.86, 0.6, 0.8, 0.3, 0xffd04a, 1],
      [0, 4, 10.4, 6.2, 0.3, 1.8, oak],
      ...[-2, -1, 0.9, 2.1].flatMap((x, i): Bit[] => [
        [x, 4.3, 10.3, 0.5, 0.3, 0.5, ink],
        [x, 4.6, 10.3, 0.4, 0.5 + (i % 2) * 0.4, 0.4, gold, 0.35],
      ]),
      // Leather couches round a low table.
      [-7.4, 0, 1, 2, 0.9, 6, 0x7a2f34],
      [-8.4, 0.9, 1, 0.7, 1.1, 6, 0x8c383c],
      [-7.4, 0.9, 4.1, 2, 0.6, 0.6, 0x8c383c],
      [-7.4, 0.9, -2.1, 2, 0.6, 0.6, 0x8c383c],
      [-3.6, 0, 5.4, 5.2, 0.9, 1.6, 0x7a2f34],
      [-3.6, 0.9, 6.1, 5.2, 1.1, 0.6, 0x8c383c],
      [-4.4, 0.65, 1, 2.6, 0.16, 2.6, oak],
      [-4.4, 0, 1, 2, 0.65, 2, dim],
      // A board, left out, because there is always a game on.
      ...Array.from({ length: 64 }, (_, i): Bit => [
        -4.4 + ((i % 8) - 3.5) * 0.24,
        0.81,
        1 + (floor(i / 8) - 3.5) * 0.24,
        0.24,
        0.02,
        0.24,
        ((i % 8) + floor(i / 8)) % 2 ? 0xffeccc : 0x8a4a34,
      ]),
      // The pool table, mid game.
      [5.2, 0.9, -1.4, 3.4, 0.4, 6, dim],
      [5.2, 1.3, -1.4, 2.9, 0.06, 5.5, 0x1f7a5a, 0.12],
      ...[
        [-1.2, -3.8],
        [1.2, -3.8],
        [-1.2, 1],
        [1.2, 1],
      ].map(([x, z]): Bit => [5.2 + x, 0, z, 0.4, 0.9, 0.4, oak]),
      [6.6, 0, 3.4, 0.08, 3.4, 0.08, honey, 0, 0.1],
      ...pendant(5.2, -2.6, 6.4, 0x1f7a5a),
      ...pendant(5.2, -0.2, 6.4, 0x1f7a5a),
      // Ping pong, where the foosball table used to be.
      [5, 0.94, 7.4, 2, 0.1, 3.7, 0x26407c],
      [5, 1.04, 7.4, 1.94, 0.012, 3.64, 0x3a5fb0, 0.12],
      [5, 1.045, 7.4, 0.03, 0.012, 3.64, 0xfff6ec, 0.4],
      ...[-1.82, 1.82].map((z): Bit => [
        5,
        1.045,
        7.4 + z,
        1.94,
        0.012,
        0.04,
        0xfff6ec,
        0.4,
      ]),
      ...[-0.97, 0.97].map((x): Bit => [
        5 + x,
        1.045,
        7.4,
        0.04,
        0.012,
        3.64,
        0xfff6ec,
        0.4,
      ]),
      [5, 1.05, 7.4, 2.2, 0.17, 0.03, 0xe8e2f4, 0.2],
      [5, 1.2, 7.4, 2.2, 0.03, 0.04, 0xffffff, 0.5],
      ...[-0.8, 0.8].flatMap((x) =>
        [-1.5, 1.5].map((z): Bit => [5 + x, 0, 7.4 + z, 0.1, 0.94, 0.1, ink]),
      ),
      // A shelf of trophies, and the stairs going up.
      ...shelf(-9.2, -5.4, 3.2, 1, [gold, 0xcfc8de, gold, 0xd98f4a], 3, 4),
      ...Array.from({ length: 9 }, (_, i): Bit => [
        8.4,
        0,
        -10 + i * 0.9 + 0.4,
        2.6,
        (9 - i) * 0.36,
        0.9,
        i % 2 ? oak : honey,
      ]),
      ...plant(-8.6, 8.6, 1.3),
      ...pendant(-4.4, 1, 6.4, 0x6a2a6e),
    ],
    pictures: [
      {
        wide: 6,
        high: 1.7,
        at: [0, 5.4, 10.9],
        yaw: PI,
        w: 72,
        h: 20,
        draw: sheet(72, 20, "#4a1a4e", [["ΣΦΕ", 21, 2, 16, "#ffd04a"]]),
      },
      // Everybody who has ever lived here, one composite at a time.
      ...[0, 1, 2].map((k): Picture => ({
        wide: 3.4,
        high: 2.4,
        at: [9.92, 3.6, -1 + k * 4],
        yaw: -PI / 2,
        w: 60,
        h: 42,
        draw: sheet(60, 42, "#2a1a34", [], (c) => {
          c.fillStyle = "#e0aa4a"
          c.fillRect(1, 1, 58, 1)
          c.fillRect(1, 40, 58, 1)
          for (let i = 0; i < 40; i++) {
            const x = 5 + (i % 8) * 6.6,
              y = 5 + floor(i / 8) * 7
            c.fillStyle = "#e8dccb"
            c.fillRect(floor(x), y, 5, 6)
            c.fillStyle = ["#ffbe96", "#a0664c", "#e29e74", "#6e443a"][
              (i * 7 + k) % 4
            ]
            c.fillRect(floor(x) + 1, y + 1, 3, 3)
            c.fillStyle = ["#2e2034", "#6c423a", "#daaa6e"][(i * 5 + k) % 3]
            c.fillRect(floor(x) + 1, y, 3, 1)
            c.fillStyle = "#2c3a6a"
            c.fillRect(floor(x), y + 4, 5, 2)
          }
        }),
      })),
    ],
  })
// ------------------------------------------------------------- The Chazen
const works: [string, string, string, string, string, string][] = [
  [
    "DistrictZero",
    "500+ students",
    "95% faster to",
    "the ones at risk",
    "#a99aff",
    "#2a1f5c",
  ],
  [
    "Concierge Law",
    "Six legal tools",
    "100+ questions",
    "every week",
    "#ffb493",
    "#5a2a34",
  ],
  [
    "SlideCentral",
    "2,800 students",
    "One form, then",
    "the big screen",
    "#83dbc9",
    "#16423f",
  ],
  [
    "Chapter Command",
    "60 members",
    "Rush, dues and",
    "check-in",
    "#ffd04a",
    "#4a2440",
  ],
]
const chazen = () =>
  fit({
    id: "chazen",
    name: "Chazen Museum of Art",
    door: [-1221.6, 84],
    label: "Go into the Chazen",
    out: PI / 2,
    words: "A small show on loan. Free, like the rest of the museum.",
    w: 22,
    l: 24,
    h: 8,
    wall: 0xe8e2ea,
    dado: 0xcfc6d6,
    tiles: [0xb98a5e, 0xc29468],
    solids: [
      [0, 0, 6.4, 1.6],
      [-5.4, 7, 2, 2],
      [5.4, 7, 2, 2],
      [0, -5.6, 2.2, 2.2],
    ],
    folk: [
      {
        at: [-3.4, -1.6],
        face: -PI / 2,
        seed: 33,
        name: "A visitor",
        say: [
          "I don’t know much about art, but that one processes thousands of check-ins a day.",
        ],
      },
      { at: [3.6, 9], face: 0, seed: 80 },
      { at: [1.4, 0], face: PI, seed: 49, seat: true },
    ],
    spots: works.map(([name], i): Spot => ({
      at: [i % 2 ? 7.6 : -7.6, i < 2 ? -4.6 : 4.4],
      r: 3.6,
      label: "Look closer at " + name,
      act: "projects",
    })),
    bits: [
      // Benches, plinths, and something on each.
      [0, 0.7, 0, 6.2, 0.24, 1.4, honey],
      [-2.4, 0, 0, 0.3, 0.7, 1.2, ink],
      [2.4, 0, 0, 0.3, 0.7, 1.2, ink],
      [-5.4, 0, 7, 1.6, 1.8, 1.6, 0xffffff, 0.1],
      [5.4, 0, 7, 1.6, 1.8, 1.6, 0xffffff, 0.1],
      [0, 0, -5.6, 1.8, 1.2, 1.8, 0xffffff, 0.1],
      // A badger, in marble.
      [-5.4, 1.8, 7, 0.9, 0.7, 1.2, 0xd8d0dc],
      [-5.4, 2.5, 7.5, 0.7, 0.6, 0.6, 0xe8e2ea],
      [-5.6, 3, 7.4, 0.2, 0.2, 0.2, 0xe8e2ea],
      [-5.2, 3, 7.4, 0.2, 0.2, 0.2, 0xe8e2ea],
      // A very old terminal.
      [5.4, 1.8, 7, 1, 0.2, 0.9, 0xb9b09a],
      [5.4, 2, 7.1, 0.9, 0.9, 0.7, 0xc9c0aa],
      [5.4, 2.14, 6.74, 0.7, 0.6, 0.06, 0x6affa0, 1],
      // Glass, blown, by nobody famous.
      ...Array.from({ length: 16 }, (_, i): Bit => [
        sin(i * 1.7) * 0.45,
        1.2 + i * 0.16,
        -5.6 + cos(i * 1.7) * 0.45,
        0.34,
        0.3,
        0.34,
        [0x7addd6, 0x4a90e2, 0x8f6bd8, 0xfb829c][i % 4],
        0.7,
        i * 0.4,
      ]),
      // Track lights, aimed.
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 6.6, 6.9, 0, 0.14, 0.14, 20, ink],
        ...[-7, -2.4, 2.2, 6.8].map((z): Bit => [
          s * 6.8,
          6.4,
          z,
          0.4,
          0.5,
          0.4,
          lamp,
          1,
        ]),
      ]),
      ...[0, 1, 2, 3].map((i): Bit => [
        (i % 2 ? 1 : -1) * 10.86,
        1.7,
        i < 2 ? -4.6 : 4.4,
        0.24,
        4.7,
        7,
        gold,
        0.12,
      ]),
      [0, 1.7, 11.86, 9.4, 4.9, 0.24, gold, 0.12],
    ],
    pictures: [
      ...works.map(([name, a, b, d, ink1, ground], i): Picture => ({
        wide: 6.4,
        high: 4.1,
        at: [(i % 2 ? 1 : -1) * 10.68, 4.05, i < 2 ? -4.6 : 4.4],
        yaw: i % 2 ? -PI / 2 : PI / 2,
        w: 128,
        h: 82,
        draw: sheet(
          128,
          82,
          ground,
          [
            [name, 8, 8, 13, "#fff4e0"],
            [a, 8, 28, 11, ink1],
            [b, 8, 44, 9, "#fff4e0"],
            [d, 8, 55, 9, "#fff4e0"],
          ],
          (c) => {
            c.fillStyle = ink1
            for (let k = 0; k < 18; k++) {
              const t = 6 + ((k * 13 + i * 7) % 17)
              c.globalAlpha = 0.25 + (k % 3) * 0.2
              c.fillRect(56 + k * 4, 82 - t, 3, t)
            }
            c.globalAlpha = 1
          },
        ),
      })),
      {
        wide: 8.6,
        high: 4.1,
        at: [0, 4.15, 11.7],
        yaw: PI,
        w: 172,
        h: 82,
        // The lake at six in the evening, in five colours.
        draw: sheet(172, 82, "#4a3a78", [], (c) => {
          ;["#5a4488", "#8a5a94", "#c97a92", "#f0a07e", "#ffcf8a"].forEach(
            (k, i) => {
              c.fillStyle = k
              c.fillRect(0, 12 + i * 8, 172, 70)
            },
          )
          c.fillStyle = "#fff0c0"
          c.fillRect(78, 36, 16, 14)
          c.fillStyle = "#3f4a8a"
          c.fillRect(0, 50, 172, 32)
          c.fillStyle = "#ffcf8a"
          for (let i = 0; i < 26; i++)
            c.fillRect(
              86 - (i % 7) * 3 + ((i * 11) % 9),
              51 + i * 1.2,
              4 + ((i * 5) % 14),
              1,
            )
          c.fillStyle = "#241a48"
          c.fillRect(0, 47, 48, 4)
          c.fillRect(20, 41, 6, 6)
          c.fillRect(122, 46, 50, 5)
          c.fillStyle = "#f58c4a"
          c.fillRect(20, 70, 8, 10)
          c.fillStyle = "#ffd04a"
          c.fillRect(34, 71, 8, 9)
          c.fillStyle = "#4f9e68"
          c.fillRect(48, 70, 8, 10)
        }),
      },
    ],
  })
// ------------------------------------------------------- Memorial Library
const spines = [
  0x7a2f34, 0x2f4a7a, 0x3f6a4c, 0xb8863c, 0x5a3a6a, 0xa65a3c, 0xd8c8a8,
]
const stacks = () =>
  fit({
    id: "library",
    name: "Memorial Library",
    door: [-1128, -54],
    label: "Go into Memorial Library",
    out: 0,
    words:
      "The largest library in Wisconsin. People have met their spouses in the stacks. People have also gotten lost.",
    w: 24,
    l: 26,
    h: 8.4,
    wall: 0xb9a88c,
    tiles: [0x5a6a78, 0x546270],
    solids: [
      ...[-1, 1].flatMap((s) =>
        [-2, 2.6, 7.2].map((z): Solid => [s * 7.4, z, 6.4, 1.8]),
      ),
      ...[-2.6, 2.4, 7.4].map((z): Solid => [0, z, 3.8, 2.8]),
      [8.6, -8.6, 4.4, 1.6],
    ],
    spots: [{ at: [0, 11], r: 3.4, label: "Open education", act: "education" }],
    folk: [
      {
        at: [8.6, -10],
        face: 0,
        seed: 64,
        name: "At the desk",
        say: [
          "If you’re looking for Connor’s transcript, it’s on the easel at the back.",
          "If you’re looking for the bathroom, so is everybody. Down one, left, left again, good luck.",
        ],
      },
      { at: [0.9, -4.1], face: 0, seed: 31, seat: true },
      { at: [-0.9, 3.9], face: PI, seed: 18, seat: true },
      { at: [0.9, 0.9], face: 0, seed: 83, seat: true },
      { at: [-0.9, 8.9], face: PI, seed: 47, seat: true },
    ],
    bits: [
      ...[-1, 1].flatMap((s) =>
        [-2, 2.6, 7.2].flatMap((z, k): Bit[] => [
          [s * 7.4, 0, z, 6.2, 5.2, 1.5, 0x5f4434],
          ...Array.from({ length: 5 * 19 * 2 }, (_, i): Bit => {
            const row = i % 5,
              side = floor(i / 5) % 2 ? 1 : -1,
              n = floor(i / 10),
              tall = 0.52 + ((i * 7 + k) % 4) * 0.07
            return [
              s * 7.4 - 2.9 + n * 0.322,
              0.3 + row * 0.96,
              z + side * 0.72,
              0.26,
              tall,
              0.2,
              spines[(i * 5 + k * 3 + n) % spines.length],
              0.08,
            ]
          }),
        ]),
      ),
      // Long tables with green lamps, and somebody's coffee.
      ...[-2.6, 2.4, 7.4].flatMap((z, k): Bit[] => [
        [0, 1.25, z, 3.6, 0.2, 2, honey],
        [-1.4, 0, z, 0.24, 1.25, 1.6, dim],
        [1.4, 0, z, 0.24, 1.25, 1.6, dim],
        ...[-1, 1].flatMap((s): Bit[] => [
          [s * 0.9, 1.45, z, 0.12, 0.7, 0.12, gold],
          [s * 0.9, 2.1, z, 1, 0.26, 0.5, 0x2f8a5c, 0.7],
          [s * 0.9, 2.04, z, 0.8, 0.08, 0.3, lamp, 1],
          [s * 0.9, 0.7, z + 1.5, 0.8, 0.14, 0.7, oak],
          [s * 0.9, 0.7, z - 1.5, 0.8, 0.14, 0.7, oak],
        ]),
        [-0.1 + k * 0.2, 1.45, z + 0.5, 0.7, 0.08, 0.5, 0xfff4e0],
        [0.1, 1.45, z - 0.6, 0.24, 0.36, 0.24, red, 0.2],
      ]),
      // Tall windows at the far end.
      ...[-7.6, -3.8, 3.8, 7.6].flatMap((x): Bit[] => [
        [x, 1.6, 12.9, 2.6, 5.6, 0.3, 0x6a5a48],
        [x, 1.9, 12.74, 2, 5, 0.1, 0x7a9ad8, 0.85],
        [x, 4.2, 12.68, 2, 0.14, 0.1, 0x6a5a48],
        [x, 1.9, 12.68, 0.14, 5, 0.1, 0x6a5a48],
      ]),
      [8.6, 0, -8.6, 4.2, 1.6, 1.2, oak],
      [8.6, 1.6, -8.6, 4.4, 0.16, 1.5, honey],
      [7.8, 1.76, -8.6, 0.7, 0.5, 0.5, 0x3a3a50],
      [9.4, 1.76, -8.5, 0.5, 0.9, 0.4, 0xb8863c],
      ...plant(-10.6, -10.6, 1.4),
      ...plant(10.6, 11, 1.4),
      ...[-6, 0, 6].flatMap((z): Bit[] => [
        [0, 6.4, z, 0.08, 2, 0.08, ink],
        [0, 5.9, z, 2.4, 0.5, 2.4, 0xf2e4c4, 0.9],
      ]),
    ],
    pictures: [
      {
        wide: 5.4,
        high: 3.4,
        at: [0, 4.3, 12.72],
        yaw: PI,
        w: 108,
        h: 68,
        draw: sheet(
          108,
          68,
          "#1f3a34",
          [
            ["RESERVED FOR", 8, 8, 9, "#cfe8d8"],
            ["Connor Furby", 8, 20, 12, "#fff4e0"],
            ["Computer Sciences", 8, 38, 9, "#ffcf8a"],
            ["UW–Madison", 8, 50, 9, "#ffcf8a"],
          ],
          (c) => {
            c.strokeStyle = "#e0aa4a"
            c.strokeRect(2.5, 2.5, 103, 63)
          },
        ),
      },
    ],
  })
// ------------------------------------------------------ Bascom Hall lecture
const lecture = () =>
  fit({
    id: "lecture",
    name: "A lecture in Bascom Hall",
    door: [-1604, -70],
    label: "Sneak into a lecture",
    out: PI / 2,
    words: "You’re eleven minutes late. Sit anywhere that doesn’t creak.",
    w: 22,
    l: 24,
    h: 8.6,
    wall: 0xc9b48c,
    tiles: [0x7a5238, 0x704a32],
    solids: [
      ...[-4.4, -1.6, 1.2, 4].flatMap((z): Solid[] => [
        [-5.4, z, 7, 1.7],
        [5.4, z, 7, 1.7],
      ]),
      [4.8, 8.6, 2.4, 1.4],
    ],
    spots: [{ at: [0, 9.4], r: 4.2, label: "Open skills", act: "skills" }],
    folk: [
      {
        at: [2.4, 9.2],
        face: PI,
        seed: 52,
        name: "The professor",
        say: [
          "So, who can tell me how deep a balanced tree gets? Anyone. Anyone at all.",
          "Log n. Thank you. I was asking the back row, but thank you.",
        ],
      },
      ...[
        [-2.7, -4.8, 11],
        [5.4, -4.8, 29],
        [-6.75, -2, 36],
        [4.05, -2, 61],
        [-4.05, 0.8, 72],
        [6.75, 0.8, 88],
        [2.7, 3.6, 14],
        [-5.4, 3.6, 91],
      ].map(([x, z, seed]): Folk => ({
        at: [x, z],
        face: 0,
        seed,
        seat: true,
      })),
    ],
    bits: [
      ...[-4.4, -1.6, 1.2, 4].flatMap((z, r) =>
        [-1, 1].flatMap((s): Bit[] => [
          [s * 5.4, 1.1, z + 0.5, 6.8, 0.14, 0.7, honey],
          [s * 5.4, 0, z + 0.7, 6.8, 1.1, 0.14, oak],
          ...[0, 1, 2, 3, 4].flatMap((i): Bit[] => [
            [s * (2.7 + i * 1.35), 0.6, z - 0.4, 0.9, 0.14, 0.8, dim],
            [s * (2.7 + i * 1.35), 0.7, z - 0.76, 0.9, 0.9, 0.12, dim],
          ]),
          [
            s * (3 + ((r * 5) % 4) * 1.35),
            1.24,
            z + 0.5,
            0.7,
            0.05,
            0.44,
            0xfff4e0,
          ],
          [
            s * (4.4 + ((r * 3) % 3) * 1.35),
            1.24,
            z + 0.5,
            0.6,
            0.4,
            0.06,
            0x4a5078,
          ],
        ]),
      ),
      [0, 0, 11.6, 20, 0.5, 0.8, oak],
      [0, 1.6, 11.8, 15, 4.6, 0.3, oak],
      [4.8, 0, 8.6, 2, 1.9, 1.1, oak],
      [4.8, 1.9, 8.5, 2.2, 0.16, 1.3, honey, 0, 0],
      ...pendant(-5.4, 0, 8.6, 0xe8dccb),
      ...pendant(5.4, 0, 8.6, 0xe8dccb),
      ...pendant(0, 6, 8.6, 0xe8dccb),
      // The clock is right. You are late.
      [9, 5.4, 11.8, 1.5, 1.5, 0.2, ink],
      [9, 5.55, 11.7, 1.2, 1.2, 0.1, 0xfff4e0, 0.4],
      [9, 6.1, 11.62, 0.1, 0.5, 0.06, ink],
      [9.2, 6.1, 11.62, 0.5, 0.1, 0.06, red],
    ],
    pictures: [
      {
        wide: 14.4,
        high: 4,
        at: [0, 3.95, 11.6],
        yaw: PI,
        w: 230,
        h: 64,
        draw: sheet(
          230,
          64,
          "#254a40",
          [
            ["Things that hold up:", 8, 6, 9, "#dff2e4"],
            ["TypeScript  React  Next.js", 8, 20, 9, "#fff4e0"],
            ["Java  Python  C  SQL", 8, 32, 9, "#ffe08a"],
            ["Node  AWS  Vercel AI SDK", 8, 44, 9, "#a9d8ff"],
          ],
          (c) => {
            c.strokeStyle = "#dff2e4"
            // A tree, as they always draw one.
            const dot = (x: number, y: number) => {
              c.strokeRect(x - 3.5, y - 3.5, 7, 7)
            }
            ;[
              [196, 12, 180, 30],
              [196, 12, 212, 30],
              [180, 30, 171, 48],
              [180, 30, 189, 48],
              [212, 30, 203, 48],
              [212, 30, 221, 48],
            ].forEach(([a, b, d, e]) => {
              c.beginPath()
              c.moveTo(a, b + 4)
              c.lineTo(d, e - 4)
              c.stroke()
              dot(d, e)
            })
            dot(196, 12)
          },
        ),
      },
    ],
  })
// --------------------------------------------------------------- Overture
const overture = () =>
  fit({
    id: "overture",
    name: "Overture Center",
    door: [-352, -4.6],
    label: "Go into Overture",
    out: PI,
    words: "Everybody in Madison has stood here with a coat over one arm.",
    w: 26,
    l: 26,
    h: 13,
    wall: 0xe2d8dc,
    dado: 0xc9b9a4,
    tiles: [0xb8aaa2, 0xa6978f],
    solids: [
      ...[-1, 1].flatMap((s): Solid[] => [
        [s * 9.6, 3, 2.6, 12],
        [s * 5.4, -4, 1.2, 1.2],
        [s * 5.4, 4.6, 1.2, 1.2],
      ]),
      [0, 12, 12, 2],
    ],
    spots: [{ at: [0, 9], r: 4.4, label: "Open honors", act: "honors" }],
    folk: [
      {
        at: [0, 13.2 - 0.9],
        face: PI,
        seed: 66,
        name: "Will call",
        say: ["Under F, for Furby. Third row, on the aisle. Lucky you."],
      },
      { at: [-3, -2], face: 0.8, seed: 25 },
      { at: [-1.8, -1], face: -2.3, seed: 39 },
      { at: [3.4, 4], face: 2.6, seed: 70 },
    ],
    bits: [
      // Columns up to a gallery, with a rail, and a glass dome over the middle.
      ...[-1, 1].flatMap((s): Bit[] => [
        ...[-4, 4.6, 11].map((z): Bit => [
          s * 5.4,
          0,
          z,
          0.9,
          12.6,
          0.9,
          0xfff4ea,
        ]),
        [s * 9.4, 5.4, 0, 7, 0.5, 26, 0xd9c9c0],
        [s * 5.9, 5.9, 0, 0.12, 1.1, 26, 0x9ad0e0, 0.35],
        [s * 5.9, 7, 0, 0.2, 0.14, 26, gold, 0.2],
        ...Array.from({ length: 13 }, (_, i): Bit => [
          s * 9.6,
          0,
          -2.6 + i * 0.93,
          2.6,
          (i + 1) * 0.41,
          0.94,
          i % 2 ? 0xe8dcd4 : 0xd9c9c0,
        ]),
        ...[-8, -2, 4, 10].map((z): Bit => [
          s * 12.8,
          7.4,
          z,
          0.3,
          3.4,
          2.6,
          0x7a9ad8,
          0.7,
        ]),
      ]),
      ...Array.from({ length: 5 }, (_, k) =>
        Array.from({ length: 20 }, (_, i): Bit => {
          const a = (i / 20) * PI * 2,
            r = 4.9 - k * 0.95
          return [
            cos(a) * r,
            11.9 + k * 0.2,
            sin(a) * r,
            r * 0.34,
            0.18,
            0.7,
            (i + k) % 2 ? 0x9fd4ff : 0xc9e8ff,
            0.9,
            -a,
          ]
        }),
      ).flat(),
      // Glass falling from the middle of it, lit.
      ...Array.from({ length: 60 }, (_, i): Bit => {
        const a = i * 2.4,
          r = 0.4 + (i % 9) * 0.28
        return [
          cos(a) * r,
          7.2 + ((i * 37) % 40) / 10,
          sin(a) * r,
          0.18,
          0.5,
          0.18,
          [0xffd98a, 0xff9ab0, 0xa9c8ff, 0xffffff][i % 4],
          1,
        ]
      }),
      [0, 0, 11.9, 11.6, 1.7, 1.4, honey],
      [0, 1.7, 11.9, 12, 0.2, 1.8, 0xfff0dc],
      [0, 0, 0, 6.6, 0.04, 6.6, 0x9a5a5a],
      [0, 0.04, 0, 4.4, 0.03, 4.4, 0xe0aa4a],
      ...plant(-11.6, -10, 1.6),
      ...plant(11.6, -10, 1.6),
    ],
    pictures: [
      {
        wide: 10,
        high: 3.2,
        at: [0, 4.4, 12.86],
        yaw: PI,
        w: 150,
        h: 48,
        draw: sheet(150, 48, "#3a1f3c", [
          ["TONIGHT", 8, 6, 9, "#ffcf8a"],
          ["Honors & awards", 8, 18, 14, "#fff4e0"],
          ["One performer. No intermission.", 8, 36, 7, "#fb9cb0"],
        ]),
      },
    ],
  })
// ---------------------------------------------------- Bowling, Union South
export const LANE = { from: -5, to: 12.4, wide: 1.5, x: 0 }
const bowling = () =>
  fit({
    id: "bowling",
    name: "Union South, downstairs",
    door: [-1936, 281],
    label: "Go bowling at Union South",
    out: PI / 2,
    words: "Seven lanes under the union. The shoes are size whatever’s left.",
    w: 22,
    l: 32,
    h: 6,
    wall: 0x2a2150,
    dado: 0x453a78,
    tiles: [0x5a3f6a, 0x523a62],
    dark: true,
    solids: [
      [0, 6.2, 22, 21.6],
      [-8.6, -8.4, 3.6, 2.8],
      [8.4, -9.4, 4.4, 1.8],
      [2.9, -5.6, 1.1, 1.6],
    ],
    spots: [
      { at: [0, -5.6], r: 3, label: "Bowl ten frames", act: "play:lanes" },
    ],
    folk: [
      {
        at: [8.4, -10.6],
        face: 0,
        seed: 44,
        name: "Shoes",
        say: ["These are the only pair left. They’re both lefts."],
      },
      { at: [-6, -5.9], face: 0, seed: 55, wave: true },
      { at: [-8.6, -9.9], face: 0, seed: 17, seat: true },
    ],
    bits: [
      // Lanes, gutters, and light down each side.
      ...Array.from({ length: 7 }, (_, i): Bit[] => {
        const x = (i - 3) * 3
        return [
          [x, 0, 4, 1.9, 0.1, 18, i === 3 ? 0xe8b878 : 0xc99a62, 0.12],
          [x - 1.25, 0, 4, 0.5, 0.04, 18, ink],
          [x + 1.25, 0, 4, 0.5, 0.04, 18, ink],
          [x - 1.5, 0, 4, 0.1, 0.16, 18, i % 2 ? 0x7addd6 : 0xfb829c, 1],
          ...[-0.5, 0, 0.5].map((u): Bit => [
            x + u,
            0.1,
            0.4 + abs(u) * -0.8,
            0.14,
            0.02,
            0.4,
            dim,
          ]),
          // Everybody else's pins.
          ...(i === 3
            ? []
            : [0, 1, 2].flatMap((r) =>
                Array.from({ length: r + 2 }, (_, k): Bit => [
                  x + (k - (r + 1) / 2) * 0.36,
                  0.1,
                  11.2 + r * 0.36,
                  0.18,
                  0.62,
                  0.18,
                  (i * 3 + r + k) % 4 ? 0xfff6ec : 0x2a2150,
                  0.3,
                ]),
              )),
        ]
      }).flat(),
      [0, 2.4, 13, 22, 3.6, 0.4, 0x1a1433],
      ...Array.from({ length: 22 }, (_, i): Bit => [
        -10.5 + i,
        2.2,
        12.7,
        0.5,
        0.2,
        0.2,
        [0xfb829c, 0xffd04a, 0x7addd6][i % 3],
        1,
      ]),
      // The ball return, with a rack of balls.
      [2.9, 0, -5.6, 0.9, 0.9, 1.4, 0x453a78],
      ...[0, 1, 2, 3].map((i): Bit => [
        2.7 + (i % 2) * 0.44,
        0.9,
        -6 + floor(i / 2) * 0.6,
        0.4,
        0.4,
        0.4,
        [red, 0x4a90e2, 0xffd04a, 0x2f8060][i],
        0.3,
      ]),
      ...table(-8.6, -8.4, 0x7addd6),
      [8.4, 0, -9.4, 4.2, 1.6, 1.4, 0x453a78],
      [8.4, 1.6, -9.4, 4.4, 0.16, 1.7, 0xfb829c, 0.5],
      ...Array.from({ length: 12 }, (_, i): Bit => [
        6.8 + (i % 6) * 0.64,
        2.4 + floor(i / 6) * 0.8,
        -10.4,
        0.44,
        0.3,
        0.6,
        i % 3 ? red : 0x2f62a8,
        0.3,
      ]),
      [0, 5.7, -8, 18, 0.12, 0.2, 0xfb829c, 1],
      [0, 5.7, -4, 18, 0.12, 0.2, 0x7addd6, 1],
      [0, 5.7, 2, 18, 0.12, 0.2, 0x8f6bd8, 1],
    ],
    pictures: [
      {
        wide: 20,
        high: 2.8,
        at: [0, 4.2, 12.76],
        yaw: PI,
        w: 260,
        h: 36,
        draw: sheet(
          260,
          36,
          "#1a1433",
          [["ON WISCONSIN", 74, 9, 16, "#ffd04a"]],
          (c) => {
            for (let i = 0; i < 60; i++) {
              c.fillStyle = ["#fb829c", "#7addd6", "#8f6bd8"][i % 3]
              c.fillRect((i * 53) % 260, (i * 29) % 36, 2, 2)
            }
          },
        ),
      },
    ],
  })
// ------------------------------------------------------- State Street shops
const trades: Record<string, Trade> = {}
const say = (t: Trade, names: string) =>
  names.split(",").forEach((n) => (trades[n] = t))
say(
  "wear",
  "SINGLESTITCH,HIGH CROWD,JAZZMAN,TJIKKO,RAGSTOCK,TEAMOJI,URBAN,RAYGUN,AUGUST,ZODICA",
)
say(
  "gifts",
  "PINEBOX,GOODMANS,ANTHOLOGY,SOAP OPERA,SEE,ART GECKO,PRINCESS,BSIDE,MIMOSA,THE GUILD,DESIGN TEAM,DANK",
)
say(
  "sweet",
  "KILWINS,CUPCAKES,CHOCOLATE,INSOMNIA,MOCHI,CHEESE MART,LITTLE SWEET,WAKE N BAKE",
)
say(
  "bar",
  "CIELO,PAULS,BOTANIST,BADGER LIQUOR,LOUNGE,WHISKEY JACKS,MONDAYS,CITY BAR,COMEDY,MACKESEYS,STATE BRATS,HAWKS,DOUBLE TAP,RED SHED",
)
say("grocery", "FRESH MARKET,STOP AND SHOP,TARGET,WALGREENS,7 ELEVEN,TRIANGLE")
say(
  "coffee",
  "COFFEE,COLECTIVO,CAFE,MED CAFE,FAIR TRADE,PURE GREEN,CASTLE DOYLE",
)
const proper: Record<string, string> = {
  "IANS PIZZA": "Ian’s Pizza",
  "CHEESE MART": "The cheese mart",
  "CASTLE DOYLE": "Castle & Doyle",
  COMEDY: "Comedy on State",
  PAULS: "Paul’s",
  GOODMANS: "Goodman’s",
  MACKESEYS: "Mackesey’s",
  MONDAYS: "Monday’s",
  "WAKE N BAKE": "Wake-n-Bakery",
  "7 ELEVEN": "7-Eleven",
  "NAF NAF": "Naf Naf",
  "JIMMY JOHNS": "Jimmy John’s",
  "RAISING CANES": "Raising Cane’s",
  "WHISKEY JACKS": "Whiskey Jack’s",
  CHOCOLATE: "The chocolate shop",
  COFFEE: "The coffee shop",
  NOODLES: "The noodle place",
  NOODLE: "The other noodle place",
  SALADS: "The salad place",
  CUPCAKES: "The cupcake shop",
  LOUNGE: "The lounge",
  BISTRO: "The bistro",
  KITCHEN: "The kitchen",
  DELI: "The deli",
  CAFE: "The café",
  URBAN: "Urban Outfitters",
  "STATE BRATS": "State Street Brats",
  RAYGUN: "Raygun",
  "MED CAFE": "The Med Café",
  PRINCESS: "The princess shop",
  SEE: "The eyeglass shop",
}
export const called = (name: string) =>
  proper[name] ??
  name.toLowerCase().replace(/(^|\s)[a-z]/g, (c) => c.toUpperCase())
const lines: Record<Trade, string[]> = {
  food: [
    "Smells like you should order something.",
    "The lunch line moved. You’re next.",
    "Somebody left half a sandwich. It’s a trap.",
  ],
  coffee: [
    "Every outlet is taken. Of course it is.",
    "Finals week, every week.",
    "It’s warmer in here than outside, which isn’t saying much.",
  ],
  wear: [
    "Everything comes in red.",
    "The fitting room has a mirror that lies.",
    "You already own three of these.",
  ],
  gifts: [
    "Look with your eyes.",
    "Something in here is exactly right for your aunt.",
    "It all fits in a carry-on. Barely.",
  ],
  sweet: [
    "You came in for one. Nobody leaves with one.",
    "Samples count as research.",
    "The case is fogged up from people looking.",
  ],
  bar: [
    "Quiet before five. Not quiet after.",
    "Somebody is about to start singing.",
    "The good table is open. Move fast.",
  ],
  grocery: [
    "In and out in two minutes. Sure.",
    "The noodles are where the noodles always are.",
    "They moved the milk again.",
  ],
  hotel: [
    "The elevator is always on the other floor.",
    "Game weekends have been full since March.",
    "Somebody is asleep on the good couch.",
  ],
  bank: [
    "The pen is on a chain. The pen has always been on a chain.",
    "Nice and quiet. Suspiciously quiet.",
    "They have lollipops. You’re allowed one.",
  ],
  salon: [
    "Everybody in here knows everybody’s business.",
    "It’ll grow back.",
    "The mirror adds ten years or takes off ten. Depends on the day.",
  ],
  gym: [
    "January is coming. Get your spot now.",
    "Wipe it down when you’re done.",
    "Somebody has been on that bench for forty minutes.",
  ],
  office: [
    "The coffee is free, and tastes it.",
    "This could have been an email.",
    "Somebody left a very passive note on the fridge.",
  ],
}
const menus: Record<Trade, [string, string][]> = {
  food: [
    ["Slice", "4"],
    ["Bowl", "9"],
    ["Curds", "6"],
  ],
  coffee: [
    ["Drip", "3"],
    ["Mocha", "5"],
    ["Muffin", "4"],
  ],
  wear: [
    ["Tees", "22"],
    ["Hoodies", "48"],
    ["Hats", "18"],
  ],
  gifts: [
    ["Cards", "5"],
    ["Mugs", "14"],
    ["Candles", "16"],
  ],
  sweet: [
    ["Scoop", "4"],
    ["Fudge", "7"],
    ["Truffle", "2"],
  ],
  bar: [
    ["Root beer", "4"],
    ["Curds", "8"],
    ["Pretzel", "7"],
  ],
  grocery: [
    ["Milk", "4"],
    ["Ramen", "1"],
    ["Batteries", "9"],
  ],
  // Off State Street only, where no prices go up.
  hotel: [],
  bank: [],
  salon: [],
  gym: [],
  office: [],
}
// What somebody walks out with.
export const buys: Record<Trade, [string, Bit[]][]> = {
  food: [
    [
      "a slice",
      [
        [0, 0, 0, 0.5, 0.08, 0.5, 0xe0a050],
        [0, 0.08, 0, 0.42, 0.05, 0.42, 0xffd04a, 0.2],
        [0.08, 0.12, 0.05, 0.12, 0.04, 0.12, red],
      ],
    ],
  ],
  coffee: [
    [
      "a coffee",
      [
        [0, 0, 0, 0.26, 0.42, 0.26, 0xfff4e0],
        [0, 0.12, 0, 0.29, 0.16, 0.29, 0x8a5636],
        [0, 0.42, 0, 0.3, 0.07, 0.3, ink],
      ],
    ],
  ],
  wear: [
    [
      "a bag of something red",
      [
        [0, 0, 0, 0.5, 0.56, 0.26, red, 0.1],
        [0, 0.56, 0, 0.28, 0.16, 0.05, 0xffffff],
      ],
    ],
  ],
  gifts: [
    [
      "something wrapped",
      [
        [0, 0, 0, 0.44, 0.4, 0.44, 0x7addd6, 0.1],
        [0, 0, 0, 0.12, 0.42, 0.46, 0xffd04a, 0.2],
        [0, 0, 0, 0.46, 0.42, 0.12, 0xffd04a, 0.2],
      ],
    ],
  ],
  sweet: [
    [
      "a cone",
      [
        [0, 0, 0, 0.18, 0.34, 0.18, 0xd8a060],
        [0, 0.34, 0, 0.36, 0.3, 0.36, 0xfb9cb0, 0.2],
        [0, 0.62, 0, 0.26, 0.2, 0.26, 0xfff4e0, 0.2],
      ],
    ],
  ],
  bar: [
    [
      "a root beer",
      [
        [0, 0, 0, 0.26, 0.44, 0.26, 0xb8703a, 0.2],
        [0, 0.44, 0, 0.3, 0.1, 0.3, 0xfff4e0, 0.2],
      ],
    ],
  ],
  grocery: [
    [
      "a bag of groceries",
      [
        [0, 0, 0, 0.44, 0.56, 0.32, 0xc99a62],
        [0.1, 0.5, 0, 0.1, 0.34, 0.1, leaf],
        [-0.1, 0.5, 0, 0.12, 0.2, 0.12, red],
      ],
    ],
  ],
  hotel: [
    [
      "a mint off the desk",
      [
        [0, 0, 0, 0.3, 0.1, 0.3, 0x9fe0b8, 0.3],
        [0, 0.02, 0, 0.44, 0.05, 0.12, 0xfff4e0],
      ],
    ],
  ],
  bank: [
    [
      "a lollipop",
      [
        [0, 0, 0, 0.05, 0.4, 0.05, 0xfff4e0],
        [0, 0.36, 0, 0.32, 0.3, 0.14, red, 0.3],
      ],
    ],
  ],
  salon: [
    [
      "a good comb",
      [
        [0, 0.16, 0, 0.6, 0.1, 0.06, ink],
        [0, 0, 0, 0.5, 0.16, 0.03, ink],
      ],
    ],
  ],
  gym: [
    [
      "a cold water",
      [
        [0, 0, 0, 0.22, 0.44, 0.22, 0x9fd4f0, 0.4],
        [0, 0.44, 0, 0.12, 0.1, 0.12, 0x3f7fc8],
      ],
    ],
  ],
  office: [
    [
      "a free pen",
      [
        [0, 0.08, 0, 0.6, 0.07, 0.07, 0x3f7fc8, 0.2],
        [0.3, 0.08, 0, 0.1, 0.05, 0.05, ink],
      ],
    ],
  ],
}
const asides = [
  "Student discount? You had me at student.",
  "Cold out there? It’s always cold out there.",
  "You just missed the rush. The next one’s in four minutes.",
  "Cash, card or football tickets.",
  "You look like somebody who found a chair. There are twelve out there.",
  "If you see Bucky, tell him he still has a tab.",
  "They say this street’s been closed to cars since the seventies. They say that a lot.",
  "Tell your friends. Tell your enemies too, we’re not picky.",
]
// Where what you walk out with is free.
const GIVEN: Trade[] = ["hotel", "bank", "office"]
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0")
// Everybody with a sign up off State Street, by what they do.
const FRONTS: Record<Trade, string> = {
  food: "FRESHFIN,CHEBA HUT,FUGU,LOS GEMELOS,MIZUNO SUSHI,MAC AND CHEESE,AMISTO,CASETTA,GRAZE,DELMONICOS,DRAPER BROTHERS,HERITAGE,BELAIR CANTINA,OZ BY OZ,JALISCO,MARIGOLD,OSTERIA PAPAVERO,CANTEEN,TORNADO,CENTO,BUTTERBIRD,FABIOLAS,NAMS NOODLE,SOLS,MILIOS",
  coffee:
    "NEW HERE COFFEE,BARRIQUES,BRADBURYS,COLECTIVO,WONDERSTATE,STARBUCKS,ANCORA,JUICY ORGANICS,PURE GREEN,STELLAS BAKERY,INDIE COFFEE,GOTHAM BAGELS",
  wear: "DGX,FONTANA,COMFORT FUEL",
  gifts:
    "FOUR STAR VIDEO,THE FLOWER SHOPPE,ZODICA,LAKE CITY BOOKS,BROWNHOUSE,BILLS KEY SHOP,SO SIMPLE,TUTTO",
  sweet: "CANDINAS,GOOD NEWS",
  bar: "CHIN UP,COOPERS TAVERN,SETTLE DOWN,SHAMROCK,GAMMA RAY,MADURO,THE RIGBY,ARGUS,PLAIN SPOKE,YOUNG BLOOD,WOOFS,DVINO,MOON BAR,MERCHANT,ENO VINO,THE IVORY ROOM",
  grocery: "WALGREENS",
  hotel: "",
  bank: "",
  salon: "",
  gym: "",
  office: "",
}
// The ones placed from a list of addresses carry their own trade.
for (const { sign, trade } of venues)
  if (trade) FRONTS[trade] += (FRONTS[trade] && ",") + sign
const slug = (sign: string) => sign.toLowerCase().replace(/\s/g, "-")
const fronts = (Object.keys(FRONTS) as Trade[]).flatMap((t) =>
  FRONTS[t]
    .split(",")
    .filter(Boolean)
    .map((sign) => ({ sign, t })),
)
const frontRoom = (sign: string, t: Trade, i: number): Room => {
  const v = venues.find((v) => v.sign === sign)!,
    [x, z, out] = sills[sign]
  return storeRoom(
    {
      id: "front-" + slug(sign),
      name: v.name,
      sign,
      band: v.band,
      ink: v.ink ?? 0xfff6e6,
      t,
      door: [x, z],
      out,
      wide: (v.wide ?? 8) > 12,
    },
    i,
  )
}
const served: Record<string, Trade> = {
  "bar-michelangelos": "coffee",
  "bar-ians-pizza": "food",
  "bar-greenbush": "food",
  "bar-bookstore": "gifts",
}
export const tradeOf = (id: string): Trade =>
  served[id] ??
  fronts.find((f) => id === "front-" + slug(f.sign))?.t ??
  (id.startsWith("bar-") ? "bar" : null) ??
  trades[id.slice(5).replace(/-/g, " ")] ??
  "food"
function counter(z: number, w: number, tone: number, front = honey): Bit[] {
  return [
    [0, 0, z, w, 1.5, 1.2, front],
    [0, 0.2, z - 0.62, w - 0.4, 1, 0.08, tone, 0.15],
    [0, 1.5, z, w + 0.3, 0.16, 1.5, 0xfff0dc],
    [w * 0.32, 1.66, z, 0.8, 0.6, 0.6, ink],
    [w * 0.32, 2, z - 0.32, 0.6, 0.3, 0.06, 0x7addd6, 0.9],
  ]
}
type Store = {
  id: string
  name: string
  // What its sign says, and its colors.
  sign: string
  band: number
  ink: number
  t: Trade
  door: [number, number]
  out: number
  wide?: boolean
}
const shopRoom = (i: number): Room => {
  const s = shops[i],
    x = (s.from + s.to) / 2
  return storeRoom(
    {
      id: "shop-" + s.name.toLowerCase().replace(/\s/g, "-"),
      name: called(s.name),
      sign: s.name,
      band: s.band,
      ink: s.ink,
      t: trades[s.name] ?? "food",
      door: [x, stateLine(x) + s.side * 9],
      out: s.side < 0 ? 0 : PI,
      wide: abs(s.to - s.from) > 24,
    },
    i,
  )
}
function storeRoom(s: Store, i: number): Room {
  const { id, name, t } = s,
    big = t === "grocery" || !!s.wide,
    w = big ? 18 : 13,
    l = big ? 22 : 17,
    h = 5.6,
    back = l / 2 - 2.6,
    // Pale walls with a little of the sign's colour in them.
    soft = [16, 8, 0].reduce(
      (n, k) =>
        n |
        (Math.round(((s.band >> k) & 255) * 0.24 + 0xe0 * 0.76 - k * 0.6) << k),
      0,
    ),
    bits: Bit[] = [],
    solids: Solid[] = [],
    made = counterOf(id, t, "")
  const goods = [
    s.band,
    0xffd04a,
    0x7addd6,
    0xfb829c,
    0xfff4e0,
    0x8f6bd8,
    0x4a90e2,
    0x4f9e68,
  ]
  bits.push(...counter(back, w - 5, s.band))
  // What they make, on stands along the counter under a warm light.
  made.always.forEach((d, k) => {
    const x = -w / 2 + 3.6 + k * 1.25
    if (x > w * 0.32 - 1.7) return
    bits.push(
      [x, 1.66, back - 0.1, 0.62, 0.05, 0.62, 0xfff4e0],
      ...d.bits().map((b): Bit => {
        const q = [...b] as unknown as Bit
        q[0] = x + b[0] * 0.62
        q[1] = 1.71 + b[1] * 0.62
        q[2] = back - 0.1 + b[2] * 0.62
        q[3] *= 0.62
        q[4] *= 0.62
        q[5] *= 0.62
        return q
      }),
      [x, 5.1, back - 0.1, 0.05, h - 5.1, 0.05, ink],
      [x, 4.9, back - 0.1, 0.5, 0.24, 0.5, s.band, 0.3],
      [x, 4.84, back - 0.1, 0.34, 0.07, 0.34, 0xfff2c0, 1],
    )
  })
  solids.push([0, back, w - 4.6, 1.6])
  if (t === "food" || t === "coffee") {
    const spots: [number, number][] = [
      [-w / 2 + 2.6, -3.4],
      [w / 2 - 2.6, -3.4],
      [-w / 2 + 2.6, 1],
      [w / 2 - 2.6, 1],
    ]
    spots.forEach(([a, b], k) => {
      bits.push(...table(a, b, k % 2 ? s.band : honey))
      bits.push(...pendant(a, b, h, s.band))
      solids.push([a, b, 3.4, 3.4])
      if ((k + i) % 3 === 0)
        bits.push(
          [a, 1.36, b, 0.8, 0.06, 0.8, 0xfff4e0],
          [a, 1.42, b, 0.5, 0.12, 0.5, 0xe0a050],
        )
    })
    bits.push(...plant(-w / 2 + 1.2, -l / 2 + 1.4), ...plant(w / 2 - 1.2, back))
    solids.push([-w / 2 + 1.2, -l / 2 + 1.4, 1, 1], [w / 2 - 1.2, back, 1, 1])
    if (t === "coffee")
      bits.push(
        [-1.6, 1.66, back, 1.6, 1, 0.8, 0xb8b0c8],
        [-1.6, 2.66, back, 1.2, 0.3, 0.6, red, 0.2],
        [-1.6, 1.8, back - 0.42, 1.2, 0.3, 0.1, ink],
      )
    else
      bits.push(
        [-1.4, 1.66, back, 2.6, 0.7, 0.8, 0xbfe0ff, 0.25],
        ...[0, 1, 2, 3].map((k): Bit => [
          -2.3 + k * 0.6,
          1.7,
          back - 0.1,
          0.44,
          0.3,
          0.5,
          [0xe0a050, 0xffd04a, 0xc06a3a, 0x7ec850][k],
          0.2,
        ]),
      )
  } else if (t === "wear") {
    for (const sx of [-1, 1])
      for (const z of [-3.6, 0.6]) {
        const a = sx * (w / 2 - 3.4)
        bits.push(
          [a, 2, z, 3, 0.1, 0.1, 0xcfc8de, 0.2],
          [a - 1.4, 0, z, 0.1, 2, 0.1, 0xcfc8de],
          [a + 1.4, 0, z, 0.1, 2, 0.1, 0xcfc8de],
          ...Array.from({ length: 9 }, (_, k): Bit => [
            a - 1.2 + k * 0.3,
            0.7,
            z,
            0.2,
            1.3,
            0.9,
            [red, 0xfff4e0, s.band, 0x3a4a8a, red, 0x8a8498][(k * 3 + i) % 6],
            0.05,
          ]),
        )
        solids.push([a, z, 3.2, 1.2])
      }
    bits.push(
      ...shelf(-w / 2 + 0.5, back - 3, 3.4, 1, goods, 4, i),
      ...shelf(w / 2 - 0.5, back - 3, 3.4, -1, goods, 4, i + 3),
      // A dummy in the good sweater.
      [0, 0, -2, 0.9, 0.3, 0.9, 0xfff0dc],
      [0, 0.3, -2, 0.4, 0.9, 0.4, 0x364274],
      [0, 1.2, -2, 0.9, 1, 0.5, red, 0.1],
      [0, 1.5, -2.28, 0.4, 0.4, 0.05, 0xffffff, 0.3],
      [0, 2.3, -2, 0.4, 0.5, 0.4, 0xe8dccb],
    )
    solids.push(
      [-w / 2 + 0.5, back - 3, 1.2, 3.6],
      [w / 2 - 0.5, back - 3, 1.2, 3.6],
      [0, -2, 1.1, 1.1],
    )
  } else if (t === "gifts" || t === "grocery") {
    const rows = t === "grocery" ? [-5.6, -1.9, 1.9, 5.6] : [-w / 2 + 0.5]
    rows.forEach((a, k) => {
      const long = l - 8.4
      bits.push(...shelf(a, -0.6, long, k % 2 ? -1 : 1, goods, 4, i + k))
      if (t === "grocery")
        bits.push(...shelf(a, -0.6, long, k % 2 ? 1 : -1, goods, 4, i + k + 5))
      solids.push([a, -0.6, 1.2, long + 0.2])
    })
    if (t === "gifts") {
      bits.push(...shelf(w / 2 - 0.5, -0.6, l - 8.4, -1, goods, 4, i + 2))
      solids.push([w / 2 - 0.5, -0.6, 1.2, l - 8.2])
      bits.push(
        [0, 0, -1, 3, 1.1, 2.4, honey],
        ...Array.from({ length: 12 }, (_, k): Bit => [
          -1.1 + (k % 4) * 0.74,
          1.1,
          -1.7 + floor(k / 4) * 0.7,
          0.4,
          0.3 + ((k * 5) % 4) * 0.12,
          0.4,
          goods[(k + i) % goods.length],
          0.2,
        ]),
      )
      solids.push([0, -1, 3.2, 2.6])
    } else bits.push([w / 2 - 0.5, 0, back - 2, 0.9, 3.4, 3.6, 0xbfe0ff, 0.5])
  } else if (
    t === "hotel" ||
    t === "bank" ||
    t === "salon" ||
    t === "gym" ||
    t === "office"
  ) {
    const made = suite(t, w, l, h, back, s.band, i)
    bits.push(...made.bits)
    solids.push(...made.solids)
  } else if (t === "sweet") {
    // The case, and jars to the ceiling.
    bits.push(
      [0, 1.66, back - 0.1, w - 6, 0.9, 1, 0xd8ecff, 0.25],
      ...Array.from({ length: 10 }, (_, k): Bit => [
        -w / 2 + 3.7 + k * ((w - 7.4) / 9),
        1.7,
        back - 0.3,
        0.5,
        0.36,
        0.6,
        [0xfb9cb0, 0x6a3a2c, 0xfff4e0, 0x9fe0b8, 0xffd98a][(k + i) % 5],
        0.3,
      ]),
      ...shelf(-w / 2 + 0.5, -1.4, l - 9, 1, goods, 4, i),
      ...shelf(w / 2 - 0.5, -1.4, l - 9, -1, goods, 4, i + 4),
      ...table(-2.6, -2.6, s.band),
      ...table(2.6, 0.4, s.band),
      ...pendant(-2.6, -2.6, h, 0xfb9cb0),
      ...pendant(2.6, 0.4, h, 0xfb9cb0),
    )
    solids.push(
      [-w / 2 + 0.5, -1.4, 1.2, l - 8.8],
      [w / 2 - 0.5, -1.4, 1.2, l - 8.8],
      [-2.6, -2.6, 3.2, 3.2],
      [2.6, 0.4, 3.2, 3.2],
    )
  } else {
    // Bottles over the bar, stools along it, booths down one side.
    bits.push(
      ...Array.from({ length: 22 }, (_, k): Bit => [
        -w / 2 + 3.4 + (k % 11) * ((w - 6.8) / 10),
        2.5 + floor(k / 11) * 0.9,
        l / 2 - 0.5,
        0.24,
        0.5 + (k % 3) * 0.1,
        0.24,
        goods[(k * 3 + i) % goods.length],
        0.7,
      ]),
      [0, 2.36, l / 2 - 0.5, w - 5.6, 0.12, 0.7, oak],
      [0, 3.26, l / 2 - 0.5, w - 5.6, 0.12, 0.7, oak],
      ...[-3, -1.5, 0, 1.5, 3].flatMap((a): Bit[] => [
        [a, 0, back - 1.5, 0.16, 1, 0.16, ink],
        [a, 1, back - 1.5, 0.66, 0.16, 0.66, s.band],
      ]),
      ...[-4.4, -0.8].flatMap((z, k): Bit[] => [
        [-w / 2 + 2.2, 1.2, z, 2.4, 0.16, 1.1, honey],
        [-w / 2 + 2.2, 0, z, 0.3, 1.2, 0.3, ink],
        [-w / 2 + 2.2, 0, z - 1.2, 2.6, 0.8, 0.8, s.band],
        [-w / 2 + 2.2, 0, z + 1.2, 2.6, 0.8, 0.8, s.band],
        [-w / 2 + 2, 1.36, z, 0.26, 0.46, 0.26, 0xb8703a, 0.3],
        [w / 2 - 2.6, 1.2, z + k * 0.4, 1.5, 0.14, 1.5, honey],
        [w / 2 - 2.6, 0, z + k * 0.4, 0.2, 1.2, 0.2, ink],
      ]),
      ...pendant(-w / 2 + 2.2, -4.4, h, s.band),
      ...pendant(-w / 2 + 2.2, -0.8, h, s.band),
    )
    solids.push(
      [-w / 2 + 2.2, -2.6, 2.8, 7],
      [w / 2 - 2.6, -4.4, 1.6, 1.6],
      [w / 2 - 2.6, -0.4, 1.6, 1.6],
      [0, back - 1.5, 7, 0.8],
    )
  }
  const sign = s.band,
    dark = t === "bar"
  return fit({
    id,
    name,
    door: s.door,
    label: "",
    out: s.out,
    words: lines[t][i % lines[t].length],
    w,
    l,
    h,
    wall: dark ? 0x4a3348 : soft,
    dado: dark ? 0x3a2438 : undefined,
    tiles: dark
      ? [0x5a3a34, 0x523430]
      : t === "sweet" || t === "food"
        ? [0xbfb0a4, 0xa08c84]
        : [0x9a6a48, 0x906242],
    bits,
    solids,
    dark,
    folk: [
      {
        at: [-0.6, back + 1.3],
        face: PI,
        seed: 100 + i * 7,
        name: "Behind the counter",
        say: [asides[(i * 5) % asides.length]],
      },
      ...(t === "food" || t === "coffee"
        ? [
            {
              at: [-w / 2 + 2.6, -3.4 - 1.35] as [number, number],
              face: 0,
              seed: 200 + i * 3,
              seat: true,
            },
            {
              at: [w / 2 - 2.6, 1 - 1.35] as [number, number],
              face: 0,
              seed: 300 + i * 11,
              seat: true,
            },
          ]
        : [
            {
              at: [2.2, back - 3.2] as [number, number],
              face: 0.6,
              seed: 200 + i * 3,
            },
          ]),
    ],
    spots: [
      {
        at: [0, back - (t === "bar" ? 2.4 : 1.6)],
        r: 3,
        label: made.always.length
          ? "See the menu"
          : (GIVEN.includes(t) ? "Take " : "Buy ") + buys[t][0][0],
        act: "buy",
      },
    ],
    pictures: [
      {
        wide: 5.6,
        high: 2,
        at: [0, t === "bar" ? 4.6 : 3.7, l / 2 - 0.14],
        yaw: PI,
        w: 112,
        h: 40,
        draw: (c) => {
          c.fillStyle = hex(sign)
          c.fillRect(0, 0, 112, 40)
          c.fillStyle = hex(s.ink)
          c.textBaseline = "top"
          const text = s.sign,
            size = Math.min(15, floor(100 / (text.length * 0.62)))
          c.font = `bold ${size}px monospace`
          c.fillText(text, max(4, 56 - text.length * size * 0.301), 5)
          c.font = "8px monospace"
          // What's made here, in chalk. Real prices belong to the people who set them.
          made.always
            .filter((d) => d.name.length < 13)
            .forEach((d, k) =>
              c.fillText(d.name, 4 + (k % 2) * 56, 21 + floor(k / 2) * 9),
            )
          if (id.startsWith("front-")) return
          if (made.always.length) return
          menus[t].forEach(([n, p], k) =>
            c.fillText(n + " " + p, 4 + (k % 2) * 58, 22 + floor(k / 2) * 9),
          )
        },
      },
    ],
  })
}
const by = (id: string, line: string): Door => {
  const r = first.find((r) => r.id === id)!
  return { id, name: r.name, door: r.door, label: r.label, line, room: () => r }
}
const own = (
  make: () => Room,
  line: string,
  // Only the edges are needed until somebody opens the door.
  edges: Pick<Room, "id" | "name" | "door" | "label"> = make(),
): Door => {
  const { id, name, door, label } = edges
  return { id, name, door, label, line, room: make }
}
const built = (
  id: keyof typeof annex,
  name: string,
  door: [number, number],
  label: string,
  out: number,
  line: string,
): Door => ({
  id,
  name,
  door,
  label,
  line,
  room: () =>
    annex[id]?.() ??
    fit({
      id,
      name,
      door,
      label,
      out,
      words: line,
      w: 10,
      l: 10,
      h: 5,
      wall: 0x5a4c78,
      tiles: [oak, honey],
      solids: [],
      bits: [],
    }),
})
// State Street shops whose insides are set out from photographs, in barrooms.ts.
const inside: Record<string, string> = {
  "IANS PIZZA": "ians-pizza",
  "WHISKEY JACKS": "whiskey-jacks",
  "CITY BAR": "city-bar",
  "STATE BRATS": "brats",
  PAULS: "pauls",
  BOTANIST: "botanist",
  MONDAYS: "mondays",
  COMEDY: "comedy",
}
const pub = (id: string, as = "bar-" + id): Door => {
  const { name, door, label, line } = planOf(id)
  return {
    id: as,
    name,
    door,
    label,
    line,
    room: () => Object.assign(barroom(id), { id: as }),
  }
}
let list: Door[] | null = null
export const doors = (): Door[] =>
  (list ??= [
    ...barIds
      .filter((id) => !Object.values(inside).includes(id))
      .map((id) => pub(id)),
    ...schoolIds.filter((id) => sills[id]).map((id) => pub(id, "in-" + id)),
    ...Object.keys(stores)
      .filter((sign) => sills[sign])
      .map((sign) => pub(sign, "bar-" + slug(sign))),
    by("rotunda", "Stand under the dome and look straight up."),
    own(overture, "The lobby, with my honors on the bill tonight."),
    by("orpheum", "Now showing: every place I’ve interned."),
    own(stacks, "Green lamps, long tables, and my education."),
    by("rathskeller", "Murals, brats, and a fire that’s always on."),
    own(chapter, "Where I live. Come in, mind the pool table."),
    own(chazen, "Four of my projects, framed and lit."),
    own(lecture, "Back row of a lecture hall. My skills are on the board."),
    own(bowling, "Seven lanes. One of them is yours."),
    own(big.geology, "A mastodon, a duck-billed dinosaur and rocks that glow."),
    own(big.babcock, "About twenty flavors, all made down the hall."),
    own(kohl, "Center court, and somebody left a ball out."),
    own(big.field, "The Barn, since 1930. Volleyball lives here."),
    ...Object.values(outdoors).map((o) =>
      own(o.room, o.line, "edges" in o ? o.edges : undefined),
    ),
    own(big.veterans, "Three aircraft hang from the ceiling."),
    own(big.commons, "A wall of windows, and Lake Monona on the other side."),
    own(big.discovery, "A garden from the age of dinosaurs, indoors."),
    own(maps, "Three hundred thousand maps, and one librarian."),
    own(drill, "The drill hall, as it looked around 1904."),
    own(shannon, "Seats for 1,165, and a stage with nobody on it."),
    by("dome", "The 1881 telescope still works."),
    // These two depend on whose they are. See annex.ts.
    built(
      "cabinet",
      "Your collection, at the Chazen",
      [-1195, 84],
      "Go see your collection",
      -PI / 2,
      "Everything you’ve found, in glass cases, with a guide.",
    ),
    built(
      "den",
      "Your room, Kronshage",
      [-2497, -372.6],
      "Go up to your room",
      0,
      "A room of your own. Furnish it from the store.",
    ),
    ...shops.map((s, i): Door => {
      const x = (s.from + s.to) / 2,
        name = called(s.name)
      const id = "shop-" + s.name.toLowerCase().replace(/\s/g, "-")
      if (inside[s.name]) return { ...pub(inside[s.name], id), shop: true }
      return {
        id,
        name,
        door: [x, stateLine(x) + s.side * 9],
        label: "Go into " + name.replace(/^The /, "the "),
        line: lines[trades[s.name] ?? "food"][i % 3],
        shop: true,
        room: () => shopRoom(i),
      }
    }),
    ...fronts
      .filter(({ sign }) => sills[sign])
      .map(({ sign, t }, i): Door => {
        const { name, address } = venues.find((v) => v.sign === sign)!,
          [x, z] = sills[sign]
        return {
          id: "front-" + slug(sign),
          name,
          door: [x, z],
          label: "Go into " + name.replace(/^The /, "the "),
          line: (address ? address + ". " : "") + lines[t][i % 3],
          shop: true,
          room: () => frontRoom(sign, t, i + 90),
        }
      }),
  ])
export const doorOf = (id: string) => doors().find((d) => d.id === id)
