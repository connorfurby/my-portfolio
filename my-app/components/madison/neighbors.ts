import { way } from "./atlas"
import type { Bubbles } from "./bubbles"
import type { Engine, Figure, Prop } from "./engine"
import { ease, gait, stance, turned } from "./figures"
import { mark } from "./models"
import { myPet } from "./pets"
import { levelOf, purse } from "./purse"
import { tally } from "./records"
import {
  chats,
  extras,
  favors,
  regulars,
  SLOT,
  type Ctx,
  type Favor,
  type Regular,
  type Say,
} from "./roster"
import type { Line } from "./story"
import { people } from "./story"
import { current } from "./themes"
import { countOf, kept } from "./treasures"
import { dressed, mine, whole } from "./wardrobe"
import type { Ground } from "./walk"

// Gets the regulars up and walking, remembers what everybody has already told
// you, and lets them talk to each other when they meet.
type P2 = [number, number]
const { sin, hypot, atan2, floor, max, min, abs, round, PI } = Math
// ---------------------------------------------------------------- memory
const KEY = "madison-met"
type Met = Record<string, { n: number; day: number; heard: number[] }>
const recall = (): Met => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    return v && typeof v === "object" && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}
const today = () =>
  floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5)
const count = (key: string) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]")
    return Array.isArray(v) ? (v as string[]) : []
  } catch {
    return []
  }
}
// The hour in Madison, wherever somebody is playing from.
export const hourThere = () => {
  try {
    const h = Number(
      new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        hourCycle: "h23",
        timeZone: "America/Chicago",
      }).format(new Date()),
    )
    return h >= 0 && h < 24 ? h : new Date().getHours()
  } catch {
    return new Date().getHours()
  }
}
export const favorsDone = () =>
  count("madison-errands").filter((v) => v.startsWith("favor-"))
export const nextFavor = (done: string[]): Favor | undefined =>
  favors.find((f) => !done.includes(f.id))
