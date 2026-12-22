// What the camera turns to look at on each long take, in order, with the sign
// that comes up as it does. Spots are metres from the Capitol, x east and z
// south. `high` is how far above the ground there to aim. The camera watches
// from `from` metres short of the closest point on its line until `until`
// metres short of it, and takes `hold` screens of scrolling to do so.
export type View = {
  name: string
  note: string
  at: [x: number, z: number]
  high: number
  from: number
  until: number
  hold: number
  // Metres the line shifts aside to give the subject room. South is positive.
  aside?: number
}
const view = (
  name: string,
  note: string,
  at: [number, number],
  high: number,
  from: number,
  until: number,
  hold: number,
  aside = 0,
): View => ({ name, note, at, high, from, until, hold, aside })
export const views: Record<string, View[]> = {
  work: [
    view(
      "Orpheum Theatre",
      "On State Street since 1927",
      [-376, -17],
      13,
      96,
      24,
      1.1,
      2.6,
    ),
    view(
      "Overture Center",
      "Concerts, Broadway and a free gallery",
      [-410, 2],
      14,
      54,
      30,
      1,
      -3,
    ),
    view(
      "300 State",
      "Ragstock, Soap Opera and friends",
      [-576, -2],
      5,
      62,
      14,
      1.1,
      -2.6,
    ),
    view(
      "Flock to State",
      "The painted, bus-free blocks",
      [-712, -15],
      0,
      106,
      62,
      0.7,
    ),
    view(
      "Peace Park",
      "Lisa Link Peace Park",
      [-690, -33],
      3,
      42,
      16,
      0.8,
      2.6,
    ),
    view(
      "500 State",
      "Student towers over the shops",
      [-884, -4],
      13,
      124,
      62,
      1,
    ),
    view(
      "State Street Brats",
      "Red brick and a beer garden",
      [-965, -11],
      5,
      58,
      14,
      1.1,
      -2.6,
    ),
    view(
      "Library Mall",
      "Bascom Hall straight ahead",
      [-1262, -62],
      8,
      178,
      118,
      0.9,
    ),
    view(
      "East Campus Mall",
      "Toward the museums' gallery bridge",
      [-1208.5, 103],
      12,
      112,
      34,
      1.2,
    ),
    view(
      "Grainger Hall",
      "Wisconsin School of Business",
      [-1386, 178],
      9,
      124,
      46,
      1,
    ),
    view(
      "Luther Memorial",
      "Across from Lathrop Hall",
      [-1558, 192],
      15,
      112,
      48,
      0.9,
    ),
    view(
      "Morgridge Hall",
      "Home of computer science",
      [-1834, 172],
      13,
      132,
      50,
      1.9,
    ),
    view("Union South", "Under the sunburst", [-1999, 300], 7, 100, 24, 1.5),
    view(
      "Memorial Arch",
      "The band plays everyone in",
      [-2052, 398],
      6,
      108,
      16,
      1.8,
    ),
    view("Camp Randall", "Night game", [-2300, 428], 20, 170, 60, 0.8),
    view(
      "Fourth quarter",
      "Time for one more play",
      [-2317, 590],
      3,
      104,
      100,
      0.1,
    ),
  ],
  skills: [
    view(
      "Memorial Union",
      "Sunburst chairs and live music",
      [-1262, -226],
      5,
      116,
      22,
      1.5,
    ),
    view(
      "Science Hall",
      "Red brick at the foot of the hill",
      [-1368, -184],
      13,
      50,
      17,
      1.2,
    ),
    view("Bascom Hill", "The climb to class", [-1626, -70], 9, 226, 74, 1.6),
    view("Bascom Hall", "Abe Lincoln out front", [-1616, -70], 8, 60, 14, 1.1),
    view(
      "Carillon Tower",
      "56 bells above the lake",
      [-1663, -116],
      16,
      62,
      21,
      1.2,
    ),
    view(
      "Observatory Drive",
      "Along the ridge over Lake Mendota",
      [-1975, -172],
      8,
      215,
      150,
      0.7,
    ),
    view(
      "Washburn Observatory",
      "Looking up since 1881",
      [-1997, -164],
      11,
      110,
      -200,
      1.6,
    ),
  ],
}
// How many screens of scrolling each take lasts.
export const screens: Record<string, number> = { work: 27, skills: 13 }
