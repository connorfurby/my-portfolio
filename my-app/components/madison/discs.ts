import { edge } from "./ladder"
import type { Bit, Engine, Limb } from "./engine"
import { posed, stride } from "./play"
import type { SoundName } from "./sound"
import type { Ground } from "./walk"

// Three holes of disc golf on Bascom Hill. Press to set the line, press again
// for how hard, and the camera goes with the disc. It flies like one: it holds
// its height while it's quick, and falls off to the left as it slows.
const { sin, cos, abs, hypot, atan2, max, min, PI, exp } = Math
type P2 = [number, number]
export const TEE: P2 = [-1540, -56]
const holes: { tee: P2; pin: P2; par: number; name: string }[] = [
  {
    tee: [-1538, -60],
    pin: [-1470, -84],
    par: 3,
    name: "Downhill, past the umbrellas",
  },
  {
    tee: [-1466, -82],
    pin: [-1420, -60],
    par: 3,
    name: "To the foot of the hill",
  },
  { tee: [-1432, -56], pin: [-1546, -90], par: 4, name: "All the way back up" },
]
const basket: Bit[] = [
  [0, 0, 0, 0.9, 0.12, 0.9, 0x6a6480],
  [0, 0.1, 0, 0.14, 2.5, 0.14, 0xb8bccc],
  [0, 1, 0, 1.5, 0.1, 1.5, 0xb8bccc],
  [0, 1.1, -0.72, 1.5, 0.34, 0.08, 0xb8bccc],
  [0, 1.1, 0.72, 1.5, 0.34, 0.08, 0xb8bccc],
  [-0.72, 1.1, 0, 0.08, 0.34, 1.5, 0xb8bccc],
  [0.72, 1.1, 0, 0.08, 0.34, 1.5, 0xb8bccc],
  [0, 2.3, 0, 1.4, 0.28, 1.4, 0xffd04a, 0.6],
  ...Array.from({ length: 10 }, (_, i): Bit => {
    const a = (i / 10) * PI * 2
    return [cos(a) * 0.42, 1.3, sin(a) * 0.42, 0.05, 1, 0.05, 0xe8ecf8, 0.3]
  }),
  [0, 2.6, 0, 0.1, 2.4, 0.1, 0xfff6ec],
  [0.5, 4.3, 0, 1, 0.7, 0.08, 0xc5203a, 0.6],
]
const disc: Bit[] = [
  [0, 0, 0, 0.62, 0.1, 0.36, 0xff7a3c, 0.6],
  [0, 0, 0, 0.36, 0.1, 0.62, 0xff7a3c, 0.6],
  [0, 0.05, 0, 0.5, 0.09, 0.5, 0xff7a3c, 0.6],
  [0, 0.12, 0, 0.24, 0.05, 0.24, 0xfff6ec, 0.6],
]
export function discs(
  engine: Engine,
  g: Ground,
  sound: (s: SoundName) => void,
  say: (text: string) => void,
  done: (over: number, at: P2, throws: number) => void,
  // Whoever is throwing, dressed as they are.
  body?: Limb[],
) {
  const me = body && engine.figure(body),
    p = posed()
  const flying = engine.make(disc),
    pins = holes.map((h) => {
      const p = engine.make(basket)
      p.at(h.pin[0], g.low(...h.pin) ?? 0, h.pin[1], 0.4)
      return p
    }),
    dots = engine.swarm(64)
  // A tall light over the one being played, and nobody standing in the way.
  const light = engine.make(
    Array.from({ length: 9 }, (_, i): Bit => [
      0,
      5.6 + i * 2.2,
      0,
      0.5 + i * 0.05,
      1.3,
      0.5 + i * 0.05,
      i % 2 ? 0xfff4e0 : 0xffd04a,
      1,
    ]),
    "bright",
  )
  const fairway = () => {
    const { tee, pin } = holes[hole]
    light.at(pin[0], g.low(...pin) ?? 0, pin[1])
    pins.forEach((p, i) => p.show(i === hole))
    engine.empty([
      min(tee[0], pin[0]) - 9,
      max(tee[0], pin[0]) + 9,
      min(tee[1], pin[1]) - 9,
      max(tee[1], pin[1]) + 9,
    ])
  }
  let hole = 0,
    thrown = 0,
    total = 0,
    phase: "line" | "power" | "fly" | "rest" | "in" = "line",
    t = 0,
    a = 0,
    power = 0,
    d = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 },
    lie: P2 = holes[0].tee,
    eye: [number, number, number] | null = null,
    look: [number, number, number] | null = null,
    word = ""
  const floor = (x: number, z: number) => g.low(x, z)
  const toPin = () =>
    hypot(holes[hole].pin[0] - lie[0], holes[hole].pin[1] - lie[1])
  const line = () =>
    atan2(holes[hole].pin[0] - lie[0], holes[hole].pin[1] - lie[1])
  const tell = () =>
    say(
      phase === "line"
        ? `Hole ${hole + 1} of 3, par ${holes[hole].par}, ${Math.round(toPin())} m. Press for your line`
        : phase === "power"
          ? "Press for how hard"
          : "",
    )
  const setUp = () => {
    phase = "line"
    t = 0
    tell()
  }
  setUp()
  fairway()
  const settle = () => {
    lie = [d.x, d.z]
    phase = "rest"
    t = 0
    word = `${Math.round(toPin())} m to go`
    say(word)
  }
  // From the hand to the basket, at a given strength.
  const speed = () => 7 + power * 21
  return {
    press() {
      if (phase === "line") {
        phase = "power"
        t = 0
        sound("tap")
        tell()
      } else if (phase === "power") {
        phase = "fly"
        t = 0
        thrown++
        const y = (floor(...lie) ?? 0) + 1.4,
          v = speed()
        d = {
          x: lie[0],
          y,
          z: lie[1],
          vx: sin(a) * v,
          vy: 2.6 + power * 2.4,
          vz: cos(a) * v,
          spin: 0,
        }
        sound("toss")
        say("")
      }
    },
    frame(dt: number) {
      t += dt
      const h = holes[hole],
        [px, pz] = h.pin,
        py = floor(px, pz) ?? 0
      if (phase === "line")
        a = line() + sin(t * (1.7 + edge(1.5))) * (toPin() < 14 ? 0.2 : 0.3)
      if (phase === "power") power = 0.5 - 0.5 * cos(t * (2.5 + edge(1.9)))
      if (phase === "fly") {
        for (let k = 0; k < 4; k++) {
          const s = dt / 4,
            v = hypot(d.vx, d.vz),
            // The faster it goes the more it floats.
            lift = min(8.6, v * v * 0.026)
          d.vy += (lift - 9.8) * s
          d.vy = max(-9, d.vy)
          // Fades left at the end of the flight.
          const fade = max(0, 1 - v / 17) * 1.5 * s,
            c = cos(fade),
            q = sin(fade)
          const vx = d.vx * c + d.vz * q,
            vz = d.vz * c - d.vx * q
          d.vx = vx * exp(-s * 0.42)
          d.vz = vz * exp(-s * 0.42)
          const x = d.x + d.vx * s,
            z = d.z + d.vz * s
          d.y += d.vy * s
          const f = floor(x, z)
          if (f === null || f > d.y + 1.2) {
            // Off a wall.
            d.vx *= -0.3
            d.vz *= -0.3
            sound("thud")
          } else {
            d.x = x
            d.z = z
          }
          const off = hypot(d.x - px, d.z - pz)
          if (off < 1.2 && d.y > py + 0.8 && d.y < py + 2.8) {
            phase = "in"
            t = 0
            total += thrown - h.par
            const n = thrown - h.par
            word =
              thrown === 1
                ? "An ace"
                : n < -1
                  ? "Eagle"
                  : n === -1
                    ? "Birdie"
                    : n === 0
                      ? "Par"
                      : n === 1
                        ? "Bogey"
                        : `${n} over`
            say(word)
            sound("pins")
            sound(n < 1 ? "roar" : "coin")
            break
          }
          // The flag's pole rattles it, which is not the same thing.
          const low = (floor(d.x, d.z) ?? d.y) + 0.12
          if (d.y < low) {
            d.y = low
            if (hypot(d.vx, d.vz) > 7) {
              d.vy = 1.4
              d.vx *= 0.42
              d.vz *= 0.42
              sound("skid")
            } else {
              settle()
              break
            }
          }
        }
        if (t > 9) settle()
      }
      d.spin += dt * (phase === "fly" ? 22 : 0)
      if (phase === "rest" && t > 1.1) {
        if (thrown > 9) {
          // Everybody has somewhere to be.
          total += thrown - h.par
          phase = "in"
          t = 0
          say("Picked up. Next hole")
        } else setUp()
      }
      if (phase === "in" && t > 1.9) {
        hole++
        if (hole >= holes.length) {
          hole = holes.length - 1
          done(total, [d.x, d.z], thrown)
          return { eye: eye!, look: look! }
        }
        thrown = 0
        lie = holes[hole].tee
        fairway()
        sound("swish")
        eye = null
        setUp()
      }
      // Side on to the line, wound up as far as the throw is hard, then right
      // through it.
      if (me) {
        const on = phase === "line" || phase === "power" || phase === "fly",
          wind = phase === "power" ? power : phase === "fly" ? 0 : 0.35,
          gone = phase === "fly" ? min(1, t * 6) : 0
        stride(p, 0, 0, t)
        p.x = lie[0] + cos(a) * 0.75
        p.z = lie[1] - sin(a) * 0.75
        p.y = p.floor = floor(p.x, p.z) ?? floor(...lie) ?? 0
        p.yaw = a + 0.35 + wind * 0.9 - gone * 1.1
        p.pitch = 0.08 + wind * 0.12
        p.swing[2] = 1.1 + gone * 0.6
        p.side[2] = 0.75
        p.swing[3] = -0.35 * wind
        p.swing[0] = 0.25
        p.swing[1] = -0.25
        me.pose(p)
        me.show(on)
      }
      // The disc: in the hand, in the air, in the chains.
      const hand = phase === "line" || phase === "power",
        y0 = (floor(...lie) ?? 0) + 1.3
      if (hand)
        // Out at the end of the arm that has hold of it.
        flying.at(
          me ? p.x + sin(p.yaw) * 0.5 - cos(p.yaw) * 0.72 : lie[0],
          y0 - 0.12,
          me ? p.z + cos(p.yaw) * 0.5 + sin(p.yaw) * 0.72 : lie[1],
          p.yaw,
        )
      else if (phase === "in") flying.at(px, py + 1.2, pz, d.spin, 0.2)
      else flying.at(d.x, d.y, d.z, d.spin, sin(d.spin) * 0.06)
      let n = 0
      if (hand) {
        const v = phase === "power" ? speed() : 18
        for (let i = 1; i < 15; i++) {
          const r = (i / 15) * v * 1.5,
            x = lie[0] + sin(a) * r,
            z = lie[1] + cos(a) * r,
            f = floor(x, z)
          if (f === null) break
          dots.set(
            n++,
            x,
            f + 0.9 + sin((i / 15) * PI) * 1.2,
            z,
            0.16,
            phase === "power" ? (power > 0.86 ? 0xff5a5a : 0xffd04a) : 0xfff6ec,
            1,
          )
        }
        // How hard, as a stack beside the hand.
        if (phase === "power")
          for (let i = 0; i < 10; i++)
            dots.set(
              n++,
              lie[0] + sin(a) * 1.6 - cos(a) * 1.1,
              y0 - 0.6 + i * 0.17,
              lie[1] + cos(a) * 1.6 + sin(a) * 1.1,
              0.15,
              i / 10 < power ? (i > 7 ? 0xff5a5a : 0xffd04a) : 0x4a4460,
              i / 10 < power ? 1 : 0.1,
            )
      }
      // The way there, along the grass, and a ring round the basket.
      if (hand || phase === "fly") {
        const far = toPin(),
          way = line()
        for (let i = 1; i < 16; i++) {
          const r = ((i + ((t * 0.8) % 1)) / 16) * far,
            x = lie[0] + sin(way) * r,
            z = lie[1] + cos(way) * r
          dots.set(n++, x, (floor(x, z) ?? py) + 0.14, z, 0.13, 0x7fe3f4, 1)
        }
        for (let i = 0; i < 16; i++) {
          const q = (i / 16) * PI * 2 + t * 0.6,
            r = 2.4 + sin(t * 3) * 0.25
          dots.set(
            n++,
            px + cos(q) * r,
            py + 0.2,
            pz + sin(q) * r,
            0.2,
            0xffd04a,
            1,
          )
        }
      }
      dots.draw(n)
      // Behind the shoulder, then after the disc, then round the basket.
      const at = hand ? { x: lie[0], y: y0, z: lie[1] } : d,
        way = hand
          ? line()
          : hypot(d.vx, d.vz) > 2
            ? atan2(d.vx, d.vz)
            : line(),
        back = hand ? 4.4 : 6.5,
        ex = at.x - sin(way) * back,
        ez = at.z - cos(way) * back,
        want: [number, number, number] = [
          ex,
          max(at.y + (hand ? 1.5 : 1.7), (floor(ex, ez) ?? at.y - 1) + 1.5),
          ez,
        ],
        to: [number, number, number] = hand
          ? // Looking to the basket, wherever the hill puts it.
            [
              at.x + sin(way) * 12,
              y0 - 0.6 + ((py + 1.5 - y0) * 12) / max(12, toPin()),
              at.z + cos(way) * 12,
            ]
          : [at.x + sin(way) * 5, at.y - 0.1, at.z + cos(way) * 5]
      if (phase === "in") {
        want[0] = px + cos(t * 0.7) * 5
        want[1] = py + 3
        want[2] = pz + sin(t * 0.7) * 5
        to[0] = px
        to[1] = py + 1.5
        to[2] = pz
      }
      const k = eye ? 1 - exp(-dt * (hand ? 4 : 5)) : 1
      const slide = (
        from: [number, number, number] | null,
        b: [number, number, number],
      ): [number, number, number] =>
        from
          ? ([0, 1, 2].map((i) => from[i] + (b[i] - from[i]) * k) as [
              number,
              number,
              number,
            ])
          : b
      eye = slide(eye, want)
      look = slide(look && abs(look[0] - to[0]) < 80 ? look : null, to)
      return { eye, look }
    },
    drop() {
      engine.empty(null)
      me?.drop()
      light.drop()
      flying.drop()
      pins.forEach((p) => p.drop())
      dots.drop()
    },
  }
}
