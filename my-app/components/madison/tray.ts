import { edge, saw } from "./ladder"
import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  mix,
  posed,
  stride,
  wrap,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { current } from "./themes"

// Down Observatory Hill on a cafeteria tray, the way it has been done for as
// long as there have been trays. The hill is the real one: every bump is in the
// survey, and so are the trees.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, floor } = Math
export const TOP: P2 = [-2036, -209],
  FOOT: P2 = [-2050, -322]
const EDGE = 30,
  G = 9.8
type Gate = { x: number; z: number; half: number; done: number }
type Ramp = { x: number; z: number }
// The middle of the run at some way down it, which wanders more every time.
export const lineAt = (z: number, run: number, seed: number) => {
  const q = clamp((TOP[1] - z) / (TOP[1] - FOOT[1]))
  return (
    mix(TOP[0], FOOT[0], q) +
    sin(q * (5 + min(5, run) * 0.9) + seed) *
      min(15, 6 + run * 1.7) *
      clamp(q * 5)
  )
}
export const halfOf = (run: number) => max(2, 3.6 - run * 0.26)
const plate = (snow: boolean): Bit[] => [
  [0, 0.04, 0, 1.15, 0.08, 1.5, 0xc5203a, 0.25],
  [0, 0.08, 0.76, 1.15, 0.2, 0.08, 0xe04a5a, 0.3],
  [0, 0.08, -0.76, 1.15, 0.2, 0.08, 0xe04a5a, 0.3],
  [-0.58, 0.08, 0, 0.08, 0.2, 1.5, 0xe04a5a, 0.3],
  [0.58, 0.08, 0, 0.08, 0.2, 1.5, 0xe04a5a, 0.3],
  ...(snow ? [] : ([[0, 0.12, 0, 0.9, 0.02, 1.2, 0xa81a30]] as Bit[])),
]
const flag = (ink: number): Bit[] => [
  [0, -0.4, 0, 0.12, 2.9, 0.12, 0xfff6ec, 0.4],
  [0.42, 1.7, 0, 0.8, 0.7, 0.08, ink, 0.7],
]
const kicker: Bit[] = [
  [0, 0, -0.5, 3, 0.14, 2.6, 0xfff6ec, 0.3, 0, 0.34],
  [0, -0.4, 0.5, 2.8, 0.9, 0.3, 0x2f74c0, 0.2],
  [0, 0.42, 0.62, 3, 0.12, 0.2, 0xffd04a, 0.9],
]
export function traying(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(52),
    snow = current.theme.snow > 0.4,
    H = (x: number, z: number) => e.height(x, z) + 0.12,
    sled = kit.make(plate(snow)),
    me = kit.figure(w.body),
    fans = [9, 27, 41, 63, 71, 82].map((s) => kit.figure(person(outfit(s)))),
    powder = kit.keep(dust(e, 220, 60)),
    reds = Array.from({ length: 9 }, () => [
      kit.make(flag(0xc5203a)),
      kit.make(flag(0x2f74c0)),
    ]),
    ramps = [0, 1].map(() => kit.make(kicker)),
    p = posed(0.9)
  // Nobody strolls across the start.
  e.empty([TOP[0] - 22, TOP[0] + 22, TOP[1] - 26, TOP[1] + 14])
  // Every trunk on the hill that is in reach. Where they stand too thick to see
  // through, some of them stay home.
  const trunks: number[][] = []
  e.fell((x, _y, z, size) => {
    if (x < -2100 || x > -1980 || z > -198 || z < -345) return false
    // Nothing on the start, and the run-out is kept clear.
    if (z > -219 && abs(x - TOP[0]) < 14) return true
    if (z < -300 && abs(x - FOOT[0]) < 22) return true
    for (const t of trunks) if (hypot(t[0] - x, t[1] - z) < 8.5) return true
    trunks.push([x, z, size])
    return false
  })
  let phase: "ready" | "slide" | "stop" | "over" = "ready",
    t = 0,
    run = 0,
    seed = any(0, 6),
    lives = 3,
    score = 0,
    x = TOP[0],
    z = TOP[1],
    y = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    yaw = PI,
    roll = 0,
    pitch = 0,
    air = 0,
    flown = 0,
    spun = 0,
    crash = 0,
    combo = 0,
    passed = 0,
    gone = 0,
    told = false,
    close = 0,
    near = 0,
    tilt = 0
  const gates: Gate[] = Array.from({ length: 9 }, () => ({
      x: 0,
      z: 0,
      half: 3,
      done: 0,
    })),
    jumps: Ramp[] = [
      { x: 0, z: 0 },
      { x: 0, z: 0 },
    ]
  // Shoves a point sideways until there is no tree in it.
  const clear = (x0: number, z0: number, room: number) => {
    for (let i = 0; i < 14; i++) {
      const at = x0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.4
      if (trunks.every((q) => hypot(q[0] - at, q[1] - z0) > room)) return at
    }
    return x0
  }
  function reset() {
    phase = "ready"
    t = 0
    x = TOP[0]
    z = TOP[1]
    y = H(x, z)
    vx = vy = vz = 0
    yaw = PI
    air = flown = spun = crash = 0
    combo = 0
    gone = 0
    gates.forEach((q, i) => {
      q.half = halfOf(run + edge(6))
      q.z = TOP[1] - 17 - i * 11.4
      q.x = clear(lineAt(q.z, run + edge(6), seed), q.z, q.half + 0.9)
      q.done = 0
      reds[i].forEach((r, j) => {
        const u = q.x + (j ? q.half : -q.half)
        r.at(u, H(u, q.z), q.z, j ? 0 : PI)
      })
    })
    jumps.forEach((j, i) => {
      const at = gates[i ? 6 : 2]
      j.z = at.z - 5.4
      j.x = clear(at.x, j.z, 2.6)
      ramps[i].at(j.x, H(j.x, j.z), j.z, PI)
    })
  }
  reset()
  function wipe(text: string) {
    if (crash) return
    crash = 0.01
    saw(false, 2)
    lives--
    combo = 0
    vx *= -0.25
    vz *= 0.2
    vy = 3
    air = 0.01
    w.shout(text, true)
    w.sound("crash")
    for (let i = 0; i < 26; i++)
      powder.add(
        x,
        y + 0.4,
        z,
        any(-4, 4),
        any(1, 5),
        any(-4, 4),
        snow ? 0xfff6ec : i % 2 ? 0x6cc05a : 0x4a9a5a,
        0.16,
        0.9,
      )
  }
  w.shout(snow ? "Fresh snow" : "Wet grass. Good enough")
  return {
    frame(dt, time) {
      t += dt
      if (phase === "ready" && ((t > 0.5 && (k.hits || k.y > 0.4)) || t > 7)) {
        phase = "slide"
        t = 0
        vz = -2.6
        w.sound("whistle")
      }
      if (phase === "slide") {
        gone += dt
        for (let i = 0; i < 2; i++) step(dt / 2)
        if (crash) {
          crash += dt
          if (crash > 1.5) {
            if (lives <= 0) phase = "over"
            else if (z < FOOT[1] + 14) bottom()
            else {
              // Back on, a little slower than before.
              crash = 0
              vx = 0
              vz = -2.4
              x = clear(x, z, 2)
              y = H(x, z)
              air = 0
            }
            t = 0
          }
        } else if (z < FOOT[1]) bottom()
      }
      if (phase === "stop") {
        vx *= exp(-dt * 2.4)
        vz *= exp(-dt * 2.4)
        x += vx * dt
        z += vz * dt
        y = ease(y, H(x, z), 14, dt)
        if (t > 2) {
          run++
          seed += any(1, 3)
          reset()
        }
      }
      if (phase === "over" && !told) {
        told = true
        w.done({
          score,
          text:
            run > 6
              ? "Dining services would like the tray back. As a museum piece."
              : run > 3
                ? "People at the top are asking to borrow it."
                : run > 0
                  ? "One more. Everybody always says one more."
                  : "The tree was there first.",
          rows: [
            ["Runs", String(run)],
            ["Gates", String(passed)],
          ],
        })
      }
      draw(dt, time)
      return f
    },
    drop() {
      e.fell()
      e.empty(null)
      kit.drop()
    },
  }
  function bottom() {
    phase = "stop"
    t = 0
    const fast = max(0, floor((15 - gone) * 4)),
      all = gates.every((q) => q.done === 1)
    score += 20 + fast + (all ? 30 : 0)
    w.shout(`${all ? "Every gate" : "Made it"} +${20 + fast + (all ? 30 : 0)}`)
    w.sound(all ? "roar" : "coin")
    if (all) cheer(powder, x, y + 2, z, 40)
  }
  function step(dt: number) {
    const v = hypot(vx, vz),
      on = !crash,
      sx = on ? k.x : 0,
      ground = H(x, z)
    if (air) {
      air += dt
      vy -= G * dt
      y += vy * dt
      // Holding on while it goes round.
      if (on) {
        spun += sx * dt * 5.2
        yaw -= sx * dt * 5.2
      }
      if (y <= ground) {
        y = ground
        const hard = -vy
        if (on) {
          const turns = Math.round(abs(spun) / PI),
            off = abs(spun) - turns * PI
          if (flown > 0.45 && abs(off) > 1.15) wipe("Came down sideways")
          else if (flown > 0.45) {
            const got = floor(flown * 14) + turns * 18
            score += got
            w.shout(
              `${turns ? ["", "Half spin", "Full spin", "Spin and a half"][min(3, turns)] : "Air"} +${got}`,
            )
            w.sound("coin")
          }
          if (hard > 4) {
            w.sound("thud")
            for (let i = 0; i < 8; i++) puff(2)
          }
        }
        air = flown = spun = 0
        vy = 0
      } else flown += dt
    } else {
      // Downhill is wherever the ground says it is.
      const d = 0.8,
        gx = (H(x + d, z) - H(x - d, z)) / (d * 2),
        gz = (H(x, z + d) - H(x, z - d)) / (d * 2),
        l = 1 + gx * gx + gz * gz,
        tuck = on && k.y > 0.3,
        dig = on && k.y < -0.3
      vx -= (G * gx * dt * 1.45) / l
      vz -= (G * gz * dt * 1.45) / l
      const rub = (snow ? 0.42 : 0.55) + (dig ? 4.2 : 0) + abs(sx) * 0.5,
        drag = tuck ? 0.0042 : 0.0088,
        slow = max(0, 1 - ((rub + drag * v * v) * dt) / max(0.2, v))
      vx *= slow
      vz *= slow
      // Leaning turns it, less the faster it goes.
      const bend = sx * dt * mix(2.5, 1.35, clamp(v / 20)),
        c = cos(bend),
        s = sin(bend),
        ax = vx * c - vz * s
      vz = vx * s + vz * c
      vx = ax
      // Nobody slides back up.
      if (vz > -1.2) vz -= 3 * dt
      const was = y
      y = H(x + vx * dt, z + vz * dt)
      vy = (y - was) / max(dt, 1e-4)
      if (on) {
        for (const j of jumps) {
          const a = z - j.z
          if (
            abs(x - j.x) < 1.7 &&
            a < 0.2 &&
            a > -max(0.6, v * dt * 1.5) &&
            v > 4
          ) {
            air = 0.01
            flown = 0
            spun = 0
            vy = 1.2 + v * 0.3
            y += 0.5
            w.sound("swish")
            w.shout("Up")
          }
        }
        const want = atan2(vx, vz)
        yaw += clamp(wrap(want - yaw), -8 * dt, 8 * dt)
        if (v > 5 && Math.random() < dt * (v * 1.2 + abs(sx) * 24)) puff(1)
      }
    }
    x += vx * dt
    z += vz * dt
    if (!on) return
    close = 0
    for (const q of trunks) {
      const far = hypot(q[0] - x, q[1] - z)
      if (far < 0.85 && y - H(x, z) < 2.4) return wipe("Tree")
      if (far < 1.9) close = max(close, 1)
    }
    if (close && !near) {
      score += 3
      w.sound("swish")
    }
    near = close
    if (abs(x - lineAt(z, run + edge(6), seed)) > EDGE)
      return wipe("Off the hill")
    for (const q of gates) {
      if (q.done || z > q.z) continue
      if (abs(x - q.x) < q.half) {
        q.done = 1
        combo++
        passed++
        const got = 6 + min(14, combo * 2) + run
        score += got
        w.sound(combo % 4 ? "coin" : "found")
        if (combo > 3 && combo % 3 === 0) w.shout(`${combo} gates`)
      } else {
        q.done = 2
        combo = 0
        w.sound("tick")
      }
    }
  }
  function puff(up: number) {
    powder.add(
      x + any(-0.5, 0.5) - vx * 0.03,
      y + 0.1,
      z - vz * 0.03 + 0.5,
      any(-1, 1) + vx * 0.3,
      any(0.5, 1.4) * up,
      any(-1, 1) + vz * 0.3,
      snow ? 0xfff6ec : Math.random() < 0.6 ? 0x6cc05a : 0xb8e986,
      any(0.1, 0.2),
      any(0.4, 0.8),
    )
  }
  function draw(dt: number, time: number) {
    const d = 0.7,
      s = sin(yaw),
      c = cos(yaw),
      sx = phase === "slide" && !crash ? k.x : 0,
      up = air
        ? clamp(vy * 0.05, -0.4, 0.4)
        : Math.atan(
            (H(x + s * d, z + c * d) - H(x - s * d, z - c * d)) / (d * 2),
          ),
      side = air
        ? 0
        : Math.atan(
            (H(x + c * d, z - s * d) - H(x - c * d, z + s * d)) / (d * 2),
          )
    pitch = ease(pitch, -up, 14, dt)
    roll = ease(roll, side - sx * 0.3, 10, dt)
    if (crash) tilt += dt * 9
    else tilt = 0
    sled.at(
      x + (crash ? s * 1.4 : 0),
      y + (crash ? 0.3 : 0.05),
      z + (crash ? c * 1.4 : 0),
      yaw + (crash ? tilt : 0),
      pitch,
      roll + (crash ? tilt * 0.6 : 0),
    )
    stride(p, 0, 0, time)
    p.x = x
    p.y = y - 0.55
    p.z = z
    p.yaw = yaw
    p.pitch = pitch + (k.y > 0.3 && phase === "slide" ? 0.35 : -0.1)
    p.roll = roll
    p.floor = H(x, z)
    p.swing[4] = p.swing[5] = 1.5
    p.swing[2] = p.swing[3] = 0.8
    p.side[2] = -0.35
    p.side[3] = 0.35
    if (phase === "ready" && t < 0.5 + 9) p.swing[2] = 0.9 + sin(time * 5) * 0.2
    if (air && !crash) p.side[2] = -1.3
    if (crash) {
      p.pitch = tilt * (crash < 0.8 ? 1 : 0) - (crash < 0.8 ? 0 : 1.3)
      p.y = y + 0.4
      p.swing[2] = p.swing[3] = 2.2
    }
    if (phase === "stop") p.swing[2] = p.swing[3] = 2.8
    me.pose(p)
    fans.forEach((m, i) => {
      const at = i < 3,
        fx = at ? TOP[0] + 3.2 + i * 1.3 : FOOT[0] - 7 + i * 3 - 9,
        fz = at ? TOP[1] + 1.6 - i * 0.5 : FOOT[1] - 12,
        joy = at ? phase === "ready" : phase === "stop"
      stride(p, 0, 0, time + i)
      p.x = fx
      p.y = H(fx, fz) + (joy ? abs(sin(time * 7 + i)) * 0.3 : 0)
      p.z = fz
      p.yaw = at ? atan2(x - fx, z - fz) : 0
      p.floor = H(fx, fz)
      if (joy) p.swing[2] = 2.8
      m.pose(p)
    })
    gates.forEach((q, i) =>
      reds[i].forEach((r) => r.show(!q.done || q.z > z - 2)),
    )
    powder.draw(dt, -1e9, (put) => {
      // Dots on the ground from here through the next few gates.
      if (phase === "over") return
      let px = x,
        pz = z,
        n = 0
      for (const q of gates) {
        if (q.done || n > 40) continue
        for (let i = 1; i <= 7; i++) {
          const u = mix(px, q.x, i / 7),
            v = mix(pz, q.z, i / 7)
          if (abs(v - z) > 2.4)
            put(u, H(u, v) + 0.12, v, 0.17, i === 7 ? 0xffd04a : 0xfff6ec, 1)
          n++
        }
        px = q.x
        pz = q.z
      }
    })
    const tall = k.aspect < 1,
      v = hypot(vx, vz),
      way = v > 2 && !crash ? atan2(vx, vz) : PI,
      r = (tall ? 7.6 : 6.6) + v * 0.06,
      ex = x - sin(way) * r,
      ez = z - cos(way) * r
    aim(
      f,
      ex,
      max(H(ex, ez) + 1.2, y + (tall ? 3.7 : 3.1)),
      ez,
      x + sin(way) * 7,
      H(x + sin(way) * 7, z + cos(way) * 7) + (tall ? 0.4 : 1),
      z + cos(way) * 7,
      1 - exp(-dt * 6),
    )
    f.fov = ease(f.fov, 48 + min(14, v * 0.75), 3, dt)
    f.roll = ease(f.roll, sx * 0.05, 5, dt)
    f.score = score
    f.big = String(score)
    f.small =
      phase === "over"
        ? "Done for the day"
        : `Run ${run + 1} · ${floor(v * 2.237)} mph · ${"●".repeat(max(0, lives))}${"○".repeat(3 - max(0, lives))}`
    f.main = phase === "ready" ? "Push off" : ""
  }
}
