"use client"
import { useEffect, useRef, useState } from "react"
import { flight } from "./flight"
import { X } from "./icons"

// A whole section of the portfolio. On a ride it opens over the city when
// somebody taps a board. Without the city it is simply part of the page.
export default function Panel({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: React.ReactNode
}) {
  const box = useRef<HTMLDialogElement>(null),
    [seen, see] = useState(false)
  useEffect(() => {
    const open = (e: Event) => {
      if ((e as CustomEvent).detail !== id) return
      see(true)
      const el = box.current!
      document
        .querySelectorAll<HTMLDialogElement>("dialog[open]")
        .forEach((d) => d !== el && d.close())
      if (!el.open) el.showModal()
      el.focus({ preventScroll: true })
      el.scrollTop = 0
      flight.sfx("open")
    }
    addEventListener("panel", open)
    return () => removeEventListener("panel", open)
  }, [id])
  return (
    <dialog
      ref={box}
      className="panel"
      aria-label={label}
      tabIndex={-1}
      data-seen={seen}
      onClick={(e) => {
        if (e.target === e.currentTarget) box.current?.close()
      }}
    >
      <button
        className="panelClose"
        aria-label={"Close " + label.toLowerCase()}
        onClick={() => box.current?.close()}
      >
        <X size={20} />
      </button>
      <div className="panelBody">{children}</div>
    </dialog>
  )
}
