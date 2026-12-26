import type { Bit, Limb } from "./engine"
import { earn, pay as spend, purse } from "./purse"
import { today } from "./satchel"
import { series, whatIn, whereIn, whoIn, type SetId } from "./series"

// The trading cards. Everybody, everywhere and everything on one is already in the
// game, so its picture and its line come from there: `art` is a letter for the
// collection and an id. People are all made up. duel.ts is the rules, sharks.ts is who
// plays, CardRoom.tsx is the screen. A new card is one more row here, or in series.ts,
// which has the later sets.
export type Side = "lake" | "woods" | "town" | "sky" | "night"
export const sides: Record<
  Side,
  { name: string; ink: string; deep: string; beats: Side }
> = {
  lake: { name: "Lake", ink: "#6ac8ff", deep: "#174a7c", beats: "town" },
  woods: { name: "Woods", ink: "#8fe07a", deep: "#235a2c", beats: "sky" },
  town: { name: "Town", ink: "#ff8f7a", deep: "#7c2430", beats: "woods" },
  sky: { name: "Sky", ink: "#ffe07a", deep: "#7c5a14", beats: "night" },
  night: { name: "Night", ink: "#c49aff", deep: "#44247c", beats: "lake" },
}
export const sideIds = Object.keys(sides) as Side[]
export type Move = { name: string; cost: number; hit: number; fx: string[] }
type Base = {
  id: string
  name: string
  rare: number
  art: string
  line: string
  set: SetId
}
export type Fighter = Base & {
  kind: "who"
  side: Side
  hp: number
  back: number
  moves: Move[]
}
export type Thing = Base & { kind: "thing"; fx: string[] }
export type Place = Base & { kind: "place"; fx: string }
export type Card = Fighter | Thing | Place

