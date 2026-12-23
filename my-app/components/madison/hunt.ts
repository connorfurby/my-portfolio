import { add } from "./best"

// Bucky hides somewhere new every day, the same place for everybody. All he
// leaves is a hint.
const holes: { at: [number, number]; hint: string; near: string }[] = [
  {
    at: [-1212, -66],
    hint: "I can hear water, and somebody handing out flyers.",
    near: "Library Mall",
  },
  {
    at: [-1580, -74],
    hint: "There’s a very serious man in a chair behind me.",
    near: "Bascom Hill",
  },
  {
    at: [-1030, 440],
    hint: "Big lawn, bigger roof. Somebody said there’s hockey tonight.",
    near: "Kohl Center",
  },
  {
    at: [-2322, 470],
    hint: "Under an arch, waiting for eleven o’clock kickoff.",
    near: "Camp Randall",
  },
  {
    at: [-1244, -240],
    hint: "Sunburst chairs as far as I can see. Brat in hand.",
    near: "The Terrace",
  },
  {
    at: [-2310, -240],
    hint: "Smells like lilacs. There’s an old house in the middle.",
    near: "Allen Garden",
  },
  {
    at: [-110, 8],
    hint: "Marble steps, a big white dome, and a lot of field trips.",
    near: "The Capitol",
  },
  {
    at: [-800, -104],
    hint: "Sixty roommates and a pool table. You know this house.",
    near: "Langdon",
  },
  {
    at: [-1168, -174],
    hint: "Hiding by a castle. A red one.",
    near: "The Red Gym",
  },
  {
    at: [-1680, -110],
    hint: "Every hour, fifty-six bells right over my head.",
    near: "The Carillon",
  },
  {
    at: [-1812, 160],
    hint: "Glass, fresh concrete and so many laptops.",
    near: "Morgridge Hall",
  },
  {
    at: [-440, -14],
    hint: "I’m on the street with no cars, near a very tall sign.",
    near: "State Street",
  },
  {
    at: [-2660, -424],
    hint: "Trees on one side, the lake on the other. Joggers keep waving.",
    near: "The Lakeshore Path",
  },
  {
    at: [-1880, 300],
    hint: "Ice cream, bowling, and a sunken fireplace nobody can find twice.",
    near: "Union South",
  },
]
const KEY = "madison-bucky"
export const dayOf = (d = new Date()) =>
  Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
export const today = () => holes[(dayOf() * 5 + 3) % holes.length]
export const caught = () => {
  try {
    return Number(localStorage.getItem(KEY)) === dayOf()
  } catch {
    return false
  }
}
export const catchHim = () => {
  try {
    localStorage.setItem(KEY, String(dayOf()))
    add("bucky")
  } catch {}
}
