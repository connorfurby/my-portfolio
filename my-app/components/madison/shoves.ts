import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import { edge, matched, saw, twisted } from "./ladder"
import { athlete, cue, inks, setup } from "./meet"
import {
  aim,
  any,
  cheer,
  clamp,
  ease,
  mix,
  type Field,
  type Sport,
} from "./play"

// Moving somebody who doesn't want to be moved: sumo suits, wrestling, tug of war and
// log rolling. Each plays differently, so each is its own game; what they share is a
// place to stand, a scoreboard and a way to finish.
const { sin, cos, min, max, abs, PI, hypot, exp, random, floor, atan2, sign } =
  Math
type Place = {
  at: [number, number]
  yaw: number
  deck: number
  half: number
  water?: boolean
}
const stand = (w: Field, P: Place, fov = 46) => {
  const s = setup(w, fov, 180, 80),
    e = w.engine,
    C = cos(P.yaw),
    S = sin(P.yaw),
    X = (u: number, v: number) => P.at[0] - u * C + v * S,
    Z = (u: number, v: number) => P.at[1] + u * S + v * C,
    low = (u: number, v: number) =>
      w.ground.low(X(u, v), Z(u, v)) ?? e.height(X(u, v), Z(u, v)),
    home = P.water
      ? 0
      : max(
          ...[-1, 0, 1].flatMap((i) =>
            [-1, 0, 1].map((j) => low(i * P.half, j * P.half)),
          ),
        ) + P.deck,
    q = P.half
  e.empty(
    [P.at[0] - q - 5, P.at[0] + q + 5, P.at[1] - q - 5, P.at[1] + q + 5],
    [P.at[0] - q, P.at[0] + q, P.at[1] - q, P.at[1] + q],
  )
  return { ...s, X, Z, low, home, lv: edge(1), yaw: P.yaw }
}
const finish = (
  w: Field,
  a: number,
  b: number,
  to: number,
  won: string,
  lost: string,
  rows: [string, string][],
) => {
  const yes = a > b
  w.shout(yes ? "You win" : a === b ? "A draw" : "They win", !yes)
  w.sound(yes ? "roar" : "horn")
  w.done({
    score: matched(yes, yes ? (a - b) / to : clamp(a / to)),
    text: yes ? won : lost,
    rows: [["Final", `${a}–${b}`], ...rows],
  })
}
const mat = (r: number, ink: number, ring: number, deep = 0.7): Bit[] => [
  [0, -deep, 0, r * 2, deep - 0.01, r * 2, ink],
  ...Array.from({ length: 28 }, (_, i): Bit => {
    const a = (i / 28) * PI * 2,
      q = r * 0.86
    return [
      sin(a) * q,
      -0.008,
      cos(a) * q,
      (q * PI * 2) / 28 + 0.03,
      0.02,
      0.09,
      ring,
      0.3,
      -a,
    ]
  }),
]

