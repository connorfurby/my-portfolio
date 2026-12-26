// Where every game is kept. One home each, by what somebody does in it:
//   Free play   no clock and no score
//   Sports      real sports with their real rules
//   On foot     made-up missions, running, climbing and hiding
//   Wheels, The lake, The air: by what they are on
//   Game night  round a table
//   Jobs and puzzles: standing still and thinking, or getting paid
//   Blasters
// A new game goes in one group here. scripts/menu/test.ts says if it was missed.
export type Aisle = {
  id: string
  name: string
  line: string
  ink: string
  // Nine by nine.
  art: string
  // The picture on its tile.
  shot: string
  // `race:*` takes the closed courses and `race:~` the ones on the streets.
  groups: [name: string, ids: string][]
}
export const aisles: Aisle[] = [
  {
    id: "free",
    name: "Free play",
    line: "No clock and no score. Walk, ride or swim anywhere.",
    ink: "#7fe0c0",
    art: "M4 0h1v2h1v2h3v1H6v2H5v2H4V7H3V5H0V4h3V2h1z",
    shot: "roam",
    groups: [["Go anywhere", "roam ride lake day bucky"]],
  },
  {
    id: "ball",
    name: "Sports",
    line: "Real sports, real rules, on the real fields and courts.",
    ink: "#ff9a5a",
    art: "M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2zM4 1v3H1v1h3v3h1V5h3V4H5V1z",
    shot: "o-bat",
    groups: [
      [
        "Field and court",
        "out:gridiron out:drill out:boot out:kicks out:saves out:hoops out:kohl out:bat",
      ],
      [
        "Aim and get close",
        "out:archery out:axes out:darts out:bocce out:shuffleboard out:horseshoes",
      ],
      [
        "One on one",
        "out:boxing out:wrestling out:fencing out:sumo out:tug out:joust out:logroll",
      ],
      [
        "Two sides and a ball",
        "out:soccer out:fieldhockey out:lacrosse out:broomball out:waterpolo out:ultimate out:rugby",
      ],
      [
        "Over the net",
        "out:rally out:pickleball out:badminton out:squash out:volley out:spikeball out:barn",
      ],
      ["A steady hand", "out:putt out:discs out:lanes out:bags"],
      ["Ice and snow", "out:puck out:skate out:hill out:tray"],
      [
        "Track and field",
        "out:hurdles out:relay out:longjump out:highjump out:polevault out:throws out:marathon out:sprint",
      ],
      ["On the wall", "out:climb"],
    ],
  },
  {
    id: "feet",
    name: "On foot",
    line: "Made-up missions. Run, climb, hide and carry things off.",
    ink: "#7ce0a0",
    art: "M4 0h2v2H4zM2 3h5v1h1v1H6v1h1v3H6V7H4v1H2v1H1V8h1V7h1V5H2V4H1V3h1z",
    shot: "o-vault",
    groups: [
      ["Over the rooftops", "out:vault out:grapple"],
      [
        "Sneak in, get out",
        "out:heist out:tunnels out:ghosts out:props out:mascot",
      ],
      ["Chases", "out:geese out:papers out:lunch out:flamingos"],
      ["Be somebody else", "out:honk out:acorn out:giant"],
    ],
  },
  {
    id: "wheels",
    name: "Wheels",
    line: "Races, tricks, deliveries and things with no brakes.",
    ink: "#ffd04a",
    art: "M2 2h5v1h1v1h1v3H8v1H6V7H3v1H1V7H0V4h1V3h1zM3 3v1h3V3z",
    shot: "v-racer",
    groups: [
      ["Race day", "race:*"],
      ["Street races", "race:~"],
      ["Tricks and no brakes", "stunt out:couch out:curdball out:runaway"],
      ["On the clock", "curds craft:train out:eighty out:plow out:storm"],
    ],
  },
  {
    id: "lake",
    name: "The lake",
    line: "On it, behind a boat, or down at the bottom of it.",
    ink: "#5ab4ff",
    art: "M4 0h1v1h1v1h1v2H5V1H4zM3 1h1v4H1V4h1V2h1zM0 6h9v1H8v1H1V7H0z",
    shot: "c-jetski",
    groups: [
      ["Behind a boat", "craft:wake craft:ski craft:surf"],
      [
        "Out on the water",
        "craft:jetski craft:sail craft:windsurf out:iceboat out:crew craft:kayak out:swim",
      ],
      [
        "Under the water",
        "craft:scuba wrecks craft:angle out:sonar out:liberty",
      ],
    ],
  },
  {
    id: "air",
    name: "The air",
    line: "Planes, jet packs, drones and a long way down.",
    ink: "#b8a0ff",
    art: "M4 0h1v3h4v2H5v2h1v1H3V7h1V5H0V3h4z",
    shot: "c-plane",
    groups: [
      ["Fly it well", "craft:plane craft:jet dive out:drones"],
      ["Fights up there", "out:dogfight out:kites"],
    ],
  },
  {
    id: "mind",
    name: "Game night",
    line: "Cards, boards, pool and ping pong.",
    ink: "#ff8ab8",
    art: "M1 1h7v7H1zM2 2v1h1V2zM6 2v1h1V2zM4 4v1h1V4zM2 6v1h1V6zM6 6v1h1V6z",
    shot: "o-pool",
    groups: [
      ["Cards and boards", "cards out:chess out:checkers out:four"],
      ["At the table", "out:pool out:pong"],
    ],
  },
  {
    id: "jobs",
    name: "Jobs and puzzles",
    line: "Work a shift, solve a case, photograph a fox.",
    ink: "#ffb0d0",
    art: "M3 0h3v2h3v6H0V2h3zM4 1v1h1V1zM0 4h4v1h1V4h4v1H5v1H4V5H0z",
    shot: "o-cart",
    groups: [
      ["Work a shift", "out:scoop out:cart out:feed out:crane"],
      ["On stage", "out:marching out:lamps out:jump"],
      ["Work it out", "out:sleuth out:oldphoto out:barter out:dig"],
      ["Watch closely", "out:birds out:safari out:photos"],
    ],
  },
  {
    id: "aim",
    name: "Blasters",
    line: "Fifty off a bus, laser tag and a lot of invaders.",
    ink: "#ff6a5a",
    art: "M0 3h7V2h1v1h1v2H7v1H5v1H4v2H2V6H0z",
    shot: "royale",
    groups: [
      ["The big ones", "royale defend"],
      ["Against other people", "tag-teams tag-flags tag-free fight"],
      ["Bosses and raids", "bosses raid"],
      ["Quick rounds", "rush zone lone draft show tag-range"],
    ],
  },
]
// Where a game with stars is kept, by the name it is graded under.
const homes = new Map<string, string>()
for (const a of aisles)
  for (const [, ids] of a.groups)
    for (const id of ids.split(" ")) homes.set(id.replace(/^out:/, ""), a.id)
export const homeOf = (id: string) =>
  id.startsWith("race-")
    ? "wheels"
    : id === "stunts"
      ? "wheels"
      : homes.get(id.startsWith("craft-") ? "craft:" + id.split("-")[1] : id)
