import { heats } from "./heats"
import { aisles, homeOf } from "./aisles"
import { count } from "./count"
import { originalIds, originals } from "./originals"

// How hard every game is, and how good somebody is at each. A game has ten
// levels. One star on a level opens the next, and a game asks here, while it is
// being played, how hard to be. Kept in this browser.
const { min, max, round, floor } = Math
export const TOP = 10
export type Dept =
  "ball" | "feet" | "wheels" | "lake" | "air" | "mind" | "jobs" | "aim"
// Sorted the way the menu is. See aisles.ts.
export const depts = Object.fromEntries(
  aisles.map((a) => [a.id, { name: a.name, ink: a.ink }]),
) as Record<Dept, { name: string; ink: string }>
export type Twist =
  "wind" | "heavy" | "small" | "quick" | "one" | "dark" | "slick" | "crowd"
export const twists: Record<Twist, [name: string, line: string]> = {
  wind: ["Gusts", "The wind won’t make up its mind."],
  heavy: ["Heavy", "Everything takes more out of you."],
  small: ["Tight", "Less to aim at."],
  quick: ["Fast", "Everything comes sooner."],
  one: ["No second chances", "One miss and it’s over."],
  dark: ["No help", "The guides are switched off."],
  slick: ["Slick", "Harder to stop, harder to turn."],
  crowd: ["Crowded", "More in your way."],
}
export type Game = {
  id: string
  name: string
  dept: Dept
  // What one, two and three stars take on the first level.
  goals: [number, number, number]
  // How to start it.
  go: string
  // What some levels change, besides being harder.
  twists?: Twist[]
  unit?: string
  // What the goals come to, when the numbers say nothing by themselves.
  words?: [string, string, string]
}
const g = (
    dept: Dept,
    id: string,
    name: string,
    goals: [number, number, number],
    go: string,
    twists?: Twist[],
    unit?: string,
  ): Game => ({ id, name, dept, goals, go, twists, unit }),
  sport = (
    dept: Dept,
    id: string,
    name: string,
    goals: [number, number, number],
    twists?: Twist[],
  ) => g(dept, id, name, goals, "roam:out-" + id, twists),
  // One opponent, one match: lose well, win, or win big. See matched() below.
  match = (dept: Dept, id: string, name: string, twists?: Twist[]) =>
    ({
      ...sport(dept, id, name, [20, 60, 84], twists),
      words: ["Make a game of it", "Win", "Win big"],
    }) as Game,
  craft = (
    dept: Dept,
    id: string,
    name: string,
    goals: [number, number, number],
    twists?: Twist[],
    mode = "",
  ) =>
    g(
      dept,
      "craft-" + id + (mode ? "-" + mode : ""),
      name,
      goals,
      "craft:" + id + (mode ? "@" + mode : ""),
      twists,
    ),
  race = (id: string, name: string) =>
    // Points for where they finish, and for how far ahead.
    ({
      ...g("wheels", "race-" + id, name, [40, 70, 100], "drive:" + id),
      words: ["Third", "Second", "First"],
    }) as Game
