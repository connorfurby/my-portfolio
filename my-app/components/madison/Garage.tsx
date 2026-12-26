"use client"
import {
  edge,
  grade,
  off as offLevel,
  step as startLevel,
  twisted,
  type Graded,
} from "./ladder"
import Finale from "./Finale"
import { StartCard, type Mode } from "./GameMenu"
import { starred } from "./purse"
import { useEffect, useRef, useState } from "react"
import { pois, way } from "./atlas"
import { won } from "./best"
import { count } from "./count"
import type { Bit, Prop } from "./engine"
import { flight } from "./flight"
import { kicker } from "./hulls"
import { doors } from "./interiors"
import { stateLine } from "./mall"
import { drawMini } from "./minimap"
import * as models from "./models"
import { motor, outfit, pad, type Motor, type Ticket } from "./motor"
import { earn, pay } from "./purse"
import { Cog, lessons, thumbs, turnCog } from "./RideHud"
import RideStill from "./RideStill"
import { courses, garage, rides, type Course, type Ride } from "./rides"
import { keepLook, lookNames, looks, savedLook } from "./rig"
import { onRamp, type Ramp } from "./sea"
import type { SoundName } from "./sound"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { current } from "./themes"
import { TicketCard, Wanted } from "./Ticket"
import { builds, cost, isStock, TUNED, unlocked } from "./tuning"
import { perch, smoothed } from "./underfoot"
import { Curd } from "./Wallet"
import { loadGround, type Ground } from "./walk"
import { EVENT } from "./wardrobe"

// Things to do with a set of wheels, or a hull: ten timed courses with the last
// ten people who ran each one, a shift delivering curds, and ninety seconds of
// tricks. Just driving about happens in free roam. All of them drive the same
// way there as here. See motor.ts.
const { sin, cos, abs, min, max, hypot, atan2, PI, floor } = Math
// How long a shift lasts, and how long the tricks do.
const LONG = 80,
  SHOW = 90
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
// What it is going to be: a race, a shift, or a show.
type Job = "race" | "curds" | "stunt"
const gameId = (job: Job, c: Course | null) =>
  job === "race"
    ? "race-" + (c?.id ?? "")
    : job === "stunt"
      ? "stunts"
      : "curds"
// What was picked for each last time.
const PICKED = "madison-picked",
  picked = (): Record<string, Ride> => {
    try {
      return JSON.parse(localStorage.getItem(PICKED) ?? "{}") ?? {}
    } catch {
      return {}
    }
  }
// What makes any sense to take: something that floats on the lake, something
// with an engine for a delivery, and something that will wheelie for a show.
const fits = (r: Ride, job: Job, c: Course | null) => {
  const { kind, wet, lift } = garage[r]
  if (kind === "plane" || kind === "lift" || kind === "jets") return false
  if (job === "race") return !!c && garage[c.ride].wet === wet
  return job === "curds" ? !wet : !!lift
}
const plain_ = (r: Ride) =>
  r === "boat" && current.theme.ice < 0.4 ? models.speedboat : garage[r].bits
// The straight stretch of State Street the show is on, and its ramps.
const SHOWN = [-300, -1010] as const,
  ramps: Ramp[] = [-380, -470, -560, -680, -790, -900].map((x, i) => ({
    x,
    z: stateLine(x) + (i % 2 ? 2.4 : -2.4),
    yaw: atan2(-10, stateLine(x - 10) - stateLine(x)),
  }))
