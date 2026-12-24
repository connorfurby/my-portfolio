import type { Bit } from "./engine"
import { floatplane, jetpack as pack } from "./hulls"
import { wheel } from "./models"

// Things that leave the ground.
const ink = 0x1a1433,
  steel = 0x8f88a0,
  chrome = 0xcfd2e4,
  cream = 0xfff1e2,
  tan = 0x9a5a34,
  gold = 0xffd04a,
  dark = 0x2a2440
const both = (f: (s: 1 | -1) => Bit[]): Bit[] => [...f(1), ...f(-1)]
export const plane: Bit[] = floatplane
export const jetpack: Bit[] = pack
const HERON = 0x3f7ad8
export const heli: Bit[] = [
  [0, 0.7, 0.5, 1.5, 0.9, 2, HERON],
  [0, 0.86, 1.6, 1.2, 0.7, 0.5, HERON],
  [0, 1.5, 0.66, 1.4, 0.72, 1.6, 0x9fd0f0, 0.2],
  [0, 1.2, 1.56, 1.1, 0.6, 0.4, 0x9fd0f0, 0.2],
  [0, 2.2, 0.3, 1.2, 0.24, 1.7, HERON],
  [0, 1.1, -0.8, 1.2, 1, 0.9, HERON],
  [0, 1.5, -2.5, 0.42, 0.44, 3, HERON],
  [0, 1.5, -3.9, 0.12, 1.3, 0.7, cream],
  [0, 1.7, -3.5, 1.4, 0.08, 0.4, cream],
  [0, 1.2, 0.4, 1.54, 0.12, 2.06, cream],
  [0, 2.44, 0.1, 0.2, 0.34, 0.2, steel],
  ...both((s) => [
    [s * 0.86, 0, 0.3, 0.1, 0.1, 3, chrome],
    [s * 0.78, 0.08, 1, 0.07, 0.7, 0.07, chrome],
    [s * 0.78, 0.08, -0.5, 0.07, 0.7, 0.07, chrome],
  ]),
  [0, 0.7, 1.7, 0.24, 0.16, 0.1, 0xfff0be, 1],
  [0, 2.86, -4.1, 0.12, 0.1, 0.1, 0xff5454, 1],
]
export const blades: Bit[] = [
  [0, 0, 0, 6.8, 0.05, 0.26, ink],
  [0, 0, 0, 0.26, 0.05, 6.8, ink],
  [3.2, 0.005, 0, 0.36, 0.05, 0.27, gold],
  [-3.2, 0.005, 0, 0.36, 0.05, 0.27, gold],
]
export const fan: Bit[] = [
  [0, -1, 0, 0.18, 2, 0.06, ink],
  [0, -0.09, 0, 2, 0.18, 0.06, ink],
  [0, 0.86, 0.01, 0.19, 0.14, 0.06, gold],
  [0, -1, 0.01, 0.19, 0.14, 0.06, gold],
]
const WASP = 0xf0c22a
export const gyro: Bit[] = [
  // A garden chair with a rotor and a small fan pushing it along.
  [0, 0.5, 0.1, 0.24, 0.14, 2.8, ink],
  [0, 0.6, 1, 0.8, 0.5, 0.8, WASP],
  [0, 0.7, 1.5, 0.5, 0.34, 0.4, WASP],
  [0, 1.06, 1.16, 0.7, 0.5, 0.06, 0x9fd0f0, 0.25, 0, 0.5],
  [0, 0.64, 0.1, 0.62, 0.14, 0.6, tan],
  [0, 0.78, -0.18, 0.62, 0.7, 0.12, tan],
  [0, 0.6, -0.4, 0.14, 2.3, 0.14, WASP],
  [0, 2.86, -0.4, 0.3, 0.14, 0.3, steel],
  [0, 0.7, -0.8, 0.5, 0.5, 0.5, steel],
  [0, 0.6, -1.9, 0.1, 0.1, 1.5, WASP],
  [0, 0.6, -2.4, 0.08, 1.1, 0.6, WASP],
  [0, 0.7, -2.3, 1.2, 0.08, 0.5, WASP],
  ...wheel(0, 1.3, 0.24, 0.16),
  ...both((s) => [
    ...wheel(s * 0.86, -0.5, 0.26, 0.18),
    [s * 0.45, 0.44, -0.4, 0.8, 0.07, 0.12, ink],
  ]),
]
const DUSK = 0xe0463a
export const balloon: Bit[] = [
  [0, 0, 0, 1.6, 1.1, 1.6, 0xa9714e],
  [0, 0.96, 0, 1.74, 0.16, 1.74, tan],
  [0, 0.08, 0, 1.4, 0.8, 1.4, dark],
  ...both((s) =>
    both((q): Bit[] => [
      [s * 0.7, 1.1, q * 0.7, 0.06, 1.9, 0.06, ink],
      [s * 0.9, 2.9, q * 0.9, 0.06, 0.8, 0.06, ink],
    ]),
  ),
  [0, 2.3, 0, 0.5, 0.26, 0.5, steel],
  [0, 2.56, 0, 0.24, 0.36, 0.24, 0xffa03a, 1],
  // The envelope, in gores.
  ...Array.from({ length: 11 }, (_, i): Bit[] => {
    const t = (i + 0.5) / 11,
      r = 4.4 * Math.sin(Math.PI * (0.12 + t * 0.82)) ** 0.7,
      y = 3.6 + i * 0.78,
      ink_ = i % 3 === 1 ? cream : i % 3 === 2 ? gold : DUSK
    return [
      [0, y, 0, r * 2, 0.79, r * 1.3, ink_, 0.16],
      [0, y, 0, r * 1.3, 0.79, r * 2, ink_, 0.16],
      [0, y, 0, r * 1.7, 0.785, r * 1.7, ink_, 0.16],
    ]
  }).flat(),
]
const BREEZE = 0x3ac0a0
export const glider: Bit[] = [
  // A wing, some string, and a fan on somebody's back.
  ...Array.from({ length: 11 }, (_, i): Bit => {
    const u = (i - 5) / 5
    return [
      u * 4.1,
      6.4 - u * u * 1.5,
      -0.2,
      0.86,
      0.24,
      2 - Math.abs(u) * 0.8,
      i % 2 ? cream : BREEZE,
      0.2,
    ]
  }),
  ...both((s): Bit[] => [
    [s * 1, 1.7, -0.1, 0.03, 4.6, 0.03, ink],
    [s * 0.5, 1.7, -0.1, 0.03, 4.7, 0.03, ink],
  ]),
  [0, 0.5, -0.3, 0.7, 0.12, 0.7, dark],
  [0, 0.6, -0.62, 0.7, 0.8, 0.14, dark],
  [0, 0.8, -0.86, 0.5, 0.5, 0.34, steel],
  ...both((s) => [
    [s * 1.05, 0.5, -1.1, 0.07, 1.5, 0.07, BREEZE],
    [s * 0.5, 0.1, -1.1, 0.07, 0.5, 0.07, BREEZE],
    ...wheel(s * 0.7, -0.8, 0.24, 0.14),
  ]),
  [0, 0.4, -1.1, 2.1, 0.07, 0.07, BREEZE],
  [0, 2, -1.1, 2.1, 0.07, 0.07, BREEZE],
  ...wheel(0, 0.9, 0.24, 0.14),
  [0, 0.34, 0.3, 0.1, 0.08, 1.3, BREEZE],
]
export const coatsOf = {
  plane: 0xc5203a,
  jetpack: 0xc5203a,
  heli: HERON,
  gyro: WASP,
  balloon: DUSK,
  glider: BREEZE,
}