// ------------------------------------------------------------------ sumo suits
export function sumo(w: Field): Sport {
  const { hands: k } = w,
    A = stand(w, { at: [6, -682], yaw: PI / 2, deck: 0.08, half: 4.6 }),
    { kit, f, bits, X, Z, home, lv } = A,
    RING = 3.7,
    TO = 3,
    suit = (seed: number, ink: number) => {
      const o = outfit(seed)
      return person({
        ...o,
        hat: undefined,
        bobble: undefined,
        trim: ink,
        coat: ink,
        pants: ink,
        pack: undefined,
        scarf: undefined,
        long: false,
      })
    },
    figs = [
      kit.figure(w.body),
      kit.figure(suit(17 + floor(lv * 9) * 3, 0x2f74c0)),
    ],
    // All stomach.
    belly = (ink: number): Bit[] => [
      [0, 0, 0, 1.1, 0.86, 0.8, 0xffd0a0, 0.15],
      [0, 0, 0, 0.8, 0.86, 1.08, 0xffd0a0, 0.15],
      [0, 0.1, 0, 1.2, 0.62, 0.62, 0xffd0a0, 0.15],
      [0, 0.1, 0, 0.62, 0.62, 1.2, 0xffd0a0, 0.15],
      [0, 0.06, 0, 1.24, 0.2, 0.7, ink, 0.2],
      [0, 0.06, 0, 0.7, 0.2, 1.24, ink, 0.2],
      [0, 0.03, 0.62, 0.3, 0.3, 0.08, 0xffd04a, 0.4],
    ],
    suits = [kit.make(belly(0xc5203a)), kit.make(belly(0x2f74c0))]
  kit.make(mat(4.4, 0xa8845c, 0xc5203a)).at(X(0, 0), home, Z(0, 0), A.yaw)
  const mk = (d: number) => ({
    u: 0,
    v: d * 1.7,
    du: 0,
    dv: 0,
    yaw: d < 0 ? 0 : PI,
    beat: 0,
    load: 0,
    brace: false,
    tilt: 0,
    down: 0,
    tu: 0,
    tv: 0,
  })
  let me = mk(-1),
    foe = mk(1),
    state: "ready" | "go" | "point" | "over" = "ready",
    t = 0,
    a = 0,
    b = 0,
    think = 0,
    mood = 0,
    cam = 0,
    told = false,
    bumps = 0,
    big = 0,
    clock = 0
  w.shout("Sumo, first to three")
  const lose = (p: typeof me, how: string) => {
    const mine = p === me
    if (mine) b++
    else a++
    state = "point"
    t = 0
    p.down = 0.01
    saw(!mine)
    w.shout(how, mine)
    w.sound(mine ? "gasp" : "roar")
    if (!mine) cheer(bits, X(me.u, me.v), home + 1.8, Z(me.u, me.v), 26)
  }
  const move = (p: typeof me, gu: number, gv: number, dt: number) => {
    const m = hypot(gu, gv),
      force = (p.brace ? 1.2 : p.load ? 3.5 : 9) * min(1, m)
    if (m > 0.05) {
      p.du += (gu / m) * force * dt
      p.dv += (gv / m) * force * dt
    }
    const drag = exp(-dt * (p.brace ? 5 : 2.1))
    p.du *= drag
    p.dv *= drag
    p.u += p.du * dt
    p.v += p.dv * dt
    p.beat += hypot(p.du, p.dv) * dt * 3.4
    p.tilt = ease(p.tilt, 0, p.brace ? 3 : 1.5, dt)
  }
  const launch = (p: typeof me) => {
    const j = 2.4 + p.load * 5.2
    p.du += sin(p.yaw) * j
    p.dv += cos(p.yaw) * j
    p.load = 0
    w.sound("swish")
  }
  return {
    frame(dt, time) {
      t += dt
      if (state === "ready" && t > 0.9) {
        state = "go"
        t = clock = 0
        w.sound("whistle")
      }
      const face = (p: typeof me, q: typeof me, dt_: number) => {
        const want = atan2(q.u - p.u, q.v - p.v)
        let d = want - p.yaw
        d = atan2(sin(d), cos(d))
        p.yaw += d * (1 - exp(-dt_ * 9))
      }
      if (state === "go") {
        clock += dt
        // The ring shrinks if nobody's getting anywhere.
        const c = cos(cam),
          s_ = sin(cam)
        me.brace = k.second && !me.load
        if (k.main && !me.brace) me.load = min(1, me.load + dt * 1.25)
        else if (me.load) launch(me)
        move(me, k.x * c + k.y * s_, -k.x * s_ + k.y * c, dt)
        // Theirs: come forward, load up, let go; brace if you're loaded and they saw it.
        think -= dt
        const d = hypot(foe.u - me.u, foe.v - me.v),
          rim = hypot(foe.u, foe.v)
        if (think <= 0) {
          think = any(0.35, 1.1) * mix(1.3, 0.65, lv)
          mood = random()
        }
        const tu = (me.u - foe.u) / (d || 1),
          tv = (me.v - foe.v) / (d || 1),
          scared = rim > 2.2 ? 1.2 : 0
        foe.brace = me.load > 0.45 && d < 2.6 && mood < mix(0.15, 0.7, lv)
        if (!foe.brace && mood > 0.42 && d < 2.8) {
          foe.load = min(1, foe.load + dt * mix(0.75, 1.25, lv))
          if (foe.load > mix(0.5, 0.85, mood)) {
            launch(foe)
            mood = 0
          }
        } else if (foe.load) launch(foe)
        const go = mix(0.5, 0.95, lv),
          round = mood < 0.2 ? 0.8 : 0
        move(
          foe,
          (tu + tv * round) * go - (foe.u / 3) * scared,
          (tv - tu * round) * go - (foe.v / 3) * scared,
          dt,
        )
        face(me, foe, dt)
        face(foe, me, dt)
        // Belly to belly.
        const du = foe.u - me.u,
          dv = foe.v - me.v,
          g = hypot(du, dv) || 0.01
        if (g < 1.24) {
          const nu = du / g,
            nv = dv / g,
            hit = (me.du - foe.du) * nu + (me.dv - foe.dv) * nv,
            deep = (1.24 - g) / 2
          me.u -= nu * deep
          me.v -= nv * deep
          foe.u += nu * deep
          foe.v += nv * deep
          if (hit > 0) {
            // A brace is worth another person's weight.
            const mm = me.brace ? 2.6 : 1,
              mf = (foe.brace ? 2.6 : 1) * mix(0.86, 1.22, lv),
              j = (1.75 * hit) / (1 / mm + 1 / mf)
            me.du -= (j / mm) * nu
            me.dv -= (j / mm) * nv
            foe.du += (j / mf) * nu
            foe.dv += (j / mf) * nv
            if (hit > 1) {
              bumps++
              big = max(big, hit)
              w.sound(hit > 4 ? "thump" : "thud")
              if (hit > 4) w.shout("Boing")
              for (let i = 0; i < 10; i++)
                bits.add(
                  X(me.u + nu * 0.6, me.v + nv * 0.6),
                  home + 1,
                  Z(me.u + nu * 0.6, me.v + nv * 0.6),
                  any(-2, 2),
                  any(0, 3),
                  any(-2, 2),
                  0xffd04a,
                  0.09,
                  0.5,
                )
            }
            me.tilt = min(1, me.tilt + (hit * 0.1) / mm)
            foe.tilt = min(1, foe.tilt + (hit * 0.1) / mf)
          }
        }
        const edge_ = RING - max(0, clock - 25) * 0.05
        if (hypot(foe.u, foe.v) > edge_) lose(foe, "Out they go")
        else if (hypot(me.u, me.v) > edge_) lose(me, "You’re out")
        else if (foe.tilt >= 1) lose(foe, "Over they go")
        else if (me.tilt >= 1) lose(me, "Tipped you")
      } else if (state === "point") {
        for (const p of [me, foe]) {
          move(p, 0, 0, dt)
          if (p.down) p.down = min(1, p.down + dt * 2.4)
        }
        if (t > 2) {
          if (max(a, b) >= TO) {
            state = "over"
            t = 0
          } else {
            me = mk(-1)
            foe = mk(1)
            state = "ready"
            t = 0
          }
        }
      }
      if (state === "over" && !told) {
        told = true
        finish(
          w,
          a,
          b,
          TO,
          "Undefeated, and extremely sweaty in there.",
          "It takes two people to get you back up. Two people are laughing.",
          [
            ["Bumps", String(bumps)],
            ["Biggest", `${big.toFixed(1)} m/s`],
          ],
        )
      }
      const want = atan2(foe.u - me.u, foe.v - me.v)
      let d = want - cam
      d = atan2(sin(d), cos(d))
      cam += d * (1 - exp(-dt * 2.4))
      ;[me, foe].forEach((p, i) => {
        const v = hypot(p.du, p.dv),
          fall = p.down,
          y = home + (fall ? sin(fall * PI) * 0.4 : 0),
          x = X(p.u, p.v),
          z = Z(p.u, p.v),
          wob =
            sin(time * 9 + i) * min(0.12, v * 0.04) +
            sin(time * 5) * p.tilt * 0.14
        A.pose(figs[i], x, y, z, A.yaw + p.yaw, p.beat, v / 2, time + i, {
          swing: [
            0,
            0,
            0.5 + p.load * 1.1,
            0.5 + p.load * 1.1,
            sin(p.beat) * 0.5,
            -sin(p.beat) * 0.5,
          ],
          side: [0, 0, -0.9 + p.load * 0.6, 0.9 - p.load * 0.6, -0.16, 0.16],
          flex: 0.4,
          pitch:
            p.load * -0.22 + (p.brace ? 0.24 : 0) - p.tilt * 0.3 - fall * 1.35,
          roll: wob,
        })
        suits[i].at(
          x - sin(A.yaw + p.yaw) * fall * 0.8,
          y + 0.62 - fall * 0.2 - (p.brace ? 0.08 : 0),
          z - cos(A.yaw + p.yaw) * fall * 0.8,
          A.yaw + p.yaw,
          -p.load * 0.2 - fall * 1.3,
          wob,
          1 + p.load * 0.1,
        )
      })
      const tall = k.aspect < 1,
        back = tall ? 6 : 4.4
      aim(
        f,
        X(
          me.u - sin(cam) * back - cos(cam) * 1.3,
          me.v - cos(cam) * back + sin(cam) * 1.3,
        ),
        home + (tall ? 4.4 : 3.3),
        Z(
          me.u - sin(cam) * back - cos(cam) * 1.3,
          me.v - cos(cam) * back + sin(cam) * 1.3,
        ),
        X((me.u + foe.u * 2) / 3, (me.v + foe.v * 2) / 3),
        home + 0.8,
        Z((me.u + foe.u * 2) / 3, (me.v + foe.v * 2) / 3),
        1 - exp(-dt * 7) || 1,
      )
      bits.draw(dt, home, (dot) => {
        const q = RING - max(0, clock - 25) * 0.05
        if (state === "go" && clock > 25)
          for (let i = 0; i < 40; i++) {
            const r = (i / 40) * PI * 2
            dot(
              X(sin(r) * q, cos(r) * q),
              home + 0.05,
              Z(sin(r) * q, cos(r) * q),
              0.12,
              0xff5a6a,
              1,
            )
          }
        ;[me, foe].forEach((p) => {
          // Seeing stars, and nearly over.
          if (p.tilt > 0.3)
            for (let i = 0; i < 5; i++) {
              const r = time * 5 + (i / 5) * PI * 2
              dot(
                X(p.u + cos(r) * 0.4, p.v + sin(r) * 0.4),
                home + 2.1,
                Z(p.u + cos(r) * 0.4, p.v + sin(r) * 0.4),
                0.1 * p.tilt + 0.03,
                0xffd04a,
                1,
              )
            }
        })
      })
      cue(state !== "go" ? 0 : foe.load > 0.4 ? 2 : 1)
      f.big = `${a}–${b}`
      f.small =
        state === "go" && clock > 25 ? "The ring’s closing" : `First to ${TO}`
      f.bar = state === "go" ? me.load : -1
      f.lo = 0.55
      f.hi = 1
      f.main = state === "go" ? (me.load ? "Let go" : "Load up") : ""
      f.second = state === "go" ? "Brace" : ""
      return f
    },
    drop() {
      w.engine.empty(null)
      kit.drop()
    },
  }
}

