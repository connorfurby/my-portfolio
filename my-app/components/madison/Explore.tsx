"use client"
import { heats } from "./heats"
import dynamic from "next/dynamic"
import { late } from "./late"
import { useCallback, useEffect, useRef, useState } from "react"
import { flight, riding, type Track } from "./flight"
import Here from "./Here"
import LiveCity from "./LiveCity"
import { hang, pinned, type Pin } from "./pins"
import { count } from "./count"
import { town } from "./town"
import Tour from "./Tour"
import type { Stopover } from "./guide"
import { address } from "./travel"
import { show as deck } from "./deck"
import { furnish } from "./yard"
import { keepSky, skyOn } from "./skyswitch"

const Roam = dynamic(() => import("./Roam"), { ssr: false }),
  Menu = late(() => import("./ExploreMenu")),
  Wardrobe = late(() => import("./Closet")),
  Postcard = dynamic(() => import("./Postcard"), { ssr: false }),
  Passport = dynamic(() => import("./Passport"), { ssr: false }),
  Drive = dynamic(() => import("./Garage"), { ssr: false }),
  Craft = dynamic(() => import("./Craft"), { ssr: false }),
  Skydive = dynamic(() => import("./Skydive"), { ssr: false }),
  Fight = dynamic(() => import("./Fight"), { ssr: false }),
  TagStage = dynamic(() => import("./Tag"), { ssr: false }),
  LastBus = dynamic(() => import("./LastBus"), { ssr: false }),
  Defend = dynamic(() => import("./Defend"), { ssr: false }),
  Showroom = late(() => import("./Showroom")),
  Armory = late(() => import("./Armory")),
  Pack = late(() => import("./Pack")),
  MapRoom = late(() => import("./MapRoom")),
  Store = late(() => import("./Store")),
  Album = late(() => import("./Album")),
  Cards = late(() => import("./CardRoom")),
  Ledger = late(() => import("./Ledger")),
  Arrivals = dynamic(() => import("./Arrivals"), { ssr: false }),
  Payday = dynamic(() => import("./Wallet"), { ssr: false }),
  Telescope = dynamic(() => import("./Telescope"), { ssr: false }),
  TimeMachine = dynamic(() => import("./TimeMachine"), { ssr: false }),
  Mural = dynamic(() => import("./Mural"), { ssr: false }),
  Flock = dynamic(() => import("./Flock"), { ssr: false }),
  Radio = dynamic(() => import("./Radio"), { ssr: false }),
  Carillon = dynamic(() => import("./Carillon"), { ssr: false }),
  PhotoMode = dynamic(() => import("./PhotoMode"), { ssr: false }),
  Builder = dynamic(() => import("./Builder"), { ssr: false }),
  Ask = dynamic(() => import("./Ask"), { ssr: false }),
  Jukebox = late(() => import("./Jukebox")),
  XRay = dynamic(() => import("./XRay"), { ssr: false }),
  TrueSky = dynamic(() => import("./TrueSky"), { ssr: false })
type Mode = "" | "tour" | "roam" | "card" | "passport" | Trip
type Trip =
  | "drive"
  | "craft"
  | "dive"
  | "fight"
  | "defend"
  | "tag"
  | "royale"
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
  "tour roam card drive craft dive fight defend tag scope time xray flamingos carillon photo build".split(
    " ",
  )