const hold: Twist[] = ["quick", "crowd"]
export const games: Game[] = [
  sport("ball", "kicks", "Spot kicks", [25, 60, 120], ["wind", "one"]),
  sport("ball", "saves", "In goal", [25, 60, 120], ["quick", "one"]),
  sport("ball", "boot", "Field goals", [12, 26, 45], ["wind", "one"]),
  sport(
    "ball",
    "drill",
    "Two-minute drill",
    [150, 320, 520],
    ["quick", "wind"],
  ),
  {
    ...sport(
      "ball",
      "gridiron",
      "Quarterback",
      [20, 60, 84],
      ["quick", "wind"],
    ),
    words: ["Put up a fight", "Win", "Win by three scores"],
  },
  sport("ball", "bat", "Home run derby", [25, 60, 100], ["quick", "small"]),
  sport("ball", "lanes", "Ten pins", [80, 120, 165], ["slick", "dark"]),
  match("ball", "bags", "Cornhole", ["wind", "slick"]),
  sport("ball", "hoops", "Pickup", [20, 42, 70], ["small", "quick"]),
  match("ball", "rally", "Rally at Cole", ["wind", "quick"]),
  match("ball", "volley", "Sand volleyball", ["quick"]),
  sport("ball", "puck", "Shootout", [20, 50, 100], ["small", "one"]),
  sport(
    "ball",
    "kohl",
    "Tip-off at the Kohl",
    [20, 42, 70],
    ["small", "quick"],
  ),
  match("ball", "barn", "Volleyball in the Barn", ["quick"]),
  sport("ball", "putt", "Mini golf", [60, 95, 130], ["slick"]),
  g("ball", "discs", "Disc golf", [34, 38, 41], "roam:out-discs"),
  sport("lake", "swim", "Dock to dock", [80, 170, 300], ["heavy"]),
  sport("lake", "crew", "Eights", [80, 180, 320], ["heavy"]),
  craft("lake", "jetski", "Buoy run", [900, 1500, 2200], [], "run"),
  craft("lake", "jetski", "The long way", [900, 1500, 2200], [], "far"),
  craft("lake", "jetski", "Jet ski tricks", [800, 2200, 4500], [], "free"),
  craft("lake", "wake", "Wakeboarding", [600, 1500, 3000]),
  craft("lake", "ski", "Slalom skiing", [8, 16, 26]),
  craft("lake", "surf", "Wakesurfing", [500, 1200, 2400]),
  craft("lake", "scuba", "Treasure dive", [500, 1100, 1900], ["heavy"]),
  craft("lake", "angle", "Fishing", [150, 350, 600], ["heavy"], "pier"),
  craft("lake", "angle", "Deep water", [250, 600, 1000], ["heavy"], "boat"),
  craft("lake", "kayak", "Wildlife paddle", [300, 600, 1000], ["quick"]),
  craft("lake", "windsurf", "Windsurfing", [500, 1200, 2200], ["wind"]),
  craft("lake", "sail", "Sailing race", [600, 1000, 1400], ["wind"]),
  race("state", "State Street Sprint"),
  race("drive", "Route 80"),
  race("regatta", "Mendota Regatta"),
  race("mall", "Resurfacing"),
  race("avenue", "University Avenue"),
  race("langdon", "Langdon"),
  race("square", "Capitol Square 500"),
  race("cross", "Crosstown"),
  race("karts", "Kart night"),
  ...heats.map((c) => race(c.id, c.name)),
  g("wheels", "curds", "Curd run", [25, 50, 80], "drive:curds", [
    "quick",
    "crowd",
  ]),
  g("wheels", "stunts", "Trick show", [2500, 6000, 12000], "drive:stunt"),
  craft("wheels", "train", "The Last Train", [1800, 3400, 5200], [], "loop"),
  craft("wheels", "train", "Rush hour", [900, 1700, 2600], [], "short"),
  craft("air", "plane", "Ring run", [2500, 4500, 6500], ["small"], "rings"),
  craft("air", "plane", "Air mail", [600, 1100, 1700], ["wind"], "mail"),
  craft("air", "jet", "Rooftop run", [800, 1600, 2600], ["heavy"], "mail"),
  craft("air", "jet", "To the dome", [600, 1200, 2000], ["heavy"], "dome"),
  g("air", "dive", "Skydive", [700, 1400, 2200], "dive", ["wind", "small"]),
  sport("feet", "hill", "Bascom Hill, on snow", [250, 700, 1400], ["slick"]),
  sport("feet", "skate", "Open skate", [120, 320, 650], ["small"]),
  sport("feet", "tray", "Traying", [250, 600, 1100], ["crowd"]),
  sport("feet", "climb", "Mt. Mendota", [50, 110, 190], ["heavy", "one"]),
  sport("feet", "jump", "Jump Around", [250, 500, 800], ["quick", "small"]),
  sport("feet", "vault", "Free run", [120, 300, 560], ["quick"]),
  g("feet", "sprint", "Hill sprint", [12, 22, 32], "roam:out-sprint"),
  g("feet", "geese", "Goose patrol", [20, 55, 95], "roam:out-geese", ["quick"]),
  g("feet", "papers", "Blown away", [24, 44, 62], "roam:out-papers", ["wind"]),
  g("feet", "lunch", "Lunch rush", [25, 50, 80], "roam:out-lunch", ["quick"]),
  g("feet", "photos", "Photo walk", [10, 17, 23], "roam:out-photos"),
  match("mind", "pool", "Eight ball", ["dark"]),
  match("mind", "pong", "Ping-pong", ["quick"]),
  match("mind", "chess", "Chess"),
  match("mind", "checkers", "Checkers"),
  match("mind", "four", "Four in a row"),
  sport("mind", "birds", "Birding", [60, 160, 300], ["quick"]),
  sport("mind", "safari", "Photo safari", [150, 300, 480], ["quick", "small"]),
  sport("mind", "feed", "The feeding train", [250, 520, 800], ["quick"]),
  sport("mind", "scoop", "Scoop line", [40, 90, 150], ["quick"]),
  sport("mind", "dig", "Bone dig", [18, 34, 52]),
  ...originalIds.map((id) =>
    originals[id].versus
      ? match(originals[id].dept, id, originals[id].name, ["quick"])
      : sport(originals[id].dept, id, originals[id].name, originals[id].stars, [
          "quick",
        ]),
  ),
  {
    ...g("aim", "fight", "Snowball fight", [6, 10, 16], "fight"),
    words: ["Score ten", "Win", "Win by seven"],
  },
  {
    ...g("aim", "royale", "Last one off the 80", [36, 46, 50], "royale", [
      "quick",
      "wind",
    ]),
    words: ["Last fifteen", "Last five", "Win"],
  },
  g("aim", "defend", "Hold the line", [3, 6, 10], "defend", hold, "waves"),
  {
    ...g("aim", "tag-teams", "Team tag", [6, 12, 20], "tag:teams", ["quick"]),
    words: ["Twenty tags", "Win", "Win by nine"],
  },
  {
    ...g("aim", "tag-flags", "Two flags", [1, 4, 5], "tag:flags", ["quick"]),
    words: ["Bring one home", "Win", "Win by two"],
  },
  {
    ...g("aim", "tag-free", "Everybody for themselves", [4, 6, 8], "tag:free", [
      "quick",
    ]),
    words: ["Top five", "Top three", "Win"],
  },
  g("aim", "tag-range", "Target range", [900, 2200, 4200], "tag:range", [
    "quick",
  ]),
  g("aim", "rush", "Zap rush", [1800, 3800, 6500], "defend:rush", hold),
  g("aim", "show", "Show and tell", [600, 1600, 1850], "defend:show", hold),
  g("aim", "zone", "Musical rings", [700, 1500, 2300], "defend:zone", hold),
  g("aim", "lone", "One life", [900, 2000, 3200], "defend:lone", hold),
  g("aim", "draft", "From scratch", [4, 8, 13], "defend:draft", hold, "waves"),
  g("aim", "raid", "Raid of the day", [4, 8, 13], "defend:raid", hold, "waves"),
  g("aim", "bosses", "Boss parade", [2, 4, 7], "defend:bosses", hold, "bosses"),
]
for (const v of games) v.dept = (homeOf(v.id) as Dept) ?? v.dept
const table = new Map(games.map((v) => [v.id, v]))
export const gameOf = (id: string) => table.get(id)
// ---------------------------------------------------------------- the levels
// These can only go so high, so what they ask for stays put.
const level3 =
  /^(race-|tag-|craft-(plane|train|jetski|sail|kayak|jet))|^(royale|fight|discs|photos|papers|sprint|geese|lunch|dive|dig|defend|rush|show|zone|lone|bosses|draft|raid|lanes|bags|rally|volley|barn|pool|pong|chess|checkers|four)$/
