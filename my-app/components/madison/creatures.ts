import { bodyOf, looks } from "./beasts"
import type { Bit } from "./engine"
import type { Beast } from "./wildbook"

// What a page of the wildlife book needs: the animal as one lump, and a word
// about where to look for it.
export const bitsFor = (b: Beast): Bit[] =>
  bodyOf(b.look, /^(leaf|moth|bat|dart)$/.test(looks(b.look).plan)).flatMap(
    (l) => l.bits,
  )
const where: Record<string, string> = {
  l: "on lawns",
  w: "under trees",
  s: "along the shore",
  o: "out on the water",
  r: "on streets and sidewalks",
  g: "round flowers",
  n: "at street lamps after dark",
  a: "overhead",
  t: "on tree trunks",
  h: "up on lamp posts",
  z: "at Henry Vilas Zoo",
}
const seasons: Record<string, string> = {
  S: "spring",
  U: "summer",
  F: "fall",
  W: "winter",
}
const and = (v: string[]) =>
  v.length < 2 ? (v[0] ?? "") : v.slice(0, -1).join(", ") + " and " + v.at(-1)
export const hint = (b: Beast) => {
  const at = and(
      b.at
        .split("")
        .slice(0, 2)
        .map((c) => where[c]),
    ),
    in_ =
      b.when.length === 4
        ? ""
        : ", in " + and(b.when.split("").map((c) => seasons[c])),
    hour =
      b.hours === "n" ? ", only after dark" : b.hours === "d" ? ", by day" : ""
  return `Look ${at}${in_}${hour}.`
}
