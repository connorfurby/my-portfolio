import { lay } from "./strokes"
import { edge, saw, twisted } from "./ladder"
import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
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
import { swell } from "./vessel"

// Dock to raft and back again, off the shore below Tripp and Adams. One hand,
// then the other, at the speed the glide asks for, and a breath now and then.
const { sin, cos, abs, min, max, PI, exp, floor } = Math
const X0 = -2230,
  Z0 = -450,
  LANE = 3.2,
  RAFT = 74
export const DOCK: P2 = [X0, Z0 + 4]
// How long one arm should take before the other goes in, by heat and by how
// close the wall is.
export const beatOf = (heat: number, left: number) =>
  (0.66 - min(4, heat) * 0.025) * (left < 14 ? 0.86 : 1)
// How good one stroke is: too soon only splashes, too late and it has stopped.
export const worth = (gap: number, want: number) => {
  const off = (gap - want) / want
  return clamp(1.12 - abs(off) * (off < 0 ? 3 : 2.1), 0.08, 1)
}
export const rivalPace = (heat: number, lane: number) =>
  1.4 + heat * 0.1 + lane * 0.13
const board: Bit[] = [
  ...Array.from({ length: 8 }, (_, i): Bit => [
    0,
    0.42,
    -3.5 + i,
    11.6,
    0.18,
    0.92,
    i % 2 ? 0x9a7a5c : 0x8a6c50,
  ]),
  ...[-5.4, 0, 5.4].flatMap((x) =>
    [-3.4, 3.4].map((z): Bit => [x, -2, z, 0.3, 3.1, 0.3, 0x5a4a50]),
  ),
  ...[-4.8, -1.6, 1.6, 4.8].map((x, i): Bit => [
    x,
    0.6,
    -3.4,
    1,
    0.6,
    0.8,
    i === 1 ? 0xc5203a : 0xfff6ec,
    0.3,
  ]),
]
const float: Bit[] = [
  [0, 0.1, 0, 12.4, 0.42, 3.4, 0x9a7a5c],
  [0, 0.52, 0, 12.4, 0.06, 0.5, 0xfff6ec, 0.3],
  [0, 0.06, 1.72, 12.4, 0.5, 0.14, 0xc5203a, 0.4],
  ...[-5.8, 5.8].flatMap((x): Bit[] => [
    [x, 0.5, 0, 0.16, 3.4, 0.16, 0xfff6ec],
    [x, 3, 0.45, 0.08, 0.8, 1, 0xc5203a, 0.5],
  ]),
  [0, -0.4, 0, 11, 0.5, 2.6, 0x2a2440],
]
export function lakeSwim(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(46)
  kit.make(board).at(X0, 0, Z0 + 4.6)
  const raft = kit.make(float),
    foam = kit.keep(dust(e, 230, 90)),
    me = kit.figure(w.body),
    them = [15, 28, 53].map((s, i) =>
      kit.figure(
        person({
          ...outfit(s),
          hat: [0xffd04a, 0x2f74c0, 0x3f8a5a][i],
          bobble: undefined,
          trim: [0xffd04a, 0x2f74c0, 0x3f8a5a][i],
          // Dressed for it.
          coat: outfit(s).skin,
          pants: [0xffd04a, 0x2f74c0, 0x3f8a5a][i],
          pack: undefined,
          scarf: undefined,
          long: false,
        }),
      ),
    ),
    p = posed(0.9)
  // Everybody, me first. How far they have gone, how fast, how far round each
  // arm is, and when they got there.
  const all = [0, 1, 2, 3].map((i) => ({
    lane: [1, 0, 2, 3][i],
    d: 0,
    v: 0,
    right: 0,
    left: 0,
    kick: 0,
    in: 0,
    pace: 0,
    mood: i * 2.1,
  }))
  const mine = all[0]
  let phase: "ready" | "swim" | "wall" | "over" = "ready",
    t = 0,
    heat = 0,
    score = 0,
    // Which way: out to the raft, or home.
    out = true,
    long = 50,
    since = 9,
    // The last hand in.
    hand: "" | "left" | "right" = "",
    streak = 0,
    best = 0,
    wins = 0,
    air = 1,
    breath = 0,
    chop = 4,
    wave = -99,
    said = 9,
    race = 0
  const laneX = (l: number) => X0 + (l - 1.5) * LANE,
    // The wall is where the fingers stop.
    Zd = (d: number) => (out ? Z0 - 1 - d : Z0 - 1 - long + d)
  function line() {
    phase = "ready"
    t = 0
    long = min(RAFT, 48 + heat * 9)
    all.forEach((s, i) => {
      s.d = s.v = s.in = 0
      s.right = s.left = 0
      s.pace = i ? rivalPace(heat + edge(8), i - 1) : 0
    })
    hand = ""
    since = 9
    air = 1
    breath = 0
    streak = 0
    chop = 5
    wave = -99
    race = 0
    said = 9
  }
  function splash(s: (typeof all)[0], n: number, up = 2) {
    const x = laneX(s.lane),
      z = Zd(s.d + 1.6)
    for (let i = 0; i < n; i++)
      foam.add(
        x + any(-0.7, 0.7),
        0.1,
        z + any(-0.8, 0.8),
        any(-1.2, 1.2),
        any(0.6, up),
        any(-1.2, 1.2),
        0xe8f6ff,
        any(0.1, 0.2),
        any(0.3, 0.7),
      )
  }
  function stroke(which: "left" | "right") {
    const want = beatOf(heat + edge(5), long - mine.d),
      same = which === hand
    let q = hand === "" ? 0.9 : worth(since, want)
    if (same) q = 0.1
    if (air <= 0) q = min(q, 0.3)
    mine.v += 0.98 * q * (1 + min(0.3, streak * 0.01))
    mine[which] = 0.001
    hand = which
    since = 0
    air = max(0, air - 0.018)
    if (q > 0.86) {
      streak++
      best = max(best, streak)
      if (streak % 8 === 0) w.shout(streak + " clean")
      w.sound("toss")
    } else {
      if (q < 0.4) {
        if (streak > 3 || same) w.shout(same ? "Other arm" : "Too soon", true)
        streak = 0
      }
      w.sound("splash")
    }
    splash(mine, q > 0.8 ? 3 : 9, q > 0.8 ? 1.6 : 3)
  }
  function home() {
    phase = "wall"
    t = 0
    // Whoever is still out there finishes in the order they are headed.
    const ahead = all.filter(
        (s) => s !== mine && (s.in || s.d >= mine.d),
      ).length,
      got = [60, 35, 15, 5][ahead],
      quick = max(0, floor((long / 1.55 - race) * 2))
    score += got + quick + 10
    if (!ahead) wins++
    saw(ahead < 2, 3)
    w.shout(
      `${["First", "Second", "Third", "Last"][ahead]} +${got + quick + 10}`,
      ahead > 1,
    )
    w.sound(ahead ? "coin" : "roar")
    if (!ahead) cheer(foam, laneX(mine.lane), 1.6, Zd(mine.d), 40)
    if (ahead > 1 || heat >= 9) phase = "over"
  }
  line()
  let told = false
  return {
    frame(dt, time) {
      t += dt
      since += dt
      if (phase === "ready") {
        const n = 3 - floor(t / 0.75)
        if (n < said && n > 0) {
          said = n
          w.shout(n === 3 && heat < 9 ? `Heat ${heat + 1}` : String(n))
          w.sound("tick")
        }
        if (n <= 0) {
          phase = "swim"
          t = 0
          w.shout("Go")
          w.sound("whistle")
          all.forEach((s) => {
            s.v = 2.5
            splash(s, 14, 3.4)
          })
        }
      }
      if (phase === "swim") {
        race += dt
        if (k.hitsL) stroke("left")
        if (k.hits) stroke("right")
        // Air goes whether or not anything is happening.
        air = max(
          0,
          air -
            dt *
              (0.066 + heat * 0.003 + edge(0.012)) *
              (twisted("heavy") ? 1.3 : 1),
        )
        breath = max(0, breath - dt)
        chop -= dt
        if (chop < 0) {
          // A set of chop, seen coming from up ahead.
          chop = any(5, 8.5) - min(3, heat * 0.4)
          wave = mine.d + 15
        }
        if (wave > -50) {
          wave -= dt * 3.4
          if (wave < mine.d - 6) wave = -99
        }
        if (k.hits2 && breath <= 0) {
          breath = 0.55
          const wet = abs(wave - mine.d - 1.4) < 1.6
          if (wet) {
            air = max(0, air - 0.12)
            mine.v *= 0.7
            streak = 0
            w.shout("Mouthful of lake", true)
            w.sound("gasp")
          } else {
            // Turned with the arm that has just gone in, it costs nothing.
            const smooth = since < 0.32
            air = min(1, air + (smooth ? 0.5 : 0.36))
            mine.v *= smooth ? 1 : 0.86
            w.sound("sip")
          }
        }
        if (
          air <= 0 &&
          floor(time * 2) !== floor((time - dt) * 2) &&
          floor(time * 2) % 4 === 0
        )
          w.shout("Breathe", true)
        all.forEach((s, i) => {
          if (s.in) return
          if (i) {
            // Rivals fade and surge, and nobody runs away with it.
            const lead = s.d - mine.d,
              want =
                s.pace *
                (1 +
                  sin(race * 0.5 + s.mood) * 0.05 -
                  clamp(lead / 30, -0.12, 0.12)) *
                (s.d > long - 14 ? 1.05 : 1)
            s.v = ease(s.v, want, 1.6, dt)
            const was = s.kick
            s.kick += dt * 1.55
            if (floor(s.kick * 1) !== floor(was * 1)) {
              if (floor(s.kick) % 2) s.left = 0.001
              else s.right = 0.001
              splash(s, 3, 1.6)
            }
          } else {
            const wet = abs(wave - s.d - 1.4) < 1.4 ? 0.6 : 0
            s.v -= (0.2 * s.v * s.v + (0.24 + wet) * s.v) * dt
          }
          s.d = min(long, s.d + s.v * dt)
          if (s.d >= long) {
            s.in = race
            splash(s, 12, 3)
          }
        })
        if (mine.in) home()
        else if (race > 100) home()
      }
      if (phase === "wall" && t > 2.4) {
        heat++
        out = !out
        line()
      }
      if (phase === "over" && t > 1.6 && !told) {
        told = true
        w.done({
          score,
          text:
            wins > 5
              ? "The lake has asked for a rematch in August."
              : heat > 3
                ? "The other lanes are asking where you train."
                : heat > 1
                  ? "Through the heats, and only slightly full of lake."
                  : "The seaweed was a factor.",
          rows: [
            ["Heats", String(heat + 1)],
            ["Heats won", String(wins)],
            ["Clean strokes in a row", String(best)],
          ],
        })
      }
      // -------------------------------------------------------------- drawing
      const face = out ? PI : 0,
        ahead = out ? -1 : 1
      raft.at(X0, swell(X0, Z0 - long, time) * 0.7, Z0 - long - 2.9)
      all.forEach((s, i) => {
        const x = laneX(s.lane),
          z = Zd(s.d),
          y = swell(x, z, time),
          who = i ? them[i - 1] : me
        stride(p, 0, 0, time)
        // On the block or the edge of the raft, then flat out in the water.
        if (phase === "ready") {
          p.x = x
          p.y = out ? 1.2 : 0.55
          p.z = out ? Z0 + 1.2 : Z0 - long - 2.4
          p.yaw = face
          p.pitch = t > 1.5 ? 0.7 : 0.12
          p.swing[2] = p.swing[3] = t > 1.5 ? 1.1 : 0
          p.floor = p.y
          p.swing[1] = 0
          who.pose(p)
          return
        }
        const dive = phase === "swim" ? clamp(race / 0.55) : 1
        for (const side of ["right", "left"] as const)
          if (s[side]) {
            s[side] += dt * 1.75
            if (s[side] > 1) s[side] = 0
          }
        const arm = (q: number) =>
          // Reached out in front, down through the water, and round over the top.
          q ? PI - q * PI * 2 : PI - 0.25
        p.swing[2] = arm(s.right)
        p.swing[3] = arm(s.left)
        // The head turns for air.
        const turn = i ? 0 : clamp(breath / 0.3)
        p.pitch = PI / 2 - 0.07
        p.roll =
          (s.right ? sin(s.right * PI) * 0.35 : 0) -
          (s.left ? sin(s.left * PI) * 0.35 : 0) +
          turn * 0.6 * (hand === "left" ? -1 : 1)
        const flick = sin(time * 13 + i) * 0.34
        p.swing[4] = flick
        p.swing[5] = -flick
        p.x = x
        p.y = y - 0.06 + sin(dive * PI) * 1.3 + (1 - dive) * 0.8
        p.z = z
        p.yaw = face
        p.floor = -9
        if (s.in || phase === "over") {
          // Up, holding on to the edge.
          p.pitch = 0.1
          p.roll = 0
          p.y = y - 1.35
          p.swing[2] = 2.2
          p.swing[3] = i || !wins ? 2.2 : 2.8 + sin(time * 9) * 0.3
          p.swing[1] = 0
        } else {
          // Rolls about its own length, with its eyes on the wall.
          const tip = p.pitch,
            h = 1.42 * p.size
          p.swing[1] = 0.95 - turn * 0.3
          lay(
            p,
            x + sin(face) * sin(tip) * h,
            p.y + cos(tip) * h + 0.1,
            z + cos(face) * sin(tip) * h,
            face,
            tip,
            p.roll,
          )
        }
        who.pose(p)
        if (phase === "swim" && !s.in && Math.random() < dt * 14)
          foam.add(
            x + any(-0.3, 0.3),
            0.08,
            z - ahead * 0.2,
            any(-0.5, 0.5),
            any(0.8, 1.8),
            any(-0.4, 0.4) - ahead * 0.6,
            0xe8f6ff,
            0.13,
            0.4,
          )
      })
      foam.draw(dt, 0.02, (put) => {
        // Lane ropes, and the chop coming.
        for (let l = 0; l < 5; l++)
          for (let i = 0; i < 16; i++) {
            const d = floor(mine.d / 3) * 3 - 3 + i * 3
            if (d < 0 || d > long) continue
            const x = X0 + (l - 2) * LANE,
              z = Zd(d)
            put(
              x,
              swell(x, z, time) + 0.02,
              z,
              0.22,
              i % 2 === (floor(mine.d / 3) & 1) ? 0xc5203a : 0xfff6ec,
              0.4,
            )
          }
        if (wave > -50)
          for (let i = 0; i < 26; i++)
            put(
              X0 + (i - 12.5) * 0.52,
              0.14 + sin(i * 1.7 + time * 5) * 0.08,
              Zd(wave) + sin(i * 0.9) * 0.35,
              0.34,
              0xe8f6ff,
              0.6,
            )
      })
      const tall = k.aspect < 1,
        x = laneX(mine.lane),
        z = Zd(mine.d),
        back = phase === "ready" ? 8.5 : tall ? 7.6 : 7,
        side = tall ? 0.7 : 2.1
      aim(
        f,
        x + side * -ahead,
        phase === "ready" ? 5 : tall ? 4.6 : 3.7,
        z - ahead * back + ahead * 1.2,
        x + (tall ? 0.2 : 0.6) * -ahead,
        tall ? -0.4 : 0.3,
        z + ahead * 5.5,
        1 - exp(-dt * (phase === "ready" ? 3 : 7)),
      )
      const place =
          1 + all.filter((s) => s !== mine && (s.in || s.d > mine.d)).length,
        want = beatOf(heat, long - mine.d)
      f.score = score
      f.big = String(score)
      f.small =
        phase === "swim"
          ? `${["1st", "2nd", "3rd", "4th"][min(3, place - 1)]} · ${floor(long - mine.d)} m · Air ${"▮".repeat(floor(air * 5 + 0.99))}${"▯".repeat(5 - floor(air * 5 + 0.99))}`
          : `Heat ${heat + 1}. Top two go on`
      // The bar is the glide: the next arm goes in when it reaches the green.
      f.bar = phase === "swim" ? min(1, since / (want * 1.6)) : -1
      f.lo = 0.89 / 1.6
      f.hi = 1.17 / 1.6
      f.main = phase === "over" ? "" : "Right"
      f.second = phase === "over" ? "" : "Breathe"
      f.roll = sin(time * 0.9) * 0.012 * mix(0.4, 1, cos(time * 0.3) ** 2)
      return f
    },
    drop: () => kit.drop(),
  }
}
