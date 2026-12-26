import { bodyOf } from "./beasts"
import type { Limb } from "./engine"
import { edge, saw } from "./ladder"
import {
  any,
  cheer,
  clamp,
  posed,
  stride,
  type Field,
  type Sport,
} from "./play"
import { folk, probe, romp } from "./romp"

// Bascom Hill in November, from about eight inches off the ground. Trees to climb,
// things to glide between, two neighbors who watch where you dig, and a hawk.
const { sin, cos, hypot, atan2, max, min, floor, ceil, PI, abs } = Math
const CHEEKS = 6
export function hoarding(w: Field): Sport {
  const { hands: k, engine: e } = w,
    body: Limb[] = bodyOf("squirrel"),
    r = romp(w, {
      at: [-1556, -34],
      yaw: -2,
      run: 8.4,
      far: 5.4,
      up: 2.3,
      body,
      size: 0.9,
      leash: 92,
      jump: 0,
      wide: 0.2,
    }),
    { me, f, bits, kit } = r,
    fig = kit.figure(body),
    p = posed(0.95),
    // The trees that are near enough, biggest first.
    trees = e
      .trees(-1540, -62, 78)
      .filter((t) => t[3] > 4.5)
      .slice(0, 46),
    nuts: { x: number; y: number; z: number; up: boolean; t: number }[] = [],
    caches: { x: number; y: number; z: number; n: number }[] = [],
    rivals = folk(
      r,
      2 + floor(edge(2.4)),
      r.strew(5, [-1530, -60], 50, 20),
      () => bodyOf("squirrel coat=5a4a48"),
    ),
    long = 115
  w.engine.empty([-1640, -1430, -150, 30])
  const sow = (n: {
    t: number
    x: number
    y: number
    z: number
    up: boolean
  }) => {
    const t = trees[floor(Math.random() * trees.length)]
    n.up = !!t && Math.random() < 0.6
    if (n.up && t) {
      const a = any(0, 6.28)
      n.x = t[0] + sin(a) * 0.55
      n.z = t[2] + cos(a) * 0.55
      n.y = t[1] + any(0.35, 0.62) * t[3]
    } else {
      const s = r.open(-1540 + any(-62, 62), -62 + any(-52, 52), 8) ?? r.start
      n.x = s[0]
      n.y = s[1] + 0.1
      n.z = s[2]
    }
    n.t = 0
    return n
  }
  for (let i = 0; i < 34; i++)
    nuts.push(sow({ x: 0, y: 0, z: 0, up: false, t: 0 }))
  let left = long,
    full = 0,
    score = 0,
    buried = 0,
    lost = 0,
    over = 0,
    // On a trunk: which one, and how far round.
    on: (typeof trees)[0] | null = null,
    round_ = 0,
    vx = 0,
    vz = 0,
    flying = false,
    hawk = any(15, 20),
    dive = 0,
    hits = 0,
    bury = 0
  const H = { x: 0, y: 0, z: 0, a: 0 }
  const spill = (n: number) => {
    const g = min(full, n)
    full -= g
    lost += g
    for (let i = 0; i < g * 3; i++)
      bits.add(
        me.x,
        me.y + 0.5,
        me.z,
        any(-3, 3),
        any(1, 4),
        any(-3, 3),
        0xb98a58,
        0.13,
        1,
      )
  }
  w.shout("Fill your cheeks")
  r.show(false)
  return {
    frame(dt, time) {
      if (!over) left -= dt
      const free = !over && me.stun <= 0,
        lean = min(1, hypot(k.x, k.y))
      f.main = on || !flying ? "Jump" : "Glide"
      f.second = full && !on && !flying ? "Bury" : ""
      if (on) {
        // ------------------------------------------------------- on a trunk
        const top = on[1] + on[3] * 0.66
        r.cam -= k.dx * 2.4
        me.y = clamp(me.y + (free ? k.y : 0) * 6.6 * dt, on[1] + 0.1, top)
        round_ -= (free ? k.x : 0) * 2.6 * dt
        const rad = 0.34 + on[3] * 0.012
        me.x = on[0] + sin(round_) * rad
        me.z = on[2] + cos(round_) * rad
        me.yaw = round_ + PI
        me.beat += abs(k.y) * dt * 16
        me.pace = min(1, lean) * 1.3
        if (free && k.hits) {
          on = null
          flying = true
          me.vy = 5.4
          vx = sin(r.cam) * 8.5
          vz = cos(r.cam) * 8.5
          me.yaw = r.cam
          w.sound("dash")
        } else if (free && me.y <= on[1] + 0.12 && k.y < -0.2) on = null
      } else if (flying) {
        // --------------------------------------------------------- in the air
        r.cam -= k.dx * 2.4 + k.x * dt * 1.1
        const glide = k.main && me.vy < 1.5
        me.vy -= (glide ? 5 : 19) * dt
        if (glide) {
          me.vy = max(me.vy, -2.5)
          const s = 9.8
          vx += (sin(r.cam) * s - vx) * (1 - Math.exp(-dt * 3))
          vz += (cos(r.cam) * s - vz) * (1 - Math.exp(-dt * 3))
        }
        me.x += vx * dt
        me.z += vz * dt
        me.y += me.vy * dt
        me.yaw = atan2(vx, vz)
        const t = trees.find(
          (t) =>
            hypot(t[0] - me.x, t[2] - me.z) < 0.85 &&
            me.y < t[1] + t[3] * 0.66 &&
            me.y > t[1],
        )
        if (t && me.vy < 3) {
          on = t
          flying = false
          round_ = atan2(me.x - t[0], me.z - t[2])
          w.sound("tock")
          if (glide) score += 5
        }
        const h = r.ground.floor(me.x, me.z, me.y + 0.5)
        if (h === null) {
          vx *= -0.4
          vz *= -0.4
          me.x += vx * dt * 3
          me.z += vz * dt * 3
          if (e.height(me.x, me.z) > me.y) me.y = e.height(me.x, me.z)
        } else if (me.y <= h) {
          me.y = h
          me.vy = 0
          flying = false
        }
      } else {
        r.step(dt, time, 1 - full * 0.035, !!over)
        if (free && k.hits) {
          flying = true
          me.vy = 7
          vx = sin(me.yaw) * me.go
          vz = cos(me.yaw) * me.go
          w.sound("dash")
        }
        const t =
          free && k.y > 0.25 && !flying
            ? trees.find((t) => hypot(t[0] - me.x, t[2] - me.z) < 0.95)
            : undefined
        if (t) {
          on = t
          round_ = atan2(me.x - t[0], me.z - t[2])
          me.y += 0.3
        }
      }
      if (on || flying) {
        me.up = false
        r.look(dt, on ? 6.6 : 6, 2.6)
      }
      // ------------------------------------------------------------ drawing them
      stride(p, me.beat * 1.7, min(1.5, me.pace), time)
      p.x = me.x
      p.y = me.y + 0.02
      p.z = me.z
      p.yaw = me.yaw
      p.pitch = on
        ? (-PI / 2) * (k.y < -0.2 ? -1 : 1)
        : flying
          ? k.main && me.vy < 1
            ? 0.12
            : -me.vy * 0.05
          : 0
      if (flying) {
        p.side[2] = p.side[4] = -1.1
        p.side[3] = p.side[5] = 1.1
      }
      p.floor = r.ground.floor(me.x, me.z, me.y + 0.5) ?? me.y
      p.size = 0.95 + full * 0.02
      fig.pose(p)
      // ----------------------------------------------------------------- acorns
      for (const n of nuts) {
        if (n.t > 0) {
          n.t -= dt
          if (n.t <= 0) sow(n)
          continue
        }
        if (over || full >= CHEEKS) continue
        if (hypot(n.x - me.x, n.y - me.y - 0.3, n.z - me.z) < 1.05) {
          full++
          n.t = any(8, 16)
          score += n.up ? 8 : 4
          w.sound("pop")
          if (full === CHEEKS) w.shout("Cheeks full. Bury them")
        }
      }
      if (k.hits2 && full && !on && !flying && !over && bury <= 0) {
        if (e.grass(me.x, me.z) === null) w.shout("Not in the sidewalk", true)
        else if (caches.some((c) => r.far(c.x, c.z) < 7))
          w.shout("Too close to another one", true)
        else {
          bury = 0.6
          me.stun = 0.5
          caches.push({ x: me.x, y: me.y, z: me.z, n: full })
          const near = rivals.list.some((q) => r.far(q.x, q.z) < 13),
            got = full * (near ? 12 : 18) + (full === CHEEKS ? 30 : 0)
          buried += full
          score += got
          full = 0
          saw(true, 2)
          w.sound("thump")
          w.shout(near ? `+${got}. Somebody saw that` : `+${got}. Nobody saw`)
          for (let i = 0; i < 12; i++)
            bits.add(
              me.x,
              me.y + 0.2,
              me.z,
              any(-2, 2),
              any(1, 3),
              any(-2, 2),
              0x6a4a34,
              0.1,
              0.6,
            )
        }
      }
      bury -= dt
      // ----------------------------------------------------------- the neighbors
      for (const q of rivals.list) {
        const c = caches[q.seed % max(1, caches.length)]
        if (c && !over) {
          if (rivals.go(q, c.x, c.z, 4.2 + edge(2), dt, 0.8)) {
            q.wait -= dt
            if (q.wait < 0) {
              c.n--
              score = max(0, score - 12)
              lost++
              q.wait = any(5, 8)
              q.seed = floor(any(0, 999))
              w.sound("chitter")
              if (c.n <= 0) caches.splice(caches.indexOf(c), 1)
              q.seed = floor(any(0, 999))
              if (r.far(q.x, q.z) > 6)
                w.shout("Somebody’s in your acorns", true)
            }
          }
          if (r.far(q.x, q.z) < 1.5) {
            // Seen off, up the nearest tree, in spirit.
            const a = atan2(q.x - me.x, q.z - me.z),
              s = r.open(q.x + sin(a) * 26, q.z + cos(a) * 26, 10)
            if (s) {
              q.x = s[0]
              q.y = s[1]
              q.z = s[2]
            }
            q.seed = floor(any(0, 999))
            q.wait = 3
            score += 15
            w.sound("chitter")
            w.shout("Seen off +15")
          }
        } else rivals.amble(q, dt, [-1540, -62], 40, 2.6)
        rivals.draw(q, time)
      }
      // --------------------------------------------------------------- the hawk
      hawk -= over ? 0 : dt
      const safe = on
        ? me.y < on[1] + on[3] * 0.5
        : trees.some((t) => r.far(t[0], t[2]) < 2.1)
      if (hawk < 3.2 && hawk + dt >= 3.2) {
        w.sound("screech")
        w.shout("Hawk! Get to a trunk", true)
      }
      if (hawk < 3.2 && hawk > 0) {
        H.a += dt * 2.6
        const q = hawk / 3.2
        H.x = me.x + sin(H.a) * 7 * q
        H.z = me.z + cos(H.a) * 7 * q
        H.y = me.y + 4 + q * 13
      } else if (hawk <= 0 && dive <= 0) {
        dive = 0.55
        hawk = any(16, 24) - edge(6)
        if (safe) {
          score += 25
          saw(true, 2)
          w.shout("Missed you +25")
        } else {
          hits++
          saw(false, 3)
          spill(CHEEKS)
          r.knock(H.x, H.z)
          on = null
          w.sound("gasp")
          w.shout(
            hits > 2 ? "That’s lunch" : "Got away. Dropped everything",
            true,
          )
          if (hits > 2) left = 0
        }
      }
      if (dive > 0) {
        dive -= dt
        H.y += dt * 30
        H.x += dt * 16
      }
      if (!over && left <= 0) {
        over = 0.01
        // What's still in the ground at the end is what counts for spring.
        const kept = caches.reduce((n, c) => n + c.n, 0)
        score += kept * 6
        w.sound("bells")
        if (kept > 25) cheer(bits, me.x, me.y + 2, me.z, 40)
        w.done({
          score,
          text:
            hits > 2
              ? "The hawk had a very good day. You had most of one."
              : kept > 35
                ? "It’s going to be a long, warm, well-fed winter. You’ll forget where half of them are, and that’s how you get oaks."
                : "Enough to get to February, if February’s short.",
          rows: [
            ["Still buried", String(kept)],
            ["Buried in all", String(buried)],
            ["Lost", String(lost)],
          ],
        })
      }
      bits.draw(dt, -1e9, (put) => {
        for (const n of nuts) {
          if (n.t > 0) continue
          const y = n.y + sin(time * 3 + n.x) * 0.06
          put(n.x, y, n.z, 0.24, 0xc8863c, 0.6)
          put(n.x, y + 0.16, n.z, 0.27, 0x6a4630, 0.3)
          put(n.x, y + 0.3, n.z, 0.07, 0x4a3024, 0.2)
        }
        for (const c of caches) {
          put(c.x, c.y + 0.02, c.z, 0.5, 0x6a4a34, 0.1)
          for (let i = 0; i < c.n; i++)
            put(
              c.x + sin(i) * 0.3,
              c.y + 0.9 + i * 0.14,
              c.z + cos(i) * 0.3,
              0.09,
              0x7addd6,
              1,
            )
        }
        if (hawk < 3.2 || dive > 0) {
          const flap = sin(time * 9) * 0.5
          for (const s of [-1, 1])
            for (let i = 1; i < 5; i++)
              put(
                H.x + cos(H.a) * s * i * 0.42,
                H.y + flap * i * 0.22,
                H.z - sin(H.a) * s * i * 0.42,
                0.44,
                i > 3 ? 0x3a2a24 : 0x8a5a38,
                0.1,
              )
          put(H.x, H.y, H.z, 0.62, 0xa8744a, 0.1)
          if (hawk > 0 && dive <= 0)
            r.ring(
              put,
              me.x,
              me.z,
              me.y,
              0.6 + hawk,
              safe ? 0x7addd6 : 0xff5a4a,
              time * 3,
              24,
            )
        }
        if (full >= CHEEKS) {
          probe.to = { x: r.start[0], z: r.start[2] }
        } else {
          let b: (typeof nuts)[0] | null = null
          for (const n of nuts)
            if (n.t <= 0 && !n.up && (!b || r.far(n.x, n.z) < r.far(b.x, b.z)))
              b = n
          if (b) probe.to = { x: b.x, z: b.z }
        }
        probe.n = full
      })
      f.big = String(score)
      f.small = over
        ? ""
        : `${ceil(max(0, left))}s, cheeks ${full} of ${CHEEKS}`
      f.bar = -1
      return f
    },
    drop() {
      w.engine.empty(null)
      r.drop()
    },
  }
}
