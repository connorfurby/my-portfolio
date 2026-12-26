import type { Engine, Free, Prop } from "./engine"
import { openSpot } from "./feet"
import { motor, pad, type Dial, type Motor, type Ticket } from "./motor"
import { earn, pay } from "./purse"
import { garage, type Ride } from "./rides"
import { keepLook, looks, savedLook, type Look } from "./rig"
import { ashore, bed, floats, launch } from "./slipway"
import type { SoundName } from "./sound"
import { current, setTheme } from "./themes"
import { builds, cost, TUNED, unlocked } from "./tuning"
import type { Ground } from "./walk"
import { EVENT } from "./wardrobe"

// Whatever somebody has brought out of the garage while they are out walking.
// Free roam keeps going around it: this only takes over the feet and the camera
// for as long as they are on it, and gives both back where they got off.
const { sin, cos, hypot, abs, max, min, round, atan2 } = Math
type P2 = [number, number]
// Known places to put in, for pointing people at the water. Each one is moved to
// the nearest deep water when it is used.
export const ramps: { name: string; at: P2 }[] = [
  { name: "the Terrace", at: [-1323, -300] },
  { name: "Porter Boathouse", at: [-2303, -440] },
  { name: "the Lakeshore Path", at: [-1712, -322] },
  { name: "the end of Lake Street", at: [-1056, -259] },
  { name: "the end of Frances Street", at: [-960, -279] },
  { name: "Willow Drive", at: [-2700, -463] },
]
export const nearestRamp = (x: number, z: number) =>
  ramps.reduce((a, b) =>
    hypot(a.at[0] - x, a.at[1] - z) <= hypot(b.at[0] - x, b.at[1] - z) ? a : b,
  )
const read = <T>(key: string, none: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? none
  } catch {
    return none
  }
}
const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v))
  } catch {}
}
const LAST = "madison-ride-last",
  FAVS = "madison-ride-favs"
export const lastRide = (): Ride => {
  const v = read<string>(LAST, "bike") as Ride
  return v in garage && unlocked(v) ? v : "bike"
}
export const favorites = () =>
  read<string[]>(FAVS, ["bike", "moped", "jetski"]).filter(
    (v): v is Ride => v in garage,
  )
