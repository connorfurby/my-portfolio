import type { SoundName } from "./sound"
import type { Errand, Line } from "./story"
import type { Look } from "./wardrobe"

// The regulars: who they are, where they go, and what they think about. Only
// words and places in here. neighbors.ts gets them up and walking.
type P2 = [number, number]
// What is known about whoever they are talking to.
export type Ctx = {
  hour: number
  // Saturday is 6.
  day: number
  scene: string
  cold: boolean
  wet: boolean
  night: boolean
  look: Look
  pet: string
  // Things in the collection, out of forty-eight, and the sets that are done.
  finds: number
  sets: string[]
  got: Record<string, number>
  // How much of everything else they have done.
  chairs: number
  medals: number
  golds: number
  bucky: number
  zaps: number
  errands: number
  level: number
  eggs: number
  favors: string[]
  // Times they have talked before, and days since the last one.
  met: number
  gap: number
}
export type Say = [text: string, when?: (c: Ctx) => boolean]
export type Regular = {
  id: string
  name: string
  // For the map.
  line: string
  look: Partial<Look>
  // Where they go before noon, and after: a few places, one after the other,
  // SLOT seconds to each, walk included.
  rounds: P2[][]
  // How they get about.
  pace?: number
  backward?: boolean
  // Where they wait while somebody is running a favor for them.
  post: P2
  hello: string
  again: string[]
  back: string[]
  says: Say[]
}
const wears = (part: keyof Look, ids: string) => (c: Ctx) =>
  ids.split(" ").includes(String(c.look[part]))
