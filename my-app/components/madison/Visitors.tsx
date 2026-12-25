"use client"
import { useMemo, useState } from "react"
import { entry, everyone, found, goals, marks, tier, total } from "./fieldbook"
import { foes, type Foe } from "./invaders"
import Turntable from "./Turntable"

// The field guide: everybody who has landed, how many of each have been zapped,
// and what is worth knowing about them. Nobody is named until they've been met.
const bitsOf = (k: Foe) => foes[k].limbs.flatMap((l) => l.bits)
const sorts = [
  ["all", "Everybody"],
  ["foot", "On foot"],
  ["air", "In the air"],
  ["rare", "Night and snow"],
  ["boss", "Bosses"],
] as const
type Sort = (typeof sorts)[number][0]
const fits = (k: Foe, s: Sort) => {
  const f = foes[k]
  return s === "all"
    ? true
    : s === "boss"
      ? !!f.boss
      : s === "rare"
        ? !!f.only
        : !f.boss && !f.only && (s === "air") === !!f.high
}
const habits: Record<string, string> = {
  pop: "Goes off when beaten",
  blink: "Skips forward",
  mend: "Heals if left alone",
  slick: "Leaves slippery ground",
  grow: "Keeps growing",
  split: "Breaks into more",
  faint: "Hard to see",
  thorns: "Hurts to be near",
  panic: "Faster when hurt",
}
export default function Visitors() {
  const [by, sort] = useState<Sort>("all"),
    list = useMemo(() => everyone.filter((k) => fits(k, by)), [by]),
    [who, pick] = useState<Foe>(
      () =>
        everyone.slice().sort((a, b) => entry(b).met - entry(a).met)[0] ??
        "blip",
    ),
    f = foes[who],
    e = entry(who),
    met = !!(e.n || e.met),
    bits = useMemo(() => bitsOf(who), [who]),
    t = tier(who),
    next = goals(who)[t],
    say = (n: number) => n.toLocaleString("en-US")
  return (
    <div className="guide">
      <section className="guideCard" data-tier={t}>
        <Turntable
          key={who}
          bits={bits}
          wide={180}
          high={160}
          spin
          dark={!met}
          label={met ? f.name : "Somebody you haven’t met"}
        />
        <div>
          <h3>{met ? f.name : "Not met yet"}</h3>
          <p>
            {met
              ? `${f.role}.`
              : f.only === "night"
                ? "Only comes out after dark."
                : f.only === "snow"
                  ? "Only comes in the snow."
                  : f.boss
                    ? "Something big."
                    : f.from > 40
                      ? "Rare."
                      : `Turns up from around wave ${f.from}.`}
          </p>
          {met && e.n > 0 && <p className="guideTell">{f.tell}.</p>}
          {met && (
            <ul>
              <li>Health {f.hp}</li>
              <li>Speed {f.speed}</li>
              <li>Hits for {f.hurt}</li>
              {f.weak && <li>Has a soft spot</li>}
              {f.plate && <li>Armored in front</li>}
              {f.habit && <li>{habits[f.habit]}</li>}
            </ul>
          )}
          <p className="guideCount">
            <b>{say(e.n)}</b> zapped
            {next && (
              <>
                <i aria-hidden>
                  <i style={{ width: Math.min(1, e.n / next) * 100 + "%" }} />
                </i>
                {marks[t]} at {say(next)}
              </>
            )}
            {!next && <> · {marks[4]}</>}
          </p>
        </div>
      </section>
      <p className="shopNote">
        {found()} of {everyone.length} met, {say(total())} zapped. Each mark
        pays curds.
      </p>
      <div className="closetSift" role="group" aria-label="Which ones">
        {sorts.map(([id, name]) => (
          <button key={id} aria-pressed={by === id} onClick={() => sort(id)}>
            {name}
          </button>
        ))}
      </div>
      <div className="guideGrid">
        {list.map((k) => {
          const v = entry(k),
            known = !!(v.n || v.met)
          return (
            <button
              key={k}
              aria-pressed={k === who}
              data-tier={tier(k)}
              onClick={() => pick(k)}
            >
              <Turntable bits={bitsOf(k)} wide={84} high={76} dark={!known} />
              <b>{known ? foes[k].name : "?"}</b>
              <small>{known ? say(v.n) : ""}</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}
