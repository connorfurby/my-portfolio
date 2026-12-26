import type { Giant } from "./giants"
import { foes, type Foe } from "./invaders"
import { families, familyOf } from "./strays"

// Who comes when. Every wave is worked out from a number, so the same run can
// be shown on a map before it is played, and played by a machine to see how
// hard it is.
const { floor, max, min, round, pow, imul } = Math
export const WAVES = 10
export type ModId =
  | "plain"
  | "swarm"
  | "flyby"
  | "dig"
  | "heavy"
  | "rush"
  | "thick"
  | "elite"
  | "gifts"
  | "wreck"
  | "boss"
export type Mod = {
  id: ModId
  name: string
  line: string
  // How often it turns up, and from which wave.
  odds: number
  from: number
  // What it does to how many come, how tough, how quick, and what they drop.
  many: number
  hp: number
  speed: number
  pay: number
  // Who it brings along in place of the usual crowd.
  crew?: Partial<Record<Foe, number>>
  // Something extra for getting through it.
  gift?: "perk" | "toss" | "snack"
}
export const mods: Record<ModId, Mod> = {
  plain: {
    id: "plain",
    name: "A bit of everything",
    line: "Whoever feels like it",
    odds: 5,
    from: 1,
    many: 1,
    hp: 1,
    speed: 1,
    pay: 1,
  },
  swarm: {
    id: "swarm",
    name: "Swarm",
    line: "Small, fast and far too many. More scrap",
    odds: 3,
    from: 3,
    many: 1.25,
    hp: 0.85,
    speed: 1.08,
    pay: 1.15,
    crew: { skitter: 6, gnat: 7, blip: 3, gumdrop: 1.5 },
  },
  flyby: {
    id: "flyby",
    name: "Flyby",
    line: "Mostly saucers. Leaves you grenades",
    odds: 2.4,
    from: 4,
    many: 0.92,
    hp: 1,
    speed: 1,
    pay: 1.1,
    crew: { saucer: 5, gnat: 4, blip: 3, lobber: 1 },
    gift: "toss",
  },
  dig: {
    id: "dig",
    name: "From below",
    line: "Gophers. Walls won’t help. Leaves you snacks",
    odds: 2,
    from: 5,
    many: 1,
    hp: 1,
    speed: 1,
    pay: 1.1,
    crew: { gopher: 7, blip: 3, fuse: 1.5 },
    gift: "snack",
  },
  wreck: {
    id: "wreck",
    name: "Demolition",
    line: "They want your turrets. Leaves you snacks",
    odds: 2,
    from: 6,
    many: 1,
    hp: 1,
    speed: 1,
    pay: 1.15,
    crew: { chewer: 6, fuse: 3, blip: 3, ram: 0.8 },
    gift: "snack",
  },
  heavy: {
    id: "heavy",
    name: "Heavies",
    line: "Few of them, all armored. Mind their backs. A second perk",
    odds: 2.2,
    from: 6,
    many: 0.82,
    hp: 1,
    speed: 0.96,
    pay: 1.2,
    crew: { boxer: 4, ram: 2.6, blip: 4, medic: 1 },
    gift: "perk",
  },
  rush: {
    id: "rush",
    name: "Rush hour",
    line: "Everybody is late for something. More scrap",
    odds: 2.4,
    from: 5,
    many: 0.95,
    hp: 0.95,
    speed: 1.28,
    pay: 1.35,
  },
  thick: {
    id: "thick",
    name: "Thick skins",
    line: "Tougher all round. Leaves you grenades",
    odds: 2,
    from: 7,
    many: 0.92,
    hp: 1.3,
    speed: 0.98,
    pay: 1.3,
    gift: "toss",
  },
  elite: {
    id: "elite",
    name: "The honor guard",
    line: "Wardens, medics and a captain or two. A second perk",
    odds: 2,
    from: 9,
    many: 0.95,
    hp: 1.08,
    speed: 1,
    pay: 1.25,
    crew: { warden: 2.4, medic: 2, blip: 4, lobber: 3, spotter: 1.6, boxer: 1 },
    gift: "perk",
  },
  gifts: {
    id: "gifts",
    name: "Easy one",
    line: "Half a wave, and everything they drop",
    odds: 1.1,
    from: 4,
    many: 0.55,
    hp: 0.9,
    speed: 0.95,
    pay: 1.5,
    gift: "snack",
  },
  boss: {
    id: "boss",
    name: "Boss",
    line: "Something big",
    odds: 0,
    from: 5,
    many: 0.62,
    hp: 1,
    speed: 1,
    pay: 1.2,
    gift: "perk",
  },
}
export type BossId =
  | Giant
  | "chief"
  | "mother"
  | "plow"
  | "professor"
  | "hodag"
  | "bozho"
  | "bigcheese"
  | "goose"
  | "vending"
  | "bus80"
