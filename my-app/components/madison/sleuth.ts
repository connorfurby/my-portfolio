import type { Limb } from "./engine"
import { edge, saw } from "./ladder"
import { cheer, type Field, type P2, type Sport } from "./play"
import { folk, probe, romp } from "./romp"
import { dressed, whole } from "./wardrobe"

// A new one every day, the same for everybody. Somebody on Library Mall did it. Five
// people saw something. Nobody saw everything.
const { sin, max, floor, ceil, atan2 } = Math
const TONES = [0xf2c9a0, 0xe0a878, 0xb87a50, 0x8a5638, 0xf6d8b8]
const CRIMES = [
  ["Who ate the wedding cake?", "ate all four tiers of it"],
  ["Who put the couch on the roof?", "said it looked lonely down here"],
  ["Who let the turkeys into the library?", "only wanted them to have a card"],
  ["Who dyed the fountain red?", "thought it was the other fountain"],
  [
    "Who took the band’s only tuba?",
    "just wanted to know if it would fit in a canoe",
  ],
  [
    "Who swapped every left shoe in the lost and found?",
    "has a system, apparently",
  ],
  ["Who taught the parrot to say that?", "didn’t think anybody’d ever ask it"],
  ["Who moved Lot 60?", "won’t say where"],
  ["Who mailed the dean a goose?", "used too few stamps"],
  ["Who bought every cheese curd in town?", "is not even sorry"],
]
const COLORS: [string, number][] = [
    ["red", 0xd8303a],
    ["blue", 0x3a7ae0],
    ["green", 0x3aa05a],
    ["yellow", 0xffc83a],
  ],
  HATS = [
    ["beanie", "a beanie"],
    ["cap", "a cap"],
    ["none", "no hat"],
  ] as const,
  NAMES = "Marge Otis Wendell Pru Lars Dot Hank Inez Gus Fern Milt Opal".split(
    " ",
  )
