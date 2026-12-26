import type { Bit } from "./engine"
import { bench, bush, shade, sign, squared } from "./outdoors"
import {
  FIRE,
  GLADES,
  inView,
  onTrail,
  POINT,
  SAND,
  SIDE,
  TRAIL,
  trunk,
} from "./peninsula"
import type { Picture, Room } from "./rooms"

// Picnic Point, on foot: in from the wide end, past the mound, down through the
// Narrows and out to the fire ring at the tip. The ground and the trees are the
// real ones in the city, so this only puts down what is under the trees. What is
// where comes from the Lakeshore Nature Preserve's own pages.
const { sin, cos, hypot, PI, atan2, min, max } = Math
type P2 = [number, number]
// How high the ground is out there. The city says, once it is up. Until then, and
// in the tests, it's flat.
let survey = (x: number, z: number): number => (onTrail(x, z, 24) ? 2.6 : -1.4)
export const surveyed = (height: (x: number, z: number) => number) => {
  survey = (x, z) => height(x + POINT[0], z + POINT[1])
}
let s = 97
const rand = () => (s = (s * 16807) % 2147483647) / 2147483647,
  any = (a: number, b: number) => a + rand() * (b - a)
const WEST = -353,
  MOUND: P2 = [-303, 241],
  HUT: P2 = [-318, 203]
const gravel = 0xa89c84,
  dirt = 0x8a7256,
  stone = 0x9a94a4,
  bark = 0x5a4136,
  sand = 0xe2cc98
