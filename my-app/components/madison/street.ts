import { boardOf, emblem } from "./signboards"
// State Street from the Capitol to Lake Street, shop by shop. Order, widths and
// addresses follow the map, and the notable fronts follow photos.
// Positions are metres from the Capitol, x east and z south.
import { clad } from "./halls"
import { tools, type Kit } from "./avenue"
import { MARQUEE } from "./spots"
import { bend } from "./hill"
import { stateLine } from "./mall"
const { sin, cos, max, min, PI, floor, abs, round } = Math

const N = -1,
  S = 1
type Look =
  | "brick"
  | "bay"
  | "stone"
  | "modern"
  | "tudor"
  | "temple"
  | "red"
  | "low"
  | "terra"
type Shop = {
  side: number
  // East and west ends along the street.
  from: number
  to: number
  name: string
  floors: number
  wall: number
  band: number
  ink: number
  look?: Look
  awning?: number
  // Tables behind a colored railing.
  patio?: number
  neon?: number
}
const brick = 0x7a4148,
  tan = 0xa07a5e,
  cream = 0xb39c84,
  rust = 0x8a4a3c,
  plum = 0x5a3f58,
  slate = 0x5c5878,
  gray = 0x7d7488,
  sage = 0x5f7a6c,
  white = 0xfff0dc
const shop = (
  side: number,
  from: number,
  to: number,
  name: string,
  floors: number,
  wall: number,
  band: number,
  ink = white,
  more: Partial<Shop> = {},
): Shop => ({ side, from, to, name, floors, wall, band, ink, ...more })
export const shops: Shop[] = [
  // 100 block
  shop(N, -213, -248, "IANS PIZZA", 3, cream, 0xb8283a, white, {
    patio: 0xb8283a,
  }),
  shop(N, -248, -264, "CIELO", 3, plum, 0x2a2153, 0xff7ad0, { neon: 0xff7ad0 }),
  shop(N, -264, -283, "SINGLESTITCH", 2, brick, 0x26407e),
  shop(N, -283, -306, "ASHIRWAD", 3, tan, 0xc8641e, white, { look: "bay" }),
  shop(S, -217, -236, "TEDDYWEDGERS", 3, cream, 0x8c1f30, 0xff5f5f, {
    neon: 0xff4a4a,
  }),
  shop(S, -236, -250, "PINEBOX", 2, sage, 0x1f4a3c),
  shop(S, -250, -266, "HIGH CROWD", 2, rust, 0x3b2a55, 0xffd98a),
  shop(S, -266, -291, "CHEESE MART", 3, brick, 0xe0a526, 0x4a2430, {
    awning: 0xe0a526,
  }),
  // A firehouse of 1856 behind a white terra cotta front of 1921.
  shop(S, -291, -309, "CASTLE DOYLE", 2, 0xd6ccbe, 0x3a4a44, 0xf2dfb0, {
    look: "terra",
  }),
  // 200 block
  shop(N, -321, -341, "COMEDY", 4, cream, 0x2a2153, 0xffd166, {
    look: "stone",
  }),
  shop(N, -341, -348.5, "PAULS", 3, cream, 0x1f3a34, white, {
    patio: 0x2f7a5a,
  }),
  shop(N, -348.5, -356, "BOTANIST", 3, cream, 0x1d4256, 0xf2d9a0, {
    patio: 0x2f5a78,
  }),
  shop(N, -356, -370, "KILWINS", 3, tan, 0x7a1f34, white, {
    look: "bay",
    awning: 0x8c2438,
    patio: 0x7a1f34,
  }),
  shop(N, -386, -397, "GOODMANS", 3, slate, 0x2b2440, 0xffd98a),
  shop(N, -397, -413, "ZODICA", 2, rust, 0x5a3f7a, white, { awning: 0x7a4fa0 }),
  shop(N, -413, -430, "ANTHOLOGY", 2, brick, 0x2fa39a, white, {
    awning: 0x2fa39a,
  }),
  shop(N, -430, -449, "NOODLES", 3, cream, 0x8a2c2c, white, {
    patio: 0x8a2c2c,
  }),
  // 300 block
  shop(N, -500, -513, "TRIANGLE", 3, brick, 0x1f6a4c, white, { look: "bay" }),
  shop(N, -513, -527, "PRINCESS", 2, tan, 0xb03a7a, 0xffe08a),
  shop(N, -527, -542, "PARTHENON", 3, 0xc2b2a2, 0x2f5a9a, white, {
    look: "temple",
  }),
  shop(N, -542, -557, "KITCHEN", 2, rust, 0xc8641e, white, {
    awning: 0xc8641e,
  }),
  shop(N, -557, -571, "BISTRO", 3, slate, 0x2b2440, 0x9fe8d8),
  shop(N, -571, -593, "FRESH MARKET", 2, sage, 0x2f7a4a, white, {
    awning: 0x3f8a5e,
  }),
  shop(S, -500, -517, "DELI", 3, cream, 0x3b7fc0),
  shop(S, -517, -531, "JAZZMAN", 2, plum, 0x2b2440, 0xffd166),
  shop(S, -531, -545, "LITTLE SWEET", 3, tan, 0xe97b8a, white, {
    patio: 0xe97b8a,
  }),
  shop(S, -545, -557, "MACKESEYS", 3, brick, 0x1f5a3c, 0xffe08a, {
    look: "bay",
    patio: 0x1f5a3c,
  }),
  shop(S, -557, -569, "SOAP OPERA", 2, cream, 0x7a4fa0, white, {
    awning: 0x7a4fa0,
  }),
  shop(S, -569, -584, "RAGSTOCK", 3, gray, 0x2a1830, 0xff4a4a, {
    neon: 0xff4a4a,
  }),
  shop(S, -584, -601, "DOUBLE TAP", 2, rust, 0x26407e),
  shop(S, -601, -615, "OLIVE", 2, sage, 0x4a6a34, white, { patio: 0x4a6a34 }),
  // 400 block
  shop(N, -625, -634, "BADGER LIQUOR", 2, brick, 0x8c1f30, 0xffd166, {
    neon: 0xff4a4a,
  }),
  shop(N, -634, -643, "AUGUST", 2, slate, 0x18163c),
  shop(N, -643, -652, "FAIR TRADE", 2, tan, 0x3f6a4a, white, {
    patio: 0x3f6a4a,
  }),
  shop(N, -652, -663, "APEX GRILL", 3, rust, 0xc8641e),
  shop(N, -663, -676, "INSOMNIA", 2, plum, 0x5a2f8a),
  shop(N, -706, -722, "CUPCAKES", 3, cream, 0xf0a030, 0x4a2430),
  shop(N, -722, -737, "CHOCOLATE", 2, brick, 0x6a3a2c, 0xffe3c4, {
    awning: 0x8c2438,
    patio: 0x6a3a2c,
  }),
  shop(S, -641, -656, "SALADS", 3, cream, 0x3f8a5e),
  shop(S, -656, -666, "MIMOSA", 2, tan, 0x7a4fa0),
  shop(S, -666, -677, "COFFEE", 2, brick, 0x4a2c2c, 0xffd9a0, {
    patio: 0x6a3a2c,
  }),
  shop(S, -677, -686, "DESIGN TEAM", 2, slate, 0xb8283a),
  shop(S, -686, -696, "KUROYAMA", 3, plum, 0x18163c, 0xff8f7a),
  shop(S, -696, -707, "HAWKS", 3, rust, 0x2b2440, 0xffd166, {
    patio: 0x2b2440,
  }),
  shop(S, -707, -720, "AZARA", 2, sage, 0x2f5a78),
  shop(S, -720, -737, "SEE", 3, cream, 0x26407e),
  // 500 block
  shop(N, -757, -770, "TEAMOJI", 2, tan, 0x3f8a8a, white, { patio: 0x3f8a8a }),
  shop(N, -770, -779, "TJIKKO", 2, brick, 0x2f7a4a),
  shop(N, -779, -789, "RED SHED", 2, 0x8c2f34, 0x5a1a24, 0xffe3c4, {
    patio: 0x8c2f34,
  }),
  shop(N, -789, -797, "ART GECKO", 2, sage, 0x7a4fa0, 0xffe08a),
  shop(N, -797, -806, "BSIDE", 2, slate, 0x18163c, 0x7fe8ff, {
    neon: 0x7fe8ff,
  }),
  shop(N, -806, -817, "KNUCKLE", 3, brick, 0x2b2440),
  shop(N, -817, -836, "JIMMY JOHNS", 3, cream, 0x18163c, white, {
    awning: 0xb8283a,
  }),
  shop(N, -836, -846, "JUST VEGGIEZ", 2, sage, 0x3f8a5e),
  shop(N, -846, -856, "LOUNGE", 2, plum, 0x5a2f8a),
  shop(N, -856, -866, "QDOBA", 2, gray, 0x7a2c2c, 0xffd166),
  shop(N, -866, -886, "WHISKEY JACKS", 3, rust, 0x3a2430, 0xffb060, {
    patio: 0x3a2430,
  }),
  shop(N, -886, -906, "POTBELLY", 2, brick, 0x3f5a4a, 0xffe3c4),
  shop(S, -773, -794, "STOP AND SHOP", 3, cream, 0xa02838),
  shop(S, -794, -805, "NOODLE", 2, brick, 0xe8501e, white, {
    awning: 0xe8641e,
  }),
  shop(S, -805, -819, "DANK", 2, slate, 0xe0a526, 0x2b2440),
  shop(S, -819, -831, "SICHUAN", 3, rust, 0xb8283a, 0xffd166),
  shop(S, -831, -842, "WAKE N BAKE", 2, tan, 0x3f8a5e),
  shop(S, -842, -859, "MONDAYS", 2, brick, 0x2f3f7a, 0xffd166, {
    patio: 0x2f3f7a,
  }),
  shop(S, -864, -878, "NAF NAF", 3, gray, 0xe07a28, white, { look: "modern" }),
  shop(S, -878, -891, "SO GONG DONG", 3, slate, 0x8c1f30, white, {
    look: "modern",
  }),
  shop(S, -891, -904, "MOOYAH", 3, gray, 0xc8283a, white, { look: "modern" }),
  shop(S, -904, -921, "RAISING CANES", 3, slate, 0xb8283a, 0xffe08a, {
    look: "modern",
    patio: 0xb8283a,
  }),
  shop(S, -921, -940, "COLECTIVO", 3, gray, 0x2b2440, 0xffc24a, {
    look: "modern",
    patio: 0x2b2440,
  }),
  // 600 block
  shop(N, -926, -957, "URBAN", 3, 0x9a8c84, 0x2b2440, white, { look: "stone" }),
  shop(N, -957, -984, "TARGET", 3, 0x9c2434, 0xc81f34, white, { look: "red" }),
  shop(N, -984, -996, "PURE GREEN", 2, sage, 0x3f9a5a),
  shop(N, -996, -1008, "MOCHI", 2, tan, 0xe97b8a, white, { patio: 0xe97b8a }),
  shop(N, -1008, -1020, "THE GUILD", 2, plum, 0x3a2a55, 0xffd98a),
  shop(N, -1020, -1036, "RAYGUN", 3, cream, 0x18163c),
  shop(N, -1036, -1066, "WALGREENS", 2, brick, 0xb8283a),
  shop(S, -956, -974, "STATE BRATS", 3, 0x6a3034, 0x4a2430, 0xffe3c4, {
    look: "tudor",
  }),
  shop(S, -974, -987, "POKE PLUS", 2, brick, 0x2f8a4a, white, {
    awning: 0x7a1f34,
  }),
  shop(S, -987, -996, "SUNSHINE", 3, 0x7a5a9a, 0xe0a526, 0x4a1f5a, {
    awning: 0x7a4fa0,
  }),
  shop(S, -996, -1010, "MED CAFE", 2, tan, 0x2f6a9a, white, {
    patio: 0x2f6a9a,
  }),
  shop(S, -1022, -1038, "CITY BAR", 2, brick, 0x2b2440, 0x7fe8ff, {
    neon: 0x7fe8ff,
  }),
  shop(S, -1038, -1054, "7 ELEVEN", 1, cream, 0x2f8a4a),
  shop(S, -1054, -1070, "CAFE", 3, rust, 0x8c1f30),
]
// Where the cross streets meet State: centre and half width.
export const corners: [string, number, number][] = [
  ["Dayton", -321, 9],
  ["Johnson", -474, 13],
  ["Gorham", -616, 9],
  ["Gilman", -751, 9],
  ["Frances", -948, 5],
]
// Half the width between the shop fronts.
export const FRONT = 9.6
// Buses only run from the Capitol to Gorham. The next three blocks are for feet.
export const FEET = -625
export const patios = shops.filter((s) => s.patio !== undefined)
export const flock: [number, number] = [-852, stateLine(-852)]

