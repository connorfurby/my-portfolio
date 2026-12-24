import type { Bit, Free, Prop } from "./engine"
import { bodyOf, stance } from "./figures"
import {
  any,
  chase,
  clamp,
  clock,
  curve,
  ease,
  facing,
  mix,
  props,
  spray,
  wrap,
  type Craft,
  type End,
  type P2,
  type World,
} from "./vessel"
import { coach, platform } from "./hulls"
import { LOOP } from "./loop"

// The Last Train. Madison has talked about one for most of a century, so here it
// is: eight stations in a loop around the isthmus, up on a viaduct over the
// streets and out on a trestle over the lake.
const { sin, cos, abs, hypot, min, max, PI, round, floor, sqrt } = Math
const STEP = 4
export const stations: { name: string; near: P2; tone: number }[] = [
  { name: "Capitol Square", near: [-93, 8], tone: 0xc5203a },
  { name: "Monona Bay", near: [16, 623], tone: 0x4a90e2 },
  { name: "Kohl Center", near: [-1013, 693], tone: 0xc5203a },
  { name: "Union South", near: [-2012, 300], tone: 0xf9772f },
  { name: "The Bakke", near: [-2862, -195], tone: 0x54b86a },
  { name: "Lakeshore", near: [-2563, -476], tone: 0x7addd6 },
  { name: "Memorial Union", near: [-1234, -360], tone: 0xffc53a },
  { name: "James Madison Park", near: [-559, -518], tone: 0x8a5ac8 },
]
export const track = () => {
  const pts: P2[] = []
  for (let i = 0; i < LOOP.length; i += 2) pts.push([LOOP[i], LOOP[i + 1]])
  return curve(pts, STEP, true)
}
// The time between two stops, at a sensible lick.
const allow = (d: number) => d / 17.5 + 15
export function driving(w: World): Craft {
  const { engine: e } = w,
    kit = props(e),
    line = track(),
    n = line.length,
    long = n * STEP
  // Its height: clear of whatever is underneath, then smoothed until nobody
  // spills a coffee.
  let high = line.map(([x, z]) => {
    let h = 0
    for (const [u, v] of [
      [0, 0],
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ])
      h = max(
        h,
        max(0, e.height(x + u, z + v)) +
          min(12, w.tops?.tall(x + u, z + v) ?? 0) * 0.55,
      )
    return h + (e.height(x, z) < -0.3 ? 7 : 10.4)
  })
  for (let k = 0; k < 40; k++)
    high = high.map((h, i) => {
      const m = (high[(i + n - 4) % n] + high[(i + 4) % n]) / 2
      return max(h * 0.5 + m * 0.5, k < 12 ? h - 0.05 : -9)
    })
  const spot = (s: number) => {
    const q = (((s / STEP) % n) + n) % n,
      i = floor(q),
      f = q - i,
      [a, b] = line[i],
      [c, d] = line[(i + 1) % n]
    return {
      x: mix(a, c, f),
      z: mix(b, d, f),
      y: mix(high[i], high[(i + 1) % n], f),
    }
  }
  const way = (s: number) => {
      const a = spot(s - 3),
        b = spot(s + 3)
      return {
        yaw: facing([a.x, a.z], [b.x, b.z]),
        rise: Math.atan2(b.y - a.y, hypot(b.x - a.x, b.z - a.z)),
      }
    },
    bend = line.map(
      (_, i) =>
        abs(wrap(way((i + 2) * STEP).yaw - way((i - 2) * STEP).yaw)) /
        (STEP * 4),
    ),
    // What each stretch can be taken at.
    limit = bend.map((_, i) => {
      let most = 0
      for (let k = -2; k <= 3; k++) most = max(most, bend[(i + k + n) % n])
      return clamp(sqrt(3.1 / max(0.0016, most)), 8, 40)
    })
  // Built in lengths of a hundred metres, so only the near ones are drawn.
  const spans: { p: Prop; x: number; z: number }[] = []
  for (let i = 0; i < n; i += 25) {
    const mid = spot((i + 12) * STEP),
      bits: Bit[] = []
    for (let k = i; k < min(n, i + 25); k++) {
      const s = (k + 0.5) * STEP,
        c = spot(s),
        { yaw } = way(s),
        lake = e.height(c.x, c.z) < -0.3,
        x = c.x - mid.x,
        y = c.y - mid.y,
        z = c.z - mid.z,
        put = (
          u: number,
          h: number,
          wide: number,
          tall: number,
          deep: number,
          ink: number,
          glow = 0,
        ) =>
          bits.push([
            x + cos(yaw) * u,
            y + h,
            z - sin(yaw) * u,
            wide,
            tall,
            deep,
            ink,
            glow,
            -yaw,
          ])
      put(0, -0.75, 4, 0.55, STEP + 0.6, lake ? 0x7a5a48 : 0x9488a0)
      put(-1.9, -0.2, 0.24, 0.55, STEP + 0.4, lake ? 0x94704f : 0xb6a8be)
      put(1.9, -0.2, 0.24, 0.55, STEP + 0.4, lake ? 0x94704f : 0xb6a8be)
      put(-0.75, -0.16, 0.14, 0.16, STEP + 0.3, 0xe0dcf0, 0.2)
      put(0.75, -0.16, 0.14, 0.16, STEP + 0.3, 0xe0dcf0, 0.2)
      for (const q of [-1.2, 0, 1.2])
        bits.push([
          x + sin(yaw) * q,
          y - 0.19,
          z + cos(yaw) * q,
          2.4,
          0.09,
          0.42,
          0x5c4a50,
          0,
          -yaw,
        ])
      if (k % 6 === 3) {
        const foot = max(-2, e.height(c.x, c.z)),
          tall = c.y - foot
        if (lake)
          for (const q of [-1.5, 1.5]) {
            put(q, -tall, 0.5, tall - 0.6, 0.5, 0x6a4a3a)
            put(q, -tall * 0.5, 0.3, 0.3, 0.9, 0x7a5a48)
          }
        else {
          put(0, -tall, 1.5, tall - 1.6, 1.3, 0x8a7e96)
          put(0, -1.75, 3.7, 1, 1.6, 0x9d90a8)
          put(0, -tall, 2.4, 0.8, 2.2, 0x756a84)
        }
      }
      // A lamp now and then, for the trip home.
      if (k % 9 === 4) {
        put(1.95, 0.3, 0.12, 2.6, 0.12, 0x2a2440)
        put(1.75, 2.8, 0.5, 0.2, 0.3, 0xfff0be, 1)
      }
    }
    const p = kit.make(bits)
    p.at(mid.x, mid.y, mid.z)
    spans.push({ p, x: mid.x, z: mid.z })
  }
  const stops = stations.map((q) => {
      let best = 0
      line.forEach(([x, z], i) => {
        if (
          hypot(x - q.near[0], z - q.near[1]) <
          hypot(line[best][0] - q.near[0], line[best][1] - q.near[1])
        )
          best = i
      })
      // Slid along to where the line is straightest, so the platform fits.
      let at = best,
        cost = 1e9
      for (let k = -14; k <= 14; k++) {
        let c = abs(k) * 0.001
        for (let j = -6; j <= 6; j++) c += bend[(best + k + j + n * 2) % n]
        if (c < cost) {
          cost = c
          at = (best + k + n) % n
        }
      }
      const s = at * STEP,
        c = spot(s),
        { yaw } = way(s),
        p = kit.make(platform(q.tone))
      p.at(c.x, c.y, c.z, yaw)
      return {
        ...q,
        s,
        x: c.x,
        y: c.y,
        z: c.z,
        yaw,
        p,
        crowd: 5 + floor(any(0, 14)),
      }
    }),
    cars = [coach(1), coach(0), coach(-1)].map((b) => kit.make(b)),
    CAR = 14.2,
    sparks = spray(e, 300, -50),
    eye = chase(5),
    folk = Array.from({ length: 7 }, (_, i) => ({
      body: e.figure(bodyOf(0, 40 + i * 13)),
      u: any(-15, 15),
      v: any(3, 4.2),
      go: 0,
    }))
  let s = stops[0].s,
    v = 0,
    lever = 0,
    acc = 0,
    was = 0,
    next = 1,
    lap = 0,
    t = 0,
    due = allow(gap(stops[0].s, stops[1].s)),
    open = 2.4,
    aboard = 12,
    carried = 12,
    score = 0,
    comfort = 1,
    sway = 0,
    view = 0,
    horn = 0,
    honked = false,
    ended: End | null = null,
    late = 0,
    perfect = 0,
    peek = 0
  function gap(a: number, b: number) {
    return (((b - a) % long) + long) % long
  }
  const HEAD = 21,
    full = w.mode === "loop",
    LEGS = full ? stops.length : 4
  return {
    at: () => {
      const c = spot(s)
      return { x: c.x, z: c.z, yaw: way(s).yaw }
    },
    line: () => {
      const i = floor(s / STEP)
      return Array.from({ length: 160 }, (_, k) => [...line[(i + k * 2) % n]])
    },
    dots: () =>
      stops.map((q) => ({
        x: q.x,
        z: q.z,
        ink: "#" + q.tone.toString(16).padStart(6, "0"),
      })),
    end: () => ended,
    frame(dt, now, k): Free {
      if (!ended) t += dt
      if (k.hit("c")) {
        view = (view + 1) % 3
        w.shout(["Chase", "Cab", "Side on"][view])
      }
      if ((k.hit(" ") || k.hit("h")) && now - horn > 0.8) {
        horn = now
        w.sfx("horn")
      }
      const doors = open > 0
      if (doors) {
        open -= dt
        v = 0
        lever = min(0, lever)
        if (open <= 0) w.sfx("tap")
      }
      const ask =
        ended || doors
          ? 0
          : clamp(
              (k.down("go") ? 1 : 0) + (k.down("stop") ? -1 : 0) + k.y,
              -1,
              1,
            )
      // Heavy: the power takes a moment to arrive, and so do the brakes.
      lever = ease(lever, ended ? -1 : ask, 2.2, dt)
      const here = way(s - 14),
        a = lever > 0 ? lever * 2.1 * (1 - v / 42) : lever * 2.9
      was = acc
      acc = v <= 0.02 && a <= 0 ? 0 : a - v * 0.012 - 9.8 * sin(here.rise) * 0.4
      v = max(0, v + acc * dt)
      const i = floor((((s / STEP) % n) + n) % n),
        side = v * v * bend[i]
      // Jerks and fast corners are what people write letters about.
      const rough =
        max(0, abs(acc - was) / max(dt, 0.004) - 9) * 0.004 +
        max(0, side - 4) * 0.055 +
        max(0, abs(acc) - 2.6) * 0.1
      comfort = clamp(comfort - rough * dt + (rough ? 0 : dt * 0.012))
      sway = ease(
        sway,
        clamp(side * 0.018, 0, 0.2) *
          Math.sign(wrap(way(s + 6).yaw - way(s - 6).yaw)),
        2,
        dt,
      )
      if (side > 5.6 && now - late > 3) {
        late = now
        w.shout("Slow for the curve")
        w.sfx("skid")
      }
      s += v * dt
      const q = stops[next % stops.length],
        front = s + 7.4,
        // How far the nose still has to go, or how far past it went.
        rest = wrapGap(gap(front, q.s + HEAD), long)
      if (!ended && !doors) {
        if (rest < 260 && now - horn < 0.1 && !honked) {
          honked = true
          score += 40
        }
        if (abs(rest) < 7 && v < 0.12 && lever <= 0.05) {
          const off = abs(rest),
            stopScore = round(max(0, 1 - off / 7) * 400),
            slack = due - t,
            timely = slack >= -3
          score += stopScore + (timely ? 200 : 0) + round(comfort * 200)
          if (off < 1) perfect++
          w.shout(
            off < 0.6
              ? "Right on the mark"
              : off < 2.5
                ? "Good stop"
                : `${off.toFixed(1)} meters off`,
          )
          w.sfx(off < 1 ? "bells" : "open")
          w.say(
            `${q.name}. ${q.crowd} ${q.crowd === 1 ? "person" : "people"} on${timely ? ", on time" : `, ${round(-slack)} seconds late`}.`,
          )
          aboard = max(2, round(aboard * 0.6)) + q.crowd
          carried += q.crowd
          open = 4.2
          folk.forEach((f) => (f.go = 0.01))
          step()
        } else if (rest < -14) {
          w.shout("Missed the platform")
          w.sfx("gasp")
          w.say(`${q.crowd} people at ${q.name} watched it go by.`)
          comfort = clamp(comfort - 0.15)
          step()
        }
      }
      function step() {
        next++
        lap++
        honked = false
        due = t + open + allow(gap(q.s, stops[next % stops.length].s))
        if (lap >= LEGS) {
          const c = round(comfort * 100)
          ended = {
            score: score + c * 5,
            text:
              c > 85 && perfect > 1
                ? "Smooth enough to stand a nickel on. Give this city a train."
                : c > 60
                  ? "Everybody got there. Most of them kept their coffee."
                  : "Everybody got there. Nobody kept their coffee.",
            rows: [
              ["Passengers", String(carried)],
              ["Comfort", c + "%"],
              ["On the mark", `${perfect} of ${LEGS}`],
            ],
          }
          w.sfx("roar")
        }
      }
      cars.forEach((c, j) => {
        const m = s - j * CAR,
          p = spot(m + 4.4),
          r = spot(m - 4.4)
        c.at(
          (p.x + r.x) / 2,
          (p.y + r.y) / 2 + 0.02,
          (p.z + r.z) / 2,
          facing([r.x, r.z], [p.x, p.z]),
          -Math.atan2(p.y - r.y, 8.8),
          sway + sin(now * 5 + j) * min(0.008, v * 0.0004),
        )
      })
      const c = spot(s)
      for (const p of spans) p.p.show(hypot(p.x - c.x, p.z - c.z) < 950)
      // Whoever is waiting at the next platform, or getting on at this one.
      const plat =
        doors && lap ? stops[(next - 1 + stops.length) % stops.length] : q
      folk.forEach((f, j) => {
        if (hypot(plat.x - c.x, plat.z - c.z) > 260) return f.body.show(false)
        const on = doors && f.go > 0
        if (on) f.go += dt
        else if (!doors && f.go) {
          f.go = 0
          f.u = any(-15, 15)
        }
        const k_ = clamp((f.go - 0.4 - j * 0.12) / 1.5),
          v_ = mix(f.v, 1.2, k_),
          px = plat.x + cos(plat.yaw) * v_ + sin(plat.yaw) * f.u,
          pz = plat.z - sin(plat.yaw) * v_ + cos(plat.yaw) * f.u
        f.body.show(k_ < 1)
        f.body.pose({
          x: px,
          y: plat.y + 0.8,
          z: pz,
          yaw: plat.yaw - PI / 2,
          floor: plat.y + 0.8,
          ...stance(
            {
              beat: now * 7 + j,
              pace: k_ > 0 && k_ < 1 ? 1 : 0,
              wave: !doors && rest < 90 && j % 3 === 0 ? 1 : 0,
            } as Parameters<typeof stance>[0],
            now + j,
          ),
        })
      })
      if ((lever < -0.5 && v > 6) || side > 5) {
        const g = spot(s - 4),
          y_ = way(s).yaw
        for (const u of [-0.75, 0.75])
          sparks.add(
            g.x + cos(y_) * u,
            g.y + 0.1,
            g.z - sin(y_) * u,
            any(-2, 2),
            any(0.5, 3),
            any(-2, 2),
            0xffd04a,
            0.12,
            0.4,
          )
      }
      // Speed boards on the way into anything tight.
      sparks.draw(dt)
      const yaw = way(s).yaw,
        ahead = spot(s + 26)
      peek = ease(peek, clamp(wrap(way(s + 30).yaw - yaw), -0.6, 0.6), 1.5, dt)
      let to: [number, number, number], at: [number, number, number]
      if (view === 1) {
        to = [c.x + sin(yaw) * 6, c.y + 2.9, c.z + cos(yaw) * 6]
        at = [ahead.x, ahead.y + 1.6, ahead.z]
        const f = spot(s + 6.2)
        return {
          eye: [
            f.x + sin(yaw) * 2.4,
            f.y + 2.9 + sin(now * 9) * 0.012 * min(1, v / 12),
            f.z + cos(yaw) * 2.4,
          ],
          look: at,
          fov: 62,
          room: false,
          roll: -sway * 0.8,
        }
      } else if (view === 2) {
        const u = yaw + PI / 2 - 0.35
        to = [c.x - sin(u) * 40, c.y + 9, c.z - cos(u) * 40]
        at = [c.x - sin(yaw) * 14, c.y + 1, c.z - cos(yaw) * 14]
      } else {
        const b = yaw + peek * 0.4
        to = [
          c.x - sin(b) * 27 - cos(b) * 8.5,
          c.y + 8.2,
          c.z - cos(b) * 27 + sin(b) * 8.5,
        ]
        at = [c.x + sin(yaw + peek) * 14, c.y + 1.4, c.z + cos(yaw + peek) * 14]
      }
      const [ey, lk] = eye(dt, to, at)
      return {
        eye: ey,
        look: lk,
        fov: 52 + min(8, v * 0.2),
        room: false,
        roll: -sway * 0.3,
      }
    },
    shown() {
      const q = stops[next % stops.length],
        rest = wrapGap(gap(s + 7.4, q.s + HEAD), long),
        i = floor((((s / STEP) % n) + n) % n)
      // The slowest thing coming up, in time to do something about it.
      let slow = 40
      for (let k = 0; k < 8 + v * 1.1; k++)
        slow = min(slow, limit[(i + k) % n] + k * 0.5)
      const brake = (v * v) / (2 * 2.3) + v * 0.5
      return {
        big: mph(v),
        rows: [
          `${score.toLocaleString("en-US")} points`,
          open > 0
            ? "Doors open"
            : due - t > 0
              ? `Due in ${clock(due - t)}`
              : `${round(t - due)} s late`,
          `${aboard} aboard`,
        ],
        bar: comfort,
        bad: v > slow + 2,
        goal:
          open > 0
            ? `${lap ? "Boarding at " : "All aboard at "}${stops[(next - 1 + stops.length) % stops.length].name}`
            : v > slow + 2
              ? `Slow to ${mph(slow)}`
              : rest < 30
                ? `Stop in ${max(0, rest).toFixed(0)} m`
                : `${q.name}, ${round(rest)} m${rest < brake + 34 ? ". Brake!" : ""}`,
        to: [q.x, q.z],
      }
    },
    drop() {
      kit.drop()
      folk.forEach((f) => f.body.drop())
      sparks.drop()
    },
  }
}
const wrapGap = (d: number, long: number) => (d > long - 200 ? d - long : d)
const mph = (v: number) => round(v * 2.237) + " mph"
