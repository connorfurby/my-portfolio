import { bodyOf, gaitOf, looks } from "./beasts"
import type { Bit, Engine, Figure } from "./engine"
import { ease, turned } from "./figures"
import type { Near } from "./neighbors"
import type { Pen, World } from "./outdoors"
import { current } from "./themes"
import type { Ground } from "./walk"
import { tallAt } from "./tops"
import { called, pages, snap, wild, type Beast } from "./wildbook"

// Everything wild that happens to be about. A handful at a time, wherever
// somebody is walking: each picked from whoever lives in that sort of place at
// that time of year, going about its day until it notices you.
const { sin, cos, hypot, atan2, abs, min, max, PI, random, floor } = Math
type Place = "l" | "w" | "s" | "o" | "r" | "g" | "n" | "a" | "t" | "h"
type State = "idle" | "go" | "watch" | "flee" | "fly"
export type One = {
  b: Beast
  body: Figure
  wings: Figure | null
  at: Place
  x: number
  y: number
  z: number
  // Where it is off to, and how high.
  tx: number
  tz: number
  ty: number
  yaw: number
  pitch: number
  beat: number
  pace: number
  state: State
  left: number
  // How jumpy it is feeling, 0 to 1.
  fear: number
  gold: boolean
  seed: number
  age: number
  shot: number
  size: number
  // Whose ground it is on, for the ones at the zoo, and how high that is.
  pen: Pen | null
  base: number
}
export type Walker = {
  x: number
  y: number
  z: number
  pace: number
}
const any = (a: number, b: number) => a + random() * (b - a),
  odds = [0, 10, 5.4, 2.6, 1.1, 0.34]
const gild = (bits: Bit[]): Bit[] =>
  bits.map((b) => {
    const c = [...b] as unknown as Bit,
      n = b[6],
      l =
        (((n >> 16) & 255) * 0.4 + ((n >> 8) & 255) * 0.5 + (n & 255) * 0.1) /
        255,
      f = (v: number) => min(255, floor(v))
    if (l < 0.12) return c
    c[6] = (f(110 + l * 145) << 16) | (f(66 + l * 160) << 8) | f(10 + l * 90)
    c[7] = max(b[7] ?? 0, 0.3)
    return c
  })
