import { middle } from "./avenue"
import type { Bit } from "./engine"
import { edge, saw, twisted } from "./ladder"
import { stateLine } from "./mall"
import { place, rows, setup } from "./meet"
import {
  aim,
  any,
  cheer,
  clamp,
  ease,
  mix,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { probe } from "./romp"

// The last mile, State Street to Camp Randall. It is all about spending what is left:
// hills cost more, somebody's back is worth a lot, and so is a paper cup.
const { sin, cos, min, max, abs, PI, floor, hypot, atan2, round } = Math
const course: P2[] = [
  ...[-640, -720, -800, -880, -960, -1050].map((x): P2 => [x, stateLine(x)]),
  [-1068, -21],
  [-1074, -8],
  [-1076, 20],
  [-1079, 70],
  [-1082, 120],
  [-1094, middle(-1094) - 6],
  [-1112, middle(-1112)],
  ...[-1200, -1300, -1400, -1500, -1600, -1700, -1800, -1900, -1990].map(
    (x): P2 => [x, middle(x)],
  ),
  [-2012, middle(-2012) + 6],
  [-2023, middle(-2012) + 22],
  [-2026, 220],
  [-2026, 300],
  [-2026, 372],
]
// Walked out evenly, so that a place on it is only a number.
const line = (() => {
  const out: { x: number; z: number; yaw: number }[] = []
  let left = 0
  for (let i = 1; i < course.length; i++) {
    const [a, b] = course[i - 1],
      [c, d] = course[i],
      l = hypot(c - a, d - b)
    for (; left < l; left += 2)
      out.push({
        x: a + ((c - a) * left) / l,
        z: b + ((d - b) * left) / l,
        yaw: 0,
      })
    left -= l
  }
  // Corners get rounded off.
  for (let k = 0; k < 5; k++)
    for (let i = 1; i < out.length - 1; i++) {
      out[i].x = (out[i - 1].x + out[i].x * 2 + out[i + 1].x) / 4
      out[i].z = (out[i - 1].z + out[i].z * 2 + out[i + 1].z) / 4
    }
  out.forEach((p, i) => {
    const q = out[min(out.length - 1, i + 2)],
      o = out[max(0, i - 2)]
    p.yaw = atan2(q.x - o.x, q.z - o.z)
  })
  return out
})()
const LONG = (line.length - 1) * 2
const on = (d: number, u: number) => {
  const s = clamp(d / 2, 0, line.length - 1.001),
    i = floor(s),
    k = s - i,
    a = line[i],
    b = line[i + 1],
    yaw = a.yaw + atan2(sin(b.yaw - a.yaw), cos(b.yaw - a.yaw)) * k
  // Right of the way it runs is positive.
  return {
    x: mix(a.x, b.x, k) - cos(yaw) * u,
    z: mix(a.z, b.z, k) + sin(yaw) * u,
    yaw,
  }
}
export function running(w: Field): Sport {
  const { engine: e, hands: k } = w,
    s = setup(w, 54),
    { f, bits, kit } = s,
    lv = edge(1),
    me = kit.figure(w.body),
    N = 18 + (twisted("crowd") ? 6 : 0),
    them = rows(kit, N, 1),
    fans = rows(kit, 12, 5, 0x4a4270),
    table: Bit[] = [
      [0, 0, 0, 0.9, 0.9, 3, 0xfff6ec],
      [0, 0.5, 0, 0.92, 0.3, 3.02, 0xc5203a],
      ...Array.from({ length: 10 }, (_, i): Bit => [
        (i % 2) * 0.3 - 0.15,
        0.9,
        -1.2 + i * 0.26,
        0.13,
        0.2,
        0.13,
        0x9fe8f0,
        0.4,
      ]),
    ],
    tables = [0.17, 0.4, 0.62, 0.82].map((q, i) => {
      const d = LONG * q,
        side = i % 2 ? 4.6 : -4.6,
        p = on(d, side),
        prop = kit.make(table)
      prop.at(p.x, e.foot(p.x, p.z), p.z, p.yaw)
      return { d, side, got: false }
    }),
    // Everybody already out there, spread up the road.
    pack = them.map((_, i) => ({
      d: 14 + i * mix(21, 17, lv),
      u: any(-3.6, 3.6),
      v: mix(6.6, 7.7, lv) + sin(i * 7.7) * 0.5 + (i / N) * 0.5,
      beat: i,
      past: false,
    })),
    arch = kit.make([
      [-6, 0, 0, 0.7, 6, 0.7, 0xc5203a],
      [6, 0, 0, 0.7, 6, 0.7, 0xc5203a],
      [0, 5.6, 0, 12.7, 1.3, 0.8, 0xfff6ec, 0.3],
      ...Array.from({ length: 12 }, (_, i): Bit => [
        -5.5 + i,
        5.7,
        0.42,
        0.5,
        1.1,
        0.04,
        i % 2 ? 0xc5203a : 0xfff6ec,
        0.3,
      ]),
    ]),
    end = on(LONG - 4, 0)
  arch.at(end.x, e.foot(end.x, end.z), end.z, end.yaw)
  const roads = line.reduce(
    (a, p) => [min(a[0], p.x), max(a[1], p.x), min(a[2], p.z), max(a[3], p.z)],
    [1e9, -1e9, 1e9, -1e9],
  )
  e.empty([roads[0] - 12, roads[1] + 12, roads[2] - 12, roads[3] + 12])
  let d = 0,
    u = 0,
    v = 0,
    beat = 0,
    pace = 0.55,
    fuel = 1,
    t = 0,
    clock = 0,
    passed = 0,
    cups = 0,
    tucked = 0,
    wall = 0,
    done = 0,
    last = 0,
    told = false
  w.shout("One mile to go")
  return {
    frame(dt, time) {
      t += dt
      f.main = "Kick"
      f.second = ""
      const free = !done && t > 1
      if (free) {
        clock += dt
        pace = clamp(pace + k.y * dt * 0.6, 0.15, 1)
        u = clamp(u + k.x * dt * 3.4, -4.4, 4.4)
      }
      const kick = free && (k.main || k.fast) && fuel > 0.02,
        a = on(d, u),
        b = on(d + 5, u),
        slope = (e.foot(b.x, b.z) - e.foot(a.x, a.z)) / 5,
        // Somebody's back, just ahead.
        front = pack.find(
          (q) => q.d - d > 0.9 && q.d - d < 5 && abs(q.u - u) < 1,
        ),
        want = done
          ? 3
          : free
            ? (kick ? 13.4 : mix(6.4, 11.6, pace)) *
              (wall > 0 ? 0.5 : 1) *
              (1 - clamp(slope, -0.05, 0.1) * 2.2)
            : 0
      v = ease(v, want, 2, dt)
      if (free) {
        const cost =
          (0.0024 + (want / 11.6) ** 3 * 0.0136 + (kick ? 0.04 : 0)) *
          (1 + clamp(slope, 0, 0.1) * 6) *
          (front ? 0.5 : 1) *
          mix(1, 1.25, lv)
        fuel = clamp(fuel - cost * dt + (pace < 0.4 && !kick ? 0.006 * dt : 0))
        if (front) tucked += dt
        if (fuel <= 0 && wall <= 0) {
          wall = 7
          fuel = 0.12
          w.shout("You’ve hit the wall", true)
          w.sound("gasp")
        }
        wall = max(0, wall - dt)
      }
      d += v * dt
      beat += v * dt * 0.98
      if (floor(beat / PI) !== last) {
        last = floor(beat / PI)
        if (v > 3) w.sound("step")
      }
      tables.forEach((q) => {
        if (q.got || abs(q.d - d) > 1.8) return
        if (abs(q.side - u) < 1.5) {
          q.got = true
          cups++
          fuel = min(1, fuel + 0.2)
          w.shout("Water")
          w.sound("sip")
          for (let i = 0; i < 12; i++)
            bits.add(
              a.x,
              e.foot(a.x, a.z) + 1.6,
              a.z,
              any(-2, 2),
              any(1, 3),
              any(-2, 2),
              0x9fe8f0,
              0.09,
              0.6,
            )
        } else if (d > q.d + 1.5) q.got = true
      })
      const go = clamp((t - 1) / 2)
      pack.forEach((q, i) => {
        q.d = min(
          LONG + 20,
          q.d +
            q.v *
              go *
              (1 + sin(time * 0.4 + i) * 0.05) *
              (q.d > LONG - 90 ? 1.1 : 1) *
              dt,
        )
        q.beat += q.v * go * dt
        // They keep out from under each other, and out of the way once you're by.
        for (const o of pack)
          if (o !== q && abs(o.d - q.d) < 1.6 && abs(o.u - q.u) < 0.9)
            q.u = clamp(q.u + (q.u > o.u ? 1 : -1) * dt, -4.2, 4.2)
        if (!q.past && d > q.d + 0.4 && !done) {
          q.past = true
          passed++
          if (passed % 5 === 0) {
            w.shout(`${passed} passed`)
            w.sound("coin")
            saw(true)
          } else w.sound("tap")
        } else if (q.past && q.d > d + 1 && !done) {
          q.past = false
          passed--
        }
        if (!done && abs(q.d - d) < 0.8 && abs(q.u - u) < 0.6) {
          v *= 1 - dt * 3
          u += (u > q.u ? 1 : -1) * dt * 2
        }
      })
      f.bar = fuel
      f.lo = 0.0
      f.hi = 0.18
      f.big = `${max(0, round(LONG - 4 - d))} m`
      f.small =
        wall > 0
          ? "Hold on"
          : `${passed} passed, ${front ? "tucked in" : slope > 0.02 ? "uphill" : kick ? "kicking" : pace > 0.75 ? "hard" : pace < 0.4 ? "easy" : "steady"}`
      if (!done && (d >= LONG - 4 || clock > 330)) {
        done = 0.01
        const left = pack.filter((q) => q.d > d).length,
          score =
            passed * 9 +
            max(0, round((mix(205, 190, lv) - clock) * 2.4)) +
            cups * 5 +
            10
        w.shout(`${place(left)} in your group`)
        w.sound("roar")
        cheer(bits, end.x, e.foot(end.x, end.z) + 3, end.z, 80)
        w.done({
          score,
          text:
            wall || fuel < 0.05
              ? "You left all of it on Randall Avenue."
              : passed > 14
                ? "People will say they saw you go by."
                : "Twenty-six point two. Nobody can take that off you.",
          rows: [
            [
              "Last mile",
              `${floor(clock / 60)}:${String(floor(clock % 60)).padStart(2, "0")}`,
            ],
            ["Passed", String(passed)],
            ["Cups", String(cups)],
            ["Tucked in", `${round(tucked)} s`],
          ],
        })
        told = true
      }
      void told
      if (done) done += dt
      // The bots head for the next cup, or for a back to sit on.
      const cup = tables.find((q) => !q.got && q.d > d && q.d - d < 45),
        ahead = pack
          .filter((q) => q.d > d + 0.5 && q.d < d + 9)
          .sort((p, q) => p.d - q.d)[0]
      probe.me = { x: u, z: 0 } as typeof probe.me
      probe.to = {
        x: cup
          ? cup.side
          : ahead && ahead.d - d < 2
            ? ahead.u > 0
              ? ahead.u - 1.8
              : ahead.u + 1.8
            : (ahead?.u ?? 0),
        z: 0,
      }
      probe.n = fuel - max(0, (LONG - d) / LONG) * 0.95
      // ----------------------------------------------------------------- drawing
      const y = e.foot(a.x, a.z)
      s.pose(me, a.x, y, a.z, a.yaw, beat, min(2, v / 5), time, {
        pitch: wall > 0 ? 0.35 : undefined,
        wave: done > 1 ? 1 : 0,
      })
      them.forEach((m, i) => {
        const q = pack[i],
          p = on(q.d, q.u)
        s.pose(
          m,
          p.x,
          e.foot(p.x, p.z),
          p.z,
          p.yaw,
          q.beat,
          min(2, (q.v * go) / 5),
          time,
        )
      })
      // The same dozen people get everywhere.
      fans.forEach((m, i) => {
        const at = floor((d + 34 - i * 9) / 108) * 108 + i * 9 + 20,
          side = i % 2 ? 6.6 : -6.6,
          p = on(at, side)
        s.pose(
          m,
          p.x,
          e.foot(p.x, p.z) + max(0, sin(time * 8 + i)) * 0.25,
          p.z,
          p.yaw + (side > 0 ? PI / 2 : -PI / 2),
          0,
          0,
          time,
          { wave: i % 3 ? 1 : 0 },
        )
      })
      bits.draw(dt, -99)
      const back = on(max(0, d - 6.4), u * 0.7),
        eye = done ? on(d + 9, 3) : back
      aim(
        f,
        eye.x + (d < 6.4 && !done ? -sin(a.yaw) * (6.4 - d) : 0),
        max(y, e.foot(eye.x, eye.z)) + 3.1,
        eye.z + (d < 6.4 && !done ? -cos(a.yaw) * (6.4 - d) : 0),
        a.x + sin(a.yaw) * 5,
        y + 1.4,
        a.z + cos(a.yaw) * 5,
        dt ? 0.12 : 1,
      )
      f.fov = 54 + (kick ? 8 : 0)
      return f
    },
    drop: () => {
      e.empty(null)
      kit.drop()
    },
  }
}
