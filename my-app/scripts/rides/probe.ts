// Rides everything in the garage around the real city, in a browser, and says
// where the camera ended up somewhere it shouldn't be: too near, inside
// something, under the ground, or jumping. Nothing is drawn, so it is quick.
// See probe.py, which bundles this and runs it.
import { createEngine } from "../../components/madison/engine"
import { motor, outfit, pad, type Motor } from "../../components/madison/motor"
import { garage, rides, type Ride } from "../../components/madison/rides"
import { looks, type Look } from "../../components/madison/rig"
import { ashore, bed, launch } from "../../components/madison/slipway"
import { nearestRamp, ramps } from "../../components/madison/stable"
import { themes } from "../../components/madison/themes"
import { knowTops, tallAt } from "../../components/madison/tops"
import { still } from "../../components/madison/Turntable"
import { dress } from "../../components/madison/tuning"
import { smoothed } from "../../components/madison/underfoot"
import { loadGround, type Ground } from "../../components/madison/walk"

const { hypot, max, min, sin, cos, abs, PI } = Math
type Start = [string, number, number, number]
// Places that are hard on a camera: hills, walls on both sides, bridges, the
// shore, the middle of the lake.
const land: Start[] = [
  ["State Street", -420, -14, -PI / 2],
  ["Bascom Hill", -1500, -10, -PI / 2],
  ["Observatory Drive", -1800, -160, -PI / 2],
  ["Observatory Drive, down", -2150, -200, PI / 2],
  ["Langdon Street", -960, -121, -PI / 2],
  ["Library Mall", -1210, -60, 0],
  ["East Campus Mall", -1208, 60, 0],
  ["Under Park Street bridge", -1330, 20, 0],
  ["University Avenue", -1430, 150, -PI / 2],
  ["Capitol Square", 122, -48, 0.8],
  ["Breese Terrace", -2026, 300, 0],
  ["Lakeshore Path", -1900, -390, -PI / 2],
  ["Behind the frats", -760, -160, 1.2],
  ["Alley off State", -640, 20, 2.2],
]
const water: Start[] = ramps.map((r) => [r.name, r.at[0], r.at[1], 0])
let seed = 11
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
let engine: Awaited<ReturnType<typeof createEngine>>, map: Ground
export async function start() {
  engine = (await createEngine(
    document.querySelector("canvas")!,
    "/map/",
  )) as typeof engine
  engine.setTheme(
    themes.find((t) => t.id === "summer")!,
    true,
  )
  await knowTops()
  map = smoothed(await loadGround("/map/"), engine.foot)
}
const host = {
  sound() {},
  shout() {},
  say() {},
}
export type Report = {
  ride: string
  look: Look
  where: string
  near: number
  inside: number
  low: number
  jumps: number
  worst: number
  dist: number
  far: number
  odd: string
}
// One ride from one place, at random, for as long as asked.
function drive(ride: Ride, look: Look, at: Start, secs: number): Report {
  const g = garage[ride],
    m: Motor = motor(engine, map, ride, host, { crowd: false, look }),
    p = pad(),
    out: Report = {
      ride,
      look,
      where: at[0],
      near: 0,
      inside: 0,
      low: 0,
      jumps: 0,
      worst: 0,
      dist: 1e9,
      far: 0,
      odd: "",
    }
  let [, x, z, a] = at
  if (g.wet) {
    const to = launch(bed(engine), map, x, z, g.long, g.wide, 90)
    if (!to) return { ...out, odd: "nowhere to launch" }
    ;({ x, z } = to)
    a = to.yaw
  }
  if (!m.put(x, z, a)) out.odd = "did not fit"
  const from = [m.me.x, m.me.z]
  let turn = 0,
    until = 0,
    gas = 1,
    ex = 0,
    ey = 0,
    ez = 0,
    mx = m.me.x,
    mz = m.me.z,
    my = m.me.y,
    cuts = m.cam.state().cuts
  const DT = 1 / 60
  for (let i = 0; i < secs * 60; i++) {
    const t = i * DT
    if (t > until) {
      until = t + 0.6 + rand() * 2.4
      turn = rand() < 0.35 ? 0 : rand() * 2 - 1
      gas = rand() < 0.82 ? 1 : -1
      p.boost = g.kind === "plane" ? rand() < 0.85 : rand() < 0.25
      p.odd =
        g.kind === "lift" || g.kind === "jets" ? rand() < 0.45 : rand() < 0.12
      p.low = rand() < 0.2
      p.y = g.kind === "bike" ? 0 : rand() * 2 - 1
    }
    p.x = turn
    p.gas = gas
    const f = m.frame(DT, t + 5, p),
      [u, v, w] = f.eye,
      moved = hypot(m.me.x - mx, m.me.y - my, m.me.z - mz)
    if (![u, v, w, ...f.look, f.fov].every(Number.isFinite))
      return { ...out, odd: "not a number" }
    // Set down somewhere else is a cut, not a jump.
    const cut = m.cam.state().cuts
    if (i > 0 && cut === cuts) {
      const step = hypot(u - ex, v - ey, w - ez) / DT,
        extra = step - moved / DT
      if (extra > 48) out.jumps++
      out.worst = max(out.worst, extra)
    }
    const d = hypot(u - m.me.x, v - m.me.y, w - m.me.z)
    if (look !== "hood") {
      out.dist = min(out.dist, d)
      if (d < min(3.4, g.back * 0.6)) out.near++
      if (m.cam.shut(u, v - 0.3, w)) out.inside++
    }
    if (v < max(0, engine.foot(u, w)) + 0.3) out.low++
    cuts = cut
    ex = u
    ey = v
    ez = w
    mx = m.me.x
    my = m.me.y
    mz = m.me.z
    out.far = max(out.far, hypot(mx - from[0], mz - from[1]))
  }
  m.drop()
  return out
}
export function all(secs: number, only?: Ride[]) {
  const list: Report[] = []
  for (const ride of only ?? rides) {
    const starts = garage[ride].wet ? water : land
    for (const look of looks)
      for (const s of starts)
        list.push(drive(ride, look, s, look === "behind" ? secs : secs / 2))
  }
  return list
}
// Whether each of the named ramps really has water, and the way back.
export const shores = () =>
  ramps.map((r) => {
    const to = launch(bed(engine), map, r.at[0], r.at[1], 3.6, 1.4, 90),
      back = to && ashore(bed(engine), map, to.x, to.z, 300)
    return {
      name: r.name,
      to: to && [Math.round(to.x), Math.round(to.z), +to.far.toFixed(1)],
      back: back && [Math.round(back.x), Math.round(back.z), back.far],
      self: nearestRamp(r.at[0], r.at[1]).name === r.name,
    }
  })
