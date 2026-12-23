import type { Pin } from "./pins"
import { current, themes } from "./themes"

// One hidden thing in every scene. Each is drawn as rows of colour keys, and
// finding it stamps the passport. A full passport opens a scene of its own.
export type Quest = Pin & {
  // The scene it is hidden in.
  scene: string
  name: string
  line: string
  hint: string
  art: string
}
const inks: Record<string, string> = {
  k: "#1a1433",
  w: "#fff6e6",
  r: "#d8324a",
  o: "#f9853f",
  y: "#ffd04a",
  g: "#4fae62",
  d: "#2c6e4a",
  b: "#4a86d8",
  c: "#8ee6f0",
  p: "#b08cf0",
  m: "#f58cb0",
  n: "#8a5238",
  t: "#e0b07a",
  s: "#8f88a0",
  l: "#cfc8de",
}
export const paint = (art: string) => {
  const list: { x: number; y: number; w: number; c: string }[] = []
  art
    .trim()
    .split("\n")
    .forEach((row, y) => {
      const line = row.trim()
      for (let x = 0; x < line.length; x++) {
        const c = inks[line[x]]
        if (!c) continue
        let w = 1
        while (line[x + w] === line[x]) w++
        list.push({ x, y, w, c })
        x += w - 1
      }
    })
  return list
}
const on = (sign: string, leg: "work" | "skills", more: Partial<Pin> = {}) => ({
  sign,
  leg,
  ...more,
})
export const quests: Quest[] = [
  {
    scene: "dusk",
    ...on("Memorial Union", "skills", { high: 6 }),
    name: "The last scoop",
    line: "Babcock ice cream, still frozen. Nobody claimed it.",
    hint: "Something is melting on the Terrace",
    art: `
...mmm....
..mmwmm...
.mmmmmmm..
.mmmmmmm..
.tttttttt.
..tntntt..
..ntntn...
...tnt....
...ntn....
....t.....`,
  },
  {
    scene: "winter",
    ...on("Library Mall", "work", { high: 4 }),
    name: "One lost mitten",
    line: "The other one is on Bascom Hill. It always is.",
    hint: "Somebody’s hand is cold on Library Mall",
    art: `
...rrrr...
..rrrrrr..
..rrwrrr..
..rwwwrr..
rr.rwrrr..
rrrrrrrr..
.rrrrrrr..
..rrrrrr..
..wwwwww..
..wwwwww..`,
  },
  {
    scene: "holidays",
    ...on("300 State", "work"),
    name: "To: Bucky",
    line: "It rattles. It’s definitely socks.",
    hint: "A present got left on State Street",
    art: `
..yy..yy..
.y..yy..y.
..yyyyyy..
rrrryyrrrr
rrrryyrrrr
yyyyyyyyyy
rrrryyrrrr
rrrryyrrrr
rrrryyrrrr
kkkkkkkkkk`,
  },
  {
    scene: "gameday",
    ...on("Memorial Arch", "work", { high: 9 }),
    name: "A foam finger",
    line: "Number one, in every ranking that matters here.",
    hint: "Point the way to the stadium",
    art: `
....rr....
....rr....
....rr....
....rr....
....rrrr..
.rr.rrrrr.
.rrrrwrrr.
..rrwwrrr.
..rrrwrr..
...rrrr...`,
  },
  {
    scene: "fall",
    ...on("Bascom Hill", "skills"),
    name: "The perfect leaf",
    line: "Pressed in a textbook you will never open again.",
    hint: "Bascom Hill, underfoot",
    art: `
....o.....
.o.ooo.o..
.oooooooo.
ooooyoooo.
.oooyooo..
ooooyooooo
..ooyoo...
...oyo....
....n.....
....n.....`,
  },
  {
    scene: "halloween",
    ...on("Science Hall", "skills", { high: 16 }),
    name: "Candy bucket",
    line: "Science Hall gives out the full-size bars.",
    hint: "The spookiest building on campus",
    art: `
..kkkkkk..
.k......k.
k.oooooo.k
.oooooooo.
.okkookko.
.okkookko.
.oooooooo.
.okokokoo.
.ookokooo.
..oooooo..`,
  },
  {
    scene: "spring",
    ...on("Allen Centennial Garden", "skills"),
    name: "A paper boat",
    line: "Folded from a syllabus. Seaworthy.",
    hint: "The garden, after the rain",
    art: `
....w.....
....ww....
...wwww...
...lwww...
..llwwww..
wwlllwwwww
.wwwwwwww.
..wwwwww..
cccccccccc
.cc.cc.cc.`,
  },
  {
    scene: "summer",
    ...on("Lakeshore Path", "skills"),
    name: "Lost flip-flop",
    line: "Finders keepers, but there is only the one.",
    hint: "The Lakeshore Path, near the water",
    art: `
...bbbb...
..bbbbbb..
..bbybbb..
..bycybb..
..bycybb..
..ybbbyb..
..bbbbb...
..bbbbb...
..bbbbb...
...bbb....`,
  },
  {
    scene: "fireworks",
    ...on("Overture Center", "work", { high: 16 }),
    name: "A dud",
    line: "It was supposed to be the big one.",
    hint: "Overture Center got a souvenir from the show",
    art: `
.......yy.
......y.y.
.....n....
...rrrr...
...rwwr...
...rrrr...
...wrrw...
...rrrr...
...rrrr...
...kkkk...`,
  },
  {
    scene: "storm",
    ...on("Orpheum Theatre", "work", { high: 9 }),
    name: "Inside-out umbrella",
    line: "State Street wins again.",
    hint: "Stay dry under the marquee",
    art: `
pp......pp
.ppp..ppp.
..pppppp..
...pppp...
....kk....
....kk....
....kk....
....kk....
.k..kk....
..kkk.....`,
  },
  {
    scene: "fog",
    ...on("Carillon Tower", "skills", { high: 22, early: 0.6 }),
    name: "A lighthouse lamp",
    line: "Somebody thought it would help.",
    hint: "Listen for the bells, then look up",
    art: `
...rrrr...
..rrrrrr..
..kyyyyk..
y.kywwyk.y
yykywwykyy
y.kywwyk.y
..kyyyyk..
..rrrrrr..
..wwwwww..
..rrrrrr..`,
  },
  {
    scene: "aurora",
    ...on("Washburn Observatory", "skills"),
    name: "A jar of green",
    line: "Please return it to the sky by morning.",
    hint: "Where people go to look up",
    art: `
..nnnnnn..
..tttttt..
.c......c.
.c.gg...c.
.cggcg..c.
.cgcggg.c.
.c.ggcggc.
.c..gggcc.
.cccccccc.
..cccccc..`,
  },
  {
    scene: "lanterns",
    ...on("Sigma Phi Epsilon", "skills", { high: 9 }),
    name: "An unlit lantern",
    line: "There is a wish folded up inside it.",
    hint: "My house is saving one for you",
    art: `
...kkkk...
..rrrrrr..
.rroooorr.
.roooooor.
.rooyyoor.
.rooyyoor.
.roooooor.
..rrrrrr..
...kkkk...
....yy....`,
  },
  {
    scene: "cows",
    ...on("State Street Brats", "work"),
    name: "A cheese curd",
    line: "It squeaks. That is how you know.",
    hint: "Lunch on State Street",
    art: `
..........
...yyyy...
..yyyyyyy.
.yyyoyyyy.
.yyyyyyoyy
yyoyyyyyyy
yyyyyoyyyy
.yyyyyyyy.
..yooyyy..
..........`,
  },
  {
    scene: "gingerbread",
    ...on("Peace Park", "work", { high: 3 }),
    name: "The runaway",
    line: "You can’t catch him. You just did.",
    hint: "Somebody is hiding in Peace Park",
    art: `
...nnnn...
..nwnnwn..
..nnnnnn..
...nwwn...
nnnnnnnnnn
nnnnrrnnnn
...nnnn...
..nnrrnn..
..nn..nn..
.wnn..nnw.`,
  },
  {
    scene: "eclipse",
    ...on("Bascom Hall", "skills", { high: 6 }),
    name: "Paper glasses",
    line: "Lincoln never took his off.",
    hint: "Borrow something from the man on top of the hill",
    art: `
..........
..........
rrrrrrrrrr
rkkkrrkkkr
rkykrrkykr
rkkkrrkkkr
.rrr..rrr.
r........r
r........r
..........`,
  },
  {
    scene: "blackout",
    ...on("500 State", "work", { high: 8 }),
    name: "The last battery",
    line: "Double A. It fits nothing you own.",
    hint: "The lights are out at 500 State",
    art: `
....ll....
..llllll..
..kkkkkk..
..kkkkkk..
..kkyykk..
..kyyykk..
..kkyykk..
..tttttt..
..tttttt..
..tttttt..`,
  },
  {
    scene: "sunken",
    ...on("Library Mall", "skills", { high: 7 }),
    name: "Pearl of Mendota",
    line: "It was under a chair the whole time.",
    hint: "Library Mall, forty feet down",
    art: `
..........
..mmmmmm..
.mmpmmpmm.
mmpmmmmpmm
.kkkkkkkk.
..k.ww.k..
.kkwwwwkk.
mmmmwwmmmm
.mmpmmpmm.
..mmmmmm..`,
  },
  {
    scene: "mars",
    ...on("Grainger Hall", "work", { high: 5 }),
    name: "Sample 001",
    line: "The label just says “rock”.",
    hint: "Business school, red planet",
    art: `
..llllll..
..cccccc..
..c....c..
..c.nn.c..
..cnnonc..
..cnonnc..
..cnnnnc..
..cwwwwc..
..cwkkwc..
..cccccc..`,
  },
  {
    scene: "mainframe",
    ...on("Union South", "work", { high: 6 }),
    name: "An actual bug",
    line: "Found it. It was a missing semicolon.",
    hint: "Something is crawling on Union South",
    art: `
..g....g..
...g..g...
g..gggg..g
.gggkkggg.
..ggggggg.
gggkggkggg
..gggggg..
.ggkggkgg.
g..gggg..g
..g....g..`,
  },
  {
    scene: "prairie",
    ...on("Kronshage", "skills", { high: 5 }),
    name: "A dorm key",
    line: "Room unknown. Door long gone.",
    hint: "Kronshage has gone back to grass",
    art: `
..yyyy....
.yy..yy...
.y....y...
.yy..yy...
..yyyy....
...yy.....
...yy.....
...yyyy...
...yy.....
...yyy....`,
  },
  {
    scene: "mastodon",
    ...on("The Cole courts", "skills", { high: 4 }),
    name: "A very old tooth",
    line: "The geology museum would like a word.",
    hint: "The tennis courts, twelve thousand years early",
    art: `
..........
..wwwwww..
.wwlwwlww.
.wwwwwwww.
.wlwwwwlw.
.wwwwwwww.
..www.www.
..ww...ww.
..tw...wt.
...t...t..`,
  },
  {
    scene: "ufo",
    ...on("Recreation fields", "skills", { high: 6 }),
    name: "A lost space pet",
    line: "It answers to Gary.",
    hint: "The fields by Willow Drive have a visitor",
    art: `
.g......g.
..g....g..
..gggggg..
.gwwggwwg.
.gwkggkwg.
.gggggggg.
..gkkkkg..
...gggg...
..gg..gg..
.gg....gg.`,
  },
  {
    scene: "bozho",
    ...on("Cove Pool", "skills", { early: 1, high: 5 }),
    name: "Bozho’s baby photo",
    line: "He used to fit in the pool.",
    hint: "The Cove Pool, before he got big",
    art: `
wwwwwwwwww
wccccccccw
wccggccccw
wcgkgccccw
wcggggcccw
wcccggccgw
wbbbggbggw
wbbgggggbw
wwwwwwwwww
wwwwwwwwww`,
  },
]
const KEY = "madison-passport"
export const stamped = (): string[] => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(list)
      ? quests.map((q) => q.scene).filter((s) => list.includes(s))
      : []
  } catch {
    return []
  }
}
export function stamp(scene: string) {
  const list = stamped()
  if (list.includes(scene)) return list
  list.push(scene)
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {}
  return list
}
export const SECRET = "bucky"
// The secret scene stays off every list until the passport is full.
export const offered = (list: string[] = stamped()) =>
  themes.filter(
    (t) =>
      t.id !== SECRET ||
      list.length >= quests.length ||
      current.theme.id === SECRET,
  )
