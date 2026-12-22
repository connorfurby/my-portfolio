"use client"
import Encore from "./Encore"
import { useEffect, useRef, useState } from "react"
import type { Engine } from "./engine"
import { screens, views } from "./places"
import { current } from "./themes"

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Shared by the hero controls and the canvas behind the whole page.
export const flight = {
  free: false,
  night: false,
  spin: true,
  angle: 1.15,
  pitch: 0.52,
  zoom: 1,
  speed: 0,
  held: false,
  rest: 0,
  wake: () => {},
}
export const stops = {
  work: {
    place: "State Street",
    note: "The walk from the Capitol to campus.",
    at: [-560, -14],
  },
  experience: {
    place: "Bascom Hill",
    note: "Lincoln keeps watch from the top.",
    at: [-1600, -70],
  },
  education: {
    place: "Lower State",
    note: "Through Library Mall to Morgridge Hall.",
    at: [-1600, 152],
  },
  projects: {
    place: "Camp Randall",
    note: "Loud since 1917.",
    at: [-2320, 528],
  },
  skills: {
    place: "Washburn Observatory",
    note: "Looking up since 1881.",
    at: [-1997, -164],
  },
  about: {
    place: "The Terrace",
    note: "The best seats on Lake Mendota.",
    at: [-1262, -240],
  },
  tools: {
    place: "Carillon Tower",
    note: "The bells carry across campus.",
    at: [-1663, -116],
  },
  contact: {
    place: "Lake Mendota",
    note: "When it freezes, Lady Liberty comes back.",
    at: [-700, -900],
  },
} as const
export type StopName = keyof typeof stops

const openings: Partial<Record<StopName, [string, string]>> = {
  work: ["State Street", "From the Capitol to a night game, in one take."],
  skills: [
    "Langdon Street",
    "The houses, the Terrace, the hill and the Bakke, in one take.",
  ],
}
// The long takes can be skipped. A smooth scroll that far would be a blur, so
// this jumps.
export function jump(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "instant" })
  history.replaceState(history.state, "", "#" + id)
}
export function Leg({ to, skip }: { to: StopName; skip?: string }) {
  const [place, note] = openings[to] ?? [stops[to].place, stops[to].note],
    signs = views[to]
  return (
    <div
      className={"leg leg-" + to + (signs ? " take" : "")}
      data-leg={to}
      style={signs && ({ "--screens": screens[to] } as React.CSSProperties)}
    >
      <div className="legStage">
        <div className="wide" aria-hidden>
          <p className="legPlace">
            {place.split(" ").map((word, w) => (
              <span key={w}>
                {word.split("").map((letter, i) => (
                  <i
                    key={i}
                    style={{ transitionDelay: (i + w * 4) * 20 + "ms" }}
                  >
                    {letter}
                  </i>
                ))}
              </span>
            ))}
          </p>
          <p className="legNote">{note}</p>
        </div>
        {signs && (
          <div className="streetSigns" aria-hidden>
            {signs.map(({ name, note: about }) => (
              <p key={name}>
                <b>{name}</b>
                <span>{about}</span>
              </p>
            ))}
            {to === "work" && (
              <p className="touchdown">
                <b>Touchdown, Wisconsin!</b>
                <span>Hail Mary, no time left</span>
              </p>
            )}
          </div>
        )}
        {skip && (
          <a
            className="skipFlight"
            href={"#" + to}
            aria-label={skip}
            onClick={(e) => {
              e.preventDefault()
              jump(to)
            }}
          >
            Skip
            <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
              <path d="M0 1h9v2H8v1H7v1H6v1H5v1H4V6H3V5H2V4H1V3H0zM0 8h9v1H0z" />
            </svg>
          </a>
        )}
        {to === "skills" && <Encore title="Pick your next ride" />}
      </div>
    </div>
  )
}