const kept = new Set<string>(originalIds.filter((id) => originals[id].fixed))
export const goalsAt = (game: Game, level: number) =>
  // Harder already pays less, so what it takes only creeps up.
  game.goals.map((v) => {
    if (level3.test(game.id) || kept.has(game.id)) return v
    const n = v * (1 + (level - 1) * 0.045)
    return n >= 200 ? round(n / 10) * 10 : round(n)
  }) as [number, number, number]
export const twistAt = (game: Game, level: number): Twist[] => {
  const all = game.twists ?? []
  if (!all.length || level < 4) return []
  if (level === TOP) return all
  // Every other level is just harder.
  return level % 2 ? [] : [all[(level / 2) % all.length]]
}
// -------------------------------------------------------------- the notebook
export type Mark = {
  // Stars by level, first to last.
  s: number[]
  // How good they are, out of a thousand, and the last dozen before that.
  r: number
  h: number[]
  // How many times, the best score, and -1 to be matched to how good they are.
  n: number
  b: number
  p: number
}
const KEY = "madison-ladder",
  CHANGED = "madison-ladder"
const blank = (): Mark => ({ s: [], r: 0, h: [], n: 0, b: 0, p: 0 })
let book: Record<string, Mark> | null = null
const open = () => {
  if (book) return book
  book = {}
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    if (v && typeof v === "object")
      for (const k of Object.keys(v))
        if (table.has(k)) book[k] = { ...blank(), ...v[k] }
  } catch {}
  return book
}
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(book))
  } catch {}
  if (typeof window !== "undefined") dispatchEvent(new Event(CHANGED))
}
export const heard = (then: () => void) => {
  addEventListener(CHANGED, then)
  return () => removeEventListener(CHANGED, then)
}
export const markOf = (id: string): Mark => open()[id] ?? blank()
// The furthest one they may try.
export const reached = (id: string) => {
  const { s } = markOf(id)
  let n = 1
  while (n < TOP && s[n - 1]) n++
  return n
}
export const starsOf = (id: string) =>
  markOf(id).s.reduce((a, b) => a + (b || 0), 0)
