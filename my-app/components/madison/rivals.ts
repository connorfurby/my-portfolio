import type { Pose } from "./engine"
import type { bag } from "./play"
import { dressed, skins, whole, type Body, type Look } from "./wardrobe"

// Whoever is on the other side of the net, the board or the table. Everybody
// here is made up. Each game has its own, easiest first, and no two of them look
// alike, so it's plain from across the room who has just walked up.
const { min, max, floor } = Math
const inks: Record<string, number> = {
  R: 0xc5203a,
  C: 0x8a1428,
  O: 0xf9772f,
  Y: 0xffc53a,
  L: 0xa8e05a,
  G: 0x3f8a5a,
  M: 0x2f7a5a,
  T: 0x7addd6,
  A: 0x1fb8c8,
  B: 0x4a90e2,
  N: 0x2c4a8c,
  P: 0x6a5ac0,
  V: 0x5a2a6a,
  H: 0xf58cb0,
  F: 0xff5fa2,
  W: 0xfff6ec,
  S: 0xb0a8be,
  K: 0x2a2440,
  D: 0x101018,
  E: 0x8a5238,
  Z: 0xd8b48a,
}
export type Rival = {
  id: string
  name: string
  // What they say when they walk up.
  line: string
  look: Look
}
// name | line | skin hair colour | top coat trim | legs pants shoes | hat felt |
// face | back | body
const read = (game: string, s: string): Rival[] =>
  s
    .trim()
    .split("\n")
    .map((row, i) => {
      const [name, line, head, top, legs, hat, face, back, who] = row
          .trim()
          .split("|")
          .map((v) => v.trim()),
        [skin, hair, hairs] = head.split(" "),
        [t, coat, trim] = top.split(" "),
        [l, pants, shoes] = legs.split(" "),
        [h, felt] = (hat ?? "").split(" ")
      return {
        id: game + "." + i,
        name,
        line,
        look: whole({
          who: (who || "person") as Body,
          skin: skins[+skin],
          hair,
          hairs: inks[hairs],
          top: t,
          coat: inks[coat],
          trim: inks[trim],
          legs: l,
          pants: inks[pants],
          shoes: inks[shoes ?? "K"],
          hat: h || "none",
          felt: inks[felt ?? "R"],
          face: face || "none",
          back: (back || "none").split(" ")[0],
          pack: inks[(back || "").split(" ")[1] ?? "B"],
        }),
      }
    })
