import type { Bit, Limb } from "./engine"
import { bucky, goose, rover, turkey } from "./figures"
import {
  backThird,
  faceThird,
  finery,
  hairMore,
  handThird,
  hatThird,
  legMore,
  topMore,
} from "./finery"
import { isSuit, suits } from "./suits"
import { backMore, faceMore, handMore, hatMore, more } from "./trims"

// Everything somebody can wear. A look is a handful of short words and colours,
// kept in this browser and worn in every mode.
export type Look = {
  who: Body
  skin: number
  hair: string
  hairs: number
  top: string
  coat: number
  trim: number
  legs: string
  pants: number
  shoes: number
  hat: string
  felt: number
  face: string
  back: string
  pack: number
  hand: string
  trail: string
}
export type Body =
  | "person"
  | "bucky"
  | "goose"
  | "rover"
  | "turkey"
  | "golden"
  | "snowman"
  | "robot"
  | "dino"
  | "cow"
  | "astronaut"
  | "knight"
  | "skeleton"
  | "wedge"
  | "yeti"
  | "diver"
  | "ninja"
  | "bee"
  | "ghost"
  | "champ"
type Choice = { id: string; name: string }
const list = (s: string): Choice[] =>
  s.split(",").map((v) => {
    const [id, name] = v.split(":")
    return { id, name }
  })
export const bodies = list(
  "person:Person,bucky:Bucky,goose:Goose,rover:Lunch rover,turkey:Turkey,snowman:Snowman,robot:Robot,golden:Golden Bucky,dino:Dinosaur,cow:Dairy cow,astronaut:Astronaut,knight:Knight,skeleton:Skeleton,wedge:Cheese wedge,yeti:Yeti,diver:Deep-sea diver,ninja:Ninja,bee:Honeybee,ghost:Science Hall ghost,champ:The champion",
) as { id: Body; name: string }[]
export const options = {
  hair: list(
    "short:Short,long:Long,bun:Bun,curls:Curls,ponytail:Ponytail,mohawk:Mohawk,buzz:Buzz cut" +
      finery.hair,
  ),
  top: list(
    "coat:Coat,hoodie:Hoodie,jersey:Jersey,puffer:Puffer,flannel:Flannel,sweater:Striped sweater,tee:T-shirt,suit:Suit,vest:Life vest" +
      finery.top,
  ),
  legs: list(
    "jeans:Pants,shorts:Shorts,overalls:Striped overalls,skirt:Skirt,snow:Snow pants" +
      finery.legs,
  ),
  hat: list(
    "none:None,beanie:Beanie,cap:Cap,backward:Backward cap,cheese:Cheesehead,grad:Grad cap,cowboy:Cowboy hat,hardhat:Hard hat,ears:Badger ears,crown:Crown,santa:Santa hat,phones:Headphones,helmet:Bike helmet,propeller:Propeller,viking:Viking,wizard:Wizard,halo:Halo,chef:Chef" +
      more.hat +
      finery.hat,
  ),
  face: list(
    "none:None,glasses:Glasses,shades:Sunglasses,goggles:Ski goggles,beard:Beard,mustache:Mustache,paint:Game day paint,mask:Goalie mask" +
      more.face +
      finery.face,
  ),
  back: list(
    "none:None,pack:Backpack,cape:Cape,flag:W flag,guitar:Guitar,skis:Skis,wings:Wings,jet:Jetpack,tuba:Tuba,chair:Terrace chair,curd:Curd sack,balloon:Balloon" +
      more.back +
      finery.back,
  ),
  hand: list(
    "none:Nothing,coffee:Coffee,finger:Foam finger,book:Book,curds:Cheese curds,brolly:Umbrella,phone:Phone,lantern:Lantern" +
      more.hand +
      finery.hand,
  ),
  trail: list(
    "none:None,snow:Snow,leaves:Leaves,sparks:Sparks,hearts:Hearts,confetti:Confetti,bubbles:Bubbles,curds:Cheese curds,stars:Stars" +
      more.trail +
      finery.trail,
  ),
}
export type Part = keyof typeof options
export const dyes = [
  0xc5203a, 0x8a1428, 0xf9772f, 0xffc53a, 0x54b86a, 0x2f7a5a, 0x7addd6,
  0x4a90e2, 0x2c4a8c, 0x6a5ac0, 0x8c4876, 0xf58cb0, 0xfff6ec, 0xb0a8be,
  0x6a6480, 0x2a2440, 0x8a5238, 0xd8b48a, 0xff5fa2, 0xa8e05a, 0x1fb8c8,
  0x5a2a6a, 0x3a5a3a, 0xe8d8ff, 0x101018, 0xffe9a0,
]
export const skins = [
  0xffd6b4, 0xffbe96, 0xe29e74, 0xc07e58, 0xa0664c, 0x6e443a, 0x4e2e28,
  0xf6e4d4, 0x7fc0a8, 0x8fa8ff,
]
export const dyesHair = [
  0x2e2034, 0x6c423a, 0xa65034, 0xdaaa6e, 0xf2e0b0, 0xb0a8be, 0xc5203a,
  0x4a90e2, 0xf58cb0, 0x54b86a, 0x8f6bd8, 0xf9772f, 0xffffff, 0x1fb8c8,
]
const base: Look = {
  who: "person",
  skin: 0xe29e74,
  hair: "short",
  hairs: 0x2e2034,
  top: "jersey",
  coat: 0xc5203a,
  trim: 0xfff6ec,
  legs: "jeans",
  pants: 0x282242,
  shoes: 0x1a1433,
  hat: "beanie",
  felt: 0xc5203a,
  face: "none",
  back: "none",
  pack: 0x3a4a8a,
  hand: "none",
  trail: "none",
}

