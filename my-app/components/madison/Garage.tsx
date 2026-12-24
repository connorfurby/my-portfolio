"use client"
import { useEffect, useRef, useState } from "react"
import type { Bit, Prop } from "./engine"
import { pois, way } from "./atlas"
import { count } from "./count"
import { flight } from "./flight"
import { stateLine } from "./mall"
import { drawMini } from "./minimap"
import * as m from "./models"
import { useStage } from "./stage"
import { overhang } from "./tops"
import Stage from "./StageFrame"
import { doors } from "./interiors"
import { courses, garage, type Course, type Ride } from "./rides"
import { won } from "./best"
import { earn, pay } from "./purse"
import {
  builds,
  dress,
  isStock,
  plume,
  tuned,
  TUNED,
  unlocked,
  cost,
} from "./tuning"
import type { SoundName } from "./sound"
import { current } from "./themes"
import { town } from "./town"
import { crashes } from "./crash"
import { perch, smoothed } from "./underfoot"
import {
  fits,
  overlap,
  ride as bounce,
  roll,
  sprung,
  type Rolling,
} from "./wheels"
import { loadGround, type Ground } from "./walk"
import { EVENT, mine, seated } from "./wardrobe"

// Vehicles with a bit of weight to them, four timed courses, and the last ten
// people who ran each one to race against.
const { sin, cos, abs, min, max, hypot, atan2, PI, exp, floor } = Math
// How heavy each one is, next to a car's 1.5.
const mass: Record<Ride, number> = {
  moped: 0.4,
  bike: 0.25,
  boat: 1,
  cruiser: 1.5,
  zamboni: 4,
  plow: 5,
  bus: 7,
  racer: 1.4,
  pickup: 2.2,
  cab: 1.6,
  engine: 6,
  kart: 0.5,
  monster: 5,
  wedge: 1.6,
  hover: 1.2,
}
// Where the driver sits, and the colour that a new paint job changes.
const seats: Partial<Record<Ride, [number, number, number, boolean?]>> = {
  moped: [0, 1.15, -0.4, true],
  bike: [0, 1.5, -0.2, true],
  boat: [0, 0.95, -1.7],
  zamboni: [0, 2.4, -1.2],
  cruiser: [-0.4, 1.16, -0.45],
  kart: [0, 0.66, -0.35],
}
// Curds and where they go. `at` is a door or the front of somewhere known.
const LONG = 80
type Drop = { name: string; at: [number, number] }
type P2 = [number, number]
// Whoever else is on the line.
const rivals = [
  { name: "Dee", ink: 0x4a90e2, css: "#6fb0ff" },
  { name: "Theo", ink: 0x7ec850, css: "#9fe070" },
  { name: "Maya", ink: 0xff9a4a, css: "#ffb070" },
  { name: "Ro", ink: 0x8f6bd8, css: "#b896ff" },
]
const cheese: Bit[] = [
  [0, 0, 0, 1.1, 0.5, 0.36, 0xffd04a, 0.6],
  [0.12, 0, 0.3, 0.86, 0.5, 0.3, 0xffd04a, 0.6],
  [0.26, 0, 0.56, 0.58, 0.5, 0.26, 0xffd04a, 0.6],
  [0.4, 0, 0.8, 0.3, 0.5, 0.24, 0xffd04a, 0.6],
  [-0.2, 0.2, -0.19, 0.22, 0.2, 0.04, 0xe09a2a, 0.4],
  [0.24, 0.08, -0.19, 0.16, 0.16, 0.04, 0xe09a2a, 0.4],
]
const nth = (n: number) => n + (["th", "st", "nd", "rd"][n] ?? "th")
type Run = { name: string; time: number; path: string; day?: string }
type Book = Record<string, { last: Run[]; best: Omit<Run, "path">[] }>
// A run is a spot five times a second, written as steps from the one before.
const pack = (p: number[][]) => {
  let a = 0,
    b = 0,
    c = 0
  return p
    .map(([x, z, yaw]) => {
      const u = Math.round(x * 5),
        v = Math.round(z * 5),
        w = Math.round(yaw * 40),
        s = [u - a, v - b, w - c].map((n) => n.toString(36)).join(",")
      a = u
      b = v
      c = w
      return s
    })
    .join("z.")
}
const unpack = (s: string) => {
  let a = 0,
    b = 0,
    c = 0
  return s.split("z.").map((row) => {
    const [u, v, w] = row.split(",").map((n) => parseInt(n, 36) || 0)
    return [(a += u) / 5, (b += v) / 5, (c += w) / 40]
  })
}
const clock = (t: number) =>
  floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0")
