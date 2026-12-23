import type { Bit } from "./engine"
// The ice boat and its sail, on their own so the page can have a boat without
// loading the whole town to get it.
const { sin, PI, floor } = Math
const ink = 0x1a1433,
  white = 0xfff6ec,
  pale = 0xd7cfe6,
  red = 0xc5203a,
  navy = 0x26407c,
  steel = 0x8f88a0,
  wood = 0x8a5238
// A triangle standing on its side, in steps: sails, fins, roofs.
export const sheet = (
  x: number,
  y: number,
  z: number,
  h: number,
  long: number,
  c: (q: number) => number,
  steps = 12,
  thick = 0.09,
): Bit[] =>
  Array.from({ length: steps }, (_, i) => {
    const w = long * (1 - i / steps) + (long > 0 ? 0.12 : -0.12)
    return [
      x,
      y + (h * i) / steps,
      z + w / 2,
      thick,
      h / steps + 0.005,
      Math.abs(w),
      c(i / steps),
    ]
  })

export const iceHull: Bit[] = [
  [0, 0.7, 0, 0.9, 0.5, 7, red],
  [0, 0.74, 3.9, 0.56, 0.4, 1.4, red],
  [0, 0.8, 4.8, 0.3, 0.3, 0.8, white],
  [0, 1.18, -0.4, 0.92, 0.06, 5, white],
  [0, 1.14, -1.8, 0.66, 0.16, 1.7, ink],
  [0, 0.6, -1, 7.4, 0.18, 0.62, wood],
  ...[-3.6, 3.6].flatMap((x): Bit[] => [
    [x, 0.2, -1, 0.34, 0.44, 0.7, wood],
    [x, 0, -1, 0.1, 0.24, 2, pale],
  ]),
  [0, 0, 4.4, 0.1, 0.8, 0.2, steel],
  [0, 0, 4.4, 0.1, 0.24, 1.3, pale],
  [0, 1.2, 1, 0.2, 12.6, 0.22, 0xd8c2a0],
  [0, 2.3, -1.6, 0.16, 0.16, 5.2, 0xd8c2a0],
  ...sheet(0, 2.5, 0.86, 10.8, -5, (q) =>
    q < 0.1 ? red : floor(q * 12) % 3 ? white : 0xe4e8f4,
  ).map((p): Bit => [
    p[0] + sin(((p[1] - 2.5) / 11) * PI) * 0.3,
    p[1],
    p[2],
    p[3],
    p[4],
    p[5],
    p[6],
    0,
    0.05,
  ]),
  [0.34, 7, -0.7, 0.04, 1, 0.9, navy],
]