// Whole outfits. `need` says what earns it: stray chairs, passport stamps or
// medals, and how many.
export type Outfit = {
  id: string
  name: string
  need?: ["chairs" | "stamps" | "medals", number]
  look: Partial<Look>
}
export const wardrobe: Outfit[] = [
  { id: "gameday", name: "Game day", look: {} },
  {
    id: "class",
    name: "Late for class",
    look: {
      top: "hoodie",
      coat: 0x6a6480,
      trim: 0x2a2440,
      hat: "phones",
      felt: 0x2a2440,
      back: "pack",
      hand: "coffee",
      hair: "curls",
      hairs: 0x6c423a,
    },
  },
  {
    id: "stripes",
    name: "Student section",
    look: {
      top: "tee",
      coat: 0xfff6ec,
      trim: 0xc5203a,
      legs: "overalls",
      pants: 0xc5203a,
      face: "paint",
      hand: "finger",
      hat: "none",
      hair: "short",
      hairs: 0xdaaa6e,
    },
  },
  {
    id: "cheese",
    name: "Cheesehead",
    look: {
      top: "sweater",
      coat: 0x2f7a5a,
      trim: 0xffc53a,
      hat: "cheese",
      hand: "curds",
      face: "beard",
      hairs: 0xa65034,
    },
  },
  {
    id: "terrace",
    name: "Terrace summer",
    need: ["chairs", 1],
    look: {
      top: "tee",
      coat: 0xffc53a,
      trim: 0xf9772f,
      legs: "shorts",
      pants: 0x54b86a,
      face: "shades",
      hat: "backward",
      felt: 0x54b86a,
      back: "chair",
      pack: 0xffc53a,
    },
  },
  {
    id: "finals",
    name: "Finals week",
    need: ["chairs", 3],
    look: {
      top: "hoodie",
      coat: 0x6a6480,
      trim: 0x4a4460,
      pants: 0x8a84a0,
      hat: "none",
      hair: "bun",
      face: "glasses",
      back: "pack",
      hand: "book",
    },
  },
  {
    id: "plunge",
    name: "Polar plunge",
    need: ["chairs", 5],
    look: {
      top: "vest",
      coat: 0xf9772f,
      trim: 0xffc53a,
      legs: "shorts",
      pants: 0x4a90e2,
      hat: "beanie",
      felt: 0x7addd6,
      face: "goggles",
      trail: "snow",
    },
  },
  {
    id: "band",
    name: "Marching band",
    need: ["chairs", 7],
    look: {
      top: "suit",
      coat: 0xc5203a,
      trim: 0xfff6ec,
      pants: 0x2a2440,
      hat: "grad",
      felt: 0xfff6ec,
      back: "tuba",
      pack: 0xffc53a,
    },
  },
  {
    id: "golden",
    name: "Golden Bucky",
    need: ["chairs", 12],
    look: { who: "golden", trail: "sparks" },
  },
  {
    id: "lumber",
    name: "Paul Bunyan",
    need: ["stamps", 3],
    look: {
      top: "flannel",
      coat: 0xc5203a,
      trim: 0x2a2440,
      pants: 0x2c4a8c,
      shoes: 0x8a5238,
      face: "beard",
      hairs: 0x6c423a,
      hat: "beanie",
      felt: 0x2c4a8c,
      trail: "leaves",
    },
  },
  {
    id: "ski",
    name: "First tracks",
    need: ["stamps", 6],
    look: {
      top: "puffer",
      coat: 0x4a90e2,
      trim: 0x7addd6,
      legs: "snow",
      pants: 0xffc53a,
      hat: "helmet",
      felt: 0xfff6ec,
      face: "goggles",
      back: "skis",
      pack: 0xc5203a,
      trail: "snow",
    },
  },
  {
    id: "grad",
    name: "Commencement",
    need: ["stamps", 10],
    look: {
      top: "suit",
      coat: 0x2a2440,
      trim: 0xc5203a,
      legs: "skirt",
      pants: 0x2a2440,
      hat: "grad",
      felt: 0x2a2440,
      hand: "book",
      trail: "confetti",
    },
  },
  {
    id: "hero",
    name: "Caped Badger",
    need: ["stamps", 16],
    look: {
      top: "tee",
      coat: 0xc5203a,
      trim: 0xffc53a,
      pants: 0x2a2440,
      hat: "ears",
      felt: 0x4a3230,
      back: "cape",
      pack: 0xfff6ec,
      face: "mask",
    },
  },
  {
    id: "racer",
    name: "Moped racer",
    need: ["medals", 1],
    look: {
      top: "puffer",
      coat: 0x2a2440,
      trim: 0xf9772f,
      hat: "helmet",
      felt: 0xf9772f,
      face: "shades",
    },
  },
  {
    id: "flyer",
    name: "Flyover",
    need: ["medals", 3],
    look: {
      top: "vest",
      coat: 0x2f7a5a,
      trim: 0xd8b48a,
      hat: "helmet",
      felt: 0x2f7a5a,
      face: "goggles",
      back: "jet",
      pack: 0xb0a8be,
      trail: "sparks",
    },
  },
  {
    id: "royal",
    name: "Homecoming",
    need: ["medals", 6],
    look: {
      top: "suit",
      coat: 0x6a5ac0,
      trim: 0xffc53a,
      pants: 0x2a2440,
      hat: "crown",
      felt: 0xffc53a,
      back: "cape",
      pack: 0xc5203a,
      trail: "confetti",
    },
  },
]
export const whole = (p: Partial<Look>): Look => ({ ...base, ...p })

const KEY = "madison-look-2"
export const EVENT = "madison-dressed"
export function mine(): Look {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (v && typeof v === "object") return whole(v)
    // Before there was a wardrobe it was one of five.
    const who = Number(localStorage.getItem("madison-look")) || 0
    if (bodies[who]) return whole({ who: bodies[who].id })
  } catch {}
  return whole({})
}
export function wear(look: Look) {
  try {
    localStorage.setItem(KEY, JSON.stringify(look))
  } catch {}
  dispatchEvent(new Event(EVENT))
}
const HUNG = "madison-hangers"
export function hangers(): (Look | null)[] {
  try {
    const v = JSON.parse(localStorage.getItem(HUNG) ?? "[]")
    if (Array.isArray(v))
      return [0, 1, 2, 3, 4, 5].map((i) => (v[i] ? whole(v[i]) : null))
  } catch {}
  return [null, null, null, null, null, null]
}
export function hang(i: number, look: Look) {
  const all = hangers()
  all[i] = look
  try {
    localStorage.setItem(HUNG, JSON.stringify(all))
  } catch {}
  return all
}
// Which of the five shapes other visitors see. See looks in town.ts.
export const shapeOf = (l: Look) =>
  Math.max(0, ["person", "bucky", "goose", "rover", "turkey"].indexOf(l.who))

// ------------------------------------------------------------------- sewing
const ink = 0x1a1433,
  white = 0xfff6ec,
  gold = 0xffc53a
const shade = (c: number, k: number) =>
  (Math.min(255, ((c >> 16) & 255) * k) << 16) |
  (Math.min(255, ((c >> 8) & 255) * k) << 8) |
  Math.min(255, (c & 255) * k)
