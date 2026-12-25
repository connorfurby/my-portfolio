// The insides of the campus buildings somebody can walk into. The halls are
// drawn from what the university shows and says of each one: the courts at the
// Nick, the stations at Gordon, the red and white stairs in Chemistry. They are
// one good room each, not floor plans. A room is only built when its door opens.
import type { Kit, Plan } from "./barrooms"
import { sills } from "./sills"

const { PI, floor, sin, cos } = Math
const ink = 0x1a1624,
  oak = 0x7a4a30,
  honey = 0xa9714e,
  maple = 0xc99a62,
  red = 0xb8243a,
  steel = 0x9a98a8,
  white = 0xfff4e6,
  stone = 0xb8ac9c,
  sky = 0x9ac8f0,
  leaf = 0x3f8a5c,
  green = 0x2f6a4a,
  slate = 0x4a4656
const BOOKS = [
  0x8a3a34, 0x3a5a7a, 0xc8a04a, 0x4a6a4a, 0x6a4a7a, 0xd8ccb4, 0x2f4a5a,
  0xa8643a,
]
export type On = -1 | 1

// ---------------------------------------------------------------- the pieces
// Tall glass down a side wall, with what is outside it.
export const panes = (
  k: Kit,
  w: number,
  on: On,
  from: number,
  to: number,
  y: number,
  tall: number,
  c = sky,
  low = 0,
) => {
  const n = Math.max(1, Math.round((to - from) / 2.4)),
    d = (to - from) / n
  for (let i = 0; i < n; i++) {
    const z = from + (i + 0.5) * d
    k.add(
      [on * (w / 2 - 0.12), y, z, 0.16, tall, d - 0.08, 0x3a3844],
      [on * (w / 2 - 0.22), y + 0.12, z, 0.08, tall - 0.24, d - 0.34, c, 0.85],
    )
    if (low)
      k.add([
        on * (w / 2 - 0.27),
        y + 0.12,
        z,
        0.05,
        (tall - 0.24) * 0.34,
        d - 0.34,
        low,
        0.7,
      ])
  }
}
// The far wall, all glass.
export const front = (
  k: Kit,
  w: number,
  l: number,
  y: number,
  tall: number,
  c = sky,
  low = 0,
  wide = w - 2,
) => {
  const n = Math.round(wide / 2.6),
    d = wide / n
  for (let i = 0; i < n; i++) {
    const x = -wide / 2 + (i + 0.5) * d
    k.add(
      [x, y, l / 2 - 0.12, d - 0.08, tall, 0.16, 0x3a3844],
      [x, y + 0.12, l / 2 - 0.22, d - 0.34, tall - 0.24, 0.08, c, 0.85],
    )
    if (low)
      k.add([
        x,
        y + 0.12,
        l / 2 - 0.27,
        d - 0.34,
        (tall - 0.24) * 0.34,
        0.05,
        low,
        0.7,
      ])
  }
}
// Bookcases back to back. `long` runs along z.
export const stack = (
  k: Kit,
  x: number,
  z: number,
  long: number,
  tall = 2.5,
) => {
  k.add(
    [x, 0, z, 0.9, tall, long, 0x5a3a2a],
    [x, tall, z, 1, 0.1, long + 0.1, 0x6a4632],
  )
  const n = floor(long / 0.5)
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const j = (i * 5 + r * 3 + (s > 0 ? 2 : 0)) % 11
        if (j === 7) continue
        k.add([
          x + s * 0.46,
          0.2 + r * 0.58,
          z - long / 2 + 0.28 + i * 0.5,
          0.08,
          0.36 + (j % 3) * 0.04,
          0.42,
          BOOKS[j % 8],
          0.06,
        ])
      }
  k.solid(x, z, 1.1, long + 0.1)
}
// A long reading table with green lamps and chairs down both sides.
export const reading = (
  k: Kit,
  x: number,
  z: number,
  long: number,
  shade = green,
  top = oak,
) => {
  k.add(
    [x, 0.96, z, long, 0.12, 1.5, top],
    [x - long / 2 + 0.3, 0, z, 0.2, 0.96, 1.2, 0x3a2a24],
    [x + long / 2 - 0.3, 0, z, 0.2, 0.96, 1.2, 0x3a2a24],
  )
  const n = floor(long / 1.5)
  for (let i = 0; i < n; i++) {
    const u = x - long / 2 + ((i + 0.5) * long) / n
    k.add(
      [u, 1.08, z, 0.1, 0.4, 0.1, 0xc8a04a],
      [u, 1.46, z, 0.7, 0.16, 0.36, shade, 0.5],
      [u, 1.42, z, 0.6, 0.05, 0.28, 0xffe2a0, 1],
    )
    for (const s of [-1, 1])
      k.add(
        [u, 0, z + s * 1.15, 0.56, 0.6, 0.5, 0x4a3428],
        [u, 0.6, z + s * 1.4, 0.56, 0.8, 0.08, 0x4a3428],
      )
    if (i % 2)
      k.add(
        [u + 0.3, 1.08, z - 0.4, 0.44, 0.04, 0.32, white, 0.2],
        [u + 0.3, 1.1, z + 0.4, 0.4, 0.28, 0.04, 0x8fd0ff, 0.8],
      )
  }
  k.solid(x, z, long, 3)
}
// Rows of folding seats facing the far end, with an aisle up the middle.
export const seats = (
  k: Kit,
  w: number,
  from: number,
  to: number,
  c: number,
  desk = false,
  gap = 1.3,
) => {
  const half = w / 2 - 1.4,
    wide = half - gap
  for (let z = from, r = 0; z <= to; z += desk ? 1.9 : 1.5, r++)
    for (const s of [-1, 1]) {
      const mid = s * (gap + wide / 2),
        n = floor(wide / 0.74)
      for (let i = 0; i < n; i++) {
        const x = mid - wide / 2 + ((i + 0.5) * wide) / n
        k.add(
          [x, 0.42, z, 0.6, 0.14, 0.56, c],
          [x, 0.56, z - 0.3, 0.6, 0.74, 0.1, c, 0.02],
        )
      }
      k.add([mid, 0, z, wide, 0.42, 0.12, 0x2a2630])
      if (desk)
        k.add(
          [mid, 1, z + 0.62, wide, 0.08, 0.5, maple],
          [mid, 0, z + 0.8, wide, 1, 0.08, 0x6a4a34],
        )
      k.solid(mid, z + (desk ? 0.2 : 0), wide, desk ? 1.5 : 0.8)
    }
}
// A balcony round the room on pillars, to look up at.
export const gallery = (
  k: Kit,
  w: number,
  l: number,
  y: number,
  deep = 2.6,
  rail = 0xc8c4d0,
) => {
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - deep / 2)
    k.add(
      [x, y, 0, deep, 0.36, l, 0xe4dcd0],
      [x, y - 0.06, 0, deep - 0.4, 0.06, l - 1, 0xffe8c0, 0.5],
      [s * (w / 2 - deep), y + 1.3, 0, 0.1, 0.1, l, rail],
    )
    for (let z = -l / 2 + 1; z < l / 2; z += 0.9)
      k.add([s * (w / 2 - deep), y + 0.36, z, 0.06, 0.96, 0.06, rail])
    for (let z = -l / 2 + 3; z < l / 2 - 1; z += 5.4) {
      k.add([s * (w / 2 - deep), 0, z, 0.4, y, 0.4, 0xd8d0c4])
      k.solid(s * (w / 2 - deep), z, 0.6, 0.6)
    }
  }
}
// Glass in the roof.
export const skylight = (
  k: Kit,
  x: number,
  z: number,
  a: number,
  b: number,
  h: number,
) => {
  k.add([x, h - 0.12, z, a, 0.08, b, 0xbfe4ff, 1])
  for (let i = 0; i <= floor(b / 1.6); i++)
    k.add([x, h - 0.2, z - b / 2 + i * 1.6, a, 0.1, 0.12, 0x5a5868])
}
// Bright strips overhead, for rooms where people work.
export const strips = (
  k: Kit,
  xs: number[],
  zs: number[],
  h: number,
  long = 3,
) => {
  for (const x of xs)
    for (const z of zs) k.add([x, h - 0.16, z, 0.5, 0.08, long, 0xfffaf0, 1])
}
// A bench of glassware with a sink, stools and shelves over it.
export const lab = (k: Kit, x: number, z: number, long: number) => {
  k.add(
    [x, 0, z, long, 1.16, 1.5, 0xd8d0c8],
    [x, 1.16, z, long + 0.1, 0.1, 1.7, 0x24222c, 0.05],
    [x, 1.9, z, long - 0.6, 0.06, 0.5, steel],
  )
  for (const s of [-1, 1])
    k.add([x + s * (long / 2 - 0.3), 1.26, z, 0.08, 1, 0.4, steel])
  const n = floor(long / 0.7)
  for (let i = 0; i < n; i++) {
    const u = x - long / 2 + 0.5 + i * 0.7,
      c = [0x5ad0e8, 0xf0c04a, 0xe86a8a, 0x7ad87a, 0xb08af0][(i * 3) % 5]
    k.add(
      [u, 1.96, z, 0.2, 0.3, 0.2, c, 0.5],
      [u, 2.26, z, 0.08, 0.16, 0.08, 0xd8ecff, 0.4],
    )
    if (i % 2)
      k.add(
        [u, 1.26, z - 0.5, 0.3, 0.22, 0.3, c, 0.5],
        [u, 1.48, z - 0.5, 0.12, 0.24, 0.12, 0xd8ecff, 0.4],
      )
    if (i % 3 === 0) k.stool(u, z + 1.3, 0x3a5a7a)
  }
  k.solid(x, z, long + 0.2, 1.9)
}
// A soft chair, or a run of them.
export const sofa = (
  k: Kit,
  x: number,
  z: number,
  long: number,
  c: number,
  s: On = 1,
) => {
  k.add(
    [x, 0, z, long, 0.55, 1.1, c],
    [x, 0.55, z - s * 0.44, long, 0.65, 0.26, c, 0.03],
  )
  for (const q of [-1, 1])
    k.add([x + q * (long / 2 - 0.12), 0.55, z, 0.24, 0.3, 1.1, c])
  k.solid(x, z, long, 1.2)
}
// A counter with something lit over it and its name.
const station = (
  k: Kit,
  w: number,
  on: On,
  z: number,
  long: number,
  name: string,
  c: number,
  bg: string,
) => {
  const x = on * (w / 2 - 1.9)
  k.add(
    [x, 0, z, 1.1, 1.3, long, c],
    [x, 1.3, z, 1.4, 0.12, long + 0.1, 0xf0e8dc],
    [x, 1.42, z, 0.9, 0.5, long - 0.6, 0xd8ecff, 0.35],
    [on * (w / 2 - 0.16), 0, z, 0.2, 2.8, long, 0xe8e0d4],
    [on * (w / 2 - 0.5), 2.8, z, 0.9, 0.9, long, c, 0.1],
    [on * (w / 2 - 1), 2.74, z, 0.4, 0.06, long - 0.3, 0xffe2a0, 1],
  )
  for (let i = 0; i < floor(long / 0.8); i++)
    k.add([
      x,
      1.44,
      z - long / 2 + 0.7 + i * 0.8,
      0.6,
      0.16,
      0.5,
      [0xe0a050, 0x7ec850, 0xc84a3a, 0xf0d080, 0x8a5636][
        (i * 3 + floor(z)) % 5
      ],
      0.2,
    ])
  k.pictures.push({
    wide: Math.min(long - 0.4, 0.34 * name.length + 0.5),
    high: 0.62,
    at: [on * (w / 2 - 1.0), 3.25, z],
    yaw: on > 0 ? -PI / 2 : PI / 2,
    w: name.length * 8 + 10,
    h: 18,
    draw: (g) => {
      g.fillStyle = bg
      g.fillRect(0, 0, name.length * 8 + 10, 18)
      g.fillStyle = "#fff6e6"
      g.textBaseline = "top"
      g.font = "bold 12px monospace"
      g.fillText(name, 5, 4)
    },
  })
  k.solid(on * (w / 2 - 1.2), z, 2.6, long)
}
// Paint in the hand of the thirties: people at work under a big sky.
const mural = (
  k: Kit,
  at: [number, number, number],
  yaw: number,
  wide: number,
  high: number,
  sort: 0 | 1,
) =>
  k.pictures.push({
    wide,
    high,
    at,
    yaw,
    w: 160,
    h: 64,
    draw: (g) => {
      const box = (x: number, y: number, a: number, b: number, c: string) => {
        g.fillStyle = c
        g.fillRect(x, y, a, b)
      }
      ;["#6a86a8", "#86a0b4", "#b0b4a8", "#d8c08c"].forEach((c, i) =>
        box(0, i * 9, 160, 9, c),
      )
      for (let x = 0; x < 160; x += 2) {
        const a = 34 + sin(x * 0.05) * 5 + sin(x * 0.13) * 2
        box(x, a, 2, 30, "#a88a4a")
        box(x, a + 10 + sin(x * 0.09) * 2, 2, 24, "#7a6a3a")
      }
      for (let i = 0; i < 40; i++)
        box(
          (i * 37) % 160,
          44 + ((i * 13) % 18),
          2,
          3,
          i % 2 ? "#c8a45a" : "#5a5230",
        )
      const man = (
        x: number,
        y: number,
        c: string,
        skin: string,
        up: number,
      ) => {
        box(x, y, 6, 9, c)
        box(x + 1, y - 5, 4, 5, skin)
        box(x, y + 9, 2, 8, "#3a3a4a")
        box(x + 4, y + 9, 2, 8, "#3a3a4a")
        box(up > 0 ? x + 6 : x - 2, y - (up ? 5 : -1), 2, 7, skin)
      }
      if (sort) {
        // Cattle, corn and a man in a white coat between two halves of a farm.
        for (const x of [14, 34, 118, 138]) {
          box(x, 42, 14, 8, x % 3 ? "#8a4a34" : "#e8dcc8")
          box(x + (x < 80 ? 13 : -4), 39, 5, 5, "#6a3a2a")
          box(x + 1, 50, 2, 6, "#4a2a24")
          box(x + 11, 50, 2, 6, "#4a2a24")
        }
        man(76, 34, "#f0ece0", "#c89070", 1)
        man(62, 38, "#5a6a8a", "#b07a5a", -1)
        man(94, 38, "#8a4a3a", "#c89070", 1)
      } else {
        // One figure in the middle with both arms up, and a crowd behind.
        for (let i = 0; i < 16; i++)
          man(
            6 + i * 9.6,
            40 + (i % 3) * 3,
            ["#6a4a3a", "#5a5a6a", "#8a7a5a"][i % 3],
            ["#5a3a2a", "#4a3024", "#c89070"][i % 3],
            i % 2 ? 1 : -1,
          )
        man(76, 28, "#d8ccb0", "#4a3024", 1)
        box(73, 20, 3, 10, "#4a3024")
        box(84, 20, 3, 10, "#4a3024")
        box(60, 6, 40, 3, "#e8e0c8")
      }
    },
  })
