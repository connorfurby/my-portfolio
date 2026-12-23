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
      if (!el.open) {
        hold = scrollY
        el.showModal()
      }
      el.focus({ preventScroll: true })
      el.scrollTop = 0
      flight.sfx("open")
    }
    // The ride waits exactly where it was. Scrolling is how it moves, so nothing
    // that happens in here may scroll the page behind.
    let hold = 0
    const still = () => {
      if (box.current?.open && Math.abs(scrollY - hold) > 1)
        scrollTo({ top: hold, behavior: "instant" })
    }
    const outside = (e: Event) => {
      const el = box.current
      if (!el?.open) return
      const inside =
        e.target !== el && (e.target as Element).closest?.("dialog")
      if (!inside && e.cancelable) e.preventDefault()
    }
    addEventListener("panel", open)
    addEventListener("scroll", still, { passive: true })
    addEventListener("wheel", outside, { passive: false })
    addEventListener("touchmove", outside, { passive: false })
    return () => {
      removeEventListener("panel", open)
      removeEventListener("scroll", still)
      removeEventListener("wheel", outside)
      removeEventListener("touchmove", outside)
    }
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
