"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import { facts, plan, score, type Stopover } from "./guide"
import { ArrowRight, X } from "./icons"
import { sectionOf, stops } from "./stops"
import { follow, visit } from "./travel"
import { riding } from "./flight"

// The guide. Ask about Connor and it answers, then takes you to the stop that
// shows it. Or paste a job, and it plans a tour of only what matters for that.
const tries = [
  "What’s the hardest thing he’s built?",
  "Has he worked with AI?",
  "Can he lead a team?",
  "What’s he studying?",
]
type Said = { me?: boolean; text: string; stop?: string }
const nameOf = (board: string) =>
  stops.find((s) => s.id === board)?.name ?? board
export default function Ask({
  start,
  leave,
  tour,
}: {
  start: string
  leave: () => void
  tour: (list: Stopover[]) => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    end = useRef<HTMLDivElement>(null),
    [side, turn] = useState<"ask" | "job">(start === "job" ? "job" : "ask"),
    [text, type] = useState(""),
    [job, paste] = useState(""),
    [log, add] = useState<Said[]>([]),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [ready, offer] = useState<{
      stops: Stopover[]
      role: string
      missing: string
    } | null>(null)
  useEffect(() => {
    box.current?.showModal()
    count("/ask")
  }, [])
  useEffect(() => {
    // Some browsers hand back a promise here, which an effect can't return.
    void end.current?.scrollIntoView({ block: "end" })
  }, [log, busy])
  async function ask(question: string) {
    if (!question.trim() || busy) return
    type("")
    add((l) => [...l, { me: true, text: question }])
    wait(true)
    count("/ask/question")
    try {
      const r = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question }),
        }),
        got = await r.json()
      add((l) => [
        ...l,
        r.ok
          ? { text: got.answer, stop: got.stop }
          : { text: got.error ?? "Something went wrong. Try again" },
      ])
    } catch {
      // No connection still gets the stop that fits best.
      const best = score(question)[0]
      add((l) => [
        ...l,
        best.n
          ? {
              text: best.fact.title + ". " + best.fact.line,
              stop: best.fact.board,
            }
          : { text: "I can’t reach the answer right now. Try again" },
      ])
    }
    wait(false)
  }
  async function match() {
    if (busy) return
    fail("")
    wait(true)
    count("/ask/job")
    try {
      const r = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ job: job.slice(0, 9000) }),
        }),
        got = await r.json()
      if (r.ok) offer(got)
      else fail(got.error ?? "That didn’t work. Try again")
    } catch {
      const simple = plan(job)
      if (simple.length > 1) offer({ stops: simple, role: "", missing: "" })
      else fail("That didn’t work. Try again")
    }
    wait(false)
  }
  const go = (board: string) => {
    box.current?.close()
    if (riding()) void visit(board)
    else if (!follow("#" + sectionOf(board))) location.hash = sectionOf(board)
  }
  return (
    <dialog
      ref={box}
      tabIndex={-1}
      className="eggBook makeBox askBox"
      aria-label="Ask Madison"
      onClose={leave}
    >
      <header>
        <h2>
          Ask Madison
          <small>
            {side === "ask"
              ? "Ask about Connor. It answers, then walks you there."
              : "Paste a job. You’ll get a tour of only what matters for it."}
          </small>
        </h2>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="exploreTabs" role="group" aria-label="What to do">
        <button aria-pressed={side === "ask"} onClick={() => turn("ask")}>
          Ask a question
        </button>
        <button aria-pressed={side === "job"} onClick={() => turn("job")}>
          I’m hiring
        </button>
      </div>
      {side === "ask" ? (
        <>
          <div className="askLog" aria-live="polite">
            {!log.length && (
              <div className="askTries">
                {tries.map((t) => (
                  <button key={t} onClick={() => void ask(t)}>
                    {t}
                  </button>
                ))}
              </div>
            )}
            {log.map((l, i) => (
              <div key={i} data-me={!!l.me}>
                <p>{l.text}</p>
                {l.stop && facts.some((f) => f.board === l.stop) && (
                  <button onClick={() => go(l.stop!)}>
                    Take me to {nameOf(l.stop).split(",")[0].toLowerCase()}{" "}
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            ))}
            {busy && (
              <div>
                <p>Thinking…</p>
              </div>
            )}
            <div ref={end} />
          </div>
          <form
            className="askForm"
            onSubmit={(e) => {
              e.preventDefault()
              void ask(text)
            }}
          >
            <input
              value={text}
              maxLength={300}
              placeholder="Ask anything about his work"
              aria-label="Your question"
              onChange={(e) => type(e.target.value)}
            />
            <button disabled={busy || !text.trim()}>Ask</button>
          </form>
        </>
      ) : ready ? (
        <div className="askPlan">
          <p>
            {ready.role ? `For a ${ready.role}, ` : ""}
            {ready.stops.length} stops:
          </p>
          <ol>
            {ready.stops.map((s) => (
              <li key={s.board}>
                <b>{s.title}</b>
                {s.line}
              </li>
            ))}
          </ol>
          {ready.missing && (
            <p className="askGap">
              <b>Not on here:</b> {ready.missing}
            </p>
          )}
          <div className="makeKeys">
            {riding() && (
              <button
                className="main"
                onClick={() => {
                  box.current?.close()
                  tour(ready.stops)
                }}
              >
                Start the tour
              </button>
            )}
            <button onClick={() => offer(null)}>Try another job</button>
          </div>
        </div>
      ) : (
        <form
          className="askJob"
          onSubmit={(e) => {
            e.preventDefault()
            void match()
          }}
        >
          <textarea
            value={job}
            rows={9}
            placeholder="Paste the job description here"
            aria-label="Job description"
            onChange={(e) => paste(e.target.value)}
          />
          <p className="makeNote">
            {error ||
              "It goes to an AI model to choose the stops. It isn’t saved."}
          </p>
          <div className="makeKeys">
            <button className="main" disabled={busy || job.trim().length < 60}>
              {busy ? "Reading it" : "Plan my tour"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}
