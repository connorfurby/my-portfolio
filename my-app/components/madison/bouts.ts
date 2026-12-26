import type { Bit, Figure } from "./engine"
import { person, outfit } from "./figures"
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

// Two people, one line between them, and something to hit each other with: boxing,
// fencing and paddleboard jousting. In or out, swing or guard. A swing shows before it
// lands, and a guard put up at the last moment is worth more than one held all day.
const { sin, cos, min, max, abs, PI, exp, random, floor } = Math
type Rules = {
  title: string
  at: [number, number]
  yaw: number
  water: boolean
  // How long the line is, how far a swing gets, and how close they can stand.
  long: number
  reach: number
  near: number
  pace: number
  // The quick one and the big one: how long it shows, how long it takes to get over.
  quick: { show: number; after: number; hurt: number; more: number }
  big: { show: number; after: number; hurt: number; more: number }
  // One touch ends it, and everybody goes back to their marks.
  touch: boolean
  // Points to win, or nought for whoever is ahead when the bell goes.
  to: number
  rounds: number
  clock: number
  ring(): Bit[]
  deck: number
  // What's in their hands, and what's on their feet.
  tool: Bit[]
  mount?: Bit[]
  dress(seed: number, ink: number): ReturnType<typeof person>
  hit: string
  bigHit: string
  guard: string
  verbs: [string, string]
  won: string
  lost: string
}
type Act = "idle" | "show" | "after" | "stun" | "down"
const bout =
  (R: Rules) =>
  (w: Field): Sport => {
    const { hands: k, engine: e } = w,
      s = setup(w, 46, 180, 60),
      { f, bits, kit } = s,
      lv = edge(1),
      C = cos(R.yaw),
      S = sin(R.yaw),
      X = (u: number, v: number) => R.at[0] - u * C + v * S,
      Z = (u: number, v: number) => R.at[1] + u * S + v * C,
      home = R.water
        ? 0
        : max(
            ...[-1, 0, 1].flatMap((i) =>
              [-1, 0, 1].map(
                (j) =>
                  w.ground.low(
                    X(i * 2, (j * R.long) / 2),
                    Z(i * 2, (j * R.long) / 2),
                  ) ??
                  e.height(
                    X(i * 2, (j * R.long) / 2),
                    Z(i * 2, (j * R.long) / 2),
                  ),
              ),
            ),
          ) + R.deck,
      foeInk = inks[2 + floor(lv * 5)],
      figs: Figure[] = [
        kit.figure(w.body),
        kit.figure(R.dress(60 + floor(lv * 9) * 13, foeInk)),
      ],
      tools = [0, 1].map(() => kit.make(R.tool)),
      seconds = [0, 1].map(() => kit.make(R.tool)),
      mounts = R.mount ? [0, 1].map(() => kit.make(R.mount!)) : null,
      ref = R.water ? null : kit.figure(athlete(77, 0xfff6ec, 0x2a2440)),
      ring = R.ring()
    if (ring.length) kit.make(ring).at(R.at[0], home, R.at[1], R.yaw)
    {
      const a = 7,
        b = R.long / 2 + 5
      e.empty(
        [
          min(X(-a, -b), X(a, b), X(a, -b), X(-a, b)),
          max(X(-a, -b), X(a, b), X(a, -b), X(-a, b)),
          min(Z(-a, -b), Z(a, b), Z(a, -b), Z(-a, b)),
          max(Z(-a, -b), Z(a, b), Z(a, -b), Z(-a, b)),
        ],
        [R.at[0] - 4, R.at[0] + 4, R.at[1] - 4, R.at[1] + 4],
      )
    }
    // Along the line, you're at -v and they're at +v.
    const mk = (side: number) => ({
      v: side * R.long * 0.22,
      go: 0,
      beat: 0,
      act: "idle" as Act,
      t: 0,
      heavy: false,
      guard: false,
      // How long the guard has been up.
      up: 0,
      wind: 1,
      health: 1,
      rock: 0,
      points: 0,
      landed: 0,
      thrown: 0,
      blocked: 0,
      // Nobody gets hit again before they've got their feet back.
      safe: 0,
    })
    let me = mk(-1),
      foe = mk(1)
    let state: "ready" | "fight" | "break" | "over" = "ready",
      t = 0,
      round = 1,
      left = R.clock,
      told = false,
      think = 0,
      wish: "in" | "out" | "stay" = "in",
      ko = false,
      shake = 0,
      side = 1
    const show = mix(1.5, 0.92, lv) * (twisted("quick") ? 0.85 : 1)
    const gap = () => foe.v - me.v
    const mark = () => {
      const keep = [me, foe]
      me = {
        ...mk(-1),
        points: keep[0].points,
        landed: keep[0].landed,
        thrown: keep[0].thrown,
        blocked: keep[0].blocked,
        health: R.touch ? 1 : min(1, keep[0].health + 0.25),
      }
      foe = {
        ...mk(1),
        points: keep[1].points,
        landed: keep[1].landed,
        thrown: keep[1].thrown,
        health: R.touch ? 1 : min(1, keep[1].health + 0.2),
      }
      state = "ready"
      t = 0
      think = any(0.5, 1)
    }
    const spray = (v: number, n: number, ink: number) => {
      for (let i = 0; i < n; i++)
        bits.add(
          X(any(-0.2, 0.2), v),
          home + 1.5,
          Z(any(-0.2, 0.2), v),
          any(-2, 2),
          any(1, 3),
          any(-2, 2),
          ink,
          0.08,
          0.5,
        )
    }
    const swing = (p: typeof me, heavy: boolean) => {
      p.act = "show"
      p.t = 0
      p.heavy = heavy
      p.guard = false
      p.thrown++
      p.wind = max(0, p.wind - (heavy ? 0.24 : 0.1))
      w.sound("swish")
    }
    const down = (p: typeof me, q: typeof me) => {
      // Off the board, or on the canvas.
      p.act = "down"
      p.t = 0
      q.points += R.touch || R.water ? 1 : 0
      state = "break"
      t = 0
      w.sound(R.water ? "splash" : "horn")
      if (R.water)
        for (let i = 0; i < 40; i++)
          bits.add(
            X(any(-0.8, 0.8), p.v),
            0.1,
            Z(any(-0.8, 0.8), p.v),
            any(-2, 2),
            any(3, 7),
            any(-2, 2),
            i % 2 ? 0xffffff : 0x9fdcf4,
            0.14,
            1,
          )
    }
    const land = (p: typeof me, q: typeof me) => {
      const mine = p === me,
        kind = p.heavy ? R.big : R.quick
      p.act = "after"
      p.t = 0
      if (gap() > R.reach * (p.heavy ? 1.12 : 1)) {
        if (mine) w.shout("Short", true)
        return
      }
      const guarded = q.guard && q.act === "idle",
        late = guarded && q.up < 0.24
      if (late) {
        // Read it. They're wide open.
        p.act = "stun"
        p.t = 0
        q.blocked++
        q.wind = min(1, q.wind + 0.2)
        w.sound("tick")
        w.shout(mine ? "They read it" : R.guard + "!", mine)
        spray((p.v + q.v) / 2, 8, 0xffffff)
        return
      }
      const hurt =
        kind.hurt *
        (guarded ? (p.heavy ? 0.4 : 0.12) : 1) *
        (q.act === "stun" ? 1.6 : 1) *
        mix(mine ? 1.1 : 0.9, mine ? 0.8 : 1.5, lv)
      if (guarded) {
        q.wind = max(0, q.wind - (p.heavy ? 0.3 : 0.1))
        w.sound("tap")
        if (R.touch) {
          p.act = "after"
          return
        }
      } else {
        p.landed++
        if (!R.touch && !R.water) p.points++
        if (!q.safe && (p.heavy || q.act !== "stun")) {
          q.act = "stun"
          q.t = p.heavy ? 0 : 0.42
        }
        q.go = (mine ? 1 : -1) * (p.heavy ? 3 : 1.4)
        shake = mine ? 0.5 : 1
        w.sound(p.heavy ? "thump" : "thud")
        spray(q.v, p.heavy ? 16 : 8, 0xffd04a)
        w.shout(q.act === "stun" && p.heavy ? R.bigHit : R.hit, !mine)
        saw(mine, p.heavy ? 2 : 1)
      }
      q.health = max(0, q.health - hurt)
      q.rock += (mine ? 1 : -1) * hurt * 2
      if (R.touch) {
        p.points++
        state = "break"
        t = 0
        if (mine) cheer(bits, X(0, me.v), home + 1.8, Z(0, me.v), 20)
      } else if (q.health <= 0) {
        ko = !R.water
        down(q, p)
        w.shout(
          R.water
            ? mine
              ? "Splash"
              : "You’re in"
            : mine
              ? "Down they go"
              : "You’re down",
          !mine,
        )
        if (mine) cheer(bits, X(0, me.v), home + 1.8, Z(0, me.v), 30)
      }
    }
    // What both of them have in common.
    const tick = (
      p: typeof me,
      q: typeof me,
      want: number,
      guard: boolean,
      dt: number,
    ) => {
      p.t += dt
      const kind = p.heavy ? R.big : R.quick,
        due = kind.show * (p === foe ? show : 1)
      if (p.act === "show" && p.t >= due) land(p, q)
      else if (p.act === "after" && p.t > kind.after) p.act = "idle"
      else if (p.act === "stun" && p.t > 0.75) {
        p.act = "idle"
        p.safe = 0.5
      }
      p.safe = max(0, p.safe - dt)
      p.guard = guard && p.act === "idle" && p.wind > 0.02
      p.up = p.guard ? p.up + dt : 0
      p.wind = clamp(
        p.wind + dt * (p.guard ? -0.07 : p.act === "idle" ? 0.24 : 0.05),
      )
      if (R.water) p.health = min(1, p.health + dt * 0.035)
      const free =
        p.act === "idle"
          ? p.guard
            ? 0.5
            : 1
          : p.act === "show"
            ? p.heavy
              ? 0.75
              : 0.4
            : 0
      p.go = ease(p.go, want * R.pace * free, p.act === "stun" ? 4 : 11, dt)
      p.v += p.go * dt
      p.beat += abs(p.go) * dt * 2.6
      p.rock = ease(p.rock, 0, 2.2, dt)
    }
    const theirs = (dt: number) => {
      think -= dt
      const g = gap(),
        open = me.act === "after" || me.act === "stun",
        coming = me.act === "show" && g < R.reach * 1.2
      // Up goes the guard if they've seen it in time.
      if (coming && me.t < dt * 1.5 && random() < mix(0.14, 0.62, lv))
        foe.up = random() < mix(0.08, 0.34, lv) ? 0 : 0.3
      const hold = coming && foe.up > 0
      if (think <= 0 && foe.act === "idle") {
        think = mix(1.15, 0.42, lv) * any(0.6, 1.3)
        const r = random()
        wish =
          foe.wind < 0.25
            ? "out"
            : g > R.reach
              ? "in"
              : r < 0.24
                ? "out"
                : r < 0.6
                  ? "stay"
                  : "in"
        if (
          g < R.reach * 1.02 &&
          foe.wind > 0.2 &&
          (open || random() < mix(0.5, 0.82, lv))
        )
          swing(foe, random() < (open ? 0.5 : 0.28))
      }
      return {
        want:
          wish === "in"
            ? g > R.near + 0.15
              ? -1
              : 0
            : wish === "out"
              ? 0.8
              : 0,
        guard: hold,
      }
    }
    w.shout(R.title)
    mark()
    const finish = () => {
      if (told) return
      told = true
      state = "over"
      t = 0
      const d = me.points - foe.points,
        yes = ko ? foe.act === "down" : d > 0
      w.shout(yes ? "You win" : d === 0 && !ko ? "A draw" : "They win", !yes)
      w.sound(yes ? "roar" : "horn")
      const by = R.to ? d / R.to : ko ? 1 : d / 12
      w.done({
        score: matched(
          yes,
          yes
            ? by
            : R.to
              ? me.points / R.to
              : clamp(0.7 + d / 20) * (ko ? 0.6 : 1),
        ),
        text: yes ? R.won : R.lost,
        rows: [
          [
            "Final",
            ko
              ? yes
                ? "Knockout"
                : "Knocked out"
              : `${me.points}–${foe.points}`,
          ],
          ["Landed", `${me.landed} of ${me.thrown}`],
          [R.guard === "Parry" ? "Parries" : "Read right", String(me.blocked)],
        ],
      })
    }
    return {
      frame(dt, time) {
        t += dt
        shake = ease(shake, 0, 5, dt)
        if (state === "ready" && t > 0.9) {
          state = "fight"
          t = 0
          w.sound(R.water ? "whistle" : "bells")
        }
        if (state === "fight") {
          left -= dt
          const mineGuard = k.second
          if (k.hits && me.act === "idle" && me.wind > 0.1) {
            swing(me, k.y > 0.4)
          }
          tick(me, foe, k.y || k.x, mineGuard, dt)
          if (state === "fight") {
            const a = theirs(dt)
            tick(foe, me, a.want, a.guard, dt)
          }
          // Nobody walks through anybody.
          const g = gap()
          if (g < R.near) {
            const p = (R.near - g) / 2
            me.v -= p
            foe.v += p
          }
          const end = R.long / 2
          for (const [p, q, d] of [
            [me, foe, -1],
            [foe, me, 1],
          ] as const) {
            if (p.v * d > end) {
              p.v = d * end
              // Off the end of the strip.
              if (R.touch && state === "fight") {
                q.points++
                state = "break"
                t = 0
                w.shout(
                  p === me ? "Off the end" : "Off the end, yours",
                  p === me,
                )
              }
            }
          }
          if (left <= 0 && state === "fight" && R.clock) {
            state = "break"
            t = 0
            w.sound("bells")
            w.shout(round < R.rounds ? `End of round ${round}` : "That’s time")
          }
        } else if (state === "break") {
          me.t += dt
          foe.t += dt
          if (t > (ko ? 2.4 : 1.7)) {
            const top = max(me.points, foe.points)
            if (ko || (R.to && top >= R.to)) finish()
            else if (left <= 0 && R.clock) {
              if (
                round >= R.rounds &&
                (me.points !== foe.points || round > R.rounds)
              )
                finish()
              else {
                round++
                left = R.clock
                mark()
                w.shout(round > R.rounds ? "One more" : `Round ${round}`)
              }
            } else mark()
          }
        }
        // -------------------------------------------------------------- drawing
        const draw = (p: typeof me, i: number) => {
          const d = i ? -1 : 1,
            yaw = R.yaw + (i ? PI : 0),
            kind = p.heavy ? R.big : R.quick,
            due = kind.show * (i ? show : 1),
            back = p.act === "show" ? clamp(p.t / due) : 0,
            // Out fast, home slowly.
            out = p.act === "after" ? max(0, 1 - p.t / (kind.after * 0.7)) : 0,
            fall = p.act === "down" ? clamp(p.t / 0.6) : 0,
            stun = p.act === "stun" ? sin(min(1, p.t / 0.75) * PI) : 0,
            sway = R.water
              ? sin(time * 1.6 + i * 2) * 0.05 +
                p.rock * 0.3 +
                sin(time * 5) * (1 - p.health) * 0.16
              : 0,
            u = R.water ? sway * 0.4 : 0,
            y =
              home +
              (R.water ? sin(time * 1.6 + i) * 0.05 + 0.3 : 0) -
              (R.water ? fall * 1.6 : fall * 0.1),
            both = p.guard ? 1.75 : 1.15,
            punch = !R.touch && !R.water,
            ra = p.guard
              ? both
              : back
                ? mix(1.1, p.heavy ? 0.2 : 0.7, back)
                : 1.1 + out * 0.55,
            la = p.guard ? both : punch ? 1.35 : R.water ? ra : 0.2
          s.pose(
            figs[i],
            X(u, p.v + d * out * 0.22),
            y,
            Z(u, p.v + d * out * 0.22),
            yaw + (R.touch ? 0.55 : 0.25) - out * 0.35,
            p.beat,
            abs(p.go) / 3,
            time + i,
            {
              swing: [
                0,
                stun * -0.35,
                ra,
                la,
                sin(p.beat) * 0.35 + (R.touch ? 0.45 + out * 0.5 : 0.18),
                -sin(p.beat) * 0.35 - (R.touch ? 0.4 + out * 0.3 : 0.18),
              ],
              side: [
                0,
                0,
                p.guard ? 0.45 : -0.1,
                p.guard ? -0.45 : punch ? -0.25 : 0.3,
                0,
                0,
              ],
              flex: p.guard
                ? 1.5
                : punch
                  ? back || (!out && !back)
                    ? 1.5 - out
                    : 0.1
                  : 0.4 - out * 0.4,
              pitch:
                out * 0.24 - stun * 0.26 - (R.water ? fall * 0.4 : fall * 1.45),
              roll: sway + (R.water ? fall * 1.3 : 0),
              floor: y,
            },
          )
          if (mounts)
            mounts[i].at(
              X(0, p.v),
              0.06 + sin(time * 1.6 + i) * 0.05,
              Z(0, p.v),
              yaw,
              0,
              sway * 0.5,
            )
          // Whatever they've got hold of.
          const hx = (o: number, a: number) => X(u + d * o, p.v + d * a),
            hz = (o: number, a: number) => Z(u + d * o, p.v + d * a),
            hy =
              y +
              (p.act === "down"
                ? 0.3
                : p.guard
                  ? 1.62
                  : 1.18 + back * (p.heavy ? 0.4 : 0.08))
          if (punch) {
            const r = p.guard ? 0.34 : 0.4 - back * 0.3 + out * 0.62,
              q = p.guard ? 0.34 : 0.42
            tools[i].at(hx(0.2, r), hy + (p.guard ? 0 : 0.12), hz(0.2, r), yaw)
            seconds[i].at(
              hx(-0.2, q),
              hy + (p.guard ? 0 : 0.1),
              hz(-0.2, q),
              yaw,
            )
            tools[i].show(p.act !== "down")
            seconds[i].show(p.act !== "down")
          } else {
            seconds[i].show(false)
            tools[i].show(!(R.water && fall > 0.5))
            tools[i].at(
              hx(0.24, 0.5 - back * 0.26 + out * 0.5),
              hy,
              hz(0.24, 0.5 - back * 0.26 + out * 0.5),
              yaw +
                (R.water ? mix(0, -0.9, back) + out * 0.5 : p.guard ? 0.5 : 0),
              R.water ? (p.guard ? -1.2 : -0.1) : p.guard ? -0.9 : back * -0.25,
            )
          }
        }
        draw(me, 0)
        draw(foe, 1)
        if (ref) {
          const v = (me.v + foe.v) / 2
          s.pose(
            ref,
            X(-2.5, v),
            home,
            Z(-2.5, v),
            R.yaw - PI / 2,
            time * 2,
            0.2,
            time,
            { wave: state === "break" && t < 1 ? 1 : 0 },
          )
        }
        const tall = k.aspect < 1,
          mid = (me.v + foe.v) / 2,
          g = gap()
        side = 1
        aim(
          f,
          X(
            side * (tall ? 1.7 : 2.9) + sin(time * 40) * shake * 0.04,
            me.v - (tall ? 4.4 : 2.9) - g * 0.12,
          ),
          home + (tall ? 3 : 2.35) + (R.water ? 0.3 : 0),
          Z(
            side * (tall ? 1.7 : 2.9) + sin(time * 40) * shake * 0.04,
            me.v - (tall ? 4.4 : 2.9) - g * 0.12,
          ),
          X(0, mid + 0.4),
          home + 1.15,
          Z(0, mid + 0.4),
          1 - exp(-dt * 6) || 1,
        )
        bits.draw(dt, home, (dot) => {
          // How they're each doing, over their heads, and a flash as one's coming.
          for (const [p, i] of [
            [me, 0],
            [foe, 1],
          ] as const) {
            if (p.act === "down") continue
            if (!R.touch)
              for (let n = 0; n < 10; n++)
                dot(
                  X((i ? -1 : 1) * 0.0 + (n - 4.5) * 0.1, p.v),
                  home + 2.45 + (R.water ? 0.3 : 0),
                  Z((n - 4.5) * 0.1, p.v),
                  0.085,
                  n / 10 < p.health
                    ? p.health < 0.35
                      ? 0xff5a6a
                      : i
                        ? 0xff9a5a
                        : 0x7ae08a
                    : 0x2a2440,
                  0.9,
                )
            if (i && p.act === "show")
              for (let n = 0; n < 6; n++)
                dot(
                  X(0, p.v - 0.1),
                  home + 2.62 + n * 0.07 + (n > 0 ? 0.08 : 0),
                  Z(0, p.v - 0.1),
                  0.1,
                  p.heavy ? 0xff3a4a : 0xffd04a,
                  1,
                )
          }
        })
        // ----------------------------------------------------------- the screen
        cue(
          state !== "fight"
            ? 0
            : foe.act === "show" &&
                g < R.reach * 1.25 &&
                foe.t > (foe.heavy ? R.big : R.quick).show * show - 0.2
              ? 2
              : g < R.reach && me.act === "idle"
                ? 1
                : 3,
        )
        f.big = `${me.points}–${foe.points}`
        f.small = R.clock
          ? `Round ${min(round, R.rounds + 1)}, ${max(0, Math.ceil(left))}s`
          : `First to ${R.to}`
        f.bar = state === "fight" ? me.wind : -1
        f.lo = 0.1
        f.hi = 1
        f.main = state === "fight" ? (k.y > 0.4 ? R.verbs[1] : R.verbs[0]) : ""
        f.second = state === "fight" ? R.guard : ""
        return f
      },
      drop() {
        e.empty(null)
        kit.drop()
      },
    }
  }
