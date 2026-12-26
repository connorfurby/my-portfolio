"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Poi } from "./atlas"
import CityMap, { type Told } from "./CityMap"
import { keep, recall } from "./finds"
import { flight } from "./flight"
import { town } from "./town"

// The city map from anywhere: the landing page, a ride, a race or the lake.
// Picking a place sets you down there on foot.
export default function MapRoom({
  start,
  close,
}: {
  start: (what: string) => void
  close: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    [found] = useState(recall)
  useEffect(() => {
    const d = box.current
    d?.showModal()
    // Escape and M both fold it up.
    const key = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === "m" &&
        !(e.target as HTMLElement).closest?.("input")
      )
        d?.close()
    }
    addEventListener("keydown", key)
    return () => removeEventListener("keydown", key)
  }, [])
  const told = useCallback((): Told => {
      const eye = flight.free?.eye ?? null,
        ride = scrollY > 60 ? flight.eye() : null,
        at = town.me
          ? [town.me.x, town.me.z]
          : eye
            ? [eye[0], eye[2]]
            : ride
              ? [ride[0], ride[1]]
              : [-1180, -60]
      return {
        x: at[0],
        z: at[1],
        yaw: ride && !eye ? Math.atan2(ride[2] - at[0], ride[3] - at[1]) : 0,
        way: null,
        goal: null,
        others: town.others.map((w): [number, number] => [w.x, w.z]),
      }
    }, []),
    go = (p: Poi) => {
      box.current?.close()
      setTimeout(() => start("roam:at-" + p.id), 30)
    }
  const play = (p: Poi) => {
    box.current?.close()
    keep(found.add(p.id))
    setTimeout(() => start(p.go!), 30)
  }
  return (
    <dialog
      className="mapRoom"
      ref={box}
      onClose={close}
      aria-label="Map of Madison"
    >
      <div className="roam mapOnly">
        <CityMap
          wide
          told={told}
          found={found}
          target={null}
          jump={go}
          play={play}
          close={() => box.current?.close()}
        />
      </div>
    </dialog>
  )
}
