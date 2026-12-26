import { edge, saw } from "./ladder"
import type { Bit } from "./engine"
import { any, cheer, clamp, type Field, type Sport } from "./play"
import { drive, probe, rig, romp } from "./romp"
import { readNames } from "./streets"

// Ten inches fell overnight. School starts at eight. The blade goes down, the coffee
// goes in the holder, and the whole neighborhood is asleep.
const { hypot, max, min, floor, ceil, sin, cos, abs } = Math
const truck: Bit[] = [
  [0, 0.7, -0.6, 2.3, 1.2, 4.6, 0xf0863a, 0.15],
  [0, 1.9, 0.8, 2.2, 1.1, 1.7, 0xf0863a, 0.15],
  [0, 2.1, 1.1, 2.24, 0.7, 1.2, 0x9ad0f0, 0.5],
  [0, 1.9, -1.6, 2.1, 0.9, 2.4, 0xd8c8b0],
  [0, 3, 0.8, 1.2, 0.16, 0.4, 0xffc53a, 1],
  [0, 0.15, 2.7, 3.6, 1.2, 0.3, 0xffd04a, 0.3],
  [-1.4, 0.15, 2.55, 0.9, 1.2, 0.3, 0xe0b030, 0.3],
  ...[-1, 1].flatMap((x) =>
    [-2, 1.4].map((z): Bit => [x, 0, z, 0.5, 1.1, 1.1, 0x1a1433]),
  ),
  ...[-0.8, 0.8].map((x): Bit => [x, 1.1, 1.86, 0.4, 0.3, 0.06, 0xfff2c0, 1]),
]
const parked: Bit[] = [
  [0, 0.4, 0, 1.9, 0.8, 4, 0x5a6a9a, 0.1],
  [0, 1.2, -0.3, 1.7, 0.7, 2.3, 0x8ac0e0, 0.3],
  [0, 1.9, -0.3, 1.8, 0.3, 2.5, 0xfafcff, 0.4],
  [0, 1.2, 1.4, 1.8, 0.2, 1.3, 0xfafcff, 0.4],
  ...[-0.85, 0.85].flatMap((x) =>
    [-1.3, 1.3].map((z): Bit => [x, 0, z, 0.4, 0.8, 0.8, 0x1a1433]),
  ),
]
const STREETS = [
    "Langdon St",
    "W Gilman St",
    "N Henry St",
    "N Carroll St",
    "Wisconsin Ave",
  ],
  BOX = [-860, -330, -330, -60]
