// The parts of the portfolio that stand in the city. Each one is a flat panel
// with a place on the map. The camera stops square in front of it, and
// Boards.tsx lays a real, clickable page over it, corner to corner. frames.ts
// builds whatever holds it up.
import { inRoom, homeEye, floors } from "./dorm"
import { floorAt, LIFT } from "./ground"
import { stateLine } from "./mall"
import { FLOOR, room } from "./morgridge"
import { SLOPE } from "./avenue"
import { inside } from "./bakke"
import { stops, type Stop } from "./stops"
export { ASPECT, TALL } from "./stops"
const { cos, sin, hypot } = Math
type P2 = [number, number]

export type Board = Stop & {
  // Middle of the panel: x east, y up from the lake, z south.
  at: [number, number, number]
  // The way it faces, along the ground.
  face: P2
  // How wide it is, in metres. Every panel is eight wide by five tall
  // on a wide screen.
  wide: number
  // Where the camera stops, how high, and through what lens.
  stand: P2
  eye: number
  lens: number
  // Screens of scrolling on the way in, and stopped in front of it.
  lead: number
  stay: number
  // Points of the line spent on the way in, stopped, and on the way out.
  from: number
  still: number
  out: number
  // Metres the line steps aside. South is positive.
  aside?: number
  // On an upright screen: how wide the panel is, five wide by eight tall, how
  // high its middle sits, and how far back the camera stands. The lens is worked
  // out from the screen, so the whole panel always fits between the buttons.
  tall: { wide: number; y: number; back: number }
}
const stop = (id: string) => stops.find((s) => s.id === id)!
const toward = (a: P2, b: P2): P2 => {
  const l = hypot(b[0] - a[0], b[1] - a[1])
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
}
// 237 Langdon: across the front and out from it.
export const at237 = (u: number, v: number): P2 => [
  -773.4 + u * cos(2.4) - v * sin(2.4),
  -119.2 + u * sin(2.4) + v * cos(2.4),
]
// The marquee over the Orpheum's doors, in the theater's own metres.
export const MARQUEE = { deep: 2.7, low: 3.7, tall: 5.2 }
const orpheum = -378,
  curb = floorAt(orpheum, -17) + 0.3,
  park = floorAt(-690, -24),
  // Behind the decks on the lawn at 237.
  stage = at237(13, 2.1),
  hall: P2 = [-1561, -62.5],
  crossing: P2 = [-1550, -73],
  tv = inRoom(-2543.87, -354.83),
  desk = inRoom(-2538.87, -354.8),
  // Moored off Langdon Street, with the dome over its shoulder.
  dock: P2 = [-700, -820],
  raft: P2 = [-688.6, -816.2]
export const boards: Board[] = [
  {
    ...stop("internships"),
    at: [
      orpheum,
      curb + (MARQUEE.low + MARQUEE.tall / 2) * LIFT,
      stateLine(orpheum) - 9.6 + MARQUEE.deep + 0.14,
    ],
    face: [0, 1],
    wide: 10,
    stand: [orpheum, stateLine(orpheum) + 3],
    eye: curb + 7.7,
    lens: 55,
    tall: { wide: 5.4, y: curb + 8.5, back: 10 },
    lead: 1.1,
    stay: 3.2,
    from: 24,
    still: 1,
    out: 20,
    aside: 3,
  },
  {
    ...stop("jobs"),
    at: [-690, park + 6.4, -24.6],
    face: [0, 1],
    wide: 10,
    stand: [-690, stateLine(-690)],
    eye: park + 6.6,
    lens: 43,
    tall: { wide: 6, y: park + 6.9, back: 11 },
    lead: 1.1,
    stay: 3.2,
    from: 26,
    still: 1,
    out: 24,
  },
  {
    ...stop("projects"),
    at: [room(0.42, 43.5)[0], FLOOR + 3.8, room(0.42, 43.5)[1]],
    face: [cos(SLOPE), sin(SLOPE)],
    wide: 9.8,
    stand: room(8.9, 43.5),
    eye: FLOOR + 3.7,
    lens: 51,
    tall: { wide: 5, y: FLOOR + 4.5, back: 8.4 },
    lead: 1.2,
    stay: 4.1,
    from: 14,
    still: 1,
    out: 9,
  },
  {
    ...stop("honors"),
    at: [-2277, floorAt(-2322, 521) + 25.2 * LIFT, 620.6],
    face: [-0.4259, -0.9048],
    wide: 23.3,
    stand: [-2295.8, 580.7],
    eye: floorAt(-2322, 521) + 27.5,
    lens: 25,
    tall: { wide: 8.6, y: floorAt(-2322, 521) + 25.2 * LIFT, back: 40 },
    lead: 1.6,
    stay: 3.1,
    from: 42,
    still: 1,
    out: 20,
  },
  {
    ...stop("leadership"),
    at: [stage[0], floorAt(...stage) + 0.3 + 6.3 * LIFT, stage[1]],
    face: [-sin(2.4), cos(2.4)],
    wide: 10.4,
    stand: at237(13, 22),
    eye: floorAt(...stage) + 8.4,
    lens: 30,
    tall: { wide: 6.4, y: floorAt(...stage) + 8.2, back: 16 },
    lead: 1.1,
    stay: 3.1,
    from: 20,
    still: 1,
    out: 16,
  },
  {
    ...stop("education"),
    at: [hall[0], floorAt(...hall) + 6.6, hall[1]],
    face: toward(hall, crossing),
    wide: 11.6,
    stand: crossing,
    eye: floorAt(...hall) + 7,
    lens: 39,
    tall: { wide: 6.2, y: floorAt(...hall) + 7.2, back: 13.5 },
    lead: 1.2,
    stay: 3.2,
    from: 40,
    still: 1,
    out: 16,
  },
  {
    ...stop("about"),
    at: [tv[0], homeEye(floors[1] + 1.5), tv[1]],
    face: [-1, 0],
    wide: 1.36,
    stand: inRoom(-2542.83, -354.83),
    eye: homeEye(floors[1] + 1.52),
    lens: 58,
    tall: { wide: 0.74, y: homeEye(floors[1] + 1.63), back: 1.4 },
    lead: 1.7,
    stay: 3.5,
    from: 9,
    still: 1,
    out: 4,
  },
  {
    ...stop("tools"),
    at: [desk[0], homeEye(floors[1] + 1.2), desk[1]],
    face: [1, 0],
    wide: 1.5,
    stand: inRoom(-2539.95, -354.8),
    eye: homeEye(floors[1] + 1.24),
    lens: 58,
    tall: { wide: 0.6, y: homeEye(floors[1] + 1.22), back: 1.1 },
    lead: 1.6,
    stay: 3.1,
    from: 9,
    still: 1,
    out: 4,
  },
  {
    ...stop("skills"),
    at: [-2992, inside(2) + 6.2, -294.6],
    face: [0, 1],
    wide: 11.4,
    stand: [-2992, -284.6],
    eye: inside(2) + 5.6,
    lens: 53,
    tall: { wide: 6, y: inside(2) + 6, back: 10 },
    lead: 1.2,
    stay: 3.5,
    from: 14,
    still: 1,
    out: 14,
  },
  {
    ...stop("contact"),
    at: [raft[0], 7.4, raft[1]],
    face: toward(raft, dock),
    wide: 10,
    stand: dock,
    eye: 7.5,
    lens: 41,
    tall: { wide: 6, y: 7.6, back: 11.5 },
    lead: 1.6,
    stay: 3.9,
    from: 90,
    still: 1,
    out: 60,
  },
]
