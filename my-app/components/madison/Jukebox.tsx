"use client"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { count } from "./count"
import {
  artwork,
  beat,
  catchUp,
  chooseSong,
  moreSongs,
  retrySong,
  warmTape,
  deck,
  hear,
  next,
  nativePlayer,
  plug,
  put,
  seek,
  show,
  sway,
  tapes,
  toggle,
  type Deck,
  stop,
} from "./deck"
import { flight, type Track } from "./flight"
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Speaker,
  X,
} from "./icons"
import { setTheme } from "./themes"
import { yard } from "./yard"

// Every tick redraws, so anything reading the deck reads it from here.
function useDeck() {
  return useSyncExternalStore(hear, deck, deck)
}
const time = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")
}
// Pictures by address, loaded once. They come from Spotify's own picture host,
// which lets other sites read them.
const prints = new Map<string, HTMLImageElement>()
function print(src: string) {
  if (!src) return null
  let img = prints.get(src)
  if (!img) {
    img = new Image()
    img.crossOrigin = "anonymous"
    img.src = src
    prints.set(src, img)
  }
  return img.complete && img.naturalWidth ? img : null
}
type Pen = CanvasRenderingContext2D
const dab = (
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  ink: string,
) => {
  c.fillStyle = ink
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
const disc = (c: Pen, x: number, y: number, r: number, ink: string) => {
  for (let j = -Math.floor(r); j <= r; j++) {
    const w = Math.round(Math.sqrt(Math.max(0, r * r + 0.6 - j * j)))
    if (w) dab(c, x - w, y + j, w * 2, 1, ink)
  }
}
// A small picture for each playlist, for when there is no album cover: a sun
// over the lake, a lamp left on, a runner on the path.
function scene(c: Pen, x: number, y: number, s: number, tape: number) {
  const k = s / 24,
    at = (u: number, v: number, w: number, h: number, ink: string) =>
      dab(c, x + u * k, y + v * k, w * k, h * k, ink)
  if (tape === 1) {
    at(0, 0, 24, 24, "#1b1642")
    for (const [u, v] of [
      [3, 3],
      [8, 6],
      [19, 4],
      [15, 2],
      [21, 9],
    ])
      at(u, v, 1, 1, "#fff0c8")
    at(0, 18, 24, 6, "#4a2c4c")
    at(5, 11, 7, 7, "#6c5aa8")
    at(6, 12, 5, 5, "#a8e8ff")
    at(17, 8, 1, 10, "#d8d0ec")
    at(14, 7, 6, 3, "#ffcf6a")
    at(13, 10, 8, 1, "#ffe8a0")
  } else if (tape === 2) {
    at(0, 0, 24, 24, "#ff9a6a")
    at(0, 9, 24, 6, "#2f8060")
    at(0, 15, 24, 9, "#e8c49a")
    at(12, 5, 3, 3, "#6e443a")
    at(10, 8, 5, 5, "#1f8a72")
    at(7, 9, 3, 1, "#6e443a")
    at(15, 10, 3, 1, "#6e443a")
    at(13, 13, 2, 4, "#282242")
    at(15, 16, 3, 1, "#fff")
    at(9, 13, 2, 3, "#282242")
    at(6, 15, 3, 1, "#fff")
    at(1, 19, 4, 1, "#fff6ec")
    at(10, 21, 5, 1, "#fff6ec")
  } else {
    at(0, 0, 24, 24, "#ff8a5c")
    at(0, 4, 24, 4, "#ffb36a")
    at(8, 5, 8, 8, "#fff0b8")
    at(7, 7, 10, 4, "#fff0b8")
    at(0, 13, 24, 11, "#2f7aa8")
    at(8, 14, 8, 1, "#ffe0a0")
    at(9, 17, 6, 1, "#ffe0a0")
    at(4, 10, 1, 6, "#4a2c34")
    at(1, 12, 3, 3, "#fff6ec")
    at(2, 16, 5, 1, "#c5203a")
  }
}
function cover(c: Pen, x: number, y: number, s: number, d: Deck, art: string) {
  const img = print(art)
  if (img) {
    // Squeezed small, then blown up, so it comes out in blocks.
    c.imageSmoothingEnabled = true
    c.drawImage(img, x, y, s, s)
  } else scene(c, x, y, s, Math.max(0, d.tape))
}
// The machine: two speakers, a deck with turning reels, and a row of lights.
const BW = 208,
  BH = 108
const pad = (n: number) => String(n).padStart(2, "0")
const status = (d: Deck) =>
  d.failed
    ? "Spotify player"
    : d.waiting
      ? d.started
        ? "Buffering"
        : "Loading"
      : d.playing
        ? "Now playing"
        : d.started
          ? "Paused"
          : d.uri
            ? "Ready to play"
            : "Select a tape"
const title = (d: Deck) =>
  d.song ||
  (!d.uri
    ? "Pick a playlist"
    : d.failed
      ? "Use Spotify’s controls"
      : d.waiting
        ? "Loading track…"
        : d.started
          ? d.track
            ? "Loading song…"
            : (tapes[d.tape]?.name ?? "Spotify")
          : "Press play below")

function boombox(c: Pen, d: Deck, t: number) {
  const tape = tapes[Math.max(0, d.tape)],
    per = beat() / 60,
    hit = d.playing ? Math.pow(1 - ((t * per) % 1), 2.2) : 0,
    half = d.playing ? Math.pow(1 - ((t * per * 2) % 1), 3) : 0
  c.clearRect(0, 0, BW, BH)
  // Handle and aerial.
  dab(c, 44, 2, 120, 4, "#8f88a0")
  dab(c, 44, 2, 5, 14, "#8f88a0")
  dab(c, 159, 2, 5, 14, "#8f88a0")
  dab(c, 44, 2, 120, 1, "#d7cfe6")
  for (let i = 0; i < 26; i++)
    dab(c, 180 + i * 0.7, 14 - i * 0.55, 2, 1, "#cfc8de")
  // Body.
  dab(c, 2, 14, 204, 92, "#0c0a1c")
  dab(c, 4, 14, 200, 88, tape.tones[2])
  dab(c, 4, 14, 200, 3, tape.tones[0])
  dab(c, 4, 96, 200, 6, "#00000055")
  dab(c, 4, 28, 200, 2, "#ffffff26")
  // Lights along the top that chase the beat.
  for (let i = 0; i < 24; i++) {
    const on = d.playing && (Math.floor(t * per * 4) + i) % 6 < 2
    dab(
      c,
      13 + i * 7.7,
      20,
      5,
      4,
      on ? ["#ff6d8a", "#ffc53a", "#7addd6"][i % 3] : "#0000004a",
    )
  }
  for (const x of [38, 170]) {
    disc(c, x, 64, 31, "#0c0a1c")
    disc(c, x, 64, 29, "#8f88a0")
    disc(c, x, 64, 27, "#1c1834")
    disc(c, x, 64, 22 + hit * 2.4, "#2f2850")
    for (let a = 0; a < 24; a++)
      dab(
        c,
        x + Math.cos((a / 24) * 6.283) * (18 + hit * 2.4),
        64 + Math.sin((a / 24) * 6.283) * (18 + hit * 2.4),
        1,
        1,
        "#5a5088",
      )
    disc(c, x, 64, 12 + hit * 2.8, tape.tones[0])
    disc(c, x, 64, 9 + hit * 2.4, tape.tones[2])
    disc(c, x - 2, 61, 3 + hit, "#ffffff44")
    // A tweeter in the corner.
    disc(c, x + (x < 100 ? 24 : -24), 38, 6, "#0c0a1c")
    disc(c, x + (x < 100 ? 24 : -24), 38, 3 + half * 1.4, "#cfc8de")
  }
  // The deck.
  dab(c, 72, 32, 64, 42, "#0c0a1c")
  dab(c, 74, 34, 60, 38, "#2b2546")
  dab(c, 77, 37, 54, 32, tape.tones[0])
  dab(c, 77, 37, 54, 2, "#ffffff50")
  dab(c, 80, 41, 48, 14, tape.tones[1])
  dab(c, 80, 45, 48, 1, tape.tones[0])
  dab(c, 80, 49, 48, 1, tape.tones[0])
  c.fillStyle = "#1a1433"
  c.font = "8px " + face()
  c.textBaseline = "alphabetic"
  c.fillText(d.tape < 0 ? "SINGLE" : "TAPE " + pad(d.tape + 1), 82, 48)
  dab(c, 90, 52, 28, 12, "#1a1433")
  const played = d.long ? d.at / d.long : 0
  ;[
    [96, 5.4 - played * 2.2],
    [112, 3.2 + played * 2.2],
  ].forEach(([x, r]) => {
    disc(c, x, 58, r, "#6e443a")
    disc(c, x, 58, 3, "#fff6ec")
    const a = d.playing ? t * 3 : 0
    for (let i = 0; i < 3; i++)
      dab(
        c,
        x + Math.cos(a + i * 2.094) * 2,
        58 + Math.sin(a + i * 2.094) * 2,
        1,
        1,
        "#1a1433",
      )
  })
  // Levels. Spotify keeps the sound itself to itself, so these keep time
  // instead of measuring anything.
  dab(c, 72, 77, 64, 16, "#0c0a1c")
  for (let i = 0; i < 15; i++) {
    const v = d.playing
        ? 0.24 +
          0.5 * hit * (i % 3 ? 0.7 : 1) +
          0.32 * Math.abs(Math.sin(t * (2.3 + (i % 5) * 0.7) + i * 1.9)) +
          0.14 * half
        : 0.07,
      h = Math.min(6, Math.round(v * 6))
    for (let j = 0; j < h; j++)
      dab(
        c,
        75 + i * 4,
        90 - j * 2,
        3,
        1,
        j > 4 ? "#ff6d8a" : j > 2 ? "#ffc53a" : "#7addd6",
      )
  }
}
let named = ""
const face = () =>
  (named ||=
    getComputedStyle(document.documentElement).getPropertyValue(
      "--font-pixel",
    ) || "monospace")

// What the one on Library Mall says. Someone else's song waits behind it.
function facade(d: Deck, t: number) {
  const sheet = yard.juke
  if (!sheet) return
  const c = sheet.getContext("2d")!,
    mine = d.live?.playback,
    on = !!d.uri,
    head = on
      ? status(d).toUpperCase()
      : mine?.state === "playing"
        ? "CONNOR IS PLAYING"
        : mine?.title
          ? "CONNOR LAST PLAYED"
          : "JUKEBOX",
    titleText = on ? title(d) : (mine?.title ?? "Press play"),
    under = on
      ? d.by || tapes[d.tape]?.name || "Spotify"
      : (mine?.artist ?? tapes.length + " tapes inside"),
    art = on ? artwork(d) : (mine?.imageUrl ?? "")
  dab(c, 0, 0, 128, 96, "#141032")
  dab(c, 0, 0, 128, 15, "#ffc53a")
  c.font = (head.length > 12 ? "10px " : "13px ") + face()
  c.fillStyle = "#1a1433"
  c.textBaseline = "alphabetic"
  c.textAlign = "center"
  c.fillText(head, 64, 11, 122)
  c.textAlign = "left"
  cover(c, 6, 21, 44, d, art)
  c.strokeStyle = "#7addd6"
  c.lineWidth = 2
  c.strokeRect(5, 20, 46, 46)
  for (let i = 0; i < 8; i++) {
    const h = d.playing
      ? 5 + Math.abs(Math.sin(t * (2 + (i % 4)) + i * 2)) * 34
      : 4
    dab(c, 58 + i * 8.4, 66 - h, 6, h, ["#ff6d8a", "#ffc53a", "#7addd6"][i % 3])
  }
  const run = (text: string, y: number, size: number, ink: string) => {
    c.font = size + "px " + face()
    c.fillStyle = ink
    const wide = c.measureText(text).width
    c.fillText(
      text,
      wide < 118 ? 6 : 6 - ((t * 22) % (wide + 40)) + (wide < 118 ? 0 : 20),
      y,
    )
  }
  run(titleText, 80, 14, "#fff4e0")
  run(under, 92, 11, "#cbbfe4")
  yard.spin()
}
// A square picture in blocks.
function Tile({
  src,
  n = 0,
  size = 28,
}: {
  src: string
  n?: number
  size?: number
}) {
  const at = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let left = 40,
      timer = 0
    const draw = () => {
      const c = at.current?.getContext("2d")
      if (!c) return
      const img = print(src)
      if (img) c.drawImage(img, 0, 0, size, size)
      else {
        scene(c, 0, 0, size, n % 3)
        if (src && left--) timer = window.setTimeout(draw, 250)
      }
    }
    draw()
    return () => clearTimeout(timer)
  }, [src, n, size])
  return <canvas ref={at} width={size} height={size} aria-hidden />
}

