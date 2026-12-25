"use client"
import { useEffect, useRef, type MutableRefObject } from "react"
import type { Dial } from "./motor"
import type { Handy } from "./pastimes"
import { garage, type Ride, type Way } from "./rides"
import { lookNames, type Look } from "./rig"

// What is on the screen while somebody is on something in free roam: the speed,
// the boost, how a wheelie is going, and a key under each thumb.
type Key = { k: string; name: string; big?: boolean }
export const thumbs: Record<Way, Key[]> = {
  car: [
    { k: "go", name: "Go", big: true },
    { k: "s", name: "Brake" },
    { k: "shift", name: "Boost" },
    { k: " ", name: "Drift" },
  ],
  bike: [
    { k: "go", name: "Go", big: true },
    { k: "s", name: "Brake" },
    { k: "shift", name: "Boost" },
    { k: " ", name: "Lean" },
  ],
  hull: [
    { k: "go", name: "Go", big: true },
    { k: "s", name: "Slow" },
    { k: "shift", name: "Boost" },
    { k: " ", name: "Flip" },
  ],
  paddle: [
    { k: "go", name: "Paddle", big: true },
    { k: "s", name: "Back" },
  ],
  sail: [
    { k: "shift", name: "Lean out", big: true },
    { k: "s", name: "Slow" },
  ],
  jets: [
    { k: " ", name: "Up", big: true },
    { k: "c", name: "Down" },
    { k: "shift", name: "Flip" },
  ],
  plane: [
    { k: "shift", name: "Faster", big: true },
    { k: "c", name: "Slower" },
  ],
  lift: [
    { k: " ", name: "Up", big: true },
    { k: "c", name: "Down" },
    { k: "shift", name: "Dash" },
  ],
}
const swimKeys: Key[] = [
  { k: "go", name: "Swim", big: true },
  { k: "s", name: "Back" },
  { k: "shift", name: "Sprint" },
  { k: " ", name: "Leap" },
]
// How each one is worked, with keys and with thumbs.
export const lessons: Record<Way, [string, string]> = {
  car: [
    "WASD to drive, Space to drift, Shift to boost.",
    "Left thumb steers. Hold Drift in a corner to earn boost.",
  ],
  bike: [
    "WASD to ride, Shift to boost. Hold Space with the gas on to lift the front wheel, then ease off to balance it. Space with the brake on lifts the back. In the air, Space flips.",
    "Left thumb steers. Hold Lean, or pull the pad down, with Go to lift the front wheel, then ease off to balance it. Lean with Brake lifts the back.",
  ],
  hull: [
    "W to go, A and D to steer, Shift to boost. In the air, Space flips.",
    "Left thumb steers. In the air, Flip flips.",
  ],
  paddle: [
    "Hold W to paddle, A and D to turn.",
    "Left thumb turns. Hold Paddle.",
  ],
  sail: [
    "A and D to steer. Point away from the wind to go faster. Shift leans out, S slows down.",
    "Left thumb steers. Point away from the wind to go faster.",
  ],
  jets: [
    "Space goes up, C goes down, WASD to move. Shift does a backflip once you are high enough.",
    "Hold Up to rise. Left thumb moves. Flip once you are high enough.",
  ],
  plane: [
    "Hold Shift for power, C for less. W climbs, S dives, A and D bank.",
    "Hold Faster until it lifts, then the left thumb flies it.",
  ],
  lift: [
    "Space goes up, C goes down, WASD to move, Shift for a dash.",
    "Hold Up to rise. Left thumb moves.",
  ],
}
// Which gear it is in, and how hard it is spinning.
export const Cog = () => (
  <span className="cog" hidden>
    <b />
    <i>
      <i />
    </i>
  </span>
)
export function turnCog(dash: Element | null, d: Dial) {
  const el = dash?.querySelector<HTMLElement>(".cog")
  if (!el) return
  el.hidden = !d.gear
  const [b, i] = Array.from(el.children) as HTMLElement[],
    say = d.gear < 0 ? "R" : String(d.gear)
  if (b.textContent !== say) b.textContent = say
  const k = Math.round(d.rev * 20) / 20 + " 1",
    bar = i.firstElementChild as HTMLElement
  if (bar.style.scale !== k) bar.style.scale = k
  const hot = String(d.rev > 0.88),
    lit = String(d.charge)
  if (el.dataset.hot !== hot) el.dataset.hot = hot
  const tank = dash!.querySelector<HTMLElement>(".tank")
  if (tank && tank.dataset.charge !== lit) tank.dataset.charge = lit
}
export default function RideHud({
  ride,
  look,
  gauge,
  held,
  act,
}: {
  ride: Ride
  look: Look
  // Filled in with something to call every frame.
  gauge: MutableRefObject<(d: Dial) => void>
  // Keys that are down, which the buttons press too.
  held: Set<string>
  act: {
    off: () => void
    swap: () => void
    view: () => void
    honk: () => void
    handy: (what: Handy) => void
  }
}) {
  const mph = useRef<HTMLSpanElement>(null),
    tank = useRef<HTMLElement>(null),
    high = useRef<HTMLSpanElement>(null),
    trick = useRef<HTMLDivElement>(null),
    what = useRef<HTMLElement>(null),
    worth = useRef<HTMLSpanElement>(null),
    level = useRef<HTMLElement>(null),
    pin = useRef<HTMLElement>(null),
    { kind, name } = garage[ride]
  useEffect(() => {
    const put = (el: HTMLElement | null, text: string) => {
      if (el && el.textContent !== text) el.textContent = text
    }
    let full = -1
    gauge.current = (d) => {
      put(mph.current, d.mph + " mph")
      turnCog(mph.current?.parentElement ?? null, d)
      const t = Math.round(d.tank * 50)
      if (tank.current && t !== full)
        tank.current.style.scale = (full = t) / 50 + " 1"
      if (high.current) {
        high.current.hidden = d.high < 0
        if (d.high >= 0) put(high.current, Math.round(d.high) + " m up")
      }
      const on = !!d.trick
      if (trick.current && trick.current.hidden === on)
        trick.current.hidden = !on
      if (on) {
        put(what.current, d.trick)
        put(
          worth.current,
          d.points.toLocaleString("en-US") +
            (d.times > 1 ? " x" + d.times : ""),
        )
      }
      const up = d.tilt < 2
      if (level.current && level.current.hidden === up)
        level.current.hidden = !up
      if (up && pin.current) {
        pin.current.style.left =
          Math.max(0, Math.min(100, 50 + d.tilt * 50)) + "%"
        pin.current.dataset.good = String(Math.abs(d.tilt) < 0.34)
      }
    }
    return () => {
      gauge.current = () => {}
    }
  }, [gauge, kind])
  // A thumb can slide from one key to the next without letting go.
  const pad = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = pad.current
    if (!el) return
    const on = new Map<number, HTMLElement>()
    const press = (id: number, to: HTMLElement | null) => {
      const was = on.get(id)
      if (was === to) return
      if (was) {
        on.delete(id)
        if (!Array.from(on.values()).includes(was)) {
          delete was.dataset.on
          held.delete(was.dataset.ride!)
        }
      }
      if (!to) return
      on.set(id, to)
      to.dataset.on = "true"
      held.add(to.dataset.ride!)
    }
    const feel = (e: PointerEvent) => {
      if (e.type === "pointerdown") {
        const key = (e.target as HTMLElement).closest<HTMLElement>(
          "[data-ride]",
        )
        if (!key) return
        e.preventDefault()
        if (key.hasPointerCapture?.(e.pointerId))
          key.releasePointerCapture(e.pointerId)
        return press(e.pointerId, key)
      }
      if (!on.has(e.pointerId)) return
      if (e.type !== "pointermove") return press(e.pointerId, null)
      const under = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>("[data-ride]")
      if (under) press(e.pointerId, under)
    }
    const drop = () => Array.from(on.keys()).forEach((id) => press(id, null)),
      kinds = ["pointerdown", "pointermove", "pointerup", "pointercancel"]
    kinds.forEach((k) => document.addEventListener(k, feel as EventListener))
    addEventListener("blur", drop)
    return () => {
      drop()
      removeEventListener("blur", drop)
      kinds.forEach((k) =>
        document.removeEventListener(k, feel as EventListener),
      )
    }
  }, [held, kind])
  return (
    <>
      <div className="rideDash" aria-hidden>
        <b>{name}</b>
        <span ref={mph}>0 mph</span>
        <span ref={high} hidden />
        <Cog />
        {(kind !== "paddle" || ride === "swim") && kind !== "sail" && (
          <span className="tank">
            <i ref={tank} />
          </span>
        )}
      </div>
      <div className="rideTrick" ref={trick} hidden aria-hidden>
        <b ref={what} />
        <span ref={worth} />
        <i className="rideLevel" ref={level} hidden>
          <i ref={pin} />
        </i>
      </div>
      <div className="rideActs" role="group" aria-label={name}>
        <button onClick={act.off}>
          <kbd>F</kbd> Get off
        </button>
        <button onClick={act.swap}>
          <kbd>B</kbd> Swap
        </button>
        <button onClick={act.view} aria-label={"View: " + lookNames[look]}>
          <kbd>V</kbd> <span className="forKeys">{lookNames[look]}</span>
          <span className="forThumbs">View</span>
        </button>
        {kind !== "paddle" && (
          <button onClick={act.honk}>
            <kbd>H</kbd> Horn
          </button>
        )}
        {garage[ride].wet && (
          <button onClick={() => act.handy("plunge")}>
            <kbd>X</kbd> Dive
          </button>
        )}
        {garage[ride].wet && ride !== "swim" && (
          <button onClick={() => act.handy("cast")}>
            <kbd>T</kbd> Fish
          </button>
        )}
      </div>
      <div className="thumbKeys right rideThumbs" ref={pad} aria-hidden>
        {(ride === "swim" ? swimKeys : thumbs[kind]).map(({ k, name, big }) => (
          <span key={k} data-ride={k} data-big={big || undefined}>
            {name}
          </span>
        ))}
      </div>
    </>
  )
}