// The same numbers for everybody, all day.
const roll = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
type Suspect = { coat: number; hat: number; pants: number; name: string }
type Clue = { says: string; note: string; fits(s: Suspect): boolean }
export function sleuthing(w: Field): Sport {
  const { hands: k } = w,
    now = new Date(),
    day = now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate(),
    rnd = roll(day * 97 + floor(edge(9.99)) * 7919),
    pick = <T>(a: readonly T[]) => a[floor(rnd() * a.length)],
    crime = CRIMES[(day + floor(edge(9.99))) % CRIMES.length],
    many = 8 + floor(edge(5)),
    r = romp(w, {
      at: [-1240, -58],
      yaw: -0.6,
      run: 6.6,
      sprint: 9.6,
      far: 6.6,
      up: 3.6,
      jump: 0,
    }),
    { me, f, bits } = r
  // Different from each other in at least one way somebody could mention.
  const cast: Suspect[] = [],
    names = [...NAMES].sort(() => rnd() - 0.5)
  for (let q = 0; cast.length < many && q < 400; q++) {
    const s = {
      coat: floor(rnd() * 4),
      hat: floor(rnd() * 3),
      pants: floor(rnd() * 4),
      name: names[cast.length % names.length],
    }
    if (
      !cast.some(
        (c) => c.coat === s.coat && c.hat === s.hat && c.pants === s.pants,
      )
    )
      cast.push(s)
  }
  const it = pick(cast),
    // Everything true that could be said, vaguest first when it's meant to be hard.
    all: Clue[] = [
      ...COLORS.flatMap(([n], i): Clue[] => [
        {
          says:
            i === it.coat
              ? `“The sweater was ${n}. Definitely ${n}.”`
              : `“It wasn’t a ${n} sweater, I know that.”`,
          note: `${i === it.coat ? "" : "not "}${n} sweater`,
          fits: (s) => (s.coat === i) === (i === it.coat),
        },
        {
          says:
            i === it.pants
              ? `“I only saw the legs. ${n[0].toUpperCase() + n.slice(1)}.”`
              : `“Not ${n} trousers. I’d have said something.”`,
          note: `${i === it.pants ? "" : "not "}${n} legs`,
          fits: (s) => (s.pants === i) === (i === it.pants),
        },
      ]),
      ...HATS.map(([, n], i): Clue => ({
        says:
          i === it.hat
            ? `“They had ${n} on. I noticed.”`
            : `“Well, it wasn’t somebody with ${n}.”`,
        note: `${i === it.hat ? "" : "not "}${n}`,
        fits: (s) => (s.hat === i) === (i === it.hat),
      })),
    ],
    left_ = (cs: Clue[]) =>
      cast.filter((s) => cs.every((c) => c.fits(s))).length
  // Five clues that between them leave one person, and no two of them alone do.
  let clues: Clue[] = []
  for (let q = 0; q < 600; q++) {
    const five = [...all].sort(() => rnd() - 0.5).slice(0, 5)
    if (left_(five) !== 1) continue
    clues = five
    if (five.every((_, i) => left_(five.slice(0, i)) > 1 || i > 3)) break
  }
  if (clues.length < 5)
    clues = [...all].sort((a, b) => left_([a]) - left_([b])).slice(0, 5)
  const spots = r.strew(many + 5, [-1250, -62], 46, 7, 5),
    look = (i: number): Limb[] =>
      i < many
        ? dressed(
            whole({
              top: "sweater",
              coat: COLORS[cast[i].coat][1],
              trim: COLORS[cast[i].coat][1],
              hat: HATS[cast[i].hat][0],
              felt: 0xe8e0f0,
              pants: COLORS[cast[i].pants][1],
              skin: TONES[i % 5],
            }),
          )
        : dressed(
            whole({
              top: "coat",
              coat: 0x6a6480,
              trim: 0x6a6480,
              hat: "none",
              pants: 0x4a4460,
              skin: TONES[(i * 2) % 5],
            }),
          ),
    them = folk(r, spots.length, spots, look),
    // In case the mall was crowded.
    people = them.list
      .slice(0, many)
      .map((q, i) => ({ q, s: cast[i], out: false })),
    seen = them.list
      .slice(many)
      .map((q, i) => ({ q, c: clues[i], told: false })),
    guilty = people.find((p) => p.s === it)
  let t = 0,
    over = 0,
    wrong = 0,
    talk = 0
  const notes: string[] = []
  w.shout(crime[0])
  w.engine.empty([-1320, -1180, -125, -5])
  return {
    frame(dt, time) {
      if (!over) t += dt
      talk = max(0, talk - dt)
      r.step(dt, time, 1, !!over)
      let who: (typeof people)[0] | null = null,
        eye: (typeof seen)[0] | null = null,
        d0 = 2.6
      for (const p of people) {
        const d = r.far(p.q.x, p.q.z)
        if (d < d0 && !p.out) {
          d0 = d
          who = p
          eye = null
        }
        p.q.yaw =
          d < 6
            ? atan2(me.x - p.q.x, me.z - p.q.z)
            : p.q.yaw + sin(time * 0.5 + p.q.seed) * dt * 0.4
        them.draw(p.q, time, { hold: d < 2.6 ? 0.4 : 0 })
      }
      for (const p of seen) {
        const d = r.far(p.q.x, p.q.z)
        if (d < d0) {
          d0 = d
          eye = p
          who = null
        }
        p.q.yaw = atan2(me.x - p.q.x, me.z - p.q.z)
        them.draw(p.q, time, { wave: !p.told && d < 20 ? 1 : 0 })
      }
      const told = seen.filter((p) => p.told)
      if (k.hits && eye && !over) {
        w.sound("tap")
        w.shout(eye.c.says)
        if (!eye.told) {
          eye.told = true
          notes.push(eye.c.note)
          saw(true)
        }
      }
      if (k.hits2 && who && !over && talk <= 0) {
        talk = 1
        if (who === guilty) {
          over = 0.01
          const score = max(
            100,
            floor(
              900 - t * 3.4 - wrong * 170 + (seen.length - told.length) * 60,
            ),
          )
          saw(true, 3)
          w.sound("all")
          cheer(bits, who.q.x, who.q.y + 2, who.q.z, 50)
          w.shout(`${who.s.name} did it`)
          w.done({
            score,
            text: `It was ${who.s.name}, who ${crime[1]}. Case closed until tomorrow.`,
            rows: [
              ["Time", `${floor(t)}s`],
              ["Witnesses", `${told.length} of ${seen.length}`],
              ["Wrong names", String(wrong)],
            ],
          })
        } else {
          wrong++
          who.out = true
          saw(false, 3)
          w.sound("gasp")
          w.shout(`${who.s.name} has never been so insulted`, true)
          if (wrong >= 3) {
            over = 0.01
            w.done({
              score: 0,
              text: `Three wrong names. It was ${it.name}, who ${crime[1]}. They’ve left town.`,
              rows: [
                ["Time", `${floor(t)}s`],
                ["Witnesses", `${told.length} of ${seen.length}`],
                ["Wrong names", String(wrong)],
              ],
            })
          }
        }
      }
      if (!over && t > 240) {
        over = 0.01
        w.done({
          score: 0,
          text: `The trail’s gone cold. For the record, it was ${it.name}.`,
          rows: [
            ["Time", "240s"],
            ["Witnesses", `${told.length} of ${seen.length}`],
            ["Wrong names", String(wrong)],
          ],
        })
      }
      bits.draw(dt, -1e9, (put) => {
        for (const p of seen) {
          const y = p.q.y + 2.3 + sin(time * 3 + p.q.seed) * 0.08,
            ink = p.told ? 0x6a6480 : 0x7addd6
          // A question mark, near enough.
          for (const [a, b] of [
            [-0.16, 0.56],
            [0, 0.66],
            [0.16, 0.56],
            [0.16, 0.4],
            [0, 0.28],
            [0, 0],
          ] as P2[])
            put(
              p.q.x + a * Math.cos(r.cam) * -1,
              y + b,
              p.q.z + a * sin(r.cam),
              0.13,
              ink,
              1,
            )
        }
        for (const p of people) {
          // Easy levels cross off whoever it can't be.
          const could = told.every((c) => c.c.fits(p.s))
          if (p.out) put(p.q.x, p.q.y + 2.4, p.q.z, 0.22, 0x5a5468, 0.5)
          else if (edge() < 0.3 && told.length)
            put(
              p.q.x,
              p.q.y + 2.4,
              p.q.z,
              could ? 0.26 : 0.12,
              could ? 0xffd04a : 0x5a5468,
              1,
            )
        }
        const near = who ?? eye
        if (near)
          r.ring(
            put,
            near.q.x,
            near.q.z,
            near.q.y,
            1,
            who ? 0xff8a5a : 0x7addd6,
            time,
            14,
          )
      })
      const ask = seen.find((p) => !p.told)
      probe.to = ask
        ? { x: ask.q.x, z: ask.q.z }
        : (() => {
            const p = people.find(
              (p) => !p.out && told.every((c) => c.c.fits(p.s)),
            )
            return p ? { x: p.q.x, z: p.q.z } : null
          })()
      probe.n =
        eye && !eye.told
          ? 1
          : who && !ask && told.every((c) => c.c.fits(who!.s))
            ? 2
            : 0
      f.big = `${told.length}/${seen.length}`
      f.small = over
        ? ""
        : `${who ? `${who.s.name}. ` : ""}${notes.length ? notes.join(", ") : "Find the people with something to say"}. ${ceil(t)}s`
      f.main = over ? "" : eye ? (eye.told ? "Again?" : "Ask") : ""
      f.second = over ? "" : who ? "Accuse" : ""
      return f
    },
    drop() {
      w.engine.empty(null)
      r.drop()
    },
  }
}