// What fits them: a little above how good they are.
const suits = (id: string) =>
  max(1, min(reached(id), floor(markOf(id).r / 100 + 1.15)))
// A game opens on the next level to beat. A level picked by hand holds for one
// game, and isn't written down.
const picks = new Map<string, number>()
export const matching = (id: string) => markOf(id).p < 0
export const levelNow = (id: string) => {
  const p = picks.get(id)
  if (p) return min(p, reached(id))
  return matching(id) ? suits(id) : reached(id)
}
// 0 goes back to the next level, and -1 matches them.
export const choose = (id: string, level: number) => {
  if (level > 0) picks.set(id, level)
  else picks.delete(id)
  open()[id] = { ...markOf(id), p: min(0, level) }
  keep()
}
// ------------------------------------------------------------- being played
let on: {
  game: Game
  level: number
  live: number
  auto: boolean
  long: boolean
} | null = null
// The ones that would go on for as long as somebody kept winning. They stop at
// the level's goal unless they are asked not to.
const ON =
  /^(kicks|saves|boot|bags|rally|volley|barn|puck|climb|skate|scoop|safari|feed|swim|tray|pool|pong|chess|checkers|four)$/
export const unending = (id: string) => ON.test(id)
const LONG = "madison-endless"
const longs = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(LONG) ?? "[]")
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export const endless = (id: string) => unending(id) && longs().includes(id)
export const setEndless = (id: string, yes: boolean) => {
  const v = longs().filter((k) => k !== id)
  try {
    localStorage.setItem(LONG, JSON.stringify(yes ? [...v, id] : v))
  } catch {}
  dispatchEvent(new Event(CHANGED))
}
// What one match comes to: `by` is how far ahead a winner was, or how close a
// loser got, nought to one.
export const matched = (won: boolean, by: number) =>
  round((won ? 60 : 0) + 40 * min(1, max(0, by)))
// Called as something starts. Whatever was on before is off.
export function step(id: string, level?: number) {
  const game = table.get(id)
  on = game
    ? {
        game,
        level: endless(id) ? 1 : (level ?? levelNow(id)),
        live: 0,
        auto: !picks.has(id),
        long: endless(id),
      }
    : null
  return on?.level ?? 1
}
export const off = () => {
  if (on) picks.delete(on.game.id)
  on = null
}
// How hard to be right now: 0 at the bottom, 1 at the top, and a bit either way
// for how it has been going. `span` is for games that count in something else.
export const edge = (span = 1) =>
  on ? max(0, (on.level - 1) / (TOP - 1) + on.live) * span : 0
