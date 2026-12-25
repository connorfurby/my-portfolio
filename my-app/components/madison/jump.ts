import { edge, playing, saw, twisted } from "./ladder"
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
  mix,
  posed,
  stride,
  type Field,
  type Sport,
} from "./play"

// The break before the fourth quarter. Beats come down three lanes: a clap for
// each hand and a jump for both feet. The section is only as loud as you are.
const { sin, cos, abs, min, max, PI, exp, floor } = Math
export const SPOT: [number, number] = [-2322, 503]
const [X, Z] = SPOT,
  GAP = 1.15,
  // How far off a beat is when it first shows, in beats.
  SEEN = 4.2,
  LONG = 13
export type Beat = { at: number; lane: 0 | 1 | 2; done: number }
// A song: sixteenths in bars of four, busier every verse. Always the same for
// the same seed, so a level can be learned.
export function write(seed: number, busy: number, bars: number): Beat[] {
  let s = seed * 7919 + 13
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    out: Beat[] = []
  let phrase: [number, 0 | 1 | 2][] = []
  for (let b = 0; b < bars; b++) {
    const heat = min(1, busy + (b / bars) * 0.35)
    // Two bars at a time come round again, the way songs do.
    if (b % 4 === 0 || (b % 4 === 2 && r() < 0.6)) {
      phrase = []
      for (let q = 0; q < 8; q++) {
        const on = q % 2 === 0,
          want =
            q === 0 || q === 4 ? 0.95 : on ? 0.45 + heat * 0.5 : heat * 0.55
        if (r() > want) continue
        // Feet on the one, hands on everything else.
        const lane =
          q % 4 === 0 && r() < 0.7 ? 1 : ((r() < 0.5 ? 0 : 2) as 0 | 2)
        phrase.push([q / 2, lane])
        if (heat > 0.75 && on && r() < 0.18)
          phrase.push([q / 2, lane === 1 ? 0 : ((2 - lane) as 0 | 2)])
      }
    }
    phrase.forEach(([q, lane]) =>
      out.push({ at: 4 + b * 4 + q, lane, done: 0 }),
    )
  }
  return out
}
const inks = [0x7addd6, 0xffd04a, 0xfb829c],
  tile = (ink: number, wide: number): Bit[] => [
    [0, 0, 0, wide, 0.12, 0.42, ink, 1],
    [0, 0.1, 0, wide * 0.7, 0.05, 0.22, 0xfff6ec, 1],
  ],
  // The numbers in between are how long each verse lasts.
  BARS = 26
