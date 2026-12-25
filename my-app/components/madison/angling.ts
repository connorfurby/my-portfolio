import { edge as rough, saw, twisted } from "./ladder"
import type { Bit, Free, Prop } from "./engine"
import { stance } from "./figures"
import {
  any,
  chase,
  clamp,
  clock,
  ease,
  mix,
  props,
  spray,
  swell,
  wrap,
  type Craft,
  type End,
  type P2,
  type World,
} from "./vessel"
import { dressed } from "./wardrobe"
import { gear } from "./tackle"
import { finned, more } from "./shoals"

// Fishing. Wind up, let go, work the lure, and strike when the float goes under
// and not before. After that it is an argument about line.
const { sin, cos, abs, min, max, PI, atan2, hypot, round, random, exp } = Math
const floor_ = Math.floor
export type Fish = {
  id: string
  name: string
  // Pounds, and how common it is.
  low: number
  high: number
  often: number
  // How hard it pulls and how long for.
  fight: number
  wild: number
  // Metres from the bank it likes, and how much it likes a moving lure.
  far: [number, number]
  chase: number
  ink: number
  belly: number
  mark?: number
  // How stretched out it is.
  slim?: number
  // Which body it has, how it's marked and what else it's got on: see shoals.ts.
  shape?: string
  how?: string
  extra?: string[]
  eats?: string
  when?: string
  home?: string
  said: string
}
// Everything here really does live in Lake Mendota.
const regulars: Fish[] = [
  {
    id: "bluegill",
    name: "Bluegill",
    low: 0.2,
    high: 1.1,
    often: 9,
    fight: 0.35,
    wild: 1.3,
    far: [4, 20],
    chase: 0.3,
    ink: 0x3f6a9a,
    belly: 0xf09a4a,
    said: "Small, blue and furious about it.",
  },
  {
    id: "perch",
    name: "Yellow perch",
    low: 0.3,
    high: 1.6,
    often: 8,
    fight: 0.4,
    wild: 1,
    far: [8, 34],
    chase: 0.35,
    ink: 0xe0b83a,
    belly: 0xfff0c0,
    mark: 0x3f5a30,
    said: "Friday night, in other words.",
  },
  {
    id: "bass",
    name: "Smallmouth bass",
    low: 1,
    high: 6,
    often: 5,
    fight: 0.62,
    wild: 1.5,
    far: [6, 26],
    chase: 0.8,
    ink: 0x7a6a3a,
    belly: 0xe8dcb0,
    mark: 0x4a3f24,
    said: "Jumped twice. Told everybody.",
  },
  {
    id: "walleye",
    name: "Walleye",
    low: 1.5,
    high: 9,
    often: 3.4,
    fight: 0.6,
    wild: 0.8,
    far: [18, 46],
    chase: 0.55,
    ink: 0x9a8a3a,
    belly: 0xfff6e0,
    mark: 0x4a4a28,
    said: "Those eyes. It saw you first.",
  },
  {
    id: "pike",
    name: "Northern pike",
    low: 3,
    high: 17,
    often: 2.4,
    fight: 0.82,
    wild: 1.2,
    far: [12, 40],
    chase: 1,
    ink: 0x4a7a4a,
    belly: 0xf0f0d0,
    mark: 0xd8e0a0,
    said: "Mostly teeth. Mind your fingers.",
  },
  {
    id: "drum",
    name: "Freshwater drum",
    low: 2,
    high: 14,
    often: 2,
    fight: 0.7,
    wild: 0.5,
    far: [20, 50],
    chase: 0.2,
    ink: 0x9aa4b4,
    belly: 0xf4f6fa,
    said: "It grunts. That is not a figure of speech.",
  },
  {
    id: "muskie",
    name: "Muskie",
    low: 12,
    high: 38,
    often: 0.3,
    fight: 1,
    wild: 1.35,
    far: [26, 60],
    chase: 1.1,
    ink: 0x7a8a5a,
    belly: 0xf4eed0,
    mark: 0x3f4a34,
    said: "The fish of ten thousand casts. You did it in fewer.",
  },
  {
    id: "sturgeon",
    name: "Lake sturgeon",
    low: 30,
    high: 90,
    often: 0.07,
    fight: 1.1,
    wild: 0.35,
    far: [34, 70],
    chase: 0.1,
    ink: 0x6a6472,
    belly: 0xd8d0d8,
    mark: 0x4a4454,
    said: "Older than you are. Straight back in, with an apology.",
  },
  {
    id: "pumpkinseed",
    name: "Pumpkinseed",
    low: 0.2,
    high: 0.9,
    often: 7,
    fight: 0.33,
    wild: 1.3,
    far: [3, 16],
    chase: 0.25,
    ink: 0xe08a3a,
    belly: 0xffd890,
    mark: 0x3a8a9a,
    said: "Painted by somebody who couldn’t stop.",
  },
  {
    id: "crappie",
    name: "Black crappie",
    low: 0.4,
    high: 2.2,
    often: 5.5,
    fight: 0.4,
    wild: 0.9,
    far: [8, 28],
    chase: 0.5,
    ink: 0x5a6470,
    belly: 0xe8eef0,
    mark: 0x2a3038,
    said: "Say it like “croppie” and nobody will know you’re new.",
  },
  {
    id: "rockbass",
    name: "Rock bass",
    low: 0.3,
    high: 1.6,
    often: 4.5,
    fight: 0.45,
    wild: 1.1,
    far: [3, 18],
    chase: 0.5,
    ink: 0x7a6a4a,
    belly: 0xd8c8a0,
    mark: 0x4a3a28,
    said: "Red eyes. Been up all night, evidently.",
  },
  {
    id: "largemouth",
    name: "Largemouth bass",
    low: 1,
    high: 7,
    often: 4,
    fight: 0.6,
    wild: 1.4,
    far: [4, 22],
    chase: 0.9,
    ink: 0x4a7a4a,
    belly: 0xeaf0d0,
    mark: 0x2f4a30,
    said: "The mouth is most of it.",
  },
  {
    id: "whitebass",
    name: "White bass",
    low: 0.6,
    high: 3.4,
    often: 4,
    fight: 0.55,
    wild: 1.4,
    far: [16, 46],
    chase: 1,
    ink: 0xaab4c4,
    belly: 0xfafcff,
    mark: 0x5a6474,
    said: "There are four hundred more right behind it.",
  },
  {
    id: "bullhead",
    name: "Yellow bullhead",
    low: 0.5,
    high: 3,
    often: 4,
    fight: 0.45,
    wild: 0.6,
    far: [4, 24],
    chase: 0.1,
    ink: 0x8a7a3a,
    belly: 0xf0dc80,
    said: "Whiskers and an attitude.",
  },
  {
    id: "catfish",
    name: "Channel catfish",
    low: 2,
    high: 20,
    often: 2,
    fight: 0.78,
    wild: 0.7,
    far: [16, 48],
    chase: 0.1,
    ink: 0x6a727e,
    belly: 0xe8ecf0,
    said: "Tastes with its whole skin. Imagine the week it’s had.",
  },
  {
    id: "carp",
    name: "Common carp",
    low: 4,
    high: 28,
    often: 2.6,
    fight: 0.85,
    wild: 0.6,
    far: [4, 26],
    chase: 0.05,
    ink: 0xb08a4a,
    belly: 0xf0d8a0,
    mark: 0x8a6a34,
    said: "Somebody brought them here on purpose. In 1880.",
  },
  {
    id: "buffalo",
    name: "Bigmouth buffalo",
    low: 6,
    high: 34,
    often: 0.9,
    fight: 0.9,
    wild: 0.45,
    far: [18, 50],
    chase: 0.05,
    ink: 0x5a6a6e,
    belly: 0xc8d0d0,
    said: "Can live past a hundred. Treat it like a professor.",
  },
  {
    id: "bowfin",
    name: "Bowfin",
    low: 2,
    high: 11,
    often: 1.4,
    fight: 0.88,
    wild: 1.5,
    far: [3, 18],
    chase: 0.8,
    ink: 0x5a6a3a,
    belly: 0xc8c890,
    mark: 0x3a4a28,
    said: "Older than the dinosaurs and still in a mood.",
  },
  {
    id: "gar",
    name: "Longnose gar",
    low: 2,
    high: 16,
    often: 1.1,
    fight: 0.75,
    wild: 1.1,
    far: [5, 30],
    chase: 0.7,
    ink: 0x8a9a6a,
    belly: 0xe8e8d0,
    mark: 0x5a6a44,
    slim: 1.5,
    said: "All beak. Unhook it carefully, or don’t.",
  },
  {
    id: "burbot",
    name: "Burbot",
    low: 1.5,
    high: 9,
    often: 0.8,
    fight: 0.6,
    wild: 0.6,
    far: [30, 66],
    chase: 0.2,
    ink: 0x7a6a44,
    belly: 0xd8c890,
    mark: 0x4a3f28,
    slim: 1.3,
    said: "It wrapped itself round your arm. That’s a hug, legally.",
  },
  {
    id: "cisco",
    name: "Cisco",
    low: 0.5,
    high: 2.6,
    often: 0.9,
    fight: 0.45,
    wild: 1.3,
    far: [36, 70],
    chase: 0.7,
    ink: 0x9ac0d8,
    belly: 0xffffff,
    said: "There used to be millions. It’s good to see one.",
  },
  {
    id: "golden",
    name: "The gold one",
    low: 24,
    high: 44,
    often: 0.03,
    fight: 1.15,
    wild: 1.4,
    far: [20, 70],
    chase: 1,
    ink: 0xffc83a,
    belly: 0xfff0b0,
    mark: 0xe08a2a,
    said: "Every bait shop on the lake has a story about this fish. Now you’re one of them.",
  },
]
const bodies: Record<string, [string, string, string?]> = {
  bluegill: ["sun", "be"],
  perch: ["perc", "b"],
  bass: ["bass", "b"],
  walleye: ["wall", "d"],
  pike: ["pike", "s"],
  drum: ["quil", "", "h"],
  muskie: ["pike", "z", "l"],
  sturgeon: ["stur", "r"],
  pumpkinseed: ["sun", "se"],
  crappie: ["crap", "x"],
  rockbass: ["sun", "k"],
  largemouth: ["bass", "l", "f"],
  whitebass: ["temp", "l"],
  bullhead: ["cat", ""],
  catfish: ["cat", "", "l"],
  carp: ["carp", "x"],
  buffalo: ["quil", ""],
  bowfin: ["eel", "ds", "f"],
  gar: ["gar", "s", "l"],
  burbot: ["eel", "s"],
  cisco: ["ciso", ""],
  golden: ["pike", "x", "f crown"],
}
regulars.forEach((f) => {
  const [shape, how, extra] = bodies[f.id]
  f.shape = shape
  f.how = how
  f.extra = extra?.split(" ") ?? []
  f.home = f.id === "golden" ? "x" : "l"
})
export const fish: Fish[] = [...regulars, ...more]
// Pounds, or ounces for the ones that would only be embarrassed by pounds.
export const heft = (lb: number) =>
  lb >= 1
    ? lb.toFixed(1) + " lb"
    : lb * 16 >= 0.95
      ? (lb * 16).toFixed(1) + " oz"
      : "under an ounce"
