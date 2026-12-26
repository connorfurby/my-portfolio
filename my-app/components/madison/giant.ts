import type { Bit } from "./engine"
import { bucky, outfit, person } from "./figures"
import { edge, saw } from "./ladder"
import {
  any,
  bag,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  posed,
  stride,
  aim,
  wrap,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"
import { knowTops, tallAt } from "./tops"

// Bucky, a hundred feet tall. Nobody knows why. It’s homecoming, there’s a problem
// with the parade balloons, and he’s the only one who can reach.
const { sin, cos, hypot, atan2, max, min, abs, floor, PI, ceil } = Math
const SIZE = 11.5
type Job = {
  kind: "stuck" | "fire" | "balloon"
  x: number
  y: number
  z: number
  t: number
  seed: number
  vx: number
  vz: number
  done: number
  held: boolean
}
const balloon: Bit[] = [
  [0, 0, 0, 5, 5, 8, 0xc89a5a, 0.3],
  [0, 1, 0, 6, 3.4, 7, 0xc89a5a, 0.3],
  [0, 4, 4, 3.4, 3.4, 3.4, 0xb8864a, 0.3],
  [0, 4.4, 5.8, 1.4, 1.2, 0.6, 0x1a1433],
  [-0.9, 6, 5.5, 0.6, 0.9, 0.4, 0xffffff, 0.8],
  [0.9, 6, 5.5, 0.6, 0.9, 0.4, 0xffffff, 0.8],
  [0, 1.4, -5, 1, 1, 3, 0x8a6236, 0.3],
  [0, 4.6, 0, 5.2, 0.7, 3, 0x2aa198, 0.5],
]
export function stomping(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(58),
    bits = kit.keep(dust(e, 260, 420)),
    self = kit.figure(bucky),
    p = posed(SIZE),
    roof = (x: number, z: number) => max(0, e.height(x, z)) + tallAt(x, z),
    long = 130,
    mid = [-1190, -40] as const,
    SAFE = [-1206, -52] as const,
    tiny = Array.from({ length: 8 }, (_, i) =>
      kit.figure(person(outfit(i * 37 + 5))),
    ),
    tp = posed(1.7),
    floats = [0, 1, 2].map(() => kit.make(balloon)),
    jobs: Job[] = []
  void knowTops().catch(() => {})
  let x = -1210,
    z = -30,
    y = 0,
    yaw = PI,
    cam = PI,
    beat = 0,
    go = 0,
    vy = 0,
    air = 0,
    left = long,
    score = 0,
    over = 0,
    saved = 0,
    out = 0,
    popped = 0,
    lost = 0,
    next = 0,
    stomp = 0,
    foot = 0,
    shake = 0,
    carrying: Job | null = null,
    streak = 0
  const spawn = () => {
    const roll = Math.random(),
      kind: Job["kind"] =
        jobs.filter((j) => j.kind === "balloon").length < 3 && roll < 0.26
          ? "balloon"
          : roll < 0.62
            ? "stuck"
            : "fire"
    let u = 0,
      v = 0
    for (let i = 0; i < 40; i++) {
      u = mid[0] + any(-230, 210)
      v = mid[1] + any(-130, 190)
      if (e.height(u, v) < 0.4 || hypot(u - x, v - z) < 45) continue
      if (jobs.some((j) => hypot(j.x - u, j.z - v) < 30)) continue
      if (kind === "balloon" || (tallAt(u, v) > 6 && tallAt(u, v) < 34)) break
    }
    jobs.push({
      kind,
      x: u,
      z: v,
      y: kind === "balloon" ? any(26, 36) : roof(u, v),
      t: 36 - edge(12),
      seed: any(0, 99),
      vx: any(-4, 4),
      vz: any(-4, 4),
      done: 0,
      held: false,
    })
  }
  w.shout("Mind the buildings")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      cam = wrap(cam - k.dx * 2 - k.x * dt * 0.9)
      const lean = over ? 0 : min(1, hypot(k.x, k.y)),
        dir = cam + atan2(-k.x, k.y)
      go = ease(go, lean * 33, 3.2, dt)
      if (lean > 0.05)
        yaw = wrap(yaw + wrap(dir - yaw) * (1 - Math.exp(-dt * 5)))
      // Knee high is nothing. Anything up past his belt is a wall.
      const nx = x + sin(yaw) * go * dt,
        nz = z + cos(yaw) * go * dt,
        block = (a: number, b: number) => tallAt(a, b) > 36
      const fx = sin(yaw) * 4,
        fz = cos(yaw) * 4
      if (!block(nx + fx, nz + fz)) {
        x = nx
        z = nz
      } else if (!block(nx + fx, z)) x = nx
      else if (!block(x, nz + fz)) z = nz
      else go *= 1 - min(1, dt * 8)
      x = clamp(x, mid[0] - 330, mid[0] + 300)
      z = clamp(z, mid[1] - 260, mid[1] + 260)
      const floor_ = max(0, e.height(x, z)) + min(tallAt(x, z), 17)
      if (!air) y = ease(y, floor_, 7, dt)
      beat += go * dt * 0.21
      const step = floor(beat / PI)
      if (step !== foot && go > 4 && !air) {
        foot = step
        shake = 0.35
        w.sound("thump")
        const fx = x + cos(yaw) * (step % 2 ? 3 : -3),
          fz = z - sin(yaw) * (step % 2 ? 3 : -3)
        for (let i = 0; i < 8; i++)
          bits.add(
            fx,
            y + 0.5,
            fz,
            any(-9, 9),
            any(2, 6),
            any(-9, 9),
            0xd8c8b8,
            0.8,
            0.9,
            6,
          )
      }
      if (k.hits && !air && !over) {
        air = 0.01
        vy = 22
        w.sound("launcher")
      }
      if (air) {
        air += dt
        vy -= 42 * dt
        y += vy * dt
        if (y <= floor_ && vy < 0) {
          y = floor_
          air = 0
          stomp = 0.5
          shake = 1
          w.sound("boom")
          for (let i = 0; i < 40; i++) {
            const a = (i / 40) * PI * 2
            bits.add(
              x,
              y + 1,
              z,
              sin(a) * 26,
              any(2, 7),
              cos(a) * 26,
              i % 2 ? 0xd8c8b8 : 0xfff6ec,
              1,
              0.9,
              4,
            )
          }
        }
      }
      stomp = max(0, stomp - dt)
      shake = max(0, shake - dt * 1.4)
      // ----------------------------------------------------------------- jobs
      next -= dt
      if (!over && next <= 0 && jobs.length < 5) {
        spawn()
        next = any(4, 7) - edge(2.6)
      }
      let to: { x: number; z: number; y: number } | null = carrying
          ? { x: SAFE[0], z: SAFE[1], y: 4 }
          : null,
        soon = 1e9,
        nt = 0,
        nb = 0
      for (let i = jobs.length - 1; i >= 0; i--) {
        const j = jobs[i],
          d = hypot(j.x - x, j.z - z)
        if (!j.held && !over) j.t -= dt
        if (j.kind === "balloon") {
          j.x += j.vx * dt
          j.z += j.vz * dt
          if (hypot(j.x - mid[0], j.z - mid[1]) > 230) {
            j.vx = -j.vx
            j.vz = -j.vz
          }
          const f_ = floats[nb++]
          f_?.show(true)
          f_?.at(
            j.x,
            j.y + sin(time + j.seed) * 2,
            j.z,
            atan2(j.vx, j.vz),
            0,
            sin(time * 1.3 + j.seed) * 0.12,
            1.3,
          )
          // Has to jump for these.
          if (!over && d < 11 && y + 27 > j.y && air) {
            jobs.splice(i, 1)
            popped++
            streak++
            score += 130
            saw(true, 2)
            w.sound("pop")
            w.sound("boom")
            w.shout("Popped +130")
            for (let q = 0; q < 40; q++)
              bits.add(
                j.x,
                j.y + 3,
                j.z,
                any(-16, 16),
                any(-4, 14),
                any(-16, 16),
                q % 3 ? 0xc89a5a : 0x2aa198,
                1,
                1.6,
                7,
              )
            continue
          }
        } else if (j.kind === "stuck") {
          if (j.held) {
            j.x = x + sin(yaw) * 6
            j.z = z + cos(yaw) * 6
            j.y = y + 13
            if (hypot(x - SAFE[0], z - SAFE[1]) < 22 && !over) {
              jobs.splice(i, 1)
              carrying = null
              saved += 3
              streak++
              const got = 110 + min(60, streak * 10)
              score += got
              saw(true, 2)
              w.sound("found")
              w.shout(`Down safe +${got}`)
              cheer(bits, SAFE[0], 6, SAFE[1], 30)
              continue
            }
          } else if (!carrying && !over && d < 12) {
            j.held = true
            carrying = j
            w.sound("grab")
            w.shout("Got them. Back to the mall")
          }
          for (let q = 0; q < 3 && nt < tiny.length; q++) {
            stride(tp, 0, 0, time + q)
            tp.x = j.x + (q - 1) * 1.7
            tp.y = j.y
            tp.z = j.z + (q % 2)
            tp.yaw = j.held ? yaw : atan2(x - j.x, z - j.z)
            tp.swing[2] = 2.8
            tp.swing[3] = 2.8
            tp.side[2] = sin(time * 9 + q) * 0.4
            tp.side[3] = -sin(time * 9 + q) * 0.4
            tiny[nt].show(true)
            tiny[nt++].pose(tp)
          }
        } else if (!over && stomp > 0.4 && d < 20) {
          jobs.splice(i, 1)
          out++
          streak++
          score += 90
          saw(true)
          w.sound("hiss")
          w.shout("Stomped out +90")
          for (let q = 0; q < 26; q++)
            bits.add(
              j.x + any(-5, 5),
              j.y + 1,
              j.z + any(-5, 5),
              any(-2, 2),
              any(4, 9),
              any(-2, 2),
              0xe8e4f0,
              1.4,
              1.8,
              -1,
            )
          continue
        }
        if (j.t <= 0) {
          jobs.splice(i, 1)
          if (j === carrying) carrying = null
          lost++
          streak = 0
          saw(false, 2)
          w.sound("ouch")
          w.shout(
            j.kind === "stuck"
              ? "The fire department got there first"
              : j.kind === "fire"
                ? "That one burned itself out"
                : "The balloon’s halfway to Milwaukee",
            true,
          )
          continue
        }
        if (!carrying && j.t < soon) {
          soon = j.t
          to = j
        }
      }
      for (; nt < tiny.length; nt++) tiny[nt].show(false)
      for (; nb < floats.length; nb++) floats[nb].show(false)
      if (!over && left <= 0) {
        over = 0.01
        w.sound("bells")
        cheer(bits, x, y + 30, z, 60)
        w.done({
          score,
          text:
            score > 1500
              ? "The city’s putting up a statue. It’ll have to be very big."
              : score > 700
                ? "Homecoming’s back on. Several parking meters are not."
                : "He meant well. You can see where he’s been.",
          rows: [
            ["Carried down", String(saved)],
            ["Fires out", String(out)],
            ["Balloons", String(popped)],
            ["Too late for", String(lost)],
          ],
        })
      }
      // --------------------------------------------------------------- drawing
      stride(p, beat, min(1.3, go / 14), time)
      p.x = x
      p.y = y
      p.z = z
      p.yaw = yaw
      p.floor = floor_
      p.pitch *= 0.5
      if (carrying) p.swing[2] = p.swing[3] = 1.5
      if (air) {
        p.swing[2] = 2.9
        p.swing[3] = 2.9
      }
      self.pose(p)
      const near = to
      bits.draw(dt, -1e9, (put) => {
        for (const j of jobs) {
          if (j.kind === "fire")
            for (let i = 0; i < 16; i++) {
              const u = (i / 16 + time * 0.8 + j.seed) % 1
              put(
                j.x + sin(i * 2.4 + j.seed) * 4 * (1 - u),
                j.y + u * 11,
                j.z + cos(i * 2.4 + j.seed) * 4 * (1 - u),
                2.6 * (1 - u) + 0.4,
                [0xff6a2a, 0xffb03a, 0xffe08a][i % 3],
                1,
              )
            }
          if (!j.held) {
            const n = ceil((j.t / 36) * 12)
            for (let i = 0; i < n; i++)
              put(
                j.x + sin(i * 0.52) * 5,
                j.y + 17,
                j.z + cos(i * 0.52) * 5,
                0.9,
                j.kind === "stuck"
                  ? 0x7addd6
                  : j.kind === "fire"
                    ? 0xff8a3a
                    : 0xffd04a,
                1,
              )
          }
        }
        for (let i = 0; i < 24; i++)
          put(
            SAFE[0] + sin(i * 0.262) * 20,
            3.6,
            SAFE[1] + cos(i * 0.262) * 20,
            1,
            carrying ? 0x7addd6 : 0x3a6a80,
            1,
          )
        if (near) {
          const a = atan2(near.x - x, near.z - z)
          for (let i = -2; i <= 2; i++)
            put(
              x + sin(a) * (15 - abs(i) * 2) - cos(a) * i * 1.9,
              y + 2,
              z + cos(a) * (15 - abs(i) * 2) + sin(a) * i * 1.9,
              1.5,
              0xffd04a,
              1,
            )
        }
      })
      const far = 54,
        j = shake * 1.2,
        ex = x - sin(cam) * far,
        ez = z - cos(cam) * far
      aim(
        f,
        ex + any(-j, j),
        max(y + 38, roof(ex, ez) + 6) + any(-j, j),
        ez,
        x + sin(cam) * 10,
        y + 15,
        z + cos(cam) * 10,
        dt ? 1 - Math.exp(-dt * 6) : 1,
      )
      probe.me = { x, z } as typeof probe.me
      probe.to = to
      probe.yaw = cam
      probe.n = near && !carrying ? hypot(near.x - x, near.z - z) : 99
      f.big = String(score)
      f.small = over
        ? ""
        : `${ceil(max(0, left))}s. ${carrying ? "Set them down on the mall" : near ? ({ stuck: "Somebody’s stuck on a roof", fire: "Fire. Jump on it", balloon: "Balloon loose. Jump for it" }[(near as Job).kind] ?? "") : "All quiet"}`
      f.main = over ? "" : "Jump"
      return f
    },
    drop() {
      kit.drop()
    },
  }
}
