"use client"
import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { season, type Season } from "./Stages"
import { sceneFrame, skyFrame, VIEW_W, VIEW_H, type SceneName } from "./scenery"
const prints: Record<SceneName, string> = {
  state: "/imgs/campus/state.png",
  bascom: "/imgs/campus/bascom.png",
  observatory: "/imgs/campus/observatory.png",
  randall: "/imgs/campus/randall.png",
  terrace: "/imgs/campus/terrace.png",
  carillon: "/imgs/campus/carillon.png",
  ice: "/imgs/campus/ice.png",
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
export function Vista({ scene, mini }: { scene: SceneName; mini?: boolean }) {
  return (
    <div
      className={"vista vista-" + scene + (mini ? " mini" : "")}
      data-scene={scene}
      aria-hidden
    >
      <div className="vistaPlate">
        <Image
          width={1080}
          height={360}
          unoptimized
          src={prints[scene]}
          alt=""
        />
        <canvas width={VIEW_W} height={VIEW_H} />
      </div>
    </div>
  )
}
// The season changes from chapter to chapter, following the campus prints.
const seasons: [string, Season][] = [
  ["work", "leaves"],
  ["experience", "snow"],
  ["skills", "fireflies"],
  ["playground", "confetti"],
  ["about", "fireflies"],
  ["tools", "petals"],
  ["contact", "snow"],
]
type Layer = {
  view: HTMLElement
  ctx: CanvasRenderingContext2D
  travel: number
  burst: number
  atlas: HTMLImageElement | null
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
      skyVisible = false,
      drift = 0,
      lean = 0,
      current: Season = "none",
      coming: Season = "none",
      strength = 0
    const atlases = new Map<string, HTMLImageElement>()
    // Layers load when their section is close, then stay for the visit.
    function fetchLayers(layer: Layer) {
      const src = prints[layer.view.dataset.scene as SceneName].replace(
        ".png",
        "-layers.png",
      )
      const image = atlases.get(src) ?? new window.Image()
      const done = () => {
        layer.atlas = image
        layer.view.classList.add("ready")
        update()
      }
      if (atlases.has(src) && image.complete) return done()
      image.addEventListener("load", done, { once: true })
      if (!atlases.has(src)) image.src = src
      atlases.set(src, image)
    }
    function point(e: PointerEvent) {
      if (e.pointerType === "mouse") lean = (e.clientX / innerWidth) * 2 - 1
    }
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
      if (now - last < 30 && !dirty) {
        request()
        return
      }
      if (motion) elapsed += Math.min(0.09, (now - last) / 1000)
      drift += (lean - drift) * (motion ? 0.09 : 0)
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
        coming = "none"
        for (const [id, kind] of seasons) {
          const el = document.getElementById(id)
          if (el && el.getBoundingClientRect().top < innerHeight * 0.55)
            coming = kind
        }
        dirty = false
      }
      if (coming !== current) {
        strength -= 0.05
        if (strength <= 0) {
          current = coming
          strength = 0
        }
      } else strength = Math.min(1, strength + 0.03)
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
        if (backdrop && motion && weather() === "Stars")
          season(
            backdrop,
            current,
            sky.width,
            sky.height,
            elapsed,
            scrollY,
            strength * 0.6,
          )
      } else backdrop?.clearRect(0, 0, sky.width, sky.height)
      active.forEach(({ view, ctx, travel, burst, atlas }) => {
        if (atlas)
          sceneFrame(
            ctx,
            view.dataset.scene as SceneName,
            atlas,
            elapsed + 6,
            travel,
            motion ? drift : 0,
            motion ? elapsed - burst : -1,
          )
      })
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
            if (ctx) {
              const layer = { view, ctx, travel: 0, burst: -50, atlas: null }
              active.set(view, layer)
              fetchLayers(layer)
            }
          }
        }
        update()
      },
      { rootMargin: "240px 0px" },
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
    window.addEventListener("pointermove", point, { passive: true })
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("scenechange", update)
    document.addEventListener("visibilitychange", update)
    document.addEventListener("click", click)
    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      resize?.disconnect()
      window.removeEventListener("resize", size)
      window.removeEventListener("pointermove", point)
      window.removeEventListener("scroll", update)
      window.removeEventListener("scenechange", update)
      document.removeEventListener("visibilitychange", update)
      document.removeEventListener("click", click)
    }
  }, [path])
  return <canvas className="worldSky" ref={field} aria-hidden />
}
