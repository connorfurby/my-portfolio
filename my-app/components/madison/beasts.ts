import type { Bit, Limb } from "./engine"

// Every animal in town, built from a line of text. A plan says which kind of
// body it has, and a handful of letters say what is different about this one:
// k=back u=belly h=head w=wings t=tail b=bill or nose l=legs c=cap m=mask
// i=bib r=wing bar s=streaks o=spots x=crest n=collar y=cheek p=patch q=tip e=eye.
const { sin, cos, max, min, abs, round } = Math
const ink = 0x1a1433,
  white = 0xfff6ec
export type Look = Record<string, string>
// "#c53" or "c53": three digits is as fine as a painted feather needs to be.
const hue = (v: string | undefined, or: number) => {
  if (!v || !/^[0-9a-f]{3}$/.test(v)) return or
  const n = parseInt(v, 16),
    a = (n >> 8) & 15,
    b = (n >> 4) & 15,
    c = n & 15
  return (a * 17 * 65536 + b * 17 * 256 + c * 17) | 0
}
const dim = (n: number, k: number) => {
  const f = (s: number) => min(255, round(((n >> s) & 255) * k))
  return (f(16) << 16) | (f(8) << 8) | f(0)
}
const two = (make: (s: number) => Bit[]) => [-1, 1].flatMap(make)
const many = (n: number, make: (i: number) => Bit) =>
  Array.from({ length: n }, (_, i) => make(i))
const none: Limb = { at: [0, 0, 0], bits: [] }
const eye = (
  x: number,
  y: number,
  z: number,
  r: number,
  ring?: number,
): Bit[] =>
  two((s) => [
    ...(ring === undefined
      ? []
      : [[s * x, y - r * 0.35, z, 0.03, r * 1.7, r * 1.7, ring, 0.15] as Bit]),
    [s * (x + 0.012), y, z, 0.03, r, r, ink],
    [
      s * (x + 0.028),
      y + r * 0.5,
      z + r * 0.2,
      0.01,
      r * 0.4,
      r * 0.4,
      white,
      0.6,
    ],
  ])

