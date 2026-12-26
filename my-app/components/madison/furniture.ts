import type { Kit } from "./avenue"
import type { Bit } from "./engine"
import { LIFT } from "./ground"
import type { P2 } from "./play"

// Tables to play on, indoors and out: the same sizes as the ones the games were
// written for, so a game can be moved to any of them. The middle of the floor
// under it is nought. The games are pong.ts, pool.ts and tables.ts.
export type Piece = "pong" | "pool" | "stone"
const { cos, sin, PI, floor } = Math
const oak = 0x6a4430,
  ink = 0x2b2440,
  steel = 0xb8bccc,
  white = 0xfff6ec
const pong = (top: number, edge: number, legs: Bit[], net: number): Bit[] => [
  [0, 0.94, 0, 2, 0.1, 3.7, edge],
  [0, 1.04, 0, 1.94, 0.012, 3.64, top, 0.12],
  [0, 1.045, 0, 0.03, 0.012, 3.64, white, 0.4],
  ...[-1.82, 1.82].map((z): Bit => [
    0,
    1.045,
    z,
    1.94,
    0.012,
    0.04,
    white,
    0.4,
  ]),
  ...[-0.97, 0.97].map((x): Bit => [
    x,
    1.045,
    0,
    0.04,
    0.012,
    3.64,
    white,
    0.4,
  ]),
  [0, 1.05, 0, 2.2, 0.17, 0.03, net, 0.2],
  [0, 1.2, 0, 2.2, 0.03, 0.04, white, 0.5],
  ...legs,
]
export const pieces = {
  // The folding kind, and the kind a parks department leaves out all winter.
  pong: pong(
    0x3a5fb0,
    0x26407c,
    [-0.8, 0.8].flatMap((x) =>
      [-1.5, 1.5].map((z): Bit => [x, 0, z, 0.1, 0.94, 0.1, ink]),
    ),
    0xe8e2f4,
  ),
  concrete: pong(
    0xb0384a,
    0x9a93a6,
    [
      [0, 0, -1.05, 1.1, 0.94, 0.3, 0x8a8494],
      [0, 0, 1.05, 1.1, 0.94, 0.3, 0x8a8494],
      [0, 0, 0, 0.4, 0.5, 2, 0x9a93a6],
    ],
    steel,
  ),
  pool: [
    [0, 0.9, 0, 3.4, 0.4, 6, oak],
    [0, 1.3, 0, 2.9, 0.06, 5.5, 0x1f7a5a, 0.12],
    ...[
      [-1.2, -2.4],
      [1.2, -2.4],
      [-1.2, 2.4],
      [1.2, 2.4],
    ].map(([x, z]): Bit => [x, 0, z, 0.4, 0.9, 0.4, oak]),
  ] as Bit[],
  // Set in concrete, with a stool at each end that has never once been comfortable.
  stone: [
    [0, 0.66, 0, 2.6, 0.14, 2.6, 0xa8a2b4],
    [0, 0, 0, 0.8, 0.66, 0.8, 0x8a8494],
    ...Array.from({ length: 64 }, (_, i): Bit => [
      ((i & 7) - 3.5) * 0.24,
      0.8,
      (floor(i / 8) - 3.5) * 0.24,
      0.24,
      0.01,
      0.24,
      ((i & 7) + (i >> 3)) % 2 ? 0xe8e0f0 : 0x4a4060,
    ]),
    ...[-2.1, 2.1].flatMap((z): Bit[] => [
      [0, 0, z, 0.5, 0.5, 0.5, 0x8a8494],
      [0, 0.5, z, 0.96, 0.14, 0.96, 0xa8a2b4],
    ]),
  ] as Bit[],
}
// Where they stand outdoors, and which way the long side runs.
export const outside: { of: keyof typeof pieces; at: P2; turn: number }[] = [
  { of: "concrete", at: [-18.5, -656], turn: PI / 2 },
  { of: "concrete", at: [-1984.5, 331.5], turn: PI / 2 },
  { of: "concrete", at: [-1205, -25], turn: 0 },
  { of: "concrete", at: [-2477, -304.5], turn: PI / 2 },
  { of: "stone", at: [10, -651.5], turn: 0 },
  { of: "stone", at: [-1190, -43], turn: 0 },
  { of: "stone", at: [120, -58.5], turn: 0 },
  { of: "stone", at: [-1614.5, -51], turn: 0 },
]
// What each stands on, so the grass doesn't come up through it.
export const pads = outside.map(({ of, at: [x, z], turn }) => {
  const [a, b] = of === "stone" ? [2.6, 3.4] : [2.6, 4.4],
    [w, l] = Math.abs(sin(turn)) > 0.5 ? [b, a] : [a, b]
  return Float32Array.from([
    x - w,
    z - l,
    x + w,
    z - l,
    x + w,
    z + l,
    x - w,
    z + l,
  ])
})
export function buildFurniture(k: Kit) {
  k.reset()
  for (const { of, at, turn } of outside) {
    const c = cos(turn),
      s = sin(turn),
      y = Math.max(
        ...[-1, 0, 1].flatMap((a) =>
          [-1, 0, 1].map((b) => k.height(at[0] + a, at[1] + b)),
        ),
      )
    // Everything is square on, so a quarter turn only swaps the sides over.
    const across = Math.abs(s) > 0.5,
      long = of === "stone" ? 6.8 : 8.8
    k.box(
      at[0],
      (y - 1) / LIFT,
      at[1],
      across ? long : 5.2,
      1.06 / LIFT,
      across ? 5.2 : long,
      0x9a93a6,
      0xa8a2b4,
      k.PLAIN,
      0.3,
    )
    for (const [x, y0, z, w, h, d, rgb] of pieces[of])
      k.box(
        at[0] + x * c + z * s,
        (y + y0) / LIFT,
        at[1] - x * s + z * c,
        across ? d : w,
        h / LIFT,
        across ? w : d,
        rgb,
        rgb,
        k.PLAIN,
        0.4,
      )
  }
}
// And in whose back room. The ids are the ones in barrooms.ts.
export const within: {
  room: string
  of: keyof typeof pieces
  at: P2
}[] = [
  { room: "whiskey-jacks", of: "pool", at: [5.6, -8.4] },
  { room: "plaza", of: "pool", at: [1.4, 7.9] },
  { room: "chasers", of: "pool", at: [1.1, -3.8] },
  { room: "city-bar", of: "pool", at: [1.1, 2.2] },
  { room: "churchkey", of: "pool", at: [0.1, 5] },
  { room: "sellery", of: "pool", at: [-0.4, -4] },
  { room: "sac", of: "pool", at: [5.6, -6.8] },
  { room: "ogg", of: "pool", at: [-5.4, 4] },
  { room: "PARADISE", of: "pool", at: [2, 7.4] },
  { room: "witte", of: "pong", at: [0.5, -3] },
  { room: "ogg", of: "pong", at: [0.5, -5] },
  { room: "chadbourne", of: "pong", at: [-3.5, 7] },
  { room: "nick", of: "pong", at: [0, 7] },
  { room: "collegelibrary", of: "stone", at: [-1.5, 1] },
  { room: "bookstore", of: "stone", at: [7, 4.5] },
]
// What can be played on each, and what the button says.
export const plays: Record<string, [game: string, label: string][]> = {
  pool: [["pool", "Play eight ball"]],
  pong: [["pong", "Play ping pong"]],
  concrete: [["pong", "Play ping pong"]],
  stone: [
    ["chess", "Play chess"],
    ["checkers", "Play checkers"],
    ["four", "Play four in a row"],
  ],
}
// How much floor each takes up.
export const room: Record<string, P2> = {
  pool: [3.5, 6.1],
  pong: [2.1, 3.8],
  concrete: [2.1, 3.8],
  stone: [2.7, 5.2],
}
