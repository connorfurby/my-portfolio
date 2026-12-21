"use client"
import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { sceneFrame, skyFrame } from "./scenery"
const scenes = {
  city: "/imgs/route/city.png",
  rail: "/imgs/route/rail.png",
  signal: "/imgs/route/signal.png",
  arcade: "/imgs/route/arcade.png",
  camp: "/imgs/route/camp.png",
  beacon: "/imgs/route/beacon.png",
  dawn: "/imgs/route/dawn.png",
}
const skies = ["Stars", "Rain", "Snow"]
export function Weather() {
  const [sky, set] = useState("Stars")
  function apply(s: string) {
    set(s)
    document.documentElement.dataset.sky = s
    try {
      localStorage.setItem("shoreline-sky", s)
    } catch {}
    window.dispatchEvent(new window.Event("scenechange"))
  }
  useEffect(() => {
    try {
      const s = localStorage.getItem("shoreline-sky")
      if (s && skies.includes(s)) apply(s)
    } catch {}
  }, [])
  return (
    <div className="weatherChoice" role="group" aria-label="Weather">
      {skies.map((s) => (
        <button key={s} aria-pressed={sky === s} onClick={() => apply(s)}>
          {s}
        </button>
      ))}
    </div>
  )
}
export function Vista({ scene }: { scene: keyof typeof scenes }) {
  return (
    <div className={"vista vista-" + scene} data-scene={scene} aria-hidden>
      <div className="vistaPlate">
        <Image
          width={864}
          height={216}
          unoptimized
          src={scenes[scene]}
          alt=""
        />
        <canvas width={864} height={216} />
      </div>
      <div className="closeTrees" />
    </div>
  )
}
type Layer = {
  view: HTMLElement
  ctx: CanvasRenderingContext2D
  travel: number
  burst: number
}
export default function World({ path }: { path: string }) {
  const field = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!document.querySelector("main")) return
    const sky = field.current!,
      html = document.documentElement
    const active = new Map<HTMLElement, Layer>()
    const weather = () => html.dataset.sky || "Stars"
    let frame = 0,
      last = 0,
      dirty = true,
      elapsed = 0,
      backdrop: CanvasRenderingContext2D | null = null,
      skyVisible = false
    const moving = () => html.dataset.motion === "on"
    function request() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(paint)
    }
    function update() {
      dirty = true
      request()
    }
    function size() {
      sky.width = Math.min(840, Math.ceil(innerWidth / 2))
      sky.height = Math.ceil(innerHeight / 2)
      update()
    }
    function paint(now: number) {
      frame = 0
      if (document.hidden) return
      const motion = moving()
      if (now - last < 39 && !dirty) {
        request()
        return
      }
      if (motion) elapsed += Math.min(0.09, (now - last) / 1000)
      last = now
      if (dirty) {
        const positions = Array.from(active.values(), (layer) => ({
          layer,
          rect: layer.view.getBoundingClientRect(),
        }))
        for (const { layer, rect } of positions) {
          const value =
            (innerHeight - rect.top) / (innerHeight + rect.height) - 0.5
          layer.travel = motion ? Math.min(0.55, Math.max(-0.55, value)) : 0
          layer.view.style.setProperty("--pan", layer.travel.toFixed(4))
        }
        dirty = false
      }
      if (skyVisible || weather() !== "Stars") {
        backdrop ??= sky.getContext("2d")
        if (backdrop)
          skyFrame(
            backdrop,
            sky.width,
            sky.height,
            elapsed,
            motion ? scrollY : 0,
            weather(),
            motion ? scrollY / innerHeight : 0,
          )
      } else backdrop?.clearRect(0, 0, sky.width, sky.height)
      active.forEach(({ view, ctx, travel, burst }) =>
        sceneFrame(
          ctx,
          view.dataset.scene!,
          elapsed,
          travel,
          motion ? elapsed - burst : -1,
        ),
      )
      if (motion && (active.size || skyVisible || weather() !== "Stars"))
        request()
    }
    const io = new IntersectionObserver(
      (records) => {
        for (const { target, isIntersecting } of records) {
          const view = target as HTMLElement
          if (view.id === "home") {
            skyVisible = !isIntersecting
            continue
          }
          if (!isIntersecting) active.delete(view)
          else {
            const ctx = view.querySelector("canvas")?.getContext("2d")
            if (ctx) active.set(view, { view, ctx, travel: 0, burst: -50 })
          }
        }
        update()
      },
      { rootMargin: "50px" },
    )
    const home = document.querySelector("#home")
    skyVisible = !home
    if (home) io.observe(home)
    document.querySelectorAll(".vista").forEach((el) => io.observe(el))
    function click(e: MouseEvent) {
      if (!(e.target instanceof Element) || !moving()) return
      const vista =
        e.target.closest(".vista") ||
        e.target.closest(".chapter")?.querySelector(".vista")
      const layer = active.get(vista as HTMLElement)
      if (layer) layer.burst = elapsed
    }
    const resize =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update)
    resize?.observe(document.body)
    size()
    window.addEventListener("resize", size)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("scenechange", update)
    document.addEventListener("visibilitychange", update)
    document.addEventListener("click", click)
    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      resize?.disconnect()
      window.removeEventListener("resize", size)
      window.removeEventListener("scroll", update)
      window.removeEventListener("scenechange", update)
      document.removeEventListener("visibilitychange", update)
      document.removeEventListener("click", click)
    }
  }, [path])
  return <canvas className="worldSky" ref={field} aria-hidden />
}
