"use client"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import {
  courseworkGroups,
  educationProfile,
  passions,
  projects,
  techClusters,
} from "../portfolio/data"
import { flight, type Track } from "./flight"
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Mail,
} from "./icons"
import { RideSound } from "./Mixer"
import { Pixel, toolTabs } from "./Pixel"
import { ASPECT, sectionOf, stops as boards, TALL } from "./stops"
import { resume } from "./stories"
import { follow, following, openPanel, visit } from "./travel"

// Pages are drawn at one size and stretched to fit the board, corner to corner.
const WIDE = [960, 960 / ASPECT],
  UPRIGHT = [400, 400 / TALL]

// The one transform that lands a flat page on four points.
function lay(w: number, h: number, p: number[]) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = p,
    dx1 = x1 - x2,
    dy1 = y1 - y2,
    dx2 = x3 - x2,
    dy2 = y3 - y2,
    sx = x0 - x1 + x2 - x3,
    sy = y0 - y1 + y2 - y3,
    den = dx1 * dy2 - dx2 * dy1,
    g = (sx * dy2 - dx2 * sy) / den,
    k = (dx1 * sy - sx * dy1) / den
  const m = [
    (x1 - x0 + g * x1) / w,
    (y1 - y0 + g * y1) / w,
    0,
    g / w,
    (x3 - x0 + k * x3) / h,
    (y3 - y0 + k * y3) / h,
    0,
    k / h,
    0,
    0,
    1,
    0,
    x0,
    y0,
    0,
    1,
  ]
  return "matrix3d(" + m.map((v) => +v.toFixed(7)).join() + ")"
}
const role = (group: number, pos: number) => {
  dispatchEvent(new CustomEvent("role", { detail: [group, pos] }))
  openPanel("experience")
}