// ------------------------------------------------------------------- birds
// Leg, width, height, length, neck, head, bill, tail, span, and the bill.
type Frame = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
]
const frames: Record<string, Frame> = {
  song: [0.24, 0.44, 0.44, 0.74, 0, 0.42, 0.16, 0.42, 0.55, "thin"],
  finch: [0.22, 0.46, 0.46, 0.7, 0, 0.44, 0.17, 0.38, 0.5, "cone"],
  thrush: [0.3, 0.44, 0.46, 0.86, 0, 0.42, 0.2, 0.46, 0.65, "thin"],
  crow: [0.34, 0.52, 0.54, 1.1, 0.02, 0.48, 0.34, 0.6, 0.95, "heavy"],
  dove: [0.2, 0.5, 0.5, 0.95, 0.06, 0.34, 0.14, 0.7, 0.75, "thin"],
  wood: [0.16, 0.42, 0.46, 0.9, 0.04, 0.42, 0.34, 0.5, 0.7, "chisel"],
  duck: [0.2, 0.66, 0.52, 1.16, 0.16, 0.44, 0.3, 0.26, 0.75, "flat"],
  goose: [0.42, 0.72, 0.62, 1.3, 0.72, 0.38, 0.28, 0.3, 1.1, "flat"],
  swan: [0.38, 0.84, 0.72, 1.6, 1.1, 0.42, 0.36, 0.3, 1.4, "flat"],
  diver: [0.12, 0.62, 0.44, 1.3, 0.3, 0.4, 0.38, 0.14, 0.7, "dagger"],
  heron: [1.1, 0.44, 0.5, 1.05, 0.95, 0.32, 0.66, 0.26, 1.2, "dagger"],
  crane: [1.2, 0.52, 0.58, 1.15, 1.05, 0.32, 0.5, 0.36, 1.3, "dagger"],
  shore: [0.5, 0.34, 0.36, 0.72, 0.14, 0.32, 0.4, 0.26, 0.6, "needle"],
  snipe: [0.26, 0.46, 0.44, 0.8, 0.04, 0.38, 0.62, 0.2, 0.55, "needle"],
  rail: [0.36, 0.36, 0.46, 0.76, 0.08, 0.34, 0.24, 0.18, 0.45, "thin"],
  gull: [0.3, 0.46, 0.46, 1.1, 0.06, 0.42, 0.32, 0.4, 1.15, "heavy"],
  tern: [0.18, 0.36, 0.36, 0.95, 0.04, 0.36, 0.34, 0.56, 1.05, "dagger"],
  hawk: [0.34, 0.56, 0.7, 0.86, 0.02, 0.48, 0.2, 0.5, 1.15, "hook"],
  owl: [0.2, 0.62, 0.84, 0.62, 0, 0.66, 0.14, 0.3, 1.05, "owl"],
  fowl: [0.5, 0.7, 0.72, 1.1, 0.34, 0.34, 0.18, 0.8, 0.7, "cone"],
  swallow: [0.12, 0.32, 0.32, 0.72, 0, 0.34, 0.09, 0.5, 0.95, "thin"],
  hum: [0.08, 0.24, 0.28, 0.46, 0, 0.27, 0.42, 0.24, 0.4, "needle"],
  king: [0.14, 0.44, 0.48, 0.7, 0, 0.54, 0.48, 0.3, 0.6, "dagger"],
  pelican: [0.3, 0.84, 0.72, 1.4, 0.72, 0.4, 0.95, 0.3, 1.6, "pouch"],
}
function bird(kind: string, v: Look, out: boolean): Limb[] {
  const [L, bw, bh, bd, neck, hw, bl, tl0, span, beak] = frames[kind],
    back = hue(v.k, 0x8a7a6a),
    belly = hue(v.u, 0xf4e8d8),
    head = hue(v.h, back),
    wing = hue(v.w, dim(back, 0.86)),
    tail = hue(v.t, wing),
    bill = hue(v.b, 0x3a3040),
    leg = hue(v.l, 0x4a3a40),
    tl = tl0 * (v.T ? Number(v.T) : 1),
    y = L,
    front = bd / 2,
    tall = kind === "owl" || kind === "hawk",
    hy = y + bh * (tall ? 0.86 : 0.6) + neck,
    hz = tall ? 0.06 : front + (neck > 0.5 ? 0.02 : -0.04),
    top = hy + hw * 0.94
  const body: Bit[] = [
    [0, y, 0, bw, bh, bd, back],
    [0, y - 0.03, bd * 0.06, bw * 0.9, bh * 0.4, bd * 0.86, belly],
    [0, y + bh * 0.06, front - 0.01, bw * 0.84, bh * 0.78, 0.08, belly],
    [0, y + bh * 0.55, -front - tl / 2 + 0.08, bw * 0.5, 0.09, tl, tail],
  ]
  // Forked, fanned, or tipped with something bright.
  if (v.F)
    body.push(
      ...two((s): Bit[] => [
        [
          s * bw * 0.24,
          y + bh * 0.55,
          -front - tl - 0.06,
          bw * 0.16,
          0.07,
          tl * 0.8,
          tail,
        ],
      ]),
    )
  if (v.q)
    body.push([
      0,
      y + bh * 0.54,
      -front - tl + 0.12,
      bw * 0.54,
      0.11,
      0.13,
      hue(v.q, white),
    ])
  if (v.P)
    body.push([
      0,
      y + bh * 0.62,
      -front + 0.02,
      bw * 0.8,
      bh * 0.36,
      0.2,
      hue(v.P, white),
    ])
  if (v.n && neck < 0.3)
    body.push([
      0,
      y + bh * 0.44,
      front - 0.02,
      bw * 0.94,
      bh * 0.16,
      0.14,
      hue(v.n, ink),
    ])
  if (v.s)
    body.push(
      ...many(7, (i): Bit => [
        ((i % 3) - 1) * bw * 0.26 + (i > 2 ? 0.03 : 0),
        y + bh * (0.12 + (i % 4) * 0.17),
        front + 0.035,
        0.05,
        0.11,
        0.02,
        hue(v.s, 0x5a4038),
      ]),
      ...two((s): Bit[] => [
        [
          s * (bw / 2 - 0.01),
          y + 0.04,
          0.12,
          0.04,
          0.1,
          bd * 0.4,
          hue(v.s, 0x5a4038),
        ],
      ]),
    )
  if (v.o)
    body.push(
      ...many(6, (i): Bit => [
        ((i % 3) - 1) * bw * 0.27,
        y + bh * (i > 2 ? 0.5 : 0.2),
        front + 0.035,
        0.08,
        0.08,
        0.02,
        hue(v.o, 0x5a4038),
      ]),
    )
  if (v.O)
    body.push([0, y + bh * 0.2, front + 0.04, 0.16, 0.16, 0.02, hue(v.O, ink)])
  // A long tail that stands up, or a fan of it.
  if (v.V)
    body.push(
      ...many(9, (i): Bit => {
        const a = (i / 8 - 0.5) * 2.4
        return [
          sin(a) * 0.62,
          y + bh * 0.5 + cos(a) * 0.5,
          -front - 0.02 - (i % 2) * 0.03,
          0.26,
          0.62,
          0.07,
          i % 2 ? tail : dim(tail, 0.76),
        ]
      }),
      ...many(9, (i): Bit => {
        const a = (i / 8 - 0.5) * 2.4
        return [
          sin(a) * 0.8,
          y + bh * 0.5 + cos(a) * 0.98,
          -front - 0.04,
          0.26,
          0.1,
          0.06,
          hue(v.V, white),
        ]
      }),
    )
  const face: Bit[] = []
  if (neck > 0.1) {
    const nk = hue(v.N, head)
    face.push(
      neck > 0.5
        ? [0, y + bh * 0.5, hz - 0.02, 0.2, neck + 0.16, 0.22, nk]
        : [0, y + bh * 0.4, hz - 0.03, hw * 0.7, neck + 0.24, hw * 0.7, nk],
    )
    if (v.n)
      face.push([
        0,
        y + bh * 0.62,
        hz - 0.02,
        neck > 0.5 ? 0.25 : hw * 0.78,
        0.1,
        neck > 0.5 ? 0.27 : hw * 0.78,
        hue(v.n, white),
      ])
  }
  face.push([0, hy, hz, hw, hw * 0.94, hw * 1.02, head])
  if (v.c)
    face.push([
      0,
      hy + hw * 0.66,
      hz - 0.01,
      hw * 1.05,
      hw * 0.34,
      hw * 1.05,
      hue(v.c, ink),
    ])
  if (v.C)
    face.push([
      0,
      hy + hw * 0.72,
      hz + 0.02,
      hw * 0.34,
      hw * 0.27,
      hw * 1.08,
      hue(v.C, white),
    ])
  if (v.y)
    face.push(
      ...two((s): Bit[] => [
        [
          s * hw * 0.49,
          hy + hw * 0.12,
          hz + hw * 0.08,
          0.05,
          hw * 0.44,
          hw * 0.52,
          hue(v.y, white),
        ],
      ]),
    )
  if (v.m)
    face.push([
      0,
      hy + hw * 0.42,
      hz + hw * 0.08,
      hw * 1.05,
      hw * 0.24,
      hw * 0.94,
      hue(v.m, ink),
    ])
  if (v.i)
    face.push([
      0,
      hy - 0.03,
      hz + hw * 0.36,
      hw * 0.74,
      hw * 0.4,
      hw * 0.4,
      hue(v.i, ink),
    ])
  if (beak === "owl") {
    const disc = hue(v.y, 0xe8d8c0)
    face.push(
      [0, hy + hw * 0.1, hz + hw * 0.5, hw * 0.94, hw * 0.7, 0.05, disc],
      [0, hy + hw * 0.24, hz + hw * 0.56, 0.1, 0.18, 0.1, bill],
      ...two((s): Bit[] => [
        [
          s * hw * 0.23,
          hy + hw * 0.36,
          hz + hw * 0.54,
          0.2,
          0.2,
          0.04,
          hue(v.e, 0xffc53a),
          0.35,
        ],
        [s * hw * 0.23, hy + hw * 0.42, hz + hw * 0.58, 0.11, 0.12, 0.03, ink],
        [
          s * hw * 0.23 + 0.03,
          hy + hw * 0.54,
          hz + hw * 0.6,
          0.04,
          0.04,
          0.02,
          white,
          0.7,
        ],
      ]),
    )
    if (v.x)
      face.push(
        ...two((s): Bit[] => [
          [
            s * hw * 0.36,
            top - 0.02,
            hz + 0.06,
            0.13,
            0.24,
            0.12,
            hue(v.x, head),
          ],
        ]),
      )
  } else {
    face.push(
      ...eye(
        hw * 0.5 + (v.m || v.c ? 0.02 : 0),
        hy + hw * 0.46,
        hz + hw * 0.24,
        max(0.06, hw * 0.16),
        v.e ? hue(v.e, white) : undefined,
      ),
    )
    if (v.x)
      face.push(
        [
          0,
          top - 0.02,
          hz - 0.03,
          hw * 0.4,
          hw * 0.3,
          hw * 0.7,
          hue(v.x, head),
        ],
        [
          0,
          top + hw * 0.2,
          hz - hw * 0.28,
          hw * 0.3,
          hw * 0.24,
          hw * 0.4,
          hue(v.x, head),
        ],
      )
    const bz = hz + hw * 0.5,
      by = hy + hw * 0.24,
      tip = v.Q ? hue(v.Q, ink) : bill
    if (beak === "cone")
      face.push(
        [0, by - 0.02, bz + bl * 0.25, 0.2, 0.18, bl * 0.6, bill],
        [0, by + 0.02, bz + bl * 0.7, 0.11, 0.1, bl * 0.5, tip],
      )
    else if (beak === "flat")
      face.push(
        [0, by - 0.03, bz + bl * 0.4, 0.24, 0.12, bl, bill],
        [0, by + 0.05, bz + bl * 0.14, 0.18, 0.12, bl * 0.4, bill],
        [0, by - 0.03, bz + bl * 0.92, 0.26, 0.09, bl * 0.24, tip],
      )
    else if (beak === "hook")
      face.push(
        [0, by, bz + 0.05, 0.2, 0.18, 0.16, bill],
        [0, by - 0.09, bz + 0.13, 0.12, 0.2, 0.08, tip === bill ? ink : tip],
      )
    else if (beak === "pouch")
      face.push(
        [0, by + 0.03, bz + bl * 0.46, 0.22, 0.1, bl, bill],
        [0, by - 0.2, bz + bl * 0.34, 0.2, 0.26, bl * 0.72, hue(v.i, 0xffa860)],
      )
    else {
      const w =
        { thin: 0.09, needle: 0.06, dagger: 0.13, heavy: 0.17, chisel: 0.1 }[
          beak
        ] ?? 0.1
      face.push(
        [0, by, bz + bl * 0.3, w, w, bl * 0.7, bill],
        [
          0,
          by + w * 0.12 - (v.D ? 0.05 : 0),
          bz + bl * 0.76,
          w * 0.7,
          w * 0.7,
          bl * 0.5,
          tip,
        ],
      )
    }
    // Something red under the chin, or a plume behind.
    if (v.W)
      face.push([0, hy - 0.16, bz + 0.03, 0.1, 0.24, 0.08, hue(v.W, 0xc5203a)])
    if (v.Z)
      face.push([
        0,
        hy + hw * 0.6,
        hz - hw * 0.8,
        0.08,
        0.06,
        0.5,
        hue(v.Z, ink),
      ])
  }
  const wingAt = (s: number): Limb => {
    const x = (bw / 2) * s,
      wy = y + bh * 0.82,
      bar = v.r ? hue(v.r, white) : null,
      patch = v.p ? hue(v.p, white) : null,
      far = hue(v.K, dim(wing, 0.72))
    if (!out)
      return {
        at: [x, wy, 0.1],
        bits: [
          [x + s * 0.03, y + bh * 0.2, -0.04, 0.08, bh * 0.66, bd * 0.76, wing],
          [
            x + s * 0.02,
            y + bh * 0.36,
            -bd * 0.48,
            0.07,
            bh * 0.38,
            bd * 0.3,
            far,
          ],
          ...(bar === null
            ? []
            : ([
                [x + s * 0.06, y + bh * 0.46, 0.02, 0.05, bh * 0.36, 0.06, bar],
                ...(v.r1
                  ? []
                  : [
                      [
                        x + s * 0.06,
                        y + bh * 0.4,
                        -0.16,
                        0.05,
                        bh * 0.36,
                        0.06,
                        bar,
                      ],
                    ]),
              ] as Bit[])),
          ...(patch === null
            ? []
            : ([
                [
                  x + s * 0.065,
                  y + bh * 0.58,
                  bd * 0.14,
                  0.05,
                  bh * 0.26,
                  bd * 0.28,
                  patch,
                  v.p1 ? 0.2 : 0,
                ],
              ] as Bit[])),
        ],
      }
    return {
      at: [x, wy, 0.1],
      bits: [
        [
          x + s * span * 0.32,
          wy - 0.05,
          0.02,
          span * 0.66,
          0.08,
          bd * 0.52,
          wing,
        ],
        [
          x + s * span * 0.86,
          wy - 0.04,
          -0.04,
          span * 0.46,
          0.07,
          bd * 0.4,
          wing,
        ],
        [
          x + s * span * 1.18,
          wy - 0.03,
          -0.1,
          span * 0.26,
          0.06,
          bd * 0.26,
          far,
        ],
        [
          x + s * span * 0.5,
          wy - 0.045,
          -bd * 0.3,
          span * 1.0,
          0.05,
          bd * 0.18,
          far,
        ],
        ...(bar === null
          ? []
          : ([
              [
                x + s * span * 0.5,
                wy + 0.02,
                -bd * 0.14,
                span * 0.8,
                0.04,
                0.07,
                bar,
              ],
            ] as Bit[])),
        ...(patch === null
          ? []
          : ([
              [
                x + s * span * 0.24,
                wy + 0.02,
                bd * 0.16,
                span * 0.3,
                0.04,
                bd * 0.2,
                patch,
              ],
            ] as Bit[])),
      ],
    }
  }
  const legAt = (s: number): Limb => {
    const x = s * bw * 0.24
    return {
      at: [x, y + 0.06, 0],
      bits: out
        ? L > 0.6
          ? [[x, y + 0.02, -front - L * 0.4, 0.07, 0.07, L * 0.8, leg]]
          : []
        : [
            [x, 0.02, 0, 0.07, y + 0.04, 0.07, leg],
            [x, 0, 0.06, beak === "flat" ? 0.18 : 0.13, 0.05, 0.2, leg],
          ],
    }
  }
  return [
    { at: [0, y + bh / 2, 0], bits: body },
    { at: [0, y + bh * 0.6, hz - 0.06], bits: face },
    wingAt(-1),
    wingAt(1),
    legAt(-1),
    legAt(1),
  ]
}

