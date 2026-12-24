"use client"
import { useEffect, useRef, useState } from "react"
import { MOOD } from "./company"
import { moods } from "./moods"
import { usePurse } from "./Wallet"

// Things to do on the spot: wave, sit, dance. X opens it, a number picks one.
export default function Moves() {
  const [open, show] = useState(false),
    box = useRef<HTMLDivElement>(null),
    key = useRef<HTMLButtonElement>(null),
    p = usePurse(),
    mine = moods.filter((m) => !m.price || p.own.includes("mood:" + m.id))
  const have = useRef(mine),
    up = useRef(false)
  have.current = mine
  up.current = open
  const feel = (id: string) => {
    dispatchEvent(new CustomEvent(MOOD, { detail: id }))
    show(false)
  }
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement).closest?.("input,textarea,dialog")) return
      const k = e.key.toLowerCase()
      if (k === "x" && !document.querySelector("dialog[open], .speech, .atlas"))
        return show((v) => !v)
      if (!up.current) return
      if (k === "escape") {
        // Only this closes, not the whole walk.
        e.preventDefault()
        e.stopImmediatePropagation()
        show(false)
        return key.current?.focus({ preventScroll: true })
      }
      const m = have.current[(Number(k) || (k === "0" ? 10 : NaN)) - 1]
      if (m) {
        e.stopImmediatePropagation()
        feel(m.id)
      }
    }
    const away = (e: PointerEvent) => {
      if (up.current && !box.current?.contains(e.target as Node)) show(false)
    }
    // Before the walk hears about it.
    addEventListener("keydown", press, true)
    addEventListener("pointerdown", away, true)
    return () => {
      removeEventListener("keydown", press, true)
      removeEventListener("pointerdown", away, true)
    }
  }, [])
  return (
    <div className="moodBox" ref={box}>
      <button
        ref={key}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Wave, sit or dance"
        onClick={() => {
          document.exitPointerLock?.()
          show(!open)
        }}
      >
        <svg
          viewBox="0 0 10 10"
          width={20}
          height={20}
          shapeRendering="crispEdges"
          aria-hidden
        >
          <path
            fill="currentColor"
            d="M4 0h2v2H4zM0 1h1v2h2v1h4V3h2V1h1v3H8v1H7v2h1v3H6V8H4v2H2V7h1V5H2V4H0z"
          />
        </svg>{" "}
        <span>Moves</span>
      </button>
      {open && (
        <div className="moodList" role="group" aria-label="Moves">
          {mine.map((m, i) => (
            <button key={m.id} onClick={() => feel(m.id)}>
              <kbd>{(i + 1) % 10}</kbd> {m.name}
            </button>
          ))}
          {mine.length < moods.length && (
            <button
              className="moodMore"
              onClick={() => {
                show(false)
                dispatchEvent(
                  new CustomEvent("explore", { detail: "store:moves" }),
                )
              }}
            >
              {moods.length - mine.length} more in the store
            </button>
          )}
        </div>
      )}
    </div>
  )
}
