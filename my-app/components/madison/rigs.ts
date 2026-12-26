import type { Bit } from "./engine"

// The gear for games played where there is none: a hoop, a net, a goal, and
// something level to put it on. Some of it is rolled out on a lawn, some of it is
// on a patch of lake somebody shoveled, and some of it floats. Everything here is
// measured from the middle of what the game itself is measured from, and askew()
// in play.ts stands it up.
export type Rig = "hoops" | "volley" | "rally" | "goal" | "posts" | "bags"
export type Deck = "lawn" | "ice" | "float" | "field"
type Gear = {
  // The level part: from and to, across and along.
  area: [number, number, number, number]
  // How far the ground is meant to be under the paint, for the games that hang
  // things from the ground and not from the floor.
  sunk: number
  bits(on: Deck): Bit[]
}
const { abs, sign } = Math
const white = 0xf4eefc,
  iron = 0x2b2440
// A line on the floor.
const line = (a: number, b: number, c: number, d: number, rgb = white): Bit => [
  (a + b) / 2,
  0,
  (c + d) / 2,
  abs(b - a),
  0.03,
  abs(d - c),
  rgb,
  0.3,
]
// A box of lines, this far out each way.
const frame = (a: number, b: number, c: number, d: number, rgb = white) => [
  line(a, b, c - 0.07, c + 0.07, rgb),
  line(a, b, d - 0.07, d + 0.07, rgb),
  line(a - 0.07, a + 0.07, c, d, rgb),
  line(b - 0.07, b + 0.07, c, d, rgb),
]
const ink = (on: Deck) => (on === "ice" ? 0xc5203a : white)
const net = (w: number, low: number, high: number): Bit[] => [
  ...[-1, 1].map((q): Bit => [
    (q * w) / 2,
    0,
    0,
    0.18,
    high + 0.15,
    0.18,
    iron,
  ]),
  ...Array.from({ length: Math.round((high - low) / 0.25) }, (_, i): Bit => [
    0,
    low + i * 0.25,
    0,
    w,
    0.04,
    0.04,
    0xb8aecb,
  ]),
  ...Array.from({ length: Math.round(w / 0.45) }, (_, i): Bit => [
    -w / 2 + 0.22 + i * 0.45,
    low,
    0,
    0.04,
    high - low,
    0.04,
    0xb8aecb,
  ]),
  [0, high - 0.08, 0, w, 0.14, 0.08, white, 0.3],
]
export const rigs: Record<Rig, Gear> = {
  hoops: {
    area: [-7.4, 7.4, -25, 1.8],
    sunk: 0.64,
    bits: (on) => {
      const c = ink(on)
      return [
        ...frame(-5.5, 5.5, -23.7, 0.3, c),
        ...frame(-1.9, 1.9, -5.1, 0.3, c),
        ...frame(-1.9, 1.9, -23.7, -18.3, c),
        line(-5.5, 5.5, -11.77, -11.63, c),
        ...[0, -23.4].flatMap((z): Bit[] => {
          const q = z ? -1 : 1
          return [
            [0, 0, z + q * 1.1, 0.24, 4.3, 0.24, iron],
            // Something heavy to hold it down.
            [0, 0, z + q * 1.2, 1.5, 0.5, 0.9, 0xc5203a, 0.1],
            [0, 3.45, z + q * 0.85, 0.16, 0.16, 0.7, iron],
            [0, 3.5, z + q * 0.52, 1.9, 1.5, 0.1, 0xe8e0f0, 0.25],
            [0, 3.62, z + q * 0.45, 0.62, 0.5, 0.02, 0xff7a3a, 0.4],
          ]
        }),
        [0, 3.6, -23.4, 0.6, 0.08, 0.6, 0xff7a3a, 0.5],
      ]
    },
  },
  volley: {
    area: [-7.4, 7.4, -11.6, 11.6],
    sunk: 0,
    bits: (on) => [
      ...frame(-4.4, 4.4, -8.4, 8.4, on === "ice" ? 0xc5203a : 0x3f7ac0),
      ...net(9.3, 1.7, 2.75),
    ],
  },
  rally: {
    area: [-7.6, 7.6, -15.4, 15.4],
    sunk: 0.65,
    bits: (on) => {
      const c = ink(on)
      return [
        ...frame(-5.5, 5.5, -12, 12, c),
        line(-4.17, -4.03, -12, 12, c),
        line(4.03, 4.17, -12, 12, c),
        line(-4.1, 4.1, -6.47, -6.33, c),
        line(-4.1, 4.1, 6.33, 6.47, c),
        line(-0.07, 0.07, -6.4, 6.4, c),
        ...net(12.4, 0.1, 1.42),
      ]
    },
  },
  // The mouth of it faces across, the way they do on the Near West Fields.
  goal: {
    area: [-3.4, 33, -13, 13],
    sunk: 0.36,
    bits: (on) => {
      const c = ink(on)
      return [
        ...frame(0, 16.5, -11, 11, c),
        ...frame(0, 5.5, -6.5, 6.5, c),
        line(10.8, 11.2, -0.2, 0.2, c),
        ...[-3.6, 3.6].map((z): Bit => [0, 0, z, 0.18, 3.4, 0.18, white, 0.4]),
        [0, 3.3, 0, 0.18, 0.18, 7.38, white, 0.4],
        ...[-3.6, 3.6].map((z): Bit => [-1.6, 0, z, 0.12, 2.2, 0.12, white]),
        [-1.6, 2.1, 0, 0.12, 0.12, 7.3, white],
        ...Array.from({ length: 13 }, (_, i): Bit => [
          -1.6,
          0,
          -3.6 + i * 0.6,
          0.03,
          2.15,
          0.03,
          0xcfc6e0,
        ]),
        ...Array.from({ length: 6 }, (_, i): Bit => [
          -1.6,
          0.3 + i * 0.36,
          0,
          0.03,
          0.03,
          7.2,
          0xcfc6e0,
        ]),
        ...[0, 1, 2, 3].map((i): Bit => [
          -0.2 - i * 0.4,
          3.25 - i * 0.3,
          0,
          0.03,
          0.03,
          7.2,
          0xcfc6e0,
        ]),
      ]
    },
  },
  // One bent post, sixty yards of something to kick off, and a line every ten.
  posts: {
    area: [-13, 13, -61, 14],
    sunk: 0.6,
    bits: (on) => [
      [0, 0, -58.6, 0.5, 3.1, 0.5, 0xffce5c, 0.4],
      [0, 3, -57.4, 0.45, 0.5, 2.6, 0xffce5c, 0.4],
      [0, 3.7, -56.2, 6.2, 0.5, 0.4, 0xffce5c, 0.5],
      ...[-1, 1].flatMap((q): Bit[] => [
        [q * 2.95, 4.1, -56.2, 0.34, 8, 0.34, 0xffce5c, 0.5],
        [q * 2.95 + 0.5, 11.5, -56.2, 0.9, 0.3, 0.08, 0xff8a3c, 0.4],
      ]),
      ...Array.from({ length: 8 }, (_, i) =>
        line(-11.5, 11.5, -45.8 + i * 9.14, -45.6 + i * 9.14, ink(on)),
      ),
    ],
  },
  bags: { area: [-3, 14, -4, 4], sunk: 0, bits: () => [] },
}
// What it all stands on. The top of it is at nothing.
export function platform(rig: Rig, on: Deck): Bit[] {
  if (on === "field") return []
  const [a, b, c, d] = rigs[rig].area,
    w = b - a,
    l = d - c,
    x = (a + b) / 2,
    z = (c + d) / 2,
    out: Bit[] = []
  if (on === "ice") {
    const n = Math.max(6, Math.round(l / 3))
    for (let i = 0; i < n; i++)
      out.push([
        x,
        -0.9,
        c + ((i + 0.5) * l) / n,
        w,
        0.9,
        l / n,
        i % 3 ? 0x9cc8e8 : 0x90bde0,
        0.12,
      ])
    // Snow, thrown up all the way round, and what threw it.
    const bank = (u: number, v: number, i: number) => {
      const s = 1 + ((i * 37) % 11) / 13
      out.push([
        u,
        -0.3,
        v,
        2.3 + s * 0.4,
        0.45 + s * 0.4,
        1.7 + s * 0.3,
        i % 4 ? 0xf6faff : 0xe2ecf8,
        0.2,
        i * 1.7,
      ])
    }
    let i = 0
    for (let u = a - 0.8; u <= b + 0.8; u += 2)
      for (const v of [c - 0.9, d + 0.9]) bank(u, v, i++)
    for (let v = c; v <= d; v += 2)
      for (const u of [a - 0.9, b + 0.9]) bank(u, v, i++)
    for (const q of [0, 1])
      out.push(
        [b + 1.6, 0, z + q * 1.2, 0.09, 1.7, 0.09, 0xb08a60],
        [b + 1.6, 0.1, z + q * 1.2, 0.7, 0.6, 0.12, q ? 0x2f74c0 : 0xc5203a],
      )
    return out
  }
  if (on === "float") {
    const n = Math.round(l / 1.4)
    for (let i = 0; i < n; i++)
      out.push([
        x,
        -0.3,
        c + ((i + 0.5) * l) / n,
        w,
        0.3,
        l / n - 0.05,
        i % 2 ? 0xb8895c : 0xa87a50,
        0.06,
      ])
    // Barrels under it, tires round it, and a light on each corner.
    for (let v = c + 1.5; v < d; v += 3)
      for (const u of [a + 0.6, b - 0.6])
        out.push([u, -1.1, v, 1.3, 0.85, 2.2, 0x2f74c0])
    for (let v = c + 2; v < d; v += 4)
      for (const u of [a, b])
        out.push([u + sign(u - x) * 0.12, -0.75, v, 0.3, 0.8, 0.8, 0x2a2438])
    for (const u of [a, b])
      for (const v of [c, d])
        out.push(
          [u, 0, v, 0.16, 2.2, 0.16, iron],
          [u, 2.2, v, 0.5, 0.5, 0.5, 0xffd888, 1],
        )
    return out
  }
  // Rolled out over the grass.
  const grass = rig === "goal" || rig === "posts",
    n = grass ? 9 : 1
  for (let i = 0; i < n; i++)
    out.push([
      a + ((i + 0.5) * w) / n,
      -0.9,
      z,
      w / n,
      0.9,
      l,
      grass
        ? i % 2
          ? 0x4a8f58
          : 0x3f8250
        : rig === "volley"
          ? 0xdcc99c
          : rig === "rally"
            ? 0x3f8a6a
            : 0x4c5a78,
      0.04,
    ])
  for (const u of [a, b]) out.push([u, -0.9, z, 0.3, 0.98, l + 0.3, 0xc5203a])
  for (const v of [c, d]) out.push([x, -0.9, v, w + 0.3, 0.98, 0.3, 0xc5203a])
  return out
}
