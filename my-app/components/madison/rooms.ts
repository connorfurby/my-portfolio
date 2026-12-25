import type { World } from "./outdoors"
import type { Bit } from "./engine"
import type { Ground } from "./walk"

// Four rooms that aren't part of the city model. Each one sits by itself a long
// way out over nothing, built from boxes, and you get there through a door that
// is where the real one is. x and z are metres from the middle of the room.
export type Spot = {
  at: [number, number]
  y?: number
  r: number
  label: string
  act: string
}
export type Picture = {
  wide: number
  high: number
  at: [number, number, number]
  yaw: number
  pitch?: number
  w: number
  h: number
  draw(c: CanvasRenderingContext2D, t: number): void
  live?: boolean
}
export type Folk = {
  at: [number, number]
  face: number
  seed: number
  seat?: boolean
  wave?: boolean
  name?: string
  say?: string[]
}
export type Room = {
  id: string
  name: string
  // Where the door is in the city, what it says, and which way out faces.
  door: [number, number]
  label: string
  out: number
  // Where you come in, and facing where.
  start: [number, number, number]
  bits: Bit[]
  pictures: Picture[]
  floor(x: number, z: number): number | null
  // How high the camera can go.
  lid: number
  spots: Spot[]
  words: string
  // Who is in there, and what they have to say.
  folk?: Folk[]
  // Where it stands, when that isn't with the other rooms, and what goes on in it
  // when it has no roof. See outdoors.ts.
  place?: [number, number, number]
  open?: World
  // Somewhere there is always a fire going.
  fires?: [number, number, number][]
  // Where the camera may go, when it isn't one of the four below.
  inside?(x: number, z: number): boolean
}
const { sin, cos, PI, hypot, max, floor, abs } = Math
const turnTo = (a: number) => a + PI / 2
// Boxes round a circle, long side along the wall.
const round = (
  n: number,
  r: number,
  make: (a: number, i: number) => Omit<BitAt, "a"> | null,
  from = 0,
): Bit[] =>
  Array.from({ length: n }, (_, i): Bit | null => {
    const a = from + (i / n) * PI * 2,
      b = make(a, i)
    return (
      b && [
        cos(a) * (r + (b.in ?? 0)),
        b.y,
        sin(a) * (r + (b.in ?? 0)),
        b.w,
        b.h,
        b.d,
        b.ink,
        b.glow ?? 0,
        turnTo(a),
      ]
    )
  }).filter((b): b is Bit => !!b)
type BitAt = {
  a: number
  y: number
  w: number
  h: number
  d: number
  ink: number
  glow?: number
  in?: number
}
const cream = 0xf2e4d4,
  marble = 0xd9c9c0,
  green = 0x4f7f68,
  gold = 0xe0aa4a,
  red = 0xa8283c,
  oak = 0x7a4a30,
  dim = 0x5a3426,
  lamp = 0xffe2a0,
  night = 0x14122e
