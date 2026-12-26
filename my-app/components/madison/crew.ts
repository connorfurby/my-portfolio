import { held } from "./kitroom"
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
  ease,
  frame,
  mix,
  posed,
  type Field,
  type Sport,
} from "./play"
import { swell } from "./vessel"

// An eight, off the Porter Boathouse. In together, hold it through the water,
// out together. Everybody else follows the stroke seat, which is you.
const { sin, cos, abs, min, max, PI, exp, floor } = Math
export const START = -2280
const Z = -560,
  LONG = 420,
  LANE = 13,
  SEAT = 1.35,
  CARDINAL = 0xc5203a
const hull = (ink: number): Bit[] => [
  [0, -0.12, 0, 0.62, 0.36, 13, 0xfff6ec, 0.15],
  [0, 0.2, 0, 0.66, 0.08, 13, ink, 0.2],
  ...[1, -1].flatMap((s): Bit[] => [
    [0, -0.08, s * 7.2, 0.46, 0.3, 1.6, 0xfff6ec, 0.15],
    [0, -0.02, s * 8.5, 0.28, 0.22, 1.2, ink, 0.2],
    [0, 0.02, s * 9.4, 0.14, 0.14, 0.8, ink, 0.2],
  ]),
  // Riggers.
  ...Array.from({ length: 8 }, (_, i): Bit => [
    (i % 2 ? 1 : -1) * 0.62,
    0.36,
    -5 + i * SEAT + 0.3,
    0.8,
    0.05,
    0.05,
    0x8a8a9a,
  ]),
]
const oar = (s: number, ink: number, z = 0, mine = false): Bit[] => [
  [s * 1.05, 0, z, 3.4, 0.06, 0.06, 0xe8d8b8],
  ...(mine
    ? held("oar").map((b): Bit => {
        const q = [...b] as Bit
        q[0] = s * (2.95 + q[0])
        return q
      })
    : ([[s * 2.95, -0.12, z, 0.7, 0.3, 0.06, ink, 0.3]] as Bit[])),
]
// How well one half of a stroke was timed: how far from the mark, in seconds.
export const timed = (off: number) => clamp(1.12 - abs(off) * 3.4, 0.05, 1)
// How long the slide forward takes, and how long the pull through the water.
export const rhythm = (rate: number) => ({
  slide: mix(1.12, 0.72, rate),
  pull: mix(0.78, 0.56, rate),
})
export const rivalV = (heat: number, i: number) => 4.4 + heat * 0.24 + i * 0.16
export function eights(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(48),
    mine = {
      boat: kit.make(hull(CARDINAL)),
      oars: Array.from({ length: 8 }, (_, i) =>
        kit.make(oar(i % 2 ? 1 : -1, CARDINAL, 0, true)),
      ),
      crew: Array.from({ length: 9 }, (_, i) =>
        kit.figure(
          i === 0
            ? w.body
            : person({
                ...outfit(i * 7 + 3),
                coat: CARDINAL,
                trim: 0xfff6ec,
                pants: 0x2a2440,
                hat: i === 8 ? 0xfff6ec : undefined,
                bobble: undefined,
                pack: undefined,
                scarf: undefined,
              }),
        ),
      ),
    },
    others = [0x2f74c0, 0x3f8a5a].map((ink, i) => ({
      boat: kit.make([
        ...hull(ink),
        // Close enough, from a lane away.
        ...Array.from({ length: 9 }, (_, j): Bit[] => {
          const o = outfit(i * 30 + j * 5 + 1),
            z = -5 - (j === 8 ? SEAT : 0) + (j === 8 ? 0 : j * SEAT)
          return [
            [0, 0.3, z, 0.6, 0.72, 0.36, ink],
            [0, 1.06, z, 0.5, 0.46, 0.46, o.skin],
            [0, 1.5, z, 0.54, 0.14, 0.5, o.hair],
            [0, 0.26, z - 0.5, 0.5, 0.24, 0.9, 0x2a2440],
          ]
        }).flat(),
      ]),
      oars: kit.make(
        Array.from({ length: 8 }, (_, j) =>
          oar(j % 2 ? 1 : -1, ink, -5 + j * SEAT),
        ).flat(),
      ),
      d: 0,
      v: 0,
      beat: i * 0.4,
    })),
    buoys = kit.make(
      Array.from({ length: 22 }, (_, i) =>
        [-1.5, -0.5, 0.5, 1.5].map((l): Bit => [
          i * 20,
          -0.1,
          l * LANE,
          0.5,
          0.5,
          0.5,
          i % 5 ? 0xffd04a : CARDINAL,
          0.5,
        ]),
      ).flat(),
    ),
    line = kit.make([
      ...[-1.5, 1.5].flatMap((l): Bit[] => [
        [0, -0.2, l * LANE, 0.3, 5, 0.3, 0xfff6ec],
        [0, 4.4, l * LANE + 0.8, 0.1, 1.1, 1.6, CARDINAL, 0.6],
      ]),
      ...Array.from({ length: 13 }, (_, i): Bit => [
        0,
        4.2,
        (i - 6) * 3.1,
        0.1,
        0.5,
        2.4,
        i % 2 ? CARDINAL : 0xfff6ec,
        0.5,
      ]),
    ]),
    foam = kit.keep(dust(e, 240, 60)),
    p = posed(0.86)
  buoys.at(START, 0, Z)
  line.at(START + LONG, 0, Z)
  let phase: "ready" | "row" | "in" | "over" = "ready",
    t = 0,
    heat = 0,
    d = 0,
    v = 0,
    off = 0,
    way = 0,
    // Forward up the slide, or pulling. How long it has been.
    pull = false,
    c = 0,
    catch_ = 0.6,
    rate = 0.3,
    wind = 1,
    clean = 0,
    best = 0,
    score = 0,
    race = 0,
    quick = 999,
    wins = 0,
    said = 9,
    told = false,
    reach = 0,
    word = 0
  const line_up = () => {
    phase = "ready"
    t = d = v = off = way = c = race = 0
    pull = false
    wind = 1
    clean = 0
    said = 9
    others.forEach((o) => (o.d = o.v = 0))
  }
  line_up()
  const blades = (n: number, up: number) => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < n; j++)
        foam.add(
          START + d - 5 + i * SEAT + any(-0.3, 0.3),
          0.1,
          Z + off + (i % 2 ? 1 : -1) * 2.7 + any(-0.4, 0.4),
          any(-1.6, 0.4),
          any(0.4, up),
          any(-0.8, 0.8),
          0xe8f6ff,
          any(0.1, 0.2),
          any(0.3, 0.7),
        )
  }
  return {
    frame(dt, time) {
      t += dt
      word = max(0, word - dt)
      const go = rhythm(rate)
      if (phase === "ready") {
        const n = 3 - floor(t / 0.8)
        if (n < said && n > 0) {
          said = n
          w.shout(
            n === 3
              ? ["Heat", "Semifinal", "Grand final"][heat]
              : n === 2
                ? "Attention"
                : "Row",
          )
          w.sound("tick")
        }
        if (n <= 0) {
          phase = "row"
          t = 0
          v = 1.6
          w.sound("horn")
        }
      }
      if (phase === "row") {
        race += dt
        c += dt
        rate = ease(rate, clamp(0.35 + k.y * 0.65), 2, dt)
        if (!pull) {
          if (k.hits) {
            catch_ = timed(c - go.slide)
            if (catch_ < 0.35 && word <= 0) {
              w.shout(c < go.slide ? "Early" : "Late", true)
              word = 1
            }
            pull = true
            c = 0
            blades(catch_ > 0.8 ? 1 : 3, catch_ > 0.8 ? 1.2 : 2.8)
            w.sound(catch_ > 0.8 ? "swish" : "splash")
          } else if (c > go.slide * 2.6) c = go.slide * 0.6
        } else if (k.lets || !k.main || c > go.pull * 1.9) {
          const end = timed(c - go.pull),
            q = catch_ * 0.55 + end * 0.45
          v += 1.42 * q * (0.86 + rate * 0.24) * (0.55 + wind * 0.45)
          wind = clamp(
            wind -
              0.012 * (twisted("heavy") ? 2.2 : 1) -
              max(0, rate - 0.45) * 0.075 +
              (rate < 0.3 ? 0.03 : 0),
          )
          if (q > 0.82) {
            clean++
            best = max(best, clean)
            v += 0.05
            if (clean % 8 === 0) {
              w.shout(`${clean} together`)
              w.sound("coin")
            }
          } else {
            if (end < 0.2 && word <= 0) {
              w.shout("Caught a crab", true)
              word = 1.4
              v *= 0.82
              w.sound("splash")
              blades(4, 3.4)
            }
            clean = 0
          }
          blades(1, 1.4)
          pull = false
          c = 0
        }
        way = ease(way, k.x * 0.09, 2.2, dt)
        off += (sin(way) * v + sin(time * 0.31) * 0.12) * dt
        if (abs(off) > LANE / 2 - 2.6) {
          off = clamp(off, -LANE / 2 + 2.6, LANE / 2 - 2.6)
          v -= v * 0.7 * dt
          if (word <= 0) {
            w.shout("Mind the buoys", true)
            word = 2
          }
        }
        others.forEach((o, i) => {
          const lead = o.d - d,
            want =
              rivalV(heat + edge(4.5), i) *
              (1 + sin(race * 0.4 + i * 2) * 0.03 - clamp(lead / 50, -0.1, 0.1))
          o.v = ease(o.v, race < 8 ? want * 1.03 : want, 0.8, dt)
          o.d += o.v * dt
          o.beat += dt / 1.55
        })
        if (d >= LONG || race > 170) {
          phase = "in"
          t = 0
          const place = others.filter((o) => o.d >= d).length,
            got =
              [100, 45, 15][place] +
              max(0, floor((110 - race) * 2)) +
              min(30, best)
          score += got
          quick = min(quick, race)
          if (!place) wins++
          saw(!place, 3)
          w.shout(`${["First", "Second", "Third"][place]} +${got}`, place > 0)
          w.sound(place ? "coin" : "roar")
          if (!place) cheer(foam, START + d, 3, Z + off, 60)
          if (place || heat === 2) phase = "over"
        }
      }
      if (phase === "in" && t > 3) {
        heat++
        line_up()
      }
      if (phase === "over" && t > 1.8 && !told) {
        told = true
        w.done({
          score,
          text:
            wins === 3
              ? "A clean sweep. They throw the cox in for that."
              : wins
                ? "Into the next round, with blisters to show for it."
                : "Everyone rows badly before breakfast.",
          rows: [
            ["Races won", String(wins)],
            ["Best time", quick < 900 ? quick.toFixed(1) + " s" : "None"],
            ["Strokes together", String(best)],
          ],
        })
      }
      v = max(0, v - (0.024 * v * v + 0.03 * v) * dt * (pull ? 0.9 : 1))
      d += v * cos(way) * dt
      // 0 all the way forward, 1 at the finish.
      const want = pull
        ? min(1, c / go.pull)
        : phase === "row"
          ? 1 - min(1, c / go.slide)
          : 0.5
      reach = ease(reach, want, 26, dt)
      const x = START + d,
        z = Z + off,
        y = swell(x, z, time, 0.35) + 0.12,
        yaw = PI / 2 - way,
        fx = sin(yaw),
        fz = cos(yaw)
      mine.boat.at(x, y, z, yaw)
      const wet = pull && phase === "row"
      mine.oars.forEach((o, i) => {
        const s = i % 2 ? 1 : -1,
          a = -5 + i * SEAT + 0.3,
          turn = mix(0.72, -0.62, reach) * s
        o.at(
          x + fx * a + fz * s * 0.95,
          y + 0.46 + (wet ? -0.16 : 0.08),
          z + fz * a - fx * s * 0.95,
          yaw - turn,
        )
      })
      mine.crew.forEach((m, i) => {
        const cox = i === 8,
          a =
            (cox ? -5 - SEAT * 1.25 : -5 + i * SEAT) -
            (cox ? 0 : mix(-0.05, 0.42, reach) - 0.42)
        p.x = x + fx * a
        p.z = z + fz * a
        p.y = y - 0.5
        // Everyone but the cox goes backward.
        p.yaw = cox ? yaw : yaw + PI
        p.pitch = cox ? 0.05 : mix(0.42, -0.36, reach)
        p.roll = 0
        const arm = cox ? 0.6 : mix(1.75, 1.05, reach)
        p.swing[2] = p.swing[3] = arm
        p.side[2] = 0.16
        p.side[3] = -0.16
        p.swing[4] = p.swing[5] = cox ? 1.45 : mix(1.95, 1.45, reach)
        p.side[4] = -0.05
        p.side[5] = 0.05
        p.floor = y
        m.pose(p)
      })
      others.forEach((o, i) => {
        const u = START + o.d,
          l = Z + (i ? LANE : -LANE),
          b = swell(u, l, time, 0.35) + 0.12,
          s = sin(o.beat * PI * 2)
        o.boat.at(u, b, l, PI / 2)
        o.oars.at(
          u + s * 0.8,
          b + 0.46 + (cos(o.beat * PI * 2) < 0 ? -0.14 : 0.1),
          l,
          PI / 2,
        )
        if (v > 1 && Math.random() < dt * 16)
          foam.add(
            u - 9,
            0.1,
            l + any(-0.6, 0.6),
            any(-1, 0),
            any(0.2, 0.8),
            any(-0.4, 0.4),
            0xe8f6ff,
            0.16,
            0.8,
          )
      })
      if (v > 1 && Math.random() < dt * 30)
        foam.add(
          x - 9.4,
          0.08,
          z + any(-0.5, 0.5),
          any(-1, 0),
          any(0.2, 0.7),
          any(-0.4, 0.4),
          0xe8f6ff,
          0.16,
          0.9,
        )
      foam.draw(dt, 0.03)
      const tall = k.aspect < 1
      aim(
        f,
        x - (tall ? 19 : 15.5),
        tall ? 7.4 : 5.2,
        z + (tall ? 3.4 : 5.6),
        x + 3.5,
        0.7,
        z,
        1 - exp(-dt * 6),
      )
      const place = 1 + others.filter((o) => o.d > d).length
      f.big = ["", "1st", "2nd", "3rd"][place]
      f.small = `${max(0, floor(LONG - d))} m · ${["Heat", "Semifinal", "Final"][heat]} · Wind ${"●".repeat(Math.ceil(wind * 4))}${"○".repeat(4 - Math.ceil(wind * 4))}`
      const span = pull ? go.pull : go.slide
      f.bar = phase === "row" ? clamp(c / (span * 1.4)) : -1
      f.lo = (span - 0.09) / (span * 1.4)
      f.hi = (span + 0.09) / (span * 1.4)
      f.main = phase === "row" ? (pull ? "Let go" : "Hold") : ""
      return f
    },
    drop() {
      kit.drop()
    },
  }
}
