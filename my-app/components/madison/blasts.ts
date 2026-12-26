import type { Ctx, Hit, Out } from "./samples"

// Blasters, made up on the spot. They fire twenty times a second, which is no
// job for a recording.
const { random, exp } = Math
let hiss: AudioBuffer | null = null
export const noise = (c: Ctx) => {
  if (hiss && hiss.sampleRate === c.sampleRate) return hiss
  hiss = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate)
  const d = hiss.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1
  return hiss
}
export const fade = (
  c: Ctx,
  out: Out,
  at: number,
  level: number,
  long: number,
) => {
  const g = c.createGain()
  g.gain.setValueAtTime(level * (0.85 + random() * 0.3), at)
  g.gain.exponentialRampToValueAtTime(0.0008, at + long)
  g.connect(out)
  return g
}
// A note that slides, square or otherwise.
export const slide = (
  c: Ctx,
  out: Out,
  at: number,
  type: OscillatorType,
  from: number,
  to: number,
  long: number,
  level: number,
) => {
  const o = c.createOscillator(),
    g = fade(c, out, at, level, long),
    off = exp((random() - 0.5) * 0.1)
  o.type = type
  o.frequency.setValueAtTime(from * off, at)
  o.frequency.exponentialRampToValueAtTime(to * off, at + long)
  o.connect(g)
  o.start(at)
  o.stop(at + long + 0.02)
  o.onended = () => g.disconnect()
}
export const burst = (
  c: Ctx,
  out: Out,
  at: number,
  type: BiquadFilterType,
  from: number,
  to: number,
  long: number,
  level: number,
) => {
  const n = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = fade(c, out, at, level, long)
  n.buffer = noise(c)
  f.type = type
  f.Q.value = 1.2
  f.frequency.setValueAtTime(from, at)
  f.frequency.exponentialRampToValueAtTime(to, at + long)
  n.connect(f).connect(g)
  n.start(at, random() * 0.2, long + 0.02)
  n.onended = () => g.disconnect()
}
export const zap: Hit = (c, out, at) => {
  slide(c, out, at, "square", 1150, 210, 0.13, 0.13)
  burst(c, out, at, "highpass", 3000, 1800, 0.05, 0.12)
}
export const tick: Hit = (c, out, at) => {
  slide(c, out, at, "square", 520, 160, 0.055, 0.1)
  burst(c, out, at, "bandpass", 2400, 900, 0.05, 0.16)
}
export const boom: Hit = (c, out, at) => {
  slide(c, out, at, "triangle", 190, 42, 0.26, 0.5)
  burst(c, out, at, "lowpass", 3800, 260, 0.3, 0.5)
}
export const thump: Hit = (c, out, at) => {
  slide(c, out, at, "sine", 240, 48, 0.2, 0.6)
  burst(c, out, at, "bandpass", 700, 220, 0.16, 0.3)
}
export const sizzle: Hit = (c, out, at) =>
  burst(c, out, at, "bandpass", 1500, 2600, 0.12, 0.14)
export const toll: Hit = (c, out, at) => {
  for (const [k, v, l] of [
    [1, 0.3, 1.5],
    [2.01, 0.16, 1],
    [2.98, 0.1, 0.7],
    [4.2, 0.06, 0.4],
  ])
    slide(c, out, at, "sine", 392 * k, 390 * k, l, v)
  burst(c, out, at, "highpass", 5000, 1600, 0.09, 0.22)
}
export const honk: Hit = (c, out, at) => {
  slide(c, out, at, "sawtooth", 330, 250, 0.13, 0.12)
  slide(c, out, at + 0.02, "square", 490, 370, 0.12, 0.06)
}
export const hum: Hit = (c, out, at) =>
  slide(c, out, at, "sine", 880, 940, 0.09, 0.07)
export const crackle: Hit = (c, out, at) => {
  slide(c, out, at, "sawtooth", 1900, 130, 0.09, 0.09)
  burst(c, out, at, "bandpass", 4200, 1200, 0.08, 0.2)
}
// Something coming apart into pixels, and something being told it was hit.
export const pop: Hit = (c, out, at) => {
  slide(c, out, at, "square", 340, 920, 0.07, 0.1)
  slide(c, out, at + 0.05, "square", 720, 180, 0.12, 0.09)
}
export const tock: Hit = (c, out, at) =>
  slide(c, out, at, "square", 1500, 1300, 0.03, 0.05)
export const alarm: Hit = (c, out, at) => {
  for (let i = 0; i < 3; i++)
    slide(c, out, at + i * 0.22, "square", 620, 440, 0.18, 0.1)
}
export const click: Hit = (c, out, at) =>
  burst(c, out, at, "highpass", 3400, 2600, 0.025, 0.22)

// Up and down again, the way they do it here. From a block away it is quieter.
export const siren: Hit = (c, out, at) => {
  slide(c, out, at, "triangle", 620, 1240, 0.5, 0.11)
  slide(c, out, at + 0.5, "triangle", 1240, 620, 0.6, 0.11)
}
