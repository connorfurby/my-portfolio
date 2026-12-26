import { annex } from "./annex"
import type { OpenAir } from "./openair"
import { bubbles } from "./bubbles"
import {
  bob,
  cabinet,
  cases,
  facing,
  glowOf,
  placeOf,
  SIZE,
  standIn,
} from "./cabinet"
import { den, flown, MOVED, POLE } from "./decor"
import type { Engine, Figure, Pose, Prop } from "./engine"
import { openSpot } from "./feet"
import { ease, gait, stance, turned } from "./figures"
import type { SoundName } from "./sound"
import { moodOf } from "./moods"
import { neighbors, type Near } from "./neighbors"
import { passers } from "./passers"
import { following, myPet, petOf, PETTED, type Following } from "./pets"
import { earn, gift, owns, SPENT } from "./purse"
import { oddities } from "./quirks"
import { favors, KEY_ITEM } from "./roster"
import { PLACE, type Room } from "./rooms"
import type { Errand, Line } from "./story"
import { current } from "./themes"
import {
  bitsOf,
  collect,
  countOf,
  kept,
  rares,
  SET_PAY,
  settleUp,
  treasureOf,
  treasures,
} from "./treasures"
import { lookOf, sharks } from "./sharks"
import { dressed, mine, whole } from "./wardrobe"
import type { Ground } from "./walk"
import type { Strewn } from "./strewn"
import type { Wildlife } from "./wildlife"

