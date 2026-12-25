// Plays laser tag by itself, to see how hard it is and whether anybody gets
// stuck. From the app folder:
//     esbuild scripts/battle/tag.ts --bundle --platform=node --format=esm --outfile=/tmp/tag.mjs
//     node /tmp/tag.mjs teams|flags|free|range [runs] [level 1 to 10] [skill 0 to 1] [site] [kit]
import fs from "node:fs"
import zlib from "node:zlib"
import { sites } from "../../components/madison/invaders"
import { still } from "../../components/madison/siege"
import { tag, type Play } from "../../components/madison/tag"
import { topsOf } from "../../components/madison/tops"
import { loadGround } from "../../components/madison/walk"

const g_ = globalThis as unknown as { fetch: unknown; localStorage: unknown }
g_.fetch = async () => {
  const b = fs.readFileSync("public/map/walk.bin.gz")
  return {
    ok: true,
    arrayBuffer: async () =>
      b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
  }
}
g_.localStorage = { getItem: () => null, setItem: () => {} }
let s = 11
const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
Math.random = rand
const [
    play = "teams",
    runs = "3",
    level = "4",
    skill = "0.6",
    only,
    arms = "rifle,confetti",
  ] = process.argv.slice(2),
  sharp = Number(skill),
  { sin, cos, hypot, atan2, PI, abs, min, max } = Math,
  wrap = (a: number) => ((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
const main = async () => {
  const ground = await loadGround(),
    raw = new Uint8Array(
      zlib.gunzipSync(fs.readFileSync("public/map/tops.bin.gz")),
    )
  for (let j = 0; j < 1050; j++)
    for (let k = j * 2650 + 1; k < (j + 1) * 2650; k++)
      raw[k] = (raw[k] + raw[k - 1]) & 255
  const tops = topsOf(raw)
  let alive = 0
  const made = () => {
    alive++
    return { at() {}, show() {}, drop: () => void alive-- }
  }
  for (const site of sites) {
    if (only && only !== "all" && site.id !== only) continue
    const flat = ground.low(site.at[0], site.at[1]) ?? 10,
      out: string[] = []
    let spent = 0,
      frames = 0,
      worst = 0,
      still_ = 0
    for (let r = 0; r < Number(runs); r++) {
      let over: boolean | null = null
      const g = tag({
          engine: {
            height: (x: number, z: number) => ground.low(x, z) ?? flat,
            make: made,
            figure: () => ({ ...made(), pose() {} }),
            swarm: () => ({ set() {}, draw() {}, drop() {} }),
            empty() {},
            traffic() {},
            fell() {},
          } as never,
          ground,
          tops,
          site,
          play: play as Play,
          hard: (Number(level) - 1) / 9,
          kit: arms.split(","),
          look: { hat: "none", coat: "none", pants: "none" } as never,
          first: false,
          sfx() {},
          shout() {},
          news() {},
          over: (won) => void (over = won),
        }),
        h = still(),
        dt = 1 / 30
      g.begin()
      let t = 0,
        side = 1,
        ex = 0,
        ey = 0,
        turn = 0
      const was = g.folk.map((f) => [f.x, f.z, 0])
      while (over === null && t < 600) {
        t += dt
        const me = g.at(),
          foes = [
            ...g.folk.filter((f) => f.team !== 0 && f.down <= 0),
            ...g.plates.filter((p) => !p.bucky),
          ],
          near = foes
            .map((f) => ({ f, d: hypot(f.x - me.x, f.z - me.z) }))
            .sort((a, b) => a.d - b.d)[0]
        h.turn = h.tip = 0
        h.fire = h.aim = h.run = false
        if (rand() < dt * 1.3) side = -side
        if (rand() < dt * 3) {
          ex = (rand() - 0.5) * 0.14 * (1.1 - sharp)
          ey = (rand() - 0.5) * 0.08 * (1.1 - sharp)
        }
        if (near) {
          const dx = near.f.x - me.eye[0],
            dz = near.f.z - me.eye[2],
            dy = near.f.y + ("hp" in near.f ? 1.4 : 0.5) - me.eye[1],
            off = wrap(atan2(dx, dz) + ex - me.yaw),
            fast = (2.4 + sharp * 5) * dt
          h.turn = -max(-fast, min(fast, off))
          h.tip = max(
            -fast,
            min(fast, -atan2(dy, hypot(dx, dz)) + ey - me.pitch),
          )
          h.fire = abs(off) < 0.06 + 0.7 / near.d && near.d < 50
          h.x = side * 0.7
          h.y = near.d > 18 ? 0.8 : near.d < 7 ? -0.6 : 0
          if (play === "range") h.x = h.y = 0
        }
        const goal = g.told().goal
        if (goal && (!near || near.d > 5)) {
          const a = wrap(atan2(goal.x - me.x, goal.z - me.z) - me.yaw)
          h.x = -sin(a)
          h.y = cos(a)
        }
        // Round whatever is in the way.
        if (hypot(me.x - was[0][0], me.z - was[0][1]) < 0.02 && rand() < 0.1)
          turn = 1
        if (turn > 0) {
          turn -= dt
          h.x = side
          h.y = -0.3
        }
        const a0 = performance.now()
        g.frame(dt, h)
        const c = performance.now() - a0
        spent += c
        frames++
        if (frames > 60) worst = max(worst, c)
        g.folk.forEach((f, i) => {
          if (!Number.isFinite(f.x + f.y + f.z + f.yaw)) throw Error("lost one")
          if (hypot(f.x - was[i][0], f.z - was[i][1]) > 1)
            was[i] = [f.x, f.z, t]
          else if (i && f.down <= 0 && t - was[i][2] > 9) {
            still_++
            was[i][2] = t
          }
        })
      }
      const e = g.told()
      out.push(
        `${over ? "won" : "lost"} ${play === "range" ? e.points : e.score.join("-")} mine ${e.ranks.find((q) => q.me)!.tags}/${e.ranks.find((q) => q.me)!.outs} =${g.grade()} ${(t / 60).toFixed(1)}m`,
      )
      if (process.env.WHY)
        console.log(
          e.ranks
            .map((q) => q.name + q.team + ":" + q.tags + "/" + q.outs)
            .join(" "),
          g.bunks.length,
        )
      g.drop()
    }
    console.log(
      site.id.padEnd(8),
      out.join(" | "),
      ` ${(spent / frames).toFixed(2)} ms, worst ${worst.toFixed(0)}`,
      still_ ? "stood about " + still_ : "",
      alive ? "left behind " + alive : "",
    )
  }
}
void main()
