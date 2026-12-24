// Drives the town's traffic and walks its sidewalks for a while, all over the
// map, and counts everything that would look wrong. Run it with check.sh, from
// the app folder:
//     bash scripts/streets/check.sh path/to/esbuild [seconds at each place]
// It builds the city once to find out where the ground is really drawn, keeps
// that in /tmp/streets, and works it out again when the map or the code that
// draws it changes. No browser needed. What it reports:
//   wheels   how far each tyre is off the road, up or down, in metres
//   y jumps  a car or a person going up or down faster than any slope would
//   heading  turning further in one frame than anything with wheels can
//   speed    changing speed harder than brakes do
//   overlap  two vehicles in the same place, counted once per frame and pair
//   pops     turning up or vanishing in plain sight
//   feet     how far each shoe is off the ground
import fs from "node:fs"
import { execFileSync } from "node:child_process"
import { terrain, type MapData } from "../../components/madison/campus"
import { levelRoads } from "../../components/madison/level"
import { beds } from "../../components/madison/rails"
import { cast, person, traffic } from "../../components/madison/life"
import { hire, patrol } from "../../components/madison/patrol"
import { network, walkers } from "../../components/madison/roads"
import { solid } from "../../components/madison/solid"
import { readStreets } from "../../components/madison/streets"
import { themes } from "../../components/madison/themes"
import { underfoot } from "../../components/madison/underfoot"
import { overlap } from "../../components/madison/wheels"
import { chases } from "./chase"
import { drives } from "./drive"
import { truth } from "./truth"
const { abs, hypot, atan2, max, PI, sin, cos } = Math
const [, , dir, app, secs = "60", only = ""] = process.argv,
  raw = (f: string) => {
    const b = fs.readFileSync(f)
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer
  },
  [w, h] = execFileSync("python3", [
    "-c",
    "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGBA');open(sys.argv[2],'wb').write(i.tobytes());print(*i.size)",
    app + "/public/map/madison.png",
    dir + "/map.raw",
  ])
    .toString()
    .split(" ")
    .map(Number),
  map: MapData = {
    pixels: new Uint8ClampedArray(raw(dir + "/map.raw")),
    w,
    h,
  }
map.level = levelRoads(
  [...readStreets(raw(app + "/public/map/streets.bin")), ...beds()],
  terrain(map),
)
const height = terrain(map),
  T = truth(dir),
  foot = underfoot({
    ground: new Float32Array(raw(dir + "/mesh.f32")),
    position: new Float32Array(raw(dir + "/position.f32")),
    normal: new Int8Array(raw(dir + "/normal.i8")),
    fx: new Uint8Array(raw(dir + "/fx.u8")),
    index: new Uint32Array(raw(dir + "/index.u32")),
    height,
    finer: new Int32Array(raw(dir + "/finer.i32")),
    fine: new Float32Array(raw(dir + "/fine.f32")),
  }),
  net = network(readStreets(raw(app + "/public/map/streets.bin")))
solid.put(new Uint8Array(raw(dir + "/solid.bin")))
const cars = traffic(foot, net, { hire, patrol }),
  strollers = walkers(net, foot, 420),
  summer = themes.find((t) => t.id === "summer") ?? themes[0],
  people = cast(summer, foot, [], strollers.folk, new Float32Array(0), height),
  n = cars.rides.length,
  place = new Float32Array(n * 3),
  turn = new Float32Array(n * 2),
  tilt = new Float32Array(n * 2),
  lights = new Float32Array(n * 6)
const where: [string, number, number][] = [
  ["Observatory Drive", -1700, -140],
  ["Muir Knoll", -1460, -200],
  ["Observatory Hill", -1860, -200],
  ["Charter Street", -1790, 20],
  ["Bascom Hill", -1480, -40],
  ["Langdon", -600, -300],
  ["State and Gorham", -608, -15],
  ["Up to the Capitol", -240, -60],
  ["Capitol Square", -60, 90],
  ["University Avenue", -1560, 154],
  ["Camp Randall", -2060, 300],
  ["Campus Drive", -2240, 140],
  ["Lakeshore dorms", -2560, -210],
  ["Johnson Street", -400, 60],
  ["East side", 420, -160],
  ["Tripp Circle", -2205, -315],
]
const worst: Record<string, string[]> = {},
  note = (what: string, said: string) => {
    const l = (worst[what] ??= [])
    // One of each, near enough.
    const place = said
      .replace(/^[^@]*? at /, "")
      .replace(/\d,/g, ",")
      .replace(/\d( |$)/g, " ")
    if (l.length < 14 && !l.some((q) => q.endsWith("#" + place)))
      l.push(said + "   #" + place)
  },
  sum = {
    wheels: 0,
    off: 0,
    gap: 0,
    most: 0,
    rises: 0,
    spins: 0,
    jerks: 0,
    overlap: 0,
    frames: 0,
    pops: 0,
    moving: 0,
    speed: 0,
    feet: 0,
    floating: 0,
    high: 0,
    steps: 0,
    flips: 0,
    popped: 0,
    took: 0,
  },
  pairs = new Set<string>()
