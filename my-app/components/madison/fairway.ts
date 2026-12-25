import type { Bit } from "./engine"
import type { P2 } from "./play"

// The holes: twenty-seven of them, on three courses, each a bit of Madison in
// painted plywood. Laid out in metres from the tee: across, then away from it.
export type Rect = [number, number, number, number]
export type Spinner = {
  at: P2
  long: number
  speed: number
  arms: number
  ink: number
}
export type Slider = {
  at: P2
  half: number
  swing: number
  speed: number
  ink: number
  bits?: Bit[]
}
export type Hole = {
  name: string
  par: number
  // The edge, in order round it, which is also the wall.
  edge: P2[]
  tee: P2
  cup: P2
  walls?: [P2, P2][]
  bumps?: [number, number, number][]
  water?: Rect[]
  sand?: Rect[]
  // Tilted ground: where, and how hard it pulls which way.
  hills?: [Rect, number, number][]
  spin?: Spinner[]
  slide?: Slider[]
  slick?: boolean
  // Ground that isn't flat: where, how high it starts and ends, and whether it
  // climbs away from the tee or to the right. The last one that fits wins.
  land?: [Rect, number, number, "z" | "x"][]
  // A round hill: middle, how far out, how high, and how much of the top is flat.
  cones?: [number, number, number, number, number][]
  // Into one and out of the other, which way and how fast.
  pipes?: { from: P2; to: P2; way: number; speed: number; ink: number }[]
  // Arrows on the floor that hurry it along.
  boost?: [Rect, number][]
  // Bumpers that hit back.
  kicks?: [number, number, number, number][]
  // Doors: middle, half as wide, seconds a turn, and how much of that it's open.
  doors?: {
    at: P2
    half: number
    every: number
    open: number
    ink: number
    from?: number
  }[]
  // Scenery. Nothing here touches the ball.
  decor?: Bit[]
  tip: string
}
const cream = 0xf0e8dc,
  red = 0xc5203a,
  gold = 0xffd04a,
  stone = 0xc8b8a0
