import type { Bit } from "./engine"
import { fit } from "./interiors"
import { owns } from "./purse"
import type { Picture, Room } from "./rooms"

// A room at Kronshage that belongs to whoever is playing, what can go in it, and
// a flag for the pole outside. Everything bought is put out until it's put away.
const { PI, sin, cos } = Math
const ink = 0x1a1433,
  oak = 0x7a4a30,
  honey = 0xa9714e,
  pale = 0xd8b48a,
  gold = 0xffc53a,
  red = 0xc5203a,
  cream = 0xfff1e2,
  steel = 0xb8bccc,
  leaf = 0x3f8a5c,
  lamp = 0xffe2a0,
  mint = 0x7addd6
type Solid = [number, number, number, number]
export type Decor = {
  id: string
  name: string
  price: number
  line: string
  // Where it goes in the room, or on the pole.
  at: [number, number, number]
  turn?: number
  // How much floor it takes up.
  solid?: Solid
  flag?: boolean
  // Something to do with it.
  act?: { label: string; act: string; at: [number, number]; r: number }
  bits: Bit[]
}
const pix = (
  rows: string[],
  px: number,
  y: number,
  d: number,
  inks: Record<string, [number, number?]>,
): Bit[] =>
  rows.flatMap((row, j) => {
    const out: Bit[] = []
    for (let i = 0; i < row.length; i++) {
      const c = inks[row[i]]
      if (!c) continue
      let w = 1
      while (row[i + w] === row[i]) w++
      out.push([
        (i + w / 2 - row.length / 2) * px,
        y + (rows.length - 1 - j) * px,
        0,
        w * px,
        px,
        d,
        c[0],
        c[1] ?? 0,
      ])
      i += w - 1
    }
    return out
  })
const cloth = (rows: string[], inks: Record<string, [number, number?]>) =>
  pix(rows, 0.2, 0, 0.08, inks)
const W = 13,
  L = 15,
  H = 5.4