// ------------------------------------------------------------------- wrestling
export function wrestling(w: Field): Sport {
  const { hands: k } = w,
    A = stand(w, { at: [-2322, 519], yaw: PI / 2, deck: 0.1, half: 5.4 }),
    { kit, f, bits, X, Z, home, lv } = A,
    foeInk = inks[2 + floor(lv * 5)],
    figs = [
      kit.figure(w.body),
      kit.figure(athlete(90 + floor(lv * 9) * 7, foeInk, foeInk)),
    ],
    ref = kit.figure(athlete(77, 0xfff6ec, 0x2a2440)),
    LONG = 35,
    quick = twisted("quick") ? 1.2 : 1
  kit
    .make([
      ...mat(5.4, 0x8a1428, 0xfff6ec, 0.6),
      [0, -0.006, 0, 2.2, 0.014, 2.2, 0xfff6ec, 0.1],
      [0, -0.004, 0, 1.9, 0.014, 1.9, 0x8a1428],
    ])
    .at(X(0, 0), home, Z(0, 0), A.yaw)
  // On their feet, or one on top of the other.
  let state: "feet" | "shot" | "ride" | "under" | "pin" | "rest" | "over" =
      "rest",
    t = 0,
    a = 0,
    b = 0,
    period = 0,
    clock = LONG,
    cu = 0,
    cv = 0,
    spin = 0,
    // A shot: whose, and how far through it is.
    whose: 0 | 1 = 0,
    // When they reach for you, there's a moment they can be taken.
    reachAt = 1.4,
    reach = 0,
    lure = 0,
    grip = 0.5,
    zone = 0.5,
    zoneV = 0,
    mark_ = 0.5,
    markV = 0,
    near = 0,
    last = 0,
    downs = 0,
    pinned = 0 as 0 | 1 | 2,
    told = false,
    cool = 0,
    shift = 0
  const say = (n: number, mine: boolean, text: string) => {
    if (mine) a += n
    else b += n
    saw(mine)
    w.shout(`${text}, ${n}`, !mine)
    w.sound(mine ? "roar" : "gasp")
    if (mine) cheer(bits, X(cu, cv), home + 1.6, Z(cu, cv), 18)
  }
  const feet = () => {
    state = "feet"
    t = 0
    reachAt = any(1, 2.4)
    reach = 0
    lure = 0
    cool = 0.4
  }
  const ride = () => {
    state = "ride"
    t = near = 0
    zone = mark_ = 0.5
    zoneV = markV = 0
    shift = 0
  }
  const under = () => {
    state = "under"
    t = 0
    grip = 0.25
    last = 0
    near = 0
  }
  w.shout("Shake hands")
  return {
    frame(dt, time) {
      t += dt
      cool = max(0, cool - dt)
      const live = state !== "rest" && state !== "over" && state !== "pin"
      if (live) clock -= dt
      if (live && clock <= 0) {
        state = "rest"
        t = 0
        w.sound("horn")
        w.shout(period >= 3 ? "That’s time" : "Period")
      }
      if (state === "rest" && t > 1.6) {
        if (pinned || (period >= 3 && a !== b) || period >= 4) state = "over"
        else {
          period++
          clock = LONG
          cu = cv = 0
          w.sound("whistle")
          w.shout(period > 3 ? "Sudden victory" : `Period ${period}`)
          // First on their feet, then each gets a turn on the bottom.
          if (period === 2) ride()
          else if (period === 3) under()
          else feet()
        }
      }
      if (state === "feet") {
        cu = clamp(cu + k.x * dt * 0.8, -2.5, 2.5)
        cv = clamp(cv + k.y * dt * 0.8, -2.5, 2.5)
        spin += dt * 0.35
        reach = max(0, reach - dt)
        lure = max(0, lure - dt)
        if (t > reachAt && !reach && !lure) {
          // Either an arm out, which is a chance, or a shot, which isn't.
          if (random() < mix(0.62, 0.42, lv)) reach = mix(0.75, 0.36, lv)
          else lure = mix(0.7, 0.36, lv) / quick
          reachAt = t + any(1.1, 2.4)
        }
        if (k.hits && !cool) {
          cool = 0.9
          if (reach > 0) {
            state = "shot"
            whose = 0
            t = 0
            w.sound("swish")
          } else {
            w.shout("They sprawled", true)
            w.sound("thud")
            // Shooting at nothing leaves you underneath, sometimes.
            if (random() < 0.3 + lv * 0.35) {
              say(2, false, "Takedown")
              under()
            }
          }
        } else if (k.hits2 && !cool) {
          cool = 0.6
          if (lure > 0) {
            lure = 0
            w.sound("thud")
            w.shout("Sprawl")
            // Down on their hands and knees for a second.
            reach = mix(0.9, 0.5, lv)
            cool = 0.05
          }
        } else if (lure > 0 && lure - dt <= 0) {
          state = "shot"
          whose = 1
          t = 0
          w.sound("swish")
        }
      } else if (state === "shot") {
        if (t > 0.55) {
          w.sound("thump")
          if (whose) {
            say(2, false, "Takedown")
            under()
          } else {
            downs++
            say(2, true, "Takedown")
            ride()
          }
        }
      } else if (state === "ride") {
        // Keep the marker on them as they try to get out, and work for the turn.
        shift -= dt
        if (shift <= 0) {
          shift = any(0.35, 1.2) * mix(1.2, 0.7, lv)
          zoneV = any(-1, 1) * mix(0.32, 0.95, lv) * quick
        }
        zone += zoneV * dt
        if (zone < 0.14 || zone > 0.86) {
          zone = clamp(zone, 0.14, 0.86)
          zoneV *= -1
        }
        markV += (k.x * 3.4 + (k.main ? 1.6 : 0) - (k.second ? 1.6 : 0)) * dt
        markV *= exp(-dt * 2.4)
        mark_ = clamp(mark_ + markV * dt, 0, 1)
        if (mark_ <= 0 || mark_ >= 1) markV *= -0.4
        const on = abs(mark_ - zone) < mix(0.17, 0.1, lv)
        grip = ease(grip, on ? 1 : 0, 1.2, dt)
        const was = near
        near = max(0, near + dt * (on ? mix(0.13, 0.09, lv) : -0.1))
        // Two for a tilt, two more, and then the shoulders are down.
        if (was < 0.5 && near >= 0.5) say(3, true, "Near fall")
        if (near >= 1) {
          state = "pin"
          pinned = 1
          t = 0
          w.sound("thump")
        } else if (!on && grip < 0.12 && t > 1.6) {
          say(1, false, "Escape")
          feet()
        }
      } else if (state === "under") {
        // Left, right, left, out from underneath.
        const l = k.x < -0.4 ? -1 : k.x > 0.4 ? 1 : 0,
          tap = k.hits || (l && l !== last)
        if (l) last = l
        if (tap) {
          grip += mix(0.075, 0.05, lv)
          w.sound("step")
        }
        grip = clamp(grip - dt * mix(0.11, 0.24, lv))
        near = max(0, near + dt * (grip < 0.2 ? mix(0.09, 0.19, lv) : -0.08))
        if (near > 0.5 && near - dt * 0.19 <= 0.5 && !pinned && b < 90) {
          say(3, false, "Near fall")
          near = 0.52
        }
        if (grip >= 1) {
          if (random() < 0.4) {
            say(2, true, "Reversal")
            ride()
          } else {
            say(1, true, "Escape")
            feet()
          }
        } else if (near >= 1) {
          state = "pin"
          pinned = 2
          t = 0
          w.sound("thump")
        }
      } else if (state === "pin" && t > 1.5) {
        w.shout(pinned === 1 ? "Pinned them" : "You’re pinned", pinned === 2)
        w.sound(pinned === 1 ? "roar" : "horn")
        state = "over"
        t = 0
      }
      if (state === "over" && !told && t > 0.8) {
        told = true
        const yes = pinned ? pinned === 1 : a > b
        w.sound(yes ? "roar" : "horn")
        w.shout(yes ? "You win" : a === b ? "A draw" : "They win", !yes)
        w.done({
          score: matched(
            yes,
            pinned === 1
              ? 1
              : yes
                ? (a - b) / 12
                : pinned
                  ? 0.2
                  : clamp(0.8 + (a - b) / 14),
          ),
          text: yes
            ? "The ref raises your arm. You don’t have the strength to do it yourself."
            : "Six minutes is a long time. It turns out.",
          rows: [
            [
              "Final",
              pinned ? (yes ? "Win by fall" : "Loss by fall") : `${a}–${b}`,
            ],
            ["Takedowns", String(downs)],
            ["Period", String(min(period, 4))],
          ],
        })
      }
      // ---------------------------------------------------------------- the two
      const up =
          state === "feet" ||
          state === "shot" ||
          state === "rest" ||
          (state === "over" && !pinned),
        sh = state === "shot" ? clamp(t / 0.5) : 0
      ;[0, 1].forEach((i) => {
        const d = i ? 1 : -1,
          top =
            state === "ride" ||
            (state === "pin" && pinned === 1) ||
            (state === "over" && pinned === 1)
              ? i === 0
              : i === 1
        if (up) {
          const it = sh && whose === i ? sh : 0,
            got = sh && whose !== i ? sh : 0,
            out = (state === "rest" ? 1.5 : 0.86) - it * 0.3,
            u = cu + sin(spin * 0.4) * d * out,
            v = cv + cos(spin * 0.4) * d * out,
            yaw = A.yaw + atan2(cu - u, cv - v)
          A.pose(
            figs[i],
            X(u, v),
            home + got * 0.12,
            Z(u, v),
            yaw,
            time * 5 + i,
            state === "feet" ? 0.28 : 0,
            time + i,
            {
              swing: [
                0,
                0.2,
                1.1 + (i && reach ? 0.7 : 0) + it * 0.4,
                1.1 + it * 0.4,
                0.75 + it * 0.7,
                -0.45 - it * 0.7,
              ],
              side: [0, 0, -0.2, 0.2, 0, 0],
              flex: i && reach ? 0.1 : 0.7,
              pitch: 0.42 + it * 0.75 - got * 0.9 + (i && lure ? 0.35 : 0),
            },
          )
        } else {
          // On the mat. One flat out, one across them.
          const flat = near,
            work = sin(time * 7 + i) * 0.06,
            u =
              cu +
              (top ? 0.12 : 0) +
              (state === "ride" && i === 1 ? (zone - 0.5) * 0.5 : 0),
            v = cv + (top ? -0.32 : 0)
          A.pose(
            figs[i],
            X(u, v),
            home + (top ? 0.42 : 0.16),
            Z(u, v),
            A.yaw + (top ? 0.9 : -PI / 2),
            0,
            0,
            time + i,
            {
              swing: [
                0,
                0.3,
                1.5 + work * 3,
                1.2 - work * 3,
                top ? 0.3 : 0.9 + work * 4,
                top ? -0.5 : 0.6 - work * 4,
              ],
              side: [0, 0, -0.5, 0.5, -0.2, 0.3],
              flex: 0.6,
              pitch: top ? 1.25 : mix(1.3, -1.45, clamp(flat * 1.2 - 0.1)),
              roll: work + (top ? 0 : (grip - 0.5) * 0.3),
              floor: home,
            },
          )
        }
      })
      {
        const on = state === "pin" || near > 0.3
        A.pose(
          ref,
          X(cu + 2.3, cv + 0.5),
          home,
          Z(cu + 2.3, cv + 0.5),
          A.yaw + PI / 2,
          0,
          0,
          time,
          {
            pitch: on ? 0.7 : 0.1,
            duck: on ? 0.8 : 0,
            wave: state === "over" ? 1 : 0,
          },
        )
        if (state === "pin" && floor(t * 2.5) !== floor((t - dt) * 2.5))
          w.sound("thud")
      }
      const tall = k.aspect < 1
      aim(
        f,
        X(cu - (tall ? 1.6 : 2.6), cv - (tall ? 5 : 3.6)),
        home + (up ? 2.3 : 2.7) + (tall ? 0.9 : 0),
        Z(cu - (tall ? 1.6 : 2.6), cv - (tall ? 5 : 3.6)),
        X(cu, cv + 0.2),
        home + (up ? 0.95 : 0.5),
        Z(cu, cv + 0.2),
        1 - exp(-dt * 4) || 1,
      )
      bits.draw(dt, home, (dot) => {
        if (state === "feet") {
          // Green over their head to shoot, red to sprawl.
          const v = cv + cos(spin * 0.4) * 0.86,
            u = cu + sin(spin * 0.4) * 0.86
          if (reach || lure)
            for (let i = 0; i < 8; i++)
              dot(
                X(u, v),
                home + 2 + i * 0.07 + (i ? 0.08 : 0),
                Z(u, v),
                0.12,
                reach ? 0x7ae08a : 0xff3a4a,
                1,
              )
        }
      })
      cue(
        state === "feet"
          ? reach
            ? 1
            : lure
              ? 2
              : 0
          : state === "under"
            ? 3
            : state === "ride"
              ? mark_ < zone
                ? 4
                : 5
              : 0,
      )
      f.big = `${a}–${b}`
      f.small =
        state === "over"
          ? ""
          : `Period ${max(1, min(period, 4))}, ${max(0, Math.ceil(clock))}s`
      f.main =
        state === "feet"
          ? reach
            ? "Shoot!"
            : "Shoot"
          : state === "ride"
            ? "Lean right"
            : state === "under"
              ? "Fight out"
              : ""
      f.second =
        state === "feet"
          ? lure
            ? "Sprawl!"
            : "Sprawl"
          : state === "ride"
            ? "Lean left"
            : ""
      f.bar = state === "ride" ? mark_ : state === "under" ? grip : -1
      if (state === "ride") {
        const r = mix(0.17, 0.1, lv)
        f.lo = max(0, zone - r)
        f.hi = min(1, zone + r)
        f.small +=
          near > 0.05 ? `, ${Math.round(near * 100)}% to a pin` : ", hold on"
      } else {
        f.lo = 0.86
        f.hi = 1
        if (state === "under" && near > 0.05)
          f.small += `, ${Math.round(near * 100)}% pinned`
      }
      return f
    },
    drop() {
      w.engine.empty(null)
      kit.drop()
    },
  }
}

