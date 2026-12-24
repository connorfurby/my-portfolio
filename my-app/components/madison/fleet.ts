import type { CraftId, Spec } from "./vessel"

// Everything on the lake, in the air and on the rails: what it's called, how it
// is worked with keys or with thumbs, and what there is to do in it.
export const fleet: Record<CraftId, Spec> = {
  jetski: {
    id: "jetski",
    name: "Jet ski",
    line: "Buoys, ramps, and a lot of spray",
    keys: "W to go, A and D to steer, Shift to boost. It only turns with the throttle on. In the air, W and S flip and A and D roll.",
    thumbs:
      "Left thumb steers, Go goes. It only turns with the throttle on. In the air, the pad flips and rolls it.",
    pad: "xy",
    right: [
      { k: "go", name: "Go", big: true },
      { k: "shift", name: "Boost" },
      { k: "s", name: "Slow" },
    ],
    unit: "points",
    modes: [
      ["run", "Buoy run", "Sixteen gates off the Terrace"],
      ["far", "The long way", "Out past Picnic Point and back"],
      ["free", "Trick session", "Ninety seconds and fourteen ramps"],
    ],
    zoom: 0.4,
    wet: true,
  },
  wake: {
    id: "wake",
    name: "Wakeboard",
    line: "Dig in, load up, and go off the wake",
    keys: "A and D to edge. Press Space right at the top of the wake. In the air, A and D spin, W and S flip, Shift grabs.",
    thumbs:
      "The pad edges you side to side. Tap Pop right at the top of the wake. In the air, the pad spins and flips, and Grab grabs.",
    pad: "xy",
    right: [
      { k: " ", name: "Pop", big: true },
      { k: "shift", name: "Grab" },
    ],
    unit: "points",
    zoom: 0.4,
    wet: true,
  },
  ski: {
    id: "ski",
    name: "Water ski",
    line: "Six buoys, and the boat never slows down",
    keys: "A and D to lean. Go through the gate, then round the outside of every buoy. The boat speeds up each pass, then the rope gets shorter.",
    thumbs:
      "The pad leans you side to side. Go through the gate, then round the outside of every buoy. It gets faster, then the rope gets shorter.",
    pad: "x",
    right: [],
    unit: "buoys",
    zoom: 0.4,
    wet: true,
  },
  kayak: {
    id: "kayak",
    name: "Kayak",
    line: "Quietly, along the Lakeshore",
    keys: "A and D are the two blades. Take turns, each stroke as the last glide fades. S to brake. Drift up on the wildlife, or it leaves.",
    thumbs:
      "One blade under each thumb. Take turns, each stroke as the last glide fades. Drift up on the wildlife, or it leaves.",
    pad: "",
    left: [{ k: "a", name: "Left", big: true }],
    right: [
      { k: "d", name: "Right", big: true },
      { k: "s", name: "Brake" },
    ],
    unit: "points",
    zoom: 0.8,
    wet: true,
  },
  windsurf: {
    id: "windsurf",
    name: "Windsurf",
    line: "Hold on tight and lean out",
    keys: "A and D to carve, W to pull the sail in, S to let it out. Shift leans out against a gust. Space jumps. Turn with the wind behind you.",
    thumbs:
      "The pad carves. Pull powers the sail, and Lean holds it down in a gust. Tap Jump once you’re moving.",
    pad: "xy",
    right: [
      { k: "go", name: "Pull", big: true },
      { k: "shift", name: "Lean" },
      { k: " ", name: "Jump" },
    ],
    unit: "points",
    zoom: 0.45,
    wet: true,
  },
  sail: {
    id: "sail",
    name: "Sailing",
    line: "Four boats, one lap, and whatever wind there is",
    keys: "A and D for the tiller. W pulls the sail in, S lets it out, and somebody minds it if you don’t. Space leans out. No boat sails straight at the wind, so zigzag.",
    thumbs:
      "The pad is the tiller. In and Out work the sail, and somebody minds it if you don’t. No boat sails straight at the wind, so zigzag.",
    pad: "x",
    right: [
      { k: "w", name: "In", big: true },
      { k: "s", name: "Out" },
      { k: " ", name: "Lean" },
    ],
    unit: "points",
    zoom: 0.32,
    wet: true,
  },
  plane: {
    id: "plane",
    name: "Floatplane",
    line: "Off the lake and over the dome",
    keys: "Hold Shift for power until it lifts, then W climbs, S dives, A and D bank. C eases the power off. Space drops the mail.",
    thumbs:
      "Hold Faster until it lifts. Then the pad flies it: up climbs, down dives. Level out and slow down to land on the lake.",
    pad: "xy",
    right: [
      { k: "shift", name: "Faster", big: true },
      { k: "c", name: "Slower" },
      { k: " ", name: "Drop" },
    ],
    unit: "points",
    modes: [
      ["rings", "Ring run", "Eighteen rings around the isthmus"],
      ["mail", "Air mail", "Eight targets, fourteen sacks"],
      ["free", "Just fly", "No rings, no mail, no hurry"],
    ],
    zoom: 0.22,
    tops: true,
    wet: true,
  },
  jet: {
    id: "jet",
    name: "Jet pack",
    line: "The rooftops, in order",
    keys: "Hold Space to burn, WASD to move and turn, Shift to dash. The tank fills up when you land on something.",
    thumbs:
      "Hold Fly to burn, the pad moves and turns, Dash dashes. The tank fills up when you land on something.",
    pad: "xy",
    right: [
      { k: " ", name: "Fly", big: true },
      { k: "shift", name: "Dash" },
    ],
    unit: "points",
    modes: [
      ["mail", "Campus rooftops", "Memorial Library to Camp Randall"],
      ["dome", "To the dome", "Up State Street without touching it"],
      ["free", "Just fly", "Anywhere, for as long as you like"],
    ],
    zoom: 0.6,
    tops: true,
  },
  train: {
    id: "train",
    name: "The Last Train",
    line: "Eight stations Madison never got around to building",
    keys: "W for power, S to brake. The lights on the track say when: green is fine, red is late. They end where the nose should. Space for the horn, C to change the view.",
    thumbs:
      "Hold Go, and Brake for the stations. The lights on the track say when: green is fine, red is late. They end where the nose should.",
    pad: "",
    left: [
      { k: "stop", name: "Brake", big: true },
      { k: "c", name: "View" },
    ],
    right: [
      { k: "go", name: "Go", big: true },
      { k: " ", name: "Horn" },
    ],
    unit: "points",
    modes: [
      ["short", "Rush hour", "Four stops, Capitol Square to The Bakke"],
      ["loop", "The whole loop", "All eight, and back where you started"],
    ],
    zoom: 0.3,
    tops: true,
  },
}
export const crafts = Object.keys(fleet) as CraftId[]
