import { fromGarage } from "./tuning"
import { edge as rough, saw } from "./ladder"
import type { Free } from "./engine"
import { stance } from "./figures"
import {
  any,
  aside,
  buoy,
  chase,
  clamp,
  clock,
  curve,
  ease,
  facing,
  mix,
  props,
  spray,
  swell,
  wrap,
  type Craft,
  type End,
  type P2,
  type World,
} from "./vessel"
import { board, kicker, skis, slider } from "./hulls"
import { dressed } from "./wardrobe"

// Everything done on the end of a rope. The boat holds its line and its speed.
// The rider swings behind it like a weight on a string, and an edge dug in is
// what moves them from one side to the other.
const { sin, cos, abs, hypot, min, max, PI, floor, round, exp, sqrt, sign } =
  Math
const FOAM = 0xe8f6ff
// Two long straights and two turns, out past the end of the piers.
const LONG = 460,
  R = 75,
  MID: P2 = [-1230, -760]
const round_ = (() => {
  const p: P2[] = []
  for (let i = 0; i <= 8; i++)
    p.push([MID[0] + LONG / 2 - (LONG * i) / 8, MID[1] + R])
  for (let i = 1; i < 6; i++) {
    const a = PI / 2 + (PI * i) / 6
    p.push([MID[0] - LONG / 2 + cos(a) * R, MID[1] + sin(a) * R])
  }
  for (let i = 0; i <= 8; i++)
    p.push([MID[0] - LONG / 2 + (LONG * i) / 8, MID[1] - R])
  for (let i = 1; i < 6; i++) {
    const a = -PI / 2 + (PI * i) / 6
    p.push([MID[0] + LONG / 2 + cos(a) * R, MID[1] + sin(a) * R])
  }
  return p
})()
const words = {
  180: "180",
  360: "360",
  540: "540",
  720: "720",
  900: "900",
} as Record<number, string>
export function towing(w: World, slalom: boolean): Craft {
  const { engine: e } = w,
    // No clock, no end, no buoys: just the boat going round.
    free = w.mode === "free",
    kit = props(e),
    line = curve(round_, 2, true),
    all = line.length,
    spot = (s: number): [number, number, number] => {
      const i = ((floor(s / 2) % all) + all) % all,
        f = s / 2 - floor(s / 2),
        [a, b] = line[i],
        [c, d] = line[(i + 1) % all],
        [u, v] = line[(i + 3) % all]
      return [mix(a, c, f), mix(b, d, f), facing([a, b], [u, v])]
    },
    boat = kit.make(fromGarage("wakeboat")),
    feet = kit.make(slalom ? skis : board(w.ink ?? 0xf9772f)),
    body = e.figure(dressed({ ...w.look, hand: "none" })),
    wet = spray(e, 760),
    eye = chase(5)
  // The slalom course: six buoys, three a side, and a gate at either end. The
  // real one is 259 metres long with its buoys 11.5 metres off the middle.
  const OFF = 11.5,
    lanes: { s: number; u: number; gate?: boolean; got?: number }[] = [],
    marks: ReturnType<typeof kit.make>[] = []
  const half = (all * 2) / 2,
    legs = [LONG / 2 - 129, half + LONG / 2 - 129]
  const lay = () => {
    for (const from of legs) {
      lanes.push({ s: from, u: 0, gate: true })
      for (let i = 0; i < 6; i++)
        lanes.push({ s: from + 27 + i * 41, u: i % 2 ? -OFF : OFF })
      lanes.push({ s: from + 259, u: 0, gate: true })
    }
    lanes.forEach((l) => {
      const [x, z, yaw] = spot(l.s)
      for (const q of l.gate ? [-1.25, 1.25] : [l.u]) {
        const [ax, az] = aside(yaw, q),
          m = kit.make(buoy(l.gate ? 0x3f8a5a : 0xc5203a, 0.8))
        m.at(x + ax, 0, z + az, 0, 0, 0, 0.8)
        marks.push(m)
      }
    })
  }
  // Ramps and rails either side of the boat's line, for the wakeboard.
  const toys: { s: number; u: number; rail: boolean; used: number }[] = []
  if (slalom && !free) lay()
  else if (!slalom)
    for (let i = 0; i < 9; i++) {
      const s = 90 + i * 118,
        u = [8.2, -8, 7.4, -8.6][i % 4],
        rail = i % 3 === 2,
        [x, z, yaw] = spot(s),
        [ax, az] = aside(yaw, u)
      kit.make(rail ? slider : kicker).at(x + ax, 0, z + az, yaw)
      toys.push({ s, u, rail, used: -1 })
    }
  let s = slalom ? 0 : 10,
    speed = 0,
    rope = slalom ? ([18.25, 16, 14.25][floor(rough(2.9))] ?? 14.25) : 17,
    cruise = slalom ? 13.6 + rough(2.4) : 10.6 + rough(1.6),
    // Sideways from straight behind the boat, and how fast.
    u = 0,
    v = 0,
    y = 0,
    vy = 0,
    air = 0,
    spin = 0,
    spinV = 0,
    flip = 0,
    flipV = 0,
    lean = 0,
    // How hard and how long the edge has been dug in.
    load = 0,
    // What there was of that when they left the water.
    load_ = 0,
    pop = 9,
    grab = 0,
    held = "",
    laid = 0,
    grind = 0,
    fall = 0,
    base = 0,
    t = slalom || free ? 0 : 100 - rough(25),
    score = 0,
    chain = 0,
    best = 0,
    next = 0,
    pass = 1,
    misses = 0,
    streak = 0,
    over: End | null = null,
    begun = 0,
    landed = 0,
    at: [number, number, number] = [0, 0, 0]
  const done: Record<string, number> = {},
    wakes: number[][] = []
  const ropes = [18.25, 16, 14.25, 13, 12]
  const crash = (why: string) => {
    if (fall) return
    saw(false)
    fall = 0.001
    chain = 0
    load = grind = 0
    w.sfx("splash")
    w.shout(why)
    for (let i = 0; i < 40; i++)
      wet.add(
        at[0],
        0.4,
        at[2],
        any(-6, 6),
        any(2, 8),
        any(-6, 6),
        FOAM,
        any(0.2, 0.5),
        any(0.4, 1.1),
      )
  }
  const land = () => {
    const turned = spin - base,
      halves = round(turned / PI),
      over_ = round(flip / (PI * 2)),
      offS = abs(turned - halves * PI),
      offF = abs(flip - over_ * PI * 2)
    if (offS > 0.98 - rough(0.4) || offF > 1.1 - rough(0.4))
      return crash(offF > 1.05 ? "Face first" : "Caught an edge")
    const deg = abs(halves) * 180,
      name = [
        over_
          ? (abs(over_) > 1 ? "Double " : "") +
            (over_ > 0 ? "front roll" : "tantrum")
          : "",
        deg ? (words[deg] ?? deg + "") : "",
        laid > 0.4 ? "raley" : grab > 0.35 ? held : "",
      ]
        .filter(Boolean)
        .join(" "),
      tidy = offS < 0.35 && offF < 0.4
    base = spin = halves % 2 ? PI : 0
    flip = 0
    if (!name) {
      if (air > 0.7) score += 20
      return
    }
    // The same trick again is worth less every time.
    const seen = (done[name] = (done[name] ?? 0) + 1),
      pay =
        (abs(over_) * 320 +
          (deg / 180) * 110 +
          min(1.2, grab) * 130 +
          (laid > 0.4 ? 260 : 0)) *
        (tidy ? 1.3 : 0.85) *
        (seen > 2 ? 0.35 : seen > 1 ? 0.7 : 1)
    chain++
    landed++
    saw(true)
    const got = round((pay * (1 + min(5, chain - 1) * 0.2)) / 10) * 10
    score += got
    best = max(best, got)
    w.shout(`${name[0].toUpperCase()}${name.slice(1)} ${got}`)
    w.sfx(tidy ? "found" : "coin")
    if (tidy && chain > 2) w.sfx("roar")
  }
  const finish = (text: string, rows: [string, string][]) => {
    over = { score, text, rows }
    w.sfx("all")
  }
  return {
    at: () => ({ x: at[0], z: at[2], yaw: spot(s)[2] }),
    line: () => line,
    end: () => over,
    frame(dt, now, k): Free {
      begun += dt
      if (!over) t += slalom || free ? dt : -dt
      speed = ease(speed, over ? 6 : fall ? 4 : cruise, fall ? 1.6 : 0.9, dt)
      s += speed * dt
      const [bx, bz, byaw] = spot(s),
        go = !over && !fall && begun > 1.6
      const edge = go ? k.x : 0
      // Turns swing whoever is on the rope to the outside.
      const bend = wrap(spot(s + 8)[2] - byaw) / 8,
        swing = bend * speed * speed * 0.55
      const reach = slalom ? 19.5 : 12,
        pull = slalom ? 29 / rope : 0.72,
        water = air <= 0 && !fall
      if (water) {
        v +=
          (edge * reach -
            u * pull * (speed / cruise) -
            v * (slalom ? 0.55 : 0.42) +
            swing) *
          dt
        // Digging in progressively is what makes a wake worth crossing.
        load =
          edge && sign(edge) === sign(v || edge)
            ? clamp(load + dt * (0.45 + abs(v) * 0.07))
            : max(0, load - dt * 0.9)
      } else if (!fall) v += (-u * pull * 0.35 + edge * 2.2) * dt
      const was = u
      u += v * dt
      const most = rope * 0.94
      if (abs(u) > most) {
        u = sign(u) * most
        v *= 0.4
      }
      const behind = sqrt(max(4, rope * rope - u * u)) + 3.4,
        sr = s - behind,
        [cx, cz, cyaw] = spot(sr),
        [ax, az] = aside(cyaw, u),
        x = cx + ax,
        z = cz + az
      // The wake: a trough down the middle and a wall of water either side.
      const lip = 2.5 + (behind - 14) * 0.05,
        ridge = (q: number) =>
          (slalom ? 0.24 : 0.62) *
          exp(-((abs(q) - lip) ** 2) / 0.55) *
          (speed / cruise),
        floorY = ridge(u) + swell(x, z, now, abs(u) > lip + 1 ? 0.5 : 0.15)
      pop += dt
      if (k.hit(" ") && go) pop = 0
      if (water && go) {
        const crossing =
          sign(abs(was) - lip) !== sign(abs(u) - lip) && abs(v) > 2.4
        if (crossing && pop < 0.32) {
          // Stood up tall right at the top of it.
          vy = 3.1 + load * 3.9 + min(1.4, abs(v) * 0.16)
          air = 0.001
          w.sfx("swish")
          if (load > 0.7) w.shout("Big pop")
        } else if (crossing && abs(v) > 5 && load > 0.6 && !slalom) {
          vy = 2.6 + load
          air = 0.001
        } else if (pop < dt * 1.5 && abs(abs(u) - lip) > 1.5 && !slalom) {
          vy = 3.4
          air = 0.001
        }
        if (air) {
          base = spin
          spinV = flipV = 0
          grab = laid = 0
          load_ = load
          load = 0
        }
      }
      // Ramps and rails go by at the speed of the boat.
      for (const [i, o] of Array.from(toys.entries())) {
        const lap = all * 2,
          d = ((((sr - o.s) % lap) + lap * 1.5) % lap) - lap / 2,
          lapNo = floor((sr - o.s + lap / 2) / lap)
        if (o.used === lapNo || fall) continue
        if (o.rail) {
          if (abs(u - o.u) < 0.9 && abs(d) < 6 && y > 0.3 && vy <= 0) {
            if (!grind) w.sfx("skid")
            grind += dt
            y = 0.62
            vy = 0
            air = max(air, 0.01)
            v *= exp(-dt * 6)
            u = ease(u, o.u, 6, dt)
            score += round(dt * 420)
            if (d > 5.6) {
              vy = 3
              o.used = lapNo
              w.shout("Rail " + round(grind * 420))
              chain++
              grind = 0
              base = spin
            }
          } else if (
            abs(u - o.u) < 0.7 &&
            abs(d + 6) < speed * dt + 0.2 &&
            y < 0.3
          ) {
            o.used = lapNo
            crash("Hit the rail")
          }
        } else if (abs(u - o.u) < 1.6 && d > -3 && d < 2.9 && air <= 0) {
          y = clamp((d + 3) / 5.9) * 1.9
          if (d > 2.4) {
            o.used = lapNo
            air = 0.001
            vy = 6.4 + (pop < 0.4 ? 1.3 : 0)
            base = spin
            grab = laid = load_ = spinV = flipV = 0
            w.sfx("swish")
          }
        }
        void i
      }
      if (air > 0 && !grind) {
        air += dt
        vy -= 9.6 * dt
        y += vy * dt
        spinV = ease(spinV, -edge * 6.6, 6, dt)
        flipV = ease(flipV, (go ? k.y : 0) * 7, 6, dt)
        // Tucked in, everything goes round quicker.
        const tuck = k.down("shift") ? 1.15 : 1
        spin += spinV * dt * tuck
        flip += flipV * dt * tuck
        if (k.down("shift")) {
          // Which grab it is depends on which way they reached for it. Pulled
          // back hard off a big pop, the board goes up behind instead.
          if (!grab)
            held =
              k.y < -0.5
                ? "tail grab"
                : k.y > 0.5
                  ? "nose grab"
                  : k.x < -0.4
                    ? "melon"
                    : k.x > 0.4
                      ? "stalefish"
                      : "indy"
          grab += dt
          if (load_ > 0.55 && abs(flip) < 0.7 && !edge) laid += dt
        }
        if (y <= floorY && vy < 0) {
          y = floorY
          land()
          if (!fall)
            for (let i = 0; i < 22; i++)
              wet.add(
                x + any(-0.6, 0.6),
                0.2,
                z + any(-0.6, 0.6),
                any(-3, 3) + sin(cyaw) * 4,
                any(1.5, 5),
                any(-3, 3) + cos(cyaw) * 4,
                FOAM,
                any(0.15, 0.4),
                any(0.3, 0.8),
              )
          air = vy = 0
          w.sfx("splash")
        }
      } else if (!grind && air <= 0 && y <= floorY + 0.4)
        y = ease(y, floorY, 16, dt)
      else if (!grind && air <= 0) y = max(floorY, y - dt * 5)
      if (fall) {
        fall += dt
        y = ease(y, -0.7, 3, dt)
        v = ease(v, 0, 3, dt)
        u = ease(u, 0, 0.9, dt)
        if (fall > 2.4) {
          fall = 0
          y = spin = flip = base = air = 0
          u = v = 0
          w.sfx("grab")
          if (slalom) begun = 0.6
        }
      }
      // Round the buoys.
      if (slalom && !free && !over) {
        const l = lanes[next % lanes.length],
          lap = floor(next / lanes.length) * all * 2,
          due = l.s + lap
        if (sr >= due) {
          const m = l
          if (m.gate) {
            if (abs(u) < 2 && !fall) {
              if (m.s === legs[0] || m.s === legs[1]) {
                w.sfx("coin")
                streak = 0
                if (pass > 1)
                  w.say(
                    `Pass ${pass}. ${round(cruise * 2.237)} mph, ${rope} meter rope.`,
                  )
              }
            }
            if (m.s !== legs[0] && m.s !== legs[1]) {
              if (streak === 6) {
                score += 6
                w.shout("Full pass")
                w.sfx("roar")
              }
              pass++
              if (cruise < 16.2) cruise += 0.7
              else {
                rope = ropes[min(ropes.length - 1, ropes.indexOf(rope) + 1)]
                w.say(`Shorter rope: ${rope} meters.`)
              }
            }
          } else if (sign(u) === sign(m.u) && abs(u) > OFF - 0.5 && !fall) {
            streak++
            score++
            const tight = abs(u) < OFF + 1.6
            w.sfx(tight ? "found" : "coin")
            w.shout(String(score))
          } else {
            misses++
            streak = 0
            w.sfx("gasp")
            w.shout(misses < 3 ? `Missed. ${3 - misses} left` : "Missed")
            if (misses >= 3)
              finish(
                score > 40
                  ? "They’ll be talking about that rope length at the Union."
                  : score > 15
                    ? "Proper skiing. Your forearms will know tomorrow."
                    : "The buoys come up quick. Turn early, finish wide.",
                [
                  ["Buoys", String(score)],
                  ["Passes", String(pass - 1)],
                  ["Rope", rope + " m"],
                  ["Boat", round(cruise * 2.237) + " mph"],
                ],
              )
          }
          next++
        }
      }
      if (!slalom && !free && t <= 0 && !over && air <= 0) {
        finish(
          landed > 12
            ? "The boat crew has put its sunglasses down to clap."
            : landed
              ? "Good set. Somebody hand them a towel."
              : "The lake won that one.",
          [
            ["Tricks landed", String(landed)],
            ["Best trick", String(best)],
          ],
        )
      }
      // What everybody sees.
      const byb = swell(bx, bz, now, 0.7)
      boat.at(bx, byb - 0.02, bz, byaw, -0.05 - speed * 0.003, -bend * 3)
      const roughEdge = water ? edge : 0
      lean = ease(
        lean,
        clamp(roughEdge * (slalom ? 0.95 : 0.62) + v * 0.02, -1.05, 1.05),
        7,
        dt,
      )
      // Turned a little toward the boat, or right across it with an edge in.
      const face = cyaw - lean * 0.55 + (fall ? now * 3 : 0),
        stood = slalom ? 0 : PI / 2,
        low = Math.max(0.12, load * 0.5, pop < 0.25 ? 0 : 0.3)
      at = [x, y, z]
      const tilt = fall ? 1.2 : lean
      feet.at(x, y + 0.06, z, face + spin, flip - (air > 0 ? 0.1 : 0.16), tilt)
      const pose = stance(
        {
          beat: 0,
          pace: 0,
          hold: fall ? 0 : 1,
          duck: air > 0 ? (grab && k.down("shift") ? 0.95 : 0.4) : low,
          wave: !!over && begun % 2 > 1 ? 1 : 0,
        } as Parameters<typeof stance>[0],
        now,
      )
      body.pose({
        x: x,
        y: y + 0.16,
        z: z,
        yaw: face + spin - stood,
        pitch: slalom ? flip - 0.1 : laid > 0.15 && air > 0 ? 0.9 : 0,
        roll: slalom ? tilt : -flip * 0.96,
        floor: 0,
        ...pose,
      })
      // Rope, wake, and spray off whichever edge is in.
      if (water && speed > 5) {
        const hard = abs(lean)
        for (let i = 0; i < (hard > 0.3 ? 4 : 1); i++) {
          const [qx, qz] = aside(cyaw, -sign(lean || 1) * 0.6)
          wet.add(
            x + qx,
            0.1,
            z + qz,
            qx * (3 + hard * 9) + any(-1, 1),
            any(1, 2.4 + hard * 5),
            qz * (3 + hard * 9) + any(-1, 1),
            i % 2 ? 0xffffff : FOAM,
            any(0.14, 0.34),
            any(0.3, 0.8),
          )
        }
      }
      if (speed > 4)
        for (let i = 0; i < 2; i++)
          wet.add(
            bx - sin(byaw) * 3.8 + any(-0.8, 0.8),
            0.1,
            bz - cos(byaw) * 3.8 + any(-0.8, 0.8),
            any(-1, 1),
            any(0.6, 2.4),
            any(-1, 1),
            FOAM,
            any(0.2, 0.5),
            0.7,
          )
      void wakes
      wet.draw(dt, (put) => {
        for (let d = 3; d < 34; d += 0.9) {
          const [px, pz, pyaw] = spot(s - d),
            wide = 1 + d * 0.105
          for (const q of [-1, 1]) {
            const [qx, qz] = aside(pyaw, q * wide),
              fade = 1 - d / 36
            put(
              px + qx,
              0.12 + (slalom ? 0.1 : 0.34) * fade,
              pz + qz,
              (0.34 + sin(d * 3 + now * 9) * 0.07) * (0.4 + fade),
              0xffffff,
              0.3,
            )
            const [ox, oz] = aside(pyaw, q * (wide + 0.45))
            put(px + ox, 0.03, pz + oz, 0.42 * fade + 0.1, 0x9ad8f0, 0.15)
          }
          if (d < 14)
            put(
              px + sin(d * 5) * 0.5,
              0.04,
              pz + cos(d * 7) * 0.5,
              0.3,
              FOAM,
              0.2,
            )
        }
        if (!fall) {
          const hx = x + sin(byaw) * 0.7,
            hz = z + cos(byaw) * 0.7,
            hy = y + 1.35
          for (let i = 0; i <= 44; i++) {
            const f = i / 44
            put(
              mix(hx, bx - sin(byaw) * 0.7, f),
              mix(hy, 3.2, f) - sin(f * PI) * 0.24,
              mix(hz, bz - cos(byaw) * 0.7, f),
              0.1,
              0xfff6ec,
              0.8,
            )
          }
        }
      })
      const [wx, wz] = aside(cyaw, u * 0.62),
        far = slalom ? 7.4 : 6.6
      const [ey, lk] = eye(
        dt,
        [cx + wx - sin(cyaw) * far, 2.7 + y * 0.55, cz + wz - cos(cyaw) * far],
        [
          cx + ax * 0.8 + sin(cyaw) * 9,
          1.2 + y * 0.6,
          cz + az * 0.8 + cos(cyaw) * 9,
        ],
        1.6,
      )
      return {
        eye: ey,
        look: lk,
        fov: 54 + load * 5 + (air > 0 ? 3 : 0),
        room: false,
        roll: -lean * 0.12,
      }
    },
    shown: () => ({
      big: slalom && !free ? String(score) : clock(t),
      rows:
        slalom && !free
          ? [`Pass ${pass}, ${round(cruise * 2.237)} mph`, `${rope} m rope`]
          : [
              slalom ? "" : `${score.toLocaleString("en-US")} points`,
              chain > 1 ? `${chain} in a row` : "",
            ],
      bar: load,
      good: slalom ? undefined : [0.7, 1],
      goal: slalom
        ? free
          ? undefined
          : (() => {
              const l = lanes[next % lanes.length]
              return l.gate
                ? "Straight through the gate"
                : l.u > 0
                  ? "Outside the buoy, right"
                  : "Outside the buoy, left"
            })()
        : (() => {
            const lap = all * 2,
              near = toys
                .map((o) => ({ o, d: (((o.s - (s - 20)) % lap) + lap) % lap }))
                .sort((a, b) => a.d - b.d)[0]
            return near.d < 60
              ? `${near.o.rail ? "Rail" : "Kicker"} coming up, ${near.o.u > 0 ? "right" : "left"}`
              : undefined
          })(),
      to: null,
    }),
    drop() {
      kit.drop()
      body.drop()
      wet.drop()
    },
  }
}
void hypot
