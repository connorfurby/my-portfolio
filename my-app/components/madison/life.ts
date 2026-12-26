// Everyone and everything that moves through the city: traffic, buses, people,
// boats, birds, and the things each theme brings out.
import { deckOf, footbridge } from "./mosse"
import type { Theme } from "./themes"
import {
  avenuePath,
  crossings,
  CYCLE,
  EAST_END,
  GREEN,
  lanes,
  middle,
  PACE,
  phaseAt,
  stopsAt,
  WEST_END,
} from "./avenue"
import { letterW } from "./glyphs"
import { critters } from "./critters"
import { folk, paintWonders, SHEET, wonders } from "./wonders"
import { ball, game, man, men } from "./football"
import { climbs, drive as observatoryDrive, park } from "./hill"
import { carts, fountain, stateLine } from "./mall"
import { johnson, march, plaza, RANDALL_X } from "./randall"
import { climb, FLOOR, inside, POOL, RINK, WELL } from "./bakke"
import {
  balcony,
  flights,
  HEART,
  levels,
  room,
  storey,
  tables,
  FLOOR as LOBBY,
} from "./morgridge"
import { stroll as gardenWalk } from "./garden"
import { inPark } from "./waterfront"
import { BEACH, COURTS, SELLERY, TURF } from "./west"
import { eased, traffic as driven, type Network } from "./roads"
import { homeward, lakePath, STAIR, willow } from "./dorm"
import { across, at237, langdon, LONG, spot } from "./langdon"
import { corners, FEET, FRONT, patios } from "./street"
import { aside, clear, sidestep, solid } from "./solid"
import { spread } from "./manners"
import { frames } from "./liveries"
import type * as Force from "./patrol"
import { perch } from "./underfoot"
const { sin, cos, min, max, PI, floor, abs, hypot, round } = Math
// How many people may still plan a way round things this frame.
let patience = 0
export const ration = () => {
  patience = 3
}
type P2 = [number, number]
type Height = (x: number, z: number) => number
type Box = (x: number, y: number, w: number, h: number, color: string) => void

export const stateStreet: P2[] = [-150, -273, -545, -874, -964, -1074].map(
  (x): P2 => [x, stateLine(x)],
)
const square: P2[] = [
  [0, -126],
  [126, 0],
  [0, 126],
  [-126, 0],
  [0, -126],
]
const hill: P2[] = [
  [-1262, -84],
  [-1400, -92],
  [-1540, -84],
]
const mall: P2[] = [
  [-1078, -21],
  [-1190, -21.5],
  [-1258, -23],
]
const eastMall: P2[] = [
  [-1206, -20],
  [-1208.5, 6],
  [-1208.5, 136],
]
const lawns: P2[][] = [
  [
    [-1168, -36],
    [-1202, -67],
  ],
  [
    [-1253, -36],
    [-1222, -67],
  ],
  [
    [-1168, -104],
    [-1202, -85],
  ],
  [
    [-1253, -104],
    [-1222, -85],
  ],
  [
    [-1168, -106],
    [-1168, -36],
  ],
]
const terrace: P2[] = [
  [-1180, -226],
  [-1246, -232],
  [-1330, -236],
]
const lakeshore: P2[] = [
  [-1390, -248],
  [-1560, -262],
  [-1760, -300],
]
const monona: P2[] = [
  [40, 560],
  [190, 410],
  [330, 270],
]
const breese: P2[] = [
  [-2195, 250],
  [-2200, 420],
  [-2198, 640],
]
class Path {
  cut: number[] = [0]
  // Which way it heads at each bend: halfway between before and after.
  ways: P2[]
  constructor(public pts: P2[]) {
    for (let i = 1; i < pts.length; i++)
      this.cut.push(
        this.cut[i - 1] +
          hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
      )
    this.ways = pts.map(([x, z], i): P2 => {
      const [a, b] = pts[max(0, i - 1)],
        [c, d] = pts[min(pts.length - 1, i + 1)],
        n = hypot(x - a, z - b) || 1,
        m = hypot(c - x, d - z) || 1,
        u = (x - a) / n + (c - x) / m,
        v = (z - b) / n + (d - z) / m,
        l = hypot(u, v) || 1
      return [u / l, v / l]
    })
  }
  get length() {
    return this.cut[this.cut.length - 1]
  }
  // Position and heading at a distance along the path, offset to one side. It
  // turns into each bend over a few metres, so nobody jumps from side to side.
  at(d: number, side: number, out: number[]) {
    let k = 1
    while (k < this.cut.length - 1 && d > this.cut[k]) k++
    const [x, z] = this.pts[k - 1],
      [u, v] = this.pts[k],
      n = this.cut[k] - this.cut[k - 1] || 1,
      s = d - this.cut[k - 1],
      q = s / n,
      near = min(n / 2, 7),
      a = max(0, 1 - s / near),
      b = max(0, 1 - (n - s) / near),
      f = a > 0 ? a * a * (3 - 2 * a) : b * b * (3 - 2 * b),
      w = this.ways[a > 0 ? k - 1 : k],
      gx = (u - x) / n,
      gz = (v - z) / n
    let dx = gx + (w[0] - gx) * f,
      dz = gz + (w[1] - gz) * f
    if (n < 9) {
      // Short pieces are one long bend.
      const g = this.ways[k - 1],
        h = this.ways[k]
      dx = g[0] + (h[0] - g[0]) * q
      dz = g[1] + (h[1] - g[1]) * q
    }
    const l = hypot(dx, dz) || 1
    dx /= l
    dz /= l
    out[0] = x + (u - x) * q - dz * side
    out[1] = z + (v - z) * q + dx * side
    out[2] = dx
    out[3] = dz
  }
}
const noise = (n: number) => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453
  return v - floor(v)
}

// How long a walk really takes, there and back: hills are slower going up, and
// a little slower coming down. Gives how far along anybody is by how much of the
// way they have done, so nobody has to add it up as they go.
function pacing(path: Path, floorAt: Height) {
  const n = max(2, round(path.length / 5)),
    step = path.length / n,
    o = [0, 0, 0, 0],
    high = Array.from({ length: n + 1 }, (_, i) => {
      path.at(i * step, 0, o)
      return floorAt(o[0], o[1])
    }),
    walk = (dir: 1 | -1) => {
      const sum = [0]
      for (let i = 0; i < n; i++) {
        const k = dir > 0 ? i : n - i,
          g = (high[k + dir] - high[k]) / step
        sum.push(
          sum[i] + step / (g > 0 ? max(0.55, 1 - g * 2.2) : max(0.75, 1 + g)),
        )
      }
      const all = sum[n],
        to = new Float32Array(n * 2 + 1)
      for (let i = 1, k = 0; i <= n * 2; i++) {
        const e = (i / (n * 2)) * all
        while (k < n - 1 && sum[k + 1] < e) k++
        to[i] = (k + (e - sum[k]) / (sum[k + 1] - sum[k])) * step
      }
      return [to, all] as const
    },
    [out, up] = walk(1),
    [home, down] = walk(-1)
  return {
    out,
    home,
    up,
    down,
    at(to: Float32Array, q: number) {
      const u = max(0, min(1, q)) * (to.length - 1),
        k = min(to.length - 2, floor(u))
      return to[k] + (to[k + 1] - to[k]) * (u - k)
    },
  }
}
// ------------------------------------------------------------------ vehicles
type Ride = {
  bus: boolean
  // Half as long as it is, when that is out of the ordinary.
  half?: number
  tint: number[]
  // University Avenue keeps its own time: which lane, and how far along it.
  lane?: number
  run?: (t: number) => number
}
type Eye = { x: number; y: number; z: number; dx: number; dz: number }
const paints = [
  [0.54, 0.5, 0.62],
  [0.2, 0.18, 0.33],
  [0.72, 0.16, 0.23],
  [0.95, 0.85, 0.74],
  [0.23, 0.35, 0.56],
  [0.4, 0.38, 0.48],
  [0.91, 0.48, 0.27],
]
export function traffic(
  foot: Height,
  net: Network,
  // Who has a job to do. Handed in, since they are drawn with everybody else.
  { hire, patrol }: Pick<typeof Force, "hire" | "patrol">,
) {
  const rides: Ride[] = []
  // University Avenue, westbound only. Platoons ride a green wave, so the gap
  // behind each one is when people cross. Buses use the red lane and dwell at
  // both stations for a whole signal cycle.
  const block = PACE * CYCLE,
    span = block * 9,
    enter = -950
  const shift = (EAST_END - enter) / PACE
  const own = (lane: number, bus: boolean, run: Ride["run"], s: number) =>
    rides.push({
      bus,
      tint: bus ? [0.94, 0.9, 0.93] : paints[floor(noise(s + 9) * 7)],
      lane,
      run,
    })
  for (let i = 0; i < 9; i++)
    lanes.cars.forEach((lane, j) => {
      for (let k = 0; k < 4; k++) {
        const s = i * 17 + j * 5 + k
        if (noise(s + 2) > 0.82) continue
        const phase = 0.04 + (k + 0.15 + noise(s) * 0.5) * 0.094,
          lag = phase * block - shift * PACE
        own(
          lane,
          false,
          (t) => (((t * PACE - lag + i * block) % span) + span) % span,
          s,
        )
      }
    })
  const halts = stopsAt.map((x) => enter - x),
    loop = span / PACE + CYCLE * stopsAt.length
  for (const c of [0, 1, 3, 4, 6, 8, 9])
    own(
      lanes.bus,
      true,
      (t) => {
        const u =
          (((t - 0.22 * CYCLE + shift + c * CYCLE) % loop) + loop) % loop
        // Ten seconds down, twelve at the curb, ten back up to speed.
        let lost = 0
        for (const d of halts) {
          const q = u - lost - (d - 45) / PACE
          if (q <= 0) break
          if (q >= 32) {
            lost += 22
            continue
          }
          return q < 10
            ? d - 45 + PACE * (q - (q * q) / 20)
            : q < 22
              ? d
              : d + (PACE * (q - 22) ** 2) / 20
        }
        return (u - lost) * PACE
      },
      c,
    )
  // Everybody else drives for themselves, on the streets as they really run.
  const own_ = rides.length
  // Past the stadium the avenue turns into Campus Drive, and so do they.
  const beyond = new Path(
      eased(
        net.edges
          .filter((e) => e.after)
          .flatMap((e) => e.pts)
          .sort((a, b) => b[0] - a[0])
          .filter(([x], i, l) => !i || l[i - 1][0] - x > 0.5),
        5,
        30,
      ),
    ),
    west = beyond.pts[0][0],
    // Whether each one has come into the picture yet. They only do it behind
    // somebody's back.
    out_ = new Uint8Array(own_).fill(1),
    across = new Float32Array(own_).fill(1e6),
    town = driven(net, 190, (n) => {
      for (let i = 0; i < own_; i++) {
        const d = across[i] - n.x,
          half = rides[i].bus ? 9.4 : 2.9
        if (!out_[i] && d > -14 - half && d < 24 + half) return true
      }
      return false
    })
  hire(town.cars)
  town.cars.forEach((c, i) =>
    rides.push({
      bus: c.bus,
      half: c.role && frames[c.role].half,
      tint: c.role
        ? frames[c.role].tint
        : c.bus
          ? [0.94, 0.9, 0.93]
          : paints[floor(noise(i * 3 + 9) * 7)],
    }),
  )
  const beat = patrol(town, net, foot, own_)
  function season(snow: boolean) {
    beat.season(snow)
    town.cars.forEach((c, i) => {
      if (!c.role) return
      rides[own_ + i].half = frames[c.role].half
      rides[own_ + i].tint = frames[c.role].tint
    })
  }
  const seat = [0, 0, 0, 0],
    // How high each axle has got to: a kerb takes a moment to climb.
    axles = new Float32Array(rides.length * 2).fill(1e6),
    // Seconds each one has spent waiting for somebody to get out of the road.
    late = new Float64Array(rides.length),
    held = new Uint8Array(rides.length)
  let last = 0,
    beats = 0
  // Shoved out of its lane by something, sliding to a stop, and then driving
  // itself back.
  type Hit = {
    x: number
    z: number
    a: number
    vx: number
    vz: number
    va: number
    t: number
  }
  const hits: (Hit | null)[] = rides.map(() => null),
    were = new Float32Array(rides.length * 2),
    speed = new Float32Array(rides.length * 2)
  const boxed = (i: number) => rides[i].half ?? (rides[i].bus ? 9.4 : 2.9)
  function knock(i: number, vx: number, vz: number, va: number) {
    const h = (hits[i] ??= { x: 0, z: 0, a: 0, vx: 0, vz: 0, va: 0, t: 0 })
    h.vx += vx
    h.vz += vz
    h.va = max(-3, min(3, h.va + va))
    h.t = 0
    if (i >= own_) town.cars[i - own_].held = true
  }
  function shunt(dt: number, place: Float32Array, turn: Float32Array) {
    for (let i = 0; i < rides.length; i++) {
      const h = hits[i],
        x = place[i * 3],
        z = place[i * 3 + 2]
      if (h && dt > 0) {
        h.t += dt
        const v = hypot(h.vx, h.vz)
        if (v > 0.2 || h.t < 1.8) {
          const slow = max(0, 1 - (dt * 8.5) / max(0.01, v)),
            u = h.x + h.vx * dt,
            w = h.z + h.vz * dt
          // Off a building, a tree or a bench.
          if (solid.at(x + u, z + w)) {
            h.vx *= -0.35
            h.vz *= -0.35
          } else {
            h.x = u
            h.z = w
          }
          h.vx *= slow
          h.vz *= slow
          h.a += h.va * dt
          h.va *= max(0, 1 - dt * 3)
          // Whatever it slides into gets a share.
          if (v > 2)
            for (let j = 0; j < rides.length; j++) {
              if (j === i || (hits[j]?.t ?? 9) < 0.4) continue
              const a = place[j * 3] + (hits[j]?.x ?? 0) - x - h.x,
                b = place[j * 3 + 2] + (hits[j]?.z ?? 0) - z - h.z
              if (abs(a) > 12 || abs(b) > 12) continue
              const dx = turn[j * 2],
                dz = turn[j * 2 + 1],
                reach = 2.6
              if (
                abs(a * dx + b * dz) > boxed(j) + reach ||
                abs(a * dz - b * dx) > 1.3 + reach * 0.7 ||
                h.vx * a + h.vz * b < 0
              )
                continue
              const share = rides[j].bus ? 0.18 : 0.6
              knock(j, h.vx * share, h.vz * share, h.va * -0.5)
              h.vx *= 0.35
              h.vz *= 0.35
              break
            }
        } else {
          // Shaken but fine: straightens up and pulls back into the lane.
          const far = hypot(h.x, h.z),
            k = min(1, (dt * (1.2 + far)) / max(0.05, far))
          h.x -= h.x * k
          h.z -= h.z * k
          let a = h.a % (PI * 2)
          if (a > PI) a -= PI * 2
          if (a < -PI) a += PI * 2
          h.a = a * max(0, 1 - dt * 2.4)
          if (far < 0.06 && abs(h.a) < 0.03) {
            hits[i] = null
            if (i >= own_) town.cars[i - own_].held = false
          }
        }
      }
      const g = hits[i]
      if (g) {
        const dx = turn[i * 2],
          dz = turn[i * 2 + 1],
          s = sin(g.a),
          c = cos(g.a)
        place[i * 3] = x + g.x
        place[i * 3 + 2] = z + g.z
        turn[i * 2] = dx * c - dz * s
        turn[i * 2 + 1] = dx * s + dz * c
      }
      // How fast it is really going, for whoever it runs into.
      if (dt > 0) {
        const u = (place[i * 3] - were[i * 2]) / dt,
          w = (place[i * 3 + 2] - were[i * 2 + 1]) / dt,
          ok = hypot(u, w) < 40
        speed[i * 2] = ok ? u : 0
        speed[i * 2 + 1] = ok ? w : 0
      }
      were[i * 2] = place[i * 3]
      were[i * 2 + 1] = place[i * 3 + 2]
    }
  }
  // Brakes for whoever is on foot in front, and for whoever is braking.
  function brake(
    t: number,
    who: P2[] | null,
    place: Float32Array,
    turn: Float32Array,
  ) {
    const dt = min(0.1, max(0, t - last))
    last = t
    for (let i = 0; i < own_; i++) {
      const was = held[i]
      held[i] = hits[i] ? 1 : 0
      if (held[i]) {
        late[i] += dt
        continue
      }
      if (!who?.length) continue
      const x = place[i * 3],
        z = place[i * 3 + 2],
        dx = turn[i * 2],
        dz = turn[i * 2 + 1],
        front = rides[i].bus ? 9.4 : 2.9
      if (abs(who[0][0] - x) > 150 || abs(who[0][1] - z) > 150) continue
      if (
        who.some(([a, b]) => {
          const u = a - x,
            v = b - z,
            ahead = u * dx + v * dz
          return (
            ahead > front * 0.4 &&
            ahead < front + (rides[i].bus ? 8 : 6) &&
            abs(u * dz - v * dx) < 2.6
          )
        })
      )
        held[i] = 1
      else
        for (let j = 0; j < own_; j++) {
          if (j === i || (!held[j] && !was)) continue
          const a = place[j * 3] - x,
            b = place[j * 3 + 2] - z,
            far = a * dx + b * dz
          if (
            far > 0 &&
            far < front + (rides[j].bus ? 9.4 : 2.9) + 2.4 &&
            abs(a * dz - b * dx) < 2 &&
            turn[j * 2] * dx + turn[j * 2 + 1] * dz > 0.5
          ) {
            held[i] = 1
            break
          }
        }
      if (held[i]) late[i] += dt
    }
  }
  // The lamps at both ends, wherever the nose is pointing.
  function lampsAt(
    lights: Float32Array,
    i: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    half: number,
    slope: number,
  ) {
    const k = i * 6
    lights[k] = x + dx * half
    lights[k + 1] = y + 1 + slope * half
    lights[k + 2] = z + dz * half
    lights[k + 3] = x - dx * half
    lights[k + 4] = y + 1.1 - slope * half
    lights[k + 5] = z - dz * half
  }
  // Sets it down with all its wheels on the road, and its lamps where they are.
  function stand(
    i: number,
    dt: number,
    place: Float32Array,
    turn: Float32Array,
    tilt: Float32Array,
    lights: Float32Array,
    near: boolean,
  ) {
    const x = place[i * 3],
      z = place[i * 3 + 2],
      dx = turn[i * 2],
      dz = turn[i * 2 + 1],
      bus = rides[i].bus,
      base = i < own_ ? 3.4 : town.cars[i - own_].base,
      f = bus ? 6.2 : base / 2,
      b = bus ? 6 : base / 2,
      half = boxed(i)
    // Too far off to see its wheels: it keeps going up or down as it was, and
    // looks at the road every few frames.
    if (!near && (beats + i) % 4 && axles[i * 2] < 1e5) {
      const v = hypot(speed[i * 2], speed[i * 2 + 1]),
        rise = Math.tan(tilt[i * 2]),
        up = rise * v * dt
      axles[i * 2] += up
      axles[i * 2 + 1] += up
      place[i * 3 + 1] = axles[i * 2 + 1] + rise * b
      lampsAt(lights, i, x, place[i * 3 + 1], z, dx, dz, half, rise)
      return
    }
    perch(foot, x, z, dx, dz, f, b, near ? (bus ? 1.3 : 1) : 0, seat)
    const long = f + b,
      rise = Math.tan(seat[1]) * long
    let yf = seat[0] + (rise * f) / long,
      yb = yf - rise
    const was = axles[i * 2],
      had = axles[i * 2 + 1],
      v = hypot(speed[i * 2], speed[i * 2 + 1]),
      step = (0.5 + v * 0.42) * dt
    if (abs(was - yf) < 1.5 && abs(had - yb) < 1.5) {
      yf = was + max(-step, min(step, yf - was))
      yb = had + max(-step, min(step, yb - had))
    }
    axles[i * 2] = yf
    axles[i * 2 + 1] = yb
    const y = yb + ((yf - yb) * b) / long,
      slope = (yf - yb) / long
    place[i * 3 + 1] = y
    tilt[i * 2] = Math.atan(slope)
    tilt[i * 2 + 1] = seat[2]
    lampsAt(lights, i, x, y, z, dx, dz, half, slope)
    if (i >= own_) town.cars[i - own_].grade = slope
  }
  // Writes x y z, heading, how it leans, then the same car's lights at both ends.
  function move(
    t: number,
    place: Float32Array,
    turn: Float32Array,
    tilt: Float32Array,
    lights: Float32Array,
    who: P2[] | null = null,
    eye: Eye = { x: -900, y: 0, z: 60, dx: 1, dz: 0 },
  ) {
    const dt = min(0.1, max(0, t - last))
    beat.step(dt, t, eye)
    town.step(t, dt, eye, who)
    for (let i = 0; i < town.cars.length; i++) {
      const k = own_ + i
      place[k * 3] = town.place[i * 3]
      place[k * 3 + 2] = town.place[i * 3 + 2]
      turn[k * 2] = town.turn[i * 2]
      turn[k * 2 + 1] = town.turn[i * 2 + 1]
    }
    brake(t, who, place, turn)
    for (let i = 0; i < own_; i++) {
      const r = rides[i],
        x = enter - r.run!(t - late[i]),
        l = hypot(1, 0.0168),
        k = max(0, min(1, (west + 60 - x) / 60))
      if (x > across[i] + 200) out_[i] = 1
      across[i] = x
      if (out_[i]) {
        const u = x - eye.x,
          v = middle(x) - eye.z,
          d = hypot(u, v)
        if (
          d > (eye.y > 60 ? 0 : 170) &&
          (d > 420 || u * eye.dx + v * eye.dz < 0)
        )
          out_[i] = 0
      }
      place[i * 3] = x
      place[i * 3 + 2] = middle(x) + r.lane!
      turn[i * 2] = -1 / l
      turn[i * 2 + 1] = -0.0168 / l
      if (!k) continue
      // Heading west, so north is to the right.
      const side =
        -r.lane! * (1 - k) + k * (r.bus ? 3.6 : 0.9 - (r.lane! + 0.3) * 0.68)
      if (x > west) {
        place[i * 3 + 2] = middle(x) - side
        continue
      }
      beyond.at(west - x, side, seat)
      place[i * 3] = seat[0]
      place[i * 3 + 2] = seat[1]
      turn[i * 2] = seat[2]
      turn[i * 2 + 1] = seat[3]
    }
    shunt(dt, place, turn)
    beats++
    const reach = 220 + eye.y * 2
    for (let i = 0; i < rides.length; i++) {
      if (i < own_ && out_[i]) {
        place[i * 3 + 1] = -90
        lights.fill(-90, i * 6, i * 6 + 6)
        axles[i * 2] = 1e6
        continue
      }
      stand(
        i,
        dt,
        place,
        turn,
        tilt,
        lights,
        abs(place[i * 3] - eye.x) < reach &&
          abs(place[i * 3 + 2] - eye.z) < reach,
      )
    }
  }
  return { rides, move, knock, speed, hits, town, own: own_, beat, season }
}

