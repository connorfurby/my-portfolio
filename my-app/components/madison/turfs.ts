import type { SportId } from "./pastimes"
import type { P2 } from "./play"
import { ALONG, HOOPS, inPark, SANDLOT } from "./waterfront"

// The same games somewhere else. Each of these is a sport from pastimes.ts and
// another place to play it, and all of them count toward the same best score.
export type Turf = {
  id: string
  of: SportId
  name: string
  line: string
  label: string
  // Where to stand, what to face, and the middle of the court.
  start: P2
  see: P2
  spot: P2
  // Which way it runs, if not north and south. See askew() in play.ts.
  turn?: number
  // For a game that only knows its own place: the middle of that.
  home?: P2
  // What its picture is called, when that isn't t- and its id.
  shot?: string
  // On the lake, so it waits for ice.
  icy?: boolean
  // On the lake, so it waits for a thaw.
  wet?: boolean
}
export const turfs: Turf[] = [
  {
    id: "waterfront",
    of: "hoops",
    name: "James Madison Park courts",
    line: "Two full courts with the lake behind the hoop. Mind where the misses go.",
    label: "Play pickup",
    start: inPark(46, -76),
    see: HOOPS,
    spot: inPark(57.7, -88.5),
    turn: ALONG,
  },
  {
    id: "beach",
    of: "volley",
    name: "Volleyball at James Madison Beach",
    line: "Sand, a net and the whole lake to chase the ball into.",
    label: "Play volleyball",
    start: inPark(283, -27),
    see: SANDLOT,
    spot: SANDLOT,
    turn: ALONG,
  },
  {
    id: "sellery",
    of: "hoops",
    name: "Sellery courts",
    line: "Two full courts under the dorm windows. Somebody’s always got next.",
    label: "Play pickup",
    start: [-1247.4, 386],
    see: [-1247.4, 396],
    spot: [-1247.4, 396.3],
  },
  {
    id: "witte",
    of: "volley",
    name: "Volleyball by Witte",
    line: "The sand on Johnson, with half of Witte watching.",
    label: "Play volleyball",
    start: [-980, 407],
    see: [-980, 397.5],
    spot: [-980, 397.5],
  },
  {
    id: "kronshage",
    of: "rally",
    name: "Tennis by Kronshage",
    line: "The green courts, down the steps from the dorms.",
    label: "Play tennis",
    start: [-2447.4, -213.6],
    see: [-2447.4, -224],
    spot: [-2447.4, -224],
  },
  {
    id: "west",
    of: "bat",
    name: "Derby on the Near West",
    line: "Dejope is a long way off. Aim for it anyway.",
    label: "Step up",
    start: [-2714, -217],
    see: [-2714, -240],
    spot: [-2714, -218],
  },
  {
    id: "randall",
    of: "bat",
    name: "Derby at Camp Randall",
    line: "Hit one into the student section.",
    label: "Step up",
    start: [-2306, 548],
    see: [-2306, 520],
    spot: [-2306, 547],
  },
  {
    id: "lawn",
    of: "bags",
    name: "Bags at Gordon",
    line: "On the big lawn, before the dining hall opens.",
    label: "Toss a few",
    start: [-1185, 330],
    see: [-1176, 330],
    spot: [-1185, 330],
  },
  {
    id: "tailgate",
    of: "bags",
    name: "Tailgate bags",
    line: "In the lot by the Field House. Kickoff is whenever.",
    label: "Toss a few",
    start: [-2220, 656],
    see: [-2211, 656],
    spot: [-2220, 656],
  },
  {
    id: "isthmus",
    of: "putt",
    name: "Isthmus Nine",
    line: "Ramps, locks, tunnels and a windmill, on the lawn at Gordon.",
    label: "Play nine",
    start: [-1150, 346],
    see: [-1150, 330],
    spot: [-1150, 334],
  },
  {
    id: "barge",
    of: "putt",
    name: "Lake Nine",
    line: "Nine holes on a barge off the Terrace. Mind the edge.",
    label: "Play nine",
    start: [-1262, -258],
    see: [-1262, -300],
    spot: [-1240, -330],
    wet: true,
  },
  {
    id: "mendota",
    of: "puck",
    name: "Pond hockey on Mendota",
    line: "Somebody shoveled off a rink past the Terrace.",
    label: "Play hockey",
    start: [-1330, -258],
    see: [-1330, -345],
    spot: [-1330, -345],
    icy: true,
  },
  {
    id: "terrace",
    of: "skate",
    name: "Skate the lake",
    line: "The same sheet of ice, no boards, and the whole skyline.",
    label: "Lace up",
    start: [-1345, -258],
    see: [-1330, -345],
    spot: [-1330, -345],
    icy: true,
  },
  {
    id: "bay",
    of: "skate",
    name: "Skate University Bay",
    line: "Out past the Lakeshore dorms, where it freezes first.",
    label: "Lace up",
    start: [-2536, -376],
    see: [-2536, -440],
    spot: [-2536, -450],
    icy: true,
  },
]
export const keyOf = (t: Turf) => t.of + "@" + t.id
export const turfOf = (key?: string) => turfs.find((t) => keyOf(t) === key)
export const turfsOf = (id: string) => turfs.filter((t) => t.of === id)
