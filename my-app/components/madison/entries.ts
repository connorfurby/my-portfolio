import type { Kit } from "./avenue"
import { drawn } from "./signboards"

// The front doors of the six buildings that open from museums.ts, so there is
// something to walk up to. Local z runs back into the wall, and everything here
// stands a little proud of it.
const { PI, abs } = Math
const INK = 0x2a2440,
  STEEL = 0x9a9cb4,
  WHITE = 0xfff4e4,
  RED = 0xc5203a
type Front = {
  at: [number, number]
  // Which way it faces: nought is north, a quarter turn is east.
  turn: number
  name: string
  wide: number
  tall: number
  doors: number
  band: number
  ink: number
  jamb: number
  px: number
  icon?: string
  // Colors for a pair of banners either side.
  flags?: [number, number]
}
const fronts: Front[] = [
  // The way in to everything found around the city.
  {
    at: [-1194, 84],
    turn: -PI / 2,
    name: "CITY COLLECTION",
    wide: 12.6,
    tall: 3.4,
    doors: 2,
    band: 0x3a2f6a,
    ink: 0xffe0a0,
    jamb: 0xe8dcc8,
    px: 0.18,
    icon: "star",
    flags: [0xc5203a, 0x1c7a78],
  },
  {
    at: [-1767, 446],
    turn: PI / 2,
    name: "GEOLOGY MUSEUM",
    wide: 15,
    tall: 3.5,
    doors: 2,
    band: 0x4a3a34,
    ink: 0xffd9a0,
    jamb: 0xb09a80,
    px: 0.21,
    icon: "tusks",
    flags: [0xc5203a, 0x3f7a6a],
  },
  {
    at: [-167.2, -33.2],
    turn: PI * 0.75,
    name: "VETERANS MUSEUM",
    wide: 14.6,
    tall: 3.4,
    doors: 2,
    band: 0x1f2f58,
    ink: 0xf6e6c8,
    jamb: 0xc8b49a,
    px: 0.2,
    icon: "star",
    flags: [0x1f2f58, 0x9a2f3c],
  },
  {
    at: [-1946, 164.8],
    turn: 0,
    name: "DISCOVERY",
    wide: 12,
    tall: 3.8,
    doors: 3,
    band: 0x22303a,
    ink: 0xa8f0dc,
    jamb: 0xe8dcc8,
    px: 0.24,
    icon: "fern",
  },
  {
    at: [-2406, -32.2],
    turn: 0,
    name: "BABCOCK DAIRY STORE",
    wide: 15,
    tall: 3.2,
    doors: 2,
    band: RED,
    ink: WHITE,
    jamb: 0xf2e6d0,
    px: 0.165,
    icon: "cone",
    flags: [0xffcf4a, 0x6ab8ea],
  },
  {
    at: [-2292, 672],
    turn: PI / 2,
    name: "FIELD HOUSE",
    wide: 12,
    tall: 3.8,
    doors: 3,
    band: 0x7a2430,
    ink: 0xffe2b0,
    jamb: 0xd8c0a0,
    px: 0.24,
    icon: "volley",
    flags: [RED, RED],
  },
]
fronts.push({
  at: [-1323.8, -195],
  turn: -PI / 2,
  name: "UNION THEATER",
  wide: 13,
  tall: 3.6,
  doors: 3,
  band: 0x6a2434,
  ink: 0xffd9a0,
  jamb: 0xe0c8a4,
  px: 0.22,
  icon: "masks",
  flags: [0xc5203a, 0xe0aa4a],
})
export function buildEntries(k: Kit) {
  const { box, quad, height, letters, PLAIN, LIGHT } = k
  for (let n = 0; n < fronts.length; n++) {
    const f = fronts[n],
      [x, z] = f.at,
      w = f.wide
    k.place(x, z, f.turn, height(x, z) + 0.12)
    const each = 2.2,
      span = f.doors * each
    // A step, a stone surround, and the doors in it.
    box(0, -0.3, -1.4, span + 3, 0.34, 3.4, 0xb8a898, 0xc8b8a4)
    for (const s of [-1, 1])
      box(s * (span / 2 + 0.45), 0, -0.4, 0.9, f.tall, 1.3, f.jamb)
    box(0, 0, -0.1, span, f.tall, 0.5, INK)
    for (let i = 0; i < f.doors; i++) {
      const a = (i - (f.doors - 1) / 2) * each
      for (const s of [-0.5, 0.5]) {
        box(a + s, 0.12, -0.4, 0.86, f.tall - 0.8, 0.1, STEEL)
        box(
          a + s,
          0.3,
          -0.46,
          0.68,
          f.tall - 1.16,
          0.06,
          0xffd9a0,
          0xffd9a0,
          LIGHT,
          0.75,
        )
        box(a + s * 0.3, 1.1, -0.56, 0.07, 0.7, 0.07, INK)
      }
      box(
        a,
        f.tall - 0.62,
        -0.42,
        each - 0.3,
        0.4,
        0.1,
        0xffe5aa,
        0,
        LIGHT,
        0.8,
      )
    }
    // The canopy, thin and lit from below, with the name standing on its face.
    // The name and its picture share the sign, whatever size that makes them.
    const mark = f.icon ? f.px * 6 : 0,
      px_ = Math.min(f.px, (w - mark - 1.4) / (f.name.length * 4)),
      tall = px_ * 6 + 0.6
    box(0, f.tall, -0.9, w, 0.3, 2.6, f.jamb, f.jamb)
    box(0, f.tall - 0.05, -1, w - 1, 0.06, 1.8, 0xffe5aa, 0, LIGHT, 0.8)
    box(0, f.tall + 0.3, -0.7, w, tall, 0.5, f.band, f.band, PLAIN, 0.35)
    box(0, f.tall + 0.3 + tall, -0.7, w + 0.2, 0.14, 0.7, f.jamb, f.jamb)
    letters(
      f.name,
      -mark / 2,
      f.tall + 0.3 + tall / 2,
      -0.98,
      px_,
      f.ink,
      0,
      LIGHT,
    )
    if (f.icon) {
      // Its picture, at the end of the name.
      const px = tall / 10.5,
        cx = w / 2 - px * 5.4,
        y = f.tall + 0.3 + tall / 2 + px * 4.5
      drawn(f.icon).forEach(([row, from, long, rgb]) => {
        const a = cx - (from - 4.5) * px,
          b = a - long * px,
          t = y - row * px
        quad(
          [a, t - px, -0.99],
          [b, t - px, -0.99],
          [b, t, -0.99],
          [a, t, -0.99],
          rgb,
          PLAIN,
          0.7,
        )
      })
    }
    for (const s of f.flags ? [-1, 1] : []) {
      const a = s * (w / 2 + 0.9),
        c = f.flags![s < 0 ? 0 : 1]
      box(a, f.tall + 2.6, -0.8, 0.1, 0.1, 1.4, INK)
      box(a, f.tall - 0.6, -0.85, 0.1, 3.2, 1.1, c, c, PLAIN, 0.4)
      box(a, f.tall + 0.3, -0.85, 0.13, 0.5, 0.7, WHITE, WHITE, PLAIN, 0.6)
    }
    // Planters by the step, off to the sides so nobody has to go round them.
    for (const s of [-1, 1]) {
      const a = s * (span / 2 + 2.4)
      if (abs(a) > w / 2) continue
      box(a, 0, -1.6, 1.1, 0.7, 1.1, 0x9a8878, 0x4a3a34)
      box(a, 0.7, -1.6, 0.9, 0.7, 0.9, 0x3f8a50, 0x5aa85a)
      box(a + 0.2, 1.3, -1.7, 0.3, 0.24, 0.3, 0xff9ac0, 0xff9ac0)
    }
    k.reset()
  }
}
