"use client"
// What everybody carries: the way to the map, the clothes, the vehicles and the
// shops. The same list shows up in the pack, on the front desk and on foot.
const art: Record<string, [string, string]> = {
  map: ["#7fe0c0", "M0 1h3v1h3V1h3v7H6V7H3v1H0zM3 3v3h1V3zM5 3v3h1V3z"],
  progress: ["#ffd04a", "M0 5h2v4H0zM3 3h2v6H3zM6 0h2v9H6zM8 7h1v2H8z"],
  grades: ["#7ce0a0", "M1 0h7v9H1zM3 2v1h3V2zM3 4v1h3V4zM3 6v1h2V6z"],
  wear: ["#ff9ab0", "M3 1h1v1h1V1h1v1h2v1h1v2H7v3H2V5H0V3h1V2h2z"],
  shop: ["#ffcf5a", "M2 2h5v1h1v1h1v3H8v1H6V7H3v1H1V7H0V4h1V3h1zM3 3v1h3V3z"],
  arms: ["#8fd3ff", "M0 3h7V2h1v1h1v2H7v1H5v1H4v2H2V6H0z"],
  store: ["#c8a6ff", "M1 1h7l1 3H8v4H1V4H0zM2 5v2h2V5zM5 5v3h2V5z"],
  museum: [
    "#f3d6a0",
    "M4 0h1v1h2v1h2v1H0V2h2V1h2zM1 4h1v3H1zM4 4h1v3H4zM7 4h1v3H7zM0 8h9v1H0z",
  ],
  wild: [
    "#8fe07a",
    "M0 2h2v2H0zM2 0h2v3H2zM5 0h2v3H5zM7 2h2v2H7zM3 4h3v1h1v3H5V7H4v1H2V5h1z",
  ],
  fish: [
    "#6ac8ff",
    "M3 2h3v1h1v1h1v2H7v1H6v1H3V7H2V6H1v1H0V3h1v1h1V3h1zM5 4v1h1V4z",
  ],
  visitors: [
    "#7ce0a0",
    "M1 0h1v1h1v1h3V1h1V0h1v2H7v1h1v4H7V5H6v4H5V7H4v2H3V5H2v2H1V3h1V2H1zM3 3v1h1V3zM5 3v1h1V3z",
  ],
  gear: [
    "#ff9f8a",
    "M2 0h4v1h1v1h1v4H7v1H5v1h1v1H3V8h1V7H2V6H1V2h1V1h1zM3 2v3h3V2z",
  ],
  nature: [
    "#ffc27a",
    "M3 0h3v1h2v1h1v3H6v3h1v1H2V8h1V5H0V2h1V1h2zM3 2v1h1V2zM6 2v1h1V2z",
  ],
  gnomes: [
    "#ff8f8a",
    "M4 0h1v2h1v2h1v2H6v2h1v1H2V8h1V6H2V4h1V2h1zM3 5v1h1V5zM5 5v1h1V5z",
  ],
  lids: [
    "#e0c890",
    "M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2zM3 2v1H2v3h1v1h3V6h1V3H6V2zM4 3h1v1h1v1H5v1H4V5H3V4h1z",
  ],
  loot: [
    "#ffd766",
    "M2 1h5v1h1v1h1v2H8v1H7v1H6v1H5v1H4V8H3V7H2V6H1V5H0V3h1V2h1zM2 3v1h1V3zM4 3v1h1V3zM6 3v1h1V3z",
  ],
  food: ["#ffb070", "M1 0h1v3h1V0h1v4H3v5H2V4H1zM6 0h2v5H7v4H6z"],
  album: [
    "#ffcf8a",
    "M0 0h9v4H0zM1 1v2h2V1zM4 1v2h1V1zM6 1v2h2V1zM0 5h9v4H0zM1 6v2h1V6zM3 6v2h3V6zM7 6v2h1V6z",
  ],
  juke: ["#ff7a9a", "M3 1h5v6H7V3H4v5H3v1H1V8H0V7h1V6h2zM6 6h1v3H4V8h1V6z"],
  menu: [
    "#a1f5ec",
    "M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2zM5 3H4v1H3v2h1V5h1V4h1V3z",
  ],
  how: ["#fff4e0", "M1 2h7v1h1v4H6V6H3v1H0V3h1zM2 4h1v1H2zM6 4h1v1H6z"],
  cards: ["#ff9ae0", "M0 1h5v1h1v7H1V8H0zM1 2v5h1V2zM6 0h2v1h1v6H8v1H7V1H6z"],
  photo: ["#ffd9a8", "M3 1h3v1h3v6H0V2h3zM3 4v2h1v1h1V6h1V4H5V3H4v1z"],
}
export const Mark = ({ id, size = 27 }: { id: string; size?: number }) => {
  const [ink, d] = art[id] ?? art.menu
  return (
    <svg
      viewBox="0 0 9 9"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden
    >
      <path fill={ink} fillRule="evenodd" d={d} />
    </svg>
  )
}
export const gear: { id: string; name: string; line: string }[] = [
  { id: "map", name: "Map", line: "Go anywhere" },
  { id: "progress", name: "Progress", line: "Grades, finds and what’s left" },
  { id: "store", name: "Store", line: "Outfits, pets, moves" },
  { id: "album", name: "Collections", line: "Everything there is to find" },
  { id: "cards", name: "Cards", line: "Packs, decks and somebody to play" },
  { id: "wear", name: "Outfits", line: "What you have on" },
  { id: "shop", name: "Garage", line: "Rides, paint and parts" },
  { id: "arms", name: "Armory", line: "Blasters" },
  { id: "juke", name: "Jukebox", line: "My playlists" },
]
export const send = (detail: string) =>
  dispatchEvent(new CustomEvent("explore", { detail }))
// The bag in the corner of every mode.
export function PackKey({ name = "Pack" }: { name?: string }) {
  return (
    <button
      className="packKey"
      aria-label="Your pack: map, outfits, garage and shops"
      onClick={() => {
        document.exitPointerLock?.()
        send("pack")
      }}
    >
      <svg
        viewBox="0 0 10 11"
        width={20}
        height={22}
        shapeRendering="crispEdges"
        aria-hidden
      >
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M4 0h2v1h1v1h1v1h1v8H1V3h1V2h1V1h1zM4 2h2V1H4zM3 4v1h4V4zM3 7v2h4V7z"
        />
      </svg>{" "}
      <span>{name}</span>
    </button>
  )
}
