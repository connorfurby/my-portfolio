import type { Dept } from "./ladder"
import type { Field, P2, Pads, Sport, V3 } from "./play"

// The odd ones: games that aren't anybody's sport. Each is one entry here and one
// file. The map, Explore, the levels, the controls card and what it pays all read
// this list, so nothing else has to know. Most are built on romp.ts.
export type OriginalId =
  | "flamingos"
  | "mascot"
  | "honk"
  | "acorn"
  | "couch"
  | "curdball"
  | "props"
  | "runaway"
  | "eighty"
  | "plow"
  | "iceboat"
  | "drones"
  | "grapple"
  | "giant"
type Entry = {
  name: string
  line: string
  sign: string
  label: string
  start: P2
  see: P2
  goal: string
  keys: string
  thumbs: string
  // For the controls card: "Keys=What they do|...".
  rows: string
  pads?: Pads
  mouse?: boolean
  more?: boolean
  snowy?: boolean
  wet?: boolean
  dept: Dept
  // One, two and three stars, on the first level.
  stars: [number, number, number]
  // A time or a count that harder levels don't ask more of.
  fixed?: boolean
  spot?: V3
  // The one for the wall of records.
  mark: [name: string, line: string, goal: number]
  begin(): Promise<(w: Field) => Sport>
}
export const originals: Record<OriginalId, Entry> = {
  flamingos: {
    name: "Flamingo drop",
    line: "Cover Bascom Hill in plastic flamingos before the groundskeeper turns around.",
    sign: "Please keep off the grass",
    label: "Plant some flamingos",
    start: [-1500, -46],
    see: [-1590, -66],
    goal: "Plant as many as you can. Freeze when he looks.",
    keys: "WASD runs, and Space plants one. When he turns around, let go of everything. Pick up more at the truck.",
    thumbs:
      "The pad runs, and the button plants one. When he turns around, let go of everything. Pick up more at the truck.",
    rows: "W A S D=Run|Shift=Sprint|Space=Plant one|Mouse=Look around",
    mouse: true,
    more: true,
    dept: "feet",
    stars: [20, 45, 80],
    mark: [
      "Two in the morning",
      "Plant 80 flamingos on Bascom Hill in one go",
      80,
    ],
    begin: () => import("./flamingos").then((m) => m.planting),
  },
  mascot: {
    name: "Borrow the mascot",
    line: "State Tech’s ram is in town for the game. For now.",
    sign: "Do not pet Reginald",
    label: "Go and get Reginald",
    start: [-2110, 470],
    see: [-2160, 480],
    goal: "Get past the flashlights, untie Reginald, and walk him out.",
    keys: "WASD moves. Hold E to creep: slower, and much harder to see. Space throws a pebble to make them look. Stay out of the light.",
    thumbs:
      "The pad moves. Hold Creep to go slower and be harder to see. Pebble makes them look somewhere else. Stay out of the light.",
    rows: "W A S D=Move|E=Hold to creep|Space=Throw a pebble|Shift=Run for it|Mouse=Look around",
    mouse: true,
    more: true,
    dept: "feet",
    stars: [250, 600, 900],
    mark: ["He followed me home", "Score 900 borrowing the mascot", 900],
    begin: () => import("./mascot").then((m) => m.borrowing),
  },
  honk: {
    name: "Goose for a day",
    line: "It’s a lovely day on Library Mall, and you’re a problem.",
    sign: "Do not feed that one",
    label: "Be the goose",
    start: [-1212, -30],
    see: [-1212, -70],
    goal: "Tick off as much of the list as you can before Animal Services gets there.",
    keys: "WASD waddles, Shift flaps along faster. Space honks. E grabs whatever’s closest, and drops it.",
    thumbs:
      "The pad waddles. Honk honks. Grab takes whatever’s closest, and drops it.",
    rows: "W A S D=Waddle|Shift=Flap|Space=Honk|E=Grab it, or drop it|Mouse=Look around",
    mouse: true,
    more: true,
    dept: "feet",
    stars: [300, 700, 1200],
    mark: ["Peace was never an option", "Score 1,200 as the goose", 1200],
    begin: () => import("./honk").then((m) => m.goosing),
  },
  acorn: {
    name: "Winter stores",
    line: "You’re a squirrel. It’s November. Everybody saw where you put them.",
    sign: "Watch for falling acorns",
    label: "Be the squirrel",
    start: [-1560, -30],
    see: [-1590, -60],
    goal: "Gather acorns and bury them. The hawk’s hungry too.",
    keys: "WASD runs. Space jumps, and holding it glides. Run at a tree to climb it. E buries what’s in your cheeks. Get under a tree when the shadow comes.",
    thumbs:
      "The pad runs. Jump, and hold it to glide. Run at a tree to climb it. Bury hides what’s in your cheeks. Get under a tree when the shadow comes.",
    rows: "W A S D=Run|Space=Jump. Hold to glide|W=Climb, at a tree|E=Bury them|Mouse=Look around",
    mouse: true,
    dept: "feet",
    stars: [250, 550, 950],
    mark: ["Cheeks full", "Score 950 gathering acorns", 950],
    begin: () => import("./acorn").then((m) => m.hoarding),
  },
  couch: {
    name: "Moving day",
    line: "Every lease is up at once. Ride a couch down State Street.",
    sign: "Free couch",
    label: "Get on the couch",
    start: [-232, -14],
    see: [-300, -14],
    goal: "Get the couch to the bottom, with as much furniture on it as you can grab.",
    keys: "A and D lean. W kicks off, S drags your feet. Space hops the whole couch. Hit ramps, grab boxes, miss everything else.",
    thumbs:
      "The pad leans, kicks and drags. Hop jumps the whole couch. Hit ramps, grab boxes, miss everything else.",
    rows: "A D=Lean|W=Kick|S=Drag your feet|Space=Hop|A D=Spin in the air",
    dept: "wheels",
    stars: [1500, 2800, 4200],
    mark: ["Security deposit", "Score 4,200 riding a couch down State", 4200],
    begin: () => import("./couch").then((m) => m.surfing),
  },
  curdball: {
    name: "Curd roll",
    line: "One cheese curd, one hot day. It picks up everything until it’s the size of the Capitol.",
    sign: "Hot. Do not touch",
    label: "Roll the curd",
    start: [-98, 12],
    see: [-60, 20],
    goal: "Roll over things smaller than you. Get as big as you can before it cools.",
    keys: "WASD rolls it. Mouse or A and D look around. Space gives it a shove. Bump into something too big and bits fall off.",
    thumbs:
      "The pad rolls it, drag looks around, Shove gives it a push. Bump into something too big and bits fall off.",
    rows: "W A S D=Roll|Space=Shove|Mouse=Look around",
    mouse: true,
    dept: "wheels",
    stars: [6, 16, 40],
    mark: ["Statewide emergency", "Roll the curd to 40 meters", 40],
    begin: () => import("./curdball").then((m) => m.rolling),
  },
  props: {
    name: "Part of the furniture",
    line: "Hide in plain sight as a mailbox, then do the looking.",
    sign: "Nothing to see here",
    label: "Play hide and seek",
    start: [-1196, -58],
    see: [-1220, -80],
    goal: "Hide as something ordinary until time’s up. Then find everybody else.",
    keys: "Hiding: E changes what you are, WASD shuffles, and don’t move while they look. Seeking: Space tags what’s in front of you. A wrong guess costs time.",
    thumbs:
      "Hiding: Change makes you something else, and don’t move while they look. Seeking: Tag what’s in front of you. A wrong guess costs time.",
    rows: "W A S D=Move|E=Change what you are|Space=Tag what’s in front of you|Mouse=Look around",
    mouse: true,
    dept: "mind",
    stars: [250, 550, 850],
    mark: ["Mailbox", "Score 850 at hide and seek", 850],
    begin: () => import("./props").then((m) => m.hiding),
  },
  runaway: {
    name: "Runaway Zamboni",
    line: "The rink door was open and the brake wasn’t on. Next stop, Lake Mendota.",
    sign: "Ice resurfacer crossing",
    label: "Grab the Zamboni",
    start: [-1000, 508],
    see: [-986, 494],
    goal: "You can’t stop it. Steer it down Frances to the lake in one piece.",
    keys: "A and D steer. W goes faster, if you want that. Hold E for the scraper to slow it down, while the water lasts. Space honks, and cars move over.",
    thumbs:
      "The pad steers. Hold Scraper to slow it down, while the water lasts. Horn makes cars move over.",
    rows: "A D=Steer|W=Faster, somehow|E=Hold to scrape and slow down|Space=Horn. Cars move over",
    dept: "wheels",
    stars: [700, 1500, 2300],
    mark: ["Fresh ice", "Score 2,300 on the runaway Zamboni", 2300],
    begin: () => import("./zam").then((m) => m.runaway),
  },
  eighty: {
    name: "Drive the 80",
    line: "Seven stops, one hill and a full bus. Be smooth.",
    sign: "Operator wanted",
    label: "Drive the 80",
    start: [-1338, -160],
    see: [-1360, -172],
    goal: "Pull up right at every stop, on time, without throwing anybody down the aisle.",
    keys: "W goes, S brakes, A and D steer. Stop dead inside the box. Hard braking and quick corners cost you comfort.",
    thumbs:
      "Push up to go, down to brake, sideways to steer. Stop dead inside the box. Hard braking and quick corners cost you comfort.",
    rows: "W=Go|S=Brake|A D=Steer",
    dept: "wheels",
    stars: [600, 1050, 1450],
    fixed: true,
    mark: ["Thank the driver", "Score 1,450 driving the 80", 1450],
    begin: () => import("./eighty").then((m) => m.driving),
  },
  plow: {
    name: "Plow by eight",
    line: "Ten inches overnight, and the first class is at eight.",
    sign: "Snow emergency",
    label: "Start the plow",
    start: [-790, -118],
    see: [-770, -150],
    goal: "Clear Langdon, Gilman and the hill streets before eight a.m.",
    keys: "W goes, S brakes and backs up, A and D steer. The blade does the rest. Every parked car you clip costs four minutes.",
    thumbs:
      "Push up to go, down to brake and back up, sideways to steer. The blade does the rest. Every parked car you clip costs four minutes.",
    rows: "W=Go|S=Brake, back up|A D=Steer",
    snowy: true,
    dept: "wheels",
    stars: [25, 45, 70],
    fixed: true,
    mark: ["School’s open", "Clear 70% of the snow before eight", 70],
    begin: () => import("./plow").then((m) => m.plowing),
  },
  iceboat: {
    name: "Ice sailing",
    line: "Twice around Mendota on steel runners. The ice talks. Listen to it.",
    sign: "Hard water only",
    label: "Take out an ice boat",
    start: [-1300, -252],
    see: [-1300, -300],
    goal: "Two laps of the flags. Stay out of the cracks, or be going too fast to care.",
    keys: "A and D steer. Hold E to lean out when it tips. It goes fastest with the wind from the side, and not at all straight into it.",
    thumbs:
      "The pad steers. Hold Lean out when it tips. It goes fastest with the wind from the side, and not at all straight into it.",
    rows: "A D=Steer|E=Hold to lean out",
    snowy: true,
    dept: "lake",
    stars: [900, 1700, 2400],
    fixed: true,
    mark: ["Hard water sailor", "Score 2,400 ice sailing", 2400],
    begin: () => import("./iceboat").then((m) => m.sailing),
  },
  drones: {
    name: "Drone run",
    line: "Off the pier, over Bascom, down State and up around the dome.",
    sign: "No drone zone, usually",
    label: "Fly the drone",
    start: [-1262, -246],
    see: [-1290, -270],
    goal: "Thread every ring, all the way to the top of the Capitol.",
    keys: "A and D turn, W climbs, S dives, and the mouse does all four. Hold Space to boost. The middle of a ring pays more.",
    thumbs:
      "The pad turns, climbs and dives. Hold Boost to go faster. The middle of a ring pays more.",
    rows: "A D=Turn|W S=Climb, dive|Mouse=Fly with it|Space=Boost",
    mouse: true,
    dept: "air",
    stars: [1400, 2500, 3350],
    mark: ["Remote pilot", "Score 3,350 on the drone run", 3350],
    begin: () => import("./drones").then((m) => m.buzzing),
  },
  grapple: {
    name: "Rooftop hook",
    line: "Down State Street on a rope, one roof at a time.",
    sign: "Please use the stairs",
    label: "Get the hook",
    start: [-318, -16],
    see: [-340, -30],
    goal: "Reach as many of the lights as you can before time’s up. The sidewalk doesn’t count.",
    keys: "WASD runs and steers. Hold Space to throw the hook at the ring and swing. Let go on the way up. E jumps.",
    thumbs:
      "The pad runs and steers. Hold Hook to throw it at the ring and swing. Let go on the way up. Jump jumps.",
    rows: "W A S D=Run, or steer the swing|Space=Hold to hook and swing, let go to fly|E=Jump|Mouse=Look around",
    mouse: true,
    dept: "feet",
    stars: [450, 1100, 1900],
    mark: ["Friendly neighborhood", "Score 1,900 with the rooftop hook", 1900],
    begin: () => import("./grapple").then((m) => m.hooking),
  },
  giant: {
    name: "Hundred-foot Bucky",
    line: "The parade balloons are loose, and Bucky’s the only one who can reach.",
    sign: "Watch your head",
    label: "Be a very large badger",
    start: [-1170, -62],
    see: [-1206, -52],
    goal: "Carry people down off roofs, stomp out fires, and jump for the balloons.",
    keys: "WASD walks. Space jumps: on a fire to put it out, or up at a balloon to pop it. Walk up to a roof to pick people up, and bring them to the mall.",
    thumbs:
      "The pad walks. Jump on a fire to put it out, or up at a balloon to pop it. Walk up to a roof to pick people up, and bring them to the mall.",
    rows: "W A S D=Walk|Space=Jump, and stomp|Mouse=Look around",
    mouse: true,
    dept: "feet",
    stars: [500, 1000, 1700],
    mark: ["Big man on campus", "Score 1,700 as a hundred-foot badger", 1700],
    begin: () => import("./giant").then((m) => m.stomping),
  },
}
export const originalIds = Object.keys(originals) as OriginalId[]
