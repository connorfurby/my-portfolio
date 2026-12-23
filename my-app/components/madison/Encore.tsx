"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import Image from "next/image"
import { Shuffle } from "./icons"
import { current, prints, setPrint, setTheme } from "./themes"
import { offered } from "./quests"

// Closes on a pixel iris, changes the city while nobody can see, and opens at
// the very top of the page on the new one.
export function replay(theme: string, ink: string) {
  const html = document.documentElement
  const top = () => scrollTo({ top: 0, behavior: "instant" })
  const go = () => {
    if (theme !== current.theme.id) setTheme(theme)
    if (ink !== current.print.id) setPrint(ink)
    if (location.hash) history.replaceState(history.state, "", "/")
    ;(document.activeElement as HTMLElement | null)?.blur()
    top()
  }
  if (html.dataset.motion !== "on") return go()
  const iris = document.createElement("div")
  iris.className = "iris"
  iris.setAttribute("aria-hidden", "true")
  document.body.append(iris)
  // A phone still coasting from a flick would drift off the top again, so the
  // page is held there and fresh scrolling waits until the city is back.
  const still = (e: Event) => e.preventDefault(),
    moves = ["wheel", "touchmove"]
  moves.forEach((m) => addEventListener(m, still, { passive: false }))
  let hold = 0
  setTimeout(() => {
    go()
    hold = window.setInterval(top, 40)
  }, 620)
  setTimeout(() => iris.classList.add("open"), 1120)
  setTimeout(() => {
    iris.remove()
    clearInterval(hold)
    top()
    moves.forEach((m) => removeEventListener(m, still))
  }, 1820)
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
// The end of the line: a rack of city prints and a way back to the top of the
// page. The middle print is the one that is picked.
export default function Encore({ title }: { title: string }) {
  const rack = useRef<HTMLDivElement>(null),
    [at, move] = useState(0),
    [ink, dip] = useState("color"),
    [themes, stock] = useState(() => offered([]))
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
      const themes = offered()
      stock(themes)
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
    window.addEventListener("stamped", home)
    const resize = new ResizeObserver(home)
    resize.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener("scroll", queue)
      window.removeEventListener("themechange", home)
      window.removeEventListener("stamped", home)
      resize.disconnect()
    }
  }, [])
  const scene = themes[at] ?? themes[0]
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
              src={"/imgs/themes/" + t.id + ".webp"}
              width={416}
              height={234}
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
      <div className="rollRow">
        <button className="roll" onClick={() => replay(scene.id, ink)}>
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
