import type { Bit, Limb } from "./engine"
import { edge, saw } from "./ladder"
import {
  any,
  cheer,
  clamp,
  mix,
  posed,
  stride,
  type Field,
  type Sport,
} from "./play"
import { beam, folk, lit, notice, probe, romp } from "./romp"

// State Tech is an invented school with an invented ram. He's tied up outside
// Camp Randall the night before the game, and nobody asked him about any of it.
const { sin, cos, hypot, atan2, max, min, floor, ceil } = Math
const W = 0xf4ecdc,
  K = 0x3a3040,
  H = 0xc89a5a
const leg = (x: number, z: number): Limb => ({
  at: [x, 0.62, z],
  bits: [
    [x, 0.1, z, 0.18, 0.54, 0.18, K],
    [x, 0, z + 0.02, 0.2, 0.12, 0.24, 0x1a1433],
  ],
})
export const reginald: Limb[] = [
  {
    at: [0, 0.8, 0],
    bits: [
      [0, 0.52, 0, 0.78, 0.7, 1.24, W, 0.2],
      [0, 0.62, 0, 0.9, 0.5, 1.06, W, 0.2],
      [0, 1.1, -0.1, 0.62, 0.2, 0.9, W, 0.2],
      [0, 0.8, -0.68, 0.24, 0.24, 0.18, W, 0.2],
      // His team blanket. Teal and mustard, and he hates it.
      [0, 1.18, 0.02, 0.84, 0.14, 0.66, 0x2aa198, 0.3],
      [-0.44, 0.7, 0.02, 0.06, 0.56, 0.66, 0x2aa198, 0.3],
      [0.44, 0.7, 0.02, 0.06, 0.56, 0.66, 0x2aa198, 0.3],
      [-0.48, 0.86, 0.02, 0.03, 0.24, 0.26, 0xe0b030, 0.4],
      [0.48, 0.86, 0.02, 0.03, 0.24, 0.26, 0xe0b030, 0.4],
    ],
  },
  {
    at: [0, 1.2, 0.6],
    bits: [
      [0, 1.12, 0.78, 0.4, 0.46, 0.44, K, 0.15],
      [0, 1.08, 1.02, 0.28, 0.28, 0.2, K, 0.15],
      [0, 1.46, 0.7, 0.4, 0.16, 0.34, W, 0.2],
      ...[-1, 1].flatMap((s): Bit[] => [
        [s * 0.3, 1.4, 0.66, 0.16, 0.22, 0.24, H, 0.25],
        [s * 0.4, 1.3, 0.52, 0.16, 0.24, 0.22, H, 0.25],
        [s * 0.42, 1.12, 0.56, 0.15, 0.22, 0.2, H, 0.25],
        [s * 0.42, 1.04, 0.74, 0.13, 0.15, 0.2, H, 0.25],
        [s * 0.2, 1.38, 0.99, 0.06, 0.08, 0.04, 0xffe08a, 0.8],
      ]),
    ],
  },
  leg(-0.26, 0.4),
  leg(0.26, 0.4),
  leg(-0.26, -0.4),
  leg(0.26, -0.4),
]
export function borrowing(w: Field): Sport {
  const { hands: k } = w,
    r = romp(w, {
      at: [-2106, 468],
      yaw: -1.6,
      run: 4.4,
      sprint: 7.6,
      far: 7.4,
      up: 5.4,
      leash: 105,
    }),
    { me, f, bits, kit } = r,
    pen = r.open(-2164, 508, 26) ?? r.start,
    many = 4 + floor(edge(4.4)),
    posts = r.strew(many * 2 + 4, [-2146, 492], 44, 13),
    // Nobody starts on top of the way in.
    fair = posts.filter(
      (p) => hypot(p[0] - r.start[0], p[2] - r.start[2]) > 20,
    ),
    watch = folk(r, many, fair),
    ram = kit.figure(reginald),
    rp = posed(0.95),
    sight = 11 + edge(4),
    half = 0.46
  w.engine.empty([-2215, -2085, 430, 565])
  // Fewer trees than there really are, so the moon gets in.
  w.engine.fell(
    (x, _y, z) =>
      hypot(x + 2146, z - 492) < 100 && floor(x * 1.7 + z * 2.3) % 4 !== 0,
  )
  kit
    .make([
      ...[-2, 2].flatMap((x): Bit[] =>
        [-2, 2].map((z): Bit => [x, 0, z, 0.2, 1.3, 0.2, 0x8a5a40]),
      ),
      [0, 0.5, -2, 4, 0.12, 0.1, 0xb0805a],
      [0, 1, -2, 4, 0.12, 0.1, 0xb0805a],
      [-2, 0.5, 0, 0.1, 0.12, 4, 0xb0805a],
      [-2, 1, 0, 0.1, 0.12, 4, 0xb0805a],
      [2, 0.5, 0, 0.1, 0.12, 4, 0xb0805a],
      [2, 1, 0, 0.1, 0.12, 4, 0xb0805a],
      [-1.2, 0, -1.2, 0.8, 0.4, 0.8, 0xe0c060, 0.2],
      [0, 1.9, -2, 2.6, 0.8, 0.12, 0x2aa198, 0.5],
      [0, 2.1, -1.92, 2, 0.12, 0.06, 0xf4ecdc, 0.7],
      [0, 2.36, -1.92, 1.5, 0.12, 0.06, 0xf4ecdc, 0.7],
    ])
    .at(pen[0], pen[1], pen[2])
  const beats = watch.list.map((q, i) => ({
    q,
    a: fair[i],
    b: fair[(i + many) % fair.length] ?? fair[i],
    out: true,
    hush: any(0, 2),
    lost: 0,
    ear: null as [number, number] | null,
  }))
  let t = 0,
    lives = 3,
    have = false,
    over = 0,
    spotted = 0,
    bleat = 6,
    stones = 5,
    grab = 0
  const R = {
    x: pen[0],
    y: pen[1],
    z: pen[2],
    yaw: 0,
    beat: 0,
    pace: 0,
    eat: 0,
  }
  const pebble = { on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }
  const score = (out: boolean) =>
    (have || out ? 250 : 0) +
    (out
      ? 350 + max(0, 200 - spotted * 100) + floor(clamp((150 - t) / 100) * 250)
      : 0)
  const end = (out: boolean, text: string) => {
    if (over) return
    over = 0.01
    w.done({
      score: score(out),
      text,
      rows: [
        ["Reginald", out ? "Home safe" : have ? "Nearly" : "Still tied up"],
        ["Times seen", String(spotted)],
        ["Time", `${floor(t)}s`],
      ],
    })
  }
  w.shout("Stay out of the light")
  return {
    frame(dt, time) {
      if (!over) t += dt
      const creep = k.second,
        hidden = creep ? 0.52 : me.go > 5.4 ? 1.35 : 1
      me.duck += ((creep ? 1 : 0) - me.duck) * (1 - Math.exp(-dt * 10))
      f.main = stones && !over ? `Pebble, ${stones}` : ""
      f.second = over ? "" : "Creep"
      r.step(dt, time, creep ? 0.52 : have ? 0.92 : 1, !!over)
      // ------------------------------------------------------- the pebble
      if (k.hits && stones && !pebble.on && !over) {
        stones--
        pebble.on = true
        Object.assign(pebble, {
          x: me.x,
          y: me.y + 1.4,
          z: me.z,
          vx: sin(r.cam) * 13,
          vz: cos(r.cam) * 13,
          vy: 6.5,
        })
        w.sound("toss")
      }
      if (pebble.on) {
        pebble.vy -= 16 * dt
        pebble.x += pebble.vx * dt
        pebble.y += pebble.vy * dt
        pebble.z += pebble.vz * dt
        const h = w.engine.height(pebble.x, pebble.z)
        if (
          pebble.y < h ||
          r.ground.over(pebble.x, pebble.z, pebble.y) === null
        ) {
          pebble.on = false
          w.sound("tock")
          for (const b of beats)
            if (
              hypot(b.q.x - pebble.x, b.q.z - pebble.z) < 19 &&
              b.q.mood !== "chase"
            ) {
              b.ear = [pebble.x, pebble.z]
              b.q.mood = "hear"
              b.hush = 4.5
            }
        }
      }
      // ------------------------------------------------------- the lookouts
      let worst = 0
      for (const b of beats) {
        const { q } = b,
          loud = have ? 1.12 : 1
        if (!over) q.n = notice(r, q, dt, sight, half, hidden * loud)
        worst = max(worst, q.n)
        if (q.n >= 1 && q.mood !== "chase" && !over) {
          q.mood = "chase"
          b.lost = 0
          spotted++
          saw(false, 2)
          w.sound("whistle")
          w.shout("Hey! You!", true)
        }
        if (q.mood === "chase") {
          watch.go(q, me.x, me.z, 5.5 + edge(1), dt, 0.2)
          b.lost = q.n > 0.4 ? 0 : b.lost + dt
          if (b.lost > 2.8) {
            q.mood = ""
            b.hush = 2
          }
          if (!over && r.far(q.x, q.z) < 1.15) {
            lives--
            w.sound("thud")
            r.jolt(0.6)
            if (!lives)
              end(
                false,
                "Escorted off the premises, politely, for the third time.",
              )
            else {
              w.shout(
                have ? "Caught. Reginald trots back" : "Caught. Try again",
                true,
              )
              have = false
              Object.assign(R, { x: pen[0], y: pen[1], z: pen[2] })
              me.x = r.start[0]
              me.y = r.start[1]
              me.z = r.start[2]
              me.go = 0
              for (const c of beats) {
                c.q.mood = ""
                c.q.n = 0
                c.hush = any(0, 1)
              }
              break
            }
          }
        } else if (q.mood === "hear" && b.ear) {
          b.hush -= dt
          if (b.hush > 3.8)
            q.yaw += clamp(
              Math.atan2(
                sin(atan2(b.ear[0] - q.x, b.ear[1] - q.z) - q.yaw),
                cos(atan2(b.ear[0] - q.x, b.ear[1] - q.z) - q.yaw),
              ),
              -5 * dt,
              5 * dt,
            )
          else if (watch.go(q, b.ear[0], b.ear[1], 2, dt, 1.4))
            q.yaw += dt * 0.9
          if (b.hush < 0) q.mood = ""
        } else if (b.hush > 0) {
          b.hush -= dt
          q.yaw += sin(time * 0.9 + q.seed) * dt * 0.9
          q.pace *= 0.9
        } else {
          const to = b.out ? b.b : b.a
          if (
            watch.go(q, to[0], to[2], mix(1.5, 2.1, edge()), dt, 1) ||
            q.wait-- < -900
          ) {
            b.out = !b.out
            b.hush = any(1.2, 3.2)
            q.wait = 0
          }
        }
        watch.draw(q, time, { hold: q.mood === "chase" ? 0 : 0.7 })
      }
      // ----------------------------------------------------------- Reginald
      const near = hypot(me.x - R.x, me.z - R.z)
      if (!have && near < 3.2 && !over) {
        grab += dt
        if (grab > 1.1) {
          have = true
          grab = 0
          w.sound("found")
          w.shout("He’s coming with you. Get out")
          saw(true, 3)
        }
      } else grab = max(0, grab - dt * 2)
      if (have) {
        bleat -= dt
        R.eat -= dt
        if (bleat < 0) {
          bleat = any(7, 12) - edge(3)
          w.sound("bellow")
          R.eat = Math.random() < 0.35 ? 1.5 : 0
          w.shout(R.eat > 0 ? "He’s found a dandelion" : "Baaa")
          for (const b of beats)
            if (hypot(b.q.x - R.x, b.q.z - R.z) < 13 && b.q.mood === "") {
              b.ear = [R.x, R.z]
              b.q.mood = "hear"
              b.hush = 4
            }
        }
        const go = R.eat > 0 ? 0 : clamp((near - 1.7) / 2) * 7.4
        R.yaw = atan2(me.x - R.x, me.z - R.z)
        R.x += sin(R.yaw) * go * dt
        R.z += cos(R.yaw) * go * dt
        R.y +=
          ((r.ground.floor(R.x, R.z, R.y + 1) ?? me.y) - R.y) *
          (1 - Math.exp(-dt * 12))
        R.beat += go * dt * 2.6
        R.pace = go / 5
      } else R.pace = 0
      stride(rp, R.beat, R.pace, time)
      rp.swing[1] =
        R.eat > 0 || !have ? 0.5 + sin(time * 5) * 0.12 : sin(time * 2) * 0.08
      rp.x = R.x
      rp.y = R.y
      rp.z = R.z
      rp.yaw = R.yaw
      rp.floor = R.y
      ram.pose(rp)
      const out = have && r.far(r.start[0], r.start[2]) < 5 && near < 7
      if (out && !over) {
        cheer(bits, me.x, me.y + 2, me.z, 40)
        w.sound("all")
        end(
          true,
          spotted
            ? "Reginald spent the weekend on a very nice lawn. He went home fatter, and in a red sweater."
            : "Nobody saw a thing. Reginald isn’t talking.",
        )
      }
      bits.draw(dt, -1e9, (put) => {
        for (const b of beats) {
          beam(r, put, b.q, sight * (creep ? 0.8 : 1), half, lit(b.q.n))
          if (b.q.n > 0.1)
            for (let i = 0; i < ceil(b.q.n * 5); i++)
              put(b.q.x, b.q.y + 2.5 + i * 0.18, b.q.z, 0.15, lit(b.q.n), 1)
        }
        if (pebble.on) put(pebble.x, pebble.y, pebble.z, 0.16, 0xe8e0f0, 0.6)
        if (have)
          r.point(put, r.start[0], r.start[2], r.start[1], time, 0x7addd6)
        else r.point(put, pen[0], pen[2], pen[1], time, 0xffd04a)
      })
      probe.bad = beats.map((b) => b.q)
      f.big = have ? "Out" : "In"
      f.small = over
        ? ""
        : `${"♥".repeat(max(0, lives))} ${floor(t)}s${have ? ", with a ram" : grab > 0 ? ", untying him" : ""}`
      f.bar = grab > 0 ? min(1, grab / 1.1) : worst > 0.02 ? worst : -1
      f.lo = grab > 0 ? 0.9 : 0
      f.hi = grab > 0 ? 1 : 0.01
      return f
    },
    drop() {
      w.engine.fell()
      w.engine.empty(null)
      r.drop()
    },
  }
}
