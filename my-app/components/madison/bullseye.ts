import type { Bit, Prop } from "./engine"
import { edge, saw, twisted } from "./ladder"
import { athlete, cue, inks, setup } from "./meet"
import {
  aim,
  any,
  cheer,
  clamp,
  ease,
  mix,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"

// Things thrown or shot at a round target: archery, axes and darts. The sight never
// quite stops moving. Holding steadies it, and holding too long doesn't. What differs
// is in the rules at the bottom.
const { sin, cos, min, max, abs, PI, hypot, floor, atan2, random, exp } = Math
type Rules = {
  title: string
  // Where whoever is up stands, and which way the target is.
  at: [number, number]
  yaw: number
  // How far off it is each round, and how high its middle.
  ranges: number[]
  high: number
  // Goes at each round.
  shots: number
  // Half as wide as the whole face, and how it's painted.
  face: number
  cells: number
  ink(x: number, y: number): number | null
  worth(x: number, y: number, call: number): { n: number; say: string }
  // What to aim at, if somebody calls it.
  call?(round: number): { n: number; say: string; x: number; y: number }
  // Metres a second, how long to steady, how long before the shakes, and how much
  // it wanders at that point, as a share of the face.
  speed: number
  steady: number
  shakes: number
  sway: number
  // Wind matters, as metres pushed for each metre a second at 70 metres.
  wind?: boolean
  // It turns over on the way, and has to arrive the right way round.
  spins?: boolean
  dart: Bit[]
  tool?: Bit[]
  back(far: number): Bit[]
  verb: string
  top: number
  words: [string, string, string]
}
const paint = (
  R: Pick<Rules, "face" | "cells" | "ink">,
  deep: number,
): Bit[] => {
  const s = (R.face * 2) / R.cells,
    out: Bit[] = []
  // Runs of one color are one box.
  for (let j = 0; j < R.cells; j++) {
    const y = R.face - (j + 0.5) * s
    let from = 0,
      was: number | null = null
    for (let i = 0; i <= R.cells; i++) {
      const c = i < R.cells ? R.ink(-R.face + (i + 0.5) * s, y) : (null as null)
      if (c === was) continue
      if (was !== null)
        out.push([
          -R.face + ((from + i) / 2) * s,
          y - s / 2,
          0,
          (i - from) * s,
          s,
          deep,
          was,
          0.25,
        ])
      from = i
      was = c
    }
  }
  return out
}
const bullseye =
  (R: Rules) =>
  (w: Field): Sport => {
    const { hands: k, engine: e } = w,
      s = setup(w, 40, 160, 120),
      { f, bits, kit } = s,
      lv = edge(1),
      C = cos(R.yaw),
      S = sin(R.yaw),
      // u is off to the right, v is toward the target.
      X = (u: number, v: number) => R.at[0] - u * C + v * S,
      Z = (u: number, v: number) => R.at[1] + u * S + v * C,
      low = (u: number, v: number) =>
        w.ground.low(X(u, v), Z(u, v)) ?? e.height(X(u, v), Z(u, v)),
      home = low(0, 0),
      put = (p: Prop, u: number, y: number, v: number, yaw = 0, pitch = 0) =>
        p.at(X(u, v), y, Z(u, v), R.yaw + PI + yaw, pitch),
      mine = kit.figure(w.body),
      tool = R.tool ? kit.make(R.tool) : null,
      watching = [0, 1, 2].map((i) =>
        kit.figure(athlete(300 + i * 9, inks[(i + 2) % 8])),
      ),
      boards = R.ranges.map((far) => {
        const p = kit.make([
          ...paint(R, 0.1),
          ...R.back(far).map(
            (q): Bit => [q[0], q[1], -q[2], ...q.slice(3)] as unknown as Bit,
          ),
        ])
        return { p, far, y: low(0, far) + R.high }
      }),
      stuck: { p: Prop; r: number }[] = [],
      sent = kit.make(R.dart)
    e.empty([
      min(X(-7, -4), X(7, 90), X(7, -4), X(-7, 90)),
      max(X(-7, -4), X(7, 90), X(7, -4), X(-7, 90)),
      min(Z(-7, -4), Z(7, 90), Z(7, -4), Z(-7, 90)),
      max(Z(-7, -4), Z(7, 90), Z(7, -4), Z(-7, 90)),
    ])
    const phase = random() * 9
    let round = 0,
      shot = 0,
      total = 0,
      best = 0,
      bulls = 0,
      state: "up" | "draw" | "fly" | "look" | "over" = "up",
      t = 0,
      // The sight, in metres on the target.
      ax = 0,
      ay = 0,
      held = 0,
      spin = 0,
      gust = 0,
      blow = 0,
      hit = [0, 0, 0],
      from = [0, 0, 0],
      land = [0, 0],
      clunk = false,
      told = false,
      eye = 0
    const board = () => boards[round],
      call = () => R.call?.(round) ?? null,
      blowing = () => {
        gust = R.wind
          ? any(-1, 1) * mix(1.5, 6, lv) * (twisted("wind") ? 1.4 : 1)
          : 0
      }
    const setRound = () => {
      boards.forEach((b, i) => {
        b.p.show(i === round)
        put(b.p, 0, b.y, b.far)
      })
      stuck.forEach((q) => q.p.show(q.r === round))
      ax = any(-0.6, 0.6) * R.face
      ay = any(-0.4, 0.6) * R.face
      blowing()
      const c = call()
      w.shout(c ? c.say : `${R.title}, ${R.ranges[round]} m`)
    }
    setRound()
    const wander = (time: number): [number, number] => {
      const a =
        R.sway *
        R.face *
        mix(0.95, 2.3, lv) *
        (state === "draw"
          ? max(0.32, 1.25 - held / R.steady) + max(0, held - R.shakes) * 0.9
          : 1.25)
      return [
        (sin(time * 1.7 + phase) + sin(time * 2.9 + phase * 2) * 0.5) * a,
        (cos(time * 1.3 + phase) + sin(time * 3.7 + phase) * 0.4) * a,
      ]
    }
    const loose = (time: number) => {
      const [dx, dy] = wander(time),
        b = board(),
        far = b.far,
        // Let go early and it falls short.
        full = R.spins ? 1 : clamp(held / (R.steady * 0.6)),
        drift = R.wind ? gust * (far / 70) ** 2 * 0.17 * (R.face / 0.61) : 0
      land = [ax + dx + drift, ay + dy - (1 - full) * R.face * (2 + far / 12)]
      clunk = false
      if (R.spins) {
        // The bar goes up and down: it has to leave in the green.
        const off = abs(spin - 0.62)
        clunk = off > mix(0.17, 0.09, lv)
        land[1] -= max(0, off - 0.05) * R.face * 1.2
      }
      from = [X(0.35, 0.5), home + 1.5, Z(0.35, 0.5)]
      hit = [X(land[0], far - 0.06), b.y + land[1], Z(land[0], far - 0.06)]
      state = "fly"
      t = 0
      sent.show(true)
      w.sound(R.wind ? "launcher" : "swish")
    }
    const arrive = () => {
      const [x, y] = land,
        on = hypot(x, y) < R.face * 1.02 && R.ink(x * 0.98, y * 0.98) !== null,
        got = clunk || !on ? { n: 0, say: "" } : R.worth(x, y, call()?.n ?? 0)
      state = "look"
      t = 0
      if (!clunk && (on || hypot(x, y) < R.face * 1.5)) {
        const p = kit.make(R.dart)
        stuck.push({ p, r: round })
        p.at(hit[0], hit[1], hit[2], R.yaw, 0)
      }
      total += got.n
      best = max(best, got.n)
      if (got.n >= R.top) {
        bulls++
        cheer(bits, hit[0], hit[1], hit[2], 34)
        w.sound("all")
      } else w.sound(clunk ? "crash" : got.n ? "thud" : "hush")
      saw(got.n > 0, got.n >= R.top ? 2 : 1)
      w.shout(
        clunk
          ? "Handle first"
          : got.n
            ? got.say || String(got.n)
            : on
              ? "Not the one"
              : "Missed it",
        !got.n,
      )
      for (let i = 0; i < 8; i++)
        bits.add(
          hit[0],
          hit[1],
          hit[2],
          any(-1, 1),
          any(0, 2),
          any(-1, 1),
          clunk ? 0xffd04a : 0xe0b880,
          0.05,
          0.7,
        )
    }
    return {
      frame(dt, time) {
        t += dt
        const b = board(),
          far = b.far,
          fine = state === "draw" ? 0.45 : 1
        blow = ease(blow, gust + sin(time * 0.7) * abs(gust) * 0.12, 2, dt)
        if (state === "up" || state === "draw") {
          const v = R.face * 1.5 * fine
          ax = clamp(
            ax + k.x * dt * v + k.dx * R.face * 3,
            -R.face * 1.6,
            R.face * 1.6,
          )
          ay = clamp(
            ay + k.y * dt * v - k.dy * R.face * 3,
            -R.face * 1.6,
            R.face * 1.6,
          )
        }
        if (state === "up") {
          if (k.hits && t > 0.25) {
            state = "draw"
            held = 0
            spin = 0
            w.sound(R.wind ? "tick" : "grab")
          }
        } else if (state === "draw") {
          held += dt
          // Up and back down, quicker the better they are supposed to be.
          const p = held * mix(0.72, 1.15, lv) * (twisted("quick") ? 1.2 : 1)
          spin = 1 - abs(((p + 1) % 2) - 1)
          if (!k.main) loose(time)
        } else if (state === "fly") {
          const q = min(1, (t * R.speed) / far),
            arc = (far / R.speed) ** 2 * 1.2
          sent.at(
            mix(from[0], hit[0], q),
            mix(from[1], hit[1], q) + sin(q * PI) * arc,
            mix(from[2], hit[2], q),
            R.yaw,
            R.spins ? -t * 14 : -cos(q * PI) * arc * 0.12,
          )
          if (q >= 1) {
            sent.show(false)
            arrive()
          }
        } else if (state === "look" && t > (R.wind ? 1.5 : 1.15)) {
          shot++
          state = "up"
          t = 0
          if (shot >= R.shots) {
            shot = 0
            round++
            if (round >= R.ranges.length) {
              round = R.ranges.length - 1
              state = "over"
            } else setRound()
          } else blowing()
        }
        if (state === "over" && !told) {
          told = true
          const most = R.ranges.length * R.shots * R.top
          w.done({
            score: total,
            text: R.words[total > most * 0.75 ? 0 : total > most * 0.4 ? 1 : 2],
            rows: [
              ["Best single", String(best)],
              [R.wind ? "Golds" : "Dead center", String(bulls)],
            ],
          })
        }
        // ---------------------------------------------------------------- them
        const drawn = state === "draw" ? clamp(held / R.steady) : 0
        s.pose(
          mine,
          X(0, 0),
          home,
          Z(0, 0),
          R.yaw - (R.wind ? 0.5 : 0.1),
          0,
          0,
          time,
          {
            arm: R.spins
              ? state === "draw"
                ? 0.4 + spin * 0.6
                : 0
              : drawn * 0.7,
            hold: R.wind || state === "draw" ? 0.9 : 0.3,
            pitch: 0,
          },
        )
        mine.show(eye < 0.12)
        if (tool) tool.at(X(-0.34, 0.62), home + 1.26, Z(-0.34, 0.62), R.yaw)
        watching.forEach((q, i) => {
          const u = 2.6 + i * 0.9,
            v = -0.6 - (i % 2) * 0.5
          s.pose(
            q,
            X(u, v),
            low(u, v),
            Z(u, v),
            R.yaw + 0.5,
            time + i,
            0,
            time,
            {
              wave: state === "look" && best >= R.top && t < 1.4 ? 1 : 0,
            },
          )
        })
        // ----------------------------------------------------------- the camera
        // Up behind the sight as it's drawn.
        eye = ease(eye, state === "draw" ? 1 : 0, 7, dt)
        const [wx, wy] = wander(time),
          close = state === "look" && t < 1.4,
          sx = ax + wx,
          sy = ay + wy,
          near = max(1.5, far * 0.06 + R.face * 2.2)
        if (close)
          aim(
            f,
            X(land[0] * 0.4 - R.face * 0.6, far - near),
            b.y + R.face * 0.35,
            Z(land[0] * 0.4 - R.face * 0.6, far - near),
            X(land[0] * 0.5, far),
            b.y + land[1] * 0.5,
            Z(land[0] * 0.5, far),
            1 - exp(-dt * 9) || 1,
          )
        else
          aim(
            f,
            X(mix(0.95, 0.16, eye), mix(-3, 0.75, eye)),
            home + mix(2.05, 1.62, eye),
            Z(mix(0.95, 0.16, eye), mix(-3, 0.75, eye)),
            X(ax * 0.3, far),
            b.y + ay * 0.3 - far * 0.02 * (1 - eye),
            Z(ax * 0.3, far),
            1 - exp(-dt * 12) || 1,
          )
        // In closer as it's drawn, and further in the further off it is.
        const wide =
            (2 * atan2(R.face * (R.wind ? 5 : 3.4), far + 1.7) * 180) / PI,
          want = close
            ? 44
            : mix(clamp(wide * 1.5, 20, 46), clamp(wide, 5, 46), eye)
        f.fov = ease(f.fov, want, 6, dt || 1)
        bits.draw(dt, home, (dot) => {
          if (state === "up" || state === "draw") {
            const g = far * f.fov * 0.00026,
              y = b.y + sy,
              // The corners close as it steadies.
              gap = g * (3.4 + (1 - drawn) * 3),
              good =
                state === "draw" && held > R.steady * 0.6 && held < R.shakes
            for (const [i, j] of [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
            ])
              for (let n = 0; n < 3; n++)
                dot(
                  X(sx + i * (gap + n * g), far - 0.4),
                  y + j * (gap + n * g),
                  Z(sx + i * (gap + n * g), far - 0.4),
                  g,
                  good ? 0x7ae08a : 0xffd04a,
                  1,
                )
            dot(X(sx, far - 0.4), y, Z(sx, far - 0.4), g, 0xff5a6a, 1)
            const c = call()
            if (c)
              for (let i = 0; i < 10; i++) {
                const a = (i / 10) * PI * 2 + time * 2
                dot(
                  X(c.x + cos(a) * R.face * 0.11, far - 0.2),
                  b.y + c.y + sin(a) * R.face * 0.11,
                  Z(c.x + cos(a) * R.face * 0.11, far - 0.2),
                  g,
                  0x7addd6,
                  1,
                )
              }
          }
          // A flag's worth of wind, off to one side of the target.
          if (R.wind)
            for (let i = 0; i < 8; i++) {
              const q = i / 7
              dot(
                X(1.6 + (blow / 6) * q * 1.3, far),
                b.y +
                  1.5 -
                  q * q * (1 - min(1, abs(blow) / 6)) * 0.9 +
                  sin(time * 7 + i) * 0.05,
                Z(1.6 + (blow / 6) * q * 1.3, far),
                0.16,
                i % 2 ? 0xfff6ec : 0xc5203a,
                0.6,
              )
            }
        })
        // --------------------------------------------------------- for the bots
        const c = call(),
          drift = R.wind ? gust * (far / 70) ** 2 * 0.17 * (R.face / 0.61) : 0,
          me = { x: sx, z: sy }
        probe.me = me as typeof probe.me
        probe.to = { x: (c?.x ?? 0) - drift, z: c?.y ?? 0 }
        cue(
          state === "up"
            ? 1
            : state === "draw"
              ? R.spins
                ? abs(spin - 0.62) < 0.07
                  ? 2
                  : 0
                : held > R.steady
                  ? 2
                  : 0
              : 0,
        )
        f.big = String(total)
        const breeze = !R.wind
          ? ""
          : abs(gust) < 0.4
            ? ", no wind"
            : `, wind ${abs(gust).toFixed(1)} ${gust > 0 ? "right" : "left"}`
        f.small =
          state === "over"
            ? ""
            : `Round ${round + 1} of ${R.ranges.length}, ${R.shots - shot} left${breeze}`
        f.main = state === "up" ? R.verb : state === "draw" ? "Let go" : ""
        f.second = ""
        f.bar =
          state === "draw"
            ? R.spins
              ? spin
              : clamp(held / (R.shakes * 1.15))
            : -1
        f.lo = R.spins
          ? 0.62 - mix(0.17, 0.09, lv)
          : (R.steady * 0.6) / (R.shakes * 1.15)
        f.hi = R.spins ? 0.62 + mix(0.17, 0.09, lv) : 1 / 1.15
        return f
      },
      drop() {
        e.empty(null)
        kit.drop()
      },
    }
  }

// ----------------------------------------------------------------- the three
const legsOf = (h: number): Bit[] => [
  [-0.5, -h, 0.16, 0.09, h + 0.5, 0.09, 0xa8683f],
  [0.5, -h, 0.16, 0.09, h + 0.5, 0.09, 0xa8683f],
  [0, -h, 0.75, 0.09, h + 0.4, 0.09, 0x8a5636],
]
export const archery = bullseye({
  title: "Archery",
  at: [-2781, -238],
  yaw: PI / 2,
  ranges: [18, 30, 50, 70],
  high: 1.35,
  shots: 3,
  face: 0.61,
  cells: 41,
  ink(x, y) {
    const r = hypot(x, y) / 0.061
    if (r > 10) return null
    return [
      0xffd04a, 0xffd04a, 0xe0364e, 0xe0364e, 0x4aa3e8, 0x4aa3e8, 0x2a2440,
      0x2a2440, 0xfff6ec, 0xfff6ec,
    ][floor(r)]
  },
  worth: (x, y) => ({ n: max(0, 10 - floor(hypot(x, y) / 0.061)), say: "" }),
  speed: 62,
  steady: 1.1,
  shakes: 3,
  sway: 0.17,
  wind: true,
  dart: [
    [0, -0.02, -0.34, 0.04, 0.04, 0.72, 0xf0d8b0],
    [0, -0.07, -0.66, 0.02, 0.14, 0.14, 0xc5203a, 0.4],
    [0, -0.01, -0.66, 0.14, 0.02, 0.14, 0xffd04a, 0.4],
  ],
  tool: Array.from({ length: 11 }, (_, i): Bit => {
    const a = (i / 10 - 0.5) * 2
    return [
      0,
      a * 0.62 - 0.06,
      -a * a * 0.34,
      0.05,
      0.14,
      0.06,
      i === 5 ? 0x2a2440 : 0x9a5a34,
    ]
  }),
  back: () => [[0, -0.7, 0.13, 1.4, 1.4, 0.16, 0xe0c080], ...legsOf(1.35)],
  verb: "Draw",
  top: 10,
  words: [
    "They’re going to run out of gold paint.",
    "A tidy group, most of it on purpose.",
    "The grass behind the target is very well defended.",
  ],
})
export const axes = bullseye({
  title: "Axe throwing",
  at: [-1192, -50],
  yaw: PI,
  ranges: [4.2, 5, 6],
  high: 1.5,
  shots: 5,
  face: 0.62,
  cells: 41,
  ink(x, y) {
    const r = hypot(x, y) / 0.62
    if (r > 1) return null
    // Up in the corners, for somebody feeling lucky.
    if (hypot(abs(x) - 0.4, y - 0.4) < 0.07) return 0x4aa3e8
    return r < 0.13
      ? 0xc5203a
      : [0.36, 0.58, 0.8].some((q) => abs(r - q) < 0.03)
        ? 0x8a2034
        : 0xe0b880
  },
  worth(x, y) {
    if (hypot(abs(x) - 0.4, y - 0.4) < 0.07) return { n: 8, say: "Clutch! 8" }
    const r = hypot(x, y) / 0.62
    return r < 0.13
      ? { n: 6, say: "Bullseye! 6" }
      : { n: r < 0.36 ? 4 : r < 0.58 ? 3 : r < 0.8 ? 2 : 1, say: "" }
  },
  speed: 9,
  steady: 0.7,
  shakes: 9,
  sway: 0.11,
  spins: true,
  dart: [
    [0, -0.03, -0.26, 0.06, 0.06, 0.6, 0x9a5a34],
    [0, -0.16, 0, 0.05, 0.28, 0.16, 0xcfd2e4, 0.2],
    [0, -0.2, 0.05, 0.04, 0.1, 0.12, 0xffffff, 0.3],
  ],
  back: () => [
    ...Array.from({ length: 6 }, (_, i): Bit => [
      -0.9 + i * 0.36,
      -1.5,
      0.14,
      0.34,
      2.9,
      0.14,
      i % 2 ? 0xc89a68 : 0xb8865a,
    ]),
    [0, 1.4, 0.05, 2.5, 0.16, 0.5, 0x8a5636],
    ...[-1.2, 1.2].map((x): Bit => [x, -1.5, -0.4, 0.14, 3, 1.3, 0x8a5636]),
  ],
  verb: "Wind up",
  top: 6,
  words: [
    "Somebody hand this person a flannel.",
    "Most of them stuck. That’s most of it.",
    "The handle isn’t the sharp end, for next time.",
  ],
})
const ring = [
    20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
  ],
  sectorAt = (x: number, y: number) =>
    ring[floor(((atan2(x, y) / (PI * 2)) * 20 + 20.5) % 20)],
  B = 0.24,
  // A treble's middle, for whichever number it is.
  treble = (n: number) => {
    const a = (ring.indexOf(n) / 20) * PI * 2
    return { x: sin(a) * B * 0.62, y: cos(a) * B * 0.62 }
  },
  calls = [20, 19, 18, 17, 0]
export const darts = bullseye({
  title: "Darts",
  at: [-1192, -24.5],
  yaw: PI / 2,
  ranges: [2.6, 2.6, 2.6, 2.6, 2.6],
  high: 1.72,
  shots: 3,
  face: B,
  cells: 61,
  ink(x, y) {
    const r = hypot(x, y) / B
    if (r > 1) return null
    if (r < 0.055) return 0xe0364e
    if (r < 0.12) return 0x3f8a5a
    const dark = ring.indexOf(sectorAt(x, y)) % 2 === 0,
      band = (r > 0.57 && r < 0.67) || (r > 0.9 && r < 0.99)
    return band ? (dark ? 0xe0364e : 0x3f8a5a) : dark ? 0x2a2440 : 0xf4e4c4
  },
  // One number at a time, the way cricket goes: that one, or nothing.
  worth(x, y, call) {
    const r = hypot(x, y) / B
    if (!call)
      return r < 0.055
        ? { n: 6, say: "Bullseye! 6" }
        : r < 0.12
          ? { n: 3, say: "Outer bull, 3" }
          : { n: 0, say: "" }
    if (r < 0.12 || sectorAt(x, y) !== call) return { n: 0, say: "" }
    return r > 0.55 && r < 0.69
      ? { n: 6, say: `Treble ${call}! 6` }
      : r > 0.88
        ? { n: 4, say: `Double ${call}, 4` }
        : { n: 2, say: `Single ${call}, 2` }
  },
  call: (i) =>
    calls[i]
      ? { n: calls[i], say: `${calls[i]}s`, ...treble(calls[i]) }
      : { n: 0, say: "Bulls", x: 0, y: 0 },
  speed: 8,
  steady: 0.6,
  shakes: 2,
  sway: 0.095,
  dart: [
    [0, -0.006, -0.09, 0.014, 0.014, 0.16, 0xcfd2e4, 0.2],
    [0, -0.03, -0.17, 0.006, 0.06, 0.06, 0xc5203a, 0.5],
    [0, -0.004, -0.17, 0.06, 0.006, 0.06, 0xffd04a, 0.5],
  ],
  back: () => [
    [0, -0.3, 0.09, 0.6, 0.6, 0.1, 0x2a2440],
    ...[-1, 1].map((x): Bit => [
      x * 0.52,
      -0.36,
      0,
      0.42,
      0.72,
      0.08,
      0x3f5a48,
    ]),
    [0, -1.72, 0.2, 3.4, 3, 0.12, 0x7a3a34],
    [0, -1.72, 0.12, 3.4, 0.9, 0.06, 0x5a2a28],
    [0, 0.62, -0.3, 0.9, 0.08, 0.3, 0xffd88a, 1],
    [0, 1.2, -0.6, 3.6, 0.14, 1.8, 0xc5203a],
  ],
  verb: "Steady",
  top: 6,
  words: [
    "Nobody at the bar will play you for money again.",
    "A respectable night on the oche.",
    "The wall’s had worse. Not much worse.",
  ],
})