// Feet on the ground, facing along +z, right hand on the -x side. Pieces in
// order: body, head, right arm, left arm, right leg, left leg.
export function dressed(l: Look): Limb[] {
  if (l.who === "bucky") return withTrim(bucky, l)
  if (l.who === "goose") return goose
  if (l.who === "rover") return rover
  if (l.who === "turkey") return turkey
  if (l.who === "golden")
    return bucky.map((b) => ({
      at: b.at,
      bits: b.bits.map((v): Bit => {
        const c = [...v] as unknown as Bit
        c[6] = c[6] === ink ? 0x7a4a10 : c[6] === white ? 0xfff0b8 : gold
        c[7] = 0.35
        return c
      }),
    }))
  if (l.who === "snowman") return withTrim(snowman, l)
  if (l.who === "robot") return withTrim(robot(l), l)
  if (isSuit(l.who)) {
    const suit = suits[l.who](l)
    // Nothing sits on top of a dinosaur or a wedge, but they can carry things.
    return withTrim(
      suit,
      /dino|wedge|astronaut|diver|bee|champ|ninja/.test(l.who)
        ? { ...l, hat: "none", face: "none" }
        : { ...l, face: "none" },
    )
  }
  const head: Bit[] = [
    [0, 1.86, 0, 0.72, 0.66, 0.66, l.skin],
    [-0.17, 2.12, 0.34, 0.12, 0.16, 0.03, ink],
    [0.17, 2.12, 0.34, 0.12, 0.16, 0.03, ink],
    [0, 1.98, 0.34, 0.2, 0.05, 0.03, 0x8a3a3a],
  ]
  // Hair, less of it under a hat.
  const under = !/^(none|phones|ears|flowers|antlers|visor)$/.test(l.hat),
    h = l.hairs
  if (l.hair !== "mohawk" && l.hair !== "buzz") {
    head.push(
      [0, 1.98, -0.3, 0.78, 0.56, 0.2, h],
      [-0.36, 2.04, -0.08, 0.1, 0.5, 0.42, h],
      [0.36, 2.04, -0.08, 0.1, 0.5, 0.42, h],
    )
    if (!under)
      head.push(
        [0, 2.46, -0.03, 0.8, 0.2, 0.76, h],
        [0.12, 2.42, 0.3, 0.5, 0.14, 0.12, h],
      )
  }
  if (l.hair === "buzz" && !under)
    head.push([0, 2.48, -0.03, 0.74, 0.08, 0.68, shade(h, 0.9)])
  if (l.hair === "mohawk" && !under)
    for (let i = 0; i < 5; i++)
      head.push([
        0,
        2.48,
        0.26 - i * 0.15,
        0.16,
        0.42 - Math.abs(i - 1.5) * 0.07,
        0.15,
        h,
      ])
  if (l.hair === "long") head.push([0, 1.46, -0.32, 0.72, 0.7, 0.15, h])
  if (l.hair === "ponytail")
    head.push(
      [0, 2.2, -0.46, 0.22, 0.22, 0.2, shade(l.coat, 1)],
      [0, 1.6, -0.52, 0.24, 0.66, 0.18, h],
    )
  if (l.hair === "bun" && !under)
    head.push([0, 2.64, -0.16, 0.36, 0.3, 0.36, h])
  if (l.hair === "curls")
    for (const [x, y, z] of [
      [-0.42, 2.1, 0.1],
      [0.42, 2.1, 0.1],
      [-0.4, 1.9, -0.2],
      [0.4, 1.9, -0.2],
      [-0.24, 2.0, -0.42],
      [0.24, 2.0, -0.42],
      ...(under
        ? []
        : [
            [-0.24, 2.56, 0.12],
            [0.22, 2.6, 0.06],
            [0, 2.62, -0.22],
          ]),
    ])
      head.push([x, y, z, 0.28, 0.28, 0.28, shade(h, 1.12)])
  head.push(...hairMore(l, under))
  head.push(...faceBits(l), ...hatBits(l))

  const body: Bit[] = [
    [0, 0.86, 0, 0.8, 0.98, 0.48, l.coat],
    [0, 0.84, 0, 0.84, 0.1, 0.52, ink],
  ]
  let sleeve = l.coat,
    cuff = l.trim,
    fat = 0
  const W = (y: number, c: number) =>
    body.push(
      [-0.2, y, 0.25, 0.1, 0.32, 0.03, c],
      [0.2, y, 0.25, 0.1, 0.32, 0.03, c],
      [-0.1, y - 0.08, 0.25, 0.1, 0.1, 0.03, c],
      [0.1, y - 0.08, 0.25, 0.1, 0.1, 0.03, c],
      [0, y, 0.25, 0.1, 0.2, 0.03, c],
    )
  if (l.top === "jersey") {
    body.push([0, 1.5, 0, 0.83, 0.12, 0.51, l.trim])
    W(1.1, l.trim)
  } else if (l.top === "coat")
    body.push(
      [0, 1.5, 0, 0.83, 0.16, 0.51, l.trim],
      [0, 0.92, 0.25, 0.05, 0.6, 0.02, l.trim],
      ...[1, 1.2, 1.4].map((y): Bit => [0.1, y, 0.26, 0.07, 0.07, 0.03, ink]),
    )
  else if (l.top === "hoodie")
    body.push(
      [0, 1.62, -0.2, 0.66, 0.34, 0.3, shade(l.coat, 0.85)],
      [0, 0.98, 0.25, 0.5, 0.22, 0.04, shade(l.coat, 0.85)],
      [-0.1, 1.34, 0.26, 0.04, 0.32, 0.02, l.trim],
      [0.1, 1.34, 0.26, 0.04, 0.32, 0.02, l.trim],
    )
  else if (l.top === "puffer") {
    fat = 0.08
    for (let i = 0; i < 4; i++)
      body.push([
        0,
        0.9 + i * 0.24,
        0,
        0.94,
        0.2,
        0.62,
        i % 2 ? shade(l.coat, 1.12) : l.coat,
      ])
    body.push([0, 1.8, 0, 0.6, 0.12, 0.56, l.trim])
  } else if (l.top === "flannel") {
    for (const y of [1, 1.26, 1.52])
      body.push([0, y, 0, 0.81, 0.07, 0.49, l.trim])
    for (const x of [-0.24, 0.04, 0.3])
      body.push([x, 0.96, 0, 0.06, 0.88, 0.5, shade(l.trim, 1.4)])
  } else if (l.top === "sweater") {
    for (const y of [0.98, 1.22, 1.46])
      body.push([0, y, 0, 0.82, 0.12, 0.5, l.trim])
  } else if (l.top === "tee") {
    body.push([0, 1.2, 0.25, 0.32, 0.32, 0.02, l.trim])
    sleeve = l.skin
    cuff = l.skin
  } else if (l.top === "suit")
    body.push(
      [0, 1.2, 0.25, 0.26, 0.62, 0.02, white],
      [0, 1.1, 0.27, 0.1, 0.62, 0.02, l.trim],
      [-0.2, 1.3, 0.26, 0.12, 0.5, 0.03, shade(l.coat, 0.8)],
      [0.2, 1.3, 0.26, 0.12, 0.5, 0.03, shade(l.coat, 0.8)],
      ...(l.trim === white
        ? [1.02, 1.24, 1.46].map((y): Bit => [
            0,
            y,
            0.28,
            0.5,
            0.06,
            0.02,
            gold,
          ])
        : []),
    )
  else if (l.top === "vest") {
    body.push(
      [0, 0.96, 0, 0.92, 0.82, 0.6, l.coat],
      [0, 1.06, 0, 0.94, 0.08, 0.62, l.trim],
      [0, 1.36, 0, 0.94, 0.08, 0.62, l.trim],
      [0, 0.96, 0.31, 0.06, 0.82, 0.02, ink],
    )
    sleeve = l.skin
    cuff = l.skin
  }
  const top_ = topMore(l)
  body.push(...top_.bits)
  sleeve = top_.sleeve ?? sleeve
  cuff = top_.cuff ?? cuff
  if (l.legs === "overalls") {
    for (let i = 0; i < 5; i++)
      body.push([
        -0.32 + i * 0.16,
        0.84,
        0,
        0.081,
        0.62,
        0.53,
        i % 2 ? white : l.pants,
      ])
    body.push(
      [-0.24, 1.44, 0, 0.12, 0.44, 0.52, l.pants],
      [0.24, 1.44, 0, 0.12, 0.44, 0.52, l.pants],
    )
  }
  if (l.legs === "kilt") {
    for (let i = 0; i < 6; i++)
      body.push([
        -0.4 + i * 0.16,
        0.46,
        0,
        0.15,
        0.44,
        0.66,
        i % 2 ? l.pants : shade(l.pants, 1.3),
      ])
    body.push([0, 0.62, 0, 0.98, 0.05, 0.68, l.trim])
  }
  if (l.legs === "skirt")
    body.push(
      [0, 0.62, 0, 0.92, 0.3, 0.6, l.pants],
      [0, 0.46, 0, 1.02, 0.2, 0.7, shade(l.pants, 1.15)],
    )
  body.push(...backBits(l))

  const arm = (x: number): Limb => {
    const bits: Bit[] = [
      [x, 1.08, 0, 0.25 + fat, 0.72, 0.3 + fat, sleeve],
      [x, 1.06, 0, 0.27 + fat, 0.1, 0.32 + fat, cuff],
      [x, 0.9, 0, 0.22, 0.18, 0.24, l.skin],
    ]
    if (l.top === "tee" || l.top === "hawaiian")
      bits.push([x, 1.5, 0, 0.29, 0.32, 0.34, l.coat])
    if (l.top === "sweater" || l.top === "flannel")
      for (const y of [1.24, 1.5])
        bits.push([x, y, 0, 0.26, 0.08, 0.31, l.trim])
    if (l.top === "puffer")
      for (const y of [1.2, 1.5])
        bits.push([x, y, 0, 0.35, 0.05, 0.4, shade(l.coat, 0.8)])
    if (x < 0) bits.push(...handBits(l, x))
    return { at: [x, 1.74, 0], bits }
  }
  const leg = (x: number): Limb => {
    const short =
        l.legs === "shorts" || l.legs === "skirt" || l.legs === "kilt",
      bits: Bit[] = [
        [x, short ? 0.52 : 0.16, 0, 0.32, short ? 0.38 : 0.74, 0.36, l.pants],
        [x, 0, 0.06, 0.34, 0.18, 0.5, l.shoes],
        [x, 0, 0.06, 0.36, 0.06, 0.53, white],
      ]
    if (short) bits.push([x, 0.18, 0, 0.26, 0.36, 0.28, l.skin])
    if (l.legs === "shorts") bits.push([x, 0.18, 0, 0.28, 0.12, 0.3, white])
    if (l.legs === "overalls")
      bits.push(
        [x - 0.08, 0.16, 0, 0.09, 0.74, 0.37, white],
        [x + 0.1, 0.16, 0, 0.09, 0.74, 0.37, white],
      )
    bits.push(...legMore(l, x))
    if (l.legs === "snow")
      bits.push(
        [x, 0.18, 0, 0.42, 0.5, 0.46, shade(l.pants, 1.05)],
        [x, 0.2, 0, 0.44, 0.08, 0.48, ink],
      )
    return { at: [x, 0.88, 0], bits }
  }
  return [
    { at: [0, 0.86, 0], bits: body },
    { at: [0, 1.84, 0], bits: head },
    arm(-0.53 - fat / 2),
    arm(0.53 + fat / 2),
    leg(-0.21),
    leg(0.21),
  ]
}
function hatBits(l: Look): Bit[] {
  const c = l.felt
  switch (l.hat) {
    case "beanie":
      return [
        [0, 2.34, -0.03, 0.88, 0.18, 0.86, white],
        [0, 2.5, -0.03, 0.8, 0.24, 0.78, c],
        [0, 2.72, -0.03, 0.26, 0.24, 0.26, white],
      ]
    case "cap":
    case "backward": {
      const s = l.hat === "cap" ? 1 : -1
      return [
        [0, 2.4, 0, 0.78, 0.28, 0.74, c],
        [0, 2.4, 0.5 * s, 0.62, 0.07, 0.36, shade(c, 0.75)],
        [0, 2.66, 0, 0.12, 0.06, 0.12, white],
        [0, 2.46, 0.375, 0.22, 0.16, 0.02, s > 0 ? white : c],
      ]
    }
    case "cheese":
      return [
        [0, 2.44, -0.05, 1.1, 0.2, 0.9, 0xffc53a],
        [0, 2.64, -0.17, 0.9, 0.16, 0.62, 0xffd35a],
        [0, 2.8, -0.28, 0.66, 0.14, 0.38, 0xffe07a],
        [-0.3, 2.49, 0.405, 0.16, 0.1, 0.02, 0xd8963a],
        [0.2, 2.51, 0.405, 0.12, 0.08, 0.02, 0xd8963a],
        [0.56, 2.5, 0.1, 0.02, 0.1, 0.18, 0xd8963a],
      ]
    case "grad":
      return [
        [0, 2.4, 0, 0.78, 0.2, 0.74, c],
        [0, 2.6, 0, 1.12, 0.07, 1.12, shade(c, 1.2)],
        [0.5, 2.3, 0.3, 0.06, 0.36, 0.06, gold],
        [0.25, 2.67, 0.15, 0.52, 0.03, 0.05, gold],
      ]
    case "cowboy":
      return [
        [0, 2.4, 0, 1.3, 0.08, 1.1, c],
        [0, 2.46, 0, 0.72, 0.36, 0.66, c],
        [0, 2.48, 0, 0.74, 0.08, 0.68, ink],
        [-0.62, 2.44, 0, 0.1, 0.12, 0.8, shade(c, 1.1)],
        [0.62, 2.44, 0, 0.1, 0.12, 0.8, shade(c, 1.1)],
      ]
    case "hardhat":
      return [
        [0, 2.4, 0.06, 0.92, 0.08, 0.98, c],
        [0, 2.46, 0, 0.8, 0.26, 0.78, c],
        [0, 2.7, 0, 0.18, 0.06, 0.8, shade(c, 1.2)],
      ]
    case "ears":
      return [
        [-0.32, 2.5, 0, 0.26, 0.26, 0.16, c],
        [0.32, 2.5, 0, 0.26, 0.26, 0.16, c],
        [-0.32, 2.52, 0.085, 0.14, 0.14, 0.02, white],
        [0.32, 2.52, 0.085, 0.14, 0.14, 0.02, white],
        [0, 2.48, 0, 0.78, 0.08, 0.2, ink],
      ]
    case "crown":
      return [
        [0, 2.5, 0, 0.78, 0.16, 0.74, gold, 0.3],
        ...[-0.32, 0, 0.32].flatMap((x): Bit[] => [
          [x, 2.66, 0.32, 0.14, 0.2, 0.08, gold, 0.3],
          [x, 2.66, -0.32, 0.14, 0.2, 0.08, gold, 0.3],
        ]),
        [0, 2.54, 0.38, 0.1, 0.1, 0.02, 0xc5203a, 0.5],
      ]
    case "santa":
      return [
        [0, 2.36, 0, 0.82, 0.16, 0.78, white],
        [0, 2.5, 0, 0.72, 0.24, 0.68, c],
        [0.12, 2.72, -0.08, 0.46, 0.2, 0.42, c],
        [0.36, 2.76, -0.14, 0.26, 0.18, 0.26, white],
      ]
    case "phones":
      return [
        [0, 2.5, 0, 0.88, 0.1, 0.16, c],
        [-0.42, 2.02, 0, 0.14, 0.38, 0.34, c],
        [0.42, 2.02, 0, 0.14, 0.38, 0.34, c],
        [-0.5, 2.1, 0, 0.03, 0.2, 0.2, 0x7addd6, 0.7],
        [0.5, 2.1, 0, 0.03, 0.2, 0.2, 0x7addd6, 0.7],
      ]
    case "helmet":
      return [
        [0, 2.34, -0.03, 0.84, 0.36, 0.84, c],
        [-0.2, 2.7, -0.04, 0.12, 0.05, 0.7, ink],
        [0.2, 2.7, -0.04, 0.12, 0.05, 0.7, ink],
        [0, 2.32, 0.4, 0.7, 0.06, 0.12, shade(c, 0.7)],
      ]
    case "propeller":
      return [
        [0, 2.4, 0, 0.78, 0.26, 0.74, c],
        [0, 2.4, 0.46, 0.56, 0.06, 0.28, gold],
        [0, 2.66, 0, 0.08, 0.2, 0.08, ink],
        [0, 2.84, 0, 0.8, 0.05, 0.14, 0x4a90e2],
        [0, 2.85, 0, 0.14, 0.05, 0.8, 0x54b86a],
      ]
    case "viking":
      return [
        [0, 2.36, 0, 0.84, 0.36, 0.8, 0x8f88a0],
        [0, 2.34, 0, 0.88, 0.1, 0.84, c],
        [0, 2.72, 0, 0.2, 0.1, 0.6, c],
        ...[-1, 1].flatMap((s): Bit[] => [
          [s * 0.52, 2.46, 0, 0.24, 0.2, 0.2, white],
          [s * 0.66, 2.56, 0, 0.16, 0.26, 0.16, white],
          [s * 0.68, 2.8, 0, 0.1, 0.18, 0.1, 0xe2d4b8],
        ]),
      ]
    case "wizard":
      return [
        [0, 2.4, 0, 1.3, 0.08, 1.26, c],
        [0, 2.48, 0, 0.78, 0.3, 0.74, c],
        [0, 2.78, -0.05, 0.56, 0.26, 0.52, c],
        [0.05, 3.04, -0.12, 0.34, 0.24, 0.32, c],
        [0.14, 3.26, -0.2, 0.18, 0.18, 0.18, c],
        [0, 2.48, 0, 0.81, 0.09, 0.77, gold],
        [-0.16, 2.6, 0.38, 0.1, 0.1, 0.02, gold, 0.8],
        [0.18, 2.8, 0.22, 0.08, 0.08, 0.02, gold, 0.8],
      ]
    case "halo":
      return [
        [0, 2.86, 0.34, 0.72, 0.09, 0.1, gold, 1],
        [0, 2.86, -0.34, 0.72, 0.09, 0.1, gold, 1],
        [0.36, 2.86, 0, 0.1, 0.09, 0.62, gold, 1],
        [-0.36, 2.86, 0, 0.1, 0.09, 0.62, gold, 1],
      ]
    case "chef":
      return [
        [0, 2.4, 0, 0.78, 0.34, 0.74, white],
        [0, 2.72, 0, 1, 0.34, 0.94, white],
        [-0.22, 3.02, 0.1, 0.42, 0.14, 0.42, white],
        [0.22, 3, -0.12, 0.42, 0.16, 0.42, 0xf0e8f4],
        [0, 2.4, 0, 0.8, 0.08, 0.76, c],
      ]
  }
  return [...hatMore(l), ...hatThird(l)]
}
function faceBits(l: Look): Bit[] {
  const h = l.hairs
  switch (l.face) {
    case "glasses":
      return [-0.18, 0.18].flatMap((x): Bit[] => [
        [x, 2.28, 0.36, 0.26, 0.04, 0.03, ink],
        [x, 2.06, 0.36, 0.26, 0.04, 0.03, ink],
        [x - 0.12, 2.06, 0.36, 0.03, 0.26, 0.03, ink],
        [x + 0.12, 2.06, 0.36, 0.03, 0.26, 0.03, ink],
      ])
    case "shades":
      return [
        [-0.18, 2.1, 0.36, 0.28, 0.18, 0.04, ink],
        [0.18, 2.1, 0.36, 0.28, 0.18, 0.04, ink],
        [0, 2.24, 0.36, 0.74, 0.05, 0.04, ink],
        [-0.24, 2.2, 0.385, 0.08, 0.05, 0.01, 0x7addd6, 0.5],
        [0.12, 2.2, 0.385, 0.08, 0.05, 0.01, 0x7addd6, 0.5],
      ]
    case "goggles":
      return [
        [0, 2.06, 0.38, 0.66, 0.28, 0.08, white],
        [0, 2.1, 0.425, 0.56, 0.2, 0.02, 0xf9772f, 0.4],
        [-0.12, 2.2, 0.44, 0.2, 0.06, 0.01, 0xffe5aa, 0.6],
        [0, 2.14, 0, 0.76, 0.12, 0.7, ink],
      ]
    case "beard":
      return [
        [0, 1.74, 0.24, 0.66, 0.26, 0.26, h],
        [-0.3, 1.9, 0.26, 0.14, 0.24, 0.2, h],
        [0.3, 1.9, 0.26, 0.14, 0.24, 0.2, h],
        [0, 2.04, 0.36, 0.3, 0.06, 0.04, h],
      ]
    case "mustache":
      return [
        [-0.12, 2.02, 0.36, 0.22, 0.09, 0.04, h],
        [0.12, 2.02, 0.36, 0.22, 0.09, 0.04, h],
        [-0.25, 2.06, 0.36, 0.06, 0.09, 0.04, h],
        [0.25, 2.06, 0.36, 0.06, 0.09, 0.04, h],
      ]
    case "paint":
      return [
        [-0.18, 1.87, 0.335, 0.345, 0.64, 0.01, 0xc5203a],
        [0.18, 1.87, 0.335, 0.345, 0.64, 0.01, white],
        [-0.17, 2.12, 0.345, 0.12, 0.16, 0.03, ink],
        [0.17, 2.12, 0.345, 0.12, 0.16, 0.03, ink],
        [0, 1.98, 0.345, 0.2, 0.05, 0.03, ink],
      ]
    case "mask":
      return [
        [0, 1.9, 0.36, 0.68, 0.56, 0.06, white],
        [-0.17, 2.14, 0.4, 0.16, 0.12, 0.02, ink],
        [0.17, 2.14, 0.4, 0.16, 0.12, 0.02, ink],
        ...[-0.16, 0, 0.16].map((x): Bit => [
          x,
          1.94,
          0.4,
          0.05,
          0.12,
          0.02,
          ink,
        ]),
        [0, 2.34, 0.4, 0.08, 0.1, 0.02, 0xc5203a],
      ]
  }
  return [...faceMore(l), ...faceThird(l)]
}
function backBits(l: Look): Bit[] {
  const c = l.pack
  switch (l.back) {
    case "pack":
      return [
        [0, 0.96, -0.38, 0.6, 0.76, 0.32, c],
        [0, 1.02, -0.56, 0.42, 0.34, 0.1, shade(c, 1.25)],
        [-0.22, 1.1, 0.25, 0.09, 0.7, 0.03, shade(c, 0.8)],
        [0.22, 1.1, 0.25, 0.09, 0.7, 0.03, shade(c, 0.8)],
      ]
    case "cape":
      return [
        [0, 1.72, -0.2, 0.86, 0.14, 0.4, shade(c, 1.15)],
        [0, 1.2, -0.32, 0.9, 0.56, 0.08, c],
        [0, 0.66, -0.4, 1, 0.56, 0.08, shade(c, 0.92)],
        [0, 0.28, -0.48, 1.08, 0.42, 0.08, shade(c, 0.84)],
      ]
    case "flag":
      return [
        [0.24, 0.9, -0.34, 0.07, 2.9, 0.07, 0xb0a8be],
        [0.84, 2.7, -0.34, 1.2, 0.86, 0.04, 0xc5203a],
        ...[-0.3, -0.1, 0.1, 0.3].map((x, i): Bit => [
          0.84 + x,
          2.94 + (i % 3 ? -0.06 : 0),
          -0.34,
          0.12,
          0.42,
          0.06,
          white,
        ]),
      ]
    case "guitar":
      return [
        [-0.06, 0.74, -0.36, 0.66, 0.5, 0.18, 0xb8743a],
        [0, 1.18, -0.36, 0.5, 0.36, 0.18, 0xb8743a],
        [0.02, 1, -0.46, 0.2, 0.2, 0.02, ink],
        [0.08, 1.5, -0.36, 0.12, 0.96, 0.08, 0x5a3428],
        [0.1, 2.44, -0.36, 0.2, 0.24, 0.08, 0x3a2430],
      ]
    case "skis":
      return [
        [-0.18, 0.5, -0.36, 0.14, 2.6, 0.06, c],
        [0.18, 0.5, -0.36, 0.14, 2.6, 0.06, c],
        [-0.18, 3.06, -0.3, 0.14, 0.1, 0.14, white],
        [0.18, 3.06, -0.3, 0.14, 0.1, 0.14, white],
        [0, 1.2, -0.32, 0.6, 0.12, 0.16, ink],
      ]
    case "wings":
      return [-1, 1].flatMap((s): Bit[] => [
        [s * 0.5, 1.2, -0.4, 0.6, 0.6, 0.08, white],
        [s * 0.95, 1.4, -0.44, 0.5, 0.62, 0.08, white],
        [s * 1.3, 1.66, -0.48, 0.34, 0.52, 0.08, 0xe8e0f0],
        [s * 0.7, 0.94, -0.42, 0.3, 0.3, 0.06, 0xe8e0f0],
      ])
    case "jet":
      return [
        [-0.2, 0.92, -0.42, 0.32, 0.86, 0.34, c],
        [0.2, 0.92, -0.42, 0.32, 0.86, 0.34, c],
        [-0.2, 1.78, -0.42, 0.2, 0.16, 0.2, 0xc5203a],
        [0.2, 1.78, -0.42, 0.2, 0.16, 0.2, 0xc5203a],
        [-0.2, 0.66, -0.42, 0.22, 0.26, 0.22, 0xffb03a, 1],
        [0.2, 0.66, -0.42, 0.22, 0.26, 0.22, 0xffb03a, 1],
        [-0.2, 0.5, -0.42, 0.12, 0.18, 0.12, 0xffe5aa, 1],
        [0.2, 0.5, -0.42, 0.12, 0.18, 0.12, 0xffe5aa, 1],
      ]
    case "tuba":
      return [
        [0.36, 0.9, -0.36, 0.3, 1.3, 0.3, gold],
        [0.36, 0.8, -0.06, 0.26, 0.26, 0.7, gold],
        [0.2, 2.2, -0.2, 0.5, 0.4, 0.4, gold],
        [0.1, 2.6, -0.05, 1, 0.8, 0.16, gold],
        [0.1, 2.72, 0.04, 0.72, 0.56, 0.02, 0x8a5a1a],
      ]
    case "chair":
      return [
        [0, 0.9, -0.5, 0.8, 0.1, 0.4, c, 0.2],
        ...[-0.42, -0.21, 0, 0.21, 0.42].map((x, i): Bit => [
          x,
          1,
          -0.36,
          0.12,
          1.2 - Math.abs(i - 2) * 0.18,
          0.07,
          c,
          0.2,
        ]),
        [0, 1.9, -0.36, 0.56, 0.1, 0.08, c, 0.2],
      ]
    case "curd":
      return [
        [0, 0.86, -0.5, 0.84, 0.8, 0.5, 0xd8b48a],
        [0, 1.1, -0.76, 0.4, 0.36, 0.02, 0xc5203a],
        [-0.22, 1.62, -0.5, 0.3, 0.26, 0.3, gold, 0.3],
        [0.14, 1.64, -0.56, 0.32, 0.3, 0.3, 0xffd35a, 0.3],
        [0, 1.8, -0.42, 0.26, 0.22, 0.26, 0xffe07a, 0.3],
        [0.32, 1.6, -0.36, 0.2, 0.2, 0.2, gold, 0.3],
      ]
    case "balloon":
      return [
        [0.3, 1.2, -0.34, 0.03, 2, 0.03, white],
        [0.3, 3.2, -0.34, 0.5, 0.2, 0.5, c],
        [0.3, 3.36, -0.34, 0.76, 0.6, 0.76, c, 0.2],
        [0.3, 3.92, -0.34, 0.5, 0.16, 0.5, c, 0.2],
        [0.12, 3.62, 0.06, 0.12, 0.2, 0.02, white, 0.5],
      ]
  }
  return [...backMore(l), ...backThird(l)]
}
function handBits(l: Look, x: number): Bit[] {
  switch (l.hand) {
    case "coffee":
      return [
        [x, 0.78, 0.2, 0.2, 0.28, 0.2, white],
        [x, 0.86, 0.2, 0.215, 0.12, 0.215, 0xc5203a],
        [x, 1.06, 0.2, 0.22, 0.05, 0.22, 0x5a3428],
      ]
    case "finger":
      return [
        [x, 0.5, 0.06, 0.44, 0.56, 0.24, 0xc5203a],
        [x - 0.02, 0.02, 0.06, 0.16, 0.5, 0.2, 0xc5203a],
        [x, 0.66, 0.19, 0.24, 0.2, 0.02, white],
      ]
    case "book":
      return [
        [x, 0.74, 0.14, 0.1, 0.44, 0.36, 0x2c4a8c],
        [x, 0.76, 0.15, 0.07, 0.4, 0.36, white],
      ]
    case "curds":
      return [
        [x, 0.74, 0.22, 0.34, 0.2, 0.3, 0xc5203a],
        [x - 0.08, 0.92, 0.2, 0.12, 0.1, 0.12, gold],
        [x + 0.06, 0.92, 0.26, 0.12, 0.12, 0.12, 0xffd35a],
        [x, 0.96, 0.14, 0.12, 0.1, 0.12, gold],
      ]
    case "brolly":
      return [
        [x, 0.7, 0.2, 0.06, 2.6, 0.06, 0x5a3428],
        [x, 3.2, 0.2, 1.7, 0.14, 1.7, 0xc5203a],
        [x, 3.34, 0.2, 1.2, 0.14, 1.2, white],
        [x, 3.48, 0.2, 0.7, 0.12, 0.7, 0xc5203a],
      ]
    case "phone":
      return [
        [x, 0.84, 0.18, 0.16, 0.3, 0.04, ink],
        [x, 0.87, 0.155, 0.12, 0.22, 0.01, 0x8ee6f0, 0.9],
      ]
    case "lantern":
      return [
        [x, 0.62, 0.16, 0.05, 0.3, 0.05, ink],
        [x, 0.3, 0.16, 0.3, 0.34, 0.3, 0xffcf7a, 1],
        [x, 0.62, 0.16, 0.34, 0.05, 0.34, ink],
        [x, 0.26, 0.16, 0.34, 0.05, 0.34, ink],
      ]
  }
  return [...handMore(l, x), ...handThird(l, x)]
}
// The others can still have a hat, something on their back and something to hold.
function withTrim(limbs: Limb[], l: Look): Limb[] {
  const lift = l.who === "bucky" ? 0.2 : l.who === "snowman" ? 0.06 : 0.04
  return limbs.map((b, i) => {
    if (i === 1)
      return {
        at: b.at,
        bits: [
          ...b.bits,
          ...hatBits(l).map((v): Bit => {
            const c = [...v] as unknown as number[]
            c[1] += lift
            c[0] *= l.who === "bucky" ? 1.25 : 1.05
            c[3] *= l.who === "bucky" ? 1.25 : 1.05
            c[2] *= l.who === "bucky" ? 1.2 : 1.05
            c[5] *= l.who === "bucky" ? 1.2 : 1.05
            return c as unknown as Bit
          }),
        ],
      }
    if (i === 0)
      return {
        at: b.at,
        bits: [
          ...b.bits,
          ...backBits(l).map((v): Bit => {
            const c = [...v] as unknown as number[]
            c[2] -= 0.16
            return c as unknown as Bit
          }),
        ],
      }
    if (i === 2) return { at: b.at, bits: [...b.bits, ...handBits(l, b.at[0])] }
    return b
  })
}
const snow = 0xf4f2fc,
  snowman: Limb[] = [
    {
      at: [0, 0.4, 0],
      bits: [
        [0, 0.1, 0, 1.3, 0.8, 1.2, snow],
        [0, 0.06, 0, 1.1, 0.9, 1, snow],
        [0, 0.86, 0, 0.96, 0.8, 0.9, snow],
        ...[1, 1.24, 1.46].map((y): Bit => [0, y, 0.45, 0.1, 0.1, 0.04, ink]),
        [0, 1.6, 0, 0.72, 0.16, 0.7, 0xc5203a],
        [0.2, 1.16, 0.42, 0.2, 0.5, 0.08, 0xc5203a],
      ],
    },
    {
      at: [0, 1.7, 0],
      bits: [
        [0, 1.74, 0, 0.8, 0.72, 0.76, snow],
        [-0.17, 2.14, 0.38, 0.12, 0.14, 0.04, ink],
        [0.17, 2.14, 0.38, 0.12, 0.14, 0.04, ink],
        [0, 2.02, 0.54, 0.1, 0.1, 0.36, 0xf9772f],
        ...[-0.18, -0.06, 0.06, 0.18].map((x): Bit => [
          x,
          1.86 + Math.abs(x) * 0.3,
          0.38,
          0.07,
          0.07,
          0.04,
          ink,
        ]),
      ],
    },
    ...[-0.56, 0.56].map((x): Limb => ({
      at: [x, 1.5, 0],
      bits: [
        [x, 0.8, 0, 0.09, 0.72, 0.09, 0x5a3a30],
        [x + 0.07, 0.72, 0, 0.07, 0.2, 0.07, 0x5a3a30],
        [x - 0.07, 0.72, 0, 0.07, 0.2, 0.07, 0x5a3a30],
      ],
    })),
    { at: [-0.24, 0.2, 0], bits: [[-0.24, 0, 0.1, 0.4, 0.14, 0.5, snow]] },
    { at: [0.24, 0.2, 0], bits: [[0.24, 0, 0.1, 0.4, 0.14, 0.5, snow]] },
  ]
