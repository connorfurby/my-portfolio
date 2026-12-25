import { edge, saw, twisted } from "./ladder"
import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  frame,
  posed,
  stride,
  type Field,
  type Sport,
} from "./play"
import { PLACE } from "./rooms"

// The scoop line at Babcock, from the working side of the freezer. Six tubs, one
// cone, and a line that only gets longer.
const { sin, min, max, PI, exp, floor } = Math
export const flavors: [string, number][] = [
  ["Orange custard", 0xffa53a],
  ["Blue moon", 0x4aa8f0],
  ["Strawberry", 0xff7fa6],
  ["Mint chip", 0x7fe0a8],
  ["Badger blast", 0x96502c],
  ["Vanilla", 0xfff2d0],
]
// How many scoops, and how long they will wait for them.
export const order = (served: number) => {
  const n = 1 + floor(any(0, min(3.99, 1.5 + served * 0.18)))
  return {
    want: Array.from({ length: n }, () => floor(any(0, 6))),
    wait: max(5, 15 - served * 0.32) + n * 1.6,
  }
}
const scoop = (ink: number, s = 1): Bit[] => [
  [0, 0, 0, 0.4 * s, 0.12 * s, 0.4 * s, ink, 0.4],
  [0, 0.06 * s, 0, 0.34 * s, 0.24 * s, 0.34 * s, ink, 0.45],
  [-0.06 * s, 0.24 * s, 0.05 * s, 0.14 * s, 0.09 * s, 0.14 * s, 0xffffff, 0.3],
]
const wafer = (s = 1): Bit[] => [
  [0, 0, 0, 0.1 * s, 0.14 * s, 0.1 * s, 0xc88a4a, 0.3],
  [0, 0.14 * s, 0, 0.2 * s, 0.16 * s, 0.2 * s, 0xd89a58, 0.3],
  [0, 0.3 * s, 0, 0.32 * s, 0.16 * s, 0.32 * s, 0xe8b070, 0.3],
]
export function scooping(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(50),
    [X, Y, Z] = PLACE,
    // Two rows of three, close enough to reach on any screen.
    tub = (i: number) => [
      X + ((i % 3) - 1) * 0.6,
      Y + 1.98,
      Z + (i < 3 ? 9.45 : 10.05),
    ],
    tubs = flavors.map(([, ink]) =>
      kit.make([
        [0, 0, 0, 0.54, 0.24, 0.5, 0xdfe4ee, 0.2],
        [0, 0.1, 0, 0.46, 0.2, 0.42, ink, 0.45],
        [0.08, 0.28, 0.02, 0.24, 0.09, 0.2, ink, 0.5],
        [-0.1, 0.28, -0.06, 0.16, 0.06, 0.14, ink, 0.4],
      ]),
    ),
    ring = kit.make([
      [0, 0, 0.29, 0.66, 0.06, 0.06, 0xfff6ec, 1],
      [0, 0, -0.29, 0.66, 0.06, 0.06, 0xfff6ec, 1],
      [0.31, 0, 0, 0.06, 0.06, 0.6, 0xfff6ec, 1],
      [-0.31, 0, 0, 0.06, 0.06, 0.6, 0xfff6ec, 1],
    ]),
    // Four of each, so any stack can be drawn: mine, and the one they asked for.
    pile = (s: number) => ({
      cone: kit.make(wafer(s)),
      balls: flavors.map(([, ink]) =>
        [0, 1, 2, 3].map(() => kit.make(scoop(ink, s))),
      ),
    }),
    mine = pile(1),
    theirs = pile(1.15),
    folk = Array.from({ length: 7 }, (_, i) =>
      kit.figure(person(outfit(i * 13 + 4))),
    ),
    bits = kit.keep(dust(e, 120)),
    p = posed(0.8)
  type Who = { body: number; x: number; z: number; out: number }
  let line: Who[] = [],
    leaving: (Who & { happy: boolean })[] = [],
    now = order(floor(edge(24))),
    left = now.wait,
    have: number[] = [],
    at = 1,
    held = 0,
    drop_ = 0,
    shake = 0,
    served = 0,
    lost = 0,
    score = 0,
    run = 0,
    best = 0,
    turn = 0,
    over = 0
  const join = () => {
    line.push({ body: turn++ % 7, x: any(-0.3, 0.3), z: 2, out: 0 })
  }
  for (let i = 0; i < 4; i++) {
    join()
    line[i].z = 7.3 - i * 1.25
  }
  const stack = (
    s: ReturnType<typeof pile>,
    list: number[],
    x: number,
    y: number,
    z: number,
    size: number,
    fall = 0,
  ) => {
    const used = [0, 0, 0, 0, 0, 0]
    s.cone.at(x, y, z)
    list.forEach((c, i) => {
      s.balls[c][used[c]++].at(
        x,
        y + (0.42 + i * 0.27) * size + (i === list.length - 1 ? fall : 0),
        z,
        i,
      )
    })
    s.balls.forEach((b, c) => {
      for (let i = used[c]; i < 4; i++) b[i].at(x, -900, z)
    })
  }
  const away = (happy: boolean) => {
    leaving.push({ ...line[0], happy })
    line = line.slice(1)
    join()
    now = order(served + floor(edge(24)))
    left = now.wait
    have = []
  }
  return {
    frame(dt, time) {
      held = max(0, held - dt)
      drop_ = max(0, drop_ - dt * 5)
      shake = max(0, shake - dt * 2.4)
      if (!over) {
        // One step a push, then a steady walk.
        const sx = Math.abs(k.x) > 0.5 ? Math.sign(k.x) : 0,
          sy = Math.abs(k.y) > 0.5 ? Math.sign(k.y) : 0
        if (!sx && !sy) held = 0
        else if (held <= 0) {
          held = 0.2
          at =
            ((((at % 3) + sx + 3) % 3) +
              (sy > 0 ? 0 : sy < 0 ? 3 : at < 3 ? 0 : 3)) |
            0
          w.sound("tick")
        }
        if (k.hits) {
          if (have.length < now.want.length + 1 && have.length < 4) {
            have.push(at)
            drop_ = 1
            w.sound("thud")
          } else w.shout("That’s plenty", true)
        }
        const there = line[0].z > 6.8
        if (there) left -= dt * (twisted("quick") ? 1.3 : 1)
        if (k.hits2 && have.length) {
          const right =
            have.length === now.want.length &&
            now.want.every((v, i) => v === have[i])
          if (right) {
            const fast = left > now.wait * 0.5
            run++
            best = max(best, run)
            const got = now.want.length * 4 + (fast ? 4 : 0) + min(6, run)
            score += got
            served++
            saw(true)
            w.shout(`${fast ? "Quick! " : ""}+${got}`)
            w.sound(run % 5 ? "coin" : "found")
            cheer(bits, X, Y + 2.6, Z + 8, 16)
            away(true)
          } else {
            run = 0
            shake = 1
            left -= 2.5
            have = []
            w.shout("Not what they asked for", true)
            w.sound("thud")
          }
        }
        if (left <= 0) {
          run = 0
          lost++
          saw(false)
          w.shout("They left", true)
          w.sound("gasp")
          away(false)
          if (lost >= 3) {
            over = dt
            w.done({
              score,
              text:
                served > 24
                  ? "They’re naming a flavor after you."
                  : served > 12
                    ? "You start Monday."
                    : served > 4
                      ? "Sticky to the elbows, and the line got shorter."
                      : "Everyone’s first shift goes like this.",
              rows: [
                ["Cones served", String(served)],
                ["In a row", String(best)],
              ],
            })
          }
        }
      }
      tubs.forEach((t, i) => {
        const [x, y, z] = tub(i)
        t.at(x, y + (i === at ? 0.06 : 0), z)
      })
      const [rx, ry, rz] = tub(at)
      ring.at(rx, ry + 0.26 + sin(time * 7) * 0.015, rz)
      stack(
        mine,
        have,
        X + 0.66 + sin(shake * 40) * shake * 0.06,
        Y + 2.72,
        Z + 8.9,
        1,
        drop_ * 0.5,
      )
      const wob = sin(time * 3) * 0.03
      if (line[0].z > 6.4 && !over)
        stack(
          theirs,
          now.want,
          X + line[0].x + 0.02,
          Y + 2.62 + wob,
          Z + line[0].z,
          1.15,
        )
      else stack(theirs, [], X, -900, Z, 1)
      line.forEach((o, i) => {
        const want = 7.3 - i * 1.25,
          going = want - o.z > 0.04
        o.z = min(want, o.z + dt * 2.6)
        stride(p, time * 9 + i, going ? 1 : 0, time + i)
        const cross = !i && left < now.wait * 0.35
        p.x = X + o.x + (i ? sin(i * 9) * 0.25 : 0)
        p.y = p.floor = Y
        p.z = Z + o.z
        p.yaw = i ? sin(time * 0.5 + i * 2) * 0.5 : 0
        if (cross) {
          p.swing[4] = max(0, sin(time * 12)) * 0.3
          p.swing[2] = p.swing[3] = 1.2
          p.side[2] = 0.5
          p.side[3] = -0.5
        }
        folk[o.body].pose(p)
      })
      leaving = leaving.filter((o) => o.out < 2.4)
      leaving.forEach((o) => {
        o.out += dt
        stride(p, time * 9, 1.1, time)
        p.x = X + o.x - o.out * 2.6
        p.y = p.floor = Y
        p.z = Z + o.z - 0.3
        p.yaw = -PI / 2
        if (o.happy) p.swing[3] = 1.5
        else p.pitch = 0.25
        if (o.out < 2.35) folk[o.body].pose(p)
        else {
          p.y = -900
          folk[o.body].pose(p)
        }
      })
      // Anyone not in the shop.
      folk.forEach((b, i) => {
        if (line.some((o) => o.body === i) || leaving.some((o) => o.body === i))
          return
        p.y = -900
        b.pose(p)
      })
      bits.draw(dt, Y)
      const tall = k.aspect < 1
      aim(
        f,
        X,
        Y + (tall ? 3.75 : 3.35),
        Z + 12.1,
        X,
        Y + (tall ? 1.75 : 2.4),
        Z + 7.6,
        1 - exp(-dt * 20),
      )
      f.score = score
      f.big = String(score)
      f.small = `${"●".repeat(max(0, 3 - lost))}${"○".repeat(min(3, lost))} · ${flavors[at][0]}`
      f.bar = over ? -1 : clamp(left / now.wait)
      f.lo = 0.5
      f.hi = 1
      f.main = over ? "" : "Scoop"
      f.second = over || !have.length ? "" : "Hand over"
      return f
    },
    drop() {
      kit.drop()
    },
  }
}
