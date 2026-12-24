// Takes the visitor's own car over every hill in town at three speeds and says
// how much it shakes, how long it is off the ground, and whether it sinks in.
// Run by check.sh after the traffic.
import fs from "node:fs"
import type { Edge } from "../../components/madison/roads"
import { point } from "../../components/madison/roads"
import { perch, smoothed } from "../../components/madison/underfoot"
import { loadGround } from "../../components/madison/walk"
import { ride, sprung } from "../../components/madison/wheels"
const { atan2, max, min, abs, PI, sqrt } = Math
type Height = (x: number, z: number) => number
export async function drives(app: string, edges: Edge[], foot: Height) {
  globalThis.fetch = (async () =>
    new Response(
      fs.readFileSync(app + "/public/map/walk.bin.gz"),
    )) as unknown as typeof fetch
  const raw = await loadGround(),
    map = smoothed(raw, foot),
    o = [0, 0, 0, 0],
    seat = [0, 0, 0],
    DT = 1 / 60
  // The streets that climb.
  const steep = edges
    .map((e) => {
      let up = 0
      for (let s = 10; s < e.long; s += 10) {
        point(e, s, 0, o)
        const a = foot(o[0], o[1])
        point(e, s - 10, 0, o)
        up = max(up, abs(a - foot(o[0], o[1])) / 10)
        // Only where somebody can really drive.
        if (abs((raw.low(o[0], o[1]) ?? 1e3) - foot(o[0], o[1])) > 0.5)
          return { e, up: 0 }
      }
      return { e, up }
    })
    .filter(({ e, up }) => up > 0.07 && e.long > 60)
  for (const v of [8, 15, 26])
    for (const old of [true, false]) {
      let n = 0,
        rough = 0,
        nod = 0,
        off = 0,
        air = 0,
        most = 0
      for (const { e } of steep) {
        point(e, 4, 0, o)
        let y = foot(o[0], o[1]),
          tip = 0
        const body = sprung(y),
          was = [y, y, 0, 0]
        for (let s = 4, k = 0; s < e.long - 4; s += v * DT, k++) {
          point(e, s, 0, o)
          const [x, z, dx, dz] = o,
            floor = (u: number, w: number) =>
              (old ? raw : map).floor(u, w, y + 0.9) ??
              (old ? raw : map).low(u, w) ??
              y
          if (old) {
            // How it used to be done.
            const f = floor(x + dx * 2.4, z + dz * 2.4),
              b = floor(x - dx * 2.4, z - dz * 2.4)
            y += ((f + b) / 2 - y) * min(1, DT * 9)
            tip += (atan2(f - b, 4.8) - tip) * min(1, DT * 7)
          } else {
            perch(floor, x, z, dx, dz, 1.6, 1.6, 0.8, seat)
            ride(body, seat[0], seat[1], seat[2], v, DT)
            y = body.y
            tip = body.nose
            if (body.air > 0) air++
          }
          if (k > 30) {
            n++
            rough += ((y - 2 * was[0] + was[1]) / DT / DT) ** 2
            nod += (abs((tip - 2 * was[2] + was[3]) / DT / DT) * 180) / PI
            const gap = y - foot(x, z)
            off += abs(gap)
            most = max(most, abs(gap))
          }
          was[1] = was[0]
          was[0] = y
          was[3] = was[2]
          was[2] = tip
        }
      }
      console.log(
        (old ? "as it was " : "now       ") +
          `${Math.round(v * 2.237)} mph`.padEnd(8),
        `shake ${sqrt(rough / n).toFixed(2)} m/s2, nod ${(nod / n).toFixed(0)} deg/s2, off the road ${(off / n).toFixed(3)} m (worst ${most.toFixed(2)}), in the air ${((100 * air) / n).toFixed(1)}%`,
      )
    }
}
