"use client"
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react"
import { armOf, rarity } from "./arms"
import { X } from "./icons"
import {
  bitsOf,
  feedOf,
  feeds,
  lineOf,
  nameOf,
  worth,
  type Feed,
  type Item,
} from "./loot"
import type { Royale, Told } from "./royale"
import Turntable from "./Turntable"

// What they are carrying, laid out. Drag one pocket onto another to swap them,
// drag something out to put it down, or drag it in off the ground. Tapping two
// in a row does the same as dragging.
const { round, min, max } = Math
type From = { pocket: number } | { ground: number }
const same = (a: From | null, b: From | null) =>
  !!a && !!b && JSON.stringify(a) === JSON.stringify(b)
const Bar = ({
  name,
  at,
  was,
  shown,
}: {
  name: string
  at: number
  was?: number
  shown: string
}) => (
  <div className="bagBar">
    <dt>{name}</dt>
    <dd>
      <i style={{ width: min(100, at * 100) + "%" }} />
      {was !== undefined && (
        <b style={{ left: min(100, was * 100) + "%" }} title="In your hands" />
      )}
    </dd>
    <span data-up={(was !== undefined && at > was + 0.01) || undefined}>
      {shown}
    </span>
  </div>
)
const facts = (i: Item & { kind: "arm" }) => {
  const a = armOf(i.id),
    hit = a.hurt * (a.many ?? 1) * worth(i.id, i.rare)
  return {
    hit: round(hit),
    sec: round(hit * a.rate),
    far: round(a.far),
    mag: a.mag,
    load: a.load,
  }
}
export default function Bag({
  g,
  t,
  shut,
}: {
  g: Royale
  t: Told
  shut: () => void
}) {
  const [near, look] = useState<ReturnType<Royale["around"]>>([]),
    [picked, pick] = useState<From | null>(null),
    [drag, move] = useState<{ x: number; y: number; from: From } | null>(null),
    start = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    const see = () =>
      look((was) => {
        const now = g.around()
        return JSON.stringify(now) === JSON.stringify(was) ? was : now
      })
    see()
    const every = setInterval(see, 220)
    return () => clearInterval(every)
  }, [g])
  const itemOf = (f: From | null): Item | null =>
      !f
        ? null
        : "pocket" in f
          ? t.slots[f.pocket]
          : (near.find((v) => v.id === f.ground)?.item ?? null),
    // One thing let go of over another.
    drop = (from: From, to: From | "out") => {
      if (to === "out") {
        if ("pocket" in from) g.toss(from.pocket)
      } else if ("pocket" in from && "pocket" in to)
        g.move(from.pocket, to.pocket)
      else if ("ground" in from && "pocket" in to)
        g.pick(from.ground, to.pocket)
      else if ("pocket" in from && "ground" in to) {
        g.pick(to.ground, from.pocket)
      }
      pick(null)
      look(g.around())
    },
    under = (x: number, y: number): From | "out" | null => {
      const el = document
        .elementFromPoint(x, y)
        ?.closest<HTMLElement>("[data-pocket],[data-ground],[data-out]")
      if (!el) return null
      if (el.dataset.pocket) return { pocket: Number(el.dataset.pocket) }
      if (el.dataset.ground) return { ground: Number(el.dataset.ground) }
      return "out"
    },
    grip = (from: From, on: boolean) => ({
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (!on && !picked) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start.current = { x: e.clientX, y: e.clientY }
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const s = start.current
        if (!s || !on) return
        if (!drag && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 7) return
        move({ x: e.clientX, y: e.clientY, from })
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        if (!start.current) return
        start.current = null
        if (drag) {
          const to = under(e.clientX, e.clientY)
          move(null)
          if (to && !(to !== "out" && same(to, from))) drop(from, to)
        } else tap(from, on)
      },
      onPointerCancel: () => {
        start.current = null
        move(null)
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key !== "Enter" && e.key !== " ") return
        e.preventDefault()
        e.stopPropagation()
        tap(from, on)
      },
    }),
    tap = (from: From, on: boolean) => {
      if (same(picked, from)) return pick(null)
      if (picked && ("pocket" in picked || "pocket" in from))
        return drop(picked, from)
      if (on) pick(from)
    },
    seen = itemOf(picked) ?? t.slots[t.slot],
    hand = t.slots[t.slot],
    mine = hand?.kind === "arm" ? facts(hand) : null,
    f = seen?.kind === "arm" ? facts(seen) : null,
    versus = f && mine && seen !== hand ? mine : null,
    held = drag && itemOf(drag.from)
  const Card = ({ i, wide = 84 }: { i: Item; wide?: number }) => (
    <Turntable
      key={i.kind + i.id}
      bits={bitsOf(i)}
      wide={wide}
      high={round(wide * 0.66)}
    />
  )
  return (
    <div className="bag" role="dialog" aria-label="Your bag">
      <div className="bagOut" data-out onClick={() => !drag && shut()} />
      <section>
        <header>
          <h2>Your bag</h2>
          <button onClick={() => g.tidy()}>Sort it</button>
          <button className="bagShut" onClick={shut} aria-label="Close the bag">
            <X size={20} />
          </button>
        </header>
        <div className="bagRow">
          {t.slots.map((i, k) => (
            <button
              key={k}
              data-pocket={k}
              data-hand={k === t.slot || undefined}
              aria-pressed={same(picked, { pocket: k })}
              aria-label={i ? nameOf(i) : `Empty pocket ${k + 1}`}
              style={
                { "--rare": i ? rarity[i.rare][1] : "#4a3f7a" } as CSSProperties
              }
              {...grip({ pocket: k }, !!i)}
            >
              <kbd>{k + 1}</kbd>
              {i && <Card i={i} />}
              <b>{i ? nameOf(i) : "Empty"}</b>
              {i && (
                <em>
                  {i.kind === "arm" ? `${i.n}/${armOf(i.id).mag}` : "x" + i.n}
                </em>
              )}
            </button>
          ))}
        </div>
        <div className="bagMid">
          <div
            className="bagSeen"
            style={
              {
                "--rare": seen ? rarity[seen.rare][1] : "#4a3f7a",
              } as CSSProperties
            }
          >
            {seen ? (
              <>
                <h3>{nameOf(seen)}</h3>
                <p>
                  <b>{rarity[seen.rare][0]}</b> {lineOf(seen)}
                </p>
                {f && (
                  <dl>
                    <Bar
                      name="Damage"
                      at={f.hit / 130}
                      was={versus ? versus.hit / 130 : undefined}
                      shown={String(f.hit)}
                    />
                    <Bar
                      name="A second"
                      at={f.sec / 260}
                      was={versus ? versus.sec / 260 : undefined}
                      shown={String(f.sec)}
                    />
                    <Bar
                      name="Range"
                      at={f.far / 130}
                      was={versus ? versus.far / 130 : undefined}
                      shown={f.far + " m"}
                    />
                    <Bar
                      name="Holds"
                      at={f.mag / 60}
                      was={versus ? versus.mag / 60 : undefined}
                      shown={String(f.mag)}
                    />
                  </dl>
                )}
                {picked && "pocket" in picked && (
                  <div className="bagActs">
                    <button
                      onClick={() => {
                        g.hold(picked.pocket)
                        pick(null)
                      }}
                    >
                      Hold it
                    </button>
                    {seen.kind !== "arm" && seen.n > 1 && (
                      <button onClick={() => g.split(picked.pocket)}>
                        Drop half
                      </button>
                    )}
                    <button onClick={() => drop(picked, "out")}>
                      Put it down
                    </button>
                  </div>
                )}
                {picked && "ground" in picked && (
                  <div className="bagActs">
                    <button
                      onClick={() => {
                        g.pick(picked.ground)
                        pick(null)
                        look(g.around())
                      }}
                    >
                      Take it
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p>Nothing in your hands. Open something.</p>
            )}
          </div>
          <div className="bagFeed">
            <h3>Ammo</h3>
            <ul>
              {(Object.keys(feeds) as Feed[]).map((k) => (
                <li
                  key={k}
                  data-used={
                    t.slots.some(
                      (i) => i?.kind === "arm" && feedOf(i.id) === k,
                    ) || undefined
                  }
                >
                  <i
                    style={{
                      background:
                        "#" + feeds[k].ink.toString(16).padStart(6, "0"),
                    }}
                  />
                  <span>{feeds[k].name}</span>
                  <b>{t.feed[k]}</b>
                  <button
                    disabled={!t.feed[k]}
                    onClick={() => g.dump(k)}
                    aria-label={`Drop some ${feeds[k].name.toLowerCase()}`}
                  >
                    Drop {max(1, min(t.feed[k], feeds[k].n))}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="bagFloor">
          <h3>On the ground here</h3>
          {near.length ? (
            <div className="bagRow">
              {near.map(({ id, item: i }) => (
                <button
                  key={id}
                  data-ground={id}
                  aria-pressed={same(picked, { ground: id })}
                  style={{ "--rare": rarity[i.rare][1] } as CSSProperties}
                  aria-label={nameOf(i)}
                  {...grip({ ground: id }, true)}
                >
                  <Card i={i} wide={64} />
                  <b>{nameOf(i)}</b>
                  {i.kind !== "arm" && <em>x{i.n}</em>}
                </button>
              ))}
            </div>
          ) : (
            <p>Nothing. Stand next to something and it shows up here.</p>
          )}
        </div>
        <p className="bagHint">
          Drag to swap pockets. Drag it off the edge to put it down. The game
          doesn’t stop while this is open.
        </p>
      </section>
      {held && drag && (
        <div
          className="bagHeld"
          style={{ left: drag.x, top: drag.y }}
          aria-hidden
        >
          <Card i={held} />
        </div>
      )}
    </div>
  )
}