// -------------------------------------------------------------------- actors
export const ROWS = SHEET
export const K = {
  // Three people and a fan, four steps each.
  walk: 88,
  bike: 30,
  brolly: 32,
  skate: 34,
  fisher: 36,
  hockey: 37,
  snowman: 38,
  shanty: 39,
  iceboat: 40,
  eight: 41,
  kayak: 42,
  flamingo: 43,
  pumpkin: 44,
  fir: 45,
  tentRed: 47,
  tentBlue: 48,
  gull: 49,
  bat: 51,
  balloon: 53,
  blimp: 55,
  kite: 56,
  dog: 57,
  fan: 100,
  cart: 60,
  sup: 61,
  lantern: 62,
  sail: 16,
  ball: 63,
  // Four poses each: set, two running, arms up.
  red: 64,
  white: 68,
  band: 72,
  cheer: 74,
  referee: 76,
  sitting: 77,
  // Wild things, two steps each, and the rovers that bring lunch.
  badger: 104,
  squirrel: 106,
  goose: 108,
  robot: 110,
  turkey: 112,
  rabbit: 114,
  // Two more people, four steps each.
  phone: 116,
  dress: 120,
}
type Actor = {
  kind: number
  frames: number
  rate: number
  size: number
  seed: number
  // Fills x, y, z and the heading used to decide which way it faces. A fifth
  // value, when set, picks the picture.
  go: (t: number, o: number[]) => void
  // The sidewalk's own walker behind it, if there is one.
  who?: Passer
  // Drawn up close as this figure instead of the usual one for its kind.
  wear?: number
  // Stays in one spot: 1 can be nudged along to make room, 2 can't.
  stands?: 1 | 2
}
export const ACTORS = 10500
export const person = (k: number) =>
  (k >= K.bike && k <= K.fisher) ||
  (k >= K.eight && k <= K.kayak) ||
  k === K.sup ||
  k === K.dog ||
  (k >= K.walk && k < K.walk + 16) ||
  (k >= K.phone && k < K.phone + 8)
