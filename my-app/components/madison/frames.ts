// What holds the boards up: a chalkboard on an easel, a frame on a wall, a
// screen over a stage, a stone at the top of the hill and a raft on the lake.
// The Orpheum's marquee is in street.ts, and the video board in campus.ts.
import { tools, type Kit } from "./avenue"
import { ASPECT, boards } from "./spots"
import { LIFT } from "./ground"
const { atan2, PI, sin } = Math

export function buildBoards(k: Kit) {
  const { PLAIN, LIGHT, box, ring } = k
  const { sign } = tools(k)
  const INSIDE = 4
  for (const b of boards) {
    const w = b.wide,
      h = w / ASPECT / LIFT,
      // Local x runs along the board, and local z points out of it.
      turn = atan2(b.face[1], b.face[0]) - PI / 2
    // The middle of the panel is the origin, a finger's width behind the page.
    k.place(
      b.at[0] - b.face[0] * 0.02,
      b.at[2] - b.face[1] * 0.02,
      turn,
      b.at[1],
    )
    const rim = (
      t: number,
      d: number,
      rgb: number,
      kind = PLAIN,
      glow = 0.2,
    ) => {
      for (const q of [-1, 1]) {
        box(
          0,
          q > 0 ? h / 2 : -h / 2 - t,
          0,
          w + t * 2,
          t,
          d,
          rgb,
          rgb,
          kind,
          glow,
        )
        box((q * (w + t)) / 2, -h / 2, 0, t, h, d, rgb, rgb, kind, glow)
      }
    }
    const back = (rgb: number, kind = PLAIN, glow = 0.3, d = 0.2) =>
      box(0, -h / 2, -d / 2 - 0.02, w, h, d, rgb, rgb, kind, glow)
    if (b.id === "jobs") {
      back(0x1d3a34)
      rim(0.34, 0.4, 0x9a6238)
      box(0, -h / 2 - 0.5, 0.3, w * 0.9, 0.14, 0.5, 0x9a6238)
      for (const [q, c] of [
        [-0.3, 0xffffff],
        [-0.22, 0xffd166],
        [0.24, 0xf58ca0],
      ])
        box(w * q, -h / 2 - 0.36, 0.34, 0.5, 0.14, 0.14, c, c, PLAIN, 0.6)
      // Easel legs down to the paving.
      for (const q of [-1, 1]) {
        box(q * w * 0.42, -b.at[1], -0.3, 0.4, b.at[1], 0.4, 0x7a4a2c)
        box(q * w * 0.36, -b.at[1], -2.2, 0.3, b.at[1] - 1, 0.3, 0x6a3f28)
      }
      for (let i = 0; i <= 16; i++) {
        const t = i / 16
        box(
          (t - 0.5) * (w + 1),
          h / 2 + 0.75 - sin(t * PI) * 0.36,
          0.3,
          0.2,
          0.22,
          0.2,
          [0xffe5aa, 0xffb36a, 0xf58ca0][i % 3],
          0,
          LIGHT,
          1,
        )
      }
    }
    if (b.id === "projects") {
      back(0x17142a, INSIDE, 0, 0.12)
      rim(0.16, 0.24, 0xcfa96c, INSIDE)
      // Picture lights on arms over the top.
      for (const q of [-0.36, -0.12, 0.12, 0.36]) {
        box(w * q, h / 2 + 0.2, 0.5, 0.06, 0.06, 1, 0x4a4660, 0x4a4660, INSIDE)
        box(w * q, h / 2 + 0.12, 1, 1, 0.12, 0.2, 0xffe9c8, 0xffe9c8, LIGHT, 1)
      }
    }
    if (b.id === "education") {
      back(0x5a1a2c, PLAIN, 0.4, 0.5)
      rim(0.6, 1.3, 0xd8c6b0, PLAIN, 0.5)
      // A plinth, and a stone cap with the year the university opened.
      box(0, -h / 2 - 9, -0.2, w + 2, 8.5, 1.8, 0xa87a5c, 0xcdb79f, PLAIN, 0.4)
      box(0, h / 2 + 0.6, 0, w + 2.2, 0.36, 1.8, 0xe2d2bc, 0xe2d2bc, PLAIN, 0.5)
      box(0, h / 2 + 0.96, 0, 4.6, 1.2, 1.4, 0xd8c6b0, 0xe2d2bc, PLAIN, 0.5)
      sign("1848", 0, h / 2 + 1.24, 0.74, 0.12, 0x5a1a2c, [1, 0], PLAIN, 0.4)
      for (const q of [-1, 1])
        ring(
          q * (w / 2 + 0.7),
          h / 2 + 0.96,
          0,
          0.4,
          0.4,
          0.8,
          0xfff0c8,
          0xfff0c8,
          10,
          LIGHT,
          1,
        )
    }
    if (b.id === "leadership") {
      back(0x18122c, PLAIN, 0.3, 0.4)
      rim(0.22, 0.5, 0x2a2140)
      // A heart in lights until the slides come on.
      const nx = 26,
        ny = 13
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const u = (i - (nx - 1) / 2) / 5.2,
            v = (j - 5.4) / 5,
            on = (u * u + v * v - 1) ** 3 - u * u * v ** 3 < 0
          box(
            ((i + 0.5) / nx - 0.5) * w,
            ((j + 0.1) / ny - 0.5) * h,
            0.03,
            (w / nx) * 0.8,
            (h / ny) * 0.8,
            0.04,
            on ? 0xff3a58 : (i + j) % 2 ? 0x4a2a8a : 0x3a2070,
            undefined,
            LIGHT,
            1,
          )
        }
      // A truss either side.
      for (const q of [-1, 1])
        for (let j = 0; j < 9; j++) {
          const y = -h / 2 - 3.4 + j * 1
          box(q * (w / 2 + 0.55), y, -0.2, 0.5, 0.1, 0.5, 0xa49cb8)
          for (const s of [-0.22, 0.22])
            box(q * (w / 2 + 0.55) + s, y, -0.2 + s, 0.08, 1, 0.08, 0x8a82a0)
        }
    }
    if (b.id === "skills") {
      // Another panel of the wall, so the route reads as part of it.
      back(0xd2cbd8, INSIDE, 0, 0.3)
      rim(0.12, 0.3, 0x8a8494, INSIDE)
      for (const x of [-0.46, 0.46])
        for (const y of [-0.42, 0.42])
          ring(w * x, h * y, 0.2, 0.2, 0.2, 0.2, 0xc8c2ce, 0xc8c2ce, 8, INSIDE)
    }
    if (b.id === "contact") {
      back(0x14203c, PLAIN, 0.3, 0.3)
      rim(0.4, 0.6, 0xa86a40, PLAIN, 0.3)
      const deck = -b.at[1] / LIFT + 0.6
      // Planks over barrels, two posts, and lanterns at the corners.
      for (let i = 0; i < 14; i++)
        box(
          (i - 6.5) * 1.02,
          deck,
          0.6,
          0.94,
          0.3,
          6,
          i % 2 ? 0x9a6a48 : 0x8a5c40,
        )
      for (const x of [-5.6, -1.9, 1.9, 5.6])
        for (const z of [-1.4, 2.6])
          ring(x, deck - 1.2, z, 0.9, 0.9, 1.2, 0x3a5a8c, 0, 10, PLAIN, 0.2)
      for (const q of [-1, 1]) {
        box(
          q * (w / 2 + 0.6),
          deck,
          -0.1,
          0.5,
          h / 2 - deck + 0.9,
          0.5,
          0x7a4a34,
        )
        box(q * 6.4, deck + 0.3, 3, 0.16, 1.8, 0.16, 0x4a3a40)
        box(q * 6.4, deck + 2, 3, 0.6, 0.7, 0.6, 0xffd89a, 0xffb36a, LIGHT, 1)
        // Two red Terrace chairs' worth of company: a cooler and a tackle box.
        box(
          q * 3.4,
          deck + 0.3,
          2.4,
          1.1,
          0.7,
          0.8,
          q > 0 ? 0xc5203a : 0x3f8a5e,
        )
      }
      ring(-5.4, deck + 1, 2.2, 0.62, 0.62, 0.16, 0xfff0e0, 0, 14, PLAIN, 0.5)
      for (let i = 0; i <= 14; i++) {
        const t = i / 14
        box(
          (t - 0.5) * (w + 1.2),
          h / 2 + 1 - sin(t * PI) * 0.34,
          0.3,
          0.2,
          0.22,
          0.2,
          [0xffe5aa, 0xffb36a, 0x9adcf0][i % 3],
          0,
          LIGHT,
          1,
        )
      }
    }
  }
  k.reset()
}
