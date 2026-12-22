"use client"
import { requestedTool } from "./Pixel"
import { ChapterTitle } from "./Sprite"
import { Crowd } from "./Stages"
import { Feature } from "./Work"
import { useState, useRef, useEffect } from "react"
import dynamic from "next/dynamic"
import { motion, useReducedMotion } from "framer-motion"
import Image from "next/image"
import {
  ArrowUpRight,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  Play,
} from "./icons"
import { projects, passions } from "../portfolio/data"
import { Arrows, Switcher } from "./Career"
const Hub = dynamic(() => import("../portfolio/GitHubDashboard"), {
  ssr: false,
  loading: () => <p role="status">Loading tools…</p>,
})
const galleryKeys = [
  "slidecentral",
  "ice-dodo",
  "cityscape",
  "slashercrush",
  "portfolio",
  "more",
]
const tabs = [
  "SlideCentral",
  "Ice Dodo",
  "Cityscape",
  "SlasherCrush",
  "Portfolio",
  "More builds",
]
const blurbs = [
  "From a club announcement to a fullscreen slideshow. Walk through the original project screens.",
  "I redesigned the interface, shipped 17 levels and made a trailer for a game with more than 600,000 users.",
  "The Java project that inspired this site. I randomized the buildings, checked for overlaps and animated the window lights.",
  "A Halloween match-three game. I adjusted move limits and board goals to make each level more challenging.",
  "My portfolio before the skyline. These screenshots show how the interface changed as I learned to build for the web.",
  "From a maze solver in Java to a talking calculator on a Raspberry Pi, these experiments took me beyond browser apps.",
]
export default function Projects() {
  // SlideCentral has its own card above, so the gallery opens on the next one.
  const [index, set] = useState(1),
    [pos, move] = useState(0),
    [details, show] = useState(false)
  const modal = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null)
  const item = projects[index],
    media = item.images[pos],
    reduce = useReducedMotion()
  const change = (i: number) => {
    set(i)
    move(0)
    show(false)
  }
  useEffect(() => {
    function openGallery() {
      // Links from before this section was renamed.
      if (location.hash === "#playground") {
        location.replace("#projects")
        return
      }
      const match = galleryKeys.findIndex(
        (key) => location.hash === "#gallery-" + key,
      )
      if (match < 0) return
      change(match)
      setTimeout(
        () =>
          document
            .getElementById("gallery")
            ?.scrollIntoView({ block: "start" }),
        60,
      )
    }
    openGallery()
    window.addEventListener("hashchange", openGallery)
    return () => window.removeEventListener("hashchange", openGallery)
  }, [])
  const step = (n: number) =>
    move((p) => (p + n + item.images.length) % item.images.length)
  function picture(big: boolean) {
    return (
      <motion.div
        className="shot"
        key={media.src + (big ? "full" : "")}
        initial={reduce ? false : { opacity: 0.3, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.32 }}
        drag={media.isVideo ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.13}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) > 50) step(info.offset.x < 0 ? 1 : -1)
        }}
      >
        {media.isVideo ? (
          <video
            aria-label={media.alt}
            controls
            playsInline
            preload="none"
            poster={index === 2 ? "/madison.png" : "/imgs/icedodo/icedodo1.png"}
            src={media.src}
          />
        ) : (
          <Image
            src={media.src}
            alt={media.alt}
            draggable={false}
            width={1280}
            height={740}
            sizes={big ? "95vw" : "(max-width: 800px) 92vw, 56vw"}
          />
        )}
      </motion.div>
    )
  }
  return (
    <section className="chapter" id="projects">
      <ChapterTitle title="Projects" tile="play" />
      <Feature id={2} />
      <div id="gallery" className="galleryTop" />
      <Switcher
        label="Project gallery"
        items={tabs}
        selected={index}
        change={(i) => {
          change(i)
          if (location.hash.startsWith("#gallery-")) {
            history.replaceState(
              history.state,
              "",
              "#gallery-" + galleryKeys[i],
            )
          }
        }}
      />
      <div
        className="showcase"
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).tagName === "VIDEO") return
          if (e.key === "ArrowLeft") step(-1)
          if (e.key === "ArrowRight") step(1)
        }}
      >
        <div ref={stage} className="jumbotron">
          <div className="ledBoard" aria-hidden>
            <p key={index}>
              {[0, 1, 2].map((n) => (
                <span key={n}>Now showing: {item.title}</span>
              ))}
            </p>
          </div>
          <div className="frame">
            {picture(false)}
            <button
              className="enlarge"
              aria-label="Expand media"
              onClick={() => {
                stage.current?.querySelector("video")?.pause()
                modal.current?.showModal()
              }}
            >
              <Maximize2 size={18} />
            </button>
          </div>
          <Crowd cheer={index + ":" + pos} />
          <div className="caption">
            <span>
              {media.isVideo ? (
                <>
                  <Play size={13} /> {media.alt}
                </>
              ) : (
                media.description
              )}
            </span>
            <Arrows
              index={pos}
              count={item.images.length}
              label="slide"
              change={move}
            />
          </div>
        </div>
        <div className="archiveCopy" key={index}>
          <h3>{item.title}</h3>
          <p>{blurbs[index]}</p>
          <ul className="ingredients">
            {item.stack?.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <button
            className="textControl"
            aria-expanded={details}
            onClick={() => show(!details)}
          >
            {details ? "− Hide details" : "+ Project details"}
          </button>
          {details && (
            <ul>
              {item.bullets.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          {index === 2 && (
            <a href="#studio" className="caseLink">
              Inspect this skyline <ArrowUpRight />
            </a>
          )}
          {index === 0 && (
            <a href="/work/slidecentral" className="caseLink">
              Build a slide <ArrowUpRight />
            </a>
          )}
        </div>
        <dialog
          className="viewer"
          aria-label={item.title + " media"}
          ref={modal}
          onClose={() => modal.current?.querySelector("video")?.pause()}
        >
          <button
            aria-label="Close media"
            onClick={() => modal.current?.close()}
          >
            <X />
          </button>
          {picture(true)}
          <div className="caption">
            <span>{media.description}</span>
            <Arrows
              index={pos}
              count={item.images.length}
              label="fullscreen slide"
              change={move}
            />
          </div>
        </dialog>
      </div>
    </section>
  )
}
export function Tools() {
  const [mount, ready] = useState(false)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          ready(true)
          observer.disconnect()
        }
      },
      { rootMargin: "400px" },
    )
    observer.observe(ref.current!)
    function openRequestedTool() {
      if (!requestedTool()) return
      ready(true)
      ref.current?.scrollIntoView({ block: "start" })
    }
    openRequestedTool()
    window.addEventListener("hashchange", openRequestedTool)
    return () => {
      observer.disconnect()
      window.removeEventListener("hashchange", openRequestedTool)
    }
  }, [])
  return (
    <section ref={ref} className="chapter toolsArea" id="tools">
      <ChapterTitle title="Live tools" tile="tools" />
      {mount ? (
        <Hub />
      ) : (
        <button className="textControl" onClick={() => ready(true)}>
          Open terminal, GitHub, Spotify, LinkedIn and chat
        </button>
      )}
    </section>
  )
}
export function Photos() {
  const [pos, set] = useState(0),
    reduce = useReducedMotion()
  const order = [1, 2, 7, 0, 3, 4, 5, 6, 8, 9, 10, 11]
  const change = (n: number) => set((pos + n + order.length) % order.length)
  const photo = passions[order[pos]]
  return (
    <div className="photoStory">
      <div className="pile">
        {[2, 1, 0].map((offset) => {
          const p = passions[order[(pos + offset) % order.length]]
          return (
            <motion.div
              key={p.title}
              className="print"
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{
                rotate: offset === 2 ? -7 : offset === 1 ? 6 : -2,
                scale: 1 - offset * 0.055,
                opacity: 1,
                y: offset * -7,
                x: 0,
              }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              drag={offset === 0 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.4}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 48)
                  change(info.offset.x < 0 ? 1 : -1)
              }}
            >
              <Image
                width={480}
                height={410}
                sizes="(max-width: 740px) 80vw, 370px"
                src={p.imageSrc}
                alt={offset ? "" : p.title}
                draggable={false}
              />
              <span>{p.title}</span>
            </motion.div>
          )
        })}
      </div>
      <div className="photoCaption">
        <button aria-label="Previous interest" onClick={() => change(-1)}>
          <ChevronLeft />
        </button>
        <p key={pos} aria-live="polite">
          {photo.description}
        </p>
        <button aria-label="Next interest" onClick={() => change(1)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
