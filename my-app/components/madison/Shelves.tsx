"use client"
import { useMemo, useState } from "react"
import {
  orders,
  putList,
  readTapes,
  setOrder,
  tapes,
  type Deck,
  type Entry,
  type Kept,
} from "./deck"
import { ArrowUpRight, Pause, Play, Shuffle, Speaker, X } from "./icons"
import { Tile } from "./Jukebox"

// What stands on the jukebox's shelves besides the tapes: mixes made out of
// them, charts, posters, and a way to find one song among all of them.
const named = {
  shuffle: "Shuffle",
  order: "Top to bottom",
  reverse: "Bottom to top",
  artist: "By artist",
}
export const long = (ms: number) => {
  const m = Math.round(ms / 60000)
  return m < 60 ? m + " min" : `${Math.floor(m / 60)} h ${m % 60} m`
}
const link = (id: string) => "https://open.spotify.com/track/" + id
const isOn = (d: Deck, id: string) => d.track === "spotify:track:" + id

export function OrderRow({ d }: { d: Deck }) {
  return (
    <div className="orderRow" role="group" aria-label="Play order">
      {orders.map((o) => (
        <button
          key={o}
          aria-pressed={d.order === o}
          onClick={() => setOrder(o)}
        >
          {o === "shuffle" && <Shuffle size={16} />}
          {named[o]}
        </button>
      ))}
    </div>
  )
}
// One row of a list of songs. The whole list is what plays.
export function Songs({
  d,
  list,
  name,
  note,
  start = 25,
}: {
  d: Deck
  list: Kept[] | Entry[]
  name: string
  note?: (s: Kept) => string
  start?: number
}) {
  const [shown, more] = useState(start)
  return (
    <>
      <ol className="songShelf">
        {list.slice(0, shown).map((s, i) => {
          const on = isOn(d, s.id)
          return (
            <li key={s.id} data-on={on}>
              <button
                aria-label={`${on && d.playing ? "Pause" : "Play"} ${s.song} by ${s.by}`}
                onClick={() => putList(list, i, name)}
              >
                <Tile src={s.art ?? ""} n={i} />
                <span>
                  <b>{s.song}</b>
                  {s.by}
                  {note && <small>{note(s as Kept)}</small>}
                </span>
                <em>{on && d.playing ? <Speaker size={18} /> : i + 1}</em>
              </button>
            </li>
          )
        })}
      </ol>
      {list.length > shown && (
        <button className="jukeReload" onClick={() => more(shown + 50)}>
          Show more ({list.length - shown} left)
        </button>
      )}
    </>
  )
}

