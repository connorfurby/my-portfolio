"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import type { Bit, Prop } from "./engine"
import { Copy, Pause, Play } from "./icons"
import { useStage } from "./stage"
import Stage from "./StageFrame"

// Bascom Hill's bell tower as a step sequencer. Thirty-two steps, ten bells and
// three drums, and the whole tune fits in a link.
const STEPS = 32,
  // F major pentatonic with a couple of extras, high to low.
  bells: [string, number][] = [
    ["C", 72],
    ["A", 69],
    ["G", 67],
    ["F", 65],
    ["E", 64],
    ["D", 62],
    ["C", 60],
    ["A", 57],
    ["G", 55],
    ["F", 53],
  ],
  drums = ["Hat", "Snare", "Kick"],
  ROWS = bells.length + drums.length,
  tones = [
    0xffd04a, 0xffb03c, 0xfb829c, 0xc5203a, 0x8f6bd8, 0x4a90e2, 0x7addd6,
    0x7ec850, 0xfff0be, 0xffffff,
  ]
type Grid = boolean[][]
const bare = (): Grid =>
  Array.from({ length: ROWS }, () => Array(STEPS).fill(false))
const from = (notes: [number, number][]): Grid => {
  const g = bare()
  notes.forEach(([r, s]) => (g[r][s] = true))
  return g
}
const beat: [number, number][] = [0, 8, 16, 24].flatMap(
  (s): [number, number][] => [
    [12, s],
    [11, s + 4],
    [10, s + 2],
    [10, s + 6],
  ],
)
const tunes: [string, number, Grid][] = [
  // The Westminster Quarters, 1793: the hour's worth, squeezed into two bars.
  [
    "Quarter past",
    84,
    from([
      [1, 0],
      [3, 2],
      [2, 4],
      [6, 6],
      [6, 10],
      [2, 12],
      [1, 14],
      [3, 16],
      [1, 20],
      [2, 22],
      [3, 24],
      [6, 26],
    ]),
  ],
  [
    "Hilltop",
    108,
    from([
      ...beat,
      [3, 0],
      [1, 3],
      [0, 6],
      [1, 8],
      [2, 11],
      [3, 14],
      [5, 16],
      [3, 19],
      [2, 22],
      [6, 24],
      [5, 27],
      [3, 30],
      [9, 0],
      [8, 16],
    ]),
  ],
  [
    "First snow",
    76,
    from([
      [0, 0],
      [3, 4],
      [1, 8],
      [6, 12],
      [0, 16],
      [5, 20],
      [2, 24],
      [7, 28],
      [9, 0],
      [7, 8],
      [8, 16],
      [9, 24],
    ]),
  ],
]
// Ten bits a column would do, but a hex row each is easier to read back.
const pack = (g: Grid, bpm: number) =>
  bpm +
  "." +
  g
    .map((r) => parseInt(r.map((b) => (b ? 1 : 0)).join(""), 2).toString(36))
    .join(".")
