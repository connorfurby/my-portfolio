import type { Bit } from "./engine"
import { edge, saw, twisted } from "./ladder"
import {
  around,
  cue,
  legs,
  metres,
  OVAL,
  oval,
  pacer,
  place,
  rows,
  secs,
  setup,
  stripe,
  surface,
} from "./meet"
import { aim, any, cheer, clamp, mix, type Field, type Sport } from "./play"
import { probe } from "./romp"

// Track and field on the rec fields: the hundred and the hurdles, a relay, and
// everything people do with a run-up. Every one of them runs on legs().
const { sin, cos, min, max, abs, PI, floor, hypot, round, sqrt } = Math
const laneZ = (n: number) => OVAL.z + OVAL.r + (n + 0.5) * OVAL.lane
// Where the sprints finish, and the runway for the jumps, out on the infield.
const LINE = OVAL.x + 26,
  RUN = OVAL.z + 11
// The turf is laid over the ground, and this goes on the turf.
const ground = (w: Field) =>
  max(
    ...[-60, -20, 20, 60].map(
      (x) =>
        w.ground.low(OVAL.x + x, OVAL.z + 20) ??
        w.engine.height(OVAL.x + x, OVAL.z + 20) + 0.36,
    ),
  ) + 0.03
const clear = (w: Field) =>
  w.engine.empty([OVAL.x - 86, OVAL.x + 82, OVAL.z - 37, OVAL.z + 37])
const watching = (
  s: ReturnType<typeof setup>,
  y: number,
  x: number,
  z: number,
  n = 10,
) => {
  // A few people along the rail, who care.
  const all = rows(s.kit, n, 3, 0x4a4270)
  return (time: number, up: number) =>
    all.forEach((q, i) =>
      s.pose(
        q,
        x + i * 2.6 + sin(i * 9) * 0.6,
        y + max(0, sin(time * 7 + i)) * 0.4 * up,
        z + cos(i * 5) * 0.5,
        0,
        0,
        0,
        time,
        {
          wave: up > 0.4 && i % 2 ? 1 : 0,
        },
      ),
    )
}

