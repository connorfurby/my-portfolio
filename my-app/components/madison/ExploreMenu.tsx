"use client"
import { gameOf, games, letter, markOf, reached, report } from "./ladder"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { kinds, pois, type Kind } from "./atlas"
import { read } from "./best"
import { fleet } from "./fleet"
import { courses, rides } from "./rides"
import { Check, Shuffle, X } from "./icons"
import { caught, today } from "./hunt"
import { headline, live } from "./live"
import { pastimes } from "./pastimes"
import { most, tally, trophies, type Sheet } from "./records"
import { town } from "./town"
import type { CraftId } from "./vessel"
import { EVENT, mine } from "./wardrobe"
import Mirror from "./Mirror"
import { doneOf, todays } from "./purse"
import { unlocked } from "./tuning"
import { Balance, Curd, Level, usePurse } from "./Wallet"
import { gear, Mark } from "./kitbag"
import { current, setTheme, themes } from "./themes"

// The front desk: everything there is to do here, with a picture of each, how
// far somebody has got, and a way to be set down anywhere in town.
type Item = {
  id: string
  name: string
  line: string
  // What to open: a mode, a mode and a detail, or a page.
  go?: string
  href?: string
  // What its picture is called, when that isn't its own name.
  shot?: string
}
type Shelf = { name: string; short?: string; items: Item[] }
// Things to do on the water and in the air, by what they are rather than by what
// they are done on. What to do them on is chosen once they are open.
const craft = (id: CraftId, name: string, line = fleet[id].line): Item => ({
    id: "craft:" + id,
    name,
    line,
    go: "craft:" + id,
    shot: "c-" + id,
  }),
  out = (id: string, name: string, line: string): Item => ({
    id: "out:" + id,
    name,
    line,
    go: "roam:out-" + id,
    shot: "o-" + id,
  }),
  // Sets you down at the door of somewhere you can walk into.
  door = (id: string, name: string, line: string): Item => ({
    id: "door:" + id,
    name,
    line,
    go: "roam:at-" + id,
    shot: "d-" + id,
  })
