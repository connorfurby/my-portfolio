import { cardOf, sides, type Fighter } from "./binder"

// The card game, with nothing to look at: what's on the table, what can be done, what
// happens, and somebody to play against. CardTable.tsx draws it. Everything goes through
// act(), so the other side plays by the same rules. scripts/cards/test.ts plays a few
// thousand of them.
//   One in front, three behind. A spark a turn. The first to four points.
const { max, min, floor } = Math
export const GOAL = 4,
  BENCH = 3,
  HAND = 5,
  LONG = 44
export type Unit = {
  uid: number
  id: string
  hurt: number
  sparks: number
  asleep: boolean
  burning: boolean
  guard: number
}
export type Seat = {
  deck: string[]
  hand: string[]
  front: Unit | null
  bench: Unit[]
  points: number
  spark: number
  power: number
  swapped: boolean
}
export type Table = {
  seats: [Seat, Seat]
  turn: 0 | 1
  n: number
  place: string
  laid: boolean
  over: -1 | 0 | 1 | 2
  need: -1 | 0 | 1
  // The turn is over but somebody has to step up first.
  wait: boolean
  next: number
}
export type Act =
  | { t: "play"; i: number; to?: number }
  | { t: "spark"; to: number }
  | { t: "swap"; to: number }
  | { t: "hit"; m: number }
  | { t: "end" }
  // Somebody has to step up after a knockout.
  | { t: "up"; to: number }
export type Ev =
  | { k: "hit" | "heal" | "burn"; uid: number; n: number }
  | {
      k: "out" | "sleep" | "spark" | "drain" | "in" | "strike" | "wake"
      uid: number
    }
  | { k: "coin"; heads: boolean }
  | { k: "place"; id: string }
  | { k: "thing"; id: string; who: 0 | 1 }
  | { k: "point"; who: 0 | 1; n: number }
