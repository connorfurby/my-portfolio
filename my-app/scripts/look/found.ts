// A made-up save with about half of everything in it, for looking at the
// collections with something on the shelves:
//   scripts/dev/sim.sh scripts/look/found.ts > /tmp/found.json
//   SAVE=/tmp/found.json python3 scripts/dev/look.py ...
import { cards } from "../../components/madison/binder"
import { writeFileSync } from "fs"
import { fish } from "../../components/madison/angling"
import { everyone } from "../../components/madison/fieldbook"
import { treasures } from "../../components/madison/treasures"
import { everySkin } from "../../components/madison/kitroom"
import { finds } from "../../components/madison/satchel"
import { wild } from "../../components/madison/wildbook"

const now = Date.now(),
  some = <T extends { id: string }>(v: T[], f: (i: number) => unknown) =>
    Object.fromEntries(
      v.flatMap((t, i) => (((i * 7) % 11) % 2 ? [] : [[t.id, f(i)]])),
    )
writeFileSync(
  "/tmp/found.json",
  JSON.stringify({
    "madison-wild": some(wild, (i) => ({
      n: 1 + (i % 4),
      best: 1 + (i % 3),
      at: now - i * 9e6,
      ...(i % 13 ? {} : { gold: 1 }),
    })),
    "madison-gear": {
      got: some(everySkin(), (i) => now - i * 4e6),
      use: {},
      n: {},
    },
    "madison-cards": {
      own: Object.fromEntries(
        cards.filter((_, i) => i % 5).map((c, i) => [c.id, 1 + (i % 2)]),
      ),
      foil: { "w.mallard": 1, "f.x-lighthouse": 1 },
      packs: 9,
      played: 3,
      beat: { walt: 2, june: 1, dez: 1 },
    },
    "madison-satchel": {
      got: some(finds, (i) => [1 + (i % 5), now - i * 3e6]),
      day: "",
      bare: [],
      sets: [],
    },
    "madison-catches": some(fish, (i) => 1.5 + (i % 9)),
    "madison-treasures": {
      got: some(treasures, (i) => now - i * 5e6),
    },
    "madison-visitors": some(
      everyone.map((id) => ({ id })),
      (i) => ({ n: i * 3, met: 1 }),
    ),
  }),
)
