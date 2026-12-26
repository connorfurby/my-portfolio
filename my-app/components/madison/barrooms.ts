import { pieces, plays, room as space, within } from "./furniture"
import { kitchenOf } from "./larder"
import type { Bit } from "./engine"
import { fit, sheet } from "./interiors"
import type { Folk, Picture, Room, Spot } from "./rooms"
import { classes } from "./classrooms"
import { schools } from "./schoolrooms"
import { stores } from "./storerooms"
import { stoops } from "./taverns"

// The insides of the bars, restaurants and shops people know by sight, each set
// out from photographs of the real room: which wall the bar is on, what the
// seats and ceiling are, and what hangs up. Nothing here lists what a place
// sells or charges. A room is only built when somebody opens its door.
const { PI, abs, floor, sin, max, min } = Math
const ink = 0x1a1624,
  oak = 0x7a4a30,
  honey = 0xa9714e,
  maple = 0xc99a62,
  red = 0xb8243a,
  black = 0x22202c,
  steel = 0x9a98a8,
  lampC = 0xffe2a0,
  white = 0xfff4e6
type Solid = [number, number, number, number]
type Side = 1 | -1
type Way = "x" | "z"
const GLASS = [
  0xffb060, 0x7ac86a, 0xd84a4a, 0x7ab8e8, 0xf4e4c0, 0xa06ad8, 0xe0862a,
]

// Everything a room can be furnished with. Each call adds the pieces and, where
// it matters, what they take up on the floor.
function fitter(w: number, l: number, h: number) {
  const bits: Bit[] = [],
    solids: Solid[] = [],
    pictures: Picture[] = [],
    folk: Folk[] = [],
    spots: Spot[] = []
  const add = (...b: Bit[]) => {
      bits.push(...b)
    },
    solid = (x: number, z: number, a: number, b: number) => {
      solids.push([x, z, a, b])
    },
    // Swap the two ground axes, so one piece can be written lying either way.
    lay = (
      way: Way,
      x: number,
      z: number,
      u: number,
      v: number,
      y: number,
      a: number,
      b: number,
      c: number,
      rgb: number,
      glow = 0,
    ): Bit =>
      way === "x"
        ? [x + u, y, z + v, a, b, c, rgb, glow]
        : [x + v, y, z + u, c, b, a, rgb, glow]
  const stool = (
    x: number,
    z: number,
    seat: number,
    y = 0,
    back = false,
    face: Way = "z",
    s: Side = 1,
  ) => {
    add(
      [x, y, z, 0.14, 1, 0.14, ink],
      [x, y, z, 0.5, 0.08, 0.5, ink],
      [x, y + 1, z, 0.6, 0.14, 0.6, seat],
    )
    if (back)
      add(
        face === "z"
          ? [x, y + 1.1, z + s * 0.28, 0.6, 0.6, 0.08, seat]
          : [x + s * 0.28, y + 1.1, z, 0.08, 0.6, 0.6, seat],
      )
  }
  return {
    bits,
    solids,
    pictures,
    folk,
    spots,
    add,
    solid,
    stool,
    // A bar `long` metres long. Stools stand on side s; the shelves are behind.
    bar(
      way: Way,
      x: number,
      z: number,
      long: number,
      s: Side,
      front: number,
      top: number,
      seat: number,
      o: {
        y?: number
        back?: boolean
        shelf?: number
        stools?: boolean
        wall?: number
      } = {},
    ) {
      const y = o.y ?? 0,
        n = max(1, floor(long / 1.35)),
        wall = o.wall ?? 2.3
      add(
        lay(way, x, z, 0, 0, y, long, 1.36, 0.9, front),
        lay(way, x, z, 0, s * 0.12, y + 1.36, long + 0.2, 0.14, 1.3, top, 0.05),
      )
      add(lay(way, x, z, 0, s * 0.52, y + 0.24, long, 0.1, 0.1, 0xd8b060, 0.2))
      if (way === "x") solid(x, z + s * 0.1, long + 0.2, 1.4)
      else solid(x + s * 0.1, z, 1.4, long + 0.2)
      if (o.stools !== false)
        for (let i = 0; i < n; i++) {
          const u = -long / 2 + ((i + 0.5) * long) / n
          if (way === "x") stool(x + u, z + s * 1.35, seat, y, o.back, "z", s)
          else stool(x + s * 1.35, z + u, seat, y, o.back, "x", s)
        }
      // Taps, then the back bar and what stands on it.
      add(
        lay(
          way,
          x,
          z,
          long * 0.16,
          -s * 0.1,
          y + 1.5,
          long * 0.24,
          0.12,
          0.16,
          steel,
          0.2,
        ),
      )
      for (let i = 0; i < 6; i++)
        add(
          lay(
            way,
            x,
            z,
            long * (0.06 + i * 0.04),
            -s * 0.1,
            y + 1.6,
            0.1,
            0.42,
            0.1,
            GLASS[i % 7],
            0.2,
          ),
        )
      const b = -s * wall
      add(
        lay(way, x, z, 0, b, y, long, 1.2, 0.6, o.shelf ?? 0x3a2a28),
        lay(
          way,
          x,
          z,
          0,
          b - s * 0.14,
          y + 1.9,
          long,
          0.1,
          0.4,
          o.shelf ?? 0x3a2a28,
        ),
        lay(
          way,
          x,
          z,
          0,
          b - s * 0.14,
          y + 2.7,
          long,
          0.1,
          0.4,
          o.shelf ?? 0x3a2a28,
        ),
      )
      if (way === "x") solid(x, z + b, long, 0.8)
      else solid(x + b, z, 0.8, long)
      const many = floor(long / 0.42)
      for (let i = 0; i < many; i++)
        for (const [r, q] of [
          [1.2, 0],
          [2, 3],
          [2.8, 5],
        ])
          if ((i + q) % 5)
            add(
              lay(
                way,
                x,
                z,
                -long / 2 + 0.3 + i * 0.42,
                b - (r > 1.5 ? s * 0.14 : 0),
                y + r,
                0.16,
                0.34 + ((i * 7 + q) % 4) * 0.07,
                0.16,
                GLASS[(i * 3 + q) % 7],
                0.5,
              ),
            )
    },
    // A tall table with stools down both sides.
    high(
      way: Way,
      x: number,
      z: number,
      long: number,
      top: number,
      seat: number,
      y = 0,
    ) {
      const n = max(1, floor(long / 1.1))
      add(lay(way, x, z, 0, 0, y + 1.3, long, 0.12, 0.9, top, 0.04))
      for (const q of [-1, 1])
        add(lay(way, x, z, q * (long / 2 - 0.3), 0, y, 0.14, 1.3, 0.6, black))
      for (let i = 0; i < n; i++)
        for (const q of [-1, 1] as Side[]) {
          const u = -long / 2 + ((i + 0.5) * long) / n
          if (way === "x") stool(x + u, z + q * 0.85, seat, y)
          else stool(x + q * 0.85, z + u, seat, y)
        }
      if (way === "x") solid(x, z, long, 2.1)
      else solid(x, z, 2.1, long)
    },
    // Two benches facing over a table, against a side wall. s points away from it.
    booth(x: number, z: number, s: Side, cloth: number, top = honey, y = 0) {
      add(
        [x, y + 0.98, z, 2.2, 0.12, 1.1, top],
        [x, y, z, 0.24, 0.98, 0.24, black],
      )
      for (const q of [-1, 1])
        add(
          [x, y, z + q * 1.05, 2.3, 0.62, 0.7, cloth],
          [x, y + 0.62, z + q * 1.34, 2.3, 1, 0.22, cloth, 0.03],
        )
      add([x - s * 0.9, y + 1.1, z, 0.14, 0.3, 0.14, red])
      solid(x, z, 2.5, 3)
    },
    // A square table with four chairs.
    four(x: number, z: number, top: number, chair: number, y = 0, round = 1.3) {
      add(
        [x, y + 0.98, z, round, 0.1, round, top],
        [x, y, z, 0.16, 0.98, 0.16, ink],
        [x, y, z, 0.7, 0.08, 0.7, ink],
      )
      for (const [a, b] of [
        [1.05, 0],
        [-1.05, 0],
        [0, 1.05],
        [0, -1.05],
      ])
        add(
          [x + a, y, z + b, 0.5, 0.6, 0.5, chair],
          [
            x + a * 1.2,
            y + 0.6,
            z + b * 1.2,
            a ? 0.08 : 0.5,
            0.7,
            b ? 0.08 : 0.5,
            chair,
          ],
        )
      solid(x, z, 2.7, 2.7)
    },
    // A long table with benches.
    bench(way: Way, x: number, z: number, long: number, top: number, y = 0) {
      add(lay(way, x, z, 0, 0, y + 0.92, long, 0.12, 0.95, top))
      for (const q of [-1, 1]) {
        add(
          lay(way, x, z, 0, q * 0.86, y + 0.5, long, 0.1, 0.42, top),
          lay(
            way,
            x,
            z,
            q * (long / 2 - 0.3),
            0,
            y,
            0.14,
            0.92,
            0.8,
            dark(top),
          ),
          lay(way, x, z, q * (long / 2 - 0.3), 0, y, 0.14, 0.5, 2, dark(top)),
        )
      }
      if (way === "x") solid(x, z, long, 2.2)
      else solid(x, z, 2.2, long)
    },
    // Televisions, pictures and neon go on a wall: -1 west, 1 east, 2 the far
    // end, -2 over the door.
    tv(on: -2 | -1 | 1 | 2, u: number, y = 3, size = 2, c = 0x3f7a4a) {
      const t = size * 0.56
      if (abs(on) === 1)
        add(
          [on * (w / 2 - 0.16), y, u, 0.16, t, size, ink],
          [
            on * (w / 2 - 0.26),
            y + 0.08,
            u,
            0.06,
            t - 0.16,
            size - 0.16,
            c,
            0.9,
          ],
          [
            on * (w / 2 - 0.3),
            y + t * 0.45,
            u,
            0.05,
            0.06,
            size - 0.3,
            white,
            0.9,
          ],
        )
      else {
        const z = Math.sign(on) * (l / 2 - 0.16),
          i = -Math.sign(on)
        add(
          [u, y, z, size, t, 0.16, ink],
          [u, y + 0.08, z + i * 0.1, size - 0.16, t - 0.16, 0.06, c, 0.9],
          [u, y + t * 0.45, z + i * 0.14, size - 0.3, 0.06, 0.05, white, 0.9],
        )
      }
    },
    neon(
      on: -2 | -1 | 1 | 2,
      u: number,
      y: number,
      c: number,
      a = 1.1,
      b = 0.7,
    ) {
      const f = (p: number, q: number, x: number, t: number, glow = 1): Bit => {
        if (abs(on) === 1)
          return [on * (w / 2 - 0.2), y + q, u + p, 0.1, t, x, c, glow]
        return [u + p, y + q, Math.sign(on) * (l / 2 - 0.2), x, t, 0.1, c, glow]
      }
      add(
        f(0, 0, a, 0.08),
        f(0, b, a, 0.08),
        f(-a / 2, 0, 0.08, b),
        f(a / 2, 0, 0.08, b),
        f(0, b * 0.35, a * 0.55, b * 0.28, 0.7),
      )
    },
    // A framed shirt with a number's worth of white on it.
    jersey(on: -2 | -1 | 1 | 2, u: number, y: number, c = red) {
      const f = (
        p: number,
        q: number,
        a: number,
        b: number,
        rgb: number,
        out: number,
      ): Bit =>
        abs(on) === 1
          ? [on * (w / 2 - 0.12 - out), y + q, u + p, 0.06, b, a, rgb, 0.12]
          : [
              u + p,
              y + q,
              Math.sign(on) * (l / 2 - 0.12 - out),
              a,
              b,
              0.06,
              rgb,
              0.12,
            ]
      add(
        f(0, 0, 1.15, 1.4, 0x2a1c1a, 0),
        f(0, 0.08, 1, 1.24, 0xe8dcc8, 0.05),
        f(0, 0.16, 0.6, 0.95, c, 0.1),
        f(0, 0.8, 0.88, 0.3, c, 0.1),
        f(-0.12, 0.42, 0.14, 0.4, white, 0.14),
        f(0.14, 0.42, 0.14, 0.4, white, 0.14),
      )
    },
    // A row of small framed photographs.
    frames(
      on: -1 | 1,
      from: number,
      to: number,
      y: number,
      rows = 1,
      step = 0.8,
    ) {
      let i = 0
      for (let u = from; u <= to; u += step)
        for (let r = 0; r < rows; r++, i++)
          add(
            [
              on * (w / 2 - 0.12),
              y + r * 0.72,
              u,
              0.08,
              0.58,
              0.62,
              i % 3 ? 0x2a1c1a : 0x8a6a3a,
            ],
            [
              on * (w / 2 - 0.18),
              y + 0.08 + r * 0.72,
              u,
              0.04,
              0.42,
              0.46,
              [0xd8c8a8, 0x7a8aa0, 0xc07a5a, 0xa8b088][i % 4],
              0.15,
            ],
          )
    },
    // Bare brick on a side wall, or the far one.
    brick(
      on: -1 | 1 | 2,
      rgb: number,
      from = -l / 2 + 0.4,
      to = l / 2 - 0.4,
      y = 0,
      top = h,
    ) {
      let i = 0
      for (let v = y; v < top - 0.3; v += 0.62)
        for (let u = from + (i % 2 ? 0 : -0.6); u < to; u += 1.24, i++) {
          const a = max(from, u),
            b = min(to, u + 1.18)
          if (b - a < 0.2) continue
          const c = [rgb, tint(rgb, 0.9), tint(rgb, 1.1), tint(rgb, 0.96)][
            (i * 7 + floor(v * 3)) % 4
          ]
          if (on === 2) add([(a + b) / 2, v, l / 2 - 0.05, b - a, 0.56, 0.1, c])
          else add([on * (w / 2 - 0.05), v, (a + b) / 2, 0.1, 0.56, b - a, c])
        }
    },
    // Open joists, steel ducts, and lights strung under the ceiling.
    joists(rgb: number, step = 1.5, drop = 0.34) {
      for (let z = -l / 2 + 1; z < l / 2; z += step)
        add([0, h - drop, z, w, drop, 0.16, rgb])
    },
    duct(x: number, rgb = steel, y = h - 1.1) {
      add(
        [x, y, 0, 0.9, 0.72, l - 1, rgb, 0.05],
        [x, y - 0.08, 0, 0.6, 0.88, l - 1, tint(rgb, 0.9), 0.05],
      )
      for (let z = -l / 2 + 2; z < l / 2; z += 2.4)
        add([x, y - 0.12, z, 1, 0.96, 0.12, tint(rgb, 1.15)])
    },
    bulbs(z: number, colors: number[], y = h - 0.7, sag = 0.5) {
      const n = floor(w / 0.6)
      for (let i = 0; i <= n; i++)
        add([
          -w / 2 + (w * i) / n,
          y - sin((PI * i) / n) * sag,
          z,
          0.12,
          0.12,
          0.12,
          colors[i % colors.length],
          1,
        ])
    },
    lamp(x: number, z: number, shade: number, y = 3.1, size = 0.9) {
      add(
        [x, y + 0.3, z, 0.05, h - y - 0.3, 0.05, ink],
        [x, y, z, size, 0.38, size, shade, 0.15],
        [x, y - 0.08, z, size * 0.6, 0.1, size * 0.6, lampC, 1],
      )
    },
    darts(on: -1 | 1, z: number) {
      const x = on * (w / 2 - 0.5)
      add(
        [x, 0, z, 0.8, 3, 1.1, ink],
        [x - on * 0.42, 1.7, z, 0.06, 0.9, 0.9, 0xf0e4c8, 0.6],
        [x - on * 0.46, 1.85, z, 0.05, 0.6, 0.6, red, 0.6],
        [x - on * 0.5, 2.05, z, 0.05, 0.2, 0.2, 0x2f7a4a, 0.8],
        [x - on * 0.42, 2.7, z, 0.06, 0.22, 0.9, 0x7fe8ff, 1],
      )
      solid(x, z, 1, 1.3)
    },
    // A platform with amps and lights.
    stage(
      x: number,
      z: number,
      a: number,
      b: number,
      beams = [0xff4a8a, 0x4a9aff, 0x6aff9a],
    ) {
      add(
        [x, 0, z, a, 0.6, b, 0x34303e],
        [x, 0.6, z, a - 0.1, 0.06, b - 0.1, 0x6a4a3a],
      )
      add(
        [x - a / 2 + 0.7, 0.66, z + 0.3, 1, 1.5, 0.8, ink],
        [x + a / 2 - 0.7, 0.66, z + 0.3, 1, 1.5, 0.8, ink],
        [x, 0.66, z - b / 2 + 0.7, 0.08, 1.5, 0.08, steel],
        [x, 2.1, z - b / 2 + 0.6, 0.14, 0.14, 0.24, ink],
      )
      add(
        [x + 0.9, 0.66, z + 0.4, 1, 0.7, 0.6, red],
        [x + 0.3, 0.66, z + 0.6, 0.6, 0.9, 0.5, 0xd8d0c8],
        [x + 1.6, 1.7, z + 0.4, 0.7, 0.05, 0.7, 0xe0b84a, 0.3],
      )
      add([x, h - 0.8, z - b / 2, a, 0.14, 0.14, steel])
      for (let i = 0; i < 6; i++)
        add([
          x - a / 2 + 0.4 + (i * (a - 0.8)) / 5,
          h - 1.1,
          z - b / 2,
          0.36,
          0.36,
          0.36,
          beams[i % beams.length],
          1,
        ])
      solid(x, z, a, b)
    },
    rail(
      way: Way,
      x: number,
      z: number,
      long: number,
      y = 0,
      rgb = black,
      top = honey,
    ) {
      const n = floor(long / 0.5)
      add(lay(way, x, z, 0, 0, y + 1, long, 0.1, 0.16, top))
      for (let i = 0; i <= n; i++)
        add(
          lay(way, x, z, -long / 2 + (long * i) / n, 0, y, 0.06, 1, 0.06, rgb),
        )
    },
    // Words on a wall. yaw 0 faces the door from the far end is PI.
    words(
      on: -2 | -1 | 1 | 2,
      u: number,
      y: number,
      wide: number,
      tall: number,
      text: string,
      bg: string,
      color: string,
      size = 12,
    ) {
      const W = max(24, text.length * size * 0.62 + 10),
        H = size + 8
      pictures.push({
        wide,
        high: tall,
        at:
          abs(on) === 1
            ? [on * (w / 2 - 0.2), y, u]
            : [u, y, Math.sign(on) * (l / 2 - 0.2)],
        yaw: on === 2 ? PI : on === -2 ? 0 : on === 1 ? -PI / 2 : PI / 2,
        w: Math.round(W),
        h: H,
        draw: sheet(Math.round(W), H, bg, [[text, 5, 4, size, color]]),
      })
    },
    plant(x: number, z: number, size = 1) {
      add(
        [x, 0, z, 0.8, 0.8, 0.8, 0x3a3440],
        [x, 0.8, z, 0.12, 1 * size, 0.12, 0x4a6a3a],
      )
      for (let i = 0; i < 6; i++)
        add([
          x + sin(i * 2.1) * 0.5 * size,
          1.2 + i * 0.22 * size,
          z + Math.cos(i * 2.1) * 0.5 * size,
          0.7 * size,
          0.1,
          0.5 * size,
          i % 2 ? 0x3f8a5c : 0x2f6a48,
        ])
      solid(x, z, 0.9, 0.9)
    },
    // A flight of stairs to look at, not to climb.
    stairs(x: number, z: number, wide: number, rise: number, tread = 0x3a3440) {
      const n = floor(rise / 0.3)
      for (let i = 0; i < n; i++)
        add([x, i * 0.3, z + i * 0.36, wide, 0.3, 0.4, tread])
      for (const q of [-1, 1])
        add([x + (q * wide) / 2, 0.9, z + n * 0.18, 0.08, 0.1, n * 0.36, honey])
      solid(x, z + n * 0.18, wide + 0.2, n * 0.36 + 0.4)
    },
    person(
      x: number,
      z: number,
      face: number,
      seed: number,
      name?: string,
      say?: string[],
      seat = false,
    ) {
      folk.push({ at: [x, z], face, seed, name, say, seat })
    },
  }
}
const tint = (c: number, f: number) =>
  (min(255, ((c >> 16) & 255) * f) << 16) |
  (min(255, ((c >> 8) & 255) * f) << 8) |
  min(255, (c & 255) * f)