export function know(id: string): Ctx {
  const t = tally(),
    k = kept(),
    m = recall()[id],
    { theme } = current,
    hour = hourThere()
  return {
    hour,
    day: new Date().getDay(),
    scene: theme.id,
    cold: theme.snow > 0.3,
    wet: theme.id === "storm",
    night: theme.dark > 0.55,
    look: mine(),
    pet: myPet(),
    finds: countOf(k.got),
    sets: k.sets,
    got: k.got,
    chairs: t.chairs,
    medals: t.medals,
    golds: t.golds,
    bucky: t.bucky,
    zaps: t.zaps,
    errands: t.errands,
    level: levelOf(purse().xp),
    eggs: count("madison-eggs").length,
    favors: favorsDone(),
    met: m?.n ?? 0,
    gap: m ? today() - m.day : 0,
  }
}
const any = <T>(a: readonly T[]) => a[floor(Math.random() * a.length)]
// Something they haven't said yet, about you if they can manage it.
function choose(id: string, says: Say[], c: Ctx, m: Met) {
  const heard = new Set(m[id]?.heard ?? []),
    open = says.map((s, i) => ({ s, i })).filter(({ s }) => !s[1] || s[1](c)),
    fresh = open.filter(({ i }) => !heard.has(i))
  let from = fresh
  if (!fresh.length) {
    // Heard it all, so round again.
    open.forEach(({ i }) => heard.delete(i))
    from = open
  }
  const about = from.filter(({ s }) => s[1]),
    plain = from.filter(({ s }) => !s[1]),
    out = [about.length ? any(about) : null, plain.length ? any(plain) : null]
      .filter((v) => !!v)
      .slice(0, about.length && c.met > 0 ? 2 : 1)
  out.forEach((v) => heard.add(v!.i))
  return { lines: out.map((v) => v!.s[0]), heard: Array.from(heard) }
}
const note = (id: string, heard: number[]) => {
  const m = recall()
  m[id] = { n: (m[id]?.n ?? 0) + 1, day: today(), heard }
  try {
    localStorage.setItem(KEY, JSON.stringify(m))
  } catch {}
}
export function regularSays(r: Regular): Line[] {
  const c = know(r.id),
    { lines, heard } = choose(r.id, r.says, c, recall())
  note(r.id, heard)
  const first = !c.met ? r.hello : any(c.gap > 0 ? r.back : r.again)
  return [first, ...lines].map((text) => ({ who: r.name, text }))
}
// The six from the start: their own words the first time, more after that.
export function chatOf(id: string, chat: Line[]): Line[] {
  const e = extras[id]
  if (!e) return chat
  const c = know(id),
    who = chat[0]?.who
  if (!c.met) {
    note(id, [])
    return chat
  }
  const { lines, heard } = choose(id, e.says, c, recall())
  note(id, heard)
  return [...(c.gap > 0 ? [any(e.back)] : []), ...lines].map((text) => ({
    who,
    text,
  }))
}
// ------------------------------------------------------------- on their feet
type Path = { pts: [number, number, number][]; at: number[]; long: number }
type Walker = {
  r: Regular
  body: Figure | null
  flag: Prop | null
  paths: Map<string, Path | null>
  // Seconds they have been kept from where they were going.
  late: number
  x: number
  y: number
  z: number
  yaw: number
  pace: number
  beat: number
  here: boolean
  // Seconds left waiting at their post for whoever came looking.
  stay: number
}
export type Near = { key: string; label: string; act: () => void }
export type Host = {
  offer(d: number, r: number, n: Near): void
  speak(lines: Line[], then?: () => void): void
  take(f: Favor): void
  toast(text: string): void
}
const fixed = new Map(people.map((p) => [p.id, p]))
export function neighbors(engine: Engine, ground: Ground, talk: Bubbles) {
  const all: Walker[] = regulars.map((r) => ({
    r,
    body: null,
    flag: null,
    paths: new Map(),
    late: 0,
    x: r.post[0],
    y: ground.low(r.post[0], r.post[1]) ?? 0,
    z: r.post[1],
    yaw: 0,
    pace: 0,
    beat: 0,
    here: false,
    stay: 0,
  }))
  let hour = hourThere(),
    ticks = 0,
    done = favorsDone(),
    chatting: null | {
      c: (typeof chats)[number]
      i: number
      t: number
    } = null,
    rest = 6,
    seenAt: P2 | null = null,
    turnOf = 0
  const lay = (from: P2, to: P2): Path | null => {
    const line = way(ground, from, to)
    if (!line) return null
    const pts: Path["pts"] = [],
      at: number[] = []
    let long = 0,
      px = from[0],
      pz = from[1],
      y = ground.low(px, pz) ?? 0
    pts.push([px, y, pz])
    at.push(0)
    for (const [x, z] of [...line, to]) {
      const l = hypot(x - px, z - pz),
        n = max(1, round(l))
      if (l < 0.05) continue
      for (let i = 1; i <= n; i++) {
        const u = px + ((x - px) * i) / n,
          v = pz + ((z - pz) * i) / n
        y = ground.low(u, v) ?? y
        long += l / n
        pts.push([u, y, v])
        at.push(long)
      }
      px = x
      pz = z
    }
    return { pts, at, long }
  }
  // Where one of the fixed people, or one of the regulars, is right now.
  const placeOf = (id: string): [number, number, number] | null => {
    const w = all.find((v) => v.r.id === id)
    if (w) return w.here ? [w.x, w.y, w.z] : null
    const p = fixed.get(id)
    return p && !p.room
      ? [p.at[0], ground.low(p.at[0], p.at[1]) ?? 0, p.at[1]]
      : null
  }
  return {
    // Said over somebody's head, by name.
    placeOf,
    fresh() {
      done = favorsDone()
    },
    step(
      me: { x: number; y: number; z: number },
      dt: number,
      time: number,
      // The favor being run, and whether anything else has their attention.
      running: string,
      busy: boolean,
      host: Host,
    ) {
      if (++ticks % 600 === 0) hour = hourThere()
      const part = hour >= 12 ? 1 : 0,
        now = Date.now() / 1000,
        next = running ? undefined : nextFavor(done),
        target = favors.find((f) => f.id === running)?.goals.slice(-1)[0].at
      let budget = 1
      // Set down here from the map, rather than walked.
      const dropped = !seenAt || hypot(seenAt[0] - me.x, seenAt[1] - me.z) > 40
      seenAt = [me.x, me.z]
      all.forEach((w) => {
        const { r } = w,
          stops = r.rounds[part],
          near = min(
            hypot(r.post[0] - me.x, r.post[1] - me.z),
            ...stops.map((s) => hypot(s[0] - me.x, s[1] - me.z)),
          )
        w.here = near < 190
        if (!w.here) {
          w.body?.drop()
          w.flag?.drop()
          w.body = w.flag = null
          return
        }
        w.stay = max(0, w.stay - dt)
        if (dropped && hypot(r.post[0] - me.x, r.post[1] - me.z) < 16)
          w.stay = 90
        const asks = next?.by === r.id,
          held =
            asks ||
            w.stay > 0 ||
            (!!target && target[0] === r.post[0] && target[1] === r.post[1])
        let x = r.post[0],
          y = 0,
          z = r.post[1],
          going = 0,
          face: number | null = null
        const far = hypot(w.x - me.x, w.z - me.z)
        if (!held) {
          if (far < 4.4) w.late += dt
          const t = now - w.late,
            i = floor(t / SLOT) % stops.length,
            from = stops[(i + stops.length - 1) % stops.length],
            to = stops[i],
            key = part + ":" + i
          let path = w.paths.get(key)
          if (path === undefined && budget && ticks % 7 === 0) {
            budget--
            path = lay(from, to)
            w.paths.set(key, path)
          }
          if (path) {
            const speed = max(r.pace ?? 1.7, path.long / (SLOT * 0.72)),
              d = min(path.long, (t % SLOT) * speed),
              k = max(
                1,
                path.at.findIndex((v) => v >= d),
              ),
              a = path.pts[k - 1],
              b = path.pts[min(k, path.pts.length - 1)],
              u = (d - path.at[k - 1]) / max(0.01, path.at[k] - path.at[k - 1])
            x = a[0] + (b[0] - a[0]) * u
            z = a[2] + (b[2] - a[2]) * u
            if (d < path.long && far >= 4.4) {
              going = speed
              face = atan2(b[0] - a[0], b[2] - a[2])
            }
          } else {
            x = to[0]
            z = to[1]
          }
        }
        // Round whatever is still catching up, unless it is far away.
        const gap = hypot(x - w.x, z - w.z)
        if (gap > 14) {
          w.x = x
          w.z = z
        } else {
          const k = ease(6, dt)
          w.x += (x - w.x) * k
          w.z += (z - w.z) * k
        }
        y = ground.low(w.x, w.z) ?? w.y
        w.y += (y - w.y) * (abs(y - w.y) > 3 ? 1 : ease(12, dt))
        w.pace += (going - w.pace) * ease(8, dt)
        const close = far < 9 && !going
        if (close) face = atan2(me.x - w.x, me.z - w.z)
        if (face !== null)
          w.yaw = turned(
            w.yaw,
            face + (r.backward && going ? PI : 0),
            ease(7, dt),
          )
        const seen = far < 95
        if (!seen) {
          w.body?.drop()
          w.body = null
        } else {
          w.body ??= engine.figure(dressed(whole(r.look)))
          w.beat += w.pace * dt * 1.7
          const p = w.pace / 5,
            g = gait(w.beat, p),
            s = stance(
              {
                beat: r.backward ? -w.beat : w.beat,
                pace: p,
                wave: asks && far < 24 && far > 7 ? 1 : 0,
              },
              time + r.id.length,
            )
          // A little of what each of them does while standing around.
          if (w.pace < 0.3 && !(asks && far < 24 && far > 7)) {
            const q = time + r.id.charCodeAt(1)
            if (r.id === "lou")
              s.swing = [
                0,
                sin(q * 2) * 0.08,
                1 + sin(q * 9) * 0.22,
                1.25,
                0,
                0,
              ]
            else if (r.id === "june")
              s.swing = [0, 0.12, 1.3 + sin(q * 7) * 0.12, 1.2, 0, 0]
            else if (r.id === "gus")
              s.swing = [0, 0, 0.95 + sin(q * 0.8) * 0.12, 0.5, 0, 0]
            else if (r.id === "priya")
              s.swing = [
                0,
                0,
                1.5,
                0.2,
                max(0, sin(q * 5.6)) * 0.8,
                max(0, -sin(q * 5.6)) * 0.8,
              ]
            else if (r.id === "kit")
              s.swing = [0, 0, 1.3 + sin(q * 1.6) * 0.7, 0.4, 0, 0]
            else if (r.id === "nia")
              s.swing = [0, 0, 0.6, 0.6, sin(q * 9) * 0.5, -sin(q * 9) * 0.5]
          }
          w.body.pose({
            x: w.x,
            y: w.y + g.bob,
            z: w.z,
            yaw: w.yaw,
            pitch: r.backward ? -g.lean : g.lean,
            floor: w.y,
            ...s,
          })
        }
        if (asks && !w.flag) w.flag = engine.make(mark)
        if (!asks && w.flag) {
          w.flag.drop()
          w.flag = null
        }
        w.flag?.at(w.x, w.y + 3.5 + sin(time * 3) * 0.15, w.z, time * 1.5)
        if (abs(me.y - w.y) < 4)
          host.offer(far, 5, {
            key: "reg-" + r.id,
            label: "Talk to " + r.name,
            act: () => {
              talk.clear()
              chatting = null
              if (!asks || !next) return host.speak(regularSays(r))
              const c = know(r.id)
              note(r.id, recall()[r.id]?.heard ?? [])
              host.speak(
                [
                  ...(c.met ? [] : [{ who: r.name, text: r.hello }]),
                  ...next.ask,
                ],
                () => host.take(next),
              )
            },
          })
      })
      // Whoever has run into whom.
      rest = max(0, rest - dt)
      if (chatting) {
        const { c } = chatting,
          [a, b] = c.who.map(placeOf)
        if (busy || !a || !b || hypot(a[0] - b[0], a[2] - b[2]) > 13) {
          chatting = null
          rest = 20
        } else if ((chatting.t -= dt) <= 0) {
          const said = c.lines[chatting.i]
          if (!said) {
            chatting = null
            rest = 45
          } else {
            const id = c.who[said[0]]
            talk.say("n" + id, said[1], () => {
              const p = placeOf(id)
              return p && [p[0], p[1] + 3.3, p[2]]
            })
            chatting.i++
            chatting.t = 1.5 + said[1].length * 0.05
          }
        }
      } else if (!rest && !busy && !talk.busy()) {
        rest = 2
        const free = chats.filter(({ who }) => {
          const [a, b] = who.map(placeOf)
          return (
            !!a &&
            !!b &&
            hypot(a[0] - b[0], a[2] - b[2]) < 11 &&
            hypot(a[0] - me.x, a[2] - me.z) < 24
          )
        })
        if (free.length)
          chatting = { c: free[turnOf++ % free.length], i: 0, t: 0 }
      }
    },
    drop() {
      all.forEach((w) => {
        w.body?.drop()
        w.flag?.drop()
        w.body = w.flag = null
      })
    },
  }
}
export type Neighbors = ReturnType<typeof neighbors>
