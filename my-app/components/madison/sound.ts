// The sound of the ride. Every source sits at a real spot in the city. It fades
// in as the camera comes near, moves between the speakers as the camera turns,
// and drops to a murmur on the far side of a wall.
import { ENTRY, STAIR, WINDOW } from "./dorm"
import { fountain as mallFountain } from "./mall"
import { HEART, room } from "./morgridge"
import { tracks } from "./score"
import * as s from "./synth"
import type { Bed, Hit } from "./synth"
const { hypot, min, max, random } = Math
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v))

// What the 3D engine reports each frame.
export type Ear = {
  leg: string
  pos: [number, number, number]
  // Unit vector toward the right speaker, along the ground.
  right: [number, number]
  // 0 outside, 1 indoors.
  inside: number
  // Metres above the ground.
  high: number
  night: number
  snow: number
  rain: boolean
  flash: number
  // How hard the crowd at Camp Randall is going, and whether shells are up.
  roar: number
  show: number
  jets: boolean
  // Metres to the nearest water.
  shore: number
  rides: { id: number; x: number; z: number; bus: boolean }[]
}
type Source = {
  at: readonly [number, number]
  y?: number
  reach: number
  level: number
  bed?: Bed
  // Something that happens now and then: seconds between, and what.
  hits?: [number, number, ...Hit[]]
  inside?: boolean
  leg?: string
  // Only by day, only at night, or never in the snow.
  time?: "day" | "night"
  green?: boolean
}
const heart = room(...HEART),
  hall = room(8, 64),
  cafe = room(46, 31),
  doors = room(66.8, 10),
  back = room(0, 57)
