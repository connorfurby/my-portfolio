import type { Engine } from "./engine"
import { views } from "./places"

// Something that hangs in the city by one of the signs along a ride, and only
// shows while that sign is up.
export type Pin = {
  leg?: "work" | "skills"
  sign?: string
  // East, up and south in metres. Heights start at the ground there, or at the
  // lake with `flat`. Left out, it sits on whatever the camera is watching.
  at?: [number, number, number]
  flat?: boolean
  // Moves it up or down from what the camera is watching.
  high?: number
  // How far away it can be and still be seen.
  reach?: number
  // How much sooner than its sign it shows, for things seen from far away.
  early?: number
}
const spots = new WeakMap<Pin, { index: number; at: readonly number[] }>()
function place(pin: Pin) {
  let spot = spots.get(pin)
  if (!spot) {
    const index = views[pin.leg!].findIndex((v) => v.name === pin.sign),
      v = views[pin.leg!][index]
    spot = {
      index,
      at: pin.at ?? [v.at[0], pin.high ?? v.high, v.at[1]],
    }
    spots.set(pin, spot)
  }
  return spot
}
// Where it falls on the screen, as shares of it, or null while it is hidden.
export function pinned(
  pin: Pin,
  engine: Engine | null,
  leg: string,
  p: number,
  opening: [number, number],
): [number, number] | null {
  if (!engine || pin.leg !== leg || engine.reading(leg, p)) return null
  const { index, at } = place(pin)
  if (!engine.around(leg, index, p, 0.8, pin.early ?? 0.2)) return null
  const [x, y, far] = engine.spot(at[0], at[1], at[2], pin.flat)
  return far > 0.4 &&
    far < (pin.reach ?? 240) &&
    x > 0.06 &&
    x < 0.94 &&
    y > 0.1 &&
    y < 0.8 &&
    y > opening[0] &&
    y < opening[1]
    ? [x, y]
    : null
}
export const hang = (el: HTMLElement, at: [number, number] | null) => {
  if (el.hidden === !!at) el.hidden = !at
  if (at)
    el.style.translate =
      (at[0] * 100).toFixed(2) + "vw " + (at[1] * 100).toFixed(2) + "lvh"
}
