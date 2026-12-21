"use client"
import { useState } from "react"
import { ArrowRight, RotateCcw } from "lucide-react"
const routes = [
  [
    "Check-in",
    "A student selects “I’d like to talk to someone today.”",
    "The form sends a fictional check-in to the service.",
  ],
  [
    "Flag",
    "A direct request for contact is detected.",
    "The service attaches the request to a follow-up task.",
  ],
  [
    "Route",
    "The task appears in the support team’s queue.",
    "Only staff assigned to the queue can review the request.",
  ],
  [
    "Acknowledge",
    "A staff member accepts the task.",
    "The queue marks the task as claimed, keeping follow-up with a person.",
  ],
]
const clauses = [
  [
    "How much notice is required?",
    "§ 2.1",
    "The club shall notify the venue fourteen days before the event.",
    "The club must give 14 days’ notice.",
  ],
  [
    "Who supplies the equipment?",
    "§ 4.3",
    "The venue shall provide two microphones and one projector.",
    "The venue supplies two microphones and a projector.",
  ],
]
export default function Demo({ project }: { project: number }) {
  const [step, set] = useState(0),
    [q, ask] = useState(0),
    [title, edit] = useState("Robotics club meetup"),
    [place, where] = useState("Friday at 4 PM · Room 102")
  const stage = routes[step]
  function button(label: string, action: () => void) {
    return (
      <button className="primary" onClick={action}>
        {label}
        {label === "Reset" ? <RotateCcw size={17} /> : <ArrowRight size={17} />}
      </button>
    )
  }
  return (
    <section className="demo">
      <div className="micro">Interactive demo / Fictional data</div>
      {project === 0 ? (
        <>
          <div className="steps">
            {routes.map(([label], i) => (
              <button
                key={label}
                aria-pressed={i === step}
                onClick={() => set(i)}
              >
                {i + 1}. {label}
              </button>
            ))}
          </div>
          <div aria-live="polite" key={step} className="stage">
            <h3>{stage[1]}</h3>
            <p>{stage[2]}</p>
          </div>
          {button(step === 3 ? "Reset" : "Next step", () =>
            set((step + 1) % 4),
          )}
        </>
      ) : project === 1 ? (
        <>
          <label>
            Research question
            <select
              value={q}
              onChange={(e) => {
                ask(+e.target.value)
                set(0)
              }}
            >
              {clauses.map(([text], i) => (
                <option key={text} value={i}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          <div aria-live="polite">
            {step > 0 && (
              <blockquote>
                Sample event agreement {clauses[q][1]}
                <p>“{clauses[q][2]}”</p>
              </blockquote>
            )}
            {step > 1 && (
              <h3>
                {step === 2 ? "Draft" : "Reviewed"} · {clauses[q][3]}
              </h3>
            )}
          </div>
          {button(
            ["Find source", "Draft answer", "Mark reviewed", "Reset"][step],
            () => set((step + 1) % 4),
          )}
        </>
      ) : (
        <>
          <div className="steps">
            {["Student", "Teacher", "Administrator"].map((r, i) => (
              <button key={r} aria-pressed={i === step} onClick={() => set(i)}>
                {r}
              </button>
            ))}
          </div>
          {step === 0 ? (
            <>
              <label>
                Club event
                <input
                  maxLength={48}
                  value={title}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              <label>
                Time and place
                <input
                  maxLength={60}
                  value={place}
                  onChange={(e) => where(e.target.value)}
                />
              </label>
            </>
          ) : (
            <p>
              {step === 1
                ? "Review the time and location before presenting."
                : "Presentation preview"}
            </p>
          )}
          <div className="slide">
            <div className="micro">Campus calendar</div>
            <h3>{title || "Untitled event"}</h3>
            {place}
          </div>
          {button(
            ["Send for review", "Preview display", "Edit slide"][step],
            () => set((step + 1) % 3),
          )}
        </>
      )}
    </section>
  )
}