// 1 unit is 50 metres. Traced from the same map as the model.
const land =
  "M87 0h19v1H87zM87 1h19v1H87zM0 2h1v1H0zM86 2h20v1H86zM0 3h1v1H0zM19 3h2v1H19zM86 3h20v1H86zM0 4h2v1H0zM18 4h3v1H18zM86 4h20v1H86zM0 5h3v1H0zM18 5h2v1H18zM85 5h21v1H85zM0 6h5v1H0zM17 6h1v1H17zM85 6h21v1H85zM0 7h6v1H0zM84 7h22v1H84zM0 8h15v1H0zM83 8h23v1H83zM0 9h14v1H0zM82 9h24v1H82zM0 10h13v1H0zM81 10h25v1H81zM0 11h10v1H0zM80 11h26v1H80zM0 12h5v1H0zM79 12h27v1H79zM0 13h4v1H0zM79 13h27v1H79zM0 14h3v1H0zM78 14h28v1H78zM0 15h3v1H0zM78 15h28v1H78zM0 16h3v1H0zM77 16h29v1H77zM77 17h29v1H77zM0 18h3v1H0zM76 18h30v1H76zM0 19h3v1H0zM75 19h31v1H75zM0 20h3v1H0zM74 20h32v1H74zM0 21h3v1H0zM72 21h34v1H72zM0 22h4v1H0zM70 22h36v1H70zM0 23h6v1H0zM65 23h41v1H65zM0 24h6v1H0zM63 24h43v1H63zM0 25h7v1H0zM62 25h44v1H62zM0 26h8v1H0zM14 26h4v1H14zM60 26h44v1H60zM0 27h9v1H0zM13 27h7v1H13zM23 27h7v1H23zM59 27h43v1H59zM0 28h11v1H0zM12 28h20v1H12zM57 28h43v1H57zM0 29h36v1H0zM55 29h43v1H55zM0 30h45v1H0zM53 30h41v1H53zM0 31h92v1H0zM0 32h91v1H0zM0 33h89v1H0zM0 34h87v1H0zM0 35h85v1H0zM0 36h84v1H0zM0 37h84v1H0zM0 38h83v1H0zM0 39h82v1H0zM0 40h81v1H0zM0 41h80v1H0zM0 42h80v1H0zM0 43h79v1H0zM0 44h77v1H0zM0 45h76v1H0zM0 46h75v1H0zM0 47h74v1H0zM0 48h73v1H0zM0 49h72v1H0zM0 50h72v1H0zM0 51h71v1H0zM0 52h70v1H0zM0 53h70v1H0zM0 54h69v1H0zM0 55h69v1H0zM0 56h69v1H0zM0 57h68v1H0z"
const spot = ([x, z]: readonly [number, number] | readonly number[]) =>
  [clamp((x + 3600) / 50, 1, 105), clamp((z + 1800) / 50, 1, 57)] as const

