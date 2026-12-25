// Drives every vehicle with wheels on an endless flat floor: how quick off the
// line, how fast, how long to stop, what a slide earns, and nothing ever NaN.
//     esbuild scripts/drive/test.ts --bundle --platform=node --format=esm --outfile=/tmp/drive.mjs && node /tmp/drive.mjs
import type { Engine } from "../../components/madison/engine"
import { motor, pad } from "../../components/madison/motor"
import { garage, rides, type Ride } from "../../components/madison/rides"
import type { Ground } from "../../components/madison/walk"

// Anything asked for that isn't here does nothing and gives itself back.
const nothing: unknown = new Proxy(function () {}, {
  get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing),
  apply: () => nothing,
})
const floor = {
  height: () => 0,
  foot: () => 0,
  wheels: () => [],
  street: () => null,
  water: () => 0,
}
const engine = new Proxy(floor, {
    get: (t, k) => (k in t ? t[k as keyof typeof t] : nothing),
  }) as unknown as Engine,
  map = new Proxy(
    { low: () => 0, at: () => 0, free: () => true, open: () => true },
    { get: (t, k) => (k in t ? t[k as keyof typeof t] : () => 0) },
  ) as unknown as Ground
const DT = 1 / 60
let bad = 0
for (const ride of rides as Ride[]) {
  const { kind, wet } = garage[ride]
  if (wet || (kind !== "car" && kind !== "bike")) continue
  let said = ""
  const m = motor(
      engine,
      map,
      ride,
      {
        sound: () => {},
        shout: (s: string) => (said = s || said),
        tricks: () => {},
      } as never,
      { stock: true, crowd: false },
    ),
    p = pad()
  m.put(0, 0, 0)
  let t = 0
  const go = (secs: number, each?: () => boolean | void) => {
    for (let i = 0; i < secs * 60; i++) {
      t += DT
      m.frame(DT, t, p)
      if (![m.me.x, m.me.y, m.me.z, m.me.v, m.me.yaw].every(Number.isFinite)) {
        bad++
        console.log(ride, "is nowhere")
        return
      }
      if (each?.()) return
    }
  }
  const top = m.spec.top
  let quick = 0,
    gears = 0
  p.gas = 1
  go(25, () => {
    if (!quick && m.me.v > top * 0.7) quick = t
    gears = Math.max(gears, m.dial.gear)
  })
  const fast = m.me.v
  // Hard over, with the back end out.
  p.x = 1
  p.odd = kind === "car"
  let lit = 0
  go(3.4, () => void (lit = Math.max(lit, m.dial.charge)))
  const kept = m.me.v
  p.x = 0
  p.odd = false
  go(0.6)
  const kicked = m.me.v
  p.gas = 1
  go(8)
  const from = m.me.v,
    t0 = t
  p.gas = -1
  go(9, () => m.me.v < 0.4)
  console.log(
    ride.padEnd(10),
    "70% at",
    quick.toFixed(1) + "s",
    "flat out",
    fast.toFixed(1) + "/" + top,
    "gears",
    gears,
    "slide",
    lit,
    kept.toFixed(0) + ">" + kicked.toFixed(0),
    said,
    "stops in",
    (t - t0).toFixed(1) + "s from",
    from.toFixed(0),
  )
  if (!quick || fast < top * 0.85) {
    bad++
    console.log("  too slow")
  }
}
console.log(bad ? bad + " wrong" : "all fine")
