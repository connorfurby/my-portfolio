// Finds the doorstep of every campus building and storefront: the nearest open
// ground to where its entrance really is, with a solid wall behind it.
//
// Run it after scripts/walk. From the app folder:
//     node --max-old-space-size=6000 scripts/sills/make.mjs path/to/esbuild
// Writes components/madison/sills.ts.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { city } from "../tidy/city.mjs"

const esbuild = process.argv[2],
  { spotOf } = await city(esbuild),
  tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sills-")), "walk.mjs")
execFileSync(esbuild, [
  "components/madison/walk.ts",
  "--bundle",
  "--format=esm",
  "--platform=node",
  "--log-level=error",
  "--outfile=" + tmp,
])
const { loadGround } = await import(pathToFileURL(tmp).href)
globalThis.fetch = async () => ({
  ok: true,
  arrayBuffer: async () => {
    const b = fs.readFileSync("public/map/walk.bin.gz")
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
  },
})
const g = await loadGround()
// Roughly where each entrance is, and which side of the building that is.
const ENTRANCES = {
  nick: [-1140.5, 431, "n"],
  gordon: [-1150, 411, "s"],
  chemistry: [-1670, 171, "n"],
  chamberlin: [-1728, 124, "s"],
  law: [-1468, -17, "n"],
  biochem: [-1993, -5, "e"],
  vilas: [-1290, 206, "n"],
  humanities: [-1322, 110, "s"],
  collegelibrary: [-1405, -181, "s"],
  grainger: [-1415, 198, "n"],
  engineering: [-2130, 285, "n"],
  centers: [-2376, 269, "s"],
  mechanical: [-2300, 170, "n"],
  vanvleck: [-1670, 13, "s"],
  birge: [-1600, 9, "n"],
  nancy: [-2025, -94, "s"],
  steenbock: [-2343, -156, "e"],
  microbial: [-2280, -92, "s"],
  sac: [-1209, 230, "w"],
  rhetas: [-1400, 110, "s"],
  witte: [-1052, 310, "n"],
  ogg: [-1303, 432, "n"],
  sellery: [-1320, 311, "n"],
  // Whichever way the wall there faces.
  kellner: [-2178, 460],
  vanhise: [-1852, -58],
  sterling: [-1776, 6],
  ingraham: [-1702, -86],
  sewell: [-1700, -172],
  barnard: [-1470, 143],
  chadbourne: [-1375, 100],
  brogden: [-1764, 240],
  compsci: [-1830, 377],
  spacescience: [-1851, 424],
  noland: [-1636, 354],
  edsciences: [-1530, 299],
  medical: [-1888, 107],
  kinghall: [-2152, -168],
  genetics: [-2060, 106],
  animal: [-2440, -125],
  materials: [-2203, 174],
  research: [-2222, 249],
  education: [-1476, -93],
}
const WAY = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] },
  out = {}
const open = (x, z) => g.low(x, z) !== null
for (const [id, [hx, hz, side]] of Object.entries(ENTRANCES)) {
  let best = null,
    least = 45,
    faces = 0
  for (const [nx, nz] of side ? [WAY[side]] : Object.values(WAY))
    for (let a = -40; a <= 40; a += 0.5)
      for (let b = -25; b <= 25; b += 0.5) {
        const x = hx + a,
          z = hz + b,
          far = Math.hypot(a, b)
        if (far >= least || !open(x, z)) continue
        // Room to stand, and nothing but building behind.
        let ok = true
        for (let k = 0; k < 8 && ok; k++)
          ok = open(x + Math.cos(k * 0.785) * 1, z + Math.sin(k * 0.785) * 1)
        for (let k = 2; k < 8 && ok; k += 0.5)
          ok = !open(x - nx * k, z - nz * k)
        for (let k = 1; k < 5 && ok; k++) ok = open(x + nx * k, z + nz * k)
        if (!ok) continue
        least = far
        best = [x, z]
        faces = Math.atan2(nx, nz)
      }
  if (best) out[id] = [...best, faces]
  console.log(
    id,
    best ? best.join(" ") : "NO DOOR",
    best ? least.toFixed(1) : "",
  )
}
for (const [sign, [x, z, way]] of spotOf) {
  // A step or two out, if the front itself is in the way.
  let ok = false
  for (let k = 0; k < 6 && !ok; k += 0.5) {
    const a = x + Math.sin(way) * k,
      b = z + Math.cos(way) * k
    if (!open(a, b)) continue
    out[sign] = [a, b, way]
    ok = true
  }
  if (!ok) console.log(sign, "NO DOOR", x.toFixed(0), z.toFixed(0))
}
fs.writeFileSync(
  "components/madison/sills.ts",
  `// Written by scripts/sills/make.mjs. Where to stand outside each door, and which
// way out faces.
export const sills: Record<string, [x: number, z: number, out: number]> = {
${Object.entries(out)
  .map(
    ([k, [x, z, a]]) =>
      `  ${/^\w+$/.test(k) ? k : JSON.stringify(k)}: [${+x.toFixed(1)}, ${+z.toFixed(1)}, ${+a.toFixed(2)}],`,
  )
  .join("\n")}
}
`,
)
console.log(Object.keys(out).length, "doors")
process.exit(0)
