// Every sound on the site is made here, from oscillators and noise. There are
// no recordings to download.
const { random, max, min, PI, sin, pow } = Math
export type Ctx = BaseAudioContext
export type Out = AudioNode
// A bed runs until it is told to stop. A hit plays once and cleans up.
export type Bed = (c: Ctx, out: Out) => () => void
export type Hit = (c: Ctx, out: Out, at: number) => void

const between = (a: number, b: number) => a + random() * (b - a)
export const pick = <T>(list: readonly T[]) =>
  list[Math.floor(random() * list.length)]
export const hz = (midi: number) => 440 * pow(2, (midi - 69) / 12)

type Color = "white" | "pink" | "brown"
const rolls = new WeakMap<Ctx, Partial<Record<Color, AudioBuffer>>>()
export function noise(c: Ctx, color: Color) {
  let kept = rolls.get(c)
  if (!kept) rolls.set(c, (kept = {}))
  if (kept[color]) return kept[color]!
  const n = c.sampleRate * 4,
    b = c.createBuffer(1, n, c.sampleRate),
    d = b.getChannelData(0)
  let a0 = 0,
    a1 = 0,
    a2 = 0,
    last = 0
  for (let i = 0; i < n; i++) {
    const w = random() * 2 - 1
    if (color === "white") d[i] = w * 0.6
    else if (color === "pink") {
      a0 = 0.99765 * a0 + w * 0.099
      a1 = 0.963 * a1 + w * 0.2965
      a2 = 0.57 * a2 + w * 1.0527
      d[i] = (a0 + a1 + a2 + w * 0.1848) * 0.16
    } else {
      last = (last + 0.02 * w) / 1.02
      d[i] = last * 3.2
    }
  }
  // The end folds into the start, so the loop has no seam.
  const fold = Math.floor(c.sampleRate * 0.2)
  for (let i = 0; i < fold; i++) {
    const k = i / fold
    d[n - fold + i] = d[n - fold + i] * (1 - k) + d[i] * k
  }
  return (kept[color] = b)
}
type Shape = {
  color?: Color
  type?: BiquadFilterType
  f?: number
  to?: number
  q?: number
  peak?: number
  a?: number
  d?: number
}
// A puff of filtered noise: steps, clanks, breath, cymbals.
export function puff(
  c: Ctx,
  out: Out,
  at: number,
  {
    color = "white",
    type = "bandpass",
    f = 1000,
    to = f,
    q = 1,
    peak = 0.3,
    a = 0.004,
    d = 0.1,
  }: Shape = {},
) {
  const s = c.createBufferSource(),
    w = c.createBiquadFilter(),
    g = c.createGain()
  s.buffer = noise(c, color)
  w.type = type
  w.Q.value = q
  w.frequency.setValueAtTime(f, at)
  if (to !== f)
    w.frequency.exponentialRampToValueAtTime(max(20, to), at + a + d)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(max(0.0002, peak), at + a)
  g.gain.exponentialRampToValueAtTime(0.0001, at + a + d)
  s.connect(w).connect(g).connect(out)
  s.start(at, random() * 3)
  s.stop(at + a + d + 0.03)
}
type Note = {
  f: number
  to?: number
  type?: OscillatorType
  peak?: number
  a?: number
  hold?: number
  d?: number
  detune?: number
}
export function tone(
  c: Ctx,
  out: Out,
  at: number,
  {
    f,
    to = f,
    type = "sine",
    peak = 0.3,
    a = 0.005,
    hold = 0,
    d = 0.2,
    detune = 0,
  }: Note,
) {
  const o = c.createOscillator(),
    g = c.createGain(),
    end = at + a + hold + d
  o.type = type
  o.detune.value = detune
  o.frequency.setValueAtTime(f, at)
  if (to !== f) o.frequency.exponentialRampToValueAtTime(max(12, to), end)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(max(0.0002, peak), at + a)
  if (hold) g.gain.setValueAtTime(max(0.0002, peak), at + a + hold)
  g.gain.exponentialRampToValueAtTime(0.0001, end)
  o.connect(g).connect(out)
  o.start(at)
  o.stop(end + 0.03)
}
export function bell(c: Ctx, out: Out, at: number, f: number, peak = 0.12) {
  for (const [ratio, loud, long] of [
    [0.5, 0.45, 3],
    [1, 1, 2.6],
    [1.19, 0.3, 1.6],
    [2, 0.5, 1.6],
    [2.51, 0.22, 1],
    [3.01, 0.16, 0.7],
  ])
    tone(c, out, at, { f: f * ratio, peak: peak * loud, a: 0.006, d: long })
}
export function pluck(c: Ctx, out: Out, at: number, f: number, peak = 0.2) {
  tone(c, out, at, { f, type: "triangle", peak, a: 0.003, d: 0.7 })
  tone(c, out, at, { f: f * 2, peak: peak * 0.4, a: 0.003, d: 0.35 })
  tone(c, out, at, { f: f * 3, peak: peak * 0.16, a: 0.002, d: 0.16 })
  puff(c, out, at, { f: 2600, q: 0.8, peak: peak * 0.2, d: 0.02 })
}

