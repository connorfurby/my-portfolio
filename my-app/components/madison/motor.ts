import type { Bit, Engine, Free, Prop } from "./engine"
import type { Crashes } from "./crash"
import { traces } from "./traces"
import { crashes } from "./crash"
import { empty, speedboat } from "./models"
import { rig, type Look } from "./rig"
import { garage, type Ride } from "./rides"
import { afloat, bed, floats, inLake } from "./slipway"
import type { SoundName } from "./sound"
import { current } from "./themes"
import { tallAt } from "./tops"
import { log } from "./miles"
import { strokes } from "./strokes"
import { builds, dress, plume, tuned, type Build, type Tuned } from "./tuning"
import { perch } from "./underfoot"
import { swell } from "./vessel"
import type { Ground } from "./walk"
import { dressed, mine, seated } from "./wardrobe"
import {
  fits,
  overlap,
  ride as bounce,
  roll,
  sprung,
  type Rolling,
} from "./wheels"

// One of anything in the garage, out in the city, with somebody on it. Free roam
// and the races both drive these, so everything feels the same in both.
//
//   const m = motor(engine, ground, "jetski", host)
//   m.put(x, z, yaw)              set down on the nearest spot that fits
//   const view = m.frame(dt, now, pad)   once a frame; hand `view` to the camera
//   m.me                          where it is and how fast, to read or to nudge
//   m.dial                        what there is to write on the screen
//   m.drop()                      everything it made is gone
//
// Anything built on the water can add to it: `m.floors` holds extra things to
// ride up (ramps, wakes), each answering with a height or nought, and `m.shove`
// pushes it about. `m.me.air` says whether it has left the water.
const { sin, cos, abs, min, max, hypot, atan2, PI, exp, floor, random } = Math
export type Pad = {
  // -1 to 1. Right and forward are positive.
  x: number
  // Go and stop: keys and buttons alike.
  gas: number
  // The left thumb up and down, for whatever leans or climbs.
  y: number
  boost: boolean
  // The odd button: drift, lean back, or up.
  odd: boolean
  // The other odd button: down, slower, or a flip.
  low: boolean
  // How far the picture was dragged, in pixels.
  drag: number
}
export const pad = (): Pad => ({
  x: 0,
  gas: 0,
  y: 0,
  boost: false,
  odd: false,
  low: false,
  drag: 0,
})
export type Ticket = { said: string; fine: number; stars: number }
export type Host = {
  sound(s: SoundName): void
  // One word in the middle of the screen, and a line at the top of it.
  shout(text: string): void
  say(text: string): void
  // The police, when there are any.
  stars?(n: number): void
  ticket?(t: Ticket): void
  // A run of tricks that ended on two wheels.
  tricks?(points: number, what: string): void
}
export type Dial = {
  mph: number
  // Boost left, 0 to 1.
  tank: number
  // How far over a wheelie is, -1 flat to 1 gone, with nought the sweet spot.
  // Past 1.5 there isn't one.
  tilt: number
  // What is going on, and what it is worth so far.
  trick: string
  points: number
  times: number
  // Metres up, for whatever flies. Below nought there is nothing to say.
  high: number
  // Which gear, and how hard it is spinning, 0 to 1. No gear, no number.
  gear: number
  rev: number
  // How much a drift has stored up: 0 to 3.
  charge: number
}
// What each stage of a drift is worth when it is let go: seconds of slide it
// takes, how hard it kicks, and the color of the sparks.
const SLIDES: [number, number, number][] = [
  [0.7, 0.55, 0x7ab8ff],
  [1.7, 0.85, 0xff9a3a],
  [3, 1.25, 0xff5fc8],
]
// Balance point, how hard it falls back to the ground, and how much the rider
// can do about it.
const POINT = 0.92,
  FALLS = 5,
  LEAN = 2.6,
  NONE = 9