// ------------------------------------------------------------- the hundred, over
// nothing and then over ten things
export function sprinting(w: Field): Sport {
  const { hands: k } = w,
    s = setup(w, 46),
    { f, bits, kit } = s,
    y = ground(w),
    me = kit.figure(w.body),
    them = rows(kit, 5),
    crowd = watching(s, y, LINE - 24, laneZ(0) - 2.4, 12),
    legs_ = legs(),
    lv = edge(1),
    races = [
      { name: "100 metres", long: 100, hurdles: 0 },
      { name: "110 hurdles", long: 110, hurdles: 10 },
      { name: "The final", long: 110, hurdles: twisted("crowd") ? 12 : 10 },
    ],
    field = them.map((_, i) => pacer(0, i)),
    bar: Bit[] = [
      [0, 0.86, 0, 0.07, 0.16, 1, 0xfff6ec, 0.3],
      [0, 0.86, 0, 0.075, 0.16, 0.3, 0xc5203a, 0.3],
      [0.1, 0, -0.46, 0.5, 0.06, 0.05, 0x4a4270],
      [0.1, 0, 0.46, 0.5, 0.06, 0.05, 0x4a4270],
      [0, 0, -0.46, 0.05, 0.86, 0.05, 0x4a4270],
      [0, 0, 0.46, 0.05, 0.86, 0.05, 0x4a4270],
    ],
    props = Array.from({ length: 12 }, () => kit.make(bar)),
    down = new Array<number>(12).fill(0)
  kit
    .make([
      ...surface(),
      stripe(26, OVAL.r + (OVAL.n * OVAL.lane) / 2, OVAL.n * OVAL.lane, 0.3),
    ])
    .at(OVAL.x, y, OVAL.z)
  clear(w)
  const mine = 2
  let race = 0,
    phase: "set" | "run" | "in" | "over" = "set",
    t = 0,
    d = 0,
    air = 0,
    clock = 0,
    said = 4,
    gun = 0,
    score = 0,
    knocked = 0,
    early = 0,
    next = 0,
    trip = 0,
    told = false
  const times: string[] = [],
    hx = (i: number) => 13.7 + i * 9.14
  const line = () => {
    const r = races[race]
    phase = "set"
    t = d = air = clock = next = trip = 0
    said = 4
    gun = any(2.6, 3.8)
    legs_.stop()
    field.forEach((q, i) => {
      q.reset()
      field[i] = pacer(
        mix(8.3, 10.2, clamp(lv * 0.85 + race * 0.08)) *
          (1 - i * 0.022) *
          (r.hurdles ? 0.88 : 1),
        i * 2.3,
      )
    })
    down.fill(0)
    props.forEach((p, i) => {
      p.show(i < r.hurdles)
      p.at(LINE - r.long + hx(i), y + 0.05, laneZ(mine))
    })
    w.shout(r.name)
  }
  line()
  return {
    frame(dt, time) {
      t += dt
      const r = races[race],
        x0 = LINE - r.long
      f.main = "Right"
      f.second = r.hurdles ? "Jump" : ""
      f.big = f.small = ""
      f.bar = -1
      if (phase === "set") {
        const n = t < 1.4 ? 3 : t < gun ? 2 : 1
        if (n < said) {
          said = n
          if (n === 2) w.shout("Set")
        }
        f.small = "Wait for it"
        if (t >= gun) {
          phase = "run"
          w.shout("Go")
          w.sound("thud")
        } else if ((k.hits || k.hitsL) && t > 1.5 && early < 2) {
          early++
          t = 0
          said = 4
          gun = any(2.4, 3.4)
          score = max(0, score - 10)
          w.shout("False start", true)
          w.sound("whistle")
        }
      } else if (phase === "run") {
        clock += dt
        trip = max(0, trip - dt)
        const q =
          trip > 0 || air > 0
            ? legs_.step(dt, false, false, 0.12)
            : legs_.step(dt, !!k.hitsL, !!k.hits)
        if (q >= 0) w.sound(q === 1 ? "step" : "thud")
        if (q === 1)
          for (let i = 0; i < 2; i++)
            bits.add(
              x0 + d,
              y + 0.1,
              laneZ(mine),
              any(-2, -0.5),
              any(0.4, 1.4),
              any(-0.6, 0.6),
              0xd87a5a,
              0.09,
              0.4,
            )
        const was = d
        d += legs_.v * dt
        if (air > 0) air -= dt
        const h = next < r.hurdles ? hx(next) : 1e9,
          gap = h - d,
          reach = legs_.v * 0.21
        cue(air <= 0 && gap < reach + 0.35 && gap > 0.5 ? 1 : 0)
        if (k.hits2 && air <= 0 && trip <= 0 && r.hurdles) {
          air = 0.46
          w.sound("dash")
        }
        if (was < h && d >= h) {
          const high = air > 0 ? sin((1 - air / 0.46) * PI) : 0
          if (high > 0.45) {
            if (high > 0.86) {
              legs_.v += 0.25
              score += 2
            }
          } else {
            down[next] = 0.01
            knocked++
            legs_.v *= high > 0.1 ? 0.72 : 0.5
            trip = 0.3
            w.shout("Clipped it", true)
            w.sound("crash")
          }
          next++
        }
        legs_.show(f)
        f.big = secs(clock)
        const ahead = field.filter((q) => q.d > d).length
        f.small = `${place(ahead)}, ${max(0, r.long - d).toFixed(0)} m to go`
        field.forEach((q) => {
          q.step(dt, clock, q.d - d, r.long)
          if (!q.in && q.d >= r.long) q.in = clock
        })
        if (d >= r.long || clock > 40) {
          phase = "in"
          t = 0
          const pos = field.filter((q) => q.in).length,
            par = r.hurdles ? 16.5 : 13.5,
            got =
              [40, 26, 16, 8, 4, 2][pos] +
              max(0, round((par + 3 - clock) * 4)) * (race === 2 ? 2 : 1)
          score += got
          times.push(`${secs(clock)}, ${place(pos).toLowerCase()}`)
          saw(pos < 2, 2)
          w.shout(`${place(pos)}. +${got}`, pos > 2)
          w.sound(pos ? "coin" : "roar")
          if (!pos) cheer(bits, LINE, y + 1.6, laneZ(mine), 50)
        }
      } else {
        legs_.v = max(0, legs_.v - dt * 5)
        legs_.step(dt, false, false)
        d += legs_.v * dt
        field.forEach((q) => q.step(dt, clock, 0, r.long))
        cue(0)
        if (phase === "in" && t > 2.8) {
          if (++race < races.length) line()
          else {
            race = races.length - 1
            phase = "over"
          }
        } else if (phase === "over" && !told) {
          told = true
          w.done({
            score,
            text: knocked
              ? "The hurdles would like a word."
              : "Not one of them touched. They’ll be talking about that.",
            rows: [
              ...times.map((v, i): [string, string] => [races[i].name, v]),
              ["Knocked over", String(knocked)],
            ],
          })
        }
      }
      // ----------------------------------------------------------------- drawing
      props.forEach((p, i) => {
        if (down[i] > 0 && down[i] < 1) {
          down[i] = min(1, down[i] + dt * 4)
          p.at(
            x0 + hx(i) + down[i] * 0.5,
            y + 0.05,
            laneZ(mine),
            0,
            0,
            -down[i] * 1.45,
          )
        }
      })
      const lift = air > 0 ? sin((1 - air / 0.46) * PI) : 0,
        x = x0 + d,
        crouch = phase === "set" ? (t > 1.4 ? 0.75 : 1) : 0
      s.pose(
        me,
        x,
        y + 0.06 + lift * 0.75,
        laneZ(mine),
        PI / 2,
        legs_.beat,
        phase === "set" ? 0 : min(2, legs_.v / 5),
        time,
        {
          air: lift,
          duck: crouch,
          pitch:
            phase === "set" ? 0.9 : trip > 0 ? 0.8 : lift ? 0.4 : undefined,
          floor: y + 0.06,
        },
      )
      them.forEach((q, i) => {
        const lane = i < mine ? i : i + 1,
          e = field[i],
          // Theirs are where they need to be.
          n = r.hurdles ? ((e.d - 13.7 + 1.9) % 9.14) / 3.4 : 2,
          up =
            r.hurdles &&
            e.d > 11.8 &&
            e.d < hx(r.hurdles - 1) + 2 &&
            n > 0 &&
            n < 1
              ? sin(n * PI)
              : 0
        s.pose(
          q,
          x0 + e.d,
          y + 0.06 + up * 0.7,
          laneZ(lane),
          PI / 2,
          e.beat,
          phase === "set" ? 0 : min(2, e.v / 5),
          time,
          {
            air: up,
            duck: crouch,
            pitch: phase === "set" ? 0.9 : undefined,
            floor: y + 0.06,
          },
        )
      })
      crowd(time, phase === "in" ? 1 : d > r.long * 0.6 ? 0.7 : 0.2)
      bits.draw(dt, y)
      const v = clamp(legs_.v / 11)
      aim(
        f,
        x - 6.4 - v * 1.4,
        y + 2.7,
        laneZ(mine) + 4.6,
        x + 6,
        y + 1.1,
        laneZ(mine) - 1.2,
        dt ? 0.2 : 1,
      )
      f.fov = 46 + v * 9
      return f
    },
    drop: () => {
      w.engine.empty(null)
      kit.drop()
    },
  }
}

