import type { Bit } from "./engine"
import { edge, saw } from "./ladder"
import { any, cheer, clamp, type Field, type P2, type Sport } from "./play"
import { beam, folk, frozen, ICE, lit, notice, probe, romp } from "./romp"

// In February of 1979 the Statue of Liberty turned up on Lake Mendota, up to her nose
// in the ice. It took some students a while. You've got until the sun comes up.
const { sin, cos, hypot, atan2, max, min, floor, ceil, PI, random } = Math
const SITE: P2 = [-1215, -352],
  G = 0x7ac8a8,
  D = 0x5aa88a
const PARTS: { name: string; bits: Bit[]; at: [number, number, number] }[] = [
  {
    name: "her face",
    at: [0, 0, 0],
    bits: [
      [0, 0, 0, 3.6, 3.4, 3.4, G, 0.25],
      [-0.8, 2, 1.72, 0.7, 0.3, 0.1, D, 0.2],
      [0.8, 2, 1.72, 0.7, 0.3, 0.1, D, 0.2],
      [0, 0.8, 1.8, 0.6, 1.4, 0.5, G, 0.3],
      [-0.8, 2.4, 1.74, 0.9, 0.16, 0.14, D, 0.2],
      [0.8, 2.4, 1.74, 0.9, 0.16, 0.14, D, 0.2],
    ],
  },
  {
    name: "her hair",
    at: [0, 0, -0.5],
    bits: [
      [0, 0, -1.2, 4.3, 3.6, 2, D, 0.2],
      [-2, 0, 0, 0.6, 3, 2.6, D, 0.2],
      [2, 0, 0, 0.6, 3, 2.6, D, 0.2],
    ],
  },
  {
    name: "the crown",
    at: [0, 3.4, 0],
    bits: [
      [0, 0, 0, 4, 0.9, 3.7, G, 0.3],
      ...Array.from({ length: 7 }, (_, i): Bit[] => {
        const a = (i - 3) * 0.5
        return [
          [sin(a) * 2.3, 0.7 + cos(a) * 0.9, 0, 0.4, 1.2, 0.4, G, 0.35],
          [sin(a) * 2.9, 1.3 + cos(a) * 1.5, 0, 0.26, 0.9, 0.26, G, 0.35],
        ]
      }).flat(),
    ],
  },
  {
    name: "the arm",
    at: [6.4, 0, 0],
    bits: [
      [0, 0, 0, 1.5, 5, 1.5, G, 0.25],
      [0, 0, 0, 2.1, 1.2, 2.1, D, 0.2],
      [0, 5, 0, 1.7, 1, 1.4, G, 0.3],
    ],
  },
  {
    name: "the torch",
    at: [6.4, 6, 0],
    bits: [
      [0, 0, 0, 0.7, 1.4, 0.7, G, 0.3],
      [0, 1.4, 0, 1.9, 0.4, 1.9, G, 0.3],
      [0, 1.8, 0, 1.3, 1, 1.3, 0xffd04a, 1],
      [0, 2.8, 0, 0.8, 0.9, 0.8, 0xffb03a, 1],
      [0, 3.7, 0, 0.4, 0.6, 0.4, 0xffe08a, 1],
    ],
  },
]
export function hauling(w: Field): Sport {
  const { hands: k, engine: e } = w,
    ice = frozen(w.ground, e.height),
    r = romp(w, {
      at: [-1236, -258],
      yaw: PI,
      run: 6.4,
      sprint: 9.2,
      far: 8,
      up: 4.4,
      jump: 0,
      ground: ice,
    }),
    { me, f, bits, kit } = r,
    // Left out along the edge of the ice, as far as anybody could get them.
    homes: P2[] = [-168, -112, -62, 74, 136].map((x) => {
      const u = SITE[0] + x + any(-16, 16)
      // The shore isn't straight. Walk in from the lake until there's land.
      let v = -330
      while (v < -262 && e.height(u, v + 7) < -0.2) v += 2
      return [u, v]
    })
  homes.sort(() => random() - 0.5)
  const parts = PARTS.map((p, i) => ({
      ...p,
      x: homes[i][0],
      z: homes[i][1],
      yaw: any(0, 6),
      up: false,
      set: 0,
      prop: kit.make(p.bits),
    })),
    sled = kit.make([
      [0, 0.14, 0, 4.4, 0.16, 3.6, 0x9a7040],
      [-1.6, 0, 0, 0.2, 0.16, 4.2, 0x5a3a24],
      [1.6, 0, 0, 0.2, 0.16, 4.2, 0x5a3a24],
    ]),
    // Where the ice is thinking about it.
    thin = Array.from({ length: 5 + floor(edge(6)) }, () => ({
      x: SITE[0] + any(-95, 95),
      z: any(-335, -278),
      r: any(4, 6.5),
      t: 0,
    })).filter((q) => hypot(q.x - SITE[0], q.z - SITE[1]) > 18),
    guards = folk(
      r,
      1 + floor(edge(2.9)),
      r.strew(6, [-1240, -285], 110, 40, 45),
    ),
    beats = guards.list.map((q) => ({ q, to: [q.x, q.z] as P2, hush: 0 })),
    long = 200 - edge(45)
  let left = long,
    over = 0,
    score = 0,
    have: (typeof parts)[0] | null = null,
    raise = 0,
    built = 0,
    wet = 0,
    caught = 0,
    tilt = 0
  w.shout("Quick, before anybody’s up")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      const home = r.far(...SITE)
      r.step(
        dt,
        time,
        raise > 0 ? 0 : have ? 0.66 : 1,
        !!over || raise > 0 || wet > 0,
      )
      wet = max(0, wet - dt)
      // ------------------------------------------------------------ hauling
      const near = have
        ? null
        : parts.find((p) => !p.set && r.far(p.x, p.z) < 4)
      if (k.hits && !over && raise <= 0) {
        if (have) {
          if (home < 13) {
            raise = 0.01
            w.sound("click")
          } else {
            have = null
            w.sound("thud")
          }
        } else if (near) {
          have = near
          w.sound("grab")
          w.shout(`You’ve got ${near.name}`)
        }
      } else if (raise > 0 && have) {
        raise += dt
        // Up it goes, a bit crooked, then a bit crooked the other way.
        tilt = sin(raise * (2 + edge(1.4)) * 1.6) * 0.5
        if (k.hits && raise > 0.4) {
          const v = 1 - Math.abs(tilt) / 0.5,
            got = v > 0.86 ? 160 : floor(50 + v * 80)
          have.set = v > 0.86 ? 0.001 : tilt
          have.up = true
          built++
          score += got
          saw(v > 0.6, 3)
          w.sound(v > 0.86 ? "perfect" : "thud")
          w.shout(
            v > 0.86
              ? `Dead straight +${got}`
              : `Good enough from shore +${got}`,
          )
          cheer(bits, SITE[0] + have.at[0], ICE + have.at[1] + 3, SITE[1], 24)
          have = null
          raise = 0
        }
      }
      if (have && !have.up) {
        if (raise > 0) {
          have.x = SITE[0] + have.at[0]
          have.z = SITE[1] + have.at[2]
        } else {
          const d = hypot(have.x - me.x, have.z - me.z)
          if (d > 4.2) {
            have.yaw = atan2(me.x - have.x, me.z - have.z)
            have.x += sin(have.yaw) * (d - 4.2)
            have.z += cos(have.yaw) * (d - 4.2)
          }
        }
      }
      for (const p of parts) {
        const on = p.up || (p === have && raise > 0),
          y = (ice.low(p.x, p.z) ?? ICE) + (p === have && !on ? 0.3 : 0)
        if (on)
          p.prop.at(
            SITE[0] + p.at[0],
            ICE - 0.2 + p.at[1] + (p === have ? 0.6 : 0),
            SITE[1] + p.at[2],
            0,
            0,
            p === have ? tilt : p.set * 0.4,
          )
        else p.prop.at(p.x, y, p.z, p.yaw)
      }
      sled.show(!!have && raise <= 0)
      if (have && raise <= 0)
        sled.at(
          have.x,
          (ice.low(have.x, have.z) ?? ICE) + 0.02,
          have.z,
          have.yaw,
        )
      // ------------------------------------------------------------ thin ice
      for (const q of thin) {
        const on = r.far(q.x, q.z) < q.r
        q.t = clamp(
          q.t + (on ? dt * (have ? 0.9 : 0.36) * (1 + edge(0.5)) : -dt * 0.3),
        )
        if (on && random() < dt * 4) w.sound("crackle")
        if (q.t >= 1 && !over) {
          q.t = 0
          wet = 1.5
          left -= 8
          saw(false, 2)
          w.sound("splash")
          w.shout("Through it. Eight cold seconds", true)
          const a = atan2(me.x - q.x, me.z - q.z)
          me.x = q.x + sin(a) * (q.r + 1.5)
          me.z = q.z + cos(a) * (q.r + 1.5)
        }
      }
      // --------------------------------------------------------- the night watch
      let worst = 0
      for (const b of beats) {
        const { q } = b
        if (!over)
          q.n =
            b.hush > 0
              ? 0
              : notice(r, q, dt, 9.5 + edge(4), 0.36, have ? 1 : 0.8)
        worst = max(worst, q.n)
        if (q.n >= 1 && !over && b.hush <= 0) {
          caught++
          left -= 10
          b.hush = 11
          // Off to tell somebody about it.
          b.to = [q.x + (q.x > SITE[0] ? 60 : -60), -290]
          q.n = 0
          saw(false, 2)
          w.sound("whistle")
          w.shout("“Is that a nose?” Ten seconds explaining", true)
          have = null
          raise = 0
        }
        b.hush = max(0, b.hush - dt)
        if (
          guards.go(q, b.to[0], b.to[1], 1.7 + edge(0.7), dt, 1.2) ||
          random() < dt * 0.04
        ) {
          const s = r.open(-1240 + any(-110, 110), any(-318, -262), 8)
          if (s) b.to = [s[0], s[2]]
        }
        guards.draw(q, time, { hold: 0.7 })
      }
      if (!over && (built === 5 || left <= 0)) {
        over = 0.01
        const spare = built === 5 ? floor(max(0, left) * 5) + 200 : 0
        score += spare
        w.sound(built === 5 ? "all" : "bells")
        w.done({
          score,
          text:
            built === 5
              ? "The sun came up, and there she was. It’ll be in every paper by lunch."
              : built > 2
                ? "From the shore it looks like somebody very large is taking a bath."
                : "Some green lumps on a lake. Art, possibly.",
          rows: [
            ["Pieces up", `${built} of 5`],
            [
              "Went through",
              wet || thin.some((q) => q.t) ? "Once or twice" : "Stayed dry",
            ],
            ["Explained it", String(caught)],
          ],
        })
      }
      const to = have
        ? SITE
        : (parts
            .filter((p) => !p.up)
            .sort((a, b) => r.far(a.x, a.z) - r.far(b.x, b.z))[0] ?? null)
      bits.draw(dt, -1e9, (put) => {
        for (const q of thin)
          for (let i = 0; i < 16; i++) {
            const a = i * 0.3927 + q.r
            put(
              q.x + sin(a) * q.r * (0.86 + 0.14 * sin(i * 5)),
              ICE + 0.06,
              q.z + cos(a) * q.r * (0.86 + 0.14 * sin(i * 5)),
              0.2 + q.t * 0.3,
              q.t > 0.5 ? 0xff6a4a : 0x4a90c0,
              0.9,
            )
            if (q.t > 0.15)
              put(
                q.x + sin(a) * q.r * q.t * 0.8,
                ICE + 0.06,
                q.z + cos(a) * q.r * q.t * 0.8,
                0.16,
                0x2a5a80,
                0.7,
              )
          }
        for (const b of beats) beam(r, put, b.q, 11, 0.38, lit(b.q.n))
        if (have && raise <= 0)
          for (let i = 1; i < 9; i++)
            put(
              me.x + (have.x - me.x) * (i / 9),
              me.y + 0.9 - i * 0.07,
              me.z + (have.z - me.z) * (i / 9),
              0.09,
              0xe0d0b0,
              0.5,
            )
        if (Array.isArray(to)) {
          r.point(put, to[0], to[1], ICE, time, 0x7addd6)
          r.ring(put, SITE[0], SITE[1], ICE, 12, 0x7addd6, time * 0.2, 40)
        } else if (to)
          r.point(put, to.x, to.z, ice.low(to.x, to.z) ?? ICE, time, 0xffd04a)
        // Morning, coming.
        const dawn = clamp(1 - left / 60)
        for (let i = 0; i < 20 * dawn; i++)
          put(
            -900 + i * 14,
            10 + dawn * 26,
            -760 + i * 6,
            6,
            i % 2 ? 0xffb070 : 0xff8a70,
            1,
          )
      })
      probe.bad = guards.list
      probe.n =
        raise > 0
          ? Math.abs(tilt) < 0.09
            ? 2
            : 1
          : have
            ? home < 11
              ? 3
              : 0
            : near
              ? 3
              : 0
      if (!to) probe.to = null
      f.big = String(score)
      f.small = over
        ? ""
        : `${ceil(max(0, left))}s to sunrise. ${raise > 0 ? "Hold it straight" : have ? `Get ${have.name} to the hole` : `${built} of 5 up`}`
      f.main = over
        ? ""
        : raise > 0
          ? "There"
          : have
            ? home < 13
              ? "Stand it up"
              : "Let go"
            : near
              ? "Tie on"
              : ""
      f.bar = raise > 0 ? tilt + 0.5 : worst > 0.05 ? worst : -1
      f.lo = raise > 0 ? 0.36 : 0
      f.hi = raise > 0 ? 0.58 : 0.01
      void [min, cos]
      return f
    },
    drop() {
      r.drop()
    },
  }
}