const hoop = (k: Kit, x: number, z: number, s: On, on: "x" | "z" = "z") => {
  if (on === "z")
    k.add(
      [x, 2.9, z, 1.8, 1.1, 0.08, 0xf4f0ea, 0.3],
      [x, 3.1, z + s * 0.06, 0.6, 0.5, 0.04, red, 0.2],
      [x, 3.05, z + s * 0.4, 0.5, 0.06, 0.5, 0xf07a3c, 0.4],
      [x, 2.6, z + s * 0.4, 0.36, 0.45, 0.36, 0xfff6e6, 0.15],
      [x, 3.9, z - s * 0.3, 0.1, 0.1, 0.8, steel],
    )
}
export const treadmill = (k: Kit, x: number, z: number) => {
  k.add(
    [x, 0, z, 0.9, 0.24, 2, 0x2a2834],
    [x, 0.24, z - 0.1, 0.7, 0.03, 1.7, 0x14121a],
    [x - 0.4, 0.2, z + 0.9, 0.08, 1.3, 0.08, steel],
    [x + 0.4, 0.2, z + 0.9, 0.08, 1.3, 0.08, steel],
    [x, 1.4, z + 0.9, 0.9, 0.5, 0.1, 0x8fd0ff, 0.8],
  )
  k.solid(x, z, 1, 2.2)
}
export const person = (
  k: Kit,
  list: [number, number, number, boolean?][],
  seed: number,
) =>
  list.forEach(([x, z, f, seat], i) =>
    k.person(x, z, f, seed + i * 7, undefined, undefined, seat),
  )

// ----------------------------------------------------------------- the rooms
export type Lay = Omit<Plan, "door" | "out" | "label"> & { label?: string }
export const room = (id: string, p: Lay) => (): Plan => {
  const [x, z, out] = sills[id]
  return { label: "Go into " + p.name, ...p, door: [x, z], out }
}
const TERRAZZO: [number, number] = [0xc8c0b4, 0xb8b0a6]