// ---------------------------------------------------------------- four legs
// Leg, width, height, length, neck, head w h d, snout, and ears and tail.
type Build = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
]
const builds: Record<string, Build> = {
  squirrel: [
    0.2,
    0.4,
    0.42,
    0.7,
    0.14,
    0.38,
    0.34,
    0.38,
    0.1,
    "round",
    "plume",
  ],
  chip: [0.14, 0.36, 0.34, 0.62, 0.1, 0.34, 0.3, 0.36, 0.12, "round", "thin"],
  mouse: [0.1, 0.36, 0.32, 0.56, 0.02, 0.32, 0.28, 0.32, 0.14, "big", "string"],
  mole: [0.06, 0.46, 0.36, 0.74, -0.06, 0.32, 0.26, 0.24, 0.16, "none", "stub"],
  hare: [0.24, 0.42, 0.46, 0.76, 0.2, 0.38, 0.36, 0.4, 0.08, "long", "puff"],
  hog: [0.2, 0.6, 0.5, 1.0, 0.06, 0.44, 0.38, 0.44, 0.14, "round", "thin"],
  beaver: [0.16, 0.68, 0.56, 1.1, 0, 0.48, 0.42, 0.46, 0.14, "round", "paddle"],
  coon: [0.28, 0.52, 0.5, 0.9, 0.12, 0.46, 0.38, 0.38, 0.18, "point", "rings"],
  skunk: [0.2, 0.44, 0.42, 0.84, 0.02, 0.34, 0.3, 0.36, 0.14, "round", "plume"],
  fox: [0.46, 0.4, 0.4, 0.98, 0.24, 0.44, 0.38, 0.38, 0.3, "point", "brush"],
  wolf: [0.66, 0.5, 0.54, 1.3, 0.26, 0.5, 0.44, 0.46, 0.34, "point", "brush"],
  weasel: [0.14, 0.26, 0.28, 1.06, 0.1, 0.28, 0.24, 0.32, 0.1, "round", "thin"],
  otter: [0.2, 0.44, 0.42, 1.24, 0.12, 0.4, 0.32, 0.4, 0.12, "round", "rudder"],
  badger: [
    0.18,
    0.74,
    0.46,
    1.16,
    -0.02,
    0.44,
    0.36,
    0.5,
    0.2,
    "round",
    "stub",
  ],
  cat: [0.44, 0.44, 0.46, 0.98, 0.24, 0.46, 0.42, 0.38, 0.08, "tuft", "bob"],
  bear: [0.5, 0.9, 0.86, 1.56, 0.1, 0.62, 0.56, 0.54, 0.26, "round", "stub"],
  deer: [0.94, 0.48, 0.56, 1.24, 0.56, 0.36, 0.38, 0.46, 0.24, "wide", "flag"],
  moose: [1.2, 0.72, 0.86, 1.7, 0.3, 0.44, 0.5, 0.66, 0.4, "wide", "stub"],
  cow: [0.66, 0.76, 0.76, 1.5, 0.16, 0.5, 0.48, 0.52, 0.2, "wide", "string"],
  lion: [0.6, 0.62, 0.62, 1.5, 0.2, 0.58, 0.52, 0.46, 0.22, "round", "string"],
  giraffe: [1.9, 0.62, 0.84, 1.5, 2.1, 0.36, 0.38, 0.5, 0.26, "wide", "string"],
  vark: [0.4, 0.52, 0.56, 1.16, 0, 0.3, 0.3, 0.42, 0.44, "long", "thin"],
  goat: [0.46, 0.5, 0.5, 0.94, 0.26, 0.36, 0.38, 0.4, 0.2, "wide", "flag"],
  tusk: [1.1, 1.2, 1.3, 1.9, 0.2, 0.9, 0.96, 0.8, 0, "flap", "string"],
}
function beast(kind: string, v: Look): Limb[] {
  const [L, bw, bh, bd, neck, hw, hh, hd, sn, ears, tail] = builds[kind],
    fur = hue(v.k, 0x8a7a6a),
    belly = hue(v.u, dim(fur, 1.3)),
    head = hue(v.h, fur),
    legs = hue(v.l, dim(fur, 0.7)),
    tl = hue(v.t, fur),
    nose = hue(v.b, ink),
    muzzle = hue(v.i, belly),
    y = L,
    hy = y + bh * 0.42 + neck,
    hz = bd / 2 + hd * 0.32,
    back = -bd / 2
  const body: Bit[] = [
    [0, y, 0, bw, bh, bd, fur],
    [0, y - 0.03, 0.02, bw * 0.84, bh * 0.36, bd * 0.86, belly],
    [0, y + bh, -0.04, bw * 0.7, 0.05, bd * 0.7, dim(fur, 0.9)],
  ]
  if (neck > 0.2)
    body.push([
      0,
      y + bh * 0.4,
      bd / 2 - 0.02,
      bw * 0.56,
      neck + bh * 0.3,
      0.3,
      fur,
    ])
  if (v.H)
    body.push([
      0,
      y + bh,
      bd * 0.2,
      bw * 0.8,
      bh * 0.24,
      bd * 0.44,
      hue(v.H, fur),
    ])
  // Lines down the back.
  if (v.s)
    body.push(
      ...(v.S ? [0] : [-1, 0, 1]).map((s): Bit => [
        s * bw * 0.27,
        y + bh + 0.02,
        -0.02,
        v.S ? bw * 0.34 : 0.07,
        0.05,
        bd * 1.0,
        hue(v.s, ink),
      ]),
      ...two((s): Bit[] => [
        [
          s * (bw / 2 + 0.005),
          y + bh * 0.66,
          0,
          0.03,
          v.S ? 0.12 : 0.06,
          bd * 0.9,
          hue(v.s, ink),
        ],
      ]),
    )
  if (v.o)
    body.push(
      ...many(10, (i): Bit => [
        (i % 2 ? 1 : -1) * (bw / 2 + 0.005),
        y + bh * (0.36 + ((i * 0.37) % 0.5)),
        back + 0.14 + (i / 10) * (bd - 0.2),
        0.03,
        0.09,
        0.1,
        hue(v.o, white),
      ]),
      ...many(5, (i): Bit => [
        ((i % 3) - 1) * bw * 0.22,
        y + bh + 0.04,
        back + 0.2 + i * bd * 0.18,
        0.1,
        0.03,
        0.1,
        hue(v.o, white),
      ]),
    )
  // Quills, spines, or whatever is standing up along the back.
  if (v.x)
    body.push(
      ...many(26, (i): Bit => [
        (((i * 0.618) % 1) - 0.5) * bw * 1.04,
        y + bh * 0.86,
        back + ((i * 0.37) % 1) * bd * 0.92,
        0.05,
        0.2 + ((i * 0.71) % 1) * 0.24,
        0.05,
        i % 3 ? hue(v.x, white) : dim(hue(v.x, white), 0.6),
      ]),
    )
  if (tail === "plume")
    body.push(
      [0, y + bh * 0.5, back - 0.1, bw * 0.6, bh * 1.2, 0.22, tl],
      [0, y + bh * 1.5, back - 0.2, bw * 0.74, bh * 0.9, 0.26, tl],
      [
        0,
        y + bh * 2.2,
        back - 0.06,
        bw * 0.56,
        bh * 0.4,
        0.26,
        hue(v.q, dim(tl, 1.2)),
      ],
    )
  if (tail === "brush")
    body.push(
      [0, y + bh * 0.28, back - 0.2, bw * 0.5, bh * 0.56, 0.46, tl],
      [0, y + bh * 0.2, back - 0.56, bw * 0.56, bh * 0.6, 0.38, tl],
      [
        0,
        y + bh * 0.24,
        back - 0.82,
        bw * 0.4,
        bh * 0.44,
        0.22,
        hue(v.q, white),
      ],
    )
  if (tail === "rings")
    body.push(
      ...many(6, (i): Bit => [
        0,
        y + bh * 0.4 + i * 0.02,
        back - 0.08 - i * 0.15,
        0.28,
        0.28,
        0.16,
        i % 2 ? hue(v.q, 0x2a2440) : tl,
      ]),
    )
  if (tail === "thin" || tail === "string")
    body.push(
      ...many(4, (i): Bit => [
        sin(i) * 0.05,
        y + bh * 0.3 - (tail === "string" ? i * 0.03 : -i * 0.03),
        back - 0.08 - i * 0.18,
        (tail === "thin" ? 0.15 : 0.08) - i * 0.012,
        (tail === "thin" ? 0.15 : 0.08) - i * 0.012,
        0.2,
        i === 3 ? hue(v.q, tl) : tl,
      ]),
    )
  if (tail === "stub" || tail === "bob")
    body.push([0, y + bh * 0.55, back - 0.09, 0.17, 0.17, 0.2, hue(v.q, tl)])
  if (tail === "puff")
    body.push([0, y + bh * 0.44, back - 0.08, 0.26, 0.26, 0.2, hue(v.q, white)])
  if (tail === "paddle")
    body.push(
      [0, y - 0.02, back - 0.34, 0.5, 0.09, 0.7, hue(v.t, 0x3a3040)],
      ...many(4, (i): Bit => [
        0,
        y + 0.06,
        back - 0.12 - i * 0.16,
        0.44,
        0.03,
        0.04,
        0x5a5060,
      ]),
    )
  if (tail === "rudder")
    body.push(
      [0, y + 0.08, back - 0.24, 0.28, 0.22, 0.5, tl],
      [0, y + 0.08, back - 0.64, 0.16, 0.14, 0.4, tl],
    )
  if (tail === "flag")
    body.push(
      [0, y + bh * 0.5, back - 0.07, 0.24, 0.34, 0.14, tl],
      [0, y + bh * 0.42, back - 0.14, 0.2, 0.36, 0.06, hue(v.q, white)],
    )
  const face: Bit[] = [[0, hy, hz, hw, hh, hd, head]]
  if (sn)
    face.push(
      [
        0,
        hy + 0.02,
        hz + hd / 2 + sn / 2 - 0.02,
        hw * 0.52,
        hh * 0.44,
        sn,
        muzzle,
      ],
      [0, hy + hh * 0.36, hz + hd / 2 + sn - 0.02, hw * 0.26, 0.09, 0.07, nose],
    )
  else face.push([0, hy + hh * 0.3, hz + hd / 2 + 0.02, 0.1, 0.08, 0.05, nose])
  if (v.y)
    face.push([
      0,
      hy + 0.02,
      hz + 0.02,
      hw * 1.04,
      hh * 0.4,
      hd * 1.02,
      hue(v.y, white),
    ])
  if (v.m)
    face.push([
      0,
      hy + hh * 0.42,
      hz + 0.02,
      hw * 1.05,
      hh * 0.27,
      hd * 1.02,
      hue(v.m, ink),
    ])
  // A mane, all the way round.
  if (v.M)
    face.push(
      [0, hy - 0.16, hz - 0.12, hw * 1.7, hh * 1.7, hd * 0.6, hue(v.M, fur)],
      [
        0,
        hy - 0.26,
        hz - 0.3,
        hw * 1.4,
        hh * 1.5,
        hd * 0.6,
        dim(hue(v.M, fur), 0.8),
      ],
    )
  // Stripes down the face: a badger's, a skunk's, a chipmunk's.
  if (v.c)
    face.push([
      0,
      hy + hh - 0.03,
      hz + 0.04,
      hw * 0.24,
      0.07,
      hd * 1.06,
      hue(v.c, white),
    ])
  if (v.C)
    face.push(
      ...two((s): Bit[] => [
        [
          s * hw * 0.38,
          hy + hh * 0.28,
          hz + 0.05,
          hw * 0.24,
          hh * 0.76,
          hd * 1.02,
          hue(v.C, ink),
        ],
      ]),
    )
  face.push(
    ...two((s): Bit[] => [
      [
        s * hw * 0.27,
        hy + hh * 0.52,
        hz + hd / 2 + 0.012,
        0.08,
        0.1,
        0.03,
        ink,
      ],
      [
        s * hw * 0.27 + 0.02,
        hy + hh * 0.62,
        hz + hd / 2 + 0.03,
        0.03,
        0.03,
        0.01,
        hue(v.e, white),
        0.6,
      ],
    ]),
  )
  const top = hy + hh
  if (ears === "round" || ears === "big") {
    const r = ears === "big" ? 0.24 : 0.14
    face.push(
      ...two((s): Bit[] => [
        [
          s * hw * 0.36,
          top - 0.04,
          hz - 0.03,
          r,
          r,
          0.08,
          hue(v.a, dim(head, 0.8)),
        ],
      ]),
    )
  }
  if (ears === "point" || ears === "tuft")
    face.push(
      ...two((s): Bit[] => [
        [s * hw * 0.34, top - 0.03, hz - 0.04, 0.16, 0.18, 0.1, head],
        [
          s * hw * 0.34,
          top + 0.14,
          hz - 0.04,
          0.09,
          0.09,
          0.08,
          hue(v.a, head),
        ],
        ...(ears === "tuft"
          ? ([
              [s * hw * 0.34, top + 0.22, hz - 0.04, 0.04, 0.12, 0.04, ink],
            ] as Bit[])
          : []),
      ]),
    )
  if (ears === "long")
    face.push(
      ...two((s): Bit[] => [
        [s * hw * 0.24, top - 0.03, hz - 0.08, 0.13, 0.5, 0.09, hue(v.a, head)],
        [s * hw * 0.24, top + 0.03, hz - 0.03, 0.06, 0.36, 0.02, 0xffb0a8],
      ]),
    )
  if (ears === "wide")
    face.push(
      ...two((s): Bit[] => [
        [
          s * (hw * 0.5 + 0.12),
          top - 0.14,
          hz - 0.08,
          0.28,
          0.14,
          0.09,
          hue(v.a, head),
        ],
      ]),
    )
  if (ears === "flap")
    face.push(
      ...two((s): Bit[] => [
        [
          s * (hw * 0.5 + 0.04),
          hy + 0.1,
          hz - 0.16,
          0.08,
          0.6,
          0.44,
          dim(head, 0.86),
        ],
        [s * hw * 0.3, hy - 0.16, hz + hd * 0.5 + 0.3, 0.14, 0.14, 0.7, white],
        [
          s * hw * 0.34,
          hy - 0.06,
          hz + hd * 0.5 + 0.7,
          0.12,
          0.34,
          0.14,
          white,
        ],
      ]),
      [0, hy - 0.3, hz + hd * 0.5 + 0.12, 0.28, 0.9, 0.24, head],
      [0, hy - 0.72, hz + hd * 0.5 + 0.2, 0.22, 0.5, 0.22, dim(head, 0.9)],
      [0, hy + hh - 0.02, hz - 0.1, hw * 0.7, 0.24, hd * 0.7, dim(head, 0.8)],
    )
  // Antlers, or horns.
  if (v.A) {
    const c = hue(v.A, 0xd8b48a),
      palm = kind === "moose"
    face.push(
      ...two((s): Bit[] =>
        palm
          ? [
              [s * 0.3, top, hz - 0.08, 0.3, 0.1, 0.1, c],
              [s * 0.66, top + 0.04, hz - 0.08, 0.5, 0.46, 0.1, c],
              [s * 0.86, top + 0.48, hz - 0.08, 0.1, 0.16, 0.08, c],
              [s * 0.66, top + 0.48, hz - 0.08, 0.1, 0.2, 0.08, c],
              [s * 0.5, top + 0.48, hz - 0.08, 0.1, 0.14, 0.08, c],
            ]
          : [
              [s * 0.12, top, hz - 0.06, 0.07, 0.26, 0.07, c],
              [s * 0.24, top + 0.22, hz - 0.1, 0.26, 0.07, 0.07, c],
              [s * 0.34, top + 0.24, hz - 0.1, 0.07, 0.34, 0.07, c],
              [s * 0.22, top + 0.26, hz - 0.06, 0.06, 0.24, 0.06, c],
              [s * 0.42, top + 0.48, hz + 0.02, 0.06, 0.06, 0.2, c],
            ],
      ),
    )
  }
  const paw = (x: number, z: number): Limb => ({
      at: [x, y + 0.06, z],
      bits: [
        [x, 0.04, z, max(0.1, bw * 0.24), y + 0.04, max(0.1, bw * 0.24), legs],
        [
          x,
          0,
          z + 0.03,
          max(0.12, bw * 0.27),
          0.08,
          max(0.15, bw * 0.32),
          hue(v.f, dim(legs, 0.7)),
        ],
      ],
    }),
    px = bw * 0.34,
    pz = bd * 0.36
  return [
    { at: [0, y + bh / 2, 0], bits: body },
    { at: [0, hy + hh * 0.2, bd / 2 - 0.04], bits: face },
    paw(-px, pz),
    paw(px, pz),
    paw(-px, -pz),
    paw(px, -pz),
  ]
}