// ------------------------------------------------------------------ The Capitol
const R = 17
const rotunda: Room = {
  id: "rotunda",
  name: "The Capitol rotunda",
  door: [-77.2, -7],
  label: "Go inside the Capitol",
  out: -PI / 2,
  start: [-10, 0, PI / 2],
  lid: 60,
  words:
    "The only granite dome on a state capitol in the country is over your head.",
  floor: (x, z) => (hypot(x, z) < R - 1.6 && !(hypot(x, z) < 3.4) ? 0 : null),
  spots: [
    { at: [0, 0], r: 6, label: "Look up", act: "up" },
    { at: [-15, 0], r: 3.4, label: "Back outside", act: "out" },
  ],
  bits: [
    // The floor: rings of marble with a brass rail round the opening.
    ...[...Array(9)].flatMap((_, k): Bit[] => {
      const r = 17.5 - k * 1.6
      return round(
        28,
        r - 0.8,
        (_, i) =>
          ({
            y: -0.4,
            w: (r * PI * 2) / 28 + 0.1,
            h: 0.4,
            d: 1.62,
            ink: k === 2 || k === 6 ? green : (i + k) % 2 ? cream : marble,
          }) as BitAt,
      )
    }),
    ...round(
      24,
      3.3,
      () => ({ y: 0, w: 0.9, h: 1.3, d: 0.3, ink: marble }) as BitAt,
    ),
    ...round(
      24,
      3.3,
      () =>
        ({ y: 1.3, w: 0.95, h: 0.2, d: 0.5, ink: gold, glow: 0.2 }) as BitAt,
    ),
    [0, -3.6, 0, 7, 0.2, 7, 0x8a7468],
    ...round(
      8,
      2,
      (_, i) =>
        ({
          y: -3.4,
          w: 0.5,
          h: 0.2,
          d: 0.5,
          ink: lamp,
          glow: i % 2 ? 1 : 0.6,
        }) as BitAt,
    ),
    // Four great piers and the arches between them.
    ...[0, 1, 2, 3].flatMap((q): Bit[] => {
      const a = q * (PI / 2) + PI / 4,
        x = cos(a) * (R + 0.4),
        z = sin(a) * (R + 0.4),
        t = turnTo(a)
      return [
        [x, 0, z, 12.6, 15, 3.4, cream, 0, t],
        [x * 0.9, 0, z * 0.9, 10.2, 1.6, 0.6, green, 0, t],
        ...[-3.8, -1.3, 1.3, 3.8].flatMap((u): Bit[] => {
          const px = cos(a) * (R - 1.6) - sin(a) * u,
            pz = sin(a) * (R - 1.6) + cos(a) * u
          return [
            [px, 0, pz, 1, 0.9, 1, marble, 0, t],
            [
              px,
              0.9,
              pz,
              0.72,
              11.4,
              0.72,
              u === -1.3 || u === 1.3 ? green : 0xc9a08a,
              0,
              t,
            ],
            [px, 12.2, pz, 1.1, 0.8, 1.1, gold, 0.15, t],
          ]
        }),
        [x * 0.905, 4, z * 0.905, 1.5, 5, 0.3, 0xcfe0f0, 0.25, t],
      ]
    }),
    ...[0, 1, 2, 3].flatMap((q): Bit[] => {
      const a = q * (PI / 2)
      // Each arm runs off into a lit corridor. One of them is the way out.
      return [
        ...Array.from({ length: 9 }, (_, i): Bit => {
          const u = (i - 4) / 4,
            h = 9.4 + 3.4 * Math.sqrt(max(0, 1 - u * u))
          return [
            cos(a) * (R + 0.5) - sin(a) * u * 6.6,
            h,
            sin(a) * (R + 0.5) + cos(a) * u * 6.6,
            1.7,
            15.2 - h,
            2.6,
            i % 2 ? cream : marble,
            0,
            turnTo(a),
          ]
        }),
        [
          cos(a) * (R + 12),
          -0.4,
          sin(a) * (R + 12),
          13,
          0.4,
          24,
          marble,
          0,
          turnTo(a),
        ],
        ...[-1, 1].map((s): Bit => [
          cos(a) * (R + 12) - sin(a) * s * 6.8,
          0,
          sin(a) * (R + 12) + cos(a) * s * 6.8,
          0.6,
          14,
          24,
          0xd8c4b0,
          0,
          turnTo(a),
        ]),
        [
          cos(a) * (R + 24),
          0,
          sin(a) * (R + 24),
          14,
          14,
          0.6,
          q === 2 ? 0x7a86c8 : 0x9a7a70,
          q === 2 ? 0.8 : 0,
          turnTo(a),
        ],
        [
          cos(a) * (R + 12),
          13,
          sin(a) * (R + 12),
          14,
          0.6,
          24,
          0xc8b09a,
          0,
          turnTo(a),
        ],
        ...[4, 11, 18].flatMap((d): Bit[] => [
          [
            cos(a) * (R + d),
            9.6,
            sin(a) * (R + d),
            1.2,
            1.2,
            1.2,
            lamp,
            1,
            turnTo(a),
          ],
          [
            cos(a) * (R + d),
            10.8,
            sin(a) * (R + d),
            0.12,
            2.4,
            0.12,
            gold,
            0,
            turnTo(a),
          ],
        ]),
      ]
    }),
    // The gallery, its balusters, and the drum of columns above.
    ...round(
      40,
      R,
      () => ({ y: 15, w: 2.8, h: 1.1, d: 3.4, ink: cream }) as BitAt,
    ),
    ...round(
      40,
      R - 1.4,
      () => ({ y: 16.1, w: 2.4, h: 0.2, d: 0.5, ink: marble }) as BitAt,
    ),
    ...round(
      80,
      R - 1.4,
      () => ({ y: 16.3, w: 0.34, h: 1, d: 0.34, ink: cream }) as BitAt,
    ),
    ...round(
      40,
      R - 1.4,
      () =>
        ({ y: 17.3, w: 2.5, h: 0.24, d: 0.6, ink: gold, glow: 0.15 }) as BitAt,
    ),
    ...round(
      32,
      R + 1,
      (_, i) =>
        ({
          y: 16,
          w: 3.6,
          h: 13,
          d: 0.6,
          ink: i % 2 ? 0xd2bfae : cream,
        }) as BitAt,
    ),
    ...round(
      16,
      R - 0.2,
      () => ({ y: 16, w: 1, h: 11.6, d: 1, ink: 0xc9a08a }) as BitAt,
    ),
    ...round(
      16,
      R - 0.2,
      () =>
        ({ y: 27.4, w: 1.6, h: 0.9, d: 1.5, ink: gold, glow: 0.2 }) as BitAt,
    ),
    ...round(
      16,
      R + 0.6,
      () =>
        ({ y: 18.4, w: 2, h: 7, d: 0.3, ink: 0xaec4ee, glow: 0.7 }) as BitAt,
      PI / 16,
    ),
    ...round(
      40,
      R - 0.4,
      () => ({ y: 28.3, w: 2.7, h: 1.5, d: 2.2, ink: cream }) as BitAt,
    ),
    ...round(
      48,
      R - 1.6,
      (_, i) =>
        ({
          y: 28.7,
          w: 0.6,
          h: 0.6,
          d: 0.6,
          ink: lamp,
          glow: i % 2 ? 1 : 0.7,
        }) as BitAt,
    ),
    // The dome closing in, coffer by coffer, to the painting at the top.
    ...[...Array(11)].flatMap((_, k) => {
      const t = k / 11,
        r = 6.4 + (R - 6.9) * cos(t * PI * 0.5),
        y = 29.6 + sin(t * PI * 0.5) * 15
      return round(
        28,
        r,
        (_, i) =>
          ({
            y,
            w: (r * PI * 2) / 28 + 0.2,
            h: 2.4 - t,
            d: 1.5,
            ink: (i + k) % 2 ? 0xb99a86 : k % 3 === 0 ? gold : cream,
          }) as BitAt,
      )
    }),
    ...round(
      24,
      6.4,
      () =>
        ({ y: 44.2, w: 1.8, h: 0.7, d: 0.8, ink: gold, glow: 0.5 }) as BitAt,
    ),
  ],
  pictures: [
    {
      wide: 13.6,
      high: 13.6,
      at: [0, 45.2, 0],
      yaw: 0,
      pitch: PI / 2,
      w: 96,
      h: 96,
      // Wisconsin on her throne of clouds, a flag around her, and people
      // holding up what the state is made of. After Blashfield, very loosely.
      draw(c) {
        const g = c.createRadialGradient(48, 48, 4, 48, 48, 48)
        g.addColorStop(0, "#ffe9b8")
        g.addColorStop(0.5, "#8fb6d8")
        g.addColorStop(1, "#3f5f9c")
        c.fillStyle = g
        c.fillRect(0, 0, 96, 96)
        for (let i = 0; i < 46; i++) {
          const a = i * 2.4,
            r = 14 + ((i * 37) % 30)
          c.fillStyle = ["#fff4e0", "#e8d8d0", "#c9c4dc"][i % 3]
          c.fillRect(
            floor(48 + cos(a) * r - 5),
            floor(48 + sin(a) * r - 2),
            10,
            4,
          )
        }
        const folk = (x: number, y: number, coat: string, s = 1) => {
          c.fillStyle = coat
          c.fillRect(x - 3 * s, y, 6 * s, 9 * s)
          c.fillStyle = "#e8b090"
          c.fillRect(x - 2 * s, y - 4 * s, 4 * s, 4 * s)
          c.fillStyle = "#4a3028"
          c.fillRect(x - 2 * s, y - 5 * s, 4 * s, 2 * s)
        }
        c.fillStyle = "#b8324a"
        for (let i = 0; i < 6; i++) c.fillRect(28 + i * 3, 50 + i * 2, 34, 1)
        folk(48, 38, "#fff4e0", 2)
        c.fillStyle = "#ffd04a"
        c.fillRect(44, 24, 8, 2)
        ;[
          "#4f7f68",
          "#c98a4a",
          "#7a4a8c",
          "#2f62a8",
          "#c5203a",
          "#d8a078",
        ].forEach((k, i) => {
          const a = i * (PI / 3) + 0.5
          folk(floor(48 + cos(a) * 31), floor(46 + sin(a) * 31), k)
          c.fillStyle = "#ffd04a"
          c.fillRect(floor(48 + cos(a) * 25), floor(48 + sin(a) * 25), 3, 3)
        })
      },
    },
  ],
}
// --------------------------------------------------------------- The Rathskeller
const RW = 11,
  RL = 19
