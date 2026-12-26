import type { Bit } from "./engine"
import { gnomeSpots } from "./hides"

// A hundred garden gnomes, each up to something, each tucked away near where it
// would be. A new one is a line in `rows`; then run scripts/scatter/make.ts so it
// has somewhere to stand.
const { sin, cos, PI, round } = Math
export type GnomeSet = "class" | "team" | "lake" | "food" | "odd"
export type Gnome = {
  id: string
  name: string
  set: GnomeSet
  rare: number
  // Roughly where; hides.ts has the exact corner.
  near: [number, number]
  at: [number, number]
  hint: string
  line: string
  bits(): Bit[]
}
const inks: Record<string, number> = {
  r: 0xd0283c,
  c: 0x8a1428,
  o: 0xf0863a,
  y: 0xf6c83e,
  g: 0x4a9a58,
  d: 0x2a5a3a,
  l: 0xa8d860,
  b: 0x4a80e0,
  i: 0x2c3a86,
  s: 0x8ad0f0,
  p: 0x9a62d0,
  h: 0xf48ab8,
  w: 0xfaf6ea,
  e: 0xe2cfa6,
  t: 0xb98a58,
  n: 0x7a5236,
  k: 0x2a2434,
  a: 0x98949e,
  z: 0xd8d4de,
  m: 0x4ac0b0,
}
const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rgb: number,
  glow = 0.2,
  yaw = 0,
): Bit => [x, y, z, w, h, d, rgb, glow, yaw]
const dim = (c: number, k: number) =>
  (round(((c >> 16) & 255) * k) << 16) |
  (round(((c >> 8) & 255) * k) << 8) |
  round((c & 255) * k)
const I = inks
// ------------------------------------------------------------ what they carry
// Everything here is held out to the gnome's left, or set down beside it.
const X = 0.42
const pole = (tall: number, c = I.n) => box(X, 0, 0.12, 0.05, tall, 0.05, c)
const ball = (x: number, y: number, z: number, r: number, c: number): Bit[] => [
  box(x, y, z, r * 2, r * 1.2, r * 1.2, c),
  box(x, y - r * 0.4, z, r * 1.2, r * 2, r * 1.2, c),
  box(x, y, z, r * 1.2, r * 1.2, r * 2, c),
]
const wheel = (x: number, y: number, z: number, r: number, c: number): Bit[] =>
  Array.from({ length: 8 }, (_, i) => {
    const t = (i / 8) * PI * 2
    return box(
      x,
      y + sin(t) * r - 0.03,
      z + cos(t) * r,
      0.05,
      r * 0.7,
      r * 0.7,
      c,
    )
  })
