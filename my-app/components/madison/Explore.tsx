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

const Roam = dynamic(() => import("./Roam"), { ssr: false }),
  Postcard = dynamic(() => import("./Postcard"), { ssr: false }),
  Passport = dynamic(() => import("./Passport"), { ssr: false }),
  Arcade = dynamic(() => import("./Arcade"), { ssr: false })
type Mode = "" | "tour" | "roam" | "card" | "passport" | "game"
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
    [seen, want] = useState(false)
  const box = useRef<HTMLDialogElement>(null),
    pins = useRef<(HTMLButtonElement | null)[]>([])
  const go = useCallback((next: Mode, which?: Cabinet) => {
    box.current?.close()
    document
      .querySelectorAll<HTMLDialogElement>("dialog[open]")
      .forEach((d) => d.close())
    if (which) load(which)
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
      const [what, which] = String((e as CustomEvent).detail).split(":")
      if (what === "menu") return open()
      if ((what === "tour" || what === "roam" || what === "card") && !riding())
        return open()
      go(what as Mode, which as Cabinet)
    }
    const news = () => fresh((n) => n + 1)
    const track: Track = (engine, leg, p, opening) => {
      if (engine) want(true)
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
        if (!riding()) return
        if (asked.get("spot")?.startsWith("walk_")) go("roam")
        else if (location.hash === "#tour") go("tour")
        else if (location.hash === "#roam") go("roam")
        else if (location.hash === "#passport") go("passport")
      }, 500)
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
    leave = useCallback(() => set(""), []),
    row = (
      id: keyof typeof marks,
      name: string,
      line: string,
      act: () => void,
      off = false,
    ) => (
      <button key={id} onClick={act} disabled={off}>
        <Mark d={marks[id]} />
        <span>
          <b>{name}</b>
          {line}
        </span>
      </button>
    )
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
      <Tour on={mode === "tour"} end={leave} />
      {mode === "roam" && <Roam on leave={leave} />}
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
        <div className="exploreList">
          {row(
            "tour",
            "60-second tour",
            "It drives. You get the highlights.",
            () => go("tour"),
            !can,
          )}
          {row(
            "roam",
            "Free roam",
            "Step off and walk around, indoors too.",
            () => go("roam"),
            !can,
          )}
          {row(
            "card",
            "Send a postcard",
            "A picture of this spot, with a link back to it.",
            () => go("card"),
            !can,
          )}
          {row(
            "passport",
            "Passport",
            `${stamps} of ${quests.length} stamps. One thing hides in every scene.`,
            () => go("passport"),
            !can,
          )}
          <div className="exploreGames" role="group" aria-label="Games">
            <p>
              <Mark d={marks.game} />
              <span>
                <b>Games</b>
                One at the stadium, one on the lake, one on the wall.
              </span>
            </p>
            <button onClick={() => go("game", "kick")}>Field goal</button>
            <button onClick={() => go("game", "sail")}>Ice boat</button>
            <button onClick={() => go("game", "wall")}>Mt. Mendota</button>
          </div>
          <a href="/built">
            <Mark d={marks.built} />
            <span>
              <b>How I built Madison</b>
              Maps, shaders and the tricks that keep it fast.
            </span>
          </a>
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