const tablesAt: [number, number][] = [
  [-6, -12],
  [6, -12],
  [-6, -4],
  [6, -4],
  [-6, 4],
  [6, 4],
  [-6, 12],
]
const rathskeller: Room = {
  id: "rathskeller",
  name: "Der Rathskeller",
  door: [-1262, -219],
  label: "Go into the Rathskeller",
  out: PI,
  start: [0, -14.4, 0],
  lid: 7.4,
  words: "In 1933 this was the first public university union to sell beer.",
  floor: (x, z) =>
    abs(x) < RW - 0.8 &&
    abs(z) < RL - 0.8 &&
    !tablesAt.some(([u, v]) => abs(x - u) < 2.7 && abs(z - v) < 2.5) &&
    !(z > 14.4 && x > -2) &&
    !(x < -RW + 2.2 && abs(z) < 2.6)
      ? 0
      : null,
  spots: [
    { at: [4, 13.4], r: 3.6, label: "Order something", act: "order" },
    { at: [-8, 0], r: 3.4, label: "Warm up by the fire", act: "fire" },
    { at: [0, -17.8], r: 2.6, label: "Back to the Terrace", act: "out" },
  ],
  bits: [
    ...Array.from({ length: 12 * 20 }, (_, i): Bit => [
      -RW + 0.95 + (i % 12) * 1.84,
      -0.4,
      -RL + 0.95 + floor(i / 12) * 1.92,
      1.84,
      0.4,
      1.92,
      ((i % 12) + floor(i / 12)) % 2 ? 0x8a4a38 : 0x7a4034,
    ]),
    [0, 0, -RL - 0.3, RW * 2, 9, 0.6, 0xb89a72],
    [0, 0, RL + 0.3, RW * 2, 9, 0.6, 0xb89a72],
    [-RW - 0.3, 0, 0, 0.6, 9, RL * 2 + 1, 0xb89a72],
    [RW + 0.3, 0, 0, 0.6, 9, RL * 2 + 1, 0xb89a72],
    // Oak panelling to shoulder height.
    ...[-1, 1].flatMap((s): Bit[] => [
      [s * (RW - 0.05), 0, 0, 0.3, 3, RL * 2, dim],
      [s * (RW - 0.12), 3, 0, 0.5, 0.2, RL * 2, oak],
      ...Array.from({ length: 12 }, (_, i): Bit => [
        s * (RW - 0.24),
        0.4,
        -RL + 1.7 + i * 3.2,
        0.14,
        2.2,
        2.4,
        oak,
      ]),
    ]),
    // Vaults: ribs that spring from low piers and meet overhead.
    ...[-18, -12, -6, 0, 6, 12, 18].flatMap((z): Bit[] => [
      ...Array.from({ length: 23 }, (_, i): Bit => {
        const x = i - 11,
          y = 3 + Math.sqrt(max(0, 1 - (x / 11.6) ** 2)) * 4.4
        return [x, y, z, 1.02, 9.4 - y, 1.3, i % 2 ? 0xd8bc8c : 0xc8a878]
      }),
      [-RW + 0.4, 0, z, 1, 4.4, 1.5, 0xa88a62],
      [RW - 0.4, 0, z, 1, 4.4, 1.5, 0xa88a62],
    ]),
    // The plaster between them, a step higher.
    ...Array.from({ length: 23 }, (_, i): Bit => {
      const x = i - 11,
        y = 3.9 + Math.sqrt(max(0, 1 - (x / 11.6) ** 2)) * 4.4
      return [x, y, 0, 1.02, 9.4 - y, RL * 2 + 1, 0xe0c89a]
    }),
    // The long tables, carved up by ninety years of students.
    ...tablesAt.flatMap(([x, z], k): Bit[] => [
      [x, 1.35, z, 4.4, 0.24, 2, k % 2 ? oak : 0x8a5636],
      [x - 1.7, 0, z, 0.3, 1.35, 1.5, dim],
      [x + 1.7, 0, z, 0.3, 1.35, 1.5, dim],
      [x, 0.75, z - 1.7, 4.2, 0.2, 0.7, oak],
      [x, 0.75, z + 1.7, 4.2, 0.2, 0.7, oak],
      [x - 1.6, 0, z - 1.7, 0.2, 0.75, 0.5, dim],
      [x + 1.6, 0, z - 1.7, 0.2, 0.75, 0.5, dim],
      [x - 1.6, 0, z + 1.7, 0.2, 0.75, 0.5, dim],
      [x + 1.6, 0, z + 1.7, 0.2, 0.75, 0.5, dim],
      [x - 0.9 + (k % 3) * 0.5, 1.59, z - 0.3, 0.34, 0.6, 0.34, 0xffb03c, 0.3],
      [x - 0.9 + (k % 3) * 0.5, 2.19, z - 0.3, 0.36, 0.14, 0.36, 0xfff4e0, 0.3],
      [x + 0.8, 1.59, z + 0.3, 0.9, 0.12, 0.7, 0xfff4e0],
      [x + 0.8, 1.71, z + 0.3, 0.6, 0.16, 0.24, 0xc06a3a],
      // A lamp over each.
      [x, 5.6, z, 0.1, 2.4, 0.1, 0x3a2a24],
      [x, 5, z, 1.5, 0.6, 1.5, 0xc5203a, 0.25],
      [x, 4.86, z, 1.1, 0.16, 1.1, lamp, 1],
    ]),
    // The fireplace.
    [-RW + 0.8, 0, 0, 1.8, 5.4, 5.6, 0x8a7a72],
    [-RW + 1.75, 0, 0, 0.3, 2.8, 3.2, 0x1c1220],
    [-RW + 1.8, 0.1, 0, 0.6, 0.4, 2.2, dim],
    [-RW + 1.9, 0.4, -0.4, 0.3, 1.1, 0.7, 0xff9a4a, 1],
    [-RW + 1.9, 0.4, 0.4, 0.3, 0.8, 0.6, 0xffd04a, 1],
    [-RW + 1.8, 3.6, 0, 0.8, 0.3, 6, oak],
    // The bar: taps, glasses, a menu.
    [4, 0, 15.3, 11, 1.7, 1.2, dim],
    [4, 1.7, 15.3, 11.4, 0.2, 1.6, 0x9a6240],
    ...[0, 1.2, 2.4, 3.6].flatMap((u, i): Bit[] => [
      [2.2 + u, 1.9, 15.6, 0.22, 1, 0.22, 0xcfc8de],
      [
        2.2 + u,
        2.8,
        15.5,
        0.26,
        0.8,
        0.26,
        [0xc5203a, 0xffd04a, 0x2f8060, 0x4a90e2][i],
        0.4,
      ],
    ]),
    ...Array.from({ length: 16 }, (_, i): Bit => [
      -0.6 + (i % 8) * 1.2,
      2.6 + floor(i / 8) * 1.2,
      18.6,
      0.5,
      0.7,
      0.4,
      [0x7addd6, 0xffb03c, 0x8f6bd8, 0xc5203a][i % 4],
      0.4,
    ]),
    [4, 2.4, 18.7, 10.4, 0.16, 0.7, oak],
    [4, 3.6, 18.7, 10.4, 0.16, 0.7, oak],
    [0, 0, -RL + 0.05, 3.2, 4.4, 0.4, 0x2c2a4e],
    [0, 0.3, -RL + 0.3, 2.6, 3.8, 0.1, 0x7a86c8, 0.7],
  ],
  pictures: [
    {
      wide: 9,
      high: 2.4,
      at: [4, 6, 18.5],
      yaw: PI,
      w: 108,
      h: 28,
      draw: (c) => menu(c),
    },
    ...[-9, 9].flatMap((z): Picture[] => [
      {
        wide: 5,
        high: 2.2,
        at: [RW - 0.35, 5, z],
        yaw: -PI / 2,
        w: 60,
        h: 26,
        draw: (c) => fresco(c, z),
      },
      {
        wide: 5,
        high: 2.2,
        at: [-RW + 0.35, 5, z],
        yaw: PI / 2,
        w: 60,
        h: 26,
        draw: (c) => fresco(c, z + 40),
      },
    ]),
  ],
}
function menu(c: CanvasRenderingContext2D) {
  c.fillStyle = "#1c2a28"
  c.fillRect(0, 0, 108, 28)
  c.fillStyle = "#fff4e0"
  c.font = "8px monospace"
  c.fillText("BRATS  4", 5, 10)
  c.fillText("CURDS  5", 5, 20)
  c.fillText("BABCOCK ICE", 52, 10)
  c.fillStyle = "#ffcf8a"
  c.fillText("CREAM  3", 52, 20)
  c.fillStyle = "#fb829c"
  c.fillRect(98, 13, 5, 5)
  c.fillStyle = "#d8a078"
  c.fillRect(99, 18, 3, 5)
}
// Merry people with steins, the way the old walls have them.
function fresco(c: CanvasRenderingContext2D, seed: number) {
  c.fillStyle = "#d8bc8c"
  c.fillRect(0, 0, 60, 26)
  c.strokeStyle = "#7a4a30"
  c.strokeRect(1.5, 1.5, 57, 23)
  for (let i = 0; i < 4; i++) {
    const x = 8 + i * 13 + (abs(seed * (i + 1)) % 3)
    c.fillStyle = ["#7a3a3a", "#3f5f4c", "#4a4470", "#8a5a30"][
      (i + abs(seed)) % 4
    ]
    c.fillRect(x, 13, 7, 9)
    c.fillStyle = "#e0a888"
    c.fillRect(x + 1, 8, 5, 5)
    c.fillStyle = "#4a3028"
    c.fillRect(x, 6, 7, 2)
    c.fillStyle = "#ffcf6a"
    c.fillRect(x + 7, 13, 3, 4)
  }
}
// ------------------------------------------------------------------ The Orpheum
const OW = 15,
  slope = (z: number) => max(0, (z + 4) * 0.13)
