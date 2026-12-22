// Every look the city can wear. The renderer blends between them, and the page
// picks up the matching accent, particles and print treatment.
export type Fall =
  | "none"
  | "snow"
  | "rain"
  | "leaves"
  | "petals"
  | "confetti"
  | "embers"
  | "fireflies"
export type Theme = {
  id: string
  name: string
  note: string
  // What the hero's sun and moon button starts on. The skyline keeps local time.
  time?: "dusk" | "night"
  iris: string
  ink: string
  // Sky from the top of the print down to the horizon.
  grad: string[]
  glow: string
  edge: string
  haze: string
  sunA: string
  sunB: string
  bands: number
  disc: number
  rise: number
  stars: number
  over: number
  cloudA: string
  cloudB: string
  cloudMix: number
  gain: [number, number, number]
  dark: number // how much of each flight's own nightfall to keep
  lamp: number
  earth: string
  grass: string
  road: string
  waterA: string
  waterB: string
  glint: string
  rim: string
  leafA: string
  leafB: string
  leaf: number
  snowC: string
  snow: number
  ice: number
  mist: number
  aurora: number
  bolt: number
  show: number
  lights: [string, string, string]
  festive: number
  garland: number
  steam: number
  fall: Fall
  thick: number
  // Who and what is out in the city.
  life: Partial<{
    people: number
    umbrellas: boolean
    boats: "sail" | "busy" | "ice" | "lit" | "few"
    rowers: boolean
    birds: "gulls" | "geese" | "bats"
    market: boolean
    flamingos: boolean
    pumpkins: boolean
    liberty: boolean
    rink: boolean
    snowmen: boolean
    balloons: number
    blimp: boolean
    kites: boolean
    fans: boolean
    tree: boolean
  }>
  plate: string // filter for the painted section prints
}
const dusk: Theme = {
  id: "dusk",
  name: "Skyline",
  note: "The original sunset",
  iris: "#c8b3ff",
  ink: "#0b0b1c",
  grad: ["0b0c23", "211e51", "453581", "93529e", "f57e91", "ffb47e", "ffca89"],
  glow: "ff9968",
  edge: "100f2c",
  haze: "924f7b",
  sunA: "fff6c6",
  sunB: "ff9273",
  bands: 1,
  disc: 1,
  rise: 0,
  stars: 1,
  over: 0,
  cloudA: "533569",
  cloudB: "ce648d",
  cloudMix: 0,
  gain: [1, 1, 1],
  dark: 1,
  lamp: 1,
  earth: "2a2153",
  grass: "1d3a40",
  road: "533569",
  waterA: "834583",
  waterB: "10102e",
  glint: "ffb074",
  rim: "c36781",
  leafA: "231a37",
  leafB: "cc9175",
  leaf: 0,
  snowC: "d6e2f8",
  snow: 0,
  ice: 0,
  mist: 1,
  aurora: 0,
  bolt: 0,
  show: 0,
  lights: ["ffb76f", "ffe5aa", "fd8c6e"],
  festive: 0,
  garland: 0,
  steam: 0,
  fall: "none",
  thick: 0,
  life: { people: 1, boats: "sail", birds: "gulls", rowers: true },
  plate: "none",
}
export const themes: Theme[] = [
  dusk,
  {
    ...dusk,
    id: "winter",
    name: "Frozen Mendota",
    note: "Lady Liberty rises through the ice",
    time: "dusk",
    iris: "#a9d8ff",
    ink: "#0a1020",
    grad: [
      "1d2f5a",
      "2f4e82",
      "5679aa",
      "8ea9d2",
      "c6bcde",
      "f3c5d0",
      "ffdecc",
    ],
    glow: "ffd9c4",
    edge: "1b2b52",
    haze: "aeb9dc",
    sunA: "fffaf0",
    sunB: "ffc7b4",
    stars: 0.35,
    cloudA: "7f93c2",
    cloudB: "f1dbe6",
    cloudMix: 0.85,
    gain: [1.2, 1.32, 1.55],
    dark: 0.6,
    earth: "5a6696",
    grass: "6f80ae",
    road: "56608c",
    waterA: "b3cbe6",
    waterB: "6d8cb8",
    glint: "ffe3d2",
    rim: "f2f7ff",
    leafA: "343a62",
    leafB: "e6eefc",
    leaf: 0.92,
    snow: 1,
    ice: 1,
    mist: 1.2,
    steam: 1,
    garland: 0.5,
    lights: ["ffcf8a", "ffe9b8", "ffab80"],
    fall: "snow",
    thick: 0.8,
    life: {
      people: 0.7,
      boats: "ice",
      liberty: true,
      rink: true,
      snowmen: true,
      kites: true,
    },
    plate: "hue-rotate(-38deg) saturate(.6) brightness(1.2)",
  },
  {
    ...dusk,
    id: "holidays",
    name: "Holiday lights",
    note: "Snow at night, State Street strung up",
    time: "night",
    iris: "#ffd48a",
    ink: "#090d1c",
    grad: [
      "070b20",
      "0d1636",
      "17254f",
      "25396b",
      "3a5286",
      "5b719f",
      "8393b6",
    ],
    glow: "6a83b8",
    edge: "070b20",
    haze: "3a4d7e",
    sunA: "fffdf0",
    sunB: "d5dcf2",
    bands: 0,
    disc: 0.42,
    rise: 0.16,
    stars: 1.3,
    cloudA: "1a2850",
    cloudB: "4a6194",
    cloudMix: 0.9,
    gain: [0.86, 0.95, 1.2],
    dark: 0.35,
    lamp: 1.35,
    earth: "343f70",
    grass: "47588c",
    road: "333c66",
    waterA: "6f8cba",
    waterB: "2d416e",
    glint: "ffdf9a",
    rim: "cfdcf6",
    leafA: "1c2348",
    leafB: "a9bbe0",
    leaf: 0.92,
    snowC: "93a8d6",
    snow: 1,
    ice: 1,
    steam: 1,
    festive: 0.6,
    garland: 1,
    lights: ["ff5a52", "6fdc8c", "ffd76a"],
    fall: "snow",
    thick: 0.55,
    life: {
      people: 1.3,
      boats: "ice",
      liberty: true,
      rink: true,
      snowmen: true,
      tree: true,
    },
    plate: "hue-rotate(-45deg) saturate(.75) brightness(.95)",
  },
  {
    ...dusk,
    id: "gameday",
    name: "Badger Saturday",
    note: "Everyone in red, blimp overhead",
    time: "dusk",
    iris: "#ff8f86",
    ink: "#150911",
    grad: [
      "2b0b20",
      "5a1431",
      "95213c",
      "cf433f",
      "f27b4f",
      "ffb46b",
      "ffd99c",
    ],
    glow: "ff7a4a",
    edge: "2b0b20",
    haze: "a43c4c",
    sunA: "fff4d6",
    sunB: "ff6a4e",
    cloudA: "7a1c38",
    cloudB: "f0785a",
    cloudMix: 0.8,
    gain: [1.3, 1.02, 1],
    dark: 0.7,
    earth: "3c1d3e",
    grass: "285038",
    road: "6b3048",
    waterA: "a03a56",
    waterB: "240e28",
    glint: "ffb983",
    rim: "f08468",
    leafA: "4a1526",
    leafB: "f2703c",
    leaf: 0.85,
    festive: 0.35,
    garland: 0.7,
    lights: ["ff4d4d", "fff0e4", "ff8a70"],
    show: 1,
    fall: "confetti",
    thick: 0.6,
    life: {
      people: 2.6,
      fans: true,
      boats: "sail",
      blimp: true,
      birds: "gulls",
      balloons: 2,
    },
    plate: "hue-rotate(38deg) saturate(1.25)",
  },
  {
    ...dusk,
    id: "fall",
    name: "Peak color",
    note: "Gold light and geese heading south",
    time: "dusk",
    iris: "#ffc27a",
    ink: "#130e18",
    grad: [
      "3c4b7c",
      "6b709e",
      "b88f96",
      "e8a878",
      "f7c17b",
      "ffd68d",
      "ffe7ae",
    ],
    glow: "ffc46a",
    edge: "3a4170",
    haze: "cc9478",
    sunA: "fffbe2",
    sunB: "ffb45c",
    stars: 0,
    cloudA: "a77f8e",
    cloudB: "ffe2b4",
    cloudMix: 0.9,
    gain: [1.7, 1.32, 1.08],
    dark: 0.4,
    lamp: 0.7,
    earth: "5a3f4e",
    grass: "6f7a3c",
    road: "7a5a62",
    waterA: "b98a80",
    waterB: "2e3560",
    glint: "ffdc98",
    rim: "ffcf90",
    leafA: "8a2f2a",
    leafB: "ffb23c",
    leaf: 0.95,
    fall: "leaves",
    thick: 0.75,
    life: {
      people: 1.4,
      boats: "sail",
      rowers: true,
      birds: "geese",
      balloons: 3,
    },
    plate: "hue-rotate(48deg) saturate(1.05) brightness(1.12)",
  },
  {
    ...dusk,
    id: "halloween",
    name: "Halloween on State",
    note: "Bats, lanterns and one very large moon",
    time: "dusk",
    iris: "#ffa45c",
    ink: "#100918",
    grad: [
      "0a0615",
      "1a0b2f",
      "35124d",
      "5b1c5f",
      "923150",
      "d75a30",
      "ff902c",
    ],
    glow: "ff7a24",
    edge: "0a0615",
    haze: "5a2358",
    sunA: "ffe6a0",
    sunB: "ff8f2e",
    bands: 0,
    disc: 1.18,
    stars: 0.6,
    cloudA: "2a0f3e",
    cloudB: "8a2f5e",
    cloudMix: 0.9,
    gain: [0.95, 0.85, 1.12],
    dark: 0.6,
    lamp: 1.1,
    earth: "2c1846",
    grass: "2f3a34",
    road: "4a2560",
    waterA: "7a2c62",
    waterB: "120a26",
    glint: "ff9b3d",
    rim: "d8643e",
    leafA: "3a1226",
    leafB: "f07a24",
    leaf: 0.9,
    mist: 2.1,
    festive: 0.7,
    garland: 1,
    lights: ["ff8a24", "a66bff", "8fe06a"],
    fall: "embers",
    thick: 0.5,
    life: {
      people: 1.8,
      boats: "few",
      birds: "bats",
      pumpkins: true,
    },
    plate: "hue-rotate(18deg) saturate(1.3) contrast(1.06)",
  },
  {
    ...dusk,
    id: "spring",
    name: "Bascom flamingos",
    note: "Blossom, and the 1979 prank is back",
    time: "dusk",
    iris: "#ffb7d3",
    ink: "#110e1f",
    grad: [
      "5c80c2",
      "85a6dd",
      "b2c0ec",
      "ddc9ee",
      "f6d0e2",
      "ffddd0",
      "ffedd2",
    ],
    glow: "ffe0d2",
    edge: "5f82c2",
    haze: "d3bcdf",
    sunA: "fffef0",
    sunB: "ffd0ba",
    bands: 0,
    disc: 0.7,
    rise: 0.1,
    stars: 0,
    cloudA: "b9b6e0",
    cloudB: "fff4f4",
    cloudMix: 1,
    gain: [1.9, 1.72, 1.6],
    dark: 0.22,
    lamp: 0.35,
    earth: "6c6590",
    grass: "569a5c",
    road: "857a9e",
    waterA: "a7b4e2",
    waterB: "4660a0",
    glint: "fff1e0",
    rim: "ffe2ec",
    leafA: "b4577f",
    leafB: "ffcfe2",
    leaf: 0.95,
    fall: "petals",
    thick: 0.7,
    life: {
      people: 1.5,
      boats: "sail",
      rowers: true,
      birds: "gulls",
      flamingos: true,
      kites: true,
    },
    plate: "hue-rotate(20deg) saturate(.8) brightness(1.24)",
  },
  {
    ...dusk,
    id: "summer",
    name: "Market morning",
    note: "Blue sky and tents around the Capitol",
    time: "dusk",
    iris: "#9fe0ff",
    ink: "#0b1322",
    grad: [
      "2473c6",
      "3f95dd",
      "65b4ea",
      "91cef2",
      "bae2f4",
      "dff1ee",
      "fff4d2",
    ],
    glow: "fff0c0",
    edge: "2a78c8",
    haze: "a3c9e2",
    sunA: "fffff4",
    sunB: "fff0a8",
    bands: 0,
    disc: 0.5,
    rise: 0.24,
    stars: 0,
    cloudA: "a8cdea",
    cloudB: "ffffff",
    cloudMix: 1,
    gain: [2.35, 2.1, 1.72],
    dark: 0.08,
    lamp: 0.1,
    earth: "8a8494",
    grass: "58a850",
    road: "8d8a9e",
    waterA: "6cb6de",
    waterB: "1f63a4",
    glint: "ffffff",
    rim: "fff6e4",
    leafA: "22643e",
    leafB: "8ed060",
    leaf: 0.95,
    fall: "none",
    thick: 0,
    life: {
      people: 2,
      boats: "busy",
      rowers: true,
      birds: "gulls",
      market: true,
      balloons: 5,
      kites: true,
    },
    plate: "hue-rotate(-62deg) saturate(.95) brightness(1.3)",
  },
  {
    ...dusk,
    id: "fireworks",
    name: "Shake the Lake",
    note: "A summer night on Monona",
    time: "night",
    iris: "#ff9fc6",
    ink: "#0a0a1e",
    grad: [
      "06071a",
      "0c0f31",
      "18194a",
      "292461",
      "433078",
      "6c4083",
      "96547f",
    ],
    glow: "5a3c80",
    edge: "06071a",
    haze: "3c2c66",
    disc: 0,
    stars: 1.2,
    cloudA: "1a1846",
    cloudB: "4a3576",
    cloudMix: 0.9,
    gain: [0.95, 0.9, 1.08],
    dark: 0.3,
    lamp: 1.2,
    waterA: "4a3a80",
    waterB: "0a0b26",
    glint: "ff9fb4",
    rim: "9a6aa8",
    leafA: "182a36",
    leafB: "4d8a62",
    leaf: 0.85,
    show: 1,
    fall: "fireflies",
    thick: 0.5,
    life: { people: 2, boats: "lit" },
    plate: "hue-rotate(-14deg) brightness(.78) saturate(1.1)",
  },
  {
    ...dusk,
    id: "storm",
    name: "Thunderstorm",
    note: "Lightning over the isthmus",
    time: "dusk",
    iris: "#9fc0f2",
    ink: "#090d17",
    grad: [
      "0d1322",
      "172035",
      "25324c",
      "384861",
      "4f5f73",
      "67757f",
      "7f8b87",
    ],
    glow: "5a6a7c",
    edge: "0d1322",
    haze: "44536a",
    disc: 0,
    stars: 0,
    over: 1,
    cloudA: "151d2f",
    cloudB: "5b6a80",
    cloudMix: 1,
    gain: [0.92, 1.02, 1.15],
    dark: 0.4,
    lamp: 1.25,
    earth: "252c48",
    grass: "24423f",
    road: "3b4766",
    waterA: "50647e",
    waterB: "121b2f",
    glint: "a9c1dc",
    rim: "7f94b4",
    leafA: "17302c",
    leafB: "4f7a5a",
    leaf: 0.9,
    mist: 1.8,
    bolt: 1,
    fall: "rain",
    thick: 1,
    life: { people: 0.6, umbrellas: true, boats: "few" },
    plate: "hue-rotate(-50deg) saturate(.55) brightness(.82)",
  },
  {
    ...dusk,
    id: "fog",
    name: "Lake fog",
    note: "Only the tall things show",
    time: "dusk",
    iris: "#e5c4dc",
    ink: "#100f1b",
    grad: [
      "6f80a8",
      "909cc0",
      "b6b5d0",
      "d7c7d4",
      "ecd6d0",
      "f7e3d0",
      "fdedd2",
    ],
    glow: "ffe6cc",
    edge: "7383aa",
    haze: "dccad4",
    sunA: "fffdf2",
    sunB: "ffe3c4",
    bands: 0,
    disc: 0.55,
    rise: 0.05,
    stars: 0,
    cloudA: "a9acca",
    cloudB: "f6e6e2",
    cloudMix: 1,
    gain: [1.45, 1.42, 1.5],
    dark: 0.25,
    lamp: 0.85,
    earth: "6a6790",
    grass: "5a7a78",
    road: "7f7a9c",
    waterA: "c5bfd6",
    waterB: "7d86b0",
    glint: "fff0dc",
    rim: "f4dfe0",
    leafA: "4a4468",
    leafB: "b99aa4",
    leaf: 0.7,
    mist: 6,
    fall: "none",
    thick: 0,
    life: { people: 0.6, boats: "few", rowers: true, birds: "geese" },
    plate: "saturate(.5) brightness(1.3) contrast(.8)",
  },
  {
    ...dusk,
    id: "aurora",
    name: "Northern lights",
    note: "Green curtains over Picnic Point",
    time: "night",
    iris: "#9cf0cd",
    ink: "#071019",
    grad: [
      "040713",
      "070e22",
      "0b1935",
      "0f2745",
      "143753",
      "1b4b5f",
      "245f64",
    ],
    glow: "1c5a5e",
    edge: "040713",
    haze: "173a50",
    disc: 0,
    stars: 1.6,
    cloudA: "0c1a34",
    cloudB: "1f4658",
    cloudMix: 0.9,
    gain: [0.72, 0.92, 1.02],
    dark: 0.3,
    lamp: 1,
    earth: "16264a",
    grass: "163c40",
    road: "24385a",
    waterA: "2a6a70",
    waterB: "07101f",
    glint: "8ff0c4",
    rim: "5ab0a4",
    leafA: "0e2230",
    leafB: "3f8a78",
    leaf: 0.88,
    aurora: 1,
    fall: "fireflies",
    thick: 0.35,
    life: { people: 0.8, boats: "few" },
    plate: "hue-rotate(-88deg) saturate(.8) brightness(.8)",
  },
]
// A print is only ink: a handful of tones laid over whichever city is running.
export const prints = [
  { id: "color", name: "Full color", tones: [] as string[] },
  {
    id: "pocket",
    name: "Pocket green",
    tones: ["0b2417", "1f4a2c", "3f7a3a", "86ac3c", "cfe08a"],
  },
  {
    id: "badger",
    name: "Badger red",
    tones: ["12060b", "46101b", "a3142a", "ea4a48", "ffb3a0", "fff6ec"],
  },
  {
    id: "blueprint",
    name: "Blueprint",
    tones: ["081a3c", "123468", "2459a0", "5f98d6", "b4d8f6", "f4fbff"],
  },
  {
    id: "neon",
    name: "Neon",
    tones: ["0b0424", "2a0d5c", "7a18a8", "f0308c", "ff8a5c", "5ff2ec"],
  },
  {
    id: "news",
    name: "Newsprint",
    tones: ["17161f", "45434e", "85807f", "c2b9aa", "f2e9d6"],
  },
]
const byId = (id?: string | null) => themes.find((t) => t.id === id)
export const current = { theme: dusk, print: prints[0], live: false }
type Weather = { code: number; temp: number; month: number; day: boolean }
// Turns the real sky over Madison into the closest theme.
export function match({ code, month, day, temp }: Weather) {
  if (code >= 95) return "storm"
  if (code === 45 || code === 48) return "fog"
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return day ? "winter" : "holidays"
  if (code >= 51 && code <= 82) return "storm"
  if (month === 12 && !day) return "holidays"
  if (month === 12 || month <= 2 || temp < 20) return "winter"
  if (!day) return "dusk"
  if (month <= 5) return "spring"
  if (month <= 9) return "summer"
  return "fall"
}
function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {}
}
function recall(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function announce(picked: boolean) {
  const html = document.documentElement,
    { theme, print } = current
  html.dataset.theme = theme.id
  html.dataset.fall = theme.fall
  html.dataset.print = print.id
  html.style.setProperty("--ink", theme.ink)
  html.style.setProperty("--plate", theme.plate)
  html.style.setProperty("--theme-iris", theme.iris)
  window.dispatchEvent(new CustomEvent("themechange", { detail: picked }))
  window.dispatchEvent(new window.Event("scenechange"))
}
export function setTheme(id: string, live = false) {
  current.theme = byId(id) ?? dusk
  current.live = live
  store("madison-theme", live ? "live" : current.theme.id)
  announce(true)
}
export function setPrint(id: string) {
  current.print = prints.find((p) => p.id === id) ?? prints[0]
  store("madison-print", current.print.id)
  announce(false)
}
export type Report = Weather & { sky: string }
export async function goLive(): Promise<Report | null> {
  try {
    const r = await fetch("/api/weather")
    if (!r.ok) return null
    const w = (await r.json()) as Report
    setTheme(match(w), true)
    return w
  } catch {
    return null
  }
}
// A shared link such as /?scene=winter wins over the saved choice.
export function restoreTheme() {
  const asked = byId(new URLSearchParams(location.search).get("scene")),
    saved = recall("madison-theme"),
    print = prints.find((p) => p.id === recall("madison-print"))
  if (print) current.print = print
  if (asked) current.theme = asked
  else if (saved === "live") goLive()
  else {
    // Carries over the older Rain and Snow setting.
    const old = { Rain: "storm", Snow: "winter" }[recall("shoreline-sky") ?? ""]
    current.theme = byId(saved ?? old) ?? dusk
  }
  announce(false)
}

// Recolors a painted layer once, by lightness, from the theme's own inks.
export function dye(art: HTMLImageElement): CanvasImageSource {
  const { theme, print } = current
  if (theme.id === "dusk" && !print.tones.length) return art
  const canvas = document.createElement("canvas")
  canvas.width = art.naturalWidth
  canvas.height = art.naturalHeight
  const c = canvas.getContext("2d", { willReadFrequently: true })
  if (!c) return art
  const rgb = (h: string) =>
      [0, 2, 4].map((i) => parseInt(h.replace("#", "").slice(i, i + 2), 16)),
    light = (v: number[]) => 0.34 * v[0] + 0.5 * v[1] + 0.16 * v[2]
  const autumn = ["fall", "halloween", "gameday", "spring"].includes(theme.id)
  const inks = (
    print.tones.length
      ? print.tones
      : [
          theme.ink,
          theme.grad[1],
          autumn ? theme.leafA : theme.earth,
          theme.waterB,
          theme.haze,
          autumn ? theme.leafB : theme.grad[4],
          theme.grad[5],
          theme.sunA,
        ]
  )
    .map(rgb)
    .sort((a, b) => light(a) - light(b))
  const bright = (theme.gain[0] + theme.gain[1] + theme.gain[2]) / 3,
    lift = Math.min(1.05, Math.max(0.5, 1.08 / bright)),
    keep = print.tones.length ? 0 : 0.2,
    table = Array.from({ length: 256 }, (_, i) => {
      if (keep === 0) {
        const k = Math.floor((i / 255) ** 0.72 * inks.length)
        return inks[Math.min(inks.length - 1, k)]
      }
      const at = (i / 255) ** lift * (inks.length - 1),
        k = Math.min(inks.length - 2, Math.floor(at))
      return inks[k].map((v, j) => v + (inks[k + 1][j] - v) * (at - k))
    })
  c.drawImage(art, 0, 0)
  const image = c.getImageData(0, 0, canvas.width, canvas.height),
    d = image.data
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const to = table[Math.round(0.34 * d[i] + 0.5 * d[i + 1] + 0.16 * d[i + 2])]
    d[i] = d[i] * keep + to[0] * (1 - keep)
    d[i + 1] = d[i + 1] * keep + to[1] * (1 - keep)
    d[i + 2] = d[i + 2] * keep + to[2] * (1 - keep)
  }
  c.putImageData(image, 0, 0)
  return canvas
}
