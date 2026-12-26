import { originals, type OriginalId } from "./originals"
// What every key does in every game, a few words each, so the same list can be
// drawn as keycaps before a game, while Tab is held down, and when it's paused.
export type Row = { keys: string[]; does: string }
const rows = (s: string): Row[] =>
  s.split("|").map((v) => {
    const [k, does] = v.split("=")
    return { keys: k.split(" "), does }
  })
const board =
    "W A S D=Move round the board|Space=Pick up, put down|E=Put it back",
  court =
    "W A S D=Move|Space=Hold to jump, let go at the top|E=Quick step past him",
  sand = "W A S D=Move and aim|Space=Dig, set, spike or block|E=Tip it short",
  car =
    "W=Go|S=Brake, then reverse|A D=Steer|Space=Drift|Shift=Boost|H=Horn|V=Change view|R=Back on the road",
  shoot =
    "W A S D=Run|Shift=Sprint|Space=Jump, or climb what’s in front|C=Dash, or slide at a sprint|Mouse=Fire|Right=Look down the sights|R=Reload|F=Swing it"
const list: Record<string, string> = {
  kicks:
    "Mouse=Aim|Space=Hold for power, let go in the green|A D=Bend it while you hold|E=Change the kind of shot",
  saves: "W A S D=Move you and your gloves|Space=Dive the way you’re holding",
  boot: "A D=Aim into the wind|Space=Hold for power, let go in the green|Space=Tap again to stop the needle",
  bat: "Mouse=Move the ring|Space=Swing as the ball gets there",
  bags: "A D=Line it up|Space=Hold, let go in the green",
  lanes:
    "A D=Pick where to stand|Space=Set it, then stop the angle|Space=Hold for power, let go in the green|A D=Bend it while it rolls",
  jump: "A=Clap left|D=Clap right|Space=Jump",
  hoops: court,
  kohl: court,
  rally:
    "Space=Swing as the bar turns green|A D=Pick the side|E=Lob|S=Drop it short|Space=Serve: toss, then again at the top",
  volley: sand,
  barn: sand,
  puck: "W A S D=Skate and aim|Space=Hold to wind up, let go to shoot|E=Deke across him",
  hill: "A D=Turn, or spin in the air|W=Tuck, or front flip|S=Slow, or back flip|Space=Hold, let go to jump|E=Grab. At the top, swap skis for a board",
  putt: "A D=Aim|Space=Hold for power, let go to putt|W=Look down the hole|E=Tap it softly",
  swim: "A=Left arm|D=Right arm|Space=Breathe",
  skate:
    "W=Stride|A D=Steer, or spin in the air|S=Stop|Space=Hold, let go to jump|E=Dig in an edge, or backflip",
  tray: "Space=Push off|A D=Lean, or spin in the air|W=Tuck|S=Dig in",
  birds: "Mouse=Look|Space=Hold up the glasses",
  safari: "Mouse=Look|Space=Hold to zoom in, let go to take the picture",
  feed: "Mouse=Aim the ring|Space=Throw|1 – 4=Pick a bucket|E=Next bucket",
  climb:
    "W A S D=Lean to pick a hold|Space=Hold to coil, let go in the green|E=Chalk up on a green one",
  crew: "Space=Hold on green, let go on green|W=Row harder|A D=Steer",
  scoop: "W A S D=Pick a tub|Space=Add a scoop|E=Hand it over",
  dig: "W A S D=Move|Space=Hold to brush|E=Hammer",
  vault:
    "W A S D=Run|Space=Jump, kick off a wall, let go of a bar|E=Slide on the ground|E=Flip in the air, roll before you land",
  pool: "A D=Aim|Space=Hold, let go when it’s hard enough",
  pong: "Space=Swing|A D=Pick the side|W=Harder|S=Softer|E=Change the shot: drive, smash, spin, chop, drop",
  chess: board,
  checkers: board,
  four: "A D=Pick a column|Space=Drop one in",
  jetski: "W=Go|A D=Steer, or roll in the air|Shift=Boost|W S=Flip in the air",
  wake: "A D=Edge, or spin in the air|Space=Pop at the top of the wake|W S=Flip|Shift=Grab",
  ski: "A D=Lean round the buoys",
  surf: "Space=Let go of the rope, pump, take off|A D=Carve|W S=Lean forward, back|Shift=Spin the board, or grab",
  scuba: "W=Swim|A D=Turn|Space=Up|C=Down|Shift=Kick harder|F=Lamp",
  angle:
    "A D=Turn|Space=Hold to wind up, let go to cast|Space=Tap to strike, hold to reel|E=Change the bait",
  kayak: "A=Left blade|D=Right blade|S=Brake",
  windsurf: "A D=Carve|W S=Sail in, sail out|Shift=Lean out|Space=Jump",
  sail: "A D=Tiller|W S=Sail in, sail out|Space=Lean out",
  plane: "Shift=Power|W S=Climb, dive|A D=Bank|C=Ease off|Space=Drop the mail",
  jet: "Space=Hold to burn|W A S D=Move and turn|Shift=Dash",
  train: "W=Power|S=Brake|Space=Horn|C=Change the view",
  car,
  bike: "W=Go|S=Brake|A D=Steer|Shift=Boost|Space=Lift the front with the gas on|Space=Flip in the air|V=Change view|R=Back on the road",
  hull: "W=Go|A D=Steer|Shift=Boost|Space=Flip in the air|V=Change view",
  paddle: "W=Paddle|A D=Turn",
  sailing: "A D=Steer|Shift=Lean out|S=Slow down",
  jets: "Space=Up|C=Down|W A S D=Move|Shift=Backflip up high",
  lift: "Space=Up|C=Down|W A S D=Move|Shift=Dash",
  defend:
    shoot +
    "|1 2 3=Change blaster|4=Your blaster’s special|G=Throw a grenade|T=Change which one|H=Eat something|E=Mend it, or make it better|Z=Build|X V=Change what|B=Mend the shield|J=Jump Around when it’s full|Y=First or third person",
  tag: shoot + "|1 2=Change blaster|G=Throw a grenade|Y=First or third person",
  royale:
    "W A S D=Run, steer, glide|Shift=Sprint, or boost|Space=Jump out, open the glider, cut it again, jump|Mouse=Fire, eat or throw|Right=Look down the sights|1 2 3 4 5=Pick a slot|Q=Last one|E=Open, pick up, drive|R=Reload|C=Dash. While sprinting, slide|G=Throw something|H=Use the best heal|F=Put it down|I=Your bag|M=The map|Y=First or third person",
  dive: "A D=Steer|W=Dive|S=Hold back|Space=Open the canopy",
  fight:
    "W A S D=Run|Shift=Sprint|Mouse=Aim, hold to throw harder|C=Duck behind a wall|Space=Jump|R=Pack more snow",
  gridiron:
    "Space=Snap it|1 2 3 4 5=Throw to that receiver. Tap for a bullet, hold for a lob|W A S D=Move in the pocket, or run|Shift=Sprint|Space=Dive or hurdle|E=Juke|Q=Throw it away",
}
// Some games are the same game somewhere else.
export const controlsOf = (id: string): Row[] => {
  const k = id.split("@")[0]
  return rows(
    originals[k as OriginalId]?.rows ??
      list[k] ??
      list[k.split("-")[0]] ??
      "W A S D=Move|Space=The main thing",
  )
}
