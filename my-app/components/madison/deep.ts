import { edge as rough, twisted } from "./ladder"
import type { Bit, Free, Prop } from "./engine"
import {
  any,
  chase,
  clamp,
  clock,
  ease,
  props,
  wrap,
  type Craft,
  type End,
  type P2,
  type World,
} from "./vessel"
import { fish, model } from "./angling"
import { dressed } from "./wardrobe"
import { gear, sighted } from "./tackle"
import { animal, lifeOf, live, place, study, type Animal } from "./lakelife"
import { shove, sightline, siteOf, solids } from "./wrecks"

// Under Lake Mendota. The bottom is a place of its own, built out east past the
// rooms, with the surface at 640: a sandy shelf by the boat, then weed, then
// rocks, then a long drop into the dark where the good things are.
const { sin, cos, abs, min, max, PI, hypot, atan2, round, exp, floor } = Math
const X = 18000,
  TOP = 640,
  CELL = 4,
  HALF = 132
const SAND = 0xc8b48a,
  MUD = 0x6a6a5a,
  ROCK = 0x5a6278
const noise = (x: number, z: number) =>
  sin(x * 0.061 + z * 0.023) * 0.5 +
  sin(z * 0.083 - x * 0.031 + 1.7) * 0.3 +
  sin(x * 0.19 + z * 0.17) * 0.2
