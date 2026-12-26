import type { Bit } from "./engine"
import { lidSpots } from "./hides"

// What's underfoot and what's bolted to the wall: manhole covers out in the
// streets, and markers beside the things they are about. Everything on a marker
// is true. Add to `cast` or `told`, then run scripts/scatter/make.ts.
const { sin, cos, PI, hypot, abs, floor } = Math
export type Lid = {
  id: string
  name: string
  set: "iron" | "bronze"
  rare: number
  // The street a cover is in, or where a marker stands.
  street?: string
  near?: [number, number]
  at?: [number, number]
  hint: string
  line: string
  bits(): Bit[]
}
const IRON = 0x5a5866,
  WORN = 0x8e8a98,
  RUST = 0x8a5a42,
  BRONZE = 0x9a7238,
  SHINE = 0xe8c070
// A cover is a round of little tiles, and each pattern says which are raised.
type Pattern = (x: number, z: number, r: number, a: number) => boolean
const patterns: Record<string, Pattern> = {
  waffle: (x, z) => (abs(floor(x * 8)) + abs(floor(z * 8))) % 2 === 0,
  bars: (x) => abs(floor(x * 8 + 0.5)) % 2 === 0,
  rays: (_, __, r, a) => r < 0.2 || floor(((a + PI) / PI) * 8) % 2 === 0,
  rings: (_, __, r) => floor(r * 9) % 2 === 0,
  star: (_, __, r, a) => r < 0.42 + 0.34 * cos(a * 5),
  flower: (_, __, r, a) => r < 0.5 + 0.28 * cos(a * 8) && r > 0.16,
  cross: (x, z, r) => abs(x) < 0.13 || abs(z) < 0.13 || r > 0.74,
  bricks: (x, z) =>
    (floor(z * 6) + floor(x * 4 + (floor(z * 6) & 1) * 0.5)) % 2 === 0,
  swirl: (_, __, r, a) => floor(((a + r * 5 + PI * 4) / PI) * 3) % 2 === 0,
  waves: (x, z) => floor((z + sin(x * 6) * 0.12) * 7) % 2 === 0,
  diamond: (x, z) => floor((abs(x) + abs(z)) * 6) % 2 === 0,
  dots: (x, z) => sin(x * 17) > 0.2 && sin(z * 17) > 0.2,
  dome: (x, z, r) =>
    r > 0.8 ||
    (z > 0.2 && z < 0.34 && abs(x) < 0.5) ||
    (z <= 0.2 && hypot(x, z - 0.2) < 0.36) ||
    (abs(x) < 0.06 && z < 0),
  sail: (x, z) =>
    (z > 0.4 && z < 0.56 && abs(x) < 0.5) ||
    (z < 0.34 && z > -0.6 && x > -0.04 && x < (z + 0.62) * 0.5),
  badger: (x, z, r) => r < 0.62 && !(abs(x) > 0.12 && abs(x) < 0.3 && z < 0.3),
  letter: (x, z) =>
    abs(z) < 0.46 &&
    (abs(abs(x) - 0.42 + (z + 0.46) * 0.22) < 0.09 ||
      (z > -0.2 && abs(abs(x) - (0.46 - z) * 0.22) < 0.09)),
}
const N = 13
const cover = (pattern: string, tone: number): Bit[] => {
  const p = patterns[pattern],
    out: Bit[] = [[0, 0, 0, 0.98, 0.02, 0.98, 0x2a2834, 0, 0]]
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const x = ((i + 0.5) / N) * 2 - 1,
        z = ((j + 0.5) / N) * 2 - 1,
        r = hypot(x, z)
      if (r > 1.02) continue
      const rim = r > 0.86,
        up = rim || p(x, z, r, Math.atan2(z, x))
      out.push([
        x * 0.56,
        0.012,
        z * 0.56,
        1.12 / N,
        up ? 0.045 : 0.022,
        1.12 / N,
        rim ? tone : up ? WORN : IRON,
        up ? 0.12 : 0,
        0,
      ])
    }
  return out
}
// The same thing stood on its edge, for the shelf.
export const stoodUp = (l: Lid): Bit[] =>
  l.set === "bronze"
    ? l.bits()
    : l
        .bits()
        .map(([x, y, z, w, h, d, c, g]): Bit => [
          x,
          0.6 - z - d / 2,
          y,
          w,
          d,
          h * 1.6,
          c,
          g ?? 0,
          0,
        ])
