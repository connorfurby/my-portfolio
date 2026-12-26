import { originalIds, originals, type OriginalId } from "./originals"
import { STAND } from "./outdoors"
import { at237 } from "./spots"
import type { Field, P2, Pads, Sport, V3 } from "./play"

// The sports played out in the city: where each one is, what it is called on
// the map, and how it is worked. The games themselves are only fetched when
// somebody starts one.
export type SportId =
  | "kicks"
  | "saves"
  | "boot"
  | "bat"
  | "bags"
  | "lanes"
  | "drill"
  | "gridiron"
  | "jump"
  | "hoops"
  | "rally"
  | "volley"
  | "puck"
  | "hill"
  | "putt"
  | "swim"
  | "skate"
  | "tray"
  | "birds"
  | "safari"
  | "feed"
  | "climb"
  | "crew"
  | "kohl"
  | "barn"
  | "scoop"
  | "dig"
  | "vault"
  | "pool"
  | "pong"
  | "chess"
  | "checkers"
  | "four"
  | OriginalId
export type Pastime = {
  id: SportId
  name: string
  // On the map, on the sign and on the button.
  line: string
  sign: string
  label: string
  // Where to stand to start, and what to face.
  start: P2
  see: P2
  // The one thing to do, and how, with keys and with thumbs.
  goal: string
  keys: string
  thumbs: string
  pads: Pads
  // Whether the mouse aims, so it should be held on to.
  mouse?: boolean
  // The left hand's button, when each hand has one.
  left?: string
  // Shift and Q do something too.
  more?: boolean
  // Needs open water.
  wet?: boolean
  // Needs snow on the ground.
  snowy?: boolean
  // The sky it's meant for, whatever the city is wearing.
  mood?: string
  // Which room it is in, and where in there, when it isn't outside.
  room?: string
  spot?: V3
  // One of several in the same room, so the map only needs the door.
  tucked?: boolean
  // Has more than one course, picked before it starts.
  lines?: boolean
  // Starts and stops without a card.
  loose?: boolean
  begin(): Promise<(w: Field) => Sport>
}
const HOUSE = at237(0, 7)
const plain: Record<Exclude<SportId, OriginalId>, Pastime> = {
  kicks: {
    id: "kicks",
    name: "Spot kicks",
    line: "Penalties and free kicks. The keeper learns.",
    sign: "Three misses and you’re done",
    label: "Take a penalty",
    start: [-2669, -258],
    see: [-2689, -264],
    goal: "Score as many as you can before three misses.",
    keys: "Mouse or WASD aims. Hold Space or click for power, let go in the green. Steer while you hold to bend it. E changes the kind of shot.",
    thumbs:
      "Drag or use the pad to aim. Hold the button, let go in the green. Steer while you hold to bend it.",
    pads: "stick",
    mouse: true,
    begin: () => import("./pitch").then((m) => m.spotKicks),
  },
  saves: {
    id: "saves",
    name: "In goal",
    line: "The same penalties, from the other end. Gloves provided.",
    sign: "Keeper wanted",
    label: "Go in goal",
    start: [-2687, -262],
    see: [-2669, -264],
    goal: "Keep out everything you can. Three goals and it’s over.",
    keys: "WASD moves you and your gloves. Hold a direction and press Space to dive that way. The ring shows where it’s going.",
    thumbs:
      "Left thumb moves you and your gloves. Push where you want to go and tap Dive. The ring shows where it’s going.",
    pads: "stick",
    begin: () => import("./saves").then((m) => m.keeping),
  },
  boot: {
    id: "boot",
    name: "Field goals",
    line: "On the real field at Camp Randall, from further out every time.",
    sign: "Three misses and it’s fourth down",
    label: "Kick a field goal",
    start: [-2322, 501],
    see: [-2322, 465],
    goal: "Make as many as you can. Three misses and you’re done.",
    keys: "A and D aim into the wind. Hold Space for power and let go in the green, then stop the needle in the middle.",
    thumbs:
      "The pad aims into the wind. Hold for power and let go in the green, then tap to stop the needle in the middle.",
    pads: "stick",
    begin: () => import("./boot").then((m) => m.kicking),
  },
  bat: {
    id: "bat",
    name: "Home run derby",
    line: "Fourteen pitches off the Terrace. The fence is in the lake.",
    sign: "Splash hits only",
    label: "Grab a bat",
    start: [-1287, -258],
    see: [-1287, -280],
    goal: "Put as many as you can over the fence. Hit a target for more.",
    keys: "Mouse or WASD moves the bat’s ring. Space or click swings. Get the ring where the ball’s going, and swing as it gets there. Swing under it to lift it.",
    thumbs:
      "Drag or use the pad to move the ring. Tap Swing as the ball gets there. Aim a touch under it to lift it.",
    pads: "stick",
    mouse: true,
    begin: () => import("./bat").then((m) => m.derby),
  },
  bags: {
    id: "bags",
    name: "Cornhole",
    line: "Bags on Library Mall. One on the board, three in the hole.",
    sign: "Winner stays",
    label: "Play cornhole",
    start: [-1247, -68],
    see: [-1238, -68],
    goal: "First to seven. Bags cancel out.",
    keys: "A and D line it up. Hold Space, and let go in the green: just short of the hole, so it slides in.",
    thumbs:
      "The pad lines it up. Hold, and let go in the green: just short of the hole, so it slides in.",
    pads: "stick",
    begin: () => import("./bags").then((m) => m.cornhole),
  },
  lanes: {
    id: "lanes",
    name: "Ten pins",
    line: "All ten frames, on the real lanes under Union South.",
    sign: "Shoes required",
    label: "Bowl ten frames",
    start: [-1936, 281],
    see: [-1950, 281],
    goal: "Ten frames, scored properly. Strikes and spares carry over.",
    keys: "A and D pick where to stand. Space sets it, stops the angle, then hold for power and let go in the green. A and D bend it while it rolls.",
    thumbs:
      "The pad picks where to stand. Tap to set it, tap to stop the angle, then hold for power and let go in the green. The pad bends it while it rolls.",
    pads: "stick",
    room: "bowling",
    begin: () => import("./lanes").then((m) => m.tenPins),
  },
  drill: {
    id: "drill",
    name: "Two-minute drill",
    line: "Two minutes, four receivers, and seventy-five yards of Camp Randall.",
    sign: "Quarterback wanted",
    label: "Run the two-minute drill",
    start: [-2306, 530],
    see: [-2306, 500],
    goal: "Score as many as you can before the clock runs out.",
    keys: "Space snaps it. E picks who to throw to. Tap Space for a dart, hold it for a rainbow. WASD moves in the pocket, and runs after the catch. E jukes.",
    thumbs:
      "Hike, then pick who to throw to. Tap Throw for a dart, hold it for a rainbow. Your left thumb moves in the pocket, and runs after the catch.",
    pads: "stick",
    begin: () => import("./drill").then((m) => m.twoMinutes),
  },
  gridiron: {
    id: "gridiron",
    name: "Quarterback",
    line: "Eleven on eleven at Camp Randall. You call the plays.",
    sign: "Starting tonight",
    label: "Play quarterback",
    start: [-2338, 530],
    see: [-2322, 500],
    goal: "Four drives each. Finish ahead of them.",
    keys: "Pick a play with 1 to 5. Space snaps it. Then 1 to 5 throws to that man: tap for a bullet, hold for a lob. WASD moves, Shift sprints. With the ball, E jukes and Space dives or hurdles. Q throws it away.",
    thumbs:
      "Tap a play, then Snap. Tap a receiver for a bullet, or hold him for a lob. Your left thumb moves you, and runs after the catch. Juke and Hurdle beat a tackler.",
    pads: "stick",
    more: true,
    begin: () => import("./gridiron").then((m) => m.quarterback),
  },
  jump: {
    id: "jump",
    name: "Jump Around",
    line: "End of the third quarter. Keep the whole section on the beat.",
    sign: "Third quarter",
    label: "Start the section",
    start: [-2338, 515],
    see: [-2338, 490],
    goal: "Hit every beat as it lands. Miss too many and they sit down.",
    keys: "A claps left, D claps right, Space jumps. Press as each bar crosses its pad.",
    thumbs:
      "Clap with each thumb, and jump with the middle one, as each bar crosses its pad.",
    pads: "sides",
    left: "Clap",
    begin: () => import("./jump").then((m) => m.jumpAround),
  },
  hoops: {
    id: "hoops",
    name: "Pickup",
    line: "One on one by Kronshage, then five racks of threes.",
    sign: "Next game’s yours",
    label: "Play pickup",
    start: [-2447.4, -256],
    see: [-2447.4, -246.3],
    goal: "Outscore yourself: one on one, then five racks from deep.",
    keys: "WASD moves. Hold Space or click to jump, let go at the top. E is a quick step.",
    thumbs:
      "Left thumb moves. Hold Shoot, let go at the top. Step shakes him off.",
    pads: "stick",
    begin: () => import("./court").then((m) => m.pickup),
  },
  rally: {
    id: "rally",
    name: "Rally at Cole",
    line: "Tennis by the dorms, and the other side keeps getting better.",
    sign: "Winner stays on",
    label: "Play tennis",
    start: [-2501.9, -241],
    see: [-2501.9, -251.6],
    goal: "First to two games takes the match.",
    keys: "Your feet find the ball. Space swings as the bar turns green, and A and D pick the side. E lobs, S drops it short. To serve, press once to toss and again at the top.",
    thumbs:
      "Your feet find the ball. Swing as the bar turns green, and lean the way you want it to go. To serve, tap once to toss and again at the top.",
    pads: "stick",
    begin: () => import("./rally").then((m) => m.rally),
  },
  volley: {
    id: "volley",
    name: "Sand volleyball",
    line: "Two on two by the Lakeshore dorms. Shoes off.",
    sign: "Winners stay on",
    label: "Play volleyball",
    start: [-2523, -209.5],
    see: [-2523, -221],
    goal: "First to five wins it.",
    keys: "WASD moves, though your feet help. Space digs or sets as the bar turns green, jumps to spike, and blocks at the net. A and D aim, E tips it short.",
    thumbs:
      "Left thumb moves and aims, though your feet help. Tap as the bar turns green to dig, set and spike. Push up and tap to block.",
    pads: "stick",
    begin: () => import("./sand").then((m) => m.volley),
  },
  puck: {
    id: "puck",
    name: "Shootout",
    line: "One on one with the goalie, on the ice at the Bakke.",
    sign: "Sticks are by the bench",
    label: "Play hockey",
    start: [-2946, -266],
    see: [-2920, -262],
    goal: "Score before three misses.",
    keys: "WASD skates. Hold Space to wind up and let go to shoot, aiming with A, D and W. E dekes across.",
    thumbs:
      "Left thumb skates and aims. Hold to wind up, let go to shoot. Deke pulls it across him.",
    pads: "stick",
    begin: () => import("./puck").then((m) => m.shootout),
  },
  hill: {
    id: "hill",
    name: "Ski Bascom",
    line: "Skis or a board, a rope tow, and the whole hill.",
    sign: "Rope tow running",
    label: "Ski Bascom Hill",
    start: [-1562, -73],
    see: [-1500, -73],
    goal: "Two minutes of laps. Gates and tricks score, and gates buy time.",
    keys: "A and D turn, W tucks, S slows. Hold Space and let go to jump. In the air, A and D spin, W and S flip, E grabs. Land on a rail to slide it. E at the top swaps skis for a board.",
    thumbs:
      "Left thumb turns, up tucks, down slows. Hold Jump and let go. In the air, the pad spins and flips, and Grab grabs. Land on a rail to slide it.",
    pads: "stick",
    snowy: true,
    begin: () => import("./slope").then((m) => m.hill),
  },
  putt: {
    id: "putt",
    name: "Mini golf",
    line: "Three courses, twenty-seven holes of Madison in painted plywood.",
    sign: "Nine holes, one ball",
    label: "Play mini golf",
    start: [-2738, -250],
    see: [-2738, -264],
    goal: "Nine holes in as few as you can.",
    keys: "A and D aim, or drag. Hold Space for power and let go to putt. Hold E for a gentle one. W looks down the hole.",
    thumbs:
      "The pad or a drag aims, and pushing up looks down the hole. Hold for power, let go to putt. The other button is for a gentle one.",
    pads: "stick",
    begin: () => import("./putt").then((m) => m.minigolf),
  },
  swim: {
    id: "swim",
    name: "Dock to dock",
    line: "Open water off the Lakeshore dorms. Mind the chop.",
    sign: "Heats all day",
    label: "Race to the raft",
    start: [-2230, -434],
    see: [-2230, -470],
    goal: "Finish in the top two to swim the next heat.",
    keys: "A, then D, then A: each arm goes in as the bar reaches the green. Space breathes, but not into a wave.",
    thumbs:
      "Left, right, left: each arm goes in as the bar reaches the green. Breathe, but not into a wave.",
    pads: "sides",
    left: "Left",
    wet: true,
    begin: () => import("./swim").then((m) => m.lakeSwim),
  },
  skate: {
    id: "skate",
    name: "Open skate",
    line: "Gates, edges and spins on the ice at the Bakke.",
    sign: "Skates are by the door",
    label: "Lace up and skate",
    start: [-2946, -262],
    see: [-2930, -262],
    goal: "Every gate buys time. Spins score more.",
    keys: "W strides, A and D steer, S stops. Hold Space and let go to jump, then steer to spin, press E to backflip, or hold W for a split jump. On the ice, E digs an edge for tight turns.",
    thumbs:
      "Push up to stride, steer side to side. Hold Jump and let go, then steer to spin, tap Backflip, or push up for a split jump. On the ice, Edge turns tighter.",
    pads: "stick",
    begin: () => import("./rink").then((m) => m.skate),
  },
  tray: {
    id: "tray",
    name: "Traying",
    line: "Down Observatory Hill on a cafeteria tray.",
    sign: "Return trays when done",
    label: "Borrow a tray",
    start: [-2036, -207],
    see: [-2045, -260],
    goal: "Through the flags, around the trees. Three crashes and it’s over.",
    keys: "Space pushes off. A and D lean, W tucks for speed, S digs in. Spin in the air.",
    thumbs:
      "Push off, then lean with your left thumb. Up tucks for speed, down digs in. Spin in the air.",
    pads: "stick",
    begin: () => import("./tray").then((m) => m.traying),
  },
  birds: {
    id: "birds",
    name: "Early birds",
    line: "Birding in Muir Woods. Seven kinds, if you stand still.",
    sign: "Quiet, please",
    label: "Borrow the binoculars",
    start: [-1797, -215],
    see: [-1777, -219],
    goal: "Spot as many birds as you can. The words up top say which way it called from.",
    keys: "Mouse or WASD looks. Hold Space or click for the glasses, and keep the bird in the ring. Move slowly or it’s gone.",
    thumbs:
      "Drag to look. Hold the button for the glasses, and keep the bird in the ring. Move slowly or it’s gone.",
    pads: "stick",
    mouse: true,
    begin: () => import("./birds").then((m) => m.birding),
  },
  safari: {
    id: "safari",
    name: "Photo safari",
    line: "Twelve pictures on Curtis Prairie, and a picky magazine.",
    sign: "Film: 12",
    label: "Start a photo safari",
    start: [-2600, 790],
    see: [-2600, 820],
    goal: "Fill the roll. Big, centered pictures of rare animals are worth most, and so is whatever the magazine wants.",
    keys: "Mouse or WASD looks. Hold Space or click to zoom in, and let go to take the picture. Green corners mean they’re just the right size.",
    thumbs:
      "Drag to look. Hold the button to zoom in, and let go to take the picture. Green corners mean they’re just the right size.",
    pads: "stick",
    mouse: true,
    room: "prairie",
    spot: STAND,
    begin: () => import("./safari").then((m) => m.safari),
  },
  feed: {
    id: "feed",
    name: "The feeding train",
    line: "Twice round Henry Vilas Zoo with four buckets.",
    sign: "Hungry animals ahead",
    label: "Work the feeding train",
    start: [-2012, 806],
    see: [-2012, 830],
    goal: "Throw everybody the food they’re asking for before the train is past.",
    keys: "Mouse or WASD aims the ring. Space or click throws. 1 to 4 picks the bucket, or E for the next one. The color over their heads is what they want.",
    thumbs:
      "Drag or use the pad to aim the ring. Tap a bucket, then Throw. The color over their heads is what they want.",
    pads: "stick",
    mouse: true,
    room: "zoo",
    spot: [-31, 0, -13],
    begin: () => import("./feed").then((m) => m.feeding),
  },
  climb: {
    id: "climb",
    name: "Mt. Mendota",
    line: "The climbing wall at the Bakke. Ring the bell, then try a harder one.",
    sign: "Belay’s free",
    label: "Climb Mt. Mendota",
    start: [-2985, -284],
    see: [-3000, -298],
    goal: "Climb until you’ve come off three times.",
    keys: "Lean with WASD to pick a hold. Hold Space to coil up for the bright one, and let go in the green. Miss and it costs you grip. Green holds are a rest, and E chalks up there. Orange ones come off.",
    thumbs:
      "Lean with your left thumb to pick a hold. Hold the button to coil up for the bright one, and let go in the green. Miss and it costs you grip. Green holds are a rest, so chalk up there. Orange ones come off.",
    pads: "stick",
    begin: () => import("./climb").then((m) => m.mendota),
  },
  crew: {
    id: "crew",
    name: "Crew at dawn",
    line: "Stroke seat of an eight off Porter Boathouse. Three races.",
    sign: "Eights go out at six",
    label: "Row with the crew",
    start: [-2304, -431],
    see: [-2304, -470],
    goal: "Win the heat, the semifinal and the final.",
    keys: "Hold Space as the bar turns green to put the blades in, and let go as it turns green again. W rows harder and costs wind. A and D steer.",
    thumbs:
      "Hold as the bar turns green to put the blades in, and let go as it turns green again. Push up to row harder, which costs wind. Side to side steers.",
    pads: "stick",
    wet: true,
    begin: () => import("./crew").then((m) => m.eights),
  },
  kohl: {
    id: "kohl",
    name: "Tip-off at the Kohl",
    line: "One on one on the real floor, with the student section up.",
    sign: "Doors at six",
    label: "Play at the Kohl Center",
    start: [-1030, 515.6],
    see: [-1030, 530],
    goal: "Outscore yourself: one on one, then five racks from deep.",
    keys: "WASD moves. Hold Space or click to jump, let go at the top. E is a quick step.",
    thumbs:
      "Left thumb moves. Hold Shoot, let go at the top. Step shakes him off.",
    pads: "stick",
    room: "kohl",
    spot: [0, 0.07, 24.78],
    begin: () => import("./court").then((m) => m.pickup),
  },
  barn: {
    id: "barn",
    name: "Volleyball in the Barn",
    line: "Two on two under the Field House balcony.",
    sign: "Serve’s up",
    label: "Play at the Field House",
    start: [-2289.4, 672],
    see: [-2300, 672],
    goal: "First to five wins it.",
    keys: "WASD moves, though your feet help. Space digs or sets as the bar turns green, jumps to spike, and blocks at the net. A and D aim, E tips it short.",
    thumbs:
      "Left thumb moves and aims, though your feet help. Tap as the bar turns green to dig, set and spike. Push up and tap to block.",
    pads: "stick",
    room: "field-house",
    spot: [0, 0.08, 3],
    begin: () => import("./sand").then((m) => m.volley),
  },
  scoop: {
    id: "scoop",
    name: "The scoop line",
    line: "Work the counter at Babcock. The line is out the door.",
    sign: "Help wanted",
    label: "Work the scoop line",
    start: [-2406, -35],
    see: [-2406, -20],
    goal: "Match the cone they want before they give up. Three walk out and you’re done.",
    keys: "WASD picks a tub. Space adds a scoop, from the bottom up. E hands it over.",
    thumbs:
      "Left thumb picks a tub. Scoop from the bottom up, just as it’s shown, then hand it over.",
    pads: "stick",
    room: "babcock",
    begin: () => import("./cone").then((m) => m.scooping),
  },
  vault: {
    id: "vault",
    name: "Free run",
    line: "Parkour, on nine courses. One goes up Van Hise by the outside.",
    sign: "Mind the gaps",
    label: "Start a free run",
    start: [-318, -6],
    see: [-340, -9],
    goal: "Reach the end before the clock does. Every checkpoint adds time, and it starts when you do.",
    keys: "WASD runs. Space jumps, kicks off walls and lets go of bars. E slides on the ground, flips in the air, and rolls out of a long drop. Keep moving and flow makes you faster.",
    thumbs:
      "Left thumb runs. Jump also kicks off walls and lets go of bars. The other key slides, flips, and rolls out of a long drop. Keep moving and flow makes you faster.",
    pads: "stick",
    lines: true,
    begin: () =>
      Promise.all([
        import("./vault"),
        // Its legs stop at whatever roof is under them.
        import("./tops").then((m) => m.knowTops()).catch(() => {}),
      ]).then(([m]) => m.freerun),
  },
  dig: {
    id: "dig",
    name: "Bone dig",
    line: "Something old is in the sand at the Geology Museum.",
    sign: "Mind the bones",
    label: "Dig for bones",
    start: [-1764.4, 446],
    see: [-1780, 446],
    goal: "Uncover whole bones before the time runs out.",
    keys: "WASD moves. Hold Space to brush sand away. E is the hammer: it breaks rock, and bone too.",
    thumbs:
      "Left thumb moves. Hold Brush to clear the sand. The hammer breaks rock, and bone too.",
    pads: "stick",
    room: "geology",
    begin: () => import("./bones").then((m) => m.digging),
  },
  pool: {
    id: "pool",
    name: "Eight ball",
    line: "Pool on the house table at 237 Langdon.",
    sign: "House rules",
    label: "Play eight ball",
    start: HOUSE,
    see: [-900, -200],
    goal: "Sink all of yours, then the eight.",
    keys: "A and D aim, slowly at first. Hold Space, and let go when the bar’s as hard as you want it.",
    thumbs:
      "The pad aims, slowly at first. Hold the button, and let go when the bar’s as hard as you want it.",
    pads: "stick",
    room: "chapter",
    tucked: true,
    begin: () => import("./pool").then((m) => m.eightBall),
  },
  pong: {
    id: "pong",
    name: "Ping pong",
    line: "Winner stays on, in the corner at 237 Langdon.",
    sign: "House rules",
    label: "Play ping pong",
    start: HOUSE,
    see: [-900, -200],
    goal: "First to seven, win by two. Pick your shot, and get them out of position.",
    keys: "The bat follows by itself. Space swings as the bar turns green. A and D aim, W hits harder, S drops it short.",
    thumbs:
      "The bat follows by itself. Swing as the bar turns green. Lean to aim, push up to hit harder, pull down to drop it short.",
    pads: "stick",
    room: "chapter",
    tucked: true,
    begin: () => import("./pong").then((m) => m.pingPong),
  },
  chess: {
    id: "chess",
    name: "Chess",
    line: "Marcus has the board out. Marcus always has the board out.",
    sign: "House rules",
    label: "Play chess",
    start: HOUSE,
    see: [-900, -200],
    goal: "Checkmate whoever’s across from you. They get better every level.",
    keys: "WASD moves around the board. Space picks up and puts down, and E puts it back. Green dots are where it can go, and red ones take something.",
    thumbs:
      "The pad moves around the board. Tap to pick up and put down. Green dots are where it can go, and red ones take something.",
    pads: "stick",
    room: "chapter",
    tucked: true,
    begin: () => import("./tables").then((m) => m.chessTable),
  },
  checkers: {
    id: "checkers",
    name: "Checkers",
    line: "The same board, and a different kind of trouble.",
    sign: "House rules",
    label: "Play checkers",
    start: HOUSE,
    see: [-900, -200],
    goal: "Take everything they have. If you can jump, you have to.",
    keys: "WASD moves around the board. Space picks up and puts down, and E puts it back. Green dots are where it can go, and red ones take something.",
    thumbs:
      "The pad moves around the board. Tap to pick up and put down. Green dots are where it can go, and red ones take something.",
    pads: "stick",
    room: "chapter",
    tucked: true,
    begin: () => import("./tables").then((m) => m.checkerTable),
  },
  four: {
    id: "four",
    name: "Four in a row",
    line: "Seven columns, and one diagonal you didn’t see.",
    sign: "House rules",
    label: "Play four in a row",
    start: HOUSE,
    see: [-900, -200],
    goal: "Line up four before they do.",
    keys: "A and D pick a column, and Space drops one in.",
    thumbs: "The pad picks a column. Tap to drop one in.",
    pads: "stick",
    room: "chapter",
    tucked: true,
    begin: () => import("./tables").then((m) => m.fourTable),
  },
}
export const pastimes: Record<SportId, Pastime> = {
  ...plain,
  ...(Object.fromEntries(
    originalIds.map((id) => [id, { pads: "stick", ...originals[id], id }]),
  ) as unknown as Record<OriginalId, Pastime>),
}
// Two that need no sign and no start: under the water, or a line in it, from
// wherever somebody happens to be. They end by carrying on from there.
export type Handy = "plunge" | "cast"
export type Playing = SportId | Handy
export type Spec = Omit<Pastime, "id"> & { id: Playing }
const loose = { start: [0, 0] as P2, see: [0, 0] as P2, sign: "", loose: true }
const handy: Record<Handy, Spec> = {
  plunge: {
    ...loose,
    id: "plunge",
    name: "Under",
    line: "Anywhere there is lake.",
    label: "Dive",
    goal: "Bring something up before your breath runs out.",
    keys: "W swims, A and D turn, Space goes up, E goes down. Hold still beside something to dig it out. Come up anywhere.",
    thumbs:
      "The pad swims and turns. Up and Down do what they say. Hold still beside something to dig it out. Come up anywhere.",
    pads: "stick",
    wet: true,
    begin: () => import("./plunge").then((m) => m.plunge),
  },
  cast: {
    ...loose,
    id: "cast",
    name: "Fishing",
    line: "From any bank, pier or boat.",
    label: "Fish here",
    goal: "Hold to wind up, let go to cast, and strike when the float goes under.",
    keys: "A and D aim. Hold Space and let go to cast. Tap Space when the float goes right under, then hold it to reel and ease off when the bar gets high.",
    thumbs:
      "The pad aims. Hold Cast and let go. Tap it when the float goes right under, then hold it to reel and ease off when the bar gets high.",
    pads: "stick",
    wet: true,
    begin: () => import("./cast").then((m) => m.cast),
  },
}
export const specOf = (id: Playing): Spec =>
  id === "plunge" || id === "cast" ? handy[id] : pastimes[id]
export const isSport = (id: string): id is SportId => id in pastimes
