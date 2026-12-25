// Bots for the lake: wakesurfing, fishing and diving, played without a picture.
// npx esbuild scripts/water/play.ts --bundle --platform=node --format=esm --outfile=/tmp/water.mjs && node /tmp/water.mjs
const store: Record<string, string> = {}
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => void (store[k] = v),
  },
  innerWidth: 1200,
  innerHeight: 800,
  addEventListener() {},
  dispatchEvent() {},
})
import type { Craft, World } from "../../components/madison/vessel"
const prop = () => ({ at() {}, show() {}, drop() {} })
const engine = {
  make: prop,
  figure: () => ({ pose() {}, show() {}, drop() {} }),
  swarm: () => ({
    set(...a: number[]) {
      if (a.some((v) => !Number.isFinite(v))) throw new Error("not a number")
    },
    draw() {},
    drop() {},
  }),
  height: (_: number, z: number) => (z > -376 ? 1 : -4),
  mood: () => ({ dark: false, snow: 0 }),
}
async function run(
  name: string,
  make: (w: World) => Craft,
  mode: string,
  brain: (
    c: Craft,
    t: number,
    said: string[],
  ) => { x: number; y: number; keys: string[] },
  most = 400,
) {
  const said: string[] = [],
    c = make({
      engine,
      tops: null,
      look: {},
      mode,
      sfx() {},
      shout: (t: string) => said.push(t),
      say() {},
    } as unknown as World)
  let was = new Set<string>(),
    t = 0
  for (; t < most && !c.end(); t += 1 / 40) {
    const b = brain(c, t, said),
      now = new Set(b.keys),
      before = was
    const f = c.frame(1 / 40, t, {
      x: b.x,
      y: b.y,
      down: (k) => now.has(k),
      hit: (k) => now.has(k) && !before.has(k),
    })
    if (![...f.eye, ...f.look].every(Number.isFinite)) throw new Error("camera")
    was = now
  }
  const e = c.end()
  console.log(
    name.padEnd(22),
    e ? e.score : "no end",
    JSON.stringify(e?.rows ?? c.shown().rows),
    said.slice(0, 9).join(" / "),
  )
  c.drop()
}
const main = async () => {
  const { wakesurfing } = await import("../../components/madison/surf"),
    { angling } = await import("../../components/madison/angling"),
    { diving } = await import("../../components/madison/deep")
  for (let i = 0; i < 3; i++) {
    // Steers for the pocket by the meter, and takes off when it is going well.
    let last = 0
    await run("surf, careful", wakesurfing, "", (c, t) => {
      const s = c.shown(),
        bar = s.bar ?? 0.6
      const keys: string[] = []
      if (s.goal === "Let go of the rope" || (bar < 0.5 && t - last > 0.6)) {
        keys.push(" ")
        last = t
      }
      return {
        x:
          s.goal === "Steer onto the wave" ? 0.7 : Math.sin(t * 1.3 + i) * 0.35,
        y: bar < 0.55 ? 0.8 : bar > 0.98 ? -0.2 : 0,
        keys,
      }
    })
    await run("surf, showing off", wakesurfing, "", (c, t) => {
      const s = c.shown(),
        bar = s.bar ?? 0.6,
        beat = t % 5
      const keys: string[] = []
      if (s.goal === "Let go of the rope") keys.push(" ")
      if (beat > 3 && beat < 3.1) keys.push("shift")
      if (beat > 1 && beat < 1.1) keys.push(" ")
      return {
        x: beat < 1 ? 0.9 : beat < 2 ? 0 : -0.4,
        y: bar < 0.6 ? 0.8 : -0.3,
        keys,
      }
    })
    await run("surf, hands off", wakesurfing, "", (c) => ({
      x: c.shown().goal === "Steer onto the wave" ? 0.7 : 0,
      y: 0,
      keys: c.shown().goal === "Let go of the rope" ? [" "] : [],
    }))
  }
  for (const mode of ["pier", "boat"])
    for (const good of [true, false]) {
      let wind = 0
      await run(
        `fishing, ${mode}, ${good ? "good" : "clumsy"}`,
        angling,
        mode,
        (c, t) => {
          const s = c.shown(),
            g = s.goal ?? ""
          if (g.startsWith("Hold to wind")) {
            if (!wind) wind = t
            return {
              x: 0,
              y: 0,
              keys: s.bar !== undefined && s.bar > 0.9 ? [] : [" "],
            }
          }
          wind = 0
          if (g === "Now!") return { x: 0, y: 0, keys: [" "] }
          if (g.startsWith("Tap"))
            return { x: 0, y: 0, keys: t % 3 < 0.8 ? [" "] : [] }
          if (s.bar !== undefined && s.good && s.good[0] < 0.5) {
            const x = g.includes("left") ? 1 : g.includes("right") ? -1 : 0
            return good
              ? { x, y: 0, keys: s.bar < 0.74 ? [" "] : [] }
              : { x: 0, y: 0, keys: [" "] }
          }
          // Winding up says nothing, so go by the meter.
          return {
            x: 0,
            y: 0,
            keys: s.bar !== undefined && s.bar < 0.9 ? [" "] : [],
          }
        },
      )
    }
  for (const fast of [true, false])
    await run(`diving, ${fast ? "fast" : "slow"}`, diving, "", (c) => {
      const s = c.shown(),
        a = c.at(),
        [x, z] = s.to!,
        want = Math.atan2(x - a.x, z - a.z),
        off = ((want - a.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI,
        far = Math.hypot(x - a.x, z - a.z),
        home = z === -104,
        keys = home ? [" "] : far < 26 ? ["c"] : []
      if (fast && far > 12) keys.push("shift")
      return {
        x: Math.max(-1, Math.min(1, -off * 3)),
        y: Math.abs(off) < 0.6 && far > 1.6 ? 1 : 0,
        keys: far < 1.7 && !home ? ["c"] : keys,
      }
    })
}
void main()
