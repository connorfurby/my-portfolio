"use client"
import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Shuffle, X } from "./icons"
import { replay } from "./Encore"
import {
  current,
  goLive,
  prints,
  setPrint,
  setTheme,
  themes,
  type Report,
} from "./themes"
const accents = [
  ["Theme", "", 0],
  ["Wisteria", "#c8b3ff", 0],
  ["Coral", "#ffb297", 35],
  ["Glacier", "#99dffa", -55],
  ["Mint", "#8de9cb", -100],
  ["Rose", "#ffaccd", 12],
] as const

// One panel for everything about how the city looks.
const pages = ["City", "Print", "Accent"]
export default function Scenes({ close }: { close: () => void }) {
  const [scene, pick] = useState("dusk"),
    [ink, print] = useState("color"),
    [live, follow] = useState(false),
    [report, tell] = useState<Report | null>(null),
    [trouble, fail] = useState(false),
    [accent, tint] = useState(0),
    [page, turn] = useState(0)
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
    }
    read()
    window.addEventListener("themechange", read)
    try {
      const saved = Number(localStorage.getItem("madison-accent") ?? 0)
      color(accents[saved] ? saved : 0)
    } catch {}
    return () => window.removeEventListener("themechange", read)
  }, [])
  function shuffle() {
    const rest = themes.filter((t) => t.id !== scene)
    setTheme(rest[Math.floor(Math.random() * rest.length)].id)
  }
  const sheet = useRef<HTMLDivElement>(null),
    pull = useRef({ id: -1, y: 0, at: 0 })
  const now = themes.find((t) => t.id === scene) ?? themes[0]
  function drop(e: React.PointerEvent, done: boolean) {
    const p = pull.current,
      panel = sheet.current?.closest("dialog")
    if (p.id !== e.pointerId || !panel) return
    const y = Math.max(0, e.clientY - p.y)
    if (!done) {
      panel.style.transition = "none"
      panel.style.translate = "0 " + y + "px"
      return
    }
    p.id = -1
    panel.style.transition = panel.style.translate = ""
    if (y > 90 || (y > 24 && y / (e.timeStamp - p.at) > 0.6)) close()
  }
  return (
    <div className="scenes" ref={sheet}>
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
        <h2>
          Pick a Madison
          <small aria-live="polite">Now showing: {now.name}</small>
        </h2>
        <button className="shut" aria-label="Close themes" onClick={close}>
          <X size={20} />
        </button>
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
                const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
                if (!step) return
                const to = (i + step + pages.length) % pages.length
                turn(to)
                document.getElementById("look-" + to)?.focus()
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </header>
      <div
        className="sheetBody"
        role="tabpanel"
        id="look-page"
        aria-labelledby={"look-" + page}
        key={page}
      >
        {page === 0 && (
          <>
            <div className="sceneTop">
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
                <span>
                  Match Madison right now
                  <small aria-live="polite">
                    {trouble
                      ? "The weather didn’t load. Try again in a minute."
                      : live && report
                        ? report.temp + "°F, " + report.sky
                        : "Follows the real weather and season"}
                  </small>
                </span>
              </button>
              <button className="sceneShuffle" onClick={shuffle}>
                <Shuffle size={20} /> Surprise me
              </button>
            </div>
            <div className="sceneGrid" role="group" aria-label="City theme">
              {themes.map((t) => (
                <button
                  key={t.id}
                  aria-pressed={scene === t.id}
                  onClick={() => setTheme(t.id)}
                >
                  <Image
                    src={"/imgs/themes/" + t.id + ".png"}
                    width={208}
                    height={117}
                    unoptimized
                    alt=""
                  />
                  <b>{t.name}</b>
                  <small>{t.note}</small>
                </button>
              ))}
            </div>
          </>
        )}
        {page === 1 && (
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
        {page === 2 && (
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
          onClick={() => {
            close()
            if (location.pathname === "/")
              replay(current.theme.id, current.print.id)
            else location.href = "/"
          }}
        >
          <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
            <path d="M1 0h2v1h2v1h2v1h1v1h1v1H8v1H7v1H5v1H3v1H1z" />
          </svg>
          Start the ride from the top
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
