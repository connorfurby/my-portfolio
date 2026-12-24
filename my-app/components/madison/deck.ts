import type { SpotifyDashboardResponse } from "@/lib/spotify"
import { spotifyPlaylists } from "../portfolio/data"
import { count } from "./count"
import { duck } from "./Mixer"

// The jukebox. Spotify does the playing, through its own embedded player; this
// keeps track of what is on so the rest of the city can join in.
type Controller = {
  loadUri(uri: string): void
  play(): void
  resume(): void
  pause(): void
  togglePlay(): void
  seek(seconds: number): void
  destroy(): void
  addListener(event: string, fn: (e: { data: Update }) => void): void
}
type Update = {
  playingURI?: string
  isPaused?: boolean
  isBuffering?: boolean
  duration?: number
  position?: number
}
type Api = {
  createController(
    el: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number },
    ready: (c: Controller) => void,
  ): void
}
declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: Api) => void
  }
}

const id = (src: string) => src.match(/playlist\/(\w+)/)?.[1] ?? ""
export type Tape = {
  uri: string
  name: string
  line: string
  // Shell, label and ink.
  tones: [string, string, string]
  beat: number
  scene: [string, string]
  place: [string, string]
}
const extras: Pick<Tape, "tones" | "beat" | "scene" | "place">[] = [
  {
    tones: ["#f07a3c", "#ffe2a8", "#c5203a"],
    beat: 118,
    scene: ["summer", "Make it summer"],
    place: ["roam:at-post", "Hear it on the Terrace"],
  },
  {
    tones: ["#4a3f8c", "#bfb4ff", "#251c54"],
    beat: 78,
    scene: ["lanterns", "Light the lanterns"],
    place: ["roam:at-swenson", "Hear it in my old dorm"],
  },
  {
    tones: ["#1f8a72", "#b8ffe0", "#0f4a44"],
    beat: 164,
    scene: ["fall", "Make it fall"],
    place: ["drive:bike", "Hear it on a bike"],
  },
  {
    tones: ["#de55a4", "#ffceef", "#620941"],
    beat: 128,
    scene: ["neon", "Switch on neon"],
    place: ["drive:bike", "Ride through town"],
  },
  {
    tones: ["#eaa443", "#fff2c1", "#633414"],
    beat: 95,
    scene: ["spring", "Bring on spring"],
    place: ["roam:at-post", "Walk the Terrace"],
  },
  {
    tones: ["#3d62cd", "#c5e7ff", "#162260"],
    beat: 140,
    scene: ["storm", "Start a storm"],
    place: ["drive:bike", "Hop on a bike"],
  },
  {
    tones: ["#19a4aa", "#bafaff", "#03445a"],
    beat: 88,
    scene: ["dusk", "Set the sun"],
    place: ["roam:at-post", "Walk by the lake"],
  },
  {
    tones: ["#9266cf", "#e5ffad", "#3e1866"],
    beat: 105,
    scene: ["aurora", "Light the aurora"],
    place: ["roam:at-swenson", "Visit my old dorm"],
  },
  {
    tones: ["#d34251", "#ffe8b1", "#751227"],
    beat: 112,
    scene: ["gameday", "Make it game day"],
    place: ["roam:at-cabinet", "Go to the arcade"],
  },
]
export const tapes: Tape[] = spotifyPlaylists.map((p, i) => ({
  uri: "spotify:playlist:" + id(p.src),
  name: p.label,
  line: p.description,
  ...extras[i % extras.length],
}))

export type Deck = {
  // Whether the player has been brought out at all, and whether it is open.
  used: boolean
  open: boolean
  ready: boolean
  failed: boolean
  playing: boolean
  waiting: boolean
  // What was asked for, and the song that turned out to be on.
  uri: string
  tape: number
  track: string
  song: string
  by: string
  art: string
  at: number
  long: number
  dance: boolean
  live: SpotifyDashboardResponse | null
}
let state: Deck = {
  used: false,
  open: false,
  ready: false,
  failed: false,
  playing: false,
  waiting: false,
  uri: "",
  tape: 0,
  track: "",
  song: "",
  by: "",
  art: "",
  at: 0,
  long: 0,
  dance: true,
  live: null,
}
export const deck = () => state
const ears = new Set<() => void>()
export const hear = (fn: () => void) => {
  ears.add(fn)
  return () => void ears.delete(fn)
}
function set(next: Partial<Deck>) {
  state = { ...state, ...next }
  ears.forEach((fn) => fn())
}
export const beat = () => (state.playing ? (tapes[state.tape]?.beat ?? 112) : 0)

let player: Controller | null = null
let called = false
let loaded = ""
let pending = false
let ejected = false
let timeout: ReturnType<typeof setTimeout> | undefined
type Details = Pick<Deck, "song" | "by" | "art">
const blank = { song: "", by: "", art: "" }
const known = new Map<string, Details>()
let lookup: AbortController | undefined

