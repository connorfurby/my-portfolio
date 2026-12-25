import { useEffect, useRef } from "react"
import { flight, type Track } from "./flight"

// Which way they are coming from, since it's nearly always from behind.
function Chaser() {
  const at = useRef<HTMLElement>(null)
  useEffect(() => {
    let last = 0
    const track: Track = (engine) => {
      const now = performance.now(),
        el = at.current
      if (!engine || !el || now - last < 90) return
      last = now
      const { near, side, cops } = engine.law.law,
        on = cops.length > 0 && near < 400
      el.hidden = !on
      if (!on) return
      // Left is positive in this world, and the arrow turns the other way.
      const way = Math.atan2(Math.sin(side), Math.cos(side)),
        turn = Math.abs(way)
      ;(el.firstChild as HTMLElement).style.rotate = (-way).toFixed(2) + "rad"
      el.lastChild!.textContent =
        (turn < 0.8
          ? "Ahead"
          : turn > 2.3
            ? "Behind you"
            : way > 0
              ? "On your left"
              : "On your right") +
        ", " +
        Math.max(1, Math.round(near)) +
        " m"
    }
    flight.tracks.add(track)
    return () => void flight.tracks.delete(track)
  }, [])
  return (
    <em ref={at} hidden aria-hidden>
      <svg viewBox="0 0 9 9" width="18" height="18" shapeRendering="crispEdges">
        <path d="M4 0h1v1h1v1h1v1h1v1h1v1H6v4H3V5H0V4h1V3h1V2h1V1h1z" />
      </svg>
      <span />
    </em>
  )
}
// What the police have to say, wherever somebody is driving.
export type Fined = { said: string; fine: number; paid: number }
export function Wanted({ stars, line }: { stars: number; line: string }) {
  if (stars > 0)
    return (
      <p
        className="wanted"
        role="status"
        aria-label={`Wanted, ${stars} of 3 stars`}
      >
        {[0, 1, 2].map((i) => (
          <i key={i} data-on={i < stars || undefined} aria-hidden />
        ))}
        <span>{line || "Lose them, or pull over"}</span>
        <Chaser />
      </p>
    )
  return line ? (
    <p className="wanted">
      <span>{line}</span>
    </p>
  ) : null
}
export function TicketCard({
  ticket,
  close,
}: {
  ticket: Fined
  close: () => void
}) {
  return (
    <div className="ticket" role="status">
      <small>City of Madison</small>
      <h2>Ticket</h2>
      <p>{ticket.said}</p>
      <dl>
        <dt>Fine</dt>
        <dd>{ticket.fine} curds</dd>
        <dt>Paid</dt>
        <dd>
          {ticket.paid < ticket.fine
            ? `${ticket.paid}, which was all of them`
            : ticket.paid}
        </dd>
      </dl>
      <button className="main" onClick={close}>
        Fair enough
      </button>
    </div>
  )
}