// ----------------------------------------------------------------- four by one lap
export function relaying(w: Field): Sport {
  const { hands: k } = w,
    s = setup(w, 50),
    { f, bits, kit } = s,
    y = ground(w),
    lv = edge(1),
    teams = 5,
    mates = [kit.figure(w.body), ...rows(kit, 3, 0)],
    others = Array.from({ length: teams - 1 }, (_, i) => rows(kit, 2, i + 1)),
    crowd = watching(s, y, LINE - 24, laneZ(0) - 2.4, 12),
    stick = kit.make([[0, 0, 0, 0.08, 0.08, 0.5, 0xffd04a, 0.6]]),
    legs_ = legs(12),
    long = around(1) / 4,
    ZONE = 14,
    field = others.map((_, i) => ({
      ...pacer(0, i),
      d: 0,
      hand: 0,
      v: 0,
      beat: i * 2,
    }))
  kit
    .make([
      ...surface(),
      stripe(-39, OVAL.r + (OVAL.n * OVAL.lane) / 2, OVAL.n * OVAL.lane, 0.3),
    ])
    .at(OVAL.x, y, OVAL.z)
  clear(w)
  let phase: "set" | "run" | "in" | "over" = "set",
    t = 0,
    d = 0,
    leg = 0,
    clock = 0,
    // The one waiting: how far they've got, and how fast.
    od = 0,
    ov = 0,
    gone = false,
    score = 0,
    clean = 0,
    fumble = 0,
    told = false
  const splits: string[] = []
  let from = 0
  const pass = (q: number) => {
    leg++
    fumble = q > 0.8 ? 0 : q > 0.4 ? 0.5 : 1.3
    legs_.v = max(3.5, min(legs_.v, ov) * (q > 0.8 ? 1.04 : 0.8))
    splits.push(secs(clock - from))
    from = clock
    if (q > 0.8) {
      clean++
      score += 25
      w.shout("Clean. +25")
      w.sound("coin")
      cheer(bits, oval(d, 1).x, y + 1.4, oval(d, 1).z, 14)
    } else {
      w.shout(q > 0.4 ? "Untidy" : "Dropped it", true)
      w.sound(q > 0.4 ? "tap" : "crash")
    }
    saw(q > 0.8)
    gone = false
    od = ov = 0
  }
  w.shout("Four by a quarter lap")
  return {
    frame(dt, time) {
      t += dt
      f.main = "Right"
      f.second = ""
      f.big = f.small = ""
      f.bar = -1
      cue(0)
      const mark = (leg + 1) * long
      if (phase === "set") {
        f.small = "On your marks"
        if (t > 2.4) {
          phase = "run"
          w.shout("Go")
          w.sound("thud")
        }
      } else if (phase === "run") {
        clock += dt
        fumble = max(0, fumble - dt)
        const q =
          fumble > 0
            ? legs_.step(dt, false, false, 1.4)
            : legs_.step(dt, !!k.hitsL, !!k.hits)
        if (q >= 0) w.sound(q === 1 ? "step" : "thud")
        d += legs_.v * dt
        legs_.show(f)
        f.big = secs(clock)
        const ahead = field.filter((q) => q.d > d).length
        f.small = `${place(ahead)}, leg ${leg + 1} of 4`
        if (leg < 3 && d > mark - 34) {
          // Send them off early enough that they're moving, and not so early that
          // nobody catches them.
          const gap = mark - ZONE / 2 + od - d,
            best = legs_.v * 0.74 + 0.9
          if (!gone) {
            f.second = "Send them"
            f.small =
              gap > best + 1.6 ? "Not yet" : gap > best - 1.6 ? "Now!" : "Late!"
            cue(abs(gap - best) < 0.7 ? 1 : 0)
            if (k.hits2) {
              gone = true
              w.sound("tap")
            }
          } else {
            ov = min(8.6, ov + dt * 6.4)
            od += ov * dt
          }
          const now = mark - ZONE / 2 + od - d
          if (gone && now < 0.9) {
            const match = clamp(1 - abs(legs_.v - ov) / 7),
              spare = od < ZONE ? 1 : 0.3
            pass(match * spare > 0.55 ? 1 : match * spare > 0.3 ? 0.6 : 0.3)
          } else if (!gone && now < 0.6) {
            gone = true
            ov = 2
            pass(0.5)
          } else if (gone && od > ZONE + 4) {
            // They ran out of room.
            ov = max(3, ov - dt * 12)
          }
        }
        const pace = mix(7.9, 9.5, lv)
        field.forEach((q, i) => {
          const want =
              q.hand > 0
                ? 3.4
                : pace *
                  (1 - i * 0.02) *
                  (1 +
                    sin(clock * 0.7 + i * 2) * 0.03 -
                    clamp((q.d - d) / 60, -0.07, 0.07)),
            was = floor(q.d / long)
          q.hand = max(0, q.hand - dt)
          const v = q.v + (want - q.v) * min(1, dt * 1.6)
          Object.assign(q, { v, d: q.d + v * dt, beat: q.beat + v * dt * 1.15 })
          if (floor(q.d / long) !== was && was < 3)
            q.hand = any(0.1, 0.5 + (1 - lv) * 0.4)
          if (!q.in && q.d >= long * 4) q.in = clock
        })
        if (d >= long * 4 || clock > 120) {
          phase = "in"
          t = 0
          splits.push(secs(clock - from))
          const pos = field.filter((q) => q.in).length,
            got = [90, 60, 35, 18, 8][pos] + max(0, round((52 - clock) * 5))
          score += got
          saw(pos < 2, 3)
          w.shout(`${place(pos)}. +${got}`, pos > 2)
          w.sound(pos ? "coin" : "roar")
          if (!pos) cheer(bits, oval(d, 1).x, y + 1.6, oval(d, 1).z, 60)
        }
      } else {
        legs_.v = max(0, legs_.v - dt * 4)
        legs_.step(dt, false, false)
        d += legs_.v * dt
        if (t > 2.6 && !told) {
          told = true
          phase = "over"
          w.done({
            score,
            text:
              clean === 3
                ? "Three passes, and nobody saw the baton move."
                : "The baton has been through a lot.",
            rows: [
              ["Time", secs(clock)],
              ["Clean passes", `${clean} of 3`],
              ["Splits", splits.join(", ")],
            ],
          })
        }
      }
      // ----------------------------------------------------------------- drawing
      const at = oval(d, 1)
      mates.forEach((m, i) => {
        const run = i === leg,
          wait = i === leg + 1,
          o = run
            ? d
            : wait
              ? mark - ZONE / 2 + od
              : i < leg
                ? long * (i + 1) + 5
                : long * i - ZONE / 2,
          q = oval(o, run || wait ? 1 : -2.4),
          v = run ? legs_.v : wait ? ov : 0
        s.pose(
          m,
          q.x,
          y + 0.06,
          q.z,
          q.yaw,
          run ? legs_.beat : od * 1.15,
          min(2, v / 5),
          time,
          {
            wave: i < leg && sin(time + i) > 0 ? 1 : 0,
            pitch: run && fumble > 0.6 ? 0.9 : undefined,
            duck: phase === "set" && run ? 0.8 : 0,
          },
        )
      })
      stick.at(
        at.x + sin(at.yaw) * 0.5,
        y + 1.1 + sin(legs_.beat) * 0.2,
        at.z + cos(at.yaw) * 0.5,
        at.yaw,
      )
      others.forEach((pair, i) => {
        const lane = i ? i + 1 : 0,
          e = field[i],
          n = floor(e.d / long),
          a = oval(e.d, lane),
          b = oval((n + 1) * long, lane)
        s.pose(
          pair[n % 2],
          a.x,
          y + 0.06,
          a.z,
          a.yaw,
          e.beat,
          min(2, e.v / 5),
          time,
        )
        if (n < 3)
          s.pose(pair[(n + 1) % 2], b.x, y + 0.06, b.z, b.yaw - 0.7, 0, 0, time)
      })
      crowd(time, phase === "in" ? 1 : 0.4)
      bits.draw(dt, y)
      const v = clamp(legs_.v / 11),
        c = oval(d - 7.6 - v, 1.4),
        l = oval(d + 6, 1)
      aim(f, c.x, y + 3.3, c.z, l.x, y + 1, l.z, dt ? 0.16 : 1)
      f.fov = 50 + v * 8
      return f
    },
    drop: () => {
      w.engine.empty(null)
      kit.drop()
    },
  }
}

