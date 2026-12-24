import type { Bit } from "./engine"
import { fit, plant } from "./interiors"
import type { Picture, Room } from "./rooms"
import {
  bitsOf,
  countOf,
  inSet,
  kept,
  rares,
  shelves,
  silhouette,
  treasures,
  type SetId,
} from "./treasures"
import { dressed, mine } from "./wardrobe"

// The gallery: one real museum, one made-up room in it. Six cases, one to a set,
// with a dark shape standing in for anything still missing.
const { PI, sin, floor, abs } = Math
const ink = 0x1a1433,
  steel = 0xb8bccc,
  gold = 0xe0aa4a,
  lamp = 0xffe2a0,
  oak = 0x7a4a30
const W = 28,
  L = 38,
  H = 7.6
export const CASE = { wide: 8.8, deep: 1.9, top: 1.16, step: 1.04 }
// Where each case stands, and where the guide waits beside it.
export const cases: { set: SetId; x: number; z: number }[] = shelves.map(
  (s, i) => ({
    set: s.id,
    x: i % 2 ? -7.2 : 7.2,
    z: -7.4 + floor(i / 2) * 8.4,
  }),
)
export const placeOf = (id: string): [number, number, number] => {
  const t = treasures.find((v) => v.id === id)!,
    c = cases.find((v) => v.set === t.set)!,
    i = inSet(t.set).indexOf(t)
  // Read left to right by somebody who has just come in.
  return [c.x + (3.5 - i) * CASE.step, CASE.top, c.z]
}
export const SIZE = 0.82
export const standIn = (id: string, got: boolean) =>
  got ? bitsOf(id) : silhouette(bitsOf(id), 0x574a86)
const hex = (s: string) => parseInt(s.slice(1), 16)
// A picture over each case: what it is, and how much of it there is.
const label =
  (name: string, n: number, all: number, tone: string, deep: string) =>
  (c: CanvasRenderingContext2D) => {
    c.fillStyle = deep
    c.fillRect(0, 0, 150, 26)
    c.fillStyle = tone
    c.fillRect(0, 0, 150, 2)
    c.fillRect(0, 24, 150, 2)
    c.font = "bold 12px monospace"
    c.textBaseline = "top"
    c.fillStyle = "#fff4e0"
    c.fillText(name.toUpperCase(), 7, 8)
    for (let i = 0; i < all; i++) {
      c.fillStyle = i < n ? tone : "#00000066"
      c.fillRect(150 - 7 - (all - i) * 3, 9, 2, 8)
    }
  }
// Six views for the walls, one to a set, four colors each.
type Paint = (c: CanvasRenderingContext2D) => void
const bands =
  (inks: string[], cut: number[], more: Paint): Paint =>
  (c) => {
    inks.forEach((k, i) => {
      c.fillStyle = k
      c.fillRect(0, cut[i] ?? 0, 72, 48)
    })
    more(c)
  }