const robot = (l: Look): Limb[] => {
  const steel = 0xb0a8be,
    dark = 0x6a6480
  return [
    {
      at: [0, 0.86, 0],
      bits: [
        [0, 0.86, 0, 0.92, 0.9, 0.6, l.coat],
        [0, 1, 0.31, 0.6, 0.5, 0.03, ink],
        [-0.14, 1.28, 0.33, 0.12, 0.12, 0.02, 0x54b86a, 1],
        [0.06, 1.28, 0.33, 0.12, 0.12, 0.02, gold, 1],
        [0, 1.08, 0.33, 0.44, 0.08, 0.02, 0x7addd6, 1],
        [0, 1.76, 0, 0.36, 0.12, 0.36, dark],
      ],
    },
    {
      at: [0, 1.86, 0],
      bits: [
        [0, 1.86, 0, 0.8, 0.62, 0.66, steel],
        [0, 2, 0.34, 0.62, 0.32, 0.03, ink],
        [-0.16, 2.1, 0.36, 0.14, 0.14, 0.02, 0x8ee6f0, 1],
        [0.16, 2.1, 0.36, 0.14, 0.14, 0.02, 0x8ee6f0, 1],
        ...(l.hat === "none"
          ? ([
              [0, 2.48, 0, 0.06, 0.34, 0.06, dark],
              [0, 2.8, 0, 0.16, 0.16, 0.16, 0xff5454, 1],
            ] as Bit[])
          : []),
        [-0.45, 2.06, 0, 0.1, 0.22, 0.22, dark],
        [0.45, 2.06, 0, 0.1, 0.22, 0.22, dark],
      ],
    },
    ...[-0.6, 0.6].map((x): Limb => ({
      at: [x, 1.66, 0],
      bits: [
        [x, 1.5, 0, 0.3, 0.28, 0.32, dark],
        [x, 1.08, 0, 0.18, 0.44, 0.18, steel],
        [x, 0.88, 0, 0.3, 0.24, 0.3, l.coat],
      ],
    })),
    ...[-0.24, 0.24].map((x): Limb => ({
      at: [x, 0.86, 0],
      bits: [
        [x, 0.2, 0, 0.2, 0.66, 0.2, steel],
        [x, 0.44, 0, 0.28, 0.16, 0.28, dark],
        [x, 0, 0.08, 0.36, 0.22, 0.56, l.coat],
      ],
    })),
  ]
}

