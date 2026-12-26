import { build, cards, SIZE, type Side } from "./binder"
import { rivalAt } from "./rivals"
import { at237 } from "./spots"
import { inPark } from "./waterfront"

// Whoever will sit down and play cards, and where they are. Everybody here is made up.
// Their looks are the "cards" rows in rivals.ts, in this order; easiest first.
export type Shark = {
  id: string
  name: string
  place: string
  at: [number, number]
  // What they play, how good a card they own, and how well they use it.
  sides: Side[]
  top: number
  good: number
  // The one they're known for, which is what beating them the first time wins.
  ace: string
  hi: string
  won: string
  lost: string
}
export const sharks: Shark[] = [
  {
    id: "walt",
    name: "Walt",
    place: "The Terrace",
    at: [-1262, -222],
    sides: ["lake"],
    top: 1,
    good: 0.15,
    ace: "w.river-otter",
    hi: "I just found these in a drawer. Is this one good?",
    won: "Oh. I thought you wanted low points.",
    lost: "Did I win? I think I won.",
  },
  {
    id: "june",
    name: "June",
    place: "Library Mall",
    at: [-1212, -58],
    sides: ["woods", "sky"],
    top: 2,
    good: 0.35,
    ace: "w.red-fox",
    hi: "Loser returns my library book.",
    won: "It’s due Tuesday. Not your Tuesday.",
    lost: "Second floor, by the plants.",
  },
  {
    id: "dez",
    name: "Dez",
    place: "Union South",
    at: [-1905, 306],
    sides: ["town"],
    top: 2,
    good: 0.45,
    ace: "f.tank",
    hi: "I’ve got class in ten minutes. This’ll take five.",
    won: "I’ve got class. I’ve always had class.",
    lost: "Six minutes. I’m slipping.",
  },
  {
    id: "pearl",
    name: "Pearl",
    place: "James Madison Park",
    at: inPark(40, -70),
    sides: ["lake", "sky"],
    top: 2,
    good: 0.55,
    ace: "f.x-lighthouse",
    hi: "I’ve been playing since before there were pictures on them.",
    won: "Beginner’s luck. I’ve seen it since 1961.",
    lost: "Sit up straight, dear, and try again.",
  },
  {
    id: "gideon",
    name: "Gideon",
    place: "Bascom Hill",
    at: [-1560, -84],
    sides: ["night"],
    top: 3,
    good: 0.65,
    ace: "f.mirror",
    hi: "I’ve written a paper on this deck. Nobody has read it.",
    won: "That contradicts my entire second chapter.",
    lost: "As predicted on page nine.",
  },
  {
    id: "bex",
    name: "Bex",
    place: "Camp Randall",
    at: [-2316, 470],
    sides: ["town", "woods"],
    top: 3,
    good: 0.72,
    ace: "f.plow",
    hi: "Third quarter’s over. Deal.",
    won: "We’ll get you at home.",
    lost: "ON! And so on.",
  },
  {
    id: "ivo",
    name: "Ivo",
    place: "The Observatory",
    at: [-1948, -138],
    sides: ["sky", "night"],
    top: 4,
    good: 0.8,
    ace: "f.x-ringed-one",
    hi: "The stars said you’d come. They didn’t say you’d be late.",
    won: "Hm. Must have been a satellite.",
    lost: "It was all up there, if you’d looked.",
  },
  {
    id: "mags",
    name: "Mags",
    place: "The Capitol",
    at: [-128, 22],
    sides: ["town", "night"],
    top: 4,
    good: 0.86,
    ace: "f.bus80",
    hi: "I move that we begin. Seconded. By me.",
    won: "I’ll be asking for a recount.",
    lost: "The motion carries.",
  },
  {
    id: "silo",
    name: "Silo",
    place: "Picnic Point",
    at: [-3132, -416],
    sides: ["woods", "lake"],
    top: 5,
    good: 0.93,
    ace: "w.hidebehind",
    hi: "I don’t get many visitors. The trees play a slow game.",
    won: "Huh. Haven’t lost since the ice went out.",
    lost: "Come back when the leaves turn.",
  },
  {
    id: "ace",
    name: "The Dealer",
    place: "237 Langdon",
    at: at237(8, 22),
    sides: ["night", "sky"],
    top: 5,
    good: 1,
    ace: "f.professor",
    hi: "Everybody finds me in the end. Cut the deck.",
    won: "Well. The house is yours.",
    lost: "The house, as they say.",
  },
]
export const sharkOf = (id: string) => sharks.find((s) => s.id === id)
export const lookOf = (s: Shark) =>
  rivalAt("cards", (sharks.indexOf(s) + 0.5) / sharks.length).look
export function handOf(s: Shark): string[] {
  const n = sharks.indexOf(s),
    // Better players have two of the good ones; the rest have one.
    have = Object.fromEntries(
      cards.map((c) => [c.id, c.rare >= 3 && n < 7 ? 1 : 2]),
    ),
    deck = build(have, s.sides, s.top)
  if (!deck.includes(s.ace)) deck[0] = s.ace
  return deck.slice(0, SIZE)
}