// A playlist is the source. Only a track URI identifies the current song.
async function identify(uri: string) {
  const id = /^spotify:track:([a-zA-Z0-9]{22})$/.exec(uri)?.[1]
  if (!id || state.track === uri) return
  lookup?.abort()
  const mine = state.live?.topTracks.find((t) => t.id === id)
  const details =
    known.get(uri) ??
    (mine && {
      song: mine.title,
      by: mine.artist,
      art: mine.imageUrl ?? "",
    })
  set({ track: uri, ...(details ?? blank), at: 0, long: 0 })
  if (details) return
  const request = new AbortController()
  lookup = request
  try {
    const response = await fetch("/api/spotify/track?id=" + id, {
      signal: request.signal,
    })
    if (!response.ok) return
    const result: Details = await response.json()
    if (request.signal.aborted || state.track !== uri || !result.song) return
    known.set(uri, result)
    set(result)
  } catch {
    // A new selection cancels the old lookup. Never restore its title.
  }
}
function start() {
  if (!player || !state.ready || !state.uri) return
  pending = false
  if (loaded !== state.uri) {
    loaded = state.uri
    player.loadUri(loaded)
  }
  player.play()
  clearTimeout(timeout)
  timeout = setTimeout(() => {
    if (state.waiting && !state.playing) set({ waiting: false })
  }, 5000)
}
function update(data: Update) {
  const waiting = !!data.isBuffering
  const playing = data.isPaused === false && !waiting
  // Someone can also start playback directly inside the Spotify frame.
  if (!state.uri) {
    if (data.isPaused && !waiting) ejected = false
    if (!playing || !loaded || ejected) return
    set({ uri: loaded, tape: tapes.findIndex((t) => t.uri === loaded) })
    duck(true, stop)
  }
  if (loaded !== state.uri || pending) return
  if (
    data.playingURI &&
    (playing || waiting || state.track === data.playingURI)
  )
    void identify(data.playingURI)
  set({
    playing,
    waiting,
    at: data.position ?? state.at,
    long: data.duration ?? state.long,
  })
}
export function plug(slot: HTMLElement) {
  if (called) return
  called = true
  const el = document.createElement("div")
  slot.append(el)
  const fail = () => {
    if (!state.ready) {
      pending = false
      set({ failed: true, waiting: false })
      duck(false)
    }
  }
  window.onSpotifyIframeApiReady = (api) => {
    loaded = state.uri || tapes[0].uri
    api.createController(
      el,
      { uri: loaded, width: "100%", height: 352 },
      (c) => {
        player = c
        c.addListener("ready", () => {
          set({ ready: true, failed: false })
          if (pending) start()
        })
        c.addListener("playback_started", ({ data }) => {
          if (!state.uri && data.playingURI) {
            ejected = false
            update({ ...data, isPaused: false })
          }
          if (state.uri && loaded === state.uri && data.playingURI)
            void identify(data.playingURI)
        })
        c.addListener("playback_update", ({ data }) => update(data))
      },
    )
  }
  const s = document.createElement("script")
  s.src = "https://open.spotify.com/embed/iframe-api/v1"
  s.async = true
  s.onerror = fail
  document.body.append(s)
  setTimeout(fail, 12_000)
}
export function put(uri: string, tape = -1, song = "", by = "", art = "") {
  if (uri === state.uri && !state.failed) return toggle()
  clearTimeout(timeout)
  lookup?.abort()
  ejected = false
  pending = !state.failed
  if (song) known.set(uri, { song, by, art })
  set({
    uri,
    tape,
    song,
    by,
    art,
    track: song ? uri : "",
    playing: false,
    waiting: pending,
    at: 0,
    long: 0,
  })
  if (!pending) return
  duck(true, stop)
  count("/jukebox/play")
  start()
}
export function toggle(): void {
  if (!state.uri) return put(tapes[0].uri, 0)
  if (state.playing) player?.pause()
  else if (!state.failed) {
    duck(true, stop)
    if (state.ready) player?.resume()
    else pending = true
  }
}
export function stop() {
  clearTimeout(timeout)
  lookup?.abort()
  pending = false
  ejected = true
  player?.pause()
  loaded = tapes[0].uri
  if (state.ready) player?.loadUri(loaded)
  set({
    ...blank,
    playing: false,
    waiting: false,
    uri: "",
    track: "",
    tape: 0,
    at: 0,
    long: 0,
  })
  duck(false)
}
export const seek = (q: number) => {
  if (state.long) player?.seek(Math.floor((state.long / 1000) * (q / 1000)))
}
export const next = (by: number) => {
  const i =
    ((state.tape < 0 ? (by > 0 ? -1 : 0) : state.tape) + by + tapes.length) %
    tapes.length
  put(tapes[i].uri, i)
}
export const show = (open: boolean) => set({ open, used: true })
export const sway = (dance: boolean) => set({ dance })
let asked = 0
export async function catchUp() {
  if (Date.now() - asked < 20_000) return
  asked = Date.now()
  try {
    const r = await fetch("/api/spotify/now-playing?limit=10")
    if (r.ok) set({ live: (await r.json()) as SpotifyDashboardResponse })
  } catch {}
}
