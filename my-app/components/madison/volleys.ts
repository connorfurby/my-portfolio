import { burst, slide } from "./blasts"
import type { Ctx, Hit, Out } from "./samples"

// What a blaster sounds like, built up the way real ones are: a crack at the
// front, a body with some weight, something low that you feel, and the street
// giving a bit of it back. Everything is made on the spot, so nothing loads.
const { random } = Math
type Desk = { dry: GainNode; loud: GainNode; wet: GainNode }
const desks = new WeakMap<Ctx, Desk>()
// One bench for all of them: a bit of grit, a limiter so a crowd of blasts
// never clips, and a short slap off the buildings.
const desk = (c: Ctx, out: Out): Desk => {
  const was = desks.get(c)
  if (was) return was
  const dry = c.createGain(),
    loud = c.createGain(),
    wet = c.createGain(),
    grit = c.createWaveShaper(),
    keep = c.createDynamicsCompressor(),
    room = c.createConvolver(),
    long = Math.floor(c.sampleRate * 0.9),
    hall = c.createBuffer(2, long, c.sampleRate),
    curve = new Float32Array(513)
  for (let i = 0; i < 513; i++) curve[i] = Math.tanh(((i - 256) / 256) * 2.6)
  grit.curve = curve
  keep.threshold.value = -16
  keep.ratio.value = 7
  keep.attack.value = 0.002
  keep.release.value = 0.12
  for (let ch = 0; ch < 2; ch++) {
    const d = hall.getChannelData(ch)
    let low = 0
    for (let i = 0; i < long; i++) {
      const t = i / long,
        // Two hard walls, then a wash.
        slap = i === 2200 + ch * 700 || i === 4600 - ch * 500 ? 7 : 0
      low += ((random() * 2 - 1) * (1 - t) ** 3.2 - low) * 0.34
      d[i] = low + slap * (random() > 0.5 ? 1 : -1) * 0.4
    }
  }
  room.buffer = hall
  wet.gain.value = 0.34
  loud.connect(grit).connect(keep)
  dry.connect(keep)
  wet.connect(room).connect(keep)
  keep.connect(out)
  loud.connect(wet)
  const made = { dry, loud, wet }
  desks.set(c, made)
  return made
}
const crack = (c: Ctx, o: Out, at: number, hz: number, v: number, l = 0.02) =>
  burst(c, o, at, "highpass", hz, hz * 0.7, l, v)
const low = (c: Ctx, o: Out, at: number, hz: number, v: number, l = 0.14) =>
  slide(c, o, at, "sine", hz, hz * 0.32, l, v)
const shot =
  (play: (c: Ctx, d: Desk, at: number) => void): Hit =>
  (c, out, at) =>
    play(c, desk(c, out), at)

