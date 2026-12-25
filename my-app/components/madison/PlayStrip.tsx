import Image from "next/image"
import { Mark, send } from "./kitbag"

// On the landing page: straight into the city without scrolling a thing.
const ways = [
  ["roam", "Walk", "roam"],
  ["v-moped", "Drive", "drive:moped"],
  ["c-jetski", "Jet ski", "craft:jetski"],
  ["c-plane", "Fly", "craft:plane"],
  ["defend", "Defend", "defend"],
  ["fight", "Snowballs", "fight"],
] as const
export default function PlayStrip() {
  return (
    <div className="playStrip" role="group" aria-label="Play in the city">
      <button className="playMap" onClick={() => send("map")}>
        <Mark id="map" size={27} />
        <b>Map</b>
      </button>
      {ways.map(([shot, name, go]) => (
        <button key={go} onClick={() => send(go)}>
          <Image
            src={"/imgs/explore/s/" + shot + ".webp"}
            width={104}
            height={58}
            unoptimized
            loading="lazy"
            alt=""
          />
          <b>{name}</b>
        </button>
      ))}
      <button className="playMap" onClick={() => send("menu")}>
        <Mark id="menu" size={27} />
        <b>All of it</b>
      </button>
      <button className="playMap" onClick={() => send("pack:how")}>
        <Mark id="how" size={27} />
        <b>Controls</b>
      </button>
    </div>
  )
}
