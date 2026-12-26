import type { Entry } from "./originals"

// Real sports, played by their real rules or near enough. The same kind of entry as
// the odd games in originals.ts, which takes these in, so the map, Explore, levels,
// controls and trophies all know about them already.
export type ContestId =
  // Track and field.
  | "hurdles"
  | "relay"
  | "longjump"
  | "highjump"
  | "polevault"
  | "throws"
  | "marathon"
const steps = "A, then D, then A: a step each time the bar is in the green.",
  taps = "Left, right, left: a step each time the bar is in the green.",
  feet = "A=Left foot|D=Right foot"
export const contests: Record<ContestId, Entry> = {
  hurdles: {
    name: "Sprints and hurdles",
    line: "A hundred flat, then 110 with ten things in the way, then a final.",
    sign: "Track meet today",
    label: "Run the sprints",
    start: [-2664, -218],
    see: [-2690, -228],
    goal: "Get to the line first, three times.",
    keys: steps + " Space goes over a hurdle, about two strides out.",
    thumbs:
      taps + " The small button goes over a hurdle, about two strides out.",
    rows: feet + "|Space=Hurdle",
    pads: "sides",
    left: "Left",
    dept: "ball",
    stars: [110, 180, 240],
    mark: ["Quick feet", "Score 240 in the sprints", 240],
    begin: () => import("./track").then((m) => m.sprinting),
  },
  relay: {
    name: "The relay",
    line: "Four legs, one baton, and three chances to drop it.",
    sign: "Do not cross while they’re running",
    label: "Run the relay",
    start: [-2690, -218],
    see: [-2690, -240],
    goal: "Carry the baton round and hand it over cleanly.",
    keys: steps + " Space sends the next runner off when you’re close.",
    thumbs:
      taps + " The small button sends the next runner off when you’re close.",
    rows: feet + "|Space=Send the next one off",
    pads: "sides",
    left: "Left",
    dept: "ball",
    stars: [80, 150, 200],
    mark: ["Stick together", "Score 200 in the relay", 200],
    begin: () => import("./track").then((m) => m.relaying),
  },
  longjump: {
    name: "Long and triple jump",
    line: "Run at the sand as hard as you can. Three goes at each.",
    sign: "Rake the pit when you’re done",
    label: "Jump in the sand",
    start: [-2672, -238],
    see: [-2684, -246],
    goal: "Hit the board without going over it, and go a long way.",
    keys:
      steps +
      " Space jumps at the board, and again in the air to throw your legs out.",
    thumbs:
      taps +
      " The small button jumps at the board, and again in the air to throw your legs out.",
    rows: feet + "|Space=Jump, hop, step, then legs out",
    pads: "sides",
    left: "Left",
    dept: "ball",
    stars: [45, 80, 112],
    mark: ["Sand in everything", "Score 112 in the jumps", 112],
    begin: () => import("./track").then((m) => m.leaping),
  },
  highjump: {
    name: "High jump",
    line: "The bar goes up until you don’t.",
    sign: "Mats stay outside",
    label: "Clear the bar",
    start: [-2680, -238],
    see: [-2688, -246],
    goal: "Clear as many heights as you can. Three misses in a row and you’re out.",
    keys: steps + " Space jumps, and Space again arches over in the green.",
    thumbs:
      taps + " The small button jumps, and again arches over in the green.",
    rows: feet + "|Space=Jump, then arch",
    pads: "sides",
    left: "Left",
    dept: "ball",
    stars: [65, 110, 145],
    fixed: true,
    mark: ["Over the top", "Score 145 in the high jump", 145],
    begin: () => import("./track").then((m) => m.highJumping),
  },
  polevault: {
    name: "Pole vault",
    line: "Somebody handed you a fifteen-foot stick and pointed at the sky.",
    sign: "Wind from the lake, 5 mph",
    label: "Take the pole",
    start: [-2694, -238],
    see: [-2688, -246],
    goal: "Clear as many heights as you can. Three misses in a row and you’re out.",
    keys: steps + " Space plants the pole, and Space again lets go at the top.",
    thumbs:
      taps + " The small button plants the pole, and again lets go at the top.",
    rows: feet + "|Space=Plant it, then let go",
    pads: "sides",
    left: "Left",
    dept: "ball",
    stars: [75, 120, 150],
    fixed: true,
    mark: ["Carry a big stick", "Score 150 in the pole vault", 150],
    begin: () => import("./track").then((m) => m.vaulting),
  },
  throws: {
    name: "Shot, discus, javelin",
    line: "Three heavy or pointy things, two throws each.",
    sign: "Look both ways. Seriously",
    label: "Throw something",
    start: [-2736, -238],
    see: [-2726, -254],
    goal: "Throw each of them as far as it will go, inside the lines.",
    keys: "Shot: D in the green, then D again for height. Discus: A and D spin you up, Space lets go. Javelin: A and D run, Space before the line, Space again for height.",
    thumbs:
      "Shot: the big button in the green, then again for height. Discus: left and right spin you up, the small button lets go. Javelin: left and right run, the small button before the line, then again for height.",
    rows: "A D=Spin up, or run|D=Push the shot|Space=Let go",
    pads: "sides",
    left: "Left",
    dept: "ball",
    stars: [170, 235, 285],
    fixed: true,
    mark: ["Heave", "Score 285 in the throws", 285],
    begin: () => import("./track").then((m) => m.throwing),
  },
  marathon: {
    name: "The city marathon",
    line: "The last mile of twenty-six, from State Street to Camp Randall.",
    sign: "Road closed for runners",
    label: "Run the last mile",
    start: [-634, 8],
    see: [-700, 4],
    goal: "Pass everybody you can, and have something left for the finish.",
    keys: "W and S set your pace, A and D move across the road. Shift kicks. Tuck in behind somebody to save your legs, and grab the cups.",
    thumbs:
      "Push up to go faster, sideways to move across. Hold the button to kick. Tuck in behind somebody to save your legs, and grab the cups.",
    rows: "W S=Faster, slower|A D=Move across|Space or Shift=Kick",
    dept: "ball",
    stars: [90, 170, 260],
    mark: ["Twenty-six point two", "Score 260 in the marathon", 260],
    begin: () => import("./marathon").then((m) => m.running),
  },
}