// ----------------------------------------------------------------- the three
const kitted = (seed: number, ink: number) => athlete(seed, ink, 0x2a2440)
const glove: Bit[] = [
  [0, -0.13, 0, 0.27, 0.27, 0.28, 0xff5a3a, 0.3],
  [0, -0.1, -0.17, 0.2, 0.2, 0.1, 0xfff6ec, 0.2],
  [0.12, -0.03, 0, 0.08, 0.13, 0.16, 0xd03a28, 0.3],
]
export const boxing = bout({
  title: "Round 1",
  at: [-2322, 519],
  yaw: PI / 2,
  water: false,
  long: 4.8,
  reach: 1.42,
  near: 0.85,
  pace: 2.3,
  quick: { show: 0.2, after: 0.28, hurt: 0.042, more: 0 },
  big: { show: 0.48, after: 0.6, hurt: 0.13, more: 0 },
  touch: false,
  to: 0,
  rounds: 3,
  clock: 30,
  deck: 0.9,
  ring: () => [
    [0, -0.9, 0, 6.4, 0.86, 6.4, 0x2a2440],
    [0, -0.05, 0, 6.3, 0.045, 6.3, 0xa8a0c0],
    [0, -0.004, 0, 1.6, 0.012, 1.6, 0xc5203a, 0.2],
    ...[-3, 3].flatMap((x) =>
      [-3, 3].flatMap((z): Bit[] => [
        [x, 0, z, 0.16, 1.5, 0.16, x * z > 0 ? 0xc5203a : 0x2f74c0],
        [
          x * 0.96,
          0.4,
          z * 0.96,
          0.26,
          0.9,
          0.26,
          x * z > 0 ? 0xe0364e : 0x4a90e2,
          0.2,
        ],
      ]),
    ),
    ...[0.5, 0.9, 1.3].flatMap((y, i) =>
      [-3, 3].flatMap((q): Bit[] => {
        const c = [0xfff6ec, 0xc5203a, 0xfff6ec][i]
        return [
          [q, y, 0, 0.05, 0.05, 6, c, 0.3],
          [0, y, q, 6, 0.05, 0.05, c, 0.3],
        ]
      }),
    ),
  ],
  tool: glove,
  dress: kitted,
  hit: "Got them",
  bigHit: "Big one",
  guard: "Guard",
  verbs: ["Jab", "Big right"],
  won: "They used to pack the Field House for this. They’d have liked you.",
  lost: "You’ll be fine. Follow the finger.",
})
export const fencing = bout({
  title: "En garde",
  at: [-1179, -187],
  yaw: 0,
  water: false,
  long: 13,
  reach: 2.5,
  near: 1.15,
  pace: 3.4,
  quick: { show: 0.24, after: 0.42, hurt: 0.1, more: 0 },
  big: { show: 0.5, after: 0.8, hurt: 0.2, more: 0 },
  touch: true,
  to: 5,
  rounds: 1,
  clock: 0,
  deck: 0.1,
  ring: () => [
    [0, -0.6, 0, 2.2, 0.56, 14.4, 0x4a4464],
    [0, -0.05, 0, 1.8, 0.045, 14, 0x9aa0c0, 0.15],
    ...[-7, -5, -2, 0, 2, 5, 7].map((z): Bit => [
      0,
      -0.004,
      z * 0.99,
      1.8,
      0.012,
      0.07,
      z ? 0xfff6ec : 0xc5203a,
      0.3,
    ]),
    ...[-1, 1].flatMap((d): Bit[] => [
      [1.6, -0.3, d * 7, 0.3, 0.9, 0.3, 0x2a2440],
      [1.6, 0.6, d * 7, 0.2, 0.2, 0.2, d < 0 ? 0xe0364e : 0x3f8a5a, 1],
    ]),
  ],
  tool: [
    [0, -0.02, 0.55, 0.045, 0.045, 1.1, 0xe8eaf6, 0.5],
    [0, -0.09, 0, 0.2, 0.18, 0.04, 0xc8cbe0, 0.3],
    [0, -0.03, -0.1, 0.05, 0.06, 0.18, 0x2a2440],
    [0, -0.03, 1, 0.05, 0.05, 0.03, 0xe0364e, 0.6],
  ],
  dress: (seed) =>
    person({
      ...outfit(seed),
      hat: 0x4a4464,
      bobble: undefined,
      trim: 0x4a4464,
      coat: 0xfff6ec,
      pants: 0xf0ecf6,
      pack: undefined,
      scarf: undefined,
      long: false,
    }),
  hit: "Touch",
  bigHit: "Lunge, touch",
  guard: "Parry",
  verbs: ["Thrust", "Lunge"],
  won: "Salute, mask off, handshake. In that order.",
  lost: "Their arm is a foot longer than it looks.",
})
export const joust = bout({
  title: "Stay on your board",
  at: [-1262, -345],
  yaw: PI / 2,
  water: true,
  long: 7,
  reach: 2.15,
  near: 1.6,
  pace: 1.5,
  quick: { show: 0.34, after: 0.42, hurt: 0.17, more: 0 },
  big: { show: 0.66, after: 0.8, hurt: 0.42, more: 0 },
  touch: false,
  to: 3,
  rounds: 1,
  clock: 0,
  deck: 0,
  ring: () => [],
  tool: [
    [0, -0.02, 0.1, 0.05, 0.05, 1.5, 0x9a5a34],
    [0, -0.13, 1, 0.24, 0.26, 0.5, 0xffd04a, 0.3],
    [0, -0.17, 1.22, 0.28, 0.34, 0.16, 0xe0364e, 0.3],
  ],
  mount: [
    [0, 0, 0, 0.84, 0.16, 2.9, 0xfff6ec, 0.2],
    [0, 0, 1.62, 0.56, 0.16, 0.5, 0xfff6ec, 0.2],
    [0, 0, -1.6, 0.6, 0.16, 0.4, 0xfff6ec, 0.2],
    [0, 0.161, 0, 0.6, 0.02, 1.7, 0x2fb0a8, 0.2],
    [0, 0.162, 1.2, 0.5, 0.02, 0.3, 0xe0364e, 0.3],
  ],
  dress: (seed, ink) => athlete(seed, ink, ink),
  hit: "Wobble",
  bigHit: "Big wobble",
  guard: "Brace",
  verbs: ["Poke", "Big swing"],
  won: "Dry. On Mendota. In front of everybody.",
  lost: "The water’s nice, once you stop screaming.",
})
