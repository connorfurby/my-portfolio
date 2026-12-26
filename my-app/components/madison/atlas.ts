import { keyOf, turfs } from "./turfs"
import { doors } from "./interiors"
import { pastimes } from "./pastimes"
import { regulars } from "./roster"
import { sharks } from "./sharks"
import { errands, people } from "./story"
import { sites } from "./invaders"
import { courses } from "./rides"
import { boards } from "./spots"
import { BOATS, GATE, inPark, PLAY } from "./waterfront"
import { BOX, WALL } from "./yard"
import type { Ground } from "./walk"

// The map in free roam: the painted sheets, everything marked on it, and the way
// from one place to another. scripts/atlas paints the sheets from the city.
export const SHEET = { x0: -3280, z0: -1080, wide: 3840, deep: 1920, px: 3 }
const TILE = 480,
  EACH = TILE / SHEET.px
type P2 = [number, number]
export type Kind =
  | "race"
  | "play"
  | "zap"
  | "water"
  | "do"
  | "inside"
  | "work"
  | "talk"
  | "bike"
  | "shop"
  | "see"
export type Poi = {
  id: string
  name: string
  kind: Kind
  at: P2
  line: string
  // What to open from here, and the button that does it.
  go?: string
  label?: string
  // More about it, for somebody who walks up and asks.
  tell?: string
  // Where to be set down, if that isn't the spot itself.
  stand?: P2
  y?: number
  // A race, drawn on the map from end to end.
  path?: P2[]
}
// Anything with a button that starts something.
export const games: Kind[] = ["race", "play", "zap", "do"]
export const kinds: Record<
  Kind,
  { name: string; one: string; ink: string; dark: string; d: string }