// ------------------------------------------------------------ one per blaster
export const zapper = shot((c, { dry, loud }, at) => {
  crack(c, dry, at, 3800, 0.24)
  slide(c, loud, at, "square", 1500, 260, 0.11, 0.16)
  slide(c, loud, at, "sawtooth", 760, 120, 0.09, 0.1)
  low(c, dry, at, 190, 0.3, 0.09)
})
export const confettis = shot((c, { dry, loud, wet }, at) => {
  crack(c, dry, at, 2400, 0.4, 0.03)
  burst(c, loud, at, "lowpass", 5200, 240, 0.26, 0.75)
  low(c, dry, at, 150, 0.85, 0.24)
  burst(c, wet, at, "bandpass", 1400, 500, 0.2, 0.4)
  // Paper, coming down.
  for (let i = 0; i < 5; i++)
    crack(c, dry, at + 0.09 + i * 0.035 + random() * 0.02, 5200, 0.05, 0.03)
  // And the next one going in.
  burst(c, dry, at + 0.34, "bandpass", 1900, 1200, 0.03, 0.3)
  burst(c, dry, at + 0.43, "bandpass", 2600, 1700, 0.03, 0.34)
})
export const buzzer = shot((c, { dry, loud }, at) => {
  crack(c, dry, at, 4200, 0.2, 0.012)
  slide(c, loud, at, "sawtooth", 620, 170, 0.05, 0.15)
  burst(c, loud, at, "bandpass", 1900, 700, 0.045, 0.24)
  low(c, dry, at, 170, 0.24, 0.05)
})
export const longshot = shot((c, { dry, loud, wet }, at) => {
  crack(c, dry, at, 3000, 0.34, 0.018)
  burst(c, loud, at, "bandpass", 2600, 480, 0.09, 0.42)
  slide(c, loud, at, "square", 980, 150, 0.08, 0.11)
  low(c, dry, at, 160, 0.42, 0.1)
  burst(c, wet, at, "lowpass", 1800, 500, 0.06, 0.2)
})
export const mortar = shot((c, { dry, loud, wet }, at) => {
  slide(c, dry, at, "sine", 320, 60, 0.26, 0.8)
  burst(c, loud, at, "bandpass", 620, 180, 0.16, 0.5)
  slide(c, wet, at, "triangle", 520, 90, 0.12, 0.2)
  crack(c, dry, at, 1800, 0.12, 0.03)
})
export const blower = shot((c, { dry, loud }, at) => {
  burst(c, dry, at, "bandpass", 2100 + random() * 500, 1000, 0.06, 0.28)
  slide(c, loud, at, "triangle", 420, 210, 0.05, 0.1)
  low(c, dry, at, 130, 0.18, 0.05)
})
export const flinger = shot((c, { dry, wet }, at) => {
  slide(c, dry, at, "sine", 380, 1050, 0.13, 0.22)
  burst(c, dry, at, "bandpass", 700, 2600, 0.16, 0.34)
  slide(c, wet, at + 0.05, "sine", 1300, 900, 0.22, 0.07)
})
export const fryer = shot((c, { dry, loud }, at) => {
  burst(c, dry, at, "bandpass", 1300 + random() * 700, 3000, 0.12, 0.22)
  burst(c, loud, at, "lowpass", 700, 240, 0.09, 0.18)
  if (random() < 0.3) crack(c, dry, at + 0.03, 4800, 0.1, 0.012)
})
export const rail = shot((c, { dry, loud, wet }, at) => {
  crack(c, dry, at, 5200, 0.5, 0.03)
  slide(c, loud, at, "sawtooth", 2900, 90, 0.34, 0.3)
  low(c, dry, at, 130, 0.9, 0.34)
  for (const [k, v, l] of [
    [1, 0.2, 1.3],
    [2.01, 0.1, 0.9],
    [2.98, 0.07, 0.6],
  ])
    slide(c, dry, at, "sine", 392 * k, 388 * k, l, v)
  burst(c, wet, at, "highpass", 3000, 900, 0.14, 0.5)
})
export const honker = shot((c, { dry, loud }, at) => {
  slide(c, loud, at, "sawtooth", 360, 240, 0.15, 0.2)
  slide(c, loud, at + 0.015, "square", 545, 350, 0.13, 0.1)
  burst(c, dry, at, "bandpass", 900, 1600, 0.12, 0.2)
  low(c, dry, at, 170, 0.34, 0.11)
})
export const freezer = shot((c, { dry }, at) => {
  slide(c, dry, at, "sine", 1700 + random() * 300, 2300, 0.07, 0.07)
  burst(c, dry, at, "highpass", 5200, 6800, 0.06, 0.12)
  slide(c, dry, at, "triangle", 230, 180, 0.07, 0.12)
})
export const coil = shot((c, { dry, loud }, at) => {
  for (let i = 0; i < 3; i++)
    burst(
      c,
      loud,
      at + i * 0.018 + random() * 0.01,
      "bandpass",
      5200,
      1300,
      0.03,
      0.34,
    )
  slide(c, loud, at, "sawtooth", 2300, 90, 0.1, 0.16)
  slide(c, dry, at, "square", 120, 118, 0.12, 0.1)
  low(c, dry, at, 140, 0.3, 0.1)
})
export const launcher = shot((c, { dry, loud, wet }, at) => {
  low(c, dry, at, 180, 0.9, 0.3)
  burst(c, loud, at, "lowpass", 2600, 300, 0.2, 0.55)
  burst(c, dry, at + 0.05, "bandpass", 700, 2400, 0.5, 0.34)
  burst(c, wet, at, "bandpass", 900, 300, 0.2, 0.4)
})
export const brass = shot((c, { dry, loud }, at) => {
  slide(c, loud, at, "sawtooth", 175, 116, 0.06, 0.24)
  slide(c, loud, at, "square", 350, 233, 0.045, 0.08)
  crack(c, dry, at, 2600, 0.16, 0.014)
  low(c, dry, at, 120, 0.4, 0.06)
})
export const big = shot((c, { dry, loud, wet }, at) => {
  slide(c, loud, at, "sawtooth", 240, 900, 0.09, 0.18)
  slide(c, loud, at + 0.05, "square", 900, 130, 0.14, 0.16)
  low(c, dry, at, 110, 0.7, 0.2)
  slide(c, wet, at, "sine", 1200, 300, 0.2, 0.16)
})

