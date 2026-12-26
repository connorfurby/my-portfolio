import type { Bit } from "./engine"
import { edge, matched, saw, twisted } from "./ladder"
import { athlete, cue, inks, setup } from "./meet"
import {
  aim,
  any,
  cheer,
  clamp,
  ease,
  mix,
  round,
  wild,
  type Field,
  type Sport,
} from "./play"

// Spikeball. Two a side around a net the size of a hula hoop, and no sides at all: it
// comes off the net and can go anywhere. Three touches to get it back down there.
const { sin, cos, min, max, abs, PI, hypot, exp, random, atan2 } = Math
type P3 = [number, number, number]
const TO = 7,
  RING = 0.46
export function spikeball(w: Field): Sport {
  const { hands: k, engine: e } = w,
    s = setup(w, 48, 160, 80),
    { f, bits, kit } = s,
    lv = edge(1),
    [OX, OZ] = w.spot ?? [16, -682],
    low = (x: number, z: number) =>
      w.ground.low(OX + x, OZ + z) ?? e.height(OX + x, OZ + z),
    home = low(0, 0),
    rim: Bit[] = [
      ...Array.from({ length: 12 }, (_, i): Bit => {
        const a = (i / 12) * PI * 2
        return [
          sin(a) * RING,
          0.2,
          cos(a) * RING,
          0.27,
          0.06,
          0.07,
          0xffd04a,
          0.3,
          -a,
        ]
      }),
      ...Array.from({ length: 5 }, (_, i): Bit => {
        const a = (i / 5) * PI * 2
        return [sin(a) * RING, 0, cos(a) * RING, 0.05, 0.2, 0.05, 0x2a2440]
      }),
      [0, 0.2, 0, 0.8, 0.02, 0.6, 0x4a4464],
      [0, 0.2, 0, 0.6, 0.021, 0.8, 0x4a4464],
      ...[-0.24, 0, 0.24].flatMap((q): Bit[] => [
        [q, 0.222, 0, 0.02, 0.01, 0.78, 0xffe07a, 0.3],
        [0, 0.222, q, 0.78, 0.01, 0.02, 0xffe07a, 0.3],
      ]),
    ],
    ball = kit.make(round(0.15, 0xffd84a)),
    // You, whoever is with you, and the two of them.
    figs = [
      kit.figure(w.body),
      kit.figure(athlete(41, 0xc5203a)),
      kit.figure(athlete(810 + Math.round(lv * 9) * 7, inks[2])),
      kit.figure(athlete(930 + Math.round(lv * 9) * 5, inks[2])),
    ],
    ps = [
      { x: 0, z: 2.5, go: 0, beat: 0, arm: 0 },
      { x: 2.5, z: 0, go: 0, beat: 0, arm: 0 },
      { x: 0, z: -2.5, go: 0, beat: 0, arm: 0 },
      { x: -2.5, z: 0, go: 0, beat: 0, arm: 0 },
    ],
    pace = mix(3.2, 6, lv),
    slip = mix(0.16, 0.03, lv),
    quick = mix(1.15, 0.86, lv) * (twisted("quick") ? 0.88 : 1),
    score = [0, 0]
  kit.make(rim).at(OX, home, OZ)
  e.empty(
    [OX - 9, OX + 9, OZ - 9, OZ + 9],
    [OX - 0.7, OX + 0.7, OZ - 0.7, OZ + 0.7],
  )
  type Leg = { a: P3; b: P3; T: number; bow: number }
  // What's about to happen: somebody digs it, the other one sets it, and the first
  // one puts it away.
  let state: "serve" | "dig" | "set" | "spike" | "point" | "over" = "serve",
    t = 0,
    now = 0,
    legs: Leg[] = [],
    due = 0,
    meet: P3 = [0, 1, 0],
    side: 0 | 1 = 0,
    who = 0,
    server: 0 | 1 = 0,
    out = false,
    longest = 0,
    clean = 0,
    told = false,
    early = 0,
    look = 0,
    // Where theirs is going, for anybody quick enough to read it.
    tell: [number, number] | null = null
  const at = (l: Leg, q: number): P3 => [
      mix(l.a[0], l.b[0], q),
      mix(l.a[1], l.b[1], q) + 4 * l.bow * q * (1 - q),
      mix(l.a[2], l.b[2], q),
    ],
    total = () => legs.reduce((a, l) => a + l.T, 0),
    where = (time: number): P3 => {
      let q = time
      for (const l of legs) {
        if (q <= l.T) return at(l, clamp(q / l.T))
        q -= l.T
      }
      return legs.length ? legs[legs.length - 1].b : [ps[who].x, 1.1, ps[who].z]
    },
    mate = (i: number) => i ^ 1,
    far = (i: number, p: P3 | [number, number, number]) =>
      hypot(ps[i].x - p[0], ps[i].z - p[2])
  // Down onto the net and away again, off in some direction.
  const slam = (
    from: P3,
    by: 0 | 1,
    turn: number,
    reach: number,
    rise: number,
    good: boolean,
  ) => {
    now = 0
    side = by ? 0 : 1
    out = !good
    const o = good ? 0 : any(0.5, 0.75),
      hit: P3 = [sin(turn) * -o, good ? 0.24 : 0.1, cos(turn) * -o],
      T = (hypot(from[0], from[2]) / 9) * quick
    legs = [
      { a: from, b: hit, T: max(0.16, T), bow: 0 },
      {
        a: hit,
        b: [sin(turn) * reach, 0.1, cos(turn) * reach],
        T: (0.55 + rise * 0.34) * quick,
        bow: rise,
      },
    ]
    // Whichever of them is nearer goes for it.
    due = legs[0].T + legs[1].T * 0.74
    meet = where(due)
    const a = side ? 2 : 0
    who = far(a, meet) <= far(a + 1, meet) ? a : a + 1
    state = "dig"
    longest++
    w.sound(good ? "thump" : "rim")
    for (let i = 0; i < 8; i++)
      bits.add(
        OX,
        home + 0.3,
        OZ,
        any(-2, 2),
        any(1, 3),
        any(-2, 2),
        0xffd04a,
        0.06,
        0.4,
      )
  }
  // Up, for somebody else to get under.
  const lift = (from: P3, x: number, z: number, h: number, T: number) => {
    now = 0
    legs = [
      { a: from, b: [x, h, z], T, bow: 1.5 },
      { a: [x, h, z], b: [x * 1.15, 0.1, z * 1.15], T: 0.3, bow: 0 },
    ]
    due = T
    meet = [x, h, z]
    w.sound("tap")
  }
  const serve = () => {
    state = "serve"
    t = 0
    legs = []
    longest = 0
    out = false
    tell = null
    who = server ? 2 : 0
    side = server
    Object.assign(ps[0], { x: 0, z: 2.5 })
    Object.assign(ps[1], { x: 2.5, z: 0 })
    Object.assign(ps[2], { x: 0, z: -2.5 })
    Object.assign(ps[3], { x: -2.5, z: 0 })
  }
  let best = 0
  const point = (to: 0 | 1, text: string) => {
    if (state === "point" || state === "over") return
    state = "point"
    t = 0
    score[to]++
    server = to
    best = max(best, longest)
    saw(!to)
    w.shout(text, !!to)
    w.sound(to ? "gasp" : "roar")
    if (!to) cheer(bits, OX + ps[0].x, home + 1.8, OZ + ps[0].z, 22)
  }
  serve()
  w.shout(`Spikeball, first to ${TO}`)
  // What the stick points at, as a direction on the lawn. Nothing held is straight on.
  const heading = () => {
    const m = hypot(k.x, k.y)
    return look + (m > 0.25 ? atan2(-k.x, k.y) : 0)
  }
  const theirs = () => {
    // Away from both of you, or as near as they can manage.
    let turn = 0,
      gap = -1
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2 + random() * 0.3,
        d =
          min(
            ...[0, 1].map((n) =>
              hypot(ps[n].x - sin(a) * 3, ps[n].z - cos(a) * 3),
            ),
          ) +
          random() * mix(3, 0.8, lv)
      if (d > gap) {
        gap = d
        turn = a
      }
    }
    return turn
  }
  let plan = 0
  return {
    frame(dt, time) {
      t += dt
      now += dt
      early = max(0, early - dt)
      const press = !!(k.hits || k.hits2),
        soft = !!k.hits2
      ps.forEach((p) => (p.arm = max(0, p.arm - dt * 3)))
      if (state === "serve") {
        if (server) {
          if (t > 1.2) {
            ps[2].arm = 1
            slam(
              [ps[2].x, 1.2, ps[2].z],
              1,
              any(-0.7, 0.7),
              any(3, 3.8),
              1.1,
              true,
            )
          }
        } else if (press && t > 0.35) {
          const q = clamp(1 - abs(1 - ((time * 0.9) % 2)) * 1.5)
          ps[0].arm = 1
          slam(
            [ps[0].x, 1.2, ps[0].z],
            0,
            heading() + wild() * (1 - q) * 0.4,
            mix(2.8, 4, q),
            mix(1.2, 0.7, q),
            true,
          )
        }
      } else if (state !== "point" && state !== "over") {
        const mine = who === 0
        if (mine && press) {
          const off = abs(now - due),
            q = clamp(1.12 - off / 0.24) * (1 - max(0, far(0, meet) - 1))
          if (off < 0.3 && far(0, meet) < 1.9 && !early) {
            const from = where(now)
            ps[0].arm = 1
            if (state === "dig") {
              // Up to whoever is with you, or somewhere near them.
              const m = ps[1],
                r = (1 - q) * 1.8
              lift(
                from,
                m.x * 0.8 + wild() * r,
                m.z * 0.8 + wild() * r,
                1.2,
                0.95,
              )
              state = "set"
              who = 1
              if (q > 0.88) {
                clean++
                w.shout("Clean dig")
              }
            } else {
              const good = q > 0.24 || random() < 0.4
              slam(
                from,
                0,
                heading() + wild() * (1 - q) * 0.7,
                soft ? any(1.1, 1.5) : mix(2.7, 4.6, q),
                soft ? 0.45 : mix(1.5, 0.5, q),
                good,
              )
              if (good && q > 0.86) w.shout(soft ? "Little one" : "Spike")
            }
          } else if (!early) {
            early = 0.4
            ps[0].arm = 1
            w.sound("swish")
          }
        } else if (!mine && now >= due) {
          const d = far(who, meet),
            foe = who > 1,
            rush = clamp((d - 0.3) * 0.7),
            from = where(due),
            miss =
              d > 1.15 ||
              random() <
                (foe
                  ? slip * 0.6 + longest * 0.03 + rush * mix(0.5, 0.25, lv)
                  : 0.02 + rush * 0.25)
          if (!(out && state === "dig") && !miss) {
            const m = ps[mate(who)]
            ps[who].arm = 1
            if (state === "dig") {
              lift(from, m.x * 0.8, m.z * 0.8, 1.2, 0.95)
              who = mate(who)
              state = "set"
            } else if (state === "set") {
              // A good set hangs a stride back from the net.
              const n = mate(who),
                p = ps[n],
                r = hypot(p.x, p.z) || 1
              lift(from, (p.x / r) * 1.45, (p.z / r) * 1.45, 1.35, 1.05)
              who = n
              state = "spike"
              if (foe) {
                plan = theirs()
                tell = [sin(plan) * 3, cos(plan) * 3]
              }
            } else {
              tell = null
              const cut = random() < 0.12 + lv * 0.15
              slam(
                from,
                foe ? 1 : 0,
                plan,
                cut ? 1.4 : any(2.9, 4.2),
                cut ? 0.5 : any(0.6, 1.2),
                random() > slip * 0.7,
              )
            }
          }
        }
        if (now > total()) {
          tell = null
          if (state === "dig") {
            // Nobody got it. If it never touched the net, that's on whoever hit it.
            const by = side ? 0 : 1
            if (out) point(by ? 0 : 1, "Off the rim")
            else
              point(
                by as 0 | 1,
                longest < 2 ? "Ace" : by ? "Down" : "Nobody home",
              )
          } else point(who > 1 ? 0 : 1, "Dropped it")
        }
      } else if (state === "point" && t > 1.5) {
        const top = max(score[0], score[1])
        if (top >= TO && (abs(score[0] - score[1]) > 1 || top >= TO + 4)) {
          state = "over"
          t = 0
        } else serve()
      }
      if (state === "over" && !told) {
        told = true
        const d = score[0] - score[1]
        w.shout(d > 0 ? "Game" : "Their game", d < 0)
        w.sound(d > 0 ? "roar" : "horn")
        w.done({
          score: matched(d > 0, d > 0 ? d / 6 : score[0] / TO),
          text:
            d > 0
              ? "Shoes off, sunglasses on, undefeated."
              : "They have matching headbands. You should have known.",
          rows: [
            ["Final", `${score[0]}–${score[1]}`],
            ["Longest rally", `${best} spikes`],
            ["Clean digs", String(clean)],
          ],
        })
      }
      // ---------------------------------------------------------------- running
      const busy = state === "dig" || state === "set" || state === "spike"
      ps.forEach((p, i) => {
        let tx = p.x,
          tz = p.z,
          v = i > 1 ? pace : i ? 5 : 6
        const mineSide = i > 1 ? 1 : 0
        if (busy && who === i) {
          const r = hypot(meet[0], meet[2]) || 1
          tx = meet[0] + (meet[0] / r) * 0.4
          tz = meet[2] + (meet[2] / r) * 0.4
          if (state === "dig" && now < (i > 1 ? mix(0.3, 0.12, lv) : 0.1)) v = 0
        } else if (i === 0 && busy && hypot(k.x, k.y) > 0.2) {
          const a = look + atan2(-k.x, k.y)
          tx = p.x + sin(a)
          tz = p.z + cos(a)
          v = 4.4
        } else if (busy) {
          // Spread out: opposite whoever has it on their side, a bit off the net.
          const m = ps[mate(i)],
            mr = hypot(m.x, m.z) || 1,
            r = side === mineSide ? 2.1 : 2.9,
            a = atan2(-m.x / mr, -m.z / mr) + (side === mineSide ? 0.9 : 0)
          tx = sin(a) * r
          tz = cos(a) * r
          v = i ? 3 : side ? 0 : 2.4
        }
        const d = hypot(tx - p.x, tz - p.z)
        p.go = ease(p.go, busy ? min(v, d * 7) : 0, 14, dt)
        if (d > 0.02) {
          p.x += ((tx - p.x) / d) * p.go * dt
          p.z += ((tz - p.z) / d) * p.go * dt
        }
        const r = hypot(p.x, p.z)
        if (r < 0.95) {
          p.x *= 0.95 / (r || 1)
          p.z *= 0.95 / (r || 1)
        }
        if (r > 7) {
          p.x *= 7 / r
          p.z *= 7 / r
        }
        p.beat += p.go * dt * 2
      })
      // ---------------------------------------------------------------- drawing
      const b =
        state === "serve"
          ? ([ps[who].x * 0.86 + 0.2, 1.05, ps[who].z * 0.86] as P3)
          : where(now)
      ball.at(OX + b[0], home + b[1], OZ + b[2], time * 4, time * 6)
      ps.forEach((p, i) => {
        const run = p.go > 1.2 && busy && who === i,
          yaw =
            run && hypot(meet[0] - p.x, meet[2] - p.z) > 0.8
              ? atan2(meet[0] - p.x, meet[2] - p.z)
              : atan2(-p.x, -p.z)
        s.pose(
          figs[i],
          OX + p.x,
          low(p.x, p.z),
          OZ + p.z,
          yaw,
          p.beat,
          p.go / 3.4,
          time + i,
          {
            arm: p.arm,
            hold: busy && who === i ? 0.7 : 0.35,
            duck: busy && who !== i && (side === 1) !== i > 1 ? 0.3 : 0,
            wave:
              state === "over" && score[i > 1 ? 1 : 0] > score[i > 1 ? 0 : 1]
                ? 1
                : 0,
          },
        )
      })
      // Behind you, whichever way round you've ended up.
      const want = atan2(-ps[0].x, -ps[0].z)
      let turn = want - look
      turn = atan2(sin(turn), cos(turn))
      look += turn * (dt ? 1 - exp(-dt * 2.6) : 1)
      const tall = k.aspect < 1,
        back = tall ? 6.2 : 4.4,
        r = hypot(ps[0].x, ps[0].z)
      aim(
        f,
        OX - sin(look) * (r * 0.7 + back),
        home + (tall ? 6.2 : 5),
        OZ - cos(look) * (r * 0.7 + back),
        OX + b[0] * 0.14 + sin(look) * 0.4,
        home + 0.6,
        OZ + b[2] * 0.14 + cos(look) * 0.4,
        1 - exp(-dt * 6) || 1,
      )
      const mine = busy && who === 0
      bits.draw(dt, home, (dot) => {
        const ring = (x: number, z: number, q: number, c: number) => {
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * PI * 2
            dot(
              OX + x + cos(a) * q,
              home + 0.1,
              OZ + z + sin(a) * q,
              0.08,
              c,
              1,
            )
          }
        }
        if (state !== "serve")
          dot(OX + b[0], home + 0.05, OZ + b[2], 0.14, 0x2a2440, 0)
        if (mine)
          ring(
            meet[0],
            meet[2],
            0.3 + clamp(due - now, 0, 1) * 1.1,
            abs(now - due) < 0.09 ? 0x7ae08a : 0xffd04a,
          )
        // Reading them gets harder: the ring turns up later each level.
        if (tell && state === "spike" && due - now < mix(1, 0.3, lv))
          ring(tell[0], tell[1], 0.5, 0xff5a6a)
        if ((mine && state === "spike") || (state === "serve" && !server)) {
          const a = heading()
          for (let i = 1; i < 9; i++)
            dot(
              OX + sin(a) * (0.5 + i * 0.32),
              home + 0.1,
              OZ + cos(a) * (0.5 + i * 0.32),
              0.07 + (i === 8 ? 0.08 : 0),
              0x7fe3f4,
              1,
            )
        }
      })
      cue(
        state === "serve" && !server
          ? 1
          : mine && now > due - 0.05 && now < due + 0.2
            ? 2
            : 0,
      )
      f.big = `${score[0]}–${score[1]}`
      f.small =
        state === "over"
          ? ""
          : mine
            ? state === "dig"
              ? "Yours. Get under it"
              : "Put it away"
            : `First to ${TO}`
      f.main =
        state === "over" || state === "point"
          ? ""
          : state === "serve"
            ? server
              ? ""
              : "Serve"
            : mine && state === "dig"
              ? "Dig"
              : "Spike"
      f.second = mine && state === "spike" ? "Tap it" : ""
      if (state === "serve" && !server) {
        f.bar = 1 - abs(1 - ((time * 0.9) % 2))
        f.lo = 0.8
        f.hi = 1
      } else {
        f.bar = mine ? clamp(1 - (due - now) / 0.8) * 0.86 : -1
        f.lo = 0.75
        f.hi = 0.97
      }
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