const sources: Source[] = [
  // State Street
  { at: [-150, -3], reach: 150, level: 0.5, bed: s.chatter },
  {
    at: [-376, -17],
    reach: 70,
    level: 0.8,
    bed: s.lights,
    hits: [2, 6, s.voice, s.clink],
  },
  {
    at: [-400, -6],
    reach: 120,
    level: 0.55,
    bed: s.chatter,
    hits: [1.5, 5, s.voice, s.step],
  },
  {
    at: [-560, -9],
    reach: 120,
    level: 0.55,
    bed: s.chatter,
    hits: [1.4, 4, s.voice, s.bikeBell],
  },
  { at: [-690, -28], reach: 95, level: 0.95, hits: [1.95, 2.1, s.busker] },
  { at: [-692, -20], reach: 60, level: 0.7, hits: [7, 15, s.clap] },
  {
    at: [-820, -14],
    reach: 110,
    level: 0.55,
    bed: s.chatter,
    hits: [1.5, 5, s.voice, s.step],
  },
  {
    at: [-965, -11],
    reach: 75,
    level: 0.8,
    bed: s.sizzle,
    hits: [1, 3.4, s.clink, s.voice, s.voice, s.cheer],
  },
  { at: [-960, -18], reach: 90, level: 0.7, bed: s.chatter },
  // Library Mall
  { at: mallFountain, reach: 130, level: 0.95, bed: s.fountain },
  {
    at: [-1130, -22],
    reach: 90,
    level: 0.65,
    bed: s.chatter,
    hits: [1.6, 5, s.voice, s.bikeBell, s.step],
  },
  {
    at: [-1240, -60],
    reach: 150,
    level: 0.6,
    hits: [2, 7, s.bird],
    time: "day",
    green: true,
  },
  {
    at: [-1210, 90],
    reach: 110,
    level: 0.5,
    bed: s.chatter,
    hits: [2, 6, s.freewheel, s.voice, s.step],
  },
  // University Avenue
  { at: [-1340, 146], reach: 90, level: 0.6, hits: [9, 18, s.airBrake] },
  {
    at: [-1500, 150],
    reach: 80,
    level: 0.5,
    hits: [4, 9, s.crossing, s.bikeBell],
  },
  { at: [-1560, 190], reach: 110, level: 0.5, hits: [16, 30, s.carillon] },
  {
    at: [-1700, 150],
    reach: 100,
    level: 0.55,
    hits: [6, 14, s.horn, s.airBrake, s.bikeBell],
  },
  // Morgridge Hall
  {
    at: heart,
    y: 24,
    reach: 60,
    level: 0.75,
    bed: s.chatter,
    hits: [1.4, 4, s.keysHit, s.voice, s.step],
    inside: true,
  },
  {
    at: cafe,
    reach: 26,
    level: 0.9,
    hits: [2.5, 6, s.espresso, s.clink],
    inside: true,
  },
  {
    at: room(33, 54),
    reach: 42,
    level: 0.6,
    hits: [6, 13, s.ding],
    inside: true,
  },
  {
    at: hall,
    reach: 30,
    level: 0.5,
    hits: [1.5, 4, s.keysHit, s.step],
    inside: true,
  },
  // Union South and Randall
  {
    at: [-1955, 285],
    reach: 110,
    level: 0.6,
    bed: s.chatter,
    hits: [1.5, 4, s.voice, s.clink, s.step],
  },
  { at: [-1962, 300], reach: 90, level: 0.85, hits: [5, 10, s.bowling] },
  { at: [-2026, 216], reach: 90, level: 0.6, hits: [4, 9, s.crossing, s.horn] },
  { at: [-2100, 240], reach: 130, level: 0.5, hits: [2, 5, s.weights, s.puck] },
  // The arch and the stadium
  {
    at: [-2064, 402],
    reach: 190,
    level: 1.15,
    hits: [1.818, 1.818, s.cadence],
  },
  {
    at: [-2060, 402],
    reach: 110,
    level: 0.7,
    bed: s.chatter,
    hits: [2, 5, s.cheer, s.voice],
  },
  { at: [-2322, 500], reach: 420, level: 1.1, bed: s.stadium },
  {
    at: [-2322, 520],
    reach: 200,
    level: 0.7,
    hits: [3, 8, s.cheer, s.clap, s.whistle, s.cheer],
  },
  // Langdon Street
  {
    at: [-560, -340],
    reach: 110,
    level: 0.45,
    hits: [2, 6, s.voice, s.step, s.door],
  },
  {
    at: [-690, -230],
    reach: 100,
    level: 0.5,
    bed: s.chatter,
    hits: [2, 6, s.voice, s.clink],
  },
  { at: [-771, -121], reach: 130, level: 1.25, hits: [3.871, 3.871, s.party] },
  {
    at: [-768, -128],
    reach: 85,
    level: 1,
    bed: s.chatter,
    hits: [1.2, 3.4, s.cheer, s.voice, s.clink, s.voice],
  },
  {
    at: [-890, -136],
    reach: 90,
    level: 0.45,
    hits: [2, 6, s.voice, s.freewheel, s.step],
  },
  // The Terrace
  { at: [-1275, -224], reach: 150, level: 1.1, hits: [2.222, 2.222, s.combo] },
  {
    at: [-1250, -226],
    reach: 120,
    level: 0.8,
    bed: s.chatter,
    hits: [1.2, 3.6, s.clink, s.voice, s.clap],
  },
  {
    at: [-1240, -270],
    reach: 170,
    level: 0.7,
    hits: [3, 8, s.gull, s.rigging],
    green: true,
  },
  { at: [-1210, -275], reach: 120, level: 0.5, hits: [3, 7, s.rigging] },
  // The hill
  {
    at: [-1470, -73],
    reach: 120,
    level: 0.45,
    bed: s.chatter,
    hits: [2, 6, s.voice, s.step, s.bikeBell],
  },
  {
    at: [-1560, -100],
    reach: 150,
    level: 0.55,
    hits: [2, 6, s.bird],
    time: "day",
    green: true,
  },
  { at: [-1663, -116], reach: 260, level: 1.15, hits: [6.5, 9, s.carillon] },
  {
    at: [-1990, -190],
    reach: 150,
    level: 0.7,
    hits: [5, 11, s.owl, s.chimes],
    time: "night",
  },
  {
    at: [-2372, -262],
    reach: 100,
    level: 0.65,
    hits: [1.5, 5, s.bird, s.bee, s.bird],
    time: "day",
    green: true,
  },
  { at: [-2372, -262], reach: 100, level: 0.5, bed: s.fountain },
  // Cole courts and Kronshage
  { at: [-2520, -252], reach: 80, level: 1, hits: [1.4, 3.4, s.tennis] },
  {
    at: [-2454, -258],
    reach: 60,
    level: 1,
    hits: [1.6, 3.6, s.bounce, s.squeak, s.swish],
  },
  { at: [-2523, -221], reach: 65, level: 0.8, hits: [2, 5, s.kick, s.cheer] },
  {
    at: [-2536, -379],
    reach: 65,
    level: 0.75,
    bed: s.chatter,
    hits: [1.4, 4, s.voice, s.freewheel, s.gobble],
  },
  // Swenson House
  {
    at: [-2545.6, -363],
    y: 9,
    reach: 9,
    level: 1,
    hits: [1.15, 1.3, s.stairs],
    inside: true,
  },
  {
    at: [-2538, -360],
    y: 11,
    reach: 18,
    level: 0.8,
    bed: s.lights,
    hits: [4, 9, s.door, s.voice],
    inside: true,
  },
  {
    at: [-2539, -355.3],
    y: 11,
    reach: 7,
    level: 0.9,
    hits: [1.6, 4, s.keysHit],
    inside: true,
  },
  {
    at: [-2541.9, -353.9],
    y: 11.6,
    reach: 8,
    level: 0.8,
    bed: s.fan,
    inside: true,
  },
  {
    at: [-2543.8, -354],
    y: 11.4,
    reach: 6,
    level: 0.9,
    hits: [1, 2.6, s.bubble],
    inside: true,
  },
  // The lake
  {
    at: [-2690, -470],
    reach: 210,
    level: 0.8,
    hits: [5, 12, s.loon, s.goose],
    green: true,
  },
  {
    at: [-2790, -500],
    reach: 140,
    level: 0.6,
    hits: [2, 5, s.frog],
    time: "night",
    green: true,
  },
  {
    at: [-2640, -425],
    reach: 90,
    level: 0.5,
    hits: [2, 5, s.step, s.voice, s.bikeBell],
  },
  // The fields
  {
    at: [-2692, -262],
    reach: 130,
    level: 0.9,
    hits: [1.4, 3.6, s.kick, s.kick, s.whistle, s.cheer, s.voice],
  },
  {
    at: [-2720, -345],
    reach: 80,
    level: 0.6,
    bed: s.chatter,
    hits: [2, 5, s.clink, s.voice],
  },
  // The Bakke
  {
    at: [-2984, -252],
    y: 8,
    reach: 34,
    level: 0.8,
    hits: [2.4, 6, s.ding, s.voice],
    inside: true,
  },
  {
    at: [-3006, -275],
    y: 9,
    reach: 48,
    level: 1,
    bed: s.treadmills,
    hits: [0.9, 2.6, s.weights],
    inside: true,
  },
  {
    at: [-3004, -297],
    y: 18,
    reach: 36,
    level: 0.6,
    hits: [2, 5, s.voice, s.clap],
    inside: true,
  },
  {
    at: [-2950, -284],
    y: 26,
    reach: 40,
    level: 0.7,
    hits: [1, 2.4, s.step],
    inside: true,
  },
  {
    at: [-2884, -306],
    y: 20,
    reach: 62,
    level: 1.1,
    hits: [0.7, 1.9, s.bounce, s.squeak, s.squeak, s.swish],
    inside: true,
  },
  {
    at: [-2884, -300],
    y: 20,
    reach: 62,
    level: 0.6,
    hits: [11, 20, s.buzzer],
    inside: true,
  },
  {
    at: [-2894, -261],
    y: 9,
    reach: 48,
    level: 1,
    bed: s.rink,
    hits: [1.1, 3, s.skate, s.skate, s.puck],
    inside: true,
  },
  {
    at: [-2918, -312],
    y: 8,
    reach: 40,
    level: 1,
    bed: s.poolBed,
    hits: [1.6, 4.4, s.splash, s.whistle, s.voice, s.drip],
    inside: true,
  },
]
// One-shots for crossing a threshold. They reset once the camera has moved on.
const cues: [
  at: readonly [number, number],
  within: number,
  hit: Hit,
  level: number,
][] = [
  [doors, 5, s.glide, 0.8],
  [back, 5, s.glide, 0.8],
  [ENTRY, 2.2, s.door, 1],
  [[STAIR.down, -360.6], 1.2, s.door, 0.4],
  [[WINDOW.x, WINDOW.z], 1.2, s.whoosh, 0.9],
  [[-2965, -248], 6, s.glide, 0.9],
  [[-2856, -272], 6, s.glide, 0.6],
]
export type Mix = {
  effects: number
  music: number
  track: string
}
export const sounds = {
  tap: s.ui.tap,
  open: s.ui.open,
  theme: s.ui.theme,
  found: s.ui.found,
  all: s.ui.all,
  bulbs: s.clink,
  confetti: s.cheer,
  code: s.keysHit,
  plane: s.whoosh,
  pins: s.bowling,
  notes: s.cadence,
  hearts: s.cheer,
  suns: s.combo,
  bricks: s.puck,
  flamingo: s.goose,
  pennies: s.clink,
  bells: s.carillon,
  stars: s.chimes,
  petals: s.bird,
  turkey: s.gobble,
  wave: s.voice,
  bubbles: s.bubble,
  ripples: s.loon,
  goose: s.goose,
  chalk: s.clap,
  snow: s.skate,
  splash: s.splash,
  badger: s.freewheel,
  everyone: s.cheer,
} satisfies Record<string, Hit>
export type SoundName = keyof typeof sounds

