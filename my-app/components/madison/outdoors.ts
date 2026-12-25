import type { Bit } from "./engine"
import type { Picture, Room, Spot } from "./rooms"
import type { Beast } from "./wildbook"

// Three places past the edge of the walking map, each standing where it really
// is, so what can be seen from it is what can really be seen from it: Henry
// Vilas Zoo by Lake Wingra, Curtis Prairie at the Arboretum, and the tip of
// Picnic Point. They are rooms without a roof. Laid out in metres from the middle,
// x east and z south, from the zoo's own map and what the Arboretum and the
// Lakeshore Preserve say about theirs.
const { sin, cos, abs, hypot, PI, floor, min, max } = Math
type P2 = [number, number]
export type Pen = {
  // Who lives in it, and the ground they have: middle, width and depth.
  who: string[]
  x: number
  z: number
  w: number
  d: number
  // Water to swim in instead of ground to stand on.
  wet?: boolean
}
export type World = {
  pens?: Pen[]
  // How likely somebody from the book is to turn up here on their own, and how
  // many at once.
  most?: number
  odds?(b: Beast): number
  // What sort of ground it is at a spot, in the letters species.ts uses, and how
  // high the water is.
  kind?(x: number, z: number): string
  sea?: number
}
let s = 11
const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
const any = (a: number, b: number) => a + rand() * (b - a)
const shade = (n: number, k: number) => {
  const f = (q: number) => min(255, Math.round(((n >> q) & 255) * k))
  return (f(16) << 16) | (f(8) << 8) | f(0)
}
const grass = 0x44803a,
  path = 0x928872,
  wood = 0x7a5236,
  rock = 0x9a94a4,
  water = 0x2c6a9c,
  iron = 0x2e2a44
// Bits turn the other way from everything else, so a finished place is put right
// all at once, here.
const squared = (bits: Bit[]) =>
  bits.map((b) => {
    if (b[8]) b[8] = -b[8]
    return b
  })
// Lawn is never one green. Low patches, darker and lighter.
const patchy = (
  bits: Bit[],
  n: number,
  w: number,
  d: number,
  ink: number,
  ok: (x: number, z: number) => boolean,
) => {
  for (let i = 0; i < n; i++) {
    const x = Math.round(any(-w / 2, w / 2) * 2) / 2,
      z = Math.round(any(-d / 2, d / 2) * 2) / 2
    if (ok(x, z))
      bits.push(
        flat(
          x,
          z,
          any(0.5, 2.6),
          any(0.5, 2.2),
          shade(ink, [0.86, 0.92, 1.08, 1.14][i % 4]),
          0.008 + (i % 5) * 0.002,
        ),
      )
  }
}
// A slab of ground with sides that go well down, so no edge hangs in the air.
const slab = (
  x: number,
  z: number,
  w: number,
  d: number,
  ink: number,
  y = 0,
  yaw = 0,
): Bit => [x, y - 14, z, w, 14, d, ink, 0, yaw]
const flat = (
  x: number,
  z: number,
  w: number,
  d: number,
  ink: number,
  y = 0.02,
  yaw = 0,
): Bit => [x, y - 0.1, z, w, 0.1, d, ink, 0, yaw]
const leafy = (x: number, z: number, k = 1, ink = 0x4a8a3e, y = 0): Bit[] => {
  const h = 3 * k,
    out: Bit[] = [
      [x, y, z, 0.5 * k, h + k, 0.5 * k, wood, 0, rand() * 3],
      [x, y + h, z, 3 * k, 2.2 * k, 3 * k, ink, 0, rand() * 3],
    ]
  // A crown of clumps, lighter the higher they sit.
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4 + rand(),
      up = i / 12,
      r = (1.9 - up * 1.5) * k,
      w = any(1.1, 1.8) * k
    out.push([
      x + sin(a) * r,
      y + h - 0.5 * k + up * 2.7 * k,
      z + cos(a) * r,
      w,
      w * 0.8,
      w,
      shade(ink, 0.78 + up * 0.42 + rand() * 0.1),
      0,
      a,
    ])
  }
  return out
}
const pine = (x: number, z: number, k = 1, y = 0): Bit[] => [
  [x, y, z, 0.4 * k, 1.8 * k, 0.4 * k, wood],
  ...[3.4, 2.8, 2.1, 1.4, 0.7].map((w, i): Bit => [
    x,
    y + (1.2 + i * 1.25) * k,
    z,
    w * k,
    1.35 * k,
    w * k,
    shade(0x2f6a4a, 0.86 + i * 0.09),
    0,
    i * 0.4,
  ]),
]
const bush = (x: number, z: number, k: number, ink: number): Bit[] => [
  [x, 0, z, 1.7 * k, 1.1 * k, 1.5 * k, ink, 0, k * 3],
  [x + 0.3 * k, 0.8 * k, z, 1.1 * k, 0.7 * k, 1.1 * k, shade(ink, 1.15), 0, k],
]
const bench = (x: number, z: number, yaw: number): Bit[] => [
  [x, 0.42, z, 1.9, 0.09, 0.5, 0x9a6a44, 0, yaw],
  [
    x - sin(yaw) * 0.24,
    0.52,
    z - cos(yaw) * 0.24,
    1.9,
    0.5,
    0.07,
    0x9a6a44,
    0,
    yaw,
  ],
  [x, 0, z, 1.6, 0.42, 0.3, iron, 0, yaw],
]
// A rail round something, with posts.
const fence = (
  x: number,
  z: number,
  w: number,
  d: number,
  high = 1.1,
  ink = wood,
): Bit[] => {
  const out: Bit[] = []
  for (const k of [-1, 1]) {
    for (const y of [high * 0.45, high * 0.92]) {
      out.push([x, y, z + (k * d) / 2, w, 0.09, 0.09, ink])
      out.push([x + (k * w) / 2, y, z, 0.09, 0.09, d, ink])
    }
    for (let i = 0, n = Math.ceil(w / 2.4); i <= n; i++)
      out.push([
        x - w / 2 + (w * i) / n,
        0,
        z + (k * d) / 2,
        0.15,
        high + 0.08,
        0.15,
        shade(ink, 0.8),
      ])
    for (let i = 1, n = Math.ceil(d / 2.4); i < n; i++)
      out.push([
        x + (k * w) / 2,
        0,
        z - d / 2 + (d * i) / n,
        0.15,
        high + 0.08,
        0.15,
        shade(ink, 0.8),
      ])
  }
  return out
}
const boulder = (x: number, z: number, k: number, ink = rock): Bit[] => [
  [x, -0.1, z, 1.8 * k, 0.9 * k, 1.4 * k, ink, 0, k * 5],
  [
    x + 0.2 * k,
    0.7 * k,
    z - 0.1 * k,
    1.1 * k,
    0.6 * k,
    0.9 * k,
    shade(ink, 1.12),
    0,
    k * 2,
  ],
]
// A board with a name and a line on it, on two posts.
const sign = (
  x: number,
  z: number,
  yaw: number,
  name: string,
  line: string,
  tone = "#2f6a4a",
  wide = 2.6,
): { bits: Bit[]; pic: Picture } => ({
  bits: [
    [
      x - cos(yaw) * wide * 0.4,
      0,
      z + sin(yaw) * wide * 0.4,
      0.13,
      2.2,
      0.13,
      wood,
    ],
    [
      x + cos(yaw) * wide * 0.4,
      0,
      z - sin(yaw) * wide * 0.4,
      0.13,
      2.2,
      0.13,
      wood,
    ],
    [x, 1.02, z, wide + 0.14, 1.2, 0.1, shade(wood, 0.7), 0, yaw],
  ],
  pic: {
    at: [x + sin(yaw) * 0.08, 1.62, z + cos(yaw) * 0.08],
    wide,
    high: 1.05,
    yaw,
    w: 156,
    h: 63,
    draw(c) {
      c.fillStyle = tone
      c.fillRect(0, 0, 156, 63)
      c.strokeStyle = "#fff4e0"
      c.lineWidth = 2
      c.strokeRect(4, 4, 148, 55)
      c.textAlign = "center"
      c.fillStyle = "#fff4e0"
      const face =
        getComputedStyle(document.body).getPropertyValue("--font-pixel") ||
        "monospace"
      const put = (t: string, size: number, y: number) => {
        for (; size > 7; size--) {
          c.font = `${size}px ${face}`
          if (c.measureText(t).width < 138) break
        }
        c.fillText(t, 78, y)
      }
      put(name, 23, 29)
      c.fillStyle = "#e8d8a8"
      put(line, 13, 48)
    },
  },
})
const within = (p: Pen, x: number, z: number, r = 0) =>
  abs(x - p.x) < p.w / 2 + r && abs(z - p.z) < p.d / 2 + r

