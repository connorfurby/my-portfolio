import { edge, saw, twisted } from "./ladder"
import { FLOOR, RINK as HALL } from "./bakke"
import { clearIce, ICE, onLake } from "./pond"
import type { Bit } from "./engine"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  cheer,
  clamp,
  dust,
  ease,
  frame,
  mix,
  posed,
  stride,
  type Field,
  type Sport,
} from "./play"

// Hockey at the Bakke: one breakaway after another, on a goalie who learns.
// Skate in, make him move, and put it where he was. After a while somebody
// starts skating back.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp } = Math
// The sheet at the Bakke, or one cleared on the lake.
let RINK = HALL,
  Y = FLOOR + 0.13,
  GOAL = RINK.x + 26.7,
  W = RINK.d - 1.2
// The goal is at the east end.
const HALF = 1,
  BAR = 1.35
const stick: Bit[] = [
  [0, 0, 0, 0.07, 1.5, 0.07, 0x2a2440],
  [0.02, -0.02, 0.24, 0.07, 0.14, 0.5, 0xffd04a, 0.3],
]
const pads: Bit[] = [
  [-0.26, 0, 0.14, 0.34, 0.86, 0.2, 0xfff6ec],
  [0.26, 0, 0.14, 0.34, 0.86, 0.2, 0xfff6ec],
  [0, 0.86, 0.12, 0.8, 0.7, 0.24, 0xc5203a],
]
export const goalieOf = (n: number) => {
  const k = 1 - exp(-n / 9)
  return {
    pace: mix(1.5, 4, k),
    late: mix(0.34, 0.1, k),
    wide: mix(0.32, 0.54, k),
  }
}
export function shootout(w: Field): Sport {
  RINK = onLake(w.spot)
  Y = w.spot ? ICE : FLOOR + 0.13
  GOAL = RINK.x + 26.7
  W = RINK.d - 1.2
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(52),
    ice = kit.keep(dust(e, 200, 60)),
    me = kit.figure(w.body),
    mine = kit.make(stick),
    puck = kit.make([[0, 0, 0, 0.26, 0.1, 0.26, 0x17102d, 0.2]]),
    him = kit.figure(
      person({
        ...outfit(58),
        coat: 0xc5203a,
        trim: 0xfff6ec,
        pants: 0x2a2440,
        pack: undefined,
        scarf: undefined,
        hat: 0xfff6ec,
      }),
    ),
    armor = kit.make(pads),
    chaser = kit.figure(
      person({
        ...outfit(23),
        coat: 0x26407c,
        trim: 0xffd04a,
        pants: 0x2a2440,
        pack: undefined,
        scarf: undefined,
        hat: 0x26407c,
      }),
    ),
    cage = kit.swarm(260),
    p = posed(0.9)
  const most = twisted("one") ? 1 : 3
  if (w.spot) clearIce(kit, w.spot)
  // Everybody else gets off the ice for this.
  e.empty([RINK.x - RINK.w, RINK.x + RINK.w, RINK.z - RINK.d, RINK.z + RINK.d])
  // A net that shows from a long way down the ice.
  {
    let i = 0
    for (let a = 0; a <= 12; a++) {
      const q = a / 12
      for (const s of [-1, 1])
        cage.set(i++, GOAL, Y + q * BAR, RINK.z + s * HALF, 0.13, 0xe0304a, 0.8)
      cage.set(
        i++,
        GOAL,
        Y + BAR,
        RINK.z + mix(-HALF, HALF, q),
        0.13,
        0xe0304a,
        0.8,
      )
    }
    for (let a = 0; a <= 14; a++)
      for (let b = 0; b <= 8; b++)
        cage.set(
          i++,
          GOAL + 0.9 - b * 0.05,
          Y + (b / 8) * BAR,
          RINK.z + mix(-HALF, HALF, a / 14),
          0.035,
          0xffffff,
          0.5,
        )
    cage.draw(i)
  }
  let phase: "in" | "shot" | "after" | "over" = "in",
    t = 0,
    n = 0,
    lives = most,
    goals = 0,
    run = 0,
    longest = 0,
    score = 0,
    x = 0,
    z = RINK.z,
    vx = 0,
    vz = 0,
    beat = 0,
    lean = 0,
    wind = 0,
    // The puck, on the stick or off it.
    px = 0,
    pz = 0,
    py = 0,
    ux = 0,
    uy = 0,
    uz = 0,
    deke = 9,
    dekeWay = 1,
    // The goalie: where he is, where he thinks he should be, and down.
    gz = RINK.z,
    seen = RINK.z,
    drop_ = 0,
    // The one chasing.
    cx = 0,
    cz = 0,
    slow = 1
  const reset = () => {
    phase = "in"
    t = 0
    x = RINK.x - 12
    z = RINK.z + any(-4, 4)
    vx = 5.5
    vz = 0
    wind = 0
    gz = seen = RINK.z
    drop_ = 0
    deke = 9
    slow = 1
    cx = x - max(1.7, 7 - (n + edge(14)) * 0.35)
    cz = z + any(-4, 4)
  }
  reset()
  const settle = (good: boolean, text: string, more = 0) => {
    if (phase === "after" || phase === "over") return
    phase = "after"
    t = 0
    n++
    saw(good)
    if (good) {
      goals++
      run++
      longest = max(longest, run)
      const got = 10 + more + min(15, (run - 1) * 3)
      score += got
      w.shout(`${text} +${got}`)
      w.sound("horn")
      w.sound("roar")
      slow = 0.45
      cheer(ice, GOAL - 1, Y + 1.6, pz, 40)
    } else {
      run = 0
      lives--
      w.shout(text, true)
      w.sound("gasp")
    }
  }
  const shoot = () => {
    const power = clamp(wind / 0.75),
      // Where the stick is pointing: across by the thumb, and up with power.
      aimZ = RINK.z + k.x * 0.95 + any(-0.13, 0.13) * (0.3 + power),
      high = clamp(0.12 + power * 0.95 + k.y * 0.45, 0.05, 1.6),
      far = max(1, GOAL - px),
      v = mix(15, 27, power),
      s = far / v
    ux = v
    uz = (aimZ - pz) / s
    uy = (high - 0.05) / s + 4.9 * s
    phase = "shot"
    t = 0
    w.sound(power > 0.7 ? "thump" : "tick")
  }
  return {
    frame(real, time) {
      const dt = real * slow
      t += dt
      deke += dt
      const g = goalieOf(n + edge(30))
      if (twisted("small")) g.wide *= 1.18
      if (phase === "in") {
        vx = ease(vx, 7.4 + k.y * 2.2 - wind * 2.4, 2.2, dt)
        vz = ease(
          vz,
          k.x * 6.4 + (deke < 0.3 ? dekeWay * 7.5 : 0),
          deke < 0.3 ? 12 : 4.2,
          dt,
        )
        x += vx * dt
        z = clamp(z + vz * dt, RINK.z - W, RINK.z + W)
        beat += dt * 5
        if (k.hits2 && deke > 0.7) {
          // Pulls it across, and himself after it.
          deke = 0
          dekeWay = abs(k.x) > 0.2 ? Math.sign(k.x) : z > RINK.z ? -1 : 1
          w.sound("skid")
        }
        if (k.main) wind = min(1.1, wind + dt)
        else if (wind) shoot()
        if (k.lets && !wind) shoot()
        px = x + 1.05
        pz =
          z + 0.32 + sin(beat * 2.4) * 0.16 + (deke < 0.35 ? dekeWay * 0.5 : 0)
        py = 0.05
        if (n > 3) {
          // Somebody coming back hard.
          const chase = 8.3 + min(2.4, n * 0.12)
          const dx = x - 0.4 - cx,
            dz = z - cz,
            l = hypot(dx, dz) || 1
          cx += (dx / l) * min(chase * dt, l)
          cz += (dz / l) * min(4.6 * dt, l)
          if (l < 0.75) {
            if (deke < 0.4) {
              cx -= 5
              score += 5
              w.shout("Around him +5")
            } else settle(false, "Caught from behind")
          }
        }
        if (x > GOAL - 1.7) settle(false, "Ran out of ice")
      }
      if (phase === "shot" || phase === "after") {
        x += vx * dt
        z += vz * dt
        vx *= exp(-dt * (x > GOAL - 5 ? 4 : 1))
        vz *= exp(-dt * 2)
        x = min(x, GOAL - 1.4)
        const steps = 4
        for (let i = 0; i < steps; i++) {
          const s = dt / steps,
            was = px
          uy -= 9.8 * s
          px += ux * s
          py += uy * s
          pz += uz * s
          if (py < 0.05) {
            py = 0.05
            uy = abs(uy) * 0.3
          }
          if (phase === "shot" && was < GOAL - 0.75 && px >= GOAL - 0.75) {
            // The goalie, who is wider down low and has a glove up high.
            const off = abs(pz - gz),
              wide = g.wide + (py < 0.45 ? drop_ * 0.2 : 0.04)
            if (off < wide && py < 1.5) {
              ux = -any(3, 7)
              uz = any(-6, 6)
              uy = any(0, 3)
              w.sound("thud")
              settle(
                false,
                py > 0.8
                  ? "Glove save"
                  : drop_ > 0.4
                    ? "Pad save"
                    : "Right at him",
              )
            }
          }
          if (phase === "shot" && was < GOAL && px >= GOAL) {
            const off = abs(pz - RINK.z)
            if (off < HALF - 0.05 && py < BAR - 0.05) {
              const top = py > 0.95,
                side = off > 0.68
              settle(
                true,
                top && side
                  ? "Top shelf"
                  : py < 0.3 && side
                    ? "Five hole’s cousin"
                    : "Goal",
                top && side ? 12 : side ? 6 : 0,
              )
            } else if (off < HALF + 0.12 && py < BAR + 0.12) {
              ux = -8
              uz = any(-4, 4)
              w.sound("bulbs")
              settle(false, "Off the iron")
            } else settle(false, off > HALF ? "Wide" : "Over the net")
          }
          if (px > GOAL + 0.75 && abs(pz - RINK.z) < HALF) {
            px = GOAL + 0.75
            ux = uz = 0
          } else if (px > RINK.x + RINK.w - 0.3) ux = -abs(ux) * 0.4
        }
        if (phase === "after") ux *= exp(-dt * 0.4)
        if (phase === "shot" && t > 2.5) settle(false, "Nothing on it")
      }
      if (phase === "after" && t > 1.4 * slow + 0.5) {
        if (lives <= 0) {
          phase = "over"
          w.done({
            score,
            text:
              goals > 15
                ? "They want you at LaBahn on Friday. Bring the hands."
                : goals > 7
                  ? "The goalie has stopped making eye contact."
                  : goals > 2
                    ? "Good hands. Look up a bit sooner."
                    : "He read you like a menu.",
            rows: [
              ["Goals", String(goals)],
              ["Best run", String(longest)],
            ],
          })
        } else reset()
      }
      // ----------------------------------------------------------- the goalie
      seen = ease(
        seen,
        phase === "in" ? pz : phase === "shot" ? pz + uz * 0.12 : gz,
        1 / g.late,
        dt,
      )
      const cut = clamp((GOAL - px) / 18),
        post = clamp(
          RINK.z + (seen - RINK.z) * mix(1, 0.34, cut),
          RINK.z - 0.8,
          RINK.z + 0.8,
        )
      gz += clamp(post - gz, -g.pace * dt, g.pace * dt)
      drop_ = ease(
        drop_,
        phase === "shot" || (phase === "in" && GOAL - px < 3.4) ? 1 : 0,
        9,
        dt,
      )
      stride(p, 0, 0, time)
      p.x = GOAL - 0.75
      p.y = Y - drop_ * 0.34
      p.z = gz
      p.yaw = -PI / 2
      p.floor = Y
      p.swing[2] = 0.7
      p.swing[3] = 1.1
      p.side[2] = -0.7 - drop_ * 0.3
      p.side[3] = 0.7 + drop_ * 0.3
      p.side[4] = -0.5 * drop_
      p.side[5] = 0.5 * drop_
      p.pitch = 0.18
      him.pose(p)
      armor.at(
        GOAL - 0.8,
        Y - drop_ * 0.2,
        gz,
        -PI / 2,
        0.1,
        0,
        1 + drop_ * 0.16,
      )
      const on = n > 3 && phase !== "over"
      chaser.show(on)
      if (on) {
        stride(p, time * 11, 1.5, time)
        p.x = cx
        p.y = Y
        p.z = cz
        p.yaw = atan2(x - cx, z - cz)
        p.floor = Y
        p.pitch = 0.4
        chaser.pose(p)
      }
      // --------------------------------------------------------------- me
      lean = ease(lean, clamp(vz * 0.05, -0.4, 0.4), 8, dt)
      stride(p, beat * 1.3, phase === "in" ? 1.3 : 0.2, time)
      p.x = x
      p.y = Y
      p.z = z
      p.yaw = PI / 2 - vz * 0.05
      p.roll = lean
      p.pitch = 0.32
      p.floor = Y
      const back = clamp(wind / 0.6)
      p.swing[2] = mix(0.8, -0.9, back)
      p.swing[3] = mix(0.9, -0.5, back)
      if (phase === "after" && slow < 1) p.swing[2] = p.swing[3] = 2.8
      me.pose(p)
      mine.at(
        x + 0.62 - back * 1.1,
        Y + 0.05 + back * 0.55,
        z + 0.32,
        PI / 2,
        -0.55 + back * 1.5,
        0,
      )
      puck.at(px, Y + py, pz, time * 5)
      if (phase === "in" && Math.random() < dt * (12 + abs(vz) * 5))
        ice.add(
          x - 0.4,
          Y + 0.05,
          z,
          any(-2, 0),
          any(0.4, 1.4),
          any(-1, 1) - vz * 0.2,
          0xfff6ec,
          0.09,
          0.4,
        )
      ice.draw(real, Y + 0.01, (put) => {
        if (phase !== "in") return
        // Where it would go if it were let go of now.
        const power = clamp(wind / 0.75),
          high = clamp(0.12 + power * 0.95 + k.y * 0.45, 0.05, 1.6)
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * PI * 2 + time * 2
          put(
            GOAL - 0.1,
            Y + high + sin(a) * 0.2,
            RINK.z + k.x * 0.95 + cos(a) * 0.2,
            0.07,
            wind ? 0xffd04a : 0xffffff,
            1,
          )
        }
      })
      const tall = k.aspect < 1
      aim(
        f,
        x - (tall ? 8.4 : 6.4),
        Y + (tall ? 4.4 : 3.3),
        mix(z, RINK.z, 0.25),
        GOAL,
        Y + 0.5,
        mix(z, RINK.z, 0.72),
        1 - exp(-real * 6),
      )
      f.room = !w.spot
      f.score = score
      f.big = String(score)
      f.small = `${goals} ${goals === 1 ? "goal" : "goals"} · ${"●".repeat(max(0, lives))}${"○".repeat(most - lives)}`
      f.bar = wind ? min(1, wind / 1.1) : -1
      f.lo = 0.3
      f.hi = 0.72
      f.main = phase === "in" ? "Hold, let go" : ""
      f.second = phase === "in" ? "Deke" : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