const box = (
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  ink: number,
  y = 0,
  glow = 0,
): Bit => [x, y, z, w, h, d, ink, glow]
const dome = (x: number, z: number, s: number): Bit[] => [
  box(x, z, 2.2 * s, 1.6 * s, 0.9 * s, cream, 1.3 * s),
  box(x, z, 1.3 * s, 1.3 * s, 0.7 * s, cream, 2.2 * s),
  box(x, z, 1.1 * s, 1.1 * s, 0.5 * s, 0xe8f0f8, 2.9 * s, 0.2),
  box(x, z, 0.7 * s, 0.7 * s, 0.4 * s, 0xe8f0f8, 3.4 * s, 0.2),
  box(x, z, 0.16 * s, 0.16 * s, 0.7 * s, gold, 3.8 * s, 0.8),
]
export const near: Hole[] = [
  {
    name: "Library Mall",
    par: 2,
    edge: [
      [-1.6, -1],
      [1.6, -1],
      [1.6, 12],
      [-1.6, 12],
    ],
    tee: [0, 0],
    cup: [0.4, 10.4],
    bumps: [[-0.3, 6, 0.5]],
    decor: [
      box(-0.3, 6, 0.5, 0.5, 1.1, stone),
      box(-0.3, 6, 0.9, 0.9, 0.2, 0x8fd8f0, 1.1, 0.5),
    ],
    tip: "Around the fountain, or off it.",
  },
  {
    name: "State Street",
    par: 3,
    edge: [
      [-1.4, -1],
      [1.4, -1],
      [1.4, 6.4],
      [7.4, 6.4],
      [7.4, 14],
      [4.6, 14],
      [4.6, 9.2],
      [-1.4, 9.2],
    ],
    tee: [0, 0],
    cup: [6, 12.6],
    walls: [
      [
        [-1.4, 7.6],
        [0.2, 9.2],
      ],
    ],
    decor: [
      box(-2.4, 3, 1.4, 2.4, 2.6, 0xb5654a),
      box(-2.4, 5.4, 1.4, 2, 2, 0x5a7a9a),
      box(2.6, 2, 1.8, 3, 2.4, stone),
      box(3.2, 11.4, 1.6, 3, 3, 0xb5654a),
    ],
    tip: "The corner wall is there to be used.",
  },
  {
    name: "The isthmus",
    par: 3,
    edge: [
      [-3.4, -1],
      [3.4, -1],
      [3.4, 14],
      [-3.4, 14],
    ],
    tee: [0, 0],
    cup: [0, 12.4],
    water: [
      [-3.4, 3, -0.95, 10],
      [0.95, 3, 3.4, 10],
    ],
    decor: dome(0, 15.4, 0.8),
    tip: "Lake on the left, lake on the right.",
  },
  {
    name: "The Capitol",
    par: 3,
    edge: [
      [-2.2, -1],
      [2.2, -1],
      [2.2, 14],
      [-2.2, 14],
    ],
    tee: [0, 0],
    cup: [0, 12.2],
    walls: [
      [
        [-2.2, 7],
        [-0.75, 7],
      ],
      [
        [0.75, 7],
        [2.2, 7],
      ],
      [
        [-0.75, 7],
        [-0.75, 8.6],
      ],
      [
        [0.75, 7],
        [0.75, 8.6],
      ],
    ],
    spin: [{ at: [0, 6.1], long: 1.25, speed: 1.5, arms: 4, ink: gold }],
    decor: [
      box(-1.5, 7.8, 1.4, 1.6, 1.3, cream),
      box(1.5, 7.8, 1.4, 1.6, 1.3, cream),
      ...dome(0, 7.8, 1),
    ],
    tip: "Through the doors, between the arms.",
  },
  {
    name: "Bascom Hill",
    par: 3,
    edge: [
      [-2, -1],
      [2, -1],
      [2, 13.4],
      [-2, 13.4],
    ],
    tee: [0, 0],
    cup: [0, 11.6],
    hills: [[[-2, 3, 2, 9], 0, -2.3]],
    decor: [
      ...[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((x) =>
        box(x, 14.4, 0.24, 0.24, 1.8, cream),
      ),
      box(0, 14.4, 4, 0.7, 0.4, cream, 1.8),
      box(0, 14.4, 2.6, 0.6, 0.4, stone, 2.2),
      box(-1.6, 12.6, 0.4, 0.4, 0.5, stone),
      box(-1.6, 12.6, 0.3, 0.3, 0.6, 0x5a8a7a, 0.5),
    ],
    tip: "It rolls back. Give it more than you think.",
  },
  {
    name: "Frozen Mendota",
    par: 3,
    edge: [
      [-3, -1],
      [3, -1],
      [3, 11],
      [-3, 11],
    ],
    tee: [-2, 0],
    cup: [2, 9.6],
    slick: true,
    bumps: [
      [0, 4.6, 0.55],
      [-1.6, 7.4, 0.4],
      [1.7, 6.3, 0.4],
    ],
    decor: [
      box(0, 4.6, 0.9, 0.9, 0.9, red),
      box(0, 4.6, 1, 1, 0.14, cream, 0.9),
      box(-1.6, 7.4, 0.5, 0.5, 0.7, 0x6a4632),
      box(1.7, 6.3, 0.5, 0.5, 0.7, 0x6a4632),
    ],
    tip: "Ice. A tap goes a long way.",
  },
  {
    name: "The 80 bus",
    par: 3,
    edge: [
      [-2.2, -1],
      [2.2, -1],
      [2.2, 13],
      [-2.2, 13],
    ],
    tee: [0, 0],
    cup: [-1, 11.6],
    slide: [
      { at: [0, 4.4], half: 0.95, swing: 1.25, speed: 1.3, ink: red },
      { at: [0, 8.2], half: 0.95, swing: 1.25, speed: -1.7, ink: 0x26407c },
    ],
    tip: "It’s never on time, so watch it for a bit.",
  },
  {
    name: "The Terrace",
    par: 4,
    edge: [
      [-3.4, -1],
      [-0.6, -1],
      [-0.6, 7],
      [0.6, 7],
      [0.6, -1],
      [3.4, -1],
      [3.4, 10],
      [-3.4, 10],
    ],
    tee: [-2, 0],
    cup: [2, 0.4],
    bumps: [
      [-2.2, 4.4, 0.34],
      [0, 8.6, 0.34],
      [2.2, 5.4, 0.34],
      [1.4, 3.4, 0.34],
    ],
    sand: [[-3.4, 8.4, -1.6, 10]],
    decor: [
      [-2.2, 4.4, gold],
      [0, 8.6, 0xff7a3a],
      [2.2, 5.4, 0x5aa84f],
      [1.4, 3.4, gold],
    ].flatMap(([x, z, ink]): Bit[] => [
      box(x, z, 0.6, 0.6, 0.08, ink, 0.4, 0.4),
      box(x, z + 0.28, 0.6, 0.07, 0.7, ink, 0.45, 0.4),
      box(x, z, 0.1, 0.1, 0.4, ink),
    ]),
    tip: "Out, round the end, and back past the chairs.",
  },
  {
    name: "Camp Randall",
    par: 4,
    edge: [
      [-1.4, -1],
      [1.4, -1],
      [1.4, 4],
      [4, 6.4],
      [4, 12],
      [1.8, 14.4],
      [-1.8, 14.4],
      [-4, 12],
      [-4, 6.4],
      [-1.4, 4],
    ],
    tee: [0, 0],
    cup: [0, 10.2],
    // A bowl: everything runs to the middle, and past it.
    hills: [
      [[-4, 6, -1.4, 13], 1.1, 0],
      [[1.4, 6, 4, 13], -1.1, 0],
      [[-1.4, 11.6, 1.4, 14.4], 0, -1.1],
    ],
    spin: [{ at: [0, 7.6], long: 1.5, speed: -1.1, arms: 2, ink: red }],
    decor: [
      ...[-1, 1].flatMap((s) => [
        box(s * 4.9, 9.2, 1.4, 6, 1.2, red),
        box(s * 5.7, 9.2, 1.4, 6.4, 2.1, 0xa81a30),
      ]),
      box(0, 15.4, 4.4, 1.2, 1.5, red),
      box(-0.8, 15, 0.12, 0.12, 2.8, gold, 0, 0.6),
      box(0.8, 15, 0.12, 0.12, 2.8, gold, 0, 0.6),
      box(0, 15, 1.7, 0.12, 0.12, gold, 1.2, 0.6),
    ],
    tip: "Into the bowl, and it finds its own way down.",
  },
]

const wood = 0xb87848,
  deep = 0x2a2440,
  teal = 0x7addd6
const post = (x: number, z: number, h: number, ink: number): Bit =>
  box(x, z, 0.16, 0.16, h, ink)
const flat: P2[] = [
  [-1.6, -1],
  [1.6, -1],
  [1.6, 13],
  [-1.6, 13],
]
const wide = (w: number, long: number): P2[] => [
  [-w, -1],
  [w, -1],
  [w, long],
  [-w, long],
]
// Across the isthmus, on the lawn at Gordon.
export const isthmus: Hole[] = [
  {
    name: "Curb cut",
    par: 2,
    edge: flat,
    tee: [0, 0],
    cup: [0, 11.4],
    land: [[[-1.6, 3.6, 1.6, 6.2], 0, 0.75, "z"]],
    water: [[-1.6, 6.2, 1.6, 8.2]],
    tip: "Hit it like you mean it. The far side is dry.",
  },
  {
    name: "Tenney Lock",
    par: 3,
    edge: wide(1.8, 13),
    tee: [0, 0],
    cup: [0.6, 11.8],
    walls: [4.4, 8].flatMap((z): [P2, P2][] => [
      [
        [-1.8, z],
        [-0.7, z],
      ],
      [
        [0.7, z],
        [1.8, z],
      ],
    ]),
    doors: [
      { at: [0, 4.4], half: 0.7, every: 4, open: 0.5, ink: gold },
      { at: [0, 8], half: 0.7, every: 4, open: 0.5, ink: gold, from: 0.45 },
    ],
    decor: [-1, 1].flatMap((q) =>
      [4.4, 8].map((z) => box(q * 2.4, z, 0.8, 1.4, 1.5, stone)),
    ),
    tip: "One gate opens as the other shuts, like the real one.",
  },
  {
    name: "Breese Stevens",
    par: 3,
    edge: wide(3.2, 12),
    tee: [0, 0],
    cup: [0, 10.2],
    kicks: [
      [0, 4, 0.45, red],
      [-1.7, 5.8, 0.45, gold],
      [1.7, 5.8, 0.45, gold],
      [0, 7.6, 0.45, red],
    ],
    decor: [-1, 1].map((q) => box(q * 4, 6, 0.8, 11, 1.7, stone)),
    tip: "The posts hit back. Bank it round them.",
  },
  {
    name: "Market Saturday",
    par: 3,
    edge: wide(2.4, 13),
    tee: [-1.4, 0],
    cup: [1.4, 11.8],
    walls: [
      [
        [-2.4, 3.6],
        [1, 3.6],
      ],
      [
        [-1, 6.6],
        [2.4, 6.6],
      ],
      [
        [-2.4, 9.6],
        [1, 9.6],
      ],
    ],
    decor: [
      ...[3.6, 6.6, 9.6].flatMap((z, i) =>
        [0, 1, 2, 3].map((j) =>
          box(
            (i % 2 ? 2 : -2) + (i % 2 ? -1 : 1) * j * 0.8,
            z + 0.35,
            0.6,
            0.5,
            0.5,
            [0x5aa84f, 0xe8703a, 0xc5203a, gold][(i + j) % 4],
          ),
        ),
      ),
    ],
    tip: "Counterclockwise, as is tradition.",
  },
  {
    name: "Monona Terrace",
    par: 3,
    edge: wide(3, 13),
    tee: [0, 0],
    cup: [0, 9],
    cones: [[0, 9, 2.7, 0.7, 1]],
    decor: [-1, 1].flatMap((q) => [
      box(q * 3.8, 9, 1, 5, 1.2, cream),
      box(q * 3.8, 9, 1.2, 5.2, 0.16, 0xe8f0f8, 1.2, 0.3),
    ]),
    tip: "It’s on the roof. Too soft and it comes back.",
  },
  {
    name: "John Nolen",
    par: 2,
    edge: [
      [-1, -1],
      [1, -1],
      [1, 5],
      [5, 11],
      [5, 17],
      [3, 17],
      [3, 11.6],
      [-1, 5.6],
    ],
    tee: [0, 0],
    cup: [4, 15.8],
    boost: [
      [[-0.7, 2.4, 0.7, 4], 0],
      [[2.4, 9, 4.4, 10.4], 0.58],
    ],
    tip: "Get on the arrows and hold on.",
  },
  {
    name: "Steam tunnels",
    par: 3,
    edge: wide(2.6, 12),
    tee: [0, 0],
    cup: [0, 10.6],
    walls: [
      [
        [-2.6, 6],
        [2.6, 6],
      ],
    ],
    pipes: [
      { from: [-1.7, 5], to: [-1.8, 7.4], way: 0.5, speed: 2.4, ink: gold },
      { from: [0, 5], to: [1.9, 1], way: 0, speed: 1.6, ink: red },
      { from: [1.7, 5], to: [0, 7.2], way: 0, speed: 2.6, ink: teal },
    ],
    decor: [box(0, 6, 5.2, 0.5, 1.1, 0x5a5474)],
    tip: "Three ways down. One of them is a lie.",
  },
  {
    name: "Willy Street windmill",
    par: 3,
    edge: wide(1.9, 13),
    tee: [0, 0],
    cup: [0, 11.4],
    walls: [
      [
        [-1.9, 6],
        [-0.6, 6],
      ],
      [
        [0.6, 6],
        [1.9, 6],
      ],
    ],
    doors: [{ at: [0, 6], half: 0.6, every: 2.6, open: 0.42, ink: red }],
    land: [
      [[-1.9, 8, 1.9, 9.4], 0, 0.35, "z"],
      [[-1.9, 9.4, 1.9, 13], 0.35, 0.35, "z"],
    ],
    decor: [
      box(-1.2, 6.4, 1.2, 0.8, 2.4, 0x7a5ac8),
      box(1.2, 6.4, 1.2, 0.8, 2.4, 0x7a5ac8),
      box(0, 6.4, 3.6, 0.8, 1.2, 0x8a6ad8, 1.3),
      box(0, 6.4, 2.4, 0.7, 0.8, 0x4a3a8a, 2.5),
      box(0, 6.4, 1.2, 0.6, 0.6, 0x4a3a8a, 3.3),
    ],
    tip: "There’s a windmill after all.",
  },
  {
    name: "Up the Capitol",
    par: 4,
    edge: wide(3.4, 14),
    tee: [-2.2, 0],
    cup: [0, 12.2],
    land: [
      [[-3.4, 6, 3.4, 14], 0.5, 0.5, "z"],
      [[-3.4, 3.4, -1, 6], 0, 0.5, "z"],
      [[-3.4, 10.4, 3.4, 14], 1, 1, "z"],
      [[1, 7.8, 3.4, 10.4], 0.5, 1, "z"],
    ],
    decor: dome(0, 15.4, 1),
    tip: "Up the left, across, then up the right.",
  },
]
// Nine more on a barge off the Terrace.
export const barge: Hole[] = [
  {
    name: "Last dock",
    par: 2,
    edge: wide(1.1, 13),
    tee: [0, 0],
    cup: [0, 11.8],
    slide: [
      { at: [0, 5], half: 0.5, swing: 0.9, speed: 1.7, ink: teal },
      { at: [0, 8.4], half: 0.5, swing: 0.9, speed: -2.1, ink: gold },
    ],
    decor: [-1, 1].flatMap((q) =>
      [1, 5, 9].map((z) => post(q * 1.5, z, 1, wood)),
    ),
    tip: "Two canoes, no lights.",
  },
  {
    name: "Boat wake",
    par: 3,
    edge: flat,
    tee: [0, 0],
    cup: [0, 11.6],
    land: [2.4, 5, 7.6].flatMap((z): [Rect, number, number, "z"][] => [
      [[-1.6, z, 1.6, z + 1.1], 0, 0.42, "z"],
      [[-1.6, z + 1.1, 1.6, z + 2.2], 0.42, 0, "z"],
    ]),
    tip: "Over all three, or home by none.",
  },
  {
    name: "Lily pads",
    par: 3,
    edge: wide(2.4, 15),
    tee: [0, 0],
    cup: [0, 13.4],
    land: [
      [[-2.4, 2.2, 2.4, 4], 0, 0.55, "z"],
      [[-2.4, 8.2, 2.4, 9.8], 0, 0.55, "z"],
    ],
    water: [
      [-2.4, 4, 2.4, 5.8],
      [-2.4, 9.8, 2.4, 11.4],
    ],
    decor: [-1, 1].flatMap((q) =>
      [4.9, 10.6].map((z) =>
        box(q * 1.6, z, 0.9, 0.9, 0.06, 0x5aa84f, -0.1, 0.2),
      ),
    ),
    tip: "Two hops. Or one enormous one.",
  },
  {
    name: "Whirlpool",
    par: 3,
    edge: [
      [-1.2, -1],
      [1.2, -1],
      [1.2, 3],
      [3.6, 5.4],
      [3.6, 9.4],
      [1.2, 11.8],
      [1.2, 14],
      [-1.2, 14],
      [-1.2, 11.8],
      [-3.6, 9.4],
      [-3.6, 5.4],
      [-1.2, 3],
    ],
    tee: [0, 0],
    cup: [0, 13],
    spin: [{ at: [0, 7.4], long: 2.9, speed: 1.1, arms: 3, ink: teal }],
    tip: "It turns one way. So should you.",
  },
  {
    name: "Water slide",
    par: 3,
    edge: [
      [-1.2, -1],
      [1.2, -1],
      [1.2, 7],
      [7, 7],
      [7, 9.6],
      [-1.2, 9.6],
    ],
    tee: [0, 0],
    cup: [5.9, 8.3],
    land: [
      [[-1.2, -1, 1.2, 1.2], 1.5, 1.5, "z"],
      [[-1.2, 1.2, 1.2, 6], 1.5, 0, "z"],
    ],
    walls: [
      [
        [-1.2, 8],
        [0.4, 9.6],
      ],
    ],
    tip: "A tap will do. The hill does the rest.",
  },
  {
    name: "Bozho",
    par: 3,
    edge: wide(2.2, 14),
    tee: [0, 0],
    cup: [0, 12.6],
    slide: [3.4, 6.2, 9].map((z, i) => ({
      at: [0, z] as P2,
      half: 0.75,
      swing: 1.35,
      speed: 1.2 + i * 0.35,
      ink: [0x3f8a6a, 0x4a9a78, 0x5aaa86][i],
      bits: [
        box(0, 0, 1.5, 0.9, 0.5, [0x3f8a6a, 0x4a9a78, 0x5aaa86][i]),
        box(0, 0, 1, 0.8, 0.45, [0x3f8a6a, 0x4a9a78, 0x5aaa86][i], 0.5),
        box(0, 0, 0.16, 0.7, 0.3, gold, 0.95),
        ...(i
          ? []
          : [
              box(0.9, 0, 0.3, 0.4, 1.4, 0x3f8a6a),
              box(1.1, 0, 0.6, 0.45, 0.4, 0x3f8a6a, 1.3),
              box(1.2, 0.2, 0.1, 0.1, 0.12, deep, 1.5),
            ]),
      ],
    })),
    tip: "The lake has a serpent. It has a rhythm, too.",
  },
  {
    name: "Undertow",
    par: 3,
    edge: wide(2.8, 13),
    tee: [-1.8, 0],
    cup: [-1.6, 11.6],
    hills: [
      [[-2.8, 2.6, 2.8, 5.6], 2, 0],
      [[-2.8, 6.4, 2.8, 9.4], -2.2, 0],
    ],
    sand: [
      [1.4, 5.6, 2.8, 6.4],
      [-2.8, 9.4, -2, 10.4],
    ],
    tip: "It pulls right, then left. Aim for neither.",
  },
  {
    name: "Pinball pier",
    par: 3,
    edge: [
      [-1, -1],
      [1, -1],
      [1, 2.4],
      [3.4, 4.6],
      [3.4, 12],
      [1, 14],
      [-1, 14],
      [-3.4, 12],
      [-3.4, 4.6],
      [-1, 2.4],
    ],
    tee: [0, 0],
    cup: [0, 12.8],
    kicks: [
      [-1.4, 6, 0.5, teal],
      [1.4, 6, 0.5, red],
      [0, 8.2, 0.5, gold],
      [-2, 9.6, 0.4, 0xff9ac0],
      [2, 9.6, 0.4, 0xff9ac0],
    ],
    boost: [[[-0.6, 1, 0.6, 2.4], 0]],
    tip: "No plan survives the first bumper.",
  },
  {
    name: "Picnic Point",
    par: 3,
    edge: wide(3.4, 14),
    tee: [0, 0],
    cup: [0, 9.6],
    cones: [[0, 9.6, 3.2, 1.1, 0.9]],
    kicks: [
      [-2.2, 5, 0.35, gold],
      [2.2, 5, 0.35, gold],
    ],
    decor: [
      [-3.9, 12, 1.6],
      [3.9, 7, 1.9],
      [4, 11, 1.4],
    ].flatMap(([x, z, s]) => [
      box(x, z, 0.24, 0.24, s * 0.6, 0x6a4632),
      box(x, z, 1.1, 1.1, s * 0.8, 0x3f8a4e, s * 0.6),
      box(x, z, 0.7, 0.7, s * 0.5, 0x4a9a58, s * 1.4),
    ]),
    tip: "All the way to the end, and up.",
  },
]
export const courses = { near, isthmus, barge }
export const sets: Record<keyof typeof courses, string> = {
  near: "Near West Nine",
  isthmus: "Isthmus Nine",
  barge: "Lake Nine",
}