// ------------------------------------------------------------------- the zoo
const ZW = 132,
  ZD = 92
export const pens: Pen[] = [
  { who: ["grizzly-bear", "grizzly-bear"], x: -47, z: -26, w: 26, d: 17 },
  { who: ["zoo-badger", "zoo-badger"], x: -21, z: -26, w: 10, d: 12 },
  { who: ["sandhill-crane", "sandhill-crane"], x: -9, z: -26, w: 10, d: 12 },
  {
    who: [
      "american-flamingo",
      "american-flamingo",
      "chilean-flamingo",
      "american-flamingo",
      "chilean-flamingo",
    ],
    x: 15,
    z: -26,
    w: 19,
    d: 13,
  },
  {
    who: ["reticulated-giraffe", "reticulated-giraffe"],
    x: 47,
    z: -26,
    w: 26,
    d: 17,
  },
  { who: ["polar-bear", "polar-bear"], x: -47, z: 0, w: 26, d: 16 },
  {
    who: ["harbor-seal", "harbor-seal", "harbor-seal"],
    x: -15,
    z: 0,
    w: 21,
    d: 12,
    wet: true,
  },
  { who: ["red-panda", "red-panda"], x: 9, z: 0, w: 11, d: 11 },
  {
    who: ["white-handed-gibbon", "white-handed-gibbon"],
    x: 22,
    z: 0,
    w: 11,
    d: 11,
  },
  { who: ["african-lion", "african-lion"], x: 47, z: 0, w: 26, d: 16 },
  {
    who: [
      "african-penguin",
      "african-penguin",
      "african-penguin",
      "african-penguin",
    ],
    x: -53,
    z: 26,
    w: 15,
    d: 12,
  },
  {
    who: ["crested-porcupine", "crested-porcupine"],
    x: -39,
    z: 26,
    w: 9,
    d: 12,
  },
  {
    who: ["pygmy-goat", "pygmy-goat", "pygmy-goat"],
    x: 11,
    z: 26,
    w: 13,
    d: 12,
  },
  {
    who: ["red-footed-tortoise", "red-footed-tortoise"],
    x: 23,
    z: 26,
    w: 9,
    d: 12,
  },
  {
    who: ["meerkat", "meerkat", "meerkat", "meerkat"],
    x: 42,
    z: 26,
    w: 12,
    d: 12,
  },
  { who: ["aardvark"], x: 55, z: 26, w: 10, d: 12 },
  { who: ["koi", "koi", "koi", "koi"], x: 0, z: -13, w: 8, d: 5, wet: true },
]
const MERRY: P2 = [-15, 27]
const label: Record<string, [string, string]> = {
  "grizzly-bear": ["Grizzly bears", "Please don’t wave food"],
  "zoo-badger": ["American badgers", "Wisconsin Heritage"],
  "sandhill-crane": ["Sandhill cranes", "Wisconsin Heritage"],
  "american-flamingo": ["Flamingos", "Two kinds. Count them"],
  "reticulated-giraffe": ["Giraffes", "Look up"],
  "polar-bear": ["Polar bears", "Arctic Passage"],
  "harbor-seal": ["Harbor seals", "Arctic Passage"],
  "red-panda": ["Red pandas", "Try the tree"],
  "white-handed-gibbon": ["Gibbons", "Loud before nine"],
  "african-lion": ["Lions", "Asleep, probably"],
  "african-penguin": ["Penguins", "Rush hour at noon"],
  "crested-porcupine": ["Porcupines", "Do not pet"],
  "pygmy-goat": ["Goats", "Hold on to your map"],
  "red-footed-tortoise": ["Tortoises", "Take your time"],
  meerkat: ["Meerkats", "They saw you first"],
  aardvark: ["Aardvark", "First in the dictionary"],
}
const zooRoom = (): Room => {
  s = 11
  const bits: Bit[] = [slab(0, 0, ZW + 16, ZD + 16, grass)],
    pictures: Picture[] = [],
    post = (v: ReturnType<typeof sign>) => {
      bits.push(...v.bits)
      pictures.push(v.pic)
    }
  patchy(bits, 700, ZW + 14, ZD + 14, grass, () => true)
  // Paths: three across, three down.
  for (const z of [-39, -13, 13, 39]) bits.push(flat(0, z, ZW - 4, 5, path))
  for (const x of [-64, -31, 0, 31, 64])
    bits.push(flat(x, 0, 4.6, 83, path, 0.025))
  pens.forEach((p) => {
    const k = p.who[0],
      cold = /polar|penguin/.test(k),
      dry = /lion|giraffe|meerkat|aard|porcupine|tortoise/.test(k)
    if (p.wet) {
      bits.push(
        flat(p.x, p.z, p.w + 1.4, p.d + 1.4, 0x8a8698, 0.24),
        flat(p.x, p.z, p.w, p.d, water, 0.3),
        flat(
          p.x - p.w * 0.2,
          p.z,
          p.w * 0.3,
          p.d * 0.4,
          shade(water, 1.2),
          0.32,
        ),
      )
      if (k === "koi") return
    } else
      bits.push(
        flat(
          p.x,
          p.z,
          p.w,
          p.d,
          cold ? 0xb8c4d4 : dry ? 0x948868 : 0x568a40,
          0.05,
        ),
      )
    bits.push(
      ...fence(p.x, p.z, p.w + 0.6, p.d + 0.6, 1.05, cold ? 0x8a94a8 : wood),
    )
    // Something in there to be on, or behind.
    const big = p.w > 18
    if (k === "polar-bear") {
      bits.push(
        flat(p.x + 5, p.z + 2, 11, 8, 0x3a7eae, 0.09),
        ...boulder(p.x - 9, p.z - 4, 2.4, 0xeaf0f8),
        ...boulder(p.x - 5, p.z - 5.6, 1.7, 0xd8e2ee),
        ...boulder(p.x - 11, p.z + 3, 1.6, 0xf6faff),
      )
    } else if (k === "grizzly-bear")
      bits.push(
        flat(p.x, p.z + 4, p.w, 3, 0x3a7eae, 0.09),
        ...boulder(p.x - 8, p.z - 5, 2.2),
        ...pine(p.x + 9, p.z - 5.5, 1.1),
        ...pine(p.x + 4, p.z - 6, 0.8),
        [p.x - 1, 0.1, p.z - 2, 5, 0.6, 0.6, wood, 0, 0.4],
      )
    else if (k === "harbor-seal")
      bits.push(
        ...boulder(p.x + 7, p.z - 3, 1.5),
        ...boulder(p.x + 8.4, p.z - 1, 1.1),
      )
    else if (k === "african-lion")
      bits.push(
        ...boulder(p.x + 6, p.z - 3, 3, 0xc89a68),
        ...boulder(p.x + 2, p.z - 5, 1.8, 0xb88a58),
        ...leafy(p.x - 9, p.z - 4.5, 1.1, 0x8a9a44),
      )
    else if (k === "reticulated-giraffe")
      bits.push(
        ...leafy(p.x - 9, p.z - 5, 1.7, 0x7a9a44),
        ...leafy(p.x + 10, p.z - 5, 1.5, 0x6a8a3e),
        [p.x + 2, 0, p.z - 6, 0.4, 5, 0.4, wood],
        [p.x + 2, 4.4, p.z - 5.6, 1.4, 0.9, 0.8, 0xc8a850],
      )
    else if (k === "american-flamingo")
      bits.push(
        flat(p.x + 2, p.z, 11, 7.6, 0x3a869c, 0.09),
        ...bush(p.x - 7, p.z - 4, 1.2, 0x3f8a5a),
      )
    else if (k === "white-handed-gibbon")
      bits.push(
        ...[-3.4, 0, 3.4].map((x): Bit => [
          p.x + x,
          0,
          p.z - 2,
          0.3,
          5,
          0.3,
          wood,
        ]),
        [p.x, 4.6, p.z - 2, 7.4, 0.2, 0.2, 0xd8b478],
        [p.x, 3.2, p.z - 2, 7.4, 0.12, 0.12, 0xd8b478],
      )
    else if (k === "red-panda")
      bits.push(
        ...leafy(p.x - 2.4, p.z - 2.6, 0.9, 0x5a9a5a),
        [p.x + 2, 1.2, p.z - 2, 4, 0.2, 0.7, wood, 0, 0.3],
        [p.x + 3.2, 0, p.z - 2.4, 0.24, 1.2, 0.24, wood],
        [p.x + 0.8, 0, p.z - 1.6, 0.24, 1.2, 0.24, wood],
      )
    else if (k === "african-penguin")
      bits.push(
        flat(p.x + 3, p.z + 1, 7, 6, 0x3a7eae, 0.09),
        ...boulder(p.x - 4, p.z - 3, 1.6, 0xb8c0d0),
      )
    else if (/goat|badger/.test(k))
      bits.push(
        [p.x, 0, p.z - p.d / 2 + 2, 3, 1.7, 2, 0xa83a34],
        [p.x, 1.7, p.z - p.d / 2 + 2, 3.5, 0.3, 2.5, 0x4a3a44],
        [p.x, 0, p.z - p.d / 2 + 3.02, 0.9, 1.1, 0.06, iron],
      )
    else bits.push(...boulder(p.x + p.w * 0.2, p.z - p.d * 0.25, 1.1, 0xb08a60))
    const l = label[k]
    if (l) {
      // On whichever side the wider path is.
      const south = p.z < 10
      post(
        sign(
          p.x + (big ? p.w * 0.28 : 0),
          p.z + (south ? p.d / 2 + 1.1 : -p.d / 2 - 1.1),
          south ? 0 : PI,
          l[0],
          l[1],
          cold || k === "harbor-seal" ? "#2a5a8a" : "#2f6a4a",
          big ? 2.8 : 2.3,
        ),
      )
    }
  })
  // The carousel stands on its own floor. What goes round is in fair().
  const [mx, mz] = MERRY
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2
    bits.push([
      mx + sin(a) * 3.1,
      0,
      mz + cos(a) * 3.1,
      3.4,
      0.3,
      6.4,
      0xd8c8b0,
      0,
      a,
    ])
  }
  // The gate, the ticket hut that never sells a ticket, and trees all round.
  bits.push(
    [-5, 0, -44, 1.2, 4.6, 1.2, 0xb08a70],
    [5, 0, -44, 1.2, 4.6, 1.2, 0xb08a70],
    [0, 4.2, -44, 12, 1.4, 0.8, 0x2f6a4a],
    [10, 0, -43.4, 4, 2.9, 3, 0xc8a078],
    [10, 2.9, -43.4, 4.8, 0.5, 3.8, 0x7a3a34],
    [10, 1.1, -41.86, 2, 1, 0.08, 0xffe2a0, 0.7],
  )
  pictures.push({
    at: [0, 4.92, -43.55],
    wide: 11,
    high: 1.2,
    yaw: 0,
    w: 330,
    h: 36,
    draw(c) {
      c.fillStyle = "#2f6a4a"
      c.fillRect(0, 0, 330, 36)
      c.fillStyle = "#fff4e0"
      c.textAlign = "center"
      c.font = `26px ${getComputedStyle(document.body).getPropertyValue("--font-pixel") || "monospace"}`
      c.fillText("Henry Vilas Zoo, always free", 165, 27, 310)
    },
  })
  pictures.push({
    ...pictures[pictures.length - 1],
    at: [0, 4.92, -44.45],
    yaw: PI,
  })
  for (let x = -70; x <= 70; x += 7) {
    if (abs(x) > 7)
      bits.push(...leafy(x + any(-2, 2), -49 + any(-1, 1), any(1, 1.5)))
    if (abs(x) > 22)
      bits.push(
        ...leafy(x + any(-2, 2), 49 + any(-1, 1), any(0.9, 1.3), 0x5a8a3a),
      )
  }
  for (let z = -42; z <= 42; z += 7)
    for (const k of [-1, 1])
      bits.push(
        ...(rand() < 0.4
          ? pine(k * 71 + any(-1, 1), z, any(1, 1.5))
          : leafy(k * 71 + any(-1, 1), z, any(1, 1.4))),
      )
  for (const [x, z, a] of [
    [-6, 36, 0],
    [6, 36, 0],
    [-28, -9.6, PI],
    [28, 9.6, 0],
    [3.6, 5, PI / 2],
    [-3.6, 16, -PI / 2],
  ])
    bits.push(...bench(x, z, a))
  post(sign(0, 44.4, PI, "Lake Wingra", "The small one. It counts", "#2a5a8a"))
  const spots: Spot[] = [
    { at: [0, -42.4], r: 3.4, label: "Go back up Randall Avenue", act: "out" },
    {
      at: [mx, mz + 8],
      r: 4,
      label: "Ride the carousel",
      act: "ride:carousel",
    },
    { at: [31, 13], r: 3.6, label: "Ride the zoo train", act: "ride:train" },
    {
      at: [-31, -13],
      r: 3.8,
      label: "Work the feeding train",
      act: "play:feed",
    },
  ]
  return {
    id: "zoo",
    name: "Henry Vilas Zoo",
    door: [-2012, 806],
    label: "Walk down Randall to the zoo",
    out: PI,
    start: [0, -38, 0],
    bits: squared(bits),
    pictures,
    lid: 60,
    spots,
    words:
      "Free since 1911. Everybody in the pens has a page in the wildlife book.",
    folk: [
      {
        at: [13.4, -42.6],
        face: -0.9,
        seed: 41,
        name: "The keeper",
        say: [
          "It’s free. It’s always been free. You can put your card away.",
          "If you want a good picture, wait until they look at you. They always do, eventually.",
          "The badgers used to be Dekker and Kaminsky. Try explaining that to a school group from Iowa.",
        ],
      },
      { at: [-20, 7.8], face: PI, seed: 12 },
      { at: [-18.6, 8], face: PI, seed: 77 },
      { at: [30, -15.4], face: 1.6, seed: 23 },
      { at: [12, 33.6], face: PI, seed: 5, wave: true },
    ],
    place: [-2130, 14.6, 1800],
    open: {
      pens,
      most: 3,
      odds: (b) =>
        b.set === "birds" && b.size < 0.7 ? 1 : b.set === "wings" ? 0.8 : 0,
      kind: () => "lgwa",
    },
    floor(x, z) {
      if (abs(x) > ZW / 2 + 1 || abs(z) > ZD / 2) return null
      if (pens.some((p) => within(p, x, z, 0.5))) return null
      if (hypot(x - mx, z - mz) < 6.6) return null
      if (z < -42.8 && abs(x) > 4.2) return null
      return 0
    },
    inside: () => true,
  }
}
// ---------------------------------------------------------------- the prairie
// The stand by the boards, and how high its floor is.
export const STAND: [number, number, number] = [10, 2.6, -9]
export const BOARDS: P2[] = [
  [0, 20],
  [-4, 6],
  [6, -8],
  [2, -24],
  [-14, -36],
]
const along = (x: number, z: number, line: P2[], r: number) => {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      [c, d] = line[i],
      l = (c - a) ** 2 + (d - b) ** 2,
      t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l))
    if (hypot(x - a - (c - a) * t, z - b - (d - b) * t) < r) return true
  }
  return false
}
const prairieRoom = (): Room => {
  s = 29
  const bits: Bit[] = [slab(0, 0, 176, 156, 0x66702e)],
    pictures: Picture[] = [],
    post = (v: ReturnType<typeof sign>) => {
      bits.push(...v.bits)
      pictures.push(v.pic)
    }
  // The visitor center's lawn and terrace at the north end.
  bits.push(
    flat(0, 52, 150, 44, grass, 0.03),
    flat(0, 32, 34, 9, path, 0.05),
    flat(0, 42, 5, 14, path, 0.05),
  )
  patchy(bits, 420, 170, 150, 0x66702e, (x, z) => z < 30)
  for (let i = 1; i < BOARDS.length; i++) {
    const [a, b] = BOARDS[i - 1],
      [c, d] = BOARDS[i],
      l = hypot(c - a, d - b),
      yaw = Math.atan2(c - a, d - b)
    bits.push([
      (a + c) / 2,
      0.04,
      (b + d) / 2,
      2,
      0.16,
      l + 1.4,
      0xb09068,
      0,
      yaw,
    ])
    for (let k = 0; k < l; k += 1.1)
      bits.push([
        a + ((c - a) * k) / l,
        0.2,
        b + ((d - b) * k) / l,
        2,
        0.02,
        0.06,
        0x7a5c40,
        0,
        yaw,
      ])
  }
  // Big bluestem, and everything that flowers in it.
  const flowers = [0xffd04a, 0xb06ad8, 0xff8a4a, 0xf4f0ff, 0xe0609a, 0xffe07a]
  for (let i = 0; i < 2600; i++) {
    const x = any(-84, 84),
      z = any(-74, 27)
    if (along(x, z, BOARDS, 1.8)) continue
    if (hypot((x + 36) / 9, (z - 14) / 6) < 1) continue
    if (abs(x - STAND[0]) < 2 && abs(z - STAND[2]) < 2) continue
    // Shorter where people look from, or nobody would see anything small.
    const h = any(0.7, 1.9) * min(1, 0.3 + hypot(x - 4, z + 4) / 55),
      ink = [0x9a8a40, 0x7a8a3c, 0xa8703c, 0x5c7a36][floor(rand() * 4)]
    // A clump: a few blades leaning apart.
    for (let q = 0; q < 3; q++)
      bits.push([
        x + any(-0.3, 0.3),
        -0.05,
        z + any(-0.3, 0.3),
        any(0.1, 0.2),
        h * any(0.6, 1),
        0.07,
        shade(ink, 0.85 + q * 0.14),
        0,
        rand() * 3,
        any(-0.22, 0.22),
      ])
    if (rand() < 0.4)
      bits.push([
        x,
        h * 0.92,
        z,
        0.2,
        0.16,
        0.2,
        flowers[floor(rand() * 6)],
        0.15,
      ])
  }
  // And everything that is only ankle high.
  for (let i = 0; i < 2200; i++) {
    const x = any(-60, 60),
      z = any(-52, 27)
    if (along(x, z, BOARDS, 1.2) || hypot((x + 36) / 9, (z - 14) / 6) < 1)
      continue
    bits.push([
      x,
      -0.02,
      z,
      any(0.12, 0.4),
      any(0.12, 0.42),
      0.1,
      [0x56702c, 0x7a8a3a, 0x8a7c3c, 0x46642c][i % 4],
      0,
      rand() * 3,
    ])
  }
  // Oaks that were let be, woods at the back, and a pond.
  for (const [x, z, k] of [
    [-34, -10, 2.2],
    [38, -26, 2.5],
    [30, 8, 1.7],
    [-52, -38, 2.3],
    [58, 2, 1.8],
  ])
    bits.push(...leafy(x, z, k, 0x6a8a3a))
  for (let x = -84; x <= 84; x += 6)
    bits.push(
      ...(rand() < 0.4
        ? pine(x + any(-2, 2), -74 + any(-2, 2), any(1.3, 2))
        : leafy(x + any(-2, 2), -73 + any(-2, 2), any(1.4, 2), 0x4a7a3a)),
    )
  for (let z = -66; z <= 72; z += 7)
    for (const k of [-1, 1])
      bits.push(...leafy(k * 84 + any(-2, 2), z, any(1.2, 1.9), 0x5a8a3e))
  bits.push(
    flat(-36, 14, 19, 12, 0x6a7a44, 0.04, 0.2),
    flat(-36, 14, 16, 9.6, water, 0.07, 0.2),
  )
  for (let i = 0; i < 26; i++) {
    const a = rand() * 6.28
    bits.push(
      [
        -36 + sin(a) * 9,
        0,
        14 + cos(a) * 5.8,
        0.09,
        any(1.2, 1.9),
        0.09,
        0x7a8a44,
      ],
      [-36 + sin(a) * 9, 1.5, 14 + cos(a) * 5.8, 0.16, 0.4, 0.16, 0x6a4430],
    )
  }
  // The visitor center: low, brown and mostly window.
  bits.push(
    [0, 0, 62, 46, 4.2, 12, 0xa87a58],
    [0, 4.2, 62, 49, 0.6, 15, 0x5a4a50],
    [0, 4.8, 63, 26, 1.8, 9, 0x8a6248],
    [0, 6.6, 63, 28, 0.4, 11, 0x5a4a50],
    [0, 0.5, 55.9, 40, 3, 0.1, 0x9fd0e0, 0.25],
    ...Array.from({ length: 11 }, (_, i): Bit => [
      -20 + i * 4,
      0,
      55.8,
      0.3,
      4,
      0.24,
      0x6a4a38,
    ]),
    [0, 0, 55.7, 3, 2.9, 0.2, 0x4a3448],
  )
  // Lilacs along the drive, the way Longenecker planted them, in rooms.
  for (let i = 0; i < 26; i++)
    bits.push(
      ...bush(
        (i % 2 ? 1 : -1) * any(30, 72),
        any(38, 68),
        any(1.1, 1.8),
        [0xa07ad0, 0xc8a0e8, 0xe8d8f8, 0x8a5ac0, 0x5a8a4a][floor(rand() * 5)],
      ),
    )
  post(
    sign(
      9,
      27.6,
      PI * 0.9,
      "Curtis Prairie",
      "The world’s oldest restored prairie",
    ),
  )
  post(sign(-13, -31, 0.4, "Please keep to the boards", "Somebody lives here"))
  bits.push(...bench(-9, 29.6, PI), ...bench(4.4, -24, -PI / 2))
  // A stand to photograph from, half way along.
  const [bx, by, bz] = STAND
  bits.push([bx, by - 0.2, bz, 3, 0.2, 3, 0x8a6a4a])
  for (const u of [-1.35, 1.35])
    for (const v of [-1.35, 1.35])
      bits.push([bx + u, 0, bz + v, 0.18, by + 1, 0.18, 0x6a4c38])
  for (const u of [-1.35, 1.35])
    bits.push(
      [bx + u, by + 0.9, bz, 0.12, 0.1, 2.8, 0x8a6a4a],
      [bx, by + 0.9, bz + u, 2.8, 0.1, 0.12, 0x8a6a4a],
    )
  for (let i = 0; i < 7; i++)
    bits.push([bx - 1.5, 0.3 + i * 0.36, bz, 0.12, 0.08, 0.7, 0x5a4a38])
  return {
    id: "prairie",
    name: "Curtis Prairie, the Arboretum",
    door: [-2600, 790],
    label: "Take the path to the Arboretum",
    out: PI,
    start: [0, 44, PI],
    bits: squared(bits),
    pictures,
    lid: 60,
    spots: [
      { at: [0, 53], r: 4.4, label: "Head back into town", act: "out" },
      {
        at: [6, -8],
        r: 3.6,
        label: "Start a photo safari",
        act: "play:safari",
      },
      {
        at: [9, 29.6],
        r: 3,
        label: "Read the sign",
        act: "say:This was a worn-out farm field in 1932. They planted the prairie back by hand, and it was the first time anybody had tried.",
      },
    ],
    words:
      "The best place in town for finding animals. Walk softly on the boards.",
    folk: [
      {
        at: [-7, 33],
        face: 0.6,
        seed: 63,
        name: "The steward",
        say: [
          "We burn it every few years. It likes it. The trees don’t.",
          "Go quietly along the boards and stand still for a bit. That’s the whole trick.",
          "There’s a blind half way down if you’d like to try for a roll of twelve.",
        ],
      },
    ],
    place: [-3431, 30, 3780],
    open: {
      sea: 30.07,
      most: 14,
      odds: (b) =>
        b.set === "zoo" ? 0 : b.set === "legends" ? 1.6 : b.rare > 2 ? 2.2 : 1,
      kind(x, z) {
        if (hypot((x + 36) / 8.6, (z - 14) / 5.4) < 1) return "o"
        if (hypot((x + 36) / 12, (z - 14) / 9) < 1) return "slg"
        if (z < -58 || abs(x) > 72) return "wl"
        return "lgwa"
      },
    },
    floor(x, z) {
      if (abs(x) > 80 || z > 72 || z < -68) return null
      if (abs(x) < 23.4 && z > 55.4 && z < 68.4) return null
      if (hypot((x + 36) / 8.6, (z - 14) / 5.4) < 1) return null
      if (abs(x - STAND[0]) < 1.8 && abs(z - STAND[2]) < 1.8) return null
      return along(x, z, BOARDS, 1) ? 0.2 : 0
    },
    inside: () => true,
  }
}
// ------------------------------------------------------------- Picnic Point
// It runs out north-east. u is along it, toward the tip, and v across.
const LEAN = 2.59,
  LONG = 66,
  WIDE = 19
