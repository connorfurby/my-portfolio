"use client"
import type { ReactNode } from "react"

// The four places somebody's things live, and a way straight from one to the
// next. Each opens the same way as it would from the front desk.
const rooms = [
  {
    id: "wear",
    name: "Wardrobe",
    d: "M3 0h1v1h1V0h1v1h2v1h1v3H7v4H2V5H0V2h1V1h2z",
  },
  {
    id: "store",
    name: "Store",
    d: "M0 0h9v2H8v1H7V2H6v1H5V2H4v1H3V2H2v1H1V2H0zM1 4h7v5H6V6H4v3H1z",
  },
  {
    id: "arms",
    name: "Armory",
    d: "M0 2h1V1h6v1h2v2H7v1H4v1H3v3H1V5H0z",
  },
  {
    id: "shop",
    name: "Garage",
    d: "M2 1h5v2h1v1h1v3H8v1H6V7H3v1H1V7H0V4h1V3h1zM3 2v2h3V2z",
  },
]
export default function Swap({ at, leave }: { at: string; leave: () => void }) {
  return (
    <nav className="swap" aria-label="Your things">
      {rooms.map((r) => (
        <button
          key={r.id}
          aria-current={at === r.id ? "page" : undefined}
          onClick={() => {
            if (at === r.id) return
            leave()
            // Once the last one has let go of the page.
            setTimeout(
              () => dispatchEvent(new CustomEvent("explore", { detail: r.id })),
              30,
            )
          }}
        >
          <Glyph d={r.d} />
          {r.name}
        </button>
      ))}
    </nav>
  )
}
export const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
    <path d={d} fillRule="evenodd" />
  </svg>
)
// The pictures down the side of a rack.
export const rackArt: Record<string, string> = {
  Outfits: "M3 0h3v2H3zM1 2h7v1h1v2H7v1H2V5H0V3h1zM2 6h5v3H5V7H4v2H2z",
  Body: "M3 0h3v3H3zM2 3h5v1h1v3H7V5H6v4H5V6H4v3H3V5H2v2H1V4h1z",
  Hair: "M2 0h5v1h1v1h1v6H7V4H6V3H3v1H2v4H0V2h1V1h1z",
  Face: "M1 1h7v7H1zM2 3v1h1V3zM6 3v1h1V3zM3 6v1h3V6z",
  Hats: "M2 1h5v4h2v2H0V5h2zM3 4v1h3V4z",
  Tops: "M2 1h1v1h3V1h1v1h2v3H7v3H2V5H0V2h2z",
  Bottoms: "M2 0h5v2h1v7H5V4H4v5H1V2h1z",
  Back: "M3 0h3v1h1v1h1v7H1V2h1V1h1zM3 4v2h3V4z",
  Hands: "M2 1h1v3h1V0h1v4h1V1h1v4h1V4h1v2H8v2H7v1H3V8H2z",
  Trail: "M0 4h1v1H0zM2 6h1v1H2zM3 3h1v1H3zM5 5h1v1H5zM6 1h3v3H6z",
  Training: "M0 3h1V2h2v2h3V2h2v1h1v3H8v1H6V5H3v2H1V6H0z",
  today: "M4 0h1v3h3v1H6v2h1v3H6V8H5V7H4v1H3v1H2V6h1V4H1V3h3z",
  fits: "M2 1h1v1h3V1h1v1h2v3H7v3H2V5H0V2h2z",
  pet: "M0 1h2v2h1v2h4V4h1V2h1v4H8v3H7V7H3v2H2V6H1V4H0z",
  hat: "M2 1h5v4h2v2H0V5h2zM3 4v1h3V4z",
  face: "M1 1h7v7H1zM2 3v1h1V3zM6 3v1h1V3zM3 6v1h3V6z",
  back: "M3 0h3v1h1v1h1v7H1V2h1V1h1zM3 4v2h3V4z",
  hand: "M2 1h1v3h1V0h1v4h1V1h1v4h1V4h1v2H8v2H7v1H3V8H2z",
  trail: "M0 4h1v1H0zM2 6h1v1H2zM3 3h1v1H3zM5 5h1v1H5zM6 1h3v3H6z",
  mood: "M4 0h2v2h2v1H6v2h1v4H6V6H4v3H3V5H2V4H1V2h1v1h2z",
  room: "M4 0h1v1h1v1h1v1h1v1h1v1H8v4H5V6H4v3H1V5H0V4h1V3h1V2h1V1h1z",
  who: "M3 0h3v3H3zM2 3h5v1h1v3H7V5H6v4H5V6H4v3H3V5H2v2H1V4h1z",
  Blasters: "M0 2h1V1h6v1h2v2H7v1H4v1H3v3H1V5H0z",
  Parts: "M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2zM3 3v3h3V3z",
  Upgrade: "M4 0h1v1h1v1h1v1h1v1h1v1H6v4H3V5H0V4h1V3h1V2h1V1h1z",
  Throw: "M4 0h2v1h1v1H5v1h2v1h1v3H7v1H6v1H3V8H2V7H1V4h1V3h2z",
  Wear: "M1 0h2v1h3V0h2v5H7v2H6v1H5v1H4V8H3V7H2V5H1z",
  Visitors:
    "M2 0h1v1h3V0h1v1h1v2h1v3H8v1H7v2H6V7H3v2H2V7H1V6H0V3h1V1h1zM2 3v2h2V3zM5 3v2h2V3z",
  Corps: "M4 0h1v2h1v1h3v1H8v1H7v2h1v2H6V8H3v1H1V7h1V5H1V4H0V3h3V2h1z",
}
export function Rung({ id, children }: { id: string; children: ReactNode }) {
  return (
    <>
      {rackArt[id] && <Glyph d={rackArt[id]} />}
      <span>{children}</span>
    </>
  )
}
// What something cost says how rare it is.
export const rank = (price: number) =>
  price >= 600
    ? "gold"
    : price >= 340
      ? "epic"
      : price >= 180
        ? "rare"
        : "plain"
