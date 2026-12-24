"use client"
import { useEffect, useRef, useState } from "react"
import {
  armCost,
  armed,
  armLevel,
  armOf,
  armPaint,
  arms,
  BEST,
  carried,
  carry,
  collection,
  modelOf,
  paintArm,
  punch,
  rarity,
  sharp,
} from "./arms"
import { count } from "./count"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { X } from "./icons"
import { buy, improve, levelOf, owns } from "./purse"
import { paints } from "./tuning"
import { Balance, Curd, usePurse } from "./Wallet"
import { Turntable } from "./Workshop"

// Every blaster there is: which three to carry, and how good to make them.
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0")
export default function Armory({
  can,
  close,
  defend,
}: {
  can: boolean
  close: () => void
  defend: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    p = usePurse(),
    [id, pick] = useState(() => carried()[0]),
    [kit, set] = useState(carried),
    [coats, dip] = useState(armPaint),
    [bits, model] = useState<Bit[]>([]),
    [trying, attempt] = useState<[string, number, number] | null>(null)
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/armory")
  }, [])
  const a = armOf(id),
    level = armLevel(id),
    now = sharp(a, level),
    mine = armed(id),
    grown = levelOf(p.xp) >= a.level,
    coat = trying ? trying[1] : (coats[id] ?? a.coat),
    price = armCost(level)
  useEffect(() => {
    model(modelOf(armOf(id), coat))
  }, [id, coat])
  const equip = (slot: number) => {
    const next = [...kit],
      was = next.indexOf(id)
    if (was >= 0) next[was] = next[slot]
    next[slot] = id
    set(next)
    carry(next)
    flight.sfx("grab")
  }
  const top = 700,
    stats: [string, number, string][] = [
      [
        "Damage",
        Math.sqrt(punch(now) / top),
        `${Math.round(punch(now))} a second`,
      ],
      ["Reach", now.far / 120, `${now.far} meters`],
      ["Magazine", Math.sqrt(now.mag / 200), `${now.mag}`],
      ["Reload", 1 - now.load / 3.6, `${now.load.toFixed(1)} seconds`],
    ]
  return (
    <dialog
      className="eggBook closet shop"
      ref={box}
      tabIndex={-1}
      aria-label="Armory"
      onClose={close}
    >
      <div className="closetMirror shopFloor armRoom">
        <Turntable bits={bits} wide={320} high={200} spin label={a.name} />
        <div className="shopStats">
          <b>{a.name}</b>
          <span style={{ color: rarity[a.rare][1] }}>{rarity[a.rare][0]}</span>
          <span>{a.line}</span>
          {stats.map(([name, v, say]) => (
            <div key={name}>
              <span>{name}</span>
              <i aria-hidden>
                <i style={{ width: Math.max(4, Math.min(1, v) * 100) + "%" }} />
              </i>
              <small>{say}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="closetSide">
        <header>
          <h2>
            Armory{" "}
            <small>
              {collection()} of {arms.length}
            </small>
          </h2>
          <Balance />
          <button aria-label="Close" onClick={() => box.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <div className="armSlots" role="group" aria-label="What you carry">
          {kit.map((k, i) => (
            <button
              key={i}
              disabled={!mine}
              aria-pressed={k === id}
              style={{ ["--rare" as string]: rarity[armOf(k).rare][1] }}
              onClick={() => (k === id ? undefined : equip(i))}
            >
              <Turntable bits={armOf(k).bits} wide={96} high={44} />
              <span>
                {i + 1}. {armOf(k).name}
              </span>
            </button>
          ))}
        </div>
        <div className="closetPage">
          {mine ? (
            <ul className="shopParts">
              <li>
                <div>
                  <b>Sharpen it</b>
                  <span>More damage, a bigger magazine, a quicker reload</span>
                  <i aria-label={`${level} of ${BEST}`}>
                    {Array.from({ length: BEST }, (_, i) => (
                      <i key={i} data-on={i < level} />
                    ))}
                  </i>
                </div>
                <button
                  disabled={level >= BEST || p.curds < price}
                  onClick={() => {
                    if (improve("arm." + id, price)) flight.sfx("found")
                  }}
                >
                  {level >= BEST ? (
                    "Best there is"
                  ) : (
                    <>
                      <Curd size={16} /> {price}
                    </>
                  )}
                </button>
              </li>
              {!kit.includes(id) && (
                <li className="shopNote">
                  Tap one of the three slots above to carry this instead.
                </li>
              )}
            </ul>
          ) : (
            <p className="closetNote">
              {grown
                ? "Buy it, then put it in one of the three slots above."
                : `Yours to buy from level ${a.level}. You’re level ${levelOf(p.xp)}, and everything you play counts.`}
            </p>
          )}
          <div className="shopTiles armTiles">
            {arms.map((o) => {
              const have = armed(o.id),
                near = levelOf(p.xp) >= o.level
              return (
                <button
                  key={o.id}
                  aria-pressed={o.id === id}
                  style={{ ["--rare" as string]: rarity[o.rare][1] }}
                  onClick={() => {
                    pick(o.id)
                    attempt(null)
                    flight.sfx("tap")
                  }}
                >
                  <Turntable bits={o.bits} wide={96} high={56} dark={!have} />
                  <b>{o.name}</b>
                  <small>
                    {have ? (
                      armLevel(o.id) ? (
                        `Sharpened ${armLevel(o.id)}`
                      ) : (
                        "Yours"
                      )
                    ) : near ? (
                      <>
                        <Curd size={14} /> {o.price}
                      </>
                    ) : (
                      `Level ${o.level}`
                    )}
                  </small>
                </button>
              )
            })}
          </div>
          {mine && (
            <section>
              <h3>Paint</h3>
              <p className="shopNote">
                Paint you buy here works in the Workshop too.
              </p>
              <div className="shopInks">
                {paints.map(([name, ink, cost]) => {
                  const free = !cost || owns("paint:" + ink)
                  return (
                    <button
                      key={name}
                      aria-pressed={coat === ink}
                      onClick={() => {
                        if (!free) return attempt([name, ink, cost])
                        attempt(null)
                        paintArm(id, ink)
                        dip(armPaint())
                        flight.sfx("tap")
                      }}
                    >
                      <i style={{ background: hex(ink) }} />
                      <span>{name}</span>
                      {!free && (
                        <small>
                          <Curd size={14} /> {cost}
                        </small>
                      )}
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </div>
        <footer>
          {trying ? (
            <>
              <button
                className="main"
                disabled={p.curds < trying[2]}
                onClick={() => {
                  if (!buy("paint:" + trying[1], trying[2])) return
                  paintArm(id, trying[1])
                  dip(armPaint())
                  attempt(null)
                  flight.sfx("coin")
                }}
              >
                {p.curds < trying[2] ? (
                  `${trying[2] - p.curds} more curds to go`
                ) : (
                  <>
                    Buy {trying[0]} for <Curd /> {trying[2]}
                  </>
                )}
              </button>
              <button onClick={() => attempt(null)}>Leave it</button>
            </>
          ) : !mine ? (
            <button
              className="main"
              disabled={!grown || p.curds < a.price}
              onClick={() => {
                if (!buy("arm:" + id, a.price)) return
                flight.sfx("all")
                // Straight into the last slot, since that's why they bought it.
                equip(2)
              }}
            >
              {!grown ? (
                `Reach level ${a.level} first`
              ) : p.curds < a.price ? (
                `${a.price - p.curds} more curds to go`
              ) : (
                <>
                  Buy it for <Curd /> {a.price}
                </>
              )}
            </button>
          ) : (
            <button className="main" disabled={!can} onClick={defend}>
              Defend something
            </button>
          )}
        </footer>
      </div>
    </dialog>
  )
}
