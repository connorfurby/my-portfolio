// The last play, by ear. The play runs with the scroll, so every sound here is
// tied to a moment in it: the count, the snap, the pads, the throw, the catch,
// and then the whole stadium.
import { ball, CATCH, SNAP, THROW } from "./football"
import * as s from "./samples"
import type { Ctx, Hit, Out } from "./samples"
const { min, max, random } = Math
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v))

// Midfield on the map.
export const FIELD = [-2322, 500] as const
type Once = (hit: Hit, level: number, wait?: number, side?: number) => void
// When in the play, how loud, and where: at the line, with the ball, or from the
// speakers on the scoreboard.
type Moment = [
  when: number,
  hit: Hit,
  level: number,
  from: "line" | "ball" | "air",
]
const LEAP = CATCH - 0.03
const moments: Moment[] = [
  [-0.95, s.fourth, 0.62, "air"],
  [-0.14, s.down, 0.42, "line"],
  [-0.03, s.set, 0.45, "line"],
  [0.075, s.hut, 0.55, "line"],
  [SNAP, s.snap, 0.6, "line"],
  [SNAP + 0.012, s.pile, 0.75, "line"],
  [THROW - 0.012, s.pass, 0.95, "ball"],
  [THROW + 0.02, s.gasp, 0.85, "air"],
  // The rush gets there a moment too late.
  [THROW + 0.045, s.pile, 0.8, "line"],
  [LEAP, s.pads, 0.7, "ball"],
  [CATCH, s.grab, 1, "ball"],
]
export function saturday(c: Ctx, out: Out, once: Once) {
  let was = -9,
    moved = -9,
    shoved = 0,
    ran = 0,
    scored = 0,
    cheered = 0,
    crowd: { g: GainNode; tone: BiquadFilterNode; stop: () => void } | null =
      null,
    quiet = 0
  const o = [0, 0, 0, 0]
  const seat = () => {
    if (crowd) return crowd
    const g = c.createGain(),
      tone = c.createBiquadFilter()
    g.gain.value = 0
    tone.type = "lowpass"
    tone.frequency.value = 900
    tone.connect(g).connect(out)
    return (crowd = { g, tone, stop: s.roar(c, tone) })
  }
  return {
    // `q` runs from 0 at the snap to 1. `side` says which speaker a spot on the
    // field is nearer. Returns how much of the sound the game wants, 0 to 1.
    hear(
      q: number,
      now: number,
      dt: number,
      side: (u: number, v: number) => number,
    ) {
      if (q < -1.6) {
        was = q
        scored = 0
        if (crowd && (quiet += dt) > 3) {
          crowd.stop()
          crowd.g.disconnect()
          crowd = null
        } else crowd?.g.gain.setTargetAtTime(0, now, 0.5)
        return 0
      }
      quiet = 0
      const { g, tone } = seat(),
        spot = (from: Moment[3]) => {
          if (from === "air") return 0
          if (from === "line") return side(0, -9)
          ball(clamp(q), o)
          return side(o[0], o[1])
        }
      // Forward only. Scrolling back rewinds in silence, and arms it all again.
      const step = q - was
      if (step > 0) {
        for (const [when, hit, level, from] of moments)
          // Jumping straight past something doesn't play it late.
          if (was < when && q >= when && q - when < 0.2)
            once(hit, level, 0, spot(from))
        if (was < CATCH && q >= CATCH && now - scored > 7) {
          scored = now
          once(s.erupt, 0.62)
          once(s.touchdown, 1.7, 0.95)
          once(s.whistle, 0.6, 0.25, spot("ball"))
          once(s.horn, 0.45, 4.6, -0.5)
          for (const [wait, x] of [
            [0.1, -0.7],
            [0.55, 0.6],
            [4.3, 0.1],
            [5.2, -0.3],
          ])
            once(s.shell, 0.5, wait, x)
          // The band has been waiting for this.
          once(s.fanfare, 0.55, 5, 0.35)
          cheered = now + 5.5
        }
        // Pads all along the line for as long as the pocket holds, then again
        // where everybody comes down.
        const line = q > SNAP + 0.02 && q < THROW + 0.05,
          heap = q > CATCH - 0.02 && q < CATCH + 0.07
        if ((line || heap) && q - moved > 0.012 && now > shoved) {
          moved = q
          shoved = now + 0.09 + random() * 0.16
          once(
            s.pads,
            0.35 + random() * 0.4,
            random() * 0.05,
            clamp(spot(line ? "line" : "ball") + random() * 0.8 - 0.4, -1, 1),
          )
        }
        // Cleats, going away down the field.
        if (q > SNAP && q < LEAP && q - ran > 0.008) {
          ran = q
          once(s.cleat, 0.3, random() * 0.06, random() * 1.4 - 0.7)
        }
      } else if (step < -0.002) moved = ran = q
      was = q
      // The noise builds while the ball hangs, breaks when it comes down, and
      // settles to a steady cheer for as long as anyone stands there.
      const hang = clamp((q - THROW) / (CATCH - THROW)),
        before = 0.1 + 0.1 * clamp(q / SNAP + 1) + 0.42 * hang ** 1.6,
        after = scored ? now - scored : 99,
        won = 0.42 + 0.4 * clamp(1 - (after - 5) / 9),
        // Leave a gap in it for the man with the microphone.
        talk = after > 0.8 && after < 4 ? 0.42 : 1,
        near = clamp((q + 1.6) / 1.1)
      g.gain.setTargetAtTime(
        near * (q >= CATCH ? won * talk : before),
        now,
        q >= CATCH ? 0.16 : 0.3,
      )
      tone.frequency.setTargetAtTime(
        q >= CATCH ? 15000 : 1500 + 6500 * hang,
        now,
        0.25,
      )
      if (q >= CATCH && now > cheered) {
        once(s.cheer, 0.4 + random() * 0.3, 0, random() * 1.6 - 0.8)
        cheered = now + 1.6 + random() * 2.6
      }
      return near
    },
  }
}