// ----------------------------------------------------------------- the handling
const part = (c: Ctx, o: Out, at: number, hz: number, v: number) => {
  burst(c, o, at, "bandpass", hz, hz * 0.7, 0.022, v)
  slide(c, o, at, "triangle", hz * 0.24, hz * 0.14, 0.03, v * 0.3)
}
export const magOut = shot((c, { dry }, at) => {
  part(c, dry, at, 2600, 0.4)
  burst(c, dry, at + 0.05, "bandpass", 1100, 600, 0.09, 0.2)
})
export const magIn = shot((c, { dry }, at) => {
  part(c, dry, at, 1500, 0.55)
  part(c, dry, at + 0.13, 3100, 0.4)
  part(c, dry, at + 0.19, 2300, 0.45)
})
export const perfect = shot((c, { dry }, at) => {
  part(c, dry, at, 1700, 0.5)
  slide(c, dry, at + 0.03, "square", 1046, 1050, 0.09, 0.07)
  slide(c, dry, at + 0.1, "square", 1568, 1572, 0.18, 0.07)
})
export const dry = shot((c, d, at) => part(c, d.dry, at, 3400, 0.3))
export const draw = shot((c, { dry }, at) => {
  burst(c, dry, at, "bandpass", 700, 1900, 0.09, 0.2)
  part(c, dry, at + 0.08, 2200, 0.36)
})
// ------------------------------------------------------------------ what it hit
export const hit = shot((c, { dry }, at) => {
  slide(c, dry, at, "square", 1900 + random() * 260, 1300, 0.028, 0.13)
  crack(c, dry, at, 3600, 0.1, 0.012)
})
export const crit = shot((c, { dry }, at) => {
  slide(c, dry, at, "square", 2300, 2320, 0.045, 0.14)
  slide(c, dry, at + 0.035, "square", 3100, 3120, 0.07, 0.13)
  crack(c, dry, at, 4200, 0.2, 0.02)
})
export const clang = shot((c, { dry }, at) => {
  for (const k of [1, 1.51, 2.27])
    slide(c, dry, at, "triangle", 820 * k, 800 * k, 0.16 / k, 0.1)
  crack(c, dry, at, 3000, 0.24, 0.02)
})
export const shatter = shot((c, { dry, wet }, at) => {
  burst(c, dry, at, "highpass", 2400, 5200, 0.22, 0.4)
  for (let i = 0; i < 7; i++)
    slide(
      c,
      wet,
      at + random() * 0.18,
      "sine",
      2200 + random() * 3000,
      1800,
      0.12,
      0.05,
    )
  low(c, dry, at, 210, 0.4, 0.14)
})
const come = (deep: number): Hit =>
  shot((c, { dry, loud, wet }, at) => {
    slide(c, loud, at, "square", 420 * deep, 1080 * deep, 0.06, 0.13)
    slide(c, loud, at + 0.05, "square", 800 * deep, 120 * deep, 0.16, 0.13)
    burst(c, dry, at + 0.03, "bandpass", 1900 * deep, 500 * deep, 0.13, 0.3)
    if (deep < 0.8) {
      low(c, dry, at, 170 * deep, 0.9, 0.34)
      burst(c, wet, at, "lowpass", 2600, 260, 0.34, 0.6)
    }
  })
