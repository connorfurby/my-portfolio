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
  collection,
  golden,
  modelOf,
  PATTERN,
  patterns,
  paintArm,
  rarity,
} from "./arms"
import { corps } from "./corps"
import CorpsPage from "./Barracks"
import { count } from "./count"
import {
  dressArm,
  fit,
  fitted,
  fittings,
  gearLevel,
  gears,
  hasFitting,
  hasToss,
  slots,
  tosses,
} from "./gear"
import {
  armRank,
  deeds,
  did,
  learned,
  LEARNS,
  nextSharp,
  RANKS,
  recordOf,
  hasSkin,
  rewards,
  skins,
  skinsOf,
  sharpest,
  xpAt,
} from "./mastery"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { X } from "./icons"
import { buy, improve, levelOf, owns } from "./purse"
import { paints } from "./tuning"
import { Balance, Curd, usePurse } from "./Wallet"
import Turntable from "./Turntable"
import {
  Heart,
  Numbers,
  onWall,
  plainWall,
  RackBar,
  WallBar,
  type Wall,
} from "./RackView"
import { fill, love, racks } from "./racks"
import Swap, { Rung } from "./Swap"

const shelves = [
  "Blasters",
  "Upgrade",
  "Parts",
  "Throw",
  "Wear",
  "Corps",
] as const
type Shelf = (typeof shelves)[number]
// Every blaster there is: which three to carry, and how good to make them.
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0")
export default function Armory({
  can,
  close,
  defend,
  first,
}: {
  // "corps" opens on that page.
  first?: string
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
    [shelf, turn] = useState<Shelf>(first === "corps" ? "Corps" : "Blasters"),
    [on, put] = useState(fitted),
    [wall, hang] = useState<Wall>(plainWall),
    [loved, adore] = useState(() => racks().loved),
    // Counts up when the rack changes from outside of its own buttons.
    [rack, restock] = useState(0),
    [trying, attempt] = useState<[string, number, number] | null>(null)
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/armory")
  }, [])
  const a = armOf(id),
    level = armLevel(id),
    rank = armRank(id),
    { xp } = recordOf(id),
    cap = sharpest(rank),
    mine = armed(id),
    grown = levelOf(p.xp) >= a.level,
    coat = trying ? trying[1] : (coats[id] ?? a.coat),
    price = armCost(level)
  useEffect(() => {
    model(dressArm(id, modelOf(armOf(id), coat), on[id]))
  }, [id, coat, on])
  const shown = onWall(arms, wall, armed, loved)
  return (
    <dialog
      className="eggBook closet shop armory"
      ref={box}
      tabIndex={-1}
      aria-label="Armory"
      onClose={close}
    >
      <div
        className="closetMirror shopFloor armRoom"
        style={{ ["--rare" as string]: rarity[a.rare][1] }}
        data-rare={a.rare}
      >
        <Turntable bits={bits} wide={320} high={200} spin label={a.name} />
        <div className="shopStats">
          <b>
            {a.name}{" "}
            <button
              className="loveIt"
              aria-pressed={loved.includes(id)}
              aria-label={
                loved.includes(id) ? "Not a favorite" : "Make it a favorite"
              }
              onClick={() => {
                adore(love(id).loved)
                flight.sfx("tap")
              }}
            >
              <Heart on={loved.includes(id)} />
            </button>
          </b>
          <span style={{ color: rarity[a.rare][1] }}>{rarity[a.rare][0]}</span>
          <span>{a.line}</span>
          {mine && (
            <div className="armRank">
              <span>Rank {rank}</span>
              <i aria-hidden>
                <i
                  style={{
                    width:
                      (rank >= RANKS
                        ? 1
                        : (xp - xpAt(rank)) / (xpAt(rank + 1) - xpAt(rank))) *
                        100 +
                      "%",
                  }}
                />
              </i>
              <small>
                {rank >= RANKS
                  ? "Nothing left to learn"
                  : `${(xpAt(rank + 1) - xp).toLocaleString("en-US")} to go`}
              </small>
            </div>
          )}
          <Numbers id={id} kit={kit} key={kit.join()} />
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
          <Swap at="arms" leave={() => box.current?.close()} />
          <Balance />
          <button aria-label="Close" onClick={() => box.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <RackBar
          key={rack}
          id={id}
          mine={mine}
          look={(v) => {
            pick(v)
            attempt(null)
          }}
          changed={set}
        />
        <div className="closetTabs armTabs" role="tablist" aria-label="Shelves">
          {shelves.map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={shelf === s}
              onClick={() => {
                turn(s)
                flight.sfx("tap")
              }}
            >
              <Rung id={s}>{s}</Rung>
              {s === "Corps" && corps().points > 0 && (
                <i className="armDot">{corps().points}</i>
              )}
            </button>
          ))}
        </div>
        <div className="closetPage" key={shelf}>
          {shelf === "Parts" && (
            <Parts
              id={id}
              mine={mine}
              on={on[id]}
              set={(slot, part) => {
                fit(id, slot, part)
                put(fitted())
                flight.sfx(part ? "click" : "tap")
              }}
            />
          )}
          {shelf === "Throw" && <Throwables level={levelOf(p.xp)} />}
          {shelf === "Wear" && <Wearables />}
          {shelf === "Corps" && <CorpsPage />}
          {shelf === "Upgrade" && mine ? (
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
                  disabled={level >= BEST || level >= cap || p.curds < price}
                  onClick={() => {
                    if (improve("arm." + id, price)) flight.sfx("found")
                  }}
                >
                  {level >= BEST ? (
                    "Best there is"
                  ) : level >= cap ? (
                    `At rank ${nextSharp(level)}`
                  ) : (
                    <>
                      <Curd size={16} /> {price}
                    </>
                  )}
                </button>
              </li>
              <li>
                <div>
                  <b>{learned[a.kind][0]}</b>
                  <span>{learned[a.kind][1]}</span>
                </div>
                <em>{rank >= LEARNS ? "Learned" : `Rank ${LEARNS}`}</em>
              </li>
              <li className="armRoad">
                <b>What’s ahead</b>
                <ol>
                  {rewards(a)
                    .filter((r) => r.rank > rank)
                    .slice(0, 5)
                    .map((r) => (
                      <li key={r.rank + r.name}>
                        <small>Rank {r.rank}</small> {r.name}
                      </li>
                    ))}
                  {rank >= RANKS && <li>All of it. It wears gold now.</li>}
                </ol>
              </li>
              {!kit.includes(id) && (
                <li className="shopNote">
                  Tap “Put here” on one of the three above to carry this
                  instead.
                </li>
              )}
            </ul>
          ) : shelf !== "Upgrade" ? null : (
            <p className="closetNote">
              {grown
                ? "Buy it and it goes straight on your rack."
                : `Yours to buy from level ${a.level}. You’re level ${levelOf(p.xp)}, and everything you play counts.`}
            </p>
          )}
          {shelf === "Blasters" && (
            <WallBar w={wall} set={hang} n={shown.length} />
          )}
          {shelf === "Blasters" && !shown.length && (
            <p className="closetNote">
              {wall.own === "loved"
                ? "No favorites yet. Tap the heart by a blaster’s name."
                : "None like that."}
            </p>
          )}
          <div className="shopTiles armTiles" hidden={shelf !== "Blasters"}>
            {shown.map((o) => {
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
                  <b>
                    {o.name} {loved.includes(o.id) && <Heart on size={13} />}
                  </b>
                  <small>
                    {have ? (
                      `Rank ${armRank(o.id)}`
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
          {mine && shelf === "Upgrade" && (
            <section>
              <h3>
                Patterns{" "}
                <small>
                  {skinsOf(id)} of {patterns.length - 1} won with this one
                </small>
              </h3>
              <div className="armSkins">
                {patterns.map((q, i) => {
                  const have = hasSkin(id, i),
                    s = skins[i],
                    now = s ? Math.min(s.goal, did(id, s.deed)) : skinsOf(id),
                    goal = s ? s.goal : skins.length
                  return (
                    <button
                      key={q.name}
                      aria-pressed={coat === PATTERN + i}
                      aria-disabled={!have}
                      data-have={have}
                      onClick={() => {
                        if (!have) return
                        attempt(null)
                        paintArm(id, PATTERN + i)
                        dip(armPaint())
                        flight.sfx("found")
                      }}
                    >
                      <span aria-hidden>
                        {Array.from({ length: 16 }, (_, k) => (
                          <i
                            key={k}
                            style={{
                              background: hex(
                                q.inks[
                                  q.at(k % 8, k < 8 ? 0 : 1) % q.inks.length
                                ],
                              ),
                            }}
                          />
                        ))}
                      </span>
                      <b>{q.name}</b>
                      {!have && (
                        <small>
                          {s ? deeds[s.deed](s.goal) : "Win all nine others"}
                          <i aria-hidden>
                            <i style={{ width: (now / goal) * 100 + "%" }} />
                          </i>
                        </small>
                      )}
                    </button>
                  )
                })}
              </div>
            </section>
          )}
          {mine && shelf === "Upgrade" && (
            <section>
              <h3>Paint</h3>
              <p className="shopNote">
                Paint you buy here works in the Garage too.
              </p>
              <div className="shopInks">
                <button
                  disabled={rank < RANKS}
                  aria-pressed={coat === golden}
                  onClick={() => {
                    attempt(null)
                    paintArm(id, golden)
                    dip(armPaint())
                    flight.sfx("found")
                  }}
                >
                  <i style={{ background: hex(golden) }} />
                  <span>Solid gold</span>
                  {rank < RANKS && <small>Rank {RANKS}</small>}
                </button>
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
                const next = [kit[0], kit[1], id]
                fill(next)
                set(next)
                restock(rack + 1)
                flight.sfx("grab")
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

// What is bolted on, and what it would take to get the rest.
function Parts({
  id,
  mine,
  on,
  set,
}: {
  id: string
  mine: boolean
  on: ReturnType<typeof fitted>[string] | undefined
  set: (slot: (typeof slots)[number]["id"], part: string | undefined) => void
}) {
  if (!mine)
    return (
      <p className="closetNote">
        Parts are won with the blaster they go on. Get this one first.
      </p>
    )
  return (
    <>
      <p className="shopNote">
        Nothing here is for sale. Each part is won by doing something with this
        blaster, in any mode.
      </p>
      {slots.map((s) => (
        <section key={s.id} className="armParts">
          <h3>{s.name}</h3>
          <div>
            <button
              aria-pressed={!on?.[s.id]}
              onClick={() => set(s.id, undefined)}
            >
              <b>{s.plain}</b>
            </button>
            {fittings
              .filter((f) => f.slot === s.id)
              .map((f) => {
                const have = hasFitting(id, f.id),
                  now = f.deed ? did(id, f.deed) : armRank(id)
                return (
                  <button
                    key={f.id}
                    aria-pressed={on?.[s.id] === f.id}
                    aria-disabled={!have}
                    data-have={have}
                    onClick={() => have && set(s.id, f.id)}
                  >
                    <b>{f.name}</b>
                    <span>{f.line}</span>
                    {!have && (
                      <>
                        <small>
                          {f.deed
                            ? `${deeds[f.deed](f.goal)}. ${Math.min(now, f.goal)} so far`
                            : `Comes at rank ${f.goal}`}
                        </small>
                        <i aria-hidden>
                          <i
                            style={{
                              width: Math.min(1, now / f.goal) * 100 + "%",
                            }}
                          />
                        </i>
                      </>
                    )}
                  </button>
                )
              })}
          </div>
        </section>
      ))}
    </>
  )
}
function Throwables({ level }: { level: number }) {
  const p = usePurse()
  return (
    <ul className="shopParts">
      {tosses.map((t) => {
        const have = hasToss(t)
        return (
          <li key={t.id}>
            <Turntable bits={t.bits} wide={56} high={48} />
            <div>
              <b>{t.name}</b>
              <span>{t.line}</span>
            </div>
            <button
              disabled={have || level < t.level || p.curds < t.price}
              onClick={() => {
                if (buy("toss:" + t.id, t.price)) flight.sfx("coin")
              }}
            >
              {have ? (
                "Yours"
              ) : level < t.level ? (
                `Level ${t.level}`
              ) : (
                <>
                  <Curd size={16} /> {t.price}
                </>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
function Wearables() {
  const p = usePurse()
  return (
    <ul className="shopParts">
      {gears.map((g) => {
        const l = gearLevel(g.id),
          price = g.prices[l]
        return (
          <li key={g.id}>
            <div>
              <b>{g.name}</b>
              <span>{g.line(Math.min(l + 1, g.prices.length))}</span>
              <i aria-label={`${l} of ${g.prices.length}`}>
                {g.prices.map((_, i) => (
                  <i key={i} data-on={i < l} />
                ))}
              </i>
            </div>
            <button
              disabled={price === undefined || p.curds < price}
              onClick={() => {
                if (improve("gear." + g.id, price)) flight.sfx("found")
              }}
            >
              {price === undefined ? (
                "Best there is"
              ) : (
                <>
                  <Curd size={16} /> {price}
                </>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
