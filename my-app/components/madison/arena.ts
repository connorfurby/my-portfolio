import type { Bit } from "./engine"
import { fit, sheet } from "./interiors"
import { bigW, hoop, inlay, ring } from "./museums"
import type { Picture, Room } from "./rooms"

// The Kohl Center from the inside: one round bowl, and two balconies hung out over
// it so nobody is far from the floor. The students have the whole south end, from
// the baseline to the roof. A concourse runs right round behind the seats, and the
// aisles go up to the rail.
const { PI, sin, cos, abs, floor, atan2, hypot } = Math
const ink = 0x1a1433,
  iron = 0x4a4660,
  red = 0xc5203a,
  white = 0xfff6ec
const dice = (n: number) => {
  const v = sin(n * 127.1 + 11.7) * 43758.5453
  return v - floor(v)
}
const many = (n: number, make: (i: number) => Bit[]) =>
  Array.from({ length: n }, (_, i) => make(i)).flat()
const W = 76,
  L = 102,
  H = 33,
  // The middle of the floor, and how far the front row is from it.
  MID = 3,
  AX = 14.6,
  AZ = 26.4,
  P = 2.7,
  // How many pieces there are to a row, and how many rows to each deck.
  N = 88,
  LOW = 13,
  STEP = 1.05
// A spot in the bowl: a is the way round, from the east, and t how far back.
const spot = (a: number, t: number): [number, number] => {
  const f = (v: number) => (v < 0 ? -1 : 1) * abs(v) ** (2 / P)
  return [f(cos(a)) * (AX + t), MID + f(sin(a)) * (AZ + t)]
}
// And the other way: how far back somebody is, and round.
const depth = (x: number, z: number) => {
  let lo = -14,
    hi = 40
  for (let i = 0; i < 18; i++) {
    const t = (lo + hi) / 2
    if (abs(x / (AX + t)) ** P + abs((z - MID) / (AZ + t)) ** P > 1) lo = t
    else hi = t
  }
  return (lo + hi) / 2
}
const round = (x: number, z: number, t: number) => {
  const f = (v: number) => (v < 0 ? -1 : 1) * abs(v) ** (P / 2)
  return atan2(f((z - MID) / (AZ + t)), f(x / (AX + t)))
}
// Pieces are numbered from the east. Every eleventh is an aisle, the students are
// at the south end, and the way in from the street comes through at the north.
const aisle = (i: number) => i % 11 === 5,
  south = (i: number) => abs(i + 0.5 - N / 4) < 11.5,
  gate = (i: number) => abs(i + 0.5 - (N * 3) / 4) < 1.6
type Deck = {
  rows: number
  // How far back the first row is, how high, and how steep.
  from: number
  low: number
  rise: number
  // What is under it: down to the floor, or hung out over nothing.
  hung: boolean
}
const decks: Deck[] = [
  { rows: LOW, from: 0, low: 0.5, rise: 0.5, hung: false },
  { rows: 9, from: 8.6, low: 10.4, rise: 0.78, hung: true },
  { rows: 8, from: 11.4, low: 18.8, rise: 0.86, hung: true },
]
const shirts = [
    0xc5203a, 0xd8303f, 0xb01c34, 0xfff1e2, 0xc5203a, 0x7d1730, 0xe8e0e8,
  ],
  skins = [0xffcfa8, 0xd79a70, 0x9a6244, 0x6b4030, 0xf2bd94],
  hair = [0x3a2420, 0x1f1a2a, 0xb87a3c, red]