// What time of year a scene is. The ones that could be any time say so.
export const season = () => {
  const id = current.theme.id
  return /winter|holidays/.test(id)
    ? "W"
    : /fall|halloween|gameday|cows/.test(id)
      ? "F"
      : /spring|storm/.test(id)
        ? "S"
        : /summer|fireworks|lanterns|prairie/.test(id)
          ? "U"
          : ""
}
export function wildlife(
  engine: Engine,
  ground: Ground,
  host: {
    offer(d: number, r: number, n: Near): void
    sound(s: "click" | "swish" | "all" | "found" | "splash"): void
    flash(): void
  },
  // Somewhere of its own, out past the map, and where its middle is.
  world?: World & { at: [number, number, number] },
) {
  const [MX, MY, MZ] = world?.at ?? [0, 0, 0],
    sea = world?.sea ?? 0,
    most =
      world?.most ??
      (typeof innerWidth !== "undefined" && min(innerWidth, innerHeight) < 700
        ? 8
        : 12),
    dust = engine.swarm(120)
  let room_ = most,
    here: One[] = [],
    wait = 0,
    // Something put out for them, and how long it will last.
    lure: { x: number; z: number; kind: string; left: number } | null = null,
    hush = 0,
    // The one in the picture just now.
    framed: One | null = null
  const wet = (x: number, z: number) =>
      world
        ? !!world.kind?.(x - MX, z - MZ).includes("o") &&
          ground.low(x, z) === null
        : engine.height(x, z) < -0.3 && ground.low(x, z) === null,
    drop = (o: One) => {
      o.body.drop()
      o.wings?.drop()
    }
  // What sort of place this is, for something that would have to stand in it.
  const places = (x: number, z: number, dark: boolean): Place[] => {
    if (world)
      return (world.kind?.(x - MX, z - MZ) ?? "")
        .split("")
        .filter((c) => /[oa]/.test(c) || ground.low(x, z) !== null) as Place[]
    if (wet(x, z)) return ["o"]
    const y = ground.low(x, z)
    if (y === null) return []
    const list: Place[] = ["a"],
      lawn = engine.grass(x, z) !== null,
      near = engine.trees(x, z, 9)
    if (lawn) list.push("l", "g")
    else list.push("r")
    if (near.length && lawn) list.push("w")
    if (near.length) list.push("t", "h")
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2
      if (wet(x + cos(a) * 9, z + sin(a) * 9)) {
        list.push("s")
        break
      }
    }
    if (engine.lamps().some((p) => hypot(p.x - x, p.z - z) < 8))
      list.push(dark ? "n" : "h")
    return list
  }
  const choose = (list: Place[], dark: boolean, snow: boolean) => {
    const when = snow ? "W" : season(),
      had = pages()
    let sum = 0
    const pool: [Beast, Place, number][] = []
    for (const b of wild) {
      if (when && !b.when.includes(when)) continue
      // With no season to go by, winter's own still wait for snow.
      if (!when && b.when === "W") continue
      if (b.hours === "n" ? !dark : b.hours === "d" ? dark : false) continue
      // Birds and butterflies have mostly gone to bed.
      if (
        dark &&
        !b.hours &&
        /birds|wings/.test(b.set) &&
        !b.at.includes("n") &&
        !/^(goose|duck|gull)/.test(b.look)
      )
        continue
      const fits = list.filter((p) => b.at.includes(p))
      if (!fits.length) continue
      const here_ = world?.odds?.(b) ?? 1
      if (!here_) continue
      let w = here_ * odds[b.rare] * (had[b.id] ? 0.7 : 1.25)
      if (b.set === "legends") w *= 0.4
      if (/bugs|crawl/.test(b.set)) w *= 0.7
      if (here.some((o) => o.b.id === b.id)) w *= 0.35
      if (lure)
        w *=
          lure.kind === "seed"
            ? b.set === "birds"
              ? 3
              : /squirrel|chip/.test(b.look)
                ? 3
                : 0.5
            : lure.kind === "light"
              ? b.at.includes("n")
                ? 6
                : 0.4
              : b.set === "mammals"
                ? 4
                : 0.6
      sum += w
      pool.push([b, fits[floor(random() * fits.length)], sum])
    }
    const roll = random() * sum
    return pool.find((p) => p[2] >= roll)
  }
  const arrive = (me: Walker, facing: number, dark: boolean, snow: boolean) => {
    // Mostly somewhere ahead, and never right on top of anybody.
    const a = facing + any(-1.5, 1.5) + (random() < 0.2 ? PI : 0),
      r = lure ? any(3, 11) : any(11, 34),
      from = lure ?? me,
      x = from.x + sin(a) * r,
      z = from.z + cos(a) * r,
      list = places(x, z, dark)
    if (!list.length || hypot(x - me.x, z - me.z) < 7) return
    const pick = choose(list, dark, snow)
    if (pick) put(pick[0], pick[1], x, z)
  }
  const put = (b: Beast, at: Place, x: number, z: number) => {
    const gold = random() < 1 / 90,
      limbs = (out: boolean) =>
        bodyOf(b.look, out).map((l) => ({
          at: l.at,
          bits: gold ? gild(l.bits) : l.bits,
        })),
      o: One = {
        b,
        body: engine.figure(limbs(false)),
        wings: null,
        at,
        x,
        y: 0,
        z,
        tx: x,
        tz: z,
        ty: 0,
        yaw: random() * 6.28,
        pitch: 0,
        beat: random() * 6,
        pace: 0,
        state: "idle",
        left: any(0.4, 3),
        fear: 0,
        gold,
        seed: random() * 100,
        age: 0,
        shot: 0,
        size: b.size * any(0.92, 1.1),
        pen: null,
        base: 0,
      }
    if (at === "t" || (at === "h" && gaitOf(b.look) === "bird")) {
      const tree = engine.trees(x, z, 10)[0],
        lamp = engine.lamps().find((p) => hypot(p.x - x, p.z - z) < 9)
      if (at === "h" && lamp && (!tree || random() < 0.6)) {
        o.x = lamp.x
        o.z = lamp.z
        o.y = lamp.y + 0.3
      } else if (tree) {
        const a = random() * 6.28
        o.at = "t"
        o.x = tree[0] + cos(a) * (0.16 + tree[3] * 0.012)
        o.z = tree[2] + sin(a) * (0.16 + tree[3] * 0.012)
        o.y = tree[1] + any(1.6, min(4.2, tree[3] * 0.32))
        // Facing the bark.
        o.yaw = atan2(tree[0] - o.x, tree[2] - o.z)
      } else {
        drop(o)
        return
      }
    } else if (at === "a") {
      o.y = (ground.low(x, z) ?? 0) + any(7, 17)
      o.state = "fly"
      o.left = any(20, 50)
      open_(o)
    } else if (at === "o") o.y = sea
    else o.y = ground.low(x, z) ?? 0
    if (at === "n") o.y += any(1.6, 3)
    here.push(o)
    return o
  }
  const open_ = (o: One) => {
    if (o.wings || gaitOf(o.b.look) !== "bird") return
    o.wings = engine.figure(
      bodyOf(o.b.look, true).map((l) => ({
        at: l.at,
        bits: o.gold ? gild(l.bits) : l.bits,
      })),
    )
  }
  const flutters = (o: One) => gaitOf(o.b.look) === "flutter",
    // How far off it starts to mind, for somebody walking.
    nerve = (o: One) =>
      /bugs|crawl/.test(o.b.set)
        ? 1.5
        : o.b.set === "wings"
          ? 2.6
          : o.b.set === "cold"
            ? 3.4
            : /goose|dove|gull/.test(o.b.look)
              ? 3.4
              : 4.2 + o.b.rare * 0.7
  const wander = (o: One) => {
    if (o.pen) {
      const { x, z, w, d } = o.pen
      o.tx = MX + x + any(-0.42, 0.42) * w
      o.tz = MZ + z + any(-0.4, 0.42) * d
      o.state = "go"
      o.left = 9
      return
    }
    for (let i = 0; i < 6; i++) {
      const a = random() * 6.28,
        r = any(1.2, flutters(o) ? 6 : o.at === "o" ? 9 : 4.5),
        x = o.x + sin(a) * r,
        z = o.z + cos(a) * r
      if (o.at === "o") {
        if (!wet(x, z)) continue
      } else {
        const y = ground.low(x, z)
        if (y === null || abs(y - o.y) > (flutters(o) ? 6 : 1.4)) continue
        // Lawn animals keep to the lawn.
        if (!world && /[lgw]/.test(o.at) && engine.grass(x, z) === null)
          continue
      }
      o.tx = x
      o.tz = z
      o.state = "go"
      o.left = 6
      return
    }
    o.left = any(1, 3)
  }
  const scare = (o: One, me: Walker) => {
    const kind = gaitOf(o.b.look),
      a = atan2(o.x - me.x, o.z - me.z) + any(-0.6, 0.6)
    o.fear = 1
    if (kind === "bird" && !/fowl/.test(o.b.look)) {
      open_(o)
      o.state = "fly"
      o.left = any(3.4, 5)
      o.ty = 1
      o.tx = o.x + sin(a) * 60
      o.tz = o.z + cos(a) * 60
      o.yaw = a
      host.sound("swish")
      for (let i = 0; i < 6; i++)
        puffs.push([
          o.x,
          o.y + 0.4,
          o.z,
          any(-1, 1),
          any(0.4, 1.6),
          any(-1, 1),
          any(0.5, 1),
          0xfff6ec,
        ])
      return
    }
    o.state = "flee"
    o.left = kind === "low" ? 2.2 : 3.6
    o.tx = o.x + sin(a) * 26
    o.tz = o.z + cos(a) * 26
  }
  let puffs: [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ][] = []
  const speed = (o: One) => {
    const { plan } = looks(o.b.look)
    return /turtle|snail/.test(plan)
      ? 0.35
      : /worm/.test(plan)
        ? 0.3
        : /snake|newt|bug|beetle|spider|ant/.test(plan)
          ? 0.9
          : /frog|hopper/.test(plan)
            ? 1.7
            : /wolf|deer|moose|fox|hare|squirrel/.test(plan)
              ? 2.6
              : 1.3
  }
  // How near is near enough. The nervous ones allow a step or two more, and so do
  // the ones in the air, on the water or behind a rail.
  const lensOf = (o: One) =>
    (o.pen || o.at === "o" || o.at === "a"
      ? 11
      : min(10.5, max(6.5, nerve(o) + 1.5))) + min(2, o.size * 0.5)
  // Whether they could see it from there, or there is a building between.
  const clear = (me: Walker, o: One) => {
    if (world) return true
    const y0 = me.y + 1.9,
      y1 = o.y + 0.5 * o.size
    for (let k = 1; k < 8; k++) {
      const t = k / 8,
        x = me.x + (o.x - me.x) * t,
        z = me.z + (o.z - me.z) * t
      if (engine.height(x, z) + tallAt(x, z) > y0 + (y1 - y0) * t + 0.6)
        return false
    }
    return true
  }
  const picture = (o: One, d: number) => {
    const [u, v] = engine.spot(o.x, o.y + 0.4 * o.size, o.z, true),
      close = 1 - min(1, max(0, d - 3) / 8),
      middle = 1 - min(1, hypot(u - 0.5, (v - 0.5) * 0.7) * 2.4),
      busy = o.state === "go" || o.state === "fly" || o.state === "flee",
      score =
        close * 1.25 + middle * 0.95 + (busy ? 0.35 : 0) + (1 - o.fear) * 0.35,
      stars = score > 1.95 ? 3 : score > 1.25 ? 2 : 1
    o.shot = 6
    host.flash()
    const n = snap(o.b, stars, o.gold)
    host.sound(
      n.fresh && (o.b.rare > 3 || n.done) ? "all" : n.fresh ? "found" : "click",
    )
    for (let i = 0; i < (n.fresh ? 22 : 8); i++)
      puffs.push([
        o.x,
        o.y + 0.6,
        o.z,
        any(-1.6, 1.6),
        any(1, 3.4),
        any(-1.6, 1.6),
        any(0.7, 1.2),
        [0xffd04a, 0xffffff, 0x7addd6][i % 3],
      ])
  }
  const move = (o: One, me: Walker, dt: number, time: number) => {
    const kind = gaitOf(o.b.look),
      { plan } = looks(o.b.look),
      d = hypot(o.x - me.x, o.z - me.z)
    o.age += dt
    o.shot = max(0, o.shot - dt)
    o.left -= dt
    // Standing still is most of it.
    const reach =
      nerve(o) *
      (me.pace < 0.4 ? 0.34 : me.pace < 4.5 ? 1 : 1.9) *
      (lure ? 0.7 : 1)
    if (o.pen) {
      // They look up now and then at whoever is at the rail.
      if (d < 15 && o.state === "idle" && random() < dt * 0.28) {
        o.state = "watch"
        o.left = any(2, 4)
      }
    } else if (o.state !== "fly" && o.state !== "flee") {
      if (o.b.id === "hidebehind") {
        // Behind you. Turn round fast enough and there it is.
        const [u, , far] = engine.spot(o.x, o.y + 1.4, o.z, true)
        if (far > 0 && u > 0.05 && u < 0.95) {
          o.fear += dt * 0.6
          if (o.fear > 1) o.left = o.age = 999
        } else o.fear = 0
      } else if (d < reach + 3 && me.pace > 0.4 && o.at !== "o") {
        o.fear = min(
          1,
          o.fear + dt * (d < reach ? 3.2 : 0.7) * (me.pace > 4.5 ? 2 : 1),
        )
        if (o.fear >= 1) scare(o, me)
        else if (o.state !== "watch" && d < reach + 1.5) {
          o.state = "watch"
          o.left = 1.6
        }
      } else o.fear = max(0, o.fear - dt * 0.35)
      if (o.at === "o" && d < reach * 0.8) scare(o, me)
    }
    if (o.state === "idle" && o.left < 0) {
      if (o.at === "t") {
        // Up a bit, round a bit.
        o.ty = o.y + any(-0.5, 0.8)
        o.left = any(1.5, 4)
      } else if (o.at === "h" || random() < 0.35) {
        o.left = any(1.4, 4)
        if (o.at === "h") o.yaw += any(-1.4, 1.4)
      } else wander(o)
    }
    if (o.state === "watch") {
      if (o.at !== "t")
        o.yaw = turned(o.yaw, atan2(me.x - o.x, me.z - o.z), ease(5, dt))
      o.pace = 0
      if (o.left < 0) {
        o.state = "idle"
        o.left = any(0.5, 1.6)
      }
    }
    let up = 0,
      roll = 0
    if (o.state === "fly") {
      if (o.at === "a" && !o.ty) {
        // Round and round, on whatever warm air there is.
        const r = 9 + (o.seed % 6)
        o.beat += dt * (0.32 + (o.seed % 3) * 0.05)
        const u = o.tx + cos(o.beat) * r,
          w = o.tz + sin(o.beat) * r
        o.yaw = atan2(u - o.x, w - o.z)
        o.x = u
        o.z = w
        o.y += sin(time * 0.6 + o.seed) * dt * 0.6
        roll = 0.3
      } else {
        const l = hypot(o.tx - o.x, o.tz - o.z) || 1,
          v = o.b.id === "goofus-bird" ? 6 : 8.5
        o.x += ((o.tx - o.x) / l) * v * dt
        o.z += ((o.tz - o.z) / l) * v * dt
        o.y += (3.6 - min(2.4, o.age * 0.02)) * dt
        o.yaw = turned(o.yaw, atan2(o.tx - o.x, o.tz - o.z), ease(5, dt))
      }
      if (o.left < 0) o.age = 999
    } else if (o.state === "go" || o.state === "flee") {
      const run = o.state === "flee",
        l = hypot(o.tx - o.x, o.tz - o.z),
        want = speed(o) * (run ? 3.6 : 1)
      o.pace += (want - o.pace) * ease(7, dt)
      if (l < 0.3 || o.left < 0) {
        if (run && o.left < 0 && d > 16) o.age = 999
        o.state = "idle"
        o.left = any(1, 4)
        o.fear *= 0.5
      } else {
        const go = o.pace * dt,
          nx = o.x + ((o.tx - o.x) / l) * go,
          nz = o.z + ((o.tz - o.z) / l) * go
        o.yaw = turned(
          o.yaw,
          atan2(o.tx - o.x, o.tz - o.z),
          ease(run ? 12 : 6, dt),
        )
        if (o.pen) {
          o.x = nx
          o.z = nz
        } else if (o.at === "o") {
          if (wet(nx, nz)) {
            o.x = nx
            o.z = nz
          } else o.left = 0
        } else {
          const y = ground.floor(nx, nz, o.y + 0.7)
          if (y === null && kind !== "flutter") o.left = min(o.left, 0)
          else {
            o.x = nx
            o.z = nz
          }
        }
        o.beat +=
          (go * (/turtle|snail/.test(plan) ? 5 : 3.4)) / max(0.4, o.size)
      }
    } else o.pace += (0 - o.pace) * ease(8, dt)
    // --------------------------------------------------------------- its height
    const floor_ = o.pen
      ? o.base
      : o.at === "o"
        ? sea
        : (ground.low(o.x, o.z) ?? o.y)
    if (o.at === "t" && o.state === "idle") {
      if (o.ty) o.y += (o.ty - o.y) * ease(1.6, dt)
      o.y = max(floor_ + 0.7, min(floor_ + 5, o.y))
    } else if (kind === "flutter" && o.state !== "fly") {
      const high =
          o.at === "n"
            ? 2.4
            : /leaf|moth|bat/.test(plan)
              ? plan === "bat"
                ? 4.4
                : 1.3
              : 0.9,
        rest = o.state === "idle" && /leaf|dart/.test(plan) && o.left > 0.6,
        to =
          floor_ +
          (rest
            ? 0.42
            : high +
              sin(time * 1.7 + o.seed) * 0.4 +
              sin(time * 4.1 + o.seed) * 0.16)
      o.y += (to - o.y) * ease(rest ? 3 : 2.4, dt)
    } else if (o.state !== "fly" && o.at !== "h" && o.at !== "t")
      o.y += (floor_ - o.y) * ease(14, dt)
    // ----------------------------------------------------------------- its pose
    const s = sin(o.beat * 2),
      w = min(1, o.pace / 1.2)
    let swing = [0, 0, 0, 0, 0, 0],
      side = [0, 0, 0, 0, 0, 0],
      pitch = 0
    const wide = o.state === "fly" && !!o.wings
    if (kind === "bird") {
      if (wide) {
        const flap =
          o.at === "a" && !o.ty
            ? sin(time * 2 + o.seed) * 0.1 + 0.08
            : sin(time * (13 - min(7, o.size * 7)) + o.seed) * 0.75
        side = [0, 0, -flap, flap, 0, 0]
        pitch = o.ty ? -0.3 : 0
      } else if (o.at === "t") {
        // Straight up the bark, and tapping.
        pitch = -1.25
        const tap = /wood/.test(plan) && sin(time * 0.9 + o.seed) > 0.45
        swing[1] = tap ? abs(sin(time * 26)) * 0.4 : 0
      } else {
        const hop = /song|finch|wood/.test(plan)
        if (hop && o.pace > 0.2) up = abs(sin(o.beat * 1.6)) * 0.16
        swing = [
          0,
          o.state === "idle" && o.at !== "o"
            ? sin(time * 0.8 + o.seed) > 0.2
              ? 0.5 + max(0, sin(time * 5 + o.seed)) * 0.5
              : 0
            : sin(o.beat * 4) * 0.12,
          0,
          0,
          hop ? 0 : s * 0.6 * w,
          hop ? 0 : -s * 0.6 * w,
        ]
        side[1] = o.state === "idle" ? sin(time * 0.7 + o.seed) * 0.5 : 0
        if (o.at === "o") up = -0.12 * o.size + sin(time * 1.6 + o.seed) * 0.04
      }
    } else if (kind === "beast") {
      if (/hare|squirrel|chip|weasel|mouse/.test(plan)) {
        up = o.pace > 0.3 ? abs(sin(o.beat * 1.5)) * 0.2 : 0
        const q = sin(o.beat * 3) * 0.8 * w
        swing = [0, 0, q, q, -q, -q]
        if (o.state === "idle" && sin(time * 0.6 + o.seed) > 0.1) pitch = -0.7
      } else
        swing = [0, 0, s * 0.7 * w, -s * 0.7 * w, -s * 0.7 * w, s * 0.7 * w]
      if (o.state === "idle" && pitch === 0)
        swing[1] = /deer|moose|tusk|hare|bear|badger/.test(plan)
          ? 0.4 + sin(time * 0.7 + o.seed) * 0.4
          : sin(time + o.seed) * 0.12
      if (o.state === "watch") swing[1] = -0.12
      if (o.at === "o") up = -0.22 * o.size
      side[1] = o.state === "idle" ? sin(time * 0.5 + o.seed) * 0.4 : 0
    } else if (kind === "flutter") {
      const rest =
          o.state === "idle" && /leaf|dart/.test(plan) && o.y - floor_ < 0.7,
        rate = /leaf/.test(plan)
          ? 15
          : /moth/.test(plan)
            ? 13
            : plan === "bat"
              ? 17
              : 46,
        f = rest
          ? plan === "dart"
            ? 0
            : 0.7 + sin(time * 1.4 + o.seed) * 0.5
          : sin(time * rate + o.seed) * (plan === "dart" ? 0.3 : 0.95) + 0.2
      side = [0, 0, -f, f, 0, 0]
      if (!rest) {
        roll = sin(time * 3 + o.seed) * 0.2
        if (o.state === "idle") {
          o.x += sin(time * 1.3 + o.seed) * dt * 0.7
          o.z += cos(time * 1.1 + o.seed) * dt * 0.7
        }
      }
    } else {
      if (/frog|hopper/.test(plan) && o.pace > 0.3)
        up = abs(sin(o.beat * 1.1)) * 0.5
      if (plan === "snake") roll = sin(o.beat * 3) * 0.06
      if (plan === "hoop") pitch = o.beat * 1.6
      if (plan === "serpent") up = -0.1 + sin(time * 0.9) * 0.12
    }
    const yaw =
        o.b.id === "goofus-bird" || o.b.id === "teakettler"
          ? o.yaw + PI
          : o.yaw,
      fig = wide ? o.wings! : o.body,
      grown = o.size * min(1, o.age * 2.5 + 0.05)
    o.body.show(!wide)
    o.wings?.show(wide)
    fig.pose({
      x: o.x,
      y: o.y + up,
      z: o.z,
      yaw,
      pitch,
      roll,
      size: grown,
      swing,
      side,
      floor: floor_,
    })
    return d
  }
  // Everybody who lives here for good.
  world?.pens?.forEach((p) =>
    p.who.forEach((id) => {
      const b = wild.find((v) => v.id === id),
        o =
          b &&
          put(
            b,
            p.wet ? "o" : "l",
            MX + p.x + any(-0.4, 0.4) * p.w,
            MZ + p.z + any(-0.3, 0.4) * p.d,
          )
      if (!o) return
      o.pen = p
      o.base = o.y = MY + (p.wet ? 0.32 : 0.05)
      o.gold = false
    }),
  )
  const strays = () => here.filter((o) => !o.pen).length
  return {
    here: () =>
      here.map((o) => ({
        id: o.b.id,
        x: o.x,
        y: o.y,
        z: o.z,
        at: o.at,
        state: o.state,
      })),
    // Everybody who is about, for a game to point at.
    all: () => here,
    // How many to have about at once, for a game that wants a crowd.
    crowd(n: number) {
      room_ = n
    },
    // For tests, and for games that want somebody in particular.
    bring(id: string, x: number, z: number) {
      const b = wild.find((v) => v.id === id)
      if (!b) return
      if (here.length >= most) drop(here.shift()!)
      const list = places(x, z, engine.mood().dark > 0.5),
        at =
          list.find((p) => b.at.includes(p)) ?? (list.includes("o") ? "o" : "l")
      return put(b, at, x, z)
    },
    lure(kind: string, x: number, z: number) {
      lure = { kind, x, z, left: 60 }
      wait = 0
    },
    lured: () => lure,
    step(
      me: Walker,
      facing: number,
      dt: number,
      time: number,
      // Nothing to press while something else is going on.
      quiet: boolean,
      // And nobody new, in the middle of a game.
      still: boolean,
    ) {
      const { dark, snow } = engine.mood(),
        night = dark > 0.45
      if (lure && (lure.left -= dt) < 0) lure = null
      hush = max(0, hush - dt)
      wait -= dt
      if (!still && wait < 0 && strays() < room_ + (lure ? 3 : 0)) {
        wait = strays() < 4 ? 0.25 : lure ? 0.7 : 1.6
        arrive(me, facing, night, snow > 0.5)
      }
      let near: One | null = null,
        best = 1e9,
        i = 0
      here = here.filter((o) => {
        const d = move(o, me, dt, time)
        if (
          !o.pen &&
          (o.age > 900 || d > (world ? 90 : 58) || (o.age > 80 && d > 30))
        ) {
          drop(o)
          return false
        }
        const page = pages()[o.b.id]
        // A few specks over anybody new, to be noticed by.
        if (i < 60 && (!page || o.gold) && d < 40) {
          const c = o.gold
            ? 0xffd04a
            : [0, 0xffffff, 0x7ee0a0, 0x7ab8ff, 0xd59aff, 0xffcf4a][o.b.rare]
          for (let k = 0; k < 3; k++) {
            const t = (time * 0.5 + k / 3 + o.seed) % 1
            dust.set(
              i++,
              o.x + sin(time * 2 + k * 2.1 + o.seed) * 0.22,
              o.y + 1.15 * max(0.6, o.size) + t * 0.6,
              o.z + cos(time * 2 + k * 2.1 + o.seed) * 0.22,
              0.085 * (1 - t),
              c,
              1,
            )
          }
        }
        if (!quiet && o.shot <= 0 && d < best && d < lensOf(o)) {
          // Close, in the middle of the picture, and nothing in the way. A bit
          // looser once it's framed, so the button doesn't come and go.
          const [u, v, far] = engine.spot(o.x, o.y + 0.4 * o.size, o.z, true),
            slack = o === framed ? 1.4 : 1,
            wide =
              typeof innerWidth === "undefined" ? 1.6 : innerWidth / innerHeight
          if (
            far > 0 &&
            hypot((u - 0.5) * min(1.6, max(0.8, wide)), v - 0.5) <
              0.27 * slack &&
            clear(me, o)
          ) {
            near = o
            best = d
          }
        }
        return true
      })
      puffs = puffs.filter((p) => (p[6] -= dt) > 0).slice(-50)
      for (const p of puffs) {
        p[4] -= 5 * dt
        p[0] += p[3] * dt
        p[1] += p[4] * dt
        p[2] += p[5] * dt
        dust.set(i++, p[0], p[1], p[2], 0.1 * min(1, p[6] * 2), p[7], 0.8)
      }
      dust.draw(i)
      framed = near
      if (near) {
        const o = near as One,
          page = pages()[o.b.id]
        host.offer(min(best, 4), 17, {
          key: "wild",
          label: page
            ? `Photograph the ${called(o.b)}${page.best < 3 ? "" : " again"}`
            : "Take its picture",
          act: () => picture(o, hypot(o.x - me.x, o.z - me.z)),
        })
      }
    },
    drop() {
      here.forEach(drop)
      here = []
      dust.drop()
    },
  }
}
export type Wildlife = ReturnType<typeof wildlife>
