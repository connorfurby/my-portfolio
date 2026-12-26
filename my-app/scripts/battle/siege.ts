// Plays Hold the line by itself, for a great many waves, to see how hard it is
// and whether anything ever gets stuck. From the app folder:
//     esbuild scripts/battle/siege.ts --bundle --platform=node --format=esm --outfile=/tmp/siege.mjs
//     node /tmp/siege.mjs story|endless|bosses|show|rush|zone|lone [runs] [level 1 to 10] [skill 0 to 1] [site] [when] [kit]
import fs from "node:fs"
import type { Prop } from "../../components/madison/engine"
import type { SnackId, TossId, Worn } from "../../components/madison/gear"
import { sites } from "../../components/madison/invaders"
import { topsOf } from "../../components/madison/tops"
import { loadGround } from "../../components/madison/walk"
import type { Quirk, Rule } from "../../components/madison/siege"
import type { When } from "../../components/madison/waves"
import type { Built } from "../../components/madison/works"
import zlib from "node:zlib"

const g_ = globalThis as unknown as { fetch: unknown; localStorage: unknown }
g_.fetch = async () => {
  const b = fs.readFileSync("public/map/walk.bin.gz")
  return {
    ok: true,
    arrayBuffer: async () =>
      b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
  }
}
// TRAIN=1 plays it with everything the Corps can teach.
g_.localStorage = {
  getItem: (k: string) =>
    k === "madison-corps" && process.env.TRAIN
      ? JSON.stringify({
          xp: 200000,
          sp: Object.fromEntries(
            "sprint light slide slip double dash hover hands steady draw crisp crit super stow last health scrap regen pockets turret steal second"
              .split(" ")
              .map((v) => [v, 3]),
          ),
        })
      : null,
  setItem: () => {},
}
let s = 11
const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
Math.random = rand
const [
    mode = "story",
    runs = "4",
    level = "4",
    skill = "0.6",
    only,
    when = "now",
    arms = "rifle,confetti,zapper",
  ] = process.argv.slice(2),
  sharp = Number(skill),
  alone = /show|rush|zone|lone/.test(mode),
  { sin, cos, hypot, atan2, PI, abs, min, max } = Math
