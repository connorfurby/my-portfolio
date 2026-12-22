"use client"
import { useEffect } from "react"
import { follow, openPanel, visit } from "./travel"

// Every link inside the page goes through here first, so it can drive to a
// board instead of scrolling to a section that isn't laid out.
export default function Links() {
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>(
        'a[href^="#"], a[href^="/#"]',
      )
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey)
        return
      if (follow(link.hash)) e.preventDefault()
    }
    // One board by name, for the command palette.
    const go = (e: Event) => visit((e as CustomEvent<string>).detail)
    addEventListener("go", go)
    document.addEventListener("click", click)
    // A shared link to one project or tool opens it on arrival.
    const id = location.hash.slice(1)
    const late = window.setTimeout(() => {
      if (id.startsWith("gallery-") && follow("#" + id)) return
      if (id.startsWith("tools-") && follow("#" + id)) openPanel("tools")
    }, 1200)
    return () => {
      clearTimeout(late)
      removeEventListener("go", go)
      document.removeEventListener("click", click)
    }
  }, [])
  return null
}
