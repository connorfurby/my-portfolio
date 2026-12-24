import { grounds, kOf, PATH, paints, pieces, ROAD, type Piece } from "./burg"

// How a town gets on, a week at a time: who moves in, who finds work, what comes
// in, what goes out and how everybody feels about it. No pictures in here, so
// scripts/town/play.ts can run one for ten years in a second.
const { min, max, round, floor, abs, random, hypot } = Math
export const N = 16
export type Cell = { k: number; turn: number; size: number; hue: number }
export type Town = {
  name: string
  cells: (Cell | null)[]
  land: Uint8Array
  // Whether there is any money in it. Without, everything is free and open.
  free: boolean
  cash: number
  week: number
  tax: number
  // How many lots wide the raft is.
  wide: number
  // Who lives on each lot, and how it feels to.
  folk: Float32Array
  nice: Float32Array
  pop: number
  most: number
  jobs: number
  work: number
  happy: number
  made: number
  used: number
  income: number
  // What has been done, and what is going on.
  done: string[]
  mood: number
  moodFor: number
  boom: number
  news: string[]
  next: number
}
export const fresh = (free = false): Town => {
  const t: Town = {
    name: "New Madison",
    cells: Array(N * N).fill(null),
    land: new Uint8Array(N * N),
    free,
    cash: 1500,
    week: 0,
    tax: 9,
    wide: free ? N : 10,
    folk: new Float32Array(N * N),
    nice: new Float32Array(N * N),
    pop: 0,
    most: 0,
    jobs: 0,
    work: 0,
    happy: 0.6,
    made: 0,
    used: 0,
    income: 0,
    done: [],
    mood: 0,
    moodFor: 0,
    boom: 0,
    news: [],
    next: 14,
  }
  // One street to start from.
  for (let i = 5; i < 11; i++)
    t.cells[8 * N + i] = { k: ROAD, turn: 0, size: 1, hue: 0 }
  return t
}
export const open = (t: Town, i: number) => {
  const a = (N - t.wide) / 2,
    x = i % N,
    y = floor(i / N)
  return x >= a && y >= a && x < N - a && y < N - a
}
const beside = (i: number) => {
  const x = i % N,
    out: number[] = []
  if (i >= N) out.push(i - N)
  if (x < N - 1) out.push(i + 1)
  if (i < N * (N - 1)) out.push(i + N)
  if (x > 0) out.push(i - 1)
  return out
}
// Whether a street, or a path for somebody's front door, goes past.
export const reached = (t: Town, i: number) => {
  const c = t.cells[i],
    home = !!c && !!pieces[c.k].beds
  return beside(i).some((j) => {
    const k = t.cells[j]?.k
    return k === ROAD || (home && k === PATH)
  })
}
const far = (a: number, b: number) =>
  hypot((a % N) - (b % N), floor(a / N) - floor(b / N))
export const has = (t: Town, id: string) => {
  const k = kOf(id)
  return t.cells.reduce((n, c) => n + (c?.k === k ? 1 : 0), 0)
}
export const allowed = (t: Town, p: Piece) => t.free || t.most >= (p.need ?? 0)
export const widen = [600, 1800, 4500]
// How nice it is to be on every lot, and which services get there.
export function look(t: Town) {
  t.made = 0
  t.used = 0
  t.jobs = 0
  t.nice.fill(0.34)
  t.cells.forEach((c, i) => {
    // Trees and water do a little by themselves.
    if (!c && t.land[i] > 2 && t.land[i] < 6)
      beside(i).forEach((j) => (t.nice[j] += 0.03))
    if (!c) return
    const p = pieces[c.k],
      on = c.k === ROAD || c.k === PATH || reached(t, i) || !p.jobs
    if ((p.power ?? 0) > 0) t.made += p.power!
    else
      t.used -=
        (p.power ?? 0) * (p.beds || p.jobs?.[1] ? 0.6 + c.size * 0.4 : 1)
    if (p.jobs && reached(t, i))
      t.jobs += p.jobs[min(c.size, p.jobs.length) - 1]
    if (!p.joy || !on) return
    const r = p.reach ?? 1
    for (let j = 0; j < N * N; j++) {
      const d = far(i, j)
      if (d && d <= r + 0.5) t.nice[j] += p.joy * 0.058 * (1 - d / (r + 1.5))
    }
  })
  for (let j = 0; j < N * N; j++) t.nice[j] = max(0, min(1.2, t.nice[j]))
}
export const served = (t: Town, i: number, what: string) =>
  t.cells.some((c, j) => {
    if (!c) return false
    const p = pieces[c.k]
    return (
      p.serves === what && far(i, j) <= (p.reach ?? 0) + 0.5 && reached(t, j)
    )
  })
