// Original music for the ride, written as data and played by a few small
// instruments. Notes are MIDI numbers; a dot rests and a dash holds.
import { hz, puff, tone, type Ctx, type Out } from "./synth"

type Chord = number[]
type Step = (
  c: Ctx,
  out: Out,
  at: number,
  // Sixteenths since the start, and how long one lasts.
  n: number,
  s: number,
) => void
export type Track = {
  id: string
  name: string
  note: string
  bpm: number
  // How far every second sixteenth leans back.
  swing?: number
  level: number
  play: Step
}
const chord = (bars: Chord[], n: number, per = 16) =>
  bars[Math.floor(n / per) % bars.length]
// Reads a line written as space-separated notes, one per eighth.
const line = (text: string) => text.trim().split(/\s+/)
function sing(notes: string[], n: number, every: number) {
  if (n % every) return null
  const i = (n / every) % notes.length,
    v = notes[i]
  if (v === "." || v === "-") return null
  let long = 1
  while (notes[(i + long) % notes.length] === "-" && long < 16) long++
  return [Number(v), long * every] as const
}
const kick = (c: Ctx, o: Out, t: number, peak = 0.5) =>
  tone(c, o, t, { f: 128, to: 42, peak, a: 0.002, d: 0.17 })
const snare = (c: Ctx, o: Out, t: number, peak = 0.16) => {
  puff(c, o, t, { f: 1900, q: 0.5, peak, a: 0.001, d: 0.12 })
  tone(c, o, t, { f: 205, to: 140, peak: peak * 0.7, a: 0.001, d: 0.07 })
}
const hat = (c: Ctx, o: Out, t: number, peak = 0.05, d = 0.035) =>
  puff(c, o, t, { type: "highpass", f: 7200, peak, a: 0.001, d })

