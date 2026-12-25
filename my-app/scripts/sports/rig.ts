// A stand-in for the city: enough of an engine for a sport to run on without a
// picture, and a clock to run it with. Whatever plays comes from the caller.
Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem() {} },
  document: { documentElement: { dataset: {} } },
  innerWidth: 1200,
  innerHeight: 800,
  addEventListener() {},
  dispatchEvent() {},
})
import {
  hands,
  type Field,
  type Frame,
  type Hands,
  type Sport,
} from "../../components/madison/play"

const thing = () => ({ at() {}, show() {}, drop() {}, pose() {} })
const bascom = (x: number) => 27 - 17 * Math.tanh((x + 1462) / 62) * 1
// Where the last game's things were put, so a bot can see them.
export let made: number[][] = [],
  people: { x: number; y: number; z: number }[] = []
const engine = {
  make: () => {
    const at: number[] = []
    made.push(at)
    return { ...thing(), at: (...a: number[]) => void Object.assign(at, a) }
  },
  figure: () => {
    const p = { x: 0, y: 0, z: 0 }
    people.push(p)
    return {
      ...thing(),
      pose: (q: typeof p) => void Object.assign(p, { x: q.x, y: q.y, z: q.z }),
    }
  },
  foot: () => 0,
  flash: () => {},
  swarm: () => ({
    set(...a: number[]) {
      if (a.some((v) => !Number.isFinite(v))) throw new Error("not a number")
    },
    draw() {},
    drop() {},
  }),
  height: (x: number, z: number) =>
    x > -1620 && x < -1300 && z > -140 && z < 0 ? bascom(x) : 10.8,
  mood: () => ({ dark: 0, snow: 0 }),
  lamps: () => [],
  trees: () => [],
  grass: () => null,
  spot: () => [0.5, 0.5, 5],
  empty() {},
  fell() {},
}
export function play(
  name: string,
  make: (w: Field) => Sport,
  brain: (
    f: Frame,
    t: number,
    k: Hands,
    said: string[],
  ) => {
    x?: number
    y?: number
    main?: boolean
    second?: boolean
    pick?: number
    held?: number
    fast?: boolean
    away?: boolean
  },
  most = 900,
  quiet = false,
) {
  made = []
  people = []
  const said: string[] = [],
    k = hands()
  let end: { score: number; rows: [string, string][] } | null = null
  const s = make({
    engine,
    ground: { low: () => null },
    body: [],
    hands: k,
    sound() {},
    shout: (x: string) => said.push(x),
    done: (r: typeof end) => (end = r),
  } as unknown as Field)
  let t = 0,
    f = s.frame(1 / 60, 0)
  for (; t < most && !end; t += 1 / 60) {
    const b = brain(f, t, k, said),
      main = !!b.main,
      second = !!b.second
    k.x = b.x ?? 0
    k.y = b.y ?? 0
    k.hits = main && !k.main ? 1 : 0
    k.lets = !main && k.main ? 1 : 0
    k.hits2 = second && !k.second ? 1 : 0
    k.main = main
    k.second = second
    k.pick = b.pick ?? -1
    k.held = b.held ?? -1
    k.fast = !!b.fast
    k.away = b.away ? 1 : 0
    f = s.frame(1 / 60, t)
    if (![...f.eye, ...f.look, f.fov].every(Number.isFinite))
      throw new Error(name + " camera")
  }
  const e = end as { score: number; rows: [string, string][] } | null
  if (!quiet || !e)
    console.log(
      name.padEnd(24),
      e ? e.score : "NO END",
      Math.round(t) + "s",
      JSON.stringify(e?.rows),
      said.slice(-7).join(" / "),
    )
  s.drop()
  return e
}
