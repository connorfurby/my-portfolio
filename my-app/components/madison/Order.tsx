"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { X } from "./icons"
import type { Bit } from "./engine"
import { eateries } from "./eateries"
import { counterOf, serving, standOf, turns, type Food } from "./larder"
import { pay, purse } from "./purse"
import { findOf, foundIt, grades, pickUp, tally, today } from "./satchel"
import Turntable from "./Turntable"
import { rares } from "./wildbook"

export type Counter =
  | { door: string; name: string; trade: string }
  | { stand: string; when: string }
// Always more than finding it pays. See PAY in satchel.ts.
const cost = (d: Food) => [0, 20, 40, 80, 180, 420][d.rare]
const signs: Record<string, string> = {
  CURDS: "Cheese curds",
  HONEY: "Honey",
  BREAD: "Bread",
  APPLES: "Apples and pears",
  KALE: "Greens and roots",
  FLOWERS: "Cut flowers",
  CORN: "Corn, beans and peppers",
  MAPLE: "Maple syrup",
  JAM: "Jam and preserves",
  SQUASH: "Squash and potatoes",
  BERRIES: "Berries",
  CIDER: "Cider",
}
// What's on the counter, close up, and what it costs in curds.
export default function Order({
  at,
  close,
  took,
}: {
  at: Counter
  close: () => void
  took: (bits: Bit[]) => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    [turn, again] = useState(0),
    { list, special, title, line } = useMemo(() => {
      if ("stand" in at)
        return {
          list: standOf(at.stand, at.when).slice(0, 8) as Food[],
          special: null,
          title: signs[at.stand] ?? "The stand",
          line: "Dane County Farmers’ Market. Whatever’s ripe is what there is.",
        }
      const c = counterOf(at.door, at.trade, today())
      return {
        list: [...c.always, ...(c.special ? [c.special] : [])] as Food[],
        special: c.special,
        title: at.name,
        line: "A made-up menu, for a made-up counter. The real one is on their door.",
      }
    }, [at]),
    id = "stand" in at ? at.stand : at.door,
    share = "stand" in at ? 50 : 28,
    [now, tick] = useState(() => Date.now()),
    up = serving(id, now, share),
    soon = turns(id, now, share),
    // Somewhere that is, for anybody who's hungry now.
    others = useMemo(
      () =>
        eateries
          .filter(([door]) => door !== id && serving(door, now))
          .sort((a, b) => a[1].length - b[1].length)
          .slice(0, 4)
          .map((v) => v[1]),
      [id, now],
    ),
    curds = purse().curds,
    bag = "door" in at ? "togo." + slugged(at.door) : ""
  useEffect(() => {
    const d = box.current
    d?.showModal()
    const beat = setInterval(() => tick(Date.now()), 20_000)
    return () => {
      clearInterval(beat)
      d?.close()
    }
  }, [])
  const order = (d: Food) => {
    const price = cost(d)
    if (purse().curds < price || !serving(id, Date.now(), share)) return
    pay(price)
    pickUp(d.id)
    if (bag && findOf(bag) && !foundIt(findOf(bag)!))
      setTimeout(() => pickUp(bag), 3200)
    took(d.bits())
    again(turn + 1)
  }
  const had = list.filter((d) => foundIt(findOf(d.id)!)).length,
    all = tally("food")
  return (
    <dialog
      className="order"
      ref={box}
      onClose={close}
      onClick={(e) => e.target === box.current && close()}
      aria-label={title}
    >
      <header>
        <div>
          <h2>{title}</h2>
          <p>{line}</p>
        </div>
        <button className="orderShut" onClick={close} aria-label="Leave">
          <X size={20} />
        </button>
      </header>
      <p className="orderHours" data-open={up || undefined}>
        <b>{up ? "Taking orders" : "Kitchen’s closed"}</b>
        {up
          ? `Last orders in ${soon} ${soon === 1 ? "minute" : "minutes"}.`
          : `Back in ${soon} minutes. Serving now: ${others.join(", ")}.`}
      </p>
      <ul>
        {list.map((d) => {
          const own = foundIt(findOf(d.id)!),
            price = cost(d)
          return (
            <li
              key={d.id}
              data-own={own || undefined}
              data-special={d === special || undefined}
            >
              <Turntable bits={d.bits()} wide={132} high={96} spin={!own} />
              <div>
                <small
                  style={{
                    color: d === special ? "#ffd04a" : rares[d.rare].ink,
                  }}
                >
                  {d === special ? "Only today" : grades[d.rare]}
                  {own ? ", had it" : ""}
                </small>
                <b>{d.name}</b>
                <p>{d.line}</p>
              </div>
              <button disabled={curds < price || !up} onClick={() => order(d)}>
                {!up
                  ? "Closed"
                  : curds < price
                    ? `Needs ${price} curds`
                    : `${price} curds`}
              </button>
            </li>
          )
        })}
      </ul>
      <footer>
        <span>
          {had} of {list.length} here, {all.done} of {all.of} in all
        </span>
        <span>{curds.toLocaleString("en-US")} curds on you</span>
      </footer>
    </dialog>
  )
}
const slugged = (door: string) => door.toLowerCase().replace(/\s/g, "-")
