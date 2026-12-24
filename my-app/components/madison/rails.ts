// The real railroad through town: in from the west beside Campus Drive, past
// Union South and over Park Street, behind the Kohl Center, across West
// Washington at the old Milwaukee Road depot, under Monona Terrace, over the
// Blair Street crossing and out through the east side, with the sidings, the
// spurs and the line south over the bay. From the City of Madison's railroad
// layer, checked against the aerial photograph. Metres from the Capitol.
import { tools, type Kit } from "./avenue"
import { curve, DRIVE, type Street } from "./streets"
const { hypot, min, max, abs, floor, atan2 } = Math
type P2 = [number, number]
type V = [number, number, number]
// prettier-ignore
const main = [
  -3597, 157, -3470, 148, -3308, 131, -3184, 111, -3072, 89, -2996, 73, -2912, 62, -2750, 46,
  -2663, 42, -2582, 39, -2540, 33.5, -2488, 33, -2450, 37, -2410, 47, -2383, 56, -2340, 73,
  -2305, 93, -2275, 105.5, -2245, 119, -2220, 134, -2200, 151, -2182, 164, -2152, 175,
  -2117, 187, -2062, 213, -2024, 229, -1948, 264, -1857, 307, -1760, 352, -1670, 395,
  -1571, 441, -1517, 466, -1422, 509, -1324, 554, -1233, 592, -1142, 629, -1041, 673,
  -955, 709, -833, 761, -781, 785, -743, 806, -703, 834, -673, 857, -646, 881, -613, 896,
  -571, 904, -510, 909, -457, 907, -407, 897, -341, 875, -290, 851, -249, 823, -160, 749,
  -77, 673, 6, 594, 66, 537, 170, 424, 400, 179, 511, 73, 555, 25, 589, -18, 626, -75,
  651, -120, 696, -210, 725, -251, 767, -301, 840, -369, 1005, -533, 1110, -636, 1283, -800,
  1397, -910, 1456, -977, 1513, -1058, 1557, -1139, 1580, -1184, 1629, -1252, 1695, -1318,
]
// prettier-ignore
const others = [
  // The passing track beside Campus Drive, and the one past the Kohl Center.
  [-3470, 148, -3440, 151, -3308, 136, -3184, 116, -3072, 94, -2996, 78, -2912, 67, -2750, 51, -2663, 47, -2590, 42, -2560, 36],
  [-1340, 547, -1318, 551, -1233, 587.4, -1142, 624.4, -1041, 668.4, -970, 698, -940, 715],
  // Three spurs that end short of Park Street.
  [-1520, 464, -1487, 472, -1458, 482, -1421, 498, -1392, 509],
  [-1487, 472, -1455, 480, -1420, 492, -1392, 503],
  [-1455, 480, -1420, 489, -1392, 497],
  // South from the junction by the bay, and the old line over the causeway.
  [-646, 881, -598, 941, -490, 1105],
  [6, 594, -27, 645, -64, 696, -109, 762, -137, 811, -151, 840, -175, 897, -196, 964, -218, 1064, -225, 1095],
  // The yard east of Livingston Street.
  [1616, -1321, 1604, -1289, 1589, -1255, 1559, -1200, 1523, -1150, 1499, -1121, 1424, -1048, 1316, -944, 1210, -845, 1154, -791, 1112, -752, 1085, -727, 1035, -673, 1011, -645, 983, -623, 954, -597, 930, -564, 918, -552, 885, -525, 852, -503],
  [954, -593, 930, -558, 894, -518, 860, -492],
  // Where the depot keeps its old passenger cars.
  [-952, 703, -833, 753.5, -800, 768],
]
export const STEP = 4
// A point every four metres, with the corners eased.
export function laid(flat: number[]): P2[] {
  const pts: P2[] = []
  for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]])
  const l = curve(pts),
    out: P2[] = [l[0]]
  let left = STEP
  for (let i = 1; i < l.length; i++) {
    let [a, b] = l[i - 1]
    const [c, d] = l[i]
    let far = hypot(c - a, d - b)
    while (far >= left) {
      a += ((c - a) * left) / far
      b += ((d - b) * left) / far
      far -= left
      out.push([a, b])
      left = STEP
    }
    left -= far
  }
  return out
}
export const MAIN = laid(main)
const OTHERS = others.map(laid)

