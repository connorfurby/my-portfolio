import { edge, saw, twisted } from "./ladder"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  bob,
  cheer,
  clamp,
  clock,
  dust,
  ease,
  fit,
  frame,
  mix,
  posed,
  round,
  stride,
  wild,
  wrap,
  type Field,
  type P2,
  type Sport,
} from "./play"
import type { Bit } from "./engine"
import { LIFT } from "./ground"
import { COURTS } from "./west"

// Pickup on the courts by Kronshage: a warm-up, then somebody to beat, then five
// racks from behind the arc. Measured from the hoop: across to the right as the
// shooter sees it, and out from under the rim.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, sqrt } = Math
const [OX, OZ] = COURTS.filter((c) => c[3])[1],
  OH = OZ + 11.7
export const HOOP: P2 = [OX, OH]
export const CHECK: P2 = [OX, OH - 9]
// How wide the ring and the ball are, and how the world is stretched upward.
const RR = 0.33,
  R = 0.17,
  G = 9.8,
  ARC = 6.6,
  // How long the jump winds up, and where in it is the top.
  RISE = 0.62,
  TOP = 0.74
export const WARM = 16,
  PLAY = 62,
  RACKS = 26
const spots: P2[] = [
  [5.3, 2.4],
  [4, 5.3],
  [0, 6.9],
  [-4, 5.3],
  [-5.3, 2.4],
]
const hoop: Bit[] = [
  // Something dark in the middle, so the painted plate reads as a hole.
  [0, -0.06, 0, 0.5, 0.13, 0.5, 0x3a2438],
  ...Array.from({ length: 14 }, (_, i): Bit => {
    const a = (i / 14) * PI * 2
    return [
      cos(a) * RR,
      -0.03,
      sin(a) * RR,
      0.15,
      0.07,
      0.07,
      0xff6a2a,
      0.8,
      a + PI / 2,
    ]
  }),
]
export function pickup(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(48),
    // Outside by Kronshage, or under the lights at the Kohl Center.
    CX = w.at?.[0] ?? w.spot?.[0] ?? OX,
    HZ = w.at?.[2] ?? w.spot?.[1] ?? OH,
    CZ = HZ - 11.7,
    // The hoop is hung from the height of the middle of the court.
    rim = w.at ? w.at[1] + 4.14 : e.height(CX, CZ) + 3.3 * LIFT,
    gy = w.at?.[1] ?? g.low(CX, HZ - 4) ?? rim - 3.65,
    up = rim - gy,
    X = (u: number) => CX - u,
    Z = (d: number) => HZ - d
  f.room = !!w.at
  // This court and no other: the games either side go on.
  e.empty([CX - 6.7, CX + 6.7, CZ - 14, CZ + 14])
  const ball = kit.make(round(R, 0xe8803a, 0x4a2a30)),
    ring = kit.make(hoop),
    strings = kit.swarm(70),
    bits = kit.keep(dust(e, 90, 80)),
    me = kit.figure(w.body),
    him = kit.figure(
      person({
        ...outfit(12),
        coat: 0x2f74c0,
        trim: 0xfff6ec,
        pants: 0x2f74c0,
        hat: undefined,
        pack: undefined,
        scarf: undefined,
      }),
    ),
    crowd = [21, 34, 47, 58, 66].map((s) => kit.figure(person(outfit(s))))
  ring.at(X(0), rim, Z(0))
  const p = posed(0.92)
  let phase: "warm" | "play" | "racks" | "over" = "warm",
    left = WARM,
    score = 0,
    streak = 0,
    longest = 0,
    makes = 0,
    shots = 0,
    // The player.
    u = 0,
    d = 7,
    vu = 0,
    vd = 0,
    yaw = 0,
    beat = 0,
    jump = -1,
    dash = 0,
    cool = 0,
    dir = 1,
    still = 0,
    // The ball: held, in the air, or loose.
    has: "me" | "him" | "air" = "me",
    bu = 0,
    bh = 1,
    bd = 0,
    bvu = 0,
    bvh = 0,
    bvd = 0,
    live = false,
    worth = 2,
    wait = 0,
    through = 0,
    loose = 0,
    spin = 0,
    // Whoever is guarding.
    hu = 0,
    hd = 4,
    hvu = 0,
    hvd = 0,
    hjump = -1,
    think = 0,
    tu = 0,
    td = 0,
    hbeat = 0,
    sees = 0,
    rack = 0,
    shot = 0,
    // How the last one was let go, for the bar.
    shown = 0,
    was = 0
  const hard = () =>
    phase === "play" ? (1 - left / PLAY) * (0.8 - edge(0.2)) + edge(1.15) : 0
  // How far off still counts as perfect.
  const good = (off: number) =>
    Math.sign(off) *
    max(0, abs(off) - (twisted("small") ? 0.012 : 0.035 - edge(0.015)))
  function check(text?: string) {
    has = "me"
    live = false
    u = any(-2, 2)
    d = 8.2
    vu = vd = 0
    jump = hjump = -1
    hu = u * 0.6
    hd = 5.4
    hvu = hvd = 0
    still = 0
    if (text) w.shout(text, true)
  }
  const gold = () => phase === "racks" && shot % 3 === 2
  function shoot(at: number) {
    const far = hypot(u, d),
      off = good(at - TOP),
      // Somebody's hand in the way, if it is up and in front.
      gap = hypot(u - hu, d - hd),
      front = gap > 0.01 ? ((u - hu) * u + (d - hd) * d) / (gap * far) : 0,
      up_ = hjump >= 0 ? sin(clamp(hjump / 0.62) * PI) : 0,
      contest =
        phase === "play" && front > 0.2
          ? clamp((2.3 - gap) / 1.7) * (0.45 + 0.55 * up_)
          : 0,
      going = clamp(hypot(vu, vd) / 6)
    shots++
    shown = 1.1
    was = at
    worth = far > ARC ? 3 : 2
    if (phase === "racks") worth = gold() ? 6 : 3
    if (phase === "play" && gap < 1.05 && front > 0.5 && up_ > 0.62) {
      // Got a hand to it.
      const l = max(0.1, gap)
      launch(((u - hu) / l) * 3, 2.4, ((d - hd) / l) * 3)
      streak = 0
      w.sound("thud")
      w.shout("Blocked", true)
      loose = 0
      return
    }
    // Close in there is less to get wrong.
    const ease_ = clamp((far + 1.5) / 8, 0.25, 1),
      long =
        1 +
        off * (phase === "racks" ? 0.8 : 0.62) * ease_ +
        wild() * (contest * 0.09 + going * 0.022) * ease_,
      side = wild() * (contest * 0.5 + going * 0.1 + abs(off) * 0.4) * ease_,
      h0 = 2.8 + jumpUp(),
      // Steeper from close in.
      a = mix(1.16, 0.93, clamp(far / 6)),
      run = far * long,
      dh = up - h0,
      v2 = (G * run * run) / (2 * cos(a) ** 2 * (run * Math.tan(a) - dh)),
      v = sqrt(max(4, v2)),
      cu = -u / far,
      cd = -d / far,
      sideways = side / max(0.35, run / (v * cos(a)))
    bh = h0
    launch(
      cu * v * cos(a) + cd * sideways,
      v * sin(a),
      cd * v * cos(a) - cu * sideways,
    )
    live = true
    w.sound("toss")
  }
  function launch(a: number, b: number, c: number) {
    has = "air"
    bu = u
    bd = d
    bvu = a
    bvh = b
    bvd = c
    live = false
    through = 0
    loose = 0
    wait = 0
  }
  const jumpUp = () =>
    jump >= 0 ? sin(clamp(jump / RISE / 1.35) * PI) * 0.62 : 0
  function made() {
    makes++
    streak++
    saw(true)
    longest = max(longest, streak)
    const more = min(phase === "racks" ? 3 : 5, max(0, streak - 2)),
      got = worth + more
    score += got
    live = false
    through = 0.6
    w.sound("swish")
    if (streak > 2) w.sound("roar")
    else w.sound("coin")
    w.shout(
      (abs(was - TOP) < 0.036
        ? "Swish"
        : worth === 6
          ? "Money"
          : worth === 3
            ? "Three"
            : "Good") +
        ` +${got}` +
        (streak > 2 && phase !== "racks" ? `, ${streak} straight` : ""),
    )
    if (streak > 2 || worth === 6) cheer(bits, X(0), rim, Z(0.6), 22)
  }
  // Rim, board and floor, in small steps.
  function bounce(dt: number) {
    const wasH = bh
    bvh -= G * dt
    bu += bvu * dt
    bh += bvh * dt
    bd += bvd * dt
    // The board: nine tenths either side, and a hand's width behind the ring.
    if (
      bd < -0.45 + R &&
      bd > -0.8 &&
      bvd < 0 &&
      abs(bu) < 0.95 + R &&
      bh > up - 0.3 &&
      bh < up + 1.4
    ) {
      bd = -0.45 + R
      bvd *= -0.62
      w.sound("thump")
    }
    // The ring: the nearest point on it, and away from there.
    const l = hypot(bu, bd)
    if (l > 0.001 && abs(bh - up) < 0.3) {
      const nu = bu / l,
        nd = bd / l,
        a = l - RR,
        b = bh - up,
        far = hypot(a, b)
      if (far < R + 0.02 && far > 0.0001) {
        const ax = (a / far) * nu,
          ay = b / far,
          az = (a / far) * nd,
          into = bvu * ax + bvh * ay + bvd * az
        if (into < 0) {
          bvu -= 1.5 * into * ax
          bvh -= 1.5 * into * ay
          bvd -= 1.5 * into * az
          if (into < -1) w.sound("bulbs")
        }
        const out = R + 0.021 - far
        bu += ax * out
        bh += ay * out
        bd += az * out
      }
    }
    if (live && wasH >= up - 0.05 && bh < up - 0.05 && hypot(bu, bd) < RR)
      made()
    if (through > 0) {
      // The net takes the speed off it.
      bvu *= exp(-dt * 7)
      bvd *= exp(-dt * 7)
      bvh = max(bvh, -4)
    }
    if (bh < R) {
      bh = R
      if (bvh < -1.2) w.sound("step")
      bvh = abs(bvh) * 0.66
      bvu *= 0.8
      bvd *= 0.8
      if (live) {
        live = false
        streak = 0
      }
    }
    if (abs(bu) > 6.3) {
      bu = 6.3 * Math.sign(bu)
      bvu *= -0.5
    }
    if (bd < -1.6 || bd > 13) {
      bd = clamp(bd, -1.6, 13)
      bvd *= -0.5
    }
  }
  function guard(dt: number) {
    const h = hard(),
      pace = mix(3.3, 5.5, h),
      room = mix(1.75, 1, h),
      late = mix(0.3, 0.12, h)
    think -= dt
    if (think < 0) {
      think = late
      if (has === "air") {
        // After it, if it is anybody's.
        tu = bu
        td = max(0.4, bd)
      } else {
        const l = max(0.4, hypot(u, d)),
          q = max(0, l - room) / l
        tu = u * q
        td = d * q
      }
    }
    const du = tu - hu,
      dd = td - hd,
      l = hypot(du, dd),
      want = min(pace * (has === "air" ? 0.6 : 1), l * 5),
      j = 1 - exp(-dt * mix(5, 9, h))
    if (l > 0.02) {
      hvu += ((du / l) * want - hvu) * j
      hvd += ((dd / l) * want - hvd) * j
    }
    if (hjump < 0) {
      hu += hvu * dt
      hd += hvd * dt
    }
    hbeat += hypot(hvu, hvd) * dt * 2
    // Goes up a moment after the shooter does.
    if (jump >= 0 && has === "me") {
      sees += dt
      if (hjump < 0 && sees > mix(0.34, 0.16, h) && hypot(u - hu, d - hd) < 2.4)
        hjump = 0
    } else sees = 0
    if (hjump >= 0) {
      hjump += dt
      if (hjump > 0.75) hjump = -1
    }
    // Nobody goes through anybody.
    const gu = u - hu,
      gd = d - hd,
      gap = hypot(gu, gd)
    if (gap < 0.72 && gap > 0.01) {
      const push = 0.72 - gap
      u += (gu / gap) * push * 0.6
      d += (gd / gap) * push * 0.6
      hu -= (gu / gap) * push * 0.4
      hd -= (gd / gap) * push * 0.4
    }
    // Standing around in front of him is asking for it.
    if (has === "me" && jump < 0) {
      still = gap < 1.15 && dash <= 0 ? still + dt : max(0, still - dt * 2)
      if (still > mix(1.7, 0.8, h)) {
        still = 0
        streak = 0
        has = "him"
        wait = 0.9
        w.sound("grab")
        w.shout("Picked your pocket", true)
        saw(false)
      }
    }
  }
  const next = () => {
    if (phase === "warm") {
      phase = "play"
      left = PLAY
      if (has === "me" && jump < 0) check()
      hu = 0
      hd = 5
      w.shout("Here he comes")
      w.sound("whistle")
    } else if (phase === "play") {
      phase = "racks"
      left = twisted("quick") ? RACKS * 0.78 : RACKS - edge(4)
      rack = shot = 0
      has = "me"
      jump = -1
      live = false
      streak = 0
      ;[u, d] = spots[0]
      w.shout("Five racks. Gold counts double")
      w.sound("horn")
    } else {
      phase = "over"
      w.sound("horn")
      w.done({
        score,
        text:
          score > 90
            ? "Somebody from the Kohl Center would like a word."
            : score > 55
              ? "They’re picking you first tomorrow."
              : score > 25
                ? "You held the court. Next."
                : "The rim is fine. We checked.",
        rows: [
          ["Made", `${makes} of ${shots}`],
          ["Best streak", String(longest)],
        ],
      })
    }
  }
  w.shout("Warm up")
  let heading = 0
  return {
    frame(dt, time) {
      if (phase !== "over") left -= dt
      // Whatever is in the air when the clock runs out still counts.
      if (left <= 0 && phase !== "over" && !(live && has === "air") && jump < 0)
        next()
      cool -= dt
      shown -= dt
      const far = hypot(u, d),
        // The way to the hoop, held steady close in.
        to = atan2(-u, d),
        firm = clamp((far - 1) / 3)
      heading = ease(heading, to * firm, 4, dt)
      if (phase !== "over") {
        const s = sin(heading),
          c = cos(heading)
        if (phase === "racks") {
          vu = vd = 0
          const [su, sd] = spots[min(4, rack)]
          u = ease(u, su, 9, dt)
          d = ease(d, sd, 9, dt)
        } else {
          let ax = k.x,
            ay = k.y
          const l = hypot(ax, ay)
          if (l > 1) {
            ax /= l
            ay /= l
          }
          if (k.hits2 && cool < 0 && jump < 0 && has === "me") {
            // A quick step the way they are leaning, or back if they aren't.
            dash = 0.2
            cool = 1.1
            dir = l > 0.25 ? atan2(ax, ay) : PI
            still = 0
            w.sound("skid")
            // Anybody going the other way takes a moment to turn round.
            think = mix(0.5, 0.26, hard())
          }
          let gx = ax * 4.9,
            gy_ = ay * 4.9
          if (dash > 0) {
            dash -= dt
            gx = sin(dir) * 9.5
            gy_ = cos(dir) * 9.5
          }
          const j = 1 - exp(-dt * (dash > 0 ? 30 : 10)),
            on = jump >= 0 ? 0.25 : 1
          vu += ((gx * c + gy_ * s) * on - vu) * j
          vd += ((gx * s - gy_ * c) * on - vd) * j
          u = clamp(u + vu * dt, -6.1, 6.1)
          d = clamp(d + vd * dt, 0.75, 12)
        }
        beat += hypot(vu, vd) * dt * 2.1
        if (has === "me") {
          if (jump < 0 && k.hits && (phase === "racks" ? shot < 15 : true)) {
            jump = 0
            still = 0
          } else if (jump >= 0) {
            jump += dt
            const at = jump / RISE
            if (k.lets || !k.main || at > 1.08) shoot(min(at, 1.08))
          }
        } else if (jump >= 0) {
          jump += dt
          if (jump > RISE * 1.35) jump = -1
        }
        if (phase === "play") guard(dt)
      }
      if (has === "air") {
        for (let i = 0; i < 8; i++) bounce(dt / 8)
        spin += dt * 7
        if (!live) loose += dt
        if (through > 0) through -= dt
        if (phase === "racks") {
          if (!live) wait += dt
          // The next ball is off the rack before the last one is down.
          if (loose > 0.12 || (live && bh < up - 0.6 && bvh < 0)) {
            live = false
            shot++
            if (shot % 3 === 0) rack++
            if (shot >= 15) {
              left = 0
              has = "him"
            } else has = "me"
            jump = -1
          }
        } else if (!live && jump < 0) {
          const mine = hypot(bu - u, bd - d)
          if (bh < 2.9 && mine < 1.05 && loose > 0.25) {
            has = "me"
            still = 0
            w.sound("grab")
          } else if (
            phase === "play" &&
            bh < 2.7 &&
            loose > 0.35 &&
            hypot(bu - hu, bd - hd) < 0.75
          ) {
            has = "him"
            wait = 0.9
            w.sound("grab")
            w.shout("His board", true)
            streak = 0
          } else if (loose > 5) check()
        }
      }
      if (has === "him" && phase !== "racks") {
        wait -= dt
        if (wait < 0) check()
      }
      // ------------------------------------------------------------- drawing
      yaw +=
        wrap(
          (has === "me" || jump >= 0 ? atan2(u, d) : atan2(vu * -1, -vd)) - yaw,
        ) * min(1, dt * 12)
      const pace = hypot(vu, vd) / 3.4,
        hop = jumpUp(),
        dribble = abs(sin(beat * 0.9 + time * 4.5))
      stride(p, beat, jump >= 0 ? 0 : pace, time)
      p.x = X(u)
      p.y = gy + hop + bob(beat, pace)
      p.z = Z(d)
      p.yaw = yaw
      p.floor = gy
      if (jump >= 0) {
        const q = clamp(jump / RISE)
        p.swing[2] = has === "me" ? mix(1, 2.7, q) : 2.5
        p.swing[3] = has === "me" ? mix(1, 2.4, q) : 1.2
        p.pitch = 0
      } else if (has === "me") p.swing[2] = 0.5 + dribble * 0.35
      if (phase === "over" && time % 2 < 1.4) p.swing[2] = p.swing[3] = 2.8
      me.pose(p)
      him.show(phase === "play")
      if (phase === "play") {
        const hp = hypot(hvu, hvd) / 3.4,
          hh = hjump >= 0 ? sin(clamp(hjump / 0.62) * PI) * 0.6 : 0
        stride(p, hbeat, hjump >= 0 ? 0 : hp, time + 2)
        p.x = X(hu)
        p.y = gy + hh + bob(hbeat, hp)
        p.z = Z(hd)
        p.yaw = atan2(-(u - hu), -(d - hd))
        p.floor = gy
        p.swing[2] = p.swing[3] = hjump >= 0 ? 2.9 : has === "him" ? 1.2 : 0.9
        p.side[2] = hjump >= 0 ? -0.1 : -0.8
        p.side[3] = hjump >= 0 ? 0.1 : 0.8
        him.pose(p)
      }
      crowd.forEach((m, i) => {
        const joy = streak > 2 || phase === "over"
        stride(p, 0, 0, time + i * 1.7)
        p.x = X([-5.6, -4, 3.4, 4.7, 6][i])
        p.z = Z(-2.3 - (i % 2) * 0.5)
        p.y = gy + (joy ? abs(sin(time * 8 + i)) * 0.3 : 0)
        p.yaw = PI
        p.floor = gy
        if (joy) p.swing[2] = 2.8
        m.pose(p)
      })
      if (has === "me") {
        // In the hand, on the floor, or over the head.
        const side = jump >= 0 ? 0.08 : 0.52,
          on = jump >= 0 ? 0.36 : 0.36
        bu = u + cos(yaw) * side - sin(yaw) * on
        bd = d - sin(yaw) * side - cos(yaw) * on
        ball.at(
          X(bu),
          gy +
            (jump >= 0
              ? hop + mix(1.35, 2.85, clamp(jump / RISE))
              : R + dribble * 0.9),
          Z(bd),
          0,
          beat,
        )
      } else if (has === "him") ball.at(X(hu), gy + 1.45, Z(hd + 0.42))
      else ball.at(X(bu), gy + bh, Z(bd), spin * 0.3, -spin)
      // The strings under the ring.
      let n = 0
      const pull = through > 0 ? sin((through / 0.6) * PI) : 0
      for (let i = 0; i < 10; i++)
        for (let j = 1; j < 7; j++) {
          const a = (i / 10) * PI * 2 + (j % 2) * 0.31,
            r = RR * (1 - j * 0.075) * (1 + pull * 0.24 * (j / 6))
          strings.set(
            n++,
            X(cos(a) * r),
            rim - j * (0.085 + pull * 0.018),
            Z(sin(a) * r),
            0.05,
            0xfff6ec,
            0.5,
          )
        }
      strings.draw(n)
      bits.draw(dt, gy + 0.03, (put) => {
        // The arc, since nobody painted one.
        if (phase === "over") return
        for (let i = 0; i <= 34; i++) {
          const a = mix(-0.98, 0.98, i / 34),
            q = sin(a) * ARC,
            r = cos(a) * ARC
          if (abs(q) < 5.5) put(X(q), gy + 0.03, Z(r), 0.1, 0xffd04a, 0.6)
        }
        if (phase === "racks")
          for (let i = shot % 3; i < 3 && shot < 15; i++)
            put(
              X(u + (u > 0 ? -0.95 : 0.95)),
              gy + 1.2,
              Z(d + 0.4 + (i - 1) * 0.4),
              0.32,
              i === 2 ? 0xffd04a : 0xe8803a,
              0.5,
            )
      })
      // Behind the shooter, looking at the ring.
      const tall = k.aspect < 1,
        back = tall ? 5.4 : 5.6,
        a = heading,
        wide = tall ? min(1.6, fit(1.2, 48, k.aspect) * 0.2) : 0.9,
        eu = u - sin(a) * back + cos(a) * wide * 0.6,
        ed = d + cos(a) * back + sin(a) * wide * 0.6,
        mid = clamp(far / 9, 0.15, 0.6)
      aim(
        f,
        X(eu),
        gy + (tall ? 3.4 : 3.1) + hop * 0.2,
        Z(ed),
        X(u * mid * 0.7),
        gy + mix(2.9, 2.2, mid) + (has === "air" && live ? 0.4 : 0),
        Z(d * mid * 0.6),
        1 - exp(-dt * 9),
      )
      f.big = String(score)
      f.small =
        phase === "over"
          ? "Final"
          : phase === "racks"
            ? `Rack ${min(5, rack + 1)} of 5 · ${clock(left + 0.99)}`
            : `${phase === "warm" ? "Warm-up" : "One on one"} · ${clock(left + 0.99)}`
      f.bar =
        jump >= 0 && has === "me"
          ? min(1, jump / RISE / 1.1)
          : shown > 0
            ? was / 1.1
            : -1
      f.lo = (TOP - 0.05) / 1.1
      f.hi = (TOP + 0.05) / 1.1
      f.main = phase === "over" ? "" : has === "me" ? "Shoot" : "Get it"
      f.second = phase === "warm" || phase === "play" ? "Step" : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
