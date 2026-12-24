import type { Bit } from "./engine"
import { gift, owns } from "./purse"
import { relics } from "./relics"

// The collection: forty-eight small things left all over the map, in six sets.
// Every fact here was looked up. Where a line is only a joke, it reads like one.
type P2 = [number, number]
export type Rare = 0 | 1 | 2 | 3
export type Treasure = {
  id: string
  set: SetId
  name: string
  rare: Rare
  // Said when it is picked up, and by the guide in the museum.
  fact: string
  // What the case says while it is still out there.
  hint: string
  // Shown on the map card once it has been found.
  near: string
  at: P2
}
export type SetId = "lake" | "game" | "lore" | "state" | "wild" | "rocks"
export type Prize = { id: string; name: string; what: string }
export type Shelf = {
  id: SetId
  name: string
  line: string
  // Colors for the case and the card.
  ink: string
  deep: string
  prizes: Prize[]
}
export const rares: { name: string; ink: string; pay: number }[] = [
  { name: "Common", ink: "#cbbfe4", pay: 15 },
  { name: "Uncommon", ink: "#7addd6", pay: 25 },
  { name: "Rare", ink: "#f58cb0", pay: 45 },
  { name: "One of a kind", ink: "#ffd04a", pay: 90 },
]
export const SET_PAY = 200
export const shelves: Shelf[] = [
  {
    id: "lake",
    name: "Lake finds",
    line: "Whatever Mendota gives back.",
    ink: "#7addd6",
    deep: "#17464f",
    prizes: [{ id: "hat:captain", name: "Captain’s cap", what: "Hat" }],
  },
  {
    id: "game",
    name: "Game day",
    line: "Saturdays, mostly.",
    ink: "#ff8a9a",
    deep: "#5a1626",
    prizes: [{ id: "hat:shako", name: "Drum major’s hat", what: "Hat" }],
  },
  {
    id: "lore",
    name: "Campus lore",
    line: "Things every tour guide knows.",
    ink: "#ffcf8a",
    deep: "#553116",
    prizes: [{ id: "hat:stovepipe", name: "Abe’s hat", what: "Hat" }],
  },
  {
    id: "state",
    name: "State Street",
    line: "From the campus to the Capitol.",
    ink: "#c8b3ff",
    deep: "#37245f",
    prizes: [{ id: "back:boombox", name: "Boombox", what: "Back" }],
  },
  {
    id: "wild",
    name: "Wildlife",
    line: "Carved by somebody patient.",
    ink: "#b8e986",
    deep: "#234a20",
    prizes: [
      { id: "pet:fox", name: "A fox who follows you", what: "Pet" },
      { id: "hat:fox", name: "a fox hat", what: "Hat" },
    ],
  },
  {
    id: "rocks",
    name: "Fossils and rocks",
    line: "Older than anything else here.",
    ink: "#f0c8a0",
    deep: "#4a2f2a",
    prizes: [
      { id: "top:mastodon", name: "Mastodon skull", what: "Vehicle topper" },
    ],
  },
]
export const treasures: Treasure[] = [
  // ------------------------------------------------------------- lake finds
  {
    id: "bobber",
    set: "lake",
    name: "Lost bobber",
    rare: 0,
    fact: "Lost on a perfect cast. The bluegill still talk about it.",
    hint: "By the water, a little east of the Terrace chairs",
    near: "East end of the Terrace",
    at: [-1204, -238],
  },
  {
    id: "mussels",
    set: "lake",
    name: "Zebra mussels",
    rare: 0,
    fact: "Students in a lake science class were the first to find these in Mendota, in October 2015.",
    hint: "Lakeshore Path, below the observatory",
    near: "Lakeshore Path, below the observatory",
    at: [-2006, -343],
  },
  {
    id: "dugout",
    set: "lake",
    name: "Tiny dugout canoe",
    rare: 2,
    fact: "A model. The real ones came up out of this lake: one raised in 2021 was about 1,200 years old, and the oldest found since is around 5,200.",
    hint: "The shore below Muir Knoll",
    near: "Shore below Muir Knoll",
    at: [-1716, -308],
  },
  {
    id: "bottle",
    set: "lake",
    name: "Message in a bottle",
    rare: 1,
    fact: "It says “send curds.” There’s no return address.",
    hint: "Far out on the way to Picnic Point",
    near: "The way out to Picnic Point",
    at: [-2872, -484],
  },
  {
    id: "paddle",
    set: "lake",
    name: "Half-size paddle",
    rare: 0,
    fact: "The Hoofers have been getting students outdoors since 1931. They started with skis.",
    hint: "On the lake side of the Red Gym",
    near: "Behind the Red Gym",
    at: [-1130.7, -210.6],
  },
  {
    id: "ice",
    set: "lake",
    name: "Ice that won’t melt",
    rare: 1,
    fact: "Somebody has written down when Lake Mendota freezes for about 170 years running. For the 2025 winter it was January 1.",
    hint: "The lake end of Langdon, toward the Capitol",
    near: "East end of Langdon",
    at: [-470, -420],
  },
  {
    id: "secchi",
    set: "lake",
    name: "Secchi disk",
    rare: 0,
    fact: "Lower it until you can’t see it, and that’s how clear the water is. Mendota has been called the most studied lake in the world.",
    hint: "Below Science Hall, where the lake scientists work",
    near: "The shore below Science Hall",
    at: [-1452, -272],
  },
  {
    id: "scale",
    set: "lake",
    name: "One of Bozho’s scales",
    rare: 3,
    fact: "In 1917 a fisherman reported a big snaky head off Picnic Point. This proves nothing. It’s also still warm.",
    hint: "The farthest you can walk along the lake to the west",
    near: "The far west shore",
    at: [-2826, -522],
  },
  // --------------------------------------------------------------- game day
  {
    id: "ticket",
    set: "game",
    name: "Ticket stub",
    rare: 0,
    fact: "Camp Randall opened in 1917. No stadium in the Big Ten is older.",
    hint: "Outside the west side of Camp Randall",
    near: "West side of Camp Randall",
    at: [-2420, 540],
  },
  {
    id: "sticks",
    set: "game",
    name: "Drumsticks",
    rare: 0,
    fact: "After the game the band stays and plays another one. It’s been called the Fifth Quarter since 1978.",
    hint: "South of the stadium, where the band lines up",
    near: "South of Camp Randall",
    at: [-2210.2, 670.5],
  },
  {
    id: "cane",
    set: "game",
    name: "Cane from the cane toss",
    rare: 1,
    fact: "At Homecoming, graduating law students throw canes over the goalpost. Catch yours, the story goes, and you win your first case.",
    hint: "In an end zone",
    near: "The north end zone",
    at: [-2336, 470],
  },
  {
    id: "record",
    set: "game",
    name: "That one record",
    rare: 2,
    fact: "“Jump Around” first shook the whole stadium at Homecoming, October 10, 1998, against Purdue.",
    hint: "Across Breese Terrace from the stadium",
    near: "Breese Terrace side",
    at: [-2418, 625],
  },
  {
    id: "puck",
    set: "game",
    name: "Hockey puck",
    rare: 0,
    fact: "Women’s hockey plays in LaBahn Arena, next door to the Kohl Center. The banners are not a decoration. All right, they are.",
    hint: "Behind LaBahn Arena",
    near: "Behind LaBahn Arena",
    at: [-1130, 600],
  },
  {
    id: "volleyball",
    set: "game",
    name: "Volleyball",
    rare: 0,
    fact: "The Field House went up in 1930. Volleyball first sold the place out in October 2007, against Penn State.",
    hint: "Around the back of the Field House",
    near: "Behind the Field House",
    at: [-2292, 700],
  },
  {
    id: "button",
    set: "game",
    name: "Union coat button",
    rare: 1,
    fact: "Before there was football here there were soldiers. It was a Civil War training camp, named for Governor Alexander Randall.",
    hint: "In the park by Memorial Arch",
    near: "Camp Randall Memorial Park",
    at: [-2096, 440],
  },
  {
    id: "head",
    set: "game",
    name: "A papier-mâché head",
    rare: 3,
    fact: "A copy, for sentimental reasons. Bucky was only a drawing until 1949, when cheerleader Bill Sagal put on a papier-mâché head for Homecoming.",
    hint: "Among the houses south of the Kohl Center",
    near: "South of the Kohl Center",
    at: [-1010, 668],
  },
  // ------------------------------------------------------------ campus lore
  {
    id: "penny",
    set: "lore",
    name: "Somebody’s lucky penny",
    rare: 0,
    fact: "Abe has sat up there since 1909. The original he was copied from is in Hodgenville, Kentucky.",
    hint: "Behind Bascom Hall, where Abe can’t see it",
    near: "Behind Bascom Hall",
    at: [-1682, -44],
  },
  {
    id: "flamingo",
    set: "lore",
    name: "Flamingo number 1,009",
    rare: 1,
    fact: "On September 4, 1979, students woke up to 1,008 of these on Bascom Hill. In 2009 the city made the plastic flamingo its official bird.",
    hint: "The south side of Bascom Hill, by the law school",
    near: "South side of Bascom Hill",
    at: [-1476, -10],
  },
  {
    id: "shingle",
    set: "lore",
    name: "Charred dome shingle",
    rare: 1,
    fact: "Bascom Hall had a dome until it burned on October 10, 1916. It was never put back, and the scorched beams are still in the attic.",
    hint: "Just past the top of the hill, toward the bells",
    near: "West of Bascom Hall",
    at: [-1693, -92],
  },
  {
    id: "sieve",
    set: "lore",
    name: "Sieve, slightly used",
    rare: 0,
    fact: "The class of 1910 made a plaque about sifting and winnowing for the truth. The regents said no, so it sat in a basement until 1915.",
    hint: "The north side of Bascom Hill",
    near: "North side of Bascom Hill",
    at: [-1560, -124],
  },
  {
    id: "tube",
    set: "lore",
    name: "Radio tube",
    rare: 0,
    fact: "The university’s station, 9XM, was sending regular broadcasts by 1919. It’s WHA now, and its marker calls it the oldest station in the nation.",
    hint: "Near the corner of Park and University",
    near: "Park and University",
    at: [-1322, 128],
  },
  {
    id: "locust",
    set: "lore",
    name: "Black locust sprig",
    rare: 0,
    fact: "In June 1863 a classmate gave John Muir his first botany lesson under a black locust near North Hall. It stood until 1953.",
    hint: "By North Hall, where Muir lived",
    near: "By North Hall",
    at: [-1524, -140],
  },
  {
    id: "valve",
    set: "lore",
    name: "Steam tunnel valve",
    rare: 2,
    fact: "About three and a half miles of steam tunnels run under campus. They’re locked, and it can be 130 degrees down there. Up here is nicer.",
    hint: "Somewhere among the engineers",
    near: "The engineering campus",
    at: [-2130, 236],
  },
  {
    id: "lens",
    set: "lore",
    name: "A jar of night sky",
    rare: 3,
    fact: "Washburn Observatory was finished in 1881 with a 15.6-inch telescope. The public still gets to look through it.",
    hint: "Behind the observatory, where it’s darkest",
    near: "Behind the observatory",
    at: [-2036, -186],
  },
  // ----------------------------------------------------------- State Street
  {
    id: "curd",
    set: "state",
    name: "Plush cheese curd",
    rare: 0,
    fact: "Cheese became the official state dairy product in 2017. Everybody assumed it already was.",
    hint: "The Capitol end of State Street",
    near: "The Capitol end of State",
    at: [-212, -44],
  },
  {
    id: "token",
    set: "state",
    name: "Bus token",
    rare: 0,
    fact: "State Street had four lanes of cars until work on the mall began in 1974. Buses and bikes got to stay.",
    hint: "Around the corner from the bus stops on Johnson",
    near: "West Johnson Street",
    at: [-742, 122],
  },
  {
    id: "pick",
    set: "state",
    name: "Busker’s guitar pick",
    rare: 0,
    fact: "Dropped between the second verse and the chorus. Nobody noticed but the drummer.",
    hint: "A pocket park with a good guitar player",
    near: "Behind Peace Park",
    at: [-688, -52],
  },
  {
    id: "letter",
    set: "state",
    name: "The other O",
    rare: 1,
    fact: "The Orpheum opened in 1927 as a movie palace. The sign has all its letters. We checked, twice.",
    hint: "Behind the big sign on State",
    near: "Behind the Orpheum",
    at: [-372, -96],
  },
  {
    id: "tomato",
    set: "state",
    name: "A perfect tomato",
    rare: 0,
    fact: "The farmers’ market has ringed the Capitol since 1972. On a summer Saturday that’s about 150 stands, and everybody walks the same way round.",
    hint: "South corner of Capitol Square",
    near: "South side of the Square",
    at: [10, 104],
  },
  {
    id: "kringle",
    set: "state",
    name: "Kringle",
    rare: 1,
    fact: "The official state pastry since 2013. Yes, there’s an official state pastry.",
    hint: "South of downtown, on a street with porches",
    near: "Down in Bassett",
    at: [-478, 470],
  },
  {
    id: "leafgold",
    set: "state",
    name: "Flakes of gold leaf",
    rare: 2,
    fact: "The statue on the dome is bronze under gold leaf, three tons of it, and she has a badger on her helmet.",
    hint: "The far side of the Capitol from State Street",
    near: "East side of the Capitol",
    at: [106, 6],
  },
  {
    id: "feather",
    set: "state",
    name: "A feather from Old Abe",
    rare: 3,
    fact: "Old Abe was a bald eagle who went to war with the Eighth Wisconsin, then lived in the Capitol basement. In two rooms, if you’re comparing apartments.",
    hint: "North of the Capitol, downhill toward the lake",
    near: "Downhill toward the lake",
    at: [-93, -266.5],
  },
  // --------------------------------------------------------------- wildlife
  {
    id: "turtle",
    set: "wild",
    name: "Painted turtle",
    rare: 0,
    fact: "The real ones line up on fallen logs in Willow Creek and pretend not to see you.",
    hint: "Along Willow Creek",
    near: "Willow Creek",
    at: [-2652, -318],
  },
  {
    id: "owl",
    set: "wild",
    name: "Great horned owl",
    rare: 1,
    fact: "Great horned owls have raised owlets right along the Lakeshore Path. Look up in April.",
    hint: "Under the trees by the west end dorms",
    near: "By the west end dorms",
    at: [-2596, -420],
  },
  {
    id: "muskrat",
    set: "wild",
    name: "Muskrat",
    rare: 0,
    fact: "They swim off Picnic Point. Everybody says beaver. The muskrat is used to it.",
    hint: "The edge of the recreation fields",
    near: "By the recreation fields",
    at: [-2776, -300],
  },
  {
    id: "crane",
    set: "wild",
    name: "Sandhill crane",
    rare: 0,
    fact: "About four feet tall and loud enough to hear from the far side of a marsh. This one is quieter.",
    hint: "Out on the open fields to the west",
    near: "The west fields",
    at: [-2690, -206],
  },
  {
    id: "fox",
    set: "wild",
    name: "Red fox",
    rare: 1,
    fact: "Foxes have raised kits on campus, near Observatory Hill. They keep better hours than the students.",
    hint: "South of Observatory Hill, by the soils people",
    near: "By the Soils Building",
    at: [-2090, -84],
  },
  {
    id: "musky",
    set: "wild",
    name: "Muskellunge",
    rare: 0,
    fact: "State fish since 1955. Anglers say it takes ten thousand casts to catch one. This one took none.",
    hint: "Along the water, a little west of the boathouse",
    near: "West of Porter Boathouse",
    at: [-2440, -414],
  },
  {
    id: "turkey",
    set: "wild",
    name: "Wild turkey",
    rare: 2,
    fact: "They walk down the middle of the street like they pay rent. Nobody has asked to see the lease.",
    hint: "Behind the Kronshage dorms",
    near: "Behind Kronshage",
    at: [-2484, -330],
  },
  {
    id: "badger",
    set: "wild",
    name: "The golden badger",
    rare: 3,
    fact: "State animal since 1957, but the nickname is older. Lead miners dug in for the winter and people said they lived like badgers.",
    hint: "The far west, past the last building",
    near: "Past the Bakke",
    at: [-3108, -330],
  },
  // ------------------------------------------------------- fossils and rocks
  {
    id: "trilobite",
    set: "rocks",
    name: "Trilobite",
    rare: 0,
    fact: "The state fossil since 1985. It had an ocean here to itself long before anybody had a lake.",
    hint: "Around the back of Weeks Hall",
    near: "Behind Weeks Hall",
    at: [-1822, 498],
  },
  {
    id: "galena",
    set: "rocks",
    name: "Galena",
    rare: 0,
    fact: "Lead ore, and the state mineral since 1971. Ho-Chunk, Meskwaki and Sauk people gathered it for about a thousand years before the rush of the 1820s.",
    hint: "The neighborhood below Union South",
    near: "South of Union South",
    at: [-1902, 560],
  },
  {
    id: "granite",
    set: "rocks",
    name: "Red granite",
    rare: 0,
    fact: "The state rock. Walking clubs being what they are, there’s a whole boulder of it on Muir Knoll, put there in 1918.",
    hint: "On top of Muir Knoll",
    near: "Muir Knoll",
    at: [-1612, -190],
  },
  {
    id: "stromatolite",
    set: "rocks",
    name: "Stromatolite",
    rare: 1,
    fact: "Mud, glued down in layers by microbes. The oldest are about 3.4 billion years old, and Wisconsin has some of its own.",
    hint: "In the vegetable rows on the ag campus",
    near: "The ag campus",
    at: [-2238.8, 22.1],
  },
  {
    id: "copper",
    set: "rocks",
    name: "Lake Superior copper",
    rare: 1,
    fact: "People were hammering tools out of copper like this as long as 8,500 years ago.",
    hint: "A few blocks south of the business school",
    near: "South of Grainger Hall",
    at: [-1372, 330],
  },
  {
    id: "tooth",
    set: "rocks",
    name: "Mastodon tooth",
    rare: 0,
    fact: "The bumps are for crushing twigs. A mammoth’s tooth is flat, for grass. Now you can tell them apart at parties.",
    hint: "East of Union South, a block off Dayton",
    near: "A block off Dayton",
    at: [-1566, 440],
  },
  {
    id: "meteorite",
    set: "rocks",
    name: "Meteorite",
    rare: 2,
    fact: "The Geology Museum has most of the meteorites ever picked up in Wisconsin. This one missed.",
    hint: "Way out on Campus Drive",
    near: "Out by Campus Drive",
    at: [-2560, 130],
  },
  {
    id: "star",
    set: "rocks",
    name: "The Capitol’s starfish",
    rare: 3,
    fact: "A copy. The Capitol is built from 43 kinds of stone, and there are fossil starfish and snails in its floors and walls. Next time, look down.",
    hint: "On the Capitol grounds, on the shady side",
    near: "The Capitol grounds",
    at: [-22, -84],
  },
]
// ---------------------------------------------------------------- the models
export const bitsOf = (id: string): Bit[] => relics[id] ?? []
const SHADE = 0x2f2652
export const silhouette = (bits: Bit[], ink = SHADE): Bit[] =>
  bits.map((b) => {
    const c = [...b] as unknown as Bit
    c[6] = ink
    c[7] = 0
    return c
  })
