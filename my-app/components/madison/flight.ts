import type { Engine } from "./engine"
import type { Ear, SoundName } from "./sound"

// Shared by the hero controls and the canvas behind the whole page.
export const flight = {
  night: false,
  wake: () => {},
  // Told where the camera is while the sound is on, or null with no city up.
  hear: null as null | ((ear: Ear | null) => void),
  // Plays a named sound, if the sound is on.
  sfx: (() => false) as (name: SoundName) => boolean,
  // Told after every frame what is on screen, for the easter eggs.
  track: null as
    | null
    | ((
        engine: Engine | null,
        leg: string,
        p: number,
        opening: [number, number],
      ) => void),
}