> = {
  race: {
    name: "Races",
    one: "A race starts here",
    ink: "#ffd04a",
    dark: "#4a2c08",
    d: "M2 1h2v14H2zM5 2h3v3H5zM11 2h3v3h-3zM8 5h3v3H8zM5 8h3v2H5zM11 8h3v2h-3z",
  },
  play: {
    name: "Games",
    one: "A game to play",
    ink: "#7ce0a0",
    dark: "#0f4430",
    d: "M3 4h10v1h1v1h1v6h-3v-1h-1v-1H5v1H4v1H1V6h1V5h1zM4 6v1H3v1h1v1h1V8h1V7H5V6zM10 6v1h2V6zM10 8v1h2V8z",
  },
  zap: {
    name: "Blasters",
    one: "Bring a blaster",
    ink: "#ff7a6a",
    dark: "#54101c",
    d: "M1 4h11V2h2v2h1v5h-3v1H9v2H7v3H3v-5H1z",
  },
  inside: {
    name: "Go inside",
    one: "You can go in",
    ink: "#ffcf8a",
    dark: "#5a3010",
    d: "M4 2h8v12H4zM10 8h1v2h-1z",
  },
  work: {
    name: "My work",
    one: "Part of my portfolio",
    ink: "#fb829c",
    dark: "#4a1030",
    d: "M8 1l2 4 5 .5-3.700 3.400 1.100 4.900L8 11.300 3.600 13.800l1.100-4.900L1 5.500 6 5z",
  },
  do: {
    name: "Things to do",
    one: "Something to do",
    ink: "#7addd6",
    dark: "#0c3f44",
    d: "M5 2l9 6-9 6z",
  },
  water: {
    name: "On the water",
    one: "Out on the lake",
    ink: "#8fd0ff",
    dark: "#12356a",
    d: "M1 5h3v2h3V5h3v2h3V5h2v3h-2v2h-3V8H7v2H4V8H1zM1 10h3v2h3v-2h3v2h3v-2h2v2h-2v2h-3v-2H7v2H4v-2H1z",
  },
  talk: {
    name: "People",
    one: "Somebody to talk to",
    ink: "#b8e986",
    dark: "#24480c",
    d: "M2 2h12v9H8l-4 3v-3H2z",
  },
  shop: {
    name: "Shops",
    one: "A shop you can go into",
    ink: "#ffd9b0",
    dark: "#6a3a20",
    d: "M2 3h12l1 4h-1v7H9v-4H7v4H2V7H1z",
  },
  bike: {
    name: "Bikes",
    one: "Take a bike",
    ink: "#ff8a5c",
    dark: "#4a1808",
    d: "M1 8h5v5H1zM10 8h5v5h-5zM5 4h2v2h3V3h3v2h-1v3H9L7 11H6L5 6z",
  },
  see: {
    name: "Sights",
    one: "To look at from outside",
    ink: "#d8d0ec",
    dark: "#2e2650",
    d: "M1 8l3-3h8l3 3-3 3H4zM6 6v4h4V6z",
  },
}
const inWorld: Poi[] = [
  {
    id: "morgridge",
    name: "Morgridge Hall",
    kind: "inside",
    at: [-1812, 187],
    line: "The computer science building. Walk in, take the stairs, go all the way up.",
  },
  {
    id: "swenson",
    name: "Swenson House",
    kind: "inside",
    at: [-2530, -372],
    line: "Last year’s dorm. Second floor, first door on the left.",
  },
  {
    id: "bakke",
    name: "The Bakke",
    kind: "inside",
    at: [-2952, -241],
    line: "Courts, a pool, an ice rink and a climbing wall.",
  },
  {
    id: "randall",
    name: "Camp Randall",
    kind: "inside",
    at: [-2322, 505],
    line: "Stand on the field. Jump around if you like.",
  },
]
const things: Poi[] = [
  {
    id: "fight",
    name: "Snowball fight",
    kind: "zap",
    at: [-1446, -56],
    line: "Five a side on Bascom Hill, first to fifteen.",
    go: "fight",
    label: "Join the snowball fight",
  },
  {
    id: "sail",
    name: "Ice boat",
    kind: "do",
    at: [-1262, -262],
    line: "Fast on the water, and faster once it freezes.",
    go: "roam:ride-boat",
    label: "Take out an ice boat",
  },
  {
    id: "out-geese",
    name: "Goose patrol",
    kind: "play",
    at: [-1470, -52],
    line: "Eight geese, one lawn, and no plan.",
    go: "roam:out-geese",
    label: "Round up the geese",
  },
  {
    id: "out-papers",
    name: "Blown away",
    kind: "play",
    at: [-1204, -84],
    line: "Somebody’s homework is all over the mall. Catch it.",
    go: "roam:out-papers",
    label: "Help with the papers",
  },
  {
    id: "out-lunch",
    name: "Lunch rush",
    kind: "play",
    at: [-1131, -23.6],
    line: "Run lunches out from the food carts while they’re hot.",
    go: "roam:out-lunch",
    label: "Work the lunch rush",
  },
  {
    id: "out-photos",
    name: "Photo walk",
    kind: "play",
    at: [-128, -10],
    line: "Eight famous views, one camera, 24 stars.",
    go: "roam:out-photos",
    label: "Start the photo walk",
  },
  {
    id: "out-sprint",
    name: "Hill sprint",
    kind: "race",
    at: [-1408, -72],
    line: "Seven gates from the bottom of Bascom Hill to Abe.",
    go: "roam:out-sprint",
    label: "Race up the hill",
  },
  {
    id: "out-discs",
    name: "Disc golf",
    kind: "play",
    at: [-1540, -56],
    line: "Three holes down the hill, and back up it.",
    go: "roam:out-discs",
    label: "Play disc golf",
  },
  {
    id: "craft-jetski",
    name: "Jet ski",
    kind: "water",
    at: [-1150, -690],
    stand: [-1216, -240],
    line: "Sixteen gates, four ramps, one very loud engine.",
    go: "craft:jetski",
    label: "Take the jet ski out",
  },
  {
    id: "craft-wake",
    name: "Wakeboard",
    kind: "water",
    at: [-1010, -480],
    stand: [-1188, -238],
    line: "A boat, a rope, and a hundred seconds to show off.",
    go: "craft:wake",
    label: "Get on the board",
  },
  {
    id: "craft-sail",
    name: "Sailing",
    kind: "water",
    at: [-1300, -560],
    stand: [-1284, -238],
    line: "Four boats, one lap, and whatever wind there is.",
    go: "craft:sail",
    label: "Join the race",
  },
  {
    id: "craft-windsurf",
    name: "Windsurf",
    kind: "water",
    at: [-1500, -470],
    stand: [-1300, -240],
    line: "Hold on tight and lean out.",
    go: "craft:windsurf",
    label: "Rig up",
  },
  {
    id: "craft-ski",
    name: "Water ski",
    kind: "water",
    at: [-860, -540],
    stand: [-1172, -236],
    line: "Six buoys, and the boat never slows down.",
    go: "craft:ski",
    label: "Grab the rope",
  },
  {
    id: "ramp-0",
    name: "Boat ramp, the Terrace",
    kind: "water",
    at: [-1323, -300],
    line: "Put anything that floats in here. B changes what it is.",
    go: "roam:ride-jetski",
    label: "Get on the water",
  },
  {
    id: "ramp-1",
    name: "Boat ramp, Porter Boathouse",
    kind: "water",
    at: [-2303, -440],
    line: "Put anything that floats in here. B changes what it is.",
    go: "roam:ride-jetski",
    label: "Get on the water",
  },
  {
    id: "ramp-2",
    name: "Boat ramp, the end of Frances Street",
    kind: "water",
    at: [-960, -279],
    line: "Put anything that floats in here. B changes what it is.",
    go: "roam:ride-jetski",
    label: "Get on the water",
  },
  {
    id: "ramp-3",
    name: "Boat ramp, Willow Drive",
    kind: "water",
    at: [-2700, -463],
    line: "Put anything that floats in here. B changes what it is.",
    go: "roam:ride-jetski",
    label: "Get on the water",
  },
  {
    id: "craft-surf",
    name: "Wakesurf",
    kind: "water",
    at: [-1420, -880],
    stand: [-1240, -262],
    line: "One wave that never breaks, and no rope.",
    go: "craft:surf",
    label: "Get on the wave",
  },
  {
    id: "craft-scuba",
    name: "Scuba diving",
    kind: "water",
    at: [-1704, -390],
    stand: [-1704, -330],
    line: "Ten things on the bottom of the lake. Bring them up.",
    go: "craft:scuba",
    label: "Suit up",
  },
  {
    id: "craft-angle",
    name: "Fishing",
    kind: "water",
    at: [-1560, -372],
    stand: [-1560, -326],
    line: "Eight kinds of fish, and one of them is a muskie.",
    go: "craft:angle",
    label: "Cast a line",
  },
  {
    id: "craft-kayak",
    name: "Kayak",
    kind: "water",
    at: [-2400, -470],
    stand: [-2400, -410],
    line: "Quietly, along the Lakeshore.",
    go: "craft:kayak",
    label: "Push off",
  },
  {
    id: "craft-plane",
    name: "Floatplane",
    kind: "water",
    at: [-1080, -420],
    stand: [-1256, -240],
    line: "Off the lake and over the dome.",
    go: "craft:plane",
    label: "Climb aboard",
  },
  {
    id: "craft-jet",
    name: "Jet pack",
    kind: "play",
    at: [-1186, -100],
    line: "The rooftops, in order.",
    go: "craft:jet",
    label: "Strap it on",
  },
  {
    id: "craft-train",
    name: "The Last Train",
    kind: "play",
    at: [-100, 34],
    line: "Eight stations Madison never got around to building.",
    go: "craft:train",
    label: "All aboard",
  },
  {
    id: "flyers",
    name: "The kiosk",
    kind: "see",
    at: [-1222, -112],
    stand: [-1219.4, -110],
    line: "Twelve flyers on twelve kiosks. Read them all.",
  },
  {
    id: "pier",
    name: "Off the pier",
    kind: "play",
    at: [-1240, -254.5],
    line: "Bluegill, walleye, and one very old muskie.",
    go: "craft:angle",
    label: "Cast a line",
  },
  {
    id: "royale",
    name: "Last one off the 80",
    kind: "zap",
    at: [-1206, -96],
    line: "Fifty people, one flying bus, and nowhere to stand for long.",
    go: "royale",
    label: "Get on the bus",
  },
  {
    id: "tag",
    name: "Laser tag",
    kind: "zap",
    at: [-1190, 70],
    line: "Teams, flags or everybody for themselves, at twelve places in town.",
    go: "tag:teams",
    label: "Suit up for laser tag",
  },
  {
    id: "stunts",
    name: "Trick show",
    kind: "race",
    at: [-1880, 366],
    line: "Ramps, and somebody holding up numbers.",
    go: "drive:stunt",
    label: "Put on a trick show",
  },
  {
    id: "curds",
    name: "Curd run",
    kind: "play",
    at: [-466, -22],
    line: "Fetch hot cheese curds and get them there while they squeak.",
    go: "drive:curds",
    label: "Start a curd run",
  },
  {
    id: "drive",
    name: "Bus depot",
    kind: "do",
    at: [-1757, 161],
    line: "Take out a Metro bus, a moped, an ice boat or a Zamboni.",
    go: "drive:moped",
    label: "Take something out for a drive",
  },
  {
    id: "dive",
    name: "Skydive",
    kind: "play",
    at: [-1186, -30],
    line: "Three thousand feet up, and down through the rings.",
    go: "dive",
    label: "Go up in the plane",
  },
  {
    id: "wall",
    name: "The shared wall",
    kind: "do",
    at: [WALL.x, WALL.z + 4],
    line: "One mural, painted by everybody who visits.",
    go: "mural",
    label: "Paint the wall",
  },
  {
    id: "jukebox",
    name: "The jukebox",
    kind: "do",
    at: [BOX.x + 3.4, BOX.z + 2.8],
    stand: [BOX.x + 1.4, BOX.z + 6.8],
    line: "My real Spotify playlists. Put one on and the whole mall dances.",
    go: "juke",
    label: "Play the jukebox",
  },
  {
    id: "bells",
    name: "The Carillon",
    kind: "do",
    at: [-1663, -106],
    line: "Fifty-six bells. Write a tune and play it from the top.",
    go: "carillon",
    label: "Play the bells",
  },
  {
    id: "birds",
    name: "Flamingo guestbook",
    kind: "do",
    at: [-1420, -84],
    line: "Plant a flamingo on the hill with a note on it.",
    go: "flamingos",
    label: "Plant a flamingo",
  },
  {
    id: "time",
    name: "Historical Society",
    kind: "do",
    at: [-1186, -52],
    line: "Wind the whole city back to 1848.",
    go: "time",
    label: "Open the time machine",
  },
  {
    id: "radio",
    name: "Vilas Hall radio",
    kind: "do",
    at: [-1112, 134],
    line: "Six campus stations, and the static in between.",
    go: "radio",
    label: "Tune in the radio",
  },
  {
    id: "post",
    name: "Terrace mailbox",
    kind: "do",
    at: [-1236, -236],
    line: "Send somebody a postcard of wherever you’re standing.",
    go: "card",
    label: "Send a postcard",
  },
]
export const stations: P2[] = [
  [-172, -22],
  [-480, -14],
  [-756, -10],
  [-1010, -12],
  [-1010, -136],
  [-800, -84],
  [-1192, -224],
  [-1204, 30],
  [-1385, 146],
  [-1640, 146],
  [-1880, 300],
  [-2322, 455],
  [-1620, -52],
  [-1955, -134],
  [-2280, -224],
  [-2520, -384],
  [-2930, -232],
]
const sights: Poi[] = [
  {
    id: "gates",
    name: "Gates of Heaven",
    kind: "see",
    at: GATE,
    stand: inPark(29.3, -8),
    line: "A synagogue from 1863 that took a ride across town.",
    tell: "Built on West Washington Avenue in 1863, and one of the oldest synagogue buildings left in the country. In 1971 it was jacked up on 96 aircraft wheels and rolled here to save it. People get married in it now.",
  },
  {
    id: "boathouse",
    name: "Bernard-Hoover boathouse",
    kind: "see",
    at: BOATS,
    stand: inPark(370, -62),
    line: "The oldest boathouse on Lake Mendota.",
    tell: "The Bernards were building and renting boats on this spot from 1855. This one went up in 1915 after the last one burned, and the Mendota Rowing Club has kept its shells in it since 1975.",
  },
  {
    id: "swings",
    name: "James Madison Park",
    kind: "see",
    at: PLAY,
    stand: inPark(238, -28),
    line: "Twelve acres of lawn, a beach, two courts and a playground.",
  },
  {
    id: "abe",
    name: "Abe Lincoln",
    kind: "see",
    at: [-1586, -70],
    line: "Rub his left foot before an exam.",
    tell: "Adolph Weinman’s bronze, unveiled in 1909. The other casting is in Hodgenville, Kentucky, where Lincoln was born.",
  },
  {
    id: "sciencehall",
    name: "Science Hall",
    kind: "see",
    at: [-1372, -118],
    line: "Red brick, turrets, and at least one ghost story.",
    tell: "The first one burned in 1884. This one went up in brick, stone and steel, so it wouldn’t.",
  },
  {
    id: "redgym",
    name: "The Red Gym",
    kind: "see",
    at: [-1144, -196],
    line: "A castle, built in 1894 as an armory.",
    tell: "The basketball team played upstairs until the Field House opened in 1930. It held about 2,200.",
  },
  {
    id: "fountain",
    name: "Hagenah Fountain",
    kind: "see",
    at: [-1212, -62],
    line: "The middle of Library Mall. Everybody meets here.",
  },
  {
    id: "liberty",
    name: "End of the pier",
    kind: "see",
    at: [-1246, -262],
    line: "The best sunset in the state, most nights.",
    tell: "In February 1979 students stood the Statue of Liberty’s head and torch on the ice out there. It still comes back some winters.",
  },
  {
    id: "garden",
    name: "Allen Centennial Garden",
    kind: "see",
    at: [-2310, -236],
    line: "Two and a half acres, and a Victorian house in the middle.",
    tell: "The house went up in 1896 for the dean of agriculture. Four deans lived in it.",
  },
  {
    id: "labahn",
    name: "LaBahn Arena",
    kind: "see",
    at: [-1090, 560],
    line: "Where women’s hockey plays, right next door to the big one.",
  },
  {
    id: "capitol",
    name: "The Capitol lawn",
    kind: "see",
    at: [-120, 30],
    line: "The only granite dome in the country, and a farmers’ market around it.",
    tell: "284 feet to the top of the statue. The one in Washington is about three feet taller.",
  },
  {
    id: "rooftop",
    name: "Monona Terrace rooftop",
    kind: "see",
    at: [326, 324],
    y: 20.9,
    line: "A garden on a roof, with the Capitol on one side and the lake on the other.",
    tell: "Frank Lloyd Wright drew this in 1938. It opened in 1997, thirty-eight years after he died.",
  },
  {
    id: "picnic",
    name: "Lakeshore Path",
    kind: "see",
    at: [-2660, -430],
    line: "Trees on one side, the lake on the other.",
  },
  {
    id: "chem",
    name: "Chemistry",
    kind: "see",
    at: [-1425, 150],
    line: "The new tower. Smells fine, usually.",
  },
]
const titles: Record<string, [string, string]> = {
  internships: ["Internships", "On the Orpheum’s marquee."],
  jobs: ["Jobs", "On a billboard by the Capitol end of State."],
  projects: ["Projects", "On the wall inside Morgridge Hall."],
  leadership: ["Leadership", "On the lawn at 237 Langdon."],
  education: ["Education", "At the top of Bascom Hill."],
  about: ["About me", "On the television in room 201."],
  tools: ["Live tools", "On the monitor in room 201."],
  skills: ["Skills", "On the climbing wall."],
}
// Anywhere at all, for a finger on an empty part of the map.
export const here = (x: number, z: number): Poi => ({
  id: `xy_${Math.round(x)}_${Math.round(z)}`,
  name: "Right here",
  kind: "see",
  at: [Math.round(x), Math.round(z)],
  line: "Set yourself down on this spot, on land or in the lake.",
})
export const poiOf = (id: string): Poi | undefined => {
  const m = /^xy_(-?\d+)_(-?\d+)$/.exec(id)
  return m ? here(Number(m[1]), Number(m[2])) : pois().find((p) => p.id === id)
}
let made: Poi[] | null = null
export const pois = (): Poi[] =>
  (made ??= [
    ...sights,
    ...stations.map((at, i): Poi => ({
      id: "bike-" + i,
      name: "Bike station",
      kind: "bike",
      at,
      line: "Twice as fast as running. Leave it wherever you like.",
    })),
    ...doors()
      .filter((d) => d.shop)
      .map((d): Poi => ({
        id: d.id,
        name: d.name,
        kind: "shop",
        at: d.door,
        line: d.line,
      })),
    ...things,
    // Every sport out in the city.
    ...Object.values(pastimes)
      .filter((p) => !p.tucked)
      .map((p): Poi => ({
        id: "out-" + p.id,
        name: p.name,
        kind: "play",
        at: p.start,
        line: p.line,
        go: "roam:out-" + p.id,
        label: p.label,
      })),
    // And the same ones again, somewhere else.
    ...turfs.map((t): Poi => ({
      id: "out-" + keyOf(t),
      name: t.name,
      kind: "play",
      at: t.start,
      line: t.line,
      go: "roam:out-" + keyOf(t),
      label: t.label,
    })),
    // Every race, from its first gate.
    ...courses.map((c): Poi => {
      const afloat = c.ride === "boat"
      return {
        id: "race-" + c.id,
        name: c.name,
        kind: "race",
        at: c.gates[0],
        ...(afloat ? { stand: [-1284, -238] as P2 } : {}),
        line: c.line + ".",
        go: "drive:" + c.id,
        label: "Race: " + c.name,
        path: c.path ?? c.road ?? c.gates,
      }
    }),
    // And everywhere there's something to hold on to.
    ...sites.map((v): Poi => ({
      id: "siege-" + v.id,
      name: v.name + ", under attack",
      kind: "zap",
      at: v.at,
      line: v.line,
      go: "defend:" + v.id,
      label: "Hold the line",
    })),
    ...people
      .filter((p) => !p.room)
      .map((p): Poi => ({
        id: "who-" + p.id,
        name: p.name,
        kind: "talk",
        at: p.at,
        line:
          "Has an errand: " +
          (errands.find((e) => e.id === p.errand)?.name ?? "something small") +
          ".",
      })),
    ...sharks.map((s): Poi => ({
      id: "cards-" + s.id,
      name: "Cards with " + s.name.replace("The ", "the "),
      kind: "play",
      at: s.at,
      line: s.hi,
      go: "cards:" + s.id,
      label: "Play cards",
    })),
    ...regulars.map((r): Poi => ({
      id: "who-" + r.id,
      name: r.name,
      kind: "talk",
      at: r.post,
      line: r.line,
    })),
    ...boards
      .filter((b) => titles[b.id])
      .map((b): Poi => ({
        id: "work-" + b.id,
        name: titles[b.id][0],
        kind: "work",
        at: [b.at[0], b.at[2]],
        stand: b.stand,
        // The climbing wall's board is high up; people stand at the foot of it.
        y:
          b.id === "skills"
            ? 9.5
            : /about|tools|projects/.test(b.id)
              ? b.at[1] - 1
              : undefined,
        line: titles[b.id][1],
        go: "panel:" + b.id,
      })),
    ...inWorld,
    ...doors()
      .filter((d) => !d.shop)
      .map((d): Poi => ({
        id: d.id,
        name: d.name,
        kind: "inside",
        at: d.door,
        line: d.line,
      })),
  ])
