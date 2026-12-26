"use client"
import { useEffect, useRef, useState } from "react"
import { flight } from "./flight"
import { Speaker, SpeakerOff, X } from "./icons"
import type { Mix, SoundBox } from "./sound"

const KEY = "madison-sound"
// The names live here so the sounds only load when somebody wants them.
const choices = [
  ["ride", "Follow the ride", "Changes with the ride, the walk and the game"],
  ["terrace", "Terrace Nights", "Electric piano on a warm evening"],
  ["state", "Eight Bit State", "Chiptune for a busy street"],
  ["gameday", "Game Day", "Brass and a drumline"],
  ["langdon", "Night Drive", "Synths with the windows down"],
  ["snow", "First Snow", "A music box and a quiet lake"],
  ["quiet", "Study Hours", "Soft piano for getting work done"],
  ["nightwalk", "After Hours", "Walking home once the lamps are on"],
  ["lake", "Mendota", "Slow water, and a wake behind you"],
  ["race", "On the Clock", "A course, a throttle, and no spare seconds"],
  ["hold", "Hold the Line", "Something is coming down the hill"],
  ["lasertag", "Tagged", "Bright and quick, and nobody keeps bruises"],
  ["lastbus", "Last Bus", "Fifty people, one way home"],
  ["sport", "Rematch", "Bags, a ball, a disc, and another go"],
  ["sky", "High Enough", "The streets as a pattern, not a place"],
  ["rainday", "Hood Up", "Wet streets and nowhere that needs getting to"],
  ["hillfight", "Bascom Snow", "Somebody on the hill is already winding up"],
  ["off", "No music", "Just the city"],
] as const
type State = Mix & { on: boolean }
const store: { state: State; box: SoundBox | null } = {
  state: { on: false, effects: 0.8, music: 0.5, track: "ride" },
  box: null,
}
let loading: Promise<void> | null = null,
  // The jukebox is in use, so the city's own music sits it out.
  ducked = false,
  hush = () => {}
