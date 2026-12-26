"use client"
import { Mark, send } from "./kitbag"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight, Shuffle, X } from "./icons"
import { replay } from "./Encore"
import {
  current,
  goLive,
  groups,
  prints,
  setPrint,
  setTheme,
  type Report,
} from "./themes"
import { offered } from "./quests"
const accents = [
  ["Theme", "", 0],
  ["Wisteria", "#c8b3ff", 0],
  ["Coral", "#ffb297", 35],
  ["Glacier", "#99dffa", -55],
  ["Mint", "#8de9cb", -100],
  ["Rose", "#ffaccd", 12],
] as const

// A stage select. The city itself is the preview: it stays in sight above the
// panel and changes the moment a card is picked.
const pages = ["City", "Print", "Accent"]
const Play = () => (
  <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
    <path d="M1 0h2v1h2v1h2v1h1v1h1v1H8v1H7v1H5v1H3v1H1z" />
  </svg>
)
const still = () =>
  document.documentElement.dataset.motion === "on" ? "smooth" : "instant"
export default function Scenes({ close }: { close: () => void }) {
  const [scene, pick] = useState("dusk"),
    [ink, print] = useState("color"),
    [live, follow] = useState(false),
    [report, tell] = useState<Report | null>(null),
    [trouble, fail] = useState(false),
    [accent, tint] = useState(0),
    [page, turn] = useState(0),
    // Whatever the pointer is over, so its story can be read before choosing.
    [over, hover] = useState(""),
    [themes, stock] = useState(() => offered([])),
    // On a phone: a short strip under the city, or the whole screen of them.
    [full, fill] = useState(false),
    // On a big screen it stands down the side, with everything on one page.
    [wide, spread] = useState(false),
    [liked, like] = useState<string[]>([]),
    [group, narrow] = useState<string>("all"),
    [rolling, roll] = useState(false)
  useEffect(() => {
    const q = matchMedia("(min-width: 801px) and (min-aspect-ratio: 1/1)"),
      see = () => spread(q.matches)
    see()
    q.addEventListener("change", see)
    try {
      const v = JSON.parse(localStorage.getItem("madison-liked") ?? "[]")
      if (Array.isArray(v)) like(v)
    } catch {}
    return () => q.removeEventListener("change", see)
  }, [])
  const heart = (id: string) => {
    const next = liked.includes(id)
      ? liked.filter((v) => v !== id)
      : [...liked, id]
    like(next)
    try {
      localStorage.setItem("madison-liked", JSON.stringify(next))
    } catch {}
  }
  const sheet = useRef<HTMLDivElement>(null),
    strip = useRef<HTMLDivElement>(null),
    pull = useRef({ id: -1, y: 0, at: 0 })
  function color(i: number) {
    const [, hex, angle] = accents[i],
      html = document.documentElement
    if (hex) html.style.setProperty("--iris", hex)
    else html.style.setProperty("--iris", "var(--theme-iris, #c8b3ff)")
    html.style.setProperty("--tint-angle", angle + "deg")
    html.toggleAttribute("data-tint", !!angle)
    tint(i)
    try {
      localStorage.setItem("madison-accent", String(i))
    } catch {}
  }
  useEffect(() => {
    const read = () => {
      pick(current.theme.id)
      print(current.print.id)
      follow(current.live)
      hover("")
      stock(offered())
    }
    read()
    window.addEventListener("themechange", read)
    window.addEventListener("stamped", read)
    try {
      const saved = Number(localStorage.getItem("madison-accent") ?? 0)
      color(accents[saved] ? saved : 0)
    } catch {}
    return () => {
      window.removeEventListener("themechange", read)
      window.removeEventListener("stamped", read)
    }
  }, [])
  // Brings a card to the middle of the strip, or a group to its start.
  function bring(el: Element | null | undefined, middle = true) {
    const box = strip.current
    if (!box || !el) return
    const a = el.getBoundingClientRect(),
      b = box.getBoundingClientRect(),
      sideways =
        !box.classList.contains("wall") && box.scrollWidth > box.clientWidth + 4
    box.scrollBy({
      left: sideways
        ? a.left - b.left - (middle ? (b.width - a.width) / 2 : 20)
        : 0,
      top: sideways
        ? 0
        : a.top - b.top - (middle ? (b.height - a.height) / 2 : 8),
      behavior: still(),
    })
  }
  const card = (id: string) =>
    strip.current?.querySelector<HTMLElement>(`[data-scene="${id}"]`)
  // The one that is on is always in view, however it was turned on.
  useEffect(() => {
    bring(card(scene))
  }, [scene, page, full])
  useEffect(() => {
    const panel = sheet.current?.closest("dialog")
    if (!panel) return
    const watch = new MutationObserver(() => {
      if (panel.open) requestAnimationFrame(() => bring(card(current.theme.id)))
    })
    watch.observe(panel, { attributeFilter: ["open"] })
    return () => watch.disconnect()
  }, [])
  // The city above the sheet can be swiped from one scene to the next.
  const go = useRef(step)
  go.current = step
  useEffect(() => {
    const panel = sheet.current?.closest("dialog")
    if (!panel) return
    let from: [number, number] | null = null,
      swiped = false
    const down = (e: PointerEvent) => {
        swiped = false
        from = e.target === panel ? [e.clientX, e.clientY] : null
      },
      up = (e: PointerEvent) => {
        if (!from) return
        const x = e.clientX - from[0],
          y = e.clientY - from[1]
        from = null
        if (Math.abs(x) < 40 || Math.abs(x) < Math.abs(y)) return
        swiped = true
        go.current(x < 0 ? 1 : -1)
      },
      click = (e: MouseEvent) => {
        if (!swiped) return
        swiped = false
        e.stopPropagation()
      }
    panel.addEventListener("pointerdown", down)
    panel.addEventListener("pointerup", up)
    panel.addEventListener("click", click, true)
    return () => {
      panel.removeEventListener("pointerdown", down)
      panel.removeEventListener("pointerup", up)
      panel.removeEventListener("click", click, true)
    }
  }, [])
  // A plain mouse wheel runs the strip sideways.
  useEffect(() => {
    const box = strip.current
    if (!box) return
    const roll = (e: WheelEvent) => {
      if (box.scrollWidth <= box.clientWidth + 4) return
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      e.preventDefault()
      box.scrollLeft += e.deltaY
    }
    box.addEventListener("wheel", roll, { passive: false })
    return () => box.removeEventListener("wheel", roll)
  }, [page])
  function shuffle() {
    const rest = themes.filter((t) => t.id !== scene)
    setTheme(rest[Math.floor(Math.random() * rest.length)].id)
  }
  const told =
      themes.find((t) => t.id === over) ??
      themes.find((t) => t.id === scene) ??
      themes[0],
    number = themes.indexOf(told) + 1
  function step(by: number) {
    const at = themes.findIndex((t) => t.id === scene),
      to = themes[(at + by + themes.length) % themes.length].id
    setTheme(to)
    card(to)?.focus({ preventScroll: true })
  }
  // One after another, for as long as this is open.
  useEffect(() => {
    if (!rolling) return
    const t = setInterval(() => {
      if (!sheet.current?.closest("dialog")?.open) return roll(false)
      go.current(1)
    }, 9000)
    return () => clearInterval(t)
  }, [rolling])
  function drop(e: React.PointerEvent, done: boolean) {
    const p = pull.current,
      panel = sheet.current?.closest("dialog")
    if (p.id !== e.pointerId || !panel) return
    const by = e.clientY - p.y,
      y = Math.max(0, by)
    if (!done) {
      panel.style.transition = "none"
      panel.style.translate = "0 " + y + "px"
      return
    }
    p.id = -1
    panel.style.transition = panel.style.translate = ""
    if (by < -30) return fill(true)
    if (y > 60 || (y > 24 && y / (e.timeStamp - p.at) > 0.6))
      if (full) fill(false)
      else close()
  }
  return (
    <div className="scenes" ref={sheet} data-full={full || undefined}>
      <header
        className="sheetTop"
        onPointerDown={(e) => {
          if (
            e.pointerType === "mouse" ||
            (e.target as HTMLElement).closest("button")
          )
            return
          e.currentTarget.setPointerCapture(e.pointerId)
          pull.current = { id: e.pointerId, y: e.clientY, at: e.timeStamp }
        }}
        onPointerMove={(e) => drop(e, false)}
        onPointerUp={(e) => drop(e, true)}
        onPointerCancel={(e) => drop(e, true)}
      >
        <i className="grab" aria-hidden />
        <Image
          className="sceneHero"
          src={"/imgs/themes/" + told.id + ".webp"}
          width={416}
          height={234}
          unoptimized
          alt=""
        />
        <div className="sceneTold" aria-live="polite">
          <h2>
            {told.name}
            <span>
              {number} of {themes.length}
            </span>
          </h2>
          <p>
            {told.note}. <b>Look for:</b> {told.look[0].toLowerCase()}
            {told.look.slice(1)}.
          </p>
        </div>
        <div className="sceneStep">
          <button aria-label="Previous scene" onClick={() => step(-1)}>
            <ChevronLeft size={20} />
          </button>
          <button aria-label="Next scene" onClick={() => step(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
        <button className="shut" aria-label="Close scenes" onClick={close}>
          <X size={20} />
        </button>
      </header>
      <div className="sceneBar">
        {wide && (
          <div className="sceneSift" role="group" aria-label="Which scenes">
            {[
              ["all", "All"],
              ...(liked.length ? [["liked", "Liked"]] : []),
              ...groups,
            ].map(([id, name]) => (
              <button
                key={id}
                aria-pressed={group === id}
                onClick={() => {
                  narrow(id)
                  strip.current?.scrollTo({ top: 0 })
                }}
              >
                {name}
              </button>
            ))}
          </div>
        )}
        <div className="sheetTabs" role="tablist" aria-label="What to change">
          {pages.map((name, i) => (
            <button
              key={name}
              role="tab"
              id={"look-" + i}
              aria-controls="look-page"
              aria-selected={page === i}
              tabIndex={page === i ? 0 : -1}
              onClick={() => turn(i)}
              onKeyDown={(e) => {
                const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
                if (!by) return
                const to = (i + by + pages.length) % pages.length
                turn(to)
                document.getElementById("look-" + to)?.focus()
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {page === 0 && (
          <button
            className="sceneAll"
            aria-expanded={full}
            onClick={() => fill(!full)}
          >
            {full ? "Fewer" : "See all"}
          </button>
        )}
        {page === 0 && (
          <div className="sceneJump" role="group" aria-label="Jump to a group">
            {groups.map(([id, name]) => (
              <button
                key={id}
                data-here={told.group === id}
                onClick={() =>
                  bring(
                    strip.current?.querySelector(`[data-group="${id}"]`),
                    false,
                  )
                }
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      <div
        className={"sheetBody" + (wide ? " wall" : page ? "" : " strip")}
        role="tabpanel"
        id="look-page"
        aria-labelledby={"look-" + page}
        key={page}
        ref={strip}
      >
        {(page === 0 || wide) &&
          (wide && group === "liked"
            ? ([["liked", "Liked"]] as const)
            : groups.filter(([id]) => !wide || group === "all" || group === id)
          ).map(([id, name]) => (
            <section key={id} data-group={id} aria-label={name}>
              <h3>{name}</h3>
              <div className="sceneGrid">
                {themes
                  .filter((t) =>
                    id === "liked" ? liked.includes(t.id) : t.group === id,
                  )
                  .map((t) => (
                    <div className="sceneCard" key={t.id}>
                      <button
                        data-scene={t.id}
                        aria-pressed={scene === t.id}
                        onClick={() => setTheme(t.id)}
                        onPointerEnter={(e) =>
                          e.pointerType === "mouse" && hover(t.id)
                        }
                        onPointerLeave={() => hover("")}
                        onKeyDown={(e) => {
                          const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
                          if (!by) return
                          e.preventDefault()
                          step(by)
                        }}
                        style={{ "--c": t.iris } as CSSProperties}
                      >
                        <Image
                          src={"/imgs/themes/" + t.id + ".webp"}
                          width={416}
                          height={234}
                          unoptimized
                          alt=""
                        />
                        <b>{t.name}</b>
                      </button>
                      <button
                        className="sceneLike"
                        aria-pressed={liked.includes(t.id)}
                        aria-label={"Like " + t.name}
                        onClick={() => heart(t.id)}
                      >
                        <svg
                          viewBox="0 0 9 8"
                          shapeRendering="crispEdges"
                          aria-hidden
                        >
                          <path d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z" />
                        </svg>
                      </button>
                    </div>
                  ))}
              </div>
            </section>
          ))}
        {wide && group === "all" && <h3 className="wallHead">Print</h3>}
        {(wide ? group === "all" : page === 1) && (
          <div className="inkRow" role="group" aria-label="Print">
            {prints.map((p) => (
              <button
                key={p.id}
                aria-pressed={ink === p.id}
                onClick={() => setPrint(p.id)}
              >
                <span aria-hidden>
                  {(p.tones.length
                    ? p.tones
                    : ["2a2153", "93529e", "f57e91", "ffb47e", "fff6c6"]
                  ).map((c) => (
                    <i key={c} style={{ background: "#" + c }} />
                  ))}
                </span>
                {p.name}
              </button>
            ))}
          </div>
        )}
        {wide && group === "all" && <h3 className="wallHead">Accent color</h3>}
        {(wide ? group === "all" : page === 2) && (
          <div className="accentRow" role="group" aria-label="Accent color">
            {accents.map(([name, hex], i) => (
              <button
                key={name}
                aria-pressed={accent === i}
                onClick={() => color(i)}
              >
                <i
                  style={{ background: hex || "var(--theme-iris, #c8b3ff)" }}
                />
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      <footer className="sheetEnd">
        <button
          className="sceneLive"
          aria-pressed={live}
          onClick={async () => {
            if (live) return setTheme(scene)
            const w = await goLive()
            tell(w)
            fail(!w)
          }}
        >
          <i />
          <span aria-live="polite">
            {trouble
              ? "Weather didn’t load"
              : live && report
                ? report.temp + "°F, " + report.sky
                : "Live weather"}
          </span>
        </button>
        <button
          className="sceneRoll"
          aria-pressed={rolling}
          onClick={() => {
            roll(!rolling)
            if (!rolling) step(1)
          }}
        >
          <i />
          <span>Slideshow</span>
        </button>
        <button className="sceneShuffle" onClick={shuffle}>
          <Shuffle size={20} /> <span>Surprise me</span>
        </button>
        <button
          className="sceneWalk"
          onClick={() => {
            close()
            if (location.pathname === "/") send("roam")
            else location.href = "/#roam"
          }}
        >
          <Mark id="map" size={18} />
          <span>
            Walk<span className="wideOnly"> around in it</span>
          </span>
        </button>
        <button
          className="sceneStart"
          onClick={() => {
            close()
            if (location.pathname === "/")
              replay(current.theme.id, current.print.id)
            else location.href = "/"
          }}
        >
          <Play />
          <span>
            Ride<span className="wideOnly"> from the top</span>
          </span>
        </button>
      </footer>
    </div>
  )
}
// Lays the chosen print over the flat artwork, matching the 3D renderer.
export function PrintFilter() {
  const [tones, set] = useState<string[]>([])
  useEffect(() => {
    const read = () => set(current.print.tones)
    read()
    window.addEventListener("themechange", read)
    return () => window.removeEventListener("themechange", read)
  }, [])
  if (!tones.length) return null
  const table = (i: number) =>
    tones
      .map((h) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3))
      .join(" ")
  return (
    <svg className="printFilter" aria-hidden width="0" height="0">
      <filter id="print" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values=".34 .5 .16 0 0 .34 .5 .16 0 0 .34 .5 .16 0 0 0 0 0 1 0"
        />
        <feComponentTransfer>
          <feFuncR type="gamma" exponent=".72" amplitude="1" offset="0" />
          <feFuncG type="gamma" exponent=".72" amplitude="1" offset="0" />
          <feFuncB type="gamma" exponent=".72" amplitude="1" offset="0" />
        </feComponentTransfer>
        <feComponentTransfer>
          <feFuncR type="discrete" tableValues={table(0)} />
          <feFuncG type="discrete" tableValues={table(2)} />
          <feFuncB type="discrete" tableValues={table(4)} />
        </feComponentTransfer>
      </filter>
    </svg>
  )
}
