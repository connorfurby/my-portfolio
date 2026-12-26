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
import {
  chosen,
  flip,
  isRemix,
  onTwist,
  setSky,
  skies,
  takeRemix,
  toll,
  twistOn,
  twists,
} from "./twists"
import { Tonight } from "./Lockers"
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
export type Mode = [id: string, name: string, line: string, shot?: string]
// The places it can be played, as pictures, or the kinds of it, as a list.
function Modes({
  modes,
  mode,
  choose,
}: {
  modes: Mode[]
  mode?: string
  choose?(mode: string): void
}) {
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    row.current
      ?.querySelector("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "center" })
  }, [mode])
  const shown = modes.some((m) => m[3])
  return (
    <div
      className={shown ? "starterPlaces" : "starterModes"}
      role="group"
      aria-label={shown ? "Where" : "What to do"}
      ref={row}
    >
      {modes.map(([k, n, l, shot]) => (
        <button key={k} aria-pressed={mode === k} onClick={() => choose?.(k)}>
          {shot && (
            <Image
              src={`/imgs/explore/s/${shot}.webp`}
              width={416}
              height={234}
              unoptimized
              alt=""
            />
          )}
          <b>{n}</b>
          <small>{l}</small>
        </button>
      ))}
    </div>
  )
}
// Odder ways to play it, and what they pay.
function Twists({ sport, wet }: { sport: boolean; wet: boolean }) {
  const [, again] = useState(0),
    now = chosen(),
    more = Math.round(toll() * 100)
  useEffect(() => onTwist(() => again((n) => n + 1)), [])
  return (
    <section className="starterTwists">
      <h3>
        Change it up
        {more !== 0 && (
          <em>
            {more > 0 ? "+" : "−"}
            {Math.abs(more)}% curds
          </em>
        )}
      </h3>
      <div role="group" aria-label="The sky">
        {skies
          .filter((s) => !wet || !/snow|mars/.test(s.id))
          .map((s) => (
            <button
              key={s.id}
              aria-pressed={now.sky === s.id}
              onClick={() => setSky(s.id)}
            >
              {s.name}
            </button>
          ))}
      </div>
      <div role="group" aria-label="Twists">
        <button
          className="remix"
          aria-pressed={isRemix(sport)}
          title="Two of these and a sky, the same for everybody today"
          onClick={() => takeRemix(sport)}
        >
          Today’s remix
        </button>
        {twists
          .filter((t) => sport || !t.sport)
          .map((t) => (
            <button
              key={t.id}
              title={t.line}
              aria-pressed={now.on.includes(t.id)}
              onClick={() => flip(t.id)}
            >
              {t.name}
            </button>
          ))}
      </div>
      {now.on.length > 0 && (
        <p>
          {now.on.map((id) => twists.find((t) => t.id === id)!.line).join(". ")}
          .
        </p>
      )}
    </section>
  )
}
export function StartCard({
  id,
  name,
  line,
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
  sport = false,
  wet = false,
}: {
  // What the ladder calls it.
  id: string
  name: string
  line: ReactNode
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
  // Played by people made of boxes, so there is more that can be done to them.
  sport?: boolean
  // Out on the lake, which has to stay a lake.
  wet?: boolean
}) {
  useLadder()
  const game = gameOf(id),
    m = markOf(id),
    ink = game ? depts[game.dept].ink : "#ffcf8a",
    open = unending(id),
    long = open && endless(id),
    main = useRef<HTMLButtonElement>(null),
    at = modes?.findIndex((q) => q[0] === mode) ?? -1,
    here = modes && at >= 0 ? modes[at] : null,
    turn = (by: number) =>
      modes && choose?.(modes[(at + by + modes.length) % modes.length][0])
  useEffect(() => main.current?.focus({ preventScroll: true }), [])
  return (
    <div
      className="starter"
      role="dialog"
      aria-label={name}
      style={{ "--ink": ink } as CSSProperties}
    >
      <header>
        <h2>{name}</h2>
        <p>{line}</p>
        {leave && (
          <button className="starterOut" onClick={leave} aria-label="Leave">
            <X size={22} />
          </button>
        )}
      </header>
      <div className="starterLeft">
        {modes && modes.length > 1 && (
          <Modes modes={modes} mode={mode} choose={choose} />
        )}
        {children}
        <Tonight game={id} level={levelNow(id)} />
        <Twists sport={sport} wet={wet} />
      </div>
      {here && modes!.length > 1 && (
        <div className="starterHere" aria-live="polite">
          <button aria-label="The one before" onClick={() => turn(-1)}>
            <Way back />
          </button>
          <p>
            <b>{here[1]}</b>
            <span>{here[2]}</span>
          </p>
          <button aria-label="The next one" onClick={() => turn(1)}>
            <Way />
          </button>
        </div>
      )}
      <aside className="starterRight">
        {open && (
          <div className="starterLong" role="group" aria-label="How long">
            <button
              aria-pressed={!long}
              onClick={() => setEndless(id, false)}
              title="Hit the goal and it’s done. Then the next one."
            >
              Levels
            </button>
            <button
              aria-pressed={long}
              onClick={() => setEndless(id, true)}
              title="Harder with every point, until you lose."
            >
              Endless
            </button>
          </div>
        )}
        {game && !long && <Pips id={id} pick={pick} />}
        {long && (
          <p className="starterNote">
            No finish line. It starts easy, speeds up every time you do well and
            doesn’t stop speeding up.
          </p>
        )}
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
        <section className="starterKeys">
          <h3>Controls</h3>
          <Keys id={keys} thumbs={thumbs} />
        </section>
        {more}
      </aside>
      <footer>
        <button
          className="starterGo"
          ref={main}
          onClick={() => {
            twistOn(sport)
            start()
          }}
        >
          {verb}
          {game && !long ? " level " + levelNow(id) : ""}
          {long ? " endless" : ""}
        </button>
      </footer>
    </div>
  )
}
export const Way = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 7 9" shapeRendering="crispEdges" aria-hidden>
    <path
      d={
        back
          ? "M5 0h2v2H6v1H5v1H4v1h1v1h1v1h1v2H5V8H4V7H3V6H2V5H1V4h1V3h1V2h1V1h1z"
          : "M2 0H0v2h1v1h1v1h1v1H2v1H1v1H0v2h2V8h1V7h1V6h1V5h1V4H5V3H4V2H3V1H2z"
      }
    />
  </svg>
)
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