// ----------------------------------------------------- the long jump, and the triple
export function leaping(w: Field): Sport {
  const { hands: k } = w,
    s = setup(w, 48),
    { f, bits, kit } = s,
    y = ground(w),
    lv = edge(1),
    me = kit.figure(w.body),
    legs_ = legs(12.2),
    BOARD = OVAL.x + 6,
    START = 30,
    crowd = watching(s, y, BOARD - 2, RUN - 5, 9),
    mark = kit.make([
      [0, 0, 0, 0.1, 0.9, 0.1, 0xffd04a, 0.6],
      [0.2, 0.7, 0, 0.4, 0.26, 0.04, 0xc5203a, 0.5],
    ])
  kit
    .make([
      [-START / 2 - 1, 0, 0, START + 4, 0.05, 1.5, 0xb8543c],
      [0, 0.03, 0, 0.24, 0.04, 1.5, 0xffffff, 0.5],
      [0.17, 0.03, 0, 0.1, 0.05, 1.5, 0x3f8a5a, 0.4],
      [-11, 0.03, 0, 0.24, 0.04, 1.5, 0xffd04a, 0.4],
      [11, -0.02, 0, 15, 0.05, 3.2, 0xe8c890],
      [11, 0, 1.66, 15.2, 0.1, 0.12, 0xfff6ec],
      [11, 0, -1.66, 15.2, 0.1, 0.12, 0xfff6ec],
      ...Array.from({ length: 13 }, (_, i): Bit => [
        4 + i,
        0.03,
        1.4,
        0.05,
        0.02,
        i % 5 === 1 ? 0.7 : 0.35,
        0xffffff,
        0.4,
      ]),
    ])
    .at(BOARD, y, RUN)
  mark.show(false)
  clear(w)
  let n = 0,
    phase: "run" | "air" | "land" | "over" = "run",
    t = 0,
    x = -START,
    vx = 0,
    vy = 0,
    h = 0,
    hop = 0,
    from = 0,
    foul = false,
    kick = 0,
    told = false
  const TRIES = 6,
    best = [0, 0],
    log: string[][] = [[], []],
    // A little less given away on the harder ones.
    slack = mix(0.55, 0.25, lv)
  const triple = () => n >= 3,
    // Takeoff for the triple is further back.
    board = () => (triple() ? -11 : 0),
    up = (quality: number) => {
      const v = legs_.v
      vx =
        v *
        (triple() ? (hop === 1 ? 0.92 : hop === 2 ? 0.86 : 0.86) : 0.88) *
        mix(0.82, 1, quality)
      vy =
        (triple() ? (hop === 2 ? 2.3 : 2.7) : 3.45) *
        mix(0.75, 1.05, quality) *
        (0.45 + v / 20)
      legs_.v = vx / 0.93
      h = 0.01
      phase = "air"
      t = 0
      w.sound("dash")
    },
    land = () => {
      phase = "land"
      t = 0
      const i = triple() ? 1 : 0,
        far = foul ? 0 : max(0, x + (kick > 0 ? 0.55 : 0.1) - board())
      log[i].push(foul ? "Foul" : far.toFixed(2))
      if (far > best[i]) {
        best[i] = far
        if (!foul) {
          mark.show(true)
          mark.at(BOARD + x + 0.3, y, RUN - 1.9)
        }
      }
      saw(!foul && far > (i ? 12 : 6))
      w.shout(foul ? "Foul. Over the board" : metres(far), foul)
      w.sound(foul ? "gasp" : far > (i ? 13 : 6.6) ? "roar" : "thump")
      for (let q = 0; q < 26; q++)
        bits.add(
          BOARD + x + any(-0.3, 0.8),
          y + 0.1,
          RUN + any(-0.5, 0.5),
          any(0, 3),
          any(1, 4),
          any(-2, 2),
          0xe8c890,
          any(0.08, 0.18),
          0.9,
        )
    }
  w.shout("Long jump")
  return {
    frame(dt, time) {
      t += dt
      f.main = "Right"
      f.second = "Jump"
      f.bar = -1
      f.big = best[triple() ? 1 : 0] ? metres(best[triple() ? 1 : 0]) : ""
      f.small = `${triple() ? "Triple jump" : "Long jump"}, try ${min(3, (n % 3) + 1)} of 3`
      cue(0)
      if (phase === "run") {
        const q = legs_.step(dt, !!k.hitsL, !!k.hits)
        if (q >= 0) w.sound(q === 1 ? "step" : "thud")
        x += legs_.v * dt
        legs_.show(f)
        const gap = board() - x
        cue(gap < 0.16 + legs_.v * 0.026 ? 1 : 0)
        if (gap < 9 && gap > 0) f.big = gap.toFixed(1) + " m"
        if (k.hits2 && gap < 6) {
          from = x
          foul = gap < -mix(0.34, 0.06, lv)
          kick = 0
          hop = triple() ? 1 : 3
          up(1 - clamp((gap - slack) / 3) * 0.35)
          if (!foul && gap < 0.3) w.shout("Right on the board")
        } else if (gap < -1.2 || t > 25) {
          foul = true
          from = x
          land()
        }
      } else if (phase === "air") {
        x += vx * dt
        vy -= 9.8 * dt
        h += vy * dt
        if (hop < 3) {
          // Down, and straight back up again.
          const left = (vy + sqrt(max(0, vy * vy + 2 * 9.8 * max(0, h)))) / 9.8
          f.bar = clamp(1 - left / 0.5)
          f.lo = 0.74
          f.hi = 1
          f.second = hop === 1 ? "Step" : "Jump"
          cue(left < 0.07 ? 1 : 0)
          if (k.hits2 && left < 0.34) {
            hop++
            up(left < 0.13 ? 1 : left < 0.22 ? 0.6 : 0.3)
            w.shout(left < 0.13 ? "Lovely" : "Early", left >= 0.13)
          } else if (h <= 0) {
            hop++
            up(0.25)
            w.shout("Flat", true)
          }
        } else {
          // Legs out in front at the last moment, for half a metre more.
          f.bar = clamp(t / 0.9)
          f.lo = 0.55
          f.hi = 0.85
          f.second = "Legs out"
          cue(f.bar > 0.62 && !kick ? 1 : 0)
          if (k.hits2 && !kick && t > 0.1)
            kick = f.bar > f.lo && f.bar < f.hi ? 1 : -1
          if (h <= 0) land()
        }
      } else if (t > 2.1) {
        if (++n < TRIES) {
          phase = "run"
          t = 0
          x = triple() ? -START - 6 : -START
          h = 0
          legs_.stop()
          foul = false
          if (n === 3) {
            w.shout("Now the triple. Hop, step, jump")
            mark.show(false)
          }
        } else if (!told) {
          told = true
          phase = "over"
          n = TRIES - 1
          w.done({
            score: round(max(0, best[0] - 3.5) * 22 + max(0, best[1] - 7) * 9),
            text:
              best[0] > 7
                ? "They had to go and find a longer tape."
                : "The sand will remember you.",
            rows: [
              ["Long jump", metres(best[0])],
              ["Triple jump", metres(best[1])],
              ["Attempts", log.map((v) => v.join(" ")).join(" / ")],
            ],
          })
        }
      }
      void from
      const X = BOARD + x,
        a = phase === "air" ? 1 : 0
      s.pose(
        me,
        X,
        y + max(0, h) + 0.05,
        RUN,
        PI / 2,
        legs_.beat,
        phase === "run" ? min(2, legs_.v / 5) : 0,
        time,
        {
          air: a,
          pitch:
            phase === "land" ? 0.5 : a ? (kick > 0 ? 0.55 : -0.12) : undefined,
          duck: phase === "land" ? 1 : 0,
          swing: a && kick > 0 ? [0, 0, 1.6, 1.6, 1.5, 1.4] : undefined,
          floor: y + 0.05,
        },
      )
      crowd(time, phase === "land" && !foul ? 1 : 0.3)
      bits.draw(dt, y)
      const side = phase === "run" ? 3.4 : 6.4
      aim(
        f,
        X - (phase === "run" ? 6.4 : 1.5),
        y + 2.4,
        RUN + side,
        X + 4,
        y + 1,
        RUN,
        dt ? 0.12 : 1,
      )
      return f
    },
    drop: () => {
      w.engine.empty(null)
      kit.drop()
    },
  }
}