const orpheum: Room = {
  id: "orpheum",
  name: "The Orpheum",
  door: [-376.5, -16.5],
  label: "See what’s playing",
  out: 0,
  start: [0, 20, PI],
  lid: 15,
  words: "It opened in 1927 as a movie palace. Sit anywhere.",
  floor: (x, z) =>
    abs(x) < OW - 1 &&
    z > -9.4 &&
    z < 25 &&
    (abs(x) < 1.8 || abs(x) > OW - 3.2 || z > 21 || z < -5.4)
      ? slope(z)
      : null,
  spots: [
    { at: [0, -7], r: 6, label: "Open internships", act: "internships" },
    { at: [0, 24], r: 2.6, label: "Back to State Street", act: "out" },
  ],
  bits: [
    ...Array.from({ length: 18 }, (_, i): Bit => {
      const z = -9 + i * 2
      return [
        0,
        slope(z) - 1.4,
        z,
        OW * 2,
        1.4,
        2.02,
        i % 2 ? 0x6a2438 : 0x5e2034,
      ]
    }),
    ...Array.from({ length: 16 }, (_, i): Bit => [
      0,
      slope(-7.9 + i * 2) + 0.01,
      -8 + i * 2,
      3,
      0.05,
      2,
      0xa8283c,
    ]),
    [-OW - 0.3, -1, 8, 0.6, 18, 36, 0x4a2438],
    [OW + 0.3, -1, 8, 0.6, 18, 36, 0x4a2438],
    [0, -1, 26.3, OW * 2, 18, 0.6, 0x4a2438],
    [0, 15.6, 8, OW * 2 + 1, 0.6, 37, 0x3a1c30],
    // Rows of seats, thirteen deep, with aisles either side and up the middle.
    ...Array.from({ length: 13 }, (_, r): Bit[] => {
      const z = -3.6 + r * 1.9,
        y = slope(z)
      return [-1, 1].flatMap((s) =>
        Array.from({ length: 7 }, (_, i): Bit[] => {
          const x = s * (2.7 + i * 1.38)
          return [
            [x, y, z, 1.16, 0.75, 0.9, 0x8a1f34],
            [
              x,
              y + 0.6,
              z + 0.52,
              1.16,
              1.15,
              0.24,
              (i + r) % 9 ? 0xb8324a : 0xc94a5c,
            ],
          ]
        }).flat(),
      )
    }).flat(),
    // The stage and its gilded frame.
    [0, 0, -12, OW * 2, 1.7, 5, 0x6a3a28],
    [0, 1.7, -14.6, 23, 12, 0.4, 0x120c1c],
    ...[-1, 1].flatMap((s): Bit[] => [
      [s * 12.6, 0, -10.6, 2.2, 14, 1.8, gold, 0.12],
      [s * 13.9, 0, -10.8, 1.2, 14.6, 1.4, 0x8a5a2a],
      ...Array.from({ length: 6 }, (_, i): Bit => [
        s * 12.6,
        1.6 + i * 2.1,
        -9.6,
        1.1,
        1.1,
        0.3,
        i % 2 ? cream : red,
        0.2,
      ]),
      ...Array.from({ length: 5 }, (_, i): Bit => [
        s * (10.9 - i * 0.62),
        1.7,
        -11.4 - (i % 2) * 0.3,
        0.6,
        11,
        0.5,
        i % 2 ? 0x9a1f38 : 0xb8324a,
      ]),
      // Boxes up the side walls.
      ...[0, 1].flatMap((k): Bit[] => [
        [s * (OW - 1.2), 6.5 + k, -4 + k * 6, 2.4, 1.6, 4.4, gold, 0.08],
        [s * (OW - 0.4), 8.1 + k, -4 + k * 6, 0.6, 4, 3.4, 0x7a2036],
        [s * (OW - 1.4), 11.4 + k, -4 + k * 6, 0.6, 0.8, 0.6, lamp, 1],
      ]),
      ...[2, 9, 16, 23].map((z): Bit => [
        s * (OW - 0.2),
        4.4 + slope(z),
        z,
        0.4,
        1.2,
        0.6,
        lamp,
        1,
      ]),
    ]),
    [0, 12.6, -10.6, 27, 2, 1.8, gold, 0.12],
    [0, 13, -9.6, 5, 1.4, 0.4, red, 0.2],
    ...Array.from({ length: 27 }, (_, i): Bit => [
      -12 + i * 0.92,
      12.3,
      -9.7,
      0.34,
      0.34,
      0.3,
      lamp,
      1,
    ]),
    // The chandelier.
    [0, 13, 9, 0.2, 2.8, 0.2, gold],
    ...round(
      14,
      2.4,
      () => ({ y: 12.2, w: 0.5, h: 0.8, d: 0.5, ink: lamp, glow: 1 }) as BitAt,
    ).map((b): Bit => [
      b[0],
      b[1],
      b[2] + 9,
      b[3],
      b[4],
      b[5],
      b[6],
      b[7],
      b[8],
    ]),
    ...round(
      9,
      1.3,
      () =>
        ({ y: 11.4, w: 0.5, h: 0.8, d: 0.5, ink: 0xfff4e0, glow: 1 }) as BitAt,
    ).map((b): Bit => [
      b[0],
      b[1],
      b[2] + 9,
      b[3],
      b[4],
      b[5],
      b[6],
      b[7],
      b[8],
    ]),
    [0, slope(25) - 0.2, 26, 4, 4.4, 0.4, 0x7a86c8, 0.5],
  ],
  pictures: [
    {
      wide: 19,
      high: 9.5,
      at: [0, 7.2, -14.3],
      yaw: 0,
      w: 160,
      h: 80,
      live: true,
      draw: (c, t) => film(c, t),
    },
  ],
}
// Now showing: four short features, in rotation, with a countdown before each.
const reels: [string, string, string, string][] = [
  ["DISTRICTZERO", "500+ students. Alerts", "that find the one who", "#a99aff"],
  ["CONCIERGE LAW", "Six tools that know", "Illinois statute", "#ffb493"],
  ["SLIDECENTRAL", "From a club notice", "to the school screen", "#83dbc9"],
  ["CHAPTER COMMAND", "Sixty people,", "zero spreadsheets", "#ffd04a"],
]
const second = [
  "needs a person now",
  "by heart",
  "in one form",
  "left standing",
]
function film(c: CanvasRenderingContext2D, t: number) {
  const n = floor(t / 7) % reels.length,
    u = t % 7,
    [title, a, b, ink] = reels[n]
  c.fillStyle = "#17102d"
  c.fillRect(0, 0, 160, 80)
  if (u < 1.8) {
    // The leader.
    c.fillStyle = "#cfc4b4"
    c.fillRect(0, 0, 160, 80)
    c.strokeStyle = "#3a2f45"
    c.lineWidth = 2
    c.beginPath()
    c.arc(80, 40, 28, 0, 7)
    c.stroke()
    c.beginPath()
    c.moveTo(80, 40)
    c.arc(80, 40, 34, -PI / 2, -PI / 2 + ((u * 1.67) % 1) * PI * 2)
    c.fillStyle = "#3a2f4555"
    c.fill()
    c.fillStyle = "#17102d"
    c.font = "bold 34px monospace"
    c.fillText(String(3 - floor(u * 1.67)), 70, 52)
    return
  }
  c.fillStyle = ink
  for (let i = 0; i < 12; i++)
    c.fillRect(i * 14, 62 + round2(sin(t * 2 + i) * 5), 12, 18)
  c.fillStyle = "#ffffff22"
  c.fillRect(((t * 40) % 190) - 20, 0, 16, 80)
  c.fillStyle = "#fff4e0"
  c.font = "bold 14px monospace"
  c.fillText(title.slice(0, floor((u - 1.8) * 16)), 8, 22)
  c.font = "9px monospace"
  c.fillStyle = ink
  if (u > 2.6) c.fillText(a, 8, 36)
  if (u > 3) c.fillText(b, 8, 46)
  if (u > 3.4) c.fillText(second[n], 8, 56)
}
const round2 = (v: number) => Math.round(v)
// -------------------------------------------------------------- The observatory
const V = 9
const dome: Room = {
  id: "dome",
  name: "Washburn Observatory",
  door: [-1989.4, -157.6],
  label: "Go into the observatory",
  out: PI * 0.72,
  start: [0, 5.4, PI],
  lid: 9.5,
  words: "Go on, it still works. It’s older than the lightbulbs.",
  floor: (x, z) => (hypot(x, z) < V - 1.2 && hypot(x, z) > 1.9 ? 0 : null),
  spots: [
    { at: [0, 0], r: 5, label: "Look through the telescope", act: "scope" },
    { at: [0, 8], r: 2.6, label: "Back outside", act: "out" },
  ],
  bits: [
    ...Array.from({ length: 13 }, (_, i): Bit => {
      const x = -V + 0.7 + i * 1.4,
        l = Math.sqrt(max(0.4, V * V - x * x)) * 2
      return [x, -0.4, 0, 1.38, 0.4, l + 1, i % 2 ? 0x8a5a3c : 0x7c5036]
    }),
    ...round(
      24,
      V,
      (_, i) =>
        ({
          y: 0,
          w: 2.5,
          h: 4.4,
          d: 0.6,
          ink: i === 6 ? 0x3a3a68 : i % 2 ? 0xd8c4a4 : 0xcdb898,
          glow: 0,
        }) as BitAt,
    ),
    ...round(24, V - 0.4, (_, i) =>
      i === 6 ? null : ({ y: 0, w: 2.4, h: 1.5, d: 0.3, ink: dim } as BitAt),
    ),
    ...round(
      24,
      V - 0.2,
      () => ({ y: 4.4, w: 2.5, h: 0.5, d: 1, ink: 0x6f7a86 }) as BitAt,
    ),
    ...[2, 9, 15, 21].flatMap((i) =>
      round(24, V - 0.4, (_, k) =>
        k === i
          ? ({ y: 2.6, w: 1.2, h: 0.9, d: 0.4, ink: lamp, glow: 1 } as BitAt)
          : null,
      ),
    ),
    // The dome, with its shutter open on the south side.
    ...[...Array(8)].flatMap((_, k) => {
      const t = k / 8,
        r = V * cos(t * PI * 0.5),
        y = 4.9 + sin(t * PI * 0.5) * V * 0.86
      return round(24, r, (a, i) => {
        const open = i === 18 || (k > 5 && (i === 17 || i === 19))
        return open
          ? null
          : ({
              y,
              w: (r * PI * 2) / 24 + 0.16,
              h: 1.9 - t * 1.2,
              d: 0.4,
              ink: i % 3 === 0 ? 0x8f98a4 : k % 2 ? 0x5f6a78 : 0x687482,
            } as BitAt)
      })
    }),
    [0, 12.5, 1, 4, 0.4, 3, 0x5f6a78],
    // The night outside the slot.
    [0, 4, -16, 14, 16, 0.4, night, 1],
    ...Array.from({ length: 34 }, (_, i): Bit => [
      ((i * 37) % 120) / 10 - 6,
      5 + ((i * 53) % 130) / 10,
      -15.6,
      0.1 + (i % 3) * 0.05,
      0.1 + (i % 3) * 0.05,
      0.1,
      0xffffff,
      1,
    ]),
    // The pier, the mount, and nineteen feet of brass and iron.
    [0, 0, 0, 2.6, 0.5, 2.6, 0x6a5a5a],
    [0, 0.5, 0, 1.5, 3.2, 1.5, 0x8a7a74],
    [0, 3.7, 0, 1.1, 1, 1.1, 0x3f4a48],
    ...Array.from({ length: 17 }, (_, i): Bit => {
      const u = i - 5,
        thick = i > 13 ? 1.15 : i < 2 ? 0.5 : 0.86
      return [
        0.2,
        4.4 + u * 0.44 - thick / 2,
        -u * 0.52,
        thick,
        thick,
        0.62,
        i === 16 ? 0xbfe0ff : i % 5 === 4 ? gold : 0x39514a,
        i === 16 ? 0.4 : 0,
      ]
    }),
    [0.2, 1.9, 3.2, 0.3, 0.6, 0.5, gold],
    [-1, 4.4, 0.3, 1.1, 1.1, 1.1, 0x4a5450],
    // The observing chair, on its ladder.
    ...[0, 1, 2, 3, 4].map((i): Bit => [
      2.4,
      i * 0.55,
      3.6 + i * 0.3,
      1.5,
      0.14,
      0.4,
      oak,
    ]),
    [1.7, 0, 4.2, 0.14, 2.8, 0.14, dim],
    [3.1, 0, 4.2, 0.14, 2.8, 0.14, dim],
    [2.4, 1.4, 3.4, 1.5, 0.2, 1, 0x7a2036],
    // A desk with charts and a clock.
    [-6, 0, 2.6, 2.6, 1.5, 1.4, oak],
    [-6, 1.5, 2.6, 2.8, 0.14, 1.6, 0x9a6240],
    [-6.2, 1.64, 2.6, 1.6, 0.04, 1, 0xfff4e0],
    [-5.2, 1.64, 2.2, 0.3, 0.7, 0.3, gold],
    [-5.2, 2.3, 2.2, 0.7, 0.4, 0.7, 0x2f8060, 0.8],
  ],
  pictures: [
    {
      wide: 3,
      high: 2,
      at: [-V + 1.15, 3, -2.4],
      yaw: PI / 2 + 0.28,
      w: 48,
      h: 32,
      draw: (c) => chart(c),
    },
  ],
}
function chart(c: CanvasRenderingContext2D) {
  c.fillStyle = "#20244e"
  c.fillRect(0, 0, 48, 32)
  c.strokeStyle = "#5b62a8"
  c.beginPath()
  c.arc(24, 16, 13, 0, 7)
  c.stroke()
  c.fillStyle = "#fff4e0"
  ;[
    [14, 9],
    [18, 7],
    [22, 9],
    [25, 12],
    [24, 17],
    [31, 18],
    [33, 12],
  ].forEach(([x, y]) => c.fillRect(x, y, 2, 2))
}
export const rooms: Room[] = [rotunda, rathskeller, orpheum, dome]
// Where the rooms are kept, and the ground inside one.
export const PLACE: [number, number, number] = [12000, 600, 0]
export const placeOf = (room: Room | null) => room?.place ?? PLACE
export const groundOf = (room: Room): Ground => {
  const PLACE = placeOf(room)
  const at = (x: number, z: number) => {
    const h = room.floor(x - PLACE[0], z - PLACE[2])
    return h === null ? null : h + PLACE[1]
  }
  // The camera may hang over the furniture, but not go through the walls.
  const inside = (x: number, z: number) => {
    const u = x - PLACE[0],
      v = z - PLACE[2]
    if (room.inside) return room.inside(u, v)
    return room.id === "rotunda"
      ? hypot(u, v) < R - 1
      : room.id === "dome"
        ? hypot(u, v) < V - 0.9
        : room.id === "orpheum"
          ? abs(u) < OW - 0.6 && v > -10 && v < 25.6
          : abs(u) < RW - 0.6 && abs(v) < RL - 0.4
  }
  return {
    floor: (x, z, y) => {
      const h = at(x, z)
      return h !== null && h <= y + 0.62 ? h : null
    },
    low: at,
    over: (x, z) => (inside(x, z) ? PLACE[1] + room.lid : null),
  }
}
