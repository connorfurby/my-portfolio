import { originalIds, originals } from "./originals"
import { heats } from "./heats"
import { runs } from "./planks"
import { arms } from "./arms"
import { read } from "./best"
import { crafts } from "./fleet"
import { flyers } from "./flyers"
import { errands } from "./story"
import { armRank } from "./mastery"
import { logOf } from "./miles"
import { rides } from "./rides"
import { quests, stamped } from "./quests"
import { recall, strays } from "./finds"
import { doors } from "./interiors"
import { finished, visited } from "./districts"
import type { Outfit } from "./wardrobe"

// Everything somebody has managed so far, all of it kept in this browser.
export const races = [
  ["state", "State Street Sprint"],
  ["drive", "Route 80"],
  ["regatta", "Mendota Regatta"],
  ["mall", "Resurfacing"],
  ["avenue", "University Avenue"],
  ["langdon", "Langdon"],
  ["square", "Capitol Square 500"],
  ["cross", "Crosstown"],
  ["karts", "Kart night"],
  ...heats.map((c): [string, string] => [c.id, c.name]),
] as readonly (readonly [id: string, name: string])[]
export type Sheet = ReturnType<typeof tally>
// What has been bought, straight out of the wallet's own notes.
const stash = () => {
  try {
    const p = JSON.parse(localStorage.getItem("madison-purse") ?? "{}") ?? {},
      up = (p.up ?? {}) as Record<string, number>,
      cars: Record<string, number> = {}
    for (const k of Object.keys(up))
      if (!/^(arm|dive|rod)\./.test(k)) {
        const car = k.split(".")[0]
        cars[car] = (cars[car] ?? 0) + up[k]
      }
    return {
      // Two come free.
      blasters:
        2 +
        ((p.own ?? []) as string[]).filter((v) => v.startsWith("arm:")).length,
      tuned: Math.max(0, ...Object.values(cars)),
    }
  } catch {
    return { blasters: 2, tuned: 0 }
  }
}
const found = () => {
  try {
    const v = JSON.parse(localStorage.getItem("madison-treasures") ?? "null")
    return Object.keys(v?.got ?? {}).length
  } catch {
    return 0
  }
}
// The best rank any blaster has reached, and the most any vehicle has been driven.
const ranked = () => Math.max(1, ...arms.map((a) => armRank(a.id)))
const driven = () =>
  Math.floor(Math.max(0, ...rides.map((r) => logOf(r).far ?? 0)) / 1000)
