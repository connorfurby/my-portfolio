import type { Bit } from "./engine"

// Everything to eat, and who might have it. Each place gets a few things that fit
// the kind of kitchen it is, plus something off the usual list each day, and hands
// over a bag of its own the first time. None of it claims to be anybody's real
// menu, so no real dish names and no real prices.
const { sin, cos, PI, round } = Math
// Says somebody has stepped up to a counter or a stand. See Order.tsx.
export const COUNTER = "madison-counter"
export type FoodSet = "plates" | "market" | "fruit" | "togo"
export type Food = {
  id: string
  name: string
  set: FoodSet
  // Which kitchens make it, or which season it's picked in.
  of: string
  rare: number
  line: string
  bits(): Bit[]
}
const inks: Record<string, number> = {
  r: 0xd63a3a,
  c: 0x8a2034,
  o: 0xf08c3a,
  y: 0xf8ce4a,
  g: 0x5aa04a,
  d: 0x2f6a3c,
  l: 0xb4dc6a,
  b: 0x4a78d8,
  i: 0x34305e,
  p: 0x9a5cc0,
  h: 0xf59ac0,
  w: 0xfdf8ec,
  e: 0xeed9a8,
  t: 0xd0a060,
  n: 0x96602f,
  k: 0x4a2e22,
  x: 0x26222e,
  a: 0xb8b4c0,
  s: 0xfa9a7a,
  m: 0x7adcc8,
  u: 0xc4642c,
}
const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  yaw = 0,
  glow = 0.22,
): Bit => [x, y, z, w, h, d, c, glow, yaw]
const dim = (c: number, k: number) =>
  (round(((c >> 16) & 255) * k) << 16) |
  (round(((c >> 8) & 255) * k) << 8) |
  round((c & 255) * k)
const disc = (
  y: number,
  r: number,
  h: number,
  c: number,
  x = 0,
  z = 0,
): Bit[] => [
  box(x, y, z, r * 2, h, r * 1.1, c),
  box(x, y, z, r * 1.1, h, r * 2, c),
  box(x, y, z, r * 1.6, h, r * 1.6, c),
]
const around = (
  n: number,
  r: number,
  f: (x: number, z: number, i: number, t: number) => Bit[],
  from = 0,
) =>
  Array.from({ length: n }, (_, i) => {
    const t = from + (i / n) * PI * 2
    return f(cos(t) * r, sin(t) * r, i, t)
  }).flat()
