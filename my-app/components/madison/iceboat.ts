import { fromGarage } from "./tuning"
import type { Bit } from "./engine"
import { edge, saw } from "./ladder"
import { iceboat as model } from "./models"
import { any, cheer, clamp, ease, wrap, type Field, type Sport } from "./play"
import { drive, frozen, ICE, probe, rig, romp } from "./romp"

// Mendota, frozen a foot thick, mostly. The wind pushes hardest from the side, not
// from behind, and the ice says when it's about to go.
const { sin, cos, hypot, atan2, max, min, abs, floor, PI } = Math
const MARKS: [number, number][] = [
  [-1290, -450],
  [-1130, -560],
  [-1000, -680],
  [-1120, -800],
  [-1310, -840],
  [-1490, -740],
  [-1540, -580],
  [-1440, -440],
]
type Crack = {
  x: number
  z: number
  a: number
  long: number
  age: number
  wide: number
  seed: number
}
export function sailing(w: Field): Sport {
  const { hands: k, engine: e } = w,
    ice = frozen(w.ground, e.height),
    r = romp(w, {
      at: [-1310, -330],
      yaw: 2.9,
      body: null,
      jump: 0,
      far: 8.6,
      up: 3.9,
      fov: 64,
      ground: ice,
    }),
    { me, f, bits, kit } = r,
    boat = kit.make(fromGarage("iceboat", model)),
    c = rig(r, 2.9),
    flags = MARKS.map((_, i) =>
      kit.make([
        [0, 0, 0, 0.9, 0.5, 0.9, 0x1a1433],
        [0, 0.5, 0, 0.12, 4, 0.12, 0xfff6ec],
        [0.7, 3.3, 0, 1.4, 0.9, 0.06, i % 2 ? 0xc5203a : 0xffd04a, 0.6],
      ] as Bit[]),
    ),
    cracks: Crack[] = [],
    laps = 2
  // Starts out on the ice however near the shore the button was.
  c.x = me.x = -1310
  c.z = me.z = -342
  c.y = me.y = ICE
  let wind = PI / 2 + any(-0.35, 0.35),
    t = 0,
    at = 0,
    lap = 0,
    score = 0,
    top = 0,
    lean = 0,
    over = 0,
    dunks = 0,
    wet = 0,
    next = 6,
    hike = 0,
    grip = 1
  const spring = () => {
    const a = c.yaw + any(-0.5, 0.5),
      d = clamp(c.v * 3.2, 30, 85)
    cracks.push({
      x: c.x + sin(a) * d,
      z: c.z + cos(a) * d,
      a: c.yaw + PI / 2 + any(-0.6, 0.6),
      long: any(16, 34) + edge(12),
      age: 0,
      wide: any(1.6, 2.6) + edge(1),
      seed: any(0, 99),
    })
    if (cracks.length > 7) cracks.shift()
    w.sound("crackle")
  }
  w.shout("Sheet in")
  return {
    frame(dt, time) {
      if (!over) t += dt
      wind = wrap(
        wind + sin(time * 0.13) * dt * 0.03 + sin(time * 0.41) * dt * 0.02,
      )
      // Where the wind is on them: 0 straight behind, PI dead ahead.
      const off = abs(wrap(c.yaw - wind)),
        gust = 1 + sin(time * 0.7) * 0.16 + sin(time * 1.9) * 0.08,
        // Nothing going straight at it. Best a bit past square on.
        push = off > 2.45 ? 0 : clamp(0.5 + sin(clamp(off, 0, PI)) * 0.75),
        hold = k.second && !over
      hike = ease(hike, hold ? 1 : 0, 5, dt)
      const want =
        wet > 0 || over
          ? 0
          : max(
              7,
              push *
                gust *
                (22 + edge(5)) *
                (1 - max(0, abs(lean) - 0.42) * 1.4),
            )
      c.v = ease(c.v, want, want > c.v ? 0.42 : 0.6, dt)
      drive(
        r,
        c,
        dt,
        {
          top: 36,
          gas: 0,
          turn: 1.15,
          grip: 2.2 + grip,
          drag: 0.02,
          long: 1.6,
          wide: 1.4,
          hold: !!over || wet > 0,
        },
        { x: k.x, y: 0 },
      )
      c.y = ICE
      top = max(top, c.v)
      // The harder it's pressed the further it tips. Leaning out holds it down.
      const tip = clamp(
        push * gust * sin(off) * (c.v / 26) * 0.62 +
          abs(k.x) * c.v * 0.008 -
          hike * 0.3,
        0,
        0.9,
      )
      lean = ease(lean, tip * (wrap(c.yaw - wind) > 0 ? 1 : -1), 3, dt)
      if (abs(lean) > 0.62 && wet <= 0 && !over) {
        wet = 1.6
        c.v *= 0.2
        saw(false, 2)
        r.jolt(0.8)
        w.sound("crash")
        w.shout("Over she goes", true)
        dunks++
      }
      // -------------------------------------------------------------- the ice
      next -= dt
      if (next < 0 && !over && c.v > 5) {
        next = any(7, 11) - edge(4.5)
        spring()
      }
      for (const q of cracks) {
        q.age += dt
        const open = clamp((q.age - 1.3) / 1.8) * q.wide,
          dx = c.x - q.x,
          dz = c.z - q.z,
          l = dx * sin(q.a) + dz * cos(q.a),
          d = abs(dx * cos(q.a) - dz * sin(q.a) - sin(l * 0.4 + q.seed) * 0.8)
        if (
          open > 0.7 &&
          abs(l) < q.long / 2 &&
          d < open * 0.5 + 0.2 &&
          wet <= 0 &&
          !over
        ) {
          // Fast enough and it's just a bump. Everybody finds that out once.
          if (c.v > 19) {
            q.age = -99
            score += 60
            saw(true)
            r.jolt(0.4)
            w.sound("dash")
            w.shout("Skipped right over it +60")
          } else {
            wet = 1.7
            dunks++
            c.v = 0
            q.age = -99
            saw(false, 3)
            w.sound("splash")
            w.shout("In you go. Out you get", true)
            for (let i = 0; i < 34; i++)
              bits.add(
                c.x,
                0.4,
                c.z,
                any(-4, 4),
                any(3, 8),
                any(-4, 4),
                i % 2 ? 0x8ad0f0 : 0xf4fcff,
                0.26,
                1.1,
              )
          }
        }
      }
      if (wet > 0) {
        wet = max(0, wet - dt)
        // A shove from whoever stopped to help.
        if (!wet) c.v = 11
      }
      // ------------------------------------------------------------- the marks
      const [mx, mz] = MARKS[at],
        d = hypot(mx - c.x, mz - c.z)
      if (d < 15 && !over) {
        at++
        const got = 70 + floor(clamp(c.v / 25) * 60)
        score += got
        saw(true, 2)
        w.sound("bulbs")
        w.shout(`Round it +${got}`)
        if (at === MARKS.length) {
          at = 0
          lap++
        }
      }
      if (!over && (lap >= laps || t > 230)) {
        over = 0.01
        const spare = lap >= laps ? floor(max(0, 190 - t) * 10) : 0
        score += spare
        if (lap >= laps) cheer(bits, c.x, 3, c.z, 50)
        w.sound("bells")
        w.done({
          score,
          text:
            lap < laps
              ? "The wind died, or you ran out of lake. It’s a long walk back to the Terrace."
              : dunks
                ? "Twice around, and only a little bit wet."
                : "Twice around and dry as a bone. Your eyebrows are frozen on.",
          rows: [
            ["Time", `${floor(t)}s`],
            ["Top speed", `${Math.round(top * 2.237)} mph`],
            ["Dunkings", String(dunks)],
          ],
        })
      }
      boat.at(
        c.x,
        ICE - (wet > 1 && cracks.some((q) => q.age < -90) ? 0.7 : 0),
        c.z,
        c.yaw,
        0,
        lean + (wet > 0 ? sin(wet * 9) * 0.2 : 0),
      )
      if (c.v > 8 && dt)
        for (const q of [-1.3, 1.3])
          bits.add(
            c.x + cos(c.yaw) * q,
            ICE,
            c.z - sin(c.yaw) * q,
            any(-1, 1),
            any(0.5, 2),
            any(-1, 1),
            0xf4fcff,
            0.1,
            0.5,
          )
      MARKS.forEach(([x, z], i) => flags[i].at(x, ICE, z, wind))
      r.look(dt, 8.6 + c.v * 0.12, 3.9, 4)
      f.roll = ease(f.roll, -lean * 0.16, 4, dt)
      f.fov = ease(f.fov, 60 + c.v * 0.5, 3, dt)
      bits.draw(dt, -1e9, (put) => {
        r.point(put, mx, mz, ICE, time, 0xffd04a)
        for (const q of cracks) {
          if (q.age < 0 || hypot(q.x - c.x, q.z - c.z) > 100) continue
          const n = floor(min(1, q.age / 1.1) * q.long),
            open = clamp((q.age - 1.3) / 1.8) * q.wide
          for (let i = 0; i < n; i += 1.2) {
            const l = i - q.long / 2,
              u = sin(l * 0.4 + q.seed) * 0.8
            put(
              q.x + sin(q.a) * l + cos(q.a) * u,
              ICE - open * 0.5 + 0.08,
              q.z + cos(q.a) * l - sin(q.a) * u,
              max(0.22, open),
              open > 0.7 ? 0x14406a : 0x9ad8ff,
              open > 0.7 ? 0.1 : 1,
            )
          }
        }
        // Streaks of snow show which way it's blowing.
        for (let i = 0; i < 26; i++) {
          const u = ((time * (0.34 + (i % 5) * 0.05) + i * 0.37) % 1) * 46 - 23,
            v = ((i * 7.3) % 44) - 22
          put(
            c.x + sin(wind) * u + cos(wind) * v,
            ICE + 0.12 + (i % 4) * 0.3,
            c.z + cos(wind) * u - sin(wind) * v,
            0.12,
            0xffffff,
            0.8,
          )
        }
      })
      // A bot tacks: never closer to the wind than it can go.
      const straight = atan2(mx - c.x, mz - c.z),
        up = abs(wrap(straight - wind)) > 2.35,
        go = up
          ? wind +
            (wrap(straight - wind) > 0 !== floor(time / 9) % 2 > 0 ? 2.2 : -2.2)
          : straight
      probe.to = { x: c.x + sin(go) * 20, z: c.z + cos(go) * 20 }
      probe.yaw = c.yaw
      probe.n = abs(lean)
      f.big = String(score)
      f.small = over
        ? ""
        : wet > 0
          ? "Getting it upright"
          : `${Math.round(c.v * 2.237)} mph, lap ${min(laps, lap + 1)} of ${laps}${off > 2.35 ? ", too close to the wind" : ""}`
      f.bar = clamp(abs(lean) / 0.62)
      f.lo = 0
      f.hi = 0.68
      f.main = ""
      f.second = over ? "" : "Lean out"
      grip = 1 - hike * 0.3
      return f
    },
    drop() {
      r.drop()
    },
  }
}