function unpack(s: string): { g: Grid; bpm: number } | null {
  const [t, ...rows] = s.split("."),
    bpm = Number(t)
  if (
    !(bpm >= 50 && bpm <= 180) ||
    rows.length !== ROWS ||
    rows.some((r) => !/^[0-9a-z]{1,7}$/.test(r))
  )
    return null
  return {
    bpm,
    g: rows.map((r) =>
      parseInt(r, 36)
        .toString(2)
        .padStart(STEPS, "0")
        .slice(-STEPS)
        .split("")
        .map((c) => c === "1"),
    ),
  }
}
// A struck bell is five or six tones that don't quite agree, each dying at its
// own speed. The third one is the minor third that makes a bell sound like one.
function strike(c: AudioContext, out: AudioNode, note: number, at: number) {
  const f = 440 * 2 ** ((note - 69) / 12)
  ;[
    [0.5, 0.3, 3.4],
    [1, 0.5, 2.6],
    [1.19, 0.26, 1.9],
    [1.5, 0.13, 1.3],
    [2, 0.36, 1.5],
    [2.74, 0.1, 0.7],
    [4.1, 0.06, 0.35],
  ].forEach(([k, level, long]) => {
    const o = c.createOscillator(),
      g = c.createGain()
    o.frequency.value = f * k
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level * 0.24, at + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, at + long)
    o.connect(g).connect(out)
    o.start(at)
    o.stop(at + long + 0.05)
  })
}
function drum(
  c: AudioContext,
  out: AudioNode,
  kind: number,
  at: number,
  noise: AudioBuffer,
) {
  const g = c.createGain()
  g.connect(out)
  if (kind === 2) {
    const o = c.createOscillator()
    o.frequency.setValueAtTime(130, at)
    o.frequency.exponentialRampToValueAtTime(42, at + 0.13)
    g.gain.setValueAtTime(0.7, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.3)
    o.connect(g)
    o.start(at)
    o.stop(at + 0.32)
    return
  }
  const s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    long = kind ? 0.16 : 0.045
  s.buffer = noise
  f.type = "highpass"
  f.frequency.value = kind ? 1400 : 7000
  g.gain.setValueAtTime(kind ? 0.3 : 0.14, at)
  g.gain.exponentialRampToValueAtTime(0.001, at + long)
  s.connect(f).connect(g)
  s.start(at)
  s.stop(at + long)
}
export default function Carillon({
  start,
  leave,
}: {
  start: string
  leave: () => void
}) {
  const [first] = useState(() => unpack(start)),
    [grid, set] = useState<Grid>(first?.g ?? tunes[1][2]),
    [bpm, pace] = useState(first?.bpm ?? tunes[1][1]),
    [on, play] = useState(false),
    [at, light] = useState(-1),
    [note, tell] = useState(first ? "Somebody sent you this. Press play." : ""),
    now = useRef({ grid, bpm, on }),
    rung = useRef<{ row: number; at: number }[]>([]),
    painting = useRef<boolean | null>(null)
  now.current = { grid, bpm, on }
  useEffect(() => count("/carillon"), [])
  useEffect(() => {
    if (!on) return light(-1)
    const c = new AudioContext(),
      out = c.createDynamicsCompressor(),
      room = c.createConvolver(),
      wet = c.createGain(),
      noise = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate),
      tail = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate)
    noise.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1))
    for (const k of [0, 1]) {
      const d = tail.getChannelData(k)
      for (let i = 0; i < d.length; i++)
        d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
    }
    room.buffer = tail
    wet.gain.value = 0.22
    out.connect(c.destination)
    out.connect(room).connect(wet).connect(c.destination)
    let step = 0,
      next = c.currentTime + 0.08
    const shown: number[] = []
    const timer = setInterval(() => {
      while (next < c.currentTime + 0.14) {
        const s = step
        now.current.grid.forEach((row, r) => {
          if (!row[s]) return
          if (r < bells.length) {
            strike(c, out, bells[r][1], next)
            rung.current.push({
              row: r,
              at: performance.now() + (next - c.currentTime) * 1000,
            })
          } else drum(c, out, r - bells.length, next, noise)
        })
        shown.push(
          window.setTimeout(() => light(s), (next - c.currentTime) * 1000),
        )
        next += 60 / now.current.bpm / 4
        step = (step + 1) % STEPS
      }
    }, 40)
    return () => {
      clearInterval(timer)
      shown.forEach(clearTimeout)
      setTimeout(() => c.close(), 1200)
      out.disconnect()
    }
  }, [on])
  const state = useStage(
    true,
    (kit) => {
      const { engine } = kit,
        base = engine.height(-1663, -116),
        pool: { p: Prop; row: number; t: number; a: number }[] = []
      let yaw = 1.2,
        n = 0
      return {
        key(k) {
          if (k === " ") {
            play((v) => !v)
            return true
          }
        },
        frame(dt) {
          const d = kit.drag()
          yaw -= d.x * 0.005 - dt * 0.05
          const t = performance.now()
          while (rung.current.length && rung.current[0].at <= t) {
            const { row } = rung.current.shift()!,
              bits: Bit[] = [
                [0, 0, 0, 0.9, 0.9, 0.9, tones[row], 1],
                [0.65, 0, 0, 0.3, 2.4, 0.3, tones[row], 1],
                [1.2, 1.9, 0, 0.9, 0.5, 0.3, tones[row], 1],
              ]
            pool.push({
              p: engine.make(bits),
              row,
              t: 0,
              a: (n++ * 2.4) % 6.28,
            })
          }
          for (let i = pool.length - 1; i >= 0; i--) {
            const q = pool[i]
            q.t += dt
            if (q.t > 2.4) {
              q.p.drop()
              pool.splice(i, 1)
              continue
            }
            const r = 4 + q.t * 5
            q.p.at(
              -1663 + Math.sin(q.a) * r,
              base + 30 - q.row * 1.1 + q.t * 7,
              -116 + Math.cos(q.a) * r,
              yaw,
              0,
              Math.sin(q.t * 5) * 0.2,
              1.2 - q.t * 0.4,
            )
          }
          const tall = innerWidth < innerHeight,
            far = tall ? 62 : 54
          kit.view({
            eye: [
              -1663 + Math.sin(yaw) * far,
              base + 26,
              -116 + Math.cos(yaw) * far,
            ],
            // Leaves the bottom of the picture for the grid.
            look: [-1663, base + (tall ? 0 : 3), -116],
            fov: 44,
            room: false,
          })
        },
        stop: () => pool.forEach((q) => q.p.drop()),
      }
    },
    leave,
  )
  const dab = (r: number, s: number, v?: boolean) =>
    set((g) => {
      const to = v ?? !g[r][s]
      painting.current = to
      if (g[r][s] === to) return g
      const next = g.map((row) => row.slice())
      next[r][s] = to
      return next
    })
  async function share() {
    const link = location.origin + "/#carillon:" + pack(grid, bpm)
    try {
      if (navigator.share && matchMedia("(hover: none)").matches)
        await navigator.share({ title: "A tune for the Carillon", url: link })
      else {
        await navigator.clipboard.writeText(link)
        tell("Link copied. It plays exactly this.")
      }
    } catch {}
  }
  return (
    <Stage
      title={state === "ready" ? "The Carillon" : "Climbing the tower"}
      line="Fifty-six bells up there. You get ten and a drum kit."
      leave={leave}
    >
      <div className="slate sequence">
        <div
          className="beats"
          role="grid"
          aria-label="Sequencer"
          onPointerDown={(e) => {
            const b = (e.target as HTMLElement).dataset
            if (b.r) {
              dab(Number(b.r), Number(b.s))
              ;(e.target as HTMLElement).releasePointerCapture?.(e.pointerId)
            }
          }}
          onPointerMove={(e) => {
            if (!e.buttons || painting.current === null) return
            const b = (
              document.elementFromPoint(
                e.clientX,
                e.clientY,
              ) as HTMLElement | null
            )?.dataset
            if (b?.r) dab(Number(b.r), Number(b.s), painting.current)
          }}
          onPointerUp={() => (painting.current = null)}
        >
          {grid.map((row, r) => (
            <div key={r} role="row" data-drum={r >= bells.length}>
              <span>
                {r < bells.length ? bells[r][0] : drums[r - bells.length]}
              </span>
              {row.map((v, s) => (
                <button
                  key={s}
                  data-r={r}
                  data-s={s}
                  data-now={at === s}
                  data-bar={s % 8 < 4}
                  aria-pressed={v}
                  aria-label={`${r < bells.length ? "Bell " + bells[r][0] : drums[r - bells.length]}, step ${s + 1}`}
                  style={
                    v
                      ? {
                          background:
                            "#" +
                            tones[Math.min(r, 9)].toString(16).padStart(6, "0"),
                        }
                      : undefined
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      dab(r, s)
                    }
                  }}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="chips">
          <button
            aria-pressed
            onClick={() => play(!on)}
            aria-label={on ? "Stop" : "Play"}
          >
            {on ? <Pause size={18} /> : <Play size={18} />}
          </button>
          {tunes.map(([name, t, g]) => (
            <button
              key={name}
              onClick={() => {
                set(g)
                pace(t)
                play(true)
              }}
            >
              {name}
            </button>
          ))}
          <button onClick={() => set(bare())}>Clear</button>
          <button onClick={() => void share()}>
            <Copy size={16} /> Share
          </button>
        </div>
        <label className="wind">
          <span>{bpm} bpm</span>
          <input
            type="range"
            min={60}
            max={160}
            value={bpm}
            aria-label="Speed"
            onChange={(e) => pace(Number(e.target.value))}
          />
        </label>
        {note && <small role="status">{note}</small>}
      </div>
    </Stage>
  )
}