// Somebody the streets are looking after: see walkers in roads.ts.
export type Passer = {
  x: number
  y: number
  z: number
  dx: number
  dz: number
  // Flat on their back, so the walk waits for them.
  held?: boolean
}
export function cast(
  theme: Theme,
  height: Height,
  moored: P2[] = [],
  passers: Passer[] = [],
  // People somebody else has already put down, as x, y and z in turn.
  others = new Float32Array(0),
  // The lie of the land, for whatever was built from that instead.
  land = height,
  // The Lakeshore Path as it is painted, and what people run in.
  shore: P2[] = lakePath,
  kit: number[] = [],
) {
  // `height` here is the ground as drawn, so feet go straight on it.
  const { life } = theme,
    list: Actor[] = []
  const add = (
    kind: number,
    size: number,
    go: Actor["go"],
    frames = 1,
    rate = 0,
    who?: Passer,
  ) => {
    // In some scenes the streets belong to somebody else, or to nobody.
    if (life.folk === "none" && kind >= K.red && kind < 88) return
    if (life.folk && person(kind)) {
      if (life.folk === "none") return
      kind = folk[life.folk]
      frames = 2
      rate = rate || 3.2
      if (size < 2.6) size = 3.1
    }
    const steps =
      frames > 1 &&
      // Animals and rovers only have the two.
      ((kind >= K.walk && kind < K.badger) || (kind >= K.phone && kind < 144))
    // Anyone on the move steps round what they would otherwise walk into.
    if (rate > 0 && person(kind)) {
      const plan = go
      let ex = 0,
        ez = 0,
        was = 0
      go = (t, o) => {
        plan(t, o)
        if (!solid.ready) return
        let to: [number, number] | null = null
        if (solid.at(o[0], o[2]) && abs(o[1] - height(o[0], o[2])) < 2.5)
          to = clear(o[0], o[2])
        // Round it at a walk.
        const u = (to ? to[0] : 0) - ex,
          v = (to ? to[1] : 0) - ez,
          k = min(0.12, (max(0, min(0.3, t - was)) * 1.5) / (hypot(u, v) || 1))
        was = t
        ex += u * k
        ez += v * k
        if (abs(ex) + abs(ez) < 0.02) return
        o[0] += ex
        o[2] += ez
      }
    }
    if (list.length < ACTORS)
      list.push({
        kind,
        size,
        go,
        frames: steps ? 4 : frames,
        rate: steps ? rate * 1.9 : rate,
        seed: list.length,
        who,
      })
  }
  const still = (
    kind: number,
    size: number,
    x: number,
    z: number,
    y?: number,
  ) => {
    const h = y ?? max(0.25, height(x, z)),
      face = noise(x + z) > 0.5 ? 1 : -1,
      had = list.length
    add(kind, size, (_, o) => {
      o[0] = x
      o[1] = h
      o[2] = z
      o[3] = face
      o[4] = 0
    })
    if (list.length > had)
      list[had].stands = kind >= K.sitting && kind < K.sitting + 3 ? 2 : 1
  }
  // People stroll one way, turn around, and stroll back.
  function crowd(
    pts: P2[],
    n: number,
    spread: number,
    pick?: number,
    floorAt = (x: number, z: number) => max(0.3, height(x, z)),
    // Where a road runs down the middle: how far out its kerb is. Walkers keep
    // to the sidewalk and bikes ride near the edge of the road.
    kerb = 0,
    // Runners: how fast, from and to, and what in. Couples walk side by side,
    // and `dogs` gives everybody one.
    {
      quick,
      wear = [],
      pairs = false,
      dogs = false,
    }: {
      quick?: [number, number]
      wear?: number[]
      pairs?: boolean
      dogs?: boolean
    } = {},
  ) {
    const path = new Path(pts),
      L = path.length
    let slope: ReturnType<typeof pacing> | undefined,
      before = 0
    for (let i = 0; i < n; i++) {
      const twin = pairs && i % 2 === 1,
        s = twin ? before : list.length + 1,
        r = noise(s),
        way = r > 0.5 ? 1 : -1,
        bike = !pick && !quick && !pairs && !dogs && !theme.snow && i % 9 === 4,
        near = kerb || spread * 0.45,
        side =
          way *
            (kerb && bike
              ? kerb * 0.6
              : near + (spread - near) * noise(s + 40)) +
          (twin ? 1.3 : 0)
      before = s
      const pace = quick
          ? quick[0] + (quick[1] - quick[0]) * noise(s + 3)
          : (pairs ? 0.95 : 1.1) + noise(s + 3) * (pairs ? 0.3 : 0.8),
        from = noise(s + 8) * L * 2
      const dog = dogs || (!pick && !quick && !pairs && i % 11 === 6)
      const kind =
        pick ??
        (bike
          ? K.bike
          : life.umbrellas && r > 0.25
            ? K.brolly
            : life.fans && r > 0.2
              ? K.fan
              : [K.walk, K.walk + 4, K.walk + 8, K.phone, K.dress][
                  floor(noise(s + 17 + (twin ? 9 : 0)) * 5)
                ])
      const v = bike ? 5 : pace,
        room = max(spread, abs(side)) + 7
      // Worked out the first time they are needed, a few people at a time.
      let line: Float32Array | null | undefined
      const go: Actor["go"] = (t, o) => {
        slope ??= pacing(path, floorAt)
        const e = (from + t * v) % (slope.up + slope.down),
          back = e > slope.up,
          on = back
            ? L - slope.at(slope.home, (e - slope.up) / slope.down)
            : slope.at(slope.out, e / slope.up)
        if (line === undefined && solid.ready && patience > 0) {
          patience--
          line = sidestep((a, b, c) => path.at(a, b, c), L, side, room).line
        }
        path.at(on, side + aside(line ?? null, on), o)
        const w = back ? -1 : 1,
          ux = o[2],
          uz = o[3],
          z = o[1],
          // Turning round at the end takes a step or two: out toward the edge
          // of the walk, and back.
          near = min(1, max(0, min(on, L - on) / max(0.9, v * 0.6))),
          q =
            side < 0 ? -Math.sqrt(1 - near * near) : Math.sqrt(1 - near * near)
        o[0] += -uz * q * 0.35
        o[2] = z + ux * q * 0.35
        o[1] = floorAt(o[0], o[2])
        o[3] = ux * w * near - uz * q
        o[4] = uz * w * near + ux * q
      }
      const had = list.length
      add(kind, 3.1, go, 2, bike ? 5 : 3.2)
      if (wear.length && list.length > had && !life.folk && !theme.snow)
        list[had].wear = wear[i % wear.length]
      if (dog)
        add(
          K.dog,
          2.6,
          (t, o) => {
            go(t + 1.6, o)
          },
          1,
        )
    }
  }
  const many = life.people ?? 1,
    n = (v: number) => round(v * many)
  // First the ones out on the ordinary streets, all over town.
  passers.slice(0, round(passers.length * min(1, many))).forEach((w, i) => {
    const r = noise(i + 5),
      kind =
        life.umbrellas && r > 0.25
          ? K.brolly
          : life.fans && r > 0.3
            ? K.fan
            : [K.walk, K.walk + 4, K.walk + 8, K.phone, K.dress][
                floor(noise(i + 17) * 5)
              ],
      go: Actor["go"] = (_, o) => {
        o[0] = w.x
        o[1] = w.y
        o[2] = w.z
        o[3] = w.dx
        o[4] = w.dz
      }
    add(kind, 3.1, go, 2, 3.2, w)
    if (i % 13 === 6) {
      // Out in front on a lead, and in no hurry to turn round.
      let x = w.x,
        z = w.z,
        was = 0
      add(K.dog, 2.6, (t, o) => {
        const u = w.x + w.dx * 1.6 - x,
          v = w.z + w.dz * 1.6 - z,
          d = hypot(u, v),
          k = d > 5 ? 1 : min(1, (max(0, min(0.3, t - was)) * 2.6) / (d || 1))
        was = t
        x += u * k
        z += v * k
        o[0] = x
        o[1] = height(x, z)
        o[2] = z
        o[3] = w.dx + u
        o[4] = w.dz + v
      })
    }
  })
  // State Street: both sidewalks all the way down, and the street itself once
  // the buses have turned off.
  const pavement = height
  const packed = min(1.7, max(0.75, many))
  crowd(stateStreet, round(330 * packed), 8.6, undefined, pavement, 5.2)
  crowd(
    [
      [FEET - 8, stateLine(FEET - 8)],
      [-874, stateLine(-874)],
      [-1074, stateLine(-1074)],
    ],
    round(150 * packed),
    3.8,
    undefined,
    pavement,
  )
  // Langdon Street: both sidewalks, the corners, and everyone out on the lawns.
  const lawn = height
  crowd(langdon, round(210 * packed), 9.8, undefined, lawn, 7.7)
  for (const [, c, w] of across)
    for (const q of [-1, 1])
      crowd(
        [-9, 9].map((d): P2 => {
          const [x, z] = spot(c + q * (w + 2), d)
          return [x, z]
        }),
        round(4 * packed),
        1,
        undefined,
        lawn,
      )
  // Knots of people: how far down, how far over, how many, and what they do.
  for (const [s, q, n, kind] of [
    [62, -14, 6, K.cheer],
    [74, -22, 5, K.cheer],
    [112, -13, 5, K.walk],
    [160, 11.6, 6, K.walk],
    [186, 13, 5, K.walk],
    [206, -14, 6, K.walk],
    [276, -13, 7, K.walk],
    [306, -13, 5, K.walk],
    [352, -17, 6, K.fan],
    [391, -15, 8, K.fan],
    [398, -21, 6, K.cheer],
    [404, 12, 9, K.fan],
    [416, 12, 6, K.walk],
    [452, 14, 7, K.fan],
    [513, -12.6, 5, K.fan],
    [557, -12, 6, K.walk],
    [588, -13, 6, K.walk],
    [742, -11.6, 4, K.walk],
  ])
    for (let i = 0; i < round(n * packed); i++) {
      const j = s * 7 + i * 13,
        [x, z] = spot(
          s + (noise(j) - 0.5) * 9,
          q + (noise(j + 5) - 0.5) * (theme.snow ? 2 : 3.4),
        ),
        pose =
          kind === K.walk
            ? K.walk + floor(noise(j + 9) * 3) * 4
            : kind === K.cheer
              ? K.cheer + (i % 2)
              : life.fans || noise(j + 3) > 0.4
                ? K.fan
                : K.walk
      still(pose, 3, x, z, lawn(x, z))
    }
  // The party at 237. They dance on the lawn, line the walk, lean on the balcony
  // and spill over the curb. In the snow they do it in coats.
  const dance = (x: number, z: number, y: number, k = K.cheer) => {
    const q = noise(x * 3 + z),
      beat = 2.1,
      had = list.length
    add(
      k,
      3,
      (t, o) => {
        o[0] = x + sin(t * beat + q * 9) * 0.22
        o[1] = y + abs(sin(t * beat * 1.5 + q * 3)) * 0.34
        o[2] = z
        o[3] = q > 0.5 ? 1 : -1
        o[4] = 0
      },
      2,
      1.5 + q,
    )
    if (list.length > had) list[had].stands = 1
  }
  for (const [u0, u1, v0, v1, n, part] of [
    // In front of the stage, the walk, the heart, the sidewalk and the curb.
    [8.4, 18, 6.2, 11.6, 60, 0.9],
    [-6, 5.4, 5.8, 9.8, 34, 0.5],
    [-15, -7.6, 1.6, 9.4, 32, 0.4],
    [-14, 19, 9.6, 14.2, 74, 0.6],
    [18, 27, 2, 10, 24, 0.4],
  ])
    for (let i = 0; i < round(n * packed); i++) {
      const j = i * 7.3 + u0 * 3 + v0,
        [x, z] = at237(
          u0 + (u1 - u0) * noise(j),
          v0 + (v1 - v0) * noise(j + 31),
        ),
        y = lawn(x, z)
      if (noise(j + 5) < part)
        dance(
          x,
          z,
          y,
          noise(j + 8) < 0.34
            ? K.cheer
            : noise(j + 8) < 0.46
              ? K.fan
              : K.walk + (i % 3) * 4,
        )
      else
        still(
          noise(j + 9) < 0.3 ? K.fan : K.walk + floor(noise(j + 2) * 3) * 4,
          3,
          x,
          z,
          y,
        )
    }
  {
    const [hx, hz] = at237(0, 0),
      base = land(hx, hz) + 0.3
    // On the steps, along the balcony, and the DJ.
    for (let i = 0; i < 9; i++) {
      const [x, z] = at237(-3 + (i % 5) * 0.9, 4.9 - floor(i / 3) * 0.8)
      still(K.walk + (i % 3) * 4, 3, x, z, base + 0.4 + floor(i / 3) * 0.6)
    }
    for (let i = 0; i < 8; i++) {
      const [x, z] = at237(-5.9 + i * 1.3, i % 2 ? 1.25 : 1.75)
      dance(x, z, base + 6.1 * 1.3, i % 3 ? K.cheer : K.fan)
    }
    const [x, z] = at237(13, 2.9)
    dance(x, z, base + 1.2)
  }
  // Move-in day never quite ends: a few more strolling the middle blocks.
  crowd(
    [0.4, 0.5, 0.6].map((t): P2 => {
      const [x, z] = spot(LONG * t, 12)
      return [x, z]
    }),
    round(12 * packed),
    1,
    undefined,
    lawn,
  )
  // Dinner on the patios, two to a table.
  if (!theme.snow)
    for (const s of patios) {
      const w = s.from - s.to,
        x = (s.from + s.to) / 2,
        out = -s.side,
        z = stateLine(x) + s.side * FRONT + out * 2.7
      for (let u = 1.8, j = 0; u < w - 1; u += 2.7, j++)
        for (const q of [-1, 1])
          if (noise(x + u * 3 + q) < 0.86)
            still(
              K.sitting + ((j + q + 1) % 3),
              3,
              x - out * (w / 2) + out * u + q,
              z,
              pavement(x, z),
            )
    }
  // Buskers, and a ring of people listening.
  for (const x of [-398, -640, -838, -1012]) {
    const z = stateLine(x) + 5.4
    for (let i = 0; i < round(9 * packed); i++) {
      const a = PI * (0.1 + (i / 9) * 0.8)
      still(
        K.walk + (i % 3) * 4,
        3,
        x + cos(a) * 3.6,
        z - 1 - sin(a) * 3,
        pavement(x, z),
      )
    }
    add(
      K.band,
      3.1,
      (_, o) => {
        o[0] = x
        o[1] = pavement(x, z)
        o[2] = z
        o[3] = 1
        o[4] = 0
      },
      2,
      3,
    )
  }
  // Crossing at each corner.
  for (const [, c, w] of corners)
    for (const q of [-1, 1])
      crowd(
        [
          [c + q * (w + 1.6), stateLine(c) - 9],
          [c + q * (w + 1.6), stateLine(c) + 9],
        ],
        round(5 * packed),
        1.2,
        K.walk + (round(-c) % 3) * 4,
        pavement,
      )
  // Steel flamingos from the summer of "Flock to State".
  if (!life.flamingos)
    for (let i = 0; i < 26; i++) {
      const x = FEET - 20 - i * 16.4
      if (corners.every(([, c, w]) => abs(x - c) > w + 3))
        still(K.flamingo, 2.6, x, stateLine(x) + (i % 2 ? 4.9 : -4.9))
    }
  crowd(square, n(24), 9)
  // Class change on the malls: walkers, bikes, dogs, and lines at the carts.
  const paved = height
  const full = max(0.7, many)
  crowd(mall, round(92 * full), 8.6, undefined, paved)
  crowd(eastMall, round(104 * full), 6.6, undefined, paved)
  for (const path of lawns) crowd(path, round(9 * full), 2, undefined, paved)
  carts.forEach(([x, z, q], i) => {
    const line = 3 + ((i * 5) % 5)
    for (let j = 0; j < round(line * full); j++)
      still(
        life.umbrellas ? K.brolly : K.walk + ((i + j) % 3) * 4,
        3.1,
        x - 0.6 + (j % 2) * 0.5 - j * 0.35,
        z + q * (2.7 + j * 1.15),
        paved(x, z),
      )
  })
  // Around the fountain rim, on benches, and at the sculpture.
  for (let i = 0; i < round(16 * full); i++) {
    const a = noise(i + 300) * PI * 2,
      r = 9 + noise(i + 320) * 3
    const x = fountain[0] + cos(a) * r,
      z = fountain[1] + sin(a) * r
    still(K.walk + (i % 3) * 4, 3, x, z, paved(x, z))
  }
  for (let i = 0; i < 7; i++)
    still(
      K.walk + (i % 3) * 4,
      3,
      -1219 + (i % 3) * 1.6,
      -27 + i * 2.4,
      paved(-1219, -20),
    )
  for (const path of climbs) crowd(path, n(46), 2.6)
  crowd(hill, n(20), 5)
  crowd(observatoryDrive, n(96), 7.6, undefined, height, 5)
  for (const q of [-1, 1])
    crowd(
      park.map(([x, z]): P2 => [x + q * 8, z]),
      n(30),
      1.6,
      undefined,
      height,
    )
  // Over Park Street on the footbridge, and along the walkway it lands on.
  crowd(footbridge, n(12), 1, undefined, deckOf(height, 1.3))
  // Frisbee on the hill.
  for (let i = 0; i < 4; i++)
    still(K.walk + (i % 3) * 4, 3, -1420 - i * 26, -56 - (i % 2) * 26)
  crowd(terrace, n(20), 5)
  crowd(lakeshore, n(10), 3)
  crowd(monona, n(12), 4)
  crowd(breese, n(life.fans ? 46 : 8), 12, undefined, undefined, 7.4)

  // --------------------------------------------------- class change, University
  const busy = max(0.7, many)
  crowd(avenuePath(lanes.northWalk), round(76 * busy), 2.3, undefined, height)
  crowd(avenuePath(lanes.southWalk), round(96 * busy), 1.9, undefined, height)
  // Doors along the avenue. People come and go from the sidewalk.
  const doors: [number, number, number][] = [
    [-1850, 20, 10],
    [-1730, -24, 9],
    [-1637, 19, 9],
    [-1561, 18, 4],
    [-1532, -21, 7],
    [-1417, 27, 9],
    [-1376, 20, 7],
    [-1940, 20, 9],
    [-1172, -28, 5],
  ]
  for (const [x, off, count] of doors)
    crowd(
      [
        [x, middle(x) + off],
        [x + 5, middle(x) + (off > 0 ? 16 : -13)],
        [x + 34, middle(x + 34) + (off > 0 ? 17 : -13.4)],
      ],
      round(count * busy),
      1.6,
      theme.life.umbrellas ? K.brolly : K.walk + (round(-x) % 3) * 4,
      height,
    )
  // Both bike lanes, each in its own direction.
  if (!theme.snow)
    for (let i = 0; i < 26; i++) {
      const east = i % 2,
        run = EAST_END - WEST_END,
        v = 5 + noise(i + 60) * 1.6,
        from = noise(i + 90) * run
      add(
        K.bike,
        3.1,
        (t, o) => {
          const d = (from + t * v) % run,
            x = east ? WEST_END + d : EAST_END - d
          o[0] = x
          o[2] = middle(x) + (east ? lanes.bikeEast : lanes.bikeWest)
          o[1] = height(x, o[2])
          o[3] = east ? 1 : -1
          o[4] = 0
        },
        2,
        5,
      )
    }
  // Waiting for the bus.
  for (const x of stopsAt)
    for (let i = 0; i < 9; i++) {
      const u = x - 8 + i * 1.9
      still(K.walk + (i % 3) * 4, 3.1, u, middle(u) - 10.2 - (i % 2))
    }
  // Crossing with the light. Whoever is on one side walks to the other.
  crossings.slice(1).forEach(([, x, half], c) => {
    for (const q of [-1, 1])
      for (let i = 0; i < round(9 * busy); i++) {
        const u = x + q * (half + 2.2) + (noise(i + c * 11) - 0.5) * 3,
          late = noise(i * 3 + c) * 0.1,
          side = i % 2 ? 1 : -1
        add(
          life.umbrellas ? K.brolly : K.walk + (i % 3) * 4,
          3.1,
          (t, o) => {
            const [p, n] = phaseAt(u, t),
              w = min(1, max(0, (p - GREEN - 0.02 - late) / 0.42)),
              flip = (n % 2 ? -1 : 1) * side,
              wait = 13.6 + (i % 4) * 0.8
            const off = 2 + flip * (wait + 1.4) * (1 - 2 * w)
            o[0] = u + (i % 3) * 0.7 * (1 - min(1, min(w, 1 - w) * 9))
            o[2] = middle(u) + off
            o[1] = height(o[0], o[2])
            o[3] = 0
            o[4] = -flip
          },
          2,
          3.4,
        )
      }
  })

  // --------------------------------------------------------------- game day
  for (const q of [-1, 1])
    crowd(
      [
        [RANDALL_X + q * 11.6, 178],
        [RANDALL_X + q * 11.6, 398],
        [RANDALL_X + q * 11.6, 548],
      ],
      round(70 * packed),
      2.2,
      q > 0 && !life.umbrellas ? K.fan : undefined,
      pavement,
    )
  crowd(
    march,
    round(130 * packed),
    3.6,
    life.umbrellas ? K.brolly : K.fan,
    pavement,
  )
  // Badger Bash on the Union South plaza: the band in rows, fans all round.
  // A second one stands on the corner by the arch, where the line turns in.
  for (const [bx, bz, wide, deep] of [
    [plaza[0] - 19.5, plaza[1] + 5, 8, 7],
    [-2050, 368, 8, 6],
  ])
    for (let i = 0; i < wide; i++)
      for (let j = 0; j < deep; j++) {
        const x = bx + i * 1.9,
          z = bz + j * 1.9
        still(K.band + ((i + j) % 2), 3.1, x, z, pavement(x, z))
      }
  for (let i = 0; i < 150; i++) {
    const a = noise(i + 700) * PI * 2,
      r = 14 + noise(i + 900) * 13,
      x = plaza[0] - 6 + cos(a) * r,
      z = plaza[1] + 4 + sin(a) * r * 0.8
    // Nobody stands in the flower beds.
    if (x < -1970 || x > -1938 || (x > -1955 && z > 356)) continue
    still(i % 3 ? K.cheer + (i % 2) : K.fan, 3, x, z, pavement(x, z))
  }
  // Two teams, the officials, and both benches.
  const [fx, fz] = [-2322, 521],
    turf = land(fx, fz) + 0.75,
    m: number[] = []
  men.forEach((who, i) =>
    add(who.red ? K.red : K.white, 3.5, (t, o) => {
      man(i, game.q, m, t)
      o[0] = fx + m[0]
      o[1] = turf + m[2] * 1.3
      o[2] = fz + m[1]
      o[3] = who.red ? 0.4 : -0.4
      o[4] = who.red ? 1 : -1
      o[5] = (who.red ? K.red : K.white) + m[3]
    }),
  )
  // The ball, with a short tail while it is in the air.
  for (let k = 0; k < 6; k++)
    add(K.ball, k ? 3 - k * 0.3 : 3.6, (_, o) => {
      const q = game.q - k * 0.008,
        flying = game.q > 0.36 && game.q < 0.76
      ball(max(0, q), m)
      o[0] = fx + m[0]
      o[1] = k && !flying ? -50 : turf + m[2] * 1.3
      o[2] = fz + m[1]
      o[3] = 1
      o[4] = 0
    })
  for (let i = 0; i < 5; i++)
    add(K.referee, 3.2, (_, o) => {
      o[0] = fx + [-12, 15, -20, 21, 0][i]
      o[1] = turf
      o[2] = fz + [-16, -8, 22, 47, 56][i]
      o[3] = 1
      o[4] = 0
      o[5] = game.q > 0.8 && i > 2 ? K.referee + 4 : K.referee
    })
  for (const q of [-1, 1])
    for (let i = 0; i < 26; i++)
      add(q > 0 ? K.red : K.white, 3.4, (t, o) => {
        const up = q > 0 && game.q > 0.8
        o[0] = fx + q * (28 + (i % 3) * 0.8)
        o[1] = turf + (up ? abs(sin(t * 6 + i)) * 1.1 : 0)
        o[2] = fz - 25 + i * 2 + noise(i) * 1.2
        o[3] = 0
        o[4] = 1
        o[5] = (q > 0 ? K.red : K.white) + (up ? 3 : 0)
      })
  // The band waits behind the north end zone.
  for (let i = 0; i < 44; i++)
    still(
      K.band + (i % 2),
      3.1,
      fx - 21 + (i % 22) * 2,
      fz - 60 - floor(i / 22) * 2,
      turf,
    )

  // --------------------------------------------- Observatory Drive to the Bakke
  // Pickup soccer under the lights, tennis, and a slow lap of the garden.
  for (const cx of [-2738, -2646])
    for (let i = 0; i < 16; i++) {
      const q = noise(i * 3 + cx),
        home = [cx - 40 + q * 80, -300 + noise(i + cx) * 72]
      add(
        i % 2 ? K.fan : K.walk + (i % 3) * 4,
        3.1,
        (t, o) => {
          const a = t * (0.32 + q * 0.2) + i * 2.1
          o[0] = max(TURF.x0 + 6, min(TURF.x1 - 6, home[0] + sin(a) * 13))
          o[2] = home[1] + cos(a * 1.3) * 7
          o[1] = height(o[0], o[2])
          o[3] = cos(a)
          o[4] = -sin(a * 1.3)
        },
        4,
        5,
      )
    }
  for (const cx of [-2738, -2646])
    add(K.ball, 1.6, (t, o) => {
      o[0] = cx + sin(t * 0.5) * 30 + sin(t * 1.3) * 7
      o[2] = -264 + cos(t * 0.62) * 24
      o[1] = height(o[0], o[2]) + 0.6 + abs(sin(t * 2.2)) * 1.8
      o[3] = 1
      o[4] = 0
    })
  ;[...COURTS, ...SELLERY].forEach(([x, z, , hoops], c) => {
    if (c % 3 === 2 && !hoops) return
    for (const q of [-1, 1])
      add(
        K.walk + ((c + (q > 0 ? 1 : 0)) % 3) * 4,
        3,
        (t, o) => {
          o[0] = x + sin(t * 1.1 + c + q) * 3.6
          o[2] = z + q * (9.4 + sin(t * 0.7 + c) * 1.4)
          o[1] = height(o[0], o[2])
          // Side to side, but always with an eye on the ball.
          o[3] = cos(t * 1.1 + c + q) * 0.7
          o[4] = -q
        },
        2,
        4,
      )
    add(K.ball, 0.9, (t, o) => {
      const u = sin(t * 1.9 + c)
      o[0] = x + sin(t * 1.1 + c) * 2.4
      o[2] = z + u * 9
      o[1] = height(x, z) + 1.8 + (1 - u * u) * 2.4
      o[3] = 1
      o[4] = 0
    })
  })
  // James Madison Park: a run on the near court, and people on the sand.
  for (let i = 0; i < 6; i++)
    add(
      K.walk + (i % 3) * 4,
      3,
      (t, o) => {
        const side = i < 3 ? -1 : 1,
          u = 46 + side * (4 + (i % 3) * 2.6 + sin(t * 0.8 + i * 2) * 1.6),
          [x, z] = inPark(
            u,
            -106.5 + ((i % 3) - 1) * 3.4 + sin(t * 1.1 + i) * 1.2,
          )
        o[0] = x
        o[2] = z
        o[1] = height(x, z)
        o[3] = -side * 0.72
        o[4] = side * 0.69
      },
      2,
      4,
    )
  add(K.ball, 0.9, (t, o) => {
    const q = sin(t * 1.4),
      [x, z] = inPark(46 + q * 9, -106.5 + sin(t * 0.9) * 3)
    o[0] = x
    o[2] = z
    o[1] = height(x, z) + 1.7 + (1 - q * q) * 2.6
    o[3] = 1
    o[4] = 0
  })
  for (let i = 0; i < 7; i++) {
    const [x, z] = inPark(257 + i * 7, -59 - (i % 3) * 2.4)
    add(
      K.walk + (i % 3) * 4,
      3,
      (t, o) => {
        o[0] = x + sin(t * 0.21 + i * 2.2) * 2.6
        o[2] = z + sin(t * 0.21 + i * 2.2) * -2.4
        o[1] = height(o[0], o[2])
        o[3] = cos(t * 0.21 + i * 2.2)
        o[4] = -cos(t * 0.21 + i * 2.2)
      },
      1,
      4,
    )
  }
  // Two on two behind Witte, and the ball going back and forth.
  BEACH.forEach(([x, z], c) => {
    for (let i = 0; i < 4; i++)
      add(
        K.walk + ((c + i) % 3) * 4,
        3,
        (t, o) => {
          const s = i < 2 ? -1 : 1
          o[0] = x + (i % 2 ? 2 : -2) + sin(t * 0.9 + i * 2 + c) * 1.2
          o[2] = z + s * (4.6 + sin(t * 0.7 + i) * 1.8)
          o[1] = height(o[0], o[2]) + max(0, sin(t * 1.7 + i * 1.6)) ** 8 * 0.7
          o[3] = 0
          o[4] = -s
        },
        2,
        4,
      )
    add(K.ball, 0.9, (t, o) => {
      const u = sin(t * 1.5 + c * 2)
      o[0] = x + sin(t * 0.9 + c) * 2
      o[2] = z + u * 5
      o[1] = height(x, z) + 2.4 + (1 - u * u) * 3.2
      o[3] = 1
      o[4] = 0
    })
  })
  // Lakeshore: runners on the path, and people between the halls.
  const ground = height
  // All the way from the creek to the Union: runners, bikes, dogs and couples.
  const wide = 1.7
  crowd(shore, n(58), wide, undefined, ground)
  crowd(shore, n(46), 1.2, undefined, ground, 0, {
    quick: [2.8, 3.9],
    wear: kit,
  })
  crowd(shore, n(28), 1.4, undefined, ground, 0, { pairs: true })
  crowd(shore, n(20), wide, undefined, ground, 0, { dogs: true })
  crowd(willow, n(26), 5.4, undefined, ground, 4.3)
  crowd(
    [[-2471.6, -200], ...homeward.map(([x, z]): P2 => [x, z])],
    n(18),
    3.4,
    undefined,
    ground,
  )
  crowd(
    [
      [-2512, -369.8],
      [-2536, -370],
      [-2537, -387],
      [-2514, -388],
    ],
    n(30),
    1.4,
    undefined,
    ground,
  )
  for (let i = 0; i < 7; i++)
    still(
      K.walk + (i % 3) * 4,
      2.9,
      -2523 - i * 5.2,
      i % 2 ? -372.6 : -386.8,
      ground(-2523 - i * 5.2, -372.6),
    )
  // Somebody always holds the door.
  still(K.phone, 2.9, STAIR.down + 2.6, -370, ground(-2542, -370))
  crowd([...gardenWalk], n(26), 1, undefined, height)
  crowd(
    [
      [-2965, -262],
      [-2965, -232],
      [-2950, -216],
      [-2880, -212],
    ],
    n(34),
    2.6,
    undefined,
    (x, z) => (z < -226 ? FLOOR : max(height(x, z), FLOOR - 1.1)),
  )
  // Each floor: lifters and spotters, runners and riders, people on the rail.
  for (const [x, z, level, kind] of [
    [-2985.6, -254, 0, 0],
    [-2985.6, -252, 0, 4],
    [-2985.6, -250, 0, 8],
    [-2980.6, -253, 0, 4],
    [-2980.4, -250.4, 0, 0],
  ])
    still(K.walk + kind, 2.9, x, z, inside(level))
  for (let i = 0; i < 54; i++) {
    const a = noise(i * 5.1) * PI * 2,
      r = Math.sqrt(noise(i + 60)) * 0.86,
      x = WELL.x + cos(a) * WELL.w * r,
      z = WELL.z + sin(a) * WELL.d * r
    // Clear of the stair and the walk in.
    if (x > -2992 && z > -283) continue
    if (i % 3) still(K.walk + (i % 3) * 4, 2.9, x, z, FLOOR)
    else dance(x, z, FLOOR)
  }
  for (let i = 0; i < 11; i++)
    for (const level of [1, 2]) {
      const x = -3024 + i * 3.8
      if (level === 2 && x > -3020 && x < -2982) continue
      add(
        K.walk + ((i + level) % 3) * 4,
        2.9,
        (t, o) => {
          o[0] = x
          o[1] = inside(level) + 0.4 + abs(sin(t * 7 + i)) * 0.16
          o[2] = -297
          o[3] = i % 2 ? 1 : -1
          o[4] = 0
        },
        2,
        6,
      )
    }
  for (let i = 0; i < 34; i++) {
    const level = 1 + (i % 3),
      a = noise(i * 2.7 + 9) * PI * 2,
      s = level === 3 ? 1.36 : 1.1
    if (a > PI * 1.2 && a < PI * 1.7) continue
    still(
      K.walk + (i % 3) * 4,
      2.9,
      WELL.x + cos(a) * WELL.w * s,
      WELL.z + sin(a) * WELL.d * s,
      inside(level),
    )
  }
  // Up and down the folded stair.
  for (let i = 0; i < 16; i++) {
    const from = noise(i + 3) * 40
    add(
      K.walk + (i % 3) * 4,
      2.8,
      (t, o) => {
        const u = ((from + t * 0.32) % 12) / 2,
          d = u > 3 ? 6 - u : u,
          level = min(2, floor(d)),
          f = (d - level) * 2,
          up = f < 1,
          g = up ? f : f - 1
        o[0] = up ? -2976 - g * 11 : -2987 + g * 11
        o[2] = up ? -276.6 : -279.8
        o[1] = FLOOR + (level * 5 + (up ? 0 : 2.5) + g * 2.5 + 0.1) * 1.3
        o[3] = (up ? -1 : 1) * (u > 3 ? -1 : 1)
        o[4] = 0
      },
      2,
      3.2,
    )
  }
  // Laps of the red track, around the well.
  for (let i = 0; i < 18; i++) {
    const s = 1.08 + (i % 3) * 0.07,
      v = 0.075 + noise(i) * 0.05
    add(
      K.walk + (i % 3) * 4,
      2.9,
      (t, o) => {
        const a = t * v + i * 1.37
        o[0] = WELL.x + cos(a) * WELL.w * s
        o[2] = WELL.z + sin(a) * WELL.d * s
        // Behind the climbing wall the track is out of sight.
        o[1] = inside(3) + abs(sin(t * 6 + i)) * 0.2 - (climb(a) ? 60 : 0)
        o[3] = -sin(a)
        o[4] = cos(a)
      },
      2,
      6,
    )
  }
  // Climbers inch up, hang, and come back down on the rope.
  for (let i = 0; i < 7; i++)
    add(
      K.cheer,
      2.8,
      (t, o) => {
        const u = (t * 0.05 + noise(i * 9)) % 1,
          h = u < 0.8 ? floor(u * 20) / 16 : (1 - u) * 5
        // Clear of the board.
        o[0] = i > 3 ? -3003.6 + (i - 4) * 1.9 : -3014.5 + i * 3
        o[1] = inside(2) + 0.8 + h * (i > 3 ? 8.4 : 3.6)
        o[2] = -294.7 + (i > 3 ? 0.5 : 0)
        o[3] = i % 2 ? 1 : -1
        o[4] = 0
      },
      2,
      1.2,
    )
  for (let i = 0; i < 5; i++)
    still(K.walk + (i % 3) * 4, 2.9, -3012 + i * 4.6, -290.8, inside(2) + 0.7)
  // Eight games going at once.
  for (let c = 0; c < 8; c++) {
    const cx = -2924 + (c % 4) * 23,
      cz = c > 3 ? -298 : -322
    for (let i = 0; i < 8; i++) {
      const team = i % 2 ? K.fan : K.walk + (i % 3) * 4,
        q = noise(c * 11 + i)
      add(team, 3, (t, o) => {
        // Everybody runs to one end, then the other.
        const end = sin(t * 0.42 + c * 1.9),
          a = t * 0.8 + i * 1.4
        o[0] = cx + sin(a) * 5 + (q - 0.5) * 6
        o[2] = cz + max(-1, min(1, end * 1.8)) * 6.4 + cos(a * 0.9) * 2.6
        o[1] = inside(2)
        o[3] = cos(a)
        o[4] = cos(t * 0.42 + c * 1.9)
        o[5] =
          abs(end) > 0.8 && i % 4 === 0
            ? K.cheer + (floor(t * 2 + i) % 2)
            : team + (floor(t * 7 + i) % 4)
      })
    }
    add(K.ball, 1.5, (t, o) => {
      const end = max(-1, min(1, sin(t * 0.42 + c * 1.9) * 1.8)),
        shot = abs(end) >= 1 ? (t * 0.7 + c) % 1 : -1
      o[0] = cx + sin(t * 0.8) * (shot >= 0 ? 0.4 : 4)
      o[2] = cz + end * (shot >= 0 ? 5 + shot * 4 : 6)
      o[1] =
        inside(2) +
        (shot >= 0
          ? 2.4 + sin(shot * PI * 0.8) * 4.4
          : 0.3 + abs(sin(t * 5)) * 1.5)
      o[3] = 1
      o[4] = 0
    })
  }
  // Open skate, all the same way round, and a few along the glass.
  for (let i = 0; i < 34; i++) {
    const s = 0.34 + noise(i * 3.3) * 0.5,
      v = 0.12 + noise(i + 77) * 0.1
    add(
      K.skate,
      3,
      (t, o) => {
        const a = t * v + i * 0.77
        o[0] = RINK.x + cos(a) * RINK.w * s * 1.04
        o[2] = RINK.z + sin(a) * RINK.d * s
        o[1] = FLOOR + 0.1
        o[3] = -sin(a)
        o[4] = cos(a) * 0.5
      },
      2,
      1.6 + noise(i),
    )
  }
  for (let i = 0; i < 26; i++)
    still(
      i % 4 ? K.walk + (i % 3) * 4 : K.cheer,
      2.9,
      -2921 + i * 2.1,
      -244.2 + (i % 3) * 2,
      FLOOR + (0.5 + (i % 3) * 0.5) * 1.3,
    )
  // Swimmers, down to the shoulders, and a lifeguard.
  for (let i = 0; i < 12; i++) {
    const lane = i % 8,
      v = 0.05 + noise(i * 4) * 0.03
    add(
      K.cheer,
      2.6,
      (t, o) => {
        const u = (t * v + noise(i)) % 2,
          d = u > 1 ? 2 - u : u
        o[0] = POOL.x0 + 0.8 + lane * 2.75 + (u > 1 ? 1.2 : 0)
        o[2] = POOL.z0 + 1.4 + d * (POOL.z1 - POOL.z0 - 2.8)
        o[1] = FLOOR - 1.75 + sin(t * 5 + i) * 0.12
        o[3] = u > 1 ? -1 : 1
        o[4] = 0
      },
      2,
      2.4,
    )
  }
  still(K.sitting, 2.9, POOL.x1 + 3, POOL.z0 + 9, FLOOR + 3)
  for (let i = 0; i < 6; i++)
    still(K.walk + (i % 3) * 4, 2.9, POOL.x0 - 3.4, -304 - i * 3.4, FLOOR)

  // -------------------------------------------------------------- Morgridge Hall
  const who = (i: number) =>
      [K.walk, K.phone, K.walk + 4, K.dress, K.walk + 8][i % 5],
    // Someone going back and forth between two rooms.
    stroll = (pts: P2[], y: number, count: number, spread = 0.6) => {
      const line = pts.map(([u, v]) => room(u, v))
      for (let i = 0; i < 5; i++)
        crowd(line, round(count / 5), spread, who(i), () => y)
    }
  tables.forEach(([u, v, level], i) => {
    for (const s of level === 7 ? [0] : [-1, 1]) {
      if (noise(i * 3.7 + s) < 0.12) continue
      const [x, z] = room(u + s * 1.15, v + 0.5)
      if (level === 7) still(who(i), 2.9, x, z + 0.4, storey(7))
      else still(K.sitting + ((i + s + 1) % 3), 2.9, x, z, storey(level))
    }
  })
  for (let level = 2; level <= 7; level++) {
    // Leaning on the rail, and walking the loop.
    for (let i = 0; i < 9; i++) {
      const a = noise(level * 31 + i * 7.7) * PI * 2,
        [x, z] = room(...balcony(level, a, 0.8 + (i % 3) * 0.3))
      if (i % 4 === 3) dance(x, z, storey(level))
      else still(who(i + level), 2.9, x, z, storey(level))
    }
    for (let i = 0; i < 9; i++) {
      const v = (0.03 + noise(i + level * 9) * 0.03) * (i % 2 ? 1 : -1),
        from = noise(i * 5 + level) * PI * 2,
        back = 1.2 + noise(i + level * 3) * 1
      add(
        who(i * 3 + level),
        2.9,
        (t, o) => {
          const a = from + t * v,
            [x, z] = room(...balcony(level, a, back))
          o[0] = x
          o[1] = storey(level)
          o[2] = z
          o[3] = -sin(a) * v * 20
          o[4] = cos(a) * v * 20
        },
        2,
        3.2,
      )
    }
  }
  // Up and down the ribbon stair.
  flights.forEach(([[a, b], [c, d], from], f) => {
    for (let i = 0; i < 5; i++) {
      const start = noise(f * 11 + i) * 2,
        side = i % 2 ? 0.5 : -0.5,
        l = hypot(c - a, d - b)
      add(
        who(f + i),
        2.8,
        (t, o) => {
          const u = (start + t * 0.075) % 2,
            q = u > 1 ? 2 - u : u,
            h = q < 0.44 ? q / 0.88 : q < 0.56 ? 0.5 : 0.5 + (q - 0.56) / 0.88,
            way = u > 1 ? -1 : 1,
            [x, z] = room(
              a + (c - a) * q - ((d - b) / l) * side,
              b + (d - b) * q + ((c - a) / l) * side,
            )
          o[0] = x
          o[2] = z
          o[1] =
            LOBBY +
            (levels[from - 1] + (levels[from] - levels[from - 1]) * h) * 1.3 +
            0.1
          o[3] = (c - a) * way
          o[4] = (d - b) * way
        },
        2,
        3.2,
      )
    }
  })
  // The lobby: in one door and out the other, with a line for coffee.
  stroll(
    [
      [64, 5],
      [50, 16],
      [40, 21],
      [22, 36],
      [3, 53],
    ],
    LOBBY,
    13,
    1,
  )
  stroll(
    [
      [52, 42],
      [38, 37],
      [16, 48],
      [3, 61],
    ],
    LOBBY,
    12,
    1,
  )
  stroll(
    [
      [88, 12],
      [74, 17],
      [62, 28],
      [52, 40],
    ],
    LOBBY,
    14,
    1.2,
  )
  for (let i = 0; i < 6; i++)
    still(who(i * 2 + 1), 2.9, ...room(44.4 - i * 0.5, 30 + i * 1.3), LOBBY)
  still(who(3), 2.9, ...room(47.6, 32), LOBBY)
  for (const [u, v] of [
    [72, 15],
    [79, 5],
    [84, 12],
    [70, 27],
    [62, 31],
  ] as P2[]) {
    still(who(round(u)), 2.9, ...room(u, v), LOBBY)
    still(who(round(v)), 2.9, ...room(u + 1.4, v + 0.5), LOBBY)
  }
  // Out back: both sides of Orchard, along Johnson, and on Union South's porch.
  const block = height
  for (const q of [-7.4, 7.4])
    crowd(
      [
        [-1890 + q, 172],
        [-1890 + q, 250],
      ],
      n(14),
      1.2,
      undefined,
      block,
    )
  crowd(
    [
      [-1882, 226],
      [-1886, 250],
      [-1896, 279],
      [-1930, 284],
    ],
    n(16),
    1.4,
    undefined,
    block,
  )
  for (const q of [-10, 10])
    crowd(
      johnson.slice(0, 4).map(([x, z]): P2 => [x - q * 0.35, z + q]),
      n(26),
      1,
      undefined,
      block,
    )
  crowd(
    [
      [-1935, 283],
      [-1962, 271.5],
      [-1986, 261],
    ],
    n(26),
    1.6,
    undefined,
    block,
  )
  for (let i = 0; i < 12; i++) {
    const x = -1948 - i * 2.6
    still(
      i % 4 === 1 ? K.sitting + (i % 3) : who(i),
      3,
      x,
      273.6 - (-1948 - x) * 0.4 + (i % 3) * 0.8,
      block(x, 272),
    )
  }
  // A rover learning its way around the first floor.
  add(
    K.robot,
    2.6,
    (t, o) => {
      const a = t * 0.14,
        [x, z] = room(HEART[0] + 3 + cos(a) * 7, HEART[1] + sin(a * 2) * 3)
      o[0] = x
      o[1] = LOBBY
      o[2] = z
      o[3] = -sin(a)
      o[4] = 0
    },
    2,
    1,
  )

  // ------------------------------------------------------------------ wildlife
  // Everything here really lives on or near campus. They dash, stop, look
  // around, and dash again.
  const roam = (
    kind: number,
    size: number,
    x: number,
    z: number,
    r: number,
    i: number,
    hop = 0,
    y?: number,
  ) =>
    add(kind, size, (t, o) => {
      const beat = 5 + noise(i + 4) * 6,
        n = floor(t / beat + noise(i) * 9),
        f = t / beat + noise(i) * 9 - n,
        spotAt = (k: number): P2 => [
          x + (noise(k * 3.1 + i) - 0.5) * 2 * r,
          z + (noise(k * 5.3 + i * 2) - 0.5) * 2 * r,
        ],
        [a, b] = spotAt(n),
        [c, d] = spotAt(n + 1),
        go = min(1, f / 0.55),
        q = go * go * (3 - 2 * go)
      o[0] = a + (c - a) * q
      o[2] = b + (d - b) * q
      o[1] =
        (y ?? max(0.3, height(o[0], o[2]))) +
        (go < 1 ? abs(sin(t * 9)) * hop : 0)
      o[3] = c - a
      o[4] = d - b
      o[5] = kind + (go < 1 ? floor(t * 8 + i) % 2 : 0)
    })
  const cold = !!theme.snow
  ;(
    [
      // kind, size, x, z, spread, how many
      [K.badger, 2.7, -1480, -70, 26, 5],
      [K.badger, 2.7, -1395, -62, 18, 3],
      [K.badger, 2.7, -1262, -60, 16, 2],
      [K.badger, 2.7, -2090, 396, 14, 4],
      [K.badger, 2.7, -1700, -128, 14, 2],
      [K.badger, 2.7, -2420, -216, 24, 3],
      [K.squirrel, 1.8, -1440, -84, 40, 16],
      [K.squirrel, 1.8, -1212, -70, 30, 9],
      [K.squirrel, 1.8, -1690, -130, 30, 8],
      [K.squirrel, 1.8, -2080, 400, 26, 9],
      [K.squirrel, 1.8, -720, -150, 40, 10],
      [K.turkey, 2.8, -2300, -206, 26, 6],
      [K.turkey, 2.8, -1610, -104, 12, 3],
      [K.goose, 2.6, -1250, -240, 24, cold ? 0 : 12],
      [K.goose, 2.6, -1186, -226, 9, cold ? 0 : 7],
      [K.goose, 2.6, -2560, -250, 40, cold ? 0 : 16],
      [K.rabbit, 1.9, -1460, -58, 34, 7],
      [K.rabbit, 1.9, -2700, -222, 40, 8],
    ] as number[][]
  ).forEach(([kind, size, x, z, r, count], g) => {
    for (let i = 0; i < count; i++)
      roam(
        kind,
        size,
        x,
        z,
        r,
        g * 40 + i,
        kind === K.rabbit || kind === K.squirrel ? 0.5 : 0.06,
      )
  })
  // Lunch on six wheels, keeping to the sidewalks.
  const errands: [P2[], number][] = [
    [avenuePath(lanes.southWalk), 7],
    [avenuePath(lanes.northWalk), 5],
    [mall, 2],
    [eastMall, 2],
    [march.slice(0, 3), 2],
  ]
  errands.forEach(([pts, count], g) => {
    const path = new Path(pts)
    for (let i = 0; i < count; i++) {
      const from = noise(g * 9 + i) * path.length * 2
      add(
        K.robot,
        2.5,
        (t, o) => {
          const d = (from + t * 1.5) % (path.length * 2),
            back = d > path.length
          path.at(back ? path.length * 2 - d : d, back ? -0.8 : 0.8, o)
          const z = o[1]
          o[1] = height(o[0], z)
          o[4] = back ? -o[3] : o[3]
          o[3] = back ? -o[2] : o[2]
          o[2] = z
        },
        2,
        1,
      )
    }
  })

  // ------------------------------------------------------------------ water
  const loop = (
    kind: number,
    size: number,
    x: number,
    z: number,
    a: number,
    b: number,
    speed: number,
    phase: number,
    y = -0.4,
    frames = 1,
    rate = 0,
  ) =>
    add(
      kind,
      size,
      (t, o) => {
        const q = t * speed + phase
        o[0] = x + sin(q) * a
        o[1] = y + sin(t * 1.3 + phase) * 0.22 * Number(y < 0)
        o[2] = z + cos(q * 0.9) * b
        o[3] = cos(q) * a * Math.sign(speed)
        o[4] = -sin(q * 0.9) * b * Math.sign(speed)
      },
      frames,
      rate,
    )
  const berths: P2[] = [
    [330, 980],
    [470, 860],
    [600, 1040],
    [250, 760],
    [700, 700],
    [120, 1180],
    [420, 1250],
    [-1080, -400],
    [-1340, -470],
    [-1210, -560],
    [-900, -640],
    [-1520, -620],
    [-1700, -520],
    [-1000, -900],
    [-700, -760],
    [-1450, -900],
    [-1290, -330],
    [-1410, -318],
    ...moored,
  ]
  if (life.boats === "none") {
    // Nothing sails here.
  } else if (life.boats !== "ice") {
    const share = life.boats === "few" ? 5 : 1
    berths.forEach(([x, z], i) => {
      if (i % share) return
      loop(
        K.sail + (i % 2),
        17 + (i % 3) * 3,
        x,
        z,
        34,
        12,
        i % 2 ? 0.045 : -0.045,
        i * 2,
      )
    })
    if (life.boats === "busy" || life.boats === "lit")
      for (let i = 0; i < 34; i++) {
        const east = i % 2,
          x = east ? 60 + noise(i) * 900 : -1800 + noise(i) * 1300,
          z = east
            ? 1500 - (x - 60) * 0.9 - noise(i + 7) * 420
            : -420 - noise(i + 7) * 700
        loop(
          i % 5 === 3 ? K.kayak : i % 5 === 4 ? K.sup : K.sail + (i % 2),
          i % 5 > 2 ? 4.4 : 14 + noise(i + 3) * 9,
          x,
          z,
          50,
          16,
          (i % 2 ? 1 : -1) * 0.05,
          i,
        )
      }
    if (life.rowers)
      for (let i = 0; i < 5; i++) {
        // Crews work the shoreline off the boathouse.
        const lane = i * 34
        const from = i < 3 ? [-2100, -470 - lane] : [20, 1380 - lane * 2]
        const to = i < 3 ? [-820, -560 - lane] : [560, 780 - lane * 2]
        add(
          K.eight,
          13,
          (t, o) => {
            const L = 1400,
              d = ((t * 5.2 + i * 310) % (L * 2)) / L,
              q = d > 1 ? 2 - d : d,
              s = d > 1 ? -1 : 1
            o[0] = from[0] + (to[0] - from[0]) * q
            o[1] = -0.6
            o[2] = from[1] + (to[1] - from[1]) * q
            o[3] = (to[0] - from[0]) * s
            o[4] = (to[1] - from[1]) * s
          },
          1,
        )
      }
  } else {
    // Hard water: ice boats, shanties, tip-ups and a pond hockey game.
    for (let i = 0; i < 12; i++) {
      const east = i % 2
      loop(
        K.iceboat,
        15,
        east ? 390 + (i - 6) * 34 : -1350 + i * 60,
        east ? 990 + (i % 3) * 90 : -640 - (i % 3) * 130,
        220,
        70,
        (i % 4 < 2 ? 1 : -1) * 0.17,
        i * 1.7,
        0.2,
      )
    }
    for (let i = 0; i < 40; i++) {
      const east = i % 2,
        x = east ? 120 + noise(i + 2) * 640 : -1720 + noise(i + 2) * 960,
        z = east
          ? 1370 - (x - 60) * 0.94 - noise(i + 70) * 330
          : -430 - noise(i + 70) * 420
      if (height(x, z) > 0) continue
      still(i % 5 === 0 ? K.shanty : K.fisher, i % 5 === 0 ? 8 : 3, x, z, 0.2)
      if (i % 5 === 0) still(K.fisher, 3, x + 8, z + 3, 0.2)
    }
  }
  if (life.rink) {
    const rinks: P2[] = [
      [-1206, -304],
      [-1096, -404],
      [250, 640],
    ]
    rinks.forEach(([x, z], r) => {
      for (let i = 0; i < 16; i++) {
        const q = noise(i + r * 30),
          hockey = r === 1 && i < 10
        loop(
          hockey ? K.hockey : K.skate,
          3.1,
          x,
          z,
          9 + q * 24,
          6 + q * 13,
          (hockey && i % 2 ? -1 : 1) * (0.32 + q * 0.3),
          i * 1.4,
          0.2,
          hockey ? 1 : 2,
          2.4,
        )
      }
    })
  }
  if (life.snowmen)
    for (const [x, z] of [
      [-1310, -66],
      [-1352, -108],
      [-1420, -58],
      [-1210, -242],
      [-1286, -248],
      [96, -40],
      [-76, 74],
      [-1010, -58],
      [214, 366],
      [-1480, -110],
    ])
      still(K.snowman, 4, x, z)
  if (life.tree) {
    still(K.fir, 34, -118, -4)
    still(K.fir, 20, -1060, -52)
    still(K.fir, 22, 134, 6)
    for (let i = 0; i < 26; i++)
      still(K.fir, 7, -170 - i * 28, -7 - i * 0.38 + (i % 2 ? -8 : 8))
  }
  // Saturday morning round the square: everybody walking the same way, slowly.
  if (life.market)
    crowd(
      square.map(([x, z]): P2 => [x * 1.29, z * 1.29]),
      round(150 * packed),
      2.6,
      undefined,
      pavement,
    )
  if (life.fans)
    for (let i = 0; i < 18; i++)
      still(
        i % 3 ? K.tentRed : K.cart,
        i % 3 ? 6 : 4.4,
        -2226 + (i % 2) * 40,
        290 + i * 20,
      )
  // In 1979 there really were a thousand and eight of them.
  if (life.flamingos)
    for (let i = 0; i < 230; i++) {
      const x = -1300 - noise(i) * 240,
        z = -70 + (noise(i + 300) - 0.5) * 92
      if (abs(z + 71) > 7) still(K.flamingo, 4.4, x, z)
    }
  if (life.pumpkins) {
    for (let i = 0; i < 64; i++)
      still(
        i % 4 ? K.pumpkin : K.lantern,
        i % 4 ? 2.3 : 5,
        -160 - i * 11.6,
        (i % 2 ? 7.6 : -7.6) - 7 - i * 0.157,
      )
    for (let i = 0; i < 34; i++)
      still(
        K.pumpkin,
        3.4,
        -1310 - noise(i) * 220,
        -70 + (i % 2 ? 1 : -1) * (12 + noise(i + 60) * 26),
      )
    for (let i = 0; i < 20; i++) still(K.pumpkin, 2.2, -1190 - i * 7, -230)
  }
  if (life.kites)
    for (let i = 0; i < 9; i++) {
      const [x, z] =
        i % 3 ? [230 + i * 42, 700 - i * 20] : [-1240 + i * 24, -400]
      add(K.kite, 8, (t, o) => {
        const a = t * 0.7 + i * 2
        o[0] = x + sin(a) * 9
        o[1] = 34 + i * 5 + sin(a * 2.1) * 4
        o[2] = z + cos(a * 0.7) * 5
        o[3] = 1
        o[4] = 0
      })
    }
  const sky = [
    [-420, 150, 260],
    [180, 190, -420],
    [-1500, 170, 420],
    [-1900, 210, -620],
    [-760, 230, -760],
  ]
  for (let i = 0; i < (life.balloons ?? 0); i++) {
    const [x, y, z] = sky[i]
    add(K.balloon + (i % 2), 46, (t, o) => {
      o[0] = x + sin(t * 0.02 + i) * 90
      o[1] = y + sin(t * 0.11 + i * 2) * 9
      o[2] = z + cos(t * 0.017 + i) * 60
      o[3] = 1
      o[4] = 0
    })
  }
  if (life.blimp)
    for (const [x, z, r] of [
      [-2320, 560, 190],
      [-120, 120, 300],
    ])
      add(K.blimp, 62, (t, o) => {
        const a = t * 0.05
        o[0] = x + cos(a) * r
        o[1] = 176 + sin(t * 0.3) * 3
        o[2] = z + sin(a) * r * 0.8
        o[3] = -sin(a)
        o[4] = cos(a)
      })
  if (life.birds) {
    const bats = life.birds === "bats",
      geese = life.birds === "geese",
      flocks: [number, number, number][] = [
        [330, 74, 900],
        [-160, 120, 40],
        [-640, 74, -40],
        [-1240, 46, -390],
        [-1420, 74, -100],
        [-2260, 118, 430],
      ]
    flocks.forEach(([x, y, z], f) => {
      const n = bats ? 15 : geese ? 11 : 7
      for (let i = 0; i < n; i++) {
        const wing = (i + 1) >> 1,
          side = i % 2 ? 1 : -1
        add(
          bats ? K.bat : K.gull,
          bats ? 5 : geese ? 6.4 : 4.6,
          geese
            ? (t, o) => {
                // A V, crossing overhead and coming round again.
                const d = ((t * 15 + f * 130) % 1100) - 550
                o[0] = x + d * 0.6 - wing * 5 + side * wing * 3
                o[1] = y + 34 + sin(t + i) * 0.8
                o[2] = z + d * 0.8 - wing * 6 - side * wing * 3
                o[3] = 0.6
                o[4] = 0.8
              }
            : (t, o) => {
                const a = t * (bats ? 0.62 : 0.24) + f + i * (bats ? 2.4 : 0.32)
                const r = 34 + noise(i + f * 9) * (bats ? 90 : 46)
                o[0] = x + cos(a) * r
                o[1] = y + sin(t * 0.8 + i * 2) * (bats ? 13 : 5) + i * 1.5
                o[2] = z + sin(a) * r * 0.7
                o[3] = -sin(a)
                o[4] = cos(a)
              },
          2,
          bats ? 9 : 4 + (i % 3),
        )
      }
    })
  }
  wonders(theme, {
    add,
    height,
    state: stateStreet,
    square,
    avenue: [
      [EAST_END, middle(EAST_END)],
      [WEST_END, middle(WEST_END)],
    ],
    langdon,
    terrace,
    hill,
    drive: observatoryDrive,
    shore: lakeshore,
    lake: lakePath,
    willow,
    field: [
      [-2322, 470],
      [-2322, 572],
    ],
    atrium: [room(...HEART)[0], LOBBY, room(...HEART)[1]],
  })
  // Everyone who stands about gets room to stand in.
  const about = list.filter(
      (a) =>
        a.stands &&
        (person(a.kind) ||
          (a.kind >= K.band && a.kind < K.sitting + 3) ||
          (a.kind >= K.fan && a.kind < K.fan + 4)),
    ),
    n0 = others.length / 3,
    at = new Float32Array(others.length + about.length * 3),
    set = new Uint8Array(n0 + about.length).fill(1, 0, n0),
    o = [0, 0, 0, 0, 0, -1]
  at.set(others)
  about.forEach((a, i) => {
    a.go(0, o)
    at.set(o.slice(0, 3), (n0 + i) * 3)
    if (a.stands === 2) set[n0 + i] = 1
  })
  const was = at.slice()
  spread(at, set)
  about.forEach((a, i) => {
    const k = (n0 + i) * 3,
      dx = at[k] - was[k],
      dz = at[k + 2] - was[k + 2],
      go = a.go
    if (!dx && !dz) return
    a.go = (t, p) => {
      go(t, p)
      p[0] += dx
      p[2] += dz
    }
  })
  return list
}

