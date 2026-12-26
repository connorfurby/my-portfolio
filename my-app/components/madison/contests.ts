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
  // Two sides and a ball.
  | "soccer"
  | "fieldhockey"
  | "lacrosse"
  | "broomball"
  | "waterpolo"
  | "ultimate"
  | "rugby"
  // Aim, and get close.
  | "archery"
  | "axes"
  | "darts"
  | "bocce"
  | "shuffleboard"
  | "horseshoes"
  // Rackets, and one without.
  | "pickleball"
  | "badminton"
  | "squash"
  | "spikeball"
  // One against one, more or less.
  | "boxing"
  | "fencing"
  | "joust"
  | "sumo"
  | "wrestling"
  | "tug"
  | "logroll"
const steps = "A, then D, then A: a step each time the bar is in the green.",
  taps = "Left, right, left: a step each time the bar is in the green.",
  feet = "A=Left foot|D=Right foot",
  team = "W A S D=Run|Shift=Sprint|",
  shoot = team + "Space=Hold to shoot, or tackle|E=Pass, or switch",
  versus: Pick<Entry, "versus" | "dept" | "stars"> = {
    versus: true,
    dept: "ball",
    stars: [20, 60, 84],
  },
  sight = "Mouse=Aim|W A S D=Aim, slowly|",
  bat = "W A S D=Aim, and move when it’s theirs|Space=Hit it|E=",
  meets =
    "You run to it by yourself. Press Space as the ring closes, and hold a direction to aim. ",
  meetsToo =
    "You run to it by yourself. Press the big button as the ring closes, and hold the pad to aim. ",
  roll =
    "A D=Pick a line|Mouse=Pick a line|Space=Hold for how hard, then let go",
  rolls =
    "A and D pick a line. Hold Space and let go when the bar’s in the green: it goes up, then back down.",
  rollsToo =
    "The pad picks a line. Hold the button and let go when the bar’s in the green: it goes up, then back down.",
  how =
    "WASD runs, Shift sprints. With the ball, hold Space to shoot and press E to pass the way you’re pushing. Without it, Space tackles and E switches who you are.",
  touch =
    "The pad runs. With the ball, hold the big button to shoot and tap the small one to pass the way you’re pushing. Without it, the big one tackles and the small one switches who you are."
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
  soccer: {
    name: "Five-a-side soccer",
    line: "A whole match on the rec fields, in front of Dejope.",
    sign: "Next match when this one’s done",
    label: "Kick off",
    start: [-2738, -238],
    see: [-2738, -256],
    goal: "Score more than they do in two short halves.",
    keys: how,
    thumbs: touch,
    rows: shoot,
    ...versus,
    mark: ["Clean sheet club", "Win a soccer match by four", 100],
    begin: () => import("./squad").then((m) => m.soccer),
  },
  fieldhockey: {
    name: "Field hockey",
    line: "Flat side of the stick only. The umpire is watching.",
    sign: "Mind your shins",
    label: "Push back",
    start: [-2646, -238],
    see: [-2646, -256],
    goal: "Score more than they do in two short halves.",
    keys: how,
    thumbs: touch,
    rows: shoot,
    ...versus,
    mark: ["Flat side only", "Win a field hockey match by four", 100],
    begin: () => import("./squad").then((m) => m.fieldHockey),
  },
  lacrosse: {
    name: "Lacrosse",
    line: "A net on a stick, and you can go round behind the goal.",
    sign: "Helmets by the bench",
    label: "Face off",
    start: [-2746, -170],
    see: [-2746, -153],
    goal: "Score more than they do in two short halves.",
    keys: how,
    thumbs: touch,
    rows: shoot,
    ...versus,
    mark: ["Cradle to grave", "Win a lacrosse match by four", 100],
    begin: () => import("./squad").then((m) => m.lacrosse),
  },
  broomball: {
    name: "Broomball",
    line: "Sneakers, a broom, a ball, and a frozen lake.",
    sign: "No skates",
    label: "Get a broom",
    start: [-1290, -262],
    see: [-1290, -330],
    goal: "Score more than they do. Nobody can stop, so start turning early.",
    keys: how,
    thumbs: touch,
    rows: shoot,
    ...versus,
    snowy: true,
    mark: ["Clean sweep", "Win at broomball by four", 100],
    begin: () => import("./squad").then((m) => m.broomball),
  },
  waterpolo: {
    name: "Water polo",
    line: "Off the Terrace, out where nobody can touch the bottom.",
    sign: "Seven a side, or five if it’s cold",
    label: "Jump in",
    start: [-1330, -262],
    see: [-1330, -330],
    goal: "Score more than they do in two short halves.",
    keys: how,
    thumbs: touch,
    rows: shoot,
    ...versus,
    wet: true,
    mark: ["Eggbeater", "Win at water polo by four", 100],
    begin: () => import("./squad").then((m) => m.waterPolo),
  },
  ultimate: {
    name: "Ultimate",
    line: "A disc, two end zones, and you can’t run with it.",
    sign: "Bring a light shirt and a dark one",
    label: "Pull",
    start: [2, -676],
    see: [20, -696],
    goal: "Catch it in the far end zone. Eight seconds to throw it, and don’t let it touch the ground.",
    keys: "Pick a receiver by pushing toward them, then Space or E throws. When it’s in the air you’re whoever it’s going to, so run under it. Without it, WASD runs and E switches.",
    thumbs:
      "Push toward somebody and tap to throw. When it’s in the air you’re whoever it’s going to, so run under it. Without it, the pad runs and the small button switches.",
    rows:
      team + "Space or E=Throw it where you’re pushing|E=Switch, without it",
    ...versus,
    mark: ["Spirit of the game", "Win at ultimate by four", 100],
    begin: () => import("./squad").then((m) => m.ultimate),
  },
  rugby: {
    name: "Rugby sevens",
    line: "Run forwards, throw backwards, on the field at Camp Randall.",
    sign: "No pads. No, really",
    label: "Kick off",
    start: [-2302, 500],
    see: [-2322, 519],
    goal: "Carry it over their line. Six tackles and it’s theirs.",
    keys: "WASD runs, Shift sprints. Space fends somebody off if you time it, and E throws it backwards. Without it, Space tackles and E switches who you are.",
    thumbs:
      "The pad runs. The big button fends somebody off if you time it, and the small one throws it backwards. Without it, the big one tackles and the small one switches who you are.",
    rows: team + "Space=Fend off, or tackle|E=Throw it back, or switch",
    ...versus,
    mark: ["Over the line", "Win at rugby by four tries", 100],
    begin: () => import("./squad").then((m) => m.rugby),
  },
  archery: {
    name: "Archery",
    line: "Four distances, three arrows at each, and a flag to read.",
    sign: "Range is live",
    label: "Pick up the bow",
    start: [-2781, -230],
    see: [-2768, -238],
    goal: "Score as many as you can out of 120.",
    keys: "Aim with the mouse or WASD. Hold Space to draw, wait for the sight to settle, and let go before your arms shake. Aim off for the wind.",
    thumbs:
      "Drag or use the pad to aim. Hold the button to draw, wait for the sight to settle, and let go before your arms shake. Aim off for the wind.",
    rows: sight + "Space=Hold to draw, let go to shoot",
    mouse: true,
    dept: "ball",
    stars: [55, 80, 98],
    mark: ["Robin who", "Score 98 at archery", 98],
    begin: () => import("./bullseye").then((m) => m.archery),
  },
  axes: {
    name: "Axe throwing",
    line: "Wood, a painted target, and something heavy to put in it.",
    sign: "Closed toes only",
    label: "Throw some axes",
    start: [-1186, -44],
    see: [-1192, -52],
    goal: "Fifteen axes. Six for the middle, eight for the blue dots up top.",
    keys: "Aim with the mouse or WASD. Hold Space to wind up, and let go in the green so it lands blade first.",
    thumbs:
      "Drag or use the pad to aim. Hold the button to wind up, and let go in the green so it lands blade first.",
    rows: sight + "Space=Hold to wind up, let go in the green",
    mouse: true,
    dept: "ball",
    stars: [30, 46, 62],
    mark: ["Lumber", "Score 62 throwing axes", 62],
    begin: () => import("./bullseye").then((m) => m.axes),
  },
  darts: {
    name: "Darts",
    line: "Twenties down to seventeens, then bulls. Hit the one that’s called.",
    sign: "Mind the board",
    label: "Play darts",
    start: [-1192, -28],
    see: [-1190, -24.5],
    goal: "Three darts at each number. The thin ring in the middle is worth the most.",
    keys: "Aim with the mouse or WASD at the number that’s circled. Hold Space until the sight settles, then let go.",
    thumbs:
      "Drag or use the pad to aim at the number that’s circled. Hold the button until the sight settles, then let go.",
    rows: sight + "Space=Hold to steady, let go to throw",
    mouse: true,
    dept: "ball",
    stars: [22, 40, 58],
    mark: ["On the oche", "Score 58 at darts", 58],
    begin: () => import("./bullseye").then((m) => m.darts),
  },
  bocce: {
    name: "Bocce",
    line: "Get nearer the little white one than they do.",
    sign: "Loser rakes",
    label: "Roll some bocce",
    start: [6, -684],
    see: [14, -690],
    goal: "Closest ball counts, and so does every other one of yours that beats theirs.",
    keys: rolls,
    thumbs: rollsToo,
    rows: roll,
    mouse: true,
    ...versus,
    mark: ["Pallino", "Win at bocce by six", 100],
    begin: () => import("./bowls").then((m) => m.bocce),
  },
  shuffleboard: {
    name: "Shuffleboard",
    line: "Slide it far enough, and not one inch further.",
    sign: "Shoes off the court",
    label: "Play shuffleboard",
    start: [-1217, -29],
    see: [-1210, -31.6],
    goal: "Land on the numbers. The dark strip at the back takes ten off.",
    keys: rolls,
    thumbs: rollsToo,
    rows: roll,
    mouse: true,
    ...versus,
    mark: ["All aboard", "Win at shuffleboard by forty", 100],
    begin: () => import("./bowls").then((m) => m.shuffleboard),
  },
  horseshoes: {
    name: "Horseshoes",
    line: "Forty feet, one stake, and the only sport where close counts.",
    sign: "Stand well back",
    label: "Pitch horseshoes",
    start: [-6, -668],
    see: [4, -674],
    goal: "Three for a ringer, two for a leaner, one for close. Yours and theirs cancel out.",
    keys: rolls,
    thumbs: rollsToo,
    rows: roll,
    mouse: true,
    ...versus,
    mark: ["Ringer", "Win at horseshoes by six", 100],
    begin: () => import("./bowls").then((m) => m.horseshoes),
  },
  pickleball: {
    name: "Pickleball",
    line: "Smaller than tennis, louder than tennis, and there’s a waiting list.",
    sign: "Open play",
    label: "Play pickleball",
    start: [12, -682],
    see: [22, -688],
    goal: "First to seven, win by two. It bounces once, or you take it out of the air at the line.",
    keys:
      meets +
      "E is a dink: soft, just over the net. When it’s hanging up there, the ring goes orange and you can smash it.",
    thumbs:
      meetsToo +
      "The small button is a dink: soft, just over the net. When it’s hanging up there, the ring goes orange and you can smash it.",
    rows: bat + "Dink it",
    ...versus,
    mark: ["Kitchen confidential", "Win at pickleball by six", 100],
    begin: () => import("./rackets").then((m) => m.pickleball),
  },
  badminton: {
    name: "Badminton",
    line: "It leaves the racket fast and arrives slow, and it can’t touch the ground.",
    sign: "Mind the net",
    label: "Play badminton",
    start: [-2698, -384],
    see: [-2692, -392],
    goal: "First to seven, win by two. No bounces.",
    keys:
      meets +
      "E drops it just over the net. When it’s short and high the ring goes orange: smash it.",
    thumbs:
      meetsToo +
      "The small button drops it just over the net. When it’s short and high the ring goes orange: smash it.",
    rows: bat + "Drop shot",
    ...versus,
    mark: ["Birdie", "Win at badminton by six", 100],
    begin: () => import("./rackets").then((m) => m.badminton),
  },
  squash: {
    name: "Squash",
    line: "Four walls, one of them glass, and nowhere to stand.",
    sign: "Please don’t tap the glass",
    label: "Play squash",
    start: [-2640, -244],
    see: [-2646, -252],
    goal: "First to five, win by two. Off the front wall, above the red, and one bounce at most.",
    keys:
      meets +
      "E is a drop shot that dies at the front. Up sends it higher and deeper.",
    thumbs:
      meetsToo +
      "The small button is a drop shot that dies at the front. Up sends it higher and deeper.",
    rows: bat + "Drop shot",
    ...versus,
    mark: ["In the glass", "Win at squash by four", 100],
    begin: () => import("./rackets").then((m) => m.squash),
  },
  spikeball: {
    name: "Spikeball",
    line: "Two on two around a tiny net, on every lawn on campus from April on.",
    sign: "Shoes optional",
    label: "Play spikeball",
    start: [10, -676],
    see: [16, -682],
    goal: "First to seven, win by two. Dig it, your teammate sets it, you put it away.",
    keys:
      meets +
      "The direction you hold is the way it leaves the net. E taps it short. A red ring shows where theirs is headed.",
    thumbs:
      meetsToo +
      "The direction you hold is the way it leaves the net. The small button taps it short. A red ring shows where theirs is headed.",
    rows: bat + "Tap it short",
    ...versus,
    mark: ["All the way round", "Win at spikeball by six", 100],
    begin: () => import("./roundnet").then((m) => m.spikeball),
  },
  boxing: {
    name: "Boxing",
    line: "Three rounds in a ring on the fifty. College boxing used to be a very big deal here.",
    sign: "Gloves are by the bucket",
    label: "Glove up",
    start: [-2314, 512],
    see: [-2322, 519],
    goal: "Land more than they do in three rounds, or end it early.",
    keys: "W and S move you in and out. Space jabs, and stepping in as you press throws the big right. Hold E to guard, and put it up just as theirs comes in to leave them wide open.",
    thumbs:
      "The pad moves you in and out. The big button jabs, and stepping in as you press throws the big right. Hold the small one to guard, right as theirs comes in to leave them wide open.",
    rows: "W S=In and out|Space=Jab|W + Space=Big right|E=Hold to guard",
    ...versus,
    mark: ["Sweet science", "Win a boxing match by knockout", 100],
    begin: () => import("./bouts").then((m) => m.boxing),
  },
  fencing: {
    name: "Fencing",
    line: "A strip outside the Red Gym, one long arm each, and five touches.",
    sign: "Masks down",
    label: "En garde",
    start: [-1174, -181],
    see: [-1179, -187],
    goal: "First to five touches.",
    keys: "W and S move you along the strip. Space thrusts, and stepping in as you press lunges further. Tap E as theirs arrives to parry it, then hit them back.",
    thumbs:
      "The pad moves you along the strip. The big button thrusts, and stepping in as you press lunges further. Tap the small one as theirs arrives to parry, then hit them back.",
    rows: "W S=Forward and back|Space=Thrust|W + Space=Lunge|E=Parry",
    ...versus,
    mark: ["Touché", "Win at fencing five to nothing", 100],
    begin: () => import("./bouts").then((m) => m.fencing),
  },
  joust: {
    name: "Paddleboard jousting",
    line: "Two boards off the Terrace, two padded poles, one dry person.",
    sign: "You will get wet",
    label: "Grab a board",
    start: [-1262, -262],
    see: [-1262, -345],
    goal: "First to put the other one in the lake three times.",
    keys: "W and S slide your board in and out. Space pokes, and moving in as you press is a big swing. Hold E to brace: right as theirs lands, and they’re the one wobbling.",
    thumbs:
      "The pad slides your board in and out. The big button pokes, and moving in as you press is a big swing. Hold the small one to brace, right as theirs lands.",
    rows: "W S=In and out|Space=Poke|W + Space=Big swing|E=Brace",
    ...versus,
    wet: true,
    mark: ["Dry socks", "Win a joust three to nothing", 100],
    begin: () => import("./bouts").then((m) => m.joust),
  },
  sumo: {
    name: "Sumo suits",
    line: "Two inflatable suits and one circle, on the lawn at James Madison Park.",
    sign: "Please remove your shoes",
    label: "Get in the suit",
    start: [-1, -676],
    see: [6, -682],
    goal: "Bump them out of the ring, or over, three times.",
    keys: "Move with WASD. Hold Space to load up and let go to launch yourself. Hold E to brace when they’re about to do it to you.",
    thumbs:
      "Move with the pad. Hold the big button to load up and let go to launch yourself. Hold the small one to brace when they’re about to do it to you.",
    rows: "W A S D=Waddle|Space=Hold to load up, let go to launch|E=Brace",
    ...versus,
    mark: ["Immovable object", "Win at sumo suits three to nothing", 100],
    begin: () => import("./shoves").then((m) => m.sumo),
  },
  wrestling: {
    name: "Wrestling",
    line: "Takedowns, near falls and escapes, on a mat at midfield.",
    sign: "Trim your nails",
    label: "Step on the mat",
    start: [-2314, 526],
    see: [-2322, 519],
    goal: "Be ahead after three periods, or pin them.",
    keys: "On your feet, press Space to shoot when the green mark shows and E to sprawl on the red one. On top, lean with A and D to stay on them. Underneath, go left, right, left to get out.",
    thumbs:
      "On your feet, press the big button to shoot when the green mark shows and the small one to sprawl on the red one. On top, lean with the pad to stay on them. Underneath, go left, right, left to get out.",
    rows: "Space=Shoot, on green|E=Sprawl, on red|A D=Lean, or fight out",
    ...versus,
    mark: ["Fall", "Pin somebody", 100],
    begin: () => import("./shoves").then((m) => m.wrestling),
  },
  tug: {
    name: "Tug of war",
    line: "Five on five, one rope, on the rec fields.",
    sign: "No wrapping it round your hand",
    label: "Grab the rope",
    start: [-2730, -248],
    see: [-2738, -256],
    goal: "Pull their front foot over your line. Best of three.",
    keys: "Press Space on the beat to pull together: the bar goes green. When they heave, hold E and dig in.",
    thumbs:
      "Press the big button on the beat to pull together: the bar goes green. When they heave, hold the small one and dig in.",
    rows: "Space=Pull, on the beat|E=Hold to dig in",
    ...versus,
    mark: ["Anchor", "Win at tug of war two to nothing", 100],
    begin: () => import("./shoves").then((m) => m.tug),
  },
  logroll: {
    name: "Log rolling",
    line: "One log, two people, and a lake that’s going to win eventually.",
    sign: "Eyes on their feet",
    label: "Get on the log",
    start: [-1232, -262],
    see: [-1232, -338],
    goal: "Stay up longer than they do, three times.",
    keys: "Step with A and D to stay on top as the log turns: the bar is where you’re standing. Space digs your heels in and stops it dead, which they won’t enjoy.",
    thumbs:
      "Step with the pad to stay on top as the log turns: the bar is where you’re standing. The button digs your heels in and stops it dead, which they won’t enjoy.",
    rows: "A D=Step|Space=Snub it: stop the log",
    ...versus,
    wet: true,
    mark: ["Lumberjack", "Win at log rolling three to nothing", 100],
    begin: () => import("./shoves").then((m) => m.logroll),
  },
}
