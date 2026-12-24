import type { Room } from "./rooms"

// Two rooms that are built out of what somebody has found and bought. They fill
// this in when a walk begins, so a list of doors doesn't have to know how.
export const annex: Record<"cabinet" | "den", (() => Room) | null> = {
  cabinet: null,
  den: null,
}