// Everything there is to play, by where it happens.
const play: Shelf[] = [
  {
    name: "Start here",
    items: [
      {
        id: "roam",
        name: "Free roam",
        line: "Walk the whole city. Two hundred doors open.",
        go: "roam",
      },
      {
        id: "ride",
        name: "Go for a ride",
        line: `${rides.length} bikes, cars, boats and more. Bring one out anywhere.`,
        go: "drive:",
        shot: "v-racer",
      },
      {
        id: "day",
        name: "A day at UW",
        line: "A short story. My real work is the plot.",
        go: "roam:day",
      },
      {
        id: "curds",
        name: "Curd run",
        line: "Hot cheese curds, eighty seconds, tips in cash.",
        go: "drive:curds",
      },
      {
        id: "bucky",
        name: "Find Bucky",
        line: "He hides somewhere new every day.",
        go: "roam:bucky",
      },
    ],
  },
  {
    name: "With a blaster",
    short: "Blasters",
    items: [
      {
        id: "defend",
        name: "Hold the line",
        line: "Invaders want a landmark. Fifteen blasters say no.",
        go: "defend:story",
      },
      {
        id: "tag-teams",
        name: "Team tag",
        line: "Five a side, first to thirty. They shoot back.",
        go: "tag:teams",
      },
      {
        id: "tag-flags",
        name: "Two flags",
        line: "Take theirs home before they take yours.",
        go: "tag:flags",
      },
      {
        id: "tag-free",
        name: "Everybody for themselves",
        line: "Eight people, one winner, no friends.",
        go: "tag:free",
      },
      {
        id: "tag-range",
        name: "Target range",
        line: "75 seconds. Aim for the gold, spare Bucky.",
        go: "tag:range",
      },
      {
        id: "rush",
        name: "Zap rush",
        line: "150 seconds, and streaks multiply everything.",
        go: "defend:rush",
      },
      {
        id: "show",
        name: "Show and tell",
        line: "All fifteen blasters, one after another.",
        go: "defend:show",
      },
      {
        id: "zone",
        name: "Musical rings",
        line: "Stay in a ring that won’t stay put.",
        go: "defend:zone",
      },
      {
        id: "lone",
        name: "One life",
        line: "Nothing to defend but yourself.",
        go: "defend:lone",
      },
      {
        id: "bosses",
        name: "Boss parade",
        line: "One, then two, then all three at once.",
        go: "defend:bosses",
      },
      {
        id: "fight",
        name: "Snowball fight",
        line: "Five a side on Bascom Hill. First to fifteen.",
        go: "fight",
      },
    ],
  },
  {
    name: "On the lake",
    short: "Lake",
    items: [
      {
        id: "lake",
        name: "The open lake",
        line: "Swim anywhere, dive under or fish. Nobody’s keeping time.",
        go: "drive:swim",
        shot: "c-scuba",
      },
      craft("jetski", "Buoy run", "Jet ski gates, ramps and a lot of spray"),
      craft("wake", "Wakeboarding"),
      craft("ski", "Slalom skiing"),
      craft("surf", "Wakesurfing"),
      craft("scuba", "Treasure dive"),
      craft("angle", "Fishing"),
      craft("sail", "Sailing race"),
      craft("windsurf", "Windsurfing"),
      craft("kayak", "Wildlife paddle"),
    ],
  },
  {
    name: "In the air",
    short: "Air",
    items: [
      craft("plane", "Rings and air mail", "Eighteen rings, or fourteen sacks"),
      craft("jet", "Rooftop run"),
      {
        id: "dive",
        name: "Skydive",
        line: "Fourteen rings between the plane and Bascom Hill.",
        go: "dive",
      },
    ],
  },
  {
    name: "On the road",
    short: "Road",
    items: [
      {
        id: "stunt",
        name: "Trick show",
        line: "Wheelies, flips and six ramps. Ninety seconds.",
        go: "drive:stunt",
        shot: "v-bike",
      },
      craft("train", "The Last Train"),
    ],
  },
  {
    name: "Race day",
    short: "Races",
    items: courses.map((c) => ({
      id: "race:" + c.id,
      name: c.name,
      line: c.line + ".",
      go: "drive:" + c.id,
      shot: "r-" + c.id,
    })),
  },
  {
    name: "Out in the city",
    short: "On foot",
    items: [
      out("geese", "Goose patrol", "Eight geese, one lawn, and no plan."),
      out("papers", "Blown away", "Somebody’s homework is all over the mall."),
      out("lunch", "Lunch rush", "Run lunches while they’re hot."),
      out("photos", "Photo walk", "Eight famous views, 24 stars."),
      out("sprint", "Hill sprint", "The bottom of Bascom to Abe."),
      out("discs", "Disc golf", "Three holes down the hill, and back up."),
    ],
  },
  {
    name: "Sports",
    items: Object.values(pastimes)
      .filter((p) => !p.tucked)
      .map((p) => out(p.id, p.name, p.line)),
  },
  {
    name: "Games night at 237 Langdon",
    short: "Tables",
    items: Object.values(pastimes)
      .filter((p) => p.tucked)
      .map((p) => out(p.id, p.name, p.line)),
  },
]
// Rooms worth walking into, with a picture of each.
const insides: Item[] = [
  door("in-nick", "The Nick", "Eight courts and a pool behind glass."),
  door("in-collegelibrary", "College Library", "A lake in every window."),
  door("in-chamberlin", "Physics museum", "You may touch everything."),
  door("in-gordon", "Gordon Avenue Market", "Twelve stations. One tray."),
  door("in-chemistry", "Chemistry", "The table of elements, wall sized."),
  door("in-vilas", "Cinematheque", "Free movies, up in Vilas Hall."),
  door("in-birge", "Greenhouses", "Desert to jungle in thirty steps."),
  door("in-law", "Law Library", "Read under a mural from 1942."),
  door("in-centers", "Engineering Centers", "Circuits set in the floor."),
  door("in-nancy", "Design gallery", "Quilts, chairs and good light."),
  door("commons", "Monona Terrace", "Wright’s arches, and the other lake."),
  door("bar-mickies", "Mickies Dairy Bar", "Red stools since 1946."),
  door("bar-leopolds", "Leopold’s", "Books on one side, bar on the other."),
  door("bar-great-dane", "The Great Dane", "A brewpub in an 1850s hotel."),
  door("bar-used-bicycles", "Used bicycles", "And a very tall one."),
]
const shelves: Shelf[] = [
  {
    name: "Work",
    items: [
      {
        id: "ask",
        name: "Ask Madison",
        line: "Ask about me. It answers and walks you there.",
        go: "ask",
      },
      {
        id: "job",
        name: "I’m hiring",
        line: "Paste a job. Get a tour of only what fits it.",
        go: "ask:job",
      },
      {
        id: "tour",
        name: "60-second tour",
        line: "It drives. You get the highlights.",
        go: "tour",
      },
      {
        id: "built",
        name: "How I built Madison",
        line: "Maps, shaders and the tricks that keep it fast.",
        href: "/built",
      },
    ],
  },
  {
    name: "See",
    items: [
      {
        id: "time",
        name: "Time machine",
        line: "Wind Madison back to 1848 and watch it grow.",
        go: "time",
      },
      {
        id: "scope",
        name: "Observatory",
        line: "Point the telescope at tonight’s real sky.",
        go: "scope",
      },
      {
        id: "xray",
        name: "X-ray",
        line: "Peel the city back to wires, pieces and maps.",
        go: "xray",
      },
      {
        id: "photo",
        name: "Photo mode",
        line: "Fly a camera, change the lens, film six seconds.",
        go: "photo",
      },
      {
        id: "passport",
        name: "Passport",
        line: "One thing hides in every scene.",
        go: "passport",
      },
    ],
  },
  {
    name: "Make",
    items: [
      {
        id: "card",
        name: "Send a postcard",
        line: "A picture of this spot, with a link back to it.",
        go: "card",
      },
      {
        id: "mural",
        name: "Paint the wall",
        line: "One mural on Library Mall, painted by everyone.",
        go: "mural",
      },
      {
        id: "birds",
        name: "Flamingo guestbook",
        line: "Plant one on Bascom Hill with a note.",
        go: "flamingos",
      },
      {
        id: "bell",
        name: "Play the Carillon",
        line: "Write a tune for the bell tower and send it.",
        go: "carillon",
      },
      {
        id: "juke",
        name: "Jukebox",
        line: "My real Spotify playlists, on tape. The city dances along.",
        go: "juke",
      },
      {
        id: "radio",
        name: "Campus radio",
        line: "Six stations, static in between, and a few buttons.",
        go: "radio",
      },
      {
        id: "build",
        name: "Build a town",
        line: "Be the mayor of a raft on Lake Mendota, or just build.",
        go: "build",
      },
    ],
  },
]
// The places with a picture of their own.
const famous = [
  "rotunda",
  "orpheum",
  "kohl",
  "fountain",
  "redgym",
  "liberty",
  "abe",
  "rooftop",
  "morgridge",
  "randall",
  "garden",
  "swenson",
  "dome",
]
// Three different things to put at the front every day.
const picks = [
  ["roam", "out:bat", "race:state"],
  ["tag-teams", "out:geese", "craft:jetski"],
  ["out:drill", "stunt", "scope"],
  ["craft:train", "rush", "out:discs"],
  ["dive", "out:jump", "bucky"],
  ["out:lanes", "race:karts", "tag-flags"],
  ["day", "craft:jet", "out:photos"],
]
const scenery =
  "fall winter gameday aurora lanterns mars sunken storm fireworks blackout".split(
    " ",
  )
