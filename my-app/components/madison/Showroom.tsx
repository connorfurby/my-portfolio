"use client"
import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import Swap from "./Swap"
import { count } from "./count"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { X } from "./icons"
import {
  asks,
  DROVE,
  earnedPart,
  logOf,
  rankOf,
  RANKS,
  SETUP,
  sofar,
  toNext,
} from "./miles"
import { outfit } from "./motor"
import { prized } from "./prices"
import { buy, improve, owns } from "./purse"
import RideStill from "./RideStill"
import { garage, guests, inGames, rides, type Ride } from "./rides"
import Flightline from "./Flightline"
import { mineTo, planes } from "./wings"
import { gameOf } from "./ladder"
import type { SoundName } from "./sound"
import { lastRide, shelfOf, type Shelf } from "./stable"
import {
  bars,
  builds,
  coatOf,
  cost,
  decals,
  finishes,
  flames,
  glows,
  horns,
  levelsOf,
  MOST,
  nextCost,
  paints,
  partName,
  pipes,
  plates,
  plume,
  save,
  seats,
  takes,
  tires,
  topper,
  toppers,
  tuned,
  unlocked,
  upgrades,
  wheels,
  wings,
  WORKS,
  wraps,
  type Build,
  type Pick,
  type Slot,
  type Upgrade,
  unlit,
} from "./tuning"
import Turntable, { sizeUp, still } from "./Turntable"
import { Balance, Curd, usePurse } from "./Wallet"