export function tally() {
  const seen = recall(),
    list = (key: string) => {
      try {
        const v = JSON.parse(localStorage.getItem(key) ?? "[]")
        return Array.isArray(v) ? v : []
      } catch {
        return []
      }
    },
    run = (id: string): { time: number } | null => {
      try {
        return JSON.parse(localStorage.getItem("madison-run-" + id) ?? "null")
      } catch {
        return null
      }
    },
    laps = races.map(([id, name]) => ({
      id,
      name,
      time: run(id)?.time ?? 0,
      // 5 for first, down to 1 for last.
      place: read("madison-best-place-" + id)
        ? 6 - read("madison-best-place-" + id)
        : 0,
    }))
  return {
    chairs: strays.filter((_, i) => seen.has("chair-" + i)).length,
    stamps: stamped().length,
    flyers: flyers.filter((_, i) => seen.has("flyer-" + i)).length,
    doors: doors().filter((d) => seen.has(d.id)).length,
    // Favors are kept in the same list, but they aren't errands.
    errands: list("madison-errands").filter((v) => !/^favor-/.test(v)).length,
    laps,
    medals: laps.filter((l) => l.place && l.place < 4).length,
    golds: laps.filter((l) => l.place === 1).length,
    kick: read("madison-best-out-boot"),
    homers: read("madison-best-out-bat"),
    bags: read("madison-best-out-bags"),
    pins: read("madison-best-out-lanes"),
    drives: read("madison-best-out-drill"),
    beat: read("madison-best-out-jump"),
    ranked: ranked(),
    miles: driven(),
    sail: read("madison-best-sail"),
    wall: read("madison-best-out-climb"),
    geese: read("madison-best-out-geese"),
    papers: read("madison-best-out-papers"),
    lunch: read("madison-best-out-lunch"),
    photos: read("madison-best-out-photos"),
    discs: read("madison-best-out-discs"),
    sprint: read("madison-best-out-sprint"),
    kicks: read("madison-best-out-kicks"),
    pickup: read("madison-best-out-hoops"),
    rally: read("madison-best-out-rally"),
    swim: read("madison-best-out-swim"),
    skate: read("madison-best-out-skate"),
    tray: read("madison-best-out-tray"),
    ...runs(),
    birds: read("madison-best-out-birds"),
    safari: read("madison-best-out-safari"),
    feed: read("madison-best-out-feed"),
    hoops: read("madison-best-out-kohl"),
    serve: read("madison-best-out-barn"),
    scoop: read("madison-best-out-scoop"),
    dig: read("madison-best-out-dig"),
    fish: read("madison-best-craft-angle-pier"),
    row: read("madison-best-out-crew"),
    dive: read("madison-dive-score"),
    snow: read("madison-best-snow"),
    curds: read("madison-best-curds"),
    bucky: read("madison-best-bucky"),
    crafts: crafts.filter((c) => read("madison-best-craft-" + c)).length,
    ski: read("madison-best-craft-ski"),
    wake: read("madison-best-craft-wake"),
    rings: read("madison-best-craft-plane-rings"),
    train: read("madison-best-craft-train-loop"),
    regatta: read("madison-best-craft-sail"),
    defend: read("madison-best-defend"),
    zaps: read("madison-best-zaps"),
    // The collection, straight out of its own notes. See treasures.ts.
    finds: found(),
    quarters: finished(),
    parts: visited(),
    held: "capitol,library,bascom,sigep,terrace,kohl,randall"
      .split(",")
      .filter((id) => read("madison-best-defend-" + id) >= 10).length,
    ...stash(),
  }
}
export const most = {
  chairs: strays.length,
  stamps: quests.length,
  medals: races.length,
  doors: doors().length,
  errands: errands.length,
}
export const earned = (o: Outfit, t: Sheet) =>
  !o.need || t[o.need[0]] >= o.need[1]
