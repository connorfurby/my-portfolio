import type { Bubbles } from "./bubbles"
import type { Engine, Figure } from "./engine"
import { bodyOf, ease, stance, turned } from "./figures"
import { K } from "./life"
import { moodOf, type Mood } from "./moods"
import type { Near } from "./neighbors"
import { bumped, chatWith, nameOf } from "./strangers"
import type { Line } from "./story"
import type { Look } from "./wardrobe"
import type { Ground } from "./walk"

// What ordinary people on the sidewalk make of you: they wave back, join in,
// and have opinions about the hat. Never more than a couple at a time.
const { random, floor, hypot, atan2, max, min, abs, sin } = Math
const any = <T>(a: readonly T[]) => a[floor(random() * a.length)]
const hellos = [
    "Hey!",
    "Oh, hi!",
    "Hi! Do I know you?",
    "Hey there!",
    "Morning! Or whatever it is!",
    "Hi! Go Badgers!",
    "Hey! Love that for you!",
    "How’s it going?",
  ],
  joins = [
    "Oh, we’re doing this?",
    "Finally!",
    "I know this one!",
    "I have class, but okay!",
    "Wait for me!",
    "Is this a flash mob?",
  ],
  noticed: Record<string, string[]> = {
    "who:goose": [
      "Why is that goose dressed for class?",
      "Don’t make eye contact. Goose.",
    ],
    "who:turkey": [
      "The turkeys are getting bolder.",
      "It has a schedule. Look at it.",
    ],
    "who:rover": [
      "That rover’s a long way from lunch.",
      "Is that my sandwich?",
    ],
    "who:bucky": ["BUCKY!", "Do the push-ups!"],
    "who:golden": ["Is he… gold?", "I should’ve worn shades."],
    "who:snowman": [
      "Somebody built him really well.",
      "Hurry home, buddy, it’s warm out.",
    ],
    "who:robot": [
      "Computer science got one working.",
      "Beep. Sorry. Couldn’t help it.",
    ],
    "who:dino": ["Those arms! I can’t!", "Extinct? He looks fine to me."],
    "who:cow": [
      "Moo. Sorry. Everyone does that, don’t they?",
      "Is that a Holstein?",
    ],
    "who:astronaut": [
      "One small step for man, one big hill for you.",
      "Is it cold out there or in there?",
    ],
    "who:knight": [
      "Is the Renaissance fair in town?",
      "Watch the buses, sir knight.",
    ],
    "who:skeleton": ["Eat something, please.", "Finals week got another one."],
    "who:wedge": ["Did that cheese just wave at me?", "Aged to perfection."],
    "hat:cheese": ["Nice cheese.", "Is that a real wedge?"],
    "hat:crown": ["Your Majesty.", "Is there a king now?"],
    "hat:wizard": [
      "Can you do my midterm?",
      "A wizard! Taking the bus, probably.",
    ],
    "hat:viking": ["Wrong lake, friend.", "Row faster!"],
    "hat:propeller": ["Does it fly?", "I had one of those!"],
    "hat:halo": ["Well, somebody’s been good.", "It glows. It actually glows."],
    "hat:santa": ["Early! Or very late!", "I’ve been fine. Not good. Fine."],
    "hat:scoop": [
      "Now I want ice cream.",
      "It’s dripping. No, wait, it’s a hat.",
    ],
    "hat:loon": ["There’s a loon on your head.", "It looked at me."],
    "hat:dish": ["Can you get the game on that?", "How many channels?"],
    "hat:bird": ["City bird! Respect.", "Bascom Hill lost one."],
    "hat:tree": ["Do you need watering?", "Festive. Tall."],
    "hat:pirate": ["Arr. Sorry. Arr.", "Which lake’s the treasure in?"],
    "hat:shako": ["The band’s that way!", "Left! Left! Left, right, left!"],
    "hat:stovepipe": ["Four score!", "Hey, Abe’s out!"],
    "hat:fox": ["What does that hat say?", "Tiny ears. I’m fine. I’m fine."],
    "face:paint": ["Is there a game today?", "Which section are you in?"],
    "face:nose": ["Honk.", "Is the circus hiring?"],
    "face:snorkel": ["Lake’s that way.", "Expecting rain?"],
    "face:stars": ["Okay, rock star.", "I need those."],
    "back:tuba": ["Play something!", "That’s going to be a long hill."],
    "back:canoe": [
      "You know there’s a rack for those.",
      "Carrying it to the other lake?",
    ],
    "back:chair": ["Are you allowed to take that?", "Is this seat taken?"],
    "back:wheel": ["That’s so much cheese.", "Can I get a quarter pound?"],
    "back:wings": ["Did you… fly here?", "Watch the wings! Sorry!"],
    "back:butterfly": ["You’re beautiful!", "Is it migration already?"],
    "back:jet": ["Is that street legal?", "Take me with you."],
    "back:boombox": ["Turn it up!", "Turn it down!"],
    "back:shell": ["No rush, take your time.", "Turtle!"],
    "trail:hearts": ["Aww.", "Somebody’s having a day."],
    "trail:rainbow": [
      "There’s a rainbow coming out of you.",
      "Do you know about the rainbow?",
    ],
    "trail:confetti": ["Who’s cleaning that up?", "Happy birthday?"],
    "hand:trophy": ["What’d you win?", "Is that for the hill?"],
    "hand:finger": ["Number one!", "Number one in what?"],
    "hand:key": ["Is that the key to the city?", "Does it work?"],
  },
  pets: Record<string, string[]> = {
    dog: [
      "Can I pet your dog?",
      "Who’s this?!",
      "The state dog! That’s the state dog!",
    ],
    cat: ["Is that cat with you?", "That cat’s in charge, huh."],
    duck: ["You’ve got a duck.", "Sir, your duck."],
    cub: ["Is that a real badger?!", "Tiny Bucky!"],
    calf: ["That’s a cow.", "Is it… a small cow or far away?"],
    gosling: ["It’s so round!", "Keep it away from its parents."],
    squirrel: ["That squirrel owes me a bagel.", "You tamed one?!"],
    lunch: [
      "It’s so small! What does it deliver?",
      "One grape at a time, I guess.",
    ],
    fox: ["Was that a fox?!", "You have a FOX?"],
  },
  // Two people, in passing.
  overheard: [string, string][] = [
    ["Did you do the reading?", "I did a reading."],
    ["Is it uphill both ways?", "Only the ways I go."],
    ["I saw something on the Capitol lawn.", "Art or aliens?"],
    ["Which chair’s the good one?", "Orange. It’s always orange."],
    ["My bus app says two minutes.", "It’s said that since Tuesday."],
    ["Want to walk the lake?", "All of it?"],
    ["Curds?", "You had curds for breakfast."],
    [
      "I found one of those little museum things.",
      "Which one? Don’t tell me. Which one?",
    ],
    ["Is Bascom Hall open?", "The hill’s the hard part."],
    ["Somebody’s hiding Bucky again.", "Bucky’s hiding Bucky."],
    ["What’s on at the Orpheum?", "A resume, I think."],
    ["It’s getting dark at four.", "It’s getting dark at lunch."],
  ]
