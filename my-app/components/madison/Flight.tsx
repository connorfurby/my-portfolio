"use client"
import { useEffect, useRef, useState } from "react"
import { ArrowUpRight } from "lucide-react"
import type { Engine } from "./engine"
import type { sample as Sample } from "./engine"

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Each stop pairs a place with the part of the portfolio it leads to.
export const places = [
  {
    name: "The Capitol",
    at: 0.17,
    from: 0.1,
    to: 0.25,
    map: [53, 23.5],
    text: "At Concierge Law, I led a team of interns building six AI tools for legal research and drafting.",
    link: ["Concierge Law", "/work/concierge-law"],
  },
  {
    name: "State Street",
    at: 0.36,
    from: 0.29,
    to: 0.455,
    map: [42, 23.5],
    text: "DistrictZero is built for students who need support. My alerts help school staff notice them sooner.",
    link: ["DistrictZero", "/work/districtzero"],
  },
  {
    name: "The Terrace",
    at: 0.55,
    from: 0.505,
    to: 0.605,
    map: [30, 16],
    text: "Jet skiing, wakeboarding and water skiing are how I reset. Lake mornings are hard to beat.",
    link: ["About me", "#about"],
  },
  {
    name: "Bascom Hill",
    at: 0.69,
    from: 0.64,
    to: 0.735,
    map: [21.5, 23.5],
    text: "I’m studying computer science at UW–Madison and expect to graduate in 2029.",
    link: ["Education", "#education"],
  },
  {
    name: "Camp Randall",
    at: 0.83,
    from: 0.78,
    to: 0.895,
    map: [21, 37],
    text: "Game day. I shipped 17 levels and a new interface for Ice Dodo, played by more than 600,000 people.",
    link: ["Playground", "#playground"],
  },
] as const
const land =
  "M15 3h1v1H15zM14 4h1v1H14zM14 5h1v1H14zM13 6h2v1H13zM13 7h2v1H13zM13 8h1v1H13zM12 9h2v1H12zM12 10h2v1H12zM11 11h2v1H11zM11 12h1v1H11zM10 13h2v1H10zM9 14h2v1H9zM13 14h2v1H13zM19 14h1v1H19zM21 14h2v1H21zM27 14h4v1H27zM74 14h2v1H74zM5 15h1v1H5zM8 15h28v1H8zM73 15h3v1H73zM0 16h37v1H0zM71 16h5v1H71zM0 17h39v1H0zM41 17h4v1H41zM49 17h4v1H49zM57 17h4v1H57zM63 17h1v1H63zM65 17h2v1H65zM68 17h1v1H68zM70 17h6v1H70zM0 18h76v1H0zM0 19h76v1H0zM0 20h76v1H0zM0 21h76v1H0zM0 22h76v1H0zM0 23h76v1H0zM0 24h76v1H0zM0 25h76v1H0zM0 26h76v1H0zM0 27h76v1H0zM0 28h76v1H0zM0 29h76v1H0zM0 30h37v1H0zM43 30h1v1H43zM53 30h1v1H53zM61 30h1v1H61zM69 30h7v1H69zM0 31h36v1H0zM71 31h5v1H71zM0 32h36v1H0zM73 32h3v1H73zM0 33h35v1H0zM75 33h1v1H75zM0 34h35v1H0zM0 35h35v1H0zM0 36h35v1H0zM0 37h34v1H0zM0 38h34v1H0zM0 39h34v1H0zM0 40h33v1H0zM0 41h33v1H0zM0 42h33v1H0zM0 43h32v1H0zM0 44h32v1H0zM0 45h32v1H0zM0 46h31v1H0zM3 47h6v1H3zM13 47h4v1H13zM18 47h1v1H18zM23 47h4v1H23z"
const path =
  "M70.8 49.0L68.1 44.8L64.6 39.5L61.7 34.8L60.3 32.5L60.0 28.6L59.3 22.3L56.9 19.6L52.1 20.4L49.3 21.6L47.5 23.2L45.9 23.5L41.6 23.7L38.6 23.4L37.3 22.3L36.3 19.7L35.3 16.0L35.0 14.8L35.1 15.0L34.3 16.5L32.1 20.3L30.1 23.6L28.9 24.2L26.5 24.9L25.0 25.9L23.6 27.3L23.3 28.3"

