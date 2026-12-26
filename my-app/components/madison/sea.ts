import { fromGarage } from "./tuning"
import { edge as rough, twisted } from "./ladder"
import type { Free } from "./engine"
import { seated } from "./wardrobe"
import {
  any,
  aside,
  buoy,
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
  wrap,
  type Craft,
  type End,
  type P2,
  type World,
} from "./vessel"
import { LAPS } from "./waters"
import { animals, kicker, paddle } from "./hulls"

// Things on the lake with nobody pulling them: a jet ski that only steers with
// the throttle open, and a kayak that goes as well as it's paddled.
const { sin, cos, abs, hypot, min, max, PI, atan2, floor, round, exp } = Math
const FOAM = 0xe8f6ff

// How high a ramp is under a point, or nought off it.
export type Ramp = { x: number; z: number; yaw: number }
export const onRamp = (r: Ramp, x: number, z: number) => {
  const dx = x - r.x,
    dz = z - r.z,
    along = dx * sin(r.yaw) + dz * cos(r.yaw),
    side = dx * cos(r.yaw) - dz * sin(r.yaw)
  return abs(side) < 1.9 && along > -3.2 && along < 3.1
    ? clamp((along + 3.2) / 6) * 1.95
    : 0
}

// ------------------------------------------------------------------- jet ski
export function skiing(w: World): Craft {
  const { engine: e } = w,
    kit = props(e),
    line = curve(LAPS[w.mode] ?? LAPS.run, 4),
    GATES = 16,
    each = floor((line.length - 14) / GATES),
    free = w.mode === "free"
  // Every gate is a pair of buoys, red to the left as in any harbor. Every
  // fourth one is a ramp to be hit square on.
  const gates = free
      ? []
      : Array.from({ length: GATES }, (_, i) => {
          const k = 12 + i * each,
            [x, z] = line[k],
            yaw = facing(line[k - 1], line[k + 1]),
            ramp = i % 4 === 2,
            wide = (ramp ? 4.4 : 8 - i * 0.16) * (1 - rough(0.38)),
            [ax, az] = aside(yaw, wide),
            left = kit.make(buoy(0xc5203a)),
            right = kit.make(buoy(0x3f8a5a))
          left.at(x - ax, 0, z - az)
          right.at(x + ax, 0, z + az)
          return { x, z, yaw, wide, k, ramp, left, right, done: 0 }
        }),
    ramps: Ramp[] = free
      ? Array.from({ length: 14 }, (_, i): Ramp => {
          const a = i * 2.4,
            r = 60 + i * 26
          return {
            x: -1230 + cos(a) * r * 1.5,
            z: -760 + sin(a) * r * 0.75,
            yaw: a * 1.7,
          }
        }).filter((r) => onLake(e, r.x, r.z))
      : gates.filter((g) => g.ramp).map(({ x, z, yaw }) => ({ x, z, yaw }))
  ramps.forEach((r) => kit.make(kicker).at(r.x, 0, r.z, r.yaw))
  const me = kit.make([
      ...fromGarage("jetski"),
      ...seated(w.look, 0, 0.86, -0.45, { astride: true }),
    ]),
    wet = spray(e, 620),
    eye = chase(6),
    marker = kit.make([
      [0, 0, 0, 0.5, 1.7, 0.5, 0xffd04a, 1],
      [0, -0.9, 0, 0.5, 0.5, 0.5, 0xffd04a, 1],
    ])
  let [x, z] = line[2],
    yaw = facing(line[2], line[6]),
    y = 0,
    vx = 0,
    vz = 0,
    vy = 0,
    rev = 0,
    lean = 0,
    pitch = 0,
    roll = 0,
    air = 0,
    spun = 0,
    rolled = 0,
    // Feet off the back and both hands on, in the air.
    flat = 0,
    swim = 0,
    // Holding the throttle over a ramp isn't asking for a front flip.
    loose = false,
    t = free ? 90 : -3,
    gate = 0,
    score = 0,
    streak = 0,
    said = 4,
    over: End | null = null,
    foam = 0,
    tricks = 0,
    tank = 1,
    dry = false,
    // How hard it is being boosted, coming and going smoothly.
    punch = 0
  const trail: number[][] = []
  return {
    at: () => ({ x, z, yaw }),
    line: () => (free ? [] : line),
    dots: () =>
      free ? ramps.map((r) => ({ x: r.x, z: r.z, ink: "#ffd04a" })) : [],
    end: () => over,
    frame(dt, now, k): Free {
      const held = t < 0 || !!over
      if (free) t = over ? t : t - dt
      else if (!over) t += dt
      if (!free && t < 0.4 && Math.ceil(-t) < said) {
        said = Math.ceil(-t)
        w.shout(said > 0 ? String(said) : "Go!")
        w.sfx(said > 0 ? "tap" : "horn")
      }
      const gas = held || swim > 0 ? 0 : max(k.y, k.down("go") ? 1 : 0),
        brake = !held && (k.y < -0.3 || k.down("s")),
        // Run dry, it has to be let go of before it will catch again.
        boost = gas > 0 && k.down("shift") && tank > 0 && !dry,
        steer = held || swim > 0 ? 0 : k.x
      tank = clamp(tank + (boost ? -dt / 2.2 : dt / 14))
      if (tank <= 0) dry = true
      else if (dry && !k.down("shift") && tank > 0.05) dry = false
      punch = ease(punch, boost ? 1 : 0, boost ? 7 : 3, dt)
      rev = ease(rev, gas, gas > rev ? 3 : 5, dt)
      const [fx, fz] = [sin(yaw), cos(yaw)],
        fwd = vx * fx + vz * fz,
        side = vx * fz - vz * fx,
        speed = hypot(vx, vz)
      const sea = swell(x, z, now, 1 + min(1, speed / 20)),
        lift = ramps.reduce((h, r) => max(h, onRamp(r, x, z)), 0),
        floorY = max(sea, lift)
      if (air <= 0) {
        // The jet is what steers it. Off the throttle it just goes straight on,
        // which is how people hit docks.
        const bite = 0.22 + rev * 0.78,
          turn = steer * (1.9 - min(1, speed / 34) * 0.9) * bite
        yaw -= turn * dt * min(1, 0.25 + speed / 7)
        const push = rev * (boost ? 23 : 15),
          drag = 0.02 * fwd * abs(fwd) + fwd * (brake ? 1.7 : 0.16),
          // A hard turn at speed breaks the hull loose.
          grip = 3.4 - min(1.9, abs(steer) * speed * 0.05)
        const f = fwd + (push - drag) * dt,
          s = side * exp(-grip * dt)
        vx = fx * f + fz * s
        vz = fz * f - fx * s
        // Up on a wave or a ramp, and off the end of it if it's quick enough.
        const was = y
        y = ease(y, floorY, 14, dt)
        const climb = (y - was) / max(dt, 0.001)
        vy = ease(vy, climb, 12, dt)
        if (
          (lift === 0 && y > 1.1 && speed > 7) ||
          (vy > 2.6 && floorY < y - 0.12)
        ) {
          air = 0.001
          vy = min(9.5, 3.2 + speed * 0.24)
          spun = rolled = flat = 0
          loose = false
          w.sfx("swish")
        }
        pitch = ease(
          pitch,
          -min(0.2, rev * 0.16) -
            (lift ? 0.3 : 0) +
            (speed > 16 ? 0.1 : 0) +
            sin(now * 7) * min(0.03, speed * 0.002),
          7,
          dt,
        )
        lean = ease(lean, steer * min(0.62, speed * 0.034), 6, dt)
        roll = lean
      } else {
        air += dt
        vy -= 13.5 * dt
        y += vy * dt
        // Nothing to push against but themselves.
        if (abs(k.y) < 0.3) loose = true
        const flip = (k.y < 0 || loose ? k.y : 0) * 6.4 * dt * (held ? 0 : 1),
          turn = k.x * 7 * dt * (held ? 0 : 1)
        pitch += flip
        spun += flip
        roll += turn
        rolled += turn
        if (k.down("shift") && air > 0.15) flat += dt
        if (y <= max(sea, lift) && vy < 0) {
          const offP = abs(wrap(pitch)),
            offR = abs(wrap(roll)),
            flips = round(abs(spun) / (PI * 2)),
            rolls = round(abs(rolled) / (PI * 2)),
            long = air
          air = 0
          y = max(sea, lift)
          for (let i = 0; i < 26; i++)
            wet.add(
              x + any(-1, 1),
              0.2,
              z + any(-1, 1),
              vx * 0.3 + any(-4, 4),
              any(2, 7),
              vz * 0.3 + any(-4, 4),
              FOAM,
              any(0.2, 0.5),
              any(0.4, 1),
            )
          w.sfx("splash")
          if (offP > 0.95 || offR > 0.95) {
            swim = 1.9
            streak = 0
            vx *= 0.15
            vz *= 0.15
            pitch = roll = 0
            w.shout("Wipeout")
          } else {
            pitch = wrap(pitch)
            roll = wrap(roll)
            const neat = offP < 0.35 && offR < 0.35,
              pay =
                (flips * 250 +
                  rolls * 200 +
                  (flat > 0.25 ? 120 + min(1, flat) * 120 : 0) +
                  (long > 0.7 ? 40 : 0)) *
                (neat ? 1.25 : 1)
            if (flips || rolls || flat > 0.25) {
              tricks++
              streak++
              const got =
                round((pay * (1 + min(4, streak - 1) * 0.25)) / 10) * 10
              score += got
              tank = min(1, tank + 0.4)
              w.shout(
                (flat > 0.25 ? "Superman " : "") +
                  (flips > 1 ? "Double " : "") +
                  (flips ? (spun > 0 ? "front flip" : "backflip") : "") +
                  (flips && rolls ? " + " : "") +
                  (rolls ? (rolls > 1 ? "double " : "") + "barrel roll" : "") +
                  " " +
                  got,
              )
              w.sfx("coin")
            } else if (long > 0.8) score += 40
          }
          vy = 0
        }
      }
      if (swim > 0) {
        swim -= dt
        if (swim <= 0) w.sfx("grab")
      }
      let nx = x + vx * dt,
        nz = z + vz * dt
      if (!onLake(e, nx + vx * 0.12, nz + vz * 0.12)) {
        const [ox, oz] = shore(e, nx, nz),
          into = vx * ox + vz * oz
        if (into < 0) {
          if (into < -6) w.sfx("thud")
          vx -= ox * into * 1.5
          vz -= oz * into * 1.5
        }
        nx = x + (vx + ox * 2) * dt
        nz = z + (vz + oz * 2) * dt
        if (!onLake(e, nx, nz)) {
          nx = x
          nz = z
        }
      }
      x = nx
      z = nz
      // Through the gates, or round the outside of them.
      const g = gates[gate]
      if (g && !over) {
        const dx = x - g.x,
          dz = z - g.z,
          past = dx * sin(g.yaw) + dz * cos(g.yaw),
          off = abs(dx * cos(g.yaw) - dz * sin(g.yaw))
        if (past > 0 && past < 26 && off < 60) {
          if (off < g.wide) {
            const mid = off < max(1.2, g.wide * 0.3)
            score += mid ? 150 : 100
            w.sfx(mid ? "found" : "coin")
            if (mid) w.shout("Center line")
          } else {
            w.shout("Missed it")
            streak = 0
            t += 2
          }
          gate++
          if (gate >= gates.length) {
            const bonus = max(0, round((150 - t) * 20))
            w.sfx("roar")
            over = {
              score: score + bonus,
              text:
                bonus > 900
                  ? "Somewhere a harbor master is writing this down."
                  : "All the way round, and mostly dry.",
              rows: [
                ["Time", clock(t)],
                ["Time bonus", String(bonus)],
                ["Tricks landed", String(tricks)],
              ],
            }
          }
        }
        // Lost: straight back to the last one.
        if (hypot(dx, dz) > 420) {
          const b = gates[max(0, gate - 1)]
          x = b.x
          z = b.z
          yaw = b.yaw
          vx = vz = 0
        }
      }
      if (free && t <= 0 && !over) {
        w.sfx("horn")
        over = {
          score,
          text: tricks
            ? `${tricks} ${tricks === 1 ? "trick" : "tricks"} in ninety seconds.`
            : "Ninety quiet seconds on the lake. That counts too.",
        }
      }
      gates.forEach((q, i) => {
        const on = i === gate,
          bob = swell(q.x, q.z, now)
        const [ax, az] = aside(q.yaw, q.wide)
        q.left.show(i >= gate - 1)
        q.right.show(i >= gate - 1)
        q.left.at(
          q.x - ax,
          bob,
          q.z - az,
          0,
          sin(now + i) * 0.08,
          0,
          on ? 1.25 : 1,
        )
        q.right.at(
          q.x + ax,
          bob,
          q.z + az,
          0,
          cos(now + i) * 0.08,
          0,
          on ? 1.25 : 1,
        )
      })
      marker.show(!!gates[gate] && !over)
      if (gates[gate])
        marker.at(gates[gate].x, 5 + sin(now * 4) * 0.4, gates[gate].z, now * 2)
      const sunk = swim > 0 ? min(1, swim * 2) : 0
      me.at(x, y + 0.12 - sunk * 0.1, z, yaw, pitch, roll + sunk * 1.4)
      // A rooster tail off the jet, and the sides thrown out in a turn.
      foam += speed * dt
      if (air <= 0 && speed > 3) {
        if (rev > 0.3)
          for (let i = 0; i < 2; i++)
            wet.add(
              x - fx * 1.7,
              0.3,
              z - fz * 1.7,
              vx * 0.35 + any(-1.4, 1.4),
              any(1.5, 3 + rev * 3.4),
              vz * 0.35 + any(-1.4, 1.4),
              i ? FOAM : 0xffffff,
              any(0.1, 0.24),
              any(0.2, 0.42),
            )
        if (abs(lean) > 0.16)
          for (let i = 0; i < 2; i++) {
            const [ax, az] = aside(yaw, lean > 0 ? 0.8 : -0.8)
            wet.add(
              x + ax,
              0.2,
              z + az,
              ax * 5 + vx * 0.5,
              any(1.4, 4),
              az * 5 + vz * 0.5,
              FOAM,
              any(0.18, 0.4),
              any(0.3, 0.7),
            )
          }
        if (foam > 0.62) {
          foam = 0
          trail.push([x - fx, z - fz, fz * 0.5, -fx * 0.5, now])
          if (trail.length > 120) trail.shift()
        }
      }
      if (boost)
        wet.add(
          x - fx * 1.8,
          0.4,
          z - fz * 1.8,
          -fx * 6 + any(-1, 1),
          any(0, 2),
          -fz * 6 + any(-1, 1),
          0xffb04a,
          0.3,
          0.3,
          0,
        )
      wet.draw(dt, (put) => {
        trail.forEach(([a, b, u, v, born]) => {
          const old = now - born
          if (old > 4.5) return
          for (const q of [-1, 1])
            put(
              a + u * q * (1 + old * 2.4) + sin(born * 91 + q) * 0.16,
              0.02,
              b + v * q * (1 + old * 2.4) + cos(born * 73 + q) * 0.16,
              (0.2 + 0.1 * sin(born * 57)) * (1 - old / 4.6),
              FOAM,
              0.25,
            )
        })
      })
      const fast = min(1, speed / 26),
        up = 2.7 + (air > 0 ? min(3, y) * 0.4 : 0)
      const [ey, lk] = eye(
        dt,
        [
          x - fx * (6.4 + fast * 2),
          max(1, y * 0.7 + up),
          z - fz * (6.4 + fast * 2),
        ],
        [x + fx * 5, y * 0.8 + 1.1, z + fz * 5],
      )
      return {
        eye: ey,
        look: lk,
        fov: 52 + fast * 14 + punch * 8,
        rush: clamp((speed - 13) / 14),
        boost: punch,
        room: false,
        roll: air > 0 ? 0 : -lean * 0.22,
      }
    },
    shown: () => ({
      big: free ? clock(t) : clock(max(0, t)),
      rows: [`${score.toLocaleString("en-US")} points`, mph(hypot(vx, vz))],
      bar: tank,
      goal: gates[gate]
        ? gates[gate].ramp
          ? `Ramp, gate ${gate + 1} of ${gates.length}`
          : `Gate ${gate + 1} of ${gates.length}`
        : undefined,
      to: gates[gate] ? [gates[gate].x, gates[gate].z] : null,
    }),
    drop() {
      kit.drop()
      wet.drop()
    },
  }
}

