"use client"
import Image from "next/image"
import { useEffect, useState } from "react"
import type { Bit } from "./engine"
import { empty, speedboat } from "./models"
import { garage, type Ride } from "./rides"
import { builds, dress, TUNED, unlit, type Build } from "./tuning"
import { still } from "./Turntable"

// Little pictures of vehicles, each drawn once and kept. A few are drawn at a
// time, so opening the garage never holds up the city.
const kept = new Map<string, string>(),
  line: (() => void)[] = []
let running = false
const work = () => {
  const from = performance.now()
  while (line.length && performance.now() - from < 6) line.shift()!()
  if (line.length) requestAnimationFrame(work)
  else running = false
}
const soon = (f: () => void) => {
  line.push(f)
  if (running) return
  running = true
  requestAnimationFrame(work)
}
const WIDE = 120,
  HIGH = 72
export function picture(ride: Ride, build: Build, dark: boolean) {
  const key = ride + (dark ? "?" : "") + JSON.stringify(build),
    had = kept.get(key)
  if (had) return had
  const c = document.createElement("canvas")
  c.width = WIDE
  c.height = HIGH
  let bits = unlit(
    dress(ride, empty(ride === "boat" ? speedboat : garage[ride].bits), build),
  )
  if (dark)
    bits = bits.map((b): Bit => {
      const k = [...b] as unknown as Bit
      // Its outline, with a little of its shape left in.
      k[6] = 0x4a3f78
      k[7] = 0
      return k
    })
  still(c, bits, 0.8)
  const url = c.toDataURL()
  if (kept.size > 400) kept.clear()
  kept.set(key, url)
  return url
}
export default function RideStill({
  ride,
  build,
  dark = false,
}: {
  ride: Ride
  // What it has on. Without one, whatever was last saved.
  build?: Build
  dark?: boolean
}) {
  const [src, set] = useState(""),
    [n, again] = useState(0),
    stamp = build && JSON.stringify(build)
  useEffect(() => {
    if (stamp) return
    const redo = () => again((v) => v + 1)
    addEventListener(TUNED, redo)
    return () => removeEventListener(TUNED, redo)
  }, [stamp])
  useEffect(() => {
    let on = true
    soon(() => {
      if (!on) return
      set(
        picture(ride, stamp ? JSON.parse(stamp) : (builds()[ride] ?? {}), dark),
      )
    })
    return () => {
      on = false
    }
  }, [ride, stamp, dark, n])
  return src ? (
    <Image
      className="rideStill"
      src={src}
      width={WIDE}
      height={HIGH}
      unoptimized
      alt=""
    />
  ) : (
    <i className="rideStill" aria-hidden />
  )
}
