import type { Engine } from "./engine"
import type { Ear, SoundName } from "./sound"

export type Track = (
  engine: Engine | null,
  leg: string,
  p: number,
  opening: [number, number],
) => void
// Whether the city is up, or the page is being read as plain sections.
export const riding = () => {
  const { motion, flight } = document.documentElement.dataset
  return motion === "on" && flight !== "off"
}
// Shared by the hero controls and the canvas behind the whole page.
export const flight = {
  night: false,
  wake: () => {},
  // Told where the camera is while the sound is on, or null with no city up.
  hear: null as null | ((ear: Ear | null) => void),
  // Plays a named sound, if the sound is on.
  sfx: (() => false) as (name: SoundName) => boolean,
  // Told after every frame what is on screen, for the easter eggs and boards.
  tracks: new Set<Track>(),
  // Loads the city, if it hasn't been yet.
  ready: async () => {},
  // The scroll position that parks the camera in front of a board.
  where: (() => 0) as (id: string) => number,
}
