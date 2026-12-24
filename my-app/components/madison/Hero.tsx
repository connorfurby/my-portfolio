"use client"
import { useEffect, useState, useRef } from "react"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  ArrowUpRight,
  MapPin,
  Pause,
  Play,
  Code2,
  Shuffle,
  X,
  Moon,
  Sun,
  Github,
  Linkedin,
  Mail,
} from "./icons"
import dynamic from "next/dynamic"
import { flight } from "./flight"
import Fireworks from "./Fireworks"
import PlayStrip from "./PlayStrip"
import { stories } from "./stories"
import { current, type Report } from "./themes"
const Blueprint = dynamic(() => import("./Blueprint"))
function pref(key: string, value?: string) {
  try {
    if (value !== undefined) localStorage.setItem(key, value)
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const locations = [
  [0.585, 265],
  [0.752, 215],
  [0.876, 284],
]

function regatta(reverse: boolean) {
  return (
    <svg
      className={reverse ? "boat returning" : "boat"}
      viewBox="0 0 42 38"
      shapeRendering="crispEdges"
      aria-hidden
    >
      <path d="M1 29H38L33 33H8Z" fill="#14102b" />
      <path d="M21 2V31" stroke="#201535" strokeWidth="2" />
      <path d="M19 3L4 26H19Z" fill="#ffce9d" />
      <path d="M23 8V26H34Z" fill="#f49982" />
      <path d="M20 1H28L20 4Z" fill="#ef8478" />
      <path d="M3 35H33M14 37H29" stroke="#ffc793" opacity=".75" />
    </svg>
  )
}
export default function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null),
    area = useRef<HTMLElement>(null)
  const [visible, see] = useState(false),
    [running, play] = useState(false),
    [night, darken] = useState(false),
    [studio, inspect] = useState(false),
    [seed, shuffle] = useState(42),
    [clock, tick] = useState(""),
    [outside, feel] = useState<Report | null>(null),
    [pick, highlight] = useState(-1),
    [selection, select] = useState(-1),
    [lost, lose] = useState(false),
    [flat, ground] = useState(false)
  // Without WebGL the painted skyline stays put.
  useEffect(() => {
    const fail = () => ground(true)
    if (document.documentElement.dataset.flight === "off") fail()
    window.addEventListener("flightless", fail)
    return () => window.removeEventListener("flightless", fail)
  }, [])
  useEffect(() => {
    flight.night = night
    flight.wake()
  }, [night])
  const reduce = useReducedMotion()
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)")
    const change = () => play(!mq.matches && pref("motion") !== "off")
    change()
    mq.addEventListener("change", change)
    const watch = new IntersectionObserver(([e]) => see(e.isIntersecting))
    watch.observe(area.current!)
    function check() {
      const open = location.hash === "#studio"
      inspect(open)
      select(-1)
      if (open) {
        window.scrollTo(0, 0)
        requestAnimationFrame(() =>
          area.current
            ?.querySelector<HTMLButtonElement>(".studio button")
            ?.focus({ preventScroll: true }),
        )
      }
    }
    function key(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        !document.querySelector("dialog[open],.burger[aria-expanded=true]")
      ) {
        select(-1)
        if (location.hash === "#studio") location.hash = "home"
      }
    }
    check()
    window.addEventListener("hashchange", check)
    window.addEventListener("keydown", key)
    const time = () => {
      const now = new Date()
      const opts = { timeZone: "America/Chicago" }
      tick(
        now.toLocaleTimeString("en-US", {
          ...opts,
          hour: "numeric",
          minute: "2-digit",
        }),
      )
      const h = Number(
        new Intl.DateTimeFormat("en-US", {
          ...opts,
          hour: "2-digit",
          hourCycle: "h23",
        }).format(now),
      )
      darken(
        pref("sky")
          ? pref("sky") === "night"
          : current.theme.id === "dusk" && (h >= 21 || h < 6),
      )
    }
    // A newly picked theme starts at its own time of day.
    const themed = (e: Event) => {
      if ((e as CustomEvent).detail)
        try {
          localStorage.removeItem("sky")
        } catch {}
      time()
    }
    time()
    window.addEventListener("themechange", themed)
    const leaving = new AbortController()
    fetch("/api/weather", { signal: leaving.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((w) => w && feel(w))
      .catch(() => {})
    const interval = setInterval(time, 15000)
    const c = canvas.current!
    function loss(e: Event) {
      e.preventDefault()
      lose(true)
    }
    function revive() {
      lose(false)
    }
    c.addEventListener("webglcontextlost", loss)
    c.addEventListener("webglcontextrestored", revive)
    return () => {
      clearInterval(interval)
      leaving.abort()
      window.removeEventListener("themechange", themed)
      watch.disconnect()
      mq.removeEventListener("change", change)
      window.removeEventListener("hashchange", check)
      window.removeEventListener("keydown", key)
      c.removeEventListener("webglcontextlost", loss)
      c.removeEventListener("webglcontextrestored", revive)
    }
  }, [])
  useEffect(() => {
    if (!running || !visible || studio || lost) return
    let dispose: (() => void) | undefined,
      live = true
    const pic = new Image()
    pic.src = "/madison.png"
    Promise.all([import("./water"), pic.decode()])
      .then(([{ drawLake }]) => {
        if (live && canvas.current) dispose = drawLake(canvas.current, pic)
      })
      .catch(() => {})
    return () => {
      live = false
      dispose?.()
    }
  }, [running, visible, studio, lost])
  useEffect(() => {
    document.documentElement.dataset.motion = running ? "on" : "off"
    window.dispatchEvent(new window.Event("scenechange"))
  }, [running])
  const pin = selection >= 0 ? selection : pick
  return (
    <div
      id="home"
      className={
        "heroTrack" +
        (running && !studio ? " extended" : "") +
        (flat ? " flat" : "")
      }
    >
      <section
        ref={area}
        className={
          "hero " +
          (night ? "night " : "") +
          (studio ? "inspecting " : "") +
          (running && visible ? "playing" : "")
        }
      >
        <div className="sceneFrame">
          <div className="landscape">
            <canvas
              ref={canvas}
              width={960}
              height={540}
              aria-hidden={!running || studio}
              role={running && !studio ? "button" : undefined}
              tabIndex={running && !studio ? 0 : -1}
              aria-label="Launch fireworks over Madison"
              data-pick={locations[pin]?.[0] || 0}
              onClick={() => select(-1)}
            />
            {!studio && (
              <>
                {running && visible && <Fireworks source={canvas.current} />}
                <i className="meteor" />
                <i className="meteor second" />
                {regatta(false)}
                {regatta(true)}
                {locations.map(([x, y], i) => (
                  <button
                    key={x}
                    className="pin"
                    aria-label={"Preview " + stories[i].name}
                    aria-expanded={selection === i}
                    style={{ left: x * 100 + "%", top: (y - 17) / 5.4 + "%" }}
                    onFocus={() => highlight(i)}
                    onBlur={() => highlight(-1)}
                    onMouseEnter={() => highlight(i)}
                    onMouseLeave={() => highlight(-1)}
                    onClick={() => select(selection === i ? -1 : i)}
                  >
                    <span>{stories[i].name}</span>
                    <i />
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
        <AnimatePresence>
          {selection >= 0 && !studio && (
            <motion.div
              className="previewLink"
              key={selection}
              initial={{ opacity: 0, y: reduce ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <a href={"/work/" + stories[selection].slug}>
                {stories[selection].name}
                <ArrowUpRight size={19} />
              </a>
              <button
                onClick={() => select(-1)}
                aria-label="Close project preview"
              >
                <X size={19} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        {studio && <Blueprint seed={seed} />}
        <div className="wide heroBody">
          {studio ? (
            <div className="intro studio">
              <h1>Under the hood</h1>
              <p>
                My first skyline was a Java project. I built this version around
                the Capitol. Turn it with the slider, or change the seed to
                redraw the blocks.
              </p>
              <p>
                The flight between sections uses real building footprints from
                OpenStreetMap, painted in the skyline’s own palette. Tap the
                water for ripples or the sky for fireworks.{" "}
                <a href="/built">Read how the city works</a>.
              </p>
              <div className="actions">
                <button className="primary" onClick={() => shuffle(seed + 137)}>
                  Change seed <Shuffle size={17} />
                </button>
                <a href="#home">
                  <X size={18} /> Close
                </a>
              </div>
              <output>Seed {seed}</output>
            </div>
          ) : (
            <div className="intro">
              <h1 aria-label="Connor Furby">
                {["Connor", "Furby"].map((word, i) => (
                  <span className="word" key={word} aria-hidden>
                    {word.split("").map((letter, j) => (
                      <span
                        key={j}
                        style={{ animationDelay: (j + i * 6) * 38 + "ms" }}
                      >
                        {letter}
                      </span>
                    ))}
                    {i === 1 && <b>.</b>}
                  </span>
                ))}
              </h1>
              <div className="role">
                <span>Software engineer</span>
                <i /> UW–Madison
              </div>
              <p>
                My 2026 portfolio is a walk through Madison. Scroll for my work,
                {running && !flat
                  ? " or jump in and play."
                  : " street by street."}
              </p>
              <div className="actions">
                <motion.a
                  whileTap={{ scale: 0.96 }}
                  href="#work"
                  className="primary"
                  onClick={(e) => {
                    // The city shows people round by itself. Without it, this
                    // goes to the first section instead.
                    if (!running || flat) return
                    e.preventDefault()
                    window.dispatchEvent(
                      new CustomEvent("explore", { detail: "tour" }),
                    )
                  }}
                >
                  Start walking{" "}
                  {running && !flat ? (
                    <Play size={18} />
                  ) : (
                    <svg
                      aria-hidden
                      className="drop"
                      viewBox="0 0 9 10"
                      width="18"
                      height="20"
                      fill="currentColor"
                      shapeRendering="crispEdges"
                    >
                      <path
                        d="M0 0h2v2H0zm2 2h2v2H2zm2 2h1v2H4zm1-2h2v2H5zm2-2h2v2H7z"
                        id="chevron"
                      />
                      <use href="#chevron" y="4" />
                    </svg>
                  )}
                </motion.a>
                <a className="talk" href="#contact">
                  Get in touch <ArrowUpRight size={17} />
                </a>
              </div>
              {running && !flat && <PlayStrip />}
              <div className="socials">
                <a href="https://github.com/connorfurby" aria-label="GitHub">
                  <Github />
                </a>
                <a
                  href="https://www.linkedin.com/in/connorfurby/"
                  aria-label="LinkedIn"
                >
                  <Linkedin />
                </a>
                <a href="mailto:cfurby@wisc.edu" aria-label="Email Connor">
                  <Mail />
                </a>
              </div>
            </div>
          )}
        </div>
        <div className="wide hud">
          <span>
            <MapPin size={15} /> Madison, WI <i />
            {clock}
            {outside && (
              <>
                <i />
                {outside.temp}° <em>{outside.sky}</em>
              </>
            )}
          </span>
          <div>
            {!studio && (
              <>
                <button
                  title={running ? "Pause animation" : "Play animation"}
                  aria-label={running ? "Pause animation" : "Play animation"}
                  onClick={() => {
                    pref("motion", running ? "off" : "on")
                    play(!running)
                  }}
                >
                  {running ? <Pause /> : <Play />}
                </button>
                <button
                  aria-label="Night sky"
                  title="Toggle night sky"
                  aria-pressed={night}
                  onClick={() => {
                    pref("sky", night ? "dusk" : "night")
                    darken(!night)
                  }}
                >
                  {night ? <Sun /> : <Moon />}
                </button>
              </>
            )}
            <a className="inspect" href={studio ? "#home" : "/built"}>
              <Code2 />
              {studio ? "Back to scene" : "How it’s built"}
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
