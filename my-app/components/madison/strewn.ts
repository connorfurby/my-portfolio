import type { Engine, Prop } from "./engine"
import { ease, turned } from "./figures"
import { gearSpots } from "./hides"
import { gnomes } from "./gnomes"
import { lids } from "./lids"
import type { Near } from "./neighbors"
import { findOf, foundIt, pickUp, satchel, today, type Find } from "./satchel"
import { COUNTER, fruits, stands, standOf } from "./larder"
import { sprigs } from "./sprigs"
import type { Ground } from "./walk"

// Puts everything there is to come across out in the city, a few dozen metres at
// a time. Some of it has a place of its own (gnomes, covers, markers). What grows
// is different every day, by the season and the kind of ground, and the same for
// anybody who comes back to that spot before tomorrow.
// What can turn up on its own, and where and when.
type Wild = {
  id: string
  set: string
  when: string
  where: string
  rare: number
}
const growing: Wild[] = [
  ...sprigs,
  ...fruits.map((f) => ({ ...f, when: f.of })),
]
const { sin, cos, hypot, atan2, abs, max, min, PI, floor, random } = Math
type Thing = {
  key: string
  f: Find
  x: number
  y: number
  z: number
  yaw: number
  size: number
  // Whether it goes when it's picked up.
  goes: boolean
  prop: Prop | null
  done: boolean
  hop: number
}
// How far apart what grows can be, and how much of it there is.
const CELL = 15,
  NEAR = 48,
  odds = [0, 10, 5, 2.2, 0.8, 0.25]