// ----------------------------------------------------------------- over a bar, and
// over a much higher one with a pole
const climbing =
  (pole: boolean) =>
  (w: Field): Sport => {
    const { hands: k } = w,
      s = setup(w, 48),
      { f, bits, kit } = s,
      y = ground(w),
      lv = edge(1),
      me = kit.figure(w.body),
      legs_ = legs(pole ? 11.6 : 9),
      BX = OVAL.x + 4,
      START = pole ? 30 : 17,
      crowd = watching(s, y, BX - 6, RUN - 6.4, 9),
      bar = kit.make([
        [0, 0, 0, 0.07, 0.07, 4, 0xffd04a, 0.6],
        [0, 0, 0, 0.075, 0.075, 0.8, 0xc5203a, 0.6],
      ]),
      stick = kit.make([[0, 0, 0, 0.07, 0.07, 4.6, 0xb8e8f8, 0.5]])
    kit
      .make([
        [-START / 2 - 1, 0, 0, START + 3, 0.05, pole ? 1.5 : 7, 0xb8543c],
        [pole ? 2.6 : 1.9, 0, 0, pole ? 4.6 : 3, pole ? 0.8 : 0.7, 5, 0x3b5ab8],
        [
          pole ? 2.6 : 1.9,
          pole ? 0.8 : 0.7,
          0,
          pole ? 4.4 : 2.8,
          0.05,
          4.8,
          0x4a6ad0,
        ],
        ...[-2.1, 2.1].flatMap((z): Bit[] => [
          [0, 0, z, 0.14, pole ? 6.4 : 2.7, 0.14, 0xfff6ec],
          [0, 0, z, 0.8, 0.1, 0.3, 0x4a4270],
        ]),
        ...(pole ? ([[-0.4, 0.02, 0, 0.9, 0.05, 0.5, 0x2a2440]] as Bit[]) : []),
      ])
      .at(BX, y, RUN)
    stick.show(pole)
    clear(w)
    let high = pole ? 2.6 : 1.35,
      misses = 0,
      cleared = 0,
      phase: "run" | "up" | "down" | "over" = "run",
      t = 0,
      x = -START,
      q1 = 0,
      q2 = 0,
      peak = 0,
      knock = 0,
      tries = 0,
      bend = 0,
      told = false
    const inch = pole ? 0.3 : 0.1,
      long = pole ? 1.5 : 1.05,
      again = () => {
        phase = "run"
        t = 0
        x = -START
        knock = 0
        q1 = q2 = 0
        bend = 0
        legs_.stop()
      }
    w.shout(pole ? "Pole vault" : "High jump")
    return {
      frame(dt, time) {
        t += dt
        f.main = "Right"
        f.second = pole ? "Plant" : "Jump"
        f.big = metres(high)
        f.small = misses ? `${misses} of 3 misses` : `${cleared} cleared`
        f.bar = -1
        cue(0)
        if (phase === "run") {
          const q = legs_.step(dt, !!k.hitsL, !!k.hits)
          if (q >= 0) w.sound(q === 1 ? "step" : "thud")
          x += legs_.v * dt
          legs_.show(f)
          const mark = pole ? -3 : -1.5,
            gap = mark - x
          if (gap < 7)
            f.small = gap > 0.9 ? "Wait" : gap > -0.7 ? "Now!" : "Too close"
          cue(gap < 0.35 ? 1 : 0)
          if ((k.hits2 && gap < 5) || gap < -1.3 || t > 25) {
            q1 = gap < -1.29 || t > 25 ? 0.1 : clamp(1.15 - abs(gap) / 1.6)
            phase = "up"
            t = 0
            w.sound(pole ? "tock" : "dash")
          }
        } else if (phase === "up") {
          // Halfway up there is one more thing to get right.
          f.bar = clamp(t / long)
          const c = pole ? 0.62 : 0.5,
            wide = mix(0.13, 0.075, lv)
          f.lo = c - wide
          f.hi = c + wide
          f.second = pole ? "Let go" : "Arch"
          cue(f.bar > c - 0.02 && !q2 ? 1 : 0)
          if (k.hits2 && t > 0.12 && !q2) {
            q2 =
              abs(f.bar - c) < wide
                ? 1
                : clamp(1 - (abs(f.bar - c) - wide) * 3.4, 0.2, 0.9)
            w.sound("swish")
            if (q2 === 1) w.shout("Beautiful")
          }
          const speed = clamp(legs_.v / (pole ? 9.6 : 7.4))
          bend = sin(min(1, f.bar / c) * PI) * speed
          peak = pole
            ? 1.3 + 4.9 * speed * mix(0.62, 1, q1) * mix(0.72, 1, q2 || 0.2)
            : 0.55 +
              1.75 *
                mix(0.72, 1, speed) *
                mix(0.68, 1, q1) *
                mix(0.74, 1, q2 || 0.2)
          if (t >= long * (pole ? 0.8 : 0.62) && !knock && peak < high) {
            knock = 0.01
            w.sound("clang")
          }
          if (t >= long) {
            phase = "down"
            t = 0
            tries++
            if (!knock) {
              cleared++
              misses = 0
              w.shout(metres(high))
              w.sound("roar")
              cheer(bits, BX, y + high + 0.4, RUN, 24)
              saw(true)
            } else {
              misses++
              w.shout(misses > 2 ? "That’s three" : "Off", true)
              w.sound("gasp")
              saw(false)
            }
          }
        } else if (t > 1.7) {
          if (misses > 2 || tries > 14) {
            phase = "over"
            if (!told) {
              told = true
              const top = high - inch
              w.done({
                score: cleared
                  ? round(pole ? (top - 1.9) * 40 : (top - 1.05) * 130)
                  : 0,
                text:
                  cleared > 5
                    ? "From up there you could see both lakes."
                    : "The bar always wins in the end. That’s the sport.",
                rows: [
                  ["Best", cleared ? metres(top) : "No height"],
                  ["Cleared", String(cleared)],
                  ["Attempts", String(tries)],
                ],
              })
            }
          } else {
            if (!knock) high += inch
            again()
          }
        }
        // --------------------------------------------------------------- drawing
        if (knock) knock = min(1, knock + dt * 2.2)
        bar.at(
          BX + knock * 0.8,
          y + high * (1 - knock * knock * 0.8),
          RUN,
          0,
          knock * 0.7,
          0,
        )
        const u = phase === "up" ? t / long : phase === "run" ? 0 : 1,
          from = pole ? -3 : -1.5,
          X = phase === "run" ? x : mix(from, pole ? 2.6 : 1.8, u),
          soft = pole ? 0.8 : 0.7,
          H =
            phase === "run"
              ? 0
              : phase === "up"
                ? sin(min(1, u * (pole ? 0.62 : 0.8)) * PI) * peak * 0.98 +
                  u * soft * 0.6
                : soft
        s.pose(
          me,
          BX + X,
          y + H + 0.05,
          RUN +
            (pole
              ? 0
              : phase === "run"
                ? sin((x + START) * 0.09) * 1.2 - 0.6
                : 0),
          PI / 2,
          legs_.beat,
          phase === "run" ? min(2, legs_.v / 5) : 0,
          time,
          {
            air: phase === "up" ? 1 : 0,
            // Over backwards for one, and feet first for the other.
            pitch:
              phase === "up"
                ? pole
                  ? -sin(u * PI) * 2.6
                  : -sin(min(1, u * 1.1) * PI) * 1.5 - 0.1
                : phase === "run"
                  ? undefined
                  : -1.4,
            floor: y + 0.05,
            swing:
              phase === "up" && pole
                ? [0, 0, 2.7, 2.7, 0.4, 0.1]
                : phase === "run" && pole
                  ? [0, 0, 0.9, 0.7, sin(legs_.beat), -sin(legs_.beat)]
                  : undefined,
          },
        )
        if (pole) {
          if (phase === "run")
            stick.at(BX + X + 1.2, y + 1.3, RUN + 0.3, PI / 2, -0.12)
          else if (phase === "up" && u < 0.62) {
            const a = mix(0.5, 1.45, u / 0.62)
            stick.at(
              BX - 0.4 - cos(a) * 2.2,
              y + sin(a) * 2.2,
              RUN + 0.3,
              -PI / 2,
              -a + bend * 0.2,
            )
          } else
            stick.at(
              BX - 0.8 - u * 2,
              y + 0.4 + (1 - u) * 2,
              RUN + 1.4,
              PI / 2,
              -0.4,
            )
        }
        crowd(time, phase === "down" && !knock ? 1 : 0.3)
        bits.draw(dt, y)
        const near = phase === "run" && x < -7
        aim(
          f,
          BX + (near ? x - 5.5 : -6.2),
          y + (pole && !near ? 3 : 2.2),
          RUN + (near ? 3.6 : pole ? 7.6 : 5),
          BX + (near ? x + 5 : 0.4),
          y + (near ? 1.1 : max(1.2, high * 0.62)),
          RUN,
          dt ? 0.1 : 1,
        )
        return f
      },
      drop: () => {
        w.engine.empty(null)
        kit.drop()
      },
    }
  }