// ------------------------------------------------------------------ tug of war
export function tug(w: Field): Sport {
  const { hands: k } = w,
    A = stand(w, { at: [-2738, -256], yaw: PI / 2, deck: 0, half: 9 }),
    { kit, f, bits, X, Z, home, lv } = A,
    N = 5,
    FAR = 3.2,
    ink = inks[2 + floor(lv * 5)],
    ours = [
      kit.figure(w.body),
      ...Array.from({ length: N - 1 }, (_, i) =>
        kit.figure(athlete(200 + i * 17, 0xc5203a)),
      ),
    ],
    foes = Array.from({ length: N }, (_, i) =>
      kit.figure(athlete(400 + i * 23 + floor(lv * 9) * 5, ink, 0x2a2440)),
    ),
    rope = kit.make([
      ...Array.from({ length: 34 }, (_, i): Bit => [
        0,
        i % 2 ? 0 : 0.012,
        -8.25 + i * 0.5,
        0.1,
        0.1,
        0.5,
        i % 2 ? 0xe0b880 : 0xc89a60,
        0.1,
      ]),
      [0, -0.36, 0, 0.05, 0.42, 0.24, 0xe0364e, 0.5],
    ]),
    // The beat they're all pulling to.
    every = mix(1.12, 0.74, lv) * (twisted("quick") ? 0.88 : 1)
  kit
    .make(
      [-FAR, 0, FAR].map((v): Bit => [
        0,
        0,
        v,
        3.4,
        0.03,
        0.12,
        v ? 0xffd04a : 0xfff6ec,
        0.4,
      ]),
    )
    .at(X(0, 0), home + 0.02, Z(0, 0), A.yaw)
  let state: "ready" | "go" | "point" | "over" = "ready",
    t = 0,
    a = 0,
    b = 0,
    pos = 0,
    vel = 0,
    beat = 0,
    done = false,
    good = 0,
    run = 0,
    best = 0,
    lean = 0,
    wind = 1,
    // Now and then they all go at once.
    heave = 0,
    warn = 0,
    next = 5,
    told = false,
    mud = 0
  w.shout("Best of three")
  return {
    frame(dt, time) {
      t += dt
      if (state === "ready" && t > 1.1) {
        state = "go"
        t = beat = 0
        next = any(4, 7)
        w.sound("whistle")
      }
      if (state === "go") {
        const was = beat
        beat += dt / every
        if (floor(beat) !== floor(was)) {
          if (!done) run = 0
          done = false
          w.sound("tock")
        }
        const off = abs(((beat + 0.5) % 1) - 0.5) * every,
          dug = k.second
        next -= dt
        if (next <= 0 && !warn && !heave) warn = mix(1, 0.6, lv)
        if (warn > 0) {
          warn -= dt
          if (warn <= 0) {
            warn = 0
            heave = 1.5
            next = any(5, 8.5) * mix(1.1, 0.8, lv)
            w.shout("Heave!", true)
            w.sound("gasp")
          }
        }
        heave = max(0, heave - dt)
        if (k.hits && !dug) {
          const q = clamp(1.15 - off / mix(0.2, 0.13, lv))
          if (q > 0.12 && !done) {
            done = true
            run = q > 0.6 ? run + 1 : 0
            best = max(best, run)
            good += q > 0.6 ? 1 : 0
            vel -= (0.62 + min(run, 8) * 0.03) * q * (0.45 + wind * 0.55)
            lean = 1
            wind = max(0, wind - 0.045)
            w.sound(q > 0.7 ? "thump" : "thud")
            if (run && run % 5 === 0) w.shout(`${run} in a row`)
          } else {
            run = 0
            wind = max(0, wind - 0.1)
            vel += 0.07
            w.sound("slip")
          }
        }
        wind = min(1, wind + dt * (dug ? 0.16 : 0.055))
        // Them, all the time, and more when they heave. Dug in, it hardly moves.
        const pull =
          mix(0.24, 0.68, lv) * (0.8 + 0.4 * max(0, sin(beat * PI * 2))) +
          (heave ? mix(1.1, 1.7, lv) : 0) +
          min(0.5, t * 0.004)
        vel += pull * (dug ? 0.12 : 1) * dt
        vel *= exp(-dt * (dug ? 3.4 : 1.25))
        pos += vel * dt * 1.35
        mud += abs(vel) * dt
        if (abs(pos) >= FAR) {
          const mine = pos < 0
          if (mine) a++
          else b++
          saw(mine)
          state = "point"
          t = 0
          w.shout(mine ? "Pulled them over" : "Pulled you over", !mine)
          w.sound(mine ? "roar" : "gasp")
          if (mine) cheer(bits, X(0, -3), home + 1.8, Z(0, -3), 40)
        }
      } else if (state === "point" && t > 2.2) {
        if (max(a, b) > 1) state = "over"
        else {
          state = "ready"
          t = pos = vel = run = 0
          wind = 1
        }
      }
      if (state === "over" && !told) {
        told = true
        finish(
          w,
          a,
          b,
          2,
          "Rope burn on both hands, and worth it.",
          "Face down in the grass, still holding on. Respect.",
          [
            ["On the beat", String(good)],
            ["Best run", String(best)],
          ],
        )
      }
      lean = ease(lean, k.second ? 0.8 : 0.35, 5, dt)
      const fell = state === "point" || state === "over" ? clamp(t * 2) : 0,
        lostIt = pos > 0
      rope.at(X(0, pos), home + 0.98, Z(0, pos), A.yaw)
      const crew = (figs: typeof ours, d: number) =>
        figs.forEach((q, i) => {
          const v = pos + d * (1.7 + i * 1.32),
            u = (i % 2 ? 0.27 : -0.27) * d,
            l =
              d < 0
                ? lean
                : 0.45 +
                  (heave ? 0.5 : 0.12 * max(0, sin(beat * PI * 2 + i * 0.2))),
            flop = fell && d < 0 === lostIt ? fell : 0,
            yes = state === "over" && (d < 0 ? a > b : b > a),
            step = mud * 6 + i
          A.pose(
            q,
            X(u, v),
            home,
            Z(u, v),
            A.yaw + (d < 0 ? 0 : PI),
            step,
            0,
            time + i,
            {
              swing: [
                0,
                0.1,
                yes ? 2.8 : 1.3 + l * 0.2,
                yes ? 2.8 : 1.3 + l * 0.2,
                0.5 + l * 0.4 + sin(step) * 0.2,
                0.1 + l * 0.35 - sin(step) * 0.2,
              ],
              side: [0, 0, 0.2, -0.2, 0, 0],
              flex: 0.5,
              pitch: yes ? 0 : flop ? flop * 1.3 : -0.18 - l * 0.42,
            },
          )
        })
      crew(ours, -1)
      crew(foes, 1)
      if (state === "go" && random() < dt * (4 + abs(vel) * 10)) {
        const v = pos + (random() < 0.5 ? -1 : 1) * any(1.6, 7)
        bits.add(
          X(any(-0.3, 0.3), v),
          home + 0.1,
          Z(any(-0.3, 0.3), v),
          any(-1, 1),
          any(1, 2.4),
          any(-1, 1),
          0x8a6a48,
          0.1,
          0.6,
        )
      }
      const tall = k.aspect < 1
      aim(
        f,
        X(tall ? 3.6 : 6.2, pos * 0.5 - (tall ? 9 : 5)),
        home + (tall ? 3.8 : 2.8),
        Z(tall ? 3.6 : 6.2, pos * 0.5 - (tall ? 9 : 5)),
        X(0, pos * 0.5 + (tall ? 0 : 0.4)),
        home + 0.9,
        Z(0, pos * 0.5 + (tall ? 0 : 0.4)),
        1 - exp(-dt * 4) || 1,
      )
      bits.draw(dt, home, (dot) => {
        if (warn || heave)
          for (let i = 0; i < 7; i++)
            dot(
              X(0, pos + 3),
              home + 2.3 + i * 0.1 + (i ? 0.1 : 0),
              Z(0, pos + 3),
              0.16,
              0xff3a4a,
              1,
            )
      })
      const q = ((beat + 0.5) % 1) - 0.5
      cue(
        state !== "go"
          ? 0
          : warn || heave
            ? 2
            : !done && abs(q * every) < 0.05
              ? 1
              : 3,
      )
      f.big = `${a}–${b}`
      f.small =
        state === "go"
          ? heave
            ? "Dig in!"
            : warn
              ? "Here it comes"
              : `${abs(pos).toFixed(1)} m ${pos < 0 ? "your way" : "theirs"}`
          : "Best of three"
      f.main = state === "go" ? "Pull" : ""
      f.second = state === "go" ? (warn || heave ? "Dig in!" : "Dig in") : ""
      f.bar = state === "go" ? clamp((beat + 0.35) % 1) : -1
      f.lo = 0.35 - 0.11
      f.hi = 0.35 + 0.11
      return f
    },
    drop() {
      w.engine.empty(null)
      kit.drop()
    },
  }
}

