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
  type Field,
  type Sport,
} from "./play"
import { probe } from "./romp"

// Library Mall, one tower crane, and an attempt on the tallest stack of cheese anybody
// has ever bothered to measure. The load swings. It always swings.
const { sin, cos, hypot, atan2, max, min, abs, floor, PI } = Math
const C = [-1236, -40] as const,
  ARM = 19
const wheels: [name: string, ink: number, rind: number][] = [
  ["Cheddar", 0xffb03a, 0xe08a20],
  ["Colby", 0xffc860, 0xd8703a],
  ["Swiss", 0xffe9a0, 0xe0c060],
  ["Gouda", 0xffd070, 0xc5203a],
  ["Blue", 0xf0ecd8, 0x7a90c0],
  ["Brick", 0xffdc90, 0xb8703a],
]
const wheel = (i: number, s: number): Bit[] => {
  const [, ink, rind] = wheels[i],
    h = 1.5
  return [
    [0, 0, 0, s * 0.72, h, s, ink, 0.25],
    [0, 0, 0, s, h, s * 0.72, ink, 0.25],
    [0, 0, 0, s * 0.88, h, s * 0.88, ink, 0.25],
    [0, 0.1, 0, s * 0.74, h - 0.2, s * 1.03, rind, 0.2],
    [0, 0.1, 0, s * 1.03, h - 0.2, s * 0.74, rind, 0.2],
    ...[0, 1, 2, 3, 4].map((q): Bit => [
      sin(q * 2.4) * s * 0.27,
      h,
      cos(q * 2.4) * s * 0.27,
      0.5,
      0.04,
      0.5,
      rind,
      0.15,
    ]),
  ]
}
export function craning(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(52),
    bits = kit.keep(dust(e, 160, 300)),
    base = e.foot(C[0], C[1]),
    // The mast stands off to one side of the stack.
    M = [C[0] + 13, C[1] - 10] as const,
    mast = kit.make([
      ...Array.from({ length: 34 }, (_, i): Bit[] => [
        [-0.8, i * 2, -0.8, 0.2, 2, 0.2, 0xffc53a, 0.2],
        [0.8, i * 2, -0.8, 0.2, 2, 0.2, 0xffc53a, 0.2],
        [-0.8, i * 2, 0.8, 0.2, 2, 0.2, 0xffc53a, 0.2],
        [0.8, i * 2, 0.8, 0.2, 2, 0.2, 0xffc53a, 0.2],
        [0, i * 2, i % 2 ? 0.8 : -0.8, 1.8, 0.16, 0.16, 0xe0a020, 0.2],
        [i % 2 ? 0.8 : -0.8, i * 2 + 1, 0, 0.16, 0.16, 1.8, 0xe0a020, 0.2],
      ]).flat(),
      [0, 0, 0, 4, 0.6, 4, 0x8a8098],
    ]),
    jib = kit.make([
      ...Array.from({ length: 13 }, (_, i): Bit[] => [
        [0, 1.6, i * 2.2, 0.18, 0.18, 2.2, 0xffc53a, 0.2],
        [-0.6, 0, i * 2.2, 0.18, 0.18, 2.2, 0xffc53a, 0.2],
        [0.6, 0, i * 2.2, 0.18, 0.18, 2.2, 0xffc53a, 0.2],
        [0, 0, i * 2.2, 0.14, 1.7, 0.14, 0xe0a020, 0.2],
      ]).flat(),
      [0, -0.4, -5, 2.2, 2, 2.6, 0x8a8098],
      [0, 0, -2.6, 0.8, 0.3, 4.6, 0xffc53a, 0.2],
      [1.4, -1.8, 0.8, 1.5, 1.8, 1.6, 0xc5203a, 0.2],
      [1.4, -1.3, 1.62, 1.3, 1, 0.08, 0x9ad0f0, 0.5],
    ]),
    trolley = kit.make([[0, -0.3, 0, 1.5, 0.4, 1.2, 0x3a3450]]),
    hook = kit.make([[0, 0, 0, 0.5, 0.5, 0.5, 0xc5203a, 0.3]]),
    size = 7.4 - edge(1.4),
    pads = kit.make([
      [0, 0, 0, size + 1.4, 0.3, size + 1.4, 0x9a7040],
      [0, 0.3, 0, size + 0.8, 0.12, size + 0.8, 0xc89a62],
    ]),
    make = (i: number) => kit.make(wheel(i, size)),
    stack: {
      x: number
      z: number
      y: number
      prop: ReturnType<typeof make>
      i: number
    }[] = [],
    falls: {
      x: number
      y: number
      z: number
      vx: number
      vy: number
      vz: number
      r: number
      prop: ReturnType<typeof make>
    }[] = [],
    long = 130
  // Fresh from the dairy, parked where the arm can just reach it.
  const D = [M[0] + sin(2.2) * 13, M[1] + cos(2.2) * 13] as const,
    van = kit.make([
      [0, 0.6, 0, 3.4, 0.4, 10, 0x6a6480],
      [0, 0.6, 6, 3, 2.8, 2.4, 0x4a90e2, 0.2],
      [0, 2, 7.1, 2.6, 1, 0.3, 0x9ad0f0, 0.5],
      ...[-1.5, 1.5].flatMap((x) =>
        [-3.4, -1.6, 6].map((z): Bit => [x, 0, z, 0.5, 1.2, 1.2, 0x1a1433]),
      ),
    ]),
    dy = e.foot(D[0], D[1])
  van.at(D[0], dy, D[1], 0.6)
  pads.at(C[0], base, C[1])
  mast.at(M[0], base - 1, M[1])
  e.fell((x, _y, z) => hypot(x - C[0], z - C[1]) < 46)
  e.empty([C[0] - 24, C[0] + 28, C[1] - 26, C[1] + 24])
  let slew = atan2(C[0] - M[0], C[1] - M[1]) + any(0.5, 0.9),
    out = ARM * 0.6,
    vs = 0,
    vo = 0,
    // Where the load hangs, away from straight down, and how it's moving.
    lx = 0,
    lz = 0,
    ux = 0,
    uz = 0,
    px = 0,
    pz = 0,
    kind = floor(any(0, 6)),
    load: ReturnType<typeof make> | null = make(kind),
    wait = 0,
    held = true,
    drop: { x: number; y: number; z: number; v: number } | null = null,
    left = long,
    score = 0,
    over = 0,
    miss = 0,
    perfect = 0,
    run = 0,
    high = 0,
    wind = 0,
    lean = 0,
    first = true,
    was = [0, 0]
  const top = () =>
    stack.length
      ? stack[stack.length - 1]
      : { x: C[0], z: C[1], y: base + 0.42 - 1.5 }
  w.shout("Easy does it")
  return {
    frame(dt, time) {
      if (!over) left -= dt
      const t_ = top(),
        roof = t_.y + 1.5,
        jibY = max(base + 17, roof + 13)
      high = ease(high || jibY, jibY, 1.4, dt)
      vs = ease(vs, over ? 0 : -k.x * 0.72, 3, dt)
      vo = ease(vo, over ? 0 : k.y * 9.5, 3, dt)
      slew += vs * dt
      out = clamp(out + vo * dt, 5, 27)
      const tx = M[0] + sin(slew) * out,
        tz = M[1] + cos(slew) * out
      if (first) {
        px = tx
        pz = tz
        first = false
      }
      // A weight on a rope: it's left behind, then catches up, then overdoes it.
      wind = sin(time * 0.6) * edge(1.4) + sin(time * 1.7) * edge(0.7)
      const rope = 7,
        ax = dt ? (tx - px) / dt : 0,
        az = dt ? (tz - pz) / dt : 0
      if (dt) {
        ux += (-lx * (9.8 / rope) + wind * 0.4) * dt - (ax - was[0]) * 0.8
        uz += -lz * (9.8 / rope) * dt - (az - was[1]) * 0.8
        const steady = k.second ? 1.5 : 0.16
        ux *= 1 - steady * dt
        uz *= 1 - steady * dt
        lx = clamp(lx + ux * dt, -6, 6)
        lz = clamp(lz + uz * dt, -6, 6)
        was = [ax, az]
      }
      px = tx
      pz = tz
      const hx = tx + lx,
        hz = tz + lz,
        hy = high - rope - 1.7 + (lx * lx + lz * lz) * 0.03
      mast.at(M[0], high - 68, M[1])
      jib.at(M[0], high, M[1], slew)
      trolley.at(tx, high, tz, slew)
      hook.at(hx, hy + 1.6, hz)
      wait = max(0, wait - dt)
      if (load && !held) {
        load.show(true)
        load.at(D[0], dy + 1, D[1], 0.6)
        if (wait <= 0 && hypot(hx - D[0], hz - D[1]) < 2.6 && !over) {
          held = true
          w.sound("grab")
        }
      } else if (load && wait <= 0) {
        load.show(true)
        load.at(hx, hy, hz, slew)
        if (k.hits && !over) {
          drop = { x: hx, y: hy, z: hz, v: 0 }
          w.sound("click")
        }
      } else load?.show(false)
      if (drop && load) {
        drop.v += 26 * dt
        drop.y -= drop.v * dt
        drop.x += ux * 0.25 * dt
        drop.z += uz * 0.25 * dt
        load.show(true)
        load.at(drop.x, drop.y, drop.z, slew)
        const off = hypot(drop.x - t_.x, drop.z - t_.z)
        if (drop.y <= roof && off < size * 0.56) {
          const dead = off < 0.55,
            // Nudged into line when it was near enough anyway.
            x = dead ? t_.x : drop.x,
            z = dead ? t_.z : drop.z,
            got = dead
              ? 80 + min(100, ++run * 20)
              : floor(20 + 40 * clamp(1 - off / (size * 0.56)))
          if (dead) perfect++
          else run = 0
          load.at(x, roof, z, slew)
          stack.push({ x, z, y: roof, prop: load, i: kind })
          score += got
          saw(dead || off < size * 0.3)
          w.sound(dead ? "perfect" : "thud")
          w.shout(dead ? `Dead center +${got}` : `${wheels[kind][0]} +${got}`)
          if (dead) cheer(bits, x, roof + 1, z, 22)
          for (let i = 0; i < 12; i++)
            bits.add(
              x + sin(i) * size * 0.5,
              roof,
              z + cos(i) * size * 0.5,
              sin(i) * 3,
              1,
              cos(i) * 3,
              0xffe9a0,
              0.3,
              0.7,
            )
          next()
        } else if (drop.y < roof - 1.6 || (drop.y < roof - 1 && off < size)) {
          falls.push({
            ...drop,
            vx: ux + (drop.x - t_.x) * 0.5,
            vy: 3,
            vz: uz + (drop.z - t_.z) * 0.5,
            r: 0,
            prop: load,
          })
          miss++
          run = 0
          saw(false, 2)
          w.sound("crash")
          w.shout("That’ll be somebody’s lunch", true)
          next()
        }
      }
      // Leaning too far, and the top of it goes.
      let sx = 0,
        sz = 0
      const few = stack.slice(-6)
      few.forEach((s) => {
        sx += s.x - C[0]
        sz += s.z - C[1]
      })
      lean = few.length ? hypot(sx, sz) / few.length / (size * 0.5) : 0
      if (lean > 0.86 && stack.length > 2 && !over) {
        stack.splice(-3).forEach((s) =>
          falls.push({
            x: s.x,
            y: s.y,
            z: s.z,
            vx: (sx / few.length) * 1.6,
            vy: 2,
            vz: (sz / few.length) * 1.6,
            r: 0,
            prop: s.prop,
          }),
        )
        miss++
        score = max(0, score - 60)
        saw(false, 3)
        w.sound("crash")
        w.shout("Timber", true)
      }
      for (const q of falls) {
        q.vy -= 22 * dt
        q.x += q.vx * dt
        q.z += q.vz * dt
        q.y += q.vy * dt
        q.r += dt * 2
        if (q.y < base + 0.2 && q.vy < 0) {
          q.vy *= -0.3
          q.y = base + 0.2
        }
        q.prop.at(q.x, q.y, q.z, q.r, min(1.5, q.r))
        if (q.r > 8) q.prop.show(false)
      }
      if (!over && (left <= 0 || miss >= 4)) {
        over = 0.01
        w.sound("bells")
        w.done({
          score,
          text:
            stack.length > 14
              ? "A new record, probably. The judges left a while ago. The mice did not."
              : stack.length > 7
                ? "A respectable stack. It’ll be gone by Tuesday."
                : "It’s more of a plate, really.",
          rows: [
            ["Stacked", `${stack.length} wheels`],
            ["Height", `${(stack.length * 1.5).toFixed(1)} meters`],
            ["Dead center", String(perfect)],
            ["Dropped", String(miss)],
          ],
        })
      }
      bits.draw(dt, -1e9, (put) => {
        for (let i = 0; i < 12; i++) {
          const u = i / 11
          put(
            tx + lx * u * u,
            high - 0.4 - u * (rope - 0.6),
            tz + lz * u * u,
            0.12,
            0x2a2440,
            0.1,
          )
        }
        if (!held && !over)
          for (let i = 0; i < 9; i++) {
            const u = (i / 9 + time * 0.3) % 1
            put(D[0], dy + 3.4 + u * 9, D[1], 0.6 * (1 - u) + 0.1, 0x7addd6, 1)
          }
        if (load && held && !drop && wait <= 0 && !over) {
          // Its shadow, on whatever it's over.
          const off = hypot(hx - t_.x, hz - t_.z),
            y = off < size * 0.6 ? roof + 0.1 : e.foot(hx, hz) + 0.1,
            ink = off < 0.55 ? 0x7ce0a0 : off < size * 0.5 ? 0xffd04a : 0xff6a4a
          for (let i = 0; i < 26; i++)
            put(
              hx + sin(i * 0.2417) * size * 0.5,
              y,
              hz + cos(i * 0.2417) * size * 0.5,
              0.26,
              ink,
              1,
            )
          put(hx, y, hz, 0.4, ink, 1)
          put(t_.x, roof + 0.1, t_.z, 0.4, 0xffffff, 1)
        }
      })
      // Watched from the side, and from high enough to judge it.
      const q = slew * 0.25 + 0.9,
        far = clamp(33 / min(1, k.aspect), 33, 46)
      aim(
        f,
        C[0] - sin(q) * far * 0.9,
        roof + 13,
        C[1] + cos(q) * far,
        t_.x,
        roof + 2.6,
        t_.z,
        dt ? 1 - Math.exp(-dt * 2.6) : 1,
      )
      probe.me = { x: hx, z: hz } as typeof probe.me
      probe.to = held ? { x: t_.x, z: t_.z } : { x: D[0], z: D[1] }
      probe.yaw = slew
      probe.bad = [
        { x: M[0], z: M[1] },
        { x: ux, z: uz },
      ]
      probe.n =
        load && held && !drop && wait <= 0 ? hypot(hx - t_.x, hz - t_.z) : 99
      f.big = String(score)
      f.small = over
        ? ""
        : `${held ? "" : "Fetch one off the truck. "}${Math.ceil(max(0, left))}s, ${stack.length} high, ${4 - miss} drops left`
      f.main = over || drop || !held || wait > 0 ? "" : "Let go"
      f.second = over ? "" : "Steady"
      f.bar = clamp(lean)
      f.lo = 0
      f.hi = 0.6
      void [abs, PI]
      return f
      function next() {
        drop = null
        kind = floor(any(0, 6))
        load = make(kind)
        held = false
        wait = 0.5
      }
    },
    drop() {
      e.fell()
      e.empty(null)
      kit.drop()
    },
  }
}