const nth = ["", "1st", "2nd", "3rd", "4th", "5th"],
  clock = (t: number) =>
    Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0")
// How somebody has done at a thing, in a few words.
const score = (id: string, t: Sheet): string => {
  const [kind, which] = id.split(":")
  if (which) {
    if (kind === "race") {
      const l = t.laps.find((l) => l.id === which)
      return l?.time
        ? `${clock(l.time)}${l.place ? ", " + nth[l.place] : ""}`
        : ""
    }
    const best = read(
      "madison-best-" +
        { craft: "craft-", out: "out-", game: "" }[kind] +
        which,
    )
    return best ? `Best ${best.toLocaleString("en-US")}` : ""
  }
  switch (id) {
    case "ride":
      return `${rides.filter(unlocked).length} of ${rides.length} yours`
    case "stunt": {
      const best = read("madison-best-stunts")
      return best ? `Best ${best.toLocaleString("en-US")}` : ""
    }
    case "roam":
      return t.doors ? `${t.doors} of ${most.doors} doors` : ""
    case "day":
      return t.errands
        ? `${Math.min(t.errands, most.errands)} of ${most.errands} errands`
        : ""
    case "curds":
      return t.curds ? `Best night $${t.curds}` : ""
    case "dive":
      return t.dive ? `Best ${t.dive.toLocaleString("en-US")}` : ""
    case "defend":
      return t.defend
        ? `${t.held} of 7 held, best ${t.defend} ${t.defend === 1 ? "wave" : "waves"}`
        : ""
    case "fight":
      return t.snow ? `${t.snow} ${t.snow === 1 ? "win" : "wins"}` : ""
    case "passport":
      return `${t.stamps} of ${most.stamps} stamps`
    case "bucky":
      return caught()
        ? "Found today"
        : t.bucky
          ? `Found ${t.bucky} ${t.bucky === 1 ? "time" : "times"}`
          : ""
  }
  return ""
}
const Shot = ({ id }: { id: string }) => (
  <Image
    src={"/imgs/explore/" + id + ".webp"}
    width={416}
    height={234}
    unoptimized
    loading="lazy"
    alt=""
  />
)
// The game a card is graded as, if it is one.
const gradedAs = (id: string): string | null => {
  const [kind, which] = id.split(":"),
    v =
      kind === "craft"
        ? games.find((g) => g.id.startsWith("craft-" + which))?.id
        : kind === "race"
          ? "race-" + which
          : kind === "out"
            ? which
            : id === "stunt"
              ? "stunts"
              : id
  return v && gameOf(v) ? v : null
}
// Nine by nine, for the keys along the bottom of a phone.
const signs: [string, string][] = [
  ["Play", "M1 2h7v1h1v4H7V6H2v1H0V3h1zM2 4h1v1H2zM6 4h1v1H6z"],
  ["See", "M2 2h5v1h1v1h1v1H8v1H7v1H2V6H1V5H0V4h1V3h1zM4 4v1h1V4z"],
  ["Make", "M6 0h2v1h1v2H8v1H7v1H6v1H5v1H4v1H0V5h1V4h1V3h1V2h1V1h2z"],
  ["Work", "M3 1h3v1h3v6H0V2h3zM1 4v1h7V4z"],
  ["Places", "M3 0h3v1h1v1h1v3H7v1H6v1H5v2H4V7H3V6H2V5H1V2h1V1h1zM4 3v1h1V3z"],
  ["You", "M3 0h3v4H3zM1 5h7v4H1z"],
]
const tabs = signs.map(([name]) => name)
// What was opened last, so it is one tap away next time.
const RECENT = "madison-recent",
  recall = (): string[] => {
    try {
      const v = JSON.parse(localStorage.getItem(RECENT) ?? "[]")
      return Array.isArray(v) ? v : []
    } catch {
      return []
    }
  }
