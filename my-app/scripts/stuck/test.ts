// Walks and drives all over the map at random, looking for anywhere to get
// stuck. From the app folder:
//     esbuild scripts/stuck/test.ts --bundle --platform=node --format=esm --outfile=/tmp/stuck.mjs && node /tmp/stuck.mjs
import fs from "node:fs"
import { pois } from "../../components/madison/atlas"
import {
  footing,
  openSpot,
  unstick,
  walk,
  ways,
  type Feet,
} from "../../components/madison/feet"
import { doors } from "../../components/madison/interiors"
import { groundOf, placeOf } from "../../components/madison/rooms"
import { loadGround } from "../../components/madison/walk"
import { fits, roll, type Rolling } from "../../components/madison/wheels"

const g_ = globalThis as unknown as { fetch: unknown }
g_.fetch = async () => ({
  ok: true,
  arrayBuffer: async () => {
    const b = fs.readFileSync("public/map/walk.bin.gz")
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
  },
})
const { sin, cos, hypot, PI } = Math
let s = 7
const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
const run = async () => {
  const g = await loadGround()
  // ---------------------------------------------------------------- on foot
  const starts = [
    ...pois().map((p) => [p.name, ...(p.stand ?? p.at), p.y] as const),
    ...doors().map(
      (d) => ["out of " + d.name, d.door[0], d.door[1], undefined] as const,
    ),
  ]
  let bad = 0
  const feet = (
    name: string,
    x: number,
    z: number,
    y: number | undefined,
    ground = g,
    secs = 40,
  ) => {
    const at = openSpot(ground, x, z, y)
    if (!at)
      return void (
        bad++,
        console.log("  nowhere to stand:", name, x.toFixed(0), z.toFixed(0))
      )
    const me: Feet = { x: at[0], y: at[1], z: at[2], safe: [at], jam: 0 }
    const can = (u: number, w: number) => footing(ground, u, w, me.y) !== null
    let a = rand() * 7,
      turn = 0,
      still = 0,
      worst = 0,
      ax = me.x,
      az = me.z,
      far = 0,
      hops = 0
    for (let k = 0; k < secs * 60; k++) {
      if ((turn -= 1 / 60) < 0) {
        a = rand() * 7
        turn = 1 + rand() * 3
      }
      const x0 = me.x,
        z0 = me.z
      // Turns away from walls, as anybody would.
      if (walk(can, me, sin(a), cos(a), 6.4 / 60) > 0.9 && rand() < 0.06)
        turn = 0
      me.y = ground.floor(me.x, me.z, me.y) ?? me.y
      if (unstick(can, me, true, hypot(me.x - x0, me.z - z0), 1 / 60)) hops++
      if (hypot(me.x - ax, me.z - az) > 1.6) {
        ax = me.x
        az = me.z
        still = 0
      } else worst = Math.max(worst, (still += 1 / 60))
      far = Math.max(far, hypot(me.x - at[0], me.z - at[2]))
    }
    return { far, worst, hops }
  }
  let hops = 0
  for (const [name, x, z, y] of starts) {
    const r = feet(name, x, z, y)
    if (!r) continue
    hops += r.hops
    if (r.worst > 5 || r.far < 6) {
      bad++
      console.log(
        "  foot:",
        name,
        x.toFixed(0),
        z.toFixed(0),
        JSON.stringify(r),
      )
    }
  }
  console.log(
    "on foot:",
    starts.length,
    "starts,",
    bad,
    "bad,",
    hops,
    "rescues",
  )
  // ------------------------------------------------------------- every room
  let rooms = 0,
    off = 0
  for (const d of doors()) {
    const r = d.room(),
      ground = groundOf(r),
      [X, Y, Z] = placeOf(r)
    rooms++
    const at = openSpot(
      ground,
      X + r.start[0],
      Z + r.start[1],
      Y + 1.2 + (r.floor(r.start[0], r.start[1]) ?? 0),
    )
    if (!at) {
      off++
      console.log("  no way in:", d.name)
      continue
    }
    const can = (u: number, w: number) => footing(ground, u, w, at[1]) !== null
    if (ways(can, at[0], at[2]) < 3) {
      off++
      console.log("  tight start:", d.name, ways(can, at[0], at[2]))
    }
    // Can everything in it be walked up to from there?
    const seen = new Set<string>(),
      open: [number, number, number][] = [[at[0], at[2], at[1]]]
    seen.add(at[0].toFixed(1) + at[2].toFixed(1))
    const reach: [number, number][] = []
    while (open.length && seen.size < 200000) {
      const [x, z, y] = open.pop()!
      reach.push([x, z])
      for (const [u, w] of [
        [0.4, 0],
        [-0.4, 0],
        [0, 0.4],
        [0, -0.4],
      ]) {
        const id = (x + u).toFixed(1) + "," + (z + w).toFixed(1)
        if (seen.has(id)) continue
        const h = footing(ground, x + u, z + w, y)
        if (h === null) continue
        seen.add(id)
        open.push([x + u, z + w, h])
      }
    }
    for (const q of r.spots)
      if (
        !reach.some(
          ([x, z]) => hypot(x - X - q.at[0], z - Z - q.at[1]) < q.r - 0.2,
        )
      ) {
        off++
        console.log("  can't reach", q.label, "in", d.name)
      }
    const w = feet(
      d.name,
      X + r.start[0],
      Z + r.start[1],
      Y + 1.2 + (r.floor(r.start[0], r.start[1]) ?? 0),
      ground,
      20,
    )
    if (w && w.worst > 6) {
      off++
      console.log("  stuck in", d.name, JSON.stringify(w))
    }
  }
  console.log("rooms:", rooms, off, "bad")
  // ------------------------------------------------------------- on wheels
  for (const [name, long, wide, top, turnRate] of [
    ["moped", 1.2, 0.45, 19, 1.9],
    ["cruiser", 2.5, 0.95, 24, 1.45],
    ["plow", 3.5, 1.4, 14, 1.1],
    ["bus", 7.6, 1.4, 15, 0.72],
  ] as const) {
    let trouble = 0,
      rescues = 0,
      crashes = 0,
      runs = 0,
      reset = 0
    for (let q = 0; q < 160; q++) {
      const [, sx, sz] = starts[Math.floor(rand() * starts.length)]
      const b: Rolling = {
        x: sx,
        z: sz,
        yaw: rand() * 7,
        long,
        wide,
        v: 0,
        slip: 0,
        deep: 0,
        good: null,
      }
      let y = 0
      const open = (u: number, w: number) =>
        g.floor(u, w, y + 0.4 + long * 0.24) !== null
      let put = false
      find: for (let r = 0; r < 80; r++)
        for (let i = 0; i < Math.max(1, r * 6); i++) {
          const a = (i / Math.max(1, r * 6)) * PI * 2,
            u = sx + cos(a) * r * 0.8,
            w = sz + sin(a) * r * 0.8
          y = g.low(u, w) ?? -99
          if (y < -50) continue
          if (
            fits(open, b, u, w, b.yaw) &&
            [1, -1].some((k) =>
              [4, 8].every((d) =>
                fits(
                  open,
                  b,
                  u + sin(b.yaw) * d * k,
                  w + cos(b.yaw) * d * k,
                  b.yaw,
                ),
              ),
            )
          ) {
            b.x = u
            b.z = w
            put = true
            break find
          }
        }
      if (!put) continue
      runs++
      const home = [b.x, b.z] as const
      let gas = 1,
        pull = 0,
        next = 0,
        still = 0,
        worst = 0,
        ax = b.x,
        az = b.z,
        jam = 0
      for (let k = 0; k < 40 * 60; k++) {
        const dt = 1 / 60
        jam = Math.abs(b.v) < 1.2 ? jam + dt : Math.max(0, jam - dt)
        if (gas < 0) {
          if ((next -= dt) < 0) {
            gas = 1
            pull = -pull
            next = 1.4
          }
        } else if (jam > 0.5) {
          // As anybody would: back up on one lock, pull out on the other.
          gas = -1
          pull = rand() < 0.5 ? 1 : -1
          jam = 0
          next = 0.9 + rand() * 1.4
        } else if ((next -= dt) < 0) {
          pull = rand() < 0.4 ? 0 : rand() * 2 - 1
          next = 0.5 + rand() * 2
        }
        b.v += gas * (gas * b.v < 0 ? 24 : 9) * dt
        b.v *= Math.exp((-dt * 9) / top)
        b.v = Math.max(-top * 0.3, Math.min(top, b.v))
        const bite = Math.max(0.34, Math.min(1, Math.abs(b.v) / (top * 0.28))),
          t =
            pull *
            turnRate *
            bite *
            dt *
            ((Math.abs(b.v) > 0.4 ? b.v : gas) < 0 ? 1 : -1)
        b.slip *= Math.exp(-dt * 6)
        const bx = b.x,
          bz = b.z
        if (roll(open, b, t, dt) > 5) crashes++
        if (hypot(b.x - bx, b.z - bz) > 1.4) rescues++
        y =
          ((g.floor(
            b.x + sin(b.yaw) * long,
            b.z + cos(b.yaw) * long,
            y + 1 + long * 0.24,
          ) ?? y) +
            (g.floor(
              b.x - sin(b.yaw) * long,
              b.z - cos(b.yaw) * long,
              y + 1 + long * 0.24,
            ) ?? y)) /
          2
        if (hypot(b.x - ax, b.z - az) > 2.6) {
          ax = b.x
          az = b.z
          still = 0
        } else {
          still += dt
          worst = Math.max(worst, still)
          // The game puts it back on the road after this long.
          if (still > 4.5) {
            rescues++
            still = 0
            ;[b.x, b.z] = home
            b.v = b.slip = 0
          }
        }
      }
      if (worst > 9) {
        trouble++
        if (trouble < 9)
          console.log(
            "  ",
            name,
            "held up",
            worst.toFixed(0) + "s at",
            ax.toFixed(0),
            az.toFixed(0),
          )
      }
      void reset
    }
    console.log(
      name + ":",
      runs,
      "drives,",
      trouble,
      "held up over 9s,",
      rescues,
      "put back,",
      crashes,
      "crashes",
    )
  }
}
void run()
