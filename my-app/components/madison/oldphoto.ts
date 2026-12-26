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
import { probe, romp } from "./romp"

// A shoebox of old photographs with nothing written on the back. Somewhere in town
// there's a spot where each of them lines up.
const { sin, cos, hypot, min, max, floor, ceil, round, PI } = Math
const ALL: [id: string, x: number, z: number, said: string][] = [
  ["north", -1545, -128, "North Hall, with its ivy on"],
  ["lincoln", -1580, -64, "Mr. Lincoln’s view of things"],
  ["science", -1385, -115, "Beside Science Hall"],
  ["obs", -1985, -148, "Up by the observatory"],
  ["flamingos", -1500, -90, "The side of the hill"],
  ["capitol", -150, 14, "The west corner of the Square"],
  ["orpheum", -384, -16, "By the Orpheum"],
  ["topstate", -319.8, -4.6, "The top of State"],
  ["botstate", -1000.3, -20, "The bottom of State"],
  ["fount", -1236, -20, "Library Mall"],
  ["langdon", -872.5, -120.3, "Langdon Street"],
  ["univ", -1083.5, 162.2, "University and Lake"],
  ["linden", -1796.5, -43.8, "Linden Drive"],
  ["randallav", -2021, 148.5, "Randall Avenue"],
  ["carroll", -160.3, 14.8, "Across from the Veterans Museum"],
  ["henry", -471, -9, "Where Henry meets State"],
  ["frances", -945, 0, "Frances Street"],
  ["lakest", -1072, -150, "Lake Street, looking at the lake"],
  ["wis", -149.6, -150.9, "Wisconsin Avenue"],
  ["park", -1340.8, 45.9, "Park Street, by the hill"],
]
const HOT = 24
export function matching(w: Field): Sport {
  const { hands: k } = w,
    // Each one within a ride of the last.
    list: typeof ALL = [],
    first = ALL.filter((a) => a[1] > -1700 && a[1] < -300)
  list.push(first[floor(any(0, first.length))])
  while (list.length < 5) {
    const [, x, z] = list[list.length - 1],
      next = ALL.filter(
        (a) => !list.includes(a) && hypot(a[1] - x, a[2] - z) > 90,
      )
        .sort((a, b) => hypot(a[1] - x, a[2] - z) - hypot(b[1] - x, b[2] - z))
        .slice(0, 4)
    list.push(next[floor(any(0, next.length))])
  }
  const a0 = any(0, 6.28),
    begin: P2 = [list[0][1] + sin(a0) * 150, list[0][2] + cos(a0) * 110],
    r = romp(w, {
      at: begin,
      yaw: a0 + PI,
      run: 11.5,
      sprint: 17,
      far: 6.6,
      up: 3.4,
      jump: 7,
    }),
    { me, f, bits, kit } = r,
    sheet = document.createElement("canvas"),
    c = sheet.getContext?.("2d")
  sheet.width = 340
  sheet.height = 200
  const card = kit.keep(w.engine.panel(sheet, 3.4, 2)),
    pics = list.map(([id]) => {
      const i = new Image()
      i.src = `/imgs/old/${id}.webp`
      return i
    })
  let at = 0,
    left = 200 - edge(60),
    score = 0,
    over = 0,
    drawn = -1,
    big = 1,
    wrong = 0,
    cold = 0,
    near = 0,
    best = 1e9,
    since = 0,
    turn = 0
  w.shout("Where was this taken?")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      since += dt
      const now = list[min(at, list.length - 1)],
        d = hypot(now[1] - me.x, now[2] - me.z)
      r.step(dt, time, 1, !!over)
      if (drawn !== at && at < list.length && pics[at].complete && c) {
        drawn = at
        if (pics[at].width) c.drawImage(pics[at], 0, 0, 340, 200)
        card.fresh()
        turn = 1
      }
      turn = max(0, turn - dt * 1.6)
      cold = max(0, cold - dt)
      if (k.hits && !over && cold <= 0) {
        if (d < HOT) {
          const got =
            120 +
            floor(clamp(1 - d / HOT) * 60) +
            floor(clamp(1 - since / 60) * 120)
          score += got
          best = min(best, d)
          saw(true, 3)
          w.sound("found")
          w.shout(`${now[3]} +${got}`)
          cheer(bits, me.x, me.y + 2, me.z, 26)
          near++
          at++
          since = 0
          cold = 0.8
        } else {
          wrong++
          left -= 6
          cold = 1.4
          saw(false)
          w.sound("buzzer")
          // Warmer or colder, and roughly which way.
          const a = Math.atan2(now[1] - me.x, now[2] - me.z),
            way = [
              "south",
              "southeast",
              "east",
              "northeast",
              "north",
              "northwest",
              "west",
              "southwest",
            ][(round(a / (PI / 4)) + 8) % 8]
          w.shout(
            d > 260
              ? `Not close. Try ${way}`
              : `About ${round(d / 20) * 20} meters ${way}`,
            true,
          )
        }
      }
      if (k.hits2 && !over && at < list.length) {
        at++
        since = 0
        saw(false)
        w.sound("tap")
        w.shout(`Back in the box. That was ${now[3]}`, true)
      }
      if (!over && (at >= list.length || left <= 0)) {
        over = 0.01
        const spare =
          at >= list.length && near === list.length ? floor(left) * 3 : 0
        score += max(0, spare)
        w.sound("bells")
        w.done({
          score,
          text:
            near === 5
              ? "Every one of them matched. It’s all still there, if you stand in the right place."
              : near > 2
                ? "Most of the box, sorted. The rest can stay a mystery."
                : "It’s a different town from down here, isn’t it.",
          rows: [
            ["Matched", `${near} of ${list.length}`],
            ["Closest", best < 1e9 ? `${best.toFixed(1)} meters` : "None"],
            ["Wrong spots", String(wrong)],
          ],
        })
      }
      // Held up in front of the picture. Bigger with E held... no: with the mouse still.
      big = ease(big, me.go > 2 ? 0 : 1, 4, dt)
      const [ex, ey, ez] = f.eye,
        lx = f.look[0] - ex,
        ly = f.look[1] - ey,
        lz = f.look[2] - ez,
        l = hypot(lx, ly, lz) || 1,
        fx = lx / l,
        fy = ly / l,
        fz = lz / l,
        flat = hypot(fx, fz) || 1,
        rx = -fz / flat,
        rz = fx / flat,
        ux = -fy * (fx / flat),
        uy = flat,
        uz = -fy * (fz / flat),
        tall = k.aspect < 1,
        far = 2.6,
        half =
          Math.tan(((tall ? min(68, f.fov * 1.55) : f.fov) * PI) / 360) * far,
        size =
          (tall ? 0.42 * k.aspect * 1.25 : 0.3) * (0.62 + big * 0.38) * half,
        side = tall ? 0 : half * k.aspect - size * 1.9,
        lift = tall ? half * 0.36 : half * 0.3
      card.show(!over && at < list.length)
      card.at(
        ex + fx * far + rx * side + ux * lift,
        ey + fy * far + uy * lift,
        ez + fz * far + rz * side + uz * lift,
        Math.atan2(-fx, -fz) + turn * PI,
        Math.asin(-fy) * -1,
        sin(time * 0.9) * 0.02,
        size,
      )
      bits.draw(dt, -1e9)
      probe.to = { x: now[1], z: now[2] }
      probe.n = d
      f.big = String(score)
      f.small = over
        ? ""
        : `Photo ${min(at + 1, list.length)} of ${list.length}, ${ceil(max(0, left))}s`
      f.main = over ? "" : "It was here"
      f.second = over ? "" : "Next one"
      void cos
      return f
    },
    drop() {
      r.drop()
    },
  }
}
