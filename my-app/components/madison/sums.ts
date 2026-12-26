import { box, cards } from "./binder"
import { arms, collection } from "./arms"
import { catches, fish } from "./angling"
import { scores } from "./districts"
import { eggs } from "./eggs"
import { everyone, found as metAll } from "./fieldbook"
import { flyers } from "./flyers"
import { games, report } from "./ladder"
import { gradedAs, everything, type Item } from "./menu"
import { quests, stamped } from "./quests"
import { most, tally, trophies, type Trophy } from "./records"
import { has, stock } from "./stock"
import { metWild, WILD } from "./tamed"
import { everySkin, has as geared } from "./kitroom"
import { tally as onFoot } from "./satchel"
import { treasures } from "./treasures"

// Everything there is to finish, in one place. Each line of it is something
// kept elsewhere, brought down to how much is done and how much there is.
export type Track = {
  id: string
  name: string
  line: string
  ink: string
  done: number
  of: number
  // How much it counts toward the whole.
  worth: number
  // What opens it. A name on its own is a page of this same screen.
  go: string
  shot: string
}
const list = (key: string) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]")
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export type Ledger = {
  tracks: Track[]
  all: number
  marks: Trophy[]
  // Whatever is nearest to being finished, soonest first.
  next: { name: string; line: string; now: number; goal: number; go: string }[]
}
export function ledger(): Ledger {
  const t = tally(),
    r = report(),
    city = scores(),
    marks = trophies(t),
    wares = stock().filter((w) => w.aisle !== "fits"),
    caught = catches(),
    cracked = list("madison-eggs"),
    tracks: Track[] = [
      {
        id: "games",
        name: "Stars",
        line: `${r.taken} of ${games.length} games played, ten levels in each`,
        ink: "#ffd04a",
        done: r.stars,
        of: r.most,
        worth: 5,
        go: "games",
        shot: "royale",
      },
      {
        id: "city",
        name: "The city",
        line: "Every street, door and dock in 17 neighborhoods",
        ink: "#7addd6",
        done: city.all,
        of: 100,
        worth: 4,
        go: "city",
        shot: "roam",
      },
      {
        id: "marks",
        name: "Records",
        line: "One good day at each of these",
        ink: "#ff9a5a",
        done: marks.filter((m) => m.now >= m.goal).length,
        of: marks.length,
        worth: 3,
        go: "records",
        shot: "o-sprint",
      },
      {
        id: "finds",
        name: "The collection",
        line: "Buried, sunk, lost and left on rooftops",
        ink: "#b8a0ff",
        done: t.finds,
        of: treasures.length,
        worth: 2,
        go: "museum",
        shot: "o-dig",
      },
      {
        id: "gear",
        name: "Equipment",
        line: "Something better to play with, for every sport",
        ink: "#ff9f8a",
        done: everySkin().filter(geared).length,
        of: everySkin().length,
        worth: 2,
        go: "album:gear",
        shot: "o-pong",
      },
      {
        id: "afoot",
        name: "Found on foot",
        line: "What grows, a hundred gnomes, and what’s underfoot",
        ink: "#ffc27a",
        done:
          onFoot("nature").done + onFoot("gnomes").done + onFoot("lids").done,
        of: onFoot("nature").of + onFoot("gnomes").of + onFoot("lids").of,
        worth: 3,
        go: "album:gnomes",
        shot: "roam",
      },
      {
        id: "food",
        name: "Food",
        line: "Every counter in town, and the market",
        ink: "#ffb070",
        done: onFoot("food").done,
        of: onFoot("food").of,
        worth: 2,
        go: "album:food",
        shot: "o-scoop",
      },
      {
        id: "cards",
        name: "Trading cards",
        line: "People, places and things, at least one of each",
        ink: "#ff9ae0",
        done: Object.keys(box().own).length,
        of: cards.length,
        worth: 3,
        go: "cards:binder",
        shot: "cards",
      },
      {
        id: "loot",
        name: "Valuables",
        line: "Whatever made it to the hideout",
        ink: "#ffd766",
        done: onFoot("loot").done,
        of: onFoot("loot").of,
        worth: 5,
        go: "album:loot",
        shot: "o-heist",
      },
      {
        id: "wild",
        name: "Wildlife",
        line: "Everybody with feathers, fur, scales or too many legs",
        ink: "#8fe07a",
        done: metWild(),
        of: WILD,
        worth: 3,
        go: "wild",
        shot: "o-birds",
      },
      {
        id: "visitors",
        name: "Visitors",
        line: "Everyone who has landed, met at least once",
        ink: "#7ce0a0",
        done: metAll(),
        of: everyone.length,
        worth: 2,
        go: "visitors",
        shot: "bosses",
      },
      {
        id: "arms",
        name: "Blasters",
        line: "Yours to carry",
        ink: "#ff6a5a",
        done: collection(),
        of: arms.length,
        worth: 2,
        go: "arms:arms",
        shot: "defend",
      },
      {
        id: "wares",
        name: "Closet and room",
        line: "Hats, pets, moves and things for the wall",
        ink: "#ffb0d0",
        done: wares.filter(has).length,
        of: wares.length,
        worth: 2,
        go: "store",
        shot: "o-tray",
      },
      {
        id: "stamps",
        name: "Passport",
        line: "One thing hidden in every scene",
        ink: "#f4a0c0",
        done: stamped().length,
        of: quests.length,
        worth: 1,
        go: "passport",
        shot: "card",
      },
      {
        id: "errands",
        name: "Errands",
        line: "People around town who could use a hand",
        ink: "#ffcf8a",
        done: t.errands,
        of: most.errands,
        worth: 1,
        go: "roam:day",
        shot: "day",
      },
      {
        id: "fish",
        name: "Fish",
        line: "One of each, and some shouldn’t be here",
        ink: "#5ab4ff",
        done: fish.filter((f) => caught[f.id]).length,
        of: fish.length,
        worth: 1,
        go: "fish",
        shot: "c-angle",
      },
      {
        id: "eggs",
        name: "Easter eggs",
        line: "Click on anything that looks at you",
        ink: "#d8f07a",
        done: eggs.filter((e) => cracked.includes(e.id)).length,
        of: eggs.length,
        worth: 1,
        go: "",
        shot: "at-rooftop",
      },
      {
        id: "flyers",
        name: "Flyers and chairs",
        line: "Taped to poles, and gone missing from the Terrace",
        ink: "#a1f5ec",
        done: t.flyers + t.chairs,
        of: flyers.length + most.chairs,
        worth: 1,
        go: "roam",
        shot: "at-fountain",
      },
    ],
    weight = tracks.reduce((a, v) => a + v.worth, 0),
    share = tracks.reduce(
      (a, v) => a + (v.of ? Math.min(1, v.done / v.of) : 1) * v.worth,
      0,
    )
  return {
    tracks,
    marks,
    all: Math.floor((share / weight) * 100),
    next: marks
      .filter((m) => m.now < m.goal && m.now > 0)
      .sort((a, b) => b.now / b.goal - a.now / a.goal)
      .slice(0, 4),
  }
}
// The picture that goes with a game, by what it is graded as.
let shots: Map<string, Item> | null = null
export const itemOf = (id: string) => {
  if (!shots) {
    shots = new Map()
    for (const i of everything) {
      const g = gradedAs(i.id)
      if (g && !shots.has(g)) shots.set(g, i)
    }
  }
  return shots.get(id)
}
// A name for however far somebody is.
const ranks: [number, string][] = [
  [100, "Mayor of Madison"],
  [85, "Townie for life"],
  [65, "Fifth-year senior"],
  [45, "Upperclassman"],
  [28, "Sophomore"],
  [12, "First-year"],
  [0, "Just moved in"],
]
export const called = (n: number) => ranks.find(([v]) => n >= v)![1]
export const upNext = (n: number) =>
  [...ranks].reverse().find(([v]) => v > n) ?? null