export const decor: Decor[] = [
  {
    id: "rug",
    name: "Badger-striped rug",
    price: 90,
    line: "Hides everything.",
    at: [0, 0.01, 0.6],
    bits: [0, 1, 2, 3, 4, 5, 6].map((i): Bit => [
      (i - 3) * 0.72,
      0,
      0,
      0.72,
      0.05,
      4,
      [ink, cream, ink, red, ink, cream, ink][i],
    ]),
  },
  {
    id: "fern",
    name: "Fern named Fern",
    price: 70,
    line: "Thrives on neglect. Good choice.",
    at: [5.4, 0, -5.6],
    solid: [5.4, -5.6, 1, 1],
    bits: [
      [0, 0, 0, 0.8, 0.7, 0.8, 0xa65a3c],
      [0, 0.66, 0, 0.9, 0.12, 0.9, 0xc06a48],
      ...Array.from({ length: 9 }, (_, i): Bit => [
        sin(i * 2.4) * 0.34,
        0.76 + (i % 3) * 0.2,
        cos(i * 2.4) * 0.34,
        0.44,
        0.7,
        0.16,
        i % 2 ? leaf : 0x5fae5c,
        0,
        i * 0.7,
      ]),
    ],
  },
  {
    id: "lights",
    name: "String lights",
    price: 80,
    line: "Every dorm room, since the invention of dorm rooms.",
    at: [0, 4.5, 0],
    bits: [
      ...Array.from({ length: 15 }, (_, i): Bit => [
        (i - 7) * 0.82,
        Math.abs((i % 5) - 2) * 0.14,
        L / 2 - 0.5,
        0.16,
        0.2,
        0.16,
        [gold, 0xff7a6a, mint, 0xf58cb0, 0x9ae06a][i % 5],
        1,
      ]),
      ...[-1, 1].flatMap((s) =>
        Array.from({ length: 15 }, (_, i): Bit => [
          s * (W / 2 - 0.5),
          Math.abs((i % 5) - 2) * 0.14,
          (i - 7) * 0.92,
          0.16,
          0.2,
          0.16,
          [mint, gold, 0xf58cb0, 0x9ae06a, 0xff7a6a][i % 5],
          1,
        ]),
      ),
    ],
  },
  {
    id: "poster",
    name: "Capitol at night poster",
    price: 60,
    line: "Put up with the good putty.",
    at: [W / 2 - 0.16, 2.3, 3],
    turn: -PI / 2,
    bits: pix(
      [
        "nnnnnnnnnnnn",
        "nnswnnnnnsnn",
        "nnnnngnnnnnn",
        "nnnnnwnnnsnn",
        "nsnnwwwnnnnn",
        "nnnwwwwwnnnn",
        "nnnwwwwwnnnn",
        "nnnlwlwlnnnn",
        "nnnlwlwlnnnn",
        "nwwwwwwwwwnn",
        "nwgwgwgwgwnn",
        "nwwwwwwwwwnn",
        "pppppppppppp",
        "qqqqqqqqqqqq",
      ],
      0.15,
      0,
      0.06,
      {
        n: [0x2a2458],
        s: [0xfff4e0, 0.8],
        w: [0xe8e0f4, 0.2],
        l: [0xa89cc8],
        g: [gold, 0.8],
        p: [0x6a4a8c],
        q: [red],
      },
    ),
  },
  {
    id: "bag",
    name: "Beanbag",
    price: 110,
    line: "Easy to get into.",
    at: [-1.6, 0, 4.4],
    solid: [-1.6, 4.4, 1.5, 1.5],
    bits: [
      [0, 0, 0, 1.7, 0.5, 1.6, 0xf9772f],
      [0, 0.5, -0.1, 1.5, 0.34, 1.3, 0xff8a42],
      [0, 0.84, 0.34, 1.1, 0.4, 0.66, 0xf9772f],
      [0, 1.22, 0.4, 0.4, 0.16, 0.3, 0xe06420],
    ],
  },
  {
    id: "lava",
    name: "Lava lamp",
    price: 100,
    line: "Load-bearing, as they say.",
    at: [5.2, 1.62, 5.6],
    bits: [
      [0, 0, 0, 0.42, 0.24, 0.42, steel],
      [0, 0.24, 0, 0.34, 0.74, 0.34, 0x6a3aa0, 0.6],
      [0.03, 0.32, 0.03, 0.24, 0.2, 0.3, 0xff6ad0, 1],
      [-0.05, 0.64, 0.02, 0.18, 0.18, 0.3, 0xff9ae0, 1],
      [0.05, 0.86, 0, 0.12, 0.1, 0.3, 0xff6ad0, 1],
      [0, 0.98, 0, 0.28, 0.2, 0.28, steel],
    ],
  },
  {
    id: "bed",
    name: "Bed for a pet",
    price: 120,
    line: "They’ll sleep on yours anyway.",
    at: [2.4, 0, 4.9],
    solid: [2.4, 4.9, 1.4, 1.2],
    bits: [
      [0, 0, 0, 1.7, 0.2, 1.4, 0x8f6bd8],
      [0, 0.2, 0, 1.2, 0.05, 0.9, cream],
      [0, 0.2, 0.58, 1.7, 0.28, 0.24, 0x8f6bd8],
      [-0.73, 0.2, 0, 0.24, 0.28, 1.4, 0x8f6bd8],
      [0.73, 0.2, 0, 0.24, 0.28, 1.4, 0x8f6bd8],
      [-0.3, 0.2, -0.58, 0.9, 0.12, 0.24, 0x8f6bd8],
      [0.3, 0.26, 0.1, 0.34, 0.12, 0.12, 0xfff6ec],
    ],
  },
  {
    id: "neon",
    name: "Neon curd",
    price: 240,
    line: "It buzzes a little. That’s how you know.",
    at: [-W / 2 + 0.2, 2.5, -1.4],
    turn: PI / 2,
    bits: pix(
      [
        "...yyyyyy...",
        "..y......y..",
        ".y........yy",
        "y..p...p...y",
        "y..........y",
        "y..p...p...y",
        "y...ppp...y.",
        ".y.......y..",
        "..yyyyyyy...",
      ],
      0.2,
      0,
      0.1,
      { y: [gold, 1], p: [0xff5fa0, 1] },
    ),
  },
  {
    id: "player",
    name: "Record player",
    price: 280,
    line: "Plays the same records as the jukebox.",
    at: [5.5, 0, -2.6],
    turn: -PI / 2,
    solid: [5.5, -2.6, 1.3, 2.2],
    act: {
      label: "Put a record on",
      act: "go:juke",
      at: [4.2, -2.6],
      r: 2.6,
    },
    bits: [
      [0, 0, 0, 2.2, 0.9, 1.1, oak],
      ...Array.from({ length: 12 }, (_, i): Bit => [
        -0.9 + i * 0.16,
        0.12,
        0.44,
        0.11,
        0.62,
        0.3,
        [red, gold, mint, cream, 0x8f6bd8][(i * 3) % 5],
      ]),
      [0, 0.9, 0, 1.5, 0.24, 1, honey],
      [-0.2, 1.14, 0, 0.8, 0.05, 0.8, ink],
      [-0.2, 1.19, 0, 0.26, 0.02, 0.26, red, 0.4],
      [0.46, 1.14, -0.1, 0.08, 0.14, 0.6, steel],
      [0.5, 1.14, 0.34, 0.14, 0.1, 0.14, gold, 0.5],
    ],
  },
  {
    id: "tank",
    name: "Fish tank",
    price: 320,
    line: "Two bluegill and a very small castle. It’s red.",
    at: [-5.6, 0, 2],
    turn: PI / 2,
    solid: [-5.6, 2, 1.3, 2.6],
    act: {
      label: "Feed the fish",
      act: "say:They come right up to the glass. One of them is definitely the boss.",
      at: [-4.3, 2],
      r: 2.4,
    },
    bits: [
      [0, 0, 0, 2.6, 0.94, 1.1, oak],
      [0, 0.94, 0, 2.6, 0.1, 1.2, ink],
      [0, 1.04, 0, 2.4, 0.16, 1, pale],
      [0, 1.2, 0, 2.4, 1.06, 1, 0x4aa8d8, 0.55],
      [0, 2.26, 0, 2.6, 0.12, 1.2, ink],
      [-0.7, 1.2, 0.51, 0.5, 0.5, 0.04, red, 0.4],
      [-0.9, 1.7, 0.51, 0.12, 0.16, 0.04, red, 0.4],
      [-0.7, 1.7, 0.51, 0.12, 0.1, 0.04, red, 0.4],
      [-0.5, 1.7, 0.51, 0.12, 0.16, 0.04, red, 0.4],
      [0.1, 1.5, 0.52, 0.36, 0.2, 0.05, gold, 0.8],
      [0.34, 1.54, 0.52, 0.1, 0.12, 0.05, 0xff8a3a, 0.8],
      [0.7, 1.84, 0.52, 0.28, 0.16, 0.05, 0xff8a3a, 0.8],
      [0.52, 1.86, 0.52, 0.09, 0.1, 0.05, gold, 0.8],
      ...[0.9, 1, 1.08].map((x, i): Bit => [
        x,
        1.2,
        0.51,
        0.06,
        0.5 + i * 0.16,
        0.04,
        leaf,
        0.3,
      ]),
    ],
  },
  {
    id: "canoe",
    name: "Canoe on the ceiling",
    price: 360,
    line: "Security deposit sold separately.",
    at: [-2.6, 4.1, -1.6],
    turn: 0.3,
    bits: [
      [0, 0.1, 0, 0.9, 0.5, 3.4, 0x3f8a5c],
      [0, 0.14, 2, 0.6, 0.46, 0.7, 0x3f8a5c],
      [0, 0.14, -2, 0.6, 0.46, 0.7, 0x3f8a5c],
      [0, 0.2, 2.5, 0.26, 0.42, 0.4, 0x4f9e68],
      [0, 0.2, -2.5, 0.26, 0.42, 0.4, 0x4f9e68],
      [0, 0, 0, 0.3, 0.12, 3.8, 0x2f6a4c],
      [0, 0.34, 0, 0.94, 0.08, 3.5, pale],
      ...[-1.4, 1.4].map((z): Bit => [0, 0.6, z, 0.06, 0.7, 0.06, ink]),
    ],
  },
  {
    id: "scope",
    name: "Window telescope",
    price: 380,
    line: "For the moon. And the ducks.",
    at: [0.6, 0, 6.2],
    solid: [0.6, 6.2, 0.9, 0.9],
    act: {
      label: "Look out over the lake",
      act: "go:scope",
      at: [0.6, 5],
      r: 2.2,
    },
    bits: [
      ...[0, 2.1, 4.2].map((a): Bit => [
        sin(a) * 0.3,
        0,
        cos(a) * 0.3,
        0.1,
        1.4,
        0.1,
        oak,
      ]),
      [0, 1.36, 0, 0.3, 0.2, 0.3, ink],
      ...[0, 1, 2, 3, 4].map((i): Bit => [
        0,
        1.5 + i * 0.16,
        -0.6 + i * 0.32,
        0.26 + i * 0.03,
        0.28 + i * 0.03,
        0.36,
        i === 4 ? 0xbfe0ff : i % 2 ? gold : 0x39514a,
        i === 4 ? 0.4 : 0,
      ]),
    ],
  },
  {
    id: "disco",
    name: "Disco ball",
    price: 420,
    line: "The R.A. has already been by.",
    at: [0, 3.3, 0.6],
    bits: [
      [0, 1, 0, 0.06, 1.2, 0.06, ink],
      ...[0, 1, 2, 3, 4].flatMap((r): Bit[] => {
        const w = [0.5, 0.86, 1, 0.86, 0.5][r]
        return [0, 0.78].map((a, i): Bit => [
          0,
          r * 0.2,
          0,
          w,
          0.19,
          w,
          (r + i) % 2 ? 0xe8f0ff : 0xaab8e0,
          (r + i) % 2 ? 0.8 : 0.4,
          a,
        ])
      }),
      ...Array.from({ length: 26 }, (_, i): Bit => [
        sin(i * 2.4) * (1.6 + (i % 5) * 0.8),
        -3.27,
        cos(i * 2.4) * (1.6 + (i % 4)),
        0.26,
        0.02,
        0.26,
        [0xffe07a, 0xf58cb0, mint, 0xffffff][i % 4],
        1,
      ]),
    ],
  },
  {
    id: "arcade",
    name: "Arcade cabinet",
    price: 650,
    line: "One game. The kick is good.",
    at: [-5.5, 0, -4.8],
    turn: PI / 2,
    solid: [-5.5, -4.8, 1.5, 1.7],
    act: {
      label: "Kick a field goal",
      act: "go:roam:out-boot",
      at: [-4, -4.8],
      r: 2.4,
    },
    bits: [
      [0, 0, 0, 1.4, 1.5, 1.3, 0x6a2a8c],
      [0, 1.5, -0.2, 1.4, 1.7, 0.9, 0x6a2a8c],
      [0, 1.66, 0.27, 1.14, 0.9, 0.05, 0x2f8a5c, 0.8],
      [0, 1.96, 0.3, 0.06, 0.5, 0.02, gold, 1],
      [-0.2, 2.2, 0.3, 0.06, 0.3, 0.02, gold, 1],
      [0.2, 2.2, 0.3, 0.06, 0.3, 0.02, gold, 1],
      [0, 2.18, 0.3, 0.44, 0.06, 0.02, gold, 1],
      [0, 1.4, 0.5, 1.36, 0.14, 0.6, ink],
      [-0.34, 1.54, 0.5, 0.08, 0.24, 0.08, steel],
      [-0.34, 1.74, 0.5, 0.16, 0.14, 0.16, red, 0.5],
      [0.16, 1.54, 0.5, 0.16, 0.06, 0.16, gold, 0.8],
      [0.44, 1.54, 0.5, 0.16, 0.06, 0.16, mint, 0.8],
      [0, 2.76, 0.1, 1.44, 0.44, 0.7, red, 0.7],
      [0, 2.88, 0.46, 0.9, 0.18, 0.02, cream, 1],
      [0.72, 0.2, 0, 0.03, 2.4, 0.9, gold, 0.3],
      [-0.72, 0.2, 0, 0.03, 2.4, 0.9, gold, 0.3],
    ],
  },
  // --------------------------------------------------- for the pole outside
  {
    id: "flagred",
    name: "Red and white flag",
    price: 120,
    line: "Goes up outside your door. Safe choice.",
    flag: true,
    at: [0, 0, 0],
    bits: cloth(
      [
        "rrrrrrrrrrrr",
        "rrrrrrrrrrrr",
        "wwwwwwwwwwww",
        "wwwwwwwwwwww",
        "rrrrrrrrrrrr",
        "rrrrrrrrrrrr",
      ],
      { r: [red, 0.15], w: [cream, 0.15] },
    ),
  },
  {
    id: "flagcow",
    name: "Cow flag",
    price: 160,
    line: "It says moo, if you know how to read it.",
    flag: true,
    at: [0, 0, 0],
    bits: cloth(
      [
        "wwwkkwwwwwww",
        "wwkkkkwwwkkw",
        "wwwkkkwwwkkk",
        "wwwwwwwwwwkk",
        "kkwwwwkkwwww",
        "kkkwwkkkkwww",
        "kkwwwwkkwwww",
      ],
      { w: [cream, 0.15], k: [ink] },
    ),
  },
  {
    id: "flagbird",
    name: "Flamingo flag",
    price: 200,
    line: "The city bird, flying at last.",
    flag: true,
    at: [0, 0, 0],
    bits: cloth(
      [
        "mmmmmppmmmmm",
        "mmmmmpkmmmmm",
        "mmmmmpmmmmmm",
        "mmppppmmmmmm",
        "mmpppmmmmmmm",
        "mmmpmmmmmmmm",
        "mmmpmmmmmmmm",
      ],
      { m: [mint, 0.15], p: [0xfb829c, 0.4], k: [ink] },
    ),
  },
  {
    id: "flagcurd",
    name: "Curd flag",
    price: 240,
    line: "One gold curd on a field of more curd.",
    flag: true,
    at: [0, 0, 0],
    bits: cloth(
      [
        "rrrrrrrrrrrr",
        "rrrryyyyrrrr",
        "rrryylyyyrrr",
        "rrryyyyoyrrr",
        "rrryoyyyyrrr",
        "rrrryyyyrrrr",
        "rrrrrrrrrrrr",
      ],
      {
        r: [red, 0.15],
        y: [gold, 0.5],
        l: [0xfff0a8, 0.7],
        o: [0xe09a2a, 0.3],
      },
    ),
  },
]
export const decorOf = (id: string) => decor.find((d) => d.id === id)
// Up close, for the store: one string of lights, and no spots on the floor.
const close = new Map<string, Bit[]>()
export function shownOf(id: string): Bit[] {
  let bits = close.get(id)
  if (!bits) {
    const all = decorOf(id)?.bits ?? []
    bits =
      id === "lights"
        ? all
            .slice(3, 12)
            .map((b): Bit => [
              b[0] * 0.5,
              b[1],
              0,
              b[3] * 1.3,
              b[4] * 1.3,
              b[5] * 1.3,
              b[6],
              b[7],
            ])
        : all.filter((b) => b[1] > -1)
    close.set(id, bits)
  }
  return bits
}
// ------------------------------------------------------------ what's put out
const KEY = "madison-room"
export const MOVED = "madison-moved"
type Kept = { away: string[]; flag: string }
export const roomKept = (): Kept => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (v && typeof v === "object")
      return {
        away: Array.isArray(v.away) ? v.away : [],
        flag: typeof v.flag === "string" ? v.flag : "",
      }
  } catch {}
  return { away: [], flag: "" }
}
const keep = (k: Kept) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(k))
  } catch {}
  dispatchEvent(new Event(MOVED))
}
export const isOut = (d: Decor) =>
  owns("decor:" + d.id) &&
  (d.flag ? roomKept().flag === d.id : !roomKept().away.includes(d.id))