export const keepFavorites = (v: Ride[]) => write(FAVS, v)
// Which shelf of the garage something is on.
export type Shelf = "bikes" | "cars" | "water" | "air" | "games" | "planes"
export const shelfOf = (r: Ride): Shelf => {
  const { kind, wet, only } = garage[r]
  if (only) return "games"
  return wet
    ? "water"
    : kind === "plane" || kind === "lift"
      ? "air"
      : kind === "bike" || r === "sidecar" || r === "quad" || r === "sled"
        ? "bikes"
        : "cars"
}
export type Rider = {
  x: number
  y: number
  z: number
  dx: number
  dz: number
  pace: number
}
export type Yard = {
  me: Rider
  held: Set<string>
  stick: { x: number; y: number }
  sound(s: SoundName): void
  toast(text: string): void
  shout(text: string): void
  say(text: string): void
  stars(n: number): void
  ticket(t: Ticket & { paid: number }): void
  // What is being ridden now, or nothing.
  on(ride: Ride | null, look: Look): void
  gauge(d: Dial): void
  // Shows the way to somewhere.
  point(name: string, at: P2): void
  shop(ride: Ride): void
}
export function stable(engine: Engine, map: Ground, yard: Yard) {
  const { me } = yard,
    p = pad(),
    parked: (Prop & { x: number; y: number; z: number; ride: Ride })[] = []
  let on: Motor | null = null,
    dragged = 0,
    look = savedLook(),
    thawed: (() => void) | null = null,
    alive = true,
    // How long they have been swimming, so that stepping in isn't stepping out.
    ashoreIn = 0,
    // Seconds of a test drive to go.
    left = Infinity
  const height = bed(engine)
  const redo = () => on?.refit()
  addEventListener(TUNED, redo)
  addEventListener(EVENT, redo)
  const melt = (ride: Ride) => {
    // Nothing floats on a frozen lake but the ice boat, so it thaws for a while.
    if (!garage[ride].wet || ride === "boat" || thawed) return
    if (current.theme.ice < 0.35) return
    const was = { id: current.theme.id, live: current.live }
    setTheme("summer", false, false)
    thawed = () => setTheme(was.id, was.live, false)
  }
  const refreeze = (next?: Ride) => {
    if (next && garage[next].wet && next !== "boat") return
    thawed?.()
    thawed = null
  }
  const leaveIt = (keep: boolean) => {
    if (!on) return
    if (keep) {
      parked.push(on.park())
      if (parked.length > 3) parked.shift()!.drop()
    }
    on.drop()
    on = null
    yard.held.clear()
    yard.say("")
    yard.shout("")
  }
  const sit = (x: number, z: number, y: number, yaw: number) => {
    me.x = x
    me.y = y
    me.z = z
    me.dx = sin(yaw)
    me.dz = cos(yaw)
    me.pace = 0
  }
  // Brings something out right here. `anywhere` carries them to the water when
  // there isn't any about, and `trial` is a minute on one that isn't theirs.
  function mount(ride: Ride, anywhere = false, trial = false): boolean {
    if (!(ride in garage)) return false
    trial &&= !unlocked(ride)
    if (!trial && !unlocked(ride)) {
      yard.shop(ride)
      return false
    }
    const g = garage[ride],
      yaw = on ? on.me.yaw : atan2(me.dx, me.dz)
    let x = me.x,
      z = me.z,
      a = yaw
    // Swimming starts right where they went in.
    if (ride === "swim" && floats(height, map, x, z)) a = yaw
    else if (g.wet) {
      const here = on?.spec.wet
      let to = here
        ? launch(height, map, x, z, g.long, g.wide, 60)
        : launch(height, map, x, z, g.long, g.wide, 26, yaw)
      if (!to && anywhere) {
        const [u, w] = nearestRamp(x, z).at
        to = launch(height, map, u, w, g.long, g.wide, 90)
      }
      if (!to) {
        const r = nearestRamp(x, z)
        yard.toast(
          `The ${g.name.toLowerCase()} needs water. Closest is ${r.name}, ${round(hypot(r.at[0] - x, r.at[1] - z) / 10) * 10} m away.`,
        )
        yard.point(r.name, r.at)
        return false
      }
      x = to.x
      z = to.z
      a = here ? yaw : to.yaw
    } else if (
      g.kind !== "plane" &&
      g.kind !== "lift" &&
      height(x, z) < -0.25
    ) {
      // Out on the lake, and it has wheels.
      if (map.low(x, z) === null) {
        const to = ashore(height, map, x, z, anywhere ? 900 : 30)
        if (!to) {
          yard.toast("Get to shore first. That one doesn’t float.")
          return false
        }
        x = to.x
        z = to.z
        a = to.yaw
      }
    }
    leaveIt(false)
    refreeze(ride)
    melt(ride)
    const i = parked.findIndex((v) => v.ride === ride)
    if (i >= 0) parked.splice(i, 1)[0].drop()
    on = motor(
      engine,
      map,
      ride,
      {
        sound: yard.sound,
        shout: yard.shout,
        say: yard.say,
        stars: yard.stars,
        ticket: (t) => yard.ticket({ ...t, paid: pay(t.fine) }),
        tricks(points, what) {
          if (points < 300) return
          earn("stunts", min(60, points / 90), `${what}, ${points} points`)
        },
      },
      { law: !g.wet && g.kind !== "plane" && g.kind !== "lift", look },
    )
    on.put(x, z, a)
    left = trial ? 60 : Infinity
    if (!trial && ride !== "swim") write(LAST, ride)
    ashoreIn = 0
    sit(on.me.x, on.me.z, on.me.y, on.me.yaw)
    yard.on(ride, look)
    yard.sound(g.wet ? "splash" : "grab")
    return true
  }
  // Off it, onto the nearest place with room for two feet.
  function off(keep = true): boolean {
    if (!on) return false
    const { x, z, yaw, y } = on.me,
      s = on.spec
    let at: [number, number, number] | null = null,
      told = ""
    if (s.wet || height(x, z) < -0.25) {
      const near = ashore(height, map, x, z, 22),
        to = near ?? ashore(height, map, x, z, 1500)
      if (to) at = openSpot(map, to.x, to.z)
      if (!near) {
        keep = false
        told = "Back on shore."
      }
    } else {
      if (on.dial.high > 3) {
        keep = false
        told = "Back on the ground."
      }
      const out = s.wide + 0.9
      for (const q of [-1, 1]) {
        const u = x + cos(yaw) * out * q,
          w = z - sin(yaw) * out * q,
          h = map.floor(u, w, y + 0.4)
        if (h !== null && on.dial.high <= 3 && !at) {
          const spot = openSpot(map, u, w, h)
          if (spot && hypot(spot[0] - x, spot[2] - z) < 6) at = spot
        }
      }
    }
    at ??= openSpot(map, x, z, undefined, 90)
    leaveIt(keep && on.ride !== "swim")
    refreeze()
    if (at) sit(at[0], at[2], at[1], yaw)
    if (told) yard.toast(told)
    yard.on(null, look)
    yard.sound("grab")
    return true
  }
  return {
    get on() {
      return on
    },
    mount,
    off,
    // Gone at once, for walking through a door or being carried off somewhere.
    stow() {
      if (!on) return
      leaveIt(false)
      refreeze()
      yard.on(null, look)
    },
    drag(px: number) {
      if (on) dragged += px
    },
    honk() {
      if (on)
        yard.sound(
          (builds()[on.ride]?.horn ??
            garage[on.ride].horn ??
            "horn") as SoundName,
        )
    },
    view() {
      look = looks[(looks.indexOf(look) + 1) % looks.length]
      keepLook(look)
      on?.turnView(look)
      if (on) yard.on(on.ride, look)
      yard.sound("tap")
    },
    rescue() {
      on?.rescue()
      yard.sound("swish")
    },
    frame(dt: number, now: number, still: boolean): Free | null {
      if (!on) return null
      const { held, stick } = yard,
        k = (...n: string[]) => (n.some((v) => held.has(v)) ? 1 : 0),
        bike = on.spec.kind === "bike",
        up = k("w", "arrowup") - k("s", "arrowdown"),
        own =
          on.spec.kind === "plane" ||
          on.spec.kind === "lift" ||
          on.spec.kind === "jets"
      p.x = still
        ? 0
        : max(-1, min(1, stick.x + k("d", "arrowright") - k("a", "arrowleft")))
      p.gas = still || own ? 0 : max(-1, min(1, up + k("go")))
      p.y = still ? 0 : max(-1, min(1, stick.y + (bike ? 0 : up)))
      p.boost = !still && !!k("shift")
      p.odd = !still && !!k(" ")
      p.low = !still && !!k("c")
      p.drag = dragged
      dragged = 0
      const free = on.frame(still ? 0 : dt, now, p),
        m = on.me
      me.x = m.x
      me.y = m.y
      me.z = m.z
      me.dx = sin(m.yaw)
      me.dz = cos(m.yaw)
      me.pace = abs(m.v)
      yard.gauge(on.dial)
      // Swimming up to the bank is getting out.
      if (on.ride === "swim" && !still) {
        ashoreIn += dt
        if (
          ashoreIn > 0.7 &&
          p.gas > 0.2 &&
          ashore(
            height,
            map,
            m.x + sin(m.yaw) * 1.3,
            m.z + cos(m.yaw) * 1.3,
            // Up against rocks, they reach further for something to hold.
            abs(m.v) < 0.8 ? 5 : 1.8,
          )
        )
          off(false)
      }
      if (!still && (left -= dt) <= 0) {
        const r = on.ride
        left = Infinity
        off(false)
        yard.toast(
          `That was your minute. The ${garage[r].name.toLowerCase()} is ${cost(r)} curds in the Garage.`,
        )
      }
      return free
    },
    // What is standing about waiting to be got back on.
    waiting() {
      for (let i = parked.length - 1; i >= 0; i--)
        if (hypot(parked[i].x - me.x, parked[i].z - me.z) > 220)
          parked.splice(i, 1)[0].drop()
      return parked
    },
    drop() {
      if (!alive) return
      alive = false
      leaveIt(false)
      refreeze()
      parked.forEach((v) => v.drop())
      parked.length = 0
      removeEventListener(TUNED, redo)
      removeEventListener(EVENT, redo)
    },
  }
}
export type Stable = ReturnType<typeof stable>