const wrap = (a: number) => ((((a + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
const ease = (rate: number, dt: number) => 1 - exp(-rate * dt)
const sign = (v: number) => (v < 0 ? -1 : 1)
const FOAM = 0xe8f6ff
const icy = () => current.theme.ice >= 0.4
// The boxes of it, painted, with whoever is on it.
export function outfit(
  r: Ride,
  bare = false,
  build: Build = builds()[r] ?? {},
): Bit[] {
  const g = garage[r],
    fast = r === "boat" && !icy(),
    bits = dress(r, empty(fast ? speedboat : g.bits), build),
    seat = fast ? ([0, 0.9, -0.7] as const) : g.seat
  if (bare) return bits
  if (g.stand) {
    const [x, y, z] = g.stand
    return [
      ...bits,
      ...dressed({ ...mine(), hand: "none" })
        .flatMap((l) => l.bits)
        .map((b): Bit => {
          const c = [...b] as unknown as Bit
          c[0] = x + b[0] * 0.86
          c[1] = y + b[1] * 0.86
          c[2] = z + b[2] * 0.86
          c[3] *= 0.86
          c[4] *= 0.86
          c[5] *= 0.86
          return c
        }),
    ]
  }
  return seat
    ? [
        ...bits,
        ...seated(mine(), seat[0], seat[1], seat[2], { astride: !!seat[3] }),
      ]
    : bits
}
// Whether somebody sits on it rather than in it, so that the view from up front
// is over the handlebars, with nobody's hat in the way.
const onTop = (r: Ride) =>
  !!garage[r].seat && (!!garage[r].seat[3] || garage[r].kind === "paddle")
// Where the view from up front stands: over whatever is highest near the nose,
// and clear of every box on it.
const lookout = (r: Ride) => {
  const s = garage[r].seat
  if (s && onTop(r)) return { ahead: s[2] + 0.12, high: s[1] + 1.26 }
  const g = garage[r],
    bits = empty(r === "boat" && !icy() ? speedboat : g.bits)
  let ahead = g.long * (g.kind === "bike" ? 0.62 : 0.34),
    high = 1.1
  for (const b of bits) {
    // A mast or a wing overhead is not what it has to see over.
    if (b[1] > 2.6 || abs(b[0]) - b[3] / 2 > 0.3) continue
    if (b[2] + b[5] / 2 > ahead - 0.35 && b[2] - b[5] / 2 < ahead + 0.7)
      high = max(high, b[1] + b[4])
  }
  if (g.kind === "plane") ahead = 4.1
  return { ahead, high: high + (g.kind === "bike" ? 0.42 : 0.36) }
}
export function motor(
  engine: Engine,
  map: Ground,
  ride: Ride,
  host: Host,
  {
    stock = false,
    // Whether the police care.
    law = false,
    // Whether there is anybody to run into.
    crowd = true,
    look = "behind" as Look,
  } = {},
) {
  let s: Tuned = tuned(ride, stock)
  const deep = bed(engine),
    kind = s.kind,
    wet = s.wet,
    bike = kind === "bike",
    light = s.wide < 0.6 && !wet && kind !== "lift",
    flies = kind === "plane" || kind === "lift",
    sits = lookout(ride),
    cam = rig(engine.height, engine.foot, map),
    body = sprung(),
    seat = [0, 0, 0],
    me = {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      v: 0,
      slip: 0,
      // Seconds off the ground or the water.
      air: 0,
      // Out of action: on its side, or seeing stars.
      down: false,
      // How hard it last hit something, this frame.
      hit: 0,
    },
    dial: Dial = {
      mph: 0,
      tank: 1,
      tilt: NONE,
      trick: "",
      points: 0,
      times: 1,
      high: -1,
      gear: 0,
      rev: 0,
      charge: 0,
    },
    // Anything extra to ride up: nought where there is nothing.
    floors: ((x: number, z: number) => number)[] = []
  let prop: Prop | null = null,
    // The same without a rider, for looking out from where they sit.
    empty_: Prop | null = null,
    spinner: Prop | null = null,
    turned_ = 0,
    vx = 0,
    vz = 0,
    lean = 0,
    swing = 0,
    peek = 0,
    kick = 0,
    tank = 1,
    wreck = 0,
    flop = 1,
    shake = 0,
    dazed = 0,
    squat = 0,
    paceWas = 0,
    stuck = 0,
    // Where it was last helped out, and how many times running.
    spot: [number, number] = [1e9, 1e9],
    again = 0,
    anchor = [0, 0],
    fumes = plume.fire,
    view: Look = look,
    clock = 0,
    beat = 0,
    alive = true
  // One wheel: how far up the front is, or the back when it is below nought.
  let tip = 0,
    tipping = 0,
    pressed = 0,
    // Upside down in the air, so far.
    flip = 0,
    // A run of tricks.
    chain = 0,
    times = 1,
    cool = 0,
    held = 0,
    metres = 0,
    named = ""
  // In the air for good: how far up, going how fast, and how far it is banked.
  let rise = 0,
    bank = 0,
    throttle = 0,
    nose = 0,
    turning = 0,
    // The flyboard's own somersault.
    spin = 0
  // The gearbox: which one, and the moment between two of them.
  const box_ = !wet && !flies && !/^(bike|bmx|tall|hover|sled)$/.test(ride),
    gears = kind === "bike" ? 5 : s.top > 34 ? 6 : 5
  let gear = 1,
    shift = 0,
    rev = 0,
    // What a slide has stored up, somebody's slipstream, and the last near miss.
    charge = 0,
    tow = 0,
    slung = 0,
    missed = -9,
    quickest = 0,
    boosted = false,
    dry = false
  const passed = new Map<number, number>()
  // What it has been through since it was last written down.
  const done = { far: 0, drift: 0, stops: 0, air: 0, boosts: 0, knocks: 0 }
  let wrote = 0
  const write = () => {
    if (!stock) log(ride, done)
    done.far = done.drift = done.stops = done.air = 0
    done.boosts = done.knocks = 0
  }
  // Whoever is after them.
  let shown = 0,
    wail = 0,
    hush = 0
  const dust = engine.swarm(240),
    specks: number[][] = []
  let mess: Crashes | null = null
  const road = !wet && !flies,
    prints = road ? traces(engine) : null
  let skid = false
  if (road && crowd) {
    mess = crashes(engine, map)
    mess.onKick(() => host.sound("thud"))
  }
  const spark = (
    x: number,
    y: number,
    z: number,
    ink: number,
    hard: number,
    up = hard,
    life = 0.4,
  ) => {
    if (specks.length > 190) return
    specks.push([
      x,
      y,
      z,
      (random() - 0.5) * hard * 1.6,
      random() * up,
      (random() - 0.5) * hard * 1.6,
      ink,
      life + random() * 0.5,
    ])
  }
  // The ground under a corner of it, felt for a metre at a time from the middle,
  // so a steep hill is a hill and a wall is still a wall.
  const under = (u: number, w: number) => {
    const n = max(1, Math.ceil(hypot(u - me.x, w - me.z) / 1.1))
    let h = me.y + 0.3,
      f: number | null = null
    for (let i = 1; i <= n; i++) {
      f = map.floor(
        me.x + ((u - me.x) * i) / n,
        me.z + ((w - me.z) * i) / n,
        h + 0.35,
      )
      if (f !== null) h = f
    }
    if (f === null) return null
    for (const g of floors) {
      const up = g(u, w)
      if (up > 0) f = max(f, (map.low(u, w) ?? f) + up)
    }
    return f
  }
  const frozenOver = () => ride === "boat" && icy()
  const open = (u: number, w: number) =>
    wet
      ? frozenOver()
        ? deep(u, w) < -0.25 && inLake(u, w)
        : floats(deep, map, u, w)
      : under(u, w) !== null
  const clear = (u: number, w: number, a: number) =>
    wet
      ? afloat(deep, map, u, w, a, s.long, s.wide)
      : fits(open, { x: u, z: w, yaw: a, long: s.long, wide: s.wide }, u, w, a)
  const floorAt = (u: number, w: number) => (wet ? 0.05 : (under(u, w) ?? me.y))
  const box: Rolling = {
    x: 0,
    z: 0,
    yaw: 0,
    long: 1,
    wide: 1,
    v: 0,
    slip: 0,
    deep: 0,
    good: null,
  }
  // What it would land on: a roof, the street or the lake.
  const landing = (x: number, z: number) => {
    const g = max(0.05, engine.foot(x, z)),
      up = tallAt(x, z)
    return up > 1.4 ? max(g, max(0, engine.height(x, z)) + up) : g
  }
  function build() {
    fumes = plume[builds()[ride]?.flame ?? "fire"] ?? plume.fire
    const shade: Bit[] =
      wet || flies
        ? []
        : // Tucked in under the body, so it never shows as a mat on the road.
          [
            [
              0,
              0.02,
              0,
              max(0.16, s.wide * 2 - 0.5),
              0.03,
              s.long * 2 - (s.wide < 0.6 ? 1 : 0.7),
              0x140f22,
              0.6,
            ],
          ]
    prop?.drop()
    prop = engine.make([...shade, ...outfit(ride)], "bright")
    empty_?.drop()
    empty_ = null
    if (s.spins) {
      spinner?.drop()
      spinner = engine.make(s.spins.bits.slice(), "bright")
    }
  }
  build()
  // Nothing under them but water: the swimmer is drawn with joints.
  const swimmer =
    ride === "swim" ? engine.figure(dressed({ ...mine(), hand: "none" })) : null
  const stroke = swimmer ? strokes() : null
  let sprinting = false,
    leapt = false
  // Ahead and to the right of the chest, wherever a hand or a foot goes in.
  const spray = (ahead: number, right: number, big: number) => {
    const c = cos(me.yaw),
      n = sin(me.yaw)
    for (let i = 0; i < 2 + big * 4; i++)
      spark(
        me.x + n * ahead + c * -right + (random() - 0.5) * 0.24,
        me.y + 0.12,
        me.z + c * ahead - n * -right + (random() - 0.5) * 0.24,
        i % 3 ? 0xffffff : FOAM,
        0.7 + big * 0.7,
        1 + big * 1.5,
        0.1 + big * 0.04,
      )
  }
  function put(u: number, w: number, a: number) {
    const reset = (x: number, z: number, y: number) => {
      me.x = x
      me.z = z
      me.y = y
      me.yaw = a
      Object.assign(body, sprung(y))
      me.v = me.slip = wreck = dazed = tip = tipping = flip = rise = bank = 0
      nose = throttle = vx = vz = spin = kick = stuck = 0
      chain = metres = 0
      times = 1
      box.deep = 0
      box.good = [x, z, a]
      anchor = [x, z]
      cam.cut()
    }
    if (flies) {
      reset(u, w, landing(u, w))
      return true
    }
    for (let r = 0; r < 90; r++)
      for (let i = 0; i < max(1, r * 6); i++) {
        const g = (i / max(1, r * 6)) * PI * 2,
          px = u + cos(g) * r * 0.8,
          pz = w + sin(g) * r * 0.8,
          y = wet ? 0.05 : (map.low(px, pz) ?? -99)
        // Everything is measured from where it would be standing.
        me.x = px
        me.z = pz
        me.y = y
        if (y < -50 || !clear(px, pz, a)) continue
        // Not into a dead end: it has to be able to pull out.
        if (
          r < 60 &&
          !wet &&
          ![1, -1].some((q) =>
            [4, 8].every((d) =>
              clear(px + sin(a) * d * q, pz + cos(a) * d * q, a),
            ),
          )
        )
          continue
        reset(px, pz, y)
        return true
      }
    reset(u, w, wet ? 0.05 : (map.low(u, w) ?? engine.foot(u, w)))
    return false
  }
  // ------------------------------------------------------------------ tricks
  const PAR = 90
  const credit = (points: number, name: string) => {
    chain += points * times
    cool = 2.4
    named = name
  }
  const bankIt = () => {
    if (chain > 60) {
      host.tricks?.(Math.round(chain / 10) * 10, named)
      if (chain > PAR * 4) host.sound("coin")
    }
    chain = 0
    times = 1
    named = ""
  }
  const lose = () => {
    chain = 0
    times = 1
    named = ""
    cool = 0
  }
  const over = (dir: number, word?: string) => {
    if (wreck) return
    wreck = 0.001
    flop = dir
    shake = 1
    lose()
    tip = tipping = flip = 0
    host.sound("crash")
    host.shout(
      word ?? ["Ouch.", "Yard sale!", "Walk it off."][floor(random() * 3)],
    )
  }
  function oneWheel(dt: number, gas: number, p: Pad, boosting: boolean) {
    if (!s.lift || wreck) return
    // Space or a thumb pulled down is weight on the back wheel.
    const back = held
        ? 0
        : max(-1, min(1, (p.odd ? 1 : 0) - (abs(p.y) > 0.34 ? p.y : 0))),
      quick = abs(me.v),
      room = max(0, 1 - quick / (s.top * 1.25))
    if (me.air > 0.05) {
      // Off the ground, the same lean turns the whole thing over.
      if (me.air > 0.12) flip += back * 4.6 * dt
      else flip = 0
      tipping *= exp(-dt * 2)
      return
    }
    // A tap rather than a pull is a hop.
    if (p.odd) pressed += dt
    else {
      if (pressed > 0 && pressed < 0.2 && s.hop && tip < 0.15) {
        body.vy = s.hop
        body.y += 0.18
        me.air = 0.06
        body.air = 0.06
        host.sound("swish")
        named = "Hop"
      }
      pressed = 0
    }
    // On the back wheel the brake brings it down, rolling or not.
    const stop = gas < 0 && (me.v > 0 || tip > 0) ? -gas : 0
    if (tip < 0 || (tip === 0 && stop > 0.4 && p.odd && me.v > 5)) {
      // Up on the front wheel. Only the brake holds it there.
      let n = -tip,
        up = -tipping
      up +=
        (stop * min(1.15, me.v / 8) * 5.6 -
          FALLS * sin(0.95 - n) -
          (p.odd ? 0 : 3)) *
        dt
      up *= exp(-dt * 2.6)
      n = max(0, n + up * dt)
      if (n === 0) up = max(0, up)
      tip = -n
      tipping = -up
      if (n > 1.3) return over(1, "Over the bars.")
    } else {
      const pull =
          gas > 0
            ? s.lift * gas * (0.5 + 0.5 * room) * (boosting ? 1.3 : 1)
            : 0,
        a =
          pull +
          back * LEAN -
          stop * 7 * (tip > 0.02 ? 1 : 0) -
          FALLS * sin(POINT - tip)
      tipping += a * dt
      tipping *= exp(-dt * 3.4)
      tip += tipping * dt
      if (tip <= 0) {
        if (tipping < -1.6) {
          host.sound("thud")
          shake = max(shake, 0.25)
        }
        tip = 0
        tipping = 0
      }
      if (tip > POINT + 0.52) return over(sign(me.slip), "Looped it.")
    }
    const up = abs(tip) > 0.16 && quick > 1.2
    if (up) {
      metres += quick * dt
      const name = tip > 0 ? "Wheelie" : "Stoppie"
      if (named !== name && metres < 1) named = name
      times = min(8, 1 + floor(metres / 24))
      credit(quick * dt * (tip > 0 ? 9 : 22), name)
      if (bike && random() < dt * 8 && tip > 1.1)
        spark(
          me.x - sin(me.yaw) * s.long,
          me.y + 0.1,
          me.z - cos(me.yaw) * s.long,
          0xffd98a,
          3,
        )
    } else if (metres > 0) {
      metres = 0
    }
  }
  function touchdown() {
    const off = wrap(flip),
      round = Math.round(abs(flip) / (PI * 2))
    flip = 0
    if (abs(off) > 0.95)
      return over(1, off > 0 ? "Too far back." : "Nose first.")
    if (round) {
      times = min(8, times + round)
      credit(420 * round, round > 1 ? round + " flips" : "Flip")
      host.shout(round > 1 ? round + " flips!" : "Flip!")
      host.sound("found")
    }
    // Came down on the back wheel: carry on into a wheelie.
    if (off > 0.12 && s.lift) {
      tip = off
      tipping = 0
    }
  }
  // ---------------------------------------------------------------- on wheels
  function rolling(dt: number, now: number, p: Pad) {
    const gas = held ? 0 : max(-1, min(1, p.gas)),
      sliding = !held && !wet && !s.lift && p.odd && abs(me.v) > 6,
      pull = held ? 0 : p.x,
      flying = body.air > 0.05
    let { v, slip } = me
    // On the road, or on the grass beside it.
    const rough = road && !engine.paved(me.x, me.z),
      snowy = current.theme.snow > 0.5,
      mud = !road
        ? 1
        : s.snow
          ? snowy
            ? 1.12
            : 0.8
          : rough
            ? min(
                1.02,
                (s.slick ? 0.72 : s.knobby ? 0.98 : 0.86) * (s.soft ? 1.12 : 1),
              )
            : 1,
      top = s.top * mud * (1 + tow * 0.06),
      grip =
        s.grip *
        (rough ? (s.slick ? 0.55 : s.knobby || s.soft ? 1.05 : 0.8) : 1)
    // Up through the gears. Each pulls hard low down and runs out at the top.
    let pulls = 1
    if (box_) {
      // It has to slow a good way before it drops back down, or it hunts.
      const span = s.top / gears,
        quick = max(0, v)
      let want = gear
      if (quick > gear * span * 0.96 && gear < gears) want = gear + 1
      else if (quick < (gear - 1) * span * 0.8) want = max(1, gear - 1)
      if (want !== gear && shift <= 0 && !flying) {
        if (want > gear && gas > 0.4) {
          shift = 0.13
          if (kind === "car" && s.top > 24) host.sound("tap")
        }
        gear = want
      }
      shift = max(0, shift - dt)
      const at = max(
        0,
        min(
          1,
          (abs(v) - (gear - 1) * span * 0.72) /
            (span * (1 + (gear - 1) * 0.28)),
        ),
      )
      rev += ((shift > 0 ? 0.35 : 0.22 + at * 0.78) - rev) * ease(14, dt)
      pulls =
        shift > 0 ? 0.25 : (1.34 - (gear - 1) * 0.075) * (1.08 - at * at * 0.11)
    }
    // Tucked in behind somebody going the same way.
    const draft = road && !flying ? wake(dt, v) : 0
    // Once it runs dry it has to be let go of and fill up a little. It used to
    // catch on every other frame, and the whole picture shook in and out.
    if (tank <= 0) dry = true
    else if (dry && !p.boost && tank > 0.06) dry = false
    const boosting =
      !held && !dry && tank > 0 && v > 2 && p.boost && kind !== "paddle"
    if (boosting) {
      tank = max(0, tank - dt / 2.6 / s.tank)
      kick = min(1.3, max(kick, min(1, kick + dt * 4)))
      if (!boosted) done.boosts++
    } else kick = max(0, kick - dt * 1.6)
    boosted = boosting
    // Reverse is slow, and brakes are better than engines.
    const stopping = gas * v < 0,
      brisk = stopping
        ? s.go * 2.4 * s.stop * (tip < 0 ? 0.42 : 1)
        : s.go * pulls * (1 + draft * 0.18)
    let shove = gas * brisk
    if (kind === "paddle" && gas > 0) {
      // A stroke, a glide, and a stroke on the other side.
      beat += dt * (3.4 + gas)
      const dip = max(0, sin(beat))
      shove = gas * s.go * (0.35 + dip * 1.5)
      if (sin(beat) > 0.9 && random() < dt * 30)
        spark(
          me.x + cos(me.yaw) * (floor(beat / PI / 2) % 2 ? 1 : -1),
          0.2,
          me.z - sin(me.yaw) * (floor(beat / PI / 2) % 2 ? 1 : -1),
          FOAM,
          1.4,
        )
    }
    if (kind === "sail") shove = gas < 0 ? gas * 2.6 : 0
    if (!flying) v += (shove + kick * s.go * 1.7) * dt
    if (tip > 0) v = max(0, v)
    if (kind === "sail" && !held) {
      // No engine: the wind does it, and never from straight ahead.
      const off = abs(wrap(me.yaw - wind.from)),
        fill =
          off < 0.62
            ? 0.12
            : min(1, 0.42 + (off - 0.62) * 0.55 - max(0, off - 2.2) * 0.4),
        want = top * fill * (gas < 0 ? 0.2 : 1) * (p.boost && !dry ? 1.12 : 1)
      v += (want - v) * ease(0.5, dt)
    }
    // Hills pull. Left alone on one it stays put, brake on.
    if (!wet && !flying) {
      if (abs(gas) < 0.05 && abs(v) < 0.7) v *= exp(-dt * 9)
      else v -= sin(body.nose) * 8.5 * dt
      slip += sin(body.side) * -3 * dt * min(1, abs(v) / 6)
    }
    if (kind !== "sail")
      v *= exp(
        -dt *
          (gas > 0
            ? s.go / top
            : gas
              ? s.go / s.top
              : wet
                ? kind === "paddle"
                  ? 0.34
                  : 0.42
                : 0.7),
      )
    v = max(-s.top * 0.3, min(top * (1 + kick * 0.42), v))
    // Enough grip to swing the nose round from a standstill.
    const bite =
        s.jet && !frozenOver()
          ? // Nothing steers it but the jet, so off the throttle it goes straight on.
            min(1, 0.2 + max(0, gas) * 0.8) * min(1, 0.35 + abs(v) / 8)
          : kind === "paddle"
            ? 0.75 + 0.25 * min(1, abs(v) / 3)
            : max(
                wet ? 0.16 : abs(gas) * 0.34,
                min(1, abs(v) / (s.top * 0.28)),
              ),
      tame = 1 - max(0, tip) * 0.5,
      turned =
        pull *
        (sliding ? 1.5 : 1) *
        s.turn *
        bite *
        tame *
        // Weight on the front wheels helps them bite.
        (stopping && abs(v) > 5 && !wet ? 1.16 : 1) *
        // A fast bike runs wide. Nothing turns as tightly flat out.
        (1 - 0.34 * min(1, abs(v) / 34)) *
        (flying ? 0.15 : 1) *
        dt *
        ((abs(v) > 0.4 ? v : gas || 1) < 0 ? 1 : -1)
    me.yaw += turned
    swing += (pull * bite - swing) * min(1, dt * 5)
    // On ice, and on the lake, the hull keeps going the way it was going.
    slip += turned * abs(v) * (wet ? 0.9 : sliding ? 0.72 : 0.12)
    slip *= exp(-dt * grip * (sliding ? 0.3 : 1))
    // Sideways, or stood on the brakes.
    skid = (sliding && abs(slip) > 1.4) || (!wet && gas < -0.5 && v > 9)
    if (sliding && abs(slip) > 1.4) {
      const was = charge
      charge = min(3.4, charge + dt * min(1.5, 0.45 + abs(slip) * 0.13))
      done.drift += abs(v) * dt
      const lit = SLIDES.filter((q) => charge >= q[0]).length
      if (SLIDES.some((q) => was < q[0] && charge >= q[0])) host.sound("tick")
      if (lit)
        for (const q of [-1, 1])
          spark(
            me.x - sin(me.yaw) * s.long * 0.7 + cos(me.yaw) * s.wide * q,
            me.y + 0.15,
            me.z - cos(me.yaw) * s.long * 0.7 - sin(me.yaw) * s.wide * q,
            SLIDES[lit - 1][2],
            1.6,
            2.6,
            0.12,
          )
      tank = min(1, tank + abs(slip) * dt * 0.06)
      v *= exp(-dt * 0.22)
      times = 1
      credit(abs(slip) * dt * 16, "Drift")
    }
    if (!sliding && charge) {
      // Straightened out: everything the slide stored comes back at once.
      const lit = SLIDES.filter((q) => charge >= q[0]).length
      if (lit && !flying) {
        kick = max(kick, SLIDES[lit - 1][1])
        v += 1 + lit * 1.2
        host.sound("swish")
        if (lit > 1) host.shout(lit > 2 ? "Super slide!" : "Slide boost")
        if (lit > 1) setTimeout(() => alive && host.shout(""), 800)
      }
      charge = 0
    }
    if (abs(tip) > 0.2) tank = min(1, tank + dt * 0.05)
    squat +=
      (max(
        -0.075,
        min(
          0.075,
          ((v - paceWas) * 0.0032 * (1 + s.height * 0.4)) / max(dt, 0.004),
        ),
      ) -
        squat) *
      min(1, dt * 7)
    paceWas = v
    oneWheel(dt, gas, p, boosting)
    const wide = wet ? 1.4 : 1
    Object.assign(box, {
      x: me.x,
      z: me.z,
      yaw: me.yaw - turned,
      long: s.long,
      wide: s.wide,
      v,
      slip: slip * wide,
    })
    const tried = box.v,
      hard = dt > 0 ? roll(open, box, turned, dt) : 0
    me.x = box.x
    me.z = box.z
    me.yaw = box.yaw
    v = box.v
    slip = box.slip / wide
    me.hit = hard
    // For the log: how far, how long off the ground, and hard stops.
    done.far += abs(v) * dt
    if (body.air > 0.12 || me.air > 0.12) done.air += dt
    if (hard > 6) done.knocks++
    if (abs(v) > quickest) quickest = abs(v)
    else quickest = max(abs(v), quickest - dt * 5)
    if (stopping && quickest > 13 && abs(v) < 3) {
      done.stops++
      quickest = 0
    }
    const shower = (n: number, zing: number) => {
      for (let k = 0; k < n; k++)
        spark(
          me.x + sin(me.yaw) * s.long * sign(tried),
          me.y + 1,
          me.z + cos(me.yaw) * s.long * sign(tried),
          wet ? FOAM : [0xffd98a, 0xfff4e0, 0xb8a8c8][k % 3],
          4 + zing * 0.2,
        )
    }
    // Two wheels and a wall only end one way.
    const spill = (hit: number, dir: number) => {
      shake = 1
      hit /= s.tough
      if (light && hit > 9.5) over(dir)
      else if (hit > 13) dazed = 0.45
      if (hit > 6) lose()
    }
    if (hard > 3) {
      host.sound(hard > 6 ? "crash" : "thud")
      shower(min(24, floor(hard * 1.6)), hard)
      shake = max(shake, min(1, hard / 14))
      spill(hard, slip > 0 ? 1 : -1)
    }
    me.v = v
    me.slip = slip
    if (road) bump(dt, now, shower, spill)
    if (wreck > 0) {
      wreck += dt
      me.v *= exp(-dt * 3.5)
      me.slip *= exp(-dt * 3)
      if (wreck > 1.9) {
        wreck = 0
        me.v = me.slip = 0
        host.shout("")
      }
    }
    // Foot down and going nowhere: after a while it is simply put back on the
    // last street it was on.
    if (hypot(me.x - anchor[0], me.z - anchor[1]) > 2.6 || wreck) {
      anchor = [me.x, me.z]
      stuck = 0
    } else if (!held && abs(gas) > 0.4) stuck += dt
    if (stuck > 2.6 && kind !== "paddle" && kind !== "sail") {
      rescue()
      host.sound("swish")
    }
    if (wet) return sail(dt, now, gas, boosting)
    // Down where the wheels are, a little in from the corners.
    perch(
      floorAt,
      me.x,
      me.z,
      sin(me.yaw),
      cos(me.yaw),
      s.long * 0.66,
      s.long * 0.66,
      light ? 0 : s.wide * 0.8,
      seat,
    )
    const was = body.air
    bounce(body, seat[0], seat[1], seat[2], me.v, dt)
    me.y = body.y
    me.air = body.air
    if (was > 0.05 && body.air === 0) {
      if (was > 0.55 && s.lift) credit(was * 110, "Air")
      touchdown()
    }
    const bumped = body.bump / s.soften
    if (bumped > 3) {
      host.sound("thud")
      shake = max(shake, min(0.8, bumped / 12))
      shower(min(14, floor(bumped * 2)), 0)
      if (light && bumped > 12) over(1, "Hard landing.")
    }
    // Over into the corner as far as the corner asks for, the way a bike has to.
    const force = abs(dt) > 0 ? (turned / dt) * me.v : 0,
      want = bike
        ? max(-0.78, min(0.78, -atan2(force, 13)))
        : // Soft and tall leans over in a corner. Low and stiff hardly moves.
          max(-0.13, min(0.13, force * -0.0052)) *
          (1 + s.height * 0.4) *
          (s.wide > 1.05 ? 1.25 : 1)
    lean += (want - lean) * min(1, dt * (bike ? 8 : 6))
    if (boosting)
      for (let k = 0; k < 2; k++)
        spark(
          me.x - sin(me.yaw) * (s.long + 0.4),
          me.y + 0.7,
          me.z - cos(me.yaw) * (s.long + 0.4),
          fumes[floor(random() * fumes.length)],
          2,
        )
    if (abs(me.slip) > 1.1)
      spark(
        me.x - sin(me.yaw) * s.long,
        me.y + 0.2,
        me.z - cos(me.yaw) * s.long,
        rough ? 0x9a8468 : 0xb8a8c8,
        1.4,
      )
    else if (rough && abs(me.v) > 9 && random() < 0.4)
      spark(
        me.x - sin(me.yaw) * s.long,
        me.y + 0.15,
        me.z - cos(me.yaw) * s.long,
        snowy ? 0xffffff : 0x9a8468,
        1.8,
      )
  }
  // Close behind somebody there is no wind to push. Long enough of that and it
  // is flung out the front of it. And anybody missed by inches is worth a bit.
  function wake(dt: number, v: number) {
    let near_ = 0
    if (v > 11) {
      const fx = sin(me.yaw),
        fz = cos(me.yaw)
      for (const w of [...engine.wheels(me.x, me.z, 24), ...pals]) {
        const dx = w.x - me.x,
          dz = w.z - me.z,
          ahead = dx * fx + dz * fz,
          side = dx * fz - dz * fx,
          along = w.vx * fx + w.vz * fz
        if (ahead > 4 && ahead < 19 && abs(side) < 1.9 && along > 6)
          near_ = max(near_, 1 - (ahead - 4) / 17)
        // Past it, with a hand's width to spare.
        const gap = abs(side) - s.wide - 1
        if (
          v > 15 &&
          abs(ahead) < 2.4 &&
          gap > 0 &&
          gap < 1.1 &&
          clock - (passed.get(w.i) ?? -9) > 4 &&
          clock - missed > 0.6
        ) {
          passed.set(w.i, clock)
          missed = clock
          tank = min(1, tank + 0.07)
          credit(
            along < -2 ? 160 : 90,
            along < -2 ? "Head-on miss" : "Near miss",
          )
          host.sound("swish")
        }
      }
    }
    tow += (near_ - tow) * ease(near_ ? 2.4 : 1.2, dt)
    if (near_ > 0.2) {
      slung += dt
      if (random() < dt * 34) {
        const q = random() < 0.5 ? -1 : 1
        spark(
          me.x + sin(me.yaw) * s.long + cos(me.yaw) * (s.wide + 0.2) * q,
          me.y + 0.6 + random(),
          me.z + cos(me.yaw) * s.long - sin(me.yaw) * (s.wide + 0.2) * q,
          0xffffff,
          0.4,
          0.2,
          0.1,
        )
      }
    } else if (slung) {
      if (slung > 1.3) {
        kick = max(kick, 0.6)
        tank = min(1, tank + 0.2)
        host.shout("Slingshot")
        setTimeout(() => alive && host.shout(""), 800)
      }
      slung = 0
    }
    return tow
  }
  // Rivals in a race, who aren't part of the traffic.
  let pals: { i: number; x: number; z: number; vx: number; vz: number }[] = []
  // Cars, buses, people, and whoever is parked: everybody gets a share of it.
  function bump(
    dt: number,
    now: number,
    shower: (n: number, zing: number) => void,
    spill: (hit: number, dir: number) => void,
  ) {
    for (const w of engine.wheels(me.x, me.z, s.long + 12)) {
      if (abs(w.y - me.y) > 4) continue
      const o = overlap(
        { x: me.x, z: me.z, yaw: me.yaw, long: s.long, wide: s.wide },
        w,
      )
      if (!o) continue
      const ux = sin(me.yaw) * me.v + cos(me.yaw) * me.slip,
        uz = cos(me.yaw) * me.v - sin(me.yaw) * me.slip,
        theirs = w.bus ? 7 : 1.5,
        closing = -((ux - w.vx) * o.x + (uz - w.vz) * o.z),
        // The lighter one gives up more ground.
        give = theirs / (theirs + s.mass),
        px = me.x + o.x * (o.deep * give + 0.02),
        pz = me.z + o.z * (o.deep * give + 0.02)
      if (clear(px, pz, me.yaw)) {
        me.x = px
        me.z = pz
      } else engine.knock(w.i, -o.x * o.deep * 4, -o.z * o.deep * 4, 0)
      if (closing <= 0.4) continue
      const j = (1.3 * closing) / (1 / s.mass + 1 / theirs),
        ax = ux + (o.x * j) / s.mass,
        az = uz + (o.z * j) / s.mass,
        // Where along its side the blow landed turns it.
        twist = -(me.x - w.x) * o.z + (me.z - w.z) * o.x
      me.v = max(-s.top * 0.4, sin(me.yaw) * ax + cos(me.yaw) * az)
      me.slip = max(-6, min(6, cos(me.yaw) * ax - sin(me.yaw) * az))
      if (closing > 1.5)
        engine.knock(
          w.i,
          (-o.x * j) / theirs,
          (-o.z * j) / theirs,
          max(-2.4, min(2.4, (twist * j) / theirs / 14)),
        )
      // Anybody would call that in, and the police don't have to.
      if (closing > 5 && law) engine.law.offend(w.i < 0 ? 0.6 : 0.42)
      if (closing > 3) {
        host.sound("crash")
        if (closing > 5) host.sound("horn")
        shower(min(28, floor(closing * 1.8)), closing)
        shake = max(shake, min(1, closing / 13))
        spill(closing * give * 1.2, me.slip > 0 ? 1 : -1)
      }
    }
    const c = mess?.step(dt, now, {
      x: me.x,
      y: me.y,
      z: me.z,
      yaw: me.yaw,
      long: s.long,
      wide: s.wide,
      vx: sin(me.yaw) * me.v,
      vz: cos(me.yaw) * me.v,
      foot: false,
      mass: s.mass * 4,
    })
    if (c) {
      me.v *= c.keep
      if (c.over) {
        if (law) engine.law.offend(0.36 * c.over)
        host.sound("thud")
        shake = max(shake, 0.4)
      }
      if (c.said) {
        host.say("“" + c.said + "”")
        hush = now + 3
      } else if (hush && now > hush) {
        hush = 0
        host.say("")
      }
    }
    if (!law || dt <= 0) return
    const n = engine.law.chase(dt, {
      x: me.x,
      y: me.y,
      z: me.z,
      yaw: me.yaw,
      v: me.v,
      long: s.long,
      wide: s.wide,
    })
    if (n.what === "star" || n.what === "away") {
      host.say(n.what === "star" ? "“" + n.said + "”" : n.said)
      hush = now + 4
    }
    if (n.what === "away") host.sound("coin")
    if (n.what === "ticket") {
      me.v = me.slip = kick = 0
      dazed = 2.2
      host.sound("whistle")
      host.ticket?.({ said: n.said, fine: n.fine, stars: n.stars })
    }
    const stars = engine.law.law.stars
    if (stars !== shown) host.stars?.((shown = stars))
    if (stars && now - wail > (n.near < 60 ? 1.15 : 2.4)) {
      wail = now
      host.sound("siren")
    }
  }
  // ---------------------------------------------------------------- swimming
  // Nothing like a boat: a push that never quite lets go, a turn that has some
  // weight in it, and a jump like a dolphin's.
  function swim(dt: number, now: number, p: Pad) {
    const gas = held ? 0 : max(-1, min(1, p.gas)),
      sea = swell(me.x, me.z, now),
      flying = me.air > 0
    sprinting =
      !held && !flying && p.boost && gas > 0.2 && tank > (sprinting ? 0 : 0.12)
    tank = sprinting
      ? max(0, tank - dt / 7)
      : min(1, tank + dt * (abs(me.v) < 1 ? 0.24 : 0.13))
    if (!flying) {
      const want =
          gas > 0 ? gas * (sprinting ? s.top * 1.75 : s.top) : gas * 1.9,
        ahead = me.v * sign(want || 1) < abs(want)
      me.v += (want - me.v) * ease(ahead ? (sprinting ? 2 : 1.7) : 1.15, dt)
      if (abs(me.v) < 0.04 && !gas) me.v = 0
    }
    // Round quickly from a standstill, in a wide arc flat out.
    const pull = held ? 0 : p.x
    swing += (pull - swing) * ease(flying ? 1 : 4.6, dt)
    const turned =
      -swing *
      s.turn *
      (1 - 0.42 * min(1, abs(me.v) / (s.top * 1.75))) *
      (flying ? 0.35 : 1) *
      dt
    me.yaw += turned
    Object.assign(box, {
      x: me.x,
      z: me.z,
      yaw: me.yaw - turned,
      long: s.long,
      wide: s.wide,
      v: me.v,
      slip: 0,
    })
    if (dt > 0) roll(open, box, turned, dt)
    me.x = box.x
    me.z = box.z
    me.yaw = box.yaw
    me.v = box.v
    me.slip = 0
    done.far += abs(me.v) * dt
    if (flying) {
      me.air += dt
      done.air += dt
      rise -= 12.5 * dt
      me.y += rise * dt
      // Held down it goes over, forwards or back.
      if (p.odd && leapt) flip += (p.y < -0.3 ? 1 : -1) * 7.4 * dt
      if (!p.odd) leapt = true
      if (me.y <= sea && rise < 0) {
        const off = abs(wrap(flip)),
          round = Math.round(abs(flip) / (PI * 2)),
          high = -rise
        me.air = 0
        me.y = sea
        rise = flip = 0
        splash(off > 1 ? 34 : 14, off > 1 ? 6 : 4)
        host.sound("splash")
        if (off > 1.1) {
          me.v *= 0.25
          dazed = 0.5
          lose()
          host.shout("Belly flop")
          setTimeout(() => alive && host.shout(""), 900)
        } else if (round) {
          times = min(8, times + round)
          credit(260 * round, round > 1 ? round + " somersaults" : "Somersault")
          host.sound("found")
        } else if (high > 5.4) credit(60, "Leap")
      }
    } else {
      me.y += (sea - me.y) * ease(9, dt)
      rise = 0
      if (!p.odd) leapt = true
      if (p.odd && leapt && !held && me.v > 1.6) {
        // Up and out, higher the faster it was going.
        leapt = false
        me.air = 0.001
        rise = 3.9 + me.v * 0.52
        tank = max(0, tank - 0.08)
        splash(16, 4)
        host.sound("swish")
      }
    }
    lean = 0
    nose = 0
    // A trail of it, spreading out behind.
    if (!flying && me.v > 1.4 && random() < dt * me.v * 5) {
      const q = random() < 0.5 ? -1 : 1
      spark(
        me.x - sin(me.yaw) * 1.4 + cos(me.yaw) * q * 0.35,
        0.12,
        me.z - cos(me.yaw) * 1.4 - sin(me.yaw) * q * 0.35,
        FOAM,
        0.7,
        0.4,
        0.05,
      )
    }
  }
  // ------------------------------------------------------------ on the water
  function sail(dt: number, now: number, gas: number, boosting: boolean) {
    const ice = frozenOver(),
      quick = abs(me.v),
      calm = 1 + (1 / s.soften - 1) * 0.6,
      sea = ice ? 0 : swell(me.x, me.z, now, (1 + min(1, quick / 20)) * calm)
    let up = 0
    for (const g of floors) up = max(up, g(me.x, me.z))
    const floor_ = max(sea, up)
    if (me.air > 0) {
      me.air += dt
      rise -= 13.5 * dt
      me.y += rise * dt
      flip -= turning * 5.6 * dt
      if (me.y <= floor_ && rise < 0) {
        const long = me.air,
          off = wrap(flip),
          round = Math.round(abs(flip) / (PI * 2))
        me.air = 0
        me.y = floor_
        rise = flip = 0
        splash(22, 5)
        host.sound("splash")
        if (abs(off) > 0.95) {
          dazed = 1.1
          me.v *= 0.2
          lose()
          host.shout("Wipeout")
        } else if (round) {
          times = min(8, times + round)
          credit(420 * round, round > 1 ? round + " flips" : "Flip")
          host.shout(round > 1 ? round + " flips!" : "Flip!")
          host.sound("found")
        } else if (long > 0.7) credit(long * 110, "Air")
      }
    } else {
      const was = me.y
      me.y += (floor_ - me.y) * ease(14, dt)
      const climb = dt > 0 ? (me.y - was) / dt : 0
      rise += (climb - rise) * ease(12, dt)
      // Off the end of a ramp or the back of a wake.
      if (!ice && quick > 7 && rise > 2.4 && floor_ < me.y - 0.12) {
        me.air = 0.001
        rise = min(9.5, 3 + quick * 0.24)
        host.sound("swish")
      }
    }
    // Up on the plane as it gets going, and flat again once it is there.
    const plane_ =
      kind === "hull"
        ? min(0.17, max(0, gas) * 0.13 * (1 - quick / (s.top * 1.3)) + 0.02)
        : 0
    nose +=
      (plane_ + (ice ? 0 : sin(now * 1.5 + me.x) * 0.02 * calm) - nose) *
      ease(4, dt)
    const into = s.jet
      ? 0.62
      : kind === "sail"
        ? 0.1
        : kind === "paddle"
          ? 0.08
          : 0.2
    let want = swing * into * min(1, quick / 9)
    if (kind === "sail")
      want -= sin(wrap(me.yaw - wind.from)) * 0.26 * min(1, quick / 6)
    lean += (want - lean) * ease(6, dt)
    if (!ice && me.air === 0 && quick > 4 && kind !== "paddle") {
      const tail = s.jet && gas > 0.2 ? 3.2 : quick * 0.12
      for (let i = 0; i < (quick > 12 ? 2 : 1); i++)
        spark(
          me.x - sin(me.yaw) * s.long * 0.95 + (random() - 0.5) * s.wide,
          0.3,
          me.z - cos(me.yaw) * s.long * 0.95 + (random() - 0.5) * s.wide,
          i ? 0xffffff : FOAM,
          1.4 + quick * 0.05,
          tail,
          0.25,
        )
      if (abs(me.slip) > 1.6 || abs(lean) > 0.2) {
        const q = sign(lean) * s.wide
        spark(
          me.x - cos(me.yaw) * q,
          0.25,
          me.z + sin(me.yaw) * q,
          FOAM,
          2.4,
          3,
          0.2,
        )
      }
    } else if (ice && abs(me.slip) > 1.2)
      spark(me.x, 0.2, me.z, 0xffffff, 2, 1.6, 0.2)
    if (boosting)
      spark(
        me.x - sin(me.yaw) * s.long,
        me.y + 0.5,
        me.z - cos(me.yaw) * s.long,
        fumes[floor(random() * fumes.length)],
        2,
      )
  }
  const splash = (n: number, hard: number) => {
    for (let i = 0; i < n; i++)
      spark(
        me.x + (random() - 0.5) * 2,
        0.2,
        me.z + (random() - 0.5) * 2,
        i % 2 ? FOAM : 0xffffff,
        hard,
        hard * 1.2,
        0.3,
      )
  }
  // Nobody goes through a building sideways. True if it was stopped.
  const blocked = (x: number, z: number, y: number) => {
    const r = min(2.2, s.wide + 0.3)
    for (const [u, w] of [
      [sin(me.yaw) * s.long, cos(me.yaw) * s.long],
      [cos(me.yaw) * r, -sin(me.yaw) * r],
      [-cos(me.yaw) * r, sin(me.yaw) * r],
      [0, 0],
    ])
      if (y < landing(x + u, z + w) - 0.9) return true
    return false
  }
  const edges = () => {
    me.x = max(-3400, min(1540, me.x))
    me.z = max(-1700, min(980, me.z))
  }
  // ---------------------------------------------------------- on two water jets
  function jets(dt: number, now: number, p: Pad) {
    const up = !held && p.odd,
      sea = swell(me.x, me.z, now),
      h = me.y - sea
    // It only ever gets as high as the hose is long.
    rise += ((up ? 15 * max(0, 1 - h / 11.5) + 5 : -6.5) - rise * 1.1) * dt
    if (p.low && !held) rise -= 9 * dt
    me.y += rise * dt
    if (me.y < sea) {
      if (rise < -5) {
        splash(20, 4)
        host.sound("splash")
      }
      me.y = sea
      rise = max(0, rise)
    }
    me.air = h > 0.6 ? me.air + dt : 0
    // Shift or a double push goes over backwards.
    if (p.boost && !spin && h > 2.6 && !held) spin = 0.001
    if (spin) {
      spin += dt * 6.6
      if (spin >= PI * 2) {
        spin = 0
        times = min(8, times + 1)
        credit(300, "Backflip")
        host.sound("found")
      } else if (h < 0.5 && spin > 0.9 && spin < 5.4) {
        spin = 0
        dazed = 1.2
        lose()
        host.shout("Wipeout")
        splash(26, 6)
      }
    }
    me.yaw -= p.x * s.turn * dt * (held ? 0 : 1)
    const y = held ? 0 : max(-1, min(1, p.y + p.gas)),
      a = ease(1.8, dt)
    vx += (sin(me.yaw) * y * s.top - vx) * a
    vz += (cos(me.yaw) * y * s.top - vz) * a
    // Along the bank rather than into it, and always back out.
    const swims = (u: number, w: number) => {
      const l = hypot(u, w) || 1
      return floats(
        deep,
        map,
        me.x + u * dt + (u / l) * 1.2,
        me.z + w * dt + (w / l) * 1.2,
      )
    }
    if (!swims(vx, vz)) {
      if (swims(vx, 0)) vz *= -0.3
      else if (swims(0, vz)) vx *= -0.3
      else {
        vx *= -0.3
        vz *= -0.3
      }
    }
    if (swims(vx, vz)) {
      me.x += vx * dt
      me.z += vz * dt
    }
    me.v = vx * sin(me.yaw) + vz * cos(me.yaw)
    nose += (-y * 0.34 - nose) * ease(4, dt)
    lean += (p.x * 0.24 - lean) * ease(4, dt)
    for (const q of [-0.42, 0.42])
      spark(
        me.x + cos(me.yaw) * q,
        me.y,
        me.z - sin(me.yaw) * q,
        FOAM,
        1.2,
        0.4,
        0.15,
      )
    if (up && random() < 0.6)
      spark(me.x, sea + 0.1, me.z, 0xffffff, 3, 2.4, 0.2)
  }
  // --------------------------------------------------------------- in the air
  function aloft(dt: number, p: Pad) {
    const x = held ? 0 : p.x,
      y = held ? 0 : p.y
    let ground = landing(me.x, me.z)
    const down = me.y <= ground + 0.08
    if (kind === "plane") {
      throttle = max(
        0,
        min(
          1,
          throttle + ((p.boost || p.odd ? 1 : 0) - (p.low ? 1 : 0)) * dt * 0.75,
        ),
      )
      const want = s.top * throttle,
        lifts = s.top * 0.42
      me.v += (want - me.v) * ease(want > me.v ? 0.5 : down ? 0.8 : 0.22, dt)
      const fly = me.v > lifts,
        pitch = fly ? y * 0.5 : down ? 0 : -0.24
      nose += (pitch - nose) * ease(down && y <= 0 ? 5 : 1.9, dt)
      bank += ((down ? 0 : x * 0.85) - bank) * ease(3, dt)
      me.yaw -= (down ? x * 0.9 * min(1, me.v / 5) : bank * 0.95 * s.turn) * dt
      // Climbing costs speed, and too little of it means sinking.
      me.v -= sin(nose) * 6 * dt
      rise =
        me.v * sin(nose) * (fly ? 1 : 0.4) -
        (fly || down ? 0 : (lifts - me.v) * 0.7)
      vx = sin(me.yaw) * me.v * cos(nose)
      vz = cos(me.yaw) * me.v * cos(nose)
      lean = bank
    } else {
      const lazy = s.grip < 1,
        a = ease(lazy ? 0.35 : 1.5, dt),
        go_ = p.boost && !dry && tank > 0,
        quick = s.top * (go_ ? 1.35 : 1),
        // The balloon goes with the wind and the rest hover.
        drift = lazy && !down ? 2.4 : 0
      if (tank <= 0) dry = true
      else if (dry && !p.boost && tank > 0.06) dry = false
      if (go_) tank = max(0, tank - dt / 3 / s.tank)
      kick = max(0, min(1, kick + dt * (go_ ? 4 : -2)))
      me.yaw -= x * s.turn * dt
      const go = down && !lazy ? min(1, 0.35) * y : y
      vx += (sin(me.yaw) * go * quick - sin(wind.from) * drift - vx) * a
      vz += (cos(me.yaw) * go * quick - cos(wind.from) * drift - vz) * a
      if (down && lazy) vx = vz = 0
      const climb = s.climb ?? 6,
        push = held
          ? -1
          : p.odd
            ? 1
            : p.low || p.gas < -0.5
              ? -1
              : ride === "glider" && !down
                ? -0.18
                : 0
      rise +=
        (push * climb * (push < 0 ? 0.9 : 1) - rise) *
        ease(lazy ? 0.8 : 2.4, dt)
      if (down && rise < 0) rise = 0
      me.v = vx * sin(me.yaw) + vz * cos(me.yaw)
      nose += (-go * (lazy ? 0.02 : 0.2) - nose) * ease(3, dt)
      lean += (x * (lazy ? 0.02 : 0.24) - lean) * ease(3, dt)
      if (ride === "jetpack" && push > 0)
        for (const q of [-0.2, 0.2])
          spark(
            me.x + cos(me.yaw) * q - sin(me.yaw) * 0.42,
            me.y + 0.7,
            me.z - sin(me.yaw) * q - cos(me.yaw) * 0.42,
            fumes[floor(random() * fumes.length)],
            1.6,
            0,
            0.1,
          )
    }
    const nx = me.x + vx * dt,
      nz = me.z + vz * dt,
      ny = min(210, me.y + rise * dt)
    if (blocked(nx, nz, ny + 0.4)) {
      // Into the side of something: back off it, and up a bit.
      const hard = hypot(vx, vz)
      if (hard > 5) {
        host.sound(hard > 12 ? "crash" : "thud")
        shake = max(shake, min(1, hard / 18))
      }
      vx *= -0.45
      vz *= -0.45
      if (kind === "plane") {
        me.v *= 0.35
        nose = 0.2
      }
      rise = max(rise, 3)
      me.y += rise * dt
    } else {
      me.x = nx
      me.z = nz
      me.y = ny
    }
    edges()
    ground = landing(me.x, me.z)
    if (me.y <= ground) {
      if (rise < -5) {
        host.sound("thud")
        shake = max(shake, min(0.7, -rise / 14))
      }
      me.y = ground
      rise = max(0, rise)
      if (engine.height(me.x, me.z) < -0.25 && me.v > 4) {
        me.y = 0.05 + swell(me.x, me.z, clock) * 0.6
        spark(me.x, 0.2, me.z, FOAM, 3, 3)
      }
    }
    me.air = me.y > ground + 0.3 ? me.air + dt : 0
  }
  // The day's wind, for whatever hasn't got an engine.
  const wind = {
    from: ((new Date().getDate() * 2.4) % (PI * 2)) - PI,
  }
  // Back to somewhere it can move: the street, or open water.
  function rescue() {
    if (wet) {
      const [x, z] = box.good ?? [me.x, me.z]
      put(x - sin(me.yaw) * 3, z - cos(me.yaw) * 3, me.yaw + PI)
      return
    }
    const on = engine.street(me.x, me.z, me.yaw)
    // Back in the same spot of trouble as last time: further along, then.
    again = hypot(me.x - spot[0], me.z - spot[1]) < 14 ? again + 1 : 0
    spot = [me.x, me.z]
    const on_ = again * 11
    if (on) put(on.x + sin(on.yaw) * on_, on.z + cos(on.yaw) * on_, on.yaw)
    else put(me.x + sin(me.yaw) * on_, me.z + cos(me.yaw) * on_, me.yaw)
  }
  function draw(now: number, dt: number) {
    const lying =
        wreck > 0 ? min(1, wreck * 4) * max(0, min(1, (1.9 - wreck) * 2.6)) : 0,
      up = tip + flip,
      // A wheelie turns about the back axle, a stoppie about the front.
      axle = s.long * 0.7,
      about = tip > 0 ? axle : tip < 0 ? -axle : 0,
      ahead = about * (cos(tip) - 1),
      high = abs(sin(tip)) * axle
    const pitch = wet
        ? -nose - flip
        : flies || kind === "jets"
          ? -nose - spin
          : -body.nose - (light ? 0 : squat) - up,
      side = road ? lean - body.side + lying * flop * 1.35 : lean
    let y = me.y + high + lying * 0.25
    // A flip goes round its middle rather than its feet.
    let x = me.x + sin(me.yaw) * ahead,
      z = me.z + cos(me.yaw) * ahead
    const whirl = flip || spin
    if (whirl) {
      const h = kind === "jets" ? 1.3 : 0.7,
        q = kind === "jets" ? spin : flip
      y += h - cos(q) * h
      x += sin(me.yaw) * sin(q) * h
      z += cos(me.yaw) * sin(q) * h
    }
    const within = view === "hood" && onTop(ride)
    if (within && !empty_) empty_ = engine.make(outfit(ride, true), "bright")
    prop?.show(!within)
    empty_?.show(within)
    if (swimmer && stroke)
      swimmer.pose(
        stroke.step(
          dt,
          now,
          me,
          {
            v: me.v,
            turn: swing,
            air: me.air > 0,
            rise,
            flip: -flip,
            sprint: sprinting,
          },
          spray,
        ),
      )
    const drawn = within ? empty_ : prop
    drawn?.at(x, y, z, me.yaw + lying * flop * 0.5, pitch, side)
    if (spinner && s.spins) {
      const [sx, sy, sz] = s.spins.at,
        fast =
          kind === "plane"
            ? 8 + throttle * 34
            : kind === "lift"
              ? me.y > landing(me.x, me.z) + 0.1
                ? 26
                : 12
              : 5 + abs(me.v) * 1.4,
        cp = cos(pitch),
        sp = sin(pitch),
        // Its place on the body, tipped the way the body is.
        fy = sy * cp - sz * sp,
        fz = sz * cp + sy * sp
      turned_ += fast * dt
      spinner.at(
        x + sin(me.yaw) * fz + cos(me.yaw) * sx,
        y + fy,
        z + cos(me.yaw) * fz - sin(me.yaw) * sx,
        s.spins.axis === "y" ? me.yaw + turned_ : me.yaw,
        pitch,
        s.spins.axis === "y" ? 0 : turned_,
      )
    }
    let n = 0
    if (kind === "jets") {
      // The hose, down to the water and away behind.
      const sea = swell(me.x, me.z, now)
      for (let i = 0; i < 26; i++) {
        const t = i / 25,
          back = t * t * 5 + (1 - t) * 0.2,
          h = max(sea - 0.1, me.y - 0.3 - t * (me.y - sea) * 1.25)
        dust.set(
          n++,
          me.x - sin(me.yaw) * back + sin(now * 2 + t * 6) * 0.16 * t,
          h,
          me.z - cos(me.yaw) * back,
          0.2,
          i % 4 ? 0x2a2440 : 0xffd04a,
          0.1,
        )
      }
    }
    for (let i = specks.length - 1; i >= 0; i--) {
      const q = specks[i]
      q[7] -= dt
      if (q[7] < 0) {
        specks[i] = specks[specks.length - 1]
        specks.pop()
        continue
      }
      q[4] -= 9 * dt
      q[0] += q[3] * dt
      q[1] = max(wet || flies ? 0.02 : me.y + 0.05, q[1] + q[4] * dt)
      q[2] += q[5] * dt
      if (n < 236)
        dust.set(
          n++,
          q[0],
          q[1],
          q[2],
          (swimmer ? 0.17 : 0.3) * min(1, q[7] * 2.4),
          q[6],
          0.6,
        )
    }
    dust.draw(n)
    if (prints) {
      const far = s.long * 0.66
      if (!me.air)
        prints.wheels(
          me.x - sin(me.yaw) * far,
          me.z - cos(me.yaw) * far,
          me.yaw,
          s.wide,
          skid,
          (a, b) => map.floor(a, b, me.y + 0.5),
        )
      prints.step(dt)
    }
  }
  return {
    ride,
    me,
    dial,
    floors,
    wind,
    cam,
    get spec() {
      return s
    },
    get tank() {
      return tank
    },
    fill(much: number) {
      tank = min(1, tank + much)
    },
    // Off the line with a kick, for somebody who timed it.
    launch(hard: number) {
      kick = max(kick, hard)
      me.v = max(me.v, 3 + hard * 5)
    },
    // Whoever else there is to tuck in behind.
    among(list: typeof pals) {
      pals = list
    },
    get view() {
      return view
    },
    turnView(to: Look) {
      view = to
    },
    // Parts and paint changed while it was out.
    refit(bare = stock) {
      s = tuned(ride, bare)
      build()
    },
    put,
    rescue,
    clear,
    spark,
    // Pushed from outside: a wake, a rope, a rival.
    shove(x: number, z: number) {
      if (!clear(me.x + x, me.z + z, me.yaw)) return
      me.x += x
      me.z += z
    },
    lying: () => mess?.lying() ?? [],
    // `still` holds it where it is: a countdown, a dialog, a conversation.
    frame(step: number, now: number, p: Pad, still = false): Free {
      const dt = min(step, 0.05)
      clock = now
      dazed = max(0, dazed - dt)
      shake *= exp(-dt * 6)
      held = still || wreck > 0 || dazed > 0 ? 1 : 0
      me.hit = 0
      // A trick is only asked for on purpose.
      turning = p.odd ? (abs(p.y) > 0.3 ? p.y : -1) : 0
      if (kind === "jets") jets(dt, now, p)
      else if (flies) aloft(dt, p)
      else if (swimmer) swim(dt, now, p)
      else rolling(dt, now, p)
      me.down = wreck > 0 || dazed > 0
      if (cool > 0 && me.air < 0.05 && abs(tip) < 0.16) {
        cool -= dt
        if (cool <= 0) bankIt()
      }
      draw(now, dt)
      dial.mph = Math.round(abs(kind === "lift" ? hypot(vx, vz) : me.v) * 2.237)
      dial.tank = kind === "plane" ? throttle : tank
      dial.tilt = tip > 0.05 ? (tip - POINT) / 0.52 : NONE
      dial.trick = chain > 30 ? named : ""
      dial.points = Math.round(chain / 10) * 10
      dial.times = times
      dial.gear = box_ ? (me.v < -0.5 ? -1 : gear) : 0
      dial.rev = rev
      dial.charge = SLIDES.filter((q) => charge >= q[0]).length
      wrote += dt
      if (wrote > 4) {
        wrote = 0
        write()
      }
      dial.high =
        flies || kind === "jets"
          ? max(0, (me.y - landing(me.x, me.z)) / 1.3)
          : -1
      peek = p.drag
        ? max(-2.6, min(2.6, peek - p.drag * 0.006))
        : peek * exp(-dt * (abs(me.v) > 2 ? 1.6 : 0.25))
      const tall = typeof innerWidth !== "undefined" && innerHeight > innerWidth
      const free = cam.aim(dt, {
        x: me.x,
        y: me.y,
        z: me.z,
        yaw: me.yaw,
        nose: wet || flies ? nose : body.nose + max(0, tip) * 0.7,
        back: s.back * (1 + min(0.45, abs(me.v) / 90)),
        up: s.up,
        long: s.long,
        ahead: sits.ahead,
        high: sits.high,
        look: view,
        peek,
        fov: 46 + min(1, abs(me.v) / s.top) * 9 + kick * 9,
        roll:
          -lean * (view === "hood" && onTop(ride) ? 0.45 : bike ? 0.12 : 0.16),
        tall,
      })
      free.rush =
        max(0, min(1, (abs(me.v) / s.top - 0.62) / 0.5)) *
        min(1, abs(me.v) / 24)
      free.boost = min(1, kick)
      if (shake > 0.02) {
        free.eye[0] += sin(now * 71) * shake * 0.22
        free.eye[1] += sin(now * 83) * shake * 0.24
        free.eye[2] += sin(now * 67) * shake * 0.22
      }
      if (road)
        engine.crossing([
          [me.x, me.z] as [number, number],
          ...(mess?.lying() ?? []),
        ])
      return free
    },
    // Left where it is with nobody on it. Gives back something to put away.
    park(): Prop & { x: number; y: number; z: number; ride: Ride } {
      const bits = outfit(ride, true),
        left = engine.make(bits, "bright"),
        tilt = light ? 0.16 : 0
      left.at(me.x, me.y, me.z, me.yaw, road ? -body.nose : 0, tilt)
      return Object.assign(left, { x: me.x, y: me.y, z: me.z, ride })
    },
    drop() {
      if (!alive) return
      alive = false
      write()
      prop?.drop()
      swimmer?.drop()
      empty_?.drop()
      spinner?.drop()
      dust.drop()
      prints?.drop()
      mess?.drop()
      if (road) engine.crossing(null)
      if (law) {
        engine.law.forgive()
        host.stars?.(0)
      }
    },
  }
}
export type Motor = ReturnType<typeof motor>
