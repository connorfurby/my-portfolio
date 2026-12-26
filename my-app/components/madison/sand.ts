import { edge, matched, twisted } from "./ladder"
import { outfit, person } from "./figures"
import { held } from "./kitroom"
import { beat, everybody, opponent } from "./rivals"
import {
  aim,
  any,
  bag,
  bob,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  mix,
  posed,
  stride,
  type Field,
  type P2,
  type Sport,
} from "./play"

// Two on two in the sand by the Lakeshore dorms. Three touches a side: dig it
// up, get it set, and put it away. Across is u, to the right; v is toward the
// net and over it, with the far side positive.
const { sin, cos, abs, min, max, PI, hypot, exp, sqrt } = Math
export const COURT: P2 = [-2523, -221]
const WIDE = 4.4,
  LONG = 8.4,
  G = 9.2,
  R = 0.24,
  TAPE = 2.75,
  // How far a pair of arms reaches, and how high the hands get in a jump.
  REACH = 1.35,
  HIGH = 3.35
type Player = {
  u: number
  v: number
  // Off the ground, and going up.
  y: number
  vy: number
  side: 1 | -1
  arms: number
  beat: number
  pace: number
}
export const pairs = [
  {
    name: "A guy from the floor and his other half",
    get: 0.55,
    hit: 0.35,
    pace: 3.4,
  },
  { name: "The RAs", get: 0.66, hit: 0.5, pace: 3.9 },
  { name: "Intramural champs", get: 0.75, hit: 0.65, pace: 4.4 },
  { name: "Club team", get: 0.83, hit: 0.78, pace: 4.9 },
  { name: "Two All-Americans, resting", get: 0.89, hit: 0.9, pace: 5.4 },
]
export function volley(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(46),
    // The Lakeshore courts, or the floor of the Field House.
    [CX, CZ]: P2 = w.at ? [w.at[0], w.at[2]] : (w.spot ?? COURT),
    gy = w.at?.[1] ?? (g.low(CX, CZ + 4) ?? e.height(CX, CZ)) + 0.02,
    X = (u: number) => CX + u,
    // The home side is the one by the path, so the lake is over the net.
    Z = (v: number) => CZ - v
  f.room = !!w.at
  e.empty([CX - 9, CX + 9, CZ - 15, CZ + 15])
  const ball = kit.make(held("volley", R)),
    bits = kit.keep(dust(e, 200, 140)),
    who: Player[] = [
      { u: -1.8, v: -5.5, y: 0, vy: 0, side: -1, arms: 0, beat: 0, pace: 0 },
      { u: 2, v: -4.5, y: 0, vy: 0, side: -1, arms: 0, beat: 1, pace: 0 },
      { u: -2, v: 5, y: 0, vy: 0, side: 1, arms: 0, beat: 2, pace: 0 },
      { u: 2, v: 5, y: 0, vy: 0, side: 1, arms: 0, beat: 3, pace: 0 },
    ],
    // A friend, then whoever is across the net: two of them, and a new two for
    // every set.
    others = everybody.sand,
    bodies = [
      kit.figure(w.body),
      kit.figure(
        person({
          ...outfit(18),
          coat: 0xc5203a,
          trim: 0xfff6ec,
          pants: 0x2a2440,
          pack: undefined,
          scarf: undefined,
          hat: undefined,
        }),
      ),
      opponent(kit, "sand"),
      opponent(kit, "sand"),
    ],
    p = posed(0.9)
  let phase: "serve" | "play" | "point" | "over" = "serve",
    t = 0,
    level = 0,
    // This set: ours, theirs.
    us = 0,
    they = 0,
    sets = 0,
    score = 0,
    kills = 0,
    digs = 0,
    blocks = 0,
    rally = 0,
    longest = 0,
    ours = true,
    // The ball, who touched it last, and how many times that side has.
    bu = 0,
    bh = 2,
    bv = -8,
    bvu = 0,
    bvh = 0,
    bvv = 0,
    last = -1,
    touches = 0,
    side: 1 | -1 = -1,
    // Whoever has the next one, and where it will come down.
    next = 0,
    lu = 0,
    lv = 0,
    power = 0,
    press = 9
  // Who they are this time.
  const pair = () => {
    const i = min(pairs.length - 1, Math.floor(level + edge(5))) * 2
    for (const q of [0, 1]) {
      const b = bodies[2 + q]
      if ("be" in b) b.be(others[i + q])
    }
  }
  pair()
  const foe = () => {
    // Between two of them, for the levels in between.
    const at = min(pairs.length - 1, level + edge(5)),
      a = pairs[Math.floor(at)],
      b = pairs[min(pairs.length - 1, Math.floor(at) + 1)],
      q = at - Math.floor(at)
    return {
      name: a.name,
      get: mix(a.get, b.get, q),
      hit: mix(a.hit, b.hit, q),
      pace: mix(a.pace, b.pace, q) * (twisted("quick") ? 1.2 : 1),
    }
  }
  const plan = (h: number) => {
    // Seconds until the ball is falling through a height, and where that is.
    const d = bvh * bvh + 2 * G * (bh - h)
    const s = d < 0 ? bvh / G : (bvh + sqrt(d)) / G
    return [max(0, s), bu + bvu * max(0, s), bv + bvv * max(0, s)]
  }
  const send = (u: number, v: number, top: number, h = 0) => {
    // Up to a height and down to a spot.
    const up = sqrt(2 * G * max(0.3, top - bh)),
      s = up / G + sqrt((2 * max(0.2, top - h)) / G)
    bvh = up
    bvu = (u - bu) / s
    bvv = (v - bv) / s
  }
  const smash = (u: number, v: number, time: number) => {
    bvu = (u - bu) / time
    bvv = (v - bv) / time
    bvh = (R - bh) / time + (G * time) / 2
    // Over the tape, whatever it takes.
    const s = -bv / bvv
    if (s > 0 && s < time) {
      const h = bh + bvh * s - (G * s * s) / 2
      if (h < TAPE + 0.25) bvh += (TAPE + 0.25 - h) / s
    }
  }
  const spray = (u: number, v: number, n: number) => {
    for (let i = 0; i < n; i++)
      bits.add(
        X(u),
        gy + 0.05,
        Z(v),
        any(-2, 2),
        any(1, 3),
        any(-2, 2),
        0xd8b88a,
        0.1,
        0.6,
      )
  }
  const claim = () => {
    // Nearest of the side it is falling on, but never the same one twice.
    const [, u, v] = plan(0.9)
    lu = u
    lv = v
    side = (bvv > 0 && v > 0) || (abs(bvv) < 0.1 && bv > 0) || v > 0 ? 1 : -1
    const pair = side < 0 ? [0, 1] : [2, 3]
    next =
      pair
        .filter((i) => i !== last)
        .sort(
          (a, b) =>
            hypot(who[a].u - u, who[a].v - v) -
            hypot(who[b].u - u, who[b].v - v),
        )[0] ?? pair[0]
  }
  const touch = (i: number) => {
    const s = who[i].side
    if (last < 0 || who[last].side !== s) touches = 0
    touches++
    last = i
    who[i].arms = 1
    w.sound(touches === 3 ? "thump" : "toss")
    bits.add(X(bu), gy + bh, Z(bv), 0, 1, 0, 0xffd04a, 0.14, 0.3)
  }
  const point = (mine: boolean, text: string) => {
    if (phase !== "play") return
    phase = "point"
    t = 0
    ours = mine
    longest = max(longest, rally)
    if (mine) {
      us++
      score += 10 + min(15, rally * 2)
      w.shout(`${text} +${10 + min(15, rally * 2)}`)
      w.sound("roar")
      cheer(bits, X(who[0].u), gy + 2, Z(who[0].v), 26)
    } else {
      they++
      w.shout(text, true)
      w.sound("gasp")
    }
  }
  const serve = () => {
    phase = "serve"
    t = power = 0
    last = -1
    touches = rally = 0
    who[0].u = ours ? 0 : -1.9
    who[0].v = ours ? -LONG - 0.4 : -5.4
    who[1].u = 2
    who[1].v = ours ? -3.5 : -5
    who[2].u = ours ? -2 : 0
    who[2].v = ours ? 5.2 : LONG + 0.4
    who[3].u = 2
    who[3].v = 5
    who.forEach((q) => (q.y = q.vy = 0))
  }
  serve()
  w.shout(foe().name)
  return {
    frame(dt, time) {
      t += dt
      press += dt
      const me = who[0],
        mate = who[1]
      if (k.hits) press = 0
      // ------------------------------------------------------------- serving
      if (phase === "serve") {
        const s = ours ? me : who[2]
        bu = s.u + 0.3
        bv = s.v
        bh = 1.4
        if (ours) {
          me.u = clamp(me.u + k.x * dt * 3, -3.6, 3.6)
          if (k.main) power = min(1, power + dt * 0.85)
          if ((k.lets && power > 0.05) || power >= 1) {
            bh = 2.4
            const long = mix(1, LONG + 1.6, power)
            smash(
              clamp(k.x * 4 + any(-0.4, 0.4), -5, 5),
              long,
              mix(1.9, 1.25, power),
            )
            phase = "play"
            touch(0)
            touches = 0
            claim()
          }
        } else if (t > 1.3) {
          bh = 2.4
          smash(any(-3.4, 3.4), any(-7.4, -4), mix(1.95, 1.3, foe().hit))
          phase = "play"
          touch(2)
          touches = 0
          claim()
        }
      }
      // ------------------------------------------------------------ the ball
      if (phase === "play" || phase === "point") {
        for (let i = 0; i < 3; i++) {
          const s = dt / 3,
            was = bv
          bvh -= G * s
          bu += bvu * s
          bh += bvh * s
          bv += bvv * s
          if (was * bv <= 0 && was !== bv && phase === "play") {
            if (bh < TAPE + R * 0.5 && bh > 1.4 && abs(bu) < 4.7) {
              // Into the net, and down it.
              bv = was
              bvv *= -0.12
              bvu *= 0.3
              w.sound("swish")
            } else {
              touches = 0
              rally++
              last = -1
              claim()
              // Somebody up at the net, with their arms in the way.
              for (const j of bv > 0 ? [2, 3] : [0, 1]) {
                const q = who[j]
                if (
                  q.y > 0.35 &&
                  abs(q.v) < 1.5 &&
                  abs(q.u - bu) < 0.8 &&
                  bh < HIGH + 0.5
                ) {
                  bvv *= -0.75
                  bvh = -2
                  bv = -Math.sign(bv) * 0.02
                  last = j
                  q.arms = 1
                  w.sound("caught")
                  if (!j) {
                    blocks++
                    score += 6
                    w.shout("Block")
                  }
                  claim()
                }
              }
            }
          }
          if (bh < R) {
            bh = R
            bvh *= -0.2
            bvu *= 0.3
            bvv *= 0.3
            spray(bu, bv, 8)
            if (phase === "play") {
              const out = abs(bu) > WIDE + R || abs(bv) > LONG + R,
                hitBy = last < 0 ? (bv > 0 ? -1 : 1) : who[last].side
              if (last >= 0 && who[last].side === (bv > 0 ? 1 : -1) && !out)
                point(hitBy > 0, hitBy > 0 ? "They dropped it" : "Dropped it")
              else if (out)
                point(hitBy > 0, hitBy > 0 ? "Out" : "You put it out")
              else
                point(
                  bv > 0,
                  bv > 0 ? (rally < 2 ? "Ace" : "Kill") : "In the sand",
                )
              if (bv > 0 && ours && !out) kills++
            }
          }
        }
      }
      // ------------------------------------------------------------- the feet
      const chase = (q: Player, u: number, v: number, pace: number) => {
        const dx = u - q.u,
          dz = v - q.v,
          l = hypot(dx, dz),
          go = min(pace * dt, l)
        if (l > 0.05) {
          q.u += (dx / l) * go
          q.v += (dz / l) * go
        }
        q.pace = ease(q.pace, l > 0.15 ? pace / 3.4 : 0, 10, dt)
      }
      if (phase === "play") {
        const [due, du_, dv_] = plan(touches === 2 && side < 0 ? 2.6 : 1.1)
        // Me: the stick moves, and hands off they drift under the ball.
        const mine_ = side < 0 && next === 0,
          attack = mine_ && touches === 2,
          want: P2 = mine_
            ? [du_ - 0.1, dv_ - (attack ? 0.45 : 0.2)]
            : side < 0
              ? touches
                ? [-mate.u * 0.8, -2.4]
                : [me.u, -5]
              : // Their ball. Up to the net to block, if that is wanted.
                [clamp(me.u, -3.4, 3.4), k.y > 0.4 ? -0.7 : -5.6]
        const l = hypot(k.x, k.y)
        if (me.y <= 0) {
          if (l > 0.2 && !(attack && due < 0.35)) {
            me.u += k.x * 5.2 * dt
            me.v += k.y * 5.2 * dt
            me.pace = ease(me.pace, 1.5 * l, 10, dt)
          }
          // The better part of finding the ball is done for them.
          const help = l > 0.2 ? 0.35 : 1
          if (side < 0 || l < 0.2)
            chase(me, want[0], want[1], (mine_ ? 5.6 : 3) * help)
        }
        me.u = clamp(me.u, -6.5, 6.5)
        me.v = clamp(me.v, -11, -0.55)
        // Theirs coming over: a jump at the net is a block.
        if (k.hits && me.y <= 0 && (attack || (side > 0 && me.v > -1.9)))
          me.vy = 4.7
        // My touch: pressed about when it gets here.
        const near = hypot(bu - me.u, bv - me.v)
        if (mine_ && attack) {
          if (
            press < 0.42 &&
            me.y > 0.25 &&
            near < 1.25 &&
            bh > 2 &&
            bh < HIGH + 0.4 &&
            bvh < 1.5
          ) {
            touch(0)
            if (k.second) {
              smash(clamp(k.x * 3.4, -4, 4), 1.8, 0.95)
              w.shout("Tipped")
            } else {
              const clean = 1 - min(1, abs(me.y - 0.95) / 0.95)
              smash(
                clamp(k.x * 4.6 + any(-0.4, 0.4) * (2 - clean), -5.2, 5.2),
                clamp(5.4 + k.y * 3 + any(-0.5, 0.5), 1.5, 9.6),
                mix(0.85, 0.48, clean),
              )
              if (clean > 0.7) w.shout("Crushed")
            }
            claim()
          } else if (bh < 1.15 && bvh < 0 && near < REACH && press < 0.5) {
            // Late: it goes over, politely.
            touch(0)
            send(any(-2, 2), any(4, 7), 4.4)
            claim()
          }
        } else if (
          mine_ &&
          bvh < 0 &&
          bh < 1.75 &&
          near < REACH + 0.25 &&
          press < 0.32
        ) {
          const good = 1 - min(1, abs(bh - 1.1) / 0.8)
          touch(0)
          digs++
          score += 1
          if (touches < 2)
            send(
              mate.u * 0.5 + any(-1, 1) * (1.2 - good),
              -2.2 - (1 - good) * 1.4,
              5 + good * 0.6,
              1.8,
            )
          else
            // The second one is a set, for the other one to hit.
            send(clamp(mate.u, -3, 3) + any(-0.4, 0.4), -1.1, 5.4, 2.6)
          if (good > 0.8) w.shout(touches < 2 ? "Perfect dig" : "Nice set")
          claim()
        }
        // My partner, who is good, and whoever is over there, who vary.
        for (const i of [1, 2, 3]) {
          const q = who[i],
            f_ = q.side < 0 ? { get: 0.94, hit: 0.72, pace: 5.2 } : foe(),
            on = next === i && side === q.side,
            third = touches === 2
          const [when, pu, pv] = plan(on && third ? 2.7 : 1)
          if (q.y <= 0) {
            if (on) chase(q, pu, pv - (third ? 0.4 * -q.side : 0), f_.pace)
            else if (side === q.side)
              chase(
                q,
                touches ? clamp(-bu, -2.6, 2.6) : q.u,
                q.side * (touches ? 1.9 : 5),
                f_.pace * 0.75,
              )
            else
              chase(q, (i % 2 ? 2 : -2) + bu * 0.2, q.side * 5.2, f_.pace * 0.7)
          }
          if (on && last !== i) {
            const d = hypot(bu - q.u, bv - q.v)
            if (third && when < 0.42 && q.y <= 0 && d < 2.4) q.vy = 4.6
            const hot = third
              ? q.y > 0.3 && d < 1.4 && bh < HIGH + 0.3 && bh > 1.8 && bvh < 0
              : bh < 1.35 && bvh < 0 && d < REACH + 0.2
            if (hot || (third && bh < 1.1 && d < REACH)) {
              // A hard one is hard to keep up.
              const v = hypot(bvu, bvv),
                sure = touches
                  ? 0.97
                  : f_.get + 0.25 - clamp((v - 7) / 14) * 0.62
              touch(i)
              if (Math.random() > sure) {
                bvh = any(2, 4)
                bvu = any(-6, 6)
                bvv = q.side * any(1, 5)
                w.sound("thud")
              } else if (touches === 1)
                send(any(-1.4, 1.4), q.side * any(1.8, 2.8), 5.3, 1.8)
              else if (touches === 2) {
                const to = who[q.side < 0 ? 0 : i === 2 ? 3 : 2]
                send(
                  clamp(to.u, -2.8, 2.8),
                  q.side * 1.15,
                  q.side < 0 ? 5.9 : 5.2,
                  2.6,
                )
              } else if (hot && Math.random() < 0.25 + f_.hit * 0.7) {
                // Away from whoever is nearest, a bit.
                const far = q.side > 0 ? (me.u > 0 ? -1 : 1) : 1
                smash(
                  far * any(0.8, 3.9),
                  -q.side * any(3, 7.8),
                  mix(1.15, 0.68, f_.hit),
                )
              } else send(any(-3, 3), -q.side * any(3.5, 7.5), 4.6)
              claim()
            }
          }
        }
      }
      if (phase === "point") {
        me.pace = ease(me.pace, 0, 8, dt)
        if (t > 1.8) {
          const won = us >= 5 && us > they,
            lost = they >= 5
          if (won) for (const b of bodies) if ("who" in b) beat(b.who)
          if (won && w.endless) {
            sets++
            level++
            score += 40
            us = they = 0
            pair()
            w.shout("Set. Next up: " + foe().name)
            w.sound("all")
            serve()
          } else if (lost || won) {
            if (won) sets++
            phase = "over"
            w.done({
              score: w.endless
                ? score
                : matched(won, won ? (us - they) / 4 : us / 5),
              text:
                sets > 3
                  ? "Somebody’s calling the athletic department."
                  : sets > 1
                    ? "You own this court until somebody says otherwise."
                    : sets
                      ? "A set! There’s sand in everything you have."
                      : "The sand is very soft, and you found most of it.",
              rows: [
                w.endless
                  ? ["Sets won", String(sets)]
                  : ["Final", `${us}–${they}`],
                ["Kills", String(kills)],
                ["Digs and blocks", `${digs} and ${blocks}`],
                ["Longest rally", String(longest)],
              ],
            })
          } else serve()
        }
      }
      // ------------------------------------------------------------- drawing
      who.forEach((q, i) => {
        if (q.vy || q.y > 0) {
          q.vy -= 11 * dt
          q.y = max(0, q.y + q.vy * dt)
          if (q.y <= 0) {
            q.vy = 0
            spray(q.u, q.v, 5)
          }
        }
        q.arms = max(0, q.arms - dt * 2.6)
        q.beat += q.pace * dt * 6
        stride(p, q.beat, q.y > 0 ? 0 : q.pace, time + i)
        p.x = X(q.u)
        p.y = gy + q.y * 1.1 + bob(q.beat, q.pace)
        p.z = Z(q.v)
        p.yaw = q.side < 0 ? PI : 0
        p.floor = gy
        const at =
          next === i && phase === "play" && hypot(bu - q.u, bv - q.v) < 3
        if (q.y > 0.05) {
          // Arm back, then through it.
          p.swing[2] = q.arms ? mix(1.2, 3.2, q.arms) : 3.4
          p.swing[3] = 2.2
          p.swing[4] = p.swing[5] = -0.5
        } else if (at && touches === 1) p.swing[2] = p.swing[3] = 2.7
        else if (at || q.arms) {
          p.swing[2] = p.swing[3] = 0.95 + q.arms * 0.7
          p.side[2] = 0.35
          p.side[3] = -0.35
          p.pitch = 0.2
        }
        if (phase === "point" && t < 1.4 && q.side < 0 === ours)
          p.swing[2] = p.swing[3] = 2.9
        bodies[i].pose(p)
      })
      ball.at(X(bu), gy + bh, Z(bv), time * 3, time * 5)
      const [due] = plan(touches === 2 && side < 0 && next === 0 ? 2.7 : 1.1)
      bits.draw(dt, gy + 0.02, (put) => {
        put(X(bu), gy + 0.04, Z(bv), 0.24, 0x4a3a40, 0)
        // Lines in the sand, and where it is coming down.
        for (let i = 0; i <= 34; i++) {
          const v = mix(-LONG, LONG, i / 34)
          put(X(-WIDE), gy + 0.04, Z(v), 0.11, 0x2f74c0, 0.6)
          put(X(WIDE), gy + 0.04, Z(v), 0.11, 0x2f74c0, 0.6)
        }
        for (let i = 0; i <= 18; i++) {
          const u = mix(-WIDE, WIDE, i / 18)
          put(X(u), gy + 0.04, Z(-LONG), 0.11, 0x2f74c0, 0.6)
          put(X(u), gy + 0.04, Z(LONG), 0.11, 0x2f74c0, 0.6)
        }
        if (phase !== "play") return
        const mine_ = side < 0 && next === 0,
          r = 0.45 + min(1.4, due) * 0.7
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * PI * 2 + time
          put(
            X(lu + cos(a) * r),
            gy + 0.08,
            Z(lv + sin(a) * r),
            0.11,
            mine_ ? 0xffd04a : 0xfff6ec,
            1,
          )
        }
        // Over my head, when it is mine.
        if (mine_)
          put(
            X(me.u),
            gy + 2.6 + me.y + sin(time * 8) * 0.08,
            Z(me.v),
            0.24,
            0xffd04a,
            1,
          )
      })
      const tall = k.aspect < 1
      aim(
        f,
        X(me.u * (tall ? 0.7 : 0.35)),
        gy + (tall ? 6.4 : 5.4),
        Z(tall ? -17 : -15.6),
        X(mix(me.u * 0.3, bu, 0.2)),
        gy + 1.5,
        Z(tall ? 1 : 0),
        1 - exp(-dt * 4.5),
      )
      f.big = `${us}–${they}`
      f.small = `${foe().name} · ${score}`
      const mine_ = phase === "play" && side < 0 && next === 0,
        spike = mine_ && touches === 2
      f.bar =
        phase === "serve" && ours ? power : mine_ && due < 1 ? 1 - due : -1
      f.lo = phase === "serve" ? 0.5 : spike ? 0.55 : 0.78
      f.hi = phase === "serve" ? 0.84 : spike ? 0.82 : 1
      f.main =
        phase === "over"
          ? ""
          : phase === "serve"
            ? ours
              ? "Hold to serve"
              : "Ready"
            : spike
              ? "Spike"
              : side > 0
                ? "Block"
                : touches === 1 && mine_
                  ? "Set"
                  : "Dig"
      f.second = spike ? "Tip" : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