export const pointDoor: Pick<Room, "id" | "name" | "door" | "label"> = {
  id: "point",
  name: "Picnic Point",
  door: [-3165, -400],
  label: "Walk out to Picnic Point",
}
export function pointRoom(): Room {
  s = 97
  const bits: Bit[] = [],
    pictures: Picture[] = [],
    high = (x: number, z: number) => survey(x, z),
    dry = (x: number, z: number, r = 2) =>
      high(x, z) > 1 &&
      high(x + r, z) > 1 &&
      high(x - r, z) > 1 &&
      high(x, z + r) > 1 &&
      high(x, z - r) > 1,
    // Things made at nought, set down on the ground.
    set = (list: Bit[], x: number, z: number, more = 0) => {
      const y = high(x, z) + more
      list.forEach((b) => {
        b[1] += y
        bits.push(b)
      })
    }
  const lay = (p: P2[], wide: number, ink: number) =>
    p.forEach(([x, z], i) => {
      const n = p[min(p.length - 1, i + 1)],
        m = p[max(0, i - 1)],
        a = atan2(n[0] - m[0], n[1] - m[1]),
        w = wide * any(0.92, 1.1)
      bits.push([
        x,
        high(x, z) - 0.33,
        z,
        w,
        0.5,
        2.7,
        shade(ink, any(0.94, 1.05)),
        0,
        a,
      ])
      // The edges wear into the grass.
      for (const k of [-1, 1])
        if (rand() < 0.5)
          bits.push([
            x + cos(a) * k * w * 0.52,
            high(x + cos(a) * k * w * 0.52, z - sin(a) * k * w * 0.52) - 0.44,
            z - sin(a) * k * w * 0.52,
            any(0.5, 1.1),
            0.5,
            any(0.7, 1.7),
            shade(ink, any(0.78, 0.9)),
            0,
            a,
          ])
    })
  lay(TRAIL, 3, gravel)
  lay(SIDE, 1.4, dirt)
  lay(SAND, 1.6, dirt)
  // A ring of stones, a fire in it, and something to sit on.
  const ring = (x: number, z: number, big: boolean) => {
    const y = high(x, z)
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * PI * 2,
        r = any(0, 1)
      bits.push([
        x + sin(a) * r,
        y - 0.44,
        z + cos(a) * r,
        any(3, 6),
        0.5,
        any(3, 5),
        shade(dirt, any(0.86, 1)),
        0,
        a,
      ])
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2
      bits.push([
        x + sin(a) * 1.15,
        y,
        z + cos(a) * 1.15,
        0.7,
        any(0.3, 0.42),
        0.42,
        shade(stone, any(0.7, 1)),
        0,
        a,
      ])
    }
    bits.push(
      [x, y + 0.06, z, 1.1, 0.22, 0.22, bark, 0, 0.6],
      [x, y + 0.14, z, 1.1, 0.22, 0.22, bark, 0, 2.2],
    )
    // Blocks of stone at the tip, split logs everywhere else.
    const n = big ? 12 : 5
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + 0.3,
        r = big ? 4.7 : 3.7
      if (big && i === 7) continue
      bits.push([
        x + sin(a) * r,
        y - 0.05,
        z + cos(a) * r,
        big ? any(1.8, 2.3) : 2,
        big ? any(0.48, 0.6) : 0.46,
        big ? any(0.8, 1.05) : 0.5,
        big
          ? [0xa8a0b0, 0xb0a498, 0x8a8494][i % 3]
          : shade(0x8a6448, any(0.86, 1.1)),
        0,
        a,
      ])
    }
  }
  const rings: P2[] = [
    FIRE,
    [GLADES[1][0], GLADES[1][1]],
    [GLADES[2][0], GLADES[2][1]],
    [GLADES[3][0], GLADES[3][1]],
  ]
  rings.forEach(([x, z], i) => ring(x, z, !i))
  // Steps down to the water at the tip.
  for (let i = 0; i < 6; i++) {
    const a = 2.1,
      x = FIRE[0] + sin(a) * (7 + i * 1.1),
      z = FIRE[1] + cos(a) * (7 + i * 1.1)
    bits.push([
      x,
      high(FIRE[0], FIRE[1]) - 0.3 - i * 0.26,
      z,
      3.2,
      0.42,
      1.25,
      shade(0xa8a0b0, any(0.9, 1.05)),
      0,
      a,
    ])
  }
  // The mound: round, grassed over, and left alone. It is a grave.
  for (let i = 0; i < 9; i++) {
    const r = 8.4 * Math.sqrt(1 - (i / 9) ** 1.7)
    for (const t of [0, PI / 8, PI / 4, (PI * 3) / 8])
      bits.push(
        [
          MOUND[0],
          high(...MOUND) - 0.3 + i * 0.2,
          MOUND[1],
          r * 1.84,
          0.21,
          r * 0.76,
          shade(0x4c8a40, 0.82 + i * 0.03),
          0,
          t,
        ],
        [
          MOUND[0],
          high(...MOUND) - 0.3 + i * 0.2,
          MOUND[1],
          r * 0.76,
          0.21,
          r * 1.84,
          shade(0x4c8a40, 0.82 + i * 0.03),
          0,
          t,
        ],
      )
  }
  const post = (
    x: number,
    z: number,
    yaw: number,
    name: string,
    line: string,
    tone?: string,
    wide?: number,
  ) => {
    const v = sign(x, z, yaw, name, line, tone, wide)
    v.pic.at[1] += high(x, z)
    pictures.push(v.pic)
    set(v.bits, x, z)
  }
  post(
    -344,
    248.6,
    -1.9 + PI / 2 + 1.2,
    "Picnic Point",
    "Lakeshore Nature Preserve",
    "#7a3a34",
  )
  post(
    -296,
    228.6,
    PI / 2 + 1.6,
    "Burial mound",
    "Built long ago. Please stay off",
    "#3a4a34",
    2.2,
  )
  post(
    -268,
    212,
    -2.2,
    "The Narrows",
    "Canoes were carried over here",
    "#2f5a6a",
    2.2,
  )
  // The old beach house, shut up, and the sand in front of it.
  const hut: Bit[] = []
  for (const k of [-1, 1]) {
    hut.push(
      [k * 3.9, 0, 0, 0.5, 2.8, 5, 0xa89a8c],
      [0, 0, k * 2.4, 8.2, 2.8, 0.5, 0xb0a294],
      [0, 2.7, k * 1.5, 9.4, 0.3, 3.3, 0x5a4a44],
      [0, 3.0, k * 0.9, 9.2, 0.3, 2.1, 0x64524a],
    )
    for (let i = 0; i < 9; i++)
      hut.push([
        any(-3.6, 3.6),
        any(0.1, 2.1),
        k * 2.66,
        any(0.6, 1.3),
        any(0.3, 0.6),
        0.06,
        shade(0xa89a8c, any(0.78, 1.14)),
      ])
  }
  hut.push(
    [0, 3.28, 0, 9, 0.24, 1.2, 0x6c5a50],
    [-1.8, 0, -2.68, 1.3, 2.2, 0.1, 0x5a3a2c],
    [1.8, 0, -2.68, 1.3, 2.2, 0.1, 0x5a3a2c],
  )
  set(
    hut.map((b): Bit => {
      const c = [...b] as Bit
      c[0] += HUT[0]
      c[2] += HUT[1]
      return c
    }),
    ...HUT,
  )
  for (let x = -346; x < -250; x += 3)
    for (let z = 176; z < 214; z += 3) {
      const h = high(x, z)
      if (h < 1.2 || h > 2.25 || onTrail(x, z, 0.4)) continue
      if (hypot(x - HUT[0], z - HUT[1]) < 5) continue
      bits.push([
        x + any(-0.6, 0.6),
        h - 0.42,
        z + any(-0.6, 0.6),
        any(3.4, 4.6),
        0.5,
        any(3.4, 4.6),
        shade(sand, any(0.93, 1.05)),
        0,
        any(0, 3),
      ])
    }
  // Benches, turned to the water.
  for (const [x, z, a] of [
    [-226, 178, 2.6],
    [-182, 161, -0.4],
    [-96, 96, -0.7],
    [-30, 28, -2.2],
    [4, 44, 0.9],
    [28, -44, 1.2],
    [-276, 208, 2.9],
  ])
    if (dry(x, z, 1)) set(bench(x, z, a), x, z)
  // The floor of the woods. Nothing on the paths.
  const free = (x: number, z: number, r = 0.6) =>
    x > WEST &&
    dry(x, z, 1.5) &&
    !onTrail(x, z, r) &&
    !trunk(x, z) &&
    rings.every(([a, b]) => hypot(a - x, b - z) > 6) &&
    hypot(MOUND[0] - x, MOUND[1] - z) > 9 &&
    hypot(HUT[0] - x, HUT[1] - z) > 6
  const scatter = (
    n: number,
    r: number,
    put: (x: number, z: number) => void,
  ) => {
    for (let i = 0; i < n; i++) {
      // Thickest near the paths, where it is seen.
      const p = rand() < 0.62 ? TRAIL : SIDE,
        [a, b] = p[Math.floor(rand() * p.length)],
        x = a + any(-r, r),
        z = b + any(-r, r)
      if (free(x, z)) put(x, z)
    }
  }
  // Ferns.
  scatter(620, 13, (x, z) => {
    const k = any(0.7, 1.3),
      ink = [0x3f8a3a, 0x57a044, 0x4a9450][Math.floor(rand() * 3)],
      y = high(x, z)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + k
      bits.push([
        x + sin(a) * 0.36 * k,
        y + 0.12 * k,
        z + cos(a) * 0.36 * k,
        0.2 * k,
        (0.32 + (i % 2) * 0.1) * k,
        0.8 * k,
        shade(ink, 0.84 + (i % 3) * 0.14),
        0,
        a,
      ])
    }
  })
  // Young growth, higher than a knee.
  scatter(170, 17, (x, z) => {
    if (inView(x, z)) return
    set(
      bush(
        x,
        z,
        any(0.45, 0.85),
        [0x3f7f3a, 0x4f9040, 0x5a8a3a][Math.floor(rand() * 3)],
      ),
      x,
      z,
      -0.1,
    )
  })
  // Leaves from last fall.
  scatter(520, 11, (x, z) =>
    bits.push([
      x,
      high(x, z),
      z,
      any(0.3, 0.8),
      0.035,
      any(0.3, 0.7),
      [0x9a6a3a, 0x7a5436, 0xb0803e, 0x6a6a34][Math.floor(rand() * 4)],
      0,
      any(0, 3),
    ]),
  )
  // Woodland flowers, a few of a kind together.
  scatter(120, 9, (x, z) => {
    const ink = [0xffffff, 0xd8b0ff, 0xffe07a, 0x9ab8ff][Math.floor(rand() * 4)]
    for (let i = 0; i < 6; i++) {
      const u = x + any(-0.7, 0.7),
        v = z + any(-0.7, 0.7),
        t = any(0.2, 0.42),
        y = high(u, v)
      bits.push(
        [u, y, v, 0.05, t, 0.05, 0x4a8a3e],
        [u, y + t, v, 0.17, 0.1, 0.17, ink, 0.12],
      )
    }
  })
  // What the wind brought down.
  scatter(34, 14, (x, z) => {
    const a = any(0, PI),
      l = any(3.5, 8),
      r = any(0.35, 0.65),
      y = high(x, z)
    bits.push(
      [x, y - 0.08, z, r, r, l, bark, 0, a],
      [x, y + r - 0.12, z, r * 0.8, 0.08, l * 0.7, 0x5a8a44, 0, a],
      [
        x + sin(a) * l * 0.5,
        y,
        z + cos(a) * l * 0.5,
        r * 0.7,
        r * 0.8,
        0.1,
        0xc09a6a,
        0,
        a,
      ],
    )
  })
  // Rocks along the shore, reeds in the shallows by the Narrows.
  for (let i = 0; i < 900; i++) {
    const x = any(WEST, 78),
      z = any(-100, 270),
      h = high(x, z)
    if (h < 0 || h > 1.75 || onTrail(x, z, 1)) continue
    if (x < -250 && z < 215) continue
    const k = any(0.4, 1.5)
    bits.push([
      x,
      h - 0.35 * k - 0.2,
      z,
      k * 1.3,
      k * 0.9,
      k,
      shade(stone, any(0.62, 1.05)),
      0,
      any(0, 3),
    ])
  }
  for (let i = 0; i < 260; i++) {
    const x = any(-256, -190),
      z = any(180, 226),
      h = high(x, z)
    if (h > 1.4 || !dry(x - 7, z - 9, 1)) continue
    const t = any(1.4, 2.4)
    bits.push([x, -0.6, z, 0.09, t + 0.6, 0.09, 0x7a9a4a])
    if (i % 3 === 0) bits.push([x, t - 0.4, z, 0.16, 0.42, 0.16, 0x6a4030])
  }
  // The one that has been leaning out over the water for years.
  let lx = -44,
    lz = 98
  while (high(lx + 1, lz + 1.6) > 1.2 && lz < 140) {
    lx += 0.5
    lz += 0.8
  }
  const ly = high(lx, lz),
    la = atan2(0.5, 0.8)
  for (let i = 0; i < 9; i++) {
    const d = i * 1.05,
      w = 0.85 - i * 0.055
    bits.push([
      lx + sin(la) * d,
      ly - 0.2 + d * 0.3 + (i > 5 ? (i - 5) ** 2 * 0.16 : 0),
      lz + cos(la) * d,
      w,
      w,
      1.3,
      shade(bark, 0.9 + (i % 3) * 0.1),
      0,
      la,
    ])
  }
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4,
      r = any(0.4, 3.4)
    bits.push([
      lx + sin(la) * 9 + sin(a) * r,
      ly + any(3.6, 7.4),
      lz + cos(la) * 9 + cos(a) * r,
      any(0.7, 1.4),
      any(0.5, 1),
      any(0.7, 1.3),
      shade([0x4a8a3e, 0x5a9a44, 0x3f7a3a][i % 3], any(0.8, 1.2)),
      0,
      a,
    ])
  }
  const [fx, fz] = FIRE,
    seat = (a: number): P2 => [fx + sin(a) * 3.6, fz + cos(a) * 3.6]
  const look = atan2(TRAIL[4][0] - TRAIL[0][0], TRAIL[4][1] - TRAIL[0][1])
  return {
    ...pointDoor,
    out: PI / 2,
    start: [TRAIL[8][0], TRAIL[8][1], look],
    bits: squared(bits),
    pictures,
    lid: 60,
    spots: [
      { at: TRAIL[3], r: 4, label: "Walk back to the path", act: "out" },
      {
        at: FIRE,
        r: 5.4,
        label: "Sit by the fire",
        act: "say:That’s the Capitol, through the gap in the trees and across the water. The lights come on one window at a time.",
      },
      {
        at: [-296, 230.6],
        r: 3,
        label: "Read about the mound",
        act: "say:People were burying their dead on this point long before there was a Madison. This is one of six mounds still here. It’s a grave, so nobody walks on it.",
      },
      {
        at: [HUT[0], HUT[1] - 5],
        r: 4,
        label: "Look at the beach house",
        act: "say:Everybody used to swim here. The beach house is shut and there’s no swimming now, but nobody minds if you sit on the sand.",
      },
      {
        at: [lx - 1.4, lz - 2.2],
        r: 3.4,
        label: "Look at the leaning tree",
        act: "say:It has been about to fall in for as long as anybody can remember. Every dog that comes by has to check on it.",
      },
      {
        at: [-240, 189],
        r: 3.4,
        label: "Stop at the Narrows",
        act: "say:Lake on both sides, close enough to throw a stone in each. Canoes were carried across here to save going all the way round the tip.",
      },
    ],
    words:
      "The best view of town there is, and you have to walk to it. Keep going until you run out of land.",
    folk: [
      {
        at: seat(1.2),
        face: 1.2 + PI,
        seed: 88,
        name: "Somebody with a guitar",
        say: [
          "I know four chords. It’s enough.",
          "If you stay until dark there are bats. They’re very good neighbors.",
        ],
      },
      { at: seat(2.4), face: 2.4 + PI, seed: 19 },
      { at: seat(-1.5), face: -1.5 + PI, seed: 34 },
      {
        at: [-300, 199],
        face: 2.9,
        seed: 57,
        name: "Somebody with a sandwich",
        say: [
          "The gulls know my name. I wish they didn’t.",
          "Everyone walks straight past the beach. Good.",
        ],
      },
      {
        at: [-84, 80],
        face: 0.8,
        seed: 63,
        name: "Somebody with binoculars",
        say: [
          "Shh. Warbler. No. Leaf.",
          "Go slowly along the south side. That’s where they all are.",
        ],
      },
      { at: [-58, 87.5], face: 2.8, seed: 41 },
      { at: [-62, 87.4], face: -2.8, seed: 72 },
    ],
    fires: rings.map(([x, z]) => [x, high(x, z) + 0.3, z]),
    place: [POINT[0], 0, POINT[1]],
    open: {
      sea: 0.05,
      most: 16,
      odds: (b) =>
        b.set === "zoo"
          ? 0
          : /[os]/.test(b.at)
            ? 2
            : b.set === "legends"
              ? 1.6
              : 1.2,
      kind(x, z) {
        const h = high(x, z)
        if (h < 0.4) return "oa"
        if (!dry(x, z, 7)) return "slg"
        return "lwga"
      },
    },
    floor(x, z) {
      if (x < WEST || !dry(x, z, 1.6) || trunk(x, z)) return null
      if (hypot(x - MOUND[0], z - MOUND[1]) < 8.2) return null
      if (Math.abs(x - HUT[0]) < 4.6 && Math.abs(z - HUT[1]) < 3.1) return null
      for (const [a, b] of rings) if (hypot(a - x, b - z) < 1.7) return null
      return high(x, z) + (onTrail(x, z) ? 0.17 : 0)
    },
    inside: () => true,
  }
}