// --------------------------------------------------------------- the sheets
const cols = (SHEET.wide * SHEET.px) / TILE,
  rows = (SHEET.deep * SHEET.px) / TILE
// Unpacked away from the page, so dragging the map never waits for a picture.
type Sheet = {
  pic: ImageBitmap | HTMLImageElement | null
  waiting: (() => void)[]
}
const got = new Map<string, Sheet>(),
  // Each is close to a megabyte unpacked, and a phone has less room for them.
  MOST = typeof innerWidth !== "undefined" && innerWidth < 700 ? 40 : 80
let whole: Sheet | null = null
function fetchSheet(name: string): Sheet {
  const s: Sheet = { pic: null, waiting: [] },
    src = "/map/atlas/" + name + ".webp",
    done = (pic: Sheet["pic"]) => {
      s.pic = pic
      s.waiting.splice(0).forEach((f) => f())
    },
    // One that fails is asked for again, a little later each time. Without that
    // its square of the map would stay a blur for good.
    again = (tries: number) => {
      if (tries < 6) setTimeout(() => plain(tries + 1), 400 * 2 ** tries)
    },
    plain = (tries = 0) => {
      const i = new Image()
      i.src = src + (tries ? "?" + tries : "")
      i.decode().then(
        () => done(i),
        () => again(tries),
      )
    }
  if (typeof createImageBitmap === "undefined") plain()
  else
    fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => createImageBitmap(b))
      .then(done, () => plain())
  return s
}
const ask = (s: Sheet, then: () => void) => {
  if (!s.pic && !s.waiting.includes(then)) s.waiting.push(then)
  return s.pic
}
// Paints whatever part of the map falls in a box of metres. The context should
// already be set up so that one unit is one metre.
export function paint(
  c: CanvasRenderingContext2D,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  // Screen pixels to the metre, to know which sheets are worth having.
  zoom: number,
  fresh: () => void,
) {
  const { x0: X, z0: Z, wide, deep } = SHEET,
    close = zoom >= 0.8,
    i0 = Math.max(0, Math.floor((x0 - X) / EACH)),
    i1 = Math.min(cols - 1, Math.floor((x1 - X) / EACH)),
    j0 = Math.max(0, Math.floor((z0 - Z) / EACH)),
    j1 = Math.min(rows - 1, Math.floor((z1 - Z) / EACH)),
    tiles: [NonNullable<Sheet["pic"]>, number, number][] = []
  let gaps = !close
  if (close)
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = i + "_" + j,
          t = got.get(k) ?? fetchSheet(k),
          pic = ask(t, fresh)
        // Back to the end of the line, so the longest unseen goes first.
        got.delete(k)
        got.set(k, t)
        if (pic) tiles.push([pic, i, j])
        else gaps = true
      }
  // The coarse one only shows where a sharp one hasn't come yet.
  const base = ask((whole ??= fetchSheet("all")), fresh)
  if (base && gaps) {
    const sx = base.width / wide,
      sy = base.height / deep,
      a = Math.max(X, x0 - 4),
      b = Math.max(Z, z0 - 4),
      w = Math.min(X + wide, x1 + 4) - a,
      h = Math.min(Z + deep, z1 + 4) - b
    if (w > 0 && h > 0)
      c.drawImage(base, (a - X) * sx, (b - Z) * sy, w * sx, h * sy, a, b, w, h)
  }
  // A hair over, so no seams show between them.
  for (const [pic, i, j] of tiles)
    c.drawImage(pic, X + i * EACH, Z + j * EACH, EACH + 0.12, EACH + 0.12)
  // Never fewer than are on the screen, or they would push each other out.
  const keep = Math.max(MOST, (i1 - i0 + 1) * (j1 - j0 + 1) + 12)
  if (got.size > keep)
    for (const k of Array.from(got.keys()).slice(0, got.size - keep)) {
      const old = got.get(k)!
      if (!old.pic) continue
      if ("close" in old.pic) old.pic.close()
      got.delete(k)
    }
}
const shapes = new Map<string, Path2D>()
// A mark, centred on a point, in screen pixels.
export function stampMark(
  c: CanvasRenderingContext2D,
  kind: Kind,
  x: number,
  y: number,
  size: number,
  on = false,
  dull = false,
) {
  const k = kinds[kind]
  let p = shapes.get(kind)
  if (!p) shapes.set(kind, (p = new Path2D(k.d)))
  const s = Math.round(size)
  x = Math.round(x - s / 2)
  y = Math.round(y - s / 2)
  c.fillStyle = on ? "#ffffff" : "#17102d"
  c.fillRect(x - 3, y - 1, s + 6, s + 2)
  c.fillRect(x - 1, y - 3, s + 2, s + 6)
  c.fillStyle = dull ? "#a79fc0" : k.ink
  c.fillRect(x - 1, y - 1, s + 2, s + 2)
  c.save()
  c.translate(x, y)
  c.scale(s / 16, s / 16)
  c.fillStyle = k.dark
  c.fill(p)
  c.restore()
}
// ------------------------------------------------------------------ the way
// Four-metre squares, looked up as the search gets to them.
const CELL = 4,
  GW = SHEET.wide / CELL,
  GH = SHEET.deep / CELL
