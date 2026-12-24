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

let player: Controller | null = null,
  called = false,
  current = ""
// The embed says which song is on but not its name, so that is looked up.
const known = new Map<string, { song: string; by: string; art: string }>()
async function name(uri: string) {
  current = uri
  const had = known.get(uri)
  if (had) return set(had)
  const mine = state.live?.topTracks.find((t) => uri.endsWith(t.id))
  if (mine) {
    const found = {
      song: mine.title,
      by: mine.artist,
      art: mine.imageUrl ?? "",
    }
    known.set(uri, found)
    return set(found)
  }
  try {
    const [, kind, key] = uri.split(":"),
      r = await fetch(
        "https://open.spotify.com/oembed?url=" +
          encodeURIComponent(`https://open.spotify.com/${kind}/${key}`),
      )
    if (!r.ok) return
    const got = (await r.json()) as {
        title?: string
        thumbnail_url?: string
      },
      found = { song: got.title ?? "", by: "", art: got.thumbnail_url ?? "" }
    known.set(uri, found)
    if (current === uri) set(found)
  } catch {}
}
export function plug(slot: HTMLElement) {
  if (called) return
  called = true
  const el = document.createElement("div")
  slot.append(el)
  window.onSpotifyIframeApiReady = (api) =>
    api.createController(
      el,
      { uri: state.uri || tapes[0].uri, width: "100%", height: 152 },
      (c) => {
        player = c
        c.addListener("ready", () => set({ ready: true, failed: false }))
        c.addListener("playback_started", ({ data }) => {
          if (data.playingURI && state.uri) void name(data.playingURI)
        })
        c.addListener("playback_update", ({ data }) => {
          const playing = !data.isPaused && !data.isBuffering
          if (state.uri && data.playingURI && data.playingURI !== current)
            void name(data.playingURI)
          // Off for good while a tape is in, not just between songs.
          if (playing) duck(true, stop)
          set({
            ready: true,
            playing,
            waiting: !!data.isBuffering,
            at: data.position ?? state.at,
            long: data.duration || state.long,
          })
        })
      },
    )
  const s = document.createElement("script")
  s.src = "https://open.spotify.com/embed/iframe-api/v1"
  s.async = true
  // Blocked, or no connection.
  s.onerror = () => set({ failed: true })
  document.body.append(s)
  setTimeout(() => !state.ready && !player && set({ failed: true }), 12_000)
}
export function put(uri: string, tape = -1, song = "", by = "", art = "") {
  const fresh = uri !== state.uri
  set({
    uri,
    tape,
    song: song || (tape >= 0 ? tapes[tape].name : ""),
    by,
    art,
    waiting: true,
    ...(fresh ? { at: 0, long: 0 } : {}),
  })
  current = ""
  duck(true, stop)
  count("/jukebox/play")
  if (!player) return
  if (fresh) player.loadUri(uri)
  player.play()
  // If the browser wouldn't start it by itself, Spotify's own button will.
  setTimeout(
    () => state.waiting && !state.playing && set({ waiting: false }),
    5000,
  )
}
export function toggle() {
  if (!state.uri) return put(tapes[0].uri, 0)
  if (state.playing) player?.pause()
  else player?.resume()
}
// Takes the tape out, and the city gets its music back.
export function stop() {
  player?.pause()
  set({ playing: false, waiting: false, uri: "", song: "", by: "", art: "" })
  duck(false)
}
export const seek = (q: number) => {
  if (state.long) player?.seek((state.long * q) / 1000)
}
export const next = (by: number) => {
  const i = (Math.max(0, state.tape) + by + tapes.length) % tapes.length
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
