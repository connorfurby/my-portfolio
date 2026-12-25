import type { CraftId, Spec } from "./vessel"

// Everything on the lake, in the air and on the rails: what it's called, how it
// is worked with keys or with thumbs, and what there is to do in it.
export const fleet: Record<CraftId, Spec> = {
  jetski: {
    id: "jetski",
    name: "Jet ski",
    line: "Buoys, ramps, and a lot of spray",
    keys: "W to go, A and D to steer, Shift to boost. It only turns with the throttle on. In the air, W and S flip, A and D roll, and Shift lets the legs fly.",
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
    keys: "A and D to edge. Press Space right at the top of the wake. In the air, A and D spin, W and S flip, Shift grabs, a different one each way you’re leaning.",
    thumbs:
      "The pad edges you side to side. Tap Pop right at the top of the wake. In the air, the pad spins and flips, and Grab grabs.",
    pad: "xy",
    right: [
      { k: " ", name: "Pop", big: true },
      { k: "shift", name: "Grab" },
    ],
    unit: "points",
    modes: [
      ["", "The set", "A hundred seconds, nine kickers and rails"],
      ["free", "Just ride", "No clock. The boat has all day"],
    ],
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
    modes: [
      ["", "Slalom course", "Three misses and you’re done"],
      ["free", "Open water", "No buoys, no clock, a good long rope"],
    ],
    zoom: 0.4,
    wet: true,
  },
  surf: {
    id: "surf",
    name: "Wakesurf",
    line: "One wave that never breaks, and no rope",
    keys: "Steer onto the wave and press Space to let go of the rope. A and D carve, W leans forward, S leans back. Tap Space to pump along the face, or right at the lip to take off. Shift spins the board, and grabs in the air.",
    thumbs:
      "Steer onto the wave and tap Pump to let go of the rope. The pad carves, up leans forward. Pump along the face, or right at the lip to take off. Spin turns the board, and grabs in the air.",
    pad: "xy",
    right: [
      { k: " ", name: "Pump", big: true },
      { k: "shift", name: "Spin" },
    ],
    unit: "points",
    modes: [
      ["", "The set", "A hundred seconds on one wave"],
      ["free", "Just ride", "As long as you can stay on it"],
    ],
    zoom: 0.4,
    wet: true,
  },
  scuba: {
    id: "scuba",
    name: "Scuba diving",
    line: "What went down in Lake Mendota, and stayed",
    keys: "W to swim, A and D to turn, Space up, C down, Shift kicks harder and uses more air. F is the lamp. Swim up to things to pick them up, hold still by the big ones to dig, and keep an animal in front of you to log it. Get it all back to the boat.",
    thumbs:
      "The pad swims and turns. Up and Down do what they say. Swim up to things to pick them up, hold still by the big ones to dig, and keep an animal in front of you to log it. Get it all back to the boat.",
    pad: "xy",
    right: [
      { k: "c", name: "Down", big: true },
      { k: " ", name: "Up", big: true },
      { k: "shift", name: "Kick" },
      { k: "f", name: "Lamp" },
    ],
    unit: "points",
    modes: [
      [
        "",
        "Treasure dive",
        "Five minutes, one tank, three jobs, and whatever’s down there",
      ],
      ["free", "Just look around", "All the air you want"],
    ],
    zoom: 0.8,
    wet: true,
  },
  angle: {
    id: "angle",
    name: "Fishing",
    line: "Twenty-two kinds of fish, five baits, and one very big muskie",
    keys: "A and D turn, and E changes the bait. Aim for the splashes. Hold Space to wind up, let go to cast. Hold it to twitch the lure in. When the float goes right under, press Space. Then hold to reel, ease off when it runs, and lean against it with A and D.",
    thumbs:
      "The pad turns you. Hold Cast to wind up, let go to cast. When the float goes right under, tap it. Then hold to reel, ease off when it runs, and lean against it with the pad.",
    pad: "x",
    right: [
      { k: " ", name: "Cast", big: true },
      { k: "e", name: "Bait" },
    ],
    unit: "points",
    modes: [
      ["pier", "Off the pier", "Three minutes. Panfish, mostly"],
      ["boat", "Out in the deep", "Three minutes, where the big ones are"],
      ["bay-free", "University Bay", "No clock. Bring a sandwich"],
    ],
    zoom: 0.9,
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
