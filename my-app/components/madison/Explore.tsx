"use client"
import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Cabinet } from "./Arcade"
import { flight, riding, type Track } from "./flight"
import { X } from "./icons"
import { headline, live } from "./live"
import Here from "./Here"
import LiveCity from "./LiveCity"
import { hang, pinned, type Pin } from "./pins"
import { quests, stamped } from "./quests"
import { count } from "./count"
import { town } from "./town"
import Tour from "./Tour"
import type { Stopover } from "./guide"
import { address } from "./travel"
import { furnish } from "./yard"
import { keepSky, skyOn } from "./skyswitch"

const Roam = dynamic(() => import("./Roam"), { ssr: false }),
  Postcard = dynamic(() => import("./Postcard"), { ssr: false }),
  Passport = dynamic(() => import("./Passport"), { ssr: false }),
  Arcade = dynamic(() => import("./Arcade"), { ssr: false }),
  Drive = dynamic(() => import("./Garage"), { ssr: false }),
  Skydive = dynamic(() => import("./Skydive"), { ssr: false }),
  Fight = dynamic(() => import("./Fight"), { ssr: false }),
  Telescope = dynamic(() => import("./Telescope"), { ssr: false }),
  TimeMachine = dynamic(() => import("./TimeMachine"), { ssr: false }),
  Mural = dynamic(() => import("./Mural"), { ssr: false }),
  Flock = dynamic(() => import("./Flock"), { ssr: false }),
  Radio = dynamic(() => import("./Radio"), { ssr: false }),
  Carillon = dynamic(() => import("./Carillon"), { ssr: false }),
  PhotoMode = dynamic(() => import("./PhotoMode"), { ssr: false }),
  Builder = dynamic(() => import("./Builder"), { ssr: false }),
  Ask = dynamic(() => import("./Ask"), { ssr: false }),
  XRay = dynamic(() => import("./XRay"), { ssr: false }),
  TrueSky = dynamic(() => import("./TrueSky"), { ssr: false })
type Mode = "" | "tour" | "roam" | "card" | "passport" | "game" | Trip
type Trip =
  | "drive"
  | "dive"
  | "fight"
  | "scope"
  | "time"
  | "xray"
  | "mural"
  | "flamingos"
  | "radio"
  | "carillon"
  | "photo"
  | "build"
  | "ask"
// Everything here that needs the city drawn.
const rides =
  "tour roam card drive dive fight scope time xray flamingos carillon photo build".split(
    " ",
  )
