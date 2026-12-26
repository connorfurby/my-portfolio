import type { Bit, Prop } from "./engine"
import { goose } from "./figures"
import { edge, saw } from "./ladder"
import {
  any,
  cheer,
  posed,
  stride,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { folk, probe, romp, type Npc } from "./romp"

// A goose, a mall full of people and a list.
const { sin, cos, hypot, atan2, max, min, floor, ceil, PI } = Math
const thing: Record<string, { name: string; bits: Bit[] }> = {
  sandwich: {
    name: "the sandwich",
    bits: [
      [0, 0, 0, 0.5, 0.1, 0.3, 0xe0b070],
      [0, 0.1, 0, 0.54, 0.06, 0.34, 0x5aa04a],
      [0, 0.16, 0, 0.5, 0.1, 0.3, 0xe0b070],
    ],
  },
  hat: {
    name: "the hat",
    bits: [
      [0, 0, 0, 0.6, 0.06, 0.6, 0xc5203a],
      [0, 0.06, 0, 0.4, 0.22, 0.4, 0xc5203a],
    ],
  },
  keys: {
    name: "the keys",
    bits: [
      [0, 0, 0, 0.16, 0.05, 0.16, 0xffd04a, 0.5],
      [0.14, 0, 0, 0.24, 0.05, 0.07, 0xffd04a, 0.5],
      [0.06, 0, 0.14, 0.07, 0.05, 0.24, 0xc4bcd0, 0.5],
    ],
  },
  essay: {
    name: "the essay",
    bits: [
      [0, 0, 0, 0.5, 0.05, 0.66, 0xfff6ec, 0.4],
      [0, 0.05, 0.1, 0.36, 0.01, 0.06, 0x8a86a0],
      [0, 0.05, -0.06, 0.36, 0.01, 0.06, 0x8a86a0],
    ],
  },
  frisbee: {
    name: "the frisbee",
    bits: [
      [0, 0, 0, 0.62, 0.07, 0.4, 0x7addd6, 0.4],
      [0, 0, 0, 0.4, 0.07, 0.62, 0x7addd6, 0.4],
    ],
  },
  phone: {
    name: "the phone",
    bits: [
      [0, 0, 0, 0.2, 0.05, 0.36, 0x1a1433],
      [0, 0.05, 0, 0.17, 0.01, 0.3, 0x7ab8ff, 1],
    ],
  },
}
type Loose = {
  id: string
  x: number
  y: number
  z: number
  prop: Prop
  home: [number, number, number]
  in: boolean
}
export function goosing(w: Field): Sport {
  const { hands: k } = w,
    r = romp(w, {
      at: [-1212, -34],
      yaw: PI,
      run: 5,
      sprint: 8.4,
      far: 5.2,
      up: 2.5,
      body: goose,
      size: 0.62,
      leash: 62,
      jump: 0,
    }),
    { me, f, bits, kit } = r,
    mall: P2 = [-1208, -62],
    crowd = folk(r, 11, r.strew(11, mall, 34, 6)),
    vans = folk(r, 1, r.strew(1, [-1208, -14], 14, 1)),
    nest = r.open(-1222, -96, 20) ?? r.start,
    cans = r.strew(5, mall, 32, 8).map((c) => ({
      c,
      prop: kit.make([
        [0, 0, 0, 0.8, 1.1, 0.8, 0x3a5a4a],
        [0, 1.1, 0, 0.9, 0.14, 0.9, 0x2a4038],
        [0, 0.4, 0.41, 0.5, 0.3, 0.02, 0xf4ecdc, 0.3],
      ]),
      down: 0,
    })),
    ids = Object.keys(thing),
    spots = r.strew(ids.length, mall, 28, 7),
    things: Loose[] = spots.map((s, i) => ({
      id: ids[i],
      x: s[0],
      y: s[1],
      z: s[2],
      prop: kit.make(thing[ids[i]].bits),
      home: s,
      in: false,
    })),
    long = 125
  w.engine.empty([-1272, -1146, -126, 6])
  kit
    .make([
      ...Array.from({ length: 14 }, (_, i): Bit => [
        sin(i * 0.449) * 1.1,
        0,
        cos(i * 0.449) * 1.1,
        0.7,
        0.3 + (i % 3) * 0.06,
        0.26,
        i % 2 ? 0x9a7a4a : 0xb8965a,
        0.1,
        -i * 0.449,
      ]),
      [0, 0.04, 0, 1.6, 0.08, 1.6, 0x8a6a40],
    ])
    .at(nest[0], nest[1], nest[2])
  // The list. Six of these, whichever come up.
  const all: { say: string; of: number; at: number; worth: number }[] = [
    { say: "Honk at five people", of: 5, at: 0, worth: 120 },
    { say: "Knock over three trash cans", of: 3, at: 0, worth: 150 },
    { say: "Bring three things back to the nest", of: 3, at: 0, worth: 200 },
    { say: "Get chased for eight seconds", of: 8, at: 0, worth: 150 },
    { say: "Steal the sandwich", of: 1, at: 0, worth: 120 },
    { say: "Take somebody’s phone home", of: 1, at: 0, worth: 180 },
    { say: "Scare two people at once", of: 2, at: 0, worth: 150 },
    { say: "Eat the essay", of: 1, at: 0, worth: 130 },
  ]
  let left = long,
    score = 0,
    held: Loose | null = null,
    over = 0,
    honk = 0,
    caught = 0,
    chased = 0,
    ticked = 0,
    flapping = 0
  const did = (i: number, n = 1, to = false) => {
    const a = all[i]
    if (a.at >= a.of || over) return
    a.at = to ? max(a.at, n) : a.at + n
    if (a.at >= a.of) {
      ticked++
      score += a.worth
      saw(true, 2)
      w.sound("found")
      w.shout(`Ticked: ${a.say.toLowerCase()} +${a.worth}`)
      cheer(bits, me.x, me.y + 1.4, me.z, 20)
    }
  }
  const next = () => all.filter((a) => a.at < a.of)[0]
  const nearest = <T extends { x: number; z: number }>(l: T[]) =>
    l.reduce<[T | null, number]>(
      (m, v) => (r.far(v.x, v.z) < m[1] ? [v, r.far(v.x, v.z)] : m),
      [null, 1e9],
    )
  w.shout("Honk")
  const p = posed(0.62),
    body = kit.figure(goose)
  r.show(false)
  return {
    frame(dt, time) {
      if (!over) left -= dt
      f.main = over ? "" : "Honk"
      const [close, how] = nearest(things.filter((t) => t !== held && !t.in))
      f.second = over ? "" : held ? "Drop" : how < 1.8 ? "Grab" : ""
      r.step(dt, time, held ? 0.9 : 1, !!over)
      flapping +=
        ((me.go > 6 || honk > 0 ? 1 : 0) - flapping) * (1 - Math.exp(-dt * 9))
      honk = max(0, honk - dt)
      stride(p, me.beat * 1.6, min(1.4, me.pace), time)
      p.x = me.x
      p.y = me.y
      p.z = me.z
      p.yaw = me.yaw + sin(me.beat * 1.6) * 0.06
      p.roll = sin(me.beat * 1.6) * 0.09
      p.floor = me.y
      p.swing[1] =
        honk > 0 ? -0.35 : sin(me.beat * 3.2) * 0.14 + (me.go > 6 ? 0.5 : 0)
      p.side[2] = -flapping * (0.9 + sin(time * 26) * 0.5)
      p.side[3] = flapping * (0.9 + sin(time * 26) * 0.5)
      body.pose(p)
      // ----------------------------------------------------------- honking
      if (k.hits && honk <= 0 && !over) {
        honk = 0.45
        w.sound(Math.random() < 0.5 ? "goose" : "honk")
        for (let i = 0; i < 10; i++)
          bits.add(
            me.x + sin(me.yaw) * 0.6,
            me.y + 1.5,
            me.z + cos(me.yaw) * 0.6,
            sin(me.yaw + any(-0.6, 0.6)) * 6,
            any(0, 2),
            cos(me.yaw + any(-0.6, 0.6)) * 6,
            0xfff6ec,
            0.08,
            0.35,
            0,
          )
        let n = 0
        for (const q of crowd.list) {
          if (r.far(q.x, q.z) > 5.6 || q.mood === "run") continue
          n++
          // Somebody holding something is somebody who drops it.
          q.mood = Math.random() < 0.3 + edge(0.25) ? "chase" : "run"
          q.n = q.mood === "chase" ? any(5, 9) : 3.2
          q.to = null
          score += 10
        }
        if (n) {
          did(0, n)
          did(6, n, true)
          w.sound("gasp")
        }
      }
      // ---------------------------------------------------------- grabbing
      if (k.hits2 && !over) {
        if (held) {
          held.y = me.y
          const home = hypot(me.x - nest[0], me.z - nest[2]) < 3
          if (home) {
            held.in = true
            score += 40
            w.sound("coin")
            did(2)
            if (held.id === "phone") did(5)
          } else w.sound("tock")
          held = null
        } else if (close && how < 1.8) {
          held = close
          w.sound("grab")
          w.shout(`You have ${thing[close.id].name}`)
          if (close.id === "sandwich") did(4)
          if (close.id === "essay") {
            did(7)
            close.in = true
            held = null
            for (let i = 0; i < 20; i++)
              bits.add(
                me.x,
                me.y + 1,
                me.z,
                any(-2, 2),
                any(1, 4),
                any(-2, 2),
                0xfff6ec,
                0.12,
                1,
                4,
              )
          }
          // It was somebody’s.
          const [who, d] = nearest(crowd.list as Npc[])
          if (who && d < 22) {
            who.mood = "chase"
            who.n = any(8, 12)
          }
        }
      }
      for (const t of things) {
        if (t === held) {
          t.x = me.x + sin(me.yaw) * 0.75
          t.z = me.z + cos(me.yaw) * 0.75
          t.prop.at(t.x, me.y + 1.18, t.z, me.yaw, 0, 0, 1)
        } else if (t.in && t.id === "essay") t.prop.show(false)
        else if (t.in)
          t.prop.at(
            nest[0] + sin(t.home[0]) * 0.5,
            nest[1] + 0.12,
            nest[2] + cos(t.home[0]) * 0.5,
            t.home[0],
          )
        else
          t.prop.at(
            t.x,
            t.y + 0.05 + Math.abs(sin(time * 2.4 + t.home[0])) * 0.12,
            t.z,
            time * 0.8,
          )
      }
      // ------------------------------------------------------------- cans
      for (const c of cans) {
        const [x, y, z] = c.c
        if (!c.down && !over && hypot(me.x - x, me.z - z) < 1 && me.go > 4.4) {
          c.down = 0.01
          score += 25
          did(1)
          w.sound("clang")
          for (let i = 0; i < 16; i++)
            bits.add(
              x,
              y + 1,
              z,
              any(-3, 3),
              any(1, 4),
              any(-3, 3),
              [0xfff6ec, 0xc5203a, 0x7addd6][i % 3],
              0.13,
              1.1,
            )
        }
        if (c.down) c.down = min(1, c.down + dt * 4)
        c.prop.at(x, y + c.down * 0.35, z, x, c.down * PI * 0.5)
      }
      // ----------------------------------------------------------- people
      let after = false
      for (const q of crowd.list) {
        if (q.mood) q.n -= dt
        if (q.mood && q.n <= 0) q.mood = ""
        if (q.mood === "run") {
          const a = atan2(q.x - me.x, q.z - me.z)
          crowd.go(q, q.x + sin(a) * 5, q.z + cos(a) * 5, 5.2, dt)
        } else if (q.mood === "chase") {
          after = true
          crowd.go(q, me.x, me.z, 5.6 + edge(1.2), dt, 0.9)
          if (r.far(q.x, q.z) < 1.2 && held && !over) {
            w.shout("They took it back", true)
            saw(false)
            held.x = q.x
            held.z = q.z
            held.y = q.y
            held = null
            q.mood = ""
          }
        } else crowd.amble(q, dt, mall, 30)
        crowd.draw(q, time, {
          wave: q.mood === "chase" ? 1 : 0,
          air: q.mood === "run" ? 0.4 : 0,
        })
      }
      if (after && !over) {
        chased += dt
        did(3, floor(chased), true)
      }
      // -------------------------------------------------- Animal Services
      const van = vans.list[0],
        due = long - left > 34 - edge(12)
      if (van) {
        if (due && !over) {
          if (!van.mood) {
            van.mood = "on"
            w.sound("siren")
            w.shout("Animal Services is here", true)
          }
          van.wait -= dt
          if (van.wait <= 0)
            vans.go(
              van,
              me.x,
              me.z,
              4.9 + edge(1.7) + (long - left) * 0.008,
              dt,
              0.6,
            )
          if (van.wait <= 0 && r.far(van.x, van.z) < 1.3) {
            caught++
            van.wait = 5
            saw(false, 2)
            r.knock(van.x, van.z)
            w.sound("swish")
            w.shout(caught > 2 ? "Netted" : "Slipped the net", true)
            if (held) held = null
            if (caught > 2) left = 0
          }
        }
        vans.draw(van, time, { arm: van.wait > 0 ? 0 : 0.6 })
      }
      if (!over && (left <= 0 || ticked === all.length)) {
        over = 0.01
        if (ticked === all.length) score += 200 + ceil(max(0, left)) * 4
        w.sound("bells")
        w.done({
          score,
          text:
            ticked === all.length
              ? "The whole list. The mall has asked for a meeting."
              : ticked > 4
                ? "A lovely day. For the goose."
                : caught > 2
                  ? "Released by the lake at noon. Back by one."
                  : "Everybody’s talking about it. Not everybody’s laughing.",
          rows: [
            ["Ticked off", `${ticked} of ${all.length}`],
            ["People honked at", String(all[0].at)],
            ["Nets", String(caught)],
          ],
        })
      }
      bits.draw(dt, -1e9, (put) => {
        if (held) r.point(put, nest[0], nest[2], nest[1], time, 0x7addd6)
        else {
          const [t] = nearest(things.filter((q) => !q.in))
          if (t) r.point(put, t.x, t.z, t.y - 1.4, time, 0xffd04a)
        }
        if (van?.mood)
          r.ring(put, van.x, van.z, van.y, 1.2, 0xff5a4a, time * 2, 12)
        if (van)
          for (let i = 0; i < 6; i++)
            put(
              van.x + sin(van.yaw + 0.5) * (0.7 + (i > 3 ? 0.4 : 0)),
              van.y + 1 + i * 0.24,
              van.z + cos(van.yaw + 0.5) * (0.7 + (i > 3 ? 0.4 : 0)),
              i > 3 ? 0.34 : 0.1,
              0xf4ecdc,
              0.4,
            )
      })
      probe.bad = van?.mood ? [van] : []
      const n = next()
      f.big = String(score)
      f.small = over
        ? ""
        : `${ceil(max(0, left))}s. ${n ? n.say + (n.of > 1 ? ` ${floor(min(n.at, n.of))}/${n.of}` : "") : ""}`
      return f
    },
    drop() {
      w.engine.empty(null)
      r.drop()
    },
  }
}