const junk = [
  "A boot",
  "Somebody’s phone, still ringing",
  "A Terrace chair",
  "A traffic cone",
  "One flip-flop",
]
export const model = (f: Fish): Bit[] =>
  finned(
    f.shape ?? "bass",
    f.ink,
    f.belly,
    f.mark ?? f.ink,
    f.how ?? "",
    f.extra ?? [],
  )
// What goes on the hook, and who can't leave it alone.
export const baits = [
  {
    id: "worm",
    name: "Nightcrawler",
    likes: "bluegill perch pumpkinseed rockbass bullhead bass drum sturgeon",
  },
  {
    id: "minnow",
    name: "Minnow",
    likes: "walleye crappie perch pike burbot cisco whitebass bowfin",
  },
  {
    id: "spinner",
    name: "Spinner",
    likes: "bass whitebass pike largemouth rockbass gar cisco",
  },
  {
    id: "plug",
    name: "Big plug",
    likes: "muskie pike largemouth golden bowfin walleye gar",
  },
  {
    id: "dough",
    name: "Dough ball",
    likes: "carp catfish bullhead buffalo sturgeon drum",
  },
  {
    id: "fly",
    name: "Fly",
    likes: "bluegill pumpkinseed crappie cisco",
  },
  {
    id: "curd",
    name: "Cheese curd",
    likes: "golden",
  },
] as const
export const likes = (bait: string, f: Fish) =>
  f.eats
    ? f.eats.includes(bait[0])
    : (baits.find((b) => b.id === bait)!.likes as string)
        .split(" ")
        .includes(f.id)