const box = (
  c: CanvasRenderingContext2D,
  k: string,
  list: [number, number, number, number][],
) => {
  c.fillStyle = k
  list.forEach((r) => c.fillRect(...r))
}
const views: Record<SetId, Paint> = {
  lake: bands(
    ["#8fd0e8", "#cfeef4", "#2f6f9e", "#255a86"],
    [0, 14, 22, 34],
    (c) => {
      box(c, "#3f7a4c", [
        [0, 19, 26, 4],
        [50, 18, 22, 5],
      ])
      box(c, "#fff6ec", [
        [33, 9, 2, 17],
        [35, 11, 3, 13],
        [38, 14, 3, 10],
        [41, 18, 3, 6],
      ])
      box(c, "#8a4a30", [[28, 26, 16, 3]])
      for (let i = 0; i < 14; i++)
        box(c, "#7fc0dc", [[(i * 23) % 68, 28 + ((i * 7) % 18), 5, 1]])
    },
  ),
  game: bands(
    ["#4a3a78", "#8a4a7a", "#7a1a30", "#3f8a4c"],
    [0, 8, 14, 32],
    (c) => {
      for (let i = 0; i < 200; i++)
        box(c, ["#ff8a9a", "#fff4e0", "#c5203a", "#5a1626"][(i * 7) % 4], [
          [(i * 13) % 72, 15 + ((i * 5) % 16), 1, 1],
        ])
      box(c, "#fff6ec", [
        [0, 38, 72, 1],
        [0, 44, 72, 1],
        [35, 32, 1, 16],
      ])
      box(c, "#ffd04a", [
        [28, 10, 1, 12],
        [43, 10, 1, 12],
        [28, 22, 16, 1],
        [35, 23, 1, 11],
      ])
    },
  ),
  lore: bands(
    ["#ffcf8a", "#f0a07e", "#4a8a4c", "#3a7340"],
    [0, 12, 26, 38],
    (c) => {
      box(c, "#d8b894", [[16, 13, 40, 14]])
      box(c, "#fff0dc", [
        [28, 9, 16, 18],
        [26, 8, 20, 2],
      ])
      box(c, "#8a6a58", [
        [30, 13, 1, 13],
        [34, 13, 1, 13],
        [37, 13, 1, 13],
        [41, 13, 1, 13],
      ])
      box(c, "#5a4a70", [
        [19, 17, 3, 4],
        [24, 17, 2, 4],
        [47, 17, 3, 4],
        [52, 17, 2, 4],
      ])
      box(c, "#e8d4b4", [
        [33, 27, 6, 12],
        [31, 38, 10, 10],
      ])
      for (let i = 0; i < 9; i++)
        box(c, "#fb829c", [
          [((i * 29) % 26) + (i % 2 ? 44 : 2), 30 + ((i * 5) % 14), 2, 2],
        ])
    },
  ),
  state: bands(
    ["#2a2458", "#4a3a80", "#8a5a94", "#5a4a70"],
    [0, 12, 24, 36],
    (c) => {
      box(c, "#fff0dc", [
        [33, 10, 6, 4],
        [30, 14, 12, 4],
        [28, 18, 16, 8],
        [35, 5, 2, 5],
      ])
      box(c, "#ffd04a", [[35, 3, 2, 3]])
      for (let i = 0; i < 6; i++) {
        box(c, ["#7a3a44", "#3f5f6c", "#8a5a3a"][i % 3], [
          [i * 5, 12 + i * 3, 5, 36],
          [67 - i * 5, 12 + i * 3, 5, 36],
        ])
        box(c, "#ffe2a0", [
          [i * 5 + 1, 18 + i * 3, 2, 3],
          [68 - i * 5, 20 + i * 3, 2, 3],
          [i * 5 + 1, 27 + i * 2, 2, 3],
        ])
      }
      box(c, "#e04a5a", [[3, 14, 3, 22]])
      box(c, "#fff4e0", [[4, 16, 1, 18]])
    },
  ),
  wild: bands(
    ["#b8e0a0", "#7ab86a", "#3f7a4c", "#2c5a3c"],
    [0, 14, 28, 40],
    (c) => {
      for (const x of [4, 17, 30, 52, 64]) {
        box(c, "#5a3a2a", [[x, 6, 3, 38]])
        box(c, "#4f9e58", [
          [x - 6, 0, 15, 9],
          [x - 4, 8, 11, 4],
        ])
      }
      box(c, "#e0742a", [
        [38, 33, 9, 5],
        [46, 30, 5, 5],
        [34, 32, 5, 3],
        [39, 38, 1, 3],
        [45, 38, 1, 3],
      ])
      box(c, "#fff6ec", [
        [33, 32, 2, 3],
        [50, 33, 2, 2],
      ])
    },
  ),
  rocks: bands(
    ["#e8c49a", "#c98a62", "#9a5a44", "#6a3f3a"],
    [0, 13, 24, 36],
    (c) => {
      for (let i = 0; i < 7; i++)
        box(c, i % 2 ? "#b87a58" : "#d8a878", [
          [0, 6 + i * 6, 72, 1],
          [(i * 17) % 50, 8 + i * 6, 18, 1],
        ])
      box(c, "#f6e6c4", [
        [22, 27, 10, 6],
        [32, 25, 14, 3],
        [45, 27, 3, 8],
        [36, 28, 2, 9],
        [28, 32, 2, 7],
        [15, 29, 8, 3],
        [12, 26, 4, 4],
      ])
      box(c, "#4a3f45", [[24, 28, 2, 2]])
    },
  ),
}
const vitrine = (x: number, z: number, tone: number, got: boolean[]): Bit[] => {
  const { wide: w, deep: d, top } = CASE
  return [
    [x, 0, z, w - 0.3, 0.24, d - 0.3, ink],
    [x, 0.24, z, w, 0.8, d, 0x3a2f5c],
    [x, 0.9, z, w + 0.06, 0.06, d + 0.06, tone, 0.35],
    [x, 1.04, z, w + 0.1, 0.1, d + 0.1, 0x241c40],
    [x, 1.12, z, w - 0.1, 0.04, d - 0.1, tone, 0.12],
    ...[-1, 1].flatMap((a) =>
      [-1, 1].map((b): Bit => [
        x + (a * (w - 0.08)) / 2,
        1.14,
        z + (b * (d - 0.08)) / 2,
        0.08,
        1.62,
        0.08,
        steel,
      ]),
    ),
    [x, 2.76, z, w + 0.1, 0.18, d + 0.1, 0x241c40],
    [x, 2.72, z, w * 0.94, 0.05, 0.3, lamp, 1],
    // One small brass plate to a place, and a light when it is filled.
    ...got.flatMap((g, i): Bit[] => [
      [
        x + (3.5 - i) * CASE.step,
        0.5,
        z - d / 2 - 0.03,
        0.6,
        0.24,
        0.05,
        g ? gold : 0x574a86,
        g ? 0.35 : 0,
      ],
    ]),
    // What holds the sign up.
    ...[-1, 1].map((s): Bit => [x + s * 2.2, 2.94, z, 0.08, 0.5, 0.08, steel]),
    [x, 3.4, z, 6.1, 1.14, 0.14, ink],
  ]
}
// What stands at the back: a sheet over something, until there are forty-eight.
const underSheet = (x: number, z: number): Bit[] => [
  [x, 1.3, z, 1.5, 0.9, 1.1, 0xe8e2f2],
  [x, 2.2, z, 1.2, 0.9, 0.96, 0xf4f0fa],
  [x, 3.1, z, 0.9, 0.7, 0.84, 0xe8e2f2],
  [x, 3.8, z, 0.66, 0.3, 0.62, 0xf4f0fa],
  ...[-0.6, -0.2, 0.2, 0.6].map((u, i): Bit => [
    x + u,
    1.18,
    z - 0.56,
    0.26,
    1 + (i % 2) * 0.5,
    0.08,
    0xd4cce4,
  ]),
]
const inGold = (x: number, z: number): Bit[] =>
  dressed(mine()).flatMap((l) =>
    l.bits.map((b): Bit => {
      const c = [...b] as unknown as Bit,
        light =
          (((b[6] >> 16) & 255) + ((b[6] >> 8) & 255) + (b[6] & 255)) / 765
      // Turned to face whoever comes in.
      c[0] = x - b[0] * 1.15
      c[1] = 1.3 + b[1] * 1.15
      c[2] = z - b[2] * 1.15
      c[3] = b[3] * 1.15
      c[4] = b[4] * 1.15
      c[5] = b[5] * 1.15
      c[6] = light > 0.72 ? 0xffe9a0 : light > 0.32 ? 0xf0b83c : 0xa8741c
      c[7] = 0.3
      return c
    }),
  )