type Rnd = () => number
export const fighter = (u: Unit) => cardOf(u.id) as Fighter
export const left = (u: Unit) => max(0, fighter(u).hp - u.hurt)
const shuffle = <T>(a: readonly T[], r: Rnd) => {
  const v = [...a]
  for (let i = v.length - 1; i > 0; i--) {
    const j = floor(r() * (i + 1))
    ;[v[i], v[j]] = [v[j], v[i]]
  }
  return v
}
const isWho = (id: string) => cardOf(id).kind === "who"
export function deal(
  a: readonly string[],
  b: readonly string[],
  r: Rnd = Math.random,
): Table {
  let next = 1
  const seat = (list: readonly string[]): Seat => {
      let deck = shuffle(list, r)
      // Everybody starts with somebody to send out.
      for (let k = 0; k < 40 && !deck.slice(0, HAND).some(isWho); k++)
        deck = shuffle(list, r)
      return {
        deck: deck.slice(HAND),
        hand: deck.slice(0, HAND),
        front: null,
        bench: [],
        points: 0,
        spark: 0,
        power: 0,
        swapped: false,
      }
    },
    t: Table = {
      seats: [seat(a), seat(b)],
      turn: r() < 0.5 ? 0 : 1,
      n: 0,
      place: "",
      laid: false,
      over: -1,
      need: -1,
      wait: false,
      next: 1,
    }
  // The strongest cheap one goes out front to begin with; the rest is up to them.
  for (const s of t.seats) {
    const i = s.hand
      .map((id, i) => ({ i, c: cardOf(id) }))
      .filter((v) => v.c.kind === "who")
      .sort((p, q) => (q.c as Fighter).hp - (p.c as Fighter).hp)[0].i
    s.front = unit(s.hand.splice(i, 1)[0], next++)
  }
  t.next = next
  start(t, [], r)
  // Whoever goes first doesn't get a spark for it.
  t.seats[t.turn].spark = 0
  return t
}
const unit = (id: string, uid: number): Unit => ({
  uid,
  id,
  hurt: 0,
  sparks: 0,
  asleep: false,
  burning: false,
  guard: 0,
})
const field = (t: Table) => {
  const c = t.place ? cardOf(t.place) : null
  return c?.kind === "place" ? c.fx.split(".") : [""]
}
const pull = (s: Seat, n: number) => {
  while (n-- > 0 && s.deck.length && s.hand.length < 9)
    s.hand.push(s.deck.pop()!)
}
function start(t: Table, ev: Ev[], r: Rnd) {
  const s = t.seats[t.turn]
  t.n++
  t.laid = false
  s.spark = 1
  s.swapped = false
  pull(s, 1)
  if (field(t)[0] === "draw" && s.hand.length < 4) pull(s, 1)
  for (const u of [s.front, ...s.bench]) if (u) u.guard = 0
  if (s.front?.asleep) {
    const heads = r() < 0.5
    ev.push({ k: "coin", heads })
    if (heads) {
      s.front.asleep = false
      ev.push({ k: "wake", uid: s.front.uid })
    }
  }
}
const heal = (u: Unit | null, n: number, ev: Ev[]) => {
  if (!u || !u.hurt) return
  const v = min(n, u.hurt)
  u.hurt -= v
  ev.push({ k: "heal", uid: u.uid, n: v })
}
// Takes away whoever has nothing left, and says who has to find somebody else.
function clear(t: Table, ev: Ev[]) {
  for (const w of [0, 1] as const) {
    const s = t.seats[w],
      other = t.seats[1 - w]
    const gone = (u: Unit) => {
      if (left(u) > 0) return false
      const n =
        (cardOf(u.id).rare > 3 ? 2 : 1) + (field(t)[0] === "hearts" ? 1 : 0)
      other.points += n
      ev.push(
        { k: "out", uid: u.uid },
        { k: "point", who: (1 - w) as 0 | 1, n },
      )
      return true
    }
    s.bench = s.bench.filter((u) => !gone(u))
    if (s.front && gone(s.front)) s.front = null
  }
  const [a, b] = t.seats,
    lost = (s: Seat) => !s.front && !s.bench.length
  const A = a.points >= GOAL || lost(b),
    B = b.points >= GOAL || lost(a)
  if (A || B)
    t.over =
      A && B
        ? a.points === b.points
          ? 2
          : a.points > b.points
            ? 0
            : 1
        : A
          ? 0
          : 1
  if (t.over < 0)
    t.need = !t.seats[t.turn].front
      ? t.turn
      : !t.seats[1 - t.turn].front
        ? ((1 - t.turn) as 0 | 1)
        : -1
}
function finish(t: Table, ev: Ev[], r: Rnd) {
  const s = t.seats[t.turn],
    f = field(t)[0]
  s.power = 0
  for (const q of t.seats)
    if (f === "heal" || f === "heal20")
      heal(q.front, f === "heal" ? 10 : 20, ev)
  if (s.front?.burning) {
    s.front.hurt += 10
    ev.push({ k: "burn", uid: s.front.uid, n: 10 })
  }
  clear(t, ev)
  if (t.over >= 0) return
  if (t.need >= 0) {
    t.wait = true
    return pass(t)
  }
  pass(t)
  start(t, ev, r)
}
const pass = (t: Table) => {
  t.turn = (1 - t.turn) as 0 | 1
}
const coin = (ev: Ev[], r: Rnd) => {
  const heads = r() < 0.5
  ev.push({ k: "coin", heads })
  return heads
}
const part = (fx: string) => {
  const m = fx.match(/^([a-z]+)(\d+)?(?:x(\d+))?$/)!
  return { k: m[1], n: +(m[2] ?? 0), b: +(m[3] ?? 0) }
}
// What a hit would do, before any coins. Also what the button says.
export function force(t: Table, w: 0 | 1, m: number): number {
  const s = t.seats[w],
    o = t.seats[1 - w],
    u = s.front
  if (!u) return 0
  const c = fighter(u),
    mv = c.moves[m]
  let n = mv.hit
  for (const fx of mv.fx) {
    const p = part(fx)
    if (p.k === "swarm") n += p.n * s.bench.length
    if (p.k === "rage") n += p.n * floor(u.hurt / 20)
  }
  const deals = n > 0 || mv.fx.some((v) => /^(flip)/.test(v))
  if (!deals) return 0
  n += s.power
  const [k, side, x] = field(t)
  if (k === "boost" && side === c.side) n += +x
  if (k === "power") n += 10
  if (k === "power20") n += 20
  if (o.front) {
    if (k !== "noweak" && sides[c.side].beats === fighter(o.front).side) n += 20
    n -= o.front.guard + (k === "guard" ? 10 : 0)
  }
  return max(0, n)
}
export const backCost = (t: Table, w: 0 | 1) => {
  const u = t.seats[w].front
  return !u || field(t)[0] === "freeback" ? 0 : fighter(u).back
}
// Everything somebody could do right now.
export function options(t: Table): Act[] {
  if (t.over >= 0) return []
  const who = (t.need >= 0 ? t.need : t.turn) as 0 | 1,
    s = t.seats[who]
  if (t.need >= 0) return s.bench.map((_, to) => ({ t: "up", to }))
  const out: Act[] = [],
    o = t.seats[1 - who]
  s.hand.forEach((id, i) => {
    if (s.hand.indexOf(id) !== i) return
    const c = cardOf(id)
    if (c.kind === "who") {
      if (s.bench.length < BENCH) out.push({ t: "play", i })
    } else if (c.kind === "place") {
      if (!t.laid && t.place !== id) out.push({ t: "play", i })
    } else if (c.fx.includes("swap"))
      s.bench.forEach((_, to) => out.push({ t: "play", i, to }))
    else if (c.fx.includes("lure"))
      o.bench.forEach((_, to) => out.push({ t: "play", i, to }))
    else if (c.fx.includes("fetch") && !s.deck.some(isWho)) return
    else out.push({ t: "play", i })
  })
  if (s.spark)
    for (let to = -1; to < s.bench.length; to++) out.push({ t: "spark", to })
  if (
    !s.swapped &&
    s.front &&
    !s.front.asleep &&
    s.front.sparks >= backCost(t, who)
  )
    s.bench.forEach((_, to) => out.push({ t: "swap", to }))
  if (s.front && !s.front.asleep)
    fighter(s.front).moves.forEach(
      (mv, m) => s.front!.sparks >= mv.cost && out.push({ t: "hit", m }),
    )
  out.push({ t: "end" })
  return out
}
// Does it, to a copy. What happened comes back in order, for whoever is drawing.
export function act(
  was: Table,
  a: Act,
  r: Rnd = Math.random,
): { t: Table; ev: Ev[] } {
  const t: Table = JSON.parse(JSON.stringify(was)),
    ev: Ev[] = []
  if (t.over >= 0) return { t, ev }
  if (a.t === "up") {
    const side = t.need as 0 | 1,
      s = t.seats[side],
      u = s.bench.splice(a.to, 1)[0]
    s.front = u
    ev.push({ k: "in", uid: u.uid })
    t.need = -1
    if (!t.seats[1 - side].front) t.need = (1 - side) as 0 | 1
    else if (t.wait) {
      t.wait = false
      start(t, ev, r)
    }
    return { t, ev }
  }
  const w = t.turn,
    s = t.seats[w],
    o = t.seats[1 - w],
    calm = field(t)[0] === "calm",
    trade = (seat: Seat, to: number) => {
      const u = seat.bench[to]
      seat.bench[to] = seat.front!
      // Walking it off.
      seat.bench[to].asleep = seat.bench[to].burning = false
      seat.front = u
      ev.push({ k: "in", uid: u.uid })
    },
    drain = () => {
      if (o.front?.sparks) {
        o.front.sparks--
        ev.push({ k: "drain", uid: o.front.uid })
      }
    }
  if (a.t === "play") {
    const id = s.hand.splice(a.i, 1)[0],
      c = cardOf(id)
    if (c.kind === "who") {
      const u = unit(id, t.next++)
      s.bench.push(u)
      ev.push({ k: "in", uid: u.uid })
    } else if (c.kind === "place") {
      t.place = id
      t.laid = true
      ev.push({ k: "place", id })
    } else {
      ev.push({ k: "thing", id, who: w })
      for (const fx of c.fx) {
        const { k, n } = part(fx)
        if (k === "heal") heal(s.front, n, ev)
        if (k === "healall")
          for (const u of [s.front, ...s.bench]) heal(u, n, ev)
        if (k === "spark" && s.front) {
          s.front.sparks += n
          ev.push({ k: "spark", uid: s.front.uid })
        }
        if (k === "draw") pull(s, n)
        if (k === "power") s.power += n
        if (k === "guard" && s.front) s.front.guard += n
        if (k === "wake" && s.front) {
          s.front.asleep = s.front.burning = false
          ev.push({ k: "wake", uid: s.front.uid })
        }
        if (k === "drain") drain()
        if (k === "fetch") {
          const i = s.deck.findIndex(isWho)
          if (i >= 0) s.hand.push(s.deck.splice(i, 1)[0])
        }
        if (k === "swap" && a.to !== undefined && s.bench[a.to]) trade(s, a.to)
        if (k === "lure" && a.to !== undefined && o.bench[a.to]) trade(o, a.to)
      }
    }
  } else if (a.t === "spark") {
    const u = a.to < 0 ? s.front : s.bench[a.to]
    if (u && s.spark) {
      s.spark--
      u.sparks++
      const [k, side] = field(t)
      if (k === "rush" && side === fighter(u).side && coin(ev, r)) u.sparks++
      ev.push({ k: "spark", uid: u.uid })
    }
  } else if (a.t === "swap") {
    s.front!.sparks -= backCost(t, w)
    s.swapped = true
    trade(s, a.to)
  } else if (a.t === "hit") {
    const u = s.front!,
      mv = fighter(u).moves[a.m]
    let n = force(t, w, a.m),
      extra = 0
    ev.push({ k: "strike", uid: u.uid })
    for (const fx of mv.fx) {
      const p = part(fx)
      if (p.k === "flip" && coin(ev, r)) extra += p.n
      if (p.k === "flips")
        for (let i = 0; i < p.n; i++) if (coin(ev, r)) extra += p.b
    }
    // Nothing but tails is nothing at all.
    if (mv.hit === 0 && mv.fx.some((v) => v.startsWith("flip")) && !extra) n = 0
    n += extra
    if (n > 0 && o.front) {
      o.front.hurt += n
      ev.push({ k: "hit", uid: o.front.uid, n })
      s.power = 0
    }
    for (const fx of mv.fx) {
      const p = part(fx)
      if (p.k === "heal") heal(u, p.n, ev)
      if (p.k === "spark") {
        u.sparks += p.n
        ev.push({ k: "spark", uid: u.uid })
      }
      if (p.k === "draw") pull(s, p.n)
      if (p.k === "guard") u.guard = p.n
      if (p.k === "drain") drain()
      if (p.k === "bench")
        for (const q of o.bench) {
          q.hurt += p.n
          ev.push({ k: "hit", uid: q.uid, n: p.n })
        }
      if (p.k === "self") {
        u.hurt += p.n
        ev.push({ k: "burn", uid: u.uid, n: p.n })
      }
      if (p.k === "sleep" && o.front && !calm) {
        o.front.asleep = true
        ev.push({ k: "sleep", uid: o.front.uid })
      }
      if (p.k === "burn" && o.front && !calm) o.front.burning = true
      if (p.k === "swap" && s.bench.length) trade(s, 0)
    }
    const kept = mv.fx.map(part).find((p) => p.k === "power")?.n ?? 0
    finish(t, ev, r)
    // Winding up lasts until their next go.
    if (kept) t.seats[w].power = kept
  } else {
    finish(t, ev, r)
  }
  // Long enough. Whoever is ahead has it.
  if (t.over < 0 && t.n > LONG) {
    const [p, q] = t.seats
    t.over = p.points === q.points ? 2 : p.points > q.points ? 0 : 1
  }
  return { t, ev }
}
// ------------------------------------------------------------ somebody to play
const worth = (t: Table, w: 0 | 1) => {
  const s = t.seats[w]
  let v = s.points * 100 + min(s.hand.length, 7) * 3 + s.power * 0.35
  const each = (u: Unit, front: boolean) => {
    const c = fighter(u),
      top = max(...c.moves.map((m) => m.cost)),
      can = max(
        0,
        ...c.moves
          .filter((m) => m.cost <= u.sparks)
          .map((m) => m.hit + m.fx.length * 9),
      )
    v +=
      14 +
      left(u) * (front ? 0.24 : 0.17) +
      min(u.sparks, top) * 9 +
      max(0, u.sparks - top) * 0.5 +
      can * (front ? 0.42 : 0.2)
    if (u.asleep) v -= 20
    if (u.burning) v -= 9
    v += min(u.guard, 40) * 0.3
  }
  if (s.front) each(s.front, true)
  s.bench.forEach((u) => each(u, false))
  if (t.place) {
    const [k, side] = field(t)
    if (
      (k === "boost" || k === "rush") &&
      s.front &&
      fighter(s.front).side === side
    )
      v += 8
  }
  return v
}
export const tally = (t: Table, w: 0 | 1) =>
  (t.over === w ? 1e4 : t.over === 1 - w ? -1e4 : 0) +
  worth(t, w) -
  worth(t, (1 - w) as 0 | 1)
