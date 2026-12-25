import { edge, saw, twisted } from "./ladder"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  bob,
  cheer,
  clamp,
  dust,
  frame,
  mix,
  posed,
  stride,
  wild,
  type Field,
  type P2,
  type Sport,
} from "./play"

// Field goals, at the real end of the real field. The snap, the hold, three
// steps, and whatever the wind is doing. They back it up after every one.
const { sin, cos, abs, min, max, PI, hypot, floor, exp } = Math
const CX = -2322,
  CZ = 521,
  // Ninety-one metres of field between the goal lines, and posts at the back.
  POSTS = CZ - 56.2,
  HALF = 2.95,
  BAR = 3.9,
  TALL = 12
export const TEE: P2 = [CX, CZ - 20]
// How far each one is, in yards, and where the ball is spotted across the field.
export const yards = (n: number) => min(63, 22 + n * 3 + floor(n / 4) * 2)
const spots = [0, -2.8, 2.8, -1.4, 2.8, -2.8]
export function kicking(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(44),
    gy = g.low(CX, CZ - 20) ?? e.height(CX, CZ) + 0.6,
    paper = kit.keep(dust(e, 160, 120)),
    ball = kit.make([
      [0, -0.12, 0, 0.24, 0.24, 0.34, 0x8a4a2c, 0.2],
      [0, -0.08, 0, 0.16, 0.16, 0.5, 0x8a4a2c, 0.2],
      [0, 0.11, 0, 0.05, 0.03, 0.2, 0xfff6ec, 0.6],
    ]),
    me = kit.figure(w.body),
    // The holder, seven in front, and as many again who would rather it missed.
    line = Array.from({ length: 14 }, (_, i) =>
      kit.figure(
        person({
          ...outfit(i * 7 + 3),
          coat: i < 7 ? 0xc5203a : 0xf0e8dc,
          trim: i < 7 ? 0xfff6ec : 0x2a2440,
          pants: i < 7 ? 0xfff6ec : 0x3a3450,
          hat: i < 7 ? 0xfff6ec : 0x2a2440,
          pack: undefined,
          scarf: undefined,
        }),
      ),
    ),
    holder = kit.figure(
      person({
        ...outfit(88),
        coat: 0xc5203a,
        trim: 0xfff6ec,
        pants: 0xfff6ec,
        hat: 0xfff6ec,
        pack: undefined,
        scarf: undefined,
      }),
    ),
    p = posed(0.92)
  e.empty([CX - 24, CX + 24, CZ - 58, CZ + 30])
  const most = twisted("one") ? 1 : 3
  let phase: "aim" | "power" | "curl" | "run" | "fly" | "after" | "over" =
      "aim",
    t = 0,
    n = 0,
    lives = most,
    far = 22,
    made = 0,
    far_ = 0,
    score = 0,
    run = 0,
    wind = 0,
    au = 0,
    power = 0,
    hook = 0,
    x = CX,
    z = CZ,
    // The ball.
    bx = 0,
    by = 0,
    bz = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    spin = 0,
    slow = 1,
    judged = false
  const place = () => {
    phase = "aim"
    t = 0
    far = min(66, yards(n) + floor(edge(24)))
    const d = far * 0.914
    x = CX + spots[n % spots.length]
    z = POSTS + d
    wind =
      (n + edge(12) < 2
        ? any(-1, 1)
        : any(-1, 1) * min(7.5, 2 + (n + edge(12)) * 0.45)) *
      (twisted("wind") ? 1.6 : 1)
    au = power = hook = 0
    bx = x
    by = 0.16
    bz = z
    vx = vy = vz = 0
    judged = false
    slow = 1
  }
  place()
  const settle = (good: boolean, text: string, more = 0) => {
    judged = true
    phase = "after"
    t = 0
    saw(good)
    if (good) {
      made++
      run++
      far_ = max(far_, far)
      const got = 3 + floor(far / 10) * 2 + more + min(9, run - 1)
      score += got
      w.shout(`${text} +${got}`)
      w.sound("roar")
      w.sound("horn")
      cheer(paper, x, gy + 2, z, 50)
      slow = 0.5
    } else {
      run = 0
      lives--
      w.shout(text, true)
      w.sound("gasp")
    }
    n++
  }
  const kick = () => {
    const d = z - POSTS,
      p_ = power > 0.86 ? 0.86 - (power - 0.86) * 0.7 : power,
      v = mix(13, 28.5, clamp(p_ / 0.86)),
      up = mix(0.86, 0.66, clamp((d - 20) / 38)),
      way =
        Math.atan2(CX - x, d) +
        au +
        wild() * 0.012 +
        (power > 0.9 ? wild() * 0.06 : 0)
    vx = sin(way) * cos(up) * v
    vz = -cos(way) * cos(up) * v
    vy = sin(up) * v
    by = 0.2
    phase = "fly"
    t = 0
    w.sound("thump")
    for (let i = 0; i < 9; i++)
      paper.add(
        x,
        gy + 0.05,
        z,
        any(-1, 1),
        any(1, 3),
        any(-3, 0),
        0x4a9a5a,
        0.1,
        0.5,
      )
  }
  return {
    frame(real, time) {
      const dt = real * slow
      t += dt
      if (phase === "aim") {
        // Swings on its own a little, and further as it gets further out.
        au = clamp(au + k.x * dt * 0.2 + k.dx * 0.5, -0.3, 0.3)
        if (k.hits) {
          phase = "power"
          t = 0
          w.sound("tap")
        }
      } else if (phase === "power") {
        const q = (t / 0.95) % 2
        power = q < 1 ? q : 2 - q
        if (k.lets && t > 0.08) {
          phase = "curl"
          t = 0
          w.sound("tick")
        }
      } else if (phase === "curl") {
        // The needle: as near the middle as they can stop it.
        hook = sin(t * 4.6)
        if (k.hits || t > 3) {
          phase = "run"
          t = 0
        }
      } else if (phase === "run" && t > 0.62) kick()
      if (phase === "fly" || phase === "after") {
        for (let i = 0; i < 4; i++) {
          const s = dt / 4,
            was = bz,
            v = hypot(vx, vy, vz)
          vy -= (9.8 + vy * 0.0045 * v) * s
          vx += (wind * 0.32 + hook * hook * hook * 4.4 - vx * 0.0045 * v) * s
          vz -= vz * 0.0045 * v * s
          bx += vx * s
          by += vy * s
          bz += vz * s
          if (by < 0.16) {
            by = 0.16
            vy = abs(vy) * 0.45
            vx = vx * 0.6 + any(-1, 1)
            vz *= 0.6
            if (!judged) settle(false, "Short")
          }
          if (!judged && was > z - 7.5 && bz <= z - 7.5 && by < 2.75) {
            vz *= -0.2
            w.sound("thud")
            settle(false, "Blocked")
          }
          if (!judged && was > POSTS && bz <= POSTS) {
            const off = abs(bx - CX)
            if (abs(off - HALF) < 0.24 && by > BAR - 0.3 && by < TALL) {
              w.sound("bulbs")
              if (off < HALF) settle(true, "In off the upright", 4)
              else {
                vx = Math.sign(bx - CX) * 6
                vz = 4
                settle(false, "Off the upright")
              }
            } else if (abs(by - BAR) < 0.24 && off < HALF) {
              w.sound("bulbs")
              settle(
                vy > -6,
                vy > -6 ? "Over off the crossbar" : "Off the crossbar",
                5,
              )
              vy = 4
            } else if (by < BAR) settle(false, "Short")
            else if (off < HALF)
              settle(
                true,
                off < 0.7 ? "Dead center" : `Good from ${far}`,
                off < 0.7 ? 3 : 0,
              )
            else settle(false, bx > CX ? "Wide right" : "Wide left")
          }
        }
        spin += dt * 13
      }
      if (phase === "after" && t > 1.6 * slow + 0.5) {
        slow = 1
        if (lives <= 0) {
          phase = "over"
          w.done({
            score,
            text:
              far_ >= 55
                ? "That one is going on the wall at Camp Randall."
                : far_ >= 43
                  ? "Coach is pretending not to have seen it."
                  : made > 2
                    ? "Automatic, up to a point."
                    : "It’s mostly the wind. Tell everybody it was the wind.",
            rows: [
              ["Made", String(made)],
              ["Longest", far_ ? far_ + " yards" : "None yet"],
            ],
          })
        } else place()
      }
      // ------------------------------------------------------------- drawing
      const live = phase === "aim" || phase === "power" || phase === "curl",
        q = phase === "run" ? t / 0.62 : live ? 0 : 1
      stride(p, q * 8, q > 0 && q < 1 ? 1.6 : 0, time)
      p.x = x - mix(1.9, 0.35, q)
      p.z = z + mix(2.6, 0.4, q)
      p.y = gy + bob(q * 8, q)
      p.yaw = PI - mix(0.55, 0.1, q)
      p.floor = gy
      if (phase === "fly" && t < 0.5) {
        p.swing[4] = 1.7 * (1 - t / 0.5)
        p.pitch = -0.2
      }
      if (phase === "after" && slow < 1) p.swing[2] = p.swing[3] = 2.9
      me.pose(p)
      stride(p, 0, 0, time)
      p.x = x + 0.75
      p.z = z
      p.y = gy - 0.42
      p.yaw = -PI / 2
      p.floor = gy
      p.pitch = 0.35
      p.swing[2] = p.swing[3] = 1.1
      p.swing[4] = 1.4
      holder.pose(p)
      line.forEach((m, i) => {
        const ours = i < 7,
          j = (i % 7) - 3,
          go =
            phase === "fly" || phase === "after"
              ? min(1, t * 2)
              : phase === "run"
                ? t * 0.6
                : 0
        stride(p, time * 9 + i, go > 0 && go < 1 ? 1 : 0, time + i)
        p.x = x + j * 1.05 + (ours ? 0 : 0.4)
        p.z = z - 6.4 - (ours ? 0 : 1.3 - go * 0.5)
        const leap =
          !ours && phase === "fly" ? sin(clamp(t / 0.7) * PI) * 0.5 : 0
        p.y = gy + leap - (live ? 0.18 : 0)
        p.yaw = ours ? PI : 0
        p.pitch = live ? 0.55 : ours ? 0.3 : 0
        p.floor = gy
        if (!ours && phase === "fly") p.swing[2] = p.swing[3] = 2.9
        else if (live) p.swing[2] = 0.9
        m.pose(p)
      })
      const flying = phase === "fly" || phase === "after"
      ball.at(
        bx,
        gy + by + (flying ? 0 : 0.1),
        bz,
        0,
        flying ? spin : -PI / 2 + 0.2,
        0,
        1.15,
      )
      paper.draw(real, gy + 0.03, (put) => {
        if (live) {
          // The line of it on the grass, with the wind on it as well.
          for (let i = 1; i < 26; i++) {
            const d = i * 1.5,
              way = Math.atan2(CX - x, z - POSTS) + au
            put(
              x + sin(way) * d,
              gy + 0.08,
              z - cos(way) * d,
              0.12,
              0xffd04a,
              1,
            )
          }
        }
        // Streamers on the posts say which way it is blowing.
        for (const s of [-1, 1])
          for (let i = 0; i < 9; i++)
            put(
              CX + s * HALF + i * 0.028 * wind * 1.5,
              gy +
                TALL -
                i * 0.05 * max(0, 5 - abs(wind)) * 0.5 +
                sin(time * 7 + i) * 0.05,
              POSTS,
              0.16,
              0xff7a3a,
              0.9,
            )
        // The needle.
        if (phase === "curl")
          for (let i = -10; i <= 10; i++) {
            const at = i / 10,
              near = abs(at - hook) < 0.07
            put(
              x + at * 1.3,
              gy + 2.7 + (near ? 0.16 : 0),
              z - 1,
              near ? 0.26 : 0.1,
              near
                ? 0xffffff
                : abs(at) < 0.25
                  ? 0x7ee0a0
                  : abs(at) < 0.6
                    ? 0xffd04a
                    : 0xff5a5a,
              1,
            )
          }
      })
      const tall = k.aspect < 1,
        chase = flying ? clamp((z - bz) / max(1, z - POSTS)) : 0,
        d = z - POSTS
      aim(
        f,
        mix(x, CX, chase * 0.6) + 0.4,
        gy + mix(tall ? 3.8 : 3.1, 7, chase),
        z + (tall ? 11.5 : 8.6) - chase * d * 0.62,
        mix(x, CX, 0.6 + chase * 0.4),
        gy + mix(tall ? 1.6 : 3.4, 5.5, chase),
        mix(z - 16, POSTS, chase),
        1 - exp(-real * 4.5),
      )
      f.score = score
      f.big = String(score)
      f.small = `${phase === "after" ? "" : far + " yards · "}${abs(wind) < 0.6 ? "Still air" : `Wind ${Math.round(abs(wind) * 2.2)} ${wind > 0 ? "→" : "←"}`} · ${"●".repeat(max(0, lives))}${"○".repeat(most - lives)}`
      f.bar = phase === "power" ? power : -1
      f.lo = clamp(0.36 + (z - POSTS - 20) * 0.0132, 0.3, 0.84)
      f.hi = 0.9
      f.main =
        phase === "aim"
          ? "Hold"
          : phase === "power"
            ? "Let go"
            : phase === "curl"
              ? "Stop it in the middle"
              : ""
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
