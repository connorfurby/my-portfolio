// The Mosse Humanities Building and its footbridge over Park Street, from the
// county outline, the aerial photo and pictures of every side. Two courts open
// to the sky, a walkway round them raised over the sidewalk, dark metal fins
// hung between round columns, a sandstone parapet, and copper hoods for the
// studios on the roof.
import { tools, type Kit } from "./avenue"
import type { Builder, P2, V } from "./edifice"
const { sin, cos, PI, hypot, min, max, round } = Math

// It leans a degree off north. x and z below run along its walls.
const CX = -1294.2,
  CZ = 61,
  TURN = 0.0197,
  W = 25.2,
  D = 68.7,
  // Metres over the lake end of the street outside: the walkway, the foot and
  // head of the fins, the top of the concrete and the top of the stone.
  WALK = 4.3,
  FOOT = 7,
  HEAD = 12.6,
  SILL = 14.8,
  TOP = 18.2
const out = (x: number, z: number): P2 => [
  CX + x * cos(TURN) - z * sin(TURN),
  CZ + x * sin(TURN) + z * cos(TURN),
]
// The bridge leaves the walk by Music Hall and lands on the raised walkway,
// under the fins at the northwest corner.
const HILL: P2 = [-1371, -6.4],
  LAND = out(-W + 1.6, -61.2),
  WIDE = 1.75
export const footbridge: P2[] = [
  [-1383, -14],
  HILL,
  LAND,
  out(-W + 4, -56),
  out(-W + 4, -30),
]
type Height = (x: number, z: number) => number
// How high the deck is, in game height, for people crossing it. Off its ends it
// is the hill on one side and the walkway on the other.
export const deckOf = (height: Height, lift: number) => {
  const from = height(...HILL) + 0.12 * lift,
    to = height(-1322, 61) + WALK * lift,
    l = hypot(LAND[0] - HILL[0], LAND[1] - HILL[1]),
    ux = (LAND[0] - HILL[0]) / l,
    uz = (LAND[1] - HILL[1]) / l
  return (x: number, z: number) => {
    const t = ((x - HILL[0]) * ux + (z - HILL[1]) * uz) / l
    if (t <= 0) return max(from - 0.3, height(x, z))
    if (t >= 1) return to
    return from + (to - from) * t + sin(t * PI) * 1.75 * lift
  }
}

