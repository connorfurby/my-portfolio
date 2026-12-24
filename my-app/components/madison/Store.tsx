"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { count } from "./count"
import { dusts } from "./Closet"
import { shownOf } from "./decor"
import type { Limb } from "./engine"
import { stance } from "./figures"
import { flight } from "./flight"
import { X } from "./icons"
import Mirror from "./Mirror"
import { moodOf } from "./moods"
import { petOf, petPose } from "./pets"
import {
  aisles,
  askOf,
  has,
  isOn,
  shelfToday,
  stock,
  take,
  tried,
  untilNew,
  use,
  voice,
  type Aisle,
  type Ware,
} from "./stock"
import { Balance, Curd, usePurse } from "./Wallet"
import { dressed, mine, portrait, type Look } from "./wardrobe"
import { Turntable } from "./Workshop"

// One place for everything there is to buy for yourself. Try it on first; it's
// all paid for in curds, and nothing here costs real money.
type Tab = "today" | Aisle | "more"
const tabs: { id: Tab; name: string }[] = [
  { id: "today", name: "Today" },
  ...aisles.map(({ id, name }) => ({
    id,
    name: id === "who" ? "Bodies" : name,
  })),
  { id: "more", name: "Garage and armory" },
]
const zooms: Partial<Record<Aisle, [number, number, number]>> = {
  hat: [1.7, 62, -0.55],
  face: [2.5, 96, -0.35],
  back: [0.95, 0, 2.5],
  hand: [1.1, 0, 0.6],
}
// Next to somebody, at the size they really are.
const beside = (limbs: Limb[], size: number, x: number, z: number): Limb[] =>
  limbs.map((l) => ({
    at: [l.at[0] * size + x, l.at[1] * size, l.at[2] * size + z],
    bits: l.bits.map((b) => {
      const c = [...b] as unknown as (typeof l.bits)[number]
      c[0] = b[0] * size + x
      c[1] = b[1] * size
      c[2] = b[2] * size + z
      c[3] = b[3] * size
      c[4] = b[4] * size
      c[5] = b[5] * size
      return c
    }),
  }))
