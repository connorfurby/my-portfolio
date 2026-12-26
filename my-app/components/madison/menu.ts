import { keyOf, turfs } from "./turfs"
import {
  depts,
  gameOf,
  games,
  markOf,
  reached,
  starsOf,
  type Dept,
} from "./ladder"
import { read } from "./best"
import { fleet } from "./fleet"
import { courses, rides, type Course } from "./rides"
import { caught } from "./hunt"
import { originalIds, originals } from "./originals"
import { pastimes } from "./pastimes"
import { most, type Sheet } from "./records"
import type { CraftId } from "./vessel"
import { unlocked } from "./tuning"

// The front desk: everything there is to do here, with a picture of each, how
// far somebody has got, and a way to be set down anywhere in town.
export type Item = {
  id: string
  name: string
  line: string
  // What to open: a mode, a mode and a detail, or a page.
  go?: string
  href?: string
  // What its picture is called, when that isn't its own name.
  shot?: string
}
type Shelf = { name: string; short?: string; items: Item[] }
// Things to do on the water and in the air, by what they are rather than by what
// they are done on. What to do them on is chosen once they are open.
const craft = (id: CraftId, name: string, line = fleet[id].line): Item => ({
    id: "craft:" + id,
    name,
    line,
    go: "craft:" + id,
    shot: "c-" + id,
  }),
  out = (id: string, name: string, line: string): Item => ({
    id: "out:" + id,
    name,
    line,
    go: "roam:out-" + id,
    shot: "o-" + id,
  }),
  race = (c: Course): Item => ({
    id: "race:" + c.id,
    name: c.name,
    line: c.line + ".",
    go: "drive:" + c.id,
    shot: "r-" + c.id,
  }),
  // Sets you down at the door of somewhere you can walk into.
  door = (id: string, name: string, line: string): Item => ({
    id: "door:" + id,
    name,
    line,
    go: "roam:at-" + id,
    shot: "d-" + id,
  })