export const needs: Record<"chairs" | "stamps" | "medals", string> = {
  chairs: "stray chairs",
  stamps: "passport stamps",
  medals: "race medals",
}
export type Trophy = {
  name: string
  line: string
  now: number
  goal: number
  go: string
}
export const trophies = (t: Sheet): Trophy[] => [
  {
    name: "Been around",
    line: "Set foot in all 17 neighborhoods",
    now: t.parts,
    goal: 17,
    go: "progress",
  },
  {
    name: "Cartographer",
    line: "Finish a neighborhood",
    now: t.quarters,
    goal: 1,
    go: "progress",
  },
  {
    name: "All of Madison",
    line: "Finish every one of them",
    now: t.quarters,
    goal: 17,
    go: "progress",
  },
  {
    name: "Local",
    line: "Walk through 10 doors",
    now: t.doors,
    goal: 10,
    go: "roam",
  },
  {
    name: "Knows everybody",
    line: "Finish every errand",
    now: t.errands,
    goal: most.errands,
    go: "roam",
  },
  {
    name: "Chair person",
    line: "Bring back all 12 Terrace chairs",
    now: t.chairs,
    goal: most.chairs,
    go: "roam",
  },
  {
    name: "Frequent visitor",
    line: "Fill the passport",
    now: t.stamps,
    goal: most.stamps,
    go: "passport",
  },
  {
    name: "Pole position",
    line: "Win a race outright",
    now: t.golds,
    goal: 1,
    go: "drive:state",
  },
  {
    name: "Full podium",
    line: "Top three in every race",
    now: t.medals,
    goal: races.length,
    go: "drive:avenue",
  },
  {
    name: "Golden skies",
    line: "Score 2,000 on the skydive",
    now: t.dive,
    goal: 2000,
    go: "dive",
  },
  {
    name: "King of the hill",
    line: "Win 3 snowball fights",
    now: t.snow,
    goal: 3,
    go: "fight",
  },
  {
    name: "Still squeaky",
    line: "Earn $60 in one curd run",
    now: t.curds,
    goal: 60,
    go: "drive:curds",
  },
  {
    name: "Splash hit",
    line: "Score 90 in the home run derby",
    now: t.homers,
    goal: 90,
    go: "roam:out-bat",
  },
  {
    name: "Two hundred game",
    line: "Bowl 200 at Union South",
    now: t.pins,
    goal: 200,
    go: "roam:out-lanes",
  },
  {
    name: "Fourth quarter comeback",
    line: "Score 400 in the two-minute drill",
    now: t.drives,
    goal: 400,
    go: "roam:out-drill",
  },
  {
    name: "Beat his dad",
    line: "Score 75 at cornhole",
    now: t.bags,
    goal: 75,
    go: "roam:out-bags",
  },
  {
    name: "Seismic event",
    line: "Score 700 in Jump Around",
    now: t.beat,
    goal: 700,
    go: "roam:out-jump",
  },
  {
    name: "Solid gold",
    line: "Take a blaster to rank 25",
    now: t.ranked,
    goal: 25,
    go: "arms",
  },
  {
    name: "Broken in",
    line: "Drive one vehicle 50 kilometers",
    now: t.miles,
    goal: 50,
    go: "shop",
  },
  {
    name: "Three points",
    line: "Score 30 kicking at Camp Randall",
    now: t.kick,
    goal: 30,
    go: "roam:out-boot",
  },
  {
    name: "Summit",
    line: "Score 150 on Mt. Mendota",
    now: t.wall,
    goal: 150,
    go: "roam:out-climb",
  },
  {
    name: "Heat check",
    line: "Score 40 at the Kohl Center",
    now: t.hoops,
    goal: 40,
    go: "roam:out-kohl",
  },
  {
    name: "Employee of the month",
    line: "Score 120 on the scoop line",
    now: t.scoop,
    goal: 120,
    go: "roam:out-scoop",
  },
  {
    name: "Handle with care",
    line: "Score 50 on a bone dig",
    now: t.dig,
    goal: 50,
    go: "roam:out-dig",
  },
  {
    name: "The one that didn’t",
    line: "Score 500 fishing off the pier",
    now: t.fish,
    goal: 500,
    go: "craft:angle",
  },
  {
    name: "Well read",
    line: "Read every flyer on campus",
    now: t.flyers,
    goal: flyers.length,
    go: "roam",
  },
  {
    name: "Shepherd",
    line: "Get all eight geese home",
    now: t.geese,
    goal: 41,
    go: "roam:out-geese",
  },
  {
    name: "Straight A’s",
    line: "Catch every page, with time to spare",
    now: t.papers,
    goal: 50,
    go: "roam:out-papers",
  },
  {
    name: "Regulars",
    line: "Make $60 in one lunch rush",
    now: t.lunch,
    goal: 60,
    go: "roam:out-lunch",
  },
  {
    name: "Full roll",
    line: "Earn 20 stars on the photo walk",
    now: t.photos,
    goal: 20,
    go: "roam:out-photos",
  },
  {
    name: "Under par",
    line: "Finish disc golf at par or better",
    now: t.discs,
    goal: 40,
    go: "roam:out-discs",
  },
  {
    name: "Off the training ground",
    line: "Score 150 from the spot",
    now: t.kicks,
    goal: 150,
    go: "roam:out-kicks",
  },
  {
    name: "Next on the court",
    line: "Score 70 at pickup",
    now: t.pickup,
    goal: 70,
    go: "roam:out-hoops",
  },
  {
    name: "Winner stays on",
    line: "Score 100 in a rally at Cole",
    now: t.rally,
    goal: 100,
    go: "roam:out-rally",
  },
  {
    name: "Lake legs",
    line: "Score 300 swimming dock to dock",
    now: t.swim,
    goal: 300,
    go: "roam:out-swim",
  },
  {
    name: "Fresh ice",
    line: "Score 300 at open skate",
    now: t.skate,
    goal: 300,
    go: "roam:out-skate",
  },
  {
    name: "Every line",
    line: "Finish all seven free running courses",
    now: t.lines,
    goal: 7,
    go: "roam:out-vault",
  },
  {
    name: "Gold feet",
    line: "Win gold on three of them",
    now: t.linesGold,
    goal: 3,
    go: "roam:out-vault",
  },
  {
    name: "The outside stairs",
    line: "Get to the top of Van Hise without going in",
    now: t.hise,
    goal: 1,
    go: "roam:out-vault",
  },
  {
    name: "Long way out",
    line: "Run 750 metres on the course that never ends",
    now: t.ever,
    goal: 750,
    go: "roam:out-vault",
  },
  {
    name: "Return your tray",
    line: "Score 900 down Observatory Hill",
    now: t.tray,
    goal: 900,
    go: "roam:out-tray",
  },
  {
    name: "Up before class",
    line: "Score 300 birding in Muir Woods",
    now: t.birds,
    goal: 300,
    go: "roam:out-birds",
  },
  {
    name: "Cover story",
    line: "Score 450 on a photo safari",
    now: t.safari,
    goal: 450,
    go: "roam:out-safari",
  },
  {
    name: "Head keeper",
    line: "Score 800 on the feeding train",
    now: t.feed,
    goal: 800,
    go: "roam:out-feed",
  },
  {
    name: "Captain of everything",
    line: "Take out every craft there is: water, air and rail",
    now: t.crafts,
    goal: crafts.length,
    go: "craft:jetski",
  },
  {
    name: "Round the buoys",
    line: "Ski past 24 buoys in one set",
    now: t.ski,
    goal: 24,
    go: "craft:ski",
  },
  {
    name: "Off the wake",
    line: "Score 3,000 on the wakeboard",
    now: t.wake,
    goal: 3000,
    go: "craft:wake",
  },
  {
    name: "Lord of the rings",
    line: "Score 6,000 in the floatplane",
    now: t.rings,
    goal: 6000,
    go: "craft:plane",
  },
  {
    name: "On time",
    line: "Score 5,000 round the whole train loop",
    now: t.train,
    goal: 5000,
    go: "craft:train@loop",
  },
  {
    name: "First to finish",
    line: "Score 1,400 in the sailing race",
    now: t.regatta,
    goal: 1400,
    go: "craft:sail",
  },
  {
    name: "Not on my hill",
    line: "Hold any landmark for ten waves",
    now: t.defend,
    goal: 10,
    go: "defend",
  },
  {
    name: "Home field",
    line: "Hold three different landmarks",
    now: t.held,
    goal: 3,
    go: "defend",
  },
  {
    name: "Pest control",
    line: "Zap 500 invaders",
    now: t.zaps,
    goal: 500,
    go: "defend",
  },
  {
    name: "Fully loaded",
    line: "Own eight blasters",
    now: t.blasters,
    goal: 8,
    go: "arms",
  },
  {
    name: "Gearhead",
    line: "Fit every upgrade to one vehicle",
    now: t.tuned,
    goal: 16,
    go: "shop",
  },
  {
    name: "On display",
    line: "Find 12 things for the collection",
    now: t.finds,
    goal: 12,
    go: "museum",
  },
  {
    name: "Curator",
    line: "Find all 48",
    now: t.finds,
    goal: 48,
    go: "museum",
  },
  {
    name: "Badger tracker",
    line: "Find Bucky on 5 different days",
    now: t.bucky,
    goal: 5,
    go: "roam:bucky",
  },
  // Each of the odd games brings its own.
  ...originalIds.map((id) => {
    const [name, line, goal] = originals[id].mark
    return {
      name,
      line,
      now: read("madison-best-out-" + id),
      goal,
      go: "roam:out-" + id,
    }
  }),
]