let lie: Float32Array | null = null
const SHUT = -999
function open(g: Ground, i: number) {
  lie ??= new Float32Array(GW * GH).fill(NaN)
  const was = lie[i]
  if (was === was) return was
  const x = SHEET.x0 + ((i % GW) + 0.5) * CELL,
    z = SHEET.z0 + (Math.floor(i / GW) + 0.5) * CELL
  let h = g.low(x, z) ?? SHUT
  // Room to get through, not only to stand.
  if (h !== SHUT)
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const o = g.low(x + u, z + v)
      if (o === null || Math.abs(o - h) > 1.4) h = SHUT
      if (h === SHUT) break
    }
  return (lie[i] = h)
}
export function way(g: Ground, from: P2, to: P2): P2[] | null {
  const cell = ([x, z]: P2) => {
    const a = Math.floor((x - SHEET.x0) / CELL),
      b = Math.floor((z - SHEET.z0) / CELL)
    for (let r = 0; r < 7; r++)
      for (let v = -r; v <= r; v++)
        for (let u = -r; u <= r; u++) {
          if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue
          const i = a + u,
            j = b + v
          if (i < 1 || j < 1 || i >= GW - 1 || j >= GH - 1) continue
          if (open(g, j * GW + i) !== SHUT) return j * GW + i
        }
    return -1
  }
  const start = cell(from),
    end = cell(to)
  if (start < 0 || end < 0) return null
  const cost = new Float32Array(GW * GH).fill(1e9),
    came = new Int32Array(GW * GH).fill(-1),
    heap: number[] = [],
    rank: number[] = [],
    ex = end % GW,
    ey = Math.floor(end / GW),
    push = (i: number, f: number) => {
      let k = heap.length
      while (k) {
        const p = (k - 1) >> 1
        if (rank[p] <= f) break
        heap[k] = heap[p]
        rank[k] = rank[p]
        k = p
      }
      heap[k] = i
      rank[k] = f
    },
    pop = () => {
      const top = heap[0],
        i = heap.pop()!,
        f = rank.pop()!,
        n = heap.length
      if (n) {
        let k = 0
        for (;;) {
          let c = k * 2 + 1
          if (c >= n) break
          if (c + 1 < n && rank[c + 1] < rank[c]) c++
          if (rank[c] >= f) break
          heap[k] = heap[c]
          rank[k] = rank[c]
          k = c
        }
        heap[k] = i
        rank[k] = f
      }
      return top
    }
  cost[start] = 0
  push(start, 0)
  const steps = [1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1]
  while (heap.length) {
    const i = pop()
    if (i === end) break
    const h = open(g, i),
      c = cost[i]
    for (let k = 0; k < 8; k++) {
      const n = i + steps[k]
      if (n < 0 || n >= GW * GH) continue
      const o = open(g, n)
      if (o === SHUT || Math.abs(o - h) > 2.4) continue
      if (
        k > 3 &&
        (open(g, i + (steps[k] > 0 ? GW : -GW)) === SHUT ||
          open(g, i + (k % 2 ? -1 : 1)) === SHUT)
      )
        continue
      const d = c + (k > 3 ? 1.414 : 1)
      if (d >= cost[n] - 0.001) continue
      cost[n] = d
      came[n] = i
      const u = Math.abs((n % GW) - ex),
        v = Math.abs(Math.floor(n / GW) - ey)
      push(n, d + (Math.max(u, v) + 0.414 * Math.min(u, v)) * 1.08)
    }
  }
  if (came[end] < 0 && end !== start) return null
  const line: P2[] = []
  for (let i = end; i >= 0; i = came[i])
    line.push([
      SHEET.x0 + ((i % GW) + 0.5) * CELL,
      SHEET.z0 + (Math.floor(i / GW) + 0.5) * CELL,
    ])
  line.reverse()
  line.push(to)
  // Straighter, by leaving out every step that isn't a turn.
  return line.filter((p, i) => {
    if (!i || i === line.length - 1) return true
    const [a, b] = line[i - 1],
      [c, d] = line[i + 1]
    return Math.abs((p[0] - a) * (d - p[1]) - (p[1] - b) * (c - p[0])) > 0.01
  })
}
