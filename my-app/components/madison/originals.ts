import { contests, type ContestId } from "./contests"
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
  | "tunnels"
  | "ghosts"
  | "sonar"
  | "crane"
  | "kites"
  | "storm"
  | "oldphoto"
  | "cart"
  | "barter"
  | "sleuth"
  | "liberty"
  | "marching"
  | "lamps"
  | "heist"
  | "dogfight"
  | ContestId
export type Entry = {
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
  left?: string
  mouse?: boolean
  more?: boolean
  snowy?: boolean
  wet?: boolean
  // The id of a scene in themes.ts, when it needs one sky in particular.
  mood?: string
  dept: Dept
  // One, two and three stars, on the first level.
  stars: [number, number, number]
  // One match against somebody: lose well, win, win big.
  versus?: boolean
  // A time or a count that harder levels don't ask more of.
  fixed?: boolean
  spot?: V3
  // The one for the wall of records.
  mark: [name: string, line: string, goal: number]
  begin(): Promise<(w: Field) => Sport>
}
export const originals: Record<OriginalId, Entry> = {
  // The real sports. See contests.ts.
  ...contests,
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
    goal: "Roll over anything smaller than you: cups, cars, trees, then the real buildings, all the way up to the Capitol.",
    keys: "WASD rolls it. Mouse or A and D look around. Space gives it a shove. Bump into something too big and bits fall off.",
    thumbs:
      "The pad rolls it, drag looks around, Shove gives it a push. Bump into something too big and bits fall off.",
    rows: "W A S D=Roll|Space=Shove|Mouse=Look around",
    mouse: true,
    dept: "wheels",
    stars: [12, 30, 60],
    mark: ["Statewide emergency", "Roll the curd to 60 meters", 60],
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
  tunnels: {
    name: "Steam tunnels",
    line: "Four wheels to turn, one way out, and it’s never the same way twice.",
    sign: "Authorized steam only",
    label: "Lift the lid",
    start: [-1452, 38],
    see: [-1470, 30],
    goal: "Turn all four wheels, then find the hatch. Don’t get steamed, and don’t get seen.",
    keys: "WASD moves, Shift runs. Hold Space by a wheel to turn it. E listens, and shows the way for a moment. Watch for a hiss before a jet.",
    thumbs:
      "The pad moves. Hold the button by a wheel to turn it. Listen shows the way for a moment. Watch for a hiss before a jet.",
    rows: "W A S D=Move|Shift=Run|Space=Hold to turn a wheel|E=Listen for the way",
    dept: "feet",
    stars: [450, 950, 1350],
    mark: ["Facilities", "Score 1,350 in the steam tunnels", 1350],
    begin: () => import("./tunnels").then((m) => m.tunneling),
  },
  ghosts: {
    name: "The late tour",
    line: "Eight people who never finished something, and one camera.",
    sign: "Tours nightly",
    label: "Join the ghost tour",
    start: [-1236, -74],
    see: [-1290, -66],
    goal: "Photograph all eight before the bells. Walk near them. Never run.",
    keys: "WASD walks, Shift runs. The bar fills as it gets colder. Hold E for the camera, the mouse aims, and Space takes the picture.",
    thumbs:
      "The pad walks, and dragging looks around. The bar fills as it gets colder. Hold Camera to aim, and tap Take it.",
    rows: "W A S D=Walk|Shift=Run, and scare them|E=Hold up the camera|Space=Take the picture|Mouse=Look around",
    mouse: true,
    mood: "aurora",
    dept: "feet",
    stars: [350, 800, 1300],
    mark: ["Believer", "Score 1,300 on the late tour", 1300],
    begin: () => import("./ghosts").then((m) => m.haunting),
  },
  sonar: {
    name: "Looking for Bozho",
    line: "Something very large lives in Mendota. Nobody’s ever got it in focus.",
    sign: "Serpent sightings",
    label: "Take the sonar boat out",
    start: [-1210, -262],
    see: [-1210, -300],
    goal: "Ping, follow the big echo, and get four good pictures of whatever comes up.",
    keys: "W goes, S slows, A and D steer. Space pings. Go gently when it surfaces, then hold E for the camera and take it with Space.",
    thumbs:
      "The pad drives. Ping, and follow the yellow echo. Go gently when it surfaces, then hold Camera and tap Take it.",
    rows: "W S=Go, slow|A D=Steer|Space=Ping, or take the picture|E=Hold up the camera",
    wet: true,
    mouse: true,
    dept: "lake",
    stars: [350, 800, 1300],
    mark: ["In focus", "Score 1,300 looking for Bozho", 1300],
    begin: () => import("./sonar").then((m) => m.pinging),
  },
  crane: {
    name: "Cheese stack",
    line: "One tower crane, a great many wheels of cheese, and a record to break.",
    sign: "Hard hats and crackers",
    label: "Climb up to the crane",
    start: [-1212, -26],
    see: [-1236, -40],
    goal: "Fetch wheels off the truck and stack them as high as they’ll go. Dead center pays most, and pays more each time.",
    keys: "A and D swing the arm, W and S run the trolley out and in. Get the hook over the truck to pick up a wheel. Hold E to steady the load, and drop it with Space.",
    thumbs:
      "The pad swings the arm, and runs the trolley out and in. Get the hook over the truck to pick up a wheel. Hold Steady to calm the load, and tap Let go.",
    rows: "A D=Swing the arm|W S=Out, in|E=Hold it steady|Space=Let go",
    dept: "mind",
    stars: [250, 600, 1100],
    mark: ["Big wheel", "Score 1,100 stacking cheese", 1100],
    begin: () => import("./crane").then((m) => m.craning),
  },
  kites: {
    name: "Kite fight",
    line: "A windy afternoon at James Madison Park, and everybody’s line is fair game.",
    sign: "Wind from the lake",
    label: "Put a kite up",
    start: [66, -734],
    see: [66, -780],
    goal: "Fly through their lines, fast. Don’t let them fly through yours.",
    keys: "A and D turn the kite. Hold Space to pull, which makes it fast enough to cut. Go through a line below the kite that’s on it.",
    thumbs:
      "The pad turns the kite. Hold Pull to go fast enough to cut. Go through a line below the kite that’s on it.",
    rows: "A D=Turn the kite|Space=Hold to pull and speed up",
    dept: "air",
    stars: [900, 2200, 4000],
    fixed: true,
    mark: ["Clear skies", "Score 4,000 in a kite fight", 4000],
    begin: () => import("./kites").then((m) => m.dueling),
  },
  storm: {
    name: "Storm chaser",
    line: "Out past the marsh with six probes and a borrowed truck.",
    sign: "Severe weather",
    label: "Chase it",
    start: [-2574, -226],
    see: [-2690, -238],
    goal: "Get probes close to the tornado, or right in its path. Not the truck.",
    keys: "W goes, S brakes, A and D steer. Space drops a probe behind you. Being near scores too, up to a point.",
    thumbs:
      "The pad drives. The button drops a probe behind you. Being near scores too, up to a point.",
    rows: "W S=Go, brake|A D=Steer|Space=Drop a probe",
    mood: "storm",
    dept: "wheels",
    stars: [500, 1000, 1600],
    mark: ["Eye of the storm", "Score 1,600 storm chasing", 1600],
    begin: () => import("./storm").then((m) => m.chasing),
  },
  oldphoto: {
    name: "The shoebox",
    line: "Five old photographs, nothing on the back, and the whole city to hold them up against.",
    sign: "Lost and found: photos",
    label: "Open the shoebox",
    start: [-1206, -92],
    see: [-1206, -56],
    goal: "Go and stand where each picture was taken.",
    keys: "WASD runs, Shift runs faster, Space says this is the place. E gives up on one. Stand still to see the photo bigger.",
    thumbs:
      "The pad runs. Tap It was here when you’re standing in the right spot. Stand still to see the photo bigger.",
    rows: "W A S D=Run|Shift=Faster|Space=It was here|E=Give up on this one|Mouse=Look around",
    mouse: true,
    dept: "mind",
    stars: [250, 650, 1100],
    mark: ["Local historian", "Score 1,100 with the shoebox", 1100],
    begin: () => import("./oldphoto").then((m) => m.matching),
  },
  cart: {
    name: "Food cart",
    line: "One cart, one cook, and all of Library Mall let out at noon.",
    sign: "Cash or card",
    label: "Get in the cart",
    start: [-1204, -22],
    see: [-1216, -30],
    goal: "Build what they ask for, bottom to top, before they give up on you.",
    keys: "Each order’s three colors over somebody’s head. Pick them in order with 1, 2, 3 and 4. Four walkouts and you’re done.",
    thumbs:
      "Each order’s three colors over somebody’s head. Tap them in order. Four walkouts and you’re done.",
    rows: "1 2 3 4=Pick what goes on next",
    dept: "mind",
    stars: [700, 1600, 2700],
    fixed: true,
    mark: ["Sold out", "Score 2,700 in the lunch rush", 2700],
    begin: () => import("./cart").then((m) => m.cooking),
  },
  barter: {
    name: "Tomato to cow",
    line: "It’s Saturday at the Capitol, you’ve got one tomato, and somebody here has a cow.",
    sign: "No cash today",
    label: "Start with a tomato",
    start: [-140, 22],
    see: [-100, 40],
    goal: "Trade up and up until you’re leading a cow home.",
    keys: "WASD walks, Shift runs. People who want what you’ve got wave at you. Space haggles, then shakes on it: stop the bar in the green.",
    thumbs:
      "The pad walks. People who want what you’ve got wave at you. Tap to haggle, then stop the bar in the green.",
    rows: "W A S D=Walk|Shift=Run|Space=Haggle, then shake on it",
    fixed: true,
    dept: "mind",
    stars: [250, 700, 1250],
    mark: ["Cattle baron", "Score 1,250 trading a tomato", 1250],
    begin: () => import("./barter").then((m) => m.haggling),
  },
  sleuth: {
    name: "Case of the day",
    line: "Somebody on Library Mall did it. A new mystery every morning.",
    sign: "Witnesses wanted",
    label: "Take the case",
    start: [-1240, -58],
    see: [-1270, -66],
    goal: "Ask the people with question marks what they saw, then name whoever it has to be.",
    keys: "WASD walks. Space asks a witness. E accuses whoever you’re standing by. Three wrong names and it’s over.",
    thumbs:
      "The pad walks. Tap Ask by a witness, and Accuse by whoever it has to be. Three wrong names and it’s over.",
    rows: "W A S D=Walk|Shift=Run|Space=Ask|E=Accuse|Mouse=Look around",
    mouse: true,
    fixed: true,
    dept: "mind",
    stars: [300, 550, 750],
    mark: ["Case closed", "Score 750 on the case of the day", 750],
    begin: () => import("./sleuth").then((m) => m.sleuthing),
  },
  liberty: {
    name: "Lady Liberty",
    line: "She’s in five pieces along the shore. By sunrise she’s up to her nose in the lake.",
    sign: "Bring gloves",
    label: "Start hauling",
    start: [-1236, -258],
    see: [-1215, -330],
    goal: "Drag all five pieces out onto the ice and stand them up before the sun does.",
    keys: "WASD walks. Space ties on, lets go, and stands a piece up at the hole: press again when it’s straight. Keep off the cracked rings and out of the flashlights.",
    thumbs:
      "The pad walks. The button ties on, lets go, and stands a piece up: tap again when it’s straight. Keep off the cracked rings and out of the flashlights.",
    rows: "W A S D=Walk|Shift=Run|Space=Tie on, let go, stand it up",
    snowy: true,
    fixed: true,
    dept: "lake",
    stars: [250, 600, 1200],
    mark: ["Give me your tired", "Score 1,200 putting up Lady Liberty", 1200],
    begin: () => import("./liberty").then((m) => m.hauling),
  },
  marching: {
    name: "Halftime show",
    line: "Forty people, eight shapes, and one of them’s you.",
    sign: "Band entrance",
    label: "Fall in",
    start: [-2300, 540],
    see: [-2322, 505],
    goal: "Be on your lit spot when the counts run out, then blow on the beat.",
    keys: "WASD marches, Shift hurries. Get to your lit spot before the bar fills. Then press Space on each of the four beats.",
    thumbs:
      "The pad marches. Get to your lit spot before the bar fills. Then tap Blow on each of the four beats.",
    rows: "W A S D=March|Shift=Hurry|Space=Blow, on the beat",
    fixed: true,
    dept: "mind",
    stars: [600, 1000, 1350],
    mark: ["Stop at the top", "Score 1,350 in the halftime show", 1350],
    begin: () => import("./marching").then((m) => m.parading),
  },
  lamps: {
    name: "Follow spot",
    line: "Up in the dark at the Orpheum with one hot lamp and a singer who won’t stand still.",
    sign: "Stage door",
    label: "Climb up to the lamp",
    start: [-392, -14],
    see: [-400, -30],
    goal: "Keep her in the light, and change color on every cue.",
    keys: "WASD or the mouse swings the lamp. 1 to 4 change color as each cue reaches the mark. Hold Space for a tighter light that pays more.",
    thumbs:
      "The pad or a drag swings the lamp. Tap a color as its cue reaches the mark. Hold Tighten for a smaller light that pays more.",
    rows: "W A S D=Swing the lamp|Mouse=The same|1 2 3 4=Change color|Space=Hold for a tighter light",
    mouse: true,
    fixed: true,
    dept: "mind",
    stars: [900, 1700, 2600],
    mark: ["Stage crew", "Score 2,600 on the follow spot", 2600],
    begin: () => import("./lamps").then((m) => m.lighting),
  },
  heist: {
    name: "The heist",
    line: "Slip in past the guards, crack the safe, then outrun every siren in town.",
    sign: "Closed for the evening",
    label: "Case the Pelham house",
    start: [-700, -192],
    see: [-712, -214],
    goal: "Empty the cases, get out the back, and reach the hideout with the bag.",
    keys: "Inside: WASD moves, E creeps, hold Space to take something. The safe wants three turns in the green. Outside: WASD drives, Space is nitro, E spills curds.",
    thumbs:
      "Inside: the pad moves, Creep keeps you quiet, hold the button to take something. The safe wants three taps in the green. Outside: the pad drives, with nitro and curds to spill.",
    rows: "W A S D=Move, then drive|Shift=Run inside|Space=Take, turn the dial, nitro|E=Creep, or spill curds",
    dept: "feet",
    stars: [350, 700, 1200],
    fixed: true,
    mark: ["Gentleman thief", "Score 1,200 on one heist", 1200],
    begin: () => import("./heist").then((m) => m.robbing),
  },
  dogfight: {
    name: "Dogfight",
    line: "The Rind Barons have taken the sky over Mendota. Pick a plane, bolt things to it, and take it back.",
    sign: "Pilots wanted, some assembly",
    label: "Take off",
    start: [-1262, -246],
    see: [-1290, -270],
    goal: "Keep them in the brackets, shoot at the blue ring, and shoot down everybody who isn’t you.",
    keys: "A and D turn, W climbs, S dives, or steer with the mouse. Hold Space to fire, E for the heavy one, 1 for the gadget, 2 or Q to flip round and face whoever’s behind you.",
    thumbs:
      "The pad flies. Hold Fire for the guns, and tap the smaller button for the heavy one. The chips are your gadget and a flip that puts you behind whoever was behind you.",
    rows: "A D=Turn|W S=Climb, dive|Mouse=Fly with it|Space=Guns|E=Heavy weapon|1=Gadget|2 or Q=Flip round",
    mouse: true,
    dept: "air",
    stars: [500, 1100, 1700],
    mark: ["Ace of the isthmus", "Score 1,700 in one dogfight", 1700],
    begin: () => import("./dogfight").then((m) => m.dogfight),
  },
}
export const originalIds = Object.keys(originals) as OriginalId[]
