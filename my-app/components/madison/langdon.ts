// Langdon Street from Wisconsin Avenue to Lake Street: fraternity and sorority
// row, house by house. Footprints follow OpenStreetMap. Fronts follow photos
// where there are some, and the city's survey of the historic district where
// there are not. Lettering is who lives there for the 2026 school year, and a
// house whose tenant could not be confirmed carries no letters.
import { tools, type Cell, type Kit } from "./avenue"
const { sin, cos, max, min, PI, floor, hypot, round, abs, atan2 } = Math
type P2 = [number, number]

// The middle of the street, corner included, from Wisconsin to Park.
export const langdon: P2[] = [
  [-443, -459],
  [-538.7, -365.5],
  [-683.7, -226.5],
  [-779.6, -135.5],
  [-789, -127.5],
  [-800, -121.5],
  [-813.6, -117.8],
  [-830, -117.6],
  [-914, -119.9],
  [-1077, -123.8],
  [-1334, -129.4],
]
const cut = [0]
for (let i = 1; i < langdon.length; i++)
  cut.push(
    cut[i - 1] +
      hypot(
        langdon[i][0] - langdon[i - 1][0],
        langdon[i][1] - langdon[i - 1][1],
      ),
  )
export const LONG = cut[cut.length - 1]
// A spot s metres down the street and q metres off its middle. The lake is on
// the negative side. Also the heading of the street there.
export function spot(s: number, q = 0): [number, number, number, number] {
  let i = 1
  while (i < cut.length - 1 && s > cut[i]) i++
  const [a, b] = langdon[i - 1],
    [c, d] = langdon[i],
    l = cut[i] - cut[i - 1],
    t = (s - cut[i - 1]) / l,
    u = (c - a) / l,
    v = (d - b) / l
  return [a + (c - a) * t + v * q, b + (d - b) * t - u * q, u, v]
}
// Cross streets: how far down, half width, and which sides they leave from.
export const across: [string, number, number, number[]][] = [
  ["Wisconsin", -7, 7, [-1, 1]],
  ["Carroll", 134, 5.5, [-1, 1]],
  ["Henry", 335, 5.5, [-1, 1]],
  ["Lakelawn", 423, 3.6, [-1]],
  ["Howard", 467, 3.6, [-1]],
  ["Frances", 606, 5, [-1, 1]],
  ["Lake", 769, 6.5, [-1, 1]],
]
// Trees off the map would stand in the new houses, so these grow their own.
export function onLangdon(x: number, z: number) {
  for (let i = 1; i < langdon.length; i++) {
    const [a, b] = langdon[i - 1],
      u = langdon[i][0] - a,
      v = langdon[i][1] - b,
      t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))),
      wide = i < langdon.length - 1 ? 50 : 13
    if (hypot(x - a - u * t, z - b - v * t) < wide) return true
  }
  return false
}
// Map outlines replaced by the houses below.
export const replaced = [
  356, 358, 395, 401, 410, 457, 471, 486, 492, 506, 515, 516, 521, 523, 526,
  530, 539, 540, 545, 546, 555, 558, 559, 560, 572, 573, 574, 581, 593, 595,
  600, 606, 609, 612, 618, 628, 629, 630, 632, 637, 640, 641, 647, 649, 652,
  658, 659, 663, 673, 678, 679, 680, 681, 690, 694, 697, 700, 702, 713, 720,
  723, 729, 731, 746, 751, 752, 753, 761, 763, 776, 798, 799, 804, 806, 810,
  811, 815, 816, 824, 825, 828, 830, 831, 834, 849, 850, 853, 862, 876, 898,
  741, 742, 745, 748, 765, 767, 844, 899, 901, 902, 906, 912, 805, 768, 727,
  755, 771, 639, 726, 738,
]

// Letters seven dots tall, one row of five to each number.
const greek: Record<string, number[]> = {
  Σ: [31, 16, 8, 4, 8, 16, 31],
  Φ: [4, 14, 21, 21, 21, 14, 4],
  Ε: [31, 16, 16, 30, 16, 16, 31],
  Χ: [17, 17, 10, 4, 10, 17, 17],
  Ζ: [31, 1, 2, 4, 8, 16, 31],
  Β: [30, 17, 17, 30, 17, 17, 30],
  Τ: [31, 4, 4, 4, 4, 4, 4],
  Κ: [17, 18, 20, 24, 20, 18, 17],
  Α: [4, 10, 10, 17, 31, 17, 17],
  Γ: [31, 16, 16, 16, 16, 16, 16],
  Δ: [4, 4, 10, 10, 17, 17, 31],
  Θ: [14, 17, 17, 31, 17, 17, 14],
  Π: [31, 17, 17, 17, 17, 17, 17],
  Ω: [14, 17, 17, 17, 10, 10, 27],
}
type Plane = {
  x: number
  z: number
  dx: number
  dz: number
  long: number
}
type Pane = {
  w?: number
  h?: number
  trim?: number
  frame?: number
  shutter?: number
  arch?: boolean
  bars?: number
  lit?: number
  plain?: boolean
}
type House = {
  // Middle of the front wall, the way it turns, width and depth.
  at: [number, number, number, number, number]
  floors: number
  wall: number
  trim?: number
  // Height of the stone base the first floor sits on, and of each floor.
  base?: number
  tall?: number
  roof?: "gable" | "hip" | "flat" | "cross" | "mansard" | "none"
  pitch?: number
  tile?: number
  cols?: number
  pane?: Pane
  first?: Pane
  dormers?: number
  stacks?: [number, number][]
  // Bays left blank for a door or a feature.
  skip?: (bay: number, floor: number) => boolean
  // Lawn: how far back the house stands from the sidewalk.
  lawn?: number
  stone?: number
  walk?: number
}
const brick = 0x7a4148,
  dark = 0x5c3440,
  rust = 0x8a4c3e,
  tan = 0xa07a5e,
  stone = 0xa39280,
  cream = 0xa8937d,
  pale = 0xb3a69e,
  white = 0xb5abc0,
  slate = 0x4a4468,
  shingle = 0x3f3552,
  clay = 0x8f4238,
  iron = 0x2b2440,
  glass = 0x35406a
export const SIGEP: [number, number] = [-773.4, -119.2]
const FACING = 2.4
// A spot at 237, u metres along the front and v metres out from it.
export const at237 = (u: number, v: number): [number, number] => [
  SIGEP[0] + u * cos(FACING) - v * sin(FACING),
  SIGEP[1] + u * sin(FACING) + v * cos(FACING),
]

