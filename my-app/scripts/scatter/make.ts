// Finds somewhere to stand for everything that's hidden, and writes hides.ts:
// sim.sh scripts/scatter/make.ts. Run it after adding a gnome, a cover, a marker
// or a piece of equipment that lies about, and after the map changes.
import fs from "node:fs"
import { gnomes } from "../../components/madison/gnomes"
import { everySkin } from "../../components/madison/kitroom"
import { lids } from "../../components/madison/lids"
import { openSpot } from "../../components/madison/feet"
import { readNames } from "../../components/madison/streets"
import { loadGround } from "../../components/madison/walk"

type P2 = [number, number]
const g_ = globalThis as unknown as { fetch: unknown }
g_.fetch = async () => ({
  ok: true,
  arrayBuffer: async () => {
    const b = fs.readFileSync("public/map/walk.bin.gz")
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
  },
})
const { hypot, abs, cos, sin, PI, min } = Math
// Equipment that turns up lying about, and roughly where it would.
const lying: Record<string, P2> = {
  "paddle.sandpaper": [-1052, 330],
  "racket.wooden": [-2447, -200],
  "bat.fence-post": [-2560, 40],
  "helmet.leather": [-2140, 520],
  "football.snow-game": [-2400, 610],
  "basket.chalk": [-1247, 410],
  "soccer.muddy": [-2650, -240],
  "gloves.oven-mitts": [-1960, 780],
  "volley.barn-board": [-2300, 700],
  "stick.driftwood": [-1420, -240],
  "skates.plaid": [-2310, -420],
  "bowl.pumpkin": [-2050, 330],
  "sacks.hay-bale": [-2330, -90],
  "putter.lawn-chair": [-560, 400],
  "golf.eyeball": [-2738, -235],
  "disc.pizza-pan": [-1540, -40],
  "cue.broom-handle": [-960, 60],
  "board.lake-and-sand": [110, -740],
  "planks.barrel-staves": [-420, -390],
  "tray.cookie-sheet": [-2036, -220],
  "oar.old-spruce": [-1300, -250],
  "cap.polka": [120, 90],
}
const run = async () => {
  const g = await loadGround(),
    b = fs.readFileSync("public/map/streets.bin"),
    streets = readNames(
      b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer,
    ),
    taken: P2[] = []
  const road = (x: number, z: number) =>
      streets.some((s) =>
        s.line.some((p, i) => {
          if (!i) return false
          const [ax, az] = s.line[i - 1],
            dx = p[0] - ax,
            dz = p[1] - az,
            t = Math.max(
              0,
              min(
                1,
                ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1),
              ),
            )
          return hypot(ax + dx * t - x, az + dz * t - z) < s.half + 1.2
        }),
      ),
    shut = (x: number, z: number, y: number) => {
      const h = g.low(x, z)
      return h === null || abs(h - y) > 0.9
    },
    // How many of eight ways are blocked a step from here.
    walls = (x: number, z: number, y: number, r: number) => {
      let n = 0
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2
        if (shut(x + cos(a) * r, z + sin(a) * r, y)) n++
      }
      return n
    }
  const tuck = (id: string, [X, Z]: P2, hidden: boolean, far = 30): P2 => {
    let best: P2 | null = null,
      top = -1e9
    for (let x = X - far; x <= X + far; x += 1)
      for (let z = Z - far; z <= Z + far; z += 1) {
        const d = hypot(x - X, z - Z)
        if (d > far) continue
        const y = g.low(x, z)
        if (y === null || walls(x, z, y, 0.6) > 0) continue
        if (taken.some((t) => hypot(t[0] - x, t[1] - z) < 7)) continue
        const n = walls(x, z, y, 1.4),
          fit = hidden ? (n >= 2 && n <= 4 ? 6 + n : n ? 3 : 0) : n ? -4 : 2,
          v = fit - d * (hidden ? 0.16 : 0.3)
        if (v <= top || road(x, z)) continue
        const at = openSpot(g, x, z, undefined, 2)
        if (!at || hypot(at[0] - x, at[2] - z) > 1.6) continue
        top = v
        best = [x, z]
      }
    if (!best) {
      console.log("nowhere for", id, X, Z)
      return [X, Z]
    }
    taken.push(best)
    return best
  }
  const out = { gnomeSpots: {}, lidSpots: {}, gearSpots: {} } as Record<
    string,
    Record<string, P2>
  >
  for (const n of gnomes) out.gnomeSpots[n.id] = tuck(n.id, n.near, true)
  for (const s of everySkin().filter((s) => s.how === "f")) {
    if (!lying[s.id]) console.log("no place given for", s.id)
    else out.gearSpots[s.id] = tuck(s.id, lying[s.id], true)
  }
  for (const l of lids.filter((l) => l.near))
    out.lidSpots[l.id] = tuck(l.id, l.near!, false)
  // Covers go in the middle of their street, well apart from each other.
  const down: P2[] = []
  for (const l of lids.filter((l) => l.street)) {
    let best: P2 | null = null,
      top = -1e9
    for (const s of streets.filter((s) => s.name === l.street))
      for (let i = 1; i < s.line.length; i++) {
        const [a, b] = [s.line[i - 1], s.line[i]],
          long = hypot(b[0] - a[0], b[1] - a[1])
        for (let k = 3; k < long - 3; k += 4) {
          const x =
              a[0] + ((b[0] - a[0]) * k) / long - ((b[1] - a[1]) / long) * 1.2,
            z =
              a[1] + ((b[1] - a[1]) * k) / long + ((b[0] - a[0]) / long) * 1.2,
            y = g.low(x, z)
          if (y === null || walls(x, z, y, 1.4)) continue
          if (/top-of/.test(l.id) && x < -320) continue
          if (/bottom-of/.test(l.id) && x > -900) continue
          // Lying flat wants flat.
          const tilt = [0, 1, 2, 3].reduce((m, i) => {
            const h = g.low(
              x + cos((i * PI) / 2) * 0.5,
              z + sin((i * PI) / 2) * 0.5,
            )
            return Math.max(m, h === null ? 9 : abs(h - y))
          }, 0)
          const near = down.reduce(
              (m, p) => min(m, hypot(p[0] - x, p[1] - z)),
              160,
            ),
            v = near - hypot(x + 1000, z - 60) * 0.12 - tilt * 900
          if (v > top) {
            top = v
            best = [x, z]
          }
        }
      }
    if (!best) console.log("no street for", l.id, l.street)
    else {
      down.push(best)
      out.lidSpots[l.id] = best
    }
  }
  const text =
    "// Written by scripts/scatter/make.ts. Where the hidden things are.\n" +
    Object.entries(out)
      .map(
        ([k, v]) =>
          `export const ${k}: Record<string, [number, number]> = {\n${Object.entries(
            v,
          )
            .map(
              ([id, p]) =>
                `  "${id}": [${p.map((n) => +n.toFixed(1)).join(", ")}],`,
            )
            .join("\n")}\n}\n`,
      )
      .join("")
  fs.writeFileSync("components/madison/hides.ts", text)
  console.log(
    Object.entries(out)
      .map(([k, v]) => `${k} ${Object.keys(v).length}`)
      .join(", "),
  )
}
run()
