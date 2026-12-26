import { bossing, type Art } from "./bossing"
import { gunplay } from "./gunplay"
import {
  BETTER,
  betterAt,
  collar,
  fences,
  guns_,
  stands,
  works,
  type Built,
} from "./works"
import { framed, posed, type Posed } from "./lineup"
import {
  armLevel,
  armPaint,
  arms,
  modelOf,
  armOf,
  sharp,
  type Arm,
  type Kind,
} from "./arms"
import type { Bit, Engine, Free, Prop } from "./engine"
import { ease, gait, HITLONG, stance, struck, turned } from "./figures"
import {
  cutout,
  dressArm,
  fitted,
  fittings,
  perkOf,
  refit,
  reticleOf,
  sightLine,
  snackOf,
  snacks,
  supplies,
  perks as every,
  tossOf,
  tosses,
  wearing,
  type Fitted,
  type Reticle,
  type SnackId,
  type TossId,
  type Worn,
} from "./gear"
import type { Herd } from "./herd"
import {
  foes,
  ship,
  type Base,
  type Foe,
  type FoeSpec,
  type Site,
} from "./invaders"
import { trained } from "./corps"
import { lay, R } from "./lay"
import type { SoundName } from "./sound"
import type { Tops } from "./tops"
import type { Ground } from "./walk"
import { hasLearned, type Deed, type Tab } from "./mastery"
import { dressed, type Look } from "./wardrobe"
import {
  bite,
  crew,
  crowd,
  mods,
  stars,
  stories,
  toughness,
  lineup,
  WAVES,
  ways,
  type Node,
  type When,
} from "./waves"

// Holding a landmark against whatever comes out of the sky. Everything here is
// the game itself: Defend.tsx puts the numbers and the buttons around it.
const { sin, cos, max, min, hypot, atan2, PI, abs, floor, round, sqrt, exp } =
  Math
const random = () => Math.random()
type V3 = [number, number, number]
export { R, WAVES }
// Where in a reload pressing it again snaps it shut.
export const CRISP = [0.5, 0.68] as const
// Good timing makes the green a little wider at both ends.
export const crispAt = (n: number) =>
  [CRISP[0] - n * 0.03, CRISP[1] + n * 0.04] as const
// What each kind of blaster can do once it is charged, and for how long.
export const specials: Record<
  Kind,
  { name: string; line: string; secs: number }
> = {
  ray: {
    name: "Dead eye",
    line: "Every shot finds a weak spot, and none of them cost anything",
    secs: 6,
  },
  cone: { name: "Ring of fire", line: "Everything near you cooks", secs: 8 },
  chain: { name: "Thunderstorm", line: "It looks for them", secs: 5 },
  arc: {
    name: "Heavy rain",
    line: "Fourteen shells where you look",
    secs: 2.8,
  },
  rocket: {
    name: "Grand finale",
    line: "Ten rockets that know the way",
    secs: 1.6,
  },
  home: { name: "Migration", line: "Sixteen of them, all at once", secs: 1.6 },
  disc: {
    name: "Halo",
    line: "Four discs go round you and don’t stop",
    secs: 9,
  },
  orb: {
    name: "Drain",
    line: "Pulls the whole street in, then lets go",
    secs: 3.6,
  },
}
const HOME = 3.4,
  HP = 100,
  MOST = 46,
  SIDE = 260,
  BUBBLE = 4.6
// How hard they are at each of the ten levels. Four is about fair.
export const toughAt = (level: number) => {
  const n = level - 1
  return {
    hp: 0.72 + n * 0.085,
    hurt: 0.55 + n * 0.115,
    many: 0.8 + n * 0.05,
    quick: 1 + max(0, n - 3) * 0.02,
    // How often they duck out of the way of a sight.
    dodge: max(0, n - 2) * 0.24,
    pay: 0.8 + n * 0.1,
  }
}
// The ways to play. The last four have no landmark to hold: they come for you.
export type Rule =
  | "story"
  | "endless"
  | "bosses"
  | "draft"
  | "raid"
  | "show"
  | "rush"
  | "zone"
  | "lone"
// What makes today's raid different from yesterday's. Two at a time.
export type Quirk =
  | "glass"
  | "moon"
  | "crowd"
  | "thrift"
  | "charged"
  | "bare"
  | "fast"
  | "sharp"
  | "late"
  | "bold"
  | "frail"
  | "hungry"
  | "armed"
  | "bossy"
export const quirks: Record<Quirk, [name: string, line: string]> = {
  glass: ["Glass", "Everything hits twice as hard, them included"],
  moon: ["Low gravity", "You come down when you feel like it"],
  crowd: ["Full house", "Half again as many, a third softer"],
  thrift: ["Short supply", "Half the spare shots, twice the scrap"],
  charged: ["Overcharged", "Specials fill three times as fast"],
  bare: ["No tools", "Nothing can be built. Zaps pay half again"],
  fast: ["Double time", "They’re quicker. So are you"],
  sharp: ["Bullseye", "Weak spots take double, the rest takes less"],
  late: ["Short breaks", "A third of the rest between waves"],
  bold: ["Promotions", "Captains in every wave, and more than one"],
  frail: ["Thin shield", "The landmark starts at half"],
  hungry: ["Skipped lunch", "Snacks do half, and health stays gone"],
  armed: ["Bubble wrap", "One in four comes in a bubble"],
  bossy: ["Uninvited", "A boss drops by every third wave"],
}
// The ones somebody can ask for, in any game, for more pay.
export const heats: Quirk[] = [
  "fast",
  "late",
  "bold",
  "frail",
  "hungry",
  "armed",
  "bossy",
  "crowd",
]
export const heated = (n: number) => 1 + n * 0.2
export const quirksOn = (day: number): [Quirk, Quirk] => {
  const all = Object.keys(quirks) as Quirk[],
    a = (day * 5) % all.length,
    b = (a + 1 + ((day * 3) % (all.length - 1))) % all.length
  return [all[a], all[b]]
}
export const loose_ = (r: Rule) => /show|rush|zone|lone/.test(r)
export const LIMITS: Partial<Record<Rule, number>> = {
  show: 480,
  rush: 150,
  zone: 180,
}
export type Enemy = {
  kind: Base
  // Which of them it really is. The kind is only how it behaves.
  sort: Foe
  // Until it does its own thing again.
  quirk: number
  s: FoeSpec
  id: number
  x: number
  y: number
  z: number
  yaw: number
  hp: number
  full: number
  pace: number
  beat: number
  hurt: number
  cold: number
  // Stuck in foam, or off its feet.
  held: number
  lift: number
  // Seconds until it lands, then until it can strike again.
  fall: number
  wait: number
  // After the person rather than the landmark.
  mad: boolean
  arm: number
  spin: number
  // Where it was a while ago, and how long ago that was.
  wx: number
  wz: number
  wt: number
  // Whether it has a clear throw at the landmark, and when it last looked.
  clear: boolean
  asked: number
  // How many it has thrown. After a few it loses patience and walks in.
  tosses: number
  // What it is in the middle of, how long that has left, and where it is aimed.
  mode: number
  t: number
  ax: number
  az: number
  // Smoldering, chilled through, lit up, and stepping aside.
  burn: number
  char: number
  chill: number
  lit: number
  dodge: number
  side: number
  // A boss's own attack: which one, how long until the next part, whether it has let
  // go, how many so far, and how long it has left underground. See bossing.ts.
  art: Art | null
  cue: number
  let: boolean
  turns: number
  dug: number
  // How far a boss has been pushed, or how much of a bubble is left.
  rage: number
  bubble: number
  // A captain is bigger, tougher and worth more.
  cap: boolean
  size: number
  quick: number
  gone: boolean
  // Worked up by somebody with a flag, and what it has helped itself to.
  hyped: number
  stole: number
}
type ShotKind = "arc" | "rocket" | "home" | "disc" | "orb" | "foe" | TossId
type Shot = {
  kind: ShotKind
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  arm: Arm | null
  hurt: number
  ink: number
  seen: number[]
  // How hard it falls, and whether it is made of snow.
  drop: number
  icy: boolean
  to: Enemy | null
  stuck: boolean
  // Which blaster it came out of, and whether it is only a piece of one.
  from: number
  bit: boolean
}
type Trace = {
  ax: number
  ay: number
  az: number
  bx: number
  by: number
  bz: number
  ink: number
  life: number
  wide: number
  bent: boolean
}
type Tower = {
  kind: Built
  level: number
  // Shut off by somebody nearby.
  jam: number
  x: number
  y: number
  z: number
  yaw: number
  wait: number
  hp: number
  full: number
  base: Prop
  head: Prop | null
}
type Fence = {
  live: boolean
  tick: number
  x: number
  y: number
  z: number
  yaw: number
  hp: number
  full: number
  prop: Prop
  cells: number[]
}
// Something lying on the ground that does something to whoever is near it.
type Patch = {
  kind: "fog" | "ice" | "magnet" | "decoy" | "trap"
  // For something waiting to be stepped in: how hard, and whose.
  hurt?: number
  from?: number
  x: number
  y: number
  z: number
  r: number
  life: number
  hp: number
  prop: Prop | null
}
type GiftKind = SnackId | "ammo" | "double" | "mend" | "jump"
type Gift = {
  kind: GiftKind
  x: number
  y: number
  z: number
  life: number
  prop: Prop
}
const ink = 0x1a1433,
  red = 0xc5203a,
  cream = 0xfff1e2,
  gold = 0xffd04a,
  steel = 0x8f88a0,
  mint = 0x7addd6
const beaconOf = (level: number): Bit[] => [
    [0, 0, 0, 3.2, 0.3, 3.2, 0xd8c8b8],
    [0, 0.3, 0, 2.4, 0.3, 2.4, cream],
    [0, 0.6, 0, 1.2, 0.9, 1.2, red],
    [0, 0.7, 0.61, 0.7, 0.5, 0.03, cream, 0.5],
    [0, 1.5, 0, 0.8, 0.2, 0.8, steel],
    [0, 1.7, 0, 0.44, 1.5, 0.44, 0x9fe8f0, 1],
    // One gold collar for every time it has been improved.
    ...Array.from({ length: level }, (_, i): Bit => [
      0,
      1.9 + i * 0.42,
      0,
      0.72,
      0.14,
      0.72,
      gold,
      0.6,
    ]),
    [0, 3.2, 0, 0.8, 0.2, 0.8, steel],
    [0, 3.4, 0, 0.3, 0.6, 0.3, gold, 1],
  ],
  pylon: Bit[] = [
    [0, 0, 0, 0.9, 0.24, 0.9, 0x5a5288],
    [0, 0.24, 0, 0.44, 0.9, 0.44, cream],
    [0, 1.14, 0, 0.6, 0.12, 0.6, 0x5a5288],
    [0, 1.26, 0, 0.36, 0.5, 0.36, 0x9fe8f0, 1],
  ],
  stump: Bit[] = [
    [0, 0, 0, 0.9, 0.24, 0.9, 0x3a3358],
    [0, 0.24, 0, 0.44, 0.34, 0.44, 0x8a8078],
    [0.3, 0.2, 0.3, 0.5, 0.2, 0.3, 0x6a6068, 0, 0.6],
    [0, 0.58, 0, 0.16, 0.12, 0.16, 0xff5f78, 1],
  ],
  // Pulls up between waves with everything somebody could want.
  cart: Bit[] = [
    [0, 0.5, 0, 2.2, 1, 3.4, red],
    [0, 1.5, 0, 2.3, 0.14, 3.5, cream],
    ...[-1, 1].flatMap((x): Bit[] =>
      [-1.5, 1.5].map((z): Bit => [x, 1.6, z, 0.1, 1.5, 0.1, steel]),
    ),
    ...[-1.4, -0.7, 0, 0.7, 1.4].map((z, i): Bit => [
      0,
      3.05,
      z,
      2.8,
      0.2,
      0.7,
      i % 2 ? cream : red,
    ]),
    [1.12, 0.8, 0, 0.04, 0.44, 2.2, cream, 0.6],
    [0.5, 1.64, -0.8, 0.6, 0.4, 0.6, gold, 0.4],
    [0.5, 1.64, 0.1, 0.5, 0.3, 0.9, 0x9a4a2a],
    [0.5, 1.64, 1, 0.5, 0.6, 0.4, 0x4a90e2, 0.3],
    [0, 2.7, 0, 0.3, 0.24, 0.3, 0xfff0be, 1],
    ...[-1.1, 1.1].flatMap((x): Bit[] => [
      [x, 0, -1, 0.2, 0.9, 0.7, ink],
      [x, 0.1, -1, 0.2, 0.7, 0.9, ink],
      [x, 0, 1, 0.2, 0.9, 0.7, ink],
      [x, 0.1, 1, 0.2, 0.7, 0.9, ink],
    ]),
  ]
const gifts: Record<Exclude<GiftKind, SnackId>, Bit[]> = {
  ammo: [
    [0, 0, 0, 0.9, 0.6, 0.7, 0x4a8a6e, 0.4],
    [0, 0.6, 0, 0.96, 0.12, 0.76, gold, 0.8],
    [0, 0.2, 0.36, 0.4, 0.2, 0.02, cream, 1],
  ],
  double: [
    [-0.2, 0, 0, 0.3, 1, 0.3, gold, 0.9],
    [0.24, 0, 0, 0.3, 1, 0.3, red, 0.9],
  ],
  mend: [
    [0, 0, 0, 0.9, 0.7, 0.4, 0x9fe8f0, 0.9],
    [0, -0.24, 0, 0.5, 0.3, 0.4, 0x9fe8f0, 0.9],
  ],
  jump: [
    [0, 0, 0, 1, 1, 0.3, red, 0.7],
    [-0.3, 0.2, 0.17, 0.12, 0.6, 0.04, cream, 1],
    [0.3, 0.2, 0.17, 0.12, 0.6, 0.04, cream, 1],
    [0, 0.2, 0.17, 0.12, 0.4, 0.04, cream, 1],
    [0, 0.12, 0.17, 0.6, 0.12, 0.04, cream, 1],
  ],
}
export type Told = {
  phase: "pick" | "rest" | "wave" | "over"
  wave: number
  left: number
  rest: number
  shield: number
  most: number
  sides: number[]
  hp: number
  full: number
  armor: number
  down: number
  downs: number
  scrap: number
  ammo: number
  mag: number
  // What is in the bag for it, or nothing if it never runs out.
  spare: number | null
  loading: number
  arm: number
  kit: string[]
  fits: Record<string, Fitted>
  reticle: Reticle
  aiming: boolean
  toss: TossId
  tosses: Partial<Record<TossId, number>>
  snacks: Record<SnackId, number>
  eating: number
  combo: number
  hype: number
  dash: boolean
  double: number
  quick: number
  hot: number
  turrets: number
  walls: number
  fields: number
  zaps: number
  first: boolean
  rule: Rule
  // Seconds left, or gone, and the points for the ones that are about points.
  clock: number
  points: number
  // Which blaster of how many, and how many more until the next.
  step: number[] | null
  ring: { x: number; z: number; left: number; inside: boolean } | null
  // Rounds left from a perfect reload.
  crisp: number
  // The blaster's special: how full, 0 to 100, and seconds left of it.
  special: number
  going: number
  air: boolean
  // What pressing E would do right here.
  use: "" | "Mend" | "Open the cart" | "Make it better"
  // What that would cost.
  worth: number
  jammed: boolean
  boss: { name: string; hp: number; rage: number } | null
  // The wave being played, or the one that is next.
  node: { name: string; line: string; boss: boolean }
  perks: Record<string, number>
  // What the cart is offering: perks still to choose, and the ways on.
  deal: string[]
  picks: number
  routes: Node[]
  route: number
}
export type Hands = {
  x: number
  y: number
  // How far the view has been turned since last time, in radians.
  turn: number
  tip: number
  fire: boolean
  aim: boolean
  run: boolean
  use: boolean
  touch: boolean
  auto: boolean
}
export const still = (): Hands => ({
  x: 0,
  y: 0,
  turn: 0,
  tip: 0,
  fire: false,
  aim: false,
  run: false,
  use: false,
  touch: false,
  auto: false,
})
type Built3 = Pick<
  Engine,
  "height" | "make" | "figure" | "swarm" | "herd" | "empty" | "traffic" | "fell"
> &
  Partial<Pick<Engine, "flash">>
const kinds = Object.keys(foes) as Foe[],
  slotOf = Object.fromEntries(kinds.map((k, i) => [k, i])) as Record<
    Foe,
    number
  >
