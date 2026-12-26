import { fromGarage } from "./tuning"
import { edge as rough, twisted } from "./ladder"
import type { Free } from "./engine"
import { stance } from "./figures"
import {
  any,
  aside,
  chase,
  clamp,
  clock,
  curve,
  ease,
  facing,
  mph,
  onLake,
  props,
  shore,
  spray,
  swell,
  tetra,
  wrap,
  type Craft,
  type End,
  type P2,
  type World,
} from "./vessel"
import { jib, mainsail, rig, sloop, windboard } from "./hulls"
import { dressed, seated } from "./wardrobe"

// Two things the wind does all the work for. Nothing sails straight at it, so
// getting upwind means zigzags, and every point of the wind wants the sail let
// out by a different amount.
const { sin, cos, abs, hypot, min, max, PI, round, exp, sign, floor } = Math
const FOAM = 0xe8f6ff,
  RAD = PI / 180
// How much of the wind's speed a boat makes, by the angle it holds to the wind.
const polar: [number, number][] = [
  [0, 0],
  [28, 0],
  [38, 0.34],
  [46, 0.66],
  [60, 0.82],
  [90, 1],
  [115, 1.06],
  [140, 0.9],
  [180, 0.66],
]
export function drive(angle: number) {
  const d = abs(angle) / RAD
  for (let i = 1; i < polar.length; i++)
    if (d <= polar[i][0]) {
      const [a, p] = polar[i - 1],
        [b, q] = polar[i]
      return p + ((q - p) * (d - a)) / (b - a)
    }
  return 0.66
}
// How far out the sail wants to be, 0 hauled in to 1 all the way out.
export const trimFor = (angle: number) => clamp((abs(angle) / RAD - 38) / 125)
export const setting = (sheet: number, angle: number) =>
  clamp(1 - max(0, abs(sheet - trimFor(angle)) - 0.06) * 2, 0.12, 1)