// Whether something would stand on the tracks.
let taken: Set<number> | null = null
export function onTracks(x: number, z: number) {
  const id = (u: number, v: number) => floor(u / 4) * 4096 + floor(v / 4)
  taken ??= new Set(
    [MAIN, ...OTHERS].flatMap((l) =>
      l.flatMap(([a, b]) =>
        [-3.4, 0, 3.4].flatMap((u) =>
          [-3.4, 0, 3.4].map((v) => id(a + u, b + v)),
        ),
      ),
    ),
  )
  return taken.has(id(x, z))
}

// The line goes over Park Street on a bridge, so the ground climbs to it on
// both sides and the street runs through the gap.
export const BRIDGE = { x0: -1376, x1: -1333 }
const HIGH = 5.6,
  climb = (x: number) => {
    const t = max(
      0,
      min(1, x < -1354 ? (x + 1606) / 226 : 1 - (x + 1330) / 232),
    )
    return HIGH * t * t * (3 - 2 * t)
  },
  through = (x: number, z: number) =>
    x > BRIDGE.x0 && x < BRIDGE.x1 && z > 470 && z < 600
// What level.ts needs to grade the ground under it all.
export const beds = (): Street[] =>
  [main, ...others].map((flat) => {
    const line: P2[] = []
    for (let i = 0; i < flat.length; i += 2) line.push([flat[i], flat[i + 1]])
    return {
      half: 4,
      kind: 0,
      mark: DRIVE,
      line,
      flat: 6,
      raise: (x: number, z: number) =>
        x > -1606 && x < -1098 && z > 400 ? climb(x) : 0,
      gap: through,
    }
  })
// Everywhere a street crosses at grade.
export type Crossing = {
  x: number
  z: number
  // The way the track runs, the way the street does, and how wide it is.
  u: P2
  v: P2
  half: number
  // How far along the track the roadway reaches, either side.
  long: number
  main: boolean
}
export function crossings(streets: Street[]): Crossing[] {
  const out: Crossing[] = [],
    lines = streets
      .filter((s) => s.kind < 3 && s.half > 2.2)
      .map((s) => ({ half: s.half, line: curve(s.line) }))
  ;[MAIN, ...OTHERS].forEach((t, n) => {
    for (const { half, line } of lines)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1],
          [c, d] = line[i]
        for (let k = 4; k < t.length; k += 4) {
          const [e, f] = t[k - 4],
            [g, h] = t[k]
          if (
            max(e, g) < min(a, c) ||
            min(e, g) > max(a, c) ||
            max(f, h) < min(b, d) ||
            min(f, h) > max(b, d)
          )
            continue
          const ux = g - e,
            uz = h - f,
            vx = c - a,
            vz = d - b,
            w = ux * vz - uz * vx
          if (!w) continue
          const p = ((a - e) * vz - (b - f) * vx) / w,
            q = ((a - e) * uz - (b - f) * ux) / w
          if (p < 0 || p > 1 || q < 0 || q > 1) continue
          const x = e + ux * p,
            z = f + uz * p
          if (through(x, z)) continue
          const l = hypot(ux, uz),
            m = hypot(vx, vz),
            across = max(0.32, abs(w) / l / m)
          out.push({
            x,
            z,
            u: [ux / l, uz / l],
            v: [vx / m, vz / m],
            half,
            long: (half + 1.6) / across,
            main: !n,
          })
        }
      }
  })
  // One where two pieces of a street meet on the rails.
  return out.filter((c, i) =>
    out
      .slice(0, i)
      .every((o) => o.main !== c.main || hypot(o.x - c.x, o.z - c.z) > 9),
  )
}
const TOP = 0.34
// How high the rails are at each point of a line, in the world's own metres.
export function profile(
  line: P2[],
  height: (x: number, z: number) => number,
  over: Crossing[],
): Float32Array {
  const n = line.length
  let y = Float32Array.from(line, ([x, z]) =>
    through(x, z) ? NaN : max(0.3, height(x, z)),
  )
  // Straight across the bridge.
  for (let i = 0; i < n; i++)
    if (y[i] !== y[i]) {
      let j = i
      while (j < n && y[j] !== y[j]) j++
      const a = i ? y[i - 1] : y[j],
        b = j < n ? y[j] : a
      for (let k = i; k < j; k++)
        y[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1)
      i = j
    }
  for (let k = 0; k < 8; k++)
    y = y.map((v, i) =>
      i && i < n - 1 ? (y[i - 1] + v * 2 + y[i + 1]) / 4 : v,
    )
  // Up on its ballast, and down to the road where there is one.
  return y.map((v, i) => {
    let near = 1e9
    for (const c of over)
      near = min(near, hypot(line[i][0] - c.x, line[i][1] - c.z) - c.long)
    const t = max(0, min(1, near / 14))
    return v + 0.05 + (TOP - 0.05) * t * t * (3 - 2 * t)
  })
}

