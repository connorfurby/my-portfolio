"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { count } from "./count"
import {
  districts,
  H,
  kindOf,
  MARKS,
  scores,
  seen,
  SIZE,
  W,
  within,
  X0,
  Z0,
  districtAt,
  type Part,
  type Score,
} from "./districts"
import { ArrowRight, Check, X } from "./icons"
import { tally, trophies } from "./records"

// How much of the city somebody has seen: the map filled in as they walk it, a
// row for every part of town, and what is left to do in each.
const mix = (ink: string, k: number) => {
  const n = parseInt(ink.slice(1), 16),
    f = (s: number, dark: number) =>
      Math.round(((n >> s) & 255) * k + dark * (1 - k))
  return `rgb(${f(16, 22)},${f(8, 18)},${f(0, 41)})`
}
const kindsOf: [keyof Pick<Score, "places" | "folks" | "games">, string][] = [
  ["places", "Places"],
  ["folks", "People"],
  ["games", "Things to do"],
]
const Bar = ({ v, ink }: { v: number; ink: string }) => (
  <span className="qBar" aria-hidden>
    <i style={{ width: v + "%", background: ink }} />
    {MARKS.slice(0, 3).map((m) => (
      <em key={m} style={{ left: m + "%" }} />
    ))}
  </span>
)
const share = (p: Part) => (p.of ? Math.floor((p.done / p.of) * 100) : 100)
export default function Quarters({
  start,
  close,
  can,
}: {
  start: (what: string) => void
  close: () => void
  can: boolean
}) {
  const box = useRef<HTMLDialogElement>(null),
    sheet = useRef<HTMLCanvasElement>(null),
    side = useRef<HTMLDivElement>(null),
    { list, all } = useMemo(scores, []),
    marks = useMemo(() => trophies(tally()), []),
    [pick, choose] = useState(() => {
      // Wherever they have got furthest without finishing.
      const best = list
        .filter((s) => s.all < 100)
        .sort((a, b) => b.all - a.all)[0]
      return list.indexOf(best ?? list[0])
    }),
    s = list[pick]
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    count("/progress")
  }, [])
  // Two pixels to a square, blown up in blocks.
  useEffect(() => {
    const c = sheet.current?.getContext("2d")
    if (!c) return
    c.fillStyle = "#0e0b1c"
    c.fillRect(0, 0, W * 4, H * 4)
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const cell = j * W + i,
          kind = kindOf(cell)
        if (!kind) continue
        const x = X0 + (i + 0.5) * SIZE,
          z = Z0 + (j + 0.5) * SIZE,
          d = kind === 2 ? districts[districts.length - 1] : districtAt(x, z)
        if (!d) continue
        const on = seen(cell),
          mine = d === s.d
        c.fillStyle = mix(
          d.ink,
          (on ? (mine ? 1 : 0.72) : mine ? 0.34 : 0.17) *
            ((i + j) % 2 && on ? 0.94 : 1),
        )
        c.fillRect(i * 4, j * 4, 4, 4)
        if (!on && (i + j) % 2) {
          c.fillStyle = "#0e0b1c50"
          c.fillRect(i * 4, j * 4, 4, 4)
        }
      }
    // Round the one that is picked.
    c.strokeStyle = "#fff4e0"
    c.lineWidth = 2
    if (!s.d.lake) {
      c.beginPath()
      s.d.edge.forEach(([x, z], i) => {
        const u = ((x - X0) / SIZE) * 4,
          v = ((z - Z0) / SIZE) * 4
        if (i) c.lineTo(u, v)
        else c.moveTo(u, v)
      })
      c.closePath()
      c.stroke()
    }
  }, [s])
  const go = (what: string) => {
    box.current?.close()
    setTimeout(() => start(what), 30)
  }
  const tap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect(),
      x = X0 + ((e.clientX - r.left) / r.width) * W * SIZE,
      z = Z0 + ((e.clientY - r.top) / r.height) * H * SIZE,
      i = districts.findIndex((d) => within(d.edge, x, z))
    if (i >= 0) choose(i)
  }
  const done = marks.filter((m) => m.now >= m.goal).length,
    whole = list.filter((v) => v.all >= 100).length
  // The nearest square of it nobody has stood in yet.
  const fresh = useMemo(() => {
    if (s.d.lake) return "ride-swim"
    let best = "",
      near = 1e9
    for (let c = 0; c < W * H; c++) {
      if (kindOf(c) !== 1 || seen(c)) continue
      const x = X0 + ((c % W) + 0.5) * SIZE,
        z = Z0 + (Math.floor(c / W) + 0.5) * SIZE
      if (districtAt(x, z) !== s.d) continue
      const far = Math.hypot(x - s.d.at[0], z - s.d.at[1])
      if (far < near) {
        near = far
        best = `at-xy_${Math.round(x)}_${Math.round(z)}`
      }
    }
    return best
  }, [s])
  return (
    <dialog
      className="eggBook quarters"
      ref={box}
      tabIndex={-1}
      aria-label="How much of Madison you have seen"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) box.current?.close()
      }}
    >
      <header>
        <h2>Your Madison</h2>
        <button aria-label="Close" onClick={() => box.current?.close()}>
          <X size={20} />
        </button>
      </header>
      <div className="qPage">
        <div className="qTotal">
          <b>
            {all}
            <i>%</i>
          </b>
          <span>
            {whole} of {list.length} neighborhoods finished. {done} of{" "}
            {marks.length} records.
          </span>
        </div>
        <canvas
          ref={sheet}
          width={W * 4}
          height={H * 4}
          onClick={tap}
          aria-hidden
        />
        <div className="qPick" ref={side}>
          <h3 style={{ color: s.d.ink }}>
            {s.d.name}
            <b>{s.all}%</b>
          </h3>
          <Bar v={s.all} ink={s.d.ink} />
          <p>{s.d.line}</p>
          <dl>
            <div>
              <dt>{s.d.lake ? "Water covered" : "Streets walked"}</dt>
              <dd>{share(s.walked)}%</dd>
            </div>
            {kindsOf.map(
              ([k, name]) =>
                s[k].of > 0 && (
                  <div key={k}>
                    <dt>{name}</dt>
                    <dd>
                      {s[k].done === s[k].of && <Check size={16} />}
                      {s[k].done} of {s[k].of}
                    </dd>
                  </div>
                ),
            )}
          </dl>
          <div className="qGo">
            {s.next && (
              <button
                disabled={!can}
                onClick={() => go("roam:at-" + s.next!.id)}
              >
                <small>Not found yet</small>
                {s.next.name}
                <ArrowRight size={16} />
              </button>
            )}
            {fresh && (
              <button disabled={!can} onClick={() => go("roam:" + fresh)}>
                <small>{s.d.lake ? "Get in" : "Somewhere new"}</small>
                {s.d.lake ? "Swim out" : "Put me there"}
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
        <ul>
          {list.map((v, i) => (
            <li key={v.d.id}>
              <button
                aria-pressed={i === pick}
                onClick={() => {
                  choose(i)
                  side.current?.scrollIntoView({
                    block: "nearest",
                    behavior: "smooth",
                  })
                }}
              >
                <span>
                  {v.d.name}
                  <b>{v.all >= 100 ? <Check size={18} /> : v.all + "%"}</b>
                </span>
                <Bar v={v.all} ink={v.d.ink} />
              </button>
            </li>
          ))}
        </ul>
        <p className="qNote">
          Walk, ride or paddle through somewhere to fill it in. Every quarter of
          a neighborhood pays, and finishing one pays 400 curds.
        </p>
      </div>
    </dialog>
  )
}