// ------------------------------------------------------------- Terrace Nights
const lofiBars: Chord[] = [
  [41, 57, 60, 64, 67],
  [40, 55, 59, 62, 67],
  [38, 53, 57, 60, 64],
  [43, 53, 59, 62, 64],
  [41, 57, 60, 64, 67],
  [40, 56, 59, 62, 64],
  [45, 55, 60, 64, 71],
  [43, 53, 57, 60, 65],
]
const lofiTune = line(
  `. . 76 - 79 - 76 74   72 - - . . . 71 72
   74 - - 72 69 - - .   . . 67 69 71 - 74 -
   76 - - . 79 - 81 79   76 - 74 - 71 - - .
   72 - - 71 72 - 76 -   74 - - - . . . .`,
)
const lofi: Step = (c, o, t, n, s) => {
  const notes = chord(lofiBars, n),
    k = n % 16
  if (k === 0 || k === 10)
    notes.slice(1).forEach((m, i) => {
      tone(c, o, t + i * 0.014, {
        f: hz(m),
        peak: k ? 0.05 : 0.08,
        a: 0.012,
        hold: s * 3,
        d: 1.1,
      })
      tone(c, o, t + i * 0.014, {
        f: hz(m + 12),
        type: "triangle",
        peak: 0.014,
        a: 0.006,
        d: 0.5,
      })
    })
  if (k === 0 || k === 7 || k === 10)
    tone(c, o, t, {
      f: hz(notes[0]),
      type: "triangle",
      peak: 0.24,
      a: 0.012,
      hold: s * 2,
      d: 0.24,
    })
  if (k === 0 || k === 7 || k === 10) kick(c, o, t, 0.36)
  if (k === 4 || k === 12) snare(c, o, t, 0.1)
  if (n % 2 === 0) hat(c, o, t, k % 4 === 2 ? 0.032 : 0.018)
  // Dust on the record.
  if (Math.random() < 0.28)
    puff(c, o, t + Math.random() * s, {
      type: "highpass",
      f: 3000,
      peak: 0.018,
      a: 0.001,
      d: 0.008,
    })
  const v = n % 256 > 127 ? sing(lofiTune, n, 2) : null
  if (v)
    for (const [mult, peak] of [
      [1, 0.075],
      [2, 0.018],
    ])
      tone(c, o, t, {
        f: hz(v[0]) * mult,
        peak,
        a: 0.01,
        hold: v[1] * s * 0.5,
        d: 0.5,
      })
}
// ------------------------------------------------------------ Eight Bit State
const chipBars: Chord[] = [
  [48, 60, 64, 67],
  [43, 59, 62, 67],
  [45, 60, 64, 69],
  [41, 60, 65, 69],
]
const chipTune = line(
  `72 . 76 . 79 - 76 .   74 . 71 . 74 - . 79
   76 . 72 . 81 - 79 76   77 - 76 74 72 - . .
   72 . 76 . 79 - 84 .   83 . 79 . 74 - . 74
   76 74 72 76 81 - 79 -   77 79 81 77 84 - - .`,
)
const chipAnswer = line(
  `. . . . 84 83 79 .   . . . . 83 79 74 .
   . . . . 84 81 76 .   81 - 79 - 77 - 74 -
   . . . . 88 86 84 .   . . . . 86 83 79 .
   . . 81 84 88 - 84 81   84 - - - . . . .`,
)
const chip: Step = (c, o, t, n, s) => {
  const notes = chord(chipBars, n),
    k = n % 16
  tone(c, o, t, {
    f: hz(notes[1 + (n % 3)] + (n % 6 > 2 ? 12 : 0)),
    type: "square",
    peak: 0.021,
    a: 0.002,
    d: s * 0.8,
  })
  if (k % 2 === 0)
    tone(c, o, t, {
      f: hz(notes[0] - (k % 4 ? 0 : 12)),
      type: "triangle",
      peak: 0.26,
      a: 0.003,
      hold: s,
      d: 0.06,
    })
  if (k % 8 === 0) kick(c, o, t, 0.4)
  if (k % 8 === 4) snare(c, o, t, 0.13)
  if (k % 2 === 0) hat(c, o, t, 0.026)
  const part = Math.floor(n / 128) % 3,
    v =
      part === 1
        ? sing(chipTune, n, 2)
        : part === 2
          ? sing(chipAnswer, n, 2)
          : null
  if (v) {
    tone(c, o, t, {
      f: hz(v[0]),
      type: "square",
      peak: 0.05,
      a: 0.003,
      hold: v[1] * s * 0.7,
      d: 0.06,
    })
    tone(c, o, t + s * 1.5, {
      f: hz(v[0]),
      type: "square",
      peak: 0.014,
      a: 0.003,
      hold: v[1] * s * 0.4,
      d: 0.06,
    })
  }
}
// ------------------------------------------------------------------- Game Day
const marchBars: Chord[] = [
  [46, 58, 62, 65],
  [46, 58, 62, 65],
  [51, 58, 63, 67],
  [46, 58, 62, 65],
  [48, 58, 64, 67],
  [53, 57, 60, 65],
  [46, 58, 62, 65],
  [53, 57, 63, 65],
]
const marchTune = line(
  `70 - . 70 74 - 77 -   82 - - 81 79 - 77 -
   79 - . 79 75 - 72 -   74 - - - . . 70 72
   74 - . 74 76 - 72 -   77 - - 76 77 79 81 -
   82 - 77 - 74 - 77 -   75 - 72 - 69 - . .`,
)
const brass = (
  c: Ctx,
  o: Out,
  t: number,
  m: number,
  long: number,
  peak: number,
) => {
  tone(c, o, t, {
    f: hz(m),
    type: "sawtooth",
    peak,
    a: 0.022,
    hold: long,
    d: 0.07,
    detune: 5,
  })
  tone(c, o, t, {
    f: hz(m),
    type: "square",
    peak: peak * 0.4,
    a: 0.03,
    hold: long,
    d: 0.07,
    detune: -6,
  })
}
const march: Step = (c, o, t, n, s) => {
  const notes = chord(marchBars, n),
    k = n % 16
  if (k % 8 === 0) {
    kick(c, o, t, 0.5)
    brass(c, o, t, notes[0] - (k ? 5 : 0) - 12, s * 2.4, 0.07)
  }
  if (k % 8 === 4)
    for (const m of notes.slice(1)) brass(c, o, t, m, s * 1.2, 0.022)
  const roll = "X.xxX.x.X.xxX.xx"[k]
  if (roll !== ".") snare(c, o, t, roll === "X" ? 0.1 : 0.04)
  if (k === 0 && n % 32 === 0)
    puff(c, o, t, { type: "highpass", f: 4800, peak: 0.09, a: 0.002, d: 0.7 })
  const v = n % 256 > 31 || n > 255 ? sing(marchTune, n, 2) : null
  if (v) {
    brass(c, o, t, v[0], v[1] * s * 0.78, 0.042)
    if (n % 256 > 127) brass(c, o, t, v[0] - 12, v[1] * s * 0.78, 0.022)
  }
}
// ---------------------------------------------------------------- Night Drive
const driveBars: Chord[] = [
  [45, 57, 60, 64, 69],
  [41, 57, 60, 65, 69],
  [48, 55, 60, 64, 67],
  [43, 55, 59, 62, 67],
]
const driveTune = line(
  `81 - - - 79 - 76 -   77 - - - 76 - 72 -
   76 - - - 74 - 72 -   74 - - - - - . .
   81 - - - 84 - 83 -   81 - - - 77 - 76 -
   79 - - 76 72 - 74 -   71 - - - - - . .`,
)
const drive: Step = (c, o, t, n, s) => {
  const notes = chord(driveBars, n),
    k = n % 16
  if (k % 2 === 0)
    tone(c, o, t, {
      f: hz(notes[0] - 12),
      type: "sawtooth",
      peak: 0.09,
      a: 0.004,
      hold: s * 0.8,
      d: 0.07,
    })
  if (k === 0)
    for (const m of notes.slice(1))
      for (const q of [-8, 8])
        tone(c, o, t, {
          f: hz(m),
          type: "sawtooth",
          peak: 0.012,
          a: 0.25,
          hold: s * 11,
          d: 0.5,
          detune: q,
        })
  if (k % 4 === 0) kick(c, o, t, 0.46)
  if (k % 8 === 4) {
    snare(c, o, t, 0.17)
    puff(c, o, t, {
      color: "pink",
      f: 1300,
      q: 0.4,
      peak: 0.07,
      a: 0.01,
      d: 0.32,
    })
  }
  if (k % 4 === 2) hat(c, o, t, 0.045, 0.07)
  const arp = notes[1 + ((n * 3) % 4)] + 12
  tone(c, o, t, { f: hz(arp), type: "square", peak: 0.015, a: 0.002, d: 0.12 })
  const v = n % 256 > 127 ? sing(driveTune, n, 2) : null
  if (v)
    for (const q of [-7, 7])
      tone(c, o, t, {
        f: hz(v[0]),
        type: "sawtooth",
        peak: 0.025,
        a: 0.03,
        hold: v[1] * s * 0.8,
        d: 0.25,
        detune: q,
      })
}
// ----------------------------------------------------------------- First Snow
const snowBars: Chord[] = [
  [50, 57, 62, 66, 69],
  [47, 57, 62, 66, 71],
  [43, 55, 62, 67, 71],
  [45, 57, 61, 64, 69],
]
const snowTune = line(
  `86 - - 81 78 - - -   83 - - - 81 - - -
   79 - - 83 86 - - -   85 - - 81 76 - - -
   78 - - 81 86 - 90 -   88 - 86 - 83 - - -
   83 - 81 - 79 - 78 -   76 - - - - - - -`,
)
const snow: Step = (c, o, t, n, s) => {
  const notes = chord(snowBars, n),
    k = n % 16
  if (k === 0)
    for (const m of notes)
      tone(c, o, t, {
        f: hz(m),
        type: "triangle",
        peak: 0.035,
        a: 0.7,
        hold: s * 8,
        d: 1.7,
      })
  if (k % 2 === 0) {
    const m = notes[[1, 3, 2, 4, 3, 2, 4, 3][k / 2]] + 12
    tone(c, o, t, { f: hz(m), peak: 0.04, a: 0.003, d: 0.9 })
    tone(c, o, t, { f: hz(m) * 3, peak: 0.008, a: 0.002, d: 0.3 })
  }
  const v = n % 256 > 63 ? sing(snowTune, n, 2) : null
  if (v) {
    tone(c, o, t, { f: hz(v[0]), peak: 0.07, a: 0.003, d: 1.6 })
    tone(c, o, t, { f: hz(v[0]) * 2.99, peak: 0.012, a: 0.002, d: 0.4 })
    tone(c, o, t + s * 3, { f: hz(v[0]), peak: 0.018, a: 0.003, d: 1.2 })
  }
}

export const tracks: Track[] = [
  {
    id: "terrace",
    name: "Terrace Nights",
    note: "Slow, dusty and warm",
    bpm: 76,
    swing: 0.16,
    level: 0.8,
    play: lofi,
  },
  {
    id: "state",
    name: "Eight Bit State",
    note: "Chiptune for a busy street",
    bpm: 138,
    level: 0.75,
    play: chip,
  },
  {
    id: "gameday",
    name: "Game Day",
    note: "Brass, drums and nerves",
    bpm: 126,
    level: 1.35,
    play: march,
  },
  {
    id: "langdon",
    name: "Night Drive",
    note: "Synths after dark",
    bpm: 104,
    level: 1.35,
    play: drive,
  },
  {
    id: "snow",
    name: "First Snow",
    note: "A music box by the lake",
    bpm: 84,
    level: 1.9,
    play: snow,
  },
]