// ----------------------------------------------------------------------- beds
// Looped noise through a filter, breathing slowly so it never sounds like a
// loop. `sway` is how far it breathes and `pace` how often.
const hush =
  (
    color: Color,
    type: BiquadFilterType,
    f: number,
    { q = 0.6, level = 0.5, sway = 0.3, pace = 0.13, drift = 0.25 } = {},
  ): Bed =>
  (c, out) => {
    const s = c.createBufferSource(),
      w = c.createBiquadFilter(),
      g = c.createGain(),
      a = c.createOscillator(),
      b = c.createOscillator(),
      ga = c.createGain(),
      gb = c.createGain()
    s.buffer = noise(c, color)
    s.loop = true
    w.type = type
    w.frequency.value = f
    w.Q.value = q
    g.gain.value = level
    a.frequency.value = pace
    b.frequency.value = pace * 1.618
    ga.gain.value = level * sway
    gb.gain.value = f * drift
    a.connect(ga).connect(g.gain)
    b.connect(gb).connect(w.frequency)
    s.connect(w).connect(g).connect(out)
    s.start(0, random() * 3)
    a.start()
    b.start()
    return () => {
      for (const n of [s, a, b]) n.stop()
      g.disconnect()
    }
  }
const hum =
  (
    partials: [f: number, level: number][],
    type: OscillatorType = "sine",
  ): Bed =>
  (c, out) => {
    const all = partials.map(([f, level]) => {
      const o = c.createOscillator(),
        g = c.createGain()
      o.type = type
      o.frequency.value = f
      o.detune.value = between(-6, 6)
      g.gain.value = level
      o.connect(g).connect(out)
      o.start()
      return [o, g] as const
    })
    return () =>
      all.forEach(([o, g]) => {
        o.stop()
        g.disconnect()
      })
  }
const both =
  (...beds: Bed[]): Bed =>
  (c, out) => {
    const off = beds.map((b) => b(c, out))
    return () => off.forEach((stop) => stop())
  }