const round = (v: number, k = 2) => +v.toFixed(k)
let t = 40
const tell = (i: number) => {
  const c = cars.town.cars[i - cars.own]
  return c
    ? `${c.role ?? (c.bus ? "bus" : "car")} on ${c.e.id}${c.dir > 0 ? "+" : "-"}${c.lane} s ${round(c.s, 0)}/${round(c.e.long, 0)} v ${round(c.v, 1)}${c.arc ? ` turning to ${c.arc.to.id} ${round(c.at, 0)}/${round(c.arc.long, 0)}` : ""}${c.mine ? "" : " no turn"}`
    : "avenue"
}
const DT = 1 / 30,
  o = [0, 0, 0, 0, 0, 0]
where.forEach(([name, x, z], at) => {
  if (!name.startsWith(only)) return
  const was = new Float32Array(n * 5),
    seen = new Float32Array(people.length * 4).fill(1e9),
    yaw0 = at * 2.4,
    eye = { x, y: 3, z, dx: sin(yaw0), dz: cos(yaw0) },
    before = { ...sum }
  let near = 0
  // A little while for everything to come round to the new place.
  for (let k = -240; k < +secs * 30; k++) {
    t += DT
    const from = performance.now()
    strollers.step(t, DT, eye, null)
    cars.move(t, place, turn, tilt, lights, null, eye)
    sum.took += performance.now() - from
    sum.frames++
    const on: number[] = []
    for (let i = 0; i < n; i++) {
      const X = place[i * 3],
        Y = place[i * 3 + 1],
        Z = place[i * 3 + 2],
        dx = turn[i * 2],
        dz = turn[i * 2 + 1],
        far = hypot(X - x, Z - z),
        o = i * 5,
        gone = hypot(X - was[o], Z - was[o + 2]),
        a = atan2(dx, dz)
      if (k > 0 && far < 330 && Y > -50 && was[o + 1] > -50) {
        on.push(i)
        near++
        const bus = cars.rides[i].bus,
          v = gone / DT
        if (gone > 3) {
          if (far < 150 && (X - x) * eye.dx + (Z - z) * eye.dz > 0) {
            sum.pops++
            note("pops", `${name} car ${i} to ${round(X, 0)},${round(Z, 0)}`)
          }
        } else {
          sum.speed += v
          if (v > 0.5) sum.moving++
          if (abs(Y - was[o + 1]) > 0.05 + gone * 0.5) {
            sum.rises++
            note(
              "y jumps",
              `${name} ${round(Y - was[o + 1])} at ${round(X, 0)},${round(Z, 0)}`,
            )
          }
          const spun = abs(((a - was[o + 3] + PI * 3) % (PI * 2)) - PI)
          if (spun > 0.06) {
            sum.spins++
            note(
              "heading",
              `${name} ${round((spun * 180) / PI, 0)}deg at ${round(X, 0)},${round(Z, 0)}`,
            )
          }
          if (was[o + 4] < 90 && abs(v - was[o + 4]) > 0.45) {
            sum.jerks++
            note(
              "speed",
              `${name} ${round(was[o + 4], 1)} to ${round(v, 1)} at ${round(X, 0)},${round(Z, 0)} ${tell(i)}`,
            )
          }
        }
        // Past there nobody can see its wheels, and only two of them are felt for.
        if (k % 5 === 0 && far < 215) {
          // Every wheel, from how the car sits.
          const nose = Math.tan(tilt[i * 2]),
            side = Math.tan(tilt[i * 2 + 1])
          const axle =
            i < cars.own ? 1.7 : cars.town.cars[i - cars.own].base / 2
          for (const f of bus ? [6.2, -6] : [axle, -axle])
            for (const q of bus ? [1.3, -1.3] : [1, -1]) {
              const u = X + dx * f - dz * q,
                v = Z + dz * f + dx * q,
                y = Y + nose * f + side * q,
                gap = y - T.top(u, v, max(y, T.sheet(u, v)) + 0.7, true)
              sum.wheels++
              sum.gap += abs(gap)
              sum.most = max(sum.most, abs(gap))
              if (abs(gap) > 0.12) {
                sum.off++
                if (sum.off % 97 === 1)
                  note(
                    "wheels",
                    `${name} ${round(gap)} at ${round(u, 0)},${round(v, 0)}`,
                  )
              }
            }
        }
      }
      was[o + 4] = gone / DT
      was[o] = X
      was[o + 1] = Y
      was[o + 2] = Z
      was[o + 3] = a
    }
    for (let a = 0; a < on.length; a++)
      for (let b = 0; b < a; b++) {
        const box = (i: number) => ({
            x: place[i * 3],
            z: place[i * 3 + 2],
            yaw: atan2(turn[i * 2], turn[i * 2 + 1]),
            long: (cars.rides[i].half ?? (cars.rides[i].bus ? 9.3 : 2.9)) - 0.2,
            wide: cars.rides[i].bus ? 1.4 : 1.05,
          }),
          p = box(on[a]),
          q = box(on[b])
        if (abs(p.x - q.x) > 20 || abs(p.z - q.z) > 20) continue
        const hit = overlap(p, q)
        if (!hit || hit.deep < 0.1) continue
        sum.overlap++
        const id = [name, on[a], on[b]].join()
        if (!pairs.has(id)) {
          pairs.add(id)
          note(
            "overlap",
            `${name} cars ${on[b]} and ${on[a]} by ${round(hit.deep)} at ${round(p.x, 0)},${round(p.z, 0)} ${tell(on[b])} | ${tell(on[a])}`,
          )
        }
      }
    if (k % 3) continue
    for (let i = 0; i < people.length; i++) {
      const a = people[i],
        s = i * 4
      if (!person(a.kind) || (a.kind > 35 && a.kind < 57)) continue
      a.go(t, o)
      const near = hypot(o[0] - x, o[2] - z) < 130,
        ok = near && k > 0
      if (ok && !a.stands) {
        const g = T.sheet(o[0], o[2])
        // Upstairs, on a deck or in the water is somebody else's business.
        if (o[1] < g + 1.3 && o[1] > g - 1) {
          const gap = o[1] - T.top(o[0], o[2], max(o[1], g) + 0.4, true)
          sum.feet++
          sum.high += abs(gap)
          if (abs(gap) > 0.12) {
            sum.floating++
            if (sum.floating % 499 === 1)
              note(
                "feet",
                `${name} ${round(gap)} at ${round(o[0], 0)},${round(o[2], 0)} kind ${a.kind} no ${i}`,
              )
          }
        }
        const far = hypot(o[0] - seen[s], o[2] - seen[s + 1])
        if (seen[s] < 1e8) {
          const ahead = (o[0] - x) * eye.dx + (o[2] - z) * eye.dz > 0
          if (far > 3 && ahead) {
            sum.popped++
            note(
              "people pops",
              `${name} ${round(o[0], 0)},${round(o[2], 0)} kind ${a.kind} no ${i}`,
            )
          } else if (far > (a.kind === 30 || a.kind === 31 ? 0.9 : 0.7)) {
            sum.steps++
            note(
              "people jumps",
              `${name} ${round(far)} at ${round(o[0], 0)},${round(o[2], 0)} kind ${a.kind} no ${i}`,
            )
          }
          const b = atan2(o[3], o[4]),
            spun = abs(((b - seen[s + 2] + PI * 3) % (PI * 2)) - PI)
          if (spun > 0.9 && far > 0.02 && far < 3) {
            sum.flips++
            note(
              "people flips",
              `${name} ${round((spun * 180) / PI, 0)}deg at ${round(o[0], 0)},${round(o[2], 0)} kind ${a.kind} no ${i}`,
            )
          }
        }
      }
      seen[s] = ok ? o[0] : 1e9
      seen[s + 1] = o[2]
      seen[s + 2] = atan2(o[3], o[4])
    }
  }
  // How many of the sidewalk's own people are within ten metres of any one.
  let ring = 0
  for (const a of strollers.folk) {
    if (hypot(a.x - x, a.z - z) > 250) continue
    let c = 0
    for (const b of strollers.folk) if (hypot(a.x - b.x, a.z - b.z) < 10) c++
    ring = max(ring, c)
  }
  const d = (k: keyof typeof sum) => sum[k] - before[k]
  console.log(
    name.padEnd(20),
    `cars ${round(near / (+secs * 30), 0)}`.padEnd(9),
    `off ${round((100 * d("off")) / max(1, d("wheels")), 1)}%`.padEnd(11),
    `y ${d("rises")} heading ${d("spins")} speed ${d("jerks")} overlap ${d("overlap")} pops ${d("pops")}`.padEnd(
      56,
    ),
    `feet off ${round((100 * d("floating")) / max(1, d("feet")), 1)}% jumps ${d("steps")} flips ${d("flips")} pops ${d("popped")} thickest ${ring}`,
  )
})
const mins = (where.length * +secs) / 60
console.log(`
Cars, ${round(mins, 1)} minutes in ${where.length} places
  wheels off the road by more than 12 cm: ${round((100 * sum.off) / sum.wheels)}%  (average ${round(sum.gap / sum.wheels, 3)} m, worst ${round(sum.most)} m)
  y jumps ${sum.rises}, heading jumps ${sum.spins}, speed jumps ${sum.jerks}, pops in view ${sum.pops}
  overlapping frames ${sum.overlap}, pairs ${pairs.size}
  average speed ${round((sum.speed / max(1, sum.moving)) * 2.237, 1)} mph when moving
People
  feet off the ground by more than 12 cm: ${round((100 * sum.floating) / sum.feet)}%  (average ${round(sum.high / sum.feet, 3)} m)
  jumps ${sum.steps}, flips ${sum.flips}, pops in view ${sum.popped}
Time to move everything ${round(sum.took / sum.frames, 3)} ms a frame`)
for (const [k, l] of Object.entries(worst))
  console.log(k + ":\n  " + l.map((q) => q.replace(/ +#.*/, "")).join("\n  "))
if (!only) {
  console.log("\nThe police")
  chases(cars.beat, net, foot)
  console.log("\nYour own car, over every hill")
  void drives(app, net.edges, foot)
}