// art | hp | rare | a move: name, cost, damage, extras. See say() for the extras.
const who: Record<Side, string> = {
  lake: `
w.mallard|60|1|Paddle 1 10/Splash landing 2 30 flip20
w.painted-turtle|80|1|Bask 1 0 heal30/Shell bump 2 30
w.muskrat|60|1|Nibble 1 20/Dive under 2 20 guard30
w.american-coot|50|1|Very sensitive 1 10 rage10
w.canada-goose|70|1|Hiss 1 10/Hold a grudge 2 20 rage20
f.puddle|60|1|Drip 1 10 sleep/Deepen 2 30
f.x-rubber-duck|50|1|Squeak 1 0 draw1/Float at them 2 40
f.x-lily-pad|60|1|Soak up sun 1 0 spark1/Slap 2 30
f.x-snorkeler|60|1|Bubbles 1 20/Come up under 2 30 bench10
g.gnome.skipping-stone|70|2|Skip 1 0 flips3x20/Sink 2 50
g.gnome.rower|80|2|Catch 1 20/Stroke, stroke, stroke 3 30 flips3x20
f.gullbot|70|2|Steal a fry 1 10 drain/Dive for the basket 2 40
w.river-otter|90|2|Slide 1 20/Somersault 2 40 flip20
w.snapping-turtle|110|2|Wait 1 0 guard30/Snap 3 80
w.great-blue-heron|90|2|Stand very still 1 0 power30/Strike 2 50
f.jelly|80|2|Drift 1 10 sleep/Sting 2 30 burn
f.x-canoe|100|3|Portage 1 0 heal40/Broadside 3 80
f.x-lighthouse|110|3|Sweep 1 20 bench10/Full beam 3 70 sleep
f.walleye|100|3|Stare 1 10 sleep/Lunge 3 70 flip30
g.gnome.captain|100|3|All hands 1 0 swarm20/Ram 3 70
w.common-loon|120|4|Call across the water 1 0 draw2/Dive 60 feet 3 90 guard20
f.x-ice-shanty|130|4|Cut a hole 1 30/Everybody in 2 20 swarm30
f.bozho|150|5|Tickle a swimmer 1 30 sleep/Tail through the pier 4 120 bench20
w.lake-monona-serpent|150|5|Coil 2 50 guard20/Surface 4 130`,
  woods: `
w.gray-squirrel|50|1|Bury it 1 0 spark1/Forget where 2 40
w.eastern-chipmunk|50|1|Stuff cheeks 1 0 heal20/Bolt 1 10 flip20
w.white-tailed-deer|80|1|Freeze 1 0 guard30/Bound away 2 30
w.american-toad|60|1|Sit 1 10/Tongue 2 30 burn
w.eastern-cottontail|50|1|Zigzag 1 10 guard20/Kick 2 30
w.wild-turkey|80|1|Gobble 1 10 rage10/Block traffic 2 20 sleep
f.x-weed|60|1|Spread 1 0 swarm10/Choke the bed 2 30 drain
f.toadstool|60|1|Spores 1 10 burn/Pop 2 30
f.x-picnic-ant|40|1|Call the others 1 0 swarm20
f.x-pumpkin|80|1|Roll 2 40/Smash 3 60
g.gnome.forager|70|2|Basket 1 0 draw1/Sharp stick 2 40
g.gnome.beekeeper|80|2|Smoke 1 10 sleep/Open the hive 3 40 burn bench10
w.raccoon|90|2|Wash it first 1 0 heal20/Lid off 2 50
w.porcupine|90|2|Back up 1 10 guard20/Too close 2 30 burn
w.striped-skunk|80|2|Stamp 1 10/Lift the tail 2 30 sleep
w.red-fox|80|2|Listen 1 0 draw1/Pounce 2 40 flip20
f.x-scarecrow|90|2|Stand there 1 0 guard30/Come down 3 70
w.american-badger|120|3|Dig in 1 0 guard30/Won’t let go 3 80
f.x-hedge|110|3|Grow 1 0 heal40/Close in 3 60 drain
w.black-bear|130|3|Sniff 1 20/Find the cooler 3 90
f.hodag|140|4|Horns 2 50/Everything it has 4 100 burn
w.albino-badger|130|4|Dig 1 0 spark2/Out of nowhere 3 90
w.woolly-mammoth|160|5|Stamp 2 50 bench10/Ten thousand years late 4 140
w.hidebehind|130|5|Where’d it go 1 0 guard60/Behind you 3 110`,
  town: `
p.bags.0|60|1|Lob 1 10 flip20/In the hole 2 40
p.hoops.0|60|1|Hustle 1 20/From way outside 2 0 flips2x40
f.cone|70|1|Lane closed 1 10 drain/Detour 2 30
f.meter|70|1|Expired 1 10/Ticket 2 20 drain
f.x-sock|40|1|Go missing 1 0 guard30/Turn up 1 20
f.x-ramen-cup|50|1|Three minutes 1 0 heal20/Boil over 2 20 burn
f.x-stapler|60|1|Click 1 20/Jam 2 30 sleep
f.roller|70|1|Roll 1 20/Downhill 2 30 flip20
f.x-golf-cart|70|1|Beep 1 10/Wrong path 2 40 self10
g.gnome.barista|70|2|Double shot 1 0 spark2/Hot 2 40
g.gnome.curd-nerd|70|2|Squeak test 1 0 draw1/Fact about curds 2 30 sleep
f.panda|80|2|Dig 1 0 draw1/Tip the bin 2 50
p.pool.1|80|2|Bank it 1 20/House rule 2 40 flip20
p.pong.5|90|2|Forty years 1 20 guard20/Backhand 2 50
f.vending|100|2|Exact change 1 0 spark1/Fall on them 3 80 self20
f.sprinter|80|2|Warm up 1 0 power30/Lap them 2 40
f.x-foam-finger|80|2|Point 1 0 power20/Number one 2 50
f.tank|120|3|Set 1 20/Sack 3 80
p.hoops.6|110|3|Box out 1 0 guard30/Dunk 3 70 flip20
g.gnome.grillmaster|100|3|Turn them once 1 20 burn/Serve 2 50 heal20
f.plow|130|3|Resurface 1 20/Off the ice 3 90 self20
f.bus80|140|4|Full, next one’s behind 1 20 bench10/Doesn’t stop 4 110
f.bigcheese|150|5|Age 1 0 heal60/Wheel of fortune 3 60 flips3x30
f.professor|140|5|Pop quiz 1 10 sleep drain/Office hours are over 4 130`,
  sky: `
w.ring-billed-gull|50|1|Take it 1 10 drain/Take all of it 2 30
w.american-robin|50|1|First one up 1 0 draw1/Worm 1 20
w.monarch|40|1|Flutter 1 0 guard30/Thousands of miles 2 30 flip20
f.saucer|60|1|Hover 1 10/Zap 2 30
f.pie|50|1|Spin 1 10 flip10/Right in the face 2 40
f.x-kite|50|1|Catch the wind 1 0 swap/Dive 2 40
f.x-paper-plane|40|1|Fold 1 10/Perfect throw 1 0 flips2x30
f.x-little-cloud|60|1|Drizzle 1 10 bench10/Sulk 2 30
f.umbrella|70|1|Open 1 0 guard30/Poke 2 30
f.drone|60|2|Deliver 1 0 draw2/Buzz 2 40
g.gnome.kite-flyer|80|2|Let out line 1 0 spark1/Reel in 2 40 drain
w.red-tailed-hawk|80|2|Circle 1 0 power30/Stoop 2 50
w.peregrine-falcon|80|3|Lock on 1 20/Fastest thing there is 2 60
f.x-thunderhead|100|2|Rumble 1 10 bench10/Let go 3 60 bench10
f.x-satellite|80|2|Ping 1 0 draw1/Beam down 2 40
f.x-rainbow-end|70|2|Look for it 1 0 flips3x10/Pot of something 2 20 heal40
w.sandhill-crane|90|2|Dance 1 0 heal20 spark1/Peck 2 40
f.x-comet|100|3|Streak 1 30/Back in 76 years 3 90 self20
w.bald-eagle|110|3|Watch 1 20/Steal the catch 3 70 drain
f.x-star|110|3|Shine 1 0 heal20 power20/Burn 3 60 burn
f.x-ringed-one|130|4|Orbit 1 0 guard40/Rings 3 70 bench20
w.whooping-crane|130|4|One of a few hundred 1 0 draw2/Wingspan 3 90
f.mother|150|5|Send them down 2 20 swarm30/Beam 4 120 sleep
w.passenger-pigeon|120|5|One 1 20/A billion of them 3 40 swarm40`,
  night: `
w.little-brown-bat|50|1|Echo 1 10/A thousand bugs an hour 2 30 heal10
f.moth|50|1|To the light 1 10 flip20/Flutter 2 30
f.x-alarm-clock|50|1|Snooze 1 0 sleep/Go off 2 40
f.x-pencil|50|1|Tap tap tap 1 10/Snap 1 30 self10
f.x-desk-lamp|60|1|Click on 1 0 spark1/Glare 2 30
f.snail|70|1|Late fee 1 10 drain/It adds up 2 20 rage10
f.wiggler|60|1|Squirm 1 10 guard20/After rain 2 30
f.x-lava-lamp|60|1|Glow 1 0 heal20/Hypnotize 2 20 sleep
f.router|60|1|Dead zone 1 0 drain/Reset 2 30
p.board.0|70|2|Fork 1 10 bench10/Check 2 40
g.gnome.night-owl|70|2|One more chapter 1 0 draw2/Hoot 2 30 sleep
g.gnome.ghost|80|2|Through the wall 1 0 guard40/Boo 2 40 flip20
f.boo|70|2|Rustle 1 10 sleep/Whisper your grade 2 40
w.barred-owl|80|2|Who cooks for you 1 0 draw1/Silent 2 50
f.bishop|90|2|Diagonal 1 20/Take 2 40 bench10
f.nurse|90|2|Night shift 1 0 heal40/Needle 2 30 burn
f.lantern|80|2|Grin 1 10 burn/Flare 2 30 burn
f.x-server-rack|110|3|Hum 1 0 spark2/Overheat 3 90 self20
f.x-black-hole|100|3|Pull 1 10 drain/Event horizon 3 70 drain
w.great-horned-owl|100|3|Turn all the way round 1 0 guard30/Talons 3 80
f.mirror|90|3|Look closer 1 0 rage20/Break 3 80
g.gnome.wizard|120|4|Consult the book 1 0 draw2/Something in Latin 3 60 flips2x40
w.beast-of-bray-road|140|4|Eyes in the ditch 1 20 sleep/Run 3 90
w.ridgeway-phantom|140|5|Ride along 1 30 guard20/Every traveler 4 90 bench30`,
}
// art | rare | name, if it isn't its own | what it does
const what = `
t.curd|1||heal40
f.x-battery|1||spark1
f.x-sticky-note|1||draw2
f.scooter|1||swap
t.token|1|Bus token|swap draw1
f.x-whistle|1||wake heal20
f.x-goggles|1||fetch
f.x-magnet|2||lure
f.x-tackle-box|2||fetch draw1
f.x-goalie-mask|2||guard40
f.x-ladle|1||heal20 draw1
f.x-rolling-pin|1||power20
f.x-eraser|2||drain
f.x-overdue-book|1||draw1 heal20
f.airdrop|2||draw3
f.cooler|2||healall20
f.x-extension-cord|2||spark2
f.x-trophy|3||power40
t.kringle|3||heal80 wake
l.loot.gilt.4|2||power30
l.loot.museum.2|3||draw3 heal20
l.loot.auction.5|4||spark2 heal40
l.loot.vane.0|3||power30 draw1
l.loot.trust.7|4||fetch lure
t.feather|4||healall40
t.star|5||spark3 draw1`
// id | name | picture | rare | what it does to everybody | a line
const where = `
terrace|The Terrace|t-terrace|1|boost.lake.10|Pull up a chair. Any color.
picnic|Picnic Point|d-point|1|boost.woods.10|The trees have been here longer than the rules.
statest|State Street|s-mall|1|boost.town.10|Somebody is always playing guitar.
observatory|The Observatory|scope|1|boost.sky.10|Clear tonight, with a chance of invaders.
tunnels|The Steam Tunnels|o-tunnels|1|boost.night.10|You were never here.
library|College Library|d-in-collegelibrary|2|draw|Open late. So are you.
market|The Farmers’ Market|s-market|2|heal|Walk around it the right way.
capitol|The Capitol|at-dome|3|noweak|Everybody’s equal under it. In theory.
bakke|The Bakke|s-engineers|2|guard|Wipe it down when you’re done.
kohl|The Kohl Center|at-kohl|3|power|Seventeen thousand people telling you what to do.
randall|Camp Randall|at-randall|4|power20|The third quarter just ended. You know what that means.
arb|The prairie|d-prairie|2|rush.woods|It was all like this once.
bay|The bay|t-bay|2|rush.lake|Mind the wakes.
roofs|The rooftops|at-rooftop|2|rush.sky|Nicer up here.
stacks|The stacks|d-in-chamberlin|2|rush.night|Third basement, turn left, keep turning left.
loading|The loading dock|d-commons|2|rush.town|Beep, beep, beep.
bus|The flying 80|royale|3|freeback|Request a stop.
rathaus|A warm corner|d-bar-great-dane|2|calm|Nobody falls asleep and nobody catches fire.
sigep|237 Langdon|s-sigep|4|heal20|Home field.
liberty|Liberty on the ice|at-liberty|5|hearts|Winter only. Bring boots.`

