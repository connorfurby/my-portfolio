import type { Field, P2, Pads, Sport } from "./play"

// The sports played out in the city: where each one is, what it is called on
// the map, and how it is worked. The games themselves are only fetched when
// somebody starts one.
export type SportId = "kicks" | "hoops"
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
}
export const isSport = (id: string): id is SportId => id in pastimes
