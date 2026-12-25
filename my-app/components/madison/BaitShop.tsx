"use client"
import { useMemo, useState } from "react"
import { catches, fish, model } from "./angling"
import { life } from "./lakelife"
import { better, dive, gear, lakeLog, price, rod, TOP_GEAR } from "./tackle"
import Turntable from "./Turntable"
import { usePurse } from "./Wallet"
import { sites } from "./wrecks"

// The shop on the pier: something better to breathe from or fish with, and the
// log of everything the lake has turned up so far.
export default function BaitShop({ of }: { of: "dive" | "rod" }) {
  const [, again] = useState(0),
    [book, open] = useState(false),
    list = of === "dive" ? dive : rod,
    curds = usePurse().curds
  return (
    <section className="tackle">
      <h3>
        {of === "dive" ? "Dive gear" : "Tackle"}
        <span>{curds.toLocaleString("en-US")} curds</span>
      </h3>
      <ul className="tackleList">
        {list.map((g) => {
          const at = gear(g.id),
            most = at >= TOP_GEAR,
            cost = price(at)
          return (
            <li key={g.id}>
              <div>
                <b>
                  {g.name}: {g.steps[at].toLowerCase()}
                </b>
                <small>{g.line}</small>
              </div>
              <i aria-label={`${at} of ${TOP_GEAR}`}>
                {[0, 1, 2].map((i) => (
                  <i key={i} data-on={i < at} />
                ))}
              </i>
              <button
                disabled={most || curds < cost}
                title={most ? undefined : `Next: ${g.steps[at + 1]}`}
                onClick={() => {
                  better(g.id)
                  again((n) => n + 1)
                }}
              >
                {most ? "Best there is" : cost}
              </button>
            </li>
          )
        })}
      </ul>
      <button className="tackleBook" onClick={() => open(!book)}>
        {book ? "Close the lake log" : "Open the lake log"}
      </button>
      {book && <Book of={of} />}
    </section>
  )
}
function Book({ of }: { of: "dive" | "rod" }) {
  const log = useMemo(lakeLog, []),
    caught = useMemo(catches, []),
    all =
      of === "rod"
        ? fish.map((f) => ({
            id: f.id,
            name: f.name,
            bits: model(f),
            got: !!caught[f.id],
            note: caught[f.id] ? caught[f.id].toFixed(1) + " lb" : "",
          }))
        : life.map((l) => ({
            id: l.id,
            name: l.name,
            bits: l.bits,
            got: !!log.life[l.id],
            note: log.life[l.id]
              ? log.life[l.id] > 1
                ? `Seen ${log.life[l.id]} times`
                : "Seen once"
              : "",
          }))
  return (
    <div className="tackleLog">
      <p>
        {of === "rod"
          ? `${all.filter((a) => a.got).length} of ${all.length} kinds caught`
          : `${all.filter((a) => a.got).length} of ${all.length} animals, ${log.sites.length} of ${sites.length} wrecks`}
      </p>
      <ul>
        {all.map((a) => (
          <li key={a.id} data-got={a.got}>
            <Turntable bits={a.bits} wide={92} high={62} dark={!a.got} />
            <b>{a.got ? a.name : "?"}</b>
            <small>{a.note}</small>
          </li>
        ))}
      </ul>
      {of === "dive" && (
        <ol>
          {sites.map((s) => {
            const got = log.sites.includes(s.id)
            return (
              <li key={s.id} data-got={got}>
                <b>{got ? s.name : "Not found yet"}</b>
                {got && <small>{s.said}</small>}
              </li>
            )
          })}
        </ol>
      )}
      {of === "dive" && (
        <p>
          The wrecks are out in the open lake. In free roam, swim or take a boat
          out and dive.
        </p>
      )}
    </div>
  )
}
