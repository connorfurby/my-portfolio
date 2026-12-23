"use client"
import Encore from "./Encore"
import { useEffect, useRef } from "react"
import type { Engine } from "./engine"
import { screens, views } from "./places"
import { flight, riding } from "./flight"
import { boardOf, stops as boards } from "./stops"
import { current } from "./themes"
import { start } from "./files"
import { standIn } from "./stand"

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const stops = {
  work: {
    place: "State Street",
    note: "The walk from the Capitol to campus.",
  },
  experience: {
    place: "Bascom Hill",
    note: "Lincoln keeps watch from the top.",
  },
  education: {
    place: "Lower State",
    note: "Through Library Mall to Morgridge Hall.",
  },
  projects: {
    place: "Camp Randall",
    note: "Loud since 1917.",
  },
  skills: {
    place: "Washburn Observatory",
    note: "Looking up since 1881.",
  },
  about: {
    place: "The Terrace",
    note: "The best seats on Lake Mendota.",
  },
  tools: {
    place: "Carillon Tower",
    note: "The bells carry across campus.",
  },
  contact: {
    place: "Lake Mendota",
    note: "When it freezes, Lady Liberty comes back.",
  },
} as const
export type StopName = keyof typeof stops

const openings: Partial<Record<StopName, [string, string]>> = {
  work: [
    "State Street",
    "From the Capitol to a night game. My work is on the walls along the way.",
  ],
  skills: [
    "Langdon Street",
    "Past the house I live in, over the hill, and back to last year’s dorm.",
  ],
  contact: ["Lake Mendota", "One last stop, a little way off shore."],
}
export function Leg({ to }: { to: StopName }) {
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
            {signs.map(({ name, note: about, board }) => (
              <p key={name} className={board && "atBoard"}>
                <b>{name}</b>
                <span>{about}</span>
              </p>
            ))}
            {to === "work" && (
              <p className="touchdown">
                <b>Touchdown Wisconsin!</b>
                <span>Hail Mary, no time left</span>
              </p>
            )}
          </div>
        )}
        {to === "contact" && <Encore title="Go again" />}
      </div>
    </div>
  )
}

