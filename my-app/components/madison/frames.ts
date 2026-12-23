// What holds the boards up: a chalkboard on an easel, a frame on a wall, a
// screen over a stage, a stone at the top of the hill and a raft on the lake.
// The Orpheum's marquee is in street.ts, and the video board in campus.ts.
// A phone gets its own set, tall instead of wide, because a page that size can't
// sit on a wide board without hanging off it.
import { tools, type Kit } from "./avenue"
import { ASPECT, boards, TALL } from "./spots"
import { LIFT } from "./ground"
const { atan2, PI, sin } = Math

export function buildBoards(k: Kit) {
  k.fit("wide", () => wide(k))
  k.fit("tall", () => tall(k))
  k.reset()
}
function wide(k: Kit) {
  const { PLAIN, LIGHT, box, ring } = k
  const { sign } = tools(k)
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
}
const INSIDE = 4
function tall(k: Kit) {
  const { PLAIN, LIGHT, box, ring } = k
  const { sign } = tools(k)
  for (const b of boards) {
    const w = b.tall.wide,
      h = w / TALL / LIFT,
      top = h / 2,
      foot = -h / 2,
      ground = -(b.tall.y / LIFT)
    k.place(
      b.at[0] - b.face[0] * 0.02,
      b.at[2] - b.face[1] * 0.02,
      atan2(b.face[1], b.face[0]) - PI / 2,
      b.tall.y,
    )
    // A border of one thickness, a solid back, and a second lip outside that.
    const rim = (
      t: number,
      d: number,
      rgb: number,
      kind = PLAIN,
      glow = 0.3,
    ) => {
      const y = t / LIFT
      box(0, top, 0, w + t * 2, y, d, rgb, rgb, kind, glow)
      box(0, foot - y, 0, w + t * 2, y, d, rgb, rgb, kind, glow)
      for (const q of [-1, 1])
        box((q * (w + t)) / 2, foot, 0, t, h, d, rgb, rgb, kind, glow)
    }
    const back = (rgb: number, kind = PLAIN, glow = 0.3, d = 0.3) =>
      box(0, foot, -d / 2 - 0.02, w, h, d, rgb, rgb, kind, glow)
    // Bulbs all the way round, `gap` metres apart.
    const bulbs = (
      out: number,
      z: number,
      gap: number,
      size: number,
      tints: number[],
    ) => {
      const nx = Math.round((w + out * 2) / gap),
        ny = Math.round((h * LIFT + out * 2) / gap)
      const bulb = (x: number, y: number, i: number) =>
        box(
          x,
          y - size / LIFT / 2,
          z,
          size,
          size / LIFT,
          size * 0.6,
          tints[i % tints.length],
          0,
          LIGHT,
          1,
        )
      for (let i = 0; i <= nx; i++)
        for (const q of [-1, 1])
          bulb((i / nx - 0.5) * (w + out * 2), q * (top + out / LIFT), i)
      for (let i = 1; i < ny; i++)
        for (const q of [-1, 1])
          bulb(
            q * (w / 2 + out),
            (i / ny - 0.5) * (h + (out * 2) / LIFT),
            i + (q > 0 ? 1 : 0),
          )
    }
    // A string of party lights slung over the top.
    const string = (from: number, tints: number[]) => {
      for (let i = 0; i <= 12; i++) {
        const t = i / 12
        box(
          (t - 0.5) * (w + 1),
          top + from - sin(t * PI) * 0.4,
          0.3,
          0.2,
          0.18,
          0.2,
          tints[i % tints.length],
          0,
          LIGHT,
          1,
        )
      }
    }
    if (b.id === "internships") {
      // A poster case down the front of the marquee, stepped at the top like
      // everything else from 1927.
      back(0x3a1020, PLAIN, 0.3, 1)
      box(0, foot + 0.12, 0, w - 0.3, h - 0.24, 0.02, 0xfff0d2, 0, LIGHT, 0.85)
      rim(0.42, 0.6, 0x7a1a2c, PLAIN, 0.5)
      rim(0.1, 0.72, 0xe2b45c, PLAIN, 0.8)
      bulbs(0.27, 0.36, 0.42, 0.17, [0xffe5aa, 0xfff6d8])
      ;[w * 0.84, w * 0.6, w * 0.36].forEach((x, i) => {
        box(0, top + 0.32 + i * 0.4, -0.1, x, 0.4, 0.6, 0x7a1a2c, 0xe2b45c)
        box(
          0,
          top + 0.62 + i * 0.4,
          0.02,
          x,
          0.09,
          0.62,
          0xe2b45c,
          0,
          LIGHT,
          0.8,
        )
      })
    }
    if (b.id === "jobs") {
      back(0x1d3a34)
      rim(0.34, 0.44, 0x9a6238, PLAIN, 0.4)
      rim(0.07, 0.52, 0xc98a54, PLAIN, 0.5)
      // The chalk ledge, and the easel it all leans on.
      box(0, foot - 0.42, 0.4, w * 0.96, 0.14, 0.6, 0xb0743f)
      for (const [q, c] of [
        [-0.3, 0xffffff],
        [-0.19, 0xffd166],
        [0.24, 0xf58ca0],
      ])
        box(w * q, foot - 0.28, 0.44, 0.44, 0.12, 0.14, c, c, PLAIN, 0.6)
      box(w * 0.38, foot - 0.28, 0.44, 0.7, 0.2, 0.3, 0x5a4a66)
      for (const q of [-1, 1]) {
        box(q * w * 0.4, ground, -0.4, 0.36, top - ground + 0.7, 0.3, 0x7a4a2c)
        box(q * w * 0.3, ground, -2, 0.28, top - ground - 2, 0.28, 0x5e3824)
      }
      box(0, top + 0.5, -0.36, w * 0.92, 0.22, 0.34, 0x7a4a2c)
      string(1.05, [0xffe5aa, 0xffb36a, 0xf58ca0])
    }
    if (b.id === "projects") {
      back(0x17142a, INSIDE, 0, 0.14)
      rim(0.22, 0.26, 0x7a4a34, INSIDE)
      rim(0.06, 0.32, 0xe2b45c, INSIDE)
      for (const q of [-0.28, 0.28]) {
        box(w * q, top + 0.36, 0.5, 0.07, 0.06, 1, 0x4a4660, 0x4a4660, INSIDE)
        box(w * q, top + 0.26, 1, 1.4, 0.13, 0.22, 0xffe9c8, 0xffe9c8, LIGHT, 1)
      }
    }
    if (b.id === "honors") {
      // A column of screen down the middle of the video board.
      back(0x1a0810, PLAIN, 0.2, 0.8)
      rim(0.55, 1.2, 0x2a2140, PLAIN, 0.4)
      rim(0.14, 1.4, 0xe0384a, LIGHT, 0.9)
      box(0, top + 0.42, 0, w + 1.6, 0.7, 1.6, 0x3a2f4e, 0x4a4468)
      for (let i = -3; i <= 3; i++)
        box(i * 1.6, top + 1.12, 0.5, 0.9, 0.5, 0.5, 0xfff6d8, 0, LIGHT, 1)
    }
    if (b.id === "leadership") {
      back(0x18122c, PLAIN, 0.3, 0.5)
      rim(0.24, 0.6, 0x2a2140, PLAIN, 0.4)
      rim(0.07, 0.68, 0xb07aff, LIGHT, 0.9)
      // A heart in lights until the slides come on.
      const nx = 16,
        ny = 24
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const u = (i - (nx - 1) / 2) / 5.6,
            v = (j - 11) / 6,
            on = (u * u + v * v - 1) ** 3 - u * u * v ** 3 < 0
          box(
            ((i + 0.5) / nx - 0.5) * w,
            ((j + 0.1) / ny - 0.5) * h,
            0.01,
            (w / nx) * 0.8,
            (h / ny) * 0.8,
            0.02,
            on ? 0xff3a58 : (i + j) % 2 ? 0x4a2a8a : 0x3a2070,
            undefined,
            LIGHT,
            1,
          )
        }
      // Truss up both sides and across, with cans hung from it.
      const side = w / 2 + 0.62
      for (const q of [-1, 1])
        for (let y = ground; y < top + 0.8; y += 0.8) {
          box(q * side, y, -0.2, 0.52, 0.08, 0.5, 0xa49cb8)
          for (const s of [-0.22, 0.22])
            box(q * side + s, y, -0.2 + s, 0.08, 0.8, 0.08, 0x8a82a0)
        }
      for (const y of [0.5, 0.9])
        box(0, top + y, -0.2, side * 2 + 0.5, 0.08, 0.4, 0xa49cb8)
      ;[0xff4a68, 0xffd166, 0x7cf0d8, 0xb07aff].forEach((c, i) => {
        box((i - 1.5) * w * 0.27, top + 0.24, 0.24, 0.42, 0.34, 0.5, 0x2a2438)
        box(
          (i - 1.5) * w * 0.27,
          top + 0.27,
          0.5,
          0.3,
          0.26,
          0.06,
          c,
          0,
          LIGHT,
          1,
        )
      })
    }
    if (b.id === "education") {
      // One tall stone, like the markers along the hill.
      back(0x5a1a2c, PLAIN, 0.4, 0.8)
      rim(0.62, 1.4, 0xcdb79f, PLAIN, 0.5)
      rim(0.1, 1.5, 0xe2c08a, PLAIN, 0.7)
      box(
        0,
        foot - 0.95,
        -0.1,
        w + 2.2,
        0.48,
        1.9,
        0xb39c84,
        0xd8c6b0,
        PLAIN,
        0.5,
      )
      box(
        0,
        ground - 3,
        -0.1,
        w + 2.8,
        foot - 0.95 - ground + 3,
        2.3,
        0xa08a78,
        0xcdb79f,
        PLAIN,
        0.4,
      )
      box(0, top + 0.47, 0, w + 1.9, 0.34, 1.8, 0xe2d2bc, 0xe2d2bc, PLAIN, 0.5)
      box(0, top + 0.81, 0, w * 0.66, 0.5, 1.6, 0xd8c6b0, 0xe2d2bc, PLAIN, 0.5)
      box(0, top + 1.31, 0, w * 0.4, 0.4, 1.4, 0xd8c6b0, 0xe2d2bc, PLAIN, 0.5)
      sign("1848", 0, top + 1.06, 0.62, 0.12, 0x5a1a2c, [1, 0], PLAIN, 0.4)
      for (const q of [-1, 1]) {
        const x = q * (w / 2 + 0.66)
        ring(
          x,
          top + 0.81,
          0,
          0.36,
          0.36,
          0.66,
          0xfff0c8,
          0xfff0c8,
          10,
          LIGHT,
          1,
        )
      }
    }
    if (b.id === "about") {
      // The television stood on its end, rabbit ears and all.
      back(0x14121e, INSIDE, 0, 0.05)
      rim(0.045, 0.07, 0x26222e, INSIDE)
      rim(0.012, 0.09, 0x4a4660, INSIDE)
      box(0, foot - 0.08, 0, 0.42, 0.05, 0.3, 0x3a3644, 0x4a4660, INSIDE)
      box(
        w * 0.42,
        foot - 0.028,
        0.045,
        0.02,
        0.015,
        0.02,
        0x7cf08a,
        0,
        LIGHT,
        1,
      )
      for (const q of [-1, 1])
        for (let i = 0; i < 9; i++)
          box(
            q * (0.02 + i * 0.028),
            top + 0.04 + i * 0.026,
            -0.04,
            0.02,
            0.034,
            0.02,
            0xb8b4c4,
            0xb8b4c4,
            INSIDE,
          )
    }
    if (b.id === "tools") {
      back(0x14121e, INSIDE, 0, 0.04)
      rim(0.028, 0.06, 0x1c1a28, INSIDE)
      box(0, top + 0.02, 0.01, 0.07, 0.03, 0.05, 0x3a3644, 0x3a3644, INSIDE)
      box(0, foot - 0.09, -0.06, 0.09, 0.1, 0.06, 0x8a8490, 0x8a8490, INSIDE)
      box(0, foot - 0.1, -0.02, 0.36, 0.02, 0.24, 0x8a8490, 0xa49cb0, INSIDE)
    }
    if (b.id === "skills") {
      back(0xd2cbd8, INSIDE, 0, 0.4)
      rim(0.26, 0.5, 0x5a5468, INSIDE)
      rim(0.06, 0.56, 0xc8283c, INSIDE)
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          ring(
            x * (w / 2 + 0.13),
            y * (top + 0.1) - 0.06,
            0.28,
            0.1,
            0.1,
            0.12,
            0xc8c2ce,
            0xc8c2ce,
            8,
            INSIDE,
          )
    }
    if (b.id === "contact") {
      back(0x6a4028, PLAIN, 0.3, 0.3)
      box(0, foot + 0.2, 0, w - 0.5, h - 0.4, 0.02, 0xffeccc, 0, LIGHT, 0.75)
      rim(0.36, 0.6, 0xa86a40, PLAIN, 0.4)
      rim(0.08, 0.7, 0xd89a64, PLAIN, 0.5)
      const deck = ground + 0.6
      for (let i = 0; i < 12; i++)
        box(
          (i - 5.5) * 0.92,
          deck,
          1.4,
          0.85,
          0.3,
          7,
          i % 2 ? 0x9a6a48 : 0x8a5c40,
        )
      for (const x of [-4.4, 0, 4.4])
        for (const z of [-1, 3.6])
          ring(x, deck - 1.2, z, 0.9, 0.9, 1.2, 0x3a5a8c, 0, 10, PLAIN, 0.2)
      for (const q of [-1, 1]) {
        const x = q * (w / 2 + 0.56)
        box(x, deck, -0.2, 0.42, top - deck + 0.9, 0.42, 0x7a4a34)
        ring(
          x,
          top + 0.9,
          -0.2,
          0.26,
          0.26,
          0.3,
          0xffd89a,
          0xffb36a,
          8,
          LIGHT,
          1,
        )
        box(q * 2.2, deck + 0.3, 3, 1, 0.66, 0.8, q > 0 ? 0xc5203a : 0x3f8a5e)
      }
      string(0.95, [0xffe5aa, 0xffb36a, 0x9adcf0])
    }
  }
}
