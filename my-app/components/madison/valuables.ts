import type { Bit } from "./engine"

// Sixty-four things worth stealing, all of them made up, and so is everybody they
// belong to. The only way to get one is to walk out of heist.ts with it and still have
// it when the sirens stop. A new one is a line in `rows`.
//     name | shape | rare | ink | ink | what it's like
export type Valuable = {
  id: string
  name: string
  set: ValueSet
  rare: number
  // Whose it was: an id in `marks`, over in heist.ts.
  home: string
  line: string
  bits(): Bit[]
}
export type ValueSet = "jewels" | "plate" | "art" | "odds"
export const valueSets: {
  id: ValueSet
  name: string
  ink: string
  deep: string
}[] = [
  { id: "jewels", name: "Jewels", ink: "#8ad8ff", deep: "#1c3f66" },
  { id: "plate", name: "Gold and silver", ink: "#ffd766", deep: "#5a4214" },
  { id: "art", name: "Fine art", ink: "#ff9ac0", deep: "#5c2244" },
  { id: "odds", name: "Priceless oddities", ink: "#b8a0ff", deep: "#36285e" },
]
export const GOLD = 0xf2b93a,
  PALE = 0xffe08a,
  SILVER = 0xd4d8e8,
  DARK = 0x2a2440
const { sin, cos, PI } = Math
const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rgb: number,
  glow = 0.3,
  yaw = 0,
): Bit => [x, y, z, w, h, d, rgb, glow, yaw]
// Little boxes in a ring, standing up or lying down.
const hoop = (
  r: number,
  n: number,
  y: number,
  s: number,
  rgb: number,
  flat = false,
): Bit[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * PI * 2
    return flat
      ? box(sin(a) * r, y, cos(a) * r, s, s, s, rgb, 0.4)
      : box(sin(a) * r, y + cos(a) * r, 0, s, s, s, rgb, 0.4)
  })
