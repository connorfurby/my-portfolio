"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import Image from "next/image"
import { Shuffle } from "./icons"
import { current, prints, setPrint, setTheme, themes } from "./themes"

const routes = [
  ["work", "State Street", "Capitol to Camp Randall"],
  ["skills", "Langdon", "The houses to the Bakke"],
] as const
type Route = (typeof routes)[number][0]

// Closes on a pixel iris, changes the city while nobody can see, and opens on
// the first frame of the chosen ride.
function replay(route: Route, theme: string, ink: string) {
  const html = document.documentElement,
    start = document.querySelector<HTMLElement>(".leg-" + route)
  const go = () => {
    if (theme !== current.theme.id) setTheme(theme)
    if (ink !== current.print.id) setPrint(ink)
    if (html.dataset.motion === "on" && start?.offsetHeight)
      scrollTo({
        top: start.getBoundingClientRect().top + scrollY,
        behavior: "instant",
      })
    else scrollTo({ top: 0, behavior: "instant" })
  }
  if (html.dataset.motion !== "on") return go()
  const iris = document.createElement("div")
  iris.className = "iris"
  iris.setAttribute("aria-hidden", "true")
  document.body.append(iris)
  setTimeout(go, 620)
  setTimeout(() => iris.classList.add("open"), 1050)
  setTimeout(() => iris.remove(), 1750)
}
const cards = (el: HTMLElement) =>
  Array.from(el.querySelectorAll<HTMLElement>("button"))
function center(
  el: HTMLElement | null,
  i: number,
  behavior: ScrollBehavior = "smooth",
) {
  const card = el && cards(el)[i]
  if (card)
    el.scrollTo({
      left: card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2,
      behavior,
    })
}
// The end of the line: a rack of city prints, two rides, and a way back to the
// start. The middle print is the one that is picked.
export default function Encore({ title }: { title: string }) {
  const rack = useRef<HTMLDivElement>(null),
    [at, move] = useState(0),
    [route, take] = useState<Route>("skills"),
    [ink, dip] = useState("color")
  useEffect(() => {
    const el = rack.current!
    let frame = 0
    // Prints lean away from the middle, further out the more.
    const lay = () => {
      frame = 0
      const middle = el.scrollLeft + el.clientWidth / 2
      let best = 0,
        gap = 1e9
      cards(el).forEach((card, i) => {
        const d =
          (card.offsetLeft + card.offsetWidth / 2 - middle) / card.offsetWidth
        card.style.setProperty("--o", Math.max(-3, Math.min(3, d)).toFixed(3))
        card.style.setProperty("--a", Math.min(3, Math.abs(d)).toFixed(3))
        if (Math.abs(d) < gap) {
          gap = Math.abs(d)
          best = i
        }
      })
      move(best)
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(lay)
    }
    const home = () => {
      dip(current.print.id)
      center(
        el,
        Math.max(
          0,
          themes.findIndex((t) => t.id === current.theme.id),
        ),
        "instant",
      )
      queue()
    }
    home()
    el.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("themechange", home)
    const resize = new ResizeObserver(home)
    resize.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener("scroll", queue)
      window.removeEventListener("themechange", home)
      resize.disconnect()
    }
  }, [])
  const scene = themes[at]
  return (
    <section className="encore" aria-label="Change the scene and ride again">
      <h3>{title}</h3>
      <div className="rack" ref={rack} role="group" aria-label="Scene">
        {themes.map((t, i) => (
          <button
            key={t.id}
            aria-pressed={i === at}
            aria-label={t.name}
            onClick={() => center(rack.current, i)}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible"))
                center(rack.current, i)
            }}
            style={{ "--o": i, "--a": Math.min(3, i) } as CSSProperties}
          >
            <Image
              src={"/imgs/themes/" + t.id + ".png"}
              width={208}
              height={117}
              unoptimized
              alt=""
            />
          </button>
        ))}
      </div>
      <p className="picked" aria-live="polite">
        <b>{scene.name}</b>
        <span>{scene.note}</span>
      </p>
      <div className="dips" role="group" aria-label="Print">
        {prints.map((p) => (
          <button
            key={p.id}
            aria-label={p.name}
            title={p.name}
            aria-pressed={ink === p.id}
            onClick={() => dip(p.id)}
          >
            {(p.tones.length
              ? p.tones.slice(-4)
              : ["93529e", "f57e91", "ffb47e", "fff6c6"]
            ).map((c) => (
              <i key={c} style={{ background: "#" + c }} />
            ))}
          </button>
        ))}
      </div>
      <div className="rides" role="group" aria-label="Ride">
        {routes.map(([id, name, note]) => (
          <button key={id} aria-pressed={route === id} onClick={() => take(id)}>
            <b>{name}</b>
            <span>{note}</span>
          </button>
        ))}
      </div>
      <div className="rollRow">
        <button className="roll" onClick={() => replay(route, scene.id, ink)}>
          <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
            <path d="M1 0h2v1h2v1h2v1h1v1h1v1H8v1H7v1H5v1H3v1H1z" />
          </svg>
          Ride again
        </button>
        <button
          className="chance"
          onClick={() => {
            let i = at
            while (i === at) i = Math.floor(Math.random() * themes.length)
            center(rack.current, i)
          }}
        >
          <Shuffle size={20} /> Surprise me
        </button>
      </div>
    </section>
  )
}
