import type { Bit, Limb, Pose } from "./engine"

// Everyone who gets seen up close. Feet on the ground, facing along +z, so
// their right hand is on the -x side. Pieces in order: body, head, right arm,
// left arm, right leg, left leg.
export type Clothes = {
  coat: number
  trim: number
  hat?: number
  // The bobble, or nothing for a plain cap.
  bobble?: number
  skin: number
  hair: number
  pants: number
  pack?: number
  scarf?: number
  // Something on the front, like a W.
  badge?: boolean
  long?: boolean
}
const ink = 0x1a1433,
  white = 0xfff6ec,
  red = 0xc5203a
const skins = [0xffbe96, 0xe29e74, 0xa0664c, 0x6e443a],
  hairs = [0x2e2034, 0x6c423a, 0xdaaa6e, 0xa65034],
  coats = [
    0xb8283a, 0x3a4a8a, 0xe2c8a8, 0x4a8a6e, 0xd6963e, 0x6a6aa0, 0x8c4876,
    0xb0a8be,
  ],
  pants = [0x364274, 0x282242, 0x867070]
// The same person every time for the same number.
export function outfit(seed: number): Clothes {
  const n = (k: number) => {
    const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453
    return v - Math.floor(v)
  }
  const pick = (a: number[], k: number) => a[Math.floor(n(k) * a.length)]
  const coat = pick(coats, 1)
  return {
    coat,
    trim: n(2) < 0.5 ? white : pick(coats, 3),
    hat: n(4) < 0.55 ? pick(coats, 5) : undefined,
    bobble: n(6) < 0.6 ? white : undefined,
    skin: pick(skins, 7),
    hair: pick(hairs, 8),
    pants: pick(pants, 9),
    pack: n(10) < 0.4 ? pick(coats, 11) : undefined,
    scarf: n(12) < 0.4 ? pick(coats, 13) : undefined,
    long: n(14) < 0.45,
  }
}
export const fan: Clothes = {
  coat: red,
  trim: white,
  hat: red,
  bobble: white,
  skin: skins[2],
  hair: hairs[0],
  pants: 0x282242,
  badge: true,
}
export function person(c: Clothes): Limb[] {
  const face: Bit[] = [
    [0, 1.86, 0, 0.72, 0.66, 0.66, c.skin],
    // Eyes and a mouth, and hair round the back and sides.
    [-0.17, 2.12, 0.34, 0.12, 0.16, 0.03, ink],
    [0.17, 2.12, 0.34, 0.12, 0.16, 0.03, ink],
    [0, 1.98, 0.34, 0.2, 0.05, 0.03, 0x8a3a3a],
    [0, 1.98, -0.3, 0.78, 0.56, 0.2, c.hair],
    [-0.36, 2.04, -0.08, 0.1, 0.5, 0.42, c.hair],
    [0.36, 2.04, -0.08, 0.1, 0.5, 0.42, c.hair],
  ]
  if (c.long) face.push([0, 1.5, -0.32, 0.7, 0.6, 0.14, c.hair])
  if (c.hat === undefined) face.push([0, 2.46, -0.03, 0.8, 0.2, 0.76, c.hair])
  else {
    face.push(
      [0, 2.36, 0, 0.8, 0.16, 0.76, c.trim],
      [0, 2.5, 0, 0.76, 0.24, 0.72, c.hat],
    )
    if (c.bobble !== undefined)
      face.push([0, 2.72, 0, 0.26, 0.24, 0.26, c.bobble])
  }
  const body: Bit[] = [
    [0, 0.86, 0, 0.8, 0.98, 0.48, c.coat],
    [0, 0.84, 0, 0.84, 0.1, 0.52, ink],
    [0, 1.5, 0, 0.83, 0.12, 0.51, c.trim],
  ]
  if (c.badge)
    body.push(
      [-0.2, 1.1, 0.25, 0.1, 0.32, 0.03, white],
      [0.2, 1.1, 0.25, 0.1, 0.32, 0.03, white],
      [-0.1, 1.02, 0.25, 0.1, 0.1, 0.03, white],
      [0.1, 1.02, 0.25, 0.1, 0.1, 0.03, white],
      [0, 1.1, 0.25, 0.1, 0.2, 0.03, white],
    )
  if (c.scarf !== undefined)
    body.push(
      [0, 1.74, 0, 0.66, 0.18, 0.6, c.scarf],
      [0.18, 1.22, 0.28, 0.2, 0.6, 0.08, c.scarf],
    )
  if (c.pack !== undefined)
    body.push(
      [0, 0.96, -0.38, 0.6, 0.76, 0.32, c.pack],
      [0, 1.02, -0.56, 0.42, 0.34, 0.1, c.trim],
    )
  const arm = (x: number): Limb => ({
      at: [x, 1.74, 0],
      bits: [
        [x, 1.08, 0, 0.25, 0.72, 0.3, c.coat],
        [x, 1.06, 0, 0.27, 0.1, 0.32, c.trim],
        [x, 0.9, 0, 0.22, 0.18, 0.24, c.skin],
      ],
    }),
    leg = (x: number): Limb => ({
      at: [x, 0.88, 0],
      bits: [
        [x, 0.16, 0, 0.32, 0.74, 0.36, c.pants],
        [x, 0, 0.06, 0.34, 0.18, 0.5, ink],
      ],
    })
  return [
    { at: [0, 0.86, 0], bits: body },
    { at: [0, 1.84, 0], bits: face },
    arm(-0.53),
    arm(0.53),
    leg(-0.21),
    leg(0.21),
  ]
}
// Bucky: stripes down the face, a red sweater and a very round middle.
export const bucky: Limb[] = (() => {
  const fur = 0x4a3230,
    pale = 0xf4e6d6,
    arm = (x: number): Limb => ({
      at: [x, 1.7, 0],
      bits: [
        [x, 1.04, 0, 0.32, 0.72, 0.36, red],
        [x, 1.02, 0, 0.35, 0.12, 0.39, white],
        [x, 0.78, 0, 0.34, 0.28, 0.36, fur],
      ],
    }),
    leg = (x: number): Limb => ({
      at: [x, 0.7, 0],
      bits: [
        [x, 0.1, 0, 0.4, 0.62, 0.44, fur],
        [x, 0, 0.1, 0.46, 0.2, 0.66, 0x2e2028],
      ],
    })
  return [
    {
      at: [0, 0.7, 0],
      bits: [
        [0, 0.66, 0, 1.06, 1.1, 0.8, red],
        [0, 0.7, 0, 1.1, 0.14, 0.84, white],
        [0, 1.56, 0, 1.1, 0.12, 0.84, white],
        [-0.26, 1, 0.41, 0.13, 0.42, 0.04, white],
        [0.26, 1, 0.41, 0.13, 0.42, 0.04, white],
        [-0.13, 0.9, 0.41, 0.13, 0.13, 0.04, white],
        [0.13, 0.9, 0.41, 0.13, 0.13, 0.04, white],
        [0, 1, 0.41, 0.13, 0.26, 0.04, white],
        [0, 0.8, -0.52, 0.3, 0.3, 0.4, fur],
      ],
    },
    {
      at: [0, 1.76, 0],
      bits: [
        [0, 1.74, 0, 1, 0.9, 0.86, fur],
        [0, 1.78, 0.44, 0.24, 0.84, 0.06, pale],
        [-0.42, 1.76, 0.4, 0.2, 0.6, 0.1, pale],
        [0.42, 1.76, 0.4, 0.2, 0.6, 0.1, pale],
        [0, 1.8, 0.56, 0.36, 0.3, 0.26, pale],
        [0, 2.02, 0.7, 0.2, 0.14, 0.08, ink],
        [-0.24, 2.18, 0.45, 0.14, 0.18, 0.04, white],
        [0.24, 2.18, 0.45, 0.14, 0.18, 0.04, white],
        [-0.22, 2.2, 0.47, 0.08, 0.12, 0.04, ink],
        [0.22, 2.2, 0.47, 0.08, 0.12, 0.04, ink],
        [-0.42, 2.6, 0, 0.24, 0.22, 0.16, fur],
        [0.42, 2.6, 0, 0.24, 0.22, 0.16, fur],
      ],
    },
    arm(-0.68),
    arm(0.68),
    leg(-0.28),
    leg(0.28),
  ]
})()
const wing = (x: number, tone: number, y: number, long: number): Limb => ({
    at: [x, y + 0.5, 0],
    bits: [
      [x, y, -0.1, 0.12, 0.5, long, tone],
      [x, y - 0.04, -0.1 - long * 0.42, 0.13, 0.3, long * 0.4, ink],
    ],
  }),
  stick = (x: number, top: number, tone: number): Limb => ({
    at: [x, top, 0],
    bits: [
      [x, 0.08, 0, 0.1, top, 0.1, tone],
      [x, 0, 0.12, 0.26, 0.1, 0.36, tone],
    ],
  })
