"use client"
import Image from "next/image"
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { controlsOf } from "./controls"
import { X } from "./icons"
import {
  depts,
  endless,
  gameOf,
  letter,
  levelNow,
  markOf,
  setEndless,
  starsOf,
  TOP,
  unending,
} from "./ladder"
import { Pips, useLadder } from "./Levels"

// What stands between somebody and a game: the card before it starts, the pause
// screen in the middle, and a list of the keys whenever Tab is held.
const wide: Record<string, string> = {
  Space: "Space",
  Shift: "Shift",
  Mouse: "Mouse",
  Right: "Right click",
}
export const Keys = ({ id, thumbs }: { id: string; thumbs?: string }) => (
  <>
    <ul className="caps forKeys">
      {controlsOf(id).map((r, i) => (
        <li key={i}>
          <span>
            {r.keys.map((k) => (
              <kbd key={k} data-wide={k in wide || undefined}>
                {wide[k] ?? k}
              </kbd>
            ))}
          </span>
          {r.does}
        </li>
      ))}
    </ul>
    {thumbs && <p className="forThumbs capsWords">{thumbs}</p>}
  </>
)
// ------------------------------------------------------------ before it starts
export type Mode = [id: string, name: string, line: string]
export function StartCard({
  id,
  name,
  line,
  shot,
  keys,
  thumbs,
  modes,
  mode,
  choose,
  pick,
  start,
  leave,
  children,
  more,
  verb = "Play",
}: {
  // What the ladder calls it.
  id: string
  name: string
  line: ReactNode
  // Its picture, from the front desk.
  shot: string
  // What the controls list calls it.
  keys: string
  thumbs?: string
  modes?: Mode[]
  mode?: string
  choose?(mode: string): void
  // Another level.
  pick?(level: number): void
  start(): void
  leave?(): void
  children?: ReactNode
  more?: ReactNode
  verb?: string
}) {
  useLadder()
  const game = gameOf(id),
    m = markOf(id),
    ink = game ? depts[game.dept].ink : "#ffcf8a",
    open = unending(id),
    long = open && endless(id),
    main = useRef<HTMLButtonElement>(null)
  useEffect(() => main.current?.focus({ preventScroll: true }), [])
  return (
    <div
      className="starter"
      role="dialog"
      aria-label={name}
      style={{ "--ink": ink } as CSSProperties}
    >
      <header>
        <Image
          src={"/imgs/explore/" + shot + ".webp"}
          width={832}
          height={468}
          unoptimized
          alt=""
        />
        <div>
          <h2>{name}</h2>
          <p>{line}</p>
        </div>
        {leave && (
          <button className="starterOut" onClick={leave} aria-label="Leave">
            <X size={22} />
          </button>
        )}
      </header>
      <div className="starterBody">
        <div>
          {modes && modes.length > 1 && (
            <div className="starterModes" role="group" aria-label="What to do">
              {modes.map(([k, n, l]) => (
                <button
                  key={k}
                  aria-pressed={mode === k}
                  onClick={() => choose?.(k)}
                >
                  <b>{n}</b>
                  <small>{l}</small>
                </button>
              ))}
            </div>
          )}
          {open && (
            <div className="starterModes" role="group" aria-label="How long">
              <button
                aria-pressed={!long}
                onClick={() => setEndless(id, false)}
              >
                <b>Levels</b>
                <small>Hit the goal and it’s done. Then the next one.</small>
              </button>
              <button aria-pressed={long} onClick={() => setEndless(id, true)}>
                <b>Endless</b>
                <small>Harder with every point, until you lose.</small>
              </button>
            </div>
          )}
          {children}
          {game && !long && <Pips id={id} pick={pick} />}
          {long && (
            <p className="starterLong">
              No finish line. It starts easy, speeds up every time you do well
              and doesn’t stop speeding up.
            </p>
          )}
        </div>
        <aside>
          {game && (
            <dl className="starterFacts">
              <div>
                <dt>Best</dt>
                <dd>{m.b ? m.b.toLocaleString("en-US") : "None yet"}</dd>
              </div>
              <div>
                <dt>Grade</dt>
                <dd>{m.n ? letter(m.r) : "None yet"}</dd>
              </div>
              <div>
                <dt>Stars</dt>
                <dd>
                  {starsOf(id)} of {TOP * 3}
                </dd>
              </div>
            </dl>
          )}
          <h3>Controls</h3>
          <Keys id={keys} thumbs={thumbs} />
        </aside>
      </div>
      <footer>
        {more}
        <button className="starterGo" ref={main} onClick={start}>
          {verb}
          {game && !long ? " level " + levelNow(id) : ""}
          {long ? " endless" : ""}
        </button>
      </footer>
    </div>
  )
}
// -------------------------------------------------------------- while it's on
// The Pause button, the pause screen, and the keys on Tab. Everything in the
// city already stands still while a dialog is open.
export function Paused({
  name,
  keys,
  thumbs,
  live,
  again,
  quit,
  choose,
  children,
}: {
  name: string
  keys: string
  thumbs?: string
  // Whether there is anything going on to stop.
  live: boolean
  again?(): void
  quit(): void
  // Back to the card, for another level or course.
  choose?(): void
  children?: ReactNode
}) {
  const box = useRef<HTMLDialogElement>(null),
    [peek, show] = useState(false),
    [on, set] = useState(false),
    now = useRef({ live, quit })
  now.current = { live, quit }
  const stop = () => {
      if (!box.current || box.current.open) return
      show(false)
      document.exitPointerLock?.()
      box.current.showModal()
      set(true)
      dispatchEvent(new Event("gamepaused"))
    },
    act = (then?: () => void) => {
      box.current?.close()
      then?.()
    }
  const stopper = useRef(stop)
  stopper.current = stop
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
        if (!now.current.live || e.metaKey || e.ctrlKey || e.altKey) return
        if ((e.target as HTMLElement).closest?.("input,textarea,select")) return
        const other = document.querySelector("dialog[open]")
        if (e.key === "Tab" && !other) {
          e.preventDefault()
          show(true)
        } else if (/^(p|escape)$/i.test(e.key) && !other) {
          e.preventDefault()
          e.stopImmediatePropagation()
          stopper.current()
        } else if (/^p$/i.test(e.key) && other === box.current) {
          e.preventDefault()
          e.stopImmediatePropagation()
          box.current?.close()
        }
      },
      up = (e: KeyboardEvent) => {
        if (e.key === "Tab") show(false)
      },
      gone = () => show(false),
      // Escape gives the mouse back before anybody hears about the key.
      loose = () => {
        if (document.pointerLockElement) return
        setTimeout(() => {
          if (
            now.current.live &&
            document.hasFocus() &&
            !document.pointerLockElement &&
            !document.querySelector("dialog[open]")
          )
            stopper.current()
        }, 90)
      },
      away = () => {
        if (document.hidden && now.current.live) stopper.current()
      }
    addEventListener("keydown", down, true)
    addEventListener("keyup", up, true)
    addEventListener("blur", gone)
    document.addEventListener("pointerlockchange", loose)
    document.addEventListener("visibilitychange", away)
    return () => {
      removeEventListener("keydown", down, true)
      removeEventListener("keyup", up, true)
      removeEventListener("blur", gone)
      document.removeEventListener("pointerlockchange", loose)
      document.removeEventListener("visibilitychange", away)
    }
  }, [])
  // Whatever ends while it is stopped takes the pause screen with it.
  useEffect(() => {
    if (!live) {
      box.current?.close()
      show(false)
    }
  }, [live])
  return (
    <>
      {live && (
        <div className="pauseKeys">
          <button onClick={stop} aria-label="Pause">
            <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
              <path d="M1 0h3v9H1zM5 0h3v9H5z" />
            </svg>
            <span>Pause</span>
          </button>
          <button
            className="peekKey"
            aria-label="Controls"
            aria-pressed={peek}
            onClick={() => show((v) => !v)}
          >
            <kbd className="forKeys">Tab</kbd>
            <span>Controls</span>
          </button>
        </div>
      )}
      {peek && live && (
        <div className="peek" role="status" onClick={() => show(false)}>
          <b>{name}</b>
          <Keys id={keys} thumbs={thumbs} />
        </div>
      )}
      <dialog
        className="pauseBox"
        ref={box}
        aria-label="Paused"
        onClose={() => set(false)}
        onClick={(e) => {
          if (e.target === box.current) box.current.close()
        }}
      >
        {on && (
          <div>
            <h2>Paused</h2>
            <p>{name}</p>
            <div className="pauseActs">
              <button className="main" autoFocus onClick={() => act()}>
                Resume
              </button>
              {again && (
                <button onClick={() => act(again)}>Start this over</button>
              )}
              {choose && (
                <button onClick={() => act(choose)}>
                  Change level or options
                </button>
              )}
              <button onClick={() => act(quit)}>Quit</button>
            </div>
            {children}
            <h3>Controls</h3>
            <Keys id={keys} thumbs={thumbs} />
          </div>
        )}
      </dialog>
    </>
  )
}
