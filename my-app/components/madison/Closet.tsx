"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { count } from "./count"
import { flight } from "./flight"
import { X } from "./icons"
import Mirror from "./Mirror"
import Swap, { Rung, rank } from "./Swap"
import { priceOf, prized, racked } from "./prices"
import { buy, improve, owns } from "./purse"
import { skills } from "./training"
import { earned, needs, tally } from "./records"
import { Balance, Curd, usePurse } from "./Wallet"
import {
  bodies,
  chance,
  dyes,
  dyesHair,
  hang,
  hangers,
  mine,
  options,
  skins,
  wardrobe,
  wear,
  whole,
  type Look,
  type Part,
} from "./wardrobe"

// Everything somebody can wear while walking, driving, falling out of a plane
// or throwing snow. The mirror on one side, the racks on the other.
type Tint =
  "skin" | "hairs" | "coat" | "trim" | "pants" | "shoes" | "felt" | "pack"
const racks: {
  name: string
  part?: Part
  zoom?: number
  drop?: number
  yaw?: number
  tints?: [Tint, string, number[]][]
}[] = [
  { name: "Outfits" },
  { name: "Body", tints: [["skin", "Skin", skins]] },
  {
    name: "Hair",
    part: "hair",
    zoom: 2.1,
    drop: 88,
    yaw: -1.25,
    tints: [["hairs", "Color", dyesHair]],
  },
  {
    name: "Face",
    part: "face",
    zoom: 2.7,
    drop: 104,
    yaw: -0.35,
    tints: [["hairs", "Beard", dyesHair]],
  },
  {
    name: "Hats",
    part: "hat",
    zoom: 1.9,
    drop: 78,
    tints: [["felt", "Color", dyes]],
  },
  {
    name: "Tops",
    part: "top",
    zoom: 1.6,
    drop: 28,
    tints: [
      ["coat", "Main", dyes],
      ["trim", "Trim", dyes],
    ],
  },
  {
    name: "Bottoms",
    part: "legs",
    zoom: 1.9,
    drop: 4,
    tints: [
      ["pants", "Color", dyes],
      ["shoes", "Shoes", dyes],
    ],
  },
  {
    name: "Back",
    part: "back",
    zoom: 0.98,
    drop: 0,
    yaw: 2.5,
    tints: [["pack", "Color", dyes]],
  },
  { name: "Hands", part: "hand", zoom: 1.1, drop: 0, yaw: 0.6 },
  { name: "Trail", part: "trail" },
  { name: "Training" },
]
// Somewhere to look at yourself.
const spots = [
  ["terrace", "By the lake"],
  ["stage", "Under the lights"],
  ["locker", "Locker room"],
  ["night", "At night"],
] as const
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0")
// What each trail looks like, since they only show on the move.
export const dusts: Record<string, string[]> = {
  none: [],
  snow: ["#ffffff", "#dfeaff", "#c4d8f8"],
  leaves: ["#f9772f", "#c5203a", "#ffc53a"],
  sparks: ["#ffd04a", "#ff7a3c", "#fff4e0"],
  hearts: ["#f58cb0", "#c5203a", "#ffb8cc"],
  confetti: ["#c5203a", "#ffc53a", "#7addd6", "#6a5ac0"],
  bubbles: ["#9fe8f0", "#d8f8ff", "#c8b8ff"],
  curds: ["#ffd04a", "#ffe07a", "#ffc02a"],
  stars: ["#fff4e0", "#ffe07a", "#b8a8ff", "#9fe8f0"],
  notes: ["#8f6bd8", "#7addd6", "#f58cb0"],
  fireflies: ["#d8ff7a", "#fff08a", "#a8ff9a"],
  petals: ["#fb829c", "#ffb3c1", "#e0607f"],
  rainbow: ["#ff3a50", "#ff9a4a", "#ffe04a", "#54d86a", "#4a90e2", "#9a6cff"],
  code: ["#54d86a", "#a8ff9a", "#2f8060"],
  fire: ["#ff5a2a", "#ff9a4a", "#ffd04a"],
  ghosts: ["#f4f2fc", "#cbbfe4", "#a9b8ff"],
  bats: ["#2a2440", "#5a2a6a", "#8c4876"],
  coins: ["#ffd04a", "#c98a2a", "#fff0b0"],
  leaf: ["#4f9e58", "#7fce78", "#2f7a4a"],
  ice: ["#bff0ff", "#7ecbf0", "#ffffff"],
}
export default function Closet({
  can,
  close,
  walk,
}: {
  can: boolean
  close: () => void
  walk: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    list = useRef<HTMLDivElement>(null),
    past = useRef<Look[]>([])
  const [look, set] = useState(mine),
    [rack, turn] = useState(0),
    [kept, keep] = useState(hangers),
    [back, undo] = useState(0),
    [spot, stand] = useState("terrace"),
    [only, sift] = useState<"all" | "mine" | "new">("all"),
    [sheet] = useState(tally),
    // Something being tried on that hasn't been paid for.
    [trying, attempt] = useState<{
      part: Part | "who"
      id: string
      name: string
      price: number
    } | null>(null),
    p = usePurse()
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/wardrobe")
  }, [])
  const put = (next: Look, quiet = false) => {
    past.current.push(look)
    if (past.current.length > 40) past.current.shift()
    undo(past.current.length)
    set(next)
    wear(next)
    attempt(null)
    if (!quiet) flight.sfx("tap")
  }
  const change = (p: Partial<Look>) => put({ ...look, ...p })
  const locked = (part: Part | "who", id: string) =>
      (priceOf(part, id) > 0 || !!prized[part + ":" + id]) &&
      !owns(part + ":" + id) &&
      look[part] !== id,
    choose = (part: Part | "who", id: string, name: string) => {
      if (!locked(part, id)) return change({ [part]: id })
      if (prized[part + ":" + id]) return
      attempt({ part, id, name, price: priceOf(part, id) })
      flight.sfx("tap")
    },
    shown = trying ? { ...look, [trying.part]: trying.id } : look,
    // Only out of what's theirs.
    mix = () => {
      const l = chance()
      for (const part of racked)
        if (part !== "who" && locked(part, l[part])) l[part] = "none"
      return l
    },
    tag = (part: Part | "who", id: string) =>
      locked(part, id) && (
        <small>
          {prized[part + ":" + id] ?? (
            <>
              <Curd size={14} /> {priceOf(part, id)}
            </>
          )}
        </small>
      )
  const r = racks[rack],
    // Hats and packs fit everybody. Trousers don't fit a goose.
    animal = /goose|rover|turkey|golden|dino|wedge/.test(look.who),
    shaped = look.who !== "person",
    useless =
      (shaped && /Hair|Face|Tops|Bottoms/.test(r.name)) ||
      (animal && /Hats|Back|Hands/.test(r.name))
  const sets = useMemo(
    () => wardrobe.map((o) => ({ o, l: whole(o.look), ok: earned(o, sheet) })),
    [sheet],
  )
  return (
    <dialog
      className="eggBook closet"
      ref={box}
      tabIndex={-1}
      aria-label="Wardrobe"
      onClose={close}
    >
      <div className="closetMirror" data-place={spot}>
        <Mirror look={shown} wide={200} high={240} spin />
        <div className="closetPlace" role="group" aria-label="Where to stand">
          {spots.map(([id, name]) => (
            <button
              key={id}
              aria-label={name}
              title={name}
              aria-pressed={spot === id}
              data-place={id}
              onClick={() => {
                stand(id)
                flight.sfx("tap")
              }}
            />
          ))}
        </div>
        <div className="closetTools">
          <button onClick={() => put(mix())}>Shuffle</button>
          <button
            disabled={!back}
            onClick={() => {
              const was = past.current.pop()
              if (!was) return
              undo(past.current.length)
              set(was)
              wear(was)
            }}
          >
            Undo
          </button>
        </div>
        <div className="closetHooks" role="group" aria-label="Saved outfits">
          {kept.map((k, i) => (
            <div key={i}>
              <button
                aria-label={
                  k ? `Wear saved outfit ${i + 1}` : `Save outfit ${i + 1}`
                }
                onClick={() => (k ? put(k) : keep(hang(i, look)))}
              >
                {k ? (
                  <Mirror look={k} wide={48} high={60} />
                ) : (
                  <span>Save</span>
                )}
              </button>
              {k && (
                <button
                  className="over"
                  onClick={() => {
                    keep(hang(i, look))
                    flight.sfx("coin")
                  }}
                >
                  Replace
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="closetSide">
        <header>
          <h2>Wardrobe</h2>
          <Swap at="wear" leave={() => box.current?.close()} />
          <Balance />
          <button aria-label="Close" onClick={() => box.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <div className="closetRacks" role="tablist" aria-label="Racks">
          {racks.map((k, i) => (
            <button
              key={k.name}
              role="tab"
              id={"rack-" + i}
              aria-selected={rack === i}
              aria-controls="rack-page"
              tabIndex={rack === i ? 0 : -1}
              onClick={(e) => {
                turn(i)
                attempt(null)
                e.currentTarget.scrollIntoView({
                  inline: "center",
                  block: "nearest",
                })
                list.current?.scrollTo({ top: 0 })
              }}
              onKeyDown={(e) => {
                const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
                if (!by) return
                const to = (i + by + racks.length) % racks.length
                turn(to)
                document.getElementById("rack-" + to)?.focus()
              }}
            >
              <Rung id={k.name}>{k.name}</Rung>
              {k.part && (
                <small>
                  {options[k.part].filter((o) => !locked(k.part!, o.id)).length}
                  /{options[k.part].length}
                </small>
              )}
            </button>
          ))}
        </div>
        <div
          className="closetPage"
          role="tabpanel"
          id="rack-page"
          aria-labelledby={"rack-" + rack}
          ref={list}
        >
          {useless && (
            <p className="closetNote">
              Nothing on this rack fits you like that.{" "}
              <button onClick={() => change({ who: "person" })}>
                Be a person again
              </button>
            </p>
          )}
          {!useless &&
            r.tints?.map(([key, name, tones]) => (
              <div
                key={key}
                className="swatches"
                role="group"
                aria-label={name}
              >
                <span>{name}</span>
                {tones.map((t) => (
                  <button
                    key={t}
                    aria-label={`${name} ${hex(t)}`}
                    aria-pressed={look[key] === t}
                    style={{ background: hex(t) }}
                    onClick={() => change({ [key]: t })}
                  />
                ))}
              </div>
            ))}
          {r.name === "Training" && (
            <ul className="closetSkills">
              {skills.map((k) => {
                const at = Math.min(3, p.up["foot:" + k.id] ?? 0),
                  cost = k.price[at]
                return (
                  <li key={k.id}>
                    <b>{k.name}</b>
                    <span className="pips" role="img" aria-label={`${at} of 3`}>
                      {[0, 1, 2].map((i) => (
                        <span key={i} data-on={i < at} />
                      ))}
                    </span>
                    <span>{k.gives[Math.min(2, at)]}</span>
                    {at < 3 ? (
                      <button
                        disabled={p.curds < cost}
                        onClick={() => {
                          if (improve("foot:" + k.id, cost)) flight.sfx("coin")
                        }}
                      >
                        <Curd size={16} /> {cost}
                      </button>
                    ) : (
                      <em>Done</em>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          {!useless && r.part && options[r.part].length > 9 && (
            <div className="closetSift" role="group" aria-label="Show">
              {(
                [
                  ["all", "All of it"],
                  ["mine", "Yours"],
                  ["new", "Not yet"],
                ] as const
              ).map(([id, name]) => (
                <button
                  key={id}
                  aria-pressed={only === id}
                  onClick={() => sift(id)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <div className="closetGrid">
            {r.name === "Outfits" &&
              sets.map(({ o, l, ok }) => (
                <button
                  key={o.id}
                  disabled={!ok}
                  onClick={() =>
                    // Their own face and hair stay unless the outfit has one.
                    put({
                      ...l,
                      skin: o.look.skin ?? look.skin,
                      hair: o.look.hair ?? look.hair,
                      hairs: o.look.hairs ?? look.hairs,
                    })
                  }
                >
                  <Mirror look={l} wide={96} high={116} />
                  <b>{o.name}</b>
                  {!ok && o.need && (
                    <small>
                      {sheet[o.need[0]]} of {o.need[1]} {needs[o.need[0]]}
                    </small>
                  )}
                </button>
              ))}
            {r.name === "Body" &&
              bodies.map((b) => {
                const ok =
                  b.id !== "golden" ||
                  earned(
                    wardrobe.find((o) => o.id === "golden")!,
                    sheet,
                  )
                return (
                  <button
                    key={b.id}
                    data-rank={rank(priceOf("who", b.id))}
                    data-got={!locked("who", b.id)}
                    disabled={!ok}
                    aria-pressed={look.who === b.id}
                    onClick={() => choose("who", b.id, b.name)}
                  >
                    <Mirror
                      look={{ ...look, who: b.id }}
                      wide={96}
                      high={116}
                    />
                    <b>{b.name}</b>
                    {ok && tag("who", b.id)}
                    {!ok && <small>All 12 stray chairs</small>}
                  </button>
                )
              })}
            {!useless &&
              r.part &&
              options[r.part]
                .filter(
                  (o) =>
                    only === "all" ||
                    locked(r.part!, o.id) === (only === "new"),
                )
                .map((o) => (
                  <button
                    key={o.id}
                    data-rank={rank(priceOf(r.part!, o.id))}
                    data-got={!locked(r.part!, o.id)}
                    disabled={
                      !!prized[r.part + ":" + o.id] && locked(r.part!, o.id)
                    }
                    aria-pressed={look[r.part!] === o.id}
                    onClick={() => choose(r.part!, o.id, o.name)}
                  >
                    {r.part === "trail" ? (
                      <i className="closetDust" aria-hidden>
                        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                          <i
                            key={i}
                            style={{
                              background: dusts[o.id].length
                                ? dusts[o.id][i % dusts[o.id].length]
                                : "none",
                            }}
                          />
                        ))}
                      </i>
                    ) : (
                      <Mirror
                        look={{
                          ...look,
                          [r.part!]: o.id,
                          // Hair is easier to see without a hat over it.
                          ...(r.part === "hair" ? { hat: "none" } : {}),
                        }}
                        wide={96}
                        high={116}
                        zoom={r.zoom}
                        drop={r.drop}
                        yaw={r.yaw}
                      />
                    )}
                    <b>{o.name}</b>
                    {tag(r.part!, o.id)}
                  </button>
                ))}
          </div>
        </div>
        <footer>
          {trying ? (
            <>
              <button
                className="main"
                disabled={p.curds < trying.price}
                onClick={() => {
                  if (!buy(trying.part + ":" + trying.id, trying.price)) return
                  change({ [trying.part]: trying.id })
                  flight.sfx("coin")
                }}
              >
                {p.curds < trying.price ? (
                  `${trying.price - p.curds} more curds to go`
                ) : (
                  <>
                    Buy it for <Curd /> {trying.price}
                  </>
                )}
              </button>
              <button onClick={() => attempt(null)}>Take it off</button>
            </>
          ) : (
            <button className="main" disabled={!can} onClick={walk}>
              Go for a walk in this
            </button>
          )}
        </footer>
      </div>
    </dialog>
  )
}
