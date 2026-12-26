import { fromGarage } from "./tuning"
import { edge as rough, saw } from "./ladder"
import type { Free } from "./engine"
import { stance } from "./figures"
import { board } from "./hulls"
import {
  any,
  aside,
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
  type World,
} from "./vessel"
import { dressed } from "./wardrobe"
import { LOOP } from "./waters"

// Wakesurfing. A slow heavy boat pulls up a wave that never breaks, and once
// the rope is let go the wave does all the work, for as long as the rider stays
// in the good part of it.
const { sin, cos, abs, min, max, PI, floor, round, exp, sign } = Math
const FOAM = 0xe8f6ff,
  CRUISE = 5.4
// The wave behind the boat: how far out its crest runs, and how high it is.
export const crest = (d: number) => 1.5 + d * 0.2
export const size = (d: number) =>
  clamp((d - 2) / 3.2) * (1 - clamp((d - 9.5) / 8)) * 1.35
export const wave = (d: number, u: number) => {
  const q = u - crest(d)
  // Steep on the inside, where the riding is, and long down the back.
  return size(d) * exp(-(q * q) / (q < 0 ? 0.95 : 3.2))
}
// How hard it pushes: none on the back, and most just below the lip.
export const push = (d: number, u: number) => {
  const q = u - crest(d)
  return size(d) * exp(-((q + 0.65) ** 2) / 1.2)
}
type Air = { spin: number; grab: number; v: number; y: number; big: boolean }
export function wakesurfing(w: World): Craft {
  const { engine: e } = w,
    free = w.mode === "free",
    kit = props(e),
    line = curve(LOOP, 2, true),
    all = line.length,
    spot = (s: number): [number, number, number] => {
      const i = ((floor(s / 2) % all) + all) % all,
        f = s / 2 - floor(s / 2),
        [a, b] = line[i],
        [c, d] = line[(i + 1) % all],
        [u, v] = line[(i + 4) % all]
      return [mix(a, c, f), mix(b, d, f), facing([a, b], [u, v])]
    },
    boat = kit.make(fromGarage("wakeboat")),
    deck = kit.make(board(w.ink ?? 0x7addd6)),
    body = e.figure(dressed({ ...w.look, hand: "none" })),
    wet = spray(e, 900),
    eye = chase(4.4)
  let s = 0,
    // Behind the boat, out to the side, and how fast each is changing.
    d = 7.5,
    u = 2.4,
    vd = 0,
    vu = 0,
    rope = 1,
    air: Air | null = null,
    slide = 0,
    slid = 0,
    base = 0,
    spun = 0,
    fall = 0,
    lean = 0,
    pumped = 9,
    since = 0,
    t = free ? 0 : 100 - rough(25),
    score = 0,
    pocket = 0,
    longest = 0,
    run = 1,
    chain = 0,
    landed = 0,
    best = 0,
    begun = 0,
    told = false,
    over: End | null = null,
    at: [number, number, number] = [0, 0, 0]
  const seen: Record<string, number> = {}
  const pay = (name: string, points: number) => {
    const n = (seen[name] = (seen[name] ?? 0) + 1),
      got = round((points * run * (n > 3 ? 0.4 : n > 1 ? 0.75 : 1)) / 10) * 10
    score += got
    best = max(best, got)
    landed++
    saw(true)
    chain++
    run = min(4, 1 + chain * 0.25)
    w.shout(`${name} ${got}`)
    w.sfx(chain > 3 ? "found" : "coin")
  }
  const crash = (why: string) => {
    if (fall) return
    saw(false)
    fall = 0.001
    air = null
    slide = 0
    chain = 0
    run = 1
    pocket = 0
    w.sfx("splash")
    w.shout(why)
    for (let i = 0; i < 34; i++)
      wet.add(at[0], 0.4, at[2], any(-4, 4), any(2, 6), any(-4, 4), FOAM, 0.4)
  }
  return {
    at: () => ({ x: at[0], z: at[2], yaw: spot(s - d)[2] }),
    line: () => line,
    end: () => over,
    frame(dt, now, k): Free {
      begun += dt
      since += dt
      if (!over && begun > 1) t += free ? dt : -dt
      s += (over ? 3 : CRUISE) * dt
      const [bx, bz, byaw] = spot(s),
        go = !over && !fall && begun > 1.2
      if (go && !told) {
        told = true
        w.say(
          "You start on the rope. Get up on the face of the wave, then let it go.",
        )
      }
      pumped += dt
      const hit = go && k.hit(" ")
      if (rope && hit && push(d, u) > 0.35) {
        rope = 0
        since = 0
        w.shout("No rope")
        w.sfx("all")
      } else if (rope && hit) w.shout("Onto the wave first")
      const edge = go ? k.x : 0,
        weight = go ? k.y : 0
      if (fall) {
        fall += dt
        vd = ease(vd, 1.4, 2, dt)
        vu = ease(vu, 0, 2, dt)
        d += vd * dt
        if (fall > 2.2) {
          // The boat comes round for them, which takes rather longer really.
          fall = 0
          d = 7.5
          u = 2.4
          vd = vu = spun = base = 0
          rope = 1
          w.sfx("grab")
        }
      } else {
        const shove = push(d, u),
          grip = air ? 0 : 1
        // Water always wins in the end: it is the push that holds them there.
        vd +=
          ((air ? 0.5 : 2.5) -
            shove * 3.1 * grip -
            weight * 1.7 * grip -
            (pumped < 0.35 ? 5.5 * shove : 0) -
            vd * 1.15) *
          dt
        vu += (edge * 6.4 * (air ? 0.25 : 1) - vu * 1.7) * dt
        // Down the face, away from the lip.
        const slope = (wave(d, u + 0.1) - wave(d, u - 0.1)) / 0.2
        if (!air)
          vu -=
            (slope * 0.35 +
              // The pocket holds on to whoever is in it and isn't fighting it.
              (u - crest(d) + 0.62) *
                (rope ? 0.6 : 2.6) *
                (1 - abs(edge) * 0.7)) *
            dt
        if (rope) {
          vd += (7.5 - d) * 3 * dt
          vd *= exp(-dt * 1.5)
        }
        d += vd * dt
        u += vu * dt
        u = max(0.2, u)
        if (d < 3.6) {
          d = 3.6
          vd = max(0, vd)
        }
        if (go && !rope && !air && !slide && hit) {
          const q = u - crest(d)
          if (q > -0.55 && size(d) > 0.3) {
            // Off the lip: the faster up the face, the higher.
            air = {
              spin: 0,
              grab: 0,
              v: 3.3 + max(0, vu) * 0.75 + size(d) * 0.8,
              y: 0,
              big: vu > 1.6,
            }
            base = spun
            w.sfx("swish")
          } else {
            pumped = 0
            w.sfx("tap")
          }
        }
        if (go && !air && !rope && !slide && k.hit("shift")) {
          // The board goes round underneath, or they both do.
          slide = 0.001
          slid = edge ? -sign(edge) : 1
          base = spun
          w.sfx("skid")
        }
        if (d > 13.5 && !rope) crash("Off the back")
        else if (u > crest(d) + 3 && !air) crash("Over the top")
        else if (u < 0.5 && !air && !rope) crash("Into the wash")
      }
      if (slide) {
        slide += dt
        spun = base + slid * min(1, slide / 0.75) * PI * 2
        vd += 1.7 * dt
        if (slide > 0.75) {
          slide = 0
          spun = base
          pay("Surface 360", 160)
        }
      }
      if (air) {
        air.v -= 9.4 * dt
        air.y += air.v * dt
        const turn = -edge * 7.4 * (k.down("shift") ? 1.1 : 1)
        air.spin += turn * dt
        spun = base + air.spin
        if (k.down("shift")) air.grab += dt
        if (air.y <= 0 && air.v < 0) {
          const halves = round(air.spin / PI),
            off = abs(air.spin - halves * PI),
            deg = abs(halves) * 180,
            { grab, big } = air
          air = null
          for (let i = 0; i < 16; i++)
            wet.add(
              at[0],
              0.5,
              at[2],
              any(-3, 3),
              any(1, 4),
              any(-3, 3),
              FOAM,
              any(0.2, 0.4),
              0.6,
            )
          if (off > 0.92 - rough(0.38)) crash("Didn’t get round")
          else {
            spun = base = halves % 2 ? base + PI : base
            const name = [
              deg ? "Air " + deg : big ? "Big air" : "Air",
              grab > 0.3 ? "grab" : "",
            ]
              .filter(Boolean)
              .join(" ")
            pay(name, 90 + deg * 0.75 + min(1, grab) * 120 + (big ? 60 : 0))
          }
        }
      }
      const good = !rope && !fall && !air && push(d, u) > 0.55
      if (good && go) {
        pocket += dt
        longest = max(longest, pocket)
        score += dt * 14 * run
      } else if (!air && !slide) pocket = max(0, pocket - dt * 2)
      if (!free && t <= 0 && !over && !air) {
        over = {
          score: round(score / 10) * 10,
          text:
            landed > 8
              ? "The whole boat is leaning over the back to watch."
              : longest > 12
                ? "Look, no rope. That is most of it."
                : "It is a slow wave. It has all day to teach you.",
          rows: [
            ["Longest in the pocket", longest.toFixed(1) + " s"],
            ["Tricks", String(landed)],
            ["Best trick", String(best)],
          ],
        }
        w.sfx("all")
      }
      const [cx, cz, cyaw] = spot(s - d - 3.6),
        [ax, az] = aside(cyaw, u),
        x = cx + ax,
        z = cz + az,
        face = wave(d, u),
        y = fall
          ? ease(at[1], -0.7, 4, dt)
          : face + (air ? air.y : 0) + swell(x, z, now, 0.12)
      at = [x, y, z]
      boat.at(
        bx,
        swell(bx, bz, now, 0.4) - 0.16,
        bz,
        byaw,
        -0.1,
        // All the weight is on the side the wave is on.
        0.07 - wrap(spot(s + 8)[2] - byaw) * 0.3,
      )
      lean = ease(lean, clamp(edge * 0.55 + vu * 0.06, -0.8, 0.8), 6, dt)
      const yaw = cyaw - lean * 0.5 + spun + (fall ? now * 3 : 0),
        nose = (air ? -0.1 : 0.12) - weight * 0.12,
        low = air
          ? k.down("shift")
            ? 0.95
            : 0.5
          : pumped < 0.35
            ? 0.75
            : 0.3 + face * 0.12
      deck.at(x, y + 0.05, z, yaw, nose, fall ? 1.2 : lean * 0.8, 0.94)
      body.pose({
        x,
        y: y + 0.15,
        z,
        yaw: yaw - PI / 2,
        pitch: fall ? 1.2 : 0,
        roll: fall ? 0 : -nose * 0.7 + lean * 0.2,
        floor: 0,
        ...stance(
          {
            beat: 0,
            pace: 0,
            hold: rope && !fall ? 1 : 0,
            duck: low,
            air: air ? 0.5 : 0,
            wave: over && begun % 2 > 1 ? 1 : 0,
          },
          now,
        ),
      })
      // Off the tail, and a sheet off the rail in a hard turn.
      if (!air && !fall)
        for (let i = 0; i < (abs(lean) > 0.35 ? 3 : 1); i++)
          wet.add(
            x - sin(cyaw) * 0.6 + any(-0.2, 0.2),
            y + 0.05,
            z - cos(cyaw) * 0.6 + any(-0.2, 0.2),
            ax * 0.4 * sign(lean || 1) + any(-0.8, 0.8),
            any(0.6, 1.6 + abs(lean) * 4),
            az * 0.4 * sign(lean || 1) + any(-0.8, 0.8),
            i % 2 ? 0xffffff : FOAM,
            any(0.12, 0.28),
            any(0.3, 0.6),
          )
      wet.draw(dt, (put) => {
        // The wave itself, in rows of blocks, foaming along the lip.
        for (let q = 2.4; q < 19; q += 0.78) {
          const [px, pz, pyaw] = spot(s - q - 3.6),
            c = crest(q),
            h = size(q)
          if (h < 0.05) continue
          for (let o = -1.7; o < 2.9; o += 0.66) {
            const up = wave(q, c + o)
            if (up < 0.1) continue
            const [qx, qz] = aside(pyaw, c + o),
              lip = abs(o) < 0.34
            put(
              px + qx,
              up - 0.36,
              pz + qz,
              0.86,
              lip ? 0xd8f2ff : o < 0 ? 0x4fb4d8 : 0x3a8fc0,
              lip ? 0.5 : 0.25,
            )
          }
          const [fx, fz] = aside(pyaw, c - 0.1 + sin(q * 4 + now * 7) * 0.2)
          put(px + fx, h + 0.08, pz + fz, 0.3, 0xffffff, 0.6)
          // Prop wash up the middle, and what is left of the other side.
          const [wx, wz] = aside(pyaw, sin(q * 5 + now * 5) * 0.8)
          put(px + wx, 0.05, pz + wz, 0.4, FOAM, 0.3)
          const [ox, oz] = aside(pyaw, -c)
          put(px + ox, 0.1, pz + oz, 0.34, 0xffffff, 0.3)
        }
        if (rope && !fall) {
          const hx = x + sin(byaw) * 0.6,
            hz = z + cos(byaw) * 0.6
          for (let i = 0; i <= 26; i++) {
            const f = i / 26
            put(
              mix(hx, bx - sin(byaw) * 2.4, f),
              mix(y + 1.4, 3, f) - sin(f * PI) * 0.2,
              mix(hz, bz - cos(byaw) * 2.4, f),
              0.09,
              0xfff6ec,
              0.8,
            )
          }
        }
      })
      // From behind and outside, looking in at the face of it.
      const [ox, oz] = aside(cyaw, u * 0.4 - 1.9),
        far = 6.2
      const [ey, lk] = eye(
        dt,
        [cx + ox - sin(cyaw) * far, 2.5 + y * 0.4, cz + oz - cos(cyaw) * far],
        [
          cx + ax * 0.8 + sin(cyaw) * 6,
          1 + y * 0.6,
          cz + az * 0.8 + cos(cyaw) * 6,
        ],
        1.4,
      )
      return {
        eye: ey,
        look: lk,
        fov: 52 + (air ? 4 : 0),
        room: false,
        roll: -lean * 0.08,
        on: [x, y + 1, z],
      }
    },
    shown: () => ({
      big: clock(t),
      rows: [
        `${(round(score / 10) * 10).toLocaleString("en-US")} points`,
        run > 1 ? `×${run.toFixed(2).replace(/0$/, "")} for not falling` : "",
      ],
      // How far back from the boat, with the good part marked.
      bar: clamp(1 - (d - 3.6) / 9.9),
      good: [0.45, 1],
      bad: !rope && d > 11.4,
      goal: fall
        ? "The boat’s coming back"
        : rope
          ? push(d, u) > 0.35
            ? "Let go of the rope"
            : "Steer onto the wave"
          : d > 10.6
            ? "Falling behind. Lean forward and pump"
            : since < 9
              ? "Stay just under the lip"
              : undefined,
      to: null,
    }),
    drop() {
      kit.drop()
      body.drop()
      wet.drop()
    },
  }
}
