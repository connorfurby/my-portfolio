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
