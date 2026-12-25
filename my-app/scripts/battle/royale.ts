// Rides the 80 by itself, to see how long a match takes, how many are left when,
// and how a player of some skill gets on. From the app folder:
//     esbuild scripts/battle/royale.ts --bundle --platform=node --format=esm --outfile=/tmp/royale.mjs
//     node /tmp/royale.mjs [runs] [level 1 to 10] [skill 0 to 1]
import fs from "node:fs"
import zlib from "node:zlib"
import { armOf } from "../../components/madison/arms"
import { feedOf } from "../../components/madison/loot"
import { royale } from "../../components/madison/royale"
import { still } from "../../components/madison/siege"
import { topsOf } from "../../components/madison/tops"
import { loadGround } from "../../components/madison/walk"
import { waysOf } from "../../components/madison/wayfinding"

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
const [runs = "4", level = "4", skill = "0.6"] = process.argv.slice(2),
  sharp = Number(skill),
  { hypot, atan2, PI, max, min, floor } = Math,
  wrap = (a: number) => ((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
const main = async () => {
  const ground = await loadGround(),
    ways = waysOf(ground),
    raw = new Uint8Array(
      zlib.gunzipSync(fs.readFileSync("public/map/tops.bin.gz")),
    )
  for (let j = 0; j < 1050; j++)
    for (let k = j * 2650 + 1; k < (j + 1) * 2650; k++)
      raw[k] = (raw[k] + raw[k - 1]) & 255
  const tops = topsOf(raw)
  // The ground under a building is about as high as the street outside it.
  const known = new Map<string, number>(),
    lie = (x: number, z: number) => {
      const h = ground.low(x, z)
      if (h !== null) return h
      const k = floor(x / 4) + "," + floor(z / 4),
        had = known.get(k)
      if (had !== undefined) return had
      let v = -1
      for (let r = 2; r < (tops.tall(x, z) ? 70 : 6) && v < 0; r += 2)
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * PI * 2,
            q = ground.low(x + Math.sin(a) * r, z + Math.cos(a) * r)
          if (q === null) continue
          v = q
          break
        }
      known.set(k, v)
      return v
    }
  let props = 0
  const made = () => {
    props++
    return { at() {}, show() {}, drop: () => void props-- }
  }
  for (let r = 0; r < Number(runs); r++) {
    let place = 0,
      ended = "",
      heard = 0,
      most = 0
    const news: string[] = [],
      t0 = performance.now(),
      g = royale({
        engine: {
          height: lie,
          make: made,
          figure: () => ({ ...made(), pose() {} }),
          swarm: () => ({ set() {}, draw() {}, drop() {} }),
          empty() {},
          traffic() {},
          fell() {},
        } as never,
        ground,
        tops,
        hard: (Number(level) - 1) / 9,
        look: { hat: "none", coat: "none", pants: "none" } as never,
        first: false,
        sfx: () => void heard++,
        shout() {},
        news: (t) => void news.push(t),
        over: (p) => void (place = p),
        ended: (n) => void (ended = n),
      }),
      setup = performance.now() - t0,
      h = still(),
      dt = 1 / 30,
      curve: string[] = []
    g.begin()
    let t = 0,
      worst = 0,
      spent = 0,
      frames = 0,
      path: [number, number][] = [],
      at = 0,
      stuck = 0,
      jammed = 0,
      ex = 0,
      ey = 0,
      side = 1,
      foes = 0,
      met = 0,
      hp_ = 100
    const leap = 0.15 + rand() * 0.6
    let px = 0,
      pz = 0
    while (!ended && !(place === 1) && t < 900) {
      t += dt
      const told = frames % 6 ? null : g.told(),
        me = g.me
      h.x = h.y = h.turn = h.tip = 0
      h.fire = h.aim = h.run = false
      if (me.at === "bus") {
        if (g.bus.t > leap) g.jump()
      } else if (me.at === "air") {
        const c = g.circles[1]
        h.turn = -max(
          -0.1,
          min(0.1, wrap(atan2(c.x - me.x, c.z - me.z) - me.yaw)),
        )
        h.y = 1
      } else if (me.at === "ground") {
        const near = g.folk
          .filter((f) => !f.me && f.at === "ground")
          .map((f) => ({ f, d: hypot(f.x - me.x, f.z - me.z) }))
          .filter((v) => v.d < 60)
          .sort((a, b) => a.d - b.d)[0]
        const sees =
          !!near && (near.f.see === me || g.marks().who || frames % 60 < 20)
        if (near) foes++
        if (rand() < dt) side = -side
        if (rand() < dt * 3) {
          ex = (rand() - 0.5) * 0.14 * (1.1 - sharp)
          ey = (rand() - 0.5) * 0.08 * (1.1 - sharp)
        }
        const armed = g.kit.slots.findIndex((v) => v?.kind === "arm")
        if (told?.near && !told.near.word.startsWith("Swap")) {
          if (!told.near.word.startsWith("Drive")) g.use()
        }
        if (armed >= 0 && g.kit.slots[g.kit.slot]?.kind !== "arm") g.hold(armed)
        const i = g.kit.slots[g.kit.slot]
        if (i?.kind === "arm" && !i.n && !g.kit.feed[feedOf(i.id)]) g.next()
        if (!near && frames % 30 === 0 && (me.hp < 75 || me.warm < 50)) g.heal()
        if (
          near &&
          i?.kind === "arm" &&
          near.d < armOf(i.id).far * 1.1 &&
          sees
        ) {
          met++
          const [x, y, z] = g.at().eye,
            dx = near.f.x - x,
            dz = near.f.z - z,
            dy = near.f.y + 1.4 - y,
            fast = (2 + sharp * 5) * dt,
            off = wrap(atan2(dx, dz) + ex - me.yaw)
          h.turn = -max(-fast, min(fast, off))
          h.tip = max(
            -fast,
            min(fast, -atan2(dy, hypot(dx, dz)) + ey - me.pitch),
          )
          h.fire = Math.abs(off) < 0.12
          h.x = side
          h.y = near.d > armOf(i.id).far * 0.5 ? 0.7 : 0
        } else {
          if (at >= path.length) {
            const c = g.circles[min(g.circles.length - 1, g.storm.i + 1)],
              late = hypot(c.x - me.x, c.z - me.z) > c.r * 0.9,
              chest = g.chests
                .filter((v) => !v.open && !v.high && !v.up)
                .map((v) => ({ v, d: hypot(v.x - me.x, v.z - me.z) }))
                .sort((a, b) => a.d - b.d)[0],
              to =
                !(late && g.storm.t > 20) && chest && chest.d < 160
                  ? ([chest.v.x, chest.v.z] as [number, number])
                  : ways.any(c.x, c.z, c.r * 0.7)!
            path = ways.way(me.x, me.z, ...to)
            at = 0
            if (hypot(to[0] - me.x, to[1] - me.z) < 12) path.push(to)
          }
          const n = path[at]
          if (n) {
            if (hypot(n[0] - me.x, n[1] - me.z) < 1.4) at++
            h.turn = -max(
              -0.2,
              min(0.2, wrap(atan2(n[0] - me.x, n[1] - me.z) - me.yaw)),
            )
            h.y = 1
            h.run = true
          }
        }
        if (h.y && hypot(me.x - px, me.z - pz) < 0.05) stuck += dt
        else stuck = 0
        if (stuck > 1) {
          g.jump()
          if (stuck > 2.5) {
            jammed++
            if (process.env.JAMS)
              console.log(
                `jam ${me.x.toFixed(1)}, ${me.z.toFixed(1)}, ${me.y.toFixed(1)}, ground ${ground.low(me.x, me.z)}, tall ${tops.tall(me.x, me.z)}`,
              )
            if (process.env.JAMS && jammed % 5 === 1)
              console.log(
                "  going " + JSON.stringify(path.slice(at, at + 2)),
                [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].map((v) =>
                  [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2]
                    .map((u) => ground.floor(me.x + u, me.z + v, me.y + 0.25)?.toFixed(1) ?? "--")
                    .join(" "),
                ),
              )
            path = []
            at = 0
            stuck = 0
          }
        }
        px = me.x
        pz = me.z
      } else if (!g.told().watch) g.spectate()
      // For seeing how it ends.
      if (process.env.TOUGH) me.hp = 100
      const a = performance.now()
      g.frame(dt, h)
      const ms = performance.now() - a
      spent += ms
      worst = max(worst, ms)
      if (process.env.HURT && Math.floor(me.hp + me.warm) !== Math.floor(hp_)) {
        console.log(
          t.toFixed(1),
          `${hp_.toFixed(0)} to ${(me.hp + me.warm).toFixed(0)}`,
          me.by
            ? `${me.by.name} ${me.by.arm.id} ${hypot(me.by.x - me.x, me.by.z - me.z).toFixed(0)} m, sees ${me.by.see?.name}`
            : "",
          `y ${me.y.toFixed(1)}`,
        )
      }
      hp_ = me.hp + me.warm
      frames++
      if (process.env.FIGHT && h.fire && frames % 6 === 0) {
        const n = g.folk
            .filter((f) => !f.me && f.at === "ground")
            .sort(
              (a, b) =>
                hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z),
            )[0],
          i = g.kit.slots[g.kit.slot],
          k = g.marks()
        console.log(
          t.toFixed(1),
          i && "id" in i ? i.id : "",
          i?.n,
          `me ${me.hp.toFixed(0)}+${me.warm.toFixed(0)} them ${n.hp.toFixed(0)}+${n.warm.toFixed(0)} ${n.arm.id}`,
          `far ${hypot(n.x - me.x, n.z - me.z).toFixed(0)} up ${(n.y - me.y).toFixed(1)} on ${k.who} dealt ${me.dealt.toFixed(0)} sees ${n.see?.name}`,
        )
      }
      most = max(most, props)
      if (frames % 1350 === 0) curve.push(String(g.told().alive))
    }
    const y = g.tally(),
      kinds: Record<string, number> = {}
    news.forEach((n) => {
      const k = /blizzard$/.test(n) ? "cold" : /You/.test(n) ? "you" : "other"
      kinds[k] = (kinds[k] ?? 0) + 1
    })
    console.log(
      `place ${place} outs ${y.outs} dealt ${y.dealt} chests ${y.chests} | ${floor(t)} s, winner ${ended || "me"} | left each 45 s ${curve.join(" ")} | setup ${setup.toFixed(0)} ms, frame ${(spent / frames).toFixed(2)} worst ${worst.toFixed(0)} | props ${most}, cars ${g.cars.length}, chests ${g.chests.length} | near ${floor(foes / 30)} s fought ${floor(met / 30)} s jams ${jammed} | ${JSON.stringify(kinds)}`,
    )
    if (process.env.NEWS) console.log(news.join("\n"))
    g.close()
    if (props) console.log("props left", props)
  }
}
void main()