export const wind = both(
  hush("pink", "bandpass", 420, { q: 0.5, level: 0.5, sway: 0.5, pace: 0.09 }),
  hush("pink", "bandpass", 1300, {
    q: 1.6,
    level: 0.14,
    sway: 0.8,
    pace: 0.17,
  }),
)
export const waves = both(
  hush("brown", "lowpass", 520, { level: 0.6, sway: 0.65, pace: 0.16 }),
  hush("white", "bandpass", 2400, {
    q: 0.5,
    level: 0.05,
    sway: 0.95,
    pace: 0.21,
  }),
)
export const rain = both(
  hush("white", "highpass", 2200, { level: 0.26, sway: 0.15, pace: 0.2 }),
  hush("pink", "lowpass", 700, { level: 0.35, sway: 0.2, pace: 0.11 }),
)
export const fountain = both(
  hush("white", "highpass", 1500, { level: 0.24, sway: 0.12, pace: 0.7 }),
  hush("pink", "bandpass", 620, { level: 0.35, sway: 0.2, pace: 0.9 }),
)
export const streetBed = both(
  hush("brown", "lowpass", 260, { level: 0.9, sway: 0.25, pace: 0.07 }),
  hush("pink", "bandpass", 900, { q: 0.4, level: 0.1, sway: 0.5, pace: 0.11 }),
)
// Lots of people talking at once: three vowels, each coming and going.
export const chatter = both(
  hush("pink", "bandpass", 480, {
    q: 2.4,
    level: 0.6,
    sway: 0.5,
    pace: 2.3,
    drift: 0.2,
  }),
  hush("pink", "bandpass", 1050, {
    q: 2.8,
    level: 0.34,
    sway: 0.7,
    pace: 3.1,
    drift: 0.22,
  }),
  hush("pink", "bandpass", 2300, {
    q: 2.2,
    level: 0.13,
    sway: 0.8,
    pace: 4.3,
    drift: 0.15,
  }),
)
export const stadium = both(
  hush("pink", "bandpass", 620, { q: 0.7, level: 0.9, sway: 0.3, pace: 0.4 }),
  hush("pink", "bandpass", 1500, { q: 0.8, level: 0.4, sway: 0.4, pace: 0.7 }),
  hush("brown", "lowpass", 200, { level: 0.7, sway: 0.2, pace: 0.2 }),
)
export const sizzle = hush("white", "highpass", 4600, {
  level: 0.3,
  sway: 0.4,
  pace: 5,
})
export const fan = both(
  hush("pink", "bandpass", 340, { q: 0.8, level: 0.4, sway: 0.18, pace: 6 }),
  hum([
    [118, 0.05],
    [237, 0.025],
  ]),
)
export const lights = hum(
  [
    [120, 0.03],
    [240, 0.018],
    [360, 0.008],
  ],
  "sawtooth",
)
export const rink = both(
  hum([
    [58, 0.14],
    [116, 0.05],
  ]),
  hush("pink", "bandpass", 1800, { q: 1.4, level: 0.14, sway: 0.9, pace: 0.9 }),
)
export const poolBed = both(
  hush("pink", "bandpass", 760, { q: 0.9, level: 0.4, sway: 0.4, pace: 1.1 }),
  hush("white", "highpass", 2600, { level: 0.09, sway: 0.7, pace: 0.8 }),
)
export const treadmills = both(
  hum([
    [92, 0.07],
    [184, 0.04],
    [276, 0.02],
  ]),
  hush("brown", "bandpass", 190, { q: 1.2, level: 0.6, sway: 0.5, pace: 5.4 }),
)
export const crickets: Bed = (c, out) => {
  const all = [4150, 4480, 4890].map((f, i) => {
    const o = c.createOscillator(),
      g = c.createGain(),
      trill = c.createOscillator(),
      depth = c.createGain(),
      slow = c.createOscillator(),
      slowly = c.createGain()
    o.frequency.value = f
    g.gain.value = 0
    trill.type = "square"
    trill.frequency.value = 17 + i * 5
    depth.gain.value = 0.022
    slow.type = "square"
    slow.frequency.value = 0.8 + i * 0.27
    slowly.gain.value = 0.02
    trill.connect(depth).connect(g.gain)
    slow.connect(slowly).connect(g.gain)
    o.connect(g).connect(out)
    for (const n of [o, trill, slow]) n.start()
    return [o, trill, slow]
  })
  return () => all.flat().forEach((n) => n.stop())
}
// An engine: two saws and some road, all through one filter. The caller bends
// the pitch as it goes by.
export function motor(c: Ctx, out: Out, bus: boolean) {
  const base = bus ? 46 : 68,
    low = c.createBiquadFilter(),
    g = c.createGain(),
    road = c.createBufferSource(),
    roadTone = c.createBiquadFilter(),
    roadGain = c.createGain()
  low.type = "lowpass"
  low.frequency.value = bus ? 260 : 340
  g.gain.value = bus ? 0.32 : 0.2
  const saws = [1, 1.51, 2.02].map((k) => {
    const o = c.createOscillator()
    o.type = "sawtooth"
    o.frequency.value = base * k
    o.detune.value = between(-14, 14)
    o.connect(low)
    o.start()
    return o
  })
  low.connect(g).connect(out)
  road.buffer = noise(c, "pink")
  road.loop = true
  roadTone.type = "bandpass"
  roadTone.frequency.value = 820
  roadTone.Q.value = 0.5
  roadGain.gain.value = 0.42
  road.connect(roadTone).connect(roadGain).connect(out)
  road.start(0, random() * 3)
  return {
    bend(k: number, at: number) {
      for (const o of saws) o.detune.setTargetAtTime(k * 1200, at, 0.12)
    },
    stop() {
      for (const o of saws) o.stop()
      road.stop()
      g.disconnect()
      roadGain.disconnect()
    },
  }
}

// ----------------------------------------------------------------------- hits
// Evens out how loud they are, so distance is what decides.
const at =
  (level: number, hit: Hit): Hit =>
  (c, out, when) => {
    const g = c.createGain()
    g.gain.value = level
    g.connect(out)
    hit(c, g, when)
  }