const pet = (ids: string) => (c: Ctx) => ids.split(" ").includes(c.pet)
export const SLOT = 110
export const regulars: Regular[] = [
  {
    id: "walt",
    name: "Walt",
    line: "Retired dairy farmer. Walks laps of the Square.",
    look: {
      top: "flannel",
      coat: 0xc5203a,
      trim: 0x2a2440,
      legs: "jeans",
      pants: 0x2c4a8c,
      hat: "cap",
      felt: 0x2f7a5a,
      face: "mustache",
      hairs: 0xb0a8be,
      skin: 0xffbe96,
      hair: "buzz",
      hand: "coffee",
    },
    rounds: [
      [
        [-128, 44],
        [-168, -8],
        [-126, -52],
        [-168, -8],
      ],
      [
        [-168, -8],
        [-262, -6],
        [-400, -10],
        [-262, -6],
      ],
    ],
    pace: 1.5,
    post: [-150, 6],
    hello:
      "Walt. Forty-one years of milking, and now I walk in circles for fun.",
    again: [
      "Back around already? I’m only on lap two.",
      "Still here. Still walking.",
    ],
    back: [
      "There you are. I told the pigeons you’d be by.",
      "Been a while. The Square’s still square.",
    ],
    says: [
      ["That’s a good cow. Good legs. What’s her name?", pet("calf")],
      ["You brought a dog. I’ll be talking to the dog now.", pet("dog")],
      [
        "Cheese on the head, I understand. Everybody has to start somewhere.",
        wears("hat", "cheese"),
      ],
      [
        "You wearing a wheel of cheese? I made that size. My back remembers.",
        wears("back", "wheel curd"),
      ],
      [
        "Five in the morning is when the day starts. You’re late or you’re early, and I can’t tell which.",
        (c) => c.hour < 6,
      ],
      [
        "Market morning. Everybody walks the same way round, and nobody knows who decided.",
        (c) => c.day === 6 && c.hour < 14,
      ],
      [
        "This isn’t cold. Cold is when the cows look at you like it’s your fault.",
        (c) => c.cold,
      ],
      ["Rain’s good. Rain is money, if you’ve got corn.", (c) => c.wet],
      [
        "Heard you brought back a pile of Terrace chairs. My barn cats wander less than those chairs.",
        (c) => c.chairs > 5,
      ],
      [
        "You’ve got the tomato. Wasn’t me who dropped it. Might have been me.",
        (c) => !!c.got.tomato,
      ],
      [
        "Saw something flying over the Square the other night. Told it to try Iowa.",
        (c) => c.zaps > 40,
      ],
      [
        "They made cheese the official dairy product in 2017. I’d have done the paperwork sooner.",
      ],
      [
        "Every summer they put real cows on the Square for a day. Best-dressed crowd this town gets.",
      ],
      [
        "There’s a badger on that statue’s head, up top. She’s never once complained.",
      ],
    ],
  },
  {
    id: "lou",
    name: "Lou",
    line: "Plays guitar up and down State Street.",
    look: {
      top: "vest",
      coat: 0x6a5ac0,
      trim: 0xffc53a,
      pants: 0x2a2440,
      hat: "cowboy",
      felt: 0x8a5238,
      back: "guitar",
      hair: "long",
      hairs: 0x6c423a,
      skin: 0xa0664c,
      face: "shades",
    },
    rounds: [
      [
        [-694, -42],
        [-600, -12],
      ],
      [
        [-694, -42],
        [-540, -12],
        [-404, -12],
        [-540, -12],
      ],
    ],
    post: [-694, -42],
    hello: "Lou. I take requests, and then I play something else.",
    again: ["Same corner, new song. Mostly.", "Encore already?"],
    back: [
      "Hey, my audience came back!",
      "I wrote one about you. It needs a second verse.",
    ],
    says: [
      [
        "A guitar on your back too? We’re either a band or a problem.",
        wears("back", "guitar"),
      ],
      ["Tuba. Bold. State Street has never been ready.", wears("back", "tuba")],
      [
        "That boombox and I are going to need to talk about territory.",
        wears("back", "boombox"),
      ],
      [
        "Is that my pick? I looked for that for a week. No, keep it. It’s famous now.",
        (c) => !!c.got.pick,
      ],
      [
        "Your duck has better timing than my last drummer.",
        pet("duck gosling"),
      ],
      ["The cat gets it. The cat tips in eye contact.", pet("cat")],
      [
        "Past midnight the street gets honest. So do the songs.",
        (c) => c.hour < 4,
      ],
      [
        "Strings go flat in this cold. So do I, but I blame the strings.",
        (c) => c.cold,
      ],
      [
        "Halloween on State Street has been a party since the seventies. Nobody can tell who’s in costume.",
        (c) => c.scene === "halloween",
      ],
      [
        "Try the jukebox in Library Mall. I’m told it’s good. I’m told I’m also good.",
      ],
      [
        "Four lanes of cars used to go right through here. Now it’s buses, bikes and me.",
      ],
      ["Best tip I ever got was a warm cheese curd. Second best was money."],
    ],
  },
  {
    id: "june",
    name: "June",
    line: "Art student. Drawing you, probably.",
    look: {
      top: "sweater",
      coat: 0xfff6ec,
      trim: 0x2c4a8c,
      legs: "overalls",
      pants: 0x4a90e2,
      hat: "beret",
      felt: 0x8c4876,
      face: "glasses",
      hair: "short",
      hairs: 0x2e2034,
      skin: 0xffd6b4,
      hand: "book",
    },
    rounds: [
      [
        [-1206, 62],
        [-1203, 14],
        [-1210, -40],
      ],
      [
        [-1210, -40],
        [-1236, -88],
        [-1203, 14],
      ],
    ],
    post: [-1203, 14],
    hello: "Hold still. No, it’s fine, I’ll draw you moving. I’m June.",
    again: [
      "Turn left a little? Thanks. You can talk.",
      "I’m still on your elbows.",
    ],
    back: [
      "You’re back! I finished your left shoe.",
      "I’ve drawn eleven squirrels since you left.",
    ],
    says: [
      [
        "That coat, with that hat. I’m not saying change it. I’m saying I’ll need a red pencil.",
        (c) =>
          c.look.who === "person" &&
          c.look.coat !== c.look.felt &&
          c.look.hat !== "none",
      ],
      [
        "You’re gold. All of you. I don’t have a gold pencil.",
        (c) => c.look.who === "golden",
      ],
      [
        "You’re a goose. That’s fine. Geese hold a pose.",
        (c) => c.look.who === "goose",
      ],
      [
        "Butterfly wings! Do you know how long those take to shade?",
        wears("back", "butterfly wings"),
      ],
      ["Your fox won’t sit for me. He sits for you. Rude.", pet("fox")],
      [
        "Go see your own room at the Chazen, across the way. The labels are very good. I may have done the labels.",
        (c) => c.finds > 0 && c.finds < 48,
      ],
      [
        "All forty-eight? They should give you a wing. A small wing.",
        (c) => c.finds >= 48,
      ],
      [
        "Have you been in the Chazen? It’s free, and it’s warm, and there’s a bridge.",
      ],
      [
        "The light goes orange about now. Everyone looks like they’re about to say something important.",
        (c) => c.hour > 16 && c.hour < 20,
      ],
      ["Fog’s easy to draw. You just stop.", (c) => c.scene === "fog"],
      [
        "There’s a wall over there anybody can paint. I put a duck on it. Somebody gave my duck a hat.",
      ],
      [
        "The old half of the museum went up in 1970, all concrete. The new half is the one with the glass.",
      ],
    ],
  },
  {
    id: "kit",
    name: "Kit",
    line: "Campus tour guide. Has not walked forward in years.",
    look: {
      top: "jersey",
      coat: 0xc5203a,
      trim: 0xfff6ec,
      legs: "shorts",
      pants: 0xd8b48a,
      hat: "backward",
      felt: 0xc5203a,
      hair: "ponytail",
      hairs: 0xa65034,
      skin: 0xe29e74,
      hand: "pennant",
      shoes: 0xfff6ec,
    },
    rounds: [
      [
        [-1404, -72],
        [-1470, -74],
        [-1572, -78],
        [-1470, -74],
      ],
      [
        [-1572, -78],
        [-1470, -74],
        [-1404, -72],
        [-1470, -74],
      ],
    ],
    backward: true,
    pace: 1.5,
    post: [-1470, -74],
    hello:
      "Welcome to campus! I’m Kit! I’m walking backward! Please tell me if there’s a bike!",
    again: [
      "And on your left, you, again!",
      "We’re a small group today. It’s you.",
    ],
    back: [
      "A returning guest! That never happens!",
      "You came back! Did you enroll?",
    ],
    says: [
      [
        "Is that a skateboard, a bike or a badger behind me? A badger. Okay!",
        pet("cub"),
      ],
      ["Our rovers do deliver, but usually not on a leash!", pet("lunch")],
      [
        "Love the tall hat! He’s right up there if you want to compare!",
        wears("hat", "stovepipe"),
      ],
      [
        "Behind Abe there are two little plaques, W.N. and S.W. Two settlers have been resting up here since the 1830s. I walk around them, backward.",
        (c) => c.eggs < 40,
      ],
      [
        "The hill had 1,008 plastic flamingos on it one morning in 1979! Nobody told the tour guides!",
      ],
      [
        "If you’re out of breath, that’s the hill! It does that to the squirrels too!",
      ],
      ["Uphill, in the snow, backward! That’s the job!", (c) => c.cold],
      ["The rain is part of the tour!", (c) => c.wet],
      [
        "Bascom Hall lost its dome to a fire in 1916! Great view of where it isn’t!",
      ],
      [
        "You’ve won a race? On these streets? I’m adding you to the tour!",
        (c) => c.golds > 0,
      ],
      ["It’s after dark and I’m still going! I may be lost!", (c) => c.night],
    ],
  },
  {
    id: "gus",
    name: "Gus",
    line: "Fishes off the Terrace. Catches less than he says.",
    look: {
      top: "puffer",
      coat: 0xf9772f,
      trim: 0x2a2440,
      legs: "snow",
      pants: 0x2f7a5a,
      hat: "trapper",
      felt: 0xf9772f,
      face: "beard",
      hairs: 0xdaaa6e,
      skin: 0xffbe96,
      back: "rod",
    },
    rounds: [
      [
        [-1206, -236],
        [-1236, -238],
        [-1282, -240],
      ],
      [
        [-1236, -238],
        [-1174, -232],
        [-1206, -236],
      ],
    ],
    pace: 1.4,
    post: [-1206, -236],
    hello: "Shh. Gus. They can hear introductions.",
    again: [
      "Nothing yet. That’s how you know it’s close.",
      "You just missed one. This big.",
    ],
    back: [
      "You’ve been gone long enough for me to catch one. I didn’t.",
      "Back for the fishing? It’s mostly standing.",
    ],
    says: [
      ["That duck works for the other side.", pet("duck")],
      [
        "Your cat has been looking at my bucket. We both know what’s in it. Nothing.",
        pet("cat"),
      ],
      ["Captain. Permission to keep standing here?", wears("hat", "captain")],
      ["Nice rod. What are you using, optimism?", wears("back", "rod")],
      [
        "A canoe on your back. That’s how it starts. Next it’s two canoes.",
        wears("back", "canoe"),
      ],
      [
        "You found my bobber? That was a perfect cast. Don’t tell them where it went.",
        (c) => !!c.got.bobber,
      ],
      [
        "One of his scales. I knew it. I told my brother-in-law and he laughed. Bring it to Thanksgiving.",
        (c) => !!c.got.scale,
      ],
      ["Ice is the best season. The lake holds still for you.", (c) => c.cold],
      [
        "Somebody writes down the day this lake freezes. They’ve done it about 170 years. I respect that kind of patience.",
      ],
      [
        "Muskie’s the state fish. Ten thousand casts, they say. I’m at nine thousand something.",
      ],
      ["Fishing in the rain, the fish think they’re winning.", (c) => c.wet],
      ["Dawn’s the time. Before the kayaks.", (c) => c.hour < 8],
      [
        "They’ve pulled canoes out of this lake older than the pyramids. Dugouts. Somebody parked them real careful.",
      ],
    ],
  },
  {
    id: "nia",
    name: "Nia",
    line: "Running the Lakeshore Path. She’ll stop if you do.",
    look: {
      top: "tee",
      coat: 0x7addd6,
      trim: 0x2a2440,
      legs: "shorts",
      pants: 0x2a2440,
      hat: "none",
      hair: "bun",
      hairs: 0x2e2034,
      skin: 0x6e443a,
      shoes: 0xf9772f,
    },
    rounds: [
      [
        [-1840, -322],
        [-1950, -338],
        [-2040, -348],
        [-1950, -338],
      ],
      [
        [-2040, -348],
        [-1950, -338],
        [-1840, -322],
        [-1730, -308],
      ],
    ],
    pace: 4.2,
    post: [-1950, -338],
    hello: "Hi! Nia! Marathon in the spring! I talk in short sentences!",
    again: ["Still going! You?", "Lap five! Or six!"],
    back: ["Hey! You took a rest day! Or nine!", "Good to see you! Legs okay?"],
    says: [
      ["Your dog wants to run! Your dog is right!", pet("dog fox")],
      ["Running with a cow! That’s strength training!", pet("calf")],
      [
        "You’re wearing a tuba! I’m not going to race you, that’s not fair to me!",
        wears("back", "tuba canoe chair wheel"),
      ],
      ["You know how Kit walks backward? I tried it. I met a tree."],
      [
        "Four miles of this shore belong to the Preserve! It just keeps going! I love that and I hate that!",
      ],
      ["The turkeys don’t move! You move!", (c) => !c.got.turkey],
      ["Watch the ice by the bend! I didn’t!", (c) => c.cold],
      ["Dark already! I can hear the lake but I can’t see it!", (c) => c.night],
      [
        "Did you do the hill sprint? Do the hill sprint! Then sit down for an hour!",
      ],
      ["I once saw an owl on that branch! It judged my form!"],
    ],
  },
  {
    id: "odell",
    name: "Professor Odell",
    line: "Geologist. Thinks 1848 was this morning.",
    look: {
      top: "suit",
      coat: 0x8a5238,
      trim: 0x2f7a5a,
      pants: 0x6a6480,
      hat: "bucket",
      felt: 0xd8b48a,
      face: "beard",
      hairs: 0xb0a8be,
      skin: 0xa0664c,
      hair: "curls",
    },
    rounds: [
      [
        [-1762, 456],
        [-1808, 420],
        [-1890, 312],
        [-1808, 420],
      ],
      [
        [-1890, 312],
        [-1808, 420],
        [-1762, 456],
        [-1808, 420],
      ],
    ],
    pace: 1.4,
    post: [-1762, 456],
    hello:
      "Odell, geology. Forgive me, I was looking at the curb. It’s a very good curb.",
    again: [
      "Ah. A brief interval. Eleven thousandths of nothing.",
      "You again. Practically simultaneous.",
    ],
    back: [
      "You’ve been away. The hill has moved, though not so you’d notice.",
      "Welcome back. I’ve found a better curb.",
    ],
    says: [
      [
        "A galena cube! Lead ore. Lovely right angles. Don’t lick it. People ask.",
        (c) => !!c.got.galena,
      ],
      [
        "You have the trilobite. State fossil since 1985, and several hundred million years before that, simply around.",
        (c) => !!c.got.trilobite,
      ],
      [
        "The whole rocks and fossils case? My dear colleague.",
        (c) => c.sets.includes("rocks"),
      ],
      [
        "Is that a mastodon tooth? See the bumps? Twigs. A mammoth’s would be flat, for grass.",
        (c) => !!c.got.tooth,
      ],
      [
        "That animal is a Holocene mammal. So are you. No offense meant to either.",
        (c) => !!c.pet,
      ],
      [
        "A disguise as a rock would be more convincing, but I admire the wizard.",
        wears("hat", "wizard"),
      ],
      [
        "Everything you’re standing on was under ice, geologically about a minute ago.",
      ],
      [
        "Muir Knoll is a drumlin. A hill the ice made on its way through, like a thumb across butter.",
      ],
      [
        "There are starfish in the Capitol. In the stone. Senators walk over them every day.",
      ],
      [
        "Do go into the museum. The mastodon is made of two mastodons. It took a good deal of tact.",
      ],
      [
        "Snow. The youngest rock there is. Sort of. Don’t write that down.",
        (c) => c.cold,
      ],
      ["Late for me. I keep Cambrian hours.", (c) => c.night],
    ],
  },
  {
    id: "priya",
    name: "Priya",
    line: "Plays trumpet in the band. Never entirely stops marching.",
    look: {
      top: "suit",
      coat: 0xc5203a,
      trim: 0xfff6ec,
      pants: 0x2a2440,
      hat: "grad",
      felt: 0xfff6ec,
      hair: "long",
      hairs: 0x2e2034,
      skin: 0xc07e58,
      hand: "horn",
      shoes: 0xfff6ec,
    },
    rounds: [
      [
        [-2096, 432],
        [-2190, 420],
      ],
      [
        [-1890, 312],
        [-1990, 396],
        [-2096, 432],
        [-1990, 396],
      ],
    ],
    pace: 1.9,
    post: [-2096, 432],
    hello: "Priya, third trumpet. Left, left, sorry, it doesn’t switch off.",
    again: [
      "Left, right, oh, it’s you.",
      "Two more laps and I’m allowed to sit.",
    ],
    back: [
      "You missed rehearsal! You’re not in the band, but still!",
      "You’re back. I learned a high C. The neighbors know.",
    ],
    says: [
      [
        "That hat. Do you know what I’d do for that hat? Practice. Apparently.",
        wears("hat", "shako"),
      ],
      [
        "A tuba! We’re always short a tuba! Come Saturday!",
        wears("back", "tuba"),
      ],
      [
        "Your cub is marching in step. Look at him. He’s better than our back row.",
        pet("cub"),
      ],
      [
        "You found the sticks? The drum line’s been using pencils.",
        (c) => !!c.got.sticks,
      ],
      [
        "Game day! I can’t feel my lips and it’s not even noon!",
        (c) => c.scene === "gameday",
      ],
      ["It’s Saturday. If you hear brass, run toward it.", (c) => c.day === 6],
      [
        "After the game we play a whole other game. It’s been the Fifth Quarter since 1978.",
      ],
      [
        "“On, Wisconsin” was written for Minnesota first. We don’t bring it up. I just brought it up.",
      ],
      [
        "Valves freeze about now. You keep the mouthpiece in your pocket, like a hamster.",
        (c) => c.cold,
      ],
      [
        "You held off a whole wave of whatever those were? We’d have played you in.",
        (c) => c.zaps > 100,
      ],
    ],
  },
  {
    id: "theo",
    name: "Theo",
    line: "Computer science. It compiled, so he’s celebrating.",
    look: {
      top: "hoodie",
      coat: 0x2a2440,
      trim: 0x7addd6,
      pants: 0x364274,
      hat: "phones",
      felt: 0x7addd6,
      hair: "curls",
      hairs: 0x2e2034,
      skin: 0x6e443a,
      back: "pack",
      pack: 0x2f7a5a,
      face: "glasses",
    },
    rounds: [
      [
        [-1800, 166],
        [-1757, 159],
      ],
      [
        [-1757, 159],
        [-1700, 158],
        [-1757, 159],
        [-1800, 166],
      ],
    ],
    post: [-1800, 166],
    hello:
      "Theo. If I look tired, it’s because it’s fixed. I don’t know why it’s fixed.",
    again: [
      "Still works. Don’t breathe near it.",
      "Hey. No new bugs. That I know of.",
    ],
    back: [
      "You’re back. I rewrote everything. Then I put it back.",
      "Long time. I’ve had four coffees since. Today.",
    ],
    says: [
      [
        "A robot. Finally, somebody to ask about my merge conflict.",
        (c) => c.look.who === "robot",
      ],
      [
        "Does your small rover have an API? Don’t answer. I’ll be here all night.",
        pet("lunch"),
      ],
      [
        "Your trail is ones and zeros. I read some of it. There’s a typo.",
        wears("trail", "code"),
      ],
      [
        "Two in the morning is when the good commits happen. And the other ones.",
        (c) => c.hour < 5,
      ],
      [
        "Is that thing on your head picking up Wi-Fi? Turn a little. There.",
        wears("hat", "dish"),
      ],
      [
        "Forty-eight things in a glass case. That’s an array. You made an array.",
        (c) => c.finds > 24,
      ],
      [
        "Connor’s projects are up on the wall inside, if you want to see something finished.",
      ],
      ["Morgridge has seven floors and one stairwell everybody thinks in."],
      ["It’s not a bug if you put it on the tour."],
      [
        "The bus comes every eight minutes, or all at once in half an hour. It’s a distributed system.",
      ],
      ["Nice coat. Is it waterproof? Asking for my laptop.", (c) => c.wet],
    ],
  },
]
// ------------------------------------------------- more for the six from before
export const extras: Record<string, { back: string[]; says: Say[] }> = {
  abe: {
    back: [
      "You’ve returned. I kept your place.",
      "Good to see you. I’d get up.",
    ],
    says: [
      [
        "That’s my hat. No, keep it. It suits you. It suited me, but it suits you.",
        wears("hat", "stovepipe"),
      ],
      [
        "Somebody put earmuffs on me once. I don’t mind saying I missed them in the spring.",
        (c) => c.cold,
      ],
      [
        "A squirrel. You’ll want to keep that one away from my shoes.",
        pet("squirrel"),
      ],
      ["I was wondering where that penny went.", (c) => !!c.got.penny],
      [
        "You found the dome shingle. I was up here for that. October of 1916. Quite warm.",
        (c) => !!c.got.shingle,
      ],
      [
        "Every spring they climb into my lap in caps and gowns and whisper things. I’ve never repeated one.",
      ],
      ["There’s another of me in Hodgenville, Kentucky. We don’t write."],
      [
        "Night’s best. The hill goes quiet and it’s only me and the students who haven’t started the paper.",
        (c) => c.night,
      ],
      ["You sprinted up here? On purpose?", (c) => c.level > 5],
    ],
  },
  bucky: {
    back: [
      "(He throws both arms up. He remembers you. He remembers everybody.)",
    ],
    says: [
      [
        "(He sees your outfit. He sees his outfit. He points back and forth for some time.)",
        (c) => c.look.who === "bucky",
      ],
      [
        "(He puts his hand on his heart, then on the cub’s head. He needs a minute.)",
        pet("cub"),
      ],
      [
        "(He sniffs your cheese hat, thinks about it, and gives you a thumbs-up.)",
        wears("hat", "cheese"),
      ],
      [
        "(He mimes hiding. He mimes you finding him. He mimes being furious about it. He isn’t.)",
        (c) => c.bucky > 0,
      ],
      [
        "(He sees the papier-mâché head in your collection and covers his eyes. Baby pictures.)",
        (c) => !!c.got.head,
      ],
      ["(He does one push-up, looks around for the score, and does six more.)"],
      ["(He shivers, then remembers he’s mostly fur.)", (c) => c.cold],
      [
        "(He counts your medals on his fingers, runs out, and borrows yours.)",
        (c) => c.medals > 4,
      ],
    ],
  },
  driver: {
    back: [
      "Look who’s back. You still owe me a wave.",
      "Hey, hon. Same bus, different potholes.",
    ],
    says: [
      [
        "Pets ride free if they fit on your lap. The cow’s going to be a conversation.",
        pet("calf"),
      ],
      ["Pets ride free if they fit on your lap.", (c) => !!c.pet],
      [
        "You won a race out there? Not on my route you didn’t.",
        (c) => c.golds > 0,
      ],
      [
        "No, the tuba doesn’t need its own fare. It needs its own bus.",
        wears("back", "tuba canoe"),
      ],
      [
        "You kept a bus token. Haven’t seen one of those in years. Hang on to it.",
        (c) => !!c.got.token,
      ],
      [
        "Snow days, I go slow and everybody claps when we stop. Best crowd I get.",
        (c) => c.cold,
      ],
      [
        "Last run’s the good one. Everyone’s asleep or in love.",
        (c) => c.night,
      ],
      [
        "That Theo always runs for it. I always wait. Don’t tell him I always wait.",
      ],
    ],
  },
  maya: {
    back: [
      "You’re back! Grab a chair. Not that one.",
      "Hey! I’ve still got my notebook. Growth.",
    ],
    says: [
      [
        "You’re wearing a Terrace chair. That’s commitment, or theft.",
        wears("back", "chair"),
      ],
      [
        "You found all the chairs? Every one? They should name one after you.",
        (c) => c.chairs >= 12,
      ],
      [
        "Your duck knows every duck here. It’s a whole reunion.",
        pet("duck gosling"),
      ],
      [
        "Green’s for John Deere, orange is Allis-Chalmers, and yellow is the sun. I looked it up instead of studying.",
      ],
      ["Gus has been fishing since I got here. I’ve seen him catch a sock."],
      [
        "The chairs are put away for winter and I still come out and look at where they were.",
        (c) => c.cold,
      ],
      [
        "Sunset’s in a minute. Nobody talks. You’ll see.",
        (c) => c.hour > 17 && c.hour < 21,
      ],
      ["I had an exam this morning. Or it’s tomorrow. Let’s not find out."],
    ],
  },
  ro: {
    back: [
      "You came back. It’s clear tonight. It’s always clear when I say it is.",
      "Saturn asked about you.",
    ],
    says: [
      ["A jar of night sky. That’s where that part went.", (c) => !!c.got.lens],
      [
        "Look at you, leaving stars everywhere. I’ll have to redo the chart.",
        wears("trail", "stars fireflies"),
      ],
      ["Clouds. The telescope and I are playing cards.", (c) => c.wet],
      [
        "If it’s green up there, don’t adjust anything. Just stand still.",
        (c) => c.scene === "aurora",
      ],
      [
        "I used to look for something strange up there. Then it landed on the Capitol lawn.",
        (c) => c.zaps > 0,
      ],
      [
        "Finished in 1881, and people still line up to look through it. I’d like to age like that.",
      ],
      [
        "Your cat looked right at Polaris. They always know where north is.",
        pet("cat"),
      ],
      [
        "Daytime’s fine. There’s one star out. Don’t stare at it.",
        (c) => !c.night,
      ],
    ],
  },
}
// ------------------------------------------------------ talking to each other
// Said when both of them are within reach of each other.
export const chats: { who: [string, string]; lines: [0 | 1, string][] }[] = [
  {
    who: ["theo", "driver"],
    lines: [
      [0, "You waited!"],
      [1, "I did not. I was checking a mirror."],
      [0, "For four minutes?"],
      [1, "It’s a big mirror."],
    ],
  },
  {
    who: ["theo", "driver"],
    lines: [
      [1, "What’s it do, this app of yours?"],
      [0, "It tells you when the bus is coming."],
      [1, "I tell you when the bus is coming."],
      [0, "…It’s mostly for the buttons."],
    ],
  },
  {
    who: ["gus", "maya"],
    lines: [
      [1, "Catch anything?"],
      [0, "Caught a mood."],
      [1, "Is it a keeper?"],
      [0, "Threw it back."],
    ],
  },
  {
    who: ["gus", "maya"],
    lines: [
      [0, "Shh."],
      [1, "I didn’t say anything."],
      [0, "Your notebook’s loud."],
    ],
  },
  {
    who: ["june", "bucky"],
    lines: [
      [0, "Chin up. Perfect. Don’t move."],
      [1, "(Moves.)"],
      [0, "You’re very hard to draw."],
      [1, "(Flexes.)"],
    ],
  },
  {
    who: ["kit", "abe"],
    lines: [
      [0, "And this is Abe! He’s been here since 1909!"],
      [1, "Seventeen tours today."],
      [0, "Did he say something?"],
      [1, "Statues don’t talk, dear."],
    ],
  },
  {
    who: ["kit", "abe"],
    lines: [
      [1, "You could turn around, you know."],
      [0, "And miss their faces?"],
    ],
  },
  {
    who: ["walt", "lou"],
    lines: [
      [0, "You know any polka?"],
      [1, "I know one polka."],
      [0, "It’s the state dance."],
      [1, "It’s still one polka."],
    ],
  },
  {
    who: ["walt", "lou"],
    lines: [
      [1, "Any requests, Walt?"],
      [0, "Quieter."],
      [1, "That’s what you said last time."],
      [0, "I’m consistent."],
    ],
  },
  {
    who: ["odell", "priya"],
    lines: [
      [1, "Professor! Coming Saturday?"],
      [0, "To what?"],
      [1, "The game!"],
      [0, "Ah. I’ve seen one. It was 1983. It was fine."],
    ],
  },
  {
    who: ["odell", "priya"],
    lines: [
      [0, "Do you feel that? In the pavement?"],
      [1, "That’s the drum line."],
      [0, "Marvelous. I had it down as tectonic."],
    ],
  },
]
// ------------------------------------------------------------------- favors
// One thing leads to another: eight small jobs, right across the map and back.
export type Favor = Errand & { by: string; ask: Line[]; sound: SoundName }
const by = (id: string) => regulars.find((r) => r.id === id)!.post
const name = (id: string) => regulars.find((r) => r.id === id)!.name
const l = (id: string, text: string): Line => ({ who: name(id), text })
export const favors: Favor[] = [
  {
    id: "favor-1",
    by: "walt",
    name: "Something for Lou",
    sound: "coin",
    ask: [
      l(
        "walt",
        "You’ve got younger knees than me. Take these to Lou, down in Peace Park. Curds, still squeaking.",
      ),
      l(
        "walt",
        "He played for my wife’s birthday and wouldn’t take money. So.",
      ),
    ],
    goals: [
      {
        name: "Take Walt’s curds to Lou in Peace Park",
        at: by("lou"),
        reach: 6,
      },
    ],
    end: [
      l(
        "lou",
        "From Walt? He told everybody he hates my playing. Listen to that squeak.",
      ),
      l(
        "lou",
        "Hey, while you’re here. I’ve got a small paper problem. Ask me in a second.",
      ),
    ],
  },
  {
    id: "favor-2",
    by: "lou",
    name: "The set list",
    sound: "chalk",
    ask: [
      l(
        "lou",
        "Wind took my set list. Three pages, last seen headed for Library Mall like they had class.",
      ),
      l(
        "lou",
        "Grab them and take them to June, the one with the beret. She’s doing my poster.",
      ),
    ],
    goals: [
      {
        name: "Catch Lou’s set list around Library Mall",
        grab: [
          [-1180, -72],
          [-1236, -100],
          [-1206, -16],
        ],
        sound: "chalk",
      },
      { name: "Bring the pages to June", at: by("june"), reach: 6 },
    ],
    end: [
      l(
        "june",
        "Song three is just called “Curds.” Song four is called “More Curds.” I can work with this.",
      ),
      l(
        "june",
        "Done. See, he’s the one with the guitar. The other one is a duck.",
      ),
    ],
  },
  {
    id: "favor-3",
    by: "june",
    name: "Poster run",
    sound: "chalk",
    ask: [
      l(
        "june",
        "The poster needs to go where people look. Kit walks past everything on this campus twice a day.",
      ),
      l("june", "Backward, but still. Up on Bascom Hill. Don’t bend the duck."),
    ],
    goals: [
      {
        name: "Take the poster to Kit on Bascom Hill",
        at: by("kit"),
        reach: 6,
      },
    ],
    end: [
      l(
        "kit",
        "A concert! Free! With a duck! This is going right on the clipboard!",
      ),
      l(
        "kit",
        "One small thing. I started with twelve people on this tour. I’ve got eleven.",
      ),
    ],
  },
  {
    id: "favor-4",
    by: "kit",
    name: "Number twelve",
    sound: "whistle",
    ask: [
      l(
        "kit",
        "Tall, orange coat, asked about bait twice. I turned around, and I never turn around, and he was gone!",
      ),
      l("kit", "Try the lake? He kept saying “the lake.”"),
    ],
    goals: [
      {
        name: "Look for Kit’s lost visitor by the lake",
        at: by("gus"),
        reach: 6,
      },
    ],
    end: [
      l(
        "gus",
        "Tour? I thought she was walking me home. Nice girl. Loud for the fish.",
      ),
      l("gus", "I’m staying here. Tell her I graduated."),
    ],
  },
  {
    id: "favor-5",
    by: "gus",
    name: "Hot soup",
    sound: "sip",
    ask: [
      l(
        "gus",
        "See that runner, goes by like the bus is leaving? She’s never got a coat on. It hurts to watch.",
      ),
      l(
        "gus",
        "Take her this thermos. Lakeshore Path, down below the observatory. It’s soup. Don’t run with it.",
      ),
    ],
    goals: [
      {
        name: "Take the soup to Nia on the Lakeshore Path",
        at: by("nia"),
        reach: 6,
      },
    ],
    end: [
      l("nia", "Soup?! From the fishing man?! I thought he was mad at me!"),
      l(
        "nia",
        "It’s so good! I’m going to cry! I’m going to cry at a nine-minute pace!",
      ),
    ],
  },
  {
    id: "favor-6",
    by: "nia",
    name: "A very odd rock",
    sound: "grab",
    ask: [
      l("nia", "I tripped on this! It’s a rock! It’s warm! Rocks aren’t warm!"),
      l(
        "nia",
        "There’s a professor who looks at curbs! South, at Weeks Hall! He’ll know!",
      ),
    ],
    goals: [
      {
        name: "Show the warm rock to Professor Odell",
        at: by("odell"),
        reach: 6,
      },
    ],
    end: [
      l("odell", "Warm. Yellow. A faint squeak under pressure. Remarkable."),
      l(
        "odell",
        "This isn’t a rock. This is a cheese curd, and by the look of it, one of Walt’s.",
      ),
    ],
  },
  {
    id: "favor-7",
    by: "odell",
    name: "On tempo",
    sound: "notes",
    ask: [
      l(
        "odell",
        "I borrowed this metronome from the band to time some erosion. It was the wrong instrument, by several zeros.",
      ),
      l(
        "odell",
        "Would you return it to Priya? By the big arch. She’ll be the one walking in place.",
      ),
    ],
    goals: [
      {
        name: "Return the metronome to Priya by Memorial Arch",
        at: by("priya"),
        reach: 6,
      },
    ],
    end: [
      l(
        "priya",
        "He timed erosion? How’d that go? Never mind. This is perfect, we’ve got a gig.",
      ),
      l(
        "priya",
        "Somebody named Lou has a poster with a duck on it. The whole trumpet section wants in.",
      ),
    ],
  },
  {
    id: "favor-8",
    by: "priya",
    name: "Save Walt a seat",
    sound: "all",
    ask: [
      l(
        "priya",
        "Up on the Square, tonight. Lou, eight trumpets, and one polka. He’s been practicing the polka.",
      ),
      l(
        "priya",
        "It’s for the man with the curds. Go tell him to stand still for once.",
      ),
    ],
    goals: [
      {
        name: "Tell Walt about the concert on the Square",
        at: by("walt"),
        reach: 6,
      },
    ],
    end: [
      l("walt", "A polka. For me. Well."),
      l(
        "walt",
        "You know you walked the whole town to bring me back my own curds? That’s Madison for you.",
      ),
      l(
        "walt",
        "Here. They gave me this for forty-one years of milk. It’s a key to the city. It doesn’t open anything. You’ve already been everywhere.",
      ),
    ],
  },
]
export const KEY_ITEM = "hand:key"
