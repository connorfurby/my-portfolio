import type { Engine, Free } from "./engine"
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
  // What Explore has open: a mode, or a mode and what it was given, or "".
  mode: "",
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
  // The scroll position for any point of any ride, and which point this is.
  whereAt: (() => 0) as (leg: string, p: number) => number,
  spot: { leg: "home", p: 0 },
  // Set while somebody is walking around by themselves. The page holds still
  // and the camera goes where this says.
  free: null as Free | null,
  // Where the camera stands on the map, and a point ahead of it.
  eye: (() => null) as () => [number, number, number, number, number] | null,
  // A clean picture of whatever is on screen, at any size.
  snap: (() => null) as (w: number, h: number) => HTMLCanvasElement | null,
  // The live picture, and things to run right after each frame of it, which is
  // the only time it can be copied.
  canvas: (() => null) as () => HTMLCanvasElement | null,
  after: new Set<() => void>(),
}
