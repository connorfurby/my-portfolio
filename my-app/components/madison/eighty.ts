import { fromGarage } from "./tuning"
import { bus as model } from "./models"
import { outfit, person } from "./figures"
import { drive as hillRoad } from "./hill"
import { edge, saw } from "./ladder"
import {
  any,
  cheer,
  clamp,
  ease,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { drive, folk, probe, rig, romp, route } from "./romp"

// The 80, from the driver's seat. Nobody remembers a good bus driver. Everybody
// remembers a bad one.
const { sin, cos, max, min, abs, floor, ceil } = Math
export function driving(w: Field): Sport {
  const { hands: k } = w,
    way = route(hillRoad as P2[]),
    stops = [0.09, 0.22, 0.36, 0.5, 0.63, 0.77, 0.92].map((v) => v * way.long),
    r = romp(w, {
      at: way.spot(24).slice(0, 2) as P2,
      yaw: way.spot(24)[2],
      body: null,
      jump: 0,
      far: 14.5,
      up: 7,
      fov: 58,
    }),
    { f, bits, kit } = r,
    body = kit.make(fromGarage("bus", model)),
    c = rig(r, way.spot(24)[2]),
    names = [
      "Park Street",
      "Bascom",
      "the Observatory",
      "Liz Waters",
      "Allen Gardens",
      "Babcock Drive",
      "the end of the line",
    ],
    posts = stops.map((s) => way.spot(s, 5.6)),
    lines = posts.map(([x, z], i) => {
      const n = i === posts.length - 1 ? 0 : 3 + floor(any(0, 4) + edge(3)),
        y = r.ground.low(x, z) ?? r.me.y
      return folk(
        r,
        n,
        Array.from({ length: n }, (_, j): [number, number, number] => [
          x + (j % 4) * 0.8 - 1.2,
          y,
          z + floor(j / 4) * 0.9,
        ]),
        () => person(outfit(floor(any(0, 9000)))),
      )
    })
  posts.forEach(([x, z, a]) =>
    kit
      .make([
        [0, 0, 0, 0.12, 2.9, 0.12, 0x4a4660],
        [0, 2.2, 0, 0.9, 0.9, 0.1, 0xc5203a, 0.5],
        [0, 2.4, 0.06, 0.6, 0.5, 0.02, 0xfff6ec, 0.9],
      ])
      .at(x, r.ground.low(x, z) ?? r.me.y, z, a),
  )
  let s = 24,
    t = 0,
    at = 0,
    score = 0,
    comfort = 100,
    riders = 0,
    carried = 0,
    over = 0,
    was = 0,
    doors = 0,
    late = 0,
    fines = 0,
    moan = 0
  // How long each hop should take: a little less every level.
  const pace = 9.4 + edge(2.2),
    due = stops.map((v) => (v - 24) / pace),
    owed = stops.map((_, i) => (i + 1) * 6.5)
  w.shout("Doors closing")
  return {
    frame(dt, time) {
      if (!over) t += dt
      const [near, off] = way.near(c.x, c.z, s, 40)
      s = near
      const hold = doors > 0 || !!over
      const hit = drive(
        r,
        c,
        dt,
        {
          top: 15.5,
          gas: 5,
          turn: 0.72,
          grip: 7,
          drag: 0.22,
          long: 3.4,
          wide: 1.3,
          hold,
        },
        k,
      )
      if (hold) c.v = ease(c.v, 0, 6, dt)
      if (hit > 2.5) {
        comfort -= hit * 2.4
        r.jolt(0.8)
        saw(false, 2)
        w.sound("crash")
        w.shout("Everybody all right back there?", true)
      }
      // ------------------------------------------------------- how it feels in back
      if (dt) {
        const g = abs(c.v - was) / dt,
          side = abs(c.v * k.x * 0.72 * clamp(c.v / 5))
        moan = max(0, moan - dt)
        const rough = max(0, g - 5.6) * 0.5 + max(0, side - 5.6) * 0.8
        if (rough > 0 && riders && !hold) {
          comfort -= rough * dt * 4
          if (moan <= 0 && rough > 1.2) {
            moan = 2.5
            w.sound("gasp")
            w.shout("Whoa", true)
          }
        }
        if (off > 8.5 && !over) {
          fines += dt
          comfort -= dt * 5
        }
        was = c.v
      }
      // ------------------------------------------------------------------- stops
      const q = stops[at],
        gap = q - s,
        here = abs(gap) < 7 && abs(c.v) < 0.6 && !hold
      if (here && !over) {
        doors = 1.9
        const spare = due[at] + owed[at] - t,
          neat = abs(gap) < 2.6,
          line = lines[at]
        w.sound("hiss")
        const got =
          (neat ? 60 : 30) +
          (spare > 0 ? 60 : max(0, 60 + floor(spare * 6))) +
          line.list.length * 8
        if (spare < 0) late++
        score += got
        saw(spare > 0 && neat, 2)
        const gone =
          at === stops.length - 1 ? riders : min(riders, floor(any(0, 4)))
        riders += line.list.length - gone
        carried += line.list.length
        w.shout(
          `${neat ? "Right at the curb" : "Close enough"}, ${spare > 0 ? "on time" : "late"} +${got}`,
        )
        at++
      } else if (gap < -14 && !over) {
        // Sailed right past them.
        saw(false, 3)
        late++
        comfort -= 8
        w.sound("ouch")
        w.shout(`You drove right past ${names[at]}`, true)
        at++
      }
      doors = max(0, doors - dt)
      lines.forEach((l, i) =>
        l.list.forEach((p, j) => {
          if (i < at - 1 || (i === at - 1 && doors <= 0))
            return p.body.show(false)
          if (i === at - 1)
            l.go(
              p,
              c.x + cos(c.yaw) * 1.2,
              c.z - sin(c.yaw) * 1.2,
              3 + j * 0.2,
              dt,
              0.4,
            )
          else p.yaw = c.yaw + Math.PI + sin(time + p.seed) * 0.3
          l.draw(p, time)
        }),
      )
      const end = () => {
        over = 0.01
        const nice = floor(max(0, comfort) * 4)
        score += nice
        if (comfort > 80) cheer(bits, c.x, c.y + 4, c.z, 40)
        w.sound("bells")
        w.done({
          score,
          text:
            comfort > 85 && !late
              ? "On time at every stop, and somebody in the back is asleep. That’s the highest praise there is."
              : comfort > 50
                ? "They all said thank you getting off. This is Madison. They’d have said it anyway."
                : "Everybody walked home.",
          rows: [
            ["Riders", String(carried)],
            ["Comfort", `${max(0, ceil(comfort))}%`],
            ["Late or missed", String(late)],
          ],
        })
      }
      if (!over && (at >= stops.length || comfort <= 0 || t > 260)) end()
      body.at(
        c.x,
        c.y,
        c.z,
        c.yaw,
        c.pitch,
        c.roll - clamp(k.x * c.v * 0.004, -0.06, 0.06),
      )
      r.look(dt, 14.5, 7, 3)
      bits.draw(dt, -1e9, (put) => {
        const p = posts[at]
        if (p) {
          r.point(
            put,
            p[0],
            p[1],
            r.ground.low(p[0], p[1]) ?? c.y,
            time,
            0xffd04a,
          )
          const [x, z, a] = way.spot(stops[at], 2.4),
            y = r.ground.low(x, z) ?? c.y
          for (let i = 0; i < 26; i++) {
            const e = i / 26,
              l =
                (e < 0.4
                  ? e / 0.4
                  : e < 0.5
                    ? 1
                    : e < 0.9
                      ? 1 - (e - 0.5) / 0.4
                      : 0) *
                  10 -
                5,
              b =
                e < 0.4
                  ? -1.7
                  : e < 0.5
                    ? -1.7 + (e - 0.4) * 34
                    : e < 0.9
                      ? 1.7
                      : 1.7 - (e - 0.9) * 34
            put(
              x + sin(a) * l + cos(a) * b,
              y + 0.1,
              z + cos(a) * l - sin(a) * b,
              0.2,
              abs(stops[at] - s) < 7 ? 0x7ce0a0 : 0xffd04a,
              1,
            )
          }
        }
      })
      const [ax, az] = way.spot(s + 9, 2.4)
      probe.to = { x: ax, z: az }
      probe.yaw = c.yaw
      probe.n = at < stops.length ? stops[at] - s : 0
      const spare = at < stops.length ? due[at] + owed[at] - t : 0
      f.big = String(score)
      f.small = over
        ? ""
        : doors > 0
          ? "Doors open"
          : `${names[at]}, ${max(0, ceil(stops[at] - s))} m. ${spare >= 0 ? `${floor(spare)}s early` : `${ceil(-spare)}s late`}`
      f.bar = clamp(comfort / 100)
      f.lo = 0.5
      f.hi = 1
      f.main = ""
      void fines
      return f
    },
    drop() {
      r.drop()
    },
  }
}
