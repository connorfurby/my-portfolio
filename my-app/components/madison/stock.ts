import type { SoundName } from "./sound"
import { decor, decorOf, isOut, putOut } from "./decor"
import { gliderOf, gliders, gotGlider, keepGlider, myGlider } from "./gliders"
import { moods } from "./moods"
import { keepPet, myPet, pets } from "./pets"
import { priceOf, prized } from "./prices"
import { buy, gift, owns, purse } from "./purse"
import {
  bodies,
  mine,
  options,
  wear,
  whole,
  type Look,
  type Part,
} from "./wardrobe"

// Everything there is to buy for yourself, in one list: what it is, what it
// costs today, and what happens once it's yours. Engines and blasters keep
// their own shops.
export type Aisle =
  | "fits"
  | "who"
  | "hat"
  | "face"
  | "back"
  | "hand"
  | "trail"
  | "pet"
  | "mood"
  | "glide"
  | "room"
export type Ware = {
  // What the purse remembers, like "hat:crown" or "pet:duck".
  id: string
  aisle: Aisle
  name: string
  line?: string
  price: number
  // The pieces of an outfit.
  parts?: string[]
  look?: Partial<Look>
}
export const aisles: { id: Aisle; name: string; line: string }[] = [
  {
    id: "fits",
    name: "Outfits",
    line: "Head to toe. You only pay for what you don’t have yet.",
  },
  {
    id: "pet",
    name: "Pets",
    line: "They follow you everywhere and sit when you stop.",
  },
  { id: "hat", name: "Hats", line: "People will say something." },
  { id: "face", name: "Faces", line: "Or most of one." },
  { id: "back", name: "Back", line: "For carrying things, or being seen to." },
  { id: "hand", name: "Hands", line: "Something to hold on the way." },
  { id: "trail", name: "Trails", line: "What you leave behind you." },
  {
    id: "mood",
    name: "Moves",
    line: "They’re under Moves on a walk. Some are catching.",
  },
  {
    id: "glide",
    name: "Gliders",
    line: "What you hang from after you jump off the 80.",
  },
  {
    id: "room",
    name: "Room",
    line: "For your room at Kronshage, and the pole outside it.",
  },
  { id: "who", name: "Be somebody else", line: "A whole new you." },
]
type Fit = { id: string; name: string; line: string; look: Partial<Look> }
export const fits: Fit[] = [
  {
    id: "angler",
    name: "Opening day",
    line: "Up at four. Caught nothing. Perfect.",
    look: {
      top: "vest",
      coat: 0xf9772f,
      trim: 0x2f7a5a,
      legs: "snow",
      pants: 0x2f7a5a,
      hat: "bucket",
      felt: 0xd8b48a,
      back: "rod",
      pack: 0x2f7a5a,
      face: "none",
      shoes: 0x8a5238,
    },
  },
  {
    id: "voyageur",
    name: "Voyageur",
    line: "Has portaged further than this for less.",
    look: {
      top: "flannel",
      coat: 0x2c4a8c,
      trim: 0xffc53a,
      pants: 0x8a5238,
      hat: "beret",
      felt: 0xc5203a,
      back: "canoe",
      pack: 0x3f8a5c,
      face: "scarf",
      shoes: 0x8a5238,
    },
  },
  {
    id: "scooper",
    name: "Scoop shift",
    line: "Two dips, one hat, no break until six.",
    look: {
      top: "suit",
      coat: 0xfff6ec,
      trim: 0xf58cb0,
      legs: "jeans",
      pants: 0xf58cb0,
      hat: "scoop",
      hand: "cone",
      face: "none",
      back: "none",
      shoes: 0xfff6ec,
    },
  },
  {
    id: "meadow",
    name: "First warm day",
    line: "It’s 48 degrees. Shorts weather.",
    look: {
      top: "tee",
      coat: 0x9fd8a8,
      trim: 0xfff6ec,
      legs: "skirt",
      pants: 0xf58cb0,
      hat: "flowers",
      back: "butterfly",
      pack: 0x8f6bd8,
      trail: "petals",
      face: "none",
      shoes: 0xfff6ec,
    },
  },
  {
    id: "buccaneer",
    name: "Terror of Monona",
    line: "The other lake speaks of nothing else.",
    look: {
      top: "coat",
      coat: 0x2a2440,
      trim: 0xffc53a,
      legs: "jeans",
      pants: 0xc5203a,
      hat: "pirate",
      face: "patch",
      back: "paddles",
      pack: 0xc5203a,
      hand: "lantern",
      shoes: 0x1a1433,
    },
  },
  {
    id: "reef",
    name: "Lake bottom",
    line: "Nobody goes that deep on purpose.",
    look: {
      top: "vest",
      coat: 0x7addd6,
      trim: 0xffc53a,
      legs: "shorts",
      pants: 0x2c4a8c,
      hat: "none",
      face: "snorkel",
      back: "shell",
      trail: "bubbles",
      shoes: 0xffc53a,
    },
  },
  {
    id: "pep",
    name: "Front row",
    line: "Has not sat down since September.",
    look: {
      top: "sweater",
      coat: 0xc5203a,
      trim: 0xfff6ec,
      legs: "skirt",
      pants: 0xfff6ec,
      hat: "none",
      face: "stars",
      hand: "pom",
      trail: "confetti",
      back: "none",
      shoes: 0xfff6ec,
    },
  },
  {
    id: "signal",
    name: "Good signal",
    line: "Picks up nine stations and one toaster.",
    look: {
      top: "puffer",
      coat: 0xb0a8be,
      trim: 0x54b86a,
      pants: 0x2a2440,
      hat: "dish",
      face: "goggles",
      trail: "code",
      back: "jet",
      pack: 0x54b86a,
      shoes: 0x54b86a,
    },
  },
]
const racks: Aisle[] = ["hat", "face", "back", "hand", "trail"]
// Whatever in an outfit isn't theirs yet.
const missing = (look: Partial<Look>) =>
  racks
    .map((k) => [k, look[k as Part]] as const)
    .filter(([k, v]) => !!v && priceOf(k as Part, v as string) > 0)
    .map(([k, v]) => k + ":" + v)
