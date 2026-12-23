import type { Guest } from "./engine"

// Where somebody was standing, and in which room if they were indoors.
export type Footprint = {
  x: number
  z: number
  yaw: number
  y?: number
  room?: { id: string; x: number; z: number; yaw: number }
}
// Who is out on foot: the person on this page, if they are walking around, and
// anyone else who has the city open right now.
export const looks = [
  { id: "fan", name: "Student", kind: 100, steps: 4, size: 3.1 },
  { id: "badger", name: "Badger", kind: 104, steps: 2, size: 3 },
  { id: "goose", name: "Goose", kind: 108, steps: 2, size: 2.8 },
  { id: "robot", name: "Lunch rover", kind: 110, steps: 2, size: 2.6 },
  { id: "turkey", name: "Turkey", kind: 112, steps: 2, size: 3 },
] as const
export type Walker = {
  id: string
  x: number
  y: number
  z: number
  dx: number
  dz: number
  // How fast they are going, for their feet.
  pace: number
  look: number
  // The outfit, folded up small.
  wear?: string
  // Counts up each time they wave.
  waves: number
  // When the last wave was seen here, for the hop that goes with it.
  hop: number
}
const words = [
    "Cardinal",
    "Lakeside",
    "Frozen",
    "Lucky",
    "Midnight",
    "Sleepy",
    "Golden",
    "Speedy",
    "Quiet",
    "Famous",
    "Extra",
    "Polite",
    "Wandering",
    "Bold",
    "Sunny",
    "Cheesy",
  ],
  beasts = [
    "Badger",
    "Goose",
    "Muskie",
    "Turkey",
    "Loon",
    "Otter",
    "Heron",
    "Fox",
    "Walleye",
    "Crane",
    "Rabbit",
    "Squirrel",
  ]
export const nameOf = (id: string) => {
  const n = parseInt(id.slice(0, 6), 16) || 0
  return words[n % words.length] + " " + beasts[(n >> 5) % beasts.length]
}
export const town = {
  me: null as Walker | null,
  others: [] as Walker[],
  indoors: false,
  // Whoever is drawn in the round this frame, so they aren't painted as well.
  solid: new Set<string>(),
  // Anyone else on foot: people with something to say, or everybody in a
  // snowball fight, who then have the hill to themselves.
  extra: [] as Guest[],
  only: null as Guest[] | null,
  // Where to set somebody down when they step off something.
  put: null as Footprint | null,
  // Where somebody last was, for getting on and off things.
  last: null as Footprint | null,
}
export function dressed(w: Walker, time: number): Guest {
  const look = looks[w.look] ?? looks[0],
    since = time - w.hop,
    step = w.pace > 0.4 ? Math.floor(time * (3 + w.pace)) % look.steps : 0,
    who = ((parseInt(w.id.slice(0, 4), 16) || 7) * 0.618) % 1
  return {
    x: w.x,
    y: w.y + (since < 1.5 ? Math.abs(Math.sin(since * 6.3)) * 0.7 : 0),
    z: w.z,
    size: look.size,
    kind: look.kind + step + 0.04 + who * 0.92,
    dx: w.dx,
    dz: w.dz,
  }
}