// The same person sitting down, as loose boxes, for the seat of a vehicle.
export function seated(
  l: Look,
  x: number,
  y: number,
  z: number,
  { size = 0.82, reach = 0.95, astride = false } = {},
): Bit[] {
  const [body, head, ra, la, rl, ll] = dressed({ ...l, hand: "none" }),
    low = 0.84,
    put = (b: Bit): Bit => {
      const c = [...b] as unknown as number[]
      c[0] = x + b[0] * size
      c[1] = y + (b[1] - low) * size
      c[2] = z + b[2] * size
      c[3] = b[3] * size
      c[4] = b[4] * size
      c[5] = b[5] * size
      return c as unknown as Bit
    },
    out: Bit[] = [...body.bits, ...head.bits].map(put)
  if (l.who === "goose" || l.who === "turkey" || l.who === "rover") return out
  for (const a of [ra, la]) {
    const [bx, , , bw, , , ink] = a.bits[0],
      hand = a.bits[a.bits.length - 1][6]
    out.push(
      [
        x + bx * size,
        y + 0.5 * size,
        z + (reach * size) / 2,
        bw * size,
        0.24 * size,
        reach * size,
        ink,
      ],
      [
        x + bx * size * 0.92,
        y + 0.48 * size,
        z + reach * size,
        0.24 * size,
        0.26 * size,
        0.2,
        hand,
      ],
    )
  }
  for (const g of [rl, ll]) {
    const [bx, , , bw, , , ink] = g.bits[0],
      shoe = g.bits[1]?.[6] ?? ink,
      side = Math.sign(bx) || 1,
      spread = astride ? 1.5 : 1
    out.push(
      [
        x + bx * spread * size,
        y - 0.06,
        z + 0.36 * size,
        bw * size,
        0.3 * size,
        0.8 * size,
        ink,
      ],
      [
        x + bx * spread * size + side * 0.02,
        y - 0.52,
        z + 0.66 * size,
        bw * size,
        0.52,
        0.3 * size,
        ink,
      ],
      [
        x + bx * spread * size + side * 0.02,
        y - 0.62,
        z + 0.76 * size,
        bw * size * 1.06,
        0.14,
        0.44 * size,
        shoe,
      ],
    )
  }
  return out
}
// Small enough to send with every step, so everyone else sees it too. One letter
// for each thing, so there can be up to 62 on a rack.
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
const LIST = Object.keys(options) as Part[],
  TINTS = [
    "skin",
    "hairs",
    "coat",
    "trim",
    "pants",
    "shoes",
    "felt",
    "pack",
  ] as const
