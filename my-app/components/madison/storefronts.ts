// The ground floors off State Street: who is at each address, on the building
// that really has that address. Names and numbers follow the Downtown Madison
// Map & Guide for 2025-26 and later news of what opened and closed. A front is
// a couple of dozen flat pieces laid on the wall of a plain building.
import { SHOPLIT, tools, type Kit } from "./avenue"
import { listings } from "./listings"
import { drawn } from "./signboards"
import type { Trade } from "./trades"
type P2 = [number, number]
// Smooth, painted: no courses of brick. See the shader in engine.ts.
const BOARD = 246.5 / 239
const { hypot, atan2, min, max, round, floor } = Math

export type Venue = {
  // What the sign says, and the name in full.
  sign: string
  name: string
  // A spot on the sidewalk just outside.
  at: P2
  band: number
  ink?: number
  wide?: number
  // Cloth over the window: one color, or striped with cream.
  awning?: number
  striped?: boolean
  // The color round the windows.
  trim?: number
  // Tables outside behind a rail.
  patio?: number
  // A picture on a board over the sidewalk.
  icon?: string
  neon?: boolean
  // Which way its wall runs, where the wall is not on the map.
  turn?: number
  trade?: Trade
  // Which way the street is from it, as a heading.
  faces?: number
  address?: string
  // 1 stands proud of a canopy; 2 is a door on a front that is already built.
  how?: number
}
const W = 0xfff6e6,
  GOLD = 0xffd890
