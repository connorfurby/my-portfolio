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
  queue: Queue | null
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
  queue: null,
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
// For these longer playlists the embed often reports only its playlist URI.
// Choose a concrete track before loading the player. Only the transport uses
// this URI; the cassette, artwork and outbound link still use the playlist.
type Queue = {
  rows: Entry[]
  index: number
  next: number | null
  loading: boolean
  error: boolean
}
const initialTracks: Record<string, Entry[]> = {
  "spotify:playlist:4moPgBwt9bJWz3UgFhJTd3": [
    {
      id: "2bSF5Qs8IQE9RRaZIef7mO",
      song: "High (feat. Danny Brown)",
      by: "Freddie Gibbs, Madlib, Danny Brown",
      ms: 177640,
    },
    {
      id: "40jxatV29fk82SAziDsPqN",
      song: "Rose Golden",
      by: "Kid Cudi, WILLOW",
      ms: 277813,
    },
    {
      id: "15hJmqqEtASVXl6sM7i4UF",
      song: "trademark usa",
      by: "Baby Keem",
      ms: 270670,
    },
    {
      id: "7GeTsDIc5ykNB6lORO6Cee",
      song: "Circo Loco",
      by: "Drake, 21 Savage",
      ms: 236795,
    },
  ],
  "spotify:playlist:48LiOY4hhigjbcIFvzOsPd": [
    {
      id: "0GAyuCo975IHGxxiLKDufB",
      song: "l e t . g o . m y . h a n d (with Bas & 6LACK)",
      by: "J. Cole, Bas, 6LACK",
      ms: 266291,
    },
    {
      id: "2w9htZtkcbR48NCWzXjfvb",
      song: "Fight the Feeling",
      by: "Mac Miller, Kendrick Lamar, Iman Omari",
      ms: 301769,
    },
    {
      id: "4cYmKI4OiHA3unLbUuPhUl",
      song: "Online",
      by: "Domo Genesis",
      ms: 275520,
    },
    {
      id: "0M5pEUmRD3b4nP31L88IdL",
      song: "Why Worry",
      by: "Isaiah Rashad",
      ms: 150561,
    },
  ],
  "spotify:playlist:1mVVns1bUDQBd14TnNOu1I": [
    {
      id: "15hJmqqEtASVXl6sM7i4UF",
      song: "trademark usa",
      by: "Baby Keem",
      ms: 270670,
    },
    {
      id: "7GeTsDIc5ykNB6lORO6Cee",
      song: "Circo Loco",
      by: "Drake, 21 Savage",
      ms: 236795,
    },
    {
      id: "32UFpdMU175RexrHuUl88j",
      song: "All That",
      by: "Mac Miller, Bun B",
      ms: 196420,
    },
    {
      id: "2tUL6dZf1mywCj5WvCPZw6",
      song: "No Friends In The Industry",
      by: "Drake",
      ms: 204346,
    },
  ],
}
type Page = { rows: Entry[]; next: number | null }
const pages = new Map<string, { until: number; task: Promise<Page> }>()
function page(uri: string, offset: number) {
  const url =
    "/api/spotify/playlist?id=" +
    uri.slice("spotify:playlist:".length) +
    "&offset=" +
    offset
  const hit = pages.get(url)
  if (hit && hit.until > Date.now()) return hit.task
  const task = (async () => {
    const ctl = new AbortController()
    const timeout = setTimeout(() => ctl.abort(), 7000)
    try {
      const response = await fetch(url, { signal: ctl.signal })
      if (!response.ok) throw new Error("Playlist unavailable")
      const body = (await response.json()) as {
        tracks: (Entry | null)[]
        next?: number | null
      }
      const rows = body.tracks.filter(
        (row): row is Entry =>
          !!row && /^[a-zA-Z0-9]{22}$/.test(row.id) && !!row.song && !!row.by,
      )
      const next = body.next === offset + 50 ? body.next : null
      if (!rows.length && !next) throw new Error("No playable tracks")
      return { rows, next }
    } finally {
      clearTimeout(timeout)
    }
  })()
  pages.set(url, { task, until: Date.now() + 900000 })
  void task.catch(() => {
    if (pages.get(url)?.task === task) pages.delete(url)
  })
  return task
}
export function warmTape(uri: string) {
  if (initialTracks[uri]) void page(uri, 0).catch(() => {})
}
let selection = 0
function selectedSource() {
  return state.queue ? state.track : state.uri
}
function cue(queue: Queue, autoplay = true) {
  const row = queue.rows[queue.index]
  if (!row) return
  dispose()
  if (autoplay) duck(true, stop)
  set({
    queue,
    track: "spotify:track:" + row.id,
    song: row.song,
    by: row.by,
    art: "",
    playing: false,
    waiting: true,
    started: false,
    ready: false,
    failed: false,
    at: 0,
    long: 0,
  })
  prepare(autoplay)
}