const prop: Prop = { at() {}, show() {}, drop() {} }
let alive = 0
const made = () => {
  alive++
  return { ...prop, drop: () => void alive-- }
}
const wrap = (a: number) => ((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
const main = async () => {
  const { siege, still, cardOf } =
      await import("../../components/madison/siege"),
    { arms: all } = await import("../../components/madison/arms")
  const ground = await loadGround(),
    raw = new Uint8Array(
      zlib.gunzipSync(fs.readFileSync("public/map/tops.bin.gz")),
    )
  for (let j = 0; j < 1050; j++)
    for (let k = j * 2650 + 1; k < (j + 1) * 2650; k++)
      raw[k] = (raw[k] + raw[k - 1]) & 255
  const tops = topsOf(raw)
  for (const site of sites) {
    if (only && only !== "all" && site.id !== only) continue
    const flat = ground.low(site.at[0], site.at[1]) ?? 10,
      ends: number[] = [],
      grades: number[] = [],
      took: number[] = [],
      byWave: number[][] = []
    let worst = 0,
      slow = 0,
      frames = 0,
      spent = 0,
      most = 0,
      stuck = 0,
      out = 0
    for (let r = 0; r < Number(runs); r++) {
      let over: boolean | null = null
      const engine = {
          height: (x: number, z: number) => ground.low(x, z) ?? flat,
          make: made,
          figure: () => ({ pose() {}, show() {}, drop() {} }),
          swarm: () => ({ set() {}, draw() {}, drop() {} }),
          herd: () => ({ put() {}, limbs() {}, draw() {}, drop() {} }),
          empty() {},
          traffic() {},
          fell() {},
        },
        g = siege({
          engine: engine as never,
          ground,
          tops,
          site,
          level: Number(level),
          rule: mode as Rule,
          // QUIRKS=glass,moon tries out odd rules.
          quirks: (process.env.QUIRKS?.split(",") ?? []) as Quirk[],
          when: when as When,
          seed: 100 + r * 17,
          kit: mode === "show" ? all.map((a) => a.id) : arms.split(","),
          owned: [
            "freeze",
            "foam",
            ...(sharp > 0.5 ? ["bounce", "magnet"] : []),
          ] as TossId[],
          worn: {
            vest: 0,
            boots: 0,
            pack: 0,
            mitts: 0,
            beacon: 0,
            tools: 0,
          } as Worn,
          look: { hat: "none", coat: "none", pants: "none" } as never,
          first: false,
          most: 1000,
          sfx() {},
          shout() {},
          over: (won) => void (over = won),
        }),
        h = still()
      g.begin()
      let t = 0,
        wave = 0,
        since = 0,
        think = 0,
        want = 0,
        tilt = 0,
        strafe = 1,
        erX = 0,
        erY = 0,
        target: (typeof g.list)[number] | null = null
      const dt = 1 / 30
      if (process.env.PULL) h.touch = true
      while (over === null && t < 60 * 60) {
        t += dt
        const me = g.at(),
          told = g.told()
        if (told.wave !== wave) {
          if (wave) (byWave[wave] ??= []).push(since, told.shield / told.most)
          wave = told.wave
          since = 0
        }
        since += dt
        if (since > 400 && !alone) {
          stuck++
          console.log(
            "  nothing left to do:",
            site.id,
            "wave",
            wave,
            g.list.map((e) =>
              [
                e.kind,
                e.x.toFixed(0),
                e.z.toFixed(0),
                e.mode,
                e.fall.toFixed(1),
              ].join(" "),
            ),
          )
          break
        }
        think -= dt
        if (think <= 0) {
          think = 0.35 - sharp * 0.2
          // Whoever is nearest to the landmark or to them.
          let best = 1e9
          target = null
          for (const e of g.list) {
            if (e.fall > 0.4 || (e.kind === "gopher" && !e.mode)) continue
            const score =
              min(
                hypot(e.x - me.x, e.z - me.z),
                alone ? 1e9 : hypot(e.x - site.at[0], e.z - site.at[1]) + 4,
              ) - (e.kind === "fuse" || e.kind === "medic" ? 8 : 0)
            if (score < best) {
              best = score
              target = e
            }
          }
          erX = (rand() - 0.5) * 0.16 * (1.1 - sharp)
          erY = (rand() - 0.5) * 0.1 * (1.1 - sharp)
          if (rand() < 0.2) strafe = -strafe
        }
        h.turn = h.tip = 0
        h.fire = h.aim = h.run = h.use = false
        if (told.phase === "rest") {
          while (g.told().picks > 0 && g.told().deal.length) {
            const deal = g.told().deal.slice()
            deal.sort(
              (a, b) =>
                Number(/Hit|New|For/.test(cardOf(b).tag)) -
                Number(/Hit|New|For/.test(cardOf(a).tag)),
            )
            g.take(deal[0])
          }
          if (told.routes.length > 1 && told.rest > 12)
            g.road(Math.floor(rand() * told.routes.length))
          if (told.snacks.brat < 2) g.buy("brat")
          g.buy("ammo")
          if (told.shield < told.most * 0.6) g.build("fix")
          // WORKS=1 puts up a bit of everything, and makes it better.
          if (process.env.WORKS && told.scrap > 150) {
            const all: Built[] = [
              "snower",
              "mortar",
              "coil",
              "nest",
              "bubbler",
              "drums",
              "zapper",
              "trap",
            ]
            g.build(all[Math.floor(rand() * all.length)])
            h.turn = 0.6
          } else if (told.turrets < 4 && told.scrap > 130) g.build("turret")
          else if (told.turrets && told.scrap > 260) g.buy("guns")
          else if (told.scrap > 330) g.buy("hot")
          if (told.fields < 1 && told.scrap > 200) g.build("field")
          h.y = 0.4
          h.turn = 0.02
          if (told.rest > 3 && told.rest < 9) g.skip()
        }
        if (target && !target.gone) {
          const dx = target.x - me.eye[0],
            dz = target.z - me.eye[2],
            dy = target.y + target.s.tall * 0.52 - me.eye[1]
          want = atan2(dx, dz) + erX
          tilt = -atan2(dy, hypot(dx, dz)) + erY
          const off = wrap(want - me.yaw),
            fast = (3 + sharp * 5) * dt
          h.turn = -max(-fast, min(fast, off))
          h.tip = max(-fast, min(fast, tilt - me.pitch))
          const d = hypot(target.x - me.x, target.z - me.z),
            hm = hypot(me.x - site.at[0], me.z - site.at[1])
          h.fire = abs(off) < 0.12 + 1.2 / max(2, d) && d < 58
          h.aim = d > 22 && sharp > 0.4
          h.x = strafe
          h.y = hm > 13 ? 0 : d > 20 ? 0.5 : d < 8 ? -1 : 0
          const to = told.ring ?? { x: site.at[0], z: site.at[1] }
          if (told.ring ? !told.ring.inside : hm > (alone ? 40 : 15)) {
            // Back toward the landmark, or into the ring.
            const a = wrap(atan2(to.x - me.x, to.z - me.z) - me.yaw)
            h.x = -sin(a)
            h.y = cos(a)
          }
          if (d < 2.6) g.melee()
          if (told.phase === "wave") {
            const close = g.list.filter(
              (e) => hypot(e.x - target!.x, e.z - target!.z) < 6,
            ).length
            if (
              close > 3 &&
              d > 7 &&
              d < 26 &&
              abs(off) < 0.2 &&
              rand() < 0.05 * sharp
            )
              g.toss(
                (["freeze", "foam", "bounce", "magnet"] as TossId[]).find(
                  (k) => (told.tosses[k] ?? 0) > 0,
                ),
              )
            if (told.special >= 100 && g.list.length > 5) g.special()
            if (rand() < 0.004) g.jump()
            if (told.hype >= 100 && g.list.length > 7) g.jumpAround()
            if (
              sharp > 0.4 &&
              g.list.some(
                (e) =>
                  (e.kind === "spotter" && e.mode === 1 && e.t < 0.2) ||
                  ((e.kind === "ram" || e.kind === "plow") &&
                    e.mode === 2 &&
                    hypot(e.x - me.x, e.z - me.z) < 7) ||
                  (e.kind === "chief" &&
                    e.mode === 2 &&
                    hypot(e.ax - me.x, e.az - me.z) < 6),
              ) &&
              rand() < sharp * 0.4
            )
              g.dash()
          }
        } else if (told.phase === "wave") h.y = 0
        if (told.hp < 45) {
          const k = (["brat", "curds", "custard"] as SnackId[]).find(
            (q) => told.snacks[q],
          )
          if (k) g.eat(k)
        }
        if (
          told.use === "Mend" &&
          told.scrap > 60 &&
          (told.phase === "rest" || !target)
        )
          h.use = true
        if (told.use === "Make it better" && told.scrap > 250 && rand() < 0.3)
          h.use = true
        if (told.loading > 0.5 && told.loading < 0.68 && rand() < sharp * 0.2)
          g.reload()
        // The better ones read what a boss is about to do.
        const way = rand() < sharp ? g.danger() : null
        if (way === "jump") g.jump()
        else if (way === "duck") g.dash()
        else if (way) {
          const a = wrap(atan2(way[0], way[1]) - me.yaw)
          h.x = -sin(a)
          h.y = cos(a)
          h.run = true
        }
        const a0 = performance.now()
        g.frame(dt, t, h)
        const cost = performance.now() - a0
        frames++
        spent += cost
        slow = max(slow, frames > 90 ? cost : 0)
        most = max(most, g.list.length)
        const p = g.at()
        if (!Number.isFinite(p.x + p.y + p.z + p.yaw + p.pitch))
          throw Error("lost the player")
        if (ground.low(p.x, p.z) === null) out++
        for (const e of g.list)
          if (!Number.isFinite(e.x + e.y + e.z + e.hp))
            throw Error("lost " + e.kind)
        void sin
      }
      const end = g.told()
      if (!over && process.env.WHY)
        console.log(
          "  lost wave",
          end.wave,
          end.node.name,
          g.list
            .map((e) => e.kind + (e.cap ? "*" : ""))
            .sort()
            .join(" "),
        )
      ends.push(g.score(!!over))
      if (process.env.TABS) console.log(JSON.stringify(g.tabs()))
      grades.push(g.grade(!!over))
      took.push(t / 60)
      worst = max(worst, end.downs)
      g.drop()
    }
    ends.sort((a, b) => a - b)
    console.log(
      site.id.padEnd(8),
      "held",
      ends.join(" "),
      mode === "story" ? " stars " + grades.join(" ") : "",
      " minutes",
      took.map((v) => v.toFixed(1)).join(" "),
      " most downs",
      worst,
      " most at once",
      most,
      ` ${(spent / frames).toFixed(3)} ms a step, worst ${slow.toFixed(1)}`,
      stuck ? " STUCK " + stuck : "",
      out ? ` off the ground ${out}` : "",
      alive ? " left behind " + alive : "",
    )
    if (process.env.WAVES)
      console.log(
        byWave
          .map((v, i) => {
            const secs = v.filter((_, k) => k % 2 === 0),
              sh = v.filter((_, k) => k % 2)
            const mean = (a: number[]) =>
              a.reduce((p, q) => p + q, 0) / a.length
            return `   ${i}: ${mean(secs).toFixed(0)}s shield ${(mean(sh) * 100).toFixed(0)}% (${secs.length})`
          })
          .join("\n"),
      )
  }
}
void main()
