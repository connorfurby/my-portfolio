import type { ReactNode } from "react"
import { X } from "./icons"

// The frame every full-screen thing shares: the picture to drag, a title, a way
// out, and the thumb pad on touch screens.
export default function Stage({
  title,
  line,
  leave,
  pad,
  tools,
  children,
}: {
  title: ReactNode
  line?: ReactNode
  leave: () => void
  pad?: boolean
  tools?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="roam takeover" role="application">
      <div className="roamView" data-view />
      <div className="roamPlace stageTitle" aria-live="polite">
        <p>
          <b>{title}</b>
          {line && <span>{line}</span>}
        </p>
      </div>
      <div className="roamTop">
        {tools}
        <button onClick={leave} aria-label="Leave">
          <X size={20} /> <span>Leave</span>
        </button>
      </div>
      {children}
      {pad && (
        <div className="roamPad" data-pad aria-hidden>
          <i />
        </div>
      )}
    </div>
  )
}
