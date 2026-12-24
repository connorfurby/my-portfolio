"use client"
import { useEffect, useRef, useState } from "react"
import { X } from "./icons"
import { gear, Mark } from "./kitbag"
import Mirror from "./Mirror"
import SceneRow from "./SceneRow"
import { doneOf, todays } from "./purse"
import { Balance, Curd, Level, usePurse } from "./Wallet"
import { EVENT, mine } from "./wardrobe"

// Everything somebody carries, open over whatever they were doing.
const ways: { id: string; name: string; try: string; rows: string[][] }[] = [
  {
    id: "foot",
    name: "On foot",
    try: "roam",
    rows: [
      ["Walk", "Left thumb", "W A S D"],
      ["Look", "Drag anywhere", "Mouse"],
      ["Run", "Push the pad all the way", "Shift"],
      ["Jump", "Jump", "Space"],
      ["Open, talk, pick up", "The button that appears", "E"],
      ["Bring out a ride", "Ride", "B"],
      ["The last one again", "Hold Ride", "Hold B"],
      ["Wave", "Tap somebody", "Q"],
    ],
  },
  {
    id: "wheels",
    name: "Driving",
    try: "drive:",
    rows: [
      ["Steer", "Left thumb", "A and D"],
      ["Go", "Go", "W"],
      ["Brake, reverse", "Brake", "S"],
      ["Drift", "Drift", "Space"],
      ["Boost", "Boost", "Shift"],
      ["Wheelie", "Hold Lean, then Go", "Hold Space, then W"],
      ["Change the view", "The view key", "V"],
      ["Horn", "Horn", "H"],
      ["Swap rides", "Swap", "B"],
      ["Get off", "Get off", "F"],
    ],
  },
  {
    id: "lake",
    name: "On the lake",
    try: "craft:jetski",
    rows: [
      ["Steer", "Left thumb", "A and D"],
      ["Throttle", "Right thumb", "W"],
      ["Tricks", "Let go over a wake", "Space"],
      ["Paddle", "One thumb each side", "A, then D"],
    ],
  },
  {
    id: "sky",
    name: "Flying",
    try: "craft:plane",
    rows: [
      ["Take off", "Hold Faster", "Hold Shift"],
      ["Climb and dive", "Left thumb", "W and S"],
      ["Bank", "Left thumb", "A and D"],
      ["Slow down", "Slower", "C"],
    ],
  },
]
export default function Pack({
  can,
  start,
  close,
  first = "",
}: {
  can: boolean
  start: (what: string) => void
  close: () => void
  // "how" opens on the controls.
  first?: string
}) {
  const box = useRef<HTMLDialogElement>(null),
    how = useRef<HTMLElement>(null),
    [look, dress] = useState(mine),
    [way, turn] = useState(0),
    p = usePurse(),
    jobs = todays(),
    paid = jobs.filter((_, i) => p.claimed.includes(i)).length
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    if (first === "how") how.current?.scrollIntoView({ block: "start" })
    const redo = () => dress(mine())
    addEventListener(EVENT, redo)
    return () => removeEventListener(EVENT, redo)
  }, [first])
  const go = (what: string) => {
    box.current?.close()
    // After the dialog has let go of the page.
    setTimeout(() => start(what), 30)
  }
  const now = ways[way]
  return (
    <dialog
      className="eggBook packBox"
      ref={box}
      tabIndex={-1}
      aria-label="Your pack"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) box.current?.close()
      }}
    >
      <header className="packTop">
        <button
          className="packYou"
          onClick={() => go("wear")}
          aria-label="Change your outfit"
        >
          <Mirror look={look} wide={72} high={84} zoom={1.02} />
        </button>
        <h2>Your pack</h2>
        <Balance />
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="packPage">
        <div className="packGrid">
          {gear.map((g) => (
            <button
              key={g.id}
              data-big={g.id === "map" || undefined}
              disabled={!can && g.id === "map"}
              onClick={() => go(g.id)}
            >
              <Mark id={g.id} size={g.id === "map" ? 45 : 36} />
              <b>{g.name}</b>
              <span>{g.line}</span>
            </button>
          ))}
          <button onClick={() => go("menu")}>
            <Mark id="menu" size={36} />
            <b>Everything to do</b>
            <span>Games, rides, places</span>
          </button>
          <button disabled={!can} onClick={() => go("photo")}>
            <Mark id="photo" size={36} />
            <b>Photo mode</b>
            <span>Pictures and clips</span>
          </button>
        </div>
        <SceneRow />
        <Level p={p} />
        <section>
          <h3>
            Today’s jobs{" "}
            <small>
              {paid} of {jobs.length} paid
            </small>
          </h3>
          <ul className="deskJobs">
            {jobs.map((j, i) => (
              <li key={j.id} data-done={p.claimed.includes(i)}>
                <b>{j.line}</b>
                <span>
                  {p.claimed.includes(i) ? (
                    "Paid"
                  ) : (
                    <>
                      {j.goal > 1 && `${doneOf(p, j)} of ${j.goal}, `}
                      <Curd size={14} /> {j.pay}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section ref={how} className="packHow">
          <h3>How to play</h3>
          <div role="tablist" aria-label="Ways to get around">
            {ways.map((w, i) => (
              <button
                key={w.id}
                role="tab"
                id={"way-" + w.id}
                aria-controls="way-page"
                aria-selected={way === i}
                onClick={() => turn(i)}
              >
                {w.name}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="way-page" aria-labelledby={"way-" + now.id}>
            <dl>
              {now.rows.map(([what, touch, keys]) => (
                <div key={what}>
                  <dt>{what}</dt>
                  <dd className="forThumbs">{touch}</dd>
                  <dd className="forKeys">{keys}</dd>
                </div>
              ))}
            </dl>
            <button
              className="packTry"
              disabled={!can}
              onClick={() => go(now.try)}
            >
              Try it now
            </button>
          </div>
        </section>
      </div>
    </dialog>
  )
}