async function openQueue(uri: string, token: number, autoplay: boolean) {
  let first: Page
  let error = false
  try {
    first = await page(uri, 0)
    while (!first.rows.length && first.next !== null && token === selection)
      first = await page(uri, first.next)
  } catch {
    // Verified Spotify entries keep a tape playable through a catalog outage.
    first = { rows: initialTracks[uri], next: 0 }
    error = true
  }
  if (token !== selection || uri !== state.uri) return
  cue({ ...first, index: 0, loading: false, error }, autoplay || pendingPlay)
}

export async function moreSongs() {
  const q = state.queue
  if (!q || q.loading || q.next === null) return
  const token = selection,
    offset = q.next
  set({ queue: { ...q, loading: true, error: false } })
  try {
    const result = await page(state.uri, offset)
    if (token !== selection || !state.queue) return
    const current = state.queue
    if (offset === 0) {
      // A successful retry can replace the starter list. Keep the playing song.
      const active = current.rows[current.index]
      const index = result.rows.findIndex((row) => row.id === active.id)
      set({
        queue: {
          ...result,
          rows: index < 0 ? [active, ...result.rows] : result.rows,
          index: Math.max(index, 0),
          loading: false,
          error: false,
        },
      })
    } else
      set({
        queue: {
          ...current,
          rows: [...current.rows, ...result.rows],
          next: result.next,
          loading: false,
        },
      })
  } catch {
    if (token === selection && state.queue)
      set({ queue: { ...state.queue, loading: false, error: true } })
  }
}
export function chooseSong(index: number) {
  const q = state.queue
  if (!q || !q.rows[index]) return
  if (q.index === index && !state.failed) return toggle()
  cue({ ...q, index })
  if (q.rows.length - index <= 4 && q.next !== null && !q.error)
    void moreSongs()
}
export function retrySong() {
  if (state.queue) cue(state.queue)
  else
    put(
      state.uri,
      state.tape,
      state.tape < 0 ? state.song : "",
      state.by,
      state.art,
    )
}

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
  if (!host || !state.uri || (initialTracks[state.uri] && !state.queue)) return
  dispose()
  const frame = document.createElement("iframe")
  frame.src =
    "https://open.spotify.com/embed/" +
    selectedSource().slice(8).replace(":", "/") +
    "?utm_source=generator"
  frame.title = "Spotify player"
  frame.allow =
    "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  frame.width = "100%"
  frame.height = state.queue ? "152" : "352"
  host.append(frame)
  set({
    failed: true,
    ready: false,
    waiting: false,
    playing: false,
    started: false,
    at: 0,
    long: 0,
    ...(state.tape >= 0 && !state.queue ? { track: "", ...blank } : {}),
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

// A single-song embed may omit track information entirely. It can only
// update the transport, never the selected title, artist or cassette.
function updateSong(data: Update, playing: boolean, buffering: boolean) {
  const q = state.queue
  if (!q) return
  const long = data.duration && data.duration > 0 ? data.duration : state.long
  const at = Math.max(0, data.position ?? state.at)
  const finished =
    state.started &&
    !buffering &&
    data.isPaused === true &&
    long > 0 &&
    (at >= long - 100 || (at === 0 && state.at >= long - 1000))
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
  set({
    playing,
    started: state.started || playing,
    waiting: buffering,
    at: long ? Math.min(long, at) : at,
    long,
  })
  if (finished && q.rows[q.index + 1]) chooseSong(q.index + 1)
}

function update(data: Update, startedEvent = false) {
  const buffering = !!data.isBuffering
  const playing =
    !buffering &&
    (data.isPaused === false || (data.isPaused === undefined && state.playing))
  // The first paused update describes the idle frame. It mustn't cancel a
  // queued play or make a preselected first track look like a paused song.
  if (!playing && !buffering && !state.started) return
  if (state.queue) return updateSong(data, playing, buffering)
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
  if (
    !host ||
    !sdk ||
    !state.uri ||
    state.failed ||
    (initialTracks[state.uri] && !state.queue)
  )
    return
  const id = generation
  const el = document.createElement("div")
  host.append(el)
  try {
    sdk.createController(
      el,
      { uri: selectedSource(), width: "100%", height: state.queue ? 152 : 352 },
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
    if (
      state.uri &&
      !state.failed &&
      (!initialTracks[state.uri] || state.queue)
    )
      nativePlayer()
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
  if (initialTracks[state.uri] && !state.queue) {
    loadApi()
    return
  }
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
  const token = ++selection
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
    queue: null,
    playing: false,
    waiting: true,
    started: false,
    ready: false,
    failed: false,
    at: 0,
    long: 0,
  })
  if (autoplay) count("/jukebox/play")
  if (initialTracks[uri]) {
    void openQueue(uri, token, autoplay)
    return
  }
  if (tape >= 0) void loadTape(uri, generation)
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
  selection++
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
    queue: null,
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
