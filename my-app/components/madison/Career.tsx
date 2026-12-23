"use client"
import { ChapterTitle } from "./Sprite"
import { ChairTabs, Climb, Constellation } from "./Stages"
import { useEffect, useState, useId, useRef } from "react"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { ChevronRight, ChevronLeft, Plus, Minus, ArrowUpRight } from "./icons"
import Image from "next/image"
import {
  achievements,
  internshipEntries,
  workEntries,
  volunteerEntries,
  techClusters,
  educationProfile,
  courseworkGroups,
} from "../portfolio/data"
const groups = [[...internshipEntries].reverse(), workEntries, volunteerEntries]
export function Switcher({
  items,
  selected,
  change,
  label,
}: {
  items: string[]
  selected: number
  change: (i: number) => void
  label: string
}) {
  const id = useId(),
    reduce = useReducedMotion()
  return (
    <div className="switcher" role="group" aria-label={label}>
      {items.map((t, i) => (
        <button
          key={t}
          aria-pressed={selected === i}
          onClick={(e) => {
            change(i)
            const parent = e.currentTarget.parentElement!
            parent.scrollTo?.({
              left:
                e.currentTarget.offsetLeft -
                (parent.clientWidth - e.currentTarget.clientWidth) / 2,
              behavior: reduce ? "instant" : "smooth",
            })
          }}
        >
          {selected === i && (
            <motion.span
              layoutId={id}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 450, damping: 36 }
              }
            />
          )}
          <b>{t}</b>
        </button>
      ))}
    </div>
  )
}
export function Arrows({
  index,
  count,
  change,
  label,
}: {
  index: number
  count: number
  change: (i: number) => void
  label: string
}) {
  return (
    <div className="arrows">
      <button
        aria-label={"Previous " + label}
        onClick={() => change((index + count - 1) % count)}
      >
        <ChevronLeft size={19} />
      </button>
      <span aria-live="polite">
        {index + 1} / {count}
      </span>
      <button
        aria-label={"Next " + label}
        onClick={() => change((index + 1) % count)}
      >
        <ChevronRight size={19} />
      </button>
    </div>
  )
}
// Lets a board in the city open a section at one of its tabs.
function useAsked(what: string, go: (n: number) => void) {
  useEffect(() => {
    const show = (e: Event) => go((e as CustomEvent<number>).detail)
    addEventListener(what, show)
    return () => removeEventListener(what, show)
  }, [what, go])
}
// The same mark, redrawn in pixels.
export const PixelLogo = ({ src }: { src: string }) => (
  <Image
    alt=""
    className="pixelLogo"
    src={src.replace("/experience-logos/", "/imgs/pixel/logo-")}
    height={56}
    width={56}
    unoptimized
  />
)
export function Career() {
  const [group, setGroup] = useState(0),
    [pos, jump] = useState(0),
    [all, toggle] = useState(false)
  const list = groups[group],
    item = list[pos],
    reduce = useReducedMotion(),
    dir = useRef(1)
  const company = group === 2 ? item.title : item.subtitle.split(" • ")[0]
  const trail = groups.flatMap((entries, g) =>
    entries.map((e) => ({
      name: (g === 2 ? e.title : e.subtitle.split(" • ")[0]).split(
        /,| [-–] /,
      )[0],
      when: (g === 2 ? e.subtitle : e.subtitle.split(" • ")[1]) || "",
    })),
  )
  const before = groups.slice(0, group).reduce((n, g) => n + g.length, 0)
  // A board in the city can ask for one role.
  useEffect(() => {
    const show = (e: Event) => {
      const [g, n] = (e as CustomEvent<[number, number]>).detail
      setGroup(g)
      jump(n)
      toggle(false)
    }
    addEventListener("role", show)
    return () => removeEventListener("role", show)
  }, [])
  const go = (i: number) => {
    dir.current = i < pos ? -1 : 1
    jump(i)
    toggle(false)
  }
  return (
    <section id="experience" className="chapter">
      <ChapterTitle title="Experience" tile="career" />
      <div className="careerBar">
        <Switcher
          items={["Internships", "Work", "Volunteer"]}
          selected={group}
          change={(i) => {
            setGroup(i)
            go(0)
          }}
          label="Experience type"
        />
        <Arrows label="role" index={pos} count={list.length} change={go} />
      </div>
      <Climb
        roles={trail}
        selected={before + pos}
        onSelect={(n) => {
          let g = 0
          while (n >= groups[g].length) n -= groups[g++].length
          dir.current = 1
          setGroup(g)
          jump(n)
          toggle(false)
        }}
      />
      <div className="careerStage">
        <motion.div
          className="rolePanel"
          key={group + ":" + pos}
          initial={reduce ? false : { opacity: 0.45, x: dir.current * 38 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.38, ease: [0.18, 0.8, 0.25, 1] }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.15}
          dragMomentum={false}
          onDragEnd={(_, info) => {
            if (Math.abs(info.offset.x) > 54)
              go(
                (pos + (info.offset.x > 0 ? -1 : 1) + list.length) %
                  list.length,
              )
          }}
        >
          <div className="roleInfo">
            <div className="org">
              {item.logoImageSrc ? (
                <PixelLogo src={item.logoImageSrc} />
              ) : (
                <b>{item.logoText}</b>
              )}
              <div>
                <h3>{company}</h3>
                <p>
                  {group === 2 ? item.subtitle : item.subtitle.split(" • ")[1]}
                </p>
              </div>
            </div>
            {group !== 2 && <h4>{item.title}</h4>}
            <p className="roleIntro">{item.summary}</p>
            <div className="roleStats">
              {item.stats?.map((t, i) => (
                <motion.span
                  key={t}
                  initial={reduce ? false : { y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.09 }}
                >
                  {t}
                </motion.span>
              ))}
            </div>
          </div>
          <div className="roleBullets">
            <ul>
              {item.bullets.slice(0, 2).map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <AnimatePresence>
              {all && (
                <motion.ul
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.27 }}
                >
                  {item.bullets.slice(2).map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
            {item.bullets.length > 2 && (
              <button
                className="textControl"
                aria-expanded={all}
                onClick={() => toggle(!all)}
              >
                {all ? <Minus /> : <Plus />}
                {all ? "Show less" : "More contributions"}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
const destinations: Record<string, string> = {
  DistrictZero: "/work/districtzero",
  "Concierge Law": "/work/concierge-law",
  "Chapter Command": "#gallery-chapter-command",
  SlideCentral: "#gallery-slidecentral",
  "Personal Portfolio Site": "#gallery-portfolio",
  "CodeBytes Camp": "#about",
  "Ice Dodo": "#gallery-ice-dodo",
  SlasherCrush: "#gallery-slashercrush",
  "Animated Cityscape": "#gallery-cityscape",
  "Additional Builds": "#gallery-more",
  "Maze Solver": "#gallery-more",
}
export function Skills() {
  const [pos, go] = useState(0),
    g = techClusters[pos]
  useAsked("route", go)
  return (
    <section id="skills" className="chapter">
      <ChapterTitle title="Technical skills" tile="skills" />
      <Switcher
        label="Skill groups"
        items={techClusters.map((c) => c.shortLabel)}
        selected={pos}
        change={go}
      />
      <div className="skillBody" key={pos}>
        <div>
          <h3>{g.title}</h3>
          <p>{g.summary}</p>
          <details className="evidence">
            <summary>How I used these skills</summary>
            {g.proofs.map((proof) => (
              <p key={proof}>{proof}</p>
            ))}
            <small>{g.focus.join(" · ")}</small>
          </details>
          <div className="examples">
            {g.projects.map((project) => (
              <a key={project} href={destinations[project] ?? "#projects"}>
                {project}
                <ArrowUpRight size={14} />
              </a>
            ))}
          </div>
        </div>
        <Constellation items={g.technologies} seed={pos + 1} />
      </div>
    </section>
  )
}
export function School() {
  const [pos, go] = useState(0),
    reduce = useReducedMotion()
  useAsked("course", go)
  const groups = [
    educationProfile.involvement,
    ...courseworkGroups.map((g) => g.items),
    Array.from(
      new Set([
        ...educationProfile.honors,
        ...achievements.filter((a) => !a.includes("GPA")),
      ]),
    ),
  ]
  return (
    <section id="education" className="chapter">
      <ChapterTitle title="Education" tile="school" />
      <div className="school">
        <div>
          <h3>University of Wisconsin–Madison</h3>
          <p>
            Junior. B.S. in Computer Science, Data Science, &amp; Mathematics
            for Programming and Computing, expected May 2029.
          </p>
          <p>Certificates in Business and African-American Studies.</p>
          <div className="academic">
            <strong>{educationProfile.highlights[0]}</strong>
            {educationProfile.highlights.slice(1).map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </div>
        <div>
          <ChairTabs
            items={["Clubs", "CS", "Math", "Breadth", "Honors"]}
            selected={pos}
            change={go}
          />
          <motion.ul
            key={pos}
            initial={reduce ? false : { opacity: 0.35, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {groups[pos].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </motion.ul>
        </div>
      </div>
    </section>
  )
}
