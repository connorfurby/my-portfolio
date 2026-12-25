"use client"
import { useRef, useState } from "react"
import { count } from "./count"
import { bearing, degrees, figures, heavens, toward, type Thing } from "./sky"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { skyOn } from "./skyswitch"
import { dropSky, hangSky } from "./TrueSky"

// The 15.6-inch refractor at Washburn, pointed at the sky as it really is.
const { cos, max, min, PI, hypot } = Math,
  LABELS = 26,
  DOME: [number, number, number] = [-1997, 0, -164]
const clock = (t: number) =>
  new Date(t).toLocaleString("en-US", {
    timeZone: "America/Chicago",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  })
export default function Telescope({ leave }: { leave: () => void }) {
  // Minutes from now. Nights are where the stars are, so a daytime visitor
  // starts at the next one.
  const [ahead, wind] = useState(() => {
      const now = Date.now()
      for (let m = 0; m < 1440; m += 15)
        if (heavens(now + m * 60_000).dark > 0.95) return m
      return 0
    }),
    [found, find] = useState<Thing | null>(null),
    [names, name] = useState(true),
    [up, list] = useState<Thing[]>([]),
    [menu, open] = useState(false),
    now = useRef({ ahead, names, found }),
    aim = useRef<(t: Thing) => void>(() => {}),
    tags = useRef<(HTMLSpanElement | null)[]>([])
  now.current = { ahead, names, found }
  const state = useStage(
    true,
    (kit) => {
      const { engine } = kit,
        html = document.documentElement
      html.dataset.sky = "held"
      count("/telescope")
      // Clear of its own roof: the dome is 37 metres tall once the city is
      // stretched, and from inside it all there was to see was the wall.
      const base = engine.height(DOME[0], DOME[2]) + 46
      let h = heavens(Date.now() + ahead * 60_000),
        hung = 0,
        az = 0,
        alt = 0.5,
        fov = 58,
        to: { az: number; alt: number; fov: number } | null = null
      const best = h.things
        .filter((t) => t.at[1] > 0.25)
        .sort((a, b) => a.mag - b.mag)[0]
      if (best) {
        az = best.at[0] - 0.2
        alt = best.at[1]
      }
      aim.current = (t) => {
        const fresh = h.things.find((v) => v.name === t.name) ?? t
        find(fresh)
        open(false)
        if (fresh.at[1] < 0.02) return
        to = {
          az: fresh.at[0],
          alt: fresh.at[1],
          fov: fresh.kind === "moon" ? 9 : fresh.kind === "planet" ? 16 : 26,
        }
      }
      return {
        tap(x, y) {
          let near = 0.06,
            hit: Thing | null = null
          h.things.forEach((t) => {
            const [u, v, far] = engine.spot(...skyward(t.at, base), true),
              d = hypot((u - x) * (innerWidth / innerHeight), v - y)
            if (far > 0 && t.at[1] > 0 && d < near) {
              near = d
              hit = t
            }
          })
          find(hit)
        },
        frame(dt, time) {
          if (time > hung) {
            hung = time + 0.25
            h = hangSky(engine, Date.now() + now.current.ahead * 60_000)
            list(
              h.things
                .filter(
                  (t) => t.at[1] > 0.05 && (t.mag < 1.3 || t.kind !== "star"),
                )
                .sort((a, b) => a.mag - b.mag),
            )
          }
          const d = kit.drag(),
            s = kit.steer(),
            k = (fov * PI) / 180 / innerHeight
          if (d.x || d.y || s.x || s.y) to = null
          az -= (d.x * k) / max(0.2, cos(alt)) - s.x * dt * fov * 0.012
          alt = max(-0.05, min(1.5, alt + d.y * k + s.y * dt * fov * 0.012))
          fov = max(6, min(75, fov * Math.exp(-kit.zoom() * 0.8)))
          if (to) {
            const e = 1 - Math.exp(-dt * 2.6),
              turn = ((to.az - az + PI * 3) % (PI * 2)) - PI
            az += turn * e
            alt += (to.alt - alt) * e
            fov += (to.fov - fov) * e
          }
          const eye: [number, number, number] = [DOME[0], base, DOME[2]],
            [x, y, z] = toward([az, alt])
          kit.view({
            eye,
            look: [eye[0] + x * 60, eye[1] + y * 60, eye[2] + z * 60],
            fov,
            room: false,
            night: max(0.05, h.dark),
          })
          let n = 0
          const put = (text: string, at: [number, number], soft: boolean) => {
            const el = tags.current[n]
            if (!el || at[1] < 0.01) return
            const [u, v, far] = engine.spot(...skyward(at, base), true)
            if (far < 0 || u < 0.02 || u > 0.98 || v < 0.06 || v > 0.92) return
            el.hidden = false
            el.className = soft ? "soft" : ""
            if (el.textContent !== text) el.textContent = text
            el.style.translate = `${(u * 100).toFixed(2)}vw ${(v * 100).toFixed(2)}lvh`
            n++
          }
          if (now.current.names) {
            if (h.dark > 0.35)
              figures.forEach(([name, d]) => {
                const seen = Array.from(new Set(d.split(/[ ,]/))).map(
                  (n) => h.things.find((t) => t.name === n)!.at,
                )
                let x = 0,
                  y = 0,
                  z = 0
                seen.forEach((a) => {
                  const v = toward(a)
                  x += v[0]
                  y += v[1]
                  z += v[2]
                })
                if (seen.length > 2)
                  put(
                    name,
                    [Math.atan2(x, -z), Math.atan2(y, hypot(x, z))],
                    true,
                  )
              })
            h.things
              .filter(
                (t) =>
                  (h.dark > 0.35 || t.kind === "moon") &&
                  t.mag < 1.2 + (75 - fov) * 0.045,
              )
              .sort((a, b) => a.mag - b.mag)
              .forEach((t) => put(t.name, t.at, false))
          } else if (now.current.found)
            put(now.current.found.name, now.current.found.at, false)
          for (; n < LABELS; n++) {
            const el = tags.current[n]
            if (el && !el.hidden) el.hidden = true
          }
        },
        stop() {
          delete html.dataset.sky
          if (!skyOn()) dropSky(engine)
          dispatchEvent(new Event("skyfree"))
        },
      }
    },
    leave,
  )
  const t = Date.now() + ahead * 60_000,
    sky = heavens(t)
  return (
    <Stage
      title={state === "ready" ? "Washburn Observatory" : "Opening the dome"}
      line={`${clock(t)} in Madison${ahead ? "" : ", right now"}`}
      leave={leave}
      tools={
        <>
          <button aria-pressed={names} onClick={() => name(!names)}>
            Names
          </button>
          <button aria-expanded={menu} onClick={() => open(!menu)}>
            Find
          </button>
        </>
      }
    >
      <div className="starTags" aria-hidden>
        {Array.from({ length: LABELS }, (_, i) => (
          <span
            key={i}
            hidden
            ref={(el) => {
              tags.current[i] = el
            }}
          />
        ))}
      </div>
      {menu && (
        <div className="roamList">
          <h2>Up at this hour</h2>
          <ul>
            {up.map((t) => (
              <li key={t.name}>
                <button onClick={() => aim.current(t)}>
                  {t.name}
                  <small>
                    {bearing(t.at[0])}, {degrees(t.at[1])}° up
                  </small>
                </button>
              </li>
            ))}
          </ul>
          {!up.length && <p>Nothing bright is up. Try another hour.</p>}
        </div>
      )}
      <div className="slate">
        {found ? (
          <p>
            <b>{found.name}</b>{" "}
            {found.at[1] < 0.02
              ? "is below the horizon at this hour."
              : (found.note ??
                `${bearing(found.at[0])}, ${degrees(found.at[1])}° above the horizon.`)}
          </p>
        ) : (
          <p>
            <b>{sky.phaseName}</b>{" "}
            {sky.dark < 0.35
              ? "The sun is up. Wind the clock on for stars."
              : "Drag to look around, pinch or scroll to zoom, tap a light to ask what it is."}
          </p>
        )}
        <label className="wind">
          <span>Now</span>
          <input
            type="range"
            min={0}
            max={1440}
            step={10}
            value={ahead}
            aria-label="Time of night"
            aria-valuetext={clock(t)}
            onChange={(e) => wind(Number(e.target.value))}
          />
          <span>+24 h</span>
        </label>
      </div>
    </Stage>
  )
}
const skyward = (
  at: [number, number],
  base: number,
): [number, number, number] => {
  const [x, y, z] = toward(at)
  return [DOME[0] + x * 7000, base + y * 7000, DOME[2] + z * 7000]
}
