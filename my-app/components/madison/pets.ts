import type { Bit, Engine, Figure, Limb, Pose } from "./engine"
import { ease, turned } from "./figures"
import type { SoundName } from "./sound"
import type { Ground } from "./walk"

// Somebody to walk with. They follow the very steps that were taken, so they
// never cut through a wall, and sit down whenever you stop.
const ink = 0x1a1433,
  white = 0xfff6ec,
  pink = 0xff9ab0
const { sin, cos, hypot, atan2, min, max, abs, PI } = Math
const pair = (make: (s: number) => Bit[]) => [-1, 1].flatMap(make)
const eyes = (x: number, y: number, z: number, s = 0.09): Bit[] =>
  pair((k) => [
    [k * x, y, z, s, s * 1.2, 0.03, ink],
    [
      k * x + s * 0.2,
      y + s * 0.7,
      z + 0.02,
      s * 0.4,
      s * 0.4,
      0.01,
      white,
      0.6,
    ],
  ])
const leg = (
  x: number,
  z: number,
  top: number,
  w: number,
  coat: number,
  paw: number,
): Limb => ({
  at: [x, top, z],
  bits: [
    [x, 0.08, z, w, top - 0.04, w, coat],
    [x, 0, z + 0.03, w * 1.1, 0.12, w * 1.3, paw],
  ],
})
// Four legs: body, head, front right, front left, back right, back left.
const beast = (
  top: number,
  wide: number,
  front: number,
  back: number,
  thick: number,
  coat: number,
  paw: number,
  neck: [number, number, number],
  body: Bit[],
  head: Bit[],
): Limb[] => [
  { at: [0, top, back], bits: body },
  { at: neck, bits: head },
  leg(-wide, front, top, thick, coat, paw),
  leg(wide, front, top, thick, coat, paw),
  leg(-wide, back, top, thick, coat, paw),
  leg(wide, back, top, thick, coat, paw),
]
const bird = (
  body: Bit[],
  head: Bit[],
  neck: [number, number, number],
  wing: number,
  foot: number,
  w: number,
  y: number,
): Limb[] => [
  { at: [0, y, 0], bits: body },
  { at: neck, bits: head },
  ...[-1, 1].map((s): Limb => ({
    at: [s * w, y + 0.34, 0],
    bits: [
      [s * (w + 0.03), y + 0.06, -0.06, 0.08, 0.3, 0.5, wing],
      [s * (w + 0.03), y + 0.1, -0.34, 0.07, 0.16, 0.16, wing],
    ],
  })),
  ...[-1, 1].map((s): Limb => ({
    at: [s * 0.13, y, 0],
    bits: [
      [s * 0.13, 0.03, 0, 0.07, y, 0.07, foot],
      [s * 0.13, 0, 0.07, 0.19, 0.06, 0.24, foot],
    ],
  })),
]
export type Pet = {
  id: string
  name: string
  price: number
  line: string
  // What petting them sounds like, and what they have to say.
  sound: SoundName
  says: string[]
  size: number
  // A bird waddles, everybody else trots.
  waddle?: boolean
  limbs: Limb[]
}
const curl = 0x5a3424,
  curl2 = 0x6e4430
