"use client"
import World, { Weather } from "./World"
import Journey from "./Journey"
import { useState, useEffect, useRef } from "react"
import { ArrowUpRight, X, Check } from "lucide-react"
import { usePathname } from "next/navigation"
import {
  useTransform,
  motion,
  useReducedMotion,
  useScroll,
} from "framer-motion"
import { Pixel, toolTabs } from "./Pixel"
import { links, stories, resume } from "./stories"
const palettes = [
  ["Wisteria", "#c8b3ff", 0],
  ["Coral", "#ffb297", 35],
  ["Glacier", "#99dffa", -55],
  ["Mint", "#8de9cb", -100],
  ["Rose", "#ffaccd", 12],
] as const
const items = [
  ...links.map(([a, b]) => [a, "/#" + b]),
  ...toolTabs.map(([key, name]) => [name + " · Live tools", "/#tools-" + key]),
  ...stories.map((s) => [s.name, "/work/" + s.slug]),
  ["Résumé", resume],
  ["How it’s built", "/#studio"],
  ["GitHub", "https://github.com/connorfurby"],
]
export default function Navigation() {
  const { scrollYProgress } = useScroll()
  const distance = useTransform(scrollYProgress, [0, 1], ["0vw", "100vw"])
  const reduce = useReducedMotion()
  const nav = useRef<HTMLElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  const path = usePathname()
  const [scrolled, setScroll] = useState(false),
    [menu, open] = useState(false),
    [query, set] = useState(""),
    [active, select] = useState("")
  const appearance = useRef<HTMLDialogElement>(null)
  const [tone, setTone] = useState(0)
  function apply(i: number) {
    const [, color, angle] = palettes[i]
    document.documentElement.style.setProperty("--iris", color)
    document.documentElement.style.setProperty("--tint-angle", angle + "deg")
    setTone(i)
    try {
      localStorage.setItem("madison-tone", String(i))
    } catch {}
  }
  useEffect(() => {
    try {
      const i = Number(localStorage.getItem("madison-tone"))
      if (palettes[i]) apply(i)
    } catch {}
  }, [])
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
      select(
        links
          .filter(
            ([, id]) =>
              (document.getElementById(id)?.getBoundingClientRect().top ??
                Infinity) <
              innerHeight * 0.4,
          )
          .at(-1)?.[1] || "",
      )
    }
    move()
    window.addEventListener("keydown", keys)
    window.addEventListener("scroll", schedule, { passive: true })
    return () => {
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
      <header
        className={"mast " + (menu || scrolled || path !== "/" ? "solid" : "")}
      >
        <div className="wide topbar">
          <a
            className="logo"
            href="/#home"
            onClick={() => open(false)}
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
                className={active === id ? "active" : ""}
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
              <Pixel name="search" /><span>⌘K</span>
            </button>
            <button
              className="tone"
              aria-label="Appearance"
              title="Appearance"
              onClick={() => {
                open(false)
                appearance.current?.showModal()
              }}
            >
              <Pixel name="color" />
            </button>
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
        {path === "/" && (
          <>
            <motion.div
              className="journey"
              style={{ scaleX: scrollYProgress }}
            />
            <motion.div className="pilot" aria-hidden style={{ x: distance }}>
              <i />
            </motion.div>
          </>
        )}
      </header>
      <dialog
        className="palette appearance"
        ref={appearance}
        aria-label="Appearance"
        onClick={(e) => {
          if (e.currentTarget === e.target) appearance.current?.close()
        }}
      >
        <div>
          <h2>Appearance</h2>
          <button
            aria-label="Close appearance"
            onClick={() => appearance.current?.close()}
          >
            <X />
          </button>
          <Weather />
          {palettes.map(([label, color], i) => (
            <button
              key={label}
              className="swatch"
              aria-pressed={tone === i}
              onClick={() => apply(i)}
            >
              <i style={{ background: color }} />
              {label}
              {tone === i && <Check size={19} />}
            </button>
          ))}
        </div>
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
            <a key={n} onClick={() => {
              box.current?.close()
              if (url.startsWith("/#tools-") && location.pathname === "/" && url === "/" + location.hash) {
                document.getElementById("tools")?.scrollIntoView()
              }
            }} href={url}>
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