const plate = (c = inks.w): Bit[] => [
  ...disc(0, 0.5, 0.05, c),
  ...disc(0.045, 0.36, 0.02, dim(c, 0.93)),
]
const bowl = (c: number, inside: number): Bit[] => [
  ...disc(0, 0.24, 0.06, dim(c, 0.85)),
  ...disc(0.06, 0.36, 0.12, c),
  ...disc(0.17, 0.46, 0.14, c),
  ...disc(0.27, 0.39, 0.05, inside),
]
type Shape = (a: number, b: number, c: number) => Bit[]
const shapes: Record<string, Shape> = {
  slice: (a, b, c) => [
    ...plate(),
    ...[0, 1, 2, 3, 4].map((i) =>
      box(
        0,
        0.07,
        -0.26 + i * 0.13,
        0.62 - i * 0.13,
        0.07,
        0.14,
        i ? a : inks.n,
      ),
    ),
    ...[
      [-0.12, -0.1],
      [0.1, 0.0],
      [0, 0.16],
    ].map(([x, z]) => box(x, 0.13, z, 0.12, 0.03, 0.12, b)),
    ...[
      [0.16, -0.14],
      [-0.06, 0.06],
    ].map(([x, z]) => box(x, 0.135, z, 0.06, 0.03, 0.06, c)),
  ],
  noodles: (a, b, c) => [
    ...bowl(c, a),
    ...around(9, 0.2, (x, z, i, t) => [
      box(x, 0.31, z, 0.3, 0.05, 0.05, i % 2 ? inks.e : inks.y, t),
    ]),
    box(0.14, 0.33, 0.1, 0.2, 0.06, 0.16, b),
    ...disc(0.33, 0.09, 0.05, inks.w, -0.16, -0.1),
    box(-0.16, 0.38, -0.1, 0.08, 0.02, 0.08, inks.o),
    box(0.02, 0.36, -0.2, 0.18, 0.03, 0.05, inks.g, 0.5),
    box(0.34, 0.36, -0.1, 0.04, 0.03, 0.8, inks.n, 0.3),
    box(0.42, 0.36, -0.1, 0.04, 0.03, 0.8, inks.n, 0.38),
  ],
  bowl: (a, b, c) => [
    ...bowl(inks.a, inks.e),
    ...around(4, 0.19, (x, z, i, t) => [
      box(x, 0.31, z, 0.22, 0.08, 0.2, [a, b, c, inks.g][i], -t),
      box(
        x * 1.2,
        0.38,
        z * 1.2,
        0.1,
        0.04,
        0.1,
        dim([a, b, c, inks.g][i], 1.0),
      ),
    ]),
    box(0, 0.32, 0, 0.12, 0.08, 0.12, inks.w),
  ],
  soup: (a, b, c) => [
    ...bowl(c, a),
    ...around(6, 0.2, (x, z, i) => [
      box(x, 0.31, z, 0.09, 0.03, 0.09, i % 2 ? b : inks.g),
    ]),
    box(0, 0.31, 0, 0.14, 0.03, 0.14, b),
  ],
  roll: (a, b, c) => [
    box(0, 0, 0, 1, 0.06, 0.5, inks.x),
    ...[-0.34, -0.11, 0.12, 0.35].flatMap((x) => [
      box(x, 0.06, -0.09, 0.2, 0.17, 0.2, c),
      box(x, 0.09, -0.09, 0.15, 0.15, 0.15, inks.w),
      box(x, 0.235, -0.09, 0.08, 0.02, 0.08, a),
      box(x, 0.06, 0.15, 0.17, 0.1, 0.12, inks.w),
      box(x, 0.16, 0.15, 0.19, 0.05, 0.14, b),
    ]),
  ],
  taco: (a, b, c) => [
    ...plate(),
    ...[-0.22, 0, 0.22].flatMap((z) => [
      box(0, 0.06, z - 0.06, 0.6, 0.24, 0.03, a),
      box(0, 0.06, z + 0.06, 0.6, 0.24, 0.03, dim(a, 0.92)),
      box(0, 0.06, z, 0.56, 0.2, 0.1, b),
      box(-0.12, 0.26, z, 0.16, 0.05, 0.09, inks.g),
      box(0.1, 0.26, z, 0.14, 0.05, 0.08, c),
    ]),
  ],
  wrap: (a, b, c) => [
    box(0, 0, 0, 0.9, 0.28, 0.28, inks.a),
    box(-0.34, 0.02, 0, 0.5, 0.3, 0.3, a),
    box(-0.6, 0.06, 0, 0.04, 0.2, 0.2, b),
    box(-0.61, 0.1, 0.03, 0.04, 0.08, 0.08, c),
    box(-0.61, 0.16, -0.05, 0.04, 0.06, 0.06, inks.g),
  ],
  burger: (a, b, c) => [
    ...plate(),
    ...disc(0.06, 0.27, 0.09, inks.t),
    ...disc(0.15, 0.29, 0.04, inks.g),
    ...disc(0.19, 0.27, 0.09, a),
    box(0, 0.275, 0, 0.56, 0.03, 0.56, b, 0.78),
    ...disc(0.3, 0.23, 0.04, c),
    ...disc(0.34, 0.27, 0.1, inks.t),
    ...disc(0.44, 0.2, 0.07, inks.t),
    ...around(6, 0.13, (x, z) => [box(x, 0.505, z, 0.04, 0.02, 0.03, inks.w)]),
  ],
  sub: (a, b, c) => [
    box(0, 0, 0, 1.1, 0.03, 0.5, inks.w),
    box(0, 0.03, 0, 1, 0.12, 0.3, inks.t),
    box(0, 0.15, 0, 0.98, 0.04, 0.36, inks.g),
    box(0, 0.19, 0, 0.96, 0.05, 0.33, a),
    box(0, 0.24, 0, 0.98, 0.03, 0.36, b),
    box(0, 0.27, 0, 0.9, 0.03, 0.3, c),
    box(0, 0.3, 0, 1, 0.13, 0.3, inks.t),
    box(0, 0.42, 0, 0.9, 0.05, 0.22, dim(inks.t, 0.92)),
  ],
  basket: (a, b, c) => [
    box(0, 0, 0, 0.86, 0.16, 0.56, c),
    box(0, 0.14, 0, 0.92, 0.05, 0.62, inks.w),
    ...Array.from({ length: 14 }, (_, i) =>
      box(
        sin(i * 2.4) * 0.3,
        0.17 + (i % 3) * 0.08,
        cos(i * 2.4) * 0.17,
        0.17,
        0.12,
        0.13,
        i % 3 ? a : dim(a, 0.88),
        i,
      ),
    ),
    ...disc(0.18, 0.09, 0.1, inks.w, 0.32, 0.18),
    box(0.32, 0.27, 0.18, 0.12, 0.02, 0.12, b),
  ],
  fries: (a, b, c) => [
    box(0, 0, 0, 0.5, 0.42, 0.26, c),
    box(0, 0.3, 0.135, 0.3, 0.1, 0.01, b),
    ...Array.from({ length: 13 }, (_, i) =>
      box(
        -0.2 + (i % 7) * 0.065,
        0.3,
        i > 6 ? 0.05 : -0.05,
        0.055,
        0.28 + ((i * 5) % 7) * 0.035,
        0.055,
        i % 3 ? a : dim(a, 0.9),
      ),
    ),
  ],
  steak: (a, b, c) => [
    ...plate(),
    box(-0.08, 0.06, 0, 0.46, 0.13, 0.32, a, 0.2),
    box(0.1, 0.06, 0.08, 0.26, 0.12, 0.26, a, 0.2),
    ...[-0.2, -0.06, 0.08].map((x) =>
      box(x, 0.19, 0, 0.03, 0.01, 0.3, dim(a, 0.6), 0.5),
    ),
    ...disc(0.06, 0.1, 0.12, b, 0.28, -0.24),
    ...[0, 1, 2].map((i) =>
      box(-0.24 + i * 0.07, 0.06, 0.32, 0.05, 0.05, 0.26, c, 1.2),
    ),
  ],
  pasta: (a, b, c) => [
    ...plate(c),
    ...around(11, 0.2, (x, z, i, t) => [
      box(
        x,
        0.07 + (i % 3) * 0.05,
        z,
        0.34,
        0.06,
        0.06,
        i % 2 ? inks.y : inks.e,
        t + i,
      ),
    ]),
    ...disc(0.22, 0.17, 0.07, a),
    ...[
      [-0.06, 0.04],
      [0.08, -0.03],
    ].map(([x, z]) => box(x, 0.28, z, 0.13, 0.12, 0.13, b)),
    box(0.02, 0.36, 0.06, 0.1, 0.03, 0.06, inks.g, 0.6),
  ],
  dumplings: (a, b, c) => [
    ...disc(0, 0.46, 0.14, c),
    ...disc(0.13, 0.4, 0.02, dim(c, 0.8)),
    ...around(6, 0.24, (x, z, _, t) => [
      box(x, 0.15, z, 0.22, 0.12, 0.15, a, -t),
      box(x, 0.26, z, 0.16, 0.05, 0.05, dim(a, 0.92), -t),
    ]),
    ...disc(0.15, 0.09, 0.05, b),
  ],
  curry: (a, b, c) => [
    box(0, 0, 0, 1.1, 0.04, 0.7, inks.a),
    ...disc(0.04, 0.2, 0.12, dim(inks.a, 0.8), -0.28, -0.06),
    ...disc(0.15, 0.17, 0.03, a, -0.28, -0.06),
    ...disc(0.04, 0.15, 0.1, dim(inks.a, 0.8), 0.06, -0.16),
    ...disc(0.13, 0.12, 0.03, b, 0.06, -0.16),
    box(0.02, 0.04, 0.17, 0.32, 0.12, 0.2, inks.w),
    box(0.36, 0.04, 0.02, 0.26, 0.06, 0.44, c, 0.2),
    box(0.36, 0.09, 0.02, 0.2, 0.03, 0.34, dim(c, 0.85), 0.2),
  ],
  skewers: (a, b, c) => [
    box(0, 0, 0, 1, 0.05, 0.56, c),
    ...[-0.16, 0, 0.16].flatMap((z) => [
      box(0.06, 0.1, z, 1, 0.025, 0.025, inks.t),
      ...[-0.3, -0.12, 0.06, 0.24].map((x, i) =>
        box(x, 0.05, z, 0.14, 0.12, 0.12, i % 2 ? b : a),
      ),
    ]),
  ],
  shells: (a, b, c) => [
    ...disc(0, 0.5, 0.07, inks.a),
    ...disc(0.06, 0.42, 0.04, inks.w),
    ...around(6, 0.3, (x, z, _, t) => [
      box(x, 0.09, z, 0.24, 0.06, 0.17, c, -t),
      box(x, 0.13, z, 0.15, 0.04, 0.1, a, -t),
    ]),
    ...disc(0.09, 0.08, 0.07, b),
  ],
  stack: (a, b, c) => [
    ...plate(),
    ...[0, 1, 2, 3].flatMap((i) =>
      disc(0.06 + i * 0.08, 0.27, 0.07, i % 2 ? a : dim(a, 0.92)),
    ),
    box(0.02, 0.38, 0, 0.17, 0.07, 0.17, b),
    box(0.22, 0.14, 0.12, 0.07, 0.25, 0.07, c),
    box(-0.05, 0.375, 0.1, 0.4, 0.02, 0.24, c),
  ],
  eggs: (a, b, c) => [
    ...plate(),
    ...disc(0.06, 0.15, 0.03, inks.w, -0.15, -0.08),
    ...disc(0.09, 0.06, 0.05, a, -0.15, -0.08),
    ...disc(0.06, 0.14, 0.03, inks.w, 0.1, -0.18),
    ...disc(0.09, 0.055, 0.05, a, 0.1, -0.18),
    box(0.14, 0.06, 0.14, 0.44, 0.04, 0.08, b, 0.2),
    box(0.1, 0.06, 0.26, 0.42, 0.04, 0.08, b, 0.2),
    box(-0.24, 0.06, 0.2, 0.22, 0.09, 0.2, c, 0.4),
  ],
  loaf: (a, b, c) => [
    box(0, 0, 0, 1, 0.05, 0.6, inks.n),
    box(0.06, 0.05, 0, 0.6, 0.26, 0.32, a),
    box(0.06, 0.3, 0, 0.52, 0.07, 0.26, dim(a, 0.92)),
    ...[-0.1, 0.06, 0.22].map((x) =>
      box(x, 0.365, 0, 0.03, 0.015, 0.22, b, 0.4),
    ),
    box(-0.36, 0.05, 0, 0.09, 0.28, 0.3, a),
    box(-0.41, 0.07, 0, 0.02, 0.22, 0.24, c),
  ],
  ring: (a, b, c) => [
    ...plate(),
    ...around(12, 0.2, (x, z, i, t) => [
      box(x, 0.06, z, 0.17, 0.12, 0.16, a, -t),
      box(x, 0.17, z, 0.14, 0.05, 0.14, b, -t),
      ...(i % 2 ? [box(x * 1.05, 0.22, z * 1.05, 0.05, 0.02, 0.03, c, i)] : []),
    ]),
  ],
  swirl: (a, b, c) => [
    ...plate(),
    box(0, 0.06, 0, 0.5, 0.2, 0.46, a),
    ...[0.2, 0.13, 0.06].flatMap((r, i) =>
      around(8, r, (x, z, j, t) => [
        box(x, 0.25 + i * 0.03, z, 0.12, 0.05, 0.07, j % 2 ? b : a, -t - 1.57),
      ]),
    ),
    box(0, 0.33, 0, 0.14, 0.04, 0.14, c),
  ],
  cake: (a, b, c) => [
    ...plate(),
    ...[0, 1, 2].flatMap((i) => [
      box(0, 0.06 + i * 0.13, 0, 0.36, 0.09, 0.44, a),
      box(0, 0.15 + i * 0.13, 0, 0.36, 0.045, 0.44, b),
    ]),
    box(0, 0.47, -0.1, 0.12, 0.11, 0.12, c),
  ],
  cupcake: (a, b, c) => [
    ...disc(0, 0.2, 0.22, a),
    ...around(10, 0.23, (x, z, _, t) => [
      box(x, 0, z, 0.05, 0.22, 0.05, dim(a, 0.85), -t),
    ]),
    ...disc(0.21, 0.26, 0.1, b),
    ...disc(0.3, 0.2, 0.09, b),
    ...disc(0.38, 0.12, 0.09, b),
    ...disc(0.46, 0.06, 0.09, c),
  ],
  cone: (a, b, c) => [
    box(0, 0, 0, 0.08, 0.14, 0.08, inks.t),
    box(0, 0.12, 0, 0.17, 0.14, 0.17, inks.t),
    box(0, 0.25, 0, 0.27, 0.15, 0.27, inks.t),
    ...disc(0.38, 0.21, 0.22, a),
    ...disc(0.44, 0.16, 0.22, a),
    ...disc(0.62, 0.17, 0.2, b),
    ...disc(0.68, 0.11, 0.19, b),
    ...disc(0.86, 0.05, 0.08, c),
  ],
  sundae: (a, b, c) => [
    ...disc(0, 0.18, 0.05, inks.a),
    box(0, 0.05, 0, 0.06, 0.12, 0.06, inks.a),
    ...disc(0.16, 0.24, 0.2, 0xd8ecf4),
    ...disc(0.34, 0.15, 0.17, a, -0.1),
    ...disc(0.34, 0.15, 0.17, b, 0.11),
    ...disc(0.48, 0.14, 0.12, inks.w),
    box(0, 0.56, 0, 0.22, 0.05, 0.22, c),
    ...disc(0.62, 0.05, 0.08, inks.r),
  ],
  cup: (a, b, c) => [
    ...disc(0, 0.17, 0.2, a),
    ...disc(0.2, 0.2, 0.2, a),
    ...disc(0.14, 0.205, 0.16, b),
    ...disc(0.4, 0.22, 0.06, c),
    ...disc(0.45, 0.16, 0.05, c),
  ],
  mug: (a, b, c) => [
    ...disc(0, 0.36, 0.04, a),
    ...disc(0.04, 0.2, 0.3, a),
    ...disc(0.335, 0.165, 0.02, b),
    box(0.02, 0.352, 0.02, 0.12, 0.015, 0.12, c, 0.78),
    box(0.02, 0.352, -0.07, 0.05, 0.015, 0.08, c),
    box(0.27, 0.1, 0, 0.12, 0.05, 0.06, a),
    box(0.27, 0.25, 0, 0.12, 0.05, 0.06, a),
    box(0.32, 0.12, 0, 0.05, 0.16, 0.06, a),
  ],
  glass: (a, b, c) => [
    ...disc(0, 0.17, 0.5, a),
    ...disc(0.42, 0.19, 0.12, b),
    ...disc(0.5, 0.15, 0.09, b),
    box(0.07, 0.4, 0.02, 0.05, 0.5, 0.05, c),
    box(-0.16, 0.5, 0, 0.05, 0.16, 0.16, inks.l),
  ],
  boba: (a, b, c) => [
    ...disc(0, 0.17, 0.54, a),
    ...around(8, 0.1, (x, z, i) => [
      box(x * 1.6, 0.02 + (i % 3) * 0.06, z * 1.6, 0.08, 0.08, 0.08, b),
    ]),
    ...disc(0.54, 0.19, 0.04, inks.w),
    ...disc(0.58, 0.12, 0.06, inks.w),
    box(0.04, 0.5, 0, 0.07, 0.44, 0.07, c),
  ],
  cheese: (a, b, c) => [
    box(0, 0, 0, 1.05, 0.05, 0.66, inks.n),
    ...[0, 1, 2, 3].map((i) =>
      box(-0.22, 0.05, -0.18 + i * 0.1, 0.46 - i * 0.1, 0.2, 0.1, a),
    ),
    box(-0.22, 0.24, -0.22, 0.46, 0.02, 0.04, c),
    ...[
      [0.16, -0.14],
      [0.32, -0.04],
      [0.2, 0.12],
      [0.36, 0.16],
    ].map(([x, z]) => box(x, 0.05, z, 0.13, 0.13, 0.13, b)),
    ...[0, 1, 2].map((i) =>
      box(0.02 + i * 0.09, 0.05, 0.24, 0.07, 0.09, 0.02, inks.e, 0.3),
    ),
  ],
  pretzel: (a, b, c) => [
    box(0, 0, 0, 0.96, 0.04, 0.66, inks.w),
    ...around(9, 0.17, (x, z, _, t) => [
      box(x - 0.17, 0.05, z, 0.14, 0.1, 0.1, a, -t - 1.57),
    ]),
    ...around(9, 0.17, (x, z, _, t) => [
      box(x + 0.17, 0.05, z, 0.14, 0.1, 0.1, a, -t - 1.57),
    ]),
    ...[-0.24, -0.1, 0.12, 0.26].map((x, i) =>
      box(x, 0.15, i % 2 ? 0.16 : -0.17, 0.04, 0.02, 0.04, inks.w),
    ),
    ...disc(0.04, 0.09, 0.09, c, 0.36, 0.22),
    box(0.36, 0.13, 0.22, 0.13, 0.015, 0.13, b),
  ],
  dog: (a, b, c) => [
    box(0, 0, 0, 0.92, 0.03, 0.42, inks.w),
    box(0, 0.03, 0.1, 0.8, 0.15, 0.1, inks.t),
    box(0, 0.03, -0.1, 0.8, 0.15, 0.1, inks.t),
    box(0, 0.03, 0, 0.8, 0.08, 0.2, inks.t),
    box(0, 0.1, 0, 0.92, 0.13, 0.13, a),
    ...[-3, -2, -1, 0, 1, 2, 3].map((i) =>
      box(
        i * 0.11,
        0.23,
        i % 2 ? 0.025 : -0.025,
        0.12,
        0.02,
        0.035,
        b,
        i % 2 ? 0.5 : -0.5,
      ),
    ),
    box(0.1, 0.22, 0.05, 0.5, 0.03, 0.05, c),
  ],
  truffles: (a, b, c) => [
    box(0, 0, 0, 0.9, 0.12, 0.62, c),
    box(0, 0.1, 0, 0.82, 0.03, 0.54, inks.w),
    ...[-0.27, 0, 0.27].flatMap((x, i) =>
      [-0.13, 0.13].flatMap((z, j) => [
        ...disc(0.12, 0.08, 0.12, (i + j) % 2 ? a : b, x, z),
        box(x, 0.24, z, 0.08, 0.02, 0.025, (i + j) % 2 ? b : a, 0.6),
      ]),
    ),
  ],
  jar: (a, b, c) => [
    ...disc(0, 0.22, 0.42, a),
    ...disc(0.4, 0.17, 0.05, a),
    ...disc(0.44, 0.2, 0.09, c),
    box(0, 0.1, 0.2, 0.3, 0.2, 0.06, inks.w),
    box(0, 0.15, 0.235, 0.14, 0.1, 0.01, b),
  ],
  bottle: (a, b, c) => [
    ...disc(0, 0.17, 0.42, a),
    ...disc(0.42, 0.11, 0.09, a),
    ...disc(0.5, 0.06, 0.18, a),
    ...disc(0.67, 0.07, 0.05, c),
    box(0, 0.12, 0.16, 0.24, 0.2, 0.05, b),
  ],
  // ---------------------------------------------------- straight off the plant
  apple: (a, b, c) => [
    ...disc(0, 0.22, 0.1, dim(a, 0.9)),
    ...disc(0.08, 0.32, 0.28, a),
    ...disc(0.34, 0.24, 0.12, a),
    box(-0.16, 0.24, 0.24, 0.14, 0.12, 0.08, b),
    box(0, 0.44, 0, 0.05, 0.16, 0.05, inks.k),
    box(0.1, 0.52, 0, 0.18, 0.04, 0.1, c),
  ],
  pear: (a, b, c) => [
    ...disc(0, 0.27, 0.28, a),
    ...disc(0.26, 0.2, 0.16, a),
    ...disc(0.4, 0.12, 0.14, a),
    box(0.16, 0.12, 0.2, 0.1, 0.12, 0.08, b),
    box(0, 0.53, 0, 0.05, 0.13, 0.05, inks.k),
    box(0.1, 0.58, 0, 0.16, 0.04, 0.09, c),
  ],
  berries: (a, b, c) => [
    box(0, 0, 0, 0.76, 0.18, 0.56, inks.t),
    box(0, 0.16, 0, 0.82, 0.05, 0.62, dim(inks.t, 1)),
    ...Array.from({ length: 16 }, (_, i) =>
      box(
        sin(i * 2.4) * 0.28 * Math.sqrt(i / 16),
        0.2 + (i < 5 ? 0.09 : 0),
        cos(i * 2.4) * 0.2 * Math.sqrt(i / 16),
        0.15,
        0.13,
        0.15,
        i % 3 ? a : b,
        i,
      ),
    ),
    box(0.1, 0.37, 0, 0.13, 0.03, 0.08, c, 0.5),
  ],
  root: (a, b, c) => [
    ...[-0.17, 0, 0.17].flatMap((x, i) => [
      box(x, 0.02, -0.12, 0.13, 0.13, 0.2, a, (i - 1) * 0.12),
      box(x * 0.8, 0.03, 0.08, 0.1, 0.1, 0.22, a, (i - 1) * 0.12),
      box(x * 0.6, 0.04, 0.27, 0.05, 0.06, 0.2, b, (i - 1) * 0.12),
      box(x * 1.2, 0.03, -0.36, 0.1, 0.05, 0.3, c, (i - 1) * 0.3),
      box(
        x * 1.2 + 0.05,
        0.07,
        -0.4,
        0.06,
        0.05,
        0.26,
        dim(c, 0.85),
        (i - 1) * 0.3 + 0.3,
      ),
    ]),
  ],
  leafy: (a, b, c) => [
    ...disc(0, 0.14, 0.1, c),
    ...around(9, 0.2, (x, z, i, t) => [
      box(x, 0.06, z, 0.26, 0.24, 0.1, i % 2 ? a : b, -t + 1.57),
    ]),
    ...around(
      7,
      0.11,
      (x, z, i, t) => [
        box(x, 0.12, z, 0.2, 0.28, 0.08, i % 2 ? b : a, -t + 1.57),
      ],
      0.3,
    ),
    box(0, 0.16, 0, 0.12, 0.26, 0.12, b),
  ],
  head: (a, b, c) => [
    box(0, 0, 0, 0.2, 0.26, 0.2, c),
    ...around(7, 0.2, (x, z, i) =>
      disc(0.2 + (i % 2) * 0.04, 0.12, 0.17, i % 2 ? a : b, x, z),
    ),
    ...disc(0.32, 0.17, 0.16, a),
  ],
  ear: (a, b, c) => [
    box(0, 0.06, 0, 0.9, 0.2, 0.2, a),
    ...Array.from({ length: 8 }, (_, i) =>
      box(-0.38 + i * 0.11, 0.24, 0, 0.05, 0.03, 0.18, b),
    ),
    box(0.5, 0.09, 0, 0.12, 0.13, 0.13, a),
    box(-0.3, 0.02, 0.15, 0.6, 0.18, 0.05, c, 0.2),
    box(-0.3, 0.02, -0.15, 0.6, 0.18, 0.05, c, -0.2),
    box(-0.56, 0.08, 0, 0.12, 0.12, 0.12, dim(c, 0.8)),
  ],
  squash: (a, b, c) => [
    ...disc(0, 0.34, 0.12, dim(a, 0.88)),
    ...disc(0.08, 0.4, 0.24, a),
    ...disc(0.3, 0.3, 0.09, a),
    ...around(8, 0.4, (x, z, _, t) => [
      box(x, 0.06, z, 0.05, 0.28, 0.1, b, -t),
    ]),
    box(0, 0.38, 0, 0.1, 0.16, 0.1, c),
  ],
  pepper: (a, b, c) => [
    ...disc(0.02, 0.17, 0.12, dim(a, 0.88)),
    ...disc(0.12, 0.23, 0.28, a),
    ...disc(0.36, 0.18, 0.07, a),
    box(0.1, 0.18, 0.2, 0.05, 0.16, 0.06, b),
    box(0, 0.42, 0, 0.07, 0.15, 0.07, c),
  ],
  pods: (a, b, c) => [
    ...[-0.22, -0.08, 0.06, 0.2].map((z, i) =>
      box(
        (i % 2) * 0.06,
        0.02 + (i % 2) * 0.05,
        z,
        0.8,
        0.08,
        0.1,
        i % 2 ? a : dim(a, 0.9),
        (i - 1.5) * 0.12,
      ),
    ),
    box(0, 0.12, 0, 0.72, 0.06, 0.12, a, 0.4),
    ...[-0.24, -0.12, 0, 0.12, 0.24].map((x) =>
      box(x, 0.17, -x * 0.4, 0.09, 0.05, 0.09, b),
    ),
    box(0.42, 0.06, 0.1, 0.08, 0.05, 0.05, c),
  ],
  bulbs: (a, b, c) => [
    ...[
      [-0.2, 0.06],
      [0.18, 0.1],
      [0, -0.18],
    ].flatMap(([x, z]) => [
      ...disc(0, 0.15, 0.2, a, x, z),
      ...disc(0.18, 0.08, 0.08, b, x, z),
      box(x, 0.25, z, 0.05, 0.2, 0.05, c),
    ]),
  ],
  spears: (a, b, c) => [
    ...Array.from({ length: 9 }, (_, i) => [
      box(
        -0.16 + (i % 3) * 0.16,
        0.02,
        -0.12 + Math.floor(i / 3) * 0.12,
        0.09,
        0.62 + (i % 4) * 0.05,
        0.09,
        a,
      ),
      box(
        -0.16 + (i % 3) * 0.16,
        0.6 + (i % 4) * 0.05,
        -0.12 + Math.floor(i / 3) * 0.12,
        0.07,
        0.12,
        0.07,
        b,
      ),
    ]).flat(),
    box(0, 0.24, 0, 0.5, 0.08, 0.42, c),
  ],
  cluster: (a, b, c) => [
    box(0, 0.5, 0, 0.04, 0.2, 0.04, inks.k),
    box(0.12, 0.6, 0, 0.26, 0.04, 0.2, c),
    ...[0, 1, 2, 3].flatMap((j) =>
      around(
        6 - j,
        0.19 - j * 0.045,
        (x, z, i) => [
          box(x, 0.42 - j * 0.12, z, 0.14, 0.14, 0.14, (i + j) % 3 ? a : b),
        ],
        j,
      ),
    ),
    box(0, 0, 0, 0.12, 0.12, 0.12, a),
  ],
  branch: (a, b, c) => [
    box(0, 0.3, 0, 0.9, 0.05, 0.05, inks.n, 0.2),
    ...[-0.32, -0.16, 0, 0.16, 0.32].flatMap((x, i) => [
      box(x, 0.33, -x * 0.2, 0.18, 0.04, 0.1, i % 2 ? c : dim(c, 0.85), i),
      box(x, 0.12 + (i % 2) * 0.06, -x * 0.2, 0.02, 0.16, 0.02, inks.k),
      ...disc(0.02 + (i % 2) * 0.06, 0.07, 0.13, i % 3 ? a : b, x, -x * 0.2),
    ]),
  ],
}
// ------------------------------------------------------------------ on a plate
// name | shape | inks | kitchens | rare | says. The kitchens are spelled out in
// `serves` below.
const plates = `
  Cheese slice | slice | yoy | z | 1 | Fold it. Folding is structural.
  Pepperoni slice | slice | yrr | z | 1 | Curls up at the edges into little cups.
  Noodle slice | slice | eyw | z | 3 | Pasta, on a pizza. In this town nobody blinks.
  Veggie slice | slice | ygr | z | 1 | Counts as a salad.
  Breakfast slice | slice | ywu | z e | 3 | Eggs and bacon at two in the afternoon.
  Garlic knots | basket | eyr | z i | 1 | You’ll know who had them.
  Spaghetti and meatballs | pasta | rnw | i | 1 | Roll, don’t cut.
  Lasagna | cake | yrg | i | 2 | Better tomorrow. There won’t be a tomorrow.
  Gnocchi | pasta | eew | i f | 2 | Pronounced however you like, but confidently.
  Risotto | soup | eyw | i f | 3 | Somebody stirred this for forty minutes.
  Tiramisu | cake | enk | i | 3 | Dessert and coffee, saving everybody time.
  Cannoli | wrap | tnw | i y | 2 | Leave the other thing. Take this.
  Salmon roll | roll | osx | s | 1 | Neat little rounds. Never enough of them.
  Tuna roll | roll | rrx | s | 1 | Two bites if you’re polite.
  Rainbow roll | roll | yos | s | 3 | Everything the counter had, on top.
  Poke bowl | bowl | sri | s | 1 | A salad that went to the beach.
  Miso soup | soup | twx | s n q | 1 | Mostly warmth.
  Fried rice | bowl | yor | c n | 1 | Yesterday’s rice, having a great day.
  Orange chicken | bowl | oos | c | 1 | Bright enough to read by.
  Mapo tofu | soup | rwx | c | 2 | Your lips will hum.
  Hand-pulled noodles | noodles | unr | c n | 3 | One noodle, folded in half about eleven times.
  Pan-fried dumplings | dumplings | exn | c n | 1 | Crisp on one side, soft on the other, gone in a minute.
  Soup dumplings | dumplings | wkt | c | 3 | Nibble first. Learned the hard way.
  Scallion pancakes | stack | tgl | c | 2 | A hundred layers, give or take ninety.
  Tonkotsu ramen | noodles | esx | n | 2 | The broth’s older than the lease.
  Spicy ramen | noodles | orx | n | 1 | Bring a napkin. Bring two.
  Rice noodle hotpot | noodles | urk | n c | 2 | Still bubbling when it lands.
  Pho | noodles | tuw | v | 1 | Fixes a cold, a Monday or a midterm.
  Banh mi | sub | upg | v | 1 | Crackles when you bite it.
  Summer rolls | roll | sgw | v | 2 | You can see exactly what you’re getting.
  Pad thai | noodles | oyw | v n | 1 | Squeeze the lime. It’s not decoration.
  Green curry | curry | lge | v d | 2 | Not as mild as it looks.
  Bibimbap | bowl | ord | q | 1 | Stir it all up. That’s the whole idea.
  Tofu stew | soup | rwx | q | 2 | Comes out still boiling, with an egg in it.
  Korean fried chicken | basket | uwr | q w | 2 | Fried twice. Once wasn’t enough.
  Kimchi | jar | rog | q | 2 | Alive, technically.
  Street tacos | taco | eul | m | 1 | Two tortillas, so the second can catch what the first drops.
  Fish tacos | taco | ewp | m x | 2 | A long way from the ocean and doing fine.
  Burrito | wrap | enr | m | 1 | Weighs about as much as a textbook, and holds up better.
  Quesadilla | slice | yeg | m | 1 | A triangle’s best use.
  Chips and guacamole | basket | ylr | m | 1 | Yes, it’s extra.
  Elote | ear | ywg | m | 2 | Corn with its good jacket on.
  Churros | fries | nyr | m a | 2 | Still hot. The sugar goes everywhere.
  Tamales | wrap | yur | m | 2 | Unwrap it. People forget.
  Ceviche | bowl | wrl | p x | 3 | Cooked by a lime.
  Lomo saltado | bowl | nry | p | 2 | Stir-fry with french fries in it. Peru gets it.
  Rotisserie chicken | steak | uyg | p | 1 | Went around a few hundred times to get here.
  Butter chicken | curry | oye | d | 1 | Wipe the bowl. Nobody’s looking.
  Samosas | dumplings | tgn | d | 1 | Three corners, all of them crisp.
  Chana masala | curry | tre | d | 1 | The humble chickpea, triumphant.
  Garlic naan | stack | ewg | d | 1 | Tear off a bit for the road.
  Mango lassi | glass | yow | d | 2 | Puts out fires.
  Gyro | wrap | eur | g | 1 | Dripping is part of it.
  Falafel | basket | nge | g j | 1 | Crunchy outside, green inside, as nature intended.
  Hummus plate | soup | etn | g | 1 | Make a little well. Pour the oil in.
  Shawarma | wrap | tun | g | 1 | Shaved off something the size of a fire hydrant.
  Baklava | slice | tgn | g y | 3 | Forty sheets of pastry and your fingers stuck together.
  Greek salad | bowl | rwi | g j | 1 | One giant olive, as a treat.
  Cheeseburger | burger | kyr | b t | 1 | Exactly what you wanted.
  Butter burger | burger | nyw | b t | 2 | Wisconsin looked at a burger and thought: butter.
  Double burger | burger | koo | b | 2 | One for each hand, stacked for convenience.
  Veggie burger | burger | nlr | b j | 1 | Doesn’t need to pretend.
  French fries | fries | yrr | b u w | 1 | The ones at the bottom are the best ones.
  Milkshake | glass | hwr | b r | 1 | The straw stands up by itself.
  Hot wings | basket | oow | w t | 1 | Mild, medium, hot, and the one with a waiver.
  Dry rub wings | basket | nnr | w t | 1 | Tidier. Slightly.
  Chicken tenders | basket | tyr | w u | 1 | No notes.
  Chicken and waffles | stack | tyn | w e | 3 | Breakfast and lunch finally talked it out.
  Italian sub | sub | ryw | u | 1 | Extra peppers. Extra napkins.
  Turkey sub | sub | eyr | u | 1 | Dependable. Like a bus that comes.
  Toasted sub | sub | uyn | u | 2 | Hot enough to matter.
  Pasty | wrap | tnr | u | 2 | Lunch with a handle, invented by miners.
  Chips | basket | yyb | u | 1 | Mostly air. Good air.
  Ribeye | steak | ceg | k | 3 | Comes with a knife that means it.
  Filet | steak | keg | k | 4 | Small plate, long silence.
  Baked potato | squash | nwy | k | 1 | A bowl you can eat.
  Relish tray | bowl | rgo | k t | 3 | Carrots, radishes, pickles. A supper club says hello first.
  Prime rib | steak | rwg | k | 4 | Saturdays only. Get there early.
  Beet salad | bowl | cwg | f j | 2 | Tastes like the ground, in a good way.
  Roast chicken | steak | teg | f | 2 | The dish a kitchen gets judged by.
  Walleye | steak | eyg | f x t | 2 | A lake fish done right.
  Squash soup | soup | oyn | f | 2 | October in a bowl.
  Mushroom toast | loaf | nkt | f e | 3 | Somebody knows a guy with a basket.
  Tasting menu | truffles | gsx | f | 5 | Nine courses. You’ll need a slice after.
  Pancakes | stack | tyu | e | 1 | Bigger than the plate, on purpose.
  Eggs and bacon | eggs | orn | e | 1 | Served until somebody says stop.
  Eggs Benedict | eggs | yhe | e f | 2 | Named for somebody. Several people claim it.
  Hash browns | basket | tnr | e | 1 | Crispy edge is worth fighting over.
  French toast | stack | eyu | e | 2 | Bread’s second chance.
  Avocado toast | loaf | tgl | e o | 1 | There goes the down payment.
  Glazed donut | ring | tww | y | 1 | Best before eight in the morning.
  Sprinkled donut | ring | thb | y | 1 | The color doesn’t change the flavor. Yes it does.
  Chocolate donut | ring | nkw | y | 1 | For people who don’t need sprinkles to feel something.
  Cinnamon roll | swirl | tnw | y o | 2 | The middle’s the prize.
  Bagel | ring | tew | y | 1 | Schmear to the edges, please.
  Sourdough | loaf | tne | y | 2 | Started by somebody’s starter’s starter.
  Hot cheesy bread | loaf | uyy | y h | 3 | Buy one, eat it walking, buy another.
  Kringle | ring | tnw | y | 4 | The state pastry. Racine sends its regards.
  Croissant | swirl | tte | y o | 2 | Leaves evidence.
  Muffin | cupcake | utn | o y | 1 | A cupcake with a job.
  Drip coffee | cup | wnk | o e | 1 | It’s hot, it’s brown, it’s nine a.m.
  Latte | mug | wtw | o | 1 | A leaf on top. Sometimes a heart. Once, a swan.
  Cold brew | glass | kkw | o | 1 | Drink it slowly. Seriously.
  Mocha | mug | rkw | o | 2 | Hot chocolate for grown-ups.
  Chai | mug | mtn | o d | 1 | Smells like a good sweater.
  Matcha | mug | wlg | o | 2 | Bright green and very calm about it.
  Green juice | bottle | gwl | j | 1 | Eleven vegetables wearing one apple.
  Smoothie bowl | bowl | phy | j | 2 | A smoothie that sits down.
  Grain bowl | bowl | ulc | j | 1 | You’ll feel great. Then you’ll want a cookie.
  Bubble tea | boba | exh | o c n | 1 | Drink and also chew.
  Taro bubble tea | boba | pxy | o c n | 2 | Purple all the way through.
  Vanilla cone | cone | eew | r | 1 | A classic for a reason.
  Chocolate cone | cone | kkw | r | 1 | Eat fast. It’s July.
  Blue one | cone | bmr | r a | 2 | Nobody knows what flavor blue is.
  Mint chip cone | cone | mmk | r | 1 | Splits every family in two.
  Butter pecan cone | cone | tyn | r | 2 | Your grandfather was right.
  Hot fudge sundae | sundae | ewk | r | 2 | The spoon’s long for a reason.
  Banana split | sundae | hyk | r | 3 | Two spoons. Or don’t.
  Frozen custard | cone | yyw | r b | 2 | Like ice cream, but it means it.
  Fudge | truffles | knt | a | 1 | A quarter pound. Then another quarter pound.
  Truffles | truffles | knr | a | 2 | Painted by somebody with a very small brush.
  Caramel apple | apple | ntg | a | 2 | Hard to start, impossible to stop.
  Gummy bears | berries | ryg | a | 1 | The red ones go first.
  Saltwater taffy | truffles | hmw | a | 1 | No salt water. Barely any taffy.
  Cream puff | cupcake | twr | a y | 4 | From the State Fair, by way of somebody’s back seat.
  Macarons | truffles | hmp | a y | 3 | Six colors, and an argument over each.
  Fried cheese curds | basket | ywr | t h b | 1 | If the cheese doesn’t stretch, send it back.
  Fresh curds | basket | yeb | h | 1 | They squeak. That’s how you know.
  Soft pretzel | pretzel | nyy | t | 1 | Comes with a cup of cheese you could swim in.
  Bratwurst | dog | uyw | t | 1 | Simmered, then grilled. There’s no other order.
  Fish fry | basket | tlw | t x | 2 | It’s Friday somewhere.
  Beer cheese soup | soup | oyn | t | 2 | With popcorn on top, because Wisconsin.
  Root beer | glass | kww | t b | 1 | In a frosty mug, from a tap.
  Cherry soda | glass | crr | t b | 1 | Two cherries if they like you.
  Cheese board | cheese | yoc | h f | 2 | Start mild and work around the clock.
  Aged cheddar | cheese | oyr | h | 3 | Old enough for middle school.
  Blue cheese | cheese | wbi | h | 3 | It’s supposed to look like that.
  Limburger | cheese | etu | h | 5 | One place left in the country makes it, an hour south of here.
  Oysters | shells | wra | x | 3 | Flown in. Don’t think about it too hard.
  Seafood boil | basket | rog | x | 3 | Wear the bib.
  Clam chowder | soup | wyt | x | 2 | Thick enough to stand a spoon in.
  Pelmeni | dumplings | eru | l | 2 | Little dumplings, a lot of them, with everything on top. A late-night institution.
  Instant ramen | noodles | yow | G | 1 | One for now and eleven for the shelf.
  Trail mix | berries | nry | G | 1 | Candy with a hiking permit.
  Energy drink | bottle | yxg | G | 1 | Tomorrow’s sleep, today.
  String cheese | fries | wrb | G h | 1 | Pull it. Don’t bite it. We’re not animals.
  Frozen pizza | slice | yrc | G | 2 | Wisconsin eats more of these than anybody, and it isn’t close.`