// ------------------------------------------------------------ painted sprites
type Prop = (n: number, draw: (x: number, y: number) => void) => void
export function paintLife(prop: Prop, box: Box, fine: Box) {
  paintWonders(prop, fine)
  const skin = "#ffb284",
    dark = "#18163c"
  const legs = (x: number, y: number, step: number) => {
    box(x - (step ? 5 : 3), y - 9, 3, 9, dark)
    box(x + (step ? 3 : 0), y - 9, 3, 9, dark)
  }
  const body = (x: number, y: number, coat: string, hat: string) => {
    box(x - 5, y - 23, 10, 14, coat)
    box(x + 3, y - 21, 3, 9, coat)
    box(x - 3, y - 31, 7, 8, skin)
    box(x - 4, y - 33, 9, 4, hat)
  }
  // People are drawn at twice the detail, in key colours. The shader swaps
  // those for a coat, hair, trousers and skin picked for each person.
  const coat = ["#ff00ff", "#c800c8", "#960096"],
    hair = ["#00ffff", "#00bebe"],
    denim = ["#0000ff", "#0000be"],
    flesh = ["#00ff00", "#00cd00"]
  function person(
    x: number,
    y: number,
    f: number,
    look: "pack" | "long" | "beanie" | "fan" | "cheer" | "phone" | "dress",
  ) {
    // Half units, measured from the feet up.
    const u = (dx: number, dy: number, w: number, h: number, c: string) =>
      fine(x + dx / 2, y - (dy + h) / 2, w / 2, h / 2, c)
    const swing = [6, 1, -5, 1][f],
      bob = f % 2,
      up = look === "cheer"
    const leg = (dx: number, lift: number, tone: number) => {
      u(dx, 3 + lift, 7, 24, denim[tone])
      u(dx - 1, lift, 10, 4, tone ? "#231a37" : "#302242")
      u(dx - 1, lift, 10, 1, "#d7cfe6")
    }
    leg(-4 - swing, f === 1 ? 4 : 0, 1)
    if (!up) {
      u(-1 - swing, 30 + bob, 5, 17, coat[2])
      u(-1 - swing * 1.4, 27 + bob, 5, 4, flesh[1])
    }
    leg(-3 + swing, f === 3 ? 4 : 0, 0)
    const b = bob
    u(-9, 26 + b, 18, 24, coat[0])
    u(-9, 26 + b, 5, 24, coat[1])
    u(-8, 50 + b, 16, 1, coat[0])
    u(-9, 26 + b, 18, 3, coat[2])
    // A pocket, a hem and a zip.
    u(0, 30 + b, 6, 1, coat[1])
    u(5, 31 + b, 1, 18, coat[1])
    u(-6, 24, 13, 3, denim[0])
    u(-3, 50 + b, 7, 4, flesh[1])
    u(-6, 53 + b, 14, 13, flesh[0])
    u(-6, 53 + b, 3, 13, flesh[1])
    u(8, 57 + b, 1, 3, flesh[0])
    u(3, 58 + b, 3, 3, "#ffffff")
    u(4, 58 + b, 2, 3, "#18163c")
    u(3, 62 + b, 4, 1, hair[1])
    u(4, 55 + b, 3, 1, "#a3563a")
    u(-2, 57 + b, 2, 4, flesh[1])
    u(-7, 63 + b, 15, 6, hair[0])
    u(-8, 56 + b, 5, 11, hair[0])
    u(-7, 68 + b, 12, 1, hair[1])
    if (look === "pack") {
      u(-16, 30 + b, 8, 18, "#2f5a78")
      u(-16, 30 + b, 8, 6, "#22406a")
      u(-15, 48 + b, 6, 1, "#5a62a8")
      u(-5, 38 + b, 2, 12, "#22406a")
      u(1, 29 + b, 1, 20, coat[2])
    }
    if (look === "long") {
      u(-9, 42 + b, 6, 18, hair[0])
      u(-9, 42 + b, 2, 18, hair[1])
      u(-8, 48 + b, 16, 4, "#ffc49d")
      u(-14, 19, 10, 12, "#fee9bd")
      u(-14, 19, 10, 2, "#cfb0a1")
      u(-10, 31, 1, 12, "#cfb0a1")
    }
    if (look === "phone") {
      // Headphones, and a tote on the shoulder.
      u(-3, 67 + b, 6, 2, "#231a37")
      u(-4, 56 + b, 4, 6, "#e0384a")
      u(-3, 57 + b, 2, 4, "#ff6d62")
      u(-14, 22 + b, 9, 13, "#fee9bd")
      u(-13, 27 + b, 7, 3, "#e0384a")
      u(-10, 35 + b, 1, 13, "#cfb0a1")
    }
    if (look === "dress") {
      // A long coat with a scarf, and hair tied up.
      u(-10, 13, 20, 14, coat[0])
      u(-10, 13, 5, 14, coat[1])
      u(-10, 13, 20, 2, coat[2])
      u(-8, 47 + b, 16, 5, "#ffc531")
      u(-7, 38 + b, 4, 10, "#ffc531")
      u(-7, 38 + b, 4, 2, "#cc9175")
      u(-12, 64 + b, 6, 6, hair[0])
      u(-12, 64 + b, 2, 6, hair[1])
    }
    if (look === "beanie") {
      u(-8, 62 + b, 16, 8, "#2f5a78")
      u(-8, 62 + b, 16, 3, "#d7cfe6")
      u(-2, 70 + b, 5, 4, "#d7cfe6")
      u(-4, 30 + b, 12, 7, coat[1])
    }
    if (look === "fan" || up) {
      u(-9, 45 + b, 18, 2, "#ffffff")
      // A block W on the chest.
      letterW.forEach((row, j) =>
        row.split("").forEach((on, i) => {
          if (on === "1") u(-6 + i, 40 + b - j, 1, 1, "#ffffff")
        }),
      )
      u(-8, 62 + b, 16, 8, "#c5203a")
      u(-8, 62 + b, 16, 3, "#ffffff")
      u(-2, 70 + b, 5, 4, "#ffffff")
    }
    if (up)
      for (const a of [-14, 9]) {
        u(a, 44 + b, 5, 22, coat[a < 0 ? 1 : 0])
        u(a, 66 + b, 5, 5, flesh[0])
      }
    else if (look === "beanie") {
      // One hand around a coffee.
      u(-1, 37 + b, 12, 5, coat[1])
      u(10, 37 + b, 4, 5, flesh[0])
      u(10, 40 + b, 5, 8, "#ffffff")
      u(10, 42 + b, 5, 3, "#a3676e")
    } else if (look === "phone") {
      u(-1, 38 + b, 11, 5, coat[1])
      u(9, 40 + b, 4, 5, flesh[0])
      u(11, 43 + b, 3, 7, "#18163c")
      u(10, 44 + b, 1, 5, "#bed7ff")
    } else {
      u(-4, 37 + b, 6, 12, coat[1])
      u(-4 + swing * 0.7, 30 + b, 6, 9, coat[1])
      u(-3 + swing, 26 + b, 5, 5, flesh[0])
    }
  }
  for (let f = 0; f < 4; f++) {
    ;(["pack", "long", "beanie"] as const).forEach((look, i) =>
      prop(K.walk + i * 4 + f, (x, y) => person(x, y, f, look)),
    )
    prop(K.fan + f, (x, y) => person(x, y, f, "fan"))
    prop(K.phone + f, (x, y) => person(x, y, f, "phone"))
    prop(K.dress + f, (x, y) => person(x, y, f, "dress"))
  }
  for (const name of [
    "badger",
    "squirrel",
    "goose",
    "robot",
    "turkey",
    "rabbit",
  ] as const)
    for (const f of [0, 1])
      prop(K[name] + f, (x, y) =>
        critters[name](
          (a, b, w, h, c) => fine(x + a / 2, y - (b + h) / 2, w / 2, h / 2, c),
          f,
        ),
      )
  for (let f = 0; f < 2; f++) {
    prop(K.bike + f, (x, ground) => {
      const y = ground - 1
      for (const q of [-9, 8]) {
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * PI * 2
          fine(x + q + cos(a) * 4.6 - 0.5, y - 5 + sin(a) * 4.6, 1, 1, dark)
        }
        fine(x + q - 0.5, y - 5.5, 1, 1, "#d7cfe6")
      }
      box(x - 8, y - 11, 15, 2, "#e0384a")
      box(x + 6, y - 16, 2, 10, "#e0384a")
      box(x - 2 + f * 2, y - 14, 3, 9, dark)
      box(x - 4, y - 24, 8, 11, coat[0])
      box(x - 4, y - 24, 2, 11, coat[1])
      box(x + 1, y - 21, 7, 2, coat[1])
      box(x - 1, y - 31, 7, 7, flesh[0])
      box(x - 2, y - 33, 9, 4, "#ffc531")
    })
    prop(K.brolly + f, (x, y) => {
      person(x, y, f * 2, "long")
      box(x + 5, y - 32, 1, 16, "#d7cfe6")
      box(x - 9, y - 35, 22, 3, "#e0384a")
      box(x - 6, y - 38, 16, 3, "#ff6d62")
      box(x - 1, y - 40, 6, 2, "#ff6d62")
    })
    prop(K.skate + f, (x, y) => {
      box(x - (f ? 8 : 3), y - 9, 3, 8, dark)
      box(x + (f ? 4 : 1), y - 9, 3, 8, dark)
      box(x - (f ? 10 : 5), y - 1, 6, 1, "#ffffff")
      box(x + (f ? 3 : 0), y - 1, 6, 1, "#ffffff")
      body(x, y, f ? "#e0384a" : "#b8283a", f ? "#22406a" : "#2b2440")
      box(x - 3, y - 29, 7, 6, "#cf8f6c")
      box(x + 2, y - 28, 1, 2, dark)
      box(x - 4, y - 29, 2, 4, "#4a2c34")
      box(x - 6, y - 24, 12, 3, "#ffc531")
      box(x - 10, y - 23, 5, 2, "#ffc531")
    })
    prop(K.gull + f, (x, y) => {
      const v = y - 18
      box(x - 3, v, 8, 3, "#fee9bd")
      box(x + 5, v, 3, 2, "#e87a45")
      box(x - 13, v - (f ? 7 : -2), 8, 2, "#d7cfe6")
      box(x - 7, v - (f ? 4 : 0), 6, 3, "#fee9bd")
      box(x + 6, v - (f ? 7 : -2), 8, 2, "#d7cfe6")
      box(x + 2, v - (f ? 4 : 0), 6, 3, "#fee9bd")
    })
    prop(K.bat + f, (x, y) => {
      const v = y - 18
      box(x - 2, v - 2, 5, 6, "#11102a")
      box(x - 2, v - 4, 1, 2, "#11102a")
      box(x + 2, v - 4, 1, 2, "#11102a")
      for (const s of [-1, 1]) {
        box(x + (s < 0 ? -9 : 3), v - (f ? 4 : -1), 7, 3, "#11102a")
        box(x + (s < 0 ? -14 : 9), v - (f ? 7 : -3), 6, 4, "#11102a")
      }
    })
    prop(K.fir + f, (x, y) => {
      box(x - 1, y - 4, 3, 4, "#302242")
      for (let j = 0; j < 32; j++) {
        const w = (j * 0.34 + 1) * (j % 8 < 2 ? 0.75 : 1)
        box(x - w, y - 36 + j, 2 * w + 1, 1, j % 8 > 5 ? "#14302f" : "#2a5046")
        if ((j * 7 + f * 3) % 5 < 2)
          box(
            x - w + ((j * 13 + f * 9) % max(1, 2 * w)),
            y - 36 + j,
            2,
            1,
            ["#ff6d62", "#ffc531", "#7fc0a8", "#fff6c6"][(j + f) % 4],
          )
      }
      box(x - 1, y - 39, 3, 3, "#fff6c6")
      box(x - 2, y - 38, 5, 1, "#fff6c6")
    })
  }
  prop(K.fisher, (x, y) => {
    box(x - 9, y - 7, 11, 7, "#e87a45")
    box(x - 6, y - 18, 9, 11, "#22406a")
    box(x - 4, y - 25, 7, 7, skin)
    box(x - 5, y - 28, 9, 4, "#e0384a")
    box(x + 1, y - 13, 6, 2, "#22406a")
    box(x + 6, y - 15, 1, 4, dark)
    box(x + 8, y - 17, 1, 3, dark)
    box(x + 10, y - 15, 1, 14, "#8a93cc")
    box(x + 8, y - 1, 6, 1, "#16213f")
  })
  prop(K.hockey, (x, y) => {
    legs(x, y, 1)
    box(x - 6, y - 1, 6, 1, "#ffffff")
    box(x + 2, y - 1, 6, 1, "#ffffff")
    body(x, y, "#e9e2f4", "#e0384a")
    box(x - 3, y - 29, 7, 6, "#cf8f6c")
    box(x + 2, y - 28, 1, 2, dark)
    box(x - 5, y - 16, 10, 3, "#e0384a")
    box(x + 6, y - 17, 2, 14, "#cc9175")
    box(x + 7, y - 3, 7, 2, "#cc9175")
  })
  prop(K.snowman, (x, y) => {
    box(x - 8, y - 13, 16, 13, "#ffffff")
    box(x - 10, y - 10, 20, 8, "#ffffff")
    box(x - 6, y - 23, 12, 10, "#ffffff")
    box(x - 4, y - 31, 9, 8, "#ffffff")
    box(x + 5, y - 13, 4, 11, "#8a93cc")
    box(x - 6, y - 24, 12, 3, "#e0384a")
    box(x + 4, y - 24, 3, 9, "#e0384a")
    box(x - 5, y - 33, 11, 2, dark)
    box(x - 3, y - 39, 7, 6, dark)
    box(x - 2, y - 29, 2, 2, dark)
    box(x + 2, y - 29, 2, 2, dark)
    box(x + 1, y - 27, 6, 1, "#f9772f")
  })
  prop(K.shanty, (x, y) => {
    box(x - 11, y - 24, 22, 22, "#b8283a")
    box(x + 4, y - 24, 7, 22, "#8c2f44")
    box(x - 13, y - 28, 26, 4, "#ffffff")
    box(x - 7, y - 16, 7, 14, "#ffc49d")
    box(x + 5, y - 18, 4, 5, "#fff6c6")
    box(x + 5, y - 36, 3, 8, dark)
    box(x - 12, y - 2, 24, 2, dark)
  })
  prop(K.iceboat, (x, y) => {
    box(x - 15, y - 5, 28, 3, "#e0384a")
    box(x - 10, y - 1, 5, 1, "#16213f")
    box(x + 7, y - 1, 5, 1, "#16213f")
    box(x - 9, y - 2, 1, 2, dark)
    box(x + 10, y - 2, 1, 2, dark)
    box(x + 2, y - 38, 1, 34, dark)
    for (let k = 0; k < 30; k++)
      box(
        x + 1 - k * 0.42,
        y - 37 + k,
        k * 0.42,
        1,
        k % 9 < 1 ? "#8a93cc" : "#ffffff",
      )
    box(x - 7, y - 9, 5, 4, "#ffc531")
  })
  prop(K.eight, (x, y) => {
    box(x - 16, y - 3, 32, 2, "#fee9bd")
    box(x - 13, y - 1, 26, 1, "#8c2f44")
    for (let i = 0; i < 8; i++) {
      box(x - 13 + i * 3.2, y - 7, 2, 4, "#e0384a")
      box(x - 13 + i * 3.2, y - 9, 2, 2, skin)
      if (i % 2) box(x - 15 + i * 3.2, y - 2, 4, 1, "#d7cfe6")
    }
  })
  prop(K.kayak, (x, y) => {
    box(x - 15, y - 5, 30, 4, "#f9772f")
    box(x - 10, y - 1, 20, 1, "#b84a41")
    box(x - 4, y - 15, 8, 10, "#ffc531")
    box(x - 3, y - 22, 6, 7, skin)
    box(x - 13, y - 14, 26, 1, dark)
    box(x - 15, y - 16, 4, 4, "#ffffff")
    box(x + 11, y - 14, 4, 4, "#ffffff")
  })
  prop(K.sup, (x, y) => {
    box(x - 14, y - 2, 28, 2, "#7fc0a8")
    box(x - 3, y - 12, 3, 10, skin)
    box(x + 1, y - 12, 3, 10, skin)
    box(x - 4, y - 24, 9, 12, "#e97b8a")
    box(x - 2, y - 31, 6, 7, skin)
    box(x + 8, y - 30, 1, 29, dark)
  })
  prop(K.flamingo, (x, y) => {
    box(x - 1, y - 13, 1, 13, "#2a2153")
    box(x + 3, y - 13, 1, 13, "#2a2153")
    box(x - 9, y - 22, 16, 9, "#e97b8a")
    box(x - 12, y - 20, 5, 4, "#ff6d62")
    box(x - 6, y - 23, 10, 2, "#ffb4c0")
    box(x + 5, y - 33, 3, 13, "#e97b8a")
    box(x + 5, y - 36, 7, 4, "#e97b8a")
    box(x + 11, y - 34, 3, 3, "#18163c")
  })
  prop(K.pumpkin, (x, y) => {
    box(x - 11, y - 17, 22, 16, "#f9772f")
    box(x - 13, y - 14, 26, 10, "#f9772f")
    box(x - 4, y - 17, 1, 16, "#b84a41")
    box(x + 6, y - 17, 1, 16, "#b84a41")
    box(x - 1, y - 21, 3, 5, "#3f8a5e")
    box(x - 8, y - 13, 4, 4, "#fff6c6")
    box(x + 3, y - 13, 4, 4, "#fff6c6")
    box(x - 8, y - 6, 15, 2, "#fff6c6")
    box(x - 5, y - 8, 2, 2, "#fff6c6")
    box(x + 2, y - 8, 2, 2, "#fff6c6")
  })
  ;[
    ["#e0384a", "#ffffff"],
    ["#5a62a8", "#ffdaab"],
  ].forEach(([a, b], n) =>
    prop(K.tentRed + n, (x, y) => {
      box(x - 12, y - 20, 2, 20, "#d7cfe6")
      box(x + 11, y - 20, 2, 20, "#d7cfe6")
      for (let j = 0; j < 13; j++)
        for (let i = 0; i < 6; i++) {
          const w = 5 + j * 0.76
          box(x - w + (i * w) / 3, y - 34 + j, w / 3 + 0.5, 1, i % 2 ? b : a)
        }
      box(x - 14, y - 21, 28, 3, a)
      box(x - 11, y - 9, 22, 9, "#603c5b")
      for (let i = 0; i < 7; i++)
        box(
          x - 10 + i * 3,
          y - 12,
          2,
          3,
          ["#5fae72", "#ffc531", "#e0384a", "#f9772f"][(i + n) % 4],
        )
    }),
  )
  ;[
    ["#e0384a", "#fee9bd", "#ffc531"],
    ["#5a62a8", "#7fc0a8", "#ffb284"],
  ].forEach((c, n) =>
    prop(K.balloon + n, (x, y) => {
      for (let j = 0; j < 28; j++) {
        const q = j / 27,
          w =
            q < 0.5
              ? 12.5 * Math.sqrt(1 - (1 - q * 2) ** 2)
              : 12.5 * cos((q - 0.5) * 2.5)
        for (let i = 0; i < 6; i++)
          box(x - w + (i * w) / 3, y - 40 + j, w / 3 + 0.6, 1, c[i % 3])
      }
      box(x - 3, y - 12, 1, 6, dark)
      box(x + 3, y - 12, 1, 6, dark)
      box(x - 3, y - 6, 7, 5, "#a3676e")
    }),
  )
  prop(K.blimp, (x, y) => {
    for (let j = 0; j < 13; j++) {
      const w = 15 * Math.sqrt(max(0, 1 - ((j - 6) / 6.6) ** 2))
      box(
        x - w,
        y - 28 + j,
        w * 2,
        1,
        j > 4 && j < 9 ? "#e0384a" : j > 9 ? "#d7cfe6" : "#ffffff",
      )
    }
    box(x - 16, y - 28, 4, 4, "#b8283a")
    box(x - 16, y - 19, 4, 4, "#b8283a")
    letterW.forEach((row, j) =>
      row.split("").forEach((on, i) => {
        if (on === "1") box(x - 6 + i, y - 27 + j, 1, 1, "#ffffff")
      }),
    )
    box(x - 4, y - 15, 9, 3, "#302242")
    box(x - 3, y - 14, 2, 1, "#ffdaab")
    box(x + 1, y - 14, 2, 1, "#ffdaab")
  })
  prop(K.kite, (x, y) => {
    for (let j = 0; j < 20; j++) {
      const w = j < 8 ? j : (20 - j) * 0.66
      box(x - w, y - 38 + j, w, 1, "#ffc531")
      box(x, y - 38 + j, w, 1, "#e0384a")
    }
    for (let j = 0; j < 18; j++)
      box(
        x + round(sin(j * 0.8) * 3),
        y - 18 + j,
        j % 5 === 2 ? 4 : 1,
        1,
        "#ff6d62",
      )
  })
  prop(K.dog, (x, y) => {
    box(x - 7, y - 10, 13, 6, "#cc9175")
    box(x + 4, y - 15, 7, 6, "#cc9175")
    box(x + 4, y - 16, 2, 4, "#72455f")
    box(x + 10, y - 12, 2, 2, dark)
    box(x - 9, y - 14, 2, 5, "#cc9175")
    box(x - 6, y - 4, 2, 4, "#a3676e")
    box(x + 3, y - 4, 2, 4, "#a3676e")
  })
  prop(K.cart, (x, y) => {
    box(x - 11, y - 17, 22, 13, "#b8283a")
    box(x - 13, y - 30, 26, 4, "#ffc531")
    box(x - 9, y - 26, 1, 9, dark)
    box(x + 9, y - 26, 1, 9, dark)
    box(x - 8, y - 14, 16, 3, "#ffffff")
    box(x - 7, y - 5, 5, 5, dark)
    box(x + 4, y - 5, 5, 5, dark)
  })
  prop(K.ball, (x, y) => {
    box(x - 5, y - 22, 11, 5, "#a3563a")
    box(x - 8, y - 21, 17, 3, "#a3563a")
    box(x - 3, y - 21, 6, 1, "#ffffff")
    box(x - 7, y - 21, 2, 3, "#ffffff")
    box(x + 6, y - 21, 2, 3, "#ffffff")
  })
  ;[
    [K.red, "#c5203a", "#ffffff", "#ffffff"],
    [K.white, "#ffffff", "#ffc531", "#26407e"],
  ].forEach(([at, shirt, helmet, trim]) => {
    for (let f = 0; f < 4; f++)
      prop(Number(at) + f, (x, y) => {
        const light = shirt === "#ffffff",
          low = f === 0 ? 9 : 0,
          dim = light ? "#d7cfe6" : "#8c1f30",
          pants = light ? "#ffc531" : "#ffffff",
          shade = light ? "#cc9175" : "#d7cfe6"
        const u = (a: number, b: number, w: number, h: number, c: string) =>
          fine(x + a / 2, y - (b + h) / 2, w / 2, h / 2, c)
        const step = f === 1 ? 7 : f === 2 ? -4 : f ? 4 : 3
        // Far leg, near leg: cleats, socks, pants with a stripe.
        for (const [d, back] of [
          [-step - 5, 1],
          [step, 0],
        ]) {
          u(d - 1, 0, 10, 4, dark)
          u(d, 4, 7, 6, String(trim))
          u(d, 10, 8, 14 - low, back ? shade : pants)
          if (!back)
            u(d + 3, 10, 1, 14 - low, String(shirt === pants ? trim : shirt))
        }
        const b = 24 - low
        u(-9, b, 18, 4, shade)
        u(-9, b + 3, 19, 17, String(shirt))
        u(-9, b + 3, 4, 17, dim)
        // Shoulder pads and sleeve stripes.
        u(-13, b + 15, 27, 9, String(shirt))
        u(-13, b + 15, 5, 9, dim)
        u(-12, b + 23, 25, 1, String(shirt))
        // A number.
        u(-3, b + 13, 7, 2, String(trim))
        u(2, b + 5, 2, 8, String(trim))
        u(-3, b + 5, 2, 8, String(trim))
        u(-3, b + 5, 7, 2, String(trim))
        // Helmet, stripe, ear hole and cage.
        const h = b + 23
        u(-6, h, 14, 4, skin)
        u(-8, h + 3, 16, 11, String(helmet))
        u(-7, h + 14, 14, 2, String(helmet))
        u(-8, h + 3, 3, 11, light ? "#cc9175" : "#d7cfe6")
        u(-3, h + 15, 6, 1, light ? "#26407e" : "#c5203a")
        u(-2, h + 6, 2, 2, dark)
        u(4, h + 5, 5, 5, dark)
        u(5, h + 7, 2, 3, skin)
        u(4, h + 4, 7, 1, light ? "#26407e" : "#c5203a")
        u(7, h + 7, 4, 1, light ? "#26407e" : "#c5203a")
        u(10, h + 4, 1, 6, light ? "#26407e" : "#c5203a")
        if (f === 3)
          for (const a of [-15, 10]) {
            u(a, b + 20, 6, 8, String(shirt))
            u(a, b + 28, 5, 13, skin)
            u(a, b + 41, 6, 5, "#ffffff")
          }
        else {
          u(-15, b + 9 + (f % 2) * 3, 6, 8, dim)
          u(-15, b + 1 + (f % 2) * 4, 5, 9, skin)
          u(10, b + 10, 6, 7, String(shirt))
          u(11, b + 3 + (f % 2) * 5, 9, 5, skin)
          u(19, b + 3 + (f % 2) * 5, 4, 5, "#ffffff")
        }
      })
  })
  for (let f = 0; f < 2; f++) {
    // The band: tall white hats with a red plume, crossed belts and brass.
    prop(K.band + f, (x, y) => {
      const u = (a: number, b: number, w: number, h: number, c: string) =>
          fine(x + a / 2, y - (b + h) / 2, w / 2, h / 2, c),
        s = f ? 5 : -3
      for (const [d, tone] of [
        [-s, "#0b0a20"],
        [s, "#18163c"],
      ] as [number, string][]) {
        u(-4 + d, 3, 7, 24, tone)
        u(-2 + d, 4, 1, 22, "#c5203a")
        u(-5 + d, 0, 10, 4, "#ffffff")
      }
      u(-9, 26, 18, 24, "#c5203a")
      u(-9, 26, 5, 24, "#8c1f30")
      u(-9, 26, 18, 2, "#ffc531")
      for (let i = 0; i < 9; i++) {
        u(-7 + i * 1.6, 30 + i * 2, 3, 3, "#ffffff")
        u(6 - i * 1.6, 30 + i * 2, 3, 3, "#ffffff")
      }
      u(-10, 47, 8, 3, "#ffc531")
      u(4, 47, 6, 3, "#ffc531")
      u(-6, 52, 14, 12, "#ffb284")
      u(-6, 52, 3, 12, "#cc9175")
      u(4, 57, 2, 3, "#18163c")
      u(-7, 62, 16, 3, "#18163c")
      u(-6, 65, 14, 10, "#ffffff")
      u(-6, 65, 4, 10, "#d7cfe6")
      u(-1, 67, 5, 4, "#c5203a")
      u(-2, 75, 5, 5, "#e0384a")
      u(0, 54 + f, 26, 3, "#ffc531")
      u(6, 50 + f, 14, 2, "#cc9175")
      u(24, 50 + f, 4, 11, "#ffd98a")
      u(28, 48 + f, 2, 15, "#ffc531")
      u(5, 45, 8, 5, "#c5203a")
      u(12, 48 + f, 4, 5, "#ffffff")
    })
    prop(K.cheer + f, (x, y) => person(x, y - f * 1.5, 1 + f * 2, "cheer"))
  }
  const official = (x: number, y: number, up: boolean) => {
    legs(x, y, 0)
    for (let i = 0; i < 6; i++)
      box(x - 6 + i * 2, y - 23, 2, 14, i % 2 ? "#18163c" : "#ffffff")
    box(x - 3, y - 31, 7, 8, skin)
    box(x - 4, y - 34, 9, 4, "#18163c")
    for (const q of [-8, 6])
      box(
        x + q,
        y - (up ? 40 : 22),
        3,
        18 - (up ? 0 : 8),
        up ? skin : "#ffffff",
      )
  }
  prop(K.referee, (x, y) => official(x, y, false))
  // Three diners fill the gap, then the official with both arms up.
  for (let c = 0; c < 3; c++)
    prop(K.sitting + c, (x, y) => {
      box(x - 5, y - 11, 11, 4, denim[0])
      box(x + 4, y - 11, 3, 11, denim[1])
      box(x - 5, y - 25, 10, 14, coat[0])
      box(x - 5, y - 25, 3, 14, coat[1])
      box(x - 3, y - 33, 7, 8, flesh[0])
      box(x + 2, y - 30, 1, 2, dark)
      box(x - 4, y - 35, 8, 4, hair[0])
      box(x - 4, y - 33, 2, c === 1 ? 10 : 5, hair[0])
      box(x + 1, y - 21, 7, 3, coat[1])
      box(x + 8, y - 21, 2, 3, flesh[0])
    })
  prop(K.referee + 4, (x, y) => official(x, y, true))
  prop(K.lantern, (x, y) => {
    box(x - 1, y - 36, 1, 36, dark)
    box(x - 1, y - 36, 9, 1, dark)
    box(x + 3, y - 33, 9, 10, "#f9772f")
    box(x + 5, y - 30, 2, 2, "#fff6c6")
    box(x + 9, y - 30, 2, 2, "#fff6c6")
    box(x + 5, y - 26, 6, 1, "#fff6c6")
  })
}