// ----------------------------------------------------------------- log rolling
export function logroll(w: Field): Sport {
  const { hands: k } = w,
    A = stand(w, {
      at: [-1232, -338],
      yaw: PI / 2,
      deck: 0,
      half: 5,
      water: true,
    }),
    { kit, f, bits, X, Z, lv } = A,
    R = 0.46,
    TO = 3,
    figs = [
      kit.figure(w.body),
      kit.figure(athlete(140 + floor(lv * 9) * 9, 0x3f8a5a, 0x2a2440)),
    ],
    log = kit.make([
      ...Array.from({ length: 8 }, (_, i): Bit => {
        const q = (i / 8) * PI * 2
        return [
          sin(q) * R * 0.7,
          cos(q) * R * 0.7 - 0.13,
          0,
          0.36,
          0.26,
          4.4,
          i % 2 ? 0x9a5a34 : 0x7a4428,
          0.05,
        ]
      }),
      [0, -R * 0.7, 0, R * 1.4, R * 1.4, 4.42, 0xc89a68],
      ...[-1.1, 1.1].flatMap((z): Bit[] => [
        [0, -R * 0.94, z, 0.1, R * 1.88, 1.3, 0xc5203a, 0.15],
        [-R * 0.94, -0.05, z, R * 1.88, 0.1, 1.3, 0xc5203a, 0.15],
      ]),
      [0, -R * 0.97, 0, 0.22, R * 1.94, 0.12, 0xfff6ec, 0.4],
    ])
  const me = { x: 0, dx: 0, beat: 0, wet: 0 },
    foe = { x: 0, dx: 0, beat: 1, wet: 0 }
  let state: "ready" | "go" | "point" | "over" = "ready",
    t = 0,
    a = 0,
    b = 0,
    // The log, and how far off the middle each of them is, and how fast their feet go.
    turn = 0,
    spin = 0,
    think = 0,
    plan = 0,
    kick = 0,
    told = false,
    longest = 0,
    clock = 0
  w.shout("Log rolling, first to three")
  const fall = (p: typeof me, mine: boolean) => {
    if (mine) b++
    else a++
    p.wet = 0.01
    state = "point"
    t = 0
    longest = max(longest, clock)
    saw(!mine)
    w.shout(mine ? "Splash" : "They’re in", mine)
    w.sound("splash")
    const v = mine ? -1.1 : 1.1
    for (let i = 0; i < 44; i++)
      bits.add(
        X(sign(p.x) * 0.8 + any(-0.4, 0.4), v),
        0.1,
        Z(sign(p.x) * 0.8 + any(-0.4, 0.4), v),
        any(-2, 2),
        any(3, 7),
        any(-2, 2),
        i % 2 ? 0xffffff : 0x9fdcf4,
        0.13,
        1,
      )
    if (!mine) cheer(bits, X(0, -1), 2.4, Z(0, -1), 24)
  }
  return {
    frame(dt, time) {
      t += dt
      kick = max(0, kick - dt)
      if (state === "ready") {
        me.x = foe.x = me.dx = foe.dx = spin = 0
        me.wet = foe.wet = 0
        if (t > 1) {
          state = "go"
          t = clock = 0
          plan = one2()
          w.sound("whistle")
        }
      }
      if (state === "go") {
        clock += dt
        const hard =
          mix(1, 1.75, lv) * (twisted("quick") ? 1.15 : 1) * (1 + clock * 0.012)
        // Theirs. Speeds it up one way, and now and then turns it round.
        think -= dt
        if (think <= 0) {
          think = any(0.9, 2.2) * mix(1.2, 0.7, lv)
          plan =
            random() < mix(0.3, 0.55, lv)
              ? -sign(plan || 1) * any(0.6, 1)
              : any(-1, 1)
        }
        spin += plan * hard * 1.5 * dt
        // Yours: stepping one way turns it the other way under you.
        spin += k.x * 1.35 * dt
        if (k.hits && !kick) {
          // Both heels in. It stops, or near enough.
          kick = 1.5
          const was = spin
          spin *= -0.35
          me.dx += was * 0.08
          foe.dx += was * mix(0.55, 0.24, lv)
          w.sound("thud")
          w.shout("Snub")
          for (let i = 0; i < 14; i++)
            bits.add(
              X(any(-0.7, 0.7), any(-2, 2)),
              0.1,
              Z(any(-0.7, 0.7), any(-2, 2)),
              any(-1, 1),
              any(1, 3),
              any(-1, 1),
              0xffffff,
              0.09,
              0.6,
            )
        }
        spin *= exp(-dt * 0.55)
        spin = clamp(spin, -4.6, 4.6)
        // The top of the log carries you off sideways, further off is worse, and
        // running the other way brings you back.
        const carry = (p: typeof me, foot: number, grip: number) => {
          p.dx += (spin * 0.62 + p.x * 2.6 * hard + foot * grip) * dt
          p.dx *= exp(-dt * 1.5)
          p.x += p.dx * dt
          p.beat += (abs(spin) * 1.6 + abs(foot) * 3 + 1) * dt
        }
        carry(me, k.x, 3.9 * mix(1, 1.32, lv))
        const see =
          foe.x * mix(1.05, 1.45, lv) +
          foe.dx * mix(0.34, 0.75, lv) +
          spin * mix(0.1, 0.2, lv) +
          sin(time * 2.3) * mix(0.34, 0.16, lv)
        carry(
          foe,
          clamp(-see * 2.4, -1, 1),
          3.9 * mix(0.9, 1.3, lv) * (1 - min(0.4, clock * 0.012)),
        )
        if (abs(me.x) > 0.62) fall(me, true)
        else if (abs(foe.x) > 0.62) fall(foe, false)
        if (random() < dt * abs(spin) * 8)
          bits.add(
            X(sign(spin) * 0.5, any(-2.2, 2.2)),
            0.1,
            Z(sign(spin) * 0.5, any(-2.2, 2.2)),
            any(-0.6, 0.6),
            any(1, 2.6),
            any(-0.6, 0.6),
            0xffffff,
            0.08,
            0.5,
          )
      } else if (state === "point") {
        spin *= exp(-dt * 1.2)
        for (const p of [me, foe]) {
          if (p.wet) p.wet = min(1, p.wet + dt * 1.6)
          else p.x = ease(p.x, 0, 3, dt)
        }
        if (t > 2.1) {
          state = max(a, b) >= TO ? "over" : "ready"
          t = 0
        }
      }
      if (state === "over" && !told) {
        told = true
        finish(
          w,
          a,
          b,
          TO,
          "Quick feet. The lumberjacks would like a word.",
          "Every single time, it’s the direction you weren’t looking.",
          [["Longest stand", `${longest.toFixed(1)} s`]],
        )
      }
      turn += spin * dt * 2.2
      const bob = sin(time * 1.5) * 0.04
      log.at(X(0, 0), bob + 0.12, Z(0, 0), A.yaw, 0, -turn)
      ;[me, foe].forEach((p, i) => {
        const v = i ? 1.1 : -1.1,
          y = bob + 0.12 + R - abs(p.x) * 0.25,
          fell = p.wet,
          side = sign(p.x || 1),
          yes = state === "over" && (i ? b > a : a > b)
        A.pose(
          figs[i],
          X(p.x * 0.6 + side * fell * 0.9, v),
          y - fell * fell * 2,
          Z(p.x * 0.6 + side * fell * 0.9, v),
          A.yaw + (i ? PI : 0) + (i ? 0 : 0),
          p.beat * 2,
          0,
          time + i,
          {
            swing: [
              0,
              0,
              yes ? 2.8 : 0.3,
              yes ? 2.8 : 0.3,
              sin(p.beat * 2) * 0.55,
              -sin(p.beat * 2) * 0.55,
            ],
            side: [0, 0, -1.25 - p.dx * 0.5, 1.25 - p.dx * 0.5, 0, 0],
            flex: 0.2,
            pitch: 0.12,
            roll: (i ? 1 : -1) * (p.x * 0.9 + side * fell * 1.2) * -1,
            floor: y,
          },
        )
      })
      const tall = k.aspect < 1
      aim(
        f,
        X(tall ? 0.9 : 1.6, tall ? -6.6 : -5),
        tall ? 3.2 : 2.6,
        Z(tall ? 0.9 : 1.6, tall ? -6.6 : -5),
        X(0, 0.2),
        1.1,
        Z(0, 0.2),
        1 - exp(-dt * 4) || 1,
      )
      bits.draw(dt, -1, (dot) => {
        if (state !== "go") return
        // Which way it's going under you.
        for (let i = 0; i < 6; i++) {
          const q = i / 5
          dot(
            X(sign(spin) * q * min(1, abs(spin) / 2.5) * 0.9, -2.35),
            0.75,
            Z(sign(spin) * q * min(1, abs(spin) / 2.5) * 0.9, -2.35),
            0.08 + q * 0.05,
            0x7fe3f4,
            1,
          )
        }
      })
      const lean = me.x + me.dx * 0.45 + spin * 0.12
      cue(state !== "go" ? 0 : lean > 0.03 ? 1 : lean < -0.03 ? 2 : 3)
      f.big = `${a}–${b}`
      f.small = state === "go" ? `${clock.toFixed(0)}s up` : `First to ${TO}`
      f.main = state === "go" ? "Snub it" : ""
      f.second = ""
      f.bar = state === "go" ? clamp(0.5 + me.x / 1.24) : -1
      f.lo = 0.32
      f.hi = 0.68
      return f
    },
    drop() {
      w.engine.empty(null)
      kit.drop()
    },
  }
}
const one2 = () => (random() < 0.5 ? -1 : 1)
