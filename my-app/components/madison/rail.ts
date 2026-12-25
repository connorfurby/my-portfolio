import { edge as hard } from "./ladder"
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
import { bellows, cab, coach, platform } from "./hulls"
import { LOOP } from "./loop"

// The Last Train. Madison has talked about one for most of a century, so here it
// is: eight stations in a loop around the isthmus, up on a viaduct over the
// streets and out on a trestle over the lake.
const { sin, cos, abs, hypot, min, max, PI, round, floor, sqrt } = Math
const STEP = 4
export const stations: { name: string; near: P2; tone: number }[] = [
  { name: "Capitol Square", near: [-93, 0], tone: 0xc5203a },
  { name: "Monona Bay", near: [-88, 745], tone: 0x4a90e2 },
  { name: "Kohl Center", near: [-1013, 693], tone: 0xc5203a },
  { name: "Union South", near: [-2027, 300], tone: 0xf9772f },
  { name: "The Bakke", near: [-2588, -260], tone: 0x54b86a },
  { name: "Lakeshore", near: [-2300, -492], tone: 0x7addd6 },
  { name: "Memorial Union", near: [-1270, -362], tone: 0xffc53a },
  { name: "Wisconsin Avenue", near: [-300, -311], tone: 0x8a5ac8 },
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
  // Its height: clear of whatever is underneath, and never steeper than a train
  // can climb, so it starts up for the hill while it is still out on the water.
  const STEEP = 0.062
  let high = line.map(([x, z]) => {
    let h = 0
    for (const u of [-3, 0, 3])
      for (const v of [-3, 0, 3]) {
        const tall = w.tops?.tall(x + u, z + v) ?? 0
        h = max(
          h,
          max(0, e.height(x + u, z + v)) +
            (tall > 7 && tall < 14 ? tall - 7 : 0),
        )
      }
    return h + (e.height(x, z) < -0.3 ? 7.5 : 10)
  })
  for (let turn = 0; turn < 2; turn++) {
    for (let i = 1; i < n * 2; i++)
      high[i % n] = max(high[i % n], high[(i - 1) % n] - STEP * STEEP)
    for (let i = n * 2 - 1; i > 0; i--)
      high[(i - 1) % n] = max(high[(i - 1) % n], high[i % n] - STEP * STEEP)
  }
  for (let k = 0; k < 60; k++)
    high = high.map(
      (h, i) => h * 0.5 + (high[(i + n - 3) % n] + high[(i + 3) % n]) / 4,
    )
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
      return clamp(sqrt(3.7 / max(0.0016, most)), 11, 40)
    })
  // The trees that were in the way are cut back while there are trains.
  const beside = new Map<number, number[]>(),
    plot = (x: number, z: number) => floor(x / 24) * 4096 + floor(z / 24)
  line.forEach(([x, z], i) => {
    for (const u of [-24, 0, 24])
      for (const v of [-24, 0, 24]) {
        const id = plot(x + u, z + v),
          had = beside.get(id)
        if (had) had.push(i)
        else beside.set(id, [i])
      }
  })
  e.fell((x, y, z, size) =>
    (beside.get(plot(x, z)) ?? []).some(
      (i) =>
        y + size > high[i] - 2.5 &&
        hypot(line[i][0] - x, line[i][1] - z) < 4.6 + size * 0.36,
    ),
  )
  // Whether there is a road down there, for anything that has to stand on it.
  const street = (x: number, z: number) => e.paved(x, z)
  // Built in lengths of a hundred metres, so only the near ones are drawn. Each
  // piece turns and climbs with the line, and meets the next one end to end.
  const spans: { p: Prop; x: number; z: number }[] = []
  for (let i = 0; i < n; i += 25) {
    const mid = spot((i + 12) * STEP),
      bits: Bit[] = []
    for (let k = i; k < min(n, i + 25); k++) {
      const a = spot(k * STEP),
        b = spot((k + 1) * STEP),
        yaw = facing([a.x, a.z], [b.x, b.z]),
        flat = hypot(b.x - a.x, b.z - a.z),
        rise = Math.atan2(b.y - a.y, flat),
        long = hypot(flat, b.y - a.y),
        c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 },
        lake = e.height(c.x, c.z) < -0.3,
        x = c.x - mid.x,
        y = c.y - mid.y,
        z = c.z - mid.z,
        // Laid along the line, so many metres to its left and up.
        lay = (
          u: number,
          h: number,
          wide: number,
          tall: number,
          deep: number,
          ink: number,
          glow = 0,
          on = 0,
        ) =>
          bits.push([
            x + cos(yaw) * u + sin(yaw) * on,
            y + h + (on * (b.y - a.y)) / flat,
            z - sin(yaw) * u + cos(yaw) * on,
            wide,
            tall,
            deep,
            ink,
            glow,
            -yaw,
            rise,
          ]),
        // Stood upright, whatever the line does.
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
      const full = long + 0.12
      lay(0, -0.8, 4.6, 0.5, full, lake ? 0x7a5a48 : 0x9488a0)
      lay(0, -0.32, 3, 0.14, full, lake ? 0x5f473a : 0x75697f)
      if (lake) {
        for (const u of [-2.2, 2.2]) {
          lay(u, 0.5, 0.12, 0.14, full, 0x94704f)
          put(u, -0.3, 0.14, 0.9, 0.14, 0x7a5a48)
        }
        lay(0, -1.3, 1.6, 0.5, full, 0x6a4a3a)
      } else {
        for (const u of [-2.18, 2.18]) {
          lay(u, -0.3, 0.26, 0.72, full, 0xb6a8be)
          lay(u, 0.42, 0.36, 0.1, full, 0xd2c6d6)
        }
        lay(0, -1.5, 2.4, 0.72, full, 0x7d718c)
      }
      for (const u of [-0.75, 0.75])
        lay(u, -0.06, 0.14, 0.14, full, 0xe0dcf0, 0.2)
      for (const q of [-1.33, 0, 1.33])
        lay(0, -0.19, 2.3, 0.12, 0.42, 0x5c4a50, 0, q)
      if (k % 6 === 3) {
        const foot = max(-2, e.height(c.x, c.z)),
          tall = c.y - foot
        if (lake) {
          for (const q of [-1.7, 1.7])
            put(q, -tall, 0.5, tall - 0.8, 0.5, 0x6a4a3a)
          for (let h = 3; h < tall - 1; h += 5)
            put(0, -h, 3.8, 0.3, 0.34, 0x7a5a48)
        } else {
          // Straight down where there is a lawn or a median to stand on, and a
          // leg on each kerb where there are cars to let through.
          const span = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => 3 + i),
            free = (q: number) => {
              const u = c.x + cos(yaw) * q,
                v = c.z - sin(yaw) * q
              return !street(u, v) && (w.tops?.tall(u, v) ?? 0) < 1.5
            },
            mast = (q: number) => {
              const f = max(
                  0,
                  e.height(c.x + cos(yaw) * q, c.z - sin(yaw) * q),
                ),
                t = c.y - f
              put(q, -t - 0.5, 1.1, t - 1.6, 1.1, 0x8a7e96)
              put(q, -t - 0.3, 1.7, 0.9, 1.7, 0x756a84)
            }
          if (free(0)) {
            put(0, -tall - 0.4, 1.5, tall - 1.8, 1.3, 0x8a7e96)
            put(0, -2.4, 3.9, 1, 1.6, 0x9d90a8)
            put(0, -tall - 0.3, 2.4, 0.9, 2.2, 0x756a84)
          } else {
            const l = span.find(free),
              r = span.find((q) => free(-q))
            if (l && r) {
              mast(l)
              mast(-r)
              put((l - r) / 2, -2.5, l + r + 1.3, 1.1, 1.5, 0x9d90a8)
            } else if (l || r) {
              const q = l ?? -(r ?? 0)
              mast(q)
              put(q / 2, -2.5, abs(q) + 2.4, 1.1, 1.5, 0x9d90a8)
            }
          }
        }
      }
      // A lamp now and then, for the trip home.
      if (k % 9 === 4) {
        put(2.2, 0.5, 0.12, 2.6, 0.12, 0x2a2440)
        put(1.95, 3, 0.55, 0.2, 0.3, 0xfff0be, 1)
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
    // The rubber between the cars, and the desk in front of the driver.
    joins = [0, 1].map(() => kit.make(bellows)),
    desk = kit.make(cab),
    // Lights along the track ahead: how fast it can be taken from here.
    strip = e.swarm(80),
    CAR = 14.2,
    sparks = spray(e, 300, -50),
    eye = chase(4.5),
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
    flank = 1,
    swapped = -9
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
        w.shout(["Behind", "Driver’s seat", "From the side"][view])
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
        // The power eases off by itself at the limit. Braking is up to you.
        spare = clamp((limit[floor((((s / STEP) % n) + n) % n)] + 1 - v) / 3),
        a = lever > 0 ? lever * 2.6 * (1 - v / 46) * spare : lever * 3.1
      was = acc
      acc =
        v <= 0.02 && a <= 0 ? 0 : a - v * 0.007 - 9.8 * sin(here.rise) * 0.22
      v = max(0, v + acc * dt)
      const i = floor((((s / STEP) % n) + n) % n),
        side = v * v * bend[i]
      // Jerks and fast corners are what people write letters about.
      const rough =
        max(0, abs(acc - was) / max(dt, 0.004) - 9) * 0.004 +
        max(0, side - 4.6) * 0.04 +
        max(0, abs(acc) - 3) * 0.08
      comfort = clamp(
        comfort - rough * (1 + hard(1)) * dt + (rough ? 0 : dt * 0.012),
      )
      sway = ease(
        sway,
        clamp(side * 0.018, 0, 0.2) *
          Math.sign(wrap(way(s + 6).yaw - way(s - 6).yaw)),
        2,
        dt,
      )
      if (side > 6 && now - late > 3) {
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
            stopScore = round(max(0, 1 - off / (7 - hard(3.5))) * 400),
            slack = due - t,
            timely = slack >= -3 + hard(5)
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
          sway + sin(now * 5 + j) * min(0.006, v * 0.0003),
        )
      })
      joins.forEach((c, j) => {
        const m = s - (j + 0.5) * CAR,
          p = spot(m),
          { yaw, rise } = way(m)
        c.at(p.x, p.y + 0.02, p.z, yaw, -rise, sway)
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
      if ((lever < -0.5 && v > 6) || side > 5.6) {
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
      sparks.draw(dt)
      // Green is fine, amber is time to ease off, and red is late. It ends where
      // the nose should.
      let lit = 0
      if (!ended && !doors) {
        const from = s + 9,
          stop = gap(s + 7.4, q.s + HEAD),
          sure = wrapGap(stop, long)
        for (let d = 2; d < 150 && lit < 80; d += 3.2) {
          if (sure > 0 && d > sure) break
          const g = spot(from + d),
            here_ = limit[floor(((((from + d) / STEP) % n) + n) % n)],
            // What the brakes could bring it down to by then.
            then = sqrt(max(0, v * v - 2 * 2.5 * max(0, d - v * 0.45))),
            halt = sure > 0 ? sqrt(2 * 2.5 * max(0, sure - d)) : 40,
            over = max(then - here_ - 0.5, then - halt)
          strip.set(
            lit++,
            g.x,
            g.y + 0.12,
            g.z,
            0.5,
            over > 1.6 ? 0xff4a4a : over > -1.5 ? 0xffc53a : 0x54e08a,
            1,
          )
        }
      }
      strip.draw(lit)
      const yaw = way(s).yaw,
        ahead = spot(s + 30),
        tall = innerHeight > innerWidth
      desk.show(view === 1)
      if (view === 1) {
        // In the driver's seat, looking down the line.
        const f = spot(s + 5.4),
          { rise } = way(s + 5.4),
          up = f.y + 3 + sin(now * 9) * 0.01 * min(1, v / 12)
        desk.at(f.x, f.y, f.z, yaw, -rise, -sway * 0.3)
        cars[0].show(false)
        return {
          eye: [f.x, up, f.z],
          look: [ahead.x, ahead.y + 1.9, ahead.z],
          fov: tall ? 52 : 58,
          room: false,
          roll: -sway * 0.8,
          set: true,
          on: [f.x, up, f.z],
        }
      }
      cars[0].show(true)
      // Behind the last car and above the line, so it goes exactly where the
      // train has just been and there is never a wall in the way.
      let to: [number, number, number], at: [number, number, number]
      const far = tall ? 34 : 38,
        mid = spot(s - 12),
        // How built up it is on one side, for the view from there.
        wall = (k: number) => {
          let sum = 0
          for (let d = 8; d <= far; d += 5)
            if (
              max(0, e.height(mid.x, mid.z)) +
                (w.tops?.tall(
                  mid.x + sin(yaw + k * 1.1) * d,
                  mid.z + cos(yaw + k * 1.1) * d,
                ) ?? 0) >
              mid.y + 3
            )
              sum++
          return sum
        }
      if (view === 2 && now - swapped > 2.5) {
        // Whichever side has the room, or from behind where neither has.
        const near = wall(flank || 1),
          other = wall(-(flank || 1)),
          want =
            min(near, other) > 1
              ? 0
              : near > other + 1
                ? -(flank || 1)
                : flank || 1
        if (want !== flank) {
          flank = want
          swapped = now
        }
      }
      if (view === 2 && flank) {
        const u = yaw + flank * (PI / 2) - flank * 0.5
        to = [mid.x + sin(u) * far, mid.y + 8, mid.z + cos(u) * far]
        at = [mid.x, mid.y + 1.6, mid.z]
      } else {
        const back = tall ? 43 : 37,
          b = spot(s - back),
          f = spot(s + (tall ? 10 : 16))
        to = [b.x, b.y + (tall ? 13.5 : 9.5), b.z]
        at = [f.x, f.y + 1.2, f.z]
      }
      const [ey, lk] = eye(dt, to, at),
        tail = spot(s - 22)
      return {
        eye: ey,
        look: lk,
        fov: (tall ? 40 : 50) + min(7, v * 0.2),
        room: false,
        roll: -sway * 0.25,
        set: true,
        on:
          view === 2 && flank
            ? [c.x, c.y + 3, c.z]
            : [tail.x, tail.y + 4, tail.z],
      }
    },
    shown() {
      const q = stops[next % stops.length],
        rest = wrapGap(gap(s + 7.4, q.s + HEAD), long),
        i = floor((((s / STEP) % n) + n) % n)
      // The slowest thing coming up, in time to do something about it.
      let slow = 40
      for (let k = 0; k < 40; k++)
        slow = min(slow, sqrt(limit[(i + k) % n] ** 2 + 2 * 2.2 * k * STEP))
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
        bad: v > slow + 1,
        goal:
          open > 0
            ? `${lap ? "Boarding at " : "All aboard at "}${stops[(next - 1 + stops.length) % stops.length].name}`
            : v > slow + 1
              ? `Slow to ${mph(slow)}`
              : rest < 30
                ? `Stop in ${max(0, rest).toFixed(0)} m`
                : `${q.name}, ${round(rest)} m${rest < brake + 34 ? ". Brake!" : ""}`,
        to: [q.x, q.z],
      }
    },
    drop() {
      e.fell()
      kit.drop()
      folk.forEach((f) => f.body.drop())
      sparks.drop()
      strip.drop()
    },
  }
}
const wrapGap = (d: number, long: number) => (d > long - 200 ? d - long : d)
const mph = (v: number) => round(v * 2.237) + " mph"
