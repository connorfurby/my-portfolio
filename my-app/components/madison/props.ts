import type { Bit, Prop } from "./engine"
import { edge, saw } from "./ladder"
import { any, cheer, clamp, type Field, type Sport } from "./play"
import { beam, folk, lit, notice, probe, romp } from "./romp"

// Hide and seek, for people who can turn into a mailbox. First they look for you.
// Then you look for them.
const { sin, cos, atan2, max, min, floor, ceil, abs } = Math
type Kind = { name: string; bits: Bit[] }
const kinds: Kind[] = [
  {
    name: "Mailbox",
    bits: [
      [0, 0, 0, 0.7, 0.2, 0.6, 0x1a2a5a],
      [0, 0.2, 0, 0.84, 0.9, 0.72, 0x2a4a9a, 0.1],
      [0, 1.1, 0, 0.78, 0.2, 0.66, 0x2a4a9a, 0.1],
      [0, 0.94, 0.37, 0.5, 0.08, 0.03, 0x0c1430],
    ],
  },
  {
    name: "Trash can",
    bits: [
      [0, 0, 0, 0.8, 1.05, 0.8, 0x3a5a4a, 0.1],
      [0, 1.05, 0, 0.92, 0.14, 0.92, 0x2a4038],
      [0, 0.5, 0.41, 0.4, 0.34, 0.02, 0xf4ecdc, 0.3],
    ],
  },
  {
    name: "Hydrant",
    bits: [
      [0, 0, 0, 0.5, 0.12, 0.5, 0xb83a2a],
      [0, 0.12, 0, 0.34, 0.6, 0.34, 0xe04a3a, 0.2],
      [0, 0.44, 0, 0.7, 0.2, 0.22, 0xe04a3a, 0.2],
      [0, 0.72, 0, 0.42, 0.14, 0.42, 0xb83a2a],
      [0, 0.86, 0, 0.2, 0.12, 0.2, 0xffd04a, 0.3],
    ],
  },
  {
    name: "Planter",
    bits: [
      [0, 0, 0, 1.1, 0.55, 1.1, 0xb8a494, 0.1],
      [0, 0.55, 0, 1, 0.3, 1, 0x4a9a58, 0.2],
      [0.2, 0.8, 0.1, 0.3, 0.2, 0.3, 0xf58cb0, 0.4],
      [-0.26, 0.8, -0.1, 0.3, 0.2, 0.3, 0xffd04a, 0.4],
    ],
  },
  {
    name: "Newspaper box",
    bits: [
      [0, 0.24, 0, 0.6, 0.9, 0.5, 0xc5203a, 0.1],
      [0, 0.6, 0.26, 0.46, 0.4, 0.02, 0xfff6ec, 0.5],
      [-0.22, 0, 0, 0.08, 0.24, 0.08, 0x1a1433],
      [0.22, 0, 0, 0.08, 0.24, 0.08, 0x1a1433],
    ],
  },
  {
    name: "Cone",
    bits: [
      [0, 0, 0, 0.7, 0.07, 0.7, 0xf07a3c],
      [0, 0.07, 0, 0.42, 0.4, 0.42, 0xf07a3c, 0.3],
      [0, 0.4, 0, 0.32, 0.2, 0.32, 0xfff6ec, 0.4],
      [0, 0.6, 0, 0.18, 0.3, 0.18, 0xf07a3c, 0.3],
    ],
  },
  {
    name: "Sunburst chair",
    bits: [
      [0, 0.46, 0, 0.66, 0.08, 0.62, 0xffc53a, 0.3],
      [0, 0.5, -0.28, 0.7, 0.7, 0.08, 0xffc53a, 0.3],
      [0, 1.2, -0.28, 0.36, 0.14, 0.08, 0xffc53a, 0.3],
      [-0.26, 0, 0.2, 0.08, 0.46, 0.08, 0xffc53a],
      [0.26, 0, 0.2, 0.08, 0.46, 0.08, 0xffc53a],
      [-0.26, 0, -0.24, 0.08, 0.46, 0.08, 0xffc53a],
      [0.26, 0, -0.24, 0.08, 0.46, 0.08, 0xffc53a],
    ],
  },
  {
    name: "Bicycle",
    bits: [
      [0, 0, -0.5, 0.1, 0.72, 0.72, 0x1a1433],
      [0, 0, 0.5, 0.1, 0.72, 0.72, 0x1a1433],
      [0, 0.5, 0, 0.1, 0.1, 1, 0x4ac0b0, 0.2],
      [0, 0.6, -0.2, 0.1, 0.4, 0.1, 0x4ac0b0, 0.2],
      [0, 0.98, -0.2, 0.2, 0.08, 0.34, 0x1a1433],
      [0, 0.6, 0.42, 0.08, 0.5, 0.08, 0x4ac0b0, 0.2],
      [0, 1.08, 0.42, 0.6, 0.07, 0.08, 0x1a1433],
    ],
  },
]
type Spot = {
  x: number
  y: number
  z: number
  yaw: number
  kind: number
  prop: Prop
  alive: boolean
  out: boolean
  tell: number
  hop: number
}
export function hiding(w: Field): Sport {
  const { hands: k } = w,
    r = romp(w, {
      at: [-1196, -58],
      yaw: 2.6,
      run: 5.6,
      far: 6.2,
      up: 3.6,
      leash: 58,
      jump: 0,
    }),
    { me, f, bits, kit } = r,
    mid: [number, number] = [-1204, -66],
    spots: Spot[] = r.strew(30, mid, 38, 4.4).map((s, i) => {
      const kind = i % kinds.length
      return {
        x: s[0],
        y: s[1],
        z: s[2],
        yaw: any(0, 6.28),
        kind,
        prop: kit.make(kinds[kind].bits),
        alive: false,
        out: false,
        tell: any(3, 9),
        hop: 0,
      }
    }),
    seekers = folk(r, 3 + floor(edge(2.4)), r.strew(6, mid, 34, 12, 20)),
    mine = kinds.map((q) => kit.make(q.bits)),
    HIDE = 42,
    SEEK = 62
  w.engine.empty([-1266, -1146, -124, 0])
  let part: "ready" | "hide" | "seek" | "over" = "ready",
    t = 7,
    as = 0,
    score = 0,
    found = 0,
    wrong = 0,
    changes = 3,
    swing = 0,
    sus = 0,
    held = 0
  const hidden = 6
  const seek = (won: boolean) => {
    part = "seek"
    t = SEEK - edge(14)
    w.sound(won ? "all" : "gasp")
    w.shout(won ? "Never found you. Your turn" : "Found you. Your turn", !won)
    seekers.list.forEach((q) => q.body.show(false))
    // Six of these are somebody.
    const pool = [...spots].sort(() => Math.random() - 0.5)
    pool.slice(0, hidden).forEach((s) => (s.alive = true))
  }
  w.shout("Pick something and stand still")
  return {
    frame(dt, time) {
      if (part !== "over") t -= dt
      swing = max(0, swing - dt)
      const hiding_ = part === "ready" || part === "hide"
      f.main = part === "seek" ? "Tag" : ""
      f.second = hiding_ && (part === "ready" || changes) ? "Change" : ""
      r.show(!hiding_)
      if (hiding_) {
        if (k.hits2 && (part === "ready" || changes > 0)) {
          as = (as + 1) % kinds.length
          if (part === "hide") changes--
          sus = min(1, sus + (part === "hide" ? 0.2 : 0))
          w.sound("pop")
          w.shout(kinds[as].name)
          for (let i = 0; i < 12; i++)
            bits.add(
              me.x,
              me.y + 0.6,
              me.z,
              any(-2, 2),
              any(1, 3),
              any(-2, 2),
              0xfff6ec,
              0.14,
              0.4,
              2,
            )
        }
        r.step(dt, time, 0.72)
        const hop = abs(sin(me.beat * 1.4)) * min(0.24, me.go * 0.07)
        mine.forEach((m, i) => {
          m.show(i === as)
          if (i === as)
            m.at(
              me.x,
              me.y + hop,
              me.z,
              me.yaw,
              0,
              sin(me.beat * 1.4) * min(0.18, me.go * 0.05),
            )
        })
      } else {
        mine.forEach((m) => m.show(false))
        r.step(dt, time, 1.1, part === "over")
      }
      if (part === "ready" && t <= 0) {
        part = "hide"
        t = HIDE + edge(12)
        w.sound("whistle")
        w.shout("Here they come. Don’t move")
      }
      // ------------------------------------------------------------ being looked for
      if (part === "hide") {
        // A crowd of the same thing nearby is the best cover there is.
        const like = spots.filter(
            (s) => s.kind === as && r.far(s.x, s.z) < 9,
          ).length,
          alone = spots.every((s) => r.far(s.x, s.z) > 7)
        let any_ = false
        for (const q of seekers.list) {
          const move = me.go > 0.5
          if (move) q.n = notice(r, q, dt, 15 + edge(4), 0.62, 1.2)
          else {
            // Standing still: only somebody right on top of them gets ideas.
            const d = r.far(q.x, q.z),
              near =
                d < 4.6 &&
                abs(
                  Math.atan2(
                    sin(atan2(me.x - q.x, me.z - q.z) - q.yaw),
                    cos(atan2(me.x - q.x, me.z - q.z) - q.yaw),
                  ),
                ) < 0.7
            q.n = clamp(
              q.n +
                (near
                  ? dt *
                    (0.16 +
                      edge(0.16) +
                      (alone ? 0.16 : 0) -
                      min(0.12, like * 0.05) +
                      sus * 0.2)
                  : -dt * 0.4),
            )
          }
          if (q.n > 0.2) any_ = true
          if (q.n >= 1) {
            r.jolt(0.5)
            saw(false, 2)
            score += floor(clamp((HIDE - t) / HIDE) * 200)
            seek(false)
            break
          }
          if (!q.to) {
            // They go from thing to thing, and now and then to where they saw it move.
            const s =
              q.n > 0.35 && move
                ? { x: me.x, z: me.z }
                : Math.random() < 0.26
                  ? { x: me.x + any(-6, 6), z: me.z + any(-6, 6) }
                  : spots[floor(any(0, spots.length))]
            q.to = [s.x, s.z]
            q.wait = 9
          }
          q.wait -= dt
          if (q.mood === "poke") {
            q.pace *= 0.8
            if (q.wait < 7.2) {
              q.mood = ""
              q.to = null
            }
          } else if (
            seekers.go(q, q.to[0], q.to[1], 2.5 + edge(0.8), dt, 1.7) ||
            q.wait < 0
          ) {
            q.mood = "poke"
            q.wait = 9
          }
          seekers.draw(q, time, { hold: q.mood === "poke" ? 1 : 0 })
        }
        held = any_ ? held + dt : 0
        if (part === "hide" && t <= 0) {
          score += 300
          saw(true, 4)
          seek(true)
        }
        probe.bad = seekers.list
      } else if (part === "ready")
        seekers.list.forEach((q) => seekers.draw(q, time, { hold: 1 }))
      // ------------------------------------------------------------------ looking
      if (part === "seek") {
        for (const s of spots) {
          if (!s.alive || s.out) continue
          s.tell -= dt
          if (s.tell < 0) {
            s.tell = any(4, 9) + edge(5)
            s.hop = 0.45
            if (r.far(s.x, s.z) < 16) w.sound("chitter")
          }
        }
        if (k.hits && swing <= 0) {
          swing = 0.5
          w.sound("swish")
          const s = spots
            .filter((q) => !q.out)
            .reduce<Spot | null>(
              (b, q) =>
                r.far(q.x, q.z) < min(2.5, b ? r.far(b.x, b.z) : 9) ? q : b,
              null,
            )
          if (s) {
            if (s.alive) {
              s.out = true
              found++
              score += 90
              saw(true, 2)
              w.sound("found")
              w.shout(`Found one, ${hidden - found} to go`)
              cheer(bits, s.x, s.y + 1, s.z, 26)
            } else {
              wrong++
              t -= 5
              s.hop = 0.2
              saw(false)
              w.sound("clang")
              w.shout(
                `That’s just a ${kinds[s.kind].name.toLowerCase()}. Five seconds`,
                true,
              )
            }
          }
        }
        if (t <= 0 || found === hidden) {
          part = "over"
          score += found === hidden ? 60 + ceil(max(0, t)) * 3 : 0
          w.sound("bells")
          w.done({
            score,
            text:
              found === hidden
                ? "Found every one of them. The mall is just furniture again."
                : found > 3
                  ? "Two of them are still out there. They’ll be there tomorrow. They’re very good."
                  : "Somewhere out there a hydrant is laughing.",
            rows: [
              ["Hid for", score >= 300 ? "The whole time" : "Not long enough"],
              ["Found", `${found} of ${hidden}`],
              ["Tagged a real one", String(wrong)],
            ],
          })
        }
      }
      for (const s of spots) {
        s.hop = max(0, s.hop - dt)
        const j = s.hop > 0 ? sin(time * 44) * 0.12 : 0
        s.prop.show(!s.out)
        s.prop.at(s.x, s.y + abs(j) * 0.8, s.z, s.yaw, 0, j)
      }
      bits.draw(dt, -1e9, (put) => {
        if (part === "hide")
          for (const q of seekers.list) {
            beam(r, put, q, 13, 0.55, lit(q.n))
            for (let i = 0; i < ceil(q.n * 5); i++)
              put(q.x, q.y + 2.5 + i * 0.18, q.z, 0.16, lit(q.n), 1)
          }
        if (part === "over")
          for (const s of spots)
            if (s.alive && !s.out)
              r.ring(put, s.x, s.z, s.y, 0.9, 0xffd04a, time, 14)
        if (part === "seek") {
          const s = spots.find((q) => q.alive && !q.out)
          probe.to = s ? { x: s.x, z: s.z } : null
        } else probe.to = null
      })
      f.big = part === "over" ? String(score) : String(ceil(max(0, t)))
      f.small =
        part === "ready"
          ? `Hide. You’re a ${kinds[as].name.toLowerCase()}`
          : part === "hide"
            ? held > 0.2
              ? "They’re looking right at you"
              : `Hold still, ${kinds[as].name.toLowerCase()}`
            : part === "seek"
              ? `${hidden - found} hiding, ${score} points`
              : ""
      f.bar = part === "hide" ? max(...seekers.list.map((q) => q.n)) : -1
      f.lo = 0
      f.hi = 0.01
      return f
    },
    drop() {
      w.engine.empty(null)
      r.drop()
    },
  }
}