export default function Flyover() {
  const view = useRef<HTMLCanvasElement>(null),
    double = useRef<HTMLCanvasElement>(null)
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
      clock = 0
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
    // Pictures of the ride hold the place until the city itself is up.
    const stand = standIn(double.current!, update)
    let standing = false,
      cast = 0
    function rest() {
      if (!standing) return
      standing = false
      double.current!.style.visibility = "hidden"
      delete html.dataset.raising
      stand.drop()
    }
    function fail() {
      engine = null
      rest()
      html.dataset.flight = "off"
      canvas.style.visibility = "hidden"
      if (poster) poster.style.opacity = poster.style.visibility = ""
      hero!.style.removeProperty("--fly")
      hero!.classList.remove("aloft")
      window.dispatchEvent(new window.Event("flightless"))
    }
    flight.ready = async () => {
      kit ??= await import("./engine")
    }
    function load() {
      if (loading || engine || html.dataset.flight === "off") return
      loading = true
      // The files and the building don't wait for the engine to download.
      start().catch(() => {})
      import("./engine")
        .then(async (m) => {
          kit = m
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
            match,
          })
          if (!alive) return built.dispose()
          engine = built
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
        if (cut && heavy) trim()
      }
      goal = progress
      // One unit of progress is a different length of scroll on each flight.
      unit =
        leg === "home"
          ? Math.max(0.4, length / H)
          : (sections.find((el) => el.dataset.leg === leg)?.offsetHeight ?? H) /
            H
      // After a jump the camera skips the middle and glides in over the last bit.
      if (Math.abs(goal - now) * unit > 4)
        now = clamp(goal - (Math.sign(goal - now) * 1.1) / unit)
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
    // Where to scroll so the camera is parked halfway through a stop.
    flight.where = (id) => {
      if (!kit) return 0
      const board = boards.find((b) => b.id === id)!,
        [a, b] = kit.takes[board.leg].stays[id],
        p = a + (b - a) * 0.42,
        el = sections.find((el) => el.dataset.leg === board.leg)!,
        H = canvas.clientHeight || innerHeight,
        y = el.getBoundingClientRect().top + scrollY
      if (board.leg !== "work") return y + p * (el.offsetHeight + H * 0.1) - H
      const h = hero!.offsetHeight,
        seam = Math.min(0, (ruler.offsetHeight || innerHeight) - h) + h
      return y - seam + p * (el.offsetHeight + seam - H * 0.9)
    }
    // Drops to a softer picture only when that really buys speed. A phone saving
    // its battery runs at half rate whatever it draws, so there the sharp one
    // comes straight back and stays.
    let trial = 0,
      sure = false,
      easy = 0,
      soft = false,
      busy = false,
      pace = 0
    // A new size wipes the picture, so it is drawn again before anyone sees that.
    let wiped = false
    const refit = () => {
      engine?.resize(canvas.clientWidth, canvas.clientHeight)
      wiped = true
    }
    function trim(stuck = false) {
      heavy = false
      if (sure || !engine?.ease(stuck)) return
      trial = pace
      soft = true
      refit()
    }
    function judge(took: number) {
      pace = took
      if (trial) {
        if (took > trial * 0.88) {
          engine?.sharpen()
          sure = true
          refit()
        }
        trial = 0
        return
      }
      if (sure) return
      if (took > 0.042) trim(true)
      else if (took > 0.024) heavy = true
      // A rough patch that has passed.
      else if (soft && took < 0.0185 && ++easy > 5) {
        engine?.sharpen()
        easy = 0
        soft = false
        refit()
      }
    }
    // Stop scrolling just short of a board, or just past it, and the camera
    // finishes the move by itself. It never backs up against the next scroll:
    // it waits for the page to catch up instead.
    let pull = 0,
      rested = 0,
      before = goal
    function park(stamp: number) {
      const step = goal - before
      before = goal
      if (Math.abs(step) * unit > 0.002) {
        rested = stamp
        // Going the same way as the pull uses it up. Turning back lets go.
        if (Math.abs(step) * unit > 1.5) pull = 0
        else if (step * pull > 0)
          pull = pull > 0 ? Math.max(0, pull - step) : Math.min(0, pull - step)
        else pull = Math.abs(pull) * unit < 0.01 ? 0 : pull * 0.8
        return
      }
      if (pull || leg === "home" || !kit || stamp - rested < 170) return
      const at = kit.reading(leg, goal)
      if (!at || at.k < 0.06 || at.k > 0.995) return
      const [a, b] = kit.takes[leg].stays[at.id],
        edge = 0.12 / unit
      pull = (goal < a ? a + edge : b - edge) - goal
    }
    function tick(stamp: number) {
      frame = 0
      const dt = Math.min(0.06, (stamp - last) / 1000 || 0.016),
        move = running()
      if (flight.free && engine) {
        last = stamp
        clock += dt
        canvas.style.opacity = "1"
        canvas.style.visibility = "visible"
        html.dataset.aloft = "true"
        if (dirty) {
          dirty = false
          const size = canvas.clientWidth + ":" + canvas.clientHeight
          if (size !== sized) {
            sized = size
            refit()
          }
        }
        flight.tracks.forEach((tell) => tell(engine, "roam", dt, [-1, 3]))
        // Whoever is walking may just have stopped.
        if (flight.free) engine.draw(shot())
        flight.after.forEach((then) => then())
        flight.hear?.(engine.hear())
        slow += dt
        if (++count === 45) {
          judge(slow / count)
          slow = count = 0
        }
        if (wiped && flight.free) engine.draw(shot())
        wiped = false
        dirty = dirty || !flight.free
        return request()
      }
      if (dirty) measure()
      park(stamp)
      const gap = goal + pull - now,
        settling = Math.abs(gap) * unit > 0.0006 || (!!engine && ready < 1)
      if (move && !settling && stamp - last < 31) return request()
      last = stamp
      // Native scrolling stays in charge. Only the camera has weight.
      now +=
        Math.abs(gap) * unit < 0.0003 || !move
          ? gap
          : gap * (1 - Math.exp(-dt * 6))
      if ((opening[1] > 0 && (goal > 0.004 || leg !== "home")) || themed())
        load()
      const home = leg === "home"
      // Until then the pictures move with the page.
      if (move && ready < 1 && html.dataset.flight !== "off") {
        if (!engine) stand.fetch(leg, now)
        const lit = (!home || now > 0.14) && stand.draw(leg, now)
        cast = lit
          ? Math.min(home ? ease(0.15, 0.4, now) : 1, cast + dt * 3)
          : 0
        standing = true
        const s = double.current!.style
        s.visibility = cast > 0.001 ? "visible" : "hidden"
        s.opacity = home ? "" : cast.toFixed(2)
        const raising = !engine && (!home || now > 0.14)
        if (raising) html.dataset.raising = "true"
        else delete html.dataset.raising
      } else {
        cast = 0
        rest()
      }
      const fly = home
        ? Math.max(engine ? ease(0.01, 0.14, now) * ready : 0, cast)
        : 0
      // A city that arrives late fades in instead of popping.
      ready = !engine ? 0 : move ? Math.min(1, ready + dt / 0.7) : 1
      const fade = home && !cast ? "" : ready.toFixed(2)
      if (canvas.style.opacity !== fade) canvas.style.opacity = fade
      const cover = engine && themed() ? 1 : 0
      veil = move ? veil + clamp(cover - veil, -dt * 3, dt * 3) : cover
      const real = String(!!cover)
      if (html.dataset.themed !== real) html.dataset.themed = real
      const uncover = Math.max(fly, engine && home ? veil * ready : 0),
        shown = engine || cast > 0
      dissolve(home ? 1 - uncover : shown ? 0 : 1)
      const f = (home ? fly : shown ? 1 : 0).toFixed(3)
      if (hero!.style.getPropertyValue("--fly") !== f) {
        hero!.style.setProperty("--fly", f)
        hero!.classList.toggle("aloft", Number(f) > 0.6)
      }
      const visible =
        !!engine && opening[1] > opening[0] && (!home || uncover > 0.001)
      canvas.style.visibility = visible ? "visible" : "hidden"
      // The top bar clears while the city fills the space behind it.
      const aloft = String(
        (visible || cast > 0.5) && opening[0] <= 0 && opening[1] > 0.12,
      )
      if (html.dataset.aloft !== aloft) html.dataset.aloft = aloft
      if (!visible || !engine) {
        flight.tracks.forEach((tell) => tell(null, leg, 0, opening))
        flight.hear?.(null)
        if (kit && !home && cast) light(leg, kit.sign(leg, now))
        const rising = cast > 0 && cast < 1 && !home
        if ((settling || rising || (home && themed())) && move) request()
        return
      }
      if (move) {
        clock += dt
        const k = 1 - Math.exp(-dt * 3.2)
        // It holds still while there is something to read and tap.
        const calm = home ? 1 : 1 - (kit?.reading(leg, now)?.k ?? 0) * 0.75
        px += (tx * calm - px) * k
        py += (ty * calm - py) * k
      }
      flight.spot.leg = leg
      flight.spot.p = now
      if (kit && !home) light(leg, kit.sign(leg, now))
      // The last screen and a half of the last ride belongs to the picker.
      posts
        .get("contact")
        ?.leg.classList.toggle(
          "over",
          leg === "contact" && (1 - now) * unit < 1.35,
        )
      const city = engine
      const paint = () =>
        city.draw({
          leg,
          p: now,
          time: clock + 20,
          view: home && fly < 1 ? [-1, 3] : opening,
          night: flight.night ? 1 : 0,
          px,
          py,
          match,
        })
      wiped = false
      paint()
      flight.tracks.forEach((tell) => tell(engine, leg, now, opening))
      flight.hear?.(engine.hear())
      if (move) {
        if (settling) {
          // The first frame after a rest was slow on purpose.
          if (busy) {
            slow += dt
            // Wait for a cut, or a stop, before changing resolution. Anything
            // truly stuck can't wait.
            if (++count === 45) {
              judge(slow / count)
              slow = count = 0
            }
          }
        }
        busy = settling
        if (heavy && !home && (kit?.reading(leg, now)?.k ?? 0) > 0.9) trim()
        if (wiped) paint()
        request()
      }
    }
    // Any point of a ride, as a scroll position.
    flight.whereAt = (name, p) => {
      if (name === "home") return 0
      const el = sections.find((el) => el.dataset.leg === name)
      if (!el) return 0
      const H = canvas.clientHeight || innerHeight,
        y = el.getBoundingClientRect().top + scrollY
      if (name !== "work") return y + p * (el.offsetHeight + H * 0.1) - H
      const h = hero!.offsetHeight,
        seam = Math.min(0, (ruler.offsetHeight || innerHeight) - h) + h
      return y - seam + p * (el.offsetHeight + seam - H * 0.9)
    }
    const shot = () => ({
      leg: flight.free ? "roam" : leg,
      p: now,
      time: clock + 20,
      view: [-1, 3] as [number, number],
      night: flight.night ? 1 : 0,
      px: 0,
      py: 0,
      match: null,
      free: flight.free,
    })
    flight.eye = () => engine?.eye() ?? null
    flight.canvas = () => canvas
    flight.snap = (w, h) => {
      if (!engine) return null
      const copy = document.createElement("canvas"),
        was = canvas.style.cssText
      engine.resize(w, h)
      // Twice, because the first look after a jump is the one that finds out
      // whether there is water in it.
      engine.draw(shot())
      engine.draw(shot())
      copy.width = canvas.width
      copy.height = canvas.height
      copy.getContext("2d")!.drawImage(canvas, 0, 0)
      engine.resize(canvas.clientWidth, canvas.clientHeight)
      canvas.style.cssText = was
      update()
      return copy
    }
    function restyle() {
      engine?.setTheme(current.theme, !running())
      update()
    }
    function point(e: PointerEvent) {
      if (e.pointerType !== "mouse") return
      tx = (e.clientX / innerWidth) * 2 - 1
      ty = (e.clientY / innerHeight) * 2 - 1
      clearTimeout(resting)
      resting = window.setTimeout(center, 2200)
    }
    // A pointer that rests, leaves or goes off to take a screenshot lets the
    // camera come back to the middle.
    let resting = 0
    function center() {
      tx = ty = 0
    }
    function lost(e: Event) {
      e.preventDefault()
      fail()
    }
    const saver = (navigator as { connection?: { saveData?: boolean } })
      .connection?.saveData
    let asked = 0
    // The page decides about motion a moment after this runs, so ask until then.
    const idle = window.setInterval(() => {
      if ((running() && !saver) || themed()) load()
      if (loading || engine || ++asked > 60) clearInterval(idle)
    }, 40)
    // Flights add height after the page opens, so keep a deep link in place
    // until the layout settles or the visitor takes over.
    const hash = location.hash.slice(1)
    const deep =
      hash.startsWith("gallery-") || hash === "playground"
        ? "projects"
        : hash.startsWith("tools-")
          ? "tools"
          : hash
    // A postcard sends people to the exact spot it was taken from.
    const mail = /^(work|skills|contact)-(\d{1,4})$/.exec(
        new URLSearchParams(location.search).get("spot") ?? "",
      ),
      sent = mail && ([mail[1], Number(mail[2]) / 1e4] as const)
    let landing = !!deep || !!sent
    const release = () => (landing = false)
    const takeover = ["wheel", "touchstart", "pointerdown", "keydown"]
    takeover.forEach((e) =>
      window.addEventListener(e, release, { passive: true, once: true }),
    )
    const arrive = () => {
      if (!landing) return
      if (sent) {
        if (kit && riding())
          scrollTo({
            top: flight.whereAt(sent[0], sent[1]),
            behavior: "instant",
          })
        else void flight.ready().then(arrive)
        return
      }
      if (!deep) return
      const board = riding() && boardOf(deep)
      if (board && !kit) void flight.ready().then(arrive)
      else if (board)
        scrollTo({ top: flight.where(board), behavior: "instant" })
      else
        document.getElementById(deep)?.scrollIntoView({ behavior: "instant" })
    }
    const settle = [60, 400, 1000, 1800].map((ms) =>
      window.setTimeout(arrive, ms),
    )
    const landed = window.setTimeout(release, 2000)
    const resize = new ResizeObserver(update)
    resize.observe(document.body)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    window.addEventListener("scenechange", update)
    window.addEventListener("themechange", restyle)
    window.addEventListener("pointermove", point, { passive: true })
    window.addEventListener("blur", center)
    html.addEventListener("mouseleave", center)
    document.addEventListener("visibilitychange", update)
    canvas.addEventListener("webglcontextlost", lost)
    update()
    return () => {
      alive = false
      delete html.dataset.aloft
      flight.wake = () => {}
      clearInterval(idle)
      rest()
      settle.forEach(clearTimeout)
      clearTimeout(landed)
      takeover.forEach((e) => window.removeEventListener(e, release))
      cancelAnimationFrame(frame)
      ruler.remove()
      flight.where = () => 0
      flight.whereAt = () => 0
      flight.snap = () => null
      flight.canvas = () => null
      flight.after.clear()
      flight.eye = () => null
      flight.free = null
      flight.ready = async () => {}
      resize.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      window.removeEventListener("scenechange", update)
      window.removeEventListener("themechange", restyle)
      window.removeEventListener("pointermove", point)
      window.removeEventListener("blur", center)
      html.removeEventListener("mouseleave", center)
      clearTimeout(resting)
      document.removeEventListener("visibilitychange", update)
      canvas.removeEventListener("webglcontextlost", lost)
      engine?.dispose()
    }
  }, [])
  return (
    <>
      <canvas className="flyover stand" ref={double} aria-hidden />
      <canvas className="flyover" ref={view} aria-hidden />
      <p className="raising" role="status">
        <i aria-hidden />
        <i aria-hidden />
        <i aria-hidden />
        Building Madison
      </p>
      <div className="flightShade" aria-hidden />
    </>
  )
}
