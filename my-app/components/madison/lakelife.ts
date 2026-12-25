import type { Bit, Prop } from "./engine"

// Everything in the lake that isn't a fish on a line: what it looks like, where
// it lives and how it gets about. All of it really is in Madison's lakes, except
// for one, which people have been arguing about since the 1890s.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp } = Math
export type Life = {
  id: string
  name: string
  said: string
  // How deep the water is where it lives, and how common it is.
  deep: [number, number]
  often: number
  // Walks on the bottom, hangs in the water, swims about, or just sits there.
  way: "walk" | "drift" | "swim" | "sit"
  size: number
  pace: number
  worth: number
  bits: Bit[]
}
const legs = (n: number, w: number, z0: number, step: number, ink: number) =>
  Array.from({ length: n }, (_, i): Bit[] =>
    [-1, 1].map((q): Bit => [
      q * w,
      0,
      z0 + i * step,
      w * 0.9,
      0.06,
      0.06,
      ink,
      0,
      q * 0.3,
    ]),
  ).flat()
const shell = (top: number, side: number, skin: number, stripe: number) =>
  [
    [0, 0.08, 0, 0.62, 0.12, 0.78, side],
    [0, 0.18, 0, 0.5, 0.14, 0.62, top],
    [0, 0.31, 0, 0.3, 0.06, 0.4, top],
    [0, 0.12, 0.5, 0.18, 0.16, 0.26, skin],
    [0.1, 0.2, 0.56, 0.03, 0.05, 0.05, 0x1a1433],
    [-0.1, 0.2, 0.56, 0.03, 0.05, 0.05, 0x1a1433],
    [0, 0.29, 0.5, 0.05, 0.02, 0.22, stripe, 0.4],
    ...[-1, 1].flatMap((q): Bit[] => [
      [q * 0.42, 0.06, 0.28, 0.32, 0.07, 0.18, skin, 0, q * -0.5],
      [q * 0.38, 0.06, -0.3, 0.26, 0.07, 0.16, skin, 0, q * 0.6],
    ]),
    [0, 0.1, -0.46, 0.06, 0.06, 0.2, skin],
  ] as Bit[]
