"use client"
import { suited } from "./kitroom"
import { turfOf } from "./turfs"
import { lakeLog } from "./tackle"
import { sites } from "./wrecks"
import {
  endless,
  gameOf,
  goalsAt,
  grade,
  off as offLevel,
  playing as playing_,
  step as startLevel,
  type Graded,
} from "./ladder"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Bit, Engine, Figure, Pose, Prop, Swarm } from "./engine"
import { games, poiOf, pois, stations, way, type Poi } from "./atlas"
import { discs, TEE } from "./discs"
import { flyers } from "./flyers"
import { curd, dropped, PAY, pocket } from "./loose"
import { earn, finished as paid } from "./purse"
import {
  keepBest,
  outBest,
  outings,
  type Outing,
  type OutingId,
} from "./outings"
import { isSport, pastimes, specOf, type Handy, type Playing } from "./pastimes"
import {
  askew,
  hands as idle,
  signpost,
  type From,
  type Hands,
  type Result,
  type Sport,
} from "./play"
import SportHud, { type Ended, type Shown } from "./SportHud"
import { byId, current, setTheme } from "./themes"
import CityMap, { type Told } from "./CityMap"
import { PackKey } from "./kitbag"
import { company, type Company } from "./company"
import Finding from "./Finding"
import dynamic from "next/dynamic"
import Moves from "./Moves"
import type { Dial } from "./motor"
import RideHud, { lessons } from "./RideHud"
import { garage, type Ride } from "./rides"
import type { Look } from "./rig"
import { bed, floats, inLake, launch as slip } from "./slipway"
import { lastRide, stable, type Stable } from "./stable"
import { TicketCard, Wanted, type Fined } from "./Ticket"
import Valet from "./Valet"
import { chatOf } from "./neighbors"
import { bodyOf, bucky, ease, gait, stance, turned } from "./figures"
import {
  chair,
  doorMark,
  keep,
  playMark,
  rack,
  recall,
  strays,
  tones,
} from "./finds"
import { buys, doorOf, doors, tradeOf } from "./interiors"
import { count } from "./count"
import { flight, type Track } from "./flight"
import { catchHim, caught, today } from "./hunt"
import { Check, MapPin, X } from "./icons"
import { stateLine } from "./mall"
import { base as lobby, room as inHall } from "./morgridge"
import { places } from "./spawns"
import { views } from "./places"
import { boards } from "./spots"
import { sectionOf, stops } from "./stops"
import { town } from "./town"
import { skill } from "./training"
import { trailing } from "./trails"
import { drawMini } from "./minimap"
import { mark } from "./models"
import { traces, type Traces } from "./traces"
import { surveyed } from "./picnic"
import { dress, rate, twisted, twistOff, undress } from "./twists"
import { groundOf, PLACE, placeOf, type Room } from "./rooms"
import {
  day,
  errands,
  people,
  type Errand,
  type Goal,
  type Line,
} from "./story"
import { resume } from "./stories"
import { openPanel } from "./travel"
import { COUNTER } from "./larder"
import type { Counter } from "./Order"
import {
  dressed,
  EVENT,
  fold,
  mine,
  shapeOf,
  unfold,
  wardrobe,
} from "./wardrobe"
import { overhang } from "./tops"
import { WALL, walled, yard } from "./yard"
import { crashes, type Crashes } from "./crash"
import { hilly, footing, openSpot, unstick, walk } from "./feet"
import { smoothed } from "./underfoot"
import { overlap } from "./wheels"
import { loadGround, type Ground } from "./walk"

const Spotted = dynamic(() => import("./Spotted"), { ssr: false })
const Order = dynamic(() => import("./Order"), { ssr: false })
const PickedCard = dynamic(() => import("./Picked"), { ssr: false })
// Off the rides and on foot. The camera follows a pixel person who can go
// anywhere there is a floor, indoors included.
const known = [
  ...views.work.concat(views.skills).map((v) => ({ name: v.name, at: v.at })),
  { name: "The Capitol", at: [0, 0] },
  // Streets, for the stretches between anything with a name.
  ...[-180, -270, -480, -620, -800, -1010].map((x) => ({
    name: "State Street",
    at: [x, -14],
  })),
  ...[-1120, -1290, -1470, -1640, -1760].map((x) => ({
    name: "University Avenue",
    at: [x, 150],
  })),
  ...[-960, -1010, -620].map((x) => ({
    name: "Langdon Street",
    at: [x, -135],
  })),
  { name: "East Campus Mall", at: [-1208, 40] },
  { name: "Randall Avenue", at: [-1990, 380] },
  { name: "Morgridge Hall", at: inHall(20, 40) },
  { name: "Observatory Drive", at: [-1800, -160] },
  { name: "Observatory Drive", at: [-2150, -200] },
  { name: "Observatory Drive", at: [-2270, -230] },
  { name: "Swenson House", at: [-2541, -358] },
  { name: "Willow Drive", at: [-2800, -400] },
  { name: "Porter Boathouse", at: [-2304, -425] },
  { name: "Adams Hall", at: [-2262, -335] },
  { name: "Tripp Hall", at: [-2195, -345] },
  ...[-2200, -2080, -1960, -1840, -1720, -1600, -1480].map((x) => ({
    name: "Lakeshore Path",
    at: [x, x < -2150 ? -436 : -436 + (x + 2150) * 0.2],
  })),
].filter(
  (v) =>
    !stops.some((s) => s.name === v.name) &&
    !/^(Room 201|Up the stairs)$/.test(v.name),
)
const { sin, cos, hypot, min, max, atan2, PI, abs, exp } = Math
const within = (x: number, z: number, pts: [number, number][]) => {
  let is = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = pts[i],
      [c, d] = pts[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) is = !is
  }
  return is
}
const hall = lobby.map(([u, v]) => inHall(u, v))
// Whether this is indoors, where the camera has to stay close.
const roofed = (x: number, z: number) =>
  (x > -3033 && x < -2850 && z > -345 && z < -247) ||
  (x > -2566 && x < -2516 && z > -366 && z < -350.5) ||
  within(x, z, hall)
const EYES = 2.1,
  DONE = "madison-errands"
const finished = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(DONE) ?? "[]")
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
const launch = (what: string) =>
  dispatchEvent(new CustomEvent("explore", { detail: what }))
type Talk = {
  lines: Line[]
  i: number
  // What came back after a wrong answer.
  reply?: string
  then?: () => void
}
type Near = { key: string; label: string; act: () => void }
type V3_ = [number, number, number]
const starry = (g: Graded | null) =>
  !g
    ? ""
    : ` Level ${g.level}, ${g.stars || "no"} ${g.stars === 1 ? "star" : "stars"}.${g.opened ? ` Level ${g.opened} is open.` : ""}`