// A made-up syllable or two, for a voice in the crowd.
export const voice: Hit = at(3.2, (c, out, at) => {
  const f = pick([118, 135, 180, 205, 228, 250])
  let t = at
  for (let i = 0; i < 1 + random() * 3; i++) {
    const o = c.createOscillator(),
      g = c.createGain(),
      a = c.createBiquadFilter(),
      b = c.createBiquadFilter(),
      long = between(0.09, 0.2),
      [f1, f2] = pick([
        [730, 1090],
        [530, 1840],
        [390, 1990],
        [570, 840],
        [440, 1020],
      ])
    o.type = "sawtooth"
    o.frequency.setValueAtTime(f * between(0.95, 1.2), t)
    o.frequency.linearRampToValueAtTime(f * between(0.85, 1.1), t + long)
    a.type = b.type = "bandpass"
    a.frequency.value = f1
    b.frequency.value = f2
    a.Q.value = 7
    b.Q.value = 9
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.32, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, t + long)
    o.connect(a).connect(g)
    o.connect(b).connect(g)
    g.connect(out)
    o.start(t)
    o.stop(t + long + 0.02)
    t += long + between(0.02, 0.09)
  }
})
export const cheer: Hit = at(2.6, (c, out, at) => {
  puff(c, out, at, {
    color: "pink",
    f: 700,
    to: 1300,
    q: 0.7,
    peak: 0.6,
    a: 0.35,
    d: 1.9,
  })
  puff(c, out, at + 0.1, {
    color: "pink",
    f: 1700,
    to: 2300,
    q: 1,
    peak: 0.24,
    a: 0.4,
    d: 1.6,
  })
  for (let i = 0; i < 5; i++) {
    const f = between(320, 620)
    tone(c, out, at + between(0, 0.7), {
      f,
      to: f * between(1.1, 1.5),
      type: "triangle",
      peak: 0.035,
      a: 0.08,
      d: 0.5,
    })
  }
})
export const clap: Hit = at(6, (c, out, at) => {
  for (let i = 0; i < 9; i++)
    puff(c, out, at + random() * 0.7, {
      f: between(1100, 1900),
      q: 1.6,
      peak: 0.16,
      d: 0.05,
    })
})
export const step: Hit = at(2, (c, out, at) =>
  [0, 0.42].forEach((t) => {
    puff(c, out, at + t, {
      color: "brown",
      type: "lowpass",
      f: 420,
      peak: 0.6,
      d: 0.07,
    })
    puff(c, out, at + t + 0.05, { f: 2400, q: 0.7, peak: 0.05, d: 0.04 })
  }),
)
export const stairs: Hit = (c, out, at) => {
  for (let i = 0; i < 4; i++) {
    tone(c, out, at + i * 0.27, {
      f: 118 + (i % 2) * 14,
      to: 60,
      peak: 0.34,
      d: 0.09,
    })
    puff(c, out, at + i * 0.27, { f: 900, q: 0.7, peak: 0.13, d: 0.06 })
  }
}
export const bikeBell: Hit = (c, out, at) =>
  [0, 0.13].forEach((t) => {
    tone(c, out, at + t, { f: 2350, peak: 0.09, a: 0.002, d: 0.6 })
    tone(c, out, at + t, { f: 3720, peak: 0.05, a: 0.002, d: 0.35 })
  })
export const freewheel: Hit = at(14, (c, out, at) => {
  for (let i = 0; i < 16; i++)
    puff(c, out, at + i * (0.045 + i * 0.002), {
      f: 4200,
      q: 3,
      peak: 0.07,
      a: 0.001,
      d: 0.012,
    })
})
export const horn: Hit = (c, out, at) =>
  [392, 494].forEach((f) =>
    tone(c, out, at, {
      f,
      type: "square",
      peak: 0.05,
      a: 0.01,
      hold: 0.16,
      d: 0.06,
    }),
  )