function Marquee() {
  return (
    <>
      <h2>Now showing: two internships</h2>
      <div className="bills">
        {(
          [
            [
              "districtzero",
              "DistrictZero",
              "Software engineer intern, since September 2024",
              "Students check in by the thousand every day. I built the alerts that tell school staff who needs a person right now.",
              ["500+ students", "95% faster response"],
            ],
            [
              "concierge-law",
              "Concierge Law",
              "Project team lead, July 2024 to June 2025",
              "I led a team of interns building six AI tools that search Illinois law and start the first draft.",
              ["100+ searches a week", "75% less research time"],
            ],
          ] as const
        ).map(([slug, name, when, line, facts]) => (
          <button key={slug} data-bill={slug} onClick={() => openPanel("work")}>
            <b>{name}</b>
            <small>{when}</small>
            <span>{line}</span>
            <em>
              {facts.map((f) => (
                <i key={f}>{f}</i>
              ))}
            </em>
          </button>
        ))}
      </div>
    </>
  )
}
function Chalkboard() {
  return (
    <>
      <h2>Before the internships</h2>
      <ul className="chalk">
        {(
          [
            [
              1,
              1,
              "Jimmy John’s",
              "I closed the busiest store in a franchise group of more than 100, and trained more than ten new people to do it too.",
            ],
            [
              2,
              0,
              "CodeBytes Camp",
              "Taught Python to more than 80 middle schoolers, and helped design a six-hour hackathon for them.",
            ],
            [
              2,
              1,
              "Schoolhouse",
              "Tutored 20 students for the SAT over two bootcamps, math and reading.",
            ],
            [
              2,
              2,
              "STEM summer camp",
              "Ran hands-on activities with special needs high schoolers.",
            ],
          ] as const
        ).map(([group, pos, name, line]) => (
          <li key={name}>
            <button onClick={() => role(group, pos)}>
              <b>{name}</b>
              <span>{line}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
const wall = [
  [
    0,
    "slidecentral",
    "/imgs/slidecentral/slcimg1.png",
    "Clubs type in an event. The school’s screens show a finished slide. A small team of us built it over seven months.",
  ],
  [
    1,
    "ice-dodo",
    "/imgs/icedodo/icedodo1.png",
    "A browser game with 600,000 players. I redrew the interface, shipped 17 levels and cut the trailer.",
  ],
  [
    2,
    "cityscape",
    "/imgs/cityscape/cityscape.png",
    "My first skyline, in Java. Random buildings, no overlaps, lights that blink on. This whole city started here.",
  ],
  [
    3,
    "slashercrush",
    "/imgs/slashercrush/scimg2.png",
    "Match-three for Halloween, with boards that get meaner every level.",
  ],
  [
    4,
    "portfolio",
    "/imgs/personalportfolio/ppimg1.png",
    "What this site looked like before it had a city in it.",
  ],
  [
    5,
    "more",
    "/imgs/github1.png",
    "A maze solver, a talking calculator on a Raspberry Pi, a mental health chatbot from a hackathon, and more.",
  ],
] as const
function Gallery() {
  const [at, hang] = useState(-1),
    [shot, turn] = useState(0)
  if (at < 0)
    return (
      <>
        <h2>
          Things I’ve built <small>Pick one off the wall</small>
        </h2>
        <div className="prints">
          {wall.map(([i, key, src]) => (
            <button
              key={key}
              onClick={() => {
                hang(i)
                turn(0)
              }}
            >
              <Image src={src} width={320} height={186} alt="" />
              <b>{projects[i].title}</b>
            </button>
          ))}
        </div>
      </>
    )
  const item = projects[at],
    [, key, , line] = wall[at],
    shots = item.images,
    media = shots[shot]
  const step = (n: number) => turn((shot + n + shots.length) % shots.length)
  return (
    <div className="taken">
      <button className="hangUp" onClick={() => hang(-1)}>
        <ChevronLeft size={18} /> Back to the wall
      </button>
      <figure>
        {media.isVideo ? (
          <video
            key={media.src}
            src={media.src}
            aria-label={media.alt}
            controls
            playsInline
            preload="none"
            poster={wall[at][2]}
          />
        ) : (
          <Image
            key={media.src}
            src={media.src}
            width={960}
            height={560}
            alt={media.alt}
          />
        )}
        <figcaption>
          <button aria-label="Previous picture" onClick={() => step(-1)}>
            <ChevronLeft size={18} />
          </button>
          <span aria-live="polite">{media.description}</span>
          <button aria-label="Next picture" onClick={() => step(1)}>
            <ChevronRight size={18} />
          </button>
        </figcaption>
      </figure>
      <div>
        <h2>{item.title}</h2>
        <p>{line}</p>
        <ul className="tags">
          {item.stack?.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <button className="go" onClick={() => follow("#gallery-" + key)}>
          More about it <ArrowUpRight size={18} />
        </button>
      </div>
    </div>
  )
}
function Scoreboard() {
  const tell = () => {
    dispatchEvent(new CustomEvent("course", { detail: 4 }))
    openPanel("education")
  }
  return (
    <>
      <h2>Season so far</h2>
      <dl className="score">
        {[
          ["4.0", "GPA at Wisconsin"],
          ["15+", "products I’ve helped ship"],
          ["600K", "players in a game I worked on"],
          ["Top 4", "at HSHacks 2024"],
        ].map(([n, what]) => (
          <div key={what}>
            <dt>{n}</dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
      <button className="crawl" onClick={tell}>
        <span>
          {[0, 1].map((n) => (
            <i key={n} aria-hidden={n > 0}>
              Wallace C. Doud Balanced Man Award · Illinois Global Scholar ·
              Academic Excellence Award ·{" "}
            </i>
          ))}
        </span>
      </button>
    </>
  )
}
function Screen() {
  return (
    <>
      <p className="letters" aria-label="Sigma Phi Epsilon">
        ΣΦΕ
      </p>
      <h2>I plan the parties. Also the contracts.</h2>
      <p>
        Vice President of Programming since October 2025. That means venues,
        buses, vendors, formals and philanthropy for a chapter of more than 50.
      </p>
      <ul className="lights">
        <li>
          <b>$25K</b> budget
        </li>
        <li>
          <b>$3K+</b> raised for charity
        </li>
        <li>
          <b>Weekly</b> events
        </li>
      </ul>
      <button className="go" onClick={() => role(1, 0)}>
        What the job takes <ArrowUpRight size={18} />
      </button>
    </>
  )
}
function Stone() {
  const [at, set] = useState(0)
  const tabs = [
    ["Now", educationProfile.involvement.slice(0, 2)],
    ...courseworkGroups.map((g, i) => [
      ["Computer science", "Math", "Everything else"][i],
      g.items.map((t) => t.split(" - ").pop()!),
    ]),
  ] as [string, string[]][]
  return (
    <>
      <h2>University of Wisconsin–Madison</h2>
      <p>
        B.S. in computer science, expected 2029, with certificates in business
        and African American studies.
      </p>
      <div className="cut">
        <div>
          <b>4.0</b>
          <span>GPA so far</span>
          <b>24</b>
          <span>credits I came in with</span>
        </div>
        <div>
          <div className="tabs" role="group" aria-label="Coursework">
            {tabs.map(([name], i) => (
              <button key={name} aria-pressed={i === at} onClick={() => set(i)}>
                {name}
              </button>
            ))}
          </div>
          <ul>
            {tabs[at][1].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
      <button className="go" onClick={() => openPanel("education")}>
        Courses, clubs and honors <ArrowUpRight size={18} />
      </button>
    </>
  )
}
const reel = [1, 2, 7, 0, 3, 4, 5, 6, 8, 9, 10, 11]
function Television() {
  const [ch, tune] = useState(0),
    photo = passions[reel[ch]]
  const step = (n: number) => {
    tune((ch + n + reel.length) % reel.length)
  }
  return (
    <div className="tube">
      <div>
        <h2>Hi, I’m Connor.</h2>
        <p>
          I’m from Naperville, Illinois. I started out drawing game levels and
          got curious about what was happening behind the screen. That turned
          into a Java skyline, then software for schools and law firms.
        </p>
        <p>
          This is my actual dorm room, down to the lava lamp. When I’m not at
          that desk I’m on a lake, on skis, or planning something for the
          chapter.
        </p>
        <button className="go" onClick={() => openPanel("about")}>
          More about me <ArrowUpRight size={18} />
        </button>
      </div>
      <figure>
        <Image
          key={photo.title}
          src={photo.imageSrc}
          width={420}
          height={360}
          alt={photo.title}
        />
        <figcaption>
          <button aria-label="Channel down" onClick={() => step(-1)}>
            <ChevronLeft size={18} />
          </button>
          <span aria-live="polite">
            Ch {ch + 1}. {photo.title}
          </span>
          <button aria-label="Channel up" onClick={() => step(1)}>
            <ChevronRight size={18} />
          </button>
        </figcaption>
      </figure>
    </div>
  )
}
const apps: Record<string, string> = {
  terminal: "Type commands at my portfolio",
  github: "What I’ve been pushing lately",
  spotify: "Three playlists, one for each mood",
  linkedin: "Posts and the longer history",
  "ai-chat": "Ask it anything about my work",
}
function Desktop() {
  return (
    <>
      <div className="menubar">
        <b>connor’s desk</b>
        <span>5 apps, all live</span>
      </div>
      <h2>Go ahead, use my computer</h2>
      <div className="apps">
        {toolTabs.map(([key, name]) => (
          <button key={key} onClick={() => follow("#tools-" + key)}>
            <Pixel name={key} />
            <b>{name}</b>
            <span>{apps[key]}</span>
          </button>
        ))}
        <a href={resume} target="_blank" rel="noreferrer">
          <Pixel name="arrow" />
          <b>Resume.pdf</b>
          <span>One page, no skyline</span>
        </a>
      </div>
    </>
  )
}
const chalkBag = [
  "#e0384a",
  "#2f7fd0",
  "#3fa878",
  "#f0b030",
  "#e8388a",
  "#7a4fc0",
]
function Routes() {
  const [at, climb] = useState(0),
    route = techClusters[at]
  return (
    <>
      <h2>
        Pick a route <small>Big holds are the ones I trust most</small>
      </h2>
      <div className="tabs" role="group" aria-label="Skill groups">
        {techClusters.map((c, i) => (
          <button
            key={c.id}
            aria-pressed={i === at}
            style={{ "--hold": chalkBag[i] } as React.CSSProperties}
            onClick={() => {
              climb(i)
            }}
          >
            {c.shortLabel}
          </button>
        ))}
      </div>
      <ul
        className="holds"
        key={at}
        style={{ "--hold": chalkBag[at] } as React.CSSProperties}
      >
        {route.technologies.slice(0, 12).map((t, i) => (
          <li
            key={t.name}
            className={t.tier}
            style={{ "--i": i } as React.CSSProperties}
          >
            <i aria-hidden />
            {t.name}
          </li>
        ))}
      </ul>
      <button
        className="go"
        onClick={() => {
          dispatchEvent(new CustomEvent("route", { detail: at }))
          openPanel("skills")
        }}
      >
        Where I’ve used these <ArrowUpRight size={18} />
      </button>
    </>
  )
}
function Raft() {
  const [copied, set] = useState(false)
  return (
    <>
      <h2>You found the raft. Say hi.</h2>
      <p>
        I’m looking for a software engineering internship, and for people who
        like building things. Full-stack products and useful AI are my favorite
        kind of trouble.
      </p>
      <div className="mailbox">
        <a href="mailto:cfurby@wisc.edu">
          <Mail /> cfurby@wisc.edu
        </a>
        <button
          aria-label="Copy email address"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText("cfurby@wisc.edu")
              set(true)
              setTimeout(() => set(false), 2600)
            } catch {}
          }}
        >
          {copied ? <Check /> : <Copy />}
          <span role="status">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div className="oars">
        <button className="go" onClick={() => openPanel("contact")}>
          Write a message <ArrowUpRight size={18} />
        </button>
        <a href="https://github.com/connorfurby">GitHub</a>
        <a href="https://www.linkedin.com/in/connorfurby/">LinkedIn</a>
        <a href={resume} target="_blank" rel="noreferrer">
          Resume
        </a>
      </div>
    </>
  )
}
const pages: Record<string, () => React.JSX.Element> = {
  internships: Marquee,
  jobs: Chalkboard,
  projects: Gallery,
  honors: Scoreboard,
  leadership: Screen,
  education: Stone,
  about: Television,
  tools: Desktop,
  skills: Routes,
  contact: Raft,
}
const short: Record<string, string> = {
  internships: "Internships",
  jobs: "Jobs",
  projects: "Projects",
  honors: "Honors",
  leadership: "Leadership",
  education: "Education",
  about: "About me",
  tools: "My desk",
  skills: "Skills",
  contact: "Say hi",
}

export default function Boards() {
  const layer = useRef<HTMLDivElement>(null),
    bar = useRef<HTMLDivElement>(null),
    [next, point] = useState(boards[0].id),
    [up, raise] = useState("")
  useEffect(() => {
    const nodes = boards.map((b) =>
        layer.current!.querySelector<HTMLElement>("#board-" + b.id)!,
      ),
      root = document.documentElement
    let shown = -1,
      size = "",
      ahead = boards[0].id
    const hide = () => {
      if (shown < 0) return
      nodes[shown].hidden = true
      nodes[shown].inert = true
      shown = -1
      delete root.dataset.reading
      raise("")
    }
    const track: Track = (engine, leg, p, opening) => {
      const read = engine?.reading(leg, p),
        i = read ? boards.findIndex((b) => b.id === read.id) : -1,
        pin = i >= 0 ? engine!.pin(boards[i].id) : null,
        riding = !!engine && opening[0] <= 0.1 && opening[1] > 0.5
      if (bar.current && bar.current.hidden === (riding && leg !== "home"))
        bar.current.hidden = !(riding && leg !== "home")
      if (riding) {
        const to = following()?.id ?? ""
        if (to !== ahead) point((ahead = to))
      }
      if (shown >= 0 && shown !== i) hide()
      if (!read || !pin || !riding) return hide()
      const el = nodes[i],
        W = layer.current!.clientWidth,
        H = layer.current!.clientHeight,
        [w, h] = pin.tall ? UPRIGHT : WIDE,
        key = w + "x" + h
      if (shown !== i) {
        shown = i
        el.hidden = false
        root.dataset.reading = boards[i].id
        raise(boards[i].id)
        size = ""
      }
      if (size !== key) {
        size = key
        el.style.width = w + "px"
        el.style.height = h + "px"
        el.classList.toggle("upright", pin.tall)
      }
      el.style.transform = lay(
        w,
        h,
        pin.points.map((v, j) => v * (j % 2 ? H : W)),
      )
      // Comes on in steps, like a sign warming up.
      const lit = Math.min(1, Math.floor(read.k * 1.35 * 5) / 5)
      el.style.opacity = String(lit)
      const ready = read.k > 0.6
      if (el.inert === ready) el.inert = !ready
    }
    flight.tracks.add(track)
    return () => {
      flight.tracks.delete(track)
      delete root.dataset.reading
    }
  }, [])
  // The rest of the page hears which section is up.
  useEffect(() => {
    dispatchEvent(new CustomEvent("stop", { detail: up ? sectionOf(up) : "" }))
  }, [up])
  return (
    <>
      <div className="boards" ref={layer}>
        {boards.map((b) => {
          const Page = pages[b.id]
          return (
            <section
              key={b.id}
              id={"board-" + b.id}
              className="board"
              aria-label={b.name}
              hidden
            >
              <Page />
            </section>
          )
        })}
      </div>
      <div className="rideBar" ref={bar} hidden>
        <RideSound />
        {next && (
          <button className="rideKey nextStop" onClick={() => visit(next)}>
            <small>Next stop</small> {short[next]}
            <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
              <path d="M0 1h9v2H8v1H7v1H6v1H5v1H4V6H3V5H2V4H1V3H0zM0 8h9v1H0z" />
            </svg>
          </button>
        )}
      </div>
    </>
  )
}
