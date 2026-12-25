import type { Engine } from "./engine"

// What somebody leaves behind them as they go: snow, leaves, sparks and so on.
const kinds: Record<
  string,
  { inks: number[]; fall: number; size: number; long: number; glow: number }
> = {
  snow: {
    inks: [0xffffff, 0xdfeaff, 0xc4d8f8],
    fall: -0.7,
    size: 0.17,
    long: 1.8,
    glow: 0.3,
  },
  leaves: {
    inks: [0xf9772f, 0xc5203a, 0xffc53a, 0x8a5238],
    fall: -0.8,
    size: 0.22,
    long: 2.2,
    glow: 0,
  },
  sparks: {
    inks: [0xffd04a, 0xff7a3c, 0xfff4e0],
    fall: 0.6,
    size: 0.13,
    long: 0.9,
    glow: 1,
  },
  hearts: {
    inks: [0xf58cb0, 0xc5203a, 0xffb8cc],
    fall: 0.9,
    size: 0.2,
    long: 1.6,
    glow: 0.5,
  },
  confetti: {
    inks: [0xc5203a, 0xfff6ec, 0xffc53a, 0x7addd6, 0x6a5ac0],
    fall: -1.1,
    size: 0.15,
    long: 1.9,
    glow: 0.2,
  },
  bubbles: {
    inks: [0x9fe8f0, 0xd8f8ff, 0xc8b8ff],
    fall: 1.1,
    size: 0.2,
    long: 2.2,
    glow: 0.45,
  },
  curds: {
    inks: [0xffd04a, 0xffe07a, 0xffc02a],
    fall: -1.4,
    size: 0.2,
    long: 1.5,
    glow: 0.3,
  },
  stars: {
    inks: [0xfff4e0, 0xffe07a, 0xb8a8ff, 0x9fe8f0],
    fall: 0.35,
    size: 0.14,
    long: 2,
    glow: 1,
  },
  notes: {
    inks: [0x8f6bd8, 0x7addd6, 0xf58cb0, 0xfff4e0],
    fall: 1,
    size: 0.17,
    long: 1.9,
    glow: 0.7,
  },
  fireflies: {
    inks: [0xd8ff7a, 0xfff08a, 0xa8ff9a],
    fall: 0.15,
    size: 0.1,
    long: 2.6,
    glow: 1,
  },
  petals: {
    inks: [0xfb829c, 0xffb3c1, 0xe0607f],
    fall: -0.45,
    size: 0.2,
    long: 2.4,
    glow: 0.15,
  },
  rainbow: {
    inks: [0xff3a50, 0xff9a4a, 0xffe04a, 0x54d86a, 0x4a90e2, 0x9a6cff],
    fall: 0.2,
    size: 0.2,
    long: 1.5,
    glow: 0.8,
  },
  code: {
    inks: [0x54d86a, 0xa8ff9a, 0x2f8060],
    fall: -1.6,
    size: 0.13,
    long: 1.6,
    glow: 0.9,
  },
  fire: {
    inks: [0xff5a2a, 0xff9a4a, 0xffd04a],
    fall: 0.9,
    size: 0.18,
    long: 0.9,
    glow: 1,
  },
  ghosts: {
    inks: [0xf4f2fc, 0xcbbfe4, 0xa9b8ff],
    fall: 0.5,
    size: 0.24,
    long: 2.2,
    glow: 0.7,
  },
  bats: {
    inks: [0x2a2440, 0x5a2a6a, 0x8c4876],
    fall: 0.7,
    size: 0.2,
    long: 1.8,
    glow: 0.1,
  },
  coins: {
    inks: [0xffd04a, 0xc98a2a, 0xfff0b0],
    fall: -2.4,
    size: 0.16,
    long: 1.1,
    glow: 0.8,
  },
  leaf: {
    inks: [0x4f9e58, 0x7fce78, 0x2f7a4a],
    fall: -0.6,
    size: 0.2,
    long: 2.2,
    glow: 0.1,
  },
  ice: {
    inks: [0xbff0ff, 0x7ecbf0, 0xffffff],
    fall: -1.2,
    size: 0.16,
    long: 1.4,
    glow: 0.6,
  },
}
const MOST = 70
export function trailing(engine: Engine) {
  const swarm = engine.swarm(MOST),
    live: number[][] = []
  let due = 0
  return {
    step(
      kind: string,
      x: number,
      y: number,
      z: number,
      pace: number,
      dt: number,
    ) {
      const k = kinds[kind]
      if (!k && !live.length) return
      const r = Math.random
      if (k) {
        // A few while standing still, plenty at a run.
        due += dt * (2.5 + Math.min(9, pace) * 3)
        while (due > 1) {
          due--
          if (live.length >= MOST) live.shift()
          live.push([
            x + (r() - 0.5) * 0.9,
            y + 0.3 + r() * 1.7,
            z + (r() - 0.5) * 0.9,
            (r() - 0.5) * 0.9,
            k.fall * (0.6 + r() * 0.8),
            (r() - 0.5) * 0.9,
            k.inks[Math.floor(r() * k.inks.length)],
            k.long * (0.6 + r() * 0.6),
            k.size * (0.7 + r() * 0.7),
            k.glow,
          ])
        }
      }
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i]
        p[7] -= dt
        if (p[7] <= 0) {
          live.splice(i, 1)
          continue
        }
        p[0] += (p[3] + Math.sin(p[7] * 5 + i) * 0.3) * dt
        p[1] = Math.max(y + 0.06, p[1] + p[4] * dt)
        p[2] += p[5] * dt
      }
      live.forEach((p, i) =>
        swarm.set(
          i,
          p[0],
          p[1],
          p[2],
          p[8] * Math.min(1, p[7] * 2.5),
          p[6],
          p[9],
        ),
      )
      swarm.draw(live.length)
    },
    drop: () => swarm.drop(),
  }
}
