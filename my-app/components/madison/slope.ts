import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  clock,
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

// Bascom Hill, with snow on it. Down from Abe on skis or a board, through the
// gates and over whatever has been built, and back up on the end of a rope.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, floor, sign } = Math
export const TOP: P2 = [-1552, -73],
  FOOT = -1376
const MID = -73,
  EDGE = 21,
  G = 9.8,
  ROPE = -98
type Park = {
  x: number
  z: number
  kind: "jump" | "big" | "rail" | "box"
  used: boolean
}
const jump: Bit[] = [
  [0, -0.5, 0, 3.4, 0.3, 4.4, 0xfff6ec, 0.3, 0, -0.32],
  [0, -0.4, 1.7, 3.3, 1.6, 0.4, 0x2f74c0, 0.3],
  [0, 1.16, 1.86, 3.4, 0.12, 0.16, 0xffd04a, 0.9],
]
const rail: Bit[] = [
  [0, 0.62, 0, 0.16, 0.14, 9, 0xffd04a, 0.6],
  ...[-3.8, 0, 3.8].map((z): Bit => [0, -0.4, z, 0.14, 1.1, 0.14, 0x6a6480]),
]
const box: Bit[] = [
  [0, -0.3, 0, 1, 0.86, 7, 0xc5203a, 0.2],
  [0, 0.56, 0, 1.06, 0.08, 7.1, 0xfff6ec, 0.5],
]
const flag = (ink: number): Bit[] => [
  [0, -0.4, 0, 0.12, 2.5, 0.12, 0xfff6ec, 0.4],
  [0, 1.3, 0, 0.08, 0.8, 0.9, ink, 0.8],
]
const planks: Bit[] = [-0.17, 0.17].flatMap((x): Bit[] => [
  [x, 0, 0, 0.13, 0.05, 1.9, 0x24b0c8, 0.3],
  [x, 0.03, 1, 0.12, 0.05, 0.3, 0xffd04a, 0.4],
])
const deck: Bit[] = [
  [0, 0, 0, 0.34, 0.06, 1.5, 0xf9772f, 0.3],
  [0, 0.03, 0.84, 0.3, 0.06, 0.28, 0xffd04a, 0.4],
  [0, 0.03, -0.84, 0.3, 0.06, 0.28, 0xffd04a, 0.4],
]
export function hill(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(54),
    H = (x: number, z: number) => e.height(x, z) + 0.14,
    me = kit.figure(w.body),
    ski = kit.make(planks),
    snowboard = kit.make(deck),
    powder = kit.keep(dust(e, 260, 300)),
    p = posed(0.9),
    riders = [17, 34, 51].map((s, i) => ({
      body: kit.figure(person(outfit(s))),
      off: i * 0.31 + 0.1,
    })),
    fans = [5, 28, 66, 91].map((s) => kit.figure(person(outfit(s)))),
    flags = Array.from({ length: 8 }, () => [
      kit.make(flag(0xc5203a)),
      kit.make(flag(0x2f74c0)),
    ]),
    bits = [jump, jump, jump, rail, rail, box].map((b) => kit.make(b))
  e.empty([-1600, -1330, -118, -30])
  // Trees anywhere on the run stay home for the day.
  e.fell((x, _y, z) => x > -1590 && x < -1340 && z > -112 && z < -34)
  let phase: "ready" | "ride" | "stop" | "lift" | "over" = "ready",
    board = false,
    t = 0,
    left = 120,
    run = 0,
    x = TOP[0],
    z = TOP[1],
    y = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    yaw = PI / 2,
    air = 0,
    spun = 0,
    flip = 0,
    grab = 0,
    crouch = 0,
    // Tucking into a jump isn't asking for a front flip.
    loose = false,
    grind: Park | null = null,
    slid = 0,
    crash = 0,
    lean = 0,
    score = 0,
    combo = 0,
    tricks = 0,
    best = 0,
    top = 0,
    told = false
  const gates: { x: number; z: number; half: number; done: number }[] = [],
    park: Park[] = []
  const build = () => {
    gates.length = park.length = 0
    const wide = max(2.2, 4 - run * 0.3)
    for (let i = 0; i < 8; i++) {
      const gx = TOP[0] + 20 + i * 18,
        gz = MID + sin(i * 1.9 + run * 1.3) * min(15, 8 + run * 1.5)
      gates.push({ x: gx, z: gz, half: wide, done: 0 })
      flags[i].forEach((q, j) => {
        const u = gz + (j ? wide : -wide)
        q.at(gx, H(gx, u), u, PI / 2)
      })
    }
    const kinds = ["jump", "big", "jump", "rail", "rail", "box"] as const
    kinds.forEach((kind, i) => {
      const at = [34, 78, 122, 56, 104, 142][i],
        s = (i + run) % 2 ? 1 : -1,
        q: Park = { x: TOP[0] + at, z: MID + s * any(4, 13), kind, used: false }
      park.push(q)
      const slope = Math.atan((H(q.x - 4, q.z) - H(q.x + 4, q.z)) / 8)
      bits[i].at(
        q.x,
        H(q.x, q.z),
        q.z,
        PI / 2,
        slope,
        0,
        kind === "big" ? 1.35 : 1,
      )
    })
  }
  const start = () => {
    phase = "ready"
    t = 0
    x = TOP[0]
    z = TOP[1]
    y = H(x, z)
    vx = vy = vz = 0
    yaw = PI / 2
    air = spun = flip = grab = crouch = crash = 0
    grind = null
    build()
  }
  start()
  const pay = (name: string, points: number) => {
    combo++
    tricks++
    const got = floor(points * (1 + min(8, combo - 1) * 0.15))
    score += got
    best = max(best, got)
    w.shout(`${name} +${got}`)
    w.sound(points > 60 ? "roar" : "coin")
    if (points > 60) cheer(powder, x, y + 2, z, 24)
  }
  const wipe = (text: string) => {
    if (crash) return
    crash = 0.01
    combo = 0
    grind = null
    air = 0
    vy = 0
    w.shout(text, true)
    w.sound("thud")
    for (let i = 0; i < 30; i++)
      powder.add(
        x,
        y + 0.3,
        z,
        any(-4, 4) + vx * 0.3,
        any(1, 5),
        any(-4, 4),
        0xfff6ec,
        0.16,
        0.9,
      )
  }
  const land = () => {
    const halves = Math.round(spun / PI),
      off = abs(spun - halves * PI),
      over = Math.round(flip / (PI * 2)),
      tilt = abs(flip - over * PI * 2),
      long = air
    air = 0
    vy = 0
    y = H(x, z)
    if (off > 1 || tilt > 1.1)
      return wipe(tilt > 1.1 ? "Over the handlebars" : "Caught an edge")
    const deg = abs(halves) * 180,
      name = [
        over
          ? (abs(over) > 1 ? "Double " : "") +
            (over > 0 ? "front flip" : "backflip")
          : "",
        deg ? String(deg) : "",
        grab > 0.25 ? (board ? "method" : "safety grab") : "",
      ]
        .filter(Boolean)
        .join(" ")
    if (name)
      pay(
        name[0].toUpperCase() + name.slice(1),
        abs(over) * 45 + deg * 0.1 + (grab > 0.25 ? 14 : 0) + long * 8,
      )
    else if (long > 0.8) pay("Air", long * 14)
    yaw = atan2(vx, vz) + (halves % 2 ? 0 : 0)
    spun = flip = grab = 0
    w.sound("skid")
    for (let i = 0; i < 12; i++)
      powder.add(
        x,
        y,
        z,
        any(-2, 2) + vx * 0.3,
        any(1, 3),
        any(-2, 2),
        0xfff6ec,
        0.13,
        0.6,
      )
  }
  function ride(dt: number) {
    const v = hypot(vx, vz),
      sx = crash ? 0 : k.x,
      ground = H(x, z)
    if (!air) loose = false
    if (grind) {
      const g = grind,
        long = g.kind === "box" ? 3.6 : 4.6
      slid += dt
      z = ease(z, g.z, 9, dt)
      vz *= exp(-dt * 8)
      y = H(x, g.z) + 0.72
      spun += -sx * dt * 5
      score += dt * 22
      if (Math.random() < dt * 30)
        powder.add(
          x,
          y,
          z,
          any(-1, 1),
          any(0, 2),
          any(-1, 1),
          0xffd04a,
          0.07,
          0.3,
        )
      if (x > g.x + long || k.lets) {
        const s = slid
        grind = null
        air = 0.01
        vy = k.lets ? 4.2 : 1.6
        pay(g.kind === "box" ? "Boxed" : "Railed", 12 + s * 26)
        combo--
      }
    } else if (air) {
      air += dt
      vy -= G * dt
      y += vy * dt
      if (!crash) {
        spun -= sx * dt * (k.main ? 4.4 : 6.4)
        if (abs(k.y) < 0.25) loose = true
        if (k.y < -0.3 || (k.y > 0.3 && loose)) flip += k.y * dt * 6.2
        if (k.second) grab += dt
      }
      // Down onto a rail, if there's one there.
      if (vy < 0 && !crash)
        for (const q of park)
          if (
            (q.kind === "rail" || q.kind === "box") &&
            !q.used &&
            abs(z - q.z) < 1.1 &&
            abs(x - q.x) < 4.4 &&
            y < ground + 1.15 &&
            y > ground + 0.3
          ) {
            q.used = true
            grind = q
            slid = 0
            air = 0
            w.sound("skid")
            return
          }
      if (y <= ground) land()
    } else {
      const d = 1,
        gx = (H(x + d, z) - H(x - d, z)) / 2,
        gz = (H(x, z + d) - H(x, z - d)) / 2,
        tuck = !crash && k.y > 0.3,
        dig = !crash && k.y < -0.3
      vx -= G * gx * dt * 1.9
      vz -= G * gz * dt * 1.9
      const rub = 0.3 + (dig ? 6 : 0) + abs(sx) * 0.7 + (crash ? 5 : 0),
        slow = max(
          0,
          1 - ((rub + (tuck ? 0.0028 : 0.0072) * v * v) * dt) / max(0.2, v),
        )
      vx *= slow
      vz *= slow
      const bend =
          -sx * dt * mix(2.3, 1.15, clamp(v / 24)) * (board ? 0.86 : 1),
        c = cos(bend),
        s = sin(bend),
        ax = vx * c + vz * s
      vz = vz * c - vx * s
      vx = max(ax, crash ? 0 : 1.4)
      yaw += clamp(wrap(atan2(vx, vz) - yaw), -7 * dt, 7 * dt)
      const was = y
      y = H(x + vx * dt, z + vz * dt)
      vy = (y - was) / max(dt, 1e-4)
      if (!crash) {
        if (k.main) crouch = min(0.6, crouch + dt)
        else if (crouch) {
          vy = 2.6 + crouch * 4.4
          crouch = 0
          air = 0.01
          y += 0.05
          w.sound("swish")
        }
        for (const q of park) {
          if ((q.kind !== "jump" && q.kind !== "big") || q.used) continue
          if (
            abs(z - q.z) < 1.9 &&
            x > q.x - 0.4 &&
            x < q.x + max(1.4, v * dt * 2)
          ) {
            q.used = true
            air = 0.01
            vy = (q.kind === "big" ? 5.4 : 3.6) + v * 0.17 + crouch * 3
            crouch = 0
            y += 1.1
            w.sound("swish")
          }
        }
        if (v > 5 && Math.random() < dt * (v + abs(sx) * 40))
          powder.add(
            x - vx * 0.04,
            y,
            z - vz * 0.04,
            vx * 0.2 + any(-1, 1),
            any(0.4, 1.5 + abs(sx) * 2),
            any(-1, 1) - sign(sx) * abs(sx) * 3,
            0xfff6ec,
            any(0.1, 0.2),
            0.6,
          )
      }
    }
    x += vx * dt
    z += vz * dt
    top = max(top, v)
    // Rope off the edges, rather than trees.
    if (abs(z - MID) > EDGE) {
      z = MID + sign(z - MID) * EDGE
      vz *= -0.4
    }
    for (const q of gates)
      if (!q.done && x > q.x) {
        if (abs(z - q.z) < q.half) {
          q.done = 1
          combo++
          const got = 6 + min(12, combo)
          score += got
          left += 1
          w.sound(combo % 5 ? "coin" : "found")
        } else {
          q.done = 2
          w.sound("tick")
        }
      }
  }
  return {
    frame(dt, time) {
      t += dt
      if (phase !== "over")
        left = max(0, left - (phase === "lift" ? dt * 0.35 : dt))
      if (phase === "ready") {
        if (k.hits2) {
          board = !board
          w.sound("grab")
          w.shout(board ? "Snowboard" : "Skis")
        }
        if (k.hits || k.y > 0.5) {
          phase = "ride"
          vx = 4
          w.sound("whistle")
          crouch = 0
        }
      } else if (phase === "ride") {
        for (let i = 0; i < 2; i++) ride(dt / 2)
        if (crash) {
          crash += dt
          if (crash > 1.4) {
            crash = 0
            vx = 3
            vz = 0
            spun = flip = 0
          }
        }
        if (x > FOOT && !air) {
          phase = "stop"
          t = 0
          const all = gates.every((q) => q.done === 1)
          run++
          if (all) {
            score += 50
            w.shout("Every gate +50")
            w.sound("roar")
          }
        }
      } else if (phase === "stop") {
        vx *= exp(-dt * 2.6)
        vz = ease(vz, -5, 2, dt)
        x += vx * dt
        z += vz * dt
        y = H(x, z)
        yaw = ease(yaw, PI, 3, dt)
        if (t > 1.3) {
          phase = "lift"
          t = 0
          combo = 0
        }
      } else if (phase === "lift") {
        // Hold on. It's faster than it looks.
        z = ease(z, ROPE + 0.9, 3, dt)
        x -= dt * min(19, 5 + t * 5)
        y = H(x, z)
        yaw = -PI / 2
        if (x < TOP[0] + 2) {
          if (left > 0) start()
          else phase = "over"
        }
        if (left <= 0) phase = "over"
      }
      if (left <= 0 && phase !== "over" && !air && !grind) phase = "over"
      if (phase === "over" && !told) {
        told = true
        w.sound("horn")
        w.done({
          score: floor(score),
          text:
            score > 1400
              ? "Abe has asked for a lesson."
              : score > 700
                ? "Somebody’s filming from the Law School steps."
                : score > 250
                  ? "You’re getting the hang of the rope, too."
                  : "The hill has been doing this since 1848.",
          rows: [
            ["Runs", String(run)],
            ["Tricks", String(tricks)],
            ["Best trick", String(best)],
            ["Fastest", Math.round(top * 2.237) + " mph"],
          ],
        })
      }
      // ------------------------------------------------------------- drawing
      const v = hypot(vx, vz)
      lean = ease(
        lean,
        phase === "ride" && !air && !crash ? k.x * 0.5 : 0,
        7,
        dt,
      )
      const slope =
          air || grind
            ? 0
            : Math.atan(
                (H(x + sin(yaw), z + cos(yaw)) -
                  H(x - sin(yaw), z - cos(yaw))) /
                  2,
              ),
        face = yaw + spun + (crash ? crash * 7 : 0),
        nose = -slope - flip,
        up = flip ? 0.85 : 0,
        by = y + (up ? up - cos(flip) * up : 0),
        gear = board ? snowboard : ski
      ski.show(!board)
      snowboard.show(board)
      gear.at(x, by + 0.04, z, face, nose, lean * 0.8, 1)
      stride(p, 0, 0, time)
      p.x = x
      p.y = by + 0.1
      p.z = z
      p.yaw = face - (board ? PI / 2 : 0)
      p.pitch = board ? 0 : flip + (air ? 0.1 : 0.16 + crouch * 0.4)
      p.roll = board ? -flip + lean * 0.5 : lean * 0.9
      p.floor = y - 2
      const low = clamp(crouch * 1.4 + (air ? 0.4 : k.y > 0.3 ? 0.7 : 0.2))
      p.swing[4] = low * 0.9
      p.swing[5] = board ? -low * 0.6 : low * 0.9
      p.swing[2] =
        k.second && air ? 1.3 : phase === "lift" ? 1.5 : 0.5 + low * 0.5
      p.swing[3] = phase === "lift" ? 1.5 : 0.5 + low * 0.3
      p.side[2] = air ? -0.8 : -0.35
      p.side[3] = air ? 0.8 : 0.35
      if (phase === "over") p.swing[2] = p.swing[3] = 2.8
      me.pose(p)
      // The rope, going round, with a few people on it.
      riders.forEach((r, i) => {
        const q = (time * 0.045 + r.off) % 1,
          rx = mix(FOOT, TOP[0], q)
        stride(p, 0, 0, time + i)
        p.x = rx
        p.z = ROPE + 0.7
        p.y = H(rx, p.z)
        p.yaw = -PI / 2
        p.floor = p.y
        p.swing[2] = p.swing[3] = 1.5
        r.body.pose(p)
      })
      fans.forEach((q, i) => {
        stride(p, 0, 0, time + i)
        p.x = FOOT + 9
        p.z = MID - 9 + i * 6
        p.y = H(p.x, p.z)
        p.yaw = -PI / 2
        p.floor = p.y
        if (combo > 3 || phase === "stop")
          p.swing[2] = p.swing[3] = 2.8 + sin(time * 8 + i) * 0.2
        q.pose(p)
      })
      powder.draw(dt, -1e9, (put) => {
        for (let i = 0; i <= 90; i++) {
          const q = i / 90,
            rx = mix(TOP[0], FOOT, q)
          put(
            rx,
            H(rx, ROPE) + 1.25 + sin(q * 50 + time * 3) * 0.05,
            ROPE,
            0.12,
            (i + floor(time * 8)) % 6 ? 0x3a3450 : 0xffd04a,
            0.6,
          )
        }
        for (let i = 0; i < 9; i++) {
          const rx = mix(TOP[0], FOOT, i / 8)
          for (let j = 0; j < 5; j++)
            put(
              rx,
              H(rx, ROPE - 0.4) + j * 0.36,
              ROPE - 0.4,
              0.2,
              0x6a4434,
              0.1,
            )
        }
        // Which gate is next.
        const g = gates.find((q) => !q.done)
        if (g && phase === "ride")
          for (let i = 0; i < 12; i++) {
            const u = g.z + mix(-g.half, g.half, i / 11)
            put(g.x, H(g.x, u) + 0.15, u, 0.16, 0xffd04a, 1)
          }
      })
      const tall = k.aspect < 1,
        back = phase === "lift" ? -7 : tall ? 8.6 : 7,
        dirX = phase === "ready" || phase === "lift" ? 1 : vx / max(1, v),
        dirZ = phase === "ready" || phase === "lift" ? 0 : vz / max(1, v),
        ex = x - dirX * back,
        ez = z - dirZ * back * 0.7 + (phase === "lift" ? 5 : 0)
      aim(
        f,
        ex,
        max(H(ex, ez) + 1.4, y + 3.1),
        ez,
        x + dirX * 7,
        y + (phase === "lift" ? 1.4 : -0.6),
        z + dirZ * 6,
        1 - exp(-dt * 5.5),
      )
      f.fov = 52 + min(10, v * 0.35)
      f.roll = -lean * 0.16
      f.big = String(floor(score))
      f.small = `${clock(left)} · Run ${run + 1}${combo > 1 ? ` · ${combo} in a row` : ""}`
      f.bar = crouch ? crouch / 0.6 : -1
      f.lo = 0.6
      f.hi = 1
      f.main =
        phase === "over" || phase === "lift"
          ? ""
          : phase === "ready"
            ? "Go"
            : "Jump"
      f.second =
        phase === "ready"
          ? board
            ? "Use skis"
            : "Use a board"
          : phase === "ride"
            ? "Grab"
            : ""
      return f
    },
    drop() {
      e.fell()
      e.empty(null)
      kit.drop()
    },
  }
}