const costOf = (id: string) => {
  const [k, v] = id.split(":")
  return priceOf(k as Part | "who", v)
}
export const stock = (): Ware[] => [
  ...fits.map((f): Ware => {
    const parts = missing(f.look),
      left = parts.filter((p) => !owns(p))
    return {
      id: "fit:" + f.id,
      aisle: "fits",
      name: f.name,
      line: f.line,
      look: f.look,
      parts,
      // A quarter off for taking the lot.
      price: Math.max(
        40,
        Math.round((left.reduce((n, p) => n + costOf(p), 0) * 0.75) / 10) * 10,
      ),
    }
  }),
  ...pets
    .filter((p) => p.price > 0 || owns("pet:" + p.id))
    .map((p): Ware => ({
      id: "pet:" + p.id,
      aisle: "pet",
      name: p.name,
      line: p.line,
      price: p.price,
    })),
  ...racks.flatMap((k) =>
    options[k as Part]
      .filter((o) => {
        const id = k + ":" + o.id
        return priceOf(k as Part, o.id) > 0 || (prized[id] && owns(id))
      })
      .map((o): Ware => ({
        id: k + ":" + o.id,
        aisle: k,
        name: o.name,
        price: priceOf(k as Part, o.id),
      })),
  ),
  ...moods
    .filter((m) => m.price > 0)
    .map((m): Ware => ({
      id: "mood:" + m.id,
      aisle: "mood",
      name: m.name,
      line: m.line,
      price: m.price,
    })),
  ...gliders
    .filter((g) => g.price > 0 || (g.need && gotGlider(g)))
    .map((g): Ware => ({
      id: "glide:" + g.id,
      aisle: "glide",
      name: g.name,
      line: g.line,
      price: g.price,
    })),
  ...decor.map((d): Ware => ({
    id: "decor:" + d.id,
    aisle: "room",
    name: d.name,
    line: d.line,
    price: d.price,
  })),
  ...bodies
    .filter((b) => priceOf("who", b.id) > 0)
    .map((b): Ware => ({
      id: "who:" + b.id,
      aisle: "who",
      name: b.name,
      price: priceOf("who", b.id),
    })),
]
// -------------------------------------------------------------- today's shelf
const dayNo = () =>
  Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5)