const split = (t: string) =>
  t
    .trim()
    .split("\n")
    .map((r) => r.split("|"))
const move = (t: string): Move => {
  const m = t.match(/^(.+?) (\d) (\d+)(?: (.*))?$/)!
  return { name: m[1], cost: +m[2], hit: +m[3], fx: m[4]?.split(" ") ?? [] }
}
const whos = (set: SetId, rows: Partial<Record<Side, string>>) =>
  sideIds.flatMap((side) =>
    split(rows[side] ?? "")
      .filter((r) => r.length > 3)
      .map(([art, hp, rare, moves]): Fighter => ({
        kind: "who",
        id: art,
        art,
        set,
        side,
        name: "",
        line: "",
        hp: +hp,
        rare: +rare,
        back: +hp > 110 ? 2 : 1,
        moves: moves.split("/").map(move),
      })),
  )
const whats = (set: SetId, rows = "") =>
  split(rows)
    .filter((r) => r.length > 3)
    .map(([art, rare, name, fx]): Thing => ({
      kind: "thing",
      id: art,
      art,
      set,
      rare: +rare,
      name,
      line: "",
      fx: fx.split(" "),
    }))
const wheres = (set: SetId, rows = "") =>
  split(rows)
    .filter((r) => r.length > 5)
    .map(([id, name, shot, rare, fx, line]): Place => ({
      kind: "place",
      id: "at." + id,
      art: "i." + shot,
      set,
      name,
      rare: +rare,
      fx,
      line,
    }))
