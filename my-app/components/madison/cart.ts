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

// Noon at Library Mall, and one cart with one cook. The cart's made up. The line isn't.
const { sin, cos, max, min, floor, ceil, PI, random } = Math
const MENU: [string, number][][] = [
    [
      ["Rice", 0xfff6ec],
      ["Noodles", 0xffe03a],
      ["Bun", 0x9a5428],
      ["Greens", 0x3fae3a],
    ],
    [
      ["Tofu", 0xf6f2ff],
      ["Chicken", 0xff8a2a],
      ["Mushroom", 0x8a5ab0],
      ["Egg", 0xffe03a],
    ],
    [
      ["Hot", 0xe0382a],
      ["Peanut", 0x8a4a24],
      ["Lime", 0x5ad03a],
      ["Garlic", 0xfffaf0],
    ],
  ],
  ASK = ["What’s it sitting on?", "And in the middle?", "Which sauce?"]
type Guest = {
  x: number
  to: number
  body: ReturnType<ReturnType<typeof bag>["figure"]>
  order: number[]
  wait: number
  full: number
  mood: "in" | "wait" | "out"
  beat: number
  seed: number
  shown: number
}
export function cooking(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(50),
    bits = kit.keep(dust(e, 340, 300)),
    p = posed(0.82),
    X = -1216,
    Z = -30,
    base = e.foot(X, Z + 3),
    cart = kit.make([
      [0, 0.5, 0, 5.6, 0.9, 1.9, 0xc5203a, 0.2],
      [0, 1.4, 0.5, 5.8, 0.14, 1.2, 0xe8e0f0, 0.3],
      [-2.7, 1.4, 0, 0.14, 2, 0.14, 0x8a8098],
      [2.7, 1.4, 0, 0.14, 2, 0.14, 0x8a8098],
      ...Array.from({ length: 9 }, (_, i): Bit => [
        -2.8 + i * 0.7,
        3.4,
        0.5,
        0.7,
        0.2,
        3,
        i % 2 ? 0xfff6ec : 0xc5203a,
        0.4,
      ]),
      ...Array.from({ length: 9 }, (_, i): Bit => [
        -2.8 + i * 0.7,
        3.1,
        2,
        0.7,
        0.34,
        0.08,
        i % 2 ? 0xfff6ec : 0xc5203a,
        0.4,
      ]),
      [-2, 0, 0, 0.9, 0.9, 0.3, 0x1a1433],
      [2, 0, 0, 0.9, 0.9, 0.3, 0x1a1433],
    ]),
    bowl = kit.make([
      [0, 0, 0, 0.9, 0.3, 0.9, 0x4a90e2, 0.3],
      [0, 0.26, 0, 1, 0.08, 1, 0xfff6ec, 0.4],
    ]),
    long = 105,
    line: Guest[] = [],
    slots = [-2, 0, 2]
  cart.at(X, base, Z)
  e.empty([X - 12, X + 12, Z - 8, Z + 14])
  let left = long,
    next = 0.4,
    score = 0,
    over = 0,
    walked = 0,
    served = 0,
    streak = 0,
    best = 0,
    made: number[] = [],
    oops = 0,
    n = 0,
    hop = 0,
    last: Guest | null = null
  w.shout("Noon rush")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      next -= dt
      oops = max(0, oops - dt)
      hop = max(0, hop - dt * 3)
      const waiting = line.filter((g) => g.mood !== "out")
      if (next <= 0 && waiting.length < 3 && !over && left > 5) {
        const free = slots.find((s) => !waiting.some((g) => g.to === s)) ?? 0,
          seed = floor(any(0, 9000)),
          full = 19 - edge(8.5) - min(4, n * 0.12)
        line.push({
          x: random() < 0.5 ? -14 : 14,
          to: free,
          body: kit.figure(person(outfit(seed))),
          order: MENU.map(() =>
            floor(random() * (2 + min(2, 1 + floor(edge(2))))),
          ),
          wait: full,
          full,
          mood: "in",
          beat: 0,
          seed,
          shown: 0,
        })
        n++
        next = any(2.2, 4.4) - edge(1.4)
      }
      // Whoever has been there longest gets fed first.
      const now = line
        .filter((g) => g.mood === "wait")
        .sort((a, b) => a.wait / a.full - b.wait / b.full)[0]
      if (now && now !== last) {
        last = now
        made = []
      }
      const step = made.length,
        pick = k.pick
      if (now && pick >= 0 && pick < 4 && !over && oops <= 0) {
        if (now.order[step] === pick) {
          made.push(pick)
          hop = 1
          w.sound("tap")
          for (let i = 0; i < 8; i++)
            bits.add(
              X + any(-0.3, 0.3),
              base + 2.2,
              Z + 0.6,
              any(-1, 1),
              any(1, 3),
              any(-1, 1),
              MENU[step][pick][1],
              0.12,
              0.5,
            )
          if (made.length === 3) {
            const quick = clamp(now.wait / now.full),
              got = 40 + floor(quick * 50) + min(50, streak * 5)
            served++
            streak++
            best = max(best, streak)
            score += got
            saw(true, 2)
            w.sound(("bell" as "bells") === "bells" ? "coin" : "coin")
            w.shout(`${quick > 0.6 ? "Still steaming" : "Order up"} +${got}`)
            now.mood = "out"
            now.to = now.to > 0 ? 15 : -15
            now.shown = 2
            made = []
            cheer(bits, X + now.x, base + 2.4, Z + 3, 12)
          }
        } else {
          oops = 0.6
          streak = 0
          now.wait -= 3
          made = []
          saw(false)
          w.sound("splat")
          w.shout("That’s not what they said. Start again", true)
        }
      }
      for (let i = line.length - 1; i >= 0; i--) {
        const g = line[i],
          d = g.to - g.x,
          v =
            Math.sign(d) * min(Math.abs(d), (g.mood === "out" ? 3.4 : 4.6) * dt)
        g.x += v
        g.beat += Math.abs(v) * 2.2
        if (g.mood === "in" && Math.abs(d) < 0.1) g.mood = "wait"
        if (g.mood === "wait") {
          g.shown += dt
          if (!over) g.wait -= dt
          if (g.wait <= 0 && !over) {
            g.mood = "out"
            g.to = g.x > 0 ? 15 : -15
            walked++
            streak = 0
            saw(false, 2)
            w.sound("ouch")
            w.shout("They went to the next cart", true)
          }
        }
        const pace = Math.abs(v) > 0.001 ? 1 : 0
        stride(p, g.beat, pace, time + g.seed)
        p.x = X + g.x
        p.z = Z + 3
        p.y = p.floor = base
        p.yaw = pace
          ? d > 0
            ? PI / 2
            : -PI / 2
          : PI + sin(time * 0.7 + g.seed) * 0.15
        if (g.mood === "out" && g.shown === 2) p.swing[2] = p.swing[3] = 1.3
        if (g.mood === "wait" && g.wait < 4)
          p.swing[2] = 2.6 + sin(time * 14) * 0.3
        g.body.pose(p)
        if (g.mood === "out" && Math.abs(d) < 0.3) {
          g.body.show(false)
          line.splice(i, 1)
        }
      }
      if (!over && (left <= 0 || walked >= 4)) {
        over = 0.01
        w.sound("bells")
        w.done({
          score,
          text:
            walked >= 4
              ? "Word got round. The line is somewhere else now."
              : served > 17
                ? "Sold out by one. There are people who’ll think about that lunch in class."
                : "Not bad for a first shift. Your eyebrows will grow back.",
          rows: [
            ["Fed", String(served)],
            ["Best run", String(best)],
            ["Walked off", String(walked)],
          ],
        })
      }
      bowl.show(!!now)
      if (now)
        bowl.at(X, base + 1.55 + sin(hop * PI) * 0.25, Z + 0.5, time * 0.3)
      bits.draw(dt, -1e9, (put) => {
        if (now)
          made.forEach((m, i) => {
            for (let q = 0; q < 7; q++)
              put(
                X + sin(q * 2.4) * 0.28,
                base + 1.95 + i * 0.16,
                Z + 0.5 + cos(q * 2.4) * 0.28,
                0.2,
                MENU[i][m][1],
                0.6,
              )
          })
        for (const g of line) {
          if (g.mood !== "wait") continue
          const gx = X + g.x,
            y = base + 2.22,
            z = Z + 3,
            me = g === now,
            // Harder levels only say it once.
            say = edge() < 0.35 || g.shown < 5.5 - edge(2.6) || g.wait < 3
          g.order.forEach((o, i) => {
            const done = me && i < made.length
            for (let a = 0; a < 3; a++)
              for (let b = 0; b < 3; b++)
                put(
                  gx + (i - 1) * 0.62 + (a - 1) * 0.16,
                  y + 0.12 + b * 0.16,
                  z,
                  0.17,
                  done ? 0x3a3450 : say ? MENU[i][o][1] : 0x6a6480,
                  done ? 0.2 : 0.8,
                )
            if (me && i === made.length)
              for (let a = 0; a < 5; a++)
                put(
                  gx + (i - 1) * 0.62 + (a - 2) * 0.13,
                  y - 0.12,
                  z,
                  0.1,
                  0xffd04a,
                  1,
                )
          })
          const s = clamp(g.wait / g.full)
          for (let i = 0; i < 12; i++)
            if (i / 12 < s)
              put(
                gx - 0.8 + i * 0.145,
                y + 0.68,
                z,
                0.13,
                s > 0.5 ? 0x7ce0a0 : s > 0.25 ? 0xffd04a : 0xff5a4a,
                1,
              )
        }
      })
      aim(
        f,
        X,
        base + 2.85,
        Z - 4.2 - (k.aspect < 1 ? 1.8 : 0),
        X,
        base + 2.15,
        Z + 3,
        1,
      )
      f.fov = ease(f.fov, 50, 3, dt)
      f.big = String(score)
      f.small = over
        ? ""
        : now
          ? `${ASK[min(2, step)]} ${ceil(max(0, left))}s`
          : `${ceil(max(0, left))}s`
      f.picks = MENU[min(2, step)].map(([name, rgb]) => ({
        name,
        ink: "#" + rgb.toString(16).padStart(6, "0"),
      }))
      f.picked = -1
      probe.n = now ? now.order[step] : -1
      probe.to = null
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
