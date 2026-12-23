// Where the free walk can start. scripts/walk makes sure each one has a floor.

import { stateLine } from "./mall"
import { room as inHall } from "./morgridge"
import { at237, boards } from "./spots"
const den = boards.find((b) => b.id === "about")!
export type Place = {
  name: string
  at: [number, number]
  see: [number, number]
  y?: number
}
export const places: Place[] = [
  { name: "The Capitol", at: [-150, -14], see: [0, 0] },
  { name: "State Street", at: [-452, stateLine(-452)], see: [-378, -24] },
  { name: "Sigma Phi Epsilon", at: at237(5, 21), see: at237(0, 0) },
  { name: "Library Mall", at: [-1206, -42], see: [-1262, -66] },
  { name: "The Terrace", at: [-1248, -238], see: [-1275, -330] },
  { name: "Bascom Hill", at: [-1400, -70], see: [-1600, -70] },
  { name: "Morgridge Hall", at: inHall(20, 43), see: inHall(0, 43.5) },
  { name: "Union South", at: [-1899, 312], see: [-1962, 278] },
  { name: "Camp Randall", at: [-2322, 480], see: [-2322, 620] },
  { name: "The Observatory", at: [-1955, -132], see: [-1997, -164] },
  { name: "Kronshage", at: [-2530, -372], see: [-2544, -366] },
  {
    name: "My old room, 201",
    at: den.stand,
    see: [den.at[0], den.at[2]],
    y: den.at[1] - 1,
  },
  { name: "The Bakke", at: [-2950, -240], see: [-2985, -255] },
]
