// Whether every hole of mini golf can be holed, in how few, and how often a
// decent putter makes par.
// npx esbuild scripts/sports/golf.ts --bundle --platform=node --format=esm --outfile=/tmp/golf.mjs && node /tmp/golf.mjs
import "./rig"
import { HIT, lie, roll, type Ball } from "../../components/madison/putt"
import { courses, type Hole } from "../../components/madison/fairway"
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
type End = { ball: Ball; how: string; time: number }
const shot = (
  h: Hole,
  from: Ball,
  a: number,
  power: number,
  at: number,
): End => {
  const v = 0.7 + power ** 2 * HIT,
    b: Ball = {
      x: from.x,
      z: from.z,
      vx: Math.sin(a) * v,
      vz: Math.cos(a) * v,
      y: lie(h, from.x, from.z),
      vy: 0,
    }
  let still = 0
  for (let j = 0; j < 2600; j++) {
    const how = roll(h, b, 1 / 160, at + j / 160)
    if (![b.x, b.z, b.y!, b.vx, b.vz].every(Number.isFinite))
      throw Error(h.name + " lost its ball")
    if (how === "cup" || how === "water" || how === "out")
      return { ball: b, how, time: at + j / 160 }
    still =
      !b.gone && !b.vy && Math.hypot(b.vx, b.vz) < 0.09 ? still + 1 / 160 : 0
    if (still > 0.25) return { ball: b, how: "", time: at + j / 160 }
  }
  return { ball: b, how: "long", time: at + 16 }
}
for (const [set, holes] of Object.entries(courses)) {
  console.log(set)
  for (const h of holes) {
    // Outward from the tee, one stroke at a time, a few hundred balls each.
    let front: End[] = [
        {
          ball: { x: h.tee[0], z: h.tee[1], vx: 0, vz: 0 },
          how: "",
          time: 0,
        },
      ],
      best = 0,
      lost = 0,
      long = 0,
      all = 0
    const seen = new Set<string>(),
      ways: number[] = []
    for (let n = 1; n <= 8 && !best; n++) {
      const next: End[] = []
      let went = 0
      for (const s of front)
        for (let i = 0; i < (n === 1 ? 1400 : 220); i++) {
          const e = shot(
            h,
            s.ball,
            rnd(-Math.PI, Math.PI) * (n === 1 ? 0.5 : 1),
            rnd(0.1, 1),
            rnd(0, 30),
          )
          all++
          if (e.how === "cup") went++
          else if (e.how === "water" || e.how === "out") lost++
          else if (e.how === "long") long++
          else {
            const k = `${Math.round(e.ball.x)},${Math.round(e.ball.z)}`
            if (!seen.has(k)) {
              seen.add(k)
              next.push(e)
            }
          }
        }
      ways.push(went)
      if (went > (n === 1 ? 3 : 0)) best = n
      front = next.sort(() => Math.random() - 0.5).slice(0, 60)
    }
    console.log(
      "  " + h.name.padEnd(24),
      "par",
      h.par,
      "best",
      best || "NEVER",
      "aces",
      ways[0],
      "lost",
      Math.round((lost / all) * 100) + "%",
      long ? "ROLLS FOR EVER " + long : "",
    )
  }
}
