// Breaks the rules on purpose and sees whether the police behave: they turn up,
// keep up, stay on the ground, box in somebody who stops, write one ticket, and
// give up on somebody who gets away. Run by check.sh.
import type { Patrol } from "../../components/madison/patrol"
import type { Network } from "../../components/madison/roads"
const { atan2, hypot, min } = Math
export function chases(
  beat: Patrol,
  net: Network,
  foot: (x: number, z: number) => number,
) {
  // A long way through town, straight on wherever there is a choice.
  const pts: [number, number][] = []
  let e = net.edges.reduce((a, b) =>
      hypot(b.pts[0][0] + 500, b.pts[0][1] - 60) <
      hypot(a.pts[0][0] + 500, a.pts[0][1] - 60)
        ? b
        : a,
    ),
    dir = 1
  const been = new Set<number>()
  for (let i = 0; i < 40; i++) {
    been.add(e.id)
    pts.push(...(dir > 0 ? e.pts : [...e.pts].reverse()).slice(0, -1))
    const n = net.nodes[dir > 0 ? e.b : e.a],
      next = n.arms
        .filter((a) => !been.has(a.e.id))
        .sort((a, b) => b.e.long - a.e.long)[0]
    if (!next) break
    e = next.e
    dir = next.end === 0 ? 1 : -1
  }
  for (const [name, fast, stops] of [
    ["stops when asked", 15, 14],
    ["outruns them", 36, 1e9],
    ["keeps to a jog", 11, 1e9],
  ] as const) {
    beat.forgive()
    beat.law.calm = 0
    beat.offend(name === "outruns them" ? 1.2 : 2.2)
    let k = 0,
      f = 0,
      v = 0,
      near = 1e9,
      most = 0,
      off = 0,
      jump = 0,
      end = "still going"
    const was = new Map<object, [number, number]>()
    const DT = 1 / 60
    for (let t = 0; t < 70; t += DT) {
      const want = t > stops ? 0 : fast
      v += Math.max(-9 * DT, min(6 * DT, want - v))
      f += v * DT
      while (k < pts.length - 2) {
        const l = hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1])
        if (f < l) break
        f -= l
        k++
      }
      if (k >= pts.length - 2) {
        end = "ran out of road at " + t.toFixed(0) + " s"
        break
      }
      const [a, b] = pts[k],
        [c, d] = pts[k + 1],
        l = hypot(c - a, d - b) || 1,
        x = a + ((c - a) * f) / l,
        z = b + ((d - b) * f) / l,
        n = beat.chase(DT, {
          x,
          y: foot(x, z),
          z,
          yaw: atan2(c - a, d - b),
          v,
          long: 2.4,
          wide: 1,
        })
      if (beat.law.cops.length) near = min(near, n.near)
      most = Math.max(most, beat.law.cops.length)
      for (const q of beat.law.cops) {
        off = Math.max(off, Math.abs(q.y - foot(q.x, q.z)))
        const p = was.get(q)
        if (p) jump = Math.max(jump, hypot(q.x - p[0], q.z - p[1]) / DT)
        was.set(q, [q.x, q.z])
      }
      if (n.what === "ticket" || n.what === "away") {
        end = `${n.what} at ${t.toFixed(0)} s${n.fine ? ", " + n.fine + " curds" : ""}`
        break
      }
    }
    console.log(
      `  ${name.padEnd(18)} ${end}; ${most} cars, nearest ${near.toFixed(1)} m, off the road ${off.toFixed(2)} m, top speed ${jump.toFixed(0)} m/s`,
    )
  }
  beat.forgive()
}