const v = (
  sign: string,
  name: string,
  x: number,
  z: number,
  band: number,
  ink = W,
  more: Partial<Venue> = {},
): Venue => ({ sign, name, at: [x, z], band, ink, ...more })
export const venues: Venue[] = [
  // University Avenue, north side
  v("FRESHFIN", "FreshFin Poke", -829, 160, 0x2f7f96, W, { icon: "fish" }),
  v("DGX", "DGX", -838, 160, 0xf0c03a, 0x2a2434),
  v("MUSE", "Muse Independent Styling", -857, 160, 0x4a3a5a, W),
  v("BILLS KEY SHOP", "Bill’s Key Shop", -891, 158, 0xc8a83a, 0x2a2434),
  // West Gilman
  v("CHEBA HUT", "Cheba Hut", -889, 126, 0x3f7a3f, GOLD, { icon: "sub" }),
  v(
    "FOUR STAR VIDEO",
    "Four Star Video Cooperative",
    -884,
    117,
    0x2f3f7a,
    GOLD,
  ),
  v("CHIN UP", "Chin Up", -905, 142, 0x8c2f34, W, { icon: "tumbler" }),
  v("BLUE LOTUS", "Blue Lotus Tattoo", -922, 138, 0x2f4f8a, 0xa8dcf0, {
    icon: "ink",
  }),
  v("FUGU", "Fugu Asian Fusion", -778, 21, 0x8c1f30, GOLD, { icon: "noodles" }),
  v("LOS GEMELOS", "Los Gemelos", -648, -131, 0x2f7a4a, W, { icon: "taco" }),
  v("MIZUNO SUSHI", "Mizuno Sushi", -657, -121, 0x2a2434, W, { icon: "sushi" }),
  // North Frances
  v("COMFORT FUEL", "Comfort Fuel", -944, 57, 0xc8641e, W),
  v("MAC AND CHEESE", "Custom Mac & Cheese Bar", -954, 58, 0xe0a526, 0x4a2430, {
    icon: "noodles",
  }),
  v("THE FLOWER SHOPPE", "The Flower Shoppe", -954, 68, 0x3f7a5a, W, {
    icon: "flower",
  }),
  v("HACHI", "Hachi Barber & Salon", -941, 132, 0x2a2434, W),
  // West Gorham, West Johnson, North Henry
  v("BROW BOUTIQUE", "The Brow Boutique", -562, -72, 0x9a5f7a, W),
  v("BROWNHOUSE", "Brownhouse", -553, -80, 0x4a3428, GOLD),
  v("NEW HERE COFFEE", "New Here Coffee", -657, 41, 0x2f4a44, W, {
    icon: "cup",
  }),
  v("AMISTO", "Amisto", -498, 32, 0x7a2f2c, GOLD, { patio: 0x7a2f2c }),
  v("ZODICA", "Zodica Perfumery", -391, -77, 0x5a3f7a, W, {
    awning: 0x7a4fa0,
    icon: "pearls",
  }),
  v("THE PLAZA", "The Plaza Tavern & Grill", -486, -37, 0x2a2434, 0xff6a5a, {
    neon: true,
    icon: "burger",
    wide: 11,
  }),
  v("FONTANA", "Fontana Sports", -432, 47, 0x2f5a3c, W, {
    icon: "pine",
    wide: 11,
  }),
  // West Washington, West Mifflin, South Carroll
  v("CASETTA", "Casetta Kitchen & Counter", -205, 174, 0x2f4a6a, W, {
    icon: "sub",
  }),
  v("BARRIQUES", "Barriques Coffee Trader", -112, 130, 0x5a2f34, GOLD, {
    icon: "cup",
    patio: 0x5a2f34,
  }),
  v("COOPERS TAVERN", "The Coopers Tavern", -122, -72, 0x2f3a34, GOLD, {
    icon: "pint",
    patio: 0x2f3a34,
    wide: 11,
  }),
  v("TOWN BANK", "Town Bank", -110, -84, 0x2f4a6a, W, { wide: 10 }),
  v("FROMAGINATION", "Fromagination", -84, 113, 0xe0b04a, 0x4a2c24, {
    icon: "cheese",
    awning: 0xe0b04a,
    striped: true,
  }),
  v("CINEMA HAIR", "Cinema Hair Studio", -78, 119, 0x2a2434, W),
  v("PARK HOTEL", "Park Hotel", -44, 158, 0x4a3a34, GOLD, { wide: 14 }),
  // North of the Square
  v("DRAPER BROTHERS", "Draper Brothers Chophouse", -10, -184, 0x3a2a28, GOLD, {
    wide: 10,
  }),
  v("LAKE CITY BOOKS", "Lake City Books", -13, -194, 0x2f4a5a, W, {
    icon: "pencil",
  }),
  v("BRADBURYS", "Bradbury’s Coffee", -4, -222, 0x7a3a2c, W, {
    icon: "cup",
    patio: 0x7a3a2c,
  }),
  v("BARTELL", "Bartell Theatre", 16, -187, 0x7a1f34, GOLD, {
    icon: "masks",
    wide: 11,
  }),
  v("HERITAGE", "Heritage Tavern", 27, -195, 0x34402f, GOLD, { wide: 9 }),
  // North and South Pinckney
  v("THE OLD FASHIONED", "The Old Fashioned", 54, -140, 0x1a2434, 0xf2dfb0, {
    trim: 0x1a2434,
    patio: 0x1a2434,
    wide: 16,
    icon: "tumbler",
  }),
  v("JUICY ORGANICS", "Juicy Organics", 68, -126, 0x3f8a3c, W, {
    icon: "juice",
  }),
  v("GRAZE", "Graze", 121, -74, 0x4a5a34, W, { wide: 11, patio: 0x4a5a34 }),
  v("COLECTIVO", "Colectivo Coffee", 141, -52, 0x2b2440, 0xffc24a, {
    icon: "cup",
    patio: 0x2b2440,
  }),
  v("SETTLE DOWN", "Settle Down Tavern", 217, 27, 0x3a2420, 0xff8f6a, {
    neon: true,
  }),
  v("MERCHANT", "Merchant", 229, 38, 0x2a3440, GOLD, {
    icon: "tumbler",
    wide: 10,
  }),
  v("MARIGOLD", "Marigold Kitchen", 201, 34, 0xe0a030, 0x4a2c24, {
    icon: "sun",
    patio: 0xe0a030,
  }),
  v("PURE GREEN", "Pure Green", 283, 122, 0x3f8a4c, W, { icon: "juice" }),
  v("EMBASSY SUITES", "Embassy Suites", 300, 114, 0x2f3f5a, W, { wide: 14 }),
  v("DELMONICOS", "Johnny Delmonico’s", 206, 42, 0x2a2434, GOLD, { wide: 13 }),
  // West and East Main
  v("GENNAS", "Genna’s Lounge", -22, 213, 0x1f4a3c, GOLD, {
    awning: 0x1f4a3c,
    trim: 0x1f4a3c,
    wide: 8,
  }),
  v("SHAMROCK", "The Shamrock Bar & Grille", -40, 230, 0x2f5f4a, W, {
    icon: "clover",
  }),
  v("PARADISE", "Paradise Lounge", -47.5, 240, 0x5a5a48, 0xff6a5a, {
    neon: true,
    trim: 0x8a8468,
  }),
  v("GAMMA RAY", "Gamma Ray Bar", -55.5, 247, 0x3a2a5a, 0x7fe8ff, {
    neon: true,
  }),
  v("CANDINAS", "Candinas Chocolatier", 76, 116, 0x4a2c24, W, { icon: "bar" }),
  v("WONDERSTATE", "Wonderstate Coffee", 56, 135, 0xd8a03a, 0x2a2434, {
    icon: "sun",
  }),
  v("STARBUCKS", "Starbucks", 112, 84, 0x1f5a44, W, { icon: "cup" }),
  v("WALGREENS", "Walgreens", 120, 76, 0xb8283a, W, { wide: 10 }),
  v("PARK BANK", "Park Bank", 131, 66, 0x2f4a3c, W, { wide: 10 }),
  v("BELAIR CANTINA", "BelAir Cantina", 111, 95, 0xc8641e, W, {
    icon: "taco",
    patio: 0xc8641e,
    wide: 11,
  }),
  v("MADURO", "Maduro Cigar Bar", 215, -17, 0x3a2a24, GOLD, { wide: 7 }),
  v("THE RIGBY", "The Rigby Pub & Grill", 223, -25, 0x2f3f7a, W, { wide: 8 }),
  v("ARGUS", "Argus Bar & Grille", 232, -34, 0x5a2430, GOLD, { wide: 8 }),
  // King Street
  v("LUCILLE", "Lucille", 224, 13, 0x4a4650, W, {
    icon: "pizza",
    patio: 0x4a4650,
    wide: 15,
  }),
  v("ANCORA", "Ancora Coffee & Tea", 238, 13, 0x3a3440, W, { icon: "cup" }),
  v("OZ BY OZ", "Oz by Oz", 246, 13, 0x2f5a5a, GOLD, { wide: 6 }),
  v("MAJESTIC", "The Majestic Theatre", 257, 13, 0x7a1f2c, GOLD, {
    neon: true,
    wide: 10,
    trim: 0x5a1f2c,
    awning: 0x7a1f2c,
  }),
  v("GOOD NEWS", "Good News Ice Cream", 268, 13, 0xf0a0b0, 0x4a2430, {
    icon: "cone",
    wide: 6,
  }),
  v("JALISCO", "Jalisco Cocina Mexicana", 213, -2, 0x2f7a4a, GOLD, {
    icon: "taco",
    patio: 0x2f7a4a,
  }),
  v("PLAIN SPOKE", "Plain Spoke Cocktail Co.", 222, -2, 0x2a3a4a, W, {
    wide: 7,
  }),
  v("YOUNG BLOOD", "Young Blood Beer Co.", 231, -2, 0xb8283a, W, {
    icon: "pint",
  }),
  v("WOOFS", "Woof’s", 240, -2, 0x2f5fa0, W, { wide: 7 }),
  v("DVINO", "D’Vino", 249, -2, 0x5a1f34, GOLD, { icon: "wine" }),
  v("GREAT DANE", "The Great Dane Pub & Brewing Co.", 274, 68, 0x2a2434, GOLD, {
    icon: "pint",
    trim: 0x4a3028,
    wide: 15,
  }),
  // By hand, because State Street's own shops stand where the map has one block.
  v("MOON BAR", "Moon Bar", -661.3, 20.1, 0x1c1c26, W, {
    turn: 2.4,
    wide: 13,
    trim: 0x1c1c26,
    awning: 0x24242e,
    icon: "moon",
  }),
  // East Wilson, and King Boulevard
  v("ESCAPE THIS", "Escape This", 329, 135, 0x4a2f6a, 0xffcf8a, { wide: 8 }),
  v("OSTERIA PAPAVERO", "Osteria Papavero", 341, 124, 0x7a2430, GOLD, {
    icon: "wine",
    patio: 0x7a2430,
    wide: 10,
  }),
  v("SO SIMPLE", "So Simple Shop", 365, 100, 0x6a8a7a, W, { icon: "shirt" }),
  v("MILIOS", "Milio’s Sandwiches", 91, 120, 0xc8303a, W, { icon: "sub" }),
  v("LAW LIBRARY", "Wisconsin State Law Library", 101, 132, 0x3a4458, W, {
    wide: 12,
  }),
  v("JOHNSON BANK", "Johnson Bank", 161, 140, 0x2f4a6a, W, { wide: 11 }),
  v("MUNICIPAL BUILDING", "Madison Municipal Building", 212, 186, 0x6a5a48, W, {
    wide: 15,
  }),
  // South Carroll and South Hamilton
  v("LEOPOLD MENS", "Leopold Men’s Salon", 6, 212, 0x2a2434, GOLD),
  v("BOULDERS", "Boulders Climbing Gym", 30, 212, 0x2f6a8a, W, { wide: 11 }),
  v("CANTEEN", "Canteen", 2, 184, 0xc84a2c, W, {
    icon: "taco",
    patio: 0xc84a2c,
    wide: 10,
  }),
  v("TORNADO", "Tornado Steak House", -11, 190, 0x5a1f28, GOLD, {
    neon: true,
    wide: 9,
  }),
  // The Mifflin Street side of the Square
  v("SOLS", "Sol’s on the Square", 30, -217, 0xe0a030, 0x4a2430, {
    icon: "noodles",
  }),
  v("GOTHAM BAGELS", "Gotham New York Bagels", 14, -192, 0x2f3f7a, W, {
    icon: "ring",
  }),
  v("ENO VINO", "Eno Vino, at the AC Hotel", 86, -248, 0x3a2430, GOLD, {
    icon: "wine",
    wide: 11,
  }),
  v("TUTTO", "Tutto", -109, -83, 0x9a5f7a, W),
  v("CENTO", "Cento Ristorante", -250, 52, 0x7a2f2c, GOLD, {
    icon: "wine",
    patio: 0x7a2f2c,
    wide: 10,
  }),
  v("THE IVORY ROOM", "The Ivory Room Piano Bar", -240, 42, 0x2a2434, W, {
    neon: true,
  }),
  // Regent Street
  v("BUTTERBIRD", "Butterbird Chicken & Bar", -1716, 768, 0xf0b83a, 0x7a2430, {
    icon: "sub",
    wide: 12,
    patio: 0xf0b83a,
  }),
  v("STELLAS BAKERY", "Stella’s Bakery", -1777, 790, 0xb8283a, W, {
    icon: "bar",
    wide: 9,
    patio: 0xb8283a,
  }),
  v("INDIE COFFEE", "Indie Coffee", -1788, 789, 0x3f6a5a, GOLD, {
    icon: "cup",
    wide: 9,
  }),
  v("FABIOLAS", "Fabiola’s Spaghetti House & Deli", -1892, 801, 0x2f6a44, W, {
    icon: "noodles",
    wide: 10,
  }),
  v("NAMS NOODLE", "Nam’s Noodle", -1912, 766, 0xc8641e, W, {
    icon: "noodles",
    wide: 9,
  }),
  v("GREENBUSH BAKERY", "Greenbush Bakery", -2047, 760, 0x2f8a5c, 0xffd84a, {
    icon: "ring",
    wide: 9,
  }),
  v("LEOPOLDS", "Leopold’s Books Bar Caffè", -1905, 802, 0x2f4a4a, GOLD, {
    icon: "pencil",
    wide: 11,
    patio: 0x2f4a4a,
  }),
  v("BUDGET BICYCLE", "Budget Bicycle Center", -1792, 765, 0x2f4a9a, W, {
    icon: "ring",
    wide: 12,
  }),
  v("BUDGET SERVICE", "Budget Bicycle, repairs", -1656, 755, 0x2f4a9a, W, {
    wide: 11,
  }),
  v(
    "USED BICYCLES",
    "Budget Bicycle, used and vintage",
    -1406,
    772,
    0x2f4a9a,
    GOLD,
    {
      wide: 11,
    },
  ),
  v("GREENBUSH BAR", "Greenbush Bar", -1386, 772, 0x7a2f2c, GOLD, {
    icon: "pizza",
    wide: 8,
  }),
  // A hotel until 2020; apartments now.
  v("STADIUM LOFTS", "Stadium Lofts", -2312, 778.4, 0xb8243a, W, {
    wide: 13,
    turn: 0,
  }),
  v("MICKIES", "Mickies Dairy Bar", -2359.5, 805, 0xd88a8a, 0x7a1f2c, {
    wide: 10,
    trim: 0xd8a098,
  }),
  ...listings.map(
    ([sign, name, x, z, faces, trade, band, address, icon, ink, how]): Venue =>
      v(sign, name, x, z, band, ink, {
        trade,
        faces,
        how,
        address,
        icon,
        wide: trade === "hotel" ? 12 : trade === "grocery" ? 10 : 7.5,
        // The ones with a drink in front of them get tables outside.
        patio: icon === "pint" || icon === "cup" ? band : undefined,
        neon: trade === "bar" && ink === 0x7fe8ff,
      }),
  ),
]
// Where each one ended up and which way it faces, once the city is built.
// scripts/sills writes these down for the doors.
export const spotOf = new Map<string, [number, number, number]>()
// Any with no wall near enough to hang on.
export const missed: string[] = []