type Mix = {
  name: string
  line: string
  tones: [string, string, string]
  pick: (all: Kept[]) => Kept[]
}
const deal = (all: Kept[], n: number) => {
  const left = all.slice(),
    out: Kept[] = []
  while (left.length && out.length < n)
    out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0])
  return out
}
const mixes: Mix[] = [
  {
    name: "The whole shelf",
    line: "Every tape at once",
    tones: ["#ffcf6a", "#fff6ec", "#4a2c34"],
    pick: (all) => all,
  },
  {
    name: "Repeat offenders",
    line: "On two tapes or more",
    tones: ["#c5203a", "#ffe8b1", "#4a0c1c"],
    pick: (all) => all.filter((s) => s.tapes.length > 1),
  },
  {
    name: "Between classes",
    line: "Under two and a half minutes",
    tones: ["#2f9a6a", "#d8ffd0", "#0f3a30"],
    pick: (all) => all.filter((s) => s.ms > 60000 && s.ms < 150000),
  },
  {
    name: "The long way round",
    line: "Five minutes and up",
    tones: ["#3a4fa8", "#cfe0ff", "#141c4c"],
    pick: (all) => all.filter((s) => s.ms >= 300000),
  },
  {
    name: "Dealer’s choice",
    line: "Twenty at random, new every time",
    tones: ["#8a4fc0", "#ffe0ff", "#32104c"],
    pick: (all) => deal(all, 20),
  },
]
export function Mixes({ d, after }: { d: Deck; after: () => void }) {
  if (!d.songs) return null
  return (
    <>
      <h3 className="shelfName">Mixed from all nine</h3>
      <ul className="tapeShelf mixShelf">
        {mixes.map((m) => {
          const on = d.tape < 0 && !!d.uri && d.name === m.name,
            some = m.pick(d.songs!)
          if (some.length < 3) return null
          return (
            <li
              key={m.name}
              data-on={on}
              data-spin={on && d.playing}
              style={
                {
                  "--a": m.tones[0],
                  "--b": m.tones[1],
                  "--c": m.tones[2],
                } as React.CSSProperties
              }
            >
              <button
                className="tape"
                aria-label={"Play " + m.name + ", " + m.line}
                aria-pressed={on}
                onClick={() => {
                  putList(some, Math.floor(Math.random() * some.length), m.name)
                  after()
                }}
              >
                <b>{m.name}</b>
                <span className="reels" aria-hidden>
                  <i />
                  <i />
                </span>
                <span className="tapeNumber" aria-hidden>
                  MIX
                </span>
                <span className="tapeIcon" aria-hidden>
                  {on && d.playing ? <Pause size={13} /> : <Play size={13} />}
                </span>
              </button>
              <p className="tapeLine">
                {m.line}. {some.length} songs
              </p>
            </li>
          )
        })}
      </ul>
    </>
  )
}
// How many songs a tape has and how long it runs, once that is known.
export function useLengths(d: Deck) {
  return useMemo(
    () =>
      tapes.map((_, i) => {
        const mine = d.songs?.filter((s) => s.tapes.indexOf(i) >= 0)
        return mine?.length
          ? `${mine.length} songs, ${long(mine.reduce((n, s) => n + s.ms, 0))}`
          : ""
      }),
    [d.songs],
  )
}
export function Finder({
  d,
  text,
  type,
}: {
  d: Deck
  text: string
  type: (s: string) => void
}) {
  const words = text.trim().toLowerCase().split(/\s+/),
    hits =
      text.trim().length > 1
        ? (d.songs ?? []).filter((s) => {
            const all = (s.song + " " + s.by).toLowerCase()
            return words.every((w) => all.includes(w))
          })
        : null
  return (
    <>
      <div className="jukeFind">
        <input
          type="search"
          value={text}
          onChange={(e) => type(e.target.value)}
          placeholder={
            d.songs
              ? `Find a song or an artist in ${d.songs.length}`
              : d.lost
                ? "Search is out of order"
                : "Reading the tapes…"
          }
          disabled={!d.songs}
          aria-label="Find a song or an artist on the tapes"
        />
        {text && (
          <button aria-label="Clear" onClick={() => type("")}>
            <X size={16} />
          </button>
        )}
      </div>
      {hits &&
        (hits.length ? (
          <Songs
            key={text}
            d={d}
            list={hits}
            name={"“" + text.trim() + "”"}
            note={where}
          />
        ) : (
          <p className="jukeLive">Nothing on the tapes matches that.</p>
        ))}
    </>
  )
}
const where = (s: Kept) => "On " + s.tapes.map((t) => tapes[t]?.name).join(", ")