// ------------------------------------------------------------- Lady Liberty
// In February 1979 her crown and torch appeared to break through the ice.
export const liberty: [number, number, number] = [-1085, 0.1, -440]
export function buildLiberty() {
  const pos: number[] = [],
    nor: number[] = [],
    tint: number[] = [],
    idx: number[] = []
  type V = [number, number, number]
  const turn = Math.atan2(-0.6, -0.8), // she looks north-west, over the lake
    c = cos(turn),
    s = sin(turn),
    S = 1.7
  const green = [0.5, 0.75, 0.66],
    shade = [0.25, 0.54, 0.44],
    deep = [0.16, 0.31, 0.27],
    gold = [1, 0.77, 0.3],
    flame = [1, 0.96, 0.78]
  // Her own axes: x to her left, y up, z the way she faces.
  const out = ([x, y, z]: V): V => [
    liberty[0] + (x * c + z * s) * S,
    liberty[1] + y * S,
    liberty[2] + (-x * s + z * c) * S,
  ]
  function face(a: V, b: V, d: V, e: V, color: number[], glow = 0) {
    const [p, q, r, u] = [a, b, d, e].map(out)
    const x1 = q[0] - p[0],
      y1 = q[1] - p[1],
      z1 = q[2] - p[2],
      x2 = r[0] - p[0],
      y2 = r[1] - p[1],
      z2 = r[2] - p[2]
    const n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2],
      l = hypot(n[0], n[1], n[2]) || 1,
      k = pos.length / 3
    for (const v of [p, q, r, u]) {
      pos.push(...v)
      nor.push(n[0] / l, n[1] / l, n[2] / l)
      tint.push(...color, glow)
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  // A stack of ellipses.
  function lathe(
    rings: [number, number, number, number?, number?][],
    color: (a: number, i: number) => number[],
    sides = 12,
    glow = 0,
  ) {
    for (let i = 0; i < rings.length - 1; i++)
      for (let j = 0; j < sides; j++) {
        const at = (r: (typeof rings)[number], a: number): V => [
          (r[3] ?? 0) + sin(a) * r[1],
          r[0],
          (r[4] ?? 0) + cos(a) * r[2],
        ]
        const a = (j / sides) * PI * 2,
          b = ((j + 1) / sides) * PI * 2
        face(
          at(rings[i], a),
          at(rings[i], b),
          at(rings[i + 1], b),
          at(rings[i + 1], a),
          color((a + b) / 2, i),
          glow,
        )
      }
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number[],
  ) {
    const X = w / 2,
      Z = d / 2
    face(
      [x - X, y, z + Z],
      [x + X, y, z + Z],
      [x + X, y + h, z + Z],
      [x - X, y + h, z + Z],
      color,
    )
    face(
      [x + X, y, z + Z],
      [x + X, y, z - Z],
      [x + X, y + h, z - Z],
      [x + X, y + h, z + Z],
      color,
    )
    face(
      [x - X, y, z - Z],
      [x - X, y, z + Z],
      [x - X, y + h, z + Z],
      [x - X, y + h, z - Z],
      color,
    )
    face(
      [x - X, y + h, z + Z],
      [x + X, y + h, z + Z],
      [x + X, y + h, z - Z],
      [x - X, y + h, z - Z],
      color,
    )
  }
  // Broken ice around her, then the face from the cheekbones up.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2,
      r = 5.6 + noise(i) * 2
    block(
      sin(a) * r,
      0,
      cos(a) * r,
      1.8,
      0.4 + noise(i + 4) * 1.1,
      1.5,
      [0.86, 0.92, 1],
    )
  }
  // Hair parts in waves around a smooth oval face.
  const front = (a: number) => cos(a) > 0.42
  lathe(
    [
      [0, 2.7, 3],
      [1.4, 2.95, 3.35],
      [3.2, 3.05, 3.5],
      [5, 3, 3.45],
      [6.5, 2.9, 3.2],
    ],
    () => green,
    20,
  )
  lathe(
    [
      [0, 3.3, 3],
      [1.3, 3.75, 3.2, 0, -0.5],
      [2.6, 3.5, 3.2, 0, -0.5],
      [3.9, 3.8, 3.3, 0, -0.5],
      [5.2, 3.5, 3.2, 0, -0.4],
      [6.5, 3.6, 3.5, 0, -0.1],
    ],
    (a, i) => (front(a) ? shade : (i + round(a * 4)) % 3 ? shade : deep),
    22,
  )
  // Brow, eyes, a long straight nose and the mouth just above the ice.
  const slab = (pts: V[], color: number[]) =>
    face(pts[0], pts[1], pts[2], pts[3], color)
  for (const q of [-1, 1]) {
    slab(
      [
        [q * 0.5, 4.5, 3.75],
        [q * 2, 4.55, 3],
        [q * 2, 4.95, 3],
        [q * 0.5, 4.95, 3.8],
      ],
      shade,
    )
    slab(
      [
        [q * 0.62, 3.95, 3.62],
        [q * 1.75, 4, 3.05],
        [q * 1.75, 4.45, 3.05],
        [q * 0.62, 4.45, 3.62],
      ],
      deep,
    )
    slab(
      [
        [q * 0.62, 3.72, 3.7],
        [q * 1.7, 3.78, 3.12],
        [q * 1.75, 4, 3.05],
        [q * 0.62, 3.95, 3.62],
      ],
      shade,
    )
    slab(
      [
        [0, 4.8, 3.75],
        [q * 0.42, 4.8, 3.5],
        [q * 0.62, 2.3, 3.45],
        [0, 2.3, 4.35],
      ],
      q > 0 ? green : shade,
    )
  }
  slab(
    [
      [-0.62, 2.3, 3.45],
      [0.62, 2.3, 3.45],
      [0, 2.3, 4.35],
      [0, 2.3, 4.35],
    ],
    deep,
  )
  slab(
    [
      [-0.95, 1.25, 3.35],
      [0.95, 1.25, 3.35],
      [0.7, 1.62, 3.55],
      [-0.7, 1.62, 3.55],
    ],
    deep,
  )
  slab(
    [
      [-0.7, 0.9, 3.4],
      [0.7, 0.9, 3.4],
      [0.95, 1.25, 3.42],
      [-0.95, 1.25, 3.42],
    ],
    shade,
  )
  // Diadem with its windows, and seven rays.
  lathe(
    [
      [6.2, 3.5, 3.9],
      [8, 3.8, 4.2],
      [8.1, 2.8, 3.1],
    ],
    (a, i) => (i ? shade : cos(a) > -0.2 && floor(a * 5) % 2 ? gold : green),
    26,
  )
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 1.32,
      dx = sin(a),
      up = cos(a) * 0.86 + 0.32
    const root: V = [dx * 3.3, 7.9, 1.2],
      tip: V = [dx * 8.2, 7.9 + up * 4.9, 1.6]
    face(
      [root[0] - 0.42, root[1], 1.6],
      [root[0] + 0.42, root[1], 1.6],
      tip,
      tip,
      green,
    )
    face([root[0], root[1], 0.8], [root[0], root[1], 2.2], tip, tip, shade)
  }
  lathe(
    [
      [7.2, 2.8, 3],
      [8.6, 2.2, 2.4, 0, -0.4],
      [9.2, 0.6, 0.7, 0, -0.6],
    ],
    (a, i) => ((i + round(a * 3)) % 2 ? shade : deep),
    12,
  )
  // The raised arm, well clear of the crown.
  const ax = -10.5
  lathe(
    [
      [0, 1.5, 1.5, ax + 0.6, 0],
      [5, 1.2, 1.2, ax + 0.2, 0],
      [8.6, 0.95, 0.95, ax, 0],
      [9.8, 1.3, 1.3, ax, 0],
      [10.6, 1.2, 1.2, ax, 0],
    ],
    (a) => (cos(a) > 0 ? green : shade),
    8,
  )
  lathe(
    [
      [10.2, 0.6, 0.6, ax, 0],
      [12.4, 0.9, 0.9, ax, 0],
      [12.6, 2.1, 2.1, ax, 0],
      [13.4, 2.1, 2.1, ax, 0],
      [13.5, 1, 1, ax, 0],
    ],
    (a, i) => (i === 2 ? (floor(a * 4) % 2 ? shade : green) : deep),
    10,
  )
  lathe(
    [
      [13.4, 1, 1, ax, 0],
      [14.6, 1.45, 1.45, ax, 0],
      [16, 0.9, 0.9, ax, 0.2],
      [17.6, 0.05, 0.05, ax + 0.3, 0.2],
    ],
    (_, i) => (i ? flame : gold),
    7,
    1,
  )
  return {
    position: new Float32Array(pos),
    normal: new Float32Array(nor),
    tint: new Float32Array(tint),
    index: new Uint16Array(idx),
    torch: out([ax, 15, 0]),
  }
}

// Bulbs strung along State Street, around the square and down the Terrace.
export function garland(height: Height) {
  const p: number[] = [],
    o: number[] = []
  const string = (
    pts: P2[],
    side: number,
    gap: number,
    y: number,
    sag: number,
  ) => {
    const path = new Path(pts)
    for (let d = 0, i = 0; d < path.length; d += gap, i++) {
      path.at(d, side, o)
      const q = (i % 8) / 8
      p.push(o[0], height(o[0], o[1]) + y - sin(q * PI) * sag, o[1], i)
    }
  }
  for (const s of [-10, 10]) string(stateStreet, s, 2.4, 9, 2.4)
  // Lines across the street.
  for (let x = -190; x > -900; x -= 44)
    for (let i = 0; i <= 10; i++) {
      const z = -5 + 0.0135 * x + (i - 5) * 2.1
      p.push(x, height(x, z) + 11 - sin((i / 10) * PI) * 3, z, i)
    }
  for (const s of [-13, 13]) string(square, s, 3, 7, 1.6)
  string(terrace, 9, 2, 7, 2)
  string(terrace, -5, 2, 7, 2)
  string(hill, 7, 5, 4, 1)
  string(hill, -7, 5, 4, 1)
  return p
}
