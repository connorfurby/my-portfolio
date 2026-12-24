import { MAP } from "./extent"
import { fetchPlans } from "./plans"

// When each building went up. The well-known ones are looked up. The rest are
// guesses from where they stand and how tall they are, and the page says so.
export type Dated = {
  name: string
  at: [number, number]
  year: number
  reach?: number
}
export const dated: Dated[] = [
  { name: "North Hall", at: [-1526, -112], year: 1851 },
  { name: "South Hall", at: [-1547, -12], year: 1855 },
  { name: "Bascom Hall", at: [-1626, -70], year: 1857, reach: 45 },
  { name: "Washburn Observatory", at: [-1997, -164], year: 1881 },
  { name: "Science Hall", at: [-1378, -130], year: 1887, reach: 30 },
  { name: "The Red Gym", at: [-1165, -165], year: 1894, reach: 32 },
  { name: "The Historical Society", at: [-1290, -70], year: 1900, reach: 40 },
  { name: "The Capitol", at: [0, 0], year: 1917, reach: 70 },
  { name: "Camp Randall Stadium", at: [-2322, 521], year: 1917, reach: 110 },
  { name: "The Orpheum", at: [-385, -30], year: 1927, reach: 22 },
  { name: "Memorial Union", at: [-1275, -240], year: 1928, reach: 60 },
  { name: "Luther Memorial", at: [-1558, 205], year: 1923, reach: 28 },
  { name: "Carillon Tower", at: [-1663, -116], year: 1936, reach: 12 },
  { name: "Kronshage", at: [-2560, -385], year: 1939, reach: 90 },
  { name: "Memorial Library", at: [-1130, -80], year: 1953, reach: 45 },
  { name: "Van Hise Hall", at: [-1832, -112], year: 1967 },
  { name: "The Humanities Building", at: [-1294, 61], year: 1969, reach: 70 },
  { name: "Grainger Hall", at: [-1410, 225], year: 1993, reach: 55 },
  { name: "Overture Center", at: [-420, 30], year: 2004, reach: 45 },
  { name: "Union South", at: [-1940, 318], year: 2011, reach: 50 },
  { name: "The Bakke", at: [-2950, -290], year: 2023, reach: 80 },
  { name: "Morgridge Hall", at: [-1843, 213], year: 2025, reach: 50 },
]
export const events: [number, string][] = [
  [
    1848,
    "Wisconsin becomes a state and founds a university. Next year it holds its first class: 17 students.",
  ],
  [1851, "North Hall opens. For four years it is the whole campus."],
  [1857, "Bascom Hall goes up at the top of the hill, dome and all."],
  [1870, "State Street fills in between the university and the Capitol."],
  [1881, "Washburn Observatory opens its dome over the lake."],
  [1887, "Science Hall is rebuilt in stone, brick and steel after a fire."],
  [1894, "The Red Gym goes up, looking like a castle on purpose."],
  [1904, "The Capitol catches fire. Building the next one takes until 1917."],
  [1909, "Lincoln takes his seat in front of Bascom Hall."],
  [1916, "The dome of Bascom Hall burns, and never comes back."],
  [1917, "The new Capitol is finished, and Camp Randall hosts its first game."],
  [1928, "Memorial Union opens. The Terrace has not been quiet since."],
  [1936, "The Carillon starts playing from the hill."],
  [1953, "Memorial Library opens at the end of State Street."],
  [
    1979,
    "Lady Liberty is found up to her nose in Lake Mendota. Pink flamingos cover Bascom Hill.",
  ],
  [1998, "Jump Around plays before a fourth quarter for the first time."],
  [2004, "The Overture Center opens a block from the Capitol."],
  [2011, "The new Union South opens."],
  [2023, "The Bakke opens by the lake."],
  [2025, "Morgridge Hall opens for computer science. I start my first year."],
]
export const FIRST = 1848,
  LAST = 2026