const Waiting = ({ d }: { d: Deck }) => (
  <p className="jukeLive" role="status">
    {d.lost ? "The tapes couldn’t be read. " : "Reading all nine tapes…"}
    {d.lost && (
      <button className="jukeAgain" onClick={() => void readTapes()}>
        Try again
      </button>
    )}
  </p>
)
export function TopSongs({ d }: { d: Deck }) {
  const mine = d.live?.topTracks ?? [],
    [side, turn] = useState<"now" | "tapes">("now"),
    now = mine.length > 0 && side === "now",
    best = useMemo(
      () =>
        (d.songs ?? [])
          .map((s, i) => ({ s, i }))
          .filter(({ s }) => s.tapes.length > 1)
          .sort((a, b) => b.s.tapes.length - a.s.tapes.length || a.i - b.i)
          .slice(0, 100)
          .map(({ s }) => s),
      [d.songs],
    ),
    play = d.live?.playback
  return (
    <>
      {play?.title && (
        <p className="jukeLive" data-on={play.state === "playing"}>
          {play.state === "playing"
            ? "I’m listening right now: "
            : "Last thing I played: "}
          <b>{play.title}</b>
          {play.artist && " by " + play.artist}
        </p>
      )}
      {mine.length > 0 && (
        <div className="orderRow" role="group" aria-label="Which songs">
          <button aria-pressed={now} onClick={() => turn("now")}>
            My last month
          </button>
          <button aria-pressed={!now} onClick={() => turn("tapes")}>
            Most taped
          </button>
        </div>
      )}
      {now ? (
        <Songs
          d={d}
          name="Top songs"
          list={mine.map((t) => ({
            id: t.id,
            song: t.title,
            by: t.artist,
            ms: t.durationMs ?? 0,
            art: t.imageUrl ?? "",
          }))}
        />
      ) : best.length ? (
        <>
          <p className="shelfNote">
            The songs I’ve put on the most playlists. Pick one and the rest
            follow.
          </p>
          <Songs d={d} name="Top songs" list={best} note={where} />
        </>
      ) : (
        <Waiting d={d} />
      )}
    </>
  )
}
export function Posters({ d, after }: { d: Deck; after: () => void }) {
  const acts = useMemo(() => {
    const by = new Map<string, { songs: Kept[]; seen: number }>()
    d.songs?.forEach((s) =>
      s.acts.forEach((a) => {
        const had = by.get(a)
        if (had) {
          had.songs.push(s)
          had.seen += s.tapes.length
        } else by.set(a, { songs: [s], seen: s.tapes.length })
      }),
    )
    return Array.from(by, ([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.seen - a.seen)
      .slice(0, 20)
  }, [d.songs])
  if (!acts.length) return <Waiting d={d} />
  const pics = new Map(
    (d.live?.topArtists ?? []).map((a) => [a.name, a.imageUrl ?? ""]),
  )
  // Not the same record sleeve on two posters.
  const used: string[] = []
  return (
    <>
      <p className="shelfNote">
        Who is on the tapes the most. A poster plays everything of theirs.
      </p>
      <ul className="postShelf">
        {acts.map((a, i) => {
          const own = a.songs.find(
              (s) => s.acts[0] === a.name && s.art && used.indexOf(s.art) < 0,
            ),
            src = pics.get(a.name) || own?.art || a.songs[0].art || "",
            on = d.tape < 0 && !!d.uri && d.name === a.name
          used.push(src)
          return (
            <li key={a.name} data-on={on}>
              <button
                aria-label={`${on && d.playing ? "Pause" : "Play"} ${a.name}, ${a.songs.length} songs`}
                onClick={() => {
                  if (on) after()
                  else {
                    putList(
                      a.songs,
                      Math.floor(Math.random() * a.songs.length),
                      a.name,
                    )
                    after()
                  }
                }}
              >
                <Tile src={src} n={i} size={56} />
                <small>{i ? "No. " + (i + 1) : "Headliner"}</small>
                <b>{a.name}</b>
                <span>
                  {on && d.playing ? <Speaker size={14} /> : <Play size={13} />}
                  {a.songs.length} {a.songs.length === 1 ? "song" : "songs"}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
export const SongLink = ({ d }: { d: Deck }) =>
  d.track ? (
    <a href={link(d.track.slice(14))} target="_blank" rel="noreferrer">
      This song <ArrowUpRight size={13} />
    </a>
  ) : null
