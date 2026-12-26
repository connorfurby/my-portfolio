// Plays the card game against itself: that it always ends, that somebody good beats
// somebody who isn't, that no side is much better than another, and that every card
// says what it is.
//     scripts/dev/sim.sh scripts/cards/test.ts [games]
Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem() {} },
  document: { documentElement: { dataset: {} }, createElement: () => ({}) },
  addEventListener() {},
  dispatchEvent() {},
  innerWidth: 1200,
})
import {
  build,
  cards,
  cardOf,
  pictured,
  say,
  sideIds,
  SIZE,
  studio,
  words,
  type Side,
} from "../../components/madison/binder"
import { act, deal, think, type Table } from "../../components/madison/duel"
import { sharks, handOf } from "../../components/madison/sharks"
const N = +(process.argv[2] ?? 60)
let long = 0,
  turns = 0,
  games = 0
const play = (a: string[], b: string[], ga: number, gb: number) => {
  let t: Table = deal(a, b),
    n = 0
  while (t.over < 0 && n++ < 1200)
    t = act(t, think(t, (t.need >= 0 ? t.need : t.turn) ? gb : ga)).t
  if (t.over < 0) throw Error("never ends")
  long = Math.max(long, t.n)
  turns += t.n
  games++
  return t.over
}
const all = Object.fromEntries(cards.map((c) => [c.id, 2]))
void studio().then(() => {
  const ids = new Set<string>()
  for (const c of cards) {
    if (ids.has(c.id)) console.log("TWICE", c.id)
    ids.add(c.id)
    if (!c.name || !c.line) console.log("NO WORDS", c.id, c.name)
    const d = pictured(c)
    if (!d.img && !d.bits?.length && !d.limbs?.length)
      console.log("NO PICTURE", c.id)
    if (c.kind !== "who" && !words(c).trim()) console.log("SAYS NOTHING", c.id)
    if (c.kind === "who")
      for (const m of c.moves)
        for (const f of m.fx) if (!say(f)) console.log("SAYS NOTHING", c.id, f)
  }
  console.log(
    cards.length,
    "cards",
    [1, 2, 3, 4, 5]
      .map((r) => cards.filter((c) => c.rare === r).length)
      .join(" "),
  )
  // Side against side, commons and uncommons only.
  for (const top of [2, 5]) {
    const decks = sideIds.map((s) => build(all, [s], top))
    decks.forEach(
      (d, i) => d.length !== SIZE && console.log("SHORT", sideIds[i], d.length),
    )
    console.log("up to", top)
    decks.forEach((a, i) => {
      const row = decks.map((b, j) => {
        if (i === j) return "  - "
        let w = 0
        for (let g = 0; g < N; g++) w += play(a, b, 1, 1) === 0 ? 1 : 0
        return String(Math.round((w / N) * 100)).padStart(3) + "%"
      })
      console.log(sideIds[i].padEnd(6), row.join(" "))
    })
  }
  const d = build(all, ["lake", "woods"] as Side[], 2)
  let w = 0
  for (let g = 0; g < N * 2; g++) w += play(d, d, 1, 0) === 0 ? 1 : 0
  console.log("good against hopeless", Math.round((w / N / 2) * 100) + "%")
  // The deck everybody starts with, against each of them.
  const mine =
    "w.mallard w.mallard w.painted-turtle w.painted-turtle w.canada-goose f.x-lily-pad f.x-lily-pad g.gnome.rower w.gray-squirrel w.gray-squirrel w.white-tailed-deer w.wild-turkey g.gnome.forager t.curd t.curd f.x-battery f.x-sticky-note f.x-sticky-note f.scooter at.terrace".split(
      " ",
    )
  for (const s of sharks) {
    const h = handOf(s)
    if (h.length !== SIZE || h.some((c) => !cardOf(c)))
      console.log("BAD DECK", s.id, h.length)
    let w = 0,
      b = 0
    for (let g = 0; g < N; g++) {
      w += play(mine, h, 0.9, s.good) === 0 ? 1 : 0
      b += play(build(all), h, 0.9, s.good) === 0 ? 1 : 0
    }
    console.log(
      s.id.padEnd(12),
      "starter wins",
      Math.round((w / N) * 100) + "%,",
      "best deck",
      Math.round((b / N) * 100) + "%",
    )
  }
  console.log("turns", (turns / games).toFixed(1), "longest", long)
})