// The wind over the lake: a steady push from the west with gusts walking
// through it that can be seen coming.
export const weather = (from: number, base: number) => ({
  from,
  at(x: number, z: number, t: number) {
    const u = x + sin(from) * t * 6,
      v = z + cos(from) * t * 6,
      g =
        sin(u * 0.021 + 1.3) * cos(v * 0.027 - u * 0.006) +
        0.45 * sin(u * 0.05 - v * 0.043)
    return {
      force: base * (1 + 0.34 * clamp(g * 1.3, -0.7, 1)),
      gust: clamp(g * 1.6 - 0.35),
      // It shifts a few degrees either way, too.
      from: from + 0.12 * sin(t * 0.06) + 0.06 * sin(x * 0.01 + t * 0.11),
    }
  },
})
type Hull = {
  x: number
  z: number
  yaw: number
  v: number
  sheet: number
  heel: number
  spin: number
}
// One boat for one frame. Everybody on the lake goes through this, rivals too.
export function sailStep(
  b: Hull,
  helm: number,
  hike: number,
  wind: { force: number; from: number },
  dt: number,
) {
  const angle = wrap(wind.from - b.yaw),
    good = setting(b.sheet, angle),
    push = drive(angle) * good,
    want = wind.force * push,
    power = wind.force * abs(sin(angle)) * good * (1 - b.sheet * 0.55)
  // Heavy: slow to get going, slow to stop, which is what carries it through
  // the eye of the wind.
  b.v += (want - b.v) * dt * (want > b.v ? 0.42 : 0.2)
  b.v -= b.v * abs(b.spin) * dt * 0.22
  const lean = clamp(power * 0.072 - hike * 0.3, 0, 1.4)
  b.heel += (lean * -sign(angle || 1) - b.heel) * min(1, dt * 1.8)
  // Heeled right over, half the rudder is out of the water.
  const bite = clamp(b.v / 3, 0.12, 1) * (1 - clamp(abs(b.heel) - 0.45) * 0.8)
  b.spin += (helm * 1.05 * bite - b.spin) * min(1, dt * 4)
  b.yaw -= b.spin * dt
  // Leeway: it slides a little sideways away from the wind.
  const slip = power * 0.035,
    away = wind.from + PI
  b.x += (sin(b.yaw) * b.v + sin(away) * slip) * dt
  b.z += (cos(b.yaw) * b.v + cos(away) * slip) * dt
  return { angle, good, push, power }
}
const marksOf = (from: number): { at: P2; name: string }[] => {
  const mid: P2 = [-1240, -720],
    up: P2 = [sin(from), cos(from)],
    side: P2 = [up[1], -up[0]],
    p = (u: number, s: number): P2 => [
      mid[0] + up[0] * u + side[0] * s,
      mid[1] + up[1] * u + side[1] * s,
    ]
  return [
    { at: p(-95, 0), name: "the start" },
    { at: p(125, 0), name: "the windward mark" },
    { at: p(10, 105), name: "the wing mark" },
    { at: p(-95, 0), name: "the leeward mark" },
    { at: p(125, 0), name: "the windward mark" },
    { at: p(-110, 0), name: "the finish" },
  ]
}
const rivals = [
  { name: "Dee", ink: 0x4a90e2, css: "#6fb0ff", skill: 0.93 },
  { name: "Theo", ink: 0x54b86a, css: "#9fe070", skill: 0.86 },
  { name: "Maya", ink: 0xff9a4a, css: "#ffb070", skill: 0.8 },
]
// ------------------------------------------------------------------- the race
export function sailing(w: World): Craft {
  const { engine: e } = w,
    kit = props(e),
    from = -PI / 2 + any(-0.25, 0.25),
    air = weather(from, (10.6 + rough(2.4)) * (twisted("wind") ? 1.16 : 1)),
    marks = marksOf(from),
    pins = marks.slice(1).map((m, i) => {
      const p = kit.make(tetra(i === 4 ? 0x3f8a5a : 0xf9772f))
      p.at(m.at[0], 0, m.at[1])
      return p
    }),
    [ox, oz] = marks[0].at,
    lane = aside(from, 1),
    me: Hull = {
      x: ox - lane[0] * 6,
      z: oz - lane[1] * 6,
      yaw: from - 0.85,
      v: 2.4,
      sheet: 0.25,
      heel: 0,
      spin: 0,
    },
    hull = kit.make([
      ...fromGarage("sloop", sloop, 0xc5203a),
      ...seated(w.look, 0.62, 0.9, -1.75),
    ]),
    main = kit.make(mainsail(w.ink ?? 0xc5203a)),
    front = kit.make(jib),
    fleet = rivals.map((r, i) => ({
      ...r,
      b: {
        x: ox + lane[0] * (6 + i * 11),
        z: oz + lane[1] * (6 + i * 11),
        yaw: from + (i % 2 ? 0.85 : -0.85),
        v: 2,
        sheet: 0.2,
        heel: 0,
        spin: 0,
      } as Hull,
      mark: 1,
      tack: i % 2 ? 1 : -1,
      done: 0,
      hull: kit.make(
        sloop.map((q) =>
          q[6] === 0x26407c || q[6] === 0xc5203a
            ? [q[0], q[1], q[2], q[3], q[4], q[5], r.ink]
            : q,
        ),
      ),
      main: kit.make(mainsail(r.ink)),
      front: kit.make(jib),
      crew: kit.make([
        [0.6, 0.9, -1.75, 0.5, 0.7, 0.4, r.ink],
        [0.6, 1.6, -1.75, 0.4, 0.4, 0.4, 0xffbe96],
      ]),
    })),
    wet = spray(e, 560, 0.02),
    eye = chase(3),
    flecks: number[][] = Array.from({ length: 90 }, () => [
      me.x + any(-110, 110),
      me.z + any(-110, 110),
      any(0, 3),
    ])
  let t = -5,
    mark = 1,
    touched = 9,
    over: End | null = null,
    last = 0,
    boom = 0,
    tip = "",
    said = 6,
    hike = 0,
    place = 4,
    state = { angle: 1, good: 1, push: 1, power: 0 },
    wind = air.at(me.x, me.z, 0),
    peek = 0
  // Which way the mark is, and whether a boat can point at it.
  const draw = (
    q: Hull,
    h: ReturnType<typeof kit.make>,
    m: ReturnType<typeof kit.make>,
    j: ReturnType<typeof kit.make>,
    angle: number,
    now: number,
    swing: number,
  ) => {
    const y = swell(q.x, q.z, now, 1.2),
      fx = sin(q.yaw),
      fz = cos(q.yaw),
      lx = fz,
      lz = -fx,
      r = -q.heel * 0.62
    h.at(q.x, y, q.z, q.yaw, sin(now * 1.1 + q.x) * 0.03 - 0.02, r)
    // The rig leans with the hull: carried round by hand from the mast step.
    const up = (h_: number, f: number): [number, number, number] => [
      q.x + fx * f - lx * sin(r) * h_,
      y + cos(r) * h_,
      q.z + fz * f - lz * sin(r) * h_,
    ]
    const flap = abs(angle) < 0.6 ? sin(now * 17) * 0.16 : 0
    m.at(...up(1.5, 0.75), q.yaw + swing + flap, 0, r)
    j.at(...up(1, 3.3), q.yaw + swing * 0.55 + flap, -0.28, r)
  }
  return {
    at: () => ({ x: me.x, z: me.z, yaw: me.yaw }),
    line: () => marks.slice(max(0, mark - 1)).map((m) => [...m.at]),
    dots: () => fleet.map((f) => ({ x: f.b.x, z: f.b.z, ink: f.css })),
    end: () => over,
    frame(dt, now, k): Free {
      t += dt
      if (t < 0.5 && Math.ceil(-t) < said) {
        said = Math.ceil(-t)
        w.shout(said > 0 ? String(said) : "Start")
        w.sfx(said > 0 ? "tap" : "horn")
      }
      wind = air.at(me.x, me.z, now)
      const go = t > 0 && !over
      // The sheet, by hand. Left alone for a while, somebody aboard minds it,
      // though never as well.
      touched += dt
      if (go && abs(k.y) > 0.25) {
        me.sheet = clamp(me.sheet - k.y * dt * 0.75)
        touched = 0
      } else if (touched > 2.5) {
        const w_ = trimFor(wrap(wind.from - me.yaw)) + 0.13
        me.sheet += clamp(w_ - me.sheet, -0.22, 0.22) * dt * 1.6
      }
      hike = ease(hike, k.down(" ") || k.down("shift") ? 1 : 0, 5, dt)
      const was = { x: me.x, z: me.z },
        before = state.angle
      state = sailStep(
        me,
        go ? k.x : 0,
        hike,
        t > 0 ? wind : { ...wind, force: 0.5 },
        dt,
      )
      if (!onLake(e, me.x + sin(me.yaw) * 5, me.z + cos(me.yaw) * 5)) {
        const [a, b] = shore(e, me.x, me.z)
        me.x = was.x + a * dt * 3
        me.z = was.z + b * dt * 3
        me.v *= exp(-dt * 3)
        tip = "Too shallow. Head back out"
      }
      if (sign(before) !== sign(state.angle) && abs(state.angle) < 2.2) {
        w.sfx("swish")
        if (me.v > 2.6 && go) w.shout("Tacked")
      } else if (sign(before) !== sign(state.angle)) {
        w.sfx("thud")
        me.v *= 0.86
        if (go) w.shout("Gybed. Mind the boom")
      }
      // The boom goes out on the side away from the wind.
      const out = -sign(state.angle || 1) * (0.12 + me.sheet * 1.25)
      boom = ease(boom, out, 6, dt)
      draw(me, hull, main, front, state.angle, now, -boom)
      fleet.forEach((f, i) => {
        const b = f.b,
          g = marks[min(f.mark, marks.length - 1)].at,
          gust = air.at(b.x, b.z, now),
          to = facing([b.x, b.z], g),
          off = wrap(gust.from - to),
          d = hypot(g[0] - b.x, g[1] - b.z),
          cross = (g[0] - b.x) * cos(gust.from) - (g[1] - b.z) * sin(gust.from)
        let aim = to
        if (abs(off) < 46 * RAD) {
          // Can't point at it: hold the best angle until the mark is on the
          // other tack, then swing round.
          const wide = min(90, 18 + d * 0.5)
          if (cross > wide) f.tack = 1
          else if (cross < -wide) f.tack = -1
          aim = gust.from + f.tack * 47 * RAD
        }
        const helm = clamp(-wrap(aim - b.yaw) * 2.4, -1, 1),
          a = wrap(gust.from - b.yaw)
        b.sheet += (trimFor(a) + (1 - f.skill) * 0.4 - b.sheet) * min(1, dt * 2)
        const px = b.x,
          pz = b.z
        sailStep(
          b,
          t > 0 && !f.done ? helm : 0,
          0.6 * f.skill,
          { ...gust, force: t > 0 ? gust.force * f.skill : 0.5 },
          dt,
        )
        if (!onLake(e, b.x, b.z)) {
          b.x = px
          b.z = pz
          f.tack *= -1
        }
        // Give each other room.
        for (const q of [me, ...fleet.map((o) => o.b)]) {
          const l = hypot(q.x - b.x, q.z - b.z)
          if (q === b || l > 5 || l < 0.01) continue
          b.x += ((b.x - q.x) / l) * (5 - l) * dt * 2
          b.z += ((b.z - q.z) / l) * (5 - l) * dt * 2
          if (q === me && l < 3.4) {
            me.v *= exp(-dt * 1.5)
            w.sfx("thud")
          }
        }
        if (d < 14 && !f.done) {
          f.mark++
          if (f.mark >= marks.length) f.done = t
        }
        draw(
          b,
          f.hull,
          f.main,
          f.front,
          a,
          now + i * 3,
          sign(a || 1) * (0.12 + b.sheet * 1.25),
        )
        const lx = cos(b.yaw),
          lz = -sin(b.yaw)
        void lx
        void lz
        f.crew.at(b.x, swell(b.x, b.z, now, 1.2), b.z, b.yaw, 0, -b.heel * 0.62)
      })
      const g = marks[min(mark, marks.length - 1)],
        d = hypot(g.at[0] - me.x, g.at[1] - me.z),
        left = (m: number, x: number, z: number) => {
          let sum = hypot(
            marks[min(m, marks.length - 1)].at[0] - x,
            marks[min(m, marks.length - 1)].at[1] - z,
          )
          for (let i = m; i < marks.length - 1; i++)
            sum += hypot(
              marks[i + 1].at[0] - marks[i].at[0],
              marks[i + 1].at[1] - marks[i].at[1],
            )
          return sum
        }
      if (!over) {
        const mine = left(mark, me.x, me.z)
        place =
          1 +
          fleet.filter((f) => f.done || left(f.mark, f.b.x, f.b.z) < mine)
            .length
      }
      if (go && d < 15) {
        mark++
        w.sfx("found")
        if (mark >= marks.length) {
          place = 1 + fleet.filter((f) => f.done).length
          w.sfx(place === 1 ? "roar" : "all")
          over = {
            score: max(50, round(1400 - t * 3 + (4 - place) * 220)),
            text: [
              "",
              "First over the line. The Hoofers want your number.",
              "Second, and close enough to argue about.",
              "Third of four. The wind was better over there.",
              "Fourth, with the best view of the race.",
            ][place],
            rows: [
              ["Place", `${place} of 4`],
              ["Time", clock(t)],
            ],
          }
        } else w.say(`Rounded. Now for ${marks[mark].name}.`)
      }
      // One piece of advice at a time, about whatever is costing the most.
      if (now - last > 0.5) {
        last = now
        const a = abs(state.angle) / RAD,
          want = trimFor(state.angle)
        tip =
          !go || over
            ? ""
            : a < 34
              ? me.v < 1.4
                ? "Stuck facing the wind. Turn away from it"
                : ""
              : abs(me.heel) > 0.62
                ? "Tipping. Hold Lean out, or let the sail out"
                : me.sheet - want > 0.16
                  ? "Pull the sail in"
                  : want - me.sheet > 0.16
                    ? "Let the sail out"
                    : ""
      }
      pins.forEach((p, i) => {
        const [a, b] = marks[i + 1].at,
          same = marks.findIndex((m, j) => j > i + 1 && m.at[0] === a) >= 0
        void same
        p.at(
          a,
          swell(a, b, now),
          b,
          now * 0.2,
          0,
          0,
          i + 1 === mark ? 1.15 : 0.9,
        )
      })
      const fx = sin(me.yaw),
        fz = cos(me.yaw)
      if (me.v > 2.5)
        for (let i = 0; i < 2; i++) {
          const [ax, az] = aside(me.yaw, i ? 0.7 : -0.7)
          wet.add(
            me.x + fx * 2.6 + ax,
            0.15,
            me.z + fz * 2.6 + az,
            ax * 2,
            any(0.5, 0.5 + me.v * 0.25),
            az * 2,
            FOAM,
            any(0.12, 0.28),
            0.6,
          )
        }
      wet.draw(dt, (put) => {
        // The wind itself: flecks that run with it, thicker in a gust, and dark
        // water under the gusts.
        const ux = -sin(wind.from),
          uz = -cos(wind.from)
        for (const f of flecks) {
          const here = air.at(f[0], f[1], now)
          f[0] += ux * here.force * 1.5 * dt
          f[1] += uz * here.force * 1.5 * dt
          f[2] -= dt
          if (f[2] < 0 || hypot(f[0] - me.x, f[1] - me.z) > 130) {
            f[0] = me.x + any(-110, 110)
            f[1] = me.z + any(-110, 110)
            f[2] = any(1, 3.4)
          }
          const n = here.gust > 0.3 ? 5 : 3
          for (let i = 0; i < n; i++)
            put(
              f[0] - ux * i * 0.7,
              0.6 + sin(f[2] * 3 + i * 0.4) * 0.16,
              f[1] - uz * i * 0.7,
              0.12 * (1 - i / n) + 0.03,
              0xffffff,
              0.5,
            )
          if (here.gust > 0.35)
            for (let i = 0; i < 2; i++)
              put(
                f[0] + sin(i * 9 + f[2]) * 3,
                0.02,
                f[1] + cos(i * 7) * 3,
                0.9,
                0x2a5a8a,
                0,
              )
        }
        for (let i = 1; i < 12; i++)
          put(
            me.x - fx * (2.6 + i * 0.8) + sin(i * 4) * 0.25,
            0.03,
            me.z - fz * (2.6 + i * 0.8),
            0.24 * min(1, me.v / 5) * (1 - i / 13),
            FOAM,
            0.2,
          )
      })
      peek = ease(
        peek,
        clamp(wrap(facing([me.x, me.z], g.at) - me.yaw), -0.5, 0.5) * 0.5,
        1,
        dt,
      )
      const a = me.yaw + peek,
        [ey, lk] = eye(
          dt,
          [me.x - sin(a) * 11, 5.2, me.z - cos(a) * 11],
          [me.x + sin(a) * 8, 2.4, me.z + cos(a) * 8],
        )
      return { eye: ey, look: lk, fov: 54, room: false, roll: me.heel * 0.12 }
    },
    shown: () => ({
      big: over ? clock(t) : `${["", "1st", "2nd", "3rd", "4th"][place]}`,
      rows: [clock(max(0, t)), mph(me.v)],
      bar: 1 - me.sheet,
      good: (() => {
        const q = 1 - trimFor(state.angle)
        return [clamp(q - 0.09), clamp(q + 0.09)]
      })(),
      bad: !!tip,
      goal: tip || `To ${marks[min(mark, marks.length - 1)].name}`,
      to: marks[min(mark, marks.length - 1)].at,
      wind: wind.from + PI,
    }),
    drop() {
      kit.drop()
      wet.drop()
    },
  }
}

