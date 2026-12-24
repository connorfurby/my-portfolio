// Somebody sensible, somebody greedy and somebody asleep each run a town.
import fs from "node:fs"
import { kOf, pieces, ROAD } from "../../components/madison/burg"
import {
  allowed,
  fresh,
  goals,
  gripe,
  happen,
  lights,
  look,
  N,
  open,
  pack,
  pass,
  reached,
  reward,
  settle,
  unpack,
  widen,
  type Town,
} from "../../components/madison/mayor"
const spot = (t: Town, near = false) => {
  let best = -1,
    most = -1
  for (let i = 0; i < N * N; i++) {
    if (t.cells[i] || !open(t, i)) continue
    if (!near && !reached(t, i)) continue
    const v = t.nice[i] + Math.random() * 0.2
    if (v > most) {
      most = v
      best = i
    }
  }
  return best
}
const put = (t: Town, id: string, i = spot(t)) => {
  const p = pieces[kOf(id)]
  if (
    i < 0 ||
    !allowed(t, p) ||
    t.cash < p.cost ||
    (p.one && t.cells.some((c) => c?.k === kOf(id)))
  )
    return false
  t.cells[i] = { k: kOf(id), turn: 0, size: 1, hue: 0 }
  t.cash -= p.cost
  return true
}
const roads = (t: Town) => {
  // Every third row, joined down one side.
  const a = (N - t.wide) / 2
  for (let y = a; y < N - a; y++)
    for (let x = a; x < N - a; x++) {
      const i = y * N + x
      if ((y % 3 === 2 || x === 7) && !t.cells[i] && t.cash > 200) {
        t.cells[i] = { k: ROAD, turn: 0, size: 1, hue: 0 }
        t.cash -= 10
        if (Math.random() < 0.3) return
      }
    }
}
for (const who of ["sensible", "greedy", "asleep"]) {
  const t = fresh()
  let log = ""
  for (let w = 0; w < (Number(process.env.WEEKS) || 520); w++) {
    look(t)
    if (who === "sensible")
      for (let k = 0; k < 2; k++) {
        look(t)
        const say = gripe(t),
          cost = widen[(t.wide - 10) / 2]
        if (t.cash < 90) break
        const beds = t.cells.reduce(
          (n, c) =>
            n + (c && pieces[c.k].beds ? pieces[c.k].beds![c.size - 1] : 0),
          0,
        )
        if (beds > t.pop * 1.3 + 25) break
        if (t.income < 0) t.tax = 11
        if (spot(t) < 0) {
          roads(t)
          if (spot(t) >= 0) continue
          if (t.wide < N && t.cash > cost) {
            t.cash -= cost
            t.wide += 2
          } else if (t.cash > 900) {
            // Something bigger where a house was.
            const i = t.cells.findIndex((c) => c?.k === 1 || c?.k === 6)
            if (i >= 0) t.cells[i] = null
          }
          continue
        }
        // Whatever is best of a list, or saving up for it.
        const best = (...ids: string[]) => {
          for (const id of ids) {
            const p = pieces[kOf(id)]
            if (
              !allowed(t, p) ||
              (p.one && t.cells.some((c) => c?.k === kOf(id)))
            )
              continue
            if (put(t, id)) return
            if (t.income * 8 > p.cost - t.cash) return
          }
        }
        if (lights(t) < 1 || t.used + 5 > t.made) best("plant", "sun", "wind")
        else if (/work/.test(say) && t.jobs < beds * 0.5)
          best("offices", "lab", "brewery", "diner", "shop")
        else if (/fire station/.test(say)) best("fire")
        else if (/clinic/.test(say)) best("clinic")
        else if (/lecture/.test(say)) best("hall")
        else if (/bus/.test(say)) best("stop")
        else if (t.happy < 0.66 && t.pop > 25 && Math.random() < 0.3)
          best("wheel", "terrace", "park")
        else if (t.jobs * 1.8 >= beds * 0.9 || beds < 12)
          best("dome", "tower", "dorm", "flats", "house")
        else best("stage", "lab", "diner", "shop")
      }
    if (who === "greedy") {
      t.tax = 18
      put(t, "wind")
      put(t, "house")
      put(t, "house")
      put(t, "shop")
    }
    if (who === "asleep" && w < 1) {
      put(t, "wind")
      put(t, "house")
      put(t, "house")
      put(t, "house")
      put(t, "shop")
    }
    pass(t)
    reward(t)
    const e = happen(t)
    if (e) settle(t, e.picks[Math.random() < 0.5 ? 0 : 1])
    if (![t.pop, t.cash, t.happy].every(Number.isFinite))
      throw Error("not a number")
    if ([12, 26, 52, 104, 208, 519].includes(w))
      log += `\n  week ${w}: ${Math.round(t.pop)} people, $${Math.round(t.cash)}, ${Math.round(t.happy * 100)}% happy, +${Math.round(t.income)}, goals ${t.done.length}/${goals.length} — ${gripe(t)}`
  }
  if (process.env.OUT && who === "sensible")
    fs.writeFileSync(process.env.OUT, pack(t))
  const back = unpack(pack(t))!
  console.log(
    who,
    "round trip",
    JSON.stringify(back.cells) === JSON.stringify(t.cells),
    pack(t).length,
    "letters",
    log,
  )
}
// Every piece draws, at every size, inside its own lot.
for (const p of pieces)
  for (const n of [1, 2, 3]) {
    const b = p.bits(n, 0),
      wide = Math.max(
        ...b.map((v) =>
          Math.max(Math.abs(v[0]) + v[3] / 2, Math.abs(v[2]) + v[5] / 2),
        ),
      )
    if (
      wide > 5.8 ||
      b.flat().some((v) => typeof v === "number" && !Number.isFinite(v))
    )
      console.log("too wide", p.id, n, wide.toFixed(2))
  }
console.log(pieces.length, "pieces")