// Somebody doing something: walking a pet, or showing how a move goes.
function Acting({
  look,
  pet,
  mood,
  wide,
  high,
  still = false,
  label,
}: {
  look: Look
  pet?: string
  mood?: string
  wide: number
  high: number
  still?: boolean
  label?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const p = pet ? petOf(pet) : undefined,
      m = mood ? moodOf(mood) : undefined,
      alone = still && !!p,
      me = alone ? [] : dressed(look),
      limbs = p
        ? [
            ...me,
            ...beside(p.limbs, p.size, alone ? 0 : 1.15, alone ? 0 : 0.35),
          ]
        : me,
      from = performance.now()
    const draw = (t: number) => {
      if (p) {
        const q = petPose(p, t * 7, alone ? 0.5 : 0.8, 0, t),
          s = stance({ beat: t * 4.6, pace: 0.62 }, t)
        portrait(el, limbs, alone ? 0.8 : 0.5 + Math.sin(t * 0.5) * 0.5, {
          scale: alone ? 1.75 : 0.86,
          drop: alone ? -high * 0.06 : 0,
          swing: alone
            ? (q.swing as number[])
            : [...(s.swing as number[]), ...(q.swing as number[])],
          side: alone
            ? (q.side as number[])
            : [...(s.side as number[]), ...(q.side as number[])],
        })
      } else if (m) {
        const q = m.at(still ? 0.7 : m.long ? t % (m.long + 0.7) : t)
        portrait(el, limbs, 0.45 + (q.turn ?? 0), {
          scale: 0.78,
          drop: -(q.lift ?? 0) * (high / 3.7) * 0.78,
          swing: q.swing as number[],
          side: q.side as number[],
          tip: q.pitch,
        })
      }
    }
    draw(0.35)
    if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let frame = 0,
      last = 0
    const go = (now: number) => {
      frame = requestAnimationFrame(go)
      if (now - last < 32) return
      last = now
      draw((now - from) / 1000)
    }
    frame = requestAnimationFrame(go)
    return () => cancelAnimationFrame(frame)
  }, [look, pet, mood, wide, high, still])
  return (
    <canvas
      ref={ref}
      width={wide}
      height={high}
      className="mirror"
      role="img"
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
const tail = (id: string) => id.slice(id.indexOf(":") + 1)
// Hats and packs don't fit a goose, so those are shown on a person.
const fitted = (w: Ware, look: Look): Look =>
  /goose|rover|turkey|golden/.test(look.who) ||
  (w.aisle === "face" && look.who !== "person")
    ? { ...look, who: "person" }
    : look
function Picture({ w, look }: { w: Ware; look: Look }) {
  if (w.aisle === "pet")
    return <Acting look={look} pet={tail(w.id)} wide={96} high={104} still />
  if (w.aisle === "mood")
    return <Acting look={look} mood={tail(w.id)} wide={96} high={104} still />
  if (w.aisle === "room")
    return <Turntable bits={shownOf(tail(w.id))} wide={96} high={104} />
  if (w.aisle === "trail")
    return (
      <i className="closetDust" aria-hidden>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <i
            key={i}
            style={{
              background: dusts[tail(w.id)][i % dusts[tail(w.id)].length],
            }}
          />
        ))}
      </i>
    )
  const [zoom, drop, yaw] = zooms[w.aisle] ?? [1, 0, -0.55]
  return (
    <Mirror
      look={tried(w, w.aisle === "who" ? look : fitted(w, look))}
      wide={96}
      high={104}
      zoom={zoom}
      drop={drop}
      yaw={yaw}
    />
  )
}
const nouns: Record<Aisle, [string, string, string]> = {
  fits: ["Wear it", "Take it off", "You’re wearing it"],
  who: ["Be this", "Be yourself again", "That’s you"],
  hat: ["Put it on", "Take it off", "You’re wearing it"],
  face: ["Put it on", "Take it off", "You’re wearing it"],
  back: ["Put it on", "Take it off", "You’re wearing it"],
  hand: ["Hold it", "Put it down", "You’re holding it"],
  trail: ["Turn it on", "Turn it off", "It’s on"],
  pet: ["Bring them along", "Leave them home", "They’re with you"],
  mood: ["", "", "Yours, under Moves on a walk"],
  room: ["Put it out", "Put it away", "It’s out"],
}
export default function Store({
  can,
  close,
  first = "",
}: {
  can: boolean
  close: () => void
  first?: string
}) {
  const box = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLDivElement>(null),
    p = usePurse(),
    [tab, turn] = useState<Tab>(() =>
      first === "moves"
        ? "mood"
        : first === "pets"
          ? "pet"
          : tabs.some((t) => t.id === first)
            ? (first as Tab)
            : "today",
    ),
    [look, dress] = useState(mine),
    // Anything bought or put on means the tags have to be read again.
    [turnover, again] = useState(0),
    [picked, pick] = useState<string | null>(null)
  const all = useMemo(
      () => stock(),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [turnover, p.own.length],
    ),
    shelf = useMemo(() => shelfToday(all), [all]),
    list =
      tab === "today"
        ? shelf.map((id) => all.find((w) => w.id === id)!).filter(Boolean)
        : all.filter((w) => w.aisle === tab),
    w = all.find((v) => v.id === picked) ?? null,
    price = w ? askOf(w, shelf) : 0,
    yours = !!w && has(w),
    on = !!w && isOn(w),
    lack = price - p.curds
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/store")
    document
      .getElementById("aisle-" + tab)
      ?.scrollIntoView({ inline: "center", block: "nearest" })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const go = (to: Tab) => {
    turn(to)
    pick(null)
    page.current?.scrollTo({ top: 0 })
    const el = document.getElementById("aisle-" + to)
    el?.scrollIntoView({ inline: "center", block: "nearest" })
  }
  const settle = () => {
    dress(mine())
    again((n) => n + 1)
  }
  const shop = (what: string) => {
    box.current?.close()
    dispatchEvent(new CustomEvent("explore", { detail: what }))
  }
  const mark = (v: Ware) =>
    has(v) ? (
      <small data-yours>{isOn(v) ? nouns[v.aisle][2] : "Yours"}</small>
    ) : (
      <small>
        {askOf(v, shelf) < v.price && <s>{v.price}</s>}
        <Curd size={14} /> {askOf(v, shelf)}
      </small>
    )
  const [doIt, undo, done] = w ? nouns[w.aisle] : ["", "", ""],
    aisle = aisles.find((a) => a.id === tab),
    seen = w && w.aisle !== "who" ? fitted(w, look) : look
  return (
    <dialog
      className="eggBook closet storeBox"
      ref={box}
      tabIndex={-1}
      aria-label="Store"
      onClose={close}
    >
      <div className="closetMirror storeStage">
        {!w ? (
          <Mirror look={look} wide={220} high={250} spin />
        ) : w.aisle === "pet" || w.aisle === "mood" ? (
          <Acting
            key={w.id}
            look={look}
            pet={w.aisle === "pet" ? tail(w.id) : undefined}
            mood={w.aisle === "mood" ? tail(w.id) : undefined}
            wide={220}
            high={250}
            label={w.name}
          />
        ) : w.aisle === "room" ? (
          <Turntable
            key={w.id}
            bits={shownOf(tail(w.id))}
            wide={260}
            high={250}
            spin
            label={w.name}
          />
        ) : (
          <Mirror key={w.id} look={tried(w, seen)} wide={220} high={250} spin />
        )}
        <div className="storeTag">
          {w ? (
            <>
              <b>{w.name}</b>
              <span>
                {w.line ??
                  (yours
                    ? "Already yours."
                    : "Turn it round. Have a good look.")}
              </span>
              {!!w.parts?.length && !yours && (
                <span>
                  {w.parts.filter((v) => !p.own.includes(v)).length || "None"}{" "}
                  of {w.parts.length} pieces would be new to you.
                </span>
              )}
              {seen !== look && w.aisle !== "room" && (
                <span>Shown on a person. It won’t show on you as you are.</span>
              )}
            </>
          ) : (
            <>
              <b>Try before you buy</b>
              <span>Tap anything to see it on you.</span>
            </>
          )}
        </div>
      </div>
      <div className="closetSide">
        <header>
          <h2>Store</h2>
          <Balance />
          <button aria-label="Close" onClick={() => box.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <div className="storeAisles" role="tablist" aria-label="Aisles">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              role="tab"
              id={"aisle-" + t.id}
              aria-selected={tab === t.id}
              aria-controls="store-page"
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => go(t.id)}
              onKeyDown={(e) => {
                const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
                if (!by) return
                const to = tabs[(i + by + tabs.length) % tabs.length].id
                go(to)
                document.getElementById("aisle-" + to)?.focus()
              }}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div
          className="closetPage storePage"
          role="tabpanel"
          id="store-page"
          aria-labelledby={"aisle-" + tab}
          ref={page}
        >
          {tab === "today" && (
            <p className="storeNote">
              <b>Today’s shelf</b> Two of these are 35% off. A new six in{" "}
              {untilNew()}.
            </p>
          )}
          {aisle && <p className="storeNote">{aisle.line}</p>}
          {tab === "more" ? (
            <ul className="storeDoors">
              <li>
                <div>
                  <b>Workshop</b>
                  <span>
                    Paint, wheels, toppers and engines for all fifteen vehicles.
                  </span>
                </div>
                <button onClick={() => shop("shop")}>Go in</button>
              </li>
              <li>
                <div>
                  <b>Armory</b>
                  <span>
                    Blasters, for whatever landed on the Capitol lawn.
                  </span>
                </div>
                <button onClick={() => shop("arms")}>Go in</button>
              </li>
              <li>
                <div>
                  <b>Wardrobe</b>
                  <span>
                    Colors, hair, and everything you already own. No charge.
                  </span>
                </div>
                <button onClick={() => shop("wear")}>Go in</button>
              </li>
            </ul>
          ) : (
            <div className="storeGrid" data-big={tab === "today" || undefined}>
              {list.map((v) => {
                const deal = askOf(v, shelf) < v.price && !has(v)
                return (
                  <button
                    key={v.id}
                    aria-pressed={picked === v.id}
                    data-on={isOn(v) || undefined}
                    onClick={() => {
                      pick(v.id)
                      flight.sfx("tap")
                    }}
                  >
                    {deal && <em>35% off</em>}
                    <Picture w={v} look={look} />
                    <b>{v.name}</b>
                    {mark(v)}
                  </button>
                )
              })}
            </div>
          )}
          {tab !== "more" && (
            <p className="storeFine">
              Curds are the only money here. You earn them by playing: a race or
              a game usually pays 40 to 90, and the three jobs of the day pay
              about 100 each.
            </p>
          )}
        </div>
        <footer>
          {!w ? (
            <button className="main" disabled>
              Pick something
            </button>
          ) : !yours ? (
            <>
              <button
                className="main"
                disabled={lack > 0}
                onClick={() => {
                  if (!take(w, price)) return
                  flight.sfx(voice(w))
                  count("/store/bought")
                  settle()
                }}
              >
                {lack > 0 ? (
                  `${lack.toLocaleString("en-US")} more curds to go`
                ) : (
                  <>
                    Buy it for <Curd /> {price}
                  </>
                )}
              </button>
              {lack > 0 && can ? (
                <button onClick={() => shop("menu")}>Earn some</button>
              ) : (
                <button onClick={() => pick(null)}>Put it back</button>
              )}
            </>
          ) : w.aisle === "mood" ? (
            <button className="main" disabled>
              {done}
            </button>
          ) : (
            <button
              className="main"
              onClick={() => {
                use(w, !on)
                flight.sfx("grab")
                settle()
              }}
            >
              {on ? undo : doIt}
            </button>
          )}
        </footer>
      </div>
    </dialog>
  )
}
