"use client"
import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { cardOf, pictured, say, sides, words, type Card } from "./binder"
import type { Bit } from "./engine"
import { sizeUp, still } from "./Turntable"

// One trading card, at any size: it hides what won't fit. Pictures are drawn once, the
// first time they're about to be seen, and kept.
const art = new Map<string, string>()
const paint = (c: Card) => {
  const had = art.get(c.id)
  if (had) return had
  const d = pictured(c)
  if (d.img) {
    art.set(c.id, d.img)
    return d.img
  }
  const bits =
    d.bits ??
    d.limbs?.flatMap((l) =>
      l.bits.map((b) => {
        const q = [...b] as unknown as Bit
        q[0] += l.at[0]
        q[1] += l.at[1]
        q[2] += l.at[2]
        return q
      }),
    )
  if (!bits?.length) return ""
  const el = document.createElement("canvas")
  el.width = 192
  el.height = 144
  const size = sizeUp(bits),
    // Flat things are looked down on.
    flat = size.tall - size.low < size.far * 0.7
  still(el, bits, d.limbs ? -0.35 : -0.7, size, flat ? 0.85 : 0.24)
  const url = el.toDataURL()
  art.set(c.id, url)
  return url
}
const Art = memo(function Art({ c }: { c: Card }) {
  const el = useRef<HTMLSpanElement>(null),
    [src, put] = useState(() => art.get(c.id) ?? "")
  useEffect(() => {
    if (art.has(c.id)) return put(art.get(c.id)!)
    const eye = new IntersectionObserver(
      (v) => {
        if (!v.some((e) => e.isIntersecting)) return
        put(paint(c))
        eye.disconnect()
      },
      { rootMargin: "200px" },
    )
    eye.observe(el.current!)
    return () => eye.disconnect()
  }, [c])
  return (
    <span className="tcArt" ref={el}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" draggable={false} />}
    </span>
  )
})
export const Pips = ({ n, of = n }: { n: number; of?: number }) => (
  <span className="tcPips" aria-hidden>
    {Array.from({ length: Math.max(n, of) }, (_, i) => (
      <i key={i} data-on={i < n} />
    ))}
  </span>
)
const ranks = ["", "Common", "Uncommon", "Rare", "Very rare", "Legendary"]
export const Back = () => (
  <span className="tcBack" aria-hidden>
    <i />
  </span>
)
function CardFace({
  id,
  foil = false,
  hp,
  big = false,
  className = "",
  children,
}: {
  id: string
  foil?: boolean
  hp?: number
  big?: boolean
  className?: string
  children?: ReactNode
}) {
  const c = cardOf(id),
    s =
      c.kind === "who"
        ? sides[c.side]
        : c.kind === "thing"
          ? { name: "Thing", ink: "#f3d6a0", deep: "#5a4430" }
          : { name: "Place", ink: "#9fe8e0", deep: "#1f5058" }
  return (
    <span
      className={"tcard " + className}
      data-kind={c.kind}
      data-side={c.kind === "who" ? c.side : c.kind}
      data-rare={c.rare}
      data-foil={foil || undefined}
      data-big={big || undefined}
      style={{ "--ink": s.ink, "--deep": s.deep } as CSSProperties}
    >
      <span className="tcTop">
        <b>{c.name}</b>
        {c.kind === "who" ? (
          <em data-low={hp !== undefined && hp < c.hp / 3}>{hp ?? c.hp}</em>
        ) : (
          <em>{s.name}</em>
        )}
      </span>
      <Art c={c} />
      <span className="tcText">
        {c.kind === "who" ? (
          c.moves.map((m) => (
            <span className="tcMove" key={m.name}>
              <Pips n={m.cost} />
              <b>{m.name}</b>
              {m.hit > 0 && <em>{m.hit}</em>}
              {m.fx.length > 0 && (
                <small>
                  {m.fx.map(say).join(" ").replaceAll("yourself", "itself")}
                </small>
              )}
            </span>
          ))
        ) : (
          <span className="tcSay">{words(c)}</span>
        )}
      </span>
      <span className="tcFoot">
        <i className="tcGem" data-n={c.rare} aria-label={ranks[c.rare]} />
        <small>
          {c.kind === "who"
            ? `Beats ${sides[sides[c.side].beats].name.toLowerCase()}`
            : ranks[c.rare]}
        </small>
        {c.kind === "who" && <small>Swap {c.back}</small>}
      </span>
      <span className="tcLine">{c.line}</span>
      {children}
    </span>
  )
}
export default memo(CardFace)
// One held up to the light: it leans toward the pointer and catches it.
export function Held({ id, foil }: { id: string; foil?: boolean }) {
  const el = useRef<HTMLDivElement>(null)
  return (
    <div
      className="tcHeld"
      ref={el}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect(),
          x = (e.clientX - b.left) / b.width,
          y = (e.clientY - b.top) / b.height
        el.current!.style.setProperty("--rx", `${(0.5 - y) * 22}deg`)
        el.current!.style.setProperty("--ry", `${(x - 0.5) * 26}deg`)
        el.current!.style.setProperty("--mx", `${x * 100}%`)
        el.current!.style.setProperty("--my", `${y * 100}%`)
      }}
      onPointerLeave={() =>
        ["--rx", "--ry", "--mx", "--my"].forEach((k) =>
          el.current?.style.removeProperty(k),
        )
      }
    >
      <CardFace id={id} foil={foil} big />
    </div>
  )
}