// The next thing somebody `good` (0 to 1) would do. Asked again until it ends the turn.
export function think(t: Table, good: number, r: Rnd = Math.random): Act {
  const all = options(t),
    who = (t.need >= 0 ? t.need : t.turn) as 0 | 1
  if (all.length < 2) return all[0]
  const tries = 3,
    score = (a: Act) => {
      let v = 0
      for (let i = 0; i < tries; i++) v += tally(act(t, a, r).t, who)
      return v / tries + (r() - 0.5) * (1 - good) * 60
    }
  if (t.need >= 0)
    return all.map((a) => ({ a, v: score(a) })).sort((p, q) => q.v - p.v)[0].a
  const now = tally(t, who),
    last = all
      .filter((a) => a.t === "hit" || a.t === "end")
      .map((a) => ({ a, v: score(a) }))
      .sort((p, q) => q.v - p.v),
    more = all
      .filter((a) => a.t !== "hit" && a.t !== "end")
      .map((a) => ({ a, v: score(a) }))
      .sort((p, q) => q.v - p.v)
  // Getting ready first, as long as it helps, then the hit.
  if (more[0] && more[0].v > now + 0.6) return more[0].a
  // Swapping somebody fresh in is worth it when what's out front can't do anything.
  const hits = last.filter((v) => v.a.t === "hit")
  if (hits.length)
    return hits[0].v > last.find((v) => v.a.t === "end")!.v - 8
      ? hits[0].a
      : { t: "end" }
  return { t: "end" }
}
