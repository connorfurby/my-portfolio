"use client"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { borders, veil } from "./borders"
import {
  here,
  kinds,
  paint,
  pois,
  SHEET,
  stampMark,
  type Kind,
  type Poi,
} from "./atlas"
import { X } from "./icons"
import { signs } from "./nameplates"
import { readNames, type Named } from "./streets"

// The whole city on one sheet. Drag it, zoom it, pick a mark, and either follow
// a line of lights there or be set down on the spot.
type P2 = [number, number]
export type Told = {
  x: number
  z: number
  yaw: number
  way: P2[] | null
  // Where the current errand wants them.
  goal: P2 | null
  others: P2[]
}
const order: Kind[] = [
  "race",
  "play",
  "zap",
  "water",
  "do",
  "inside",
  "work",
  "talk",
  "bike",
  "shop",
  "see",
]
// The least zoom each kind shows its marks at, in screen pixels to the metre.
const from: Record<Kind, number> = {
  race: 0,
  play: 0,
  zap: 0,
  inside: 0.4,
  work: 0.4,
  do: 0.5,
  water: 0,
  talk: 0.5,
  see: 0.62,
  bike: 0.8,
  shop: 1.6,
}
export default function CityMap({
  told,
  found,
  target,
  walk,
  jump,
  play,
  clear,
  close,
  wide,
  children,
}: {
  told: () => Told
  found: Set<string>
  target: Poi | null
  // Follow a trail there, for somebody already on foot.
  walk?: (p: Poi) => void
  jump: (p: Poi) => void
  // Start whatever it is, there and then.
  play?: (p: Poi) => void
  clear?: () => void
  close: () => void
  // Opens on as much of the city as fits.
  wide?: boolean
  children?: React.ReactNode
}) {
  const sheet = useRef<HTMLCanvasElement>(null),
    list = useMemo(pois, []),
    // The kinds asked for. None is all of them.
    [some, sift] = useState<Kind[]>([]),
    [pick, choose] = useState<Poi | null>(target),
    [tab, turn] = useState<"map" | "list" | "more">("map"),
    [seek, find] = useState(""),
    [town, tint] = useState(false),
    now = useRef({ some, pick, town })
  now.current = { some, pick, town }
  const lens = useRef({
      x: 0,
      z: 0,
      k: wide ? 0.1 : 0.9,
      tx: 0,
      tz: 0,
      tk: wide ? 0.1 : 0.9,
    }),
    nudge = useRef(() => {})
  const look = useCallback((p: Poi) => {
    const l = lens.current
    choose(p)
    turn("map")
    l.tx = p.at[0]
    l.tz = p.at[1]
    l.tk = Math.max(l.k, p.kind === "shop" ? 3 : 1.8)
    nudge.current()
  }, [])
  useEffect(() => {
    const el = sheet.current!,
      c = el.getContext("2d")!,
      l = lens.current,
      me = told()
    let W = 0,
      H = 0,
      ratio = 1,
      asked = 0,
      alive = true
    const least = () => Math.max(W / SHEET.wide, H / SHEET.deep) * 1.0001,
      hold = () => {
        l.tk = Math.min(6, Math.max(least(), l.tk))
        const w = W / 2 / l.tk,
          h = H / 2 / l.tk
        l.tx = Math.min(SHEET.x0 + SHEET.wide - w, Math.max(SHEET.x0 + w, l.tx))
        l.tz = Math.min(SHEET.z0 + SHEET.deep - h, Math.max(SHEET.z0 + h, l.tz))
      }
    let streets: Named[] = []
    void fetch("/map/streets.bin")
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((b) => {
        // The widest first.
        streets = readNames(b).sort((a, z) => z.half - a.half)
        again()
      })
      .catch(() => {})
    const draw = () => {
      asked = 0
      if (!alive || !W) return
      hold()
      // Gliding to where it's wanted.
      const e = 0.28
      l.x += (l.tx - l.x) * e
      l.z += (l.tz - l.z) * e
      l.k += (l.tk - l.k) * e
      const far =
          Math.abs(l.tx - l.x) * l.k +
          Math.abs(l.tz - l.z) * l.k +
          Math.abs(l.tk / l.k - 1) * 400,
        moving = far > 0.6
      if (!moving) {
        l.x = l.tx
        l.z = l.tz
        l.k = l.tk
      }
      const k = l.k,
        X = (x: number) => (x - l.x) * k + W / 2,
        Y = (z: number) => (z - l.z) * k + H / 2
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.fillStyle = "#2e5c92"
      c.fillRect(0, 0, W, H)
      c.imageSmoothingEnabled = k * ratio < SHEET.px
      c.imageSmoothingQuality = "medium"
      c.save()
      c.translate(W / 2, H / 2)
      c.scale(k, k)
      c.translate(-l.x, -l.z)
      paint(
        c,
        l.x - W / 2 / k,
        l.z - H / 2 / k,
        l.x + W / 2 / k,
        l.z + H / 2 / k,
        k * Math.min(ratio, 2) * 0.8,
        again,
      )
      if (now.current.town) veil(c)
      c.restore()
      if (now.current.town) borders(c, k, X, Y, getComputedStyle(el).fontFamily)
      const t = told()
      if (t.way) {
        c.lineJoin = "round"
        for (const [w, ink] of [
          [9, "#17102d"],
          [5, "#ffd04a"],
        ] as const) {
          c.lineWidth = w
          c.strokeStyle = ink
          c.beginPath()
          c.moveTo(X(t.x), Y(t.z))
          t.way.forEach(([x, z]) => c.lineTo(X(x), Y(z)))
          c.stroke()
        }
      }
      const { some, pick } = now.current,
        size = k > 1.4 ? 20 : k > 0.6 ? 17 : 14
      c.textBaseline = "middle"
      c.font = "16px " + getComputedStyle(el).fontFamily
      // Names only where there is room for them.
      const taken: number[][] = [],
        label = (text: string, x: number, y: number, on: boolean) => {
          const w = c.measureText(text).width + 12,
            box = [x + size / 2 + 5, y - 11, w, 22]
          if (
            !on &&
            taken.some(
              (b) =>
                box[0] < b[0] + b[2] &&
                b[0] < box[0] + box[2] &&
                box[1] < b[1] + b[3] &&
                b[1] < box[1] + box[3],
            )
          )
            return
          taken.push(box)
          c.fillStyle = on ? "#fff4e0" : "#17102de0"
          c.fillRect(box[0], box[1], w, 22)
          c.fillStyle = on ? "#17102d" : "#fff4e0"
          c.fillText(text, box[0] + 6, y)
        }
      const shown = list.filter((p) => shows(p.kind, some, k) || p === pick)
      // Where the races go: every one of them faintly, and the picked one lit.
      const route = (p: Poi, on: boolean) => {
        c.lineJoin = c.lineCap = "round"
        for (const [w, ink] of (on
          ? [
              [11, "#17102d"],
              [7, "#ffd04a"],
              [2, "#fff4e0"],
            ]
          : [
              [5, "#17102d80"],
              [2.5, "#ffd04a"],
            ]) as [number, string][]) {
          c.lineWidth = w
          c.strokeStyle = ink
          c.beginPath()
          p.path!.forEach(([x, z]) => c.lineTo(X(x), Y(z)))
          c.stroke()
        }
      }
      if (some.includes("race"))
        shown.forEach((p) => p.path && p !== pick && route(p, false))
      if (pick?.path) {
        route(pick, true)
        // Which way round.
        const v = pick.path
        let gone = 30
        for (let i = 1; i < v.length; i++) {
          const x = X(v[i - 1][0]),
            y = Y(v[i - 1][1]),
            dx = X(v[i][0]) - x,
            dy = Y(v[i][1]) - y,
            d = Math.hypot(dx, dy)
          for (; gone < d; gone += 70) {
            c.save()
            c.translate(x + (dx * gone) / d, y + (dy * gone) / d)
            c.rotate(Math.atan2(dy, dx) + PI / 2)
            arrow(c, 0.62)
            c.restore()
          }
          gone -= d
        }
      }
      shown.forEach((p) => {
        const x = X(p.at[0]),
          y = Y(p.at[1])
        if (x < -40 || y < -40 || x > W + 40 || y > H + 40 || p === pick) return
        stampMark(
          c,
          p.kind,
          x,
          y,
          p.kind === "shop" || p.kind === "bike" || p.kind === "see"
            ? size - 4
            : size,
          false,
          false,
        )
        taken.push([x - size / 2 - 3, y - size / 2 - 3, size + 6, size + 6])
        // A tick for wherever they've already been.
        if (found.has(p.id)) {
          c.fillStyle = "#17102d"
          c.fillRect(x + size / 2 - 5, y - size / 2 - 6, 11, 11)
          c.fillStyle = "#b8e986"
          c.fillRect(x + size / 2 - 3, y - size / 2 - 1, 3, 3)
          c.fillRect(x + size / 2, y - size / 2 - 4, 3, 5)
        }
      })
      shown.forEach((p) => {
        if (p === pick) return
        if (
          k <
          (p.kind === "shop"
            ? 3
            : p.kind === "bike"
              ? 9
              : p.kind === "see" || p.kind === "talk"
                ? 1.1
                : 0.7)
        )
          return
        const x = X(p.at[0]),
          y = Y(p.at[1])
        if (x > -100 && y > -20 && x < W + 10 && y < H + 20)
          label(p.name, x, y, false)
      })
      // What the streets are called, along the streets, once there is room.
      if (k > 0.8) signs(c, streets, k, X, Y, W, H, taken)
      if (t.goal) {
        const x = X(t.goal[0]),
          y = Y(t.goal[1])
        c.fillStyle = "#17102d"
        c.fillRect(x - 4, y - 24, 8, 26)
        c.fillStyle = "#ffd04a"
        c.fillRect(x - 2, y - 22, 4, 14)
        c.fillRect(x - 2, y - 5, 4, 4)
      }
      if (pick) {
        const x = X(pick.at[0]),
          y = Y(pick.at[1])
        stampMark(c, pick.kind, x, y, size + 6, true)
        label(pick.name, x + 3, y, true)
      }
      t.others.forEach(([x, z]) => {
        c.fillStyle = "#17102d"
        c.fillRect(X(x) - 5, Y(z) - 5, 10, 10)
        c.fillStyle = "#a9d8ff"
        c.fillRect(X(x) - 3, Y(z) - 3, 6, 6)
      })
      // Where they are, and which way they're facing.
      c.save()
      c.translate(X(t.x), Y(t.z))
      c.rotate(PI - t.yaw)
      arrow(c, 1.25)
      c.restore()
      if (moving) again()
    }
    const again = () => {
      asked ||= requestAnimationFrame(draw)
    }
    nudge.current = again
    const fitIt = () => {
      const r = el.getBoundingClientRect()
      ratio = Math.min(2, devicePixelRatio || 1)
      W = r.width
      H = r.height
      el.width = Math.round(W * ratio)
      el.height = Math.round(H * ratio)
      draw()
    }
    l.x = l.tx = me.x
    l.z = l.tz = me.z
    l.k = l.tk = wide ? 0.35 : innerWidth < 700 ? 0.9 : 1.1
    const watch = new ResizeObserver(fitIt)
    watch.observe(el)
    // Fingers and the mouse.
    const down = new Map<number, [number, number]>()
    let slid = 0,
      apart = 0
    const at = (e: { clientX: number; clientY: number }): P2 => {
      const r = el.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const zoomAt = (x: number, y: number, by: number) => {
      const k = Math.min(6, Math.max(least(), l.tk * by)),
        u = l.tx + (x - W / 2) / l.tk,
        v = l.tz + (y - H / 2) / l.tk
      l.tk = k
      l.tx = u - (x - W / 2) / k
      l.tz = v - (y - H / 2) / k
      again()
    }
    const press = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId)
      down.set(e.pointerId, at(e))
      if (down.size === 1) slid = 0
      const p = Array.from(down.values())
      apart =
        p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0
    }
    const move = (e: PointerEvent) => {
      const was = down.get(e.pointerId)
      if (!was) return
      const is = at(e),
        n = down.size
      down.set(e.pointerId, is)
      slid += Math.abs(is[0] - was[0]) + Math.abs(is[1] - was[1])
      l.tx -= (is[0] - was[0]) / l.tk / n
      l.tz -= (is[1] - was[1]) / l.tk / n
      const p = Array.from(down.values())
      if (n > 1) {
        const d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])
        if (apart)
          zoomAt((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, d / apart)
        apart = d
      } else {
        // The sheet stays under the finger.
        hold()
        l.x = l.tx
        l.z = l.tz
      }
      again()
    }
    const lift = (e: PointerEvent) => {
      const was = down.get(e.pointerId)
      down.delete(e.pointerId)
      apart = 0
      if (!was || e.type !== "pointerup" || slid > 9 || down.size) return
      let best: Poi | null = null,
        near = e.pointerType === "mouse" ? 18 : 28
      for (const p of list) {
        if (!shows(p.kind, now.current.some, l.k)) continue
        const d = Math.hypot(
          (p.at[0] - l.x) * l.k + W / 2 - was[0],
          (p.at[1] - l.z) * l.k + H / 2 - was[1],
        )
        if (d < near) {
          near = d
          best = p
        }
      }
      // Nothing there: wherever that is, then, once it's close enough to mean it.
      choose(
        best ??
          (now.current.pick || l.k < 0.3
            ? null
            : here(l.x + (was[0] - W / 2) / l.k, l.z + (was[1] - H / 2) / l.k)),
      )
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const [x, y] = at(e)
      zoomAt(x, y, Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006))
    }
    el.addEventListener("pointerdown", press)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", lift)
    el.addEventListener("pointercancel", lift)
    el.addEventListener("wheel", wheel, { passive: false })
    const keys = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input")) return
      const k = e.key.toLowerCase(),
        step = 90 / l.tk
      if (k === "+" || k === "=") zoomAt(W / 2, H / 2, 1.4)
      else if (k === "-") zoomAt(W / 2, H / 2, 1 / 1.4)
      else if (k === "arrowleft" || k === "a") l.tx -= step
      else if (k === "arrowright" || k === "d") l.tx += step
      else if (k === "arrowup" || k === "w") l.tz -= step
      else if (k === "arrowdown" || k === "s") l.tz += step
      else return
      e.preventDefault()
      again()
    }
    addEventListener("keydown", keys)
    const beat = setInterval(again, 500)
    return () => {
      alive = false
      clearInterval(beat)
      cancelAnimationFrame(asked)
      watch.disconnect()
      removeEventListener("keydown", keys)
      el.removeEventListener("pointerdown", press)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", lift)
      el.removeEventListener("pointercancel", lift)
      el.removeEventListener("wheel", wheel)
    }
  }, [list, told, found, wide])
  useEffect(() => nudge.current(), [some, pick])
  const zoom = (by: number) => {
    lens.current.tk *= by
    nudge.current()
  }
  const goable = list.filter((p) => p.kind !== "bike" && p.kind !== "see"),
    been = goable.filter((p) => found.has(p.id)).length,
    hits = seek.trim().toLowerCase()
  return (
    <div className="atlas" role="dialog" aria-label="Map of Madison">
      <header>
        <h2>
          Madison
          <small>
            {been} of {goable.length} places found
          </small>
        </h2>
        <div className="atlasTabs" role="group" aria-label="Views">
          {(
            [
              ["map", "Map"],
              ["list", "Places"],
              ["more", "Errands"],
            ] as const
          )
            .filter(([id]) => id !== "more" || children)
            .map(([id, name]) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => turn(id)}
              >
                {name}
              </button>
            ))}
        </div>
        <button onClick={close} aria-label="Close the map">
          <X size={20} />
        </button>
      </header>
      <div className="atlasBody">
        <canvas
          ref={sheet}
          aria-label="The map. Use the Places list to pick from a list instead"
        />
        {tab === "map" && (
          <>
            <div
              className="atlasKey"
              data-some={some.length > 0 || undefined}
              role="group"
              aria-label="Show only"
            >
              {order.map((k) => (
                <button
                  key={k}
                  aria-pressed={some.includes(k)}
                  onClick={() =>
                    sift((h) =>
                      h.includes(k) ? h.filter((v) => v !== k) : [...h, k],
                    )
                  }
                >
                  <Badge kind={k} />
                  {kinds[k].name}
                </button>
              ))}
            </div>
            <button
              className="atlasTown"
              aria-pressed={town}
              onClick={() => {
                tint(!town)
                nudge.current()
              }}
            >
              Neighborhoods
            </button>
            <div className="atlasZoom">
              <button onClick={() => zoom(1.6)} aria-label="Zoom in">
                +
              </button>
              <button onClick={() => zoom(1 / 1.6)} aria-label="Zoom out">
                −
              </button>
              <button
                aria-label="Back to where I am"
                onClick={() => {
                  const t = told()
                  lens.current.tx = t.x
                  lens.current.tz = t.z
                  lens.current.tk = 1.8
                  nudge.current()
                }}
              >
                Me
              </button>
            </div>
            {!pick && (
              <p className="atlasNote">
                {some.length === 1 && some[0] === "race"
                  ? "Pick a race to see where it goes."
                  : "Everything here is open, the lake included. Pick a mark, or tap any empty spot to go there."}
              </p>
            )}
          </>
        )}
        {tab === "map" && pick && (
          <div className="atlasCard" role="status">
            <p className="atlasKind">
              <Badge kind={pick.kind} />
              {kinds[pick.kind].one}
            </p>
            <h3>{pick.name}</h3>
            <p>{pick.line}</p>
            <div>
              {play && pick.go && pick.label && (
                <button className="main" onClick={() => play(pick)}>
                  {pick.kind === "race" ? "Race it now" : "Play it now"}
                </button>
              )}
              {target?.id === pick.id ? (
                <button onClick={clear}>Stop the trail</button>
              ) : (
                walk && (
                  <button
                    className={pick.go ? undefined : "main"}
                    onClick={() => walk(pick)}
                  >
                    Show me the way
                  </button>
                )
              )}
              <button
                className={walk || pick.go ? undefined : "main"}
                onClick={() => jump(pick)}
              >
                Go there now
              </button>
            </div>
          </div>
        )}
        {tab === "list" && (
          <div className="atlasList">
            <input
              value={seek}
              onChange={(e) => find(e.target.value)}
              placeholder="Find a place"
              aria-label="Find a place"
            />
            {order.map((k) => {
              const some = list.filter(
                (p) =>
                  p.kind === k &&
                  k !== "bike" &&
                  (!hits ||
                    (p.name + " " + p.line).toLowerCase().includes(hits)),
              )
              return (
                some.length > 0 && (
                  <section key={k}>
                    <h3>
                      <Badge kind={k} />
                      {kinds[k].name}
                    </h3>
                    <ul>
                      {some.map((p) => (
                        <li key={p.id}>
                          <button onClick={() => look(p)}>
                            <b>{p.name}</b>
                            <span>{found.has(p.id) ? "Found" : ""}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )
              )
            })}
          </div>
        )}
        {tab === "more" && <div className="atlasList">{children}</div>}
      </div>
    </div>
  )
}
const { PI } = Math
// Asked for by name, a kind shows however far out the map is.
const shows = (kind: Kind, some: Kind[], k: number) =>
  some.length ? some.includes(kind) : k >= from[kind]
export const Badge = ({ kind }: { kind: Kind }) => (
  <svg viewBox="-1 -1 18 18" shapeRendering="crispEdges" aria-hidden>
    <path fill={kinds[kind].ink} d="M0-1h16v18H0zM-1 0h18v16H-1z" />
    <path fill={kinds[kind].dark} d={kinds[kind].d} />
  </svg>
)
// The person: a fat arrow that reads over anything.
export function arrow(c: CanvasRenderingContext2D, s: number) {
  const shape = (g: number) => {
    c.beginPath()
    c.moveTo(0, (-10 - g) * s)
    c.lineTo((8 + g) * s, (8 + g) * s)
    c.lineTo(0, (4 + g * 0.4) * s)
    c.lineTo((-8 - g) * s, (8 + g) * s)
    c.closePath()
  }
  shape(3)
  c.fillStyle = "#17102d"
  c.fill()
  shape(0)
  c.fillStyle = "#ffffff"
  c.fill()
  c.beginPath()
  c.moveTo(0, -10 * s)
  c.lineTo(0, 4 * s)
  c.lineTo(-8 * s, 8 * s)
  c.closePath()
  c.fillStyle = "#ffcf8a"
  c.fill()
}
