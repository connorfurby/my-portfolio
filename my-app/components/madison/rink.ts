import { edge as rough, saw, twisted } from "./ladder"
import { FLOOR, RINK as HALL } from "./bakke"
import { clearIce, ICE, onLake } from "./pond"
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

// Open skate at the Bakke, against the clock. Skates only go the way they are
// pointed, so turning is a matter of edges, and everything keeps moving.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, floor } = Math
// The sheet at the Bakke, or one cleared on the lake.
let RINK = HALL,
  Y = FLOOR + 0.13,
  W = RINK.w - 0.7,
  D = RINK.d - 0.7
const CORNER = 7.4
// How far either side of the middle the posts stand, which gets tighter.
export const gapOf = (n: number) => mix(2.7, 1.75, 1 - exp(-n / 18))
// How far past the boards a point is, and which way back in.
export function boards(x: number, z: number, out: P2): number {
  const u = x - RINK.x,
    v = z - RINK.z,
    a = abs(u) - (W - CORNER),
    b = abs(v) - (D - CORNER)
  if (a > 0 && b > 0) {
    const l = hypot(a, b)
    out[0] = (-Math.sign(u) * a) / l
    out[1] = (-Math.sign(v) * b) / l
    return l - CORNER
  }
  if (abs(u) - W > abs(v) - D) {
    out[0] = -Math.sign(u)
    out[1] = 0
    return abs(u) - W
  }
  out[0] = 0
  out[1] = -Math.sign(v)
  return abs(v) - D
}
// How many seconds each gate is worth.
export const grace = (n: number) => mix(5.4, 2, 1 - exp(-n / 20))
const post = (ink: number): Bit[] => [
  [0, 0, 0, 0.62, 0.12, 0.62, 0x2a2440],
  [0, 0.12, 0, 0.4, 0.5, 0.4, ink, 0.8],
  [0, 0.62, 0, 0.3, 0.4, 0.3, 0xfff6ec, 0.8],
  [0, 1.02, 0, 0.2, 0.7, 0.2, ink, 1],
]
export function skate(w: Field): Sport {
  RINK = onLake(w.spot)
  Y = w.spot ? ICE : FLOOR + 0.13
  W = RINK.w - 0.7
  D = RINK.d - 0.7
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(50)
  f.room = !w.spot
  if (w.spot) clearIce(kit, w.spot)
  // Off the ice, everyone.
  e.empty([RINK.x - RINK.w, RINK.x + RINK.w, RINK.z - RINK.d, RINK.z + RINK.d])
  const pair = [0xffd04a, 0x7addd6].map((c) => [
      kit.make(post(c)),
      kit.make(post(c)),
    ]),
    ice = kit.keep(dust(e, 150, 150)),
    me = kit.figure(w.body),
    others = [5, 17, 23, 38].map((s, i) => ({
      body: kit.figure(person(outfit(s))),
      a: i * 1.26,
      r: 0.42 + (i % 3) * 0.17,
      v: 0.13 + (i % 2) * 0.04,
      x: 0,
      z: 0,
      ouch: 0,
    })),
    p = posed(0.9),
    // Where the blades have been.
    cut = new Float32Array(120 * 2),
    near: P2 = [0, 0]
  let x = RINK.x - 17,
    z = RINK.z,
    y = 0,
    vy = 0,
    vx = 0,
    vz = 0,
    // Which way the skates point.
    yaw = PI / 2,
    beat = 0,
    crouch = 0,
    air = false,
    spun = 0,
    // A backflip: how far over, and whether one is wanted. And a toe touch.
    over_ = 0,
    flips = 0,
    touch = 0,
    down = 0,
    left = 28,
    score = 0,
    gates = 0,
    combo = 1,
    since = 9,
    tricks = 0,
    top = 0,
    over = 0,
    cuts = 0,
    trail = 0,
    lean = 0,
    heading = PI / 2,
    was = 0
  type Gate = { x: number; z: number; a: number; half: number }
  const place = (from: Gate): Gate => {
    // Somewhere ahead of the last one that has room on both sides.
    let best: Gate = from,
      most = -1e9
    for (let i = 0; i < 26; i++) {
      const gx = RINK.x + any(-W + 3.6, W - 3.6),
        gz = RINK.z + any(-D + 3.2, D - 3.2),
        far = hypot(gx - from.x, gz - from.z),
        a = atan2(gx - from.x, gz - from.z),
        bend = abs(wrap(a - from.a)),
        room = -boards(gx, gz, near)
      const v =
        -abs(far - 13) * 0.6 -
        bend * (gates > 12 ? 1 : gates > 4 ? 2.6 : 6) +
        min(3, room) -
        // The nets are in the way at either end.
        (abs(gz - RINK.z) < 4 && abs(gx - RINK.x) > 22 ? 20 : 0) +
        Math.random()
      if (v > most) {
        most = v
        best = {
          x: gx,
          z: gz,
          a: a + any(-0.4, 0.4),
          half: gapOf(gates + rough(40)) * (twisted("small") ? 0.84 : 1),
        }
      }
    }
    return best
  }
  const first: Gate = { x: RINK.x - 6, z: RINK.z, a: PI / 2, half: 2.7 },
    line: Gate[] = [first, place(first)]
  function fall(text: string) {
    if (down > 0) return
    down = 1.25
    saw(false)
    air = false
    crouch = 0
    combo = 1
    vx *= 0.35
    vz *= 0.35
    w.shout(text, true)
    w.sound("thud")
    for (let i = 0; i < 14; i++)
      ice.add(
        x,
        Y + 0.2,
        z,
        any(-3, 3),
        any(1, 3),
        any(-3, 3),
        0xfff6ec,
        0.12,
        0.6,
      )
  }
  function land() {
    air = false
    y = vy = 0
    const turns = abs(spun) / (PI * 2),
      v = hypot(vx, vz),
      way = atan2(vx, vz),
      // Backward is as good as forward.
      off = v < 1 ? 0 : min(abs(wrap(yaw - way)), PI - abs(wrap(yaw - way)))
    w.sound("skid")
    const short = flips * PI * 2 - over_,
      went = flips
    over_ = flips = 0
    if (short > 0.7) return fall("Not all the way over")
    if (off > 0.85) return fall("Caught an edge")
    if (went || touch > 0.25) {
      const got = (went ? 45 * went : 12) * (1 + floor(combo / 4))
      score += got
      tricks++
      left = min(40, left + (went ? 2 : 0.5))
      w.shout(
        `${went ? (went > 1 ? "Double backflip" : "Backflip") : "Split jump"} +${got}`,
      )
      w.sound(went ? "roar" : "coin")
      if (went) cheer(ice, x, Y + 2, z, 30)
    }
    touch = 0
    const halves = Math.round(turns * 2)
    if (halves > 0) {
      const got = [0, 5, 20, 38, 60, 90, 130][min(6, halves)]
      score += got * (1 + floor(combo / 4))
      tricks++
      top = max(top, halves)
      left = min(40, left + halves * 0.5)
      w.shout(
        `${["", "Half turn", "Single", "One and a half", "Double", "Two and a half", "Triple"][min(6, halves)]} +${got * (1 + floor(combo / 4))}`,
      )
      w.sound(halves > 2 ? "roar" : "coin")
      if (halves > 2) cheer(ice, x, Y + 2, z, 24)
    }
    // Ends up pointing the way they are going, one way round or the other.
    yaw = abs(wrap(yaw - way)) > PI / 2 ? way + PI : way
  }
  return {
    frame(dt, time) {
      since += dt
      if (over) over += dt
      else {
        left -= dt
        if (left <= 0) {
          left = 0
          over = dt
          w.sound("horn")
          w.done({
            score,
            text:
              score > 900
                ? "The Zamboni driver turned the engine off to watch."
                : score > 450
                  ? "Somebody asked if you teach lessons."
                  : score > 150
                    ? "Upright, mostly, and quick with it."
                    : "The boards held up fine.",
            rows: [
              ["Gates", String(gates)],
              ["Jumps landed", String(tricks)],
            ],
          })
        }
      }
      down = max(0, down - dt)
      const v = hypot(vx, vz),
        on = !over && down <= 0,
        sx = on ? k.x : 0,
        sy = on ? k.y : 0,
        edge = k.second && on && !air
      let fx = sin(yaw),
        fz = cos(yaw)
      const back = vx * fx + vz * fz < -0.4
      if (!air) {
        // Turning takes speed to do and takes speed away.
        const turn =
          (edge ? 3.9 : 2.75) * clamp(0.35 + v / 4) * (crouch ? 0.6 : 1)
        yaw -= sx * turn * dt
        // Hands off, they drift toward the gate they are looking at.
        const drift = wrap(atan2(line[0].x - x, line[0].z - z) - yaw)
        if (on && abs(sx) < 0.12 && abs(drift) < 0.6 && v > 1)
          yaw += clamp(drift * 2, -0.7, 0.7) * dt
        lean = ease(lean, sx * min(1, v / 6) * (edge ? 0.62 : 0.36), 8, dt)
        fx = sin(yaw)
        fz = cos(yaw)
        const s = back ? -1 : 1
        let along = (vx * fx + vz * fz) * s,
          across = vx * fz - vz * fx
        const keep = exp(-dt * (edge ? 7.5 : 3.4)),
          // What the edge takes from the slide goes into the glide.
          gave = abs(across) * (1 - keep)
        across *= keep
        along += gave * (edge ? 0.55 : 0.4)
        if (on) {
          const push =
            sy > 0.15 && !crouch ? sy * 5.4 * max(0, 1 - along / 9.6) : 0
          along += push * dt
          if (sy < -0.3) {
            along -= min(along, 9 * dt)
            if (v > 2 && Math.random() < dt * 40)
              ice.add(
                x + fx * 0.4,
                Y + 0.05,
                z + fz * 0.4,
                any(-1, 1) + vx * 0.4,
                any(0.6, 2),
                any(-1, 1) + vz * 0.4,
                0xfff6ec,
                0.11,
                0.5,
              )
          }
        }
        along -= along * (down ? 1.6 : 0.075) * dt
        along = max(0, along)
        vx = fx * along * s + fz * across
        vz = fz * along * s - fx * across
        if (edge && v > 4 && abs(sx) > 0.4 && Math.random() < dt * 50)
          ice.add(
            x,
            Y + 0.05,
            z,
            any(-1, 1) + fz * sx * 2,
            any(0.5, 1.8),
            any(-1, 1) - fx * sx * 2,
            0xe8f6ff,
            0.1,
            0.45,
          )
        beat += (sy > 0.15 ? 5.5 : 0) * dt
        if (sy > 0.15 && floor(beat / PI) !== floor((beat - 5.5 * dt) / PI))
          w.sound("skid")
        // Down, then up.
        if (on && k.main) crouch = min(0.62, crouch + dt)
        else if (crouch) {
          air = true
          vy = mix(3.1, 5.7, crouch / 0.62)
          crouch = 0
          spun = 0
          y = 0.01
          w.sound("swish")
        }
        if (on && k.hits && !k.main) {
          // A tap is still a hop.
          air = true
          vy = 3.1
          spun = 0
          y = 0.01
        }
      } else {
        vy -= 9.8 * dt
        y += vy * dt
        if (on && k.hits2 && flips < 2 && over_ >= (flips - 0.35) * PI * 2)
          flips++
        over_ = min(flips * PI * 2, over_ + 8.6 * dt)
        if (on && sy > 0.5 && !flips) touch += dt
        // Arms in, and round they go.
        const rate = sx * 10.5
        yaw -= rate * dt
        spun += rate * dt
        lean = ease(lean, 0, 6, dt)
        if (y <= 0) land()
      }
      x += vx * dt
      z += vz * dt
      const past = boards(x, z, near)
      if (past > 0) {
        x += near[0] * past
        z += near[1] * past
        const into = -(vx * near[0] + vz * near[1])
        if (into > 0) {
          vx += near[0] * into * 1.35
          vz += near[1] * into * 1.35
          if (into > 7.6 && !air) fall("Into the boards")
          else if (into > 2) {
            w.sound("thud")
            combo = 1
            // Turned along the wall rather than left facing it.
            yaw = atan2(vx, vz) + (back ? PI : 0)
          }
        }
      }
      // The goals, with the nets behind them.
      for (const q of [-1, 1]) {
        const gx = RINK.x + q * 27.1
        if (abs(x - gx) < 1 && abs(z - RINK.z) < 1.5) {
          x = gx - q * 1
          vx = -q * abs(vx) * 0.4
          if (v > 5) fall("That’s the goal")
        }
      }
      // Everybody else on the ice.
      others.forEach((o, i) => {
        o.a += o.v * dt
        o.ouch = max(0, o.ouch - dt)
        o.x = RINK.x + cos(o.a) * W * o.r * 1.35
        o.z = RINK.z + sin(o.a) * D * o.r * 1.3
        const far = hypot(o.x - x, o.z - z)
        if (far < 0.95 && y < 1 && o.ouch <= 0 && !over) {
          o.ouch = 2
          const dx = (x - o.x) / max(0.1, far),
            dz = (z - o.z) / max(0.1, far)
          if (v > 7.8) fall("Sorry! Sorry")
          else {
            w.shout("Excuse me", true)
          }
          vx += dx * 2.4
          vz += dz * 2.4
        }
        stride(p, o.a * 40, o.ouch ? 0 : 0.8, time + i)
        p.x = o.x
        p.y = Y
        p.z = o.z
        p.yaw = atan2(-sin(o.a) * W, cos(o.a) * D)
        p.floor = Y
        if (o.ouch) {
          p.roll = sin(time * 14) * 0.16 * o.ouch
          p.swing[2] = p.swing[3] = 1.6
          p.side[2] = -0.9
          p.side[3] = 0.9
        }
        o.body.pose(p)
      })
      // The next gate, and the one after.
      const g = line[0]
      if (!over) {
        const dx = x - g.x,
          dz = z - g.z,
          ahead = dx * sin(g.a) + dz * cos(g.a),
          side = dx * cos(g.a) - dz * sin(g.a)
        if (abs(ahead) < max(0.5, v * dt) && abs(side) < g.half) {
          combo = since < 4 ? combo + 1 : 1
          since = 0
          gates++
          const got = 8 + min(12, combo) * 2
          score += got
          left = min(40, left + grace(gates + rough(36)))
          w.sound(combo % 5 ? "coin" : "found")
          if (combo > 1 && combo % 5 === 0) w.shout(`${combo} in a row`)
          for (const q of [-1, 1])
            for (let i = 0; i < 5; i++)
              ice.add(
                g.x + cos(g.a) * g.half * q,
                Y + 1.4,
                g.z - sin(g.a) * g.half * q,
                any(-2, 2),
                any(1, 4),
                any(-2, 2),
                0xffd04a,
                0.13,
                0.7,
              )
          line.shift()
          line.push(place(line[0]))
        } else if (
          abs(ahead) < 0.6 &&
          abs(side) < g.half + 5 &&
          was * ahead < 0
        ) {
          // Gone past it on the outside. On to the next one.
          w.shout("Missed it", true)
          w.sound("tick")
          combo = 1
          line.shift()
          line.push(place(line[0]))
          was = 0
        } else was = ahead
      }
      line
        .slice(0, 2)
        .forEach((q, i) =>
          [-1, 1].forEach((s, j) =>
            pair[i][j].at(
              q.x + cos(q.a) * q.half * s,
              Y,
              q.z - sin(q.a) * q.half * s,
              time,
              0,
              0,
              i ? 0.75 : 1 + sin(time * 5) * 0.05,
            ),
          ),
        )
      // -------------------------------------------------------------- drawing
      trail += v * dt
      if (trail > 0.35 && !air) {
        trail = 0
        const i = (cuts++ % 120) * 2
        cut[i] = x
        cut[i + 1] = z
      }
      const flat =
          down > 0 ? clamp(down / 0.35) * clamp((1.25 - down) / 0.12) : 0,
        go = sy > 0.15 && !air && !crouch
      stride(p, beat, go ? 0.9 : 0, time)
      p.x = x
      p.y = Y + y - crouch * 0.35
      p.z = z
      p.yaw = yaw
      p.floor = Y
      p.pitch = go ? 0.24 : crouch ? 0.35 : 0.1
      p.roll = -lean
      if (go) {
        // Pushing off to the side, not straight back.
        p.side[4] = -max(0, sin(beat)) * 0.5
        p.side[5] = max(0, -sin(beat)) * 0.5
      }
      if (crouch) {
        p.swing[2] = p.swing[3] = -0.9
        p.swing[4] = p.swing[5] = 0.7
      } else if (air) {
        const tight = clamp(abs(sx))
        p.swing[2] = p.swing[3] = mix(1.2, 1.5, tight)
        p.side[2] = mix(-1.2, 0.5, tight)
        p.side[3] = mix(1.2, -0.5, tight)
        p.swing[5] = 0.35
        p.pitch = -over_
        if (flips) {
          p.swing[4] = p.swing[5] = 1.6
          p.y += 0.5 * sin(min(PI, over_ / 2))
        } else if (touch > 0) {
          const o = clamp(touch * 6)
          p.swing[4] = -1.45 * o
          p.swing[5] = 1.45 * o
          p.side[2] = -1.4
          p.side[3] = 1.4
        }
      } else if (!go) {
        p.side[2] = -0.7
        p.side[3] = 0.7
      }
      if (flat) {
        p.pitch = (-PI / 2) * flat
        p.y += 0.3 * flat
        p.swing[4] = p.swing[5] = 0.5 * flat
      }
      if (over && !flat) p.swing[2] = 2.8
      me.pose(p)
      ice.draw(dt, Y, (put) => {
        for (let i = 0; i < min(120, cuts); i++)
          put(cut[i * 2], Y + 0.02, cut[i * 2 + 1], 0.07, 0x9ac4e0, 0.5)
        // Dots from here through the gate.
        if (over) return
        const gd = hypot(g.x - x, g.z - z)
        for (let i = 1; i < 9; i++) {
          const q = (i + ((time * 2) % 1)) / 9
          if (gd * q < 1.2) continue
          put(mix(x, g.x, q), Y + 0.05, mix(z, g.z, q), 0.13, 0xffb03a, 1)
        }
      })
      // Behind where they are going, not where they are facing.
      const tall = k.aspect < 1,
        way = v > 1.4 ? atan2(vx, vz) : yaw,
        r = tall ? 7.4 : 6.6
      let turnTo = wrap(way - heading)
      turnTo *= 1 - exp(-dt * 3.2)
      heading += turnTo
      let ex = x - sin(heading) * r,
        ez = z - cos(heading) * r
      // The hall is only so big.
      ex = clamp(ex, RINK.x - 40, RINK.x + 50)
      ez = clamp(ez, RINK.z - 20.6, RINK.z + 22.6)
      aim(
        f,
        ex,
        Y + (tall ? 4.6 : 3.8),
        ez,
        x + sin(heading) * 4.5,
        Y + 0.7 + y * 0.4,
        z + cos(heading) * 4.5,
        1 - exp(-dt * 10),
      )
      f.fov = ease(f.fov, 48 + min(9, v), 3, dt)
      f.score = score
      f.big = String(score)
      f.small = over
        ? "Time"
        : `${left.toFixed(left < 10 ? 1 : 0)} s · Gate ${gates + 1}${combo > 1 ? ` · ×${combo}` : ""}`
      f.bar = crouch ? crouch / 0.62 : -1
      f.lo = 0.75
      f.hi = 1
      f.main = over ? "" : air ? "Spin" : "Jump"
      f.second = over ? "" : air ? "Backflip" : "Edge"
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
