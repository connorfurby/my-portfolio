import type { Engine } from "./engine"
import { PLACE } from "./rooms"
import type { SoundName } from "./sound"

// One lane under Union South. Press once to stop the line, again to stop the
// aim, and the ball does the rest. Three frames.
const { sin, cos, hypot, abs, max, PI } = Math
type Pin = { x: number; z: number; vx: number; vz: number; fall: number }
const rackUp = (): Pin[] =>
  [0, 1, 2, 3].flatMap((r) =>
    Array.from({ length: r + 1 }, (_, i) => ({
      x: (i - r / 2) * 0.42,
      z: 10.2 + r * 0.4,
      vx: 0,
      vz: 0,
      fall: 0,
    })),
  )
export function bowl(
  engine: Engine,
  sound: (s: SoundName) => void,
  say: (text: string) => void,
  done: (score: number) => void,
) {
  const cubes = engine.swarm(120),
    [X, Y, Z] = PLACE
  let pins = rackUp(),
    phase: "line" | "aim" | "roll" | "wait" = "line",
    t = 0,
    x = 0,
    a = 0,
    ball = { x: 0, z: -4, vx: 0, vz: 0 },
    frame = 1,
    ball2 = false,
    score = 0,
    before = 0
  const tell = () =>
    say(
      phase === "line"
        ? `Frame ${frame} of 3. Press to pick your line`
        : "Press to pick your aim",
    )
  tell()
  const down = () => pins.filter((p) => p.fall > 0).length
  return {
    press() {
      if (phase === "line") {
        phase = "aim"
        t = 0
        sound("tap")
        tell()
      } else if (phase === "aim") {
        phase = "roll"
        t = 0
        ball = { x, z: -4, vx: sin(a) * 11, vz: cos(a) * 11 }
        sound("toss")
        say("")
      }
    },
    frame(dt: number) {
      t += dt
      if (phase === "line") x = sin(t * 2.1) * 0.72
      if (phase === "aim") a = sin(t * 2.6) * 0.085
      if (phase === "roll") {
        // Small steps, since a pin is thinner than one frame of ball.
        for (let k = 0; k < 6; k++) {
          const h = dt / 6
          ball.x += ball.vx * h
          ball.z += ball.vz * h
          if (abs(ball.x) > 0.95) {
            ball.x = Math.sign(ball.x) * 1.22
            ball.vx = 0
          }
          for (const p of pins) {
            const dx = p.x - ball.x,
              dz = p.z - ball.z,
              d = hypot(dx, dz)
            if (d < 0.31 && abs(ball.x) < 1.1) {
              const push = max(3, ball.vz * 0.75)
              p.vx = (dx / (d || 1)) * push
              p.vz = max(1, (dz / (d || 1)) * push)
              if (!p.fall) {
                p.fall = 0.01
                sound("crash")
              }
              ball.vx -= (dx / (d || 1)) * 0.5
              ball.vz *= 0.97
            }
          }
          for (let i = 0; i < pins.length; i++) {
            const p = pins[i]
            if (!p.vx && !p.vz) continue
            p.x += p.vx * h
            p.z += p.vz * h
            p.vx *= 1 - h * 2.6
            p.vz *= 1 - h * 2.6
            // A pin on its way down takes its neighbours along.
            for (let j = 0; j < pins.length; j++) {
              const q = pins[j]
              if (j === i || q.fall) continue
              const dx = q.x - p.x,
                dz = q.z - p.z,
                d = hypot(dx, dz)
              if (d < 0.3 && hypot(p.vx, p.vz) > 1.2) {
                q.fall = 0.01
                q.vx = (dx / (d || 1)) * hypot(p.vx, p.vz) * 0.72
                q.vz = (dz / (d || 1)) * hypot(p.vx, p.vz) * 0.72
              }
            }
          }
        }
        pins.forEach((p) => p.fall && (p.fall = Math.min(1, p.fall + dt * 4)))
        if (ball.z > 13 || t > 4) {
          phase = "wait"
          t = 0
          const n = down() - before
          score += n
          const all = down() === 10
          if (all && !ball2) score += 5
          sound(all ? "roar" : n ? "all" : "gasp")
          say(
            all
              ? ball2
                ? "Spare"
                : "Strike"
              : n
                ? `${n} down`
                : "Gutter. It happens",
          )
        }
      }
      if (phase === "wait" && t > 1.7) {
        const all = down() === 10
        if (ball2 || all) {
          pins = rackUp()
          before = 0
          ball2 = false
          frame++
        } else {
          pins = pins.map((p) => (p.fall ? { ...p, x: 99 } : p))
          before = down()
          ball2 = true
        }
        if (frame > 3) return done(score)
        phase = "line"
        t = 0
        x = a = 0
        ball = { x: 0, z: -4, vx: 0, vz: 0 }
        tell()
      }
      if (phase === "line" || phase === "aim") ball.x = x
      let n = 0
      const put = (
        x: number,
        y: number,
        z: number,
        s: number,
        ink: number,
        glow = 0.4,
      ) => cubes.set(n++, X + x, Y + y, Z + z, s, ink, glow)
      if (ball.z < 13) {
        put(ball.x, 0.34, ball.z, 0.46, 0xc5203a)
        put(ball.x + 0.05, 0.5, ball.z - 0.08, 0.2, 0xff7a8c)
      }
      pins.forEach((p) => {
        if (p.x > 90) return
        const lie = p.fall * PI * 0.5,
          up = cos(lie),
          out = sin(lie)
        put(p.x, 0.12 + 0.1 * up, p.z, 0.2, 0xfff6ec)
        put(p.x, 0.12 + 0.3 * up, p.z + 0.2 * out, 0.19, 0xfff6ec)
        put(p.x, 0.12 + 0.48 * up, p.z + 0.38 * out, 0.13, 0xc5203a)
        put(p.x, 0.12 + 0.62 * up, p.z + 0.52 * out, 0.16, 0xfff6ec)
      })
      if (phase === "aim")
        for (let i = 1; i < 14; i++)
          put(
            x + sin(a) * i * 0.8,
            0.2,
            -4 + cos(a) * i * 0.8,
            0.12,
            0xffd04a,
            1,
          )
      cubes.draw(n)
      const u =
        phase === "roll" || phase === "wait"
          ? Math.min(6.4, max(-4, ball.z))
          : -4
      return {
        eye: [X, Y + 2.7, Z + u - 4.6] as [number, number, number],
        look: [X, Y + 0.5, Z + u + 6] as [number, number, number],
      }
    },
    drop: () => cubes.drop(),
  }
}