export function duck(on: boolean, stop = hush) {
  hush = stop
  if (ducked === on) return
  ducked = on
  store.box?.blend(mix(store.state))
  tell()
}
const tell = () => dispatchEvent(new Event("soundchange"))
const mix = ({ effects, music, track }: State): Mix => ({
  effects,
  music: track === "off" || ducked ? 0 : music,
  track,
})
// Browsers only allow sound after a tap, so this is always called from one.
export function setSound(next: Partial<State>) {
  store.state = { ...store.state, ...next }
  try {
    localStorage.setItem(KEY, JSON.stringify(store.state))
  } catch {}
  tell()
  // Picking one of the city's tunes puts the jukebox away.
  if (next.track && next.track !== "off" && ducked) {
    hush()
    duck(false)
  }
  const { on } = store.state
  if (!store.box && !on) return
  if (store.box) {
    store.box.blend(mix(store.state))
    if (on) store.box.wake()
    else store.box.sleep()
    connect()
    return
  }
  loading ??= import("./sound")
    .then(({ createSound }) => {
      store.box = createSound(mix(store.state))
      if (store.state.on) store.box.wake()
      connect()
      store.box.context.onstatechange = tell
      tell()
    })
    .catch(() => {
      loading = null
      store.state = { ...store.state, on: false }
      tell()
    })
}
function connect() {
  const { box, state } = store
  flight.hear = box && state.on ? box.hear : null
  flight.sfx = (name) => {
    if (!box || !state.on) return false
    box.play(name)
    return true
  }
  flight.wake()
}
export const soundBox = () => store.box
export const hushed = () => ducked
export function useSound() {
  const [state, set] = useState(store.state)
  useEffect(() => {
    const read = () => set({ ...store.state })
    read()
    addEventListener("soundchange", read)
    return () => removeEventListener("soundchange", read)
  }, [])
  return state
}
// Sits in the top bar. The first tap turns the sound on and opens the mixer.
export default function Mixer() {
  const state = useSound(),
    juke = hushed(),
    panel = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    let resume = () => {}
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null")
      if (saved && typeof saved === "object") {
        const level = (v: unknown, or: number) =>
          typeof v === "number" && v >= 0 && v <= 1 ? v : or
        store.state = {
          on: false,
          effects: level(saved.effects, 0.8),
          music: level(saved.music, 0.5),
          track: choices.some(([id]) => id === saved.track)
            ? saved.track
            : "ride",
        }
        tell()
        // Someone who left it on gets it back with their first tap.
        if (saved.on) {
          resume = () => {
            stop()
            setSound({ on: true })
          }
        }
      }
    } catch {}
    const stop = () => {
      removeEventListener("pointerup", resume)
      removeEventListener("keydown", resume)
    }
    addEventListener("pointerup", resume, { once: true })
    addEventListener("keydown", resume, { once: true })
    const tap = (e: MouseEvent) => {
      if ((e.target as Element).closest?.("a, button, summary, [role=tab]"))
        flight.sfx("tap")
    }
    let theme = document.documentElement.dataset.theme
    const themed = () => {
      const now = document.documentElement.dataset.theme
      if (now !== theme) flight.sfx("theme")
      theme = now
    }
    document.addEventListener("click", tap)
    addEventListener("themechange", themed)
    return () => {
      stop()
      document.removeEventListener("click", tap)
      removeEventListener("themechange", themed)
    }
  }, [])
  const close = () => panel.current?.close()
  return (
    <>
      <button
        className="tone soundKey"
        aria-label={state.on ? "Sound is on. Open the mixer" : "Turn sound on"}
        title={state.on ? "Sound and music" : "Turn sound on"}
        data-on={state.on}
        onClick={() => {
          if (!state.on) setSound({ on: true })
          panel.current?.showModal()
          panel.current?.focus()
        }}
      >
        {state.on ? <Speaker /> : <SpeakerOff />}
      </button>
      <dialog
        className="eggBook soundBox"
        ref={panel}
        tabIndex={-1}
        aria-label="Sound"
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <header>
          <h2>
            Sound
            <small>
              {state.on
                ? "Louder as you get closer. Best with headphones."
                : "Off right now."}
            </small>
          </h2>
          <button aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </header>
        <div className="mixer">
          <button
            className="power"
            role="switch"
            aria-checked={state.on}
            onClick={() => setSound({ on: !state.on })}
          >
            {state.on ? <Speaker /> : <SpeakerOff />}
            {state.on ? "Turn sound off" : "Turn sound on"}
          </button>
          {(
            [
              ["effects", "City sounds"],
              ["music", "Music"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              <span>{label}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(state[key] * 100)}
                disabled={
                  !state.on || (key === "music" && state.track === "off")
                }
                style={
                  { "--level": state[key] * 100 + "%" } as React.CSSProperties
                }
                onChange={(e) =>
                  setSound({ [key]: Number(e.target.value) / 100 })
                }
              />
            </label>
          ))}
          <fieldset>
            <legend>What&rsquo;s playing</legend>
            {juke && (
              <p className="mixNote">
                The jukebox is on, so the city&rsquo;s music is off. Pick a tune
                here to switch back.
              </p>
            )}
            {choices.map(([id, name, note]) => (
              <button
                key={id}
                aria-pressed={!juke && state.track === id}
                onClick={() => setSound({ track: id, on: true })}
              >
                <i aria-hidden />
                <b>{name}</b>
                <span>{note}</span>
              </button>
            ))}
          </fieldset>
        </div>
      </dialog>
    </>
  )
}
// In the corner of each ride, until the sound is on.
export function RideSound() {
  const { on } = useSound()
  if (on) return null
  return (
    <button
      className="rideKey rideSound"
      onClick={() => setSound({ on: true })}
    >
      Sound on
      <Speaker size={18} />
    </button>
  )
}