const LOG = "madison-catches"
export const catches = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(LOG) ?? "{}") ?? {}
  } catch {
    return {}
  }
}
const float_: Bit[] = [
  [0, -0.14, 0, 0.3, 0.24, 0.3, 0xfff6ec, 0.4],
  [0, 0.1, 0, 0.3, 0.18, 0.3, 0xff4a3a, 0.8],
  [0, 0.28, 0, 0.06, 0.34, 0.06, 0xffd04a, 1],
]
const rowboat: Bit[] = [
  [0, -0.2, 0, 1.3, 0.2, 3.4, 0x6a4632],
  [0.68, -0.1, 0, 0.12, 0.6, 3.5, 0x3f8a5a],
  [-0.68, -0.1, 0, 0.12, 0.6, 3.5, 0x3f8a5a],
  [0, -0.1, -1.75, 1.36, 0.6, 0.12, 0x3f8a5a],
  [0, -0.1, 1.85, 1.0, 0.62, 0.5, 0x3f8a5a],
  [0, -0.02, 2.2, 0.6, 0.56, 0.36, 0x3f8a5a],
  [0, 0.22, -0.9, 1.3, 0.1, 0.34, 0xa8683f],
  [0, 0.22, 0.8, 1.3, 0.1, 0.34, 0xa8683f],
  [0.35, 0, -1.3, 0.4, 0.34, 0.5, 0xc5203a],
  [0.35, 0.34, -1.3, 0.42, 0.06, 0.52, 0xfff6ec],
]
const pier: Bit[] = [
  ...Array.from({ length: 12 }, (_, i): Bit => [
    0,
    0.52,
    -8.6 + i * 0.9,
    2.4,
    0.14,
    0.84,
    i % 3 ? 0xb88a5a : 0xa87a4c,
  ]),
  ...[-8, -4, 0, 1].flatMap((z): Bit[] =>
    [-1.1, 1.1].map((x): Bit => [x, -1.4, z, 0.2, 2.4, 0.2, 0x6a4a34]),
  ),
  [0.85, 0.66, -0.7, 0.5, 0.5, 0.5, 0x3a7ac0],
  [0.85, 1.16, -0.7, 0.54, 0.08, 0.54, 0xfff6ec],
  [-0.9, 0.66, -1.4, 0.36, 0.4, 0.36, 0xd8d0c0],
]
// Where they stand and which way the water is.
const SPOTS: Record<string, { at: P2; yaw: number; boat?: boolean }> = {
  pier: { at: [-1560, -372], yaw: PI },
  boat: { at: [-1500, -900], yaw: PI * 0.8, boat: true },
  bay: { at: [-2620, -560], yaw: -PI * 0.75, boat: true },
}
type Phase = "aim" | "wind" | "fly" | "wait" | "nibble" | "fight" | "show"
export function angling(w: World): Craft {
  const { engine: e } = w,
    here = w.here,
    free = !!here || w.mode.endsWith("free"),
    spot = here
      ? { at: [here.x, here.z] as P2, yaw: here.yaw, boat: here.boat }
      : (SPOTS[w.mode.split("-")[0]] ?? SPOTS.pier),
    kit = props(e),
    body = e.figure(dressed({ ...w.look, hand: "none" })),
    bob = kit.make(float_),
    wet = spray(e, 420),
    eye = chase(4),
    log = catches(),
    // Further out there is more of everything big.
    deep = spot.boat ? 22 : 0
  const X = spot.at[0]
  let Z = spot.at[1]
  // The pier's end has to be over water, wherever the shore turns out to be.
  if (!spot.boat && !here)
    for (let i = 0; i < 40 && e.height(X, Z - 3) > -0.6; i++) Z -= 3
  const stand = kit.make(spot.boat ? rowboat : pier),
    HIGH = spot.boat ? 0.05 : here ? here.y : 0.66
  // They brought their own ground to stand on.
  stand.show(!here || !!spot.boat)
  let yaw = spot.yaw,
    phase: Phase = "aim",
    t = 0,
    left = free ? 0 : 180 - rough(60),
    power = 0,
    // The float: where it is and how it got there.
    fx = 0,
    fz = 0,
    fy = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    moved = 0,
    due = 0,
    dips = 0,
    dip = 0,
    on: Fish | null = null,
    weight = 0,
    tire = 0,
    tension = 0.4,
    slack = 0,
    over_ = 0,
    veer = 0,
    veerFor = 0,
    leap = 0,
    trophy: Prop | null = null,
    held: { name: string; line: string; fresh: boolean } | null = null,
    score = 0,
    caught = 0,
    biggest = 0,
    bigName = "",
    bend = 0,
    over: End | null = null,
    // What is on the hook, how the strike went, and where they are feeding.
    bait = 0,
    sharp = 1,
    hot = [0, 0],
    move = 0,
    inHot = false
  const reel = 1 + gear("rod.reel") * 0.16,
    tough = gear("rod.line"),
    quick = gear("rod.hook"),
    long = 1 + gear("rod.pole") * 0.09
  const stir = () => {
    // Somewhere they can reach, over water.
    for (let i = 0; i < 30; i++) {
      const a = spot.yaw + any(-0.7, 0.7),
        r = any(16, 40)
      hot = [X + sin(a) * r, Z + cos(a) * r]
      if (e.height(hot[0], hot[1]) < -0.4) break
    }
    move = any(26, 44)
  }
  stir()
  const to = (p: Phase) => {
    phase = p
    t = 0
  }
  const dist = () => hypot(fx - X, fz - Z)
  const pick = (): Fish | null => {
    const r = dist() + deep
    let sum = 0
    const sky = e.mood()
    const odds = fish.map((f) => {
      const near = clamp(1 - max(f.far[0] - r, r - f.far[1], 0) / 14),
        fond = likes(baits[bait].id, f),
        // Some only come up after dark, and some only under snow.
        about = f.when === "n" ? sky.dark : f.when === "w" ? sky.snow : true,
        o = !about
          ? 0
          : f.often *
            near *
            (1 + f.chase * min(2, moved * 0.25)) *
            (fond ? 2.4 : f.home === "x" ? 0.12 : 0.45) *
            // The rare ones come up where everything else is feeding.
            (inHot && f.often < 2 ? 2.5 : 1)
      sum += o
      return o
    })
    let n = random() * (sum + 0.7)
    for (let i = 0; i < fish.length; i++) if ((n -= odds[i]) < 0) return fish[i]
    return null
  }
  const show = (f: Fish | null) => {
    trophy = kit.make(
      f
        ? model(f)
        : [
            [0, 0, 0, 0.24, 0.2, 0.6, 0x4a3a30],
            [0, 0.2, -0.16, 0.24, 0.4, 0.28, 0x4a3a30],
            [0, -0.05, 0, 0.27, 0.07, 0.64, 0x2a2440],
          ],
    )
    if (f) {
      const lb = heft(weight),
        was = log[f.id] ?? 0,
        fresh = weight > was
      caught++
      saw(true, 2)
      const got =
        round(((20 + weight ** 0.75 * 30 + f.fight * 60) * sharp) / 5) * 5
      score += got
      w.paid?.(round(got / 12), `${f.name}, ${lb}`)
      if (weight > biggest) {
        biggest = weight
        bigName = f.name
      }
      if (fresh) {
        log[f.id] = round(weight * 1000) / 1000
        try {
          localStorage.setItem(LOG, JSON.stringify(log))
        } catch {}
      }
      held = {
        name: `${f.name}, ${lb}`,
        line: !was
          ? `First one. ${f.said}`
          : fresh
            ? "Your biggest yet."
            : f.said,
        fresh: !was,
      }
      w.sfx(f.fight > 0.8 || !was ? "all" : "found")
      w.shout(`${held.name}  +${got}`)
      w.say(held.line)
    } else {
      const what = junk[Math.floor(random() * junk.length)]
      held = { name: what, line: "", fresh: false }
      score += 5
      w.sfx("coin")
      w.shout(what)
    }
    to("show")
  }
  const lose = (why: string) => {
    saw(false)
    on = null
    w.sfx("gasp")
    w.shout(why)
    to("aim")
  }
  const plop = (n: number, hard: number) => {
    for (let i = 0; i < n; i++)
      wet.add(
        fx,
        0.15,
        fz,
        any(-1, 1) * hard,
        any(1, 2) * hard,
        any(-1, 1) * hard,
        0xe8f6ff,
        any(0.1, 0.26),
        0.6,
      )
  }
  return {
    at: () => ({ x: X, z: Z, yaw }),
    dots: () =>
      phase === "aim" || phase === "wind" || phase === "show"
        ? []
        : [{ x: fx, z: fz, ink: "#ff4a3a" }],
    end: () => over,
    frame(dt, now, k): Free {
      t += dt
      if (free) left += dt
      else if (!over) left -= dt
      const live = !over,
        press = live && k.hit(" "),
        hold = live && k.down(" ")
      if ((move -= dt) < 0) stir()
      if (live && k.hit("e") && (phase === "aim" || phase === "wait")) {
        bait = (bait + 1) % baits.length
        w.sfx("tick")
        w.shout(baits[bait].name)
        if (phase === "wait") to("aim")
      }
      if (phase === "aim" || phase === "wind") yaw -= k.x * dt * 1.1
      const [sx, sz] = [sin(yaw), cos(yaw)],
        // The end of the rod.
        tip: [number, number, number] = [
          X + sx * (1.9 - bend * 0.3) + cos(yaw) * -0.35,
          HIGH + 2.7 - bend * 1.1,
          Z + sz * (1.9 - bend * 0.3) + sin(yaw) * 0.35,
        ]
      if (phase === "aim") {
        fx = tip[0] + sx * 0.1
        fz = tip[2] + sz * 0.1
        fy = tip[1] - 0.8 + sin(now * 2) * 0.05
        bend = ease(bend, 0.05, 6, dt)
        if (hold && t > 0.25) to("wind")
      } else if (phase === "wind") {
        // Up and back down again: the top is only there for a moment.
        power = 0.5 - 0.5 * cos(min(t, 9) * 2.3)
        bend = ease(bend, -0.35 * power, 9, dt)
        fx = tip[0] - sx * 0.6
        fz = tip[2] - sz * 0.6
        fy = tip[1] - 0.5
        if (!hold) {
          const v = (7 + power * 17) * long
          vx = sx * v
          vz = sz * v
          vy = 6 + power * 5
          moved = 0
          w.sfx("swish")
          to("fly")
        }
      } else if (phase === "fly") {
        bend = ease(bend, 0.3 * exp(-t * 5), 12, dt)
        vy -= 13 * dt
        fx += vx * dt
        fz += vz * dt
        fy += vy * dt
        if (fy <= 0) {
          fy = 0
          plop(14, 1.6)
          w.sfx("splash")
          if (e.height(fx, fz) > -0.3) {
            w.shout("That’s the shore")
            to("aim")
          } else {
            inHot = hypot(fx - hot[0], fz - hot[1]) < 5.5
            due = any(2.4, 7.5) * (inHot ? 0.4 : 1)
            if (inHot) w.shout("Right in them")
            dips = 0
            to("wait")
          }
        }
      } else if (phase === "wait" || phase === "nibble") {
        const r = dist()
        // Reeling it in a little at a time makes it look alive.
        if (hold && t > 0.3) {
          const step = min(r - 2, 3.4 * dt)
          fx -= ((fx - X) / r) * step
          fz -= ((fz - Z) / r) * step
          moved += step
          bend = ease(bend, 0.16, 6, dt)
          due -= dt * 0.35
          if (random() < dt * 14) plop(1, 0.7)
        } else bend = ease(bend, 0.04, 6, dt)
        if (r < 3.2) {
          to("aim")
        } else if (phase === "wait") {
          dip = ease(dip, 0, 8, dt)
          if (t > due) {
            on = pick()
            weight = on
              ? on.low +
                (on.high - on.low) *
                  random() ** (inHot ? 1.5 : 2.2) *
                  (spot.boat ? 1.1 : 1)
              : 0
            dips = Math.floor(any(0, 3.4))
            to("nibble")
          }
        } else {
          // A nudge or two, and then it goes.
          const each = 0.55,
            real = dips * each
          if (t < real) {
            dip = max(0, sin((t % each) * 11)) * 0.12
            if (press) lose("Too soon")
          } else {
            if (dip < 0.3) {
              w.sfx("grab")
              plop(8, 1)
            }
            dip = ease(dip, 0.55, 20, dt)
            if (press) {
              if (!on) show(null)
              else {
                // Quick as anything, and it is half beaten already.
                sharp = t - real < 0.32 ? 1.25 : 1
                tire = sharp > 1 ? 0.8 : 1
                tension = 0.45
                slack = over_ = leap = 0
                w.shout(sharp > 1 ? "Perfect strike" : "Fish on")
                w.sfx("horn")
                to("fight")
              }
            } else if (
              t >
              real + 1.25 + quick * 0.16 - rough(0.65) + (on ? 0 : 0.4)
            ) {
              w.shout("It let go")
              due = any(2, 5)
              on = null
              to("wait")
            }
          }
        }
        fy = -dip
      } else if (phase === "fight" && on) {
        const f = on,
          r = dist()
        veerFor -= dt
        if (veerFor <= 0) {
          veerFor = any(0.7, 2.2) / f.wild
          veer = random() < 0.25 ? 0 : any(-1, 1)
        }
        const heft =
            f.fight *
            (1 + rough(0.35)) *
            (twisted("heavy") ? 1.2 : 1) *
            (0.75 + 0.5 * clamp(weight / f.high)),
          run = tire * heft * (0.55 + 0.45 * sin(now * 1.7 * f.wild + weight)),
          // Leaning against the way it is going takes the strain off.
          against = clamp(-k.x * veer, -1, 1),
          want = 0.16 + run * 0.72 + (hold ? 0.4 : -0.12) - against * 0.24
        tension = ease(
          tension,
          clamp(want * (1 - tough * 0.05), 0, 1.15),
          3.2,
          dt,
        )
        const pull = hold
          ? (1 - run * 0.55) * 4.6 * reel * (1 - max(0, tension - 0.8) * 2)
          : 0
        const away = run * (hold ? 1.6 : 4.2),
          ux = (fx - X) / r,
          uz = (fz - Z) / r
        fx += (ux * (away - pull) + uz * veer * 2.6 * tire) * dt
        fz += (uz * (away - pull) - ux * veer * 2.6 * tire) * dt
        if (e.height(fx, fz) > -0.3) {
          fx -= uz * veer * 5 * dt
          fz += ux * veer * 5 * dt
        }
        tire = max(
          0.12,
          tire -
            (dt * (0.045 + tension * 0.05 + max(0, against) * 0.04)) / heft,
        )
        // A jump: ease off, or it throws the hook.
        if (
          !leap &&
          f.wild > 1 &&
          tire > 0.3 &&
          random() < dt * 0.14 * f.wild
        ) {
          leap = 0.001
          plop(16, 2.4)
          w.sfx("splash")
          w.shout("It’s jumping. Ease off")
        }
        if (leap) {
          leap += dt
          if (leap > 0.35 && leap < 0.7 && hold) over_ += dt * 1.5
          if (leap > 1) {
            leap = 0
            plop(12, 2)
          }
        }
        fy = leap ? sin(min(1, leap) * PI) * 1.5 : -0.3
        bend = ease(bend, 0.25 + tension * 0.75, 8, dt)
        over_ = tension > 0.93 ? over_ + dt : max(0, over_ - dt * 0.8)
        slack = tension < 0.12 ? slack + dt : max(0, slack - dt)
        yaw += wrap(atan2(fx - X, fz - Z) - yaw) * (1 - exp(-2.4 * dt))
        if (random() < dt * 9 * tire) plop(2, 1)
        if (over_ > 0.9 + tough * 0.18) {
          w.sfx("crash")
          lose(leap ? "It threw the hook" : "Line broke")
        } else if (slack > 1.6) lose("It slipped the hook")
        else if (r > 85) lose("Took all the line")
        else if (r < 3.4) show(f)
      } else if (phase === "show") {
        bend = ease(bend, 0.05, 5, dt)
        const s = on ? 0.6 + min(2.6, weight ** 0.42 * 0.42) : 0.9
        trophy?.at(
          X + sx * 1,
          HIGH + 1.25 + s * 0.08,
          Z + sz * 1,
          yaw + PI / 2 + sin(now * 1.6) * 0.25,
          sin(now * 9) * 0.09 * exp(-t * 0.5),
          0,
          s,
        )
        fy = -4
        if (t > 3.2 || (press && t > 0.8)) {
          if (trophy) kit.toss(trophy)
          trophy = null
          on = null
          held = null
          to("aim")
        }
      }
      if (
        !free &&
        left <= 0 &&
        !over &&
        phase !== "fight" &&
        phase !== "show"
      ) {
        w.sfx("all")
        const kinds = Object.keys(log).filter((id) =>
          fish.some((f) => f.id === id),
        ).length
        over = {
          score,
          text: caught
            ? caught > 5
              ? "All of them went back. All of them will remember you."
              : "Everything went back in, a little wiser."
            : "They call it fishing and not catching for a reason.",
          rows: [
            ["Caught", String(caught)],
            ["Biggest", biggest ? `${bigName}, ${heft(biggest)}` : "Not today"],
            ["Kinds in your log", `${kinds} of ${fish.length}`],
          ],
        }
      }
      const rock = spot.boat ? swell(X, Z, now, 0.7) : 0
      stand.at(
        X,
        rock,
        Z,
        spot.boat ? spot.yaw : PI,
        spot.boat ? sin(now * 1.1) * 0.03 : 0,
        spot.boat ? sin(now * 0.9) * 0.05 : 0,
      )
      const st = stance(
        { beat: 0, pace: 0, hold: 0.82, duck: phase === "fight" ? 0.35 : 0 },
        now,
      )
      if (phase === "wind" && st.swing) st.swing[2] += power * 1.5
      body.pose({
        x: X,
        y: HIGH + rock,
        z: Z,
        yaw: yaw,
        pitch: phase === "fight" ? -0.16 - tension * 0.12 : 0,
        floor: spot.boat ? 0 : HIGH,
        ...st,
      })
      bob.show(phase !== "show" && phase !== "fight")
      bob.at(
        fx,
        phase === "wait" || phase === "nibble"
          ? fy + swell(fx, fz, now, 0.6)
          : fy,
        fz,
        now * 0.3,
        sin(now * 2) * 0.12,
        0,
        // Small and a long way off, so it is drawn larger the further it is.
        1 + dist() * 0.035,
      )
      wet.draw(dt, (put) => {
        // The rod, then the line, which hangs until something is on it.
        const hx = X + sx * 0.45 - cos(yaw) * 0.3,
          hz = Z + sz * 0.45 + sin(yaw) * 0.3,
          hy = HIGH + rock + 1.12
        for (let i = 0; i <= 18; i++) {
          const f = i / 18,
            c = f * f * bend
          put(
            mix(hx, tip[0], f),
            mix(hy, HIGH + 2.7, f) - c * 1.1,
            mix(hz, tip[2], f),
            0.1 - f * 0.05,
            i < 4 ? 0x2a2440 : 0xe07a3a,
            0.4,
          )
        }
        if (phase !== "show") {
          const n = min(90, 12 + round(dist() * 2)),
            sag = phase === "fight" ? 0.1 + (1 - tension) * 0.7 : 1.3
          for (let i = 1; i < n; i++) {
            const f = i / n
            put(
              mix(tip[0], fx, f),
              max(0.03, mix(tip[1], fy, f) - sin(f * PI) * sag),
              mix(tip[2], fz, f),
              0.045 + f * dist() * 0.0016,
              tension > 0.85 && phase === "fight" ? 0xff7a5a : 0xfff6ec,
              0.9,
            )
          }
        }
        if (phase === "fight" && on) {
          // A shape in the water, or right out of it.
          const s = 0.5 + min(1.6, weight * 0.05)
          for (let i = 0; i < 5; i++)
            put(
              fx + sx * (i - 2) * 0.3 * s,
              leap ? fy + sin(i * 0.8) * 0.3 : 0.02,
              fz + sz * (i - 2) * 0.3 * s,
              (0.5 - abs(i - 2) * 0.1) * s,
              leap ? on.ink : 0x24507c,
              leap ? 0.4 : 0.1,
            )
        }
        // Where they are feeding: rings, and the odd splash.
        for (let i = 0; i < 22; i++) {
          const a = i * 2.4 + floor_(now * 0.7 + i * 0.13) * 1.9,
            q = (now * 0.7 + i * 0.13) % 1,
            r = 1 + (i % 5) * 0.9
          put(
            hot[0] + cos(a) * r,
            0.06 + (i % 3 ? 0 : sin(q * PI) * 0.8),
            hot[1] + sin(a) * r,
            i % 3 ? 0.3 + q * 0.5 : 0.34,
            i % 3 ? 0xbfe8ff : 0xfff6ec,
            0.8,
          )
        }
        // Gulls know before anybody.
        for (let i = 0; i < 4; i++) {
          const a = now * 0.7 + i * 1.6,
            gx = hot[0] + cos(a) * (3 + i * 0.6),
            gz = hot[1] + sin(a) * (3 + i * 0.6),
            gy = 3.4 + sin(now * 1.3 + i * 2) * 1.2,
            flap = sin(now * 9 + i * 3) * 0.3
          put(gx, gy, gz, 0.34, 0xfff6ec, 0.4)
          for (const q of [-1, 1])
            put(
              gx + cos(a) * q * 0.42,
              gy + 0.1 + flap,
              gz + sin(a) * q * 0.42,
              0.26,
              0xdfe6f0,
              0.4,
            )
        }
        // Where a cast this hard would come down.
        if (phase === "wind") {
          const v = (7 + power * 17) * long,
            up = 6 + power * 5,
            air = (up + Math.sqrt(up * up + 26 * (HIGH + 2.2))) / 13,
            r = v * air
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * PI * 2 + now
            put(
              X + sx * r + cos(a) * 1.6,
              0.12,
              Z + sz * r + sin(a) * 1.6,
              0.3,
              power > 0.9 ? 0x7ee0a0 : 0xffd04a,
              1,
            )
          }
        }
      })
      const far = phase === "aim" || phase === "wind" || phase === "show",
        ahead = far ? 9 : min(26, dist() * 0.75),
        back = phase === "show" ? -4.4 : 4.6,
        ex = X - sx * back - cos(yaw) * (phase === "show" ? 1 : 1.5),
        ez = Z - sz * back + sin(yaw) * (phase === "show" ? 1 : 1.5)
      const [ey, lk] = eye(
        dt,
        [ex, HIGH + 2.9 + (far ? 0 : 0.5), ez],
        phase === "show"
          ? [X + sx * 0.5, HIGH + 1.3, Z + sz * 0.5]
          : [X + sx * ahead, far ? HIGH + 1.2 : 0.4, Z + sz * ahead],
        phase === "show" ? 0.8 : 1,
      )
      return {
        eye: ey,
        look: lk,
        fov: phase === "fight" ? 44 : 48,
        room: false,
        on: [X, HIGH + 1.4, Z],
      }
    },
    shown: () => ({
      big: free ? String(score) : clock(left),
      rows: [
        free ? "" : `${score.toLocaleString("en-US")} points`,
        caught ? `${caught} caught` : "",
        `Bait: ${baits[bait].name}`,
        phase === "fight" ? `${round(dist())} m of line out` : "",
      ],
      bar:
        phase === "wind"
          ? power
          : phase === "fight"
            ? min(1, tension)
            : undefined,
      good:
        phase === "wind"
          ? [0.9, 1]
          : phase === "fight"
            ? [0.2, 0.86]
            : undefined,
      bad: phase === "fight" && (tension > 0.86 || tension < 0.14),
      goal:
        phase === "aim"
          ? "Hold to wind up, let go to cast"
          : phase === "wait"
            ? "Wait for the float"
            : phase === "nibble"
              ? dip > 0.3
                ? "Now!"
                : "Not yet…"
              : phase === "fight"
                ? tension > 0.86
                  ? "Too tight. Let go"
                  : tension < 0.14
                    ? "Too loose. Reel"
                    : abs(veer) > 0.35
                      ? `It’s going ${veer > 0 ? "left" : "right"}. Lean the other way`
                      : "Reel while it rests"
                : undefined,
      to: null,
    }),
    drop() {
      kit.drop()
      body.drop()
      wet.drop()
    },
  }
}