export type Node = { mod: ModId; boss?: BossId[]; name?: string; line?: string }
export type When = "now" | "night" | "snow"
// A small number maker, so a run can be had again from its seed.
export const dice = (seed: number) => {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = imul(a ^ (a >>> 15), 1 | a)
    t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const lineup: BossId[] = [
  "chief",
  "sunburst",
  "bozho",
  "bell",
  "plow",
  "fryer",
  "statebird",
  "vending",
  "muskie",
  "goose",
  "final",
  "bus80",
  "overdue",
  "professor",
  "towercrane",
  "mother",
  "notice",
  "hodag",
  "vortex",
  "bigcheese",
  "cow",
  "supercell",
  "group",
  "boiler",
  "vacancy",
  "grill",
  "replay",
  "cicada",
]
// ------------------------------------------------------------------ for ever
// The two or three ways on into any wave of an endless run.
export function ways(seed: number, wave: number): Node[] {
  if (wave < 1) return []
  const r = dice(seed * 7919 + wave * 104729)
  if (wave % 5 === 0) {
    const n = wave / 5 - 1,
      from = floor(dice(seed)() * lineup.length),
      first = lineup[(n + from) % lineup.length]
    return [
      {
        mod: "boss",
        // Two at once from the twentieth on, three from the fortieth.
        boss: Array.from(
          { length: min(3, 1 + floor(wave / 20)) },
          (_, i) => lineup[(lineup.indexOf(first) + i * 2) % lineup.length],
        ),
      },
    ]
  }
  if (wave < 3) return [{ mod: "plain" }]
  const list = Object.values(mods).filter((m) => m.odds > 0 && m.from <= wave),
    out: Node[] = [],
    many = wave < 6 ? 2 : r() < 0.45 ? 3 : 2
  for (let i = 0; i < 24 && out.length < min(many, list.length); i++) {
    let n = r() * list.reduce((s, m) => s + m.odds, 0)
    const m = list.find((v) => (n -= v.odds) < 0) ?? list[0]
    if (!out.some((o) => o.mod === m.id)) out.push({ mod: m.id })
  }
  return out
}
// ------------------------------------------------------------------ in a story
export type Story = { title: string; intro: string; nodes: Node[] }
const n = (mod: ModId, name: string, line: string): Node => ({
  mod,
  name,
  line,
})
const b = (boss: BossId, name: string, line: string): Node => ({
  mod: "boss",
  boss: [boss],
  name,
  line,
})
export const stories: Record<string, Story> = {
  capitol: {
    title: "The dome",
    intro: "They have seen a lot of domes. This is the one they want.",
    nodes: [
      n("plain", "First look", "A few of them, being polite"),
      n("plain", "The whole square", "They come around both sides"),
      n("swarm", "Farmers’ market", "Hundreds of little legs"),
      n("plain", "Second look", "Less polite"),
      b("chief", "The Chief", "It wants to speak to somebody in charge"),
      n("flyby", "Up by the statue", "Look up"),
      n("dig", "Under the lawn", "They found the tunnels"),
      n("rush", "Rush hour", "All of them at once"),
      n("elite", "The honor guard", "Pressed uniforms, blue bubbles"),
      b("mother", "Mother Saucer", "It has come for the dome itself"),
    ],
  },
  library: {
    title: "Quiet, please",
    intro: "Open on every side, and none of them has a library card.",
    nodes: [
      n("plain", "Overdue", "The first few drift in"),
      n("plain", "Group study", "They came with friends"),
      n("flyby", "Pigeons", "Not pigeons"),
      n("swarm", "The food carts", "Something smelled good"),
      b("professor", "The Dean", "It would like a word about noise"),
      n("rush", "Between classes", "Ten minutes to cross campus"),
      n("dig", "The steam tunnels", "They heard there were tunnels"),
      n("wreck", "Renovation", "They don’t like your turrets"),
      n("heavy", "The football team", "Not ours"),
      b("chief", "The Chief", "It is not being quiet"),
    ],
  },
  bascom: {
    title: "The high ground",
    intro: "They have to walk up Bascom Hill, the same as everybody else.",
    nodes: [
      n("plain", "The 8:50", "Out of breath already"),
      n("swarm", "The 9:55", "In a hurry"),
      n("plain", "Office hours", "A few with questions"),
      n("flyby", "The easy way up", "Some of them can fly"),
      b("professor", "The Dean", "It has an office up here"),
      n("dig", "Under the hill", "Shortcut"),
      n("heavy", "Heavy reading", "Armored in front"),
      n("elite", "The faculty senate", "Slow and well protected"),
      n("rush", "Finals", "No more time"),
      b("hodag", "The Hodag", "All the way from Rhinelander"),
    ],
  },
  sigep: {
    title: "Not our porch",
    intro: "237 Langdon has had bigger crowds than this. Louder, too.",
    nodes: [
      n("plain", "Uninvited", "They aren’t on the list"),
      n("swarm", "Plus ones", "Everybody brought somebody"),
      n("plain", "The back stairs", "They tried the other door"),
      n("rush", "Last call", "Everything lets out at once"),
      b("chief", "The Chief", "It says it knows somebody"),
      n("dig", "The basement", "How did they get down there"),
      n("wreck", "Housework", "Watch your turrets"),
      n("flyby", "Up on the roof", "Nobody goes on the roof"),
      n("heavy", "The movers", "They’ve come for the pool table"),
      b("bigcheese", "The Big Cheese", "It heard there was a party"),
    ],
  },
  terrace: {
    title: "Save the chairs",
    intro: "The sunburst chairs go first if this goes badly.",
    nodes: [
      n("plain", "Early crowd", "Looking for a table"),
      n("flyby", "Over the lake", "Gulls, but wrong"),
      n("swarm", "Mosquitoes", "It is that time of year"),
      n("plain", "Dinner rush", "They want brats"),
      b("bozho", "Bozho", "The lake monster is real"),
      n("rush", "The band starts", "Everybody runs"),
      n("dig", "Under the pier", "They can swim, too"),
      n("thick", "Second band", "A tougher crowd"),
      n("wreck", "Closing time", "They’re stacking the chairs"),
      b("chief", "The Chief", "It took the big yellow one"),
    ],
  },
  kohl: {
    title: "Tip-off",
    intro: "Doors open in an hour. The plaza has to be clear.",
    nodes: [
      n("plain", "Warm-ups", "Stretching"),
      n("swarm", "The student section", "Loud and quick"),
      n("rush", "Fast break", "They run the floor"),
      n("plain", "Half time", "A breather, nearly"),
      b("plow", "The Runaway Zamboni", "It used to work here"),
      n("heavy", "The front line", "All of them seven feet"),
      n("flyby", "Off the backboard", "Look up"),
      n("elite", "Officials", "Wardens and medics"),
      n("rush", "Full-court press", "No time to breathe"),
      b("mother", "Mother Saucer", "Bigger than the scoreboard"),
    ],
  },
  randall: {
    title: "Fourth quarter",
    intro: "Fifty-yard line, no cover, and a very big crowd.",
    nodes: [
      n("plain", "Kickoff", "They won the toss"),
      n("heavy", "The line", "Go around, not through"),
      n("rush", "Hurry-up", "No huddle"),
      n("swarm", "Special teams", "All over the field"),
      b("chief", "The Chief", "It thinks it’s the quarterback"),
      n("flyby", "Flyover", "The wrong one"),
      n("thick", "Third quarter", "They made adjustments"),
      n("wreck", "Tearing down the goalposts", "And your turrets"),
      n("elite", "The coaching staff", "Bubbles and clipboards"),
      b("plow", "The Runaway Zamboni", "Wrong building"),
    ],
  },
  union: {
    title: "The backyard",
    intro: "Movie night on the plaza. They brought their own chairs.",
    nodes: [
      n("plain", "Doors open", "The first few find a spot"),
      n("swarm", "Previews", "Popcorn, with legs"),
      n("plain", "Somebody’s phone", "It keeps ringing"),
      n("flyby", "Over the terrace", "They skipped the line"),
      b("vending", "Out of Order", "It took your dollar in September"),
      n("rush", "Badger Bash", "The band is early and so are they"),
      n("dig", "Under the lanes", "Somebody left the bowling alley open"),
      n("wreck", "Closing crew", "They stack the turrets on the tables"),
      n(
        "heavy",
        "Loading dock",
        "Everything that wouldn’t fit in the elevator",
      ),
      b("bus80", "The other 80", "Not in service"),
    ],
  },
  mall: {
    title: "Under construction",
    intro: "The lawn on Linden Drive. Tall windows, and nowhere to hide.",
    nodes: [
      n("plain", "Office hours", "One at a time, please"),
      n("plain", "Lab section", "They came in groups"),
      n("dig", "Test plots", "Somebody planted something"),
      n("swarm", "Fruit flies", "It got out of hand"),
      b("goose", "Mother Goose", "This was her lawn first"),
      n("thick", "Thick skins", "Genetically improved"),
      n("elite", "The review board", "They have some notes"),
      n("flyby", "Pollinators", "Bigger than they should be"),
      n("rush", "The 11 o’clock", "Everybody has ten minutes"),
      b("hodag", "The Hodag", "It heard there was a biologist"),
    ],
  },
  engineers: {
    title: "Design review",
    intro: "They want to see how the cranes work. From up there.",
    nodes: [
      n("plain", "Version one", "It mostly walks"),
      n("wreck", "Teardown", "They want to know how your turrets work"),
      n("plain", "Version two", "It walks better"),
      n("rush", "Demo day", "Everything at once, before noon"),
      b("plow", "The Runaway Zamboni", "Senior project"),
      n("heavy", "Load testing", "They passed"),
      n("elite", "Patent office", "Bubbles, properly filed"),
      n("flyby", "The drone club", "No permits"),
      n("thick", "Safety factor of three", "Overbuilt"),
      b("vending", "Out of Order", "The one in the basement"),
    ],
  },
  hill: {
    title: "Lights out",
    intro: "They followed the telescope back down.",
    nodes: [
      n("plain", "First light", "Something moved"),
      n("flyby", "Shooting stars", "They aren’t"),
      n("dig", "The mounds", "Leave those alone"),
      n("swarm", "Fireflies", "Not fireflies"),
      b("mother", "Mother Saucer", "It’s looking back"),
      n("rush", "Down the hill", "Gravity is on their side"),
      n("thick", "Dark matter", "Dense"),
      n("elite", "The night shift", "Bubbles and clipboards"),
      n("flyby", "A clear night", "The whole sky, this time"),
      b("goose", "Mother Goose", "Up from the lakeshore"),
    ],
  },
  market: {
    title: "Everything must go",
    intro: "East Campus Mall at lunch. They’re here for the carts.",
    nodes: [
      n("plain", "The line forms", "Orderly, for now"),
      n("swarm", "Free samples", "Word got round"),
      n("rush", "Ten to noon", "Class just let out"),
      n("wreck", "Cart envy", "They want yours"),
      b("bigcheese", "The Big Cheese", "It heard about the curds"),
      n("dig", "The steam tunnels", "Warm down there"),
      n("flyby", "Pigeons", "Organized ones"),
      n("heavy", "Delivery day", "Pallets of them"),
      n("elite", "Health inspectors", "They brought clipboards"),
      b("bus80", "The other 80", "It doesn’t stop here either"),
    ],
  },
}
// --------------------------------------------------------------- how many come
export const toughness = (wave: number) =>
  1 +
  (min(wave, 10) - 1) * 0.075 +
  max(0, wave - 10) * 0.07 +
  // Nobody holds for ever. From here on it curves away from any blaster.
  max(0, pow(1.075, max(0, wave - 20)) - 1)
export const bite = (wave: number) => 1 + max(0, wave - 6) * 0.035
export const budget = (wave: number) => 8 + wave * 4.4 + wave * wave * 0.32
const starters: Foe[] = ["blip", "skitter", "lobber", "fuse"]
export function crew(
  wave: number,
  node: Node,
  when: When,
  many: number,
  roll: () => number,
): Foe[] {
  const mod = mods[node.mod],
    pool: [Foe, number][] = []
  for (const k of Object.keys(foes) as Foe[]) {
    const f = foes[k]
    if (f.boss || f.from > wave + (mod.crew?.[k] ? 2 : 0)) continue
    if (f.only && f.only !== when) continue
    // Whoever it is about, with a few regulars and the weather's own.
    const about = mod.crew && (mod.crew[k] ?? (f.like && mod.crew[f.like])),
      odds = mod.crew
        ? (about ?? (f.only ? 1.6 : starters.includes(k) ? 0.5 : 0)) *
          (f.like && !f.only ? 0.6 : 1)
        : f.odds
    if (odds) pool.push([k, odds])
  }
  // A few of them at a time, so each wave has a face of its own.
  const cast = pool.filter(([k]) => starters.includes(k) || foes[k].only),
    rest = pool.filter((p) => !cast.includes(p)),
    room = wave < 5 ? 4 : wave < 12 ? 6 : 8
  // Most waves bring one family along: a kitchen's worth, or a toy box.
  const kin = roll() < 0.72 ? families[floor(roll() * families.length)] : "",
    ours = kin ? rest.filter(([k]) => familyOf[k] === kin) : [],
    some = ours.length ? max(2, round(room * 0.6)) : 0
  for (let i = 0; i < some && ours.length; i++) {
    const q = ours.splice(floor(roll() * ours.length), 1)[0]
    rest.splice(rest.indexOf(q), 1)
    cast.push(q)
  }
  // The rest are whoever, with the first lots as likely as the latest.
  while (cast.length - 4 < room && rest.length) {
    const old = roll() < 0.6 ? rest.filter(([k]) => !familyOf[k]) : rest,
      from = old.length ? old : rest,
      q = from[floor(roll() * from.length)]
    rest.splice(rest.indexOf(q), 1)
    cast.push(q)
  }
  pool.splice(0, pool.length, ...cast)
  const all = pool.reduce((s, p) => s + p[1], 0),
    out: Foe[] = []
  let left = budget(wave) * mod.many * many
  while (left > 0 && out.length < 130) {
    let q = roll() * all
    const k = pool.find((p) => (q -= p[1]) < 0)?.[0] ?? "blip"
    // Gnats never come alone.
    const lot = (foes[k].like ?? k) === "gnat" ? 5 : 1
    for (let i = 0; i < lot; i++) out.push(k)
    left -= foes[k].cost * lot
  }
  node.boss?.forEach((k, i) =>
    out.splice(floor(out.length * (0.2 + i * 0.25)), 0, k),
  )
  return out
}
// How many may be about at once.
export const crowd = (wave: number, thumbs: boolean) =>
  min(thumbs ? 28 : 40, round(12 + wave * (thumbs ? 1.4 : 1.9)))
export const stars = (won: boolean, shield: number, downs: number) =>
  !won ? 0 : 1 + Number(shield >= 0.5) + Number(downs === 0)