// How deep it is at a spot, measured from the middle of the map.
export const depth = (x: number, z: number) => {
  const out = z / HALF,
    shelf = 6 + clamp((out + 0.72) / 0.5) * 7 + clamp((out - 0.05) / 0.45) * 15,
    // A ridge with a gap in it, about where the lake drops off.
    ridge =
      exp(-(((z - 8) / 9) ** 2)) *
      (4.5 + noise(x * 1.7, 4) * 3) *
      clamp(abs(x + 30) / 16 - 0.35)
  return shelf - noise(x, z) * 1.7 - ridge
}
const grit = (x: number, z: number) => {
  const s = sin(x * 12.9898 + z * 78.233) * 43758.5453
  return s - floor(s)
}
export type Find = {
  id: string
  name: string
  at: P2
  worth: number
  bits: Bit[]
  // Seconds of digging before it comes up.
  dig?: number
  said?: string
}
const chest: Bit[] = [
  [0, 0, 0, 1.3, 0.6, 0.8, 0x7a4a2c],
  [0, 0.6, -0.1, 1.34, 0.34, 0.7, 0x8f5a34, 0, 0, 0.25],
  [0, 0.05, 0.41, 0.24, 0.5, 0.06, 0xffd04a, 0.6],
  [-0.5, 0, 0, 0.12, 0.64, 0.86, 0xffd04a, 0.35],
  [0.5, 0, 0, 0.12, 0.64, 0.86, 0xffd04a, 0.35],
  [0, 0.62, 0.3, 1, 0.12, 0.2, 0xffe88a, 1],
]
const small = (ink: number, w = 0.5, h = 0.5, d = 0.5): Bit[] => [
  [0, 0, 0, w, h, d, ink, 0.4],
  [0, h, 0, w * 0.6, h * 0.3, d * 0.6, 0xfff6ec, 0.5],
]
export const finds: Find[] = [
  {
    id: "ring",
    name: "A class ring, 1954",
    at: [-22, -78],
    worth: 120,
    bits: small(0xffd04a, 0.4, 0.4, 0.14),
  },
  {
    id: "phone",
    name: "Somebody’s phone",
    at: [34, -88],
    worth: 60,
    bits: small(0x2a2440, 0.4, 0.7, 0.1),
    said: "Eleven percent battery. Unbelievable.",
  },
  {
    id: "oar",
    name: "A crew oar",
    at: [62, -58],
    worth: 140,
    bits: [
      [0, 0.1, 0, 0.12, 0.12, 3.6, 0xc99a62],
      [0, 0, 2, 0.5, 0.26, 0.9, 0xc5203a, 0.4],
    ],
  },
  {
    id: "bell",
    name: "A ship’s bell",
    at: [-64, -20],
    worth: 260,
    dig: 1.6,
    bits: [
      [0, 0, 0, 0.9, 0.24, 0.9, 0xc99a3a, 0.4],
      [0, 0.24, 0, 0.7, 0.4, 0.7, 0xd8a840, 0.4],
      [0, 0.64, 0, 0.4, 0.2, 0.4, 0xe0b84a, 0.4],
    ],
  },
  {
    id: "chair",
    name: "A Terrace chair",
    at: [12, -46],
    worth: 180,
    bits: [
      [0, 0.5, 0, 0.8, 0.1, 0.8, 0xffb03a, 0.5],
      [0, 0.6, -0.4, 0.8, 0.9, 0.08, 0xffb03a, 0.5],
      [-0.34, 0, -0.34, 0.07, 0.5, 0.07, 0xffb03a, 0.3],
      [0.34, 0, -0.34, 0.07, 0.5, 0.07, 0xffb03a, 0.3],
      [-0.34, 0, 0.34, 0.07, 0.5, 0.07, 0xffb03a, 0.3],
      [0.34, 0, 0.34, 0.07, 0.5, 0.07, 0xffb03a, 0.3],
    ],
    said: "The sunburst kind. They’ve been looking for this.",
  },
  {
    id: "jug",
    name: "A stone jug",
    at: [-98, 22],
    worth: 220,
    bits: small(0xb88a6a, 0.6, 0.8, 0.6),
  },
  {
    id: "chest-a",
    name: "The strongbox off the steamer",
    at: [48, 34],
    worth: 600,
    dig: 2.4,
    bits: chest,
  },
  {
    id: "chest-b",
    name: "A chest nobody has claimed",
    at: [-70, 78],
    worth: 800,
    dig: 2.8,
    bits: chest,
  },
  {
    id: "torch",
    name: "A very large stone torch",
    at: [94, 86],
    worth: 1000,
    dig: 3,
    bits: [
      [0, 0, 0, 1, 1.8, 1, 0x8fb8a8, 0.2],
      [0, 1.8, 0, 1.5, 0.3, 1.5, 0x8fb8a8, 0.2],
      [0, 2.1, 0, 0.9, 0.7, 0.9, 0xffd04a, 0.9],
      [0.1, 2.8, 0, 0.5, 0.5, 0.5, 0xff9a3a, 1],
    ],
    said: "There was a statue out on the ice once. Long story.",
  },
  {
    id: "skates",
    name: "A pair of figure skates",
    at: [-58, -84],
    worth: 110,
    bits: [-1, 1].flatMap((q): Bit[] => [
      [q * 0.24, 0.16, 0, 0.2, 0.3, 0.44, 0xfff6ec, 0.3],
      [q * 0.24, 0.4, -0.1, 0.2, 0.3, 0.22, 0xfff6ec, 0.3],
      [q * 0.24, 0, 0, 0.05, 0.16, 0.56, 0xcfd2e4, 0.5],
    ]),
    said: "Size eight. Laced together.",
  },
  {
    id: "tuba",
    name: "A sousaphone",
    at: [86, -28],
    worth: 340,
    dig: 1.8,
    bits: [
      [0, 0, 0, 1.4, 0.24, 1.4, 0xffd04a, 0.5],
      [0, 0.24, 0, 0.9, 0.5, 0.9, 0xe8b83a, 0.5],
      [0.7, 0.2, 0.4, 0.3, 1.2, 0.3, 0xffd04a, 0.5],
      [0, 0.7, 0, 0.5, 0.2, 0.5, 0xffe88a, 0.7],
    ],
    said: "The band has been one short since homecoming.",
  },
  {
    id: "typewriter",
    name: "A typewriter",
    at: [-112, -48],
    worth: 190,
    dig: 1,
    bits: [
      [0, 0, 0, 0.9, 0.3, 0.8, 0x2a2a34, 0.2],
      [0, 0.3, -0.2, 0.9, 0.26, 0.3, 0x3a3a48, 0.2],
      [0, 0.5, -0.24, 1.1, 0.14, 0.16, 0xcfd2e4, 0.4],
      [0, 0.3, 0.2, 0.7, 0.06, 0.3, 0xfff6ec, 0.5],
    ],
    said: "The dissertation isn’t in it.",
  },
  {
    id: "cannon",
    name: "A small brass cannon",
    at: [18, 58],
    worth: 480,
    dig: 2.4,
    bits: [
      [0, 0.3, 0.2, 0.44, 0.44, 1.7, 0xd8a840, 0.4],
      [0, 0.26, -0.7, 0.56, 0.52, 0.4, 0xc99a3a, 0.4],
      [-0.4, 0, 0, 0.12, 0.6, 0.6, 0x5a3a2a],
      [0.4, 0, 0, 0.12, 0.6, 0.6, 0x5a3a2a],
    ],
    said: "For starting regattas. Mostly.",
  },
  {
    id: "crown",
    name: "A homecoming crown",
    at: [-8, 24],
    worth: 420,
    dig: 1.4,
    bits: [
      [0, 0, 0, 0.8, 0.24, 0.8, 0xffd04a, 0.6],
      ...[0, 1, 2, 3].map((i): Bit => [
        sin(i * 1.57) * 0.34,
        0.24,
        cos(i * 1.57) * 0.34,
        0.16,
        0.34,
        0.16,
        i % 2 ? 0xffd04a : 0xc5203a,
        0.8,
      ]),
    ],
    said: "Rhinestones, but good ones.",
  },
  {
    id: "keg",
    name: "A keg",
    at: [56, -90],
    worth: 90,
    bits: [
      [0, 0, 0, 0.8, 1, 0.8, 0xb8bcc8, 0.3],
      [0, 0.2, 0, 0.86, 0.1, 0.86, 0x8a8e9a],
      [0, 0.7, 0, 0.86, 0.1, 0.86, 0x8a8e9a],
      [0, 1, 0, 0.4, 0.08, 0.4, 0xc5203a, 0.4],
    ],
    said: "There’s still a deposit on it.",
  },
  {
    id: "camera",
    name: "A waterproof camera",
    at: [-36, -58],
    worth: 160,
    bits: [
      [0, 0, 0, 0.7, 0.5, 0.36, 0xffd04a, 0.4],
      [0, 0.1, 0.2, 0.32, 0.32, 0.12, 0x2a2440, 0.3],
      [0.2, 0.5, 0, 0.2, 0.08, 0.2, 0xc5203a, 0.8],
    ],
    said: "Forty photos of one duck.",
  },
  {
    id: "crate",
    name: "A crate of root beer",
    at: [112, 40],
    worth: 300,
    dig: 1.6,
    bits: [
      [0, 0, 0, 1.2, 0.5, 0.8, 0x8a5a34],
      ...Array.from({ length: 6 }, (_, i): Bit => [
        ((i % 3) - 1) * 0.36,
        0.4,
        i < 3 ? 0.18 : -0.18,
        0.2,
        0.5,
        0.2,
        0x5a3424,
        0.3,
      ]),
    ],
    said: "Went down in 1911. Still sealed.",
  },
  {
    id: "pearl",
    name: "Something that glows",
    at: [-30, 104],
    worth: 700,
    dig: 2,
    bits: [
      [0, 0, 0, 1.2, 0.3, 1, 0x7a6a8f],
      [0, 0.3, -0.3, 1.2, 0.7, 0.24, 0x9a8ab0, 0, 0, 0.4],
      [0, 0.32, 0.05, 0.42, 0.42, 0.42, 0xd8fff6, 1],
    ],
  },
]
// Where a few of the wrecks from the open lake turn up here.
const dumped = [
  ["party", 14, -50, 0],
  ["sedan", -88, -64, 0.6],
  ["wagon", 82, -72, 2.2],
  ["bus", -24, 74, 1.1],
  ["posts", 104, 4, 0.4],
] as const
// ---------------------------------------------------------------- the bottom
const bottom = () => {
  const bits: Bit[] = [],
    put = (x: number, z: number, b: Bit) =>
      bits.push([
        x + b[0],
        -depth(x, z) + b[1],
        z + b[2],
        b[3],
        b[4],
        b[5],
        b[6],
        b[7],
        b[8],
        b[9],
      ])
  for (let x = -HALF; x < HALF; x += CELL)
    for (let z = -HALF; z < HALF; z += CELL) {
      const cx = x + CELL / 2,
        cz = z + CELL / 2,
        d = depth(cx, cz),
        g = grit(cx, cz),
        ink = d > 19 ? MUD : d < 5 || (cz > 0 && cz < 16) ? ROCK : SAND,
        shade = 0.88 + g * 0.2,
        c =
          (min(255, ((ink >> 16) & 255) * shade) << 16) |
          (min(255, ((ink >> 8) & 255) * shade) << 8) |
          min(255, (ink & 255) * shade)
      // Deep enough to hide the step to its neighbours.
      bits.push([cx, -d - 5, cz, CELL + 0.02, 5, CELL + 0.02, c])
      if (g > 0.8) {
        const s = 0.5 + g * 1.4
        put(cx + g * 2 - 1, cz, [
          0,
          -0.3,
          0,
          s,
          s * 0.7,
          s * 0.8,
          ROCK,
          0,
          g * 6,
        ])
      }
      // Weed, thickest halfway down the slope.
      if (cz > -84 && cz < -4 && grit(cz, cx) > 0.62) {
        const n = 1 + floor(g * 3)
        for (let i = 0; i < n; i++) {
          const h = 1.6 + grit(cx + i, cz) * 3.4
          put(cx + i * 0.8 - 1, cz + g * 2 - 1, [
            0,
            -0.2,
            0,
            0.24,
            h,
            0.1,
            i % 2 ? 0x3f8a4a : 0x5aa84f,
            0.08,
            i,
            0.12,
          ])
        }
      }
    }
  // A steamer, on her side at the foot of the ridge, with a hole to swim into.
  const [sx, sz] = [48, 34],
    deck = -depth(sx, sz)
  const hull: Bit[] = []
  for (let i = -7; i <= 7; i++) {
    const w = 3.4 * (1 - (abs(i) / 8.6) ** 2.4),
      z = i * 1.7
    if (i === 1 || i === 2) {
      hull.push([-w, 0, z, 0.3, 1, 1.66, 0x6a4632])
      continue
    }
    hull.push(
      [-w, 0, z, 0.34, 3.4, 1.72, i % 2 ? 0x6a4632 : 0x7a5238],
      [w, 0, z, 0.34, 3.9, 1.72, i % 2 ? 0x6a4632 : 0x7a5238],
      [0, -0.2, z, w * 2, 0.4, 1.72, 0x5a3a2a],
    )
    if (i % 3 === 0) hull.push([0, 3.2, z, w * 2, 0.24, 0.4, 0x8a6246])
  }
  hull.push(
    [0.4, 3.4, -4, 4.2, 2, 4.4, 0x8a8a90],
    [0.4, 5.4, -4, 4.6, 0.2, 4.8, 0x6a4632],
    [0.2, 3.4, 1.6, 1.3, 5, 1.3, 0x3a3448],
    [0.2, 8.2, 1.6, 1.5, 0.5, 1.5, 0xc5203a],
    [-3.6, 1.2, 8, 0.4, 3, 3, 0x5a6278],
    [0, 3.2, -11.8, 0.2, 3.6, 0.2, 0x8a6246],
  )
  hull.forEach((b) => {
    const c = [...b] as unknown as Bit
    c[0] += sx
    c[1] += deck - 0.5
    c[2] += sz
    bits.push(c)
  })
  // A very old canoe, which is staying exactly where it is.
  for (let i = -5; i <= 5; i++) {
    const w = 0.7 * (1 - (abs(i) / 6.2) ** 2)
    put(-100, 40, [-w, 0, i * 0.8, 0.16, 0.5, 0.82, 0x4a3426])
    put(-100, 40, [w, 0, i * 0.8, 0.16, 0.5, 0.82, 0x4a3426])
    put(-100, 40, [0, -0.1, i * 0.8, w * 2, 0.2, 0.82, 0x3a2a20])
  }
  // Boulders and an arch at the gap, and somebody's bicycle.
  for (const [x, z, s] of [
    [-46, 6, 7],
    [-14, 9, 6],
    [-20, 4, 4],
    [70, 12, 6],
    [-84, 60, 5],
    [16, 74, 7],
    [104, 44, 6],
    [-110, 96, 8],
  ])
    for (let i = 0; i < 4; i++)
      put(x + sin(i * 2.1) * s * 0.4, z + cos(i * 1.7) * s * 0.4, [
        0,
        -0.6,
        0,
        s * (0.8 - i * 0.1),
        s * (0.4 + i * 0.16),
        s * (0.7 - i * 0.08),
        i % 2 ? ROCK : 0x6a7288,
        0,
        i * 0.7,
      ])
  bits.push([-30, -7, 7, 22, 3, 5, 0x6a7288], [-28, -4.4, 7, 14, 1.6, 4, ROCK])
  // Things that have been driven, carried or thrown out here since.
  for (const [id, x, z, turn] of dumped)
    for (const b of siteOf(id).bits)
      put(x, z, [
        b[0] * cos(turn) + b[2] * sin(turn),
        b[1] - 0.2,
        b[2] * cos(turn) - b[0] * sin(turn),
        b[3],
        b[4],
        b[5],
        b[6],
        b[7],
        (b[8] ?? 0) + turn,
        b[9],
      ])
  return bits
}
const hullAbove: Bit[] = [
  [0, -0.6, 0, 2.6, 0.7, 7, 0x26407c],
  [0, -0.5, 4, 1.7, 0.6, 1.4, 0x26407c],
  [0, 0.1, 0, 2.9, 0.3, 7.2, 0xfff1e2, 0.3],
  [0, -1, -3.7, 0.3, 0.8, 0.3, 0x3a3448],
  // A ladder, a shot line and a light on the end of it.
  ...[0, 1, 2, 3, 4].map((i): Bit => [
    1.7,
    -0.6 - i * 0.5,
    -1,
    0.6,
    0.08,
    0.1,
    0xcfd2e4,
    0.3,
  ]),
  [1.42, -2.8, -1, 0.07, 2.8, 0.07, 0xcfd2e4, 0.3],
  [1.98, -2.8, -1, 0.07, 2.8, 0.07, 0xcfd2e4, 0.3],
  [0, -6, 2, 0.08, 6, 0.08, 0xffd04a, 0.6],
  [0, -6.3, 2, 0.5, 0.5, 0.5, 0xffd04a, 1],
]
const BOAT: P2 = [0, -104]
type Tally = {
  life: number
  vents: number
  coins: number
  deep: number
  dug: number
  trips: number
}
const tasks: { name: string; is(t: Tally): boolean }[] = [
  { name: "Get a good look at 4 animals", is: (t) => t.life >= 4 },
  { name: "Dig up 3 things", is: (t) => t.dug >= 3 },
  { name: "Go below 25 m", is: (t) => t.deep >= 25 },
  { name: "Pick up 15 coins", is: (t) => t.coins >= 15 },
  { name: "Breathe from 2 bubble streams", is: (t) => t.vents >= 2 },
  { name: "Make 3 trips to the boat", is: (t) => t.trips >= 3 },
]
export function diving(w: World): Craft {
  const { engine: e } = w,
    free = w.mode === "free",
    kit = props(e),
    land = kit.make(bottom()),
    boat = kit.make(hullAbove),
    body = e.figure(dressed({ ...w.look, hand: "none" })),
    tank_ = kit.make([
      [0, 0, 0, 0.26, 0.62, 0.24, 0xffd04a, 0.2],
      [0, 0.62, 0, 0.12, 0.12, 0.12, 0xcfd2e4, 0.3],
    ]),
    fins = [-1, 1].map(() =>
      kit.make([[0, -0.5, 0.06, 0.26, 0.6, 0.06, 0x24b0c8, 0.3]]),
    ),
    motes = e.swarm(760),
    eye = chase(3.6)
  land.at(X, TOP, 0)
  boat.at(X + BOAT[0], TOP + 0.3, BOAT[1], 0.5)
  const y0 = (x: number, z: number) => TOP - depth(x, z),
    // A different ten every time, and the big ones always among them.
    haul = [...finds]
      .sort(
        (a, b) =>
          Math.random() * 500 +
          b.worth * 0.35 -
          Math.random() * 500 -
          a.worth * 0.35,
      )
      .slice(0, free ? finds.length : 11)
      .map((f) => {
        const prop = kit.make(f.bits)
        prop.at(X + f.at[0], y0(...f.at) - 0.05, f.at[1], f.worth, 0.12, 0.1)
        return { f, prop, got: 0, dug: 0 }
      }),
    coins = Array.from({ length: 46 }, (_, i) => {
      const a = i * 2.39996,
        r = 16 + i * 2.2,
        x = clamp(sin(a) * r, -HALF + 10, HALF - 10),
        z = clamp(cos(a) * r * 1.05 - 6, -HALF + 10, HALF - 10)
      return { x, z, y: y0(x, z) + 1 + (i % 4) * 0.9, got: false }
    }),
    // Air comes up out of the bottom in four places, and does for a refill.
    vents: P2[] = [
      [-46, -40],
      [22, 20],
      [-86, 66],
      [84, 70],
    ]
  // Whoever lives here. Schools go round, and the big ones have a beat.
  const swimmers: {
    prop: Prop
    f: (typeof fish)[number]
    x: number
    y: number
    z: number
    yaw: number
    s: number
    home: P2
    r: number
    off: number
    seen: boolean
    shy: number
  }[] = []
  const settle = (id: string, n: number, home: P2, r: number, s: number) => {
    const f = fish.find((q) => q.id === id)!
    for (let i = 0; i < n; i++)
      swimmers.push({
        prop: kit.make(model(f)),
        f,
        x: home[0],
        y: 0,
        z: home[1],
        yaw: 0,
        s: s * any(0.85, 1.15),
        home,
        r: r * any(0.7, 1.2),
        off: (i / n) * (n > 3 ? 1.5 : PI * 2) + home[0],
        seen: false,
        shy: 0,
      })
  }
  settle("bluegill", 7, [-14, -70], 12, 0.8)
  settle("perch", 8, [40, -34], 15, 0.9)
  settle("bass", 3, [-50, -44], 11, 1.5)
  settle("walleye", 4, [-6, 34], 20, 1.7)
  settle("pike", 2, [70, -10], 24, 2.6)
  settle("drum", 3, [-60, 50], 16, 2)
  settle("muskie", 1, [30, 62], 30, 3.8)
  settle("sturgeon", 1, [0, 92], 44, 5.4)
  // And everything that isn't a fish.
  const beasts: Animal[] = []
  ;(
    [
      ["crayfish", -20, -86],
      ["crayfish", 48, -70],
      ["crayfish", -70, -60],
      ["painted", 20, -76],
      ["painted", -54, -82],
      ["snapper", 70, -44],
      ["mudpuppy", -30, -30],
      ["mudpuppy", 60, 10],
      ["jelly", 6, -14],
      ["jelly", 12, -10],
      ["jelly", -4, -8],
      ["jelly", -66, 40],
      ["mussels", -90, -60],
      ["mussels", 40, 30],
      ["sponge", -14, -66],
      ["sponge", 90, -60],
      ["loon", 0, -60],
      ["muskrat", 34, -100],
      ["gar", -80, -34],
      ["bowfin", 100, -80],
      ["eel", 24, 84],
      ["eel", -50, 100],
      ["bozho", -10, 96],
    ] as const
  ).forEach(([id, bx, bz], i) => {
    if (id === "bozho" && !free && Math.random() < 0.6) return
    const l = lifeOf(id)
    beasts.push(animal(l, kit.make(l.bits), bx, bz, i * 0.37 + 0.1))
  })
  // Three things somebody on the boat would like done.
  const jobs = [...tasks]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((j) => ({ ...j, done: false })),
    tally = { life: 0, vents: 0, coins: 0, deep: 0, dug: 0, trips: 0 }
  const lungs = [1, 1.25, 1.55, 1.9][gear("dive.tank")],
    kicks = 1 + gear("dive.fins") * 0.09,
    lamp = 0.6 + gear("dive.lamp") * 0.35,
    finer = 1 + gear("dive.bag") * 0.08,
    nose = [64, 90, 130, 260][gear("dive.finder")]
  const walls = dumped.flatMap(([id, u, v, turn]) =>
    solids(siteOf(id).bits, u, TOP - depth(u, v) - 0.2, v, turn),
  )
  let lit = 0,
    dark = false,
    looking: Animal | null = null,
    venting = false
  let x = BOAT[0] + 4,
    z = BOAT[1] + 7,
    y = TOP - 2.6,
    yaw = 0.05,
    pitch = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    roll = 0,
    kick = 0,
    air = 1,
    t = free ? 0 : 300 - rough(110),
    carried = 0,
    banked = 0,
    things = 0,
    dig: (typeof haul)[number] | null = null,
    warned = false,
    out = 0,
    begun = 0,
    puff = 0,
    over: End | null = null
  const names: string[] = [],
    species = new Set<string>(),
    bubbles: number[][] = []
  const bank = () => {
    if (!carried) return
    banked += carried
    w.shout(`${carried} aboard`)
    w.sfx("all")
    carried = 0
    tally.trips++
  }
  const check = () => {
    for (const j of jobs)
      if (!j.done && j.is(tally)) {
        j.done = true
        banked += 150
        w.shout("Done: " + j.name + "  +150")
        w.sfx("all")
      }
  }
  return {
    at: () => ({ x, z, yaw }),
    end: () => over,
    frame(dt, now, k): Free {
      begun += dt
      if (!over) t += free ? dt : -dt
      const go = !over && !out,
        boost = go && k.down("shift"),
        up = go ? (k.down(" ") ? 1 : 0) - (k.down("c") ? 1 : 0) : 0,
        fwd = go ? k.y : 0,
        turn = go ? k.x : 0
      yaw -= turn * dt * 1.7
      const power = (boost ? 8.4 : 5.4) * kicks
      pitch = ease(pitch, clamp(up * 0.75, -0.8, 0.8), 2.6, dt)
      vx += (sin(yaw) * fwd * power - vx) * (1 - exp(-1.7 * dt))
      vz += (cos(yaw) * fwd * power - vz) * (1 - exp(-1.7 * dt))
      vy += (up * power * 0.72 - vy) * (1 - exp(-2 * dt))
      if (dig && !over) vx = vy = vz = 0
      x = clamp(x + vx * dt, -HALF + 6, HALF - 6)
      z = clamp(z + vz * dt, -HALF + 6, HALF - 6)
      y += vy * dt
      // Not through the bottom, the ridge or the arch.
      const low = y0(x, z) + 0.9
      if (y < low) {
        y = low
        vy = max(0, vy)
      }
      if (abs(z - 7) < 3.6 && abs(x + 30) < 12 && y > TOP - 8.2 && y < TOP - 2)
        y = y < TOP - 5 ? TOP - 8.2 : TOP - 2
      const me: [number, number, number] = [x, y, z]
      if (shove(me, walls, 0.6)) [x, y, z] = me
      y = min(y, TOP - 0.7)
      const speed = hypot(vx, vy, vz)
      kick += dt * (2.2 + speed * 1.5)
      roll = ease(roll, turn * 0.42, 4, dt)
      // --------------------------------------------------------------- air
      const near = hypot(x - BOAT[0], z - BOAT[1]),
        surfaced = y > TOP - 1.1,
        home = near < 9 && y > TOP - 4.5
      if (!free && !over) {
        air = clamp(
          air -
            ((dt / (boost ? 62 : 105)) *
              (1 + rough(0.6)) *
              (twisted("heavy") ? 1.3 : 1)) /
              lungs,
        )
        if (surfaced || home) air = clamp(air + dt * 0.5)
        let on = false
        for (const v of vents)
          if (hypot(x - v[0], z - v[1]) < 3.4 && y < y0(...v) + 12) {
            air = clamp(air + dt * 0.4)
            on = true
          }
        if (on && !venting) tally.vents++
        venting = on
        if (air < 0.25 && !warned) {
          warned = true
          w.sfx("whistle")
          w.say("Low on air. Go up, or find a stream of bubbles.")
        }
        if (air > 0.4) warned = false
        if (air <= 0 && !out) {
          out = 0.001
          w.shout("Out of air")
          w.sfx("gasp")
        }
      }
      if (home && !out) bank()
      if (out) {
        // Hauled up by whoever is minding the boat. Half of it goes back down.
        out += dt
        y = ease(y, TOP - 0.8, 2.2, dt)
        x = ease(x, BOAT[0] + 3, 0.9, dt)
        z = ease(z, BOAT[1] + 5, 0.9, dt)
        if (out > 3) {
          out = 0
          air = 1
          if (carried) {
            w.say(
              "The boat pulled you up. Half of what you had went back down.",
            )
            carried =
              round((carried * (0.5 + gear("dive.bag") * 0.12)) / 10) * 10
          }
        }
      }
      // ----------------------------------------------------------- treasure
      dig = null
      for (const h of haul) {
        if (h.got) {
          if (h.got < 1.4) {
            h.got += dt
            h.prop.at(
              x + X,
              y + 0.6 + h.got,
              z,
              now * 4,
              0,
              0,
              max(0.02, 1 - h.got * 0.8),
            )
          } else h.prop.show(false)
          continue
        }
        const [hx, hz] = h.f.at,
          d = hypot(x - hx, z - hz, y - y0(hx, hz) - 0.6)
        if (d > 3.4 || out || over) {
          h.dug = max(0, h.dug - dt)
          continue
        }
        if (h.f.dig && h.dug < h.f.dig) {
          if (speed < 2.6 && up <= 0 && !fwd) {
            dig = h
            h.dug += dt
            if (Math.random() < dt * 9)
              bubbles.push([
                hx + any(-1, 1),
                y0(hx, hz),
                hz + any(-1, 1),
                0.2,
                1,
              ])
          }
          continue
        }
        h.got = 0.001
        things++
        names.push(h.f.name)
        const worth = round((h.f.worth * finer) / 5) * 5
        if (h.f.dig) tally.dug++
        if (free) banked += worth
        else carried += worth
        w.shout(h.f.name)
        w.say(h.f.said ?? `Worth ${worth}. Get it back to the boat.`)
        w.sfx(h.f.worth > 400 ? "all" : "found")
      }
      for (const c of coins)
        if (!c.got && !over && hypot(x - c.x, y - c.y, z - c.z) < 2) {
          c.got = true
          if (free) banked += 15
          else carried += 15
          tally.coins++
          w.sfx("coin")
        }
      // --------------------------------------------------- everything with legs
      for (const a of beasts) {
        live(
          a,
          now,
          dt,
          [x, y, z],
          (u, v) => y0(clamp(u, -HALF, HALF), clamp(v, -HALF, HALF)),
          TOP,
          begun < 0.1,
        )
        place(a, now, (u) => X + u)
      }
      const was = looking
      looking =
        over || out
          ? null
          : study(beasts, dt, [x, y, z], [sin(yaw), cos(yaw)], (a) => {
              const fresh = sighted(a.l.id),
                pays = round((a.l.worth * (fresh ? 2 : 1)) / 5) * 5
              tally.life++
              banked += pays
              w.shout(`${a.l.name}  +${pays}`)
              w.say(a.l.said)
              w.sfx(fresh ? "all" : "found")
            })
      if (looking && looking !== was) w.sfx("tick")
      tally.deep = max(tally.deep, TOP - y)
      if (!free && !over) check()
      if (k.hit("f")) {
        dark = !dark
        w.sfx("tap")
      }
      lit = ease(lit, dark ? 0 : clamp((TOP - y - 5) / 6) * lamp, 3, dt)
      // --------------------------------------------------------------- fish
      for (const s of swimmers) {
        const a = now * (1.1 / s.r) * (0.7 + s.f.wild * 0.4) + s.off,
          d0 = hypot(s.x - x, s.y - y, s.z - z)
        // The small ones scatter. The big one does not care about anybody.
        s.shy = ease(s.shy, d0 < 5 && s.f.id !== "sturgeon" ? 1 : 0, 2.5, dt)
        const r = s.r + s.shy * 5 + sin(now * 0.6 + s.off * 3) * 1.4,
          nx = s.home[0] + cos(a) * r,
          nz = s.home[1] + sin(a) * r * 0.8,
          floor_ = y0(nx, nz)
        const ny = min(
          TOP - 1.4,
          floor_ + 1.3 + s.s * 0.5 + (sin(now * 0.4 + s.off * 2) + 1) * 1.3,
        )
        const px = s.x,
          pz = s.z
        s.x = ease(s.x, nx, 3, dt)
        s.z = ease(s.z, nz, 3, dt)
        s.y = begun < 0.1 ? ny : ease(s.y, ny, 2, dt)
        const way = atan2(s.x - px, s.z - pz)
        if (hypot(s.x - px, s.z - pz) > 0.0005)
          s.yaw += wrap(way - s.yaw) * (1 - exp(-6 * dt))
        s.prop.at(
          X + s.x,
          s.y,
          s.z,
          s.yaw + sin(now * (7 - s.s * 0.7) + s.off * 5) * 0.16,
          0,
          0,
          s.s,
        )
        if (!s.seen && d0 < 5 + s.s) {
          s.seen = true
          if (!species.has(s.f.id)) {
            species.add(s.f.id)
            banked += round(20 + s.f.high * 4)
            w.shout(s.f.name)
            w.sfx("found")
          }
        }
      }
      if (!free && t <= 0 && !over) {
        // Time is called with them still down there. The boat takes what it has.
        if (home) bank()
        w.sfx("horn")
        over = {
          score: banked,
          text: things
            ? banked > 2500
              ? "The Historical Society would like a word."
              : "Not bad for a lake that mostly has sunglasses in it."
            : "Nothing but good fish and bad visibility.",
          rows: [
            ["Brought up", `${things} of ${haul.length}`],
            ["Animals seen", String(tally.life + species.size)],
            ["Jobs done", `${jobs.filter((j) => j.done).length} of 3`],
            ["Coins", String(coins.filter((c) => c.got).length)],
          ],
        }
      }
      // --------------------------------------------------- what is seen of it
      const lying = clamp(speed / 3, 0.25, 1) * (PI / 2 - 0.12),
        lean = lying - pitch * (0.5 + speed * 0.08),
        flap = sin(kick * 2.2) * (0.22 + min(0.3, speed * 0.05))
      body.pose({
        x: X + x,
        y: y - 0.7 * cos(lean) - 0.1,
        z,
        yaw,
        pitch: lean,
        roll,
        floor: -90,
        size: 1,
        swing: [
          0,
          -0.6 * clamp(speed / 3),
          dig ? 1.2 + sin(now * 14) * 0.5 : -0.35,
          dig ? 1.2 - sin(now * 14) * 0.5 : -0.35,
          flap,
          -flap,
        ],
        side: [0, 0, -0.25, 0.25, 0, 0],
      })
      const fx = sin(yaw),
        fz = cos(yaw),
        // A spot on the diver: so far up the back, and so far behind it.
        on = (h: number, b: number, s = 0): [number, number, number] => {
          const f = h * sin(lean) - b * cos(lean),
            v = h * cos(lean) + b * sin(lean)
          return [
            X + x + fx * f + cos(yaw) * s,
            y - 0.7 * cos(lean) - 0.1 + v,
            z + fz * f - sin(yaw) * s,
          ]
        }
      tank_.at(...on(0.85, 0.34), yaw, lean, 0)
      fins.forEach((f, i) =>
        f.at(
          ...on(0.12, 0, i ? 0.15 : -0.15),
          yaw,
          lean + (i ? flap : -flap) * 1.6,
          0,
        ),
      )
      let n = 0
      const put = (
        a: number,
        b: number,
        c: number,
        s: number,
        ink: number,
        g: number,
      ) => {
        if (n < 758) motes.set(n++, X + a, b, c, s, ink, g)
      }
      // Bubbles: a breath every few seconds, and the vents all the time.
      puff -= dt
      if (puff < 0) {
        puff = any(1.4, 2.6)
        for (let i = 0; i < 6; i++)
          bubbles.push([
            x + fx * 0.8 + any(-0.2, 0.2),
            y + 0.2 + i * 0.16,
            z + fz * 0.8 + any(-0.2, 0.2),
            any(0.08, 0.2),
            0,
          ])
      }
      for (const v of vents)
        if (Math.random() < dt * 11)
          bubbles.push([
            v[0] + any(-1, 1),
            y0(...v),
            v[1] + any(-1, 1),
            any(0.14, 0.42),
            0,
          ])
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i]
        b[1] += (b[4] ? 0.7 : 3.2) * dt
        b[0] += sin(now * 5 + i) * dt * 0.5
        if (
          b[1] > TOP ||
          bubbles.length > 260 ||
          (b[4] && (b[4] -= dt * 0.8) <= 0)
        ) {
          bubbles[i] = bubbles[bubbles.length - 1]
          bubbles.pop()
          continue
        }
        put(b[0], b[1], b[2], b[3], b[4] ? SAND : 0xd8f8ff, b[4] ? 0.1 : 0.7)
      }
      for (const c of coins)
        if (!c.got) {
          const f = abs(sin(now * 2 + c.x))
          put(c.x, c.y, c.z, 0.26 + f * 0.16, 0xffd04a, 1)
        }
      // A shaft of light over anything worth having, seen through the murk.
      for (const h of haul)
        if (!h.got) {
          const [hx, hz] = h.f.at,
            b = y0(hx, hz),
            d = hypot(x - hx, z - hz)
          if (d < nose)
            for (let i = 0; i < 7; i++)
              put(
                hx + sin(now + i * 0.9) * 0.4,
                b + 1.8 + ((now * 0.9 + i) % 7) * 0.8,
                hz + cos(now + i * 0.9) * 0.4,
                0.16,
                0xffe88a,
                1,
              )
        }
      // Specks in the water, so that going anywhere looks like it.
      for (let i = 0; i < 90; i++) {
        const wrap_ = (v: number, c: number, r: number) =>
          ((((v - c) % r) + r * 1.5) % r) - r / 2 + c
        put(
          wrap_(i * 7.31 + sin(now * 0.2 + i), x, 26),
          min(TOP - 0.2, wrap_(i * 3.17 - now * 0.1, y, 16)),
          wrap_(i * 5.77 + now * 0.2, z, 26),
          0.045,
          0xbfe8e8,
          0.6,
        )
      }
      motes.draw(n)
      const far = 5.6 - pitch * 0.4
      let ey = y + 1.5 - pitch * 2.2
      const ex = x - fx * far,
        ez = z - fz * far
      ey = max(ey, y0(ex, ez) + 0.8)
      // Over anything between the camera and the diver, not through it.
      for (const s of [0.3, 0.55, 0.8])
        ey = max(
          ey,
          (y0(x - fx * far * s, z - fz * far * s) + 0.7 - (y + 0.4) * (1 - s)) /
            s,
        )
      ey = min(ey, TOP - 0.35)
      const see = sightline([x, y + 0.4, z], [ex, ey, ez], walls)
      const [eye_, look] = eye(
        dt,
        [
          X + x + (ex - x) * see,
          y + 0.4 + (ey - y - 0.4) * see,
          z + (ez - z) * see,
        ],
        [X + x + fx * 5, y + 0.4 + pitch * 3, z + fz * 5],
        1.2,
      )
      return {
        eye: eye_,
        look,
        // Upright, the picture is narrow, so the lens is wider.
        fov: (innerHeight > innerWidth ? 78 : 58) + (boost ? 5 : 0),
        room: true,
        away: true,
        roll: -roll * 0.12,
        torch: lit,
        on: [X + x, y, z],
      }
    },
    shown() {
      const next = haul
          .filter((h) => !h.got)
          .map((h) => ({ h, d: hypot(h.f.at[0] - x, h.f.at[1] - z) }))
          .sort((a, b) => a.d - b.d)[0],
        full = !free && carried >= 300
      return {
        big: clock(t),
        rows: [
          `${round(TOP - y)} m down`,
          `${banked.toLocaleString("en-US")} points`,
          carried ? `${carried} to bring up` : "",
          ...(free ? [] : jobs.map((j) => (j.done ? "✓ " : "") + j.name)),
        ],
        bar: free ? undefined : air,
        bad: air < 0.25,
        goal: out
          ? "Going up"
          : dig
            ? "Digging. Hold still"
            : looking
              ? "Keep it in front of you"
              : !free && air < 0.22
                ? "Get some air"
                : full
                  ? "Take it back to the boat"
                  : next
                    ? `Something ${round(next.d)} m that way`
                    : "That’s everything. Back to the boat",
        to: (full || !next || (!free && air < 0.22)
          ? [BOAT[0], BOAT[1]]
          : next.h.f.at) as P2,
      }
    },
    dots: () => [],
    drop() {
      kit.drop()
      body.drop()
      motes.drop()
    },
  }
}
