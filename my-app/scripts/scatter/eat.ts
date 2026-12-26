// Writes eateries.ts, everybody who hands something over a counter, so a list of
// them doesn't need every room in the city: sim.sh scripts/scatter/eat.ts. Run it
// after adding a shop, a bar or a restaurant.
import { writeFileSync } from "node:fs"
import { doors, tradeOf } from "../../components/madison/interiors"
import { kitchenOf } from "../../components/madison/larder"
import { shops } from "../../components/madison/street"
import { venues } from "../../components/madison/storefronts"

const tones = [
    0x2f4a7a, 0x8a2f3a, 0x2f6a4a, 0x7a4a2a, 0x5a3a7a, 0x2f6a7a, 0xb0642a,
  ],
  seen = new Set<string>(),
  rows = doors().flatMap((d, i) => {
    if (d.id.startsWith("in-") && !/nick|gordon|rhetas/.test(d.id)) return []
    if (!kitchenOf(d.id, tradeOf(d.id)) || seen.has(d.id)) return []
    seen.add(d.id)
    const v =
      venues.find((v) => v.name === d.name) ??
      shops.find(
        (s) => "shop-" + s.name.toLowerCase().replace(/\s/g, "-") === d.id,
      )
    return [
      `  [${JSON.stringify(d.id)}, ${JSON.stringify(d.name)}, ${JSON.stringify(tradeOf(d.id))}, ${
        v?.band ?? tones[i % tones.length]
      }, ${v?.ink ?? 0xfff6e6}],`,
    ]
  })
writeFileSync(
  "components/madison/eateries.ts",
  `// Written by scripts/scatter/eat.ts: the door, the name, the trade and its colors.
export const eateries: [string, string, string, number, number][] = [
${rows.join("\n")}
]
`,
)
console.log(rows.length)
