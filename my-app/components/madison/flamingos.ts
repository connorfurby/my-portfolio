import { edge, saw } from "./ladder"
import { cheer, any, clamp, mix, type Field, type Sport } from "./play"
import { beam, folk, lit, probe, romp } from "./romp"

// Bascom Hill, long before sunrise. One truck, a thousand flamingos and somebody
// whose whole job is the grass. Red light, green light.
const { sin, cos, hypot, atan2, max, min, PI, ceil } = Math
const X0 = -1566,
  X1 = -1392,
  Z0 = -104,
  Z1 = -26
export function planting(w: Field): Sport {
  const r = romp(w, {
      at: [-1424, -58],
      yaw: -PI / 2,
      run: 7.4,
      sprint: 10.4,
      far: 7,
      up: 4.6,
    }),
    { me, f, bits, kit } = r,
    birds = kit.swarm(1400),
    truck = r.open(-1418, -50) ?? r.start,
    keepers = folk(
      r,
      edge() > 0.45 ? 2 : 1,
      [r.open(-1560, -64), r.open(-1500, -98)].filter(
        (v): v is [number, number, number] => !!v,
      ),
    ),
    long = 95,
    FULL = 16
  kit
    .make([
      [0, 0.5, 0, 2, 0.9, 4.4, 0xc5203a, 0.2],
      [0, 1.4, 1.2, 1.9, 1, 1.7, 0xc5203a, 0.2],
      [0, 1.6, 1.3, 1.94, 0.6, 1.2, 0x8ad0f0, 0.4],
      [0, 1.4, -1.2, 1.8, 0.5, 1.9, 0xf58cb0, 0.6],
      ...[-1, 1].flatMap((s) =>
        [-1.4, 1.4].map(
          (z): [number, number, number, number, number, number, number] => [
            s,
            0,
            z,
            0.3,
            0.8,
            0.8,
            0x1a1433,
          ],
        ),
      ),
    ])
    .at(truck[0], truck[1], truck[2], 0.5)
  w.engine.empty([X0 - 8, X1 + 26, Z0 - 6, Z1 + 6])
  const set: [number, number, number, number][] = []
  let left = long - edge(12),
    got = FULL,
    strikes = 0,
    streak = 0,
    most = 0,
    over = 0,
    rest = 0
  // What each keeper is up to: watering, about to turn, or looking.
  const each = keepers.list.map((q, i) => ({
    q,
    mode: "water",
    t: any(3, 5) + i * 1.7,
    home: 0,
    from: 0,
  }))
  const end = (text: string) => {
    if (over) return
    over = 0.01
    w.done({
      score: set.length,
      text,
      rows: [
        ["Flamingos standing", String(set.length)],
        ["Best run", String(most)],
        ["Times caught", String(strikes)],
      ],
    })
  }
  w.shout("Go. Quietly")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      const looked = each.some((a) => a.mode === "look")
      // -------------------------------------------------------- the runner
      f.main = got > 0 ? "Plant" : ""
      r.step(dt, time, got ? 1 : 1.12, !!over)
      rest -= dt
      const home = hypot(me.x - truck[0], me.z - truck[2]) < 4.6
      if (home && got < FULL && !over) {
        got = FULL
        w.sound("grab")
        w.shout("Loaded up")
      }
      if (k_().main && got > 0 && rest <= 0 && !over) {
        const x = me.x + sin(me.yaw) * 0.9,
          z = me.z + cos(me.yaw) * 0.9
        if (x < X0 || x > X1 || z < Z0 || z > Z1) {
          rest = 0.5
          w.shout("On the grass, on the hill", true)
        } else if (!set.some((s) => hypot(s[0] - x, s[2] - z) < 1.35)) {
          rest = 0.13
          got--
          streak++
          most = max(most, streak)
          set.push([x, w.ground.low(x, z) ?? me.y, z, any(0, 6.28)])
          w.sound("pop")
          for (let i = 0; i < 4; i++)
            bits.add(
              x,
              me.y + 0.8,
              z,
              any(-1, 1),
              any(1, 3),
              any(-1, 1),
              0xf58cb0,
              0.1,
              0.4,
            )
          if (set.length % 25 === 0) w.shout(`${set.length} flamingos`)
          if (!got) w.shout("Back to the truck")
        }
      }
      // -------------------------------------------------------- the keeper
      let seen: (typeof each)[0] | null = null
      for (const a of each) {
        const { q } = a
        a.t -= dt
        const uphill = -PI / 2 + sin(time * 0.6 + q.seed) * 0.5
        if (a.mode === "water") {
          q.yaw = uphill
          q.n = max(0, q.n - dt)
          if (a.t <= 0) {
            a.mode = "turn"
            a.t = mix(0.95, 0.5, edge())
            w.sound("whistle")
          }
        } else if (a.mode === "turn") {
          if (a.t <= 0) {
            a.mode = "look"
            a.t = any(1.5, 2.5) + edge(1.1)
            a.home = atan2(me.x - q.x, me.z - q.z) + any(-0.5, 0.5)
          }
        } else {
          // Sweeps slowly past wherever he heard something.
          q.yaw = a.home + sin(a.t * 1.7) * 0.55
          const off = Math.abs(
            ((atan2(me.x - q.x, me.z - q.z) - q.yaw + PI * 3) % (PI * 2)) - PI,
          )
          if (!over && off < 0.72 && me.go > 0.5) q.n += dt * (3.4 + edge(2.2))
          else q.n = max(0, q.n - dt * 1.5)
          if (q.n >= 1) seen = a
          if (a.t <= 0) {
            a.mode = "water"
            a.t = any(3.2, 6) * mix(1, 0.7, edge())
            q.n = 0
          }
        }
        keepers.draw(
          q,
          time,
          a.mode === "water"
            ? { hold: 1, beat: 0, pace: 0 }
            : { wave: a.mode === "turn" ? 0 : 0.01 },
        )
        if (a.mode === "water")
          for (let i = 0; i < 2; i++)
            bits.add(
              q.x + sin(q.yaw),
              q.y + 1.2,
              q.z + cos(q.yaw),
              sin(q.yaw) * any(4, 6),
              any(1.5, 3),
              cos(q.yaw) * any(4, 6),
              0x8ad0f0,
              0.09,
              0.7,
            )
      }
      if (seen) {
        strikes++
        streak = 0
        saw(false, 2)
        seen.mode = "water"
        seen.t = 3
        seen.q.n = 0
        // He pulls up the last few on his way back.
        const gone = min(set.length, 5 + ceil(set.length * 0.08))
        set.splice(set.length - gone, gone)
        r.jolt(0.5)
        w.sound("gasp")
        w.shout(strikes > 2 ? "That’s three" : `Hey! ${gone} pulled up`, true)
        if (strikes > 2)
          end(
            "He knows your name now. He also has a wheelbarrow full of flamingos.",
          )
      } else if (looked && me.go < 0.2) saw(true, dt)
      if (left <= 0)
        end(
          set.length > 90
            ? "The sun’s up and the hill is pink. Somebody is going to have to explain this."
            : set.length > 45
              ? "A respectable flock. The Dean stopped to take a picture."
              : "A few of them are leaning, but they’re up there.",
        )
      if (over && over < 1) {
        over += dt
        if (set.length > 45) cheer(bits, me.x, me.y + 2, me.z, 3)
      }
      // ---------------------------------------------------------- drawing
      let n = 0
      for (const [x, y, z, a] of set) {
        const s = sin(a),
          c = cos(a)
        birds.set(n++, x, y + 0.24, z, 0.09, 0xb8a8b0, 0.2)
        birds.set(n++, x, y + 0.62, z, 0.36, 0xf58cb0, 0.55)
        birds.set(
          n++,
          x - s * 0.24,
          y + 0.68,
          z - c * 0.24,
          0.24,
          0xe86a9a,
          0.5,
        )
        birds.set(
          n++,
          x + s * 0.24,
          y + 0.92,
          z + c * 0.24,
          0.13,
          0xf58cb0,
          0.55,
        )
        birds.set(
          n++,
          x + s * 0.26,
          y + 1.14,
          z + c * 0.26,
          0.15,
          0xf8a4c0,
          0.6,
        )
        birds.set(n++, x + s * 0.38, y + 1.1, z + c * 0.38, 0.09, 0x1a1433, 0)
      }
      birds.draw(n)
      bits.draw(dt, -1e9, (put) => {
        for (const a of each) {
          if (a.mode === "look") beam(r, put, a.q, 30, 0.6, lit(a.q.n))
          if (a.mode === "turn")
            for (let i = 0; i < 4; i++)
              put(a.q.x, a.q.y + 3 + i * 0.22, a.q.z, 0.2, 0xffb03a, 1)
        }
        if (got < 5) r.point(put, truck[0], truck[2], truck[1], time, 0xf58cb0)
        else
          probe.to = {
            x: mix(X0 + 10, X1 - 10, (sin(time * 0.31) + 1) / 2),
            z: mix(Z0 + 8, Z1 - 8, (sin(time * 0.77) + 1) / 2),
          }
      })
      probe.n = looked ? 1 : each.some((a) => a.mode === "turn") ? 0.5 : 0
      f.big = String(set.length)
      f.small = over
        ? "Morning"
        : `${ceil(max(0, left))}s, ${got} in hand${strikes ? `, caught ${strikes} of 3` : ""}`
      f.bar = looked ? clamp(max(...each.map((a) => a.q.n))) : -1
      f.lo = 0
      f.hi = 0.01
      return f
    },
    drop() {
      w.engine.empty(null)
      r.drop()
    },
  }
  function k_() {
    return w.hands
  }
}
