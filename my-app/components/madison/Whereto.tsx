"use client"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { games, kinds, pois } from "./atlas"
import { X } from "./icons"
import { corners, find, pinnedList, recent, score, worlds } from "./menu"
import { tally } from "./records"
import { links, resume, stories } from "./stories"
import { current, setTheme, themes } from "./themes"
import { toolTabs } from "./Pixel"

// Everything on the site, one search away. The list is on the left, and whatever
// is picked shows itself on the right.
type Row = {
  id: string
  name: string
  line: string
  // Which shelf it sits on, and what else people might call it.
  of: Shelf
  also?: string
  ink?: string
  shot?: string
  url: string
  // What it says on the button.
  verb: string
  id2?: string
}
type Shelf = "Site" | "Work" | "Games" | "Places" | "Scenes" | "Do"
const shelves: { id: Shelf; ink: string; art: string }[] = [
  { id: "Site", ink: "#ffcf8a", art: "M0 1h9v7H0zM1 3v4h7V3z" },
  { id: "Work", ink: "#a99aff", art: "M3 1h3v1h3v6H0V2h3zM1 4v1h7V4z" },
  {
    id: "Games",
    ink: "#7fe0c4",
    art: "M1 2h7v1h1v4H7V6H2v1H0V3h1zM2 4h1v1H2zM6 4h1v1H6z",
  },
  {
    id: "Places",
    ink: "#ff9f8a",
    art: "M3 0h3v1h1v1h1v3H7v1H6v1H5v2H4V7H3V6H2V5H1V2h1V1h1zM4 3v1h1V3z",
  },
  {
    id: "Scenes",
    ink: "#f5a6d6",
    art: "M4 0h1v1H4zM1 1h1v1H1zM7 1h1v1H7zM3 2h3v1h1v3H6v1H3V6H2V3h1zM0 4h1v1H0zM8 4h1v1H8zM1 7h1v1H1zM7 7h1v1H7zM4 8h1v1H4z",
  },
  {
    id: "Do",
    ink: "#ffe08a",
    art: "M5 0h1v3h2v1H7v1H6v1H5v1H4v2H3V6H1V5h1V4h1V3h1V1h1z",
  },
]
const about: Record<string, string> = {
  work: "The internships, and what I built at each.",
  experience: "Where I’ve worked and what I did there.",
  projects: "Things I’ve built, with the stories behind them.",
  honors: "Awards and recognition.",
  leadership: "Teams and groups I’ve helped run.",
  education: "Computer science at Wisconsin.",
  about: "Who I am away from the keyboard.",
  tools: "Live terminal, GitHub, Spotify and more.",
  skills: "Languages, frameworks and tools.",
  contact: "How to reach me.",
}
const all = (): Row[] => [
  ...links.map(([name, id]): Row => ({
    id: "site:" + id,
    name,
    line: about[id] ?? "",
    of: "Site",
    url: "/#" + id,
    verb: "Go there",
  })),
  ...toolTabs.map(([key, name]): Row => ({
    id: "tool:" + key,
    name,
    line: "One of the live tools.",
    of: "Site",
    also: "tools live",
    url: "/#tools-" + key,
    verb: "Open the tool",
  })),
  {
    id: "studio",
    name: "The painted skyline",
    line: "The first page this all grew out of.",
    of: "Site",
    url: "/#studio",
    verb: "Go there",
  },
  ...stories.map((s): Row => ({
    id: "work:" + s.slug,
    name: s.name,
    line: s.title,
    of: "Work",
    also: s.category + " " + s.role + " " + s.stack.join(" "),
    ink: s.color,
    url: "/work/" + s.slug,
    verb: "Read the case",
  })),
  {
    id: "resume",
    name: "Résumé",
    line: "One page, as a PDF.",
    of: "Work",
    also: "resume cv pdf hire",
    url: resume,
    verb: "Open the PDF",
  },
  {
    id: "github",
    name: "GitHub profile",
    line: "github.com/connorfurby",
    of: "Work",
    also: "code repo",
    url: "https://github.com/connorfurby",
    verb: "Open GitHub",
  },
  ...[...worlds, ...corners].flatMap((w) =>
    w.items.map((i): Row => ({
      id: i.id,
      id2: i.id,
      name: i.name,
      line: i.line,
      of: w.id === "work" ? "Work" : "Games",
      also: w.name,
      ink: w.ink,
      shot: i.shot ?? i.id,
      url: i.href ?? "#go-" + i.go,
      verb: w.id === "work" || i.href ? "Open" : "Play",
    })),
  ),
  ...pois()
    // Games have a card of their own already.
    .filter(
      (p) => p.kind !== "bike" && p.kind !== "water" && !games.includes(p.kind),
    )
    .map((p): Row => ({
      id: "at:" + p.id,
      name: p.name,
      line: p.line,
      of: "Places",
      also: kinds[p.kind]?.name,
      ink: kinds[p.kind]?.ink,
      url: "#go-roam:at-" + p.id,
      verb: "Take me there",
    })),
  ...themes.map((t): Row => ({
    id: "theme:" + t.id,
    name: t.name,
    line: t.note,
    of: "Scenes",
    also: "theme scene " + t.look,
    ink: t.glow,
    shot: "/imgs/themes/" + t.id,
    url: "#theme-" + t.id,
    verb: "Change the city",
  })),
  {
    id: "do:menu",
    name: "Open the Explore menu",
    line: "Every game and place, with pictures.",
    of: "Do",
    url: "#go-menu",
    verb: "Open it",
  },
  {
    id: "do:sound",
    name: "Sound and music",
    line: "Turn it on, pick a playlist.",
    of: "Do",
    also: "mute volume jukebox spotify",
    url: "#sound",
    verb: "Open the mixer",
  },
  {
    id: "do:dice",
    name: "Surprise me",
    line: "Any game at all.",
    of: "Do",
    also: "random shuffle",
    url: "#dice",
    verb: "Roll",
  },
  {
    id: "do:top",
    name: "Back to the top",
    line: "Start the walk again.",
    of: "Do",
    also: "home start",
    url: "/#home",
    verb: "Go",
  },
  {
    id: "do:eggs",
    name: "Easter eggs",
    line: "What’s hidden, and what you’ve found.",
    of: "Do",
    also: "secrets",
    url: "/#eggs",
    verb: "Open the book",
  },
]
const flat = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
// How well it fits: the start of the name beats the start of a word, which beats
// letters in order somewhere. Nought is no match at all.
const fit = (r: Row, q: string): number => {
  const n = flat(r.name),
    at = n.indexOf(q)
  if (at === 0)
    return (/\w/.test(n[q.length] ?? "") ? 90 : 100) - n.length * 0.1
  if (at > 0) return (/\W/.test(n[at - 1]) ? 80 : 60) - n.length * 0.1
  const words = q.split(/\s+/),
    rest = flat(r.name + " " + (r.also ?? "") + " " + r.line)
  if (words.every((w) => rest.includes(w)))
    return flat(r.also ?? "").includes(q) ? 45 : 35
  if (q.length < 3) return 0
  let i = 0,
    gaps = 0
  for (const c of Array.from(q)) {
    const j = n.indexOf(c, i)
    if (j < 0) return 0
    gaps += j - i
    i = j + 1
  }
  return gaps < 7 ? 20 - gaps : 0
}
const Name = ({ text, q }: { text: string; q: string }) => {
  const at = q ? flat(text).indexOf(q) : -1
  if (at < 0) return <b>{text}</b>
  return (
    <b>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </b>
  )
}
const Sign = ({ d }: { d: string }) => (
  <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
    <path d={d} fillRule="evenodd" />
  </svg>
)
const MOST = 7
export default function Whereto({ close }: { close: () => void }) {
  const rows = useMemo(all, []),
    [word, type] = useState(""),
    [only, keep] = useState<Shelf | "All">("All"),
    [on, point] = useState(0),
    list = useRef<HTMLDivElement>(null),
    seek = useRef<HTMLInputElement>(null),
    [sheet] = useState(tally),
    [seen] = useState(() => [...recent.read(), ...pinnedList.read()]),
    [now] = useState(() => current.theme.id)
  useEffect(() => seek.current?.focus(), [])
  const q = flat(word.trim())
  const groups = useMemo(() => {
    const out: { name: string; rows: Row[]; more: number }[] = [],
      mine = rows.filter((r) => only === "All" || r.of === only),
      put = (name: string, v: Row[], most = MOST) => {
        if (v.length)
          out.push({
            name,
            rows: v.slice(0, most),
            more: Math.max(0, v.length - most),
          })
      }
    if (!q) {
      if (only !== "All") {
        put(only === "Do" ? "Quick actions" : only, mine, 400)
        return out
      }
      put(
        "Lately",
        Array.from(new Set(seen))
          .map((id) => rows.find((r) => r.id === id || r.id2 === id))
          .filter((r): r is Row => !!r),
        4,
      )
      put(
        "The site",
        rows.filter((r) => r.id.startsWith("site:")),
        10,
      )
      put(
        "Quick actions",
        rows.filter((r) => r.of === "Do"),
      )
      put(
        "Work worth reading",
        rows.filter((r) => r.id.startsWith("work:")),
        4,
      )
      return out
    }
    const got = mine
      .map((r) => ({ r, n: fit(r, q) }))
      .filter((v) => v.n > 0)
      .sort((a, b) => b.n - a.n)
    const best = got[0]
    if (best && best.n >= 60 && got.length > 3) put("Best match", [best.r])
    shelves
      .map((s) => got.filter((v) => v.r.of === s.id))
      .filter((v) => v.length)
      .sort((a, b) => b[0].n - a[0].n)
      .forEach((v) =>
        put(
          v[0].r.of === "Do" ? "Quick actions" : v[0].r.of,
          v.map((v) => v.r).filter((r) => out[0]?.rows[0] !== r),
          only === "All" ? MOST : 60,
        ),
      )
    return out
  }, [rows, q, only, seen])
  const line = groups.flatMap((g) => g.rows),
    at = Math.min(on, Math.max(0, line.length - 1)),
    pick = line[at]
  useEffect(() => point(0), [q, only])
  useEffect(() => {
    list.current
      ?.querySelector("[aria-selected=true]")
      ?.scrollIntoView({ block: "nearest" })
  }, [at])
  const open = (r: Row | undefined) => {
    if (!r) return
    const { url } = r
    close()
    if (r.id2 && find(r.id2))
      recent.keep(
        [r.id2, ...recent.read().filter((v) => v !== r.id2)].slice(0, 8),
      )
    if (url === "#sound")
      return document.querySelector<HTMLElement>(".soundKey")?.click()
    if (url === "#dice") {
      const fun = rows.filter(
        (v) => v.of === "Games" && v.url.startsWith("#go-"),
      )
      return open(fun[Math.floor(Math.random() * fun.length)])
    }
    if (url.startsWith("#go-")) {
      const detail = url.slice(4)
      if (location.pathname === "/")
        window.dispatchEvent(new CustomEvent("explore", { detail }))
      else location.href = "/#" + detail
      return
    }
    if (url.startsWith("#theme-")) return setTheme(url.slice(7))
    if (url === "/#eggs" && location.pathname === "/")
      return void window.dispatchEvent(new Event("eggs"))
    if (url.startsWith("http") || url.endsWith(".pdf"))
      return void window.open(url, "_blank", "noreferrer")
    if (url.startsWith("/#tools-") && url === "/" + location.hash)
      return document.getElementById("tools")?.scrollIntoView()
    location.href = url
  }
  const step = (n: number) =>
      point((at + n + line.length) % Math.max(1, line.length)),
    tabs: (Shelf | "All")[] = ["All", ...shelves.map((s) => s.id)],
    shelf = (r: Row) => shelves.find((s) => s.id === r.of)!,
    tint = (r: Row) => ({ "--ink": r.ink ?? shelf(r).ink }) as CSSProperties,
    face = (r: Row) =>
      r.shot ? (
        <Image
          src={(r.shot[0] === "/" ? "" : "/imgs/explore/") + r.shot + ".webp"}
          width={832}
          height={468}
          unoptimized
          alt=""
        />
      ) : (
        <Sign d={shelf(r).art} />
      )
  const mark = pick?.id2 ? score(pick.id2, sheet) : ""
  return (
    <div
      className="jump"
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || (e.key === "n" && e.ctrlKey)) step(1)
        else if (e.key === "ArrowUp" || (e.key === "p" && e.ctrlKey)) step(-1)
        else if (e.key === "Tab")
          keep(
            tabs[
              (tabs.indexOf(only) + (e.shiftKey ? -1 : 1) + tabs.length) %
                tabs.length
            ],
          )
        else if (e.key === "Enter") open(pick)
        else return
        e.preventDefault()
      }}
    >
      <div className="jumpTop">
        <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
          <path
            d="M2 0h3v1h1v1h1v3H6v1h1v1h1v1h1v1H8V8H7V7H6V6H5v1H2V6H1V5H0V2h1V1h1zM2 1v1H1v3h1v1h3V5h1V2H5V1z"
            fillRule="evenodd"
          />
        </svg>
        <input
          ref={seek}
          value={word}
          onChange={(e) => type(e.target.value)}
          placeholder="Where to?"
          aria-label="Search the whole site"
          role="combobox"
          aria-expanded
          aria-controls="jumpList"
          aria-activedescendant={pick ? "jump-" + at : undefined}
          autoComplete="off"
          spellCheck={false}
        />
        <button aria-label="Close" onClick={close} tabIndex={-1}>
          <X />
        </button>
      </div>
      <div className="jumpTabs" role="group" aria-label="What to search">
        {tabs.map((t) => {
          const s = shelves.find((s) => s.id === t)
          return (
            <button
              key={t}
              tabIndex={-1}
              aria-pressed={only === t}
              style={{ "--ink": s?.ink ?? "#fff4e0" } as CSSProperties}
              onClick={() => {
                keep(t)
                seek.current?.focus()
              }}
            >
              {s && <Sign d={s.art} />}
              {t === "Do" ? "Actions" : t}
            </button>
          )
        })}
      </div>
      <div className="jumpBody">
        <div className="jumpList" id="jumpList" role="listbox" ref={list}>
          {groups.map((g) => (
            <section key={g.name} role="group" aria-label={g.name}>
              <h3>{g.name}</h3>
              {g.rows.map((r) => {
                const i = line.indexOf(r)
                return (
                  <button
                    key={r.id}
                    id={"jump-" + i}
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === at}
                    style={tint(r)}
                    onPointerMove={() => i !== at && point(i)}
                    onClick={() => open(r)}
                  >
                    <span className="jumpFace">{face(r)}</span>
                    <span>
                      <Name text={r.name} q={q} />
                      <small>{r.line}</small>
                    </span>
                    {r.id === "theme:" + now && <em>On now</em>}
                  </button>
                )
              })}
              {g.more > 0 && only === "All" && q && (
                <button
                  className="jumpMore"
                  tabIndex={-1}
                  onClick={() => {
                    keep((g.name === "Quick actions" ? "Do" : g.name) as Shelf)
                    seek.current?.focus()
                  }}
                >
                  {g.more} more in {g.name}
                </button>
              )}
            </section>
          ))}
          {!line.length && (
            <p>
              Nothing called “{word}”. Try a building, a game, a scene or a
              project.
            </p>
          )}
        </div>
        {pick && (
          <aside className="jumpPeek" style={tint(pick)} aria-hidden>
            <div className={pick.shot ? "" : "plain"}>{face(pick)}</div>
            <h2>{pick.name}</h2>
            <p>{pick.line}</p>
            {mark && <small>{mark}</small>}
            <button tabIndex={-1} onClick={() => open(pick)}>
              {pick.verb}
              <kbd>Enter</kbd>
            </button>
          </aside>
        )}
      </div>
      <div className="jumpKeys" aria-hidden>
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> pick
        </span>
        <span>
          <kbd>Tab</kbd> next shelf
        </span>
        <span>
          <kbd>Esc</kbd> close
        </span>
        <span>{rows.length} things to find</span>
      </div>
    </div>
  )
}