// ----------------------------------------------------------- on the Square
// name | shape | inks | when | stand | rare | says
const market = `
  Asparagus | spears | gdp | S | KALE | 1 | Four weeks a year, then you miss it for forty-eight.
  Rhubarb | spears | rcg | S | JAM | 1 | Sour enough to change your mind.
  Ramps | leafy | gdw | S | KALE | 3 | Garlic’s wild cousin. The line forms at six.
  Radishes | root | rwg | SU | KALE | 1 | A little bit angry.
  Spinach | leafy | dgl | SF | KALE | 1 | Sweeter after a frost.
  Pea shoots | leafy | lgw | S | KALE | 2 | Tastes like peas, without the peas.
  Snap peas | pods | gll | SU | BERRIES | 1 | Won’t make it home.
  Strawberries | berries | rcg | U | BERRIES | 1 | Warm from the truck. Two weeks in June.
  Raspberries | berries | hrg | U | BERRIES | 2 | Handle like eggs.
  Blueberries | berries | ibg | U | BERRIES | 1 | From up north, where it’s sandy.
  Black currants | berries | xig | U | BERRIES | 3 | Hard to find and worth the finding.
  Tart cherries | branch | rcg | U | BERRIES | 2 | Down from Door County, most of them on their way to a pie.
  Gooseberries | berries | lgn | U | BERRIES | 3 | Look like tiny watermelons.
  Sweet corn | ear | yeg | U | CORN | 1 | Picked this morning. Cook it this morning.
  Bicolor corn | ear | wyg | UF | CORN | 1 | Can’t decide, doesn’t have to.
  Tomatoes | apple | rog | U | KALE | 1 | One of these and some salt. That’s dinner.
  Heirloom tomatoes | squash | cog | UF | KALE | 2 | Ugly. Magnificent.
  Cherry tomatoes | cluster | roy | U | KALE | 1 | Nature’s candy, says somebody who’s never had candy.
  Cucumbers | pods | dgl | U | KALE | 1 | Cool as advertised.
  Green beans | pods | gdl | U | CORN | 1 | Snap one. It’s allowed.
  Zucchini | pods | dlg | U | SQUASH | 1 | In August people leave these in unlocked cars.
  Bell peppers | pepper | rog | UF | CORN | 1 | Green ones are just early.
  Hot peppers | pods | ryg | UF | CORN | 2 | The small ones are the ones to worry about.
  Eggplant | pear | iwd | UF | SQUASH | 2 | The best-looking thing on the table.
  Garlic | bulbs | wpe | UF | JAM | 1 | Keeps vampires and dates away.
  Onions | bulbs | uyg | UF | KALE | 1 | Cry now, thank it later.
  Carrots | root | oyg | UF | KALE | 1 | Comes in four colors. Orange wins.
  Beets | root | crg | UF | KALE | 1 | Turns everything pink, you included.
  Potatoes | bulbs | tet | F | SQUASH | 1 | Wisconsin digs up about three billion pounds a year.
  Sweet potatoes | root | uou | F | SQUASH | 1 | Neither, technically.
  Kale | leafy | dgd | SF | KALE | 1 | Massage it. No, really.
  Brussels sprouts | cluster | gld | F | KALE | 1 | Still on the stalk, like a small club.
  Cauliflower | head | weg | F | KALE | 1 | Broccoli that saw a ghost.
  Broccoli | head | dgl | SF | KALE | 1 | Little trees. You’re a giant.
  Romanesco | head | lgd | F | KALE | 4 | A vegetable designed by a mathematician.
  Pumpkin | squash | oud | F | SQUASH | 1 | Dinner or a face. Up to you.
  Butternut squash | pear | teg | F | SQUASH | 1 | Built like a bowling pin.
  Acorn squash | squash | dog | F | SQUASH | 1 | Scoop it out, fill it up.
  Delicata squash | pods | eog | F | SQUASH | 2 | You can eat the peel. Nobody tells you.
  Honeycrisp apple | apple | ryg | F | APPLES | 1 | From across the river in Minnesota. We forgive it.
  Cortland apple | apple | cwg | F | APPLES | 1 | Stays white when you cut it.
  Zestar apple | apple | hyg | UF | APPLES | 2 | First one ripe. Worth waiting all August for.
  Russet apple | apple | nyg | F | APPLES | 3 | Looks like a potato, tastes like a pear.
  Apple cider | bottle | uwr | F | CIDER | 1 | Pressed yesterday. Cloudy, as it should be.
  Cider donuts | ring | nte | F | CIDER | 2 | Warm paper bag. Clear window of about five minutes.
  Concord grapes | cluster | ipg | F | BERRIES | 2 | What purple tastes like.
  Cranberries | berries | crg | F | BERRIES | 1 | Over half the country’s come from this state.
  Pears | pear | lyg | F | APPLES | 1 | Ripe for eleven minutes. Good luck.
  Honey | jar | yox | SUF | HONEY | 1 | Ask what was blooming.
  Honeycomb | cheese | yoo | UF | HONEY | 3 | Chew the wax. Or don’t. Everybody does it differently.
  Maple syrup | bottle | uyn | SF | MAPLE | 1 | Forty gallons of sap for one of these.
  Strawberry jam | jar | rhw | UF | JAM | 1 | June, in a jar, in January.
  Pickled beets | jar | ccw | F | JAM | 2 | Someone’s grandmother won a ribbon for these.
  Market curds | basket | ywb | SUF | CURDS | 1 | Made last night. They’ll still squeak at noon.
  Garlic dill curds | basket | wgy | SUF | CURDS | 2 | Somebody’s going to smell these on you.
  Market bread | loaf | tnw | SUF | BREAD | 1 | Still warm in the middle.
  Spicy cheese bread | loaf | uyr | SUF | BREAD | 3 | The reason half of these people got up.
  Sunflowers | head | yok | U | FLOWERS | 1 | Not food. Take them to somebody.
  Zinnias | head | hor | U | FLOWERS | 1 | Not food either. Bees disagree.
  Peonies | head | hwd | S | FLOWERS | 2 | Free ants with every bunch.`
