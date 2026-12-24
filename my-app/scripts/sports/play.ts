// Bots for the sports played out in the city, without a picture. Checks that
// each one can be played, won and finished, and that every golf hole goes in.
// npx esbuild scripts/sports/play.ts --bundle --platform=node --format=esm --outfile=/tmp/sports.mjs && node /tmp/sports.mjs
Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem() {} },
  document: { documentElement: { dataset: {} } },
  innerWidth: 1200,
  innerHeight: 800,
  addEventListener() {},
  dispatchEvent() {},
})
import {
  hands,
  type Field,
  type Frame,
  type Hands,
  type Sport,
} from "../../components/madison/play"
import { course, HIT, roll, type Ball } from "../../components/madison/putt"
import { keeping } from "../../components/madison/saves"
import { volley } from "../../components/madison/sand"
import { shootout } from "../../components/madison/puck"
import { hill } from "../../components/madison/slope"
import { kicking } from "../../components/madison/boot"
import { spotKicks } from "../../components/madison/pitch"
import { mendota } from "../../components/madison/climb"
import { eights, rhythm } from "../../components/madison/crew"
import { scooping } from "../../components/madison/cone"
import { digging } from "../../components/madison/bones"
import { skate } from "../../components/madison/rink"
import { rally } from "../../components/madison/rally"

const thing = () => ({ at() {}, show() {}, drop() {}, pose() {} })
const bascom = (x: number) => 27 - 17 * Math.tanh((x + 1462) / 62) * 1
// Where the last game's things were put, so a bot can see them.
let made: number[][] = [],
  people: { x: number; y: number; z: number }[] = []
