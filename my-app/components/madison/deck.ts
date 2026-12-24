import type { SpotifyDashboardResponse } from "@/lib/spotify"
import { spotifyPlaylists } from "../portfolio/data"
import { count } from "./count"
import { duck } from "./Mixer"

// The jukebox. Spotify does the playing, through its own embedded player; this
// keeps track of what is on so the rest of the city can join in.
type Controller = {
  play(): void | Promise<void>
  resume(): void | Promise<void>
  pause(): void | Promise<void>
  seek(seconds: number): void
  destroy(): void
  addListener(event: string, fn: (e: { data: Update }) => void): void
}
type Update = {
  playingURI?: string
  playingUri?: string
  trackURI?: string
  trackUri?: string
  trackId?: string
  uri?: string
  track?: {
    uri?: string
    id?: string
    name?: string
    artists?: { name: string }[]
  }
  trackIndex?: number
  trackName?: string
  artistName?: string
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
  cover: string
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
  cover: "/api/spotify/playlist?id=" + id(p.src) + "&cover=1",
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
  started: boolean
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
  started: false,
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
let host: HTMLElement | null = null
let sdk: Api | undefined
let script: HTMLScriptElement | undefined
let generation = 0
let deadline: ReturnType<typeof setTimeout> | undefined
let pendingPlay = false
type Details = Pick<Deck, "song" | "by" | "art">
const blank = { song: "", by: "", art: "" }
const known = new Map<string, Details>()
let lookup: AbortController | undefined

type Entry = { id: string; song: string; by: string; ms: number }
let items: (Entry | null)[] = []
let lastIndex: number | undefined
let firstPlay = false
let retry: ReturnType<typeof setTimeout> | undefined

export function artwork(d: Deck) {
  return (d.uri && tapes[d.tape]?.cover) || d.art
}

// The source can stay a playlist throughout playback. Keep the track identity
// separate and accept a Spotify track link as well as the SDK's URI.
function trackId(data: Update) {
  for (const raw of [
    data.track?.uri,
    data.track?.id,
    data.trackId,
    data.trackURI,
    data.trackUri,
    data.playingURI,
    data.playingUri,
    data.uri,
  ]) {
    if (typeof raw !== "string") continue
    const match =
      /^(?:spotify:track:|https:\/\/open\.spotify\.com\/(?:intl-[\w-]+\/)?(?:embed\/)?track\/)?([A-Za-z0-9]{22})(?:[/?#].*)?$/.exec(
        raw.trim(),
      )
    if (match) return match[1]
  }
}

// Only use the first entry for a fresh, deck-initiated preview. A manual
// start or a later preview must supply an index or actual track metadata.
function matchEntry() {
  if (!state.started || state.tape < 0 || !items.length) return
  const entry = lastIndex !== undefined ? items[lastIndex] : undefined
  if (entry) return entry
  if (firstPlay && state.long >= 29000 && state.long <= 31000) return items[0]
  if (state.long <= 31000) return
  const matches = items.filter(
    (row) => row && Math.abs(row.ms - state.long) <= 100,
  )
  if (matches.length === 1) return matches[0]
}

async function loadTape(uri: string, source: number) {
  try {
    const r = await fetch(
      "/api/spotify/playlist?id=" + uri.slice("spotify:playlist:".length),
    )
    if (!r.ok || source !== generation) return
    const body = await r.json()
    if (source !== generation || !Array.isArray(body.tracks)) return
    items = body.tracks
    for (const row of items) {
      if (row)
        known.set("spotify:track:" + row.id, {
          song: row.song,
          by: row.by,
          art: "",
        })
    }
    const hit = state.track ? known.get(state.track) : undefined
    if (hit && (!state.song || !state.by)) set(hit)
    if (!state.track && !state.song) {
      const row = matchEntry()
      if (row) identify(row.id)
    }
  } catch {
    /* A track URI can still be resolved directly. */
  }
}

function resetSong() {
  clearTimeout(retry)
  lookup?.abort()
  set({ track: "", ...blank })
}

function identify(id: string) {
  const uri = "spotify:track:" + id
  if (state.track === uri) return
  resetSong()
  const mine = state.live?.topTracks.find((t) => t.id === id)
  const details =
    known.get(uri) ??
    (mine && {
      song: mine.title,
      by: mine.artist,
      art: mine.imageUrl ?? "",
    })
  set({ track: uri, ...(details ?? blank) })
  if (details) return
  const request = new AbortController()
  lookup = request
  const resolve = async (attempt: number) => {
    if (
      request.signal.aborted ||
      state.track !== uri ||
      (state.song && state.by)
    )
      return
    try {
      const response = await fetch("/api/spotify/track?id=" + id, {
        signal: request.signal,
      })
      if (response.ok) {
        const result: Details = await response.json()
        if (request.signal.aborted || state.track !== uri) return
        if (result.song) {
          if (result.by) known.set(uri, result)
          set({ ...result, by: result.by || state.by })
          if (result.by) return
        }
      }
    } catch {
      /* Retry transient lookup errors while this track is current. */
    }
    if (
      attempt === 2 &&
      !state.song &&
      !request.signal.aborted &&
      state.track === uri
    ) {
      const row = matchEntry()
      if (row?.id === id) set({ song: row.song, by: row.by })
      else set({ track: "" })
    }
    if (attempt < 2 && !request.signal.aborted && state.track === uri)
      retry = setTimeout(() => void resolve(attempt + 1), 1200 * (attempt + 1))
  }
  void resolve(0)
}
// Each controller owns one source. During a switch Spotify can still deliver
// callbacks from the previous iframe, even after it has been detached.
function dispose() {
  generation++
  items = []
  firstPlay = false
  lastIndex = undefined
  clearTimeout(retry)
  clearTimeout(deadline)
  pendingPlay = false
  lookup?.abort()
  const old = player
  player = null
  try {
    old?.destroy()
  } catch {
    /* The frame may already be detached. */
  }
  host?.replaceChildren()
}

export function nativePlayer() {
  if (!host || !state.uri) return
  dispose()
  const frame = document.createElement("iframe")
  frame.src =
    "https://open.spotify.com/embed/" +
    state.uri.slice(8).replace(":", "/") +
    "?utm_source=generator"
  frame.title = "Spotify player"
  frame.allow =
    "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  frame.width = "100%"
  frame.height = "352"
  host.append(frame)
  set({
    failed: true,
    ready: false,
    waiting: false,
    playing: false,
    started: false,
    at: 0,
    long: 0,
    ...(state.tape >= 0 ? { track: "", ...blank } : {}),
  })
  duck(true, stop)
}

function requestPlay() {
  if (!player || !state.ready) return
  pendingPlay = false
  const id = generation
  clearTimeout(deadline)
  set({ waiting: true })
  // If autoplay is blocked, leave the real Spotify controls within reach.
  const blocked = () => {
    if (id !== generation || state.playing) return
    firstPlay = false
    clearTimeout(deadline)
    set({ waiting: false })
    if (!state.started) duck(false)
  }
  deadline = setTimeout(blocked, 3500)
  try {
    if (!state.started && state.tape >= 0) firstPlay = true
    const attempt =
      state.started && (!state.long || state.at < state.long)
        ? player.resume()
        : player.play()
    void Promise.resolve(attempt).catch(blocked)
  } catch {
    blocked()
  }
}

function update(data: Update, startedEvent = false) {
  const buffering = !!data.isBuffering
  const playing =
    !buffering &&
    (data.isPaused === false || (data.isPaused === undefined && state.playing))
  // The first paused update describes the idle frame. It mustn't cancel a
  // queued play or make a preselected first track look like a paused song.
  if (!playing && !buffering && !state.started) return
  const id = trackId(data)
  const changed = !!id && state.track !== "spotify:track:" + id
  const newDuration =
    !!data.duration &&
    !!state.long &&
    Math.abs(data.duration - state.long) > 500
  const switched =
    startedEvent && state.started && state.playing && state.at > 0
  if (id || switched || newDuration || data.trackIndex !== undefined)
    firstPlay = false
  if (switched || changed || newDuration) lastIndex = undefined
  if (typeof data.trackIndex === "number" && Number.isInteger(data.trackIndex))
    lastIndex = data.trackIndex
  const song = data.track?.name || data.trackName
  const by = Array.isArray(data.track?.artists)
    ? data.track.artists
        .map((a) => a.name)
        .filter(Boolean)
        .join(", ")
    : data.artistName
  if (id) {
    if (song && by) known.set("spotify:track:" + id, { song, by, art: "" })
    identify(id)
    if (song && by && (!state.song || !state.by)) set({ song, by })
  } else if (song && by) {
    firstPlay = false
    if (song !== state.song || by !== state.by) {
      resetSong()
      set({ song, by })
    }
  } else if (state.tape >= 0 && (newDuration || switched)) {
    resetSong()
  }
  if (playing) {
    clearTimeout(deadline)
    pendingPlay = false
    duck(true, stop)
  } else if (buffering && state.ready && !state.waiting) {
    const id = generation
    clearTimeout(deadline)
    deadline = setTimeout(() => {
      if (id === generation && state.waiting) set({ waiting: false })
    }, 8000)
  }
  const long =
    data.duration && data.duration > 0
      ? data.duration
      : changed || switched
        ? 0
        : state.long
  const position = Math.max(
    0,
    data.position ?? (changed || switched ? 0 : state.at),
  )
  set({
    playing,
    started: state.started || playing,
    waiting: buffering,
    at: long ? Math.min(position, long) : position,
    long,
  })
  if (
    !id &&
    !song &&
    ((!state.track && !state.song) || data.trackIndex !== undefined)
  ) {
    const row = matchEntry()
    if (row) identify(row.id)
  }
}

function mount() {
  if (!host || !sdk || !state.uri || state.failed) return
  const id = generation
  const el = document.createElement("div")
  host.append(el)
  try {
    sdk.createController(
      el,
      { uri: state.uri, width: "100%", height: 352 },
      (c) => {
        if (id !== generation) {
          try {
            c.destroy()
          } catch {
            /* Already gone. */
          }
          return
        }
        player = c
        c.addListener("ready", () => {
          if (id !== generation || state.ready) return
          clearTimeout(deadline)
          set({ ready: true, waiting: pendingPlay })
          if (pendingPlay) requestPlay()
        })
        c.addListener("playback_started", ({ data }) => {
          if (id !== generation) return
          update({ ...data, isPaused: false, isBuffering: false }, true)
        })
        c.addListener("playback_update", ({ data }) => {
          if (id === generation) update(data)
        })
      },
    )
  } catch {
    if (id === generation) nativePlayer()
  }
}

function loadApi() {
  if (sdk || script) return
  const s = document.createElement("script")
  script = s
  window.onSpotifyIframeApiReady = (api) => {
    if (script !== s || sdk) return
    sdk = api
    mount()
  }
  s.src = "https://open.spotify.com/embed/iframe-api/v1"
  s.async = true
  s.onerror = () => {
    if (script !== s || sdk) return
    script = undefined
    s.remove()
    if (state.uri && !state.failed) nativePlayer()
  }
  document.body.append(s)
}

function prepare(autoplay: boolean) {
  pendingPlay = autoplay
  if (!host) return
  const id = generation
  deadline = setTimeout(() => {
    if (id !== generation || state.ready) return
    if (!sdk) {
      script?.remove()
      script = undefined
    }
    nativePlayer()
  }, 12000)
  if (sdk) mount()
  else loadApi()
}

export function plug(slot: HTMLElement) {
  if (host === slot) return
  const resume = state.playing || pendingPlay
  dispose()
  host = slot
  if (state.uri) {
    set({ ready: false, failed: false, playing: false, waiting: true })
    prepare(resume)
  } else loadApi()
}

export function put(
  uri: string,
  tape = -1,
  song = "",
  by = "",
  art = "",
  autoplay = true,
) {
  if (uri === state.uri && !state.failed) return toggle()
  dispose()
  if (autoplay) duck(true, stop)
  if (song) known.set(uri, { song, by, art })
  set({
    uri,
    tape,
    song,
    by,
    art,
    track: song ? uri : "",
    playing: false,
    waiting: true,
    started: false,
    ready: false,
    failed: false,
    at: 0,
    long: 0,
  })
  if (tape >= 0) void loadTape(uri, generation)
  if (autoplay) count("/jukebox/play")
  prepare(autoplay)
}
export function toggle(): void {
  if (!state.uri) return put(tapes[0].uri, 0)
  if (state.failed) return show(true)
  if (!state.ready) {
    pendingPlay = true
    return
  }
  if (state.playing) {
    const id = generation
    const failed = () => {
      if (id === generation && state.playing) nativePlayer()
    }
    try {
      void Promise.resolve(player?.pause()).catch(failed)
    } catch {
      failed()
    }
  } else if (!state.waiting) requestPlay()
}
export function stop() {
  dispose()
  set({
    ...blank,
    playing: false,
    waiting: false,
    started: false,
    ready: false,
    failed: false,
    uri: "",
    track: "",
    tape: 0,
    at: 0,
    long: 0,
  })
  duck(false)
}
export const seek = (q: number) => {
  if (!state.long || !state.ready || !player) return
  const at = Math.round((state.long * Math.max(0, Math.min(q, 1000))) / 1000)
  player.seek(Math.floor(at / 1000))
  set({ at })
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
