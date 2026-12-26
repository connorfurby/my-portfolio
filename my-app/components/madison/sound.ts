// The sound of the ride. Every source sits at a real spot in the city. It fades
// in as the camera comes near, moves between the speakers as the camera turns,
// and drops to a murmur on the far side of a wall.
import { DOOR, ENTRY, inRoom, WINDOW } from "./dorm"
import { fountain as mallFountain } from "./mall"
import { HEART, room } from "./morgridge"
import * as b from "./blasts"
import * as v from "./volleys"
import * as s from "./samples"
import type { Bed, Hit } from "./samples"
import { FIELD, saturday } from "./saturday"
import { flight } from "./flight"
import { tracks } from "./score"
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
  // Where the last play is, 0 at the snap to 1. Far below zero elsewhere.
  play: number
  show: number
  jets: boolean
  // Metres to the nearest water.
  shore: number
  // 0 to 1 as the camera stops in front of a board.
  reading: number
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
  // Playing music of its own, so the soundtrack steps back.
  band?: boolean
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
  { at: [-150, -3], reach: 150, level: 0.55, bed: s.chatter },
  { at: [-178, 24], y: 14, reach: 120, level: 0.6, bed: s.site, time: "day" },
  { at: [-376, -17], reach: 80, level: 0.75, bed: s.bar },
  { at: [-400, -6], reach: 90, level: 0.5, hits: [0.5, 1.4, s.step] },
  {
    at: [-560, -9],
    reach: 120,
    level: 0.6,
    bed: s.chatter,
    hits: [5, 12, s.bikeBell, s.dog],
  },
  { at: [-690, -28], reach: 105, level: 1.1, bed: s.busker, band: true },
  { at: [-692, -20], reach: 60, level: 0.6, hits: [9, 17, s.clap] },
  { at: [-820, -14], reach: 100, level: 0.6, bed: s.cafe },
  {
    at: [-965, -11],
    reach: 70,
    level: 0.8,
    bed: s.sizzle,
    hits: [2, 6, s.clink],
  },
  { at: [-960, -18], reach: 90, level: 0.7, bed: s.bar },
  // Library Mall
  { at: mallFountain, reach: 130, level: 1, bed: s.fountain },
  {
    at: [-1130, -22],
    reach: 90,
    level: 0.65,
    bed: s.chatter,
    hits: [1, 4, s.step, s.step, s.bikeBell],
  },
  {
    at: [-1240, -60],
    reach: 150,
    level: 0.8,
    bed: s.birds,
    time: "day",
    green: true,
  },
  {
    at: [-1210, 90],
    reach: 110,
    level: 0.5,
    bed: s.chatter,
    hits: [2, 7, s.step, s.bikeBell],
  },
  // University Avenue
  { at: [-1500, 150], reach: 90, level: 0.6, bed: s.chatter },
  { at: [-1560, 190], y: 24, reach: 190, level: 0.7, hits: [20, 34, s.church] },
  {
    at: [-1700, 150],
    reach: 90,
    level: 0.5,
    hits: [4, 11, s.bikeBell, s.step],
  },
  // Morgridge Hall
  {
    at: heart,
    y: 24,
    reach: 60,
    level: 0.75,
    bed: s.library,
    hits: [0.8, 2.6, s.key, s.key, s.step],
    inside: true,
  },
  {
    at: cafe,
    reach: 28,
    level: 0.9,
    bed: s.cafe,
    hits: [5, 11, s.espresso, s.clink],
    inside: true,
  },
  {
    at: room(33, 54),
    reach: 42,
    level: 0.5,
    hits: [8, 16, s.ding],
    inside: true,
  },
  {
    at: hall,
    reach: 34,
    level: 0.6,
    hits: [0.4, 1.6, s.key, s.key, s.step],
    inside: true,
  },
  // Union South and Randall
  {
    at: [-1955, 285],
    reach: 110,
    level: 0.7,
    bed: s.bar,
    hits: [3, 7, s.clink],
  },
  { at: [-1962, 300], reach: 90, level: 0.8, hits: [6, 12, s.bowling] },
  { at: [-2100, 240], reach: 130, level: 0.4, hits: [2, 5, s.plates, s.puck] },
  // The arch and the stadium
  { at: [-2064, 402], reach: 210, level: 1.25, bed: s.drumline, band: true },
  {
    at: [-2060, 402],
    reach: 110,
    level: 0.75,
    bed: s.chatter,
    hits: [4, 9, s.cheer],
  },
  { at: FIELD, reach: 420, level: 1.2, bed: s.stadium },
  {
    at: [-2322, 520],
    reach: 200,
    level: 0.75,
    hits: [6, 12, s.cheer, s.clap, s.chant],
  },
  // Langdon Street
  { at: [-560, -340], reach: 110, level: 0.45, hits: [1.5, 6, s.step, s.door] },
  {
    at: [-690, -230],
    reach: 100,
    level: 0.55,
    bed: s.chatter,
    hits: [4, 9, s.clink, s.dog],
  },
  { at: [-771, -121], reach: 140, level: 1.3, bed: s.party, band: true },
  {
    at: [-768, -128],
    reach: 85,
    level: 1,
    bed: s.bar,
    hits: [3, 7, s.cheer, s.clink, s.clink],
  },
  { at: [-890, -136], reach: 90, level: 0.45, hits: [1, 4, s.step] },
  // The Terrace
  { at: [-1275, -224], reach: 150, level: 1.2, bed: s.trio, band: true },
  {
    at: [-1250, -226],
    reach: 120,
    level: 0.85,
    bed: s.bar,
    hits: [3, 8, s.clink, s.clink, s.clap],
  },
  {
    at: [-1240, -270],
    reach: 170,
    level: 0.7,
    hits: [4, 10, s.gull],
    green: true,
    time: "day",
  },
  { at: [-1210, -275], reach: 120, level: 0.9, bed: s.harbor, green: true },
  // The hill
  {
    at: [-1470, -73],
    reach: 120,
    level: 0.5,
    bed: s.chatter,
    hits: [1, 4, s.step],
  },
  {
    at: [-1560, -100],
    reach: 150,
    level: 0.85,
    bed: s.birds,
    time: "day",
    green: true,
  },
  { at: [-1663, -116], reach: 280, level: 1, hits: [11, 16, s.bells] },
  {
    at: [-1990, -190],
    reach: 150,
    level: 0.7,
    bed: s.night,
    hits: [7, 15, s.owl, s.chimes],
    time: "night",
  },
  {
    at: [-2372, -262],
    reach: 100,
    level: 0.8,
    bed: s.birds,
    time: "day",
    green: true,
  },
  { at: [-2372, -262], reach: 100, level: 0.6, bed: s.fountain, green: true },
  // Cole courts and Kronshage
  { at: [-2520, -252], reach: 80, level: 1, hits: [0.9, 1.7, s.racket] },
  { at: [-2454, -258], reach: 60, level: 0.9, hits: [0.5, 1.4, s.bounce] },
  { at: [-2523, -221], reach: 65, level: 0.7, hits: [2, 5, s.kick] },
  {
    at: [-2536, -379],
    reach: 65,
    level: 0.7,
    bed: s.chatter,
    hits: [3, 8, s.step, s.bikeBell],
  },
  // Swenson House
  {
    at: [-2545.6, -363],
    y: 9,
    reach: 9,
    level: 1,
    hits: [0.42, 0.5, s.step],
    inside: true,
  },
  {
    at: [-2538, -360],
    y: 11,
    reach: 18,
    level: 0.7,
    bed: s.library,
    hits: [6, 13, s.door],
    inside: true,
  },
  {
    at: inRoom(-2539, -355.3),
    y: 11,
    reach: 7,
    level: 0.9,
    hits: [0.16, 0.7, s.key],
    inside: true,
  },
  {
    at: inRoom(-2541.9, -353.9),
    y: 11.6,
    reach: 9,
    level: 0.9,
    bed: s.fan,
    inside: true,
  },
  {
    at: inRoom(-2543.8, -354),
    y: 11.4,
    reach: 6,
    level: 0.55,
    bed: s.bubbling,
    inside: true,
  },
  // The lake
  {
    at: [-2690, -470],
    reach: 210,
    level: 0.8,
    hits: [8, 17, s.loon],
    green: true,
  },
  {
    at: [-2790, -500],
    reach: 140,
    level: 0.6,
    hits: [3, 8, s.frog],
    time: "night",
    green: true,
  },
  {
    at: [-2640, -425],
    reach: 90,
    level: 0.5,
    hits: [1, 4, s.step, s.bikeBell],
  },
  // The raft
  { at: [-690, -818], reach: 60, level: 0.9, bed: s.harbor, green: true },
  { at: [-690, -830], reach: 150, level: 0.5, hits: [7, 16, s.loon, s.gull] },
  // The fields
  {
    at: [-2692, -262],
    reach: 130,
    level: 0.9,
    hits: [1.2, 3.2, s.kick, s.kick, s.kick, s.whistle, s.clap],
  },
  {
    at: [-2720, -345],
    reach: 80,
    level: 0.6,
    bed: s.chatter,
    hits: [3, 8, s.clink, s.dog],
  },
  // The Bakke
  {
    at: [-3006, -275],
    y: 9,
    reach: 48,
    level: 1,
    bed: s.gym,
    hits: [1.1, 3.2, s.plates],
    inside: true,
  },
  {
    at: [-3004, -297],
    y: 18,
    reach: 40,
    level: 0.6,
    bed: s.chatter,
    hits: [5, 11, s.clap],
    inside: true,
  },
  {
    at: [-2950, -284],
    y: 26,
    reach: 40,
    level: 0.7,
    hits: [0.3, 0.42, s.step],
    inside: true,
  },
  {
    at: [-2884, -306],
    y: 20,
    reach: 62,
    level: 1,
    hits: [0.45, 1.1, s.bounce],
    inside: true,
  },
  {
    at: [-2894, -261],
    y: 9,
    reach: 48,
    level: 1,
    bed: s.rink,
    hits: [0.7, 2.2, s.skate, s.skate, s.skate, s.puck],
    inside: true,
  },
  {
    at: [-2918, -312],
    y: 8,
    reach: 40,
    level: 1,
    bed: s.pool,
    hits: [2, 5, s.splash, s.splash, s.whistle],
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
  [[DOOR, -358.4], 1.2, s.door, 0.4],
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
  tap: s.tap,
  open: s.open,
  theme: s.theme,
  found: s.found,
  all: s.all,
  bulbs: s.clink,
  confetti: s.cheer,
  code: s.typing,
  plane: s.whoosh,
  pins: s.bowling,
  notes: s.riff(s.drumline, 3.9),
  hearts: s.cheer,
  suns: s.riff(s.trio, 6),
  bricks: s.puck,
  flamingo: s.gull,
  pennies: s.clink,
  bells: s.bells,
  stars: s.chimes,
  petals: s.bird,
  turkey: s.hen,
  wave: s.ding,
  bubbles: s.drip,
  ripples: s.loon,
  goose: s.crow,
  chalk: s.clap,
  snow: s.snowstep,
  splash: s.splash,
  badger: s.bikeBell,
  everyone: s.cheer,
  swish: s.whoosh,
  // The games.
  toss: s.pass,
  thud: s.pads,
  splat: s.splash,
  whistle: s.whistle,
  horn: s.horn,
  roar: s.erupt,
  gasp: s.gasp,
  step: s.step,
  door: s.door,
  coin: s.ding,
  skid: s.skate,
  crash: s.plates,
  grab: s.grab,
  sip: s.espresso,
  bounce: v.bounce,
  net: v.net,
  rim: v.rim,
  board: v.board,
  hole: v.hole,
  caught: v.caught,
  disc: v.disc,
  tagged: v.tagged,
  incoming: v.incoming,
  // Holding off the invaders.
  zap: b.zap,
  tick: b.tick,
  boom: b.boom,
  thump: b.thump,
  hiss: b.sizzle,
  toll: b.toll,
  honk: b.honk,
  hum: b.hum,
  crackle: b.crackle,
  pop: b.pop,
  tock: b.tock,
  alarm: b.alarm,
  click: b.click,
  siren: b.siren,
  // One for each blaster, and everything around them. See volleys.ts.
  zapper: v.zapper,
  confettis: v.confettis,
  buzzer: v.buzzer,
  longshot: v.longshot,
  mortar: v.mortar,
  blower: v.blower,
  flinger: v.flinger,
  fryer: v.fryer,
  rail: v.rail,
  honker: v.honker,
  freezer: v.freezer,
  coil: v.coil,
  launcher: v.launcher,
  brass: v.brass,
  big: v.big,
  magOut: v.magOut,
  magIn: v.magIn,
  perfect: v.perfect,
  dry: v.dry,
  draw: v.draw,
  hit: v.hit,
  crit: v.crit,
  clang: v.clang,
  shatter: v.shatter,
  pip: v.pip,
  burstOut: v.burstOut,
  wreck: v.wreck,
  ouch: v.ouch,
  heart: v.heart,
  mend: v.mend,
  shieldUp: v.shieldUp,
  chitter: v.chitter,
  growl: v.growl,
  screech: v.screech,
  bellow: v.bellow,
  landing: v.landing,
  slip: v.slip,
  dash: v.dash,
  chest: v.chest,
  hush: v.hush,
  canopy: v.canopy,
  closing: v.closing,
  fizz: v.fizz,
  distant: v.distant,
  typist: v.typist,
  sixer: v.sixer,
  doubles: v.doubles,
  clicker: v.clicker,
  auger: v.auger,
  hose: v.hose,
  duck: v.duck,
  muskie: v.muskie,
  harp: v.harp,
  thumper: v.thumper,
  tuner: v.tuner,
  bees: v.bees,
  sprinkler: v.sprinkler,
  slush: v.slush,
  comet: v.comet,
  beacon: v.beacon,
  whiz: v.whiz,
  shell: v.shell,
  rack: v.rack,
  won: v.won,
} satisfies Record<string, Hit>
export type SoundName = keyof typeof sounds

