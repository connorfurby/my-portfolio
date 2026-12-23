"use client"
import { useEffect } from "react"
import { count } from "./count"

// Which stops people reach, which scenes they try and whether they open the
// resume. See count.ts for what is and isn't kept.
export default function Tally() {
  useEffect(() => {
    const stop = (e: Event) => {
        const id = (e as CustomEvent<string>).detail
        if (id) count("/stop/" + id)
      },
      click = (e: MouseEvent) => {
        const link = (e.target as Element).closest?.<HTMLAnchorElement>("a")
        if (!link) return
        if (link.href.endsWith("Resume.pdf")) count("/resume")
        else if (link.protocol === "mailto:") count("/email")
      },
      scene = (e: Event) => {
        const id = document.documentElement.dataset.theme
        if ((e as CustomEvent).detail && id) count("/scene/" + id)
      }
    addEventListener("stop", stop)
    addEventListener("themechange", scene)
    document.addEventListener("click", click, true)
    return () => {
      removeEventListener("stop", stop)
      removeEventListener("themechange", scene)
      document.removeEventListener("click", click, true)
    }
  }, [])
  return null
}