export const playing = () => on?.level ?? 1
// Something went well, or didn't. It leans on whoever is winning and lets up on
// whoever isn't, further when it is choosing the level itself.
export const saw = (good: boolean, much = 1) => {
  if (!on) return
  // With no finish, every good thing makes the next one harder, for good.
  if (on.long) {
    if (good) on.live = min(1.6, on.live + 0.022 * much)
    return
  }
  const far = on.auto ? 0.2 : 0.08
  on.live = max(-far, min(far, on.live + (good ? 0.011 : -0.035) * much))
}
export const twisted = (t: Twist) =>
  !!on && twistAt(on.game, on.level).includes(t)
export type Graded = {
  id: string
  level: number
  stars: number
  // More than they had there.
  fresh: number
  // The level that has just opened.
  opened: number
  was: number
  now: number
  goals: [number, number, number]
  // Curds for the new stars.
  pay: number
}
// How it went. Call it once, before `off`.
export function grade(
  id: string,
  score: number,
  level?: number,
): Graded | null {
  const game = table.get(id)
  if (!game) return null
  const l = level ?? (on?.game === game ? on.level : levelNow(id)),
    goals = goalsAt(game, l),
    m = { ...markOf(id) },
    stars = goals.filter((v) => score >= v).length,
    had = m.s[l - 1] ?? 0,
    before = reached(id),
    was = m.r,
    // Three stars at the top is a thousand.
    shown = 100 * (l - 1 + min(1, max(0, score) / goals[2]))
  m.s = Array.from({ length: max(m.s.length, l) }, (_, i) => m.s[i] ?? 0)
  m.s[l - 1] = max(had, stars)
  // Up quickly, down slowly, and never under what the stars say.
  const floor_ = m.s.reduce((a, s, i) => (s ? i * 100 + s * 22 : a), 0)
  m.r = round(max(1, floor_, was + (shown - was) * (shown > was ? 0.55 : 0.07)))
  m.h = [...m.h, m.r].slice(-14)
  m.n++
  m.b = max(m.b, score)
  open()[id] = m
  picks.delete(id)
  keep()
  const fresh = max(0, stars - had),
    now = reached(id)
  if (now > before) count("/level/" + id + "/" + now)
  return {
    id,
    level: l,
    stars,
    fresh,
    opened: now > before ? now : 0,
    was,
    now: m.r,
    goals,
    pay: fresh * (20 + l * 8),
  }
}
// --------------------------------------------------------------- the grades
// The way the university gives them.
const scale: [number, string][] = [
  [800, "A"],
  [620, "AB"],
  [450, "B"],
  [300, "BC"],
  [170, "C"],
  [60, "D"],
  [1, "F"],
]
const points: Record<string, number> = {
  A: 4,
  AB: 3.5,
  B: 3,
  BC: 2.5,
  C: 2,
  D: 1,
  F: 0,
}
export const letter = (r: number) => scale.find(([v]) => r >= v)?.[1] ?? "–"
export const titles = (r: number) =>
  [
    "Not taken yet",
    "Walk-on",
    "Reserve",
    "Rotation",
    "Starter",
    "Captain",
    "All-conference",
    "All-American",
    "Pro",
    "Hall of fame",
    "Hall of fame",
  ][r ? min(10, 1 + floor(r / 111)) : 0]
export function report() {
  const taken = games.filter((v) => markOf(v.id).n),
    mean = (list: Game[], f: (v: Game) => number) =>
      list.length ? list.reduce((a, v) => a + f(v), 0) / list.length : 0
  return {
    taken: taken.length,
    stars: games.reduce((a, v) => a + starsOf(v.id), 0),
    most: games.length * TOP * 3,
    gpa: mean(taken, (v) => points[letter(markOf(v.id).r)] ?? 0),
    depts: (Object.keys(depts) as Dept[]).flatMap((id) => {
      const all = games.filter((v) => v.dept === id)
      if (!all.length) return []
      return {
        id,
        ...depts[id],
        games: all,
        // Only what they have tried, with how much of it that is beside it.
        now: round(
          mean(
            all.filter((v) => markOf(v.id).n),
            (v) => markOf(v.id).r,
          ),
        ),
        taken: all.filter((v) => markOf(v.id).n).length,
      }
    }),
  }
}