// A marker on a post, with a picture of its own up top.
type Crest =
  | "book"
  | "leaf"
  | "dome"
  | "star"
  | "wave"
  | "flask"
  | "ball"
  | "bird"
  | "note"
  | "tower"
const crest: Record<Crest, string[]> = {
  book: ["##.##", "#.#.#", "#.#.#", "#####"],
  leaf: ["..#..", ".###.", "#####", "..#.."],
  dome: ["..#..", ".###.", "#####", "#.#.#"],
  star: ["..#..", "#####", ".###.", "#...#"],
  wave: [".#..#", "#.##.", ".#..#", "#.##."],
  flask: ["..#..", "..#..", ".###.", "#####"],
  ball: [".###.", "##.##", "##.##", ".###."],
  bird: ["##...", ".####", "..###", "..#.."],
  note: ["..###", "..#.#", "###..", "###.."],
  tower: [".###.", "..#..", "..#..", ".###."],
}
const marker = (c: Crest, n: number): Bit[] => [
  [0, 0, 0, 0.5, 0.14, 0.42, 0x8a8494, 0],
  [0, 0.14, 0, 0.1, 0.72, 0.1, 0x4a4438, 0],
  [0, 0.84, 0, 1.02, 0.74, 0.07, 0x5e4624, 0],
  [0, 0.88, 0.03, 0.94, 0.66, 0.04, BRONZE, 0.15],
  [0, 1.58, 0, 0.5, 0.14, 0.07, 0x5e4624, 0],
  // Two bolts, some lines of lettering, and the crest.
  ...[-0.42, 0.42].map((x): Bit => [
    x,
    1.46,
    0.055,
    0.05,
    0.05,
    0.02,
    SHINE,
    0.4,
  ]),
  ...[0, 1, 2].map((i): Bit => [
    0,
    1.08 - i * 0.075,
    0.055,
    0.72 - ((n + i) % 3) * 0.1,
    0.03,
    0.015,
    SHINE,
    0.35,
  ]),
  ...crest[c].flatMap((row, j) =>
    row
      .split("")
      .flatMap((v, i): Bit[] =>
        v === "#"
          ? [
              [
                (i - 2) * 0.062,
                1.4 - j * 0.062,
                0.06,
                0.06,
                0.06,
                0.025,
                SHINE,
                0.45,
              ],
            ]
          : [],
      ),
  ),
]
// Name | street | pattern | tone | rare | says
const cast = `
  The Top of State | State St | dome | w | 2 | Walk on it any day but the ones with a bus.
  The Bottom of State | State St | letter | r | 3 | Polished by a hundred thousand sneakers a week. Roughly. Nobody counted.
  Capitol Loop | E Main St | star | w | 2 | Eight streets meet the Square. This one’s flat.
  Mifflin | W Mifflin St | dots | r | 1 | Still a little sticky from May.
  Langdon | Langdon St | waffle | w | 1 | Couches have been carried over this one.
  Gilman | W Gilman St | rings | w | 1 | Goes around and around, like anybody looking to park on Gilman.
  Gorham | W Gorham St | bars | w | 1 | One way. Lids don’t mind.
  East Gorham | E Gorham St | waves | w | 2 | Close enough to the lake to feel it.
  Johnson | W Johnson St | bricks | w | 1 | Four lanes roll over it. It rattles in the third.
  East Johnson | E Johnson St | diamond | r | 1 | Rattles in B flat.
  University | University Ave | badger | w | 2 | Everybody crosses here, usually late.
  Dayton | W Dayton St | cross | w | 1 | Warm in January. Pigeons know.
  Regent | Regent St | letter | w | 1 | Has been to more tailgates than you have.
  Monroe | Monroe St | rays | w | 2 | Right where the stadium lets out.
  Randall | N Randall Ave | flower | w | 2 | Shakes a little in the fourth quarter.
  Park | N Park St | swirl | w | 1 | Under the footbridge, so it’s dry half the time.
  Mills | N Mills St | bars | r | 1 | Halfway between two lectures, like everybody on it.
  Observatory | Observatory Dr | star | w | 2 | Looks at the sky all night too.
  Linden | Linden Dr | flower | r | 2 | The bus knows exactly where it is.
  Babcock | Babcock Dr | dots | w | 2 | Smells like waffle cones on a hot day.
  Charter | N Charter St | waffle | r | 1 | Bikes swerve around it on principle.
  Lake | N Lake St | waves | w | 1 | Every pattern on this one points to the water.
  Frances | N Frances St | diamond | w | 1 | Seen things. Won’t say.
  Broom | N Broom St | rings | r | 1 | You can hear the storm drain humming.
  Bassett | N Bassett St | bricks | r | 1 | Every lease on the block ends the same day, right on top of it.
  Henry | N Henry St | rays | r | 1 | Uphill either way, somehow.
  Wisconsin | Wisconsin Ave | dome | r | 2 | Lined up with the Capitol, dead center.
  Pinckney | N Pinckney St | cross | r | 1 | Goes by three pronunciations.
  Carroll | N Carroll St | swirl | r | 1 | Somebody lost a key down here in 2009. Says the lid.
  Wilson | E Wilson St | sail | w | 2 | From here it’s downhill to Lake Monona.
  Doty | E Doty St | rings | w | 1 | Named for the man who sold the place before it was one.
  Washington | W Washington Ave | badger | r | 1 | The widest street in town, and it still gets run over.
  Dayton East | E Dayton St | bars | w | 1 | Quiet. A good lid for thinking.
  Willow | Willow Dr | sail | r | 2 | Herons walk across it.
  Brooks | N Brooks St | flower | w | 2 | Around the corner from everything.
  Breese | N Breese Ter | letter | r | 2 | Seven Saturdays a year it’s the center of the world.`
