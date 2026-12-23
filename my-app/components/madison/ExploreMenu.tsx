"use client"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { kinds, pois, type Kind } from "./atlas"
import { Check, X } from "./icons"
import { caught, today } from "./hunt"
import { headline, live } from "./live"
import { most, tally, trophies, type Sheet } from "./records"
import { town } from "./town"
import { EVENT, mine } from "./wardrobe"
import Mirror from "./Mirror"

// The front desk: everything there is to do here, with a picture of each, how
// far somebody has got, and a way to be set down anywhere in town.
type Item = {
  id: string
  name: string
  line: string
  // What to open: a mode, a mode and a detail, or a page.
  go?: string
  href?: string
  more?: [string, string][]
}
const shelves: { name: string; items: Item[] }[] = [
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
    name: "Play",
    items: [
      {
        id: "day",
        name: "A day at UW",
        line: "A short story. My real work is the plot.",
        go: "roam:day",
      },
      {
        id: "roam",
        name: "Free roam",
        line: "Walk or bike the whole city. A hundred and two doors open.",
        go: "roam",
      },
      {
        id: "drive",
        name: "Drive",
        line: "Seven things with a steering wheel, more or less.",
        go: "drive:moped",
        more: [
          ["drive:bus", "Metro bus"],
          ["drive:cruiser", "Convertible"],
          ["drive:plow", "Snowplow"],
          ["drive:boat", "Ice boat"],
          ["drive:zamboni", "Zamboni"],
          ["drive:bike", "Bike"],
        ],
      },
      {
        id: "race",
        name: "Race day",
        line: "Six courses, four rivals, and everybody’s ghosts.",
        go: "drive:state",
        more: [
          ["drive:avenue", "University"],
          ["drive:langdon", "Langdon"],
          ["drive:regatta", "The lake"],
          ["drive:drive", "Route 80"],
          ["drive:mall", "Zamboni"],
        ],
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
        line: "He hides somewhere new every day and leaves one hint.",
        go: "roam:bucky",
      },
      {
        id: "dive",
        name: "Skydive",
        line: "Fourteen rings between the plane and Bascom Hill.",
        go: "dive",
      },
      {
        id: "fight",
        name: "Snowball fight",
        line: "Five a side on Bascom Hill. First to fifteen.",
        go: "fight",
      },
      {
        id: "out",
        name: "Out in the city",
        line: "Six things to do on your feet, with the city still going on.",
        more: [
          ["roam:out-geese", "Goose patrol"],
          ["roam:out-papers", "Blown away"],
          ["roam:out-lunch", "Lunch rush"],
          ["roam:out-photos", "Photo walk"],
          ["roam:out-sprint", "Hill sprint"],
          ["roam:out-discs", "Disc golf"],
        ],
      },
      {
        id: "game",
        name: "Arcade",
        line: "Nine games, each at the place it belongs.",
        more: [
          ["game:kick", "Field goal"],
          ["game:sail", "Dodge on ice"],
          ["game:wall", "Mt. Mendota"],
          ["game:hoops", "Shoot around"],
          ["game:serve", "Keep it up"],
          ["game:scoop", "The scoop line"],
          ["game:dig", "Bone dig"],
          ["game:fish", "Off the pier"],
          ["game:row", "Crew at dawn"],
        ],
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
        line: "Your own Madison on a raft on the lake.",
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
  "morgridge",
  "randall",
  "garden",
  "swenson",
  "dome",
]
const nth = ["", "1st", "2nd", "3rd", "4th", "5th"],
  clock = (t: number) =>
    Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0")
// How somebody has done at a thing, in a few words.
const score = (id: string, t: Sheet): string => {
  switch (id) {
    case "roam":
      return t.doors ? `${t.doors} of ${most.doors} doors` : ""
    case "day":
      return t.errands
        ? `${Math.min(t.errands, most.errands)} of ${most.errands} errands`
        : ""
    case "race":
      return t.medals ? `${t.medals} of ${most.medals} medals` : ""
    case "curds":
      return t.curds ? `Best night $${t.curds}` : ""
    case "dive":
      return t.dive ? `Best ${t.dive.toLocaleString("en-US")}` : ""
    case "fight":
      return t.snow ? `${t.snow} ${t.snow === 1 ? "win" : "wins"}` : ""
    case "game":
      return t.wall ? `${t.wall} feet up the wall` : ""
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
    alt=""
  />
)
const tabs = ["Play", "See", "Make", "Work", "Places", "You"]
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
    [word, type] = useState("")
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
    page.current?.scrollTo({ top: 0 })
  }
  const prizes = useMemo(() => trophies(sheet), [sheet]),
    have = prizes.filter((p) => p.now >= p.goal).length,
    all = useMemo(() => pois().filter((p) => p.kind !== "bike"), []),
    hit = word.trim().toLowerCase(),
    listed = hit
      ? all.filter((p) => (p.name + " " + p.line).toLowerCase().includes(hit))
      : all,
    news = headline(live.now?.game),
    out = live.fleet.length,
    others = town.others.length,
    note = today(),
    surprise = () => {
      const fun = shelves
        .filter((s) => /Play|See|Make/.test(s.name))
        .flatMap((s) => s.items)
        .flatMap((i) => [i.go, ...(i.more ?? []).map((m) => m[0])])
        .filter((v): v is string => !!v)
      start(fun[Math.floor(Math.random() * fun.length)])
    },
    shelf = shelves.find((s) => s.name === tabs[tab])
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
              ? `${have} of ${prizes.length} trophies, ${sheet.stamps} stamps, ${sheet.chairs} chairs`
              : "Turn animation on to walk, drive or fly."}
          </small>
        </h2>
        <button className="deskDice" disabled={!can} onClick={surprise}>
          Surprise me
        </button>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="deskTabs" role="tablist" aria-label="Kinds of things">
        {tabs.map((name, i) => (
          <button
            key={name}
            role="tab"
            id={"desk-" + i}
            aria-controls="desk-page"
            aria-selected={tab === i}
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
      >
        {tabs[tab] === "Play" && can && (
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
              {caught() ? "He moves again at midnight." : `“${note.hint}”`}
            </span>
          </button>
        )}
        {shelf && (
          <div className="deskGrid">
            {shelf.items.map((it) => {
              const off =
                  !can &&
                  !/^(game|mural|radio|juke|ask|job|built)$/.test(it.id),
                got = score(it.id, sheet),
                inside = (
                  <>
                    <Shot id={it.id} />
                    <b>{it.name}</b>
                    <span>{it.line}</span>
                    {got && <em>{got}</em>}
                  </>
                )
              return (
                <div key={it.name} className="deskCard">
                  {it.href ? (
                    <a href={it.href}>{inside}</a>
                  ) : (
                    <button
                      disabled={off}
                      onClick={() => start(it.go ?? it.more![0][0])}
                    >
                      {inside}
                    </button>
                  )}
                  {it.more && (
                    <div className="deskMore">
                      {it.more.map(([to, name]) => (
                        <button
                          key={to}
                          disabled={off}
                          onClick={() => start(to)}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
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
                    The sun, moon, stars and weather over Madison this minute.
                  </span>
                  <em>{sky ? "On" : "Off"}</em>
                </button>
              </div>
            )}
          </div>
        )}
        {tabs[tab] === "Places" && (
          <>
            <label className="deskFind">
              <span>Where to?</span>
              <input
                type="search"
                value={word}
                placeholder="Kohl Center, coffee, projects"
                onChange={(e) => type(e.target.value)}
              />
            </label>
            {!hit && (
              <div className="deskGrid small">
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
            )}
            {(Object.keys(kinds) as Kind[]).map((k) => {
              const row = listed.filter((p) => p.kind === k)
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
            })}
            {listed.length === 0 && (
              <p className="deskNone">
                Nothing by that name. Try a street, a shop or a building.
              </p>
            )}
          </>
        )}
        {tabs[tab] === "You" && (
          <div className="deskSelf">
            <div className="deskFigure">
              <Mirror look={look} wide={150} high={190} spin />
              <button onClick={() => start("wear")}>Open the wardrobe</button>
            </div>
            <div>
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
                          {Math.min(p.now, p.goal).toLocaleString("en-US")} of{" "}
                          {p.goal.toLocaleString("en-US")}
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
                  {out} real {out === 1 ? "bus is" : "buses are"} on the map.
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
                  {others} {others === 1 ? "other visitor is" : "others are"}{" "}
                  here.
                </b>{" "}
                Look for them on the street, and wave.
              </p>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}