// ------------------------------------------------------- growing by itself
// name | shape | inks | when | where | rare | says. These are left lying about
// by strewn.ts.
const fruit = `
  Crabapple | branch | rog | F | wl | 1 | Small, sour and all over the campus. The waxwings aren’t picky.
  Windfall apple | apple | ryg | F | l | 1 | Off somebody’s old tree. A deer’s been at the other half.
  Wild strawberry | berries | rhg | U | l | 2 | The size of a pea, and ten times the strawberry.
  Black raspberry | berries | ipd | U | w | 2 | Every path in Picnic Point has a few. So do the thorns.
  Mulberries | cluster | icg | U | wl | 1 | The purple sidewalk is the tree’s doing.
  Serviceberries | branch | cpg | U | wl | 2 | Planted for the flowers. The robins came for these.
  Chokecherries | cluster | cxg | U | w | 1 | Named by the first person who tried one.
  Wild grapes | cluster | ixg | F | ws | 1 | Climbing over everything near the lake.
  Elderberries | cluster | xid | UF | s | 2 | Flat bunches, bowing the whole bush.
  Highbush cranberry | branch | rrd | FW | s | 2 | Not a cranberry. Hangs on until February.
  Wild plums | branch | pcg | F | w | 3 | A thicket of them, and a hornet for each.
  Pawpaw | pear | lyd | F | w | 5 | Tastes like a banana that went to college. Barely grows this far north.
  Hazelnuts | bulbs | ntg | F | w | 2 | In a frilly green coat. The squirrels are watching you.
  Butternut | pear | nkg | F | w | 4 | Fewer every year. Leave this one where it is.
  Rose hips | branch | rod | FW | ls | 1 | What’s left when the roses are done.
  Hackberries | branch | xpg | FW | w | 1 | All pit. The birds don’t seem to mind.
  Juniper berries | branch | bia | FW | l | 1 | Blue, dusty and technically tiny cones.
  Ground cherries | bulbs | eyt | F | l | 3 | Each one comes in its own paper lantern.
  Nannyberries | branch | ixd | F | s | 3 | Said to taste like prunes. Said by whom?
  Beechnuts | bulbs | tkn | F | w | 3 | Three-sided, in a prickly husk.`
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z]+/g, "-")
const read = (set: FoodSet, text: string) =>
  text
    .trim()
    .split("\n")
    .map((row) => {
      const v = row
          .trim()
          .split("|")
          .map((s) => s.trim()),
        [name, shape, ink, of] = v,
        [a, b, c] = ink.split("").map((k) => inks[k]),
        [where, rare, line] =
          set === "plates" ? ["", v[4], v[5]] : [v[4], v[5], v[6]]
      let made: Bit[] | null = null
      return {
        id: `${set}.${slug(name)}`,
        name,
        set,
        of,
        where,
        rare: +rare,
        line,
        bits: () => (made ??= shapes[shape](a, b, c)),
      }
    })