const rows: Record<string, string> = {
  pong: `
    Danny | Loser gets the pizza. | 2 short E | tee B W | shorts K W
    Priya | I learned this in a basement with a low ceiling. | 3 ponytail K | hoodie P Y | joggers K W | none | glasses
    The treasurer | I keep track of every point. Every point. | 1 bun O | sweater G W | jeans N E | none | round
    Two-time house champ | There’s a sock on the lamp. It’s my trophy. | 4 curls K | jersey R W | shorts W R | backward R | shades
    A guy named Lin | I brought my own paddle. | 0 buzz K | varsity N Y | joggers K R | visor Y
    Grandma Dot | Forty years at the rec center, dear. | 7 bun S | flannel H W | skirt V W | none | glasses
    The robot from Engineering | It only knows one shot. It knows it very well. | 0 short K | tee S W | jeans K K | none | none | none | robot`,
  rally: `
    Roommate | I’m only here because you woke me up. | 2 mullet E | tank O W | shorts N W
    Intramurals | We have shirts now. | 5 afro K | tee Y K | shorts K W | none | shades
    Club team | Practice is at six. In the morning. | 0 ponytail Y | tee T W | skirt W W | visor W
    Varsity | Let me know if you need a minute. | 4 buzz K | jersey R W | shorts W R | none
    Coach | Feet. Feet. FEET. | 1 short S | coat G W | joggers K W | cap G | mustache
    Ranked | You can keep the ball. | 6 braids K | tank D F | skirt F W | none | visorx
    The ball machine | It doesn’t get tired. It doesn’t get anything. | 0 short K | tee L W | jeans K K | none | none | none | robot`,
  pool: `
    Ben | Eight ball, corner pocket. | 1 short E | flannel R K | jeans N E
    Rosa | I’m the reason there’s a house rule. | 3 long K | varsity C W | ripped K W | none | none
    Ben’s big brother | He let you win? I won’t. | 1 mullet E | hoodie K O | jeans N K | cap O | beard
    An alum from 1987 | This table had a different cloth when I broke it in. | 7 bob S | suit E Z | jeans E K | none | mustache
    Slim | Call it. | 5 buzz K | suit D W | jeans D W | cowboy D | shades
    The shark | Is this how you hold it? | 0 bob R | tux V H | jeans K R | beret V | monocle
    Nobody’s seen him lose | He chalks up and says nothing. | 6 short S | raincoat K S | jeans K K | topper K | patch`,
  bags: `
    Theo | I’ve got a beverage in the other hand and I’ll still beat you. | 2 curls E | hawaiian T O | shorts Z W | bucket Z
    Grace | It’s all in the wrist. | 4 braids K | tee H W | overalls N W | sombrero Z
    A guy in jorts | These are my lucky jorts. | 1 mullet Y | tank R W | ripped B W | backward R | shades
    The league champ | Wednesday nights. Undefeated since May. | 3 buzz K | jersey N Y | cargo K W | visor Y
    His dad | He gets it from me. | 7 short S | flannel G K | jeans N W | cap M | mustache
    A retired dairy farmer | You throw like you’ve never stacked hay. | 1 short W | bibs B R | jeans N E | sombrero Y | beard
    Somebody in a cow suit | Moo. | 0 short K | tee W K | jeans K K | none | none | none | cow`,
  hoops: `
    A freshman from the third floor | Can I play? Everybody else left. | 0 short O | tee W R | shorts R W | none | glasses
    Marcus from 4C | First to whatever. | 5 afro K | tank Y K | shorts K Y
    The RA | It’s quiet hours in twenty minutes. | 3 ponytail K | tee G W | joggers K W
    Intramural all-star | There’s a plaque. | 4 buzz K | jersey P Y | shorts Y W | none | shades
    A walk-on | Coach says I need the reps. | 6 braids K | jersey R W | shorts R W
    Somebody’s uncle | Left. Left. Left. You knew it was left. | 5 short S | tank S K | shorts S W | none | round
    Seven feet of him | He’s looking over you, not at you. | 2 mohawk Y | jersey K F | shorts K F`,
  keeper: `
    The goalie’s friend | The goalie’s sick. | 1 curls O | hoodie S W | joggers K W
    A sub | They said just stand here. | 3 short K | jersey Y K | shorts K W
    Club keeper | Bring it. | 4 ponytail K | jersey L K | shorts K L
    Varsity keeper | I read your last five. | 0 buzz Y | jersey O K | shorts K O | none | none
    The wall | Doesn’t blink. | 6 mohawk F | jersey F D | shorts D F | none | paint
    Old number one | Thirty-one clean sheets. He’ll tell you about each. | 7 short S | jersey M W | joggers K W | cap W | beard`,
  goalie: `
    Somebody’s brother | He was told there’d be hot chocolate. | 1 short E | puffer B W | snow K K | beanie Y
    Beer league | Game time was 11:40 at night. | 3 mullet K | jersey G Y | snow K K | trapper E | beard
    Junior goalie | Two hundred shots before breakfast. | 0 ponytail Y | jersey T W | snow N K | none | mask
    Varsity goalie | Glove side’s closed. | 4 buzz K | jersey R W | snow W K | none | mask
    The Zamboni driver | Somebody had to. | 2 short S | bibs O K | snow K K | cap O | mustache
    A yeti | It’s his lake, technically. | 0 short K | tee W K | jeans K K | none | none | none | yeti`,
  board: `
    Marcus | The board’s out. The board’s always out. | 4 short K | sweater N W | jeans K E | none | round
    Ellie | I read the opening on the bus. | 0 braids O | overalls G Y | overalls G W | none | glasses
    The philosophy TA | But what is a pawn, really? | 2 bun E | coat E Z | jeans K E | beret C | beard
    A man in the park | I’m here every day. Sit. | 6 short S | raincoat Z K | jeans E K | stovepipe K
    The professor | You’ve lost. You just don’t know which move it was. | 1 afro W | labcoat W B | jeans K K | none | glasses
    The program in the basement | It has been running since 1974. | 0 short K | tee S W | jeans K K | none | none | none | robot`,
  sand: `
    A guy from the floor | We don’t have a name yet. | 2 short E | tank B W | shorts O W
    His other half | He’s the one who signed us up. | 1 curls O | tee Y W | shorts N W | cap Y
    The RA | Rule one is have fun. | 3 ponytail K | tee G W | shorts K W | visor W
    The other RA | Rule two is no diving on the concrete. | 5 braids K | tee G W | shorts K W | none | glasses
    Intramural champ | Ask me about the T-shirt. | 0 mullet Y | tank P Y | shorts Y W | none | shades
    Also a champ | It’s the same T-shirt. | 4 buzz K | tank P Y | shorts Y W | backward P
    Club captain | Mine! | 6 bun K | jersey T K | shorts K W | none | none
    Club setter | Hers. | 0 long Y | jersey T K | shorts K W | visor T
    An All-American, resting | This is my day off. | 5 mohawk Y | jersey R W | shorts R W | none | shades
    The other one | Mine too. | 2 ponytail E | jersey R W | shorts R W | none | visorx`,
  cards: `
    Walt | Is this one good? | 2 short S | flannel B K | jeans N E | bucket Z | glasses
    June | Loser returns my library book. | 3 bob O | sweater L W | jeans N E | beret M | round
    Dez | This’ll take five minutes. | 5 afro K | hoodie R W | joggers K W | none | none
    Pearl | Since before there were pictures on them. | 7 bun W | flannel T W | skirt B W | none | glasses
    Gideon | I’ve written a paper on this deck. | 1 bald K | coat V Z | jeans K E | none | monocle
    Bex | Third quarter’s over. Deal. | 0 ponytail E | jersey R W | ripped W R | backward R | paint
    Ivo | The stars said you’d come. | 4 long S | raincoat P Y | jeans K K | none | none
    Mags | Seconded. By me. | 6 bob K | suit N R | jeans N K | none | glasses
    Silo | The trees play a slow game. | 2 long E | bibs M Z | jeans E K | trapper E | beard
    The Dealer | Cut the deck. | 0 short K | tux V Y | jeans K K | topper V | shades`,
  pitcher: `
    A cousin | Tell me when you’re ready. | 1 short O | tee B W | jeans K W | cap B
    Lefty | Guess which hand. | 3 braids K | jersey G W | joggers W K | cap G
    The closer | Three pitches. You’ll see one. | 5 short K | jersey K O | joggers S K | cap K | beard
    A knuckleballer | Even I don’t know. | 7 short S | jersey C W | joggers W K | cap C | mustache
    The machine | It throws the same pitch until it doesn’t. | 0 short K | tee R W | jeans K K | none | none | none | robot`,
}
const cast: Record<string, Rival[]> = {}
for (const [game, s] of Object.entries(rows)) cast[game] = read(game, s)
export const everybody = cast
// Whoever is about this good: `k` is nought for the first of them, one for the
// last.
export const rivalAt = (game: string, k: number): Rival => {
  const list = cast[game]
  return list[max(0, min(list.length - 1, floor(k * list.length)))]
}
// One figure that can turn into any of them.
export function opponent(kit: ReturnType<typeof bag>, game: string, k = 0) {
  const made = new Map<string, ReturnType<typeof kit.figure>>()
  let now = rivalAt(game, k),
    shown = true
  const body = () => {
    let f = made.get(now.id)
    if (!f) made.set(now.id, (f = kit.figure(dressed(now.look))))
    return f
  }
  body()
  return {
    get who() {
      return now
    },
    // Somebody new walks up.
    be(next: number | Rival) {
      const r = typeof next === "number" ? rivalAt(game, next) : next
      if (r === now) return now
      body().show(false)
      now = r
      body().show(shown)
      return now
    },
    pose: (p: Pose) => body().pose(p),
    show(on: boolean) {
      shown = on
      body().show(on)
    },
  }
}
// ----------------------------------------------------------------- who's lost
const KEY = "madison-beaten"
export const beaten = (): Record<string, number> => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    return v && typeof v === "object" ? v : {}
  } catch {
    return {}
  }
}
export function beat(r: Rival) {
  const b = beaten()
  b[r.id] = (b[r.id] ?? 0) + 1
  try {
    localStorage.setItem(KEY, JSON.stringify(b))
  } catch {}
}