export const DEAL = 0.35
// Six things, a different six tomorrow, the same for everybody. The first two
// are marked down. At most one of any kind in the first four.
export function shelfToday(all: Ware[], day = dayNo()): string[] {
  const pool = all
    .filter((w) => w.price >= 80 && !w.id.startsWith("fit:"))
    .map((w) => w.id)
  let seed = (day * 7919 + 13) % 233280
  const next = () => (seed = (seed * 9301 + 49297) % 233280) / 233280,
    out: string[] = []
  for (let i = 0; i < 200 && out.length < 6; i++) {
    const id = pool[Math.floor(next() * pool.length)],
      kind = id.split(":")[0]
    if (out.includes(id)) continue
    if (out.length < 4 && out.some((o) => o.startsWith(kind + ":"))) continue
    out.push(id)
  }
  return out
}
// What it costs today.
export const askOf = (w: Ware, shelf: string[]) =>
  shelf.indexOf(w.id) === 0 || shelf.indexOf(w.id) === 1
    ? Math.round((w.price * (1 - DEAL)) / 5) * 5
    : w.price
// How long until there's a new one, in words.
export const untilNew = () => {
  const d = new Date(),
    m = 1440 - (d.getHours() * 60 + d.getMinutes()),
    h = Math.floor(m / 60)
  return h > 1 ? `${h} hours` : h ? "an hour" : `${m} minutes`
}
// ------------------------------------------------------------- having it on
const split = (id: string) => {
  const i = id.indexOf(":")
  return [id.slice(0, i), id.slice(i + 1)]
}
export const has = (w: Ware) =>
  w.aisle === "glide" ? gotGlider(gliderOf(split(w.id)[1])) : owns(w.id)
export function isOn(w: Ware): boolean {
  const [k, v] = split(w.id),
    look = mine()
  if (k === "pet") return myPet() === v
  if (k === "decor") return isOut(decorOf(v)!)
  if (k === "glide") return myGlider().id === v
  if (k === "mood") return false
  if (k === "fit")
    return Object.entries(w.look!).every(
      ([p, q]) => look[p as keyof Look] === q,
    )
  return look[k as keyof Look] === v
}
// The look somebody would have with it on.
export function tried(w: Ware, look: Look): Look {
  const [k, v] = split(w.id)
  if (k === "fit")
    return whole({
      ...w.look,
      skin: look.skin,
      hair: look.hair,
      hairs: look.hairs,
    })
  return { ...look, ...(k === "who" ? {} : { who: look.who }), [k]: v }
}
export function use(w: Ware, on = true) {
  const [k, v] = split(w.id)
  if (k === "pet") return keepPet(on ? v : "")
  if (k === "decor") return putOut(decorOf(v)!, on)
  if (k === "glide") return keepGlider(on ? v : "canopy")
  if (k === "mood") return
  const look = mine()
  if (on) return wear(tried(w, look))
  if (k === "fit")
    return wear(whole({ skin: look.skin, hair: look.hair, hairs: look.hairs }))
  wear({ ...look, [k]: k === "who" ? "person" : "none" })
}
export function take(w: Ware, price: number): boolean {
  if (!buy(w.id, price)) return false
  w.parts?.forEach(gift)
  use(w)
  return true
}
export const short = (price: number) => Math.max(0, price - purse().curds)
export const voice = (w: Ware): SoundName =>
  w.aisle === "pet"
    ? (pets.find((p) => "pet:" + p.id === w.id)?.sound ?? "coin")
    : "coin"