// ------------------------------------------------------- what has been found
const KEY = "madison-treasures"
export const COLLECTED = "madison-collected"
type Kept = { got: Record<string, number>; sets: SetId[] }
export function kept(): Kept {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (v && typeof v === "object" && v.got && typeof v.got === "object")
      return { got: v.got, sets: Array.isArray(v.sets) ? v.sets : [] }
  } catch {}
  return { got: {}, sets: [] }
}
const keep = (k: Kept) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(k))
  } catch {}
}
export const inSet = (id: SetId) => treasures.filter((t) => t.set === id)
export const treasureOf = (id: string) => treasures.find((t) => t.id === id)
export const countOf = (got: Record<string, number>, set?: SetId) =>
  treasures.filter((t) => got[t.id] && (!set || t.set === set)).length
export type News = { id: string; all: number; done: Shelf | null }
// Picks one up. Says which set that finished, if it did.
export function collect(id: string): News | null {
  const k = kept(),
    t = treasureOf(id)
  if (!t || k.got[id]) return null
  k.got = { ...k.got, [id]: Date.now() }
  const full = inSet(t.set).every((v) => k.got[v.id]),
    fresh = full && !k.sets.includes(t.set)
  if (fresh) k.sets = [...k.sets, t.set]
  keep(k)
  const shelf = shelves.find((s) => s.id === t.set)!
  if (fresh) shelf.prizes.forEach((p) => gift(p.id))
  const news: News = { id, all: countOf(k.got), done: fresh ? shelf : null }
  dispatchEvent(new CustomEvent<News>(COLLECTED, { detail: news }))
  return news
}
// A set that was finished but whose prize went missing gets it again.
export const settleUp = () => {
  const { got } = kept()
  shelves.forEach((s) => {
    if (countOf(got, s.id) < inSet(s.id).length) return
    s.prizes.forEach((p) => owns(p.id) || gift(p.id))
  })
}