let last = 0
export default function ExploreMenu({
  can,
  sky,
  start,
  turnSky,
  close,
}: {
  can: boolean
  sky: boolean
  start: (what: string) => void
  turnSky: () => void
  close: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLDivElement>(null)
  const [tab, turn] = useState(last),
    [sheet] = useState(tally),
    [look, dress] = useState(mine),
    [word, type] = useState(""),
    [seen] = useState(recall),
    [here, mark] = useState(0),
    [sceneOn, light] = useState(() => current.theme.id as string),
    p = usePurse()
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    const redo = () => dress(mine())
    addEventListener(EVENT, redo)
    return () => removeEventListener(EVENT, redo)
  }, [])
  const pick = (i: number) => {
    last = i
    turn(i)
    type("")
    mark(0)
    page.current?.scrollTo({ top: 0 })
  }
  const everything = useMemo(
      () => [...[...play, ...shelves].flatMap((s) => s.items), ...insides],
      [],
    ),
    prizes = useMemo(() => trophies(sheet), [sheet]),
    have = prizes.filter((p) => p.now >= p.goal).length,
    all = useMemo(() => pois().filter((p) => p.kind !== "bike"), []),
    hit = word.trim().toLowerCase(),
    is = (p: { name: string; line: string }) =>
      (p.name + " " + p.line).toLowerCase().includes(hit),
    found = hit ? everything.filter(is) : [],
    listed = hit ? all.filter(is) : all,
    news = headline(live.now?.game),
    out = live.fleet.length,
    others = town.others.length,
    note = today(),
    report_ = useMemo(report, []),
    [kind, only] = useState<Kind | "all">("all"),
    open = (it: Item) => {
      try {
        localStorage.setItem(
          RECENT,
          JSON.stringify(
            [it.id, ...seen.filter((v) => v !== it.id)].slice(0, 6),
          ),
        )
      } catch {}
      if (it.go) start(it.go)
    },
    surprise = () => {
      const fun = everything.filter(
        (i) => i.go && !/^(ask|job|tour)$/.test(i.id),
      )
      open(fun[Math.floor(Math.random() * fun.length)])
    },
    again = seen
      .map((id) => everything.find((i) => i.id === id))
      .filter((v): v is Item => !!v),
    shelf = shelves.find((s) => s.name === tabs[tab])
  const front = (
    again.length
      ? picks[Math.floor(Date.now() / 864e5) % picks.length]
      : ["roam", "ride", "tour"]
  )
    .map((id) => everything.find((i) => i.id === id))
    .filter((v): v is Item => !!v)
  // What they do, which level is open and how they rate at it.
  const badge = (it: Item) => {
    const id = gradedAs(it.id),
      m = id ? markOf(id) : null
    return id && m?.n ? (
      <u className="deskGrade">
        <b>{letter(m.r)}</b> Level {reached(id)}
      </u>
    ) : null
  }
  const card = (it: Item) => {
    const off =
        !can && !/^(game:.*|mural|radio|juke|ask|job|built)$/.test(it.id),
      got = score(it.id, sheet),
      inside = (
        <>
          <Shot id={it.shot ?? it.id} />
          {badge(it)}
          <b>{it.name}</b>
          <span>{it.line}</span>
          {got && <em>{got}</em>}
        </>
      )
    return (
      <div key={it.id} className="deskCard">
        {it.href ? (
          <a href={it.href}>{inside}</a>
        ) : (
          <button disabled={off} onClick={() => open(it)}>
            {inside}
          </button>
        )}
      </div>
    )
  }
  const rows = [
    ...(again.length > 1
      ? [{ name: "Jump back in", short: "Recent", items: again }]
      : []),
    ...play,
  ]
  const placeRows = (list: typeof all) =>
    (Object.keys(kinds) as Kind[]).map((k) => {
      const row = list.filter((p) => p.kind === k)
      return (
        row.length > 0 && (
          <section key={k} className="deskRow">
            <h3>
              <i style={{ background: kinds[k].ink }} aria-hidden />
              {kinds[k].name}
            </h3>
            <div>
              {row.map((p) => (
                <button
                  key={p.id}
                  disabled={!can}
                  title={p.line}
                  onClick={() => start("roam:at-" + p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </section>
        )
      )
    })
  return (
    <dialog
      className="eggBook deskBox"
      ref={box}
      tabIndex={-1}
      aria-label="Explore Madison"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) box.current?.close()
      }}
    >
      <header className="deskTop">
        <button
          className="deskYou"
          onClick={() => start("wear")}
          aria-label="Change your outfit"
        >
          <Mirror look={look} wide={72} high={84} zoom={1.02} />
        </button>
        <h2>
          Explore
          <small>
            {can
              ? `${have} of ${prizes.length} trophies`
              : "Turn animation on to walk, drive or fly."}
          </small>
        </h2>
        <Balance />
        <label className="deskFind">
          <span className="gone">Search</span>
          <input
            type="search"
            value={word}
            enterKeyHint="search"
            placeholder="Search"
            onChange={(e) => {
              type(e.target.value)
              page.current?.scrollTo({ top: 0 })
            }}
          />
        </label>
        <button className="deskDice" disabled={!can} onClick={surprise}>
          <Shuffle size={18} /> <span>Surprise me</span>
        </button>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="deskGear" role="group" aria-label="Your things">
        {gear.map((g) => (
          <button
            key={g.id}
            disabled={!can && g.id === "map"}
            onClick={() => {
              if (g.id === "map") box.current?.close()
              start(g.id)
            }}
          >
            <Mark id={g.id} size={18} />
            {g.name}
          </button>
        ))}
        <button onClick={() => start("pack:how")}>
          <Mark id="how" size={18} />
          Controls
        </button>
      </div>
      <div className="deskTabs" role="tablist" aria-label="Kinds of things">
        {signs.map(([name, path], i) => (
          <button
            key={name}
            role="tab"
            id={"desk-" + i}
            aria-controls="desk-page"
            aria-selected={tab === i && !hit}
            tabIndex={tab === i ? 0 : -1}
            onClick={() => pick(i)}
            onKeyDown={(e) => {
              const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
              if (!by) return
              const to = (i + by + tabs.length) % tabs.length
              pick(to)
              document.getElementById("desk-" + to)?.focus()
            }}
          >
            <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
              <path d={path} fillRule="evenodd" />
            </svg>
            {name}
          </button>
        ))}
      </div>
      <div
        className="deskPage"
        role="tabpanel"
        id="desk-page"
        aria-labelledby={"desk-" + tab}
        ref={page}
        key={tab}
        onScroll={(e) => {
          // Keeps the row of names in step with whatever is on the screen.
          if (tabs[tab] !== "Play" || hit) return
          const el = e.currentTarget,
            top = el.getBoundingClientRect().top + 90
          let now = 0
          el.querySelectorAll("[data-shelf]").forEach((s, i) => {
            if (s.getBoundingClientRect().top < top) now = i
          })
          if (now !== here) mark(now)
        }}
      >
        {hit ? (
          <>
            {found.length > 0 && (
              <div className="deskGrid found">{found.map(card)}</div>
            )}
            {placeRows(listed)}
            {!found.length && !listed.length && (
              <p className="deskNone">
                Nothing by that name. Try a street, a boat or a building.
              </p>
            )}
          </>
        ) : (
          <>
            {tabs[tab] === "Play" && (
              <>
                <nav className="deskJump" aria-label="Jump to">
                  {rows.map((s, i) => (
                    <button
                      key={s.name}
                      data-here={here === i}
                      ref={(el) => {
                        if (el && here === i && el.parentElement)
                          el.parentElement.scrollTo({
                            left: el.offsetLeft - 60,
                            behavior: "smooth",
                          })
                      }}
                      onClick={() => {
                        const el = page.current,
                          to = el?.querySelectorAll("[data-shelf]")[i]
                        if (!el || !to) return
                        el.scrollBy({
                          top:
                            to.getBoundingClientRect().top -
                            el.getBoundingClientRect().top -
                            58,
                          behavior: "smooth",
                        })
                      }}
                    >
                      {s.short ?? s.name}
                    </button>
                  ))}
                </nav>
                <section className="deskPicks">
                  <h3>
                    {again.length
                      ? "Today’s picks"
                      : "New here? Start with these"}
                  </h3>
                  <div>
                    {front.map((it) => (
                      <button
                        key={it.id}
                        disabled={!can}
                        onClick={() => open(it)}
                      >
                        <Shot id={it.shot ?? it.id} />
                        <span>
                          <b>{it.name}</b>
                          {it.line}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
                <button className="deskCredit" onClick={() => start("grades")}>
                  <em>{report_.taken ? report_.gpa.toFixed(2) : "–"}</em>
                  <span>
                    <b>Report card</b>
                    {report_.taken
                      ? `${report_.taken} of ${games.length} games graded, ${report_.stars} stars`
                      : `${games.length} games, ten levels each. See how good you are`}
                  </span>
                </button>
                {can && (
                  <button
                    className="deskNote"
                    disabled={caught()}
                    onClick={() => start("roam:bucky")}
                  >
                    <b>
                      {caught()
                        ? `You found Bucky at ${note.near}`
                        : "Bucky left a note today"}
                    </b>
                    <span>
                      {caught()
                        ? "He moves again at midnight."
                        : `“${note.hint}”`}
                    </span>
                  </button>
                )}
                <section className="deskScenes">
                  <h3>
                    Play in another season <small>{themes.length} scenes</small>
                  </h3>
                  <div>
                    {scenery.map((id) => {
                      const t = themes.find((t) => t.id === id)
                      return (
                        t && (
                          <button
                            key={id}
                            aria-pressed={sceneOn === id}
                            onClick={() => {
                              setTheme(id)
                              light(id)
                            }}
                          >
                            <Image
                              src={"/imgs/themes/" + id + ".webp"}
                              width={208}
                              height={117}
                              unoptimized
                              loading="lazy"
                              alt=""
                            />
                            <b>{t.name}</b>
                          </button>
                        )
                      )
                    })}
                  </div>
                </section>
                {rows.map((s) => (
                  <section key={s.name} className="deskShelf" data-shelf>
                    <h3>
                      {s.name} <small>{s.items.length}</small>
                    </h3>
                    <div className="deskGrid shelf">{s.items.map(card)}</div>
                  </section>
                ))}
              </>
            )}
            {shelf && (
              <div className="deskGrid">
                {shelf.items.map(card)}
                {shelf.name === "See" && (
                  <div className="deskCard">
                    <button
                      role="switch"
                      aria-checked={sky}
                      disabled={!can}
                      onClick={turnSky}
                    >
                      <Shot id="sky" />
                      <b>True sky</b>
                      <span>
                        The sun, moon, stars and weather over Madison this
                        minute.
                      </span>
                      <em>{sky ? "On" : "Off"}</em>
                    </button>
                  </div>
                )}
              </div>
            )}
            {tabs[tab] === "Places" && (
              <>
                <nav className="deskJump" aria-label="Show only">
                  {(
                    [
                      ["all", "Everything"],
                      ...(Object.keys(kinds) as Kind[])
                        .filter((k) => all.some((p) => p.kind === k))
                        .map((k) => [k, kinds[k].name]),
                    ] as [typeof kind, string][]
                  ).map(([k, name]) => (
                    <button
                      key={k}
                      data-here={kind === k}
                      aria-pressed={kind === k}
                      onClick={() => {
                        only(k)
                        page.current?.scrollTo({ top: 0 })
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </nav>
                {(kind === "all" || kind === "inside") && (
                  <section className="deskShelf">
                    <h3>
                      Step inside <small>{insides.length}</small>
                    </h3>
                    <div className="deskGrid shelf">{insides.map(card)}</div>
                  </section>
                )}
                {kind === "all" && <h3 className="deskHead">Landmarks</h3>}
                <div className="deskGrid small" hidden={kind !== "all"}>
                  {famous.map((id) => {
                    const p = all.find((p) => p.id === id)
                    return (
                      p && (
                        <div key={id} className="deskCard">
                          <button
                            disabled={!can}
                            onClick={() => start("roam:at-" + id)}
                          >
                            <Shot id={"at-" + id} />
                            <b>{p.name}</b>
                            <span>{p.line}</span>
                          </button>
                        </div>
                      )
                    )
                  })}
                </div>
                {placeRows(
                  kind === "all" ? all : all.filter((p) => p.kind === kind),
                )}
              </>
            )}
            {tabs[tab] === "You" && (
              <div className="deskSelf">
                <div className="deskFigure">
                  <Mirror look={look} wide={150} high={190} spin />
                  <button onClick={() => start("wear")}>Wardrobe</button>
                  <button onClick={() => start("shop")}>Garage</button>
                  <button onClick={() => start("arms")}>Armory</button>
                </div>
                <div>
                  <Balance />
                  <Level p={p} />
                  <h3>Today’s jobs</h3>
                  <ul className="deskJobs">
                    {todays().map((j, i) => {
                      const got = doneOf(p, j)
                      return (
                        <li key={j.id} data-done={p.claimed.includes(i)}>
                          <b>{j.line}</b>
                          <span>
                            {p.claimed.includes(i) ? (
                              "Paid"
                            ) : (
                              <>
                                {j.goal > 1 && `${got} of ${j.goal}, `}
                                <Curd size={14} /> {j.pay}
                              </>
                            )}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="deskNone">
                    Everything you play pays in curds, and curds buy clothes,
                    vehicles, parts and blasters.
                  </p>
                  <h3>
                    Trophies, {have} of {prizes.length}
                  </h3>
                  <ul className="deskPrizes">
                    {prizes.map((p) => {
                      const done = p.now >= p.goal
                      return (
                        <li key={p.name} data-done={done}>
                          <button disabled={!can} onClick={() => start(p.go)}>
                            <b>
                              {p.name}
                              {done && <Check size={18} />}
                            </b>
                            <span>{p.line}</span>
                            <i aria-hidden>
                              <i
                                style={{
                                  width:
                                    Math.min(100, (p.now / p.goal) * 100) + "%",
                                }}
                              />
                            </i>
                            <small>
                              {Math.min(p.now, p.goal).toLocaleString("en-US")}{" "}
                              of {p.goal.toLocaleString("en-US")}
                            </small>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                  <h3>Race times</h3>
                  <ul className="deskLaps">
                    {sheet.laps.map((l) => (
                      <li key={l.id}>
                        <button
                          disabled={!can}
                          onClick={() => start("drive:" + l.id)}
                        >
                          <b>{l.name}</b>
                          <span data-place={l.place || undefined}>
                            {l.time ? clock(l.time) : "Not raced yet"}
                            {l.place ? ", " + nth[l.place] : ""}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="deskNone">
                    All of this is kept in this browser and nowhere else.
                  </p>
                </div>
              </div>
            )}
            {(news || out > 0 || others > 0) && tab < 4 && (
              <div className="exploreNow">
                <h3>In Madison right now</h3>
                {news && (
                  <p>
                    <b>{news.top}</b> {news.under}
                  </p>
                )}
                {out > 0 && (
                  <p>
                    <b>
                      {out} real {out === 1 ? "bus is" : "buses are"} on the
                      map.
                    </b>{" "}
                    Data provided under license granted by City of Madison, WI,
                    Metro Transit.{" "}
                    <a
                      href="https://www.cityofmadison.com/metro"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Plan a trip on Metro
                    </a>
                  </p>
                )}
                {others > 0 && (
                  <p>
                    <b>
                      {others}{" "}
                      {others === 1 ? "other visitor is" : "others are"} here.
                    </b>{" "}
                    Look for them on the street, and wave.
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  )
}
