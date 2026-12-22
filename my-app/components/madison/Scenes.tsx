"use client"
import { useEffect, useState } from "react"
import Image from "next/image"
import { Shuffle } from "lucide-react"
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
export default function Scenes() {
  const [scene, pick] = useState("dusk"),
    [ink, print] = useState("color"),
    [live, follow] = useState(false),
    [report, tell] = useState<Report | null>(null),
    [trouble, fail] = useState(false),
    [accent, tint] = useState(0)
  function color(i: number) {
    const [, hex, angle] = accents[i],
      html = document.documentElement
    if (hex) html.style.setProperty("--iris", hex)
    else html.style.setProperty("--iris", "var(--theme-iris, #c8b3ff)")
    html.style.setProperty("--tint-angle", angle + "deg")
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
  return (
    <div className="scenes">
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
          <Shuffle size={18} /> Surprise me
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
              loading="lazy"
              alt=""
            />
            <b>{t.name}</b>
            <small>{t.note}</small>
          </button>
        ))}
      </div>
      <h3>Print</h3>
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
      <h3>Accent</h3>
      <div className="accentRow" role="group" aria-label="Accent color">
        {accents.map(([name, hex], i) => (
          <button
            key={name}
            aria-pressed={accent === i}
            onClick={() => color(i)}
          >
            <i style={{ background: hex || "var(--theme-iris, #c8b3ff)" }} />
            {name}
          </button>
        ))}
      </div>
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
