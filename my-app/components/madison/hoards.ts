import { baits, catches, fish, heft, likes, model } from "./angling"
import { bitsFor, hint } from "./creatures"
import type { Bit } from "./engine"
import { entry, everyone, goals, marks as ranks, tier } from "./fieldbook"
import { foes, type Foe } from "./invaders"
import { life } from "./lakelife"
import { from } from "./shoals"
import { families, familyName, familyOf } from "./strays"
import { lakeLog } from "./tackle"
import {
  bitsOf,
  kept,
  shelves,
  treasures,
  rares as finest,
  type Prize,
} from "./treasures"
import { pages, rares, sets, tame, wild } from "./wildbook"

// Everything there is to collect, brought to one shape so one screen can show it
// all. A new collection is one more entry in `hoards`.
export type Piece = {
  id: string
  name: string
  set: string
  // How hard it is to come by: 1 common to 5 once in a lifetime.
  rare: number
  got: boolean
  // When, if anybody wrote it down.
  at?: number
  line: string
  // Where to look, while it's still missing.
  hint: string
  // Short facts under the line, once it's theirs.
  tags?: string[]
  stars?: number
  gold?: boolean
  // Can come along on walks.
  pal?: string
  bits(): Bit[]
}
export type Set_ = {
  id: string
  name: string
  ink: string
  deep: string
  prizes?: Prize[]
}
export type Hoard = {
  id: string
  name: string
  line: string
  ink: string
  deep: string
  sets: Set_[]
  // How somebody comes by one, and the button that takes them to do it.
  verb: string
  go: { label: string; to: string }
  pieces(): Piece[]
}
export const rarity: { name: string; ink: string }[] = rares.map((r) => ({
  name: r.name || "Common",
  ink: r.ink || "#cfc8de",
}))
const say = (n: number) => n.toLocaleString("en-US")
const waters = [
    { id: "l", name: "Our lakes", ink: "#6ac8ff", deep: "#1c3f6e" },
    { id: "c", name: "Creeks", ink: "#8fe07a", deep: "#27502c" },
    { id: "r", name: "Big rivers", ink: "#e8b86a", deep: "#5a3f22" },
    { id: "g", name: "Great Lakes", ink: "#9fb0ff", deep: "#2c3470" },
    { id: "x", name: "Nowhere on record", ink: "#ff8ad0", deep: "#5c2250" },
    { id: "o", name: "Not fish", ink: "#7ff0d0", deep: "#1c5048" },
  ],
  reach = (far: [number, number]) =>
    far[1] <= 22
      ? "close to shore"
      : far[0] >= 24
        ? "a long cast out, or from a boat"
        : "anywhere you can reach",
  tones = ["#7ce0a0", "#7ab8ff", "#ffb070", "#ff9ad0", "#ffd04a", "#c8a0ff"]
