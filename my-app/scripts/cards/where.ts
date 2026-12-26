import fs from "node:fs"
Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem() {} },
  document: { documentElement: { dataset: {} }, createElement: () => ({}) },
  addEventListener() {},
  dispatchEvent() {},
  innerWidth: 1200,
  innerHeight: 800,
  Image: class {},
  fetch: async (u: string) => ({
    ok: true,
    arrayBuffer: async () => {
      const b = fs.readFileSync("public" + u)
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
    },
  }),
})
import { sharks } from "../../components/madison/sharks"
import { openSpot } from "../../components/madison/feet"
import { loadGround } from "../../components/madison/walk"
void loadGround().then((g) =>
  sharks.forEach((s) => {
    const p = openSpot(g, ...s.at)
    console.log(
      s.id,
      s.at.join(),
      "->",
      p?.map((v) => v.toFixed(1)).join(),
      p && Math.hypot(p[0] - s.at[0], p[2] - s.at[1]).toFixed(1),
    )
  }),
)