export const highJumping = climbing(false)
export const vaulting = climbing(true)

// ------------------------------------------------------ a shot, a discus, a javelin
export function throwing(w: Field): Sport {
  const { hands: k } = w,
    s = setup(w, 50),
    { f, bits, kit } = s,
    y = ground(w),
    lv = edge(1),
    me = kit.figure(w.body),
    legs_ = legs(9),
    CX = OVAL.x - 34,
    CZ = OVAL.z - 1,
    crowd = watching(s, y, CX - 8, CZ - 7, 8),
    things = [
      kit.make([
        [0, -0.12, 0, 0.18, 0.24, 0.24, 0x5a5478, 0.2],
        [0, -0.12, 0, 0.24, 0.24, 0.18, 0x5a5478, 0.2],
        [0, -0.16, 0, 0.18, 0.32, 0.18, 0x6a648a, 0.2],
      ]),
      kit.make([
        [0, -0.03, 0, 0.34, 0.06, 0.34, 0xffd04a, 0.4],
        [0, -0.04, 0, 0.2, 0.09, 0.2, 0xc5203a, 0.4],
      ]),
      kit.make([
        [0, 0, 0, 0.05, 0.05, 2.3, 0xfff6ec, 0.5],
        [0, 0, 0, 0.07, 0.07, 0.4, 0xc5203a, 0.4],
        [0, 0, 1.2, 0.03, 0.03, 0.3, 0x8f88a0],
      ]),
    ],
    flag = kit.make([
      [0, 0, 0, 0.08, 1.1, 0.08, 0xffd04a, 0.6],
      [0.26, 0.8, 0, 0.5, 0.3, 0.04, 0xc5203a, 0.6],
    ]),
    names = ["Shot put", "Discus", "Javelin"],
    par = [13, 38, 48]
  kit
    .make([
      [0, 0, 0, 2.6, 0.05, 1.9, 0xc8c0d0],
      [0, 0, 0, 1.9, 0.052, 2.6, 0xc8c0d0],
      [1.3, 0.05, 0, 0.14, 0.12, 1.3, 0xffffff, 0.4],
      [-7, 0, 0, 11.4, 0.04, 2.4, 0xb8543c],
      ...[-1, 1].map((q): Bit => [
        cos(0.3) * 34,
        0.02,
        q * sin(0.3) * 34,
        66,
        0.03,
        0.1,
        0xffffff,
        0.4,
        -q * 0.3,
      ]),
      ...[10, 20, 30, 40, 50, 60].flatMap((r) =>
        Array.from({ length: 7 }, (_, i): Bit => {
          const a = ((i - 3) / 3.5) * 0.3
          return [
            cos(a) * r,
            0.02,
            sin(a) * r,
            0.12,
            0.03,
            (r * 0.62) / 7,
            0xffffff,
            0.35,
            -a,
          ]
        }),
      ),
    ])
    .at(CX, y, CZ)
  flag.show(false)
  clear(w)
  let n = 0,
    phase: "wind" | "angle" | "fly" | "land" | "over" = "wind",
    t = 0,
    power = 0,
    spin = 0,
    va = 0,
    x = 0,
    h = 0,
    z = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    tilt = 0,
    told = false
  const best = [0, 0, 0],
    kind = () => floor(n / 2),
    fresh = () => {
      phase = "wind"
      t = power = spin = va = 0
      x = kind() === 2 ? -12 : 0
      h = z = 0
      legs_.stop()
      if (n % 2 === 0) {
        w.shout(names[kind()])
        flag.show(false)
      }
      things.forEach((p, i) => p.show(i === kind()))
    }
  fresh()
  return {
    frame(dt, time) {
      t += dt
      const i = kind()
      f.main = i === 0 ? "Push" : "Right"
      f.second = i === 0 ? "" : "Throw"
      f.big = best[i] ? metres(best[i]) : ""
      f.small = `${names[i]}, throw ${(n % 2) + 1} of 2`
      f.bar = -1
      cue(0)
      const go = (ang: number, off: number) => {
        const v =
          [13.4, 24, 27][i] * mix(0.5, 1, power) * mix(0.94, 1.02, 1 - lv * 0.3)
        tilt = ang
        vx = cos(ang) * cos(off) * v
        vy = sin(ang) * v
        vz = sin(off) * v
        h = i === 0 ? 2 : 1.8
        phase = "fly"
        t = 0
        w.sound("toss")
      }
      if (phase === "wind") {
        if (i === 0) {
          // Hold it, and let it go at the top.
          const q = (t * mix(0.75, 1.25, lv)) % 2,
            v = q < 1 ? q : 2 - q
          f.bar = v
          f.lo = 0.84
          f.hi = 1
          cue(v > 0.93 ? 2 : 0)
          if (k.hits) {
            power = v > 0.84 ? 1 : v
            phase = "angle"
            t = 0
            w.sound("tap")
          }
        } else {
          const q = legs_.step(dt, !!k.hitsL, !!k.hits, i === 1 ? 0.25 : 0.36)
          if (q >= 0) w.sound(q === 1 ? "step" : "thud")
          legs_.show(f)
          power = clamp(legs_.v / 7.4)
          if (i === 1) {
            // Round and round, and out when it's pointing the right way.
            spin += legs_.v * 0.92 * dt
            const off = ((((spin + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
            f.small =
              power > 0.8 ? "Let go as you face the field" : "Build it up"
            cue(power > 0.86 && abs(off + 0.05) < 0.12 ? 1 : 0)
            if (k.hits2 && t > 0.6) {
              va = off
              go(0.62, off * 0.8)
            } else if (t > 16) go(0.3, off)
          } else {
            x += legs_.v * dt
            const gap = -x
            f.small =
              gap > 2.4 ? "Build it up" : gap > 0 ? "Now!" : "Over the line"
            cue(gap < 1.5 ? 1 : 0)
            if (k.hits2 && gap < 7) {
              phase = "angle"
              t = 0
              va = gap
              w.sound("tap")
            } else if (gap < -0.4 || t > 22) {
              va = -1
              go(0.4, 0)
            }
          }
        }
      } else if (phase === "angle") {
        // How high. Just under half way up is best.
        const q = (t * 1.5) % 2,
          v = q < 1 ? q : 2 - q,
          c = i === 0 ? 0.56 : 0.5
        f.bar = v
        f.lo = c - 0.1
        f.hi = c + 0.1
        f.second = f.main = "Release"
        cue(abs(v - c) < 0.05 ? (i === 0 ? 2 : 1) : 0)
        if (((i === 0 ? k.hits : k.hits2) && t > 0.08) || t > 3)
          go(v * 1.42, any(-0.05, 0.05))
      } else if (phase === "fly") {
        const drag = i === 0 ? 0 : i === 1 ? 0.0011 : 0.0009,
          v = hypot(vx, vy, vz),
          // The disc and the spear sit on the air a little.
          lift = i ? 2.1 * clamp(v / 26) * clamp(1 - abs(tilt - 0.62)) : 0
        vx -= vx * v * drag * dt
        vz += (twisted("wind") ? sin(time) * 2 : 0) * dt
        vy += (-9.8 + lift - vy * v * drag) * dt
        x += vx * dt
        h += vy * dt
        z += vz * dt
        f.big = metres(max(0, hypot(x, z)))
        if (h <= 0.05) {
          phase = "land"
          t = 0
          h = 0.05
          const far = hypot(x, z),
            foul = abs(Math.atan2(z, x)) > 0.3 || (i === 2 && va < 0)
          if (!foul && far > best[i]) {
            best[i] = far
            flag.show(true)
            flag.at(CX + x, y, CZ + z)
          }
          saw(!foul && far > par[i] * 0.85)
          w.shout(
            foul
              ? i === 2 && va < 0
                ? "Foul. Over the line"
                : "Out of the sector"
              : metres(far),
            foul,
          )
          w.sound(foul ? "gasp" : far > par[i] ? "roar" : "thud")
          for (let q = 0; q < 14; q++)
            bits.add(
              CX + x,
              y + 0.1,
              CZ + z,
              any(-2, 2),
              any(1, 4),
              any(-2, 2),
              0x8a6a48,
              0.13,
              0.8,
            )
        }
      } else if (t > 2) {
        if (++n < 6) fresh()
        else if (!told) {
          told = true
          phase = "over"
          n = 5
          w.done({
            score: round(best.reduce((a, v, j) => a + (v / par[j]) * 60, 0)),
            text:
              best[2] > 50
                ? "The soccer team has moved its practice."
                : "Nobody was standing there. We checked.",
            rows: names.map((v, j) => [
              v,
              best[j] ? metres(best[j]) : "No mark",
            ]),
          })
        } else n = 5
      }
      // ----------------------------------------------------------------- drawing
      const i2 = kind(),
        held = phase === "wind" || phase === "angle",
        mx = i2 === 2 ? min(0, held ? x : max(-0.6, -va)) : 0,
        yaw = i2 === 1 ? PI / 2 + (held ? -spin : 0) : PI / 2,
        arm = held ? (phase === "angle" ? 0.9 : 0.6) : clamp(1 + t * 4, 1, 2)
      s.pose(
        me,
        CX + mx,
        y + 0.06,
        CZ,
        yaw,
        legs_.beat,
        i2 === 2 && held
          ? min(2, legs_.v / 5)
          : i2 === 1 && held
            ? min(1, legs_.v / 6)
            : 0,
        time,
        {
          arm: held || t < 0.5 ? arm : 0,
          duck: i2 === 0 && phase === "wind" ? 0.7 : 0,
          wave: phase === "land" ? 1 : 0,
        },
      )
      if (held) {
        const a = i2 === 1 ? yaw - PI / 2 : yaw,
          r = i2 === 1 ? 0.95 : 0.3
        things[i2].at(
          CX + mx + sin(a) * r * (i2 === 1 ? 1 : 0),
          y + (i2 === 2 ? 2.05 : 1.6),
          CZ + cos(a) * r + (i2 === 1 ? 0 : 0.36),
          PI / 2,
          i2 === 2 ? -0.3 : 0,
        )
      } else
        things[i2].at(
          CX + x,
          y + h,
          CZ + z,
          i2 === 1 ? time * 14 : PI / 2 - Math.atan2(vz, vx),
          i2 === 2 ? -Math.atan2(vy, hypot(vx, vz)) : 0,
        )
      crowd(time, phase === "land" ? 0.9 : 0.25)
      bits.draw(dt, y)
      if (held)
        aim(
          f,
          CX + mx - 5.6,
          y + 2.7,
          CZ + 3,
          CX + mx + 6,
          y + 1.5,
          CZ - 0.8,
          dt ? 0.14 : 1,
        )
      else
        aim(
          f,
          CX + x - 9,
          y + max(2.4, h + 1.6),
          CZ + z * 0.6 + 4,
          CX + x + 3,
          y + max(0.6, h * 0.8),
          CZ + z,
          dt ? 0.12 : 1,
        )
      return f
    },
    drop: () => {
      w.engine.empty(null)
      kit.drop()
    },
  }
}
void probe