const props: Record<string, () => Bit[]> = {
  none: () => [],
  books: () => [
    box(X, 0, 0, 0.36, 0.09, 0.28, I.r),
    box(X, 0.09, 0, 0.32, 0.09, 0.26, I.b, 0.2, 0.2),
    box(X, 0.18, 0, 0.34, 0.08, 0.26, I.y, 0.2, -0.15),
    box(X, 0.26, 0.02, 0.28, 0.08, 0.22, I.g, 0.2, 0.3),
  ],
  laptop: () => [
    box(0, 0.36, 0.34, 0.36, 0.03, 0.24, I.z),
    box(0, 0.38, 0.46, 0.36, 0.24, 0.03, I.a),
    box(0, 0.4, 0.44, 0.31, 0.19, 0.02, I.s, 1),
  ],
  flask: () => [
    box(X, 0.3, 0.2, 0.22, 0.12, 0.22, I.l, 1),
    box(X, 0.42, 0.2, 0.15, 0.08, 0.15, I.z),
    box(X, 0.5, 0.2, 0.07, 0.14, 0.07, I.z),
    box(X, 0.7, 0.2, 0.09, 0.07, 0.09, I.l, 0.8),
  ],
  scope: () => [
    pole(0.5, I.k),
    box(X, 0.5, 0.2, 0.14, 0.14, 0.34, I.w),
    box(X, 0.56, 0.44, 0.17, 0.17, 0.24, I.w),
    box(X, 0.58, 0.57, 0.13, 0.13, 0.03, I.s, 1),
  ],
  sword: () => [
    box(X, 0.1, 0.14, 0.05, 0.8, 0.1, I.z),
    box(X, 0.3, 0.14, 0.05, 0.05, 0.3, I.y),
    box(X, 0.12, 0.14, 0.06, 0.18, 0.07, I.n),
  ],
  lamp: () => [
    pole(0.75, I.k),
    box(X, 0.7, 0.12, 0.2, 0.24, 0.2, I.y, 1),
    box(X, 0.94, 0.12, 0.26, 0.05, 0.26, I.k),
  ],
  brush: () => [
    box(X, 0.1, 0.1, 0.05, 0.62, 0.05, I.t),
    box(X, 0.7, 0.1, 0.1, 0.16, 0.07, I.b, 0.4),
    box(-0.44, 0.24, 0.16, 0.3, 0.04, 0.24, I.t),
    box(-0.5, 0.28, 0.12, 0.07, 0.03, 0.07, I.r),
    box(-0.38, 0.28, 0.2, 0.07, 0.03, 0.07, I.y),
  ],
  gavel: () => [
    box(X, 0.3, 0.16, 0.05, 0.4, 0.05, I.n),
    box(X, 0.66, 0.16, 0.16, 0.15, 0.32, I.n),
    box(X, 0.66, 0.02, 0.18, 0.17, 0.05, I.y),
  ],
  stetho: () => [
    box(-0.12, 0.3, 0.27, 0.04, 0.3, 0.04, I.k),
    box(0.12, 0.3, 0.27, 0.04, 0.3, 0.04, I.k),
    box(0, 0.28, 0.28, 0.24, 0.04, 0.04, I.k),
    box(0, 0.2, 0.3, 0.12, 0.12, 0.05, I.z, 0.5),
  ],
  chalk: () => [
    box(X + 0.2, 0.2, 0, 0.6, 0.5, 0.06, I.d),
    box(X + 0.2, 0.18, 0, 0.66, 0.05, 0.1, I.t),
    box(X + 0.2, 0.69, 0, 0.66, 0.05, 0.08, I.t),
    box(X + 0.06, 0.5, 0.04, 0.2, 0.04, 0.02, I.w),
    box(X + 0.26, 0.38, 0.04, 0.3, 0.04, 0.02, I.w),
    box(X, 0, 0, 0.05, 0.2, 0.05, I.t),
    box(X + 0.4, 0, 0, 0.05, 0.2, 0.05, I.t),
  ],
  map: () => [
    box(0, 0.32, 0.36, 0.5, 0.3, 0.03, I.e),
    box(-0.1, 0.4, 0.38, 0.14, 0.1, 0.02, I.s),
    box(0.12, 0.46, 0.38, 0.12, 0.08, 0.02, I.g),
    box(0.04, 0.38, 0.385, 0.05, 0.05, 0.02, I.r, 0.8),
  ],
  football: () => [
    ...ball(X, 0.4, 0.2, 0.12, I.n),
    box(X, 0.42, 0.2, 0.1, 0.1, 0.42, I.n),
    box(X, 0.53, 0.2, 0.03, 0.04, 0.16, I.w),
  ],
  hoop: () => [
    ...ball(X, 0.14, 0.18, 0.15, I.o),
    box(X, 0.13, 0.18, 0.31, 0.025, 0.2, I.k),
  ],
  hockey: () => [
    box(X, 0.05, 0.12, 0.05, 0.85, 0.05, I.t),
    box(X, 0, 0.28, 0.05, 0.1, 0.34, I.t),
    box(X + 0.1, 0, 0.5, 0.12, 0.05, 0.12, I.k),
  ],
  goalie: () => [
    box(0, 0.62, 0.24, 0.3, 0.26, 0.06, I.w),
    box(-0.07, 0.72, 0.28, 0.05, 0.05, 0.02, I.k),
    box(0.07, 0.72, 0.28, 0.05, 0.05, 0.02, I.k),
    box(X, 0, 0.2, 0.2, 0.6, 0.08, I.w),
    box(X, 0.1, 0.25, 0.14, 0.06, 0.02, I.r),
  ],
  bat: () => [
    box(X, 0.1, 0.1, 0.06, 0.3, 0.06, I.t),
    box(X, 0.4, 0.1, 0.11, 0.55, 0.11, I.e),
    ...ball(-0.4, 0.07, 0.2, 0.07, I.w),
  ],
  tuba: () => [
    box(0.3, 0.2, 0.2, 0.16, 0.6, 0.16, I.y, 0.5),
    box(0.3, 0.78, 0.2, 0.36, 0.08, 0.36, I.y, 0.6),
    box(0.3, 0.86, 0.2, 0.46, 0.06, 0.46, I.y, 0.6),
    box(0.3, 0.921, 0.2, 0.3, 0.01, 0.3, dim(I.y, 0.4)),
    box(0.06, 0.3, 0.28, 0.4, 0.1, 0.1, I.y, 0.5),
  ],
  drum: () => [
    box(0, 0.22, 0.36, 0.46, 0.2, 0.3, I.r),
    box(0, 0.42, 0.36, 0.48, 0.04, 0.32, I.w),
    box(0, 0.2, 0.36, 0.48, 0.04, 0.32, I.w),
    box(-0.2, 0.5, 0.36, 0.04, 0.04, 0.34, I.t, 0.2, 0.4),
    box(0.2, 0.5, 0.36, 0.04, 0.04, 0.34, I.t, 0.2, -0.4),
  ],
  foam: () => [
    box(X, 0.4, 0.1, 0.3, 0.34, 0.12, I.r),
    box(X - 0.06, 0.74, 0.1, 0.11, 0.34, 0.12, I.r),
    box(X + 0.18, 0.5, 0.1, 0.1, 0.18, 0.12, I.r),
    box(X, 0.5, 0.17, 0.16, 0.1, 0.02, I.w),
  ],
  whistle: () => [
    box(0, 0.4, 0.3, 0.12, 0.1, 0.1, I.y, 0.6),
    box(0, 0.5, 0.29, 0.2, 0.04, 0.03, I.k),
    box(X, 0.2, 0.2, 0.28, 0.36, 0.03, I.t),
    box(X, 0.22, 0.22, 0.24, 0.3, 0.02, I.w),
  ],
  medal: () => [
    box(-0.06, 0.34, 0.27, 0.06, 0.22, 0.02, I.r),
    box(0.06, 0.34, 0.27, 0.06, 0.22, 0.02, I.r),
    box(0, 0.2, 0.29, 0.2, 0.18, 0.04, I.y, 0.8),
  ],
  skis: () => [
    box(X, 0, 0.1, 0.09, 1.15, 0.04, I.b),
    box(X + 0.13, 0, 0.1, 0.09, 1.15, 0.04, I.b),
    box(X, 0.5, 0.13, 0.1, 0.2, 0.02, I.y),
    box(-0.42, 0, 0.1, 0.03, 0.8, 0.03, I.k),
    box(-0.42, 0.08, 0.1, 0.13, 0.03, 0.13, I.z),
  ],
  frisbee: () => [
    box(X, 0.4, 0.2, 0.34, 0.05, 0.24, I.h, 0.4),
    box(X, 0.4, 0.2, 0.24, 0.05, 0.34, I.h, 0.4),
  ],
  bike: () => [
    ...wheel(X + 0.1, 0.2, -0.28, 0.17, I.k),
    ...wheel(X + 0.1, 0.2, 0.36, 0.17, I.k),
    box(X + 0.1, 0.36, 0.04, 0.05, 0.05, 0.5, I.r),
    box(X + 0.1, 0.2, -0.04, 0.05, 0.3, 0.05, I.r),
    box(X + 0.1, 0.5, -0.06, 0.1, 0.05, 0.18, I.k),
    box(X + 0.1, 0.2, 0.32, 0.05, 0.4, 0.05, I.r),
    box(X + 0.1, 0.58, 0.32, 0.3, 0.05, 0.05, I.k),
  ],
  tube: () => [
    ...Array.from({ length: 10 }, (_, i) => {
      const t = (i / 10) * PI * 2
      return box(
        cos(t) * 0.34,
        0.14,
        sin(t) * 0.34,
        0.2,
        0.17,
        0.2,
        i % 2 ? I.w : I.h,
        0.3,
        -t,
      )
    }),
  ],
  duck: () => [
    ...Array.from({ length: 10 }, (_, i) => {
      const t = (i / 10) * PI * 2
      return box(
        cos(t) * 0.34,
        0.14,
        sin(t) * 0.34,
        0.2,
        0.17,
        0.2,
        I.y,
        0.3,
        -t,
      )
    }),
    box(0, 0.28, 0.42, 0.18, 0.2, 0.18, I.y, 0.3),
    box(0, 0.34, 0.54, 0.1, 0.06, 0.1, I.o),
    box(-0.06, 0.42, 0.51, 0.03, 0.03, 0.02, I.k),
    box(0.06, 0.42, 0.51, 0.03, 0.03, 0.02, I.k),
  ],
  rod: () => [
    box(X, 0.2, 0.2, 0.04, 0.5, 0.04, I.n),
    box(X, 0.66, 0.34, 0.03, 0.4, 0.03, I.n),
    box(X, 1.02, 0.5, 0.02, 0.02, 0.32, I.n),
    box(X, 0.2, 0.66, 0.015, 0.84, 0.015, I.z),
    box(X, 0.1, 0.66, 0.06, 0.1, 0.16, I.o, 0.4),
  ],
  ice: () => [
    box(X, 0, 0.2, 0.36, 0.02, 0.36, I.i),
    box(X, 0.3, 0.1, 0.03, 0.4, 0.03, I.r),
    box(-0.46, 0, 0, 0.26, 0.3, 0.26, I.w),
    box(-0.46, 0.12, 0, 0.27, 0.05, 0.27, I.r),
  ],
  oar: () => [
    box(X, 0, 0.1, 0.05, 1, 0.05, I.e),
    box(X, 0.92, 0.1, 0.17, 0.34, 0.04, I.r),
    box(X, 1.04, 0.125, 0.17, 0.08, 0.02, I.w),
  ],
  sail: () => [
    box(0, 0, 0.42, 0.34, 0.12, 0.26, I.n),
    box(0, 0.12, 0.42, 0.04, 0.6, 0.04, I.t),
    box(0.1, 0.2, 0.42, 0.18, 0.34, 0.02, I.w),
    box(0.06, 0.52, 0.42, 0.1, 0.14, 0.02, I.w),
  ],
  mask: () => [
    box(0, 0.68, 0.26, 0.34, 0.14, 0.08, I.s, 0.6),
    box(0, 0.66, 0.25, 0.38, 0.18, 0.05, I.k),
    box(0.24, 0.6, 0.18, 0.05, 0.42, 0.05, I.o),
    box(-0.12, 0, 0.3, 0.16, 0.04, 0.34, I.y),
    box(0.12, 0, 0.3, 0.16, 0.04, 0.34, I.y),
  ],
  surf: () => [
    box(X + 0.05, 0, 0, 0.3, 1.2, 0.05, I.m),
    box(X + 0.05, 1.18, 0, 0.18, 0.12, 0.05, I.m),
    box(X + 0.05, 0.1, 0.03, 0.05, 1.1, 0.02, I.w),
    box(X + 0.05, 0.5, 0.03, 0.3, 0.1, 0.02, I.o),
  ],
  chair: () => [
    box(X + 0.18, 0.2, 0, 0.36, 0.05, 0.34, I.o, 0.4),
    box(X + 0.18, 0.2, -0.17, 0.36, 0.42, 0.04, I.o, 0.4),
    box(X + 0.18, 0.62, -0.17, 0.2, 0.1, 0.04, I.o, 0.4),
    ...[-1, 1].flatMap((s) => [
      box(X + 0.18 + s * 0.15, 0, 0.13, 0.04, 0.2, 0.04, I.o),
      box(X + 0.18 + s * 0.15, 0, -0.14, 0.04, 0.2, 0.04, I.o),
    ]),
  ],
  cheese: () => [
    box(0.42, 0.24, 0.2, 0.42, 0.2, 0.18, I.y, 0.4),
    box(0.36, 0.24, 0.32, 0.26, 0.2, 0.1, I.y, 0.4),
    box(0.5, 0.32, 0.292, 0.07, 0.07, 0.012, I.o),
    box(0.3, 0.3, 0.372, 0.07, 0.07, 0.012, I.o),
  ],
  cone: () => [
    box(X, 0.3, 0.2, 0.08, 0.1, 0.08, I.t),
    box(X, 0.4, 0.2, 0.13, 0.1, 0.13, I.t),
    ...ball(X, 0.55, 0.2, 0.1, I.h),
    ...ball(X, 0.7, 0.2, 0.085, I.w),
    box(X, 0.8, 0.2, 0.06, 0.06, 0.06, I.r),
  ],
  brat: () => [
    box(X, 0.36, 0.2, 0.14, 0.09, 0.36, I.e),
    box(X, 0.42, 0.2, 0.08, 0.08, 0.44, I.n),
    box(X, 0.5, 0.2, 0.03, 0.02, 0.32, I.y, 0.6),
  ],
  mug: () => [
    box(X, 0.32, 0.2, 0.18, 0.24, 0.18, I.y, 0.5),
    box(X, 0.55, 0.2, 0.2, 0.08, 0.2, I.w, 0.4),
    box(X + 0.13, 0.38, 0.2, 0.06, 0.13, 0.05, I.z),
  ],
  coffee: () => [
    box(X, 0.32, 0.2, 0.15, 0.22, 0.15, I.w),
    box(X, 0.38, 0.2, 0.16, 0.09, 0.16, I.n),
    box(X, 0.54, 0.2, 0.17, 0.04, 0.17, I.k),
  ],
  pizza: () => [
    box(X, 0.36, 0.1, 0.36, 0.05, 0.09, I.t),
    box(X, 0.36, 0.2, 0.28, 0.04, 0.12, I.y, 0.3),
    box(X, 0.36, 0.3, 0.18, 0.04, 0.1, I.y, 0.3),
    box(X, 0.36, 0.38, 0.08, 0.04, 0.08, I.y, 0.3),
    box(X - 0.06, 0.4, 0.2, 0.08, 0.015, 0.08, I.r),
    box(X + 0.04, 0.4, 0.29, 0.07, 0.015, 0.07, I.r),
  ],
  corn: () => [
    box(X, 0.26, 0.2, 0.13, 0.4, 0.13, I.y, 0.3),
    box(X, 0.64, 0.2, 0.08, 0.08, 0.08, I.y, 0.3),
    box(X - 0.07, 0.2, 0.2, 0.06, 0.3, 0.14, I.g),
    box(X + 0.07, 0.2, 0.2, 0.06, 0.26, 0.14, I.g),
  ],
  carrot: () => [
    box(X, 0.5, 0.2, 0.14, 0.12, 0.14, I.o, 0.3),
    box(X, 0.38, 0.2, 0.1, 0.13, 0.1, I.o, 0.3),
    box(X, 0.28, 0.2, 0.05, 0.11, 0.05, I.o, 0.3),
    box(X, 0.62, 0.2, 0.05, 0.18, 0.05, I.g),
    box(X + 0.05, 0.62, 0.2, 0.04, 0.12, 0.08, I.l),
  ],
  pumpkin: () => [
    box(X, 0, 0.2, 0.3, 0.26, 0.34, I.o, 0.3),
    box(X, 0, 0.2, 0.38, 0.22, 0.24, dim(I.o, 0.9), 0.3),
    box(X, 0.26, 0.2, 0.05, 0.08, 0.05, I.d),
  ],
  pan: () => [
    box(X, 0.36, 0.26, 0.3, 0.05, 0.3, I.k),
    box(X, 0.36, 0.06, 0.05, 0.04, 0.24, I.k),
    box(X, 0.4, 0.26, 0.2, 0.02, 0.2, I.w),
    box(X, 0.415, 0.26, 0.08, 0.03, 0.08, I.y, 0.5),
  ],
  donut: () => [
    ...Array.from({ length: 8 }, (_, i) => {
      const t = (i / 8) * PI * 2
      return box(
        X + cos(t) * 0.12,
        0.42 + sin(t) * 0.12,
        0.22,
        0.1,
        0.1,
        0.1,
        i % 3 ? I.h : I.t,
        0.3,
      )
    }),
  ],
  milk: () => [
    box(X, 0, 0.1, 0.24, 0.34, 0.24, I.z),
    box(X, 0.34, 0.1, 0.17, 0.08, 0.17, I.z),
    box(X, 0.42, 0.1, 0.21, 0.05, 0.21, I.a),
  ],
  berry: () => [
    box(X, 0, 0.2, 0.34, 0.14, 0.26, I.t),
    ...[-0.1, 0, 0.1].flatMap((x, i) => [
      box(X + x, 0.13, 0.14, 0.1, 0.09, 0.1, i % 2 ? I.c : I.r),
      box(X + x, 0.13, 0.26, 0.1, 0.09, 0.1, i % 2 ? I.r : I.c),
    ]),
  ],
  honey: () => [
    box(X, 0, 0.1, 0.26, 0.09, 0.26, I.y, 0.4),
    box(X, 0.09, 0.1, 0.32, 0.1, 0.32, I.y, 0.4),
    box(X, 0.19, 0.1, 0.28, 0.1, 0.28, I.o, 0.4),
    box(X, 0.29, 0.1, 0.18, 0.08, 0.18, I.y, 0.4),
    box(X, 0.09, 0.27, 0.07, 0.07, 0.01, I.k),
    box(0.1, 1, 0.3, 0.06, 0.05, 0.05, I.y, 0.6),
  ],
  shovel: () => [
    box(X, 0.3, 0.12, 0.05, 0.7, 0.05, I.t),
    box(X, 0, 0.12, 0.26, 0.32, 0.05, I.a),
    box(X, 0.98, 0.12, 0.18, 0.05, 0.05, I.k),
  ],
  leafs: () => [
    box(X, 0.1, 0.1, 0.04, 0.9, 0.04, I.t),
    box(X, 0, 0.1, 0.34, 0.12, 0.05, I.g),
    box(-0.44, 0, 0.1, 0.3, 0.1, 0.3, I.o),
    box(-0.44, 0.09, 0.12, 0.2, 0.08, 0.2, I.y),
    box(-0.4, 0.16, 0.1, 0.1, 0.05, 0.1, I.r),
  ],
  umbrella: () => [
    box(X - 0.1, 0.2, 0.1, 0.04, 1.2, 0.04, I.n),
    box(X - 0.1, 1.3, 0.1, 0.9, 0.08, 0.6, I.r),
    box(X - 0.1, 1.3, 0.1, 0.6, 0.08, 0.9, I.r),
    box(X - 0.1, 1.38, 0.1, 0.5, 0.08, 0.5, I.w),
  ],
  suitcase: () => [
    box(X, 0, 0.1, 0.36, 0.3, 0.18, I.n),
    box(X, 0.3, 0.1, 0.14, 0.06, 0.05, I.k),
    box(X - 0.08, 0.1, 0.2, 0.1, 0.08, 0.01, I.y),
    box(X + 0.09, 0.16, 0.2, 0.09, 0.08, 0.01, I.m),
  ],
  camera: () => [
    box(0, 0.36, 0.32, 0.24, 0.16, 0.12, I.k),
    box(0, 0.39, 0.4, 0.12, 0.12, 0.08, I.a),
    box(0, 0.41, 0.445, 0.07, 0.07, 0.01, I.s, 0.9),
    box(0.08, 0.52, 0.32, 0.06, 0.04, 0.06, I.r, 0.6),
  ],
  guitar: () => [
    box(0, 0.24, 0.32, 0.3, 0.24, 0.08, I.t),
    box(0.16, 0.3, 0.32, 0.2, 0.18, 0.08, I.t),
    box(-0.28, 0.4, 0.33, 0.44, 0.06, 0.05, I.n),
    box(-0.52, 0.39, 0.33, 0.1, 0.09, 0.06, I.k),
    box(0.03, 0.32, 0.365, 0.08, 0.08, 0.01, I.k),
  ],
  kite: () => [
    box(X, 0.4, 0.1, 0.015, 0.7, 0.015, I.w),
    box(X, 1.1, 0.1, 0.34, 0.34, 0.03, I.r, 0.4),
    box(X, 1.02, 0.1, 0.18, 0.5, 0.03, I.y, 0.4),
  ],
  crystal: () => [
    box(X, 0, 0.2, 0.22, 0.1, 0.22, I.n),
    ...ball(X, 0.2, 0.2, 0.13, I.p).map(
      (b): Bit => [...b.slice(0, 7), 1] as unknown as Bit,
    ),
  ],
  wand: () => [
    box(X, 0.3, 0.16, 0.04, 0.5, 0.04, I.k),
    box(X, 0.8, 0.16, 0.16, 0.05, 0.05, I.y, 1),
    box(X, 0.75, 0.16, 0.05, 0.16, 0.05, I.y, 1),
  ],
  ghost: () => [
    box(0, 0, 0.06, 0.62, 0.5, 0.52, I.w, 0.3),
    box(0, 0.5, 0.05, 0.52, 0.4, 0.46, I.w, 0.3),
    box(-0.1, 0.68, 0.29, 0.08, 0.1, 0.02, I.k),
    box(0.1, 0.68, 0.29, 0.08, 0.1, 0.02, I.k),
  ],
  robot: () => [
    box(0, 0.02, 0.02, 0.5, 0.5, 0.42, I.a),
    box(0, 0.56, 0.05, 0.42, 0.32, 0.4, I.z),
    box(0, 0.68, 0.26, 0.3, 0.1, 0.02, I.r, 1),
    box(0, 0.24, 0.24, 0.24, 0.16, 0.02, I.k),
    box(-0.06, 0.29, 0.255, 0.05, 0.05, 0.01, I.l, 1),
    box(0.06, 0.29, 0.255, 0.05, 0.05, 0.01, I.y, 1),
  ],
  space: () => [
    box(0, 0.54, 0.05, 0.54, 0.06, 0.52, I.w),
    box(-0.26, 0.6, 0.05, 0.03, 0.34, 0.46, I.s, 0.7),
    box(0.26, 0.6, 0.05, 0.03, 0.34, 0.46, I.s, 0.7),
    box(0, 0.1, -0.24, 0.36, 0.44, 0.16, I.w),
    box(0, 0.26, 0.27, 0.2, 0.12, 0.03, I.b, 0.8),
  ],
  cape: () => [
    box(0, 0.06, -0.24, 0.6, 0.52, 0.04, I.r),
    box(0, 0.7, 0.25, 0.36, 0.08, 0.04, I.k),
    box(0, 0.3, 0.26, 0.18, 0.14, 0.02, I.y, 0.6),
  ],
  crown: () => [
    box(X, 0.1, 0.14, 0.05, 0.8, 0.05, I.y, 0.5),
    ...ball(X, 0.94, 0.14, 0.09, I.r),
    box(0, 0.86, 0, 0.42, 0.09, 0.42, I.y, 0.6),
    ...[-0.17, 0, 0.17].map((x) =>
      box(x, 0.94, 0.19, 0.06, 0.09, 0.04, I.y, 0.6),
    ),
  ],
  flamingo: () => [
    box(X, 0, 0.1, 0.03, 0.4, 0.03, I.a),
    box(X, 0.38, 0.06, 0.16, 0.18, 0.32, I.h, 0.4),
    box(X, 0.5, 0.24, 0.07, 0.28, 0.07, I.h, 0.4),
    box(X, 0.76, 0.28, 0.09, 0.09, 0.15, I.h, 0.4),
    box(X, 0.74, 0.38, 0.05, 0.06, 0.07, I.k),
  ],
  snail: () => [
    box(X, 0, 0.2, 0.16, 0.08, 0.46, I.e),
    ...wheel(X, 0.2, 0.12, 0.1, I.o),
    box(X, 0.12, 0.12, 0.1, 0.16, 0.16, I.t),
    box(X - 0.04, 0.08, 0.4, 0.025, 0.14, 0.025, I.e),
    box(X + 0.04, 0.08, 0.4, 0.025, 0.14, 0.025, I.e),
  ],
  tiny: () => [
    box(X, 0, 0.2, 0.18, 0.2, 0.16, I.g),
    box(X, 0.2, 0.2, 0.16, 0.13, 0.15, 0xf0c0a0),
    box(X, 0.16, 0.28, 0.13, 0.11, 0.04, I.w),
    box(X, 0.32, 0.2, 0.18, 0.05, 0.18, I.r),
    box(X, 0.37, 0.2, 0.12, 0.08, 0.12, I.r),
    box(X, 0.45, 0.2, 0.06, 0.08, 0.06, I.r),
  ],
  cards: () => [
    box(-0.09, 0.34, 0.34, 0.12, 0.19, 0.02, I.w, 0.4, 0.3),
    box(0.02, 0.36, 0.35, 0.12, 0.19, 0.02, I.w, 0.4),
    box(0.13, 0.34, 0.34, 0.12, 0.19, 0.02, I.w, 0.4, -0.3),
    box(0.02, 0.43, 0.365, 0.05, 0.05, 0.01, I.r),
  ],
  ticket: () => [
    box(X, 0.4, 0.2, 0.34, 0.17, 0.03, I.y, 0.4),
    box(X, 0.46, 0.22, 0.18, 0.03, 0.01, I.k),
  ],
  hardhat: () => [
    box(0, 0.86, 0.02, 0.5, 0.05, 0.54, I.y, 0.4),
    box(X, 0, 0.2, 0.26, 0.04, 0.26, I.o),
    box(X, 0.04, 0.2, 0.16, 0.16, 0.16, I.o, 0.4),
    box(X, 0.12, 0.2, 0.165, 0.05, 0.165, I.w),
    box(X, 0.2, 0.2, 0.09, 0.13, 0.09, I.o, 0.4),
  ],
}
const body = (
  hat: number,
  coat: number,
  beard: number,
  tall: number,
): Bit[] => [
  // Boots, coat, belt, arms.
  box(-0.11, 0, 0.04, 0.17, 0.12, 0.26, I.k),
  box(0.11, 0, 0.04, 0.17, 0.12, 0.26, I.k),
  box(0, 0.1, 0, 0.46, 0.4, 0.36, coat),
  box(0, 0.2, 0, 0.48, 0.07, 0.38, I.n),
  box(0, 0.19, 0.18, 0.1, 0.09, 0.03, I.y, 0.6),
  box(-0.27, 0.24, 0.04, 0.12, 0.26, 0.16, dim(coat, 0.86)),
  box(0.27, 0.24, 0.04, 0.12, 0.26, 0.16, dim(coat, 0.86)),
  box(-0.28, 0.2, 0.1, 0.1, 0.09, 0.11, 0xf0c0a0),
  box(0.28, 0.2, 0.1, 0.1, 0.09, 0.11, 0xf0c0a0),
  // Face and whiskers.
  box(0, 0.5, 0, 0.38, 0.3, 0.34, 0xf0c0a0),
  box(0, 0.64, 0.2, 0.1, 0.09, 0.1, 0xe89a80),
  box(-0.1, 0.72, 0.175, 0.05, 0.06, 0.02, I.k),
  box(0.1, 0.72, 0.175, 0.05, 0.06, 0.02, I.k),
  box(0, 0.42, 0.17, 0.36, 0.2, 0.1, beard),
  box(0, 0.32, 0.18, 0.26, 0.12, 0.09, beard),
  box(0, 0.25, 0.18, 0.13, 0.09, 0.08, beard),
  box(-0.1, 0.6, 0.18, 0.14, 0.05, 0.08, beard),
  box(0.1, 0.6, 0.18, 0.14, 0.05, 0.08, beard),
  box(-0.21, 0.5, 0.02, 0.06, 0.24, 0.24, beard),
  box(0.21, 0.5, 0.02, 0.06, 0.24, 0.24, beard),
  // The hat, going up in steps and leaning.
  box(0, 0.8, 0, 0.46, 0.08, 0.42, dim(hat, 0.84)),
  ...Array.from({ length: 5 }, (_, i) =>
    box(
      i * i * 0.012,
      0.87 + (i * tall) / 5,
      -i * 0.01,
      0.38 - i * 0.07,
      tall / 5 + 0.01,
      0.35 - i * 0.062,
      i % 2 ? dim(hat, 0.94) : hat,
    ),
  ),
]
// Set, then: name | hat coat beard | carries | near | where | rare | says
const rows = `
class
  The Lecturer | kcw | chalk | -1604,-82 | By Bascom Hall | 1 | “This will be on the exam.” Won’t say which part.
  The Freshman | rwe | map | -1470,-60 | At the foot of Bascom Hill | 1 | Has been looking for Room 125 since September.
  The Super Senior | rkw | books | -1320,-20 | Around the Humanities building | 1 | Year nine. Still picking a major.
  The Coder | kpn | laptop | -1812,200 | Outside Morgridge Hall | 2 | “It works on my machine.”
  The Chemist | lwo | flask | -1430,140 | Behind Chemistry | 1 | Don’t ask what’s in it. It’s asking what’s in you.
  The Stargazer | iik | scope | -1985,-165 | By the observatory dome | 2 | It’s been cloudy for eleven years.
  The Librarian | cgw | lamp | -1135,-70 | Under Memorial Library | 1 | “Shh,” it says. Loudly.
  The Law Student | nka | gavel | -1462,-30 | Beside the Law School | 2 | Objects to being found.
  The Painter | bew | brush | -1230,100 | Between the two halves of the Chazen | 2 | Works in oils, watercolors and bird droppings.
  The Nurse | wst | stetho | -1880,120 | Near the old medical school | 1 | Has checked. You’re fine. Drink some water.
  The Botanist | gde | leafs | -2320,-228 | In Allen Centennial Garden | 1 | Knows the Latin for everything and uses it.
  The Geologist | aty | shovel | -1770,440 | Outside the Geology Museum | 2 | “Dirt,” it says, “is a four-letter word.”
  The Engineer | yba | hardhat | -2140,240 | On Engineering Mall | 1 | Measured twice, cut once, still short.
  The Economist | kaw | ticket | -1690,-175 | Behind Social Sciences | 2 | On the one hand. On the other hand.
  The Dean | cky | medal | -1590,-120 | On the quiet side of Bascom Hall | 3 | Has a door that nobody’s ever seen open.
  The Physicist | pwz | wand | -1735,115 | By Ingersoll Hall | 2 | Both hidden and not hidden, until you looked.
  The Night Owl | iny | coffee | -1400,-190 | Beside College Library | 1 | It’s Tuesday? It’s Tuesday.
  The Agronomist | gtw | corn | -2300,20 | On Henry Mall | 1 | Can tell you how knee-high it is by the Fourth of July.
  The Vet | gwn | none | -2560,60 | Out by the barns | 2 | The cow is doing great. The gnome got kicked.
  The Graduate | kkw | medal | -2325,470 | Near the Camp Randall arch | 2 | Two tassels, no plan.
team
  The Fan | rrw | foam | -2220,500 | Outside the gates at Camp Randall | 1 | Hasn’t sat down since the third quarter of 1993.
  The Quarterback | rwn | football | -2200,610 | Along Monroe Street | 2 | Three feet tall. Great arm.
  The Goalie | wrk | goalie | -1080,555 | By LaBahn | 2 | Lets nothing in. Including feelings.
  The Winger | rkt | hockey | -1000,560 | Behind the Kohl Center | 1 | Still has all three of its teeth.
  The Center | owr | hoop | -1040,640 | Around the back of the Kohl Center | 2 | Can’t dunk. Won’t discuss it.
  The Tuba | wry | tuba | -2110,520 | On the band’s way in | 2 | Fifth quarter’s the best quarter.
  The Drummer | rwk | drum | -2296,690 | Beside the Field House | 1 | Ba dum.
  The Ref | kwz | whistle | -2020,600 | On Regent Street | 1 | Saw it. Called it wrong anyway.
  The Slugger | bwn | bat | -1160,346 | By the Gordon lawn | 1 | Swings at everything, including the mailbox.
  The Skier | bsw | skis | -1540,-100 | Halfway up Bascom Hill | 1 | Waiting for snow. Willing to wait.
  The Disc Golfer | mgt | frisbee | -1530,-40 | Under the trees on the hill | 1 | It didn’t hit the tree. The tree hit it.
  The Cyclist | yrk | bike | -1750,172 | By the bus stops on University | 1 | On your left.
  The Tailgater | rcw | brat | -2060,700 | In a driveway off Regent | 1 | Kickoff’s at eleven. It’s been here since five.
  The Coach | rka | whistle | -2250,440 | Near the football offices | 2 | “We’ve just got to play our game.” That’s all it says.
  The Marathoner | oyn | medal | -2700,-440 | On the Lakeshore Path | 2 | Mile twenty-six was a mistake.
  The Bowler | pkw | none | -1945,300 | Behind Union South | 2 | Gutter ball. Gutter gnome.
  The Mascot | rrk | cape | -1210,20 | On Library Mall | 3 | Somebody’s inside. Somebody’s hot.
  The Grandstander | wrz | camera | -2390,560 | On the high side of the stadium | 2 | Here for the halftime show.
  The Badger Fan | wra | umbrella | -1180,540 | On the way to the Kohl | 1 | Rain or shine or lake effect.
  The Statistician | iwa | books | -1540,290 | On Johnson, by Education | 2 | There was a 1.4% chance you’d find this one.
lake
  The Swimmer | hst | duck | -1262,-250 | By the Terrace | 1 | Doesn’t swim. Floats, with opinions.
  The Tuber | mhe | tube | -1330,-270 | Along the shore by the Union | 1 | Nobody’s seen it get out of that thing.
  The Angler | dgw | rod | -2300,-425 | By Porter Boathouse | 1 | It was this big. Arms aren’t long enough to show you.
  The Ice Fisher | rbw | ice | 124,-740 | On the beach at James Madison Park | 1 | Not much biting on the sand.
  The Rower | rwe | oar | -2330,-415 | Down by the crew docks | 2 | Up at five. Proud of it. Will tell you.
  The Sailor | wiw | sail | -1215,-240 | Near Hoofers | 1 | Knows forty knots and uses one.
  The Diver | ykt | mask | -1560,-300 | Under Muir Knoll | 2 | Says there’s a bike down there. There’s always a bike.
  The Surfer | omy | surf | 60,-700 | On the grass above Lake Mendota | 1 | Waiting for the wave.
  The Sunbather | hoy | chair | -1290,-225 | Behind the sunburst chairs | 1 | Stole the good chair. Not sorry.
  The Lifeguard | rwy | whistle | 140,-720 | By the beach house | 1 | No running. That means you.
  The Monster Hunter | dkn | camera | -2890,-450 | Out toward Picnic Point | 3 | Has one photo of Bozho. It’s a log.
  The Captain | wiw | none | 90,-690 | On the park side of Gorham | 2 | Goes down with the ship. The ship’s a paddleboat.
  The Kite Flyer | bym | kite | 20,-670 | In the middle of the park | 1 | String’s caught. Has been since April.
  The Ferryman | nka | oar | 250,390 | By Monona Terrace | 2 | There’s no ferry. It hasn’t come up.
  The Camper | dto | lamp | -3140,-410 | At the start of Picnic Point | 2 | Marshmallows gone by seven.
  The Birder | gen | scope | -2860,-480 | By University Bay | 2 | Shh. That’s a sandhill crane. No, that’s a jogger.
  The Frost | ssw | skis | -2510,-395 | By the Lakeshore dorms | 2 | Still says it isn’t that cold.
  The Biologist | mgw | flask | -1500,-250 | Near the limnology lab | 2 | Has sampled the lake daily. Would not drink it.
  The Paddler | ymn | oar | -2700,-455 | At the end of Willow Drive | 1 | Left the shore once. Didn’t care for it.
  The Skipping Stone | asz | none | -1400,-230 | On the rocks by the lake | 1 | Eleven skips. Nobody was looking.
food
  The Cheesemonger | yow | cheese | -110,60 | On the Capitol lawn | 1 | If it doesn’t squeak, it isn’t fresh.
  The Scooper | hwt | cone | -2400,-50 | By Babcock Hall | 1 | One scoop here is two scoops anywhere else.
  The Grillmaster | rkw | brat | -950,20 | On State, near the Brats end | 1 | Never, ever pokes them.
  The Barista | nge | coffee | -250,-20 | Near the top of State Street | 1 | Drew a leaf in the foam. It’s a gnome.
  The Baker | wew | donut | -2040,740 | On Regent | 1 | Up at two in the morning so you don’t have to be.
  The Pizzaiolo | rwk | pizza | -560,20 | Halfway along State | 1 | Best slice is the one after midnight.
  The Dairy Farmer | bnw | milk | 100,100 | On the far corner of the Square | 1 | Milks at five. Sells out by ten.
  The Beekeeper | yww | honey | -90,-110 | On the Square, by the honey | 2 | Forty thousand employees and no payroll.
  The Berry Picker | crh | berry | 110,-90 | On the Square, by the berries | 1 | One for the basket. One for the gnome.
  The Carrot | ogo | carrot | -40,100 | On the south lawn of the Capitol | 1 | It is what it eats.
  The Pumpkin King | odo | pumpkin | -480,460 | Down toward Lake Monona | 2 | Peaks in October. Knows it.
  The Fry Cook | wrn | pan | -2350,790 | On Monroe, by the breakfast place | 1 | Over easy. Nothing else is.
  The Brewer | dty | mug | 270,90 | Off the east corner of the Square | 2 | Root beer. Relax.
  The Cart Vendor | mrk | pan | -1195,-30 | Among the food carts | 1 | Line’s around the block. The block’s small.
  The Picky Eater | swe | none | -1155,400 | Outside Gordon | 2 | Chicken tenders. Again.
  The Friday Fish Fry | tbw | rod | -30,230 | South of the Square | 2 | Cod, perch or walleye? Yes.
  The Curd Nerd | ywk | cheese | -480,-60 | Just off State | 1 | Ranks them in a spreadsheet.
  The Forager | nde | leafs | -2050,-215 | On Observatory Hill | 2 | Looks, doesn’t lick.
  The Midnight Snacker | ihk | pizza | -1040,330 | Outside Witte | 1 | It isn’t late if you’re still up.
  The Sweet Tooth | hhw | cone | -690,-40 | Around the middle of State | 1 | Dessert first. Life’s short, and so is it.
odd
  The Bus Driver | byk | ticket | -1757,140 | By the Route 80 stop | 1 | It’ll be here in four minutes. It’s always four minutes.
  The Tourist | how | camera | 10,-110 | North of the Capitol | 1 | Took ninety photos of the dome. All of them crooked.
  The Lobbyist | kkz | suitcase | 90,20 | East of the Capitol | 2 | Would love to buy you a sandwich.
  The Knight | aaz | sword | -1155,-190 | Under the Red Gym’s towers | 2 | It’s an armory. It came dressed.
  The Wizard | ppw | crystal | -370,-40 | By the Orpheum | 3 | Saw you coming.
  The Ghost | www | ghost | -1620,-130 | On the hill behind Bascom Hall | 3 | There were graves up here before there was a university.
  The Astronaut | wwz | space | -1850,440 | Below the Space Science tower | 3 | One small step. Same as all its steps.
  The Robot | aak | robot | -1830,390 | By Computer Sciences | 3 | Beep. It’s a gnome in a box.
  The Superhero | rby | cape | -640,-30 | In an alley off State | 2 | Faster than a parked car.
  The King | ycw | crown | -420,-330 | On Mansion Hill | 3 | Rules one hedge.
  The Flamingo Keeper | hhw | flamingo | -1425,-95 | On the flamingos’ side of the hill | 2 | Counts them every night. There’s always one more.
  The Snail Racer | gop | snail | -390,-420 | Down toward the lake from Mansion Hill | 2 | Third place. There were two snails.
  The Gnome’s Gnome | rbw | tiny | -780,-140 | On the lawn at 237 Langdon | 4 | Keeps a garden gnome. It keeps a garden gnome.
  The Card Shark | kgw | cards | -820,-110 | On Langdon Street | 2 | Pick a card. Not that one.
  The Busker | pnt | guitar | -720,20 | Against a wall on State | 1 | Knows four chords and one of them’s wrong.
  The Snow Shoveler | bkw | shovel | -560,380 | In a yard off Bassett | 1 | Says it’s good exercise. Every year. In May.
  The Mover | tkn | chair | -520,330 | On a curb in Mifflin Street country | 1 | Free couch! Do not take the free couch.
  The Protester | hgk | chalk | -150,-20 | At the top of State | 1 | Wants taller doors. No, shorter ones.
  The Neighbor | nba | leafs | -2830,480 | Up in University Heights | 1 | Has noticed your lawn.
  The Last Gnome | yyw | wand | -2985,-300 | On top of Mt. Mendota | 5 | A long way up for somebody with legs that short.`
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/^the /, "")
    .replace(/[’']/g, "")
    .replace(/[^a-z]+/g, "-")
export const gnomes: Gnome[] = []
let set: GnomeSet = "class"
rows
  .trim()
  .split("\n")
  .forEach((row) => {
    if (!row.includes("|")) {
      set = row.trim() as GnomeSet
      return
    }
    const [name, ink, prop, near, hint, rare, line] = row
        .split("|")
        .map((v) => v.trim()),
      [hat, coat, beard] = ink.split("").map((k) => inks[k]),
      id = slug(name),
      n = gnomes.length,
      to = near.split(",").map(Number) as [number, number]
    let made: Bit[] | null = null
    gnomes.push({
      id: "gnome." + id,
      name,
      set,
      rare: +rare,
      near: to,
      at: gnomeSpots["gnome." + id] ?? to,
      hint,
      line,
      bits: () =>
        (made ??= [
          ...body(hat, coat, beard, 0.46 + (n % 4) * 0.06),
          ...props[prop](),
        ]),
    })
  })
export const gnomeSets: {
  id: GnomeSet
  name: string
  ink: string
  deep: string
}[] = [
  { id: "class", name: "Enrolled", ink: "#8ab8ff", deep: "#223a70" },
  { id: "team", name: "On the roster", ink: "#ff8a8a", deep: "#5a1c2c" },
  { id: "lake", name: "Down at the lake", ink: "#7ce8e0", deep: "#1c4c54" },
  { id: "food", name: "In the kitchen", ink: "#ffd06a", deep: "#5a4018" },
  { id: "odd", name: "Up to something", ink: "#d8a0ff", deep: "#40246a" },
]
