import type { Bit } from "./engine"
import { edge, saw } from "./ladder"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  wrap,
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"
import { knowTops, tallAt } from "./tops"

// Four little props, one camera and no permit. From the end of the Terrace pier, up
// over Bascom, the length of State Street, and three times round the dome.
const { sin, cos, hypot, atan2, max, min, abs, floor, PI } = Math
const body: Bit[] = [
  [0, 0, 0, 0.36, 0.14, 0.5, 0x1a1433],
  [0, 0.03, 0.26, 0.16, 0.12, 0.06, 0x7addd6, 1],
  ...[-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z): Bit[] => [
      [x * 0.26, 0.04, z * 0.26, 0.4, 0.05, 0.06, 0xc5203a, 0.3, x * z * 0.78],
      [
        x * 0.42,
        0.06,
        z * 0.42,
        0.12,
        0.12,
        0.12,
        z > 0 ? 0xffd04a : 0xff5a4a,
        0.9,
      ],
    ]),
  ),
]
// x, z and how high over whatever is under it.
const LINE: [number, number, number][] = [
  [-1290, -262, 9],
  [-1330, -214, 11],
  [-1372, -166, 13],
  [-1410, -110, 12],
  [-1450, -66, 5],
  [-1510, -66, 5],
  [-1560, -66, 9],
  [-1622, -66, 27],
  [-1664, -104, 16],
  [-1600, -140, 12],
  [-1500, -124, 11],
  [-1400, -60, 9],
  [-1300, -44, 12],
  [-1212, -62, 7],
  [-1130, -26, 9],
  [-1050, -22, 7],
  [-960, -20, 5.5],
  [-860, -17, 6.5],
  [-760, -15, 9],
  [-660, -13, 5],
  [-560, -11, 6.5],
  [-460, -9, 10],
  [-360, -7, 5.5],
  [-260, -6, 8],
  [-170, -4, 14],
  [-92, 58, 24],
  [-20, 96, 32],
  [70, 66, 38],
  [96, -8, 44],
  [58, -80, 50],
  [-22, -92, 56],
  [-84, -40, 62],
  [-60, 40, 66],
  [0, 0, 104],
]
export function buzzing(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(76),
    bits = kit.keep(dust(e, 160, 420)),
    self = kit.make(body),
    under = (x: number, z: number) => max(0, e.height(x, z)) + tallAt(x, z),
    gates = LINE.map(([x, z, h], i) => {
      const [nx, nz] = LINE[min(LINE.length - 1, i + 1)],
        [px, pz] = LINE[max(0, i - 1)]
      return {
        x,
        z,
        h,
        y: 0,
        a: atan2(nx - px, nz - pz),
        r: 3.4 - edge(1),
        done: false,
      }
    })
  let known = false
  void knowTops()
    .catch(() => {})
    .then(() => {
      gates.forEach((g) => (g.y = height(g)))
      known = true
    })
  let x = -1262,
    z = -300,
    y = 9,
    yaw = atan2(LINE[0][0] - x, LINE[0][1] - z),
    pitch = 0,
    roll = 0,
    v = 9,
    t = 0,
    at = 0,
    score = 0,
    streak = 0,
    most = 0,
    crashes = 0,
    out = 0,
    over = 0,
    charge = 1,
    missed = 0,
    boost = 0
  const height = (g: (typeof gates)[0]) => {
    // Tall things under it lift the ring, so none of them is inside a building.
    const top = max(
      ...[0, 1, 2, 3, 4].map((i) =>
        under(
          g.x + (i ? sin(i * 1.57) * 2.6 : 0),
          g.z + (i ? cos(i * 1.57) * 2.6 : 0),
        ),
      ),
    )
    // And over whatever is on the way in and out.
    const i = gates.indexOf(g)
    let way = 0
    for (const n of [gates[i - 1], gates[i + 1]])
      if (n) {
        const l = hypot(n.x - g.x, n.z - g.z),
          sx = (n.x - g.x) / l,
          sz = (n.z - g.z) / l
        for (let q = 2; q < l * 0.62; q += 1.4)
          for (const u of [-2, 0, 2])
            way = max(way, under(g.x + sx * q - sz * u, g.z + sz * q + sx * u))
      }
    return max(top + 4.2, way + 3.4, max(0, e.height(g.x, g.z)) + g.h)
  }
  w.shout("Props up")
  return {
    frame(dt, time) {
      if (!over) t += dt
      const fly = !over && out <= 0
      // --------------------------------------------------------------- flying
      if (fly) {
        const quick = k.main && charge > 0.03
        boost = ease(boost, quick ? 1 : 0, 6, dt)
        charge = clamp(charge + (quick ? -dt / 3.4 : dt / 9))
        const sx = clamp(k.x + k.dx * 26, -1.5, 1.5),
          sy = clamp(k.y - k.dy * 26, -1.5, 1.5)
        yaw = wrap(yaw - sx * 1.9 * dt)
        pitch = clamp(ease(pitch, sy * 0.8, 5, dt), -0.95, 0.95)
        roll = ease(roll, sx * 0.65, 6, dt)
        v = ease(
          v,
          (17 + edge(4)) * (1 - abs(sx) * 0.12) + boost * 13 - pitch * 6,
          2.4,
          dt,
        )
        x += sin(yaw) * cos(pitch) * v * dt
        z += cos(yaw) * cos(pitch) * v * dt
        y = min(150, y + sin(pitch) * v * dt)
        const deck = under(x, z)
        if (y < deck + 0.25) {
          crashes++
          out = 1.3
          streak = 0
          saw(false, 2)
          w.sound("wreck")
          w.shout(
            crashes % 3 ? "Into the scenery" : "That one’s in the gutter now",
            true,
          )
          for (let i = 0; i < 26; i++)
            bits.add(
              x,
              max(y, 0.4),
              z,
              any(-5, 5),
              any(1, 6),
              any(-5, 5),
              [0xc5203a, 0x1a1433, 0xffd04a][i % 3],
              0.13,
              1.2,
            )
        }
      } else if (out > 0) {
        out -= dt
        if (out <= 0) {
          // Back up at the last ring, pointing at the next.
          const g = gates[max(0, at - 1)]
          x = at ? g.x : -1262
          z = at ? g.z : -300
          y = at ? height(g) : 9
          const n = gates[min(at, gates.length - 1)]
          yaw = atan2(n.x - x, n.z - z)
          pitch = 0
          v = 9
        }
      } else {
        y += dt * 2
        yaw += dt * 0.7
      }
      // ---------------------------------------------------------------- rings
      const g = gates[at]
      if (g && fly) {
        if (!known) g.y = height(g)
        const dx = g.x - x,
          dz = g.z - z,
          dy = g.y - y,
          along = dx * sin(g.a) + dz * cos(g.a),
          off = hypot(dx * cos(g.a) - dz * sin(g.a), dy)
        if (abs(along) < v * dt + 1 && off < g.r) {
          g.done = true
          at++
          streak++
          most = max(most, streak)
          const dead = off < g.r * 0.4,
            got = 40 + min(60, streak * 4) + (dead ? 25 : 0)
          score += got
          charge = min(1, charge + 0.22)
          saw(true)
          w.sound(dead ? "perfect" : "bulbs")
          if (dead) w.shout("Threaded it")
        } else if (along < -9 && hypot(dx, dz) < 60) {
          missed++
          streak = 0
          at++
          saw(false)
          w.sound("ouch")
          w.shout("Missed one", true)
        }
      }
      if (!over && (at >= gates.length || t > 200)) {
        over = 0.01
        const made = gates.filter((q) => q.done).length,
          spare = at >= gates.length ? floor(max(0, 105 - t) * 14) : 0
        score += spare
        cheer(bits, x, y, z, 50)
        w.sound("all")
        w.done({
          score,
          text:
            made === gates.length
              ? "Every ring, and a very good look at the lady on top of the dome."
              : made > 24
                ? "A tidy bit of flying. The pigeons have filed a complaint."
                : "It got there, eventually, with most of its arms.",
          rows: [
            ["Rings", `${made} of ${gates.length}`],
            ["Longest run", String(most)],
            ["Time", `${floor(t)}s`],
            ["Crashes", String(crashes)],
          ],
        })
      }
      self.show(out <= 0)
      self.at(x, y, z, yaw, -pitch * 0.5 + 0.12, roll, 1.1)
      const q = gates[at]
      bits.draw(dt, -1e9, (put) => {
        for (let i = 0; i < 4; i++) {
          const a = time * 60 + i,
            s = i < 2 ? 0.42 : -0.42,
            c = i % 2 ? 0.42 : -0.42
          put(
            x + cos(yaw) * s + sin(yaw) * c + sin(a) * 0.16,
            y + 0.2,
            z - sin(yaw) * s + cos(yaw) * c + cos(a) * 0.16,
            0.12,
            0xe8f0ff,
            0.6,
          )
        }
        gates.slice(at, at + 4).forEach((g, j) => {
          if (!g.y) g.y = height(g)
          const n = j ? 14 : 26,
            ink = j ? 0x5a6ab0 : 0xffd04a
          for (let i = 0; i < n; i++) {
            const a = (i / n) * PI * 2 + (j ? 0 : time),
              u = sin(a) * g.r
            put(
              g.x + cos(g.a) * u,
              g.y + cos(a) * g.r - 0.15,
              g.z - sin(g.a) * u,
              j ? 0.24 : 0.36,
              ink,
              1,
            )
          }
        })
        if (q && hypot(q.x - x, q.z - z) > 18) {
          // Out in front of it, a chevron to steer by.
          const a = atan2(q.x - x, q.z - z),
            u = clamp((q.y - y) / 30, -1, 1)
          for (let i = -2; i <= 2; i++)
            put(
              x + sin(a) * (3 - abs(i) * 0.35) - cos(a) * i * 0.24,
              y + 0.9 + u,
              z + cos(a) * (3 - abs(i) * 0.35) + sin(a) * i * 0.24,
              0.13,
              0xffd04a,
              1,
            )
        }
      })
      const far = 3.3 + v * 0.04
      aim(
        f,
        x - sin(yaw) * far,
        max(
          y + 1.15 - pitch * 1.6,
          under(x - sin(yaw) * far, z - cos(yaw) * far) + 0.4,
        ),
        z - cos(yaw) * far,
        x + sin(yaw) * 5,
        y + 0.3 + pitch * 4,
        z + cos(yaw) * 5,
        dt ? 1 - Math.exp(-dt * 12) : 1,
      )
      f.roll = ease(f.roll, -roll * 0.45, 6, dt)
      f.fov = 74 + boost * 16
      if (q) {
        probe.to = { x: q.x, z: q.z }
        probe.n = clamp(
          ((q.y - y) / max(6, hypot(q.x - x, q.z - z))) * 1.6,
          -1,
          1,
        )
      }
      probe.yaw = yaw
      probe.me = { x, y, z } as typeof probe.me
      f.big = String(score)
      f.small = over
        ? ""
        : `Ring ${min(at + 1, gates.length)} of ${gates.length}, ${floor(t)}s${missed ? `, missed ${missed}` : ""}`
      f.main = over ? "" : "Boost"
      f.bar = charge
      f.lo = 0.03
      f.hi = 1
      return f
    },
    drop() {
      kit.drop()
    },
  }
}