// ------------------------------------------------------------------- wings
// Butterflies, moths and bats: k is the wing, u the body, r the edge, o spots.
function wing(kind: string, v: Look): Limb[] {
  const c = hue(v.k, 0xffa03a),
    edge = hue(v.r, dim(c, 0.4)),
    hind = hue(v.w, c),
    body = hue(v.u, ink),
    dot = v.o ? hue(v.o, white) : null,
    bat = kind === "bat",
    moth = kind === "moth",
    y = 0.3
  const side = (s: number): Limb => {
    const at = (
      x: number,
      z: number,
      w: number,
      d: number,
      ink_: number,
      up = 0,
      glow = 0,
    ): Bit => [s * x, y + up, z, w, 0.045, d, ink_, glow]
    if (bat)
      return {
        at: [s * 0.1, y, 0],
        bits: [
          at(0.42, 0.02, 0.62, 0.46, c),
          at(0.9, -0.02, 0.4, 0.36, c),
          at(1.2, -0.02, 0.24, 0.2, c),
          at(0.62, 0.26, 1.1, 0.07, edge, 0.02),
          at(0.5, -0.24, 0.06, 0.2, edge, 0.02),
          at(0.86, -0.2, 0.06, 0.2, edge, 0.02),
        ],
      }
    return {
      at: [s * 0.05, y, 0],
      bits: [
        // The front wing, in steps, and then the back one.
        at(0.28, 0.16, 0.5, 0.42, c),
        at(0.6, 0.26, 0.34, 0.42, c),
        at(0.8, 0.36, 0.2, 0.26, edge, 0.005),
        at(0.56, 0.5, 0.56, 0.07, edge, 0.01),
        at(0.24, -0.24, 0.42, 0.4, hind),
        at(0.44, -0.34, 0.24, 0.3, hind),
        at(0.34, -0.5, 0.42, 0.08, hue(v.R, edge), 0.01),
        at(0.58, -0.32, 0.07, 0.3, hue(v.R, edge), 0.01),
        ...(v.t
          ? [
              at(0.3, -0.72, 0.1, 0.42, hue(v.t, hind)),
              at(0.34, -0.92, 0.12, 0.1, hue(v.q, edge)),
            ]
          : []),
        ...(v.s
          ? [
              at(0.26, 0.18, 0.06, 0.4, hue(v.s, ink), 0.02),
              at(0.44, 0.2, 0.06, 0.42, hue(v.s, ink), 0.02),
              at(0.6, 0.26, 0.05, 0.4, hue(v.s, ink), 0.02),
              at(0.22, -0.24, 0.05, 0.36, hue(v.s, ink), 0.02),
            ]
          : []),
        ...(v.n
          ? [
              at(0.56, 0.24, 0.12, 0.44, hue(v.n, white), 0.02),
              at(0.36, -0.36, 0.44, 0.1, hue(v.n, white), 0.02),
            ]
          : []),
        ...(dot === null
          ? []
          : [
              at(0.82, 0.44, 0.07, 0.07, dot, 0.03, 0.2),
              at(0.82, 0.3, 0.07, 0.07, dot, 0.03, 0.2),
              at(0.66, 0.5, 0.07, 0.05, dot, 0.03, 0.2),
              at(0.44, -0.5, 0.07, 0.05, dot, 0.03, 0.2),
              at(0.26, -0.5, 0.07, 0.05, dot, 0.03, 0.2),
            ]),
        // An eye, to be looked back at with.
        ...(v.e
          ? [
              at(0.4, -0.26, 0.24, 0.24, hue(v.E, ink), 0.02),
              at(0.4, -0.26, 0.15, 0.15, hue(v.e, 0x4a90e2), 0.04, 0.3),
              at(0.41, -0.25, 0.05, 0.05, white, 0.06, 0.4),
              ...(v.e1
                ? []
                : [
                    at(0.56, 0.24, 0.16, 0.16, hue(v.E, ink), 0.02),
                    at(0.56, 0.24, 0.09, 0.09, hue(v.e, 0x4a90e2), 0.04, 0.3),
                  ]),
            ]
          : []),
      ],
    }
  }
  const b: Bit[] = bat
    ? [
        [0, y - 0.12, 0, 0.26, 0.24, 0.5, body],
        [0, y - 0.1, 0.32, 0.26, 0.24, 0.22, body],
        ...two((s): Bit[] => [
          [s * 0.09, y + 0.12, 0.32, 0.1, 0.17, 0.05, dim(body, 0.8)],
          [s * 0.07, y + 0.02, 0.435, 0.04, 0.05, 0.02, 0xffe07a, 0.6],
        ]),
      ]
    : [
        [0, y - 0.06, 0.12, moth ? 0.2 : 0.11, moth ? 0.19 : 0.12, 0.3, body],
        [
          0,
          y - 0.05,
          -0.2,
          moth ? 0.17 : 0.09,
          moth ? 0.15 : 0.1,
          0.42,
          hue(v.b, body),
        ],
        [0, y - 0.05, 0.32, 0.13, 0.13, 0.13, hue(v.h, body)],
        ...two((s): Bit[] => [
          [
            s * 0.05,
            y + 0.06,
            0.44,
            moth ? 0.08 : 0.03,
            0.03,
            0.2,
            dim(body, 1.4),
          ],
          [
            s * 0.08,
            y + 0.1,
            0.56,
            moth ? 0.1 : 0.05,
            0.04,
            moth ? 0.12 : 0.05,
            dim(body, 1.4),
          ],
        ]),
        ...(moth && v.B
          ? many(3, (i): Bit => [
              0,
              y - 0.045,
              -0.08 - i * 0.12,
              0.18,
              0.16,
              0.05,
              hue(v.B, white),
            ])
          : []),
      ]
  return [{ at: [0, y, 0], bits: b }, none, side(-1), side(1), none, none]
}