// --------------------------------------------------------------------- kayak
const wild: [string, string, string][] = [
  ["ducks", "A mallard and four small mallards", "ripples"],
  ["turtle", "Painted turtles, sunning", "ripples"],
  ["heron", "A great blue heron", "goose"],
  ["otter", "An otter, eating lunch off itself", "bubbles"],
  ["loon", "A loon, just passing through", "ripples"],
  ["swan", "A tundra swan", "goose"],
  ["muskie", "A muskie the size of a couch", "splash"],
  ["eagle", "A bald eagle, unimpressed", "flamingo"],
]
export function paddling(w: World): Craft {
  const { engine: e } = w,
    kit = props(e)
  // East from past the pier, a stone’s throw off the shore the whole way.
  const start: P2 = [-2262, -488]
  let [x, z] = start
  const path: P2[] = [start]
  {
    let [u, v] = start,
      way = PI / 2
    for (let i = 0; i < 230; i++) {
      // Keeps about thirty metres from land by feeling for it on the left.
      let best = way,
        cost = 1e9
      for (let a = -0.5; a <= 0.5; a += 0.1) {
        const p = way + a,
          m = u + sin(p) * 5,
          n = v + cos(p) * 5
        let near = 60
        for (let r = 6; r < 60; r += 6)
          for (let b = 0; b < 6.2; b += 0.52)
            if (near > r && !onLake(e, m + cos(b) * r, n + sin(b) * r)) near = r
        const c = abs(near - 26) + abs(a) * 9 + (m < u ? 14 : 0)
        if (c < cost) {
          cost = c
          best = p
        }
      }
      way = best
      u += sin(way) * 5
      v += cos(way) * 5
      path.push([u, v])
    }
  }
  const line = curve(
    path.filter((_, i) => i % 6 === 0),
    4,
  )
  const herd = wild.map(([id, name, call], i) => {
    const k = min(line.length - 3, 16 + i * 17),
      [a, b] = line[k],
      yaw = facing(line[k - 1], line[k + 1]),
      // Some of them closer in, some of them further out.
      [ox, oz] = aside(yaw, [-9, 11, 13, -8, -12, 7, -10, 12][i]),
      land = !onLake(e, a + ox, b + oz),
      px = land ? a - ox * 0.6 : a + ox,
      pz = land ? b - oz * 0.6 : b + oz,
      body = kit.make(animals[id])
    return {
      id,
      name,
      call,
      x: px,
      z: pz,
      yaw: any(0, 6),
      body,
      seen: 0,
      fear: 0,
      gone: 0,
    }
  })
  const hull = kit.make([
      ...fromGarage("kayak"),
      ...seated(w.look, 0, 0.42, -0.1, { reach: 1.1 }),
    ]),
    blade = kit.make(paddle),
    wet = spray(e, 300),
    eye = chase(4)
  let yaw = facing(line[0], line[3]),
    v = 0,
    slip = 0,
    spin = 0,
    // Which side the last stroke was, and how long ago.
    side = 0,
    since = 9,
    stroke = 0,
    dip = 0,
    rhythm = 0,
    heel = 0,
    t = 210 - rough(70),
    score = 0,
    found = 0,
    over: End | null = null,
    noise = 0,
    look = 0
  const rings: number[][] = []
  const pull = (s: number) => {
    // Too soon and the blade only slaps the water. The best stroke comes as the
    // last one's glide is just dying away.
    const good = clamp(1 - abs(since - 0.62) / 0.55),
      same = s === side,
      power = since < 0.2 ? 0.15 : 0.45 + good * 0.75
    rhythm = same ? rhythm * 0.6 : clamp(rhythm + (good > 0.5 ? 0.16 : -0.12))
    v += power * (same ? 0.62 : 0.92) * (1 + rhythm * 0.3)
    spin -= -s * (same ? 0.5 : 0.36) * power
    noise = max(noise, power * (0.5 + v * 0.16))
    side = s
    since = 0
    stroke = 0.001
    dip = s
    heel += s * 0.05
    const [ax, az] = aside(yaw, s * 1.2)
    rings.push([x + ax, z + az, 0])
    for (let i = 0; i < 6; i++)
      wet.add(
        x + ax,
        0.1,
        z + az,
        any(-1, 1) - sin(yaw),
        any(0.6, 1.8),
        any(-1, 1) - cos(yaw),
        FOAM,
        any(0.08, 0.17),
        0.5,
      )
    w.sfx(good > 0.6 ? "bubbles" : "step")
  }
  return {
    at: () => ({ x, z, yaw }),
    line: () => line,
    dots: () =>
      herd
        .filter((h) => !h.seen && !h.gone)
        .map((h) => ({ x: h.x, z: h.z, ink: "#8de9cb" })),
    end: () => over,
    frame(dt, now, k): Free {
      if (!over) t -= dt
      since += dt
      if (!over) {
        if (k.hit("a") || k.hit("arrowleft")) pull(-1)
        if (k.hit("d") || k.hit("arrowright")) pull(1)
        // Either paddle on its own, held against the water, is a brake.
        if (k.down("s") || k.y < -0.4) {
          v *= exp(-dt * 1.6)
          spin *= exp(-dt * 2)
        }
      }
      if (stroke) stroke = stroke + dt * 2.4 > 1 ? 0 : stroke + dt * 2.4
      noise *= exp(-dt * 0.9)
      rhythm *= exp(-dt * 0.05)
      v *= exp(-dt * (0.13 + v * 0.055))
      spin *= exp(-dt * 1.5)
      yaw += spin * dt * 1.7
      slip = ease(slip, spin * v * 0.5, 2, dt)
      heel = ease(heel, 0, 3, dt)
      const [fx, fz] = [sin(yaw), cos(yaw)],
        // The lake always has some opinion about where you should be.
        drift = 0.14
      let nx = x + (fx * v + fz * slip + sin(now * 0.05) * drift) * dt,
        nz = z + (fz * v - fx * slip + cos(now * 0.07) * drift) * dt
      if (!onLake(e, nx + fx * 1.8, nz + fz * 1.8)) {
        const [ox, oz] = shore(e, nx, nz)
        v *= 0.5
        nx = x + ox * dt * 2
        nz = z + oz * dt * 2
      }
      x = nx
      z = nz
      let near = 1e9,
        to: (typeof herd)[number] | null = null
      for (const h of herd) {
        const d = hypot(h.x - x, h.z - z)
        if (h.gone) {
          h.gone += dt
          const up = /heron|swan|eagle|ducks/.test(h.id)
          h.body.at(
            h.x + sin(h.yaw) * h.gone * 9,
            up ? h.gone * 4 : -h.gone * 1.4,
            h.z + cos(h.yaw) * h.gone * 9,
            h.yaw,
            up ? -0.3 : 0.5,
            sin(now * 14) * 0.3,
          )
          if (h.gone > 4) h.body.show(false)
          continue
        }
        if (!h.seen && d < near) {
          near = d
          to = h
        }
        const nose = atan2(x - h.x, z - h.z)
        if (d < 22) h.yaw += wrap(nose + 1.2 - h.yaw) * min(1, dt * 0.8)
        else h.yaw += sin(now * 0.3 + h.x) * dt * 0.1
        const jump = h.id === "muskie" ? max(0, sin(now * 0.9)) * 1.1 - 0.4 : 0
        h.body.at(
          h.x,
          swell(h.x, h.z, now, 0.6) + jump,
          h.z,
          h.yaw,
          h.id === "muskie" ? -cos(now * 0.9) * 0.6 : 0,
          sin(now * 0.8 + h.x) * 0.04,
        )
        if (h.seen || over) continue
        // Quiet gets you close. A splash or a rush does not.
        const loud =
          (noise * 1.5 + v * 0.2) *
          (1 + rough(0.45)) *
          (twisted("quick") ? 1.25 : 1)
        if (d < 15) h.fear += (loud * (1 - d / 24) - 0.34) * dt
        h.fear = max(0, h.fear)
        if (h.fear > 1) {
          h.gone = 0.01
          h.yaw = nose + PI
          w.sfx(h.call as "ripples")
          w.shout("Spooked it")
        } else if (d < 10.5) {
          h.seen = now
          found++
          const calm = round((1 - h.fear) * 100)
          score += 100 + calm
          w.sfx("found")
          w.say(
            `${h.name}. ${calm > 75 ? "It never knew you were there." : "It kept an eye on you."}`,
          )
        }
      }
      if (!over && (t <= 0 || herd.every((h) => h.seen || h.gone))) {
        const early = found === herd.length ? round(max(0, t)) * 3 : 0
        over = {
          score: score + early,
          text:
            found === herd.length
              ? "Every one of them. The Lakeshore Preserve would like a word, a nice one."
              : `${found} of ${herd.length} seen. The rest saw you first.`,
          rows: [
            ["Seen", `${found} of ${herd.length}`],
            ["Quiet", String(score - found * 100)],
          ],
        }
        w.sfx("all")
      }
      const bob = swell(x, z, now, 0.7)
      hull.at(x, bob + 0.08, z, yaw, sin(now * 1.3) * 0.02, heel + spin * 0.06)
      // The blade swings from one side to the other and dips on the pull.
      const s = stroke ? sin(stroke * PI) : 0,
        reach = stroke ? cos(stroke * PI) * 0.6 : 0
      blade.at(
        x + fx * (0.35 + reach * 0.4),
        bob + 1.02,
        z + fz * (0.35 + reach * 0.4),
        yaw + dip * reach,
        0,
        dip * (0.18 + s * 0.42),
      )
      wet.draw(dt, (put) => {
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i]
          r[2] += dt
          if (r[2] > 1.8) {
            rings.splice(i, 1)
            continue
          }
          for (let a = 0; a < 8; a++)
            put(
              r[0] + cos(a * 0.785) * r[2] * 1.3,
              0.03,
              r[1] + sin(a * 0.785) * r[2] * 1.3,
              0.14 * (1 - r[2] / 1.8),
              FOAM,
              0.2,
            )
        }
        if (v > 1)
          for (const q of [-1, 1])
            for (let i = 0; i < 6; i++) {
              const [ax, az] = aside(yaw, q * (0.3 + i * 0.22))
              put(
                x + fx * (2.2 - i * 0.7) + ax,
                0.03,
                z + fz * (2.2 - i * 0.7) + az,
                0.1 * min(1, v / 3),
                FOAM,
                0.2,
              )
            }
      })
      // Looks over toward whatever is close.
      look = ease(
        look,
        to && near < 24
          ? clamp(wrap(atan2(to.x - x, to.z - z) - yaw), -0.7, 0.7)
          : 0,
        1.6,
        dt,
      )
      const a = yaw + look * 0.6
      const [ey, lk] = eye(
        dt,
        [x - sin(a) * 5.4, 2.5 + bob, z - cos(a) * 5.4],
        [x + sin(a) * 6, 0.7, z + cos(a) * 6],
      )
      return { eye: ey, look: lk, fov: 54, room: false, roll: -heel * 0.4 }
    },
    shown() {
      let near = 1e9,
        to: P2 | null = null
      for (const h of herd)
        if (!h.seen && !h.gone) {
          const d = hypot(h.x - x, h.z - z)
          if (d < near) {
            near = d
            to = [h.x, h.z]
          }
        }
      return {
        big: clock(t),
        rows: [`${found} of ${herd.length} seen`, `${score} points`],
        // How the last stroke is dying away, and when to take the next.
        bar: clamp(since / 1.3),
        good: [0.36, 0.66],
        goal:
          near < 21
            ? noise > 0.5
              ? "Easy. Let it glide"
              : "Something’s there. Drift in"
            : to
              ? `Something moving, ${round(near)} m`
              : undefined,
        to,
      }
    },
    drop() {
      kit.drop()
      wet.drop()
    },
  }
}
