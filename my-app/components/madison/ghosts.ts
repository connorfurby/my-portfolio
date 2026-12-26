import type { Bit, Limb } from "./engine"
import { edge, saw } from "./ladder"
import { goose, outfit, person } from "./figures"
import { any, clamp, ease, wrap, type Field, type P2, type Sport } from "./play"
import { folk, probe, romp } from "./romp"

// The late tour. Everybody on it is invented, and most of them are only here because
// of a missed deadline. You have to be near to see them, and slow to stay near.
const { sin, cos, hypot, atan2, max, min, abs, floor, ceil } = Math
const WHO: [name: string, line: string][] = [
  ["The Overdue Book", "Due back in 1931"],
  ["Somebody’s 8 a.m.", "He still thinks he can make it"],
  ["The Last Typist", "Four hundred pages, one ribbon"],
  ["A Very Old Freshman", "Undeclared"],
  ["The Fourth Oar", "The other three went ahead"],
  ["The Umbrella", "Lost in a wind tunnel of a mall"],
  ["The Night Janitor", "He’s only looking for the light switch"],
  ["The Extension", "Granted, and granted, and granted"],
  ["A Goose, Deceased", "No friendlier"],
  ["The Group Project", "There were four of them once"],
  ["Lot 60", "He knows he parked it here"],
  ["The Second Chair", "She waited on the Terrace all night"],
]
// The same person, with the color gone out of them.
const pale = (l: Limb[], ink: number): Limb[] =>
  l.map((b) => ({
    ...b,
    bits: b.bits.map((v): Bit => {
      const g =
        ((v[6] >> 16) & 255) * 0.3 +
        ((v[6] >> 8) & 255) * 0.59 +
        (v[6] & 255) * 0.11
      return [v[0], v[1], v[2], v[3], v[4], v[5], g > 90 ? ink : 0x3a5a78, 0.85]
    }),
  }))