const bowl = (): Bit[] => {
  const out: Bit[] = []
  decks.forEach((d, k) => {
    for (let r = 0; r < d.rows; r++) {
      const t = d.from + (r + 0.5) * STEP,
        y = d.low + r * d.rise
      for (let i = 0; i < N; i++) {
        if (!k && gate(i)) continue
        const a = (i / N) * PI * 2,
          b = ((i + 1) / N) * PI * 2,
          [x0, z0] = spot(a, t),
          [x1, z1] = spot(b, t),
          x = (x0 + x1) / 2,
          z = (z0 + z1) / 2,
          long = hypot(x1 - x0, z1 - z0),
          yaw = atan2(-(x1 - x0), z1 - z0),
          // Away from the floor.
          ox = cos(yaw),
          oz = sin(yaw),
          out_ = ox * x + oz * (z - MID) > 0 ? 1 : -1,
          step = aisle(i),
          tone = step ? 0x6a6480 : r % 2 ? 0x4a4458 : 0x524c60
        out.push([
          x,
          d.hung ? y - 0.9 : 0,
          z,
          STEP + 0.03,
          d.hung ? 0.9 : y,
          long + 0.12,
          tone,
          0,
          yaw,
        ])
        if (step) continue
        out.push([
          x + ox * out_ * 0.34,
          y,
          z + oz * out_ * 0.34,
          0.24,
          0.62,
          long - 0.1,
          0xb8202e,
          0,
          yaw,
        ])
        const n = i * 7 + r * 131 + k * 977,
          loud = south(i),
          two = long > 2.1 ? 2 : 1
        for (let q = 0; q < two; q++) {
          if (dice(n + q * 3.7) > (loud ? 0.97 : 0.8)) continue
          const along =
              two > 1 ? (q - 0.5) * long * 0.5 : (dice(n + 9) - 0.5) * 0.7,
            u = x - oz * along - ox * out_ * 0.1,
            v = z + ox * along - oz * out_ * 0.1,
            up = loud || dice(n + q + 0.5) > 0.82 ? 0.5 : 0,
            // The students come dressed as a block: a red one, then a white one.
            shirt = loud
              ? floor(i / 2) % 2
                ? white
                : red
              : shirts[floor(dice(n + q) * 7)]
          out.push(
            [u, y, v, 0.6, 0.9 + up, 0.6, shirt, 0, yaw],
            [
              u,
              y + 0.9 + up,
              v,
              0.5,
              0.62,
              0.5,
              skins[floor(dice(n + q + 3) * 5)],
              0,
              yaw,
            ],
          )
          if (k < 2)
            out.push([
              u,
              y + 1.42 + up,
              v,
              0.54,
              0.18,
              0.54,
              hair[floor(dice(n + q + 5) * 4)],
              0,
              yaw,
            ])
        }
      }
    }
  })
  // All the way round: the wall behind the lower bowl with the suites lit up in it,
  // the ribbon of lights on the first lip, and a plain one on the second.
  const hoop_ = (
    t: number,
    y: number,
    wide: number,
    high: number,
    ink_: number | ((i: number) => number),
    glow = 0,
    skip: (i: number) => boolean = () => false,
  ) => {
    for (let i = 0; i < N; i++) {
      if (skip(i)) continue
      const [x0, z0] = spot((i / N) * PI * 2, t),
        [x1, z1] = spot(((i + 1) / N) * PI * 2, t)
      out.push([
        (x0 + x1) / 2,
        y,
        (z0 + z1) / 2,
        wide,
        high,
        hypot(x1 - x0, z1 - z0) + 0.12,
        typeof ink_ === "number" ? ink_ : ink_(i),
        glow,
        atan2(-(x1 - x0), z1 - z0),
      ])
    }
  }
  const rail = LOW * STEP
  hoop_(rail + 0.7, 0, 1.4, 6.9, 0x4a4458, 0, gate)
  hoop_(rail + 1.7, 0, 0.6, 7, 0x6a4a52, 0, gate)
  hoop_(rail + 1.7, 3.6, 0.7, 3.4, 0x5a3f4a, 0, (i) => !gate(i))
  hoop_(rail + 1.8, 7, 0.4, 2.6, (i) => (i % 3 ? 0xffd9a0 : 0x3a3048), 0.7)
  hoop_(8.4, 9.3, 0.5, 0.5, 0x3a3448)
  hoop_(8.3, 9.7, 0.24, 1.2, (i) => (i % 8 < 5 ? 0xff3a4c : 0xfff0f0), 1)
  hoop_(11.2, 17.7, 0.4, 1.4, 0x5a5270)
  hoop_(11.1, 18.9, 0.12, 0.5, 0xb8bccc)
  hoop_(8.3, 10.9, 0.12, 0.4, 0xb8bccc)
  // Lamps down the concourse, and a red band along its wall with a W on every other
  // piece of it.
  hoop_(rail + 2.06, 0.1, 0.1, 2.4, 0x8a2236, 0.35, gate)
  hoop_(rail + 2.1, 2.5, 0.1, 0.16, 0xfff0dc, 0.8, gate)
  hoop_(rail + 2.1, 3.4, 0.1, 1.5, 0xfff0dc, 0.5, (i) => gate(i) || i % 6 > 1)
  hoop_(rail + 4.6, 6.4, 1.1, 0.16, 0xffe9c4, 1, (i) => i % 3 > 0)
  hoop_(rail + 4.6, 6.56, 5, 0.3, 0x5a5068)
  // The two balconies are held up from behind.
  hoop_(18.4, 0, 0.8, 24, 0x453e54, 0, (i) => i % 4 > 0)
  hoop_(rail + 1.4, 6.9, 0.1, 1, 0xb8bccc, 0, gate)
  return out
}
let seats: Bit[] | null = null
const RAIL = LOW * STEP
const board = (yaw: number): Picture => ({
  wide: 8.4,
  high: 4.7,
  at: [sin(yaw) * 5.06, 17.6, MID + cos(yaw) * 5.06],
  yaw,
  w: 136,
  h: 76,
  live: true,
  draw(c, t) {
    // Between plays it shows somebody in the crowd, or tells everybody to get up.
    const page = floor(t / 6 + yaw) % 3
    c.fillStyle = "#0c0a1e"
    c.fillRect(0, 0, 136, 76)
    c.fillStyle = "#c5203a"
    c.fillRect(0, 0, 136, 3)
    c.fillRect(0, 73, 136, 3)
    c.textBaseline = "top"
    const say = (
      s: string,
      x: number,
      y: number,
      size: number,
      tone: string,
    ) => {
      c.fillStyle = tone
      c.font = `bold ${size}px monospace`
      c.fillText(s, x, y)
    }
    if (page === 1) {
      const on = floor(t * 3) % 2
      c.fillStyle = on ? "#c5203a" : "#fff4e0"
      c.fillRect(6, 9, 124, 58)
      say("GET LOUD", 22, 27, 19, on ? "#fff4e0" : "#c5203a")
      return
    }
    if (page === 2) {
      for (let i = 0; i < 9; i++) {
        const up = abs(sin(t * 5 + i * 1.3)) * 9
        c.fillStyle = i % 2 ? "#c5203a" : "#fff4e0"
        c.fillRect(8 + i * 14, 44 - up, 10, 26 + up)
        c.fillStyle = ["#ffcfa8", "#9a6244", "#d79a70"][i % 3]
        c.fillRect(9 + i * 14, 35 - up, 8, 9)
      }
      return
    }
    say("BADGERS", 8, 8, 14, "#ff5a68")
    say("VISITORS", 78, 11, 10, "#c8c0e0")
    say("68", 18, 28, 26, "#ffd04a")
    say("67", 84, 28, 26, "#ffd04a")
    say("2ND HALF  0:00", 28, 60, 10, "#7addd6")
    c.fillStyle = "#4a3a6a"
    c.fillRect(67, 8, 1, 44)
  },
})
const banner = (
  x: number,
  y: number,
  z: number,
  yaw: number,
  a: string,
  b: string,
  d: string,
  dark: boolean,
): Picture => ({
  wide: 4.2,
  high: 5.4,
  at: [x, y, z],
  yaw,
  w: 70,
  h: 90,
  draw: sheet(
    70,
    90,
    dark ? "#c5203a" : "#fff6ec",
    [
      [a, 35 - a.length * 3.3, 14, 11, dark ? "#fff6ec" : "#c5203a"],
      [b, 35 - b.length * 3.3, 36, 11, dark ? "#fff6ec" : "#241c3a"],
      [d, 35 - d.length * 3.9, 58, 13, dark ? "#ffd04a" : "#c5203a"],
    ],
    (c) => {
      c.fillStyle = dark ? "#fff6ec" : "#c5203a"
      c.fillRect(3, 3, 64, 2)
      c.fillRect(3, 85, 64, 2)
    },
  ),
})
// Something hot, in a hatch in the outer wall.
const stand = (x: number, z: number, s: number, tone: number): Bit[] => [
  [x, 0, z, 1.6, 1.2, 8, tone],
  [x, 1.2, z, 1.8, 0.14, 8.2, 0xe8dcc8],
  [x + s * 1, 0, z, 0.6, 4.4, 8, 0x3a3048],
  [x + s * 0.6, 3.1, z, 0.2, 0.9, 7.4, 0xffd890, 1],
  [x - s * 0.2, 4.2, z, 2.6, 0.24, 8.4, tone],
  ...many(4, (i): Bit[] => [
    [
      x + s * 0.2,
      1.34,
      z - 3 + i * 1.9,
      0.6,
      0.5,
      0.6,
      [0xffc46a, red, 0xf4e8d0, 0x7a4a30][i],
    ],
  ]),
]
export const kohl = (): Room => {
  const room = fit({
    id: "kohl",
    name: "The Kohl Center",
    door: [-1030, 515.6],
    label: "Go into the Kohl Center",
    out: PI,
    words: "Seventeen thousand seats, and none of them far from the floor.",
    w: W,
    l: L,
    h: H,
    wall: 0x4a3a50,
    dado: 0x7d1730,
    tiles: [0x5a5468, 0x544e62],
    tile: 4,
    dark: true,
    solids: [],
    spots: [
      { at: [0, 14], r: 5, label: "Play a game", act: "play:kohl" },
      {
        at: [0, MID],
        r: 3.4,
        label: "Stand on the W",
        act: "say:Seventeen thousand seats, and tonight they’re all looking at your shoes.",
      },
      {
        at: [7.5, -L / 2 + 3],
        r: 3.6,
        label: "Look at the glass",
        act: "say:It’s called the Mendota Wall. Dale Chihuly’s crew blew every piece by hand, and it’s supposed to look like the lake in a wind.",
      },
      {
        at: [spot(PI / 2, RAIL + 0.4)[0], spot(PI / 2, RAIL + 0.4)[1]],
        r: 4,
        label: "Start a cheer",
        act: "say:You start it. By the third row it isn’t yours any more.",
      },
    ],
    folk: [
      {
        at: [-9.6, 9],
        face: 1,
        seed: 14,
        name: "A manager",
        say: [
          "Shoot all you want. Just don’t run across the W in wet boots.",
          "Hockey nights we take the whole floor up. There’s ice under there.",
        ],
      },
      { at: [6, 20], face: 3.6, seed: 29 },
      { at: [3.4, 21.4], face: 4, seed: 66, wave: true },
      {
        at: [-34, -20],
        face: 1.6,
        seed: 41,
        name: "Somebody with nachos",
        say: [
          "I’ve walked all the way round twice. I’m not lost. I’m comparing.",
          "The aisles go right up to the rail. Best view that isn’t on the floor.",
        ],
      },
      { at: [34, 6], face: 4.6, seed: 52 },
      { at: [-10, -46], face: 0.4, seed: 83 },
    ],
    bits: [
      // Maple, in long boards, inside a red border.
      [0, 0, 3, 24.6, 0.03, 45.4, 0xa81c34],
      ...many(22, (i) => [
        [
          -10.5 + i,
          0.02,
          3,
          1,
          0.035,
          41.6,
          [0xe0b078, 0xd8a66c, 0xe6b980][(i * 7) % 3],
        ],
      ]),
      // Lines: midcourt, lanes, arcs.
      [0, 0.06, 3, 22, 0.03, 0.12, white],
      ...ring(0, 3, 3.9, white),
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 11, 0.06, 3, 0.12, 0.03, 41.6, white],
        [0, 0.06, 3 + s * 20.8, 22, 0.03, 0.12, white],
        [0, 0.055, 3 + s * 17.1, 7, 0.03, 7.4, 0xb8263c],
        [0, 0.065, 3 + s * 13.4, 7, 0.03, 0.12, white],
        ...ring(0, 3 + s * 13.4, 2.6, white),
        ...ring(
          0,
          3 + s * 18.6,
          9.6,
          white,
          s > 0 ? PI * 1.08 : PI * 0.08,
          s > 0 ? PI * 1.92 : PI * 0.92,
          30,
        ),
      ]),
      [0, 0.065, 3, 7.4, 0.03, 0.2, 0xe0b078],
      ...inlay(bigW, 0, 0.09, 3, 0.52, { W: red }),
      ...hoop(25.4, 1),
      ...hoop(-19.4, -1),
      // Benches and the scorer's table.
      [-11.6, 0, 3, 0.9, 1.4, 9, red],
      [-11.1, 0.4, 3, 0.1, 0.7, 8.6, 0xffe6ea, 0.7],
      ...many(8, (i) => [
        [-11.6, 0, -8.5 + i * 0.9 - (i > 3 ? -15.6 : 0), 0.8, 0.8, 0.7, ink],
      ]),
      ...(seats ??= bowl()),
      // The way in: walls either side, and the stand carried over the top.
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 3.1, 0, MID - AZ - RAIL / 2 - 0.4, 0.5, 6.6, RAIL + 1.6, 0x5a3f4a],
        [
          s * 2.8,
          2.4,
          MID - AZ - RAIL / 2 - 0.4,
          0.1,
          0.3,
          RAIL + 1.6,
          0xff5a68,
          1,
        ],
      ]),
      [0, 6.6, MID - AZ - RAIL / 2 - 0.4, 6.7, 0.4, RAIL + 1.6, 0x4a4458],
      // Out on the concourse.
      ...stand(-36.4, -22, -1, 0x7d1730),
      ...stand(-36.4, 14, -1, 0x2f4a7a),
      ...stand(36.4, -8, 1, 0x7d1730),
      ...stand(36.4, 26, 1, 0x3f6a4a),
      // The Mendota Wall: hundreds of twists of glass above the doors.
      ...many(120, (i): Bit[] => {
        const x = -17 + (i % 30) * 1.18 + dice(i) * 0.7,
          y = 5 + dice(i + 40) * 5.4 + sin(x * 0.4) * 1.1,
          tone = [0x3fa0e8, 0x2f6fd0, 0x7fd8f0, 0xffb84a, 0xf4e6b0, 0x3fc0b0][
            floor(dice(i + 7) * 6)
          ]
        return [
          [
            x,
            y,
            -L / 2 + 0.7 + dice(i + 3) * 0.6,
            0.24 + dice(i + 5) * 0.5,
            0.5 + dice(i + 9) * 1.5,
            0.3,
            tone,
            0.55,
            dice(i + 11) * 1.4 - 0.7,
          ],
        ]
      }),
      // The big board, hung on cables, with a lit ring round the bottom.
      ...[-1, 1].flatMap((a) =>
        [-1, 1].map((b): Bit => [
          a * 3.4,
          20,
          MID + b * 3.4,
          0.14,
          13,
          0.14,
          iron,
        ]),
      ),
      [0, 15, MID, 10, 5.2, 10, ink],
      [0, 14.3, MID, 10.6, 0.7, 10.6, red, 0.7],
      [0, 20.2, MID, 10.4, 0.5, 10.4, red, 0.4],
      ...many(24, (i): Bit[] => {
        const a = (i / 24) * PI * 2
        return [
          [
            cos(a) * 6.6,
            21.6,
            MID + sin(a) * 6.6,
            0.4,
            1.3,
            1.76,
            i % 2 ? 0xfff0f0 : 0xff3a4c,
            1,
            a,
          ],
        ]
      }),
      // Trusses, catwalks and rows of white light, all pointed at the floor.
      ...many(11, (i): Bit[] => [
        [0, 30.4, -45 + i * 9.4, W, 0.6, 0.6, iron],
        [0, 31.6, -45 + i * 9.4, W, 0.3, 0.3, iron],
        ...many(7, (k): Bit[] => [
          [-24 + k * 8, 29.9, -45 + i * 9.4, 2.4, 0.4, 0.9, 0xf4f8ff, 1],
        ]),
      ]),
      ...[-13, 13].map((x): Bit => [x, 29.8, 0, 1.4, 0.2, L - 8, 0x3a3448]),
    ],
    pictures: [
      ...[0, PI / 2, PI, -PI / 2].map(board),
      banner(-12, 25, -31, 0, "NCAA", "CHAMPS", "1941", true),
      banner(-6, 25, -31, 0, "FINAL", "FOUR", "1941", false),
      banner(0, 25, -31, 0, "FINAL", "FOUR", "2000", false),
      banner(6, 25, -31, 0, "FINAL", "FOUR", "2014", false),
      banner(12, 25, -31, 0, "FINAL", "FOUR", "2015", false),
      banner(-9, 25, 37, PI, "HOCKEY", "CHAMPS", "2006", true),
      banner(-3, 25, 37, PI, "HOCKEY", "CHAMPS", "1990", true),
      banner(3, 25, 37, PI, "HOCKEY", "CHAMPS", "1983", true),
      banner(9, 25, 37, PI, "WOMEN", "HOCKEY", "CHAMPS", false),
    ],
  })
  const blocks = [
    [0, 27.6, 2, 3.4],
    [0, -21.6, 2, 3.4],
    [-11.9, MID, 1.6, 17],
  ]
  return {
    ...room,
    // Up the aisles as far as the rail, and all the way round behind.
    floor(x, z) {
      if (abs(x) > W / 2 - 2.8 || abs(z) > L / 2 - 0.7) return null
      const t = depth(x, z)
      if (t < -0.3)
        return blocks.some(
          ([a, b, c, d]) =>
            abs(x - a) < c / 2 + 0.1 && abs(z - b) < d / 2 + 0.1,
        )
          ? null
          : 0
      if (abs(x) < 2.6 && z < MID) return 0
      if (t < 0) return 0
      if (t < RAIL) {
        const k = (round(x, z, t) / (PI * 2)) * N,
          i = floor((k + N) % N)
        return aisle(i) ? decks[0].low + floor(t / STEP) * decks[0].rise : null
      }
      if (t < RAIL + 1.25) return abs(x) < 3.4 && z < MID ? null : 6.9
      return t > RAIL + 2.3 ? 0 : null
    },
  }
}