const turned = (u: number, v: number): P2 => [
  sin(LEAN) * u + cos(LEAN) * v,
  cos(LEAN) * u - sin(LEAN) * v,
]
const back = (x: number, z: number): P2 => [
  sin(LEAN) * x + cos(LEAN) * z,
  cos(LEAN) * x - sin(LEAN) * z,
]
const edge = (u: number) =>
  WIDE * (u < 26 ? 1 : max(0, 1 - ((u - 26) / 40) ** 2)) + sin(u * 0.4) * 1.2
const pointRoom = (): Room => {
  s = 53
  const bits: Bit[] = [],
    put = (
      u: number,
      v: number,
      w: number,
      d: number,
      ink: number,
      y: number,
      deep = 0.1,
    ) => {
      const [x, z] = turned(u, v)
      bits.push([x, y - deep, z, w, deep, d, ink, 0, LEAN])
    }
  for (let u = -LONG; u < LONG; u += 4) {
    const w = edge(u + 2)
    if (w < 1.5) continue
    // Down to the real ground in low steps rather than one tall one.
    put(u + 2, 0, w * 2 + 9, 4.1, shade(grass, 0.8), 0.4, 5)
    put(u + 2, 0, w * 2 + 6, 4.1, shade(grass, 0.86), 0.85, 5)
    put(u + 2, 0, w * 2 + 3, 4.1, shade(grass, 0.93), 1.25, 5)
    put(u + 2, 0, w * 2, 4.1, grass, 1.6, 3)
    put(u + 2, 0, 3, 4.1, path, 1.63)
  }
  const at = (u: number, v: number) => turned(u, v)
  // The ring of stones at the tip, and the fire.
  const [fx, fz] = at(46, 0)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2
    if (i === 6) continue
    bits.push([
      fx + sin(a) * 4.6,
      1.6,
      fz + cos(a) * 4.6,
      1.8,
      0.55,
      0.8,
      [rock, 0xb0a498, 0x8a8494][i % 3],
      0,
      a,
    ])
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2
    bits.push([
      fx + sin(a) * 1.1,
      1.6,
      fz + cos(a) * 1.1,
      0.7,
      0.35,
      0.4,
      0x7a7484,
      0,
      a,
    ])
  }
  bits.push(
    [fx, 1.6, fz, 1.1, 0.24, 0.24, wood, 0, 0.6],
    [fx, 1.68, fz, 1.1, 0.24, 0.24, wood, 0, 2.2],
  )
  // Down to the water, and benches along the way.
  for (let i = 0; i < 6; i++) {
    const [x, z] = at(56 + i * 1.1, 2)
    bits.push([x, 1.4 - i * 0.24 - 0.6, z, 3, 0.6, 1.2, 0xa8a0b0, 0, LEAN])
  }
  for (const [u, v] of [
    [30, 9],
    [8, -11],
    [-20, 12],
    [-42, -12],
  ]) {
    const [x, z] = at(u, v)
    bench(x, z, LEAN + (v > 0 ? PI / 2 : -PI / 2)).forEach((b) => {
      b[1] += 1.6
      bits.push(b)
    })
  }
  for (let i = 0; i < 40; i++) {
    const u = any(-LONG, 34),
      side = rand() < 0.5 ? -1 : 1,
      v = side * any(11, max(12, edge(u) - 0.8)),
      [x, z] = at(u, v)
    if (hypot(x - fx, z - fz) < 9 || inView(x, z)) continue
    bits.push(
      ...(rand() < 0.35
        ? pine(x, z, any(1.2, 2), 1.5)
        : leafy(
            x,
            z,
            any(1.1, 1.9),
            [0x4a8a3e, 0x5a9a44, 0x3f7a3a][i % 3],
            1.5,
          )),
    )
  }
  const pictures: Picture[] = [],
    v = sign(
      ...at(-46, 6),
      LEAN - PI / 2,
      "Picnic Point",
      "Half a mile of trees and one view",
      "#7a3a34",
    )
  v.bits.forEach((b) => {
    b[1] += 1.6
    bits.push(b)
  })
  v.pic.at[1] += 1.6
  pictures.push(v.pic)
  const start = at(-54, 0),
    gate = at(-60, 0)
  return {
    id: "point",
    name: "Picnic Point",
    door: [-3165, -400],
    label: "Walk out to Picnic Point",
    out: PI / 2,
    start: [start[0], start[1], LEAN],
    bits: squared(bits),
    pictures,
    lid: 60,
    spots: [
      { at: gate, r: 5, label: "Walk back to the path", act: "out" },
      {
        at: [fx, fz],
        r: 5.4,
        label: "Sit by the fire",
        act: "say:That’s the Capitol, through the gap in the trees and across the water. The lights come on one window at a time.",
      },
    ],
    words:
      "The best view of town there is, and you have to walk to it. Loons like it out here.",
    folk: [
      {
        at: [fx + sin(1.2) * 3.4, fz + cos(1.2) * 3.4],
        face: 1.2 + PI,
        seed: 88,
        name: "Somebody with a guitar",
        say: [
          "I know four chords. It’s enough.",
          "If you stay until dark there are bats. They’re very good neighbors.",
        ],
      },
      {
        at: [fx + sin(2.4) * 3.4, fz + cos(2.4) * 3.4],
        face: 2.4 + PI,
        seed: 19,
      },
      {
        at: [fx + sin(-1.5) * 3.4, fz + cos(-1.5) * 3.4],
        face: -1.5 + PI,
        seed: 34,
      },
    ],
    fires: [[fx, 1.9, fz]],
    place: [-2592, 2.6, -1604],
    open: {
      sea: 0.05,
      most: 12,
      odds: (b) =>
        b.set === "zoo"
          ? 0
          : /[os]/.test(b.at)
            ? 2.4
            : b.set === "legends"
              ? 1.6
              : 1,
      kind(x, z) {
        const [u, v] = back(x, z),
          w = edge(u)
        if (abs(u) > LONG + 26) return ""
        if (u > LONG || abs(v) > w + 2) return "oa"
        if (abs(v) > w - 4 || u > 40) return "slg"
        return "lwga"
      },
    },
    floor(x, z) {
      const [u, v] = back(x, z)
      if (u < -LONG + 2 || u > LONG - 2) return null
      if (abs(v) > edge(u) - 0.6) return null
      const f = hypot(x - fx, z - fz)
      if (f < 1.7) return null
      return 1.62
    },
    inside: () => true,
  }
}
// The gap in the trees, from the fire ring to the Capitol.
const [FX, FZ] = turned(46, 0),
  VIEW = Math.atan2(2592 - FX, 1604 - FZ)