export const life: Life[] = [
  {
    id: "crayfish",
    name: "Crayfish",
    said: "Both claws up, all four inches of it.",
    deep: [1.5, 9],
    often: 8,
    way: "walk",
    size: 1.1,
    pace: 0.5,
    worth: 12,
    bits: [
      [0, 0.08, 0.1, 0.22, 0.16, 0.42, 0xa8462c],
      [0, 0.07, -0.24, 0.18, 0.12, 0.3, 0x8f3a24],
      [0, 0.05, -0.46, 0.34, 0.05, 0.16, 0xa8462c],
      ...[-1, 1].flatMap((q): Bit[] => [
        [q * 0.2, 0.1, 0.42, 0.08, 0.08, 0.3, 0xb8543a, 0, q * -0.3],
        [q * 0.26, 0.08, 0.64, 0.14, 0.12, 0.22, 0xd86a44],
        [q * 0.07, 0.24, 0.3, 0.04, 0.07, 0.04, 0x1a1433],
        [q * 0.05, 0.18, 0.56, 0.02, 0.02, 0.5, 0xd86a44, 0, q * 0.35],
      ]),
      ...legs(3, 0.2, -0.08, 0.14, 0x8f3a24),
    ],
  },
  {
    id: "painted",
    name: "Painted turtle",
    said: "Red and yellow round the edges, like somebody took their time.",
    deep: [1.5, 7],
    often: 4,
    way: "swim",
    size: 1.1,
    pace: 1.4,
    worth: 25,
    bits: shell(0x3a4a34, 0xc5403a, 0x4a5a3a, 0xffd04a),
  },
  {
    id: "snapper",
    name: "Snapping turtle",
    said: "Older than most of the dorms. Give it the whole lake.",
    deep: [3, 12],
    often: 1.6,
    way: "walk",
    size: 2.4,
    pace: 0.35,
    worth: 45,
    bits: [
      ...shell(0x4a4430, 0x5a5238, 0x6a6048, 0x6a6048),
      [0, 0.34, -0.1, 0.1, 0.1, 0.16, 0x5a5238],
      [0, 0.34, 0.12, 0.1, 0.1, 0.16, 0x5a5238],
      [0, 0.1, -0.66, 0.1, 0.1, 0.36, 0x6a6048],
    ],
  },
  {
    id: "mudpuppy",
    name: "Mudpuppy",
    said: "A salamander that never bothered to come out. The feathers are its gills.",
    deep: [3, 14],
    often: 2.2,
    way: "walk",
    size: 1.3,
    pace: 0.4,
    worth: 35,
    bits: [
      [0, 0.04, 0, 0.2, 0.14, 0.7, 0x7a5a48],
      [0, 0.04, 0.44, 0.28, 0.13, 0.24, 0x8a6852],
      [0, 0.06, -0.52, 0.08, 0.2, 0.4, 0x6a4c3c],
      ...[-1, 1].flatMap((q): Bit[] => [
        [q * 0.2, 0.1, 0.3, 0.16, 0.12, 0.05, 0xe0485a, 0.5, q * 0.5],
        [q * 0.2, 0.1, 0.22, 0.14, 0.1, 0.05, 0xe0485a, 0.5, q * 0.7],
        [q * 0.16, 0, 0.18, 0.18, 0.05, 0.06, 0x6a4c3c],
        [q * 0.16, 0, -0.22, 0.18, 0.05, 0.06, 0x6a4c3c],
        [q * 0.08, 0.14, 0.52, 0.04, 0.04, 0.04, 0x1a1433],
      ]),
    ],
  },
  {
    id: "jelly",
    name: "Freshwater jellyfish",
    said: "The size of a quarter, and really here. They turn up in warm summers.",
    deep: [4, 40],
    often: 3,
    way: "drift",
    size: 0.8,
    pace: 0.3,
    worth: 40,
    bits: [
      [0, 0.1, 0, 0.5, 0.16, 0.5, 0xd8f4ff, 0.8],
      [0, 0.24, 0, 0.32, 0.1, 0.32, 0xf0fbff, 0.9],
      [0, 0.02, 0, 0.1, 0.1, 0.1, 0xffffff, 1],
      ...[-1, 1].flatMap((a): Bit[] =>
        [-1, 1].map((b): Bit => [
          a * 0.2,
          -0.24,
          b * 0.2,
          0.03,
          0.34,
          0.03,
          0xbfe8ff,
          0.7,
        ]),
      ),
    ],
  },
  {
    id: "mussels",
    name: "Zebra mussels",
    said: "Arrived in 2015 and now they’re on everything that holds still.",
    deep: [2, 12],
    often: 5,
    way: "sit",
    size: 1.2,
    pace: 0,
    worth: 8,
    bits: [
      [0, -0.1, 0, 1, 0.5, 0.8, 0x5a6278],
      ...Array.from({ length: 12 }, (_, i): Bit => [
        sin(i * 2.4) * 0.42,
        0.32 + ((i * 7) % 3) * 0.05,
        cos(i * 2.4) * 0.32,
        0.16,
        0.12,
        0.22,
        i % 2 ? 0x3a3034 : 0xd8c8a0,
        0,
        i,
      ]),
    ],
  },
  {
    id: "sponge",
    name: "Freshwater sponge",
    said: "It looks like a plant and it’s an animal. Bright green from what lives inside.",
    deep: [2, 9],
    often: 2,
    way: "sit",
    size: 1.2,
    pace: 0,
    worth: 25,
    bits: [
      [0, 0, 0, 0.8, 0.16, 0.7, 0x5ac84a, 0.25],
      [-0.2, 0.1, 0.1, 0.16, 0.5, 0.16, 0x6ad85a, 0.3],
      [0.18, 0.1, -0.1, 0.16, 0.36, 0.16, 0x5ac84a, 0.3],
      [0.05, 0.1, 0.24, 0.14, 0.28, 0.14, 0x7ae86a, 0.3],
    ],
  },
  {
    id: "loon",
    name: "Common loon",
    said: "Down here on one breath, the same as you. It’s better at it.",
    deep: [4, 40],
    often: 0.7,
    way: "swim",
    size: 1.5,
    pace: 4.2,
    worth: 70,
    bits: [
      [0, 0, 0, 0.34, 0.26, 0.8, 0x1f1f2a],
      [0, -0.06, 0.02, 0.3, 0.12, 0.76, 0xfff6ec, 0.2],
      [0, 0.16, 0, 0.3, 0.05, 0.6, 0xe8e8f0, 0.2],
      [0, 0.08, 0.56, 0.14, 0.14, 0.34, 0x1f1f2a],
      [0, 0.1, 0.8, 0.16, 0.16, 0.18, 0x1f1f2a],
      [0, 0.12, 0.98, 0.05, 0.05, 0.22, 0x3a3a44],
      [0, 0.06, 0.46, 0.18, 0.05, 0.08, 0xfff6ec, 0.4],
      [0.08, 0.15, 0.84, 0.03, 0.04, 0.04, 0xff3a3a, 0.9],
      [-0.08, 0.15, 0.84, 0.03, 0.04, 0.04, 0xff3a3a, 0.9],
      [0.2, -0.06, -0.46, 0.14, 0.05, 0.22, 0x2a2a34, 0, 0.4],
      [-0.2, -0.06, -0.46, 0.14, 0.05, 0.22, 0x2a2a34, 0, -0.4],
    ],
  },
  {
    id: "muskrat",
    name: "Muskrat",
    said: "Fifteen minutes on one breath. It’s just commuting.",
    deep: [1.5, 5],
    often: 1.2,
    way: "swim",
    size: 1.2,
    pace: 2.2,
    worth: 45,
    bits: [
      [0, 0, 0, 0.3, 0.26, 0.6, 0x6a4632],
      [0, 0.04, 0.38, 0.24, 0.2, 0.24, 0x7a5238],
      [0, 0.02, 0.52, 0.1, 0.1, 0.08, 0x2a2440],
      [0, 0.02, -0.55, 0.05, 0.14, 0.6, 0x3a2a28],
      [0.1, 0.18, 0.44, 0.03, 0.04, 0.04, 0x1a1433],
      [-0.1, 0.18, 0.44, 0.03, 0.04, 0.04, 0x1a1433],
    ],
  },
  {
    id: "gar",
    name: "Longnose gar",
    said: "Hasn’t changed in a hundred million years. Didn’t need to.",
    deep: [2, 10],
    often: 1.4,
    way: "swim",
    size: 2.2,
    pace: 1.1,
    worth: 45,
    bits: [
      [0, 0, 0, 0.12, 0.16, 1.2, 0x8a9a6a],
      [0, -0.04, 0, 0.13, 0.08, 1.16, 0xe8e8d0],
      [0, 0.02, 0.86, 0.05, 0.06, 0.6, 0x9aa87a],
      [0, 0, -0.72, 0.04, 0.3, 0.26, 0x7a8a5a],
      [0, 0.16, -0.46, 0.03, 0.14, 0.2, 0x7a8a5a],
      [0.07, 0.08, 0.54, 0.03, 0.05, 0.05, 0x1a1433],
      [-0.07, 0.08, 0.54, 0.03, 0.05, 0.05, 0x1a1433],
    ],
  },
  {
    id: "bowfin",
    name: "Bowfin",
    said: "Breathes air when it has to. Bites when it wants to.",
    deep: [1.5, 8],
    often: 1.6,
    way: "swim",
    size: 1.7,
    pace: 1,
    worth: 40,
    bits: [
      [0, 0, 0, 0.18, 0.28, 0.9, 0x5a6a3a],
      [0, -0.05, 0.04, 0.19, 0.12, 0.84, 0xc8c890],
      [0, 0.26, -0.1, 0.04, 0.12, 0.8, 0x6a7a44],
      [0, 0, -0.56, 0.05, 0.3, 0.24, 0x4a5a30],
      [0.03, 0.16, -0.5, 0.06, 0.08, 0.08, 0xffa03a, 0.7],
      [0.1, 0.12, 0.38, 0.03, 0.05, 0.05, 0x1a1433],
      [-0.1, 0.12, 0.38, 0.03, 0.05, 0.05, 0x1a1433],
    ],
  },
  {
    id: "eel",
    name: "Burbot",
    said: "A cod that lives in lakes. Nobody told it.",
    deep: [12, 60],
    often: 2.4,
    way: "swim",
    size: 1.8,
    pace: 0.8,
    worth: 40,
    bits: [
      [0, 0, 0.14, 0.24, 0.24, 0.6, 0x7a6a44],
      [0, 0, -0.44, 0.14, 0.2, 0.7, 0x6a5a38],
      [0, -0.04, 0.1, 0.25, 0.1, 0.56, 0xd8c890],
      [0, -0.16, 0.42, 0.03, 0.14, 0.03, 0xe8d8a0],
      [0, 0, -0.84, 0.05, 0.16, 0.16, 0x5a4a2c],
      [0.13, 0.12, 0.38, 0.03, 0.05, 0.05, 0x1a1433],
      [-0.13, 0.12, 0.38, 0.03, 0.05, 0.05, 0x1a1433],
    ],
  },
  {
    id: "bozho",
    name: "Bozho",
    said: "In 1917 it tickled a sunbather’s foot off Picnic Point. That’s the story, and there it goes.",
    deep: [14, 60],
    often: 0.18,
    way: "swim",
    size: 5,
    pace: 3,
    worth: 500,
    bits: [
      ...Array.from({ length: 7 }, (_, i): Bit => [
        sin(i * 1.1) * 0.12,
        abs(sin(i * 1.3)) * 0.22,
        0.4 - i * 0.3,
        0.3 - i * 0.03,
        0.3 - i * 0.03,
        0.34,
        i % 2 ? 0x3f8a6a : 0x4a9a78,
        0.15,
      ]),
      [0, 0.24, 0.66, 0.2, 0.44, 0.24, 0x4a9a78, 0.15],
      [0, 0.6, 0.82, 0.26, 0.2, 0.42, 0x5aaa86, 0.2],
      [0.11, 0.72, 0.9, 0.06, 0.07, 0.07, 0xffe88a, 1],
      [-0.11, 0.72, 0.9, 0.06, 0.07, 0.07, 0xffe88a, 1],
      [0, 0.8, 0.7, 0.05, 0.16, 0.2, 0xc5203a, 0.4],
    ],
  },
]
export const lifeOf = (id: string) => life.find((l) => l.id === id)!
// Something alive, somewhere on the bottom.
export type Animal = {
  l: Life
  prop: Prop
  home: [number, number]
  x: number
  y: number
  z: number
  yaw: number
  off: number
  size: number
  // How long somebody has been looking at it, and whether that was enough.
  seen: number
  met: boolean
  shy: number
}
export const animal = (
  l: Life,
  prop: Prop,
  x: number,
  z: number,
  off: number,
): Animal => ({
  l,
  prop,
  home: [x, z],
  x,
  y: 0,
  z,
  yaw: off,
  off,
  size: l.size * (0.9 + (off % 1) * 0.25),
  seen: 0,
  met: false,
  shy: 0,
})
// Which of them would be at home in water this deep, by a number from 0 to 1.
export function pickLife(deep: number, k: number): Life | null {
  const can = life.filter((l) => deep >= l.deep[0] && deep <= l.deep[1])
  let n = k * can.reduce((s, l) => s + l.often, 0)
  return can.find((l) => (n -= l.often) < 0) ?? null
}
export function live(
  a: Animal,
  now: number,
  dt: number,
  you: [number, number, number],
  bed: (x: number, z: number) => number,
  top: number,
  first: boolean,
) {
  const { l } = a,
    [hx, hz] = a.home,
    near = hypot(a.x - you[0], a.y - you[1], a.z - you[2])
  if (l.way === "sit") {
    a.y = bed(a.x, a.z)
    return near
  }
  a.shy += ((near < 3 && l.way === "swim" ? 1 : 0) - a.shy) * (1 - exp(-3 * dt))
  const r =
      l.way === "drift"
        ? 1.6
        : l.way === "walk"
          ? 3
          : 7 + a.size * 1.4 + a.shy * 4,
    w = (l.pace / r) * now + a.off * 6.28,
    tx = hx + sin(w) * r,
    tz = hz + cos(w * 0.83 + a.off) * r,
    px = a.x,
    pz = a.z,
    q = first ? 1 : 1 - exp(-3 * dt)
  a.x += (tx - a.x) * q
  a.z += (tz - a.z) * q
  const low = bed(a.x, a.z),
    want =
      l.way === "walk"
        ? low
        : l.way === "drift"
          ? min(top - 1, low + 3 + sin(now * 0.5 + a.off * 9) * 1.4)
          : min(
              top - 0.9,
              low + 1.2 + a.size * 0.6 + sin(now * 0.3 + a.off * 7) * 0.9,
            )
  a.y += (want - a.y) * q
  if (hypot(a.x - px, a.z - pz) > 0.0004 && l.way !== "drift") {
    const way = atan2(a.x - px, a.z - pz) - a.yaw
    a.yaw +=
      (((((way + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI) *
      (1 - exp(-5 * dt))
  }
  return near
}
export const place = (a: Animal, now: number, at: (x: number) => number) =>
  a.prop.at(
    at(a.x),
    a.y,
    a.z,
    a.yaw + (a.l.way === "swim" ? sin(now * 5 + a.off * 9) * 0.1 : 0),
    0,
    a.l.way === "drift" ? sin(now + a.off * 9) * 0.2 : 0,
    a.size * (a.l.way === "drift" ? 1 + sin(now * 3 + a.off * 5) * 0.08 : 1),
  )
// Looking at something long enough to be sure what it is. Says how far along the
// one nearest is, and calls out when it has been seen properly.
export function study(
  all: Animal[],
  dt: number,
  you: [number, number, number],
  look: [number, number],
  done: (a: Animal) => void,
) {
  let best: Animal | null = null,
    far = 99
  for (const a of all) {
    if (a.met) continue
    const dx = a.x - you[0],
      dz = a.z - you[2],
      d = hypot(dx, a.y - you[1], dz),
      reach = 5 + a.size * 1.3
    if (d > reach || (d > 2 && (dx * look[0] + dz * look[1]) / d < 0.45)) {
      a.seen = max(0, a.seen - dt * 0.7)
      continue
    }
    if (d < far) {
      far = d
      best = a
    }
  }
  if (!best) return null
  best.seen += dt / (best.l.id === "bozho" ? 1.1 : 0.9)
  if (best.seen >= 1) {
    best.met = true
    done(best)
    return null
  }
  return best
}
