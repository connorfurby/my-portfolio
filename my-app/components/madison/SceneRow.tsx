"use client"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { current, setTheme, themes } from "./themes"

// Every scene in one row to swipe through, changing the city as they are tapped.
export default function SceneRow() {
  const [on, light] = useState(""),
    row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const read = () => light(current.theme.id)
    read()
    const el = row.current?.querySelector<HTMLElement>(
      `[data-scene="${current.theme.id}"]`,
    )
    if (el && row.current) row.current.scrollLeft = el.offsetLeft - 60
    addEventListener("themechange", read)
    return () => removeEventListener("themechange", read)
  }, [])
  return (
    <section className="deskScenes">
      <h3>
        Change the scene <small>{themes.length} to pick from</small>
      </h3>
      <div ref={row}>
        {themes.map((t) => (
          <button
            key={t.id}
            data-scene={t.id}
            aria-pressed={on === t.id}
            onClick={() => setTheme(t.id)}
          >
            <Image
              src={"/imgs/themes/" + t.id + ".webp"}
              width={208}
              height={117}
              unoptimized
              loading="lazy"
              alt=""
            />
            <b>{t.name}</b>
          </button>
        ))}
      </div>
    </section>
  )
}
