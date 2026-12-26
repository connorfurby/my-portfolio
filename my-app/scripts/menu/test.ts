// Every game has one home in the menu. Run it after adding one:
//     bash scripts/dev/sim.sh scripts/menu/test.ts
import { aisles } from "../../components/madison/aisles"
import { games } from "../../components/madison/ladder"
import {
  corners,
  everything,
  gradedAs,
  worlds,
} from "../../components/madison/menu"
const seen = new Map<string, string>(),
  names = new Map<string, string>()
let bad = 0
const say = (s: string) => {
  bad++
  console.log(s)
}
for (const w of [...worlds, ...corners])
  for (const i of w.items) {
    if (seen.has(i.id)) say(`${i.id} is in ${seen.get(i.id)} and ${w.name}`)
    seen.set(i.id, w.name)
    const n = names.get(i.name)
    if (n) say(`"${i.name}" is the name of ${n} and ${i.id}`)
    names.set(i.name, i.id)
  }
for (const a of aisles)
  for (const [name, ids] of a.groups)
    for (const id of ids.split(" "))
      if (!id.startsWith("race:") && !seen.has(id))
        say(`${a.name}, ${name}: nothing is called ${id}`)
for (const i of everything)
  if (!seen.has(i.id) && !i.id.startsWith("door:") && !i.id.includes("@"))
    say(`${i.id} has no home`)
// A game with stars that no card leads to.
const led = new Set(everything.map((i) => gradedAs(i.id)))
const lost = games
  .filter((g) => !led.has(g.id) && !/^craft-/.test(g.id))
  .map((g) => g.id)
if (lost.length) say("no card for " + lost.join(", "))
console.log(worlds.map((w) => `${w.name} ${w.items.length}`).join(", "))
console.log(bad ? bad + " wrong" : "all in order")
