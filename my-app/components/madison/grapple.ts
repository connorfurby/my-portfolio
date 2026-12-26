import { stance } from "./figures"
import { edge, saw } from "./ladder"
import { stateLine } from "./mall"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  posed,
  wrap,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"
import { knowTops, tallAt } from "./tops"

// Rooftop trials with a hook on a rope. Down State Street and back up on one breath,
// feet on the brick as little as possible.
const { sin, cos, hypot, atan2, max, min, abs, floor, PI, ceil } = Math
export function hooking(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(66),
    bits = kit.keep(dust(e, 200, 300)),
    self = kit.figure(w.body),
    p = posed(0.78),
    top = (x: number, z: number) => max(0, e.height(x, z)) + tallAt(x, z),
    // The solid ground or roof under somebody at a height.
    deck = (x: number, z: number, y: number) => {
      const h = top(x, z)
      return y > h - 1.1 ? h : (w.ground.low(x, z) ?? h)
    },
    marks: { x: number; y: number; z: number; got: boolean }[] = [],
    long = 110 - edge(22)
  let x = -300,
    z = stateLine(-300) - 24,
    y = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    yaw = -PI / 2,
    cam = -PI / 2,
    tilt = 0.12,
    up = false,
    rope: { x: number; y: number; z: number; l: number; t: number } | null =
      null,
    shot = 0,
    t = 0,
    at = 0,
    score = 0,
    over = 0,
    beat = 0,
    falls = 0,
    swings = 0,
    best = 0,
    since = 0,
    streak = 0,
    ready = false,
    roost = [0, 0, 0],
    still = 9
  const lay = () => {
    ready = true
    let side = -1,
      px = -340
    for (let i = 0; i < 22; i++) {
      // Roofs down one side of the street, then across it, then on.
      if (i % 3 === 2) side = -side
      px -= any(24, 32)
      const base = stateLine(px)
      let bx = px,
        bz = base + side * 20,
        h = 0
      for (let q = 0; q < 26; q++) {
        const u = px + any(-8, 8),
          v = base + side * any(14, 30),
          g = top(u, v)
        if (
          tallAt(u, v) > 5 &&
          tallAt(u, v) < 22 &&
          g > h - 0.1 &&
          abs(top(u + 1, v) - g) < 1 &&
          abs(top(u, v + 1) - g) < 1
        ) {
          bx = u
          bz = v
          h = g
          if (tallAt(u, v) > 8) break
        }
      }
      marks.push({ x: bx, y: top(bx, bz), z: bz, got: false })
    }
    // Starts on the first roof that will have them.
    for (let q = 0; q < 200; q++) {
      const u = -300 + any(-16, 16),
        v = stateLine(-300) - any(14, 32)
      if (
        tallAt(u, v) > 5 &&
        tallAt(u, v) < 20 &&
        abs(top(u + 1, v) - top(u, v)) < 0.8
      ) {
        x = u
        z = v
        break
      }
    }
    y = top(x, z)
    roost = [x, y, z]
  }
  knowTops().then(lay).catch(lay)
  // The best thing to throw at: an edge up ahead, near where they're looking.
  const target = () => {
    let b: { x: number; y: number; z: number; v: number } | null = null
    for (let i = -5; i <= 5; i++) {
      const a = cam + i * 0.085
      let was = top(x, z)
      for (let d = 7; d < 44; d += 1.6) {
        const u = x + sin(a) * d,
          v = z + cos(a) * d,
          h = top(u, v)
        // A wall going up is an edge to catch.
        if (h > was + 2.6 && h > y + 1.5 && h < y + 34) {
          const worth =
            1 - abs(i) * 0.11 - abs(d - 21) / 34 + clamp((h - y) / 26) * 0.5
          if (!b || worth > b.v) b = { x: u, y: h, z: v, v: worth }
        }
        was = h
      }
    }
    // Nothing tall enough: there's always a lamp, a wire or a flagpole up there.
    if (!b && up)
      b = {
        x: x + sin(cam) * 17,
        y: max(y + 9, top(x + sin(cam) * 17, z + cos(cam) * 17) + 7),
        z: z + cos(cam) * 17,
        v: 0,
      }
    return b
  }
  w.shout("Don’t look down")
  return {
    frame(dt, time) {
      if (!ready) {
        aim(f, x + 12, 40, z, x, 14, z)
        return f
      }
      if (!over) t += dt
      since += dt
      still = abs(k.dx) + abs(k.dy) > 0.0005 ? 0 : still + dt
      cam = wrap(cam - k.dx * 2.4 - (still > 0.6 ? k.x * dt * 1.5 : 0))
      tilt = clamp(tilt - k.dy * 1.4, -0.7, 0.8)
      const free = !over,
        lean = free ? min(1, hypot(k.x, k.y)) : 0,
        dir = cam + atan2(-k.x, k.y),
        // ------------------------------------------------------------ the rope
        aim_ = target()
      if (free && k.hits && !rope) {
        if (!up && !aim_) {
          vy = 8.6
          up = true
          w.sound("dash")
        } else if (aim_) {
          const l = hypot(aim_.x - x, aim_.y - y - 1.4, aim_.z - z)
          rope = { x: aim_.x, y: aim_.y, z: aim_.z, l: max(5, l * 0.86), t: 0 }
          shot = 0.14
          if (!up) {
            up = true
            vy = 6.4
          }
          swings++
          w.sound("flinger")
        }
      }
      if (rope && (k.lets || !k.main) && rope.t > 0.12) {
        // A good let-go is on the way up.
        if (vy > 2) {
          vx *= 1.12
          vz *= 1.12
          vy = vy * 1.1 + 1.6
        }
        rope = null
      }
      shot = max(0, shot - dt)
      if (free && k.hits2 && !rope) {
        if (!up) {
          vy = 8.6
          up = true
          w.sound("dash")
        }
      }
      // --------------------------------------------------------------- moving
      const run = 9
      if (up) {
        vy -= 17 * dt
        vx += sin(dir) * lean * 13 * dt
        vz += cos(dir) * lean * 13 * dt
        if (rope) {
          rope.t += dt
          // Reeling in a little all the time is what keeps it going.
          rope.l = max(4.5, rope.l - dt * (3 + k.y * 3))
          const dx = x - rope.x,
            dy = y + 1.4 - rope.y,
            dz = z - rope.z,
            d = hypot(dx, dy, dz)
          if (d > rope.l) {
            const nx = dx / d,
              ny = dy / d,
              nz = dz / d,
              out = vx * nx + vy * ny + vz * nz
            if (out > 0) {
              vx -= nx * out
              vy -= ny * out
              vz -= nz * out
            }
            const pull = min(d - rope.l, 14 * dt)
            x -= nx * pull
            y -= ny * pull
            z -= nz * pull
          }
          vx += sin(cam) * 9 * dt
          vz += cos(cam) * 9 * dt
        }
        const s = hypot(vx, vz)
        if (s > 27) {
          vx *= 27 / s
          vz *= 27 / s
        }
      } else {
        const g = 1 - Math.exp(-dt * 10)
        vx += (sin(dir) * lean * run - vx) * g
        vz += (cos(dir) * lean * run - vz) * g
      }
      const s = hypot(vx, vz)
      if (s > 0.4)
        yaw =
          up && !rope ? atan2(vx, vz) : lean > 0.1 || rope ? atan2(vx, vz) : yaw
      const nx = x + vx * dt,
        nz = z + vz * dt,
        wall = (u: number, v: number) => top(u, v) > y + 1.1
      if (!wall(nx + (vx / (s || 1)) * 0.4, nz + (vz / (s || 1)) * 0.4)) {
        x = nx
        z = nz
      } else if (top(nx, nz) < y + 2.9 && vy > -4) {
        // Close enough to the edge to haul themselves over it.
        y = ease(y, top(nx, nz) + 0.1, 14, dt)
        vy = max(vy, 5)
        x = nx
        z = nz
        up = true
        if (rope && rope.t > 0.3) rope = null
      } else {
        const a = wall(nx, z),
          b = wall(x, nz)
        if (a) vx *= -0.2
        else x = nx
        if (b) vz *= -0.2
        else z = nz
        // Up the wall for a step or two.
        if (up && k.y > 0.3 && vy > -7) vy = max(vy, 2.4)
      }
      y += vy * dt
      const d = deck(x, z, y),
        roof = tallAt(x, z) > 3 && d >= top(x, z) - 0.2
      if (y <= d) {
        if (up && vy < -14) {
          bits.add(x, d, z, 0, 2, 0, 0xd8c8b8, 0.2, 0.4)
          w.sound("thud")
        }
        y = d
        vy = 0
        up = false
        if (rope && rope.t > 0.2) rope = null
        if (roof) roost = [x, y, z]
        else if (free) {
          // The street. That's not a roof.
          falls++
          streak = 0
          saw(false, 2)
          score = max(0, score - 30)
          w.sound("ouch")
          w.shout("That’s the sidewalk. Back up", true)
          ;[x, y, z] = roost
          vx = vz = 0
        }
      } else if (y > d + 0.3) up = true
      if (y < -6) [x, y, z] = roost
      beat += s * dt * 1.7
      // ---------------------------------------------------------------- marks
      const m = marks[at]
      if (m && free && hypot(m.x - x, m.z - z) < 3.4 && abs(y - m.y) < 5) {
        m.got = true
        at++
        streak++
        best = max(best, streak)
        const got = 60 + floor(clamp(1 - since / 7) * 80) + min(60, streak * 6)
        since = 0
        score += got
        saw(true, 2)
        w.sound("bulbs")
        w.shout(`+${got}`)
        cheer(bits, x, y + 1, z, 14)
      }
      if (!over && (t >= long || at >= marks.length)) {
        over = 0.01
        const spare = at >= marks.length ? floor((long - t) * 15) : 0
        score += spare
        w.sound("bells")
        w.done({
          score,
          text:
            at >= marks.length
              ? "The whole street without a crosswalk."
              : at > 12
                ? "The landlords would like everybody to know that the roof is not a common area."
                : "The view’s nice, though.",
          rows: [
            ["Lights", `${at} of ${marks.length}`],
            ["Throws", String(swings)],
            ["Longest run", String(best)],
            ["Sidewalks", String(falls)],
          ],
        })
      }
      // --------------------------------------------------------------- drawing
      p.x = x
      p.y = y
      p.z = z
      p.yaw = yaw
      p.floor = d
      p.pitch = rope
        ? clamp(-vy * 0.03, -0.5, 0.5)
        : up
          ? 0.1
          : min(0.2, s * 0.02)
      Object.assign(
        p,
        stance({ beat, pace: up ? 0 : s / 5.5, air: up ? 1 : 0 }, time),
      )
      if (rope) {
        p.swing[2] = 2.9
        p.swing[3] = 2.7
        p.swing[4] = 0.5 + sin(time * 3) * 0.2
        p.swing[5] = 0.2
      }
      p.flex ??= -1
      self.pose(p)
      bits.draw(dt, -1e9, (put) => {
        if (rope) {
          const l = 1 - shot / 0.14
          for (let i = 0; i < 26; i++) {
            const u = (i / 25) * l
            put(
              x + (rope.x - x) * u,
              y + 1.9 + (rope.y - y - 1.9) * u,
              z + (rope.z - z) * u,
              0.09,
              0xf4ecdc,
              0.5,
            )
          }
          put(rope.x, rope.y, rope.z, 0.34, 0xffd04a, 1)
        } else if (aim_ && free)
          for (let i = 0; i < 8; i++)
            put(
              aim_.x + sin(i * 0.785 + time * 2) * 0.7,
              aim_.y + 0.2,
              aim_.z + cos(i * 0.785 + time * 2) * 0.7,
              0.17,
              0x7addd6,
              1,
            )
        marks.slice(at, at + 3).forEach((q, j) => {
          for (let i = 0; i < (j ? 4 : 12); i++) {
            const u = (i / 12 + time * 0.3) % 1
            put(
              q.x + sin(i * 2.4) * 0.4,
              q.y + u * (j ? 4 : 13),
              q.z + cos(i * 2.4) * 0.4,
              j ? 0.24 : 0.42 * (1 - u) + 0.1,
              j ? 0x6a7ac0 : 0xffd04a,
              1,
            )
          }
        })
        if (m && hypot(m.x - x, m.z - z) > 9) {
          const a = atan2(m.x - x, m.z - z)
          for (let i = -2; i <= 2; i++)
            put(
              x + sin(a) * (2 - abs(i) * 0.25) - cos(a) * i * 0.2,
              y + 2.7,
              z + cos(a) * (2 - abs(i) * 0.25) + sin(a) * i * 0.2,
              0.13,
              0xffd04a,
              1,
            )
        }
      })
      const far = 7 + s * 0.1,
        ex = x - sin(cam) * far,
        ez = z - cos(cam) * far
      aim(
        f,
        ex,
        max(y + 3 + tilt * 6, top(ex, ez) + 0.8),
        ez,
        x + sin(cam) * 3,
        y + 1.9,
        z + cos(cam) * 3,
        dt ? 1 - Math.exp(-dt * 10) : 1,
      )
      f.fov = ease(f.fov, 64 + s * 0.5, 3, dt)
      probe.me = { x, z, y } as typeof probe.me
      probe.to = m ?? null
      probe.yaw = cam
      probe.n = rope
        ? vy > 3 || rope.t > 1.7
          ? 2
          : 1
        : up
          ? y < (m?.y ?? 0) + 6
            ? 3
            : 0
          : 4
      f.big = String(score)
      f.small = over
        ? ""
        : `${ceil(max(0, long - t))}s, light ${min(at + 1, marks.length)} of ${marks.length}`
      f.main = over ? "" : rope ? "Let go" : aim_ ? "Hook" : "Jump"
      f.second = over || up ? "" : "Jump"
      return f
    },
    drop() {
      kit.drop()
    },
  }
}
