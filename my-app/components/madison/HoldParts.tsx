import { useMemo, useState, type CSSProperties } from "react"
import type { Bit } from "./engine"
import {
  dressArm,
  fittings,
  perkOf,
  perks,
  snackOf,
  snacks,
  supplies,
  tossOf,
  tosses,
  type SnackId,
  type TossId,
} from "./gear"
import { entry } from "./fieldbook"
import { foes, type Foe } from "./invaders"
import { Scrap } from "./HoldIcons"
import { armOf, modelOf } from "./arms"
import { cardOf, nodeName, WAVES, type Siege, type Told } from "./siege"
import { mods, type ModId, type Node } from "./waves"
import Turntable from "./Turntable"

// The glass between waves: what to pick up, where to go next, and what to buy.
const bitsOf = (k: Foe): Bit[] => foes[k].limbs.flatMap((l) => l.bits)
const faces: Record<ModId, Foe | null> = {
  plain: "blip",
  swarm: "skitter",
  flyby: "saucer",
  dig: "gopher",
  wreck: "chewer",
  heavy: "boxer",
  rush: "lobber",
  thick: "ram",
  elite: "warden",
  gifts: null,
  boss: "chief",
}
const crate: Bit[] = [
  [0, 0, 0, 2, 1.6, 2, 0x4a8a6e],
  [0, 1.6, 0, 2.2, 0.3, 2.2, 0xffd04a],
  [0, 0, 0, 0.4, 1.7, 2.1, 0xffd04a],
]
export function NodeFace({ node, size = 52 }: { node: Node; size?: number }) {
  const kind = node.boss?.[0] ?? faces[node.mod],
    bits = useMemo(() => (kind ? bitsOf(kind) : crate), [kind])
  return <Turntable bits={bits} wide={size} high={size} />
}
// What has been held, what is next, and what is further on.
export function WaveMap({
  game,
  t,
  story,
}: {
  game: Siege
  t: Told
  story: boolean
}) {
  const next = t.wave + 1,
    from = story ? 1 : Math.max(1, next - 1),
    to = story ? WAVES : next + 5,
    cols = []
  for (let i = from; i <= to; i++) cols.push(i)
  return (
    <ol className="holdMap" aria-label="The waves ahead">
      {cols.map((i) => {
        const now = i === next,
          list = now ? t.routes : game.ways(i - t.wave)
        return (
          <li
            key={i}
            data-now={now || undefined}
            data-done={i < next || undefined}
          >
            <b>{i}</b>
            {i < next ? (
              <span className="holdDone">Held</span>
            ) : (
              list.map((n, k) => {
                const { name } = nodeName(n)
                return (
                  <button
                    key={k}
                    disabled={!now}
                    aria-pressed={now && t.route === k}
                    aria-label={name}
                    title={name}
                    onClick={() => game.road(k)}
                  >
                    <NodeFace node={n} size={now ? 52 : 36} />
                  </button>
                )
              })
            )}
          </li>
        )
      })}
    </ol>
  )
}
export function Cart({
  game,
  t,
  story,
  shut,
}: {
  game: Siege
  t: Told
  story: boolean
  shut: () => void
}) {
  const mine = Object.keys(t.perks),
    ahead = t.routes[t.route],
    named = nodeName(ahead),
    left = (id: string) =>
      id in t.snacks
        ? t.snacks[id as SnackId]
        : (t.tosses[id as TossId] ?? null)
  const sell = (id: string, name: string, line: string, bits?: Bit[]) => (
    <button
      key={id}
      disabled={!game.sells(id)}
      onClick={() => game.buy(id)}
      title={line}
    >
      {bits && <Turntable bits={bits} wide={44} high={40} />}
      <span>
        {name}
        {left(id) !== null && <em>{left(id)}</em>}
      </span>
      <small>
        <Scrap size={14} /> {game.priceOf(id)}
      </small>
    </button>
  )
  return (
    <div className="holdCart" role="group" aria-label="Between waves">
      <header>
        <h2>Wave {t.wave} held</h2>
        <b className="holdScrap">
          <Scrap /> {t.scrap}
        </b>
        <button className="main" onClick={shut}>
          {t.picks > 0 ? "Skip and go on" : "Go on"} <kbd>N</kbd>
        </button>
      </header>
      <div className="holdScroll">
        {t.picks > 0 && t.deal.length > 0 ? (
          <section>
            <h3>
              {t.rule === "draft" ? "Take one" : "Pick a perk"}
              {t.picks > 1 && <small> {t.picks} to pick</small>}
            </h3>
            <div className="holdPerks">
              {t.deal.map((id, i) => {
                const p = cardOf(id)
                return (
                  <button key={id} onClick={() => game.take(id)}>
                    <small>{p.tag}</small>
                    <b>{p.name}</b>
                    <span>{p.line}</span>
                    {p.arm && (
                      <Turntable
                        bits={dressArm(
                          p.arm,
                          modelOf(armOf(p.arm)),
                          p.part
                            ? { [partSlot(p.part)]: p.part }
                            : t.fits[p.arm],
                        )}
                        wide={104}
                        high={52}
                      />
                    )}
                    <i
                      hidden={!p.most}
                      aria-label={`${t.perks[id] ?? 0} of ${p.most}`}
                    >
                      {Array.from({ length: p.most }, (_, k) => (
                        <i
                          key={k}
                          data-on={k < (t.perks[id] ?? 0) || undefined}
                        />
                      ))}
                    </i>
                    <kbd>{i + 1}</kbd>
                  </button>
                )
              })}
            </div>
          </section>
        ) : (
          mine.length > 0 && (
            <p className="holdMine">
              {mine.map((id) => (
                <span key={id} title={perkOf(id).line}>
                  {perkOf(id).name}
                  {t.perks[id] > 1 && ` ${t.perks[id]}`}
                </span>
              ))}
            </p>
          )
        )}
        <section>
          <h3>{t.routes.length > 1 ? "Choose the next wave" : "Next"}</h3>
          <WaveMap game={game} t={t} story={story} />
          <p className="holdNext">
            <b>{named.name}.</b> {named.line}
            {ahead && !story && gift(ahead)}
          </p>
        </section>
        <section>
          <h3>Supplies</h3>
          <div className="holdShop">
            {snacks.map((s) => sell(s.id, s.name, s.line, s.bits))}
            {tosses
              .filter((o) => t.tosses[o.id] !== undefined)
              .map((o) => sell(o.id, o.name, o.line, o.bits))}
            {supplies.map((s) => sell(s.id, s.name, s.line))}
          </div>
        </section>
      </div>
    </div>
  )
}
const gift = (n: Node) => {
  const m = mods[n.mod]
  return m.pay > 1.05
    ? ` Pays ${Math.round((m.pay - 1) * 100)}% more scrap.`
    : ""
}
// Every grenade and snack at once, for a thumb.
export function KitWheel({
  t,
  throwIt,
  eatIt,
  shut,
}: {
  t: Told
  throwIt: (id: TossId) => void
  eatIt: (id: SnackId) => void
  shut: () => void
}) {
  const all: {
    id: string
    name: string
    bits: Bit[]
    n: number
    go: () => void
  }[] = [
    ...(Object.keys(t.tosses) as TossId[]).map((id) => ({
      id,
      name: tossOf(id).name,
      bits: tossOf(id).bits,
      n: t.tosses[id] ?? 0,
      go: () => throwIt(id),
    })),
    ...(Object.keys(t.snacks) as SnackId[]).map((id) => ({
      id,
      name: snackOf(id).name,
      bits: snackOf(id).bits,
      n: t.snacks[id],
      go: () => eatIt(id),
    })),
  ]
  return (
    <div className="holdWheel" role="group" aria-label="Throw or eat">
      {all.map((o, i) => (
        <button
          key={o.id}
          disabled={!o.n}
          aria-pressed={o.id === t.toss}
          aria-label={`${o.name}, ${o.n} left`}
          style={
            {
              "--a": `${(i / all.length) * 360 - 90}deg`,
            } as CSSProperties
          }
          onClick={() => {
            o.go()
            shut()
          }}
        >
          <Turntable bits={o.bits} wide={46} high={42} />
          <em>{o.n}</em>
        </button>
      ))}
      <button className="holdWheelShut" onClick={shut}>
        Close
      </button>
    </div>
  )
}
// Who they are and what gives them away.
export function Lineup() {
  const [who, meet] = useState<Foe>("blip"),
    f = foes[who],
    bits = useMemo(() => bitsOf(who), [who])
  return (
    <div className="holdLineup">
      <div className="holdFoe">
        <Turntable
          bits={bits}
          wide={150}
          high={130}
          spin
          dark={!entry(who).n && !entry(who).met}
          label={f.name}
        />
        <p>
          <b>{entry(who).n || entry(who).met ? f.name : "Not met yet"}</b>
          {f.role}. {f.tell}.
          {f.only && (
            <small>{f.only === "night" ? "Night only" : "Snow only"}</small>
          )}
        </p>
      </div>
      <div className="holdFoes">
        {(Object.keys(foes) as Foe[]).map((k) => (
          <button key={k} aria-pressed={k === who} onClick={() => meet(k)}>
            {entry(k).n || entry(k).met ? foes[k].name : "?"}
          </button>
        ))}
      </div>
    </div>
  )
}
const partSlot = (id: string) =>
  fittings.find((f) => f.id === id)?.slot ?? "sight"
export const perkCount = perks.length