export default function Flyover() {
  const view = useRef<HTMLCanvasElement>(null),
    dot = useRef<SVGGElement>(null)
  const [near, reach] = useState<string | null>(null)
  useEffect(() => {
    const canvas = view.current!,
      html = document.documentElement,
      hero = document.querySelector<HTMLElement>("#home .hero"),
      poster = document.querySelector<HTMLElement>(".landscape")
    if (!hero) return
    const track = hero.parentElement!
    const sections = Array.from(document.querySelectorAll<HTMLElement>(".leg"))
    const posts = new Map(
      sections.map((el) => [
        el.dataset.leg!,
        {
          list: Array.from(el.querySelectorAll(".streetSigns p")),
          leg: el,
          at: -1,
        },
      ]),
    )
    // Which sign is lit. Counting back from the end finds the touchdown.
    const light = (name: string, i: number) => {
      const set = posts.get(name)
      if (!set) return
      set.leg.classList.toggle("going", i !== -1)
      const at = i === -2 ? set.list.length - 1 : i
      if (at === set.at) return
      set.list[set.at]?.classList.remove("on")
      set.list[at]?.classList.add("on")
      set.at = at
    }
    // The browser bar slides away mid-scroll on phones. These two heights don't
    // change with it, so nothing below shifts when it does.
    const ruler = document.createElement("div")
    ruler.style.cssText =
      "position:absolute;top:0;height:100svh;width:0;visibility:hidden"
    document.body.append(ruler)
    let engine: Engine | null = null,
      kit: typeof import("./engine") | null = null
    let alive = true,
      loading = false,
      frame = 0,
      last = 0,
      dirty = true,
      clock = 0,
      mix = 0
    let leg = "home",
      goal = 0,
      now = 0,
      unit = 1,
      opening: [number, number] = [0, 0],
      px = 0,
      py = 0,
      tx = 0,
      ty = 0,
      sized = "",
      level = -1,
      ready = 0,
      heavy = false,
      shown: string | null = "-",
      slow = 0,
      count = 0,
      veil = 0,
      match: number[] | null = null
    const running = () => html.dataset.motion === "on"
    // Anything but the original skyline is drawn live, from the hero down.
    const themed = () =>
      (current.theme.id !== "dusk" || current.print.id !== "color") &&
      !hero.classList.contains("inspecting")
    const request = () => {
      if (alive && !frame && !document.hidden)
        frame = requestAnimationFrame(tick)
    }
    const update = () => {
      dirty = true
      request()
    }
    flight.wake = update
    function fail() {
      engine = null
      html.dataset.flight = "off"
      canvas.style.visibility = "hidden"
      if (poster) poster.style.opacity = poster.style.visibility = ""
      hero!.style.removeProperty("--fly")
      hero!.classList.remove("aloft")
      window.dispatchEvent(new window.Event("flightless"))
    }
    function load() {
      if (loading || engine || html.dataset.flight === "off") return
      loading = true
      import("./engine")
        .then(async (m) => {
          const built = await m.createEngine(canvas)
          if (!alive) return built.dispose()
          built.setTheme(current.theme, true)
          sized = canvas.clientWidth + ":" + canvas.clientHeight
          built.resize(canvas.clientWidth, canvas.clientHeight)
          await built.warm({
            leg,
            p: now,
            time: clock + 20,
            view: [-1, 3],
            night: 0,
            px: 0,
            py: 0,
            free: flight,
            freeMix: 0,
            match,
          })
          if (!alive) return built.dispose()
          engine = built
          kit = m
          html.dataset.flight = "on"
          update()
        })
        .catch(() => alive && fail())
        .finally(() => (loading = false))
    }
    // The painted skyline fades over the model, which starts in the same place.
    function dissolve(v: number) {
      const n = Math.round(clamp(v) * 100) / 100
      if (n === level || !poster) return
      level = n
      poster.style.transition = "none"
      poster.style.visibility = n ? "" : "hidden"
      poster.style.opacity = n === 1 ? "" : String(n)
    }
    function measure() {
      dirty = false
      const H = canvas.clientHeight || innerHeight,
        h = hero!.offsetHeight,
        top = Math.min(0, (ruler.offsetHeight || innerHeight) - h),
        pin = running() ? top + "px" : ""
      if (hero!.style.top !== pin) hero!.style.top = pin
      const length = track.offsetHeight - h,
        bounds = track.getBoundingClientRect()
      if (poster && bounds.bottom > 0) {
        const r = poster.getBoundingClientRect(),
          w = canvas.clientWidth || 1
        match = [r.left / w, r.top / H, r.width / w, r.height / H]
      }
      // How far the first take scrolls for each length of the hero.
      // Both are read from one scroll position. The canvas is taller than the
      // window while a phone's browser bar shows, so the take can come into view
      // before the hero has finished. Measured apart, they would disagree there.
      const seam = top + h,
        entry = sections[0].offsetHeight + seam - H * 0.9,
        ratio = length > 40 ? entry / length : 12
      kit?.join(ratio)
      let next = "",
        progress = 0,
        from = 0,
        to = 0
      if (bounds.bottom > 0) {
        next = "home"
        progress =
          running() && length > 40 ? clamp((top - bounds.top) / length) : 0
        from = -1
        to = bounds.bottom / H
      }
      if (running())
        for (const el of sections) {
          const r = el.getBoundingClientRect()
          if (r.top >= H || r.bottom <= 0) continue
          // The first flight carries straight on from the hero.
          const first = el.dataset.leg === "work"
          if (!first && next && next !== "home" && r.top > H * 0.5) continue
          next = el.dataset.leg!
          from = first ? -1 : r.top / H
          to = r.bottom / H
          progress = first
            ? clamp((seam - r.top) / entry, -1 / ratio)
            : clamp((H - r.top) / (r.height + H * 0.1))
        }
      if (!next) next = leg
      if (next !== leg) {
        // The hero and the first take are one move, so its progress carries over.
        if (leg === "home" && next === "work") now = (now - 1) / ratio
        else if (leg === "work" && next === "home") now = 1 + now * ratio
        else now = progress
        const cut = !(
          (leg === "home" && next === "work") ||
          (leg === "work" && next === "home")
        )
        leg = next
        // Resizing shows, so it waits for a real cut.
        if (cut && heavy && engine?.ease())
          engine.resize(canvas.clientWidth, canvas.clientHeight)
        if (cut) heavy = false
      }
      goal = progress
      // One unit of progress is a different length of scroll on each flight.
      unit =
        leg === "home"
          ? Math.max(0.4, length / H)
          : (sections.find((el) => el.dataset.leg === leg)?.offsetHeight ?? H) /
            H
      // After a jump the camera is simply there.
      if (Math.abs(goal - now) * unit > 4) now = goal
      opening = [from, to]
      const size = canvas.clientWidth + ":" + canvas.clientHeight
      if (engine && size !== sized) {
        sized = size
        engine.resize(canvas.clientWidth, canvas.clientHeight)
      }
      for (const el of sections) {
        const r = el.getBoundingClientRect()
        el.classList.toggle("here", r.top < H * 0.45 && r.bottom > H * 0.72)
      }
    }
    function tick(stamp: number) {
      frame = 0
      const dt = Math.min(0.06, (stamp - last) / 1000 || 0.016),
        move = running(),
        { free } = flight
      if (dirty) measure()
      const gap = goal - now,
        settling =
          Math.abs(gap) * unit > 0.0006 ||
          (!!engine && ready < 1) ||
          (free ? mix < 1 : mix > 0)
      if (move && !settling && !flight.held && stamp - last < 31)
        return request()
      last = stamp
      // Native scrolling stays in charge. Only the camera has weight.
      now +=
        Math.abs(gap) * unit < 0.0003 || !move
          ? gap
          : gap * (1 - Math.exp(-dt * 6))
      mix = move ? clamp(mix + (free ? dt : -dt) / 1.4) : Number(free)
      if (
        (opening[1] > 0 && (goal > 0.004 || leg !== "home")) ||
        free ||
        themed()
      )
        load()
      const home = leg === "home",
        fly = home && engine ? ease(0.01, 0.14, now) * ready : 0
      // A city that arrives late fades in instead of popping.
      ready = !engine ? 0 : move ? Math.min(1, ready + dt / 0.7) : 1
      const fade = home ? "" : ready.toFixed(2)
      if (canvas.style.opacity !== fade) canvas.style.opacity = fade
      const cover = engine && themed() ? 1 : 0
      veil = move ? veil + clamp(cover - veil, -dt * 3, dt * 3) : cover
      const real = String(!!cover)
      if (html.dataset.themed !== real) html.dataset.themed = real
      const uncover = engine
        ? Math.max(fly, home ? Math.max(mix, veil) * ready : 0)
        : 0
      dissolve(home ? 1 - uncover : engine ? 0 : 1)
      const f = (home ? fly : engine ? 1 : 0).toFixed(3)
      if (hero!.style.getPropertyValue("--fly") !== f) {
        hero!.style.setProperty("--fly", f)
        hero!.classList.toggle("aloft", Number(f) > 0.6)
      }
      const visible =
        !!engine && opening[1] > opening[0] && (!home || uncover > 0.001)
      const label =
        visible &&
        !free &&
        (home
          ? fly > 0.6
          : Math.min(1, opening[1]) - Math.max(0, opening[0]) > 0.7)
          ? leg
          : null
      if (label !== shown) {
        shown = label
        reach(label)
      }
      canvas.style.visibility = visible ? "visible" : "hidden"
      // The top bar clears while the city fills the space behind it.
      const aloft = String(visible && opening[0] <= 0 && opening[1] > 0.12)
      if (html.dataset.aloft !== aloft) html.dataset.aloft = aloft
      if (!visible || !engine) {
        if ((settling || (home && themed())) && move) request()
        return
      }
      if (move) {
        clock += dt
        const k = 1 - Math.exp(-dt * 3.2)
        px += (tx - px) * k
        py += (ty - py) * k
        if (!flight.held) {
          if (flight.spin && stamp > flight.rest) flight.angle += dt * 0.09
          flight.angle += flight.speed * dt
          flight.speed *= Math.exp(-dt * 3.4)
        }
      }
      if (kit && !home) light(leg, kit.sign(leg, now))
      // The last screen and a half of the second ride belongs to the picker.
      posts
        .get("skills")
        ?.leg.classList.toggle(
          "over",
          leg === "skills" && (1 - now) * unit < 1.35,
        )
      engine.draw({
        leg,
        p: now,
        time: clock + 20,
        view: home && fly < 1 ? [-1, 3] : opening,
        night: flight.night ? 1 : 0,
        px,
        py,
        free: flight,
        freeMix: home ? mix : 0,
        match,
      })
      if (dot.current && kit && label) {
        const at = kit.sample(leg, now),
          [x, y] = spot([at[0], at[2]])
        dot.current.setAttribute(
          "transform",
          "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")",
        )
      }
      if (move) {
        if (settling || flight.held) {
          slow += dt
          if (++count === 45) {
            // Wait for a cut between flights before changing resolution.
            if (slow / count > 0.027) heavy = true
            slow = count = 0
          }
        }
        request()
      }
    }
    function restyle() {
      engine?.setTheme(current.theme, !running())
      update()
    }
    function point(e: PointerEvent) {
      if (e.pointerType !== "mouse") return
      tx = (e.clientX / innerWidth) * 2 - 1
      ty = (e.clientY / innerHeight) * 2 - 1
    }
    function lost(e: Event) {
      e.preventDefault()
      fail()
    }
    const saver = (navigator as { connection?: { saveData?: boolean } })
      .connection?.saveData
    const idle = window.setTimeout(() => {
      if ((running() && !saver) || themed()) load()
    }, 350)
    // Flights add height after the page opens, so keep a deep link in place
    // until the layout settles or the visitor takes over.
    const hash = location.hash.slice(1)
    const deep = hash.startsWith("gallery-")
      ? "gallery"
      : hash === "playground"
        ? "projects"
        : hash
    let landing = !!deep
    const release = () => (landing = false)
    const takeover = ["wheel", "touchstart", "pointerdown", "keydown"]
    takeover.forEach((e) =>
      window.addEventListener(e, release, { passive: true, once: true }),
    )
    const arrive = () => {
      if (landing && deep)
        document.getElementById(deep)?.scrollIntoView({ behavior: "instant" })
    }
    const settle = [60, 400, 1000, 1800].map((ms) =>
      window.setTimeout(arrive, ms),
    )
    const landed = window.setTimeout(release, 2000)
    // Links that cross a long take jump over it.
    const leap = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>(
        'a[href^="#"], a[href^="/#"]',
      )
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey) return
      const id = link.hash.slice(1),
        target = document.getElementById(id)
      if (!target || !running()) return
      if (
        Math.abs(target.getBoundingClientRect().top) <
        (canvas.clientHeight || innerHeight) * 6
      )
        return
      e.preventDefault()
      jump(id)
    }
    document.addEventListener("click", leap)
    const resize = new ResizeObserver(update)
    resize.observe(document.body)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    window.addEventListener("scenechange", update)
    window.addEventListener("themechange", restyle)
    window.addEventListener("pointermove", point, { passive: true })
    document.addEventListener("visibilitychange", update)
    canvas.addEventListener("webglcontextlost", lost)
    update()
    return () => {
      alive = false
      delete html.dataset.aloft
      flight.wake = () => {}
      flight.free = false
      clearTimeout(idle)
      settle.forEach(clearTimeout)
      clearTimeout(landed)
      takeover.forEach((e) => window.removeEventListener(e, release))
      cancelAnimationFrame(frame)
      ruler.remove()
      document.removeEventListener("click", leap)
      resize.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      window.removeEventListener("scenechange", update)
      window.removeEventListener("themechange", restyle)
      window.removeEventListener("pointermove", point)
      document.removeEventListener("visibilitychange", update)
      canvas.removeEventListener("webglcontextlost", lost)
      engine?.dispose()
    }
  }, [])
  return (
    <>
      <canvas className="flyover" ref={view} aria-hidden />
      <div className="flightShade" aria-hidden />
      <nav
        className={"isthmus" + (near ? " shown" : "")}
        aria-label="Map of the flight"
      >
        <svg viewBox="16 8 84 46" shapeRendering="crispEdges" aria-hidden>
          <path d={land} />
          <g ref={dot}>
            <path d="M-2-1h4v2h-4zM-1-2h2v4h-2z" />
          </g>
        </svg>
        {(Object.keys(stops) as StopName[]).map((key) => {
          const [x, y] = spot(stops[key].at)
          return (
            <a
              key={key}
              href={"#" + key}
              aria-label={stops[key].place + ", " + key}
              title={stops[key].place}
              aria-current={near === key ? "location" : undefined}
              style={{
                left: (x - 16) / 0.84 + "%",
                top: (y - 8) / 0.46 + "%",
              }}
            />
          )
        })}
      </nav>
    </>
  )
}
