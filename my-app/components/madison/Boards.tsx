"use client"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import {
  courseworkGroups,
  educationProfile,
  projects,
  techClusters,
} from "../portfolio/data"
import { flight, type Track } from "./flight"
import { gallery, print } from "./gallery"
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Mail,
} from "./icons"
import { Mark, send } from "./kitbag"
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

// Everything pictured on a board is redrawn in pixels by scripts/pixelize.py.
function Art({
  src,
  w,
  h,
  alt = "",
  className = "",
}: {
  src: string
  w: number
  h: number
  alt?: string
  className?: string
}) {
  return (
    <Image
      src={"/imgs/pixel/" + src + ".png"}
      width={w}
      height={h}
      alt={alt}
      className={"px " + className}
      unoptimized
    />
  )
}
// Loose letters on a rail. The words are read once, not letter by letter.
function Letters({ children }: { children: string }) {
  return (
    <span className="signRail">
      <span className="spoken">{children}</span>
      <span aria-hidden>
        {children.split(" ").map((word, i) => (
          <span key={i}>
            {word.split("").map((ch, j) => (
              <i key={j}>{ch}</i>
            ))}
          </span>
        ))}
      </span>
    </span>
  )
}

const bills = [
  [
    "districtzero",
    "district-zero",
    "DistrictZero",
    ["Software engineer intern", "Sep 2024 to Mar 2026"],
    "Thousands of student check-ins a day. I built the alarm that finds the one who needs a person right now.",
    [
      ["500+", "students"],
      ["95%", "faster help"],
    ],
  ],
  [
    "concierge-law",
    "concierge-law",
    "Concierge Law",
    ["AI project team lead", "Jul 2024 to Jun 2025"],
    "I led 5+ interns building six AI tools that know Illinois law. Lawyers got their afternoons back.",
    [
      ["100+", "searches a week"],
      ["75%", "less research"],
    ],
  ],
] as const
function Marquee() {
  return (
    <>
      <h2>
        <Letters>NOW SHOWING</Letters>
        <Letters>TWO INTERNSHIPS</Letters>
      </h2>
      <div className="bills">
        {bills.map(([slug, logo, name, when, line, facts]) => (
          <button key={slug} data-bill={slug} onClick={() => openPanel("work")}>
            <span className="bill">
              <Art src={"logo-" + logo} w={44} h={44} />
            </span>
            <b>{name}</b>
            <small>
              {when.map((w) => (
                <i key={w}>{w} </i>
              ))}
            </small>
            <span>{line}</span>
            <em>
              {facts.map(([n, what]) => (
                <i key={what}>
                  <b>{n}</b> {what}
                </i>
              ))}
              <ArrowUpRight size={22} />
            </em>
          </button>
        ))}
      </div>
    </>
  )
}

