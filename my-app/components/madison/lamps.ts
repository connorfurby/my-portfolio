import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import { edge, saw } from "./ladder"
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
  stride,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"
import { dressed, whole } from "./wardrobe"

// Up in the dark at the back of the Orpheum with a hot lamp, a list of cues, and a
// singer who has never once stood where she said she would.
const { sin, cos, hypot, max, min, floor, ceil, PI, abs } = Math
const X = 9200,
  Y = 6,
  Z = -900,
  INK: [string, number][] = [
    ["White", 0xfff6e0],
    ["Red", 0xff4a4a],
    ["Blue", 0x4a9aff],
    ["Gold", 0xffc83a],
  ]
export function lighting(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(40),
    bits = kit.keep(dust(e, 700, 300)),
    p = posed(1),
    set = kit.make([
      [0, -1, 0, 26, 1, 14, 0x5a3a34, 0.1],
      ...Array.from({ length: 13 }, (_, i): Bit => [
        -12 + i * 2,
        0,
        0,
        0.06,
        0.02,
        14,
        0x3a2420,
        0.1,
      ]),
      ...Array.from({ length: 18 }, (_, i): Bit => [
        -13 + i * 1.53,
        0,
        -6.8 + (i % 2) * 0.4,
        1.6,
        11,
        0.6,
        i % 2 ? 0x4a1828 : 0x3a1220,
        0.1,
      ]),
      [-14.5, -4, 4, 4, 17, 6, 0x4a3048, 0.1],
      [14.5, -4, 4, 4, 17, 6, 0x4a3048, 0.1],
      [0, 10, 5, 30, 4, 3, 0x5a3a58, 0.12],
      [0, 10, 6.6, 26, 0.4, 0.3, 0xc89a3a, 0.4],
      [0, -3.2, 7.2, 27, 2.4, 0.6, 0x3a2440, 0.1],
      [0, -4.4, 26, 60, 0.4, 44, 0x1c1428, 0.05],
      [0, -4, -12, 60, 30, 0.4, 0x1c1428, 0.05],
      // Drums, an amp and somebody else's guitar.
      [-4.5, 0, -3.6, 1.6, 1.4, 1.2, 0xb03a4a, 0.15],
      [-5.6, 0, -3, 0.8, 0.8, 0.8, 0xd8d0e0, 0.15],
      [-3.4, 1.4, -3.4, 1, 0.08, 1, 0xd8b040, 0.3],
      [5, 0, -4, 1.8, 1.8, 0.9, 0x2a2440, 0.15],
      ...Array.from({ length: 60 }, (_, i): Bit => [
        -19 + (i % 15) * 2.7,
        -4.2,
        11 + floor(i / 15) * 3.4,
        0.9,
        1.6,
        0.7,
        [0x5a4a78, 0x3a3458, 0x6a4a58][i % 3],
        0.1,
      ]),
    ]),
    star = kit.figure(
      dressed(
        whole({
          top: "coat",
          coat: 0xffd04a,
          trim: 0xfff6ec,
          pants: 0x2a2440,
          hat: "none",
          skin: 0xb87a50,
        }),
      ),
    ),
    others = [0, 1].map((i) => kit.figure(person(outfit(i * 311 + 40)))),
    long = 84,
    S = {
      x: 0,
      z: 1,
      tx: 0,
      tz: 1,
      wait: 1,
      yaw: 0,
      beat: 0,
      pace: 0,
      dash: 0,
    },
    // What's asked for, and when.
    cues: { t: number; ink: number; done: 0 | 1 | -1 }[] = []
  set.at(X, Y, Z)
  for (let t = 6; t < long - 5; t += any(5.2, 7.6) - edge(2.4)) {
    const was = cues.length ? cues[cues.length - 1].ink : 0
    let ink = floor(any(0, 4))
    if (ink === was) ink = (ink + 1) % 4
    cues.push({ t, ink, done: 0 })
  }
  let t = 0,
    lx = 0,
    lz = 2,
    vx = 0,
    vz = 0,
    ink = 0,
    score = 0,
    on = 0,
    over = 0,
    hits = 0,
    run = 0,
    best = 0,
    heat = 0
  w.shout("House lights down")
  return {
    frame(dt, time) {
      if (!over) t += dt
      // ------------------------------------------------------------- the star
      S.wait -= dt
      if (S.wait <= 0 && !over) {
        S.tx = any(-10.5, 10.5)
        S.tz = any(-2, 5)
        S.dash = Math.random() < 0.25 + edge(0.3) ? 1 : 0
        S.wait = any(1.2, 3) - edge(1)
      }
      const dx = S.tx - S.x,
        dz = S.tz - S.z,
        d = hypot(dx, dz),
        go =
          d > 0.2
            ? min(d / max(dt, 0.001), (S.dash ? 7.5 : 3.4) + edge(1.6))
            : 0
      if (d > 0.2 && dt) {
        S.x += (dx / d) * go * dt
        S.z += (dz / d) * go * dt
        S.yaw = Math.atan2(dx, dz)
      } else S.yaw = ease(S.yaw, 0, 6, dt)
      S.beat += go * dt * 1.9
      S.pace = ease(S.pace, go / 4, 10, dt)
      // ------------------------------------------------------------- the lamp
      // Heavy, on a stiff old bracket.
      const ax = over ? 0 : k.x * 15 + k.dx * 900,
        az = over ? 0 : -k.y * 11 + k.dy * 700
      vx = ease(vx, clamp(ax, -17, 17), 5.5, dt)
      vz = ease(vz, clamp(az, -13, 13), 5.5, dt)
      lx = clamp(lx + vx * dt, -12, 12)
      lz = clamp(lz + vz * dt, -4, 6.5)
      const tight = k.main && !over,
        R = tight ? 1.25 : 2.1 - edge(0.4),
        off = hypot(lx - S.x, lz - S.z),
        lit = off < R
      heat = ease(heat, lit ? 1 : 0, 8, dt)
      if (lit && !over && dt) {
        on += dt
        run += dt
        best = max(best, run)
        score += dt * (tight ? 17 : 9) * (1 + min(1, run / 12))
      } else if (dt) {
        if (run > 3 && !over) {
          w.sound("gasp")
          saw(false)
        }
        run = 0
      }
      // ------------------------------------------------------------- the cues
      const cue = cues.find((c) => !c.done)
      if (k.pick >= 0 && k.pick < 4 && !over) {
        ink = k.pick
        w.sound("click")
        if (cue && abs(cue.t - t) < 1.1) {
          const good = cue.ink === ink,
            tidy = abs(cue.t - t) < 0.35
          cue.done = good ? 1 : -1
          if (good) {
            hits++
            const got = tidy ? 80 : 45
            score += got
            saw(true, 2)
            w.sound("found")
            w.shout(`${tidy ? "Right on it" : "Got it"} +${got}`)
            cheer(bits, X + S.x, Y + 3, Z + S.z, 14)
          } else {
            saw(false, 2)
            w.shout(`That was ${INK[cue.ink][0].toLowerCase()}`, true)
          }
        }
      }
      if (cue && t - cue.t > 1.1 && !over) {
        cue.done = -1
        saw(false, 2)
        w.sound("ouch")
        w.shout("Missed the cue", true)
      }
      if (!over && t >= long) {
        over = 0.01
        w.sound("roar")
        const share = on / long
        w.done({
          score: floor(score),
          text:
            share > 0.8
              ? "She pointed up at the booth. Nobody ever points up at the booth."
              : share > 0.5
                ? "Mostly lit. The drummer enjoyed his moment."
                : "A bold choice, leaving her in the dark. The critics will argue about it.",
          rows: [
            ["In the light", `${floor(share * 100)}%`],
            ["Cues", `${hits} of ${cues.length}`],
            ["Longest hold", `${best.toFixed(1)}s`],
          ],
        })
      }
      // ------------------------------------------------------------- the stage
      stride(p, S.beat, S.pace, time)
      if (S.pace < 0.3) {
        p.swing[2] = 2.3 + sin(time * 3) * 0.4
        p.side[3] = 0.5 + sin(time * 2.2) * 0.3
      }
      p.x = X + S.x
      p.y = Y + abs(sin(time * 4)) * 0.08
      p.floor = Y
      p.z = Z + S.z
      p.yaw = S.yaw
      star.pose(p)
      others.forEach((b, i) => {
        stride(p, 0, 0, time)
        p.x = X + (i ? 5 : -4.5)
        p.z = Z - 2.6 + i * 0.4
        p.y = Y + abs(sin(time * 4.2 + i)) * 0.06
        p.yaw = i ? -0.3 : 0.3
        p.swing[2] = 1.2 + sin(time * 11 + i) * 0.4
        p.swing[3] = 1.2 - sin(time * 11) * 0.4
        b.pose(p)
      })
      const rgb = INK[ink][1]
      bits.draw(dt, -1e9, (put) => {
        // The pool of light, and the beam that makes it.
        for (let i = 0; i < 90; i++) {
          const q = Math.sqrt((i + 0.5) / 90) * R,
            a = i * 2.4
          put(X + lx + sin(a) * q, Y + 0.02, Z + lz + cos(a) * q, 0.3, rgb, 0.8)
        }
        for (let i = 0; i < 26; i++)
          put(
            X + lx + sin(i * 0.2417) * R,
            Y + 0.06,
            Z + lz + cos(i * 0.2417) * R,
            0.16,
            lit ? 0xffffff : rgb,
            1,
          )
        for (let i = 0; i < 60; i++) {
          const u = ((i / 60 + time * 0.03) % 1) * 0.62,
            q = R * (1 - u) * 0.9,
            a = i * 2.4
          put(
            X + lx * (1 - u) + sin(a) * q,
            Y + u * 15,
            Z + lz + (33 - lz) * u + cos(a) * q,
            0.07 + (1 - u) * 0.05,
            rgb,
            0.7,
          )
        }
        if (heat > 0.5)
          for (let i = 0; i < 8; i++)
            put(
              X + S.x + sin(i * 0.785 + time) * 0.9,
              Y + 2.7,
              Z + S.z + cos(i * 0.785 + time) * 0.9,
              0.1,
              rgb,
              1,
            )
        // Cues come along the front of the stage, and land on the mark.
        put(X, Y + 7.2, Z + 7.7, 0.7, 0x2a2440, 0.4)
        for (let i = 0; i < 4; i++)
          put(
            X + (i % 2 ? 0.6 : -0.6),
            Y + 7.2 + (i > 1 ? 0.6 : -0.6),
            Z + 7.8,
            0.22,
            0xffffff,
            1,
          )
        for (const c of cues) {
          const s = c.t - t
          if (s > 5 || s < -0.5 || c.done) continue
          for (let a = -1; a <= 1; a++)
            for (let b = -1; b <= 1; b++)
              put(
                X + s * 2.4 + a * 0.26,
                Y + 7.2 + b * 0.26,
                Z + 7.8,
                0.27,
                INK[c.ink][1],
                1,
              )
        }
      })
      const tall = k.aspect < 1
      aim(
        f,
        X + (tall ? S.x * 0.4 + lx * 0.4 : lx * 0.12),
        Y + 9.5,
        Z + (tall ? 30 : 27),
        X + (tall ? S.x * 0.4 + lx * 0.4 : lx * 0.12),
        Y + 1.6,
        Z,
        dt ? 1 - Math.exp(-dt * 4) : 1,
      )
      f.room = true
      probe.me = { x: lx, z: lz } as typeof probe.me
      probe.to = { x: S.x, z: S.z }
      probe.yaw = PI
      probe.n = cue && cue.t - t < 0.25 ? cue.ink : -1
      f.big = String(floor(score))
      f.small = over
        ? ""
        : cue && cue.t - t < 5
          ? `${INK[cue.ink][0]} in ${max(0, cue.t - t).toFixed(1)}`
          : `${ceil(max(0, long - t))}s to the encore`
      f.main = over ? "" : "Tighten"
      f.picks = INK.map(([name, v]) => ({
        name,
        ink: "#" + v.toString(16).padStart(6, "0"),
      }))
      f.picked = ink
      void cos
      return f
    },
    drop() {
      kit.drop()
    },
  }
}
