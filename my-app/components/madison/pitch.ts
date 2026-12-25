import { edge, saw, twisted } from "./ladder"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  bob,
  cheer,
  clamp,
  dust,
  ease,
  fit,
  frame,
  mix,
  posed,
  round,
  stride,
  wild,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { TURF } from "./west"

// Spot kicks at the Near West Fields. Everything is measured from the middle of
// the goal: across to the right as the kicker sees it, up, and out from the
// line. The keeper remembers where people like to put them.
const { sin, cos, abs, min, max, PI, hypot, floor, atan2, exp } = Math
const GX = -2646 - 43.4,
  GZ = (TURF.z0 + TURF.z1) / 2 + 1
export const SPOT: P2 = [GX + 19, GZ + 9]
export const GOAL: P2 = [GX, GZ]
const HALF = 3.6,
  BAR = 3.3,
  R = 0.2,
  // How hard the ball can be hit, gently and with everything.
  SOFT = 13,
  HARD = 20,
  LO = 0.6,
  HI = 0.82,
  // Which way the keeper reads the game: six parts of the goal.
  COL = 3
export type Ball = {
  u: number
  h: number
  d: number
  vu: number
  vh: number
  vd: number
}
const speedOf = (power: number) => SOFT + power * HARD
// One small step of a ball through the air. It bends the way it is spinning.
export function fly(b: Ball, curl: number, dt: number) {
  const v = hypot(b.vu, b.vh, b.vd),
    drag = 0.011 * v * dt
  b.vu += (curl * v * 0.42 - b.vu * 0.011 * v) * dt
  b.vh += (-9.8 - b.vh * 0.011 * v) * dt
  b.vd -= b.vd * drag
  b.u += b.vu * dt
  b.h += b.vh * dt
  b.d += b.vd * dt
}
// Works out how to strike it so that it gets to a point, spin and all.
const trial: Ball = { u: 0, h: 0, d: 0, vu: 0, vh: 0, vd: 0 }
export function strike(
  out: Ball,
  u0: number,
  d0: number,
  tu: number,
  th: number,
  power: number,
  curl: number,
) {
  const v = speedOf(power)
  let au = tu,
    ah = th
  for (let k = 0; k < 6; k++) {
    const du = au - u0,
      dh = ah - R,
      l = hypot(du, dh, d0)
    trial.u = u0
    trial.h = R
    trial.d = d0
    trial.vu = (du / l) * v
    trial.vh = (dh / l) * v
    trial.vd = (-d0 / l) * v
    if (k === 5) break
    let n = 0
    while (trial.d > 0 && n++ < 160) fly(trial, curl, 1 / 60)
    au += tu - trial.u
    ah += th - trial.h
  }
  out.u = u0
  out.h = R
  out.d = d0
  out.vu = trial.vu
  out.vh = trial.vh
  out.vd = trial.vd
}
// What the keeper knows about whoever is kicking.
export function memory() {
  const w = new Float32Array(6)
  let all = 0
  return {
    saw(u: number, h: number) {
      for (let i = 0; i < 6; i++) w[i] *= 0.82
      const c = u < -1.2 ? 0 : u > 1.2 ? 2 : 1
      w[c + (h > 1.6 ? COL : 0)]++
      all = 0
      for (let i = 0; i < 6; i++) all += w[i]
    },
    // The part of the goal he fancies, and how sure he is of it.
    guess(): [number, number, number] {
      let r = Math.random() * (all + 1.2),
        i = 0
      for (; i < 6; i++) if ((r -= w[i] + 0.2) <= 0) break
      i = min(5, i)
      const same = w[i % COL] + w[(i % COL) + COL]
      return [((i % COL) - 1) * 2.7, i < COL ? 0.7 : 2.4, same / (all + 1.2)]
    },
  }
}
// How good the keeper is by now.
export const keeperOf = (n: number) => {
  const k = 1 - exp(-n / 13)
  return {
    react: mix(0.36, 0.13, k),
    pace: mix(4.4, 9.4, k),
    // How often he goes early.
    bold: mix(0.3, 0.62, k),
    sway: mix(0, 0.42, k),
  }
}
const colors = [0x3f8a5a, 0xf0a03a, 0x6a6aa0]
export function spotKicks(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(44),
    gy = g.low(GX + 2, GZ) ?? e.height(GX + 2, GZ) + 0.36,
    X = (d: number) => GX + d,
    Z = (u: number) => GZ - u
  e.empty([GX - 6, GX + 44, GZ - 30, GZ + 30])
  const ball = kit.make(round(R, 0xfff6ec, 0x2a2440)),
    paper = kit.keep(dust(e, 120, 90)),
    net = kit.swarm(620),
    me = kit.figure(w.body),
    his = kit.figure(
      person({
        ...outfit(31),
        coat: 0xffd04a,
        trim: 0x2a2440,
        pants: 0x2a2440,
        hat: undefined,
        pack: undefined,
        scarf: undefined,
      }),
    ),
    wall = [3, 14, 25, 36, 47].map((s, i) =>
      kit.figure(
        person({
          ...outfit(s + 2),
          coat: colors[0],
          trim: 0xfff6ec,
          pants: 0xfff6ec,
          pack: undefined,
          scarf: undefined,
          hat: i % 2 ? undefined : 0x3f8a5a,
        }),
      ),
    ),
    mates = [61, 72, 83, 95].map((s) =>
      kit.figure(person({ ...outfit(s), coat: 0xc5203a, trim: 0xfff6ec })),
    )
  const most = twisted("one") ? 1 : 3,
    p = posed(0.9),
    b: Ball = { u: 0, h: R, d: 11, vu: 0, vh: 0, vd: 0 },
    look: Ball = { ...b },
    mind = memory()
  let phase: "aim" | "power" | "run" | "fly" | "after" | "over" = "aim",
    t = 0,
    n = 0,
    misses = 0,
    gust = 0,
    score = 0,
    goals = 0,
    run = 0,
    longest = 0,
    // Where the kick is from, and where it is meant to go.
    u0 = 0,
    d0 = 11,
    au = 0,
    ah = 1,
    power = 0,
    curl = 0,
    free = false,
    // How it is struck: hard and flat, bent, or dinked over somebody diving.
    way = 0,
    // Two of them walking across the box.
    traffic = false,
    // The wall: where its middle is, how many, and whether it is up.
    wu = 0,
    wd = 0,
    men = 0,
    leap = 0,
    // The keeper's hands, where he is heading, and when he went.
    ku = 0,
    hu = 0,
    hh = 1.3,
    pu = 0,
    ph = 1,
    early = false,
    sureness = 0,
    dived = false,
    bent = 0,
    best = keeperOf(0),
    hit = 0,
    hitU = 0,
    hitH = 0,
    slow = 1,
    in_ = false,
    past = false,
    said = ""
  const word = (text: string, bad = false) => {
    said = text
    w.shout(text, bad)
  }
  function place() {
    phase = "aim"
    t = 0
    best = keeperOf(n + edge(40))
    // Gusts push it one way or the other once it is on its way.
    gust = twisted("wind") ? any(-0.75, 0.75) : 0
    free = n % 3 === 2
    traffic = n > 3 && n % 3 === 1
    if (free) {
      const far = floor(n / 3)
      d0 = 17 + min(7, far * 1.1) + any(0, 1.5)
      u0 = (far % 2 ? -1 : 1) * any(2, min(9, 4 + far))
      men = min(5, 3 + floor(far / 2))
      // Nine metres off, covering the near post.
      const q = 7.5 / hypot(u0, d0)
      wd = d0 * (1 - q)
      wu = u0 * (1 - q) + Math.sign(u0) * 0.5
    } else {
      d0 = 11
      u0 = 0
      men = traffic ? 2 : 0
      wd = 5.6
      wu = 0
    }
    au = 0
    ah = 1.1
    power = curl = 0
    b.u = u0
    b.h = R
    b.d = d0
    b.vu = b.vh = b.vd = 0
    ku = hu = free ? -Math.sign(u0) * 0.7 : 0
    hh = 1.3
    leap = 0
    dived = past = in_ = false
    early = Math.random() < best.bold
    const [gu, gh, sure] = mind.guess()
    // The surer he is, the more likely he is to go before it is struck.
    if (Math.random() < sure * 0.85) early = true
    sureness = sure
    pu = gu
    ph = gh
    bent = 0
    slow = 1
  }
  function finish() {
    phase = "over"
    t = 0
    w.done({
      score,
      text:
        goals > 17
          ? "The keeper has asked for your autograph, and a transfer."
          : goals > 9
            ? "They’re moving you up from the pickup game."
            : goals > 4
              ? "Solid. The keeper has you figured out, though."
              : "The post says hello.",
      rows: [
        ["Goals", String(goals)],
        ["Best run", String(longest)],
      ],
    })
  }
  function settle(good: boolean, text: string, points = 0) {
    phase = "after"
    t = 0
    past = true
    n++
    saw(good)
    if (good) {
      goals++
      run++
      longest = max(longest, run)
      const more = points + min(10, (run - 1) * 2)
      score += more
      word(`${text} +${more}`)
      w.sound("roar")
      cheer(paper, X(0.4), gy + 1.6, Z(b.u), 46)
      slow = 0.35
    } else {
      run = 0
      misses++
      word(text, true)
      w.sound("gasp")
    }
  }
  // Up and over: a second and a bit in the air, whatever the distance.
  const loft = (tu: number, th: number) => {
    const s = 0.95 + d0 * 0.024
    look.u = u0
    look.h = R
    look.d = d0
    look.vu = (tu - u0) / s
    look.vd = (-d0 / s) * 1.05
    look.vh = (th - R) / s + 4.9 * s + 0.35
  }
  place()
  // The net, as a grid of knots that give when it is hit.
  const string = (time: number) => {
    let i = 0
    // Posts and a bar that can be read from thirty metres.
    for (let a = 0; a <= 22; a++)
      for (const s of [-1, 1])
        net.set(
          i++,
          X(0),
          gy + (a / 22) * BAR,
          Z(s * HALF),
          0.19,
          0xffffff,
          0.75,
        )
    for (let a = 0; a <= 46; a++)
      net.set(
        i++,
        X(0),
        gy + BAR,
        Z(-HALF + (a / 46) * HALF * 2),
        0.19,
        0xffffff,
        0.75,
      )
    const give = max(0, 1 - hit) * (hit > 0 ? 1 : 0)
    for (let a = 0; a <= 24; a++)
      for (let c = 0; c <= 8; c++) {
        const u = -HALF + (a / 24) * HALF * 2,
          h = (c / 8) * BAR,
          far = hypot(u - hitU, h - hitH),
          push = give * exp(-far * 1.3) * cos(hit * 14) * 0.7
        net.set(
          i++,
          X(-1.5 + (h / BAR) * 0.6 - push),
          gy + h,
          Z(u),
          0.055,
          0xfff6ec,
          0.3,
        )
      }
    for (let a = 0; a <= 24; a++)
      for (let c = 1; c < 4; c++)
        net.set(
          i++,
          X(-c * 0.25),
          gy + BAR,
          Z(-HALF + (a / 24) * HALF * 2),
          0.055,
          0xfff6ec,
          0.3,
        )
    for (const s of [-1, 1])
      for (let c = 0; c <= 8; c++)
        for (let a = 1; a < 5; a++)
          net.set(
            i++,
            X(-a * 0.28),
            gy + (c / 8) * BAR,
            Z(s * HALF),
            0.055,
            0xfff6ec,
            0.3,
          )
    net.draw(i)
    return time
  }
  string(0)
  const keep = (dt: number, time: number) => {
    // Leans the way he means to go while the power is being picked.
    if (phase === "power" && early) bent = ease(bent, 1, 3, dt)
    if (phase === "aim") {
      hu = ku + sin(time * 1.7) * 0.22
      hh = 1.25 + abs(sin(time * 3.4)) * 0.12
    }
    const off_ = early && phase === "run" && t > 0.24 - sureness * 0.2
    if (phase === "fly" || phase === "after" || off_) {
      const since = phase === "fly" ? t : 9
      if (!dived && (early || since > best.react)) {
        dived = true
        if (!early) read()
      }
      // Somebody who waited sees more of it as it comes.
      if (dived && !early && phase === "fly") read()
      if (dived) {
        const du = pu - hu,
          dh = ph - hh,
          l = hypot(du, dh),
          go = min(l, best.pace * dt)
        if (l > 0.01) {
          hu += (du / l) * go
          hh += (dh / l) * go
        }
      }
    }
    // Drawn from the hands back to the feet.
    const off = hu - ku,
      over = clamp(abs(off) / 2.4) * 1.36,
      way = off < 0 ? -1 : 1,
      long = 2.25,
      fu = hu - way * sin(over) * long,
      fh = max(0, hh - cos(over) * long),
      set = !dived
    stride(p, 0, 0, time)
    p.x = X(0.5)
    p.y = gy + (set ? 0 : fh)
    p.z = Z(set ? hu + pu * 0.1 * bent : fu)
    p.yaw = PI / 2
    p.roll = set ? -Math.sign(pu) * bent * 0.16 : -way * over
    p.floor = gy
    const reach = set ? 0.7 : 2.9
    p.swing[2] = p.swing[3] = reach
    p.side[2] = set ? -0.5 : -0.12
    p.side[3] = set ? 0.5 : 0.12
    p.swing[4] = set ? 0.15 : 0.3
    p.swing[5] = set ? 0.15 : -0.2
    his.pose(p)
  }
  // Where it looks like going, which isn't where it goes if it is bending.
  const read = () => {
    if (b.vd > -1) return
    const s = max(0, (0.45 - b.d) / b.vd)
    pu = clamp(b.u + b.vu * s * 0.96, -3.7, 3.7)
    ph = clamp(b.h + b.vh * s - 4.9 * s * s, 0.3, 3.2)
  }
  const reached = () => {
    // The hands, and the body behind them.
    if (hypot(b.u - hu, b.h - hh) < 0.56) return true
    const off = hu - ku,
      over = clamp(abs(off) / 2.4) * 1.36,
      way = off < 0 ? -1 : 1
    for (let i = 1; i < 5; i++) {
      const l = i * 0.5
      if (
        hypot(
          b.u - (hu - way * sin(over) * l),
          b.h - max(0.2, hh - cos(over) * l),
        ) < 0.36
      )
        return true
    }
    return false
  }
  function step(dt: number) {
    const was = b.d
    fly(b, past ? 0 : curl + gust, dt)
    if (b.h < R) {
      b.h = R
      b.vh = abs(b.vh) * 0.55
      b.vu *= 0.86
      b.vd *= 0.86
    }
    // The wall.
    if (men && was > wd && b.d <= wd && !past) {
      const at = (b.u - wu) / 0.68 + (men - 1) / 2,
        up = leap > 0 ? sin(clamp(leap / 0.7) * PI) * 0.55 : 0
      if (at > -0.55 && at < men - 0.45 && b.h > up - 0.1 && b.h < 2.3 + up) {
        b.vd *= -0.3
        b.vu = any(-3, 3)
        b.vh = any(1, 4)
        w.sound("thud")
        settle(false, traffic ? "Hit the traffic" : "Into the wall")
      }
    }
    if (!past && was > 0.45 && b.d <= 0.45 && reached()) {
      b.vd = any(5, 9)
      b.vu = (b.u - ku) * any(1.4, 3.2)
      b.vh = any(1, 5)
      w.sound("thud")
      settle(
        false,
        early ? "He knew" : abs(hu - ku) > 1.6 ? "What a save" : "Saved",
      )
    }
    if (!past && was > 0 && b.d <= 0) {
      const post = abs(abs(b.u) - HALF) < R + 0.08 && b.h < BAR + 0.1,
        bar = abs(b.h - BAR) < R + 0.08 && abs(b.u) < HALF
      if (post || bar) {
        w.sound("bulbs")
        // Off the inside of the post is still in.
        if (post && abs(b.u) < HALF - 0.04) {
          b.vu = -Math.sign(b.u) * abs(b.vu + 2)
          score_("In off the post")
        } else {
          b.d = 0.05
          b.vd *= -0.5
          if (bar) b.vh = b.h > BAR ? 4 : -4
          else b.vu *= -0.5
          settle(false, bar ? "Off the bar" : "Off the post")
        }
      } else if (abs(b.u) < HALF && b.h < BAR) score_()
      else
        settle(
          false,
          b.h > BAR && abs(b.u) < HALF + 1
            ? "Over the bar"
            : abs(b.u) < HALF + 0.7
              ? "Just wide"
              : "Wide",
        )
    }
    if (in_) {
      // Caught by the net.
      const back = -1.42 + (b.h / BAR) * 0.55
      if (b.d < back) {
        if (!hit) {
          hit = 0.001
          hitU = b.u
          hitH = b.h
          w.sound("swish")
        }
        b.d = back
        b.vd = 0.7
        b.vu *= 0.2
        b.vh *= 0.2
      }
      b.u = clamp(b.u, -HALF + R, HALF - R)
      b.h = min(b.h, BAR - R)
    } else if (past && b.d < 0 && b.d > -1.6 && abs(b.u) < HALF + 0.3) {
      // Behind the goal, against the outside of the net.
      if (b.h < BAR + 0.2) b.vd = max(b.vd, 0)
    }
  }
  const score_ = (text = "") => {
    in_ = true
    const side = HALF - abs(b.u),
      top = BAR - b.h
    let more = 10,
      what = "Goal"
    if (side < 0.95 && top < 1.05) {
      more += 10
      what = "Top corner"
    } else if (side < 0.95 && b.h < 0.95) {
      more += 5
      what = "Bottom corner"
    } else if (abs(b.u) < 0.7 && abs(hu - ku) > 1) {
      more += 5
      what = "Down the middle. The nerve"
    }
    if (free) more += 10
    settle(true, text || what, more)
  }
  return {
    frame(real, time) {
      const dt = real * slow
      t += dt
      if (hit) {
        hit += real
        string(time)
        if (hit > 1) hit = 0
      }
      if (phase === "aim" || phase === "power") {
        if (phase === "aim") {
          // Anywhere near the goal, and a little outside it.
          au = clamp(au + k.x * dt * 4.2 + k.dx * 9, -4.3, 4.3)
          ah = clamp(ah + k.y * dt * 3.6 - k.dy * 8, 0.25, 4.2)
          if (k.hits2) {
            way = (way + 1) % 3
            w.sound("tick")
          }
          if (k.hits) {
            phase = "power"
            t = 0
            w.sound("tap")
          }
        } else {
          const most = way === 1 ? 1.7 : way === 2 ? 0.25 : 1
          curl = clamp(curl + (k.x * dt * 2.6 + k.dx * 4.5) * most, -most, most)
          const q = (t / 1.05) % 2
          power = q < 1 ? q : 2 - q
          if (k.lets || (!k.main && t > 0.12)) {
            const over = max(0, power - HI) / (1 - HI),
              under = max(0, LO - power) / LO,
              // Hands shake more the longer the run.
              loose = best.sway * 0.35
            phase = "run"
            t = 0
            const tu =
                au +
                sin(time * 1.9) * best.sway * 0.5 +
                wild() * (loose + over * 1.1 + under * 0.25),
              th = max(
                0.12,
                ah +
                  cos(time * 1.4) * best.sway * 0.35 +
                  over * 1.5 +
                  wild() * loose * 0.5 -
                  under * 0.25,
              )
            strike(look, u0, d0, tu, th, way === 1 ? power * 0.8 : power, curl)
            if (way === 2) loft(tu, max(1.1, th))
          }
        }
      }
      if (phase === "run" && t > 0.3) {
        phase = "fly"
        t = 0
        Object.assign(b, look)
        w.sound("toss")
        for (let i = 0; i < 6; i++)
          paper.add(
            X(d0),
            gy + 0.05,
            Z(u0),
            any(0, 2),
            any(1, 3),
            any(-1.5, 1.5),
            0x4a9a5a,
            0.1,
            0.5,
          )
      }
      if (traffic && phase !== "after") wu = sin(time * 1.35) * 2.5
      if (phase === "fly" || phase === "after") {
        for (let i = 0; i < 6; i++) step(dt / 6)
        if (men && !traffic) leap += dt
        if (phase === "fly" && t > 3) settle(false, "Didn’t get there")
      }
      if (phase === "after" && t > 1.15 * slow + 0.45) {
        mind.saw(clamp(au, -3, 3), ah)
        slow = 1
        if (misses >= most) finish()
        else place()
      }
      keep(dt, time)
      ball.at(
        X(b.d),
        gy + b.h,
        Z(b.u),
        phase === "fly" ? t * 9 * (curl || 0.3) : 0,
        phase === "fly" || phase === "after" ? b.d * 2.2 : 0,
      )
      // The kicker: two steps and a swing.
      const go = phase === "run" ? t / 0.3 : phase === "aim" ? 0 : 1,
        q = phase === "power" ? 0 : go,
        from = atan2(-d0, u0)
      stride(p, q * 5, q > 0 && q < 1 ? 1.6 : 0, time)
      const back = mix(1.7, 0.35, q)
      p.x = X(d0 + back)
      p.y = gy + bob(q * 5, q)
      p.z = Z(u0 - mix(1.1, 0.5, q))
      p.yaw = from
      p.floor = gy
      if (phase === "fly" && t < 0.35) {
        p.swing[4] = 1.3 * (1 - t / 0.35)
        p.swing[3] = 0.9
      }
      if (phase === "after" && in_) {
        p.swing[2] = p.swing[3] = 2.8
        p.y += abs(sin(time * 9)) * 0.3
      }
      me.pose(p)
      wall.forEach((m, i) => {
        m.show(i < men)
        if (i >= men) return
        const walk_ = traffic ? cos(time * 1.35) : 0
        const up = leap > 0 ? sin(clamp(leap / 0.7) * PI) * 0.55 : 0
        stride(p, time * 7 + i, abs(walk_) * 0.9, time + i)
        p.x = X(wd)
        p.y = gy + up
        p.z = Z(wu + (i - (men - 1) / 2) * 0.68)
        p.yaw = traffic
          ? walk_ > 0
            ? PI
            : 0
          : PI / 2 - atan2(u0 - wu, d0 - wd)
        p.floor = gy
        p.swing[2] = p.swing[3] = 0.5
        p.side[2] = 0.35
        p.side[3] = -0.35
        m.pose(p)
      })
      mates.forEach((m, i) => {
        const joy = phase === "after" && in_
        stride(p, 0, 0, time + i * 2)
        p.x = X(6 + (i % 2) * 2.2)
        p.y = gy + (joy ? abs(sin(time * 8 + i)) * 0.4 : 0)
        p.z = Z((i < 2 ? -1 : 1) * (7 + (i % 2) * 1.3))
        p.yaw = -PI / 2 + (i < 2 ? -0.35 : 0.35)
        p.floor = gy
        if (joy) p.swing[2] = p.swing[3] = 2.8
        m.pose(p)
      })
      paper.draw(real, gy + 0.03, (put) => {
        if (phase !== "aim" && phase !== "power") return
        // A ring where it is meant to go, and the start of the way there.
        const s = best.sway,
          cu = au + sin(time * 1.9) * s * 0.5,
          ch = ah + cos(time * 1.4) * s * 0.35
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * PI * 2 + time * 0.8
          put(
            X(0.1),
            gy + ch + sin(a) * 0.32,
            Z(cu + cos(a) * 0.32),
            0.1,
            0xffd04a,
            1,
          )
        }
        put(X(0.1), gy + ch, Z(cu), 0.12, 0xffffff, 1)
        strike(look, u0, d0, cu, ch, phase === "power" ? power : 0.7, curl)
        if (way === 2) loft(cu, max(1.1, ch))
        const until = d0 * mix(0.3, 0.72, clamp(n / 14))
        let i = 0
        while (look.d > until && i++ < 60) {
          fly(look, curl, 1 / 60)
          if (i % 2)
            put(
              X(look.d),
              gy + look.h,
              Z(look.u),
              0.07 + 0.05 * (look.d / d0),
              phase === "power" && power > HI ? 0xff5a5a : 0xffffff,
              1,
            )
        }
      })
      // Behind the ball, far enough off to get both posts in.
      const off = fit(HALF + 1.1, 44, k.aspect),
        away = max(d0 + 6.4, min(off, d0 + 13)),
        l = hypot(u0, d0),
        nu = u0 / l,
        nd = d0 / l,
        chase =
          phase === "fly" || phase === "after" ? (d0 - max(0, b.d)) * 0.3 : 0,
        r = away - chase
      aim(
        f,
        X(nd * r + 0),
        gy + 3 + (away - d0) * 0.09,
        Z(nu * r + (k.aspect < 1 ? 0.3 : 0.7)),
        X(0),
        gy + (k.aspect < 1 ? 0.2 : 0.7),
        Z(phase === "aim" || phase === "power" ? au * 0.12 : b.u * 0.25),
        1 - exp(-real * 5),
      )
      f.score = score
      f.big = String(score)
      f.small =
        phase === "over"
          ? said
          : `${free ? `Free kick, ${floor(d0)} m` : traffic ? "Mind the traffic" : "Penalty"} · ${"●".repeat(max(0, most - misses))}${"○".repeat(misses)}`
      f.bar = phase === "power" ? power : -1
      f.lo = LO
      f.hi = HI
      f.main = phase === "aim" ? "Hold" : phase === "power" ? "Let go" : ""
      f.second = phase === "aim" ? ["Drive", "Finesse", "Chip"][way] : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