const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  // Stirred again, since cells next door differ by one letter.
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = Math.imul(h ^ (h >>> 13), 3266489917)
  return (h ^ (h >>> 16)) >>> 0
}
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export function strewn(
  engine: Engine,
  ground: Ground,
  host: {
    offer(d: number, r: number, n: Near): void
    sound(s: "found" | "all" | "click"): void
    toast(text: string): void
  },
  season: () => string,
) {
  const glints = engine.swarm(60),
    cells = new Map<string, Thing | null>(),
    out = new Map<string, Thing>(),
    heard = new Set<string>()
  let specks: [number, number, number, number, number][] = [],
    wait = 0,
    near: Thing[] = [],
    when = "",
    ticks = 0
  const still: Thing[] = []
  const place = (f: Find, at: [number, number], goes: boolean, size: number) =>
    still.push({
      key: f.id,
      f,
      x: at[0],
      y: NaN,
      z: at[1],
      yaw: 0,
      size,
      goes,
      prop: null,
      done: false,
      hop: 0,
    })
  gnomes.forEach((g) => place(findOf(g.id)!, g.at, false, 0.92))
  lids.forEach((l) => {
    const at = l.at ?? l.near
    if (at) place(findOf(l.id)!, at, false, 1)
  })
  Object.keys(gearSpots).forEach((id) => {
    const f = findOf(id)
    if (f) place(f, gearSpots[id], true, 0.8)
  })
  const wet = (x: number, z: number) =>
    engine.height(x, z) < -0.3 && ground.low(x, z) === null
  const grow = (
    key: string,
    i: number,
    j: number,
    now: string,
  ): Thing | null => {
    const roll = dice(hash(today() + key))
    if (roll() > 0.62) return null
    for (let k = 0; k < 4; k++) {
      let x = (i + roll()) * CELL,
        z = (j + roll()) * CELL
      const tree = engine.trees(x, z, 8)[0]
      let where = "l"
      if (tree && roll() < 0.8) {
        const a = roll() * PI * 2,
          r = 0.9 + roll() * 1.4
        x = tree[0] + sin(a) * r
        z = tree[2] + cos(a) * r
        where = "w"
      }
      const y = ground.low(x, z)
      if (y === null || engine.grass(x, z) === null) continue
      for (let q = 0; q < 6; q++)
        if (
          wet(x + cos((q / 6) * 6.28) * 10, z + sin((q / 6) * 6.28) * 10) &&
          roll() < 0.7
        ) {
          where = "s"
          break
        }
      let sum = 0
      const pool: [Wild, number][] = []
      for (const s of growing) {
        if (now && !s.when.includes(now)) continue
        if (!s.where.includes(where)) continue
        sum += odds[s.rare]
        pool.push([s, sum])
      }
      if (!pool.length) return null
      const at = roll() * sum,
        s = pool.find((p) => p[1] >= at)![0]
      return {
        key,
        f: findOf(s.id)!,
        x,
        y,
        z,
        yaw: roll() * PI * 2,
        size:
          (s.set === "flowers" ? 0.86 : s.set === "seeds" ? 0.6 : 0.68) *
          (0.85 + roll() * 0.3),
        goes: s.set === "leaves" || s.set === "seeds",
        prop: null,
        done: false,
        hop: 0,
      }
    }
    return null
  }
  const drop = (t: Thing) => {
    t.prop?.drop()
    t.prop = null
    out.delete(t.key)
  }
  const look = (me: { x: number; z: number }) => {
    const now = season()
    if (now !== when) {
      when = now
      out.forEach((t) => {
        if (t.f.hoard === "nature") drop(t)
      })
      cells.clear()
    }
    near = still.filter(
      (t) =>
        hypot(t.x - me.x, t.z - me.z) < NEAR + 8 && !(t.goes && foundIt(t.f)),
    )
    const bare = satchel().bare,
      r = Math.ceil(NEAR / CELL),
      ci = floor(me.x / CELL),
      cj = floor(me.z / CELL)
    if (cells.size > 900) cells.clear()
    for (let i = ci - r; i <= ci + r; i++)
      for (let j = cj - r; j <= cj + r; j++) {
        const key = `${i},${j}`
        if (!cells.has(key)) cells.set(key, grow(key, i, j, now))
        const t = cells.get(key)
        if (!t || hypot(t.x - me.x, t.z - me.z) > NEAR) continue
        if (bare.includes(key)) {
          if (t.goes) continue
          t.done = true
        }
        near.push(t)
      }
    const wanted = new Set(near)
    out.forEach((t) => {
      if (!wanted.has(t)) drop(t)
    })
    // A few new ones a look, so none of it lands on one frame.
    let n = 0
    for (const t of near) {
      if (t.prop || n > 5) continue
      if (Number.isNaN(t.y)) {
        const y = ground.low(t.x, t.z)
        if (y === null) continue
        t.y = y
        t.yaw = (hash(t.key) % 628) / 100
        // A lid lies along the street.
        if (t.f.set === "iron") {
          t.y = max(y, engine.height(t.x, t.z)) + 0.015
          t.yaw = 0
        }
      }
      t.prop = engine.make(t.f.bits())
      out.set(t.key, t)
      n++
      set(t)
    }
  }
  const set = (t: Thing) =>
    t.prop?.at(
      t.x,
      t.y + abs(sin(t.hop * 9)) * min(0.5, t.hop * 0.4),
      t.z,
      t.yaw,
      0,
      0,
      t.size,
    )
  return {
    // For the tests: what is out just now.
    near: () => near,
    step(
      me: { x: number; y: number; z: number; pace: number },
      dt: number,
      busy: boolean,
    ) {
      ticks++
      wait -= dt
      if (wait <= 0) {
        wait = 0.35
        look(me)
      }
      if (!busy && hypot(me.x, me.z) < 200)
        for (const s of stands) {
          const d = hypot(s.at[0] - me.x, s.at[1] - me.z)
          if (d > 3.4 || !standOf(s.sign, season()).length) continue
          host.offer(d, 3.4, {
            key: "stand:" + s.at,
            label: "Look over the stand",
            act: () =>
              dispatchEvent(
                new CustomEvent(COUNTER, {
                  detail: { stand: s.sign, when: season() },
                }),
              ),
          })
        }
      for (const t of near) {
        if (!t.prop) continue
        const d = hypot(t.x - me.x, t.z - me.z),
          level = abs(t.y - me.y) < 2.6
        if (t.f.set === "bronze" ? d < 24 : t.f.hoard === "gnomes" && d < 9) {
          // Gnomes watch you go by. Markers face whoever is coming.
          const want = atan2(me.x - t.x, me.z - t.z),
            slow = t.f.hoard === "gnomes" ? 5 : 1.2
          if (t.f.set !== "bronze" || d > 5) {
            t.yaw = turned(t.yaw, want, ease(slow, dt))
            set(t)
          }
        }
        if (t.hop > 0) {
          t.hop = max(0, t.hop - dt)
          set(t)
        }
        const fresh = !foundIt(t.f)
        if (
          fresh &&
          t.f.hoard === "gnomes" &&
          d < 20 &&
          level &&
          !heard.has(t.key)
        ) {
          heard.add(t.key)
          host.toast("Somebody small is whistling close by.")
        }
        // Something new catches the light.
        if (
          fresh &&
          d < 34 &&
          ticks % 14 === floor(t.x * 7) % 14 &&
          random() < 0.7
        )
          specks.push([
            t.x + (random() - 0.5) * 0.7,
            t.y + 0.25 + random() * 0.9,
            t.z + (random() - 0.5) * 0.7,
            0.9,
            t.f.rare > 3 ? 0xffd04a : t.f.rare > 2 ? 0xf58cb0 : 0xfff6d8,
          ])
        if (busy || t.done || !level || d > 2.6) continue
        // Read once a visit is plenty for the ones that never move.
        if (!fresh && t.f.hoard !== "nature" && t.f.hoard !== "gnomes") continue
        if (!fresh && t.f.hoard === "gnomes" && t.hop > 0) continue
        host.offer(max(d, 0.6), 2.6, {
          key: "find:" + t.key,
          label: t.f.verb,
          act() {
            if (t.f.hoard === "gnomes") t.hop = 1.4
            const news = pickUp(t.f.id, t.f.hoard === "nature" ? t.key : "")
            if (!news) return
            host.sound(
              news.whole || (news.fresh && t.f.rare > 2)
                ? "all"
                : news.fresh
                  ? "found"
                  : "click",
            )
            t.done = true
            for (let i = 0; i < 14; i++)
              specks.push([
                t.x + (random() - 0.5),
                t.y + random() * 1.3,
                t.z + (random() - 0.5),
                0.5 + random() * 0.6,
                [0xfff6d8, 0xffd04a, 0x7addd6][i % 3],
              ])
            if (t.goes) {
              drop(t)
              near = near.filter((n) => n !== t)
            }
          },
        })
      }
      specks = specks.slice(-60).filter((p) => (p[3] -= dt) > 0)
      specks.forEach((p, i) => {
        p[1] += dt * 0.5
        glints.set(i, p[0], p[1], p[2], 0.075 * min(1, p[3] * 3), p[4], 1)
      })
      glints.draw(specks.length)
    },
    drop() {
      out.forEach((t) => t.prop?.drop())
      out.clear()
      glints.drop()
    },
  }
}
export type Strewn = ReturnType<typeof strewn>