export const pets: Pet[] = [
  {
    id: "dog",
    name: "Water spaniel",
    price: 320,
    line: "An American water spaniel, which is the state dog. Really.",
    sound: "badger",
    says: ["Woof.", "(Leans on your leg.)", "(Has smelled a brat.)"],
    size: 0.92,
    limbs: beast(
      0.5,
      0.2,
      0.36,
      -0.4,
      0.18,
      curl,
      0x4a2a1e,
      [0, 1.04, 0.5],
      [
        [0, 0.46, -0.02, 0.56, 0.52, 1.08, curl],
        [0, 0.9, -0.1, 0.44, 0.12, 0.8, curl2],
        [0, 0.6, 0.5, 0.42, 0.4, 0.14, curl2],
        ...pair((s): Bit[] => [
          [s * 0.29, 0.6, 0.2, 0.05, 0.2, 0.24, curl2],
          [s * 0.29, 0.56, -0.24, 0.05, 0.24, 0.26, curl2],
        ]),
        [0, 0.86, -0.62, 0.12, 0.2, 0.2, curl],
        [0, 1, -0.76, 0.1, 0.3, 0.12, curl2],
        [0, 0.86, 0.42, 0.46, 0.1, 0.36, 0xc5203a, 0.1],
        [0, 0.78, 0.62, 0.1, 0.1, 0.03, 0xffc53a, 0.5],
      ],
      [
        [0, 0.96, 0.56, 0.46, 0.44, 0.42, curl],
        [0, 1.36, 0.52, 0.38, 0.1, 0.32, curl2],
        [0, 0.98, 0.84, 0.28, 0.22, 0.24, curl2],
        [0, 1.12, 0.97, 0.14, 0.1, 0.06, ink],
        [0.03, 0.9, 0.92, 0.12, 0.1, 0.05, pink],
        ...eyes(0.13, 1.18, 0.78),
        ...pair((s): Bit[] => [
          [s * 0.28, 0.82, 0.52, 0.12, 0.5, 0.24, 0x4a2a1e],
        ]),
      ],
    ),
  },
  {
    id: "cat",
    name: "Orange cat",
    price: 300,
    line: "Follows you on purpose, and will deny it.",
    sound: "bubbles",
    says: ["Mrrp.", "(Slow blink.)", "(Allows it.)"],
    size: 0.8,
    limbs: beast(
      0.46,
      0.16,
      0.3,
      -0.32,
      0.14,
      0xe8904a,
      white,
      [0, 0.96, 0.4],
      [
        [0, 0.44, 0, 0.44, 0.42, 0.9, 0xe8904a],
        ...[-0.3, -0.06, 0.18].map((z): Bit => [
          0,
          0.6,
          z,
          0.46,
          0.27,
          0.09,
          0xc8702e,
        ]),
        [0, 0.48, 0.42, 0.3, 0.32, 0.12, white],
        [0, 0.74, -0.5, 0.11, 0.3, 0.11, 0xe8904a],
        [0, 1, -0.54, 0.11, 0.34, 0.11, 0xc8702e],
        [0, 1.3, -0.48, 0.11, 0.12, 0.16, 0xe8904a],
      ],
      [
        [0, 0.88, 0.46, 0.5, 0.42, 0.4, 0xe8904a],
        [0, 0.9, 0.67, 0.26, 0.17, 0.06, white],
        [0, 1.02, 0.7, 0.08, 0.06, 0.03, pink],
        [0, 1.2, 0.665, 0.08, 0.08, 0.02, 0xc8702e],
        ...pair((s): Bit[] => [
          [s * 0.14, 1.08, 0.665, 0.12, 0.13, 0.02, 0x9ae06a, 0.4],
          [s * 0.14, 1.08, 0.68, 0.05, 0.13, 0.02, ink],
          [s * 0.17, 1.28, 0.46, 0.15, 0.18, 0.1, 0xe8904a],
          [s * 0.17, 1.3, 0.515, 0.07, 0.1, 0.01, pink],
          [s * 0.32, 0.98, 0.66, 0.2, 0.02, 0.02, white],
        ]),
      ],
    ),
  },
  {
    id: "duck",
    name: "Terrace duck",
    price: 220,
    line: "Knows where the popcorn falls.",
    sound: "goose",
    says: ["Quack.", "(Checks your pockets.)", "Quack, but nicer."],
    size: 0.86,
    waddle: true,
    limbs: bird(
      [
        [0, 0.3, 0, 0.54, 0.44, 0.86, 0xb8aebc],
        [0, 0.32, 0.36, 0.48, 0.36, 0.2, 0x7a4a34],
        [0, 0.52, -0.5, 0.34, 0.2, 0.26, ink],
        [0, 0.7, -0.56, 0.1, 0.1, 0.1, ink],
      ],
      [
        [0, 0.66, 0.4, 0.2, 0.16, 0.2, white],
        [0, 0.78, 0.42, 0.38, 0.38, 0.38, 0x1f7a52],
        [0, 1.12, 0.4, 0.28, 0.07, 0.28, 0x2f9a68],
        [0, 0.82, 0.68, 0.26, 0.09, 0.24, 0xffb83a],
        ...eyes(0.14, 0.98, 0.615, 0.07),
      ],
      [0, 0.76, 0.4],
      0x8c8296,
      0xff8a3a,
      0.29,
      0.28,
    ),
  },
  {
    id: "cub",
    name: "Badger cub",
    price: 480,
    line: "Not Bucky’s. We asked.",
    sound: "badger",
    says: ["(Tiny growl.)", "(Digs. There is no hole.)", "(Struts.)"],
    size: 0.9,
    limbs: beast(
      0.34,
      0.22,
      0.32,
      -0.34,
      0.2,
      ink,
      0x3a2f45,
      [0, 0.66, 0.44],
      [
        [0, 0.28, -0.02, 0.62, 0.44, 1, 0x8f88a0],
        [0, 0.7, -0.06, 0.46, 0.07, 0.86, 0xa49db2],
        [0, 0.24, -0.02, 0.58, 0.1, 0.96, ink],
        [0, 0.76, 0, 0.14, 0.03, 0.8, white],
        [0, 0.4, -0.6, 0.18, 0.18, 0.22, 0xd7cfe6],
      ],
      [
        [0, 0.42, 0.58, 0.48, 0.42, 0.42, white],
        ...pair((s): Bit[] => [
          [s * 0.15, 0.46, 0.585, 0.13, 0.39, 0.44, ink],
          [s * 0.21, 0.82, 0.46, 0.14, 0.1, 0.1, ink],
          [s * 0.21, 0.84, 0.515, 0.07, 0.06, 0.01, white],
          [s * 0.15, 0.62, 0.81, 0.06, 0.07, 0.01, white, 0.8],
        ]),
        [0, 0.44, 0.84, 0.24, 0.2, 0.14, white],
        [0, 0.56, 0.92, 0.12, 0.09, 0.05, ink],
      ],
    ),
  },
  {
    id: "calf",
    name: "A tiny cow",
    price: 560,
    line: "Two feet tall. Same amount of cow.",
    sound: "bells",
    says: ["Moo.", "(Moo, but quietly.)", "(Chews. Thinks. Chews.)"],
    size: 0.86,
    limbs: beast(
      0.46,
      0.2,
      0.36,
      -0.4,
      0.17,
      white,
      ink,
      [0, 1, 0.54],
      [
        [0, 0.44, 0, 0.58, 0.56, 1.14, white],
        [0.22, 0.62, 0.18, 0.16, 0.4, 0.36, ink],
        [-0.24, 0.5, -0.24, 0.12, 0.4, 0.4, ink],
        [0.06, 0.86, -0.3, 0.34, 0.16, 0.3, ink],
        [0, 0.38, -0.24, 0.24, 0.1, 0.24, pink],
        [0, 0.6, -0.62, 0.06, 0.36, 0.06, white],
        [0, 0.48, -0.62, 0.12, 0.14, 0.1, ink],
        [0, 0.72, 0.58, 0.16, 0.18, 0.12, 0xffc53a, 0.5],
      ],
      [
        [0, 0.88, 0.66, 0.44, 0.46, 0.4, white],
        [0.13, 1.02, 0.67, 0.2, 0.34, 0.42, ink],
        [0, 0.84, 0.9, 0.4, 0.22, 0.16, pink],
        [-0.1, 0.92, 0.985, 0.06, 0.07, 0.01, 0xa85a6a],
        [0.1, 0.92, 0.985, 0.06, 0.07, 0.01, 0xa85a6a],
        [-0.12, 1.12, 0.87, 0.09, 0.11, 0.02, ink],
        [0.13, 1.12, 0.89, 0.09, 0.11, 0.02, white],
        ...pair((s): Bit[] => [
          [s * 0.32, 1.14, 0.62, 0.22, 0.12, 0.1, s > 0 ? ink : white],
          [s * 0.14, 1.34, 0.62, 0.08, 0.12, 0.08, 0xe2cba0],
        ]),
      ],
    ),
  },
  {
    id: "gosling",
    name: "Gosling",
    price: 260,
    line: "Imprinted on you at once. No takebacks.",
    sound: "goose",
    says: ["Peep.", "(Attempts a hiss.)", "Peep peep."],
    size: 0.72,
    waddle: true,
    limbs: bird(
      [
        [0, 0.28, 0, 0.6, 0.48, 0.74, 0xf0dc6a],
        [0, 0.7, -0.04, 0.46, 0.1, 0.56, 0xb8a84a],
        [0, 0.44, -0.42, 0.22, 0.16, 0.14, 0xb8a84a],
      ],
      [
        [0, 0.68, 0.3, 0.24, 0.24, 0.24, 0xf0dc6a],
        [0, 0.88, 0.34, 0.44, 0.4, 0.42, 0xf6e688],
        [0, 1.24, 0.3, 0.34, 0.07, 0.32, 0xb8a84a],
        [0, 0.96, 0.6, 0.18, 0.1, 0.16, 0x3a3048],
        ...eyes(0.14, 1.08, 0.555, 0.08),
      ],
      [0, 0.74, 0.3],
      0xd8c454,
      0x4a4258,
      0.31,
      0.24,
    ),
  },
  {
    id: "squirrel",
    name: "Bascom squirrel",
    price: 280,
    line: "Has a plan, and it’s your lunch.",
    sound: "pennies",
    says: ["Chk chk.", "(Hides something in your hood.)", "(Stares.)"],
    size: 0.7,
    limbs: beast(
      0.3,
      0.15,
      0.26,
      -0.24,
      0.13,
      0xa3676e,
      0x72455f,
      [0, 0.72, 0.34],
      [
        [0, 0.26, 0, 0.42, 0.46, 0.68, 0xa86a5a],
        [0, 0.28, 0.32, 0.28, 0.34, 0.08, 0xffdaab],
        [0, 0.5, -0.44, 0.26, 0.7, 0.22, 0xcc9175],
        [0, 1, -0.58, 0.32, 0.42, 0.26, 0xcc9175],
        [0, 1.3, -0.44, 0.26, 0.2, 0.24, 0xffb284],
      ],
      [
        [0, 0.66, 0.42, 0.4, 0.36, 0.38, 0xa86a5a],
        [0, 0.68, 0.63, 0.22, 0.17, 0.1, 0xffdaab],
        [0, 0.8, 0.69, 0.08, 0.06, 0.03, ink],
        [0, 0.64, 0.68, 0.1, 0.06, 0.02, white],
        ...eyes(0.13, 0.86, 0.62, 0.08),
        ...pair((s): Bit[] => [[s * 0.13, 1, 0.38, 0.1, 0.17, 0.08, 0x8a5248]]),
      ],
    ),
  },
  {
    id: "lunch",
    name: "Very small rover",
    price: 620,
    line: "It’s learning the route. Be patient.",
    sound: "wave",
    says: ["Beep.", "Your order is 3 to 300 minutes away.", "Boop."],
    size: 0.8,
    limbs: beast(
      0.24,
      0.36,
      0.34,
      -0.34,
      0.2,
      ink,
      0x4a4660,
      [0.3, 0.9, -0.34],
      [
        [0, 0.24, 0, 0.7, 0.5, 0.98, white],
        [0, 0.74, 0, 0.64, 0.1, 0.9, 0xd8d0e0],
        [0, 0.32, 0.5, 0.58, 0.3, 0.04, ink],
        [-0.13, 0.42, 0.53, 0.1, 0.12, 0.02, 0x8ee6f0, 1],
        [0.13, 0.42, 0.53, 0.1, 0.12, 0.02, 0x8ee6f0, 1],
        [0, 0.34, 0.53, 0.14, 0.03, 0.02, 0x8ee6f0, 1],
        [0, 0.3, -0.5, 0.56, 0.08, 0.03, 0xff5454, 0.9],
      ],
      [
        [0.3, 0.84, -0.38, 0.04, 0.9, 0.04, ink],
        [0.3, 1.52, -0.24, 0.03, 0.24, 0.3, 0xff8a3a, 0.8],
      ],
    ),
  },
  {
    id: "fox",
    name: "Campus fox",
    price: 0,
    line: "Came with the wildlife set. Decided to stay.",
    sound: "ripples",
    says: ["(Ears up.)", "(Trots a circle round you.)", "Yip."],
    size: 0.88,
    limbs: beast(
      0.48,
      0.16,
      0.32,
      -0.36,
      0.13,
      ink,
      ink,
      [0, 0.94, 0.46],
      [
        [0, 0.46, 0, 0.42, 0.4, 0.96, 0xe0742a],
        [0, 0.46, 0.42, 0.34, 0.36, 0.2, white],
        [0, 0.58, -0.64, 0.24, 0.26, 0.42, 0xe0742a],
        [0, 0.62, -0.96, 0.26, 0.28, 0.3, 0xe0742a],
        [0, 0.66, -1.18, 0.18, 0.2, 0.18, white],
      ],
      [
        [0, 0.86, 0.52, 0.48, 0.4, 0.38, 0xe0742a],
        [0, 0.86, 0.71, 0.42, 0.16, 0.04, white],
        [0, 0.88, 0.8, 0.2, 0.16, 0.24, white],
        [0, 1.02, 0.86, 0.12, 0.05, 0.14, 0xe0742a],
        [0, 0.98, 0.93, 0.1, 0.08, 0.04, ink],
        ...eyes(0.15, 1.08, 0.715, 0.08),
        ...pair((s): Bit[] => [
          [s * 0.17, 1.24, 0.48, 0.17, 0.26, 0.1, 0xe0742a],
          [s * 0.17, 1.26, 0.535, 0.08, 0.16, 0.01, white],
          [s * 0.17, 1.46, 0.48, 0.09, 0.08, 0.09, ink],
        ]),
      ],
    ),
  },
]
// Wild ones who have decided to come along. The list of those is long, so it is
// only fetched for somebody who has one: see wildbook.ts.
let wilds: ((id: string) => Pet | undefined) | null = null
export const adopt = (find: (id: string) => Pet | undefined) => {
  wilds = find
}
export const petOf = (id: string): Pet | undefined =>
  id.startsWith("wild:") ? wilds?.(id.slice(5)) : pets.find((p) => p.id === id)