const best = (id: string): Run | null => {
  try {
    return JSON.parse(localStorage.getItem("madison-run-" + id) ?? "null")
  } catch {
    return null
  }
}
export default function Drive({
  start,
  leave,
  walk,
}: {
  start: string
  leave: () => void
  walk: () => void
}) {
  const [ride, pick] = useState<Ride>("moped"),
    [course, race] = useState<Course | null>(null),
    [round, again] = useState(0),
    [at, pass] = useState(0),
    [call, shout] = useState(""),
    [end, finish] = useState<{
      time: number
      was: number
      place: number
    } | null>(null),
    [book, open] = useState<Book>({}),
    [name, sign] = useState(""),
    [sent, post] = useState<"" | "sending" | "sent" | string>(""),
    [menu, list] = useState(false),
    [place, rank] = useState(0),
    [tip_, nag] = useState(""),
    [curds, run] = useState(false),
    [order, tell] = useState<{ to: string; full: boolean } | null>(null),
    [tally, sum] = useState<{ n: number; cash: number; best: number } | null>(
      null,
    ),
    // How badly the police want a word, and what came of it.
    [stars, want_] = useState(0),
    [ticket, write] = useState<{
      said: string
      fine: number
      paid: number
      stars: number
    } | null>(null),
    // Whether to leave the good parts in the shop, for the shared board.
    [plain, stock] = useState(false),
    purse = useRef<HTMLElement>(null),
    chart = useRef<HTMLCanvasElement>(null),
    back = useRef(() => {}),
    clockFace = useRef<HTMLElement>(null),
    dial = useRef<HTMLSpanElement>(null),
    needle = useRef<HTMLElement>(null),
    boostBar = useRef<HTMLElement>(null)
  const last = useRef<number[][]>([]),
    ground = useRef<Ground | null>(null),
    parts = useRef({ ride, course, book, curds, plain })
  parts.current = { ride, course, book, curds, plain }
  const [ready, set] = useState(false)
  useEffect(() => {
    const [what, which] = start.split("@"),
      c = courses.find((c) => c.id === what)
    if (c) {
      race(c)
      pick(c.ride)
    } else if (what === "curds") run(true)
    else if (what in garage && unlocked(what as Ride)) pick(what as Ride)
    void which
    try {
      sign(localStorage.getItem("madison-name") ?? "")
    } catch {}
    void loadGround().then((g) => {
      ground.current = g
      set(true)
    })
    fetch("/api/races")
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => r?.book && open(r.book))
      .catch(() => {})
  }, [start])
  const state = useStage(
    ready,
    (kit) => {
      const { engine } = kit,
        map = smoothed(ground.current!, engine.foot),
        // The body on its springs, and the road under it.
        body = sprung(),
        seat = [0, 0, 0]
      let me: Prop | null = null,
        // How fast the others go, and what comes out of the back.
        pace_ = 20,
        fumes = plume.fire,
        key = "",
        x = 0,
        z = 0,
        y = 0,
        yaw = 0,
        v = 0,
        slip = 0,
        lean = 0,
        swing = 0,
        peek = 0.0,
        // How far back the camera has got to.
        room = 99,
        gates: Prop[] = [],
        next: Prop | null = null,
        // Before the start, a countdown. After it, the clock.
        t = -3.2,
        path: number[][] = [],
        mark = 0,
        done = false,
        said = -1
      const ghosts: { prop: Prop; path: number[][] }[] = [],
        trail: Prop[] = []
      let laid = 0,
        since = 0
      let fit = tuned(parts.current.ride),
        fitted = ""
      const spec = () => {
        const { ride, plain, course } = parts.current,
          bare = plain && !!course
        if (fitted !== ride + bare) {
          fitted = ride + bare
          fit = tuned(ride, bare)
        }
        return fit
      }
      // The racing line, one point every two metres, and who is on it.
      let line: [number, number, number][] = [],
        got = 0,
        kick = 0,
        tank = 1,
        wrong = 0,
        jam = 0,
        took = 0,
        spot_ = 0,
        inked = 0
      // The curd run: what is wanted where, and how long is left.
      let left = LONG,
        cash = 0,
        dropped = 0,
        load = false,
        to: Drop | null = null,
        sought = 0,
        token: Prop | null = null,
        worth = 0,
        streak = 0
      const shops = doors().filter((d) => d.shop),
        homes = pois().filter((p) => /inside|see|work/.test(p.kind))
      const seek = () => {
        if (!to) return
        const pts = way(map, [x, z], to.at) ?? [[x, z] as P2, to.at]
        line = []
        got = 0
        pts.forEach(([a, b], i) => {
          const [d, e] = i ? pts[i - 1] : [x, z],
            l = hypot(a - d, b - e),
            n = max(1, Math.round(l / 2))
          for (let k = 1; k <= n; k++) {
            const u = d + ((a - d) * k) / n,
              w = e + ((b - e) * k) / n
            line.push([u, map.low(u, w) ?? line[line.length - 1]?.[1] ?? y, w])
          }
        })
        sought = 0
      }
      const order_ = () => {
        const from: P2 = [x, z],
          all: Drop[] = (load ? homes : shops)
            .map((d) => ({
              name: d.name,
              at: ("door" in d ? d.door : (d.stand ?? d.at)) as P2,
            }))
            .filter((d) => {
              const l = hypot(d.at[0] - from[0], d.at[1] - from[1])
              return l > (load ? 130 : 40) && l < (load ? 520 : 330)
            }),
          pool = all.length
            ? all
            : [{ name: shops[4].name, at: shops[4].door as P2 }]
        // The nearest place to it that a wheel can reach.
        for (let tries = 0; tries < 12; tries++) {
          const d = pool[floor(Math.random() * pool.length)]
          let spot: P2 | null = null
          for (let r = 0; r < 14 && !spot; r += 1)
            for (let a = 0; a < 6.2 && !spot; a += 0.5) {
              const u = d.at[0] + cos(a) * r,
                w = d.at[1] + sin(a) * r
              if (map.low(u, w) !== null) spot = [u, w]
            }
          if (!spot || !way(map, from, spot)) continue
          to = { name: d.name, at: spot }
          break
        }
        if (!to) return
        token?.drop()
        token = engine.make(load ? m.mark : m.sack, "bright")
        seek()
        worth = 3 + Math.round(line.length / 22)
        if (load) left += line.length / 7 + 5
        tell({ to: to.name, full: load })
      }
      type Bot = {
        prop: Prop
        d: number
        v: number
        side: number
        want: number
        fast: number
        yaw: number
        x: number
        z: number
        push: number
        home: number
      }
      let bots: Bot[] = [],
        cakes: { x: number; y: number; z: number; prop: Prop; back: number }[] =
          []
      const dust = engine.swarm(260),
        specks: number[][] = []
      // Whether there is a clear run from one gate to the next.
      const straight = (a: P2, b: P2) => {
        const l = hypot(b[0] - a[0], b[1] - a[1]),
          nx = -(b[1] - a[1]) / l,
          nz = (b[0] - a[0]) / l
        for (let d = 0; d < l; d += 1.5)
          for (const q of [-1.2, 0, 1.2])
            if (
              map.low(
                a[0] + ((b[0] - a[0]) * d) / l + nx * q,
                a[1] + ((b[1] - a[1]) * d) / l + nz * q,
              ) === null
            )
              return false
        return true
      }
      const lay = (c: Course) => {
        const pts: P2[] = []
        c.gates.forEach((g, i) => {
          if (!i) return void pts.push(g)
          const was = c.gates[i - 1],
            near = (p: P2) =>
              c.road!.reduce(
                (n, q, k) =>
                  hypot(q[0] - p[0], q[1] - p[1]) <
                  hypot(c.road![n][0] - p[0], c.road![n][1] - p[1])
                    ? k
                    : n,
                0,
              ),
            leg = spec().wet
              ? [g]
              : c.road
                ? [...c.road.slice(near(was) + 1, near(g)), g]
                : straight(was, g)
                  ? [g]
                  : (way(map, was, g) ?? [g])
          // The way's own ends are already here.
          leg.forEach((p) => {
            const l = pts[pts.length - 1]
            if (hypot(p[0] - l[0], p[1] - l[1]) > 6) pts.push(p)
          })
        })
        let soft = pts
        if (spec().wet)
          // Out on the water the line swings through every gate.
          soft = pts.flatMap((p, i): P2[] => {
            if (!i) return [p]
            const a = pts[max(0, i - 2)],
              b = pts[i - 1],
              d = pts[min(pts.length - 1, i + 1)]
            return Array.from({ length: 12 }, (_, k): P2 => {
              const t = (k + 1) / 12,
                f = (n: 0 | 1) =>
                  0.5 *
                  (2 * b[n] +
                    (p[n] - a[n]) * t +
                    (2 * a[n] - 5 * b[n] + 4 * p[n] - d[n]) * t * t +
                    (3 * b[n] - a[n] - 3 * p[n] + d[n]) * t * t * t)
              return [f(0), f(1)]
            })
          })
        line = []
        soft.forEach(([a, b], i) => {
          if (!i) return
          const [d, e] = soft[i - 1],
            l = hypot(a - d, b - e),
            n = max(1, Math.round(l / 2))
          for (let k = 1; k <= n; k++) {
            const u = d + ((a - d) * k) / n,
              w = e + ((b - e) * k) / n,
              h = spec().wet ? 0 : map.low(u, w)
            line.push([
              u,
              h ?? line[line.length - 1]?.[1] ?? engine.height(u, w),
              w,
            ])
          }
        })
        if (spec().wet) return
        // Pulled tight like a string, but never closer to anything solid than
        // it takes to get past.
        const roomy = (u: number, w: number, r: number) => {
          for (let a = 0; a < 6.2; a += 0.785)
            if (map.low(u + cos(a) * r, w + sin(a) * r) === null) return false
          return map.low(u, w) !== null
        }
        // It stays on the street, and never strays far from where it was laid.
        const from = line.map((p) => ({
          x: p[0],
          z: p[2],
          road: engine.paved(p[0], p[2]),
        }))
        for (let k = 0; k < 60; k++)
          for (let i = 1; i < line.length - 1; i++) {
            const p = line[i],
              a = line[max(0, i - 2)],
              b = line[min(line.length - 1, i + 2)],
              u = p[0] + ((a[0] + b[0]) / 2 - p[0]) * 0.5,
              w = p[2] + ((a[2] + b[2]) / 2 - p[2]) * 0.5
            if (
              hypot(u - from[i].x, w - from[i].z) > 7 ||
              (from[i].road && !engine.paved(u, w))
            )
              continue
            if (
              roomy(u, w, 2) ||
              (roomy(u, w, 1.3) && !roomy(p[0], p[2], 1.3))
            ) {
              p[0] = u
              p[2] = w
              p[1] = map.low(u, w) ?? p[1]
            }
          }
      }
      // The ground under a corner of it, felt for a metre at a time from the
      // middle, so a steep hill is a hill and a wall is still a wall.
      const under = (u: number, w: number) => {
        const n = max(1, Math.ceil(hypot(u - x, w - z) / 1.1))
        let h = y + 0.3,
          f: number | null = null
        for (let i = 1; i <= n; i++) {
          f = map.floor(x + ((u - x) * i) / n, z + ((w - z) * i) / n, h + 0.35)
          if (f !== null) h = f
        }
        return f
      }
      const open = (u: number, w: number) =>
        spec().wet
          ? engine.height(u, w) < -0.25 &&
            u > -3500 &&
            u < 1600 &&
            w > -1760 &&
            w < 1000
          : under(u, w) !== null
      // The part of it that hits things.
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
      const mess = crashes(engine, map)
      mess.onKick(() => flight.sfx("thud"))
      // Over it goes, with whoever is on it. Seconds since, and which way.
      let wreck = 0,
        flop = 1,
        shake = 0,
        dazed = 0,
        squat = 0,
        paceWas = 0,
        stuck = 0,
        anchor = [0, 0]
      const clear = (u: number, w: number, a: number) => {
        const { long, wide } = spec()
        return fits(open, { x: u, z: w, yaw: a, long, wide }, u, w, a)
      }
      const floorAt = (u: number, w: number) =>
        spec().wet ? 0.05 : (under(u, w) ?? y)
      function put(u: number, w: number, a: number) {
        for (let r = 0; r < 80; r++)
          for (let i = 0; i < max(1, r * 6); i++) {
            const g = (i / max(1, r * 6)) * PI * 2,
              px = u + cos(g) * r * 0.8,
              pz = w + sin(g) * r * 0.8
            y = spec().wet ? 0 : (map.low(px, pz) ?? -99)
            // Everything is measured from where it would be standing.
            x = px
            z = pz
            if (y < -50 || !clear(px, pz, a)) continue
            // Not into a dead end: it has to be able to pull out.
            if (
              r < 60 &&
              !spec().wet &&
              ![1, -1].some((q) =>
                [4, 8].every((d) =>
                  clear(px + sin(a) * d * q, pz + cos(a) * d * q, a),
                ),
              )
            )
              continue
            x = px
            z = pz
            yaw = a
            Object.assign(body, sprung(y))
            v = slip = wreck = dazed = 0
            box.deep = 0
            box.good = [x, z, yaw]
            return
          }
      }
      function tidy() {
        me?.drop()
        next?.drop()
        next = null
        gates.forEach((g) => g.drop())
        gates = []
        ghosts.forEach((g) => g.prop.drop())
        ghosts.length = 0
        bots.forEach((b) => b.prop.drop())
        bots = []
        cakes.forEach((c) => c.prop.drop())
        cakes = []
        line = []
        to = null
        token?.drop()
        token = null
        tell(null)
        engine.traffic(true)
        engine.law.forgive()
        want_((shown = 0))
        mess.drop()
      }
      // Where they are up to with the police, and when it was last heard.
      let shown = 0,
        wail = 0
      // Out for a drive, rather than racing or working.
      const free = () =>
        !parts.current.course && !parts.current.curds && !spec().wet
      let said_ = "",
        hush = 0
      const sign_ = (v: number) => (v < 0 ? -1 : 1)
      const spark = (
        a: number,
        b: number,
        c: number,
        ink: number,
        hard: number,
      ) => {
        if (specks.length > 190) return
        specks.push([
          a,
          b,
          c,
          (Math.random() - 0.5) * hard * 1.6,
          Math.random() * hard,
          (Math.random() - 0.5) * hard * 1.6,
          ink,
          0.4 + Math.random() * 0.5,
        ])
      }
      const looks = () => {
        const r = parts.current.ride
        const fast = r === "boat" && current.theme.ice < 0.4,
          bits = m.empty(fast ? m.speedboat : garage[r].bits),
          // Whoever they dressed up as is who drives.
          at = fast ? ([0, 0.9, -0.7, false] as const) : seats[r]
        const build = builds()[r] ?? {}
        fumes = plume[build.flame ?? "fire"] ?? plume.fire
        return [
          // Its own patch of shade.
          ...(garage[r].wet
            ? []
            : ([
                [
                  0,
                  0.02,
                  0,
                  garage[r].wide * 2 + 0.3,
                  0.03,
                  garage[r].long * 2 + 0.2,
                  0x2a2140,
                ],
              ] as Bit[])),
          ...dress(r, bits, build),
          ...(at
            ? seated(mine(), at[0], at[1], at[2], { astride: !!at[3] })
            : []),
        ]
      }
      const redo = () => {
        fitted = ""
        if (!me) return
        me.drop()
        me = engine.make(looks(), "bright")
      }
      addEventListener(EVENT, redo)
      addEventListener(TUNED, redo)
      function begin() {
        tidy()
        me = engine.make(looks(), "bright")
        got = kick = wrong = 0
        tank = 1
        nag("")
        rank(0)
        const c = parts.current.course
        t = -3.2
        path = []
        mark = 0
        done = false
        said = -1
        pass(0)
        finish(null)
        post("")
        if (!c && parts.current.curds) {
          left = LONG
          cash = dropped = streak = 0
          load = false
          sum(null)
          put(-452, stateLine(-452), -PI / 2)
          order_()
          // Pointed the right way to begin with.
          const on = line[min(line.length - 1, 8)] as
            [number, number, number] | undefined
          if (on) put(x, z, atan2(on[0] - x, on[2] - z))
          return
        }
        if (!c) {
          // Out of whatever yard they were standing in, and onto the road.
          const was = town.last,
            here = was && (engine.street(was.x, was.z, was.yaw) ?? was)
          if (spec().wet) put(-1300, -340, -PI * 0.75)
          else if (here) put(here.x, here.z, here.yaw)
          else put(-240, stateLine(-240), -PI / 2)
          return
        }
        const [a, b] = c.gates,
          turn = atan2(b[0] - a[0], b[1] - a[1])
        put(a[0] - sin(turn) * 9, a[1] - cos(turn) * 9, turn)
        lay(c)
        engine.traffic(false)
        // Everybody else runs what came out of the factory.
        const paint = [
          ...(parts.current.ride === "boat" && current.theme.ice < 0.4
            ? m.speedboat
            : garage[parts.current.ride].bits),
        ]
        const quick = garage[parts.current.ride].top
        pace_ = quick
        bots = rivals.map((r, i): Bot => {
          const side =
            (i % 2 ? 1 : -1) * (c.wide > 15 ? 5 : 2.1) * (i > 1 ? 0.55 : 1)
          return {
            prop: engine.make(
              // The same thing, in their own colour.
              paint.map((b): Bit => {
                const k = [...b] as unknown as Bit
                if (k[6] === 0xc5203a || k[6] === 0x7addd6) k[6] = r.ink
                return k
              }),
              "bright",
            ),
            d: -6 - Math.floor(i / 2) * 6 - (spec().long > 5 ? i * 12 : 0),
            v: 0,
            side,
            want: side,
            fast: [1, 0.97, 0.94, 0.9][i],
            yaw: turn,
            x: 0,
            z: 0,
            push: 0,
            home: 0,
          }
        })
        for (let i = 26; i < line.length - 12; i += 34) {
          const [px, py, pz] = line[i],
            [qx, , qz] = line[i + 1],
            s = [0, 2.6, -2.6][((i - 26) / 34) % 3] * (c.wide > 15 ? 2.4 : 1),
            l = hypot(qx - px, qz - pz) || 1,
            u = px - ((qz - pz) / l) * s,
            w = pz + ((qx - px) / l) * s
          cakes.push({
            x: u,
            y: spec().wet ? 0.3 : (map.low(u, w) ?? py),
            z: w,
            back: 0,
            prop: engine.make(cheese, "bright"),
          })
        }
        c.gates.forEach((g, i) => {
          const p = engine.make(m.gate(c.wide, false)),
            [u, w] = c.gates[min(i + 1, c.gates.length - 1)],
            [q, r] = c.gates[max(0, i - 1)]
          p.at(
            g[0],
            spec().wet ? 0 : (map.low(g[0], g[1]) ?? engine.height(g[0], g[1])),
            g[1],
            atan2(u - q, w - r),
          )
          gates.push(p)
        })
        next = engine.make(m.gate(c.wide, true))
        aim()
        const mine = best(c.id),
          runs = [
            ...(mine ? [mine] : []),
            ...(parts.current.book[c.id]?.last ?? []).slice(0, 10),
          ]
        runs.forEach((r, i) => {
          try {
            const path = unpack(r.path)
            if (path.length < 10) return
            ghosts.push({
              path,
              prop: engine.make(
                looks().map((b): Bit => {
                  const [x, y, z, w, h, d, , , turn] = b
                  // Yours is gold. Everybody else is ice.
                  return [
                    x,
                    y,
                    z,
                    w,
                    h,
                    d,
                    i || !mine ? 0x9fd8ff : 0xffd04a,
                    0.75,
                    turn,
                  ]
                }),
              ),
            })
          } catch {}
        })
      }
      function aim() {
        const c = parts.current.course
        gates.forEach((g, i) => g.show(i > mark))
        if (!c || !next || mark >= c.gates.length) return next?.show(false)
        const [u, w] = c.gates[min(mark + 1, c.gates.length - 1)],
          [q, r] = c.gates[max(0, mark - 1)],
          [gx, gz] = c.gates[mark]
        next.at(
          gx,
          spec().wet ? 0 : (map.low(gx, gz) ?? engine.height(gx, gz)),
          gz,
          atan2(u - q, w - r),
        )
      }
      // Mid-race, back to the last gate with the clock still going.
      back.current = () => {
        const c = parts.current.course
        if (!c || t <= 0 || done || !line.length) return again((n) => n + 1)
        const from = c.gates[max(0, mark - 1)]
        let k = 0
        for (let i = 0; i < min(line.length - 6, got + 30); i++)
          if (
            hypot(line[i][0] - from[0], line[i][2] - from[1]) <
            hypot(line[k][0] - from[0], line[k][2] - from[1])
          )
            k = i
        const [a, , b] = line[k],
          [d, , e] = line[k + 5]
        put(a, b, atan2(d - a, e - b))
        got = k
        jam = wrong = 0
        flight.sfx("swish")
      }
      return {
        key(k) {
          if (k === "h") {
            honk()
            return true
          }
          if (k === "r") {
            const on =
              !parts.current.course && !spec().wet && engine.street(x, z, yaw)
            if (on) {
              put(on.x, on.z, on.yaw)
              flight.sfx("swish")
            } else back.current()
            return true
          }
        },
        frame(dt, now) {
          const want =
            parts.current.ride +
            (parts.current.course?.id ?? "") +
            (parts.current.curds ? "curds" : "") +
            document.documentElement.dataset.round
          if (want !== key) {
            key = want
            begin()
          }
          const s = spec(),
            racing = !!parts.current.course,
            { x: sx, y: sy } = kit.steer(),
            held =
              kit.busy() ||
              wreck > 0 ||
              dazed > 0 ||
              (racing && (t < 0 || done)) ||
              (parts.current.curds && !to),
            gas = held ? 0 : max(-1, min(1, sy + (kit.held.has("go") ? 1 : 0))),
            // The handbrake: the back lets go, and a slide held well earns boost.
            sliding = !held && !s.wet && kit.held.has(" ") && abs(v) > 6,
            pull = held ? 0 : sx
          if (racing && !done) {
            t += dt
            const n = Math.ceil(-t)
            if (n !== said && n <= 3) {
              said = n
              shout(n > 0 ? String(n) : n === 0 ? "Go!" : "")
              if (n >= 0) flight.sfx(n ? "tap" : "bells")
            }
          }
          // A tank of boost, topped up by cheese.
          const boosting = !held && tank > 0 && v > 2 && kit.held.has("shift")
          if (boosting) {
            tank = max(0, tank - dt / 2.6 / s.tank)
            kick = min(1, kick + dt * 4)
          } else kick = max(0, kick - dt * 1.6)
          if (boostBar.current)
            boostBar.current.style.scale = tank.toFixed(3) + " 1"
          dazed = max(0, dazed - dt)
          shake *= exp(-dt * 6)
          // Reverse is slow, and brakes are better than engines.
          const brisk = gas * v < 0 ? s.go * 2.4 * s.stop : s.go
          // Nothing to push against in the air.
          const flying = body.air > 0.05
          if (!flying) v += (gas * brisk + kick * s.go * 1.7) * dt
          // Hills pull. Left alone on one it stays put, brake on.
          if (!s.wet && !flying) {
            if (abs(gas) < 0.05 && abs(v) < 0.7) v *= exp(-dt * 9)
            else v -= sin(body.nose) * 8.5 * dt
            slip += sin(body.side) * -3 * dt * min(1, abs(v) / 6)
          }
          v *= exp(-dt * (gas ? s.go / s.top : s.wet ? 0.25 : 0.7))
          v = max(-s.top * 0.3, min(s.top * (1 + kick * 0.42), v))
          // Enough grip to swing the nose round from a standstill.
          const bite = max(
              s.wet ? 0 : abs(gas) * 0.34,
              min(1, abs(v) / (s.top * 0.28)),
            ),
            turned =
              pull *
              (sliding ? 1.5 : 1) *
              s.turn *
              bite *
              (flying ? 0.15 : 1) *
              dt *
              ((abs(v) > 0.4 ? v : gas || 1) < 0 ? 1 : -1)
          yaw += turned
          swing += (pull * bite - swing) * min(1, dt * 5)
          // On ice the hull keeps going the way it was going.
          slip += turned * abs(v) * (s.wet ? 0.9 : sliding ? 0.72 : 0.12)
          slip *= exp(-dt * s.grip * (sliding ? 0.3 : 1))
          if (sliding && abs(slip) > 1.4) {
            tank = min(1, tank + abs(slip) * dt * 0.06)
            v *= exp(-dt * 0.22)
          }
          // Weight goes back under power and forward under the brakes.
          squat +=
            (max(-0.05, min(0.05, ((v - paceWas) * 0.0022) / max(dt, 0.004))) -
              squat) *
            min(1, dt * 7)
          paceWas = v
          const light = s.wide < 0.6,
            weight = mass[parts.current.ride]
          Object.assign(box, {
            x,
            z,
            yaw: yaw - turned,
            long: s.long,
            wide: s.wide,
            v,
            slip: slip * (s.wet ? 1.4 : 1),
          })
          const tried = box.v,
            hard = roll(open, box, turned, dt)
          x = box.x
          z = box.z
          yaw = box.yaw
          v = box.v
          slip = box.slip / (s.wet ? 1.4 : 1)
          const nose = (n: number) => {
            for (let k = 0; k < n; k++)
              spark(
                x + sin(yaw) * s.long * sign_(tried),
                y + 1,
                z + cos(yaw) * s.long * sign_(tried),
                [0xffd98a, 0xfff4e0, 0xb8a8c8][k % 3],
                4 + hard * 0.2,
              )
          }
          // Two wheels and a wall only end one way.
          const spill = (hit: number, dir: number) => {
            shake = 1
            hit /= s.tough
            if (light && hit > 9.5 && !wreck) {
              wreck = 0.001
              flop = dir
              shout(["Ouch.", "Yard sale!", "Walk it off."][floor(hit) % 3])
              setTimeout(() => shout(""), 1300)
            } else if (hit > 13) dazed = 0.45
          }
          if (hard > 3) {
            flight.sfx(hard > 6 ? "crash" : "thud")
            nose(min(24, floor(hard * 1.6)))
            shake = max(shake, min(1, hard / 14))
            spill(hard, slip > 0 ? 1 : -1)
          }
          // Cars, buses, and whoever is parked: everybody gets a share of it.
          if (!s.wet)
            for (const w of engine.wheels(x, z, s.long + 12)) {
              if (abs(w.y - y) > 4) continue
              const o = overlap({ x, z, yaw, long: s.long, wide: s.wide }, w)
              if (!o) continue
              const vx = sin(yaw) * v + cos(yaw) * slip,
                vz = cos(yaw) * v - sin(yaw) * slip,
                theirs = w.bus ? 7 : 1.5,
                closing = -((vx - w.vx) * o.x + (vz - w.vz) * o.z),
                // The lighter one gives up more ground.
                give = theirs / (theirs + weight)
              const px = x + o.x * (o.deep * give + 0.02),
                pz = z + o.z * (o.deep * give + 0.02)
              if (clear(px, pz, yaw)) {
                x = px
                z = pz
              } else engine.knock(w.i, -o.x * o.deep * 4, -o.z * o.deep * 4, 0)
              if (closing > 0.4) {
                const j = (1.3 * closing) / (1 / weight + 1 / theirs),
                  ux = vx + (o.x * j) / weight,
                  uz = vz + (o.z * j) / weight,
                  // Where along its side the blow landed turns it.
                  twist = -(x - w.x) * o.z + (z - w.z) * o.x
                v = max(-s.top * 0.4, sin(yaw) * ux + cos(yaw) * uz)
                slip = max(-6, min(6, cos(yaw) * ux - sin(yaw) * uz))
                if (closing > 1.5)
                  engine.knock(
                    w.i,
                    (-o.x * j) / theirs,
                    (-o.z * j) / theirs,
                    max(-2.4, min(2.4, (twist * j) / theirs / 14)),
                  )
                // Anybody would call that in, and the police don't have to.
                if (closing > 5 && free())
                  engine.law.offend(w.i < 0 ? 0.6 : 0.42)
                if (closing > 3) {
                  flight.sfx("crash")
                  if (closing > 5) flight.sfx("horn")
                  nose(min(28, floor(closing * 1.8)))
                  shake = max(shake, min(1, closing / 13))
                  spill(closing * give * 1.2, slip > 0 ? 1 : -1)
                }
              }
            }
          // People, cones and whatever else is in the way.
          if (!s.wet) {
            const c = mess.step(dt, now, {
              x,
              y,
              z,
              yaw,
              long: s.long,
              wide: s.wide,
              vx: sin(yaw) * v,
              vz: cos(yaw) * v,
              foot: false,
              mass: weight * 4,
            })
            v *= c.keep
            if (c.over) {
              if (free()) engine.law.offend(0.36 * c.over)
              flight.sfx("thud")
              shake = max(shake, 0.4)
            }
            if (c.said && !parts.current.course) {
              nag("“" + c.said + "”")
              hush = now + 3
            } else if (hush && now > hush) {
              hush = 0
              nag("")
            }
          }
          // Whoever is after them.
          if (free() && dt > 0) {
            const n = engine.law.chase(dt, {
              x,
              y,
              z,
              yaw,
              v,
              long: s.long,
              wide: s.wide,
            })
            if (n.what === "star" || n.what === "away") {
              nag(n.what === "star" ? "“" + n.said + "”" : n.said)
              hush = now + 4
            }
            if (n.what === "away") flight.sfx("coin")
            if (n.what === "ticket") {
              v = slip = kick = 0
              dazed = 2.2
              flight.sfx("whistle")
              write({
                said: n.said,
                fine: n.fine,
                paid: pay(n.fine),
                stars: n.stars,
              })
              count("/ticket")
            }
            const now_ = engine.law.law.stars
            if (now_ !== shown) want_((shown = now_))
            if (now_ && now - wail > (n.near < 60 ? 1.15 : 2.4)) {
              wail = now
              flight.sfx("siren")
            }
          }
          if (wreck > 0) {
            wreck += dt
            v *= exp(-dt * 3.5)
            slip *= exp(-dt * 3)
            if (wreck > 1.9) {
              wreck = 0
              v = slip = 0
            }
          }
          // Foot down and going nowhere: after a while it is simply put back
          // on the last street it was on.
          if (hypot(x - anchor[0], z - anchor[1]) > 2.6 || wreck) {
            anchor = [x, z]
            stuck = 0
          } else if (!held && abs(gas) > 0.4) stuck += dt
          if (stuck > 4.5 && !s.wet) {
            stuck = 0
            const on = engine.street(x, z, yaw)
            if (on) put(on.x, on.z, on.yaw)
            flight.sfx("swish")
          }
          // Down where the wheels are, a little in from the corners.
          perch(
            floorAt,
            x,
            z,
            sin(yaw),
            cos(yaw),
            s.long * 0.66,
            s.long * 0.66,
            light ? 0 : s.wide * 0.8,
            seat,
          )
          bounce(body, seat[0], seat[1], seat[2], v, dt)
          y = body.y
          const b = seat[0]
          if (body.bump > 3) {
            flight.sfx("thud")
            shake = max(shake, min(0.8, body.bump / 12))
            nose(min(14, floor(body.bump * 2)))
          }
          const bob =
            s.wet && current.theme.ice < 0.4 ? sin(now * 1.7) * 0.12 : 0
          lean +=
            (swing *
              (parts.current.ride === "moped" ? 0.42 : s.wet ? 0.2 : -0.07) *
              min(1, abs(v) / 8) -
              lean) *
            min(1, dt * 6)
          // Down on its side, a slide, and up again.
          const lying =
            wreck > 0
              ? min(1, wreck * 4) * max(0, min(1, (1.9 - wreck) * 2.6))
              : 0
          me?.at(
            x,
            y + bob + lying * 0.25,
            z,
            yaw + lying * flop * 0.5,
            -body.nose - (s.wet ? v * 0.002 : light ? 0 : squat),
            lean - body.side + lying * flop * 1.35,
          )
          // What the Zamboni leaves behind it.
          since += abs(v) * dt
          if (parts.current.ride === "zamboni" && since > 1.5) {
            since = 0
            let p = trail[laid % 70]
            if (!p)
              p = trail[laid] = engine.make([
                [0, 0, 0, 2.7, 0.05, 1.7, 0xd9f1ff, 0.65],
              ])
            p.at(x - sin(yaw) * 3, b + 0.04, z - cos(yaw) * 3, yaw)
            laid = (laid + 1) % 70
          }
          const c = parts.current.course
          engine.crossing(
            s.wet ? null : [[x, z] as [number, number], ...mess.lying()],
          )
          if (boosting)
            for (let k = 0; k < 2; k++)
              spark(
                x - sin(yaw) * (s.long + 0.4),
                y + 0.7,
                z - cos(yaw) * (s.long + 0.4),
                fumes[floor(Math.random() * fumes.length)],
                2,
              )
          if (s.wet && abs(v) > 6)
            spark(
              x - sin(yaw) * s.long,
              0.4,
              z - cos(yaw) * s.long,
              0xe8f6ff,
              abs(v) * 0.16,
            )
          if (!s.wet && abs(slip) > 1.1 && ++laid)
            spark(
              x - sin(yaw) * s.long,
              y + 0.2,
              z - cos(yaw) * s.long,
              0xb8a8c8,
              1.4,
            )
          cakes.forEach((q) => {
            q.back -= dt
            const on = q.back <= 0
            q.prop.show(on)
            if (!on) return
            q.prop.at(
              q.x,
              q.y + 0.9 + sin(now * 3 + q.x) * 0.15,
              q.z,
              now * 2,
              0,
              0,
              s.wet ? 2 : 1.2,
            )
            if (hypot(q.x - x, q.z - z) > s.long + (s.wet ? 3 : 1.4)) return
            q.back = 14
            tank = min(1, tank + 0.55)
            flight.sfx("coin")
            for (let k = 0; k < 12; k++) spark(q.x, q.y + 1, q.z, 0xffd04a, 5)
          })
          if (c && line.length) {
            // How far along they've got, looking only near where they were.
            let d = 1e9,
              best = got
            for (
              let i = max(0, got - 12);
              i < min(line.length, got + 46);
              i++
            ) {
              const e = hypot(line[i][0] - x, line[i][2] - z)
              if (e < d) {
                d = e
                best = i
              }
            }
            got = best
            const on = line[min(line.length - 1, got + 3)],
              was = line[max(0, got - 1)],
              facing = sin(yaw) * (on[0] - was[0]) + cos(yaw) * (on[2] - was[2])
            wrong = facing < -1 && v > 3 && !done ? wrong + dt : 0
            jam =
              t > 1 && !done && gas > 0.5 && abs(v) < 1.2
                ? jam + dt
                : max(0, jam - dt)
            const say = done
              ? ""
              : jam > 1.4
                ? "Stuck? Back to the road"
                : d > 45
                  ? "Off the course. Back to the road"
                  : wrong > 1
                    ? "Wrong way. Turn around"
                    : ""
            if (say !== said_) nag((said_ = say))
            let ahead = 0
            bots.forEach((b) => {
              const top = pace_ * b.fast,
                k = min(line.length - 3, max(0, floor(b.d / 2))),
                [ax, ay, az] = line[k],
                [bx, by, bz] = line[k + 1],
                f = b.d / 2 - k,
                [ex, , ez] = line[min(line.length - 1, k + 7)],
                [gx, , gz] = line[min(line.length - 1, k + 14)],
                bend = abs(
                  ((atan2(gx - ex, gz - ez) -
                    atan2(ex - ax, ez - az) +
                    PI * 3) %
                    (PI * 2)) -
                    PI,
                ),
                // Never out of sight, never impossible.
                gap = b.d - got * 2,
                pull = max(-0.16, min(0.16, -gap * 0.005))
              const go =
                t < 0 || b.home
                  ? 0
                  : top * (1 + pull) * (1 - min(0.45, bend * 0.6))
              b.v += (go - b.v) * min(1, dt * (go > b.v ? 0.9 : 2.2))
              b.d = min((line.length - 2) * 2, b.d + b.v * dt)
              if (b.d >= (line.length - 3) * 2 && !b.home) b.home = t
              if (Math.random() < dt * 0.4)
                b.want =
                  b.side + (Math.random() - 0.5) * (c.wide > 15 ? 8 : 2.4)
              b.push += (b.want - b.push) * min(1, dt * 0.9)
              const l = hypot(bx - ax, bz - az) || 1,
                nx = -(bz - az) / l,
                nz = (bx - ax) / l,
                back = min(0, b.d)
              let u =
                  ax +
                  (bx - ax) * max(0, f) +
                  nx * b.push +
                  ((bx - ax) / l) * back,
                w =
                  az +
                  (bz - az) * max(0, f) +
                  nz * b.push +
                  ((bz - az) / l) * back
              if (!s.wet && map.floor(u, w, ay + 2) === null) {
                u = ax + (bx - ax) * f
                w = az + (bz - az) * f
              }
              // Shoulders.
              const du = u - x,
                dw = w - z,
                near = hypot(du, dw),
                room = s.wide * 2 + 0.7
              if (near < room && near > 0.01 && !done) {
                const a = x - (du / near) * (room - near) * 0.5,
                  e = z - (dw / near) * (room - near) * 0.5
                if (clear(a, e, yaw)) {
                  x = a
                  z = e
                }
                b.want += sign_(nx * du + nz * dw) * 1.2
                b.v *= 0.98
              }
              const want = atan2(ex - ax, ez - az),
                h = s.wet
                  ? 0
                  : (map.floor(u, w, ay + 1.4) ?? ay + (by - ay) * f)
              let turn = (want - b.yaw) % (PI * 2)
              if (turn > PI) turn -= PI * 2
              if (turn < -PI) turn += PI * 2
              b.yaw += turn * min(1, dt * 6)
              b.x = u
              b.z = w
              if (!s.wet)
                perch(
                  engine.foot,
                  u,
                  w,
                  sin(b.yaw),
                  cos(b.yaw),
                  s.long * 0.66,
                  s.long * 0.66,
                  0,
                  seat,
                )
              b.prop.at(
                u,
                s.wet || abs(seat[0] - h) > 0.6 ? h : seat[0],
                w,
                b.yaw,
                s.wet ? 0 : -seat[1],
                max(-0.4, min(0.4, turn)) *
                  (parts.current.ride === "moped" ||
                  parts.current.ride === "bike"
                    ? 0.8
                    : 0.1),
              )
              if (b.home ? done : b.d > got * 2) ahead++
            })
            if (!done && ahead + 1 !== spot_) rank((spot_ = ahead + 1))
          }
          if (to && !held) {
            left -= dt
            sought += dt
            let d = 1e9
            for (let i = got; i < min(line.length, got + 40); i++) {
              const e = hypot(line[i][0] - x, line[i][2] - z)
              if (e < d) {
                d = e
                got = i
              }
            }
            if (d > 24 && sought > 1.5) seek()
            const [u, w] = to.at,
              h = map.low(u, w) ?? y
            token?.at(
              u,
              h + (load ? 2.4 : 1) + sin(now * 3) * 0.25,
              w,
              now * 1.8,
              0,
              0,
              load ? 3.4 : 2.4,
            )
            if (hypot(u - x, w - z) < 5.5 + s.long) {
              for (let k = 0; k < 26; k++)
                spark(u, h + 1.5, w, [0xffd04a, 0xfff4e0, 0xc5203a][k % 3], 6)
              if (load) {
                const quick = left > 45,
                  tip = worth + (quick ? 3 : 0) + min(5, streak)
                cash += tip
                dropped++
                streak++
                shout("$" + tip + (quick ? " Still hot!" : ""))
                flight.sfx("coin")
              } else {
                shout("Got the curds")
                flight.sfx("found")
              }
              load = !load
              order_()
            }
            if (left <= 0) {
              to = null
              token?.drop()
              token = null
              line = []
              tell(null)
              flight.sfx("horn")
              sum({ n: dropped, cash, best: won("curds", cash) })
              count("/curds")
              if (cash) earn("curds", cash * 1.2, "Curd run")
            }
          }
          if (purse.current) {
            const say = "$" + cash
            if (purse.current.textContent !== say)
              purse.current.textContent = say
          }
          // Lights on the road to the next gate.
          let n_ = 0
          if ((c || to) && !done && line.length)
            for (let i = got + 3; i < min(line.length, got + 40); i += 2) {
              const [u, h, w] = line[i],
                hot = ((i * 0.5 - now * 9) % 8) + 8
              dust.set(
                n_++,
                u,
                h + (s.wet ? 0.35 : 0.16),
                w,
                (hot % 8 < 1.6 ? 0.5 : 0.26) * (s.wet ? 2 : 1),
                hot % 8 < 1.6 ? 0xffffff : 0xffd04a,
                1,
              )
            }
          for (let i = specks.length - 1; i >= 0; i--) {
            const p = specks[i]
            p[7] -= dt
            if (p[7] < 0) {
              specks[i] = specks[specks.length - 1]
              specks.pop()
              continue
            }
            p[4] -= 9 * dt
            p[0] += p[3] * dt
            p[1] = max(y + 0.05, p[1] + p[4] * dt)
            p[2] += p[5] * dt
            dust.set(
              n_++,
              p[0],
              p[1],
              p[2],
              0.32 * min(1, p[7] * 2.4),
              p[6],
              0.7,
            )
          }
          dust.draw(n_)
          if (needle.current && ((c && !done) || to)) {
            const [gx, gz] = c ? c.gates[min(mark, c.gates.length - 1)] : to!.at
            needle.current.style.rotate =
              (yaw - atan2(gx - x, gz - z)).toFixed(2) + "rad"
          }
          if (chart.current && now - inked > 0.05) {
            inked = now
            drawMini(chart.current, {
              x,
              z,
              yaw,
              zoom: s.wet ? 0.28 : 0.62,
              line: (c && !done) || to ? line : undefined,
              from: got,
              dots: bots.map((b, i) => ({
                x: b.x,
                z: b.z,
                ink: rivals[i].css,
              })),
              to:
                c && !done
                  ? c.gates[min(mark, c.gates.length - 1)]
                  : (to?.at ?? null),
            })
          }
          if (c && t >= 0 && !done) {
            if (floor(t * 5) >= path.length) path.push([x, z, yaw])
            const [gx, gz] = c.gates[mark]
            // Through it, or past it without having left the road. Cutting the
            // inside of a corner is just good driving.
            let due = got
            for (let i = max(0, got - 16); i < min(line.length, got + 40); i++)
              if (
                hypot(line[i][0] - gx, line[i][2] - gz) <
                hypot(line[due][0] - gx, line[due][2] - gz) - 0.01
              )
                due = i
            const there = hypot(line[due][0] - gx, line[due][2] - gz) < 7,
              beside = hypot(line[got][0] - x, line[got][2] - z)
            if (
              hypot(gx - x, gz - z) < c.wide * 0.8 + s.long * 0.5 ||
              (there && got > due + 1 && beside < c.wide * 1.25 + s.long * 0.5)
            ) {
              mark++
              pass(mark)
              flight.sfx("found")
              if (mark >= c.gates.length) {
                done = true
                took = t
                rank(1 + bots.filter((b) => b.home && b.home < t).length)
                last.current = path
                const was = best(c.id)
                finish({
                  time: t,
                  was: was?.time ?? 0,
                  place: 1 + bots.filter((b) => b.home && b.home < t).length,
                })
                won(
                  "place-" + c.id,
                  6 - (1 + bots.filter((b) => b.home && b.home < t).length),
                )
                count("/race/" + c.id)
                {
                  const place =
                    1 + bots.filter((b) => b.home && b.home < t).length
                  earn(
                    "race-" + c.id,
                    [0, 120, 90, 70, 50, 40][place] ?? 40,
                    `${c.name}, ${nth(place)}`,
                    {
                      races: 1,
                      ...(place < 4 ? { podium: 1 } : {}),
                      ...(was && t < was.time ? { best: 1 } : {}),
                    },
                  )
                }
                if (!was || t < was.time)
                  try {
                    localStorage.setItem(
                      "madison-run-" + c.id,
                      JSON.stringify({
                        name: "You",
                        time: t,
                        path: pack(path),
                      }),
                    )
                  } catch {}
                flight.sfx("roar")
              }
              aim()
            }
          }
          ghosts.forEach((g) => {
            const q = max(0, t) * 5,
              i = min(g.path.length - 2, floor(q)),
              k = min(1, q - i),
              [a, b2, c2] = g.path[i],
              [d, e, f2] = g.path[i + 1],
              u = a + (d - a) * k,
              w = b2 + (e - b2) * k
            g.prop.at(
              u,
              s.wet ? 0 : (map.low(u, w) ?? engine.height(u, w)),
              w,
              c2 + (f2 - c2) * k,
            )
            // One right on top of you would only be in the way.
            g.prop.show(hypot(u - x, w - z) > 2.5)
          })
          const drag = kit.drag()
          peek = drag.x
            ? max(-2.4, min(2.4, peek - drag.x * 0.006))
            : peek * exp(-dt * (abs(v) > 2 ? 1.6 : 0.2))
          const a = yaw - swing * 0.22 + peek,
            back =
              s.back *
              (1 + abs(v) / 90) *
              // Upright, the picture is narrow, so stand further back.
              (innerHeight > innerWidth ? 1.3 : 1)
          // As far back as there is room for, measured down both sides of the
          // lens as well as the middle, and eased so it never jumps.
          let far = back
          const airy = !overhang(x, z, 2)
          if (!s.wet)
            for (let d = 1.5; d < back + 0.6 && far === back; d += 0.4)
              for (const q of [0, 0.8, -0.8]) {
                const u = x - sin(a) * d - cos(a) * q * min(1, d / 3),
                  w = z - cos(a) * d + sin(a) * q * min(1, d / 3)
                if (
                  map.over(u, w, y + s.up) === null ||
                  (airy && overhang(u, w, s.up))
                ) {
                  far = max(1.2, d - 0.9)
                  break
                }
              }
          room = far < room ? far : room + (far - room) * (1 - exp(-dt * 2.4))
          far = room
          kit.view({
            eye: [
              x - sin(a) * far + sin(now * 71) * shake * 0.3,
              y + s.up + sin(now * 83) * shake * 0.34,
              z - cos(a) * far + sin(now * 67) * shake * 0.3,
            ],
            look: [x + sin(a) * 9, y + s.up * 0.42, z + cos(a) * 9],
            fov: 46 + (abs(v) / s.top) * 9 + kick * 9,
            room: false,
            roll: -lean * 0.16,
            on: [x, y + 1.2, z],
          })
          if (!s.wet) town.last = { x, z, yaw }
          // Straight onto the page: sixty of these a second is a lot of React.
          const [a_, b_] = [clockFace.current, dial.current],
            fast = Math.round(abs(v) * 2.237) + " mph",
            when = clock(max(0, parts.current.curds ? left : done ? took : t))
          if (b_ && b_.textContent !== fast) b_.textContent = fast
          if (a_ && a_.textContent !== when) a_.textContent = when
        },
        stop() {
          removeEventListener(EVENT, redo)
          removeEventListener(TUNED, redo)
          tidy()
          dust.drop()
          engine.crossing(null)
          mess.drop()
          trail.forEach((p) => p?.drop())
        },
      }
    },
    leave,
  )
  // Read by the frame loop, so a restart is a fresh start.
  useEffect(() => {
    document.documentElement.dataset.round = String(round)
    return () => void delete document.documentElement.dataset.round
  }, [round, course, ride])
  async function send() {
    if (!course || !end) return
    post("sending")
    try {
      localStorage.setItem("madison-name", name)
    } catch {}
    try {
      const r = await fetch("/api/races", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            course: course.id,
            time: end.time,
            path: pack(last.current),
            name,
          }),
        }),
        got = await r.json()
      if (!r.ok) return post(got.error ?? "That didn’t send")
      open(got.book)
      post("sent")
    } catch {
      post("That didn’t send")
    }
  }
  const board = course ? (book[course.id]?.best ?? []) : []
  const honk = () =>
      void flight.sfx((builds()[ride]?.horn ?? "horn") as SoundName),
    shop = (id?: unknown) =>
      dispatchEvent(
        new CustomEvent("explore", {
          detail: "shop:" + (typeof id === "string" ? id : ride),
        }),
      )
  return (
    <Stage
      title={
        state !== "ready"
          ? "Turning the key"
          : (course?.name ??
            (ride === "boat" && current.theme.ice < 0.4
              ? "Speedboat"
              : curds
                ? "Curd run"
                : garage[ride].name))
      }
      line={
        course
          ? `${place ? nth(place) + " of 5. " : ""}Gate ${min(at + 1, course.gates.length)} of ${course.gates.length}`
          : curds
            ? "Fetch hot curds, drop them off, keep the tips"
            : garage[ride].line
      }
      leave={leave}
      pad="x"
      right={
        garage[ride].wet
          ? [
              { k: "go", name: "Go", big: true },
              { k: "s", name: "Brake" },
              { k: "shift", name: "Boost" },
            ]
          : [
              { k: "go", name: "Go", big: true },
              { k: "s", name: "Brake" },
              { k: "shift", name: "Boost" },
              { k: " ", name: "Drift" },
            ]
      }
      tools={
        <>
          {!garage[ride].wet && !course && !curds && (
            <button onClick={walk}>Hop off</button>
          )}
          {(course || curds) && (
            <button onClick={() => again((n) => n + 1)}>Restart</button>
          )}
          <button
            onClick={() =>
              dispatchEvent(new CustomEvent("explore", { detail: "juke" }))
            }
          >
            Radio
          </button>
          <button onClick={honk}>Honk</button>
          <button onClick={shop}>Workshop</button>
          <button onClick={() => list(!menu)} aria-expanded={menu}>
            Garage
          </button>
        </>
      }
    >
      <div className="dash" aria-hidden>
        {(course || curds) && <b ref={clockFace}>0:00.0</b>}
        {curds && <b ref={purse}>$0</b>}
        <span ref={dial}>0 mph</span>
        <span className="tank">
          <i ref={boostBar} />
        </span>
      </div>
      {stars > 0 && (
        <p
          className="wanted"
          role="status"
          aria-label={`Wanted, ${stars} of 3 stars`}
        >
          {[0, 1, 2].map((i) => (
            <i key={i} data-on={i < stars || undefined} aria-hidden />
          ))}
          <span>{tip_ || "Lose them, or pull over"}</span>
        </p>
      )}
      {!stars && !course && !ticket && tip_ && (
        <p className="wanted">
          <span>{tip_}</span>
        </p>
      )}
      {ticket && (
        <div className="ticket" role="status">
          <small>City of Madison</small>
          <h2>Ticket</h2>
          <p>{ticket.said}</p>
          <dl>
            <dt>Fine</dt>
            <dd>{ticket.fine} curds</dd>
            <dt>Paid</dt>
            <dd>
              {ticket.paid < ticket.fine
                ? `${ticket.paid}, which was all of them`
                : ticket.paid}
            </dd>
          </dl>
          <button className="main" onClick={() => write(null)}>
            Fair enough
          </button>
        </div>
      )}
      {state === "ready" && !menu && (
        <div className="miniMap still" aria-hidden>
          <canvas ref={chart} />
        </div>
      )}
      {course && !end && state === "ready" && (
        <div className="goal gateway">
          <i ref={needle} aria-hidden>
            ↑
          </i>
          {/road/.test(tip_) ? (
            <button className="main" onClick={() => back.current()}>
              <kbd>R</kbd> {tip_}
            </button>
          ) : (
            <b>{tip_ || "Next gate"}</b>
          )}
        </div>
      )}
      {order && !tally && state === "ready" && (
        <div className="goal gateway">
          <i ref={needle} aria-hidden>
            ↑
          </i>
          <b>
            {order.full ? "Deliver to " : "Pick up at "}
            {order.to}
          </b>
        </div>
      )}
      {tally && (
        <div className="finale" role="status">
          <b>${tally.cash}</b>
          <p>
            {tally.n === 0
              ? "Nobody got their curds. It happens."
              : `${tally.n} ${tally.n === 1 ? "delivery" : "deliveries"} before the clock ran out.`}{" "}
            {tally.cash >= tally.best && tally.cash > 0
              ? "That’s your best night."
              : tally.best > 0
                ? `Your best night is $${tally.best}.`
                : ""}
          </p>
          <div className="resultKeys">
            <button className="main" onClick={() => again((n) => n + 1)}>
              Work another shift
            </button>
            <button
              onClick={() => {
                sum(null)
                run(false)
              }}
            >
              Just drive
            </button>
          </div>
        </div>
      )}
      {call && !end && (
        <p className="callout" key={call}>
          {call}
        </p>
      )}
      {menu && (
        <div className="roamList">
          <h2>Work</h2>
          <ul>
            <li>
              <button
                aria-pressed={curds}
                onClick={() => {
                  race(null)
                  if (garage[ride].wet) pick("moped")
                  run(true)
                  again((n) => n + 1)
                  list(false)
                }}
              >
                Curd run
              </button>
            </li>
          </ul>
          <div className="roamLooks">
            <button
              onClick={() =>
                dispatchEvent(new CustomEvent("explore", { detail: "wear" }))
              }
            >
              Change the driver
            </button>
            <button onClick={shop}>Paint, parts and upgrades</button>
          </div>
          <h2>Take out</h2>
          <ul>
            {(Object.keys(garage) as Ride[]).map((id) => (
              <li key={id}>
                <button
                  aria-pressed={ride === id && !course}
                  onClick={() => {
                    if (!unlocked(id)) return shop(id)
                    race(null)
                    if (garage[id].wet) run(false)
                    pick(id)
                    again((n) => n + 1)
                    list(false)
                  }}
                >
                  {garage[id].name}
                  {!unlocked(id) && <small>{cost[id]} curds</small>}
                </button>
              </li>
            ))}
          </ul>
          <h2>Race</h2>
          <ul>
            {courses.map((c) => (
              <li key={c.id}>
                <button
                  aria-pressed={course?.id === c.id}
                  onClick={() => {
                    race(c)
                    run(false)
                    pick(c.ride)
                    again((n) => n + 1)
                    list(false)
                  }}
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {state === "ready" && !course && !curds && !menu && (
        <p className="roamHint fades">
          <span className="forKeys">
            WASD to drive, Shift to boost, Space to drift, H to honk. The Garage
            has races, and the Workshop has paint and parts.
          </span>
          <span className="forThumbs">
            Left thumb steers, right thumb goes. Races, paint and parts are
            under the menu.
          </span>
        </p>
      )}
      {end && course && (
        <div className="finale" role="status">
          <b>{clock(end.time)}</b>
          <p>
            {end.place === 1
              ? "First across the line. "
              : `${nth(end.place)} of five. `}
            {!end.was
              ? "That’s the time to beat."
              : end.time < end.was
                ? `Your best, by ${(end.was - end.time).toFixed(1)} seconds.`
                : `${(end.time - end.was).toFixed(1)} seconds off your best.`}
          </p>
          {board.length > 0 && (
            <ol>
              {board.slice(0, 5).map((r, i) => (
                <li key={i}>
                  {r.name} <span>{clock(r.time)}</span>
                </li>
              ))}
            </ol>
          )}
          {!plain && !isStock(ride) ? (
            <p>
              The shared board is for factory parts, and yours are better than
              that.{" "}
              <button
                className="plainKey"
                onClick={() => {
                  stock(true)
                  again((n) => n + 1)
                }}
              >
                Race it stock
              </button>
            </p>
          ) : sent === "sent" ? (
            <p>You’re one of the ghosts now.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void send()
              }}
            >
              <input
                value={name}
                maxLength={18}
                placeholder="Name on the board"
                aria-label="Name on the board"
                onChange={(e) => sign(e.target.value)}
              />
              <button disabled={sent === "sending"}>Post it</button>
            </form>
          )}
          {sent && sent !== "sent" && sent !== "sending" && (
            <p className="oops">{sent}</p>
          )}
          <div className="resultKeys">
            <button className="main" onClick={() => again((n) => n + 1)}>
              Race again
            </button>
            {plain && !isStock(ride) && (
              <button
                onClick={() => {
                  stock(false)
                  again((n) => n + 1)
                }}
              >
                Use my parts
              </button>
            )}
            <button onClick={() => race(null)}>Just drive</button>
          </div>
        </div>
      )}
    </Stage>
  )
}
