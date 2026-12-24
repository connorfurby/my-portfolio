import type { Bit } from "./engine"
// Everything on the streets with a job to do. Boxes facing along +z with the
// road at nought, like models.ts. `role` says how each one drives.
export type Role =
  | "police"
  | "fire"
  | "medic"
  | "tow"
  | "van"
  | "cab"
  | "school"
  | "trash"
  | "sweeper"
  | "cones"
  | "plow"
export type Frame = {
  // From the front axle to the bumper ahead, and to the one behind, between the
  // axles, and half of the whole length.
  nose: number
  tail: number
  base: number
  half: number
  tint: number[]
}
const white = [0.96, 0.95, 0.97]
export const frames: Record<Role, Frame> = {
  police: { nose: 1.2, tail: 4.6, base: 3.4, half: 2.9, tint: white },
  fire: { nose: 1.8, tail: 7.7, base: 6, half: 4.7, tint: [0.77, 0.13, 0.23] },
  medic: { nose: 1.2, tail: 4.9, base: 3.7, half: 3, tint: white },
  tow: { nose: 1.2, tail: 9.9, base: 4, half: 5.2, tint: [0.9, 0.62, 0.2] },
  van: { nose: 1.2, tail: 4.9, base: 3.7, half: 3, tint: [0.45, 0.3, 0.24] },
  cab: { nose: 1, tail: 4, base: 3, half: 2.45, tint: [1, 0.77, 0.23] },
  school: { nose: 1.8, tail: 8.2, base: 6.2, half: 5, tint: [1, 0.71, 0.16] },
  trash: { nose: 1.7, tail: 6.8, base: 5, half: 4.2, tint: [0.25, 0.54, 0.4] },
  sweeper: { nose: 1.1, tail: 4, base: 2.8, half: 2.5, tint: white },
  cones: { nose: 1.2, tail: 4.9, base: 3.7, half: 3, tint: [0.97, 0.75, 0.83] },
  plow: { nose: 1.9, tail: 5.3, base: 3.8, half: 3.6, tint: [1, 0.63, 0.23] },
}
const ink = 0x1a1433,
  cream = 0xfff6ec,
  navy = 0x26407c,
  red = 0xc5203a,
  steel = 0x8f88a0,
  pale = 0xd7cfe6,
  glass = 0x2c3a66,
  amber = 0xffa03c,
  dark = 0x2a2838
export const tire = (x: number, z: number, r = 0.56): Bit[] => [
  [x, 0, z, 0.36, r * 2, r * 1.1, ink],
  [x, r * 0.45, z, 0.36, r * 1.1, r * 2, ink],
  [x, r * 0.18, z, 0.35, r * 1.64, r * 1.64, ink],
  [x, r * 0.6, z, 0.4, r * 0.8, r * 0.8, pale],
]
const four = (x: number, a: number, b: number, r?: number) =>
    [a, b].flatMap((z) => [...tire(-x, z, r), ...tire(x, z, r)]),
  lamps = (front: number, back: number, y: number, x = 0.86): Bit[] =>
    [-1, 1].flatMap((s): Bit[] => [
      [s * x, y, front, 0.42, 0.28, 0.1, 0xfff4cc, 0.8],
      [s * x, y + 0.06, back, 0.36, 0.34, 0.1, 0xff4a4a, 0.7],
    ]),
  // Red one side, blue the other.
  bar = (y: number, z: number, w = 1.4): Bit[] => [
    [0, y, z, w, 0.1, 0.42, ink],
    [-w * 0.28, y + 0.08, z, w * 0.4, 0.2, 0.36, 0xff4a4a, 0.55],
    [w * 0.28, y + 0.08, z, w * 0.4, 0.2, 0.36, 0x4a86ff, 0.55],
  ]
