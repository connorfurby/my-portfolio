// What fills the rooms that aren't shops: lobbies, banks, barbers, gyms and
// offices. Laid out from the back wall forward, like the shops are.
import type { Bit } from "./engine"
import type { Trade } from "./trades"

const { sin, cos } = Math
type Solid = [number, number, number, number]
const ink = 0x1a1624,
  oak = 0x7a4a30,
  honey = 0xa9714e,
  steel = 0x9a98a8,
  cream = 0xfff0dc,
  glass = 0xbfe0ff,
  leaf = 0x4f9e68

export function suite(
  t: Trade,
  w: number,
  l: number,
  h: number,
  back: number,
  tone: number,
  i: number,
): { bits: Bit[]; solids: Solid[] } {
  const bits: Bit[] = [],
    solids: Solid[] = [],
    plant = (x: number, z: number) => {
      bits.push(
        [x, 0, z, 0.7, 0.7, 0.7, 0xc8643c],
        [x, 0.7, z, 0.9, 0.7, 0.9, leaf],
        [x, 1.4, z, 0.6, 0.6, 0.6, 0x66b880],
      )
      solids.push([x, z, 0.9, 0.9])
    },
    couch = (x: number, z: number, face: number) => {
      // Its back is away from where it faces: 1 looks along +x.
      bits.push(
        [x, 0, z, 1.1, 0.5, 2.8, tone],
        [x - face * 0.45, 0.5, z, 0.3, 0.6, 2.8, tone, 0.05],
        [x, 0.5, z - 1.3, 1.1, 0.3, 0.25, tone],
        [x, 0.5, z + 1.3, 1.1, 0.3, 0.25, tone],
      )
      solids.push([x, z, 1.2, 2.9])
    }
  if (t === "hotel") {
    // A rug between two couches, keys on the wall, the lift doors.
    bits.push([0, 0.01, -2.2, w - 5, 0.04, 6.4, tone, 0.04])
    bits.push([0, 0.02, -2.2, w - 6, 0.05, 5.4, cream])
    couch(-w / 2 + 3.2, -2.2, 1)
    couch(w / 2 - 3.2, -2.2, -1)
    bits.push(
      [0, 0, -2.2, 1.7, 0.45, 1.7, honey],
      [0, 0.45, -2.2, 0.5, 0.4, 0.5, 0xf08a5a, 0.2],
    )
    solids.push([0, -2.2, 1.8, 1.8])
    for (let k = 0; k < 24; k++)
      bits.push([
        -2.75 + (k % 12) * 0.5,
        2.3 + Math.floor(k / 12) * 0.6,
        l / 2 - 0.16,
        0.36,
        0.42,
        0.1,
        (k * 7 + i) % 5 ? oak : 0xffd04a,
        (k * 7 + i) % 5 ? 0.05 : 0.4,
      ])
    for (const z of [1.6, 4])
      bits.push(
        [w / 2 - 0.1, 0, z, 0.14, 2.7, 1.8, steel, 0.1],
        [w / 2 - 0.2, 0, z, 0.06, 2.6, 0.05, ink],
        [w / 2 - 0.16, 2.85, z, 0.1, 0.2, 0.6, 0xff6a5a, 0.9],
      )
    for (const s of [-1, 1]) plant(s * (w / 2 - 1.1), -l / 2 + 1.4)
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 6.283
      bits.push([
        cos(a) * 1.1,
        h - 1.5,
        -2.2 + sin(a) * 1.1,
        0.22,
        0.34,
        0.22,
        0xffe2a8,
        1,
      ])
    }
    bits.push([0, h - 1.2, -2.2, 0.08, 1.2, 0.08, ink])
  } else if (t === "bank") {
    // Three windows, a roped line, and the vault standing open.
    for (const x of [-2.6, 0, 2.6])
      bits.push(
        [x, 1.7, back - 0.4, 1.9, 1.1, 0.06, glass, 0.3],
        [x - 1.1, 1.6, back, 0.12, 1.5, 1, oak],
        [x, 3, back - 0.3, 0.9, 0.3, 0.12, x ? 0x5ac08a : 0xff6a5a, 0.9],
      )
    for (const [x, z] of [
      [-2, -3.6],
      [-2, -0.6],
      [2, -3.6],
      [2, -0.6],
    ])
      bits.push(
        [x, 0, z, 0.4, 0.06, 0.4, ink],
        [x, 0, z, 0.1, 1.1, 0.1, 0xe0c060, 0.2],
      )
    for (const x of [-2, 2]) {
      bits.push([x, 0.86, -2.1, 0.09, 0.09, 3, tone, 0.1])
      solids.push([x, -2.1, 0.4, 3.4])
    }
    const vx = w / 2 - 0.3
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * 6.283
      bits.push([
        vx,
        1.6 + sin(a) * 1.35,
        2 + cos(a) * 1.35,
        0.5,
        0.62,
        0.62,
        steel,
        0.1,
      ])
    }
    bits.push(
      [vx + 0.1, 0.5, 2, 0.3, 2.4, 2.4, 0x6a6878],
      [vx - 0.2, 1.7, 2, 0.2, 0.16, 1.6, 0xe0c060, 0.2],
      [vx - 0.2, 1, 2, 0.2, 1.6, 0.16, 0xe0c060, 0.2],
    )
    solids.push([vx, 2, 0.9, 3.4])
    bits.push(
      [-w / 2 + 2, 0, 1.6, 1.8, 1.1, 2.8, honey],
      [-w / 2 + 1.6, 1.1, 1.6, 0.1, 0.8, 1.1, ink],
      [-w / 2 + 1.7, 1.2, 1.6, 0.05, 0.6, 0.9, 0x7addd6, 0.8],
    )
    solids.push([-w / 2 + 2, 1.6, 2, 3])
    plant(-w / 2 + 1.1, -l / 2 + 1.4)
  } else if (t === "salon") {
    // Chairs down both sides, each at its own lit mirror.
    for (const s of [-1, 1])
      for (const z of [-4.4, -1.4, 1.6]) {
        const m = s * (w / 2 - 0.16),
          c = s * (w / 2 - 2.1)
        bits.push(
          [m, 1.2, z, 0.1, 2.2, 1.7, 0xdff0ff, 0.5],
          [m - s * 0.4, 1, z, 0.7, 0.1, 1.9, oak],
          ...[-0.6, -0.2, 0.3].map((q, k): Bit => [
            m - s * 0.4,
            1.1,
            z + q,
            0.16,
            0.3 + k * 0.08,
            0.16,
            [0xfb829c, 0x7addd6, 0xffd04a][k],
            0.3,
          ]),
          ...[-0.95, 0.95].map((q): Bit => [
            m - s * 0.08,
            1.3,
            z + q,
            0.12,
            1.9,
            0.12,
            0xffe8c0,
            1,
          ]),
          [c, 0, z, 0.7, 0.12, 0.7, steel],
          [c, 0, z, 0.2, 0.7, 0.2, steel],
          [c, 0.7, z, 1, 0.26, 1, tone],
          [c - s * 0.44, 0.9, z, 0.22, 1, 0.9, tone],
          [c, 1.1, z - 0.5, 0.8, 0.12, 0.14, ink],
          [c, 1.1, z + 0.5, 0.8, 0.12, 0.14, ink],
        )
        solids.push([c, z, 1.2, 1.2], [m - s * 0.3, z, 0.9, 2])
      }
    // The pole by the door.
    for (let k = 0; k < 10; k++)
      bits.push([
        w / 2 - 0.9,
        1.1 + k * 0.16,
        -l / 2 + 0.7,
        0.34,
        0.16,
        0.34,
        [0xd8303f, cream, 0x3f7fc8, cream][k % 4],
        0.4,
      ])
  } else if (t === "gym") {
    // Treadmills at the window, a rack on one wall, mirrors on the other.
    for (const x of [-3, 0, 3]) {
      if (!x) continue
      bits.push(
        [x, 0, -4.6, 1.3, 0.24, 2.6, ink],
        [x, 0.24, -4.6, 0.95, 0.04, 2.4, 0x4a4858],
        [x - 0.55, 0.2, -5.7, 0.12, 1.5, 0.12, steel],
        [x + 0.55, 0.2, -5.7, 0.12, 1.5, 0.12, steel],
        [x, 1.6, -5.75, 1.2, 0.5, 0.14, ink],
        [x, 1.7, -5.66, 0.8, 0.3, 0.04, 0x7addd6, 0.9],
      )
      solids.push([x, -4.8, 1.4, 3])
    }
    for (let k = 0; k < 3; k++) {
      bits.push([-w / 2 + 0.5, 0.4 + k * 0.6, -0.4, 0.7, 0.08, 5, steel])
      for (let q = 0; q < 8; q++) {
        const z = -2.6 + q * 0.62
        bits.push(
          [-w / 2 + 0.5, 0.5 + k * 0.6, z - 0.14, 0.26, 0.3, 0.12, tone],
          [-w / 2 + 0.5, 0.6 + k * 0.6, z, 0.1, 0.1, 0.3, steel],
          [-w / 2 + 0.5, 0.5 + k * 0.6, z + 0.14, 0.26, 0.3, 0.12, tone],
        )
      }
    }
    solids.push([-w / 2 + 0.5, -0.4, 1, 5.2])
    bits.push([w / 2 - 0.1, 0.4, -0.6, 0.1, 3, 8, 0xdcecff, 0.4])
    // A bench and a loaded bar.
    bits.push(
      [1.6, 0, 0.4, 0.7, 0.55, 2.2, ink],
      [0.9, 0, 1.2, 0.12, 1.5, 0.12, steel],
      [2.3, 0, 1.2, 0.12, 1.5, 0.12, steel],
      [1.6, 1.45, 1.2, 3.4, 0.09, 0.09, steel, 0.2],
      ...[-1.4, -1.24, 1.24, 1.4].map((q): Bit => [
        1.6 + q,
        1.05,
        1.2,
        0.12,
        0.9,
        0.9,
        ink,
      ]),
    )
    solids.push([1.6, 0.8, 3.2, 2.6])
    for (let k = 0; k < 4; k++)
      bits.push([
        -1.9,
        0.02 + (k % 2) * 0,
        -1.8 + k * 1.1,
        1.7,
        0.05,
        0.7,
        [0x8f6bd8, 0x7addd6, 0xfb829c, 0xffd04a][k],
        0.1,
      ])
  } else {
    // Desks in two rows with their screens on, and a wall of paper.
    for (const s of [-1, 1])
      for (const z of [-3.8, -0.6]) {
        const x = s * (w / 2 - 3)
        bits.push(
          [x, 0.95, z, 2.8, 0.1, 1.4, honey],
          [x - 1.3, 0, z, 0.1, 0.95, 1.3, ink],
          [x + 1.3, 0, z, 0.1, 0.95, 1.3, ink],
          [x, 1.15, z - 0.3, 1.1, 0.72, 0.08, ink],
          [
            x,
            1.2,
            z - 0.25,
            1,
            0.6,
            0.04,
            [0x7addd6, 0xffd98a][s > 0 ? 0 : 1],
            0.8,
          ],
          [x + 0.9, 1.05, z + 0.2, 0.5, 0.12, 0.7, cream],
          [x, 0, z + 1.3, 0.8, 0.55, 0.8, tone],
          [x, 0.55, z + 1.65, 0.8, 0.8, 0.14, tone],
        )
        solids.push([x, z, 2.9, 1.5], [x, z + 1.35, 0.9, 0.9])
      }
    for (let k = 0; k < 18; k++)
      bits.push([
        -w / 2 + 0.12,
        1.4 + (k % 3) * 0.72,
        1.4 + Math.floor(k / 3) * 0.62,
        0.05,
        0.56,
        0.48,
        [cream, 0xffd98a, 0xbfe0ff, cream, 0xfb9cb0][(k * 3 + i) % 5],
        0.2,
      ])
    plant(w / 2 - 1.1, back - 0.6)
    plant(-w / 2 + 1.1, -l / 2 + 1.4)
  }
  return { bits, solids }
}