export const goose: Limb[] = [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.66, -0.05, 0.78, 0.7, 1.3, 0x9a8478],
      [0, 0.7, 0.55, 0.6, 0.6, 0.3, 0xd8c8b8],
      [0, 0.86, -0.82, 0.5, 0.34, 0.4, white],
      [0, 1.02, -1, 0.42, 0.14, 0.4, ink],
    ],
  },
  {
    at: [0, 1.2, 0.5],
    bits: [
      [0, 1.1, 0.56, 0.26, 1.1, 0.26, ink],
      [0, 2.1, 0.64, 0.38, 0.4, 0.5, ink],
      [0, 2.12, 0.6, 0.42, 0.2, 0.3, white],
      [0, 2.2, 1, 0.2, 0.14, 0.34, 0x3a3040],
      [-0.2, 2.34, 0.76, 0.03, 0.08, 0.08, white],
      [0.2, 2.34, 0.76, 0.03, 0.08, 0.08, white],
    ],
  },
  wing(-0.44, 0x7a665c, 0.78, 1.1),
  wing(0.44, 0x7a665c, 0.78, 1.1),
  stick(-0.2, 0.66, 0x3a3040),
  stick(0.2, 0.66, 0x3a3040),
]
export const turkey: Limb[] = [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.66, 0, 0.9, 0.9, 1.1, 0x5a3a30],
      [0, 0.8, 0.5, 0.7, 0.6, 0.2, 0x7a5038],
      ...Array.from({ length: 7 }, (_, i): Bit => {
        const a = (i / 6 - 0.5) * 2.3
        return [
          Math.sin(a) * 0.86,
          0.86 + Math.cos(a) * 0.62,
          -0.6 - (i % 2) * 0.04,
          0.36,
          0.8,
          0.08,
          i % 2 ? 0x8a5a38 : 0x6a4030,
        ]
      }),
      ...Array.from({ length: 7 }, (_, i): Bit => {
        const a = (i / 6 - 0.5) * 2.3
        return [
          Math.sin(a) * 1.02,
          1.42 + Math.cos(a) * 0.72,
          -0.64,
          0.34,
          0.12,
          0.06,
          white,
        ]
      }),
    ],
  },
  {
    at: [0, 1.4, 0.4],
    bits: [
      [0, 1.36, 0.5, 0.24, 0.8, 0.24, 0x7a8ab0],
      [0, 2.06, 0.54, 0.34, 0.34, 0.4, 0x8a9ac0],
      [0, 2.12, 0.84, 0.14, 0.12, 0.24, 0xe0a640],
      [0, 1.76, 0.78, 0.14, 0.4, 0.12, red],
      [-0.18, 2.24, 0.62, 0.03, 0.08, 0.08, ink],
      [0.18, 2.24, 0.62, 0.03, 0.08, 0.08, ink],
    ],
  },
  wing(-0.5, 0x6a4636, 0.84, 0.9),
  wing(0.5, 0x6a4636, 0.84, 0.9),
  stick(-0.22, 0.66, 0xc87a5a),
  stick(0.22, 0.66, 0xc87a5a),
]
// The lunch rover has wheels, so its legs don't bend.
export const rover: Limb[] = [
  {
    at: [0, 0.4, 0],
    bits: [
      [0, 0.42, 0, 1.1, 0.72, 1.5, white],
      [0, 1.14, 0, 1, 0.16, 1.36, 0xd8d0e0],
      [0, 0.5, 0.77, 0.9, 0.42, 0.06, ink],
      [-0.2, 0.66, 0.81, 0.14, 0.14, 0.03, 0x8ee6f0, 1],
      [0.2, 0.66, 0.81, 0.14, 0.14, 0.03, 0x8ee6f0, 1],
      [0, 0.44, -0.77, 0.9, 0.12, 0.05, 0xff5454, 0.9],
    ],
  },
  {
    at: [0.4, 1.2, -0.5],
    bits: [
      [0.4, 1.2, -0.5, 0.05, 1.4, 0.05, ink],
      [0.4, 2.3, -0.3, 0.04, 0.34, 0.44, 0xff8a3a, 0.8],
    ],
  },
  { at: [0, 0, 0], bits: [] },
  { at: [0, 0, 0], bits: [] },
  {
    at: [-0.56, 0.24, 0],
    bits: [-0.5, 0, 0.5].map((z): Bit => [
      -0.58,
      0.02,
      z,
      0.2,
      0.42,
      0.42,
      ink,
    ]),
  },
  {
    at: [0.56, 0.24, 0],
    bits: [-0.5, 0, 0.5].map((z): Bit => [0.58, 0.02, z, 0.2, 0.42, 0.42, ink]),
  },
]
// Looks a visitor can pick, in the order of town.ts.
export const bodyOf = (look: number, seed = 0): Limb[] =>
  look === 1
    ? bucky
    : look === 2
      ? goose
      : look === 3
        ? rover
        : look === 4
          ? turkey
          : person(seed ? outfit(seed) : fan)