export default function Drive({
  start,
  leave,
}: {
  // A course, "curds" or "stunt", with a vehicle after an @ if it matters.
  start: string
  leave: () => void
}) {
  const [what, which] = start.split("@"),
    [job, take] = useState<Job>(
      what === "curds" || what === "stunt" ? what : "race",
    ),
    [course, race] = useState<Course | null>(
      job === "race"
        ? (courses.find((c) => c.id === what) ?? courses[0])
        : null,
    )
  const usual = (j: Job, c: Course | null): Ride => {
    const own = picked()[c?.id ?? j],
      none = c?.ride ?? (j === "stunt" ? "bmx" : "moped")
    return own && own in garage && unlocked(own) && fits(own, j, c) ? own : none
  }
  const [ride, pick] = useState<Ride>(() =>
      which in garage &&
      unlocked(which as Ride) &&
      fits(which as Ride, job, course)
        ? (which as Ride)
        : usual(job, course),
    ),
    // Waiting at the start, choosing what to take.
    [ready_, line_] = useState(true),
    [at, pass] = useState(0),
    [call, shout] = useState(""),
    [end, finish] = useState<{
      g: Graded | null
      time: number
      was: number
      place: number
    } | null>(null),
    [book, open] = useState<Book>({}),
    [name, sign] = useState(""),
    [sent, post] = useState<"" | "sending" | "sent" | string>(""),
    [place, rank] = useState(0),
    [tip_, nag] = useState(""),
    [order, tell] = useState<{ to: string; full: boolean } | null>(null),
    [tally, sum] = useState<{
      n: number
      cash: number
      best: number
      g: Graded | null
    } | null>(null),
    [bow, clap] = useState<{
      score: number
      top: string
      best: number
      g: Graded | null
    } | null>(null),
    [stars, want_] = useState(0),
    [ticket, write] = useState<(Ticket & { paid: number }) | null>(null),
    [look, see] = useState(savedLook),
    // Whether to leave the good parts in the shop, for the shared board.
    [plain, stock] = useState(false)
  const purse = useRef<HTMLElement>(null),
    chart = useRef<HTMLCanvasElement>(null),
    back = useRef(() => {}),
    restart = useRef(() => {}),
    clockFace = useRef<HTMLElement>(null),
    dial = useRef<HTMLSpanElement>(null),
    needle = useRef<HTMLElement>(null),
    boostBar = useRef<HTMLElement>(null),
    trick = useRef<HTMLDivElement>(null),
    level = useRef<HTMLElement>(null),
    pin = useRef<HTMLElement>(null)
  const last = useRef<number[][]>([]),
    ground = useRef<Ground | null>(null),
    parts = useRef({ ride, course, book, job, plain, ready_, look })
  parts.current = { ride, course, book, job, plain, ready_, look }
  const [ready, set] = useState(false)
  useEffect(() => {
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
  }, [])
  // The shared board, and its ghosts, are for the vehicle the course is known for.
  const own_ = (c: Course) => parts.current.ride === c.ride,
    book_ = (c: Course) => (own_(c) ? c.id : c.id + "@" + parts.current.ride)
  const state = useStage(
    ready,
    (kit) => {
      const { engine } = kit,
        map = smoothed(ground.current!, engine.foot),
        p = pad(),
        seat = [0, 0, 0]
      let m: Motor | null = null,
        // How fast the others go.
        pace_ = 20,
        key = "",
        gates: Prop[] = [],
        // Which arch each gate is. Laps share them.
        arch: number[] = [],
        next: Prop | null = null,
        // Before the start, a countdown. After it, the clock.
        t = -3.2,
        path: number[][] = [],
        mark = 0,
        done = false,
        said = -1,
        // When the gas went down before the start, and nought of it yet.
        down = -9,
        said_ = ""
      const ghosts: { prop: Prop; path: number[][] }[] = [],
        posts: Prop[] = [],
        spec_ = () => m!.spec
      // The racing line, one point every two metres, and who is on it.
      let line: [number, number, number][] = [],
        got = 0,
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
      // The show: what has been banked, and the best single run of it.
      let score = 0,
        most = 0,
        named = ""
      let x = 0,
        y = 0,
        z = 0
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
        token = engine.make(load ? models.mark : models.sack, "bright")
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
      const dust = engine.swarm(60)
      const spark = (a: number, b: number, c: number, ink: number, n: number) =>
        m?.spark(a, b, c, ink, n)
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
        const pts: P2[] = c.path ? [...c.path] : []
        ;(c.path ? [] : c.gates).forEach((g, i) => {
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
            leg = spec_().wet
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
        if (spec_().wet)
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
              h = spec_().wet ? 0 : map.low(u, w)
            line.push([
              u,
              h ?? line[line.length - 1]?.[1] ?? engine.height(u, w),
              w,
            ])
          }
        })
        if (spec_().wet) return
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
      const sign_ = (v: number) => (v < 0 ? -1 : 1)
      const put = (u: number, w: number, a: number) => {
        m?.put(u, w, a)
        ;({ x, y, z } = m!.me)
      }
      function tidy() {
        m?.drop()
        m = null
        next?.drop()
        next = null
        gates.forEach((g) => g.drop())
        gates = []
        ghosts.forEach((g) => g.prop.drop())
        ghosts.length = 0
        posts.forEach((g) => g.drop())
        posts.length = 0
        bots.forEach((b) => b.prop.drop())
        bots = []
        cakes.forEach((c) => c.prop.drop())
        cakes = []
        line = []
        to = null
        token?.drop()
        token = null
        tell(null)
        want_(0)
      }
      // Fewer people and cars along the course, and no cars on it. They are
      // back once it is over and nobody is looking.
      const thinOut = (share: number, clear: boolean) => {
        const near = new Map<number, number>(),
          cell = (u: number, w: number) =>
            floor((u + 3600) / 8) * 1024 + floor((w + 1800) / 8)
        for (let i = 0; i < line.length; i += 3)
          for (let a = -72; a <= 72; a += 8)
            for (let b = -72; b <= 72; b += 8) {
              const d = hypot(a, b),
                id = cell(line[i][0] + a, line[i][2] + b)
              if (d > 74) continue
              near.set(id, max(near.get(id) ?? 0, clear && d < 15 ? 2 : 1))
            }
        engine.thin({ share, near: (u, w) => near.get(cell(u, w)) ?? 0 }, true)
      }
      const redo = () => m?.refit(parts.current.plain)
      addEventListener(EVENT, redo)
      addEventListener(TUNED, redo)
      function begin() {
        tidy()
        const { ride, job, plain, course: c } = parts.current
        m = motor(
          engine,
          map,
          ride,
          {
            sound: (s) => flight.sfx(s),
            shout: (text) => {
              if (text) shout(text)
              else shout("")
            },
            say: nag,
            stars: want_,
            ticket: (t) => write({ ...t, paid: pay(t.fine) }),
            tricks(points, what) {
              if (parts.current.job !== "stunt" || done) return
              score += points
              if (points > most) {
                most = points
                named = what
              }
              shout("+" + points.toLocaleString("en-US"))
              setTimeout(() => shout(""), 900)
            },
          },
          { stock: plain && !!c, look: parts.current.look },
        )
        got = wrong = jam = 0
        nag((said_ = ""))
        rank(0)
        t = -3.2
        down = -9
        path = []
        mark = 0
        done = false
        said = -1
        pass(0)
        finish(null)
        sum(null)
        clap(null)
        shout("")
        post("")
        startLevel(gameId(job, c))
        if (job === "curds") {
          left = LONG - edge(22) - (twisted("quick") ? 10 : 0)
          cash = dropped = streak = 0
          load = false
          put(-452, stateLine(-452), -PI / 2)
          order_()
          // Pointed the right way to begin with.
          const on = line[min(line.length - 1, 8)] as
            [number, number, number] | undefined
          if (on) put(x, z, atan2(on[0] - x, on[2] - z))
          engine.thin(
            {
              share: twisted("crowd") ? 0.8 : 0.4,
              near: (u, w) => (hypot(u - x, w - z) < 130 ? 1 : 0),
            },
            true,
          )
          return
        }
        if (job === "stunt") {
          left = SHOW - edge(20)
          score = most = 0
          named = ""
          put(SHOWN[0] + 20, stateLine(SHOWN[0] + 20), -PI / 2)
          for (let u = SHOWN[0]; u > SHOWN[1]; u -= 2) {
            const w = stateLine(u)
            line.push([u, map.low(u, w) ?? y, w])
          }
          for (const r of ramps) {
            const g = map.low(r.x, r.z)
            if (g === null) continue
            const post = engine.make(kicker, "bright")
            post.at(r.x, g, r.z, r.yaw)
            posts.push(post)
          }
          m.floors.push((u, w) => {
            let h = 0
            for (const r of ramps) h = max(h, onRamp(r, u, w))
            return h
          })
          thinOut(0.5, true)
          line = []
          return
        }
        if (!c) return
        const [a, b] = c.gates,
          turn = atan2(b[0] - a[0], b[1] - a[1])
        put(a[0] - sin(turn) * 9, a[1] - cos(turn) * 9, turn)
        lay(c)
        thinOut(0.42, true)
        // Everybody else runs what came out of the factory.
        const paint = plain_(parts.current.ride)
        const quick =
          garage[parts.current.ride].top *
          (spec_().kind === "paddle" ? 0.86 : 1)
        // Slower than you at the bottom, quicker at the top.
        pace_ = quick * (0.84 + edge(0.27))
        bots = rivals.map((r, i): Bot => {
          const side =
            (i % 2 ? 1 : -1) * (c.wide > 15 ? 5 : 2.1) * (i > 1 ? 0.55 : 1)
          return {
            prop: engine.make(
              // The same thing, in their own colour.
              paint.map((b): Bit => {
                const k = [...b] as unknown as Bit
                if (k[6] === garage[parts.current.ride].coat) k[6] = r.ink
                return k
              }),
              "bright",
            ),
            d: -6 - Math.floor(i / 2) * 6 - (spec_().long > 5 ? i * 12 : 0),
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
            y: spec_().wet ? 0.3 : (map.low(u, w) ?? py),
            z: w,
            back: 0,
            prop: engine.make(cheese, "bright"),
          })
        }
        const standing: P2[] = []
        arch = c.gates.map((g) => {
          const k = standing.findIndex(
            (q) => hypot(q[0] - g[0], q[1] - g[1]) < 3,
          )
          return k < 0 ? standing.push(g) - 1 : k
        })
        c.gates.forEach((g, i) => {
          if (arch.indexOf(arch[i]) < i) return
          const p = engine.make(models.gate(c.wide, false)),
            [u, w] = c.gates[min(i + 1, c.gates.length - 1)],
            [q, r] = c.gates[max(0, i - 1)]
          p.at(
            g[0],
            spec_().wet
              ? 0
              : (map.low(g[0], g[1]) ?? engine.height(g[0], g[1])),
            g[1],
            atan2(u - q, w - r),
          )
          gates.push(p)
        })
        next = engine.make(models.gate(c.wide, true))
        aim()
        const mine = best(book_(c)),
          runs = [
            ...(mine ? [mine] : []),
            ...(own_(c) ? (parts.current.book[c.id]?.last ?? []) : []).slice(
              0,
              10,
            ),
          ]
        runs.forEach((r, i) => {
          try {
            const path = unpack(r.path)
            if (path.length < 10) return
            ghosts.push({
              path,
              prop: engine.make(
                outfit(parts.current.ride).map((b): Bit => {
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
        // Up for as long as there is another time through it, and out of the way
        // of the gold one.
        gates.forEach((g, i) =>
          g.show(arch.lastIndexOf(i) > mark && i !== arch[mark]),
        )
        if (!c || !next || mark >= c.gates.length) return next?.show(false)
        const [u, w] = c.gates[min(mark + 1, c.gates.length - 1)],
          [q, r] = c.gates[max(0, mark - 1)],
          [gx, gz] = c.gates[mark]
        next.at(
          gx,
          spec_().wet ? 0 : (map.low(gx, gz) ?? engine.height(gx, gz)),
          gz,
          atan2(u - q, w - r),
        )
      }
      // Mid-race, back to the last gate with the clock still going.
      back.current = () => {
        const c = parts.current.course
        if (!c || t <= 0 || done || !line.length) return begin()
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
      restart.current = begin
      return {
        key(k) {
          if (k === "h") {
            honk()
            return true
          }
          if (k === "v") {
            turnView()
            return true
          }
          if (k === "r") {
            if (parts.current.course) back.current()
            else m?.rescue()
            return true
          }
        },
        frame(dt, now) {
          const { course: c, job, ready_, plain } = parts.current,
            want = parts.current.ride + job + (c?.id ?? "") + plain
          if (want !== key) {
            key = want
            begin()
          }
          if (!m) return
          const s = m.spec,
            racing = !!c,
            { x: sx, y: sy } = kit.steer(),
            { held, stick } = kit,
            bike = s.kind === "bike",
            halt =
              kit.busy() ||
              ready_ ||
              (racing && (t < 0 || done)) ||
              (job === "curds" && !to) ||
              (job === "stunt" && left <= 0)
          if (m.view !== parts.current.look) m.turnView(parts.current.look)
          p.x = halt ? 0 : sx
          p.gas = halt
            ? 0
            : max(-1, min(1, sy - stick.y + (held.has("go") ? 1 : 0)))
          p.y = halt ? 0 : bike ? stick.y : sy
          p.boost = !halt && held.has("shift")
          p.odd = !halt && held.has(" ")
          p.low = !halt && held.has("c")
          p.drag = kit.drag().x
          if (racing && !done && !ready_) {
            t += dt
            const n = Math.ceil(-t)
            if (n !== said && n <= 3) {
              said = n
              shout(n > 0 ? String(n) : n === 0 ? "Go!" : "")
              if (n >= 0) flight.sfx(n ? "tap" : "bells")
              // On the gas just as it says go, and it leaps off the line.
              if (n === 0 && down > -0.45) {
                m.launch(down > -0.2 ? 1.25 : 0.8)
                nag(down > -0.2 ? "Perfect start" : "Good start")
                setTimeout(() => nag(said_), 1200)
              }
            }
            if (t < 0) {
              const on = held.has("go") || held.has("w") || sy - stick.y > 0.5
              if (!on) down = -9
              else if (down < -8) down = t
            }
          }
          const free = m.frame(kit.busy() ? 0 : dt, now, p, halt),
            { yaw, v } = m.me,
            gas = p.gas
          ;({ x, y, z } = m.me)
          if (boostBar.current)
            boostBar.current.style.scale = m.tank.toFixed(3) + " 1"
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
            m!.fill(0.55)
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
            m.among(
              t < 0
                ? []
                : bots.map((b, i) => ({
                    i: -1 - i,
                    x: b.x,
                    z: b.z,
                    vx: sin(b.yaw) * b.v,
                    vz: cos(b.yaw) * b.v,
                  })),
            )
            let ahead = 0
            bots.forEach((b) => {
              const sharp_ = edge(1),
                top = pace_ * b.fast,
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
                // They wait for you less, and chase you harder, the higher it goes.
                pull = max(
                  -0.16 * (1 - sharp_ * 0.7),
                  min(0.13 + sharp_ * 0.09, -gap * 0.005),
                )
              const go =
                t < 0 || b.home
                  ? 0
                  : top *
                    (1 + pull) *
                    (1 - min(0.45, bend * (0.68 - sharp_ * 0.24)))
              b.v += (go - b.v) * min(1, dt * (go > b.v ? 0.9 : 2.2))
              b.d = min((line.length - 2) * 2, b.d + b.v * dt)
              if (b.d >= (line.length - 3) * 2 && !b.home) b.home = t
              // Just ahead of you, a good one covers the way past.
              if (
                sharp_ > 0.3 &&
                gap > 2 &&
                gap < 16 &&
                !done &&
                Math.random() < dt * sharp_ * 2.4
              ) {
                const lx = bx - ax,
                  lz = bz - az,
                  ll = hypot(lx, lz) || 1,
                  mine_ = (-(x - ax) * lz + (z - az) * lx) / ll,
                  wide_ = c.wide > 15 ? 9 : 2.8
                b.want = max(-wide_, min(wide_, mine_))
              } else if (Math.random() < dt * 0.4)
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
                m!.shove(
                  -(du / near) * (room - near) * 0.5,
                  -(dw / near) * (room - near) * 0.5,
                )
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
                max(-0.4, min(0.4, turn)) * (s.kind === "bike" ? 0.8 : 0.1),
              )
              if (b.home ? done : b.d > got * 2) ahead++
            })
            if (!done && ahead + 1 !== spot_) rank((spot_ = ahead + 1))
          }
          if (to && !halt) {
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
              done = true
              to = null
              token?.drop()
              token = null
              line = []
              tell(null)
              flight.sfx("horn")
              const g = grade("curds", cash)
              sum({ n: dropped, cash, g, best: won("curds", cash) })
              count("/curds")
              if (cash) earn("curds", cash * 1.2, "Curd run", starred(g))
            }
          }
          if (job === "stunt" && !halt) {
            left -= dt
            if (left <= 0) {
              flight.sfx("horn")
              // Whatever was still going counts.
              score += m.dial.points
              const g = grade("stunts", score)
              clap({ score, g, top: named, best: won("stunts", score) })
              count("/stunts")
              if (score)
                earn(
                  "stunt-run",
                  min(110, score / 130),
                  "Trick show",
                  starred(g),
                )
            }
          }
          if (purse.current) {
            const say =
              job === "stunt" ? score.toLocaleString("en-US") : "$" + cash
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
              cops: engine.law.law.cops,
              zoom: s.wet ? 0.28 : 0.62,
              line: (c && !done) || to ? line : undefined,
              from: got,
              dots:
                job === "stunt"
                  ? ramps.map((r) => ({ x: r.x, z: r.z, ink: "#ffd04a" }))
                  : bots.map((b, i) => ({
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
                const was = best(book_(c)),
                  spot = 1 + bots.filter((b) => b.home && b.home < t).length,
                  g = grade(
                    "race-" + c.id,
                    [0, 100, 70, 40, 20, 10][spot] ?? 10,
                  )
                finish({
                  g,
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
                      ...starred(g),
                      races: 1,
                      ...(place < 4 ? { podium: 1 } : {}),
                      ...(was && t < was.time ? { best: 1 } : {}),
                    },
                  )
                }
                if (!was || t < was.time)
                  try {
                    localStorage.setItem(
                      "madison-run-" + book_(c),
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
          kit.view(free)
          // Straight onto the page: sixty of these a second is a lot of React.
          const [a_, b_] = [clockFace.current, dial.current],
            d = m.dial,
            fast = d.mph + " mph",
            when = clock(max(0, job !== "race" ? left : done ? took : t))
          if (b_ && b_.textContent !== fast) b_.textContent = fast
          turnCog(b_?.parentElement ?? null, d)
          if (a_ && a_.textContent !== when) a_.textContent = when
          if (trick.current) {
            trick.current.hidden = !d.trick
            const [b, q] = Array.from(trick.current.children),
              worth_ =
                d.points.toLocaleString("en-US") +
                (d.times > 1 ? " x" + d.times : "")
            if (d.trick && b.textContent !== d.trick) b.textContent = d.trick
            if (d.trick && q.textContent !== worth_) q.textContent = worth_
          }
          if (level.current) level.current.hidden = d.tilt > 2
          if (pin.current && d.tilt < 2) {
            pin.current.style.left = max(0, min(100, 50 + d.tilt * 50)) + "%"
            pin.current.dataset.good = String(abs(d.tilt) < 0.34)
          }
        },
        stop() {
          offLevel()
          removeEventListener(EVENT, redo)
          removeEventListener(TUNED, redo)
          tidy()
          dust.drop()
          engine.thin(null)
          engine.crossing(null)
        },
      }
    },
    leave,
  )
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
  const board = course ? (book[course.id]?.best ?? []) : [],
    honk = () =>
      void flight.sfx(
        (builds()[parts.current.ride]?.horn ??
          garage[parts.current.ride].horn ??
          "horn") as SoundName,
      ),
    turnView = () => {
      const to = looks[(looks.indexOf(parts.current.look) + 1) % looks.length]
      keepLook(to)
      see(to)
    },
    // From the line again, on whatever it was.
    go = () => {
      line_(false)
      try {
        localStorage.setItem(
          PICKED,
          JSON.stringify({ ...picked(), [course?.id ?? job]: ride }),
        )
      } catch {}
      restart.current()
    },
    choose = () => {
      restart.current()
      line_(true)
    },
    change = (j: Job, c: Course | null) => {
      take(j)
      race(c)
      pick(usual(j, c))
      line_(true)
    },
    roam = () =>
      dispatchEvent(
        new CustomEvent("explore", { detail: "roam:ride-" + ride }),
      ),
    can = rides
      .filter((r) => fits(r, job, course))
      .sort(
        (a, b) =>
          Number(b === course?.ride) - Number(a === course?.ride) ||
          Number(unlocked(b)) - Number(unlocked(a)) ||
          cost(a) - cost(b),
      ),
    title = course?.name ?? (job === "curds" ? "Curd run" : "Trick show"),
    kind = garage[ride].kind,
    running = !ready_ && !end && !tally && !bow && state === "ready"
  return (
    <Stage
      title={state !== "ready" ? "Turning the key" : title}
      line={
        ready_
          ? undefined
          : course
            ? `${place ? nth(place) + " of 5. " : ""}Gate ${min(at + 1, course.gates.length)} of ${course.gates.length}`
            : job === "curds"
              ? "Fetch hot curds, drop them off, keep the tips"
              : "Wheelies, flips and ramps. Longer runs are worth more"
      }
      leave={leave}
      play={{
        name: title,
        keys: kind === "sail" ? "sailing" : kind,
        thumbs: lessons[kind][1],
        live: running,
        again: go,
        choose,
      }}
      pad={running ? (kind === "bike" ? true : "x") : undefined}
      right={running ? thumbs[kind] : undefined}
      tools={
        <>
          <button onClick={turnView}>View: {lookNames[look]}</button>
          <button onClick={honk}>Honk</button>
          <button
            onClick={() =>
              dispatchEvent(new CustomEvent("explore", { detail: "juke" }))
            }
          >
            Radio
          </button>
        </>
      }
    >
      <div className="dash" aria-hidden hidden={ready_}>
        <b ref={clockFace}>0:00.0</b>
        {job !== "race" && <b ref={purse}>0</b>}
        <span ref={dial}>0 mph</span>
        <Cog />
        <span className="tank">
          <i ref={boostBar} />
        </span>
      </div>
      <div className="rideTrick" ref={trick} hidden aria-hidden>
        <b />
        <span />
        <i className="rideLevel" ref={level} hidden>
          <i ref={pin} />
        </i>
      </div>
      {!course && !ticket && !ready_ && <Wanted stars={stars} line={tip_} />}
      {ticket && <TicketCard ticket={ticket} close={() => write(null)} />}
      {running && (
        <div className="miniMap still" aria-hidden>
          <canvas ref={chart} />
        </div>
      )}
      {course && running && (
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
      {order && running && (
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
      {ready_ && state === "ready" && (
        <StartCard
          id={gameId(job, course) ?? ""}
          name={title}
          line={
            course?.line ??
            (job === "curds"
              ? "Eighty seconds. Pick up hot curds, drop them off, keep the tips."
              : "Ninety seconds on State Street, six ramps, any trick you like.")
          }
          wet={/hull|paddle|sail/.test(kind)}
          keys={kind === "sail" ? "sailing" : kind}
          thumbs={lessons[kind][1]}
          start={go}
          leave={leave}
          verb={course ? "Race" : "Play"}
          modes={[
            ...courses.map((c): Mode => [c.id, c.name, c.line, "r-" + c.id]),
            [
              "curds",
              "Curd run",
              "Hot curds, all over town, against the clock",
              "curds",
            ],
            ["stunt", "Trick show", "Six ramps on State Street", "v-monster"],
          ]}
          mode={course?.id ?? job}
          choose={(m) =>
            m === "curds" || m === "stunt"
              ? change(m, null)
              : change(
                  "race",
                  courses.find((c) => c.id === m)!,
                )
          }
          more={
            <button className="starterElse" onClick={roam}>
              Just drive around
            </button>
          }
        >
          <div className="lineupRow" role="group" aria-label="What to take">
            {can.map((r) => (
              <button
                key={r}
                aria-pressed={r === ride}
                ref={(el) => {
                  if (el && r === ride && !el.dataset.seen) {
                    el.dataset.seen = "true"
                    el.scrollIntoView({ inline: "center", block: "nearest" })
                  }
                }}
                onClick={() =>
                  unlocked(r)
                    ? pick(r)
                    : dispatchEvent(
                        new CustomEvent("explore", { detail: "shop:" + r }),
                      )
                }
              >
                <RideStill ride={r} dark={!unlocked(r)} />
                <span>{garage[r].name}</span>
                {!unlocked(r) && (
                  <small>
                    <Curd size={14} /> {cost(r)}
                  </small>
                )}
              </button>
            ))}
          </div>
        </StartCard>
      )}
      {bow && (
        <Finale
          name="Trick show"
          big={bow.score}
          fresh={bow.score >= bow.best && bow.score > 0}
          line={
            bow.score === 0
              ? "Ninety seconds on two wheels, both of them on the ground."
              : `Best run: ${bow.top || "still going at the bell"}.`
          }
          g={bow.g}
          next={go}
          rows={bow.best > 0 ? [["Your best", bow.best]] : []}
          again={{ label: "Again", go }}
          others={[{ label: "Change ride", go: choose }]}
        />
      )}
      {tally && (
        <Finale
          name="Curd run"
          big={"$" + tally.cash}
          fresh={tally.cash >= tally.best && tally.cash > 0}
          line={
            tally.n === 0
              ? "Nobody got their curds. It happens."
              : "That’s the clock. Everything still in the back is yours."
          }
          g={tally.g}
          next={go}
          rows={[
            [tally.n === 1 ? "Delivery" : "Deliveries", tally.n],
            ["Best night", "$" + Math.max(tally.best, tally.cash)],
          ]}
          again={{ label: "Work another shift", go }}
          others={[{ label: "Just drive", go: roam }]}
        />
      )}
      {call && !end && (
        <p
          className={"callout" + (call.length > 6 ? " medium" : "")}
          key={call}
        >
          {call}
        </p>
      )}
      {end && course && (
        <Finale
          name={course.name}
          big={clock(end.time)}
          won={end.place === 1}
          fresh={!end.was || end.time < end.was}
          line={
            (end.place === 1
              ? "First across the line. "
              : `${nth(end.place)} of five. `) +
            (!end.was
              ? "That’s the time to beat."
              : end.time < end.was
                ? `Your best, by ${(end.was - end.time).toFixed(1)} seconds.`
                : `${(end.time - end.was).toFixed(1)} seconds off your best.`)
          }
          g={end.g}
          next={go}
          again={{ label: "Race again", go }}
          others={[
            ...(plain && !isStock(ride)
              ? [{ label: "Use my parts", go: () => stock(false) }]
              : []),
            { label: "Change ride", go: choose },
          ]}
        >
          <section className="fnBoard">
            {board.length > 0 && ride === course.ride && (
              <ol>
                {board.slice(0, 5).map((r, i) => (
                  <li key={i}>
                    {r.name} <span>{clock(r.time)}</span>
                  </li>
                ))}
              </ol>
            )}
            {ride !== course.ride ? (
              <p>
                The shared board is for the{" "}
                {garage[course.ride].name.toLowerCase()}. This one is your own
                record.
              </p>
            ) : !plain && !isStock(ride) ? (
              <p>
                The shared board is for factory parts, and yours are better than
                that.{" "}
                <button className="plainKey" onClick={() => stock(true)}>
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
          </section>
        </Finale>
      )}
    </Stage>
  )
}