// Everything there is to play, by where it happens.
const play: Shelf[] = [
  {
    name: "Start here",
    items: [
      {
        id: "roam",
        name: "Free roam",
        line: "Walk the whole city. Two hundred doors open.",
        go: "roam",
      },
      {
        id: "ride",
        name: "Go for a ride",
        line: `${rides.length} bikes, cars, boats and more. Bring one out anywhere.`,
        go: "drive:",
        shot: "v-racer",
      },
      {
        id: "day",
        name: "A day at UW",
        line: "A short story. My real work is the plot.",
        go: "roam:day",
      },
      {
        id: "curds",
        name: "Curd run",
        line: "Hot cheese curds, eighty seconds, tips in cash.",
        go: "drive:curds",
      },
      {
        id: "cards",
        name: "Trading cards",
        line: "A hundred and sixty-six to collect, and ten people who’ll play you for them.",
        go: "cards",
      },
      {
        id: "bucky",
        name: "Find Bucky",
        line: "He hides somewhere new every day.",
        go: "roam:bucky",
      },
    ],
  },
  {
    name: "With a blaster",
    short: "Blasters",
    items: [
      {
        id: "royale",
        name: "Last one off the 80",
        line: "Fifty people jump off a flying bus. One walks home.",
        go: "royale",
      },
      {
        id: "defend",
        name: "Hold the line",
        line: "Invaders want a landmark. Forty blasters say no.",
        go: "defend:story",
      },
      {
        id: "tag-teams",
        name: "Team tag",
        line: "Five a side, first to thirty. They shoot back.",
        go: "tag:teams",
      },
      {
        id: "tag-flags",
        name: "Two flags",
        line: "Take theirs home before they take yours.",
        go: "tag:flags",
      },
      {
        id: "tag-free",
        name: "Everybody for themselves",
        line: "Eight people, one winner, no friends.",
        go: "tag:free",
      },
      {
        id: "tag-range",
        name: "Target range",
        line: "75 seconds. Aim for the gold, spare Bucky.",
        go: "tag:range",
      },
      {
        id: "rush",
        name: "Zap rush",
        line: "150 seconds, and streaks multiply everything.",
        go: "defend:rush",
      },
      {
        id: "show",
        name: "Show and tell",
        line: "Every blaster there is, one after another.",
        go: "defend:show",
      },
      {
        id: "zone",
        name: "Musical rings",
        line: "Stay in a ring that won’t stay put.",
        go: "defend:zone",
      },
      {
        id: "lone",
        name: "One life",
        line: "Nothing to defend but yourself.",
        go: "defend:lone",
      },
      {
        id: "raid",
        name: "Raid of the day",
        line: "One place, two odd rules, new at midnight.",
        go: "defend:raid",
      },
      {
        id: "draft",
        name: "From scratch",
        line: "One pocket zapper. Find the rest as you go.",
        go: "defend:draft",
      },
      {
        id: "bosses",
        name: "Boss parade",
        line: "One, then two, then all three at once.",
        go: "defend:bosses",
      },
      {
        id: "fight",
        name: "Snowball fight",
        line: "Five a side on Bascom Hill. First to fifteen.",
        go: "fight",
      },
    ],
  },
  {
    name: "On the lake",
    short: "Lake",
    items: [
      {
        id: "lake",
        name: "The open lake",
        line: "Swim anywhere, dive under or fish. Nobody’s keeping time.",
        go: "drive:swim",
        shot: "c-scuba",
      },
      craft("jetski", "Buoy run", "Jet ski gates, ramps and a lot of spray"),
      craft("wake", "Wakeboarding"),
      craft("ski", "Slalom skiing"),
      craft("surf", "Wakesurfing"),
      craft("scuba", "Treasure dive"),
      {
        id: "wrecks",
        name: "Wreck dive",
        line: "Twelve things on the bottom of Mendota. This drops you over one you haven’t found.",
        go: "roam:dive",
        shot: "wrecks",
      },
      craft("angle", "Fishing"),
      craft("sail", "Sailing race"),
      craft("windsurf", "Windsurfing"),
      craft("kayak", "Wildlife paddle"),
    ],
  },
  {
    name: "In the air",
    short: "Air",
    items: [
      craft("plane", "Rings and air mail", "Eighteen rings, or fourteen sacks"),
      craft("jet", "Rooftop run"),
      {
        id: "dive",
        name: "Skydive",
        line: "Fourteen rings between the plane and Bascom Hill.",
        go: "dive",
      },
    ],
  },
  {
    name: "On the road",
    short: "Road",
    items: [
      {
        id: "stunt",
        name: "Trick show",
        line: "Wheelies, flips and six ramps. Ninety seconds.",
        go: "drive:stunt",
        shot: "v-bike",
      },
      craft("train", "The Last Train"),
    ],
  },
  {
    name: "Race day",
    short: "Races",
    items: courses.filter((c) => !c.path).map(race),
  },
  {
    name: "Street races",
    short: "Streets",
    items: courses.filter((c) => c.path).map(race),
  },
  {
    name: "Out in the city",
    short: "On foot",
    items: [
      out("geese", "Goose patrol", "Eight geese, one lawn, and no plan."),
      out("papers", "Blown away", "Somebody’s homework is all over the mall."),
      out("lunch", "Lunch rush", "Run lunches while they’re hot."),
      out("photos", "Photo walk", "Eight famous views, 24 stars."),
      out("sprint", "Hill sprint", "The bottom of Bascom to Abe."),
      out("discs", "Disc golf", "Three holes down the hill, and back up."),
    ],
  },
  {
    name: "Sports",
    items: Object.values(pastimes)
      .filter((p) => !(p.id in originals))
      .map((p) => out(p.id, p.name, p.line)),
  },
  {
    name: "Only in Madison",
    short: "The odd ones",
    items: originalIds.map((id) =>
      out(id, originals[id].name, originals[id].line),
    ),
  },
  {
    name: "Same games, other places",
    short: "More courts",
    items: turfs.map((t) => ({
      ...out(keyOf(t), t.name, t.line),
      shot: t.shot ?? "t-" + t.id,
    })),
  },
]
// Rooms worth walking into, with a picture of each.
export const insides: Item[] = [
  door("zoo", "Henry Vilas Zoo", "Bears, badgers, a carousel, a train."),
  door("prairie", "Curtis Prairie", "Tall grass and shy animals."),
  door("point", "Picnic Point", "Out to the fire ring at the tip."),
  door("in-nick", "The Nick", "Eight courts and a pool behind glass."),
  door("in-collegelibrary", "College Library", "A lake in every window."),
  door("in-chamberlin", "Physics museum", "You may touch everything."),
  door("in-gordon", "Gordon Avenue Market", "Twelve stations. One tray."),
  door("in-chemistry", "Chemistry", "The table of elements, wall sized."),
  door("in-vilas", "Cinematheque", "Free movies, up in Vilas Hall."),
  door("in-birge", "Greenhouses", "Desert to jungle in thirty steps."),
  door("in-law", "Law Library", "Read under a mural from 1942."),
  door("in-centers", "Engineering Centers", "Circuits set in the floor."),
  door("in-nancy", "Design gallery", "Quilts, chairs and good light."),
  door("in-kellner", "Kellner Center", "A whole field, indoors. New in 2026."),
  door("in-research", "Fusion lab", "A small star in a ring of magnets."),
  door(
    "in-spacescience",
    "Space Science",
    "The weather, seen from 22,000 miles.",
  ),
  door("in-genetics", "Genetics", "You, magnified, up three floors."),
  door("in-sterling", "Sterling Hall", "Astronomy, under its own sky."),
  door("in-noland", "Zoology", "Bones, birds and labeled drawers."),
  door("in-animal", "Animal Sciences", "Two cows who will hear you out."),
  door("in-vanhise", "Van Hise, up top", "Six languages and both lakes."),
  door("commons", "Monona Terrace", "Wright’s arches, and the other lake."),
  door("bar-mickies", "Mickies Dairy Bar", "Red stools since 1946."),
  door("bar-leopolds", "Leopold’s", "Books on one side, bar on the other."),
  door("bar-great-dane", "The Great Dane", "A brewpub in an 1850s hotel."),
  door("bar-used-bicycles", "Used bicycles", "And a very tall one."),
]
const shelves: Shelf[] = [
  {
    name: "Work",
    items: [
      {
        id: "ask",
        name: "Ask Madison",
        line: "Ask about me. It answers and walks you there.",
        go: "ask",
      },
      {
        id: "job",
        name: "I’m hiring",
        line: "Paste a job. Get a tour of only what fits it.",
        go: "ask:job",
      },
      {
        id: "tour",
        name: "60-second tour",
        line: "It drives. You get the highlights.",
        go: "tour",
      },
      {
        id: "built",
        name: "How I built Madison",
        line: "Maps, shaders and the tricks that keep it fast.",
        href: "/built",
      },
    ],
  },
  {
    name: "See",
    items: [
      {
        id: "time",
        name: "Time machine",
        line: "Wind Madison back to 1848 and watch it grow.",
        go: "time",
      },
      {
        id: "scope",
        name: "Observatory",
        line: "Point the telescope at tonight’s real sky.",
        go: "scope",
      },
      {
        id: "xray",
        name: "X-ray",
        line: "Peel the city back to wires, pieces and maps.",
        go: "xray",
      },
      {
        id: "photo",
        name: "Photo mode",
        line: "Fly a camera, change the lens, film six seconds.",
        go: "photo",
      },
      {
        id: "passport",
        name: "Passport",
        line: "One thing hides in every scene.",
        go: "passport",
      },
    ],
  },
  {
    name: "Make",
    items: [
      {
        id: "card",
        name: "Send a postcard",
        line: "A picture of this spot, with a link back to it.",
        go: "card",
      },
      {
        id: "mural",
        name: "Paint the wall",
        line: "One mural on Library Mall, painted by everyone.",
        go: "mural",
      },
      {
        id: "birds",
        name: "Flamingo guestbook",
        line: "Plant one on Bascom Hill with a note.",
        go: "flamingos",
      },
      {
        id: "bell",
        name: "Play the Carillon",
        line: "Write a tune for the bell tower and send it.",
        go: "carillon",
      },
      {
        id: "juke",
        name: "Jukebox",
        line: "My real Spotify playlists, on tape. The city dances along.",
        go: "juke",
      },
      {
        id: "radio",
        name: "Campus radio",
        line: "Six stations, static in between, and a few buttons.",
        go: "radio",
      },
      {
        id: "build",
        name: "Build a town",
        line: "Be the mayor of a raft on Lake Mendota, or just build.",
        go: "build",
      },
    ],
  },
]
// The places with a picture of their own.
export const famous = [
  "rotunda",
  "orpheum",
  "kohl",
  "fountain",
  "redgym",
  "liberty",
  "abe",
  "rooftop",
  "morgridge",
  "randall",
  "garden",
  "swenson",
  "dome",
]
// Three different things to put at the front every day.
export const picks = [
  ["roam", "out:bat", "race:state"],
  ["royale", "out:geese", "craft:jetski"],
  ["out:drill", "stunt", "scope"],
  ["craft:train", "royale", "out:discs"],
  ["dive", "out:jump", "bucky"],
  ["out:lanes", "race:karts", "tag-flags"],
  ["day", "craft:jet", "out:photos"],
]
export const nth = ["", "1st", "2nd", "3rd", "4th", "5th"],
  clock = (t: number) =>
    Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0")
