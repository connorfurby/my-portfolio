import { fromGarage } from "./tuning"
import type { Bit } from "./engine"
import { edge, saw } from "./ladder"
import { empty, speedboat } from "./models"
import {
  any,
  cheer,
  clamp,
  ease,
  posed,
  wrap,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { drive, probe, rig, romp } from "./romp"
import type { Ground } from "./walk"

// Bozho: friendly, enormous, and photographed properly exactly never. The sonar says
// where something is. It doesn't say what.
const { sin, cos, hypot, atan2, max, min, abs, floor, ceil, PI } = Math
const MID: P2 = [-1240, -900],
  REACH = 520,
  G = 0x3aa06a,
  L = 0x7ad08a
const hump: Bit[] = [
    [0, -1.6, 0, 1.5, 2.6, 3, G, 0.2],
    [0, 0.5, 0, 1.2, 0.8, 2.2, G, 0.2],
    [0, 1.2, 0, 0.3, 0.6, 1.5, 0xffb03a, 0.5],
    [0, -1.6, 0, 1.54, 1.4, 2.4, L, 0.25],
  ],
  head: Bit[] = [
    [0, -1.6, 0, 1.1, 4.4, 1.1, G, 0.2],
    [0, -1.6, 0.42, 0.8, 4.4, 0.4, L, 0.25],
    [0, 2.6, 0.5, 1.4, 1.1, 2, G, 0.25],
    [0, 2.6, 1.5, 1.1, 0.7, 0.8, L, 0.3],
    [-0.5, 3.6, 0.6, 0.4, 0.5, 0.4, 0xfffbe8, 0.8],
    [0.5, 3.6, 0.6, 0.4, 0.5, 0.4, 0xfffbe8, 0.8],
    [-0.5, 3.7, 0.82, 0.18, 0.26, 0.06, 0x1a1433],
    [0.5, 3.7, 0.82, 0.18, 0.26, 0.06, 0x1a1433],
    [0, 3.7, -0.3, 0.2, 0.7, 0.8, 0xffb03a, 0.5],
  ],
  log: Bit[] = [
    [0, -0.4, 0, 0.8, 0.8, 5, 0x6a4a34],
    [0.5, 0, 1, 0.5, 0.3, 0.3, 0x6a4a34],
  ]
export function pinging(w: Field): Sport {
  const { engine: e, hands: k } = w,
    // Anywhere deep enough to float is floor.
    wet = (x: number, z: number) =>
      e.height(x, z) < -0.9 || z < -460 ? 0.1 : null,
    sea = { floor: wet, low: wet, over: wet } as unknown as Ground,
    r = romp(w, {
      at: [-1240, -420],
      yaw: PI,
      body: null,
      jump: 0,
      far: 10,
      up: 4.6,
      fov: 60,
      ground: sea,
    }),
    { f, bits, kit } = r,
    hull = kit.make(fromGarage("boat", empty(speedboat))),
    skipper = kit.figure(w.body),
    sp = posed(0.8),
    c = rig(r, PI),
    neck = kit.make(head),
    back = [0, 1, 2].map(() => kit.make(hump)),
    logs = Array.from({ length: 3 + floor(edge(4)) }, () => ({
      x: MID[0] + any(-REACH, REACH) * 0.8,
      z: MID[1] + any(-REACH, REACH) * 0.6,
      prop: kit.make(log),
      yaw: any(0, 6),
      seen: false,
    })),
    many = 4
  c.x = r.me.x = -1240
  c.z = r.me.z = -420
  c.y = r.me.y = 0.1
  const B = {
    x: MID[0] + any(-160, 160),
    z: MID[1] + any(-60, 60),
    yaw: any(0, 6),
    up: 0,
    stay: 0,
    calm: 1,
    turn: 0,
  }
  let look = PI,
    t = 0,
    ring = -1,
    rx = 0,
    rz = 0,
    cool = 0,
    score = 0,
    got = 0,
    over = 0,
    flash = 0,
    aim_ = 0,
    best = 0,
    pings = 0
  const long = 185 - edge(35),
    blips: { x: number; z: number; t: number; big: boolean }[] = []
  w.shout("It’s down there somewhere")
  return {
    frame(dt, time) {
      if (!over) t += dt
      flash = max(0, flash - dt * 2)
      const up = k.second && !over
      aim_ = ease(aim_, up ? 1 : 0, 9, dt)
      drive(
        r,
        c,
        dt,
        {
          top: 21,
          gas: 9,
          turn: 1.15,
          grip: 1.7,
          drag: 0.35,
          long: 2.4,
          wide: 1,
          hold: !!over,
        },
        { x: k.x, y: up ? min(0, k.y) : k.y },
      )
      const d0 = hypot(c.x - MID[0], c.z - MID[1])
      if (d0 > REACH + 120) {
        c.x += ((MID[0] - c.x) / d0) * 9 * dt
        c.z += ((MID[1] - c.z) / d0) * 9 * dt
      }
      // ------------------------------------------------------------- Bozho
      const d = hypot(B.x - c.x, B.z - c.z)
      B.turn += (any(-1, 1) - B.turn) * dt
      const shy = d < 46 && abs(c.v) > 12
      if (B.up > 0.5 && shy) B.calm -= dt * (0.7 + edge(0.6))
      else B.calm = min(1, B.calm + dt * 0.12)
      if (B.stay <= 0 && d < 62 && B.calm > 0.6 && !over) {
        // Curious. Comes up for a look.
        B.stay = 7.5 - edge(2.5)
        w.sound("bubbles")
        w.sound("bellow")
        w.shout("There")
      }
      B.stay = max(0, B.stay - dt * (B.calm < 0.2 ? 6 : 1))
      B.up = ease(B.up, B.stay > 0 ? 1 : 0, 2.2, dt)
      const pace = B.stay > 0 ? 2.6 : 7 + edge(5),
        home = atan2(MID[0] - B.x, MID[1] - B.z)
      if (hypot(B.x - MID[0], B.z - MID[1]) > REACH * 0.7)
        B.yaw = wrap(B.yaw + wrap(home - B.yaw) * dt)
      else B.yaw = wrap(B.yaw + B.turn * dt * 0.8)
      B.x += sin(B.yaw) * pace * dt
      B.z += cos(B.yaw) * pace * dt
      const deep = (1 - B.up) * 6.4
      neck.at(
        B.x,
        -deep + sin(time * 1.4) * 0.2,
        B.z,
        B.yaw + sin(time * 0.8) * 0.4,
      )
      back.forEach((p, i) => {
        const q = 3.6 + i * 3.7
        p.at(
          B.x - sin(B.yaw) * q,
          -deep - 0.3 - i * 0.25 + sin(time * 1.8 - i) * 0.55,
          B.z - cos(B.yaw) * q,
          B.yaw,
        )
      })
      if (B.up > 0.3 && Math.random() < 0.4)
        bits.add(
          B.x + any(-2, 2),
          0.1,
          B.z + any(-2, 2),
          any(-1, 1),
          any(1, 3),
          any(-1, 1),
          0xe8f8ff,
          0.2,
          0.7,
        )
      // ------------------------------------------------------------- sonar
      cool = max(0, cool - dt)
      if (k.hits && !up && cool <= 0 && !over) {
        ring = 0
        rx = c.x
        rz = c.z
        cool = 2.6
        pings++
        w.sound("pip")
      }
      if (ring >= 0) {
        const was = ring
        ring += dt * 170
        const hit = (x: number, z: number, big: boolean) => {
          const q = hypot(x - rx, z - rz)
          if (q > was && q <= ring) {
            blips.push({ x: x + any(-7, 7), z: z + any(-7, 7), t: 0, big })
            w.sound(big ? "thump" : "tick")
          }
        }
        hit(B.x, B.z, true)
        logs.forEach((l) => hit(l.x, l.z, Math.random() < edge(0.6)))
        if (ring > 380) ring = -1
      }
      blips.forEach((b) => (b.t += dt))
      while (blips[0]?.t > 6) blips.shift()
      logs.forEach((l) => {
        l.prop.at(
          l.x,
          sin(time + l.yaw) * 0.12,
          l.z,
          l.yaw,
          0,
          sin(time * 0.7) * 0.1,
        )
        if (!over && hypot(l.x - c.x, l.z - c.z) < 3.4 && abs(c.v) > 3) {
          c.v *= -0.4
          r.jolt(0.8)
          saw(false)
          w.sound("thud")
          w.shout("Not Bozho. A log", true)
          t += 4
          l.x += sin(c.yaw) * 6
          l.z += cos(c.yaw) * 6
        }
      })
      // ----------------------------------------------------------- the camera
      const off = abs(wrap(atan2(B.x - c.x, B.z - c.z) - r.cam)),
        fair =
          B.up > 0.55 && d < 60 && off < 0.34
            ? clamp(1 - off / 0.34) * 0.45 + clamp(1 - abs(d - 16) / 44) * 0.55
            : 0
      if (k.hits && up && flash <= 0.2 && !over) {
        flash = 1
        w.sound("click")
        if (fair > 0) {
          got++
          const v = floor(100 + fair * 200)
          score += v
          best = max(best, v)
          saw(true, 3)
          w.sound("found")
          w.shout(
            got === many ? "They’ll have to believe that one" : `Got it +${v}`,
          )
          cheer(bits, c.x, 3, c.z, 20)
          // Off somewhere else, quick.
          B.stay = 0
          B.calm = 0
          const a = any(0, 6.28)
          setAway(a)
        } else w.shout("Mostly water, that one", true)
      }
      if (!over && (got >= many || t >= long)) {
        over = 0.01
        const spare = got >= many ? floor((long - t) * 5) : 0
        score += spare
        w.sound("all")
        w.done({
          score,
          text:
            got >= many
              ? "Four pictures, all in focus. Nobody at the paper will run them."
              : got
                ? "One more grainy picture for the album."
                : "It was there. You heard it. Everybody heard it.",
          rows: [
            ["Pictures", `${got} of ${many}`],
            ["Best one", String(best)],
            ["Pings", String(pings)],
            ["Time", `${floor(t)}s`],
          ],
        })
      }
      // ------------------------------------------------------------- the boat
      const y = 0.15 + sin(time * 1.5) * 0.07
      hull.at(
        c.x,
        y,
        c.z,
        c.yaw,
        -min(0.12, abs(c.v) * 0.007),
        -k.x * min(0.2, c.v * 0.012),
      )
      sp.x = c.x + cos(c.yaw) * 0.4
      sp.y = sp.floor = y + 0.55
      sp.z = c.z - sin(c.yaw) * 0.4
      sp.yaw = up ? r.cam : c.yaw
      sp.swing = up ? [0, 0, 1.6, 1.6, 0, 0] : [0, 0, 1.1, 1.1, 0, 0]
      skipper.pose(sp)
      hull.show(aim_ < 0.5)
      skipper.show(aim_ < 0.5)
      if (abs(c.v) > 4 && Math.random() < 0.7)
        bits.add(
          c.x - sin(c.yaw) * 3.4,
          0.2,
          c.z - cos(c.yaw) * 3.4,
          any(-2, 2),
          any(1, 3),
          any(-2, 2),
          0xf0fcff,
          0.24,
          0.7,
        )
      if (aim_ > 0.5) {
        // Looking round with the camera up doesn't turn the boat.
        look = wrap(look - k.dx * 2.2 - k.x * dt * 1.1)
        r.cam = look
        f.eye = [c.x, 2.4, c.z]
        f.look = [c.x + sin(look) * 8, 2.1, c.z + cos(look) * 8]
        f.fov = 40
      } else {
        look = r.cam
        f.fov = 60
        r.look(dt, 10 + abs(c.v) * 0.16, 4.6, 3)
      }
      bits.draw(dt, -1e9, (put) => {
        if (ring >= 0)
          for (let i = 0; i < 90; i++)
            put(
              rx + sin(i * 0.0698) * ring,
              0.25,
              rz + cos(i * 0.0698) * ring,
              0.5 + ring * 0.006,
              0x7addd6,
              1,
            )
        for (const b of blips) {
          const s = 1 - b.t / 6,
            n = b.big ? 14 : 8
          for (let i = 0; i < n; i++)
            put(
              b.x + sin((i / n) * 6.28) * (b.big ? 5 : 2.6),
              0.4,
              b.z + cos((i / n) * 6.28) * (b.big ? 5 : 2.6),
              0.9 * s,
              b.big ? 0xffd04a : 0x7addd6,
              1,
            )
          for (let i = 0; i < 6; i++)
            put(b.x, 1 + i * 1.6, b.z, 0.6 * s, b.big ? 0xffd04a : 0x7addd6, 1)
        }
      })
      probe.to = { x: B.x, z: B.z }
      probe.yaw = up ? r.cam : c.yaw
      probe.n = B.up > 0.5 && d < 55 ? 1 + fair : 0
      f.big = String(score)
      f.small = over
        ? ""
        : `${got} of ${many} pictures, ${ceil(max(0, long - t))}s${B.up > 0.5 ? (shy ? ". Slow down, it’s shy" : ". Camera, quick") : ""}`
      f.main = over ? "" : up ? "Take it" : cool > 0 ? "" : "Ping"
      f.second = over ? "" : "Camera"
      f.bar = up ? fair : cool > 0 ? 1 - cool / 2.6 : -1
      f.lo = up ? 0.5 : 0.98
      f.hi = 1
      return f
    },
    drop() {
      r.drop()
    },
  }
  function setAway(a: number) {
    B.yaw = a
    B.x = MID[0] + sin(a) * any(120, 330)
    B.z = MID[1] + cos(a) * any(90, 260)
  }
}
