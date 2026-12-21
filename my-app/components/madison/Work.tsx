"use client"
import { ChapterTitle } from "./Sprite"
import { useState, useRef } from "react"
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useInView,
} from "framer-motion"
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  BookOpen,
  FileSearch,
  HeartPulse,
  UserRound,
  CalendarDays,
  Users,
  Monitor,
  RotateCcw,
} from "lucide-react"
import { stories } from "./stories"
const signals = [
  ["Student check-in", "“Can someone check in with me today?”", UserRound],
  ["Request flagged", "A student asked for a conversation.", HeartPulse],
  ["Support queue", "Assigned to the student support team.", Users],
  ["Acknowledged", "A staff member claimed the request.", Check],
] as const
const events = [
  ["Robotics Club", "Build a rover", "Friday • Room 102"],
  ["Design Club", "Poster workshop", "Monday • Art studio"],
  ["Chess Club", "Blitz tournament", "Tuesday • Library"],
]
function Preview({ id }: { id: number }) {
  const [stage, set] = useState(0),
    [selected, choose] = useState(0)
  const [heading, body, Icon] = signals[stage]
  const [name, topic, date] = events[selected]
  const reduce = useReducedMotion()
  const source = selected
    ? "The venue shall provide two microphones and one projector."
    : "The club shall notify the venue fourteen days before the event."
  return (
    <div className="productWindow">
      <div className="windowBar">
        <i />
        <i />
        <i />
        <span>
          {["Student support", "Research workspace", "Campus display"][id]}
        </span>
      </div>
      {id === 0 ? (
        <div className="flow">
          <div className="rail">
            {signals.map(([t, , Symbol], index) => (
              <button
                key={t}
                aria-label={t}
                aria-pressed={index === stage}
                onClick={() => set(index)}
                className={index <= stage ? "lit" : ""}
              >
                <Symbol size={19} />
              </button>
            ))}
            <motion.div
              animate={{ scaleX: stage / 3 }}
              transition={{ duration: reduce ? 0 : 0.38 }}
            />
          </div>
          <div className="readout" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={stage}
                initial={{ opacity: 0, x: reduce ? 0 : 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduce ? 0 : -12 }}
                transition={{ duration: reduce ? 0 : 0.16 }}
              >
                <strong>
                  <Icon size={18} />
                  {heading}
                </strong>
                <p>{body}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <button className="simulate" onClick={() => set((stage + 1) % 4)}>
            {["Send check-in", "Route request", "Acknowledge", "Replay"][stage]}
            {stage === 3 ? <RotateCcw /> : <ArrowRight />}
          </button>
        </div>
      ) : id === 1 ? (
        <div className="research">
          <label>
            <BookOpen size={18} /> Sample event agreement
          </label>
          <div className="paper">
            <b>{selected ? "§ 4.3   Equipment" : "§ 2.1   Notice"}</b>
            <br />
            <span className={stage ? "marked" : ""}>{source}</span>
          </div>
          <div className="choice">
            {["Notice period", "Equipment"].map((q, i) => (
              <button
                key={q}
                aria-pressed={selected === i && stage > 0}
                onClick={() => {
                  choose(i)
                  set(1)
                }}
              >
                <FileSearch size={16} />
                {q}
              </button>
            ))}
          </div>
          <p aria-live="polite" key={selected + ":" + stage}>
            {stage
              ? selected
                ? "§ 4.3 · The venue supplies two microphones and a projector."
                : "§ 2.1 · Give the venue 14 days’ notice."
              : "Choose a topic to locate its source."}
          </p>
        </div>
      ) : (
        <div className="billboard">
          <div className={"sign sign" + selected}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selected}
                initial={{ y: reduce ? 0 : 25, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ opacity: 0, y: reduce ? 0 : -15 }}
                transition={{ duration: reduce ? 0 : 0.18 }}
              >
                <span>
                  <Monitor size={15} />
                  {name}
                </span>
                <b>{topic}</b>
                <span>
                  <CalendarDays size={15} />
                  {date}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="choice">
            {events.map(([n], i) => (
              <button
                key={n}
                aria-pressed={i === selected}
                onClick={() => choose(i)}
              >
                {n.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
function Feature({ id }: { id: number }) {
  const ref = useRef<HTMLElement>(null),
    seen = useInView(ref, { once: true, margin: "0px 0px -7% 0px" }),
    reduce = useReducedMotion()
  const s = stories[id]
  return (
    <article
      ref={ref}
      className={"project f" + id + " " + (seen ? "entered" : "")}
    >
      <div className="projectCopy">
        <div className="signalLine" aria-hidden>
          <span>0{id + 1}</span>
          <svg
            viewBox="0 0 184 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              pathLength="1"
              d={
                [
                  "M0 12H32L38 7L44 17L51 2L59 22L65 12H91L97 8L102 15L108 12H183",
                  "M0 12H33V6H60V18H45V12H79V4H111V20H95V12H183",
                  "M0 12H26V3H50V21H26V12H69V6H85V18H69V12H102V9H110V15H102V12H183",
                ][id]
              }
            />
          </svg>
        </div>
        <h3 style={{ viewTransitionName: s.slug }}>{s.name}</h3>
        <p>{s.intro}</p>
        <p className="result">
          {
            [
              "500+ students reached · ~95% faster response",
              "Six tools deployed · 100+ weekly queries",
              "Three user roles · Four development sprints",
            ][id]
          }
        </p>
        <div className="ingredients">{s.stack.slice(0, 4).join("  /  ")}</div>
        <a className="caseLink" href={"/work/" + s.slug}>
          View case study <ArrowUpRight size={18} />
        </a>
      </div>
      <motion.div
        className="theater"
        initial={false}
        animate={
          seen && !reduce
            ? { y: 0, rotateX: 0, scale: 1 }
            : {
                y: reduce ? 0 : 18,
                rotateX: reduce ? 0 : 7,
                scale: reduce ? 1 : 0.96,
              }
        }
        transition={{ type: "spring", stiffness: 124, damping: 20 }}
      >
        <Preview id={id} />
        <span className="sampleLabel">Interactive example · sample data</span>
      </motion.div>
    </article>
  )
}
export default function Work() {
  return (
    <section id="work" className="chapter">
      <ChapterTitle title="Selected work" tile="work" />
      {stories.map((s, i) => (
        <Feature key={s.slug} id={i} />
      ))}
    </section>
  )
}