export const dishes = read("plates", plates)
export const produce = read("market", market)
export const fruits = read("fruit", fruit)

// ----------------------------------------------------------- who makes what
// By the end of the door's id (see interiors.ts): the letters are the kitchens.
// z pizza, i Italian, s sushi and poke, c Chinese, n noodles, v Vietnamese and
// Thai, q Korean, m Mexican, p Peruvian, d Indian, g Mediterranean, b burgers,
// w chicken, u sandwiches, k steak, f farm to table, e breakfast, y bakery,
// o coffee and tea, j greens and juice, r ice cream, a sweets, t tavern,
// h cheese, x seafood, l dumplings, G groceries.
const serves: Record<string, string> = {}
const put = (letters: string, ids: string) =>
  ids.split(" ").forEach((id) => (serves[id] = letters))
put("z", "ians-pizza toppers dominos frank-and-andrea")
put("zi", "porta-bella")
put("i", "amisto osteria-papavero cento fabiolas dinotto")
put(
  "s",
  "freshfin mizuno-sushi poke-it-up sushi-express poke-plus red kuroyama",
)
put("sc", "fugu")
put("c", "a8-china qq-express chopsticks sichuan")
put("n", "nams-noodle dagu-noodle morris-ramen asian-noodle noodles noodle")
put("v", "gm-banh-mi pho-chill")
put("q", "so-gong-dong triangle")
put(
  "m",
  "los-gemelos belair-cantina jalisco senor-machetes tacos-el-pechu camp-cantina qdoba",
)
put("mo", "bandit")
put("pf", "estacion-inka mishqui a-la-brasa")
put("d", "maharani ashirwad madistan the-globe")
put("g", "naf-naf parthenon med-cafe azara olive oz-by-oz")
put("b", "mooyah mcdonalds")
put(
  "bt",
  "plaza echo-tap tipsy-cow bar-luckys luckys apex-grill nitty vintage settle-down whiskey-jacks",
)
put(
  "w",
  "buffalo-wings butterbird cluck wingstop raising-canes stadium-takeout",
)
put(
  "u",
  "cheba-hut milios subway subway-subs cousins jimmy-johns potbelly deli teddywedgers panera",
)
put("uy", "casetta")
put("kf", "delmonicos draper-brothers tornado rare")
put(
  "f",
  "graze heritage harvest letoile the-audrey adamah circ eloura lucille merchant bistro kitchen",
)
put("e", "brunch-club marigold mickies old-fashioned the-post canteen")
put("ek", "bassett")
put("y", "greenbush stellas-bakery gotham-bagels insomnia wake-n-bake")
put("ya", "cupcakes")
put(
  "o",
  "michelangelos new-here-coffee barriques bradburys colectivo wonderstate starbucks ancora indie-coffee chazen-cafe java-den gooseberry jinji-jing-cha haven cafe-social coffee cafe leopolds teamoji",
)
put("j", "juicy-organics pure-green salads just-veggiez")
put("r", "good-news babcock kilwins mochi")
put("a", "candinas candy-cloud chocolate little-sweet")
put("h", "fromagination cheese-mart sweet-home")
put("x", "tempest mad-seafood")
put("l", "pauls-pelmeni")
put(
  "",
  "budget-bicycle budget-service used-bicycles stadium-lofts majestic bookstore",
)
put("t", "city-bar lounge double-tap pauls mackeseys mondays")
put(
  "G",
  "stop-and-shop 7-eleven walgreens target nick gordon rhetas fresh-market fresh-madison dgx the-vineyard badger-liquor square-wine rileys-wines",
)
put("bkm", "one-social")
put("ez", "mac-and-cheese")
put(
  "tb",
  "rathskeller state-brats great-dane coopers-tavern shamrock the-rigby argus side-door chasers wandos kk churchkey sconnie jordans doubleu sols greenbush-bar",
)
const last = (door: string) =>
  door
    .toLowerCase()
    .replace(/\s/g, "-")
    .replace(/^(front|shop|bar|in)-/, "")
