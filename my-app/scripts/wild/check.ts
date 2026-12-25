// Every animal in the book can be built, has a line to say and is only in there
// once. Bundle with esbuild and run in node.
import { bodyOf, known, looks } from "../../components/madison/beasts"
import { WILD } from "../../components/madison/tamed"
import { wild } from "../../components/madison/wildbook"

const wrong: string[] = [],
  seen: Record<string, boolean> = {}
wild.forEach((b) => {
  if (seen[b.id]) wrong.push(b.id + " is in twice")
  seen[b.id] = true
  if (!known(looks(b.look).plan)) return wrong.push(b.id + " has no body")
  const limbs = bodyOf(b.look)
  if (
    !limbs.length ||
    limbs.some((l) =>
      l.bits.some((c) => c.slice(0, 7).some((v) => !Number.isFinite(v))),
    )
  )
    wrong.push(b.id + " doesn’t build")
  if (!b.line || !(b.rare > 0) || !(b.size > 0) || /[^lwsorgnathz]/.test(b.at))
    wrong.push(b.id + " has a bad row")
})
if (WILD !== wild.length)
  wrong.push(`tamed.ts says ${WILD}, the book has ${wild.length}`)
console.log(
  wrong.length ? wrong.join("\n") : `${wild.length} animals, all well`,
)
