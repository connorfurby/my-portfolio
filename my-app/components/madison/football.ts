// The last play. Offense in red, defense in white, one long throw to the south
// end zone. Everything is a function of q, from 0 at the snap to 1, so the play
// runs with the scroll and rewinds with it.
const { sin, cos, min, max, PI, abs, floor } = Math
const clamp = (v: number) => min(1, max(0, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const SNAP = 0.12,
  THROW = 0.36,
  CATCH = 0.76
// Set by the camera flight. Below zero the teams just line up.
export const game = { q: -1, on: false }

// Metres from midfield: u to the east, v to the south.
const LINE = -8
const hands: [number, number, number] = [5.2, 49.4, 3.1]
export type Man = {
  red: boolean
  u: number
  v: number
  // Where they are when the ball comes down, and what they do on the way.
  to: [number, number]
  job: "line" | "rush" | "throw" | "go" | "cover" | "catch" | "stay"
}
const off = (
  u: number,
  v: number,
  job: Man["job"],
  to: [number, number],
): Man => ({ red: true, u, v: LINE - v, job, to })
const def = (
  u: number,
  v: number,
  job: Man["job"],
  to: [number, number],
): Man => ({ red: false, u, v: LINE + v, job, to })
export const men: Man[] = [
  ...[-3.6, -1.8, 0, 1.8, 3.6].map((u) =>
    off(u, 1, "line", [u * 1.5, LINE - 4.4]),
  ),
  off(0, 6, "throw", [0.6, LINE - 8]),
  off(-2.4, 6, "stay", [-4, LINE - 6]),
  off(20, 1.2, "catch", [hands[0], hands[1]]),
  off(16, 1.6, "go", [8.4, 47.6]),
  off(12.6, 1.6, "go", [2.4, 46.2]),
  off(-20, 1.2, "go", [-1.4, 48.4]),
  ...[-4.2, -1.4, 1.4, 4.2].map((u) =>
    def(u, 1, "rush", [u * 0.8, LINE - 5.6]),
  ),
  def(-7, 4, "stay", [-6, 14]),
  def(7, 5, "stay", [6, 20]),
  def(19, 7, "cover", [6.6, 48.4]),
  def(14, 9, "cover", [4, 50.6]),
  def(-18, 8, "cover", [0.4, 47]),
  def(4, 24, "cover", [6.2, 51.4]),
  def(-6, 26, "cover", [2.6, 49]),
]
export const ball = (q: number, o: number[]) => {
  const [hu, hv, hy] = hands
  if (q < SNAP) o.splice(0, 3, 0, LINE - 0.6, 0.2)
  else if (q < SNAP + 0.03) {
    const t = (q - SNAP) / 0.03
    o.splice(0, 3, 0, mix(LINE - 0.6, LINE - 6, t), mix(0.3, 1.5, t))
  } else if (q < THROW) {
    man(5, q, o)
    o[0] += 0.5
    o[2] = 1.7 + ease(THROW - 0.05, THROW, q) * 0.9
  } else if (q < CATCH) {
    const t = (q - THROW) / (CATCH - THROW)
    man(5, THROW, o)
    o.splice(
      0,
      3,
      mix(o[0] + 0.5, hu, t),
      mix(o[1], hv, t),
      mix(2.6, hy, t) + 4 * t * (1 - t) * 14,
    )
  } else {
    man(7, q, o)
    o[0] += 0.4
    o[2] += 2.5
  }
}
// Fills u, v, height off the turf, and a frame: 0 set, 1 and 2 running, 3 arms up.
export function man(i: number, q: number, o: number[], time = 0) {
  const m = men[i],
    r = ((i * 37) % 11) / 11
  let u = m.u,
    v = m.v,
    y = 0,
    pose = 0
  const run = 1 + (floor(q * 90 + i * 0.7) % 2)
  if (q >= SNAP) {
    const late = m.red ? 0 : 0.015 + r * 0.02
    if (m.job === "line" || m.job === "rush") {
      const t = ease(SNAP, THROW + 0.05, q)
      u = mix(u, m.to[0], t) + sin(q * 70 + i) * 0.25
      v = mix(v, m.to[1], t)
      pose = run
    } else if (m.job === "throw") {
      const back = ease(SNAP + 0.02, 0.26, q),
        step = ease(0.29, THROW, q)
      v = LINE - 6 - back * 5.4 + step * 1.8
      u = back * 1.4 - step * 0.5
      pose = q < 0.28 ? run : q < THROW + 0.04 ? 3 : 0
    } else {
      // Receivers leave fast and drift under the ball.
      const from = SNAP + late,
        t = clamp((q - from) / (CATCH - 0.02 - from)),
        s = t < 0.12 ? (t * t) / 0.24 : 0.06 + ((t - 0.12) * 0.94) / 0.88
      const bend = ease(0.35, 1, t)
      u = mix(u, m.to[0], bend)
      v = mix(v, m.to[1], s)
      pose = t < 1 ? run : 0
    }
    // Everybody goes up for it.
    if (m.job === "catch" || m.job === "cover" || m.job === "go") {
      const leap = q - (CATCH - 0.035 + (m.job === "catch" ? 0 : r * 0.02))
      if (leap > 0 && leap < 0.075) {
        y = sin((leap / 0.075) * PI) * (m.job === "catch" ? 1.7 : 1)
        pose = 3
      }
    }
    if (q > CATCH + 0.05) {
      const t = ease(CATCH + 0.05, 0.98, q)
      if (m.red) {
        // The whole team ends up in the end zone.
        const a = (i / 11) * PI * 2,
          far = i === 7 ? 0 : 2.6 + r * 1.6
        u = mix(u, hands[0] + cos(a) * far, t)
        v = mix(v, hands[1] + 0.8 + sin(a) * far * 0.7, t)
        const near = t > 0.9 || i === 7
        pose = near ? 3 : run
        if (near) y = abs(sin(time * 6 + i * 1.3)) * 0.9
      } else {
        u = mix(u, u + (r - 0.5) * 8, t)
        v = mix(v, v - 5 * r, t)
        pose = 0
      }
    }
  }
  o[0] = u
  o[1] = v
  o[2] = y
  o[3] = pose
}