export const cards: Card[] = [
  ...whos("one", who),
  ...whats("one", what),
  ...wheres("one", where),
  ...series.flatMap(({ id }) => [
    ...whos(id, whoIn[id] ?? {}),
    ...whats(id, whatIn[id]),
    ...wheres(id, whereIn[id]),
  ]),
]
export const inSet = (id: SetId) => cards.filter((c) => c.set === id)
export const cardOf = (() => {
  const by = new Map(cards.map((c) => [c.id, c]))
  return (id: string) => by.get(id)!
})()

// What a card's picture is, and the rest of its words. The books they come from are
// big, so this waits until somebody opens the binder: see studio().
export type Drawn = { bits?: Bit[]; limbs?: Limb[]; img?: string }
let desk: ((c: Card) => Drawn) | null = null
export const pictured = (c: Card) => (desk ? desk(c) : {})
export async function studio() {
  if (desk) return
  const [
      { wild },
      { foes },
      { gnomes },
      { valuables },
      { treasures, bitsOf },
      { everybody },
      { bitsFor },
      { dressed },
      { garage },
      { planes, dressedUp, rigged },
      { dishes },
    ] = await Promise.all([
      import("./wildbook"),
      import("./invaders"),
      import("./gnomes"),
      import("./valuables"),
      import("./treasures"),
      import("./rivals"),
      import("./creatures"),
      import("./wardrobe"),
      import("./rides"),
      import("./wings"),
      import("./larder"),
    ]),
    beasts = new Map(wild.map((b) => [b.id, b])),
    small = new Map(gnomes.map((g) => [g.id, g])),
    loot = new Map(valuables.map((g) => [g.id, g])),
    old = new Map(treasures.map((g) => [g.id, g])),
    fed = new Map(dishes.map((g) => [g.id, g])),
    wings = new Map(planes.map((g) => [g.id, g]))
  const at = (c: Card) => {
    const k = c.art[0],
      id = c.art.slice(2)
    return { k, id }
  }
  for (const c of cards) {
    const { k, id } = at(c)
    let name = "",
      line = ""
    if (k === "w") ({ name, line } = beasts.get(id)!)
    else if (k === "f") {
      const f = foes[id as keyof typeof foes]
      name = f.name
      line = f.tell + "."
    } else if (k === "g") ({ name, line } = small.get(id)!)
    else if (k === "l") ({ name, line } = loot.get(id)!)
    else if (k === "t") {
      name = old.get(id)!.name
      line = old.get(id)!.fact
    } else if (k === "v") ({ name, line } = garage[id as keyof typeof garage])
    else if (k === "a") ({ name, line } = wings.get(id)!)
    else if (k === "d") ({ name, line } = fed.get(id)!)
    else if (k === "p") {
      const [game, i] = id.split(".")
      ;({ name, line } = everybody[game][+i])
    }
    c.name = c.name || name
    c.line = c.line || line
  }
  desk = (c) => {
    const { k, id } = at(c)
    if (k === "i") return { img: `/imgs/explore/s/${id}.webp` }
    if (k === "w") return { bits: bitsFor(beasts.get(id)!) }
    if (k === "f")
      return {
        bits: foes[id as keyof typeof foes].limbs.flatMap((l) => l.bits),
      }
    if (k === "g") return { bits: small.get(id)!.bits() }
    if (k === "l") return { bits: loot.get(id)!.bits() }
    if (k === "t") return { bits: bitsOf(id) }
    if (k === "v") return { bits: [...garage[id as keyof typeof garage].bits] }
    if (k === "a")
      return {
        bits: dressedUp({ ...rigged(), plane: id, paint: "own" }),
      }
    if (k === "d") return { bits: fed.get(id)!.bits() }
    const [game, i] = id.split(".")
    return { limbs: dressed(everybody[game][+i].look) }
  }
}
// ------------------------------------------------------------ in plain words
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`
export const say = (fx: string): string => {
  const [, k, a, b] = fx.match(/^([a-z]+)(\d+)?(?:x(\d+))?$/) ?? [],
    n = +(a ?? 0)
  return (
    {
      heal: `Heal ${n}.`,
      healall: `Heal ${n} from everyone of yours.`,
      flip: `Flip a coin. Heads, ${n} more.`,
      flips: `Flip ${n} coins, ${b} for each heads.`,
      sleep: "Puts them to sleep.",
      burn: "Sets them alight: 10 a turn.",
      bench: `${n} to everyone on their bench.`,
      draw: `Draw ${plural(n, "card")}.`,
      spark: `Add ${plural(n, "spark")} to ${"yourself"}.`,
      drain: "Takes a spark off them.",
      guard: `Takes ${n} less next turn.`,
      self: `Hurts itself, ${n}.`,
      swarm: `${n} more for each of your bench.`,
      rage: `${n} more for every 20 it’s hurt.`,
      power: `${n} more on your next hit.`,
      swap: "Swap with your bench, free.",
      lure: "Drags someone off their bench to the front.",
      wake: "Wakes up and puts out fires.",
      fetch: "Find a fighter in your deck.",
    }[k ?? ""] ?? ""
  )
}
export const placed = (fx: string): string => {
  const [k, side, n] = fx.split(".")
  const s = sides[side as Side]?.name
  return (
    {
      boost: `${s} fighters hit for ${n} more.`,
      rush: `Give a spark to a ${s} fighter and flip a coin. Heads, it gets two.`,
      draw: "Fewer than four cards in hand? Draw one extra.",
      heal: "Whoever’s in front heals 10 every turn.",
      heal20: "Whoever’s in front heals 20 every turn.",
      noweak: "No side beats any other.",
      guard: "Everybody takes 10 less.",
      power: "Everybody hits for 10 more.",
      power20: "Everybody hits for 20 more.",
      freeback: "Swapping out is free.",
      calm: "Nobody can be put to sleep or set alight.",
      hearts: "Every knockout is worth one more point.",
    }[k] ?? ""
  )
}
export const words = (c: Card) =>
  c.kind === "place"
    ? placed(c.fx)
    : c.kind === "thing"
      ? c.fx.map(say).join(" ").replaceAll("yourself", "whoever’s in front")
      : ""

// ------------------------------------------------------------------ what's kept
export type Deck = { name: string; cards: string[] }
type Box = {
  own: Record<string, number>
  // The best finish of each: 1 foil, 2 full art, 3 gold.
  foil: Record<string, number>
  // Whole sets, once paid for.
  sets: string[]
  // When each was first pulled.
  at: Record<string, number>
  decks: Deck[]
  using: number
  packs: number
  opened: number
  dry: number
  day: string
  counted: number
  beat: Record<string, number>
  played: number
}
const KEY = "madison-cards"
export const DEALT = "madison-dealt",
  SIZE = 20,
  PRICE = 400,
  EVERY = 500
const starter =
  `w.mallard w.mallard w.painted-turtle w.painted-turtle w.canada-goose f.x-lily-pad f.x-lily-pad g.gnome.rower w.gray-squirrel w.gray-squirrel w.white-tailed-deer w.wild-turkey g.gnome.forager t.curd t.curd f.x-battery f.x-sticky-note f.x-sticky-note f.scooter at.terrace`.split(
    " ",
  )
let box_: Box | null = null
const count = (list: readonly string[]) =>
  list.reduce<Record<string, number>>(
    (o, c) => ((o[c] = (o[c] ?? 0) + 1), o),
    {},
  )
export function box(): Box {
  if (box_) return box_
  const fresh: Box = {
    own: count(starter),
    foil: {},
    sets: [],
    at: {},
    decks: [{ name: "Starter", cards: starter }],
    using: 0,
    packs: 3,
    opened: 0,
    dry: 0,
    day: "",
    counted: purse().did.earned ?? 0,
    beat: {},
    played: 0,
  }
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    box_ = v && typeof v === "object" ? { ...fresh, ...v } : fresh
  } catch {
    box_ = fresh
  }
  // One free every day, and one for every so many curds earned at anything.
  const b = box_!
  if (b.day !== today()) {
    b.day = today()
    b.packs++
  }
  return b
}
export const keepBox = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(box_))
  } catch {}
  dispatchEvent(new Event(DEALT))
}
export function counted() {
  const b = box(),
    now = purse().did.earned ?? 0,
    n = Math.floor((now - b.counted) / EVERY)
  if (n < 1) return 0
  b.counted += n * EVERY
  const got = Math.min(n, 6)
  b.packs += got
  keepBox()
  return got
}
export function buyPack() {
  if (purse().curds < PRICE) return false
  spend(PRICE)
  box().packs++
  keepBox()
  return true
}
export const finishes = ["", "Foil", "Full art", "Gold"]
export const WHOLE = 2500
export type Pull = { id: string; foil: number; fresh: boolean; curds: number }
const spare = [0, 5, 10, 25, 90, 250]
const draw = (r: number, set: SetId) => {
  const pool = cards.filter((c) => c.rare === r && c.set === set)
  return pool[Math.floor(Math.random() * pool.length)]
}
// The odds, in full, because somebody will ask: four of 78% common, 20% uncommon and 2%
// rare, then one of 62% uncommon, 27% rare, 9% very rare and 2% legendary. Ten packs
// without either of the last two and the next has one. Any of them is foil 6% of the time,
// full art 1.6% and gold 0.4%.
export function tear(set: SetId = "one"): Pull[] {
  const b = box()
  if (b.packs < 1) return []
  b.packs--
  b.opened++
  const roll = Math.random(),
    last =
      b.dry >= 10
        ? roll < 0.8
          ? 4
          : 5
        : roll < 0.62
          ? 2
          : roll < 0.89
            ? 3
            : roll < 0.98
              ? 4
              : 5,
    rares = [0, 1, 2, 3].map(() => {
      const q = Math.random()
      return q < 0.78 ? 1 : q < 0.98 ? 2 : 3
    })
  b.dry = last > 3 ? 0 : b.dry + 1
  let back = 0
  const out = [...rares, last].map((r): Pull => {
    const c = draw(r, set),
      shine = Math.random(),
      foil = shine < 0.004 ? 3 : shine < 0.02 ? 2 : shine < 0.08 ? 1 : 0,
      p = give(c.id, foil)
    back += p.curds
    return p
  })
  if (!b.sets.includes(set) && inSet(set).every((c) => b.own[c.id])) {
    b.sets.push(set)
    earn("loose", WHOLE, "The whole set")
  }
  if (back) earn("loose", back, "Spare cards")
  keepBox()
  return out
}
export function give(id: string, foil = 0): Pull {
  const b = box(),
    had = b.own[id] ?? 0,
    shiny = foil > (b.foil[id] ?? 0)
  if (shiny) b.foil[id] = foil
  if (!had) b.at[id] = Date.now()
  // Two is all a deck can use. Any more are turned into curds.
  if (had < 2) b.own[id] = had + 1
  return {
    id,
    foil,
    fresh: !had,
    curds: had < 2 || shiny ? 0 : spare[cardOf(id).rare],
  }
}
export const legal = (d: readonly string[]) => {
  const n = count(d),
    own = box().own
  if (d.length !== SIZE) return `${d.length} of ${SIZE} cards`
  if (d.filter((c) => cardOf(c)?.kind === "who").length < 6)
    return "Needs at least 6 fighters"
  if (Object.keys(n).some((c) => n[c] > 2 || n[c] > (own[c] ?? 0)))
    return "More copies than you have"
  return ""
}
// A deck that makes sense, out of whatever is there: two sides at most, cheap things
// first, and something to do with the rest of the hand.
export function build(
  have: Record<string, number>,
  want?: Side[],
  top = 5,
): string[] {
  const worth = (c: Fighter) =>
      c.hp / 10 +
      Math.max(...c.moves.map((m) => (m.hit + m.fx.length * 12) / m.cost)) / 3 +
      c.rare * 2,
    mine = cards.filter((c) => have[c.id] && c.rare <= top),
    who_ = mine.filter((c): c is Fighter => c.kind === "who"),
    rank = sideIds
      .map((s) => ({
        s,
        v: who_
          .filter((c) => c.side === s)
          .flatMap(
            (c) => Array(Math.min(2, have[c.id])).fill(worth(c)) as number[],
          )
          .sort((a, b) => b - a)
          .slice(0, 6)
          .reduce((a, b) => a + b, 0),
      }))
      .sort((a, b) => b.v - a.v),
    use = want ?? rank.slice(0, 2).map((r) => r.s),
    out: string[] = [],
    add = (list: Card[], most: number) => {
      const until = out.length + most
      for (const c of list)
        for (let i = 0; i < Math.min(2, have[c.id]) && out.length < until; i++)
          out.push(c.id)
    }
  add(
    who_
      .filter((c) => use.includes(c.side))
      .sort((a, b) => worth(b) - worth(a)),
    11,
  )
  add(
    mine.filter((c) => c.kind === "place" && use.some((s) => c.fx.includes(s))),
    1,
  )
  add(
    mine.filter((c) => c.kind === "thing").sort((a, b) => b.rare - a.rare),
    8,
  )
  if (out.length < SIZE)
    add(
      who_
        .filter((c) => !out.includes(c.id))
        .sort((a, b) => worth(b) - worth(a)),
      SIZE - out.length,
    )
  if (out.length < SIZE)
    add(
      mine.filter((c) => !out.includes(c.id)),
      SIZE - out.length,
    )
  return out.slice(0, SIZE)
}