// How far back each shop goes before it meets the building behind it. Printed
// by scripts/tidy/lots.mjs.
const lots: Record<string, number> = {
  "IANS PIZZA": 26,
  CIELO: 26,
  SINGLESTITCH: 26,
  ASHIRWAD: 26,
  TEDDYWEDGERS: 20,
  PINEBOX: 26,
  "HIGH CROWD": 26,
  "CHEESE MART": 26,
  "CASTLE DOYLE": 26,
  COMEDY: 40,
  PAULS: 26,
  BOTANIST: 26,
  KILWINS: 25,
  GOODMANS: 26,
  ZODICA: 26,
  ANTHOLOGY: 26,
  NOODLES: 26,
  TRIANGLE: 26,
  PRINCESS: 26,
  PARTHENON: 26,
  KITCHEN: 26,
  BISTRO: 26,
  "FRESH MARKET": 26,
  DELI: 6,
  JAZZMAN: 6,
  "LITTLE SWEET": 9.5,
  MACKESEYS: 9,
  "SOAP OPERA": 9.5,
  RAGSTOCK: 16.5,
  "DOUBLE TAP": 26,
  OLIVE: 14,
  "BADGER LIQUOR": 26,
  AUGUST: 26,
  "FAIR TRADE": 26,
  "APEX GRILL": 26,
  INSOMNIA: 26,
  CUPCAKES: 26,
  CHOCOLATE: 26,
  SALADS: 26,
  MIMOSA: 26,
  COFFEE: 26,
  "DESIGN TEAM": 26,
  KUROYAMA: 26,
  HAWKS: 26,
  AZARA: 26,
  SEE: 26,
  TEAMOJI: 26,
  TJIKKO: 26,
  "RED SHED": 26,
  "ART GECKO": 26,
  BSIDE: 26,
  KNUCKLE: 26,
  "JIMMY JOHNS": 26,
  "JUST VEGGIEZ": 26,
  LOUNGE: 26,
  QDOBA: 26,
  "WHISKEY JACKS": 26,
  POTBELLY: 26,
  "STOP AND SHOP": 16.5,
  NOODLE: 26,
  DANK: 26,
  SICHUAN: 26,
  "WAKE N BAKE": 26,
  MONDAYS: 26,
  "NAF NAF": 26,
  "SO GONG DONG": 26,
  MOOYAH: 26,
  "RAISING CANES": 26,
  COLECTIVO: 26,
  URBAN: 40,
  TARGET: 40,
  "PURE GREEN": 26,
  MOCHI: 26,
  "THE GUILD": 26,
  RAYGUN: 26,
  WALGREENS: 26,
  "STATE BRATS": 26,
  "POKE PLUS": 26,
  SUNSHINE: 26,
  "MED CAFE": 26,
  "CITY BAR": 6,
  "7 ELEVEN": 7.5,
  CAFE: 11.5,
}
// The side streets cross at a slant: half width, then two points on the middle.
const slants = [
  [4.2, -254.5, -77, -308.75, -22.5],
  [4.2, -308.75, -22.5, -315.75, -8.75],
  [4.2, -314, 2.5, -305.75, 16.25],
  [4.2, -305.75, 16.25, -258.75, 68.75],
  [6.6, -325, -147.5, -470, -7.5],
  [6.6, -470, -7.5, -615, 133.75],
  [4, -466.5, -9.5, -453, 8.5],
  [4, -453, 8.5, -405, 68.75],
  [2.6, -470, -7.5, -499, -41.25],
  [2.6, -499, -41.25, -514.5, -55.5],
  [6.6, -538.75, -81.25, -671, 43.25],
  [2.8, -691.25, -76.25, -732, -37],
  [2.8, -732, -37, -749, -9.5],
  [2.8, -769.5, -0.5, -825, 55],
  [4.4, -742.5, -1.5, -733.2, 11],
  [4.4, -733.2, 11, -715.2, 28.7],
]
type P2 = [number, number]
const crossing: [number, P2[]][] = [
  [
    5.2,
    [
      [-281, -50.5],
      [-309.5, -22],
      [-315, -13.7],
      [-316.5, -5.7],
      [-314.5, 3.7],
      [-306.5, 17.5],
      [-287, 39.4],
    ],
  ],
  [
    6.4,
    [
      [-438, -38.4],
      [-470, -6],
      [-500, 22.6],
    ],
  ],
  [
    4.2,
    [
      [-494, -36.7],
      [-466.5, -9.5],
      [-453, 8.5],
      [-438.7, 26.5],
    ],
  ],
  [
    5.4,
    [
      [-585.5, -38.5],
      [-616, -9.4],
      [-647, 21],
    ],
  ],
  [
    4.4,
    [
      [-728, -41.8],
      [-736, -34.5],
      [-743.7, -21.5],
      [-746.2, -12.2],
      [-742.5, -1.5],
      [-733.2, 11],
      [-715.2, 28.7],
    ],
  ],
  [
    4.4,
    [
      [-745, -14],
      [-754, -10],
      [-763.7, -3.2],
      [-778.2, 9.2],
      [-790, 22.5],
    ],
  ],
]
// So the corner shops are wedges, as they are on the street itself. Points are
// measured from the middle of the shop front.
function trim(lot: P2[], x: number, z: number, out: number): P2[] {
  const wide = Math.max(...lot.map(([u]) => u)),
    far = Math.max(...lot.map(([, v]) => abs(v)))
  for (const [half, ax, az, bx, bz] of slants) {
    const l = Math.hypot(bx - ax, bz - az)
    let nx = (az - bz) / l,
      nz = (bx - ax) / l
    // Does this stretch come near the lot at all?
    let near = false
    for (let i = 0; i <= 20; i++) {
      const u = ax + ((bx - ax) * i) / 20 - x,
        v = (az + ((bz - az) * i) / 20 - z) * -out
      if (abs(u) < wide + half + 2 && v > -2 && v < far + half + 2) near = true
    }
    if (!near) continue
    const off = (u: number, v: number) => (u + x - ax) * nx + (v + z - az) * nz
    if (off(0, -out * 2) < 0) {
      nx = -nx
      nz = -nz
    }
    // The front keeps its full width, whatever that leaves of the pavement.
    const edge = min(half + 2.4, off(-wide, 0), off(wide, 0)) - 0.01,
      kept: P2[] = []
    lot.forEach((a, i) => {
      const b = lot[(i + 1) % lot.length],
        p = off(a[0], a[1]) - edge,
        q = off(b[0], b[1]) - edge
      if (p >= 0) kept.push(a)
      if (p >= 0 !== q >= 0) {
        const t = p / (p - q)
        kept.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      }
    })
    if (kept.length > 2) lot = kept
  }
  return lot
}
const within = (lot: P2[], u: number, v: number, room: number) =>
  lot.every(([a, b], i) => {
    const [c, d] = lot[(i + 1) % lot.length],
      l = Math.hypot(c - a, d - b) || 1
    // The outside is on the left hand.
    return ((c - a) * (v - b) - (d - b) * (u - a)) / l < -room
  })

