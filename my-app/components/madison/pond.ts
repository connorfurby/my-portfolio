import type { Bit } from "./engine"
import type { P2 } from "./play"
import type { bag } from "./play"
import { RINK } from "./bakke"

// A sheet of ice somebody cleared on the lake: the same size as the one at the
// Bakke, with banks of shoveled snow where its boards would be.
export const ICE = 0.2
const { sin, cos, PI, abs, sign, max, min } = Math
export function onLake(spot?: P2) {
  return spot ? { ...RINK, x: spot[0], z: spot[1] } : RINK
}
const bend = 7.4
export function clearIce(kit: ReturnType<typeof bag>, [x, z]: P2) {
  const { w, d } = RINK,
    bits: Bit[] = []
  // The ice, stepped in at the corners, with a paler patch or two in it.
  for (let i = 0; i < 12; i++) {
    const v = -d + ((i + 0.5) / 12) * d * 2,
      over = max(0, abs(v) - (d - bend)),
      half = w - bend + Math.sqrt(max(0, bend * bend - over * over))
    bits.push([
      0,
      -0.7,
      v,
      half * 2,
      0.86,
      (d * 2) / 12,
      i % 3 ? 0x8fbfe2 : 0x84b4da,
      0.12,
    ])
  }
  const line = (a: number, b: number, l: number, q: number, ink: number) =>
    bits.push([a, 0.165, b, l, 0.012, q, ink, 0.3])
  line(0, 0, 0.3, d * 2 - 0.6, 0xe0405a)
  for (const s of [-1, 1]) {
    line(s * 8.5, 0, 0.3, d * 2 - 0.6, 0x3f7ac8)
    line(s * 26.7, 0, 0.14, d * 1.5, 0xe0405a)
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2
    bits.push([
      cos(a) * 4.4,
      0.165,
      sin(a) * 4.4,
      1.2,
      0.012,
      0.12,
      0x3f7ac8,
      0.3,
      -a + PI / 2,
    ])
  }
  // Snow, thrown up all the way round.
  const n = 84
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2,
      u = min(1, abs(cos(a)) * 1.5) * sign(cos(a)),
      v = min(1, abs(sin(a)) * 1.5) * sign(sin(a)),
      cut = max(0, abs(u) + abs(v) - 1.66) * 3.4,
      s = 1 + ((i * 37) % 11) / 13
    bits.push([
      u * (w + 0.9) - sign(u) * cut,
      -0.2,
      v * (d + 0.9) - sign(v) * cut,
      2.4 + s * 0.5,
      0.45 + s * 0.42,
      1.6 + s * 0.3,
      i % 4 ? 0xf6faff : 0xe2ecf8,
      0.2,
      i * 1.7,
    ])
  }
  // A bench made of a plank, and the shovels that did it.
  bits.push([-9, 0, d + 3.4, 4.4, 0.5, 0.5, 0x8a6248])
  for (const i of [0, 1])
    bits.push(
      [4 + i * 1.3, 0.2, d + 1.8, 0.09, 1.7, 0.09, 0xb08a60],
      [4 + i * 1.3, 0.2, d + 1.8, 0.7, 0.6, 0.12, i ? 0x2f74c0 : 0xc5203a],
    )
  kit.make(bits).at(x, 0, z)
}
