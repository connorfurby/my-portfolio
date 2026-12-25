"use client"
import { useEffect, useRef, useState } from "react"
import { districtAt, scores, settle, tread, type District } from "./districts"
import { flight, type Track } from "./flight"

// Keeps track of where somebody has been in every mode that leaves them out in
// the city, and says so when they cross into another part of town or finish
// another quarter of one.
type News = { key: number; d: District; text: string; pay?: number }
export default function Arrivals({ on }: { on: boolean }) {
  const [news, tell] = useState<News | null>(null),
    line = useRef<News[]>([])
  useEffect(() => {
    if (!on) return
    let last = 0,
      looked = performance.now(),
      fresh = false,
      here: District | null = null,
      staying = 0,
      n = 0,
      timer = 0
    const next = () => {
      const v = line.current.shift()
      tell(v ?? null)
      timer = v ? window.setTimeout(next, v.pay ? 4600 : 3200) : 0
    }
    const say = (v: Omit<News, "key">) => {
      line.current.push({ ...v, key: n++ })
      if (!timer) next()
    }
    const track: Track = () => {
      const now = performance.now(),
        free = flight.free
      if (!free || free.room || now - last < 240) return
      last = now
      const [x, , z] = free.on ?? free.eye
      // From high up everything is only scenery.
      if (free.eye[1] > 90) return
      if (tread(x, z, z < -420 ? 80 : 42)) fresh = true
      const d = districtAt(x, z)
      staying = d && d !== here ? staying + 1 : 0
      // Not for clipping a corner.
      if (d && staying > 5) {
        const first = !here
        here = d
        staying = 0
        if (!first) {
          const s = scores().list.find((v) => v.d === d)
          say({ d, text: s ? `${s.all}% explored` : d.line })
        }
      }
      if (fresh && now - looked > 7000) {
        looked = now
        fresh = false
        for (const w of settle())
          say({
            d: w.d,
            text:
              w.mark === 100 ? "All of it, finished" : `${w.mark}% explored`,
            pay: w.pay,
          })
      }
    }
    flight.tracks.add(track)
    return () => {
      flight.tracks.delete(track)
      clearTimeout(timer)
      line.current = []
      tell(null)
    }
  }, [on])
  if (!news) return null
  return (
    <p className="arrival" key={news.key} role="status">
      <b style={{ color: news.d.ink }}>{news.d.name}</b>
      <span>{news.text}</span>
    </p>
  )
}