// Which tune suits where the camera is.
function local({ leg, pos: [x], inside, snow }: Ear) {
  if (leg === "home") return "state"
  if (leg === "work") {
    if (x > -1190) return "state"
    if (x > -2000) return "terrace"
    return "gameday"
  }
  if (leg === "skills") {
    if (x > -1090) return "langdon"
    if (x < -2830) return "state"
    if (x < -2560 && !inside) return "snow"
    return x < -1700 && snow > 0.3 ? "snow" : "terrace"
  }
  return leg === "contact" ? "snow" : "terrace"
}

export function createSound(mix: Mix) {
  const c = new AudioContext({ latencyHint: "interactive" }),
    out = c.createDynamicsCompressor(),
    master = c.createGain(),
    fx = c.createGain(),
    city = c.createGain(),
    air = c.createBiquadFilter(),
    echo = s.space(c, 1.7),
    echoed = c.createGain(),
    tunes = c.createGain(),
    front = c.createGain()
  out.threshold.value = -16
  out.ratio.value = 5
  out.release.value = 0.22
  master.gain.value = 0
  // Out of the city, only the interface and the music are left.
  city.gain.value = 0
  air.type = "lowpass"
  air.frequency.value = 16000
  echoed.gain.value = 0
  city.connect(air).connect(fx)
  city.connect(echo).connect(echoed).connect(fx)
  front.connect(fx)
  fx.connect(master)
  tunes.connect(master)
  master.connect(out).connect(c.destination)
  const glideTo = (p: AudioParam, v: number, k = 0.12) =>
    p.setTargetAtTime(v, c.currentTime, k)

  // A place in the mix for one source: a wall, a distance and a side.
  const channel = () => {
    const g = c.createGain(),
      wall = c.createBiquadFilter(),
      pan = c.createStereoPanner()
    g.gain.value = 0
    wall.type = "lowpass"
    wall.frequency.value = 16000
    wall.connect(g).connect(pan).connect(city)
    return {
      in: wall as AudioNode,
      set(level: number, side: number, muffled: number) {
        glideTo(g.gain, level)
        glideTo(pan.pan, clamp(side, -0.9, 0.9))
        glideTo(wall.frequency, 16000 - 15300 * muffled ** 0.4)
      },
      close: () => pan.disconnect(),
    }
  }
  type Live = {
    ch: ReturnType<typeof channel>
    stop?: () => void
    next: number
    idle: number
  }
  const live = new Map<Source, Live>(),
    armed = new Set<number>()
  // Things heard everywhere, by weather and height.
  const beds = {
    wind: s.wind,
    street: s.streetBed,
    waves: s.waves,
    rain: s.rain,
    crickets: s.crickets,
  }
  const bedAt = {} as Record<keyof typeof beds, GainNode>
  let started = false
  function begin() {
    if (started) return
    started = true
    for (const name of Object.keys(beds) as (keyof typeof beds)[]) {
      const g = c.createGain()
      g.gain.value = 0
      g.connect(city)
      beds[name](c, g)
      bedAt[name] = g
    }
  }
  type Car = {
    ch: ReturnType<typeof channel>
    run: ReturnType<typeof s.motor>
    far: number
  }
  const cars = new Map<number, Car>()
  let last: Ear | null = null,
    lastAt = 0,
    flashed = 0,
    boom = 0,
    chirp = 0,
    flying = false,
    pace = 0,
    crowd = 0,
    asleep = false

  function hear(ear: Ear | null) {
    if (c.state !== "running") return
    const now = c.currentTime,
      dt = now - lastAt
    if (dt < 0.05) return
    lastAt = now
    begin()
    glideTo(city.gain, ear ? 1 : 0, ear ? 0.35 : 0.5)
    if (!ear) {
      if (last) {
        last = null
        live.forEach((l) => l.ch.set(0, 0, 0))
        cars.forEach((car) => car.ch.set(0, 0, 0))
      }
      return
    }
    const [x, y, z] = ear.pos,
      { inside, high, right } = ear
    // How fast the camera is going, for the rush of air.
    const moved = last
      ? hypot(x - last.pos[0], y - last.pos[1], z - last.pos[2]) / max(dt, 0.02)
      : 0
    pace += (min(moved, 160) - pace) * 0.2
    last = ear
    glideTo(air.frequency, 15000 - inside * 5000, 0.3)
    glideTo(echoed.gain, 0.05 + inside * 0.5, 0.3)
    const out2 = 1 - inside * 0.92,
      up = clamp((high - 8) / 90)
    glideTo(
      bedAt.wind.gain,
      out2 * (0.05 + up * 0.36 + clamp(pace / 90) * 0.2 + ear.snow * 0.1),
      0.4,
    )
    glideTo(
      bedAt.street.gain,
      out2 * (0.06 + up * 0.12) * (ear.leg === "contact" ? 0.2 : 1),
      0.5,
    )
    glideTo(
      bedAt.waves.gain,
      out2 * 0.75 * clamp(1 - ear.shore / 90) ** 1.5,
      0.5,
    )
    glideTo(bedAt.rain.gain, ear.rain ? 0.5 * (1 - inside * 0.8) : 0, 0.6)
    glideTo(
      bedAt.crickets.gain,
      ear.rain || ear.snow > 0.25
        ? 0
        : out2 * clamp((ear.night - 0.35) * 1.6) * (1 - up) * 0.55,
      0.8,
    )
    const place = (sx: number, sz: number, sy = 0) => {
      const dx = sx - x,
        dz = sz - z,
        flat = hypot(dx, dz) || 1,
        d = hypot(flat, sy ? sy - y : max(0, high - 7))
      // Right beside something, left and right stop meaning much.
      return {
        d,
        side: ((dx * right[0] + dz * right[1]) / flat) * clamp(d / 14),
      }
    }
    for (const src of sources) {
      const { d, side } = place(src.at[0], src.at[1], src.y),
        awake =
          (!src.time || (src.time === "night") === ear.night > 0.5) &&
          !(src.green && ear.snow > 0.25),
        near = awake ? 1.6 * clamp(1 - d / src.reach) ** 2.2 : 0,
        through = src.inside ? 1 - inside : inside,
        level = src.level * near * (1 - through * (src.inside ? 0.97 : 0.78))
      let l = live.get(src)
      if (level < 0.004) {
        if (l && (l.idle += dt) > 1.5) {
          l.stop?.()
          l.ch.close()
          live.delete(src)
        } else l?.ch.set(0, side, through)
        continue
      }
      if (!l) {
        const ch = channel()
        l = {
          ch,
          stop: src.bed?.(c, ch.in),
          next: now + random() * 0.8,
          idle: 0,
        }
        live.set(src, l)
      }
      l.idle = 0
      l.ch.set(level, side, through)
      if (src.hits && now + 0.15 > l.next) {
        const [a, b, ...what] = src.hits,
          at = max(now + 0.02, l.next)
        if (level > 0.012) s.pick(what)(c, l.ch.in, at)
        // Anything in strict time keeps its beat.
        l.next = at + a + random() * (b - a)
      }
    }
    cues.forEach(([at, within, hit, level], i) => {
      const { d } = place(at[0], at[1], y)
      if (d < within && !armed.has(i)) {
        armed.add(i)
        once(hit, level)
      } else if (d > within * 2.5) armed.delete(i)
    })
    // Traffic, each with its own engine and a bend in pitch as it passes.
    for (const ride of ear.rides) {
      const { d, side } = place(ride.x, ride.z),
        reach = ride.bus ? 75 : 48
      let car = cars.get(ride.id)
      if (!car) {
        if (d > reach || cars.size > 5) continue
        const ch = channel()
        car = { ch, run: s.motor(c, ch.in, ride.bus), far: d }
        cars.set(ride.id, car)
      }
      const closing = clamp((car.far - d) / max(dt, 0.03), -40, 40)
      car.far = d
      car.run.bend(closing * 0.0035, now)
      car.ch.set(
        (ride.bus ? 0.62 : 0.42) * 1.5 * clamp(1 - d / reach) ** 2.1 * out2,
        side,
        inside,
      )
    }
    cars.forEach((car, id) => {
      if (ear.rides.some((r) => r.id === id)) return
      car.ch.set(0, 0, 0)
      car.run.stop()
      setTimeout(car.ch.close, 400)
      cars.delete(id)
    })
    // The sky.
    if (ear.flash > 0.8 && flashed < 0.4)
      once(s.thunder, 0.9, 0.3 + random() * 1.1)
    flashed = ear.flash
    if (ear.show > 0.2 && now > boom) {
      once(s.shell, 0.5 * ear.show * out2, 0, random() * 1.4 - 0.7)
      boom = now + 0.5 + random() * 1.3
    }
    if (ear.jets && !flying) once(s.jets, 1)
    flying = ear.jets
    if (ear.roar > 0.3 && now > crowd) {
      once(s.cheer, 0.9 * ear.roar, 0, random() - 0.5)
      crowd = now + 0.45 + random() * 0.5
    }
    // A bird or two, wherever there are trees and daylight.
    if (now > chirp) {
      if (
        ear.night < 0.4 &&
        ear.snow < 0.25 &&
        !ear.rain &&
        !inside &&
        high < 40
      )
        once(s.bird, 0.3, 0, random() * 1.6 - 0.8)
      chirp = now + 1.4 + random() * 4
    }
  }
  function once(hit: Hit, level: number, wait = 0, side = 0) {
    const g = c.createGain(),
      pan = c.createStereoPanner()
    g.gain.value = level
    pan.pan.value = side
    g.connect(pan).connect(city)
    hit(c, g, c.currentTime + 0.02 + wait)
    setTimeout(() => pan.disconnect(), (wait + 8) * 1000)
  }
  // ------------------------------------------------------------------- music
  let deck: { id: string; g: GainNode; n: number; at: number } | null = null,
    want = "",
    since = 0
  function tune(now: number) {
    let id = mix.music ? mix.track : ""
    if (id === "ride") {
      const here = last ? local(last) : deck?.id || "state"
      if (here !== want) {
        want = here
        since = now
      }
      // Stay with a tune until the camera has really moved somewhere new.
      id = !deck || now - since > 2.2 ? want : deck.id
    }
    if (id === (deck?.id ?? "")) return
    if (deck) {
      const { g } = deck
      g.gain.setTargetAtTime(0, now, 0.5)
      setTimeout(() => g.disconnect(), 4000)
    }
    deck = null
    if (!tracks.some((t) => t.id === id)) return
    const g = c.createGain()
    g.gain.setValueAtTime(0, now)
    g.gain.setTargetAtTime(
      tracks.find((t) => t.id === id)!.level,
      now + 0.2,
      0.5,
    )
    g.connect(tunes)
    deck = { id, g, n: 0, at: now + 0.25 }
  }
  const clock = window.setInterval(() => {
    if (c.state !== "running") return
    const now = c.currentTime
    tune(now)
    if (!deck) return
    const t = tracks.find((k) => k.id === deck!.id)!,
      beat = 60 / t.bpm / 4
    // A throttled tab can fall behind. Skip ahead rather than play it all late.
    if (deck.at < now - 0.3) deck.at = now + 0.05
    while (deck.at < now + 0.32) {
      t.play(
        c,
        deck.g,
        deck.at + (deck.n % 2 ? beat * (t.swing ?? 0) : 0),
        deck.n,
        beat,
      )
      deck.n++
      deck.at += beat
    }
  }, 70)
  function blend(next: Mix) {
    mix = next
    glideTo(fx.gain, next.effects ** 1.5 * 1.15, 0.05)
    glideTo(tunes.gain, next.music ** 1.5 * 0.7, 0.08)
  }
  blend(mix)
  // Nothing plays to a tab nobody can see.
  const watch = () => {
    if (document.hidden) c.suspend()
    else if (!asleep) c.resume()
  }
  document.addEventListener("visibilitychange", watch)
  return {
    context: c,
    hear,
    blend,
    now: () => deck?.id ?? "",
    play(name: SoundName) {
      if (c.state === "running" && sounds[name])
        sounds[name](c, front, c.currentTime + 0.01)
    },
    wake() {
      asleep = false
      glideTo(master.gain, 0.9, 0.25)
      return c.resume()
    },
    sleep() {
      asleep = true
      glideTo(master.gain, 0, 0.08)
      setTimeout(() => asleep && c.suspend(), 500)
    },
    close() {
      clearInterval(clock)
      document.removeEventListener("visibilitychange", watch)
      c.close()
    },
  }
}
export type SoundBox = ReturnType<typeof createSound>