// ----------------------------------------------------------------- windsurfing
export function surfing(w: World): Craft {
  const { engine: e } = w,
    kit = props(e),
    from = 0.1 + any(-0.15, 0.15),
    air = weather(from, (11 + rough(2.5)) * (twisted("wind") ? 1.16 : 1)),
    // Back and forth across the wind, down a ladder of buoys.
    zig: P2[] = Array.from({ length: 11 }, (_, i) => [
      -1230 + (i === 0 ? 0 : i % 2 ? 112 : -112) * cos(from),
      -960 + i * 42,
    ]),
    line = curve(zig, 6),
    pins = zig.slice(1).map((p, i) => {
      const m = kit.make(tetra(i % 2 ? 0xf9772f : 0xc5203a))
      m.at(p[0], 0, p[1], 0, 0, 0, 0.8)
      return m
    }),
    deck = kit.make(fromGarage("windsurf", windboard)),
    sail = kit.make(rig(w.ink ?? 0xc5203a)),
    body = e.figure(dressed({ ...w.look, hand: "none" })),
    wet = spray(e, 620),
    eye = chase(4.5),
    flecks: number[][] = Array.from({ length: 80 }, () => [
      any(-1340, -1120),
      any(-1000, -500),
      any(0, 3),
    ])
  let [x, z] = zig[0],
    yaw = PI / 2,
    v = 3,
    spin = 0,
    // How much sail is in, how far they're leaning against it, and the two
    // compared.
    power = 0.3,
    lean = 0,
    strain = 0,
    y = 0,
    vy = 0,
    up = 0,
    turn = 0,
    fall = 0,
    t = -3,
    said = 4,
    mark = 1,
    score = 0,
    over: End | null = null,
    side = 1,
    fast = 0,
    jumps = 0,
    wind = air.at(x, z, 0),
    ang = 1
  return {
    at: () => ({ x, z, yaw }),
    line: () => line,
    end: () => over,
    frame(dt, now, k): Free {
      if (!over) t += dt
      if (t < 0.4 && Math.ceil(-t) < said) {
        said = Math.ceil(-t)
        w.shout(said > 0 ? String(said) : "Go!")
        w.sfx(said > 0 ? "tap" : "horn")
      }
      wind = air.at(x, z, now)
      const go = t > 0 && !over && !fall,
        was = ang
      ang = wrap(wind.from - yaw)
      const pull = go && (k.y > 0.2 || k.down("go")),
        ease_ = go && k.y < -0.2,
        lie = go && k.down("shift")
      power = ease(power, pull ? 1 : ease_ ? 0.1 : 0.5, 2.4, dt)
      lean = ease(lean, lie ? 1 : 0.35, 4, dt)
      const load = (wind.force / 11) * power * abs(sin(ang)),
        planing = v > 7
      // More sail than body weight and it goes over the front with them on it.
      strain = ease(strain, load * 1.25 - lean * 0.72, 2.2, dt)
      if (strain > 0.86 && up <= 0 && go) {
        fall = 0.001
        w.shout("Catapulted")
        w.sfx("splash")
        for (let i = 0; i < 34; i++)
          wet.add(
            x,
            0.3,
            z,
            sin(yaw) * v + any(-4, 4),
            any(2, 8),
            cos(yaw) * v + any(-4, 4),
            FOAM,
            any(0.2, 0.5),
            any(0.4, 1),
          )
      }
      if (fall) {
        fall += dt
        v *= exp(-dt * 3)
        power = 0.2
        strain = 0
        if (fall > 2.2) {
          fall = 0
          v = 2.5
          w.sfx("grab")
        }
      }
      if (up <= 0) {
        // Off the plane it's a barge. On it, there's hardly any water to push.
        const want =
          wind.force *
          drive(ang) *
          power *
          (planing ? 1.75 : 1.2) *
          (lie ? 1.06 : 1)
        v += (want - v) * dt * (want > v ? 0.7 : 0.35)
        spin = ease(
          spin,
          (go ? k.x : 0) * (planing ? 1.35 : 1.75) * clamp(v / 4, 0.35, 1),
          5,
          dt,
        )
        yaw -= spin * dt
        const sea = swell(x, z, now, 1.5)
        y = ease(y, sea, 14, dt)
        if (go && k.hit(" ") && v > 6) {
          up = 0.001
          vy = 3 + v * 0.27
          turn = 0
          w.sfx("swish")
        }
      } else {
        up += dt
        vy -= (pull ? 7 : 9.6) * dt
        y += vy * dt
        turn += -k.x * 5.6 * dt
        if (y < 0 && vy < 0) {
          const n = round(turn / (PI * 2)),
            off = abs(turn - n * PI * 2)
          y = 0
          w.sfx("splash")
          for (let i = 0; i < 20; i++)
            wet.add(
              x + any(-1, 1),
              0.2,
              z + any(-1, 1),
              any(-4, 4),
              any(1, 6),
              any(-4, 4),
              FOAM,
              any(0.2, 0.4),
              any(0.3, 0.8),
            )
          if (off > 1) {
            fall = 0.001
            w.shout("Not quite")
          } else {
            jumps++
            const got = round((60 + up * 90 + abs(n) * 260) / 10) * 10
            score += got
            w.shout(n ? `${abs(n) * 360} ${got}` : `Air ${got}`)
            w.sfx("coin")
          }
          up = 0
          turn = 0
        }
      }
      fast = max(fast, v)
      if (sign(was) !== sign(ang) && !fall && go) {
        // The sail flips across. Quick feet keep the speed.
        const neat = v > 5
        w.sfx("swish")
        if (abs(ang) > 1.6) {
          v *= neat ? 0.9 : 0.6
          score += neat ? 60 : 20
          w.shout(neat ? "Carved gybe" : "Gybe")
        } else v *= 0.6
      }
      side = ease(side, ang > 0 ? 1 : -1, 7, dt)
      const [sx, sz] = [x, z]
      x += sin(yaw) * v * dt
      z += cos(yaw) * v * dt
      if (!onLake(e, x + sin(yaw) * 4, z + cos(yaw) * 4)) {
        const [a, b] = shore(e, x, z)
        x = sx + a * dt * 4
        z = sz + b * dt * 4
        v *= exp(-dt * 3)
      }
      const g = zig[min(mark, zig.length - 1)]
      if (go && hypot(g[0] - x, g[1] - z) < 14) {
        mark++
        score += 100
        w.sfx("found")
        if (mark >= zig.length) {
          const bonus = max(0, round((130 - t) * 25))
          score += bonus
          w.sfx("roar")
          over = {
            score,
            text:
              fast > 16
                ? "Fast enough to whistle."
                : "Down the whole ladder, upright for most of it.",
            rows: [
              ["Time", clock(t)],
              ["Time bonus", String(bonus)],
              ["Top speed", mph(fast)],
              ["Jumps", String(jumps)],
            ],
          }
        }
      }
      pins.forEach((p, i) => {
        p.show(i + 1 >= mark - 1)
        const [a, b] = zig[i + 1]
        p.at(a, swell(a, b, now), b, now * 0.3, 0, 0, i + 1 === mark ? 1 : 0.7)
      })
      const fx = sin(yaw),
        fz = cos(yaw),
        [ax, az] = aside(yaw, 1),
        // Leaning out toward the wind, sail raked against them.
        out = -side * (0.18 + load * lean * 0.75),
        flat = fall ? 1.3 : 0
      deck.at(
        x,
        y + 0.12,
        z,
        yaw + turn,
        up > 0 ? -vy * 0.04 : planing ? -0.05 : 0,
        spin * 0.2 - (up > 0 ? 0 : side * 0.04),
      )
      sail.at(
        x + fx * 0.35,
        y + 0.2,
        z + fz * 0.35,
        yaw + turn + side * (0.25 + (1 - power) * 0.9),
        -0.12,
        out * 0.7 + (fall ? side * flat : 0),
      )
      const off = 0.75 + load * lean * 0.5
      body.pose({
        x: x - ax * side * off - fx * 0.35,
        y: y + 0.14 - (fall ? 0.8 : 0),
        z: z - az * side * off - fz * 0.35,
        yaw: yaw + turn + (side > 0 ? PI / 2 : -PI / 2) * -1,
        pitch: -(0.16 + load * lean * 0.6),
        roll: 0,
        floor: 0,
        ...stance(
          { beat: 0, pace: 0, hold: 1, duck: lie ? 0.5 : 0.15 } as Parameters<
            typeof stance
          >[0],
          now,
        ),
      })
      if (v > 4 && up <= 0)
        for (let i = 0; i < (planing ? 4 : 1); i++)
          wet.add(
            x - fx * 1.2 + any(-0.3, 0.3),
            0.1,
            z - fz * 1.2 + any(-0.3, 0.3),
            -fx * 2 + any(-1, 1) - ax * spin * 4,
            any(0.8, 1 + v * 0.26),
            -fz * 2 + any(-1, 1) - az * spin * 4,
            FOAM,
            any(0.12, 0.32),
            any(0.3, 0.8),
          )
      wet.draw(dt, (put) => {
        const ux = -sin(wind.from),
          uz = -cos(wind.from)
        for (const f of flecks) {
          const here = air.at(f[0], f[1], now)
          f[0] += ux * here.force * 1.4 * dt
          f[1] += uz * here.force * 1.4 * dt
          f[2] -= dt
          if (f[2] < 0 || hypot(f[0] - x, f[1] - z) > 120) {
            f[0] = x + any(-100, 100)
            f[1] = z + any(-100, 100)
            f[2] = any(1, 3)
          }
          for (let i = 0; i < 4; i++)
            put(
              f[0] - ux * i * 0.8,
              0.5,
              f[1] - uz * i * 0.8,
              0.11 * (1 - i / 5),
              0xffffff,
              0.5,
            )
          if (here.gust > 0.35)
            for (let i = 0; i < 2; i++)
              put(
                f[0] + sin(i * 9 + f[2]) * 3,
                0.02,
                f[1] + cos(i * 7) * 3,
                0.9,
                0x2a5a8a,
                0,
              )
        }
      })
      const [ey, lk] = eye(
        dt,
        [
          x - fx * 7.4 - ax * side * 0.6,
          3 + y * 0.6,
          z - fz * 7.4 - az * side * 0.6,
        ],
        [x + fx * 6, 1.8 + y * 0.6, z + fz * 6],
      )
      return {
        eye: ey,
        look: lk,
        fov: 54 + min(12, v * 0.7),
        room: false,
        roll: -spin * 0.08,
      }
    },
    shown: () => ({
      big: clock(max(0, t)),
      rows: [`${score.toLocaleString("en-US")} points`, mph(v)],
      bar: clamp(strain / 0.86),
      good: [0.3, 0.78],
      bad: strain > 0.68,
      goal:
        strain > 0.68
          ? "Overpowered. Lean out or let go"
          : abs(ang) < 0.62
            ? "Too close to the wind. Turn away"
            : `Buoy ${min(mark, 10)} of 10`,
      to: zig[min(mark, zig.length - 1)],
      wind: wind.from + PI,
    }),
    drop() {
      kit.drop()
      body.drop()
      wet.drop()
    },
  }
}
void floor
