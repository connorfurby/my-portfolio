"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { X } from "./icons"
import { empty } from "./models"
import { prized } from "./prices"
import { buy, improve, owns } from "./purse"
import { garage, type Ride } from "./rides"
import {
  bars,
  builds,
  coats,
  cost,
  dress,
  flames,
  glows,
  horns,
  levelsOf,
  MOST,
  nextCost,
  paints,
  plume,
  save,
  topper,
  toppers,
  unlocked,
  upgrades,
  wheels,
  wraps,
  type Build,
} from "./tuning"
import type { SoundName } from "./sound"
import { portrait, seated, mine } from "./wardrobe"
import { Balance, Curd, usePurse } from "./Wallet"

// Every vehicle there is, on a turntable, with paint, parts and a better engine.
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0"),
  sits: Partial<Record<Ride, [number, number, number, boolean?]>> = {
    moped: [0, 1.15, -0.4, true],
    bike: [0, 1.5, -0.2, true],
    boat: [0, 0.95, -1.7],
    zamboni: [0, 2.4, -1.2],
    cruiser: [-0.4, 1.16, -0.45],
    kart: [0, 0.66, -0.35],
  }
export function Turntable({
  bits,
  wide,
  high,
  spin = false,
  label,
  dark = false,
}: {
  bits: Bit[]
  wide: number
  high: number
  spin?: boolean
  label?: string
  dark?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    way = useRef({ yaw: 0.75, held: -1, x: 0, push: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let far = 0.6,
      tall = 0.5,
      low = 1e9
    for (const [x, y, z, w, h, d] of bits) {
      far = Math.max(far, Math.hypot(Math.abs(x) + w / 2, Math.abs(z) + d / 2))
      tall = Math.max(tall, y + h)
      low = Math.min(low, y)
    }
    low = Math.min(0, low)
    // Whichever runs out first: the width, or the height with some of the length
    // showing from above.
    const k = Math.min(
        (wide * 0.48) / far,
        (high * 0.84) / (tall - low + far * 0.5),
      ),
      limbs = [
        {
          at: [0, 0, 0] as [number, number, number],
          bits: dark ? bits.map((b) => shade(b)) : bits,
        },
      ],
      show = () =>
        portrait(el, limbs, way.current.yaw, {
          scale: (k * 3.7) / high,
          drop: low * k - far * 0.26 * k + high * 0.05,
        })
    show()
    if (!spin || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let frame = 0,
      before = performance.now()
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (now - before < 32) return
      const dt = Math.min(0.1, (now - before) / 1000),
        w = way.current
      before = now
      if (w.held < 0) {
        w.yaw += (0.45 + w.push) * dt
        w.push *= Math.exp(-dt * 2.4)
      }
      show()
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [bits, wide, high, spin, dark])
  return (
    <canvas
      ref={ref}
      width={wide}
      height={high}
      className="mirror"
      role="img"
      aria-label={label}
      aria-hidden={label ? undefined : true}
      onPointerDown={(e) => {
        if (!spin) return
        e.currentTarget.setPointerCapture(e.pointerId)
        way.current.held = e.pointerId
        way.current.x = e.clientX
      }}
      onPointerMove={(e) => {
        const w = way.current
        if (w.held !== e.pointerId) return
        const d = e.clientX - w.x
        w.x = e.clientX
        w.yaw += d * 0.012
        w.push = d * 0.3
      }}
      onPointerUp={() => (way.current.held = -1)}
      onPointerCancel={() => (way.current.held = -1)}
    />
  )
}
const shade = (b: Bit): Bit => {
  const k = [...b] as unknown as Bit
  k[6] = 0x241c40
  k[7] = 0
  return k
}
const looks = (r: Ride, b: Build): Bit[] => {
  const s = sits[r]
  return [
    ...dress(r, empty(garage[r].bits), b),
    ...(s ? seated(mine(), s[0], s[1], s[2], { astride: !!s[3] }) : []),
  ]
}
const tabs = ["Upgrades", "Paint", "Wheels", "Topper", "Effects"] as const
export default function Workshop({
  first,
  can,
  close,
  drive,
}: {
  first?: string
  can: boolean
  close: () => void
  drive: (r: Ride) => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    rail = useRef<HTMLDivElement>(null),
    [ride, pick] = useState<Ride>(
      first && first in garage ? (first as Ride) : "racer",
    ),
    [tab, turn] = useState<(typeof tabs)[number]>("Upgrades"),
    [all, put] = useState(builds),
    // Something being tried on that hasn't been paid for.
    [trying, attempt] = useState<{
      id: string
      name: string
      price: number
      change: Build
    } | null>(null),
    p = usePurse()
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/workshop")
    rail.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" })
  }, [])
  const build = all[ride] ?? {},
    shown = { ...build, ...trying?.change },
    mineYet = unlocked(ride),
    [bits, set] = useState<Bit[]>([]),
    stamp = JSON.stringify(shown) + ride
  useEffect(() => {
    set(looks(ride, shown))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp])
  const apply = (change: Build) => {
      const next = { ...build, ...change }
      put({ ...all, [ride]: next })
      save(ride, next)
      attempt(null)
      flight.sfx("tap")
    },
    // Free or already bought goes straight on. Anything else gets tried first.
    choose = (id: string, name: string, price: number, change: Build) => {
      if (!mineYet) return attempt({ id, name, price: 0, change })
      if (!price || owns(id)) return apply(change)
      attempt({ id, name, price, change })
      flight.sfx("tap")
    },
    take = () => {
      if (!trying || !buy(trying.id, trying.price)) return
      apply(trying.change)
      flight.sfx("coin")
    }
  const levels = levelsOf(ride),
    tag = (id: string, price?: number) =>
      price && !owns(id) ? (
        <small>
          <Curd size={14} /> {price}
        </small>
      ) : null
  const dyes = (
    title: string,
    kind: string,
    set: [string, number, number?][],
    now: number,
    change: (ink: number) => Build,
  ) => (
    <section>
      <h3>{title}</h3>
      <div className="shopInks">
        {set.map(([name, ink, price]) => (
          <button
            key={name}
            aria-pressed={now === ink}
            title={name}
            onClick={() =>
              choose(kind + ":" + ink, name, price ?? 0, change(ink))
            }
          >
            <i style={{ background: ink ? hex(ink) : "none" }} />
            <span>{name}</span>
            {tag(kind + ":" + ink, price)}
          </button>
        ))}
      </div>
    </section>
  )
  return (
    <dialog
      className="eggBook closet shop"
      ref={box}
      tabIndex={-1}
      aria-label="Workshop"
      onClose={close}
    >
      <div className="closetMirror shopFloor">
        <Turntable
          bits={bits}
          wide={320}
          high={220}
          spin
          label={garage[ride].name}
        />
        <div className="shopStats">
          <b>{garage[ride].name}</b>
          <span>{garage[ride].line}</span>
          {bars(ride).map(([name, was, now]) => (
            <div key={name}>
              <span>{name}</span>
              <i aria-hidden>
                <i data-new style={{ width: Math.min(100, now * 100) + "%" }} />
                <i style={{ width: Math.min(100, was * 100) + "%" }} />
              </i>
            </div>
          ))}
        </div>
      </div>
      <div className="closetSide">
        <header>
          <h2>Workshop</h2>
          <Balance />
          <button aria-label="Close" onClick={() => box.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <div className="shopRail" ref={rail}>
          {(Object.keys(garage) as Ride[]).map((id) => (
            <button
              key={id}
              aria-pressed={id === ride}
              onClick={(e) => {
                pick(id)
                attempt(null)
                e.currentTarget.scrollIntoView({
                  inline: "center",
                  block: "nearest",
                  behavior: "smooth",
                })
              }}
            >
              <Still ride={id} build={all[id]} dark={!unlocked(id)} />
              <span>{garage[id].name}</span>
            </button>
          ))}
        </div>
        <div className="closetRacks shopTabs" role="tablist">
          {tabs.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={t === tab}
              onClick={() => {
                turn(t)
                attempt(null)
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="closetPage" role="tabpanel">
          {!mineYet && (
            <p className="closetNote">
              Try anything on it. It’s yours for {cost[ride]} curds.
            </p>
          )}
          {tab === "Upgrades" && (
            <ul className="shopParts">
              {upgrades.map((u) => {
                const n = levels[u.id],
                  price = nextCost(n),
                  full = n >= MOST
                return (
                  <li key={u.id}>
                    <div>
                      <b>{u.name}</b>
                      <span>{u.line}</span>
                      <i aria-label={`${n} of ${MOST}`}>
                        {Array.from({ length: MOST }, (_, i) => (
                          <i key={i} data-on={i < n} />
                        ))}
                      </i>
                    </div>
                    <button
                      disabled={full || !mineYet || p.curds < price}
                      onClick={() => {
                        if (!improve(ride + "." + u.id, price)) return
                        save(ride, build)
                        flight.sfx("found")
                      }}
                    >
                      {full ? (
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
              <li className="shopNote">
                Race times made with better parts stay off the shared board, so
                it’s fair on everybody. They still pay.
              </li>
            </ul>
          )}
          {tab === "Paint" && (
            <>
              {dyes(
                "Body",
                "paint",
                paints,
                shown.paint ?? coats[ride],
                (paint) => ({ paint }),
              )}
              <section>
                <h3>Pattern</h3>
                <div className="shopTiles">
                  {wraps.map((w) => (
                    <button
                      key={w.id}
                      aria-pressed={(shown.wrap ?? "none") === w.id}
                      onClick={() =>
                        choose("wrap:" + w.id, w.name, w.price, { wrap: w.id })
                      }
                    >
                      <Still ride={ride} build={{ ...shown, wrap: w.id }} />
                      <b>{w.name}</b>
                      {tag("wrap:" + w.id, w.price)}
                    </button>
                  ))}
                </div>
              </section>
              {dyes(
                "Pattern color",
                "paint",
                paints,
                shown.trim ?? 0xfff1e2,
                (trim) => ({ trim }),
              )}
            </>
          )}
          {tab === "Wheels" &&
            (/^(bike|boat|hover)$/.test(ride) ? (
              <p className="closetNote">
                {ride === "bike"
                  ? "Bike wheels are all spokes. Nothing to change."
                  : "No wheels on this one."}
              </p>
            ) : (
              dyes("Rims", "rims", wheels, shown.rims ?? 0x8f88a0, (rims) => ({
                rims,
              }))
            ))}
          {tab === "Topper" && (
            <div className="shopTiles">
              {toppers
                .filter((t) => !prized["top:" + t.id] || owns("top:" + t.id))
                .map((t) => (
                  <button
                    key={t.id}
                    aria-pressed={(shown.topper ?? "none") === t.id}
                    onClick={() =>
                      choose("top:" + t.id, t.name, t.price, { topper: t.id })
                    }
                  >
                    <Piece id={t.id} />
                    <b>{t.name}</b>
                    {tag("top:" + t.id, t.price)}
                  </button>
                ))}
            </div>
          )}
          {tab === "Effects" && (
            <>
              {!garage[ride].wet &&
                dyes("Underglow", "glow", glows, shown.glow ?? 0, (glow) => ({
                  glow,
                }))}
              <section>
                <h3>Boost</h3>
                <div className="shopInks">
                  {flames.map((f) => (
                    <button
                      key={f.id}
                      aria-pressed={(shown.flame ?? "fire") === f.id}
                      onClick={() =>
                        choose("flame:" + f.id, f.name, f.price, {
                          flame: f.id,
                        })
                      }
                    >
                      <i
                        style={{
                          background: `linear-gradient(90deg, ${plume[f.id]
                            .map(
                              (c, i, a) =>
                                `${hex(c)} ${(i / a.length) * 100}% ${((i + 1) / a.length) * 100}%`,
                            )
                            .join(", ")})`,
                        }}
                      />
                      <span>{f.name}</span>
                      {tag("flame:" + f.id, f.price)}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <h3>Horn</h3>
                <div className="shopInks">
                  {horns.map((h) => (
                    <button
                      key={h.id}
                      aria-pressed={(shown.horn ?? "horn") === h.id}
                      onClick={() => {
                        flight.sfx(h.id as SoundName)
                        choose("horn:" + h.id, h.name, h.price, { horn: h.id })
                      }}
                    >
                      <span>{h.name}</span>
                      {tag("horn:" + h.id, h.price)}
                    </button>
                  ))}
                </div>
                <p className="shopNote">
                  You’ll need the sound on to hear them.
                </p>
              </section>
            </>
          )}
        </div>
        <footer>
          {!mineYet ? (
            <button
              className="main"
              disabled={p.curds < (cost[ride] ?? 0)}
              onClick={() => {
                if (buy("car:" + ride, cost[ride] ?? 0)) {
                  attempt(null)
                  flight.sfx("all")
                }
              }}
            >
              {p.curds < (cost[ride] ?? 0) ? (
                `${(cost[ride] ?? 0) - p.curds} more curds to go`
              ) : (
                <>
                  Buy it for <Curd /> {cost[ride]}
                </>
              )}
            </button>
          ) : trying ? (
            <>
              <button
                className="main"
                disabled={p.curds < trying.price}
                onClick={take}
              >
                {p.curds < trying.price ? (
                  `${trying.price - p.curds} more curds to go`
                ) : (
                  <>
                    Buy {trying.name} for <Curd /> {trying.price}
                  </>
                )}
              </button>
              <button onClick={() => attempt(null)}>Take it off</button>
            </>
          ) : (
            <button
              className="main"
              disabled={!can}
              onClick={() => drive(ride)}
            >
              Take it for a drive
            </button>
          )}
        </footer>
      </div>
    </dialog>
  )
}
function Still({
  ride,
  build,
  dark,
}: {
  ride: Ride
  build?: Build
  dark?: boolean
}) {
  const [bits, set] = useState<Bit[]>([]),
    stamp = JSON.stringify(build ?? {})
  useEffect(() => {
    set(looks(ride, JSON.parse(stamp)))
  }, [ride, stamp])
  return <Turntable bits={bits} wide={96} high={64} dark={dark} />
}
function Piece({ id }: { id: string }) {
  const [bits] = useState(() => topper(id).map((b) => [...b] as unknown as Bit))
  return <Turntable bits={bits} wide={96} high={64} />
}
