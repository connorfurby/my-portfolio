"use client"
import { useState } from "react"

// Where Connor reads notes before they go up on the hill. The key lives in the
// project's settings as GUESTBOOK_KEY and is only ever checked on the server.
type Note = { id: string; name: string; text: string; day: string; up: boolean }
export default function Keeper() {
  const [key, set] = useState(""),
    [notes, show] = useState<Note[] | null>(null),
    [said, tell] = useState("")
  async function ask(edit?: { id: string; up: boolean }) {
    tell("One moment")
    try {
      const r = await fetch("/api/flamingos", {
          method: edit ? "PATCH" : "GET",
          headers: {
            "x-guestbook-key": key,
            "Content-Type": "application/json",
          },
          body: edit && JSON.stringify(edit),
        }),
        got = await r.json()
      if (!r.ok) return tell(got.error ?? "That didn’t work")
      show(got.notes)
      tell("")
    } catch {
      tell("That didn’t work. Try again")
    }
  }
  return (
    <main className="keeper">
      <h1>Flamingo keeper</h1>
      {!notes ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void ask()
          }}
        >
          <label>
            Key
            <input
              type="password"
              value={key}
              autoComplete="current-password"
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <button>See the notes</button>
        </form>
      ) : (
        <ul>
          {notes
            .slice()
            .sort((a, b) => Number(a.up) - Number(b.up))
            .map((n) => (
              <li key={n.id}>
                <p>
                  <b>{n.name}</b> {n.text}
                  <small>
                    {n.day}, {n.up ? "on the hill" : "waiting"}
                  </small>
                </p>
                {!n.up && (
                  <button onClick={() => ask({ id: n.id, up: true })}>
                    Put it up
                  </button>
                )}
                <button onClick={() => ask({ id: n.id, up: false })}>
                  Remove
                </button>
              </li>
            ))}
          {!notes.length && <li>Nothing yet.</li>}
        </ul>
      )}
      <p role="status">{said}</p>
      <a href="/">Back to Madison</a>
    </main>
  )
}