export function plowing(w: Field): Sport {
  const { hands: k } = w,
    r = romp(w, {
      at: [-800, -112],
      yaw: 1.2,
      body: null,
      jump: 0,
      far: 10.5,
      up: 6.4,
      fov: 58,
      leash: 620,
    }),
    { f, bits, kit } = r,
    body = kit.make(truck),
    c = rig(r, 1.2),
    white = kit.swarm(1500),
    // Every patch still to do: where, how deep, and how wide the pile beside it.
    snow: { x: number; y: number; z: number; deep: number; s: number }[] = [],
    cars: {
      x: number
      y: number
      z: number
      yaw: number
      hit: number
      prop: ReturnType<typeof kit.make>
    }[] = [],
    long = 165
  let ready = false,
    all = 1,
    t = 0,
    done = 0,
    over = 0,
    bumps = 0,
    said = 0,
    buried = 0,
    dig = 0
  void fetch("/map/streets.bin")
    .then((v) => v.arrayBuffer())
    .then((b) => {
      for (const s of readNames(b).filter((s) => STREETS.includes(s.name)))
        for (let i = 1; i < s.line.length; i++) {
          const [ax, az] = s.line[i - 1],
            [bx, bz] = s.line[i],
            l = hypot(bx - ax, bz - az),
            dx = (bx - ax) / l,
            dz = (bz - az) / l
          for (let q = 0; q < l; q += 3.1) {
            const x = ax + dx * q,
              z = az + dz * q
            if (x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) continue
            const y = r.ground.low(x, z)
            if (y === null || snow.length > 640) continue
            for (const u of [-1.6, 1.6]) {
              const px = x - dz * u,
                pz = z + dx * u
              if (snow.some((o) => hypot(o.x - px, o.z - pz) < 1.9)) continue
              snow.push({ x: px, y, z: pz, deep: 1, s: any(0, 9) })
            }
            // Somebody didn't move their car.
            if (
              Math.random() < 0.045 + edge(0.045) &&
              cars.length < 26 &&
              r.far(x, z) > 14
            ) {
              const side = Math.random() < 0.5 ? 1 : -1,
                u = s.half - 0.3
              cars.push({
                x: x - dz * u * side,
                y,
                z: z + dx * u * side,
                yaw: Math.atan2(dx, dz),
                hit: 0,
                prop: kit.make(parked),
              })
            }
          }
        }
      // Out on the street, pointing along it, in the clear.
      const near = snow
        .map((q, i) => [hypot(q.x - c.x, q.z - c.z), i])
        .sort((a, b) => a[0] - b[0])
      for (const [, i] of near) {
        const q = snow[i],
          n = snow[i + 2]
        if (!n || hypot(n.x - q.x, n.z - q.z) > 5) continue
        // With a good stretch of it still to do ahead.
        const on = snow[i + 24]
        if (!on || hypot(on.x - q.x, on.z - q.z) < 28) continue
        if (hypot(on.x - q.x, on.z - q.z) > 46) continue
        if (cars.some((v) => hypot(v.x - q.x, v.z - q.z) < 7)) continue
        c.x = q.x
        c.y = q.y
        c.z = q.z
        c.yaw = Math.atan2(n.x - q.x, n.z - q.z)
        r.cam = c.yaw
        break
      }
      all = max(1, snow.length)
      ready = true
    })
    .catch(() => (ready = true))
  w.engine.empty([BOX[0] - 40, BOX[1] + 60, BOX[2] - 30, BOX[3] + 30])
  const clock = () => {
    const m = 6 * 60 + 15 + (t / long) * 105
    return `${floor(m / 60)}:${String(floor(m % 60)).padStart(2, "0")}`
  }
  w.shout("Blade down")
  return {
    frame(dt, time) {
      if (!over && ready) t += dt
      const hit = drive(
        r,
        c,
        dt,
        {
          top: 14.5 - (dig > 0.2 ? 3 : 0),
          gas: 7.5,
          turn: 1.25,
          grip: 3.2,
          drag: 0.4,
          long: 2.4,
          wide: 1.2,
          hold: !!over || !ready,
        },
        k,
      )
      if (hit > 5) {
        r.jolt(0.5)
        w.sound("thud")
      }
      // ------------------------------------------------------------- the blade
      let n = 0
      const bx = c.x + sin(c.yaw) * 2.7,
        bz = c.z + cos(c.yaw) * 2.7
      dig = max(0, dig - dt * 2)
      for (const s of snow) {
        if (!s.deep || over) continue
        const dx = s.x - bx,
          dz = s.z - bz
        if (abs(dx) > 3 || abs(dz) > 3) continue
        const side = dx * cos(c.yaw) - dz * sin(c.yaw),
          fore = dx * sin(c.yaw) + dz * cos(c.yaw)
        if (abs(side) < 2 && abs(fore) < 1.3 && c.v > 0.8) {
          s.deep = 0
          done++
          dig = min(1, dig + 0.35)
          n++
          for (let i = 0; i < 3; i++)
            bits.add(
              s.x,
              s.y + 0.5,
              s.z,
              cos(c.yaw) * -any(3, 7),
              any(2, 5),
              sin(c.yaw) * any(3, 7),
              0xfafcff,
              0.34,
              0.8,
            )
        }
      }
      if (n && Math.random() < 0.3) w.sound("snow")
      const share = done / all
      if (floor(share * 4) > said && !over) {
        said = floor(share * 4)
        saw(true, 3)
        w.sound("found")
        w.shout(
          ["", "A quarter done", "Halfway", "Nearly there", "Every inch of it"][
            said
          ],
        )
      }
      for (const v of cars) {
        v.prop.at(
          v.x,
          v.y,
          v.z,
          v.yaw,
          0,
          v.hit ? sin(v.hit * 30) * 0.06 * v.hit : 0,
        )
        v.hit = max(0, v.hit - dt)
        if (!over && !v.hit && hypot(v.x - c.x, v.z - c.z) < 2.9) {
          v.hit = 1.4
          bumps++
          t += 4
          c.v *= -0.4
          saw(false, 2)
          r.jolt(0.8)
          w.sound("alarm")
          w.shout("That’s going to leave a note. Four minutes", true)
          const a = Math.atan2(c.x - v.x, c.z - v.z)
          c.x += sin(a) * 0.8
          c.z += cos(a) * 0.8
        }
      }
      if (!over && ready && (t >= long || done >= all)) {
        over = 0.01
        buried = all - done
        const score = floor(share * 100)
        if (share > 0.8) cheer(bits, c.x, c.y + 3, c.z, 40)
        w.sound("bells")
        w.done({
          score,
          text:
            share >= 1
              ? "Bare pavement, curb to curb. Eleven people have come out to complain about their driveways."
              : share > 0.7
                ? "Buses are running. Nobody will ever know it was you."
                : share > 0.4
                  ? "Some of it’s clear. The rest of it’s a snow day, and there are children who’d like to shake your hand."
                  : "Classes are canceled. You’re a hero for the wrong reasons.",
          rows: [
            ["Cleared", `${score}%`],
            ["Parked cars met", String(bumps)],
            ["Finished at", clock()],
          ],
        })
      }
      body.at(
        c.x,
        c.y,
        c.z,
        c.yaw,
        c.pitch,
        c.roll + sin(time * 30) * 0.006 * c.v * 0.1,
      )
      r.look(dt, 10.5 + c.v * 0.15, 6.4, 3)
      // Nearest first is plenty: past eighty metres it's the ground's own white.
      let m = 0
      for (const s of snow) {
        if (m > 1490) break
        const d = hypot(s.x - c.x, s.z - c.z)
        if (d > 105) continue
        if (s.deep) {
          white.set(m++, s.x, s.y - 1 + sin(s.s) * 0.12, s.z, 3, 0xfafcff, 0.5)
          if (d < 50)
            white.set(
              m++,
              s.x + sin(s.s) * 0.8,
              s.y - 0.08,
              s.z + cos(s.s) * 0.8,
              1.5,
              0xe8f0fc,
              0.45,
            )
        }
      }
      white.draw(m)
      let to: (typeof snow)[0] | null = null
      for (const s of snow) {
        if (!s.deep) continue
        const v =
          hypot(s.x - c.x, s.z - c.z) -
          ((s.x - c.x) * sin(c.yaw) + (s.z - c.z) * cos(c.yaw)) * 0.6
        if (
          !to ||
          v <
            hypot(to.x - c.x, to.z - c.z) -
              ((to.x - c.x) * sin(c.yaw) + (to.z - c.z) * cos(c.yaw)) * 0.6
        )
          to = s
      }
      bits.draw(dt, -1e9, (put) => {
        if (to && hypot(to.x - c.x, to.z - c.z) > 16)
          r.point(put, to.x, to.z, to.y, time, 0x7ab8ff)
        const on = floor(time * 5) % 2
        put(
          c.x + (on ? 0.4 : -0.4) * cos(c.yaw),
          c.y + 3.3,
          c.z,
          0.3,
          0xffb03a,
          1,
        )
      })
      probe.to = to
      probe.yaw = c.yaw
      f.big = `${floor(share * 100)}%`
      f.small = over
        ? ""
        : `${clock()} a.m.${buried ? "" : `, ${ceil(max(0, long - t))}s to eight`}`
      f.bar = clamp(share)
      f.lo = 0.99
      f.hi = 1
      f.main = ""
      return f
    },
    drop() {
      w.engine.empty(null)
      r.drop()
    },
  }
}