// What goes on top of an ordinary white sedan.
export const patrolKit: Bit[] = [
  ...bar(1.97, -0.35),
  [0, 1.11, 1.85, 0.9, 0.09, 1.5, navy],
  ...[-1, 1].flatMap((s): Bit[] => [
    [s * 1.112, 0.56, -0.3, 0.03, 0.5, 2.5, navy],
    [s * 1.112, 0.72, 1.7, 0.03, 0.16, 1.4, navy],
    [s * 1.112, 0.72, -2, 0.03, 0.16, 1, navy],
    // Six letters, near enough to read as a word.
    ...[0, 1, 2, 3, 4, 5].map((i): Bit => [
      s * 1.13,
      0.74,
      0.55 - i * 0.32,
      0.02,
      0.2,
      i === 3 ? 0.08 : 0.2,
      cream,
      0.2,
    ]),
  ]),
  [0, 0.94, -2.76, 1, 0.14, 0.03, navy],
  [0, 0.4, 2.86, 1.3, 0.5, 0.14, ink],
]
export const medicKit: Bit[] = [
  ...bar(2.94, 0.8, 1.7),
  ...[-1, 1].flatMap((s): Bit[] => [
    [s * 1.21, 1.35, -0.9, 0.03, 0.34, 3.9, red],
    [s * 1.22, 1.9, -1.1, 0.03, 0.72, 0.22, navy],
    [s * 1.22, 2.15, -1.1, 0.03, 0.22, 0.72, navy],
  ]),
  [0, 1.35, -2.9, 2.3, 0.3, 0.04, red],
  [0, 2, -2.9, 0.2, 0.62, 0.05, navy],
  [0, 2.2, -2.9, 0.62, 0.2, 0.05, navy],
]
export const coneKit: Bit[] = [
  // A giant cone, a menu, an awning and a window to lean out of.
  [0, 2.94, -0.9, 0.36, 0.3, 0.36, 0xd89a52],
  [0, 3.2, -0.9, 0.56, 0.3, 0.56, 0xd89a52],
  [0, 3.5, -0.9, 0.86, 0.36, 0.86, 0xffb3c8, 0.25],
  [0, 3.84, -0.9, 0.66, 0.26, 0.66, cream, 0.25],
  [0, 4.1, -0.9, 0.24, 0.22, 0.24, red, 0.4],
  [-1.2, 1.5, -0.9, 0.06, 0.8, 1.7, 0x5a3a52],
  [-1.3, 1.42, -0.9, 0.3, 0.08, 1.8, cream],
  ...[0, 1, 2, 3, 4].map((i): Bit => [
    -1.5,
    2.3,
    -1.7 + i * 0.4,
    0.7,
    0.08,
    0.4,
    i % 2 ? 0xff6f91 : cream,
  ]),
  [-1.21, 1, 0.5, 0.03, 0.9, 0.5, cream, 0.2],
]
export const tow: Bit[] = [
  ...four(1.04, 2, -2),
  [0, 0.5, -0.2, 2.1, 0.36, 6, dark],
  [0, 0.7, 1.9, 2.3, 0.86, 2, 0xe89a30],
  [0, 1.56, 1.6, 2.1, 0.8, 1.3, glass],
  [0, 2.36, 1.5, 2.14, 0.12, 1.3, 0xe89a30],
  [-0.4, 2.48, 1.4, 0.4, 0.2, 0.4, amber, 1],
  [0.4, 2.48, 1.4, 0.4, 0.2, 0.4, amber, 1],
  [0, 0.86, -1.4, 2.2, 0.3, 3, cream],
  [-0.9, 1.1, -1.4, 0.3, 0.5, 2.8, 0xe89a30],
  [0.9, 1.1, -1.4, 0.3, 0.5, 2.8, 0xe89a30],
  // The boom, and the hook on the end of it.
  [0, 1.1, -1.2, 0.3, 1.3, 0.3, steel],
  [0, 2.1, -2.2, 0.24, 0.24, 2.4, steel],
  [0, 0.9, -3.3, 0.08, 1.3, 0.08, ink],
  ...lamps(2.96, -3.06, 0.84),
]
export const school: Bit[] = [
  ...four(1.1, 3.1, -3.1, 0.62),
  [0, 0.5, -0.6, 2.5, 1.3, 8.8, 0xffb52a],
  [0, 1.8, -0.6, 2.44, 0.86, 8.7, glass],
  [0, 2.66, -0.6, 2.5, 0.3, 8.8, 0xffb52a],
  [0, 2.96, -0.6, 2.1, 0.1, 8.4, cream],
  // The nose.
  [0, 0.5, 4.2, 2.2, 1.2, 1.4, 0xffb52a],
  [0, 0.7, 4.93, 1.4, 0.6, 0.06, ink],
  [0, 1.8, 3.82, 2.2, 0.8, 0.06, 0x6f86b8],
  [0, 2.66, 3.84, 1.7, 0.24, 0.06, ink],
  ...[-1, 1].flatMap((s): Bit[] => [
    [s * 1.26, 0.9, -0.6, 0.03, 0.1, 8.7, ink],
    [s * 1.26, 1.4, -0.6, 0.03, 0.1, 8.7, ink],
    ...[-4.2, -3, -1.8, -0.6, 0.6, 1.8].flatMap((z, i): Bit[] => [
      [s * 1.24, 1.8, z + 0.6, 0.04, 0.86, 0.12, 0xffb52a],
      [s * 1.1, 1.84, z, 0.3, 0.36, 0.36, [red, 0x4a8a6e, 0x6a6aa0][i % 3]],
      [s * 1.1, 2.2, z, 0.28, 0.32, 0.32, i % 2 ? 0xffbe96 : 0xa0664c],
    ]),
    [s * 0.86, 2.7, 3.86, 0.24, 0.2, 0.08, 0xff4a4a, 0.8],
    [s * 0.86, 2.7, -5.02, 0.24, 0.2, 0.08, 0xff4a4a, 0.8],
  ]),
  // The sign on the driver's side.
  [1.34, 1.3, 1.9, 0.06, 0.6, 0.6, red, 0.3],
  ...lamps(4.95, -5.04, 0.9, 0.9),
]
export const trash: Bit[] = [
  ...four(1.1, 2.5, -2.5, 0.64),
  ...four(1.1, -1.2, -1.2, 0.64),
  [0, 0.6, 0, 2.2, 0.4, 7.6, dark],
  [0, 0.8, 3, 2.4, 1.1, 2, cream],
  [0, 1.9, 2.9, 2.3, 0.9, 1.7, glass],
  [0, 2.8, 2.8, 2.4, 0.14, 1.9, cream],
  [0, 1, -0.9, 2.5, 2.2, 5, 0x3f8a66],
  [0, 3.2, -0.9, 2.2, 0.2, 4.6, 0x2f6a4c],
  ...[-2.8, -1.5, -0.2, 1].map((z): Bit => [
    0,
    1,
    z,
    2.56,
    2.2,
    0.12,
    0x2f6a4c,
  ]),
  // Three arrows, roughly.
  ...[-1, 1].flatMap((s): Bit[] => [
    [s * 1.27, 1.9, -0.9, 0.03, 0.16, 0.9, cream],
    [s * 1.27, 2.1, -0.55, 0.03, 0.5, 0.16, cream],
    [s * 1.27, 2.1, -1.25, 0.03, 0.5, 0.16, cream],
    [s * 1.27, 2.5, -0.9, 0.03, 0.16, 0.5, cream],
  ]),
  [0, 0.9, -3.75, 2.4, 1.9, 0.8, 0x24483a],
  [0, 0.9, -4.1, 2, 0.5, 0.3, amber, 0.2],
  [0, 3.4, 2.6, 0.5, 0.2, 0.4, amber, 1],
  ...lamps(4.02, -4.18, 1),
]
export const sweeper: Bit[] = [
  ...four(0.86, 1.4, -1.4, 0.46),
  [0, 0.4, 0, 1.8, 0.4, 4.6, dark],
  [0, 0.8, 1.3, 1.9, 0.5, 1.9, cream],
  [0, 1.3, 1.3, 1.8, 1, 1.7, glass],
  [0, 2.3, 1.2, 1.9, 0.14, 1.8, cream],
  [0, 0.8, -1.1, 1.9, 1.5, 2.7, 0xf07a3c],
  [0, 1.1, -1.1, 1.93, 0.2, 2.72, cream],
  [0, 2.44, 1.2, 0.4, 0.22, 0.4, amber, 1],
  // Brushes.
  ...[-1, 1].flatMap((s): Bit[] => [
    [s * 1, 0.02, 0.4, 0.9, 0.2, 0.9, 0x5a4a3a],
    [s * 1, 0.02, 0.4, 0.64, 0.24, 1.1, 0x7a6a4a],
    [s * 1, 0.24, 0.4, 0.2, 0.4, 0.2, steel],
  ]),
  ...lamps(2.3, -2.48, 0.9, 0.7),
]
