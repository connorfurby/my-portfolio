"use client"
import Image from "next/image"
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { kinds, pois, type Kind } from "./atlas"
import { ArrowLeft, Check, Play, Shuffle, X } from "./icons"
import { caught, today } from "./hunt"
import {
  games,
  goalsAt,
  gameOf,
  letter,
  levelNow,
  markOf,
  reached,
  report,
  titles,
  TOP,
  twistAt,
  twists,
} from "./ladder"
import { Stars } from "./Levels"
import { headline, live } from "./live"
import {
  along,
  clock,
  corners,
  everything,
  famous,
  find,
  gradedAs,
  insides,
  nth,
  ordered,
  orders,
  picks,
  pinnedList,
  recent,
  score,
  worlds,
  type Item,
  type Order,
  type World,
} from "./menu"
import Mirror from "./Mirror"
import { doneOf, todays } from "./purse"
import { tally, trophies } from "./records"
import SceneRow from "./SceneRow"
import { ledger } from "./sums"
import { town } from "./town"
import Vista from "./Vista"
import { Balance, Curd, Level, usePurse } from "./Wallet"
import { EVENT, mine } from "./wardrobe"
import { gear, Mark } from "./kitbag"

// The front desk. Where to go is down the side, what somebody owns is along the
// bottom, and the big screen at the top shows whatever is being looked at.
// The big screen gets the big picture. Everything else is drawn from small ones.
const Shot = ({ id, big }: { id: string; big?: boolean }) => (
  <Image
    src={"/imgs/explore/" + (big ? "" : "s/") + id + ".webp"}
    width={832}
    height={468}
    unoptimized
    loading="lazy"
    alt=""
  />
)
const Sign = ({ d }: { d: string }) => (
  <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
    <path d={d} fillRule="evenodd" />
  </svg>
)
const art = {
  home: "M4 0h1v1h1v1h1v1h1v1h1v1H8v4H5V6H4v3H1V5H0V4h1V3h1V2h1V1h1z",
  all: "M1 2h7v1h1v4H7V6H2v1H0V3h1zM2 4h1v1H2zM6 4h1v1H6z",
  places: "M3 0h3v1h1v1h1v3H7v1H6v1H5v2H4V7H3V6H2V5H1V2h1V1h1zM4 3v1h1V3z",
  bag: "M3 0h3v1h1v1h1v1h1v6H0V3h1V2h1V1h1zM4 1v1h1V1zM2 5v2h5V5z",
  you: "M3 0h3v4H3zM1 5h7v4H1z",
  pin: "M4 0h1v2h1v1h3v1H8v1H7v2h1v2H6V8H3v1H1V7h1V5H1V4H0V3h3V2h1z",
}
const tint = (ink: string) => ({ "--ink": ink }) as CSSProperties
const say = (n: number) => n.toLocaleString("en-US")
const inkOf = (it: Item) =>
  [...worlds, ...corners].find((w) => w.items.includes(it))?.ink ?? "#ffcf8a"