export function buildMosse(k: Kit, b: Builder) {
  const { PLAIN, LIGHT, PAVE, LIFT, quad, ring, height, letters } = k,
    { lump, wall, tone } = b,
    { lay } = tools(k)
  const CONCRETE = 0xa89c92,
    PALE = 0xb8aca0,
    STONE = 0xb99f78,
    STONES = [0xc8ae84, 0xab9069, 0xd0b88e],
    FIN = 0x43302e,
    GAP = 0x2a2230,
    COPPER = 0x4c625c,
    GLASS = 0x6f93a6,
    FLOOR = 0x9d9490
  const g = height(-1322, 61) / LIFT
  const set = () => k.place(CX, CZ, TURN, g * LIFT)
  set()
  // A level sheet. Paved ones are floors.
  const sheet = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    c: number,
    kind = PLAIN,
  ) => quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, kind)
  const soffit = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    c: number,
  ) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c)
  // Upright sheets by the way they face.
  const side = (
    way: "n" | "e" | "s" | "w",
    at: number,
    a0: number,
    a1: number,
    y0: number,
    y1: number,
    c: number,
    kind = PLAIN,
    glow = 0,
  ) => {
    const p = (u: number, y: number): V =>
      way === "n" || way === "s" ? [u, y, at] : [at, y, u]
    const flip = way === "n" || way === "e",
      [u, v] = flip ? [a1, a0] : [a0, a1]
    quad(p(u, y0), p(v, y0), p(v, y1), p(u, y1), c, kind, glow)
  }

  // ---------------------------------------------------------------- the base
  // Sandstone, leaning out to the sidewalk, with the walkway on top of it.
  {
    const s = 2.7,
      a: P2[] = [
        [-W, -D],
        [W, -D],
        [W, D],
        [-W, D],
      ],
      o: P2[] = [
        [-W - s, -D - s],
        [W + s, -D - s],
        [W + s, D + s],
        [-W - s, D + s],
      ]
    a.forEach((p, i) => {
      const q = a[(i + 1) % 4],
        u = o[i],
        v = o[(i + 1) % 4],
        l = hypot(q[0] - p[0], q[1] - p[1]),
        n = round(l / 8.5)
      // Slabs of it, with a joint between, the way it is laid.
      for (let j = 0; j < n; j++) {
        const at = (from: P2, to: P2, t: number, y: number): V => [
          from[0] + (to[0] - from[0]) * t,
          y,
          from[1] + (to[1] - from[1]) * t,
        ]
        quad(
          at(u, v, (j + 1) / n, -1.4),
          at(u, v, j / n, -1.4),
          at(p, q, j / n, WALK),
          at(p, q, (j + 1) / n, WALK),
          j % 2 ? STONE : tone(STONE, 1.05),
        )
      }
      // The curb round the walkway, open where the bridge and stairs come in.
      const t = (d: number): V => [
        p[0] + ((q[0] - p[0]) * d) / l,
        WALK,
        p[1] + ((q[1] - p[1]) * d) / l,
      ]
      const runs: [number, number][] =
        i === 3
          ? [[0, l - 10]]
          : i === 0
            ? [[0, l - 12.4]]
            : i === 1
              ? [[4.4, l]]
              : [[0, l]]
      for (const [c, d] of runs) {
        const [x0, , z0] = t(c),
          [x1, , z1] = t(d)
        lump(
          (x0 + x1) / 2,
          WALK,
          (z0 + z1) / 2,
          Math.abs(x1 - x0) + 0.5,
          0.95,
          Math.abs(z1 - z0) + 0.5,
          CONCRETE,
          PALE,
        )
      }
    })
    sheet(-W, W, -D, D, WALK, FLOOR, PAVE)
  }
  // The broad stairs up from Library Mall, at the northeast corner.
  {
    const n = 26,
      low = height(...out(W + 7, -D - 5)) / LIFT - g
    for (let i = 0; i < n; i++) {
      const y = low + ((WALK - low) * (i + 1)) / n,
        z = -D - 11.4 + i * 0.42
      sheet(13, W + 2.2, z, z + 0.42, y, i % 2 ? 0xb8aea4 : 0xaea49a, PAVE)
      side("n", z, 13, W + 2.2, y - (WALK - low) / n, y, 0x968c86)
    }
    for (const x of [12.6, W + 2.6])
      quad(
        [x + 0.4, low + 1, -D - 11.4],
        [x - 0.4, low + 1, -D - 11.4],
        [x - 0.4, WALK + 1, -D],
        [x + 0.4, WALK + 1, -D],
        PALE,
      )
    side("w", 12.2, -D - 11.4, -D, low - 1, low + 0.9, CONCRETE)
    side("e", W + 3, -D - 11.4, -D, low - 1, low + 0.9, CONCRETE)
    for (const [x, w] of [
      [12.2, "w"],
      [W + 3, "e"],
    ] as [number, "w" | "e"][]) {
      const p: V[] = [
        [x, low, -D - 11.4],
        [x, low, -D],
        [x, WALK + 1, -D],
        [x, low + 1, -D - 11.4],
      ]
      if (w === "w") quad(p[0], p[1], p[2], p[3], CONCRETE)
      else quad(p[1], p[0], p[3], p[2], CONCRETE)
    }
  }

  // ------------------------------------------------------- the hung storeys
  // The wings, as boxes: outer ring and the one across between the courts.
  const IN = 11.6,
    N0 = -D + 11.4,
    CROSS: [number, number] = [-31, -22.6],
    S0 = D - 14.6
  const wings: [number, number, number, number][] = [
    [-W, -W + IN, -D, D],
    [W - IN, W, -D, D],
    [-W + IN, W - IN, -D, N0],
    [-W + IN, W - IN, ...CROSS],
    [-W + IN, W - IN, S0, D],
  ]
  // On Park Street the north court opens right through to the sidewalk.
  const VOID: [number, number] = [-D + 13.6, -31]
  for (const [x0, x1, z0, z1] of wings) {
    const west = x0 === -W
    // Under the floor, the roof deck, and the stone band up there.
    for (const [a, c] of west
      ? [
          [z0, VOID[0]],
          [VOID[1], z1],
        ]
      : [[z0, z1]])
      soffit(x0 + 0.6, x1, a, c, FOOT, tone(CONCRETE, 0.8))
    if (west) soffit(x0, x1, ...VOID, HEAD, tone(CONCRETE, 0.8))
    sheet(x0, x1, z0, z1, TOP - 0.8, 0x6a6468)
  }
  // Where the outside walls of each floor go: which way, the line it is on, and
  // from where to where. Fins outside, and round the courts.
  type Run = ["n" | "e" | "s" | "w", number, number, number]
  const outside: Run[] = [
      ["n", -D, -W, W],
      ["e", W, -D, D],
      ["s", D, -W, W],
      ["w", -W, -D, VOID[0]],
      ["w", -W, VOID[1], D],
    ],
    round_: Run[] = [
      // The north court.
      ["s", N0, -W + IN, W - IN],
      ["w", W - IN, N0, CROSS[0]],
      ["n", CROSS[0], -W + IN, W - IN],
      // The south one.
      ["s", CROSS[1], -W + IN, W - IN],
      ["w", W - IN, CROSS[1], S0],
      ["n", S0, -W + IN, W - IN],
      ["e", -W + IN, CROSS[1], S0],
      // Either side of the opening on Park Street.
      ["s", VOID[0], -W, -W + IN],
      ["n", VOID[1], -W, -W + IN],
    ]
  const IS = { n: -1, w: -1, s: 1, e: 1 }
  for (const [list, open] of [
    [outside, true],
    [round_, false],
  ] as [Run[], boolean][])
    for (const [way, at, a0, a1] of list) {
      const o = IS[way],
        flat = way === "n" || way === "s",
        back = at - o * (open ? 0.9 : 0.5),
        l = a1 - a0,
        bays = max(1, round(l / 8.5)),
        bay = l / bays,
        put = (
          u: number,
          v: number,
          y: number,
          wide: number,
          tall: number,
          deep: number,
          c: number,
        ) =>
          flat
            ? lump(u, y, v, wide, tall, deep, c)
            : lump(v, y, u, deep, tall, wide, c)
      side(way, back, a0, a1, FOOT, HEAD, GAP)
      // The slab edge the fins stand on.
      put((a0 + a1) / 2, back, FOOT - 0.3, l, 0.42, 0.7, PALE)
      for (let i = 0; i < bays; i++) {
        const u0 = a0 + i * bay
        // Lit glass behind, here and there.
        if ((i * 7 + round(at)) % 3 !== 1)
          side(
            way,
            back + o * 0.03,
            u0 + bay * (0.2 + (i % 3) * 0.2),
            u0 + bay * (0.32 + (i % 3) * 0.2),
            FOOT + 0.6,
            HEAD - 0.5,
            0xffd9a0,
            LIGHT,
            0.55,
          )
        const fins = open ? 7 : 5
        for (let j = 0; j < fins; j++) {
          const u = u0 + ((j + 0.8) * bay) / (fins + 0.6)
          side(
            way,
            back + o * 0.42,
            u - 0.36,
            u + 0.36,
            FOOT + 0.1,
            HEAD,
            j % 2 ? FIN : tone(FIN, 1.14),
          )
          const faces: [("n" | "e" | "s" | "w")[], number[]] = flat
            ? [
                ["w", "e"],
                [u - 0.36, u + 0.36],
              ]
            : [
                ["n", "s"],
                [u - 0.36, u + 0.36],
              ]
          faces[0].forEach((f, q) =>
            side(
              f,
              faces[1][q],
              min(back, back + o * 0.42),
              max(back, back + o * 0.42),
              FOOT + 0.1,
              HEAD,
              tone(FIN, 0.8),
            ),
          )
        }
      }
      // Round columns from the walkway to the concrete overhead.
      if (open)
        for (let i = 0; i <= bays; i++) {
          const u = min(a1 - 0.6, max(a0 + 0.6, a0 + i * bay)),
            v = at - o * 0.5
          ring(
            flat ? u : v,
            WALK,
            flat ? v : u,
            0.48,
            0.48,
            HEAD - WALK,
            PALE,
            0,
            8,
          )
          // The beam that carries the floor above.
          put(u, at - o * 3.2, FOOT - 1, 0.7, 0.72, 5.4, tone(CONCRETE, 0.92))
        }
      // Concrete, then sandstone standing a little proud of it.
      side(way, at, a0, a1, HEAD, SILL, CONCRETE)
      if (!open) side(way, at, a0, a1, SILL, TOP, STONE)
    }
  // The opening on Park Street still has the band across it.
  side("w", -W, ...VOID, HEAD, SILL, CONCRETE)
  side("e", -W + IN, ...VOID, HEAD, TOP, STONE)
  for (let i = 1; i < 3; i++)
    ring(
      -W + 0.5,
      WALK,
      VOID[0] + ((VOID[1] - VOID[0]) * i) / 3,
      0.5,
      0.5,
      HEAD - WALK,
      PALE,
      0,
      8,
    )
  // The stone parapet, with the ends of the roof beams under it.
  {
    const o = 0.75
    for (const [way, at, a0, a1] of [
      ["n", -D - o, -W - o, W + o],
      ["e", W + o, -D - o, D + o],
      ["s", D + o, -W - o, W + o],
      ["w", -W - o, -D - o, D + o],
    ] as Run[]) {
      const flat = way === "n" || way === "s"
      side(way, at, a0, a1, SILL, TOP, STONE)
      const n = round((a1 - a0) / 1.5)
      for (let i = 0; i < n; i++) {
        const u = a0 + ((i + 0.5) * (a1 - a0)) / n
        if (flat) lump(u, SILL - 0.62, at, 0.5, 0.62, 1.1, PALE)
        else lump(at, SILL - 0.62, u, 1.1, 0.62, 0.5, PALE)
      }
      // Blocks a shade lighter or darker than the rest.
      for (let i = 0; i < (a1 - a0) / 2.6; i++) {
        const u = a0 + 1 + b.dice() * (a1 - a0 - 4),
          y = SILL + 0.15 + Math.floor(b.dice() * 5) * 0.62
        side(
          way,
          at + IS[way] * 0.03,
          u,
          u + 1.3 + b.dice(),
          y,
          y + 0.56,
          STONES[i % 3],
        )
      }
    }
    for (const [x0, x1, z0, z1] of [
      [-W - o, W + o, -D - o, -D],
      [-W - o, W + o, D, D + o],
      [-W - o, -W, -D, D],
      [W, W + o, -D, D],
    ]) {
      sheet(x0, x1, z0, z1, TOP, tone(STONE, 1.1))
      soffit(x0, x1, z0, z1, SILL, tone(STONE, 0.6))
    }
  }

  // --------------------------------------------------- behind the walkway
  // Sandstone rooms at walkway level, set well back, with revolving doors.
  {
    const j = 4.6,
      rooms: [number, number, number, number][] = [
        [-W + j, -W + IN - 0.8, -21, D - j],
        [W - IN + 0.8, W - j, -D + j, D - j],
        [-W + IN, W - IN, -D + j, N0 - 0.8],
        [-W + IN, W - IN, S0 + 0.8, D - j],
        [-W + IN, W - IN, CROSS[0] + 0.8, CROSS[1] - 0.8],
      ]
    for (const [x0, x1, z0, z1] of rooms) {
      side("n", z0, x0, x1, WALK, FOOT, STONE)
      side("s", z1, x0, x1, WALK, FOOT, STONE)
      side("w", x0, z0, z1, WALK, FOOT, STONE)
      side("e", x1, z0, z1, WALK, FOOT, STONE)
      soffit(x0, x1, z0, z1, FOOT - 0.02, CONCRETE)
    }
    const door = (way: "n" | "e" | "s" | "w", at: number, u: number) => {
      const o = IS[way]
      side(way, at + o * 0.05, u - 2.1, u + 2.1, WALK, WALK + 2.5, 0x2a2430)
      for (const q of [-1.1, 0, 1.1])
        side(
          way,
          at + o * 0.09,
          u + q - 0.42,
          u + q + 0.42,
          WALK + 0.1,
          WALK + 2.3,
          0xffd9a0,
          LIGHT,
          0.65,
        )
    }
    door("n", -D + j, -4)
    door("e", W - j, -40)
    door("e", W - j, 24)
    door("w", -W + j, 6)
    door("w", -W + j, 48)
    door("n", CROSS[0] + 0.8, 0)
    door("s", CROSS[1] - 0.8, 0)
    door("s", D - j, 0)
  }
  // The solid stair towers that break up the long sides.
  for (const [x, z, w, d] of [
    [-W + 2, -D + 11.6, 4.2, 4],
    [-W + 2, 15, 4.2, 4.4],
    [W - 2, -8, 4.2, 5],
    [W - 2, 46, 4.2, 5],
  ])
    lump(x, WALK, z, w, SILL - WALK, d, CONCRETE)
  // The recital halls, low in the south court, and a tree in the north one.
  lump(0.4, WALK, 25, 17, 4.6, 39, STONE, 0x9a9084)
  lump(0.4, WALK + 4.6, 25, 15.4, 1, 37, CONCRETE, 0xa79c90)
  lump(1.4, WALK + 5.6, 13, 8.4, 1.3, 4.6, PALE)
  k.reset()
  for (const [x, z] of [
    [-6, -50],
    [6, -39],
    [-9, -14],
  ]) {
    const [u, v] = out(x, z)
    k.place(u, v, TURN, (g + WALK) * LIFT)
    lump(0, 0, 0, 4.4, 0.5, 4.4, CONCRETE, 0x3f6a4a)
    k.reset()
    k.tree(u, (g + WALK) * LIFT, v, 6.5, 4)
  }
  set()

  // ---------------------------------------------------------------- the roof
  // Copper hoods, sloping in on every side, that light the art studios.
  const hood = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    lit = false,
  ) => {
    const y = TOP - 0.8,
      a = w / 2,
      c = d / 2,
      e = min(a, c) * 0.42,
      p: V[] = [
        [x - a, y, z - c],
        [x + a, y, z - c],
        [x + a, y, z + c],
        [x - a, y, z + c],
      ],
      q: V[] = [
        [x - a + e, y + h, z - c + e],
        [x + a - e, y + h, z - c + e],
        [x + a - e, y + h, z + c - e],
        [x - a + e, y + h, z + c - e],
      ]
    p.forEach((v, i) => {
      const n = (i + 1) % 4,
        glass = lit && i === 0
      quad(
        p[n],
        v,
        q[i],
        q[n],
        glass ? GLASS : COPPER,
        glass ? LIGHT : PLAIN,
        glass ? 0.4 : 0,
      )
    })
    quad(q[3], q[2], q[1], q[0], tone(COPPER, 1.12))
  }
  for (const s of [-1, 1]) {
    const x = s * (W - 4.9)
    for (const [z, d, h] of [
      [-53, 8, 5],
      [-45.4, 5.2, 3.4],
      [-38.6, 5.2, 3.4],
      [-31.8, 5.2, 3.4],
      [-24.6, 5.2, 3.4],
      [-17.8, 5.2, 3.4],
      [-6.4, 5.2, 3.4],
      [2.6, 9, 5],
      [11.4, 4, 3.4],
      [16.6, 4, 3.4],
      [21.8, 4, 3.4],
      [27, 4, 3.4],
      [32.2, 4, 3.4],
      [37.6, 4, 3.4],
      [44.6, 4.4, 3.4],
      [52.6, 7.6, 5],
    ])
      hood(x, z, 8.4, d, h)
    // The copper gutter along the inside.
    const u = s * (W - IN + 1.2)
    quad(
      [u + 1.3, TOP - 0.8, s > 0 ? D - 14 : -D + 11],
      [u + 1.3, TOP - 0.8, s > 0 ? -D + 11 : D - 14],
      [u - 1.3, TOP + 0.6, s > 0 ? -D + 11 : D - 14],
      [u - 1.3, TOP + 0.6, s > 0 ? D - 14 : -D + 11],
      COPPER,
    )
  }
  // Three long ones along the north, glazed on the lake side.
  for (const [x, w] of [
    [-17, 14.4],
    [0, 14.4],
    [17, 14.4],
  ])
    hood(x, -D + 4.8, w, 7.4, 4, true)
  hood(-6, D - 6.4, 34, 9, 3.4, true)
  k.reset()

  // ---------------------------------------------------------------- the name
  {
    const [x, z] = out(-W - 2.1, -44)
    k.place(x, z, TURN - PI / 2, g * LIFT)
    letters("MOSSE HUMANITIES", 0, 2.6, -0.5, 0.2, 0x4a4048, 0, PLAIN)
    const [u, v] = out(4, -D - 2.2)
    k.place(u, v, TURN, g * LIFT)
    letters("MOSSE HUMANITIES", 0, 2.4, -0.6, 0.2, 0x4a4048, 0, PLAIN)
    k.reset()
  }

  // ----------------------------------------------------------- the footbridge
  // One thin concrete arch, deepest where it lands, with solid sides.
  {
    const top = deckOf(height, LIFT),
      l = hypot(LAND[0] - HILL[0], LAND[1] - HILL[1]),
      nx = -(LAND[1] - HILL[1]) / l,
      nz = (LAND[0] - HILL[0]) / l,
      n = 22
    const p = (t: number, q: number, drop: number): V => {
        const x = HILL[0] + (LAND[0] - HILL[0]) * t,
          z = HILL[1] + (LAND[1] - HILL[1]) * t
        return [
          x + nx * q * WIDE,
          top(x + 0.001, z) / LIFT - drop,
          z + nz * q * WIDE,
        ]
      },
      thick = (t: number) => 0.55 + 2.1 * Math.abs(2 * t - 1) ** 2.6
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = (i + 1) / n
      quad(p(u, 1, 0), p(v, 1, 0), p(v, -1, 0), p(u, -1, 0), 0xb3a89c, PAVE)
      quad(
        p(u, -0.8, thick(u)),
        p(v, -0.8, thick(v)),
        p(v, 0.8, thick(v)),
        p(u, 0.8, thick(u)),
        tone(CONCRETE, 0.62),
      )
      for (const s of [-1, 1]) {
        const a = [p(u, s * 1.14, -1), p(v, s * 1.14, -1)],
          e = [p(u, s, -1), p(v, s, -1)],
          lowA = p(u, s * 0.8, thick(u)),
          lowB = p(v, s * 0.8, thick(v))
        // Outside, leaning in as it goes down; the top; and the inside.
        if (s > 0) {
          quad(lowA, lowB, a[1], a[0], CONCRETE)
          quad(p(v, s, 0), p(u, s, 0), e[0], e[1], PALE)
          quad(a[0], a[1], e[1], e[0], PALE)
        } else {
          quad(lowB, lowA, a[0], a[1], CONCRETE)
          quad(p(u, s, 0), p(v, s, 0), e[1], e[0], PALE)
          quad(e[0], e[1], a[1], a[0], PALE)
        }
        // The blue-gray rail along the top.
        const r0 = p(u, s * 1.07, -1.35),
          r1 = p(v, s * 1.07, -1.35),
          r2 = p(v, s * 1.07, -1.45),
          r3 = p(u, s * 1.07, -1.45)
        quad(r0, r1, r2, r3, 0x4a5868)
        quad(r1, r0, r3, r2, 0x4a5868)
        if (i % 2) continue
        const f = p(u, s * 1.07, -1)
        lump(f[0], f[1], f[2], 0.09, 0.45, 0.09, 0x4a5868)
      }
    }
    // The low wall it grows out of at the foot of the hill.
    for (const s of [-1, 1]) {
      const [x, y, z] = p(0, s * 1.07, 0)
      lump(x, y - 1.2, z, 1.4, 2.2, 0.7, CONCRETE, PALE)
    }
  }
  // Paving on the Park Street side, up to the foot of the stone.
  lay(-1333.4, -1322.6, -10, 128, 0xa79c96, 0.24)
  void wall
}