export function buildRails(k: Kit, streets: Street[]) {
  const { PLAIN, LIGHT, PAVE, LIFT, rand, height, quad, box } = k,
    { pick } = tools(k),
    every = crossings(streets)
  k.reset()
  const stone = [0x8b8193, 0x857b8e, 0x91879a],
    tie = [0x4f4148, 0x57474c, 0x493c44],
    steel = 0xcfc8dc,
    panel = 0x9b93a6,
    iron = 0x2b2440
  for (const line of [MAIN, ...OTHERS]) {
    const y = profile(line, height, every),
      n = line.length
    // The way it heads at each point, so the pieces meet.
    const side = line.map((_, i): P2 => {
        const [a, b] = line[max(0, i - 1)],
          [c, d] = line[min(n - 1, i + 1)],
          l = hypot(c - a, d - b) || 1
        return [-(d - b) / l, (c - a) / l]
      }),
      at = (i: number, off: number, up: number): V => [
        line[i][0] + side[i][0] * off,
        (y[i] + up) / LIFT,
        line[i][1] + side[i][1] * off,
      ],
      strip = (
        i: number,
        a: number,
        ya: number,
        b: number,
        yb: number,
        rgb: number,
        kind = PLAIN,
        glow = 0.1,
      ) =>
        quad(
          at(i - 1, b, yb),
          at(i, b, yb),
          at(i, a, ya),
          at(i - 1, a, ya),
          rgb,
          kind,
          glow,
        )
    for (let i = 1; i < n; i++) {
      const x = (line[i][0] + line[i - 1][0]) / 2,
        z = (line[i][1] + line[i - 1][1]) / 2,
        road = every.some((c) => hypot(x - c.x, z - c.z) < c.long),
        deck = through(x, z)
      if (road) strip(i, -2, -0.02, 2, -0.02, panel, PAVE)
      else if (deck) {
        // A steel girder bridge with a timber deck.
        strip(i, -2.3, -0.05, 2.3, -0.05, 0x6b5a60, PAVE)
        for (const q of [-1, 1]) {
          strip(i, q * 2.3 - 0.01, 0.9, q * 2.3 + 0.01, -0.95, 0x55637a)
          strip(i, q * 2.3 + 0.01, -0.95, q * 2.3 - 0.01, 0.9, 0x4a566c)
          strip(i, q * 2.3 - 0.2, 0.92, q * 2.3 + 0.2, 0.92, 0x7d8ba2)
        }
        strip(i, 2.3, -0.9, -2.3, -0.9, 0x3a4256)
      } else {
        const s = pick(stone)
        strip(i, -1.75, -0.12, 1.75, -0.12, s, PAVE)
        strip(i, -2.9, -1.15, -1.75, -0.12, s)
        strip(i, 1.75, -0.12, 2.9, -1.15, s)
      }
      if (!road)
        for (let t = 0; t < 4; t++) {
          const f = (t + 0.5) / 4,
            g = 0.12 / STEP,
            p = (q: number, v: number): V => {
              const a = at(i - 1, v, -0.07),
                b = at(i, v, -0.07)
              return [
                a[0] + (b[0] - a[0]) * q,
                a[1] + (b[1] - a[1]) * q,
                a[2] + (b[2] - a[2]) * q,
              ]
            }
          quad(
            p(f - g, 1.3),
            p(f + g, 1.3),
            p(f + g, -1.3),
            p(f - g, -1.3),
            pick(tie),
            PLAIN,
            0.08,
          )
        }
      for (const q of [-0.72, 0.72]) {
        const h = road ? 0.02 : 0.1
        strip(i, q - 0.06, h, q + 0.06, h, steel, PLAIN, 0.3)
        if (road) continue
        strip(i, q - 0.061, -0.08, q - 0.06, h, 0x6e5f68)
        strip(i, q + 0.06, h, q + 0.061, -0.08, 0x6e5f68)
      }
    }
    // Stops at the end of the spurs.
    if (line[n - 1][0] < -1300 && line[n - 1][0] > -1400 && line !== MAIN) {
      const [a, b, c] = at(n - 1, 0, 0)
      box(a, b, c, 0.5, 0.9, 2.4, 0xc5203a, 0xe6def2)
    }
  }
  // The street runs between two concrete walls under the bridge, and the path
  // for bikes has a deck of its own beside the rails.
  {
    const y = profile(MAIN, height, every),
      i0 = MAIN.findIndex(([x]) => x > BRIDGE.x0),
      i1 = MAIN.findIndex(([x]) => x > BRIDGE.x1)
    for (const i of [i0, i1]) {
      const [x, z] = MAIN[i],
        [a, b] = MAIN[i - 1],
        turn = atan2(z - b, x - a),
        ground = height(i === i0 ? BRIDGE.x0 + 8 : BRIDGE.x1 - 8, z)
      k.place(x, z, turn, ground)
      const tall = (y[i] - ground) / LIFT
      box(0, -1, 3, 1.4, tall + 0.4, 30, 0xb7adc2, 0xc9c0d2)
    }
    k.reset()
    for (let i = i0 + 1; i <= i1; i++) {
      const p = (j: number, off: number, up: number): V => {
        const [a, b] = MAIN[max(0, j - 1)],
          [c, d] = MAIN[j + 1],
          l = hypot(c - a, d - b)
        return [
          MAIN[j][0] - ((d - b) / l) * off,
          (y[j] + up) / LIFT,
          MAIN[j][1] + ((c - a) / l) * off,
        ]
      }
      for (const [a, b, u, v, c] of [
        [7.4, 11, -0.2, -0.2, 0xc9c0d2],
        [11, 7.4, -0.9, -0.9, 0x6a6478],
        [7.39, 7.4, 1, -0.9, 0x5a6480],
        [7.4, 7.39, -0.9, 1, 0x5a6480],
        [11, 11.01, 1, -0.9, 0x5a6480],
        [11.01, 11, -0.9, 1, 0x5a6480],
      ])
        quad(
          p(i - 1, b, v),
          p(i, b, v),
          p(i, a, u),
          p(i - 1, a, u),
          c,
          PLAIN,
          0.1,
        )
    }
  }
  // Crossbucks and lights where the road meets the line, one for each way in.
  for (const c of every) {
    if (!c.main) continue
    for (const q of [-1, 1]) {
      const [x, z, yaw] = mast(c, q)
      k.place(x, z, yaw)
      box(0, 0, 0, 0.8, 0.5, 0.8, 0x8f879c)
      box(0, 0, 0, 0.18, 4.4, 0.18, 0xe6def2)
      box(0, 2.35, -0.16, 1.5, 0.16, 0.12, iron)
      for (const u of [-0.6, 0.6]) {
        box(u, 2.1, -0.2, 0.62, 0.62, 0.1, iron)
        box(u, 2.25, -0.27, 0.32, 0.32, 0.06, 0x8a2433, 0x8a2433, LIGHT, 0.3)
      }
      for (const s of [-1, 1])
        quad(
          [-0.85, 3.5 - s * 0.5 - 0.12, -0.2 - s * 0.01],
          [0.85, 3.5 + s * 0.5 - 0.12, -0.2 - s * 0.01],
          [0.85, 3.5 + s * 0.5 + 0.12, -0.2 - s * 0.01],
          [-0.85, 3.5 - s * 0.5 + 0.12, -0.2 - s * 0.01],
          0xf6f0fa,
          PLAIN,
          0.4,
        )
      box(0.5, 0, 0.2, 0.5, 1.2, 0.5, 0xb9b0c8)
    }
  }
  k.reset()
  // Chain link beside the tracks through campus, open wherever a road goes by.
  {
    const y = profile(MAIN, height, every)
    for (const [from, to, off] of [
      [-2110, -2036, 6.2],
      [-2006, -1900, 6.2],
      [-1876, -1770, -6.2],
      [-1740, -1640, 6.2],
      [-1180, -960, -9.5],
      [760, 1000, -5.6],
    ])
      for (let i = 1; i < MAIN.length; i++) {
        const [a, b] = MAIN[i - 1],
          [c, d] = MAIN[i]
        if (a < from || c > to) continue
        if (every.some((o) => hypot(a - o.x, b - o.z) < o.long + 9)) continue
        const l = hypot(c - a, d - b),
          nx = (-(d - b) / l) * off,
          nz = ((c - a) / l) * off,
          p = (x: number, z: number, h: number): V => [
            x + nx,
            height(x + nx, z + nz) / LIFT + h,
            z + nz,
          ]
        if (i % 2) box(...p(a, b, 0), 0.09, 1.7, 0.09, 0x8f8aa2)
        for (const h of [0.9, 1.62])
          for (const [e, f, g, j] of [
            [a, b, c, d],
            [c, d, a, b],
          ])
            quad(
              p(e, f, h),
              p(g, j, h),
              p(g, j, h + 0.07),
              p(e, f, h + 0.07),
              0xa9a4ba,
              PLAIN,
              0.15,
            )
      }
    // Block signals, green while nothing is coming.
    for (const x of [-2630, -1700, -900, -480, 300, 980]) {
      const i = MAIN.findIndex(([u]) => u > x),
        [a, b] = MAIN[i - 1],
        [c, d] = MAIN[i],
        l = hypot(c - a, d - b)
      k.place(
        c - ((d - b) / l) * 3.6,
        d + ((c - a) / l) * 3.6,
        atan2(d - b, c - a),
        y[i] - 0.4,
      )
      box(0, -0.6, 0, 0.22, 6, 0.22, 0xb9b0c8)
      box(0, 4.4, 0, 0.5, 1.7, 0.9, iron)
      box(0.28, 5.4, 0, 0.08, 0.34, 0.34, 0x7fe0a0, 0x7fe0a0, LIGHT, 1)
      box(-0.28, 4.7, 0, 0.08, 0.34, 0.34, 0xe0384a, 0xe0384a, LIGHT, 0.7)
      box(0.6, -0.6, 1.4, 1.1, 1.9, 0.8, 0xc9c2d6)
    }
    k.reset()
  }
  // What is parked on the sidings.
  const park = (n: number, i: number, what: Stock, back = false) => {
    const line = OTHERS[n],
      y = profile(line, height, every),
      j = min(line.length - 3, max(2, i)),
      [a, b] = line[j - 2],
      [c, d] = line[j + 2]
    k.place(
      line[j][0],
      line[j][1],
      atan2(d - b, c - a) + (back ? Math.PI : 0),
      y[j],
    )
    for (const [x, u, z, w, h, l, rgb, glow] of stock[what](rand))
      box(x, u, z, w, h, l, rgb, rgb, glow > 0.6 ? LIGHT : PLAIN, glow)
  }
  const cars: Stock[] = ["box", "hopper", "tank", "flat"]
  for (const [n, count] of [
    [2, 5],
    [3, 4],
    [4, 3],
  ])
    for (let i = 0; i < count; i++)
      park(n, OTHERS[n].length - 4 - i * 4, cars[floor(rand() * 3)])
  for (let i = 0; i < 16; i++)
    if (i !== 6 && i !== 11)
      park(7, OTHERS[7].length - 34 - i * 4, cars[floor(rand() * 4)])
  for (let i = 0; i < 4; i++) park(8, 4 + i * 4, cars[i % 3])
  // Beside the 1903 depot: the old engine and four coaches it keeps.
  park(9, 34, "engine")
  for (let i = 0; i < 4; i++) park(9, 28 - i * 6, "coach")
  k.reset()
}
// Where the lights stand, on the right of whoever is coming, and their turn.
export function mast(c: Crossing, q: number): [number, number, number] {
  const [ux, uz] = c.v,
    dx = ux * q,
    dz = uz * q,
    // Far enough back to clear the track, however the road slants over it.
    lean = abs(c.u[0] * c.v[0] + c.u[1] * c.v[1]),
    back = (4.2 + lean * (c.half + 1.4)) / max(0.32, Math.sqrt(1 - lean * lean))
  return [
    c.x - dx * back - dz * (c.half + 1.3),
    c.z - dz * back + dx * (c.half + 1.3),
    atan2(dx, -dz) + Math.PI,
  ]
}
// Rolling stock, out of boxes, along x with the rails at zero. x, y, z, long,
// tall, wide, color and glow.
type Part = [number, number, number, number, number, number, number, number]
export type Stock = "box" | "hopper" | "tank" | "flat" | "engine" | "coach"
const trucks = (l: number): Part[] =>
  [-1, 1].flatMap((q): Part[] => [
    [q * (l / 2 - 2.2), 0.12, 0, 2.7, 0.62, 2.1, 0x2f2838, 0.05],
    [q * (l / 2 - 1.5), 0.02, 0, 0.8, 0.8, 1.7, 0x55495c, 0.08],
    [q * (l / 2 - 2.9), 0.02, 0, 0.8, 0.8, 1.7, 0x55495c, 0.08],
  ])
