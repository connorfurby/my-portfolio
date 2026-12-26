import type { Bit } from "./engine"
import { edge, saw } from "./ladder"
import { stands } from "./larder"
import { any, cheer, clamp, type Field, type Sport } from "./play"
import { folk, probe, romp } from "./romp"

// One red tomato. One Saturday morning. Somebody here has a cow, and everybody here
// wants something.
const { sin, cos, max, min, floor, ceil, random, hypot } = Math
const W = 0xfff6ec
const GOODS: { name: string; a: string; worth: number; bits: Bit[] }[] = [
  {
    name: "tomato",
    a: "a tomato",
    worth: 1,
    bits: [
      [0, 0, 0, 0.42, 0.36, 0.42, 0xe0382a, 0.3],
      [0, 0.36, 0, 0.2, 0.08, 0.2, 0x4a9a3a],
    ],
  },
  {
    name: "corn",
    a: "a dozen ears of corn",
    worth: 6,
    bits: [
      [0, 0, 0, 0.8, 0.4, 0.5, 0xb07a4a],
      ...[-0.24, 0, 0.24].map((x): Bit => [
        x,
        0.3,
        0,
        0.18,
        0.5,
        0.18,
        0xffd04a,
        0.3,
      ]),
    ],
  },
  {
    name: "honey",
    a: "a case of honey",
    worth: 20,
    bits: [
      [0, 0, 0, 0.8, 0.3, 0.6, 0x9a7040],
      ...[-0.2, 0.2].flatMap((x): Bit[] => [
        [x, 0.3, 0, 0.3, 0.36, 0.3, 0xffb03a, 0.5],
        [x, 0.66, 0, 0.24, 0.1, 0.24, W],
      ]),
    ],
  },
  {
    name: "cheese",
    a: "a whole wheel of cheddar",
    worth: 60,
    bits: [
      [0, 0, 0, 0.66, 0.34, 0.96, 0xffb03a, 0.3],
      [0, 0, 0, 0.96, 0.34, 0.66, 0xffb03a, 0.3],
    ],
  },
  {
    name: "fiddle",
    a: "a fiddle",
    worth: 140,
    bits: [
      [0, 0, 0, 0.44, 0.14, 0.6, 0xa85a2a, 0.2],
      [0, 0.04, 0.6, 0.1, 0.1, 0.7, 0x3a2418],
      [0.36, 0, 0.1, 0.05, 0.05, 1.1, 0x5a3a24],
    ],
  },
  {
    name: "bicycle",
    a: "a bicycle",
    worth: 300,
    bits: [
      [0, 0.1, 0.6, 0.08, 0.7, 0.7, 0x2a2440],
      [0, 0.1, -0.6, 0.08, 0.7, 0.7, 0x2a2440],
      [0, 0.6, 0, 0.08, 0.1, 1.1, 0x4a90e2, 0.3],
      [0, 0.9, 0.5, 0.6, 0.08, 0.08, 0x2a2440],
      [0, 0.86, -0.4, 0.2, 0.1, 0.34, 0x5a3a24],
    ],
  },
  {
    name: "canoe",
    a: "a canoe",
    worth: 650,
    bits: [
      [0, 0, 0, 0.8, 0.44, 2.8, 0x2f7a4a, 0.2],
      [0, 0.1, 1.6, 0.4, 0.5, 0.6, 0x2f7a4a, 0.2],
      [0, 0.1, -1.6, 0.4, 0.5, 0.6, 0x2f7a4a, 0.2],
      [0, 0.36, 0, 0.6, 0.1, 2.4, 0xd8a060],
    ],
  },
  {
    name: "cow",
    a: "a cow",
    worth: 1500,
    bits: [
      [0, 0.6, 0, 0.8, 0.8, 1.5, W, 0.2],
      [0.2, 0.9, 0.2, 0.46, 0.52, 0.6, 0x2a2030],
      [-0.2, 0.7, -0.4, 0.45, 0.5, 0.5, 0x2a2030],
      [0, 1.2, 0.95, 0.5, 0.5, 0.5, W, 0.2],
      [0, 1.16, 1.24, 0.4, 0.26, 0.16, 0xf0a0b0],
      [0, 0.5, -0.4, 0.4, 0.16, 0.4, 0xf0a0b0],
      ...[-0.26, 0.26].flatMap((x) =>
        [-0.5, 0.5].map((z): Bit => [x, 0, z, 0.2, 0.62, 0.2, W]),
      ),
    ],
  },
]
const NO = [
  "Can’t use one of those",
  "Had one. Sold it",
  "Not today",
  "My husband would kill me",
  "Come back with something better",
]
export function haggling(w: Field): Sport {
  const { hands: k } = w,
    r = romp(w, {
      at: [-140, 22],
      yaw: 0.4,
      run: 7.2,
      sprint: 10.6,
      far: 6.6,
      up: 3.6,
      jump: 0,
    }),
    { me, f, bits, kit } = r,
    // The nearest dozen stalls to where they come in.
    near = [...stands].sort(
      (a, b) =>
        hypot(a.at[0] + 140, a.at[1] - 22) - hypot(b.at[0] + 140, b.at[1] - 22),
    ),
    places: [number, number, number][] = []
  for (const s of near) {
    if (places.length >= 13) break
    const [x, z] = s.at,
      p = r.open(x + Math.sign(x) * 2.6, z + Math.sign(z) * 2.6, 6)
    if (p && !places.some((q) => hypot(q[0] - p[0], q[2] - p[2]) < 6))
      places.push(p)
  }
  places.sort(() => random() - 0.5)
  const them = folk(r, places.length, places),
    // Two people for most things, so there's a choice of who to talk to.
    each = them.list.map((q, i) => {
      const want = i < 7 ? i : 1 + floor(random() * 5)
      return {
        q,
        want,
        give: min(7, want + 1),
        shut: 0,
        no: floor(random() * NO.length),
      }
    }),
    show = GOODS.map((g) => kit.make(g.bits))
  let have = 0,
    left = 165 - edge(35),
    over = 0,
    at: (typeof each)[0] | null = null,
    talk = 0,
    bar = 0,
    trades = 0,
    perfect = 0,
    told = "",
    extra = 0
  w.shout("One tomato to your name")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      r.step(dt, time, talk > 0 ? 0 : have >= 6 ? 0.8 : 1, !!over || talk > 0)
      let close: (typeof each)[0] | null = null,
        cd = 3.1,
        to: (typeof each)[0] | null = null,
        td = 1e9
      for (const v of each) {
        const d = r.far(v.q.x, v.q.z),
          mine = v.want === have && v.shut <= 0
        v.shut = max(0, v.shut - dt)
        if (d < cd) {
          cd = d
          close = v
        }
        if (mine && d < td) {
          td = d
          to = v
        }
        v.q.yaw =
          d < 9
            ? Math.atan2(me.x - v.q.x, me.z - v.q.z)
            : v.q.yaw + sin(time * 0.4 + v.q.seed) * dt * 0.3
        // They wave when they see something they want go by.
        them.draw(v.q, time, { wave: mine && d < 26 && talk <= 0 ? 1 : 0 })
      }
      const deal =
        close && close.want === have && close.shut <= 0 ? close : null
      // --------------------------------------------------------- the haggle
      if (talk > 0 && at) {
        talk += dt
        const pace = 1.5 + have * 0.16 + edge(1.3)
        bar = 0.5 + 0.5 * sin(talk * pace * 2 - 1.4)
        const mid = 0.8 - have * 0.02,
          wide = 0.17 - edge(0.07)
        f.bar = bar
        f.lo = mid - wide / 2
        f.hi = mid + wide / 2
        if (k.hits && talk > 0.25) {
          const good = bar > f.lo && bar < f.hi,
            ok = bar > 0.42
          talk = 0
          if (good && at.give < 7 && random() < 0.55) {
            have = min(7, at.give + 1)
            perfect++
            extra += 40
            w.shout(`They threw in an upgrade. You’ve got ${GOODS[have].a}`)
          } else if (good || ok) {
            have = at.give
            if (good) {
              perfect++
              extra += 40
            }
            w.shout(
              `${good ? "Shook on it" : "Done"}. You’ve got ${GOODS[have].a}`,
            )
          } else {
            at.shut = 9
            left -= 4
            saw(false, 2)
            w.sound("ouch")
            w.shout("You pushed it. They’re helping somebody else", true)
          }
          if (good || ok) {
            trades++
            saw(true, good ? 3 : 1)
            w.sound(good ? "perfect" : "coin")
            cheer(bits, me.x, me.y + 2.4, me.z, 18)
            // Somebody has to want the next thing.
            at.want = floor(random() * 7)
            at.give = min(7, at.want + 1)
            at.shut = 6
            if (!each.some((v) => v.want === have) && have < 7) {
              const v = each.filter((v) => v !== at)[
                floor(random() * (each.length - 1))
              ]
              v.want = have
              v.give = min(7, have + 1)
              v.shut = 0
            }
          }
        }
      } else {
        f.bar = -1
        if (k.hits && !over && close) {
          if (deal) {
            at = deal
            talk = 0.01
            w.sound("tap")
          } else {
            w.sound("tock")
            w.shout(
              close.shut > 0
                ? "Give them a minute"
                : `${NO[close.no]}. They want ${GOODS[close.want].a}`,
              true,
            )
            close.no = floor(random() * NO.length)
          }
        }
      }
      if (!over && (left <= 0 || have === 7)) {
        over = 0.01
        const score =
          GOODS[have].worth / 2 +
          extra +
          (have === 7 ? floor(left) * 4 : 0) +
          trades * 20
        w.sound(have === 7 ? "bellow" : "bells")
        w.done({
          score: floor(score),
          text:
            have === 7
              ? "A cow. From a tomato. She’s looking at you like you’ve got a plan."
              : have > 3
                ? `Home with ${GOODS[have].a}. The tomato’s none the wiser.`
                : `You’ve got ${GOODS[have].a}. It’s a nice one.`,
          rows: [
            ["Ended with", GOODS[have].name],
            ["Trades", String(trades)],
            ["Perfect haggles", String(perfect)],
          ],
        })
      }
      // ---------------------------------------------------------- what's what
      show.forEach((s, i) => {
        if (i === have) {
          const y = me.y + 1.9 + sin(time * 2) * 0.05
          s.show(true)
          s.at(
            me.x + (have === 7 ? sin(me.yaw) * -2 : 0),
            have === 7 ? me.y : y,
            me.z + (have === 7 ? cos(me.yaw) * -2 : 0),
            me.yaw,
            0,
            0,
            have === 7 ? 1.3 : 0.85,
          )
        } else s.show(false)
      })
      bits.draw(dt, -1e9, (put) => {
        for (const v of each) {
          const mine = v.want === have && v.shut <= 0,
            y = v.q.y + 2.4 + sin(time * 2 + v.q.seed) * 0.06
          put(v.q.x, y, v.q.z, mine ? 0.3 : 0.16, mine ? 0xffd04a : 0x8a80b0, 1)
          if (mine)
            for (let i = 0; i < 7; i++)
              put(
                v.q.x,
                y + 0.5 + ((i / 7 + time * 0.4) % 1) * 4,
                v.q.z,
                0.14,
                0xffd04a,
                1,
              )
        }
        if (close && !over)
          r.ring(
            put,
            close.q.x,
            close.q.z,
            close.q.y,
            1.1,
            deal ? 0x7ce0a0 : 0x8a80b0,
            time,
            14,
          )
      })
      told = close
        ? deal
          ? `Wants your ${GOODS[have].name}. Has ${GOODS[deal.give].a}`
          : close.shut > 0
            ? "Busy"
            : `Wants ${GOODS[close.want].a}`
        : `Holding ${GOODS[have].a}`
      probe.to = to ? { x: to.q.x, z: to.q.z } : null
      probe.n = talk > 0 ? (bar > f.lo && bar < f.hi ? 2 : 1) : deal ? 3 : 0
      f.big = GOODS[have].name
      f.small = over
        ? ""
        : `${ceil(max(0, left))}s. ${talk > 0 ? "Hold out for the green" : told}`
      f.main = over
        ? ""
        : talk > 0
          ? "Shake on it"
          : close
            ? deal
              ? "Haggle"
              : "Ask"
            : ""
      void clamp
      void any
      return f
    },
    drop() {
      r.drop()
    },
  }
}