const inView = (x: number, z: number) => {
  const d = (x - FX) * sin(VIEW) + (z - FZ) * cos(VIEW),
    off = abs((x - FX) * cos(VIEW) - (z - FZ) * sin(VIEW))
  return d > 0 && off < 9 + d * 0.22
}
// Whether a real tree out there stands where somebody would be walking.
export const inTheWay = (x: number, z: number) => {
  const [u, v] = back(x, z)
  if (inView(x, z) && hypot(x - FX, z - FZ) < 90) return true
  return abs(u) < LONG + 4 && (abs(v) < 8 || (u > 34 && abs(v) < 15))
}
export const outdoors = {
  zoo: {
    room: zooRoom,
    line: "Free, like it’s always been. Bears, badgers, a carousel and a small train.",
  },
  prairie: {
    room: prairieRoom,
    line: "Tall grass, a boardwalk, and the best chance of finding somebody new.",
  },
  point: {
    room: pointRoom,
    line: "Out to the fire ring at the tip, with the whole skyline across the water.",
  },
}
// ------------------------------------------------------------ what goes round
export const CAROUSEL = MERRY
// The train goes round the outside. Where it is after so many metres.
const TW = 61.5,
  TD = 40.5,
  R = 6
const ROUTE: [number, number][] = []
for (const [x, z, a] of [
  [TW - R, -TD + R, PI],
  [TW - R, TD - R, PI / 2],
  [-TW + R, TD - R, 0],
  [-TW + R, -TD + R, -PI / 2],
])
  for (let i = 0; i <= 6; i++) {
    const b = a - (i / 6) * (PI / 2)
    ROUTE.push([x + sin(b) * R, z + cos(b) * R])
  }
const STEPS = ROUTE.map((p, i) => {
  const q = ROUTE[(i + 1) % ROUTE.length]
  return hypot(q[0] - p[0], q[1] - p[1])
})
export const TRACK = STEPS.reduce((a, v) => a + v, 0)
export const track = (d: number, out: number[]) => {
  let q = ((d % TRACK) + TRACK) % TRACK
  for (let i = 0; i < ROUTE.length; i++) {
    if (q > STEPS[i]) {
      q -= STEPS[i]
      continue
    }
    const [a, b] = ROUTE[i],
      [c, e] = ROUTE[(i + 1) % ROUTE.length],
      t = q / (STEPS[i] || 1)
    out[0] = a + (c - a) * t
    out[1] = b + (e - b) * t
    out[2] = Math.atan2(c - a, e - b)
    break
  }
  return out
}
