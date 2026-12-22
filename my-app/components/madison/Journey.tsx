"use client"
import { useEffect } from "react"

const track = [
  ".railway",
  ".chapter>h2",
  ".projectCopy",
  ".theater",
  ".careerStage",
  ".skillBody",
  ".showcase",
  ".photoStory",
  ".aboutGrid>div:first-child",
  ".school",
  ".toolsArea",
  "#contact",
  ".case article",
  ".demo",
  ".nextCase",
].join(",")
const clamp = (n: number) => Math.min(1, Math.max(0, n))
export default function Journey({ path }: { path: string }) {
  useEffect(() => {
    const html = document.documentElement
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const nodes = new Set<HTMLElement>()
    let frame = 0
    // Phones scroll on their own thread, so anything tied to the scroll position
    // trails by a frame there. Those only get the slow drift.
    const touch = matchMedia("(hover: none)")
    const held = new WeakMap<HTMLElement, [number, number]>()
    function move() {
      frame = 0
      if (html.dataset.motion !== "on") return
      const H = innerHeight
      const entries = Array.from(nodes, (el) => ({
        el,
        rect: el.getBoundingClientRect(),
      }))
      for (const { el, rect } of entries) {
        const distance = H - rect.top
        const arrival =
          1 - clamp(distance / Math.min(H * 0.44, rect.height * 0.6 + 115))
        const progress = clamp(distance / (H + rect.height))
        const goal = [touch.matches ? 0 : arrival, progress - 0.5],
          was = held.get(el)
        const next = goal.map((g, i) =>
          was && Math.abs(g - was[i]) > 0.0015
            ? was[i] + (g - was[i]) * 0.22
            : g,
        ) as [number, number]
        held.set(el, next)
        if (was && next[0] === was[0] && next[1] === was[1]) continue
        el.style.setProperty("--inlet", next[0].toFixed(4))
        el.style.setProperty("--drift", next[1].toFixed(4))
        if (next[0] !== goal[0] || next[1] !== goal[1]) queue()
      }
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(move)
    }
    function pref() {
      let enabled = !media.matches
      try {
        enabled = enabled && localStorage.getItem("motion") !== "off"
      } catch {}
      html.dataset.motion = enabled ? "on" : "off"
      queue()
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement
          if (e.isIntersecting) nodes.add(el)
          else nodes.delete(el)
          el.classList.toggle("inFrame", e.isIntersecting)
        }
        queue()
      },
      { rootMargin: "100px 0px" },
    )
    document.querySelectorAll(track).forEach((el) => observer.observe(el))
    const resize =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(queue) : null
    resize?.observe(document.body)
    function sparks(e: MouseEvent) {
      if (
        html.dataset.motion !== "on" ||
        !e.detail ||
        !(e.target instanceof Element) ||
        !e.target.closest(
          ".primary,.arrows button,.switcher button,.simulate,.contactRow button,.photoCaption button,.tone,.film button,.pin,.choice button,.steps button",
        )
      )
        return
      if (!Element.prototype.animate) return
      for (let i = 0; i < 8; i++) {
        const dot = document.createElement("i"),
          a = (i * Math.PI) / 4,
          r = 24 + (i % 2) * 13
        dot.className = "sparkBit"
        dot.style.left = e.clientX + "px"
        dot.style.top = e.clientY + "px"
        dot.style.background = ["var(--iris)", "#ffb38c", "#fff6c7"][i % 3]
        document.body.append(dot)
        const burst = dot.animate(
          [
            { transform: "scale(1.4)" },
            {
              transform:
                "translate(" +
                Math.round(Math.cos(a) * r) +
                "px," +
                Math.round(Math.sin(a) * r + 9) +
                "px) scale(0)",
            },
          ],
          { duration: 390, easing: "cubic-bezier(.12,.7,.29,1)" },
        )
        burst.oncancel = burst.onfinish = () => dot.remove()
      }
    }
    pref()
    window.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    window.addEventListener("scenechange", queue)
    document.addEventListener("click", sparks)
    media.addEventListener("change", pref)
    return () => {
      observer.disconnect()
      resize?.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
      window.removeEventListener("scenechange", queue)
      document.removeEventListener("click", sparks)
      media.removeEventListener("change", pref)
    }
  }, [path])
  return null
}
