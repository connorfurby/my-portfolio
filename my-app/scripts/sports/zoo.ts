// Bots for the photo safari and the feeding train: that they end, and that a
// good shift and a bad one are far enough apart.
//     scripts/dev/sim.sh scripts/sports/zoo.ts
import { play } from "./rig"
import { choose, step } from "../../components/madison/ladder"
import { airNow } from "../../components/madison/openair"
import { feeding } from "../../components/madison/feed"
import { safari } from "../../components/madison/safari"
import { outdoors, STAND } from "../../components/madison/outdoors"

const rnd = (n: number) => (Math.random() * 2 - 1) * n,
  { atan2, hypot, PI, max, min } = Math,
  wrap = (a: number) => ((((a + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI,
  lean = (v: number, k = 6) => max(-1, min(1, v * k))
for (const level of [1, 5, 10])
  for (const skill of [0.95, 0.5, 0.1]) {
    choose("safari", level)
    step("safari", level)
    const [X, Y, Z] = outdoors.prairie.room().place!,
      done = new Set<unknown>()
    let aim: { x: number; y: number; z: number } | null = null,
      since = 0,
      off = [0, 0]
    play(`safari ${level} ${skill}`, safari, (f, t) => {
      const all = airNow()!.fauna.all()
      since += 1 / 60
      if (!aim || since > 12) {
        const left = all
          .filter((o) => !done.has(o) && hypot(o.x - X - 10, o.z - Z + 9) < 36)
          .sort((a, b) => b.b.rare - a.b.rare)
        aim = left[0] ?? null
        since = 0
        off = [rnd(1 - skill) * 0.08, rnd(1 - skill) * 0.05]
      }
      if (!aim) return {}
      const dx = aim.x - X - STAND[0],
        dz = aim.z - Z - STAND[2],
        dy = aim.y + 0.4 - Y - STAND[1] - 1.6,
        yaw = atan2(f.look[0] - f.eye[0], f.look[2] - f.eye[2]),
        pitch = atan2(
          f.look[1] - f.eye[1],
          hypot(f.look[0] - f.eye[0], f.look[2] - f.eye[2]),
        ),
        a = wrap(atan2(dx, dz) - yaw) + off[0],
        b = atan2(dy, hypot(dx, dz)) - pitch + off[1],
        on = Math.abs(a) < 0.1 || (f.main !== "" && f.fov < 45)
      const full =
        f.bar > 0.5 - (1 - skill) * 0.4 || f.fov < 9 + (1 - skill) * 20
      if (on && f.fov < 45 && full && t > 1) {
        done.add(aim)
        aim = null
        return {}
      }
      return { x: -lean(a), y: lean(b), main: on }
    })
  }
for (const level of [1, 5, 10])
  for (const skill of [0.95, 0.6, 0.2]) {
    choose("feed", level)
    step("feed", level)
    let last = 0
    play(`feed ${level} ${skill}`, feeding, (f, t) => {
      // Looks straight in and part way down, and reads what the line says.
      const m = /hungry for (\w+)/.exec(f.small),
        want = m ? ["fish", "greens", "meat", "bugs"].indexOf(m[1]) : -1,
        slow = Math.sin(t * 0.8) * 0.5,
        go = want >= 0 && t - last > 1.4 / skill && Math.random() < 0.2
      if (go) last = t
      return {
        y: f.look[1] - f.eye[1] > -1.6 + slow ? -0.4 : 0.3,
        pick: want >= 0 ? (Math.random() < skill ? want : 0) : undefined,
        main: go,
      }
    })
  }
