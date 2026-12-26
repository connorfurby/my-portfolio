// Bots for the sports played out in the city, without a picture. Checks that
// each one can be played, won and finished, and that every golf hole goes in.
// npx esbuild scripts/sports/play.ts --bundle --platform=node --format=esm --outfile=/tmp/sports.mjs && node /tmp/sports.mjs
import { made, people, play } from "./rig"
import { type Field, type Sport } from "../../components/madison/play"
import { keeping } from "../../components/madison/saves"
import { volley } from "../../components/madison/sand"
import { shootout } from "../../components/madison/puck"
import { hill } from "../../components/madison/slope"
import { kicking } from "../../components/madison/boot"
import { derby } from "../../components/madison/bat"
import { cornhole } from "../../components/madison/bags"
import { tenPins } from "../../components/madison/lanes"
import { twoMinutes } from "../../components/madison/drill"
import { jumpAround, write } from "../../components/madison/jump"
import {
  choose as pickLevel,
  step,
  twisted,
} from "../../components/madison/ladder"
import { spotKicks } from "../../components/madison/pitch"
import { mendota } from "../../components/madison/climb"
import { eights, rhythm } from "../../components/madison/crew"
import { scooping } from "../../components/madison/cone"
import { digging } from "../../components/madison/bones"
import { skate } from "../../components/madison/rink"
import {
  eightBall,
  choose,
  racked,
  roll as knock,
  type Told,
} from "../../components/madison/pool"
import { pingPong } from "../../components/madison/pong"
import {
  fourTable,
  chessTable,
  checkerTable,
} from "../../components/madison/tables"
import { rally } from "../../components/madison/rally"

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
// ------------------------------------------------- the newest five, by level
const ONLY = (globalThis as unknown as { process: { argv: string[] } }).process
  .argv[2]
for (const id of ["bat", "bags", "lanes", "drill", "jump"])
  for (const level of [1, 5, 10])
    for (const slop of [0.3, 1]) {
      pickLevel("" + id, level)
      step("" + id, level)
      const tag = `${id} ${level} ${slop < 1 ? "good" : "rough"}`
      let miss = 0,
        since = 0
      if (id === "bat") {
        let when = 0,
          went = false,
          ax = 0,
          ay = 1
        play(tag, derby, (f, t) => {
          if (f.main !== "Swing") {
            went = false
            miss = rnd(-0.09, 0.09) * slop
            return {}
          }
          // The ball is the third thing made: how far off it still is.
          const [x = -1287, y = 11, z = -259] = made[0],
            away = -259 - z,
            v = (when - away) * 60
          when = away
          const soon = v > 2 ? away / v : 9
          if (soon < 0.115 + miss && away < 12 && away > -2) went = true
          // Follows it, and stays a touch under.
          const go = v > 2 && v < 60 ? 1 : 0,
            far = (n: number) => Math.max(-1, Math.min(1, n * 9)) * go,
            kx = far(x + 1287 - ax + miss * 1.5),
            ky = far(y - 10.9 - 0.07 - ay + miss * 1.5)
          ax += (kx * 1.7) / 60
          ay += (ky * 1.7) / 60
          return { main: went, x: kx, y: ky }
        })
      } else if (id === "bags")
        play(
          tag,
          cornhole,
          (f) => {
            if (f.main === "Hold") {
              miss = rnd(-0.1, 0.1) * slop
              return { main: true }
            }
            const mid = f.hi ? (f.lo + f.hi) / 2 : 0.55
            return { main: f.main === "Let go" && f.bar < mid + miss }
          },
          3000,
        )
      else if (id === "lanes")
        play(
          tag,
          tenPins,
          (f, t) => {
            if (f.main === "Let go") return { main: f.bar < 0.75 + miss }
            if (f.main === "Stand here") {
              since = t
              miss = rnd(-0.2, 0.2) * slop
              return { main: t % 0.4 > 0.3 }
            }
            const rate = 1.7 + ((level - 1) / 9) * 1.3
            return { main: (t - since) * rate > Math.PI + miss * 1.5 }
          },
          3000,
        )
      else if (id === "drill")
        play(tag, twoMinutes, (f, t) => {
          if (f.main === "Hike") {
            miss = t + rnd(1.3, 2.6)
            return { main: t % 0.8 > 0.6 }
          }
          return {
            main: f.main === "Let go" ? f.bar < 0.35 * slop + 0.05 : t > miss,
            second: t % 1.1 > 0.9,
            y: f.main ? 0 : 1,
          }
        })
      else {
        const l = (level - 1) / 9,
          pace = (1.75 + l) * (twisted("quick") ? 1.12 : 1),
          song = write(level, 0.12 + l * 0.6, 26).map((b) => ({
            ...b,
            when: (b.at + 1) / pace + rnd(-0.13, 0.13) * slop,
          }))
        let left = false
        play(
          tag,
          (w) => {
            const s = jumpAround(w),
              f = s.frame
            s.frame = (dt, t) => {
              w.hands.hitsL = left ? 1 : 0
              return f(dt, t)
            }
            return s
          },
          (f, t) => {
            const on = (lane: number) =>
              song.some((b) => b.lane === lane && Math.abs(b.when - t) < 0.009)
            left = on(0)
            return { main: on(2), second: on(1) }
          },
        )
      }
    }