export const airBrake: Hit = at(1.6, (c, out, at) => {
  puff(c, out, at, {
    type: "highpass",
    f: 2600,
    to: 1500,
    peak: 0.24,
    a: 0.02,
    d: 0.55,
  })
  tone(c, out, at + 0.8, { f: 740, peak: 0.07, d: 0.3 })
  tone(c, out, at + 1.05, { f: 587, peak: 0.07, d: 0.45 })
})
export const crossing: Hit = at(5, (c, out, at) => {
  for (let i = 0; i < 6; i++)
    tone(c, out, at + i * 0.13, {
      f: 880,
      type: "square",
      peak: 0.03,
      a: 0.002,
      d: 0.045,
    })
})
export const bird: Hit = at(2.5, (c, out, at) => {
  const f = between(2300, 4100)
  let t = at
  for (let i = 0; i < 2 + random() * 5; i++) {
    tone(c, out, t, {
      f: f * between(0.85, 1.2),
      to: f * between(0.8, 1.35),
      peak: 0.07,
      a: 0.012,
      d: 0.08,
    })
    t += between(0.09, 0.19)
  }
})
export const gull: Hit = at(5, (c, out, at) => {
  for (let i = 0; i < 2 + random() * 2; i++)
    tone(c, out, at + i * 0.34, {
      f: 1250,
      to: 780,
      type: "sawtooth",
      peak: 0.035,
      a: 0.05,
      d: 0.2,
    })
})
export const loon: Hit = (c, out, at) => {
  tone(c, out, at, { f: 640, to: 660, peak: 0.12, a: 0.12, hold: 0.25, d: 0.2 })
  tone(c, out, at + 0.5, {
    f: 960,
    to: 860,
    peak: 0.13,
    a: 0.08,
    hold: 0.7,
    d: 0.6,
  })
  tone(c, out, at + 1.9, { f: 640, peak: 0.07, a: 0.12, hold: 0.3, d: 0.5 })
}
export const goose: Hit = at(3.5, (c, out, at) => {
  for (let i = 0; i < 2 + random() * 2; i++) {
    const t = at + i * between(0.2, 0.3)
    tone(c, out, t, {
      f: 360,
      to: 520,
      type: "sawtooth",
      peak: 0.09,
      a: 0.02,
      d: 0.12,
    })
    tone(c, out, t, {
      f: 1080,
      to: 1300,
      type: "square",
      peak: 0.02,
      a: 0.02,
      d: 0.1,
    })
  }
})
export const gobble: Hit = at(3, (c, out, at) => {
  for (let i = 0; i < 11; i++)
    tone(c, out, at + i * 0.062, {
      f: 760 - i * 28,
      to: 420 - i * 14,
      type: "sawtooth",
      peak: 0.09,
      a: 0.006,
      d: 0.045,
    })
})
export const frog: Hit = at(3, (c, out, at) => {
  for (let i = 0; i < 5; i++)
    tone(c, out, at + i * 0.06, {
      f: 190,
      to: 230,
      type: "square",
      peak: 0.04,
      a: 0.01,
      d: 0.035,
    })
})
export const owl: Hit = (c, out, at) =>
  [0, 0.36, 0.56, 1.05].forEach((t, i) =>
    tone(c, out, at + t, {
      f: 392,
      to: 350,
      peak: 0.16,
      a: 0.05,
      hold: i > 1 ? 0.2 : 0.06,
      d: 0.16,
    }),
  )
export const bee: Hit = at(1.5, (c, out, at) =>
  tone(c, out, at, {
    f: 205,
    to: 240,
    type: "sawtooth",
    peak: 0.03,
    a: 0.4,
    hold: 0.5,
    d: 0.7,
  }),
)
export const drip: Hit = at(2.5, (c, out, at) =>
  tone(c, out, at, {
    f: between(700, 1200),
    to: between(1500, 2300),
    peak: 0.1,
    a: 0.003,
    d: 0.08,
  }),
)
export const bubble: Hit = (c, out, at) => {
  for (let i = 0; i < 3; i++)
    tone(c, out, at + i * between(0.09, 0.2), {
      f: between(170, 260),
      to: between(380, 620),
      peak: 0.15,
      a: 0.012,
      d: 0.11,
    })
}
export const splash: Hit = at(2.4, (c, out, at) => {
  puff(c, out, at, { f: 900, to: 300, q: 0.5, peak: 0.55, a: 0.008, d: 0.5 })
  puff(c, out, at + 0.04, {
    type: "highpass",
    f: 2600,
    peak: 0.24,
    a: 0.03,
    d: 0.8,
  })
  for (let i = 0; i < 6; i++) drip(c, out, at + 0.25 + random() * 0.8)
})
export const bounce: Hit = (c, out, at) => {
  const n = 3 + Math.floor(random() * 5),
    gap = between(0.32, 0.46)
  for (let i = 0; i < n; i++) {
    tone(c, out, at + i * gap, { f: 150, to: 74, peak: 0.42, a: 0.002, d: 0.1 })
    puff(c, out, at + i * gap, { f: 760, q: 1, peak: 0.13, d: 0.03 })
  }
}
export const squeak: Hit = at(4, (c, out, at) => {
  tone(c, out, at, {
    f: between(1500, 2100),
    to: between(2300, 3000),
    type: "triangle",
    peak: 0.05,
    a: 0.006,
    d: 0.07,
  })
  if (random() < 0.5)
    tone(c, out, at + 0.12, {
      f: 2500,
      to: 1800,
      type: "triangle",
      peak: 0.04,
      a: 0.006,
      d: 0.06,
    })
})
export const swish: Hit = at(2, (c, out, at) => {
  tone(c, out, at, { f: 330, to: 300, peak: 0.1, d: 0.16 })
  puff(c, out, at + 0.12, {
    type: "highpass",
    f: 3200,
    to: 1800,
    peak: 0.17,
    a: 0.02,
    d: 0.16,
  })
})
export const tennis: Hit = at(2, (c, out, at) => {
  for (let i = 0; i < 2 + random() * 4; i++) {
    const t = at + i * between(0.75, 0.95)
    tone(c, out, t, { f: 420, to: 210, peak: 0.24, a: 0.001, d: 0.055 })
    puff(c, out, t, { f: 1500, q: 1.3, peak: 0.17, d: 0.03 })
    tone(c, out, t + 0.36, { f: 210, to: 120, peak: 0.12, a: 0.001, d: 0.05 })
  }
})
export const kick: Hit = (c, out, at) => {
  tone(c, out, at, { f: 170, to: 62, peak: 0.42, a: 0.002, d: 0.12 })
  puff(c, out, at, { f: 620, q: 0.8, peak: 0.2, d: 0.04 })
}
export const whistle: Hit = (c, out, at) =>
  [0, 0.26].forEach((t, i) => {
    for (const f of [2850, 2930])
      tone(c, out, at + t, {
        f,
        type: "triangle",
        peak: 0.045,
        a: 0.01,
        hold: i ? 0.45 : 0.1,
        d: 0.06,
      })
  })