const dark = (c: number) => tint(c, 0.6)
export type Kit = ReturnType<typeof fitter>
export type Plan = {
  name: string
  label: string
  line: string
  words: string
  // The door in the city, and which way out faces.
  door: [number, number]
  out: number
  size: [w: number, l: number, h: number]
  wall: number
  dado?: number
  tiles: [number, number]
  tile?: number
  ceiling?: number
  // Where the counter is, and what somebody walks up to it for.
  till?: [number, number]
  buy?: string
  // How high the floor is where it isn't at street level.
  level?(x: number, z: number): number
  fill(k: Kit, w: number, l: number, h: number): void
}
const planks: [number, number] = [0x6a4632, 0x5e3e2c]
const keep = (id: string) => stoops[id]

export const plans: Record<string, () => Plan> = {
  // Orange wood and brick, half levels up from the street, framed shirts on
  // every rail and a table painted like a football field.
  wandos: () => ({
    name: "Wando’s",
    label: "Go into Wando’s",
    line: "Three floors on the corner. Red everywhere.",
    words: "Three floors of this. You’re on the first one and a half.",
    door: keep("wandos").at,
    out: keep("wandos").out,
    size: [15, 21, 7],
    wall: 0x9a6a44,
    tiles: planks,
    till: [-3.2, -4.4],
    level: (x, z) => {
      // Five steps up to the back half, and five more to the side.
      if (z < 0.4) return 0
      if (z < 3.4)
        return x > -3.4 && x < 0.4
          ? min(2, floor((z - 0.4) / 0.6 + 1) * 0.4)
          : 0
      return 2
    },
    fill(k, w, l) {
      k.brick(1, 0x9a6a48)
      k.brick(-1, 0x8e6042, -l / 2 + 0.4, 0, 0, 6)
      k.bar("z", -5, -4.6, 7.4, 1, 0x6a3a22, 0xb87a3c, red, {
        back: true,
        wall: 1.7,
      })
      k.high("z", 4.6, -5.6, 3.4, 0xc08048, black)
      // The upper half of the room, with its rail.
      k.add([0, 0, 7, w, 2, 7.2, 0x7a4626], [0, 2, 7, w, 0.04, 7.2, 0x6a4632])
      k.solid(-5.2, 1.9, 3.6, 3)
      k.solid(4, 1.9, 7, 3)
      k.add([-5.4, 0, 1.9, 4, 2, 3, 0x7a4626], [4, 0, 1.9, 7.2, 2, 3, 0x7a4626])
      for (let i = 0; i < 5; i++)
        k.add([
          -1.5,
          0,
          0.7 + i * 0.6,
          3.8,
          0.4 * (i + 1),
          0.6,
          i % 2 ? 0x5a3a28 : 0x4e3222,
        ])
      k.rail("x", 4, 0.5, 7, 2, black, 0xb87a3c)
      k.rail("x", -5.4, 0.5, 3.8, 2, black, 0xb87a3c)
      for (const u of [-6.6, -5.2, -3.9])
        k.add(
          [u, 0.3, 0.36, 1, 1.4, 0.08, 0xe8dcc8],
          [u, 0.42, 0.3, 0.7, 1.1, 0.06, red],
        )
      for (const u of [1.6, 3.2, 4.8, 6.4])
        k.add(
          [u, 0.3, 0.36, 1.1, 1.4, 0.08, 0xe8dcc8],
          [u, 0.42, 0.3, 0.76, 1.1, 0.06, u > 4 ? 0x24242e : red],
        )
      // The field table, and booths of the same wood.
      k.add(
        [4.6, 3.1, 6.6, 1.5, 0.12, 4, 0x2f7a46, 0.1],
        [4.6, 2, 6.6, 0.3, 1.1, 3, black],
      )
      for (let i = 0; i < 7; i++)
        k.add([4.6, 3.23, 5 + i * 0.54, 1.4, 0.02, 0.06, white, 0.4])
      for (const z of [4.8, 8.4])
        k.add([4.6, 3.23, z, 1.4, 0.03, 0.4, red, 0.3])
      k.solid(4.6, 6.6, 1.8, 4.2)
      for (const z of [5.4, 8.6]) k.booth(-5.9, z, 1, 0xa8622e, 0xc88a4c, 2)
      k.high("x", 0, 8.8, 3.4, 0xc08048, black, 2)
      // The hung wooden ceiling over the middle, and shirts along the beam.
      k.add(
        [-1, 5.6, 1, 6, 0.24, 6, 0xa8622e],
        [-1, 5.5, 1, 4.4, 0.1, 4.4, 0xe8d8c0, 0.25],
      )
      ;[-4, -2.4, -0.8, 0.8].forEach((u, i) =>
        k.add(
          [u, 4.2, 10.3, 1.2, 1.5, 0.1, 0xe8dcc8],
          [u, 4.36, 10.22, 0.84, 1.1, 0.06, i === 3 ? 0xe8b83a : red, 0.1],
        ),
      )
      k.tv(-1, -7, 3.6, 2)
      k.tv(-1, -2.4, 3.6, 2, 0x8a2f3c)
      k.tv(2, 4.6, 4.4, 2.6)
      for (const z of [-8, -5, -2]) k.jersey(1, z, 2.4)
      k.words(1, 5.4, 5, 3, 1, "WANDOS", "#1a1624", "#fff4e6", 14)
      k.person(-6.2, -4.8, PI / 2, 401, "Behind the bar", [
        "Upstairs is louder. Up-upstairs is loudest.",
        "Yes, the field table is regulation. No, you can’t kick on it.",
      ])
      k.person(3.4, -5, PI / 2, 402)
      k.person(2.6, 6, PI / 2, 403)
    },
  }),
  // Red walls over dark boards, a square bar under open wood slats, birthday
  // pictures by the hundred and balloons.
  nitty: () => ({
    name: "The Nitty Gritty",
    label: "Go into the Nitty Gritty",
    line: "Madison’s birthday place, since 1968.",
    words: "Somebody in here is having a birthday. Somebody always is.",
    door: keep("nitty").at,
    out: keep("nitty").out,
    size: [18, 21, 5],
    wall: 0x8a2430,
    dado: 0x1e1a20,
    tiles: [0x7a3a2c, 0x6e3426],
    till: [-0.6, -1.2],
    fill(k, w, l, h) {
      // Slats of light wood under a black ceiling.
      for (let x = -w / 2 + 1; x < w / 2; x += 1.6)
        k.add([x, h - 0.5, 0, 0.14, 0.3, l, 0xa8743e])
      k.joists(0xb8824a, 2, 0.26)
      // The bar is an island: four sides, stools on three.
      k.add(
        [0, 0, 2, 7, 1.36, 0.9, 0x1e1c26],
        [0, 1.36, 2, 7.3, 0.14, 1.3, 0xb87a3c],
      )
      k.add(
        [0, 0, 6.4, 7, 1.36, 0.9, 0x1e1c26],
        [0, 1.36, 6.4, 7.3, 0.14, 1.3, 0xb87a3c],
      )
      for (const q of [-1, 1])
        k.add(
          [q * 3.2, 0, 4.2, 0.9, 1.36, 4, 0x1e1c26],
          [q * 3.2, 1.36, 4.2, 1.3, 0.14, 4.6, 0xb87a3c],
        )
      k.solid(0, 4.2, 7.6, 5.4)
      for (let i = 0; i < 5; i++) {
        k.stool(-2.8 + i * 1.4, 0.7, black, 0, true, "z", -1)
        k.stool(-2.8 + i * 1.4, 7.7, black, 0, true, "z", 1)
      }
      for (const z of [2.9, 4.2, 5.5]) k.stool(4.6, z, black, 0, true, "x", 1)
      k.add(
        [0, 0, 4.2, 2.4, 1.5, 1.2, 0x3a2a28],
        [0, 2.9, 4.2, 6.4, 0.2, 3.6, 0xa8743e],
      )
      for (let i = 0; i < 18; i++)
        k.add([
          -1 + (i % 6) * 0.4,
          1.5,
          3.9 + floor(i / 6) * 0.3,
          0.14,
          0.4 + (i % 3) * 0.08,
          0.14,
          GLASS[i % 7],
          0.5,
        ])
      k.add(
        [-3.2, 2.9, 2.4, 0.4, 2, 0.4, 0xa8743e],
        [3.2, 2.9, 2.4, 0.4, 2, 0.4, 0xa8743e],
      )
      k.add(
        [0, 3.2, 2.2, 1, 1, 0.12, 0x2f8a7a, 0.7],
        [0, 3.35, 2.12, 0.7, 0.7, 0.05, white, 0.9],
      )
      // Booths down both sides, and the wall of birthdays.
      for (const z of [-5.6, -2, 1.6, 5.2])
        k.booth(-7.4, z, 1, 0x5a1c24, 0x8a5a38)
      for (const z of [-1, 2.6, 6.2]) k.booth(7.4, z, -1, 0x5a1c24, 0x8a5a38)
      k.frames(-1, -7.4, 8, 2.4, 2)
      k.frames(1, -2.4, 8, 2.4, 2)
      k.four(3.6, -5.8, 0x8a5a38, black)
      // A bench and the case of shirts by the way in.
      k.add(
        [8.2, 0.5, -7, 0.8, 0.14, 4.4, 0xa8743e],
        [8.7, 1.3, -7, 0.3, 2, 4.2, 0x8a5a38],
        [8.5, 1.5, -7, 0.1, 1.6, 3.8, 0xffe8c0, 0.5],
      )
      k.solid(8.2, -7, 1.2, 4.6)
      for (const [x, z, c] of [
        [-2.9, -8, 0xffd04a],
        [-2.4, -8.2, 0x8a4ac8],
        [-3.3, -8.3, 0x2f9a5a],
        [-7.4, -2, red],
        [-7, -1.7, 0xffd04a],
        [7.4, 2.6, 0x4a9aff],
        [7, 2.3, 0xff8ac0],
        [3.6, -5.8, 0xffd04a],
      ])
        k.add(
          [x, 3, z, 0.44, 0.56, 0.44, c, 0.25],
          [x, 1.2, z, 0.03, 1.8, 0.03, white],
        )
      k.tv(2, -4.6, 2.8, 2.2)
      k.tv(2, 4.6, 2.8, 2.2, 0x3a4a9a)
      k.jersey(-1, -9, 2)
      k.words(2, 0, 3.4, 5.2, 0.9, "HAPPY BIRTHDAY", "#8a2430", "#ffe2a0", 12)
      k.person(-1.8, 4.2, PI, 411, "Behind the bar", [
        "Birthday? You want a button. Everybody wants a button.",
        "Turn twenty-one in here and your picture goes on the wall. We’re running out of wall.",
      ])
      k.person(-7.4, -6.7, 0, 412, undefined, undefined, true)
      k.person(7.4, 1.5, 0, 413, undefined, undefined, true)
    },
  }),
  // The street floor: a tin ceiling the color of copper, butcher block on black
  // legs, gray boards and screens. The big red room is up the stairs.
  brats: () => ({
    name: "State Street Brats",
    label: "Go into State Street Brats",
    line: "Copper ceiling below, a sea of red stools above.",
    words: "On this corner since 1953. The stairs go up to the big room.",
    door: keep("brats").at,
    out: keep("brats").out,
    size: [17, 25, 7.4],
    wall: 0x8a7a68,
    dado: 0x2a2630,
    tiles: [0x9a6a42, 0x8e603a],
    till: [-4.2, -5.6],
    level: (x, z) => {
      if (z < 0) return 0
      if (z < 5) return x > 3 && x < 7 ? min(3, floor(z / 0.5 + 1) * 0.3) : 0
      return 3
    },
    fill(k, w) {
      // Pressed copper over the front half, held on black posts.
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 6; j++)
          k.add([
            -w / 2 + 1.06 + i * 2.12,
            4.6,
            -11.4 + j * 2.1,
            2.04,
            0.14,
            2.02,
            (i + j) % 2 ? 0xa8623a : 0x98562f,
            0.1,
          ])
      for (const [x, z] of [
        [-1.6, -7],
        [-1.6, -2.4],
        [4.6, -7],
      ])
        k.add(
          [x, 0, z, 0.26, 4.6, 0.26, black],
          [x, 0, z, 0.6, 0.12, 0.6, black],
        )
      k.bar("z", -5.8, -5.6, 9, 1, black, maple, black, {
        wall: 1.8,
        shelf: 0x4a3a34,
      })
      k.high("z", 1.6, -6, 5.4, maple, black)
      k.high("z", 6, -5.4, 5.4, maple, black)
      k.add([-4.6, 3.6, -5.6, 0.2, 0.9, 9, 0x9a8a78])
      for (const z of [-8, -5.6, -3.2])
        k.add([-4.44, 3.66, z, 0.1, 0.8, 1.6, 0x3a5ac8, 0.9])
      // The stairs, then the room at the top with its long tables.
      for (let i = 0; i < 10; i++)
        k.add([
          5,
          0,
          0.25 + i * 0.5,
          4,
          0.3 * (i + 1),
          0.5,
          i % 2 ? 0x5a4a44 : 0x4a3c38,
        ])
      k.solid(-2.8, 2.5, 11.4, 5)
      k.solid(7.8, 2.5, 1.4, 5)
      k.add(
        [-2.8, 0, 2.5, 11.6, 3, 5, 0x6a5a4c],
        [7.8, 0, 2.5, 1.6, 3, 5, 0x6a5a4c],
        [0, 0, 8.8, w, 3, 7.6, 0x6a5a4c],
        [0, 3, 8.8, w, 0.04, 7.6, 0x9a6a42],
      )
      k.rail("x", -2.8, 4.9, 11.4, 3, black, black)
      for (const x of [-4.6, -1, 2.6]) k.high("z", x, 8.6, 5, 0xe0c090, red, 3)
      for (const z of [7, 10.4]) k.booth(-7.2, z, 1, 0x8a1c28, 0xe0c090, 3)
      for (const [x, z] of [
        [-4.6, 8],
        [2.6, 8],
        [-1, 10.6],
      ])
        k.lamp(x, z, black, 5.9)
      k.duct(6.4, 0x3a3844, 6.2)
      // The state cut out of black board on a pale brick wall.
      k.add([8.38, 4.2, 8.8, 0.1, 2.4, 4.4, 0xc8b498])
      for (const [u, y, a, b] of [
        [0, 4.6, 1.5, 0.6],
        [-0.1, 5.2, 1.8, 0.5],
        [0.1, 5.7, 1.4, 0.4],
        [-1, 5.3, 0.3, 0.9],
      ])
        k.add([8.3, y, 8.8 + u, 0.08, b, a, ink])
      k.tv(2, -3, 4.8, 2.6)
      k.tv(2, 2, 4.8, 2.6, 0x8a2f3c)
      k.tv(1, -8, 2.6, 2)
      k.neon(1, -3.6, 2.8, red)
      k.words(
        2,
        -0.4,
        4.4,
        3.2,
        0.6,
        "OPEN TILL LAST WHISTLE",
        "#22202c",
        "#ffd04a",
        9,
      )
      k.person(-7, -6, PI / 2, 421, "Behind the bar", [
        "Garden’s out the side. Bring a coat or bring a friend.",
        "The stairs are easier going up.",
      ])
      k.person(3, -6.6, -PI / 2, 422)
      k.person(0.6, 8.2, PI / 2, 423)
    },
  }),
  // A basement of dark red boards: orange letters over the serving window, a
  // yellow bar top with orange stools, screens at the far end.
  kk: () => ({
    name: "The Kollege Klub",
    label: "Go down to the KK",
    line: "Red boards, orange stools and a line at the door.",
    words: "Down the stairs, past the line. You know the way.",
    door: [-1070.2, -109.4],
    out: -PI / 2,
    size: [17, 20, 4.4],
    wall: 0x5a2420,
    dado: 0x4a1c1a,
    tiles: [0x8a8278, 0x7e766c],
    till: [-1.6, -0.6],
    fill(k, w, l, h) {
      // Boards up every wall.
      for (let z = -l / 2 + 0.5; z < l / 2; z += 0.9)
        for (const q of [-1, 1])
          k.add([q * (w / 2 - 0.08), 0, z, 0.08, 3.4, 0.05, 0x3a1412])
      // The bar in its own house of boards, with a window to the door.
      k.add(
        [-5, 0, -1.2, 5.4, 1.3, 0.8, 0x6a2a22],
        [-5, 1.3, -1.2, 5.7, 0.14, 1.1, 0x4a4450],
        [-5, 3, -1.2, 5.4, 1.4, 0.6, 0x6a2a22],
        [-7.6, 0, -1.2, 0.8, 4.4, 0.8, 0x6a2a22],
        [-2.2, 0, -1.2, 0.8, 4.4, 0.8, 0x6a2a22],
      )
      k.pictures.push({
        wide: 4.6,
        high: 0.95,
        at: [-5, 3.7, -1.56],
        yaw: PI,
        w: 160,
        h: 24,
        draw: sheet(160, 24, "#4a1c1a", [
          ["The Kollege Klub", 5, 5, 15, "#ff8a3c"],
        ]),
      })
      k.solid(-5, 2.6, 6.4, 8.4)
      k.add(
        [-2.2, 0, 3, 0.9, 1.36, 7.4, 0x4a3a34],
        [-1.9, 1.36, 3, 1.4, 0.14, 7.7, 0xe0b04a, 0.1],
      )
      for (let i = 0; i < 5; i++)
        k.stool(-0.7, 0.2 + i * 1.4, 0xe0562a, 0, true, "x", 1)
      k.solid(-1, 3, 1.6, 7)
      k.add([-7.4, 0, 3, 0.6, 2.6, 7.4, 0x3a2a28])
      for (let i = 0; i < 16; i++)
        k.add([
          -7.1,
          1.3 + (i % 2) * 0.7,
          -0.2 + floor(i / 2) * 0.86,
          0.18,
          0.42,
          0.18,
          GLASS[i % 7],
          0.6,
        ])
      k.add(
        [-4.6, 3.3, 3, 5.4, 0.3, 7.6, 0x3a2422],
        [-4.6, 3.24, 3, 4, 0.08, 6, 0xff9ad0, 0.5],
      )
      // Lanterns on the posts.
      for (const x of [-7.6, -2.2])
        k.add(
          [x, 2.1, -1.74, 0.34, 0.6, 0.3, ink],
          [x, 2.2, -1.8, 0.24, 0.4, 0.24, lampC, 0.9],
        )
      for (const z of [-7, -3.6]) k.booth(7, z, -1, 0x4a1c1a, 0x8a5a38)
      k.four(4.6, 3.4, 0x8a5a38, ink)
      k.four(4.6, 7, 0x8a5a38, ink)
      k.high("z", 2.4, -5.4, 3, 0x8a5a38, 0xe0562a)
      for (const x of [-2.4, 0.4, 3.2, 6]) k.tv(2, x, 2, 2.4)
      k.darts(1, 0.6)
      for (const [x, z] of [
        [2, 0],
        [4.6, 5],
        [2, 6],
      ])
        k.add([x, h - 0.2, z, 0.6, 0.14, 0.6, lampC, 1])
      k.person(-4, 2.4, PI / 2, 431, "Behind the bar", [
        "Been here since the doors were on the other side of the street.",
        "If you came with nine friends, nine of them are in line.",
      ])
      k.person(0.6, 1.6, -PI / 2, 432)
      k.person(3.6, -6, -PI / 2, 433)
    },
  }),
  // Brick, big round ducts, a lighting truss, a long bar with a shelf of
  // bottles its whole length, and a stage at the end.
  "whiskey-jacks": () => ({
    name: "Whiskey Jacks Saloon",
    label: "Go into Whiskey Jacks",
    line: "Live bands, line dancing and a very long bar.",
    words: "The band goes on when the room is full. The room is filling.",
    door: [-876, -7.4],
    out: 0,
    size: [17, 27, 6.6],
    wall: 0x3a3038,
    dado: 0x2a2228,
    tiles: planks,
    till: [-4, 0],
    fill(k, w, l, h) {
      k.brick(-1, 0xa89478)
      k.brick(1, 0xa08a70)
      k.duct(-5.6, 0xa8886a)
      k.duct(5.2, 0xa8886a)
      k.bar("z", -5.8, -1, 13, 1, 0x4a2c20, 0x9a6238, black, {
        wall: 1.8,
        shelf: 0x5a3424,
      })
      k.stage(0, 10.6, 12, 4.6)
      k.add(
        [0, h - 1, 3, 12, 0.12, 0.12, steel],
        [0, h - 0.7, 3, 12, 0.12, 0.12, steel],
      )
      for (let i = 0; i < 8; i++)
        k.add([
          -5 + i * 1.5,
          h - 1.3,
          3,
          0.34,
          0.34,
          0.34,
          [0xff4a8a, 0x6aff9a, 0x4a9aff, 0xffd04a][i % 4],
          1,
        ])
      k.high("z", 6.2, -1.6, 3.4, 0x9a6238, black)
      k.high("z", 6.2, 3, 3.4, 0x9a6238, black)
      for (const z of [-6, -3, 0, 3])
        k.tv(-1, z, 3.6, 1.6, [0x3a4a9a, 0x7a3a9a][abs(z / 3) % 2])
      k.neon(1, -5, 3.4, 0xffc24a)
      k.neon(1, 0.6, 3.4, 0x4a9aff)
      k.neon(-2, 4, 3, red)
      // Barrels for tables, and a saddle on the rail.
      for (const [x, z] of [
        [-0.6, -9.6],
        [1.6, 4.6],
      ]) {
        k.add(
          [x, 0, z, 0.9, 1.2, 0.9, 0x8a5a34],
          [x, 0.3, z, 0.96, 0.1, 0.96, ink],
          [x, 0.85, z, 0.96, 0.1, 0.96, ink],
          [x, 1.2, z, 1.1, 0.08, 1.1, 0xa87444],
        )
        k.solid(x, z, 1.1, 1.1)
      }
      k.words(
        2,
        0,
        4.7,
        5.6,
        1,
        "WHISKEY JACKS SALOON",
        "#1a1624",
        "#ffb060",
        11,
      )
      k.person(-7, -2, PI / 2, 441, "Behind the bar", [
        "Boots are optional. Dancing isn’t.",
        "Pool’s open till the band starts, then it’s a coat rack.",
      ])
      k.person(0.4, 3.4, 0, 442)
      k.person(-1, 1.6, 0.4, 443)
      k.person(2.2, 1, -0.4, 444)
    },
  }),
  // Dark beams and a steel duct, neon in a row over the bar, thick wood tables,
  // and stairs up to the roof.
  chasers: () => ({
    name: "Chasers",
    label: "Go into Chasers",
    line: "Neon below, a roof deck above.",
    words: "The stairs go to the roof. In December, nobody’s using them.",
    door: keep("chasers").at,
    out: keep("chasers").out,
    size: [13, 20, 5.8],
    wall: 0x3a2a30,
    dado: 0x2a1c22,
    tiles: [0x8a5a38, 0x7e5030],
    till: [2.4, 1.6],
    fill(k) {
      k.joists(0x4a2e22, 1.4, 0.5)
      k.duct(2.4, 0xb0a898, 4.2)
      k.brick(-1, 0x7a4a3a, -9.6, 9.6, 1.4)
      k.bar("z", 4.2, 1.4, 9, -1, 0x4a2c20, 0x8a5636, black, { wall: 1.7 })
      k.add([3.6, 3.3, 1.4, 0.5, 0.34, 9.4, 0x4a2e22])
      ;[red, 0x4ac06a, 0x4a7aff, 0xffd04a].forEach((c, i) =>
        k.add(
          [3.3, 3.75, -1.8 + i * 2.2, 0.1, 0.9, 1, c, 0.35],
          [3.24, 3.9, -1.8 + i * 2.2, 0.08, 0.6, 0.6, c, 1],
        ),
      )
      k.high("x", -3.8, -5.6, 3, 0x9a6238, black)
      k.high("x", -3.8, -2, 3, 0x9a6238, black)
      k.high("x", -3.8, 1.6, 3, 0x9a6238, black)
      k.stairs(-4.8, 5, 2, 4.2)
      k.tv(2, 1.6, 2.8, 2.6)
      k.tv(-1, -4, 3.4, 2)
      k.darts(1, -7)
      k.person(5.4, 1, -PI / 2, 451, "Behind the bar", [
        "Roof opens with the first warm Thursday.",
        "We moved down the block. Everybody found us in a day.",
      ])
      k.person(-0.8, -4, -PI / 2, 452)
    },
  }),
  // Green walls over old boards, and Christmas lights that never come down.
  mondays: () => ({
    name: "Mondays",
    label: "Go into Mondays",
    line: "Christmas lights, all year.",
    words: "The lights went up one December. Nobody took them down.",
    door: [-850.5, -9.5],
    out: PI,
    size: [11, 18, 4.6],
    wall: 0x1f5a44,
    dado: 0x6a3e26,
    tiles: [0x7a5636, 0x6e4c30],
    till: [-1.2, 0.6],
    fill(k, w, l, h) {
      k.add([0, h - 0.1, 0, w, 0.08, l, 0x7a4e2e])
      // The bar has clipped corners and a roof of its own.
      k.bar("z", -2.4, 0.8, 8, 1, 0x7a4a2c, 0xb87a44, 0xc99a62, {
        wall: 1.9,
        shelf: 0x5a3622,
      })
      k.add(
        [-2.4, 0, -3.8, 2, 1.36, 0.9, 0x7a4a2c],
        [-2.4, 1.36, -3.9, 2.3, 0.14, 1.2, 0xb87a44],
        [-2.2, 3, 0.8, 1.4, 0.8, 9.4, 0x7a4a2c],
      )
      k.solid(-2.8, -3.8, 2.4, 1.2)
      for (let i = 0; i < 5; i++)
        k.add([
          -1.46,
          3.1,
          -2.6 + i * 1.8,
          0.08,
          0.6,
          1.1,
          [0xd8c8a8, 0x8aa0b8, 0xc07a5a][i % 3],
          0.1,
        ])
      for (let z = -3.4; z < 5; z += 0.5)
        k.add([
          -1.4,
          3,
          z,
          0.12,
          0.12,
          0.12,
          [red, 0x3f9a4a, 0xffd04a, 0x4a9aff][abs(floor(z * 2)) % 4],
          1,
        ])
      // Arches of green between the bar and the side room.
      for (const z of [-5, -1, 3, 7])
        k.add(
          [3.2, 0, z, 0.5, h, 0.5, 0x7a4a2c],
          [3.2, 1.4, z, 0.56, h, 0.56, 0x1f5a44],
        )
      k.add([3.2, 3.2, 1, 0.4, 1.4, 12.4, 0x1f5a44])
      for (const z of [-3, 1, 5]) k.four(4.4, z, 0xa8703c, 0x5a3622, 0, 0.8)
      k.solids.length -= 3
      for (const z of [-3, 1, 5]) k.solid(4.5, z, 1.7, 2.6)
      const lights = [red, 0xffd04a, 0x3f9a4a, 0xff8ac0, 0x4a9aff]
      for (let z = -8; z < 8.6; z += 1.3)
        k.bulbs(z, z % 2 ? lights : [white, 0xffe2a0], h - 0.3, 0.34)
      k.frames(1, -8, 8, 2.2, 2, 1)
      k.add([5.1, 1.3, -6.6, 0.4, 0.9, 1.6, 0xb8b0a8])
      k.stool(1.4, -6.4, 0x2f7a5a)
      k.person(-3.9, 0.4, PI / 2, 461, "Behind the bar", [
        "They’re not Christmas lights. They’re lights.",
        "Small room. Big Monday.",
      ])
      k.person(0.2, -1.2, -PI / 2, 462)
    },
  }),
  // A long aquarium over the bottles, a polished wood bar with corners, blue
  // padding, and table lamps with beaded shades.
  vintage: () => ({
    name: "Vintage Spirits & Grill",
    label: "Go into Vintage",
    line: "A fish tank over the bar and lamps from your aunt’s house.",
    words: "The fish have seen every last call since you were in high school.",
    door: keep("vintage").at,
    out: keep("vintage").out,
    size: [17, 19, 4.8],
    wall: 0x9a9080,
    dado: 0x34506a,
    tiles: [0x5a4a40, 0x504238],
    till: [0, 0.6],
    fill(k) {
      k.add(
        [0, 0, 1.6, 8, 1.36, 0.8, 0x34506a],
        [0, 1.36, 1.5, 8.6, 0.16, 1.4, 0x9a5a30, 0.12],
      )
      for (const q of [-1, 1])
        k.add(
          [q * 3.8, 0, 4, 0.8, 1.36, 4.6, 0x34506a],
          [q * 3.9, 1.36, 4, 1.3, 0.16, 5, 0x9a5a30, 0.12],
        )
      k.solid(0, 3.8, 8.8, 5.6)
      for (let i = 0; i < 6; i++)
        k.stool(-3.2 + i * 1.28, 0.3, 0x3f6484, 0, true, "z", -1)
      for (const q of [-1, 1])
        for (const z of [3, 4.4, 5.8])
          k.stool(q * 5.2, z, 0x3f6484, 0, true, "x", q as Side)
      // The tank, lit from inside, and what swims in it.
      k.add(
        [0, 0, 6.4, 6.4, 1.8, 0.8, 0x3a2a28],
        [0, 2.7, 6.4, 5.4, 1.1, 0.9, 0x2f9ac0, 0.75],
        [0, 2.6, 6.4, 5.6, 0.12, 1, ink],
        [0, 3.8, 6.4, 5.6, 0.14, 1, ink],
      )
      ;[0xffa03a, 0xffe04a, 0xf0f0ff, 0xff6a5a, 0xffa03a].forEach((c, i) =>
        k.add(
          [-2 + i, 3 + (i % 3) * 0.22, 5.9, 0.34, 0.18, 0.08, c, 0.8],
          [-2.22 + i, 3 + (i % 3) * 0.22, 5.9, 0.1, 0.24, 0.06, c, 0.8],
        ),
      )
      for (const x of [-2.4, -0.6, 1.4, 2.4])
        k.add([x, 2.72, 5.92, 0.16, 0.5, 0.06, 0x3fae6a, 0.6])
      for (let i = 0; i < 14; i++)
        k.add([
          -2.8 + i * 0.43,
          1.8,
          6.2,
          0.16,
          0.42 + (i % 3) * 0.1,
          0.16,
          GLASS[i % 7],
          0.6,
        ])
      for (const x of [-3, 3])
        k.add(
          [x, 1.5, 1.5, 0.12, 0.5, 0.12, 0xb89a5a],
          [x, 1.95, 1.5, 0.5, 0.4, 0.5, 0xffca7a, 0.9],
        )
      for (const z of [-5.6, -2, 1.6, 5.2]) {
        k.booth(-7, z, 1, 0x34506a, 0x9a5a30)
        k.lamp(-7, z, 0xc8783a, 2.9, 0.8)
      }
      for (const z of [-5.6, -2, 1.6]) {
        k.booth(7, z, -1, 0x7a5a3a, 0x9a5a30)
        k.lamp(7, z, 0x5a8a7a, 2.9, 0.8)
      }
      k.four(2.4, -5.6, 0x9a5a30, 0x5a3a28)
      k.frames(-1, -7, 6, 2.6, 1, 1.4)
      k.tv(2, 0, 3.6, 1.8)
      k.neon(2, 5.4, 2.8, 0x4a7aff)
      k.person(0, 4.4, PI, 471, "Behind the bar", [
        "Don’t tap the glass. They hold grudges.",
        "Best table’s the one with the ugly lamp.",
      ])
      k.person(-7, -3.1, 0, 472, undefined, undefined, true)
    },
  }),
  // The old garage: painted ads flaking off the brick, road signs, one great
  // steel duct, roll-up doors of glass.
  luckys: () => ({
    name: "Lucky’s 1313 Brew Pub",
    label: "Go into Lucky’s 1313",
    line: "It fixed cars once. Now it fixes Saturdays.",
    words: "On game days the doors roll up and the street walks in.",
    door: keep("luckys").at,
    out: keep("luckys").out,
    size: [24, 20, 6.4],
    wall: 0x8a7868,
    dado: 0x5a4a40,
    tiles: [0x7a7470, 0x706a66],
    till: [-5.4, 1.2],
    fill(k, w, l, h) {
      k.joists(0x3a302c, 1.8, 0.4)
      k.add(
        [0, h - 1.5, -1, w - 1, 1, 1, 0xb0aeb8, 0.08],
        [0, h - 1.6, -1, w - 1, 1.2, 0.7, 0xa4a2ac, 0.08],
      )
      for (let x = -11; x < 12; x += 1.4)
        k.add([x, h - 1.64, -1, 0.12, 1.28, 1.14, 0xc4c2cc])
      k.brick(2, 0x9a5a44)
      // What the wall used to advertise.
      k.words(
        2,
        0,
        4.2,
        7,
        0.9,
        "BRAKES AXLES FRAMES",
        "#7a4a3c",
        "#d8c8a8",
        10,
      )
      ;[
        [-3.2, 0xffc53a],
        [3.2, 0xc5203a],
      ].forEach(([x, c]) => k.add([x, 2.6, 9.7, 1.1, 1.1, 0.1, c, 0.3, PI / 4]))
      k.words(2, 0, 3, 2.4, 1, "ROAD CLOSED", "#f4f0ea", "#1a1624", 11)
      // Glass doors that roll up, either side of that wall and on the street.
      for (const x of [-9, 9])
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++)
            k.add([
              x - 1.5 + i,
              0.2 + j * 1,
              9.62,
              0.9,
              0.9,
              0.08,
              0x9ac0e0,
              0.55,
            ])
      k.bar("x", -6, 2.8, 8.4, -1, 0x4a3a34, 0x8a5a3c, black, {
        back: true,
        wall: 2,
      })
      for (const [x, z] of [
        [3.4, -5],
        [7.8, -5],
        [3.4, -0.6],
        [7.8, -0.6],
        [7.8, 4],
      ])
        k.four(x, z, 0x8a5a3c, black)
      k.high("z", -9.6, -5, 3.4, 0x8a5a3c, black)
      k.high("z", -5.4, -5.6, 3.4, 0x8a5a3c, black)
      k.darts(1, 7)
      k.darts(-1, 7)
      // Tanks behind glass.
      for (const x of [2.4, 4])
        k.add(
          [x, 0, 7.8, 1.3, 2.8, 1.3, 0xc0bec8, 0.15],
          [x, 2.8, 7.8, 0.8, 0.4, 0.8, 0xd8d6e0, 0.15],
        )
      k.solid(3.2, 7.8, 3.2, 1.6)
      k.tv(2, -5.6, 3.6, 2.2)
      k.tv(2, 5.6, 3.6, 2.2)
      k.person(-6, 4, PI, 481, "Behind the bar", [
        "The kettles are right there. They can hear you.",
        "That stop sign’s real. The story about it isn’t.",
      ])
      k.person(3.4, -6.1, 0, 482, undefined, undefined, true)
    },
  }),
  // Down a brick stairwell under a blue neon arrow: low black ceiling, a white
  // bar top, glasses hung over it, tinsel.
  "city-bar": () => ({
    name: "City Bar",
    label: "Go down to City Bar",
    line: "Under State Street, behind a neon arrow.",
    words: "One floor down. It could be any hour at all.",
    door: [-1002, -11],
    out: 0,
    size: [13, 19, 3.9],
    wall: 0x3a3c4c,
    dado: 0x2a2c3a,
    tiles: [0x4a4048, 0x423a42],
    till: [-1.4, 1],
    fill(k, w, l, h) {
      k.brick(1, 0x9a8468, -9.2, 9.2, 1.2, 3.8)
      k.brick(-1, 0x9a8468, -9.2, -4.6, 1.2, 3.8)
      k.bar("z", -3, 1.6, 9.4, 1, 0x24222e, 0xf0eef4, black, {
        wall: 1.9,
        shelf: 0x4a3428,
      })
      // Slats over the bar with glasses upside down and tinsel along the edge.
      k.add([-3, 3, 1.6, 1.8, 0.16, 9.4, 0x5a3e2c])
      for (let i = 0; i < 20; i++)
        k.add([
          -3.3 + (i % 2) * 0.6,
          2.66,
          -2.8 + floor(i / 2) * 0.94,
          0.2,
          0.32,
          0.2,
          0xe0ecf4,
          0.4,
        ])
      for (let i = 0; i < 32; i++)
        k.add([
          -2.08,
          2.98 + (i % 3) * 0.05,
          -3 + i * 0.3,
          0.16,
          0.16,
          0.2,
          i % 2 ? 0xd8d8e8 : 0xa8a8c0,
          0.5,
        ])
      // The arrow.
      k.add(
        [6.2, 1.5, -6, 0.1, 2, 0.8, 0x2f6ad0, 0.9],
        [6.12, 1.4, -6, 0.08, 2.2, 0.1, 0xffe04a, 1],
        [6.16, 2.3, -6, 0.1, 1.2, 1.2, red, 0.5],
      )
      k.words(1, -6, 2.6, 0.9, 0.5, "CITY", "#2f6ad0", "#ffffff", 11)
      for (const z of [-2.6, 1, 4.6]) k.booth(5.1, z, -1, 0x2f3a6a, 0x6a4a3a)
      k.high("x", 0.4, -6, 2.6, 0x6a4a3a, black)
      for (const z of [-4, 0, 4])
        k.add([1.4, h - 0.16, z, 0.4, 0.12, 0.4, 0x4a7aff, 1])
      k.tv(2, 2.4, 2, 2)
      k.neon(-1, 7, 2.2, red)
      k.person(-4.5, 1, PI / 2, 491, "Behind the bar", [
        "No windows. That’s on purpose.",
        "Watch your head on the pipe. Everybody finds the pipe.",
      ])
      k.person(5.1, -0.1, 0, 492, undefined, undefined, true)
    },
  }),
  // Flowered paper, a patterned pillar, red metal chairs, and a ring of green
  // light over the counter.
  "ians-pizza": () => ({
    name: "Ian’s Pizza",
    label: "Go into Ian’s",
    line: "Slices under a green halo, across from the Capitol.",
    words: "The line moves fast. Know what you want.",
    door: [-222.5, -8],
    out: 0,
    size: [18, 18, 5.6],
    wall: 0xb89a68,
    dado: 0x2a2024,
    tiles: [0x6a5c54, 0x5e524a],
    till: [4.2, 3],
    buy: "a slice",
    fill(k, w, l, h) {
      // The paper: small flowers in a grid.
      let i = 0
      for (const q of [-1, 1])
        for (let z = -8; z < 8.4; z += 0.9)
          for (let y = 1.7; y < 5; y += 0.8, i++)
            k.add([
              q * 8.92,
              y + (i % 2) * 0.2,
              z,
              0.06,
              0.3,
              0.3,
              [0xc85a3a, 0x7a8a4a, 0xe0b04a, 0x8a4a5a][i % 4],
              0.08,
            ])
      k.add(
        [0, h - 0.5, -2, w, 0.5, 0.5, 0x2a1c1e],
        [0, h - 0.5, 4, w, 0.5, 0.5, 0x2a1c1e],
      )
      // The pillar.
      k.add(
        [-3, 0, 1.6, 1.1, h, 1.1, 0x9ab4b8],
        [-3, h - 1, 1.6, 1.5, 0.3, 1.5, 0xf0ece4],
        [-3, h - 1.5, 1.6, 1.16, 0.16, 1.16, 0xff6a4a, 1],
      )
      for (let j = 0; j < 14; j++)
        k.add([
          -3 + ((j % 3) - 1) * 0.36,
          0.3 + j * 0.3,
          1.02,
          0.2,
          0.2,
          0.05,
          [red, 0x3f7a5a, 0xe0b04a, 0x5a4a9a][j % 4],
          0.1,
        ])
      k.solid(-3, 1.6, 1.3, 1.3)
      // The counter, the case of pies, and the ring over it.
      k.add(
        [4.4, 0, 4.6, 7.4, 1.3, 1.1, 0x4a3a3a],
        [4.4, 1.3, 4.6, 7.8, 0.16, 1.5, maple],
        [3.4, 1.46, 4.6, 4.6, 0.9, 0.9, 0xffe8c0, 0.35],
      )
      for (let j = 0; j < 4; j++)
        k.add(
          [1.8 + j * 1.1, 1.5, 4.5, 0.9, 0.08, 0.7, 0xd89a48],
          [
            1.8 + j * 1.1,
            1.58,
            4.5,
            0.76,
            0.05,
            0.56,
            [0xf4c84a, 0xd84a3a, 0xe8dca8, 0xc8783a][j],
            0.2,
          ],
        )
      k.solid(4.4, 4.7, 8, 1.6)
      for (let j = 0; j < 20; j++) {
        const a = (j / 20) * PI * 2
        k.add([
          4.2 + Math.cos(a) * 2.4,
          4.3,
          3.4 + sin(a) * 2.4,
          0.76,
          0.14,
          0.16,
          0x4aff8a,
          1,
          a + PI / 2,
        ])
      }
      k.add(
        [4.4, 0, 8.4, 7.4, 2.6, 0.9, 0x8a8a96],
        [2.8, 0.9, 7.9, 2, 0.6, 0.1, 0xff9a3a, 0.9],
        [6, 0.9, 7.9, 2, 0.6, 0.1, 0xff9a3a, 0.9],
      )
      for (const [x, z] of [
        [-6.4, -5],
        [-2.6, -5],
        [-6.4, -1],
        [-6.4, 4.6],
        [6, -4.4],
        [2.4, -1.4],
      ])
        k.four(x, z, maple, red)
      for (const x of [-5, 0, 5])
        k.add([x, h - 0.7, -5, 1.1, 0.2, 1.1, white, 0.9])
      k.words(2, -4.6, 3.4, 3, 1.4, "ians", "#c5203a", "#ffffff", 18)
      k.person(4.4, 6.2, PI, 501, "Behind the counter", [
        "It’s a noodle. On a pizza. Trust the process.",
        "Late is when we’re busy. Early is when we’re making it.",
      ])
      k.person(-6.4, -6.2, 0, 502, undefined, undefined, true)
    },
  }),
  // A whole oak in the middle of the room, its branches out over the bar.
  pauls: () => ({
    name: "Paul’s Club",
    label: "Go into Paul’s Club",
    line: "The bar with the tree in it.",
    words: "Yes, it’s a tree. Yes, it’s indoors.",
    door: [-344.8, -9.6],
    out: 0,
    size: [12, 19, 5.8],
    wall: 0xb0a48e,
    dado: 0x6a4a34,
    tiles: [0x4a4450, 0x8a8480],
    till: [0.2, 1.6],
    fill(k) {
      k.duct(3, 0xb8b6c0)
      k.bar("z", 2.4, 1.6, 10, -1, 0x7a4e30, 0xc08a50, 0x24403a, {
        back: true,
        wall: 2,
        shelf: 0x8a6240,
      })
      // The trunk and four limbs, hung with leaves and small lights.
      for (const [y, a] of [
        [0, 1.5],
        [0.7, 1.2],
        [2, 1.1],
        [3.4, 1.2],
      ])
        k.add(
          [-1.2, y, -3, a, 1.5, a, 0x5a3e2a],
          [-1.2 + a * 0.4, y, -3 - a * 0.3, 0.2, 1.5, 0.2, 0x4a3020],
        )
      k.solid(-1.2, -3, 1.7, 1.7)
      const limbs: [number, number, number, number, number][] = [
        [-1.2, 4.1, 0.6, 0.4, 7],
        [1.2, 4.4, -3, 5, 0.4],
        [-3, 4.3, -4, 3.6, 0.4],
        [-0.6, 4.5, -5.6, 0.36, 5],
      ]
      limbs.forEach(([x, y, z, a, b]) => k.add([x, y, z, a, 0.36, b, 0x5a3e2a]))
      for (let i = 0; i < 74; i++) {
        const t = i % 4,
          [x, y, z, a, b] = limbs[t],
          u = sin(i * 12.99) * 0.5,
          v = sin(i * 7.77 + 1) * 0.5
        k.add([
          x + (a > 1 ? u * a : u * 2),
          y - 0.3 + sin(i * 3.1) * 0.5,
          z + (b > 1 ? v * b : v * 2),
          0.7,
          0.3,
          0.6,
          i % 3 ? 0x3f6a44 : 0x55804e,
        ])
        if (i % 2)
          k.add([
            x + (a > 1 ? v * a : v * 2.2),
            y - 0.5,
            z + (b > 1 ? u * b : u * 2.2),
            0.1,
            0.1,
            0.1,
            0xffe6a8,
            1,
          ])
      }
      for (const z of [-1, 4]) k.add([1.2, 3, z, 0.7, 0.6, 0.7, 0xfff0d0, 0.9])
      for (const z of [0.6, 4, 7.2]) k.booth(-4.6, z, 1, 0x24403a, 0xa87444)
      k.high("z", -4.2, -6, 2.6, 0xa87444, 0x24403a)
      k.tv(2, -2, 3, 2)
      k.person(3.9, 1, -PI / 2, 511, "Behind the bar", [
        "We moved. The tree moved too. That was a day.",
        "Water it? Friend, it’s been dead since before you were born.",
      ])
      k.person(0.8, 3.4, PI / 2, 512)
    },
  }),
  // One long lit bar of ribbed steel, screens over it, ducts, dart machines.
  doubleu: () => ({
    name: "The Double U",
    label: "Go into the Double U",
    line: "Ribbed steel, a glowing bar and a deck on the roof.",
    words: "Two U’s, one bar. Somebody was very pleased with that.",
    door: keep("doubleu").at,
    out: keep("doubleu").out,
    size: [15, 21, 5.8],
    wall: 0xb0a89c,
    dado: 0x4a4a56,
    tiles: [0xa87444, 0x9c6a3c],
    till: [2, 2.2],
    fill(k, w, l, h) {
      k.duct(-4, 0xb8b6c0)
      k.duct(1.6, 0xa8a6b0)
      k.brick(-1, 0x5a4a48, -10, -2)
      k.add(
        [4.2, 0, 2.6, 0.9, 1.1, 11, 0x9a98a4],
        [3.6, 1.1, 2.6, 0.5, 0.3, 11, 0xfff0d8, 1],
        [4.1, 1.4, 2.6, 1.5, 0.14, 11.3, black],
        [2.6, 0, -2.9, 3, 1.1, 0.9, 0x9a98a4],
        [2.6, 1.1, -3.3, 3, 0.3, 0.3, 0xfff0d8, 1],
        [2.6, 1.4, -2.9, 3.3, 0.14, 1.4, black],
      )
      for (let z = -2.6; z < 8; z += 0.3)
        k.add([3.72, 0, z, 0.06, 1.1, 0.08, 0x7a7886])
      k.solid(4.2, 2.6, 1.7, 11.2)
      k.solid(2.6, -2.9, 3.4, 1.6)
      for (let i = 0; i < 6; i++) k.stool(2.6, 0 + i * 1.4, black)
      for (const z of [-0.6, 1.8, 4.2, 6.6]) k.tv(1, z, 3, 2)
      for (let i = 0; i < 20; i++)
        k.add([
          7,
          1.5 + (i % 2) * 0.7,
          -2 + floor(i / 2) * 1,
          0.2,
          0.44,
          0.2,
          GLASS[i % 7],
          0.6,
        ])
      k.add(
        [7.1, 1.4, 2.6, 0.6, 0.1, 10, black],
        [7.1, 0, 2.6, 0.6, 1.4, 10, 0x34323e],
      )
      for (const [x, z] of [
        [-4.6, -5],
        [-0.6, -6.4],
        [-4.6, -0.6],
        [-1.4, 1.4],
        [-4.6, 4],
        [-1.4, 6],
      ]) {
        k.add(
          [x, 1.3, z, 1.2, 0.1, 1.2, black, 0.05],
          [x, 1.4, z, 0.8, 0.02, 0.2, red, 0.3],
          [x, 0, z, 0.18, 1.3, 0.18, black],
          [x, 0, z, 0.8, 0.08, 0.8, black],
        )
        for (const [a, b] of [
          [0.9, 0],
          [-0.9, 0],
          [0, 0.9],
          [0, -0.9],
        ])
          k.stool(x + a, z + b, black)
        k.solid(x, z, 2.4, 2.4)
      }
      k.darts(-1, -8)
      k.darts(-1, 8)
      for (let i = 0; i < 9; i++)
        k.add([
          -6 + i * 1.5,
          h - 0.5,
          -2 + (i % 3) * 2,
          0.2,
          0.3,
          0.2,
          0xfff0d0,
          1,
        ])
      k.words(2, -2, 3.4, 3.4, 1.4, "UU", "#8a2430", "#ffffff", 18)
      k.person(5.7, 2, -PI / 2, 521, "Behind the bar", [
        "Deck opens in April. Or whenever somebody insists.",
        "Seat by the door sees everything. Seat by the darts regrets it.",
      ])
      k.person(-4.6, -6, 0, 522)
    },
  }),
  // A wall of red-framed glass over Regent with a counter along it.
  sconnie: () => ({
    name: "SconnieBar",
    label: "Go into SconnieBar",
    line: "Red window frames, two blocks from kickoff.",
    words: "On a Saturday this counter is the best seat on Regent.",
    door: keep("sconnie").at,
    out: keep("sconnie").out,
    size: [14, 17, 4.6],
    wall: 0x5a3a2e,
    dado: 0xa86a38,
    tiles: [0x34303a, 0x2e2a34],
    till: [-0.6, 3.6],
    fill(k, w, l, h) {
      k.add(
        [4.4, 0.95, -7.8, 5, 0.12, 0.7, 0x3a2a28],
        [-4.4, 0.95, -7.8, 5, 0.12, 0.7, 0x3a2a28],
      )
      for (let i = 0; i < 4; i++)
        for (const q of [-1, 1])
          k.stool(q * (2.6 + i * 1.2), -6.8, black, 0, true, "z", 1)
      k.solid(4.6, -7.4, 5.4, 1.8)
      k.solid(-4.6, -7.4, 5.4, 1.8)
      k.add([0, h - 0.7, -7.4, w, 0.4, 1.6, 0x8a1c28])
      for (let x = -6; x <= 6; x += 1.5)
        if (abs(x) > 1.6) k.add([x, 1, -8.3, 0.14, 3, 0.14, red])
      k.bar("x", 0, 5, 9.4, -1, 0xa86a38, 0xc89050, black, {
        back: true,
        wall: 1.9,
        shelf: 0x6a4228,
      })
      for (const z of [-3.6, 0]) k.booth(-5.6, z, 1, 0x8a1c28, 0xc89050)
      for (const z of [-3.6, 0]) k.booth(5.6, z, -1, 0x8a1c28, 0xc89050)
      k.high("x", 0, -2.2, 3.4, 0xc89050, black)
      for (const x of [-4, 0, 4]) k.tv(2, x, 3.1, 2.2)
      for (const z of [-5.4, -1.8, 1.8]) k.jersey(1, z, 2.2)
      k.neon(-1, -2, 2.6, red)
      k.person(0, 6.2, PI, 531, "Behind the bar", [
        "You say it like it’s spelled.",
        "Game’s at eleven. We’re ready at seven.",
      ])
      k.person(-1.2, -3.6, 0, 532)
    },
  }),
  // Low ceiling tiles, one wall of rough stone, wood backed chairs, fans.
  jordans: () => ({
    name: "Jordan’s Big 10 Pub",
    label: "Go into Jordan’s",
    line: "Eleven to eighteen schools, depending on the year.",
    words: "The Big Ten has eighteen teams. Nobody has updated the sign.",
    door: keep("jordans").at,
    out: keep("jordans").out,
    size: [14, 23, 3.9],
    wall: 0x8a7a64,
    dado: 0x5a4030,
    tiles: [0x5a5048, 0x504640],
    till: [-1.6, 5],
    fill(k, w, l, h) {
      for (let x = -w / 2 + 1.4; x < w / 2; x += 1.4)
        k.add([x, h - 0.04, 0, 0.06, 0.04, l, 0x9a9488])
      for (let z = -l / 2 + 1.4; z < l / 2; z += 1.4)
        k.add([0, h - 0.04, z, w, 0.04, 0.06, 0x9a9488])
      // The stone wall.
      let i = 0
      for (let y = 0; y < 2.6; y += 0.36)
        for (let z = -10.6; z < 6; z += 0.9 + (i % 3) * 0.3, i++)
          k.add([
            6.86,
            y,
            z,
            0.14 + (i % 4) * 0.05,
            0.33,
            0.84 + (i % 3) * 0.3,
            [0x9a8a70, 0x8a7a62, 0xa8987c, 0x7e7058][i % 4],
          ])
      for (const x of [-1.4])
        for (const z of [-5, 0.6]) {
          k.add([x, 0, z, 0.6, h, 0.6, 0xb8844c])
          k.solid(x, z, 0.8, 0.8)
        }
      k.bar("x", -1.6, 6.6, 9, -1, 0x6a4430, 0xa87444, 0x7a4a34, {
        back: true,
        wall: 2.1,
      })
      k.high("z", 1.6, -5.4, 3.4, 0x8a4a30, 0x7a4a34)
      k.high("z", 1.6, 0.4, 3.4, 0x8a4a30, 0x7a4a34)
      for (const z of [-7.4, -3.6, 0.4, 4.4])
        k.four(5, z, 0x8a4a30, black, 0, 1.2)
      for (const z of [-6.6, -2.4, 1.8]) k.booth(-5.6, z, 1, 0x6a1c2a, 0x8a4a30)
      for (const z of [-6, -2.4, 1.6]) k.tv(1, z, 2.6, 2.2)
      for (const [x, z] of [
        [1.6, -3],
        [-2, 3],
      ])
        k.add(
          [x, h - 0.5, z, 0.2, 0.5, 0.2, 0x3a2a24],
          [x, h - 0.55, z, 3, 0.05, 0.4, 0x4a3428],
          [x, h - 0.55, z, 0.4, 0.05, 3, 0x4a3428],
        )
      k.words(-1, -10, 2.4, 1.6, 0.9, "BIG 10", "#9a1f34", "#ffffff", 13)
      k.person(-1.6, 7.8, PI, 541, "Behind the bar", [
        "Back room’s for parties. You look like a party.",
        "Pick a school. Pick carefully.",
      ])
      k.person(5, -8.6, 0, 542, undefined, undefined, true)
    },
  }),
  // A church hall: timber trusses, a balcony with a rail along one side over the
  // bar, and Bucky in the outline of the state at the far end.
  churchkey: () => ({
    name: "The Church Key",
    label: "Go into the Church Key",
    line: "Stained light and a congregation in red.",
    words: "It was a church. In a way, on Saturdays, it still is.",
    door: keep("churchkey").at,
    out: keep("churchkey").out,
    size: [14, 24, 8.4],
    wall: 0x5a3030,
    dado: 0x3a2020,
    tiles: [0x7a4a34, 0x6e422e],
    till: [-2.4, -1],
    fill(k, w, l, h) {
      // Trusses under a pale ceiling.
      for (let z = -10; z < 12; z += 3) {
        k.add([0, h - 1.4, z, w, 0.34, 0.34, 0x3a2420])
        for (const q of [-1, 1])
          k.add(
            [q * 5.4, h - 2.4, z, 0.3, 2.4, 0.3, 0x3a2420],
            [q * 2.6, h - 1.4, z, 0.3, 1.4, 0.3, 0x3a2420],
          )
      }
      for (const x of [-4.4, 0, 4.4])
        k.add([x, h - 0.2, 0, 0.3, 0.2, l, 0x3a2420])
      k.bar("z", -4.6, -1, 13, 1, 0x4a2c22, 0x8a5636, black, { wall: 1.7 })
      // The balcony above it, full of people already.
      k.add(
        [-5, 4, -1, 4, 0.34, 15, 0x4a2c22],
        [-3.1, 4.3, -1, 0.1, 1.1, 14.6, 0xa8845a, 0.1],
      )
      k.rail("z", -3, -1, 14.6, 4.3, black, 0x4a2c22)
      for (let i = 0; i < 9; i++)
        k.add(
          [
            -4 - (i % 2) * 0.8,
            4.34,
            -7.4 + i * 1.6,
            0.7,
            1.1,
            0.5,
            i % 3 ? red : white,
          ],
          [
            -4 - (i % 2) * 0.8,
            5.44,
            -7.4 + i * 1.6,
            0.44,
            0.46,
            0.44,
            [0xe8c0a0, 0xa87858, 0xf0d0b0][i % 3],
          ],
          [
            -4 - (i % 2) * 0.8,
            5.86,
            -7.4 + i * 1.6,
            0.48,
            0.14,
            0.48,
            [0x4a3020, 0x2a1c18, 0xc89a4a][i % 3],
          ],
        )
      // Pointed windows in colored glass on the other side.
      ;[-9, -6, -3, 0, 3, 6].forEach((z, i) => {
        const c = [0x4a7aff, 0xff8a4a, 0x4ac08a, 0xe04a8a, 0xffd04a, 0x4a7aff][
          i
        ]
        k.add(
          [6.86, 2, z, 0.12, 2.8, 1.3, 0x8a8078],
          [6.78, 2.1, z, 0.08, 2.4, 1, c, 0.8],
          [6.78, 4.5, z, 0.08, 0.4, 0.6, c, 0.8],
          [6.72, 2.1, z, 0.06, 2.8, 0.08, 0x3a2420],
        )
      })
      for (const z of [-6.4, -2.4, 1.6])
        k.high("z", 4.4, z, 2.6, 0x8a5636, black)
      k.darts(1, 9)
      for (const z of [-5, -1, 3])
        k.neon(-1, z, 3.1, [0x4a7aff, red, 0xffd04a][(z + 5) / 4])
      // The mascot's red sweater, on the state, on the end wall.
      k.add(
        [2, 3.2, 11.8, 4, 3.6, 0.1, 0x8a2430, 0.1],
        [2, 3.7, 11.7, 2.4, 2, 0.1, white, 0.15],
        [1.4, 5.7, 11.7, 1.6, 0.6, 0.1, white, 0.15],
        [3.3, 4.6, 11.7, 0.4, 1.2, 0.1, white, 0.15],
      )
      k.add(
        [2, 3.8, 11.6, 0.9, 1, 0.1, red, 0.2],
        [2, 4.8, 11.6, 0.8, 0.7, 0.1, 0xf4f0ea, 0.2],
        [1.8, 4.85, 11.55, 0.16, 0.6, 0.06, ink],
        [2.2, 4.85, 11.55, 0.16, 0.6, 0.06, ink],
      )
      k.stairs(-5.4, 7.6, 1.8, 4)
      k.tv(2, -2.6, 3, 2.4)
      k.person(-5.8, -1.4, PI / 2, 551, "Behind the bar", [
        "Balcony sings back. You’ll see.",
        "Confession’s at the end of the bar.",
      ])
      k.person(2.4, -4, PI / 2, 552)
      k.person(1.4, 3.6, -PI / 2, 553)
    },
  }),
  // Gray and black with white factory lamps, a wood bar that bends round a
  // mirror, and the name in white light.
  "moon-bar": () => ({
    name: "Moon Bar",
    label: "Go into Moon Bar",
    line: "The newest name on Gorham, with a stage upstairs.",
    words: "It was an Irish pub till 2025. Now it’s a moon.",
    door: [-659.8, 21.7],
    out: 0.74,
    size: [13, 21, 5.6],
    wall: 0x5a5a62,
    dado: 0x2a2a34,
    tiles: [0x7a746c, 0x706a62],
    till: [-0.4, -1.4],
    fill(k) {
      k.bar("z", -2.6, 1.2, 9, 1, 0x8a8a94, 0x7a4a2c, 0x34343e, {
        back: true,
        wall: 2,
        shelf: black,
      })
      k.add(
        [-3.4, 0, -4, 2.6, 1.36, 0.9, 0x8a8a94],
        [-3.4, 1.36, -4, 2.9, 0.14, 1.3, 0x7a4a2c],
      )
      k.solid(-3.4, -4, 3, 1.4)
      // The mirror in its black frame.
      k.add(
        [-6.3, 1.6, 1.2, 0.2, 3, 9.4, black],
        [-6.18, 1.9, 1.2, 0.08, 2.4, 8.8, 0x9ab0c0, 0.35],
        [-6, 4.2, 1.2, 0.8, 0.9, 9.6, black],
      )
      k.pictures.push({
        wide: 3.6,
        high: 0.7,
        at: [-5.56, 4.65, 1.2],
        yaw: PI / 2,
        w: 90,
        h: 18,
        draw: sheet(90, 18, "#22202c", [["MOON BAR", 8, 3, 13, "#ffffff"]]),
      })
      for (const z of [-5, -1.6, 1.8, 5.2]) k.lamp(-0.6, z, white, 3.7, 1.2)
      k.lamp(3.6, -3, white, 3.7, 1.2)
      k.stairs(3.4, 5.6, 2.4, 4.4)
      k.duct(5.2, 0xd0d0d8, 4.6)
      for (const z of [-6, -2.4, 1.2]) k.booth(5, z, -1, 0x24242e, 0x7a4a2c)
      k.add(
        [6.36, 2.6, -2.4, 0.08, 1.8, 1.8, 0xf4f0e0, 0.8],
        [6.3, 2.9, -2, 0.08, 1.4, 1.2, 0x5a5a62],
      )
      k.tv(-1, -7, 3, 2)
      k.person(-4.1, 0.8, PI / 2, 561, "Behind the bar", [
        "Stage is upstairs. So is the good light.",
        "Three of us went to school here. We just never left.",
      ])
      k.person(0.4, -0.6, -PI / 2, 562)
    },
  }),
  // Supper club orange: beaded lamps with beer crests, red paper lanterns, and a
  // wall of cabinets to the ceiling.
  "old-fashioned": () => ({
    name: "The Old Fashioned",
    label: "Go into the Old Fashioned",
    line: "A Wisconsin tavern, across from the Capitol.",
    words: "Beadboard, lanterns and every crest in the state.",
    door: [54.4, -140.2],
    out: 2.4,
    size: [16, 23, 5.6],
    wall: 0x7a3e24,
    dado: 0x4a2818,
    tiles: planks,
    till: [2.6, 1],
    fill(k, w, l, h) {
      for (let x = -w / 2 + 0.4; x < w / 2; x += 0.5)
        k.add([x, h - 0.06, 0, 0.06, 0.05, l, 0x4a2414])
      k.bar("z", 4.6, 1, 13, -1, 0x4a2c1c, 0x8a5430, 0x5a2a1c, {
        back: true,
        wall: 2.2,
        shelf: 0x5a3420,
      })
      // Cabinets right up the wall behind it.
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 2; j++)
          k.add(
            [7.5, 3.3 + j * 1, -5 + i * 1.5, 0.6, 0.94, 1.4, 0x6a3e24],
            [7.16, 3.44 + j * 1, -5 + i * 1.5, 0.06, 0.66, 1.1, 0x9ab0a8, 0.25],
          )
      for (let i = 0; i < 9; i++)
        k.add([6.2, 4.6, -5.4 + i * 1.6, 0.66, 0.6, 0.66, 0xe0402a, 0.75])
      for (const [x, z] of [
        [2.4, -3.6],
        [2.4, 1],
        [2.4, 5.6],
        [-4.8, -5],
        [-4.8, 0],
        [-4.8, 5],
      ]) {
        k.lamp(x, z, 0xd8782a, 3.3, 1.3)
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * PI * 2
          k.add([
            x + Math.cos(a) * 0.68,
            3,
            z + sin(a) * 0.68,
            0.3,
            0.32,
            0.06,
            [0x2f4a8a, 0xf0e4c8, red][i % 3],
            0.4,
            a + PI / 2,
          ])
        }
      }
      for (const z of [-6.6, -3, 0.6, 4.2, 7.8])
        k.booth(-6.4, z, 1, 0x5a2a1c, 0x8a5430)
      for (const z of [-5.4, -1, 3.6, 8]) k.four(-2.4, z, 0x8a5430, 0x4a2818)
      k.frames(-1, -9, 9, 2.4, 2)
      k.tv(1, -8, 3, 1.6)
      k.person(6, 0.6, -PI / 2, 571, "Behind the bar", [
        "Brandy. It’s always brandy. Don’t ask what else there is.",
        "Squeak? That’s how you know they’re fresh.",
      ])
      k.person(-6.4, -4.1, 0, 572, undefined, undefined, true)
      k.person(-2.4, -2.1, 0, 573, undefined, undefined, true)
    },
  }),
  // Teal and black tile, black hexagons underfoot, big leaves, a chandelier.
  botanist: () => ({
    name: "The Botanist Social",
    label: "Go into the Botanist",
    line: "Black hexagons and a great many leaves.",
    words: "Some of the plants are real. It would be rude to check.",
    door: [-352.2, -9.6],
    out: 0,
    size: [11, 19, 5.4],
    wall: 0x24343a,
    dado: 0x1c2a30,
    tiles: [0x24222c, 0x2c2a36],
    tile: 1,
    till: [-1, 2],
    fill(k, w, l, h) {
      let i = 0
      for (let y = 1.4; y < 5; y += 0.4)
        for (let z = -9; z < 9; z += 1.1, i++)
          k.add([
            5.42,
            y,
            z + (floor(y * 2.5) % 2) * 0.5,
            0.08,
            0.36,
            1.04,
            [0x4a9a92, 0x24343a, 0x5aaaa2, 0x3a7a78][(i * 5) % 4],
            0.08,
          ])
      k.bar("z", -3, 2, 9, 1, 0x3a5a54, 0xb8a070, 0x2f6a5c, {
        wall: 1.8,
        shelf: 0xa8884a,
      })
      for (const [x, z, s] of [
        [-4.4, -7.6, 1.3],
        [4.2, -7.8, 1.2],
        [2.6, -8, 0.9],
        [4.4, 0, 1.1],
        [4.4, 8, 1.3],
      ])
        k.plant(x, z, s)
      // Sofas round low tables.
      for (const z of [-4, 4]) {
        k.add(
          [4.6, 0, z, 1.1, 0.7, 2.8, 0x2f2a34],
          [5, 0.7, z, 0.4, 0.8, 2.8, 0x2f2a34],
          [2.8, 0.7, z, 1.3, 0.1, 1.3, 0x7a4a30],
          [2.8, 0, z, 0.2, 0.7, 0.2, 0xb8a070],
          [1.3, 0, z, 0.8, 0.6, 0.9, 0x2f6a5c],
        )
        k.solid(4, z, 3.4, 3)
        k.solid(1.3, z, 1, 1.1)
      }
      // The chandelier.
      k.add(
        [1, 4.4, -4, 0.08, 1, 0.08, 0xb8a070],
        [1, 4.3, -4, 1.4, 0.1, 1.4, 0xb8a070],
      )
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * PI * 2
        k.add([
          1 + Math.cos(a) * 0.8,
          4.4,
          -4 + sin(a) * 0.8,
          0.1,
          0.3,
          0.1,
          0xffe6b0,
          1,
        ])
      }
      for (let j = 0; j < 10; j++)
        k.add([
          -4 + (j % 5) * 0.4,
          h - 0.6 - (j % 3) * 0.3,
          -2 + j * 0.9,
          0.5,
          0.7,
          0.5,
          j % 2 ? 0x3f8a5c : 0x2f6a48,
        ])
      k.person(-4.4, 1.6, PI / 2, 581, "Behind the bar", [
        "The big one by the window is called Gerald.",
        "Sit anywhere. Not on Gerald.",
      ])
      k.person(0.2, 3, -PI / 2, 582)
    },
  }),
  // Brick washed purple, small tables all pointed at one stool.
  comedy: () => ({
    name: "Comedy on State",
    label: "Go down to Comedy on State",
    line: "One stool, one microphone and a brick wall.",
    words: "Front row will be talked to. You were warned.",
    door: [-331, -10],
    out: 0,
    size: [18, 20, 5],
    wall: 0x34283c,
    dado: 0x241c2a,
    tiles: [0x3a3040, 0x342a3a],
    till: [-6.6, -4.4],
    fill(k, w, l, h) {
      k.brick(2, 0x7a4a9a)
      k.brick(-1, 0x9a8264, 0, 9.6)
      k.add(
        [0, 0, 8.4, 9, 0.6, 3, 0x241c2a],
        [0, 0.6, 8.4, 9, 0.05, 3, 0x5a3a2a],
        [0, 0.65, 7.6, 0.08, 1.5, 0.08, steel],
        [0, 2.1, 7.5, 0.16, 0.16, 0.26, ink],
        [1.2, 0.65, 8.2, 0.5, 1.1, 0.5, 0x7a4a30],
      )
      k.solid(0, 8.4, 9.2, 3.2)
      k.words(2, 0, 3.4, 4.6, 1.5, "COMEDY ON STATE", "#2a5a9a", "#ffffff", 11)
      for (let i = 0; i < 6; i++)
        k.add([
          -4 + i * 1.6,
          0.66,
          9.7,
          0.6,
          0.12,
          0.2,
          [0xc85aff, 0x8a5aff][i % 2],
          1,
        ])
      for (const x of [-6, -2, 2, 6])
        for (const z of [4.4, 1, -2.4]) {
          if (x < -5 && z < 0) continue
          k.add(
            [x, 0.98, z, 1, 0.1, 1, 0x2a2430],
            [x, 0, z, 0.14, 0.98, 0.14, ink],
            [x, 1.08, z, 0.14, 0.18, 0.14, 0xff8a4a, 1],
          )
          for (const q of [-0.9, 0, 0.9])
            k.add(
              [x + q, 0, z - 1, 0.5, 0.55, 0.5, 0x4a2a34],
              [x + q, 0.55, z - 1.24, 0.5, 0.7, 0.08, 0x4a2a34],
            )
          k.solid(x, z - 0.4, 2.6, 2)
        }
      k.bar("z", -7.4, -5, 5.4, 1, 0x3a2a34, 0x8a5636, black, {
        wall: 1.1,
        stools: false,
      })
      for (const x of [-3, 0, 3])
        k.add([x, h - 0.7, 4, 0.4, 0.4, 0.4, 0xfff0d0, 1])
      k.person(0, 7.9, PI, 591, "At the microphone", [
        "So I went to a Wisconsin parking lot. Forty minutes. Lovely people.",
        "You, in the hat. What do you study? No, what do you actually do?",
      ])
      k.person(-2, 3.4, 0, 592, undefined, undefined, true)
      k.person(2.9, 3.4, 0, 593, undefined, undefined, true)
      k.person(2, 0, 0, 594, undefined, undefined, true)
    },
  }),
  // 1906: red walls, cream and gold boxes stepping down the side, a big flat
  // floor, two shallow tiers at the back, and a chandelier.
  majestic: () => ({
    name: "The Majestic",
    label: "Go into the Majestic",
    line: "Gold boxes, red walls, and a floor for standing.",
    words: "Doors were at seven. Stand wherever you can see.",
    door: [260, 13.6],
    out: PI,
    size: [21, 28, 11],
    wall: 0x6a1f2a,
    dado: 0x4a141c,
    tiles: [0x9a4a34, 0x8e4230],
    till: [7.6, -8],
    fill(k, w) {
      const cream = 0xe0c488,
        green = 0x4a5a44
      // The stage and its arch.
      k.add(
        [0, 0, 11.6, 16, 1.2, 4.6, 0x3a2420],
        [0, 1.2, 11.6, 16, 0.06, 4.6, 0xa87444],
        [0, 7.4, 9.6, 17, 1.4, 0.7, cream, 0.1],
        [0, 8.8, 9.6, 14, 0.5, 0.5, green],
      )
      for (const q of [-1, 1])
        k.add(
          [q * 8.4, 0, 9.6, 1.6, 7.6, 0.8, cream, 0.1],
          [q * 7.4, 0, 9.5, 0.3, 7.4, 0.6, green],
          [q * 6.4, 1.26, 12, 1.8, 3.4, 1.4, ink],
        )
      k.solid(0, 11.7, 21, 5)
      k.add([0, 1.26, 13.6, 13, 5.6, 0.1, 0x3a2a6a, 0.25])
      for (let i = 0; i < 9; i++)
        k.add([
          -6 + i * 1.5,
          6.9,
          10,
          0.4,
          0.4,
          0.4,
          [0xff4a8a, 0x4a9aff, 0xffd04a][i % 3],
          1,
        ])
      k.add(
        [0, 1.26, 10.4, 0.08, 1.6, 0.08, steel],
        [2.4, 1.26, 12, 1.4, 0.9, 1, red],
        [1.6, 1.26, 12.4, 0.8, 1.2, 0.6, 0xd8d0c8],
        [3.6, 2.5, 12, 0.9, 0.06, 0.9, 0xe0b84a, 0.3],
      )
      // Three boxes down the left, each a step lower than the last.
      for (let i = 0; i < 3; i++) {
        const y = 4.6 - i * 0.6,
          z = -4 + i * 4
        k.add(
          [-9.2, y, z, 2.4, 1.2, 3.4, cream, 0.1],
          [-8, y + 0.4, z, 0.12, 0.5, 0.5, green],
          [-9.2, y + 1.2, z, 2.6, 0.12, 3.6, green],
        )
        k.rail("z", -8, z, 3.4, y + 1.2, black, black)
        for (let j = 0; j < 2; j++)
          k.add(
            [-9.2, y + 1.3, z - 0.8 + j * 1.6, 0.7, 1, 0.5, j ? 0x3a5a7a : red],
            [-9.2, y + 2.3, z - 0.8 + j * 1.6, 0.44, 0.46, 0.44, 0xe0b090],
          )
      }
      // The balcony across the back.
      k.add(
        [0, 4.8, -11, w, 0.8, 5.6, 0x7a2a30],
        [0, 5.4, -8.2, w, 0.3, 0.3, cream, 0.2],
      )
      k.rail("x", 0, -8.2, w - 1, 5.6, black, black)
      // Panels of cream plaster between the lamps.
      for (const z of [-5, 0, 5]) {
        k.add([10.4, 4.4, z, 0.1, 4.4, 3.2, cream, 0.1])
        for (const q of [-1, 1])
          k.add([q * 10.2, 3, z - 2.4, 0.3, 0.5, 0.3, lampC, 1])
      }
      // The bar, up two steps on the right.
      k.bar("z", 8.2, -8, 7, -1, 0x4a141c, 0x8a5636, black, {
        wall: 1.5,
        stools: false,
      })
      k.add(
        [0, 9.6, 0, 0.1, 1.4, 0.1, cream],
        [0, 9, 0, 1.8, 0.16, 1.8, cream, 0.3],
      )
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2
        k.add([
          Math.cos(a) * 0.9,
          9.1,
          sin(a) * 0.9,
          0.16,
          0.34,
          0.16,
          0xfff0c8,
          1,
        ])
      }
      k.person(9, -8.4, -PI / 2, 601, "Behind the bar", [
        "Opened in 1906. Some of the gum is original.",
        "Best sound’s dead center. Best elbow room isn’t.",
      ])
      ;[
        [-2, 5],
        [0.6, 6],
        [2.6, 4.6],
        [-4, 3.4],
        [1, 2.6],
      ].forEach(([x, z], i) => k.person(x, z, 0, 602 + i))
    },
  }),
  // Orange walls over dark boards, a purple corner, soft chairs and big prints.
  michelangelos: () => ({
    name: "Michelangelo’s Coffee House",
    label: "Go into Michelangelo’s",
    line: "Soft chairs, a striped awning and a lot of laptops.",
    words: "Somebody has been on the same chapter since October.",
    door: [-240, -8],
    out: 0,
    size: [13, 21, 4.8],
    wall: 0xc0793a,
    dado: 0x4a2418,
    tiles: [0x6a3424, 0x5e2e20],
    till: [1.6, 4.4],
    buy: "a coffee",
    fill(k, w, l, h) {
      for (let x = -w / 2 + 1.5; x < w / 2; x += 1.5)
        k.add([x, h - 0.04, 0, 0.06, 0.04, l, 0x2a3a34])
      k.add(
        [1.8, 0, 6, 8, 1.4, 1.1, 0x5a2a1c],
        [1.8, 1.4, 6, 8.3, 0.16, 1.5, 0x3a1c14],
        [1.8, 0, 9.6, 8, 1.3, 0.9, 0x4a2418],
        [4.2, 1.56, 6, 2.6, 0.9, 0.9, 0xffe8c0, 0.35],
        [-0.6, 1.3, 9.6, 1.6, 0.9, 0.7, 0xb8b0c8],
      )
      k.solid(1.8, 6.1, 8.6, 1.7)
      k.solid(1.8, 9.6, 8, 1)
      k.add(
        [1.8, 1.6, 10.3, 9, 3.2, 0.1, 0x5a4a8a],
        [1.8, 2, 10.2, 5, 1.4, 0.1, 0x22302a],
      )
      k.words(2, 1.8, 4, 4.6, 0.7, "Michelangelos", "#5a4a8a", "#ffe2a0", 13)
      // The soft chairs by the window.
      for (const [x, z, c] of [
        [-5, -8, 0xa89a80],
        [-2.8, -8, 0xa89a80],
        [5, -8, 0x8a7a62],
      ]) {
        k.add(
          [x, 0, z, 1.4, 0.6, 1.3, c],
          [x, 0.6, z - 0.5, 1.4, 0.7, 0.36, c],
          [x - 0.6, 0.6, z, 0.24, 0.3, 1.2, c],
          [x + 0.6, 0.6, z, 0.24, 0.3, 1.2, c],
        )
        k.solid(x, z, 1.6, 1.5)
      }
      k.add(
        [-3.9, 0.6, -6.6, 0.9, 0.08, 0.9, steel, 0.2],
        [-3.9, 0, -6.6, 0.12, 0.6, 0.12, ink],
        [-3.7, 0.7, -6.6, 0.2, 0.2, 0.2, white],
      )
      for (const [x, z] of [
        [-4.6, -3.4],
        [-4.6, 0.2],
        [-4.6, 3.8],
        [4.4, -4],
        [4.4, -0.2],
        [0, -3],
      ])
        k.four(x, z, 0x3a1c14, 0x5a2a1c, 0, 1.1)
      ;[-6, -2, 2, 6].forEach((z, i) =>
        k.add(
          [-6.36, 2, z, 0.08, 1.7, 2.2, 0x2a1c1a],
          [
            -6.3,
            2.12,
            z,
            0.06,
            1.46,
            1.96,
            [0xd8a878, 0x8a9a8a, 0xc85a3a, 0xe0d0b0][i],
            0.12,
          ],
          [
            -6.26,
            2.4,
            z,
            0.05,
            0.8,
            0.7,
            [0x6a4a34, 0xe0d0b0, 0xf0c04a, 0x8a5a3a][i],
            0.12,
          ],
        ),
      )
      for (const [x, z] of [
        [-3, -3],
        [3, -3],
        [-3, 2],
        [3, 2],
      ])
        k.lamp(x, z, 0xe8c890, 3.4, 0.5)
      k.person(1, 7.8, PI, 611, "Behind the counter", [
        "Outlets are by the wall. So is everybody.",
        "Stay as long as you like. They all do.",
      ])
      k.person(-4.6, -4.6, 0, 612, undefined, undefined, true)
      k.person(4.4, -5.2, 0, 613, undefined, undefined, true)
    },
  }),
  // Dark as a cabin with the blinds down: panelled walls, a long bar, booths
  // with laminate tops, and the woods and lakes of Wisconsin painted wall to wall.
  plaza: () => ({
    name: "The Plaza Tavern & Grill",
    label: "Go into the Plaza",
    line: "No windows, a long bar, and a lake painted on the wall.",
    words: "It could be noon. It could be 1974.",
    door: [-485.8, -37.2],
    out: -0.81,
    size: [14, 24, 4.2],
    wall: 0x6a4228,
    dado: 0x4a2c1c,
    tiles: [0x5a3a34, 0x52342e],
    till: [1.2, -4],
    buy: "a burger with the sauce",
    fill(k, w, l, h) {
      // Panelling, a groove every couple of feet.
      for (let z = -l / 2 + 0.6; z < l / 2; z += 0.7)
        for (const q of [-1, 1])
          k.add([q * (w / 2 - 0.04), 0, z, 0.06, h, 0.05, 0x4a2c1c])
      k.bar("z", 3.6, -2.4, 13, -1, 0x4a2c1c, 0x7a4a2c, 0x8c2f34, {
        back: true,
        wall: 2.2,
        shelf: 0x3a2418,
      })
      // The murals: sky, far shore, water, then pines up close.
      const mural = (z: number, wide: number, seed: number) => {
        const x = -w / 2 + 0.1
        k.add(
          [x, 1.5, z, 0.08, 2.3, wide + 0.24, 0x3a2418],
          [x + 0.05, 1.6, z, 0.06, 2.1, wide, 0xe8b88a, 0.22],
          [x + 0.07, 1.6, z, 0.06, 1.3, wide, 0x6a9ab8, 0.22],
          [x + 0.08, 2.72, z, 0.06, 0.34, wide, 0x4a6a5a, 0.2],
          [x + 0.09, 1.6, z, 0.06, 0.3, wide, 0x5a6a3a, 0.2],
          [x + 0.1, 2.2, z + wide * 0.2, 0.05, 0.05, wide * 0.3, 0xf4e4c8, 0.3],
        )
        for (let i = 0; i < wide * 1.2; i++) {
          const t = (i + 0.5) / (wide * 1.2),
            tall = 0.7 + ((i * 7 + seed) % 5) * 0.17,
            u = z + (t - 0.5) * wide * 0.96
          if (t > 0.34 && t < 0.66 && i % 3) continue
          for (let j = 0; j < 4; j++)
            k.add([
              x + 0.12,
              1.7 + (j * tall) / 4,
              u,
              0.05,
              tall / 4,
              0.62 - j * 0.14,
              j % 2 ? 0x2f5238 : 0x27462f,
              0.12,
            ])
        }
      }
      mural(-6.6, 6.4, 1)
      mural(1.2, 6.4, 3)
      mural(8.4, 5.4, 2)
      for (let i = 0; i < 6; i++)
        k.booth(-5.5, -8.8 + i * 3.4, 1, 0x7a2c34, 0xc8b48a)
      // Red lamps low over the booths.
      for (let i = 0; i < 6; i++)
        k.lamp(-5.3, -8.8 + i * 3.4, 0xc5402f, 2.7, 0.6)
      k.lamp(1.4, 8.4, 0x2f7a4a, 2.9, 1.3)
      k.darts(1, 10)
      k.tv(1, -7.4, 3, 1.7)
      k.tv(1, 1.8, 3, 1.7)
      k.words(2, 0, 3, 5.4, 0.9, "PLAZABURGER", "#2a1c14", "#ff6a5a", 13)
      k.person(5, -3.4, -PI / 2, 621, "Behind the bar", [
        "The sauce has been the same since 1964. So has the answer: no, you can’t have the recipe.",
        "People ask which lake it is in the mural. Everybody’s sure, and nobody agrees.",
      ])
      ;[
        [-5.5, -9.9],
        [-5.5, -4.3],
        [-5.5, 2.4],
      ].forEach(([x, z], i) =>
        k.person(x, z, 0, 622 + i, undefined, undefined, true),
      )
    },
  }),
  // Small, bright and green: a glass case the width of the shop, and trays
  // racked to the ceiling behind it.
  greenbush: () => ({
    name: "Greenbush Bakery",
    label: "Go into Greenbush Bakery",
    line: "You can smell it from the stadium.",
    words: "The fryer’s been on since before you went to bed.",
    door: [-2046.9, 753.2],
    out: 0,
    size: [11, 13, 4.2],
    wall: 0xf0e8d0,
    dado: 0x2f8a5c,
    tiles: [0xd8d0c4, 0xb8b0a8],
    tile: 1,
    till: [0, 0.2],
    buy: "a donut",
    fill(k, w) {
      const green = 0x2f8a5c,
        gold = 0xffd84a
      k.add(
        [0, 0, 1.9, 9.6, 0.62, 1.2, green],
        [0, 0.62, 1.9, 9.6, 0.05, 1.1, 0xe8e4ec, 0.2],
        [0, 1.02, 1.95, 9.4, 0.04, 0.9, 0xe8e4ec, 0.2],
        [0, 1.42, 2.1, 9.6, 0.08, 0.86, 0xd8d6e0, 0.1],
        [3.9, 1.5, 2.1, 0.7, 0.42, 0.5, black],
      )
      for (let i = 0; i < 9; i++)
        k.add([-4.75 + i * 1.19, 0.62, 1.34, 0.05, 0.82, 0.05, 0xb8b6c0])
      k.solid(0, 2, 9.8, 1.7)
      // Two shelves of rings, each a row of one kind.
      const icing = [
        0xd8a060, 0x5a3424, 0xf4e8dc, 0xf08ab0, 0xd8a060, 0xb86a3a, 0xf2c14e,
        0x7a4a3a,
      ]
      for (let i = 0; i < 8; i++)
        for (let r = 0; r < 2; r++)
          for (let j = 0; j < 3; j++) {
            const x = -4.16 + i * 1.19 + (j - 1) * 0.36,
              y = 0.68 + r * 0.39,
              c = icing[(i * 3 + r * 5) % icing.length]
            k.add(
              [x, y, 1.75, 0.28, 0.1, 0.28, 0xc88a4a, 0.12],
              [x, y + 0.1, 1.75, 0.26, 0.05, 0.26, c, 0.18],
              [x, y + 0.13, 1.75, 0.08, 0.04, 0.08, 0x6a4028],
            )
          }
      // The racks, tray over tray.
      for (const x of [-4, -2, 2, 4]) {
        for (const q of [-0.8, 0.8])
          k.add([x + q, 0, 5.4, 0.08, 3.2, 0.9, 0xb8b6c0, 0.05])
        for (let r = 0; r < 7; r++) {
          k.add([x, 0.4 + r * 0.42, 5.4, 1.56, 0.04, 0.86, 0xd8d6e0, 0.08])
          for (let j = 0; j < 4; j++)
            k.add([
              x - 0.54 + j * 0.36,
              0.44 + r * 0.42,
              5.2,
              0.28,
              0.13,
              0.28,
              icing[(r * 2 + j + (x > 0 ? 3 : 0)) % icing.length],
              0.12,
            ])
        }
      }
      k.solid(0, 5.5, 10, 1.2)
      k.words(
        2,
        0,
        3.7,
        6,
        0.6,
        "KOSHER MEANS QUALITY",
        "#2f8a5c",
        "#ffd84a",
        11,
      )
      // A sign shaped like what they sell.
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * PI * 2
        k.add([
          -w / 2 + 0.14,
          2.6 + sin(a) * 0.6,
          -2.6 + Math.cos(a) * 0.6,
          0.1,
          0.3,
          0.3,
          i % 2 ? gold : 0xffe890,
          0.9,
        ])
      }
      k.frames(1, -4.4, -0.8, 1.9, 2, 0.9)
      k.four(-3.6, -3.4, 0xf4ecdc, green, 0, 1)
      for (const x of [-2.6, 2.6]) k.lamp(x, 0, gold, 3.2, 0.6)
      k.person(1.4, 3.4, PI, 631, "Behind the case", [
        "Old-fashioned or glazed? There’s no wrong one, but there’s a first one.",
        "Game days we start the fryer at midnight. By kickoff it’s crumbs.",
      ])
      k.person(-0.8, -1.2, 0, 632)
      k.person(-2, -2.4, 0, 633)
    },
  }),
  // Red shirts as far as the eye goes, books along the wall, and stairs down to
  // the textbooks.
  bookstore: () => ({
    name: "University Book Store",
    label: "Go into the Book Store",
    line: "Every red shirt in Wisconsin starts out here.",
    words: "You came in for one notebook.",
    door: [-1104.2, -11],
    out: PI,
    size: [26, 26, 5],
    wall: 0xf0ece8,
    dado: 0xb8283a,
    tiles: [0xb8a898, 0xb0a090],
    tile: 1.6,
    till: [6, -7],
    buy: "a notebook",
    fill(k, w, l, h) {
      // Racks of shirts and hoods, all of them some kind of red.
      const wear = [
        red,
        0xc5303f,
        0x8c1f2e,
        white,
        0x9a98a8,
        black,
        red,
        0xd8d4dc,
      ]
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const x = -7 + i * 5,
            z = -4.6 + j * 4.2
          k.add(
            [x, 0, z, 0.12, 1.7, 0.12, steel],
            [x, 1.7, z, 2.6, 0.07, 0.07, steel],
            [x, 0, z, 1.6, 0.08, 1, steel],
          )
          for (let q = 0; q < 9; q++) {
            const c = wear[(i * 3 + j * 5 + q * (j + 1)) % wear.length]
            k.add(
              [x - 1.12 + q * 0.28, 0.66, z, 0.2, 1, 0.84, c],
              [
                x - 1.12 + q * 0.28,
                1.24,
                z,
                0.21,
                0.14,
                0.86,
                c === red ? white : red,
              ],
            )
          }
          k.solid(x, z, 2.8, 1.2)
        }
      // Folded shirts on a table by the door, with a hat on top.
      k.add([-6, 0, -9.6, 4, 0.92, 1.8, honey])
      for (let i = 0; i < 6; i++)
        for (let r = 0; r < 4; r++)
          k.add([
            -7.6 + i * 0.64,
            0.92 + r * 0.1,
            -9.6 + (i % 2 ? 0.35 : -0.35),
            0.54,
            0.09,
            0.6,
            wear[(i + r) % 4],
          ])
      k.solid(-6, -9.6, 4.2, 2)
      // Books, floor to as high as you can reach, down the east side.
      for (let i = 0; i < 5; i++) {
        const z = -6 + i * 4
        k.add(
          [12.4, 0, z, 0.9, 3.3, 3.6, oak],
          [11.92, 0.1, z, 0.06, 3.1, 3.4, ink],
        )
        for (let r = 0; r < 5; r++) {
          k.add([12, 0.24 + r * 0.62, z, 0.6, 0.05, 3.4, honey])
          for (let q = 0; q < 14; q++)
            k.add([
              11.94,
              0.29 + r * 0.62,
              z - 1.56 + q * 0.24,
              0.42,
              0.36 + ((q * 5 + r * 3 + i) % 4) * 0.05,
              0.17 + ((q + r) % 3) * 0.02,
              [
                0xb8243a, 0x35507a, 0xe0b84a, 0x3f7a5c, 0xf0e8d8, 0x6a4a7a,
                0xd8743a,
              ][(q * 3 + r * 5 + i * 2) % 7],
              0.05,
            ])
        }
      }
      k.solid(12.2, 2, 1.6, 20)
      // The desk up front.
      k.add(
        [6, 0, -8.6, 6, 1.1, 1.1, 0xb8283a],
        [6, 1.1, -8.6, 6.3, 0.12, 1.4, maple],
        [4.4, 1.22, -8.6, 0.6, 0.46, 0.5, black],
        [7.6, 1.22, -8.6, 0.6, 0.46, 0.5, black],
      )
      k.solid(6, -8.6, 6.4, 1.6)
      // Down to the textbooks, behind a rail.
      for (let i = 0; i < 8; i++)
        k.add([
          -1,
          -0.02 + (i === 0 ? 0.03 : 0),
          9 + i * 0.4,
          3,
          0.03,
          0.36,
          i % 2 ? 0x2a2634 : 0x3a3644,
        ])
      k.rail("z", -2.7, 10.3, 3.6, 0, steel, black)
      k.rail("z", 0.7, 10.3, 3.6, 0, steel, black)
      k.rail("x", -1, 12.2, 3.4, 0, steel, black)
      k.solid(-1, 10.4, 3.8, 4)
      k.words(
        2,
        -1,
        3.4,
        4.6,
        0.8,
        "TEXTBOOKS DOWNSTAIRS",
        "#f0ece8",
        "#b8283a",
        11,
      )
      // Shirts pinned up all over the west wall, and one big W.
      for (let i = 0; i < 6; i++)
        for (let r = 0; r < 2; r++)
          k.jersey(
            -1,
            -9 + i * 3.6,
            1.7 + r * 1.5,
            (i + r) % 3 ? red : 0xf4f0ec,
          )
      k.words(1, 0, 4.3, 7, 0.7, "SINCE 1894", "#b8283a", "#fff6e6", 13)
      for (const [x, z] of [
        [-8, -6],
        [0, -6],
        [8, -6],
        [-8, 4],
        [0, 4],
        [8, 4],
      ])
        k.add([x, h - 0.14, z, 3.4, 0.08, 0.5, 0xfff4e0, 1])
      k.person(6, -9.9, 0, 641, "At the desk", [
        "Textbooks are downstairs. The line for them is also downstairs.",
        "We’ve been at this since 1894. The shirts got softer.",
      ])
      k.person(-4.6, -2.4, PI / 2, 642)
      k.person(9.8, 0.4, PI / 2, 643)
      k.person(0.6, 5.8, PI, 644)
    },
  }),
}
export const barIds = Object.keys(plans)
export const schoolIds = [...Object.keys(schools), ...Object.keys(classes)]
const every: Record<string, () => Plan> = {
  ...plans,
  ...schools,
  ...classes,
  ...stores,
}
export const planOf = (id: string) => every[id]()
export const barroom = (id: string): Room => {
  const p = every[id](),
    [w, l, h] = p.size,
    k = fitter(w, l, h)
  p.fill(k, w, l, h)
  // Something to play on in the back. See furniture.ts.
  const tables = within.filter((t) => t.room === id)
  for (const { of, at } of tables) {
    k.add(
      ...pieces[of].map((b): Bit => {
        const q = [...b] as Bit
        q[0] += at[0]
        q[2] += at[1]
        return q
      }),
    )
    if (of === "pool") k.lamp(at[0], at[1], 0x2f6a4a, 3, 1.4)
    k.solid(at[0], at[1], ...space[of])
  }
  const till = p.till
  const room = fit({
    id: "bar-" + id,
    name: p.name,
    door: p.door,
    label: p.label,
    out: p.out,
    words: p.words,
    w,
    l,
    h,
    wall: p.wall,
    dado: p.dado,
    tiles: p.tiles,
    tile: p.tile,
    dark: true,
    bits: k.bits,
    solids: k.solids,
    folk: k.folk,
    pictures: k.pictures,
    spots: [
      ...k.spots,
      ...tables.flatMap(({ of, at }) =>
        plays[of].map(([game, label], i) => ({
          // Around the side of it, one place each.
          at: [
            at[0] - space[of][0] / 2 - 0.7,
            at[1] + (i - (plays[of].length - 1) / 2) * 1.5,
          ] as [number, number],
          r: 2.6,
          label,
          act: `play:${game}@${id.toLowerCase()}`,
        })),
      ),
      ...(till
        ? [
            {
              at: till,
              r: 2.6,
              label: kitchenOf("bar-" + id, id in plans ? "bar" : "")
                ? "See the menu"
                : "Get " + (p.buy ?? "something"),
              act: "buy",
            },
          ]
        : []),
    ],
  })
  const { level } = p
  if (level) {
    const flat = room.floor
    room.floor = (x, z) => (flat(x, z) === null ? null : level(x, z))
  }
  return room
}
