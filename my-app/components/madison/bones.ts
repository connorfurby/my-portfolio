import { edge, saw } from "./ladder"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  frame,
  type Field,
  type Sport,
} from "./play"
import { PLACE } from "./rooms"

// The dig table at the Geology Museum. A tray of sand with something very old in
// it, a brush that is safe and slow, and a hammer that is neither.
const { sin, min, max, exp, floor, round } = Math
export const N = 10
const S = 0.21
export const finds: [string, string[]][] = [
  [
    "a mastodon tooth",
    [".####.", "######", "######", "##.##.", "#..#..", "#..#.."],
  ],
  ["a rib", ["#.....", "##....", ".##...", "..##..", "...##.", "....##"]],
  ["a trilobite", ["..##..", ".####.", "######", ".####.", "######", "..##.."]],
  ["an ammonite", [".####.", "##..##", "#.##.#", "#.##.#", "##...#", ".####."]],
  ["a claw", ["....##", "...###", "..###.", ".###..", "###...", "##...."]],
  ["a leg bone", ["##..##", "######", "..##..", "..##..", "######", "##..##"]],
]
export function digging(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(46),
    [X0, Y0, Z0] = PLACE,
    CX = X0 - 3.6,
    Y = Y0 + 0.94,
    CZ = Z0 + 7.8,
    // Looked at from the door side, so left and right are the other way round.
    X = (i: number) => CX - (i - (N - 1) / 2) * S,
    Z = (j: number) => CZ - (j - (N - 1) / 2) * S,
    tray = kit.make([
      [0, -0.14, 0, N * S + 0.3, 0.14, N * S + 0.3, 0x6a4a38],
      ...[-1, 1].flatMap(
        (s): [number, number, number, number, number, number, number][] => [
          [
            s * (N * S + 0.18) * 0.5,
            -0.14,
            0,
            0.12,
            0.62,
            N * S + 0.3,
            0x8a5a40,
          ],
          [
            0,
            -0.14,
            s * (N * S + 0.18) * 0.5,
            N * S + 0.3,
            0.62,
            0.12,
            0x8a5a40,
          ],
        ],
      ),
    ]),
    brush = kit.make([
      [0, 0, 0, 0.2, 0.12, 0.08, 0xf6e6c4, 0.4],
      [0, 0.12, 0, 0.22, 0.08, 0.1, 0xc5203a, 0.3],
      [0, 0.2, 0, 0.07, 0.42, 0.06, 0xd8a868, 0.2],
    ]),
    hammer = kit.make([
      [0, 0, 0, 0.12, 0.14, 0.34, 0x8a90a4, 0.3],
      [0, 0.12, 0, 0.07, 0.46, 0.07, 0xc5203a, 0.2],
    ]),
    sand = kit.keep(e.swarm(420)),
    puff = kit.keep(dust(e, 160))
  tray.at(CX, Y, CZ)
  let deep: number[] = [],
    bone: boolean[] = [],
    rock: boolean[] = [],
    tint: number[] = [],
    which = 0,
    left = 60 - edge(15),
    score = 0,
    dug = 0,
    care = 3,
    x = 4.5,
    y = 4.5,
    tick = 0,
    swing = 0,
    done = 0,
    // Whether the tray is waiting for something new to be buried in it.
    bare = false,
    over = 0
  const lay = () => {
    which = floor(any(0, finds.length))
    const u = floor(any(0, N - 5)),
      v = floor(any(0, N - 5)),
      art = finds[which][1]
    deep = []
    bone = []
    rock = []
    tint = []
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        bone.push(art[j - v]?.[i - u] === "#")
        deep.push(Math.random() < 0.55 ? 2 : 1)
        rock.push(Math.random() < 0.1 + min(0.24, (dug + edge(6)) * 0.025))
        tint.push(floor(any(0, 3)))
      }
  }
  lay()
  const spray = (i: number, j: number, n: number, ink: number) => {
    for (let a = 0; a < n; a++)
      puff.add(
        X(i),
        Y + 0.3,
        Z(j),
        any(-1, 1),
        any(0.6, 2),
        any(-1, 1),
        ink,
        any(0.03, 0.07),
        0.5,
      )
  }
  const crack = () => {
    care--
    saw(false)
    score = max(0, score - 3)
    w.shout(care > 0 ? "That was bone" : "That was the last clean piece", true)
    w.sound("crash")
  }
  const hit = (i: number, j: number, hard: boolean) => {
    if (i < 0 || j < 0 || i >= N || j >= N) return
    const c = j * N + i
    if (deep[c] <= 0) {
      if (hard && bone[c]) crack()
      return
    }
    if (rock[c]) {
      if (!hard) return
      // The hammer takes the rock and nothing under it.
      rock[c] = false
      deep[c] = 1
      spray(i, j, 10, 0x8a90a4)
      return
    }
    if (hard && bone[c]) crack()
    deep[c] = hard ? 0 : deep[c] - 1
    spray(i, j, hard ? 6 : 3, 0xe0b878)
    if (!deep[c] && bone[c]) {
      score++
      w.sound("tick")
    }
  }
  return {
    frame(dt, time) {
      done = max(0, done - dt)
      swing = max(0, swing - dt * 4)
      if (bare && !done) {
        bare = false
        lay()
        x = y = 4.5
      }
      if (over) over += dt
      else if (!done) {
        left -= dt
        x = clamp(x + k.x * 5.4 * dt, 0, N - 1)
        y = clamp(y + k.y * 5.4 * dt, 0, N - 1)
        const i = round(x),
          j = round(y)
        tick -= dt
        if (k.main && tick <= 0) {
          tick = 0.13
          const c = j * N + i
          if (rock[c] && deep[c] > 0) {
            if (k.hits) w.shout("Rock. Use the hammer", true)
          } else if (deep[c] > 0) w.sound("swish")
          // A brush is wider than a grain of sand.
          hit(i, j, false)
          hit(i + (floor(time * 60) % 2 ? 1 : -1), j, false)
          hit(i, j + (floor(time * 60) % 2 ? 1 : -1), false)
        }
        if (k.hits2) {
          swing = 1
          w.sound("thud")
          hit(i, j, true)
        }
        if (bone.every((b, c) => !b || deep[c] <= 0)) {
          const got = 12 + floor(left / 6) + care * 2
          score += got
          dug++
          done = 2
          bare = true
          // Less time back for each one, so a good run still ends.
          left = min(75, left + max(3, 18 - edge(9) - dug * 1.5))
          saw(true, 4)
          w.shout(`It’s ${finds[which][0]}. +${got}`)
          w.sound("found")
          cheer(puff, CX, Y + 0.6, CZ, 36)
        }
        if (left <= 0 || care <= 0) {
          over = dt
          w.done({
            score,
            text:
              dug > 5
                ? "The museum would like to talk about a job."
                : dug > 2
                  ? "Steady hands. The curator relaxed after the second one."
                  : dug
                    ? "Out of the ground in one piece, more or less."
                    : "It has waited 12,000 years. It can wait a bit longer.",
            rows: [
              ["Finds", String(dug)],
              ["Clean pieces left", String(max(0, care))],
            ],
          })
        }
      }
      let n = 0
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const c = j * N + i,
            u = X(i),
            v = Z(j),
            up = bone[c] && done ? sin(min(1, 2 - done) * 1.57) * 0.3 : 0
          if (bone[c])
            sand.set(n++, u, Y + 0.06 + up, v, S * 0.96, 0xe4d2ae, 0.12)
          else if (deep[c] <= 0) sand.set(n++, u, Y - 0.02, v, S, 0x8a6444, 0.2)
          if (done && bone[c]) continue
          if (rock[c] && deep[c] > 0)
            sand.set(
              n++,
              u,
              Y + 0.2,
              v,
              S * 1.02,
              tint[c] ? 0x8a90a4 : 0x757b90,
              0.3,
            )
          else
            for (let l = 0; l < deep[c]; l++)
              sand.set(
                n++,
                u,
                Y + 0.1 + l * 0.08,
                v,
                S,
                [0xe8c488, 0xdcb478, 0xf0d098][(tint[c] + l) % 3],
                0.3,
              )
        }
      sand.draw(n)
      const i = round(x),
        j = round(y),
        top = Y + 0.24 + max(0, deep[j * N + i] ?? 0) * 0.08,
        rub = k.main && !done && !over ? sin(time * 34) * 0.06 : 0
      brush.at(X(x) + rub, swing > 0 ? -900 : top, Z(y), 0, 0.3, rub * 3)
      hammer.at(
        X(x),
        swing > 0 ? top + sin(swing * 3.1) * 0.24 : -900,
        Z(y),
        0,
        swing * 0.9,
      )
      puff.draw(dt, Y, (put) => {
        if (done || over) return
        const r = S * 0.52
        for (let a = 0; a < 4; a++)
          put(
            X(i) + (a % 2 ? r : -r),
            top - 0.06,
            Z(j) + (a > 1 ? r : -r),
            0.045,
            0xffffff,
            1,
          )
      })
      const tall = k.aspect < 1
      aim(
        f,
        CX,
        Y + (tall ? 5.3 : 2.7),
        CZ - (tall ? 2.4 : 1.6),
        CX,
        Y,
        CZ - (tall ? 0.7 : 0.1),
        1 - exp(-dt * 20),
      )
      f.big = String(score)
      f.small = `${Math.ceil(max(0, left))} s · ${"●".repeat(max(0, care))}${"○".repeat(3 - max(0, care))}`
      f.bar = over ? -1 : clamp(left / 75)
      f.lo = f.hi = 0
      f.main = over ? "" : "Brush"
      f.second = over ? "" : "Hammer"
      return f
    },
    drop() {
      kit.drop()
    },
  }
}