export default function Jukebox() {
  const d = useDeck()
  // Once it has been brought out it stays, or closing it would stop the music.
  return d.used ? <Machine d={d} /> : <Idle />
}
// Nobody has touched it, but the one on the mall still shows what I'm playing.
function Idle() {
  useFacade()
  return null
}
function useFacade() {
  useEffect(() => {
    let last = 0,
      asked = false
    const track: Track = (engine) => {
      if (!engine) return
      const d = deck()
      engine.groove(d.dance ? beat() : 0)
      if (!yard.juke) return
      if (!asked) {
        asked = true
        void catchUp()
      }
      const t = performance.now() / 1000
      if (t - last < (d.playing ? 0.12 : 0.4)) return
      last = t
      facade(d, t)
    }
    flight.tracks.add(track)
    return () => void flight.tracks.delete(track)
  }, [])
}
function Machine({ d }: { d: Deck }) {
  const box = useRef<HTMLDialogElement>(null),
    slot = useRef<HTMLDivElement>(null),
    art = useRef<HTMLCanvasElement>(null),
    [shelf, turn] = useState(0),
    [scrub, drag] = useState<number | null>(null),
    seeking = useRef(false),
    rack = useRef<HTMLDivElement>(null)
  useFacade()
  useEffect(() => {
    if (slot.current) plug(slot.current)
    count("/jukebox")
  }, [])
  useEffect(() => {
    const el = box.current!
    el.inert = !d.open
    if (d.open && !el.open) {
      el.showModal()
      el.focus()
    } else if (!d.open && el.open) el.close()
    if (!d.open) return
    void catchUp()
    const timer = setInterval(() => void catchUp(), 30_000)
    return () => clearInterval(timer)
  }, [d.open])
  useEffect(() => {
    let frame = 0,
      last = 0
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
      draw = (now: number) => {
        frame = requestAnimationFrame(draw)
        if (now - last < 33) return
        last = now
        const s = deck(),
          t = calm ? 0 : now / 1000
        if (s.open) {
          const c = art.current?.getContext("2d")
          if (c) boombox(c, s, t)
        }
      }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])
  useEffect(() => {
    if (slot.current) slot.current.inert = shelf !== 1
    if (rack.current) rack.current.scrollTop = 0
    if (box.current) box.current.scrollTop = 0
  }, [shelf, d.uri])
  useEffect(() => {
    if (!d.uri && shelf === 1) turn(0)
  }, [d.uri, shelf])
  useEffect(() => {
    seeking.current = false
    drag(null)
  }, [d.track, d.uri, d.open])
  const openPlayer = () => {
    turn(1)
    if (!deck().uri) put(tapes[0].uri, 0, "", "", "", false)
  }
  const play = () => {
    if (!d.started || d.failed) turn(1)
    if (d.failed && shelf === 1) {
      retrySong()
      return
    }
    toggle()
  }
  const tape = tapes[Math.max(0, d.tape)],
    source = d.uri || tape.uri,
    origin = d.tape < 0 && d.uri ? "Top songs" : tape.name,
    spotify = "https://open.spotify.com/" + source.slice(8).replace(":", "/"),
    progress = d.long ? Math.min(100, (d.at / d.long) * 100) : 0,
    slider = scrub ?? Math.round(progress * 10),
    cursor = scrub === null ? d.at : (slider / 1000) * d.long,
    mine = d.live?.playback,
    songs = d.live?.topTracks ?? [],
    acts = d.live?.topArtists ?? [],
    go = (detail: string) => {
      show(false)
      // After the dialog has let go of the page.
      setTimeout(
        () => dispatchEvent(new CustomEvent("explore", { detail })),
        40,
      )
    }
  return (
    <>
      <dialog
        ref={box}
        tabIndex={-1}
        className="eggBook makeBox jukeBox"
        aria-label="Jukebox"
        onClose={(e) => {
          if (!e.currentTarget.open) show(false)
        }}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return
          const bounds = e.currentTarget.getBoundingClientRect()
          if (
            e.clientX < bounds.left ||
            e.clientX > bounds.right ||
            e.clientY < bounds.top ||
            e.clientY > bounds.bottom
          )
            show(false)
        }}
      >
        <header>
          <h2>Jukebox</h2>
          <span className="jukeCount">{pad(tapes.length)} tapes</span>
          <button aria-label="Close" onClick={() => show(false)}>
            <X size={20} />
          </button>
        </header>
        <div className="jukeTop" data-playing={d.playing}>
          <canvas
            ref={art}
            width={BW}
            height={BH}
            className="boombox"
            aria-hidden
          />
          <div className="jukeNow">
            <Tile src={artwork(d)} n={Math.max(0, d.tape)} size={24} />
            <p role="status" aria-atomic="true">
              <span className="deckStatus">{status(d)}</span>
              <b>{title(d)}</b>
              {d.by && <span className="deckArtist">{d.by}</span>}
              <span className="deckOrigin">
                {d.uri
                  ? d.tape < 0
                    ? origin
                    : "Tape " + pad(d.tape + 1) + " · " + origin
                  : "Press play or choose a tape"}
              </span>
            </p>
          </div>
          <div className="jukeTransport">
            <div className="jukeMeter">
              <time>{time(cursor)}</time>
              <input
                type="range"
                min={0}
                max={1000}
                value={slider}
                style={{ "--played": slider / 10 + "%" } as React.CSSProperties}
                disabled={!d.long}
                aria-label="Position in the song"
                aria-valuetext={time(cursor) + " of " + time(d.long)}
                onPointerDown={(e) => {
                  seeking.current = true
                  e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerUp={(e) => {
                  if (seeking.current) seek(e.currentTarget.valueAsNumber)
                  seeking.current = false
                  drag(null)
                }}
                onLostPointerCapture={() => {
                  seeking.current = false
                  drag(null)
                }}
                onChange={(e) => {
                  if (seeking.current) drag(e.currentTarget.valueAsNumber)
                  else seek(e.currentTarget.valueAsNumber)
                }}
              />
              <time>{time(d.long)}</time>
            </div>
            <div className="jukeKeys">
              <button
                aria-label="Previous tape"
                title="Previous playlist"
                onClick={() => {
                  turn(1)
                  next(-1)
                }}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="main"
                disabled={d.waiting}
                aria-label={
                  d.failed
                    ? shelf === 1
                      ? "Retry Spotify connection"
                      : "Show Spotify player"
                    : d.playing
                      ? "Pause"
                      : "Play"
                }
                onClick={play}
              >
                {d.playing ? <Pause size={18} /> : <Play size={18} />}
                {d.failed
                  ? shelf === 1
                    ? "Retry"
                    : "Player"
                  : d.waiting
                    ? "Wait"
                    : d.playing
                      ? "Pause"
                      : "Play"}
              </button>
              <button
                aria-label="Next tape"
                title="Next playlist"
                onClick={() => {
                  turn(1)
                  next(1)
                }}
              >
                <ChevronRight size={18} />
              </button>
              {d.uri && (
                <button
                  className="eject"
                  aria-label="Eject and restore city audio"
                  onClick={stop}
                >
                  Eject
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="jukeTabs" role="group" aria-label="Shelves">
          {["Tapes", "Spotify", "Top songs", "Posters"].map((name, i) => (
            <button
              key={name}
              aria-pressed={shelf === i}
              onClick={() => (i === 1 ? openPlayer() : turn(i))}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="jukeRack" ref={rack}>
          <div
            className="jukeNative"
            data-hidden={shelf !== 1}
            aria-hidden={shelf !== 1}
          >
            <div className="jukeSlot" data-single={!!d.queue} ref={slot} />
            <p className="makeNote">
              {d.failed
                ? "Use Spotify’s controls here. If the player is blocked, open the playlist in Spotify."
                : d.waiting
                  ? "Connecting to Spotify…"
                  : !d.started
                    ? "If playback doesn’t start, press play inside Spotify."
                    : d.queue
                      ? "Choose a track below or switch playlists under Tapes."
                      : "Choose a song in Spotify or switch playlists under Tapes."}
            </p>
            {d.ready && !d.started && !d.waiting && (
              <button
                type="button"
                className="jukeReload"
                onClick={nativePlayer}
              >
                Reload with Spotify’s standard player
              </button>
            )}
            {shelf === 1 && d.queue && <SongList d={d} queue={d.queue} />}
          </div>
          {shelf === 0 && (
            <ul className="tapeShelf">
              {tapes.map((t, i) => {
                const selected = d.uri === t.uri
                const spinning = selected && d.playing
                return (
                  <li
                    key={t.uri}
                    data-on={selected}
                    data-spin={spinning}
                    style={
                      {
                        "--a": t.tones[0],
                        "--b": t.tones[1],
                        "--c": t.tones[2],
                      } as React.CSSProperties
                    }
                  >
                    <button
                      className="tape"
                      onPointerEnter={() => warmTape(t.uri)}
                      onFocus={() => warmTape(t.uri)}
                      aria-label={
                        (d.failed ? "Select " : spinning ? "Pause " : "Play ") +
                        t.name
                      }
                      aria-pressed={selected}
                      title={t.line}
                      onClick={() => {
                        if (!spinning) turn(1)
                        if (!selected || !d.failed) put(t.uri, i)
                      }}
                    >
                      <b data-long={t.name.length > 22}>{t.name}</b>
                      <span className="reels" aria-hidden>
                        <i />
                        <i />
                      </span>
                      <span className="tapeNumber" aria-hidden>
                        {pad(i + 1)}
                      </span>
                      <span className="tapeIcon" aria-hidden>
                        {spinning ? <Pause size={13} /> : <Play size={13} />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {shelf === 2 &&
            (songs.length ? (
              <>
                {mine?.title && (
                  <p className="jukeLive" data-on={mine.state === "playing"}>
                    {mine.state === "playing"
                      ? "I’m listening right now: "
                      : "Last thing I played: "}
                    <b>{mine.title}</b>
                    {mine.artist && " by " + mine.artist}
                  </p>
                )}
                <ol className="songShelf">
                  {songs.slice(0, 10).map((s, i) => (
                    <li
                      key={s.id}
                      data-on={d.track === "spotify:track:" + s.id}
                    >
                      <button
                        aria-label={`${d.playing && d.uri === "spotify:track:" + s.id ? "Pause" : "Play"} ${s.title} by ${s.artist}`}
                        onClick={() => {
                          turn(1)
                          put(
                            "spotify:track:" + s.id,
                            -1,
                            s.title,
                            s.artist,
                            s.imageUrl ?? "",
                          )
                        }}
                      >
                        <Tile src={s.imageUrl ?? ""} n={i} />
                        <span>
                          <b>{s.title}</b>
                          {s.artist}
                        </span>
                        <em>
                          {d.playing && d.track === "spotify:track:" + s.id ? (
                            <Speaker size={18} />
                          ) : (
                            i + 1
                          )}
                        </em>
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <Empty what="songs" live={d.live} />
            ))}
          {shelf === 3 &&
            (acts.length ? (
              <ul className="postShelf">
                {acts.slice(0, 10).map((a, i) => (
                  <li key={a.id}>
                    <a
                      href={a.url ?? "https://open.spotify.com"}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Tile src={a.imageUrl ?? ""} n={i} size={44} />
                      <b>{a.name}</b>
                      <span>
                        {i === 0 ? "Headliner this month" : `Number ${i + 1}`}
                        <ArrowUpRight size={14} />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty what="artists" live={d.live} />
            ))}
        </div>
        <div className="deckFoot">
          <label className="jukeSway">
            <input
              type="checkbox"
              checked={d.dance}
              onChange={(e) => sway(e.target.checked)}
            />
            Let the city dance
          </label>
          <a href={spotify} target="_blank" rel="noreferrer">
            Open in Spotify <ArrowUpRight size={13} />
          </a>
        </div>
        {shelf === 1 && d.uri && d.tape >= 0 && (
          <div className="tapeScene">
            <button onClick={() => setTheme(tape.scene[0])}>
              {tape.scene[1]}
            </button>
            <button onClick={() => go(tape.place[0])}>{tape.place[1]}</button>
          </div>
        )}
      </dialog>
      {d.uri && !d.open && (
        <div
          className="jukeMini"
          data-queue={!!d.queue}
          style={{ "--played": progress + "%" } as React.CSSProperties}
          role="group"
          aria-label="Jukebox"
        >
          <button
            className="jukeFace"
            aria-label={["Open the jukebox", status(d), title(d), d.by, origin]
              .filter(Boolean)
              .join(". ")}
            title={[status(d), title(d), d.by, origin]
              .filter(Boolean)
              .join(" · ")}
            onClick={() => {
              turn(1)
              show(true)
            }}
          >
            <Tile src={artwork(d)} n={Math.max(0, d.tape)} size={24} />
            <span aria-live="polite" aria-atomic="true">
              <small className="miniState">{status(d)}</small>
              <b>{title(d)}</b>
              <small>
                {d.by || (d.started && !d.song ? "Spotify" : origin)}
              </small>
            </span>
          </button>
          <button
            disabled={d.waiting}
            aria-label={
              d.failed ? "Show Spotify player" : d.playing ? "Pause" : "Play"
            }
            onClick={() => {
              if (!d.started || d.failed) {
                turn(1)
                show(true)
              }
              toggle()
            }}
          >
            {d.playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button aria-label="Take the tape out" onClick={stop}>
            <X size={16} />
          </button>
        </div>
      )}
    </>
  )
}
function SongList({
  d,
  queue: q,
}: {
  d: Deck
  queue: NonNullable<Deck["queue"]>
}) {
  return (
    <section className="tapeSongs" aria-label="Playlist tracks">
      <div className="songControls">
        <button disabled={!q.index} onClick={() => chooseSong(q.index - 1)}>
          {" "}
          <ChevronLeft size={13} /> Previous song
        </button>
        <span>Track {q.index + 1}</span>
        <button
          disabled={q.index + 1 >= q.rows.length}
          onClick={() => chooseSong(q.index + 1)}
        >
          Next song <ChevronRight size={13} />
        </button>
      </div>
      <ol>
        {q.rows.map((row, index) => {
          const active = q.index === index
          return (
            <li key={row.id + "-" + index}>
              <button
                aria-current={active ? "true" : undefined}
                onClick={(e) => {
                  const panel = e.currentTarget.closest(".jukeRack")
                  if (panel) panel.scrollTop = 0
                  chooseSong(index)
                }}
                aria-label={
                  (active && d.playing ? "Pause " : "Play ") +
                  row.song +
                  " by " +
                  row.by
                }
              >
                <span>
                  {active && d.playing ? <Speaker size={16} /> : pad(index + 1)}
                </span>
                <span>
                  <b>{row.song}</b>
                  <small>{row.by}</small>
                </span>
                {active && d.playing ? <Pause size={14} /> : <Play size={14} />}
              </button>
            </li>
          )
        })}
      </ol>
      {q.next !== null && (
        <button
          className="jukeReload"
          disabled={q.loading}
          onClick={() => void moreSongs()}
        >
          {q.loading
            ? "Loading songs…"
            : q.error
              ? "Retry loading the full playlist"
              : "Load more songs"}
        </button>
      )}
    </section>
  )
}

const Empty = ({ what, live }: { what: string; live: Deck["live"] }) => (
  <p className="jukeLive">
    {live
      ? `Spotify isn’t sharing my top ${what} right now. The tapes still work.`
      : "Asking Spotify…"}
  </p>
)
