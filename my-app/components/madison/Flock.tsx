"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import type { Free } from "./engine"
import { flight } from "./flight"
import { ChevronLeft, ChevronRight } from "./icons"
import { flamingo, mark } from "./models"
import { ground } from "./ray"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { loadNotes, yard } from "./yard"

// The guestbook. In 1979 a thousand and eight pink flamingos turned up on this
// hill overnight. These come one at a time, each with a note.
const { sin, cos, max, min, exp } = Math
export default function Flock({ leave }: { leave: () => void }) {
  const [at, turn] = useState(0),
    [writing, write] = useState(false),
    [spot, place] = useState<[number, number] | null>(null),
    [name, sign] = useState(""),
    [text, say] = useState(""),
    [sent, post] = useState(""),
    [, fresh] = useState(0),
    now = useRef({ at, writing, spot }),
    notes = yard.notes
  now.current = { at, writing, spot }
  useEffect(() => {
    count("/flamingos")
    loadNotes()
      .then(() => fresh((n) => n + 1))
      .catch(() => {})
  }, [])
  const state = useStage(
    true,
    (kit) => {
      const { engine } = kit,
        mine = engine.make(flamingo),
        arrow = engine.make(mark)
      mine.show(false)
      arrow.show(false)
      let yaw = 1.35,
        tilt = 0.3,
        far = 60,
        x = -1500,
        z = -72,
        view: Free = { eye: [0, 0, 0], look: [0, 0, 0], fov: 42, room: false }
      return {
        tap(u, v) {
          if (!now.current.writing) {
            // The closest bird to the tap.
            let best = -1,
              near = 0.08
            yard.notes.forEach((n, i) => {
              const [a, b, far] = engine.spot(
                n.x,
                engine.height(n.x, n.z) + 1.4,
                n.z,
                true,
              )
              const d = Math.hypot(a - u, b - v)
              if (far > 0 && d < near) {
                near = d
                best = i
              }
            })
            if (best >= 0) turn(best)
            return
          }
          const hit = ground(engine, view, u, v)
          if (!hit) return
          const p: [number, number] = [
            max(-1605, min(-1385, hit[0])),
            max(-116, min(-28, hit[1])),
          ]
          place(p)
          flight.sfx("flamingo")
        },
        frame(dt, time) {
          const { at, writing, spot } = now.current,
            n = yard.notes[at],
            d = kit.drag(),
            s = kit.steer(),
            goal = writing
              ? {
                  x: spot?.[0] ?? -1490,
                  z: spot?.[1] ?? -72,
                  far: spot ? 26 : 74,
                }
              : n
                ? { x: n.x, z: n.z, far: 13 }
                : { x: -1490, z: -72, far: 74 },
            k = 1 - exp(-dt * 2.4)
          yaw -= d.x * 0.005 + s.x * dt - (writing ? 0 : dt * 0.05)
          tilt = max(0.08, min(1.2, tilt + d.y * 0.004))
          x += (goal.x - x) * k
          z += (goal.z - z) * k
          far += (goal.far * exp(-kit.zoom()) - far) * k
          const y = engine.height(x, z) + 1.5
          view = {
            eye: [
              x + sin(yaw) * cos(tilt) * far,
              0,
              z + cos(yaw) * cos(tilt) * far,
            ],
            look: [x, y, z],
            fov: 42,
            room: false,
          }
          view.eye[1] = max(
            y + sin(tilt) * far,
            engine.height(view.eye[0], view.eye[2]) + 1.4,
          )
          kit.view(view)
          const show = writing && spot
          mine.show(!!show)
          arrow.show(!!show || (!writing && !!n))
          if (show) {
            const h = engine.height(spot[0], spot[1])
            mine.at(spot[0], h, spot[1], 0.6, 0, 0, 1.35)
            arrow.at(spot[0], h + 3.2 + sin(time * 4) * 0.2, spot[1], time)
          } else if (n)
            arrow.at(
              n.x,
              engine.height(n.x, n.z) + 3.2 + sin(time * 4) * 0.2,
              n.z,
              time,
            )
        },
        stop() {
          mine.drop()
          arrow.drop()
        },
      }
    },
    leave,
  )
  async function send() {
    if (!spot) return post("Tap the hill to choose a spot first")
    post("Planting")
    try {
      const r = await fetch("/api/flamingos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, text, x: spot[0], z: spot[1] }),
        }),
        got = await r.json()
      if (!r.ok) return post(got.error ?? "It wouldn’t stay up. Try again")
      post("done")
      flight.sfx("all")
    } catch {
      post("It wouldn’t stay up. Try again")
    }
  }
  const n = notes[Math.min(at, notes.length - 1)]
  return (
    <Stage
      title={state === "ready" ? "Flamingos on the hill" : "Climbing the hill"}
      line={
        writing
          ? "Tap the grass to choose a spot"
          : notes.length
            ? `${notes.length} planted so far`
            : "None yet"
      }
      leave={leave}
    >
      <div className="slate">
        {sent === "done" ? (
          <>
            <p>
              <b>Planted.</b> Connor reads every note before it shows up for
              everyone else.
            </p>
            <button
              className="main"
              onClick={() => {
                post("")
                write(false)
                place(null)
                say("")
              }}
            >
              Look around
            </button>
          </>
        ) : writing ? (
          <form
            className="plant"
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
          >
            <input
              value={name}
              onChange={(e) => sign(e.target.value)}
              maxLength={24}
              placeholder="Your name"
              aria-label="Your name"
              required
            />
            <input
              value={text}
              onChange={(e) => say(e.target.value)}
              maxLength={120}
              placeholder="A note, up to 120 characters"
              aria-label="Your note"
              required
            />
            <div>
              <button className="main" disabled={sent === "Planting"}>
                Plant it
              </button>
              <button type="button" onClick={() => write(false)}>
                Back
              </button>
            </div>
            {sent && <p role="status">{sent}</p>}
          </form>
        ) : (
          <>
            {n ? (
              <p aria-live="polite">
                <b>{n.name}</b> {n.text}
              </p>
            ) : (
              <p>
                In 1979, students put 1,008 of these here overnight. Be the
                first to bring one back.
              </p>
            )}
            <div className="chips">
              {notes.length > 1 && (
                <>
                  <button
                    aria-label="Previous flamingo"
                    onClick={() => turn((at + notes.length - 1) % notes.length)}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    aria-label="Next flamingo"
                    onClick={() => turn((at + 1) % notes.length)}
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
              <button aria-pressed onClick={() => write(true)}>
                Plant a flamingo
              </button>
            </div>
          </>
        )}
      </div>
    </Stage>
  )
}
