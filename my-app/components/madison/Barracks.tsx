"use client"
import { useEffect, useState } from "react"
import {
  branches,
  canTrain,
  contracts,
  corps,
  CORPS,
  inBranch,
  manual,
  nextTitle,
  TIERS,
  TOP,
  train,
  trained,
  training,
  untrain,
} from "./corps"
import { flight } from "./flight"
import { Curd } from "./Wallet"

// The Defense Corps, on paper: rank, points, orders and the field manual.
const say = (n: number) => n.toLocaleString("en-US")
const inks = { legs: "#7ce0a0", hands: "#ff8a6a", heart: "#7ab8ff" }
export default function CorpsPage() {
  const [, again] = useState(0)
  useEffect(() => {
    const redo = () => again((n) => n + 1)
    addEventListener(CORPS, redo)
    return () => removeEventListener(CORPS, redo)
  }, [])
  const c = corps(),
    have = trained(),
    next = nextTitle(c.rank),
    orders = contracts()
  return (
    <div className="corpsPage">
      <section className="corpsTop">
        <b>
          {c.rank}
          {c.stars > 0 && <small>{"★".repeat(Math.min(5, c.stars))}</small>}
        </b>
        <div>
          <h3>{c.title}</h3>
          <i aria-hidden>
            <i
              style={{
                width:
                  Math.min(100, ((c.xp - c.from) / (c.to - c.from)) * 100) +
                  "%",
              }}
            />
          </i>
          <p>
            {say(c.to - c.xp)} to{" "}
            {c.rank >= TOP ? "a star" : `rank ${c.rank + 1}`}
            {next && `. ${next[1]} at ${next[0]}`}
          </p>
        </div>
      </section>
      <section>
        <h3>
          Orders <small>Three for today, three for the week</small>
        </h3>
        <ul className="corpsOrders">
          {orders.map((o) => (
            <li
              key={o.slot}
              data-done={o.done || undefined}
              data-week={o.slot[0] === "w" || undefined}
            >
              <b>{o.line}</b>
              <i aria-hidden>
                <i style={{ width: (o.now / o.goal) * 100 + "%" }} />
              </i>
              <span>
                {o.done ? "Done" : `${say(o.now)} of ${say(o.goal)}`}
                <em>
                  {say(o.xp)} xp, <Curd size={13} /> {o.curds}
                </em>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>
          Training{" "}
          <small>
            {c.points} {c.points === 1 ? "point" : "points"} to spend. One for
            every rank
          </small>
          {c.spent > 0 && (
            <button
              onClick={() => {
                untrain()
                flight.sfx("tap")
              }}
            >
              Take them all back
            </button>
          )}
        </h3>
        <div className="corpsTree">
          {branches.map((b) => {
            const spent = inBranch(b.id)
            return (
              <div key={b.id} style={{ ["--ink" as string]: inks[b.id] }}>
                <h4>
                  {b.name} <small>{spent}</small>
                </h4>
                <p>{b.line}</p>
                {training
                  .filter((s) => s.branch === b.id)
                  .map((s) => {
                    const n = have[s.id],
                      shut = spent < s.need
                    return (
                      <button
                        key={s.id}
                        aria-disabled={!canTrain(s)}
                        data-shut={shut || undefined}
                        data-full={n >= s.most || undefined}
                        data-some={n > 0 || undefined}
                        onClick={() => {
                          flight.sfx(train(s.id) ? "found" : "tock")
                        }}
                      >
                        <b>
                          {s.name}
                          <span aria-label={`${n} of ${s.most}`}>
                            {Array.from({ length: s.most }, (_, i) => (
                              <i key={i} data-on={i < n} />
                            ))}
                          </span>
                        </b>
                        {shut
                          ? `Spend ${s.need - spent} more on this side first`
                          : s.line(Math.min(s.most, n + 1))}
                      </button>
                    )
                  })}
              </div>
            )
          })}
        </div>
      </section>
      <section>
        <h3>
          Field manual <small>Everything counts, with any blaster</small>
        </h3>
        <ul className="corpsOrders">
          {manual().map((m) => (
            <li key={m.d} data-done={m.tier >= TIERS || undefined}>
              <b>{m.line}</b>
              <i aria-hidden>
                <i style={{ width: Math.min(1, m.now / m.goal) * 100 + "%" }} />
              </i>
              <span>
                {say(m.now)} of {say(m.goal)}
                <em>
                  {m.tier} of {TIERS}
                </em>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
