import type { Field, P2, Pads, Sport } from "./play"

// The sports played out in the city: where each one is, what it is called on
// the map, and how it is worked. The games themselves are only fetched when
// somebody starts one.
export type SportId =
  "kicks" | "hoops" | "rally" | "swim" | "skate" | "tray" | "birds"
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
  // Needs open water.
  wet?: boolean
  begin(): Promise<(w: Field) => Sport>
}
export const pastimes: Record<SportId, Pastime> = {
  kicks: {
    id: "kicks",
    name: "Spot kicks",
    line: "Penalties and free kicks. The keeper learns.",
    sign: "Three misses and you’re done",
    label: "Take a penalty",
    start: [-2669, -258],
    see: [-2689, -264],
    goal: "Score as many as you can before three misses.",
    keys: "Mouse or WASD aims. Hold Space or click for power, let go in the green. Steer while you hold to bend it.",
    thumbs:
      "Drag or use the pad to aim. Hold the button, let go in the green. Steer while you hold to bend it.",
    pads: "stick",
    mouse: true,
    begin: () => import("./pitch").then((m) => m.spotKicks),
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
    goal: "Win points. Lose three and you’re off the court.",
    keys: "WASD moves. Space or click swings as it reaches you, and wherever you lean is where it goes. E lobs.",
    thumbs:
      "Left thumb moves. Swing as it reaches you. Wherever you lean is where it goes.",
    pads: "stick",
    begin: () => import("./rally").then((m) => m.rally),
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
    keys: "W strides, A and D steer, S stops. Hold Space and let go to jump, then steer to spin. E digs an edge for tight turns.",
    thumbs:
      "Push up to stride, steer side to side. Hold Jump and let go, then steer to spin. Edge turns tighter.",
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
}
export const isSport = (id: string): id is SportId => id in pastimes