// Everything that goes along on a walk: the pet at your heels, things to find,
// the regulars, passers-by with opinions, and the two rooms that are yours.
// Roam.tsx calls step once a frame and leaves the rest to this.
annex.cabinet = cabinet
annex.den = den
const { sin, cos, hypot, atan2, abs, min, PI, random } = Math
export const MOOD = "madison-mood"
export type Host = {
  speak(lines: Line[], then?: () => void): void
  take(e: Errand): void
  toast(text: string): void
  sound(s: SoundName): void
  launch(what: string): void
  leap(v: number): void
  // Puts a place on the map, as somewhere to head for.
  mark(id: string, who: string): void
}
export type Step = {
  me: { x: number; y: number; z: number; pace: number }
  facing: number
  riding: boolean
  room: Room | null
  ground: Ground
  // The errand or favor being run, if there is one.
  running: string
  // Reading, talking, playing: not now.
  busy: boolean
  waving: boolean
  // Whether the camera is far enough back to see them.
  seen: boolean
}
export type Offer = (d: number, r: number, n: Near) => void
type Dust = [number, number, number, number, number, number, number, number]
const docent = "Winnie, your guide"
const rounds = [
  "Every museum has a rule about touching. Ours is please do.",
  "I dust the empty ones too. It’s only polite.",
  "The rest of the Chazen is upstairs, across the bridge, and it’s about 25,000 works bigger.",
  "People ask if it’s heavy, whatever it is. It’s always heavier than they think.",
  "The dark shapes are what’s still out there. Stand in front of one and I’ll tell you what I’ve heard.",
]
export function company(
  engine: Engine,
  city: Ground,
  view: HTMLElement,
  host: Host,
) {
  settleUp()
  const talk = bubbles(view),
    folk = passers(engine, city, talk),
    town = neighbors(engine, city, talk),
    odd = oddities(engine, city, {
      offer: (d, r, n) => offer(d, r, n),
      leap: host.leap,
      sound: host.sound,
    }),
    dust = engine.swarm(80),
    out = new Map<string, Prop>(),
    spots = new Map<string, [number, number, number] | null>()
  const owed: (() => void)[] = []
  // Whoever plays cards, once somebody has been near enough to need them.
  const players = sharks.map((s) => ({
    s,
    fig: null as Figure | null,
    at: null as [number, number, number] | null,
  }))
  let offer: Offer = () => {},
    got = kept().got,
    pet: Following | null = null,
    petId = myPet(),
    look = mine(),
    mood = "",
    moodAt = 0,
    now = 0,
    ticks = 0,
    specks: Dust[] = [],
    was = "",
    // The gallery, while somebody is in it.
    show: Map<string, Prop> | null = null,
    guide: Figure | null = null,
    gx = 1.7,
    gz = -12,
    gyaw = 0,
    gbeat = 0,
    at_: Step["me"] | null = null,
    said = 0,
    flag: Prop | null = null,
    flagged = true
  // Everybody wild is a long list, so it comes along a little later.
  let fauna: Wildlife | null = null,
    // What grows, and what's hidden.
    lying: Strewn | null = null,
    gone = false,
    // What moves in a place without a roof, while somebody is there.
    air: OpenAir | null = null,
    airing = ""
  const wilds = {
    offer: (d: number, r: number, n: Near) => offer(d, r, n),
    sound: host.sound,
    flash() {
      const f = document.createElement("i")
      f.className = "wildFlash"
      f.onanimationend = () => f.remove()
      view.append(f)
    },
  }
  const host_ = {
    offer: (d: number, r: number, n: Near) => offer(d, r, n),
    sound: host.sound,
    toast: host.toast,
  }
  import("./wildlife")
    .then((m) => {
      if (gone) return
      fauna = m.wildlife(engine, city, wilds)
      if (/^local/.test(location.hostname))
        Object.assign(window, { fauna, wild: m })
      if (petId.startsWith("wild:")) swap()
      return import("./strewn").then((s) => {
        if (gone) return
        lying = s.strewn(engine, city, host_, m.season)
        if (/^local/.test(location.hostname)) Object.assign(window, { lying })
      })
    })
    .catch(() => {})
  const swap = () => {
      petId = myPet()
      pet?.drop()
      pet = null
    },
    raise = () => (flagged = true),
    dress = () => (look = mine()),
    feel = (e: Event) => {
      const id = String((e as CustomEvent).detail ?? "")
      mood = moodOf(id) && mood !== id ? id : ""
      moodAt = now
    }
  addEventListener(PETTED, swap)
  addEventListener(MOVED, raise)
  addEventListener(SPENT, raise)
  addEventListener("madison-dressed", dress)
  addEventListener(MOOD, feel)
  const burst = (x: number, y: number, z: number, inks: number[], n = 22) => {
    for (let i = 0; i < n; i++) {
      const a = random() * PI * 2,
        v = 1.4 + random() * 2.6
      specks.push([
        x,
        y,
        z,
        cos(a) * v,
        2.6 + random() * 3.4,
        sin(a) * v,
        0.9 + random() * 0.7,
        inks[i % inks.length],
      ])
    }
    specks = specks.slice(-70)
  }
  const drops = () => {
    out.forEach((p) => p.drop())
    out.clear()
  }
  const closeShow = () => {
    show?.forEach((p) => p.drop())
    show = null
    guide?.drop()
    guide = null
  }
  const about = (id: string): Line[] => {
    const t = treasureOf(id)!,
      have = !!got[id]
    return have
      ? [{ who: docent, text: `${t.name}. ${t.fact}` }]
      : [
          {
            who: docent,
            text: `That one’s still out there. All I’ve heard is: ${t.hint.charAt(0).toLowerCase() + t.hint.slice(1)}.`,
          },
        ]
  }
  // ------------------------------------------------------- inside the gallery
  const gallery = (s: Step, dt: number, time: number) => {
    const [X, Y, Z] = PLACE,
      u = s.me.x - X,
      v = s.me.z - Z
    if (!show) {
      show = new Map(
        treasures.map((t) => [
          t.id,
          engine.make(standIn(t.id, !!got[t.id]), true),
        ]),
      )
      guide = engine.figure(
        dressed(
          whole({
            top: "suit",
            coat: 0x2f7a5a,
            trim: 0xffc53a,
            legs: "skirt",
            pants: 0x2a2440,
            hat: "none",
            hair: "bun",
            hairs: 0xb0a8be,
            face: "glasses",
            skin: 0xc07e58,
            hand: "book",
          }),
        ),
      )
      gx = 1.7
      gz = -11.6
    }
    const at = facing(u, v)
    show.forEach((p, id) => {
      const [x, y, z] = placeOf(id),
        on = id === at,
        have = !!got[id]
      // The one being looked at comes up off the felt and turns.
      p.at(
        X + x,
        Y + y + (on ? 0.22 + bob(time) : 0),
        Z + z,
        on && have ? time * 0.9 + PI : PI,
        0,
        0,
        SIZE * (on ? 1.08 : 1),
      )
    })
    if (at) {
      const t = treasureOf(at)!
      offer(1.5, 3, {
        key: "case-" + at,
        label: got[at]
          ? "Ask about it: " + t.name
          : "Ask about the empty place",
        act: () => host.speak(about(at)),
      })
      if (got[at] && ticks % 9 === 0) {
        const [x, y, z] = placeOf(at)
        specks.push([
          X + x + (random() - 0.5) * 0.9,
          Y + y + 0.1,
          Z + z + (random() - 0.5) * 0.6,
          0,
          0.5,
          0,
          1,
          glowOf(at),
        ])
      }
    }
    // She keeps to the aisle, by whichever case has their attention.
    const c = cases.reduce((a, b) =>
        abs(b.z - 1.5 - v) + (b.x > 0 !== u > 0 ? 1 : 0) <
        abs(a.z - 1.5 - v) + (a.x > 0 !== u > 0 ? 1 : 0)
          ? b
          : a,
      ),
      side = u > 0.4 ? 1 : u < -0.4 ? -1 : gx > 0 ? 1 : -1,
      tx = side * 1.75,
      tz = v < -11.4 ? -11.6 : c.z - 1.5,
      gap = hypot(tx - gx, tz - gz),
      pace = gap > 0.25 ? min(4.4, 1.4 + gap) : 0
    if (pace) {
      gx += ((tx - gx) / gap) * min(gap, pace * dt)
      gz += ((tz - gz) / gap) * min(gap, pace * dt)
    }
    gyaw = turned(
      gyaw,
      pace ? atan2(tx - gx, tz - gz) : atan2(u - gx, v - gz),
      ease(8, dt),
    )
    gbeat += pace * dt * 1.7
    const st = stance({ beat: gbeat, pace: pace / 5 }, time)
    if (!pace && at) st.swing![3] = 1.35
    guide!.pose({
      x: X + gx,
      y: Y + gait(gbeat, pace / 5).bob,
      z: Z + gz,
      yaw: gyaw,
      floor: Y,
      ...st,
    })
    const near = hypot(u - gx, v - gz)
    offer(near, 3.4, {
      key: "guide",
      label: "Talk to Winnie",
      act: () => {
        const n = countOf(got),
          next = treasures.filter((t) => !got[t.id])
        host.speak([
          {
            who: docent,
            text: !n
              ? "Welcome! This is your collection. I know. It’s mostly shelves. Things are lying around all over the city, small and turning in place. Walk into one and it comes here."
              : n < 48
                ? `${n} so far, and ${48 - n} to go. ${rounds[said++ % rounds.length]}`
                : "All forty-eight. I’ve worked in museums my whole life and I’ve never run out of labels before.",
          },
          ...(next.length
            ? [
                {
                  who: docent,
                  text: `If you’re heading out, try this one. ${next[(said * 7) % next.length].hint}.`,
                },
              ]
            : []),
        ])
      },
    })
  }
  return {
    act(what: string): boolean {
      if (what.startsWith("go:")) {
        host.launch(what.slice(3))
        return true
      }
      if (what.startsWith("ride:")) {
        if (!air || air.on) return true
        air.ride(what.slice(5))
        host.sound("found")
        host.toast(
          what === "ride:train"
            ? "All aboard. Walk off whenever you like."
            : "Hold on to the pole. Walk off whenever you like.",
        )
        return true
      }
      if (what !== "sheet") return false
      const n = countOf(got)
      host.speak([
        {
          who: docent,
          text:
            n < 48
              ? `Ah, no peeking. That comes off when the last one goes in. ${48 - n} more.`
              : "It’s you. In gold. Whatever you’re wearing when you walk in, it’s wearing too. Don’t ask me how. I only polish it.",
        },
      ])
      return true
    },
    // Whatever they are doing with their arms and legs just now.
    hold(p: Pose, time: number): Pose {
      const on = air?.seat()
      if (on)
        return {
          ...p,
          x: on[0],
          y: on[1],
          z: on[2],
          yaw: on[3],
          pitch: 0,
          roll: 0,
          floor: on[1],
          ...stance({ beat: 0, pace: 0, seat: 1 }, time),
        }
      const seat = odd.perch()
      if (seat)
        return {
          ...p,
          x: seat.x,
          y: seat.y,
          z: seat.z,
          yaw: seat.yaw,
          pitch: 0,
          roll: 0,
          floor: seat.y,
          ...stance({ beat: 0, pace: 0, seat: 1 }, time),
        }
      const m = moodOf(mood)
      if (!m) return p
      const q = m.at(now - moodAt)
      return {
        ...p,
        y: p.y + (q.lift ?? 0),
        yaw: p.yaw + (q.turn ?? 0),
        pitch: q.pitch ?? 0,
        roll: q.roll ?? 0,
        swing: q.swing ?? p.swing,
        side: q.side ?? p.side,
      }
    },
    // Where they are being carried to, if they are on something. Walking gets
    // them off it.
    seat(pace: number): [number, number, number, number] | null {
      if (!air?.on) return null
      const at = air.seat()!
      if (pace > 0.7 && air.rode() > 1.2) {
        const to = air.off()!
        return [to[0], at[1] + 0.4, to[1], at[3]]
      }
      return at
    },
    bumped(i: number) {
      if (at_) folk.bumped(i, at_)
    },
    jumped() {
      odd.jumped(now)
      if (mood && !moodOf(mood)?.long) mood = ""
    },
    step(s: Step, dt: number, time: number, ask: Offer) {
      now = time
      offer = ask
      at_ = s.me
      ticks++
      const { me, room } = s,
        m = moodOf(mood)
      if (m && ((m.long && now - moodAt > m.long) || me.pace > 0.7)) mood = ""
      if (odd.perch() && me.pace > 0.7) odd.perch()!.left = 0
      // ------------------------------------------------------------- the pet
      if (petId && petOf(petId)) {
        pet ??= following(engine, petId)
        pet.step(
          {
            x: me.x,
            y: me.y,
            z: me.z,
            yaw: s.facing,
            pace: me.pace,
            riding: s.riding,
          },
          s.ground,
          dt,
          time,
          s.seen,
        )
        const at = pet.at(),
          d = hypot(at.x - me.x, at.z - me.z)
        if (!s.riding && at.still > 0.8)
          offer(d < 2.6 ? 2.35 : 9, 2.4, {
            key: "pet",
            label: `Pet the ${petId === "lunch" ? "rover" : petId === "cub" ? "badger cub" : petId === "calf" ? "tiny cow" : petId.startsWith("wild:") ? petOf(petId)!.name.toLowerCase() : petId}`,
            act: () => {
              const p = pet!.pet
              pet!.cheer()
              host.sound(p.sound)
              burst(at.x, at.y + 0.9, at.z, [0xff6a9a, 0xffb3c1], 10)
              talk.say(
                "pet",
                p.says[Math.floor(random() * p.says.length)],
                () => {
                  const q = pet?.at()
                  return q ? [q.x, q.y + 1.5, q.z] : null
                },
              )
            },
          })
      }
      // Something owed for once everybody stops talking.
      if (!s.busy && owed.length) owed.shift()!()
      if (was && was !== s.running) {
        town.fresh()
        if (was === favors[favors.length - 1].id && !owns(KEY_ITEM))
          owed.push(() => {
            gift(KEY_ITEM)
            earn("loose", 300, "Walked the whole town")
            host.sound("all")
            host.toast(
              "You got the key to the city. It’s with the things to hold.",
            )
          })
      }
      was = s.running
      if (room) {
        drops()
        flag?.drop()
        flag = null
        flagged = true
        if (room.id === "cabinet") gallery(s, dt, time)
        else closeShow()
        if (room.open && airing !== room.id) {
          airing = room.id
          air?.drop()
          air = null
          import("./openair")
            .then((m) => {
              if (gone || airing !== room.id) return
              air = m.openAir(engine, room, wilds)
              if (/^local/.test(location.hostname))
                Object.assign(window, { air })
            })
            .catch(() => (airing = ""))
        }
        air?.frame(me, s.facing, dt, time, s.busy)
      } else {
        air?.drop()
        air = null
        airing = ""
        closeShow()
        town.step(me, dt, time, s.running, s.busy, {
          offer,
          speak: host.speak,
          take: host.take,
          toast: host.toast,
        })
        odd.step(me, dt, time, mood, current.theme.id, look, s.busy)
        fauna?.step(
          me,
          s.facing,
          dt,
          time,
          s.busy || (s.riding && me.pace > 3),
          false,
        )
        if (!s.riding) lying?.step(me, dt, s.busy)
        for (const p of players) {
          const d = hypot(me.x - p.s.at[0], me.z - p.s.at[1])
          if (d > 90) {
            p.fig?.show(false)
            continue
          }
          p.at ??= openSpot(city, ...p.s.at) ?? [p.s.at[0], 0, p.s.at[1]]
          p.fig ??= engine.figure(dressed(lookOf(p.s)))
          const [x, y, z] = p.at,
            near = hypot(me.x - x, me.z - z)
          p.fig.show(true)
          p.fig.pose({
            x,
            y,
            z,
            yaw: near < 14 ? atan2(me.x - x, me.z - z) : p.s.at[0],
            floor: y,
            ...stance(
              { beat: 0, pace: 0, wave: near < 9 && near > 4 ? 1 : 0 },
              time + p.s.at[0],
            ),
          })
          if (abs(me.y - y) < 3)
            offer(near, 3.6, {
              key: "cards-" + p.s.id,
              label: "Play " + p.s.name + " at cards",
              act: () => host.launch("cards:" + p.s.id),
            })
        }
        folk.step(
          {
            ...me,
            yaw: s.facing,
            waving: s.waving || mood === "wave",
            mood,
            moodT: now - moodAt,
            look,
            pet: petId,
            quiet: s.busy,
          },
          dt,
          time,
        )
        if (!s.busy && !s.riding)
          folk.greet(me, offer, host.speak, (tip, pay, who) => {
            if (pay) earn("loose", pay, "From " + who)
            if (tip) host.mark(tip, who)
          })
        // -------------------------------------------------- things to pick up
        treasures.forEach((t) => {
          const rough = hypot(t.at[0] - me.x, t.at[1] - me.z)
          if (rough > 100 || got[t.id]) {
            out.get(t.id)?.drop()
            out.delete(t.id)
            return
          }
          if (!spots.has(t.id))
            spots.set(t.id, openSpot(city, t.at[0], t.at[1]))
          const at = spots.get(t.id)
          if (!at) return
          let p = out.get(t.id)
          if (!p) out.set(t.id, (p = engine.make(bitsOf(t.id), "bright")))
          p.at(
            at[0],
            at[1] + 0.55 + sin(time * 2.1 + t.at[0]) * 0.13,
            at[2],
            time * 1.1,
            0,
            0,
            1.15,
          )
          const d = hypot(at[0] - me.x, at[2] - me.z)
          // A thread of light over it, to be seen from across a lawn.
          if (d < 70 && ticks % 5 === 0)
            specks.push([
              at[0] + (random() - 0.5) * 0.8,
              at[1] + 0.6 + random() * 1.5,
              at[2] + (random() - 0.5) * 0.8,
              0,
              1.5 + random(),
              0,
              1.8,
              glowOf(t.id),
            ])
          if (d > 2.1 || abs(at[1] - me.y) > 3 || s.busy) return
          const news = collect(t.id)
          if (!news) return
          got = kept().got
          host.sound(t.rare > 1 ? "all" : "found")
          burst(at[0], at[1] + 1, at[2], [glowOf(t.id), 0xffffff, 0xffd04a], 30)
          pet?.cheer()
          earn("loose", rares[t.rare].pay, t.name)
          const { done } = news
          if (done)
            owed.push(() => {
              earn("loose", SET_PAY, done.name + ", complete")
              host.sound("all")
            })
          if (news.all === treasures.length)
            owed.push(() => earn("loose", 500, "The whole collection"))
        })
        // The flag outside the dorm.
        if (hypot(POLE[0] - me.x, POLE[1] - me.z) < 160) {
          if (flagged) {
            flagged = false
            flag?.drop()
            const bits = flown()
            flag = bits && engine.make(bits)
          }
          flag?.at(
            POLE[0],
            city.low(POLE[0], POLE[1]) ?? 4,
            POLE[1],
            sin(time * 0.6) * 0.14,
          )
        } else if (flag) {
          flag.drop()
          flag = null
          flagged = true
        }
      }
      specks = specks.filter((p) => (p[6] -= dt) > 0)
      specks.forEach((p, i) => {
        // Bursts fall back down, threads keep rising.
        if (p[3] || p[5]) p[4] -= 9 * dt
        p[0] += p[3] * dt
        p[1] += p[4] * dt
        p[2] += p[5] * dt
        dust.set(i, p[0], p[1], p[2], 0.1 * min(1, p[6] * 2), p[7], 1)
      })
      dust.draw(specks.length)
      talk.step(engine, time)
    },
    drop() {
      gone = true
      fauna?.drop()
      lying?.drop()
      players.forEach((p) => p.fig?.drop())
      air?.drop()
      removeEventListener(PETTED, swap)
      removeEventListener(MOVED, raise)
      removeEventListener(SPENT, raise)
      removeEventListener("madison-dressed", dress)
      removeEventListener(MOOD, feel)
      drops()
      closeShow()
      flag?.drop()
      pet?.drop()
      folk.drop()
      town.drop()
      odd.drop()
      dust.drop()
      talk.drop()
    },
  }
}
export type Company = ReturnType<typeof company>