export function buildStorefronts(k: Kit, plans: P2[][], extra: P2[][]) {
  const { PLAIN, LIGHT, height, quad, box, ring, rand } = k
  const { sign } = tools(k)
  const all = [...plans, ...extra]
  // Every front goes to the nearest wall, then the ones on each wall make room
  // for each other.
  type Set = { v: Venue; s: number; w: number }
  const walls = new Map<string, { a: P2; b: P2; l: number; on: Set[] }>()
  for (const v of venues) {
    if (v.how === 2) {
      const a = v.faces!
      spotOf.set(v.sign, [
        v.at[0] + Math.sin(a) * 1.7,
        v.at[1] + Math.cos(a) * 1.7,
        a,
      ])
      continue
    }
    if (v.turn !== undefined) {
      front(v, v.at[0], v.at[1], v.turn, v.wide ?? 8)
      continue
    }
    const [x, z] = v.at,
      asked = v.faces !== undefined
    type Hold = { a: P2; b: P2; l: number; s: number; key: string; far: number }
    const near: Hold[] = []
    all.forEach((p, i) => {
      if (!p || abs2(p[0][0] - x, p[0][1] - z) > 25000) return
      let area = 0
      p.forEach(([a, b], j) => {
        const [c, d] = p[(j + 1) % p.length]
        area += a * d - c * b
      })
      p.forEach((q, j) => {
        let a = q,
          b = p[(j + 1) % p.length]
        if (area < 0) [a, b] = [b, a]
        const l = hypot(b[0] - a[0], b[1] - a[1])
        if (l < 4) return
        const dx = (b[0] - a[0]) / l,
          dz = (b[1] - a[1]) / l,
          s = (x - a[0]) * dx + (z - a[1]) * dz,
          t = min(l, max(0, s)),
          far = hypot(x - a[0] - dx * t, z - a[1] - dz * t),
          // Only from the outside.
          out = (x - a[0]) * dz - (z - a[1]) * dx
        if (out < -0.5 || far > (asked ? 26 : 12)) return
        // An address looks out on its own street.
        const turned = asked
          ? dz * Math.sin(v.faces!) - dx * Math.cos(v.faces!)
          : 1
        if (turned < 0.4) return
        near.push({
          a,
          b,
          l,
          s: t,
          key: i + ":" + j,
          far: far + (1 - turned) * 14,
        })
      })
    })
    near.sort((p, q) => p.far - q.far)
    // The nearest wall with room left on it.
    const hold = near.find(
      ({ key, l }) =>
        !asked || ((walls.get(key)?.on.length ?? 0) + 1) * 4.2 <= l,
    )
    if (!hold) {
      missed.push(v.name)
      continue
    }
    const wall = walls.get(hold.key) ?? {
      a: hold.a,
      b: hold.b,
      l: hold.l,
      on: [],
    }
    wall.on.push({ v, s: hold.s, w: min(hold.l - 0.6, v.wide ?? 8) })
    walls.set(hold.key, wall)
  }
  walls.forEach(({ a, b, l, on }) => {
    on.sort((p, q) => p.s - q.s)
    const sum = on.reduce((n, o) => n + o.w, 0),
      fit = min(1, (l - 0.4) / sum)
    let from = 0.2
    on.forEach((o, i) => {
      o.w *= fit
      const rest = on.slice(i + 1).reduce((n, q) => n + q.w * fit, 0)
      o.s = min(l - 0.2 - rest - o.w / 2, max(from + o.w / 2, o.s))
      from = o.s + o.w / 2 + 0.05
      const u = o.s / l,
        x = a[0] + (b[0] - a[0]) * u,
        z = a[1] + (b[1] - a[1]) * u,
        turn = atan2(b[1] - a[1], b[0] - a[0])
      front(o.v, x, z, turn, o.w)
    })
  })
  // Local x runs along the wall and the street is on the side of -z. Somebody
  // reading the sign has x running to their left.
  function front(v: Venue, x: number, z: number, turn: number, w: number) {
    const nx = Math.sin(turn),
      nz = -Math.cos(turn)
    spotOf.set(v.sign, [x + nx * 1.7, z + nz * 1.7, atan2(nx, nz)])
    const proud = v.how ? 1.5 : 0.2
    k.place(
      x + nx * proud,
      z + nz * proud,
      turn,
      max(height(x, z), height(x + nx * 2, z + nz * 2)) + 0.1,
    )
    const trim = v.trim ?? 0x3a3440,
      flat = (
        x0: number,
        x1: number,
        y0: number,
        y1: number,
        out: number,
        rgb: number,
        kind = PLAIN,
        glow = 0.1,
      ) =>
        quad(
          [x1, y0, -out],
          [x0, y0, -out],
          [x0, y1, -out],
          [x1, y1, -out],
          rgb,
          kind,
          glow,
        ),
      h = w / 2,
      n = v.sign.length,
      px = min(0.18, (w - 0.8) / (n * 4)),
      tall = px * 6 + 0.44,
      by = 3.12
    // The wall behind it all, then glass between posts with a door in it.
    box(
      0,
      -1.4,
      proud / 2 - 0.04,
      w,
      by + tall + 1.5,
      0.2 + proud,
      trim,
      trim,
      PLAIN,
      0.06,
    )
    const bays = max(2, round(w / 2.4)),
      bw = (w - 0.5) / bays,
      door = floor(bays / 2)
    for (let i = 0; i < bays; i++) {
      const a = -h + 0.25 + i * bw + 0.12,
        b = a + bw - 0.24,
        lit = rand() < 0.8,
        c = lit ? [0xffd9a0, 0xffe6bc, 0xffca8a][i % 3] : 0x46587a
      flat(
        a,
        b,
        i === door ? 0.12 : 0.62,
        3,
        0.2,
        c,
        lit ? LIGHT : PLAIN,
        SHOPLIT,
      )
      if (i === door) {
        flat(a, a + 0.14, 0.1, 3, 0.23, trim)
        flat(b - 0.14, b, 0.1, 3, 0.23, trim)
        flat(a, b, 2.3, 2.42, 0.23, trim)
        flat((a + b) / 2 + 0.3, (a + b) / 2 + 0.4, 0.95, 1.5, 0.25, 0xe0c890)
      } else {
        flat(a, b, 2.3, 2.38, 0.22, trim)
        // Something in the window.
        flat(a + 0.2, a + 0.2 + bw * 0.3, 0.62, 1.1, 0.215, v.band)
      }
    }
    box(0, by, -0.32, w, tall, 0.34, v.band, v.band, PLAIN, 0.3, BOARD)
    const mark = v.icon && w > n * 4 * px + 2.6 ? tall : 0
    sign(v.sign, mark / 2, by + 0.22, -0.52, px, v.ink ?? W, [-1, 0], LIGHT, 1)
    if (v.neon)
      for (const y of [by, by + tall - 0.08])
        flat(-h + 0.1, h - 0.1, y, y + 0.08, 0.52, v.ink ?? W, LIGHT, 1)
    if (v.icon) {
      // Its picture on a board that hangs over the sidewalk.
      const u = h - 0.5,
        y = by + tall + 0.3,
        p = 0.12
      box(u, y + 1.3, -0.9, 0.07, 0.07, 1.6, 0x2b2440)
      box(u, y, -1.15, 0.12, 1.24, 1.24, 0xf2e4cc, 0xf2e4cc, PLAIN, 0.3)
      for (const q of [-1, 1])
        drawn(v.icon).forEach(([row, at, long, rgb]) => {
          const a = -1.15 + q * (at - 4.5) * p,
            b = a + q * long * p,
            t = y + 0.08 + (9 - row) * p
          quad(
            [u + q * 0.075, t - p, a],
            [u + q * 0.075, t - p, b],
            [u + q * 0.075, t, b],
            [u + q * 0.075, t, a],
            rgb,
            PLAIN,
            0.6,
          )
        })
    }
    if (v.awning !== undefined) {
      const many = v.striped ? round(w / 0.8) : 1
      for (let i = 0; i < many; i++) {
        const a = -h + 0.1 + ((w - 0.2) * i) / many,
          b = a + (w - 0.2) / many,
          c = i % 2 ? 0xf0e6d4 : v.awning
        quad(
          [b, 2.6, -1.7],
          [a, 2.6, -1.7],
          [a, 3.25, -0.5],
          [b, 3.25, -0.5],
          c,
        )
        flat(a, b, 2.35, 2.62, 1.7, c)
      }
    }
    if (v.patio !== undefined) {
      // A rail either side of the way in, and tables behind it.
      for (const q of [-1, 1]) {
        const a = 1.1,
          b = h - 0.2,
          m = (q * (a + b)) / 2
        if (b - a < 1.4) continue
        box(m, 0.2, -3, b - a, 0.7, 0.07, v.patio, v.patio, PLAIN, 0.2)
        for (const u of [a, b]) box(q * u, 0, -3, 0.08, 1.05, 0.08, 0xc4bcd0)
        box(m, 0.68, -1.9, 0.95, 0.07, 0.95, 0xd7cfe6)
        box(m, 0, -1.9, 0.1, 0.7, 0.1, 0x2b2440)
        for (const s of [-1, 1])
          box(m + s * 0.86, 0, -1.9, 0.44, 0.44, 0.44, 0x4a4458, 0x6a6478)
        if (w > 9) {
          box(m, 0.7, -1.9, 0.07, 1.5, 0.07, 0xd7cfe6)
          ring(m, 2.1, -1.9, 1.3, 0.05, 0.5, v.patio, 0, 8, PLAIN, 0.3)
        }
      }
    }
    k.reset()
  }
}
const abs2 = (a: number, b: number) => a * a + b * b