export const schools: Record<string, () => Plan> = {
  nick: room("nick", {
    name: "the Nick",
    line: "Eight courts, a track over them and a 50-metre pool.",
    words:
      "Courts ahead, treadmills on the left, and the pool behind the glass.",
    size: [30, 34, 10],
    wall: 0xd8d2cc,
    dado: 0x8a2434,
    tiles: [0xc89a62, 0xc0905a],
    tile: 1.5,
    fill(k, w, l, h) {
      // Two courts, side by side.
      for (const s of [-1, 1]) {
        const x = s * 5.4,
          line = (a: number, b: number, c: number, d: number) =>
            k.add([a, 0.02, b, c, 0.03, d, white, 0.25])
        line(x, 4, 0.1, 18)
        line(x - 4.4, 4, 0.1, 18)
        line(x + 4.4, 4, 0.1, 18)
        for (const z of [-5, 4, 13]) line(x, z, 8.8, 0.1)
        k.add(
          [x, 0.015, -3, 3.2, 0.02, 4, red, 0.1],
          [x, 0.015, 11, 3.2, 0.02, 4, red, 0.1],
        )
        hoop(k, x, -5.4, 1)
        hoop(k, x, 13.4, -1)
      }
      k.words(2, 0, 6.6, 12, 1.4, "WISCONSIN", "#b8243a", "#fff6e6", 14)
      // The track, up over the courts.
      gallery(k, w, l, 5, 3, red)
      for (const s of [-1, 1])
        k.add([s * (w / 2 - 1.5), 5.37, 0, 2.4, 0.03, l - 1, 0xb8484a, 0.1])
      // The pool, through the glass on the left.
      panes(k, w, -1, -8, 14, 0.3, 4, 0x4ac0e0, 0x2a8ac0)
      for (let z = -9; z < 14; z += 2) treadmill(k, 12.6, z)
      // The desk and the gates.
      k.add(
        [-8, 0, -12, 6, 1.3, 1.2, 0x8a2434],
        [-8, 1.3, -12, 6.2, 0.12, 1.4, white],
        [-8, 1.42, -12, 0.8, 0.5, 0.1, 0x8fd0ff, 0.8],
      )
      k.solid(-8, -12, 6.2, 1.4)
      for (const x of [3, 5, 7]) {
        k.add(
          [x, 0, -11, 0.4, 1.2, 1.4, steel],
          [x, 1.2, -11, 0.3, 0.05, 1, 0x6ae08a, 0.9],
        )
        k.solid(x, -11, 0.5, 1.5)
      }
      strips(k, [-8, -2.7, 2.7, 8], [-10, -3, 4, 11], h, 4)
      person(
        k,
        [
          [-8, -13, 0],
          [-6, 2, 1],
          [-4, 4, -2],
          [5, 8, PI],
          [6.4, 6, 0],
          [12.6, -5, 0],
          [12.6, 3, 0],
        ],
        800,
      )
    },
  }),
  gordon: room("gordon", {
    name: "Gordon Avenue Market",
    line: "Twelve stations, three dining rooms and a flamingo store.",
    words: "Get a tray. Flamingo Run is named for the flock on Bascom in 1979.",
    size: [28, 32, 7],
    wall: 0xe0d4c4,
    dado: 0x9a5a3a,
    tiles: [0xb8a088, 0xae967e],
    till: [9.4, 5],
    buy: "a slice",
    fill(k, w, l) {
      const L: [string, number, string][] = [
          ["GREAT GREENS", 0x5a9a4a, "#3a7a3a"],
          ["BUONA CUCINA", 0xa83a34, "#8a2a2a"],
          ["QUE RICO", 0xe08a3a, "#b8601e"],
          ["GLOBAL KITCHEN", 0x3a7a8a, "#2a5a6a"],
        ],
        R: [string, number, string][] = [
          ["FIRED UP", 0xc84a2a, "#a83420"],
          ["1849", 0x6a4a34, "#4a3024"],
          ["CAPITAL CITY PIZZA", 0xb8283a, "#98202e"],
          ["BUCKINGHAM BAKERY", 0xc8a05a, "#8a6a2a"],
        ]
      L.forEach((s, i) => station(k, w, -1, -7.5 + i * 5.8, 5, ...s))
      R.forEach((s, i) => station(k, w, 1, -7.5 + i * 5.8, 5, ...s))
      // Tables down the middle, and the balcony at the far end.
      for (const x of [-5, 0, 5])
        for (const z of [-4, 1, 6])
          k.four(
            x,
            z,
            x ? honey : maple,
            [red, 0x3a7a8a, 0xe0a04a][((x / 5 + z + 9) % 3) | 0],
          )
      k.add(
        [0, 3.6, 13.8, w - 6, 0.3, 4.4, 0xe4dcd0],
        [0, 4.9, 11.7, w - 6, 0.1, 0.1, honey],
      )
      for (let x = -10; x <= 10; x += 1)
        k.add([x, 3.9, 11.7, 0.06, 1, 0.06, steel])
      for (const x of [-9, 0, 9]) k.add([x, 0, 11.9, 0.4, 3.6, 0.4, stone])
      front(k, w, l, 0.4, 3, sky, 0x6aa85a, w - 7)
      // The store, with its birds out front.
      k.words(-2, 9, 4.6, 6, 0.9, "FLAMINGO RUN", "#e85a8a", "#fff6e6", 12)
      for (const x of [7.6, 9, 10.4])
        k.add(
          [x, 0, -13.4, 0.06, 0.9, 0.06, 0x4a3a40],
          [x, 0.9, -13.4, 0.4, 0.4, 0.8, 0xff7aa8, 0.3],
          [x, 1.2, -13, 0.12, 0.8, 0.12, 0xff7aa8, 0.3],
          [x, 1.94, -12.9, 0.2, 0.18, 0.4, 0xff7aa8, 0.3],
          [x, 1.94, -12.66, 0.1, 0.1, 0.14, ink],
        )
      k.solid(9, -13.3, 3.6, 1.2)
      for (const x of [-5, 0, 5])
        for (const z of [-4, 1, 6])
          k.lamp(x, z, [0xd86a3a, 0x3a7a8a, 0xc8a04a][(z + 4) / 5], 3.8, 1.2)
      person(
        k,
        [
          [-5, -5, 0, true],
          [0, 2, PI, true],
          [5, 5, 0, true],
          [-9.4, -7, -PI / 2],
          [-9.4, 4, -PI / 2],
          [9.4, -1, PI / 2],
          [2.4, -8, 0],
        ],
        830,
      )
    },
  }),
  chemistry: room("chemistry", {
    name: "Chemistry",
    line: "The new tower, with a room to write up every lab.",
    words:
      "Red and white stairs down to the lecture halls. Labs start on five.",
    size: [24, 30, 9],
    wall: 0xe4e0dc,
    dado: 0x9a2a38,
    tiles: [0xd0c8c0, 0xc4bab2],
    fill(k, w, l, h) {
      // The stairs, in red and white terrazzo.
      for (let i = 0; i < 14; i++)
        k.add([
          -6,
          i * 0.3,
          1 + i * 0.5,
          5,
          0.3,
          0.56,
          i % 2 ? 0xb8343e : 0xf0e8e4,
          0.05,
        ])
      k.add([-6, 4.2, 11, 5, 0.3, 7, 0xe4dcd0])
      k.solid(-6, 7.6, 5.2, 14)
      // The table of the elements, on the wall and lit.
      const cols = [2, 8, 8, 18, 18, 18, 18],
        tone = [0xe86a5a, 0xf0a04a, 0xf0d05a, 0x7ac86a, 0x5ab8d8, 0x8a7ae0]
      cols.forEach((n, r) => {
        for (let i = 0; i < n; i++) {
          const c = n === 2 ? (i ? 17 : 0) : n === 8 ? (i < 2 ? i : i + 10) : i
          k.add([
            w / 2 - 0.16,
            5 - r * 0.6,
            6 - c * 0.62,
            0.1,
            0.54,
            0.56,
            tone[
              (c < 2 ? 0 : c < 12 ? 3 : c < 16 ? 4 : 5) -
                (r % 2 && c > 1 ? 1 : 0)
            ],
            0.5,
          ])
        }
      })
      lab(k, 6, 11, 8)
      lab(k, 6, 7, 8)
      // Green chair-desks where people wait for the next lecture.
      for (const [x, z] of [
        [4, -6],
        [6.4, -5],
        [8.6, -7],
        [4.6, -3],
        [8, -2.6],
        [-3, -7],
      ]) {
        k.add(
          [x, 0, z, 0.7, 0.55, 0.7, 0x6ab84a],
          [x, 0.55, z - 0.32, 0.7, 0.7, 0.08, 0x6ab84a],
          [x + 0.2, 0.95, z + 0.4, 0.8, 0.06, 0.5, white],
        )
        k.solid(x, z, 1, 1.2)
      }
      sofa(k, -8.4, -6, 4, 0x3a7a9a)
      gallery(k, w, l, 5.6, 2, 0xb8343e)
      front(k, w, l, 0.6, 7, sky, 0x5a9a5a)
      skylight(k, 3, -3, 8, 10, h)
      strips(k, [3, 9], [9], h, 5)
      person(
        k,
        [
          [6, 5.2, 0],
          [8, 9.2, 0],
          [4, -6, 0, true],
          [-8.4, -6, 0, true],
          [0, 3, PI],
        ],
        860,
      )
    },
  }),
  chamberlin: room("chamberlin", {
    name: "the physics museum",
    line: "Chamberlin Hall. Everything in it is meant to be touched.",
    words:
      "The Ingersoll Physics Museum. Push the buttons; that’s what they’re for.",
    size: [18, 24, 5.6],
    wall: 0x4a4a6a,
    dado: 0x2a2a44,
    tiles: [0x6a6474, 0x605a6a],
    fill(k, w, l, h) {
      const plinth = (
        x: number,
        z: number,
        a: number,
        b: number,
        c = 0x2a2a3a,
      ) => {
        k.add(
          [x, 0, z, a, 1.1, b, c],
          [x, 1.1, z, a + 0.1, 0.08, b + 0.1, white],
        )
        k.solid(x, z, a + 0.2, b + 0.2)
      }
      // A pendulum wave.
      plinth(-5, -4, 3.6, 1.2)
      k.add(
        [-5, 2.9, -4, 3.6, 0.1, 0.1, steel],
        [-6.7, 1.1, -4, 0.1, 1.9, 0.1, steel],
        [-3.3, 1.1, -4, 0.1, 1.9, 0.1, steel],
      )
      for (let i = 0; i < 9; i++) {
        const u = -6.4 + i * 0.35,
          s = sin(i * 0.8) * 0.4
        k.add(
          [
            u,
            1.6 + i * 0.05,
            -4 + s * 0.5,
            0.02,
            1.3 - i * 0.05,
            0.02,
            white,
            0.3,
          ],
          [
            u,
            1.45 + i * 0.05,
            -4 + s,
            0.2,
            0.2,
            0.2,
            [red, 0xf0a04a, 0xf0d05a][i % 3],
            0.4,
          ],
        )
      }
      // White light through a prism.
      plinth(5, -4, 3.6, 1.6)
      k.add(
        [3.8, 1.4, -4, 1.6, 0.05, 0.05, white, 1],
        [4.8, 1.18, -4, 0.4, 0.5, 0.4, 0xd8f0ff, 0.6],
      )
      ;[0xff4a4a, 0xff9a3a, 0xffe04a, 0x5ae06a, 0x4aa0ff, 0x9a5aff].forEach(
        (c, i) =>
          k.add([5.8, 1.2 + i * 0.1, -4.3 + i * 0.12, 1.6, 0.04, 0.05, c, 1]),
      )
      // A plasma ball, a gyroscope and a spinning chair.
      plinth(-5, 2, 1.4, 1.4)
      k.add(
        [-5, 1.2, 2, 0.9, 0.9, 0.9, 0x5a3ac8, 0.8],
        [-5, 1.5, 2, 1, 0.3, 1, 0xd87aff, 0.9],
        [-5, 1.2, 2, 0.2, 0.9, 0.2, 0xffe0ff, 1],
      )
      plinth(0, 3.4, 1.4, 1.4)
      k.add(
        [0, 1.2, 3.4, 0.1, 0.5, 0.1, steel],
        [0, 1.6, 3.4, 1, 0.08, 1, 0xe0b84a, 0.3],
        [0, 1.3, 3.4, 0.08, 0.8, 0.9, 0xc8a04a, 0.2],
      )
      k.stool(5, 2, red)
      k.add(
        [5, 1.7, 2, 1.6, 0.08, 0.1, steel],
        [4.2, 1.5, 2, 0.1, 0.8, 0.8, ink],
        [5.8, 1.5, 2, 0.1, 0.8, 0.8, ink],
      )
      k.solid(5, 2, 1.8, 1.2)
      // The electricity end: a coil throwing sparks behind a rail.
      k.add(
        [0, 0, 9.6, 1.6, 1, 1.6, 0x3a3a4a],
        [0, 1, 9.6, 0.7, 2, 0.7, 0xc8703a, 0.2],
        [0, 3, 9.6, 1.6, 0.4, 1.6, steel, 0.2],
      )
      for (let i = 0; i < 10; i++)
        k.add([
          Math.cos(i * 2.4) * (0.9 + (i % 3) * 0.4),
          2.6 + (i % 4) * 0.4,
          9.6 + sin(i * 2.4) * 0.7,
          0.3,
          0.05,
          0.05,
          0xc8b0ff,
          1,
        ])
      k.rail("x", 0, 7.8, 7, 0, 0x8a88a0, steel)
      k.solid(0, 9.4, 7.2, 3.6)
      k.words(
        2,
        0,
        4.2,
        9,
        0.7,
        "INGERSOLL PHYSICS MUSEUM",
        "#23233a",
        "#ffe08a",
        12,
      )
      k.frames(-1, -8, -1, 2.2, 1, 1.2)
      k.frames(1, 3, 9, 2.2, 1, 1.2)
      for (const [x, z] of [
        [-5, -4],
        [5, -4],
        [-5, 2],
        [0, 3.4],
        [5, 2],
      ])
        k.add(
          [x, h - 0.6, z, 0.3, 0.4, 0.3, ink],
          [x, h - 0.66, z, 0.22, 0.06, 0.22, 0xffe2a0, 1],
        )
      person(
        k,
        [
          [-3.6, -2.4, PI],
          [4, -2.2, PI],
          [1.6, 2.2, 0],
        ],
        890,
      )
    },
  }),
  law: room("law", {
    name: "the Law Library",
    line: "A quiet reading room under one of the big Curry murals.",
    words:
      "The mural is John Steuart Curry’s The Freeing of the Slaves, from 1942.",
    size: [20, 28, 8],
    wall: 0xc8b8a0,
    tiles: [0x7a4a3a, 0x704434],
    fill(k, w, l) {
      mural(k, [0, 5, l / 2 - 0.2], PI, 14, 4.6, 0)
      k.add(
        [0, 2.4, l / 2 - 0.12, 14.8, 0.3, 0.2, oak],
        [0, 7.3, l / 2 - 0.12, 14.8, 0.3, 0.2, oak],
      )
      for (const z of [-3, 2, 7])
        for (const x of [-3.9, 3.9]) reading(k, x, z, 5.4)
      for (const s of [-1, 1]) stack(k, s * 9, 1, 18, 2.7)
      panes(k, w, 1, -9, 11, 3.4, 3.4, 0xbfdcf0)
      panes(k, w, -1, -9, 11, 3.4, 3.4, 0xbfdcf0)
      k.add(
        [-6, 0, -9.5, 5, 1.3, 1, oak],
        [-6, 1.3, -9.5, 5.2, 0.1, 1.2, honey],
      )
      k.solid(-6, -9.5, 5.2, 1.2)
      for (const z of [-5, 1, 7]) k.lamp(0, z, 0xd8c08a, 5, 1.6)
      person(
        k,
        [
          [-3, -4.3, 0, true],
          [4.6, 3.3, PI, true],
          [-6, -10.6, 0],
        ],
        910,
      )
    },
  }),
  biochem: room("biochem", {
    name: "Biochemistry",
    line: "Curry murals in the old wing, and a very modern lab next door.",
    words:
      "Curry painted these walls in the early forties, about science on the farm.",
    size: [16, 24, 6],
    wall: 0xd8c8ac,
    tiles: TERRAZZO,
    fill(k, w, l, h) {
      mural(k, [-w / 2 + 0.2, 3.4, 0], PI / 2, 12, 3.2, 1)
      mural(k, [w / 2 - 0.2, 3.4, 0], -PI / 2, 12, 3.2, 1)
      for (const z of [-6.4, 6.4])
        for (const s of [-1, 1])
          k.add([s * (w / 2 - 0.2), 0, z, 0.4, h, 0.6, 0xe8dcc4])
      // A strand of it, turning up the middle of the room.
      for (let i = 0; i < 22; i++) {
        const a = i * 0.5,
          y = 0.7 + i * 0.2
        k.add(
          [Math.cos(a) * 0.8, y, sin(a) * 0.8, 0.26, 0.2, 0.26, 0x4a9ad8, 0.3],
          [
            -Math.cos(a) * 0.8,
            y,
            -sin(a) * 0.8,
            0.26,
            0.2,
            0.26,
            0xe0705a,
            0.3,
          ],
        )
        if (i % 2)
          k.add([
            0,
            y + 0.06,
            0,
            0.2 + Math.abs(Math.cos(a)) * 1.2,
            0.08,
            0.2 + Math.abs(sin(a)) * 1.2,
            0xf0d890,
            0.2,
          ])
      }
      k.add([0, 0, 0, 2.4, 0.6, 2.4, 0x4a4450], [0, 0, 0, 0.1, h, 0.1, steel])
      k.solid(0, 0, 2.5, 2.5)
      lab(k, 0, 8, 9)
      for (const s of [-1, 1]) sofa(k, s * 5, -7.4, 3, 0x6a3a34)
      strips(k, [-3, 3], [-6, 0, 7], h)
      person(
        k,
        [
          [2, 6.2, 0],
          [-2.6, 1, PI / 2],
          [5, -7.4, 0, true],
        ],
        930,
      )
    },
  }),
  vilas: room("vilas", {
    name: "the Cinematheque",
    line: "A real movie house on the fourth floor of Vilas Hall.",
    words: "Free movies, often on real film. Sit anywhere but the front row.",
    size: [18, 28, 7.4],
    wall: 0x3a2434,
    dado: 0x241824,
    tiles: [0x4a2a38, 0x442634],
    fill(k, w, l, h) {
      seats(k, w, -5, 7, 0x8a2434)
      k.add([0, 1.6, l / 2 - 0.2, 13, 5.2, 0.2, ink])
      k.pictures.push({
        wide: 12.4,
        high: 4.8,
        at: [0, 4.2, l / 2 - 0.36],
        yaw: PI,
        w: 128,
        h: 50,
        draw: (g) => {
          g.fillStyle = "#cfd4d8"
          g.fillRect(0, 0, 128, 50)
          g.fillStyle = "#8a9096"
          for (let x = 0; x < 128; x += 2)
            g.fillRect(x, 30 + sin(x * 0.08) * 4, 2, 20)
          g.fillStyle = "#2a2c30"
          g.fillRect(0, 44, 128, 6)
          g.fillRect(52, 20, 24, 24)
          g.fillStyle = "#cfd4d8"
          g.fillRect(58, 26, 5, 8)
          g.fillStyle = "#f4f4f0"
          g.fillRect(98, 6, 12, 12)
        },
      })
      for (const s of [-1, 1])
        k.add(
          [s * 7.4, 0, l / 2 - 0.5, 1.6, h, 0.5, 0x8a1f34],
          [s * 6.4, 0, l / 2 - 0.45, 0.4, h, 0.4, 0xa82a3e],
        )
      // The booth over the door, and its beam.
      k.add(
        [0, 4.4, -l / 2 + 0.4, 3, 1.2, 0.5, ink],
        [0, 4.8, -l / 2 + 0.7, 0.4, 0.3, 0.1, white, 1],
      )
      for (let z = -11; z < 12; z += 3)
        for (const s of [-1, 1])
          k.add([s * (w / 2 - 0.3), 2.6, z, 0.2, 0.5, 0.4, 0xffb060, 0.9])
      person(
        k,
        [
          [-3.4, -2, 0, true],
          [4.2, 1, 0, true],
          [-5, 4, 0, true],
          [2.4, 4, 0, true],
        ],
        950,
      )
    },
  }),
  humanities: room("humanities", {
    name: "Humanities",
    line: "Concrete, corners, and somebody practicing scales.",
    words: "Harry Weese’s concrete, 1969. If you’re lost, everyone has been.",
    size: [16, 30, 5.4],
    wall: 0x9a9088,
    dado: 0x7a726c,
    tiles: [0x6a6460, 0x625c58],
    fill(k, w, l, h) {
      // Waffle ceiling and heavy piers.
      for (let x = -6.4; x <= 6.4; x += 1.6)
        k.add([x, h - 0.7, 0, 0.3, 0.7, l, 0x8a827a])
      for (let z = -13.6; z <= 14; z += 1.6)
        k.add([0, h - 0.7, z, w, 0.7, 0.3, 0x8a827a])
      for (const z of [-7, 0, 7])
        for (const s of [-1, 1]) {
          k.add([s * 4.6, 0, z, 1.2, h, 1.8, 0x8a827a])
          k.solid(s * 4.6, z, 1.4, 2)
        }
      // Practice rooms down the left, lit behind their little windows.
      for (let i = 0; i < 6; i++) {
        const z = -10 + i * 4
        k.add(
          [-w / 2 + 0.14, 0, z, 0.2, 3, 1.5, 0xa85a2a],
          [-w / 2 + 0.26, 1.7, z + 0.3, 0.06, 0.9, 0.4, 0xffe2a0, 0.9],
        )
      }
      for (const z of [-3.4, 3.6, 10.6]) {
        k.add(
          [w / 2 - 1, 0, z, 0.9, 0.5, 3, 0xc8602a],
          [w / 2 - 0.6, 0.5, z, 0.2, 0.7, 3, 0xc8602a],
        )
        k.solid(w / 2 - 1, z, 1, 3.1)
      }
      // A piano somebody left in the corridor.
      k.add(
        [0, 0, 11, 2.6, 1.5, 1.2, 0x2a1c1a],
        [0, 1.5, 11, 2.8, 0.1, 1.3, 0x3a2824],
        [0, 1, 10.2, 2.3, 0.1, 0.5, white],
        [0, 1.1, 10.1, 2.2, 0.04, 0.2, ink],
      )
      k.stool(0, 9.2, 0x2a1c1a)
      k.solid(0, 10.6, 2.8, 2.4)
      k.frames(1, -12, -8, 2, 2, 0.9)
      for (let z = -11; z < 14; z += 4.8)
        k.add([0, h - 0.8, z, 3, 0.1, 0.4, 0xfff0d0, 1])
      person(
        k,
        [
          [0, 9.2, 0, true],
          [6.6, -3.4, -PI / 2, true],
          [2, 2, PI],
        ],
        970,
      )
    },
  }),
  collegelibrary: room("collegelibrary", {
    name: "College Library",
    line: "Helen C. White Hall. Three floors, and the lake in every window.",
    words: "Open late in finals. The seats by the lake go first.",
    size: [26, 32, 6.4],
    wall: 0xd8ccbc,
    dado: 0x8a5a3a,
    tiles: [0x5a6a7a, 0x526272],
    till: [-9, -8.2],
    buy: "a coffee",
    fill(k, w, l, h) {
      front(k, w, l, 0.6, 5, 0xa8d4f0, 0x3a7ab0)
      panes(k, w, 1, -4, 15, 0.6, 5, 0xa8d4f0, 0x3a7ab0)
      for (const z of [0, 3.4, 6.8]) stack(k, -10.4, z + 1, 2.8)
      for (const x of [-7.4, -4.4]) stack(k, x, 5, 11)
      reading(k, 4.4, 1, 8, 0x3a5a8a, honey)
      reading(k, 4.4, 6, 8, 0x3a5a8a, honey)
      // Soft chairs turned to the water.
      for (const x of [-9, -6, -3, 0, 3, 6, 9]) {
        k.add(
          [x, 0, 13, 1.3, 0.6, 1.2, x % 2 ? red : 0xe0a04a],
          [x, 0.6, 12.5, 1.3, 0.8, 0.25, x % 2 ? red : 0xe0a04a],
        )
        k.solid(x, 13, 1.4, 1.3)
      }
      // The Open Book Café, by the door.
      k.bar("x", -8, -10.4, 7, 1, 0x4a3428, honey, red, {
        stools: false,
        wall: 1.9,
      })
      k.words(-2, -8.4, 4.9, 6, 0.8, "OPEN BOOK CAFE", "#4a3428", "#ffe2a0", 12)
      k.four(6, -7, honey, red)
      k.four(9.6, -5, honey, red)
      strips(k, [-6, 0, 6], [-10, -3, 4, 11], h)
      person(
        k,
        [
          [4, -0.2, 0, true],
          [6, 7.2, PI, true],
          [-3, 13, 0, true],
          [6, 13, 0, true],
          [-8, -11.4, 0],
          [6, -8, 0, true],
        ],
        990,
      )
    },
  }),
  grainger: room("grainger", {
    name: "Grainger Hall",
    line: "The business school. People really do wear the suits.",
    words:
      "Home of the School of Business since 1993. The café is on your right.",
    size: [24, 30, 9.6],
    wall: 0xd8c8b8,
    dado: 0x8a4a3a,
    tiles: TERRAZZO,
    till: [-7.4, -6],
    buy: "a coffee",
    fill(k, w, l, h) {
      gallery(k, w, l, 4.4, 3)
      gallery(k, w, l, 7.2, 2.4)
      skylight(k, 0, 2, 12, 20, h)
      k.bar("z", -9.4, -6, 6, 1, 0x7a3a2a, honey, red, {
        stools: false,
        wall: 1.7,
      })
      for (const [x, z] of [
        [-4, 0],
        [4, 0],
        [-4, 5],
        [4, 5],
        [0, 9.6],
      ] as const)
        k.four(x, z, honey, ink)
      // A ticker over the stairs.
      k.stairs(0, 11.2, 5, 2.4, 0xb8a898)
      k.add([0, 4.6, l / 2 - 0.2, 15, 1, 0.2, ink])
      for (let i = 0; i < 16; i++)
        k.add([
          -7 + i * 0.93,
          4.9,
          l / 2 - 0.34,
          0.6,
          0.12 + (i % 4) * 0.1,
          0.05,
          (i * 5) % 3 ? 0x5ae06a : 0xff5a4a,
          1,
        ])
      panes(k, w, 1, -10, 12, 0.6, 3.4, 0xbfdcf0)
      for (const s of [-1, 1]) k.plant(s * 5, -9)
      sofa(k, 8.6, -5, 3.4, 0x6a2a34)
      person(
        k,
        [
          [-10.4, -6, PI / 2],
          [-4, -1, 0, true],
          [4, 6, PI, true],
          [0, -3, 1],
          [1.4, -3.4, -1],
        ],
        1010,
      )
    },
  }),
  engineering: room("engineering", {
    name: "Engineering Hall",
    line: "The commons, with the whole engineering campus out the glass.",
    words:
      "The big hole outside the windows becomes a new engineering building.",
    size: [26, 28, 8.4],
    wall: 0xc8c0b8,
    dado: 0x8a2434,
    tiles: TERRAZZO,
    fill(k, w, l, h) {
      front(k, w, l, 0.4, 7.4, sky, 0xb08a5a)
      // Cranes, a way off.
      for (const x of [-6, 7])
        k.add(
          [x, 1.6, l / 2 - 0.32, 0.16, 4.6, 0.05, 0xf0b83a, 0.8],
          [x + 1.4, 6, l / 2 - 0.32, 5, 0.16, 0.05, 0xf0b83a, 0.8],
        )
      for (const z of [-4, 1, 6])
        for (const x of [-7.4, 0, 7.4])
          if (x || z > -2) k.four(x, z, maple, 0x3a4a6a)
      for (const x of [-9, 9]) k.high("z", x, 10, 4, honey, red)
      k.add(
        [-8, 0, -9.6, 7, 1.3, 1.2, 0x8a2434],
        [-8, 1.3, -9.6, 7.2, 0.1, 1.4, white],
      )
      k.solid(-8, -9.6, 7.2, 1.4)
      k.words(-2, -8, 4.6, 6, 0.8, "BADGER MARKET", "#8a2434", "#fff6e6", 12)
      // What the clubs built last year: a car on a stand.
      k.add(
        [8, 0, -8, 5, 0.4, 3, 0x3a3844],
        [8, 0.8, -8, 3.6, 0.5, 1.2, red, 0.1],
        [8.4, 1.3, -8, 1.2, 0.4, 0.8, ink],
        [6, 0.7, -8, 0.6, 0.14, 2, ink],
        [10, 1.5, -8, 0.4, 0.3, 2, white],
      )
      for (const a of [6.8, 9.6])
        for (const b of [-8.9, -7.1]) k.add([a, 0.4, b, 0.8, 0.8, 0.36, ink])
      k.solid(8, -8, 5.2, 3.2)
      for (const x of [-7, 0, 7]) k.add([x, h - 1, 0, 0.6, 0.5, l - 2, steel])
      strips(k, [-3.6, 3.6], [-9, -2, 5], h, 4)
      person(
        k,
        [
          [-7.4, 0, 0, true],
          [7.4, 5, 0, true],
          [0, 7, PI, true],
          [4, -7, 1.2],
        ],
        1030,
      )
    },
  }),
  centers: room("centers", {
    name: "Engineering Centers",
    line: "Circuits in the floor, a dome overhead and a race car shop below.",
    words:
      "The floor is terrazzo with circuits, crystals and scans set into it.",
    size: [22, 30, 9.6],
    wall: 0xd4ccc4,
    dado: slate,
    tiles: [0xb0b4b8, 0xa4a8ae],
    fill(k, w, l, h) {
      // Traces across the floor.
      for (let i = 0; i < 16; i++) {
        const z = -10 + i * 1.4,
          a = -8 + ((i * 7) % 9),
          b = 3 + ((i * 5) % 7)
        k.add(
          [
            a + b / 2,
            0.015,
            z,
            b,
            0.02,
            0.12,
            i % 2 ? 0xc8a04a : 0x3a8a6a,
            0.3,
          ],
          [a, 0.015, z, 0.5, 0.03, 0.5, 0xc8a04a, 0.4],
          [
            a + b,
            0.015,
            z + 0.7,
            0.12,
            0.02,
            1.4,
            i % 2 ? 0xc8a04a : 0x3a8a6a,
            0.3,
          ],
        )
      }
      // The struts of a Fuller sphere, hung from the roof.
      for (let i = 0; i < 60; i++) {
        const y = 1 - (2 * (i + 0.5)) / 60,
          r = Math.sqrt(1 - y * y),
          a = i * 2.39996
        k.add([
          cos(a) * r * 2.1,
          6.4 + y * 2.1,
          2 + sin(a) * r * 2.1,
          0.34,
          0.12,
          0.34,
          steel,
          0.35,
        ])
      }
      k.add([0, 8.4, 2, 0.05, 1.2, 0.05, ink])
      gallery(k, w, l, 4.8, 2.4)
      front(k, w, l, 0.4, 8, sky, 0x6a8a5a)
      // Shop windows: a bench, tools and a frame being welded.
      panes(k, w, -1, -9, 11, 0.6, 3, 0xffd890, 0x5a4a44)
      for (let i = 0; i < 9; i++)
        k.add([
          -w / 2 + 0.36,
          1.8 + (i % 3) * 0.4,
          -8 + i * 2.2,
          0.05,
          0.5,
          0.2,
          [red, steel, 0xf0b83a][i % 3],
          0.5,
        ])
      for (const [x, z] of [
        [5.6, -5],
        [5.6, 0],
        [5.6, 5],
        [-4.6, 8],
      ] as const)
        k.four(x, z, maple, 0x4a6a8a)
      skylight(k, 0, 2, 8, 16, h)
      person(
        k,
        [
          [5.6, -6, 0, true],
          [5.6, 6, PI, true],
          [-2, -2, 0],
          [-1, -0.6, PI],
        ],
        1050,
      )
    },
  }),
  mechanical: room("mechanical", {
    name: "Mechanical Engineering",
    line: "Lathes, mills and a car with no body on it.",
    words: "Under the sawtooth roof. Eye protection stays on.",
    size: [22, 30, 8],
    wall: 0xb88a6a,
    dado: 0x5a5a68,
    tiles: [0x8a8884, 0x82807c],
    fill(k, w, l, h) {
      k.brick(1, 0x9a5a44, -l / 2 + 0.4, l / 2 - 0.4, 0, 4)
      // The sawtooth: steep glass, one bay after another.
      for (let z = -11; z < 14; z += 5)
        k.add(
          [0, h - 0.7, z, w - 1, 0.6, 0.12, 0xc8e4ff, 1],
          [0, h - 0.3, z + 2, w, 0.2, 0.3, 0x5a4a44],
        )
      k.joists(0x6a5a54, 2.5, 0.3)
      const mill = (x: number, z: number, c: number) => {
        k.add(
          [x, 0, z, 1.2, 0.9, 1.4, c],
          [x, 0.9, z + 0.4, 0.8, 1.7, 0.7, c],
          [x, 2.1, z - 0.1, 0.7, 0.7, 1, c],
          [x, 1.5, z - 0.4, 0.14, 0.6, 0.14, steel, 0.2],
          [x, 0.9, z - 0.4, 1.7, 0.16, 0.6, steel, 0.1],
          [x + 0.6, 1.9, z - 0.3, 0.3, 0.4, 0.06, 0x6ae08a, 0.8],
        )
        k.solid(x, z, 1.8, 1.7)
      }
      const lathe = (x: number, z: number) => {
        k.add(
          [x, 0, z, 1, 0.8, 3, 0x4a6a6a],
          [x, 0.8, z, 0.6, 0.16, 2.9, steel, 0.1],
          [x, 0.9, z - 1.1, 0.9, 0.8, 0.9, 0x4a6a6a],
          [x, 1.2, z - 0.1, 0.24, 0.24, 1.4, 0xd8d0c0, 0.3],
        )
        k.solid(x, z, 1.2, 3.1)
      }
      for (const z of [-7, -2, 3, 8]) mill(-8.6, z, z % 2 ? 0x4a6a6a : 0x5a7a5a)
      for (const z of [-5, 0, 5]) lathe(8.6, z)
      // The car, up on stands, all tube.
      const tube = 0xe0483a
      k.add(
        [0, 0.9, 3, 2, 0.1, 5.4, tube],
        [-1, 0.9, 3, 0.12, 0.8, 5, tube],
        [1, 0.9, 3, 0.12, 0.8, 5, tube],
        [0, 1.6, 2, 2, 0.12, 0.12, tube],
        [0, 1.6, 4.4, 2, 1, 0.12, tube],
        [0, 1, 5, 1.2, 0.9, 1.2, steel],
        [0, 1, 2.8, 0.8, 0.7, 0.8, ink],
      )
      for (const a of [-1.5, 1.5])
        for (const b of [1, 5.2])
          k.add(
            [a, 0.5, b, 0.5, 1.1, 1.1, ink],
            [a, 0.85, b, 0.54, 0.4, 0.4, steel],
          )
      k.solid(0, 3, 3.6, 6.2)
      k.add(
        [0, 0, 12.6, 14, 1.1, 1.2, oak],
        [0, 1.1, 12.6, 14.2, 0.12, 1.4, maple],
      )
      for (let i = 0; i < 18; i++)
        k.add([
          -6.6 + i * 0.78,
          2 + (i % 2) * 0.6,
          l / 2 - 0.14,
          0.14,
          0.7,
          0.08,
          [red, steel, 0xf0b83a, 0x3a5a8a][i % 4],
          0.2,
        ])
      k.solid(0, 12.6, 14.2, 1.4)
      person(
        k,
        [
          [-7, 3, -PI / 2],
          [2.6, 3, -PI / 2],
          [7.2, 0, PI / 2],
        ],
        1070,
      )
    },
  }),
  vanvleck: room("vanvleck", {
    name: "Van Vleck Hall",
    line: "Math. The lecture halls are under the plaza you just crossed.",
    words: "The big rooms are underground. The chalk is on every sleeve.",
    size: [22, 26, 6],
    wall: 0xb8b0a4,
    dado: 0x6a6460,
    tiles: [0x7a7470, 0x726c68],
    fill(k, w, l) {
      seats(k, w, -5, 5, 0x3a5a7a, true)
      k.add(
        [0, 0.9, l / 2 - 0.14, 17, 3.4, 0.16, 0x2a4a3c],
        [0, 0.8, l / 2 - 0.4, 17, 0.1, 0.4, oak],
      )
      k.pictures.push({
        wide: 16.4,
        high: 3.1,
        at: [0, 2.6, l / 2 - 0.26],
        yaw: PI,
        w: 200,
        h: 38,
        draw: (g) => {
          g.fillStyle = "#2a4a3c"
          g.fillRect(0, 0, 200, 38)
          g.fillStyle = "#e8f0e4"
          g.font = "9px monospace"
          g.textBaseline = "top"
          g.fillText("e^(i pi) + 1 = 0", 6, 4)
          g.fillText("sum 1/n^2 = pi^2/6", 6, 18)
          g.fillText("Ax = b", 150, 4)
          g.fillText("Quiz Friday", 134, 24)
          for (let x = 0; x < 34; x++)
            g.fillRect(104 + x * 0.8, 20 - sin(x * 0.4) * 9, 1, 1)
          g.fillRect(104, 20, 28, 1)
          g.fillRect(104, 6, 1, 28)
        },
      })
      k.add([6, 0, 9.4, 2.4, 1.2, 1, oak], [6, 1.2, 9.4, 2.6, 0.08, 1.2, honey])
      k.solid(6, 9.4, 2.6, 1.2)
      strips(k, [-6, 0, 6], [-8, -2, 4, 9], 6)
      person(
        k,
        [
          [2, 9.8, PI],
          [-5, -1.2, 0, true],
          [5, 2.6, 0, true],
          [7.4, -5, 0, true],
        ],
        1090,
      )
    },
  }),
  birge: room("birge", {
    name: "the Botany Greenhouses",
    line: "Birge Hall. Eighty degrees in January.",
    words: "Desert at one end, jungle at the other. Your glasses will fog.",
    size: [14, 28, 6.4],
    wall: 0xd8ecec,
    dado: 0x6a7a6a,
    tiles: [0x8a8a80, 0x808076],
    fill(k, w, l, h) {
      panes(k, w, -1, -12, 13, 1.3, 4.6, 0xcfeaf4)
      panes(k, w, 1, -12, 13, 1.3, 4.6, 0xcfeaf4)
      front(k, w, l, 1.3, 4.6, 0xcfeaf4)
      skylight(k, 0, 0, w - 1, l - 1, h)
      for (const s of [-1, 1]) {
        k.add(
          [s * 4.9, 0, 0.6, 3, 0.9, 23, 0x8a7a68],
          [s * 4.9, 0.9, 0.6, 3, 0.1, 23, 0x4a3428],
        )
        k.solid(s * 4.9, 0.6, 3, 23)
        for (let i = 0; i < 26; i++) {
          const z = -10.4 + i * 0.86,
            x = s * (4 + (i % 3) * 0.8),
            t = (i * 7) % 5
          if (z < -1)
            // Cactus.
            k.add(
              [x, 1, z, 0.34, 0.6 + t * 0.34, 0.34, 0x5a8a5a],
              [x + 0.28, 1.5, z, 0.4, 0.16, 0.18, 0x5a8a5a],
              [
                x,
                1.6 + t * 0.34,
                z,
                0.2,
                0.14,
                0.2,
                t % 2 ? 0xff7aa8 : 0xf0d05a,
                0.3,
              ],
            )
          else
            k.add(
              [x, 1, z, 0.1, 1 + t * 0.4, 0.1, 0x5a4a34],
              [x, 1.9 + t * 0.4, z, 1.3, 0.12, 0.5, leaf, 0.05],
              [x, 1.7 + t * 0.4, z, 0.5, 0.12, 1.3, 0x2f7a48, 0.05],
              [x, 2.1 + t * 0.4, z, 0.8, 0.1, 0.8, 0x5aa85a, 0.05],
              ...(t === 2
                ? [
                    [x + 0.3, 2, z, 0.3, 0.3, 0.3, 0xe85a8a, 0.4] as [
                      number,
                      number,
                      number,
                      number,
                      number,
                      number,
                      number,
                      number,
                    ],
                  ]
                : []),
            )
        }
      }
      person(
        k,
        [
          [0, 3, 1],
          [0.8, 9, PI],
        ],
        1110,
      )
    },
  }),
  nancy: room("nancy", {
    name: "the design gallery",
    line: "Nancy Nicholas Hall. Quilts, chairs and very good lighting.",
    words: "The Ruth Davis Design Gallery, in the School of Human Ecology.",
    size: [18, 24, 6],
    wall: 0xf0ece6,
    dado: 0xe4dcd4,
    tiles: [0xc8a478, 0xc09c70],
    fill(k, w, l, h) {
      // Quilts down both walls.
      const sets = [
        [0xc84a5a, 0xf0e0c8, 0x3a5a8a],
        [0xe0a04a, 0x4a7a6a, 0xf0ece0],
        [0x6a4a8a, 0xe8c0d0, 0x2a3a5a],
        [0x3a8a8a, 0xf0d890, 0xc8603a],
      ]
      for (const s of [-1, 1])
        for (let q = 0; q < 3; q++)
          for (let i = 0; i < 6; i++)
            for (let j = 0; j < 6; j++) {
              const c = sets[(q + (s > 0 ? 2 : 0)) % 4]
              k.add([
                s * (w / 2 - 0.14),
                1.6 + j * 0.44,
                -6 + q * 6 + (i - 2.5) * 0.44,
                0.08,
                0.42,
                0.42,
                c[((Math.abs(i * 2 - 5) + Math.abs(j * 2 - 5)) % 3) | 0],
                0.12,
              ])
            }
      // Chairs on plinths.
      ;[red, 0xe0a04a, 0x3a7a8a, 0x5a4a8a].forEach((c, i) => {
        const x = i % 2 ? 3 : -3,
          z = i < 2 ? -1.6 : 4.4
        k.add(
          [x, 0, z, 2.2, 0.5, 2.2, white],
          [x, 0.9, z, 0.9, 0.1, 0.9, c],
          [x, 1, z + 0.4, 0.9, 1, 0.08, c],
        )
        for (const a of [-0.36, 0.36])
          for (const b of [-0.36, 0.36])
            k.add([x + a, 0.5, z + b, 0.07, 0.4, 0.07, ink])
        k.solid(x, z, 2.3, 2.3)
      })
      // A gown on a form at the end.
      k.add([0, 0, 9.4, 2, 0.4, 2, white])
      for (let i = 0; i < 6; i++)
        k.add([
          0,
          0.4 + i * 0.26,
          9.4,
          1.6 - i * 0.18,
          0.26,
          1.6 - i * 0.18,
          i % 2 ? 0x8a2a5a : 0x9a3a6a,
          0.08,
        ])
      k.add(
        [0, 1.96, 9.4, 0.7, 0.8, 0.5, 0x8a2a5a, 0.08],
        [0, 2.76, 9.4, 0.16, 0.24, 0.16, 0xd8c8b0],
      )
      k.solid(0, 9.4, 2.1, 2.1)
      for (const x of [-5, 0, 5]) {
        k.add([x, h - 0.4, 0, 0.1, 0.1, l - 2, ink])
        for (let z = -9; z < 11; z += 3)
          k.add(
            [x, h - 0.7, z, 0.22, 0.3, 0.22, ink],
            [x, h - 0.76, z, 0.18, 0.06, 0.18, 0xfff0d0, 1],
          )
      }
      person(
        k,
        [
          [-6.4, 0, -PI / 2],
          [0.6, 1.4, 1],
        ],
        1130,
      )
    },
  }),
  steenbock: room("steenbock", {
    name: "Steenbock Library",
    line: "Farm, food and engineering, one long quiet floor.",
    words: "Named for the man who put vitamin D in milk.",
    size: [24, 30, 5.2],
    wall: 0xd0c8b8,
    dado: 0x6a7a5a,
    tiles: [0x6a7a68, 0x627260],
    fill(k, w, l, h) {
      for (const x of [-9, -6, -3]) stack(k, x, 3, 17)
      for (const z of [-3, 2, 7, 11.6]) reading(k, 5.4, z, 7, 0x8a9a4a, maple)
      panes(k, w, 1, -9, 13, 1, 3.2, 0xc8e4f0, 0x6a9a5a)
      k.add(
        [-6, 0, -9.4, 7, 1.3, 1.1, maple],
        [-6, 1.3, -9.4, 7.2, 0.1, 1.3, white],
      )
      k.solid(-6, -9.4, 7.2, 1.3)
      // Seed jars along the desk.
      for (let i = 0; i < 9; i++)
        k.add([
          -9 + i * 0.74,
          1.4,
          -9.4,
          0.34,
          0.5,
          0.34,
          [0xe0b84a, 0x8a5636, 0xc8c08a, 0xb8483a, 0x5a7a3a][i % 5],
          0.15,
        ])
      strips(k, [-7.5, -4.5, 2.6, 8], [-8, -1, 6, 12], h)
      person(
        k,
        [
          [4, -4.2, 0, true],
          [6.6, 3.2, PI, true],
          [-6, -10.5, 0],
          [-4.5, 0, 0],
        ],
        1150,
      )
    },
  }),
  microbial: room("microbial", {
    name: "Microbial Sciences",
    line: "An atrium six floors tall, over some very small tenants.",
    words: "Opened in 2007. Wash your hands anyway.",
    size: [22, 28, 11],
    wall: 0xd8c8b8,
    dado: 0x9a5a44,
    tiles: TERRAZZO,
    fill(k, w, l, h) {
      gallery(k, w, l, 3.8, 2.4)
      gallery(k, w, l, 7.2, 2.4)
      skylight(k, 0, 0, 12, 20, h)
      front(k, w, l, 0.4, 9.6, sky, 0x6aa85a)
      // What's in the building, much enlarged, hanging in the light.
      ;(
        [
          [-2, 7.6, -2, 0x6ac8a0],
          [2.4, 6.6, 3, 0xe88a5a],
          [0, 8.6, 6, 0xb08ae0],
        ] as const
      ).forEach(([x, y, z, c], n) => {
        k.add(
          [x, y + 0.6, z, 0.04, h - y - 0.6, 0.04, ink],
          [x, y, z, n === 1 ? 2.6 : 1.3, 1.1, 1.2, c, 0.25],
          [x, y - 0.1, z, n === 1 ? 2.2 : 1, 1.3, 0.9, c, 0.25],
        )
        for (let i = 0; i < 9; i++)
          k.add([
            x + cos(i * 0.7) * (n === 1 ? 1.5 : 0.85),
            y + 0.4 + sin(i * 1.9) * 0.4,
            z + sin(i * 0.7) * 0.8,
            0.12,
            0.12,
            0.36,
            c,
            0.4,
          ])
      })
      for (const [x, z] of [
        [-4.6, -4],
        [4.6, -4],
        [-4.6, 2],
        [4.6, 2],
        [0, 7],
      ] as const)
        k.four(x, z, maple, 0x9a5a44)
      for (const s of [-1, 1]) k.plant(s * 6.6, 10, 1.4)
      person(
        k,
        [
          [-4.6, -5, 0, true],
          [4.6, 3, PI, true],
          [0, -4, 0.6],
        ],
        1170,
      )
    },
  }),
  sac: room("sac", {
    name: "the Student Activity Center",
    line: "Every club you signed up for at the fair is up here.",
    words: "A few hundred clubs, one bank of mailboxes and not enough tape.",
    size: [22, 26, 5.4],
    wall: 0xe0d8cc,
    dado: 0x3a6a7a,
    tiles: [0x8a5a5a, 0x5a6a7a],
    fill(k, w, l, h) {
      // Banners from wall to wall.
      const c = [red, 0xe0a04a, 0x3a7a8a, 0x5a9a5a, 0x6a4a8a, 0xe06a8a]
      for (let i = 0; i < 10; i++)
        k.add(
          [-9 + i * 2, h - 1.7, i % 2 ? -4 : 3, 1.3, 1.3, 0.05, c[i % 6], 0.15],
          [-9 + i * 2, h - 1.2, i % 2 ? -4 : 3, 0.8, 0.14, 0.08, white, 0.3],
        )
      // Flyers, layered.
      for (let i = 0; i < 60; i++)
        k.add([
          -w / 2 + 0.14 + (i % 3) * 0.02,
          1.4 + ((i * 7) % 9) * 0.22,
          -8 + ((i * 11) % 60) * 0.28,
          0.04,
          0.42,
          0.34,
          [...c, white, 0xf0e8a0][i % 8],
          0.15,
        ])
      for (let i = 0; i < 40; i++)
        k.add(
          [
            w / 2 - 0.16,
            0.8 + (i % 5) * 0.5,
            -3 + floor(i / 5) * 0.7,
            0.12,
            0.44,
            0.62,
            i % 7 ? 0x8a98a8 : 0xc8d4e0,
          ],
          [
            w / 2 - 0.24,
            0.96 + (i % 5) * 0.5,
            -3 + floor(i / 5) * 0.7,
            0.05,
            0.1,
            0.3,
            white,
            0.3,
          ],
        )
      for (const z of [-3, 3, 9]) k.bench("x", 0, z, 6, maple)
      sofa(k, -7.4, 9.6, 4.4, 0x3a7a8a, -1)
      sofa(k, 7.4, 9.6, 4.4, red, -1)
      front(k, w, l, 1, 3.6, sky, 0x8a98a8)
      // A half-painted sheet on the floor.
      k.add(
        [-6.4, 0.01, -5, 4, 0.03, 2.2, white, 0.1],
        [-7.2, 0.04, -5, 0.5, 0.02, 1.4, red],
        [-6.4, 0.04, -5, 0.5, 0.02, 1.4, red],
        [-5.6, 0.04, -5, 0.5, 0.02, 1.4, red],
        [-4.2, 0, -5.4, 0.3, 0.34, 0.3, red],
      )
      strips(k, [-6, 0, 6], [-8, 0, 8], h)
      person(
        k,
        [
          [-5, -3.2, PI],
          [1, -4, 0, true],
          [-1, 10, PI, true],
          [7.4, 9.6, PI, true],
        ],
        1190,
      )
    },
  }),
  rhetas: room("rhetas", {
    name: "Rheta’s Market",
    line: "The dining hall under Chadbourne.",
    words: "The first of the market dining halls. Pizza’s at the back.",
    size: [22, 24, 5.4],
    wall: 0xe4d8c4,
    dado: 0x5a7a4a,
    tiles: [0xc0a888, 0xb49c7c],
    till: [6.4, 6],
    buy: "a slice",
    fill(k, w, l) {
      station(k, w, -1, -4, 5, "GREAT GREENS", 0x5a9a4a, "#3a7a3a")
      station(k, w, -1, 2, 5, "DELICIOUS", 0xc8a05a, "#8a6a2a")
      station(k, w, 1, 0, 5, "FIRED UP", 0xc84a2a, "#a83420")
      station(k, w, 1, 6, 5, "CAPITAL CITY PIZZA", 0xb8283a, "#98202e")
      for (const x of [-3, 3])
        for (const z of [-3.4, 1.4, 6.2])
          k.four(x, z, maple, x < 0 ? 0x5a7a4a : 0xc8703a)
      front(k, w, l, 0.8, 3.6, sky, 0x7a8a6a, 12)
      for (const x of [-3, 3])
        for (const z of [-3.4, 1.4, 6.2]) k.lamp(x, z, 0x5a9a4a, 3.2)
      person(
        k,
        [
          [-3, -4.4, 0, true],
          [3, 2.4, PI, true],
          [-6.4, -4, -PI / 2],
        ],
        1210,
      )
    },
  }),
  witte: room("witte", {
    name: "Witte Hall",
    line: "Two towers of first-years and one ping-pong table.",
    words: "The lobby after midnight is the best class on campus.",
    size: [20, 24, 5],
    wall: 0xe0dcd8,
    dado: 0xb8283a,
    tiles: [0x9a948e, 0x908a84],
    fill(k, w, l, h) {
      dorm(k, w, l, h, red)
      // Ping-pong.
      k.add(
        [-5, 0.9, 4, 2.2, 0.1, 4, 0x2a6a5a, 0.05],
        [-5, 1, 4, 2.3, 0.24, 0.05, white, 0.3],
        [-5, 1.01, 4, 0.06, 0.02, 4, white],
        [-5.8, 0, 2.6, 0.12, 0.9, 0.12, ink],
        [-4.2, 0, 5.4, 0.12, 0.9, 0.12, ink],
      )
      k.solid(-5, 4, 2.4, 4.2)
      person(
        k,
        [
          [-5, 1.2, 0],
          [-5, 6.8, PI],
          [6, -1.4, 0, true],
        ],
        1230,
      )
    },
  }),
  ogg: room("ogg", {
    name: "Ogg Hall",
    line: "Suites, a big kitchen and a view of the Nick.",
    words:
      "The second building to be called Ogg. The first one was a block over.",
    size: [20, 24, 5],
    wall: 0xe0d8cc,
    dado: 0x3a5a7a,
    tiles: [0xa08a74, 0x98826c],
    fill(k, w, l, h) {
      dorm(k, w, l, h, 0x3a6a8a)
      k.pool(-5.4, 4, 0x2a5a8a)
      person(
        k,
        [
          [-3.4, 6, -2],
          [6, -1.4, 0, true],
        ],
        1250,
      )
    },
  }),
  sellery: room("sellery", {
    name: "Sellery Hall",
    line: "The other two towers. Do not mix them up in front of residents.",
    words: "Pianos in the basement, laundry always full.",
    size: [20, 24, 5],
    wall: 0xe4dcd0,
    dado: 0x5a7a5a,
    tiles: [0x9a8e84, 0x90847a],
    fill(k, w, l, h) {
      dorm(k, w, l, h, 0x5a8a5a)
      // An upright, and a stack of games.
      k.add(
        [-6, 0, 6.6, 2.6, 1.5, 1.1, 0x5a3424],
        [-6, 1, 5.9, 2.3, 0.1, 0.4, white],
        [-6, 1.5, 6.6, 2.7, 0.1, 1.2, 0x6a4030],
      )
      k.stool(-6, 4.9, ink)
      k.solid(-6, 6.2, 2.7, 1.9)
      ;[red, 0x3a7a8a, 0xe0a04a, 0x6a4a8a].forEach((c, i) =>
        k.add([-6.6, 1.6 + i * 0.12, 6.6, 0.8, 0.12, 0.6, c]),
      )
      person(
        k,
        [
          [-6, 4.9, 0, true],
          [6, -1.4, 0, true],
          [2, 2, PI],
        ],
        1270,
      )
    },
  }),
}
// What every dorm lobby has: a desk, sofas round a screen, mail and machines.
export function dorm(k: Kit, w: number, l: number, h: number, c: number) {
  k.add(
    [-6, 0, -6, 6, 1.3, 1.2, honey],
    [-6, 1.3, -6, 6.2, 0.1, 1.4, white],
    [-5, 1.4, -6, 0.8, 0.5, 0.1, 0x8fd0ff, 0.8],
  )
  k.solid(-6, -6, 6.2, 1.4)
  k.person(-6, -7.1, 0, 1300 + (c & 63))
  sofa(k, 6, -1.4, 4.6, c)
  sofa(k, 6, 5.4, 4.6, c, -1)
  k.add([6, 0, 2, 2.4, 0.5, 1.4, honey], [5.6, 0.5, 2, 1, 0.12, 0.8, 0xe0a050])
  k.solid(6, 2, 2.5, 1.5)
  k.tv(1, 2, 2.2, 3, 0x3a6ab8)
  // Machines at the back.
  ;[red, 0x3a6ab8, 0x3a3a44].forEach((m, i) =>
    k.add(
      [1 + i * 1.6, 0, l / 2 - 0.7, 1.4, 2.6, 1, m],
      [0.8 + i * 1.6, 0.6, l / 2 - 1.24, 0.8, 1.7, 0.06, 0xd8ecff, 0.7],
    ),
  )
  k.solid(2.6, l / 2 - 0.7, 4.8, 1.2)
  for (let i = 0; i < 28; i++)
    k.add([
      -w / 2 + 0.16,
      0.9 + (i % 4) * 0.5,
      -3 + floor(i / 4) * 0.66,
      0.12,
      0.44,
      0.6,
      i % 5 ? 0xb8a890 : 0xc8b8a0,
    ])
  for (let i = 0; i < 12; i++)
    k.add([
      -3 + i * 0.6,
      1.7 + (i % 2) * 0.5,
      l / 2 - 0.12,
      0.42,
      0.42,
      0.05,
      [red, white, 0xf0e8a0, 0x9fe0b8][i % 4],
      0.15,
    ])
  k.plant(9, -8.6)
  strips(k, [-5, 5], [-7, 0, 7], h)
}