export function putOut(d: Decor, on: boolean) {
  const k = roomKept()
  if (d.flag) keep({ ...k, flag: on ? d.id : "" })
  else
    keep({
      ...k,
      away: on
        ? k.away.filter((v) => v !== d.id)
        : Array.from(new Set(k.away.concat(d.id))),
    })
}
// The flag that is up, on its pole, foot at nought.
export const POLE: [number, number] = [-2502.5, -370]
export function flown(): Bit[] | null {
  const d = decor.find((v) => v.flag && isOut(v))
  if (!d) return null
  return [
    [0, 0, 0, 0.7, 0.3, 0.7, 0x8a84a0],
    [0, 0.3, 0, 0.14, 7.4, 0.14, steel],
    [0, 7.7, 0, 0.3, 0.3, 0.3, gold, 0.5],
    ...d.bits.map((b): Bit => {
      const c = [...b] as unknown as Bit
      c[0] += 1.3
      c[1] += 6
      // A little wave in it.
      c[2] += sin((c[0] + c[1]) * 2.2) * 0.09
      return c
    }),
  ]
}
const spun = (d: Decor): Bit[] => {
  const a = d.turn ?? 0,
    co = cos(a),
    si = sin(a)
  return d.bits.map((b): Bit => {
    const c = [...b] as unknown as Bit
    // Boxes turn the other way round from the things they are part of.
    c[0] = d.at[0] + b[0] * co + b[2] * si
    c[1] = d.at[1] + b[1]
    c[2] = d.at[2] - b[0] * si + b[2] * co
    c[8] = (b[8] ?? 0) - a
    return c
  })
}
const lakeView: Picture["draw"] = (c) => {
  ;["#8fc4ec", "#b8def4", "#e8f0e4", "#3f6f9e", "#4a86c4"].forEach((k, i) => {
    c.fillStyle = k
    c.fillRect(0, [0, 12, 22, 28, 34][i], 96, 60)
  })
  c.fillStyle = "#3f6a5c"
  c.fillRect(0, 25, 96, 3)
  c.fillStyle = "#ffffff"
  c.fillRect(20, 31, 1, 6)
  c.fillRect(21, 33, 3, 4)
  c.fillRect(66, 29, 1, 5)
  c.fillRect(67, 31, 2, 3)
  c.fillStyle = "#5fae5c"
  c.fillRect(0, 50, 96, 10)
  c.fillStyle = "#2f7a4c"
  c.fillRect(78, 14, 18, 24)
  c.fillRect(84, 38, 4, 14)
  c.fillStyle = "#dff2fa"
  for (let i = 0; i < 12; i++)
    c.fillRect((i * 31) % 90, 37 + ((i * 5) % 11), 6, 1)
}
export const den = (): Room => {
  const out = decor.filter((d) => !d.flag && isOut(d))
  return fit({
    id: "den",
    name: "Your room, Kronshage",
    door: [-2497, -372.6],
    label: "Go up to your room",
    out: 0,
    words: out.length
      ? "Home. Nobody has touched anything."
      : "A bed, a desk and a view. The store has the rest.",
    w: W,
    l: L,
    h: H,
    wall: 0xb8a8c8,
    dado: 0x7a5a48,
    tiles: [0xb98a5e, 0xae8054],
    solids: [
      [-4.7, 5, 2.8, 4.6],
      [4.9, 5.4, 2.6, 1.8],
      [5.6, 0.4, 1.4, 2.2],
      ...out.flatMap((d) => (d.solid ? [d.solid] : [])),
    ],
    spots: [
      {
        at: [4.6, 0.4],
        r: 2.4,
        label: "Open the wardrobe",
        act: "go:wear",
      },
      {
        at: [4.6, 4],
        r: 2.6,
        label: "Order something for the room",
        act: "go:store:room",
      },
      ...out.flatMap((d) => (d.act ? [d.act] : [])),
    ],
    bits: [
      // The window at the far end, with a sill and curtains.
      [0, 1.7, L / 2 - 0.12, 5.4, 2.7, 0.16, cream],
      [0, 1.56, L / 2 - 0.3, 5.8, 0.16, 0.6, pale],
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 3.1, 1.2, L / 2 - 0.24, 0.8, 3.6, 0.2, red],
        [s * 3, 1.2, L / 2 - 0.18, 0.14, 3.6, 0.24, 0xa01a30],
      ]),
      [0, 4.7, L / 2 - 0.24, 7.4, 0.12, 0.12, oak],
      // A bed, made this once.
      [-4.7, 0, 5, 2.8, 0.7, 4.6, honey],
      [-4.7, 0.7, 5, 2.6, 0.4, 4.4, cream],
      [-4.7, 0.76, 4.1, 2.7, 0.42, 2.7, 0x2c4a8c],
      [-4.7, 0.78, 5.3, 2.72, 0.44, 0.5, 0x4a6ab0],
      [-4.7, 1.1, 6.5, 1.7, 0.3, 0.9, 0xffffff],
      [-4.7, 0, 7.2, 2.9, 1.8, 0.2, oak],
      // A desk and a chair, with a laptop open on it.
      [4.9, 1.4, 5.4, 2.8, 0.16, 1.8, pale],
      [3.7, 0, 5.4, 0.16, 1.4, 1.6, oak],
      [6.1, 0, 5.4, 0.16, 1.4, 1.6, oak],
      [4.7, 1.56, 5.3, 0.9, 0.06, 0.6, 0x4a4660],
      [4.7, 1.62, 5.62, 0.9, 0.62, 0.06, 0x4a4660],
      [4.7, 1.68, 5.57, 0.78, 0.48, 0.03, mint, 0.9],
      [4.7, 0.8, 3.8, 0.9, 0.12, 0.9, oak],
      [4.7, 0.92, 3.4, 0.9, 1, 0.12, oak],
      [4.7, 0, 3.8, 0.7, 0.8, 0.7, ink],
      // The wardrobe.
      [5.7, 0, 0.4, 1.3, 3.5, 2.2, oak],
      [5.02, 0.2, -0.12, 0.08, 3.1, 0.98, honey],
      [5.02, 0.2, 0.92, 0.08, 3.1, 0.98, honey],
      [4.96, 1.6, 0.26, 0.06, 0.4, 0.08, gold, 0.4],
      [4.96, 1.6, 0.54, 0.06, 0.4, 0.08, gold, 0.4],
      [0, H - 0.3, 0.6, 1.4, 0.2, 1.4, lamp, 1],
      ...out.flatMap(spun),
    ],
    pictures: [
      {
        wide: 5,
        high: 2.4,
        at: [0, 3.06, L / 2 - 0.22],
        yaw: PI,
        w: 96,
        h: 60,
        draw: lakeView,
      },
    ],
  })
}
