// Finds level, empty ground: sim.sh scripts/stuck/flat.ts "name,x,z,wide,long" ...
// Prints the best few spots near each, and which way the long side runs.
import fs from "node:fs"
import { loadGround } from "../../components/madison/walk"

const g_ = globalThis as unknown as { fetch: unknown }
g_.fetch = async () => ({
  ok: true,
  arrayBuffer: async () => {
    const b = fs.readFileSync("public/map/walk.bin.gz")
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
  },
})
const { hypot } = Math
const run = async () => {
  const g = await loadGround()
  for (const job of process.argv.slice(2)) {
    const [name, ...n] = job.split(","),
      [X, Z, W, L] = n.map(Number),
      got: [number, number, number, number, string][] = []
    for (let x = X - 45; x <= X + 45; x += 1.5)
      for (let z = Z - 45; z <= Z + 45; z += 1.5)
        for (const [w, l, way] of [
          [W, L, "z"],
          [L, W, "x"],
        ] as [number, number, string][]) {
          let lo = 1e9,
            hi = -1e9
          for (let a = -w / 2; a <= w / 2 + 0.01 && lo > -1e8; a += w / 6)
            for (let b = -l / 2; b <= l / 2 + 0.01; b += l / 6) {
              const h = g.low(x + a, z + b)
              if (h === null) {
                lo = -1e9
                break
              }
              lo = Math.min(lo, h)
              hi = Math.max(hi, h)
            }
          if (lo > -1e8 && hi - lo < 0.5)
            got.push([(hi - lo) * 30 + hypot(x - X, z - Z), x, z, hi - lo, way])
        }
    got.sort((a, b) => a[0] - b[0])
    console.log(
      name,
      got.length,
      got
        .filter((_, i) => i % 9 === 0)
        .slice(0, 5)
        .map((v) => `${v[1]},${v[2]} ${v[4]} ${v[3].toFixed(2)}`)
        .join(" | "),
    )
  }
}
run()