const chores = [
  [
    1,
    1,
    "jimmy-johns",
    "Jimmy John’s",
    ["Shift lead and closing manager", "Nov 2023 to Aug 2026"],
    "I closed the top-selling store out of more than a hundred. On a good day that’s $10,000 of sandwiches, and the floor still has to get mopped.",
    ["50+ coworkers", "10+ people trained", "100% on food safety"],
  ],
  [
    2,
    0,
    "codebytes",
    "CodeBytes Camp",
    ["Volunteer leader", "25+ hours"],
    "Taught Python to more than 80 middle schoolers, then helped design a six-hour hackathon so they could show off.",
    ["80+ students", "Python", "One loud hackathon"],
  ],
  [
    2,
    1,
    "schoolhouse",
    "Schoolhouse",
    ["SAT tutor", "25+ hours"],
    "Two bootcamps of math and reading with 20 students. The best part is the pause right before somebody gets it.",
    ["20 students", "2 bootcamps"],
  ],
  [
    2,
    2,
    "special-needs-stem-camp",
    "STEM summer camp",
    ["Volunteer leader", "15 hours"],
    "Hands-on science with special needs high schoolers. If a plan didn’t fit the room, we changed the plan.",
    ["Hands-on", "Every kind of learner"],
  ],
] as const
function Chalkboard() {
  const [at, pick] = useState(0),
    [group, pos, , name, when, line, tally] = chores[at]
  return (
    <>
      <h2>Where I learned to show up</h2>
      <div className="magnets" role="group" aria-label="Jobs and volunteering">
        {chores.map(([, , logo, who], i) => (
          <button key={who} aria-pressed={i === at} onClick={() => pick(i)}>
            <span>
              <Art src={"logo-" + logo} w={44} h={44} />
            </span>
            {who}
          </button>
        ))}
      </div>
      <div className="chalk" key={at}>
        <b>{name}</b>
        <small>
          {when.map((w) => (
            <i key={w}>{w}</i>
          ))}
        </small>
        <p>{line}</p>
        <ul>
          {tally.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      <button className="go" onClick={() => role(group, pos)}>
        The whole story <ArrowUpRight size={18} />
      </button>
    </>
  )
}

function Gallery() {
  const [at, hang] = useState(-1),
    [shot, turn] = useState(0)
  if (at < 0)
    return (
      <>
        <h2>
          Things I’ve built <small>Take one off the wall</small>
        </h2>
        <div className="prints">
          {gallery.map(({ key, tab }, i) => (
            <button
              key={key}
              onClick={() => {
                hang(i)
                turn(0)
              }}
            >
              <Art src={"art-" + key} w={176} h={104} />
              <b>{tab}</b>
            </button>
          ))}
        </div>
      </>
    )
  const item = projects[at],
    { key, wall, link, go } = gallery[at],
    shots = item.images,
    media = shots[shot]
  const step = (n: number) => turn((shot + n + shots.length) % shots.length)
  return (
    <div className="taken">
      <div className="hangBar">
        <button className="hangUp" onClick={() => hang(-1)}>
          <ChevronLeft size={18} /> Back to the wall
        </button>
        <button
          className="hangUp"
          onClick={() => {
            hang((at + 1) % gallery.length)
            turn(0)
          }}
        >
          Next one <ChevronRight size={18} />
        </button>
      </div>
      <figure>
        {media.isVideo ? (
          <video
            key={media.src}
            src={media.src}
            aria-label={media.alt}
            controls
            playsInline
            preload="none"
            poster={print(key)}
          />
        ) : (
          <Image
            key={media.src}
            src={media.src}
            width={960}
            height={560}
            alt={media.alt}
            className={media.src.includes("/pixel/") ? "px" : undefined}
            unoptimized={media.src.includes("/pixel/")}
          />
        )}
        <figcaption>
          {shots.length > 1 && (
            <button aria-label="Previous picture" onClick={() => step(-1)}>
              <ChevronLeft size={18} />
            </button>
          )}
          <span aria-live="polite">{media.description}</span>
          {shots.length > 1 && (
            <button aria-label="Next picture" onClick={() => step(1)}>
              <ChevronRight size={18} />
            </button>
          )}
        </figcaption>
      </figure>
      <div className="placard">
        <h2>{item.title}</h2>
        <p>{wall}</p>
        <ul className="tags">
          {item.stack?.slice(0, 6).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="oars">
          <button className="go" onClick={() => follow("#gallery-" + key)}>
            More about it <ArrowUpRight size={18} />
          </button>
          {link?.startsWith("http") && (
            <a href={link} target="_blank" rel="noreferrer">
              {go!.replace("Visit ", "")}
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

const honors = [
  "Wallace C. Doud Balanced Man Award",
  "Illinois Global Scholar",
  "Academic Excellence Award",
  "College and Career Pathway Endorsement in IT",
]
function Scoreboard() {
  const tell = () => {
    dispatchEvent(new CustomEvent("course", { detail: 4 }))
    openPanel("education")
  }
  return (
    <>
      <h2>Furby, junior, Naperville, Ill.</h2>
      <dl className="score">
        {[
          ["4.0", "GPA at Wisconsin", "main"],
          ["15+", "products I’ve helped ship"],
          ["600K", "players in a game I worked on"],
          ["600+", "profiles in Chapter Command"],
          ["Top 4", "at HSHacks 2024"],
        ].map(([n, what, main]) => (
          <div key={what} className={main}>
            <dt>{n}</dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
      <button className="crawl" onClick={tell}>
        <span>
          {[0, 1].map((n) => (
            <i key={n} aria-hidden={n > 0}>
              {honors.map((h) => (
                <b key={h}>{h}</b>
              ))}
            </i>
          ))}
        </span>
      </button>
    </>
  )
}

function Screen() {
  const [at, set] = useState(0)
  return (
    <>
      <div className="stage" key={at}>
        {at ? (
          <Art
            src="art-chapter-command"
            w={176}
            h={104}
            className="slideDemo"
          />
        ) : (
          <p className="letters" aria-label="Sigma Phi Epsilon">
            ΣΦΕ
          </p>
        )}
        <div>
          <h2>
            {at
              ? "So I wrote us some software"
              : "Chapter president. I live here."}
          </h2>
          <p>
            {at
              ? "Chapter Command replaced the spreadsheets and the group chats. It finds recruits, checks people in at the door and keeps the books, and its AI agents have to ask before they touch anything."
              : "I came in planning the parties and the contracts behind them. Now I lead more than 60 people at 237 Langdon, and I’m the chapter’s founding software engineer."}
          </p>
        </div>
      </div>
      <ul className="lights">
        {(at
          ? [
              ["600+", "profiles"],
              ["80+", "permissions"],
              ["9", "workspaces"],
            ]
          : [
              ["60+", "members"],
              ["$50K", "budget"],
              ["$8K+", "for charity"],
            ]
        ).map(([n, what]) => (
          <li key={what}>
            <b>{n}</b> {what}
          </li>
        ))}
      </ul>
      <div className="oars">
        <button className="go" onClick={() => set(1 - at)}>
          {at ? "Back to the president" : "Next slide: the software"}
          <ChevronRight size={18} />
        </button>
        {at ? (
          <a href="https://wibetasigep.com" target="_blank" rel="noreferrer">
            wibetasigep.com
          </a>
        ) : (
          <button className="second" onClick={() => role(1, 0)}>
            What the job takes
          </button>
        )}
      </div>
    </>
  )
}

function Stone() {
  const [at, set] = useState(0)
  const tabs = [
    ["Clubs", educationProfile.involvement],
    ...courseworkGroups.map((g, i) => [
      ["Computer science", "Math", "Everything else"][i],
      g.items.map((t) => t.split(" - ").pop()!),
    ]),
    ["Honors", honors],
  ] as [string, string[]][]
  return (
    <>
      <div className="relief" aria-hidden />
      <h2>University of Wisconsin–Madison</h2>
      <p>
        B.S. in Computer Science, Data Science, &amp; Mathematics for
        Programming and Computing. Certificates in Business and African-American
        Studies.
      </p>
      <div className="cut">
        <dl>
          <div>
            <dt>4.0</dt>
            <dd>GPA</dd>
          </div>
          <div>
            <dt>Jr.</dt>
            <dd>this year</dd>
          </div>
          <div>
            <dt>’29</dt>
            <dd>in May</dd>
          </div>
        </dl>
        <div>
          <div className="tabs" role="group" aria-label="Education">
            {tabs.map(([name], i) => (
              <button key={name} aria-pressed={i === at} onClick={() => set(i)}>
                {name}
              </button>
            ))}
          </div>
          <ul key={at}>
            {tabs[at][1].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
      <button className="go" onClick={() => openPanel("education")}>
        Every course and club <ArrowUpRight size={18} />
      </button>
    </>
  )
}

const reel = [
  ["volunteering", "Teaching", "“elif” to a room of middle schoolers"],
  ["watersports", "On the water", "Lake mornings beat every alarm clock"],
  ["skiing", "On the snow", "A family thing, for as long as I can remember"],
  ["family", "Family", "The people who keep everything in perspective"],
  ["running", "Running", "It clears my head and forgives nothing"],
  ["zelda", "Zelda", "Why I ever wondered how games were made"],
  ["movies", "Comics", "Good company at the wax museum"],
  ["graphicdesign", "Design", "I still draw things that never compile"],
  ["reading", "Reading", "Started early. Floor seats"],
] as const
function Television() {
  const [ch, tune] = useState(0),
    last = reel.length + 1,
    step = (n: number) => tune((ch + n + last) % last),
    [src, title, line] = reel[Math.max(0, ch - 1)]
  return (
    <div className="tube">
      <div className="picture" key={ch}>
        {ch ? (
          <Art src={"tv-" + src} w={240} h={150} alt={title} />
        ) : (
          <div className="hello">
            <Art src="me" w={96} h={96} alt="Connor Furby" />
            <div>
              <h2>Hi, I’m Connor.</h2>
              <p>
                I’m from Naperville, Illinois. I started out drawing game levels
                and got curious about what was happening behind the screen. That
                turned into a Java skyline, then software for schools, law firms
                and the house I live in.
              </p>
              <p>
                This was my dorm room last year, down to the lava lamp. Change
                the channel, there’s more on.
              </p>
            </div>
          </div>
        )}
        <span className="osd" aria-hidden>
          CH {String(ch + 1).padStart(2, "0")}
        </span>
      </div>
      <div className="remote">
        <button aria-label="Channel down" onClick={() => step(-1)}>
          <ChevronLeft size={20} />
        </button>
        <p aria-live="polite">
          {ch ? (
            <>
              <b>{title}</b> {line}
            </>
          ) : (
            <>
              <b>Tonight</b> The Connor Furby Show
            </>
          )}
        </p>
        <button aria-label="Channel up" onClick={() => step(1)}>
          <ChevronRight size={20} />
        </button>
        <button className="go" onClick={() => openPanel("about")}>
          About me <ArrowUpRight size={18} />
        </button>
      </div>
    </div>
  )
}

const apps: Record<string, string> = {
  terminal: "Type commands at my portfolio",
  github: "What I’ve been pushing lately",
  spotify: "Three playlists on tape, in a jukebox",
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
          <button
            key={key}
            onClick={() =>
              key === "spotify"
                ? dispatchEvent(new CustomEvent("explore", { detail: "juke" }))
                : follow("#tools-" + key)
            }
          >
            <Pixel name={key} />
            <b>{name}</b>
            <span>{apps[key]}</span>
          </button>
        ))}
        <a href={resume} target="_blank" rel="noreferrer">
          <Pixel name="arrow" />
          <b>Resume.pdf</b>
          <span>The one-page version of all this</span>
        </a>
      </div>
    </>
  )
}

// The order marks.png has them in.
const marks =
  "React,Next.js,TypeScript,JavaScript,Tailwind CSS,Framer Motion,shadcn/ui,Node.js,Express,PostgreSQL,Prisma,Clerk,Vercel AI SDK,Java,Python,Google Auth,Git,Blender,Unity,Raspberry Pi,Leaflet.js,GitHub,Figma,AI".split(
    ",",
  )
const alike: Record<string, string> = {
  "Vercel Deployments": "Vercel AI SDK",
  SQL: "PostgreSQL",
}
const chalkBag = [
  "#d8344a",
  "#2f74c0",
  "#2f8f66",
  "#c07a14",
  "#c8307a",
  "#6f48b4",
]
function Routes() {
  const [at, climb] = useState(0),
    route = techClusters[at],
    // Things with a mark go first, since they are the easiest to spot.
    marked = (n: string) => marks.indexOf(alike[n] ?? n),
    list = [...route.technologies]
      .sort((a, b) => +(marked(a.name) < 0) - +(marked(b.name) < 0))
      .slice(0, 12)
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
            onClick={() => climb(i)}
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
        {list.map((t, i) => {
          const m = marked(t.name)
          return (
            <li
              key={t.name}
              className={t.tier}
              style={{ "--i": i } as React.CSSProperties}
            >
              <i aria-hidden>
                {m >= 0 ? (
                  <span style={{ "--m": m } as React.CSSProperties} />
                ) : (
                  // No logo for an idea, so its initials go on the hold.
                  (t.name.match(/[A-Z]/g) ?? [t.name[0]]).slice(0, 2).join("")
                )}
              </i>
              {t.name}
            </li>
          )
        })}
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
    <div className="postcard">
      <div>
        <h2>Wish you were here.</h2>
        <p>
          I’m looking for a software engineering internship, and for people who
          like building things. Full-stack products and useful AI are my
          favorite kind of trouble.
        </p>
        <button className="go" onClick={() => openPanel("contact")}>
          Write back <ArrowUpRight size={18} />
        </button>
      </div>
      <div className="mailing">
        <p className="sender" aria-hidden>
          <b>From</b>
          Connor Furby
          <br />
          Computer science
          <br />
          Madison, Wisconsin
        </p>
        <div className="postage">
          <Art src="me" w={96} h={96} alt="Connor on a postage stamp" />
          <span aria-hidden>
            Madison, Wis. <b>2026</b>
          </span>
        </div>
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
        <a href="https://github.com/connorfurby">
          <Pixel name="github" /> connorfurby
        </a>
        <a href="https://www.linkedin.com/in/connorfurby/">
          <Pixel name="linkedin" /> in/connorfurby
        </a>
        <a href={resume} target="_blank" rel="noreferrer">
          <Pixel name="arrow" /> Resume.pdf
        </a>
      </div>
    </div>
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
    [next, point] = useState(boards[0].id)
  useEffect(() => {
    const nodes = boards.map((b) =>
        layer.current!.querySelector<HTMLElement>("#board-" + b.id)!,
      ),
      root = document.documentElement
    let shown = -1,
      size = "",
      reached = -1,
      ahead = boards[0].id
    const hide = () => {
      if (shown < 0) return
      nodes[shown].hidden = true
      nodes[shown].inert = true
      shown = -1
      delete root.dataset.reading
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
        // The bar along the top marks the last stop reached, and keeps it
        // marked on the way to the next.
        const n = to ? boards.findIndex((b) => b.id === to) : boards.length
        if (n !== reached) {
          reached = n
          dispatchEvent(
            new CustomEvent("stop", {
              detail: n > 0 ? sectionOf(boards[n - 1].id) : "",
            }),
          )
        }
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
        <button
          className="rideKey rideMap"
          aria-label="Open the map"
          onClick={() => send("map")}
        >
          <Mark id="map" size={18} />
          <span>Map</span>
        </button>
        <button className="rideKey rideOff" onClick={() => send("roam")}>
          <span>Walk here</span>
        </button>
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