export function haunting(w: Field): Sport {
  const { hands: k } = w,
    r = romp(w, {
      at: [-1236, -74],
      yaw: 2.6,
      run: 5.4,
      sprint: 8.6,
      far: 6,
      up: 3,
      jump: 0,
      leash: 230,
    }),
    { me, f, bits, kit } = r,
    many = 8,
    cast = [...WHO].sort(() => Math.random() - 0.5).slice(0, many),
    homes = r.strew(many, [-1290, -62], 128, 25, 22),
    them = folk(r, many, homes, (i) =>
      pale(
        cast[i][0].includes("Goose")
          ? goose
          : person(outfit(floor(any(0, 9000)))),
        i % 3 ? 0x9fdcf0 : 0xc0f0d8,
      ),
    ),
    each = them.list.map((q, i) => ({
      q,
      name: cast[i],
      home: [q.x, q.z] as P2,
      got: false,
      show: 0,
      gone: 0,
      mad: i < edge(3.4),
    })),
    lamp = kit.make([
      [0, 0, 0, 0.26, 0.2, 0.14, 0x1a1433],
      [0, 0.04, 0.1, 0.13, 0.13, 0.08, 0x8ad0f0, 0.8],
      [0.08, 0.2, 0, 0.1, 0.07, 0.08, 0xffffff, 1],
    ])
  let film = 14 - floor(edge(3.4)),
    left = 170 - edge(30),
    score = 0,
    over = 0,
    aim_ = 0,
    flash = 0,
    got = 0,
    best = 0,
    near = 1e9,
    fled = 0
  w.shout("Bring a sweater")
  const end = (text: string) => {
    if (over) return
    over = 0.01
    score += got === many ? film * 40 + floor(left) * 2 : 0
    w.sound("bells")
    w.done({
      score,
      text,
      rows: [
        ["Photographed", `${got} of ${many}`],
        ["Best picture", String(best)],
        ["Scared off", String(fled)],
        ["Film left", String(film)],
      ],
    })
  }
  return {
    frame(dt, time) {
      if (!over) left -= dt
      flash = max(0, flash - dt * 2.4)
      const up = k.second && !over
      aim_ = ease(aim_, up ? 1 : 0, 10, dt)
      r.step(dt, time, up ? 0.4 : 1, !!over)
      // ------------------------------------------------------------- them
      near = 1e9
      let shot: { a: (typeof each)[0]; v: number } | null = null,
        to: (typeof each)[0] | null = null
      for (const a of each) {
        const { q } = a,
          d = r.far(q.x, q.z)
        if (a.got) a.gone = min(1, a.gone + dt * 0.7)
        if (!a.got && d < near) {
          near = d
          to = a
        }
        a.show = ease(a.show, !a.got && d < 21 ? 1 : 0, 3, dt)
        if (!a.got && !over) {
          // They don't mind company. They mind running.
          if (d < 10 && me.go > 6.2 && !a.mad) {
            const s = r.open(
              a.home[0] + any(-30, 30),
              a.home[1] + any(-30, 30),
              9,
            )
            if (s) {
              for (let i = 0; i < 16; i++)
                bits.add(
                  q.x,
                  q.y + 1,
                  q.z,
                  any(-2, 2),
                  any(0, 3),
                  any(-2, 2),
                  0x9fdcf0,
                  0.16,
                  1,
                  -1,
                )
              q.x = s[0]
              q.y = s[1]
              q.z = s[2]
              fled++
              w.sound("gasp")
              w.shout("Too loud. It’s gone somewhere else", true)
            }
          } else if (a.mad && d < 16) {
            them.go(q, me.x, me.z, 2.7 + edge(1.3), dt, 0.3)
            if (d < 1.3) {
              film = max(0, film - 1)
              r.knock(q.x, q.z, 6)
              saw(false, 2)
              w.sound("screech")
              w.shout("Cold hands. You dropped a picture", true)
              const s = r.open(a.home[0], a.home[1], 6)
              if (s) [q.x, q.y, q.z] = s
            }
          } else them.amble(q, dt, a.home, 7, 0.9)
        }
        // How good the picture would be from here.
        const off = abs(wrap(atan2(q.x - me.x, q.z - me.z) - r.cam))
        if (
          !a.got &&
          a.show > 0.5 &&
          d < 15 &&
          off < 0.3 &&
          r.sees(me.x, me.z, me.y, q.x, q.z, q.y)
        ) {
          const v =
            clamp(1 - off / 0.3) * 0.5 + clamp(1 - abs(d - 4.5) / 9) * 0.5
          if (!shot || v > shot.v) shot = { a, v }
        }
        const s = a.show * (1 - a.gone)
        q.body.show(
          s > 0.08 && (s > 0.6 || floor(time * 14 + q.seed) % 3 < s * 3),
        )
        const y = q.y
        q.y = y + 0.35 + sin(time * 1.6 + q.seed) * 0.16 + a.gone * 4
        them.draw(
          q,
          time,
          { pace: 0, wave: a.gone > 0 ? 1 : 0 },
          {
            swing: [
              0,
              sin(time + q.seed) * 0.1,
              0.7 + sin(time * 1.3) * 0.2,
              0.6,
              0.15,
              -0.1,
            ],
          },
        )
        q.y = y
        if (s > 0.3 && Math.random() < 0.3)
          bits.add(
            q.x + any(-0.4, 0.4),
            q.y + any(0, 1),
            q.z + any(-0.4, 0.4),
            0,
            any(0.3, 1),
            0,
            0x9fdcf0,
            0.09,
            1,
            -0.3,
          )
      }
      // ------------------------------------------------------- the picture
      if (k.hits && up && film > 0 && !over && flash <= 0.2) {
        film--
        flash = 1
        w.sound("click")
        w.engine.flash(
          me.x + sin(r.cam) * 2,
          me.y + 2,
          me.z + cos(r.cam) * 2,
          0xffffff,
          26,
          0.3,
        )
        if (shot) {
          const v = floor(60 + shot.v * 140)
          shot.a.got = true
          got++
          score += v
          best = max(best, v)
          saw(true, 3)
          w.sound("found")
          w.shout(`${shot.a.name[0]} +${v}`)
        } else {
          saw(false)
          w.shout("A very nice picture of the dark", true)
        }
      }
      if (!over && got === many)
        end(
          "All of them, in focus. The last tour of the night just got a slideshow.",
        )
      if (!over && film <= 0 && flash < 0.3)
        end(
          "Out of film. They’ll all be here tomorrow. They’ve got nowhere to be.",
        )
      if (!over && left <= 0)
        end("The bell tower rang and they went wherever it is they go.")
      // -------------------------------------------------------- the camera
      const cx = me.x + sin(r.cam) * 0.6,
        cz = me.z + cos(r.cam) * 0.6
      lamp.at(
        me.x + sin(me.yaw) * 0.45,
        me.y + 1.1 + aim_ * 0.3,
        me.z + cos(me.yaw) * 0.45,
        me.yaw,
      )
      if (aim_ > 0.5) {
        me.yaw = r.cam
        f.eye = [cx, me.y + 1.62, cz]
        f.look = [cx + sin(r.cam) * 6, me.y + 1.5, cz + cos(r.cam) * 6]
        f.fov = 44
      } else f.fov = 58
      r.show(aim_ <= 0.5)
      lamp.show(aim_ <= 0.5)
      const chill = clamp(1 - (near - 4) / 60)
      if (chill > 0.4 && Math.random() < chill * dt * 6)
        bits.add(
          me.x + sin(me.yaw) * 0.4,
          me.y + 1.5,
          me.z + cos(me.yaw) * 0.4,
          sin(me.yaw),
          0.4,
          cos(me.yaw),
          0xe8f4ff,
          0.14,
          0.9,
          -0.2,
        )
      bits.draw(dt, -1e9)
      if (to) probe.to = { x: to.q.x, z: to.q.z }
      probe.n = shot ? shot.v : 0
      f.big = String(score)
      f.small = over
        ? ""
        : `${got} of ${many}, ${film} pictures left, ${ceil(max(0, left))}s${up ? "" : chill > 0.75 ? ". It’s freezing here" : chill > 0.45 ? ". Getting colder" : ""}`
      f.main = over ? "" : up ? "Take it" : ""
      f.second = over ? "" : "Camera"
      f.bar = up ? (shot?.v ?? 0) : chill
      f.lo = up ? 0.6 : 0.75
      f.hi = 1
      void [hypot, cos]
      return f
    },
    drop() {
      r.drop()
    },
  }
}