// How somebody has done at a thing, in a few words.
export const score = (id: string, t: Sheet): string => {
  const [kind, which] = id.split(":")
  if (which) {
    if (kind === "race") {
      const l = t.laps.find((l) => l.id === which)
      return l?.time
        ? `${clock(l.time)}${l.place ? ", " + nth[l.place] : ""}`
        : ""
    }
    const best = read(
      "madison-best-" +
        { craft: "craft-", out: "out-", game: "" }[kind] +
        which,
    )
    return best ? `Best ${best.toLocaleString("en-US")}` : ""
  }
  switch (id) {
    case "ride":
      return `${rides.filter(unlocked).length} of ${rides.length} yours`
    case "stunt": {
      const best = read("madison-best-stunts")
      return best ? `Best ${best.toLocaleString("en-US")}` : ""
    }
    case "roam":
      return t.doors ? `${t.doors} of ${most.doors} doors` : ""
    case "day":
      return t.errands
        ? `${Math.min(t.errands, most.errands)} of ${most.errands} errands`
        : ""
    case "curds":
      return t.curds ? `Best night $${t.curds}` : ""
    case "dive":
      return t.dive ? `Best ${t.dive.toLocaleString("en-US")}` : ""
    case "defend":
      return t.defend
        ? `${t.held} of 7 held, best ${t.defend} ${t.defend === 1 ? "wave" : "waves"}`
        : ""
    case "royale": {
      const best = read("madison-best-royale")
      return best ? (best > 49 ? "Won it" : `Best: ${51 - best} of 50`) : ""
    }
    case "fight":
      return t.snow ? `${t.snow} ${t.snow === 1 ? "win" : "wins"}` : ""
    case "passport":
      return `${t.stamps} of ${most.stamps} stamps`
    case "bucky":
      return caught()
        ? "Found today"
        : t.bucky
          ? `Found ${t.bucky} ${t.bucky === 1 ? "time" : "times"}`
          : ""
  }
  return ""
}