const swimmers = (): Piece[] => {
  const caught = catches(),
    seen = lakeLog().life
  return [
    ...fish.map((f): Piece => {
      const eats = baits.filter((b) => likes(b.id, f)).map((b) => b.name),
        home = f.home ?? "l"
      return {
        id: f.id,
        name: f.name,
        set: home,
        rare:
          home === "x"
            ? 5
            : f.often > 5
              ? 1
              : f.often > 2
                ? 2
                : f.often > 0.8
                  ? 3
                  : 4,
        got: !!caught[f.id],
        line: f.said,
        tags: [
          "Best " + heft(caught[f.id] ?? 0),
          home === "x"
            ? "From nobody knows where"
            : home === "l"
              ? "Lives here"
              : "Visiting from " + from[home],
        ],
        hint: `Bait: ${(eats[0] ?? "anything").toLowerCase()}. Cast ${reach(f.far)}${
          f.when === "n"
            ? ", after dark"
            : f.when === "w"
              ? ", while it’s snowing"
              : ""
        }.`,
        bits: () => model(f),
      }
    }),
    ...life.map((l): Piece => ({
      id: l.id,
      name: l.name,
      set: "o",
      rare: 2,
      got: !!seen[l.id],
      line: l.said,
      tags: [seen[l.id] > 1 ? `Seen ${seen[l.id]} times` : "Seen once"],
      hint: `Dive for this one, in water ${Math.round(l.deep[0] * 3.3)} to ${Math.round(l.deep[1] * 3.3)} feet deep.`,
      bits: () => l.bits,
    })),
  ]
}
const habits: Record<string, string> = {
  pop: "Goes off when beaten",
  blink: "Skips forward",
  mend: "Heals if left alone",
  slick: "Leaves slippery ground",
  grow: "Keeps growing",
  split: "Breaks into more",
  faint: "Hard to see",
  thorns: "Hurts to be near",
  panic: "Faster when hurt",
  steal: "Takes your scrap",
  carry: "Brings more along",
  cheer: "Speeds up the others",
  jam: "Turns off turrets",
}
const visitor = (k: Foe): Piece => {
  const f = foes[k],
    e = entry(k),
    t = tier(k),
    next = goals(k)[t],
    own = familyOf[k]
  return {
    id: k,
    name: f.name,
    set: f.boss
      ? "boss"
      : own && families.includes(own)
        ? own
        : f.only
          ? "rare"
          : "first",
    rare: f.boss ? 4 : f.only ? 3 : f.from > 40 ? 4 : f.from > 12 ? 2 : 1,
    got: !!(e.n || e.met),
    line: `${f.role}. ${e.n ? f.tell + "." : ""}`,
    stars: undefined,
    tags: [
      `${say(e.n)} zapped`,
      ...(t ? [ranks[t - 1]] : []),
      ...(next ? [`${ranks[t]} at ${say(next)}`] : []),
      `Health ${f.hp}`,
      ...(f.weak ? ["Has a soft spot"] : []),
      ...(f.plate ? ["Armored in front"] : []),
      ...(f.habit ? [habits[f.habit]] : []),
    ],
    hint:
      f.only === "night"
        ? "Only comes out after dark."
        : f.only === "snow"
          ? "Only comes in the snow."
          : f.boss
            ? "Something big. It leads a wave somewhere."
            : f.from > 40
              ? "Rare. Keep going past wave 40."
              : `Turns up from around wave ${f.from}.`,
    bits: () => f.limbs.flatMap((l) => l.bits),
  }
}
export const hoards: Hoard[] = [
  {
    id: "wild",
    name: "Wildlife",
    line: "Everybody with feathers, fur, scales or too many legs",
    ink: "#8fe07a",
    deep: "#234a2c",
    sets,
    verb: "met",
    go: { label: "Go out and look", to: "roam" },
    pieces: () =>
      wild.map((b): Piece => {
        const p = pages()[b.id]
        return {
          id: b.id,
          name: b.name,
          set: b.set,
          rare: b.rare,
          got: !!p,
          at: p?.at,
          line: b.line,
          hint: hint(b),
          stars: p?.best ?? 0,
          gold: !!p?.gold,
          tags: p
            ? [
                `${p.n} ${p.n === 1 ? "picture" : "pictures"}`,
                ...(p.gold ? ["Met a golden one"] : []),
                ...(tame(b.id) ? [] : ["Three stars and it’ll walk with you"]),
              ]
            : [],
          pal: tame(b.id) ? "wild:" + b.id : undefined,
          bits: () => bitsFor(b),
        }
      }),
  },
  {
    id: "fish",
    name: "Fish",
    line: "Cast from any shore, pier or boat",
    ink: "#6ac8ff",
    deep: "#1a3a68",
    sets: waters,
    verb: "caught",
    go: { label: "Go fishing", to: "craft:angle" },
    pieces: swimmers,
  },
  {
    id: "visitors",
    name: "Visitors",
    line: "Everyone who has landed so far",
    ink: "#7ce0a0",
    deep: "#1c4a3c",
    sets: [
      { id: "first", name: "First to land", ink: "#7ce0a0", deep: "#1c4a3c" },
      { id: "rare", name: "Night and snow", ink: "#8fa8ff", deep: "#28306a" },
      { id: "boss", name: "Bosses", ink: "#ff8a7a", deep: "#5e2430" },
      ...families.map((f, i) => ({
        id: f,
        name: familyName[f],
        ink: tones[i % tones.length],
        deep: [
          "#1c4a3c",
          "#24356e",
          "#5e3426",
          "#5a2856",
          "#5a4420",
          "#3e2a6a",
        ][i % 6],
      })),
    ],
    verb: "met",
    go: { label: "Go and defend something", to: "defend" },
    pieces: () => everyone.map(visitor),
  },
  {
    id: "museum",
    name: "Lost and found",
    line: "Buried, sunk, dropped and left on rooftops",
    ink: "#f3d6a0",
    deep: "#553c1c",
    sets: shelves,
    verb: "found",
    go: { label: "Walk through the museum", to: "roam:at-cabinet" },
    pieces: () => {
      const got = kept().got
      return treasures.map((t): Piece => ({
        id: t.id,
        name: t.name,
        set: t.set,
        rare: [1, 2, 3, 5][t.rare],
        got: !!got[t.id],
        at: got[t.id],
        line: t.fact,
        hint: t.hint + ". It turns in place and gives off a little light.",
        tags: [t.near, finest[t.rare].name],
        bits: () => bitsOf(t.id),
      }))
    },
  },
]