if (ONLY === "new")
  (globalThis as unknown as { process: { exit(): void } }).process.exit()
// ---------------------------------------------------------------------- golf
// Has a script of its own: scripts/sports/golf.ts.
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
for (const [name, every, slop] of [
  ["climb good", 0.45, 0.05],
  ["climb rough", 0.9, 0.2],
  ["climb spam", 0, 0],
] as const) {
  for (const level of [1, 5, 10]) {
    let last = 0,
      miss = 0
    pickLevel("climb", level)
    step("climb", level)
    play(name + " " + level, mendota, (f, t) => {
      // Somebody leaning on the button, over and over, should get nowhere.
      if (!every) return { main: Math.floor(t * 8) % 2 === 0 }
      if (f.main === "Let go") {
        last = t
        return { main: f.bar < (f.lo + f.hi) / 2 + miss }
      }
      const go = f.main === "Hold" && t - last > every
      if (go) miss = rnd(-slop, slop)
      return { main: go, second: f.second === "Chalk up" && !go && f.bar < 0.6 }
    })
  }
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
// Somebody who works along the rows and only swings the hammer at rock.
let heard = 0
play("dig careful", digging, (_, t, _k, said) => {
  const rock = said.length > heard && said[said.length - 1].startsWith("Rock")
  heard = said.length
  const lap = t % 34
  return {
    main: t % 0.16 < 0.12,
    second: rock,
    x: Math.sin(t * 1.65) > 0 ? 0.9 : -0.9,
    y: lap < 17 ? 0.11 : -0.11,
  }
})
play("skate flips", skate, (f, t) => ({
  y: 1,
  main: t % 4 < 0.6,
  second: t % 4 > 0.68 && t % 4 < 0.72,
}))

// ------------------------------------------------------------- the games room
{
  // Every ball stays on the table or goes in a hole, however hard it is hit.
  let sunk = 0,
    bad = 0,
    long = 0
  for (let g = 0; g < 200; g++) {
    const b = racked(),
      told: Told = { first: 0, sunk: [], rail: false, knock: 0 }
    b[0].vx = rnd(-0.4, 0.4)
    b[0].vz = rnd(3, 5.6)
    let t = 0
    for (; t < 20 && b.some((v) => v.vx || v.vz); t += 0.003)
      knock(b, 0.003, told)
    long = Math.max(long, t)
    sunk += told.sunk.length
    if (
      b.some(
        (v) =>
          !v.in &&
          (Math.abs(v.x) > 1.4 ||
            Math.abs(v.z) > 2.72 ||
            !Number.isFinite(v.x)),
      )
    )
      bad++
    choose(
      b.map((v) => ({ ...v, in: v.n ? v.in : false })),
      1,
    )
  }
  console.log(
    "breaks: sunk",
    sunk / 200,
    "lost balls",
    bad,
    "longest",
    long.toFixed(1),
  )
}
play(
  "pool, hits anything",
  eightBall,
  (f, t) => ({ main: f.main === "Hold" && t % 1.6 < 1, x: 0 }),
  2400,
)
for (const [name, slop] of [
  ["pong good", 0.03],
  ["pong rough", 0.2],
] as const) {
  for (const level of [1, 5, 10])
    for (const shot of [0, 1, 2, 3, 4, 9]) {
      pickLevel("pong", level)
      step("pong", level)
      let miss = 0
      play(
        name + " " + level + " " + (shot < 9 ? shot : "mixed"),
        pingPong,
        (f, t) => {
          // Mixed play chops until something pops up, then hits it.
          const hot = f.picks?.[1].note ?? "",
            pick =
              shot < 9 ? shot : hot === "Now!" ? 1 : /[23]/.test(hot) ? 1 : 3
          if (f.main === "Serve")
            return { main: t % 0.6 < 0.3, x: Math.sin(t * 3) }
          if (f.bar < 0.1) miss = rnd(-slop, slop)
          return {
            main: f.bar >= 0.78 + miss && f.bar < 1,
            x: Math.sin(t * 5),
            pick,
          }
        },
      )
    }
}
for (const [name, make] of [
  ["four", fourTable],
  ["chess", chessTable],
  ["checkers", checkerTable],
] as const)
  play(
    name + " at random",
    make as (w: Field) => Sport,
    (f, t) => ({
      main: Math.floor(t * 6) % 2 === 0 && Math.random() < 0.9,
      x: Math.floor(t * 5) % 3 === 0 ? 0 : Math.random() < 0.5 ? -1 : 1,
      y: Math.floor(t * 5) % 3 === 0 ? 0 : Math.random() < 0.5 ? -1 : 1,
    }),
    4000,
  )