export const fold = (l: Look) =>
  Math.max(
    0,
    bodies.findIndex((b) => b.id === l.who),
  ).toString(36) +
  LIST.map((k) =>
    DIGITS.charAt(
      Math.max(
        0,
        options[k].findIndex((o) => o.id === l[k]),
      ),
    ),
  ).join("") +
  TINTS.map((k) => l[k].toString(16).padStart(6, "0")).join("")
export const FOLDED = 1 + LIST.length + TINTS.length * 6
export function unfold(s: unknown): Look | null {
  if (typeof s !== "string" || s.length !== FOLDED || !/^[0-9a-zA-Z]+$/.test(s))
    return null
  const l = whole({
    who: bodies[parseInt(s[0], 36)]?.id ?? "person",
  }) as unknown as Record<string, unknown>
  LIST.forEach((k, i) => {
    l[k] = (options[k][DIGITS.indexOf(s[1 + i])] ?? options[k][0]).id
  })
  TINTS.forEach((k, i) => {
    const at = 1 + LIST.length + i * 6
    l[k] = parseInt(s.slice(at, at + 6), 16) || 0
  })
  return l as unknown as Look
}
// A new look every time.
export function chance(): Look {
  const any = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)],
    some = (k: Part, odds: number) =>
      Math.random() < odds ? any(options[k]).id : options[k][0].id
  return {
    who: "person",
    skin: any(skins),
    hair: any(options.hair).id,
    hairs: any(dyesHair),
    top: any(options.top).id,
    coat: any(dyes),
    trim: any(dyes),
    legs: any(options.legs).id,
    pants: any(dyes),
    shoes: any(dyes),
    hat: some("hat", 0.75),
    felt: any(dyes),
    face: some("face", 0.5),
    back: some("back", 0.5),
    pack: any(dyes),
    hand: some("hand", 0.4),
    trail: "none",
  }
}

