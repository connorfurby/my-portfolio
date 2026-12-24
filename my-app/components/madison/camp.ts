// Around Camp Randall: the two long vaults east of the bowl, on the county's
// outlines, and the street end of the Field House.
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
  const { PLAIN, LIGHT, quad, arch, letters } = k,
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

  // McClain Center: a white fabric roof in six bays over a brick base, with a
  // lower link to the stadium at its west end.
  k.place(0, 0, 0, ground)
  {
    const x0 = -2235,
      x1 = -2144.4,
      z0 = 388,
      z1 = 457.6,
      BRICK = 0xa8683f,
      ROOF = 0xdedadc
    lump((x0 + x1) / 2, -3, (z0 + z1) / 2, x1 - x0, 11, z1 - z0, BRICK, ROOF)
    vault(x0 - 0.6, x1 + 0.6, z0 - 1, z1 + 1, 8, 12, 6, "x", ROOF, 0xb8b4bc)
    lump(-2242.4, -3, 421, 15, 12, 60, 0x4a4656, 0x5a5666)
    // Windows in the brick, a pale line over them, and the doors on the plaza.
    for (let i = 0; i < 15; i++) {
      const x = x0 + 4.6 + i * 5.8
      lump(x, 2, z0 - 0.05, 3.2, 3.2, 0.3, i % 3 ? 0x4a5a70 : 0xffd9a0)
      lump(x + 2.9, -2, z0 - 0.3, 0.8, 9.6, 0.7, 0x96593a)
    }
    lump((x0 + x1) / 2, 7.2, z0 - 0.2, x1 - x0 + 1, 0.8, 0.9, 0xd8cabd)
    for (let i = 0; i < 12; i++)
      lump(x1 + 0.05, 2, z0 + 6 + i * 5.4, 0.3, 3.2, 3, 0x4a5a70)
    for (let i = 0; i < 3; i++)
      lump(-2228 + i * 2.2, 0, z0 - 0.5, 1.8, 3, 0.3, 0xb3202e)
    k.place(-2190, z0 - 0.7, 0, ground)
    letters("MCCLAIN CENTER", 0, 6.4, 0, 0.3, 0xf4e8d8, 0, PLAIN)
  }
  // The long ribbed hall on Monroe Street's side, thirteen bays.
  k.place(0, 0, 0, ground)
  {
    const x0 = -2212,
      x1 = -2144,
      z0 = 462,
      z1 = 593,
      WALL = 0xa89c92
    lump((x0 + x1) / 2, -3, (z0 + z1) / 2, x1 - x0, 7.4, z1 - z0, WALL, WALL)
    vault(x0 + 3, x1 - 2, z0, z1, 4.2, 15, 13, "z", 0xb6b4bc, 0x8f8a94)
    lump(-2217, -3, 512, 9, 9, 96, 0x9a7f68, 0x5a5666)
    for (let i = 0; i < 12; i++)
      lump(x1 + 0.05, 1, z0 + 8 + i * 10.4, 0.3, 2.2, 5.6, 0x4a5a70)
    // Glass in the south end, and the way in.
    for (let i = 0; i < 5; i++)
      lump(-2190 + i * 6, 4.6, z1 + 0.05, 4.6, 8, 0.3, 0x5f7f92)
    lump(-2178, 0, z1 + 0.3, 9, 3.4, 0.5, 0x3c3844, 0x3c3844)
    lump(-2178, 0.3, z1 + 0.5, 7, 2.4, 0.4, 0xffd9a0, 0xffd9a0, LIGHT, 0.6)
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
