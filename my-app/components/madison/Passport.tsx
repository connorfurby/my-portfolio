"use client"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { flight, type Track } from "./flight"
import { takes } from "./drive"
import { X } from "./icons"
import { hang, pinned } from "./pins"
import { views } from "./places"
import { paint, quests, SECRET, stamp, stamped, type Quest } from "./quests"
import { count } from "./count"
import { current, setTheme, themes } from "./themes"

export function Token({ art }: { art: string }) {
  const bits = useMemo(() => paint(art), [art])
  return (
    <svg viewBox="-1 -1 12 12" shapeRendering="crispEdges" aria-hidden>
      {bits.map((b, i) => (
        <rect key={i} x={b.x} y={b.y} width={b.w} height={1} fill={b.c} />
      ))}
    </svg>
  )
}
const nameOf = (id: string) => themes.find((t) => t.id === id)!.name
// Takes the ride to just short of where something is hidden, in its own scene.
export async function seek(q: Quest) {
  setTheme(q.scene)
  await flight.ready()
  const leg = q.leg!,
    { marks, screens } = takes[leg],
    [from, to] = marks[views[leg].findIndex((v) => v.name === q.sign)]
  document
    .querySelectorAll<HTMLDialogElement>("dialog[open]")
    .forEach((d) => d.close())
  const html = document.documentElement
  html.dataset.warp = "out"
  flight.sfx("swish")
  setTimeout(() => {
    // A screen or so of road first, so it is still something to find.
    scrollTo({
      top: flight.whereAt(leg, Math.min(to, Math.max(0, from - 0.7 / screens))),
      behavior: "instant",
    })
    html.dataset.warp = "in"
    setTimeout(() => delete html.dataset.warp, 420)
  }, 300)
}
export default function Passport({
  on,
  open,
  close,
}: {
  on: boolean
  open: () => void
  close: () => void
}) {
  const [have, set] = useState<string[]>([]),
    [scene, look] = useState("dusk"),
    [news, tell] = useState<{ title: string; line: string } | null>(null)
  const spot = useRef<HTMLButtonElement>(null),
    book = useRef<HTMLDialogElement>(null),
    timer = useRef(0)
  useEffect(() => {
    set(stamped())
    const read = () => look(current.theme.id)
    read()
    addEventListener("themechange", read)
    const track: Track = (engine, leg, p, opening) => {
      const el = spot.current,
        q = quests.find((q) => q.scene === current.theme.id)
      if (el)
        hang(
          el,
          q && !document.querySelector(".leg.over")
            ? pinned(q, engine, leg, p, opening)
            : null,
        )
    }
    flight.tracks.add(track)
    return () => {
      removeEventListener("themechange", read)
      flight.tracks.delete(track)
      clearTimeout(timer.current)
    }
  }, [])
  useEffect(() => {
    if (!on) return
    set(stamped())
    const dialog = book.current
    dialog?.showModal()
    dialog?.focus()
    return () => dialog?.close()
  }, [on])
  const say = useCallback((title: string, line: string) => {
    tell({ title, line })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => tell(null), 7000)
  }, [])
  const q = quests.find((q) => q.scene === scene)
  function find() {
    if (!q) return
    const fresh = !have.includes(q.scene),
      list = stamp(q.scene)
    set(list)
    flight.sfx("found")
    say(q.name, q.line)
    if (!fresh) return
    count("/quest/" + q.scene)
    dispatchEvent(new Event("stamped"))
    if (list.length === quests.length)
      setTimeout(() => {
        setTheme(SECRET)
        flight.sfx("all")
        say(
          "The passport is full",
          "Bucky’s dream is yours now. You’ll find it with the other scenes.",
        )
      }, 3400)
  }
  const full = have.length === quests.length
  return (
    <>
      <div className="eggs quests">
        <button
          ref={spot}
          hidden
          className={q && have.includes(q.scene) ? "found" : ""}
          aria-label={
            q && have.includes(q.scene)
              ? q.name + ", again"
              : "This scene’s hidden thing"
          }
          onClick={find}
        >
          {q && <Token art={q.art} />}
        </button>
      </div>
      <div className="eggNews questNews" role="status">
        {news && (
          <div>
            <p>
              <b>{news.title}</b>
              <span>{news.line}</span>
            </p>
            <button
              onClick={() => {
                tell(null)
                open()
              }}
              aria-label={`${have.length} of ${quests.length} stamps. Open the passport`}
            >
              {have.length}/{quests.length}
            </button>
          </div>
        )}
      </div>
      <dialog
        className="eggBook passport"
        ref={book}
        tabIndex={-1}
        aria-label="Passport"
        onClose={() => on && close()}
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <header>
          <h2>
            Passport
            <small>
              {full
                ? "Every stamp in the book. Bucky’s dream is open."
                : `${have.length} of ${quests.length} stamps. Every scene hides one thing, and a full book opens a secret scene.`}
            </small>
          </h2>
          <button aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </header>
        <ul>
          {quests.map((q) => {
            const got = have.includes(q.scene)
            return (
              <li key={q.scene} className={got ? "got" : ""}>
                <span className="page" aria-hidden>
                  <Image
                    src={"/imgs/themes/" + q.scene + ".webp"}
                    width={208}
                    height={117}
                    unoptimized
                    alt=""
                    loading="lazy"
                  />
                  {got && <Token art={q.art} />}
                </span>
                <p>
                  <b>{got ? q.name : nameOf(q.scene)}</b>
                  <span>{got ? q.line : q.hint + "."}</span>
                </p>
                <button
                  onClick={() => {
                    close()
                    void seek(q)
                  }}
                >
                  {got ? "Go back" : "Go look"}
                </button>
              </li>
            )
          })}
          <li className={"sealed" + (full ? " got" : "")}>
            <span className="page" aria-hidden>
              {full ? (
                <Image
                  src={"/imgs/themes/" + SECRET + ".webp"}
                  width={208}
                  height={117}
                  unoptimized
                  alt=""
                />
              ) : (
                <b>?</b>
              )}
            </span>
            <p>
              <b>{full ? nameOf(SECRET) : "Page 25"}</b>
              <span>
                {full
                  ? "The town he sees when he falls asleep."
                  : "Sealed until the rest are stamped."}
              </span>
            </p>
            {full && (
              <button
                onClick={() => {
                  close()
                  setTheme(SECRET)
                }}
              >
                Go in
              </button>
            )}
          </li>
        </ul>
      </dialog>
    </>
  )
}
