"use client"
import { useEffect, useRef } from "react"
import { bestOf, book, choose, menu, tiers } from "./planks"

// Which course to run, marked the way ski hills mark theirs.
const marks = [
  "M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2z",
  "M0 0h9v9H0z",
  "M4 0h1v1h1v1h1v1h1v1h1v1H8v1H7v1H6v1H5v1H4V8H3V7H2V6H1V5H0V4h1V3h1V2h1V1h1z",
  "M2 2h1v1h1v1h1V3h1V2h1v1h1v1h1v1H8v1H7v1H6V6H5V5H4v1H3v1H2V6H1V5H0V4h1V3h1z",
]
const medals = ["Not finished", "Bronze", "Silver", "Gold"]
export default function Lines({
  pick,
  close,
  leave,
}: {
  pick(): void
  // Only when something is already running behind it.
  close?: () => void
  leave(): void
}) {
  const at = book().at,
    now = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    now.current?.focus({ preventScroll: true })
    now.current?.scrollIntoView({ block: "nearest" })
  }, [])
  return (
    <div
      className="finale spPick lines"
      role="dialog"
      aria-label="Pick a course"
    >
      <header>
        <b>Pick a course</b>
        <button onClick={close ?? leave}>{close ? "Back" : "Leave"}</button>
      </header>
      <ul>
        {menu.map((c) => {
          const best = bestOf(c.id),
            [tier, ink] = tiers[c.tier]
          return (
            <li key={c.id}>
              <button
                ref={at === c.id ? now : undefined}
                aria-current={at === c.id}
                data-medal={best?.m ?? 0}
                onClick={() => {
                  choose(c.id)
                  pick()
                }}
              >
                <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
                  <path d={marks[c.tier]} fill={ink} />
                </svg>
                <span>
                  <b>{c.name}</b>
                  {c.line}
                </span>
                <em>
                  {c.id === "ever"
                    ? best?.far
                      ? best.far + " m"
                      : tier
                    : best?.t
                      ? best.t.toFixed(1) + " s"
                      : tier}
                  <i>
                    {c.id === "ever"
                      ? "No finish"
                      : best?.t
                        ? medals[best.m]
                        : c.par
                          ? `Gold ${c.par} s`
                          : "New today"}
                  </i>
                </em>
              </button>
            </li>
          )
        })}
      </ul>
      <p>
        Your best run comes back as a ghost to race. High bars, rails and moving
        arms start on the blue ones.
      </p>
    </div>
  )
}