// --------------------------------------------------------------- a mirror
// Draws a figure on a small canvas, a pixel at a time, so a wardrobe can show it
// without the city.
export function portrait(
  canvas: HTMLCanvasElement,
  limbs: Limb[],
  yaw: number,
  {
    swing = [0, 0, 0, 0, 0, 0],
    scale = 1,
    drop = 0,
    look = 0.28,
    side,
    tip = 0,
  }: {
    swing?: number[]
    scale?: number
    drop?: number
    look?: number
    side?: number[]
    // The whole of them, leaning forward.
    tip?: number
  } = {},
) {
  const c = canvas.getContext("2d")
  if (!c) return
  const { width: W, height: H } = canvas,
    k = (H / 3.7) * scale,
    { sin, cos } = Math,
    cy = cos(yaw),
    sy = sin(yaw),
    ct = cos(look),
    st = sin(look)
  // Every pixel keeps whatever is nearest, so nothing is drawn through anything.
  const sheet = c.createImageData(W, H),
    ink = new Uint32Array(sheet.data.buffer),
    deep = new Float32Array(W * H).fill(-1e9)
  const fill = (p: number[][], rgb: number) => {
    const tone =
      0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 255)
    // The face is flat, so depth runs evenly across it.
    const [A, B, , D] = p,
      ux = B[0] - A[0],
      uy = B[1] - A[1],
      vx = D[0] - A[0],
      vy = D[1] - A[1],
      det = ux * vy - uy * vx
    if (Math.abs(det) < 1e-4) return
    const du = B[2] - A[2],
      dv = D[2] - A[2],
      gx = (du * vy - dv * uy) / det,
      gy = (dv * ux - du * vx) / det,
      ys = p.map((q) => q[1]),
      top = Math.max(0, Math.ceil(Math.min(...ys) - 0.5)),
      low = Math.min(H - 1, Math.floor(Math.max(...ys) - 0.5))
    for (let y = top; y <= low; y++) {
      let l = 1e9,
        r = -1e9
      for (let i = 0; i < 4; i++) {
        const q = p[i],
          o = p[(i + 1) % 4],
          m = y + 0.5
        if (q[1] <= m === o[1] <= m) continue
        const x = q[0] + ((m - q[1]) / (o[1] - q[1])) * (o[0] - q[0])
        l = Math.min(l, x)
        r = Math.max(r, x)
      }
      const from = Math.max(0, Math.ceil(l - 0.5)),
        to = Math.min(W - 1, Math.floor(r - 0.5))
      let z = A[2] + gx * (from + 0.5 - A[0]) + gy * (y + 0.5 - A[1])
      for (let x = from; x <= to; x++, z += gx) {
        const k = y * W + x
        if (z <= deep[k]) continue
        deep[k] = z
        ink[k] = tone
      }
    }
  }
  limbs.forEach(({ at, bits }, i) => {
    const s = swing[i] ?? 0,
      cs = cos(s),
      ss = sin(s),
      o = side?.[i] ?? 0,
      co = cos(o),
      so = sin(o),
      cp = cos(tip),
      sp = sin(tip)
    for (const [x, y, z, w, h, d, rgb, glow = 0, turn = 0, rise = 0] of bits) {
      const cr = cos(rise),
        sr = sin(rise)
      const spin = (px: number, high: number, deep: number) => {
        // Tipped about the middle of its foot, the way the city draws it.
        const py = y + (high - y) * cr + deep * sr,
          pz = deep * cr - (high - y) * sr
        // The bit's own turn, then the limb's swing, then the whole figure.
        let tx = x + px * cos(turn) + pz * sin(turn)
        const tz = z - px * sin(turn) + pz * cos(turn),
          uy = py - at[1],
          uz = tz - at[2]
        let ry = at[1] + uy * cs + uz * ss,
          rz = at[2] - uy * ss + uz * cs
        if (o) {
          const u = tx - at[0],
            v = ry - at[1]
          tx = at[0] + u * co - v * so
          ry = at[1] + u * so + v * co
        }
        if (tip) {
          const v = ry
          ry = v * cp - rz * sp
          rz = v * sp + rz * cp
        }
        const ax = tx * cy + rz * sy,
          az = rz * cy - tx * sy
        return [ax, ry * ct - az * st, az * ct + ry * st]
      }
      const X = w / 2,
        Z = d / 2,
        v = [
          spin(-X, y, -Z),
          spin(X, y, -Z),
          spin(X, y, Z),
          spin(-X, y, Z),
          spin(-X, y + h, -Z),
          spin(X, y + h, -Z),
          spin(X, y + h, Z),
          spin(-X, y + h, Z),
        ]
      for (const [a, b, e, g, light] of [
        [4, 7, 6, 5, 1.14],
        [3, 2, 6, 7, 1],
        [1, 0, 4, 5, 0.72],
        [2, 1, 5, 6, 0.84],
        [0, 3, 7, 4, 0.92],
        [0, 1, 2, 3, 0.55],
      ]) {
        const q = [v[a], v[b], v[e], v[g]],
          area =
            (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) -
            (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])
        if (area <= 0) continue
        const m = glow > 0.3 ? Math.max(1, light) : light
        fill(
          q.map((o) => [W / 2 + o[0] * k, H * 0.93 + drop - o[1] * k, o[2]]),
          shade(rgb, m),
        )
      }
    }
  })
  c.putImageData(sheet, 0, 0)
}