// The game a card is graded as, if it is one.
export const gradedAs = (id: string): string | null => {
  const [kind, which] = id.split(":"),
    v =
      kind === "craft"
        ? games.find((g) => g.id.startsWith("craft-" + which))?.id
        : kind === "race"
          ? "race-" + which
          : kind === "out"
            ? which
            : id === "stunt"
              ? "stunts"
              : // The guestbook, not the birding.
                id === "birds"
                ? ""
                : id
  return v && gameOf(v) ? v : null
}
// Everything, once, and then sorted into worlds. A game goes where its
// department is. Anything that isn't marked goes where it was listed.
const every = [...play, ...shelves].flatMap((s) => s.items),
  homes: Record<string, string> = {
    roam: "feet",
    day: "feet",
    bucky: "feet",
    cards: "mind",
    ride: "wheels",
    lake: "lake",
  }
export const everything: Item[] = [...every, ...insides]
export const find = (id: string) => everything.find((i) => i.id === id)
export type World = {
  id: string
  name: string
  line: string
  ink: string
  // Nine by nine.
  art: string
  // The picture on its tile.
  shot: string
  items: Item[]
}
const world = (
  id: Dept,
  name: string,
  line: string,
  shot: string,
  art: string,
): World => ({
  id,
  name,
  line,
  ink: depts[id].ink,
  art,
  shot,
  items: every.filter((i) => {
    const g = gradedAs(i.id)
    // The odd ones have a world of their own.
    if (g && g in originals) return false
    return g ? gameOf(g)?.dept === id : homes[i.id] === id
  }),
})
export const worlds: World[] = [
  {
    id: "odd",
    name: "Only in Madison",
    line: "Runaway Zambonis, flamingos and a very large badger.",
    ink: "#ff8cc0",
    art: "M4 0h1v3h4v1H7v2h1v3H6V7H3v2H1V6h1V4H0V3h4z",
    shot: "o-giant",
    items: every.filter((i) => (gradedAs(i.id) ?? "") in originals),
  },
  world(
    "aim",
    "Blasters",
    "Fifty off a bus, laser tag and a lot of invaders.",
    "royale",
    "M0 3h7V2h1v1h1v2H7v1H5v1H4v2H2V6H0z",
  ),
  world(
    "feet",
    "On foot",
    "Rooftops, geese and somebody’s homework.",
    "o-vault",
    "M4 0h2v2H4zM2 3h5v1h1v1H6v1h1v3H6V7H4v1H2v1H1V8h1V7h1V5H2V4H1V3h1z",
  ),
  world(
    "wheels",
    "Wheels",
    "Nine races, a train and hot cheese curds.",
    "v-racer",
    "M2 2h5v1h1v1h1v3H8v1H6V7H3v1H1V7H0V4h1V3h1zM3 3v1h3V3z",
  ),
  world(
    "lake",
    "The lake",
    "Skis, sails and whatever is at the bottom.",
    "c-jetski",
    "M4 0h1v1h1v1h1v2H5V1H4zM3 1h1v4H1V4h1V2h1zM0 6h9v1H8v1H1V7H0z",
  ),
  world(
    "air",
    "The air",
    "Planes, jet packs and a long way down.",
    "c-plane",
    "M4 0h1v3h4v2H5v2h1v1H3V7h1V5H0V3h4z",
  ),
  world(
    "ball",
    "Ball sports",
    "Camp Randall, the Kohl Center and the sand.",
    "o-bat",
    "M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2zM4 1v3H1v1h3v3h1V5h3V4H5V1z",
  ),
  world(
    "mind",
    "Game night",
    "Pool, chess and a few slower pleasures.",
    "o-pool",
    "M1 1h7v7H1zM2 2v1h1V2zM6 2v1h1V2zM4 4v1h1V4zM2 6v1h1V6zM6 6v1h1V6z",
  ),
]
const shelfOf = (name: string) =>
  shelves.find((s) => s.name === name)?.items ?? []