const pickOf = (r: () => number, a: number[]) => a[floor(r() * a.length)]
export const stock: Record<Stock, (r: () => number) => Part[]> = {
  box: (r) => {
    const c = pickOf(r, [0x8c4a3c, 0x7a3f46, 0x3f5f86, 0x9a7a3c, 0x4f6f5a])
    return [
      ...trucks(15),
      [0, 0.8, 0, 15, 0.3, 2.9, 0x3a3044, 0.08],
      [0, 1.05, 0, 14.6, 2.75, 2.9, c, 0.18],
      [0, 3.8, 0, 14.7, 0.16, 3, 0xa39bb0, 0.2],
      [0, 1.1, 0, 2.6, 2.6, 3.02, 0x5c3a3a, 0.14],
      [-4.6, 2.2, 0, 2.6, 0.7, 2.96, 0xe6def2, 0.4],
    ]
  },
  hopper: (r) => {
    const c = pickOf(r, [0xb8b0c2, 0x9a94a8, 0xc7b9a4])
    return [
      ...trucks(15),
      [0, 1.5, 0, 14.4, 2.3, 3, c, 0.2],
      [0, 3.8, 0, 13.4, 0.25, 1.6, 0x857d92, 0.15],
      ...[-4.4, 0, 4.4].map((x): Part => [
        x,
        0.75,
        0,
        2.6,
        0.8,
        1.8,
        0x6d6478,
        0.1,
      ]),
      ...[-6, -3, 0, 3, 6].map((x): Part => [
        x,
        1.5,
        0,
        0.16,
        2.3,
        3.08,
        0x857d92,
        0.1,
      ]),
    ]
  },
  tank: () => [
    ...trucks(14),
    [0, 0.8, 0, 14, 0.25, 2.3, 0x3a3044, 0.08],
    [0, 1.15, 0, 13, 2.5, 1.9, 0x2f2a3c, 0.14],
    [0, 1.5, 0, 13.4, 1.8, 2.7, 0x37314a, 0.16],
    [0, 3.6, 0, 1.6, 0.4, 1.2, 0x55495c, 0.12],
    [0, 3.7, 0, 0.1, 0.5, 2, 0xe6def2, 0.3],
  ],
  flat: (r) => [
    ...trucks(15),
    [0, 0.8, 0, 15, 0.35, 2.8, 0x5a4a44, 0.1],
    [-3.6, 1.15, 0, 6.2, 1.1, 2.3, pickOf(r, [0xa9714e, 0x8a7a60]), 0.2],
    [3.6, 1.15, 0, 6.2, 1.7, 2.3, 0xb8a488, 0.2],
  ],
  // An E9 in orange and maroon.
  engine: () => [
    ...trucks(20),
    [0, 0.8, 0, 20, 0.5, 2.9, 0x5a2030, 0.12],
    [-1.4, 1.3, 0, 17, 2.5, 2.9, 0xe27a34, 0.24],
    [-1.4, 3.75, 0, 16.8, 0.3, 2.5, 0x5a2030, 0.14],
    [7.9, 1.3, 0, 2.4, 2.6, 2.8, 0xe27a34, 0.24],
    [9.3, 1.3, 0, 1.6, 1.5, 2.3, 0xe27a34, 0.24],
    [8.2, 3, 0, 1.9, 0.75, 2.86, 0x2b2440, 0.3],
    [10.12, 2, 0, 0.06, 0.4, 0.4, 0xfff0be, 0.9],
    ...[-6, -2, 2].map((x): Part => [x, 2.4, 0, 0.6, 0.6, 2.96, 0x2b2440, 0.2]),
  ],
  coach: () => [
    ...trucks(22),
    [0, 0.75, 0, 22, 0.5, 2.8, 0x5a2030, 0.12],
    [0, 1.2, 0, 22, 2.5, 2.9, 0xe27a34, 0.24],
    [0, 3.65, 0, 21.6, 0.35, 2.4, 0x5a2030, 0.14],
    ...[-8, -5.4, -2.8, -0.2, 2.4, 5, 7.6].map((x): Part => [
      x,
      2.2,
      0,
      1.6,
      0.8,
      2.96,
      0x4a4668,
      0.4,
    ]),
  ],
}
