// The sky over Bascom Hill, worked out from the clock: where the sun, the moon,
// four planets and the bright stars stand right now. Good to about a quarter of
// a degree, which is half the width of the moon.
const { sin, cos, tan, asin, atan2, PI, floor, hypot } = Math,
  R = PI / 180
export const HERE = { lat: 43.0766, lon: -89.4085 }
type Eq = [ra: number, dec: number]
const days = (t: number) => t / 86_400_000 - 10957.5
const turn = (a: number) => ((a % 360) + 360) % 360
const tilt = (d: number) => (23.439 - 0.0000004 * d) * R
const flat = (lon: number, lat: number, d: number): Eq => {
  const e = tilt(d)
  return [
    atan2(sin(lon) * cos(e) - tan(lat) * sin(e), cos(lon)),
    asin(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(lon)),
  ]
}
const sunAt = (d: number) => {
  const g = turn(357.529 + 0.98560028 * d) * R
  return turn(280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g)) * R
}
function moonAt(d: number): { lon: number; lat: number; eq: Eq } {
  const L = 218.316 + 13.176396 * d,
    M = turn(134.963 + 13.064993 * d) * R,
    F = turn(93.272 + 13.22935 * d) * R,
    D = turn(297.85 + 12.190749 * d) * R,
    S = turn(357.529 + 0.98560028 * d) * R,
    lon =
      turn(
        L +
          6.289 * sin(M) +
          1.274 * sin(2 * D - M) +
          0.658 * sin(2 * D) +
          0.214 * sin(2 * M) -
          0.186 * sin(S) -
          0.114 * sin(2 * F),
      ) * R,
    lat = (5.128 * sin(F) + 0.281 * sin(M + F) + 0.278 * sin(M - F)) * R
  return { lon, lat, eq: flat(lon, lat, d) }
}
// Compass bearing and height above the horizon, in radians.
export function place([ra, dec]: Eq, t: number): [number, number] {
  const d = days(t),
    side = turn(280.46061837 + 360.98564736629 * d + HERE.lon) * R,
    h = side - ra,
    f = HERE.lat * R,
    alt = asin(sin(f) * sin(dec) + cos(f) * cos(dec) * cos(h)),
    az = atan2(-sin(h), tan(dec) * cos(f) - sin(f) * cos(h))
  return [(az + PI * 2) % (PI * 2), alt]
}
export const toward = ([az, alt]: [number, number]): [
  number,
  number,
  number,
] => [sin(az) * cos(alt), sin(alt), -cos(az) * cos(alt)]
// Orbits by the JPL approximate elements: value now, and change each century.
const orbits: Record<string, number[]> = {
  Earth: [
    1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0,
    0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0,
  ],
  Venus: [
    0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255,
    0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418,
  ],
  Mars: [
    1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891,
    0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088,
    -0.29257343,
  ],
  Jupiter: [
    5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909,
    -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668,
    0.20469106,
  ],
  Saturn: [
    9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448,
    -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216,
    -0.28867794,
  ],
}
function around(name: string, d: number) {
  const o = orbits[name],
    c = d / 36525,
    [a, e, i, l, w, n] = [0, 1, 2, 3, 4, 5].map((k) => o[k] + o[k + 6] * c),
    m = turn(l - w) * R
  let E = m
  for (let k = 0; k < 6; k++) E = m + e * sin(E)
  const x = a * (cos(E) - e),
    y = a * Math.sqrt(1 - e * e) * sin(E),
    p = (w - n) * R,
    N = n * R,
    I = i * R,
    u = x * cos(p) - y * sin(p),
    v = x * sin(p) + y * cos(p)
  return [
    u * cos(N) - v * sin(N) * cos(I),
    u * sin(N) + v * cos(N) * cos(I),
    v * sin(I),
  ]
}
export type Star = { name: string; eq: Eq; mag: number; note?: string }
const s = (
  name: string,
  h: number,
  dec: number,
  mag: number,
  note?: string,
): Star => ({ name, eq: [h * 15 * R, dec * R], mag, note })
export const catalog: Star[] = [
  s(
    "Betelgeuse",
    5.919,
    7.407,
    0.5,
    "A red supergiant. If it were the sun, Mars would be inside it.",
  ),
  s(
    "Rigel",
    5.242,
    -8.202,
    0.1,
    "About 860 light-years off, and still this bright.",
  ),
  s("Bellatrix", 5.419, 6.35, 1.6),
  s("Saiph", 5.796, -9.67, 2.1),
  s("Alnitak", 5.679, -1.943, 1.8),
  s("Alnilam", 5.604, -1.202, 1.7, "The middle of Orion’s belt."),
  s("Mintaka", 5.533, -0.299, 2.2),
  s(
    "Sirius",
    6.752,
    -16.716,
    -1.5,
    "The brightest star in the night sky, and one of the closest at 8.6 light-years.",
  ),
  s("Mirzam", 6.378, -17.956, 2),
  s("Adhara", 6.977, -28.972, 1.5),
  s("Wezen", 7.14, -26.393, 1.8),
  s("Aludra", 7.402, -29.303, 2.4),
  s(
    "Procyon",
    7.655,
    5.225,
    0.4,
    "It rises just ahead of Sirius. The name means “before the dog.”",
  ),
  s("Gomeisa", 7.453, 8.289, 2.9),
  s("Castor", 7.577, 31.888, 1.6, "Six stars that look like one."),
  s("Pollux", 7.755, 28.026, 1.1, "The brighter twin. It has a planet."),
  s("Alhena", 6.629, 16.399, 1.9),
  s("Tejat", 6.383, 22.514, 2.9),
  s("Mebsuta", 6.732, 25.131, 3),
  s("Aldebaran", 4.599, 16.509, 0.9, "The eye of the bull."),
  s("Elnath", 5.438, 28.608, 1.7),
  s("Tianguan", 5.627, 21.143, 3),
  s(
    "Alcyone",
    3.791,
    24.105,
    2.9,
    "The brightest of the Pleiades. How many of the seven can you count?",
  ),
  s("Capella", 5.278, 45.998, 0.1, "Two pairs of stars, 43 light-years away."),
  s("Menkalinan", 5.992, 44.948, 1.9),
  s("Mirfak", 3.405, 49.861, 1.8),
  s(
    "Algol",
    3.136,
    40.956,
    2.1,
    "It dims every 2.87 days, when a fainter star crosses in front.",
  ),
  s(
    "Dubhe",
    11.062,
    61.751,
    1.8,
    "Follow the line from Merak through here to find Polaris.",
  ),
  s("Merak", 11.031, 56.382, 2.4),
  s("Phecda", 11.897, 53.695, 2.4),
  s("Megrez", 12.257, 57.033, 3.3),
  s("Alioth", 12.9, 55.96, 1.8),
  s(
    "Mizar",
    13.399,
    54.925,
    2.2,
    "Look closely. There’s a second star, Alcor, right beside it.",
  ),
  s("Alkaid", 13.792, 49.313, 1.9),
  s(
    "Polaris",
    2.53,
    89.264,
    2,
    "The North Star. Its height in the sky is your latitude, so here it sits 43 degrees up.",
  ),
  s("Kochab", 14.845, 74.156, 2.1),
  s("Pherkad", 15.345, 71.834, 3),
  s("Schedar", 0.675, 56.537, 2.2),
  s("Caph", 0.153, 59.15, 2.3),
  s(
    "Navi",
    0.945,
    60.717,
    2.2,
    "Named for Gus Grissom. Read “Ivan,” his middle name, backwards.",
  ),
  s("Ruchbah", 1.43, 60.235, 2.7),
  s("Segin", 1.907, 63.67, 3.4),
  s(
    "Vega",
    18.616,
    38.784,
    0,
    "It was the North Star 14,000 years ago, and it will be again.",
  ),
  s("Sheliak", 18.835, 33.363, 3.5),
  s("Sulafat", 18.982, 32.69, 3.3),
  s(
    "Deneb",
    20.69,
    45.28,
    1.3,
    "One of the farthest stars you can see without help, well over 1,000 light-years away.",
  ),
  s("Sadr", 20.37, 40.257, 2.2),
  s(
    "Albireo",
    19.512,
    27.96,
    3.1,
    "One gold star and one blue one, for anybody with a small telescope.",
  ),
  s("Aljanah", 20.77, 33.97, 2.5),
  s("Fawaris", 19.75, 45.131, 2.9),
  s(
    "Altair",
    19.846,
    8.868,
    0.8,
    "It spins once every nine hours or so, and it’s squashed because of it.",
  ),
  s("Tarazed", 19.771, 10.613, 2.7),
  s("Alshain", 19.922, 6.407, 3.7),
  s("Regulus", 10.14, 11.967, 1.4, "The heart of the lion."),
  s("Algieba", 10.333, 19.842, 2),
  s("Zosma", 11.235, 20.524, 2.6),
  s("Denebola", 11.818, 14.572, 2.1),
  s(
    "Arcturus",
    14.261,
    19.182,
    0,
    "Follow the arc of the Big Dipper’s handle to get here.",
  ),
  s("Izar", 14.75, 27.074, 2.4),
  s("Muphrid", 13.911, 18.398, 2.7),
  s(
    "Spica",
    13.42,
    -11.161,
    1,
    "From Arcturus, keep going and “spike on to Spica.”",
  ),
  s(
    "Antares",
    16.49,
    -26.432,
    1,
    "The name means “rival of Mars,” for the color.",
  ),
  s("Dschubba", 16.006, -22.622, 2.3),
  s("Acrab", 16.091, -19.806, 2.6),
  s("Shaula", 17.56, -37.104, 1.6),
  s("Alphecca", 15.578, 26.715, 2.2),
  s("Rasalhague", 17.582, 12.56, 2.1),
  s("Alpheratz", 0.14, 29.09, 2.1),
  s("Mirach", 1.162, 35.621, 2.1),
  s("Almach", 2.065, 42.33, 2.1),
  s("Scheat", 23.063, 28.083, 2.4),
  s("Markab", 23.079, 15.205, 2.5),
  s("Algenib", 0.22, 15.184, 2.8),
  s("Enif", 21.736, 9.875, 2.4),
  s("Hamal", 2.12, 23.462, 2),
  s("Diphda", 0.726, -17.987, 2),
  s(
    "Fomalhaut",
    22.961,
    -29.622,
    1.2,
    "Low, bright and alone in the south all autumn.",
  ),
  s("Alphard", 9.46, -8.659, 2),
]
export const figures: [string, string][] = [
  [
    "Orion",
    "Betelgeuse Bellatrix Mintaka Rigel Saiph Alnitak Betelgeuse,Alnitak Alnilam Mintaka",
  ],
  ["Canis Major", "Mirzam Sirius Wezen Aludra,Wezen Adhara"],
  ["Canis Minor", "Procyon Gomeisa"],
  ["Gemini", "Castor Pollux Alhena,Castor Mebsuta Tejat"],
  ["Taurus", "Elnath Aldebaran Tianguan"],
  ["Auriga", "Capella Menkalinan Elnath"],
  ["The Big Dipper", "Alkaid Mizar Alioth Megrez Dubhe Merak Phecda Megrez"],
  ["The Little Dipper", "Polaris Kochab Pherkad"],
  ["Cassiopeia", "Segin Ruchbah Navi Schedar Caph"],
  ["Lyra", "Vega Sheliak Sulafat Vega"],
  ["Cygnus", "Deneb Sadr Albireo,Fawaris Sadr Aljanah"],
  ["Aquila", "Tarazed Altair Alshain"],
  ["Leo", "Regulus Algieba Zosma Denebola Regulus"],
  ["Boötes", "Izar Arcturus Muphrid"],
  ["Scorpius", "Acrab Dschubba Antares Shaula"],
  ["Pegasus", "Alpheratz Scheat Markab Algenib Alpheratz,Markab Enif"],
  ["Andromeda", "Alpheratz Mirach Almach"],
  ["Perseus", "Mirfak Algol"],
]
const index = new Map(catalog.map((c, i): [string, number] => [c.name, i]))
export const joins: number[][] = figures.flatMap(([, d]) =>
  d.split(",").flatMap((run) => {
    const k = run.split(" ").map((n) => index.get(n)!)
    return k.slice(1).map((b, i) => [k[i], b])
  }),
)
export type Thing = {
  name: string
  // Bearing and height, radians.
  at: [number, number]
  mag: number
  kind: "star" | "planet" | "moon" | "sun"
  note?: string
}
const phases = [
  "New moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
]
const planetNotes: Record<string, string> = {
  Venus: "Brighter than any star. It has phases, like the moon.",
  Mars: "Rust, all the way down.",
  Jupiter: "Any pair of binoculars will show you four of its moons.",
  Saturn:
    "The rings are about 280,000 kilometers across, and mostly thinner than a house.",
}
export function heavens(t: number) {
  const d = days(t),
    sl = sunAt(d),
    sun = place(flat(sl, 0, d), t),
    m = moonAt(d),
    moon = place(m.eq, t),
    phase = turn((m.lon - sl) / R) / 360,
    earth = around("Earth", d)
  // It is close enough that Madison sees it a little low.
  moon[1] -= 0.0166 * cos(moon[1])
  const planets = ["Venus", "Mars", "Jupiter", "Saturn"].map((name): Thing => {
    const p = around(name, d),
      [x, y, z] = [p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]]
    return {
      name,
      at: place(flat(atan2(y, x), atan2(z, hypot(x, y)), d), t),
      mag: { Venus: -4, Mars: 0.6, Jupiter: -2.2, Saturn: 0.7 }[name]!,
      kind: "planet",
      note: planetNotes[name],
    }
  })
  const lit = (1 - cos(phase * PI * 2)) / 2
  return {
    sun,
    moon,
    phase,
    lit,
    phaseName: phases[floor(phase * 8 + 0.5) % 8],
    things: [
      ...catalog.map((c): Thing => ({
        name: c.name,
        at: place(c.eq, t),
        mag: c.mag,
        kind: "star",
        note: c.note,
      })),
      ...planets,
      {
        name: "The Moon",
        at: moon,
        mag: -12,
        kind: "moon",
        note: `${phases[floor(phase * 8 + 0.5) % 8]}, ${Math.round(lit * 100)}% lit.`,
      },
    ] as Thing[],
    // How dark it is, 0 by day to 1 once the last of the twilight goes.
    dark: Math.max(0, Math.min(1, (4 - sun[1] / R) / 14)),
  }
}
export type Heavens = ReturnType<typeof heavens>
export const rows = (h: Heavens) =>
  h.things
    .filter((v) => v.kind !== "moon")
    .map((v) => [...toward(v.at), Math.max(0.8, 2.7 - v.mag * 0.5)])
const points = "N NE E SE S SW W NW".split(" ")
export const bearing = (az: number) => points[Math.round(az / (PI / 4)) % 8]
export const degrees = (a: number) => Math.round(a / R)
