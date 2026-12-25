// Around Camp Randall: the Kellner Family Athletic Center east of the bowl, as
// it stood in the fall of 2026, and the street end of the Field House. The
// practice hall opened that August where the Shell had been. The McClain Center
// came down that spring, and the rest is being built there until July 2027.
import type { Kit } from "./avenue"
import type { Builder, P2, V } from "./edifice"
const { sin, cos, PI, max } = Math

// Outlines on the map that these stand in for.
export const onCamp = (p: P2[]) => {
  const x = p.reduce((s, q) => s + q[0], 0) / p.length,
    z = p.reduce((s, q) => s + q[1], 0) / p.length
  return x > -2240 && x < -2140 && z > 384 && z < 600
}

export function buildCamp(k: Kit, b: Builder, ground: number) {
  const { PLAIN, LIGHT, quad, box, arch, letters } = k,
    { lump, tone } = b
  // A roof bent over a hall, from one long wall to the other, with a raised rib
  // at every bay. `along` is the axis it runs down.
  const vault = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    eave: number,
    rise: number,
    bays: number,
    along: "x" | "z",
    rgb: number,
    end: number,
  ) => {
    const n = 12,
      alongX = along === "x",
      [a0, a1, c0, c1] = alongX ? [x0, x1, z0, z1] : [z0, z1, x0, x1],
      at = (u: number, t: number, lift = 0): V => {
        const c = (c0 + c1) / 2 - (cos(PI * t) * (c1 - c0)) / 2,
          y = eave + sin(PI * t) ** 0.8 * rise + lift
        return alongX ? [u, y, c] : [c, y, u]
      },
      sheet = (a: V, q: V, c: V, d: V, rgb: number) =>
        alongX ? quad(q, a, d, c, rgb) : quad(a, q, c, d, rgb)
    for (let i = 0; i < n; i++) {
      const t = i / n,
        v = (i + 1) / n
      for (let j = 0; j < bays; j++) {
        const u = a0 + ((a1 - a0) * j) / bays,
          w = a0 + ((a1 - a0) * (j + 1)) / bays
        sheet(
          at(u, t),
          at(w, t),
          at(w, v),
          at(u, v),
          j % 2 ? rgb : tone(rgb, 0.95),
        )
        sheet(
          at(u - 0.3, t, 0.45),
          at(u + 0.5, t, 0.45),
          at(u + 0.5, v, 0.45),
          at(u - 0.3, v, 0.45),
          tone(rgb, 0.84),
        )
      }
      // The ends, filled in under the curve.
      for (const u of [a0, a1]) {
        const p = at(u, t),
          q = at(u, v),
          p0: V = [p[0], eave, p[2]],
          q0: V = [q[0], eave, q[2]]
        if ((u === a0) === alongX) quad(p0, q0, q, p, end)
        else quad(q0, p0, p, q, end)
      }
    }
  }

  const PALE = 0xcfc8c6,
    GLASS = 0x2f4a5e
  // The practice hall: one long low arch of a roof, 120 yards of turf under
  // it, and walls of tall pale slabs with slots of dark glass between them.
  k.place(0, 0, 0, ground)
  {
    const x0 = -2213,
      x1 = -2143,
      z0 = 461,
      z1 = 594,
      top = 13.4
    lump(
      (x0 + x1) / 2,
      -3,
      (z0 + z1) / 2,
      x1 - x0,
      top + 3,
      z1 - z0,
      PALE,
      PALE,
    )
    vault(x0 - 0.8, x1 + 0.8, z0 - 1, z1 + 1, top, 9.5, 22, "z", 0xe4e2e4, PALE)
    // The long sides, east on the park and west on the stadium.
    for (let i = 0; i < 22; i++) {
      const z = z0 + 5 + i * 5.86,
        lit = i % 5 === 2
      for (const [x, s] of [
        [x1, 1],
        [x0, -1],
      ]) {
        lump(x + s * 0.06, 0.6, z, 0.3, 11.4, 2.3, GLASS)
        lump(x + s * 0.12, 0.6, z, 0.3, 4.2, 1.9, 0x5f86a0)
        if (lit)
          lump(
            x + s * 0.18,
            6.4,
            z,
            0.3,
            4.8,
            1.8,
            0xffd9a0,
            0xffd9a0,
            LIGHT,
            0.6,
          )
        lump(x + s * 0.3, 0, z + 2.9, 0.6, 12.8, 0.5, 0xb8b0b2)
      }
    }
    // A dark line under the eaves with the name on it.
    for (const [x, s] of [
      [x1, 1],
      [x0, -1],
    ])
      lump(x + s * 0.3, 12.4, (z0 + z1) / 2, 0.8, 1.1, z1 - z0 + 1, 0x4a4656)
    // Both ends: glass up into the curve behind white ribs.
    for (const [z, s] of [
      [z0, -1],
      [z1, 1],
    ]) {
      for (let i = 0; i < 13; i++) {
        const t = (i + 0.5) / 13,
          x = x0 + 4 + t * (x1 - x0 - 8),
          h = 6 + sin(PI * t) ** 0.8 * 8
        lump(x, 7, z + s * 0.1, 4, h, 0.3, i % 4 === 1 ? 0x7fa8c0 : GLASS)
        lump(x + 2.4, 6.6, z + s * 0.4, 0.5, h + 0.8, 0.7, 0xf0ecec)
      }
      lump((x0 + x1) / 2, 6.2, z + s * 0.4, x1 - x0 - 6, 0.7, 0.8, 0xf0ecec)
      for (let i = 0; i < 5; i++)
        lump(-2190 + i * 6, 0.3, z + s * 0.1, 4.4, 4.6, 0.3, 0x5f86a0)
      for (let i = 0; i < 3; i++)
        lump(-2184 + i * 6, 0, z + s * 0.3, 2, 2.9, 0.3, 0xb3202e)
    }
    // Weights and offices, two lower floors along the park.
    lump(-2138.6, -3, 540, 9, 9.4, 84, 0xb4aaa6, 0x5a5666)
    for (let i = 0; i < 13; i++)
      lump(
        -2134,
        0.8,
        502 + i * 6.3,
        0.3,
        4.6,
        5.2,
        i % 3 ? GLASS : 0xffd9a0,
        undefined,
        i % 3 ? PLAIN : LIGHT,
        i % 3 ? undefined : 0.5,
      )
    lump(-2133.6, 5.6, 540, 0.8, 0.8, 85, 0xf0ecec)
    k.place(-2133.2, 540, -PI / 2, ground)
    letters(
      "KELLNER FAMILY ATHLETIC CENTER",
      0,
      8.4,
      0,
      0.32,
      0x8c1f30,
      0,
      PLAIN,
    )
    k.place(-2178, z0 - 0.9, 0, ground)
    letters("KELLNER", 0, 6.6, 0, 0.42, 0xb3202e, 0, PLAIN)
  }
  // Next door, where the McClain Center was: a frame going up behind a fence.
  k.place(0, 0, 0, ground)
  {
    const x0 = -2234,
      x1 = -2146,
      z0 = 390,
      z1 = 456,
      STEEL = 0x9a4a3a,
      EARTH = 0x8a6a4c
    lump((x0 + x1) / 2, -3, (z0 + z1) / 2, x1 - x0, 3.3, z1 - z0, EARTH, EARTH)
    // Two floors in at the east end, columns only at the west.
    for (let j = 0; j <= 3; j++) {
      const from = x0 + 4 + j * 14
      if (j)
        lump(
          (from + x1 - 3) / 2,
          j * 4.6,
          424,
          x1 - 3 - from,
          0.5,
          56,
          0xa8a0a8,
          0x9a8c98,
        )
      if (j === 3) break
      for (let x = x1 - 4; x > from; x -= 9.4)
        for (const z of [397, 415, 433, 451]) {
          lump(x, j * 4.6 + 0.3, z, 0.6, 4.4, 0.6, STEEL)
          lump(x - 4.7, j * 4.6 + 4.1, z, 9.4, 0.5, 0.35, STEEL)
        }
    }
    for (let i = 0; i < 7; i++)
      lump(x1 - 2.8, 0.6, 399 + i * 8, 0.3, 3.6, 7, i % 3 ? 0x5f86a0 : PALE)
    lump(-2242.4, -3, 421, 15, 12, 60, 0x4a4656, 0x5a5666)
    // The fence, wrapped in red.
    for (const [a, b, c, d] of [
      [x0 - 1, z0 - 3, x1 + 3, z0 - 3],
      [x1 + 3, z0 - 3, x1 + 3, z1 + 1],
    ]) {
      const l = max(Math.abs(c - a), Math.abs(d - b)),
        n = Math.round(l / 4)
      for (let i = 0; i < n; i++) {
        const u = a + ((c - a) * (i + 0.5)) / n,
          v = b + ((d - b) * (i + 0.5)) / n,
          flat = d === b
        lump(
          u,
          0,
          v,
          flat ? l / n : 0.14,
          2.3,
          flat ? 0.14 : l / n,
          i % 6 === 3 ? 0xe8e0dc : 0xb3202e,
        )
      }
    }
    // Dirt, pipe, a digger and two trailers.
    for (const [x, z, w] of [
      [-2222, 408, 7],
      [-2226, 440, 9],
      [-2212, 398, 5],
    ])
      for (let i = 0; i < 4; i++)
        lump(
          x,
          0.2 + i * 0.7,
          z,
          w - i * 1.9,
          0.7,
          w - i * 1.7,
          tone(EARTH, 0.9 + i * 0.05),
        )
    for (let i = 0; i < 5; i++)
      lump(
        -2208,
        0.3 + (i > 2 ? 0.8 : 0),
        446 + (i % 3) * 0.9,
        9,
        0.7,
        0.7,
        0x6a9ab8,
      )
    for (const z of [396, 402]) {
      lump(-2230, 0.6, z, 9, 2.8, 3.2, 0xe8e4e0, 0xd0c8c8)
      lump(-2230, 1.6, z - 1.65, 6, 0.9, 0.1, GLASS)
    }
    lump(-2216, 0.3, 424, 4.4, 1, 3, 0x2b2840)
    lump(-2216, 1.3, 424, 3, 1.9, 2.6, 0xf0b030)
    lump(-2216.4, 2, 422.6, 1.4, 1.1, 0.1, 0x8fc4e0)
    lump(-2212.8, 2.6, 424, 4.6, 0.6, 0.6, 0xf0b030)
    lump(-2210.6, 0.9, 424, 0.5, 2, 0.5, 0xf0b030)
    lump(-2210.6, 0.3, 424, 1.3, 0.9, 1.3, 0x4a4656)
    // The board on the fence says when.
    k.place(-2190, z0 - 3.4, 0, ground)
    box(0, 2.2, 0.1, 30, 5.6, 0.2, 0xf4eee8, 0xf4eee8, PLAIN, 0.3)
    letters("KELLNER ATHLETIC CENTER", 0, 6, -0.1, 0.28, 0xb3202e, 0, PLAIN)
    letters("OPENS JULY 2027", 0, 3.6, -0.1, 0.24, 0x3a3440, 0, PLAIN)
    // A tower crane over it all.
    const c = 0xf0b030,
      h = 44,
      reach = 46
    k.place(-2158, 384 + 60, 2.5, ground)
    for (const a of [-0.8, 0.8])
      for (const b of [-0.8, 0.8]) box(a, 0, b, 0.36, h, 0.36, c, c, PLAIN, 0.4)
    for (let y = 2; y < h; y += 3.4)
      box(0, y, 0, 1.8, 0.24, 1.8, c, c, PLAIN, 0.4)
    box(reach / 2 - 6, h, 0, reach + 12, 0.7, 0.7, c, c, PLAIN, 0.5)
    box(reach / 2, h + 1.6, 0, reach * 0.9, 0.3, 0.3, c, c, PLAIN, 0.5)
    box(-10, h - 1.6, 0, 4, 2.6, 1.6, 0x8a86a0)
    box(0, h, 0, 0.8, 6, 0.8, c, c, PLAIN, 0.5)
    box(reach * 0.7, h - 17, 0, 0.14, 17, 0.14, 0x2b2440)
    box(reach * 0.7, h - 18.4, 0, 4, 1, 1, STEEL)
    for (const u of [reach, 0])
      box(u, h + (u ? 0.8 : 6), 0, 0.8, 0.8, 0.8, 0xff6d62, 0, LIGHT, 1)
  }
  // The south end of the Field House, toward Regent Street: the same tall
  // arches as the sides, a round window over them, and steps up to the doors.
  k.place(-2322, 678, 0, ground)
  {
    const south = [1, 0],
      STONE = 0xcdb79f
    for (let i = -3; i <= 3; i++) {
      if (!i) continue
      arch(i * 7.6, 3, 34.2, 4.4, 10.4, south)
      lump(i * 7.6, 2.4, 34.2, 5.4, 0.5, 0.6, STONE)
    }
    arch(0, 0.4, 34.3, 7, 12.6, south, STONE, PLAIN, 0.2)
    arch(0, 0.4, 34.5, 5.4, 11.2, south)
    for (const q of [-1.3, 0, 1.3]) lump(q, 0.4, 34.7, 1.1, 2.9, 0.2, 0x7a2430)
    lump(0, -2, 36, 12, 2.4, 3.4, STONE)
    for (let i = 0; i < 4; i++)
      lump(0, -2, 38 + i * 0.6, 12, 2 - i * 0.4, 0.7, tone(STONE, 0.95))
    for (const [u, h] of [
      [-19, 3],
      [-12.6, 5.4],
      [12.6, 5.4],
      [19, 3],
    ])
      lump(u, 18.4, 35.6, 3.4, h, 0.3, 0x7d5544)
    for (const s of [-1, 1])
      for (let i = 0; i < 16; i++) {
        const x = s * (31 - i * 2),
          y = 17 + ((32 - Math.abs(x)) / 32) * 15.4
        lump(x, max(17, y - 0.7), 35.7, 2.1, 1.3, 0.7, STONE)
      }
    arch(0, 18.6, 35.7, 5.6, 8, south, STONE, PLAIN, 0.2)
    arch(0, 19, 35.9, 4.4, 7, south)
    k.reset()
    k.place(-2322, 678 + 35.2, PI, ground)
    letters("FIELD HOUSE", 0, 15, 0, 0.36, 0x7a2430, 0, PLAIN)
  }
  k.reset()
}