export const pip = come(1.5)
export const burstOut = come(1)
export const wreck = come(0.55)
// ------------------------------------------------------------------ what hurts
export const ouch = shot((c, { dry, loud }, at) => {
  low(c, dry, at, 260, 0.6, 0.13)
  burst(c, loud, at, "bandpass", 820, 300, 0.1, 0.4)
  slide(c, dry, at, "sawtooth", 230, 120, 0.13, 0.13)
})
// Twice, like a real one, and hardly there at all.
export const heart: Hit = (c, out, at) => {
  slide(c, out, at, "sine", 88, 42, 0.13, 0.55)
  slide(c, out, at + 0.19, "sine", 74, 38, 0.16, 0.42)
}
export const mend: Hit = (c, out, at) => {
  for (const [i, n] of Array.from([523, 659, 784, 1046].entries()))
    slide(c, out, at + i * 0.06, "sine", n, n, 0.16, 0.09)
}
export const shieldUp: Hit = (c, out, at) => {
  slide(c, out, at, "sawtooth", 180, 760, 0.24, 0.07)
  slide(c, out, at + 0.2, "sine", 1180, 1190, 0.24, 0.09)
}
// ------------------------------------------------------------------- the visitors
export const chitter = shot((c, { dry }, at) => {
  const n = 3 + Math.floor(random() * 4),
    k = 0.8 + random() * 0.5
  for (let i = 0; i < n; i++)
    slide(
      c,
      dry,
      at + i * 0.055,
      "square",
      (900 + random() * 700) * k,
      600 * k,
      0.04,
      0.045,
    )
})
export const growl = shot((c, { dry, loud }, at) => {
  const k = 0.8 + random() * 0.4
  slide(c, loud, at, "sawtooth", 96 * k, 62 * k, 0.5, 0.2)
  slide(c, loud, at + 0.04, "square", 143 * k, 88 * k, 0.4, 0.09)
  burst(c, dry, at, "bandpass", 420, 240, 0.44, 0.2)
})
export const screech = shot((c, { dry, wet }, at) => {
  slide(c, wet, at, "sawtooth", 620, 1900, 0.16, 0.12)
  slide(c, dry, at + 0.12, "sawtooth", 1900, 700, 0.3, 0.1)
})
export const bellow = shot((c, { dry, loud, wet }, at) => {
  slide(c, loud, at, "sawtooth", 58, 96, 0.35, 0.4)
  slide(c, loud, at + 0.3, "sawtooth", 98, 40, 1, 0.42)
  burst(c, wet, at, "lowpass", 900, 200, 1.1, 0.7)
  low(c, dry, at, 80, 0.8, 0.8)
})
// ------------------------------------------------------------------ getting about
export const landing = shot((c, { dry }, at) => {
  low(c, dry, at, 130, 0.5, 0.1)
  burst(c, dry, at, "bandpass", 520, 260, 0.08, 0.26)
})
export const slip = shot((c, { dry }, at) =>
  burst(c, dry, at, "bandpass", 1500, 420, 0.34, 0.3),
)
export const dash = shot((c, { dry }, at) => {
  burst(c, dry, at, "bandpass", 500, 2800, 0.17, 0.4)
  low(c, dry, at, 190, 0.3, 0.12)
})
// -------------------------------------------------------------- the last bus out
export const chest: Hit = (c, out, at) => {
  slide(c, out, at, "sawtooth", 110, 190, 0.22, 0.08)
  for (const [i, n] of Array.from([659, 880, 1108, 1318].entries()))
    slide(c, out, at + 0.16 + i * 0.07, "triangle", n, n, 0.3, 0.13)
}
// A chest nearby hums to itself.
export const hush: Hit = (c, out, at) => {
  slide(c, out, at, "sine", 880, 884, 0.5, 0.035)
  slide(c, out, at + 0.2, "sine", 1318, 1322, 0.6, 0.03)
}
export const canopy = shot((c, { dry, wet }, at) => {
  burst(c, dry, at, "lowpass", 300, 2200, 0.1, 0.6)
  burst(c, wet, at + 0.08, "bandpass", 900, 300, 0.24, 0.5)
  low(c, dry, at + 0.06, 150, 0.6, 0.16)
})
export const closing: Hit = (c, out, at) => {
  for (let i = 0; i < 2; i++) {
    slide(c, out, at + i * 0.5, "triangle", 330, 440, 0.24, 0.16)
    slide(c, out, at + i * 0.5 + 0.22, "triangle", 440, 330, 0.24, 0.16)
  }
}
export const fizz = shot((c, { dry, loud }, at) => {
  burst(c, dry, at, "highpass", 3000, 4800, 0.2, 0.14)
  slide(c, loud, at, "square", 70, 66, 0.16, 0.08)
})
// Someone else's, a long way off.
export const distant = shot((c, { wet }, at) => {
  const n = 1 + Math.floor(random() * 5)
  for (let i = 0; i < n; i++)
    burst(
      c,
      wet,
      at + i * (0.09 + random() * 0.05),
      "lowpass",
      700,
      180,
      0.1,
      0.32,
    )
})
export const won: Hit = (c, out, at) => {
  for (const [i, n] of Array.from(
    [392, 523, 659, 784, 659, 784, 1046].entries(),
  )) {
    slide(c, out, at + i * 0.13, "square", n, n, i === 6 ? 0.9 : 0.16, 0.08)
    slide(
      c,
      out,
      at + i * 0.13,
      "triangle",
      n / 2,
      n / 2,
      i === 6 ? 0.9 : 0.16,
      0.16,
    )
  }
}