const engine = {
  make: () => {
    const at: number[] = []
    made.push(at)
    return { ...thing(), at: (...a: number[]) => void Object.assign(at, a) }
  },
  figure: () => {
    const p = { x: 0, y: 0, z: 0 }
    people.push(p)
    return {
      ...thing(),
      pose: (q: typeof p) => void Object.assign(p, { x: q.x, y: q.y, z: q.z }),
    }
  },
  swarm: () => ({
    set(...a: number[]) {
      if (a.some((v) => !Number.isFinite(v))) throw new Error("not a number")
    },
    draw() {},
    drop() {},
  }),
  height: (x: number, z: number) =>
    x > -1620 && x < -1300 && z > -140 && z < 0 ? bascom(x) : 10.8,
  empty() {},
  fell() {},
}
function play(
  name: string,
  make: (w: Field) => Sport,
  brain: (
    f: Frame,
    t: number,
    k: Hands,
    said: string[],
  ) => { x?: number; y?: number; main?: boolean; second?: boolean },
  most = 900,
) {
  made = []
  people = []
  const said: string[] = [],
    k = hands()
  let end: { score: number; rows: [string, string][] } | null = null
  const s = make({
    engine,
    ground: { low: () => null },
    body: [],
    hands: k,
    sound() {},
    shout: (x: string) => said.push(x),
    done: (r: typeof end) => (end = r),
  } as unknown as Field)
  let t = 0,
    f = s.frame(1 / 60, 0)
  for (; t < most && !end; t += 1 / 60) {
    const b = brain(f, t, k, said),
      main = !!b.main,
      second = !!b.second
    k.x = b.x ?? 0
    k.y = b.y ?? 0
    k.hits = main && !k.main ? 1 : 0
    k.lets = !main && k.main ? 1 : 0
    k.hits2 = second && !k.second ? 1 : 0
    k.main = main
    k.second = second
    f = s.frame(1 / 60, t)
    if (![...f.eye, ...f.look, f.fov].every(Number.isFinite))
      throw new Error(name + " camera")
  }
  const e = end as { score: number; rows: [string, string][] } | null
  console.log(
    name.padEnd(24),
    e ? e.score : "NO END",
    Math.round(t) + "s",
    JSON.stringify(e?.rows),
    said.slice(-7).join(" / "),
  )
  s.drop()
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
// ---------------------------------------------------------------------- golf
for (const h of course) {
  // The fewest strokes a patient search can find.
  let best = 99
  for (let go = 0; go < 60; go++) {
    const b: Ball = { x: h.tee[0], z: h.tee[1], vx: 0, vz: 0 }
    let time = rnd(0, 20),
      n = 0
    while (n < 7) {
      let pick: Ball | null = null,
        near = 1e9,
        inn = false
      for (let i = 0; i < 60; i++) {
        const q = { ...b },
          a = rnd(-Math.PI, Math.PI),
          v = 0.7 + rnd(0.1, 1) ** 2 * HIT
        q.vx = Math.sin(a) * v
        q.vz = Math.cos(a) * v
        let r = ""
        for (let j = 0; j < 1400; j++) {
          r = roll(h, q, 1 / 120, time + j / 120)
          if (r === "cup" || r === "water") break
          if (j > 60 && Math.hypot(q.vx, q.vz) < 0.09) break
        }
        if (r === "water") continue
        if (r === "cup") {
          pick = q
          inn = true
          break
        }
        // Round corners, straight-line distance lies a little; good enough.
        const round = h.name === "The Terrace" && q.x < 0.6 && q.z < 7,
          d = round ? 20 - q.z : Math.hypot(q.x - h.cup[0], q.z - h.cup[1])
        if (d < near) {
          near = d
          pick = q
        }
      }
      n++
      time += 5
      if (inn) break
      if (pick) Object.assign(b, { x: pick.x, z: pick.z, vx: 0, vz: 0 })
    }
    best = Math.min(best, n)
  }
  console.log(
    "hole".padEnd(10),
    h.name.padEnd(18),
    "par",
    h.par,
    "best found",
    best,
  )
}
// -------------------------------------------------------------------- sports
for (const good of [true, false]) {
  const tag = good ? ", good" : ", clumsy"
  let bx = 0,
    bz = 0,
    by = 0
  play("in goal" + tag, keeping, () => {
    const [x, y, z] = made[0],
      me = people[0],
      vx = (x - bx) * 60,
      s = vx < -4 ? (x + 2689 - 0.7) / -vx : 9,
      tz = z + (z - bz) * 60 * s,
      ty = y + (y - by) * 60 * s - 4.9 * s * s - 11.4
    bx = x
    by = y
    bz = z
    if (s > (good ? 0.62 : 0.3) || s < 0) return {}
    const dz = tz - me.z
    return {
      x: Math.max(-1, Math.min(1, dz * 1.4)),
      y: Math.max(-1, Math.min(1, (ty - 1.25) * 0.8)),
      main: Math.abs(dz) > 0.7 && s < 0.36,
    }
  })
  play("volleyball" + tag, volley, (f, t) => {
    if (f.main === "Hold to serve") return { main: f.bar < 0.66 }
    const green = f.bar >= f.lo && f.bar <= f.hi
    return {
      x: f.main === "Spike" ? (Math.floor(t) % 2 ? 0.9 : -0.9) : 0,
      main: good ? green && t % 0.3 > 0.05 : f.bar > 0.3 && t % 0.7 > 0.4,
    }
  })
  let wound = 0
  play("shootout" + tag, shootout, (f, t) => {
    if (f.main) wound += 1 / 60
    else wound = 0
    void t
    const at = good ? 1.9 : 1.2,
      goalie = people[1].z + 261,
      open = goalie > 0 ? -0.8 : 0.8
    return {
      x:
        wound > at
          ? good
            ? open
            : 0.5
          : wound > at - 0.6 && good
            ? -open * 0 + 0.9
            : 0,
      y: good ? 0.3 : 0,
      main: wound > at && wound < at + (good ? 0.4 : 0.9),
    }
  })
  play("ski" + tag, hill, (f, t) => ({
    x: Math.sin(t * 1.3) * 0.7,
    y: f.small.includes("0:0") ? 0 : good ? 0.2 : 0.6,
    main: f.main === "Go" ? t % 0.5 > 0.3 : t % 4 < 0.6,
  }))
  play("field goals" + tag, kicking, (f, t) => {
    const w = /Wind (\d+) (.)/.exec(f.small),
      push = w ? (Number(w[1]) / 2.2) * (w[2] === "→" ? 1 : -1) : 0
    if (f.main === "Hold")
      return {
        x: good
          ? -Math.sign(push) * (t % 1.2 < Math.abs(push) * 0.04 ? 1 : 0)
          : 0,
        main: t % 1.2 > 1.05,
      }
    if (f.main === "Let go")
      return { main: f.bar < (good ? Math.min(0.88, f.lo + 0.08) : 0.7) }
    // Stops the needle as it comes through the middle.
    return { main: good ? Math.abs(Math.sin(t * 9)) > 0.99 : t % 0.4 > 0.3 }
  })
  play("spot kicks" + tag, spotKicks, (f, t) => {
    if (f.main === "Hold")
      return {
        x: Math.floor(t / 4) % 2 ? 0.7 : -0.7,
        y: 0.3,
        main: t % 1.4 > 1.2,
      }
    return { main: f.bar < (good ? 0.7 : 0.5) }
  })
  play("tennis" + tag, rally, (f, t) => {
    if (f.main === "Toss") return { main: t % 0.6 > 0.4 }
    const green = f.bar > (f.lo + f.hi) / 2 - 0.05 && f.bar < f.hi
    return {
      x: Math.floor(t / 2) % 2 ? 0.8 : -0.8,
      main: good ? green : f.bar > f.lo - 0.2 && t % 0.3 > 0.15,
    }
  })
}

// ------------------------------------------------------------ the wall, slowly
for (const [name, every] of [
  ["climb good", 0.55],
  ["climb slow", 1.6],
] as const) {
  let last = 0
  play(name, mendota, (f, t) => {
    const go = f.main === "Reach" && t - last > every
    if (go) last = t
    return { main: go, second: f.second === "Chalk up" && !go && f.bar < 0.6 }
  })
}
// ---------------------------------------------------------------- eight oars
for (const [name, slop] of [
  ["crew good", 0.04],
  ["crew rough", 0.3],
] as const) {
  let miss = 0
  play(name, eights, (f, t, k) => {
    const mid = (f.lo + f.hi) / 2
    if (f.main === "Hold") {
      if (f.bar < 0.1) miss = rnd(-slop, slop)
      return { main: f.bar >= mid + miss, y: 0.15 }
    }
    if (f.main === "Let go") {
      if (f.bar < 0.1) miss = rnd(-slop, slop)
      return { main: f.bar < mid + miss, y: 0.15 }
    }
    return {}
  })
}
void rhythm
// -------------------------------------- scoops at random, and a sweep of sand
play("scoop asleep", scooping, () => ({}))
play("scoop random", scooping, (_, t) => ({
  main: Math.floor(t * 4) % 2 === 0,
  second: Math.floor(t) % 3 === 0,
  x: Math.sin(t),
}))
play("dig sweep", digging, (_, t) => ({
  main: true,
  x: Math.sin(t * 1.1) > 0 ? 1 : -1,
  y: Math.sin(t * 0.21) > 0 ? 1 : -1,
  second: Math.random() < 0.02,
}))
play("skate flips", skate, (f, t) => ({
  y: 1,
  main: t % 4 < 0.6,
  second: t % 4 > 0.68 && t % 4 < 0.72,
}))