type Props = {
  running: boolean
  visible: boolean
  active: boolean
  night: boolean
  onActive: (active: boolean) => void
  onFail: () => void
}
export default function Flight({
  running,
  visible,
  active,
  night,
  onActive,
  onFail,
}: Props) {
  const view = useRef<HTMLCanvasElement>(null),
    dot = useRef<SVGGElement>(null)
  const [stop, arrive] = useState(-1),
    [aloft, lift] = useState(false),
    [auto, spin] = useState(true)
  const live = useRef({ active, night, auto })
  const wake = useRef(() => {})
  const cam = useRef({
    angle: 0.9,
    pitch: 0.5,
    zoom: 1,
    speed: 0,
    id: -1,
    x: 0,
    y: 0,
    stamp: 0,
    rest: 0,
  })
  const kept = useRef<{ engine: Engine; sample: typeof Sample } | null>(null)
  useEffect(() => {
    live.current = { active, night, auto }
    wake.current()
  }, [active, night, auto])
  useEffect(
    () => () => {
      kept.current?.engine.dispose()
      kept.current = null
    },
    [],
  )
  useEffect(() => {
    if (!visible) return
    const canvas = view.current!,
      hero = canvas.closest<HTMLElement>(".hero")!,
      track = hero.parentElement!
    let frame = 0,
      alive = true,
      dirty = true,
      goal = 0,
      now = -1,
      last = 0,
      clock = 0,
      mix = 0,
      px = 0,
      py = 0,
      tx = 0,
      ty = 0,
      shown = "",
      current = -2,
      loading = false,
      slow = 0,
      count = 0,
      sized = ""
    const c = cam.current
    function request() {
      if (alive && !frame && !document.hidden)
        frame = requestAnimationFrame(tick)
    }
    function update() {
      dirty = true
      request()
    }
    wake.current = update
    function load() {
      if (loading || kept.current) return
      loading = true
      import("./engine")
        .then(({ createEngine, sample }) => {
          if (!alive) return
          kept.current = { engine: createEngine(canvas), sample }
          update()
        })
        .catch(() => {
          if (alive) {
            hero.style.removeProperty("--fly")
            onActive(false)
            onFail()
          }
        })
        .finally(() => (loading = false))
    }
    function measure() {
      const h = hero.offsetHeight,
        top = Math.min(0, innerHeight - h)
      hero.style.top = running ? top + "px" : ""
      const length = track.offsetHeight - h
      goal =
        running && length > 40
          ? clamp((top - track.getBoundingClientRect().top) / length)
          : 0
      const size = canvas.clientWidth + ":" + canvas.clientHeight
      if (kept.current && size !== sized) {
        sized = size
        kept.current.engine.resize(canvas.clientWidth, canvas.clientHeight)
      }
      dirty = false
    }
    function tick(stamp: number) {
      frame = 0
      const dt = Math.min(0.06, (stamp - last) / 1000 || 0.016)
      if (dirty) measure()
      if (now < 0) now = goal
      const gap = goal - now
      // The page scrolls natively. Only the camera has weight.
      now +=
        Math.abs(gap) < 0.00012 || !running
          ? gap
          : gap * (1 - Math.exp(-dt * 6.5))
      const free = live.current.active
      const settling = Math.abs(gap) > 0.0002 || (free ? mix < 1 : mix > 0)
      if (running && !settling && c.id < 0 && stamp - last < 31) {
        request()
        return
      }
      last = stamp
      if ((goal > 0.004 || free) && !kept.current) load()
      mix = running ? clamp(mix + (free ? dt : -dt) / 1.3) : Number(free)
      const alpha = Math.max(
        kept.current
          ? ease(0.008, 0.055, now) * (1 - ease(0.972, 0.998, now))
          : 0,
        kept.current ? mix : 0,
      )
      const fly = kept.current ? Math.max(ease(0.004, 0.05, now), 0) : 0
      const state = fly.toFixed(2)
      if (state + (alpha > 0.99) !== shown) {
        shown = state + (alpha > 0.99)
        hero.style.setProperty("--fly", state)
        hero.classList.toggle("aloft", fly > 0.5)
        hero.classList.toggle("away", fly === 1 && alpha > 0.99)
        lift(fly > 0.5)
      }
      const here = free
        ? -1
        : places.findIndex((s) => now > s.from && now < s.to)
      const next = kept.current ? here : -1
      if (next !== current) {
        current = next
        arrive(next)
      }
      if (!kept.current) {
        if (goal !== now) request()
        return
      }
      if (alpha < 0.002) {
        canvas.style.visibility = "hidden"
        if (Math.abs(goal - now) > 0.0001) request()
        return
      }
      canvas.style.visibility = "visible"
      if (running) {
        clock += dt
        px += (tx - px) * (1 - Math.exp(-dt * 3.4))
        py += (ty - py) * (1 - Math.exp(-dt * 3.4))
        if (c.id < 0) {
          if (live.current.auto && stamp > c.rest) c.angle += dt * 0.11
          c.angle += c.speed * dt
          c.speed *= Math.exp(-dt * 3.6)
        }
      }
      const { engine, sample } = kept.current
      engine.draw({
        p: now,
        time: clock + 20,
        alpha,
        night: live.current.night ? 1 : 0,
        px,
        py,
        free: c,
        freeMix: mix,
      })
      if (dot.current && fly > 0) {
        const [x, , z] = sample(now)
        dot.current.setAttribute(
          "transform",
          "translate(" +
            clamp((x + 212) / 4, 2, 74).toFixed(1) +
            " " +
            clamp((z + 94) / 4, 2, 46).toFixed(1) +
            ")",
        )
      }
      if (running) {
        // Judge speed only on back-to-back frames.
        if (settling || c.id >= 0) {
          slow += dt
          if (++count === 45) {
            if (slow / count > 0.027 && engine.ease())
              engine.resize(canvas.clientWidth, canvas.clientHeight)
            slow = count = 0
          }
        }
        request()
      }
    }
    function point(e: PointerEvent) {
      if (e.pointerType !== "mouse") return
      tx = (e.clientX / innerWidth) * 2 - 1
      ty = (e.clientY / innerHeight) * 2 - 1
    }
    function lost(e: Event) {
      e.preventDefault()
      onActive(false)
      onFail()
    }
    // Fetch the scene once the page is idle so the first paint stays light.
    const saver = (navigator as { connection?: { saveData?: boolean } })
      .connection?.saveData
    const idle = window.setTimeout(() => {
      if (running && !saver) load()
    }, 1400)
    const resize = new ResizeObserver(update)
    resize.observe(hero)
    resize.observe(track)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    window.addEventListener("pointermove", point, { passive: true })
    document.addEventListener("visibilitychange", update)
    canvas.addEventListener("webglcontextlost", lost)
    update()
    return () => {
      alive = false
      wake.current = () => {}
      clearTimeout(idle)
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      window.removeEventListener("pointermove", point)
      document.removeEventListener("visibilitychange", update)
      canvas.removeEventListener("webglcontextlost", lost)
    }
  }, [visible, running, onActive, onFail])
  function jump(at: number) {
    const hero = view.current!.closest<HTMLElement>(".hero")!,
      track = hero.parentElement!
    window.scrollTo({
      top:
        track.getBoundingClientRect().top +
        scrollY +
        (track.offsetHeight - hero.offsetHeight) * at,
      behavior: "smooth",
    })
  }
  const c = cam.current
  return (
    <div
      className={"flight" + (aloft ? " aloft" : "") + (active ? " free" : "")}
    >
      <canvas
        ref={view}
        tabIndex={active ? 0 : -1}
        aria-hidden={!active}
        role={active ? "group" : undefined}
        aria-label="Madison in 3D. Drag or use the arrow keys to look around."
        onPointerDown={(e) => {
          if (!active || !e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          Object.assign(c, {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            speed: 0,
            stamp: e.timeStamp,
          })
        }}
        onPointerMove={(e) => {
          if (c.id !== e.pointerId) return
          const turn = ((e.clientX - c.x) * 4) / e.currentTarget.clientWidth
          c.angle += turn
          if (e.pointerType === "mouse")
            c.pitch = clamp(c.pitch + (e.clientY - c.y) * 0.003, 0.12, 1.2)
          c.speed = clamp(
            (turn * 1000) / Math.max(10, e.timeStamp - c.stamp),
            -3,
            3,
          )
          Object.assign(c, { x: e.clientX, y: e.clientY, stamp: e.timeStamp })
          wake.current()
        }}
        onLostPointerCapture={(e) => {
          if (e.timeStamp - c.stamp > 90) c.speed = 0
          c.id = -1
          c.rest = performance.now() + 2200
          wake.current()
        }}
        onKeyDown={(e) => {
          const move = {
            ArrowLeft: [-0.2, 0],
            ArrowRight: [0.2, 0],
            ArrowUp: [0, 0.1],
            ArrowDown: [0, -0.1],
          }[e.key]
          if (!active || !move) return
          e.preventDefault()
          c.angle += move[0]
          c.pitch = clamp(c.pitch + move[1], 0.12, 1.2)
          c.rest = performance.now() + 2200
          wake.current()
        }}
      />
      {running && (
        <div className="wide itinerary" aria-hidden={active}>
          <ol>
            {places.map((place, i) => (
              <li key={place.name} className={stop === i ? "here" : ""}>
                <h2 aria-label={place.name}>
                  {place.name.split(" ").map((word, w) => (
                    <span key={w} aria-hidden className="placeWord">
                      {word.split("").map((letter, j) => (
                        <i
                          key={j}
                          style={{ transitionDelay: (j + w * 4) * 22 + "ms" }}
                        >
                          {letter}
                        </i>
                      ))}
                    </span>
                  ))}
                </h2>
                <p>{place.text}</p>
                <a href={place.link[1]} className="placeLink">
                  {place.link[0]} <ArrowUpRight size={17} />
                </a>
              </li>
            ))}
          </ol>
          <nav className="isthmus" aria-label="Madison flight stops">
            <svg viewBox="0 0 76 48" shapeRendering="crispEdges" aria-hidden>
              <path d={land} />
              <path className="route" d={path} />
              <g ref={dot}>
                <path d="M-2-1h4v2h-4zM-1-2h2v4h-2z" />
              </g>
            </svg>
            {places.map((place, i) => (
              <button
                key={place.name}
                aria-label={"Fly to " + place.name}
                title={place.name}
                aria-current={stop === i ? "location" : undefined}
                style={{
                  left: place.map[0] / 0.76 + "%",
                  top: place.map[1] / 0.48 + "%",
                }}
                onClick={() => jump(place.at)}
              />
            ))}
            <a href="#work">Skip to work</a>
          </nav>
        </div>
      )}
      <div className="orbitBar">
        {active && (
          <span aria-hidden className="dragHint">
            ↔ Drag to turn
          </span>
        )}
        {active && running && (
          <button
            aria-pressed={auto}
            onClick={() => {
              spin(!auto)
              c.speed = 0
              c.rest = 0
            }}
          >
            {auto ? "Stop spin" : "Spin"}
          </button>
        )}
        <button
          className="orbitSwitch"
          aria-pressed={active}
          onClick={(e) => {
            if (!active && e.detail === 0)
              requestAnimationFrame(() =>
                view.current?.focus({ preventScroll: true }),
              )
            onActive(!active)
          }}
        >
          <svg
            width="23"
            height="20"
            viewBox="0 0 24 20"
            aria-hidden
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M12 2l6 3v8l-6 3-6-3V5zM6 5l6 3 6-3M12 8v8" />
            <path d="M3 9c-6 7 18 10 20 2M20 10l3 1-1 3" />
          </svg>
          {active ? "Skyline" : "Spin Madison"}
        </button>
      </div>
    </div>
  )
}