export const corners: World[] = [
  {
    id: "see",
    name: "Look around",
    line: "Back to 1848, or up at tonight’s stars.",
    ink: "#a1f5ec",
    art: "M2 2h5v1h1v1h1v1H8v1H7v1H2V6H1V5H0V4h1V3h1zM4 4v1h1V4z",
    shot: "time",
    items: shelfOf("See"),
  },
  {
    id: "make",
    name: "Make something",
    line: "Tunes, towns, postcards and paint.",
    ink: "#ffb0d0",
    art: "M6 0h2v1h1v2H8v1H7v1H6v1H5v1H4v1H0V5h1V4h1V3h1V2h1V1h2z",
    shot: "build",
    items: shelfOf("Make"),
  },
  {
    id: "work",
    name: "My work",
    line: "Ask about me, or take the short tour.",
    ink: "#ffcf8a",
    art: "M3 1h3v1h3v6H0V2h3zM1 4v1h7V4z",
    shot: "ask",
    items: shelfOf("Work"),
  },
]
// How far along somebody is with everything in one.
export const along = (w: World) => {
  const ids = w.items.map((i) => gradedAs(i.id)).filter((v): v is string => !!v)
  return {
    games: ids.length,
    played: ids.filter((v) => markOf(v).n).length,
    stars: ids.reduce((a, v) => a + starsOf(v), 0),
  }
}
export type Order = "all" | "new" | "near" | "best"
export const orders: [Order, string][] = [
  ["all", "Everything"],
  ["new", "Not played"],
  ["near", "Nearly there"],
  ["best", "Best grades"],
]
// How close they are to the next star at the furthest level they have, 0 to 1.
export const nearly = (id: string) => {
  const m = markOf(id),
    g = gameOf(id),
    l = reached(id)
  if (!m.n || !g) return 0
  const next = g.goals[Math.min(2, m.s[l - 1] ?? 0)]
  return Math.min(0.99, m.b / next)
}
export const ordered = (list: Item[], by: Order): Item[] => {
  if (by === "all") return list
  const marked = list
    .map((it) => ({ it, id: gradedAs(it.id) }))
    .filter((v): v is { it: Item; id: string } => !!v.id)
  if (by === "new")
    return marked.filter((v) => !markOf(v.id).n).map((v) => v.it)
  const worth = by === "near" ? nearly : (id: string) => markOf(id).r
  return marked
    .filter((v) => markOf(v.id).n)
    .sort((a, b) => worth(b.id) - worth(a.id))
    .map((v) => v.it)
}
// Short lists kept in this browser: what was opened last, and what is pinned.
const list = (key: string) => ({
  read: (): string[] => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? "[]")
      return Array.isArray(v) ? v.filter((i) => typeof i === "string") : []
    } catch {
      return []
    }
  },
  keep: (v: string[]) => {
    try {
      localStorage.setItem(key, JSON.stringify(v))
    } catch {}
  },
})
export const recent = list("madison-recent"),
  pinnedList = list("madison-pins")