export default function Roam({
  on,
  start = "",
  leave,
}: {
  on: boolean
  start?: string
  leave: () => void
}) {
  const [state, set] = useState<"" | "loading" | "ready" | "failed">(""),
    [where, name] = useState(""),
    [near, face] = useState<Near | null>(null),
    [said, say] = useState<Talk | null>(null),
    [goal, aim] = useState(""),
    [note, toastUp] = useState(""),
    [done, tick] = useState<string[]>([]),
    [over, end] = useState(false),
    [list, open] = useState(false),
    [hint, tell] = useState(true),
    [found, mark_] = useState<Set<string>>(() => new Set()),
    [target, head] = useState<Poi | null>(null),
    // What they are on, how it is being looked at, and the row to pick from.
    [riding_, saddle] = useState<{ ride: Ride; look: Look } | null>(null),
    [picking, offerRides] = useState<null | { wet: boolean }>(null),
    [stars, want] = useState(0),
    [heard, hear] = useState(""),
    [ticket, write] = useState<Fined | null>(null),
    [word, cry] = useState(""),
    [inside_, indoors] = useState(false),
    [task, order] = useState(""),
    [playing, field] = useState<Playing | null>(null),
    [ended, card] = useState<Ended | null>(null),
    // Held still while the card before a game is up.
    cardOn = useRef(false),
    choice = useRef<(n: number, on?: boolean) => void>(() => {})
  const pad = useRef<HTMLDivElement>(null),
    knob = useRef<HTMLElement>(null),
    view = useRef<HTMLDivElement>(null),
    chart = useRef<HTMLCanvasElement>(null),
    asked = useRef(false),
    told = useRef<() => Told>(() => ({
      x: 0,
      z: 0,
      yaw: 0,
      way: null,
      goal: null,
      others: [],
    })),
    lead = useRef<(p: Poi | null) => void>(() => {}),
    jump = useRef<(p: Poi) => void>(() => {}),
    act = useRef<() => void>(() => {}),
    hop = useRef<() => void>(() => {}),
    talk = useRef<Talk | null>(null),
    answer = useRef<(i: number) => void>(() => {}),
    dismount = useRef(() => {}),
    // Everything the ride's buttons do, and what draws its dials.
    rideKeys = useRef<{
      choose(): void
      quick(): void
      pick(r: Ride): void
      view(): void
      honk(): void
      handy(what: Handy): void
      held: Set<string>
    } | null>(null),
    gauge = useRef<(d: Dial) => void>(() => {}),
    choosing = useRef(false),
    ordering = useRef(false),
    serve = useRef<(bits: Bit[]) => void>(() => {}),
    [counter, sitDown] = useState<Counter | null>(null),
    pressing = useRef(0),
    needle = useRef<HTMLElement>(null),
    far = useRef<HTMLSpanElement>(null),
    shown = useRef<Shown>({ frame: null, call: "", bad: false, calls: 0 }),
    thumbs = useRef<(which: "main" | "second" | "left", on: boolean) => void>(
      () => {},
    ),
    sit = useRef<() => void>(() => {}),
    again = useRef<() => void>(() => {}),
    // To the same game somewhere else.
    shift = useRef<(key: string) => void>(() => {}),
    [turf, ground_] = useState("")
  const cardUp = useRef(false)
  cardUp.current = !!ended
  const tellMap = useCallback(() => told.current(), [])
  asked.current = list
  choosing.current = !!picking
  ordering.current = !!counter
  const out = useRef(leave)
  out.current = leave
  useEffect(() => {
    if (!on) return
    const html = document.documentElement,
      back = { ...flight.spot }
    // The pack opens the map too.
    const spread = () => open(true)
    addEventListener("roammap", spread)
    // Asked for a ride from somewhere else on the page. Taken unless they are in
    // the middle of something.
    const fetched = (e: Event) => {
      if (room) enter(null)
      leaveSport()
      quit()
      shut = false
      open(false)
      fetch_(String((e as CustomEvent).detail))
      e.preventDefault()
    }
    addEventListener("roamride", fetched)
    let ground: Ground | null = null,
      city: Ground | null = null,
      room: Room | null = null,
      engine: Engine | null = null,
      furniture: { drop(): void }[] = [],
      crew: { body: Figure; f: NonNullable<Room["folk"]>[number] }[] = [],
      sheets: (() => void)[] = [],
      painted = 0,
      alive = true
    set("loading")
    tell(true)
    open(false)
    html.dataset.roam = "true"
    const seen = recall(),
      chairs = () => strays.filter((_, i) => seen.has("chair-" + i)).length
    mark_(new Set(seen))
    let outfit = mine(),
      wake: ReturnType<typeof trailing> | null = null,
      badger: Figure | null = null,
      hid = caught()
    const me = {
        id: "1000",
        x: 0,
        y: 0,
        z: 0,
        dx: -1,
        dz: 0,
        pace: 0,
        look: shapeOf(outfit),
        wear: fold(outfit),
        waves: 0,
        hop: -9,
        safe: [] as [number, number, number][],
        jam: 0,
      },
      held = new Set<string>(),
      stick = { x: 0, y: 0 }
    // Off their feet: how long, which way over, and where they are sliding.
    let spill = null as null | {
        t: number
        tip: number
        way: number
        vx: number
        vz: number
        yaw: number
        long: number
      },
      mess: Crashes | null = null,
      // The pet, the regulars and the things to find. See company.ts.
      along_: Company | null = null,
      shake = 0,
      mercy = 0,
      reeling = 0
    let yaw = -PI / 2,
      pitch = 0.16,
      rise = 0,
      // Tricks on foot: over something low, over in the air, and over on landing.
      over_: { t: number; from: V3_; to: V3_ } | null = null,
      flip = 0,
      flipped = false,
      turnsLeft = 0,
      tuck = 0,
      grounded = true,
      boom = 6,
      high = 0,
      said = "",
      spot: Near | null = null,
      errand: Errand | null = null,
      step = 0,
      left: [number, number][] = [],
      jumps = 0,
      // From reaching a goal until the next one is set.
      between = false,
      lookUp = 0,
      pins: Prop[] = [],
      // The person, and everybody else who can be seen from here.
      body: Figure | null = null,
      dots: Swarm | null = null,
      carried: Prop | null = null,
      carriedAt = 0,
      riding = false,
      steed: Stable | null = null,
      beat = 0,
      wave = 0,
      facing = -PI / 2,
      ticks = 0,
      // Something that takes over the camera until it's finished.
      game: {
        press(): void
        frame(dt: number): {
          eye: [number, number, number]
          look: [number, number, number]
          fov?: number
          roll?: number
          torch?: number
          room?: boolean
        } | void
        drop(): void
      } | null = null,
      // The sport being played, and what both hands are doing.
      after: ((to?: { x: number; z: number; yaw: number }) => void) | null =
        null,
      match: {
        id: Playing
        where?: string
        sport: Sport | null
        hands: Hands
      } | null = null,
      // Something going on around them while they walk.
      outing: Outing | null = null,
      outId: OutingId | null = null,
      aiming = "",
      chin = 0,
      // The way to wherever they asked for: points along the ground.
      trail: [number, number, number][] = [],
      along = 0,
      line: [number, number][] | null = null,
      aimed: Poi | null = null,
      lost = 0,
      wants = ""
    const flags = new Map<string, Prop>(),
      bodies = new Map<string, Figure>(),
      props = new Map<string, Prop>(),
      beats = new Map<string, number>(),
      spots = pois(),
      things = spots.filter((p) => games.includes(p.kind)),
      plaques = spots.filter((p) => p.tell)
    const dressUp = () => {
      body?.drop()
      body = null
    }
    const restyle = () => {
      outfit = mine()
      me.look = shapeOf(outfit)
      me.wear = fold(outfit)
      dressUp()
      wave = 1.2
    }
    addEventListener(EVENT, restyle)
    // Somewhere new.
    const find = (id: string, text?: string) => {
      if (seen.has(id)) return false
      seen.add(id)
      keep(seen)
      mark_(new Set(seen))
      if (text) toast(text)
      flight.sfx("coin")
      return true
    }
    let complete = finished()
    tick(complete)
    end(false)
    // Whatever they have out of the garage. See stable.ts.
    const yard_ = () =>
        (steed ??= stable(engine!, city!, {
          me,
          held,
          stick,
          sound: (s) => flight.sfx(s),
          toast: (text) => toast(text),
          shout: cry,
          say: hear,
          stars: want,
          ticket: (t) => write({ ...t }),
          on(ride, look) {
            if (!alive) return
            riding = !!ride
            saddle(ride && { ride, look })
            tell(false)
            if (ride) {
              along_?.jumped()
              count("/ride/" + ride)
              return
            }
            // Back on their own feet, facing the way it was going.
            yaw = atan2(me.dx, me.dz)
            high = me.y
            rise = me.pace = 0
            boom = 3
            me.safe = [[me.x, me.y, me.z]]
            grounded = true
            mercy = 1
          },
          gauge: (d) => gauge.current(d),
          point(name, at) {
            lead.current({
              id: "ramp",
              name: "Water, by " + name,
              line: "",
              kind: "see",
              at,
            } as Poi)
          },
          shop: (ride) => launch("shop:" + ride),
        })),
      stow = () => steed?.stow()
    const bring = (ride: Ride, anywhere = false, trial = false) => {
      if (!engine || !city || room || game || talk.current || spill)
        return false
      quit()
      const done = yard_().mount(ride, anywhere, trial)
      if (done)
        toast(
          ride === "swim"
            ? touch()
              ? "Swim with the pad. Sprint is a butterfly. Leap jumps clear, and holding it again flips. Dive goes under."
              : "W to swim, Shift for a butterfly sprint, Space to leap, and Space again in the air to flip. C dives. Swim to the bank to get out."
            : lessons[garage[ride].kind][touch() ? 1 : 0],
        )
      return done
    }
    // By name, with "try-" in front for one that isn't theirs yet.
    const fetch_ = (name: string) => {
      const r = name.replace(/^try-/, "")
      bring(r in garage ? (r as Ride) : lastRide(), true, r !== name)
    }
    // Puts somebody down on the nearest floor.
    function land(x: number, z: number, y?: number) {
      const at = openSpot(ground!, x, z, y)
      if (!at) return false
      ;[me.x, me.y, me.z] = at
      high = me.y
      rise = me.pace = me.jam = 0
      me.safe = [at]
      grounded = true
      return true
    }
    const turn = (x: number, z: number) => {
      yaw = atan2(x - me.x, z - me.z)
      me.dx = sin(yaw)
      me.dz = cos(yaw)
      pitch = 0.12
    }
    jump.current = (p) => {
      if (game) return
      quit()
      stow()
      if (room) enter(null)
      if (p.id.startsWith("xy_")) {
        const [x, z] = p.at
        if (
          ground &&
          engine &&
          ground.low(x, z) === null &&
          engine.height(x, z) < -0.25
        ) {
          me.x = x
          me.z = z
          open(false)
          bring("swim", true)
        } else if (land(x, z)) open(false)
        return
      }
      const place = doorOf(p.id)
          ? undefined
          : places.find((q) => q.name === p.name),
        at = p.stand ?? place?.at ?? p.at,
        see = p.stand ? p.at : (place?.see ?? null)
      if (!ground || !land(at[0], at[1], p.y ?? place?.y)) return
      if (see) turn(see[0], see[1])
      else if (p.kind === "inside" || p.kind === "shop") {
        // A few steps back from the door, facing it.
        const d = doorOf(p.id),
          away = d?.room().out ?? 0
        land(at[0] + sin(away) * 4.6, at[1] + cos(away) * 4.6)
        turn(at[0], at[1])
      } else {
        // Something to look at, so stand back far enough to see it: the spot
        // with the most open ground between here and there.
        const g = ground
        let best = -1,
          to: [number, number] | null = null
        for (const r of p.kind === "see" ? [26, 19, 13, 8] : [4.6, 3.2])
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * PI * 2,
              u = at[0] + cos(a) * r,
              v = at[1] + sin(a) * r
            if (g.low(u, v) === null) continue
            let free = 0
            for (let d = 1; d < r; d++)
              if (g.low(u - cos(a) * d, v - sin(a) * d) !== null) free++
              else break
            // Room for the camera behind them counts too.
            for (let d = 1; d < 8; d++)
              if (g.low(u + cos(a) * d, v + sin(a) * d) !== null) free++
              else break
            if (free > best) {
              best = free
              to = [u, v]
            }
          }
        if (to) land(to[0], to[1])
        turn(at[0], at[1])
      }
      boom = 3
      open(false)
      if (aimed?.id === p.id) lead.current(null)
      flight.sfx("swish")
    }
    // Works out a way there and lays it on the ground.
    const plot = (to: [number, number]) => {
      const g = city
      trail = []
      along = 0
      line = g ? way(g, [me.x, me.z], to) : null
      if (!g || !line) return
      let px = me.x,
        pz = me.z
      line.forEach(([x, z]) => {
        const l = hypot(x - px, z - pz),
          n = max(1, Math.round(l / 2.2))
        for (let i = 1; i <= n; i++) {
          const u = px + ((x - px) * i) / n,
            v = pz + ((z - pz) * i) / n,
            h = g.low(u, v)
          if (h !== null) trail.push([u, h, v])
        }
        px = x
        pz = z
      })
    }
    lead.current = (p) => {
      aimed = p
      head(p)
      wants = ""
      trail = []
      line = null
      if (p) {
        open(false)
        flight.sfx("found")
      }
    }
    told.current = () => {
      const g = goalNow(),
        where = room ? room.door : [me.x, me.z]
      return {
        x: where[0],
        z: where[1],
        yaw,
        way: line,
        goal: g
          ? g.room
            ? (doorOf(g.room)?.door ?? null)
            : (g.at ?? g.grab?.[0] ?? null)
          : null,
        others: town.others.map((o): [number, number] => [o.x, o.z]),
      }
    }
    // Talking. The picture holds still until the last line is read.
    const speak = (lines: Line[], then?: () => void) => {
      if (!lines.length) return then?.()
      talk.current = { lines, i: 0, then }
      say(talk.current)
      held.clear()
      flight.sfx("open")
    }
    const next = () => {
      const t = talk.current
      if (!t) return
      const line = t.lines[t.i]
      if (t.reply) talk.current = { ...t, reply: undefined }
      else if (line.ask) return
      else if (t.i < t.lines.length - 1) talk.current = { ...t, i: t.i + 1 }
      else {
        talk.current = null
        say(null)
        return t.then?.()
      }
      say(talk.current)
      flight.sfx("tap")
    }
    answer.current = (i) => {
      const t = talk.current,
        a = t?.lines[t.i].ask?.[i]
      if (!t || !a || t.reply) return
      if (a.on) {
        flight.sfx("tap")
        talk.current = { lines: a.on, i: 0, then: t.then }
        return say(talk.current)
      }
      if (!a.right) {
        talk.current = { ...t, reply: a.reply ?? "Try again." }
        return say(talk.current)
      }
      flight.sfx("found")
      if (t.i < t.lines.length - 1) {
        talk.current = { ...t, i: t.i + 1 }
        return say(talk.current)
      }
      talk.current = null
      say(null)
      t.then?.()
    }
    act.current = () => {
      if (talk.current) return next()
      if (game) return game.press()
      spot?.act()
    }
    // Gone, whether or not it was finished.
    const quit = () => {
      if (!outing) return
      outing.drop()
      outing = null
      outId = null
      aim((aiming = ""))
      if (needle.current) needle.current.hidden = true
      if (far.current) far.current.textContent = ""
    }
    const begin = (id: OutingId) => {
      if (!engine || !city || room || game) return
      quit()
      lead.current(null)
      if (errand) {
        errand = null
        brief()
      }
      stow()
      const e = engine
      outId = id
      startLevel(id)
      chin = 0.9
      flight.sfx("whistle")
      count("/out/" + id)
      outing = outings[id].begin({
        engine: e,
        ground: city,
        me,
        look: () => yaw,
        sound: (s) => flight.sfx(s),
        say: (text) => toast(text),
        done: (score, text) => {
          const fresh = keepBest(id, score)
          const g = grade(id, score)
          paid("out-" + id, score, outings[id].name, fresh, g)
          offLevel()
          find("out-" + id)
          flight.sfx("all")
          wave = 2
          count("/out/" + id + "/done")
          // A moment to look at it before it all goes away.
          setTimeout(() => {
            if (alive && outId === id) quit()
          }, 2600)
          toast(text + (fresh ? " That’s your best yet." : "") + starry(g))
        },
      })
    }
    // A sport, played where it is played. It has the camera and both thumbs
    // until it is over, and whoever it was is still standing where they were.
    let thawed: (() => void) | null = null
    const kick = (id: Playing, where?: string) => {
      const turf = turfOf(where)
      if (!engine || !city || game) return
      // Some are played in a room of their own.
      const { spot } = specOf(id),
        hall = turf ? turf.room : specOf(id).room
      if (room && room.id !== hall) enter(null)
      if (hall && room?.id !== hall) {
        const door = doorOf(hall)
        if (!door) return
        enter(door.room())
      }
      quit()
      // Whatever they were on is what they get back on.
      const loose = !!specOf(id).loose,
        ship = steed?.on && steed.on.ride !== "swim" ? steed.on.ride : null,
        from: From = {
          x: me.x,
          y: me.y,
          z: me.z,
          yaw: riding && steed?.on ? steed.on.me.yaw : atan2(me.dx, me.dz),
          boat: !!ship,
        }
      if (!loose) {
        lead.current(null)
        if (errand) {
          errand = null
          brief()
        }
      }
      after = loose
        ? (to) => {
            const wet = (x: number, z: number) =>
              engine!.height(x, z) < -0.25 && g.low(x, z) === null
            // Up beside the boat is back in it.
            if (ship && (!to || hypot(to.x - from.x, to.z - from.z) < 24)) {
              me.x = from.x
              me.z = from.z
              me.dx = sin(from.yaw)
              me.dz = cos(from.yaw)
              return void bring(ship, true)
            }
            const at = to ?? from
            me.dx = sin(at.yaw)
            me.dz = cos(at.yaw)
            if (wet(at.x, at.z)) {
              me.x = at.x
              me.z = at.z
              bring("swim", true)
            }
          }
        : null
      stow()
      const e = engine,
        g = city,
        spec = specOf(id),
        mine_: NonNullable<typeof match> = {
          id,
          where,
          sport: null,
          hands: idle(),
        }
      match = mine_
      // Nobody swims in February. The lake thaws for as long as this lasts.
      if ((spec.wet || turf?.wet) && !thawed && current.theme.ice >= 0.35) {
        const was = { id: current.theme.id, live: current.live }
        setTheme("summer", false, false)
        thawed = () => setTheme(was.id, was.live, false)
      }
      if (
        !thawed &&
        ((spec.snowy && current.theme.snow < 0.4) ||
          (turf?.icy && current.theme.ice < 0.4))
      ) {
        const was = { id: current.theme.id, live: current.live }
        setTheme("winter", false, false)
        thawed = () => setTheme(was.id, was.live, false)
      }
      // Ghosts want the dark, and a storm wants a storm.
      const sky = spec.mood && byId(spec.mood)
      if (
        !thawed &&
        sky &&
        sky !== current.theme &&
        !(sky.time === "night" && current.theme.time === "night")
      ) {
        const was = { id: current.theme.id, live: current.live }
        setTheme(sky.id, false, false)
        thawed = () => setTheme(was.id, was.live, false)
      }
      dress()
      held.clear()
      tell(false)
      toastUp("")
      card(null)
      field(id)
      ground_(where ?? "")
      shown.current.frame = null
      flight.sfx("whistle")
      count("/out/" + id)
      if (spec.loose) offLevel()
      else startLevel(id)
      let clock = 0,
        told = false
      const long = endless(id),
        goal = gameOf(id),
        top = goal ? goalsAt(goal, playing_())[2] : Infinity,
        // However it ends, it only ends once.
        settle = (r: Result, wait: number) => {
          if (told) return
          told = true
          const name = long ? id + "-endless" : id,
            fresh = keepBest(name, r.score),
            g = long ? null : grade(id, r.score),
            won = paid("out-" + id, r.score, spec.name, fresh, g)
          find("out-" + (where ?? id))
          count("/out/" + id + "/done")
          // A moment to see how it ended.
          setTimeout(() => {
            if (!alive || match !== mine_) return
            document.exitPointerLock?.()
            flight.sfx("all")
            card({ ...r, g, fresh, best: outBest(name), paid: won })
          }, wait)
        }
      game = {
        press() {},
        frame(dt) {
          const h = mine_.hands
          if (!mine_.sport) return
          const still = busy() || cardOn.current
          if (still || told) h.x = h.y = h.dx = h.dy = 0
          h.aspect = innerWidth / innerHeight
          const step = still ? 0 : min(dt, 0.05) * rate()
          clock += step
          if (twisted("mirror")) {
            h.x = -h.x
            h.dx = -h.dx
          }
          if (twisted("flip")) h.dy = -h.dy
          const f = mine_.sport.frame(step, clock)
          h.hits = h.lets = h.hits2 = h.hitsL = h.dx = h.dy = 0
          h.pick = -1
          h.away = 0
          // Everything the level asked for. That's the end of it, not the start
          // of waiting to lose.
          if (!told && !long && !spec.loose && (f.score ?? 0) >= top) {
            shown.current.call = "Goal reached"
            shown.current.bad = false
            shown.current.calls++
            flight.sfx("roar")
            settle(
              {
                score: f.score!,
                text: "That’s everything this level wanted. Take the next one.",
                rows: [["Goal", String(top)]],
              },
              1500,
            )
          }
          shown.current.frame = f
          return f
        },
        drop() {
          mine_.sport?.drop()
        },
      }
      const dropped_ = () => !alive || match !== mine_
      void spec
        .begin()
        .then((make) => {
          if (dropped_()) return
          mine_.sport = askew(make)({
            engine: e,
            ground: g,
            body:
              outfit.who === "person"
                ? suited(
                    id,
                    dressed({ ...outfit, hand: "none" }),
                    dressed({ ...outfit, hand: "none", hat: "none" }),
                  )
                : dressed({ ...outfit, hand: "none" }),
            hands: mine_.hands,
            from,
            spot: turf?.spot,
            turn: turf?.turn,
            home: turf?.home,
            rig: turf?.rig,
            floor: turf?.out ? PLACE[1] : undefined,
            turf: turf?.id,
            endless: long,
            at: spot && [
              placeOf(room)[0] + spot[0],
              placeOf(room)[1] + spot[1],
              placeOf(room)[2] + spot[2],
            ],
            sound: (s) => flight.sfx(s),
            shout: (text, bad = false) => {
              shown.current.call = text
              shown.current.bad = bad
              shown.current.calls++
            },
            done: (r) => {
              if (spec.loose) {
                // Between frames, so nothing is taken away while it is drawn.
                setTimeout(() => {
                  if (dropped_()) return
                  leaveSport(r.to)
                  if (r.text) toast(r.text)
                })
                return
              }
              settle(r, 1100)
            },
          })
        })
        .catch(() => {
          if (dropped_()) return
          leaveSport()
          toast("That one didn’t load. Try again in a minute.")
        })
    }
    const leaveSport = (to?: { x: number; z: number; yaw: number }) => {
      if (!match) return
      game?.drop()
      game = null
      match = null
      offLevel()
      undress()
      thawed?.()
      thawed = null
      if (document.pointerLockElement) document.exitPointerLock()
      field(null)
      card(null)
      held.clear()
      stick.x = stick.y = 0
      boom = 3
      const then = after
      after = null
      then?.(to)
    }
    sit.current = () => {
      leaveSport()
      twistOff()
    }
    again.current = () => {
      if (!match) return
      const { id, where } = match
      game?.drop()
      game = null
      match = null
      kick(id, where)
    }
    // The same game on another court.
    shift.current = (key) => {
      const id = match?.id
      if (!id || !isSport(id)) return
      leaveSport()
      const { start, see } = turfOf(key) ?? pastimes[id]
      if (land(...start)) turn(...see)
      kick(id, key || undefined)
    }
    thumbs.current = (which, on) => {
      const h = match?.hands
      if (!h) return
      if (which === "left") {
        if (on) h.hitsL++
      } else if (which === "second") {
        if (on && !h.second) h.hits2++
        h.second = on
      } else {
        if (on && !h.main) h.hits++
        if (!on && h.main) h.lets++
        h.main = on
      }
    }
    choice.current = (n, on = true) => {
      const h = match?.hands
      if (!h) return
      if (on) h.pick = h.held = n
      else if (h.held === n) h.held = -1
    }
    // Keys while one is on: which hand they belong to.
    const handOf = (k: string) => {
      const both = match && specOf(match.id).pads === "sides"
      if (both)
        return k === "a" || k === "arrowleft"
          ? "left"
          : k === "d" || k === "arrowright"
            ? "main"
            : k === " " || k === "e"
              ? "second"
              : null
      return k === " " || k === "enter"
        ? "main"
        : k === "e" || k === "f" || k === "shift"
          ? "second"
          : null
    }
    // Three holes on the hill.
    const tee = () => {
      if (!engine || !city || room || game) return
      quit()
      stow()
      lead.current(null)
      count("/out/discs")
      startLevel("discs")
      const round = discs(
        engine,
        city,
        (s) => flight.sfx(s),
        (text) => order(text),
        (over, at) => {
          game = null
          round.drop()
          furniture = furniture.filter((f) => f !== round)
          order("")
          find("out-discs")
          flight.sfx("all")
          const fresh = keepBest("discs", 40 - over)
          const g = grade("discs", 40 - over)
          offLevel()
          paid("out-discs", 40 - over, "Disc golf", fresh, g)
          land(at[0], at[1])
          toast(
            `${over === 0 ? "Even par" : over < 0 ? `${-over} under par` : `${over} over par`} for three holes. ${over < 0 ? "The hill has never been treated like this." : over < 3 ? "A very respectable round." : "The wind was a factor."}${fresh ? " That’s your best yet." : ""}${starry(g)}`,
          )
        },
        dressed({ ...outfit, hand: "none" }),
      )
      game = round
      furniture.push(round)
    }
    // Through a door, either way.
    function enter(to: Room | null) {
      const from = room
      quit()
      stow()
      leaveSport()
      furniture.forEach((p) => p.drop())
      furniture = []
      crew = []
      game = null
      order("")
      indoors(!!to)
      flight.sfx("door")
      sheets = []
      room = to
      town.indoors = !!to
      if (!to) {
        ground = city
        if (from) {
          // A step or two out, so the door isn't still in their face.
          const { door, out } = from
          if (
            !land(door[0] + sin(out) * 1.6, door[1] + cos(out) * 1.6) ||
            hypot(me.x - door[0], me.z - door[1]) > 9
          )
            land(door[0], door[1])
          turn(me.x + sin(out), me.z + cos(out))
        }
        return
      }
      ground = groundOf(to)
      const [X, Y, Z] = placeOf(to)
      if (engine) {
        const shell = engine.make(to.bits, !to.open),
          e = engine
        shell.at(X, Y, Z)
        furniture.push(shell)
        crew = (to.folk ?? []).map((f) => {
          const body = e.figure(bodyOf(0, f.seed))
          furniture.push(body)
          return { body, f }
        })
        to.pictures.forEach((p) => {
          const c = document.createElement("canvas")
          c.width = p.w
          c.height = p.h
          const ink = c.getContext("2d")!
          p.draw(ink, 0)
          const s = engine!.panel(c, p.wide, p.high)
          s.at(X + p.at[0], Y + p.at[1], Z + p.at[2], p.yaw, p.pitch ?? 0)
          furniture.push(s)
          const from = performance.now()
          if (p.live)
            sheets.push(() => {
              p.draw(ink, (performance.now() - from) / 1000)
              s.fresh()
            })
        })
      }
      spill = null
      mess?.drop()
      const up = to.floor(to.start[0], to.start[1]) ?? 0
      if (!land(X + to.start[0], Z + to.start[1], Y + up + 1.2)) {
        me.x = X + to.start[0]
        me.z = Z + to.start[1]
        me.y = high = Y + up
        me.safe = []
      }
      rise = 0
      grounded = true
      boom = 4
      turn(me.x + sin(to.start[2]), me.z + cos(to.start[2]))
      pitch = 0.24
      name((said = to.name))
      count("/room/" + to.id)
      toast(to.words)
      find(to.id)
    }
    let fade = 0
    const toast = (text: string) => {
      toastUp(text)
      clearTimeout(fade)
      fade = window.setTimeout(() => toastUp(""), 7000)
    }
    // Errands: one at a time, one goal at a time.
    const goalNow = (): Goal | undefined => errand?.goals[step]
    function brief() {
      const g = goalNow()
      left = g?.grab ? g.grab.slice() : []
      jumps = 0
      pins.forEach((p) => p.drop())
      pins = []
      aim(g?.name ?? "")
    }
    function take(e: Errand) {
      between = false
      errand = e
      step = 0
      brief()
      count("/errand/" + e.id)
    }
    function reached() {
      const e = errand,
        g = goalNow()
      if (!e || !g || between) return
      between = true
      if (g.sound) flight.sfx(g.sound)
      speak(g.lines ?? [], () => {
        const on = () => {
          between = false
          step++
          if (step < e.goals.length) return brief()
          errand = null
          brief()
          complete = Array.from(new Set(complete.concat(e.id)))
          tick(complete)
          try {
            localStorage.setItem(DONE, JSON.stringify(complete))
          } catch {}
          flight.sfx("all")
          count("/errand/" + e.id + "/done")
          earn("errand", 45, "Errand done", { foot: 1 })
          speak(e.end, () => {
            if (e.id === "day") return end(true)
            if (e.id === "look") return launch("scope")
            if (e.gift) {
              gift = e.gift
              giftAt = performance.now()
              giftSpot = [me.x, me.z]
            }
          })
        }
        if (g.then) {
          // The bus ride is a cut.
          html.dataset.warp = "out"
          flight.sfx("swish")
          setTimeout(() => {
            if (!alive) return
            if (room) enter(null)
            land(g.then!.at[0], g.then!.at[1])
            turn(...g.then!.see)
            html.dataset.warp = "in"
            setTimeout(() => delete html.dataset.warp, 420)
            on()
          }, 320)
        } else on()
      })
    }
    let gift: Errand["gift"] | null = null,
      giftAt = 0,
      giftSpot = [0, 0]
    hop.current = () => {
      if (talk.current) return next()
      if (grounded) {
        rise = 6.4 + skill("springs") * 0.75
        grounded = false
        along_?.jumped()
        const g = goalNow()
        if (g?.jumps && ++jumps >= g.jumps) setTimeout(reached, 500)
        else if (g?.jumps) aim(`${g.name} (${jumps})`)
      } else if (
        (!flipped || (flip > 4.6 && turnsLeft > 0)) &&
        !riding &&
        !spill &&
        !game &&
        !over_
      ) {
        turnsLeft = flipped ? turnsLeft - 1 : skill("air")
        // Again in the air goes right over.
        flipped = true
        flip = 0.001
        rise = max(rise, 4.9)
        flight.sfx("swish")
      }
    }
    // Looking through the page for an open dialog is slow enough to notice.
    let shut = false,
      prints: Traces | null = null,
      footed = false,
      // How many looks in a row there has been nothing under their feet.
      astray = 0
    const busy = () => shut || asked.current || ordering.current,
      touch = () => matchMedia("(hover: none)").matches
    // For tests: somewhere to stand, and what they are doing.
    if (/^local/.test(location.hostname))
      Object.assign(window, {
        walker: { me, land, turn, held, riding: () => riding },
      })
    const track: Track = (e, leg, dt) => {
      if (leg !== "roam" || !e || !ground) return
      if (engine !== e) surveyed(e.height)
      engine = e
      ticks++
      if (ticks % 6 === 0) shut = !!document.querySelector("dialog[open]")
      if (waiting && html.dataset.flight === "on") {
        const to = waiting
        waiting = ""
        if (to === "day") wakeUp()
        else if (to === "bucky")
          speak([
            {
              text: caught()
                ? `You already found Bucky today, at ${today().near}. He moves at midnight.`
                : `Bucky is hiding. He left a note: “${today().hint}”`,
            },
          ])
        else if (to.startsWith("out-")) {
          const id = to.slice(4)
          if (id === "discs") {
            land(TEE[0], TEE[1])
            tee()
          } else if (turfOf(id)) {
            const t = turfOf(id)!
            if (land(...t.start)) turn(...t.see)
            kick(t.of, id)
          } else if (isSport(id)) {
            const { start, see } = pastimes[id]
            if (land(...start)) turn(...see)
            kick(id)
          } else if (id in outings) {
            const { start, see } = outings[id as OutingId]
            land(...start)
            turn(...see)
            begin(id as OutingId)
          }
        } else if (to.startsWith("ride")) {
          // "ride" is whatever they had last, and "ride-boat" is that.
          fetch_(to.slice(5))
        } else if (to.startsWith("dive")) {
          // Over a wreck, one they haven't been to if there is one left.
          const seen = lakeLog().sites,
            left = sites.filter((s) => !seen.includes(s.id)),
            pool = left.length ? left : sites,
            s =
              sites.find((s) => s.id === to.slice(5)) ??
              pool[Math.floor(Math.random() * pool.length)]
          me.x = s.at[0] + 14
          me.z = s.at[1] + 26
          me.y = high = 0
          turn(...s.at)
          me.dx = sin(yaw)
          me.dz = cos(yaw)
          bring("swim", true)
          kick("plunge")
        } else if (to.startsWith("at-")) {
          const p = poiOf(to.slice(3))
          if (p) jump.current(p)
        }
      }
      const still =
        busy() ||
        !!talk.current ||
        !!game ||
        !!spill ||
        reeling > 0 ||
        riding ||
        choosing.current
      let sx = stick.x,
        sy = stick.y
      if (held.has("a") || held.has("arrowleft")) sx -= 1
      if (held.has("d") || held.has("arrowright")) sx += 1
      if (held.has("w") || held.has("arrowup")) sy += 1
      if (held.has("s") || held.has("arrowdown")) sy -= 1
      if (match) {
        match.hands.x = max(-1, min(1, sx))
        match.hands.y = max(-1, min(1, sy))
      }
      const push = still ? 0 : min(1, hypot(sx, sy))
      // Turning the feet slowly turns the head after them.
      if (push > 0.1) {
        const go = atan2(sx, sy)
        if (!document.pointerLockElement)
          yaw -=
            sin(go) *
            (cos(go) < -0.6 ? 0 : 1) *
            dt *
            (riding ? 1.7 : 1.15) *
            push
        const quick = [1, 1.06, 1.12, 1.2][skill("legs")],
          a = yaw - go,
          fast =
            (held.has("shift") || hypot(stick.x, stick.y) > 0.92
              ? riding
                ? 23
                : 13 * quick
              : riding
                ? 15
                : 6.4 * quick) *
            push *
            (room ? 1 : hilly(e.foot, me.x, me.z, me.dx, me.dz)),
          k = 1 - exp(-dt * (riding ? 3.2 : 12))
        me.dx += (sin(a) - me.dx) * k
        me.dz += (cos(a) - me.dz) * k
        me.pace += (fast - me.pace) * k
      } else me.pace *= exp(-dt * (riding ? 2.2 : 14))
      const g0 = ground
      if (!room && city) mess ??= crashes(e, city)
      // Small moves, so nobody gets through a wall between two frames.
      // Somewhere to come down on the far side of something low, if there is one.
      const hurdle = (
        e_: Engine,
        x: number,
        y: number,
        z: number,
        dx: number,
        dz: number,
      ): V3_ | null => {
        const l = hypot(dx, dz) || 1,
          u = dx / l,
          v = dz / l
        let low = false
        for (let d = 0.3; d < 3; d += 0.2) {
          const px = x + u * d,
            pz = z + v * d,
            h = g0.floor(px, pz, y + 0.5)
          if (
            h !== null &&
            abs(h - y) < 1 &&
            footing(g0, px, pz, y + 0.5) !== null
          ) {
            if (low && !walled(px, pz)) return [px + u * 0.2, h, pz + v * 0.2]
            continue
          }
          // Too tall to get a leg over, or water.
          if (g0.over(px, pz, y + 1.35) === null || overhang(px, pz, 1.5))
            return null
          if (e_.height(px, pz) < -0.3) return null
          low = true
        }
        return null
      }
      // The lakes: water to drop into, or ice to walk out on.
      const lake = (x: number, z: number) =>
          !room &&
          inLake(x, z) &&
          e.height(x, z) < -0.25 &&
          g0.low(x, z) === null,
        ice = current.theme.ice >= 0.35,
        // The bank is a step down, so a foot may be on either.
        brink = (x: number, z: number) =>
          [0, 0.28, -0.28].every((q) =>
            [
              [x + q, z],
              [x, z + q],
            ].every(([u, w]) => lake(u, w) || g0.floor(u, w, me.y) !== null),
          )
      const can = (x: number, z: number) =>
        !(!room && walled(x, z)) &&
        (footing(g0, x, z, me.y) !== null || (!riding && brink(x, z)))
      // Traffic stops for people, on their feet or not.
      if (ticks % 2 === 0 && !riding)
        e.crossing(
          room
            ? null
            : [[me.x, me.z] as [number, number]].concat(mess?.lying() ?? []),
        )
      const fromX = me.x,
        fromZ = me.z
      mercy = max(0, mercy - dt)
      reeling = max(0, reeling - dt)
      shake *= exp(-dt * 7)
      const tumble = (vx: number, vz: number, long = 1.9) => {
        if (spill || mercy > 0) return
        const away = atan2(vx, vz),
          back = sin(away) * me.dx + cos(away) * me.dz < 0
        spill = {
          t: 0,
          tip: 0,
          way: back ? -1 : 1,
          vx,
          vz,
          yaw: back ? away + PI : away,
          long,
        }
        me.dx = sin(spill.yaw)
        me.dz = cos(spill.yaw)
        me.pace = 0
        shake = 1
        rise = 3.4
        grounded = false
        me.y += 0.1
        flight.sfx("thud")
      }
      if (spill) {
        spill.t += dt
        const v = hypot(spill.vx, spill.vz)
        if (v > 0.2) walk(can, me, spill.vx / v, spill.vz / v, v * dt)
        const slow = max(0, 1 - (dt * (grounded ? 11 : 1.5)) / max(0.1, v))
        spill.vx *= slow
        spill.vz *= slow
        if (spill.t > spill.long + 0.8) {
          spill = null
          mercy = 1.6
        }
      } else if (me.pace > 0.05 && !riding) {
        const hit = over_ ? 0 : walk(can, me, me.dx, me.dz, me.pace * dt)
        // Rocks and reeds along the bank are something to dive over.
        if (hit > 0.5 && !over_ && !room && push > 0.4 && !lake(me.x, me.z))
          for (let d = 0.6; d < 8; d += 0.4) {
            const u = me.x + me.dx * d,
              w = me.z + me.dz * d
            if (lake(u, w)) {
              if (!lake(u + me.dx * 0.8, w + me.dz * 0.8)) continue
              const to: V3_ = [u + me.dx * 0.5, ice ? 0.04 : 0, w + me.dz * 0.5]
              over_ = { t: 0, from: [me.x, me.y, me.z], to }
              flight.sfx("swish")
              break
            }
            // Not over a wall, or through anything tall.
            if (e.height(u, w) > me.y + 1.5) break
          }
        // Off the ice and back up the bank.
        if (hit > 0.5 && !over_ && lake(me.x, me.z))
          for (let d = 0.4; d < 3.4; d += 0.3) {
            const u = me.x + me.dx * d,
              w = me.z + me.dz * d,
              up = g0.low(u, w)
            if (up === null || up - me.y > 3.4) continue
            if (footing(g0, u, w, up) === null || walled(u, w)) continue
            over_ = { t: 0, from: [me.x, me.y, me.z], to: [u, up, w] }
            flight.sfx("grab")
            break
          }
        const clear =
          hit > 0.55 &&
          me.pace > 3.4 &&
          push > 0.6 &&
          !riding &&
          !room &&
          grounded
            ? hurdle(e, me.x, me.y, me.z, me.dx, me.dz)
            : null
        if (clear) {
          over_ = { t: 0, from: [me.x, me.y, me.z], to: clear }
          flight.sfx("grab")
        } else if (hit > 0.92) {
          // Square into something.
          if (riding && me.pace > 11) {
            toast("Over the handlebars.")
            flight.sfx("crash")
            tumble(-me.dx * 2.5, -me.dz * 2.5, 2.1)
          } else if (!riding && me.pace > 11.5 && sprint > 0.7) {
            // Flat out into a wall: a bounce, and a moment to think about it.
            flight.sfx("thud")
            shake = 0.7
            reeling = 0.55
            walk(can, me, -me.dx, -me.dz, 0.5)
            me.pace = 0
          } else {
            me.pace *= riding ? 0.5 : 0.8
            if (
              !room &&
              !edge &&
              ground.low(me.x + me.dx * 3, me.z + me.dz * 3) === null &&
              spots.every((p) => hypot(p.at[0] - me.x, p.at[1] - me.z) > 25) &&
              ground.over(me.x + me.dx * 4, me.z + me.dz * 4, me.y + 2) !== null
            ) {
              edge = 1
              toast(
                "That’s as far as this goes. The bright part of the map is all open.",
              )
            }
          }
        } else if (hit > 0.2) me.pace *= 1 - hit * min(1, dt * 5)
      }
      sprint = me.pace > 11 ? sprint + dt : 0
      if (!room && !riding) {
        // Cars and buses are solid, and the ones on the move have the right of
        // way whether or not they should.
        for (const w of e.wheels(me.x, me.z, 14)) {
          if (abs(w.y - me.y) > 3.5) continue
          const o = overlap(
            {
              x: me.x,
              z: me.z,
              yaw: riding ? facing : 0,
              long: riding ? 1 : 0.35,
              wide: 0.35,
            },
            w,
          )
          if (!o) continue
          const mx = me.dx * me.pace,
            mz = me.dz * me.pace,
            // How fast it is coming at them, and they at it.
            its = w.vx * o.x + w.vz * o.z,
            mine_ = -(mx * o.x + mz * o.z)
          walk(can, me, o.x, o.z, min(0.6, o.deep + 0.02))
          if (its > 3) {
            flight.sfx("horn")
            toast(w.bus ? "The bus always wins." : "Look both ways!")
            tumble(o.x * 4 + w.vx * 0.75, o.z * 4 + w.vz * 0.75, 2.2)
          } else if (mine_ > 10.5) {
            flight.sfx(riding ? "crash" : "thud")
            if (riding) {
              e.knock(
                w.i,
                -o.x * (w.bus ? 0.2 : 1.6),
                -o.z * (w.bus ? 0.2 : 1.6),
                0,
              )
              tumble(o.x * 2.4, o.z * 2.4, 2.1)
            } else {
              reeling = 0.5
              shake = 0.6
              me.pace = 0
            }
          } else if (mine_ > 0.5) me.pace *= max(0, 1 - dt * 9)
        }
        const c = mess?.step(dt, performance.now() / 1000, {
          x: me.x,
          y: me.y,
          z: me.z,
          yaw: atan2(me.dx, me.dz),
          long: riding ? 1 : 0.34,
          wide: 0.34,
          vx: me.dx * me.pace,
          vz: me.dz * me.pace,
          foot: !riding,
          mass: riding ? 1.3 : 1,
        })
        if (c) {
          if (c.over) {
            flight.sfx("thud")
            shake = max(shake, 0.5)
            // Hit enough of them and it goes both ways.
            if (c.over > 2) tumble(-me.dx * 1.5, -me.dz * 1.5, 1.4)
          }
          me.pace *= c.keep
          if (c.bumped >= 0) along_?.bumped(c.bumped)
          else if (c.said) toast("“" + c.said + "”")
        }
      }
      if (
        !spill &&
        !riding &&
        unstick(
          can,
          me,
          push > 0.1 && !reeling,
          hypot(me.x - fromX, me.z - fromZ),
          dt,
        )
      ) {
        high = me.y
        flight.sfx("swish")
      }
      // Off the bank, a pier or a boat ramp and into the lake.
      const over = !riding && !over_ && lake(me.x, me.z)
      if (over && !ice && me.y < 0.1) {
        const { x, z } = me
        spill = null
        me.pace = 0
        rise = 0
        if (floats(e.height, ground, x, z) && bring("swim")) {
          prints ??= traces(e)
          prints.puff(x, 0, z, 18, 2.2, "wet")
          return
        }
        // Somebody is in the middle of something, so back to where they were.
        const back = openSpot(ground, x, z)
        if (back) [me.x, me.y, me.z] = back
        high = me.y
      }
      // Whatever got them there, nobody stays inside a wall or falls for good.
      if (!room && !riding && !over_ && !game && ticks % 12 === 0) {
        const lost =
          ground.floor(me.x, me.z, me.y + 0.3) === null ||
          me.y < (ground.low(me.x, me.z) ?? -1e9) - 1.2
        astray = lost && !lake(me.x, me.z) ? astray + 1 : 0
        if (astray > 5) {
          astray = 0
          const to = openSpot(ground, me.x, me.z)
          if (to) {
            me.x = to[0]
            me.y = to[1]
            me.z = to[2]
            high = me.y
            rise = 0
            grounded = true
            flight.sfx("swish")
            cry("Back on solid ground")
          }
        }
      }
      const floor = riding
        ? me.y
        : (ground.floor(me.x, me.z, me.y) ??
          (over ? (ice ? 0.04 : -0.6) : me.y))
      if (over_) {
        // Hands down, legs through.
        over_.t += dt / (skill("hands") > 1 ? 0.34 : 0.46)
        const q = min(1, over_.t),
          { from: a, to: b } = over_
        me.x = a[0] + (b[0] - a[0]) * q
        me.z = a[2] + (b[2] - a[2]) * q
        me.y = a[1] + (b[1] - a[1]) * q + sin(q * PI) * 1.05
        rise = 0
        if (q >= 1) over_ = null
      } else if (!riding) {
        rise -= 19 * dt
        me.y += rise * dt
      }
      const fell = rise
      if (over_) grounded = false
      else if (me.y <= floor || (grounded && me.y - floor < 0.7)) {
        if (!grounded && !riding) {
          // Down from high up with some speed on: roll out of it.
          if (fell < -8.6 && me.pace > 4) tuck = 1
          if (flipped && flip > 5 && !spill) cry("Front flip")
          flipped = false
          flip = 0
          if (fell < -4) prints?.thump(me.x, floor, me.z, -fell)
        }
        me.y = floor
        rise = 0
        grounded = true
      } else grounded = me.y <= floor
      if (me.y > floor + 0.7) grounded = false
      high += (me.y - high) * (1 - exp(-dt * 11))
      // Sat on something that is going somewhere, until they walk off it.
      const seat = along_?.seat(me.pace)
      if (seat) {
        me.x = seat[0]
        me.y = high = seat[1]
        me.z = seat[2]
        me.pace = 0
        rise = 0
        grounded = true
        astray = 0
      }
      // The camera backs off as far as the room allows.
      const inside =
          (!!room && !room.open) || (!riding && !room && roofed(me.x, me.z)),
        fx = sin(yaw) * cos(pitch),
        fy = -sin(pitch),
        fz = cos(yaw) * cos(pitch),
        ey = high + EYES,
        // Something with wheels brings its own camera.
        most = riding
          ? 0
          : room && !room.open
            ? room.id === "rotunda" || room.id === "overture"
              ? 6
              : 4.8
            : inside
              ? 3.7
              : 7.2
      const open = !inside && !overhang(me.x, me.z, 2)
      let free = most,
        lid = 1e9
      for (let d = 0.4; d <= most; d += 0.25) {
        const y = ey - fy * d,
          // The lens has width, so both its edges have to clear the wall too.
          edge = min(0.42, d * 0.2),
          px = me.x - fx * d,
          pz = me.z - fz * d,
          top = ground.over(px, pz, y),
          tight =
            top === null ||
            (open && overhang(px, pz, y - high)) ||
            ground.over(px - cos(yaw) * edge, pz + sin(yaw) * edge, y) ===
              null ||
            ground.over(px + cos(yaw) * edge, pz - sin(yaw) * edge, y) === null
        if (tight) {
          free = max(0.25, d - 0.5)
          break
        }
        if (d < boom + 0.3) lid = min(lid, top)
      }
      boom = free < boom ? free : boom + (free - boom) * (1 - exp(-dt * 2.6))
      const x = me.x - fx * boom,
        z = me.z - fz * boom,
        // On a slope the ground behind can be higher than the feet.
        bank = inside ? null : ground.low(x, z),
        under =
          ground.floor(x, z, me.y) ??
          (bank !== null && bank < me.y + 6 ? bank : null),
        y = max(min(ey - fy * boom, lid), (under ?? high) + 0.6)
      const wasIn: V3_ | null =
        riding && steed?.on?.ride === "swim" ? [me.x, me.y, me.z] : null
      const now_ = riding
        ? steed?.frame(
            dt,
            performance.now() / 1000,
            busy() || !!talk.current || choosing.current,
          )
        : game?.frame(dt)
      // Out of the water by their hands, rather than all at once.
      if (wasIn && !riding && hypot(me.x - wasIn[0], me.z - wasIn[2]) < 6) {
        over_ = { t: 0, from: wasIn, to: [me.x, me.y, me.z] }
        ;[me.x, me.y, me.z] = wasIn
        high = me.y
      }
      if (riding) yaw = atan2(me.dx, me.dz)
      flight.free = {
        eye: now_
          ? now_.eye
          : [
              x + sin(ticks * 1.9) * shake * 0.12,
              y + sin(ticks * 2.7) * shake * 0.16,
              z + sin(ticks * 2.3) * shake * 0.12,
            ],
        look: now_
          ? now_.look
          : [me.x + fx * 6, ey + fy * 6 + 0.25, me.z + fz * 6],
        fov: now_?.fov ?? 46,
        roll: now_?.roll,
        torch: now_?.torch,
        room: now_?.room ?? inside,
        away: !!room && !room.open,
        on: now_?.fov ? now_.look : [me.x, high + 1.2, me.z],
      }
      if (room) {
        if (!room.open) flight.free.night = 0.5
        if (town.last)
          town.last = {
            ...town.last,
            room: { id: room.id, x: me.x, z: me.z, yaw },
          }
      } else town.last = { x: me.x, y: me.y, z: me.z, yaw }
      // Up close it is the camera's own body, so it gets out of the way.
      town.me = me
      town.solid.clear()
      town.solid.add(me.id)
      const clock = performance.now() / 1000,
        pace = me.pace / 5
      body ??= e.figure(dressed(outfit))
      body.show(boom > 1.5 && !game && !riding)
      facing = turned(facing, atan2(me.dx, me.dz), ease(riding ? 7 : 14, dt))
      const stepped = Math.floor(beat / PI)
      beat += me.pace * dt * (riding ? 0.5 : 1.7)
      if (
        !riding &&
        grounded &&
        me.pace > 1.5 &&
        Math.floor(beat / PI) !== stepped
      ) {
        footed = !footed
        flight.sfx("step")
        if (!room || room.open) {
          prints ??= traces(e)
          prints.foot(me.x, floor, me.z, facing, footed, me.pace)
        }
      }
      prints?.step(dt)
      wave = max(0, wave - dt)
      const airy = !grounded && me.y > floor + 0.12,
        g_ = gait(beat, riding ? 0 : pace),
        lean = riding ? 0.16 : g_.lean
      let heave = 0
      if (spill) {
        const up = max(0, min(1, (spill.t - spill.long) / 0.8)),
          flat = 1 - up * up * (3 - 2 * up)
        spill.tip +=
          (spill.way * (PI / 2) * flat - spill.tip) * min(1, dt * (up ? 16 : 9))
        facing = spill.yaw
        heave = up > 0 ? sin(up * PI) : 0
      }
      const how: Pose = {
        x: me.x,
        y:
          me.y +
          g_.bob +
          (riding ? 0.28 : 0) +
          (spill ? abs(sin(spill.tip)) * 0.34 : 0),
        z: me.z,
        yaw: facing,
        pitch: spill ? spill.tip : reeling > 0 ? -reeling * 0.7 : lean,
        roll: reeling > 0 ? sin(clock * 16) * reeling * 0.25 : 0,
        floor: floor,
        ...stance(
          {
            beat,
            pace: riding ? 0 : pace,
            air: spill && spill.t < 0.9 ? 1 : airy ? 1 : 0,
            duck: heave,
            wave: wave > 0 || clock - me.hop < 1.5 ? 1 : 0,
            hold: carried && !riding ? 0.9 : 0,
            seat: riding ? 0.62 : 0,
          },
          clock,
        ),
      }
      if (flipped) flip = min(PI * 2, flip + dt * 9.4)
      tuck = max(0, tuck - dt * 1.9)
      if (!spill && !riding && (over_ || (flip && flip < PI * 2) || tuck)) {
        const q = over_ ? min(1, over_.t) : 0,
          turn_ = tuck ? (1 - tuck) * PI * 2 : flip,
          up = 0.95
        if (over_) {
          how.pitch = 0.55 * sin(q * PI)
          how.swing = [
            0,
            0,
            1.9 - q * 2.4,
            1.2 - q * 1.4,
            1.7 * sin(q * PI),
            1.4 * sin(q * PI),
          ]
          how.side = [0, 0, -0.1, 0.1, 0.6 * sin(q * PI), 0.75 * sin(q * PI)]
        } else {
          // Around their middle rather than their feet.
          how.pitch = turn_
          how.y += (1 - cos(turn_)) * (tuck ? 0.5 : up)
          how.x -= sin(turn_) * sin(facing) * (tuck ? 0.4 : up)
          how.z -= sin(turn_) * cos(facing) * (tuck ? 0.4 : up)
          how.swing = [0, 0, 1.1, 1.1, 1.8, 1.8]
          how.side = [0, 0, 0.2, -0.2, 0, 0]
        }
        how.flex = undefined
        body.pose(how)
      } else
        body.pose(spill || riding ? how : (along_?.hold(how, clock) ?? how))
      wake ??= trailing(e)
      wake.step(outfit.trail, me.x, me.y, me.z, me.pace, dt)
      if (carried) {
        const a = facing,
          away = riding || clock - carriedAt > 60
        carried.at(
          me.x + sin(a) * 0.95,
          me.y + 1.5 + g_.bob,
          me.z + cos(a) * 0.95,
          a,
        )
        if (away) {
          carried.drop()
          carried = null
        }
      }
      let best = "",
        d = 75
      if (!room && ticks % 12 === 0)
        for (const v of known) {
          const e = hypot(v.at[0] - me.x, v.at[1] - me.z)
          if (e < d) {
            d = e
            best = v.name
          }
        }
      if (best && best !== said) name((said = best))
      if (room && ++painted % 5 === 0) sheets.forEach((s) => s())
      // Whoever is standing around here, turned toward company.
      const time = performance.now() / 1000,
        [X, Y, Z] = room ? placeOf(room) : [0, 0, 0]
      town.extra = []
      // Everyone near enough to have a face. The rest stay painted.
      const drawn = new Set<string>()
      const bodyFor = (
        id: string,
        look: number,
        seed: number,
        worn?: string,
      ) => {
        drawn.add(id)
        let b = bodies.get(id)
        if (!b) {
          const theirs = unfold(worn)
          bodies.set(
            id,
            (b = e.figure(theirs ? dressed(theirs) : bodyOf(look, seed))),
          )
        }
        return b
      }
      if (!room)
        town.others.forEach((o) => {
          if (hypot(o.x - me.x, o.z - me.z) > 60) return
          town.solid.add(o.id)
          const b = bodyFor(
              "o" + o.id + (o.wear ?? o.look),
              o.look,
              2 + (parseInt(o.id.slice(0, 5), 16) % 900 || 0),
              o.wear,
            ),
            step = (beats.get(o.id) ?? 0) + o.pace * dt * 1.7,
            p = o.pace / 5
          beats.set(o.id, step)
          b.pose({
            x: o.x,
            y: o.y + gait(step, p).bob,
            z: o.z,
            yaw: atan2(o.dx, o.dz),
            pitch: gait(step, p).lean,
            floor: o.y,
            ...stance(
              {
                beat: step,
                pace: p,
                wave: clock - o.hop < 1.5 ? 1 : 0,
              },
              clock,
            ),
          })
        })
      let nearest: Near | null = null,
        close = 1e9
      // Today's hiding place.
      if (!room && city && !hid) {
        const at = today().at
        if (hypot(at[0] - me.x, at[1] - me.z) < 90) {
          const [bx, by, bz] = settle("bucky", at, city),
            far = hypot(bx - me.x, bz - me.z)
          badger ??= e.figure(bucky)
          badger.pose({
            x: bx,
            y: by + (far < 14 ? abs(sin(clock * 7)) * 0.3 : 0),
            z: bz,
            yaw: atan2(me.x - bx, me.z - bz),
            floor: by,
            size: 1.12,
            ...stance({ beat: 0, pace: 0, wave: far < 26 ? 1 : 0 }, clock),
          })
          badger.show(true)
          if (far < 3.4) {
            hid = true
            catchHim()
            flight.sfx("all")
            wave = 2
            toast(`Found Bucky at ${today().near}. New spot tomorrow.`)
            count("/bucky")
          }
        } else badger?.show(false)
      }
      const offer = (d: number, r: number, n: Near) => {
        if (d < r && d / r < close) {
          close = d / r
          nearest = n
        }
      }
      crew.forEach(({ body: b, f }, i) => {
        b.show(!match)
        if (match) return
        const x = X + f.at[0],
          z = Z + f.at[1],
          under = Y + (room?.floor(f.at[0], f.at[1]) ?? 0),
          near = !f.seat && f.say && hypot(me.x - x, me.z - z) < 6
        b.pose({
          x,
          y: under + (f.seat ? -0.12 : 0),
          z,
          yaw: near ? atan2(me.x - x, me.z - z) : f.face,
          floor: under,
          ...stance(
            { beat: 0, pace: 0, seat: f.seat ? 1 : 0, wave: f.wave ? 1 : 0 },
            clock + i * 1.7,
          ),
        })
        if (f.say)
          offer(hypot(me.x - x, me.z - z), 4.4, {
            key: "crew" + i,
            label:
              "Talk to " +
              (f.name ?? "them")
                .replace(/^(The|A|At|Behind) /, (v) => v.toLowerCase())
                .replace(/^(at|behind) .*/, "them"),
            act: () => speak(f.say!.map((text) => ({ who: f.name, text }))),
          })
      })
      people.forEach((p) => {
        const here = (p.room ?? "") === (room?.id ?? ""),
          asks = !!p.errand && !errand && !complete.includes(p.errand) && here
        let flag = flags.get(p.id)
        if (asks && !flag) flags.set(p.id, (flag = e.make(mark)))
        flag?.show(asks)
        if (!here) return
        const x = X + p.at[0],
          z = Z + p.at[1],
          d = hypot(me.x - x, me.z - z),
          y = room ? Y : (city?.low(x, z) ?? 0)
        flag?.at(x, y + 3.3 + sin(time * 3) * 0.15, z, time * 1.5)
        if (d > 90) return
        if (p.kind) {
          const a = d < 12 ? atan2(me.x - x, me.z - z) : p.face,
            hops = p.id === "bucky" && errand?.id === "jump",
            up = hops ? abs(sin(time * 6)) * 0.8 : 0
          bodyFor(
            "p" + p.id,
            p.id === "bucky" ? 1 : 0,
            3 + p.id.charCodeAt(0) * 7,
          ).pose({
            x,
            y: y + up,
            z,
            yaw: a,
            floor: y,
            size: p.id === "bucky" ? 1.12 : 1,
            ...stance(
              {
                beat: 0,
                pace: 0,
                air: up > 0.1 ? 1 : 0,
                wave: asks && d < 26 && d > 7 ? 1 : 0,
              },
              time,
            ),
          })
        }
        if (abs(me.y - y) < 4)
          offer(d, 5, {
            key: p.id,
            label: "Talk to " + p.name.split(",")[0],
            act: () => {
              const job = errands.find((q) => q.id === p.errand)
              if (job && asks) speak(p.offer!, () => take(job))
              else speak(chatOf(p.id, p.chat))
            },
          })
      })
      if (room) {
        const here = room
        here.spots.forEach((s) =>
          offer(hypot(me.x - X - s.at[0], me.z - Z - s.at[1]), s.r, {
            key: here.id + s.act,
            label: s.label,
            act: () => {
              if (s.act === "out") return enter(null)
              if (along_?.act(s.act)) return
              if (s.act === "up") {
                lookUp = 5
                return toast(
                  "Up top: Resources of Wisconsin, painted by Edwin Blashfield. It’s 34 feet across.",
                )
              }
              if (s.act === "scope")
                return goalNow()?.scope ? reached() : launch("scope")
              if (s.act === "internships")
                return openPanel(sectionOf("internships"))
              if (s.act === "order")
                return speak(people.find((p) => p.id === "keeper")!.chat, () =>
                  sitDown({ door: here.id, name: here.name, trade: "bar" }),
                )
              if (s.act === "buy") {
                if (s.label === "See the menu") {
                  document.exitPointerLock?.()
                  return sitDown({
                    door: here.id,
                    name: here.name,
                    trade: tradeOf(here.id),
                  })
                }
                const [what, bits] = buys[tradeOf(here.id)][0]
                hold(bits)
                flight.sfx("coin")
                return toast(`You got ${what}. It’s on me.`)
              }
              if (s.act.startsWith("cheer:")) {
                flight.sfx("roar")
                wave = 2.4
                return toast(s.act.slice(6))
              }
              if (s.act.startsWith("say:")) {
                flight.sfx("chalk")
                return toast(s.act.slice(4))
              }
              if (s.act.startsWith("play:")) {
                const id = s.act.slice(5)
                {
                  const t = turfOf(id)
                  if (t) return kick(t.of, id)
                  return isSport(id) ? kick(id) : undefined
                }
              }
              if (s.act === "cone") {
                document.exitPointerLock?.()
                return sitDown({
                  door: "babcock",
                  name: here.name,
                  trade: "sweet",
                })
              }
              if (s.act === "coffee") {
                const [what, bits] = buys.coffee[0]
                hold(bits)
                flight.sfx("coin")
                return toast(`You got ${what}. It’s on me.`)
              }
              if (/^(leadership|projects|education|skills|honors)$/.test(s.act))
                return openPanel(sectionOf(s.act))
              toast("Ninety years of wet mittens have dried right here.")
            },
          }),
        )
      } else {
        doors().forEach((r) => {
          const d = hypot(me.x - r.door[0], me.z - r.door[1])
          if (d < 7)
            offer(d, r.shop ? 6 : 6.6, {
              key: r.id,
              label: r.label,
              act: () => enter(r.room()),
            })
        })
        things.forEach((p) => {
          const d = hypot(me.x - p.at[0], me.z - p.at[1])
          if (d < 6 && p.id !== "wall")
            offer(d, 5.4, {
              key: p.id,
              label: p.label!,
              act: () => {
                find(p.id)
                if (p.go === "roam:out-discs") return tee()
                if (p.go?.startsWith("roam:out-")) {
                  const id = p.go.slice(9),
                    t = turfOf(id)
                  if (t) return kick(t.of, id)
                  return isSport(id) ? kick(id) : begin(id as OutingId)
                }
                launch(p.go!)
              },
            })
        })
        plaques.forEach((p) => {
          const d = hypot(me.x - p.at[0], me.z - p.at[1])
          if (d < 6)
            offer(d, 5, {
              key: "tell-" + p.id,
              label:
                "Read about " +
                p.name.replace(/^(The|End) /, (v) => v.toLowerCase()),
              act: () => {
                find(p.id)
                toast(p.tell!)
              },
            })
        })
        flyers.forEach((f, i) => {
          const d = hypot(me.x - f.at[0], me.z - f.at[1])
          if (d < 3.6)
            offer(d, 3.4, {
              key: "flyer-" + i,
              label: "Read the flyer",
              act: () =>
                speak([{ text: f.text }], () => {
                  if (!find("flyer-" + i)) return
                  const n = flyers.filter((_, j) =>
                    seen.has("flyer-" + j),
                  ).length
                  toast(
                    n === flyers.length
                      ? "That’s every flyer in town. You’re officially informed."
                      : `${n} of ${flyers.length} flyers read.`,
                  )
                  if (n === flyers.length) flight.sfx("all")
                }),
            })
        })
        if (!riding)
          steed?.waiting().forEach((v, i) => {
            const d = hypot(me.x - v.x, me.z - v.z)
            offer(d, garage[v.ride].long + 3.4, {
              key: "parked" + i + v.ride,
              label: "Get back on the " + garage[v.ride].name.toLowerCase(),
              act: () => bring(v.ride),
            })
          })
        if (!riding)
          stations.forEach(([x, z], i) => {
            const d = hypot(me.x - x, me.z - z)
            if (d < 5.5)
              offer(d, 5, {
                key: "bike" + i,
                label: "Take a bike",
                act: () => {
                  if (bring("bike")) find("bike-" + i)
                },
              })
          })
        // Any bank, pier or seawall with water in front of it.
        if (!riding && me.pace < 1.5) {
          const u = me.x + me.dx * 4.5,
            w = me.z + me.dz * 4.5
          if (e.height(u, w) < -0.3 && city!.low(u, w) === null)
            offer(1.96, 2, {
              key: "cast",
              label: "Fish here",
              act: () => rideKeys.current?.handy("cast"),
            })
        }
        if (abs(me.x - WALL.x) < 9)
          offer(abs(me.z - WALL.z - 3), 7, {
            key: "wall",
            label: "Paint the wall",
            act: () => launch("mural"),
          })
        yard.notes.forEach((n) => {
          if (hypot(me.x - n.x, me.z - n.z) < 2.6)
            offer(1, 3, {
              key: n.id,
              label: "Read the note",
              act: () => speak([{ who: n.name, text: n.text }]),
            })
        })
      }
      if (city && !game)
        (along_ ??= company(e, city, view.current!, {
          speak,
          take,
          toast,
          launch,
          sound: (s) => flight.sfx(s),
          mark(id, who) {
            const p = pois().find((v) => v.id === id)
            if (!p || errand || outing) return
            lead.current(p)
            toast(`${who} marked ${p.name} on your map. Follow the dots.`)
          },
          leap: (v) => {
            rise = v
            grounded = false
          },
        })).step(
          {
            me,
            facing,
            riding,
            room,
            ground,
            running: errand?.id ?? "",
            busy: !!talk.current || busy() || !!outing || !!spill,
            waving: wave > 0,
            seen: boom > 1.5,
          },
          dt,
          clock,
          offer,
        )
      // Something to hand over lasts until they walk off.
      if (
        gift &&
        performance.now() - giftAt < 40_000 &&
        hypot(me.x - giftSpot[0], me.z - giftSpot[1]) < 7
      ) {
        const g = gift
        nearest = { key: "gift", label: g.label, act: () => launch(g.go) }
      }
      if (!nearest && !room)
        for (const b of boards) {
          if (b.leg === "contact") continue
          const u = me.x - b.at[0],
            v = me.z - b.at[2],
            ahead = u * b.face[0] + v * b.face[1]
          if (
            ahead > -1 &&
            hypot(u, v) < max(9, b.wide * 1.15) &&
            abs(me.y + 2 - b.at[1]) <
              (b.id === "honors" ? 40 : /about|tools/.test(b.id) ? 3.6 : 14)
          )
            nearest = {
              key: b.id,
              label: "Open " + (b.id === "about" ? "About me" : stopName(b.id)),
              act: () => openPanel(sectionOf(b.id)),
            }
        }
      // Nothing to talk to or open at thirty miles an hour.
      if (game || (riding && me.pace > 3)) nearest = null
      if (outing && !room) {
        const out = outing,
          told = out.tick(dt, clock)
        // Nothing else asks for attention while one of these is on.
        nearest = told.button
          ? { key: told.button, label: told.button, act: () => out.press() }
          : null
        // Looks up at something tall the moment it comes into frame, and then
        // leaves the head alone.
        if (!told.button) chin = 0.9
        else if (told.tilt && chin > 0) {
          chin -= dt
          pitch += (-told.tilt - pitch) * min(1, dt * 5)
        }
        if (outing && told.goal !== aiming) aim((aiming = told.goal))
        if (outing && told.to && needle.current && far.current) {
          far.current.textContent =
            Math.round(hypot(told.to[0] - me.x, told.to[1] - me.z)) + " m"
          needle.current.hidden = false
          needle.current.style.rotate =
            (yaw - atan2(told.to[0] - me.x, told.to[1] - me.z)).toFixed(2) +
            "rad"
        }
        const { start, reach, name } = outings[outId ?? "photos"]
        if (outing && hypot(start[0] - me.x, start[1] - me.z) > reach) {
          quit()
          toast(`You wandered off from ${name.toLowerCase()}. It’ll be here.`)
        }
      }
      const was = spot?.key
      spot = nearest as Near | null
      if (spot?.key !== was) face(spot)
      scatter(e, time)
      bodies.forEach((b, k) => {
        if (drawn.has(k)) return
        b.drop()
        bodies.delete(k)
      })
      sketch()
      // The goal: a mark over it, and an arrow that knows the way there.
      const g = goalNow()
      if (g && !talk.current && !between) {
        const here = (g.room ?? "") === (room?.id ?? "")
        let to: [number, number] | null = null
        if (g.grab && here) {
          left = left.filter(([x, z]) => {
            if (hypot(me.x - X - x, me.z - Z - z) > 2.4) return true
            flight.sfx("pennies")
            return false
          })
          if (!left.length) reached()
          else to = left[0]
        } else if (g.at) to = g.at
        const aimAt = !to
          ? null
          : here
            ? ([X + to[0], Z + to[1]] as const)
            : room
              ? ([
                  X + room.spots.find((s) => s.act === "out")!.at[0],
                  Z + room.spots.find((s) => s.act === "out")!.at[1],
                ] as const)
              : g.room
                ? doorOf(g.room)!.door
                : ([to[0], to[1]] as const)
        const shown = g.grab && here ? left : aimAt ? [aimAt] : []
        shown.forEach((s, i) => {
          const x = g.grab && here ? X + s[0] : s[0],
            z = g.grab && here ? Z + s[1] : s[1]
          pins[i] ??= e.make(mark)
          pins[i].show(true)
          pins[i].at(
            x,
            (room ? Y : (city?.low(x, z) ?? me.y)) +
              (g.grab ? 1 : 3.6) +
              sin(time * 3 + i) * 0.3,
            z,
            time * 1.4,
            0,
            0,
            g.grab ? 1 : 2.2,
          )
        })
        pins.slice(shown.length).forEach((p) => p.show(false))
        if (aimAt) {
          const d = hypot(aimAt[0] - me.x, aimAt[1] - me.z)
          if (far.current) far.current.textContent = Math.round(d) + " m"
          if (needle.current) {
            needle.current.hidden = false
            needle.current.style.rotate =
              (yaw - atan2(aimAt[0] - me.x, aimAt[1] - me.z)).toFixed(2) + "rad"
          }
          if (
            here &&
            g.at &&
            !g.scope &&
            d < (g.reach ?? 5) &&
            // Not from the floor above.
            (room || abs((city?.low(g.at[0], g.at[1]) ?? me.y) - me.y) < 4)
          )
            reached()
        } else {
          if (far.current) far.current.textContent = ""
          if (needle.current) needle.current.hidden = true
        }
        if (!aimed && aimAt && !room && !g.grab)
          guide([aimAt[0], aimAt[1]], g.name)
      }
      if (aimed && !room) {
        const d = hypot(aimed.at[0] - me.x, aimed.at[1] - me.z)
        guide(aimed.stand ?? aimed.at, aimed.id)
        if (!g || talk.current) {
          if (far.current) far.current.textContent = Math.round(d) + " m"
          if (needle.current) {
            const p = trail[min(trail.length - 1, along + 5)] ?? [
              aimed.at[0],
              0,
              aimed.at[1],
            ]
            needle.current.hidden = false
            needle.current.style.rotate =
              (yaw - atan2(p[0] - me.x, p[2] - me.z)).toFixed(2) + "rad"
          }
        }
        if (
          d < 7 ||
          (aimed.stand &&
            hypot(aimed.stand[0] - me.x, aimed.stand[1] - me.z) < 5)
        ) {
          toast("You’re here. " + aimed.name)
          find(aimed.id)
          lead.current(null)
        }
      } else if (!g) wants = ""
      lay(time)
      if (lookUp > 0) {
        lookUp -= dt
        pitch += ((lookUp > 0.8 ? -1.15 : 0.1) - pitch) * min(1, dt * 2)
      }
    }
    let edge = 0,
      sprint = 0
    const stand = (e: Event) => {
      document.exitPointerLock?.()
      sitDown((e as CustomEvent<Counter>).detail)
    }
    addEventListener(COUNTER, stand)
    serve.current = (b) => {
      hold(b)
      flight.sfx("coin")
    }
    const hold = (bits: Bit[]) => {
      carried?.drop()
      carried = engine?.make(bits) ?? null
      carriedAt = performance.now() / 1000
    }
    // Keeps the way up to date, without working it out every frame.
    const guide = (to: [number, number], id: string) => {
      const p = trail[along]
      if (p && hypot(p[0] - me.x, p[2] - me.z) > 26) lost++
      else lost = 0
      if (wants === id && lost < 40) return
      wants = id
      lost = 0
      plot(to)
    }
    // Lights along the ground, from here on.
    const lay = (time: number) => {
      if (!engine) return
      dots ??= engine.swarm(64)
      let n = 0
      if (trail.length && !room && wants) {
        // The nearest point a little way ahead is where they've got to.
        let best = along,
          d = 1e9
        for (let i = along; i < min(trail.length, along + 40); i++) {
          const e = hypot(trail[i][0] - me.x, trail[i][2] - me.z)
          if (e < d) {
            d = e
            best = i
          }
        }
        along = best
        for (let i = along + 1; i < min(trail.length, along + 34); i++) {
          const [x, y, z] = trail[i],
            on = (i * 0.5 - time * 5) % 6,
            hot = on < 0 ? on + 6 : on
          dots.set(
            n++,
            x,
            y + 0.16,
            z,
            hot < 1.2 ? 0.46 : 0.28,
            hot < 1.2 ? 0xffffff : 0xffd04a,
            1,
          )
        }
      }
      dots.draw(n)
    }
    // Chairs, bike racks and marks over doors, only the ones close by.
    const scatter = (e: Engine, time: number) => {
      const near = new Set<string>(),
        put = (
          id: string,
          bits: Bit[],
          x: number,
          y: number,
          z: number,
          turn = 0,
          size = 1,
        ) => {
          near.add(id)
          let p = props.get(id)
          if (!p) props.set(id, (p = e.make(bits)))
          p.at(x, y, z, turn, 0, 0, size)
        }
      if (!room && city) {
        const g = city
        strays.forEach(([at], i) => {
          const id = "chair-" + i,
            far = hypot(at[0] - me.x, at[1] - me.z)
          if (seen.has(id) || far > 110) return
          const [x, y, z] = settle(id, at, g)
          put(
            id,
            chair(tones[i % 3]),
            x,
            y + 0.1 + sin(time * 2 + i) * 0.1,
            z,
            time * 0.8,
            1.15,
          )
          if (hypot(x - me.x, z - me.z) < 2.4) {
            const n = chairs() + 1,
              won = wardrobe.find(
                (o) => o.need?.[0] === "chairs" && o.need[1] === n,
              )
            find(
              id,
              `Chair ${n} of ${strays.length}.` +
                (won ? ` New outfit: ${won.name}. It’s in the wardrobe.` : ""),
            )
            if (won) flight.sfx("all")
          }
        })
        const loose = dropped()
        loose.spots.forEach((at, i) => {
          if (loose.got.has(i) || hypot(at[0] - me.x, at[1] - me.z) > 90) return
          const id = "curd-" + i,
            [x, y, z] = settle(id, at, g)
          put(id, curd, x, y + 0.7 + sin(time * 2.6 + i) * 0.14, z, time * 1.7)
          if (hypot(x - me.x, z - me.z) > 1.9 || abs(y - me.y) > 3) return
          const n = pocket(i)
          flight.sfx("coin")
          earn(
            "loose",
            PAY,
            n === loose.spots.length
              ? "Every curd in town"
              : `Loose curd, ${n} of ${loose.spots.length} today`,
          )
        })
        stations.forEach((at, i) => {
          if (hypot(at[0] - me.x, at[1] - me.z) > 120) return
          const [x, y, z] = settle("bike-" + i, at, g)
          put("bike-" + i, rack, x, y, z, i % 2 ? 0.4 : PI / 2)
        })
        // Marks over the nearest doors.
        doors().forEach((d) => {
          const far = hypot(d.door[0] - me.x, d.door[1] - me.z)
          if (far > (d.shop ? 26 : 90) || far < 1) return
          const [x, y, z] = settle(d.id, d.door, g)
          put(
            "d" + d.id,
            doorMark,
            x,
            y + 3.5 + sin(time * 2.4 + x) * 0.12,
            z,
            atan2(me.x - x, me.z - z),
            d.shop ? 0.72 : 1.15,
          )
        })
        things.forEach((p) => {
          const far = hypot(p.at[0] - me.x, p.at[1] - me.z)
          // Not while something is on already, and not edge-on overhead.
          if (outing || game || far > 90 || far < 1.2) return
          const [x, y, z] = settle(p.id, p.at, g)
          put(
            "t" + p.id,
            playMark,
            x,
            y + 3.1 + sin(time * 2.4 + x) * 0.12,
            z,
            atan2(me.x - x, me.z - z),
            1.15,
          )
          // The ones with a pitch of their own have a sign up, too.
          const id = p.id.slice(4)
          if (!isSport(id)) return
          const { see, name, sign } = pastimes[id],
            back = atan2(x - see[0], z - see[1]),
            u = x + cos(back) * 2.6,
            v = z - sin(back) * 2.6,
            key = "sign-" + id
          near.add(key)
          let post = props.get(key)
          if (!post) props.set(key, (post = signpost(e, name, sign)))
          post.at(u, g.low(u, v) ?? y, v, back)
        })
      }
      props.forEach((p, k) => {
        if (near.has(k)) return
        p.drop()
        props.delete(k)
      })
    }
    // The nearest bit of floor to somewhere, worked out once.
    const settled = new Map<string, [number, number, number]>()
    const settle = (id: string, [x, z]: [number, number], g: Ground) => {
      let at = settled.get(id)
      if (at) return at
      at = [x, me.y, z]
      search: for (let r = 0; r < 12; r += 0.5)
        for (let a = 0; a < 6.2; a += 0.5) {
          const u = x + cos(a) * r,
            v = z + sin(a) * r,
            h = g.low(u, v)
          if (h !== null) {
            at = [u, h, v]
            break search
          }
        }
      settled.set(id, at)
      return at
    }
    // The little map: it turns so that ahead is always up.
    let sketched = 0
    const sketch = () => {
      const el = chart.current,
        time = performance.now()
      if (!el || room || time - sketched < 45) return
      sketched = time
      const g = goalNow()
      drawMini(el, {
        x: me.x,
        z: me.z,
        yaw,
        cops: riding ? engine?.law.law.cops : undefined,
        zoom: riding ? 0.72 : 1.05,
        line: line ? trail : undefined,
        from: along,
        pois: spots,
        dots: town.others.map((o) => ({ x: o.x, z: o.z, ink: "#a9d8ff" })),
        to: aimed?.at ?? (g?.room ? doorOf(g.room)?.door : g?.at),
      })
    }
    // The day starts in last year's bed.
    let waiting = start
    const wakeUp = () => {
      const bed = places.find((p) => p.name.includes("201"))!
      land(bed.at[0], bed.at[1], bed.y)
      turn(...bed.see)
      take(day)
      speak([
        { text: "Swenson House, room 201. Last year." },
        {
          text: "It’s 8:41. You have a demo, a job, sixty roommates and a football game. Out the door, down the hall, then down the stairs.",
        },
      ])
    }
    const keys = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || busy()) return held.clear()
      if ((e.target as HTMLElement).closest?.("input,textarea")) return
      const k = e.key.toLowerCase()
      if (asked.current) {
        if (k === "escape" || k === "m") {
          e.preventDefault()
          open(false)
        }
        return
      }
      if (match) {
        if (k === "escape") return leaveSport()
        // The card at the end has buttons of its own.
        if (cardUp.current || cardOn.current) return
        if (/^[1-9]$/.test(k) && !e.repeat) return choice.current(+k - 1)
        if (specOf(match.id).more && (k === "q" || k === "shift")) {
          if (k === "shift") match.hands.fast = true
          else if (!e.repeat) match.hands.away++
          return
        }
        const hand = handOf(k)
        if (hand) {
          e.preventDefault()
          if (!e.repeat) thumbs.current(hand, true)
        } else if (/^(w|a|s|d|arrow(up|down|left|right))$/.test(k)) {
          held.add(k)
          e.preventDefault()
        }
        return
      }
      if (k === "escape" && riding) return dismount.current()
      if (k === "escape") return out.current()
      if (k === "m" && !talk.current) {
        document.exitPointerLock?.()
        return open(true)
      }
      if (k === "b" || k === "g") {
        // Held down, it is whatever they had last.
        if (!e.repeat) keyed = performance.now()
        else if (keyed && performance.now() - keyed > 380) {
          keyed = 0
          rideKeys.current?.quick()
        }
        return
      }
      if (k === "f") return dismount.current()
      if (riding && steed) {
        if (k === "v") return steed.view()
        if (k === "h") return steed.honk()
        if (steed.on?.spec.wet && (k === "x" || k === "t"))
          return rideKeys.current?.handy(k === "x" ? "plunge" : "cast")
        if (k === "c" && steed.on?.ride === "swim" && !e.repeat)
          return rideKeys.current?.handy("plunge")
        if (k === "r") return steed.rescue()
        if (k === " " || k === "c" || k === "shift") {
          if ((e.target as HTMLElement).closest?.("button") && k === " ")
            (e.target as HTMLElement).blur()
          held.add(k)
          return e.preventDefault()
        }
      }
      // Out of anywhere, by hand.
      if (k === "r" && !talk.current && !spill && ground) {
        const back = me.safe.pop()
        land(back?.[0] ?? me.x, back?.[2] ?? me.z, back?.[1] ?? me.y)
        flight.sfx("swish")
        return
      }
      if (k === "q") return void (wave = 1.6)
      if (talk.current && /^[1-4]$/.test(k))
        return answer.current(Number(k) - 1)
      if (k === "e" || (k === "enter" && e.target === document.body))
        return act.current()
      if (k === " ") {
        if ((e.target as HTMLElement).closest?.("button") && !talk.current)
          return
        e.preventDefault()
        return hop.current()
      }
      if (/^(w|a|s|d|shift|arrow(up|down|left|right))$/.test(k)) {
        held.add(k)
        tell(false)
        e.preventDefault()
      }
    }
    const lift = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(),
        hand = match && handOf(k)
      held.delete(k)
      if (match && k === "shift") match.hands.fast = false
      if (/^[1-9]$/.test(k)) choice.current(+k - 1, false)
      if ((k === "b" || k === "g") && keyed) {
        keyed = 0
        if (!busy() && !match) rideKeys.current?.choose()
      }
      if (hand) thumbs.current(hand, false)
    }
    const letGo = () => {
      thumbs.current("main", false)
      thumbs.current("second", false)
    }
    const drop = () => {
      held.clear()
      letGo()
    }
    // One finger or the mouse on the picture turns the head. The pad is the feet.
    const eye = view.current!,
      thumb = pad.current!,
      grip = { look: -1, x: 0, y: 0, feet: -1 }
    let grabs = !!eye.requestPointerLock
    let keyed = 0
    // Off whatever they are on, or onto whatever they had last.
    dismount.current = () => {
      if (talk.current || busy()) return
      offerRides(null)
      if (riding) steed?.off()
      else if (!room && !roofed(me.x, me.z)) bring(lastRide())
    }
    rideKeys.current = {
      held,
      choose() {
        if (room || talk.current || game || spill || !city || !engine) return
        document.exitPointerLock?.()
        held.clear()
        flight.sfx("open")
        offerRides({
          wet:
            !!steed?.on?.spec.wet ||
            !!slip(bed(engine), city, me.x, me.z, 1.7, 0.6),
        })
      },
      quick: () => dismount.current(),
      pick(r) {
        offerRides(null)
        if (steed?.on?.ride !== r) bring(r)
      },
      view: () => steed?.view(),
      honk: () => steed?.honk(),
      handy(what) {
        if (room || talk.current || game || spill || !city || !engine) return
        if (what === "plunge" && engine.height(me.x, me.z) > -0.9)
          return toast("Too shallow. Go out a little.")
        if (me.pace > 6 && steed?.on?.ride !== "swim")
          return toast("Slow down first.")
        kick(what)
      },
    }
    const down = (e: PointerEvent) => {
      if (grip.look >= 0) return
      if (match && e.pointerType === "mouse") {
        const aims = specOf(match.id).mouse && !cardUp.current
        if (document.pointerLockElement || !aims || !grabs) {
          if (e.button === 0) thumbs.current("main", true)
          else thumbs.current("second", true)
          if (document.pointerLockElement || !aims) return
        }
      }
      if (e.pointerType === "mouse" && !document.pointerLockElement && grabs) {
        try {
          const p = eye.requestPointerLock() as unknown
          if (p instanceof Promise) p.catch(() => (grabs = false))
          tell(false)
          return
        } catch {
          grabs = false
        }
      }
      if (document.pointerLockElement) return act.current()
      grip.look = e.pointerId
      grip.x = e.clientX
      grip.y = e.clientY
      eye.setPointerCapture(e.pointerId)
    }
    let took = 0
    const gotIt = () => {
      took = performance.now()
      eye.dataset.held = String(!!document.pointerLockElement)
    }
    const drag = (e: PointerEvent) => {
      if (document.pointerLockElement) {
        if (e.timeStamp - took < 60 || abs(e.movementX) > 260) return
        if (match) {
          match.hands.dx += e.movementX / innerHeight
          match.hands.dy += e.movementY / innerHeight
          return
        }
        if (riding) return steed?.drag(e.movementX * 0.5)
        yaw -= e.movementX * 0.0026
        pitch = min(0.95, max(-0.6, pitch + e.movementY * 0.0021))
        return
      }
      if (e.pointerId !== grip.look) return
      if (match) {
        match.hands.dx += (e.clientX - grip.x) / innerHeight
        match.hands.dy += (e.clientY - grip.y) / innerHeight
        grip.x = e.clientX
        grip.y = e.clientY
        return
      }
      if (riding) {
        steed?.drag(e.clientX - grip.x)
        grip.x = e.clientX
        grip.y = e.clientY
        return
      }
      const slow = e.pointerType === "mouse" ? 0.0042 : 0.0064
      yaw -= (e.clientX - grip.x) * slow
      pitch = min(0.95, max(-0.5, pitch + (e.clientY - grip.y) * slow * 0.7))
      grip.x = e.clientX
      grip.y = e.clientY
    }
    const up = (e: PointerEvent) => {
      if (match && e.pointerType === "mouse") letGo()
      if (e.pointerId === grip.look) grip.look = -1
    }
    const feet = (e: PointerEvent) => {
      if (e.type === "pointerdown") {
        grip.feet = e.pointerId
        thumb.setPointerCapture(e.pointerId)
        tell(false)
      }
      if (e.pointerId !== grip.feet) return
      const done = e.type === "pointerup" || e.type === "pointercancel",
        r = thumb.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5,
        far = max(1, hypot(x, y) / 0.34)
      stick.x = done ? 0 : x / far / 0.34
      stick.y = done ? 0 : -y / far / 0.34
      if (done) grip.feet = -1
      knob.current!.style.translate =
        (stick.x * 34).toFixed(1) + "% " + (-stick.y * 34).toFixed(1) + "%"
    }
    document.addEventListener("pointerlockchange", gotIt)
    eye.addEventListener("pointerdown", down)
    eye.addEventListener("pointermove", drag)
    eye.addEventListener("pointerup", up)
    eye.addEventListener("pointercancel", up)
    const steps = ["pointerdown", "pointermove", "pointerup", "pointercancel"]
    steps.forEach((s) => thumb.addEventListener(s, feet as EventListener))
    addEventListener("keydown", keys)
    addEventListener("keyup", lift)
    addEventListener("blur", drop)
    flight.tracks.add(track)
    void Promise.all([loadGround(), flight.ready()])
      .then(([g]) => {
        if (!alive) return
        // Steps and floors from the map, the lie of the hill from the city.
        ground = city = smoothed(g, (x, z) => engine?.foot(x, z) ?? NaN)
        const asked = /^walk_(-?\d+)_(-?\d+)_(-?\d+)_(-?\d+)$/.exec(
            new URLSearchParams(location.search).get("spot") ?? "",
          ),
          from = asked && !used,
          spot_ = (asked ?? []).slice(1).map(Number),
          put = town.put
        used = true
        town.put = null
        if (put && land(put.x, put.z, put.y))
          turn(me.x + sin(put.yaw), me.z + cos(put.yaw))
        // A link to somewhere nobody can stand is no use, so it's ignored.
        else if (
          from &&
          (land(spot_[0] / 10, spot_[1] / 10, spot_[2] / 10 + 0.5) ||
            land(spot_[0] / 10, spot_[1] / 10))
        )
          turn(me.x + sin(spot_[3] / 100), me.z + cos(spot_[3] / 100))
        else {
          // Steps off wherever the ride happens to be.
          const ride = boards.find((b) => b.leg === back.leg) && back.p > 0.02
          const start = ride ? aboard(back) : null
          if (!start || !land(start[0], start[1])) {
            // Not everybody on the same paving stone.
            const x = -186 - Math.random() * 16
            land(x, stateLine(x) + (Math.random() - 0.5) * 8)
          }
          if (start && hypot(start[0] - me.x, start[1] - me.z) < 40)
            turn(start[2], start[3])
          else turn(-420, stateLine(-420))
        }
        me.y = high = me.y
        flight.free = {
          eye: [me.x, me.y + 3, me.z],
          look: [me.x + sin(yaw), me.y + 3, me.z + cos(yaw)],
          fov: 46,
          room: false,
        }
        flight.wake()
        // The map can beat the city here on a first visit.
        const up = () => {
          if (!alive) return
          if (html.dataset.flight === "on" && (engine || !put?.room)) {
            // Back indoors, if that's where they left from.
            const was = put?.room,
              door = was && doorOf(was.id)
            if (was && door) {
              enter(door.room())
              land(was.x, was.z, placeOf(room)[1] + 1.2)
              turn(me.x + sin(was.yaw), me.z + cos(was.yaw))
            }
            return set("ready")
          }
          if (html.dataset.flight === "off") return out.current()
          setTimeout(up, 100)
        }
        up()
      })
      .catch(() => alive && set("failed"))
    return () => {
      alive = false
      if (document.pointerLockElement) document.exitPointerLock()
      document.removeEventListener("pointerlockchange", gotIt)
      flight.free = null
      removeEventListener(EVENT, restyle)
      removeEventListener("roammap", spread)
      removeEventListener("roamride", fetched)
      removeEventListener(COUNTER, stand)
      wake?.drop()
      prints?.drop()
      along_?.drop()
      badger?.drop()
      town.me = null
      engine?.crossing(null)
      mess?.drop()
      town.solid.clear()
      body?.drop()
      steed?.drop()
      rideKeys.current = null
      offerRides(null)
      want(0)
      hear("")
      cry("")
      write(null)
      dots?.drop()
      carried?.drop()
      bodies.forEach((b) => b.drop())
      props.forEach((p) => p.drop())
      outing?.drop()
      if (match) game?.drop()
      match = null
      thawed?.()
      field(null)
      card(null)
      furniture.forEach((p) => p.drop())
      order("")
      head(null)
      indoors(false)
      saddle(null)
      town.extra = []
      town.indoors = false
      talk.current = null
      clearTimeout(fade)
      pins.concat(Array.from(flags.values())).forEach((p) => p.drop())
      say(null)
      aim("")
      toastUp("")
      face(null)
      name("")
      delete html.dataset.roam
      flight.tracks.delete(track)
      removeEventListener("keydown", keys)
      removeEventListener("keyup", lift)
      removeEventListener("blur", drop)
      eye.removeEventListener("pointerdown", down)
      eye.removeEventListener("pointermove", drag)
      eye.removeEventListener("pointerup", up)
      eye.removeEventListener("pointercancel", up)
      steps.forEach((s) => thumb.removeEventListener(s, feet as EventListener))
      set("")
      // The ride is where it was left.
      if (back.leg !== "home")
        scrollTo({ top: flight.whereAt(back.leg, back.p), behavior: "instant" })
      flight.wake()
    }
  }, [on, start])
  if (!on) return null
  const strayed = strays.filter((_, i) => found.has("chair-" + i)).length
  return (
    <div className="roam" role="application" aria-label="Walk around Madison">
      <div className="roamView" ref={view} />
      <p className="roamPlace" aria-live="polite">
        <MapPin size={20} />
        {state === "loading"
          ? "Lacing up. The city is still loading"
          : state === "failed"
            ? "The map didn’t load. Try again in a minute"
            : where || "Madison"}
      </p>
      <div className="roamTop">
        <button onClick={leave} aria-label="Leave free roam">
          <X size={20} /> <span>Leave</span>
        </button>
        <PackKey />
        {!playing && <Moves />}
      </div>
      {playing && (
        <SportHud
          key={playing}
          spec={specOf(playing)}
          shown={shown.current}
          end={ended}
          press={(which, on) => thumbs.current(which, on)}
          stop={() => sit.current()}
          again={() => again.current()}
          turf={turf}
          shift={(key) => shift.current(key)}
          choose={(n, on) => choice.current(n, on)}
          wait={(on) => (cardOn.current = on)}
        />
      )}
      {!playing && <Finding />}
      {!playing && <Spotted />}
      {!playing && <PickedCard />}
      {counter && (
        <Order
          at={counter}
          close={() => sitDown(null)}
          took={(b) => serve.current(b)}
        />
      )}
      {!inside_ && state === "ready" && !playing && (
        <button
          className="miniMap"
          onClick={() => {
            document.exitPointerLock?.()
            open(true)
          }}
          aria-label="Open the map"
        >
          <canvas ref={chart} aria-hidden />
          <span>
            <kbd>M</kbd> Map
          </span>
        </button>
      )}
      {list && (
        <CityMap
          told={tellMap}
          found={found}
          target={target}
          walk={(p) => lead.current(p)}
          jump={(p) => jump.current(p)}
          play={(p) => {
            open(false)
            keep(found.add(p.id))
            launch(p.go!)
          }}
          clear={() => lead.current(null)}
          close={() => open(false)}
        >
          <section>
            <h3>
              Errands, {done.filter((d) => !/^(day$|favor-)/.test(d)).length} of{" "}
              {errands.length}
            </h3>
            <ul>
              <li>
                <button
                  onClick={() => {
                    open(false)
                    launch("roam:day")
                  }}
                >
                  <b>A day at UW</b>
                  <span>
                    {done.includes("day") ? <Check size={18} /> : "Start"}
                  </span>
                </button>
              </li>
              {errands.map((q) => {
                const p = people.find((p) => p.errand === q.id)!
                return (
                  <li key={q.id}>
                    <button
                      onClick={() => {
                        const at = pois().find((v) => v.id === "who-" + p.id)
                        if (at) lead.current(at)
                      }}
                    >
                      <b>{q.name}</b>
                      <span>
                        {done.includes(q.id) ? (
                          <Check size={18} />
                        ) : (
                          "Find " + p.name.split(",")[0]
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
          <section>
            <h3>
              Stray Terrace chairs, {strayed} of {strays.length}
            </h3>
            <p>
              Twelve sunburst chairs wandered off. Walk into one to pick it up.
            </p>
            <ul>
              {strays.map(([, where], i) => (
                <li key={where}>
                  <p>
                    <b>{where}</b>
                    <span>
                      {found.has("chair-" + i) ? (
                        <Check size={18} />
                      ) : (
                        "Missing"
                      )}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3>You</h3>
            <div className="roamLooks">
              <button onClick={() => launch("wear")}>Open the wardrobe</button>
            </div>
          </section>
        </CityMap>
      )}
      {near && !list && !said && !over && !task && !picking && (
        <button className="roamOpen" onClick={() => act.current()}>
          <kbd>E</kbd> {near.label}
        </button>
      )}
      {task && !said && (
        <button className="roamOpen" onClick={() => act.current()}>
          <kbd>E</kbd> {task}
        </button>
      )}
      {!inside_ &&
        state === "ready" &&
        !said &&
        !list &&
        !riding_ &&
        !picking &&
        !playing && (
          <button
            className="roamOff"
            aria-expanded={!!picking}
            // A tap opens the row. Holding it down is whatever they had last.
            onPointerDown={() => {
              clearTimeout(pressing.current)
              pressing.current = window.setTimeout(() => {
                pressing.current = -1
                rideKeys.current?.quick()
              }, 420)
            }}
            onPointerLeave={() => {
              if (pressing.current > 0) clearTimeout(pressing.current)
            }}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
              const held = pressing.current === -1
              clearTimeout(pressing.current)
              pressing.current = 0
              if (!held) rideKeys.current?.choose()
            }}
          >
            <kbd>B</kbd> Ride
          </button>
        )}
      {riding_ && !said && !list && !picking && rideKeys.current && (
        <RideHud
          key={riding_.ride}
          ride={riding_.ride}
          look={riding_.look}
          gauge={gauge}
          held={rideKeys.current.held}
          act={{
            off: () => dismount.current(),
            swap: () => rideKeys.current?.choose(),
            view: () => rideKeys.current?.view(),
            honk: () => rideKeys.current?.honk(),
            handy: (w) => rideKeys.current?.handy(w),
          }}
        />
      )}
      {picking && !said && !list && (
        <Valet
          now={riding_?.ride ?? null}
          wet={picking.wet}
          pick={(r) => rideKeys.current?.pick(r)}
          off={() => dismount.current()}
          shop={(r) => {
            offerRides(null)
            launch("shop:" + (r ?? ""))
          }}
          close={() => offerRides(null)}
        />
      )}
      {riding_ && <Wanted stars={stars} line={ticket ? "" : heard} />}
      {ticket && <TicketCard ticket={ticket} close={() => write(null)} />}
      {riding_ && word && (
        <p className="callout medium" key={word}>
          {word}
        </p>
      )}
      {!goal && target && !said && !inside_ && (
        <p className="goal" role="status">
          <i ref={needle} hidden aria-hidden>
            ↑
          </i>
          <b>{target.name}</b>
          <span ref={far} />
        </p>
      )}
      {goal && !said && (
        <p className="goal" role="status">
          <i ref={needle} hidden aria-hidden>
            ↑
          </i>
          <b>{goal}</b>
          <span ref={far} />
        </p>
      )}
      {note && !said && (
        <p className="toast" role="status">
          {note}
        </p>
      )}
      {said && (
        <div className="speech" role="dialog" aria-label="Conversation">
          {said.lines[said.i].who && <b>{said.lines[said.i].who}</b>}
          <p aria-live="polite">{said.reply ?? said.lines[said.i].text}</p>
          {said.lines[said.i].ask && !said.reply ? (
            <div className="answers">
              {said.lines[said.i].ask!.map((a, i) => (
                <button key={a.say} onClick={() => answer.current(i)}>
                  <kbd>{i + 1}</kbd>
                  {a.say}
                </button>
              ))}
            </div>
          ) : (
            <button className="main" autoFocus onClick={() => act.current()}>
              {said.reply
                ? "Try again"
                : said.i < said.lines.length - 1
                  ? "Next"
                  : "Okay"}
            </button>
          )}
        </div>
      )}
      {over && (
        <div className="finale" role="status">
          <b>That’s a day.</b>
          <p>Everything I built in it is on this site, with the details.</p>
          <div className="resultKeys">
            <a className="main" href={resume} target="_blank" rel="noreferrer">
              Open resume
            </a>
            <a href="mailto:cfurby@wisc.edu">Email me</a>
          </div>
          <div className="resultKeys">
            <button onClick={() => end(false)}>Keep walking</button>
          </div>
        </div>
      )}
      {hint &&
        !playing &&
        state === "ready" &&
        !list &&
        !said &&
        !goal &&
        !over && (
          <p className="roamHint">
            <span className="forKeys">
              WASD to walk, Shift to run, Space to jump. Click to look around
              with the mouse. M is the map, B brings out a ride.
            </span>
            <span className="forThumbs">
              Left thumb walks. Drag anywhere else to look. Tap the map to open
              it.
            </span>
          </p>
        )}
      <div className="roamPad" ref={pad} aria-hidden>
        <i ref={knob} />
      </div>
      {!riding_ && (
        <button className="roamJump" onClick={() => hop.current()}>
          Jump
        </button>
      )}
    </div>
  )
}
let used = false
const stopName = (id: string) =>
  ({
    internships: "internships",
    jobs: "jobs",
    projects: "projects",
    honors: "honors",
    leadership: "leadership",
    education: "education",
    tools: "live tools",
    skills: "skills",
  })[id] ?? id
// Where the ride is, on the ground, and what it is facing.
function aboard(at: { leg: string }) {
  const here = flight.eye()
  return here && at.leg !== "contact" ? here : null
}