const machines: (Pin & { id: string; go: string; label: string })[] = [
  {
    id: "kick",
    go: "out-boot",
    label: "Kick a field goal",
    leg: "work",
    sign: "Fourth quarter",
    high: 12,
    early: 0.5,
  },
  {
    id: "sail",
    go: "ride-boat",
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
    go: "out-climb",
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
// Races and the like have a stage of their own. Anything else asked for as
// "drive:" is a vehicle, and those are taken out in free roam.
const staged = new RegExp(
  "^(state|drive|regatta|mall|avenue|langdon|square|cross|karts|curds|stunt|" +
    heats.map((h) => h.id).join("|") +
    ")(@|$)",
)
// The old arcade cabinets, for links that still ask for one. Every one of them is
// played out in the world now.
const moved: Record<string, string> = {
  kick: "out-boot",
  sail: "ride-boat",
  wall: "out-climb",
  hoops: "out-kohl",
  serve: "out-barn",
  scoop: "out-scoop",
  dig: "out-dig",
  row: "out-crew",
}
const garaged = (what: string, which = ""): [string, string] =>
  what === "game"
    ? which === "fish"
      ? ["craft", "angle"]
      : ["roam", moved[which] ?? ""]
    : what === "drive" && !staged.test(which)
      ? ["roam", which ? "ride-" + which : "ride"]
      : [what, which]
let stocked = false
// The menus are fetched one at a time once the city is up and nothing else is
// going on, so the first one opens as fast as the tenth.
const ahead = [
  Menu,
  Pack,
  MapRoom,
  Showroom,
  Wardrobe,
  Ledger,
  Store,
  Armory,
  Album,
]
const calm = (then: () => void) =>
  "requestIdleCallback" in window
    ? requestIdleCallback(then, { timeout: 4000 })
    : setTimeout(then, 400)
const fetchAhead = (i = 0) => {
  if (i < ahead.length)
    calm(() => {
      ahead[i]
        .ahead()
        .catch(() => {})
        .then(() => fetchAhead(i + 1))
    })
}
const token = (
  <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
    <path fill="#cfc8de" d="M7 3h2v6H7z" />
    <path fill="#d8324a" d="M6 1h4v4H6z" />
    <path fill="#5b4d80" d="M2 9h12v5H2z" />
    <path fill="#ffd04a" d="M11 10h2v2h-2z" />
  </svg>
)
export default function Explore() {
  const [mode, set] = useState<Mode>(""),
    [can, allow] = useState(false),
    [menu, show] = useState(false),
    [robing, robe] = useState(false),
    // The other two shops, and what the first was opened for.
    [garage, lift] = useState<string | null>(null),
    [arming, arm] = useState<string>(""),
    // The bag, and what it was opened at. The map on its own.
    [bag, carry] = useState<string | null>(null),
    [chart, unfold] = useState(false),
    [buying, browse] = useState<string | null>(null),
    // Which collection is open: "" is the wall of them, and null is shut.
    [album, shelve] = useState<string | null>(null),
    // The trading cards: a tab, or who to play.
    [dealing, shuffle] = useState<string | null>(null),
    [counting, tot] = useState(""),
    [seen, want] = useState(false),
    [what, detail] = useState(""),
    [sky, setSky] = useState(false),
    [only, some] = useState<Stopover[] | null>(null)
  const pins = useRef<(HTMLButtonElement | null)[]>([])
  const now = useRef<Mode>(""),
    afoot = useRef(false)
  const go = useCallback((asked: Mode, given?: string) => {
    const [to, which] = garaged(asked, given),
      next = to as Mode
    document
      .querySelectorAll<HTMLDialogElement>("dialog[open]")
      .forEach((d) => d.close())
    detail(which)
    // Anything started on foot puts them back on the same spot afterwards.
    if (next && next !== "roam")
      afoot.current = afoot.current || now.current === "roam"
    else afoot.current = false
    now.current = next
    flight.mode = next ? (which ? next + ":" + which : next) : ""
    if (next === "tour") some(null)
    // Out where they last were, with it under them.
    if (next === "roam" && /^ride/.test(which)) town.put = town.last
    set(next)
    if (next) count("/" + next)
  }, [])
  useEffect(() => {
    const open = () => {
      allow(riding())
      show(true)
    }
    const start = (e: Event) => {
      const [what, which] = halves(String((e as CustomEvent).detail))
      if (what === "menu") return open()
      if (
        /^(wear|shop|arms|pack|map|store|album|museum|wild|fish|visitors|progress|grades|cards)$/.test(
          what,
        )
      ) {
        allow(riding())
        if (what === "pack") carry(which ?? "")
        else if (what === "store") browse(which ?? "")
        else if (what === "cards") shuffle(which ?? "")
        else if (/^(album|museum|fish|wild|visitors)$/.test(what))
          shelve(
            [what === "album" ? "" : what, which].filter(Boolean).join("."),
          )
        else if (what === "progress") tot(which || "all")
        else if (what === "grades") tot("games")
        else if (what === "map") {
          if (!riding()) return open()
          if (now.current === "roam" && !town.indoors)
            dispatchEvent(new Event("roammap"))
          else unfold(true)
        } else if (what === "wear") robe(true)
        else if (what === "arms") arm(which || "arms")
        else lift(which ?? "")
        return
      }
      // The jukebox plays over whatever else is going on.
      if (what === "juke") return deck(true)
      if (rides.includes(what) && !riding()) return open()
      // Already on foot out there: it is brought to them, not them to it.
      const [to, id] = garaged(what, which)
      if (to === "roam" && /^ride/.test(id) && now.current === "roam") {
        document
          .querySelectorAll<HTMLDialogElement>("dialog[open]")
          .forEach((d) => d.close())
        if (
          !dispatchEvent(
            new CustomEvent("roamride", {
              detail: id.slice(5),
              cancelable: true,
            }),
          )
        )
          return
      }
      go(what as Mode, which)
    }
    const track: Track = (engine, leg, p, opening) => {
      if (engine && !stocked) {
        stocked = true
        want(true)
        setTimeout(fetchAhead, 2500)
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
        if (what === "juke") return deck(true)
        if (/^(mural|radio|ask)$/.test(what)) return go(what as Mode, which)
        if (!riding()) return
        if (asked.get("spot")?.startsWith("walk_")) go("roam")
        else if (what === "passport" || rides.includes(what))
          go(what as Mode, which)
      }, 500)
    setSky(skyOn())
    // I for the pack and M for the map, wherever nothing else wants them.
    const keys = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(),
        el = e.target as HTMLElement
      if (
        (k !== "i" && k !== "m") ||
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        el.closest?.("input,textarea,select,[contenteditable]") ||
        document.querySelector("dialog[open],.atlas") ||
        // On foot, M is handled there.
        (k === "m" && now.current === "roam" && !town.indoors) ||
        !riding()
      )
        return
      document.exitPointerLock?.()
      dispatchEvent(
        new CustomEvent("explore", { detail: k === "i" ? "pack" : "map" }),
      )
    }
    addEventListener("keydown", keys)
    addEventListener("explore", start)
    flight.tracks.add(track)
    return () => {
      clearTimeout(late)
      removeEventListener("explore", start)
      removeEventListener("keydown", keys)
      flight.tracks.delete(track)
    }
  }, [go])
  const leave = useCallback(() => {
      if (afoot.current) {
        town.put = town.last
        return go("roam")
      }
      now.current = ""
      flight.mode = ""
      set("")
      if (/^#[a-z]+:/.test(location.hash)) address("/")
    }, [go]),
    hop = useCallback(() => {
      town.put = town.last
      go("roam")
    }, [go]),
    start = (what: string) => {
      const [mode, which] = halves(what)
      if (mode === "wear") return robe(true)
      if (mode === "store") return browse(which ?? "")
      if (mode === "cards") return shuffle(which ?? "")
      if (/^(album|museum|fish|wild|visitors)$/.test(mode))
        return shelve(
          [mode === "album" ? "" : mode, which].filter(Boolean).join("."),
        )
      if (mode === "progress") return tot(which || "all")
      if (mode === "grades") return tot("games")
      if (mode === "shop") return lift(which ?? "")
      if (mode === "arms") return arm(which || "arms")
      if (/^(menu|map|pack)$/.test(mode))
        return void dispatchEvent(new CustomEvent("explore", { detail: what }))
      if (mode === "juke") return deck(true)
      if (mode === "drive")
        return void dispatchEvent(new CustomEvent("explore", { detail: what }))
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
            onClick={() => go("roam", m.go)}
          >
            {token}
            <span>{m.label}</span>
          </button>
        ))}
      </div>
      <Tour on={mode === "tour"} end={leave} only={only} />
      {mode === "roam" && <Roam key={what} on start={what} leave={leave} />}
      {mode === "drive" && <Drive key={what} start={what} leave={leave} />}
      {mode === "craft" && <Craft key={what} start={what} leave={leave} />}
      {mode === "dive" && <Skydive leave={leave} walk={hop} />}
      {mode === "fight" && <Fight leave={leave} />}
      {mode === "defend" && <Defend key={what} start={what} leave={leave} />}
      {mode === "royale" && <LastBus leave={leave} />}
      {mode === "tag" && <TagStage key={what} start={what} leave={leave} />}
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
      {menu && (
        <Menu
          can={can}
          sky={sky}
          start={start}
          close={() => show(false)}
          turnSky={() => {
            keepSky(!sky)
            setSky(!sky)
            if (!sky) count("/true-sky")
          }}
        />
      )}
      <Jukebox />
      {(seen || mode) && <Payday />}
      {mode && <Arrivals on={!/^(tour|time|xray)$/.test(mode)} />}
      {counting && (
        <Ledger
          can={can}
          first={counting}
          start={start}
          close={() => tot("")}
        />
      )}
      {bag !== null && (
        <Pack can={can} first={bag} start={start} close={() => carry(null)} />
      )}
      {chart && <MapRoom start={start} close={() => unfold(false)} />}
      {garage !== null && (
        <Showroom
          first={garage}
          can={can}
          close={() => lift(null)}
          drive={(r) => {
            lift(null)
            // After the dialog has let go of the page.
            setTimeout(
              () =>
                dispatchEvent(
                  new CustomEvent("explore", { detail: "drive:" + r }),
                ),
              60,
            )
          }}
        />
      )}
      {arming && (
        <Armory
          first={arming}
          can={can}
          close={() => arm("")}
          defend={() => {
            arm("")
            if (now.current !== "defend") go("defend")
          }}
        />
      )}
      {buying !== null && (
        <Store can={can} first={buying} close={() => browse(null)} />
      )}
      {dealing !== null && (
        <Cards
          key={dealing}
          first={dealing}
          close={() => shuffle(null)}
          start={(what) => {
            shuffle(null)
            setTimeout(
              () => dispatchEvent(new CustomEvent("explore", { detail: what })),
              60,
            )
          }}
        />
      )}
      {album !== null && (
        <Album
          key={album}
          can={can}
          first={album}
          close={() => shelve(null)}
          start={(what) => {
            shelve(null)
            if (what === "roam" && now.current === "roam") return
            setTimeout(
              () => dispatchEvent(new CustomEvent("explore", { detail: what })),
              60,
            )
          }}
        />
      )}
      {robing && (
        <Wardrobe
          can={can}
          close={() => robe(false)}
          walk={() => {
            robe(false)
            if (now.current !== "roam") go("roam")
          }}
        />
      )}
    </div>
  )
}
