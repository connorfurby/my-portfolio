"use client"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { critters } from "./critters"

// Who lives between which sections, and how many follow behind.
const herd = {
  badger: ["Badger", 1],
  squirrel: ["Squirrel", 1],
  goose: ["Goose, with goslings", 4],
  robot: ["Lunch rover", 1],
  turkey: ["Wild turkey", 2],
  rabbit: ["Cottontail", 1],
} as const
type Name = keyof typeof herd
const total = Object.keys(herd).length,
  met = new Set<Name>()

function Body({ name, frame }: { name: Name; frame: number }) {
  const bits = useMemo(() => {
    const list: ReactNode[] = []
    critters[name](
      (x, y, w, h, c) =>
        list.push(
          <rect
            key={list.length}
            x={Math.round(x)}
            y={Math.round(-y - h)}
            width={Math.max(1, Math.round(w))}
            height={Math.max(1, Math.round(h))}
            fill={c}
          />,
        ),
      frame,
    )
    return list
  }, [name, frame])
  return <g className={"step" + frame}>{bits}</g>
}

// An animal that keeps pace with the page. It walks when the page scrolls,
// stops when it stops, and hops when somebody says hello.
export default function Trail({ who }: { who: Name }) {
  const strip = useRef<HTMLDivElement>(null),
    [hops, hop] = useState(0),
    [count, tally] = useState(0),
    [label, many] = herd[who]
  useEffect(() => {
    const el = strip.current!,
      html = document.documentElement
    let frame = 0,
      last = scrollY,
      x = -1
    const walk = () => {
      frame = 0
      if (html.dataset.motion !== "on") {
        el.style.setProperty("--x", ".5")
        return
      }
      const box = el.getBoundingClientRect(),
        want = Math.min(
          1,
          Math.max(0, 1 - (box.top + box.height) / (innerHeight + box.height)),
        )
      if (scrollY !== last) el.dataset.back = String(scrollY < last)
      last = scrollY
      x = x < 0 ? want : x + (want - x) * 0.16
      el.style.setProperty("--x", x.toFixed(4))
      // One step for every few pixels of ground.
      el.dataset.step = String(Math.floor((x * el.clientWidth) / 9) % 2)
      if (Math.abs(want - x) > 0.0006) frame = requestAnimationFrame(walk)
      else el.dataset.step = "0"
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(walk)
    }
    const seen = new IntersectionObserver(
      ([entry]) => {
        removeEventListener("scroll", wake)
        if (!entry.isIntersecting) return
        addEventListener("scroll", wake, { passive: true })
        wake()
      },
      { rootMargin: "80px" },
    )
    seen.observe(el)
    return () => {
      seen.disconnect()
      removeEventListener("scroll", wake)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div className="trail" ref={strip} data-step="0">
      <button
        type="button"
        aria-label={"Say hello to the " + label.toLowerCase()}
        onClick={() => {
          met.add(who)
          tally(met.size)
          hop(hops + 1)
        }}
      >
        <svg
          key={hops}
          className={hops ? "hop" : ""}
          viewBox={"-32 -44 " + (34 * many + 30) + " 46"}
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {Array.from({ length: many }, (_, i) => (
            <g
              key={i}
              transform={
                i
                  ? "translate(" + (i * -17 + 34 * many - 18) + " 0) scale(.55)"
                  : "translate(" + (many - 1) * 34 + " 0)"
              }
            >
              <Body name={who} frame={0} />
              <Body name={who} frame={1} />
            </g>
          ))}
        </svg>
      </button>
      <p aria-live="polite">
        {count > 0 && (
          <span key={hops}>
            {label}.{" "}
            {count === total
              ? "You met everyone"
              : count + " of " + total + " met"}
          </span>
        )}
      </p>
    </div>
  )
}
