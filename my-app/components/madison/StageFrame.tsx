import { useState, type ReactNode } from "react"
import { X } from "./icons"
import { PackKey } from "./kitbag"
import { tilt } from "./tilt"
import { Paused } from "./GameMenu"

// The frame every full-screen thing shares: the picture to drag, a title, a way
// out, and everything a pair of thumbs needs on a touch screen.
// `aim` keys turn the view as well, for a trigger under a thumb.
export type Key = { k: string; name: string; big?: boolean; aim?: boolean }
const Dots = () => (
  <svg viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden>
    <path d="M0 1h11v2H0zM0 5h11v2H0zM0 9h11v2H0z" />
  </svg>
)
export default function Stage({
  title,
  line,
  leave,
  pad,
  tools,
  left,
  right,
  children,
  play,
}: {
  title: ReactNode
  line?: ReactNode
  leave: () => void
  // A round pad, or one that only goes side to side.
  pad?: boolean | "x"
  tools?: ReactNode
  left?: Key[]
  right?: Key[]
  children?: ReactNode
  // What is being played, for the pause screen and the list of keys.
  play?: {
    name: string
    keys: string
    thumbs?: string
    live: boolean
    again?(): void
    choose?(): void
  }
}) {
  const [open, show] = useState(false),
    [lean, set] = useState(tilt.on)
  const keys = (list: Key[], side: string) => (
    <div className={"thumbKeys " + side} aria-hidden>
      {list.map(({ k, name, big, aim }) => (
        <span
          key={k}
          data-key={k}
          data-big={big || undefined}
          data-aim={aim || undefined}
        >
          {name}
        </span>
      ))}
    </div>
  )
  return (
    <div
      className="roam takeover"
      role="application"
      data-keys={right || left ? true : undefined}
      onContextMenu={(e) => {
        if (matchMedia("(hover: none)").matches) e.preventDefault()
      }}
    >
      <div className="roamView" data-view />
      <div className="roamPlace stageTitle" aria-live="polite">
        <p>
          <b>{title}</b>
          {line && <span>{line}</span>}
        </p>
      </div>
      <div className="roamTop" data-open={open || undefined}>
        {tools && (
          <button
            className="toolsKey"
            aria-expanded={open}
            aria-label="Options"
            onClick={() => show(!open)}
          >
            <Dots />
          </button>
        )}
        {tools && (
          <div className="stageTools" onClick={() => show(false)}>
            {tools}
            {pad && tilt.can() && (
              <button
                className="forTouch"
                aria-pressed={lean}
                onClick={() => void tilt.set(!lean).then(set)}
              >
                {lean ? "Stop tilting" : "Tilt to steer"}
              </button>
            )}
          </div>
        )}
        <PackKey />
        <button onClick={leave} aria-label="Leave">
          <X size={20} /> <span>Leave</span>
        </button>
      </div>
      {play && <Paused {...play} quit={leave} />}
      {children}
      {pad && (
        <div
          className={"roamPad" + (pad === "x" ? " sideways" : "")}
          data-pad={pad === "x" ? "x" : "xy"}
          aria-hidden
        >
          <i />
        </div>
      )}
      {left && keys(left, "left")}
      {right && keys(right, "right")}
    </div>
  )
}