const wants = ["fire", "health", "school", "bus"] as const
export const lights = (t: Town) => (t.used ? min(1, t.made / t.used) : 1)
// One week. Says what grew, so it can be seen to.
export function pass(t: Town): number[] {
  t.week++
  look(t)
  const grew: number[] = [],
    lit = t.free ? 1 : lights(t),
    hands = t.pop * 0.55,
    busy = t.jobs ? min(1, hands / t.jobs) : 0,
    employed = hands ? min(1, t.jobs / hands) : 1,
    // More wages than hands, or the other way about.
    pull = max(
      0,
      min(
        1.15,
        0.74 + (t.jobs * 1.9 - t.pop) / (t.pop + 30) + (t.happy - 0.5) * 0.7,
      ),
    )
  let pop = 0,
    feel = 0,
    care = 0
  t.cells.forEach((c, i) => {
    const p = c && pieces[c.k]
    if (!c || !p?.beds) return void (t.folk[i] = 0)
    const cap = p.beds[c.size - 1],
      ok = reached(t, i),
      want = ok
        ? cap *
          min(1, pull * (0.55 + t.nice[i] * 0.6)) *
          (lit > 0.95 ? 1 : 0.4 + lit * 0.5)
        : 0
    t.folk[i] += (want - t.folk[i]) * (want > t.folk[i] ? 0.22 : 0.16)
    if (abs(want - t.folk[i]) < 0.4) t.folk[i] = want
    const n = t.folk[i],
      // Small towns look after themselves for a while.
      got = wants.reduce((s, w) => s + (served(t, i, w) ? 1 : 0), 0) / 4
    pop += n
    feel += n * t.nice[i]
    care += n * got
    if (
      c.size < 3 &&
      n > cap * 0.86 &&
      t.nice[i] > (c.size === 1 ? 0.5 : 0.72) &&
      t.happy > 0.52 &&
      random() < 0.13
    ) {
      c.size++
      grew.push(i)
    }
  })
  t.pop = pop
  t.most = max(t.most, round(pop))
  t.work = round(min(hands, t.jobs))
  let keep = 0,
    shops = 0
  t.cells.forEach((c, i) => {
    if (!c) return
    const p = pieces[c.k]
    keep += p.keep * (0.7 + c.size * 0.3)
    if (!p.jobs || !reached(t, i)) return
    shops += p.jobs[min(c.size, p.jobs.length) - 1]
    if (
      p.jobs.length > 1 &&
      c.size < 3 &&
      busy > 0.88 &&
      t.nice[i] > (c.size === 1 ? 0.46 : 0.66) &&
      random() < 0.1
    ) {
      c.size++
      grew.push(i)
    }
  })
  const strain = min(1, pop / 260)
  t.moodFor = max(0, t.moodFor - 1)
  if (!t.moodFor) t.mood *= 0.8
  const aim =
    0.25 +
    (pop ? (feel / pop) * 0.42 : 0.2) +
    employed * 0.16 +
    (pop ? (care / pop) * 0.26 * strain : 0) +
    (1 - strain) * 0.1 -
    (t.tax - 9) * 0.022 -
    (1 - lit) * 0.4 +
    t.mood
  t.happy += (max(0.04, min(1, aim)) - t.happy) * 0.25
  t.boom = max(0, t.boom - 1)
  // The more of them there are, the more it takes to look after each one.
  t.income = t.free
    ? 0
    : pop * (t.tax * 0.115 - 0.12 * (1 + pop / 650)) +
      shops * busy * 1.3 * (t.boom ? 1.8 : 1) -
      keep
  if (!t.free) t.cash += t.income
  return grew
}
// ------------------------------------------------------------- things to aim at
export type Goal = {
  id: string
  name: string
  line: string
  pay: number
  now(t: Town): number
  of: number
}
const homesOf = (t: Town) => t.cells.filter((c) => c && pieces[c.k].beds).length
export const goals: Goal[] = [
  {
    id: "first",
    name: "Move in",
    line: "Put up three homes on a street",
    pay: 100,
    now: homesOf,
    of: 3,
  },
  {
    id: "watts",
    name: "Lights on",
    line: "Build a windmill",
    pay: 100,
    now: (t) => has(t, "wind") + has(t, "sun") + has(t, "plant"),
    of: 1,
  },
  {
    id: "job",
    name: "Now hiring",
    line: "Open somewhere to work",
    pay: 120,
    now: (t) => min(1, t.jobs),
    of: 1,
  },
  {
    id: "p30",
    name: "A block party",
    line: "30 people",
    pay: 150,
    now: (t) => round(t.pop),
    of: 30,
  },
  {
    id: "park",
    name: "Fresh air",
    line: "Three parks, ponds or gardens",
    pay: 150,
    now: (t) => has(t, "park") + has(t, "pond") + has(t, "garden"),
    of: 3,
  },
  {
    id: "p100",
    name: "On the map",
    line: "100 people",
    pay: 300,
    now: (t) => round(t.pop),
    of: 100,
  },
  {
    id: "class",
    name: "First day of school",
    line: "Build a lecture hall",
    pay: 200,
    now: (t) => has(t, "hall"),
    of: 1,
  },
  {
    id: "grow",
    name: "Growing up",
    line: "Five buildings grown a size",
    pay: 250,
    now: (t) => t.cells.filter((c) => c && c.size > 1).length,
    of: 5,
  },
  {
    id: "p250",
    name: "Rush hour",
    line: "250 people",
    pay: 500,
    now: (t) => round(t.pop),
    of: 250,
  },
  {
    id: "care",
    name: "Looked after",
    line: "A fire station, a clinic and a bus",
    pay: 400,
    now: (t) =>
      min(1, has(t, "fire")) +
      min(1, has(t, "clinic")) +
      min(1, has(t, "stop")),
    of: 3,
  },
  {
    id: "glad",
    name: "Glad they came",
    line: "75% happy, with 200 people",
    pay: 500,
    now: (t) => (t.pop >= 200 ? round(t.happy * 100) : 0),
    of: 75,
  },
  {
    id: "p600",
    name: "A real town",
    line: "600 people",
    pay: 900,
    now: (t) => round(t.pop),
    of: 600,
  },
  {
    id: "rich",
    name: "Rainy day fund",
    line: "Save $5,000",
    pay: 400,
    now: (t) => round(t.cash),
    of: 5000,
  },
  {
    id: "game",
    name: "Game day",
    line: "Build a stadium",
    pay: 800,
    now: (t) => has(t, "stage"),
    of: 1,
  },
  {
    id: "p1500",
    name: "Bigger than some capitals",
    line: "1,500 people",
    pay: 2000,
    now: (t) => round(t.pop),
    of: 1500,
  },
  {
    id: "dome",
    name: "Forward",
    line: "Raise the Capitol",
    pay: 2500,
    now: (t) => has(t, "dome"),
    of: 1,
  },
  {
    id: "p3000",
    name: "Madison, but on a raft",
    line: "3,000 people",
    pay: 5000,
    now: (t) => round(t.pop),
    of: 3000,
  },
]
// The next one finished, if there is one, paid out once.
export function reward(t: Town): Goal | null {
  if (t.free) return null
  const g = goals.find((v) => !t.done.includes(v.id) && v.now(t) >= v.of)
  if (!g) return null
  t.done.push(g.id)
  t.cash += g.pay
  return g
}
// ------------------------------------------------------------------ what happens
type Choice = {
  say: string
  cash?: number
  mood?: number
  weeks?: number
  boom?: number
  after: string
}
export type Event = {
  id: string
  title: string
  text: string
  when?(t: Town): boolean
  picks: [Choice, Choice]
}
export const events: Event[] = [
  {
    id: "snow",
    title: "Eleven inches overnight",
    text: "The streets are gone. So are the cars, and most of a mailbox.",
    picks: [
      {
        say: "Plow everything",
        cash: -140,
        mood: 0.03,
        weeks: 3,
        after: "Clear by lunch. Somebody waved at the plow.",
      },
      {
        say: "Call a snow day",
        mood: 0.08,
        weeks: 2,
        cash: -40,
        after: "Nobody worked. Everybody sledded.",
      },
    ],
  },
  {
    id: "geese",
    title: "The geese have a list of demands",
    text: "Forty of them, in the middle of the street, and they aren’t moving.",
    picks: [
      {
        say: "Hire a border collie",
        cash: -90,
        mood: 0.04,
        weeks: 4,
        after: "The dog did it in nine minutes and wants to do it again.",
      },
      {
        say: "Let them have it",
        mood: -0.08,
        weeks: 4,
        after: "It’s their street now. People go around.",
      },
    ],
  },
  {
    id: "gift",
    title: "A letter from an old student",
    text: "She did very well in cheese and would like to give something back.",
    when: (t) => t.pop > 80,
    picks: [
      {
        say: "Take the check",
        cash: 450,
        after: "The check cleared. It smelled a little of cheddar.",
      },
      {
        say: "Ask for a festival",
        mood: 0.12,
        weeks: 8,
        after: "Two days of music and forty kinds of curd.",
      },
    ],
  },
  {
    id: "film",
    title: "They want to shoot a movie here",
    text: "It’s about a town on a raft. They say yours is “gritty.”",
    when: (t) => t.pop > 60,
    picks: [
      {
        say: "Lights, camera",
        cash: 320,
        mood: -0.05,
        weeks: 5,
        after: "Trailers everywhere. You can see your elbow in one shot.",
      },
      {
        say: "We’re not gritty",
        mood: 0.05,
        weeks: 4,
        after: "People liked that you said it.",
      },
    ],
  },
  {
    id: "fire",
    title: "Smoke over by the shops",
    text: "It was a toaster. It is now most of a kitchen.",
    when: (t) => t.pop > 90,
    picks: [
      {
        say: "Pay to rebuild",
        cash: -220,
        mood: 0.05,
        weeks: 5,
        after: "New kitchen, better toaster.",
      },
      {
        say: "Pass the hat",
        cash: -40,
        mood: -0.05,
        weeks: 4,
        after: "It came to $61 and a button.",
      },
    ],
  },
  {
    id: "boom",
    title: "The whole state’s coming for the weekend",
    text: "Every room’s booked, and the line for coffee goes round the corner.",
    when: (t) => t.jobs > 20,
    picks: [
      {
        say: "Stay open late",
        boom: 6,
        mood: -0.03,
        weeks: 6,
        after: "Tills ringing for six weeks.",
      },
      {
        say: "Keep it for us",
        mood: 0.07,
        weeks: 6,
        after: "A quiet weekend, and everyone noticed.",
      },
    ],
  },
  {
    id: "bikes",
    title: "Somebody painted a bike lane",
    text: "It’s very straight, and nobody will say who did it.",
    when: (t) => t.pop > 40,
    picks: [
      {
        say: "Leave it. It’s good",
        mood: 0.06,
        weeks: 6,
        after: "Two more appeared by morning.",
      },
      {
        say: "Paint it properly",
        cash: -80,
        mood: 0.09,
        weeks: 8,
        after: "Green, with arrows. The painter came to watch.",
      },
    ],
  },
  {
    id: "raccoon",
    title: "A raccoon has been elected",
    text: "Write-in votes, for the parks board. It won by eleven.",
    when: (t) => t.pop > 150,
    picks: [
      {
        say: "Swear him in",
        mood: 0.08,
        weeks: 7,
        after: "He votes no on everything and people respect it.",
      },
      {
        say: "Hold a recount",
        cash: -60,
        mood: -0.03,
        weeks: 3,
        after: "He won by fourteen.",
      },
    ],
  },
  {
    id: "ice",
    title: "The lake’s frozen solid",
    text: "Someone’s already driven out to fish. Someone always has.",
    picks: [
      {
        say: "Throw an ice festival",
        cash: -120,
        mood: 0.11,
        weeks: 6,
        after: "Kites, skates and a slide the length of a bus.",
      },
      {
        say: "Put up a warning sign",
        mood: 0.01,
        weeks: 2,
        after: "Four people had their picture taken with the sign.",
      },
    ],
  },
  {
    id: "tax",
    title: "The state found a mistake",
    text: "In your favor, for once. Nobody knows what to do with their face.",
    when: (t) => t.week > 30,
    picks: [
      { say: "Bank it", cash: 380, after: "Banked, before they check again." },
      {
        say: "Split it with everybody",
        cash: 60,
        mood: 0.1,
        weeks: 6,
        after: "It came to a large pizza each.",
      },
    ],
  },
]
export function happen(t: Town): Event | null {
  if (t.free || t.week < t.next || t.pop < 15) return null
  t.next = t.week + 13 + floor(random() * 9)
  const list = events.filter(
      (e) => !t.news.slice(-4).includes(e.id) && (e.when?.(t) ?? true),
    ),
    e = list[floor(random() * list.length)]
  if (e) t.news.push(e.id)
  return e ?? null
}
export function settle(t: Town, c: Choice) {
  t.cash += c.cash ?? 0
  if (c.mood) {
    t.mood = c.mood
    t.moodFor = c.weeks ?? 4
  }
  if (c.boom) t.boom = c.boom
}
// What somebody on the street would say needs doing.
export function gripe(t: Town): string {
  if (t.free) return ""
  if (!t.pop)
    return homesOf(t)
      ? t.cells.some((c, i) => c && pieces[c.k].beds && reached(t, i))
        ? "The first people are on their way."
        : "Homes need a street or a path beside them."
      : "Put a few houses along the street."
  if (lights(t) < 0.98) return "The lights keep going out. Build more power."
  if (t.cash < 0)
    return "The town’s in debt. Raise taxes or clear something that costs too much."
  if (t.pop * 0.55 > t.jobs * 1.15 + 4)
    return "People can’t find work. Open a shop or two."
  if (t.jobs > t.pop * 0.75 + 12)
    return "Help wanted everywhere. They need homes."
  const lack = wants.filter(
      (w) => !t.cells.some((c) => c && pieces[c.k].serves === w),
    ),
    word = {
      fire: "a fire station",
      health: "a clinic",
      school: "a lecture hall",
      bus: "a bus station",
    },
    can = lack.find((w) => pieces.some((p) => p.serves === w && allowed(t, p)))
  if (can && t.pop > 110) return `They’d feel better with ${word[can]}.`
  if (t.tax > 12 && t.happy < 0.7) return "Everybody’s talking about taxes."
  if (t.happy < 0.55) return "It’s a bit bleak. More trees, more fun."
  if (t.happy > 0.84) return "Nobody’s complaining, which is new."
  return "Ticking along nicely."
}
// ----------------------------------------------------------------------- packing
const digits =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-"
// Three letters a lot: what it is and what's under it, which way and how big, and
// its paint. Runs of bare grass are squeezed.
export const pack = (t: Pick<Town, "cells" | "land">) => {
  let out = "",
    bare = 0
  const flush = () => {
    if (bare) out += "~" + digits[bare >> 6] + digits[bare & 63]
    bare = 0
  }
  for (let i = 0; i < N * N; i++) {
    const c = t.cells[i],
      g = t.land[i]
    if (!c && !g) {
      bare++
      continue
    }
    flush()
    out +=
      digits[c ? c.k + 1 : 0] +
      digits[c ? c.turn * 4 + c.size : 0] +
      digits[(c ? c.hue : 0) + (g % 4) * 16] +
      (g > 3 ? "." : "")
  }
  return out
}
export const unpack = (s: string): Pick<Town, "cells" | "land"> | null => {
  if (!/^[\w.~-]{0,1100}$/.test(s)) return null
  const cells: (Cell | null)[] = Array(N * N).fill(null),
    land = new Uint8Array(N * N),
    at = (c: string) => digits.indexOf(c)
  let i = 0,
    j = 0
  while (j < s.length && i < N * N) {
    if (s[j] === "~") {
      i += (at(s[j + 1]) << 6) + at(s[j + 2])
      j += 3
      continue
    }
    const a = at(s[j]),
      b = at(s[j + 1]),
      c = at(s[j + 2])
    if (a < 0 || b < 0 || c < 0) return null
    j += 3
    let g = c >> 4
    if (s[j] === ".") {
      g += 4
      j++
    }
    if (grounds[g]) land[i] = g
    if (a && pieces[a - 1])
      cells[i] = {
        k: a - 1,
        turn: (b >> 2) & 3,
        size: max(1, min(3, b & 3)),
        hue: (c & 15) % paints.length,
      }
    i++
  }
  return { cells, land }
}
// Towns from before: twelve lots by twelve, one letter each.
export const old = (s: string): Pick<Town, "cells" | "land"> | null => {
  if (!/^[\w.~-]{1,400}$/.test(s)) return null
  const flat = s.replace(/~(\d{1,3})~/g, (_, n) =>
      ".".repeat(min(144, Number(n))),
    ),
    cells: (Cell | null)[] = Array(N * N).fill(null)
  for (let i = 0; i < min(144, flat.length); i++) {
    const v = digits.indexOf(flat[i]),
      k = v >> 2
    if (v >= 0 && k < 12)
      cells[(floor(i / 12) + 2) * N + (i % 12) + 2] = {
        k,
        turn: v & 3,
        size: 1,
        hue: 0,
      }
  }
  return { cells, land: new Uint8Array(N * N) }
}
