"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import { X } from "./icons"
import { setSound, soundBox, useSound } from "./Mixer"
import type { SoundName } from "./sound"

// Nine stations on a dial, static in between, and a few buttons a student DJ
// would be told not to press.
const stations: [number, string, string, string, string][] = [
  [
    88.9,
    "quiet",
    "Study Hours",
    "College Library",
    "Soft piano. No talking, please.",
  ],
  [
    90.7,
    "nightwalk",
    "After Hours",
    "The walk home",
    "Once the lamps are on and the street is quieter.",
  ],
  [
    92.3,
    "terrace",
    "Terrace Nights",
    "Memorial Union",
    "Electric piano from a warm table by the lake.",
  ],
  [
    95.7,
    "langdon",
    "Night Drive",
    "Langdon Street",
    "Synths, with the windows down.",
  ],
  [
    97.9,
    "lake",
    "Mendota",
    "The lakeshore",
    "Slow water, from somewhere out past the pier.",
  ],
  [
    99.1,
    "state",
    "Eight Bit State",
    "State Street",
    "Chiptune for a busy sidewalk.",
  ],
  [
    101.3,
    "rainday",
    "Hood Up",
    "A wet afternoon",
    "Rain on the glass, and nowhere that needs getting to.",
  ],
  [
    103.5,
    "gameday",
    "Game Day",
    "Camp Randall",
    "Brass, drums, and eighty thousand people.",
  ],
  [
    106.7,
    "snow",
    "First Snow",
    "Lake Mendota",
    "A music box, somewhere out on the ice.",
  ],
]
const LOW = 87.5,
  HIGH = 108
const pads: [string, SoundName][] = [
  ["Crowd", "confetti"],
  ["Cowbell", "badger"],
  ["Drumline", "notes"],
  ["Clap", "chalk"],
  ["Bells", "bells"],
  ["Loon", "ripples"],
  ["Splash", "splash"],
  ["Chimes", "stars"],
]
export default function Radio({ leave }: { leave: () => void }) {
  const box = useRef<HTMLDialogElement>(null),
    bars = useRef<HTMLCanvasElement>(null),
    state = useSound(),
    [at, turn] = useState(
      () => stations.find(([, id]) => id === state.track)?.[0] ?? 90.4,
    ),
    [knob, sweep] = useState(0),
    [hit, press] = useState("")
  const on = stations.find(([f]) => Math.abs(f - at) < 0.45),
    hiss = useRef<{ set(v: number): void; stop(): void } | null>(null)
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/radio")
    if (!soundBox()) setSound({ on: true, track: "off" })
    let frame = 0
    const data = new Uint8Array(32),
      c = bars.current!.getContext("2d")!
    const draw = () => {
      frame = requestAnimationFrame(draw)
      const b = soundBox()
      if (b && !hiss.current) hiss.current = makeHiss(b.context, b.out)
      b?.bars(data)
      c.clearRect(0, 0, 96, 24)
      for (let i = 0; i < 24; i++) {
        const h = Math.round((data[i] / 255) * 22) + 1
        for (let k = 0; k < h; k += 2) {
          c.fillStyle = k > 15 ? "#fb829c" : k > 9 ? "#ffcf8a" : "#7addd6"
          c.fillRect(i * 4, 23 - k, 3, 1)
        }
      }
    }
    draw()
    const keys = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1
      if (pads[i]) hitPad(i)
    }
    addEventListener("keydown", keys)
    return () => {
      cancelAnimationFrame(frame)
      hiss.current?.stop()
      soundBox()?.sweep(0)
      removeEventListener("keydown", keys)
    }
  }, [])
  useEffect(() => {
    const id = on?.[1] ?? "off"
    hiss.current?.set(on ? 0 : 1)
    if (state.track !== id || !state.on)
      setSound({
        on: true,
        track: id,
        ...(state.music < 0.15 ? { music: 0.5 } : {}),
      })
    // Only when the dial moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on?.[1]])
  function hitPad(i: number) {
    soundBox()?.play(pads[i][1])
    press(pads[i][0])
    setTimeout(() => press(""), 140)
  }
  return (
    <dialog
      ref={box}
      tabIndex={-1}
      className="eggBook makeBox radioBox"
      aria-label="Campus radio"
      onClose={leave}
    >
      <header>
        <h2>
          Campus radio
          <small>Stations for the parts of town, and for the weather.</small>
        </h2>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="tuner">
        <canvas ref={bars} width={96} height={24} aria-hidden />
        <p aria-live="polite">
          <b>{at.toFixed(1)}</b>
          <span>
            {on ? (
              <>
                {on[2]}, from {on[3]}
                <small>{on[4]}</small>
              </>
            ) : (
              <>
                Static<small>Keep turning.</small>
              </>
            )}
          </span>
        </p>
        <div className="dial">
          {stations.map(([f, , name]) => (
            <button
              key={f}
              style={{ left: ((f - LOW) / (HIGH - LOW)) * 100 + "%" }}
              aria-label={"Tune to " + name}
              title={name}
              onClick={() => turn(f)}
            />
          ))}
          <input
            type="range"
            min={LOW}
            max={HIGH}
            step={0.1}
            value={at}
            aria-label="Tuning"
            aria-valuetext={at.toFixed(1) + (on ? ", " + on[2] : ", static")}
            onChange={(e) => turn(Number(e.target.value))}
          />
        </div>
      </div>
      <label className="wind sweep">
        <span>Muffled</span>
        <input
          type="range"
          min={-1}
          max={1}
          step={0.02}
          value={knob}
          aria-label="Filter"
          onChange={(e) => {
            const v = Number(e.target.value),
              w = Math.abs(v) < 0.07 ? 0 : v
            sweep(w)
            soundBox()?.sweep(w)
          }}
        />
        <span>Tinny</span>
      </label>
      <div className="pads" role="group" aria-label="Sound pads">
        {pads.map(([name], i) => (
          <button
            key={name}
            data-hit={hit === name}
            onPointerDown={() => hitPad(i)}
            onKeyDown={(e) => e.key === "Enter" && hitPad(i)}
          >
            <kbd>{i + 1}</kbd>
            {name}
          </button>
        ))}
      </div>
      <p className="makeNote">
        It keeps playing when you close this. The speaker in the top bar turns
        it off.
      </p>
    </dialog>
  )
}
function makeHiss(c: AudioContext, out: AudioNode) {
  const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
    d = buf.getChannelData(0)
  let was = 0
  for (let i = 0; i < d.length; i++) {
    was = was * 0.6 + (Math.random() * 2 - 1) * 0.4
    d[i] = was * (Math.random() > 0.9995 ? 3 : 1)
  }
  const s = c.createBufferSource(),
    g = c.createGain()
  s.buffer = buf
  s.loop = true
  g.gain.value = 0
  s.connect(g).connect(out)
  s.start()
  return {
    set: (v: number) => g.gain.setTargetAtTime(v * 0.1, c.currentTime, 0.05),
    stop() {
      g.gain.setTargetAtTime(0, c.currentTime, 0.04)
      setTimeout(() => s.stop(), 200)
    },
  }
}
