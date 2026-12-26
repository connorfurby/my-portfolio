import { dayNo } from "./planks"
import { current, setTheme } from "./themes"

// Other ways to play the same game: what the sky is doing, and rules that apply to
// nearly anything. Chosen on the card before a game, on while it is being played,
// and gone again afterwards. The odder it is, the more it pays.
export type Sky = { id: string; name: string; theme: string; worth: number }
export const skies: Sky[] = [
  { id: "", name: "As it is", theme: "", worth: 0 },
  { id: "sun", name: "Sunny", theme: "summer", worth: 0 },
  { id: "night", name: "Night", theme: "aurora", worth: 0.1 },
  { id: "snow", name: "Snow", theme: "winter", worth: 0.15 },
  { id: "fog", name: "Fog", theme: "fog", worth: 0.2 },
  { id: "storm", name: "Storm", theme: "storm", worth: 0.2 },
  { id: "dark", name: "Eclipse", theme: "eclipse", worth: 0.15 },
  { id: "mars", name: "Mars", theme: "mars", worth: 0.1 },
]
export type TwistId =
  "mirror" | "fast" | "slow" | "heads" | "tiny" | "giant" | "quake" | "box"
export type Twist = {
  id: TwistId
  name: string
  line: string
  worth: number
  // Only where there are people made of boxes to do it to.
  sport?: boolean
  // What it can't be on at the same time as.
  not?: TwistId[]
}
export const twists: Twist[] = [
  {
    id: "mirror",
    name: "Mirror",
    line: "Left is right. Right is left",
    worth: 0.5,
  },
  {
    id: "fast",
    name: "Double time",
    line: "Everything a third quicker",
    worth: 0.4,
    not: ["slow"],
  },
  {
    id: "slow",
    name: "Slow motion",
    line: "For practice. Pays less",
    worth: -0.4,
    not: ["fast"],
  },
  {
    id: "heads",
    name: "Big heads",
    line: "Everybody gets a very large one",
    worth: 0.1,
    sport: true,
  },
  {
    id: "tiny",
    name: "Tiny",
    line: "Same game, very small people",
    worth: 0.2,
    sport: true,
    not: ["giant"],
  },
  {
    id: "giant",
    name: "Giants",
    line: "Same game, very large people",
    worth: 0.2,
    sport: true,
    not: ["tiny"],
  },
  { id: "quake", name: "Earthquake", line: "It never stops", worth: 0.3 },
  {
    id: "box",
    name: "Press box",
    line: "Seen from up in the cheap seats",
    worth: 0.3,
    sport: true,
  },
]
const EVENT = "madison-twists"
const state = {
  sky: "",
  on: [] as TwistId[],
  // Whether a game is being played with them on.
  live: false,
}
let was: { id: string; live: boolean } | null = null
const told = () => dispatchEvent(new Event(EVENT))
export const chosen = () => state
export const onTwist = (fn: () => void) => {
  addEventListener(EVENT, fn)
  return () => removeEventListener(EVENT, fn)
}
export const twisted = (id: TwistId) => state.live && state.on.includes(id)
export const rate = () => (twisted("fast") ? 1.33 : twisted("slow") ? 0.62 : 1)
// What today's pair is, the same for everybody, and the sky it goes under.
export const remix = (sport: boolean) => {
  const n = dayNo(),
    list = twists.filter((t) => t.id !== "slow" && (sport || !t.sport)),
    a = list[n % list.length],
    rest = list.filter((t) => t !== a && !a.not?.includes(t.id))
  return {
    sky: skies[2 + (n % (skies.length - 2))].id,
    on: [a.id, rest[(n * 7 + 3) % rest.length].id],
  }
}
export const isRemix = (sport: boolean) => {
  const r = remix(sport)
  return state.sky === r.sky && r.on.every((t) => state.on.includes(t))
}
// How much more it is worth, as a share.
export const bonus = () => {
  if (!state.live) return 0
  const v =
    (skies.find((s) => s.id === state.sky)?.worth ?? 0) +
    state.on.reduce((a, t) => a + twists.find((q) => q.id === t)!.worth, 0)
  return v + (isRemix(true) || isRemix(false) ? 0.5 : 0)
}
export const toll = () => {
  const live = state.live
  state.live = true
  const v = bonus()
  state.live = live
  return v
}
// The sky changes at once, so what is behind the card is what will be played.
export function dress() {
  const s = skies.find((q) => q.id === state.sky)
  if (!s?.theme) {
    if (was) setTheme(was.id, was.live, false)
    was = null
    return
  }
  was ??= { id: current.theme.id, live: current.live }
  if (current.theme.id !== s.theme) setTheme(s.theme, false, false)
}
export function undress() {
  if (was) setTheme(was.id, was.live, false)
  was = null
  state.live = false
  if (typeof document !== "undefined")
    delete document.documentElement.dataset.mirror
}
export function setSky(id: string) {
  state.sky = id
  dress()
  told()
}
export function flip(id: TwistId) {
  const t = twists.find((q) => q.id === id)!
  state.on = state.on.includes(id)
    ? state.on.filter((v) => v !== id)
    : [...state.on.filter((v) => !t.not?.includes(v)), id]
  told()
}
export function takeRemix(sport: boolean) {
  if (isRemix(sport)) {
    state.sky = ""
    state.on = []
  } else Object.assign(state, remix(sport))
  dress()
  told()
}
// The whistle, and everything put back afterwards.
export function twistOn(sport: boolean) {
  state.on = state.on.filter(
    (t) => sport || !twists.find((q) => q.id === t)!.sport,
  )
  state.live = true
  if (state.on.includes("mirror"))
    document.documentElement.dataset.mirror = "true"
}
export function twistOff() {
  undress()
  state.sky = ""
  state.on = []
}
