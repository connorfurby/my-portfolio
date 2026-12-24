"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { count } from "./count"
import type { Bit } from "./engine"
import { flight } from "./flight"
import { Check, MapPin, X } from "./icons"
import Mirror from "./Mirror"
import { petOf } from "./pets"
import {
  bitsOf,
  COLLECTED,
  countOf,
  inSet,
  kept,
  rares,
  shelves,
  silhouette,
  treasures,
  type Prize,
  type SetId,
} from "./treasures"
import { topper } from "./tuning"
import { whole } from "./wardrobe"
import { Turntable } from "./Workshop"

// The museum without the walk: every case, what's in it, and a hint for
// whatever isn't.
const vars = (ink: string, deep: string) =>
  ({ ["--tone"]: ink, ["--deep"]: deep }) as React.CSSProperties
const when = (t: number) =>
  t > 1e12
    ? new Date(t).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : ""
function Won({ prize }: { prize: Prize }) {
  const [kind, id] = prize.id.split(":")
  if (kind === "pet")
    return (
      <Turntable
        bits={petOf(id)!.limbs.flatMap((l) => l.bits)}
        wide={72}
        high={72}
      />
    )
  if (kind === "top") return <Turntable bits={topper(id)} wide={72} high={72} />
  return (
    <Mirror
      look={whole({ [kind]: id, ...(kind === "back" ? { hat: "none" } : {}) })}
      wide={72}
      high={72}
      zoom={kind === "hat" ? 1.55 : 0.95}
      drop={kind === "hat" ? 34 : 0}
      yaw={kind === "back" ? 2.5 : -0.55}
    />
  )
}
export default function Collection({
  can,
  close,
  visit,
}: {
  can: boolean
  close: () => void
  visit: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLDivElement>(null),
    [{ got }, read] = useState(kept),
    // Opens on whichever set was added to last.
    [set, turn] = useState<SetId>(() => {
      const last = treasures
        .filter((t) => kept().got[t.id])
        .sort((a, b) => kept().got[b.id] - kept().got[a.id])[0]
      return last?.set ?? "lake"
    }),
    [id, pick] = useState<string>(
      () => (inSet(set).find((t) => got[t.id]) ?? inSet(set)[0]).id,
    )
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/museum")
    const more = () => read(kept())
    addEventListener(COLLECTED, more)
    return () => removeEventListener(COLLECTED, more)
  }, [])
  const shelf = shelves.find((s) => s.id === set)!,
    things = inSet(set),
    t = things.find((v) => v.id === id) ?? things[0],
    have = !!got[t.id],
    all = countOf(got),
    full = countOf(got, set) === things.length,
    bits = useMemo<Bit[]>(
      () => (have ? bitsOf(t.id) : silhouette(bitsOf(t.id), 0x4a3f78)),
      [have, t.id],
    )
  const go = (to: SetId) => {
    turn(to)
    pick((inSet(to).find((v) => got[v.id]) ?? inSet(to)[0]).id)
    page.current?.scrollTo({ top: 0 })
    document
      .getElementById("case-" + to)
      ?.scrollIntoView({ inline: "center", block: "nearest" })
  }
  return (
    <dialog
      className="eggBook caseBox"
      ref={box}
      tabIndex={-1}
      aria-label="Your collection"
      onClose={close}
      style={vars(shelf.ink, shelf.deep)}
    >
      <header>
        <h2>
          Your collection
          <small>
            {all === treasures.length
              ? "All forty-eight. There’s a statue of you now."
              : `${all} of ${treasures.length} found, all over the city`}
          </small>
        </h2>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="caseTabs" role="tablist" aria-label="Cases">
        {shelves.map((s, i) => {
          const n = countOf(got, s.id),
            of = inSet(s.id).length
          return (
            <button
              key={s.id}
              role="tab"
              id={"case-" + s.id}
              aria-selected={set === s.id}
              aria-controls="case-page"
              tabIndex={set === s.id ? 0 : -1}
              style={vars(s.ink, s.deep)}
              onClick={() => {
                go(s.id)
                flight.sfx("tap")
              }}
              onKeyDown={(e) => {
                const by = {
                  ArrowRight: 1,
                  ArrowDown: 1,
                  ArrowLeft: -1,
                  ArrowUp: -1,
                }[e.key]
                if (!by) return
                e.preventDefault()
                const to =
                  shelves[(i + by + shelves.length) % shelves.length].id
                go(to)
                document.getElementById("case-" + to)?.focus()
              }}
            >
              <b>{s.name}</b>
              <span>
                {n === of ? <Check size={16} /> : null}
                {n} of {of}
              </span>
              <i aria-hidden>
                <i style={{ width: (n / of) * 100 + "%" }} />
              </i>
            </button>
          )
        })}
      </div>
      <div
        className="casePage"
        id="case-page"
        role="tabpanel"
        aria-labelledby={"case-" + set}
        ref={page}
      >
        <div className="caseLook">
          <div className="caseGlass">
            <Turntable
              key={t.id + have}
              bits={bits}
              wide={280}
              high={230}
              spin={have}
              label={have ? t.name : "Not found yet"}
            />
          </div>
          <div className="caseCard" aria-live="polite">
            <small style={{ color: rares[t.rare].ink }}>
              {rares[t.rare].name}
            </small>
            <b>{have ? t.name : "Still out there"}</b>
            <p>{have ? t.fact : t.hint + "."}</p>
            {have ? (
              <span>
                <MapPin size={16} /> {t.near}
                {when(got[t.id]) && ", " + when(got[t.id])}
              </span>
            ) : (
              <span>
                It turns in place and gives off a little light. Walk into it.
              </span>
            )}
          </div>
        </div>
        <ul className="caseRow" aria-label={shelf.name}>
          {things.map((v) => (
            <li key={v.id}>
              <button
                aria-pressed={v.id === t.id}
                aria-label={
                  got[v.id]
                    ? v.name
                    : `Not found yet. ${rares[v.rare].name}. ${v.hint}`
                }
                style={{ ["--rare" as string]: rares[v.rare].ink }}
                onClick={() => {
                  pick(v.id)
                  flight.sfx(got[v.id] ? "grab" : "tap")
                }}
              >
                <Turntable
                  bits={
                    got[v.id]
                      ? bitsOf(v.id)
                      : silhouette(bitsOf(v.id), 0x4a3f78)
                  }
                  wide={92}
                  high={92}
                />
                <span>{got[v.id] ? v.name : "?"}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="casePrize" data-won={full || undefined}>
          <div>
            {shelf.prizes.map((p) => (
              <Won key={p.id} prize={p} />
            ))}
          </div>
          <p>
            <b>
              {full
                ? "Set complete"
                : `${things.length - countOf(got, set)} to go for this`}
            </b>
            <span>
              {shelf.prizes.map((p) => p.name).join(" and ")}
              {full ? ". Yours to keep." : ". Can’t be bought, only earned."}
            </span>
          </p>
        </div>
      </div>
      <footer>
        <button className="main" disabled={!can} onClick={visit}>
          {can
            ? "Walk through the museum"
            : "Turn motion on to walk through it"}
        </button>
      </footer>
    </dialog>
  )
}