export const cabinet = (): Room => {
  const { got } = kept(),
    all = countOf(got),
    whole = all === treasures.length
  return fit({
    id: "cabinet",
    name: "Your collection, at the Chazen",
    door: [-1195, 84],
    label: "Go see your collection",
    out: -PI / 2,
    aside: 0,
    words: all
      ? `${all} of ${treasures.length} on show. The museum is real. This room is only real here.`
      : "Forty-eight empty places. The museum is real. This room is only real here.",
    w: W,
    l: L,
    h: H,
    wall: 0x4a3f78,
    dado: 0x2c2450,
    tiles: [0xb98a5e, 0xc29468],
    solids: [
      ...cases.map((c): [number, number, number, number] => [
        c.x,
        c.z,
        CASE.wide,
        CASE.deep,
      ]),
      [0, 15.4, 3.4, 3],
      [10, -14.6, 5, 1.6],
      [-10.4, -14.4, 3.6, 1.6],
      [12.8, 17.8, 1, 1],
      [-12.8, 17.8, 1, 1],
    ],
    spots: [
      {
        at: [10, -13],
        r: 3.2,
        label: "See what the museum shop has",
        act: "go:store",
      },
      {
        at: [0, 13],
        r: 3.2,
        label: whole ? "Look at the statue" : "Look under the sheet",
        act: "sheet",
      },
      {
        at: [-10.4, -13],
        r: 3,
        label: "Open the catalog",
        act: "go:museum",
      },
    ],
    bits: [
      // A runner up the middle, and a ring of light over each aisle.
      [0, 0.01, -1.5, 3.4, 0.03, 31, 0x8a1f38],
      [0, 0.02, -1.5, 2.8, 0.03, 30.4, 0xa8283c],
      ...[-13, -4, 5, 13].flatMap((z): Bit[] => [
        [0, H - 1.5, z, 2.6, 0.12, 2.6, gold, 0.2],
        [0, H - 1.56, z, 2.2, 0.08, 2.2, lamp, 1],
        [0, H - 1.4, z, 0.08, 1.4, 0.08, ink],
      ]),
      ...cases.flatMap((c) =>
        vitrine(
          c.x,
          c.z,
          hex(shelves.find((s) => s.id === c.set)!.ink),
          inSet(c.set).map((t) => !!got[t.id]),
        ),
      ),
      // Frames for the pictures down both sides.
      ...cases.map((c): Bit => [
        c.x > 0 ? W / 2 - 0.12 : -W / 2 + 0.12,
        2,
        c.z,
        0.2,
        3.6,
        5.2,
        gold,
        0.12,
      ]),
      // The place of honor.
      [0, 0, 15.4, 3.2, 0.4, 2.8, 0x2c2450],
      [0, 0.4, 15.4, 2.6, 0.9, 2.2, 0xf4eefa, 0.1],
      [0, 0.7, 14.27, 1.6, 0.3, 0.04, gold, 0.4],
      ...(whole ? inGold(0, 15.4) : underSheet(0, 15.4)),
      ...[-1, 1].map((s): Bit => [s * 3.4, 5.4, 18.6, 0.5, 0.5, 0.3, lamp, 1]),
      // The shop: a counter, a rack of postcards, and a till.
      [10, 0, -14.6, 5, 1.5, 1.4, oak],
      [10, 1.5, -14.6, 5.2, 0.14, 1.6, 0xfff0dc],
      [8.4, 1.64, -14.6, 0.8, 0.6, 0.6, ink],
      [8.4, 1.8, -14.28, 0.5, 0.3, 0.04, 0x7addd6, 0.9],
      ...Array.from({ length: 5 }, (_, i): Bit => [
        9.6 + i * 0.62,
        1.64,
        -14.7 + (i % 2) * 0.3,
        0.4,
        0.4 + (i % 3) * 0.2,
        0.4,
        [0xc5203a, 0xffc53a, 0x54b86a, 0x7addd6, 0xfb829c][i],
        0.12,
      ]),
      // The catalog, on a stand.
      [-10.4, 0, -14.4, 0.4, 1.2, 0.4, ink],
      [-10.4, 1.2, -14.4, 1.7, 0.12, 1.1, oak],
      [-10.8, 1.32, -14.4, 0.74, 0.08, 0.94, 0xfff4e0, 0.2],
      [-10, 1.32, -14.4, 0.74, 0.08, 0.94, 0xfff4e0, 0.2],
      ...[0, 1, 2, 3].map((i): Bit => [
        -10 + (i % 2) * 0.02,
        1.4,
        -14.74 + i * 0.2,
        0.5,
        0.01,
        0.06,
        0x6a6480,
      ]),
      ...plant(12.8, 17.8, 1.3),
      ...plant(-12.8, 17.8, 1.3),
    ],
    pictures: [
      ...cases.flatMap((c): Picture[] => {
        const s = shelves.find((v) => v.id === c.set)!,
          side = c.x > 0 ? 1 : -1
        return [
          {
            wide: 5.77,
            high: 1,
            at: [c.x, 3.97, c.z - 0.09],
            yaw: PI,
            w: 150,
            h: 26,
            draw: label(
              s.name,
              countOf(got, s.id),
              inSet(s.id).length,
              s.ink,
              s.deep,
            ),
          },
          {
            wide: 4.8,
            high: 3.2,
            at: [side * (W / 2 - 0.26), 3.8, c.z],
            yaw: (-side * PI) / 2,
            w: 72,
            h: 48,
            draw: views[c.set],
          },
        ]
      }),
      {
        wide: 8,
        high: 1.6,
        at: [0, 6.1, L / 2 - 0.16],
        yaw: PI,
        w: 160,
        h: 32,
        draw: (c) => {
          c.fillStyle = "#241c40"
          c.fillRect(0, 0, 160, 32)
          c.fillStyle = "#ffcf8a"
          c.fillRect(0, 29, Math.round((160 * all) / treasures.length), 3)
          c.font = "bold 13px monospace"
          c.textAlign = "center"
          c.fillStyle = "#fff4e0"
          c.fillText(`${all} OF ${treasures.length} FOUND`, 80, 19)
        },
      },
    ],
  })
}
// Which place in a case somebody is standing at, if any.
export function facing(x: number, z: number): string | null {
  for (const c of cases) {
    if (abs(x - c.x) > CASE.wide / 2 + 0.3 || abs(z - c.z) > 3) continue
    const i = Math.max(0, Math.min(7, Math.round(3.5 - (x - c.x) / CASE.step)))
    return inSet(c.set)[i].id
  }
  return null
}
export const glowOf = (id: string) =>
  hex(rares[treasures.find((t) => t.id === id)?.rare ?? 0].ink)
export const bob = (t: number) => sin(t * 2.2) * 0.05