export const weights: Hit = (c, out, at) => {
  for (const f of [523, 817, 1290, 2010])
    tone(c, out, at, {
      f: f * between(0.97, 1.03),
      peak: 0.06,
      a: 0.001,
      d: 0.34,
    })
  tone(c, out, at + 0.02, { f: 90, to: 48, peak: 0.36, d: 0.16 })
}
export const skate: Hit = at(5, (c, out, at) =>
  [0, 0.4, 0.82].forEach((t) =>
    puff(c, out, at + t, {
      f: 3300,
      to: 5200,
      q: 1.1,
      peak: 0.13,
      a: 0.06,
      d: 0.26,
    }),
  ),
)
export const puck: Hit = (c, out, at) => {
  tone(c, out, at, { f: 880, to: 540, peak: 0.15, a: 0.001, d: 0.05 })
  puff(c, out, at, { f: 1900, q: 1.6, peak: 0.3, d: 0.04 })
  tone(c, out, at + 0.5, { f: 128, to: 66, peak: 0.4, a: 0.001, d: 0.2 })
}
export const keysHit: Hit = at(10, (c, out, at) => {
  let t = at
  for (let i = 0; i < 5 + random() * 12; i++) {
    puff(c, out, t, {
      f: between(2100, 3300),
      q: 1.3,
      peak: 0.1,
      a: 0.001,
      d: 0.022,
    })
    puff(c, out, t + 0.045, { f: 1300, q: 1.3, peak: 0.04, a: 0.001, d: 0.016 })
    t += between(0.07, 0.19)
  }
})
export const espresso: Hit = at(1.4, (c, out, at) => {
  puff(c, out, at, { type: "highpass", f: 3200, peak: 0.2, a: 0.14, d: 1.5 })
  tone(c, out, at, {
    f: 98,
    type: "sawtooth",
    peak: 0.04,
    a: 0.1,
    hold: 0.7,
    d: 0.4,
  })
})
export const clink: Hit = at(1.8, (c, out, at) => {
  for (const f of [2093, 3322, 4530])
    tone(c, out, at, {
      f: f * between(0.98, 1.04),
      peak: 0.05,
      a: 0.001,
      d: 0.3,
    })
})
export const ding: Hit = (c, out, at) => {
  tone(c, out, at, { f: 988, peak: 0.12, a: 0.003, d: 0.9 })
  tone(c, out, at + 0.22, { f: 784, peak: 0.1, a: 0.003, d: 1.1 })
}
export const bowling: Hit = (c, out, at) => {
  puff(c, out, at, {
    color: "brown",
    type: "lowpass",
    f: 260,
    to: 420,
    peak: 0.8,
    a: 0.4,
    d: 1.3,
  })
  for (let i = 0; i < 13; i++)
    puff(c, out, at + 1.45 + random() * 0.4, {
      f: between(900, 1900),
      q: 3.4,
      peak: 0.34,
      a: 0.001,
      d: 0.07,
    })
  tone(c, out, at + 1.45, { f: 210, to: 90, peak: 0.3, a: 0.001, d: 0.15 })
}
export const door: Hit = at(1.8, (c, out, at) => {
  tone(c, out, at, {
    f: 250,
    to: 410,
    type: "sawtooth",
    peak: 0.02,
    a: 0.18,
    d: 0.4,
  })
  puff(c, out, at + 0.7, {
    color: "brown",
    type: "lowpass",
    f: 520,
    peak: 0.9,
    d: 0.16,
  })
  puff(c, out, at + 0.72, { f: 2100, q: 2, peak: 0.14, d: 0.04 })
})
export const glide: Hit = at(2, (c, out, at) =>
  puff(c, out, at, {
    color: "pink",
    f: 380,
    to: 1200,
    q: 0.8,
    peak: 0.34,
    a: 0.3,
    d: 0.5,
  }),
)
export const whoosh: Hit = at(2, (c, out, at) =>
  puff(c, out, at, {
    color: "pink",
    f: 300,
    to: 2300,
    q: 0.6,
    peak: 0.5,
    a: 0.3,
    d: 0.7,
  }),
)
export const rigging: Hit = at(2.5, (c, out, at) => {
  for (let i = 0; i < 4; i++)
    tone(c, out, at + i * between(0.3, 0.5), {
      f: between(1500, 1760),
      peak: 0.05,
      a: 0.001,
      d: 0.26,
    })
})
export const thunder: Hit = (c, out, at) => {
  puff(c, out, at, { f: 1300, to: 240, q: 0.4, peak: 0.6, a: 0.01, d: 0.5 })
  puff(c, out, at + 0.12, {
    color: "brown",
    type: "lowpass",
    f: 320,
    to: 70,
    peak: 1.5,
    a: 0.12,
    d: 3.4,
  })
  puff(c, out, at + 0.9, {
    color: "brown",
    type: "lowpass",
    f: 180,
    to: 60,
    peak: 1,
    a: 0.5,
    d: 2.8,
  })
}
export const shell: Hit = (c, out, at) => {
  tone(c, out, at, { f: 900, to: 1900, peak: 0.02, a: 0.1, d: 0.6 })
  tone(c, out, at + 0.75, { f: 120, to: 34, peak: 0.6, a: 0.003, d: 0.55 })
  puff(c, out, at + 0.75, {
    color: "pink",
    f: 720,
    to: 200,
    q: 0.4,
    peak: 0.55,
    d: 0.7,
  })
  for (let i = 0; i < 18; i++)
    puff(c, out, at + 1.05 + random() * 0.9, {
      type: "highpass",
      f: 4200,
      peak: 0.07,
      a: 0.001,
      d: 0.025,
    })
}
export const jets: Hit = (c, out, at) => {
  puff(c, out, at, {
    color: "white",
    f: 1700,
    to: 240,
    q: 0.5,
    peak: 0.9,
    a: 1.5,
    d: 3.2,
  })
  puff(c, out, at, {
    color: "brown",
    type: "lowpass",
    f: 500,
    to: 120,
    peak: 1.7,
    a: 1.8,
    d: 3.6,
  })
}
export const chimes: Hit = at(1.6, (c, out, at) => {
  for (let i = 0; i < 4; i++)
    tone(c, out, at + random() * 1.4, {
      f: hz(pick([84, 86, 88, 91, 93, 96])),
      peak: 0.035,
      a: 0.003,
      d: 1.8,
    })
})
// The Carillon: a short phrase of our own, a new one each time.
export const carillon: Hit = (c, out, at) => {
  const scale = [55, 60, 62, 64, 67, 69, 72, 74, 76]
  let i = 2 + Math.floor(random() * 4),
    t = at
  for (let n = 0; n < 7; n++) {
    bell(c, out, t, hz(scale[i]), n === 6 ? 0.2 : 0.15)
    i = max(0, min(8, i + pick([-2, -1, -1, 1, 1, 2, 3])))
    t += pick([0.42, 0.42, 0.84])
  }
}
// One bar of a drumline.
export const cadence: Hit = (c, out, at) => {
  const beat = 60 / 132 / 4
  "X.xxX.xxX.X.xxxx".split("").forEach((ch, i) => {
    if (ch !== ".")
      puff(c, out, at + i * beat, {
        f: 2100,
        q: 0.6,
        peak: ch === "X" ? 0.3 : 0.12,
        a: 0.001,
        d: ch === "X" ? 0.09 : 0.05,
      })
  })
  for (const i of [0, 4, 8, 10, 12])
    tone(c, out, at + i * beat, { f: 96, to: 46, peak: 0.6, a: 0.002, d: 0.2 })
  for (const i of [0, 8])
    puff(c, out, at + i * beat, {
      type: "highpass",
      f: 5200,
      peak: 0.13,
      a: 0.002,
      d: 0.5,
    })
}
// Two bars from a party next door: mostly the bass gets through.
export const party: Hit = (c, out, at) => {
  const beat = 60 / 124
  for (let i = 0; i < 8; i++) {
    tone(c, out, at + i * beat, { f: 130, to: 42, peak: 0.8, a: 0.002, d: 0.2 })
    puff(c, out, at + (i + 0.5) * beat, {
      type: "highpass",
      f: 6000,
      peak: 0.05,
      a: 0.001,
      d: 0.05,
    })
    const f = hz([33, 33, 36, 31][i >> 1])
    tone(c, out, at + (i + 0.5) * beat, {
      f,
      type: "sawtooth",
      peak: 0.16,
      a: 0.01,
      d: 0.18,
    })
    if (i % 4 === 2)
      for (const n of [57, 60, 64])
        tone(c, out, at + i * beat, {
          f: hz(n),
          type: "square",
          peak: 0.025,
          a: 0.01,
          hold: 0.1,
          d: 0.2,
        })
  }
}
// Someone with a guitar.
export const busker: Hit = (c, out, at) => {
  const chord = pick([
    [43, 55, 59, 62, 67],
    [48, 55, 60, 64, 67],
    [45, 52, 57, 60, 64],
    [50, 57, 62, 66, 69],
  ])
  ;[0, 2, 3, 1, 4, 2, 3, 1].forEach((n, i) =>
    pluck(c, out, at + i * 0.23, hz(chord[n]), i ? 0.13 : 0.2),
  )
}
// The band by the water: brushes, a walking bass, and vibes.
export const combo: Hit = (c, out, at) => {
  const beat = 60 / 108,
    root = pick([41, 43, 46, 48])
  for (let i = 0; i < 4; i++) {
    tone(c, out, at + i * beat, {
      f: hz(root - 5 + [0, 4, 7, 9][i]),
      type: "triangle",
      peak: 0.3,
      a: 0.01,
      d: 0.36,
    })
    puff(c, out, at + i * beat, {
      type: "highpass",
      f: 5200,
      peak: 0.055,
      a: 0.02,
      d: 0.13,
    })
    puff(c, out, at + (i + 0.66) * beat, {
      type: "highpass",
      f: 6800,
      peak: 0.035,
      a: 0.002,
      d: 0.05,
    })
  }
  for (let i = 0; i < 5; i++)
    if (random() < 0.75)
      tone(c, out, at + pick([0, 0.66, 1, 1.66, 2, 2.66, 3, 3.33]) * beat, {
        f: hz(root + 24 + pick([0, 2, 4, 7, 9, 11, 14])),
        peak: 0.085,
        a: 0.004,
        d: 0.8,
      })
}
export const buzzer: Hit = (c, out, at) => {
  for (const f of [233, 294])
    tone(c, out, at, {
      f,
      type: "square",
      peak: 0.07,
      a: 0.01,
      hold: 0.7,
      d: 0.1,
    })
}