export function buildStreet(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, height, quad, box, ring, gable, arch } = k
  const { wall, lamp, pick, up, lay, course, sign } = tools(k)

  // ------------------------------------------------------------------ street
  const { dress, skin, rect } = clad(k)
  k.reset()
  const road = 0x54476e,
    side = 0x7a6f92,
    seam = 0x574d73,
    curb = 0xb3a8c2
  const line = stateLine
  lay(-1078, -132, -FRONT - 0.4, FRONT + 0.4, side, 0.3, PAVE, 0.1, line)
  lay(-1078, -132, -4.4, 4.4, road, 0.42, PAVE, 0.1, line)
  const open = (x: number, pad = 2) =>
    corners.every(([, c, w]) => abs(x - c) > w + pad)
  for (let x = -136; x > -1076; x -= 4)
    if (open(x))
      for (const q of [-1, 1]) {
        lay(
          x - 4,
          x,
          q * 4.55 - 0.18,
          q * 4.55 + 0.18,
          curb,
          0.52,
          PAVE,
          0.2,
          line,
        )
        if (floor(x / 4) % 2)
          lay(
            x - 0.3,
            x,
            q > 0 ? 5 : -FRONT,
            q > 0 ? FRONT : -5,
            seam,
            0.36,
            PAVE,
            0.1,
            line,
          )
      }
  // The bus blocks keep their centre line. Crosswalks at every corner.
  for (let x = -146; x > FEET; x -= 9)
    if (open(x, 4)) lay(x - 3.6, x, -0.13, 0.13, 0xffd166, 0.5, PAVE, 0.6, line)
  // The streets that cross, on their real curves. The ground carries them on
  // from where these stop.
  for (const [half, line] of crossing) course(bend(line), half, road, 0.4)
  // Frances is for feet on both sides of State.
  course(
    [
      [-947, -14],
      [-947, 30],
    ],
    5,
    side,
    0.31,
  )
  for (const [, c, w] of corners) {
    for (const q of [-1, 1])
      for (let z = -4.6; z < 4.6; z += 1.6)
        lay(
          c + q * (w + 1.6) - 1.3,
          c + q * (w + 1.6) + 1.3,
          z,
          z + 0.8,
          0xe6def2,
          0.54,
          PAVE,
          0.7,
          line,
        )
  }
  // "Flock to State": dots and murals painted by volunteers in April 2024.
  const disc = (x: number, z: number, r: number, c: number, lift = 0.5) => {
    const y = up(x, z) + lift
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2,
        b = ((i + 1) / 10) * PI * 2
      quad(
        [x, y, z],
        [x + cos(b) * r, y, z + sin(b) * r],
        [x + cos(a) * r, y, z + sin(a) * r],
        [x + cos(a) * r, y, z + sin(a) * r],
        c,
        PAVE,
        0.55,
      )
    }
  }
  const paints = [0xf0509a, 0x3b9fd8, 0xffe9a0, 0x5fc06a, 0xffffff, 0xf58c79]
  for (let i = 0; i < 230; i++) {
    const x = FEET - 14 - rand() * 420
    if (!open(x, 3) || abs(x - flock[0]) < 7) continue
    disc(x, line(x) + (rand() - 0.5) * 7.4, 0.25 + rand() * 0.6, pick(paints))
  }
  {
    const [x, z] = flock,
      y = up(x, z)
    disc(x, z, 4.5, 0xffe9a0, 0.52)
    // Sun rays, the blue below, and two flamingos making a heart.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2,
        b = a + 0.2
      quad(
        [x, y + 0.56, z],
        [x + cos(b) * 4.4, y + 0.56, z + sin(b) * 4.4],
        [x + cos(a) * 4.4, y + 0.56, z + sin(a) * 4.4],
        [x + cos(a) * 4.4, y + 0.56, z + sin(a) * 4.4],
        0x9fd8e8,
        PAVE,
        0.55,
      )
    }
    for (let i = 0; i < 9; i++) {
      const u = 0.6 + i * 0.42,
        w = Math.sqrt(max(0, 4.4 ** 2 - u * u))
      box(x + u, y + 0.5, z, 0.44, 0.12, w * 2, 0x2f7fc0, 0x2f7fc0, PAVE, 0.55)
    }
    for (const q of [-1, 1]) {
      const pink = 0xf0509a
      for (const [u, v, w, d] of [
        [-0.2, 1.7, 1.1, 2],
        [-1.3, 0.8, 1.9, 0.5],
        [-2.4, 0.5, 0.5, 1],
        [-2, 0.15, 0.4, 0.5],
        [0.8, 1.6, 1.2, 0.22],
      ])
        box(x + u, y + 0.62, z + q * v, w, 0.12, d, pink, pink, PAVE, 0.7)
    }
    for (const [u, w] of [
      [1.7, 3],
      [3, 2.2],
    ])
      box(x + u, y + 0.64, z, 0.55, 0.12, w, 0xffffff, 0xffffff, PAVE, 0.8)
  }

  // ------------------------------------------------------------------- shops
  // North-side shops face south and read west to east, and the other way round.
  const fronts = (s: Shop) => {
    const w = s.from - s.to,
      x = (s.from + s.to) / 2,
      z = line(x) + s.side * FRONT,
      out = -s.side,
      dir = [out, 0]
    const tall = 4.6 + (s.floors - 1) * 3.6,
      deep = lots[s.name] ?? 26
    k.place(x, z, 0, height(x, z) + 0.3)
    const L = -out * (w / 2),
      R = out * (w / 2)
    // a and b are metres along the front, as a visitor reads it.
    const face = (
      a: number,
      b: number,
      y0: number,
      y1: number,
      off: number,
      rgb: number,
      kind = PLAIN,
      glow = 0.1,
    ) =>
      quad(
        [L + out * a, y0, out * off],
        [L + out * b, y0, out * off],
        [L + out * b, y1, out * off],
        [L + out * a, y1, out * off],
        rgb,
        kind,
        glow,
      )
    const pane = (share: number) => lamp(share, 0x35406a, 0.25)
    const style = s.look ?? "brick",
      oriels = w > 13 ? [-w / 4, w / 4] : [0]
    // The ends and back get small windows. The front is dressed by hand.
    const lot = trim(
      rect(
        -w / 2,
        w / 2,
        out > 0 ? -deep - 0.1 : 0.1,
        out > 0 ? -0.1 : deep + 0.1,
      ),
      x,
      z,
      out,
    )
    dress(
      0,
      -2,
      (-out * deep) / 2 - out * 0.1,
      w,
      tall + 2,
      deep,
      s.wall,
      0x2a2350,
      lot.findIndex(([, v], i) => {
        const [, q] = lot[(i + 1) % lot.length]
        return abs(v) < 0.2 && abs(q) < 0.2
      }),
      lot,
    )
    face(0, w, -2, tall, 0, s.wall)
    // Roof clutter.
    for (let i = 0; i < 2; i++) {
      const u = (rand() - 0.5) * (w - 5),
        v = -out * (3 + rand() * max(1, deep - 7)),
        a = 1.6 + rand() * 1.6,
        c = 1.6 + rand() * 1.6
      if (within(lot, u, v, 1.8)) box(u, tall, v, a, 0.9 + rand(), c, 0x4a4468)
    }
    // Ground floor: glass between piers, a recessed door, a low panel.
    const bays = max(2, round(w / 3)),
      bw = (w - 0.8) / bays,
      door = floor(bays / 2)
    for (let i = 0; i < bays; i++) {
      const a = 0.4 + i * bw
      const [c, kind, glow] = pane(0.82)
      face(
        a + 0.18,
        a + bw - 0.18,
        i === door ? 0.1 : 0.7,
        3,
        0.06,
        c,
        kind,
        glow,
      )
      // Whatever is in the window.
      if (i !== door && style !== "modern")
        for (let j = 0; j < 3; j++)
          face(
            a + 0.4 + j * 0.8,
            a + 0.9 + j * 0.8,
            0.8,
            1.2 + rand() * 0.9,
            0.1,
            pick([0x8c2f44, 0x3f6a8a, 0x3f7a5a, 0x5a3f7a, 0xc8641e]),
          )
      if (i === door) {
        face(a + bw / 2 - 0.05, a + bw / 2 + 0.05, 0.1, 3, 0.1, 0x2b2440)
        face(a + 0.18, a + bw - 0.18, 2.5, 2.62, 0.1, 0x2b2440)
      }
    }
    // The sign over it, sized to the shop.
    const n = s.name.length,
      px = min(0.27, (w - 1.2) / (n * 4)),
      by = 3.15,
      bh = px * 6 + 0.55
    box(0, by, out * 0.25, w - 0.3, bh, 0.5, s.band, s.band, PLAIN, 0.35)
    sign(s.name, 0, by + 0.28, out * 0.53, px, s.ink, dir, LIGHT, 1)
    // Gooseneck lamps.
    for (let u = 1.5; u < w; u += 4)
      box(
        L + out * u,
        by + bh + 0.25,
        out * 0.7,
        0.3,
        0.16,
        0.5,
        0xffe5aa,
        0x2b2440,
        LIGHT,
        1,
      )
    if (s.awning !== undefined) {
      const strips = round(w / 0.9)
      for (let i = 0; i < strips; i++) {
        const a = L + out * (0.3 + ((w - 0.6) * i) / strips),
          b = L + out * (0.3 + ((w - 0.6) * (i + 1)) / strips),
          c = i % 2 ? s.awning : 0xe8dcc8
        quad(
          [a, 2.55, out * 2],
          [b, 2.55, out * 2],
          [b, 3.2, out * 0.5],
          [a, 3.2, out * 0.5],
          c,
          PLAIN,
          0.3,
        )
      }
    }
    // Upper floors.
    const top = by + bh + 0.3
    if (style === "modern" || style === "red") {
      const cols = round(w / 2.2)
      for (let i = 0; i < cols; i++)
        for (let j = 1; j < s.floors; j++) {
          const y = max(top, 4.6 + (j - 1) * 3.6)
          const [c, kind, glow] = pane(style === "red" ? 0.3 : 0.55)
          face(
            0.3 + (i * (w - 0.6)) / cols,
            0.1 + ((i + 1) * (w - 0.6)) / cols,
            y + 0.5,
            4.6 + j * 3.6 - 0.5,
            0.06,
            style === "red" && i % 3 ? 0xb82438 : c,
            style === "red" && i % 3 ? PLAIN : kind,
            style === "red" && i % 3 ? 0.35 : glow,
          )
        }
    } else {
      const cols = max(2, round(w / 3.1)),
        cw = w / cols
      for (let j = 1; j < s.floors; j++) {
        const y = 4.6 + (j - 1) * 3.6 + 0.9
        for (let i = 0; i < cols; i++) {
          const m = (i + 0.5) * cw
          // A bay stands here instead.
          if (
            style === "bay" &&
            oriels.some((b) => abs(m - w / 2 - b * out) < 2.6)
          )
            continue
          const [c, kind, glow] = pane(0.5)
          face(m - 0.85, m + 0.85, y - 0.2, y + 2.15, 0.05, 0xc4b2a8)
          face(m - 0.62, m + 0.62, y, y + 1.95, 0.1, c, kind, glow)
          face(m - 0.62, m + 0.62, y + 0.92, y + 1.02, 0.13, 0x4a4060)
          face(m - 1, m + 1, y - 0.36, y - 0.18, 0.16, 0xc4b2a8)
        }
        face(0, w, y + 2.5, y + 2.66, 0.08, 0x9a8894)
      }
    }
    if (style === "bay")
      for (let j = 1; j < s.floors; j++) {
        const y = 4.6 + (j - 1) * 3.6
        for (const m of oriels) {
          box(m, y + 0.2, out * 0.6, 3, 3.1, 1.2, 0x5a4a52, 0x4a4060)
          for (const q of [-0.95, 0, 0.95]) {
            const [c, kind, glow] = pane(0.6)
            quad(
              [m - out * 0.38 + q, y + 0.8, out * 1.23],
              [m + out * 0.38 + q, y + 0.8, out * 1.23],
              [m + out * 0.38 + q, y + 2.7, out * 1.23],
              [m - out * 0.38 + q, y + 2.7, out * 1.23],
              c,
              kind,
              glow,
            )
          }
        }
      }
    // Cornice, stepped parapet or gable.
    if (style === "tudor") {
      // Dark timber over white plaster, a steep slate gable, a red clock.
      for (let i = 0; i < 6; i++) {
        face(0.5 + i * 2.9, 0.5 + i * 2.9 + 2.5, 4.9, 7.4, 0.14, 0xe8dcc8)
        quad(
          [L + out * (0.5 + i * 2.9), 4.9, out * 0.18],
          [L + out * (0.9 + i * 2.9), 4.9, out * 0.18],
          [L + out * (3 + i * 2.9), 7.4, out * 0.18],
          [L + out * (2.6 + i * 2.9), 7.4, out * 0.18],
          0x3a2430,
        )
      }
      gable(-w / 4, tall, -out * 5, 8, 4, 11, 0x4a5068, false, 0xe8dcc8)
      gable(w / 4, tall, -out * 5, 8, 4, 11, 0x4a5068, false, 0xe8dcc8)
      box(
        R - out * 2,
        6,
        out * 1.5,
        0.3,
        1.9,
        1.7,
        0xc8283a,
        0xc8283a,
        PLAIN,
        0.5,
      )
      for (const q of [-0.17, 0.17])
        box(
          R - out * 2 + q,
          6.3,
          out * 1.5,
          0.04,
          1.3,
          1.2,
          0xfff6e6,
          0,
          LIGHT,
          0.9,
        )
      box(
        L + out * 3,
        5,
        out * 1.2,
        0.5,
        5.2,
        1.9,
        0xb8283a,
        0xb8283a,
        LIGHT,
        0.7,
      )
    } else if (style === "temple") {
      for (let i = 0; i < 5; i++)
        ring(
          L + out * (1.2 + i * ((w - 2.4) / 4)),
          0.1,
          out * 1.1,
          0.5,
          0.42,
          7.4,
          0xddd0c4,
          0,
          10,
        )
      box(0, 7.5, out * 0.8, w, 1.1, 1.8, 0xddd0c4)
      gable(0, 8.6, out * 0.3, w, 2.8, 2.8, 0xb39c84, false, 0xe8dcd0)
    } else {
      box(0, tall, -out * 0.1, w + 0.1, 0.7, 0.9, 0x9a8894, 0x6b5a6e)
      box(0, tall + 0.7, -out * 0.3, w, 0.5, 0.5, s.wall, 0x6b5a6e)
      if (style === "terra") {
        // Garlands, pilasters and a carved frieze, all in glazed clay.
        for (let i = 0; i <= 5; i++) {
          const u = L + out * (0.5 + (i * (w - 1)) / 5)
          box(u, top, out * 0.12, 0.7, tall - top, 0.3, 0xe8dfd0)
          box(u, tall - 0.7, out * 0.2, 1, 0.7, 0.5, 0xf2e9da)
        }
        for (let i = 0; i < 24; i++)
          box(
            L + out * (0.8 + (i * (w - 1.6)) / 23),
            tall + 0.2,
            out * 0.36,
            0.34,
            0.34,
            0.12,
            i % 2 ? 0xc8b89a : 0xf2e9da,
          )
      }
      if (style === "brick" && s.floors > 2)
        box(0, tall + 0.7, -out * 0.1, w * 0.36, 1.4, 0.6, s.wall, 0x9a8894)
    }
    if (s.neon !== undefined) {
      // A tall neon blade.
      box(R - out * 1.2, 5.2, out * 1.2, 0.3, 4.2, 1.5, 0x2a1830)
      for (const q of [-0.18, 0.18])
        for (let i = 0; i < 4; i++)
          box(
            R - out * 1.2 + q,
            5.5 + i,
            out * 1.2,
            0.05,
            0.6,
            1,
            s.neon,
            0,
            LIGHT,
            1,
          )
    }
    // Every shop hangs its own picture out over the sidewalk, on a scrolled iron
    // bracket above the lettering, so it never stands in front of it.
    {
      const dark = [0x2a2040, 0x1b3a40, 0x43202f, 0x1f2f58, 0x26402c],
        tone =
          boardOf(s.name) > 0x808080
            ? 0xf6e6c8
            : dark[(s.name.length * 7 + s.floors + s.name.charCodeAt(1)) % 5],
        frame = s.neon ?? (tone > 0x808080 ? s.band : 0xe8c87a),
        cut = shops.indexOf(s) % 4,
        v = top + 0.2,
        u = s.neon === undefined ? R - out * 0.5 : L + out * 0.5,
        px = 0.145,
        mid = out * 1.12,
        iron = 0x2b2440
      box(u, v + 1.98, out * 0.95, 0.08, 0.08, 1.9, iron)
      box(u, v + 1.5, out * 0.1, 0.08, 1, 0.08, iron)
      box(u, v + 2.06, out * 0.42, 0.06, 0.3, 0.3, iron)
      for (const q of [-0.5, 0.5])
        box(u, v + 1.7, mid + q, 0.05, 0.3, 0.05, iron)
      // Square, round, a shield, or a plaque.
      const slabs = [
        [[0, 1.68, 1.68]],
        [
          [0, 1.68, 1.04],
          [0.16, 1.36, 1.44],
          [0.32, 1.04, 1.68],
        ],
        [
          [0.42, 1.26, 1.6],
          [0.18, 0.3, 1.24],
          [0, 0.2, 0.7],
        ],
        [
          [0.12, 1.44, 1.72],
          [0, 1.68, 1.4],
        ],
      ][cut]
      slabs.forEach(([y, h, w], i) => {
        box(u, v + y, mid, 0.1 + i * 0.012, h, w, frame, frame, PLAIN, 0.5)
        box(
          u,
          v + y + 0.07,
          mid,
          0.14 + i * 0.012,
          h - 0.14,
          w - 0.14,
          tone,
          tone,
          PLAIN,
          0.35,
        )
      })
      const show = (
        at: number,
        y: number,
        z: number,
        px: number,
        [dx, dz]: number[],
        kind = PLAIN,
        glow = 0.75,
      ) =>
        emblem(s.name).forEach(([row, from, long, rgb]) => {
          const a = (from - 4.5) * px,
            b = a + long * px,
            t = y + (9 - row) * px
          quad(
            [at + dx * a, t - px, z + dz * a],
            [at + dx * b, t - px, z + dz * b],
            [at + dx * b, t, z + dz * b],
            [at + dx * a, t, z + dz * a],
            rgb,
            kind,
            glow,
          )
        })
      const small = px * (cut === 2 ? 0.88 : 0.98)
      for (const q of [-1, 1])
        show(
          u + q * 0.1,
          v + (cut === 2 ? 0.3 : 0.2),
          mid,
          small,
          [0, -q],
          s.neon === undefined ? PLAIN : LIGHT,
        )
      // The same thing painted on the glass by the door, and a lit OPEN sign.
      const by_ = L + out * (0.4 + bw * (door ? door - 0.5 : 1.5))
      if (bw > 1.6) show(by_, 1.35, out * 0.115, 0.115, dir)
      if (w > 11) {
        const m = L + out * (0.4 + bw * (door + 1.5))
        box(m, 1.95, out * 0.1, 1.5, 0.56, 0.05, 0x1c1630, 0x1c1630)
        sign("OPEN", m, 1.96, out * 0.14, 0.082, s.neon ?? 0xff5a5a, dir)
      }
    }
    // Bars get a line of tube along the top and bottom of the name.
    if (s.neon !== undefined)
      for (const y of [by - 0.02, by + bh - 0.08])
        box(0, y, out * 0.52, w - 0.3, 0.1, 0.08, s.neon, s.neon, LIGHT, 1)
    if (s.patio !== undefined) {
      // Railings with colored canvas, tables, and an umbrella or two.
      for (let u = 0.6; u < w - 0.8; u += 2) {
        box(
          L + out * (u + 0.9),
          0.25,
          out * 4.1,
          1.7,
          0.75,
          0.08,
          s.patio,
          s.patio,
          PLAIN,
          0.25,
        )
        box(L + out * u, 0, out * 4.1, 0.1, 1.15, 0.1, 0xc4bcd0)
      }
      for (let u = 1.8; u < w - 1; u += 2.7) {
        const x = L + out * u
        ring(x, 0.7, out * 2.7, 0.6, 0.6, 0.08, 0xd7cfe6, 0xd7cfe6, 8)
        box(x, 0, out * 2.7, 0.12, 0.7, 0.12, 0x2b2440)
        for (const q of [-1, 1]) {
          box(x + q, 0.42, out * 2.7, 0.5, 0.08, 0.5, 0x5fae9a)
          box(x + q * 1.22, 0.42, out * 2.7, 0.07, 0.6, 0.5, 0x5fae9a)
        }
        if (floor(u) % 2) {
          box(x, 0.7, out * 2.7, 0.08, 1.7, 0.08, 0xd7cfe6)
          ring(x, 2.2, out * 2.7, 1.45, 0.06, 0.55, s.patio, 0, 8, PLAIN, 0.35)
        }
      }
    }
  }
  shops.forEach(fronts)

  // ---------------------------------------------------------------- landmarks
  // Orpheum, 1927: pale limestone, a lit marquee, and 55 feet of sign.
  {
    const x = -378,
      z = line(x) - FRONT
    k.place(x, z, 0, height(x, z) + 0.3)
    // Limestone and tan brick in front; the auditorium steps up behind it in
    // dark red brick.
    skin(rect(-8, 8, -15, 0), {
      low: -2,
      floors: 3,
      tall: 6,
      wall: [0xa88c6c, 0xa88c6c, 0xb0957a],
      bay: 5,
      pane: {
        w: 0.3,
        h: 0.42,
        sill: 0.36,
        lit: 0.3,
        frame: 0xc8b8a4,
        ledge: 0xd0c0ac,
      },
      at: (j, n) => (n === 2 || n === 0 || !j ? null : undefined),
      band: 0xc4b2a4,
      crown: [0.6, 0.15, 0xc4b2a4],
      roof: 0x2a2350,
    })
    skin(rect(-8, 8, -36, -15), {
      low: -2,
      floors: 4,
      tall: 5.6,
      wall: [0x6c3436, 0x703839, 0x68302f],
      bay: 4.2,
      at: () => null,
      piers: [0.7, 0.25, 0x7a4040],
      crown: [0.7, 0.3, 0x9a8078],
      roof: 0x2a2350,
    })
    // Black granite either side of the doors.
    for (const q of [-7.5, 7.5])
      box(q, 0, 0.1, 1, 3.6, 0.35, 0x221d2c, 0x221d2c, PLAIN, 0.2)
    for (let i = 0; i < 5; i++) {
      box(-6.4 + i * 3.2, 5, 0.2, 0.9, 13, 0.6, 0xc4b2a4)
      if (i < 4) {
        const [c, kind, glow] = lamp(0.5, 0x35406a, 0.3)
        quad(
          [-5.6 + i * 3.2, 7, 0.1],
          [-4 + i * 3.2, 7, 0.1],
          [-4 + i * 3.2, 15, 0.1],
          [-5.6 + i * 3.2, 15, 0.1],
          c,
          kind,
          glow,
        )
      }
    }
    box(0, 18, 0, 17, 0.9, 1.2, 0xc4b2a4)
    box(0, 18.9, -0.2, 7, 1.6, 0.9, 0xc4b2a4)
    wall([-7, 0.1], [7, 0.1], 0.1, 3.4, 7, 1, () => lamp(0.95, 0x35406a))
    {
      // The marquee, with room on the front for whatever is showing.
      const { deep, low, tall } = MARQUEE
      box(0, low, deep / 2, 11.6, tall, deep, 0x5a1a2c, 0x5a1a2c, PLAIN, 0.4)
      box(
        0,
        low - 0.15,
        deep / 2,
        11.2,
        0.16,
        deep - 0.3,
        0xffe5aa,
        0,
        LIGHT,
        1,
      )
      // A phone gets a poster case here instead, from frames.ts.
      k.fit("wide", () => {
        box(0, low + 0.3, deep, 10, tall - 0.6, 0.1, 0xfff0d2, 0, LIGHT, 0.9)
        for (const y of [low + 0.02, low + tall - 0.26])
          for (let i = 0; i < 20; i++)
            box(
              -5.6 + i * 0.59,
              y,
              deep + 0.06,
              0.24,
              0.24,
              0.14,
              0xffe5aa,
              0,
              LIGHT,
              1,
            )
        for (const q of [-1, 1])
          for (let i = 0; i < 8; i++)
            box(
              q * 5.62,
              low + 0.5 + i * 0.58,
              deep + 0.06,
              0.24,
              0.24,
              0.14,
              0xffe5aa,
              0,
              LIGHT,
              1,
            )
      })
    }
    box(0, 8.9, 1.2, 0.9, 12.6, 2.2, 0x8c1f30, 0x8c1f30, PLAIN, 0.6)
    "ORPHEUM".split("").forEach((c, i) => {
      for (const q of [1, -1])
        sign(c, q * 0.47, 19.6 - i * 1.62, 1.2, 0.25, 0xfff0c4, [0, -q])
    })
    for (let i = 0; i < 24; i++)
      box(
        0,
        9 + i * 0.52,
        2.34,
        0.5,
        0.26,
        0.1,
        i % 2 ? 0xffd166 : 0xff8f7a,
        0,
        LIGHT,
        1,
      )
  }
  // Overture Center: the old department store front with a glass dome behind,
  // the Capitol Theater's arch, then Pelli's glass, ending in the museum's prow.
  {
    const x = -390,
      z = line(x) + FRONT + 0.4
    k.place(x, z, 0, height(x, z) + 0.3)
    const lime = 0xa8968c,
      glass = 0x4a7a9a,
      // Limestone from Montségur, inside and out.
      stone = [0xb4a48e, 0xb9aa95, 0xae9f8a]
    // Its west side runs along Henry Street.
    const plan: P2[] = [
      [52, 6],
      [-52, 6],
      [-4, 62],
      [52, 62],
    ]
    skin(plan, {
      low: -2,
      floors: 3,
      tall: 4.35,
      wall: stone,
      bay: 6,
      pane: { w: 0.42, h: 0.8, sill: 0.1, bars: [3, 3], frame: 0x4a4560 },
      // Behind the lobby glass there is only wall.
      at: (_, n) => (n === 0 ? null : undefined),
      band: 0xcabca6,
      crown: [0.5, 0.25, 0xcabca6],
      roof: 0x3a3258,
    })
    // The fly tower over the stage.
    skin(rect(-26, 34, 23, 57), {
      low: 12,
      first: 13,
      floors: 3,
      tall: 3,
      wall: stone,
      bay: 5,
      at: () => null,
      piers: [0.3, 0.12, 0x9c8e7a],
      crown: [0.5, 0.2, 0xcabca6],
      roof: 0x3a3258,
    })
    // Yost's, 1923, with the same front to State Street and to Fairchild.
    box(44, -2, 5, 20, 16, 12, lime, 0x3a3258)
    for (let i = 0; i < 5; i++) {
      arch(52 - i * 4, 0.2, -1.06, 2.9, 4, [-1, 0], 0xffd09a)
      for (const y of [5.6, 9.6]) {
        const [c, kind, glow] = lamp(0.6, 0x35406a, 0.3)
        quad(
          [53.2 - i * 4, y, -1.08],
          [50.8 - i * 4, y, -1.08],
          [50.8 - i * 4, y + 2.6, -1.08],
          [53.2 - i * 4, y + 2.6, -1.08],
          c,
          kind,
          glow,
        )
      }
    }
    for (const v of [1.2, 5, 8.8]) {
      arch(54.06, 0.2, v, 2.9, 4, [0, -1], 0xffd09a)
      for (const y of [5.6, 9.6]) {
        const [c, kind, glow] = lamp(0.6, 0x35406a, 0.3)
        box(54, y - 0.25, v, 0.3, 0.25, 3, 0xd4c6b4)
        box(54, y + 2.6, v, 0.3, 0.3, 3, 0xd4c6b4)
        quad(
          [54.08, y, v + 1.2],
          [54.08, y, v - 1.2],
          [54.08, y + 2.6, v - 1.2],
          [54.08, y + 2.6, v + 1.2],
          c,
          kind,
          glow,
        )
        box(54.08, y, v, 0.1, 2.6, 0.12, 0x4a4060)
        box(54.08, y + 1.5, v, 0.1, 0.1, 2.4, 0x4a4060)
      }
    }
    // Pilasters between the windows, a belt over the arches, a balustrade.
    for (const v of [-0.7, 3.1, 6.9, 10.7])
      box(54.05, 4.8, v, 0.4, 9.2, 0.6, 0xc4b2a4)
    for (let i = 0; i < 6; i++)
      box(54 - i * 4, 4.8, -1.05, 0.6, 9.2, 0.4, 0xc4b2a4)
    box(44, 4.4, 5, 20.7, 0.45, 12.7, 0xc4b2a4)
    box(44, 13.6, 5, 21, 0.9, 13, 0xc4b2a4)
    box(44, 15.5, -1.1, 20.6, 0.25, 0.4, 0xd4c6b4)
    box(54.1, 15.5, 5, 0.4, 0.25, 12.4, 0xd4c6b4)
    for (let i = 0; i < 21; i++)
      box(34.2 + i, 14.5, -1.1, 0.3, 1, 0.3, 0xd4c6b4)
    for (let i = 1; i < 12; i++) box(54.1, 14.5, i - 0.6, 0.3, 1, 0.3, 0xd4c6b4)
    // The glass dome over the rotunda, on a stone drum, with its ribs showing.
    ring(43, 13.4, 14, 7.8, 7.8, 2.6, 0xc4b2a4, 0xc4b2a4, 24)
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 12,
        b = ((j + 1) * PI) / 12
      ring(
        43,
        16 + sin(a) * 6,
        14,
        7.2 * cos(a),
        7.2 * cos(b),
        (sin(b) - sin(a)) * 6,
        j % 2 ? 0x5f9fb8 : 0x6cabc2,
        0,
        24,
        PLAIN,
        0.55,
      )
    }
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 11; j++) {
        const a = (i * PI) / 6,
          t = (j * PI) / 24
        box(
          43 + 7.25 * cos(a) * cos(t),
          15.9 + 6 * sin(t),
          14 + 7.25 * sin(a) * cos(t),
          0.24,
          0.85,
          0.24,
          0xe6e0ea,
          0xe6e0ea,
          PLAIN,
          0.4,
        )
      }
    ring(43, 21.7, 14, 1.3, 1.1, 0.8, 0xe6e0ea, 0xe6e0ea, 12)
    // Capitol Theater, 1928: buff brick under a Spanish gable, trimmed in terra
    // cotta. Its marquee came down long ago.
    const buff = 0xb8986c,
      clay = 0xdcc6a4
    box(18, -2, 5, 15, 18, 12, buff, 0x3a3258)
    for (let i = 0; i < 6; i++) {
      box(18, 16 + i * 0.75, -0.6, 13.6 - i * 2.1, 0.75, 0.8, buff)
      for (const q of [-1, 1])
        box(
          18 + q * (6.8 - i * 1.05),
          16.45 + i * 0.75,
          -0.7,
          1.3,
          0.4,
          1.1,
          clay,
        )
    }
    // The painted niche at the top, with its urn.
    arch(18, 15.6, -1.05, 3, 3.6, [-1, 0], clay, PLAIN, 0.2)
    arch(18, 15.8, -1.09, 2.4, 3.1, [-1, 0], 0x3f7a86, PLAIN, 0.25)
    box(18, 16, -1.12, 0.8, 0.9, 0.12, 0xe0a526)
    box(18, 16.9, -1.12, 1.2, 0.5, 0.12, 0xc85a4a)
    for (const q of [-1, 1]) {
      box(18 + q * 7, 3.4, -1.1, 0.9, 12.6, 0.5, clay)
      box(18 + q * 7, 16, -1.1, 1.2, 1.4, 0.8, clay)
      box(18 + q * 5, 4.6, -1.15, 0.6, 8, 0.4, clay)
    }
    arch(18, 4.6, -1.06, 9.4, 11, [-1, 0], clay, PLAIN, 0.2)
    arch(18, 4.6, -1.08, 8.6, 10.6, [-1, 0], 0x7a5a50, PLAIN, 0.2)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const [c, kind, glow] = lamp(0.7, 0x35406a, 0.3)
        quad(
          [21.4 - i * 1.8, 5.4 + j * 2.4, -1.12],
          [20 - i * 1.8, 5.4 + j * 2.4, -1.12],
          [20 - i * 1.8, 7.3 + j * 2.4, -1.12],
          [21.4 - i * 1.8, 7.3 + j * 2.4, -1.12],
          c,
          kind,
          glow,
        )
      }
    // Stone at the foot, a row of doors, and the name cut above them.
    box(18, -1, -1.05, 15, 1.5, 0.3, 0x9a8c90)
    for (let i = 0; i < 5; i++) {
      quad(
        [23.4 - i * 2.4, 0.2, -1.1],
        [21.6 - i * 2.4, 0.2, -1.1],
        [21.6 - i * 2.4, 3, -1.1],
        [23.4 - i * 2.4, 3, -1.1],
        0xffd09a,
        LIGHT,
        0.85,
      )
      box(22.5 - i * 2.4, 0.2, -1.12, 0.1, 2.8, 0.1, 0x4a3a56)
    }
    box(18, 3.3, -1.15, 14, 1.3, 0.5, clay)
    sign("CAPITOL", 18, 3.5, -1.42, 0.15, 0x5a3a34, [-1, 0], PLAIN, 0.1)
    // Glass between, three storeys.
    const curtain = (a: number, b: number) =>
      wall([a, -0.9], [b, -0.9], 0.2, 12.6, round((a - b) / 2.1), 5, (i, j) =>
        j === 1
          ? [0x9a8c90, PLAIN, 0.1]
          : lamp(0.42, i % 2 ? glass : 0x3f6a8c, 0.35),
      )
    curtain(34, 25.6)
    curtain(10.4, -44)
    box(-17, 12.6, -0.4, 55, 0.6, 2.4, 0xc4bcd0)
    sign("OVERTURE", -4, 13.4, -1.5, 0.42, 0xffe9c4, [-1, 0])
    // The prow leans out over the Henry Street corner.
    const p: [number, number][] = [
      [-44, -1],
      [-60, 1],
      [-44, 20],
    ]
    for (const [a, b] of [
      [p[0], p[1]],
      [p[1], p[2]],
    ])
      wall(a, b, 0.2, 15, 8, 6, () =>
        lamp(0.38, pick([glass, 0x6aa0b8, 0x35618c]), 0.4),
      )
    quad([-44, 15, -1], [-60, 15, 1], [-44, 15, 20], [-44, 15, 20], 0xc4bcd0)
    sign("MMOCA", -51, 11.6, -0.7, 0.34, 0xffffff, [-1, 0.12])
  }
  // The Hub and the Statesider stand over the 500 block.
  {
    const x = -903
    k.place(x, 0, 0, height(x, 10))
    dress(0, -1, 24, 76, 14, 34, 0x6a647c, 0x2a2350)
    dress(-4, 12, 32, 62, 28, 24, 0x4f5474, 0x2a2350)
    dress(24, 12, 26, 14, 24, 26, 0x7d7488, 0x2a2350)
    for (let i = 0; i < 7; i++)
      box(-4, 15 + i * 3.7, 19.6, 60, 0.4, 1.4, 0x9a93b0)
    k.place(-897, -50, 0, height(-897, -50))
    dress(0, 0, 0, 20, 38, 34, 0x5a3f48, 0x2a2350)
    box(7, 38, 6, 7, 6, 12, 0x5a3f48, 0x2a2350)
    for (let i = 0; i < 4; i++)
      box(-7.5 + i * 5, 6, 17.2, 0.7, 32, 0.4, 0x8a7a84)
  }
  // Lisa Link Peace Park, with its pergola and stage.
  {
    k.reset()
    lay(-706, -676, -46, -25.6, 0x3a6a52, 0.2, PLAIN, 0.05)
    lay(-704, -678, -31, -25, 0x85799c, 0.4)
    for (const [x, z] of [
      [-681, -40],
      [-690, -43],
      [-700, -39],
      [-703, -30],
      [-679, -31],
    ])
      k.tree(x, height(x, z) + 0.3, z, 6.4 + rand() * 2, 3 + floor(rand() * 5))
    k.place(-690, -35, 0, height(-690, -35) + 0.3)
    box(0, 0, 0, 11, 0.5, 6, 0x9a8c90, 0xb0a3b4)
    for (const q of [-5, -1.7, 1.7, 5])
      for (const w of [-2.4, 2.4]) box(q, 0.5, w, 0.3, 3.2, 0.3, 0x7a4c44)
    for (let i = 0; i < 12; i++) box(-5.4 + i, 3.7, 0, 0.25, 0.3, 6.4, 0x8a5648)
    for (let i = 0; i < 9; i++)
      box(-4.8 + i * 1.2, 3.45, 2.6, 0.24, 0.24, 0.24, 0xffe5aa, 0, LIGHT, 1)
  }
  // The new Wisconsin History Center goes up at the top of the street.
  {
    const x = -178,
      z = 24
    k.place(x, z, 0, height(x, z))
    // The lot is cut off by Carroll Street, which runs past on the slant.
    const east = (v: number) => min(24, 7.4 + (v + 15) * 0.905),
      rows = 10
    for (let j = 0; j < 4; j++) {
      for (let r = 0; r < rows; r++) {
        const v = -13.5 + r * 3,
          far = east(v - 1.5)
        box((far - 24) / 2, j * 4.2, v, far + 24, 0.5, 3, 0x9a8c90, 0x8a7f92)
      }
      for (let i = 0; i < 7; i++)
        for (const q of [-14, 0, 14])
          if (-22.5 + i * 7.5 < east(q - 1.5))
            box(-22.5 + i * 7.5, j * 4.2 + 0.5, q, 0.7, 3.7, 0.7, 0x7d7488)
      for (const q of [-9, -3, 3])
        box(east(q - 1.5) - 0.6, j * 4.2 + 0.5, q, 0.7, 3.7, 0.7, 0x7d7488)
    }
    box(-8.3, 0.5, -14.8, 31.4, 8, 0.2, 0x35618c, 0x35618c, PLAIN, 0.4)
    box(-8.5, 0, -17, 35, 2.2, 0.2, 0x3f6a9a, 0x3f6a9a, PLAIN, 0.3)
    box(16, 0, 10, 1.4, 44, 1.4, 0xf0b030, 0xf0b030, PLAIN, 0.5)
    box(4, 42, 10, 44, 1, 1, 0xf0b030, 0xf0b030, PLAIN, 0.5)
    box(-12, 26, 10, 0.16, 16, 0.16, 0x2b2440)
    box(26, 39, 10, 4, 3, 2, 0x7d7488)
    box(16, 44, 10, 1, 1, 1, 0xff6d62, 0, LIGHT, 1)
  }
  // Rapid Route A stops in the middle of the 200 and 300 blocks.
  for (const [x, q] of [
    [-417, 1],
    [-580, -1],
  ]) {
    k.place(x, line(x) + q * 6.3, 0, height(x, line(x)) + 0.4)
    box(0, 0, 0, 18, 0.35, 2.8, 0xa79bb6)
    box(0, 3.2, q * 0.4, 15, 0.28, 2.6, 0x26407e)
    box(0, 0.4, q * 1.2, 15, 2.6, 0.1, 0x5a7ea8, 0x5a7ea8, PLAIN, 0.4)
    box(0, 3.02, 0, 14, 0.14, 0.3, 0xfff0d0, 0, LIGHT, 1)
    for (const u of [-7, -2.4, 2.4, 7])
      box(u, 0.4, q * 1.1, 0.2, 2.8, 0.2, 0xd7cfe6)
    box(8.6, 0.4, 0, 0.4, 4.2, 1, 0x26407e)
    box(8.85, 3.2, 0, 0.1, 0.9, 0.8, 0xffffff, 0, LIGHT, 0.9)
  }

  // --------------------------------------------------------------- furniture
  k.reset()
  for (let x = -214, n = 0; x > -1072; x -= 8, n++) {
    if (!open(x, 4)) continue
    for (const q of [-1, 1]) {
      const z = line(x) + q * 5.7,
        y = up(x, z) + 0.36,
        kind = (n + (q > 0 ? 2 : 0)) % 4
      if (abs(x + 417) < 11 && q > 0) continue
      // Nothing stands between the street and a board.
      if (q < 0 && (abs(x + 378) < 15 || abs(x + 690) < 15)) continue
      if (abs(x + 580) < 11 && q < 0) continue
      if (kind === 0) {
        // Street trees stay small so the shop fronts show.
        box(x, y, z, 1.5, 0.3, 1.5, 0x574d73, 0x3a6a52)
        k.tree(
          x,
          height(x, z) + 0.4,
          z,
          4.7 + rand() * 1.3,
          3 + floor(rand() * 5),
        )
      } else if (kind === 1) {
        // Lamps carry a banner for each block.
        box(x, y, z, 0.2, 4.6, 0.2, 0x2b2440)
        box(x, y + 4.6, z, 0.62, 0.8, 0.62, 0xffe5aa, 0x2b2440, LIGHT, 1)
        box(
          x,
          y + 2.5,
          z - q * 0.5,
          0.1,
          1.6,
          0.8,
          0xd8702e,
          0xd8702e,
          PLAIN,
          0.4,
        )
        box(x, y + 2, z - q * 0.5, 0.12, 0.45, 0.8, 0x6a3a2c)
      } else if (kind === 2) {
        box(x, y + 0.42, z, 2.2, 0.12, 0.6, 0xa9714e, 0xc08a5e)
        box(x, y + 0.5, z + q * 0.28, 2.2, 0.6, 0.1, 0xa9714e)
        for (const u of [-0.9, 0.9]) box(x + u, y, z, 0.14, 0.42, 0.5, 0x2b2440)
        // A planter spilling over beside it.
        ring(x - 2.4, y, z, 0.55, 0.8, 0.75, 0x9a8c90, 0x3a6a52, 9)
        for (let i = 0; i < 5; i++)
          box(
            x - 2.4 + (rand() - 0.5),
            y + 0.7,
            z + (rand() - 0.5),
            0.45,
            0.4 + rand() * 0.4,
            0.45,
            pick([0xe0384a, 0xf0509a, 0xffc531, 0x5fae72]),
          )
      } else {
        // Bikes locked to loops, a bin, a hydrant.
        for (let i = 0; i < 4; i++) {
          const u = x - 1.6 + i * 0.95
          box(u, y, z, 0.08, 0.86, 0.6, 0x8a86a0)
          for (const w of [-0.5, 0.5])
            box(u + 0.16, y + 0.08, z + w, 0.08, 0.6, 0.6, 0x2b2440)
          box(
            u + 0.16,
            y + 0.6,
            z,
            0.1,
            0.12,
            1.1,
            pick([0xe0384a, 0x5f9fd0, 0xffd166, 0x7fc0a8]),
          )
        }
        box(x + 2.9, y, z, 0.7, 1.1, 0.7, 0x2f5a4a)
        if (n % 8 === 3) {
          box(x + 4, y, z - q * 0.4, 0.34, 0.8, 0.34, 0xe0a526)
          box(x + 4, y + 0.45, z - q * 0.4, 0.6, 0.2, 0.2, 0xe0a526)
        }
      }
      // Strings of bulbs over the sidewalk on the walking blocks.
      if (x < FEET && kind === 1)
        for (let i = 0; i < 9; i++) {
          const u = i / 8,
            v = z + q * (FRONT - 5.7) * u
          box(
            x,
            y + 4.4 - sin(u * PI) * 0.8,
            v,
            0.2,
            0.2,
            0.2,
            pick([0xffe5aa, 0xffc49d]),
            0,
            LIGHT,
            1,
          )
        }
    }
  }
  // Signals and green street signs at the corners.
  for (const [, c, w] of corners)
    for (const q of [-1, 1]) {
      const x = c + q * (w + 3.4),
        z = line(x) + q * 5.4,
        y = up(x, z) + 0.36
      box(x, y, z, 0.24, 5.4, 0.24, 0x2b2440)
      // Short arms: a long one hangs right in front of the ride.
      box(x, y + 5, z - q * 0.9, 0.2, 0.2, 2, 0x2b2440)
      box(x, y + 3.7, z - q * 1.7, 0.44, 1.3, 0.44, 0x2b2440)
      box(
        x + q * 0.24,
        y + 3.85,
        z - q * 1.7,
        0.06,
        0.3,
        0.3,
        0x7fe0a0,
        0,
        LIGHT,
        1,
      )
      box(
        x,
        y + 2.9,
        z - q * 0.9,
        0.1,
        0.5,
        1.7,
        0x1f6a4c,
        0x1f6a4c,
        PLAIN,
        0.4,
      )
    }
  // The Brats beer garden: a fence, long tables, bulbs, and a dairy cow.
  {
    const x = -951,
      z = line(x) + FRONT + 7
    k.place(x, z, 0, height(x, z) + 0.3)
    box(0, 0, -6.6, 8.6, 1.3, 0.2, 0x6a3034)
    for (let i = 0; i < 4; i++) {
      box(
        -2.6 + (i % 2) * 4.6,
        0.7,
        -3 + floor(i / 2) * 5,
        3,
        0.12,
        1,
        0xa9714e,
      )
      for (const q of [-0.9, 0.9])
        box(
          -2.6 + (i % 2) * 4.6,
          0.4,
          -3 + floor(i / 2) * 5 + q,
          3,
          0.1,
          0.4,
          0xa9714e,
        )
    }
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 7; j++)
        box(
          -3.6 + j * 1.2,
          3.6 - sin((j / 6) * PI) * 0.6,
          -6 + i * 3,
          0.2,
          0.2,
          0.2,
          0xffe5aa,
          0,
          LIGHT,
          1,
        )
    box(3, 0.8, -5.4, 2, 0.9, 0.8, 0xffffff)
    for (const [u, v] of [
      [2.5, 0.2],
      [3.2, 0.5],
      [3.6, 0],
    ])
      box(u, 1 + v * 0.5, -5.82, 0.4, 0.4, 0.06, 0x18163c)
    box(1.8, 1.3, -5.4, 0.6, 0.6, 0.5, 0xffffff)
    for (const u of [2.3, 3.7])
      for (const v of [-0.3, 0.3]) box(u, 0, -5.4 + v, 0.2, 0.8, 0.2, 0xffffff)
  }
}