export function buildLangdon(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, height, quad, box, ring, gable } = k
  const { hip, arch } = k
  const { lamp, pick, up, sign } = tools(k)
  // ------------------------------------------------------------------ ground
  k.reset()
  const ribbon = (
    from: number,
    to: number,
    a: number,
    b: number,
    rgb: number,
    lift: number,
    glow = 0.1,
    kind = PAVE,
    step = 9,
  ) => {
    const n = max(1, round((to - from) / step))
    const p = (s: number, q: number): [number, number, number] => {
      const [x, z] = spot(s, q)
      return [x, up(x, z) + lift, z]
    }
    for (let i = 0; i < n; i++) {
      const s = from + ((to - from) * i) / n,
        t = from + ((to - from) * (i + 1)) / n
      quad(p(s, a), p(s, b), p(t, b), p(t, a), rgb, kind, glow)
    }
  }
  const road = 0x54476e,
    side = 0x8d7f9e,
    curb = 0x9d92ae,
    grass = 0x3c5a48,
    lush = 0x44624c,
    END = 1012
  for (const q of [-1, 1]) {
    // Back lots, front lawns, the walk, the strip of grass, the curb.
    ribbon(6, 762, q > 0 ? 20 : -50, q > 0 ? 50 : -20, 0x3f3f56, 0.16)
    ribbon(6, 762, q > 0 ? 10 : -26, q > 0 ? 26 : -10, grass, 0.22, 0.1, PLAIN)
    ribbon(6, 760, q > 0 ? 6 : -10, q > 0 ? 10 : -6, lush, 0.24, 0.1, PLAIN)
    ribbon(778, END, q > 0 ? 6 : -11, q > 0 ? 11 : -6, side, 0.26)
    ribbon(-4, END, q * 8.9 - 1, q * 8.9 + 1, side, 0.32)
    ribbon(-4, END, q * 6.1 - 0.16, q * 6.1 + 0.16, curb, 0.42, 0.2)
  }
  ribbon(-14, END, -6, 6, road, 0.36)
  const open = (s: number, pad = 2) =>
    across.every(([, c, w]) => abs(s - c) > w + pad)
  for (let s = -6; s < END; s += 7)
    if (open(s, 5)) ribbon(s, s + 3.4, -0.12, 0.12, 0xffc531, 0.42, 0.7)
  // Parking bays.
  for (let s = 6; s < 756; s += 6.4)
    if (open(s, 7))
      for (const q of [-1, 1])
        ribbon(s, s + 0.16, q * 4.9 - 1, q * 4.9 + 1, 0xd8cede, 0.41, 0.4)
  for (const [name, c, w, sides] of across) {
    ribbon(c - w, c + w, -13, 13, road, 0.38)
    for (const q of sides) {
      // Howard Place leaves at an angle where the street bends.
      const [x, z, u, v] = spot(name === "Howard" ? 460 : c, 0),
        n = name === "Lake" ? 5 : 9
      for (let i = 0; i < n; i++) {
        const p = (d: number, e: number): [number, number, number] => {
          const a = x + v * d * q + u * e,
            b = z - u * d * q + v * e
          return [a, up(a, b) + 0.37, b]
        }
        const d = 6 + i * 10
        for (const [r, rgb, more] of [
          [w + 3, side, -0.05],
          [w, road, 0],
        ]) {
          const [A, B, C, D] = [p(d, r), p(d, -r), p(d + 10, -r), p(d + 10, r)]
          for (const t of [A, B, C, D]) t[1] += more
          if (q > 0) quad(D, C, B, A, rgb, PAVE, 0.1)
          else quad(A, B, C, D, rgb, PAVE, 0.1)
        }
      }
    }
    for (const e of [-1, 1])
      for (let q = -5.4; q < 5.4; q += 1.6)
        ribbon(
          c + e * (w + 2) - 1.2,
          c + e * (w + 2) + 1.2,
          q,
          q + 0.8,
          0xe6def2,
          0.46,
          0.7,
        )
  }
  // Brick pavers along the curb outside 237.
  for (let s = 462; s < 481; s += 1.1)
    ribbon(s, s + 1, 6.4, 7.8, s % 2.2 < 1.1 ? 0x9a6a64 : 0x8a5a5c, 0.36)

  // ------------------------------------------------------------------- parts
  const on = (
    p: Plane,
    a: number,
    b: number,
    y0: number,
    y1: number,
    off: number,
    rgb: number,
    kind = PLAIN,
    glow = 0.1,
  ) => {
    const X = p.x - p.dz * off,
      Z = p.z + p.dx * off
    quad(
      [X + p.dx * a, y0, Z + p.dz * a],
      [X + p.dx * b, y0, Z + p.dz * b],
      [X + p.dx * b, y1, Z + p.dz * b],
      [X + p.dx * a, y1, Z + p.dz * a],
      rgb,
      kind,
      glow,
    )
  }
  const round_ = (
    p: Plane,
    m: number,
    y: number,
    w: number,
    h: number,
    off: number,
    [rgb, kind = PLAIN, glow = 0.1]: Cell,
  ) =>
    arch(
      p.x + p.dx * m - p.dz * off,
      y,
      p.z + p.dz * m + p.dx * off,
      w,
      h,
      [p.dx, p.dz],
      rgb,
      kind,
      glow,
    )
  function pane(p: Plane, m: number, y: number, o: Pane = {}) {
    const { w = 1.15, h = 1.8, trim = pale, frame = 0xc9bfd0 } = o
    const lit = lamp(o.lit ?? 0.5, glass, 0.25)
    if (o.arch) {
      if (!o.plain) round_(p, m, y - 0.1, w + 0.44, h + 0.32, 0.05, [trim])
      round_(p, m, y, w, h, 0.1, lit)
      on(
        p,
        m - w / 2,
        m + w / 2,
        y + h - w / 2,
        y + h - w / 2 + 0.09,
        0.14,
        frame,
      )
    } else {
      if (!o.plain)
        on(
          p,
          m - w / 2 - 0.2,
          m + w / 2 + 0.2,
          y - 0.1,
          y + h + 0.28,
          0.05,
          trim,
        )
      const [c, kind, glow] = lit
      on(p, m - w / 2, m + w / 2, y, y + h, 0.1, c, kind, glow)
      on(p, m - w / 2, m + w / 2, y + h * 0.5, y + h * 0.5 + 0.1, 0.14, frame)
    }
    const bars = o.bars ?? 1
    for (let i = 1; i <= bars; i++) {
      const u = m - w / 2 + (w * i) / (bars + 1)
      on(
        p,
        u - 0.035,
        u + 0.035,
        y,
        y + h - (o.arch ? w * 0.12 : 0),
        0.13,
        frame,
      )
    }
    if (!o.plain)
      on(p, m - w / 2 - 0.3, m + w / 2 + 0.3, y - 0.24, y - 0.06, 0.18, trim)
    if (o.shutter !== undefined)
      for (const q of [-1, 1]) {
        const u = m + q * (w / 2 + 0.5)
        on(p, u - 0.27, u + 0.27, y - 0.02, y + h + 0.06, 0.08, o.shutter)
      }
  }
  const letters = (
    text: string,
    p: Plane,
    m: number,
    y: number,
    size: number,
    rgb: number | number[],
    off = 0.2,
    shade = 0x1f1832,
  ) => {
    const px = (size * 1.34) / 7,
      wide = (text.length * 6.6 - 1.6) * px,
      base = y - size * 0.17
    text.split("").forEach((c, n) => {
      const ink = typeof rgb === "number" ? rgb : rgb[n % rgb.length]
      // A dark edge all round, then the letter itself.
      for (const [d, tone, kind, glow] of [
        [0.5, shade, PLAIN, 0],
        [0, ink, LIGHT, 0.9],
      ])
        greek[c].forEach((bits, j) => {
          for (let i = 0; i < 5; i++) {
            if (!((bits >> (4 - i)) & 1)) continue
            let run = 1
            while (i + run < 5 && (bits >> (4 - i - run)) & 1) run++
            const a = m - wide / 2 + (n * 6.6 + i) * px,
              t = base + (7 - j) * px
            on(
              p,
              a - d * px,
              a + (run + d) * px,
              t - (1 + d) * px,
              t + d * px,
              off + (d ? 0 : 0.08),
              tone,
              kind,
              glow,
            )
            i += run - 1
          }
        })
    })
  }
  const column = (
    x: number,
    y: number,
    z: number,
    h: number,
    r = 0.26,
    rgb = white,
  ) => {
    ring(x, y, z, r, r * 0.86, h, rgb, 0, 8, PLAIN, 0.3)
    box(x, y, z, r * 2.7, 0.2, r * 2.7, rgb, rgb, PLAIN, 0.3)
    box(x, y + h - 0.22, z, r * 2.9, 0.24, r * 2.9, rgb, rgb, PLAIN, 0.3)
  }
  const steps = (
    x: number,
    z: number,
    w: number,
    top: number,
    rgb = 0x9a8c98,
  ) => {
    const n = max(1, round(top / 0.24))
    for (let i = 0; i < n; i++)
      box(x, -0.4, z + (n - i) * 0.34, w, 0.4 + (top * (i + 1)) / n, 0.36, rgb)
  }
  const door = (
    p: Plane,
    m: number,
    y: number,
    rgb: number,
    w = 1.3,
    h = 2.5,
    trim = white,
  ) => {
    on(
      p,
      m - w / 2 - 0.24,
      m + w / 2 + 0.24,
      y,
      y + h + 0.3,
      0.07,
      trim,
      PLAIN,
      0.25,
    )
    on(p, m - w / 2, m + w / 2, y, y + h, 0.12, rgb, PLAIN, 0.25)
    if (w > 1.6) on(p, m - 0.04, m + 0.04, y, y + h, 0.15, iron)
    for (const q of w > 1.6 ? [-w / 4, w / 4] : [0])
      on(
        p,
        m + q - 0.24,
        m + q + 0.24,
        y + h * 0.5,
        y + h * 0.86,
        0.15,
        0xffdaab,
        LIGHT,
        0.9,
      )
  }
  const rail = (
    x0: number,
    x1: number,
    y: number,
    z: number,
    rgb = iron,
    gap = 0.42,
    h = 0.95,
  ) => {
    for (let x = x0; x <= x1 + 0.01; x += gap) box(x, y, z, 0.06, h, 0.06, rgb)
    box((x0 + x1) / 2, y + h, z, x1 - x0, 0.08, 0.1, rgb)
  }
  // A window set in a roof that slopes toward the street.
  const dormer = (
    x: number,
    y: number,
    z: number,
    w: number,
    wall: number,
    tile: number,
    trim = pale,
    h = 1.9,
  ) => {
    box(x, y, z - 1.7, w, h, 3.4, wall)
    gable(x, y + h, z - 1.6, w + 0.5, w * 0.42, 3.8, tile, false, wall)
    pane({ x: x - w / 2, z, dx: 1, dz: 0, long: w }, w / 2, y + 0.35, {
      w: w * 0.52,
      h: h - 0.6,
      trim,
    })
  }
  // The main block of a house, its windows, roof and front walk.
  function house(h: House) {
    const [x, z, turn, w, d] = h.at,
      { floors, wall, trim = pale, base = 0.9, tall = 3.1 } = h,
      top = base + floors * tall,
      tile = h.tile ?? shingle,
      roof = h.roof ?? "hip",
      pitch = h.pitch ?? 3.4,
      cols = h.cols ?? max(3, round(w / 2.9))
    // The walk runs out to the street before the house is set down.
    k.reset()
    const nx = -sin(turn),
      nz = cos(turn),
      far = h.lawn ?? 6
    {
      const wide = (h.walk ?? 1.5) / 2,
        n = max(1, round(far / 8))
      const p = (t: number, q: number): [number, number, number] => {
        const a = x + nx * far * t + nz * q,
          b = z + nz * far * t - nx * q
        return [a, up(a, b) + 0.3, b]
      }
      for (let i = 0; i < n; i++)
        quad(
          p((i + 1) / n, wide),
          p(i / n, wide),
          p(i / n, -wide),
          p((i + 1) / n, -wide),
          side,
          PAVE,
          0.1,
        )
    }
    k.place(x, z, turn, height(x, z) + 0.3)
    const front: Plane = { x: -w / 2, z: 0, dx: 1, dz: 0, long: w },
      right: Plane = { x: w / 2, z: 0, dx: 0, dz: -1, long: d },
      left: Plane = { x: -w / 2, z: -d, dx: 0, dz: 1, long: d }
    box(0, -4, -d / 2, w, top + 4, d, wall, shingle)
    for (const p of [front, left, right]) {
      on(p, -0.06, p.long + 0.06, -4, base, 0.06, h.stone ?? 0x857a86)
      if (roof !== "none")
        on(p, -0.1, p.long + 0.1, top - 0.45, top, 0.12, trim)
      const n = p === front ? cols : max(2, round(d / 3.6)),
        cw = p.long / n
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < n; i++) {
          if (p === front && h.skip?.(i, j)) continue
          pane(p, (i + 0.5) * cw, base + j * tall + 0.75, {
            trim,
            ...h.pane,
            ...(j === 0 && p === front ? h.first : {}),
          })
        }
    }
    const lap = 0.7,
      W = w + lap * 2,
      D = d + lap * 2,
      mid = -d / 2
    if (roof === "hip") hip(0, top, mid, W, pitch, D, tile, 0.16)
    if (roof === "gable") gable(0, top, mid, W, pitch, D, tile, true, wall)
    if (roof === "cross") gable(0, top, mid, W, pitch, D, tile, false, wall)
    if (roof === "flat") {
      box(0, top, 0, w + 0.7, 0.7, 0.5, trim)
      for (const q of [-1, 1])
        box((q * w) / 2, top, mid, 0.5, 0.7, d + 0.5, trim)
      for (let i = 0; i < 2; i++)
        box(
          (rand() - 0.5) * w * 0.5,
          top,
          mid + (rand() - 0.5) * d * 0.5,
          2,
          1.3,
          2,
          slate,
        )
    }
    if (roof === "mansard") {
      const i = 1.1,
        a = -w / 2 - 0.3,
        b = w / 2 + 0.3,
        f = 0.3,
        r = -d - 0.3,
        t = top + pitch
      quad(
        [a, top, f],
        [b, top, f],
        [b - i, t, f - i],
        [a + i, t, f - i],
        tile,
        PLAIN,
        0.16,
      )
      quad(
        [b, top, f],
        [b, top, r],
        [b - i, t, r + i],
        [b - i, t, f - i],
        tile,
        PLAIN,
        0.16,
      )
      quad(
        [a, top, r],
        [a, top, f],
        [a + i, t, f - i],
        [a + i, t, r + i],
        tile,
        PLAIN,
        0.16,
      )
      quad(
        [a + i, t, f - i],
        [b - i, t, f - i],
        [b - i, t, r + i],
        [a + i, t, r + i],
        shingle,
      )
      box(0, t - 0.1, f - i, w - 1, 0.3, 0.3, trim)
    }
    const n = h.dormers ?? 0
    for (let i = 0; i < n; i++)
      dormer(
        ((i + 0.5) / n - 0.5) * w * 0.94,
        top + (roof === "mansard" ? 0.4 : 0.25),
        roof === "mansard" ? 0.15 : -0.7,
        1.7,
        wall,
        tile,
        trim,
      )
    for (const [u, v] of h.stacks ?? []) {
      box(u, top - 1, v, 1.7, pitch + 2.6, 1, wall)
      box(u, top + pitch + 1.4, v, 2, 0.35, 1.3, trim)
    }
    return { front, left, right, top, base, w, d, tall }
  }
  // Two columns and a pediment around a front door.
  const portico = (
    x: number,
    base: number,
    w: number,
    h: number,
    deep = 1.7,
    rgb = white,
    n = 2,
    peak = 1.1,
  ) => {
    box(x, -0.5, deep / 2, w + 0.5, base + 0.5, deep, 0x9a8c98)
    for (let i = 0; i < n; i++)
      column(
        x - w / 2 + 0.3 + ((w - 0.6) * i) / (n - 1),
        base,
        deep - 0.4,
        h,
        h > 5 ? 0.34 : 0.22,
        rgb,
      )
    box(x, base + h, deep / 2, w + 0.5, 0.5, deep + 0.2, rgb, rgb, PLAIN, 0.3)
    if (peak)
      gable(
        x,
        base + h + 0.5,
        deep / 2 - 0.1,
        w + 0.9,
        peak,
        deep + 0.5,
        slate,
        false,
        rgb,
        0.3,
      )
    steps(x, deep, w * 0.8, base)
  }
  const hedge = (x0: number, x1: number, z: number, h = 0.8) => {
    for (let x = x0 + 0.6; x < x1; x += 1.15)
      box(
        x,
        -0.3,
        z + rand() * 0.2,
        1.05,
        h + rand() * 0.4,
        1,
        pick([0x35564a, 0x3f6350, 0x2f4d48]),
      )
  }
  const flag = (
    x: number,
    y: number,
    z: number,
    colors: number[],
    pole = 5,
  ) => {
    box(x, y, z, 0.1, pole, 0.1, white)
    colors.forEach((c, i) =>
      box(
        x + 0.95,
        y + pole - 0.45 - i * (1.2 / colors.length),
        z,
        1.8,
        1.2 / colors.length,
        0.07,
        c,
        c,
        PLAIN,
        0.5,
      ),
    )
  }
  const chair = (x: number, z: number, y: number, c: number) => {
    box(x, y + 0.35, z, 0.7, 0.1, 0.7, c, c, PLAIN, 0.3)
    box(x, y + 0.4, z - 0.36, 0.7, 0.8, 0.1, c, c, PLAIN, 0.3)
    for (const q of [-0.38, 0.38]) box(x + q, y, z, 0.09, 0.65, 0.7, c)
  }
  // Cornhole: two slanted boards.
  const cornhole = (x: number, z: number, c: number) => {
    for (const q of [-1, 1]) {
      box(x + q * 3.4, 0, z, 1.3, 0.3, 0.7, c, c, PLAIN, 0.4)
      box(x + q * 3.7, 0.3, z, 0.7, 0.18, 0.7, white, white, PLAIN, 0.4)
    }
  }
  const net = (x: number, z: number, w: number) => {
    box(x, -0.05, z, w, 0.12, 5, 0xb89a78)
    for (const q of [-1, 1]) box(x + (q * w) / 2, 0, z, 0.12, 2.6, 0.12, iron)
    for (const y of [1.5, 1.85, 2.2, 2.5])
      box(x, y, z, w, 0.06, 0.05, white, white, PLAIN, 0.4)
    for (let u = -w / 2; u < w / 2; u += 0.6)
      box(x + u, 1.5, z, 0.05, 1, 0.05, white, white, PLAIN, 0.3)
  }
  const grill = (x: number, z: number) => {
    box(x, 0, z, 0.1, 0.8, 0.1, iron)
    ring(x, 0.7, z, 0.25, 0.5, 0.35, 0x3a2f4a, 0, 8)
    ring(x, 1.05, z, 0.5, 0.12, 0.3, 0xb8283a, 0xb8283a, 8)
  }
  const sheet = (p: Plane, m: number, y: number, text: string, rgb: number) => {
    const w = text.length * 0.6 + 0.6
    on(p, m - w / 2, m + w / 2, y, y + 1.4, 0.24, 0xd8cede, PLAIN, 0.4)
    const X = p.x + p.dx * m - p.dz * 0.3,
      Z = p.z + p.dz * m + p.dx * 0.3
    sign(text, X, y + 0.25, Z, 0.15, rgb, [p.dx, p.dz], PLAIN, 0.5)
  }
  // Rough limestone, course by course, from a to b along a wall.
  const rubble = (
    p: Plane,
    a: number,
    b: number,
    y0: number,
    y1: number,
    off: number,
  ) => {
    const n = max(1, round((y1 - y0) / 0.55))
    for (let j = 0; j < n; j++)
      for (let u = a, i = 0; u < b - 0.01; i++) {
        const v = min(b, u + 0.7 + rand() * 0.8)
        on(
          p,
          u,
          v,
          y0 + ((y1 - y0) * j) / n,
          y0 + ((y1 - y0) * (j + 1)) / n,
          off,
          pick([0x9a886f, 0x938169, 0xa5937a, 0x887762, 0x9f8d72]),
        )
        u = v
      }
  }
  const only =
    (...bays: number[]) =>
    (i: number, j: number) =>
      j === 0 && bays.includes(i)

  // -------------------------------------------------- the lake side, going west
  {
    // 2 Langdon, then the Morgan house, 1900: flared eaves and upstairs bays.
    const a = house({
      at: [-475.3, -447.4, -0.785, 18.2, 34.7],
      floors: 5,
      wall: tan,
      roof: "flat",
      skip: only(3),
    })
    portico(0, 0.9, 4, 3)
    door(a.front, 9.1, 0.9, 0x4a2c2c, 1.9)
    const b = house({
      at: [-489.9, -434.6, -0.785, 17.1, 22.3],
      floors: 2,
      wall: brick,
      pitch: 5,
      dormers: 2,
      cols: 5,
      skip: (i, j) => i === 2 || (j === 1 && i % 4 === 0),
    })
    for (const q of [-1, 1]) {
      box(q * 6.8, 4.2, 0.7, 2.9, 2.7, 1.4, brick, shingle)
      pane({ x: q * 6.8 - 1.4, z: 1.4, dx: 1, dz: 0, long: 2.8 }, 1.4, 4.7, {
        w: 1.9,
        bars: 2,
      })
    }
    portico(0, 0.9, 3.4, 2.8, 2)
    door(b.front, 8.55, 0.9, 0x4a2c2c)
    ring(0, 5.6, 0.05, 0.8, 0.8, 0.02, pale, 0xffdaab, 8)
    hedge(-8, -2.6, 1.4)
    hedge(2.6, 8, 1.4)
  }
  {
    // 16, Phi Gamma Delta, 1927: a limestone cottage on a deep lawn that drops
    // five floors to the lake behind.
    const f = house({
      at: [-516.5, -433.7, -0.785, 17, 22],
      floors: 2,
      wall: cream,
      stone: stone,
      base: 0.6,
      roof: "gable",
      pitch: 6.4,
      tile: 0x7a4a44,
      lawn: 23,
      cols: 5,
      stacks: [[1.6, -11]],
      pane: { w: 1.7, h: 1.6, bars: 2, trim: stone, frame: 0x4a3a44 },
      skip: (i) => i === 2 || i === 3,
    })
    rubble(f.front, 0, 17, 0.6, 6.4, 0.03)
    for (const [m, y] of [
      [1.7, 1.3],
      [5.1, 1.3],
      [15.3, 1.3],
      [1.7, 4.5],
      [5.1, 4.5],
      [15.3, 4.5],
    ])
      pane(f.front, m, y, {
        w: 1.7,
        h: 1.6,
        bars: 2,
        trim: stone,
        frame: 0x4a3a44,
      })
    // The square entry bay with its flat, battlemented roof.
    box(2.6, -1, 1.5, 6, 8.4, 3, cream, shingle)
    const bay: Plane = { x: -0.4, z: 3, dx: 1, dz: 0, long: 6 }
    rubble(bay, 0, 6, 0, 7.4, 0.03)
    for (let i = 0; i < 5; i++)
      box(0 + i * 1.32, 7.4, 2.8, 0.75, 0.7, 0.5, stone)
    round_(bay, 3, 0.4, 2.2, 3.3, 0.08, [stone])
    round_(bay, 3, 0.4, 1.6, 2.8, 0.13, [0x4a2c44])
    pane(bay, 3, 4.6, { w: 2.6, h: 1.7, bars: 3, trim: stone })
    dormer(-4.6, 6.9, -0.6, 2.2, cream, 0x7a4a44, stone)
    letters(
      "ΦΓΔ",
      { ...f.front, z: 0 },
      3.4,
      3.35,
      0.95,
      0xd8cede,
      0.2,
      0x4a2a7a,
    )
    flag(-8, 0, 5, [0x5a2f9a], 6.5)
    flag(8.6, 0, 5, [0xb8283a, white, 0x26407e], 6.5)
    box(0, -0.2, 6.5, 15, 0.3, 5, 0x7d7488)
    for (const [u, v] of [
      [-5, 6],
      [-3.6, 7],
      [6, 6.4],
    ])
      chair(u, v, 0.1, 0x7a4fa0)
    net(-1, 16, 9)
    box(6.8, -10, -31, 4, 16, 20, cream, shingle)
  }
  {
    // 22: a big apartment block in two tones.
    const f = house({
      at: [-519.7, -404.7, -0.765, 21, 49.7],
      floors: 6,
      wall: 0x6a4a52,
      roof: "flat",
      trim: 0x8a7f98,
      tall: 3,
      skip: only(3),
      pane: { w: 1.7, plain: true },
    })
    for (let j = 1; j < 6; j++)
      for (const q of [-7.5, 0, 7.5]) {
        box(q, 0.9 + j * 3, 0.8, 4, 0.16, 1.6, 0x8a7f98)
        rail(q - 1.9, q + 1.9, 1.05 + j * 3, 1.5, 0x8a7f98, 0.6, 0.9)
      }
    door(f.front, 10.5, 0.1, glass, 2.4, 2.9)
  }
  {
    // 28, Alpha Phi, 1905: brick with quoins and an Ionic porch.
    const f = house({
      at: [-536, -390, -0.785, 18.3, 25.2],
      floors: 2,
      wall: brick,
      roof: "gable",
      pitch: 4.6,
      dormers: 3,
      cols: 5,
      tall: 3.4,
      stacks: [
        [-7.6, -6],
        [7.6, -6],
      ],
      skip: (i, j) => j === 0 && i === 2,
      pane: { h: 2 },
    })
    for (const q of [0, 18.3 - 0.8])
      for (let y = 1; y < 7.2; y += 1)
        on(f.front, q, q + (y % 2 ? 0.8 : 0.6), y, y + 0.62, 0.09, pale)
    on(f.front, 0, 18.3, 4.25, 4.5, 0.1, pale)
    portico(0, 0.9, 8.4, 3, 2.8, white, 4, 0)
    rail(-4.2, 4.2, 4.4, 2.6, white, 0.45, 0.8)
    door(f.front, 9.15, 0.9, 0x2f3f5a, 1.5)
    letters("ΑΦ", f.front, 9.15, 5.6, 1.05, 0xd8cede, 0.22, 0x7a2f4a)
    hedge(-9, -4.6, 1.2)
    hedge(4.6, 9, 1.2)
    for (const q of [-2.8, 2.8]) chair(q, 1.3, 0.95, 0xd8cede)
  }
  // Across Carroll. 104, the Bunn house, 1878: cream brick, a mansard roof and
  // the stump of a central tower.
  {
    house({
      at: [-567.7, -359.9, -0.793, 18, 21.3],
      floors: 2,
      wall: tan,
      roof: "mansard",
      pitch: 3.4,
      dormers: 4,
      cols: 5,
      tile: 0x5a4a66,
      pane: { w: 1, h: 2.1, arch: true },
      skip: (i) => i === 2,
    })
    box(0, -1, 0.6, 4.2, 12.6, 2.4, tan, shingle)
    const t: Plane = { x: -2.1, z: 1.8, dx: 1, dz: 0, long: 4.2 }
    door(t, 2.1, 0.9, 0x5a2f3a, 1.8)
    pane(t, 1.2, 4.6, { w: 0.9, h: 2.1, arch: true })
    pane(t, 3, 4.6, { w: 0.9, h: 2.1, arch: true })
    pane(t, 2.1, 8.3, { w: 1.2, h: 2, arch: true })
    hip(0, 11.6, 0.6, 5, 2.6, 3.2, 0x5a4a66)
    box(-5.7, 0.4, 1.6, 6.4, 0.4, 3, 0x9a8c98)
    for (const x of [-8.6, -6.6, -4.6, -2.8]) column(x, 0.8, 2.8, 2.7, 0.14)
    box(-5.7, 3.5, 1.5, 6.8, 0.4, 3.4, white, 0x5a4a66, PLAIN, 0.3)
    hedge(2.6, 9, 1.2)
  }
  {
    // 112, brick flats.
    const f = house({
      at: [-583.7, -343.8, -0.764, 10.3, 24.5],
      floors: 3,
      wall: rust,
      roof: "flat",
      cols: 3,
      skip: only(1),
    })
    portico(0, 0.9, 2.8, 2.7, 1.5)
    door(f.front, 5.15, 0.9, 0x3a2f4a)
  }
  {
    // 120, Delta Delta Delta: an 1874 house Frank Riley made classical in 1926,
    // painted white.
    const f = house({
      at: [-601.9, -330.7, -0.766, 16.7, 27.3],
      floors: 3,
      wall: 0xbdb0b8,
      trim: 0xd2c8d6,
      roof: "flat",
      cols: 5,
      lawn: 9,
      pane: { h: 1.9, shutter: 0x33405a, frame: 0x8a8098 },
      skip: only(2),
    })
    for (const q of [0, 15.9])
      for (let y = 1; y < 9.6; y += 1)
        on(f.front, q, q + (y % 2 ? 0.8 : 0.55), y, y + 0.6, 0.09, 0x9a8f9e)
    portico(0, 0.9, 3.6, 3, 1.8, 0xd2c8d6, 4, 0)
    rail(-1.9, 1.9, 4.4, 1.6, 0xd2c8d6, 0.4, 0.8)
    door(f.front, 8.35, 0.9, 0x26407e)
    round_(f.front, 8.35, 3.5, 1.7, 0.95, 0.13, [0xffdaab, LIGHT, 0.9])
    letters("ΔΔΔ", f.front, 8.35, 6.25, 0.95, 0xe0a848, 0.22, 0x26407e)
    hedge(-8, -2.2, 1.2)
    hedge(2.2, 8, 1.2)
    for (const q of [-1, 1]) box(q * 3.4, 0, 6.4, 0.5, 1.5, 0.5, 0x9a8f9e)
  }
  {
    // 124, Kappa Sigma, 1923: Riley's Georgian front, back by the lake.
    const f = house({
      at: [-652.6, -379.8, -0.616, 24.3, 16.9],
      floors: 3,
      wall: brick,
      trim: white,
      pitch: 3.6,
      cols: 7,
      lawn: 0,
      skip: only(3),
    })
    portico(0, 0.9, 5, 3.1, 1.8, white, 4)
    door(f.front, 12.15, 0.9, 0x2f6a4a, 1.8)
    letters("ΚΣ", f.front, 12.15, 7.9, 1.3, 0x2f8a5a, 0.22, white)
    // 108, Kappa Alpha Theta, behind its three arches.
    const g = house({
      at: [-630.2, -393.4, -0.785, 17, 12],
      floors: 3,
      wall: 0x6f5148,
      tile: clay,
      pitch: 2.6,
      cols: 5,
      lawn: 0,
      skip: (i, j) => j === 0 && i > 0 && i < 4,
    })
    for (const m of [5, 8.5, 12])
      round_(g.front, m, 0.6, 2.2, 3.2, 0.1, [0xffc49d, LIGHT, 0.9])
    letters("ΚΑΘ", g.front, 8.5, 4.3, 0.95, 0xe0a848)
    // 130, Pi Beta Phi, and the Nottingham co-op beside it.
    const p = house({
      at: [-686.7, -368.1, -0.312, 17.2, 20],
      floors: 3,
      wall: 0x8a5550,
      cols: 5,
      dormers: 3,
      lawn: 0,
      skip: only(2),
    })
    portico(0, 0.9, 3.4, 2.9)
    door(p.front, 8.6, 0.9, 0x7a1f3a)
    letters("ΠΒΦ", p.front, 8.6, 4.5, 0.95, 0x9fb4d8, 0.2, 0x5a1a2c)
    house({
      at: [-708, -355, -0.7, 16, 18],
      floors: 3,
      wall: cream,
      tile: clay,
      cols: 4,
      lawn: 0,
    })
  }
  {
    // New Langdon, student flats: brick piers, metal bays, glass at the street.
    const f = house({
      at: [-630.3, -304.6, -0.766, 41.5, 30],
      floors: 5,
      wall: 0x6a4550,
      roof: "flat",
      trim: 0x5a5474,
      cols: 14,
      base: 0.4,
      skip: (_, j) => j === 0,
      pane: { w: 1.6, h: 1.9, plain: true },
    })
    for (let i = 0; i < 6; i++) {
      const x = -17.4 + i * 6.95
      if (i % 2) {
        box(x, 3.6, 0.6, 5.4, 12.4, 1.2, 0x5f6284, 0x4a4468)
        for (let j = 0; j < 4; j++) {
          const p: Plane = { x: x - 2.7, z: 1.2, dx: 1, dz: 0, long: 5.4 }
          pane(p, 1.4, 4.4 + j * 3.1, { w: 1.9, h: 2, plain: true })
          pane(p, 4, 4.4 + j * 3.1, { w: 1.9, h: 2, plain: true })
        }
      }
      const [c, kind, glow] = lamp(0.9, glass, 0.25)
      on(f.front, 20.75 + x - 3, 20.75 + x + 3, 0.2, 3.1, 0.1, c, kind, glow)
    }
    box(0, 3.2, 1.2, 9, 0.3, 2.4, 0x4a4468)
    sign("NEW LANGDON", 0, 3.6, 2.42, 0.16, 0xffe5aa, [1, 0])
    box(-10, -9, -55, 21, 21, 40, 0x5f4250, shingle, k.WINDOWS, 0.1)
  }
  {
    // Down the lane beside it: 144, Theta Delta Chi, orange brick with a tall
    // white pavilion around an arched window, and 142, Alpha Sigma Phi.
    const f = house({
      at: [-679.3, -337.1, -0.764, 20, 16],
      floors: 3,
      wall: 0x9a6248,
      trim: white,
      roof: "flat",
      cols: 6,
      base: 0.3,
      lawn: 0,
      pane: { shutter: white, bars: 2 },
      skip: (i) => i === 2 || i === 3,
    })
    box(0, -1, 0.5, 6, 11, 1, 0x9a6248)
    const p: Plane = { x: -3, z: 1, dx: 1, dz: 0, long: 6 }
    for (const m of [0.25, 1, 5, 5.75])
      on(p, m - 0.22, m + 0.22, 0, 9.6, 0.14, white)
    gable(0, 10, 0.5, 7, 2, 1.6, slate, false, white, 0.3)
    box(0, 9.5, 0.6, 6.8, 0.6, 1.6, white)
    pane(p, 3, 3.8, { w: 2.3, h: 5, arch: true, bars: 4, trim: white })
    door(p, 3, 0.2, white, 1.9, 2.7)
    letters(
      "ΘΔΧ",
      f.front,
      16.4,
      5.9,
      0.95,
      [0x2b2440, white, 0x3b5fc0],
      0.22,
      0x5a3028,
    )
    const g = house({
      at: [-661, -315.2, -0.767, 13.7, 23.4],
      floors: 3,
      wall: brick,
      cols: 5,
      dormers: 2,
      lawn: 0,
      skip: only(2),
    })
    portico(0, 0.9, 4, 3)
    door(g.front, 6.85, 0.9, 0x4a2c2c)
    letters("ΑΣΦ", g.front, 6.85, 4.4, 0.95, 0xe0a848)
  }
  {
    // 152, Alpha Chi Omega, 1927: Georgian brick, keystones, parapet gables.
    const f = house({
      at: [-658, -273.9, -0.749, 27, 26.8],
      floors: 3,
      wall: 0x844a48,
      trim: white,
      roof: "gable",
      pitch: 4.6,
      cols: 8,
      dormers: 5,
      skip: (i, j) => j === 0 && (i === 3 || i === 4),
      pane: { w: 1.1, bars: 2 },
    })
    for (const q of [-13.6, 13.6]) {
      box(q, 9, -13.4, 0.7, 2.4, 28.4, 0x844a48, white)
      box(q, 11, -13.4, 0.7, 4.6, 5, 0x844a48, white)
      box(q, 11.4, -9.4, 0.7, 2, 3, 0x844a48, white)
    }
    on(f.front, 0, 27, 3.85, 4.1, 0.1, white)
    portico(0, 0.9, 4.6, 3.1, 2, white, 4)
    door(f.front, 13.5, 0.9, 0x8c1f30, 1.8)
    letters("ΑΧΩ", f.front, 13.5, 6.05, 1.15, 0xe0a848, 0.24, 0x5a1a2c)
    for (let i = 0; i < 7; i++)
      if (i !== 3) hedge(-13 + i * 3.7, -10 + i * 3.7, 1.2)
  }
  {
    // 601 North Henry, Kappa Kappa Gamma, 1929: rough stone, stepped gables.
    const f = house({
      at: [-678.1, -255.7, -0.77, 18.1, 33.2],
      floors: 3,
      wall: stone,
      stone: 0x8a7c74,
      roof: "cross",
      pitch: 7.6,
      tile: 0x5a4658,
      cols: 5,
      tall: 3,
      stacks: [[-6, -16]],
      pane: { w: 1.5, h: 1.6, bars: 2, trim: cream, frame: 0x4a3a44 },
      first: { arch: true, h: 2.2, w: 1.7 },
      skip: only(2),
    })
    rubble(f.front, 0, 18.1, -0.5, 1.5, 0.08)
    // The stepped gable over the front.
    for (let i = 0; i < 6; i++) {
      const w = 18.1 - i * 3
      box(0, 9.9 + i * 1.35, 0, w, 1.35, 0.9, stone)
      for (const q of [-1, 1])
        box((q * (w - 1.4)) / 2, 11.25 + i * 1.35, 0, 1.5, 0.24, 1.1, cream)
    }
    pane({ ...f.front, z: 0.46 }, 7.5, 10.8, {
      w: 1.4,
      h: 1.9,
      bars: 2,
      trim: cream,
    })
    pane({ ...f.front, z: 0.46 }, 10.6, 10.8, {
      w: 1.4,
      h: 1.9,
      bars: 2,
      trim: cream,
    })
    pane({ ...f.front, z: 0.46 }, 9.05, 14.2, { w: 1, h: 1.5, trim: cream })
    round_(f.front, 9.05, 0.2, 3, 3.9, 0.12, [cream])
    round_(f.front, 9.05, 0.2, 2.1, 3.3, 0.17, [0x4a3a5a])
    box(-5.4, 0.6, 0.7, 3.6, 3.1, 1.4, stone, shingle)
    pane({ x: -7.2, z: 1.4, dx: 1, dz: 0, long: 3.6 }, 1.8, 1.4, {
      w: 2.8,
      h: 1.8,
      bars: 3,
      trim: cream,
    })
    letters("ΚΚΓ", f.front, 9.05, 7.05, 1.1, 0x7fb0e8, 0.24, 0x1f2f5a)
    steps(0, 0, 3.4, 0.3)
    hedge(3, 9, 1.3)
  }
  // Across Henry. 200, Chi Phi, 1928: brick and timber, with a great hall.
  {
    const f = house({
      at: [-715.5, -232.2, -0.776, 14, 28.4],
      floors: 2,
      wall: 0x744045,
      roof: "cross",
      pitch: 7,
      lawn: 16,
      cols: 4,
      tall: 3.3,
      stacks: [[5.2, -7]],
      pane: { w: 1.5, h: 1.8, bars: 2, trim: cream, frame: 0x4a3a44 },
      skip: (i, j) => j === 0 && (i === 1 || i === 2),
    })
    // Timber in the gable.
    for (let i = 0; i < 9; i++) {
      const y = 7.5 + i * 0.72,
        w = 6.8 * (1 - i / 9.6)
      on(f.front, 7 - w, 7 + w, y, y + 0.72, 0.1, 0xb8a58c)
    }
    for (const u of [-4.4, -2.2, 0, 2.2, 4.4])
      on(
        f.front,
        7 + u - 0.14,
        7 + u + 0.14,
        7.5,
        7.5 + 6.3 * (1 - abs(u) / 7),
        0.14,
        0x4a3038,
      )
    on(f.front, 0.4, 13.6, 7.4, 7.7, 0.15, 0x4a3038)
    pane(f.front, 7, 8.6, { w: 1.8, h: 1.8, bars: 2, trim: 0x4a3038 })
    round_(f.front, 7, 0.4, 3, 3.6, 0.1, [stone])
    round_(f.front, 7, 0.4, 2, 3, 0.15, [0x5a2a2c])
    steps(0, 0, 3, 0.4)
    letters("ΧΦ", f.front, 7, 4.6, 1.15, 0xd84a4a, 0.22, 0x1f2f5a)
    flag(-6.4, 0, 9, [0xb8283a, 0x26407e], 6)
    cornhole(0.4, 10, 0xb8283a)
    hedge(-7, -2, 1.2)
  }
  {
    // 210: rust brick over a rough stone arcade, gables and balconies.
    const f = house({
      at: [-726.6, -216.8, -0.776, 16.3, 39.1],
      floors: 3,
      wall: rust,
      roof: "cross",
      pitch: 4.6,
      lawn: 12,
      cols: 4,
      base: 3.4,
      tile: 0x54486a,
      skip: (i, j) => i > 1 && j === 0,
    })
    rubble(f.front, 0, 16.3, -0.5, 3.6, 0.1)
    for (const m of [2.8, 6.6])
      round_(f.front, m, 0, 2.4, 2.9, 0.14, [glass, LIGHT, 0.25])
    round_(f.front, 12, 0, 3.6, 3.3, 0.14, [0xffc49d, LIGHT, 0.7])
    box(4, 3.4, 1.2, 7.6, 0.3, 2.4, stone)
    rail(0.4, 7.6, 3.7, 2.3)
    for (const x of [0.4, 4, 7.6]) box(x, 0, 2.2, 0.7, 4.8, 0.7, stone)
    pane(f.front, 12, 4, { w: 2.4, h: 2.2, bars: 3 })
    gable(-4.2, 12.8, 0.4, 7.4, 4, 3, 0x54486a, false, rust)
    pane(f.front, 4, 13, { w: 1.4, h: 1.6 })
  }
  {
    // 216, Tau Kappa Epsilon, 1967: brown brick, metal panels, red letters, and
    // a big raised lawn behind a block wall.
    const f = house({
      at: [-741.6, -201.2, -0.768, 18, 25],
      floors: 3,
      wall: 0x5f423f,
      roof: "none",
      base: 0.8,
      tall: 3.3,
      lawn: 11,
      cols: 5,
      skip: () => true,
    })
    for (const m of [6.2, 12.9, 16.4])
      for (const j of [0, 1]) {
        on(f.front, m - 0.9, m + 0.9, 3.9, 10.7, 0.05, 0x554c5c)
        pane(f.front, m, 5.1 + j * 3.4, { w: 1.7, h: 1.5, plain: true })
      }
    for (let i = 0; i < 5; i++)
      pane(f.front, 6.2 + i * 2.55, 0.9, {
        w: 2.2,
        h: 2.3,
        plain: true,
        bars: 1,
        lit: 0.8,
      })
    pane(f.front, 2.4, 7.8, { w: 3.4, h: 1.1, plain: true, bars: 2 })
    box(1.6, 10.7, -12.4, 14.9, 1.4, 25.4, 0x4f4860, shingle)
    box(-7.4, 10.7, -13, 3.2, 0.5, 24, 0x4f4860, shingle)
    rail(-5.6, 9, 12.1, 0, 0x6a637c, 0.9, 0.8)
    box(1.5, 0.4, 0.6, 14, 0.4, 1.2, 0x9a5a3a)
    door(f.front, 1.5, 0.4, 0xc8283a, 1.3, 2.7, 0x4f4860)
    letters("ΤΚΕ", f.front, 9.5, 7.1, 1.35, 0xe0384a, 0.24)
    // The lawn stands on a wall of split block.
    box(2, -0.4, 6.8, 17, 1.4, 8.6, 0x42604e, 0x466650)
    const wallside: Plane = { x: -6.5, z: 11.1, dx: 1, dz: 0, long: 17 }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 24; i++)
        on(
          wallside,
          i * 0.71,
          i * 0.71 + 0.68,
          -0.3 + j * 0.42,
          0.08 + j * 0.42,
          0.04,
          pick([0x8a705c, 0x7a6254, 0x967a62]),
        )
    box(2, 1, 11, 17.2, 0.16, 0.6, 0xb09c80)
    for (const u of [-1, 1.5, 4]) chair(u, 5, 1, pick([0xb8283a, 0xd8cede]))
    grill(7.5, 4)
  }
  {
    // 222, Acacia, 1927: dark brick with a crenellated tower to the street, the
    // door round the side on Lakelawn, and a balustraded terrace out front.
    const f = house({
      at: [-757.3, -187.2, -0.747, 12.1, 20.8],
      floors: 2,
      wall: 0x633a3c,
      base: 1.6,
      roof: "gable",
      pitch: 4,
      tile: 0x5f3444,
      lawn: 0,
      cols: 3,
      pane: { w: 1.6, h: 1.7, bars: 3, trim: stone, frame: 0x6a3048 },
      skip: () => true,
    })
    box(1.2, -1, -3.2, 8.6, 14.6, 7.4, 0x633a3c, shingle)
    const t: Plane = { x: -3.1, z: 0.5, dx: 1, dz: 0, long: 8.6 }
    for (let i = 0; i < 6; i++)
      box(-2.6 + i * 1.52, 13.6, 0.2, 0.9, 0.9, 0.7, 0x633a3c, stone)
    for (const z of [-5, -3, -1])
      for (const q of [-2.8, 5.2])
        box(q, 13.6, z, 0.7, 0.9, 0.9, 0x633a3c, stone)
    on(t, 0, 8.6, 13.1, 13.35, 0.08, 0x7a4a4c)
    for (const [y, h] of [
      [1.7, 3],
      [6.6, 2.2],
      [10.2, 2],
    ])
      pane(t, 4.3, y, {
        w: 4,
        h,
        bars: 5,
        trim: stone,
        frame: 0x6a3048,
        lit: 0.8,
      })
    for (const m of [3.2, 4.3, 5.4])
      on(t, m - 0.3, m + 0.3, 5.3, 6, 0.1, m === 4.3 ? 0xe0a848 : 0xb09c80)
    sign("ACACIA", 1.2, 9.05, 0.7, 0.2, 0xe0b85a, [1, 0], LIGHT, 0.9)
    // The Lakelawn side.
    const s = f.left
    round_(s, 13.6, 0.8, 2.4, 3.3, 0.1, [stone])
    round_(s, 13.6, 0.8, 1.5, 2.7, 0.15, [0x5a2438])
    for (const m of [5, 9, 17.4])
      dormer(-5, 8, -20.8 + m, 1.8, 0x5f3444, 0x5f3444)
    // The terrace.
    box(0, -0.5, 5.4, 12, 1.5, 9, 0x6a4648, 0x9a8c98)
    for (let x = -5.7; x < 6; x += 0.62)
      ring(x, 1, 9.6, 0.13, 0.13, 0.75, cream, 0, 6)
    box(0, 1.75, 9.6, 12.2, 0.2, 0.45, cream)
    for (const x of [-6, 0, 6]) box(x, 1, 9.6, 0.6, 1.2, 0.6, cream)
    for (const [u, v] of [
      [-3, 5],
      [-1.4, 4.4],
      [3, 6],
    ])
      chair(u, v, 1, 0xe0a848)
  }
  {
    // 228 and 234, flats between Lakelawn and Howard.
    house({
      at: [-786, -170.4, -0.762, 29, 22],
      floors: 4,
      wall: 0x7a5a52,
      roof: "flat",
      cols: 9,
      lawn: 0,
    })
    const f = house({
      at: [-789, -160.4, -0.785, 16.5, 9],
      floors: 3,
      wall: 0x86625a,
      roof: "hip",
      cols: 5,
      lawn: 14,
      skip: only(2),
    })
    portico(0, 0.9, 3, 2.8)
    door(f.front, 8.25, 0.9, 0x3a5a4a)
  }
  {
    // 240, flats on the bend.
    const f = house({
      at: [-800.8, -137.4, -0.752, 16.7, 28.7],
      floors: 4,
      wall: 0x8a6250,
      roof: "flat",
      base: 0.3,
      cols: 5,
      skip: only(2),
      pane: { w: 1.9, h: 1.5, plain: true, bars: 1 },
    })
    door(f.front, 8.35, 0.2, glass, 2.2, 2.6)
    box(0, 3, 0.8, 5, 0.24, 1.7, slate)
  }
  {
    // Pi Kappa Phi, then 250, half-timbered in 1906.
    const f = house({
      at: [-821.5, -131.3, 0.011, 11.6, 17.5],
      floors: 3,
      wall: 0x7a4a4c,
      trim: cream,
      cols: 4,
      pitch: 3,
      dormers: 2,
      skip: (i, j) => j === 0 && (i === 1 || i === 2),
    })
    portico(0, 0.9, 5, 2.9, 2.2, white, 4, 0)
    rail(-2.5, 2.5, 4.3, 2, white, 0.45, 0.8)
    door(f.front, 5.8, 0.9, 0x26407e)
    letters("ΠΚΦ", f.front, 5.8, 6.35, 0.95, 0xe0b85a, 0.24, 0x26407e)
    const t = house({
      at: [-837, -131.4, 0, 14.4, 21],
      floors: 3,
      wall: 0xb8a58c,
      roof: "gable",
      pitch: 4.4,
      cols: 5,
      tile: 0x54405a,
      pane: { bars: 2, trim: 0x4a3038, frame: 0x6a5a68 },
      skip: only(2),
    })
    const timber = 0x4a3038
    on(t.front, 0, 14.4, -0.5, 3.9, 0.04, brick)
    for (const m of [1.44, 4.32, 10.08, 12.96])
      pane(t.front, m, 1.65, { bars: 2, trim: cream })
    for (const p of [t.front, t.left, t.right]) {
      for (const y of [4, 7, 9.9])
        on(p, -0.1, p.long + 0.1, y, y + 0.26, 0.12, timber)
      for (let u = 0; u <= p.long; u += p.long / 10)
        on(p, u - 0.1, u + 0.1, 4, 10, 0.03, timber)
    }
    for (const q of [-4.1, 4.1]) {
      box(q, 4, 0.5, 5, 6.4, 1, 0xb8a58c)
      gable(q, 10.4, 0.2, 5.9, 3.4, 4, 0x54405a, false, 0xb8a58c)
      const p: Plane = { x: q - 2.5, z: 1, dx: 1, dz: 0, long: 5 }
      for (const u of [0, 1.1, 3.9, 5])
        on(p, u - 0.12, u + 0.12, 4, 10.4, 0.05, timber)
      for (const y of [4, 7.1, 10.2])
        on(p, -0.1, 5.1, y, y + 0.26, 0.08, timber)
      for (const y of [4.8, 7.9])
        pane(p, 2.5, y, { w: 1.9, h: 1.8, bars: 3, trim: timber })
      on(p, 2.38, 2.62, 10.4, 13.2, 0.1, timber)
    }
    door(t.front, 7.2, 0.9, 0x5a2a2c)
    steps(0, 0, 2.4, 0.9)
    hedge(-7, -1.8, 1.6)
    hedge(1.8, 7, 1.6)
  }
  {
    // Delta Theta Sigma's narrow brick house.
    const f = house({
      at: [-852.1, -132.1, 0.04, 9.4, 24],
      floors: 3,
      wall: 0x6d4244,
      roof: "cross",
      pitch: 4.2,
      cols: 3,
      skip: only(1),
    })
    portico(0, 0.9, 7.6, 2.8, 2.4, white, 4, 0)
    door(f.front, 4.7, 0.9, 0x2f5a44)
    letters("ΔΘΣ", f.front, 4.7, 7.05, 0.9, 0xe0b85a, 0.24, 0x2f5a44)
  }
  {
    // 260, Phi Kappa Sigma, 1926: Riley's red brick behind a tall round portico.
    const f = house({
      at: [-865.9, -137.3, 0.04, 16, 26],
      floors: 3,
      wall: 0x86444a,
      trim: white,
      cols: 5,
      pitch: 3.6,
      lawn: 9,
      stacks: [[-6.4, -9]],
      pane: { bars: 2, h: 1.9 },
      skip: only(2),
    })
    const r = 4.6,
      n = 6
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI,
        b = ((i + 1) / 12) * PI
      for (const [y0, y1, R, c] of [
        [-0.5, 0.9, r + 0.4, 0x9a8c98],
        [7.8, 8.7, r + 0.2, white],
        [8.7, 8.95, r + 0.55, white],
      ])
        quad(
          [cos(b) * R, y0, sin(b) * R],
          [cos(a) * R, y0, sin(a) * R],
          [cos(a) * R, y1, sin(a) * R],
          [cos(b) * R, y1, sin(b) * R],
          c,
          PLAIN,
          0.3,
        )
      for (const [y, R, c] of [
        [0.9, r + 0.4, 0x9a8c98],
        [8.95, r + 0.55, 0x8a8098],
      ])
        quad(
          [0, y, 0],
          [cos(b) * R, y, sin(b) * R],
          [cos(a) * R, y, sin(a) * R],
          [0, y, 0.01],
          c,
          PLAIN,
          0.2,
        )
      const m = (a + b) / 2
      box(cos(m) * (r + 0.4), 8.95, sin(m) * (r + 0.4), 0.2, 0.9, 0.2, white)
    }
    for (let i = 0; i < n; i++) {
      const a = (0.06 + (0.88 * i) / (n - 1)) * PI
      column(cos(a) * r, 0.9, sin(a) * r, 6.9, 0.36)
    }
    steps(0, r + 0.2, 3.4, 0.9)
    door(f.front, 8, 0.9, 0x2b2440, 1.8, 2.8)
    pane(f.front, 8, 4.7, { w: 1.8, h: 2.6, arch: true, bars: 2, trim: white })
    letters(
      "ΦΚΣ",
      { x: -8, z: r + 0.35, dx: 1, dz: 0, long: 16 },
      8,
      7.86,
      0.62,
      0xe0a848,
      0.1,
    )
  }
  {
    // 270, Gamma Phi Beta, 1926: Mediterranean, a corner tower and an arched
    // entry under a clay roof.
    const f = house({
      at: [-891, -136.4, 0.028, 16.1, 33.1],
      floors: 3,
      wall: 0xad8f78,
      trim: cream,
      tile: clay,
      pitch: 2.8,
      cols: 5,
      lawn: 8,
      pane: { bars: 2 },
      first: { arch: true, h: 2.2, w: 1.4 },
      skip: (i, j) => i === 0 || (j === 0 && i === 3),
    })
    box(-6, -1, -2.6, 6, 15, 6.4, 0xad8f78)
    hip(-6, 14, -2.6, 7.2, 2.2, 7.6, clay, 0.16)
    const t: Plane = { x: -9, z: 0.6, dx: 1, dz: 0, long: 6 },
      l: Plane = { x: -9, z: -5.8, dx: 0, dz: 1, long: 6.4 }
    for (const p of [t, l]) {
      on(p, 0, p.long, 13.4, 14, 0.1, cream)
      on(p, 0, p.long, 10.2, 10.45, 0.08, cream)
      for (const m of [1.6, 3, 4.4])
        pane(p, m, 11, { w: 0.9, h: 2, arch: true, plain: true })
      pane(p, 3, 7.4, { w: 1.4, h: 2 })
      pane(p, 3, 4.2, { w: 1.4, h: 2 })
      pane(p, 3, 0.9, { w: 1.8, h: 2.4, arch: true })
    }
    box(3.2, -1, 1.1, 4.4, 5.2, 2.2, 0xad8f78, clay)
    hip(3.2, 4.2, 1, 5, 1, 3, clay, 0.16)
    const e: Plane = { x: 1, z: 2.2, dx: 1, dz: 0, long: 4.4 }
    round_(e, 2.2, 0.2, 2.9, 3.7, 0.08, [cream])
    round_(e, 2.2, 0.2, 2.1, 3.1, 0.13, [0x5a2f3a])
    rail(-0.6, 7, 7.1, 0.5, iron, 0.4, 0.9)
    box(3.2, 7, 0.3, 8, 0.16, 0.7, cream)
    letters("ΓΦΒ", f.front, 11.2, 5.25, 1.05, 0xe8a8b4, 0.24, 0x5a3028)
    hedge(-8, 0.6, 1.8)
  }
  // Across Frances. The Lowell Center, with 602 and 614 in front of it.
  {
    house({
      at: [-953, -152, 0.027, 56, 60],
      floors: 7,
      wall: 0x7a5a50,
      roof: "flat",
      cols: 16,
      tall: 3,
      lawn: 0,
      pane: { plain: true, w: 1.4 },
    })
    const a = house({
      at: [-936.5, -132.8, 0.043, 16.2, 17.9],
      floors: 3,
      wall: 0x9a7f6a,
      roof: "gable",
      pitch: 4,
      cols: 5,
      dormers: 3,
      skip: only(2),
    })
    portico(0, 0.9, 5, 2.9, 2, white, 4)
    door(a.front, 8.1, 0.9, 0x3a5a4a)
    // 614, 1889, with an onion dome on its corner turret.
    const b = house({
      at: [-975.3, -135.2, 0, 13.7, 26],
      floors: 3,
      wall: 0x8d8078,
      pitch: 5,
      cols: 4,
      skip: (i, j) => i === 3 || (j === 0 && i === 1),
    })
    ring(5.2, -1, 0, 2.7, 2.7, 13, 0x8d8078, 0, 12)
    for (const y of [1.5, 4.6, 7.7])
      for (const a of [-0.9, 0, 0.9]) {
        const x = 5.2 + sin(a) * 2.68,
          z = cos(a) * 2.68
        pane(
          {
            x: x - cos(a) * 0.6,
            z: z + sin(a) * 0.6,
            dx: cos(a),
            dz: -sin(a),
            long: 1.2,
          },
          0.6,
          y,
          { w: 0.9 },
        )
      }
    ring(5.2, 12, 0, 2.9, 3.3, 1, slate, 0, 12)
    ring(5.2, 13, 0, 3.3, 1.8, 1.6, slate, 0, 12)
    ring(5.2, 14.6, 0, 1.8, 0.1, 1.8, slate, 0, 12)
    portico(-2, 0.9, 5, 2.8, 2, white, 3, 0)
    door(b.front, 5.1, 0.9, 0x5a2f3a)
    // The Round House.
    k.place(-1003, -152, 0, height(-1003, -152) + 0.3)
    ring(0, -3, 0, 14.4, 14.4, 27, 0x86645a, shingle, 28, k.WINDOWS, 0.1)
    for (let y = 3; y < 24; y += 3)
      ring(0, y, 0, 14.8, 14.8, 0.34, 0xa3927f, 0, 28)
    box(8, -3, 4, 24, 14, 22, 0x86645a, shingle, k.WINDOWS, 0.1)
    // 636, the Zoe Bayliss co-op, 1928: a small French chateau.
    const c = house({
      at: [-1051.7, -136.8, 0.029, 20, 15.6],
      floors: 2,
      wall: cream,
      trim: stone,
      pitch: 7,
      cols: 5,
      dormers: 3,
      tile: 0x54486a,
      stacks: [[-7, -8]],
      pane: { w: 1.4, bars: 2, frame: 0x4a3a44 },
      skip: (i, j) => i === 4 || (j === 0 && i === 2),
    })
    for (const u of [0, 2.7, 5.4, 8, 10.7, 13.4, 16])
      on(c.front, u, u + 0.24, 4, 7, 0.12, 0x5a4048)
    on(c.front, 0, 16.2, 3.9, 4.14, 0.13, 0x5a4048)
    ring(8, -1, -1, 3.2, 3.2, 10.6, cream, 0, 6)
    for (const y of [1.4, 4.4, 7.2])
      for (const a of [-PI / 3, 0, PI / 3]) {
        const x = 8 + sin(a) * 2.8,
          z = -1 + cos(a) * 2.8
        pane(
          {
            x: x - cos(a) * 0.8,
            z: z + sin(a) * 0.8,
            dx: cos(a),
            dz: -sin(a),
            long: 1.6,
          },
          0.8,
          y,
          { w: 1, trim: stone },
        )
      }
    ring(8, 9.6, -1, 3.8, 0.1, 6.4, 0x54486a, 0, 6, PLAIN, 0.16)
    round_(c.front, 10, 0.5, 2, 3, 0.12, [stone])
    round_(c.front, 10, 0.5, 1.4, 2.5, 0.16, [0x4a2c44])
    box(0, -0.3, 4, 22, 1.4, 0.5, stone, cream)
  }

  // ------------------------------------------------------- the town side, west
  {
    // Kennedy Manor, 1929, and the Davies house, 1874.
    const f = house({
      at: [-465, -421.2, 2.369, 35.5, 30.6],
      floors: 6,
      wall: 0x7d4a48,
      trim: cream,
      roof: "flat",
      cols: 11,
      tall: 3,
      stone: cream,
      base: 3.2,
      skip: only(5),
    })
    for (const m of [2, 8.4, 27, 33.4])
      pane(f.front, m, 0.6, { w: 1.6, h: 2, arch: true, plain: true })
    round_(f.front, 17.75, 0, 3, 3.6, 0.2, [0xffc49d, LIGHT, 0.9])
    for (const q of [-1, 1]) column(q * 2.2, 0, 0.6, 4, 0.3, cream)
    box(0, 4, 0.5, 6, 0.6, 1.4, cream)
    const g = house({
      at: [-498.8, -389.3, 2.376, 11.1, 15.9],
      floors: 2,
      wall: 0xb09a80,
      roof: "cross",
      pitch: 3,
      cols: 3,
      tall: 3.5,
      tile: clay,
      lawn: 2,
      pane: { w: 0.85, h: 2.3, trim: 0x6a4a48 },
      skip: only(1),
    })
    portico(0, 0.9, 9, 2.8, 2.2, 0xc9b9a0, 5, 0)
    door(g.front, 5.55, 0.9, 0x5a2f3a)
    pane(g.front, 5.55, 8.4, { w: 1.6, h: 1.3, arch: true })
    const c = house({
      at: [-514, -374.6, 2.343, 18, 12],
      floors: 2,
      wall: 0x6a6a80,
      roof: "gable",
      pitch: 4.6,
      cols: 5,
      dormers: 2,
      lawn: 2,
      skip: only(2),
    })
    portico(0, 0.9, 6, 2.7, 2, white, 4, 0)
    door(c.front, 9, 0.9, 0x8c1f30)
  }
  {
    // 103, Delta Gamma, 1926: Riley's big sandstone farmhouse.
    const f = house({
      at: [-553, -335.7, 2.344, 28, 22],
      floors: 2,
      wall: 0x8c7864,
      stone: 0x8f7c6a,
      trim: white,
      roof: "gable",
      pitch: 5.6,
      cols: 7,
      dormers: 5,
      tall: 3.3,
      lawn: 3,
      stacks: [
        [-12.8, -8],
        [12.8, -8],
      ],
      pane: { bars: 3, w: 1.3, h: 1.9, shutter: 0x33506a },
      skip: (i) => i === 3,
    })
    rubble(f.front, 0, 28, 0.4, 1.3, 0.04)
    rubble(f.front, 0, 28, 3.65, 4.6, 0.04)
    portico(0, 0.9, 3.4, 2.9, 1.8)
    door(f.front, 14, 0.9, 0x26507a)
    letters("ΔΓ", f.front, 14, 5.5, 1.4, 0xe8a8b8, 0.24, 0x2f4a7a)
    // The anchor on the lawn.
    box(-8, 0, 2.4, 0.24, 2, 0.24, 0xc9a06a, 0xc9a06a, PLAIN, 0.4)
    box(-8, 1.55, 2.4, 1.1, 0.2, 0.24, 0xc9a06a, 0xc9a06a, PLAIN, 0.4)
    for (const q of [-1, 1]) {
      box(-8 + q * 0.5, 0, 2.4, 0.9, 0.24, 0.24, 0xc9a06a, 0xc9a06a, PLAIN, 0.4)
      box(
        -8 + q * 0.95,
        0.2,
        2.4,
        0.22,
        0.5,
        0.24,
        0xc9a06a,
        0xc9a06a,
        PLAIN,
        0.4,
      )
    }
    hedge(-14, -9.4, 1)
    hedge(4, 14, 1)
  }
  {
    // 115, Chi Omega, 1926: tall red brick with curly Dutch gables.
    const f = house({
      at: [-569.6, -315.4, 2.375, 14, 26],
      floors: 3,
      wall: 0x8c4644,
      trim: cream,
      roof: "cross",
      pitch: 4.6,
      cols: 4,
      lawn: 5,
      tall: 3.3,
      stacks: [
        [6.6, -7],
        [6.6, -17],
      ],
      pane: { bars: 2, h: 2 },
      first: { arch: true, w: 1.5, h: 2.5 },
      skip: (i, j) => j === 0 && (i === 1 || i === 2),
    })
    // The parapet steps in on curves.
    for (const [w, y, h] of [
      [14, 10.8, 1.3],
      [10.6, 12.1, 1.2],
      [7.4, 13.3, 1.2],
      [4, 14.5, 1.2],
    ]) {
      box(0, y, 0, w, h, 0.8, 0x8c4644)
      for (const q of [-1, 1])
        box((q * (w - 1.4)) / 2, y + h, 0, 1.7, 0.26, 1.1, cream)
    }
    box(0, 15.7, 0, 2.4, 0.4, 1.1, cream)
    ring(0, 16.1, 0, 0.4, 0.05, 0.8, cream, 0, 6)
    on(f.front, 6.2, 7.8, 12.2, 14.2, 0.44, cream)
    on(f.front, 6.5, 7.5, 12.5, 13.9, 0.5, 0xffdaab, LIGHT, 0.9)
    for (const q of [0, 13.2])
      for (let y = 1; y < 10.4; y += 1.05)
        on(f.front, q, q + 0.8, y, y + 0.62, 0.09, cream)
    portico(0, 0.9, 4.4, 3, 1.6, cream, 2, 1.4)
    door(f.front, 7, 0.9, 0x5a1f30, 1.8)
    letters("ΧΩ", f.front, 7, 7.1, 1.05, 0xffe08a, 0.24, 0x4a1420)
    hedge(-7, -2.6, 1.2)
    hedge(2.6, 7, 1.2)
  }
  {
    // 121, the Suhr house, 1886: mansard, tower and iron cresting.
    const f = house({
      at: [-587.8, -301.9, 2.382, 15.8, 20.8],
      floors: 2,
      wall: 0xa88a66,
      roof: "mansard",
      pitch: 3.6,
      dormers: 4,
      cols: 5,
      tall: 3.6,
      tile: 0x54586e,
      lawn: 3,
      pane: { w: 0.95, h: 2.3, arch: true, trim: cream },
      skip: (i, j) => i === 2 || j === 0,
    })
    box(0, -1, 0.5, 3.6, 13.4, 2.4, 0xa88a66)
    const t: Plane = { x: -1.8, z: 1.7, dx: 1, dz: 0, long: 3.6 }
    pane(t, 1.8, 5.2, { w: 1.4, h: 2.3, arch: true })
    pane(t, 1.8, 9.2, { w: 1.4, h: 2, arch: true })
    ring(0, 12.4, 0.4, 2.9, 1.7, 3, 0x54586e, 0x54586e, 4, PLAIN, 0.16)
    for (let i = -3; i <= 3; i++) {
      box(i * 0.36, 15.4, 1.5, 0.08, 0.9, 0.08, iron)
      box(i * 0.36, 15.4, -0.6, 0.08, 0.9, 0.08, iron)
    }
    for (let x = -6.6; x < 6.8; x += 0.5)
      if (abs(x) > 2) box(x, 11.7, -1, 0.07, 0.7, 0.07, iron)
    box(0, -0.2, 2.6, 15.4, 1.1, 3, 0x9a8c98)
    for (const x of [-7.3, -4.9, -2.5, 2.5, 4.9, 7.3])
      column(x, 0.9, 3.8, 2.9, 0.17, 0xc9b9a0)
    box(0, 3.8, 2.6, 15.8, 0.5, 3.2, 0xc9b9a0, 0x54586e, PLAIN, 0.25)
    door(t, 1.8, 0.9, 0x5a2f3a, 1.7)
    for (const m of [1.6, 4.4, 11.4, 14.2])
      pane(f.front, m, 1.5, { w: 1, h: 2 })
    steps(0, 4, 3, 0.9)
  }
  {
    // 127, 1892: shingles, a gambrel wing and a sunburst in the gable.
    const f = house({
      at: [-603.6, -286.7, 2.366, 11.6, 18.5],
      floors: 2,
      wall: 0x6a7a78,
      roof: "cross",
      pitch: 6,
      cols: 3,
      tile: 0x4a3f5a,
      lawn: 3,
      stacks: [[-3.6, -9]],
      skip: (i, j) => j === 0 || i === 2,
    })
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * PI
      quad(
        [0, 9, 0.12],
        [cos(a + 0.12) * 2, 9 + sin(a + 0.12) * 2, 0.12],
        [cos(a - 0.12) * 2, 9 + sin(a - 0.12) * 2, 0.12],
        [0, 9, 0.12],
        0xe0b85a,
        PLAIN,
        0.4,
      )
    }
    ring(3.4, 3.6, 0, 1.9, 1.9, 3.7, 0x7a8a86, 0, 8)
    ring(3.4, 7.3, 0, 2.2, 0.1, 3, 0x4a3f5a, 0, 8)
    pane({ x: 2.6, z: 1.85, dx: 1, dz: 0, long: 1.6 }, 0.8, 4.4, {
      w: 1.1,
      h: 1.9,
    })
    box(0, -0.2, 1.4, 11.4, 1.1, 2.8, 0x8a7a74)
    for (const x of [-5.3, -2.6, 1.4, 5.3])
      box(x, 0.9, 2.5, 0.24, 2.6, 0.24, 0xc9bfd0)
    box(0, 3.4, 1.4, 11.8, 0.34, 3.2, 0xc9bfd0, 0x4a3f5a, PLAIN, 0.25)
    rail(-5.3, -1.6, 0.9, 2.6, 0xc9bfd0, 0.35, 0.8)
    door(f.front, 6, 0.9, 0x8c3a3a)
    pane(f.front, 2.4, 1.6, { w: 1.6, h: 1.8, bars: 2 })
    steps(0.2, 2.8, 2, 0.9)
    // 131, 1893.
    const g = house({
      at: [-616.9, -275.5, 2.384, 13.2, 25.8],
      floors: 3,
      wall: 0x7a4a44,
      cols: 4,
      pitch: 4.2,
      dormers: 1,
      lawn: 2,
      skip: (i, j) => j === 0,
    })
    box(0, -0.2, 1.3, 13, 1.1, 2.6, 0x857a86)
    for (const x of [-6, -2, 2, 6]) box(x, 0.9, 2.3, 0.6, 2.6, 0.6, 0x7a4a44)
    box(0, 3.5, 1.3, 13.4, 0.4, 3, pale, shingle, PLAIN, 0.25)
    door(g.front, 6.6, 0.9, 0x3a5a4a)
    for (const m of [2.4, 10.8])
      pane(g.front, m, 1.5, { w: 2, h: 1.9, bars: 2 })
    // 135, 1895.
    const c = house({
      at: [-626, -262.6, 2.39, 10.4, 18],
      floors: 2,
      wall: 0x8a7a66,
      roof: "cross",
      pitch: 5.4,
      cols: 3,
      lawn: 4,
      skip: only(1),
    })
    portico(0, 0.9, 7, 2.7, 2, white, 4, 0)
    door(c.front, 5.2, 0.9, 0x5a2f3a)
    pane(c.front, 5.2, 8.2, { w: 1.6, h: 1.7 })
  }
  {
    // Sigma Pi, and the flats at 155 on the corner of Henry.
    const f = house({
      at: [-635.6, -253.6, 2.39, 12, 25],
      floors: 3,
      wall: 0x6f4a44,
      roof: "gable",
      trim: white,
      pitch: 3.6,
      cols: 4,
      dormers: 2,
      lawn: 4,
      skip: (i, j) => j === 0 && (i === 1 || i === 2),
    })
    portico(0, 0.9, 5, 5.9, 2, white, 4)
    door(f.front, 6, 0.9, 0x5a2f7a, 1.6)
    letters("ΣΠ", f.front, 2, 7.3, 0.8, 0xe0b85a, 0.24, 0x4a2a6a)
    letters(
      "ΣΠ",
      { x: -6, z: 2.15, dx: 1, dz: 0, long: 12 },
      6,
      6.92,
      0.42,
      0x5a2f7a,
      0.02,
      white,
    )
    const g = house({
      at: [-657.5, -232, 2.356, 30, 26],
      floors: 5,
      wall: 0x94785e,
      roof: "flat",
      cols: 10,
      lawn: 3,
      base: 0.4,
      skip: only(4, 5),
      pane: { w: 1.6, plain: true, bars: 1 },
    })
    door(g.front, 15, 0.2, glass, 2.4, 2.8)
    box(0, 3.1, 1.2, 7, 0.3, 2.4, slate)
    for (let j = 1; j < 5; j++)
      for (const q of [-12, -6, 6, 12]) {
        box(q, 0.4 + j * 3.1, 0.7, 3.6, 0.15, 1.4, 0x8a7f98)
        rail(q - 1.7, q + 1.7, 0.5 + j * 3.1, 1.3, 0x8a7f98, 0.6, 0.85)
      }
  }
  // Across Henry again: 201 and the Brittingham house, 1895.
  {
    const f = house({
      at: [-689.8, -199.5, 2.377, 19.3, 23],
      floors: 4,
      wall: 0x80504a,
      roof: "flat",
      cols: 6,
      lawn: 5,
      skip: only(2, 3),
    })
    portico(0, 0.9, 5, 3, 1.8, cream, 2, 0)
    door(f.front, 9.65, 0.9, 0x3a2f4a, 1.8)
    const g = house({
      at: [-710.2, -180.8, 2.367, 12.6, 24.6],
      floors: 2,
      wall: 0x9a8a78,
      roof: "cross",
      pitch: 7.4,
      cols: 3,
      tile: 0x4a4058,
      lawn: 5,
      stacks: [[5, -12]],
      skip: only(1),
    })
    // Shingled gable with a diamond in it.
    for (let i = 0; i < 8; i++) {
      const y = 7.1 + i * 0.85,
        w = 6.4 * (1 - i / 8.6)
      on(
        g.front,
        6.3 - w,
        6.3 + w,
        y,
        y + 0.8,
        0.08,
        i % 2 ? 0x7a6a60 : 0x6d5f5a,
      )
    }
    for (let i = -4; i <= 4; i++) {
      const w = (4.5 - abs(i)) * 0.22
      on(
        g.front,
        6.3 - w,
        6.3 + w,
        11.6 + i * 0.22,
        11.82 + i * 0.22,
        0.12,
        cream,
      )
    }
    for (const m of [5.1, 7.5]) pane(g.front, m, 8, { w: 1.1, h: 1.7 })
    portico(0, 0.9, 10, 2.7, 2.4, 0xc9bfd0, 5, 0)
    door(g.front, 6.3, 0.9, 0x2f5a5a)
  }
  {
    // 221, Sigma Chi: red brick, a pedimented centre, dormers, and a long white
    // porch with a balustrade on top.
    const f = house({
      at: [-727.7, -165.1, 2.374, 28.2, 30],
      floors: 3,
      wall: 0x8a4645,
      trim: white,
      base: 1.2,
      roof: "gable",
      pitch: 4.8,
      cols: 9,
      dormers: 0,
      tall: 3.2,
      lawn: 4,
      stone: stone,
      stacks: [
        [-13, -10],
        [13, -10],
      ],
      pane: { bars: 2 },
      skip: (i, j) => i === 4 && j < 2,
    })
    for (const x of [-11, -7.6, 7.6, 11])
      dormer(x, 11.2, -0.6, 1.8, white, shingle, white)
    box(0, 10.8, 0.1, 9.6, 0.6, 1, white, white, PLAIN, 0.3)
    gable(0, 11.4, -2, 10.4, 3.6, 6, shingle, false, white, 0.3)
    on(f.front, 14.1 - 3.6, 14.1 + 3.6, 11.5, 12, 1.05, 0x8a4645)
    ring(0, 12.6, 1.06, 0.01, 0.01, 0.01, white)
    pane({ ...f.front, z: 1.02 }, 14.1, 11.9, {
      w: 1.3,
      h: 1.6,
      arch: true,
      trim: white,
    })
    // The porch.
    box(-1, -0.5, 1.7, 23, 1.7, 3.4, stone, 0x9a8c98)
    for (let i = 0; i < 9; i++) column(-12.2 + i * 2.8, 1.2, 3, 2.9, 0.23)
    box(-1, 4.1, 1.7, 23.6, 0.5, 3.6, white, white, PLAIN, 0.3)
    rail(-12.6, 10.6, 4.6, 3.3, white, 0.36, 0.85)
    for (let i = 0; i < 9; i++)
      box(-12.2 + i * 2.8, 4.6, 3.3, 0.34, 1.1, 0.34, white)
    for (let i = 0; i < 8; i++)
      if (i !== 4)
        rail(-12 + i * 2.8, -9.6 + i * 2.8, 1.2, 3.1, white, 0.4, 0.75)
    door(f.front, 14.1, 1.2, 0x26407e, 1.8, 2.6)
    steps(0, 3.4, 2.6, 1.2)
    letters("ΣΧ", f.front, 14.1, 6, 1.35, 0x2446a8, 0.24, white)
    for (const x of [-10, -8.4, 4.6, 6.2, 8])
      chair(x, 1.4, 1.25, pick([0x26407e, 0xe0b85a]))
    sheet({ ...f.front, z: 3.35 }, 5, 4.6, "BID DAY", 0x26407e)
    // Garage doors at the end.
    on(f.front, 25.4, 28, 0, 2.6, 0.1, white, PLAIN, 0.2)
  }
  {
    // 227, the Thousand Apartments, 1956.
    const f = house({
      at: [-746.7, -144.3, 2.388, 12.8, 25.2],
      floors: 3,
      wall: 0x9c7458,
      roof: "flat",
      base: 0.4,
      cols: 4,
      lawn: 6,
      skip: only(1),
      pane: { w: 1.9, h: 1.4, plain: true },
    })
    door(f.front, 4.8, 0.2, 0x3a5a5a)
    box(-1.6, 2.9, 0.7, 3, 0.2, 1.4, slate)
  }
  {
    // 233, Zeta Beta Tau, 1912: dark brick, green bay windows down the side,
    // a balustrade on the roof and an Ionic entry.
    const f = house({
      at: [-756.6, -130.4, 2.413, 13.6, 26.6],
      floors: 3,
      wall: 0x5d3538,
      trim: 0x6f8078,
      roof: "none",
      cols: 5,
      tall: 3.3,
      lawn: 10,
      stacks: [[5.6, -10]],
      pane: { bars: 1, h: 2, trim: cream },
      skip: only(2),
    })
    const T = 10.8
    for (const p of [f.front, f.left, f.right]) {
      on(p, -0.2, p.long + 0.2, T - 0.7, T, 0.25, 0x6f8078)
      for (let u = 0.3; u < p.long; u += 0.6)
        on(p, u, u + 0.3, T - 1, T - 0.7, 0.2, 0x5f7068)
    }
    box(0, T, -13.3, 14.4, 0.3, 27.4, 0x6f8078, shingle)
    rail(-7, 7, T + 0.3, 0.2, 0x7f9088, 0.36, 0.9)
    for (const x of [-7, -2.4, 2.4, 7])
      box(x, T + 0.3, 0.2, 0.5, 1.2, 0.5, 0x7f9088)
    for (const q of [-1, 1])
      for (const z of [-8, -17]) {
        box(q * 7.3, 0.6, z, 1.6, 5.4, 3.4, 0x4f6a6a, 0x3f5656)
        const p: Plane =
          q > 0
            ? { x: 8.1, z: z + 1.7, dx: 0, dz: -1, long: 3.4 }
            : { x: -8.1, z: z - 1.7, dx: 0, dz: 1, long: 3.4 }
        for (const y of [1.3, 3.8])
          for (const m of [0.7, 1.7, 2.7])
            pane(p, m, y, { w: 0.8, h: 1.7, plain: true })
      }
    portico(0, 0.9, 4.2, 3.1, 2, cream, 2, 0)
    rail(-2.2, 2.2, 4.5, 1.8, 0x6f8078, 0.36, 0.8)
    door(f.front, 6.8, 0.9, 0x26407e, 1.7)
    letters("ΖΒΤ", f.front, 6.8, 7.85, 1.1, 0x2456b8, 0.24, 0xd8cede)
    for (const m of [1.36, 4.08, 9.5, 12.2])
      box(m - 6.8, 3.95, 0.3, 1.7, 0.7, 0.5, 0x4a5a58)
    cornhole(-1.6, 6, 0x26407e)
    hedge(-6.6, -2.4, 1.2)
  }
  {
    // 237, Sigma Phi Epsilon. The house burned in 2008 and reopened in 2011:
    // limestone, brick and stucco under a clay roof.
    const clayRoof = 0x96463a,
      brown = 0x74464a,
      stucco = 0x8f7459,
      peach = 0xc08a68,
      coping = 0x94805f
    k.reset()
    const [x, z] = SIGEP
    const f = house({
      at: [x, z, 2.4, 13.6, 25],
      floors: 3,
      wall: brown,
      roof: "none",
      base: 1.4,
      tall: 3.5,
      stone: 0xa8957c,
      lawn: 6,
      walk: 3.6,
      cols: 4,
      pane: { trim: coping, frame: 0xd8cede },
      skip: () => true,
    })
    // Mixed brick: burnt and pale ones scattered through the walls.
    const speckle = (
      p: Plane,
      y0: number,
      y1: number,
      n: number,
      off = 0.03,
      clear?: (m: number, y: number) => boolean,
    ) => {
      for (let i = 0; i < n; i++) {
        const m = 0.2 + rand() * (p.long - 0.9),
          y = y0 + floor((rand() * (y1 - y0)) / 0.27) * 0.27
        if (clear && !clear(m, y)) continue
        on(
          p,
          m,
          m + 0.5,
          y,
          y + 0.2,
          off,
          pick([0x8d5a55, 0x5c363e, 0x99675a, 0x67404a]),
          PLAIN,
          0.12,
        )
      }
    }
    speckle(f.left, 1.5, 8.4, 330)
    speckle(f.right, 1.5, 8.4, 200)
    speckle(f.front, 6, 8.4, 60)
    for (const p of [f.left, f.right]) rubble(p, 0, p.long, -0.7, 1.4, 0.08)
    // Clay barrel tiles, rib by rib, with their round ends along the eaves.
    const tiles = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) => {
      const half = min(w, d) / 2,
        rib = 0.15,
        up_ = 0.07
      for (let u = -w / 2 + 0.3; u < w / 2; u += 0.52) {
        const t = min(1, (w / 2 - abs(u)) / half),
          e = z + d / 2
        quad(
          [x + u - rib, y + up_, e],
          [x + u + rib, y + up_, e],
          [x + u + rib, y + up_ + h * t, e - half * t],
          [x + u - rib, y + up_ + h * t, e - half * t],
          0xb05a48,
          PLAIN,
          0.2,
        )
        box(x + u, y - 0.04, e, 0.3, 0.2, 0.12, 0x7d372f)
      }
      for (const q of [-1, 1])
        for (let u = -d / 2 + 0.3; u < d / 2; u += 0.52) {
          const t = min(1, (d / 2 - abs(u)) / half),
            e = x + (q * w) / 2,
            r = -q * half * t,
            a = z + u - rib * -q,
            c = z + u + rib * -q
          quad(
            [e, y + up_, a],
            [e, y + up_, c],
            [e + r, y + up_ + h * t, c],
            [e + r, y + up_ + h * t, a],
            0xb05a48,
            PLAIN,
            0.2,
          )
          box(e, y - 0.04, z + u, 0.12, 0.2, 0.3, 0x7d372f)
        }
    }
    // Stucco from the third floor up, on a brick course.
    for (const p of [f.front, f.left, f.right]) {
      on(p, 0, p.long, 8.9, 11.9, 0.03, stucco)
      on(p, -0.1, p.long + 0.1, 8.7, 9.05, 0.14, peach)
      on(p, -0.1, p.long + 0.1, 8.5, 8.7, 0.08, coping)
    }
    // The third floor: a round window on the left, then two square ones.
    for (const [r, c, kind, off] of [
      [0.72, peach, PLAIN, 0.08],
      [0.48, 0xffdaab, LIGHT, 0.12],
    ])
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2,
          b = ((i + 1) / 12) * PI * 2,
          X = -4.6,
          Y = 10.4
        quad(
          [X, Y, off],
          [X + cos(a) * r, Y + sin(a) * r, off],
          [X + cos(b) * r, Y + sin(b) * r, off],
          [X, Y, off],
          c,
          kind,
          kind === LIGHT ? 0.85 : 0.1,
        )
      }
    // Panes and a ring of stone round the round window.
    on(f.front, 2.16, 2.24, 9.92, 10.88, 0.15, white)
    on(f.front, 1.72, 2.68, 10.36, 10.44, 0.15, white)
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2
      on(
        f.front,
        2.2 + cos(a) * 0.74 - 0.14,
        2.2 + cos(a) * 0.74 + 0.14,
        10.4 + sin(a) * 0.74 - 0.14,
        10.4 + sin(a) * 0.74 + 0.14,
        0.13,
        coping,
      )
    }
    for (const m of [5.2, 8.3])
      pane(f.front, m, 9.5, { w: 1, h: 1.65, trim: peach })
    // The second floor sits behind the balcony.
    for (const m of [2.1, 5.2, 8.6])
      pane(f.front, m, 5.9, { w: 1.1, h: 2.2, trim: coping })
    gable(-4.7, 8.2, 0.4, 2.2, 0.5, 1.2, clayRoof, true, clayRoof, 0.16)
    // A low clay roof with deep white eaves.
    box(-0.8, 11.9, -12.3, 13.4, 0.34, 26.6, white, white, PLAIN, 0.25)
    hip(-0.8, 12.2, -12.3, 13.6, 2.2, 26.8, clayRoof, 0.2)
    tiles(-0.8, 12.2, -12.3, 13.6, 2.2, 26.8)
    // Brackets in the shade of the eaves, gutters and downspouts.
    for (let u = -6.6; u < 5; u += 0.9)
      box(u, 11.62, 0.42, 0.16, 0.28, 0.8, peach)
    for (let v = -24; v < 0; v += 1.2)
      box(-7.05, 11.62, v, 0.6, 0.28, 0.16, peach)
    box(-0.8, 12.08, 1.12, 13.8, 0.18, 0.16, 0xd7cfe6, white, PLAIN, 0.3)
    box(-7.62, 12.08, -12.3, 0.16, 0.18, 26.8, 0xd7cfe6, white, PLAIN, 0.3)
    for (const [u, v] of [
      [-6.92, -0.4],
      [-6.92, -24.6],
    ]) {
      box(u, 0.4, v, 0.18, 11.4, 0.18, 0xd7cfe6, white, PLAIN, 0.25)
      for (const y of [3, 6.4, 9.8]) box(u, y, v, 0.26, 0.12, 0.26, 0xb9adc6)
    }
    // The corner tower: an oriel, then stucco, then a row of three lights.
    const tw = 3.7,
      tx = 6.8 - tw / 2 + 0.3
    box(tx, -1, -0.8, tw, 9.9, 4, brown)
    box(tx, 8.7, -0.8, tw + 0.1, 5.2, 4.1, stucco)
    const t: Plane = { x: tx - tw / 2, z: 1.2, dx: 1, dz: 0, long: tw },
      tr: Plane = { x: tx + tw / 2, z: 1.2, dx: 0, dz: -1, long: 4 }
    for (const p of [t, tr]) {
      on(p, -0.1, p.long + 0.1, 8.6, 9, 0.16, peach)
      on(p, 0, p.long, 12.35, 12.55, 0.1, peach)
      for (const m of [0.75, 1.85, 2.95])
        pane(p, m, 12.6, { w: 0.86, h: 1.05, plain: true, bars: 0, lit: 0.9 })
      pane(p, p.long / 2, 9.7, { w: 1.2, h: 1.9, trim: peach })
    }
    box(tx, 4.4, 1.4, 3, 4, 0.9, 0xbfa684)
    const oriel: Plane = { x: tx - 1.5, z: 1.85, dx: 1, dz: 0, long: 3 }
    pane(oriel, 1.5, 5, {
      w: 1.5,
      h: 2.7,
      trim: peach,
      bars: 2,
      arch: true,
      lit: 1,
    })
    for (const m of [0.55, 2.45]) {
      ring(
        tx - 1.5 + m,
        4.95,
        2.02,
        0.12,
        0.1,
        1.95,
        0xcdb79f,
        0,
        8,
        PLAIN,
        0.2,
      )
      for (const y of [4.85, 6.86])
        box(tx - 1.5 + m, y, 2.02, 0.34, 0.14, 0.34, 0xcdb79f)
    }
    // Quoins up the bay, and corbels stepping out beneath it.
    for (let i = 0; i < 7; i++)
      for (const q of [0, 1]) {
        const w = i % 2 ? 0.34 : 0.52
        on(
          oriel,
          q ? 3 - w : 0,
          q ? 3 : w,
          4.5 + i * 0.54,
          4.96 + i * 0.54,
          0.04,
          0xa68c6a,
        )
      }
    for (let i = 0; i < 3; i++)
      box(tx, 3.8 - i * 0.26, 1.35 - i * 0.18, 3 - i * 0.4, 0.26, 0.8, coping)
    speckle(
      { ...t, z: 1.2 },
      1,
      8.3,
      46,
      0.03,
      (m, y) => abs(m - 1.85) > 1 || y > 4.2,
    )
    box(tx, 4.1, 1.4, 3.3, 0.35, 1.1, peach)
    box(tx, 8.3, 1.4, 3.3, 0.3, 1.1, peach)
    pane(t, 1.85, 1.6, { w: 1.4, h: 2.2, arch: true, trim: coping, lit: 0.9 })
    box(tx, 13.9, -0.8, tw + 1.9, 0.4, 6, white, white, PLAIN, 0.25)
    hip(tx, 14.3, -0.8, tw + 2, 1.7, 6.2, clayRoof, 0.2)
    tiles(tx, 14.3, -0.8, tw + 2, 1.7, 6.2)
    for (let u = -2.2; u <= 2.3; u += 0.74)
      box(tx + u, 13.66, 1.6, 0.16, 0.26, 0.8, peach)
    // The arcade. A tall middle arch over the steps, a lower one each side.
    const az = 2.9,
      left = -6.7,
      A: Plane = { x: left, z: az, dx: 1, dz: 0, long: 10.4 },
      arches = [
        [1.65, 2.15, 5],
        [5.2, 3.9, 5.9],
        [8.75, 2.15, 5],
      ]
    // Lit porch behind the openings.
    box(left + 5.2, -0.6, 1.4, 10.4, 2, 2.9, 0xa8957c, 0x9a8c98)
    for (const [m, w, h] of arches) {
      if (w < 3) {
        round_({ ...f.front }, m + 0.1, 1.4, 1.5, 2.9, 0.1, [coping])
        round_({ ...f.front }, m + 0.1, 1.4, 1.1, 2.6, 0.16, [
          0xffdaab,
          LIGHT,
          0.85,
        ])
        rail(left + m - w / 2, left + m + w / 2, 1.4, az - 0.2, iron, 0.26, 1)
      }
      box(left + m, h - 0.7, 1.6, 0.4, 0.5, 0.4, 0xffe5aa, iron, LIGHT, 1)
    }
    door(f.front, 5.3, 1.4, 0xc01f2c, 2.3, 3, coping)
    // Panels, brass, a kick plate and a fanlight over the doors.
    for (const q of [-1, 1]) {
      const m = 5.3 + q * 0.58
      for (const [y, h] of [
        [1.95, 0.85],
        [4.06, 0.22],
      ])
        on(f.front, m - 0.36, m + 0.36, y, y + h, 0.14, 0x8f1420)
      on(f.front, m - 0.46, m + 0.46, 1.46, 1.68, 0.15, 0xe0b85a, PLAIN, 0.4)
      on(
        f.front,
        5.3 + q * 0.1 - 0.05,
        5.3 + q * 0.1 + 0.05,
        2.75,
        3.2,
        0.18,
        0xffd98a,
        LIGHT,
        0.9,
      )
    }
    round_({ ...f.front }, 5.3, 4.45, 2.5, 1.34, 0.08, [coping])
    round_({ ...f.front }, 5.3, 4.5, 2.1, 1.14, 0.12, [0xffdaab, LIGHT, 0.9])
    for (const m of [4.7, 5.3, 5.9])
      on(f.front, m - 0.04, m + 0.04, 4.5, 5.35, 0.15, iron)
    box(left + 5.2, 5.72, 1.4, 10.2, 0.08, 2.6, 0xe0a070, 0xe0a070, LIGHT, 0.55)
    // Piers and the wall over the arches, built up in thin courses so the
    // openings stay open.
    const TOP = 7.2,
      rows = 30
    for (let j = 0; j < rows; j++) {
      const y0 = -0.5 + ((TOP + 0.5) * j) / rows,
        y1 = -0.5 + ((TOP + 0.5) * (j + 1)) / rows,
        y = (y0 + y1) / 2,
        gaps = arches.map(([m, w, h]) => {
          const spring = h - w / 2,
            half =
              y < spring
                ? w / 2
                : y < h
                  ? Math.sqrt(max(0, (w / 2) ** 2 - (y - spring) ** 2))
                  : 0
          return [m - half, m + half] as P2
        })
      let from = 0
      const run = (a: number, b: number) => {
        if (b - a < 0.02) return
        if (y < 3.6) rubble(A, a, b, y0, y1, 0)
        else on(A, a, b, y0, y1, 0, j % 2 ? brown : 0x7c4c4e)
        for (const e of [a, b])
          if (e > 0.01 && e < 10.39) {
            const s = e === a ? -1 : 1
            const X = left + e
            if (s > 0)
              quad(
                [X, y0, az],
                [X, y0, 0.1],
                [X, y1, 0.1],
                [X, y1, az],
                y < 3.6 ? 0x8a7862 : 0x5a383c,
              )
            else
              quad(
                [X, y0, 0.1],
                [X, y0, az],
                [X, y1, az],
                [X, y1, 0.1],
                y < 3.6 ? 0x8a7862 : 0x5a383c,
              )
          }
      }
      for (const [a, b] of gaps) {
        run(from, a)
        from = b
      }
      run(from, 10.4)
    }
    speckle(A, 3.7, 7, 210, 0.02, (m, y) =>
      arches.every(([c, w, h]) => {
        const r = w / 2 + 0.45,
          d = abs(m + 0.25 - c)
        return (
          d > r + 0.3 || (y > h - w / 2 && hypot(d, y - h + w / 2) > r + 0.25)
        )
      }),
    )
    // Lanterns on the piers.
    for (const m of [3.02, 7.4]) {
      box(left + m, 4.1, az + 0.2, 0.08, 0.1, 0.4, iron)
      box(left + m, 3.5, az + 0.36, 0.26, 0.5, 0.26, 0xffe5aa, iron, LIGHT, 1)
      ring(left + m, 4, az + 0.36, 0.24, 0.04, 0.2, iron, 0, 6)
    }
    // Voussoirs.
    for (const [m, w, h] of arches)
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * PI,
          b = ((i + 0.9) / 18) * PI,
          r = w / 2,
          R = r + 0.34,
          X = left + m,
          Y = h - w / 2
        quad(
          [X + cos(a) * r, Y + sin(a) * r, az + 0.06],
          [X + cos(a) * R, Y + sin(a) * R, az + 0.06],
          [X + cos(b) * R, Y + sin(b) * R, az + 0.06],
          [X + cos(b) * r, Y + sin(b) * r, az + 0.06],
          i % 2 ? 0xa8926c : 0x9a8562,
        )
      }
    quad([left, 3, 0], [left, 3, az], [left, TOP, az], [left, TOP, 0], brown)
    quad([left, -1, 0], [left, -1, az], [left, 3, az], [left, 3, 0], 0xa8957c)
    quad(
      [left + 10.4, 3, az],
      [left + 10.4, 3, 0],
      [left + 10.4, TOP, 0],
      [left + 10.4, TOP, az],
      brown,
    )
    // The balcony: brick piers with limestone caps, black iron between.
    box(left + 5.2, 5.85, 1.4, 10.4, 0.2, 2.8, 0x5a4a5c, 0x8a7f98)
    on(A, 0, 10.4, 6.75, 6.95, 0.1, coping)
    for (const m of [0.55, 3.15, 7.25, 9.85]) {
      box(left + m, TOP - 0.2, az - 0.3, 0.95, 1.5, 0.7, brown)
      box(left + m, TOP + 1.3, az - 0.3, 1.15, 0.24, 0.9, coping)
    }
    for (const [a, b] of [
      [1.05, 2.65],
      [3.65, 6.75],
      [7.75, 9.35],
    ]) {
      box(left + (a + b) / 2, TOP - 0.02, az - 0.3, b - a, 0.16, 0.6, coping)
      rail(left + a, left + b, TOP + 0.12, az - 0.3, iron, 0.24, 0.95)
    }
    // Four square stones, and a keystone over each arch.
    for (const m of [0.6, 2.75, 7.6, 9.8])
      on(A, m - 0.2, m + 0.2, 6.05, 6.45, 0.06, coping)
    for (const [m, , h] of arches) {
      on(A, m - 0.2, m + 0.2, h - 0.05, h + 0.42, 0.1, 0xb8a27c)
    }
    // Two small urns of red and purple flowers on the balcony caps.
    for (const m of [0.55, 9.85]) {
      ring(left + m, TOP + 1.54, az - 0.3, 0.16, 0.32, 0.34, 0xb8a27c, 0, 8)
      for (let i = 0; i < 7; i++)
        box(
          left + m + (rand() - 0.5) * 0.6,
          TOP + 1.85 + rand() * 0.25,
          az - 0.3 + (rand() - 0.5) * 0.5,
          0.2,
          0.2,
          0.2,
          pick([0xe0384a, 0x8a4af0, 0x3f7a55]),
          0,
          PLAIN,
          0.4,
        )
    }
    letters("ΣΦΕ", A, 5.2, 5.98 + 0.08, 1.12, 0xe0202e, 0.16, 0x3a1420)
    // Limestone wings sweep down on both sides.
    for (const q of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const u = i / 9,
          y = 0.9 + 3 * (1 - u) ** 2.2,
          a = q < 0 ? left - (i + 1) * 0.24 : left + 10.4 + i * 0.24
        box(
          a + 0.12,
          -0.6,
          az - 0.2,
          0.26,
          y + 0.6,
          0.5,
          i % 2 ? 0xb09c80 : 0xa8957c,
          coping,
        )
      }
    for (const x of [left - 2.3, left + 12.7])
      ring(x, 1.5, az - 0.2, 0.26, 0.08, 0.4, coping, 0, 8)
    // Steps, their rails, and the date stone.
    for (let i = 0; i < 6; i++)
      box(
        left + 5.2,
        -0.5,
        az + 2.05 - i * 0.34,
        4.1,
        0.5 + 0.235 * (i + 1),
        0.36,
        i % 2 ? 0xa58562 : 0xb0906a,
      )
    for (const q of [-1, 1]) {
      const X = left + 5.2 + q * 2.05
      for (let i = 0; i < 6; i++)
        box(X, 0.2 + i * 0.22, az + 2 - i * 0.36, 0.07, 0.95, 0.07, iron)
      quad(
        [X, 1.1, az + 2.1],
        [X, 2.4, az + 0.1],
        [X, 2.5, az + 0.1],
        [X, 1.2, az + 2.1],
        iron,
      )
      quad(
        [X, 1.2, az + 2.1],
        [X, 2.5, az + 0.1],
        [X, 2.4, az + 0.1],
        [X, 1.1, az + 2.1],
        iron,
      )
      box(X + q * 0.6, -0.5, az + 0.7, 1, 2, 1.4, 0xa8957c, coping)
      box(X + q * 0.6, 1.5, az + 0.7, 1.15, 0.14, 1.55, 0xb8a27c)
      ring(X + q * 0.6, 1.64, az + 0.8, 0.22, 0.4, 0.42, 0x9a5a48, 0, 8)
      for (let i = 0; i < 12; i++)
        box(
          X + q * 0.6 + (rand() - 0.5) * 0.8,
          2 + rand() * 0.4,
          az + 0.8 + (rand() - 0.5) * 0.7,
          0.2,
          0.2,
          0.2,
          pick([0xe0384a, 0xe0384a, 0x8a4af0, 0x3f7a55]),
          0,
          PLAIN,
          0.4,
        )
    }
    // The date stone, cut in three lines.
    box(left - 1.7, 0.3, az + 0.45, 3.5, 2, 0.4, coping, 0xb8a27c)
    box(left - 1.7, 2.3, az + 0.45, 3.8, 0.18, 0.55, 0xb8a27c)
    for (const [text, y, px] of [
      ["SIGMA PHI EPSILON", 1.86, 0.046],
      ["2011", 1.02, 0.12],
      ["ESTABLISHED 1920", 0.6, 0.046],
    ] as [string, number, number][])
      sign(text, left - 1.7, y, az + 0.67, px, 0x3a2024, [1, 0], PLAIN, 0.2)
    hedge(left - 2.6, left + 2.4, az + 1.3, 0.6)
    hedge(left + 8, left + 12.6, az + 1.3, 0.6)
    flag(left + 14, 0, az + 2.4, [0xc01f2c, 0x5a2a8a], 6.4)
    chair(left + 5, 1.4, 6.05, 0xc01f2c)
  }
  {
    // Everyone is at 237. Bulbs run out from the balcony, lasers off the roof, a
    // DJ on a lit stage, a heart as tall as a person, and a truck at the curb.
    const [x, z] = SIGEP
    k.place(x, z, FACING, height(x, z) + 0.3)
    const bulbs = [0xffe5aa, 0xe0304a, 0xa070f0, 0xffd166],
      glow = (
        u: number,
        y: number,
        v: number,
        w: number,
        h: number,
        d: number,
        c: number,
      ) => box(u, y, v, w, h, d, c, c, LIGHT, 1)
    const string = (
      a: [number, number, number],
      b: [number, number, number],
      sag = 1.1,
    ) => {
      const n = round(hypot(b[0] - a[0], b[2] - a[2]) / 0.75)
      for (let i = 0; i <= n; i++) {
        const t = i / n
        glow(
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t - sin(t * PI) * sag,
          a[2] + (b[2] - a[2]) * t,
          0.2,
          0.24,
          0.2,
          bulbs[i % 4],
        )
      }
    }
    const posts = [-13, -7.4, -1.8, 3.8, 9.4, 15, 20]
    posts.forEach((u, i) => {
      box(u, 0, 8.6, 0.16, 4.4, 0.16, iron)
      string([max(-6.4, min(3.4, u * 0.6)), 8.4, 2.8], [u, 4.4, 8.6])
      if (i) string([posts[i - 1], 4.4, 8.6], [u, 4.4, 8.6], 0.7)
    })
    // Lights along the eaves, the balcony and the arches.
    for (let u = -7; u < 5; u += 0.5)
      glow(u, 11.75, 0.75, 0.2, 0.2, 0.2, bulbs[round(u * 2 + 20) % 4])
    for (let u = -6.6; u < 3.6; u += 0.42)
      glow(u, 7.02, 2.98, 0.17, 0.17, 0.14, bulbs[round(u * 2.4 + 20) % 4])
    // Purple and red washes at the foot of the walls.
    for (const [u, c] of [
      [-7, 0x8a4af0],
      [4.4, 0x8a4af0],
      [6.9, 0xe0304a],
    ])
      glow(u, 0, 3.1, 0.5, 0.3, 0.4, c)
    // Lasers fan out from the corner tower.
    for (let i = 0; i < 9; i++) {
      const a = -1.15 + i * 0.29,
        c = [0xff4a68, 0xb07aff, 0xffd166][i % 3],
        X = 5,
        Y = 16.2,
        L = 74,
        ex = X + sin(a) * L,
        ey = Y + cos(a) * L * 0.62,
        ez = -20 - abs(a) * 8
      quad(
        [X - 0.07, Y, 0],
        [X + 0.07, Y, 0],
        [ex + 0.3, ey, ez],
        [ex - 0.3, ey, ez],
        c,
        LIGHT,
        1,
      )
    }
    glow(5, 15.8, -0.4, 1.2, 0.5, 0.8, 0xffffff)
    // The stage, on the lawn toward 241.
    box(13, 0, 3.6, 7, 0.9, 4.4, 0x2a2140, 0x3a2f58)
    for (let i = 0; i < 14; i++)
      glow(
        9.75 + i * 0.5,
        0.1,
        5.84,
        0.36,
        0.6,
        0.08,
        i % 2 ? 0x8a4af0 : 0xe0304a,
      )
    box(13, 0.9, 1.8, 6.6, 4.2, 0.3, 0x18122c)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 7; j++) {
        // A heart in lights behind the decks.
        const hx = (i - 5.5) / 3.6,
          hy = (j - 2.7) / 2.5,
          on = (hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 < 0
        glow(
          10.25 + i * 0.5,
          1.2 + j * 0.54,
          1.98,
          0.4,
          0.42,
          0.08,
          on ? 0xff3a58 : (i + j) % 2 ? 0x4a2a8a : 0x3a2070,
        )
      }
    box(13, 0.9, 3.4, 2.8, 1.1, 0.9, 0x18122c)
    glow(13, 1.1, 3.9, 2.4, 0.7, 0.06, 0xb07aff)
    for (const q of [-0.8, 0.8])
      ring(13 + q, 2, 3.4, 0.36, 0.36, 0.08, 0x4a4468, 0xd8cede, 10)
    for (const u of [9.2, 16.8]) {
      for (let j = 0; j < 3; j++) {
        box(u, 0.1 + j * 1.3, 4, 1.4, 1.25, 1.2, 0x211a36)
        ring(u, 0.7 + j * 1.3, 4.62, 0.01, 0.01, 0.01, iron)
        box(u, 0.3 + j * 1.3, 4.62, 0.9, 0.85, 0.06, 0x4a4468)
      }
      box(u, 4, 4, 0.14, 2.4, 0.14, iron)
      for (const q of [-0.5, 0.5])
        glow(u + q, 6.2, 4.2, 0.5, 0.5, 0.5, q > 0 ? 0xe0304a : 0x8a4af0)
    }
    box(13, 6.3, 4, 7.8, 0.16, 0.16, iron)
    // The heart on the front lawn, for photos.
    for (let i = -7; i <= 7; i++)
      for (let j = -6; j <= 7; j++) {
        const hx = i / 6.2,
          hy = j / 6
        if ((hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 < 0)
          box(
            -12.4 + i * 0.21,
            1.6 + j * 0.21,
            6.4,
            0.22,
            0.22,
            0.5,
            abs(i) + abs(j) < 5 ? 0xff6a7e : 0xe0304a,
            undefined,
            LIGHT,
            1,
          )
      }
    box(-12.4, 0, 6.4, 1.4, 0.4, 1, 0xe0b85a)
    letters(
      "ΣΦΕ",
      { x: -15.2, z: 5.2, dx: 1, dz: 0, long: 6 },
      2.8,
      3.7,
      0.8,
      0xffd166,
      0.1,
      0x5a2a8a,
    )
    // Tables, coolers, cornhole and the grill.
    for (const [u, v] of [
      [-14, 2],
      [-11, 0.6],
      [19.6, 5],
    ]) {
      box(u, 0.75, v, 2.4, 0.12, 1, 0xc9b9a0)
      for (const q of [-0.9, 0.9]) {
        box(u, 0.42, v + q, 2.4, 0.1, 0.36, 0xb8a68c)
        box(u + q, 0, v, 0.12, 0.8, 1.6, 0x8a7a64)
      }
      for (let i = 0; i < 6; i++)
        box(
          u - 1 + i * 0.38,
          0.87,
          v + (rand() - 0.5) * 0.6,
          0.14,
          0.24,
          0.14,
          pick([0xd8323a, 0xd8cede]),
        )
    }
    cornhole(18.6, 1.4, 0xb8283a)
    grill(20.6, 2.4)
    // A food truck, window open.
    k.place(
      ...(spot(499, 4.2).slice(0, 2) as [number, number]),
      atan2(...(spot(499).slice(2).reverse() as [number, number])),
      height(...(spot(499, 4.2).slice(0, 2) as [number, number])) + 0.5,
    )
    box(0, 0.5, 0, 6.6, 2.7, 2.2, 0xb8283a, 0x8a1f30)
    box(-3.9, 0.5, 0, 1.4, 1.7, 2.1, 0xd8cede, 0xb8283a)
    box(-4.4, 1.3, 0, 0.5, 0.8, 1.9, 0x2f3452)
    for (const u of [-3.4, 2.2])
      for (const v of [-1, 1]) box(u, 0, v, 0.9, 0.9, 0.3, 0x1f1a30)
    for (const d of [1, -1]) {
      box(0.6, 1.5, d * 1.12, 3.4, 1.2, 0.08, 0xffe5aa, 0, LIGHT, 1)
      box(0.6, 2.8, d * 1.7, 3.8, 0.1, 1.2, 0xffd166)
      sign("TACOS", 0.6, 3.3, d * 1.1, 0.17, 0xffd166, [d, 0])
      for (let i = 0; i < 12; i++)
        glow(-2.9 + i * 0.55, 3.2, d * 1.14, 0.2, 0.2, 0.1, bulbs[i % 4])
    }
    k.reset()
  }
  {
    // 241 to 259, flats in orange and tan brick.
    const a = house({
      at: [-790.9, -100.6, 2.356, 20.6, 21],
      floors: 3,
      wall: 0x99643f,
      roof: "flat",
      cols: 6,
      base: 0.4,
      lawn: 12,
      skip: only(2),
      pane: { w: 1.8, h: 1.2, plain: true },
    })
    door(a.front, 8.6, 0.2, 0x3a3f5a)
    const b = house({
      at: [-812.7, -102.5, -3.126, 14.6, 26],
      floors: 4,
      wall: 0x8a5a52,
      roof: "flat",
      cols: 5,
      lawn: 5,
      skip: only(2),
    })
    portico(0, 0.9, 3, 2.8, 1.5, cream, 2, 0)
    door(b.front, 7.3, 0.9, 0x3a2f4a)
    const c = house({
      at: [-832.6, -97.5, -3.127, 14.8, 21],
      floors: 3,
      wall: 0x74808a,
      roof: "cross",
      pitch: 5,
      cols: 5,
      lawn: 10,
      skip: (i, j) => j === 0 && i === 2,
    })
    portico(0, 0.9, 11, 2.7, 2.2, 0xc9bfd0, 5, 0)
    door(c.front, 7.4, 0.9, 0x8c3a3a)
    const d = house({
      at: [-851.3, -104.6, -3.109, 11.1, 24],
      floors: 3,
      wall: 0x9a7a5a,
      cols: 4,
      pitch: 3.6,
      dormers: 1,
      lawn: 4,
      skip: (i, j) => j === 0 && (i === 1 || i === 2),
    })
    portico(0, 0.9, 5, 2.8, 2, white, 3, 0)
    door(d.front, 5.55, 0.9, 0x2f5a44)
  }
  {
    // 265, Ann Emery Hall, 1930: tan brick, parapet gables, half timber.
    const f = house({
      at: [-884.6, -106, -3.125, 36.8, 32],
      floors: 5,
      wall: 0xa3835f,
      trim: cream,
      roof: "flat",
      cols: 12,
      tall: 3,
      lawn: 3,
      pane: { bars: 2, trim: cream },
      skip: only(5, 6),
    })
    for (const q of [-13, 13]) {
      box(q, -1, 0.7, 8, 17.8, 1.6, 0xa3835f)
      gable(q, 16.8, -1, 8.6, 5, 5, 0x5a4658, false, 0xb8a58c)
      const p: Plane = { x: q - 4, z: 1.5, dx: 1, dz: 0, long: 8 }
      for (let j = 0; j < 5; j++)
        for (const m of [2, 6])
          pane(p, m, 1.65 + j * 3, { w: 1.7, bars: 2, trim: cream })
      for (const u of [-2.4, -0.8, 0.8, 2.4])
        on(
          p,
          4 + u - 0.1,
          4 + u + 0.1,
          16.8,
          16.8 + 4.6 * (1 - abs(u) / 4.3),
          0.1,
          0x5a4048,
        )
    }
    round_(f.front, 18.4, 0.3, 4.2, 4.6, 0.12, [cream])
    round_(f.front, 18.4, 0.3, 3.2, 3.9, 0.17, [0xffc49d, LIGHT, 0.85])
    steps(0, 0, 4, 0.4)
  }
  // Past Frances: the hotel, Hillel and two more blocks of flats.
  {
    const f = house({
      at: [-953, -107.5, -3.12, 46, 30],
      floors: 7,
      wall: 0x9c8a80,
      roof: "flat",
      cols: 14,
      base: 0.5,
      tall: 3,
      lawn: 3,
      skip: (_, j) => j === 0,
      pane: { w: 1.7, plain: true },
    })
    for (let i = 0; i < 9; i++) {
      const [c, kind, glow] = lamp(0.85, glass, 0.25)
      on(f.front, 1 + i * 5, 5.4 + i * 5, 0.4, 3.3, 0.1, c, kind, glow)
    }
    box(6, 3.5, 1.6, 12, 0.4, 3.2, 0x8c1f30, 0x8c1f30, PLAIN, 0.4)
    sign("GRADUATE", 6, 4, 3.1, 0.24, 0xffe5aa, [1, 0])
    const h = house({
      at: [-982, -107.5, -3.14, 11, 24],
      floors: 3,
      wall: 0x9a94a8,
      roof: "flat",
      cols: 4,
      base: 0.4,
      lawn: 3,
      skip: (_, j) => j === 0,
      pane: { w: 2, h: 2, plain: true },
    })
    on(h.front, 0.6, 10.4, 0.3, 3, 0.1, 0xffdaab, LIGHT, 0.85)
    sign("HILLEL", 0, 3.4, 0.3, 0.2, 0xd8cede, [1, 0])
    for (const [x, w] of [
      [-996.2, 15.3],
      [-1015.9, 14.8],
    ]) {
      const a = house({
        at: [x, -109.7, -3.13, w, 34],
        floors: 4,
        wall: x < -1000 ? 0x7d4f4a : 0x8a6a56,
        roof: "flat",
        cols: 5,
        lawn: 2,
        skip: only(2),
      })
      portico(0, 0.9, 3, 2.8, 1.4, cream, 2, 0)
      door(a.front, w / 2, 0.9, 0x3a2f4a)
    }
    const l = house({
      at: [-1048.8, -111.2, -3.13, 37.7, 40],
      floors: 4,
      wall: 0x80504c,
      trim: cream,
      roof: "flat",
      cols: 12,
      base: 0.5,
      lawn: 2,
      skip: (_, j) => j === 0,
    })
    for (let i = 0; i < 7; i++) {
      const [c, kind, glow] = lamp(0.85, glass, 0.25)
      on(l.front, 1 + i * 5.2, 5.4 + i * 5.2, 0.5, 2.9, 0.1, c, kind, glow)
    }
    box(-11, 3, 0.4, 12, 1.2, 0.7, 0x2a2153)
    sign("KOLLEGE KLUB", -11, 3.2, 0.78, 0.19, 0xff5f5f, [1, 0])
  }
  // Houses on the side streets and down to the water. Middle of the front, the
  // way it faces, width, depth and floors.
  for (const [x, z, t, w, d, n] of [
    [-442.9, -409.2, 2.573, 28.8, 30, 4],
    [-499.2, -365.5, 2.208, 30, 11, 2],
    [-486.1, -349, 2.342, 24, 13, 3],
    [-589.4, -390, -0.775, 18, 15.4, 3],
    [-611.5, -410.5, -0.76, 17.4, 34, 5],
    [-529.7, -320.5, 2.381, 17, 14, 2],
    [-681.3, -304, -0.761, 13, 16.6, 3],
    [-706.7, -280.6, -0.785, 13.9, 15.4, 3],
    [-741.3, -261, -0.717, 15.6, 17.9, 3],
    [-762.2, -281.4, -0.758, 16.4, 17.3, 3],
    [-778, -269.5, -0.768, 14.8, 22.9, 3],
    [-796.8, -257.3, -0.869, 13.2, 9.9, 3],
    [-775, -206.4, -0.765, 15, 30.4, 4],
    [-810, -242.8, -0.768, 15.4, 23.6, 3],
    [-800.1, -198.5, -0.735, 12, 24.3, 3],
    [-832.1, -195.3, -0.093, 23.6, 24, 3],
    [-810.7, -182.7, -0.763, 15.2, 11.8, 3],
    [-762.5, -88, 2.281, 13, 10.1, 3],
    [-823.5, -166, -0.755, 14.6, 22, 4],
    [-847.8, -184.7, 0.772, 10.6, 13.9, 3],
    [-859.2, -196, 0, 20, 14, 3],
    [-884.8, -179.5, 0.027, 28, 21.8, 4],
    [-888.1, -225.9, -0.045, 24.7, 9.8, 3],
    [-890, -212.3, 0, 22.1, 9.8, 3],
    [-994.8, -176, 0.034, 14.7, 30, 6],
    [-1015.3, -185.4, 0.021, 15.8, 24.6, 5],
    [-1031.3, -184.7, 0.062, 7, 25.9, 3],
    [-1054, -157, -0.018, 21.5, 9.6, 3],
    [-1054, -170, 0.038, 21, 10.4, 3],
    [-1052.7, -183.5, 0.021, 17.6, 28, 5],
    [-665.5, -174.2, 2.396, 17.8, 9.6, 3],
  ])
    house({
      at: [x, z, t, w, d],
      floors: n,
      wall: pick([brick, dark, rust, 0x7d6a62, 0x8a7a6a, 0x6a5a68]),
      roof: n > 3 ? "flat" : "hip",
      tile: pick([shingle, 0x4a3f5a, 0x54405a]),
      lawn: 0,
    })

  // ------------------------------------------------------------------- street
  // Cars at the curb, green lamp posts, elms in the grass, bikes and mopeds.
  const parked = (s: number, q: number, c: number) => {
    const [x, z, u, v] = spot(s, q)
    k.place(x, z, atan2(v, u), height(x, z) + 0.5)
    box(0, 0.3, 0, 4.3, 0.7, 1.75, c, c, PLAIN, 0.15)
    box(-0.2, 1, 0, 2.3, 0.62, 1.55, 0x2f3452, c, PLAIN, 0.15)
    for (const a of [-1.35, 1.35])
      for (const b of [-0.82, 0.82]) box(a, 0, b, 0.62, 0.62, 0.16, 0x1f1a30)
    box(2.16, 0.55, 0, 0.06, 0.2, 1.4, 0xd8cede)
    box(-2.16, 0.55, 0, 0.06, 0.2, 1.4, 0xb8283a, 0, PLAIN, 0.4)
  }
  const paint = [
    0x8a8098, 0x3a3554, 0xa82c3c, 0xc9bfd0, 0x3f5a8c, 0x5c5878, 0x2f5a54,
    0xb8783c,
  ]
  for (let s = 9.4; s < 752; s += 6.4)
    for (const q of [-1, 1]) {
      // The curb outside 237 stays open so the front shows.
      if (!open(s, 9) || rand() < 0.4 || (q > 0 && s > 446 && s < 492)) continue
      parked(s, q * 4.9, pick(paint))
    }
  // No tree stands between the camera and a house it stops to look at.
  const clearView = (s: number, q: number) =>
    (q < 0
      ? [
          [80, 112],
          [250, 310],
          [350, 390],
          [484, 588],
          [696, 742],
        ]
      : [
          [122, 188],
          [370, 492],
        ]
    ).every(([a, b]) => s < a || s > b)
  for (let s = 14, n = 0; s < 1006; s += 17, n++)
    for (const q of [-1, 1]) {
      const m = s + (q > 0 ? 8 : 0)
      if (!open(m, 4)) continue
      const [x, z] = spot(m, q * 7.1)
      if (n % 2 === (q > 0 ? 1 : 0)) {
        k.place(x, z, 0, height(x, z) + 0.3)
        ring(0, 0, 0, 0.34, 0.2, 0.7, 0x2f5a4a, 0, 8)
        box(0, 0.6, 0, 0.18, 4, 0.18, 0x2f5a4a)
        ring(0, 4.6, 0, 0.24, 0.42, 0.5, 0xfff0d0, 0, 8, LIGHT, 1)
        ring(0, 5.1, 0, 0.42, 0.12, 0.5, 0xe8dcc8, 0, 8, LIGHT, 0.8)
      } else if (clearView(m, q))
        k.tree(x, height(x, z), z, 5.4 + rand() * 1.6, 3 + floor(rand() * 5))
    }
  // Taller trees between and behind the houses.
  for (let s = 20; s < 750; s += 11)
    for (const q of [-1, 1]) {
      const [x, z] = spot(s + rand() * 5, q * (47 + rand() * 5))
      k.tree(
        x,
        height(x, z),
        z,
        9 + rand() * 4,
        rand() < 0.2 ? floor(rand() * 3) : 3 + floor(rand() * 5),
      )
    }
  for (let i = 0; i < 46; i++) {
    const s = 60 + i * 14.6,
      q = i % 2 ? 1 : -1
    if (!open(s, 5) || (q > 0 && s > 462 && s < 482)) continue
    const [x, z, u, v] = spot(s, q * 10.6)
    k.place(x, z, atan2(v, u), height(x, z) + 0.35)
    if (i % 3) {
      // A rack of bikes.
      for (let j = 0; j < 4; j++) {
        const c = pick([0xb8283a, 0x3b7fc0, 0x3f9a6a, 0xe0a526, 0x7a4fa0])
        box(j * 0.7, 0, 0, 0.07, 0.6, 0.6, 0x2b2440)
        box(j * 0.7, 0.45, 0, 0.09, 0.12, 1.3, c, c, PLAIN, 0.3)
        box(j * 0.7, 0.7, 0.5, 0.4, 0.08, 0.08, 0x2b2440)
      }
    } else
      for (let j = 0; j < 3; j++) {
        // Mopeds.
        const c = pick([0xb8283a, 0xd8cede, 0x3a3554, 0x3f8a9a])
        for (const e of [-0.55, 0.55])
          box(j * 1.1, 0, e, 0.16, 0.46, 0.46, 0x1f1a30)
        box(j * 1.1, 0.3, 0, 0.34, 0.28, 1.1, c, c, PLAIN, 0.3)
        box(j * 1.1, 0.6, -0.35, 0.34, 0.24, 0.6, 0x2b2440)
        box(j * 1.1, 0.4, 0.5, 0.3, 0.8, 0.12, c, c, PLAIN, 0.3)
        box(j * 1.1, 1.15, 0.45, 0.7, 0.08, 0.08, 0x2b2440)
      }
  }
  // Street signs at the corners.
  for (const [name, c, w, sides] of across)
    for (const q of sides) {
      const [x, z, u, v] = spot(c - w - 1.6, q * 7.4)
      k.place(x, z, atan2(-v, -u), height(x, z) + 0.3)
      box(0, 0, 0, 0.1, 3.2, 0.1, 0x8a8098)
      box(0, 3.2, 0, 2.3, 0.42, 0.06, 0x2f7a4a, 0x2f7a4a, PLAIN, 0.4)
      box(0, 3.66, 0, 0.06, 0.42, 2.3, 0x2f7a4a, 0x2f7a4a, PLAIN, 0.4)
      const e = [
        [0.04, 1],
        [-0.04, -1],
      ]
      for (const [o, d] of e)
        sign(
          name === "Lake" ? "LAKE" : "LANGDON",
          0,
          3.24,
          o,
          0.056,
          white,
          [d, 0],
          PLAIN,
          0.7,
        )
    }
  // -------------------------------------------------------------- Alumni Park
  // The walk from Langdon to the lake, its planted beds, the glass lantern and
  // a bronze badger.
  k.reset()
  const park = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    rgb: number,
    lift: number,
    kind = PAVE,
  ) => {
    const n = round((z1 - z0) / 8) || 1
    for (let i = 0; i < n; i++) {
      const a = z0 + ((z1 - z0) * i) / n,
        b = z0 + ((z1 - z0) * (i + 1)) / n,
        p = (x: number, z: number): [number, number, number] => [
          x,
          up(x, z) + lift,
          z,
        ]
      quad(p(x0, b), p(x1, b), p(x1, a), p(x0, a), rgb, kind, 0.1)
    }
  }
  park(-1189, -1169, -226, -137, grass, 0.3, PLAIN)
  park(-1183, -1176, -240, -135, 0x9a8fae, 0.4)
  for (let z = -232; z < -138; z += 4.2)
    park(-1183, -1176, z, z + 0.5, 0xb8283a, 0.46)
  for (let z = -222; z < -142; z += 11)
    for (const q of [-1, 1]) {
      const x = -1179.5 + q * 6.6
      k.place(x, z, 0, height(x, z) + 0.3)
      box(0, 0, 0, 2.6, 0.5, 6, 0x8a7a74, 0x4a3a44)
      for (let i = 0; i < 9; i++)
        box(
          (rand() - 0.5) * 2,
          0.5,
          (rand() - 0.5) * 5.4,
          0.6,
          0.4 + rand() * 0.6,
          0.6,
          pick([0x4a7a58, 0xb8283a, 0xe0a526, 0x5a8a5a, 0x9a5fb0]),
          undefined,
          PLAIN,
          0.25,
        )
      box(-q * 2.2, 0, 0, 0.16, 3.8, 0.16, iron)
      box(-q * 2.2, 3.8, 0, 0.6, 0.7, 0.6, 0xffe5aa, iron, LIGHT, 1)
      box(-q * 2.2, 1.9, 0.5, 0.1, 1.5, 0.8, 0xb8283a, 0, PLAIN, 0.5)
      box(-q * 1.9, 0.4, 4, 0.7, 0.12, 2.4, 0xa9714e)
    }
  k.place(-1186.4, -146, 0, height(-1186.4, -146) + 0.3)
  box(0, 0, 0, 3.2, 0.4, 3.2, slate)
  for (let i = 0; i < 6; i++)
    box(0, 0.4 + i, 0, 2.4, 0.86, 2.4, 0xffd9a0, 0xffd9a0, LIGHT, 0.7)
  box(0, 6.4, 0, 2.8, 0.3, 2.8, slate)
  // A bronze badger on all fours, nose polished by passing hands.
  k.place(-1171.6, -218, -0.5, height(-1171.6, -218) + 0.3)
  box(0, 0, 0, 2.2, 1.1, 3.4, 0x8a7a74, 0x9a8c98)
  const bronze = 0x7a5a3c
  box(0, 1.6, 0, 1, 0.8, 2.2, bronze, 0x9a7650, PLAIN, 0.3)
  for (const q of [-0.36, 0.36])
    for (const z of [-0.8, 0.8]) box(q, 1.1, z, 0.28, 0.6, 0.34, bronze)
  box(0, 1.8, 1.4, 0.66, 0.6, 0.8, bronze, 0xc8a06a, PLAIN, 0.3)
  box(0, 1.84, 1.86, 0.34, 0.3, 0.3, 0xe0b85a, 0xe0b85a, PLAIN, 0.6)
  box(0, 1.9, -1.4, 0.3, 0.3, 0.8, bronze)
  k.reset()
}