export const kitchenOf = (door: string, trade: string) =>
  serves[last(door)] ??
  { coffee: "o", sweet: "a", bar: "t", grocery: "G" }[trade] ??
  ""
const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return (h ^ (h >>> 13)) >>> 0
}
// Four things that are always there, and one that's only there today.
export function counterOf(door: string, trade: string, day: string) {
  const k = kitchenOf(door, trade).split("").filter(Boolean)
  if (!k.length) return { always: [], special: null }
  const fit = dishes.filter((d) => d.of.split(" ").some((c) => k.includes(c))),
    sort = (list: typeof dishes, salt: string) =>
      [...list].sort((a, b) => hash(a.id + salt) - hash(b.id + salt)),
    always = sort(
      fit.filter((d) => d.rare < 3),
      door,
    ).slice(0, 4),
    rest = fit.filter((d) => !always.includes(d)),
    pool = rest.filter((d) => d.rare > 2)
  return {
    always,
    special:
      sort(pool.length && hash(door + day) % 5 ? pool : rest, door + day)[0] ??
      null,
  }
}
// Where the stands are, round the Square, and what each sells. The same sums as in
// details.ts, which builds them.
const signs =
  "CURDS HONEY BREAD APPLES KALE FLOWERS CORN MAPLE JAM SQUASH BERRIES CIDER".split(
    " ",
  )
