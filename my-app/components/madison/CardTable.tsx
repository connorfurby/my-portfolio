"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import { cardOf, placed, say, type Fighter } from "./binder"
import CardFace, { Back, Held, Pips } from "./CardFace"
import {
  act,
  backCost,
  BENCH,
  deal,
  fighter,
  force,
  GOAL,
  left,
  options,
  think,
  type Act,
  type Ev,
  type Table,
  type Unit,
} from "./duel"
import { flight } from "./flight"
import Mirror from "./Mirror"
import { handOf, lookOf, type Shark } from "./sharks"
import type { SoundName } from "./sound"

// The table, while a game of cards is on. duel.ts knows the rules; this shows what
// happened, one thing at a time, and asks what's next.
type Pop = { key: number; uid: number; text: string; how: string }
type Pick_ = { on: "hand"; i: number } | { on: "spark" } | { on: "swap" } | null
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const noise: Partial<Record<Ev["k"], SoundName>> = {
  hit: "thud",
  heal: "grab",
  burn: "ouch",
  out: "wreck",
  spark: "zap",
  drain: "pop",
  place: "open",
  thing: "found",
  point: "bells",
  sleep: "hush",
  in: "tap",
}
export default function CardTable({
  shark,
  deck,
  foils,
  done,
  leave,
}: {
  shark: Shark
  deck: string[]
  foils: Record<string, number>
  done(won: boolean, even: boolean): void
  leave(): void
}) {
  const [t, put] = useState<Table>(() => deal(deck, handOf(shark))),
    [busy, hold] = useState(true),
    [pops, pop] = useState<Pop[]>([]),
    [soon, dent] = useState<Record<number, number>>({}),
    [hot, light] = useState<{ strike?: number; out?: number[]; hurt?: number }>(
      {},
    ),
    [coins, toss] = useState<boolean[]>([]),
    [shown, show] = useState(""),
    [sel, pick] = useState<Pick_>(null),
    [look, hold_] = useState(""),
    [banner, call] = useState(""),
    keys = useRef(1),
    alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])
  const mine = t.seats[0],
    theirs = t.seats[1],
    who = t.need >= 0 ? t.need : t.turn,
    can = busy || t.over >= 0 || who !== 0 ? [] : options(t),
    say_ = async (v: string) => {
      call(v)
      await wait(900)
      if (alive.current) call("")
    }
  const run = useCallback(async (from: Table, a: Act) => {
    hold(true)
    pick(null)
    const { t: next, ev } = act(from, a)
    if (a.t === "hit") {
      const u = from.seats[from.turn].front!
      call(fighter(u).moves[a.m].name)
    }
    let flips: boolean[] = []
    const land = async () => {
      if (!flips.length) return
      toss(flips)
      flight.sfx("coin")
      await wait(500 + flips.length * 170)
      toss([])
      flips = []
    }
    for (const e of ev) {
      if (!alive.current) return
      if (e.k === "coin") {
        flips.push(e.heads)
        continue
      }
      await land()
      const s = noise[e.k]
      if (s) flight.sfx(s)
      if (e.k === "strike") {
        light({ strike: e.uid })
        await wait(230)
      } else if (e.k === "hit" || e.k === "burn" || e.k === "heal") {
        const sign = e.k === "heal" ? -1 : 1
        dent((d) => ({ ...d, [e.uid]: (d[e.uid] ?? 0) + e.n * sign }))
        pop((p) => [
          ...p.slice(-6),
          {
            key: keys.current++,
            uid: e.uid,
            text: (sign < 0 ? "+" : "−") + e.n,
            how: e.k,
          },
        ])
        light((h) => ({
          ...h,
          strike: undefined,
          hurt: sign > 0 ? e.uid : undefined,
        }))
        await wait(420)
      } else if (e.k === "sleep" || e.k === "wake" || e.k === "drain") {
        pop((p) => [
          ...p.slice(-6),
          {
            key: keys.current++,
            uid: e.uid,
            text:
              e.k === "sleep"
                ? "Asleep"
                : e.k === "wake"
                  ? "Awake"
                  : "Spark lost",
            how: e.k,
          },
        ])
        await wait(300)
      } else if (e.k === "out") {
        light((h) => ({ ...h, out: [...(h.out ?? []), e.uid] }))
        await wait(480)
      } else if (e.k === "thing" || e.k === "place") {
        show(e.id)
        await wait(from.turn ? 1100 : 520)
        show("")
      }
    }
    await land()
    if (!alive.current) return
    light({})
    dent({})
    put(next)
    call("")
    if (next.turn !== from.turn && next.over < 0 && next.need < 0) {
      call(next.turn ? "" : "Your turn")
      await wait(next.turn ? 250 : 650)
      if (alive.current) call("")
    }
    if (alive.current) hold(false)
  }, [])
  useEffect(() => {
    void (async () => {
      await say_(t.turn ? `${shark.name} goes first` : "You go first")
      if (alive.current) hold(false)
    })()
    // Once, to begin with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Whoever is on the other side takes their time about it.
  useEffect(() => {
    if (busy || t.over >= 0 || who !== 1) return
    const id = setTimeout(() => run(t, think(t, shark.good)), 620)
    return () => clearTimeout(id)
  }, [busy, t, who, run, shark])
  useEffect(() => {
    if (t.over < 0 || busy) return
    const id = setTimeout(() => done(t.over === 0, t.over === 2), 900)
    return () => clearTimeout(id)
  }, [t.over, busy, done])
  const held = sel?.on === "hand" ? cardOf(mine.hand[sel.i]) : null,
    targets = can.filter(
      (a): a is Extract<Act, { to?: number }> =>
        "to" in a &&
        a.to !== undefined &&
        (sel?.on === "spark"
          ? a.t === "spark"
          : sel?.on === "swap"
            ? a.t === "swap"
            : sel?.on === "hand"
              ? a.t === "play" && mine.hand[a.i] === mine.hand[sel.i]
              : a.t === "up"),
    ),
    lure = held?.kind === "thing" && held.fx.includes("lure"),
    hit = (w: 0 | 1, to: number) =>
      targets.find(
        (a) =>
          a.to === to &&
          (a.t === "play" ? (lure ? w === 1 : w === 0) : w === 0),
      ),
    straight =
      sel?.on === "hand"
        ? can.find(
            (a) =>
              a.t === "play" &&
              mine.hand[a.i] === mine.hand[sel.i] &&
              a.to === undefined,
          )
        : undefined,
    sparky = can.some((a) => a.t === "spark"),
    swappable = can.some((a) => a.t === "swap"),
    front = mine.front ? fighter(mine.front) : null
  const body = (u: Unit | null, w: 0 | 1, to: number) => {
    const a = u && hit(w, to)
    if (!u)
      return (
        <span
          key={"e" + w + to}
          className="tbGap"
          data-front={to < 0 || undefined}
        />
      )
    const f = fighter(u),
      hp = Math.max(0, Math.min(f.hp, left(u) - (soon[u.uid] ?? 0)))
    return (
      <button
        key={u.uid}
        className="tbUnit"
        data-front={to < 0 || undefined}
        data-mine={w === 0 || undefined}
        data-ask={!!a || undefined}
        data-strike={hot.strike === u.uid || undefined}
        data-hurt={hot.hurt === u.uid || undefined}
        data-out={hot.out?.includes(u.uid) || undefined}
        data-asleep={u.asleep || undefined}
        data-burning={u.burning || undefined}
        aria-label={`${f.name}, ${hp} of ${f.hp}${a ? ", choose" : ""}`}
        onClick={() => (a ? run(t, a) : (flight.sfx("tap"), hold_(u.id)))}
      >
        <CardFace id={u.id} hp={hp} foil={w === 0 ? foils[u.id] : 0} />
        <i className="tbLife">
          <i
            style={{ transform: `scaleX(${hp / f.hp})` }}
            data-low={hp < f.hp / 3}
          />
        </i>
        {u.sparks > 0 && <Pips n={u.sparks} />}
        {u.guard > 0 && <span className="tbGuard">{u.guard}</span>}
        {pops
          .filter((p) => p.uid === u.uid)
          .map((p) => (
            <span key={p.key} className="tbPop" data-how={p.how}>
              {p.text}
            </span>
          ))}
      </button>
    )
  }
  const row = (w: 0 | 1) => (
    <div className="tbBench" data-who={w}>
      {Array.from({ length: BENCH }, (_, i) =>
        body(t.seats[w].bench[i] ?? null, w, i),
      )}
    </div>
  )
  const score = (w: 0 | 1) => (
    <span
      className="tbScore"
      aria-label={`${t.seats[w].points} of ${GOAL} points`}
    >
      {Array.from({ length: GOAL }, (_, i) => (
        <i key={i} data-on={i < t.seats[w].points} />
      ))}
    </span>
  )
  const spot = t.place ? cardOf(t.place) : null
  return (
    <div className="tbTable" data-turn={who} data-place={!!spot || undefined}>
      {spot && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="tbFloor"
          key={spot.id}
          src={`/imgs/explore/${spot.art.slice(2)}.webp`}
          alt=""
        />
      )}
      <header className="tbThem">
        <span className="tbFace">
          <Mirror look={lookOf(shark)} wide={52} high={52} zoom={2} drop={42} />
        </span>
        <b>{shark.name}</b>
        {score(1)}
        <span
          className="tbHidden"
          aria-label={`${theirs.hand.length} cards in hand`}
        >
          {theirs.hand.map((_, i) => (
            <Back key={i} />
          ))}
        </span>
        <button className="tbLeave" onClick={leave}>
          Give up
        </button>
      </header>
      {row(1)}
      <div className="tbFronts">
        {body(mine.front, 0, -1)}
        <div className="tbMid">
          {coins.length > 0 ? (
            <span className="tbCoins">
              {coins.map((h, i) => (
                <i
                  key={i}
                  data-heads={h}
                  style={{ animationDelay: i * 0.12 + "s" }}
                >
                  {h ? "H" : "T"}
                </i>
              ))}
            </span>
          ) : spot ? (
            <button className="tbSpot" onClick={() => hold_(spot.id)}>
              <b>{spot.name}</b>
              <small>{spot.kind === "place" && placed(spot.fx)}</small>
            </button>
          ) : (
            <small className="tbDeck">
              {mine.deck.length} left in your deck
            </small>
          )}
        </div>
        {body(theirs.front, 1, -1)}
      </div>
      {row(0)}
      <div className="tbDo">
        {t.need === 0 && !busy ? (
          <p className="tbAsk">Who steps up? Tap one of your bench.</p>
        ) : sel?.on === "spark" ? (
          <p className="tbAsk">Tap whoever gets the spark.</p>
        ) : sel?.on === "swap" ? (
          <p className="tbAsk">Tap whoever comes to the front.</p>
        ) : (
          front && (
            <>
              {front.moves.map((m, i) => {
                const ok = can.some((a) => a.t === "hit" && a.m === i),
                  n = force(t, 0, i)
                return (
                  <button
                    key={m.name}
                    className="tbMove"
                    disabled={!ok}
                    data-short={!ok && mine.front!.sparks < m.cost}
                    onClick={() => run(t, { t: "hit", m: i })}
                  >
                    <Pips
                      n={Math.min(mine.front!.sparks, m.cost)}
                      of={m.cost}
                    />
                    <b>{m.name}</b>
                    {n > 0 && <em>{n}</em>}
                    <small>
                      {m.fx.map(say).join(" ").replaceAll("yourself", "itself")}
                    </small>
                  </button>
                )
              })}
            </>
          )
        )}
        <div className="tbTools">
          <button
            data-on={sel?.on === "spark"}
            data-glow={sparky || undefined}
            disabled={!sparky}
            onClick={() => pick(sel?.on === "spark" ? null : { on: "spark" })}
          >
            <Pips n={1} /> Spark
          </button>
          <button
            data-on={sel?.on === "swap"}
            disabled={!swappable}
            onClick={() => pick(sel?.on === "swap" ? null : { on: "swap" })}
          >
            Swap{front && backCost(t, 0) ? ` (${backCost(t, 0)})` : ""}
          </button>
          <button
            disabled={!can.some((a) => a.t === "end")}
            onClick={() => run(t, { t: "end" })}
          >
            End turn
          </button>
        </div>
      </div>
      <div className="tbHand" role="group" aria-label="Your hand">
        {score(0)}
        <div>
          {mine.hand.map((id, i) => (
            <button
              key={i + id}
              data-on={(sel?.on === "hand" && sel.i === i) || undefined}
              data-ok={
                can.some((a) => a.t === "play" && mine.hand[a.i] === id) ||
                undefined
              }
              aria-label={cardOf(id).name}
              onClick={() => {
                flight.sfx("tap")
                pick(
                  sel?.on === "hand" && sel.i === i ? null : { on: "hand", i },
                )
              }}
            >
              <CardFace id={id} foil={foils[id]} />
            </button>
          ))}
        </div>
      </div>
      {held && sel?.on === "hand" && (
        <div
          className="tbHeld"
          data-aim={(!straight && targets.length > 0) || undefined}
        >
          {straight || !targets.length ? (
            <Held id={held.id} foil={foils[held.id]} />
          ) : (
            <p className="tbAsk">
              {lure
                ? "Tap who gets dragged out."
                : "Tap who comes to the front."}
            </p>
          )}
          <p>
            {straight ? (
              <button className="tbPlay" onClick={() => run(t, straight)}>
                {held.kind === "who"
                  ? "Send to the bench"
                  : held.kind === "place"
                    ? "Go there"
                    : "Use it"}
              </button>
            ) : (
              !targets.length && (
                <span>
                  {who !== 0 || busy
                    ? "Wait for your turn"
                    : held.kind === "who"
                      ? "Your bench is full"
                      : held.kind === "place" && t.laid
                        ? "One place a turn"
                        : "Can’t use that just now"}
                </span>
              )
            )}
            <button onClick={() => pick(null)}>Put it back</button>
          </p>
        </div>
      )}
      {look && (
        <button
          className="tbLook"
          onClick={() => hold_("")}
          aria-label="Put it back"
        >
          <Held id={look} foil={foils[look]} />
        </button>
      )}
      {shown && (
        <div className="tbShown" aria-hidden>
          <CardFace id={shown} big />
        </div>
      )}
      <p
        className="tbBanner"
        aria-live="polite"
        data-on={!!banner || undefined}
      >
        {banner ||
          (t.over >= 0 && !busy
            ? t.over === 0
              ? "You win"
              : t.over === 1
                ? `${shark.name} wins`
                : "A draw"
            : "")}
      </p>
    </div>
  )
}
export type { Fighter }