// The garage: every vehicle on a turntable, what it can do, and everything that
// can be done to it. Anything can be tried on first, and driven first too.
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0")
const shelves: [Shelf, string][] = [
  ["bikes", "Bikes"],
  ["cars", "Cars and trucks"],
  ["water", "Water"],
  ["air", "Air"],
  ["games", "Only in games"],
  ["planes", "Dogfighters"],
]
// The bays, each with a picture nine squares by nine.
const bays = [
  [
    "Upgrades",
    "M4 0h1v1h2v1h1v2h1v1H8v2H7v1H5v1H4V8H2V7H1V5H0V4h1V2h1V1h2zM3 3v3h3V3z",
  ],
  [
    "Setup",
    "M1 0h1v2h1v2H2v5H1V4H0V2h1zM4 0h1v5h1v2H5v2H4V7H3V5h1zM7 0h1v1h1v2H8v6H7V3H6V1h1z",
  ],
  ["Paint", "M1 0h6v1h1v1h1v2H5v1h1v4H3V5h1V3h3V2H6V1H1z"],
  ["Wheels", "M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2zM3 3v3h3V3z"],
  ["Body", "M2 2h5v1h1v1h1v3H8v1H6V7H3v1H1V7H0V4h1V3h1zM3 3v1h3V3z"],
  ["Extras", "M4 0h1v3h1V1h1v3h2v1H7v1H6v3H3V6H2V5H0V4h2V1h1v2h1z"],
] as const
type Bay = (typeof bays)[number][0]
// Something picked but not paid for.
type Trying = {
  id: string
  name: string
  price: number
  change: Build
  part?: Upgrade
}
// The vehicle, on a plate that turns with it.
function Stand({ bits, dark }: { bits: Bit[]; dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    way = useRef({ yaw: 0.8, held: -1, x: 0, push: 0, tip: 0.28, y: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el || !bits.length) return
    const lamps = bits.filter((b) => (b[7] ?? 0) >= 2),
      // The one underneath, if it has one. The other is its headlights.
      under = lamps.find((b) => b[2] === 0)?.[6],
      solid = unlit(bits),
      size = sizeUp(solid),
      r = size.far + 0.35,
      base = size.low - 0.02,
      plate: Bit[] = [
        [0, base - 0.2, 0, r * 2, 0.16, r * 0.86, 0x6a5ca0],
        [0, base - 0.2, 0, r * 0.86, 0.16, r * 2, 0x6a5ca0],
        [0, base - 0.2, 0, r * 1.52, 0.16, r * 1.52, 0x6a5ca0],
        [0, base - 0.06, 0, r * 1.8, 0.06, r * 0.7, 0x8a7ac4],
        [0, base - 0.06, 0, r * 0.7, 0.06, r * 1.8, 0x8a7ac4],
        [0, base - 0.06, 0, r * 1.36, 0.06, r * 1.36, 0x8a7ac4],
        // What is under it lights the plate, strongest in the middle.
        ...(under === undefined || dark
          ? []
          : [0.62, 0.48, 0.34].flatMap((k, i): Bit[] => [
              [
                0,
                base - 0.04 + i * 0.012,
                0,
                r * 2 * k,
                0.05,
                r * 1.5 * k,
                under,
                0.32 + i * 0.3,
              ],
              [
                0,
                base - 0.04 + i * 0.012,
                0,
                r * 1.5 * k,
                0.05,
                r * 2 * k,
                under,
                0.32 + i * 0.3,
              ],
            ])),
        // A mark on the rim, so it can be seen to turn.
        [0, base - 0.05, r * 0.94, 0.4, 0.07, 0.1, 0xffd04a, 0.6],
        [0, base - 0.05, -r * 0.94, 0.4, 0.07, 0.1, 0xffd04a, 0.6],
      ],
      shown = [
        ...plate,
        ...(dark
          ? solid.map((b): Bit => {
              const k = [...b] as unknown as Bit
              k[7] = 0
              return k
            })
          : solid),
      ],
      room = { ...size, far: size.far * 1.12 },
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0,
      before = performance.now(),
      last = -9,
      wide = 0
    const fit = () => {
      // Two screen pixels to one of its own, so it is as chunky as the city.
      const w = Math.max(160, Math.round(el.clientWidth / 2)),
        h = Math.max(100, Math.round(el.clientHeight / 2))
      if (w === el.width && h === el.height) return
      el.width = w
      el.height = h
      wide = w
      last = -9
    }
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (now - before < 32) return
      const dt = Math.min(0.1, (now - before) / 1000),
        w = way.current
      before = now
      if (w.held < 0) {
        w.yaw += ((calm ? 0 : 0.42) + w.push) * dt
        w.push *= Math.exp(-dt * 2.4)
        w.tip += (0.28 - w.tip) * Math.min(1, dt * 1.5)
      }
      fit()
      const at = w.yaw * 100 + w.tip * 37 + wide
      if (Math.abs(at - last) < 0.05) return
      last = at
      still(el, shown, w.yaw, room, w.tip)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [bits, dark])
  return (
    <canvas
      ref={ref}
      className="bayStand"
      aria-hidden
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        Object.assign(way.current, {
          held: e.pointerId,
          x: e.clientX,
          y: e.clientY,
        })
      }}
      onPointerMove={(e) => {
        const w = way.current
        if (w.held !== e.pointerId) return
        const d = e.clientX - w.x
        w.tip = Math.max(0.02, Math.min(0.9, w.tip + (e.clientY - w.y) * 0.006))
        w.x = e.clientX
        w.y = e.clientY
        w.yaw += d * 0.012
        w.push = d * 0.3
      }}
      onPointerUp={() => (way.current.held = -1)}
      onPointerCancel={() => (way.current.held = -1)}
    />
  )
}
export default function Showroom({
  first,
  can,
  close,
  drive,
}: {
  first?: string
  can: boolean
  close: () => void
  drive: (r: string) => void
}) {
  const [, drove] = useState(0)
  useEffect(() => {
    const f = () => drove((n) => n + 1)
    addEventListener(DROVE, f)
    return () => removeEventListener(DROVE, f)
  }, [])
  const box = useRef<HTMLDialogElement>(null),
    rail = useRef<HTMLDivElement>(null),
    page = useRef<HTMLDivElement>(null),
    [ride, pick] = useState<Ride>(
      first && first in garage ? (first as Ride) : lastRide(),
    ),
    [shelf, turn] = useState<Shelf>(() =>
      first === "planes" ? "planes" : shelfOf(ride),
    ),
    [wanted, enter] = useState<Bay>("Upgrades"),
    [all, put] = useState(builds),
    [trying, attempt] = useState<Trying | null>(null),
    // Whatever the pointer is over, to see what it would do.
    [over, hover] = useState<Trying | null>(null),
    p = usePurse()
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/garage")
  }, [])
  useEffect(() => {
    rail.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" })
  }, [shelf])
  const build = useMemo(() => all[ride] ?? {}, [all, ride]),
    mine = unlocked(ride),
    price = cost(ride),
    levels = levelsOf(ride),
    shown = { ...build, ...trying?.change },
    // The numbers now, and what they would be.
    now = bars(tuned(ride, false, levels, build)),
    eyed = over ?? trying,
    then = eyed
      ? bars(
          tuned(
            ride,
            false,
            eyed.part
              ? { ...levels, [eyed.part]: levels[eyed.part] + 1 }
              : levels,
            { ...build, ...eyed.change },
          ),
        )
      : now,
    [bits, set] = useState<Bit[]>([]),
    stamp = JSON.stringify(shown) + ride,
    list = [...rides, ...guests]
      .filter((r) => shelfOf(r) === shelf)
      .sort(
        (a, b) =>
          Number(unlocked(b)) - Number(unlocked(a)) || cost(a) - cost(b),
      )
  useEffect(() => {
    set(outfit(ride, false, shown))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp])
  const go = (r: Ride) => {
      pick(r)
      attempt(null)
      hover(null)
      flight.sfx("tap")
    },
    apply = (change: Build) => {
      const next = { ...build, ...change }
      put({ ...all, [ride]: next })
      save(ride, next)
      attempt(null)
      hover(null)
      flight.sfx("tap")
    },
    // Free or already bought goes straight on. Anything else is tried first.
    choose = (t: Trying) => {
      if (mine && !t.part && (!t.price || owns(t.id))) return apply(t.change)
      attempt(trying?.id === t.id ? null : t)
      flight.sfx("tap")
    },
    take = () => {
      if (!trying) return
      if (trying.part) {
        if (!improve(ride + "." + trying.part, trying.price)) return
        save(ride, build)
        flight.sfx("found")
        attempt(null)
        return hover(null)
      }
      if (!buy(trying.id, trying.price)) return
      apply(trying.change)
      flight.sfx("coin")
    }
  // Every choice says what it would do when pointed at or tabbed to.
  const peek = (t: Trying) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") hover(t)
    },
    onPointerLeave: () => hover(null),
    onFocus: () => hover(t),
    onBlur: () => hover(null),
  })
  const tag = (id: string, cost_?: number) =>
    cost_ && !owns(id) ? (
      <small>
        <Curd size={14} /> {cost_}
      </small>
    ) : null
  const dyes = (
    title: string,
    kind: string,
    list: [string, number, number?][],
    at: number,
    change: (ink: number) => Build,
  ) => (
    <section>
      <h3>{title}</h3>
      <div className="bayInks">
        {list.map(([name, ink, cost_]) => {
          const t = {
            id: kind + ":" + ink,
            name,
            price: cost_ ?? 0,
            change: change(ink),
          }
          return (
            <button
              key={name}
              aria-pressed={at === ink}
              aria-label={name}
              title={name}
              onClick={() => choose(t)}
              {...peek(t)}
            >
              <i
                style={ink ? { background: hex(ink) } : undefined}
                data-none={!ink || undefined}
              />
              <span>{name}</span>
              {tag(t.id, cost_)}
            </button>
          )
        })}
      </div>
    </section>
  )
  const parts = (
    title: string,
    kind: string,
    list: Pick[],
    slot: Slot,
    none: string,
    art?: (v: Pick) => React.ReactNode,
  ) => (
    <section>
      <h3>{title}</h3>
      <div className="bayTiles">
        {list.map((v) => {
          const change = { [slot]: v.id } as Build,
            t = { id: kind + ":" + v.id, name: v.name, price: v.price, change }
          return (
            <button
              key={v.id}
              aria-pressed={(shown[slot] ?? none) === v.id}
              onClick={() => {
                if (slot === "horn") flight.sfx(v.id as SoundName)
                choose(t)
              }}
              {...peek(t)}
            >
              {art ? (
                art(v)
              ) : (
                <RideStill ride={ride} build={{ ...shown, ...change }} />
              )}
              <b>{v.name}</b>
              {v.line && <span>{v.line}</span>}
              {tag(t.id, v.price)}
            </button>
          )
        })}
      </div>
    </section>
  )
  const spec = garage[ride],
    rank = rankOf(ride),
    // The games it turns up in, and how to start one.
    seen = Object.entries(inGames)
      .filter(([, r]) => r === ride)
      .map(([k]): [string, string] => [
        k,
        (gameOf(k) ?? gameOf("craft-" + k))?.name ?? k,
      ]),
    play = (k: string) => {
      box.current?.close()
      dispatchEvent(
        new CustomEvent("explore", {
          detail: gameOf(k) ? "roam:out-" + k : "craft:" + k,
        }),
      )
    },
    myBays = spec.only
      ? bays.filter(([name]) => !/Upgrades|Setup|Wheels/.test(name))
      : bays,
    bay: Bay =
      spec.only && /Upgrades|Setup|Wheels/.test(wanted) ? "Paint" : wanted,
    sky = shelf === "planes",
    road = !spec.wet && spec.kind !== "plane" && spec.kind !== "lift",
    has = (s: Slot) => takes(ride, s),
    short = (n: number) => `${n - p.curds} more curds to go`
  return (
    <dialog
      className="eggBook bayBox"
      ref={box}
      tabIndex={-1}
      aria-label="Garage"
      onClose={close}
    >
      <header className="bayTop">
        <h2>Garage</h2>
        <Swap at="shop" leave={() => box.current?.close()} />
        <Balance />
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      {!sky && (
        <div className="bayFloor">
          <div className="bayRoom">
            <Stand bits={bits} dark={!mine} />
            <div className="bayName">
              <b>{spec.name}</b>
              <span>{spec.line}</span>
              {mine && !spec.only && (
                <span className="bayRank">
                  Rank {rank}
                  <i
                    role="img"
                    aria-label={
                      rank >= RANKS
                        ? "Top rank"
                        : Math.round(toNext(ride) * 100) +
                          " percent to the next"
                    }
                  >
                    <i style={{ width: toNext(ride) * 100 + "%" }} />
                  </i>
                  {((logOf(ride).far ?? 0) / 1000).toFixed(1)} km driven
                </span>
              )}
            </div>
            {seen.length > 0 && (
              <p className="bayGames">
                You drive this one in{" "}
                {seen.map(([k, name], i) => (
                  <Fragment key={k}>
                    {i > 0 && ", "}
                    <button onClick={() => play(k)}>{name}</button>
                  </Fragment>
                ))}
              </p>
            )}
            {!mine && (
              <span className="bayLock">
                <Curd size={16} /> {price}
              </span>
            )}
          </div>
          {!spec.only && (
            <dl className="bayStats" aria-live="polite">
              {now.map((v, i) => {
                const t = then[i],
                  up = t.k - v.k,
                  moved = Math.abs(up) > 0.002
                return (
                  <div key={v.name} data-up={moved ? up > 0 : undefined}>
                    <dt>{v.name}</dt>
                    <dd>
                      <i aria-hidden>
                        <i
                          style={{ width: Math.max(v.k, t.k) * 100 + "%" }}
                          data-new
                        />
                        <i style={{ width: Math.min(v.k, t.k) * 100 + "%" }} />
                      </i>
                      <span>{t.say}</span>
                    </dd>
                  </div>
                )
              })}
            </dl>
          )}
        </div>
      )}
      <div className="bayRides">
        <div className="bayShelves" role="tablist" aria-label="Kinds">
          {shelves.map(([id, name]) => {
            const own = [...rides, ...guests].filter((r) => shelfOf(r) === id)
            return (
              <button
                key={id}
                role="tab"
                aria-selected={shelf === id}
                onClick={() => turn(id)}
              >
                {name}{" "}
                <small>
                  {id === "planes"
                    ? `${planes.filter((q) => mineTo("plane", q)).length}/${planes.length}`
                    : `${own.filter(unlocked).length}/${own.length}`}
                </small>
              </button>
            )
          })}
        </div>
        {!sky && (
          <div className="bayRail" ref={rail}>
            {list.map((r) => (
              <button
                key={r}
                aria-pressed={r === ride}
                data-locked={!unlocked(r) || undefined}
                onClick={(e) => {
                  go(r)
                  e.currentTarget.scrollIntoView({
                    inline: "center",
                    block: "nearest",
                    behavior: "smooth",
                  })
                }}
              >
                <RideStill ride={r} build={all[r] ?? {}} dark={!unlocked(r)} />
                <span>{garage[r].name}</span>
                {!unlocked(r) && (
                  <small>
                    <Curd size={13} /> {cost(r)}
                  </small>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      {sky && (
        <div className="bayPlanes">
          <Flightline />
        </div>
      )}
      {!sky && (
        <div className="bayWork">
          <div className="bayTabs" role="tablist" aria-label="What to change">
            {myBays.map(([name, d]) => (
              <button
                key={name}
                role="tab"
                id={"bay-" + name}
                aria-controls="bay-page"
                aria-selected={bay === name}
                onClick={() => {
                  enter(name)
                  attempt(null)
                  hover(null)
                  page.current?.scrollTo({ top: 0 })
                }}
              >
                <svg
                  viewBox="0 0 9 9"
                  width={18}
                  height={18}
                  shapeRendering="crispEdges"
                  aria-hidden
                >
                  <path d={d} fill="currentColor" fillRule="evenodd" />
                </svg>
                {name}
              </button>
            ))}
          </div>
          <div
            className="bayPage"
            role="tabpanel"
            id="bay-page"
            aria-labelledby={"bay-" + bay}
            ref={page}
          >
            {!mine && (
              <p className="bayNote">
                Not yours yet. Try anything on it, or take it for a minute
                first.
              </p>
            )}
            {bay === "Upgrades" && (
              <ul className="bayParts">
                {upgrades.map((u) => {
                  const n = levels[u.id],
                    cost_ = nextCost(n),
                    full = n >= MOST,
                    [name, line] = partName(ride, u.id),
                    t: Trying = {
                      id: "part:" + u.id,
                      name: `${name} ${n + 1}`,
                      price: cost_,
                      change: {},
                      part: u.id,
                    }
                  return (
                    <li key={u.id}>
                      <button
                        disabled={full}
                        aria-pressed={trying?.id === t.id}
                        onClick={() => choose(t)}
                        {...(full ? {} : peek(t))}
                      >
                        <b>{name}</b>
                        <span>{line}</span>
                        <i role="img" aria-label={`${n} of ${WORKS}`}>
                          {Array.from({ length: WORKS }, (_, i) => (
                            <i
                              key={i}
                              data-works={i === MOST || undefined}
                              data-on={
                                i < n
                                  ? "yes"
                                  : i === n && eyed?.id === t.id
                                    ? "soon"
                                    : undefined
                              }
                            />
                          ))}
                        </i>
                        {full && (
                          <span className="bayAsk">
                            {earnedPart(ride, u.id)
                              ? "Race part fitted"
                              : `${asks(ride, u.id).line} for the race part. ${sofar(ride, u.id)}.`}
                          </span>
                        )}
                        <small>
                          {full ? (
                            earnedPart(ride, u.id) ? (
                              "Best there is"
                            ) : (
                              "Drive for it"
                            )
                          ) : (
                            <>
                              <Curd size={16} /> {cost_}
                            </>
                          )}
                        </small>
                      </button>
                    </li>
                  )
                })}
                <li className="bayNote">
                  Race times made with better parts stay off the shared board,
                  so it’s fair on everybody. They still pay.
                </li>
              </ul>
            )}
            {bay === "Setup" && (
              <>
                <p className="bayNote">
                  Free to change, any time. Each one opens as you drive this
                  vehicle more. Fair races ignore all of it.
                </p>
                <ul className="bayTune">
                  {(
                    [
                      ["gears", "Gearing", "Quick away", "Fast flat out", true],
                      [
                        "height",
                        "Ride height",
                        "Low and flat",
                        "Tall and soft",
                        road,
                      ],
                      ["loose", "Balance", "Planted", "Slides easily", road],
                    ] as const
                  )
                    .filter((s) => s[4])
                    .map(([id, name, less, more]) => {
                      const open_ = mine && rank >= SETUP[id],
                        v = build[id] ?? 0
                      return (
                        <li key={id} data-locked={!open_ || undefined}>
                          <label>
                            <b>{name}</b>
                            <input
                              type="range"
                              min={-1}
                              max={1}
                              step={0.25}
                              value={v}
                              disabled={!open_}
                              aria-valuetext={
                                !v
                                  ? "In the middle"
                                  : `${Math.abs(v * 100)} percent ${v < 0 ? less : more}`
                              }
                              onChange={(e) =>
                                apply({ [id]: Number(e.target.value) })
                              }
                            />
                          </label>
                          <span>
                            <span>{less}</span>
                            <span>{more}</span>
                          </span>
                          {!open_ && (
                            <small>
                              {mine
                                ? `Opens at rank ${SETUP[id]}`
                                : "Once it’s yours"}
                            </small>
                          )}
                        </li>
                      )
                    })}
                </ul>
                {mine && (build.gears || build.height || build.loose) ? (
                  <button
                    className="bayReset"
                    onClick={() => apply({ gears: 0, height: 0, loose: 0 })}
                  >
                    Put it back to factory
                  </button>
                ) : null}
              </>
            )}
            {bay === "Paint" && (
              <>
                {dyes(
                  "Body",
                  "paint",
                  paints,
                  shown.paint ?? coatOf(ride),
                  (paint) => ({
                    paint,
                  }),
                )}
                {parts("Finish", "finish", finishes, "finish", "gloss")}
                {parts("Pattern", "wrap", wraps, "wrap", "none")}
                {parts("Decal", "decal", decals, "decal", "none")}
                {dyes(
                  "Second color, for patterns and decals",
                  "paint",
                  paints,
                  shown.trim ?? 0xfff1e2,
                  (trim) => ({ trim }),
                )}
              </>
            )}
            {bay === "Wheels" &&
              (has("rims") || has("tires") ? (
                <>
                  {has("rims") &&
                    dyes(
                      "Rims",
                      "rims",
                      wheels,
                      shown.rims ?? 0x8f88a0,
                      (rims) => ({
                        rims,
                      }),
                    )}
                  {has("tires") &&
                    parts("Tires", "tire", tires, "tires", "street")}
                </>
              ) : (
                <p className="bayNote">No wheels on this one.</p>
              ))}
            {bay === "Body" && (
              <>
                {has("wing") && parts("Spoiler", "wing", wings, "wing", "none")}
                {has("pipes") &&
                  parts("Exhaust", "pipe", pipes, "pipes", "stock")}
                {has("seat") &&
                  dyes(
                    "Seats",
                    "seat",
                    seats,
                    shown.seat ?? 0x9a5a34,
                    (seat) => ({
                      seat,
                    }),
                  )}
                {has("plate") &&
                  parts("Plate", "plate", plates, "plate", "none", (v) => (
                    <em
                      className="bayPlate"
                      data-none={v.id === "none" || undefined}
                    >
                      {v.id === "none" ? "" : v.name}
                    </em>
                  ))}
                {!has("wing") &&
                  !has("pipes") &&
                  !has("seat") &&
                  !has("plate") && (
                    <p className="bayNote">Nothing here to swap on this one.</p>
                  )}
              </>
            )}
            {bay === "Extras" && (
              <>
                {parts(
                  "On top",
                  "top",
                  toppers.filter(
                    (t) => !prized["top:" + t.id] || owns("top:" + t.id),
                  ),
                  "topper",
                  "none",
                  (v) => (
                    <Piece id={v.id} />
                  ),
                )}
                {has("glow") &&
                  dyes("Underglow", "glow", glows, shown.glow ?? 0, (glow) => ({
                    glow,
                  }))}
                {has("flame") &&
                  parts("Boost", "flame", flames, "flame", "fire", (v) => (
                    <i
                      className="bayFlame"
                      aria-hidden
                      style={{
                        background: `linear-gradient(90deg, ${plume[v.id]
                          .map(
                            (c, i, a) =>
                              `${hex(c)} ${(i / a.length) * 100}% ${((i + 1) / a.length) * 100}%`,
                          )
                          .join(", ")})`,
                      }}
                    />
                  ))}
                {has("horn") &&
                  parts(
                    "Horn",
                    "horn",
                    horns,
                    "horn",
                    spec.horn ?? "horn",
                    () => (
                      <svg
                        viewBox="0 0 9 9"
                        width={27}
                        height={27}
                        shapeRendering="crispEdges"
                        aria-hidden
                      >
                        <path
                          fill="#ffcf8a"
                          d="M0 3h2V2h2V1h2v7H4V7H2V6H0zM7 3h1v3H7z"
                        />
                      </svg>
                    ),
                  )}
                {has("horn") && (
                  <p className="bayNote">
                    You’ll need the sound on to hear the horns.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}
      <footer className="bayFoot">
        {sky ? (
          <button className="main" onClick={() => play("dogfight")}>
            Take it into a dogfight
          </button>
        ) : !mine ? (
          <>
            <button disabled={!can} onClick={() => drive("try-" + ride)}>
              Test drive
            </button>
            <button
              className="main"
              disabled={p.curds < price}
              onClick={() => {
                if (!buy("car:" + ride, price)) return
                attempt(null)
                flight.sfx("all")
              }}
            >
              {p.curds < price ? (
                short(price)
              ) : (
                <>
                  Buy it for <Curd /> {price}
                </>
              )}
            </button>
          </>
        ) : trying ? (
          <>
            <button onClick={() => attempt(null)}>
              {trying.part ? "Never mind" : "Take it off"}
            </button>
            <button
              className="main"
              disabled={p.curds < trying.price}
              onClick={take}
            >
              {p.curds < trying.price ? (
                short(trying.price)
              ) : (
                <>
                  Buy {trying.name} for <Curd /> {trying.price}
                </>
              )}
            </button>
          </>
        ) : (
          <button
            className="main"
            disabled={!can}
            onClick={() => (spec.only ? play(spec.only) : drive(ride))}
          >
            {spec.only
              ? `Play ${seen[0]?.[1] ?? "it"}`
              : spec.wet
                ? "Take it out on the lake"
                : spec.climb
                  ? "Take it up"
                  : "Take it for a drive"}
          </button>
        )}
      </footer>
    </dialog>
  )
}
function Piece({ id }: { id: string }) {
  const [bits] = useState(() => topper(id).map((b) => [...b] as unknown as Bit))
  return <Turntable bits={bits} wide={96} high={64} />
}