// ------------------------------------------------------------------ interface
export const ui = {
  tap: (c: Ctx, out: Out, at: number) =>
    tone(c, out, at, {
      f: 620,
      to: 880,
      type: "square",
      peak: 0.035,
      a: 0.002,
      d: 0.05,
    }),
  open: (c: Ctx, out: Out, at: number) =>
    [523, 784].forEach((f, i) =>
      tone(c, out, at + i * 0.06, {
        f,
        type: "square",
        peak: 0.035,
        a: 0.002,
        d: 0.08,
      }),
    ),
  theme: (c: Ctx, out: Out, at: number) => {
    puff(c, out, at, {
      color: "pink",
      f: 400,
      to: 3200,
      q: 0.8,
      peak: 0.2,
      a: 0.2,
      d: 0.5,
    })
    ;[60, 64, 67, 72, 76].forEach((n, i) =>
      tone(c, out, at + i * 0.07, {
        f: hz(n),
        type: "triangle",
        peak: 0.09,
        a: 0.004,
        d: 0.5,
      }),
    )
  },
  found: (c: Ctx, out: Out, at: number) =>
    [72, 76, 79, 84].forEach((n, i) =>
      tone(c, out, at + i * 0.075, {
        f: hz(n),
        type: "square",
        peak: 0.045,
        a: 0.002,
        d: i === 3 ? 0.4 : 0.09,
      }),
    ),
  all: (c: Ctx, out: Out, at: number) =>
    [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((n, i) => {
      tone(c, out, at + i * 0.11, {
        f: hz(n),
        type: "square",
        peak: 0.05,
        a: 0.002,
        d: i > 7 ? 1 : 0.13,
      })
      tone(c, out, at + i * 0.11, {
        f: hz(n - 12),
        type: "triangle",
        peak: 0.08,
        a: 0.002,
        d: 0.16,
      })
    }),
}
// A room for things to happen in. `long` is how many seconds it rings.
export function space(c: Ctx, long = 1.9) {
  const n = Math.floor(c.sampleRate * long),
    b = c.createBuffer(2, n, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch)
    let soft = 0
    for (let i = 0; i < n; i++) {
      const k = i / n
      soft += (random() * 2 - 1 - soft) * (0.75 - k * 0.55)
      d[i] = soft * pow(1 - k, 2.6) * (i < 400 ? sin((i / 400) * (PI / 2)) : 1)
    }
  }
  const r = c.createConvolver()
  r.buffer = b
  return r
}