// Holds a wheelie with a simple rider and says how far it got.
export function wheelies() {
  return rides
    .filter((r) => garage[r].lift)
    .map((ride) => {
      const go = (skill: boolean) => {
        let why = ""
        const m = motor(
            engine,
            map,
            ride,
            { ...host, shout: (t: string) => void (why ||= t) },
            { crowd: false },
          ),
          p = pad()
        m.put(-260, -14, -PI / 2)
        let up = 0,
          most = 0,
          down = false,
          first = 0
        for (let i = 0; i < 60 * 14; i++) {
          const t = i / 60,
            on = m.dial.tilt < 2,
            tilt = on ? m.dial.tilt : -1.8
          p.gas =
            t < 1.4
              ? 1
              : skill
                ? tilt < 0.05
                  ? 1
                  : tilt > 0.3
                    ? -0.5
                    : 0.15
                : 1
          p.odd = t > 1.4 && (skill ? tilt < -0.25 : true)
          m.frame(1 / 60, t + 3, p)
          if (m.me.down) {
            down = true
            break
          }
          if (m.dial.tilt < 2) {
            first ||= t
            up += 1 / 60
            most = max(most, up)
          } else up = 0
        }
        m.drop()
        return { held: +most.toFixed(1), down, why, lifts: +first.toFixed(2) }
      }
      return { ride, skilled: go(true), greedy: go(false) }
    })
}
// Every one of them on one sheet, to look at.
export function sheet(
  list: Ride[],
  cols: number,
  wide = 200,
  high = 130,
  yaw = 0.8,
) {
  const c = document.createElement("canvas"),
    n = Math.ceil(list.length / cols)
  c.width = cols * wide
  c.height = n * high
  const k = c.getContext("2d")!
  k.fillStyle = "#4a3f78"
  k.fillRect(0, 0, c.width, c.height)
  list.forEach((r, i) => {
    const one = document.createElement("canvas")
    one.width = wide
    one.height = high
    still(one, outfit(r), yaw)
    k.drawImage(one, (i % cols) * wide, Math.floor(i / cols) * high)
    k.fillStyle = "#fff"
    k.font = "13px sans-serif"
    k.fillText(r, (i % cols) * wide + 5, Math.floor(i / cols) * high + 14)
  })
  return c.toDataURL()
}
export const tools = {
  get engine() {
    return engine
  },
  get map() {
    return map
  },
  motor,
  outfit,
  dress,
  garage,
  rides,
  pad,
  tallAt,
  sin,
  cos,
  abs,
}
