"use client"
import World from "./World"
import Scenes, { PrintFilter } from "./Scenes"
import Mixer from "./Mixer"
import { setTheme, themes } from "./themes"
import Journey from "./Journey"
import { useState, useEffect, useRef } from "react"
import { ArrowUpRight, X } from "./icons"
import { usePathname } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { Pixel, toolTabs } from "./Pixel"
import { links, resume, rideOnly, stories } from "./stories"
import { riding } from "./flight"
const items = [
  ...links.map(([a, b]) => [a, "/#" + b]),
  ...toolTabs.map(([key, name]) => [name + " · Live tools", "/#tools-" + key]),
  ...stories.map((s) => [s.name, "/work/" + s.slug]),
  ["60-second tour", "#go-tour"],
  ["Free roam", "#go-roam"],
  ["Send a postcard", "#go-card"],
  ["Passport", "#go-passport"],
  ["Game: Field goal", "#go-game:kick"],
  ["Jukebox: my Spotify playlists", "#go-juke"],
  ["Game: Ice boat", "#go-game:sail"],
  ["Game: Mt. Mendota", "#go-game:wall"],
  ["Game: Shoot around", "#go-game:hoops"],
  ["Game: Keep it up", "#go-game:serve"],
  ["Game: The scoop line", "#go-game:scoop"],
  ["Game: Bone dig", "#go-game:dig"],
  ["Goose patrol", "#go-roam:out-geese"],
  ["Blown away: catch the papers", "#go-roam:out-papers"],
  ["Lunch rush", "#go-roam:out-lunch"],
  ["Photo walk", "#go-roam:out-photos"],
  ["Hill sprint", "#go-roam:out-sprint"],
  ["Disc golf", "#go-roam:out-discs"],
  ["Game: Off the pier", "#go-game:fish"],
  ["Game: Crew at dawn", "#go-game:row"],
  ["Ask Madison a question", "#go-ask"],
  ["I’m hiring: a tour for one job", "#go-ask:job"],
  ["A day at UW", "#go-roam:day"],
  ["Drive around Madison", "#go-drive:moped"],
  ["Race the last ten people", "#go-drive:state"],
  ["Skydive onto Bascom Hill", "#go-dive"],
  ["Snowball fight", "#go-fight"],
  ["Time machine", "#go-time"],
  ["Observatory telescope", "#go-scope"],
  ["X-ray the city", "#go-xray"],
  ["Photo mode", "#go-photo"],
  ["Paint the wall", "#go-mural"],
  ["Flamingo guestbook", "#go-flamingos"],
  ["Play the Carillon", "#go-carillon"],
  ["Campus radio", "#go-radio"],
  ["Build a town", "#go-build"],
  ["How I built Madison", "/built"],
  ["Easter eggs", "/#eggs"],
  ["Sound and music", "#sound"],
  ["Résumé", resume],
  ["The painted skyline", "/#studio"],
  ["GitHub", "https://github.com/connorfurby"],
  ...themes
    .filter((t) => t.id !== "bucky")
    .map((t) => ["Theme: " + t.name, "#theme-" + t.id]),
]
export default function Navigation() {
  const reduce = useReducedMotion()
  const nav = useRef<HTMLElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  const path = usePathname()
  const [scrolled, setScroll] = useState(false),
    [menu, open] = useState(false),
    [query, set] = useState(""),
    [active, select] = useState("")
  const appearance = useRef<HTMLDialogElement>(null)
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!menu) return
    const node = nav.current!
    node.querySelector("a")?.focus()
    const outside = (e: Event) => {
      if (
        !node.contains(e.target as Node) &&
        !trigger.current?.contains(e.target as Node)
      )
        open(false)
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
    }
  }, [menu])
  function launch() {
    open(false)
    set("")
    box.current?.showModal()
    box.current?.querySelector("input")?.focus()
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        if (box.current?.open) box.current.close()
        else if (document.querySelector("dialog[open]")) return
        else launch()
      }
      if (
        e.key === "Escape" &&
        trigger.current?.getAttribute("aria-expanded") === "true"
      ) {
        open(false)
        trigger.current.focus()
      }
    }
    let frame = 0
    function schedule() {
      if (!frame) frame = requestAnimationFrame(move)
    }
    function move() {
      frame = 0
      setScroll(scrollY > 44)
      // On a ride the boards say where we are.
      if (path === "/" && riding()) return
      select(
        links
          .filter(
            ([, id]) =>
              !rideOnly.includes(id) &&
              (document.getElementById(id)?.getBoundingClientRect().top ??
                Infinity) <
                innerHeight * 0.4,
          )
          .at(-1)?.[1] || "",
      )
    }
    const stop = (e: Event) => select((e as CustomEvent<string>).detail)
    move()
    window.addEventListener("stop", stop)
    window.addEventListener("keydown", keys)
    window.addEventListener("scroll", schedule, { passive: true })
    return () => {
      window.removeEventListener("stop", stop)
      window.removeEventListener("keydown", keys)
      window.removeEventListener("scroll", schedule)
      cancelAnimationFrame(frame)
    }
  }, [path])
  const choices = items.filter(([name]) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <>
      <Journey path={path} />
      <World path={path} />
      <PrintFilter />
      <header
        className={"mast " + (menu || scrolled || path !== "/" ? "solid" : "")}
      >
        <div className="wide topbar">
          <a
            className="logo"
            href="/#home"
            onClick={() => {
              open(false)
              window.dispatchEvent(new Event("logotap"))
            }}
            aria-label="Connor Furby home"
          >
            <span />
          </a>
          <nav
            ref={nav}
            id="site-links"
            aria-label="Main navigation"
            className={menu ? "shown" : ""}
          >
            {links.map(([label, id]) => (
              <a
                key={id}
                aria-current={active === id ? "location" : undefined}
                className={
                  (active === id ? "active " : "") +
                  (rideOnly.includes(id) ? "rideOnly" : "")
                }
                onClick={() => open(false)}
                href={"/#" + id}
              >
                {label}
                {active === id && (
                  <motion.span
                    className="navLine"
                    layoutId="navActive"
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 410, damping: 38 }
                    }
                  />
                )}
              </a>
            ))}
          </nav>
          <div className="navActions">
            <button
              className="cmd"
              aria-label="Open command palette"
              onClick={launch}
            >
              <Pixel name="search" />
              <span>⌘K</span>
            </button>
            <button
              className="tone compass"
              aria-label="Explore: tour, free roam, games and more"
              title="Explore"
              onClick={() => {
                open(false)
                if (path === "/")
                  window.dispatchEvent(
                    new CustomEvent("explore", { detail: "menu" }),
                  )
                else location.href = "/"
              }}
            >
              <Pixel name="compass" />
            </button>
            <button
              className="tone"
              aria-label="Change the city theme"
              title="Change the city theme"
              onClick={() => {
                open(false)
                appearance.current?.showModal()
                // Focus the panel, not its first button, so no ring appears
                // until someone uses the keyboard.
                appearance.current?.focus()
              }}
            >
              <Pixel name="color" />
            </button>
            <Mixer />
            <a
              className="resume"
              target="_blank"
              rel="noreferrer"
              href={resume}
            >
              Resume <Pixel name="arrow" />
            </a>
            <button
              ref={trigger}
              aria-controls="site-links"
              className="burger"
              aria-label="Toggle menu"
              aria-expanded={menu}
              onClick={() => open(!menu)}
            >
              <Pixel name={menu ? "close" : "menu"} />
            </button>
          </div>
        </div>
      </header>
      <dialog
        className="palette appearance"
        ref={appearance}
        aria-label="City theme"
        tabIndex={-1}
        onClick={(e) => {
          if (e.currentTarget === e.target) appearance.current?.close()
        }}
      >
        <Scenes close={() => appearance.current?.close()} />
      </dialog>
      <dialog
        className="palette"
        aria-label="Jump to"
        ref={box}
        onClick={(e) => {
          if (e.target === box.current) box.current.close()
        }}
      >
        <div>
          <input
            placeholder="Jump to a page or project…"
            aria-label="Search pages"
            value={query}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") box.current?.querySelector("a")?.click()
            }}
          />
          <button aria-label="Close" onClick={() => box.current?.close()}>
            <X />
          </button>
          {choices.map(([n, url]) => (
            <a
              key={n}
              onClick={(e) => {
                box.current?.close()
                if (url === "#sound") {
                  e.preventDefault()
                  document.querySelector<HTMLElement>(".soundKey")?.click()
                  return
                }
                if (url.startsWith("#go-")) {
                  e.preventDefault()
                  const detail = url.slice(4)
                  if (location.pathname === "/")
                    window.dispatchEvent(new CustomEvent("explore", { detail }))
                  else location.href = "/#" + detail
                  return
                }
                if (url.startsWith("#theme-")) {
                  e.preventDefault()
                  setTheme(url.slice(7))
                  return
                }
                if (url === "/#eggs" && location.pathname === "/") {
                  e.preventDefault()
                  window.dispatchEvent(new Event("eggs"))
                  return
                }
                if (
                  url.startsWith("/#tools-") &&
                  location.pathname === "/" &&
                  url === "/" + location.hash
                ) {
                  document.getElementById("tools")?.scrollIntoView()
                }
              }}
              href={url}
            >
              {n}
              <ArrowUpRight size={18} />
            </a>
          ))}
          {!choices.length && <p>No matches. Try “work”.</p>}
        </div>
      </dialog>
    </>
  )
}