const guess = (x: number, z: number, tall: number, big: number, i: number) => {
  const luck = ((i * 0.61803) % 1) - 0.5,
    town = Math.hypot(x, z),
    school = x < -1150
  // Anything tall came late, and big flat roofs came later still.
  if (tall > 34) return 1974 + luck * 40
  if (tall > 22) return (school ? 1966 : 1962) + luck * 56
  if (big > 2600) return 1964 + luck * 60
  const out = school ? Math.hypot(x + 1500, z + 60) * 0.9 : town * 0.62
  return Math.min(1998, 1866 + out / 24 + luck * 44)
}
const { floor, min, max, hypot } = Math
// Two metres a pixel: when, how high its ground is, and whether there is a
// building there at all.
export async function yearSheet(height: (x: number, z: number) => number) {
  const plans = await fetchPlans(),
    W = MAP.w / 2,
    H = MAP.d / 2,
    sheet = document.createElement("canvas"),
    all: { year: number; name?: string }[] = []
  sheet.width = W
  sheet.height = H
  const c = sheet.getContext("2d")!,
    img = c.createImageData(W, H),
    px = img.data
  for (let k = 3; k < px.length; k += 4) px[k] = 255
  const seen = new Set<string>()
  // How far past its outline a building may reach, for porches and wings.
  const paint = (
    p: [number, number][],
    year: number,
    low: number,
    past = 3.2,
  ) => {
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9
    p.forEach(([x, z]) => {
      x0 = min(x0, x)
      x1 = max(x1, x)
      z0 = min(z0, z)
      z1 = max(z1, z)
    })
    for (
      let j = max(0, floor((z0 - past - 1 - MAP.z0) / 2));
      j <= min(H - 1, (z1 + past + 1 - MAP.z0) / 2);
      j++
    )
      for (
        let i = max(0, floor((x0 - past - 1 - MAP.x0) / 2));
        i <= min(W - 1, (x1 + past + 1 - MAP.x0) / 2);
        i++
      ) {
        const x = MAP.x0 + i * 2 + 1,
          z = MAP.z0 + j * 2 + 1
        let is = false,
          near = 1e9
        for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
          const [u, v] = p[a],
            [s, t] = p[b]
          if (v > z !== t > z && x < ((s - u) * (z - v)) / (t - v) + u) is = !is
          const dx = s - u,
            dz = t - v,
            k = max(
              0,
              min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)),
            )
          near = min(near, hypot(u + dx * k - x, v + dz * k - z))
        }
        const at = (j * W + i) * 4
        if (!is && (near > past || px[at + 2])) continue
        px[at] = year - 1840
        px[at + 1] = max(0, min(255, low * 4))
        px[at + 2] = 255
      }
  }
  type Lot = { p: [number, number][]; year: number; low: number }
  const well: Lot[] = [],
    rest: Lot[] = []
  plans.forEach(({ p, tall }, i) => {
    let x = 0,
      z = 0,
      area = 0
    p.forEach(([u, v], k) => {
      x += u / p.length
      z += v / p.length
      const [s, t] = p[(k + 1) % p.length]
      area += (u * t - s * v) / 2
    })
    const known = dated.find(
        (d) => hypot(d.at[0] - x, d.at[1] - z) < (d.reach ?? 26),
      ),
      year = Math.round(
        known?.year ?? max(1853, guess(x, z, tall, Math.abs(area), i)),
      ),
      low = min(...p.map(([u, v]) => height(u, v)))
    if (known) {
      seen.add(known.name)
      well.push({ p, year, low })
    } else {
      paint(p, year, low)
      rest.push({ p, year, low })
    }
    all.push({ year, name: known?.name })
  })
  // The landmarks go on last, so a neighbour can't date them.
  dated.forEach((d) => {
    if (seen.has(d.name)) return
    const r = (d.reach ?? 24) * 0.7,
      [x, z] = d.at
    well.push({
      p: [
        [x - r, z - r],
        [x + r, z - r],
        [x + r, z + r],
        [x - r, z + r],
      ],
      year: d.year,
      low: height(x, z),
    })
    all.push({ year: d.year, name: d.name })
  })
  well.forEach((w) => paint(w.p, w.year, w.low))
  // Then whatever sticks out further goes with the nearest thing standing.
  well.concat(rest).forEach((w) => paint(w.p, w.year, w.low, 11))
  c.putImageData(img, 0, 0)
  return { sheet, count: (y: number) => all.filter((b) => b.year <= y).length }
}