const { sin, cos, min, max, abs, PI, exp } = Math
// How somebody is holding themselves. `beat` is how far round the stride has
// got; the rest are 0 to 1.
export type Act = {
  beat: number
  // 0 standing, 1 walking, 2 flat out.
  pace: number
  air?: number
  duck?: number
  // 0 to 1 winds the arm up, 1 to 2 lets go.
  arm?: number
  wave?: number
  seat?: number
  pack?: number
  hold?: number
}
export function stance(
  a: Act,
  time: number,
): Pick<Pose, "swing" | "side" | "flex"> {
  const w = min(1.25, a.pace * 0.75),
    s = sin(a.beat) * w,
    air = a.air ?? 0,
    duck = a.duck ?? 0,
    idle = sin(time * 2) * 0.04 * (1 - min(1, a.pace))
  // Right arm and left leg go together.
  let ra = -s * 0.95 + idle,
    la = s * 0.95 - idle,
    rl = s * 0.95,
    ll = -s * 0.95,
    rs = -0.06,
    ls = 0.06
  if (air) {
    ra += (-0.6 - ra) * air
    la += (-0.6 - la) * air
    rl += (0.7 - rl) * air
    ll += (-0.5 - ll) * air
    rs -= 0.7 * air
    ls += 0.7 * air
  }
  if (duck) {
    rl += (1.25 - rl) * duck
    ll += (-0.7 - ll) * duck
    ra += (0.7 - ra) * duck
    la += (0.5 - la) * duck
  }
  if (a.seat) {
    rl = ll = 1.45 * a.seat
    ra = la = 1.05 * a.seat
  }
  if (a.hold) la = ra = 1.35 * a.hold
  if (a.pack) {
    ra = 0.9 + sin(time * 22) * 0.25
    la = 0.9 - sin(time * 22) * 0.25
    rs = 0.3
    ls = -0.3
  }
  if (a.wave) {
    ra = 2.9
    rs = -0.35 + sin(time * 11) * 0.35
  }
  if (a.arm) {
    // Back past the ear, then over the top.
    const k = a.arm < 1 ? a.arm : 1 - (a.arm - 1)
    ra = a.arm < 1 ? 3.6 * k : 3.6 - 2.9 * (1 - k)
    rs = -0.15
    la = 1.2 * k
  }
  return {
    // Arms fold up to run, and straighten to reach for anything.
    flex:
      a.seat || a.hold || a.wave || a.arm || a.pack || air > 0.5
        ? undefined
        : 0.12 + min(1, a.pace / 1.7) ** 2 * 1.25,
    swing: [0, a.duck ? -0.1 * duck : 0, ra, la, rl, ll],
    side: [0, 0, rs, ls, 0, 0],
  }
}
// How far they lean into it, and how much they bounce.
export const gait = (beat: number, pace: number) => ({
  lean: min(0.22, pace * 0.08),
  bob: abs(cos(beat)) * min(0.12, pace * 0.07),
})
// How long a hit stays on the body, and how long a fall takes to finish.
export const HITLONG = 0.62
// A hit throws the arms and the head; going down is a fall, not a freeze.
// `hit` and `down` are seconds left. `fallen` is how long they have been down.
export function struck(
  swing: number[],
  side: number[] | undefined,
  hit: number,
  down: number,
  fallen: number,
  time: number,
  seed = 0,
) {
  const out = side ? side.slice() : [0, 0, 0, 0, 0, 0],
    fall = down > 0 ? min(1, fallen / 0.58) : 0,
    rise = down > 0 && down < 0.5 ? 1 - down / 0.5 : 0,
    shown = fall * (1 - rise * 0.88),
    punch =
      hit > 0
        ? sin(min(1, (HITLONG - hit) / HITLONG) * PI) * min(1, hit * 8)
        : 0,
    lean = seed % 2 ? 1 : -1
  if (punch) {
    swing[1] -= 0.42 * punch
    swing[2] += 1.05 * punch
    swing[3] += 1.2 * punch
    swing[4] += 0.42 * punch
    swing[5] -= 0.28 * punch
    out[2] += 0.5 * punch * lean
    out[3] -= 0.42 * punch * lean
    out[4] += 0.18 * punch
    out[5] -= 0.14 * punch
  }
  if (shown) {
    const twitch = down > 0.55 ? sin(time * 8 + seed) * 0.1 * shown : 0
    swing[2] += (2.35 + twitch - swing[2]) * shown
    swing[3] += (2.15 - twitch - swing[3]) * shown
    swing[4] += (0.22 - swing[4]) * shown
    swing[5] += (-0.18 - swing[5]) * shown
    out[2] += (0.55 - out[2]) * shown
    out[3] += (-0.5 - out[3]) * shown
  }
  return {
    swing,
    side: out,
    fall: shown,
    pitch: shown * -PI * 0.48 - punch * 0.62,
    roll: punch * 0.32 * lean + shown * 0.14 * lean,
    lift: shown * 0.28 - punch * 0.1 - rise * 0.12,
  }
}
export const turned = (from: number, to: number, k: number) => {
  let d = (to - from) % (PI * 2)
  if (d > PI) d -= PI * 2
  if (d < -PI) d += PI * 2
  return from + d * max(0, min(1, k))
}
export const ease = (k: number, dt: number) => 1 - exp(-dt * k)