// Which tune suits where the camera is, and what is being played.
function local({ leg, pos: [x], inside, snow, rain, night, shore }: Ear) {
  const cold = snow > 0.3,
    dark = night > 0.5,
    mode = flight.mode,
    kind = mode.includes(":") ? mode.slice(mode.indexOf(":") + 1) : ""
  if (mode === "fight") return "hillfight"
  if (mode === "defend") return "hold"
  if (mode === "tag") return "lasertag"
  if (mode === "royale") return "lastbus"
  if (mode === "drive") return "race"
  if (mode === "dive") return "sky"
  if (mode === "craft") {
    if (kind === "plane" || kind === "jet") return "sky"
    if (kind === "train") return "terrace"
    return "lake"
  }
  if (mode === "build") return "sport"
  if (mode.startsWith("roam")) {
    if (kind === "ride" || /^ride-/.test(kind)) {
      const ride = kind === "ride" ? "" : kind.slice(5)
      if (
        /^(boat|jetski|standup|tourer|runabout|wakeboat|pontoon|sloop|kayak|canoe|sup|shell|airboat|flyboard|swan|swim)$/.test(
          ride,
        )
      )
        return "lake"
      if (/^(plane|jetpack|heli|gyro|balloon|glider)$/.test(ride)) return "sky"
      return "race"
    }
    if (/^out-/.test(kind))
      return /fish|swim|angle|dive|boat|surf/.test(kind) ? "lake" : "sport"
    if (rain) return "rainday"
    if (cold && inside < 0.5) return "snow"
    if (inside > 0.5) return "quiet"
    if (shore < 40) return dark ? "nightwalk" : "lake"
    if (dark) return "nightwalk"
  }
  if (rain && inside < 0.5) return "rainday"
  if (leg === "home") return "state"
  if (leg === "work") {
    if (inside > 0.5) return "quiet"
    if (x > -1190) return dark ? "nightwalk" : "state"
    if (x > -2000) return "terrace"
    return "gameday"
  }
  if (leg === "skills") {
    if (x > -1090) return "langdon"
    if (x < -2830) return "state"
    if (x < -2400) return cold && inside < 0.5 ? "snow" : "quiet"
    return cold && x < -1700 ? "snow" : dark ? "nightwalk" : "terrace"
  }
  if (cold) return "snow"
  if (leg === "contact") return "quiet"
  return dark ? "nightwalk" : "terrace"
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
    aside = c.createGain(),
    front = c.createGain(),
    // The radio's one big knob, and a look at what is coming out of it.
    sweep = c.createBiquadFilter(),
    meter = c.createAnalyser()
  sweep.type = "highpass"
  sweep.frequency.value = 10
  meter.fftSize = 64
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
  tunes.connect(sweep).connect(aside).connect(master)
  sweep.connect(meter)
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
    street: s.street,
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
    asleep = false,
    suited = false
  const saturdays = saturday(c, city, once)

  function hear(ear: Ear | null) {
    if (c.state !== "running") return
    const now = c.currentTime,
      dt = now - lastAt
    if (dt < 0.05) return
    lastAt = now
    begin()
    // The city keeps its voice down while there is something to read.
    glideTo(
      city.gain,
      ear
        ? (1 - ear.reading * (ear.play > 0 ? 0.3 : 0.45)) *
            // Seventy thousand people are loud enough as they are.
            (1 - 0.36 * clamp(ear.play + 1.5))
        : 0,
      ear ? 0.35 : 0.5,
    )
    if (!ear) {
      if (last) {
        last = null
        glideTo(aside.gain, 1, 0.7)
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
    // A full stadium drowns out the street and the crickets.
    const out2 =
        (1 - inside * 0.92) * (1 - 0.9 * clamp((ear.play + 1.8) / 0.8)),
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
    let band = 0
    for (const src of sources) {
      const { d, side } = place(src.at[0], src.at[1], src.y),
        awake =
          (!src.time || (src.time === "night") === ear.night > 0.5) &&
          !(src.green && ear.snow > 0.25),
        near = awake ? 1.6 * clamp(1 - d / src.reach) ** 2.2 : 0,
        through = src.inside ? 1 - inside : inside,
        level = src.level * near * (1 - through * (src.inside ? 0.97 : 0.78))
      if (src.band) band = max(band, level)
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
        if (level > 0.012) {
          const hit = s.pick(what)
          // Fresh snow changes how everyone outside sounds.
          ;(hit === s.step && !src.inside && ear.snow > 0.25
            ? s.snowstep
            : hit)(c, l.ch.in, at)
        }
        l.next = at + a + random() * (b - a)
      }
    }
    glideTo(
      aside.gain,
      1 -
        max(
          clamp(band * 1.8 * mix.effects) * 0.88,
          clamp(ear.play + 1.4) * min(1, mix.effects * 2) * 0.8,
        ),
      0.7,
    )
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
        (ride.bus ? 1.3 : 0.9) * clamp(1 - d / reach) ** 2.1 * out2,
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
    if (ear.show > 0.2 && ear.play < 0.7 && now > boom) {
      once(s.shell, 0.5 * ear.show * out2, 0, random() * 1.4 - 0.7)
      boom = now + 0.5 + random() * 1.3
    }
    if (ear.jets && !flying) once(s.jets, 0.75)
    flying = ear.jets
    if (ear.play > -4 && !suited) {
      suited = true
      s.suitUp(c)
    }
    const game = saturdays.hear(ear.play, now, dt, (u, v) => {
      const { side } = place(FIELD[0] + u, FIELD[1] + v)
      return side * 0.8
    })
    if (ear.roar > 0.3 && (!game || ear.play < 0.7) && now > crowd) {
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
    setTimeout(() => pan.disconnect(), (wait + 9) * 1000)
  }
  // ------------------------------------------------------------------- music
  let deck: { id: string; g: GainNode; stop: () => void } | null = null,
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
      id = !deck || now - since > 2.6 ? want : deck.id
    }
    if (id === (deck?.id ?? "")) return
    // The old tune leaves slowly while the next one arrives.
    if (deck) {
      const { g, stop } = deck
      g.gain.setTargetAtTime(0, now, 0.9)
      setTimeout(() => {
        stop()
        g.disconnect()
      }, 6000)
    }
    deck = null
    const track = tracks.find((t) => t.id === id)
    if (!track) return
    const g = c.createGain()
    g.gain.value = 0
    g.connect(tunes)
    const stop = s.loop(c, g, `music/${id}`, track.long, {
      from: 0,
      ready: (at) => g.gain.setTargetAtTime(track.level, at, 0.7),
    })
    deck = { id, g, stop }
  }
  const clock = window.setInterval(() => {
    if (c.state === "running") tune(c.currentTime)
  }, 200)
  function blend(next: Mix) {
    mix = next
    glideTo(fx.gain, next.effects ** 1.5 * 1.8, 0.05)
    glideTo(tunes.gain, next.music ** 1.5, 0.08)
  }
  blend(mix)
  // The interface has to answer at once, so it is fetched ahead.
  s.ready(c)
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
    // Left takes the top off, right takes the bottom out.
    sweep(v: number) {
      sweep.type = v < 0 ? "lowpass" : "highpass"
      sweep.Q.value = Math.abs(v) > 0.05 ? 4 : 0.5
      glideTo(
        sweep.frequency,
        v < 0 ? 16000 * 0.012 ** -v : 10 + 2600 * v ** 2,
        0.05,
      )
    },
    bars(into: Uint8Array) {
      meter.getByteFrequencyData(into)
    },
    out: front as AudioNode,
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