// Hands, while they are making a point: palms up, on the hips, or thrown in the
// air, and an ordinary sort of gesturing for an ordinary sort of talk.
function talks(
  s: { swing?: number[]; side?: number[]; flex?: number },
  cross: number,
  t: number,
  since: number,
) {
  const { swing: q, side: o } = s,
    in_ = min(1, since * 5)
  if (!q || !o) return
  s.flex = 0.9 * in_
  if (cross > 2) {
    s.flex = 0.8 + sin(t * 3.1) * 0.35
    q[2] = 0.55 + sin(t * 2.3) * 0.3
    q[3] = 0.15 + max(0, sin(t * 1.3 + 2)) * 0.6
    q[1] = sin(t * 1.7) * 0.06
    o[2] = -0.15 - sin(t * 1.9) * 0.12
  } else if (cross > 1) {
    q[2] = q[3] = (2.3 + sin(t * 9) * 0.25) * in_
    o[2] = -0.5 * in_
    o[3] = 0.5 * in_
  } else if (cross > 0) {
    // Fists on the hips.
    s.flex = 1.35 * in_
    q[2] = q[3] = -0.3 * in_
    o[2] = -0.75 * in_
    o[3] = 0.75 * in_
  } else {
    q[2] = q[3] = 0.55 * in_
    o[2] = -0.4 * in_
    o[3] = 0.4 * in_
  }
}
type Out = {
  i: number
  crowd: number
  body: Figure
  x: number
  y: number
  z: number
  yaw: number
  t: number
  long: number
  // Waving, or dancing whatever the visitor is dancing.
  mood: Mood | null
  lag: number
  // Having a word: how put out they are, 0 to 2, or 3 for a proper chat.
  cross?: number
}
export type Seen = {
  x: number
  y: number
  z: number
  yaw: number
  pace: number
  waving: boolean
  mood: string
  moodT: number
  look: Look
  pet: string
  quiet: boolean
}
export function passers(engine: Engine, ground: Ground, chat: Bubbles) {
  const { folk } = engine,
    list: number[] = []
  let out: Out[] = [],
    hush = 5,
    talk = 18,
    waved = false,
    danced = "",
    last = "",
    count = 0
  const headOf = (i: number, crowd: number) => () => {
    if (crowd !== folk.crowd()) return null
    const p = folk.at(i)
    return [p.x, p.y + 3.2, p.z] as const
  }
  const back = (o: Out) => {
    if (o.crowd === folk.crowd()) folk.give(o.i, o.x, o.z)
    o.body.drop()
  }
  // Walking people only: not on a bike, not already out.
  const near = (me: { x: number; y: number; z: number }, r: number) =>
    folk
      .near(me.x, me.z, r, list)
      .map((i) => ({ i, p: folk.at(i) }))
      .filter(
        ({ i, p }) =>
          !(p.kind >= K.bike && p.kind < K.bike + 2) &&
          abs(p.y - me.y) < 2.6 &&
          hypot(p.x - me.x, p.z - me.z) < r &&
          !out.some((o) => o.i === i),
      )
      .sort(
        (a, b) =>
          hypot(a.p.x - me.x, a.p.z - me.z) - hypot(b.p.x - me.x, b.p.z - me.z),
      )
  const turnOut = (
    i: number,
    me: { x: number; z: number },
    long: number,
    mood: Mood | null,
    lag: number,
  ) => {
    const p = folk.at(i)
    folk.take(i)
    out.push({
      i,
      crowd: folk.crowd(),
      body: engine.figure(bodyOf(0, 2 + p.seed)),
      x: p.x,
      y: ground.low(p.x, p.z) ?? p.y,
      z: p.z,
      yaw: atan2(me.x - p.x, me.z - p.z) + (random() - 0.5) * 2,
      t: 0,
      long,
      mood,
      lag,
    })
  }
  // Who they have met today, and who they keep walking into.
  const met = new Map<number, number>(),
    knocks = new Map<number, number>()
  let chatting: Out | null = null
  return {
    // Walked into, but not over.
    bumped(i: number, me: { x: number; y: number; z: number }) {
      if (out.length > 4 || out.some((o) => o.i === i)) return
      const { seed } = folk.at(i),
        n = knocks.get(seed) ?? 0
      knocks.set(seed, n + 1)
      turnOut(i, me, 2.1 + min(2, n) * 0.4, null, 0)
      out[out.length - 1].cross = min(2, n)
      chat.say("w" + i, bumped(n), headOf(i, folk.crowd()), n > 1)
    },
    // Somebody to stop and talk to, if they have stopped too.
    greet(
      me: { x: number; y: number; z: number; pace: number },
      offer: (d: number, r: number, n: Near) => void,
      go: (lines: Line[], then: () => void) => void,
      then: (tip: string | undefined, pay: number, who: string) => void,
    ) {
      if (me.pace > 0.6 || chatting) return
      const who = near(me, 2.6)[0]
      if (!who) return
      const { i, p } = who,
        seed = p.seed,
        n = met.get(seed) ?? 0
      // Last in line: anything else within reach is offered first.
      offer(0.96, 1, {
        key: "folk-" + i,
        label: n ? "Talk to " + nameOf(seed) : "Say hello",
        act: () => {
          turnOut(i, me, 600, null, 0)
          chatting = out[out.length - 1]
          chatting.cross = 3
          met.set(seed, n + 1)
          const told = chatWith(seed, n)
          go(told.lines, () => {
            if (chatting) chatting.long = chatting.t + 1.2
            chatting = null
            then(told.tip?.id, told.pay ?? 0, nameOf(seed))
          })
        },
      })
    },
    // How many people this one dance has pulled in.
    dancers: () => count,
    step(me: Seen, dt: number, time: number) {
      hush = max(0, hush - dt)
      talk = max(0, talk - dt)
      if (me.waving && !waved && !me.quiet) {
        near(me, 10)
          .slice(0, 2 + floor(random() * 2))
          .forEach(({ i }, k) => {
            turnOut(i, me, 2 + random() * 0.6, null, k * 0.25)
            if (k === 0 || random() < 0.3)
              chat.say("w" + i, any(hellos), headOf(i, folk.crowd()))
          })
        hush = max(hush, 3)
      }
      waved = me.waving
      // Something worth joining, once it has gone on for a moment.
      const mood = me.mood ? moodOf(me.mood) : undefined
      if (mood?.catching && me.moodT > 0.8 && !me.quiet) {
        const want = Math.min(7, floor(me.moodT / 0.9))
        if (danced !== me.mood) {
          danced = me.mood
          count = 0
        }
        if (count < want) {
          const next = near(me, 12)[0]
          if (next) {
            count++
            turnOut(next.i, me, 40, mood, random() * 0.2)
            if (count === 1 || random() < 0.35)
              chat.say("w" + next.i, any(joins), headOf(next.i, folk.crowd()))
          }
        }
      } else if (!me.mood) danced = ""
      if (!me.quiet && !hush && chat.busy() < 2) {
        const { look } = me,
          odd = (["who", "hat", "face", "back", "trail", "hand"] as const)
            .map((k) => k + ":" + look[k])
            .filter((k) => noticed[k]),
          lines = [
            ...odd.flatMap((k) => noticed[k]),
            ...(me.pet ? (pets[me.pet] ?? []) : []),
          ].filter((v) => v !== last),
          who = lines.length ? near(me, 6)[0] : undefined
        if (who) {
          last = any(lines)
          chat.say("w" + who.i, last, headOf(who.i, folk.crowd()))
          hush = 15 + random() * 14
        } else hush = 1.2
      }
      if (!me.quiet && !talk && !chat.busy()) {
        talk = 1.5
        const all = near(me, 15)
        for (const a of all) {
          const b = all.find(
            (v) => v.i !== a.i && hypot(v.p.x - a.p.x, v.p.z - a.p.z) < 2.6,
          )
          if (!b) continue
          const [p, q] = any(overheard),
            crowd = folk.crowd()
          chat.say("w" + a.i, p, headOf(a.i, crowd))
          setTimeout(() => {
            if (crowd === folk.crowd())
              chat.say("w" + b.i, q, headOf(b.i, crowd))
          }, 1900)
          talk = 34 + random() * 26
          break
        }
      }
      out = out.filter((o) => {
        if (o.crowd !== folk.crowd()) {
          o.body.drop()
          return false
        }
        o.t += dt
        const far = hypot(me.x - o.x, me.z - o.z)
        // Everybody goes back to what they were doing.
        if (
          o.t > o.long ||
          far > (o.cross === undefined ? 34 : 9) ||
          (o.mood && me.mood !== o.mood.id && o.t > 0.8)
        ) {
          back(o)
          return false
        }
        o.yaw = turned(o.yaw, atan2(me.x - o.x, me.z - o.z), ease(8, dt))
        const t = max(0, o.t - o.lag),
          m = o.mood?.at(me.moodT + o.lag),
          s = stance(
            {
              beat: 0,
              pace: 0,
              wave: !o.mood && o.cross === undefined && t > 0.2 ? 1 : 0,
            },
            time,
          )
        if (o.cross !== undefined) talks(s, o.cross, time + o.i, t)
        o.body.pose({
          x: o.x,
          y: o.y + (m?.lift ?? 0),
          z: o.z,
          yaw: o.yaw + (m?.turn ?? 0),
          pitch: m?.pitch ?? 0,
          roll: m?.roll ?? 0,
          floor: o.y,
          flex: m ? undefined : s.flex,
          swing: m?.swing ?? s.swing,
          side: m?.side ?? s.side,
        })
        return true
      })
    },
    drop() {
      out.forEach(back)
      out = []
    },
  }
}
export type Passers = ReturnType<typeof passers>
