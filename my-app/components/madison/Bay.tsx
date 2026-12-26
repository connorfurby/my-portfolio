"use client"
import { garage, inGames } from "./rides"
import RideStill from "./RideStill"

// On the card before a game with a vehicle in it: what it's played in, as it stands
// in the garage right now, and the way there.
export default function Bay({ game }: { game: string }) {
  const ride = inGames[game.replace(/^craft-/, "")]
  if (!ride) return null
  return (
    <section className="bayDoor">
      <h3>Your ride</h3>
      <button
        onClick={() =>
          dispatchEvent(new CustomEvent("explore", { detail: "shop:" + ride }))
        }
      >
        <RideStill ride={ride} />
        <span>
          <b>{garage[ride].name}</b>
          <small>Paint it and dress it up in the garage</small>
        </span>
      </button>
    </section>
  )
}