// ------------------------------------------------------------- low creatures
const legs6 = (y: number, w: number, zs: number[], c: number, long = 0.24) =>
  zs.flatMap((z) =>
    two((s): Bit[] => [
      [s * (w + long / 2), y, z, long, 0.05, 0.05, c],
      [s * (w + long), 0, z, 0.05, y + 0.04, 0.05, c],
    ]),
  )
const plans: Record<string, (v: Look, out: boolean) => Bit[] | Limb[]> = {
  snake(v) {
    const c = hue(v.k, 0x5a7a3a),
      n = 14,
      at = (i: number) => [sin(i * 0.72) * 0.26, i * -0.15] as const
    return [
      ...many(n, (i): Bit => {
        const [x, z] = at(i),
          w = 0.2 * (i > 8 ? 1 - (i - 8) * 0.13 : 1)
        return [
          x,
          0,
          z,
          w,
          w * 0.8,
          0.19,
          v.r && i % 3 === 1
            ? hue(v.r, ink)
            : i === n - 1 && v.q
              ? hue(v.q, c)
              : c,
          0,
          cos(i * 0.72) * -0.8,
        ]
      }),
      ...(v.s
        ? many(n - 3, (i): Bit => {
            const [x, z] = at(i)
            return [
              x,
              0.145,
              z,
              0.06,
              0.03,
              0.19,
              hue(v.s, 0xffe07a),
              0.1,
              cos(i * 0.72) * -0.8,
            ]
          })
        : []),
      ...(v.o
        ? many(6, (i): Bit => {
            const [x, z] = at(i * 1.7)
            return [x, 0.15, z, 0.15, 0.025, 0.12, hue(v.o, ink)]
          })
        : []),
      ...(v.n
        ? ([[0, 0, 0.02, 0.24, 0.19, 0.08, hue(v.n, 0xffa03a)]] as Bit[])
        : []),
      [0, 0.02, 0.18, 0.24, 0.17, 0.28, hue(v.h, c)],
      [0, 0.03, 0.4, 0.03, 0.02, 0.16, 0xe0405a],
      ...two((s): Bit[] => [[s * 0.115, 0.11, 0.25, 0.03, 0.05, 0.05, ink]]),
      ...(v.u
        ? ([[0, -0.005, 0.1, 0.16, 0.03, 0.4, hue(v.u, white)]] as Bit[])
        : []),
    ]
  },
  turtle(v) {
    const shell = hue(v.k, 0x4a5a3a),
      rim = hue(v.r, dim(shell, 0.7)),
      skin = hue(v.h, 0x4a5a3a),
      stripe = hue(v.s, 0xffd04a),
      flat = !!v.F
    const leg = (x: number, z: number): Limb => ({
      at: [x * 0.7, 0.16, z],
      bits: [
        [x, 0, z, 0.24, 0.16, 0.2, skin],
        [x * 1.05, 0.12, z, 0.16, 0.04, 0.16, stripe],
      ],
    })
    return [
      {
        at: [0, 0.2, 0],
        bits: [
          [0, 0.1, 0, 0.92, 0.12, 1.1, rim],
          [0, 0.07, 0, 0.74, 0.06, 0.94, hue(v.u, 0xffc05a)],
          [0, 0.2, 0, 0.76, flat ? 0.08 : 0.16, 0.92, shell],
          ...(flat
            ? []
            : ([
                [0, 0.34, 0, 0.54, 0.12, 0.68, shell],
                [0, 0.45, 0, 0.28, 0.06, 0.4, dim(shell, 1.15)],
              ] as Bit[])),
          ...(v.o
            ? many(10, (i): Bit => [
                sin(i * 2.4) * 0.27,
                flat ? 0.27 : i % 2 ? 0.35 : 0.45,
                cos(i * 2.4) * 0.33,
                0.1,
                flat ? 0.03 : 0.05,
                0.1,
                hue(v.o, 0xffd04a),
              ])
            : []),
          ...(v.x
            ? many(3, (i): Bit => [
                0,
                0.42,
                -0.26 + i * 0.26,
                0.14,
                0.14,
                0.14,
                hue(v.x, shell),
              ])
            : []),
          [0, 0.1, -0.64, v.T ? 0.14 : 0.08, 0.09, v.T ? 0.5 : 0.24, skin],
        ],
      },
      {
        at: [0, 0.2, 0.5],
        bits: [
          [0, 0.14, 0.66, 0.24, 0.2, 0.32, skin],
          [
            0,
            0.16,
            0.83,
            flat ? 0.1 : 0.14,
            0.1,
            flat ? 0.16 : 0.08,
            dim(skin, 0.8),
          ],
          ...two((s): Bit[] => [
            [s * 0.12, 0.25, 0.74, 0.03, 0.06, 0.06, ink],
            [s * 0.122, 0.17, 0.62, 0.02, 0.04, 0.26, stripe],
          ]),
          ...(v.i
            ? ([[0, 0.13, 0.7, 0.2, 0.05, 0.3, hue(v.i, stripe)]] as Bit[])
            : []),
        ],
      },
      leg(-0.48, 0.36),
      leg(0.48, 0.36),
      leg(-0.46, -0.36),
      leg(0.46, -0.36),
    ]
  },
  frog(v) {
    const c = hue(v.k, 0x5a9a3a),
      u = hue(v.u, 0xf0f0c8),
      spot = v.o ? hue(v.o, dim(c, 0.6)) : null
    return [
      [0, 0.1, 0, 0.56, 0.28, 0.66, c],
      [0, 0.06, 0.05, 0.5, 0.12, 0.6, u],
      [0, 0.22, 0.3, 0.52, 0.2, 0.3, c],
      [0, 0.15, 0.44, 0.48, 0.1, 0.08, u],
      [0, 0.24, 0.47, 0.44, 0.02, 0.02, dim(c, 0.5)],
      ...two((s): Bit[] => [
        [s * 0.19, 0.38, 0.28, 0.17, 0.17, 0.17, c],
        [s * 0.23, 0.42, 0.33, 0.11, 0.11, 0.12, hue(v.e, 0xffd04a), 0.3],
        [s * 0.25, 0.44, 0.37, 0.08, 0.06, 0.07, ink],
        [s * 0.36, 0.06, -0.12, 0.22, 0.22, 0.46, hue(v.l, c)],
        [s * 0.46, 0, 0.06, 0.18, 0.07, 0.3, hue(v.l, c)],
        [s * 0.3, 0, 0.36, 0.11, 0.18, 0.11, c],
        [s * 0.33, 0, 0.44, 0.17, 0.05, 0.13, hue(v.f, c)],
        ...(v.m
          ? ([[s * 0.27, 0.27, 0.24, 0.04, 0.12, 0.36, hue(v.m, ink)]] as Bit[])
          : []),
        ...(v.s
          ? ([[s * 0.2, 0.375, -0.06, 0.05, 0.04, 0.5, hue(v.s, u)]] as Bit[])
          : []),
      ]),
      ...(spot === null
        ? []
        : many(8, (i): Bit => [
            sin(i * 2.4) * 0.19,
            0.375,
            -0.22 + ((i * 0.37) % 1) * 0.42,
            0.11,
            0.03,
            0.11,
            spot,
          ])),
      ...(v.x
        ? many(9, (i): Bit => [
            sin(i * 2.1) * 0.2,
            0.37,
            -0.26 + (i / 9) * 0.5,
            0.07,
            0.07,
            0.07,
            hue(v.x, dim(c, 0.8)),
          ])
        : []),
      ...(v.X
        ? ([
            [0, 0.39, -0.02, 0.4, 0.03, 0.07, hue(v.X, ink), 0, 0.7],
            [0, 0.39, -0.02, 0.4, 0.03, 0.07, hue(v.X, ink), 0, -0.7],
          ] as Bit[])
        : []),
      // The balloon, when they mean it.
      ...(v.i ? ([[0, 0.04, 0.5, 0.34, 0.24, 0.2, hue(v.i, u)]] as Bit[]) : []),
    ]
  },
  newt(v) {
    const c = hue(v.k, 0x3a3040),
      n = 6
    return [
      [0, 0.09, 0, 0.26, 0.17, 0.72, c],
      [0, 0.06, 0, 0.22, 0.06, 0.7, hue(v.u, dim(c, 1.4))],
      [0, 0.1, 0.46, 0.3, 0.17, 0.28, hue(v.h, c)],
      ...many(n, (i): Bit => [
        sin(i * 0.6) * 0.06,
        0.09,
        -0.42 - i * 0.13,
        0.2 - i * 0.025,
        0.16 - i * 0.018,
        0.15,
        hue(v.t, c),
      ]),
      ...two((s): Bit[] => [
        [s * 0.13, 0.22, 0.5, 0.06, 0.07, 0.07, hue(v.e, ink)],
        ...[0.26, -0.26].flatMap((z): Bit[] => [
          [s * 0.22, 0.05, z, 0.24, 0.07, 0.08, c],
          [s * 0.33, 0, z + 0.04, 0.12, 0.05, 0.13, c],
        ]),
        ...(v.s
          ? ([
              [s * 0.09, 0.262, -0.1, 0.04, 0.02, 1.1, hue(v.s, 0xffd04a)],
            ] as Bit[])
          : []),
        ...(v.g
          ? many(3, (i): Bit => [
              s * 0.22,
              0.18 + i * 0.04,
              0.3 - i * 0.05,
              0.2,
              0.05,
              0.05,
              hue(v.g, 0xd04a5a),
              0,
              s * 0.5,
            ])
          : []),
      ]),
      ...(v.o
        ? many(12, (i): Bit => [
            (i % 2 ? 1 : -1) * (0.05 + ((i * 0.37) % 1) * 0.06),
            i > 7 ? 0.2 : 0.255,
            0.5 - i * 0.12,
            0.09,
            0.03,
            0.09,
            hue(v.o, 0xffd04a),
          ])
        : []),
      ...(v.r
        ? ([[0, 0.255, -0.1, 0.13, 0.025, 1.1, hue(v.r, 0xd0503a)]] as Bit[])
        : []),
    ]
  },
  dart(v) {
    const c = hue(v.k, 0x4a90e2),
      thor = hue(v.h, c),
      glass = hue(v.w, 0xd8f0ff),
      y = 0.34,
      thin = !!v.F
    const side = (s: number): Limb => ({
      at: [s * 0.06, y + 0.06, 0.1],
      bits: [0.2, -0.04].flatMap((z, i): Bit[] => {
        const l = i ? 0.86 : 0.92
        return [
          [s * (l / 2 + 0.05), y + 0.06, z, l, 0.02, 0.19, glass, 0.25],
          ...(v.o
            ? ([
                [s * l * 0.52, y + 0.065, z, 0.17, 0.03, 0.2, hue(v.o, ink)],
              ] as Bit[])
            : []),
          ...(v.q
            ? ([
                [s * (l - 0.02), y + 0.065, z, 0.17, 0.03, 0.2, hue(v.q, ink)],
              ] as Bit[])
            : []),
          ...(v.p
            ? ([
                [s * 0.16, y + 0.065, z, 0.2, 0.03, 0.21, hue(v.p, ink)],
              ] as Bit[])
            : []),
        ]
      }),
    })
    return [
      {
        at: [0, y, 0],
        bits: [
          [
            0,
            y - 0.06,
            0.12,
            thin ? 0.12 : 0.22,
            thin ? 0.14 : 0.22,
            0.32,
            thor,
          ],
          ...many(6, (i): Bit => [
            0,
            y,
            -0.13 - i * 0.16,
            (thin ? 0.06 : 0.12) + (i === 5 ? 0.03 : 0),
            thin ? 0.06 : 0.1,
            0.15,
            v.r && i % 2 ? hue(v.r, ink) : v.t && i > 3 ? hue(v.t, c) : c,
          ]),
          [0, y - 0.03, 0.34, thin ? 0.26 : 0.24, 0.17, 0.14, hue(v.y, thor)],
          ...two((s): Bit[] => [
            [
              s * 0.11,
              y + 0.01,
              0.37,
              0.13,
              0.15,
              0.13,
              hue(v.e, 0x5a2a4a),
              0.15,
            ],
          ]),
          ...(v.s
            ? two((s): Bit[] => [
                [s * 0.114, y + 0.02, 0.12, 0.02, 0.05, 0.3, hue(v.s, white)],
              ])
            : []),
        ],
      },
      none,
      side(-1),
      side(1),
      none,
      none,
    ]
  },
  beetle(v) {
    const c = hue(v.k, 0xc5203a),
      h = hue(v.h, ink),
      leg = hue(v.l, ink)
    return [
      [0, 0.12, -0.08, 0.6, 0.24, 0.72, c],
      [0, 0.32, -0.08, 0.44, 0.12, 0.54, c],
      [0, 0.38, -0.08, 0.03, 0.08, 0.58, dim(c, 0.5)],
      [0, 0.1, -0.08, 0.5, 0.06, 0.62, ink],
      [0, 0.14, 0.34, 0.44, 0.22, 0.2, h],
      [0, 0.13, 0.48, 0.28, 0.17, 0.16, hue(v.y, h)],
      ...two((s): Bit[] => [
        [s * 0.12, 0.26, 0.57, 0.03, 0.03, 0.24, leg],
        [s * 0.15, 0.2, 0.46, 0.05, 0.07, 0.07, 0x0a0820],
        ...(v.p
          ? ([
              [s * 0.13, 0.3, 0.36, 0.13, 0.08, 0.13, hue(v.p, white)],
            ] as Bit[])
          : []),
        ...(v.j
          ? ([
              [s * 0.14, 0.14, 0.68, 0.08, 0.08, 0.3, hue(v.j, ink)],
              [s * 0.07, 0.14, 0.84, 0.14, 0.08, 0.08, hue(v.j, ink)],
            ] as Bit[])
          : []),
      ]),
      ...(v.o
        ? many(Number(v.O ?? 7), (i): Bit => [
            (i === 0 ? 0 : i % 2 ? 1 : -1) * (0.13 + (i % 3) * 0.05),
            0.4 - (i % 3) * 0.04,
            0.2 - i * 0.075,
            0.12,
            0.07,
            0.12,
            hue(v.o, ink),
          ])
        : []),
      ...(v.r
        ? ([
            [0, 0.33, 0.06, 0.56, 0.1, 0.12, hue(v.r, 0xffa03a)],
            [0, 0.33, -0.26, 0.56, 0.1, 0.12, hue(v.r, 0xffa03a)],
          ] as Bit[])
        : []),
      ...(v.x
        ? ([
            [0, 0.24, 0.58, 0.08, 0.3, 0.1, hue(v.x, ink), 0, 0, -0.5],
          ] as Bit[])
        : []),
      ...(v.g
        ? ([[0, 0.1, -0.44, 0.3, 0.16, 0.16, hue(v.g, 0xe8ff7a), 1]] as Bit[])
        : []),
      ...legs6(0.1, 0.26, [0.26, 0, -0.26], leg),
    ]
  },
  bee(v) {
    const c = hue(v.k, 0xffc53a),
      dark = hue(v.r, ink),
      fur = hue(v.h, c),
      y = 0.24,
      slim = !!v.F
    const side = (s: number): Limb => ({
      at: [s * 0.1, y + 0.28, 0.12],
      bits: [
        [s * 0.32, y + 0.28, 0.02, 0.5, 0.02, 0.24, hue(v.w, 0xe8f4ff), 0.3],
        [s * 0.24, y + 0.27, -0.16, 0.34, 0.02, 0.17, hue(v.w, 0xe8f4ff), 0.3],
      ],
    })
    return [
      {
        at: [0, y, 0],
        bits: [
          [0, y, 0.18, slim ? 0.28 : 0.4, slim ? 0.26 : 0.36, 0.32, fur],
          ...(slim
            ? ([[0, y + 0.1, -0.04, 0.08, 0.08, 0.16, dark]] as Bit[])
            : []),
          ...many(4, (i): Bit => [
            0,
            y + (slim ? 0.02 : 0.01) + (i === 3 ? 0.05 : 0),
            (slim ? -0.18 : -0.06) - i * 0.13,
            (slim ? 0.28 : 0.42) - (i === 3 ? 0.14 : 0),
            (slim ? 0.26 : 0.36) - (i === 3 ? 0.12 : 0),
            0.13,
            v.p && i === 1
              ? hue(v.p, 0xb0503a)
              : (i + (v.O ? 1 : 0)) % 2
                ? dark
                : i === 3
                  ? hue(v.q, c)
                  : c,
          ]),
          [0, y + 0.02, 0.4, 0.26, 0.25, 0.18, hue(v.y, dark)],
          ...two((s): Bit[] => [
            [s * 0.12, y + 0.1, 0.44, 0.05, 0.13, 0.11, 0x0a0820],
            [s * 0.07, y + 0.25, 0.52, 0.03, 0.03, 0.17, dark],
          ]),
          [
            0,
            y + 0.09,
            slim ? -0.72 : -0.6,
            0.04,
            0.04,
            v.T ? 0.9 : 0.12,
            dark,
          ],
          ...legs6(0.12, 0.1, [0.26, 0.14, 0.02], dark, 0.14),
        ],
      },
      none,
      side(-1),
      side(1),
      none,
      none,
    ]
  },
  hopper(v) {
    const c = hue(v.k, 0x6aaa3a),
      long = v.T ? Number(v.T) : 1
    return [
      [0, 0.2, 0, 0.24, 0.24, 0.9 * long, c],
      [0, 0.17, -0.02, 0.2, 0.08, 0.8 * long, hue(v.u, dim(c, 1.3))],
      [0, 0.3, -0.14, 0.27, 0.16, 0.9 * long, hue(v.w, dim(c, 0.86))],
      [0, 0.2, 0.4 * long, 0.28, 0.3, 0.24, hue(v.h, c)],
      [0, 0.22, 0.56 * long, 0.22, 0.28, 0.16, hue(v.y, c)],
      ...two((s): Bit[] => [
        [s * 0.115, 0.37, 0.59 * long, 0.04, 0.1, 0.09, hue(v.e, ink)],
        [
          s * 0.06,
          0.48,
          0.72 * long,
          0.025,
          0.025,
          v.A ? 1 : 0.34,
          dim(c, 0.6),
        ],
        [s * 0.2, 0.32, -0.16, 0.1, 0.14, 0.6, hue(v.l, c), 0, 0, 0.7],
        [s * 0.22, 0, -0.44, 0.06, 0.6, 0.06, hue(v.f, dim(c, 0.7))],
        [s * 0.2, 0, 0.16, 0.05, 0.24, 0.05, dim(c, 0.7)],
        [s * 0.2, 0, 0.36, 0.05, 0.24, 0.05, dim(c, 0.7)],
      ]),
      ...(v.r
        ? ([[0, 0.35, 0.36 * long, 0.3, 0.04, 0.3, hue(v.r, ink)]] as Bit[])
        : []),
      ...(v.g
        ? ([
            [0, 0.32, -0.6 * long, 0.18, 0.12, 0.3, hue(v.g, c), 0, 0, 0.4],
          ] as Bit[])
        : []),
    ]
  },
  mantis(v) {
    const c = hue(v.k, 0x7ab84a)
    return [
      [0, 0.34, -0.3, 0.2, 0.2, 0.7, c],
      [0, 0.44, -0.34, 0.22, 0.12, 0.78, hue(v.w, dim(c, 0.84))],
      [0, 0.42, 0.14, 0.13, 0.62, 0.13, c],
      [0, 1, 0.18, 0.32, 0.16, 0.16, c],
      ...two((s): Bit[] => [
        [s * 0.15, 1.06, 0.2, 0.1, 0.13, 0.13, hue(v.e, 0xe8d04a), 0.2],
        [s * 0.05, 1.15, 0.22, 0.02, 0.26, 0.02, dim(c, 0.6)],
        [s * 0.12, 0.82, 0.32, 0.08, 0.08, 0.4, c],
        [s * 0.12, 0.84, 0.44, 0.07, 0.34, 0.07, dim(c, 0.8)],
        [s * 0.24, 0, -0.1, 0.05, 0.42, 0.05, dim(c, 0.7)],
        [s * 0.24, 0, -0.5, 0.05, 0.42, 0.05, dim(c, 0.7)],
      ]),
    ]
  },
  stick(v) {
    const c = hue(v.k, 0x8a6a4a)
    return [
      ...many(7, (i): Bit => [
        sin(i) * 0.02,
        0.3 + (i % 2) * 0.02,
        0.6 - i * 0.2,
        0.09,
        0.09,
        0.21,
        i % 2 ? dim(c, 0.86) : c,
      ]),
      ...two((s): Bit[] => [
        [s * 0.04, 0.36, 0.96, 0.025, 0.025, 0.6, c],
        ...[0.46, 0.06, -0.36].flatMap((z): Bit[] => [
          [s * 0.2, 0.33, z, 0.36, 0.045, 0.045, c],
          [s * 0.38, 0, z, 0.045, 0.36, 0.045, dim(c, 0.8)],
        ]),
      ]),
    ]
  },
  bug(v) {
    const c = hue(v.k, 0xd0503a),
      x = hue(v.x, ink)
    return [
      [0, 0.12, -0.1, 0.42, 0.14, 0.74, c],
      [0, 0.12, 0.2, 0.48, 0.17, 0.2, c],
      [0, 0.15, 0.4, 0.24, 0.15, 0.24, hue(v.h, ink)],
      [0, 0.25, -0.04, 0.42, 0.03, 0.08, x, 0, 0.75],
      [0, 0.25, -0.04, 0.42, 0.03, 0.08, x, 0, -0.75],
      [0, 0.25, -0.36, 0.3, 0.03, 0.22, hue(v.q, x)],
      ...(v.r
        ? ([[0, 0.255, 0.2, 0.5, 0.05, 0.07, hue(v.r, white)]] as Bit[])
        : []),
      ...(v.c
        ? many(5, (i): Bit => [
            0,
            0.26,
            0.24 - i * 0.12,
            0.05,
            0.16,
            0.08,
            hue(v.c, c),
          ])
        : []),
      ...two((s): Bit[] => [
        [s * 0.09, 0.26, 0.56, 0.03, 0.03, 0.3, ink],
        ...(v.j
          ? ([
              [s * 0.18, 0.16, 0.56, 0.08, 0.08, 0.4, hue(v.j, c), 0, s * -0.4],
            ] as Bit[])
          : []),
      ]),
      ...(v.T ? ([[0, 0.14, -0.8, 0.03, 0.03, 0.7, ink]] as Bit[]) : []),
      ...legs6(0.1, 0.2, [0.22, 0, -0.22], hue(v.l, ink), v.L ? 0.6 : 0.24),
    ]
  },
  fly(v) {
    const c = hue(v.k, 0x5a5468),
      y = 0.26,
      side = (s: number): Limb => ({
        at: [s * 0.08, y + 0.2, 0.1],
        bits: [
          [
            s * (v.U ? 0.1 : 0.36),
            y + 0.2,
            v.U ? -0.2 : 0,
            v.U ? 0.08 : 0.6,
            v.U ? 0.5 : 0.02,
            v.U ? 0.6 : 0.22,
            hue(v.w, 0xe8f4ff),
            0.25,
          ],
          ...(v.o
            ? ([
                [s * 0.4, y + 0.21, 0, 0.16, 0.03, 0.22, hue(v.o, ink)],
              ] as Bit[])
            : []),
        ],
      })
    return [
      {
        at: [0, y, 0],
        bits: [
          [0, y, 0.14, 0.24, 0.22, 0.28, hue(v.h, c)],
          ...many(5, (i): Bit => [
            0,
            y + 0.03,
            -0.06 - i * 0.12,
            0.17 - i * 0.015,
            0.14,
            0.12,
            v.r && i % 2 ? hue(v.r, ink) : c,
          ]),
          [0, y + 0.02, 0.34, 0.24, 0.19, 0.14, hue(v.y, c)],
          ...two((s): Bit[] => [
            [
              s * 0.11,
              y + 0.06,
              0.37,
              0.09,
              0.14,
              0.11,
              hue(v.e, 0x8a2a3a),
              0.15,
            ],
            ...(v.T
              ? ([
                  [s * 0.05, y + 0.06, -0.96, 0.02, 0.02, 0.7, dim(c, 0.7)],
                ] as Bit[])
              : []),
            ...[0.22, 0.08, -0.06].flatMap((z): Bit[] => [
              [
                s * (v.L ? 0.36 : 0.2),
                y - 0.02,
                z,
                v.L ? 0.5 : 0.16,
                0.03,
                0.03,
                dim(c, 0.6),
              ],
              [s * (v.L ? 0.6 : 0.28), 0, z, 0.03, y, 0.03, dim(c, 0.6)],
            ]),
          ]),
        ],
      },
      none,
      side(-1),
      side(1),
      none,
      none,
    ]
  },
  ant(v) {
    const c = hue(v.k, 0x2a2038)
    return [
      [0, 0.16, -0.32, 0.32, 0.28, 0.42, hue(v.t, c)],
      [0, 0.2, -0.08, 0.1, 0.1, 0.12, c],
      [0, 0.17, 0.12, 0.2, 0.2, 0.3, hue(v.h, c)],
      [0, 0.17, 0.38, 0.28, 0.24, 0.24, hue(v.h, c)],
      ...two((s): Bit[] => [
        [s * 0.08, 0.17, 0.54, 0.05, 0.06, 0.12, hue(v.j, 0xa65034)],
        [s * 0.12, 0.4, 0.5, 0.03, 0.03, 0.24, c],
        [s * 0.15, 0.28, 0.42, 0.03, 0.05, 0.05, white, 0.3],
      ]),
      ...legs6(0.14, 0.08, [0.24, 0.12, 0], c, 0.26),
    ]
  },
  spider(v) {
    const c = hue(v.k, 0x5a4a50),
      long = v.L ? Number(v.L) : 1,
      y = v.L ? 0.34 : 0.2,
      leg = hue(v.l, dim(c, 0.8))
    return [
      [0, y, -0.26, 0.42, 0.34, 0.5, c],
      [0, y + 0.02, 0.1, 0.3, 0.2, 0.28, hue(v.h, c)],
      ...many(4, (i): Bit => [
        -0.09 + i * 0.06,
        y + 0.14,
        0.25,
        0.045,
        0.05,
        0.02,
        hue(v.e, 0x9affc8),
        0.8,
      ]),
      ...two((s): Bit[] => [
        [s * 0.07, y - 0.03, 0.27, 0.07, 0.1, 0.08, hue(v.j, ink)],
        ...many(4, (i): Bit => [
          s * (0.18 + 0.2 * long),
          y + 0.16,
          0.2 - i * 0.12,
          0.42 * long,
          0.045,
          0.045,
          leg,
          0,
          s * (i - 1.5) * 0.36,
        ]),
        ...many(4, (i): Bit => [
          s * (0.16 + 0.4 * long),
          0,
          0.2 - i * 0.12 + (1.5 - i) * 0.14 * long,
          0.045,
          y + 0.19,
          0.045,
          v.f ? hue(v.f, leg) : leg,
        ]),
      ]),
      ...(v.r
        ? many(3, (i): Bit => [
            0,
            y + 0.02,
            -0.12 - i * 0.14,
            0.44,
            0.35,
            0.05,
            hue(v.r, 0xffd04a),
          ])
        : []),
      ...(v.o
        ? many(5, (i): Bit => [
            (i % 2 ? 1 : -1) * 0.1 * (i > 0 ? 1 : 0),
            y + 0.33,
            -0.1 - i * 0.075,
            0.09,
            0.03,
            0.08,
            hue(v.o, white),
          ])
        : []),
    ]
  },
  snail(v) {
    const c = hue(v.k, 0xc8a070),
      s0 = hue(v.h, 0x8a7a70)
    return [
      [0, 0, 0.04, 0.24, 0.13, 1.0, s0],
      [0, 0.06, 0.48, 0.2, 0.24, 0.2, s0],
      ...two((s): Bit[] => [
        [s * 0.06, 0.28, 0.54, 0.035, 0.24, 0.035, s0],
        [s * 0.06, 0.5, 0.54, 0.06, 0.06, 0.06, ink],
      ]),
      ...(v.F
        ? many(6, (i): Bit => [
            sin(i * 2.4) * 0.07,
            0.125,
            -0.36 + i * 0.13,
            0.09,
            0.02,
            0.08,
            hue(v.o, ink),
          ])
        : ([
            [0, 0.1, -0.12, 0.34, 0.52, 0.58, c],
            [0, 0.2, -0.12, 0.42, 0.32, 0.38, hue(v.r, dim(c, 0.76))],
            [0, 0.29, -0.12, 0.48, 0.14, 0.17, c],
          ] as Bit[])),
    ]
  },
  worm(v) {
    const c = hue(v.k, 0x7ab84a),
      n = v.T ? Number(v.T) : 8,
      fat = v.F ? 0.14 : 0.27
    return [
      ...many(n, (i): Bit => [
        sin(i * 0.5) * 0.05,
        0.03 + (v.F ? 0 : abs(sin(i * 0.8)) * 0.05),
        0.5 - i * (v.F ? 0.11 : 0.17),
        fat,
        fat,
        v.F ? 0.115 : 0.165,
        v.r && (v.O ? i > 1 && i < n - 3 : i % 2)
          ? hue(v.r, ink)
          : v.s && i % 3 === 0
            ? hue(v.s, ink)
            : c,
      ]),
      [0, 0.04, 0.63, fat * 0.95, fat * 0.95, 0.13, hue(v.h, ink)],
      ...(v.l
        ? many(n, (i): Bit => [
            0,
            0,
            0.5 - i * (v.F ? 0.11 : 0.17),
            fat + (v.L ? 0.8 : 0.2),
            0.035,
            0.035,
            hue(v.l, ink),
          ])
        : []),
      ...(v.x
        ? many(n * 2, (i): Bit => [
            (i % 2 ? 1 : -1) * 0.08,
            0.27,
            0.5 - (i >> 1) * 0.17,
            0.05,
            0.14,
            0.05,
            hue(v.x, ink),
          ])
        : []),
      ...(v.A
        ? two((s): Bit[] => [
            [s * 0.07, 0.24, 0.66, 0.03, 0.17, 0.03, hue(v.A, ink)],
          ])
        : []),
    ]
  },
}
// The few that only come one to a town are drawn by hand.
const special: Record<string, () => Limb[]> = {}
export const special_ = (id: string, make: () => Limb[]) => (special[id] = make)
export const looks = (text: string) => {
  const [plan, ...rest] = text.split(" "),
    v: Look = {}
  for (const r of rest) {
    const [a, b] = r.split("=")
    if (a) v[a] = b ?? "1"
  }
  return { plan, v }
}
// `out` is with its wings open.
const slid: Record<string, number> = { snake: 0.75, newt: 0.3, worm: 0.2 }
export function bodyOf(text: string, out = false): Limb[] {
  const { plan, v } = looks(text)
  if (plan in special) return special[plan]()
  if (plan in frames) return bird(plan, v, out)
  if (plan in builds) return beast(plan, v)
  if (plan === "leaf" || plan === "moth" || plan === "bat") return wing(plan, v)
  const made = plans[plan]?.(v, out) ?? []
  if (!made.length || !Array.isArray(made[0])) return made as Limb[]
  const by = slid[plan] ?? 0
  return [
    {
      at: [0, 0.2, 0],
      bits: (made as Bit[]).map((b) => {
        const c = [...b] as unknown as Bit
        c[2] += by
        return c
      }),
    },
  ]
}
export type Gait = "bird" | "beast" | "flutter" | "low"
export const gaitOf = (text: string): Gait => {
  const { plan } = looks(text)
  return plan in frames
    ? "bird"
    : plan in builds || plan === "turtle"
      ? "beast"
      : /^(leaf|moth|bat|dart|bee|fly)$/.test(plan)
        ? "flutter"
        : "low"
}
export const known = (plan: string) =>
  plan in frames ||
  plan in builds ||
  plan in plans ||
  plan in special ||
  /^(leaf|moth|bat)$/.test(plan)
