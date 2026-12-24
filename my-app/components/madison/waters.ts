// Where on the lake everything happens, for the games that use it and for the
// map that shows it.
type P2 = [number, number]
// The jet ski's two laps.
export const LAPS: Record<string, P2[]> = {
  run: [
    [-1300, -440],
    [-1150, -520],
    [-1010, -470],
    [-890, -560],
    [-960, -690],
    [-830, -770],
    [-920, -900],
    [-1090, -850],
    [-1230, -930],
    [-1400, -850],
    [-1350, -710],
    [-1510, -640],
    [-1480, -520],
    [-1330, -480],
  ],
  far: [
    [-1300, -440],
    [-1480, -520],
    [-1700, -500],
    [-1930, -590],
    [-2160, -520],
    [-2400, -600],
    [-2560, -720],
    [-2380, -860],
    [-2120, -800],
    [-1900, -900],
    [-1660, -800],
    [-1430, -860],
    [-1200, -720],
    [-1180, -540],
  ],
}
// A long lazy loop between the Terrace and Picnic Point.
export const LOOP: P2[] = [
  [-1180, -560],
  [-1420, -600],
  [-1680, -640],
  [-1840, -740],
  [-1700, -850],
  [-1420, -880],
  [-1160, -820],
  [-1040, -690],
]
const oval = (x: number, z: number, a: number, b = a, n = 20): P2[] =>
  Array.from({ length: n }, (_, i) => [
    x + Math.cos((i / n) * Math.PI * 2) * a,
    z + Math.sin((i / n) * Math.PI * 2) * b,
  ])
export type Zone = { name: string; ink: string; line: P2[]; at: P2 }
export const zones: Zone[] = [
  { name: "Buoy run", ink: "#ffd04a", line: LAPS.run, at: [-1120, -520] },
  { name: "The long way", ink: "#ff9a5a", line: LAPS.far, at: [-2120, -800] },
  {
    name: "Wakeboard and ski",
    ink: "#ff8a9c",
    line: oval(-1230, -760, 305, 75),
    at: [-1230, -836],
  },
  { name: "Wakesurfing", ink: "#7ee0ff", line: LOOP, at: [-1650, -640] },
  {
    name: "Dive site",
    ink: "#b8a0ff",
    line: oval(-1760, -420, 46),
    at: [-1760, -466],
  },
  {
    name: "Fishing",
    ink: "#b8e986",
    line: oval(-1560, -385, 34),
    at: [-1560, -419],
  },
]