// How one of them stands, trots or sits.
export function petPose(
  p: Pet,
  beat: number,
  pace: number,
  sit: number,
  time: number,
): Pick<Pose, "swing" | "side" | "pitch"> & { lift: number } {
  const w = min(1, pace) * 0.75,
    s = sin(beat) * w,
    nod = sin(time * 1.7) * 0.05
  if (p.waddle)
    return {
      pitch: 0,
      lift: -0.2 * sit,
      swing: [0, nod, 0, 0, s * 1.2 + sit * 1.3, -s * 1.2 + sit * 1.3],
      side: [
        sin(beat) * 0.14 * min(1, pace),
        0,
        -abs(sin(time * 9)) * (pace > 2.2 ? 1.1 : 0),
        abs(sin(time * 9)) * (pace > 2.2 ? 1.1 : 0),
        0,
        0,
      ],
    }
  if (p.id === "lunch")
    return { pitch: 0, lift: 0, swing: [0, 0, 0, 0, 0, 0], side: [0, nod] }
  // Down at the back, with the front legs kept straight.
  return {
    pitch: -0.42 * sit,
    lift: -0.16 * sit,
    swing: [
      0,
      0.36 * sit + nod,
      s - 0.42 * sit * -1,
      -s + 0.42 * sit,
      -s + 1.35 * sit,
      s + 1.35 * sit,
    ],
    side: [0, sit * sin(time * 0.6) * 0.12],
  }
}
// ------------------------------------------------------------ whose it is
const KEY = "madison-pet"
export const PETTED = "madison-petted"
export const myPet = (): string => {
  try {
    const v = localStorage.getItem(KEY) ?? ""
    return v.startsWith("wild:") || petOf(v) ? v : ""
  } catch {
    return ""
  }
}
export const keepPet = (id: string) => {
  try {
    if (id) localStorage.setItem(KEY, id)
    else localStorage.removeItem(KEY)
  } catch {}
  dispatchEvent(new Event(PETTED))
}
// ---------------------------------------------------------------- on a walk
export type Heel = {
  x: number
  y: number
  z: number
  yaw: number
  pace: number
  riding: boolean
}
export function following(engine: Engine, id: string) {
  const p = petOf(id)!,
    body: Figure = engine.figure(p.limbs),
    steps: [number, number, number][] = []
  let x = 0,
    y = 0,
    z = 0,
    yaw = 0,
    pace = 0,
    beat = 0,
    still = 0,
    sit = 0,
    hop = 0,
    out = false
  return {
    pet: p,
    at: () => ({ x, y, z, still }),
    // A jump for joy.
    cheer() {
      hop = 1
      still = 0
    },
    step(me: Heel, ground: Ground, dt: number, time: number, seen: boolean) {
      const last = steps[steps.length - 1]
      if (
        !out ||
        !last ||
        hypot(last[0] - me.x, last[2] - me.z) > 12 ||
        abs(last[1] - me.y) > 6
      ) {
        // Somewhere new altogether.
        steps.length = 0
        steps.push([me.x, me.y, me.z])
        const u = me.x - sin(me.yaw) * 1.3 + cos(me.yaw) * 0.9,
          v = me.z - cos(me.yaw) * 1.3 - sin(me.yaw) * 0.9,
          h = ground.floor(u, v, me.y + 0.6)
        ;[x, y, z] = h === null ? [me.x, me.y, me.z] : [u, h, v]
        yaw = me.yaw
        out = true
      } else if (hypot(last[0] - me.x, last[2] - me.z) > 0.5)
        steps.push([me.x, me.y, me.z])
      if (steps.length > 90) steps.shift()
      if (me.riding) {
        // Up front, in the basket.
        x = me.x + sin(me.yaw) * 1.1
        z = me.z + cos(me.yaw) * 1.1
        y = me.y + 1.28
        yaw = me.yaw
        sit = 1
      } else {
        const far = hypot(me.x - x, me.z - z),
          near = 1.7 + p.size * 0.4
        let want = 0
        // Whoever has stopped gets company at their side, not underfoot.
        const su = me.x + cos(me.yaw) * 1.5 + sin(me.yaw) * 0.5,
          sv = me.z - sin(me.yaw) * 1.5 + cos(me.yaw) * 0.5,
          sh =
            me.pace < 0.4 && far < near + 1.6
              ? ground.floor(su, sv, me.y + 0.5)
              : null,
          sl = hypot(su - x, sv - z)
        if (far > near) {
          // The next step they took that is still ahead.
          while (
            steps.length > 1 &&
            (hypot(steps[0][0] - x, steps[0][2] - z) < 0.45 ||
              hypot(steps[1][0] - x, steps[1][2] - z) <
                hypot(steps[0][0] - x, steps[0][2] - z))
          )
            steps.shift()
          const [u, , v] = steps[0] ?? [me.x, 0, me.z],
            l = hypot(u - x, v - z) || 1
          want = min(15.5, max(1.6, (far - near) * 3.4))
          yaw = turned(yaw, atan2(u - x, v - z), ease(11, dt))
          const go = min(l, pace * dt)
          x += ((u - x) / l) * go
          z += ((v - z) / l) * go
          still = 0
        } else if (sh !== null && abs(sh - me.y) < 0.7 && sl > 0.35) {
          // Round them, never through them.
          const u =
              (su - x) / sl + ((x - me.x) / (far || 1)) * max(0, 1.3 - far),
            v = (sv - z) / sl + ((z - me.z) / (far || 1)) * max(0, 1.3 - far),
            l = hypot(u, v) || 1,
            go = min(sl, pace * dt),
            nx = x + (u / l) * go,
            nz = z + (v / l) * go
          want = 2.4
          yaw = turned(yaw, atan2(u, v), ease(11, dt))
          if (ground.floor(nx, nz, me.y + 0.5) !== null) {
            x = nx
            z = nz
            still = 0
          } else still += dt
        } else still += dt
        pace += (want - pace) * ease(want > pace ? 9 : 13, dt)
        const h = ground.floor(x, z, max(y, me.y) + 0.5)
        if (h !== null) y += (h - y) * ease(16, dt)
        const rest = still > 0.9 ? 1 : 0
        sit += (rest - sit) * ease(7, dt)
        // Looks up at whoever it is.
        if (rest) yaw = turned(yaw, atan2(me.x - x, me.z - z), ease(3, dt))
        beat += pace * dt * (p.waddle ? 3.6 : 2.6)
      }
      hop = max(0, hop - dt * 0.9)
      const q = petPose(p, beat, pace / 3, sit, time),
        up = abs(sin(hop * PI * 3)) * 0.55 * hop
      body.pose({
        x,
        y: y + (q.lift + abs(cos(beat)) * min(0.07, pace * 0.02)) * p.size + up,
        z,
        yaw,
        pitch: q.pitch,
        size: p.size * (me.riding ? 0.72 : 1),
        floor: me.riding ? me.y : y,
        swing: q.swing,
        side: q.side,
      })
      body.show(seen)
    },
    drop: () => body.drop(),
  }
}
export type Following = ReturnType<typeof following>