const gem = (y: number, s: number, rgb: number, z = 0, x = 0): Bit[] => [
  box(x, y, z, s * 0.6, s, s * 0.6, rgb, 0.9),
  box(x, y + s * 0.2, z, s, s * 0.5, s, rgb, 0.8),
  box(
    x - s * 0.12,
    y + s * 0.55,
    z + s * 0.4,
    s * 0.24,
    s * 0.24,
    s * 0.24,
    0xffffff,
    1,
  ),
]
const cushion = (rgb = 0x5a2a5a): Bit[] => [
  box(0, 0, 0, 0.9, 0.16, 0.9, rgb, 0.15),
  box(0, 0.16, 0, 0.74, 0.05, 0.74, rgb, 0.25),
]
const shapes: Record<string, (a: number, b: number) => Bit[]> = {
  ring: (a, b) => [
    ...cushion(),
    ...hoop(0.24, 14, 0.5, 0.09, b),
    ...gem(0.76, 0.26, a),
  ],
  gem: (a) => [...cushion(0x3a3a6a), ...gem(0.24, 0.56, a)],
  necklace: (a, b) => [
    box(0, 0, 0, 0.62, 0.9, 0.3, 0x3a2a4a, 0.15),
    box(0, 0.9, 0, 0.3, 0.3, 0.24, 0x3a2a4a, 0.15),
    ...Array.from({ length: 9 }, (_, i) =>
      box(
        sin((i / 8 - 0.5) * 2.6) * 0.3,
        0.92 - cos((i / 8 - 0.5) * 2.6) * 0.42,
        0.2,
        0.09,
        0.09,
        0.09,
        b,
        0.6,
      ),
    ),
    ...gem(0.3, 0.22, a, 0.22),
  ],
  brooch: (a, b) => [
    ...cushion(0x2a4a4a),
    ...hoop(0.26, 8, 0.5, 0.15, b),
    ...hoop(0.15, 6, 0.51, 0.1, PALE),
    ...gem(0.4, 0.22, a, 0.06),
  ],
  crown: (a, b) => [
    ...cushion(0x7a1a34),
    ...hoop(0.34, 14, 0.22, 0.17, b, true),
    ...[0, 1, 2, 3, 4].flatMap((i) => {
      const t = (i / 5) * PI * 2
      return [
        box(sin(t) * 0.34, 0.38, cos(t) * 0.34, 0.12, 0.3, 0.12, b, 0.5),
        box(sin(t) * 0.34, 0.68, cos(t) * 0.34, 0.14, 0.14, 0.14, a, 0.9),
      ]
    }),
  ],
  tiara: (a, b) => [
    ...cushion(0x4a4a7a),
    ...Array.from({ length: 11 }, (_, i) => {
      const t = (i / 10 - 0.5) * 3
      return box(
        sin(t) * 0.36,
        0.22,
        cos(t) * 0.36 - 0.1,
        0.09,
        0.12 + cos(t) * 0.34,
        0.09,
        i % 2 ? b : a,
        0.7,
      )
    }),
  ],
  watch: (a, b) => [
    ...cushion(0x2a3a2a),
    ...hoop(0.26, 14, 0.52, 0.1, b),
    box(0, 0.3, -0.02, 0.4, 0.44, 0.08, a, 0.5),
    box(0, 0.52, 0.04, 0.04, 0.18, 0.02, DARK),
    box(0.06, 0.5, 0.04, 0.14, 0.04, 0.02, DARK),
    box(0, 0.84, 0, 0.12, 0.12, 0.1, b, 0.5),
  ],
  goblet: (a, b) => [
    box(0, 0, 0, 0.5, 0.08, 0.5, b, 0.4),
    box(0, 0.08, 0, 0.14, 0.4, 0.14, b, 0.4),
    box(0, 0.26, 0, 0.24, 0.1, 0.24, a, 0.8),
    box(0, 0.48, 0, 0.5, 0.44, 0.5, b, 0.45),
    box(0, 0.62, 0, 0.54, 0.12, 0.54, a, 0.6),
    box(0, 0.9, 0, 0.42, 0.03, 0.42, 0x7a1a34),
  ],
  sticks: (a, b) =>
    [-0.26, 0.26].flatMap((x) => [
      box(x, 0, 0, 0.36, 0.08, 0.36, b, 0.4),
      box(x, 0.08, 0, 0.12, 0.6, 0.12, b, 0.4),
      box(x, 0.36, 0, 0.2, 0.08, 0.2, a, 0.5),
      box(x, 0.68, 0, 0.24, 0.07, 0.24, b, 0.4),
      box(x, 0.75, 0, 0.1, 0.34, 0.1, 0xfff6ec, 0.4),
      box(x, 1.09, 0, 0.08, 0.12, 0.08, 0xffc83a, 1),
    ]),
  bars: (a, b) =>
    [-0.27, 0.27]
      .map((x) => box(x, 0, 0, 0.44, 0.24, 0.86, x > 0 ? a : b, 0.5))
      .concat([
        box(0, 0.24, 0, 0.44, 0.24, 0.86, a, 0.55),
        box(0, 0.48, 0, 0.2, 0.02, 0.4, PALE, 0.8),
      ]),
  teapot: (a, b) => [
    box(0, 0, 0, 0.4, 0.08, 0.4, b, 0.4),
    box(0, 0.08, 0, 0.66, 0.46, 0.6, b, 0.45),
    box(0, 0.54, 0, 0.44, 0.1, 0.44, a, 0.5),
    box(0, 0.64, 0, 0.12, 0.14, 0.12, a, 0.6),
    box(0.44, 0.26, 0, 0.26, 0.12, 0.12, b, 0.45),
    box(0.56, 0.36, 0, 0.12, 0.2, 0.12, b, 0.45),
    box(-0.46, 0.2, 0, 0.08, 0.3, 0.1, a, 0.5),
    box(-0.38, 0.44, 0, 0.16, 0.08, 0.1, a, 0.5),
  ],
  egg: (a, b) => [
    box(0, 0, 0, 0.4, 0.1, 0.4, GOLD, 0.5),
    box(0, 0.1, 0, 0.14, 0.14, 0.14, GOLD, 0.5),
    box(0, 0.24, 0, 0.42, 0.7, 0.42, a, 0.45),
    box(0, 0.34, 0, 0.56, 0.42, 0.56, a, 0.5),
    box(0, 0.5, 0, 0.6, 0.08, 0.6, GOLD, 0.7),
    ...[0, 1, 2, 3].map((i) =>
      box(
        sin(i * 1.57) * 0.3,
        0.38,
        cos(i * 1.57) * 0.3,
        0.12,
        0.12,
        0.12,
        b,
        0.9,
      ),
    ),
  ],
  painting: (a, b) => [
    box(0, 0, 0, 1.2, 1, 0.12, GOLD, 0.4),
    box(0, 0.1, 0.05, 1, 0.8, 0.06, a, 0.4),
    box(0, 0.1, 0.09, 1, 0.3, 0.02, b, 0.4),
    box(-0.2, 0.3, 0.1, 0.22, 0.34, 0.02, b, 0.5),
    box(0.28, 0.64, 0.1, 0.18, 0.18, 0.02, PALE, 0.8),
  ],
  portrait: (a, b) => [
    box(0, 0, 0, 0.9, 1.16, 0.12, 0x6a4024, 0.2),
    box(0, 0.08, 0.05, 0.74, 1, 0.06, b, 0.3),
    box(0, 0.08, 0.09, 0.5, 0.36, 0.03, a, 0.4),
    box(0, 0.42, 0.1, 0.28, 0.34, 0.03, 0xe8b48a, 0.4),
    box(0, 0.7, 0.11, 0.34, 0.12, 0.03, DARK),
    box(-0.06, 0.56, 0.125, 0.04, 0.05, 0.02, DARK),
    box(0.06, 0.56, 0.125, 0.04, 0.05, 0.02, DARK),
  ],
  vase: (a, b) => [
    box(0, 0, 0, 0.34, 0.08, 0.34, b, 0.3),
    box(0, 0.08, 0, 0.56, 0.5, 0.56, a, 0.35),
    box(0, 0.24, 0, 0.6, 0.14, 0.6, b, 0.5),
    box(0, 0.58, 0, 0.26, 0.24, 0.26, a, 0.35),
    box(0, 0.82, 0, 0.42, 0.08, 0.42, b, 0.4),
  ],
  statue: (a, b) => [
    box(0, 0, 0, 0.6, 0.24, 0.6, DARK, 0.2),
    box(0, 0.24, 0, 0.3, 0.42, 0.24, a, 0.45),
    box(0, 0.66, 0, 0.22, 0.24, 0.22, a, 0.5),
    box(0.24, 0.5, 0, 0.12, 0.44, 0.12, a, 0.45, 0.3),
    box(-0.22, 0.34, 0.06, 0.12, 0.3, 0.12, a, 0.45),
    box(0.26, 0.92, 0, 0.16, 0.16, 0.16, b, 0.9),
  ],
  mask: (a, b) => [
    box(0, 0, 0, 0.5, 0.14, 0.4, DARK, 0.2),
    box(0, 0.14, 0, 0.08, 0.2, 0.08, DARK),
    box(0, 0.3, 0, 0.6, 0.7, 0.16, a, 0.45),
    box(-0.15, 0.68, 0.09, 0.14, 0.08, 0.03, DARK),
    box(0.15, 0.68, 0.09, 0.14, 0.08, 0.03, DARK),
    box(0, 0.44, 0.09, 0.26, 0.07, 0.03, b, 0.6),
    box(0, 0.96, 0, 0.72, 0.12, 0.2, b, 0.6),
    box(0, 1.06, 0, 0.3, 0.16, 0.16, b, 0.7),
  ],
  book: (a, b) => [
    box(0, 0, 0, 0.74, 0.24, 0.96, a, 0.3),
    box(0.03, 0.04, 0, 0.72, 0.16, 0.9, 0xf4e8cc, 0.3),
    box(0, 0.24, 0, 0.3, 0.03, 0.3, b, 0.8),
    ...[-0.3, 0.3].flatMap((x) =>
      [-0.4, 0.4].map((z) => box(x, 0.23, z, 0.12, 0.04, 0.12, b, 0.6)),
    ),
  ],
  globe: (a, b) => [
    box(0, 0, 0, 0.5, 0.08, 0.5, 0x6a4024, 0.2),
    box(0, 0.08, 0, 0.1, 0.2, 0.1, b, 0.4),
    box(0, 0.28, 0, 0.44, 0.62, 0.44, a, 0.45),
    box(0, 0.38, 0, 0.62, 0.42, 0.62, a, 0.45),
    box(0.1, 0.5, 0.31, 0.24, 0.22, 0.03, 0x6ab04a, 0.5),
    box(-0.18, 0.42, 0.31, 0.14, 0.12, 0.03, 0x6ab04a, 0.5),
    box(0, 0.92, 0, 0.1, 0.12, 0.1, b, 0.6),
  ],
  fiddle: (a, b) => [
    box(0, 0, 0, 0.5, 0.4, 0.16, a, 0.3),
    box(0, 0.4, 0, 0.34, 0.14, 0.14, a, 0.3),
    box(0, 0.5, 0, 0.44, 0.28, 0.16, a, 0.3),
    box(0, 0.7, 0.04, 0.1, 0.62, 0.1, DARK, 0.2),
    box(0, 0.14, 0.09, 0.03, 1, 0.02, SILVER, 0.6),
    box(0, 1.28, 0.02, 0.16, 0.14, 0.14, b, 0.4),
  ],
  coin: (a, b) => [
    ...cushion(0x2a2a4a),
    ...hoop(0.3, 16, 0.58, 0.14, b),
    box(0, 0.32, 0, 0.5, 0.56, 0.1, a, 0.55),
    box(0, 0.44, 0.06, 0.18, 0.3, 0.03, b, 0.7),
  ],
  cheese: (a, b) => [
    box(0, 0, 0, 1, 0.08, 1, SILVER, 0.5),
    box(0, 0.08, 0, 0.56, 0.34, 0.8, a, 0.6),
    box(0, 0.08, 0, 0.8, 0.34, 0.56, a, 0.6),
    box(0, 0.42, 0, 0.3, 0.05, 0.3, b, 0.9),
  ],
  duck: (a, b) => [
    box(0, 0, 0, 0.5, 0.34, 0.74, a, 0.5),
    box(0, 0.3, -0.34, 0.3, 0.16, 0.2, a, 0.5),
    box(0, 0.32, 0.22, 0.34, 0.36, 0.34, a, 0.55),
    box(0, 0.4, 0.46, 0.22, 0.1, 0.18, b, 0.6),
    box(-0.1, 0.54, 0.4, 0.06, 0.08, 0.04, DARK),
    box(0.1, 0.54, 0.4, 0.06, 0.08, 0.04, DARK),
  ],
  key: (a, b) => [
    ...cushion(0x5a1a2a),
    box(0, 0.24, -0.3, 0.34, 0.1, 0.1, a, 0.6),
    box(0, 0.24, -0.06, 0.34, 0.1, 0.1, a, 0.6),
    box(-0.14, 0.24, -0.18, 0.1, 0.1, 0.2, a, 0.6),
    box(0.14, 0.24, -0.18, 0.1, 0.1, 0.2, a, 0.6),
    box(0, 0.24, 0.2, 0.1, 0.1, 0.5, a, 0.6),
    box(0.1, 0.24, 0.38, 0.14, 0.1, 0.08, b, 0.6),
    box(0.1, 0.24, 0.26, 0.1, 0.1, 0.06, b, 0.6),
  ],
}
// Whose, and which set, then eight for each of them.
const rows = `
@pelham
jewels|The Pelham Engagement Ring|ring|1|8ad8ff|f2b93a|Returned twice. Kept once.
jewels|Aunt Cordelia’s Pearls|necklace|1|fff6ec|fff6ec|She wore them to feed the chickens.
plate|The Second-Best Candlesticks|sticks|1|f2b93a|d4d8e8|Nobody will say what happened to the best ones.
plate|The Sunday Teapot|teapot|2|f2b93a|d4d8e8|It has never once been used on a Tuesday.
art|Portrait of a Man Who Owned a Lake|portrait|2|3a5a8a|4a3a2a|He did not own a lake.
odds|The Loudest Doorbell in Dane County|coin|2|f2b93a|e08a30|Wrapped in three blankets, for everybody’s safety.
jewels|The Blue Hour|gem|4|4a7aff|4a7aff|It only looks blue for an hour a day. Nobody agrees which.
art|Snow, With Nobody in It|painting|3|dfe8ff|a8b8e0|Sold for a fortune to somebody who hated crowds.
@gilt
jewels|A Tray of Sensible Studs|brooch|1|ffffff|d4d8e8|For work, weddings and court.
jewels|The Goose Brooch|brooch|2|ff8a3a|fff6ec|It pinches.
jewels|Emerald, Slightly Haunted|ring|3|3ad08a|f2b93a|It’s cold on one side.
plate|The Window Display Watch|watch|1|fff6ec|f2b93a|It has said ten past ten since 1962.
plate|One Very Heavy Bracelet|bars|2|f2b93a|e08a30|Doubles as a paperweight, and a doorstop.
jewels|The Tiara Nobody Ordered|tiara|3|8ad8ff|d4d8e8|It arrived in a box with no return address.
odds|The Practice Diamond|gem|1|e8f4ff|e8f4ff|Glass. Lovely glass.
jewels|The Gilded Goose Egg|egg|5|ffd04a|c5203a|The shop is named after it. The goose has never been found.
@quill
odds|A First Edition of Nothing|book|1|5a2a3a|f2b93a|Every page is blank. The reviews were very good.
odds|The Wrong Globe|globe|2|4a8ae0|f2b93a|Wisconsin is an island on this one.
odds|The Overdue Book|book|3|2a5a4a|ffd04a|The fine is now worth more than the library.
art|Self-Portrait as a Heron|portrait|2|7a90b0|3a5a4a|He was very sure about it.
plate|A Medal for Showing Up|coin|1|e08a30|f2b93a|Third place, of three.
art|The Bust of Somebody’s Uncle|statue|2|e8e4f0|d4d8e8|Not a likeness, according to the uncle.
odds|The Key to the City’s Other City|key|4|f2b93a|e08a30|It fits a door that nobody’s found.
plate|The Inkwell That Signed It|goblet|3|3a4aa0|f2b93a|Signed what? He’d never say.
@vane
jewels|The Vane Rubies|necklace|3|e0283c|f2b93a|Eleven of them. There used to be twelve.
jewels|A Signet Ring With a Trout on It|ring|1|4aa08a|f2b93a|The family crest. The family fishes.
art|Girl With a Curd Earring|portrait|4|ffd04a|2a3a5a|She squeaks if you get close.
art|The Good Vase|vase|1|4a8ae0|fff6ec|The bad vase is behind it.
art|The Vase Behind It|vase|2|8a4a3a|e0a060|Better than the good one. Nobody tells them.
plate|A Chalice for Lemonade|goblet|2|ffe03a|f2b93a|It says so on the bottom.
plate|The Ballroom Clock|watch|2|fff6ec|e08a30|It runs fast when there’s dancing.
odds|The Vane Violin|fiddle|5|a8481a|f2b93a|Played once, by accident, beautifully.
@trust
plate|A Bar of Gold, Probably|bars|2|f2b93a|e0a030|It floats. That isn’t a good sign.
plate|Three Bars of Definitely Gold|bars|3|ffc83a|f2b93a|These ones don’t float.
plate|The First Dollar Ever Lent Here|coin|1|7ac08a|4a8a5a|It never came back. This is a drawing of it.
odds|The Cornerstone Cheddar|cheese|4|ffa02a|c5203a|Laid in 1889 with the building. Still improving.
jewels|A Deposit Box of Loose Sapphires|gem|3|3a6aff|3a6aff|Left by a man in a hat.
jewels|The Branch Manager’s Cufflinks|brooch|1|2a2440|d4d8e8|Tiny safes. They open.
plate|The Petty Cash Goblet|goblet|1|d4d8e8|d4d8e8|Full of pennies until just now.
odds|The Master Key, Labeled “Not the Master Key”|key|3|d4d8e8|f2b93a|A very honest building.
@museum
odds|A Slightly Famous Shoe|book|1|6a4024|8a5a34|It walked across the state. Only the left one.
odds|The Mask of Mild Surprise|mask|3|f2b93a|4ac0b0|It was for a festival about weather.
odds|The Duck of Destiny|duck|4|ffd04a|ff8a3a|Whoever holds it is next. Nobody knows for what.
art|Bowl of Fruit, Minus One Pear|painting|2|7a5a3a|c5203a|The pear is in the next room.
art|The Pear|vase|3|a8d04a|6a8a3a|There it is.
plate|The Runner-Up Cup|goblet|2|b0b4c8|d4d8e8|It’s bigger than the winner’s.
jewels|The Costume Crown|crown|1|ff4a8a|f2b93a|From a play that ran for one night.
jewels|The Real Crown, Kept Behind the Costume One|crown|5|4ad0ff|ffd04a|Clever. Not clever enough.
@commodore
plate|The Commodore’s Compass|watch|2|e8f4ff|e08a30|It points at the bar.
plate|A Ship’s Bell From No Ship|goblet|1|e08a30|f2b93a|He bought it at a mall.
art|Regatta, Second Place|painting|2|6ab0f0|3a6aa0|He had the winner painted out.
art|The Figurehead|statue|3|e8b48a|4a8ae0|She’s seen some things. Mostly ducks.
jewels|A Pearl From Lake Mendota|gem|4|ffe8f4|ffe8f4|There are no oysters in Lake Mendota.
jewels|The Admiral’s Epaulet|brooch|1|f2b93a|c5203a|There was never an admiral.
odds|The Message in the Bottle|vase|2|7ad0a8|e8f4e0|It says “Please return bottle.”
odds|Bozho’s Tooth|key|5|fff6ec|3aa06a|It has a tag. The tag says “Don’t.”
@auction
art|Lot 7: Untitled, Upside Down|painting|2|ff8a4a|7a3aa0|It’s been hung both ways. Nobody noticed.
art|Lot 12: A Cow, Thinking|statue|3|fff6ec|2a2440|You can tell she’s nearly got it.
jewels|Lot 19: The Matching Set of One|ring|2|b06aff|d4d8e8|The other one’s in Milwaukee.
jewels|Lot 22: The Widow’s Opal|necklace|3|a0f0e0|d4d8e8|She’s fine. She sold it.
plate|Lot 30: Forty Spoons, One Fork|bars|1|d4d8e8|b0b4c8|The fork is why it’s here.
plate|Lot 41: The Golden Bratwurst|bars|4|f2b93a|e08a30|Life size. Not to be grilled.
odds|Lot 58: Contents Unknown|book|1|4a3a6a|8a7ab0|It rattles.
odds|Lot 60|mask|5|c5203a|fff6ec|Everybody’s heard of it. Nobody’s ever seen it.
`
const hex = (s: string) => parseInt(s, 16)
export const valuables: Valuable[] = []
let home = ""
for (const l of rows.trim().split("\n")) {
  if (l[0] === "@") {
    home = l.slice(1)
    continue
  }
  const [set, name, shape, rare, a, b, line] = l.split("|")
  valuables.push({
    id: `loot.${home}.${valuables.length % 8}`,
    name,
    set: set as ValueSet,
    rare: +rare,
    home,
    line,
    bits: () => shapes[shape](hex(a), hex(b)),
  })
}
export const lootOf = (at: string) => valuables.filter((v) => v.home === at)