export const stands: { sign: string; at: [number, number] }[] = []
const corners: [number, number][] = [
  [0, -148],
  [148, 0],
  [0, 148],
  [-148, 0],
]
corners.forEach(([ax, az], e) => {
  const [bx, bz] = corners[(e + 1) % 4]
  for (let i = 0; i < 22; i++) {
    const t = (i + 0.5) / 22
    if (t < 0.12 || t > 0.88 || Math.abs(t - 0.5) < 0.07) continue
    const x = ax + (bx - ax) * t,
      z = az + (bz - az) * t
    stands.push({
      sign: signs[(stands.length * 5) % signs.length],
      at: [x + Math.sign(x) * 2.3, z + Math.sign(z) * 2.3],
    })
  }
})
// A stand at the farmers' market: what it's called, and what is on it now.
export const standOf = (sign: string, season: string) =>
  produce.filter((p) => p.where === sign && (!season || p.of.includes(season)))
// The bag, cup or box with a place's own name on it.
export function togo(
  name: string,
  band: number,
  ink: number,
  i: number,
): Bit[] {
  const c = band,
    letters = name.replace(/^The /, "").slice(0, 1).toUpperCase(),
    art = font[letters] ?? font["*"],
    mark = (z: number, y: number, s: number): Bit[] =>
      art.flatMap((row, j) =>
        row
          .split("")
          .flatMap((v, q): Bit[] =>
            v === "#"
              ? [
                  box(
                    (q - (row.length - 1) / 2) * s,
                    y + (art.length - 1 - j) * s,
                    z,
                    s,
                    s,
                    0.02,
                    ink,
                    0,
                    0.5,
                  ),
                ]
              : [],
          ),
      )
  return i % 3 === 0
    ? [
        box(0, 0, 0, 0.62, 0.72, 0.36, c),
        box(0, 0.72, 0, 0.62, 0.05, 0.32, dim(c, 0.85)),
        box(0, 0.76, 0, 0.62, 0.05, 0.1, dim(c, 0.9)),
        box(-0.14, 0.78, 0.04, 0.04, 0.16, 0.03, dim(ink, 0.8)),
        box(0.14, 0.78, 0.04, 0.04, 0.16, 0.03, dim(ink, 0.8)),
        box(0, 0.92, 0.04, 0.32, 0.04, 0.03, dim(ink, 0.8)),
        ...mark(0.19, 0.2, 0.07),
      ]
    : i % 3 === 1
      ? [
          box(0, 0, 0, 0.56, 0.12, 0.44, dim(c, 0.92)),
          box(0, 0.12, 0, 0.64, 0.14, 0.52, c),
          box(0, 0.26, 0, 0.7, 0.12, 0.58, c),
          box(0, 0.38, 0, 0.72, 0.05, 0.6, dim(c, 0.86)),
          box(0, 0.43, 0.06, 0.4, 0.07, 0.26, c),
          box(0, 0.4, 0.31, 0.16, 0.08, 0.03, dim(ink, 0.8)),
          ...mark(0.3, 0.06, 0.055),
        ]
      : [
          ...disc(0, 0.2, 0.3, inks.w),
          ...disc(0.3, 0.24, 0.3, inks.w),
          ...disc(0.16, 0.25, 0.28, c),
          ...disc(0.6, 0.26, 0.07, dim(c, 0.8)),
          box(0.06, 0.6, 0, 0.05, 0.4, 0.05, c),
          ...mark(0.26, 0.18, 0.05),
        ]
}
const font: Record<string, string[]> = Object.fromEntries(
  `A.#.#.#####.##.# B##.#.###.#.###. C.###..#..#...## D##.#.##.##.###. E####..##.#..### F####..##.#..#.. G.###..#.##.#.## H#.##.####.##.# I###.#..#..#.### J..#..#..##.#.#. K#.##.###.#.##.# L#..#..#..#..### M#.#####.##.##.# N##.#.##.##.##.# O.#.#.##.##.#.#. P##.#.###.#..#.. Q.#.#.##.#.#..## R##.#.###.#.##.# S.###...#...###. T###.#..#..#..#. U#.##.##.##.#### V#.##.##.##.#.#. W#.##.##.#####.# X#.##.#.#.#.##.# Y#.##.#.#..#..#. Z###..#.#.#..### 7###..#..#.#..#. 2##...#.#.#..### *#.#.#.###.#.#.#`
    .split(" ")
    .map((s) => [s[0], (s.slice(1).match(/.{3}/g) ?? []) as string[]]),
)
export const foodSets: {
  id: FoodSet
  name: string
  ink: string
  deep: string
}[] = [
  { id: "plates", name: "Over the counter", ink: "#ffb070", deep: "#5a2c1c" },
  { id: "market", name: "Farmers’ market", ink: "#a8e07a", deep: "#2c4a20" },
  { id: "fruit", name: "Growing wild", ink: "#f08ac0", deep: "#54204a" },
  { id: "togo", name: "To go", ink: "#8fd0ff", deep: "#1f3c66" },
]

// Nobody cooks all day. A place takes orders for a quarter of an hour at a time, and
// a bit over a quarter of them are at it at once. Half of the stands are out.
export const STINT = 15 * 60_000
export const serving = (door: string, now = Date.now(), share = 28) =>
  hash(door + ":" + Math.floor(now / STINT)) % 100 < share
// How many minutes until this one next opens, or until it shuts.
export const turns = (door: string, now = Date.now(), share = 28) => {
  const on = serving(door, now, share)
  let n = 1
  while (n < 60 && serving(door, now + n * STINT, share) === on) n++
  return Math.ceil(((Math.floor(now / STINT) + n) * STINT - now) / 60_000)
}
