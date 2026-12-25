// Bots for the quarterback game, by themselves: who wins, by how much, and
// whether it always ends.
// npx esbuild scripts/sports/football.ts --bundle --platform=node --format=esm --outfile=/tmp/qb.mjs && node /tmp/qb.mjs
import { play } from "./rig"
import { quarterback } from "../../components/madison/gridiron"
import { choose as pickLevel, step } from "../../components/madison/ladder"

// A quarterback who reads the field about as well as somebody on a couch. Three
// kinds: he hurries, he waits for "Open", or he only ever hands it off.
const levels = [1, 3, 5, 8, 10]
for (const kind of ["waits", "hurries", "runs"] as const)
  for (const level of levels) {
    let won = 0,
      us = 0,
      they = 0
    const n = 12
    for (let i = 0; i < n; i++) {
      pickLevel("gridiron", level)
      step("gridiron", level)
      let since = 0,
        hold = -1,
        was = "",
        tap = 0
      const e = play(
        `quarterback ${kind} ${level}`,
        quarterback,
        (f, t) => {
          const now = f.main + f.second + (f.picks?.[0].name ?? "")
          if (now !== was) {
            since = t
            was = now
            hold = -1
          }
          const wait = t - since
          tap = tap ? 0 : 1
          if (f.main === "Show me more") {
            const all = f.picks!
            if (wait < 0.4) return {}
            if (all.length > 4 && !["Fake"].includes(all[4].note!))
              return { pick: 4 }
            return {
              pick: kind === "runs" ? 3 : Math.floor(Math.random() * 3),
            }
          }
          if (f.main === "Snap") return { main: wait > 0.5 }
          if (f.main === "Kick it")
            return { main: wait > 0.5 && f.bar > f.lo && f.bar < f.hi }
          if (f.main === "Dive" || f.main === "Hurdle")
            return {
              y: 1,
              fast: true,
              x: Math.sin(t * 2) * 0.4,
              second: f.main === "Hurdle" && Math.random() < 0.03,
            }
          if (f.picks) {
            if (hold >= 0)
              return t - since > 9e9 ? {} : { held: tap ? hold : -1 }
            const open = f.picks.findIndex((q) => q.note === "Open"),
              can = f.picks
                .map((q, i) => (q.note === "x" ? -1 : i))
                .filter((q) => q >= 0)
            if (wait > (kind === "waits" ? 1.3 : 0.7)) {
              if (kind === "waits" && open >= 0) hold = open
              else if (kind !== "waits" || wait > 2.3)
                hold = can[Math.floor(Math.random() * can.length)]
              if (hold >= 0) return { pick: hold, held: hold }
            }
          }
          return {}
        },
        1500,
        n > 1,
      )
      const [a, b] = e!.rows[0][1].split(" to ").map(Number)
      us += a
      they += b
      if (a > b) won++
    }
    if (n > 1)
      console.log(kind, level, "won", won, "of", n, us / n, "to", they / n)
  }
