"use client"
import { useEffect, useState } from "react"
import {
  choose,
  gameOf,
  goalsAt,
  heard,
  letter,
  levelNow,
  matching,
  markOf,
  reached,
  TOP,
  twistAt,
  twists,
  type Graded,
} from "./ladder"

// The ten levels of a game, wherever one is about to start or has just ended.
export const useLadder = () => {
  const [n, tick] = useState(0)
  useEffect(() => heard(() => tick((v) => v + 1)), [])
  return n
}
export const STAR =
  "M4 0h1v2h1v1h3v1H8v1H7v2h1v2H6V8H3v1H1V7h1V5H1V4H0V3h3V2h1z"
export const Stars = ({ n, size = 18 }: { n: number; size?: number }) => (
  <span className="stars" role="img" aria-label={`${n} of 3 stars`}>
    {[0, 1, 2].map((i) => (
      <svg
        key={i}
        viewBox="0 0 9 9"
        width={size}
        height={size}
        shapeRendering="crispEdges"
        data-on={i < n}
        aria-hidden
      >
        <path d={STAR} />
      </svg>
    ))}
  </span>
)
const say = (n: number) => n.toLocaleString("en-US")
// Which level to play, and what it asks for.
export function Pips({
  id,
  pick,
}: {
  id: string
  // Called when it changes, for whatever has to be set up again.
  pick?: (level: number) => void
}) {
  useLadder()
  const game = gameOf(id)
  if (!game) return null
  const m = markOf(id),
    now = levelNow(id),
    far = reached(id),
    goals = goalsAt(game, now),
    extra = twistAt(game, now),
    set = (n: number) => {
      choose(id, n)
      pick?.(levelNow(id))
    }
  return (
    <div className="pips" role="group" aria-label="Level">
      <div className="pipTop">
        <b>Level {now}</b>
        <button
          aria-pressed={matching(id)}
          onClick={() => set(matching(id) ? 0 : -1)}
        >
          Match me
        </button>
      </div>
      <div className="pipRow">
        {Array.from({ length: TOP }, (_, i) => {
          const n = i + 1,
            got = m.s[i] ?? 0
          return (
            <button
              key={n}
              disabled={n > far}
              aria-pressed={n === now}
              aria-label={
                n > far
                  ? `Level ${n}, locked`
                  : `Level ${n}, ${got} of 3 stars${twistAt(game, n).length ? ", with a twist" : ""}`
              }
              data-twist={twistAt(game, n).length > 0}
              onClick={() => set(n)}
            >
              {n}
              <i aria-hidden>
                {[0, 1, 2].map((k) => (
                  <i key={k} data-on={k < got} />
                ))}
              </i>
            </button>
          )
        })}
      </div>
      <p className="pipGoals">
        {goals.map((v, i) => (
          <span key={i}>
            <Stars n={i + 1} size={9} />{" "}
            {game.words?.[i] ?? say(v) + (game.unit ? " " + game.unit : "")}
          </span>
        ))}
      </p>
      {extra.length > 0 && (
        <p className="pipTwist">
          {extra.map((t) => (
            <span key={t}>
              <b>{twists[t][0]}</b> {twists[t][1]}
            </span>
          ))}
        </p>
      )}
    </div>
  )
}
// How that went, and what it opened.
export function Outcome({
  g,
  next,
}: {
  g: Graded | null
  // Starts the level after this one.
  next?: () => void
}) {
  if (!g) return null
  const words = gameOf(g.id)?.words,
    short = words?.[g.stars] ?? say(g.goals[g.stars] ?? 0),
    up = g.now - g.was
  return (
    <div className="outcome">
      <div>
        <Stars n={g.stars} size={36} />
        <span>
          <b>Level {g.level}</b>
          {g.stars === 3
            ? "All three stars"
            : g.stars
              ? `${short} for the next star`
              : `${short} for a star`}
        </span>
      </div>
      <div className="rating">
        <em>{letter(g.now)}</em>
        <span aria-hidden>
          <i style={{ width: Math.min(g.was, g.now) / 10 + "%" }} />
          {up > 0 && <u style={{ width: up / 10 + "%" }} />}
        </span>
        <small>
          {g.now}
          {up ? (up > 0 ? ` +${up}` : ` ${up}`) : ""}
        </small>
      </div>
      {next && g.stars > 0 && g.level < TOP && (
        <button
          className="nextUp"
          onClick={() => {
            choose(g.id, g.level + 1)
            next()
          }}
        >
          {g.opened
            ? "Level " + g.opened + " is open. Play it"
            : "Play level " + (g.level + 1)}
        </button>
      )}
    </div>
  )
}
