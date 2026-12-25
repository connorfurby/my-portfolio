// A runner that is good but not perfect, sent down every free running course.
// npx esbuild scripts/sports/vault.ts --bundle --platform=node --format=esm --outfile=/tmp/vault.mjs && node /tmp/vault.mjs [course] [runs] [level]
const [, , only, times = "3", level = "1"] = process.argv
const kept: Record<string, string> = {}
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept[k] ?? null,
    setItem: (k: string, v: string) => void (kept[k] = v),
  },
  addEventListener() {},
  dispatchEvent() {},
})
import { hands, type Field, type Frame } from "../../components/madison/play"
import { choose, menu, type Block } from "../../components/madison/planks"
import { freerun, seen } from "../../components/madison/vault"
import { step } from "../../components/madison/ladder"

const thing = () => ({ at() {}, show() {}, drop() {}, pose() {} })
const man = { y: 0 }
let cubes = 0
const engine = {
  make: (b: number[][]) => {
    cubes += b.length
    if (b.flat().some((v) => v !== undefined && !Number.isFinite(v)))
      throw new Error("a piece that is not a number")
    return thing()
  },
  figure: () => ({
    ...thing(),
    pose: (q: { y: number }) => void (man.y = q.y),
  }),
  swarm: () => ({
    set(...a: number[]) {
      if (a.some((v) => !Number.isFinite(v))) throw new Error("not a number")
    },
    draw() {},
    drop() {},
  }),
  height: (x: number, z: number) =>
    x > -1620 && x < -1300 && z > -140 && z < 0
      ? 27 - 17 * Math.tanh((x + 1462) / 62)
      : 40,
  empty() {},
}
for (const m of menu) {
  if (only && only !== "all" && m.id !== only) continue
  for (let run = 0; run < +times; run++) {
    choose(m.id)
    step("vault", +level)
    const k = hands(),
      said: string[] = [],
      where: string[] = []
    let end = null as { score: number; rows: [string, string][] } | null,
      f = null as Frame | null,
      t = 0,
      was: boolean = false,
      was2 = false,
      late = Math.random() * 0.25
    const s = freerun({
      engine,
      ground: { low: () => null },
      body: [],
      hands: k,
      sound() {},
      shout: (x: string) => {
        said.push(x)
        if (/Back to|round$|Jump it|Roll out/.test(x))
          where.push(`${seen.a.toFixed(0)}${x[0]}`)
      },
      done: (r: typeof end) => (end = r),
    } as unknown as Field)
    f = s.frame(1 / 60, 0)
    const label = (): string => f?.second ?? ""
    for (; t < 1500 && !end; t += 1 / 60) {
      const plan = seen.plan!,
        { a, s: at } = seen,
        decks = plan.blocks.filter((b) => !/bar|crate|wall|fan/.test(b.kind)),
        here = decks.find((b) => a > b.a0 - 0.3 && a < b.a1 + 0.3),
        next = decks.find((b) => b.a0 > a),
        sway = (b: Block) =>
          b.s +
          (b.kind === "sway"
            ? Math.sin((t + 0.4) * 1.1 + (b.at ?? 0)) * (b.way ?? 0)
            : 0),
        walls = plan.blocks.filter(
          (b) => b.kind === "wall" && a > b.a0 - 2 && a < b.a1,
        ),
        wall =
          walls.length > 1
            ? (walls.find((b) => (b.s - at) * Math.sin(t * 3) > 0) ?? walls[0])
            : walls[0],
        line = plan.lines.find((l) => l.from[0] > a - 1 && l.from[0] - a < 6),
        bar = plan.blocks.find(
          (b) => b.kind === "bar" && b.a0 > a && b.a0 - a < 2.4,
        ),
        edge = here ? here.a1 - a : 0,
        air =
          f!.second === "Flip" ||
          f!.second === "Roll" ||
          f!.main === "Kick off",
        off = f!.main === "Kick off"
      let x = here && edge > 1.5 ? sway(here) : next ? sway(next) : 0
      if (line) x = line.from[2]
      else if (wall && !off) x = wall.s + Math.sign(at - wall.s) * 0.4
      let jump = false
      if (f!.main === "Let go")
        // High bars, on the way up.
        jump =
          !line &&
          !plan.lines.some((l) => a > l.from[0] - 1 && a < l.to[0] + 1) &&
          man.y > -99 &&
          going(a)
      else if (off)
        jump = walls.length > 1 ? t % 0.42 < 0.1 : !!next && next.a0 - a < 5
      else if (here && !air)
        jump = !!next && edge < 0.7 + late * 2 && next.a0 - here.a1 > 0.6
      let wait = false
      if (next?.kind === "sway" && edge < 1.4 && here && !air)
        wait = Math.abs(sway(next) - at) > 1.6
      // Over the arm, whichever way it is pointing.
      if (here?.kind === "spin" && !air) jump ||= Math.random() < 0.05
      const main: boolean =
          (jump && !wait) || (was && label() === "Flip" && t % 1 < 0.9),
        second = (!!bar && t % 0.4 < 0.2) || f!.second === "Roll"
      k.y = wait ? 0 : 1
      k.x = Math.max(-1, Math.min(1, (x - at) * 1.4))
      k.hits = main && !was ? 1 : 0
      k.hits2 = second && !was2 ? 1 : 0
      k.main = main
      was = main
      was2 = second
      f = s.frame(1 / 60, t)
      if (![...f.eye, ...f.look, f.fov].every(Number.isFinite))
        throw new Error("camera")
    }
    const e = end as { score: number; rows: [string, string][] } | null
    console.log(
      m.id.padEnd(8),
      e ? String(e.score).padStart(5) : " none",
      e?.rows
        .slice(1)
        .map((r) => r.join(" "))
        .join(", "),
      "| trouble",
      where.join(" "),
    )
    // Anywhere that beat them three times over, and what is there.
    const many: Record<string, number> = {}
    for (const v of where)
      if (v.endsWith("B"))
        many[Math.round(parseInt(v) / 6)] =
          (many[Math.round(parseInt(v) / 6)] ?? 0) + 1
    for (const v of Object.keys(many))
      if (many[v] > 2)
        console.log(
          "   stuck near",
          +v * 6,
          seen
            .plan!.blocks.filter(
              (b) => b.a1 > +v * 6 - 16 && b.a0 < +v * 6 + 10,
            )
            .map(
              (b) =>
                `${b.kind} ${b.a0.toFixed(1)}-${b.a1.toFixed(1)} s${b.s.toFixed(1)} w${b.w.toFixed(1)} y${b.top.toFixed(1)}`,
            )
            .join(" | "),
          seen
            .plan!.bars.filter((b) => Math.abs(b[0] - +v * 6) < 12)
            .map((b) => "hang " + b.map((q) => q.toFixed(1)))
            .join(" "),
        )
    s.drop()
  }
}
let prev = 0
function going(a: number) {
  // Let go once the feet are well out in front.
  const up = a - prev
  prev = a
  const plan = seen.plan!,
    b = plan.bars.find((v) => Math.abs(v[0] - a) < 2.4)
  return !!b && up > 0 && a - b[0] > 1.35
}
