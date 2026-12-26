import { held } from "./kitroom"
import { edge } from "./ladder"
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
  ROPE = -47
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
// Two skis, or one board, cut from whatever they have picked. The pattern runs
// the length of both.
const planks = (): Bit[] =>
  held("planks").flatMap((b): Bit[] => {
    const col = Math.round((b[0] / 0.62 + 0.5) * 5 - 0.5)
    if (col !== 1 && col !== 3) return []
    const q = [...b] as Bit
    q[0] = col === 1 ? -0.17 : 0.17
    q[3] = 0.13
    q[4] = Math.abs(b[2]) > 0.85 ? 0.1 : 0.05
    return [q]
  })
const deck = (): Bit[] =>
  held("planks").map((b): Bit => {
    const q = [...b] as Bit
    q[0] *= 0.56
    q[3] *= 0.56
    q[2] *= 0.86
    q[5] *= 0.86
    return q
  })
// The tow: two rows of steel posts, a rope going up at hand height, and the
// same rope coming back down over everyone's heads.
const HOLD = 1.3,
  BACK = 3.5,
  SPAN = 176,
  BARS = 14
function tow(H: (x: number, z: number) => number): Bit[] {
  const list: Bit[] = [],
    base = H(TOP[0], ROPE),
    y = (q: number) => H(TOP[0] + q, ROPE) - base,
    RED = 0xc5203a,
    STEEL = 0x4a5470
  for (let q = 0; q < SPAN; q += 4) {
    const rise = Math.atan((y(q) - y(q + 4)) / 4)
    for (const [z, up, ink] of [
      [0, HOLD, 0xf2c14a],
      [1.1, BACK, 0x2a2440],
    ])
      list.push([
        q + 2,
        (y(q) + y(q + 4)) / 2 + up,
        z,
        0.09,
        0.09,
        4.06,
        ink,
        0.35,
        PI / 2,
        rise,
      ])
  }
  for (let q = 0; q <= SPAN; q += 22) {
    const h = y(q)
    list.push(
      [q, h - 0.8, 1.7, 0.34, 5, 0.34, RED, 0.15],
      [q, h - 0.1, 1.7, 0.7, 0.4, 0.7, 0x8d879a],
      [q, h + 3.9, 1.2, 0.26, 0.26, 1.5, RED, 0.15],
      [q, h + 3.42, 1.1, 0.9, 0.16, 0.2, STEEL, 0.1],
      [q, h + 1.02, 0.9, 0.2, 0.2, 1.6, RED, 0.15],
      [q, h + 1.1, 0, 0.7, 0.16, 0.24, STEEL, 0.1],
      [q, h + 4.2, 1.7, 0.4, 0.12, 0.4, 0xfff6ec, 0.4],
    )
  }
  // A hut with the motor in it at the bottom, and a big wheel at each end.
  const low = y(SPAN + 5)
  list.push(
    [SPAN + 6, low - 0.4, 1, 3.4, 3.2, 3.6, 0x8a5a3c],
    [SPAN + 6, low + 2.8, 1, 4.2, 0.3, 4.4, 0xfff6ec, 0.2],
    [SPAN + 4.25, low + 1.1, 1, 0.1, 1.1, 1.7, 0xffcf6a, 0.9],
  )
  for (const [q, z] of [
    [-1, 0.5],
    [SPAN + 1.6, 0.5],
  ])
    for (let i = 0; i < 4; i++)
      list.push([
        q,
        y(max(0, q)) + 1.6,
        z,
        0.24,
        1.9,
        0.5,
        i % 2 ? 0xffd04a : STEEL,
        0.25,
        0,
        (i * PI) / 4,
      ])
  return list
}
const grip: Bit[] = [
  [0, -0.06, 0, 0.16, 0.2, 0.3, 0x2a2440, 0.1],
  [0, -0.05, -0.42, 0.12, 0.12, 0.62, 0xf9772f, 0.5],
]
export function hill(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(54),
    H = (x: number, z: number) => e.height(x, z) + 0.14,
    me = kit.figure(w.body),
    ski = kit.make(planks()),
    snowboard = kit.make(deck()),
    powder = kit.keep(dust(e, 260, 300)),
    p = posed(0.9),
    riders = [17, 34, 51].map((s, i) => ({
      body: kit.figure(person(outfit(s))),
      off: i * 0.31 + 0.1,
    })),
    pull = kit.make(tow(H)),
    grips = Array.from({ length: BARS }, () => kit.make(grip)),
    fans = [5, 28, 66, 91].map((s) => kit.figure(person(outfit(s)))),
    flags = Array.from({ length: 8 }, () => [
      kit.make(flag(0xc5203a)),
      kit.make(flag(0x2f74c0)),
    ]),
    bits = [jump, jump, jump, rail, rail, box].map((b) => kit.make(b))
  e.empty([-1600, -1330, -118, -34])
  // Trees anywhere on the run stay home for the day.
  e.fell((x, _y, z) => x > -1590 && x < -1340 && z > -112 && z < -38)
  let phase: "ready" | "ride" | "stop" | "lift" | "over" = "ready",
    board = false,
    t = 0,
    left = 120 - edge(35),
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
    told = false,
    haul = 0
  const gates: { x: number; z: number; half: number; done: number }[] = [],
    park: Park[] = []
  const build = () => {
    gates.length = park.length = 0
    const wide = max(1.9, 4 - (run + edge(6)) * 0.3)
    for (let i = 0; i < 8; i++) {
      const gx = TOP[0] + 20 + i * 18,
        gz = MID + sin(i * 1.9 + run * 1.3) * min(16, 8 + (run + edge(6)) * 1.5)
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
        vz = ease(vz, 5, 2, dt)
        x += vx * dt
        z += vz * dt
        y = H(x, z)
        yaw = ease(yaw, 0, 3, dt)
        if (t > 1.3) {
          phase = "lift"
          t = 0
          combo = 0
        }
      } else if (phase === "lift") {
        // Hold on. It's faster than it looks.
        z = ease(z, ROPE - 0.9, 3, dt)
        const go = dt * min(17, 3 + t * 4)
        x -= go
        haul += go
        y = H(x, z)
        yaw = -PI / 2
        if (t > 0.8 && k.hits && left > 0) {
          // Let go half way. The gates above don't count, for or against.
          phase = "ride"
          air = spun = flip = crouch = 0
          vx = 3
          vz = -5
          z = MID + EDGE - 0.2
          yaw = PI / 2
          build()
          for (const q of gates) if (q.x < x + 6) q.done = 2
          w.sound("whistle")
        } else if (x < TOP[0] + 2) {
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
        const q = (((haul + r.off * SPAN) % SPAN) + SPAN) % SPAN,
          rx = FOOT - q,
          // Room for whoever is playing.
          near = phase === "lift" && abs(rx - x) < 7
        r.body.show(!near)
        stride(p, 0, 0, time + i)
        p.x = rx
        p.z = ROPE - 0.75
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
      if (phase !== "lift") haul += dt * 6
      pull.at(TOP[0], H(TOP[0], ROPE), ROPE, 0, 0, 0, 1)
      grips.forEach((g, i) => {
        const gap = SPAN / BARS,
          // Somebody's hands are on one of them.
          held = phase === "lift" ? (FOOT - x) % gap : haul % gap,
          gx = FOOT - i * gap - held
        g.show(gx > TOP[0])
        g.at(gx, H(gx, ROPE) + HOLD, ROPE, 0, 0, 0, 1)
      })
      powder.draw(dt, -1e9, (put) => {
        if (phase === "lift" && Math.random() < 0.5)
          powder.add(
            x + 0.8,
            y,
            z,
            2,
            any(0.3, 1),
            any(-0.6, 0.6),
            0xfff6ec,
            0.12,
            0.5,
          )
        // Which gate is next.
        const g = gates.find((q) => !q.done)
        if (g && phase === "ride")
          for (let i = 0; i < 12; i++) {
            const u = g.z + mix(-g.half, g.half, i / 11)
            put(g.x, H(g.x, u) + 0.15, u, 0.16, 0xffd04a, 1)
          }
      })
      const tall = k.aspect < 1,
        // Behind them on the way up, off to the side, with the rope, the posts
        // and the top of the hill all in the picture.
        lift = phase === "lift",
        back = lift ? (tall ? 8.4 : 6.2) : tall ? 8.6 : 7,
        dirX = lift ? -1 : phase === "ready" ? 1 : vx / max(1, v),
        dirZ = lift || phase === "ready" ? 0 : vz / max(1, v),
        ex = x - dirX * back,
        ez = z - dirZ * back * 0.7 + (lift ? -3.6 : 0)
      aim(
        f,
        ex,
        lift ? max(H(ex, ez) + 1.6, y + 1.7) : max(H(ex, ez) + 1.4, y + 3.1),
        ez,
        x + dirX * 7,
        lift ? H(x - 7, z) + 1.2 : y - 0.6,
        z + dirZ * 6 + (lift ? -0.4 : 0),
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
        phase === "over"
          ? ""
          : phase === "lift"
            ? "Let go"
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