const told: {
  name: string
  near: [number, number]
  crest: Crest
  hint: string
  line: string
  rare?: number
}[] = [
  {
    name: "Sifting and winnowing",
    near: [-1612, -90],
    crest: "book",
    hint: "By the doors of Bascom Hall",
    line: "In 1894 the regents refused to punish a professor for what he taught, and said truth is only found by sifting and winnowing. The class of 1910 cast it in bronze.",
    rare: 2,
  },
  {
    name: "Muir’s first lesson",
    near: [-1560, -150],
    crest: "leaf",
    hint: "Beside North Hall",
    line: "In 1863 a fellow student named Griswold picked a flower off a black locust here and explained to John Muir how it was kin to a pea. He never got over it.",
    rare: 2,
  },
  {
    name: "North Hall",
    near: [-1545, -128],
    crest: "book",
    hint: "On the lake side of the hill",
    line: "The first building on campus, open in 1851. Students lived in it, studied in it and hauled their own firewood up.",
  },
  {
    name: "The dome that burned",
    near: [-1622, -56],
    crest: "dome",
    hint: "On top of Bascom Hill",
    line: "Bascom Hall had a dome until October 10, 1916. Students helped carry water up the hill. It was never put back.",
  },
  {
    name: "Mr. Lincoln",
    near: [-1580, -64],
    crest: "star",
    hint: "At Abe’s feet",
    line: "Adolph Weinman made him for Lincoln’s birthplace in Kentucky. This copy has sat here since 1909. In between, he signed the act that built universities like this one.",
  },
  {
    name: "A thousand flamingos",
    near: [-1500, -90],
    crest: "bird",
    hint: "On the grass of Bascom Hill",
    line: "On the first day of class in 1979 the hill was covered with 1,008 plastic flamingos. The plastic flamingo is now the city’s official bird.",
    rare: 3,
  },
  {
    name: "Science Hall",
    near: [-1385, -112],
    crest: "flask",
    hint: "At the bottom of the hill, by the red bricks",
    line: "The first one burned in 1884. The one that replaced it in 1887 was among the first buildings in the country with a steel skeleton, so it wouldn’t happen twice.",
  },
  {
    name: "The Red Gym",
    near: [-1142, -210],
    crest: "tower",
    hint: "Under the turrets on Langdon",
    line: "Built in 1894 as an armory and a gymnasium, which is why it looks like it could hold off a siege. In 1904 the state Republicans held a convention here that split the party.",
  },
  {
    name: "The Union",
    near: [-1268, -200],
    crest: "note",
    hint: "On Langdon, by the Union steps",
    line: "Memorial Union opened in 1928 for everyone who’d served. In 1933 it became the first union at a public university to pour beer.",
  },
  {
    name: "Washburn Observatory",
    near: [-1985, -148],
    crest: "star",
    hint: "On Observatory Hill",
    line: "Cadwallader Washburn, a former governor, paid for it in 1878. Its 15.6-inch lens was among the biggest in the country, and it still opens to the public.",
  },
  {
    name: "The mounds",
    near: [-2030, -190],
    crest: "bird",
    hint: "On the slope behind the observatory",
    line: "Ancestors of the Ho-Chunk shaped these mounds long before there was a city. Please don’t walk on them. This place is Teejop: Four Lakes.",
    rare: 3,
  },
  {
    name: "The Carillon",
    near: [-1656, -112],
    crest: "note",
    hint: "At the foot of the bell tower",
    line: "Gift of the classes of 1917 to 1926. Up there are 56 bells, and somebody plays them by hand.",
  },
  {
    name: "Vitamin A",
    near: [-2130, -110],
    crest: "flask",
    hint: "Near Agricultural Hall",
    line: "In 1913 Elmer McCollum and Marguerite Davis found something in butterfat that rats couldn’t grow without. They called it A, and the alphabet took it from there.",
    rare: 2,
  },
  {
    name: "Steenbock’s sunshine",
    near: [-2230, -60],
    crest: "flask",
    hint: "Between Henry Mall and Babcock Drive",
    line: "Harry Steenbock showed in the 1920s that ultraviolet light puts vitamin D in food. He gave the patent away to pay for more research, and rickets all but disappeared.",
  },
  {
    name: "Babcock’s test",
    near: [-2395, -48],
    crest: "flask",
    hint: "Around the ice cream",
    line: "In 1890 Stephen Babcock worked out a quick, honest way to measure the fat in milk, and wouldn’t patent it. Farmers finally got paid for the good stuff.",
  },
  {
    name: "A bucket of blood",
    near: [-2010, 10],
    crest: "flask",
    hint: "By Biochemistry",
    line: "A farmer drove here through a blizzard in 1933 with a dead cow, some spoiled hay and a can of blood that wouldn’t clot. Karl Paul Link’s lab spent years on it. It became warfarin.",
    rare: 2,
  },
  {
    name: "Weather from space",
    near: [-1860, 415],
    crest: "star",
    hint: "Below the big antennas on Dayton",
    line: "Verner Suomi’s camera, launched in 1966, spun with its satellite and sent back weather as it moved. Every satellite picture on the news started with it.",
    rare: 2,
  },
  {
    name: "Leopold’s job",
    near: [-2075, -20],
    crest: "leaf",
    hint: "Off Linden Drive",
    line: "In 1933 Aldo Leopold became the country’s first professor of game management. He wrote A Sand County Almanac an hour up the road.",
  },
  {
    name: "Nine X M",
    near: [-1790, 40],
    crest: "note",
    hint: "By Sterling Hall",
    line: "Before it was WHA, a station called 9XM sent weather reports out in Morse code. By 1919 it was sending voices.",
    rare: 2,
  },
  {
    name: "Lake ice",
    near: [-1480, -262],
    crest: "wave",
    hint: "On the lakeshore, below the hill",
    line: "Somebody’s written down when Lake Mendota froze and thawed every year since the 1850s. It freezes later now, and not for as long.",
  },
  {
    name: "Birge and Juday",
    near: [-1440, -258],
    crest: "wave",
    hint: "On the water, past the Union",
    line: "Edward Birge and Chancey Juday spent forty years lowering things into this lake. It may be the best-studied lake in the world.",
  },
  {
    name: "Liberty on ice",
    near: [-1300, -272],
    crest: "tower",
    hint: "At the water’s edge by the Terrace",
    line: "In 1979 the Statue of Liberty’s head and torch turned up sticking out of frozen Lake Mendota. The student government had promised to bring her here.",
    rare: 3,
  },
  {
    name: "Camp Randall",
    near: [-2150, 500],
    crest: "star",
    hint: "In the park outside the stadium",
    line: "Before it was a stadium it was a camp. About 70,000 Union soldiers trained on this ground in the Civil War.",
  },
  {
    name: "The Field House",
    near: [-2280, 684],
    crest: "ball",
    hint: "On the south end of the stadium",
    line: "Open since 1930. Badger basketball lived here for almost seventy years, and volleyball still does.",
  },
  {
    name: "The Dean’s garden",
    near: [-2296, -226],
    crest: "leaf",
    hint: "In front of the house in Allen Garden",
    line: "This Victorian house went up in 1896 for the dean of agriculture. The garden around it is one of the most photographed spots on campus.",
  },
  {
    name: "The Stock Pavilion",
    near: [-2230, 60],
    crest: "note",
    hint: "Near the ag campus barns",
    line: "Built in 1909 to show cattle. It turned out to sound wonderful, so for years the great concerts were held in here too.",
  },
  {
    name: "The Capitol",
    near: [-96, 20],
    crest: "dome",
    hint: "At the west steps of the Capitol",
    line: "Finished in 1917, after the last one burned in 1904. The dome is granite, the only one in the country that is.",
  },
  {
    name: "Miss Wisconsin",
    near: [-60, -90],
    crest: "dome",
    hint: "On the Capitol lawn",
    line: "The gold lady up top is by Daniel Chester French, who also carved the seated Lincoln in Washington. There’s a badger on her helmet.",
  },
  {
    name: "The market",
    near: [96, -96],
    crest: "leaf",
    hint: "On a corner of the Square",
    line: "The first one, in 1972, had five farmers. It’s now the biggest producers-only farmers’ market in the country.",
  },
  {
    name: "Gates of Heaven",
    near: [-50, -590],
    crest: "star",
    hint: "In James Madison Park",
    line: "Built in 1863, and one of the oldest synagogue buildings still standing in the country. In 1971 they put it on wheels and rolled it here.",
  },
  {
    name: "Wright’s last word",
    near: [290, 330],
    crest: "tower",
    hint: "By Monona Terrace",
    line: "Frank Lloyd Wright first drew it in 1938. It opened in 1997, thirty-eight years after he died.",
  },
  {
    name: "Otis Redding",
    near: [310, 300],
    crest: "note",
    hint: "Near the Monona Terrace rooftop",
    line: "He was on his way to play in Madison when his plane went down in Lake Monona on December 10, 1967. There’s a bench for him up on the roof.",
    rare: 2,
  },
  {
    name: "The Orpheum",
    near: [-384, -22],
    crest: "note",
    hint: "Under the big sign on State",
    line: "A movie palace from 1927. It’s had vaudeville, talkies, a lot of bands and one very large vertical sign.",
  },
  {
    name: "The Majestic",
    near: [250, 6],
    crest: "note",
    hint: "Just off the Square on King Street",
    line: "The oldest theater in town. It opened in 1906 and has been nearly everything since.",
  },
]
const tones: Record<string, number> = { w: WORN, r: RUST }
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’'.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
// The street list has them the way signs do.
const spell = (s: string) =>
  s
    .replace(/^W /, "West ")
    .replace(/^E /, "East ")
    .replace(/^N /, "North ")
    .replace(/^S /, "South ")
    .replace(/ St$/, " Street")
    .replace(/ Ave$/, " Avenue")
    .replace(/ Dr$/, " Drive")
    .replace(/ Ter$/, " Terrace")
export const lids: Lid[] = [
  ...cast
    .trim()
    .split("\n")
    .map((row): Lid => {
      const [name, street, pattern, tone, rare, line] = row
          .split("|")
          .map((v) => v.trim()),
        id = "iron." + slug(name)
      let made: Bit[] | null = null
      return {
        id,
        name,
        set: "iron",
        rare: +rare,
        street,
        at: lidSpots[id],
        hint: `Set in the middle of ${spell(street)}`,
        line,
        bits: () => (made ??= cover(pattern, tones[tone])),
      }
    }),
  ...told.map((t, i): Lid => {
    const id = "bronze." + slug(t.name)
    let made: Bit[] | null = null
    return {
      id,
      name: t.name,
      set: "bronze",
      rare: t.rare ?? 1,
      near: t.near,
      at: lidSpots[id],
      hint: t.hint,
      line: t.line,
      bits: () => (made ??= marker(t.crest, i)),
    }
  }),
]
export const lidSets = [
  { id: "iron", name: "Manhole covers", ink: "#c8c4d8", deep: "#34324a" },
  { id: "bronze", name: "Markers", ink: "#f0c878", deep: "#5a4018" },
]