type Item = {
  id: keyof typeof marks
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
        line: "Walk or bike the city with a map. Over ninety doors open.",
        go: "roam",
      },
      {
        id: "drive",
        name: "Drive",
        line: "Race four others through town, or just drive around.",
        go: "drive:moped",
        more: [
          ["drive:bus", "Metro bus"],
          ["drive:boat", "Ice boat"],
          ["drive:zamboni", "Zamboni"],
          ["drive:state", "Race State Street"],
          ["drive:regatta", "Race the lake"],
          ["drive:avenue", "Race University"],
          ["drive:langdon", "Race Langdon"],
        ],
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
        id: "game",
        name: "Arcade",
        line: "One at the stadium, one on the lake, one on the wall.",
        more: [
          ["game:kick", "Field goal"],
          ["game:sail", "Dodge on ice"],
          ["game:wall", "Mt. Mendota"],
        ],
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
        id: "photo",
        name: "Photo mode",
        line: "Fly a camera, change the lens, film six seconds.",
        go: "photo",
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
const machines: (Pin & { id: Cabinet; label: string })[] = [
  {
    id: "kick",
    label: "Kick a field goal",
    leg: "work",
    sign: "Fourth quarter",
    high: 12,
    early: 0.5,
  },
  {
    id: "sail",
    label: "Take out an ice boat",
    leg: "skills",
    sign: "Lakeshore Path",
    at: [-2700, 3, -470],
    flat: true,
    reach: 300,
    early: 0.5,
  },
  {
    id: "wall",
    label: "Climb it yourself",
    leg: "skills",
    sign: "Mt. Mendota",
    high: 9,
    reach: 60,
    early: 0.4,
  },
]
// A mode, and whatever it was given to open with.
const halves = (v: string): [string, string | undefined] => {
  const i = v.indexOf(":")
  return i < 0 ? [v, undefined] : [v.slice(0, i), v.slice(i + 1)]
}
let stocked = false
// Small pictures for the list, one path per colour.
const Mark = ({ d }: { d: [string, string][] }) => (
  <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
    {d.map(([fill, path]) => (
      <path key={path} fill={fill} d={path} />
    ))}
  </svg>
)
const marks = {
  tour: [
    ["#c5203a", "M1 4h13v7H1z"],
    ["#fff6e6", "M2 5h3v3H2zm4 0h3v3H6zm4 0h3v3h-3z"],
    ["#1a1433", "M3 10h3v3H3zm7 0h3v3h-3z"],
  ],
  roam: [
    ["#ffbe96", "M6 1h4v4H6z"],
    ["#c5203a", "M5 5h6v5H5z"],
    ["#5b6bd0", "M5 10h2v4H4v-2h1zm4 0h2v2h2v2H9z"],
  ],
  card: [
    ["#fff6e6", "M1 3h14v10H1z"],
    ["#f58cb0", "M2 4h7v6H2z"],
    ["#c5203a", "M11 4h3v3h-3z"],
    ["#8f88a0", "M10 9h4v1h-4zm0 2h4v1h-4z"],
  ],
  passport: [
    ["#2c4a8c", "M3 1h10v14H3z"],
    ["#ffd04a", "M6 4h4v1h1v3h-1v1H6V8H5V5h1zM5 11h6v1H5z"],
  ],
  game: [
    ["#cfc8de", "M7 3h2v6H7z"],
    ["#d8324a", "M6 1h4v4H6z"],
    ["#5b4d80", "M2 9h12v5H2z"],
    ["#ffd04a", "M11 10h2v2h-2z"],
  ],
  ask: [
    ["#7addd6", "M1 2h14v9H8v1H7v1H6v1H5v-3H1z"],
    ["#17102d", "M4 5h2v2H4zm3 0h2v2H7zm3 0h2v2h-2z"],
  ],
  job: [
    ["#8a5238", "M1 5h14v9H1zM5 2h6v3h-2V4H7v1H5z"],
    ["#ffcf8a", "M7 8h2v3H7z"],
  ],
  day: [
    ["#ffcf8a", "M4 3h8v1h1v7h-1v1H4v-1H3V4h1z"],
    ["#c5203a", "M5 1h2v2H5zm4 0h2v2H9zM4 13h2v2H4zm6 0h2v2h-2z"],
    ["#17102d", "M7 5h2v2h2v2H7z"],
  ],
  drive: [
    ["#7addd6", "M2 7h9v3H2zm8-4h2v5h-2z"],
    ["#c5203a", "M4 3h4v4H4z"],
    ["#1a1433", "M2 10h4v4H2zm8 0h4v4h-4z"],
  ],
  dive: [
    ["#c5203a", "M3 1h10v2h2v3H1V3h2z"],
    ["#fff6e6", "M5 1h2v5H5zm4 0h2v5H9z"],
    ["#8f88a0", "M2 6h1v3H2zm11 0h1v3h-1zM4 9h1v2H4zm7 0h1v2h-1z"],
    ["#ffbe96", "M6 10h4v5H6z"],
  ],
  fight: [
    ["#ffffff", "M9 2h4v1h1v4h-1v1H9V7H8V3h1z"],
    ["#cfe2f6", "M8 6h1v1h4v1H9V7H8zM2 11h2v1h1v2H1v-2h1zm5 0h2v1h1v2H6v-2h1z"],
    ["#c5203a", "M1 5h5v2H1z"],
  ],
  scope: [
    ["#cfc8de", "M2 7l0-3h9V2h3v5h-3v1H2z"],
    ["#5b4d80", "M6 8h2v3h1v4H8v-3H6v3H5v-4h1z"],
    ["#ffd04a", "M3 1h1v1H3zm4-1h1v1H7zm6 10h1v1h-1z"],
  ],
  time: [
    ["#fff6e6", "M4 2h8v2h2v8h-2v2H4v-2H2V4h2z"],
    ["#1a1433", "M7 4h2v4h3v2H7z"],
  ],
  xray: [
    ["#8ee6f0", "M1 2h6v12H1z"],
    ["#1a1433", "M2 4h4v2H2zm0 4h4v2H2z"],
    ["#c5203a", "M9 2h6v1H9zm0 5h6v1H9zm0 6h6v1H9zM9 2h1v12H9zm5 0h1v12h-1z"],
  ],
  photo: [
    ["#cfc8de", "M5 3h6v2H5zM1 5h14v8H1z"],
    ["#1a1433", "M5 6h6v6H5z"],
    ["#7addd6", "M6 7h4v4H6z"],
    ["#c5203a", "M12 6h2v2h-2z"],
  ],
  mural: [
    ["#8a5238", "M1 2h14v10H1z"],
    ["#e9dcd0", "M2 3h12v8H2z"],
    ["#c5203a", "M3 4h4v3H3z"],
    ["#4a90e2", "M7 6h4v4H7z"],
    ["#ffd04a", "M11 4h2v5h-2z"],
  ],
  birds: [
    ["#fb829c", "M9 1h4v2h-2v5H9zM2 6h8v4H2z"],
    ["#1a1433", "M13 2h1v2h-1zM5 10h1v5H5zm3 0h1v5H8z"],
  ],
  bell: [
    ["#ffd04a", "M7 1h2v1h2v2h1v5h2v3H2V9h2V4h1V2h2z"],
    ["#c67865", "M6 13h4v2H6z"],
  ],
  radio: [
    ["#c5203a", "M1 5h14v9H1z"],
    ["#fff6e6", "M2 6h6v6H2zm7 0h5v2H9z"],
    ["#1a1433", "M3 7h4v4H3z"],
    ["#cfc8de", "M10 1h1v4h-1z"],
  ],
  build: [
    ["#8a5238", "M1 12h14v2H1z"],
    ["#7a86c8", "M3 2h4v10H3z"],
    ["#d8a078", "M9 6h5v6H9z"],
    ["#ffd04a", "M4 3h2v2H4zm0 3h2v2H4zm6 2h1v2h-1zm2 0h1v2h-1z"],
  ],
  sky: [
    ["#2c2a5e", "M1 1h14v14H1z"],
    ["#fff0be", "M7 3h4v1h1v5h-1v1H7V9h2V8h1V5H9V4H7z"],
    ["#ffffff", "M3 4h1v1H3zm1 6h1v1H4zm8 2h1v1h-1z"],
  ],
  built: [
    ["#8ee6f0", "M1 13V7h4V3h3v4h3V5h4v8z"],
    [
      "#1a1433",
      "M2 9h2v2H2zm4-4h1v2H6zm0 4h1v2H6zm3 0h1v2H9zm3-2h2v2h-2zm0 3h2v1h-2z",
    ],
  ],
} as Record<string, [string, string][]>
export default function Explore() {
  const [mode, set] = useState<Mode>(""),
    [game, load] = useState<Cabinet | null>(null),
    [can, allow] = useState(false),
    [stamps, tally] = useState(0),
    [, fresh] = useState(0),
    [seen, want] = useState(false),
    [what, detail] = useState(""),
    [shelf, turn] = useState(0),
    [sky, setSky] = useState(false),
    [only, some] = useState<Stopover[] | null>(null)
  const box = useRef<HTMLDialogElement>(null),
    pins = useRef<(HTMLButtonElement | null)[]>([])
  const now = useRef<Mode>(""),
    afoot = useRef(false)
  const go = useCallback((next: Mode, which?: string) => {
    box.current?.close()
    document
      .querySelectorAll<HTMLDialogElement>("dialog[open]")
      .forEach((d) => d.close())
    if (next === "game" && which) load(which as Cabinet)
    detail(which ?? "")
    // Anything started on foot puts them back on the same spot afterwards.
    if (next && next !== "roam")
      afoot.current = afoot.current || now.current === "roam"
    else afoot.current = false
    now.current = next
    if (next === "tour") some(null)
    set(next)
    if (next && next !== "game") count("/" + next)
  }, [])
  useEffect(() => {
    const open = () => {
      allow(riding())
      tally(stamped().length)
      box.current?.showModal()
      box.current?.focus()
    }
    const start = (e: Event) => {
      const [what, which] = halves(String((e as CustomEvent).detail))
      if (what === "menu") return open()
      if (rides.includes(what) && !riding()) return open()
      go(what as Mode, which)
    }
    const news = () => fresh((n) => n + 1)
    const track: Track = (engine, leg, p, opening) => {
      if (engine && !stocked) {
        stocked = true
        want(true)
        setTimeout(() => furnish(engine), 1200)
      }
      const over = !!document.querySelector(".leg.over")
      machines.forEach((m, i) => {
        const el = pins.current[i]
        if (!el) return
        const at = over ? null : pinned(m, engine, leg, p, opening),
          // Wide enough to run off the side of a phone.
          side = Math.min(0.46, 120 / innerWidth)
        hang(el, at && [Math.max(side, Math.min(1 - side, at[0])), at[1]])
      })
    }
    // Links from other pages, and postcards sent from the sidewalk.
    const asked = new URLSearchParams(location.search),
      late = window.setTimeout(() => {
        const [what, which] = halves(decodeURIComponent(location.hash.slice(1)))
        // These three don't need the city.
        if (/^(mural|radio|ask)$/.test(what)) return go(what as Mode, which)
        if (!riding()) return
        if (asked.get("spot")?.startsWith("walk_")) go("roam")
        else if (what === "passport" || rides.includes(what))
          go(what as Mode, which)
      }, 500)
    setSky(skyOn())
    addEventListener("explore", start)
    addEventListener("live", news)
    flight.tracks.add(track)
    return () => {
      clearTimeout(late)
      removeEventListener("explore", start)
      removeEventListener("live", news)
      flight.tracks.delete(track)
    }
  }, [go])
  const news = headline(live.now?.game),
    out = live.fleet.length,
    others = town.others.length,
    leave = useCallback(() => {
      if (afoot.current) {
        town.put = town.last
        return go("roam")
      }
      now.current = ""
      set("")
      if (/^#[a-z]+:/.test(location.hash)) address("/")
    }, [go]),
    hop = useCallback(() => {
      town.put = town.last
      go("roam")
    }, [go]),
    start = (what: string) => {
      const [mode, which] = halves(what)
      go(mode as Mode, which)
    }
  return (
    <div className="explore">
      <Here />
      <LiveCity />
      <div className="eggs machines">
        {machines.map((m, i) => (
          <button
            key={m.id}
            ref={(el) => {
              pins.current[i] = el
            }}
            hidden
            onClick={() => go("game", m.id)}
          >
            <Mark d={marks.game} />
            <span>{m.label}</span>
          </button>
        ))}
      </div>
      <Tour on={mode === "tour"} end={leave} only={only} />
      {mode === "roam" && <Roam key={what} on start={what} leave={leave} />}
      {mode === "drive" && <Drive start={what} leave={leave} walk={hop} />}
      {mode === "dive" && <Skydive leave={leave} walk={hop} />}
      {mode === "fight" && <Fight leave={leave} />}
      {mode === "scope" && <Telescope leave={leave} />}
      {mode === "time" && <TimeMachine leave={leave} />}
      {mode === "xray" && <XRay leave={leave} />}
      {mode === "ask" && (
        <Ask
          start={what}
          leave={leave}
          tour={(list) => {
            some(list)
            // After the dialog has said it closed.
            setTimeout(() => {
              set("tour")
              count("/tour/for-a-job")
            }, 60)
          }}
        />
      )}
      {mode === "mural" && <Mural leave={leave} />}
      {mode === "flamingos" && <Flock leave={leave} />}
      {mode === "radio" && <Radio leave={leave} />}
      {mode === "carillon" && <Carillon start={what} leave={leave} />}
      {mode === "photo" && <PhotoMode leave={leave} />}
      {mode === "build" && <Builder start={what} leave={leave} />}
      {sky && can && <TrueSky />}
      {mode === "card" && <Postcard on close={leave} />}
      {seen && (
        <Passport
          on={mode === "passport"}
          open={() => go("passport")}
          close={leave}
        />
      )}
      {mode === "game" && <Arcade id={game} close={leave} />}
      <dialog
        className="eggBook exploreBox"
        ref={box}
        tabIndex={-1}
        aria-label="Explore Madison"
        onClick={(e) => {
          if (e.target === e.currentTarget) box.current?.close()
        }}
      >
        <header>
          <h2>
            Explore
            <small>
              {can
                ? "Other ways to see the city."
                : "Turn animation on to take the tour or walk around."}
            </small>
          </h2>
          <button aria-label="Close" onClick={() => box.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <div className="exploreTabs" role="group" aria-label="Kinds of things">
          {shelves.map((s, i) => (
            <button
              key={s.name}
              aria-pressed={shelf === i}
              onClick={() => turn(i)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="exploreList">
          {shelves[shelf].items.map((it) => {
            const words = (
                <>
                  <Mark d={marks[it.id]} />
                  <span>
                    <b>{it.name}</b>
                    {it.id === "passport"
                      ? `${stamps} of ${quests.length} stamps. ${it.line}`
                      : it.line}
                  </span>
                </>
              ),
              off = !can && !/^(game|mural|radio|ask|job)$/.test(it.id)
            return (
              <div key={it.name}>
                {it.href ? (
                  <a href={it.href}>{words}</a>
                ) : it.go ? (
                  <button disabled={off} onClick={() => start(it.go!)}>
                    {words}
                  </button>
                ) : (
                  <p>{words}</p>
                )}
                {it.more && (
                  <div className="exploreMore">
                    {it.more.map(([to, name]) => (
                      <button key={to} disabled={off} onClick={() => start(to)}>
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          {shelf === 0 && (
            <div>
              <button
                role="switch"
                aria-checked={sky}
                disabled={!can}
                onClick={() => {
                  keepSky(!sky)
                  setSky(!sky)
                  if (!sky) count("/true-sky")
                }}
              >
                <Mark d={marks.sky} />
                <span>
                  <b>True sky: {sky ? "on" : "off"}</b>
                  The sun, moon, stars and weather over Madison this minute.
                </span>
              </button>
            </div>
          )}
        </div>
        {(news || out > 0 || others > 0) && (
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
      </dialog>
    </div>
  )
}