const turn = (a: number) => ((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
export const cardOf = (id: string) => {
  const [kind, a, b] = id.split(":")
  if (kind === "arm") {
    const v = armOf(a)
    return {
      name: v.name,
      line: v.line,
      tag: "New blaster",
      most: 0,
      arm: a,
      part: undefined as string | undefined,
    }
  }
  if (kind === "part") {
    const f = fittings.find((v) => v.id === b)!
    return {
      name: f.name,
      line: f.line,
      tag: "For your " + armOf(a).name.replace(/^The /, "").toLowerCase(),
      most: 0,
      arm: a,
      part: b as string | undefined,
    }
  }
  return { ...perkOf(id), arm: "", part: undefined as string | undefined }
}
export const nodeName = (n: Node | undefined) =>
  !n
    ? { name: "", line: "", boss: false }
    : {
        name:
          n.name ??
          (n.boss
            ? n.boss.map((b) => foes[b].name).join(" and ")
            : mods[n.mod].name),
        line: n.line ?? (n.boss ? foes[n.boss[0]].tell : mods[n.mod].line),
        boss: !!n.boss,
      }
export function siege(w: {
  engine: Built3
  ground: Ground
  tops: Tops | null
  site: Site
  level: number
  rule: Rule
  // Whether they come quicker than they should, or there are too many.
  hurry?: boolean
  packed?: boolean
  when: When
  seed: number
  quirks?: Quirk[]
  // How many of those somebody asked for.
  heat?: number
  kit: string[]
  // Which grenades are theirs, and everything they have on.
  owned: TossId[]
  worn: Worn
  look: Look
  first: boolean
  most: number
  // Whether the picture is taller than it is wide.
  upright?(): boolean
  sfx(s: SoundName): void
  shout(text: string, long?: number): void
  // For the field guide: who turned up, and who somebody zapped.
  met?(who: Foe): void
  got?(who: Foe): void
  over(won: boolean): void
}) {
  const { engine, tops } = w,
    tr = trained(),
    [green, spent_] = crispAt(tr.crisp),
    [cx, cz] = w.site.at,
    // Bosses climb by themselves, so the level leans on them less.
    hard = toughAt(w.rule === "bosses" ? 1 + (w.level - 1) * 0.5 : w.level),
    solo = loose_(w.rule),
    tale = w.rule === "story",
    limit = LIMITS[w.rule] ?? 0,
    dark = w.when === "night",
    snowy = w.when === "snow",
    land = lay(engine, w.ground, tops, w.site.at),
    { homeY, floorAt, open, solid, cellOf, doors, fenced } = land,
    most = round(w.most * (1 + w.worn.beacon * 0.12)),
    story = stories[w.site.id] ?? stories.capitol
  // ---------------------------------------------------------------- what's there
  const dust = engine.swarm(2300),
    heart = engine.make(beaconOf(w.worn.beacon), "bright"),
    mother = engine.make(ship, "bright"),
    wagon = engine.make(cart, "bright"),
    me = engine.figure(
      wearing(dressed({ ...w.look, hand: "none", trail: "none" }), w.worn),
    ),
    fits = fitted(),
    paint = armPaint(),
    perk: Record<string, number> = {},
    has = (id: string) => perk[id] ?? 0,
    odd = new Set(w.quirks ?? []),
    // From scratch, everything is found along the way: which blasters, what is
    // on them, and how sharp they are.
    draft = w.rule === "draft",
    found: Record<string, Fitted> = {},
    gunOf = (id: string, on: Fitted | undefined, level: number) => {
      const base = armOf(id),
        a = refit(sharp(base, level), on),
        bits = dressArm(id, modelOf(base, paint[id]), on)
      return {
        a,
        ammo: 0,
        // The first one never runs dry.
        spare: base.price ? 0 : Infinity,
        hot: 0,
        reticle: reticleOf(id, on),
        line: sightLine(modelOf(base, paint[id]), on),
        prop: engine.make(bits, "bright"),
        smart: hasLearned(id),
        // Who it is still pointed at and for how long, and what the sun has
        // put back in it so far.
        onto: 0,
        warm: 0,
        sun: 0,
        // Rounds left from a perfect reload, hits since the last jolt, who the
        // last hit was on and how many in a row, and shots so far.
        crisp: 0,
        jolts: 0,
        last: 0,
        same: 0,
        shots: 0,
        used: 0,
        // How full its special is, and how long it has been put away.
        charge: 0,
        away: 0,
        tab: { xp: 0, d: {} } as Tab,
      }
    },
    kit = (draft ? ["zapper"] : w.kit).map((id) =>
      gunOf(id, draft ? undefined : fits[id], draft ? 0 : armLevel(id)),
    )
  type Gun = (typeof kit)[number]
  // Traded away, but what they did still counts.
  const gone: Gun[] = []
  const magOf = (g: Gun) => round(g.a.mag * (1 + has("deep") * 0.25)),
    bagOf = (g: Gun) =>
      g.spare === Infinity
        ? Infinity
        : round(
            magOf(g) * (g.a.mag < 8 ? 9 : 7) * (odd.has("thrift") ? 0.5 : 1),
          ),
    refill = (g: Gun, share: number) => {
      g.spare = min(bagOf(g), g.spare + round(bagOf(g) * share))
    }
  kit.forEach((k) => {
    k.ammo = magOf(k)
    k.spare = bagOf(k)
    k.prop.show(false)
  })
  heart.at(cx, homeY, cz)
  heart.show(!solo)
  // Four posts hold the shield up, one on each side.
  const posts = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * PI * 2 + PI / 4,
      x = cx + sin(a) * HOME * 1.25,
      z = cz + cos(a) * HOME * 1.25,
      up = engine.make(pylon, "bright"),
      gone = engine.make(stump, "bright"),
      y = open(x, z, homeY) ? floorAt(x, z, homeY) : homeY
    up.at(x, y, z, a)
    gone.at(x, y, z, a)
    gone.show(false)
    up.show(!solo)
    return { x, y, z, hp: SIDE, up, gone }
  })
  // The cart stops at the first clear spot off to one side.
  let wx = cx + 7,
    wz = cz,
    wyaw = 0
  for (let i = 0; i < 24; i++) {
    const a = (i / 12) * PI * 2 + 0.6,
      r = i < 12 ? 7.5 : 10,
      x = cx + sin(a) * r,
      z = cz + cos(a) * r
    if (
      open(x, z, homeY) &&
      open(x + 1.5, z, homeY) &&
      open(x, z + 1.5, homeY)
    ) {
      wx = x
      wz = z
      wyaw = a + PI / 2
      break
    }
  }
  wagon.at(wx, floorAt(wx, wz, homeY), wz, wyaw)
  wagon.show(false)
  engine.empty([cx - R, cx + R, cz - R, cz + R])
  engine.traffic(false)
  // Nothing growing right on top of the thing they're guarding.
  engine.fell((x, _y, z) => hypot(x - cx, z - cz) < 13)
  const herds: (Herd | null)[] = kinds.map(() => null),
    counts = new Int32Array(kinds.length),
    spare: Enemy[] = [],
    list: Enemy[] = [],
    shots: Shot[] = [],
    traces: Trace[] = [],
    towers: Tower[] = [],
    walls: Fence[] = [],
    patches: Patch[] = [],
    loot: Gift[] = []
  // Specks: where, how fast, what color, how long and how big, end to end.
  const SPECKS = 700,
    sp = new Float32Array(SPECKS * 8),
    si = new Uint32Array(SPECKS)
  let specks = 0
  let phase: Told["phase"] = "pick",
    wave = 0,
    rest = 0,
    queue: Foe[] = [],
    due = 0,
    shield = odd.has("frail") ? most * 0.5 : most,
    scrap = 120 + w.worn.tools * 50,
    zaps = 0,
    ids = 0,
    clock = 0,
    double = 0,
    sugar = 0,
    alarmed = 0,
    front = random() * 6.28,
    lastHit = -9,
    lastWeak = -9,
    lastOut = -9,
    painFrom = 0,
    painAt = -9,
    done = false,
    combo = 0,
    comboT = 0,
    hype = 0,
    hits = 0,
    downs = 0,
    // The cart.
    deal: string[] = [],
    picks = 0,
    routes: Node[] = [],
    route = 0,
    node: Node = { mod: "plain" },
    // Where they are headed: the landmark, or whoever is playing.
    mx = cx,
    mz = cz,
    my = homeY,
    led = 0,
    played = 0,
    points = 0,
    // The ring to stand in, and how long it stays put.
    zx = cx,
    zz = cz,
    zy = homeY,
    zt = 0,
    inside = false,
    held_ = 0,
    // How many more until the next blaster.
    need = 0,
    using: (typeof kit)[number] | null = null,
    tried = false,
    aloft = false,
    slid = -9,
    burst: number[] = [],
    specials_ = 0,
    // The special that is going, and how long it has left.
    act: {
      g: Gun
      t: number
      tick: number
      x: number
      y: number
      z: number
    } | null = null,
    saved = !tr.second,
    fifth = 0
  // How far along it is, for how tough they are.
  const age = () => (w.rule === "bosses" ? 2 + wave * 1.7 : wave)
  const toss: Partial<Record<TossId, number>> = {},
    snack: Record<SnackId, number> = {
      brat: 1,
      curds: 1,
      custard: 0,
      shield: 0,
    }
  w.owned.forEach((id) => (toss[id] = 2 + tr.pockets))
  if (tr.pockets)
    for (const id of Object.keys(snack) as SnackId[]) snack[id] += tr.pockets
  let thrown: TossId = w.owned[0] ?? "freeze",
    eating: SnackId | null = null,
    eaten = 0
  // The person.
  let stand_: Posed | null = null
  const start = doors.length ? doors[floor(random() * doors.length)][2] : 0
  let x = cx + sin(start) * 7,
    z = cz + cos(start) * 7,
    y = floorAt(x, z, homeY),
    vy = 0,
    yaw = start,
    pitch = 0.02,
    climb = 0,
    pace = 0,
    ux_ = 0,
    uz_ = 0,
    beat = 0,
    hp = HP,
    pulse = 0,
    mutter = 2,
    armor = 0,
    down = 0,
    sore = 0,
    flinch = 0,
    fallen = 0,
    arm = 0,
    since = 9,
    spin = 0,
    loading = 0,
    recoil = 0,
    bloom = 0,
    shake = 0,
    swap = 0,
    punch = 0,
    dashT = 0,
    dashWait = 0,
    dashX = 0,
    dashZ = 0,
    slide = false,
    duck = 0,
    icy = 0,
    safe = 0,
    lens = 60,
    first = w.first,
    ads = 0,
    // Jumping: how lately it was asked for, how long since the ground, and
    // whether the second one has gone.
    hop = 9,
    off = 0,
    twice = false,
    vault: { t: number; from: V3; to: V3 } | null = null,
    // Until the next shot, and whether the trigger was down last time.
    cool = 0,
    pulled = false,
    // How far the blaster trails behind the view.
    sprinting = false,
    lagX = 0,
    lagY = 0,
    tilt = 0,
    // What has been done to whoever was hit last, for the number by the sights.
    dealt = 0,
    dealtAt = -9,
    prompt: Told["use"] = ""
  const eye: V3 = [x, y + 3, z],
    muzzle: V3 = [x, y + 1.6, z],
    way: V3 = [0, 0, 1],
    // The answer to the last question asked of look(), written over each time.
    got = { at: 0, hit: null as Enemy | null, weak: false },
    // The same for whatever is in the sights right now.
    mark = { hit: null as Enemy | null, weak: false, at: 90 }
  if (!open(x, z, homeY)) {
    x = cx + 4
    z = cz
    y = floorAt(x, z, homeY)
  }
  const gp = gunplay({
    make: (b, h) => engine.make(b, h),
    look: w.look,
    sfx: (s) => w.sfx(s),
    floor: (px, pz) => floorAt(px, pz, y),
  })
  const gun = () => kit[arm],
    full = () => HP + has("tough") * 20 + tr.health * 10,
    room = (n: number) => n + w.worn.pack
  const speck = (
    px: number,
    py: number,
    pz: number,
    vx: number,
    vy_: number,
    vz: number,
    c: number,
    life: number,
    size: number,
  ) => {
    if (specks >= SPECKS) return
    const k = specks * 8
    sp[k] = px
    sp[k + 1] = py
    sp[k + 2] = pz
    sp[k + 3] = vx
    sp[k + 4] = vy_
    sp[k + 5] = vz
    sp[k + 6] = life
    sp[k + 7] = size
    si[specks++] = c
  }
  const puff = (
    px: number,
    py: number,
    pz: number,
    n: number,
    c: number,
    hard_ = 1,
    size = 0.2,
  ) => {
    for (let i = 0; i < n; i++) {
      const a = random() * PI * 2,
        v = (1 + random() * 4.5) * hard_
      speck(
        px,
        py,
        pz,
        cos(a) * v,
        (0.5 + random() * 4.5) * hard_,
        sin(a) * v,
        c,
        0.45 + random() * 0.6,
        size * (0.6 + random() * 0.8),
      )
    }
  }
  const line = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    c: number,
    life: number,
    wide: number,
    bent = false,
  ) => {
    if (traces.length > 40) return
    traces.push({ ax, ay, az, bx, by, bz, ink: c, life, wide, bent })
  }
  // ----------------------------------------------------------------- them
  const set = (
    kind: Foe,
    fx: number,
    fz: number,
    fall: number,
    cap = false,
  ) => {
    const s = foes[kind],
      mod = mods[node.mod],
      boss = !!s.boss,
      grown = toughness(age()),
      size = s.size * (cap ? 1.35 : 1),
      hpNow =
        s.hp *
        hard.hp *
        (boss
          ? (0.5 + min(age(), 20) * 0.075) * max(1, grown / 2.4)
          : grown * mod.hp) *
        (odd.has("crowd") ? 0.67 : 1) *
        (cap ? 3 : 1),
      gy = floorAt(fx, fz, w.ground.low(fx, fz) ?? homeY),
      e: Enemy = spare.pop() ?? ({} as Enemy)
    e.kind = s.like ?? (kind as Base)
    e.sort = kind
    e.s = s
    e.id = ++ids
    e.x = fx
    e.z = fz
    e.y = gy + (s.high ?? 0)
    e.yaw = atan2(cx - fx, cz - fz)
    e.hp = e.full = hpNow
    e.pace = 0
    e.beat = random() * 6
    e.hurt = e.cold = e.held = e.lift = e.hyped = e.stole = 0
    e.burn = e.char = e.chill = e.lit = e.dodge = e.side = 0
    e.quirk = 2 + random() * 3
    e.fall = s.high ? 0 : fall
    e.wait = 1 + random() * 2
    e.mad =
      solo ||
      (e.kind === "skitter"
        ? random() < 0.55
        : e.kind === "gnat" || e.kind === "ram"
          ? random() < 0.75
          : random() < 0.18)
    e.arm = 0
    e.spin = random() < 0.5 ? -1 : 1
    e.wx = fx
    e.wz = fz
    e.wt = clock
    e.clear = false
    e.asked = -9
    e.tosses = 0
    e.mode = 0
    e.t = boss ? 4 : 2 + random() * 3
    e.ax = fx
    e.az = fz
    e.rage = 0
    e.art = null
    e.cue = 3 + random() * 1.5
    e.let = false
    e.turns = floor(random() * 2)
    e.dug = 0
    e.bubble =
      e.kind === "warden" || cap
        ? 160 * grown
        : odd.has("armed") && !boss && s.tall > 1 && random() < 0.25
          ? 70 * grown
          : 0
    e.cap = cap
    e.size = size
    e.quick =
      mod.speed *
      hard.quick *
      (odd.has("fast") ? 1.25 : 1) *
      (w.hurry ? 1.14 : 1) *
      (0.94 + random() * 0.12) *
      (1 + max(0, wave - 12) * 0.008)
    e.gone = false
    list.push(e)
    w.met?.(kind)
    if (boss) {
      w.shout(s.name, 2200)
      w.sfx("bellow")
    }
    return e
  }
  const place = (kind: Foe) => {
    // Mostly from one side, so a front forms, with a few from elsewhere.
    let from: [number, number, number] | null = null,
      least = 9
    const away = random() < 0.24
    for (let i = 0; i < 6 && doors.length; i++) {
      const d = doors[floor(random() * doors.length)],
        off = away ? random() : abs(turn(d[2] - front))
      if (off < least) {
        least = off
        from = d
      }
    }
    const cap =
      !foes[kind].boss &&
      !foes[kind].high &&
      wave > (odd.has("bold") ? 1 : 6) &&
      random() <
        (node.mod === "elite" ? 0.07 : 0.018) * (odd.has("bold") ? 3.5 : 1) &&
      list.filter((e) => e.cap).length < (odd.has("bold") ? 3 : 1)
    if (/gnat/.test(foes[kind].like ?? kind) && list.length) {
      // Next to the last of them, so they stay a cloud.
      const last = list[list.length - 1]
      if (last.sort === kind)
        return set(
          kind,
          last.x + random() * 3 - 1.5,
          last.z + random() * 3 - 1.5,
          0,
        )
    }
    return set(kind, from?.[0] ?? cx + 40, from?.[1] ?? cz, 1, cap)
  }
  const mid = (e: Enemy) => e.y + e.s.tall * 0.52,
    // Digging, and out of reach.
    under_ = (e: Enemy) => (e.kind === "gopher" && e.mode === 0) || e.dug > 0,
    // Whether the soft spot can be got at just now.
    bare = (e: Enemy) =>
      e.kind === "ram" || e.kind === "plow"
        ? e.mode === 3
        : e.kind === "chief"
          ? e.mode > 0 || e.arm > 0
          : true
  const drop = (
    kind: GiftKind,
    gx: number,
    gz: number,
    gy: number,
    life = 18,
  ) => {
    if (loot.length > 5) return
    loot.push({
      kind,
      x: gx,
      y: gy,
      z: gz,
      life,
      prop: engine.make(
        kind in gifts
          ? gifts[kind as keyof typeof gifts]
          : snackOf(kind as SnackId).bits,
        "bright",
      ),
    })
  }
  const lucky = (e: Enemy) => {
    const hurt = hp < full() * 0.55,
      r = random(),
      low = kit.some((k) => k.spare < bagOf(k) * 0.35),
      kind: GiftKind =
        r < (low ? 0.34 : 0.16)
          ? "ammo"
          : r < 0.5
            ? hurt
              ? "brat"
              : "curds"
            : r < 0.62
              ? "custard"
              : r < 0.74
                ? "shield"
                : r < 0.87
                  ? "mend"
                  : r < 0.96
                    ? "double"
                    : "jump"
    drop(kind, e.x, e.z, floorAt(e.x, e.z, homeY))
  }
  const deed = (g: Gun, k: Deed, n_ = 1) => {
    g.tab.d[k] = (g.tab.d[k] ?? 0) + n_
  }
  // Everything that one was worth to the blaster that did it.
  const credit = (g: Gun, e: Enemy) => {
    const far = hypot(e.x - x, e.z - z)
    g.tab.xp += (3 + (e.s.cost || 14) * 1.7) * (e.cap ? 3 : 1)
    g.used++
    deed(g, "zaps")
    deed(g, ads > 0.5 ? "aimed" : "hip")
    if (far > 25) deed(g, "far")
    if (far < 7) deed(g, "near")
    if (e.s.high) deed(g, "flying")
    if (e.s.boss) deed(g, "boss")
    if (clock - lastWeak < 0.05) deed(g, "weak")
    if (aloft) deed(g, "air")
    if (!act)
      g.charge = min(
        100,
        g.charge +
          (2.2 + (e.s.cost || 14) * 0.32) *
            (e.cap ? 3 : 1) *
            (clock - lastWeak < 0.05 ? 1.5 : 1) *
            (1 + tr.super * 0.2) *
            (odd.has("charged") ? 3 : 1),
      )
    if (tr.steal && ++fifth % 5 === 0) armor = min(100, armor + tr.steal * 5)
    if (clock - slid < 1.4) deed(g, "slide")
    burst = burst.filter((t) => clock - t < 1)
    burst.push(clock)
    if (burst.length === 3) deed(g, "many")
    g.tab.d.streak = max(g.tab.d.streak ?? 0, combo)
  }
  const cheer = () => {
    combo++
    comboT = 4 + has("streak") * 1.5
    if (combo === 10) {
      w.shout("Ten in a row", 1100)
      kit.forEach((g) => (g.ammo = magOf(g)))
      w.sfx("click")
    } else if (combo === 20) {
      w.shout("Twenty. Have a grenade", 1300)
      for (const id of w.owned)
        toss[id] = min(room(tossOf(id).most), (toss[id] ?? 0) + 1)
      w.sfx("found")
    } else if (combo === 35) {
      w.shout("Thirty-five. Double damage", 1500)
      double = 10
      w.sfx("roar")
    } else if (combo > 35 && combo % 25 === 0) {
      w.shout(`${combo} in a row`, 1300)
      scrap += 60
      w.sfx("coin")
    }
  }
  const kill = (e: Enemy, mine: boolean) => {
    if (e.gone) return
    const s = e.s,
      big = !!s.boss
    e.gone = true
    puff(
      e.x,
      mid(e),
      e.z,
      big ? 130 : s.tall < 1 ? 7 : 16 + s.size * 8,
      s.ink,
      big ? 2.4 : 1.15,
      big ? 0.6 : 0.26,
    )
    puff(e.x, mid(e), e.z, big ? 40 : 5, 0xffffff, big ? 2 : 1)
    zaps++
    // Everything it took, and a little for the trouble.
    if (e.stole) scrap += round(e.stole * 1.5)
    scrap += round(
      s.scrap *
        (e.cap ? 3 : 1) *
        (0.9 + random() * 0.2) *
        mods[node.mod].pay *
        (1 + has("drive") * 0.2) *
        (1 + tr.scrap * 0.08) *
        (odd.has("thrift") ? 2 : odd.has("bare") ? 1.5 : 1) *
        (1 + min(0.5, combo * 0.015)),
    )
    hype = min(
      100,
      hype + (s.cost || 14) * (e.cap ? 3 : 1) * 1.15 * (1 + has("band") * 0.33),
    )
    w.sfx(big || s.size > 1.4 ? "wreck" : s.tall < 1 ? "pip" : "burstOut")
    if (mine) {
      w.got?.(e.sort)
      lastOut = clock
      cheer()
      const by = using
      if (by) {
        credit(by, e)
        if (by.a.pop && !big) {
          using = null
          blast(
            e.x,
            mid(e),
            e.z,
            3.4,
            by.a.hurt * (by.a.many ?? 1) * 0.5 + 18,
            true,
            0xff5f78,
          )
          using = by
        }
      }
      if (w.rule === "rush")
        points += round(
          (s.scrap + 4) * (e.cap ? 3 : 1) * (1 + min(3, combo * 0.1)),
        )
      else if (w.rule === "lone") points += 10 + round(s.scrap)
      else if (w.rule === "zone") points += inside ? 8 : 3
      else if (w.rule === "show" && ++held_ >= need) climbUp()
      if (has("comfort") && down <= 0) hp = min(full(), hp + has("comfort") * 2)
    }
    if (big) {
      shake = 1
      w.sfx("roar")
      w.shout("Down it goes", 1800)
      drop("jump", e.x, e.z, floorAt(e.x, e.z, homeY), 30)
      drop("mend", e.x + 1.5, e.z, floorAt(e.x, e.z, homeY), 30)
      return
    }
    // A Fuse goes off wherever it is stopped, and a Gumdrop comes apart.
    if (e.kind === "fuse")
      blast(e.x, mid(e), e.z, 4, 55 * (1 + wave * 0.05), false)
    if (s.habit === "pop")
      blast(e.x, mid(e), e.z, 2.8, 26 * (1 + wave * 0.04), false, s.ink)
    // Whatever comes out of an icicle doesn't come apart again.
    if (
      (e.kind === "gumdrop" ||
        (s.habit === "split" && e.size > s.size * 0.8)) &&
      phase === "wave"
    )
      for (let i = 0; i < 3 && list.length < MOST; i++) {
        const a = random() * 6.28,
          fx = e.x + sin(a) * 1.2,
          fz = e.z + cos(a) * 1.2,
          c = set(
            s.habit === "split" ? e.sort : "skitter",
            open(fx, fz, e.y) ? fx : e.x,
            open(fx, fz, e.y) ? fz : e.z,
            0,
          )
        c.hp = c.full = c.full * 0.6
        if (c.sort === e.sort) c.size *= 0.6
      }
    if (random() < (node.mod === "gifts" ? 0.2 : s.tall < 1 ? 0.015 : 0.065))
      lucky(e)
    if (e.cap) drop("shield", e.x, e.z, floorAt(e.x, e.z, homeY))
  }
  // From where, so armor and bubbles know which side it came in on.
  const strike = (
    e: Enemy,
    n: number,
    mine = true,
    cold = 0,
    fx = e.x,
    fz = e.z,
    weak = false,
  ) => {
    if (e.gone || e.fall > 0.6 || under_(e)) return
    const s = e.s
    let by = 1
    const u = mine ? using : null,
      ua = u?.a
    if (mine) {
      if (double > 0) by *= 2
      if (odd.has("glass")) by *= 2
      if (odd.has("sharp")) by *= weak ? 2 : 0.8
      if (e.lit > 0) by *= 1.15
      if (u && ua) {
        // Five in a row on the same one.
        if (u.smart && ua.kind === "ray") {
          u.same = u.last === e.id ? u.same + 1 : 1
          u.last = e.id
          if (u.same % 5 === 0) by *= 2
        }
        if (ua.tag) e.lit = 5
        const cook = (ua.burn ?? 0) + (u.smart && ua.kind === "cone" ? 0.25 : 0)
        if (cook) {
          e.burn = 3
          e.char = max(
            e.char,
            ua.hurt * (ua.many ?? 1) * min(ua.rate, 12) * cook * 0.55,
          )
        }
        if (ua.chill && e.kind !== "frost") {
          e.cold = max(e.cold, 1.3)
          e.chill += (n / e.full) * (s.boss ? 0.2 : 1)
          if (e.chill > 0.45) {
            e.chill = 0
            e.held = max(e.held, s.boss ? 0.6 : 1.5)
            puff(e.x, mid(e), e.z, 10, 0xc8f0ff, 0.8)
          }
        }
        if (weak && ua.crit) by *= 1 + ua.crit
        if (weak && ua.feed) u.ammo = min(magOf(u), u.ammo + ua.feed)
        if (ua.jolt && ++u.jolts % ua.jolt === 0) {
          const near2 = list
            .filter(
              (o) =>
                o !== e &&
                !o.gone &&
                o.fall <= 0.5 &&
                hypot(o.x - e.x, o.z - e.z) < 8,
            )
            .slice(0, 2)
          for (const o of near2) {
            line(e.x, mid(e), e.z, o.x, mid(o), o.z, 0xc49aff, 0.14, 0.14, true)
            o.hp -= n * 0.7
            o.hurt = 0.12
            if (o.hp <= 0) kill(o, true)
          }
        }
      }
      by *= 1 + has("spice") * 0.12
      if (has("last") && hp < 40) by *= 1.35
      if (has("streak")) by *= 1 + min(0.2, combo * 0.01) * has("streak")
      if (act?.g === u && ua?.kind === "ray" && !weak) {
        weak = true
        by *= s.weak ? 1 : 1.8
      }
      if (weak) {
        by *=
          (s.weak?.by ?? 1) * (1 + has("sharp") * 0.3) * (1 + tr.crit * 0.08)
        lastWeak = clock
      }
    }
    const dx = fx - e.x,
      dz = fz - e.z,
      l = hypot(dx, dz)
    // Armored in front, unless it is frozen stiff or on its back.
    if (
      s.plate &&
      !weak &&
      !ua?.drill &&
      l > 0.5 &&
      e.held <= 0 &&
      e.lift <= 0 &&
      e.mode !== 3
    ) {
      if ((dx * sin(e.yaw) + dz * cos(e.yaw)) / l > 0.25) {
        by *= s.plate
        if (random() < 0.3) w.sfx("clang")
      }
    }
    if (e.mode === 9) by *= 0.15
    // Somebody else's bubble. Being inside it with them gets around it.
    if (e.bubble > 0 && !weak && !ua?.drill) {
      e.bubble -= n * by
      by *= 0.3
      if (e.bubble <= 0) {
        w.sfx("shatter")
        puff(e.x, mid(e), e.z, 26, 0x9fe8f0, 1.4)
      }
    } else if (l > 0.5 && !ua?.drill)
      for (let i = 0; i < list.length; i++) {
        const o = list[i]
        if (
          o.kind !== "warden" ||
          o === e ||
          o.bubble <= 0 ||
          hypot(o.x - e.x, o.z - e.z) > BUBBLE ||
          hypot(o.x - fx, o.z - fz) < BUBBLE
        )
          continue
        o.bubble -= n * by * 0.5
        by *= 0.35
        break
      }
    e.hp -= n * by
    e.hurt = 0.12
    if (ua?.drain && down <= 0) {
      const back_ = n * by * ua.drain
      hp = min(full(), hp + back_)
      if (!solo) shield = min(most, shield + back_ * 0.5)
    }
    if (ua?.shove && !s.boss && l > 0.5) {
      const far_ = ua.shove * (s.size > 1.05 ? 0.5 : 1),
        u_ = e.x - (dx / l) * far_,
        v_ = e.z - (dz / l) * far_
      if (s.high || open(u_, v_, e.y)) {
        e.x = u_
        e.z = v_
      }
    }
    if (s.habit === "mend") e.quirk = 2.4
    if (mine) {
      dealt = clock - dealtAt > 0.9 ? n * by : dealt + n * by
      dealtAt = clock
    }
    if (cold && e.kind !== "frost")
      e.cold = max(e.cold, cold * (snowy ? 1.3 : 1))
    if (mine) {
      if (clock - lastHit > 0.07) w.sfx(weak ? "crit" : "hit")
      lastHit = clock
      if (has("static") && ++hits % 8 === 0) {
        let left = has("static") + 1
        for (let i = 0; i < list.length && left; i++) {
          const o = list[i]
          if (
            o === e ||
            o.gone ||
            o.fall > 0.5 ||
            hypot(o.x - e.x, o.z - e.z) > 9
          )
            continue
          left--
          line(e.x, mid(e), e.z, o.x, mid(o), o.z, 0xc49aff, 0.14, 0.14, true)
          o.hp -= n * 0.8
          o.hurt = 0.12
          if (o.hp <= 0) kill(o, true)
        }
      }
    }
    if (e.hp <= 0) kill(e, mine)
    else if (s.boss && e.rage < 2 && e.hp < e.full * (e.rage ? 0.33 : 0.66)) {
      // Pushed far enough to change its mind about how to do this.
      e.rage++
      e.mode = 9
      e.t = 1.5
      shake = max(shake, 0.7)
      w.sfx("horn")
      w.shout(e.rage === 1 ? "Now it’s annoyed" : "Now it’s furious", 1500)
      puff(e.x, mid(e), e.z, 60, s.ink, 2, 0.5)
      for (let i = 0; i < 3 + e.rage && list.length < MOST - 4; i++)
        place(i % 2 ? "skitter" : "blip")
    }
  }
  function blast(
    px: number,
    py: number,
    pz: number,
    wide: number,
    n: number,
    mine: boolean,
    c = 0xffa04a,
  ) {
    gp.boom(px, py, pz, wide, c)
    puff(px, py, pz, 6 + wide * 2, c, 0.7 + wide * 0.22, 0.3)
    engine.flash?.(px, py + 1, pz, c, 10 + wide * 1.8, 0.34)
    w.sfx("boom")
    shake = max(shake, min(0.7, (wide * 2.4) / max(4, hypot(px - x, pz - z))))
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i],
        d = hypot(e.x - px, mid(e) - py, e.z - pz) - e.s.wide
      if (d < wide) strike(e, n * (1 - 0.55 * max(0, d / wide)), mine)
    }
  }
  const ouch = (n: number, fx: number, fz: number, cold = 0) => {
    if (down > 0 || phase !== "wave" || safe > 0) return
    let left = n * hard.hurt * bite(wave) * (odd.has("glass") ? 2 : 1)
    if (armor > 0) {
      const took = min(armor, left)
      armor -= took
      left -= took
    }
    hp -= left
    sore = 5 - tr.regen
    flinch = HITLONG
    if (cold) icy = max(icy, cold)
    shake = max(shake, min(0.6, n / 40))
    painFrom = atan2(fx - x, fz - z)
    painAt = clock
    w.sfx(armor > 0 ? "clang" : "ouch")
    if (hp <= 0 && !saved) {
      saved = true
      hp = 40
      safe = 2.4
      w.shout("Not yet", 1500)
      w.sfx("roar")
      return
    }
    if (hp <= 0) {
      hp = 0
      down = solo ? 3 : 5
      fallen = 0
      downs++
      if (w.rule === "lone") return end(false)
      if (w.rule === "show") stepBack()
      loading = 0
      eating = null
      combo = 0
      w.shout("Down", 1200)
      puff(x, y + 1.4, z, 26, 0xffffff, 1.1)
    }
  }
  // Which post is nearest to whoever is pushing.
  const sideOf = (fx: number, fz: number) => {
    let best = 0,
      d = 1e9
    for (let i = 0; i < 4; i++) {
      const l = hypot(posts[i].x - fx, posts[i].z - fz)
      if (l < d) {
        d = l
        best = i
      }
    }
    return posts[best]
  }
  const chip = (n: number, fx: number, fz: number) => {
    if (phase !== "wave" || solo) return
    const p = sideOf(fx, fz),
      hurt = n * hard.hurt * bite(wave)
    if (p.hp > 0) {
      p.hp -= hurt
      if (p.hp <= 0) {
        p.hp = 0
        p.up.show(false)
        p.gone.show(true)
        puff(p.x, p.y + 1, p.z, 40, 0x9fe8f0, 1.6, 0.3)
        w.sfx("crash")
        w.shout("A shield post is down", 1500)
      }
      shield = max(0, shield - hurt * 0.6)
    } else shield = max(0, shield - hurt * 1.5)
    if (clock - alarmed > 7) {
      alarmed = clock
      w.sfx("alarm")
      if (shield < most * 0.3) w.shout("The shield is going", 1600)
    }
    if (shield <= 0) end(false)
  }
  // What the bosses do besides walk at you.
  const acts = bossing({
    me: () => ({
      x,
      y,
      z,
      up: y - floorAt(x, z, y),
      // Any dash goes under a beam.
      duck: dashT > 0 ? 1 : duck,
      down: down > 0,
    }),
    home: () => (solo ? null : { x: mx, z: mz }),
    floor: (px, pz) => floorAt(px, pz, my),
    open: (px, pz) => open(px, pz, floorAt(px, pz, my)),
    ouch: (n, fx, fz, cold) => ouch(n, fx, fz, cold),
    chip: (n, fx, fz) => chip(n, fx, fz),
    tug: (dx, dz) => {
      if (vault || !open(x + dx, z + dz, y)) return
      x += dx
      z += dz
    },
    shoot: (e, tx, ty, tz, n, v) => lob(e, tx, ty, tz, n, v, 0, e.s.cold),
    puddle: (px, pz, r, life) => {
      if (patches.length < 18 && open(px, pz, floorAt(px, pz, my)))
        patches.push({
          kind: "ice",
          x: px,
          y: floorAt(px, pz, my),
          z: pz,
          r,
          life,
          hp: 1,
          prop: null,
        })
    },
    bring: (e, px, pz) => {
      const who = e.s.crew ?? ["blip", "skitter"]
      set(who[floor(random() * who.length)], px, pz, 0.5)
    },
    room: () => list.length < MOST - 6,
    puff,
    speck,
    line,
    sfx: (v) => w.sfx(v),
    shake: (n) => {
      shake = max(shake, n)
    },
    say: (s) => w.shout(s, 1300),
  })
  const mend = (i: number, by: number) => {
    const p = posts[i],
      was = p.hp
    p.hp = min(SIDE, p.hp + by)
    if (was <= 0 && p.hp > 0) {
      p.up.show(true)
      p.gone.show(false)
    }
  }
  function end(won: boolean) {
    if (done) return
    done = true
    phase = "over"
    if (!won) {
      if (!solo) puff(cx, homeY + 2, cz, 160, 0x9fe8f0, 2.6, 0.5)
      heart.show(false)
      w.sfx("horn")
    } else {
      w.sfx("roar")
      for (let i = list.length - 1; i >= 0; i--) kill(list[i], false)
    }
    w.over(won)
  }
  // ---------------------------------------------------------------- the waves
  const nodeAt = (n: number): Node[] =>
    tale
      ? story.nodes[n - 1]
        ? [story.nodes[n - 1]]
        : []
      : w.rule === "bosses"
        ? ways(w.seed, n * 5).map((v) => ({
            ...v,
            // One at a time to begin with, then two, then all three.
            boss: Array.from(
              { length: min(3, 1 + floor((n - 1) / 3)) },
              (_, i) => lineup[(i * 3 + n + w.seed) % lineup.length],
            ),
          }))
        : ways(w.seed, n)
  const shuffle = () => {
    const pool = every.filter((p) => has(p.id) < p.most)
    deal = []
    if (draft) {
      // One blaster on every table while there is room, and then most of the time.
      const have = kit.map((g) => g.a.id),
        near_ = arms.filter(
          (a) => !have.includes(a.id) && a.rare <= 1 + floor(wave / 3),
        ),
        parts = kit.flatMap((g) =>
          fittings
            .filter(
              (f) => f.slot !== "charm" && found[g.a.id]?.[f.slot] !== f.id,
            )
            .map((f) => `part:${g.a.id}:${f.id}`),
        ),
        draw = <T>(v: T[]) => v[floor(random() * v.length)]
      if (near_.length && (kit.length < 3 || random() < 0.6))
        deal.push("arm:" + draw(near_).id)
      if (parts.length && wave > 1) deal.push(draw(parts))
    }
    while (deal.length < 3 && pool.length)
      deal.push(pool.splice(floor(random() * pool.length), 1)[0].id)
  }
  const muster = () => {
    node = routes[route] ?? routes[0] ?? { mod: "plain" }
    wave++
    phase = "wave"
    front = random() * 6.28
    queue = crew(
      w.rule === "bosses" ? 3 + wave : wave,
      node,
      w.when,
      hard.many * (w.packed ? 1.25 : 1) * (odd.has("crowd") ? 1.5 : 1),
      random,
    )
    if (odd.has("bossy") && wave % 3 === 0 && !node.boss)
      queue.splice(
        floor(queue.length * 0.5),
        0,
        lineup[floor(random() * lineup.length)],
      )
    kit.forEach((g) => (g.used = 0))
    due = 0.6
    wagon.show(false)
    armor = max(armor, min(100, w.worn.vest * 20 + has("patch") * 25))
    if (wave > 1) {
      kit.forEach((g) => refill(g, 0.4))
      for (const id of w.owned)
        toss[id] = min(
          room(tossOf(id).most) + has("spare"),
          (toss[id] ?? 0) + 1 + has("spare"),
        )
    }
    // Perks nobody chose are chosen for them, so none go to waste.
    while (picks > 0 && deal.length) take(deal[0])
    const n = nodeName(node)
    w.shout(
      tale && wave === WAVES ? "Last wave" : tale ? n.name : `Wave ${wave}`,
      1500,
    )
    w.sfx("incoming")
  }
  const calm = () => {
    phase = "rest"
    rest = (wave ? 14 : 6) * (odd.has("late") && wave ? 0.36 : 1)
    routes = nodeAt(wave + 1)
    route = 0
    if (!wave) return
    const mod = mods[node.mod]
    for (const g of kit)
      if (g.used) {
        deed(g, "waves")
        g.tab.xp += 10 + wave * 3
      }
    scrap += 40 + wave * 8
    hp = full()
    picks = 1 + Number(mod.gift === "perk")
    if (mod.gift === "toss")
      for (const id of w.owned)
        toss[id] = min(room(tossOf(id).most), (toss[id] ?? 0) + 1)
    if (mod.gift === "snack") {
      snack.brat = min(room(3), snack.brat + 1)
      snack.shield = min(room(2), snack.shield + 1)
    }
    shuffle()
    wagon.show(true)
    w.shout(`Wave ${wave} held`, 1700)
    w.sfx("found")
  }
  const take = (id: string) => {
    if (picks < 1 || !deal.includes(id)) return false
    if (id.startsWith("arm:")) {
      const g = gunOf(id.slice(4), undefined, min(5, floor(wave / 3)))
      g.ammo = magOf(g)
      g.spare = bagOf(g)
      gun().prop.show(false)
      if (kit.length < 3) kit.push(g)
      else {
        gun().prop.drop()
        gone.push(gun())
        kit[arm] = g
      }
      arm = kit.indexOf(g)
      loading = spin = 0
      swap = 0.35
    } else if (id.startsWith("part:")) {
      const [, on, part] = id.split(":"),
        i = kit.findIndex((g) => g.a.id === on),
        f = fittings.find((v) => v.id === part)
      if (i >= 0 && f) {
        found[on] = { ...found[on], [f.slot]: f.id }
        const was = kit[i],
          g = gunOf(on, found[on], min(5, floor(wave / 3)))
        was.prop.drop()
        Object.assign(was, {
          a: g.a,
          reticle: g.reticle,
          line: g.line,
          prop: g.prop,
        })
        g.prop.show(false)
        was.ammo = magOf(was)
      }
    } else perk[id] = has(id) + 1
    picks--
    if (id === "tough") hp = min(full(), hp + 20)
    if (id === "deep") kit.forEach((g) => (g.ammo = magOf(g)))
    w.sfx("found")
    if (picks > 0) shuffle()
    else deal = []
    return true
  }
  const sees = (e: Enemy, tx: number, ty: number, tz: number, every_ = 0.6) => {
    if (clock - e.asked < every_) return e.clear
    e.asked = clock
    const sy = e.y + e.s.tall * 0.8,
      dx = tx - e.x,
      dy = ty - sy,
      dz = tz - e.z,
      n = Math.ceil(hypot(dx, dz) / 1.2)
    e.clear = true
    for (let i = 1; i < n && e.clear; i++) {
      const f = i / n
      if (solid(e.x + dx * f, sy + dy * f, e.z + dz * f)) e.clear = false
    }
    return e.clear
  }
  // ----------------------------------------------------------------- shooting
  const face = () => {
    way[0] = sin(yaw) * cos(pitch)
    way[1] = -sin(pitch)
    way[2] = cos(yaw) * cos(pitch)
    return way
  }
  // What a line from here meets first: an invader, or the city.
  const look = (
    ex: number,
    ey: number,
    ez: number,
    fx: number,
    fy: number,
    fz: number,
    far: number,
    wide: number,
    skip: number[] | null = null,
    city = true,
  ) => {
    let hit: Enemy | null = null,
      weak = false,
      at = far
    for (let i = 0; i < list.length; i++) {
      const e = list[i]
      if (e.gone || e.fall > 0.6 || under_(e) || skip?.includes(e.id)) continue
      const s = e.s,
        r = s.wide * (e.cap ? 1.3 : 1) + wide,
        rr = max(r, s.tall * 0.26)
      // A tall one is a stack of spheres. Two are enough.
      for (let k = 0; k < (s.tall > 2 ? 2 : 1); k++) {
        const h = s.tall > 2 ? (k ? 0.72 : 0.28) : 0.5,
          dx = e.x - ex,
          dy = e.y + s.tall * h - ey,
          dz = e.z - ez,
          along = dx * fx + dy * fy + dz * fz
        if (along < 0.4 || along - r > at) continue
        const ox = dx - fx * along,
          oy = dy - fy * along,
          oz = dz - fz * along,
          off = ox * ox + oy * oy + oz * oz
        if (off > rr * rr) continue
        const d = max(0.3, along - sqrt(rr * rr - off))
        if (d < at) {
          at = d
          hit = e
          weak = false
        }
      }
      if (!s.weak || !bare(e)) continue
      const q = s.weak,
        sx = e.x + sin(e.yaw) * q.ahead * e.size,
        sy = e.y + q.y * e.size,
        sz = e.z + cos(e.yaw) * q.ahead * e.size,
        // It has to be on this side of them.
        side = ((ex - e.x) * sin(e.yaw) + (ez - e.z) * cos(e.yaw)) * q.ahead
      if (abs(q.ahead) > 0.3 && side < 0) continue
      const dx = sx - ex,
        dy = sy - ey,
        dz = sz - ez,
        along = dx * fx + dy * fy + dz * fz
      if (along < 0.4 || along > at + s.wide * 2 + 1) continue
      const ox = dx - fx * along,
        oy = dy - fy * along,
        oz = dz - fz * along,
        r_ = q.r * e.size + wide * 0.4
      if (ox * ox + oy * oy + oz * oz > r_ * r_) continue
      if (hit && hit !== e) continue
      hit = e
      weak = true
      at = min(at, along)
    }
    // Then whether the city got in the way.
    if (city)
      for (let d = 1.5; d < at; d += 0.8)
        if (solid(ex + fx * d, ey + fy * d, ez + fz * d)) {
          at = d
          hit = null
          weak = false
          break
        }
    got.at = at
    got.hit = hit
    got.weak = weak
    return got
  }
  const aimed: V3 = [0, 0, 0]
  const spread = (fx: number, fy: number, fz: number, by: number) => {
    aimed[0] = fx
    aimed[1] = fy
    aimed[2] = fz
    if (!by) return aimed
    const a = random() * 6.28,
      r = sqrt(random()) * by,
      // Two directions square to where it points.
      l = hypot(fx, fz) || 1,
      q0 = fx + (fz / l) * cos(a) * r,
      q1 = fy + sin(a) * r,
      q2 = fz - (fx / l) * cos(a) * r,
      n = hypot(q0, q1, q2)
    aimed[0] = q0 / n
    aimed[1] = q1 / n
    aimed[2] = q2 / n
    return aimed
  }
  let thumbs = false
  const nearest = (
    px: number,
    pz: number,
    far: number,
    skip: number[] | null,
  ) => {
    let best: Enemy | null = null,
      d = far
    for (let i = 0; i < list.length; i++) {
      const e = list[i]
      if (e.gone || e.fall > 0.3 || under_(e) || skip?.includes(e.id)) continue
      const l = hypot(e.x - px, e.z - pz)
      if (l < d) {
        d = l
        best = e
      }
    }
    return best
  }
  const fire = () => {
    const g = gun(),
      { a } = g,
      // In the air, or sliding.
      stunting = aloft || clock - slid < 0.7,
      hurt =
        a.hurt *
        (1 + g.hot * 0.18) *
        (g.crisp > 0 ? 1.15 + tr.crisp * 0.05 : 1) *
        (tr.last && g.ammo <= magOf(g) * 0.25 ? 1.25 : 1) *
        (stunting && a.stunt ? 1 + a.stunt : 1) *
        (a.still && pace < 0.6 ? 1.15 : 1) *
        (a.beat && (g.shots + 1) % a.beat === 0 ? 2.2 : 1) *
        loud_(x, z),
      wide = thumbs ? 0.5 : 0.12,
      [fx, fy, fz] = face(),
      loose =
        a.loose *
        (1 - ads * 0.65) *
        (a.hip ? a.hip + ads * (1 - a.hip) : 1) *
        (1 + (stunting && a.stunt ? 0 : min(1, pace / 9) * 0.5) + bloom) *
        (duck > 0.5 ? 0.8 : 1) *
        (a.still && pace < 0.6 ? 0.45 : 1)
    if (a.beat && (g.shots + 1) % a.beat === 0) g.ammo++
    if (!(act?.g === g && a.kind === "ray")) g.ammo--
    g.shots++
    if (g.crisp > 0) g.crisp--
    const kick = a.kick * (1 - tr.steady * 0.1)
    recoil = min(1.4, recoil + kick)
    gp.fire(a, {
      muzzle,
      dir: [fx, fy, fz],
      yaw,
      ads,
      first: first || ads > 0.4,
      steady: tr.steady,
    })
    bloom = min(1.6, bloom + (a.many ? 0.3 : 0.9 / max(2, a.rate)))
    w.sfx(a.sound)
    engine.flash?.(...muzzle, a.ink, 8 + a.kick * 7, 0.08)
    if (a.kind === "ray") {
      const seen: number[] = []
      for (let i = 0; i < (a.many ?? 1); i++) {
        const [dx, dy, dz] = spread(fx, fy, fz, loose)
        seen.length = 0
        let at = a.far
        for (let k = 0; k < (a.through ?? 1); k++) {
          const q = look(
              eye[0],
              eye[1],
              eye[2],
              dx,
              dy,
              dz,
              a.far + 4,
              wide,
              seen,
            ),
            hit = q.hit
          at = q.at
          if (!hit) break
          seen.push(hit.id)
          const far = hypot(hit.x - x, hit.z - z)
          // Warms up for as long as it stays on the same one.
          if (a.ramp) {
            g.warm = g.onto === hit.id ? min(1, g.warm + 1 / 40) : 0
            g.onto = hit.id
          }
          strike(
            hit,
            hurt *
              (far > a.far * 0.6 ? 0.7 : 1) *
              (a.ramp ? 1 + g.warm * (a.ramp - 1) : 1),
            true,
            a.slow ? 0.9 : 0,
            x,
            z,
            q.weak,
          )
        }
        const tx = eye[0] + dx * at,
          ty = eye[1] + dy * at,
          tz = eye[2] + dz * at
        acts.shot(...eye, tx, ty, tz)
        gp.trace(
          muzzle,
          [tx, ty, tz],
          a,
          seen.length ? "body" : at < a.far + 3.99 ? "wall" : "air",
        )
        // Off whatever that was, and on to whoever is nearest.
        let [px, py, pz] = [tx, ty, tz]
        for (let k = 0; at < a.far && k < (a.bounce ?? 0); k++) {
          const on = nearest(px, pz, 15, seen)
          if (!on) break
          seen.push(on.id)
          line(px, py, pz, on.x, mid(on), on.z, a.ink, 0.12, 0.13)
          puff(px, py, pz, 3, 0xffffff, 0.5, 0.12)
          px = on.x
          py = mid(on)
          pz = on.z
          strike(on, hurt * (1 + k * 0.25), true)
        }
      }
      return
    }
    if (a.kind === "cone") {
      for (let i = 0; i < 4; i++) {
        const [dx, dy, dz] = spread(fx, fy, fz, a.loose),
          v = 15 + random() * 6
        speck(
          muzzle[0],
          muzzle[1],
          muzzle[2],
          dx * v,
          dy * v + 1.5,
          dz * v,
          i % 3 ? (i % 2 ? 0xffa03a : 0xffe07a) : 0xffd04a,
          0.5 + random() * 0.2,
          (first ? 0.13 : 0.3) + random() * 0.14,
        )
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i],
          dx = e.x - eye[0],
          dy = mid(e) - eye[1],
          dz = e.z - eye[2],
          l = hypot(dx, dy, dz) || 1
        if (
          l < a.far + e.s.wide + (first ? 0 : 4) &&
          (dx * fx + dy * fy + dz * fz) / l > 0.9 - e.s.wide * 0.04
        )
          strike(e, hurt, true, 0, x, z)
      }
      if (a.shove) shake = max(shake, 0.12)
      return
    }
    if (a.kind === "chain") {
      const [dx, dy, dz] = spread(fx, fy, fz, loose),
        q = look(eye[0], eye[1], eye[2], dx, dy, dz, a.far, wide + 0.5),
        weak = q.weak,
        seen: number[] = []
      let e = q.hit,
        [px, py, pz] = muzzle
      if (!e)
        line(
          px,
          py,
          pz,
          eye[0] + fx * q.at,
          eye[1] + fy * q.at,
          eye[2] + fz * q.at,
          a.ink,
          0.12,
          0.13,
          true,
        )
      for (let k = 0; e && k < (a.through ?? 1) + (g.smart ? 2 : 0); k++) {
        line(px, py, pz, e.x, mid(e), e.z, a.ink, 0.14, 0.15, true)
        seen.push(e.id)
        px = e.x
        py = mid(e)
        pz = e.z
        strike(e, hurt * (1 - k * 0.18), true, 0, x, z, weak && !k)
        e = nearest(px, pz, g.smart ? 13 : 9, seen)
      }
      return
    }
    // Everything else has to get there first.
    const q = look(eye[0], eye[1], eye[2], fx, fy, fz, 90, wide),
      to = q.hit,
      far = max(6, q.at),
      tx = eye[0] + fx * far - muzzle[0],
      ty = eye[1] + fy * far - muzzle[1],
      tz = eye[2] + fz * far - muzzle[2],
      l = hypot(tx, ty, tz) || 1,
      v = a.speed ?? 40
    // Everything else leaves as many times as it has barrels.
    const lot =
      (a.many ?? 1) +
      (g.smart && a.kind === "home" && g.shots % 2 === 0 ? 1 : 0)
    for (let i = 0; i < lot; i++) {
      const [dx, dy, dz] = spread(
        tx / l,
        ty / l,
        tz / l,
        i ? max(loose, 0.05) : loose,
      )
      shots.push({
        from: arm,
        bit: false,
        kind: a.kind,
        x: muzzle[0],
        y: muzzle[1],
        z: muzzle[2],
        vx: dx * v,
        // Lobbed so that it comes down where the sights are.
        vy: dy * v + (a.kind === "arc" ? (min(far, 60) / v) * 7 : 0),
        vz: dz * v,
        life: a.pull ? 3.4 : a.kind === "home" ? 4 : 2.6,
        arm: a,
        hurt,
        ink: a.ink,
        seen: [],
        drop: a.kind === "arc" ? 14 : 0,
        icy: false,
        to: a.kind === "home" && !i ? to : null,
        stuck: false,
      })
    }
  }
  const reload = () => {
    const g = gun()
    if (loading > 0) {
      // Pressing it again at the right moment snaps it shut.
      if (tried) return
      tried = true
      const at = 1 - loading / g.a.load
      if (at > green - (thumbs ? 0.04 : 0) && at < spent_) {
        loading = 0
        load()
        g.crisp = g.ammo
        deed(g, "crisp")
        g.tab.xp += 2
        w.sfx("perfect")
        w.shout("Perfect", 700)
      } else {
        loading += g.a.load * 0.3
        w.sfx("tock")
      }
      return
    }
    if (g.ammo >= magOf(g) || down > 0 || eating) return
    if (g.spare <= 0) {
      w.sfx("dry")
      w.shout("Nothing left for that one", 900)
      return
    }
    loading = g.a.load
    tried = false
    g.crisp = 0
    w.sfx("magOut")
  }
  const load = () => {
    const g = gun(),
      want = min(magOf(g) - g.ammo, g.spare)
    g.ammo += want
    g.spare -= want
  }
  const quick = () =>
    (1 + has("hands") * 0.18 + w.worn.mitts * 0.08 + tr.hands * 0.06) *
    (sugar > 0 ? 1.2 : 1)
  const hold = (i: number) => {
    if (i === arm || !kit[i] || (w.rule === "show" && !forced)) return
    gun().prop.show(false)
    gun().away = 0
    arm = i
    loading = 0
    spin = 0
    swap = 0.35 / (1 + w.worn.mitts * 0.1 + tr.hands * 0.06)
    since = 9
    cool = 0
    bloom = 0
    w.sfx("draw")
  }
  // ---------------------------------------------------------------- building
  const near = (k: Built): boolean => {
    const b = works[k]
    if (odd.has("bare")) return false
    if (solo || scrap < b.price || phase === "over" || phase === "pick")
      return false
    if (k === "fix") return shield < most || posts.some((p) => p.hp < SIDE)
    return count_(k) < b.most
  }
  const count_ = (k: Built) =>
    fences(k)
      ? walls.filter((f) => f.live === (k === "zapper")).length
      : k === "field"
        ? patches.filter((p) => p.kind === "fog").length
        : k === "trap"
          ? patches.filter((p) => p.kind === "trap" && p.from! < 0).length
          : towers.filter((t) => t.kind === k).length
  const strength = (t: Tower) => 1 + (t.level - 1) * 0.45
  const build = (k: Built) => {
    if (!near(k) || down > 0) {
      w.sfx("tock")
      return false
    }
    const bx = x + sin(yaw) * 3.2,
      bz = z + cos(yaw) * 3.2,
      b = works[k]
    if (k !== "fix") {
      const c = cellOf(bx, bz)
      if (
        c < 0 ||
        !open(bx, bz, y) ||
        fenced[c] ||
        hypot(bx - cx, bz - cz) < 3.4 ||
        posts.some((t) => hypot(t.x - bx, t.z - bz) < 1.6) ||
        towers.some((t) => hypot(t.x - bx, t.z - bz) < 2)
      ) {
        w.shout("No room there", 900)
        return false
      }
    }
    scrap -= b.price
    w.sfx("coin")
    const by = floorAt(bx, bz, y),
      strong = 1 + has("fences") * 0.5
    if (stands(k)) {
      const base = engine.make(b.base, "bright"),
        head = b.head ? engine.make(b.head, "bright") : null,
        hp_ = (b.hp ?? 240) * (1 + has("major") * 0.2)
      base.at(bx, by, bz, yaw)
      towers.push({
        kind: k,
        level: 1,
        jam: 0,
        x: bx,
        y: by,
        z: bz,
        yaw,
        wait: 0.5,
        hp: hp_,
        full: hp_,
        base,
        head,
      })
    } else if (fences(k)) {
      const prop = engine.make(b.base, "bright"),
        cells: number[] = [],
        hp_ = (b.hp ?? 400) * strong
      prop.at(bx, by, bz, yaw)
      for (let u = -2; u <= 2; u += 0.5) {
        const c = cellOf(bx + cos(yaw) * u, bz - sin(yaw) * u)
        if (c >= 0 && !cells.includes(c)) cells.push(c)
      }
      cells.forEach((c) => (fenced[c] = 1))
      walls.push({
        live: k === "zapper",
        tick: 0,
        x: bx,
        y: by,
        z: bz,
        yaw,
        hp: hp_,
        full: hp_,
        prop,
        cells,
      })
      land.chart()
    } else if (k === "field" || k === "trap") {
      const prop = engine.make(b.base, "bright")
      prop.at(bx, by, bz, yaw)
      patches.push({
        kind: k === "field" ? "fog" : "trap",
        x: bx,
        y: by,
        z: bz,
        r: k === "field" ? 6.5 : 4.6,
        life: k === "field" ? 45 * strong : 999,
        hp: k === "field" ? 160 : 1,
        prop,
        ...(k === "trap" ? { hurt: 130, from: -1 } : {}),
      })
    } else {
      shield = min(most, shield + most * 0.26)
      posts.forEach((_, i) => mend(i, SIDE * 0.6))
      puff(cx, homeY + 2, cz, 30, 0x9fe8f0, 1.4)
    }
    return true
  }
  // One more collar on it: hits harder, stands up to more.
  const better = (t: Tower) => {
    const cost = betterAt(t.kind, t.level)
    if (t.level >= BETTER || scrap < cost) {
      w.sfx("tock")
      return false
    }
    scrap -= cost
    t.level++
    t.full *= 1.45
    t.hp = t.full
    t.base.drop()
    t.base = engine.make([...works[t.kind].base, ...collar(t.level)], "bright")
    t.base.at(t.x, t.y, t.z, t.yaw)
    puff(t.x, t.y + 1.6, t.z, 26, gold, 1.2)
    engine.flash?.(t.x, t.y + 2, t.z, gold, 9, 0.4)
    w.sfx("found")
    w.shout(`${works[t.kind].name}, level ${t.level}`, 1100)
    return true
  }
  // How much louder everything is this near a drum kit.
  const loud_ = (u: number, v: number) =>
    towers.reduce(
      (k, t) =>
        t.kind === "drums" &&
        t.jam <= 0 &&
        hypot(t.x - u, t.z - v) < works.drums.far!
          ? max(k, 1.25 + 0.08 * (t.level - 1))
          : k,
      1,
    )
  const topple = (f: Fence) => {
    puff(f.x, f.y + 0.8, f.z, 24, 0x8a5238, 1.2)
    f.cells.forEach((c) => (fenced[c] = 0))
    f.prop.drop()
    walls.splice(walls.indexOf(f), 1)
    walls.forEach((o) => o.cells.forEach((c) => (fenced[c] = 1)))
    land.chart()
    w.sfx("crash")
  }
  const lob_ = (id: TossId) => {
    if (
      !(toss[id]! > 0) ||
      down > 0 ||
      eating ||
      (phase !== "wave" && phase !== "rest")
    ) {
      w.sfx("tock")
      return false
    }
    toss[id]!--
    const t = tossOf(id),
      f = face()
    shots.push({
      kind: id,
      x: muzzle[0],
      y: muzzle[1] + 0.4,
      z: muzzle[2],
      vx: f[0] * t.speed,
      vy: f[1] * t.speed + 5,
      vz: f[2] * t.speed,
      life: id === "bounce" ? 6 : 3.4,
      arm: null,
      hurt: 1,
      ink: t.ink,
      seen: [],
      drop: 14,
      icy: false,
      to: null,
      stuck: false,
      from: -1,
      bit: false,
    })
    recoil = max(recoil, 0.6)
    w.sfx("toss")
    if (!toss[id]) {
      const next = w.owned.find((o) => (toss[o] ?? 0) > 0)
      if (next) thrown = next
    }
    return true
  }
  const melee = () => {
    if (punch > 0 || down > 0 || (phase !== "wave" && phase !== "rest")) return
    punch = 0.6
    loading = 0
    recoil = 1.1
    w.sfx("swish")
    const fx = sin(yaw),
      fz = cos(yaw)
    let any = false
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i],
        dx = e.x - x,
        dz = e.z - z,
        l = hypot(dx, dz) || 1
      if (l > 2.7 + e.s.wide || abs(e.y - y) > 3.2 || under_(e)) continue
      if ((dx * fx + dz * fz) / l < 0.35) continue
      any = true
      strike(e, 55 * (1 + wave * 0.04), true, 0, x, z)
      if (!e.s.boss) shove(e, dx / l, dz / l, 1.8)
    }
    if (any) {
      w.sfx("thump")
      shake = max(shake, 0.25)
    }
  }
  const shove = (e: Enemy, dx: number, dz: number, by: number) => {
    const u = e.x + dx * by,
      v = e.z + dz * by
    if (e.s.high || open(u, v, e.y)) {
      e.x = u
      e.z = v
    }
    e.held = max(e.held, 0.5)
    if (e.mode === 1) e.mode = 0
  }
  const jumpAround = () => {
    if (hype < 100 || down > 0 || phase !== "wave") {
      w.sfx("tock")
      return false
    }
    hype = 0
    boogie()
    return true
  }
  const boogie = () => {
    w.shout("Jump Around!", 1800)
    w.sfx("roar")
    shake = 1
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i]
      if (e.gone) continue
      e.lift = 2.6
      e.arm = 0
      if (e.mode && e.mode !== 9 && !e.s.boss)
        e.mode = e.kind === "gopher" ? 1 : 0
      strike(e, e.s.boss ? e.full * 0.07 : 90 * (1 + wave * 0.08), false)
    }
  }
  const eat = (id?: SnackId) => {
    if (eating || down > 0 || (phase !== "wave" && phase !== "rest"))
      return false
    // The most useful one, when nobody says which.
    const pick =
      id ??
      (hp < full() * 0.72 && snack.brat
        ? "brat"
        : armor < 40 && snack.shield
          ? "shield"
          : snack.curds && (hp < full() || gun().spare < bagOf(gun()) * 0.4)
            ? "curds"
            : snack.custard
              ? "custard"
              : snack.brat && hp < full()
                ? "brat"
                : null)
    if (!pick || !snack[pick]) {
      w.sfx("tock")
      return false
    }
    eating = pick
    eaten = 0
    loading = 0
    w.sfx("grab")
    return true
  }
  const swallow = (id: SnackId) => {
    const by = (1 + has("second") * 0.5) * (odd.has("hungry") ? 0.5 : 1)
    if (id === "shield") armor = min(100, armor + 50 * by)
    else
      hp = min(
        full(),
        hp + (id === "brat" ? 60 : id === "curds" ? 25 : 20) * by,
      )
    if (id === "curds")
      kit.forEach((g) => {
        g.ammo = magOf(g)
        refill(g, 0.35)
      })
    if (id === "custard") sugar = 10 * by
    puff(x, y + 2, z, 12, snackOf(id).ink, 0.7)
    w.sfx("found")
  }
  const dash = () => {
    const rest_ = 2.3 * (1 - has("legs") * 0.15) * (1 - w.worn.boots * 0.1)
    if (
      dashWait > (tr.dash ? rest_ : 0) ||
      dashT > 0.1 ||
      down > 0 ||
      (phase !== "wave" && phase !== "rest")
    )
      return
    const moving = hypot(ux_, uz_) > 0.1
    dashX = moving ? ux_ : -sin(yaw)
    dashZ = moving ? uz_ : -cos(yaw)
    const l = hypot(dashX, dashZ) || 1
    dashX /= l
    dashZ /= l
    slide = pace > 7.6
    dashT = slide ? 0.62 * (1 + tr.slide * 0.3) : 0.24
    safe = 0.3 + tr.slip * 0.15
    slid = clock + (slide ? 0.4 : 0)
    dashWait += rest_
    w.sfx(slide ? "slip" : "dash")
    puff(x, y + 0.2, z, 7, snowy ? 0xffffff : 0xd8c8b8, 0.5, 0.18)
  }
  const spend = (cost: number) => {
    if (scrap < cost) {
      w.sfx("tock")
      return false
    }
    scrap -= cost
    w.sfx("coin")
    return true
  }
  // Everything the cart will sell, by name. Says whether it was bought.
  const priceOf = (id: string) =>
    snacks.find((s) => s.id === id)?.cost ??
    tosses.find((t) => t.id === id)?.cost ??
    supplies.find((s) => s.id === id)?.cost ??
    0
  const sells = (id: string) => {
    if (phase !== "rest" || !wave || scrap < priceOf(id)) return false
    const s = snacks.find((q) => q.id === id)
    if (s) return snack[s.id] < room(s.most)
    if (toss[id as TossId] !== undefined)
      return toss[id as TossId]! < room(tossOf(id as TossId).most)
    if (id === "ammo") return kit.some((g) => g.spare < bagOf(g))
    if (id === "armor") return armor < 100
    if (id === "hot") return gun().hot < 6
    if (id === "guns") return towers.length > 0 && tuned < 5
    if (id === "again") return picks > 0
    return false
  }
  let tuned = 0,
    worth_now = 0,
    pressed = false
  const buy = (id: string) => {
    if (!sells(id) || !spend(priceOf(id))) return false
    if (id in snack) snack[id as SnackId]++
    else if (id in toss) toss[id as TossId]!++
    else if (id === "ammo")
      kit.forEach((g) => {
        g.spare = bagOf(g)
        g.ammo = magOf(g)
      })
    else if (id === "armor") armor = min(100, armor + 50)
    else if (id === "hot") gun().hot++
    else if (id === "guns") tuned++
    else if (id === "again") shuffle()
    return true
  }
  // --------------------------------------------------------- what they get up to
  // Rushes at something in a straight line. Rams and the Zamboni share it.
  const charge = (e: Enemy, dt: number, near_: number, home_: number) => {
    const s = e.s,
      big = e.kind === "plow",
      tx = e.mad && !down ? x : mx,
      tz = e.mad && !down ? z : mz,
      far = hypot(tx - e.x, tz - e.z)
    e.t -= dt
    if (e.mode === 0) {
      if (
        e.t <= 0 &&
        far < (big ? 34 : 20) &&
        far > 4 &&
        sees(e, tx, (e.mad ? y : my) + 1.6, tz, 0.4)
      ) {
        e.mode = 1
        e.t = big ? 1.15 - e.rage * 0.2 : 1
        const l = far || 1,
          reach = min(far + 5, big ? 34 : 22)
        e.ax = e.x + ((tx - e.x) / l) * reach
        e.az = e.z + ((tz - e.z) / l) * reach
        w.sfx(big ? "bellow" : "alarm")
      }
      return false
    }
    e.pace = 0
    if (e.mode === 1) {
      e.yaw = turned(e.yaw, atan2(e.ax - e.x, e.az - e.z), ease(10, dt))
      e.arm = 1
      e.beat += dt * 16
      if (random() < dt * 16) puff(e.x, e.y + 0.2, e.z, 2, 0xd8c8b8, 0.6)
      if (e.t <= 0) {
        e.mode = 2
        e.t = hypot(e.ax - e.x, e.az - e.z) / (big ? 18 : 15.5)
        e.tosses = 0
      }
    } else if (e.mode === 2) {
      const v = (big ? 18 : 15.5) * (e.cold > 0 ? 0.6 : 1),
        dx = sin(e.yaw),
        dz = cos(e.yaw),
        nx = e.x + dx * v * dt,
        nz = e.z + dz * v * dt
      e.beat += dt * 18
      let stop = e.t <= 0
      const wall = walls.find((f) => hypot(f.x - nx, f.z - nz) < s.wide + 1.4),
        tower = towers.find((t) => hypot(t.x - nx, t.z - nz) < s.wide + 0.9)
      if (wall) {
        wall.hp -= big ? 400 : 260
        if (wall.hp <= 0) topple(wall)
        if (!big) stop = true
      }
      if (tower) {
        tower.hp -= big ? 220 : 150
        if (!big) stop = true
      }
      if (near_ < s.wide + 1 && !e.tosses && abs(y - e.y) < 2.5) {
        if (safe <= 0) {
          e.tosses = 1
          ouch(s.hurt, e.x, e.z)
          dashX = dx
          dashZ = dz
          dashT = 0.2
          slide = false
        }
      }
      if (home_ < HOME + s.wide * 0.6) {
        chip(s.hurt * (big ? 2.2 : 1.5), e.x, e.z)
        stop = true
      }
      if (!stop && open(nx, nz, e.y)) {
        e.x = nx
        e.z = nz
        e.y += (floorAt(nx, nz, e.y) - e.y) * min(1, dt * 14)
        if (big && clock - e.asked > 0.32 && patches.length < 16) {
          e.asked = clock
          patches.push({
            kind: "ice",
            x: e.x,
            y: e.y,
            z: e.z,
            r: 2.4,
            life: 9,
            hp: 1,
            prop: null,
          })
        }
      } else {
        // Whatever stopped it, it needs a moment, with its back wide open.
        e.mode = 3
        e.t = (big ? 3 : 2.3) - e.rage * 0.4
        shake = max(shake, min(0.6, 5 / max(4, near_)))
        w.sfx("thud")
        puff(e.x + dx * s.wide, e.y + 1, e.z + dz * s.wide, 14, 0xd8c8b8, 1)
        if (big && e.rage > 0)
          for (let i = -2; i <= 2; i++) {
            const a = atan2(x - e.x, z - e.z) + i * 0.24
            lob(
              e,
              e.x + sin(a) * 18,
              y + 1.2,
              e.z + cos(a) * 18,
              14,
              14,
              6,
              true,
            )
          }
      }
    } else if (e.mode === 3) {
      if (random() < dt * 8)
        speck(e.x, mid(e) + s.tall * 0.4, e.z, 0, 1.6, 0, 0xffe07a, 0.6, 0.24)
      if (e.t <= 0) {
        e.mode = 0
        e.t = big ? 2.6 - e.rage * 0.7 : 3.4
        e.mad = random() < 0.7
      }
    }
    return true
  }
  const leap = (e: Enemy, dt: number, near_: number, home_: number) => {
    const s = e.s
    e.t -= dt
    if (e.mode === 0) {
      if (e.t > 0) return false
      const at = near_ < 34 && !down
      let ax = at ? x : mx + (e.x - mx) * 0.12,
        az = at ? z : mz + (e.z - mz) * 0.12
      const l = hypot(ax - e.x, az - e.z)
      if (l > 26) {
        ax = e.x + ((ax - e.x) / l) * 26
        az = e.z + ((az - e.z) / l) * 26
      }
      if (!open(ax, az, floorAt(ax, az, e.y))) {
        e.t = 0.8
        return false
      }
      e.ax = ax
      e.az = az
      e.mode = 1
      e.t = 1.05 - e.rage * 0.12
      w.sfx("alarm")
      return true
    }
    e.pace = 0
    if (e.mode === 1) {
      e.arm = 1
      e.yaw = turned(e.yaw, atan2(e.ax - e.x, e.az - e.z), ease(8, dt))
      if (e.t <= 0) {
        e.mode = 2
        e.t = 0.85
        e.wx = e.x
        e.wz = e.z
        w.sfx("swish")
      }
    } else if (e.mode === 2) {
      const k = 1 - max(0, e.t) / 0.85
      e.x = e.wx + (e.ax - e.wx) * k
      e.z = e.wz + (e.az - e.wz) * k
      e.y = floorAt(e.x, e.z, my)
      if (e.t <= 0) {
        e.mode = 0
        e.t = 7.5 - e.rage * 1.6
        e.wx = e.x
        e.wz = e.z
        e.wt = clock
        shake = 1
        w.sfx("boom")
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * 6.28
          speck(
            e.x,
            e.y + 0.3,
            e.z,
            sin(a) * 11,
            2.5,
            cos(a) * 11,
            0xd8c8b8,
            0.6,
            0.4,
          )
        }
        if (hypot(x - e.x, z - e.z) < 6.4 && y < e.y + 1.5) ouch(32, e.x, e.z)
        if (hypot(mx - e.x, mz - e.z) < 8) chip(s.hurt * 1.3, e.x, e.z)
        for (let i = walls.length - 1; i >= 0; i--)
          if (hypot(walls[i].x - e.x, walls[i].z - e.z) < 6) {
            walls[i].hp -= 260
            if (walls[i].hp <= 0) topple(walls[i])
          }
        for (const t of towers) if (hypot(t.x - e.x, t.z - e.z) < 6) t.hp -= 130
      }
    }
    void home_
    return true
  }
  const beam = (e: Enemy, dt: number) => {
    e.t -= dt
    if (e.mode === 0) {
      if (e.t > 0) return
      if (e.rage < 2 && (e.rage < 1 || random() < 0.5)) {
        e.t = 8
        for (let i = 0; i < 3 + e.rage && list.length < MOST - 4; i++) {
          const fx = e.x + random() * 5 - 2.5,
            fz = e.z + random() * 5 - 2.5
          if (open(fx, fz, floorAt(fx, fz, my)))
            set(random() < 0.6 ? "blip" : "skitter", fx, fz, 1)
        }
        return
      }
      e.mode = 1
      e.t = 5.5
      e.ax = e.x
      e.az = e.z
      w.sfx("hum")
      return
    }
    // The beam walks after whoever is playing, a little slower than they run.
    const tx = down ? mx : x,
      tz = down ? mz : z,
      l = hypot(tx - e.ax, tz - e.az) || 1,
      v = min(l, 5.4 * dt)
    e.ax += ((tx - e.ax) / l) * v
    e.az += ((tz - e.az) / l) * v
    if (!down && hypot(x - e.ax, z - e.az) < 2.7) {
      if (clock - e.wt > 0.4) {
        e.wt = clock
        ouch(9, e.ax, e.az)
      }
    }
    if (hypot(mx - e.ax, mz - e.az) < 5 && clock - e.wt > 0.5) {
      e.wt = clock
      chip(9, e.ax, e.az)
    }
    if (random() < dt * 40)
      speck(
        e.ax,
        floorAt(e.ax, e.az, my) + 0.2,
        e.az,
        0,
        5,
        0,
        0x7eff9a,
        0.7,
        0.3,
      )
    if (e.t <= 0) {
      e.mode = 0
      e.t = 6
    }
  }
  // What the newer ones do on top of whoever they take after.
  const habit = (e: Enemy, dt: number, near_: number, home_: number) => {
    const s = e.s
    e.quirk -= dt
    if (s.habit === "mend" && e.hurt <= 0 && e.hp < e.full && e.quirk <= 0)
      e.hp = min(e.full, e.hp + e.full * 0.045 * dt)
    else if (s.habit === "grow" && e.quirk <= 0 && e.size < s.size * 1.6) {
      e.quirk = 5
      e.size *= 1.1
      const more = e.full * 0.12
      e.full += more
      e.hp += more
      puff(e.x, mid(e), e.z, 6, s.ink, 0.6, 0.16)
    } else if (s.habit === "slick" && e.quirk <= 0 && e.pace > 0.4) {
      e.quirk = 2.6
      if (patches.length < 14)
        patches.push({
          kind: "ice",
          x: e.x,
          y: e.y,
          z: e.z,
          r: 1.7,
          life: 7,
          hp: 1,
          prop: null,
        })
    } else if (
      s.habit === "blink" &&
      e.quirk <= 0 &&
      home_ > 9 &&
      near_ > 6 &&
      !under_(e)
    ) {
      e.quirk = 3 + random() * 2
      const far = 5 + random() * 2,
        u = e.x + sin(e.yaw) * far,
        v = e.z + cos(e.yaw) * far
      if (!open(u, v, e.y)) return
      puff(e.x, mid(e), e.z, 9, s.ink, 0.7, 0.16)
      e.x = e.wx = u
      e.z = e.wz = v
      e.y = floorAt(u, v, e.y)
      puff(u, mid(e), v, 9, s.ink, 0.7, 0.16)
    } else if (s.habit === "steal" && e.quirk <= 0 && near_ < s.wide + 2) {
      e.quirk = 4
      const took = min(25, floor(scrap))
      if (!took || abs(y - e.y) > 3) return
      scrap -= took
      e.stole += took
      w.sfx("coin")
      w.shout(`It took ${took} scrap`, 900)
    } else if (
      s.habit === "carry" &&
      e.quirk <= 0 &&
      list.length < MOST - 6 &&
      e.mode !== 9 &&
      home_ < 60
    ) {
      e.quirk = s.boss ? 7 - e.rage : 6.5
      const u = e.x + random() * 4 - 2,
        v = e.z + random() * 4 - 2
      if (!open(u, v, floorAt(u, v, my))) return
      w.sfx("landing")
      for (let i = 0; i < (s.boss ? 3 + e.rage : 1); i++)
        set(
          s.boss && s.high ? "wasp" : random() < 0.5 ? "blip" : "skitter",
          u + i * 0.7,
          v,
          1,
        )
    } else if (s.habit === "cheer" && e.quirk <= 0) {
      e.quirk = 0.8
      for (const o of list)
        if (o !== e && !o.s.boss && hypot(o.x - e.x, o.z - e.z) < 9)
          o.hyped = 1.1
      ring(e.x, e.y + 0.2, e.z, 4, 14, 0xffd04a, 0.2, 0.2)
    } else if (s.habit === "jam" && e.quirk <= 0) {
      e.quirk = 0.5
      for (const t of towers)
        if (hypot(t.x - e.x, t.z - e.z) < 13) {
          t.jam = 0.8
          line(e.x, mid(e), e.z, t.x, t.y + 1.6, t.z, 0xff5f78, 0.2, 0.07, true)
        }
    } else if (
      s.habit === "thorns" &&
      e.quirk <= 0 &&
      near_ < s.wide + 1.7 &&
      abs(y - e.y) < 2
    ) {
      e.quirk = 0.9
      ouch(8, e.x, e.z)
    }
  }
  const foe = (e: Enemy, dt: number) => {
    const s = e.s,
      boss = !!s.boss,
      cold = e.cold > 0
    let slow = cold ? (boss ? 0.75 : 0.42) : 1
    e.lit -= dt
    e.chill = max(0, e.chill - dt * 0.12)
    if (e.burn > 0) {
      e.burn -= dt
      e.hp -= e.char * dt
      if (random() < dt * 16)
        speck(
          e.x + (random() - 0.5) * s.wide,
          mid(e) + random() * 0.6,
          e.z + (random() - 0.5) * s.wide,
          0,
          2 + random() * 2,
          0,
          random() < 0.5 ? 0xff7a3a : 0xffd04a,
          0.4,
          0.2,
        )
      if (e.burn <= 0) e.char = 0
      if (e.hp <= 0) return kill(e, true)
    }
    // The better ones don't stand and wait for it.
    if (
      hard.dodge &&
      mark.hit === e &&
      !boss &&
      !s.high &&
      e.dodge <= 0 &&
      e.mode === 0 &&
      random() < dt * hard.dodge
    ) {
      e.dodge = 0.34
      e.side = random() < 0.5 ? -1 : 1
    }
    if (e.dodge > 0) {
      e.dodge -= dt
      const a = atan2(x - e.x, z - e.z) + (PI / 2) * e.side,
        u = e.x + sin(a) * 7.5 * dt * slow,
        v = e.z + cos(a) * 7.5 * dt * slow
      if (open(u, v, e.y)) {
        e.x = u
        e.z = v
      }
    }
    e.cold -= dt
    e.hurt -= dt
    e.arm = max(0, e.arm - dt * 2.4)
    if (e.held > 0) {
      e.held -= dt * (boss ? 2.5 : 1)
      slow = 0
    }
    if (e.lift > 0) {
      e.lift -= dt * (boss ? 1.6 : 1)
      slow = 0
    }
    for (let i = 0; i < patches.length; i++) {
      const p = patches[i],
        d = hypot(p.x - e.x, p.z - e.z)
      if (d > p.r) continue
      if (p.kind === "fog" && !s.high) slow *= boss ? 0.8 : 0.5
      else if (p.kind === "magnet" && !boss && !under_(e)) {
        const k = min(1, dt * 3.4),
          u = e.x + (p.x - e.x) * k,
          v = e.z + (p.z - e.z) * k
        if (s.high || open(u, v, e.y)) {
          e.x = u
          e.z = v
        }
        if (s.high) e.y += (p.y + 0.8 - e.y) * k
        slow = 0
        e.held = max(e.held, 0.1)
      }
    }
    e.wait -= dt * (slow || 0.0)
    const near_ = hypot(x - e.x, z - e.z),
      home_ = hypot(mx - e.x, mz - e.z)
    if (e.fall > 0) {
      e.fall -= dt * 1.25
      if (e.fall <= 0) puff(e.x, e.y + 0.2, e.z, 8, s.ink, 0.7)
      return
    }
    if (phase === "over") {
      e.pace = 0
      return
    }
    if (e.mode === 9) {
      // Working itself up.
      e.t -= dt
      e.pace = 0
      e.arm = 1
      e.yaw = turned(e.yaw, atan2(x - e.x, z - e.z), ease(6, dt))
      if (e.t <= 0) {
        e.mode = 0
        e.t = 1.2
      }
      return
    }
    if (s.habit && slow > 0) habit(e, dt, near_, home_)
    if (s.arts && phase === "wave" && acts.turn(e, dt)) return
    if (slow === 0) {
      e.pace = 0
      if (e.mode === 1 && !boss) e.mode = 0
      return
    }
    const v =
      s.speed *
      slow *
      e.quick *
      (s.habit === "panic" ? 1.9 - (0.9 * e.hp) / e.full : 1) *
      (e.hyped > 0 ? 1.4 : 1) *
      (boss ? 1 + e.rage * 0.16 : 1)
    e.hyped -= dt
    if (s.high) {
      if (e.kind === "gnat" || e.kind === "moth") {
        // At somebody's head, or at the brightest thing there is.
        let tx = down ? mx : x,
          tz = down ? mz : z,
          ty = (down ? my : y) + 1.9,
          tower: Tower | null = null
        if (e.kind === "moth") {
          let d = 40
          for (const t of towers) {
            const l = hypot(t.x - e.x, t.z - e.z)
            if (l < d) {
              d = l
              tower = t
            }
          }
          tx = tower ? tower.x : mx
          tz = tower ? tower.z : mz
          ty = (tower ? tower.y : my) + 2.6
        }
        const wob = clock * 2.3 + e.id * 1.7,
          reach = e.kind === "moth" ? 1.2 : 0.9
        tx += sin(wob) * reach
        tz += cos(wob * 1.3) * reach
        const dx = tx - e.x,
          dz = tz - e.z,
          l = hypot(dx, dz) || 1,
          k = min(l, v * dt)
        e.x += (dx / l) * k
        e.z += (dz / l) * k
        const lift =
          l > 6
            ? max(0, engine.height(e.x, e.z)) +
              (tops?.tall(e.x, e.z) ?? 0) +
              s.high
            : -1e9
        e.y += (max(ty + min(3, l * 0.2), lift) - e.y) * min(1, dt * 3)
        e.yaw = turned(e.yaw, atan2(dx, dz), ease(9, dt))
        e.pace = v
        e.beat += dt * 26
        if (l < 2 && e.wait <= 0 && phase === "wave") {
          e.wait = e.kind === "moth" ? 0.8 : 1.2
          if (tower) tower.hp -= s.hurt * 1.6
          else if ((e.kind === "moth" && !solo) || down) chip(s.hurt, e.x, e.z)
          else if (abs(e.y - y - 1.9) < 1.6) ouch(s.hurt, e.x, e.z)
        }
        return
      }
      // Round and round, closing in, and up over whatever is underneath.
      const beaming = e.kind === "mother" && e.mode === 1,
        ring = boss ? 26 - e.rage * 4 : 15,
        a =
          atan2(e.x - mx, e.z - mz) + e.spin * (home_ > ring + 6 ? 0.12 : 0.5),
        r = max(ring, home_ - 8),
        gx = beaming ? e.ax - e.x : mx + sin(a) * r - e.x,
        gz = beaming ? e.az - e.z : mz + cos(a) * r - e.z,
        l = hypot(gx, gz) || 1,
        lift = max(0, engine.height(e.x, e.z)) + (tops?.tall(e.x, e.z) ?? 0),
        want =
          max(my + s.high - (boss ? e.rage * 2.5 : 0), lift + 4) +
          sin(clock * 1.7 + e.id) * 0.7,
        k = min(l, v * dt * (beaming ? 1.8 : 1))
      e.x += (gx / l) * k
      e.z += (gz / l) * k
      e.y += (want - e.y) * min(1, dt * 1.6)
      e.yaw += dt * 1.4 * e.spin
      e.pace = v
      if (boss && !s.calm) beam(e, dt)
      if (e.wait <= 0 && home_ < s.far! && !beaming) {
        const at =
          !down && phase === "wave" && near_ < s.far! && random() < 0.55
        e.wait = boss ? 0.62 - e.rage * 0.08 : 2.1 + random()
        lob(
          e,
          at ? x : mx,
          (at ? y - duck * 0.7 : my + 0.4) + 1.6,
          at ? z : mz,
          s.hurt,
          24,
          0,
        )
      }
      return
    }
    // On foot. The ones that are cross come for whoever is shooting.
    if (e.kind === "ram" || e.kind === "plow") {
      if (charge(e, dt * slow, near_, home_)) return
    } else if (e.kind === "chief") {
      if (leap(e, dt * slow, near_, home_)) return
    } else if (e.kind === "gopher" && e.mode === 0) {
      if (random() < dt * 14)
        speck(
          e.x + random() - 0.5,
          e.y + 0.1,
          e.z + random() - 0.5,
          random() * 2 - 1,
          2 + random() * 2,
          random() * 2 - 1,
          snowy ? 0xe8eef8 : 0x8a5a38,
          0.5,
          0.3,
        )
      if (home_ < 11 + (e.id % 4) * 2 || (near_ < 4 && home_ < 30)) {
        e.mode = 1
        e.wait = 0.7
        puff(e.x, e.y + 0.2, e.z, 18, 0x8a5a38, 1.1, 0.34)
        w.sfx("thud")
      }
    } else if (e.kind === "spotter") {
      const tx = down ? mx : x,
        tz = down ? mz : z,
        ty = down ? my + 1.6 : y + 1.7 - duck * 0.7
      e.t -= dt * slow
      if (e.mode === 1) {
        // The line trails a little way behind whoever it is on.
        const k = ease(5, dt)
        e.ax += (tx - e.ax) * k
        e.az += (tz - e.az) * k
        e.pace = 0
        e.arm = 0
        e.yaw = turned(e.yaw, atan2(e.ax - e.x, e.az - e.z), ease(9, dt))
        if (e.hurt > 0 && clock - lastWeak < 0.1) {
          e.mode = 0
          e.t = 2.4
        } else if (e.t <= 0) {
          e.mode = 0
          e.t = 3.4 + random()
          const sy = e.y + 2.8
          line(e.x, sy, e.z, e.ax, ty, e.az, 0xff3a5a, 0.22, 0.24)
          w.sfx("zap")
          e.asked = -9
          if (hypot(tx - e.ax, tz - e.az) < 1.1 && sees(e, tx, ty, tz)) {
            if (down) chip(s.hurt, e.x, e.z)
            else if (duck < 0.6) ouch(s.hurt, e.x, e.z)
          }
        }
        return
      }
      if (e.t <= 0 && (near_ < s.far! || home_ < 28) && sees(e, tx, ty, tz)) {
        e.mode = 1
        e.t = 1.65
        e.ax = tx + random() * 4 - 2
        e.az = tz + random() * 4 - 2
        w.sfx("hum")
        return
      }
    } else if (e.kind === "medic") {
      let who: Enemy | null = null,
        least = 0.96
      for (let i = 0; i < list.length; i++) {
        const o = list[i]
        if (o === e || o.gone || o.kind === "medic" || under_(o)) continue
        if (hypot(o.x - e.x, o.z - e.z) > 11 || abs(o.y - e.y) > 6) continue
        const f = o.hp / o.full
        if (f < least) {
          least = f
          who = o
        }
      }
      if (who) {
        who.hp = min(who.full, who.hp + (who.s.boss ? 26 : 16 + wave * 2) * dt)
        e.yaw = turned(e.yaw, atan2(who.x - e.x, who.z - e.z), ease(8, dt))
        e.ax = who.x
        e.az = who.z
        e.asked = mid(who)
        e.mode = 1
        e.pace += (0 - e.pace) * ease(8, dt)
        return
      }
      e.mode = 0
    }
    // Cardboard is as good as the real thing.
    let lure: Patch | null = null
    if (!boss)
      for (const p of patches)
        if (p.kind === "decoy" && hypot(p.x - e.x, p.z - e.z) < 24) lure = p
    // And some only want to break things.
    let prey: Tower | Fence | Patch | null = null
    if (e.kind === "chewer" && !lure) {
      let d = 34
      for (const t of towers) {
        const l = hypot(t.x - e.x, t.z - e.z)
        if (l < d) {
          d = l
          prey = t
        }
      }
      if (!prey)
        for (const t of walls) {
          const l = hypot(t.x - e.x, t.z - e.z)
          if (l < d) {
            d = l
            prey = t
          }
        }
    }
    const digging = under_(e),
      chase =
        !lure &&
        !prey &&
        !digging &&
        (e.mad || (boss && near_ < 9)) &&
        !down &&
        near_ < (solo ? 60 : 22) &&
        abs(y - e.y) < 3,
      tx = lure ? lure.x : prey ? prey.x : x,
      tz = lure ? lure.z : prey ? prey.z : z,
      after = !!lure || !!prey || chase,
      gap = hypot(tx - e.x, tz - e.z),
      wide = s.wide * (e.cap ? 1.3 : 1),
      reach = wide + (after ? 1.1 : HOME * 0.62),
      there = after ? gap < reach + 0.4 : home_ < reach + 1
    let a = e.yaw
    if (after && gap < (lure ? 24 : 13)) a = atan2(tx - e.x, tz - e.z)
    else a = land.toward(e.x, e.z)
    // Pink ones never come straight at you.
    if (e.kind === "skitter" && !there) a += sin(clock * 5 + e.id) * 0.55
    let wall: Fence | null = null,
      tower: Tower | null = null
    if (!digging) {
      for (const f of walls) {
        const p = e.x + sin(a) * 0.9 - f.x,
          q = e.z + cos(a) * 0.9 - f.z
        if (
          abs(p * cos(f.yaw) - q * sin(f.yaw)) < 2.3 + wide * 0.5 &&
          abs(p * sin(f.yaw) + q * cos(f.yaw)) < 0.7 + wide * 0.6
        )
          wall = f
      }
      for (const t of towers)
        if (hypot(t.x - e.x, t.z - e.z) < wide + 1) tower = t
    }
    const throws =
        !!s.far &&
        e.kind !== "spotter" &&
        home_ < s.far * 0.8 &&
        !after &&
        e.tosses < 4 &&
        sees(e, mx, my + 2, mz),
      stop = there || !!wall || !!tower || throws
    // Wedged somewhere: picked up and set down nearer.
    if (stop || hypot(e.x - e.wx, e.z - e.wz) > 1.6) {
      e.wx = e.x
      e.wz = e.z
      e.wt = clock
    } else if (clock - e.wt > (cold ? 9 : 5) && doors.length) {
      const d = doors[floor(random() * doors.length)]
      e.x = e.wx = d[0]
      e.z = e.wz = d[1]
      e.y = floorAt(d[0], d[1], w.ground.low(d[0], d[1]) ?? my)
      e.fall = 1
      e.wt = clock
      return
    }
    e.yaw = turned(
      e.yaw,
      throws || there
        ? after
          ? atan2(tx - e.x, tz - e.z)
          : atan2(mx - e.x, mz - e.z)
        : a,
      ease(7, dt),
    )
    e.pace += ((stop ? 0 : v) - e.pace) * ease(8, dt)
    if (e.pace > 0.05) {
      // Shoulder room.
      let px = 0,
        pz = 0
      for (let i = 0; i < list.length; i++) {
        const o = list[i]
        if (o === e || o.s.high || o.gone) continue
        const dx = e.x - o.x,
          dz = e.z - o.z,
          both = wide + o.s.wide
        if (dx > both || dx < -both || dz > both || dz < -both) continue
        const d = hypot(dx, dz)
        if (d < both && d > 0.01) {
          px += (dx / d) * (both - d) * 3
          pz += (dz / d) * (both - d) * 3
        }
      }
      const nx = e.x + (sin(a) * e.pace + px) * dt,
        nz = e.z + (cos(a) * e.pace + pz) * dt
      if (digging) {
        e.x += sin(a) * e.pace * dt
        e.z += cos(a) * e.pace * dt
      } else if (open(nx, nz, e.y)) {
        e.x = nx
        e.z = nz
      } else if (open(nx, e.z, e.y)) e.x = nx
      else if (open(e.x, nz, e.y)) e.z = nz
      else {
        e.x += sin(a) * e.pace * dt * 0.6
        e.z += cos(a) * e.pace * dt * 0.6
      }
      e.y += (floorAt(e.x, e.z, e.y) - e.y) * min(1, dt * 12)
      e.beat += (e.pace * dt * 1.9) / e.size
    }
    if (e.wait > 0 || phase !== "wave" || digging) return
    if (e.kind === "fuse" && (there || wall || tower)) {
      if (home_ < HOME + 3) chip(s.hurt, e.x, e.z)
      if (near_ < 5) ouch(36, e.x, e.z)
      if (wall) {
        wall.hp -= 220
        if (wall.hp <= 0) topple(wall)
      }
      if (tower) tower.hp -= 160
      if (lure) lure.hp -= 160
      kill(e, false)
      zaps--
      return
    }
    if (wall || tower || there) {
      const hurt = s.hurt * (e.cap ? 1.5 : 1)
      e.wait = boss ? 1.5 : 1
      e.arm = 1
      if (wall) {
        wall.hp -= hurt * (e.kind === "chewer" ? 2.6 : 1.4)
        puff(
          wall.x + (e.x - wall.x) * 0.3,
          wall.y + 0.8,
          wall.z + (e.z - wall.z) * 0.3,
          4,
          0x8a5238,
          0.6,
        )
        if (wall.hp <= 0) topple(wall)
      } else if (tower) tower.hp -= hurt * (e.kind === "chewer" ? 1.8 : 1.3)
      else if (lure) lure.hp -= hurt
      else if (chase) ouch(hurt * 1.4, e.x, e.z)
      else {
        chip(hurt, e.x, e.z)
        puff(
          mx + (e.x - mx) * 0.4,
          my + 1.4,
          mz + (e.z - mz) * 0.4,
          5,
          0x9fe8f0,
          0.7,
        )
      }
      if (boss) {
        shake = max(shake, 0.5)
        if (near_ < 7) ouch(22, e.x, e.z)
        w.sfx("thump")
      }
    } else if (throws) {
      e.wait = 2.6 + random() * 1.2
      e.tosses++
      e.arm = 1
      const at = !down && near_ < 24 && random() < 0.5
      lob(
        e,
        at ? x : mx,
        at ? y + 1.4 - duck * 0.7 : my + 1.6,
        at ? z : mz,
        s.hurt,
        15,
        7,
        e.kind === "frost",
      )
    }
  }
  function lob(
    e: Enemy,
    tx: number,
    ty: number,
    tz: number,
    hurt: number,
    v: number,
    g: number,
    cold = false,
  ) {
    if (shots.length > 70) return
    const s = e.s,
      sy = e.y + (s.high ? 0 : s.tall * 0.8),
      dx = tx - e.x,
      dz = tz - e.z,
      t = (hypot(dx, dz) || 1) / v
    shots.push({
      from: -1,
      bit: false,
      kind: "foe",
      x: e.x,
      y: sy,
      z: e.z,
      vx: dx / t + (random() - 0.5) * 1.6,
      vy: (ty - sy) / t + (g * t) / 2,
      vz: dz / t + (random() - 0.5) * 1.6,
      life: t + 1.2,
      arm: null,
      hurt,
      ink: cold ? 0xe4f4ff : s.high ? 0xff5f9a : 0xff9a4a,
      seen: [],
      drop: g,
      icy: cold,
      to: null,
      stuck: false,
    })
  }
  // ------------------------------------------------------------- in the air
  // Three little ones, or a second bang, from where the first one went off.
  const pieces = (b: Shot, many: number, share: number) => {
    for (let i = 0; i < many; i++) {
      const a = (i / many) * PI * 2 + random()
      shots.push({
        ...b,
        seen: [],
        y: b.y + 0.4,
        vx: sin(a) * 6,
        vy: 7 + random() * 2,
        vz: cos(a) * 6,
        life: 1.6,
        hurt: b.hurt * share,
        drop: 14,
        to: null,
        kind: "arc",
        bit: true,
      })
    }
  }
  const fly = (b: Shot, dt: number): boolean => {
    using = b.from >= 0 ? kit[b.from] : null
    const [ax, ay, az] = [b.x, b.y, b.z],
      over = soar(b, dt)
    if (b.from >= 0) acts.shot(ax, ay, az, b.x, b.y, b.z)
    using = null
    return over
  }
  const soar = (b: Shot, dt: number): boolean => {
    b.life -= dt
    const arm_ = 1 + has("arm") * 0.25,
      grown = 1 + wave * 0.09
    if (b.stuck) {
      // Foam, on whatever it landed on.
      if (b.to && !b.to.gone) {
        b.x = b.to.x
        b.y = mid(b.to)
        b.z = b.to.z
        b.to.held = max(b.to.held, 0.2)
      }
      if (random() < dt * 20) speck(b.x, b.y, b.z, 0, 1, 0, b.ink, 0.4, 0.3)
      if (b.life > 0) return false
      blast(b.x, b.y, b.z, 4.4 * arm_, 125 * arm_ * grown, true, b.ink)
      for (const e of list)
        if (hypot(e.x - b.x, e.z - b.z) < 4.6 * arm_) e.held = max(e.held, 2)
      return true
    }
    // A twister wanders along, picking things up as it goes.
    if (b.arm?.pull && !b.bit) {
      const reach = b.arm.pull * arm_
      b.vy += (floorAt(b.x, b.z, homeY) + 1.6 - b.y) * dt * 4 - b.vy * dt * 3
      const u = b.x + b.vx * dt,
        v = b.z + b.vz * dt
      if (solid(u, b.y + 0.6, v)) b.vx = b.vz = 0
      else {
        b.x = u
        b.z = v
      }
      b.y += b.vy * dt
      b.drop += dt
      const tick = b.drop > 0.22
      if (tick) b.drop = 0
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i],
          dx = b.x - e.x,
          dz = b.z - e.z,
          l = hypot(dx, dz) || 1
        if (e.gone || e.fall > 0.4 || under_(e) || l > reach) continue
        if (!e.s.boss) {
          const k = min(l, dt * 9 * (1.3 - l / reach)),
            q = 0.9
          const eu = e.x + (dx / l) * k - (dz / l) * k * q,
            ev = e.z + (dz / l) * k + (dx / l) * k * q
          if (e.s.high || open(eu, ev, e.y)) {
            e.x = eu
            e.z = ev
          }
          e.held = max(e.held, 0.12)
        }
        if (tick) strike(e, b.hurt, true, 0, b.x, b.z)
      }
      for (let k = 0; k < 3; k++) {
        const t = random(),
          a = clock * 11 + t * 9 + k * 2.1,
          r = 0.5 + t * 2.2
        speck(
          b.x + sin(a) * r,
          b.y - 1.4 + t * 5,
          b.z + cos(a) * r,
          cos(a) * 5,
          2,
          -sin(a) * 5,
          k ? b.ink : 0xffffff,
          0.35,
          0.16 + t * 0.24,
        )
      }
      if (b.life > 0) return false
      blast(b.x, b.y, b.z, 5 * arm_, b.hurt * 5, true, b.ink)
      return true
    }
    const v = hypot(b.vx, b.vy, b.vz),
      steps = max(1, Math.ceil((v * dt) / 0.7)),
      mine = b.kind !== "foe",
      thrown_ = !b.arm && mine
    if (b.kind === "home") {
      if (!b.to || b.to.gone) b.to = nearest(b.x, b.z, 90, null)
      if (b.to) {
        const dx = b.to.x - b.x,
          dy = mid(b.to) - b.y,
          dz = b.to.z - b.z,
          l = hypot(dx, dy, dz) || 1,
          k = ease(6, dt)
        b.vx += ((dx / l) * v - b.vx) * k
        b.vy += ((dy / l) * v - b.vy) * k
        b.vz += ((dz / l) * v - b.vz) * k
      }
    }
    for (let k = 0; k < steps; k++) {
      const q = dt / steps
      b.vy -= b.drop * q
      b.x += b.vx * q
      b.y += b.vy * q
      b.z += b.vz * q
      const under = floorAt(b.x, b.z, homeY),
        hitsLand = b.y < under || solid(b.x, b.y, b.z)
      if (!mine) {
        let gone = false
        if (!down && hypot(b.x - x, b.y - y - 1.4 + duck * 0.8, b.z - z) < 1) {
          if (safe > 0) return false
          ouch(b.hurt, b.x - b.vx, b.z - b.vz, b.icy ? 2.4 : 0)
          gone = true
        } else if (hypot(b.x - cx, b.z - cz) < 1.9 && b.y < homeY + 4) {
          chip(b.hurt, b.x - b.vx, b.z - b.vz)
          gone = true
        } else if (hitsLand) gone = true
        else
          for (const f of walls)
            if (hypot(f.x - b.x, f.z - b.z) < 1.9 && b.y < f.y + 1.4)
              gone = true
        for (const p of patches)
          if (
            p.kind === "decoy" &&
            hypot(p.x - b.x, p.z - b.z) < 1 &&
            b.y < p.y + 3
          ) {
            p.hp -= b.hurt
            gone = true
          }
        if (gone) {
          puff(b.x, b.y, b.z, 6, b.ink, 0.6)
          return true
        }
        continue
      }
      let hit: Enemy | null = null
      for (let i = 0; i < list.length && !hit; i++) {
        const e = list[i]
        if (
          !e.gone &&
          e.fall <= 0.6 &&
          !under_(e) &&
          hypot(e.x - b.x, e.z - b.z) < e.s.wide + 0.45 &&
          b.y > e.y - 0.3 &&
          b.y < e.y + e.s.tall + 0.3 &&
          !b.seen.includes(e.id)
        )
          hit = e
      }
      if (b.kind === "disc") {
        if (hit) {
          b.seen.push(hit.id)
          strike(hit, b.hurt, true, 0, b.x - b.vx, b.z - b.vz)
          if (b.seen.length >= (b.arm?.through ?? 1) + (using?.smart ? 4 : 0))
            return true
          // On to the next one, if there is a next one.
          const on = nearest(b.x, b.z, 14, b.seen)
          if (on) {
            const dx = on.x - b.x,
              dy = mid(on) - b.y,
              dz = on.z - b.z,
              l = hypot(dx, dy, dz) || 1
            b.vx = (dx / l) * v
            b.vy = (dy / l) * v
            b.vz = (dz / l) * v
          }
        } else if (hitsLand) {
          puff(b.x, b.y, b.z, 8, b.ink, 0.6)
          return true
        }
        continue
      }
      if (!thrown_) {
        // Left where it lands, for whoever comes along.
        if (b.arm?.stick && hitsLand && !hit) {
          const mine_ = patches.filter((p) => p.kind === "trap" && p.from! >= 0)
          if (mine_.length > 8) mine_[0].hp = -1
          const prop = engine.make(works.trap.base, "bright")
          prop.at(b.x, under, b.z, random() * 6)
          patches.push({
            kind: "trap",
            x: b.x,
            y: under,
            z: b.z,
            r: b.arm.blast ?? 4,
            life: 60,
            hp: 1,
            prop,
            hurt: b.hurt,
            from: b.from,
          })
          w.sfx("click")
          return true
        }
        if (hit || hitsLand) {
          const wide = (b.arm?.blast ?? 2) * (b.bit ? 0.75 : 1)
          if (b.arm?.scatter && !b.bit) pieces(b, b.arm.scatter, 0.45)
          if (using?.smart && !b.bit) {
            if (b.kind === "orb")
              for (const e of list)
                if (
                  !e.s.boss &&
                  !e.gone &&
                  hypot(e.x - b.x, e.z - b.z) < wide + 3
                ) {
                  const u = e.x + (b.x - e.x) * 0.5,
                    v = e.z + (b.z - e.z) * 0.5
                  if (e.s.high || open(u, v, e.y)) {
                    e.x = u
                    e.z = v
                  }
                }
            if (b.kind === "arc") pieces(b, 3, 0.4)
            if (b.kind === "rocket") pieces(b, 1, 0.5)
          }
          blast(b.x, b.y, b.z, wide, b.hurt, b.from >= 0, b.ink)
          return true
        }
        continue
      }
      if (!hit && !hitsLand && b.life > 0) continue
      const gy = max(b.y, under)
      if (b.kind === "freeze") {
        const r = 7.5 * arm_
        blast(b.x, gy, b.z, r, 60 * arm_ * grown, true, 0xffffff)
        for (const e of list)
          if (hypot(e.x - b.x, e.z - b.z) < r + 1 && e.kind !== "frost")
            e.cold = 4.2 * (snowy ? 1.3 : 1)
        return true
      }
      if (b.kind === "foam") {
        b.stuck = true
        b.to = hit
        b.y = gy
        b.life = 1.1
        w.sfx("splat")
        return false
      }
      if (b.kind === "bounce") {
        if (hit || hitsLand) {
          blast(b.x, gy + 0.3, b.z, 2.7 * arm_, 62 * arm_ * grown, true, b.ink)
          if (b.seen.length >= 60 || ++b.hurt > 6 || b.life <= 0) return true
          // Off again, toward somebody if there is anybody.
          const on = nearest(b.x, b.z, 13, hit ? [hit.id] : null),
            a = on ? atan2(on.x - b.x, on.z - b.z) : random() * 6.28,
            far = on ? hypot(on.x - b.x, on.z - b.z) : 6
          b.y = max(b.y, under + 0.4)
          b.vy = 8
          b.vx = sin(a) * (far / 1.1)
          b.vz = cos(a) * (far / 1.1)
          return false
        }
        return b.life <= 0
      }
      // A magnet or a cardboard cutout, set up where it lands.
      const px = open(b.x, b.z, under) ? b.x : x,
        pz = open(b.x, b.z, under) ? b.z : z,
        py = floorAt(px, pz, homeY),
        decoy = b.kind === "decoy",
        prop = engine.make(decoy ? cutout : tossOf("magnet").bits, "bright")
      prop.at(
        px,
        py + (decoy ? 0 : 1.2),
        pz,
        atan2(x - px, z - pz),
        0,
        0,
        decoy ? 1.2 : 2,
      )
      patches.push({
        kind: decoy ? "decoy" : "magnet",
        x: px,
        y: py,
        z: pz,
        r: decoy ? 24 : 10.5 * arm_,
        life: decoy ? 9 * arm_ : 2.6,
        hp: 260 * grown,
        prop,
      })
      w.sfx(decoy ? "found" : "hum")
      return true
    }
    return b.life <= 0
  }
  // ------------------------------------------------------------------ a moment
  const free = (u: number, v: number) => {
    if (
      !open(u, v, y) ||
      w.ground.low(u, v) === null ||
      hypot(u - cx, v - cz) < 2.1 ||
      hypot(u - cx, v - cz) > R - 6
    )
      return false
    for (const f of walls) {
      const p = u - f.x,
        q = v - f.z
      if (
        abs(p * cos(f.yaw) - q * sin(f.yaw)) < 2.3 &&
        abs(p * sin(f.yaw) + q * cos(f.yaw)) < 0.75 &&
        y < f.y + 1.2
      )
        return false
    }
    return true
  }
  const step = (dx: number, dz: number) => {
    if (free(x + dx, z + dz)) {
      x += dx
      z += dz
    } else if (free(x + dx, z)) x += dx
    else if (free(x, z + dz)) z += dz
    else if (!open(x, z, y)) {
      // Somewhere they shouldn't be: back toward the middle.
      x += (cx - x) * 0.04
      z += (cz - z) * 0.04
      y = floorAt(x, z, y)
    }
  }
  // Over a wall of their own, or up onto anything chest high.
  const over = () => {
    if (vault || down > 0) return
    const l = hypot(ux_, uz_) || 1,
      dx = ux_ / l,
      dz = uz_ / l
    for (const f of walls) {
      const p = x + dx * 0.9 - f.x,
        q = z + dz * 0.9 - f.z
      if (
        abs(p * cos(f.yaw) - q * sin(f.yaw)) > 2.4 ||
        abs(p * sin(f.yaw) + q * cos(f.yaw)) > 1
      )
        continue
      for (const far of [2.2, 2.8]) {
        const u = x + dx * far,
          v = z + dz * far
        if (!free(u, v)) continue
        vault = { t: 0, from: [x, y, z], to: [u, floorAt(u, v, y), v] }
        w.sfx("grab")
        return
      }
    }
    const u = x + dx * 1.1,
      v = z + dz * 1.1,
      k = cellOf(u, v)
    if (k < 0) return
    const top = land.lie[k],
      rise = top - y
    if (!(rise > 0.8 && rise < 2.7) || hypot(u - cx, v - cz) > R - 6) return
    vault = { t: 0, from: [x, y, z], to: [u, top, v] }
    w.sfx("grab")
  }
  // ---------------------------------------------------------------- specials
  const unleash = () => {
    const g = gun()
    if (act || down > 0 || phase !== "wave" || g.charge < 100) {
      w.sfx("tock")
      return false
    }
    g.charge = 0
    specials_++
    const k = specials[g.a.kind],
      [fx, fy, fz] = face(),
      q = look(eye[0], eye[1], eye[2], fx, fy, fz, 46, 0.4),
      far = max(6, q.at - 0.5)
    act = {
      g,
      t: k.secs + (g.a.wind ? 1 : 0),
      tick: 0,
      x: eye[0] + fx * far,
      y: eye[1] + fy * far,
      z: eye[2] + fz * far,
    }
    if (g.a.kind === "ray") {
      g.ammo = magOf(g)
      loading = 0
      spin = 1
    }
    w.shout(k.name, 1500)
    w.sfx("roar")
    shake = max(shake, 0.4)
    puff(x, y + 1.4, z, 30, g.a.ink, 1.6, 0.24)
    return true
  }
  const bolt = (b: Partial<Shot> & { x: number; y: number; z: number }) => {
    const g = act!.g
    shots.push({
      from: kit.indexOf(g),
      bit: false,
      kind: "home",
      vx: 0,
      vy: 0,
      vz: 0,
      life: 4,
      arm: g.a,
      hurt: g.a.hurt * (g.a.many ?? 1),
      ink: g.a.ink,
      seen: [],
      drop: 0,
      icy: false,
      to: null,
      stuck: false,
      ...b,
    })
  }
  const anyone = (far: number) => {
    const near_ = list.filter(
      (e) =>
        !e.gone && e.fall <= 0.5 && !under_(e) && hypot(e.x - x, e.z - z) < far,
    )
    return near_[floor(random() * near_.length)] ?? null
  }
  function special(dt: number) {
    if (!act) return
    const { g } = act,
      { a } = g,
      worth_ = a.hurt * (a.many ?? 1) * (1 + g.hot * 0.18),
      // A second or so of what it does anyway, which is what these are cut from.
      much = worth_ * min(a.rate, 12)
    act.t -= dt
    act.tick -= dt
    using = g
    if (a.kind === "cone") {
      for (let i = 0; i < 3; i++) {
        const b = random() * PI * 2,
          r = 3 + random() * 5
        speck(
          x + sin(b) * r,
          y + 0.2,
          z + cos(b) * r,
          sin(b) * 1.5,
          4 + random() * 3,
          cos(b) * 1.5,
          random() < 0.5 ? 0xff7a2a : 0xffd04a,
          0.5,
          0.34,
        )
      }
      if (act.tick <= 0) {
        act.tick = 0.25
        for (let i = list.length - 1; i >= 0; i--)
          if (hypot(list[i].x - x, list[i].z - z) < 8.4 + list[i].s.wide)
            strike(list[i], much * 0.3, true, 0, x, z)
      }
    } else if (a.kind === "chain") {
      if (act.tick <= 0) {
        act.tick = 0.22
        const e = anyone(48)
        if (e) {
          line(
            e.x + random() * 4 - 2,
            e.y + 26,
            e.z,
            e.x,
            mid(e),
            e.z,
            a.ink,
            0.2,
            0.3,
            true,
          )
          blast(e.x, mid(e), e.z, 3, much * 0.8, true, a.ink)
        }
      }
    } else if (a.kind === "arc") {
      if (act.tick <= 0) {
        act.tick = 0.2
        const b = random() * PI * 2,
          r = sqrt(random()) * 8
        bolt({
          kind: "arc",
          x: act.x + sin(b) * r,
          y: act.y + 24,
          z: act.z + cos(b) * r,
          vy: -26,
          life: 2.4,
          drop: 10,
        })
      }
    } else if (a.kind === "rocket" || a.kind === "home") {
      if (act.tick <= 0) {
        const lots = a.kind === "home" ? 16 : 10
        act.tick = 1.5 / lots
        const b = yaw + (random() - 0.5) * 2.4,
          v = a.speed ?? 30
        bolt({
          x,
          y: y + 2.2,
          z,
          vx: sin(b) * v * 0.7,
          vy: v * 0.7,
          vz: cos(b) * v * 0.7,
          to: anyone(60),
        })
      }
    } else if (a.kind === "disc") {
      for (let i = 0; i < 4; i++) {
        const b = clock * 5 + (i * PI) / 2,
          u = x + sin(b) * 3.6,
          v = z + cos(b) * 3.6
        for (let j = 0; j < 2; j++)
          speck(
            u,
            y + 1.2,
            v,
            0,
            0,
            0,
            j ? 0xffffff : a.ink,
            0.09,
            0.5 - j * 0.2,
          )
      }
      if (act.tick <= 0) {
        act.tick = 0.2
        for (let i = list.length - 1; i >= 0; i--) {
          const e = list[i],
            l = hypot(e.x - x, e.z - z)
          if (l < 4.8 + e.s.wide && e.y - y < 4) {
            strike(e, much * 0.42, true, 0, x, z)
            if (!e.gone && !e.s.boss)
              shove(e, (e.x - x) / (l || 1), (e.z - z) / (l || 1), 0.7)
          }
        }
      }
    } else if (a.kind === "orb") {
      for (let i = 0; i < 4; i++) {
        const b = random() * PI * 2,
          r = 4 + random() * 7
        speck(
          act.x + sin(b) * r,
          act.y + random() * 3,
          act.z + cos(b) * r,
          -sin(b) * r * 1.6,
          1,
          -cos(b) * r * 1.6,
          a.ink,
          0.5,
          0.26,
        )
      }
      for (const e of list) {
        const dx = act.x - e.x,
          dz = act.z - e.z,
          l = hypot(dx, dz)
        if (e.gone || e.s.boss || l > 13 || l < 0.8) continue
        const v = min(l, dt * 9),
          u = e.x + (dx / l) * v,
          q = e.z + (dz / l) * v
        if (e.s.high || open(u, q, e.y)) {
          e.x = u
          e.z = q
        }
      }
      if (act.t <= 0) blast(act.x, act.y, act.z, 9, much * 3.4, true, a.ink)
    }
    using = null
    if (act.t <= 0) act = null
  }
  let sideways = 0
  function person(dt: number, h: Hands) {
    const g = gun(),
      playing = phase === "wave" || phase === "rest",
      stand = down <= 0 && phase !== "pick"
    // The blaster comes round a moment after they do.
    lagX = (h.turn / max(0.004, dt)) * 0.016
    lagY = (h.tip / max(0.004, dt)) * 0.016
    {
      const [p, q] = gp.owe(dt)
      pitch = max(-1.2, pitch - p)
      climb += p * 0.7
      yaw += q
    }
    // A thumb is slowed down on its way past something worth hitting.
    const drag = h.touch && mark.hit && down <= 0 ? (h.aim ? 0.5 : 0.62) : 1
    yaw -= h.turn * drag
    // A little help holding on to something, for a thumb.
    if (h.touch && playing && down <= 0) {
      const [fx, fy, fz] = face(),
        q = look(eye[0], eye[1], eye[2], fx, fy, fz, 60, 1.5, null, false).hit
      if (q) {
        const dx = q.x - eye[0],
          dz = q.z - eye[2],
          dy = mid(q) - eye[1],
          k = min(1, dt * (h.fire || h.auto ? 3.6 : 1.6) * (h.aim ? 0.7 : 1))
        yaw += turn(atan2(dx, dz) - yaw) * k
        pitch += (-atan2(dy, hypot(dx, dz)) - pitch) * k
      }
    }
    // Most of a kick settles again by itself.
    if (climb > 0) {
      const back_ = min(climb, dt * (since > 0.12 ? 0.5 : 0.12))
      climb -= back_
      pitch += back_
    }
    pitch = max(-1.1, min(0.9, pitch + h.tip * drag))
    flinch = max(0, flinch - dt)
    if (down > 0) {
      down -= dt
      fallen += dt
      if (down <= 0 && playing) {
        hp = full()
        if (!solo) {
          x = cx + sin(yaw) * 5
          z = cz + cos(yaw) * 5
        }
        if (!open(x, z, solo ? y : homeY)) {
          x = cx + 4
          z = cz
        }
        y = floorAt(x, z, solo ? y : homeY)
        safe = 2
        fallen = 0
        flinch = 0
        // Room to get up again.
        if (solo)
          for (const e of list)
            if (!e.s.boss && hypot(e.x - x, e.z - z) < 9) e.lift = 2
        kit.forEach((k) => (k.ammo = magOf(k)))
      }
    }
    const push = stand && phase !== "over" ? min(1, hypot(h.x, h.y)) : 0,
      firing =
        stand &&
        playing &&
        !eating &&
        (h.fire || (h.auto && !!mark.hit && mark.at < min(g.a.far, 60))),
      run = h.run && h.y > 0 && !firing && !h.aim && !eating,
      legs =
        (1 + has("legs") * 0.08 + w.worn.boots * 0.04) *
        (sugar > 0 ? 1.18 : 1) *
        (icy > 0 ? 0.62 : 1) *
        (eating ? 0.75 : 1) *
        (1 - (g.a.heavy ?? 0)),
      go =
        push *
        (run ? 9.4 : h.aim ? 4 * (1 + tr.light * 0.25) : 6.6) *
        (1 + tr.sprint * 0.04) *
        (odd.has("fast") ? 1.2 : 1) *
        legs
    let slick = false
    for (const p of patches)
      if (p.kind === "ice" && hypot(p.x - x, p.z - z) < p.r) slick = true
    sprinting = run && push > 0.5
    ads +=
      ((h.aim && stand && !eating ? 1 : 0) - ads) *
      ease(13 * (1 + tr.draw * 0.25), dt)
    pace += (go - pace) * ease(slick ? 2 : 12, dt)
    if (push > 0.02) {
      const a = yaw - atan2(h.x, h.y),
        k = slick ? ease(1.6, dt) : 1
      ux_ += (sin(a) - ux_) * k
      uz_ += (cos(a) - uz_) * k
    } else if (!slick && pace < 0.3) ux_ = uz_ = 0
    if (dashT > 0) {
      dashT -= dt
      const v = (slide ? 13 * min(1, dashT * 3 + 0.4) : 19) * dt
      step(dashX * v, dashZ * v)
      if (slide && random() < dt * 30)
        speck(x, y + 0.1, z, 0, 1, 0, snowy ? 0xffffff : 0xd8c8b8, 0.4, 0.2)
      if (has("slip"))
        for (let i = list.length - 1; i >= 0; i--) {
          const e = list[i],
            l = hypot(e.x - x, e.z - z)
          if (e.gone || e.s.boss || l > 1.6 + e.s.wide || e.lift > 0) continue
          e.lift = 1.2
          strike(e, 40 * has("slip") * (1 + wave * 0.05), true, 0, x, z)
        }
    } else if (vault) {
      // Up and over whatever was in the way.
      vault.t += dt / 0.26
      const q = min(1, vault.t),
        up1 = min(1, q * 1.6)
      x = vault.from[0] + (vault.to[0] - vault.from[0]) * q
      z = vault.from[2] + (vault.to[2] - vault.from[2]) * q
      y =
        vault.from[1] + (vault.to[1] - vault.from[1]) * up1 + sin(q * PI) * 0.75
      vy = 0
      if (q >= 1) vault = null
    } else if (pace > 0.05 && (push > 0.02 || slick)) {
      const px = x,
        pz = z
      step(ux_ * pace * dt, uz_ * pace * dt)
      // Hardly moved, and going somewhere: see if it can be climbed.
      if (
        push > 0.5 &&
        hypot(x - px, z - pz) < pace * dt * 0.35 &&
        (run || hop < 0.3 || off > 0.05)
      )
        over()
    }
    sideways = push > 0.02 ? h.x : 0
    // Down behind a wall when there's one in the way and nothing to shoot.
    let cover = dashT > 0 && slide ? 1 : 0
    if (!firing && ads < 0.3 && pace < 7)
      for (const f of walls) if (hypot(f.x - x, f.z - z) < 2.6) cover = 1
    duck += (cover - duck) * ease(10, dt)
    const under = floorAt(x, z, y)
    hop += dt
    off = y > under + 0.05 ? off + dt : 0
    if (!off) twice = false
    if (hop < 0.14 && stand && !vault) {
      if (off < 0.12) {
        vy = 7
        hop = 9
        off = 0.2
        // Out of a slide all of the speed comes along.
        if (dashT > 0 && slide) {
          pace = 13
          ux_ = dashX
          uz_ = dashZ
          dashT = 0
          slid = clock
        }
        w.sfx("toss")
      } else if (tr.double && !twice) {
        vy = 6.6
        hop = 9
        twice = true
        puff(x, y, z, 8, 0xffffff, 0.5, 0.14)
        w.sfx("toss")
      }
    }
    if (!vault) {
      const float = tr.hover && h.aim && vy < 0
      vy -=
        19 *
        (float ? 0.16 : vy > 0 ? 1 : 1.18) *
        (odd.has("moon") ? 0.36 : 1) *
        dt
      if (float) vy = max(vy, -1.5)
      y += vy * dt
    }
    if (y <= under || (vy <= 0 && y - under < 0.4)) {
      if (vy < -7) w.sfx("landing")
      y = under
      vy = 0
    }
    // A heart going, faster the worse it gets, and whatever is nearest making
    // itself known.
    const share_ = hp / full()
    pulse -= dt
    if (pulse <= 0 && share_ < 0.36 && down <= 0 && phase === "wave") {
      pulse = 0.5 + share_ * 1.5
      w.sfx("heart")
    }
    mutter -= dt
    if (mutter <= 0 && phase === "wave" && list.length) {
      mutter = 0.7 + random() * 1.8
      const e = list[floor(random() * list.length)]
      if (e && !e.gone && hypot(e.x - x, e.z - z) < 34)
        w.sfx(
          e.s.size > 1.4 || e.s.boss
            ? "growl"
            : random() < 0.12
              ? "screech"
              : "chitter",
        )
    }
    const step_ = floor(beat / PI),
      air = y > under + 0.12
    aloft = y > under + 0.35
    beat += pace * dt * 1.7
    if (pace > 2 && !air && dashT <= 0 && floor(beat / PI) !== step_)
      w.sfx("step")
    sore -= dt
    // Half of it comes back by itself. The rest takes a brat.
    if (
      sore <= 0 &&
      !odd.has("hungry") &&
      stand &&
      hp < full() * (0.5 + tr.regen * 0.12) &&
      w.rule !== "lone"
    )
      hp = min(full() * (0.5 + tr.regen * 0.12), hp + 14 * dt)
    safe = max(0, safe - dt)
    icy = max(0, icy - dt)
    sugar = max(0, sugar - dt)
    double = max(0, double - dt)
    dashWait = max(0, dashWait - dt)
    punch = max(0, punch - dt)
    swap = max(0, swap - dt)
    bloom *= exp(-dt * 5)
    since += dt
    for (const k of kit)
      if (k.a.sun && k.ammo < magOf(k) && (k !== g || since > 0.8)) {
        k.sun += dt * magOf(k) * k.a.sun
        while (k.sun >= 1 && k.ammo < magOf(k)) {
          k.sun--
          k.ammo++
        }
      }
    if (comboT > 0 && (comboT -= dt) <= 0) combo = 0
    if (eating) {
      eaten += dt
      if (eaten >= snackOf(eating).secs) {
        snack[eating]--
        swallow(eating)
        eating = null
      }
    }
    // Squeezing the trigger is worth more than finishing the job.
    if (loading > 0 && h.fire && !pulled && g.ammo > 0) loading = 0
    pulled = h.fire
    if (tr.stow)
      for (const k of kit)
        if (k !== g && k.ammo < magOf(k) && (k.away += dt) > 4) {
          const want = min(magOf(k) - k.ammo, k.spare)
          k.ammo += want
          k.spare -= want
        }
    if (loading > 0) {
      loading -= dt * quick()
      if (loading <= 0) {
        load()
        w.sfx("magIn")
      }
    } else if (stand && !g.ammo && phase !== "over") {
      if (g.spare > 0) reload()
      // Empty for good, so on to something that isn't.
      else {
        const next = kit.findIndex((k) => k.ammo > 0 || k.spare > 0)
        if (next >= 0) hold(next)
      }
    }
    if (firing && g.a.wind) spin = min(1, spin + dt / g.a.wind)
    else spin = max(0, spin - dt * 1.6)
    // However fast the picture is drawn, just as many leave.
    const between =
      1 /
      (g.a.rate *
        (1 + has("rapid") * 0.09) *
        (sugar > 0 ? 1.25 : 1) *
        (act?.g === g && g.a.kind === "ray" ? 1.25 : 1))
    cool = max(cool - dt, -dt)
    for (
      let i = 0;
      i < 4 &&
      firing &&
      cool <= 0 &&
      loading <= 0 &&
      swap <= 0 &&
      punch <= 0.2 &&
      g.ammo > 0 &&
      (!g.a.wind || spin >= 1);
      i++
    ) {
      cool += between
      since = 0
      using = g
      fire()
      using = null
    }
    special(dt)
    recoil *= exp(-dt * 11)
    shake *= exp(-dt * 5)
    // ------------------------------------------------ whatever is within reach
    prompt = ""
    worth_now = 0
    if (!h.use) pressed = false
    if (stand && playing) {
      let worst = -1,
        broken: Tower | Fence | null = null
      for (let i = 0; i < 4; i++)
        if (posts[i].hp < SIDE && hypot(posts[i].x - x, posts[i].z - z) < 3)
          worst = i
      for (const t of towers)
        if (t.hp < t.full && hypot(t.x - x, t.z - z) < 2.8) broken = t
      for (const t of walls)
        if (t.hp < t.full && hypot(t.x - x, t.z - z) < 2.9) broken = t
      if ((worst >= 0 || broken) && scrap > 0) {
        prompt = "Mend"
        if (h.use) {
          pressed = true
          const cost = (dt * 7) / (1 + has("crew"))
          scrap = max(0, scrap - cost)
          if (worst >= 0) mend(worst, dt * 95)
          else if (broken) broken.hp = min(broken.full, broken.hp + dt * 110)
          if (random() < dt * 14) {
            const p = worst >= 0 ? posts[worst] : broken!
            speck(
              p.x,
              p.y + 1,
              p.z,
              random() * 3 - 1.5,
              3,
              random() * 3 - 1.5,
              gold,
              0.4,
              0.16,
            )
          }
        }
      } else if (phase === "rest" && wave && hypot(wx - x, wz - z) < 4)
        prompt = "Open the cart"
      else {
        const t = towers.find(
          (t) => t.level < BETTER && hypot(t.x - x, t.z - z) < 2.8,
        )
        if (t) {
          worth_now = betterAt(t.kind, t.level)
          prompt = "Make it better"
          // Once for each press, however long it is held.
          if (h.use && !pressed) {
            pressed = true
            better(t)
          }
        }
      }
    }
    return air
  }
  // What everything that was built has in common.
  const craft = () =>
    (1 + min(wave, 14) * 0.1) *
    (1 + has("major") * 0.2) *
    (1 + tuned * 0.25) *
    (1 + tr.turret * 0.12)
  const bubble_ = (t: Tower, dt: number) => {
    const far = works.bubbler.far!,
      by = strength(t) * (1 + has("crew") * 0.3)
    shield = min(most, shield + dt * 1.3 * by)
    posts.forEach((p, i) => {
      if (p.hp > 0 && p.hp < SIDE && hypot(p.x - t.x, p.z - t.z) < far)
        mend(i, dt * 4 * by)
    })
    for (const o of towers)
      if (o !== t && o.hp < o.full && hypot(o.x - t.x, o.z - t.z) < far)
        o.hp = min(o.full, o.hp + dt * 8 * by)
    if (down <= 0 && hypot(x - t.x, z - t.z) < far)
      hp = min(full(), hp + dt * 3.2 * by)
    if (random() < dt * 10)
      speck(
        t.x + random() - 0.5,
        t.y + 1.6,
        t.z + random() - 0.5,
        random() * 2 - 1,
        3 + random() * 2,
        random() * 2 - 1,
        random() < 0.4 ? 0xffffff : 0x9fe8f0,
        0.8,
        0.18,
      )
  }
  const aim_ = (t: Tower, dt: number) => {
    const b = works[t.kind],
      far = b.far! * (1 + (t.level - 1) * 0.1)
    // The mortar can't reach its own feet, and goes for the thick of it.
    let e: Enemy | null = null
    if (t.kind === "mortar") {
      let best = 0
      for (const o of list) {
        const l = hypot(o.x - t.x, o.z - t.z)
        if (o.gone || o.s.high || o.fall > 0.2 || under_(o) || l < 7 || l > far)
          continue
        const many = list.filter(
          (q) => !q.gone && hypot(q.x - o.x, q.z - o.z) < 4.5,
        ).length
        if (many > best) {
          best = many
          e = o
        }
      }
    } else e = nearest(t.x, t.z, far, null)
    if (!e) return
    t.yaw = turned(t.yaw, atan2(e.x - t.x, e.z - t.z), ease(9, dt))
    if (t.wait > 0 || phase !== "wave") return
    const n = craft() * strength(t) * loud_(t.x, t.z),
      fx = t.x + sin(t.yaw),
      fy = t.y + 1.45,
      fz = t.z + cos(t.yaw)
    if (t.kind === "turret") {
      const tx = e.x,
        ty = mid(e),
        tz = e.z,
        l = hypot(tx - fx, ty - fy, tz - fz) || 1,
        q = look(
          fx,
          fy,
          fz,
          (tx - fx) / l,
          (ty - fy) / l,
          (tz - fz) / l,
          l + 2,
          0.4,
        )
      t.wait = 0.3
      if (!q.hit) return
      line(fx, fy, fz, tx, ty, tz, mint, 0.08, 0.1)
      strike(q.hit, 8 * n, false, 0, t.x, t.z)
    } else if (t.kind === "snower") {
      t.wait = 0.16
      for (let i = 0; i < 3; i++) {
        const a = t.yaw + (random() - 0.5) * 0.7,
          v = 13 + random() * 6
        speck(
          fx,
          fy + 0.3,
          fz,
          sin(a) * v,
          1.6 + random() * 2,
          cos(a) * v,
          i ? 0xffffff : 0xbfeeff,
          0.7,
          0.3,
        )
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const o = list[i],
          dx = o.x - t.x,
          dz = o.z - t.z,
          l = hypot(dx, dz) || 1
        if (o.gone || l > far || o.y - t.y > 7) continue
        if ((dx * sin(t.yaw) + dz * cos(t.yaw)) / l < 0.8) continue
        strike(o, 1.1 * n, false, 0.9, t.x, t.z)
        if (o.gone || o.kind === "frost") continue
        o.chill += (o.s.boss ? 0.005 : 0.016) * strength(t)
        if (o.chill > 0.45) {
          o.chill = 0
          o.held = max(o.held, o.s.boss ? 0.3 : 1.1)
          puff(o.x, mid(o), o.z, 10, 0xc8f0ff, 0.8)
        }
      }
    } else if (t.kind === "coil") {
      t.wait = 0.85
      const seen: number[] = []
      let on: Enemy | null = e,
        [px, py, pz] = [t.x, t.y + 3, t.z]
      engine.flash?.(px, py, pz, 0xc49aff, 9, 0.12)
      for (let k = 0; on && k < 3 + t.level; k++) {
        line(px, py, pz, on.x, mid(on), on.z, 0xc49aff, 0.16, 0.15, true)
        seen.push(on.id)
        px = on.x
        py = mid(on)
        pz = on.z
        on.bubble = max(0, on.bubble - 60 * n)
        strike(on, 15 * n * (1 - k * 0.12), false)
        on = nearest(px, pz, 9, seen)
      }
      if (hypot(x - t.x, z - t.z) < 30) w.sfx("crackle")
    } else {
      // Something has to fly there first.
      const goose = t.kind === "nest",
        l = hypot(e.x - t.x, e.z - t.z),
        v = goose ? 18 : max(12, l / 1.5),
        up_ = goose ? 6 : (14 * l) / v / 2
      t.wait = goose ? 2.1 : 2.4
      shots.push({
        kind: goose ? "home" : "arc",
        from: -1,
        bit: false,
        x: t.x,
        y: t.y + 2,
        z: t.z,
        vx: sin(t.yaw) * v,
        vy: up_,
        vz: cos(t.yaw) * v,
        life: 5,
        arm: { ...armOf(goose ? "goose" : "tee"), blast: goose ? 2.4 : 4.4 },
        hurt: (goose ? 30 : 44) * n,
        ink: goose ? 0xf4f2fc : cream,
        seen: [],
        drop: goose ? 0 : 14,
        icy: false,
        to: goose ? e : null,
        stuck: false,
      })
      if (hypot(x - t.x, z - t.z) < 34) w.sfx(goose ? "honk" : "mortar")
    }
  }
  function guns(dt: number) {
    for (let i = towers.length - 1; i >= 0; i--) {
      const t = towers[i]
      t.wait -= dt
      if (t.hp <= 0) {
        puff(t.x, t.y + 1, t.z, 26, red, 1.2)
        t.base.drop()
        t.head?.drop()
        towers.splice(i, 1)
        w.sfx("crash")
        continue
      }
      t.jam -= dt
      const b = works[t.kind]
      if (t.jam > 0) {
        if (random() < dt * 14)
          speck(t.x, t.y + 1.8, t.z, 0, 2.4, 0, 0xff5f78, 0.4, 0.14)
      } else if (guns_(t.kind)) aim_(t, dt)
      else if (t.kind === "bubbler") bubble_(t, dt)
      else if (random() < dt * 5)
        ring(t.x, t.y + 0.5, t.z, b.far! * random(), 20, gold, 0.16, 0.2)
      t.head?.at(t.x, t.y + (b.up ?? 1.16), t.z, t.yaw)
    }
    // Leaning on a live fence, or stepping in something hot.
    for (const f of walls) {
      if (!f.live) continue
      f.tick -= dt
      if (f.tick > 0) continue
      f.tick = 0.35
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i],
          p = e.x - f.x,
          q = e.z - f.z
        if (e.gone || e.s.high || e.fall > 0.3 || under_(e)) continue
        if (
          abs(p * cos(f.yaw) - q * sin(f.yaw)) < 2.6 + e.s.wide &&
          abs(p * sin(f.yaw) + q * cos(f.yaw)) < 1.2 + e.s.wide
        ) {
          line(f.x, f.y + 1.2, f.z, e.x, mid(e), e.z, 0xc49aff, 0.16, 0.1, true)
          strike(e, 16 * craft(), false, 0.5)
          f.hp -= 1.5
        }
      }
    }
    for (const p of patches) {
      if (p.kind !== "trap" || p.life < 0) continue
      for (const e of list)
        if (
          !e.gone &&
          !e.s.high &&
          e.fall <= 0 &&
          !under_(e) &&
          hypot(e.x - p.x, e.z - p.z) < 1 + e.s.wide
        ) {
          p.life = -1
          break
        }
    }
    for (let i = patches.length - 1; i >= 0; i--) {
      const p = patches[i]
      p.life -= dt
      if (p.kind === "fog" && phase === "rest") p.life += dt
      if (p.kind === "decoy") {
        for (const e of list)
          if (
            e.kind === "ram" &&
            e.mode === 2 &&
            hypot(e.x - p.x, e.z - p.z) < 2
          )
            p.hp = 0
      }
      if (p.life > 0 && p.hp > 0) continue
      if (p.kind === "trap") {
        if (p.hp > 0) {
          const own = p.from! >= 0 ? kit[p.from!] : null
          using = own
          blast(
            p.x,
            p.y + 0.6,
            p.z,
            p.r,
            p.hurt! * (own ? 1 : craft()),
            !!own,
            0xffa03a,
          )
          using = null
        }
      } else if (p.kind === "magnet") {
        const n = 1 + wave * 0.09
        blast(
          p.x,
          p.y + 1.2,
          p.z,
          4.6,
          75 * n * (1 + has("arm") * 0.25),
          true,
          0xff5f78,
        )
      } else if (p.kind === "decoy") {
        for (let k = 0; k < 40; k++)
          speck(
            p.x,
            p.y + 1.5,
            p.z,
            random() * 8 - 4,
            random() * 7,
            random() * 8 - 4,
            k % 3 ? (k % 2 ? red : cream) : gold,
            1,
            0.2,
          )
        w.sfx("confetti")
      }
      p.prop?.drop()
      patches.splice(i, 1)
    }
  }
  function pickUp(dt: number) {
    for (let i = loot.length - 1; i >= 0; i--) {
      const q = loot[i]
      q.life -= dt
      q.prop.at(q.x, q.y + 0.8 + sin(clock * 3) * 0.12, q.z, clock * 2)
      q.prop.show(q.life > 4 || floor(clock * 8) % 2 === 0)
      const mine = down <= 0 && hypot(q.x - x, q.z - z) < 2
      if (!mine && q.life > 0) continue
      q.prop.drop()
      loot.splice(i, 1)
      if (!mine) continue
      w.sfx("found")
      if (q.kind === "double") {
        double = 12
        w.shout("Double damage", 1300)
      } else if (q.kind === "mend") {
        shield = min(most, shield + most * 0.16)
        posts.forEach((_, k) => mend(k, SIDE * 0.35))
        w.shout("Shield up", 1300)
      } else if (q.kind === "ammo") {
        kit.forEach((k) => refill(k, 0.5))
        w.shout("Refill", 1000)
      } else if (q.kind === "jump") boogie()
      else {
        const s = snackOf(q.kind)
        // Straight down if it's needed, into a pocket if not.
        if (
          (q.kind === "brat" && hp < full() * 0.6) ||
          (q.kind === "shield" && armor < 20) ||
          snack[q.kind] >= room(s.most)
        )
          swallow(q.kind)
        else snack[q.kind]++
        w.shout(s.name, 1000)
      }
    }
  }
  // ------------------------------------------------------------- drawing it all
  let n = 0
  const dot = (
    px: number,
    py: number,
    pz: number,
    size: number,
    c: number,
    glow = 1,
  ) => {
    if (n < 2290) dust.set(n++, px, py, pz, size, c, glow)
  }
  const ring = (
    px: number,
    py: number,
    pz: number,
    r: number,
    many: number,
    c: number,
    size: number,
    spin_ = 0.6,
  ) => {
    for (let k = 0; k < many; k++) {
      const a = (k / many) * PI * 2 + clock * spin_
      dot(px + sin(a) * r, py, pz + cos(a) * r, size, c)
    }
  }
  function show(e: Enemy) {
    const s = e.s,
      slot = slotOf[e.sort],
      h = (herds[slot] ??= engine.herd(s.limbs, s.boss ? 4 : MOST)),
      i = counts[slot]++,
      f = gait(e.beat, e.pace / 5),
      fall = max(0, e.fall),
      hop = e.lift > 0 ? abs(sin(clock * 9 + e.id)) * (s.boss ? 0.8 : 1.6) : 0
    let up = fall * fall * 26 + hop,
      tip = s.high ? sin(clock * 2 + e.id) * 0.06 : f.lean,
      roll = s.high
        ? cos(clock * 1.6 + e.id) * 0.08
        : e.lift > 0
          ? sin(clock * 7 + e.id) * 0.3
          : 0,
      size = e.size
    if (under_(e)) up = s.boss ? -s.tall * 1.4 : -3.2
    if (e.kind === "chief" && e.mode === 2) {
      const k = 1 - max(0, e.t) / 0.85
      up += sin(k * PI) * 13
      tip = 0.3
    }
    if (e.kind === "ram" || e.kind === "plow") {
      if (e.mode === 1) tip = 0.16 + sin(clock * 40) * 0.03
      if (e.mode === 3) roll += sin(clock * 5) * 0.08
    }
    if (e.kind === "gumdrop") size *= 1 + sin(clock * 6 + e.id) * 0.06
    if (e.mode === 9) roll += sin(clock * 30) * 0.08
    if (e.kind === "fuse" && hypot(e.x - cx, e.z - cz) < 14)
      size *= 1 + max(0, sin(clock * 16)) * 0.12
    if (s.habit === "faint" && e.hurt <= 0 && e.mode !== 9) {
      // There, and then not.
      const d = hypot(e.x - x, e.z - z)
      if (d > 13 && sin(clock * 3 + e.id) > -0.35) up = -40
    }
    h.put(
      i,
      e.x,
      e.y + (s.high ? 0 : f.bob * s.size) + up,
      e.z,
      e.yaw,
      tip,
      roll,
      size,
      e.hurt > 0 ? 0.75 : e.cold > 0 ? 0.5 : 0,
      under_(e) ? -90 : s.high ? floorAt(e.x, e.z, homeY) : e.y,
    )
    if (e.kind === "gnat" || e.kind === "moth") {
      const flap = sin(e.beat + e.id) * 0.9
      h.limbs(i, 0, 0, 0, 0, 0, 0, -flap, flap)
    } else if (e.kind === "ram") {
      const q = sin(e.beat) * min(1, e.pace / 3 + (e.mode === 2 ? 1 : 0))
      h.limbs(i, q, -q, -q, q, e.mode === 1 || e.mode === 2 ? 0.5 : 0, 0, 0, 0)
    } else if (s.high || e.kind === "gumdrop" || e.kind === "plow")
      h.limbs(i, 0, 0, 0, 0, 0, 0, 0, 0)
    else {
      const st = stance(
          {
            beat: e.beat,
            pace: e.pace / 4.5,
            arm: e.arm || undefined,
            hold: e.arm || e.lift > 0 ? undefined : 0.55,
            wave: e.lift > 0 ? 1 : 0,
          },
          clock,
        ),
        q = st.swing!,
        o = st.side!
      if (e.kind === "spotter") h.limbs(i, 0, 0, q[4], q[5], 0, 0, 0, 0)
      else h.limbs(i, q[2], q[3], q[4], q[5], q[1], q[0], o[2], o[3])
    }
    // ------------------------------------------ a light over each, and warnings
    if (e.fall > 0) {
      // Beams under whoever is on the way down.
      for (let k = 0; k < 7; k++)
        dot(e.x, e.y + k * 2.6 * (1 - e.fall * 0.3), e.z, 0.34, 0x7eff9a)
      return
    }
    if (under_(e)) return
    const far = hypot(e.x - x, e.z - z)
    dot(
      e.x,
      e.y +
        up +
        s.tall * (e.cap ? 1.35 : 1) +
        0.7 +
        sin(clock * 5 + e.id) * 0.1,
      e.z,
      (s.tall < 1 ? 0.16 : 0.26) + min(0.5, far * 0.008),
      e.cold > 0
        ? 0x8fe8ff
        : e.cap
          ? gold
          : e.kind === "medic"
            ? 0x7eff9a
            : 0xff4a62,
    )
    if (e.arm > 0.55 && !s.boss && far < 30)
      dot(e.x, e.y + s.tall + 1.3, e.z, 0.42, 0xffe07a)
    if (e.bubble > 0) {
      const r = e.kind === "warden" ? BUBBLE : 1.8
      ring(
        e.x,
        e.y + 0.25,
        e.z,
        r,
        e.kind === "warden" ? 26 : 12,
        0x7ab8ff,
        0.18,
        -0.9,
      )
      if (e.kind === "warden")
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * PI * 2 + clock * 0.7
          dot(
            e.x + sin(a) * r * 0.7,
            e.y + r * 0.72,
            e.z + cos(a) * r * 0.7,
            0.16,
            0x9fe8f0,
          )
        }
    }
    if (e.kind === "medic" && e.mode === 1)
      for (let k = 1; k < 9; k++) {
        const q = (k / 9 + clock * 2) % 1
        dot(
          e.x + (e.ax - e.x) * q,
          mid(e) + (e.asked - mid(e)) * q + sin(q * PI) * 0.7,
          e.z + (e.az - e.z) * q,
          0.16,
          0x7eff9a,
        )
      }
    if (e.kind === "spotter" && e.mode === 1) {
      // It gets brighter the closer it is to letting go.
      const k = 1 - e.t / 1.65,
        sy = e.y + 2.8,
        ty = y + 1.4,
        m = 26
      for (let j = 1; j < m; j++)
        dot(
          e.x + ((e.ax - e.x) * j) / m,
          sy + ((ty - sy) * j) / m,
          e.z + ((e.az - e.z) * j) / m,
          0.05 + k * 0.1,
          k > 0.75 && floor(clock * 14) % 2 ? 0xffffff : 0xff3a5a,
        )
    }
    if ((e.kind === "ram" || e.kind === "plow") && e.mode === 1)
      for (let k = 1; k < 15; k++) {
        const q = k / 15,
          gx = e.x + (e.ax - e.x) * q,
          gz = e.z + (e.az - e.z) * q
        dot(
          gx,
          floorAt(gx, gz, e.y) + 0.25,
          gz,
          e.kind === "plow" ? 0.6 : 0.4,
          floor(clock * 10 + k) % 3 ? 0xff5f78 : 0xffe07a,
        )
      }
    if (e.kind === "chief" && e.mode > 0 && e.mode < 9) {
      const gy = floorAt(e.ax, e.az, homeY) + 0.3
      ring(e.ax, gy, e.az, 6.4, 30, 0xff5f78, 0.36, 1.4)
      ring(
        e.ax,
        gy,
        e.az,
        e.mode === 1 ? 6.4 * (1 - e.t) : 5,
        14,
        0xffe07a,
        0.26,
        -2,
      )
    }
    if (e.kind === "mother" && e.mode === 1) {
      const gy = floorAt(e.ax, e.az, homeY)
      ring(e.ax, gy + 0.3, e.az, 2.7, 22, 0x7eff9a, 0.34, 2)
      for (let k = 1; k < 14; k++)
        dot(
          e.x + (e.ax - e.x) * (k / 14),
          e.y + (gy - e.y) * (k / 14),
          e.z + (e.az - e.z) * (k / 14),
          0.7,
          k % 2 ? 0x7eff9a : 0xb8ffc8,
        )
    }
  }
  function paintRest(dt: number) {
    acts.draw(dot, clock)
    if (w.rule === "zone" && phase === "wave") {
      const c = inside ? 0x7ee0a0 : zt < 5 ? 0xff7a3a : gold
      ring(zx, zy + 0.25, zz, 6.5, 44, c, 0.34, 0.25)
      for (let k = 0; k < 9; k++)
        dot(zx, zy + 3 + k * 1.6, zz, 0.5 - k * 0.03, c)
    }
    for (const e of list)
      if (e.lit > 0 && !e.gone)
        dot(e.x, e.y + e.s.tall + 0.7, e.z, 0.3, 0xff7a3a)
    for (let i = specks - 1; i >= 0; i--) {
      const k = i * 8
      sp[k + 6] -= dt
      if (sp[k + 6] < 0) {
        const last = --specks * 8
        for (let j = 0; j < 8; j++) sp[k + j] = sp[last + j]
        si[i] = si[specks]
        continue
      }
      sp[k + 4] -= 12 * dt
      sp[k] += sp[k + 3] * dt
      sp[k + 1] = max(homeY - 30, sp[k + 1] + sp[k + 4] * dt)
      sp[k + 2] += sp[k + 5] * dt
      dot(
        sp[k],
        sp[k + 1],
        sp[k + 2],
        sp[k + 7] * min(1, sp[k + 6] * 3),
        si[i],
        0.6,
      )
    }
    for (let i = traces.length - 1; i >= 0; i--) {
      const t = traces[i]
      t.life -= dt
      if (t.life <= 0) {
        traces[i] = traces[traces.length - 1]
        traces.pop()
        continue
      }
      const dx = t.bx - t.ax,
        dy = t.by - t.ay,
        dz = t.bz - t.az,
        l = hypot(dx, dy, dz),
        thick = t.wide > 0.2,
        m = min(thick ? 60 : 16, Math.ceil(l / (thick ? 0.7 : 1.4)))
      for (let k = 0; k < m; k++) {
        const f = (k + 0.5) / m,
          j = t.bent ? (random() - 0.5) * 0.9 * sin(f * PI) : 0
        dot(
          t.ax + dx * f + j,
          t.ay + dy * f + j * 0.7,
          t.az + dz * f - j,
          t.wide,
          t.ink,
        )
      }
    }
    for (const b of shots) {
      const big = b.kind === "foe" ? 0.4 : b.arm ? 0.38 : b.stuck ? 0.8 : 0.55,
        v = hypot(b.vx, b.vy, b.vz) || 1
      dot(b.x, b.y, b.z, big, b.ink)
      if (b.stuck) continue
      for (let k = 1; k < 4; k++)
        dot(
          b.x - (b.vx / v) * k * 0.5,
          b.y - (b.vy / v) * k * 0.5,
          b.z - (b.vz / v) * k * 0.5,
          big * (0.8 - k * 0.18),
          b.kind === "rocket" || b.kind === "arc" ? gold : b.ink,
          0.9,
        )
      if (b.kind === "home") {
        const flap = sin(clock * 22) * 0.4,
          l = hypot(b.vx, b.vz) || 1
        for (let s = -1; s < 2; s += 2)
          dot(
            b.x + (b.vz / l) * s * 0.5,
            b.y + flap * 0.6,
            b.z - (b.vx / l) * s * 0.5,
            0.3,
            0x8a7a6a,
            0.3,
          )
        dot(
          b.x + (b.vx / v) * 0.5,
          b.y + 0.14,
          b.z + (b.vz / v) * 0.5,
          0.22,
          ink,
          0,
        )
      }
    }
    for (const p of patches) {
      if (p.kind === "ice") {
        for (let k = 0; k < 9; k++) {
          const a = k * 2.4 + p.x
          dot(
            p.x + sin(a) * p.r * (0.3 + (k % 3) * 0.3),
            p.y + 0.02,
            p.z + cos(a) * p.r * (0.3 + (k % 3) * 0.3),
            0.5 * min(1, p.life),
            k % 2 ? 0xbfeeff : 0xffffff,
            0.5,
          )
        }
      } else if (p.kind === "fog") {
        ring(p.x, p.y + 0.3, p.z, p.r, 24, 0x9fe8f0, 0.2, 0.3)
        for (let k = 0; k < 16; k++) {
          const a = k * 2.4 + clock * 0.2,
            r = p.r * ((k * 0.37 + clock * 0.05) % 1) ** 0.6
          dot(
            p.x + sin(a) * r,
            p.y + 0.5 + sin(clock + k) * 0.3,
            p.z + cos(a) * r,
            0.7 + 0.3 * sin(clock * 0.7 + k * 2),
            0xdfeaf4,
            0.5,
          )
        }
      } else if (p.kind === "magnet") {
        ring(
          p.x,
          p.y + 0.6,
          p.z,
          p.r * ((p.life * 0.9) % 1),
          26,
          0xff8a9a,
          0.24,
          1.5,
        )
      }
    }
    // The shield, as a ring of light that thins out as it goes, with each post
    // showing how much of its side is left.
    if (!solo && (phase !== "over" || shield > 0)) {
      const share = max(0.12, shield / most),
        c = shield < most * 0.3 ? 0xff5f78 : 0x9fe8f0
      for (let k = 0; k < 36 * share; k++) {
        const a = (k / (36 * share)) * PI * 2 + clock * 0.6
        dot(
          cx + sin(a) * HOME,
          homeY + 0.5 + sin(clock * 2 + k * 1.7) * 0.35,
          cz + cos(a) * HOME,
          0.24,
          c,
        )
      }
      for (const p of posts) {
        if (p.hp <= 0) {
          if (random() < dt * 5)
            speck(p.x, p.y + 0.8, p.z, 0, 2, 0, 0x6a6068, 1, 0.4)
          continue
        }
        for (let k = 0; k < 5 * (p.hp / SIDE); k++)
          dot(p.x, p.y + 2 + k * 0.3, p.z, 0.16, 0x9fe8f0)
      }
      // Smoke off the landmark itself once it starts to feel it.
      if (
        shield < most * 0.6 &&
        random() < dt * (shield < most * 0.3 ? 16 : 7)
      ) {
        const [sx, sz] = w.site.see,
          up = max(0, engine.height(sx, sz)) + (tops?.tall(sx, sz) ?? 0)
        speck(
          sx + random() * 8 - 4,
          up,
          sz + random() * 8 - 4,
          1 + random(),
          13,
          random() - 0.5,
          random() < 0.5 ? 0x5a5468 : 0x7a7488,
          1.8,
          1.6,
        )
      }
    }
    gp.draw(
      dt,
      dot,
      eye,
      down <= 0 && !eating && phase !== "over" ? muzzle : undefined,
    )
    dust.draw(n)
  }
  // ------------------------------------------------ with nothing to defend
  let forced = false
  // On to the next blaster, or back to the last one.
  const swapTo = (i: number) => {
    forced = true
    hold(i)
    forced = false
    held_ = 0
    need = 5 + floor(w.level * 0.7)
    gun().ammo = magOf(gun())
  }
  function climbUp() {
    if (arm >= kit.length - 1) return end(true)
    swapTo(arm + 1)
    w.sfx("found")
    w.shout(gun().a.name, 1300)
  }
  function stepBack() {
    if (arm > 0) swapTo(arm - 1)
  }
  function moveRing() {
    for (let i = 0; i < 60; i++) {
      const a = random() * PI * 2,
        r = 6 + random() * 36,
        u = cx + sin(a) * r,
        v = cz + cos(a) * r,
        c = cellOf(u, v)
      if (c < 0 || !(land.dist[c] < 1500) || hypot(u - zx, v - zz) < 14)
        continue
      const h = floorAt(u, v, w.ground.low(u, v) ?? homeY)
      if (!open(u + 3, v, h) || !open(u - 3, v, h) || !open(u, v + 3, h))
        continue
      zx = u
      zz = v
      zy = h
      break
    }
    zt = 26
    w.shout("The ring has moved", 1300)
    w.sfx("horn")
  }
  function free_(dt: number) {
    if (phase !== "wave") return
    played += dt
    mx = x
    mz = z
    my = floorAt(x, z, y)
    led -= dt
    if (led < 0) {
      led = 0.45
      land.aim(x, z)
    }
    const now_ = 1 + floor(played / 24)
    if (now_ > wave) {
      wave = now_
      front = random() * 6.28
      kit.forEach((g) => {
        refill(g, 0.35)
        if (g.used) {
          deed(g, "waves")
          g.tab.xp += 8 + wave * 2
          g.used = 0
        }
      })
      for (const id of w.owned)
        toss[id] = min(room(tossOf(id).most), (toss[id] ?? 0) + 1)
      if (w.rule === "lone") {
        w.shout("They’re getting tougher", 1300)
        snack.brat = min(room(3), snack.brat + 1)
      }
    }
    if (limit && played >= limit) return end(w.rule !== "show")
    if (w.rule === "zone") {
      zt -= dt
      if (zt <= 0) moveRing()
      const was = inside
      inside = down <= 0 && hypot(x - zx, z - zz) < 6.5 && abs(y - zy) < 4
      if (inside && !was) w.sfx("grab")
      if (inside && floor(played * 2) !== floor((played - dt) * 2)) points += 5
    }
    if (queue.length < 6) {
      const on = ways(w.seed, max(3, wave + 2)),
        pick = on[floor(random() * on.length)]
      node = pick && !pick.boss ? pick : { mod: "plain" }
      queue.push(
        ...crew(
          min(12, wave + 1),
          node,
          w.when,
          hard.many * 0.5 * (w.packed ? 1.25 : 1),
          random,
        ),
      )
    }
    due -= dt
    const cap = min(
      thumbs ? 24 : 32,
      round((8 + wave * 2.2) * hard.many * (w.packed ? 1.2 : 1)),
    )
    if (due <= 0 && list.length < cap) {
      const many = min(cap - list.length, 1 + floor(random() * 3))
      for (let i = 0; i < many && queue.length; i++) place(queue.shift()!)
      due = max(0.35, 1.3 - wave * 0.09)
    }
  }
  function frame(dt: number, now: number, h: Hands): Free {
    clock += dt
    thumbs = h.touch
    void now
    // ------------------------------------------------------------- the waves
    if (solo) free_(dt)
    else if (phase === "rest") {
      rest -= dt
      if (has("crew")) shield = min(most, shield + dt * 9 * has("crew"))
      if (rest <= 0) muster()
    } else if (phase === "wave") {
      due -= dt
      const cap = crowd(wave, h.touch)
      if (due <= 0 && queue.length && list.length < cap) {
        const many = min(
          queue.length,
          1 + floor(random() * (1.6 + wave * 0.24)),
          cap - list.length,
        )
        for (let i = 0; i < many && queue.length; i++) {
          const kind = queue.shift()!
          place(kind)
          // Clouds come down whole.
          while (
            /gnat/.test(foes[kind].like ?? kind) &&
            queue[0] === kind &&
            list.length < MOST
          )
            place(queue.shift()!)
        }
        due = max(0.45, 2.4 - wave * 0.12)
      }
      if (!queue.length && !list.length) {
        if (tale && wave >= WAVES) end(true)
        else calm()
      }
    }
    // What is in the sights, worked out once and used by everything after.
    const [lx, ly, lz] = face(),
      q = look(eye[0], eye[1], eye[2], lx, ly, lz, 90, 0.35)
    mark.hit = phase === "wave" ? q.hit : null
    mark.weak = q.weak
    mark.at = q.at
    land.work(1500)
    const air = person(dt, h)
    for (let i = 0; i < list.length; i++) if (!list[i].gone) foe(list[i], dt)
    if (phase === "wave") acts.step(dt, clock)
    else acts.clear()
    guns(dt)
    for (let i = shots.length - 1; i >= 0; i--)
      if (fly(shots[i], dt)) shots.splice(i, 1)
    pickUp(dt)
    // Whoever is gone makes room for whoever is next.
    for (let i = list.length - 1; i >= 0; i--)
      if (list[i].gone) {
        const e = list[i]
        for (const b of shots) if (b.to === e) b.to = null
        if (mark.hit === e) mark.hit = null
        if (got.hit === e) got.hit = null
        spare.push(e)
        list[i] = list[list.length - 1]
        list.pop()
      }
    paintAll(dt)
    mother.at(
      cx + sin(clock * 0.05) * 16,
      homeY + 92,
      cz - 40 + cos(clock * 0.06) * 12,
      clock * 0.08,
    )
    mother.show(phase !== "over" || shield <= 0)
    return camera(dt, air)
  }
  function paintAll(dt: number) {
    // Warnings go on the ground before the sparks, so none are ever left out.
    counts.fill(0)
    n = 0
    for (let i = 0; i < list.length; i++) show(list[i])
    for (let i = 0; i < herds.length; i++) herds[i]?.draw(counts[i])
    paintRest(dt)
  }
  function camera(dt: number, air: boolean): Free {
    gp.grip(false)
    const g = gun()
    if (phase === "pick") {
      // Standing for a picture, blaster up, with the landmark behind.
      stand_ ??= posed(
        [cx, cz],
        w.site.see,
        (u, v) => open(u, v, homeY),
        (u, v) => floorAt(u, v, homeY),
        start,
      )
      const { at } = stand_
      x = at[0]
      z = at[1]
      y = floorAt(x, z, homeY)
      yaw = stand_.yaw - 0.62 + sin(clock * 0.37) * 0.2
      pitch = -0.08
      duck = 0
      me.show(true)
      bodyPose(true, false)
      g.prop.show(true)
      g.prop.at(
        x + sin(yaw) * 0.62 - cos(yaw) * 0.34,
        y + 1.52,
        z + cos(yaw) * 0.62 + sin(yaw) * 0.34,
        yaw,
        pitch,
        0,
        1,
      )
      return {
        ...framed(stand_, clock, y, (u, v) => floorAt(u, v, y)),
        ...(dark ? { night: 0.86 } : {}),
      }
    }
    if (phase === "over") {
      me.show(true)
      bodyPose(false, air)
      g.prop.show(false)
      const a = clock * 0.09 + start,
        [sx, sz] = w.site.see,
        r = 24
      let ex = cx + sin(a) * r,
        ez = cz + cos(a) * r,
        ey = homeY + 13
      ey = max(
        ey,
        max(0, engine.height(ex, ez)) + (tops?.tall(ex, ez) ?? 0) + 5,
      )
      if (!Number.isFinite(ey)) ey = homeY + 30
      ex = Number.isFinite(ex) ? ex : cx
      ez = Number.isFinite(ez) ? ez : cz
      const k = 0
      return {
        eye: [ex, ey, ez],
        look: [cx + (sx - cx) * k, homeY + 2, cz + (sz - cz) * k],
        fov: 50,
        room: false,
        ...(dark ? { night: 0.86 } : {}),
      }
    }
    const [fx, fy, fz] = face(),
      up = w.upright?.() ?? false,
      jolt = shake * 0.22,
      // Aiming always looks along the blaster, wherever the camera was.
      close = first || ads > 0.4,
      scoped = g.reticle === "scope",
      sway = close && !air ? sin(beat) * min(1, pace / 6) * (1 - ads * 0.8) : 0,
      v = gp.hold(dt, {
        turn: lagX,
        tip: lagY,
        pace,
        beat,
        vy,
        air,
        run: sprinting,
        ads,
        load: loading > 0 ? 1 - loading / g.a.load : -1,
        swap,
        tilt,
      }),
      head = 2.35 - duck * 0.85
    lens +=
      ((ads > 0.4
        ? g.a.fov
        : (up ? 68 : 62) + (dashT > 0 ? 7 : max(0, pace - 7) * 1.4)) -
        lens) *
      ease(ads > 0.4 ? 16 : 10, dt)
    if (close && down <= 0) {
      eye[0] = x + (random() - 0.5) * jolt
      eye[1] = y + head + abs(sway) * 0.05 + (random() - 0.5) * jolt
      eye[2] = z + (random() - 0.5) * jolt
      me.show(false)
      // Held out in front, brought up to the eye to aim, dropped to reload.
      const right = (up ? 0.2 : 0.36) * (1 - ads) + v.right,
        low =
          0.4 * (1 - ads) +
          v.low +
          (g.line * 0.54 + 0.004) * ads +
          (eating ? 0.5 : 0),
        ahead = 0.86 - ads * 0.1 + v.ahead + (punch > 0.35 ? 0.4 : 0),
        // Up, square to where it points.
        ux = sin(yaw) * sin(pitch),
        uy = cos(pitch),
        uz = cos(yaw) * sin(pitch),
        gx = eye[0] + fx * ahead - cos(yaw) * right - ux * low,
        gy = eye[1] + fy * ahead - uy * low,
        gz = eye[2] + fz * ahead + sin(yaw) * right - uz * low
      // Through a long scope there is nothing to see but the glass.
      g.prop.show(!scoped || ads < 0.82)
      g.prop.at(
        gx,
        gy,
        gz,
        yaw - (punch > 0.35 ? 0.6 : 0) + v.yaw,
        pitch + v.pitch,
        v.roll,
        0.54,
      )
      gp.grip(
        (!scoped || ads < 0.82) && punch <= 0.35,
        gx,
        gy,
        gz,
        yaw + v.yaw,
        pitch + v.pitch,
        v.roll,
        0.54,
      )
      muzzle[0] = gx + fx * 0.8 + ux * 0.05
      muzzle[1] = gy + fy * 0.8 + uy * 0.05
      muzzle[2] = gz + fz * 0.8 + uz * 0.05
    } else {
      const back = down > 0 ? 7 : (up ? 6.8 : 5.2) - ads * 1.6,
        out = down > 0 ? 0 : up ? 1.15 : 1.35,
        px = x - cos(yaw) * out,
        pz = z + sin(yaw) * out,
        py = y + 2.95 - duck * 0.5
      let far = back
      for (let q = 0.4; q <= back; q += 0.3) {
        const u = px - fx * q,
          v = pz - fz * q,
          h = py - fy * q
        let shut = solid(u, h - 0.3, v)
        for (const f of walls) {
          const p = u - f.x,
            q_ = v - f.z
          if (
            h < f.y + 1.9 &&
            abs(p * cos(f.yaw) - q_ * sin(f.yaw)) < 2.3 &&
            abs(p * sin(f.yaw) + q_ * cos(f.yaw)) < 0.7
          )
            shut = true
        }
        for (const t of towers)
          if (h < t.y + 2.3 && hypot(u - t.x, v - t.z) < 0.9) shut = true
        if (shut) {
          far = max(0.5, q - 0.5)
          break
        }
      }
      const ex = px - fx * far,
        ez = pz - fz * far
      eye[0] = ex + (random() - 0.5) * jolt
      eye[1] =
        max(floorAt(ex, ez, y) + 0.5, py - fy * far) + (random() - 0.5) * jolt
      eye[2] = ez + (random() - 0.5) * jolt
      me.show(true)
      bodyPose(true, air)
      const hx = x + sin(yaw) * (0.62 - v.push * 0.5) - cos(yaw) * 0.34,
        hz = z + cos(yaw) * (0.62 - v.push * 0.5) + sin(yaw) * 0.34,
        hy = y + 1.52 - duck * 0.55 - (loading > 0 ? 0.25 : 0)
      g.prop.show(down <= 0 && !eating)
      g.prop.at(
        hx,
        hy,
        hz,
        yaw - (punch > 0.35 ? 0.9 : 0),
        pitch - v.lift + (loading > 0 ? 0.6 : 0),
        0,
        1,
      )
      muzzle[0] = hx + fx * 1.2
      muzzle[1] = hy + fy * 1.2 + 0.08
      muzzle[2] = hz + fz * 1.2
    }
    out_.eye = eye
    out_.look[0] = eye[0] + fx * 20
    out_.look[1] = eye[1] + fy * 20
    out_.look[2] = eye[2] + fz * 20
    out_.fov = lens + v.zoom
    tilt = tilt + (sideways * 0.16 - tilt) * ease(9, dt)
    out_.roll =
      shake * sin(clock * 40) * 0.015 +
      (close ? tilt * 0.1 * (1 - ads * 0.7) : 0)
    if (dark) out_.night = 0.86
    if (close) out_.on = undefined
    else {
      on_[0] = x
      on_[1] = y + 1.6
      on_[2] = z
      out_.on = on_
    }
    return out_
  }
  const hinted = {
    hit: false,
    weak: false,
    out: false,
    who: false,
    soft: false,
    wide: 0,
    ads: 0,
    // How far into a reload, less than nothing when there isn’t one, and
    // whether the one try at snapping it shut has gone.
    load: -1,
    tried: false,
    // What the last burst came to.
    dealt: 0,
  }
  const on_: V3 = [0, 0, 0],
    out_: Free = {
      eye,
      look: [0, 0, 0],
      fov: 60,
      room: false,
      set: true,
      roll: 0,
    }
  function bodyPose(armed: boolean, air: boolean) {
    const p = pace / 5,
      { lean, bob } = gait(beat, p),
      cheer_ = phase === "over" && shield > 0,
      st = stance(
        {
          beat,
          pace: p,
          air: air ? 1 : 0,
          wave: cheer_ ? 1 : 0,
          duck: duck > 0.1 ? duck : undefined,
        },
        clock,
      ),
      swing = st.swing!
    if (armed && down <= 0) {
      swing[2] = 1.42 - pitch - recoil * 0.25
      swing[3] = (loading > 0 || eating ? 0.9 : 1.3) - pitch
      if (eating) swing[2] = 2.1 + sin(clock * 14) * 0.2
      if (punch > 0.35) swing[2] = 2.4
    }
    const blow = struck(
      swing,
      armed && down <= 0 ? [0, 0, -0.1, -0.5, 0, 0] : st.side,
      flinch,
      down,
      fallen,
      clock,
    )
    me.pose({
      x,
      y:
        y +
        bob -
        duck * 0.42 +
        blow.lift +
        (cheer_ ? abs(sin(clock * 6)) * 0.7 : 0),
      z,
      yaw,
      pitch: blow.pitch + (dashT > 0 && slide ? -0.6 : lean) * (1 - blow.fall),
      roll: -sideways * 0.06 + blow.roll,
      floor: y,
      frost: icy > 0 ? 0.35 : 0,
      swing: blow.swing,
      side: blow.side,
    })
  }
  return {
    frame,
    build,
    can: near,
    reload,
    melee,
    dash,
    eat,
    jumpAround,
    toss: (id?: TossId) => {
      if (id && toss[id] !== undefined) thrown = id
      return lob_(thrown)
    },
    // Which one G throws from now on.
    pick(id: TossId) {
      if (toss[id] === undefined) return
      thrown = id
      w.sfx("grab")
    },
    nextToss() {
      const i = w.owned.indexOf(thrown)
      thrown = w.owned[(i + 1) % w.owned.length] ?? thrown
      w.sfx("grab")
    },
    hold,
    next: (by = 1) => hold((arm + by + kit.length) % kit.length),
    jump() {
      if (down <= 0) hop = 0
    },
    special: unleash,
    specials: () => specials_,
    begin() {
      if (!solo) return calm()
      phase = "wave"
      wave = 0
      x = cx + sin(start) * 3
      z = cz + cos(start) * 3
      if (!open(x, z, homeY)) {
        x = cx + sin(start) * 7
        z = cz + cos(start) * 7
      }
      y = floorAt(x, z, homeY)
      if (w.rule === "show") swapTo(0)
      if (w.rule === "zone") moveRing()
      w.sfx("whistle")
    },
    // Straight on with it.
    skip() {
      if (phase === "rest") rest = 0
    },
    // Holds the clock while somebody reads the cart.
    settle(secs: number) {
      if (phase === "rest") rest = max(rest, secs)
    },
    view(one: boolean) {
      first = one
    },
    take,
    buy,
    sells,
    priceOf,
    ways: (by: number) => nodeAt(wave + by),
    road(i: number) {
      if (phase !== "rest" || !routes[i]) return
      route = i
      w.sfx("tap")
    },
    at: () => ({ x, y, z, yaw, pitch, eye }),
    danger: acts.out,
    list,
    towers,
    walls,
    count: count_,
    loot,
    posts,
    patches,
    cart: () =>
      phase === "rest" && wave ? ([wx, wz] as [number, number]) : null,
    // Which way the last blow came from, against which way they're facing.
    pain: () => (clock - painAt < 0.9 ? turn(yaw - painFrom) : null),
    marks: () => {
      hinted.hit = clock - lastHit < 0.09
      hinted.weak = clock - lastWeak < 0.16
      hinted.out = clock - lastOut < 0.22
      hinted.who = !!mark.hit
      hinted.soft = !!mark.hit && mark.weak
      // How far the shots may stray, as a share of the picture.
      hinted.wide =
        gun().a.loose * (1 - ads * 0.65) * (1 + min(1, pace / 9) * 0.5 + bloom)
      hinted.ads = ads
      hinted.load = loading > 0 ? min(1, 1 - loading / gun().a.load) : -1
      hinted.tried = tried
      hinted.dealt = clock - dealtAt < 0.9 ? round(dealt) : 0
      return hinted
    },
    told: (): Told => {
      const b = list.find((e) => e.s.boss && !e.gone),
        g = gun()
      return {
        phase,
        wave,
        left: queue.length + list.length,
        rest: max(0, Math.ceil(rest)),
        shield: Math.ceil(shield),
        most,
        sides: posts.map((p) => round((p.hp / SIDE) * 10) / 10),
        hp: Math.ceil(hp),
        full: full(),
        armor: Math.ceil(armor),
        down: max(0, Math.ceil(down)),
        downs,
        scrap: floor(scrap),
        ammo: g.ammo,
        mag: magOf(g),
        spare: g.spare === Infinity ? null : g.spare,
        loading: loading > 0 ? round((1 - loading / g.a.load) * 12) / 12 : 0,
        arm,
        kit: kit.map((g) => g.a.id),
        fits: draft ? found : fits,
        reticle: g.reticle,
        aiming: ads > 0.5,
        toss: thrown,
        tosses: { ...toss },
        snacks: { ...snack },
        eating: eating ? round((eaten / snackOf(eating).secs) * 8) / 8 : 0,
        combo,
        hype: round(hype),
        dash: dashWait <= (tr.dash ? 2 : 0),
        double: Math.ceil(double),
        quick: Math.ceil(sugar),
        hot: g.hot,
        turrets: towers.length,
        walls: walls.length,
        fields: patches.filter((p) => p.kind === "fog").length,
        zaps,
        first,
        rule: w.rule,
        clock: limit ? max(0, Math.ceil(limit - played)) : floor(played),
        points:
          w.rule === "show"
            ? arm * 100 + (done && arm === kit.length - 1 ? 100 : 0)
            : points,
        step: w.rule === "show" ? [arm + 1, kit.length, need - held_] : null,
        ring:
          w.rule === "zone"
            ? { x: zx, z: zz, left: Math.ceil(zt), inside }
            : null,
        crisp: gun().crisp,
        special: floor(gun().charge),
        going: act ? Math.ceil(act.t) : 0,
        air: aloft,
        use: prompt,
        worth: worth_now,
        jammed: towers.some((t) => t.jam > 0),
        boss: b
          ? {
              name: b.s.name,
              hp: round((b.hp / b.full) * 100) / 100,
              rage: b.rage,
            }
          : null,
        node: nodeName(phase === "rest" ? routes[route] : node),
        perks: { ...perk },
        deal: deal.slice(),
        picks,
        routes,
        route,
      }
    },
    // How it went, for the stars.
    grade: (won: boolean) => stars(won, shield / most, downs),
    // What every blaster did.
    tabs: () =>
      Object.fromEntries(
        [...gone, ...kit]
          .filter((g) => g.tab.xp > 0)
          .map((g) => [
            g.a.id,
            { xp: g.tab.xp * hard.pay * heated(w.heat ?? 0), d: g.tab.d },
          ]),
      ) as Record<string, Tab>,
    // How well it went, in the terms of whichever game it was.
    score: (won: boolean) =>
      w.rule === "show"
        ? arm * 100 + (won ? 100 + round(max(0, limit - played)) : 0)
        : solo
          ? points + (w.rule === "lone" ? floor(played) * 2 : 0)
          : won || phase === "rest"
            ? wave
            : max(0, wave - 1),
    drop() {
      dust.drop()
      gp.drop()
      heart.drop()
      mother.drop()
      wagon.drop()
      me.drop()
      kit.forEach((k) => k.prop.drop())
      herds.forEach((h) => h?.drop())
      posts.forEach((p) => {
        p.up.drop()
        p.gone.drop()
      })
      towers.forEach((t) => {
        t.base.drop()
        t.head?.drop()
      })
      walls.forEach((f) => f.prop.drop())
      patches.forEach((p) => p.prop?.drop())
      loot.forEach((q) => q.prop.drop())
      engine.empty(null)
      engine.traffic(true)
      engine.fell()
    },
  }
}
export type Siege = ReturnType<typeof siege>
