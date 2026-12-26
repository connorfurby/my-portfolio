// What the bosses do. Every attack shows where it is going to be before it is there,
// and every one of them has a way out: step off it, jump it, dash under it or run.
// siege.ts owns the player and the boss. This owns whatever is on the ground between.
import type { Enemy } from "./siege"

export type Art =
  // Seven shots in a spread, with gaps to stand in.
  | "fan"
  // Circles, and then something lands in them.
  | "rain"
  // The same, faster, and always where they just were.
  | "strike"
  // A ring rolling out along the ground. Jump it.
  | "wave"
  // Three of them.
  | "waves"
  // Lines across the ground, then fire along them.
  | "lanes"
  // A beam going round at the knees, or at the head.
  | "low"
  | "high"
  // Breathes in.
  | "pull"
  // A bubble that has to be shot off before it mends.
  | "shell"
  // Things left lying about.
  | "mines"
  // A puddle nobody can run on.
  | "spill"
  // Somewhere else, all at once.
  | "blink"
  // Down, along, and up underneath them.
  | "burrow"
  // Friends.
  | "call"
const { sin, cos, min, max, hypot, atan2, abs, PI, floor, random } = Math

type Hazard = {
  what: "circle" | "wave" | "lane" | "sweep" | "pull" | "mine"
  // Whose it is. It stops when they do.
  of: Enemy
  x: number
  y: number
  z: number
  // Until it goes off, and how long it goes on after that.
  warn: number
  full: number
  life: number
  r: number
  a: number
  hurt: number
  ink: number
  // Kept low, or high.
  high?: boolean
  spin?: number
  done?: boolean
  // When somebody was last caught by it.
  bit: number
}
// Everything it needs from the fight.
export type Stage = {
  // Where they are, how far off the ground, and how far down they've ducked.
  me: () => {
    x: number
    y: number
    z: number
    up: number
    duck: number
    down: boolean
  }
  // What the shield is round, or nothing if there isn't one.
  home: () => { x: number; z: number } | null
  floor: (x: number, z: number) => number
  open: (x: number, z: number) => boolean
  ouch: (n: number, x: number, z: number, cold?: number) => void
  chip: (n: number, x: number, z: number) => void
  tug: (dx: number, dz: number) => void
  shoot: (
    e: Enemy,
    x: number,
    y: number,
    z: number,
    hurt: number,
    v: number,
  ) => void
  puddle: (x: number, z: number, r: number, life: number) => void
  bring: (e: Enemy, x: number, z: number) => void
  room: () => boolean
  puff: (
    x: number,
    y: number,
    z: number,
    n: number,
    c: number,
    hard?: number,
    size?: number,
  ) => void
  speck: (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    c: number,
    life: number,
    size: number,
  ) => void
  line: (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    c: number,
    life: number,
    wide: number,
    bent?: boolean,
  ) => void
  sfx: (
    s:
      | "alarm"
      | "boom"
      | "thud"
      | "horn"
      | "hum"
      | "zap"
      | "swish"
      | "bellow"
      | "landing",
  ) => void
  shake: (n: number) => void
  say: (s: string) => void
}
type Dot = (
  x: number,
  y: number,
  z: number,
  size: number,
  c: number,
  glow?: number,
) => void
// How long each takes to wind up, and how long it holds the boss still after.
const wind: Record<Art, [number, number]> = {
  fan: [0.7, 0.9],
  rain: [0.6, 0.5],
  strike: [0.4, 0.4],
  wave: [0.9, 0.3],
  waves: [0.9, 1.5],
  lanes: [0.5, 1.2],
  low: [0.9, 3.4],
  high: [0.9, 3.4],
  pull: [0.7, 2.6],
  shell: [0.5, 0.2],
  mines: [0.5, 0.2],
  spill: [0.6, 0.3],
  blink: [0.45, 0.2],
  burrow: [0.6, 1.9],
  call: [0.8, 0.3],
}
export const REACH = 21
// What to do about it, the first few times.
const tips: Partial<Record<Art, string>> = {
  rain: "Off the circles",
  strike: "Keep moving",
  wave: "Jump it",
  waves: "Jump all three",
  lanes: "Between the lines",
  low: "Jump the beam",
  high: "Dash under it",
  pull: "Run",
  shell: "Pop the bubble",
  burrow: "Keep moving",
}
export function bossing(s: Stage) {
  const out: Hazard[] = [],
    told = new Map<Art, number>()
  const add = (
    of: Enemy,
    h: Partial<Hazard> & Pick<Hazard, "what" | "x" | "z" | "warn">,
  ) => {
    if (out.length > 34) return
    out.push({
      of,
      y: s.floor(h.x, h.z),
      full: h.warn,
      life: 0.25,
      r: 3,
      a: 0,
      hurt: 18,
      ink: of.s.ink,
      bit: -9,
      ...h,
    })
  }
  // The moment it lets go.
  const cast = (e: Enemy, art: Art) => {
    const p = s.me(),
      a = atan2(p.x - e.x, p.z - e.z),
      quick = 1 - e.rage * 0.12
    if (art === "fan") {
      const n = 7 + e.rage * 2
      for (let i = 0; i < n; i++) {
        const b = a + (i - (n - 1) / 2) * 0.2
        s.shoot(
          e,
          e.x + sin(b) * 26,
          p.y + 1.2 - p.duck * 0.4,
          e.z + cos(b) * 26,
          12,
          15 + e.rage * 2,
        )
      }
      s.sfx("zap")
    } else if (art === "rain") {
      const n = 6 + e.rage * 2,
        home = s.home()
      for (let i = 0; i < n; i++) {
        const b = random() * PI * 2,
          l = i ? 2 + random() * 9 : 0,
          // One in four is for the landmark.
          c = home && i % 4 === 3 ? home : p
        add(e, {
          what: "circle",
          x: c.x + sin(b) * l,
          z: c.z + cos(b) * l,
          warn: (1.1 + i * 0.13) * quick,
          r: 2.7,
          hurt: 17,
        })
      }
      s.sfx("alarm")
    } else if (art === "strike") {
      for (let i = 0; i < 5 + e.rage * 2; i++)
        add(e, {
          what: "circle",
          x: NaN,
          z: 0,
          y: 0,
          warn: 0.75 + i * 0.55 * quick,
          full: 0.75,
          r: 2.3,
          hurt: 19,
        })
    } else if (art === "wave" || art === "waves") {
      for (let i = 0; i < (art === "waves" ? 3 : 1); i++)
        add(e, {
          what: "wave",
          x: e.x,
          z: e.z,
          warn: 0.02 + i * 0.75,
          life: 2.4,
          hurt: 16,
        })
      s.sfx("bellow")
      s.shake(0.5)
    } else if (art === "lanes") {
      const n = 4 + e.rage
      for (let i = 0; i < n; i++)
        add(e, {
          what: "lane",
          x: e.x,
          z: e.z,
          a: a + (i - (n - 1) / 2) * 0.36,
          warn: 1.15 * quick,
          life: 0.7,
          r: 1.15,
          hurt: 18,
        })
      s.sfx("alarm")
    } else if (art === "low" || art === "high") {
      const arms = e.rage > 1 ? 2 : 1
      for (let i = 0; i < arms; i++)
        add(e, {
          what: "sweep",
          x: e.x,
          z: e.z,
          high: art === "high",
          a: a + PI * 0.7 + i * PI,
          spin: (random() < 0.5 ? 1 : -1) * (1.75 + e.rage * 0.2),
          warn: 0.5,
          life: 3.2,
          hurt: 15,
        })
      s.sfx("hum")
    } else if (art === "pull") {
      add(e, { what: "pull", x: e.x, z: e.z, warn: 0.1, life: 2.4, hurt: 20 })
      s.sfx("hum")
    } else if (art === "shell") {
      e.bubble = max(e.bubble, e.full * (0.07 + e.rage * 0.02))
      s.puff(e.x, e.y + e.s.tall * 0.5, e.z, 30, 0x7ab8ff, 1.4, 0.3)
      s.sfx("horn")
    } else if (art === "mines") {
      for (let i = 0; i < 4 + e.rage; i++) {
        const b = a + (random() - 0.5) * 2.4,
          l = 5 + random() * 10,
          x = e.x + sin(b) * l,
          z = e.z + cos(b) * l
        if (s.open(x, z))
          add(e, { what: "mine", x, z, warn: 1, life: 14, r: 1.7, hurt: 20 })
      }
      s.sfx("landing")
    } else if (art === "spill") {
      for (let i = 0; i < 4; i++) {
        const l = 4 + i * 3.2
        s.puddle(
          e.x + sin(a) * l + random() * 3 - 1.5,
          e.z + cos(a) * l + random() * 3 - 1.5,
          2.3,
          8,
        )
      }
      s.sfx("landing")
    } else if (art === "blink") {
      for (let i = 0; i < 8; i++) {
        const b = a + PI * (0.6 + random() * 0.8) + PI,
          x = p.x + sin(b) * (8 + random() * 4),
          z = p.z + cos(b) * (8 + random() * 4)
        if (!s.open(x, z)) continue
        s.puff(e.x, e.y + 2, e.z, 26, e.s.ink, 1.2, 0.3)
        e.x = e.wx = x
        e.z = e.wz = z
        e.y = s.floor(x, z)
        s.puff(x, e.y + 2, z, 26, e.s.ink, 1.2, 0.3)
        break
      }
      s.sfx("swish")
    } else if (art === "burrow") {
      e.dug = 1.9
      e.ax = p.x
      e.az = p.z
      s.puff(e.x, e.y + 0.4, e.z, 34, 0x9a6a48, 1.4, 0.34)
      s.sfx("thud")
    } else if (art === "call") {
      for (let i = 0; i < 3 + e.rage; i++) {
        const b = (i / (3 + e.rage)) * PI * 2,
          x = e.x + sin(b) * (e.s.wide + 1.6),
          z = e.z + cos(b) * (e.s.wide + 1.6)
        if (s.room() && s.open(x, z)) s.bring(e, x, z)
      }
      s.sfx("bellow")
    }
  }
  return {
    // One boss's turn. True while it is too busy to do anything else.
    turn(e: Enemy, dt: number): boolean {
      const arts = e.s.arts
      if (!arts) return false
      if (e.dug > 0) {
        // Under the grass, and catching up until the last half second.
        e.dug -= dt
        const p = s.me()
        if (e.dug > 0.55 && !p.down) {
          const k = min(1, dt * 3)
          e.ax += (p.x - e.ax) * k
          e.az += (p.z - e.az) * k
        }
        const dx = e.ax - e.x,
          dz = e.az - e.z,
          l = hypot(dx, dz) || 1,
          v = min(l, 15 * dt)
        e.x = e.wx = e.x + (dx / l) * v
        e.z = e.wz = e.z + (dz / l) * v
        e.y = s.floor(e.x, e.z)
        if (random() < dt * 50)
          s.speck(
            e.x + random() * 2 - 1,
            e.y + 0.2,
            e.z + random() * 2 - 1,
            random() * 2 - 1,
            3,
            random() * 2 - 1,
            0x9a6a48,
            0.6,
            0.34,
          )
        if (e.dug <= 0) {
          if (!s.open(e.x, e.z)) e.wt = -99
          s.puff(e.x, e.y + 0.6, e.z, 60, 0x9a6a48, 2, 0.4)
          s.sfx("boom")
          s.shake(1)
          if (!p.down && p.up < 2 && hypot(p.x - e.x, p.z - e.z) < 4.2)
            s.ouch(28, e.x, e.z)
        }
        return true
      }
      e.cue -= dt
      if (!e.art) {
        if (e.cue > 0 || e.held > 0 || e.lift > 0 || e.mode) return false
        const p = s.me(),
          can = arts.slice(0, min(arts.length, 2 + e.rage)),
          far = hypot(p.x - e.x, p.z - e.z)
        if (far > 46 || p.down) {
          e.cue = 1
          return false
        }
        e.art = can[e.turns++ % can.length]
        // No use against somebody that far off.
        if (/wave|low|high|pull/.test(e.art) && far > REACH) e.art = "fan"
        e.cue = wind[e.art][0] * (1 - e.rage * 0.1)
        e.let = false
        return !e.s.high
      }
      const p = s.me(),
        want = atan2(p.x - e.x, p.z - e.z)
      if (!e.let) {
        // Winding up, with its eye on them.
        e.arm = 1
        e.pace = 0
        e.yaw +=
          (((((want - e.yaw + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI) *
          min(1, dt * 7)
        if (random() < dt * 30)
          s.speck(
            e.x + random() * 3 - 1.5,
            e.y + (e.s.high ? 0 : e.s.tall * 0.5),
            e.z + random() * 3 - 1.5,
            0,
            2.4,
            0,
            e.s.ink,
            0.5,
            0.26,
          )
        if (e.cue <= 0) {
          e.let = true
          const n = told.get(e.art) ?? 0,
            tip = tips[e.art]
          told.set(e.art, n + 1)
          if (tip && n < 2) s.say(tip)
          cast(e, e.art)
          e.cue = wind[e.art][1]
        }
        return !e.s.high
      }
      e.pace = 0
      e.arm = max(e.arm, 0.5)
      if (e.cue <= 0) {
        e.art = null
        e.cue = 3.8 - e.rage * 0.9 + random() * 1.2
        return false
      }
      return !e.s.high
    },
    step(dt: number, clock: number) {
      const p = s.me(),
        home = s.home()
      for (let i = out.length - 1; i >= 0; i--) {
        const h = out[i]
        if (h.of.gone) {
          out.splice(i, 1)
          continue
        }
        h.warn -= dt
        if (h.what === "circle" && Number.isNaN(h.x)) {
          // Lightning picks its spot late.
          if (h.warn > h.full) continue
          h.x = p.x + random() * 2 - 1
          h.z = p.z + random() * 2 - 1
          h.y = s.floor(h.x, h.z)
        }
        if (h.warn > 0) continue
        const first = !h.done,
          dx = p.x - h.x,
          dz = p.z - h.z,
          d = hypot(dx, dz),
          hit = (n = h.hurt, cold = 0) => {
            if (p.down || clock - h.bit < 0.6) return
            h.bit = clock
            s.ouch(n, h.x, h.z, cold)
          }
        h.done = true
        h.life -= dt
        if (h.what === "circle") {
          if (first) {
            s.line(
              h.x,
              h.y + 26,
              h.z,
              h.x,
              h.y,
              h.z,
              h.ink,
              0.3,
              0.5,
              h.of.s.high ? true : false,
            )
            s.puff(h.x, h.y + 0.4, h.z, 16, h.ink, 1.1, 0.3)
            s.sfx("thud")
            s.shake(min(0.4, 3 / max(5, d)))
            if (d < h.r && p.up < 2.2) hit()
            if (home && hypot(home.x - h.x, home.z - h.z) < h.r + 3)
              s.chip(h.hurt * 0.5, h.x, h.z)
          }
        } else if (h.what === "wave") {
          h.r = (2.4 - h.life) * 10.5
          if (first) s.sfx("boom")
          if (abs(d - h.r) < 0.8 && p.up < 0.55)
            hit(h.hurt, h.of.s.cold ? 1.5 : 0)
        } else if (h.what === "lane") {
          if (first) s.sfx("boom")
          const along = dx * sin(h.a) + dz * cos(h.a),
            side = abs(dx * cos(h.a) - dz * sin(h.a))
          if (along > 0 && along < REACH + 3 && side < h.r && p.up < 1.6) hit()
          if (random() < dt * 60) {
            const l = random() * (REACH + 3)
            s.speck(
              h.x + sin(h.a) * l,
              h.y + 0.3,
              h.z + cos(h.a) * l,
              0,
              5,
              0,
              h.ink,
              0.5,
              0.4,
            )
          }
        } else if (h.what === "sweep") {
          h.x = h.of.x
          h.z = h.of.z
          const was = h.a
          h.a += h.spin! * dt
          if (d < REACH && d > 1) {
            const at = atan2(dx, dz),
              turn = (v: number) => (((v % (PI * 2)) + PI * 3) % (PI * 2)) - PI,
              u = turn(at - was),
              v = turn(at - h.a)
            if (
              abs(u) < 0.6 &&
              u * v <= 0 &&
              (h.high ? p.duck < 0.5 && p.up < 1.4 : p.up < 0.55)
            )
              hit()
          }
        } else if (h.what === "pull") {
          const k = max(0, 1 - d / 26) * 5.6 + 1.4
          if (d > h.of.s.wide + 1 && d < 26 && !p.down)
            s.tug((-dx / d) * k * dt, (-dz / d) * k * dt)
          if (random() < dt * 70) {
            const a = random() * PI * 2,
              l = 6 + random() * 12
            s.speck(
              h.x + sin(a) * l,
              h.y + 0.6 + random() * 2,
              h.z + cos(a) * l,
              -sin(a) * l * 1.6,
              3,
              -cos(a) * l * 1.6,
              h.ink,
              0.5,
              0.26,
            )
          }
          if (h.life <= 0) {
            s.puff(h.x, h.y + 1, h.z, 40, h.ink, 2, 0.34)
            s.sfx("boom")
            s.shake(0.7)
            if (d < 7 && p.up < 2) hit(h.hurt, h.of.s.cold ? 2 : 0)
          }
        } else if (h.what === "mine") {
          if (d < h.r && p.up < 1.2) {
            s.puff(h.x, h.y + 0.6, h.z, 26, h.ink, 1.6, 0.34)
            s.sfx("boom")
            hit()
            h.life = 0
          }
        }
        if (h.life <= 0) out.splice(i, 1)
      }
    },
    // Anything lying about that a shot along here would set off.
    shot(
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
    ) {
      for (const h of out) {
        if (h.what !== "mine" || h.warn > 0) continue
        const vx = bx - ax,
          vy = by - ay,
          vz = bz - az,
          l = vx * vx + vy * vy + vz * vz || 1,
          t = max(
            0,
            min(
              1,
              ((h.x - ax) * vx + (h.y + 0.4 - ay) * vy + (h.z - az) * vz) / l,
            ),
          )
        if (
          hypot(ax + vx * t - h.x, ay + vy * t - h.y - 0.4, az + vz * t - h.z) >
          0.8
        )
          continue
        h.life = 0
        s.puff(h.x, h.y + 0.6, h.z, 20, h.ink, 1.3, 0.3)
        s.sfx("boom")
      }
    },
    draw(dot: Dot, clock: number) {
      for (const h of out) {
        if (Number.isNaN(h.x)) continue
        const y = h.y + 0.28,
          soon = h.warn > 0 ? 1 - min(1, h.warn / max(0.01, h.full)) : 1,
          flash = floor(clock * 12) % 2 ? 0xffe07a : 0xff4a62
        if (h.what === "circle") {
          if (h.warn <= 0) continue
          // The outside stays put and the inside comes out to meet it.
          for (const [r, n, c] of [
            [h.r, 18, soon > 0.75 ? flash : 0xff4a62],
            [h.r * soon, 9, h.ink],
          ] as const)
            for (let k = 0; k < n; k++) {
              const a = (k / n) * PI * 2 + clock
              dot(h.x + sin(a) * r, y, h.z + cos(a) * r, 0.3, c)
            }
          dot(h.x, y + (1 - soon) * 24, h.z, 0.9, h.ink)
        } else if (h.what === "wave") {
          if (h.warn > 0) continue
          const n = min(72, 20 + floor(h.r * 2.4))
          for (let k = 0; k < n; k++) {
            const a = (k / n) * PI * 2,
              x = h.x + sin(a) * h.r,
              z = h.z + cos(a) * h.r
            dot(x, s.floor(x, z) + 0.35, z, 0.62, k % 2 ? h.ink : 0xffffff)
          }
        } else if (h.what === "lane") {
          const n = h.warn > 0 ? 14 : 22
          for (let k = 1; k <= n; k++) {
            const l = (k / n) * (REACH + 3),
              x = h.x + sin(h.a) * l,
              z = h.z + cos(h.a) * l,
              g = s.floor(x, z)
            if (h.warn > 0) {
              const u = cos(h.a) * h.r,
                v = -sin(h.a) * h.r,
                c = soon > 0.7 ? flash : 0xff4a62
              dot(x + u, g + 0.25, z + v, 0.24, c)
              dot(x - u, g + 0.25, z - v, 0.24, c)
            } else
              dot(x, g + 0.5 + random() * 0.8, z, 1.1, k % 2 ? h.ink : 0xfff6a0)
          }
        } else if (h.what === "sweep") {
          const up = h.high ? 1.75 : 0.5,
            g = h.of.y,
            n = h.warn > 0 ? 12 : 30
          for (let k = 2; k <= n; k++) {
            const l = (k / n) * REACH,
              x = h.x + sin(h.a) * l,
              z = h.z + cos(h.a) * l
            // It follows the ground, so it can always be jumped.
            dot(
              x,
              (l < 5 ? g : s.floor(x, z)) + up,
              z,
              h.warn > 0 ? 0.16 : 0.42,
              h.high
                ? k % 2
                  ? 0x8fe8ff
                  : 0xffffff
                : k % 2
                  ? 0xff5f3a
                  : 0xffe07a,
            )
          }
        } else if (h.what === "mine") {
          const on = floor(clock * 5) % 2
          dot(h.x, y, h.z, 0.7, 0x4a4270, 0.1)
          dot(h.x, y + 0.45, h.z, 0.3, on ? 0xff3a4a : 0x8a2030)
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * PI * 2
            dot(h.x + sin(a) * h.r, y, h.z + cos(a) * h.r, 0.14, 0xff4a62)
          }
        }
      }
    },
    // How to get out of whatever is nearest to landing. The bots ask.
    out(): "jump" | "duck" | [number, number] | null {
      const p = s.me()
      for (const h of out) {
        if (Number.isNaN(h.x)) continue
        const dx = p.x - h.x,
          dz = p.z - h.z,
          d = hypot(dx, dz) || 0.01
        if (h.what === "wave" && h.warn <= 0 && d - h.r > 0 && d - h.r < 3.4)
          return "jump"
        if (h.what === "sweep" && d < REACH) {
          const at = atan2(dx, dz) - h.a,
            to =
              ((((at * Math.sign(h.spin!)) % (PI * 2)) + PI * 2) % (PI * 2)) /
              abs(h.spin!)
          if (h.high ? to < 0.5 || to > 3.3 : to < 0.32)
            return h.high ? "duck" : "jump"
        }
        if ((h.what === "circle" || h.what === "mine") && d < h.r + 0.6)
          return [dx / d, dz / d]
        if (h.what === "pull") return [dx / d, dz / d]
        if (h.what === "lane") {
          const side = dx * cos(h.a) - dz * sin(h.a)
          if (abs(side) < h.r + 0.5 && d < REACH + 3) {
            const k = side < 0 ? -1 : 1
            return [cos(h.a) * k, -sin(h.a) * k]
          }
        }
      }
      return null
    },
    clear() {
      out.length = 0
    },
  }
}
