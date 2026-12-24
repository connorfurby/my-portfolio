import type { Bit, Engine, Figure, Limb, Prop } from "./engine"
import { eggs } from "./eggs"
import { openSpot } from "./feet"
import { ease, turned } from "./figures"
import { flamingo } from "./models"
import type { Near } from "./neighbors"
import { petOf, petPose } from "./pets"
import { earn } from "./purse"
import type { Look } from "./wardrobe"
import type { Ground } from "./walk"

// Odd things to come across on foot. Each one is on the same list as the
// sparkles on the rides, and most of them really happened.
type P2 = [number, number]
const { sin, cos, hypot, atan2, abs, min, max, PI } = Math
const bronze = 0xb8843a,
  dark = 0x3a2a24,
  iron = 0x4a4660,
  cream = 0xfff1e2,
  ink = 0x1a1433,
  stone = 0x9a92a8
const post = (face: number, lines = 3): Bit[] => [
  [0, 0, 0, 0.9, 0.16, 0.5, stone],
  [-0.5, 0.1, 0, 0.12, 1.5, 0.12, dark],
  [0.5, 0.1, 0, 0.12, 1.5, 0.12, dark],
  [0, 0.9, 0, 1.3, 0.96, 0.1, face],
  [0, 1.86, 0, 1.4, 0.1, 0.16, bronze, 0.2],
  ...Array.from({ length: lines }, (_, i): Bit => [
    0,
    1.58 - i * 0.2,
    0.06,
    0.9 - (i % 2) * 0.2,
    0.07,
    0.02,
    0xffe2a0,
    0.4,
  ]),
]
const raccoon: Limb[] = (() => {
  const fur = 0x7a7488,
    leg = (x: number, z: number): Limb => ({
      at: [x, 0.4, z],
      bits: [
        [x, 0.06, z, 0.15, 0.36, 0.16, 0x5a5468],
        [x, 0, z + 0.03, 0.17, 0.1, 0.22, ink],
      ],
    })
  return [
    {
      at: [0, 0.4, -0.3],
      bits: [
        [0, 0.34, 0, 0.56, 0.5, 0.92, fur],
        [0, 0.36, 0.36, 0.4, 0.4, 0.14, 0xb8b0c8],
        ...[0, 1, 2, 3, 4].map((i): Bit => [
          0,
          0.52 + i * 0.05,
          -0.52 - i * 0.15,
          0.28,
          0.28,
          0.15,
          i % 2 ? 0xb8b0c8 : ink,
        ]),
      ],
    },
    {
      at: [0, 0.8, 0.42],
      bits: [
        [0, 0.7, 0.5, 0.54, 0.42, 0.42, fur],
        [0, 0.86, 0.715, 0.5, 0.15, 0.02, ink],
        [0, 1.01, 0.715, 0.46, 0.06, 0.02, cream],
        [0, 0.72, 0.78, 0.22, 0.17, 0.18, cream],
        [0, 0.82, 0.88, 0.1, 0.08, 0.04, ink],
        ...[-1, 1].flatMap((s): Bit[] => [
          [s * 0.13, 0.9, 0.73, 0.07, 0.07, 0.01, 0xffffff, 0.9],
          [s * 0.2, 1.1, 0.46, 0.14, 0.14, 0.1, fur],
          [s * 0.2, 1.12, 0.515, 0.07, 0.08, 0.01, cream],
        ]),
      ],
    },
    leg(-0.18, 0.28),
    leg(0.18, 0.28),
    leg(-0.18, -0.32),
    leg(0.18, -0.32),
  ]
})()
export type Quirk = {
  egg: string
  at: P2
  r: number
  label: string
  bits?: Bit[]
  // Which way it faces, as something to look at from.
  see?: P2
}
export const quirks: Quirk[] = [
  {
    egg: "winnow",
    at: [-1599, -78],
    r: 3.4,
    label: "Read the plaque",
    see: [-1580, -78],
    bits: post(0x6a4a2a, 4),
  },
  {
    egg: "settlers",
    at: [-1578, -80],
    r: 2.8,
    label: "Look at the two small plaques",
    bits: [
      [-0.5, 0.02, 0, 0.56, 0.05, 0.4, bronze, 0.3],
      [0.5, 0.02, 0, 0.56, 0.05, 0.4, bronze, 0.3],
      [-0.5, 0.07, 0, 0.34, 0.01, 0.1, dark],
      [0.5, 0.07, 0, 0.34, 0.01, 0.1, dark],
    ],
  },
  {
    egg: "lap",
    at: [-1587, -72.5],
    r: 2.8,
    label: "Climb into Abe’s lap",
  },
  {
    egg: "skijump",
    at: [-1626, -204],
    r: 3.6,
    label: "Stand where the ski jump was",
    see: [-1626, -240],
    bits: [
      [-0.9, 0, 0, 0.12, 0.1, 2.6, 0xc99a5a],
      [0.9, 0, 0, 0.12, 0.1, 2.6, 0xc99a5a],
      ...[0, 1, 2, 3, 4, 5].map((i): Bit => [
        0,
        0.06 + max(0, i - 3) * 0.12,
        -1.1 + i * 0.44,
        1.8,
        0.08,
        0.38,
        i % 2 ? 0xf4f2fc : 0xdfe6f8,
      ]),
      [1.2, 0, 0.9, 0.08, 1.9, 0.08, dark],
      [1.2, 1.5, 0.9, 0.06, 0.4, 0.7, 0xc5203a, 0.3],
    ],
  },
  {
    egg: "beetles",
    at: [-1498, -16],
    r: 2.8,
    label: "Listen at the grate",
    bits: [
      [0, 0, 0, 1.7, 0.1, 1.3, iron],
      ...[0, 1, 2, 3, 4, 5, 6].map((i): Bit => [
        -0.66 + i * 0.22,
        0.1,
        0,
        0.1,
        0.05,
        1.1,
        ink,
      ]),
      [0.3, 0.1, 0.2, 0.3, 0.04, 0.3, 0xffcf6a, 0.8],
    ],
  },
  {
    egg: "attic",
    at: [-1386, -116],
    r: 3.6,
    label: "Look up at the attic",
  },
  {
    egg: "onair",
    at: [-1322, 136],
    r: 3.2,
    label: "Say something into it",
    see: [-1322, 146],
    bits: [
      [0, 0, 0, 0.8, 0.14, 0.8, dark],
      [0, 0.14, 0, 0.14, 1.5, 0.14, iron],
      [0, 1.6, 0, 0.6, 0.6, 0.16, bronze, 0.2],
      [0, 1.7, 0.03, 0.4, 0.4, 0.16, ink],
      ...[0, 1, 2].map((i): Bit => [
        0,
        1.76 + i * 0.12,
        0.12,
        0.32,
        0.04,
        0.02,
        0xb8bccc,
      ]),
      [0, 2.2, 0, 0.5, 0.2, 0.14, 0xc5203a, 0.7],
    ],
  },
  {
    egg: "tickle",
    at: [-702, -388],
    r: 3.4,
    label: "Dangle your feet in",
  },
  {
    egg: "ducks",
    at: [-1266, -238],
    r: 4,
    label: "Share your popcorn",
  },
  {
    egg: "regdab",
    at: [-2262, 690],
    r: 3,
    label: "Say hello to the raccoon",
  },
  {
    egg: "concourse",
    at: [-60, 74],
    r: 3.8,
    label: "Meet the cow",
  },
]
// Where the shy one goes, one hop after another.
const hops: P2[] = [
  [-1446, -96],
  [-1476, -58],
  [-1510, -98],
  [-1536, -62],
]
const LIST = "madison-eggs"
const already = (id: string) => {
  try {
    const v = JSON.parse(localStorage.getItem(LIST) ?? "[]")
    return Array.isArray(v) && v.includes(id)
  } catch {
    return false
  }
}
export function crack(id: string) {
  const egg = eggs.find((e) => e.id === id)
  if (!egg) return
  const fresh = !already(id)
  dispatchEvent(new CustomEvent("egg", { detail: id }))
  if (fresh) earn("loose", 30, "Easter egg: " + egg.name)
}
export type Perch = {
  x: number
  y: number
  z: number
  yaw: number
  left: number
}
export function oddities(
  engine: Engine,
  ground: Ground,
  host: {
    offer(d: number, r: number, n: Near): void
    leap(v: number): void
    sound(
      s: "goose" | "bells" | "splash" | "step" | "badger" | "crackle" | "swish",
    ): void
  },
) {
  const props = new Map<string, Prop>(),
    found = new Map<string, [number, number, number] | null>(),
    settle = (k: string, at: P2) => {
      if (!found.has(k)) found.set(k, openSpot(ground, at[0], at[1]))
      return found.get(k)!
    }
  let cow: Figure | null = null,
    coon: Figure | null = null,
    bird: Prop | null = null,
    hop = 0,
    air = 1,
    from: [number, number, number] | null = null,
    flock: { body: Figure; x: number; z: number; yaw: number; beat: number }[] =
      [],
    feeding = 0,
    perch: Perch | null = null,
    party = 0,
    jumps: number[] = [],
    dressedUp = 0,
    last = ""
  const duck = petOf("duck")!,
    calf = petOf("calf")!
  return {
    // Up on something, for as long as it lasts.
    perch: () => perch,
    jumped(time: number) {
      jumps = jumps.filter((t) => time - t < 9).concat(time)
    },
    step(
      me: { x: number; y: number; z: number },
      dt: number,
      time: number,
      mood: string,
      scene: string,
      look: Look,
      quiet: boolean,
    ) {
      const away = (at: P2) => hypot(at[0] - me.x, at[1] - me.z)
      if (perch && (perch.left -= dt) <= 0) perch = null
      quirks.forEach((q) => {
        const rough = away(q.at)
        if (rough > 80) {
          props.get(q.egg)?.drop()
          props.delete(q.egg)
          return
        }
        const at = settle(q.egg, q.at)
        if (!at) return
        const d = hypot(at[0] - me.x, at[2] - me.z)
        if (q.bits && !props.has(q.egg)) {
          const p = engine.make(q.bits)
          // Set a step back from where people stand to look at it.
          const yaw = q.see ? atan2(q.see[0] - at[0], q.see[1] - at[2]) : 0
          const step = q.see && q.egg !== "skijump" ? 1.2 : 0,
            x = at[0] - sin(yaw) * step,
            z = at[2] - cos(yaw) * step
          p.at(x, ground.low(x, z) ?? at[1], z, yaw)
          props.set(q.egg, p)
        }
        if (d < q.r && abs(at[1] - me.y) < 3 && !quiet)
          host.offer(d, q.r, {
            key: "odd-" + q.egg,
            label: q.label,
            act: () => {
              if (q.egg === "skijump") host.leap(17)
              if (q.egg === "beetles") host.sound("crackle")
              if (q.egg === "tickle") host.sound("splash")
              if (q.egg === "ducks") feeding = 14
              if (q.egg === "lap")
                perch = {
                  x: -1597.2,
                  y: at[1] + 7.9,
                  z: -70,
                  yaw: PI / 2,
                  left: 7,
                }
              crack(q.egg)
            },
          })
      })
      // ------------------------------------------------- a cow, on the Square
      const c = settle(
        "concourse",
        quirks.find((q) => q.egg === "concourse")!.at,
      )
      if (c && hypot(c[0] - me.x, c[2] - me.z) < 90) {
        cow ??= engine.figure(calf.limbs)
        const near = hypot(c[0] - me.x, c[2] - me.z) < 12,
          p = petPose(calf, 0, 0, 0, time)
        cow.pose({
          x: c[0] + 1.4,
          y: c[1],
          z: c[2],
          yaw: near ? atan2(me.x - c[0] - 1.4, me.z - c[2]) : 0.6,
          size: 2.05,
          swing: [0, sin(time * 5) * 0.05 + (near ? 0 : 0.5), 0, 0, 0, 0],
          side: p.side,
        })
      } else if (cow) {
        cow.drop()
        cow = null
      }
      // ------------------------------------------------- Regdab, on his break
      const k = settle("regdab", quirks.find((q) => q.egg === "regdab")!.at)
      if (k && hypot(k[0] - me.x, k[2] - me.z) < 70) {
        coon ??= engine.figure(raccoon)
        const near = hypot(k[0] - me.x, k[2] - me.z) < 9
        coon.pose({
          x: k[0] + 0.9,
          y: k[1],
          z: k[2],
          yaw: near ? atan2(me.x - k[0] - 0.9, me.z - k[2]) : time * 0.3,
          pitch: near ? -0.5 : 0,
          size: 1.1,
          swing: near
            ? [
                0,
                0.4,
                0.9 + sin(time * 8) * 0.4,
                0.9 - sin(time * 8) * 0.4,
                1.3,
                1.3,
              ]
            : [0, 0.4 + sin(time * 3) * 0.1, 0, 0, 0, 0],
        })
      } else if (coon) {
        coon.drop()
        coon = null
      }
      // ------------------------------------------------------ the Terrace ducks
      const t = settle("ducks", quirks.find((q) => q.egg === "ducks")!.at)
      feeding = max(0, feeding - dt)
      if (t && hypot(t[0] - me.x, t[2] - me.z) < 70) {
        if (!flock.length)
          flock = [0, 1, 2, 3, 4, 5].map((i) => ({
            body: engine.figure(duck.limbs),
            x: t[0] + sin(i * 2.1) * 4,
            z: t[2] + cos(i * 2.1) * 3,
            yaw: i,
            beat: i,
          }))
        flock.forEach((d, i) => {
          const a = (i / 6) * PI * 2 + time * (feeding ? 0.5 : 0.06),
            r = feeding ? 1.9 : 3.4 + (i % 3),
            u = (feeding ? me.x : t[0]) + sin(a) * r,
            v = (feeding ? me.z : t[2]) + cos(a) * r,
            l = hypot(u - d.x, v - d.z),
            go = min(l, dt * (feeding ? 5.5 : 0.8))
          if (l > 0.3) {
            const x = d.x + ((u - d.x) / l) * go,
              z = d.z + ((v - d.z) / l) * go
            if (ground.floor(x, z, t[1] + 1) !== null) {
              d.x = x
              d.z = z
            }
            d.yaw = turned(d.yaw, atan2(u - d.x, v - d.z), ease(8, dt))
          } else
            d.yaw = turned(d.yaw, atan2(me.x - d.x, me.z - d.z), ease(5, dt))
          const pace = l > 0.3 ? (feeding ? 1.6 : 0.5) : 0
          d.beat += dt * pace * 9
          const p = petPose(duck, d.beat, pace, 0, time + i)
          d.body.pose({
            x: d.x,
            y: ground.floor(d.x, d.z, t[1] + 1) ?? t[1],
            z: d.z,
            yaw: d.yaw,
            size: 0.7 + (i % 3) * 0.06,
            swing: p.swing,
            side: p.side,
          })
        })
      } else if (flock.length) {
        flock.forEach((d) => d.body.drop())
        flock = []
      }
      // --------------------------------------------------- the shy flamingo
      const f = settle("hop" + hop, hops[hop])
      if (f && hypot(f[0] - me.x, f[2] - me.z) < 90) {
        bird ??= engine.make(flamingo)
        air = min(1, air + dt * 1.1)
        const a = from ?? f,
          x = a[0] + (f[0] - a[0]) * air,
          z = a[2] + (f[2] - a[2]) * air,
          y = a[1] + (f[1] - a[1]) * air + sin(air * PI) * 5,
          d = hypot(x - me.x, z - me.z)
        bird.at(
          x,
          y,
          z,
          air < 1 ? time * 14 : atan2(me.x - x, me.z - z) - PI / 2,
          0,
          air < 1 ? 0 : sin(time * 3) * 0.06,
        )
        if (air >= 1 && !quiet) {
          if (hop < hops.length - 1) {
            if (d < 5.5) {
              from = f
              hop++
              air = 0
              host.sound("swish")
            }
          } else
            host.offer(d, 3.6, {
              key: "odd-shy",
              label: "Say hello to the flamingo",
              act: () => crack("shy"),
            })
        }
      } else if (bird) {
        bird.drop()
        bird = null
      }
      // ------------------------------------------- jumping where it matters
      const field = hypot(me.x + 2322, me.z - 521) < 78
      party = field && /^(jump|dance|cheer)$/.test(mood) ? party + dt : 0
      if (field && (party > 3 || jumps.length >= 5) && last !== "fifth") {
        last = "fifth"
        crack("fifth")
      } else if (!field && last === "fifth") last = ""
      // ------------------------------------------ and dressing for the night
      const street =
          me.x > -1060 &&
          me.x < -190 &&
          abs(me.z + 14) < 13 &&
          scene === "halloween",
        odd =
          look.who !== "person" ||
          /^(pirate|wizard|viking|bird|tree|loon|fox|shako|stovepipe|dish|scoop)$/.test(
            look.hat,
          ) ||
          /^(wings|butterfly|cape|shell)$/.test(look.back)
      dressedUp = street && odd ? dressedUp + dt : 0
      if (dressedUp > 4 && last !== "costume") {
        last = "costume"
        crack("costume")
      }
    },
    drop() {
      props.forEach((p) => p.drop())
      props.clear()
      cow?.drop()
      coon?.drop()
      bird?.drop()
      flock.forEach((d) => d.body.drop())
      flock = []
    },
  }
}
export type Oddities = ReturnType<typeof oddities>