export function jumpAround(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(50),
    gy = g.low(X, Z) ?? e.height(X, Z) + 0.6,
    lv = edge(1),
    pace = (mix(1.75, 2.75, lv) * (twisted("quick") ? 1.12 : 1)) as number,
    song = write(playing(), mix(0.12, 0.72, lv), BARS),
    end = song[song.length - 1].at + 3,
    tiles = inks.map((ink) =>
      Array.from({ length: 12 }, () => kit.make(tile(ink, GAP * 0.8))),
    ),
    pads = inks.map((ink) =>
      kit.make([
        [0, 0, 0, GAP * 0.92, 0.06, 0.62, 0x2a2440, 0.2],
        [0, 0.05, 0, GAP * 0.74, 0.03, 0.44, ink, 0.45],
      ]),
    ),
    me = kit.figure(w.body),
    friends = Array.from({ length: 16 }, (_, i) =>
      kit.figure(
        person({
          ...outfit(i * 11 + 5),
          coat: i % 2 ? 0xc5203a : 0xfff6ec,
          trim: i % 2 ? 0xfff6ec : 0xc5203a,
          pack: undefined,
        }),
      ),
    ),
    bits = kit.keep(dust(e, 200, 40)),
    p = posed(0.92),
    good = mix(0.17, 0.095, lv) * (twisted("small") ? 0.8 : 1)
  e.empty([X - 14, X + 14, Z - 24, Z + 12])
  let t = -1,
    over = false,
    score = 0,
    run = 0,
    best = 0,
    clean = 0,
    hits = 0,
    // How much of the stadium is up. Empty and it is over.
    up = 0.7,
    last = -9,
    beat_ = -9,
    hop = 0,
    clapL = 0,
    clapR = 0
  const flash = [0, 0, 0],
    miss = (n = 1) => {
      run = 0
      up = max(0, up - n * mix(0.028, 0.07, lv) * (twisted("heavy") ? 1.4 : 1))
    }
  const press = (lane: 0 | 1 | 2) => {
    flash[lane] = 1
    if (lane === 1) hop = 1
    else if (lane === 0) clapL = 1
    else clapR = 1
    let near: Beat | null = null
    for (const b of song)
      if (
        b.lane === lane &&
        !b.done &&
        (!near || abs(b.at - t) < abs(near.at - t))
      )
        near = b
    const off = near ? abs(near.at - t) / pace : 9
    if (!near || off > good * 1.7) {
      w.sound("tick")
      return miss(0.5)
    }
    near.done = 1
    hits++
    run++
    best = max(best, run)
    const sharp = off < good * 0.5
    if (sharp) clean++
    score += (sharp ? 3 : off < good ? 2 : 1) * (1 + floor(min(run, 40) / 10))
    up = min(1, up + (sharp ? 0.022 : 0.012))
    w.sound(lane === 1 ? "thump" : "tock")
    if (sharp)
      for (let i = 0; i < 6; i++)
        bits.add(
          X + (lane - 1) * GAP,
          gy + 0.3,
          Z - 1.2,
          any(-2, 2),
          any(2, 5),
          any(-1, 1),
          inks[lane],
          0.1,
          0.5,
        )
    if (run && run % 25 === 0) {
      w.shout(`${run} in a row`)
      w.sound("roar")
      cheer(bits, X, gy + 2, Z - 3, 40)
    }
  }
  return {
    frame(dt, time) {
      if (!over) t += dt * pace
      // The beat itself: a kick on the one and three, a hat on the rest.
      const now = floor(t)
      if (now !== beat_ && !over && t < end) {
        beat_ = now
        w.sound(now % 2 ? "tick" : "boom")
        if (now < 4 && now >= 0) w.shout(["Four", "Three", "Two", "Jump"][now])
        else if (now === 4) w.shout("")
      }
      if (!over && t > 2) {
        if (k.hitsL) press(0)
        if (k.hits) press(2)
        if (k.hits2) press(1)
      }
      let late = 0
      for (const b of song)
        if (!b.done && b.at < t - good * 1.7 * pace) {
          b.done = -1
          late++
        }
      if (late) miss(late)
      if (late && t - last > 6) {
        last = t
        w.sound("gasp")
      }
      if (!over && (t > end || up <= 0)) {
        over = true
        const all = t > end
        saw(all, 1)
        if (all) cheer(bits, X, gy + 3, Z - 4, 90)
        w.sound(all ? "roar" : "gasp")
        w.done({
          score,
          text: all
            ? hits / song.length > 0.9
              ? "They felt that at the seismograph in Weeks Hall."
              : "The upper deck was moving. That’s normal. Probably."
            : "The section sat down. It happens to everybody once.",
          rows: [
            ["On the beat", `${hits} of ${song.length}`],
            ["Dead on", String(clean)],
            ["Longest run", String(best)],
          ],
        })
      }
      if (floor(t * 2) % 3 === 0) saw(up > 0.6, dt * 0.4)
      // ----------------------------------------------------------- drawing
      hop *= exp(-dt * 6)
      clapL *= exp(-dt * 7)
      clapR *= exp(-dt * 7)
      const wave = abs(sin(t * PI * 0.5)),
        wild_ = over && up > 0 ? 1 : up
      const used = [0, 0, 0]
      for (const b of song) {
        const d = b.at - t
        if (b.done > 0 || d > SEEN * (twisted("dark") ? 0.6 : 1) || d < -0.6)
          continue
        const s = tiles[b.lane][used[b.lane]]
        if (!s) continue
        used[b.lane]++
        s.show(true)
        s.at(
          X + (b.lane - 1) * GAP,
          gy + 0.1 + (b.done < 0 ? -0.05 : 0),
          Z - 1.2 - (d / SEEN) * LONG,
          0,
          0,
          0,
          b.done < 0 ? 0.6 : 1,
        )
      }
      tiles.forEach((row, i) =>
        row.forEach((s, j) => j >= used[i] && s.show(false)),
      )
      pads.forEach((s, i) => {
        flash[i] *= exp(-dt * 9)
        s.at(
          X + (i - 1) * GAP,
          gy + 0.04,
          Z - 1.2,
          0,
          0,
          0,
          1 + flash[i] * 0.28,
        )
      })
      stride(p, 0, 0, time)
      p.x = X
      p.z = Z + 2.5
      p.y = gy + sin(min(1, hop) * PI) * 0.75
      p.floor = gy
      p.yaw = PI
      p.swing[2] = 2.2 - clapL * 1.3
      p.swing[3] = 2.2 - clapR * 1.3
      p.side[2] = -0.3 + clapL * 0.9
      p.side[3] = 0.3 - clapR * 0.9
      me.pose(p)
      friends.forEach((m, i) => {
        const side = i % 2 ? 1 : -1,
          row = i >> 1,
          mood = clamp(wild_ * 1.5 - (i % 5) * 0.13),
          j = abs(sin(t * PI * 0.5 + (i % 3) * 0.12)) * 0.65 * mood
        stride(p, 0, 0, time + i)
        p.x = X + side * (3.5 + (row % 2) * 1.2 + (i % 3) * 0.2)
        p.z = Z + 0.6 - row * 1.75
        p.y = gy + j
        p.floor = gy
        p.yaw = side > 0 ? -PI / 2 - 0.5 : PI / 2 + 0.5
        p.swing[2] = p.swing[3] = mood * 2.7
        p.side[2] = -0.25
        p.side[3] = 0.25
        m.pose(p)
      })
      bits.draw(dt, gy, (put) => {
        // A lit edge down each side, brighter the louder it is.
        for (let i = 0; i < 16; i++)
          for (const s of [-1, 1])
            put(
              X + s * GAP * 1.62,
              gy + 0.06,
              Z - 0.6 - i * 0.86,
              0.12 + wave * 0.08 * wild_,
              i / 16 < up ? 0xffd04a : 0x4a3d80,
              1,
            )
      })
      const tall = k.aspect < 1,
        shake = wave * 0.05 * wild_
      aim(
        f,
        X + sin(time * 0.3) * 0.3,
        gy + (tall ? 6.6 : 5.6) + shake,
        Z + (tall ? 8.4 : 6.8),
        X,
        gy + (tall ? 0 : 0.6) + shake,
        Z - (tall ? 5 : 5.5),
        1 - exp(-dt * 6),
      )
      f.big = String(score)
      f.small =
        run > 3
          ? `${run} in a row`
          : up < 0.25
            ? "They’re sitting down"
            : "Jump around"
      f.bar = up
      f.lo = f.hi = 0
      f.main = "Clap"
      f.second = "Jump"
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
void cos
