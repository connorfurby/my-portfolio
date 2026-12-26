import type { Bit } from "./engine"
import { den } from "./den"
import { edge, saw } from "./ladder"
import { any, cheer, clamp, type Field, type P2, type Sport } from "./play"
import { beam, folk, lit, notice, probe, romp } from "./romp"

// Steam really does run under campus, in tunnels nobody is let into. These ones are
// made up, and made up again every time.
const { sin, cos, hypot, atan2, min, max, floor, ceil, random, PI } = Math
// A maze with a few extra ways round, so one wrong turn isn't the end of it.
function dig(n: number) {
  const g = Array.from({ length: n }, () => Array<string>(n).fill("#")),
    stack: P2[] = [[1, 1]]
  g[1][1] = "."
  while (stack.length) {
    const [i, j] = stack[stack.length - 1],
      on = [
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ].filter(
        ([a, b]) =>
          g[j + b]?.[i + a] === "#" &&
          i + a > 0 &&
          j + b > 0 &&
          i + a < n - 1 &&
          j + b < n - 1,
      )
    if (!on.length) {
      stack.pop()
      continue
    }
    const [a, b] = on[floor(random() * on.length)]
    g[j + b / 2][i + a / 2] = g[j + b][i + a] = "."
    stack.push([i + a, j + b])
  }
  for (let q = 0; q < n * 1.1; q++) {
    const i = 1 + floor(random() * (n - 2)),
      j = 1 + floor(random() * (n - 2))
    if (
      g[j][i] === "#" &&
      (g[j][i - 1] === ".") === (g[j][i + 1] === ".") &&
      (g[j - 1][i] === ".") === (g[j + 1][i] === ".") &&
      (g[j][i - 1] === ".") !== (g[j - 1][i] === ".")
    )
      g[j][i] = "."
  }
  return g
}
export function tunneling(w: Field): Sport {
  const { hands: k } = w,
    n = 13 + 2 * floor(edge(3.3)),
    g = dig(n),
    // Dead ends are where the wheels are.
    ends: P2[] = []
  for (let j = 1; j < n - 1; j++)
    for (let i = 1; i < n - 1; i++)
      if (
        g[j][i] === "." &&
        i + j > 4 &&
        [g[j][i + 1], g[j][i - 1], g[j + 1][i], g[j - 1][i]].filter(
          (v) => v === "#",
        ).length === 3
      )
        ends.push([i, j])
  ends.sort(() => random() - 0.5)
  while (ends.length < 5) {
    const i = 1 + 2 * floor(random() * ((n - 1) / 2)),
      j = 1 + 2 * floor(random() * ((n - 1) / 2))
    if (i + j > 6 && !ends.some((e) => e[0] === i && e[1] === j))
      ends.push([i, j])
  }
  const many = 4,
    d = den(
      w,
      g.map((r) => r.join("")),
      {
        cell: 2.7,
        high: 0.95,
        floor: [0x5c4e6c, 0x564866],
        wall: 0x8a5450,
        cap: 0x2a2040,
      },
    ),
    r = romp(w, {
      at: d.at(1, 1),
      yaw: 0.8,
      room: true,
      ground: d.ground,
      run: 5.6,
      sprint: 8.4,
      far: 5,
      up: 10.5,
      fov: 56,
      wide: 0.34,
      jump: 0,
    }),
    { me, f, bits, kit } = r,
    wheels = ends.slice(0, many).map((e) => ({
      at: d.at(...e),
      left: 1,
      prop: kit.make([
        [0, 0, 0, 0.5, 1, 0.5, 0x8a8098],
        [0, 1, 0, 1.1, 0.16, 0.2, 0xc5203a, 0.5],
        [0, 1, 0, 0.2, 0.16, 1.1, 0xc5203a, 0.5],
        [0, 1.1, 0, 0.3, 0.12, 0.3, 0xffd04a, 0.8],
      ] as Bit[]),
    })),
    hatch = d.at(n - 2, n - 2),
    lid = kit.make([
      [0, 0, 0, 1.7, 0.12, 1.7, 0x3a3450],
      [0, 0.12, 0, 1.3, 0.05, 1.3, 0x7addd6, 0.8],
    ]),
    // Leaks, on their own clocks.
    leaks: { x: number; z: number; t: number; every: number; a: number }[] = [],
    spots: P2[] = [],
    crew = folk(
      r,
      1 + floor(edge(1.7)),
      [d.at(n - 2, 1), d.at(1, n - 2), d.at(n - 2, n - 2)].map(
        ([x, z]): [number, number, number] => [x, 0, z],
      ),
    ),
    seen = new Set<string>(),
    crumbs: P2[] = [],
    long = 140 + n
  for (let j = 1; j < n - 1; j++)
    for (let i = 1; i < n - 1; i++)
      if (g[j][i] === "." && i + j > 4) spots.push([i, j])
  for (let q = 0; q < 4 + edge(10); q++) {
    const [i, j] = spots[floor(random() * spots.length)],
      [x, z] = d.at(i, j)
    if (!leaks.some((l) => hypot(l.x - x, l.z - z) < 4))
      leaks.push({ x, z, t: any(0, 5), every: any(3.4, 5), a: any(0, 6) })
  }
  wheels.forEach((v) => v.prop.at(v.at[0], d.y, v.at[1]))
  lid.at(hatch[0], d.y, hatch[1])
  let left = long,
    heat = 0,
    score = 0,
    over = 0,
    caught = 0,
    burns = 0,
    listen = 0,
    ears = 0,
    line: P2[] = []
  const routes = crew.list.map(() => [] as P2[])
  w.shout("Mind the steam")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      const open = wheels.filter((v) => v.left <= 0).length,
        near = wheels.find((v) => v.left > 0 && r.far(...v.at) < 1.9)
      r.step(dt, time, 1, !!over)
      const key = `${floor(me.x / 2.7)},${floor(me.z / 2.7)}`
      if (!seen.has(key)) {
        seen.add(key)
        crumbs.push([me.x, me.z])
      }
      // --------------------------------------------------------- the wheels
      if (near && k.main && !over) {
        near.left -= dt / 1.5
        near.prop.at(near.at[0], d.y, near.at[1], near.left * 9)
        if (random() < dt * 5) w.sound("click")
        if (near.left <= 0) {
          score += 150
          saw(true, 2)
          w.sound("hiss")
          w.shout(
            open + 1 === many
              ? "That’s all four. Find the hatch"
              : `${many - open - 1} to go`,
          )
          cheer(bits, me.x, d.y + 1.6, me.z, 14)
        }
      }
      ears = max(0, ears - dt)
      listen = max(0, listen - dt)
      if (k.hits2 && ears <= 0 && !over) {
        listen = 2.6
        ears = 11 + edge(6)
        const to =
          open === many
            ? hatch
            : wheels
                .filter((v) => v.left > 0)
                .map((v) => v.at)
                .sort(
                  (a, b) =>
                    d.way([me.x, me.z], a).length -
                    d.way([me.x, me.z], b).length,
                )[0]
        line = d.way([me.x, me.z], to)
        w.sound("tock")
        w.shout("You can hear it from here")
      }
      // ---------------------------------------------------------- the steam
      heat = max(0, heat - dt * 0.12)
      for (const l of leaks) {
        l.t += dt
        const p = (l.t % l.every) / l.every,
          on = p > 0.55,
          soon = p > 0.36 && !on
        if (soon && random() < 0.5)
          bits.add(
            l.x,
            d.y + 0.1,
            l.z,
            any(-0.4, 0.4),
            any(1, 2),
            any(-0.4, 0.4),
            0xb8c8d8,
            0.12,
            0.5,
            -1,
          )
        if (on && dt)
          for (let i = 0; i < 2; i++)
            bits.add(
              l.x + any(-0.4, 0.4),
              d.y + 0.1,
              l.z + any(-0.4, 0.4),
              any(-0.8, 0.8),
              any(3, 6),
              any(-0.8, 0.8),
              i ? 0xffffff : 0xd8e8f4,
              any(0.3, 0.55),
              0.8,
              -2,
            )
        if (on && r.far(l.x, l.z) < 1.15 && !over && me.stun <= 0) {
          heat += 0.27
          burns++
          saw(false)
          r.knock(l.x, l.z, 4)
          w.sound("hiss")
          w.shout("Hot, hot, hot", true)
        }
      }
      // ------------------------------------------------- whoever works down here
      let worst = 0
      crew.list.forEach((q, i) => {
        const chase = q.mood === "chase"
        if (!over) q.n = notice(r, q, dt, 8.5 + edge(2), 0.55)
        worst = max(worst, q.n)
        if (q.n >= 1 && !chase) {
          q.mood = "chase"
          q.wait = 4.5
          w.sound("whistle")
          w.shout("You’re not steamfitters", true)
        }
        if (chase) {
          if (q.n < 0.4) q.wait -= dt
          if (q.wait < 0) {
            q.mood = ""
            routes[i] = []
          } else if (!routes[i].length || random() < dt * 3)
            routes[i] = d.way([q.x, q.z], [me.x, me.z]).slice(1)
          if (r.far(q.x, q.z) < 1.1 && !over) {
            caught++
            left -= 12
            saw(false, 2)
            w.sound("ouch")
            w.shout("Walked back to the ladder. Twelve seconds gone", true)
            ;[me.x, me.z] = d.at(1, 1)
            q.mood = ""
            q.n = 0
            routes[i] = []
          }
        }
        if (!routes[i].length)
          routes[i] = d
            .way([q.x, q.z], d.at(...spots[floor(random() * spots.length)]))
            .slice(1)
        const to = routes[i][0]
        if (
          to &&
          crew.go(q, to[0], to[1], chase ? 4.7 + edge(1.1) : 1.9, dt, 0.35)
        )
          routes[i].shift()
        crew.draw(q, time, { hold: 0.7 })
      })
      // ------------------------------------------------------------- the end
      const end = (out: boolean, text: string) => {
        over = 0.01
        const spare = out ? floor(max(0, left) * 6) : 0
        score += out ? 300 + spare : 0
        w.sound(out ? "all" : "bells")
        w.done({
          score,
          text,
          rows: [
            [
              "Wheels",
              `${wheels.filter((v) => v.left <= 0).length} of ${many}`,
            ],
            ["Way out", out ? `With ${ceil(left)}s left` : "Didn’t find it"],
            ["Steamed", String(burns)],
            ["Walked back", String(caught)],
          ],
        })
      }
      if (!over && open === many && r.far(...hatch) < 1.3)
        end(
          true,
          "Up through the floor of somebody’s eight a.m. lecture. Nobody looked up.",
        )
      if (!over && heat >= 1)
        end(
          false,
          "Steamed like a bun. They got you out, and gave you a towel.",
        )
      if (!over && left <= 0)
        end(false, "The whistle went. Facilities would like a word.")
      bits.draw(dt, -1e9, (put) => {
        crumbs
          .slice(-240)
          .forEach(([x, z]) => put(x, d.y + 0.05, z, 0.13, 0x8a7ab0, 0.5))
        for (const l of leaks)
          for (let i = 0; i < 4; i++)
            put(
              l.x + (i % 2 ? 0.3 : -0.3),
              d.y + 0.04,
              l.z + (i > 1 ? 0.3 : -0.3),
              0.16,
              0xff8a3a,
              0.9,
            )
        for (const q of crew.list) beam(r, put, q, 8, 0.5, lit(q.n))
        if (listen > 0)
          line.forEach(
            ([x, z], i) =>
              (i + time * 8) % 3 < 2 && put(x, d.y + 0.3, z, 0.26, 0x7addd6, 1),
          )
        if (open === many)
          r.ring(put, hatch[0], hatch[1], d.y + 0.1, 1.1, 0x7addd6, time)
        for (const v of wheels)
          if (v.left > 0)
            r.ring(put, v.at[0], v.at[1], d.y, 1, 0xffd04a, time, 10)
      })
      if (!line.length || random() < dt * 2)
        line = d.way(
          [me.x, me.z],
          open === many ? hatch : (wheels.find((v) => v.left > 0)?.at ?? hatch),
        )
      const nx =
        line.find((p, i) => i > 0 && hypot(p[0] - me.x, p[1] - me.z) > 0.7) ??
        hatch
      probe.to = near ? null : { x: nx[0], z: nx[1] }
      probe.n = near ? 1 : 0
      probe.bad = crew.list
      f.big = String(score)
      f.small = over
        ? ""
        : `${ceil(max(0, left))}s. ${open === many ? "Find the hatch" : `Wheel ${open + 1} of ${many}`}`
      f.main = near && !over ? "Turn it" : ""
      f.second = over || ears > 0 ? "" : "Listen"
      f.bar = near
        ? 1 - near.left
        : heat > 0.02
          ? min(1, heat)
          : worst > 0.05
            ? worst
            : -1
      f.lo = near ? 0.95 : 0
      f.hi = near ? 1 : 0.01
      void [sin, cos, atan2, PI, clamp]
      return f
    },
    drop() {
      d.drop()
      r.drop()
    },
  }
}