// Ten squares, one for each level, brighter with every star.
const Steps = ({ id }: { id: string }) => {
  const m = markOf(id),
    far = reached(id)
  return (
    <i
      className="hubSteps"
      role="img"
      aria-label={
        m.n ? `Level ${far} of ${TOP}, grade ${letter(m.r)}` : "Not played yet"
      }
    >
      {Array.from({ length: TOP }, (_, i) => (
        <i key={i} data-s={m.s[i] ?? 0} data-now={i + 1 === far} />
      ))}
    </i>
  )
}
let last = "home"
export default function ExploreMenu({
  can,
  sky,
  start,
  turnSky,
  close,
}: {
  can: boolean
  sky: boolean
  start: (what: string) => void
  turnSky: () => void
  close: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLDivElement>(null),
    seek = useRef<HTMLInputElement>(null),
    soon = useRef(0)
  const [at, turn] = useState(last),
    [sheet] = useState(tally),
    [look, dress] = useState(mine),
    [word, type] = useState(""),
    [seen] = useState(recent.read),
    [pins, pinUp] = useState(pinnedList.read),
    [by, sort] = useState<Order>("all"),
    [kind, only] = useState<Kind | "all">("all"),
    // What the big screen shows: whatever was last pointed at.
    [on, show] = useState<string | null>(null),
    p = usePurse()
  useEffect(() => {
    box.current?.showModal()
    box.current?.focus()
    const redo = () => dress(mine())
    addEventListener(EVENT, redo)
    const wait = soon
    return () => {
      removeEventListener(EVENT, redo)
      clearTimeout(wait.current)
    }
  }, [])
  const go = (to: string) => {
    last = to
    turn(to)
    type("")
    show(null)
    sort("all")
    clearTimeout(soon.current)
    page.current?.scrollTo({ top: 0 })
  }
  const prizes = useMemo(() => trophies(sheet), [sheet]),
    have = prizes.filter((v) => v.now >= v.goal).length,
    all = useMemo(() => pois().filter((v) => v.kind !== "bike"), []),
    marks = useMemo(report, []),
    whole = useMemo(() => ledger().all, []),
    hit = word.trim().toLowerCase(),
    is = (v: { name: string; line: string }) =>
      (v.name + " " + v.line).toLowerCase().includes(hit),
    here = [...worlds, ...corners].find((w) => w.id === at),
    marksOf = useMemo(
      () =>
        famous.flatMap((id): Item[] => {
          const v = all.find((v) => v.id === id)
          return v
            ? [
                {
                  id: "at:" + id,
                  name: v.name,
                  line: v.line,
                  go: "roam:at-" + id,
                  shot: "at-" + id,
                },
              ]
            : []
        }),
      [all],
    ),
    list = (ids: string[]) =>
      ids
        .map((id) => find(id) ?? marksOf.find((v) => v.id === id))
        .filter((v): v is Item => !!v),
    front = list(
      seen.length
        ? picks[Math.floor(Date.now() / 864e5) % picks.length]
        : ["roam", "ride", "tour"],
    ),
    again = list(seen),
    held = list(pins),
    jobs = todays(),
    note = today()
  const open = (it: Item) => {
      recent.keep([it.id, ...seen.filter((v) => v !== it.id)].slice(0, 8))
      if (it.go) start(it.go)
    },
    surprise = () => {
      const fun = (hit || !here ? worlds : [here])
        .flatMap((w) => w.items)
        .filter((i) => i.go)
      open(fun[Math.floor(Math.random() * fun.length)])
    },
    barred = (it: Item) =>
      !can && !/^(mural|radio|juke|ask|job|built)$/.test(it.id),
    // A moment's thought, so crossing the page doesn't flick through everything.
    peek = (id: string) => {
      clearTimeout(soon.current)
      soon.current = window.setTimeout(() => show(id), 110)
    },
    pin = (id: string) => {
      const next = pins.includes(id)
        ? pins.filter((v) => v !== id)
        : [id, ...pins].slice(0, 24)
      pinUp(next)
      pinnedList.keep(next)
    }
  const card = (it: Item) => {
    const id = gradedAs(it.id),
      m = id ? markOf(id) : null,
      got = score(it.id, sheet),
      inside = (
        <>
          <Shot id={it.shot ?? it.id} />
          <b>{it.name}</b>
          <span>{it.line}</span>
          {id && m ? (
            <u>
              <Steps id={id} />
              {m.n > 0 && <em>{letter(m.r)}</em>}
            </u>
          ) : (
            got && <u>{got}</u>
          )}
        </>
      )
    return (
      <div
        key={it.id}
        className="hubCard"
        style={tint(inkOf(it))}
        data-on={on === it.id}
        onPointerEnter={(e) => e.pointerType === "mouse" && peek(it.id)}
        onPointerLeave={() => clearTimeout(soon.current)}
        onFocus={() => peek(it.id)}
      >
        {it.href ? (
          <a href={it.href}>{inside}</a>
        ) : (
          <button disabled={barred(it)} onClick={() => open(it)}>
            {inside}
          </button>
        )}
        <button
          className="hubPin"
          aria-pressed={pins.includes(it.id)}
          aria-label={`Pin ${it.name}`}
          onClick={() => pin(it.id)}
        >
          <Sign d={art.pin} />
        </button>
      </div>
    )
  }
  const row = (name: string, items: Item[], more?: ReactNode) =>
    items.length > 0 && (
      <section className="hubRow">
        <h3>
          {name} {more}
        </h3>
        <div className="hubStrip">{items.map(card)}</div>
      </section>
    )
  // The big screen.
  const stage = (it: Item, side?: ReactNode) => {
    const id = gradedAs(it.id),
      game = id ? gameOf(id) : undefined,
      m = id ? markOf(id) : null,
      l = id ? levelNow(id) : 1,
      goals = game ? goalsAt(game, l) : null,
      extra = game ? twistAt(game, l) : [],
      got = score(it.id, sheet)
    return (
      <section className="hubStage" style={tint(inkOf(it))}>
        <div className="hubScreen" key={it.id}>
          <Vista id={it.shot ?? it.id} />
        </div>
        <div className="hubTold">
          <h3>{it.name}</h3>
          <p>{it.line}</p>
          {id && m && goals && game ? (
            <>
              <p className="hubRank">
                <Steps id={id} />
                {m.n
                  ? `Level ${l}, ${titles(m.r).toLowerCase()}`
                  : "Level 1 of 10"}
              </p>
              <p className="hubGoals">
                {goals.map((v, i) => (
                  <span key={i}>
                    <Stars n={i + 1} size={9} />{" "}
                    {game.words?.[i] ??
                      say(v) + (game.unit ? " " + game.unit : "")}
                  </span>
                ))}
                {extra.map((t) => (
                  <span key={t}>{twists[t][0]}</span>
                ))}
              </p>
            </>
          ) : (
            got && <p className="hubRank">{got}</p>
          )}
          {it.href ? (
            <a className="hubGo" href={it.href}>
              Open
            </a>
          ) : (
            <button
              className="hubGo"
              disabled={barred(it)}
              onClick={() => open(it)}
            >
              <Play size={16} />
              {game ? "Play" : "Go"}
              {m && m.b > 0 && <small>Best {say(m.b)}</small>}
            </button>
          )}
        </div>
        {side}
      </section>
    )
  }
  const tile = (w: World) => {
    const v = along(w)
    return (
      <button
        key={w.id}
        className="hubTile"
        style={tint(w.ink)}
        onClick={() => go(w.id)}
      >
        <Shot big id={w.shot} />
        <span>
          <Sign d={w.art} />
          <b>{w.name}</b>
          <small>{w.line}</small>
        </span>
        {v.games > 0 && (
          <i aria-hidden>
            <i style={{ width: (v.played / v.games) * 100 + "%" }} />
          </i>
        )}
        {v.games > 0 && (
          <em>
            {v.played} of {v.games} played
          </em>
        )}
      </button>
    )
  }
  const placeRows = (which: typeof all) =>
    (Object.keys(kinds) as Kind[]).map((k) => {
      const some = which.filter((v) => v.kind === k)
      return (
        some.length > 0 && (
          <section
            key={k}
            className="hubRow hubDoors"
            style={tint(kinds[k].ink)}
          >
            <h3>
              {kinds[k].name} <small>{some.length}</small>
            </h3>
            <div>
              {some.map((v) => (
                <button
                  key={v.id}
                  disabled={!can}
                  title={v.line}
                  onClick={() => start("roam:at-" + v.id)}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </section>
        )
      )
    })
  // One lot of games under its own name.
  const lot = (id: string, name: string, items: Item[], ink: string) => (
    <section key={id} className="hubLot" style={tint(ink)}>
      <h3>
        {name} <small>{items.length}</small>
      </h3>
      <div className="hubGrid">{items.map(card)}</div>
    </section>
  )
  const sorter = (items: Item[]) => {
    const shown = ordered(items, by)
    return (
      <>
        {items.some((i) => gradedAs(i.id)) && (
          <div className="hubSort" role="group" aria-label="Show">
            {orders.map(([id, name]) => (
              <button
                key={id}
                aria-pressed={by === id}
                onClick={() => {
                  sort(id)
                  show(null)
                }}
              >
                {name} <small>{ordered(items, id).length}</small>
              </button>
            ))}
          </div>
        )}
        {by === "all" && !here ? (
          worlds.map((w) => lot(w.id, w.name, w.items, w.ink))
        ) : by === "all" && here?.groups ? (
          here.groups.map((g) => lot(g.name, g.name, g.items, here.ink))
        ) : shown.length ? (
          <div className="hubGrid">
            {shown.map(card)}
            {here?.id === "see" && (
              <div className="hubCard" style={tint(here.ink)}>
                <button
                  role="switch"
                  aria-checked={sky}
                  disabled={!can}
                  onClick={turnSky}
                >
                  <Shot id="sky" />
                  <b>True sky</b>
                  <span>
                    The sun, moon, stars and weather over Madison this minute.
                  </span>
                  <u>{sky ? "On" : "Off"}</u>
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="hubNone">
            {by === "new"
              ? "You’ve played every one of these. Go after the stars."
              : "Play something here once and it will turn up in this list."}
          </p>
        )}
      </>
    )
  }
  const things = (
    <>
      {gear.map((g) => (
        <button
          key={g.id}
          disabled={!can && g.id === "map"}
          onClick={() => {
            if (g.id === "map") box.current?.close()
            start(g.id)
          }}
        >
          <Mark id={g.id} size={27} />
          <b>{g.name}</b>
          <span>{g.line}</span>
        </button>
      ))}
      <button onClick={() => start("pack:how")}>
        <Mark id="how" size={27} />
        <b>Controls</b>
        <span>Every key and thumb</span>
      </button>
    </>
  )
  const news = headline(live.now?.game),
    out = live.fleet.length,
    others = town.others.length
  const now = (news || out > 0 || others > 0) && (
    <div className="hubNow exploreNow">
      <h3>In Madison right now</h3>
      {news && (
        <p>
          <b>{news.top}</b> {news.under}
        </p>
      )}
      {out > 0 && (
        <p>
          <b>
            {out} real {out === 1 ? "bus is" : "buses are"} on the map.
          </b>{" "}
          Data provided under license granted by City of Madison, WI, Metro
          Transit.{" "}
          <a
            href="https://www.cityofmadison.com/metro"
            target="_blank"
            rel="noreferrer"
          >
            Plan a trip on Metro
          </a>
        </p>
      )}
      {others > 0 && (
        <p>
          <b>
            {others} {others === 1 ? "other visitor is" : "others are"} here.
          </b>{" "}
          Look for them on the street, and wave.
        </p>
      )}
    </div>
  )
  const lead = (on && find(on)) || null
  const home = () => {
    const main = lead && front.includes(lead) ? lead : front[0]
    return (
      <>
        {stage(
          main,
          <div className="hubPicks">
            <h4>{seen.length ? "Today’s picks" : "New here? Start with"}</h4>
            {front.map((it) => (
              <button
                key={it.id}
                aria-pressed={it === main}
                onPointerEnter={(e) => e.pointerType === "mouse" && peek(it.id)}
                onClick={() => show(it.id)}
              >
                <Shot id={it.shot ?? it.id} />
                <b>{it.name}</b>
              </button>
            ))}
          </div>,
        )}
        <div className="hubToday">
          {can && (
            <button
              className="hubNote"
              disabled={caught()}
              onClick={() => start("roam:bucky")}
            >
              <b>
                {caught()
                  ? `You found Bucky at ${note.near}`
                  : "Bucky left a note"}
              </b>
              <span>
                {caught() ? "He moves again at midnight." : `“${note.hint}”`}
              </span>
            </button>
          )}
          <ul className="hubJobs" aria-label="Today’s jobs">
            {jobs.map((j, i) => (
              <li key={j.id} data-done={p.claimed.includes(i)}>
                <b>{j.line}</b>
                <span>
                  {p.claimed.includes(i) ? (
                    <Check size={16} />
                  ) : (
                    <>
                      {j.goal > 1 && `${doneOf(p, j)}/${j.goal} `}
                      <Curd size={14} /> {j.pay}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <button className="hubGrades" onClick={() => start("progress")}>
            <em>{whole}%</em>
            <span>
              <b>Your progress</b>
              {marks.taken
                ? `${marks.taken} of ${games.length} games, ${marks.stars} stars`
                : `${games.length} games, ten levels each`}
            </span>
          </button>
        </div>
        {row("Pinned", held)}
        {again.length > 1 && row("Jump back in", again)}
        <section className="hubRow">
          <h3>What do you want to do?</h3>
          <div className="hubTiles">{worlds.map(tile)}</div>
        </section>
        <section className="hubRow">
          <h3>Between games</h3>
          <div className="hubTiles small">{corners.map(tile)}</div>
        </section>
        <SceneRow />
        {now}
      </>
    )
  }
  const places = () => (
    <>
      <div className="hubSort" role="group" aria-label="Show">
        {(
          [
            ["all", "Everything"],
            ...(Object.keys(kinds) as Kind[])
              .filter((k) => all.some((v) => v.kind === k))
              .map((k) => [k, kinds[k].name]),
          ] as [typeof kind, string][]
        ).map(([k, name]) => (
          <button
            key={k}
            aria-pressed={kind === k}
            onClick={() => {
              only(k)
              page.current?.scrollTo({ top: 0 })
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {(kind === "all" || kind === "inside") &&
        row("Step inside", insides, <small>{insides.length}</small>)}
      {kind === "all" && row("Landmarks", marksOf)}
      {placeRows(kind === "all" ? all : all.filter((v) => v.kind === kind))}
    </>
  )
  const you = () => (
    <div className="hubSelf">
      <div className="hubFigure">
        <Mirror look={look} wide={150} high={190} spin />
        <button onClick={() => start("wear")}>Change outfit</button>
      </div>
      <div>
        <Level p={p} />
        <section className="hubRow">
          <h3>
            Trophies{" "}
            <small>
              {have} of {prizes.length}
            </small>
          </h3>
          <ul className="hubPrizes">
            {prizes
              .slice()
              .sort(
                (a, b) =>
                  Number(a.now >= a.goal) - Number(b.now >= b.goal) ||
                  b.now / b.goal - a.now / a.goal,
              )
              .map((v) => {
                const done = v.now >= v.goal
                return (
                  <li key={v.name} data-done={done}>
                    <button disabled={!can} onClick={() => start(v.go)}>
                      <b>
                        {v.name}
                        {done && <Check size={18} />}
                      </b>
                      <span>{v.line}</span>
                      <i aria-hidden>
                        <i
                          style={{
                            width: Math.min(100, (v.now / v.goal) * 100) + "%",
                          }}
                        />
                      </i>
                      <small>
                        {say(Math.min(v.now, v.goal))} of {say(v.goal)}
                      </small>
                    </button>
                  </li>
                )
              })}
          </ul>
        </section>
        <section className="hubRow">
          <h3>Race times</h3>
          <ul className="hubPrizes">
            {sheet.laps.map((l) => (
              <li key={l.id} data-done={l.place === 1}>
                <button disabled={!can} onClick={() => start("drive:" + l.id)}>
                  <b>{l.name}</b>
                  <span>
                    {l.time ? clock(l.time) : "Not raced yet"}
                    {l.place ? ", " + nth[l.place] : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <p className="hubNone">
          All of this is kept in this browser and nowhere else.
        </p>
      </div>
    </div>
  )
  const found = hit ? everything.filter(is) : [],
    spots = hit ? all.filter(is) : [],
    main =
      here && ((lead && here.items.includes(lead) && lead) || here.items[0]),
    title = hit
      ? "Search"
      : (here?.name ??
        { all: "Games", places: "Places", bag: "Things", you: "You" }[at])
  const key = (
    id: string,
    name: string,
    d: string,
    ink = "#ffcf8a",
    tail?: ReactNode,
  ) => (
    <button
      key={id}
      style={tint(ink)}
      aria-current={at === id && !hit ? "page" : undefined}
      onClick={() => go(id)}
    >
      <Sign d={d} />
      <span>{name}</span>
      {tail}
    </button>
  )
  const stars = (w: World) => {
    const v = along(w).stars
    return v ? <small>{v}</small> : null
  }
  return (
    <dialog
      className="hub"
      ref={box}
      tabIndex={-1}
      aria-label="Explore Madison"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) box.current?.close()
      }}
      onKeyDown={(e) => {
        if (e.key === "/" && !(e.target instanceof HTMLInputElement)) {
          e.preventDefault()
          seek.current?.focus()
        }
      }}
    >
      <header className="hubTop">
        <button
          className="hubYou"
          onClick={() => go("you")}
          aria-label="You, your level and your trophies"
        >
          <Mirror look={look} wide={52} high={60} zoom={1.02} />
        </button>
        <h2 data-in={title ? true : undefined}>
          {title && (
            <button aria-label="Back" onClick={() => go("home")}>
              <ArrowLeft size={18} />
            </button>
          )}
          <span>{title ?? "Explore"}</span>
        </h2>
        <label className="hubFind">
          <input
            ref={seek}
            type="search"
            aria-label="Search everything"
            value={word}
            enterKeyHint="search"
            placeholder="Search games and places"
            onChange={(e) => {
              type(e.target.value)
              page.current?.scrollTo({ top: 0 })
            }}
          />
        </label>
        <Balance />
        <button
          className="hubDice"
          disabled={!can}
          aria-label="Surprise me"
          onClick={surprise}
        >
          <Shuffle size={18} /> <span>Surprise me</span>
        </button>
        <button
          className="hubShut"
          aria-label="Close"
          onClick={() => box.current?.close()}
        >
          <X size={20} />
        </button>
      </header>
      <nav className="hubRail" aria-label="Sections">
        {key("home", "Home", art.home)}
        {key("all", "All games", art.all)}
        <h3>Games</h3>
        {worlds.map((w) => key(w.id, w.name, w.art, w.ink, stars(w)))}
        <h3>Madison</h3>
        {key("places", "Places", art.places, "#7fe0c0")}
        {corners.map((w) => key(w.id, w.name, w.art, w.ink))}
      </nav>
      <div className="hubPage" ref={page} key={hit ? "find" : at}>
        {hit ? (
          <>
            {found.length > 0 && (
              <div className="hubGrid">{found.map(card)}</div>
            )}
            {placeRows(spots)}
            {!found.length && !spots.length && (
              <p className="hubNone">
                Nothing by that name. Try a street, a boat or a building.
              </p>
            )}
          </>
        ) : here && main ? (
          <>
            {stage(main)}
            <p className="hubWhat">{here.line}</p>
            {sorter(here.items)}
          </>
        ) : at === "all" ? (
          sorter(worlds.flatMap((w) => w.items))
        ) : at === "places" ? (
          places()
        ) : at === "bag" ? (
          <div className="hubThings">{things}</div>
        ) : at === "you" ? (
          you()
        ) : (
          home()
        )}
      </div>
      <div className="hubDock" role="group" aria-label="Your things">
        {things}
      </div>
      <nav className="hubBar" aria-label="Sections">
        {key("home", "Home", art.home)}
        {key("all", "Games", art.all)}
        {key("places", "Places", art.places)}
        {key("bag", "Things", art.bag)}
        {key("you", "You", art.you)}
      </nav>
    </dialog>
  )
}
