"use client"
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react"
import { rarity } from "./arms"
import Bag from "./Bag"
import { paint } from "./atlas"
import { read, won as keep_ } from "./best"
import { arrow } from "./CityMap"
import { count } from "./count"
import { flight } from "./flight"
import { StartCard } from "./GameMenu"
import { wonOne } from "./gliders"
import Hangar from "./Hangar"
import { X } from "./icons"
import { gameOf, grade, levelNow, twistAt, type Graded } from "./ladder"
import { Outcome } from "./Levels"
import {
  bitsOf,
  boxes,
  feeds,
  landings,
  lineOf,
  nameOf,
  type Feed,
} from "./loot"
import { finished, gift } from "./purse"
import { RIDERS, royale, type Royale, type Told } from "./royale"
import { still } from "./siege"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { loadTops, type Tops } from "./tops"
import Turntable from "./Turntable"
import { loadGround, type Ground } from "./walk"
import { mine } from "./wardrobe"
import { waysOf } from "./wayfinding"

// The glass in front of the last game on the 80: health, pockets, the storm and
// a map with nothing on it but places to land. The game itself is in royale.ts.
const { min, max, round, PI, hypot, floor } = Math
const kept = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const keep = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {}
}
const nth = (n: number) =>
  n +
  (n % 100 > 10 && n % 100 < 14
    ? "th"
    : (["th", "st", "nd", "rd"][n % 10] ?? "th"))
const mmss = (s: number) =>
  floor(s / 60) + ":" + String(floor(s % 60)).padStart(2, "0")
type End = {
  place: number
  g: Graded | null
  tally: ReturnType<Royale["tally"]>
  best: boolean
  pay: number
}
const thumbs =
  "Left thumb runs. Drag to look. It fires by itself when somebody is in the sights. Tap the little map for the big one."
export default function LastBus({ leave }: { leave: () => void }) {
  const [world, land] = useState<{ ground: Ground; tops: Tops | null } | null>(
      null,
    ),
    [on, go] = useState(false),
    [round_, again] = useState(0),
    [t, tell] = useState<Told | null>(null),
    [big, shout] = useState(""),
    [feed, news] = useState<{ id: number; text: string; kind: string }[]>([]),
    [auto, trigger] = useState(() => kept("madison-autofire") !== "off"),
    [first, view] = useState(() => kept("madison-view") === "first"),
    [map, open] = useState(false),
    [bag, unzip] = useState(false),
    [end, finish] = useState<End | null>(null),
    [watching, sit] = useState(false),
    [winner, crown] = useState(""),
    game = useRef<Royale | null>(null),
    small = useRef<HTMLCanvasElement>(null),
    strip = useRef<HTMLCanvasElement>(null),
    sights = useRef<HTMLDivElement>(null),
    tot = useRef<HTMLElement>(null),
    load = useRef<HTMLDivElement>(null),
    pain = useRef<HTMLDivElement>(null),
    cold = useRef<HTMLDivElement>(null),
    parts = useRef({ on, round: round_, auto, first, map, bag })
  parts.current = { on, round: round_, auto, first, map, bag }
  useEffect(() => {
    void Promise.all([loadGround(), loadTops().catch(() => null)]).then(
      ([ground, tops]) => {
        waysOf(ground)
        land({ ground, tops })
      },
    )
  }, [])
  // M is this map here, not the one with everything on it.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !parts.current.on) return
      const k = e.key.toLowerCase(),
        up = parts.current.map,
        carrying = parts.current.bag
      if (k === "i" || (carrying && k === "escape")) {
        if (!carrying && document.querySelector("dialog[open]")) return
        e.preventDefault()
        e.stopImmediatePropagation()
        if (e.repeat) return
        if (!carrying) document.exitPointerLock?.()
        open(false)
        unzip(!carrying)
        return
      }
      if (k !== "m" && !(up && (k === "escape" || k === " "))) return
      if (!up && document.querySelector("dialog[open]")) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.repeat) return
      if (!up) document.exitPointerLock?.()
      unzip(false)
      open(!up)
    }
    addEventListener("keydown", down, true)
    return () => removeEventListener("keydown", down, true)
  }, [])
  const state = useStage(
    !!world,
    (stage) => {
      const touch = matchMedia("(hover: none)").matches,
        h = still()
      let g: Royale | null = null,
        key = "",
        fire = false,
        aim = false,
        loud = 0,
        painted = 0,
        said = "",
        calls = 0,
        alive = true
      const fresh = () => {
        g?.close()
        const level = levelNow("royale"),
          twist = twistAt(gameOf("royale")!, level)
        news([])
        crown("")
        sit(false)
        open(false)
        unzip(false)
        g = royale({
          engine: stage.engine,
          ground: world!.ground,
          tops: world!.tops,
          hard: (level - 1) / 9,
          quick: twist.includes("quick"),
          gusty: twist.includes("wind"),
          look: mine(),
          first: parts.current.first,
          upright: () => innerWidth < innerHeight,
          sfx: (s) => void flight.sfx(s),
          shout: (text, long = 1200) => {
            shout(text)
            clearTimeout(loud)
            loud = window.setTimeout(() => shout(""), long)
          },
          news: (text, kind) => {
            const n = ++calls
            news((f) => [...f.slice(-3), { id: n, text, kind }])
            setTimeout(
              () => alive && news((f) => f.filter((v) => v.id !== n)),
              4600,
            )
          },
          over: (place) => {
            const own = g!
            unzip(false)
            if (place === 1) {
              wonOne()
              gift("who:champ")
            }
            count("/royale/" + (place === 1 ? "won" : "out"))
            window.setTimeout(
              () => {
                if (!alive || own !== g) return
                if (document.pointerLockElement) document.exitPointerLock()
                open(false)
                const score = own.grade(),
                  graded = grade("royale", score, level),
                  tally = own.tally(),
                  before = read("madison-best-royale"),
                  best = score > before && before > 0
                keep_("royale", score)
                finish({
                  place,
                  g: graded,
                  tally,
                  best,
                  pay: finished(
                    "royale",
                    score + tally.outs * 6 + (place === 1 ? 40 : 0),
                    "Last one off the 80",
                    best,
                    graded,
                  ),
                })
              },
              place === 1 ? 2600 : 1900,
            )
          },
          ended: (name) => crown(name),
        })
        game.current = g
        // To try things out on a machine at home.
        if (location.hostname === "localhost") Object.assign(window, { lb: g })
        fire = aim = false
      }
      return {
        key(k) {
          if (!g || !parts.current.on) return
          if (/^[1-5]$/.test(k)) g.hold(Number(k) - 1)
          else if (k === "q") g.last()
          else if (k === "r") g.reload()
          else if (k === "e") g.use()
          else if (k === "f") g.drop()
          else if (k === "h") g.heal()
          else if (k === "g") g.lob()
          else if (k === " ") {
            // Held, it's the handbrake.
            if (g.driving()) return
            g.jump()
          } else if (k === "c") {
            const s = stage.steer()
            g.dash(s.x, s.y)
          } else if (k === "y") flip()
          else if (k === "aim") aim = !aim
          else return
          return true
        },
        press: (down) => void (fire = down),
        second: (down) => void (aim = down),
        frame(dt) {
          const q = parts.current,
            want = String(q.round)
          if (want !== key) {
            key = want
            finish(null)
            fresh()
            if (q.on) g!.begin()
          }
          if (!g) return
          // The map doesn't stop the bus. Everything else does.
          const busy = stage.busy() && !q.map,
            d = stage.drag(),
            s = stage.steer(),
            z = stage.zoom(),
            m = g.marks(),
            shut = busy || q.map,
            // Hands in the bag: they can still run, but not look or fire.
            full = shut || q.bag,
            fine = (touch ? 0.0062 : 0.0024) * (1 - m.ads * 0.45)
          if (Math.abs(z) > 0.14 && !touch && !full) g.next(z > 0 ? -1 : 1)
          h.x = shut ? 0 : s.x
          h.y = shut ? 0 : s.y
          h.turn = full ? 0 : d.x * fine
          h.tip = full ? 0 : d.y * fine * 0.85
          h.fire =
            !full &&
            (g.driving() ? stage.held.has(" ") : fire || stage.held.has("fire"))
          h.aim = aim && !full
          h.run = stage.held.has("shift") || (touch && s.y > 0.92)
          h.touch = touch
          h.auto = touch && q.auto && !full
          stage.view(g.frame(busy ? 0.0001 : Math.min(dt, 0.05), h))
          const el = sights.current
          if (el) {
            el.dataset.on = String(m.who)
            el.dataset.soft = String(m.soft)
            el.dataset.hit = String(m.hit)
            el.dataset.weak = String(m.weak)
            el.dataset.out = String(m.out)
            el.dataset.ads = String(m.ads > 0.6)
            const sum = m.dealt ? String(m.dealt) : ""
            if (tot.current && tot.current.textContent !== sum)
              tot.current.textContent = sum
            el.style.setProperty(
              "--gap",
              Math.min(46, 5 + m.wide * innerHeight * 0.9).toFixed(1) + "px",
            )
          }
          if (load.current) {
            load.current.hidden = m.load < 0
            ;(load.current.firstElementChild as HTMLElement).style.width =
              (max(0, m.load) * 100).toFixed(1) + "%"
          }
          if (cold.current)
            cold.current.style.opacity = String(
              round(min(1, m.chill * 0.7) * 50) / 50,
            )
          if (pain.current) {
            const from = g.pain()
            pain.current.style.opacity = from === null ? "0" : "1"
            if (from !== null)
              pain.current.style.setProperty("--from", from.toFixed(2) + "rad")
          }
          painted++
          if (painted % 2 === 0) compass(strip.current, g)
          if (painted % 3 === 0) little(small.current, g)
          if (painted % 5) return
          const next = g.told(),
            text = JSON.stringify(next)
          if (text !== said) {
            said = text
            tell(next)
          }
        },
        stop() {
          alive = false
          clearTimeout(loud)
          g?.close()
          game.current = null
        },
      }
    },
    leave,
  )
  const flip = () => {
      const one = !parts.current.first
      view(one)
      keep("madison-view", one ? "first" : "third")
      game.current?.view(one)
    },
    begin = () => {
      again((n) => n + 1)
      finish(null)
      go(true)
      count("/royale")
    },
    back = () => {
      go(false)
      finish(null)
      again((n) => n + 1)
    }
  const g = game.current,
    playing = on && !end && !!t && /^(bus|air|ground)$/.test(t.phase),
    down = playing && t.phase === "ground",
    hands = down && !t.car,
    item = t?.slots[t.slot]
  return (
    <Stage
      title={
        state === "ready"
          ? playing
            ? t.where || (t.phase === "ground" ? "Between stops" : "The 80")
            : "The 80, all stops"
          : "Waiting for the 80"
      }
      line={
        playing
          ? t.phase === "bus"
            ? "Next stop: your choice"
            : `Level ${levelNow("royale")}`
          : undefined
      }
      leave={leave}
      play={{
        name: "Last one off the 80",
        keys: "royale",
        thumbs,
        live: playing && !map && !bag,
        again: begin,
        choose: back,
      }}
      pad={playing && t.phase !== "bus" && !map}
      right={
        !playing || map || bag
          ? undefined
          : t.phase === "bus"
            ? [{ k: " ", name: "Jump", big: true }]
            : t.phase === "air"
              ? [
                  { k: " ", name: t.glide ? "Cut it" : "Glider", big: true },
                  { k: "shift", name: "Drop" },
                ]
              : t.car
                ? [
                    { k: " ", name: "Slide", big: true },
                    { k: "shift", name: "Boost" },
                    { k: "e", name: "Out" },
                  ]
                : [
                    {
                      k: "fire",
                      name:
                        item?.kind === "heal"
                          ? "Eat"
                          : item?.kind === "lob"
                            ? "Throw"
                            : "Fire",
                      big: true,
                      aim: true,
                    },
                    {
                      k: "aim",
                      name: t.reticle === "scope" ? "Scope" : "Aim",
                    },
                    { k: "c", name: "Dash" },
                    { k: " ", name: "Jump" },
                    { k: "r", name: "Reload" },
                    { k: "h", name: "Heal" },
                  ]
      }
      tools={
        <>
          <button onClick={flip}>
            {first ? "Third person" : "First person"}
          </button>
          <button
            className="forTouch"
            aria-pressed={auto}
            onClick={() => {
              trigger(!auto)
              keep("madison-autofire", auto ? "off" : "on")
            }}
          >
            {auto ? "Fire by hand" : "Fire by itself"}
          </button>
        </>
      }
    >
      {playing && (
        <div className="lb" data-phase={t.phase} data-car={!!t.car}>
          <div className="lbTop">
            <canvas ref={strip} width={320} height={34} aria-hidden />
            <p>
              <b title="Still in it">
                <Icon d="M3 0h3v3H3zM2 4h5v3H6v2H3V7H2z" />
                {t.alive}
              </b>
              <b title="Sent home">
                <Icon d="M4 0h1v3H4zM4 6h1v3H4zM0 4h3v1H0zM6 4h3v1H6zM4 4h1v1H4z" />
                {t.outs}
              </b>
              <b data-hot={t.closing || undefined}>
                <Icon d="M4 0h1v2h2v1H6v1h3v1H6v1h1v1H5v2H4V7H2V6h1V5H0V4h3V3H2V2h2z" />
                {t.closing ? "Closing " : ""}
                {mmss(t.left)}
              </b>
            </p>
            {down && (
              <small data-hot={t.outside || undefined}>
                {t.outside
                  ? "You’re in the blizzard. Get inside the ring"
                  : t.far > 0
                    ? `Next ring is ${t.far} m away`
                    : "You’re inside the next ring"}
              </small>
            )}
          </div>
          <button
            className="lbMini"
            aria-label="Open the map"
            onClick={() => open(true)}
          >
            <canvas ref={small} aria-hidden />
            <kbd className="forKeys">M</kbd>
          </button>
          <ul className="feed lbFeed" aria-live="polite">
            {feed.map((f) => (
              <li key={f.id} data-kind={f.kind}>
                {f.text}
              </li>
            ))}
          </ul>
          {t.phase === "bus" && (
            <p className="lbCue">
              <b>The 80 is over the city</b>
              <span>
                <kbd className="forKeys">Space</kbd>
                <i className="forKeys"> to jump, </i>
                <kbd className="forKeys">M</kbd>
                <i className="forKeys"> for the map</i>
                <i className="forThumbs">
                  Tap Jump over anywhere you like the look of
                </i>
              </span>
            </p>
          )}
          {t.phase === "air" && (
            <p className="lbHigh">
              <b>
                {t.high} m <small>{t.fast} mph</small>
              </b>
              <span data-hot={t.stall || undefined}>
                {t.glide
                  ? t.stall
                    ? "Too slow. Nose down"
                    : t.rising
                      ? "Warm air. Circle in it to climb"
                      : "Nose down for speed, pull up to climb"
                  : t.high > 60
                    ? "Look down and push forward to dive"
                    : "Glider opens by itself"}
              </span>
            </p>
          )}
          {hands && (
            <div
              className="holdAim"
              ref={sights}
              data-kind={t.reticle}
              aria-hidden
            >
              <i />
              <i />
              <i />
              <i />
              <b />
              <span />
              <em className="lbDealt" ref={tot} />
            </div>
          )}
          <div className="lbLoad" ref={load} hidden aria-hidden>
            <i />
          </div>
          {t.busy && (
            <div className="lbBusy">
              {t.busy.word}
              <i>
                <i style={{ width: t.busy.at * 100 + "%" }} />
              </i>
            </div>
          )}
          <div className="pain" ref={pain} aria-hidden>
            <i />
          </div>
          <div
            className="chill sting"
            data-hp={t.hp > 60 ? 3 : t.hp > 30 ? 2 : 1}
            aria-hidden
          />
          <div className="lbCold" ref={cold} aria-hidden />
          {t.near && (
            <button
              className="lbNear"
              data-key="e"
              style={
                {
                  "--rare": t.near.item
                    ? rarity[t.near.item.rare][1]
                    : "#ffcf8a",
                } as CSSProperties
              }
            >
              <kbd className="forKeys">E</kbd>
              <span>
                <b>{t.near.word}</b>
                {t.near.item && (
                  <small>
                    {rarity[t.near.item.rare][0]}
                    {t.near.item.n > 1 && t.near.item.kind !== "arm"
                      ? `, ${t.near.item.n} of them`
                      : ""}
                  </small>
                )}
              </span>
            </button>
          )}
          {down && (
            <div className="lbSelf">
              <i
                className="lbWarm"
                role="meter"
                aria-label="Warmth"
                aria-valuenow={t.warm}
              >
                <i style={{ width: t.warm + "%" }} />
                <b>{t.warm}</b>
              </i>
              <i
                className="lbHp"
                role="meter"
                aria-label="Health"
                aria-valuenow={t.hp}
                data-low={t.hp < 35 || undefined}
              >
                <i style={{ width: t.hp + "%" }} />
                <b>{t.hp}</b>
              </i>
              {t.car && (
                <p>
                  {t.car.name} <b>{t.car.kmh} mph</b> {t.car.hp}% left
                </p>
              )}
            </div>
          )}
          {hands && (
            <div className="lbKit">
              <p>
                {item?.kind === "arm" ? (
                  <>
                    <b data-low={t.ammo <= t.mag * 0.2 || undefined}>
                      {t.ammo}
                    </b>
                    <span>/ {t.spare}</span>
                  </>
                ) : null}
                <small>
                  {item ? nameOf(item) : "Empty hands"}
                  {item && item.kind !== "arm" && `: ${lineOf(item)}`}
                </small>
              </p>
              <div>
                <button
                  className="lbBag"
                  aria-label="Open the bag"
                  onClick={() => {
                    document.exitPointerLock?.()
                    unzip(true)
                  }}
                >
                  <svg
                    viewBox="0 0 9 9"
                    shapeRendering="crispEdges"
                    aria-hidden
                  >
                    <path d="M3 0h3v1h1v1h1v7H1V2h1V1h1zM3 1v1h3V1zM3 4v2h3V4z" />
                  </svg>
                  <kbd className="forKeys">I</kbd>
                </button>
                {t.slots.map((v, i) => (
                  <button
                    key={i}
                    aria-pressed={i === t.slot}
                    aria-label={v ? nameOf(v) : `Empty slot ${i + 1}`}
                    style={
                      {
                        "--rare": v ? rarity[v.rare][1] : "#4a3f7a",
                      } as CSSProperties
                    }
                    onClick={() => g?.hold(i)}
                  >
                    {v && (
                      <Turntable
                        key={v.kind + v.id}
                        bits={bitsOf(v)}
                        wide={54}
                        high={36}
                      />
                    )}
                    <kbd>{i + 1}</kbd>
                    {v && v.kind !== "arm" && <em>{v.n}</em>}
                  </button>
                ))}
              </div>
              <ul>
                {(Object.keys(feeds) as Feed[])
                  .filter((k) => t.feed[k] > 0)
                  .map((k) => (
                    <li key={k} title={feeds[k].name}>
                      <i
                        style={{
                          background:
                            "#" + feeds[k].ink.toString(16).padStart(6, "0"),
                        }}
                      />
                      {t.feed[k]}
                    </li>
                  ))}
              </ul>
            </div>
          )}
          {big && (
            <p
              className={big.length > 9 ? "callout small" : "callout medium"}
              key={big}
            >
              {big}
            </p>
          )}
        </div>
      )}
      {bag && g && down && !map && t && (
        <Bag g={g} t={t} shut={() => unzip(false)} />
      )}
      {map && g && playing && <BigMap g={g} shut={() => open(false)} />}
      {!on && state === "ready" && g && (
        <StartCard
          id="royale"
          name="Last one off the 80"
          line="Fifty people, one bus, no return ticket"
          shot="royale"
          keys="royale"
          thumbs={thumbs}
          pick={() => again((n) => n + 1)}
          start={begin}
          leave={leave}
          verb="Board at"
        >
          <Hangar />
          <h3>How it goes</h3>
          <ol className="lbHow">
            <li>
              The 80 takes a different line over the city every time. Jump
              whenever you like and glide to anywhere on the map.
            </li>
            <li>
              Red trunks have blasters, blue coolers have food, green boxes have
              ammo. Golden trunks have the good stuff.
            </li>
            <li>
              The blizzard closes in seven times. Be inside the ring, on foot or
              in whatever you find with wheels.
            </li>
            <li>One life. Last one standing walks home.</li>
          </ol>
        </StartCard>
      )}
      {end && !watching && (
        <div className="finale lbEnd" data-won={end.place === 1} role="status">
          <b>{end.place === 1 ? "Last one standing" : nth(end.place)}</b>
          <p>
            {end.place === 1
              ? "Forty-nine people want a rematch and the 80 is running late."
              : end.place <= 5
                ? "So close. You could hear them breathing."
                : end.place <= 15
                  ? `You outlasted ${RIDERS - end.place} of them.`
                  : "It’s a long walk to the next stop."}
          </p>
          <Outcome g={end.g} next={begin} />
          <dl className="lbStats">
            {(
              [
                ["Sent home", end.tally.outs],
                ["Damage", end.tally.dealt],
                ["Chests", end.tally.chests],
                ["Lasted", mmss(end.tally.secs)],
                ["On foot", `${end.tally.ran} m`],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="resultKeys">
            <button className="main" onClick={begin}>
              Next bus
            </button>
            {end.place > 1 && !winner && (
              <button onClick={() => sit(true)}>Watch the rest</button>
            )}
            <button onClick={back}>Change level</button>
          </div>
        </div>
      )}
      {end && watching && t && (
        <div className="lbWatch" role="status">
          <p>
            {winner ? (
              <>
                <b>{winner}</b> is the last one standing
              </>
            ) : (
              <>
                Watching <b>{t.watch ?? "the city"}</b>, {t.alive} left
              </>
            )}
          </p>
          <div>
            {!winner && (
              <button onClick={() => g?.spectate()}>Somebody else</button>
            )}
            <button onClick={() => sit(false)}>Back</button>
          </div>
        </div>
      )}
    </Stage>
  )
}
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
    <path d={d} />
  </svg>
)
// ------------------------------------------------------------------- the maps
const later = () => {}
// The storm, the next ring, the 80's line and wherever they said to go, on
// anything that is already set up in metres.
function weather(c: CanvasRenderingContext2D, g: Royale, zoom: number) {
  const { storm, circles, line } = g,
    next = circles[min(circles.length - 1, storm.i + 1)]
  if (storm.r < 1900) {
    c.beginPath()
    c.rect(-6000, -4000, 9000, 8000)
    c.arc(storm.x, storm.z, storm.r, 0, PI * 2, true)
    c.fillStyle = "#5a4ad06e"
    c.fill()
    c.beginPath()
    c.arc(storm.x, storm.z, storm.r, 0, PI * 2)
    c.strokeStyle = "#c9b8ff"
    c.lineWidth = 3 / zoom
    c.stroke()
  }
  if (g.bus.t > 0.94 || storm.t > 4 || storm.i) {
    c.beginPath()
    c.arc(next.x, next.z, max(6, next.r), 0, PI * 2)
    c.strokeStyle = "#ffffff"
    c.lineWidth = 3 / zoom
    c.stroke()
    if (hypot(g.at().x - next.x, g.at().z - next.z) > next.r) {
      c.beginPath()
      c.setLineDash([10 / zoom, 8 / zoom])
      c.moveTo(g.at().x, g.at().z)
      c.lineTo(next.x, next.z)
      c.lineWidth = 2 / zoom
      c.stroke()
      c.setLineDash([])
    }
  }
  if (g.bus.on) {
    for (const [w, ink] of [
      [8, "#17102d"],
      [4, "#ffd04a"],
    ] as const) {
      c.beginPath()
      c.setLineDash([16 / zoom, 9 / zoom])
      c.moveTo(...line.a)
      c.lineTo(...line.b)
      c.strokeStyle = ink
      c.lineWidth = w / zoom
      c.stroke()
    }
    c.setLineDash([])
  }
}
const chip = (
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  ink: string,
) => {
  c.fillStyle = "#17102d"
  c.fillRect(round(x - s / 2 - 2), round(y - s / 2 - 2), s + 4, s + 4)
  c.fillStyle = ink
  c.fillRect(round(x - s / 2), round(y - s / 2), s, s)
}
function fitTo(el: HTMLCanvasElement) {
  const px = min(2, devicePixelRatio || 1),
    w = el.clientWidth,
    h = el.clientHeight
  if (!w || !h) return null
  if (el.width !== round(w * px) || el.height !== round(h * px)) {
    el.width = round(w * px)
    el.height = round(h * px)
  }
  const c = el.getContext("2d")!
  c.setTransform(px, 0, 0, px, 0, 0)
  c.imageSmoothingEnabled = false
  return { c, w, h }
}
// The corner one: north stays up, so it reads the same as the big one.
function little(el: HTMLCanvasElement | null, g: Royale) {
  const f = el && fitTo(el)
  if (!f) return
  const { c, w, h } = f,
    m = g.at(),
    high = m.y > 60,
    zoom = (w / 150) * (g.driving() ? 0.28 : high ? 0.12 : 0.46),
    a = w / 2 / zoom,
    b = h / 2 / zoom,
    on = (x: number, z: number): [number, number, boolean] => {
      const u = w / 2 + (x - m.x) * zoom,
        v = h / 2 + (z - m.z) * zoom,
        p = max(8, min(w - 8, u)),
        q = max(8, min(h - 8, v))
      return [p, q, p === u && q === v]
    }
  c.fillStyle = "#2e5c92"
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(zoom, zoom)
  c.translate(-m.x, -m.z)
  paint(c, m.x - a, m.z - b, m.x + a, m.z + b, 0.5, later)
  weather(c, g, zoom)
  c.restore()
  for (const q of g.chests)
    if (q.crate && !q.open) {
      const [x, y] = on(q.x, q.z)
      chip(c, x, y, 8, "#7ab8ff")
    } else if (!q.open && !high) {
      // Only the ones close enough to hear.
      if (hypot(q.x - m.x, q.z - m.z) > 42) continue
      const [x, y, in_] = on(q.x, q.z)
      if (in_)
        chip(
          c,
          x,
          y,
          5,
          "#" + boxes[q.kind as "trunk"].ink.toString(16).padStart(6, "0"),
        )
    }
  for (const q of g.cars) {
    if (q.dead || hypot(q.x - m.x, q.z - m.z) > 170) continue
    const [x, y, in_] = on(q.x, q.z)
    if (in_) chip(c, x, y, 5, "#fff6e4")
  }
  // Anybody who has just fired nearby.
  for (const f of g.folk)
    if (!f.me && f.at === "ground" && f.since < 0.8) {
      if (hypot(f.x - m.x, f.z - m.z) > 95) continue
      const [x, y] = on(f.x, f.z)
      chip(c, x, y, 6, "#ff5f78")
    }
  const p = g.pinged()
  if (p) {
    const [x, y] = on(...p)
    chip(c, x, y, 8, "#7addd6")
  }
  c.save()
  c.translate(w / 2, h / 2)
  c.rotate(PI - m.yaw)
  arrow(c, 0.85)
  c.restore()
}
const points: [number, string][] = [
  [PI, "N"],
  [PI * 0.75, "NE"],
  [PI / 2, "E"],
  [PI * 0.25, "SE"],
  [0, "S"],
  [-PI * 0.25, "SW"],
  [-PI / 2, "W"],
  [-PI * 0.75, "NW"],
]
function compass(el: HTMLCanvasElement | null, g: Royale) {
  const f = el && fitTo(el)
  if (!f) return
  const { c, w, h } = f,
    m = g.at(),
    wide = 1.7,
    at = (a: number) => {
      const d = ((((m.yaw - a + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
      return w / 2 + (d / wide) * w
    },
    font = getComputedStyle(el).fontFamily
  c.clearRect(0, 0, w, h)
  c.fillStyle = "#cfc4e6"
  for (let i = 0; i < 24; i++) {
    const x = at((i / 24) * PI * 2)
    if (x > 4 && x < w - 4) c.fillRect(round(x) - 1, h - 9, 2, i % 3 ? 4 : 7)
  }
  c.textAlign = "center"
  c.textBaseline = "top"
  for (const [a, s] of points) {
    const x = at(a)
    if (x < 14 || x > w - 14) continue
    c.font = (s.length < 2 ? "19px " : "14px ") + font
    c.fillStyle = "#14102c"
    c.fillText(s, round(x) + 2, 2)
    c.fillStyle = s === "N" ? "#ff8a9c" : "#fff6e4"
    c.fillText(s, round(x), 0)
  }
  const mark = (x: number, z: number, ink: string) => {
    const u = max(6, min(w - 6, at(Math.atan2(x - m.x, z - m.z))))
    chip(c, u, h - 7, 7, ink)
  }
  for (const q of g.chests) if (q.crate && !q.open) mark(q.x, q.z, "#7ab8ff")
  const p = g.pinged(),
    next = g.circles[min(g.circles.length - 1, g.storm.i + 1)]
  if (
    (g.bus.t > 0.94 || g.storm.i) &&
    hypot(next.x - m.x, next.z - m.z) > next.r
  )
    mark(next.x, next.z, "#ffffff")
  if (p) mark(...p, "#7addd6")
  c.fillStyle = "#ffd04a"
  c.fillRect(w / 2 - 1, h - 13, 2, 13)
}
// The whole city, with names for where to land and nothing else on it.
const EAST = 512,
  WEST = -3260,
  TOP = -1000,
  LOW = 832
function BigMap({ g, shut }: { g: Royale; shut: () => void }) {
  const el = useRef<HTMLCanvasElement>(null),
    at = useRef({ x: 0, z: 0, zoom: 0 })
  useEffect(() => {
    let raf = 0
    const eyes = at.current,
      hold = (w: number, h: number) => {
        // Never past the edge of town.
        const a = w / 2 / eyes.zoom,
          b = h / 2 / eyes.zoom
        eyes.x =
          a * 2 > EAST - WEST
            ? (EAST + WEST) / 2
            : max(WEST + a, min(EAST - a, eyes.x))
        eyes.z =
          b * 2 > LOW - TOP
            ? (LOW + TOP) / 2
            : max(TOP + b, min(LOW - b, eyes.z))
      }
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const f = el.current && fitTo(el.current)
      if (!f) return
      const { c, w, h } = f,
        m = g.at()
      if (!eyes.zoom) {
        const all = min(w / (EAST - WEST), h / (LOW - TOP))
        eyes.zoom = w < h ? max(all, 0.24) : all * 1.02
        eyes.x = m.x
        eyes.z = m.z
      }
      hold(w, h)
      const { x, z, zoom } = eyes,
        a = w / 2 / zoom,
        b = h / 2 / zoom,
        on = (u: number, v: number): [number, number] => [
          w / 2 + (u - x) * zoom,
          h / 2 + (v - z) * zoom,
        ]
      c.fillStyle = "#2e5c92"
      c.fillRect(0, 0, w, h)
      c.save()
      c.translate(w / 2, h / 2)
      c.scale(zoom, zoom)
      c.translate(-x, -z)
      paint(c, x - a, z - b, x + a, z + b, zoom, later)
      weather(c, g, zoom)
      c.restore()
      const font = getComputedStyle(el.current!).fontFamily
      c.font = (w < 560 ? "15px " : "17px ") + font
      c.textAlign = "center"
      c.textBaseline = "middle"
      // Names keep out of each other's way, the bigger places first.
      const taken: [number, number, number][] = []
      for (const s of [...landings].sort((p, q) => q.hot - p.hot)) {
        const [u, v0] = on(...s.at),
          wide = c.measureText(s.name).width / 2 + 5
        let v = v0
        for (const d of [0, 20, -20, 40, -40, 60, -60]) {
          v = v0 + d
          if (
            !taken.some(
              ([p, q, r]) => Math.abs(p - u) < r + wide && Math.abs(q - v) < 19,
            )
          )
            break
        }
        taken.push([u, v, wide])
        c.lineWidth = 5
        c.lineJoin = "round"
        c.strokeStyle = "#17102dd9"
        c.strokeText(s.name, u, v)
        c.fillStyle = "#fff6e4"
        c.fillText(s.name, u, v)
      }
      for (const q of g.chests)
        if (q.crate && !q.open) chip(c, ...on(q.x, q.z), 10, "#7ab8ff")
      if (g.bus.on) chip(c, ...on(g.bus.x, g.bus.z), 12, "#ffd04a")
      const p = g.pinged()
      if (p) {
        const [u, v] = on(...p)
        chip(c, u, v - 12, 10, "#7addd6")
        c.fillStyle = "#17102d"
        c.fillRect(u - 1, v - 6, 3, 8)
      }
      const [u, v] = on(m.x, m.z)
      c.save()
      c.translate(u, v)
      c.rotate(PI - m.yaw)
      arrow(c, 1)
      c.restore()
    }
    draw()
    const c = el.current!,
      fingers = new Map<number, [number, number]>()
    let far = 0
    const press = (e: PointerEvent) => {
        if (!fingers.size) far = 0
        fingers.set(e.pointerId, [e.clientX, e.clientY])
        c.setPointerCapture(e.pointerId)
      },
      move = (e: PointerEvent) => {
        const was = fingers.get(e.pointerId)
        if (!was) return
        const dx = e.clientX - was[0],
          dy = e.clientY - was[1]
        far += hypot(dx, dy)
        if (fingers.size > 1) {
          const other = Array.from(fingers.entries()).find(
              ([k]) => k !== e.pointerId,
            )![1],
            a = hypot(was[0] - other[0], was[1] - other[1]),
            b = hypot(e.clientX - other[0], e.clientY - other[1])
          scale(b / (a || 1))
        }
        eyes.x -= dx / eyes.zoom / fingers.size
        eyes.z -= dy / eyes.zoom / fingers.size
        fingers.set(e.pointerId, [e.clientX, e.clientY])
      },
      lift = (e: PointerEvent) => {
        if (!fingers.delete(e.pointerId) || fingers.size) return
        if (e.type === "pointercancel" || far > 9) return
        const r = c.getBoundingClientRect()
        g.ping(
          eyes.x + (e.clientX - r.left - r.width / 2) / eyes.zoom,
          eyes.z + (e.clientY - r.top - r.height / 2) / eyes.zoom,
        )
        flight.sfx("pip")
      },
      scale = (k: number) => {
        eyes.zoom = max(
          min(c.clientWidth / (EAST - WEST), c.clientHeight / (LOW - TOP)),
          min(1.2, eyes.zoom * k),
        )
      },
      wheel = (e: WheelEvent) => {
        e.preventDefault()
        scale(Math.exp(-e.deltaY / 600))
      }
    c.addEventListener("pointerdown", press)
    c.addEventListener("pointermove", move)
    c.addEventListener("pointerup", lift)
    c.addEventListener("pointercancel", lift)
    c.addEventListener("wheel", wheel, { passive: false })
    return () => {
      cancelAnimationFrame(raf)
      c.removeEventListener("pointerdown", press)
      c.removeEventListener("pointermove", move)
      c.removeEventListener("pointerup", lift)
      c.removeEventListener("pointercancel", lift)
      c.removeEventListener("wheel", wheel)
    }
  }, [g])
  return (
    <dialog className="lbMap" open aria-label="Map">
      <canvas ref={el as RefObject<HTMLCanvasElement>} />
      <header>
        <p>
          <b>Where to?</b>
          <span className="forKeys">
            Click to mark a spot. Drag to move, scroll to zoom.
          </span>
          <span className="forThumbs">Tap to mark a spot. Pinch to zoom.</span>
        </p>
        <button onClick={shut} aria-label="Close the map">
          <X size={20} />
        </button>
      </header>
      <ul>
        <li>
          <i style={{ background: "#ffd04a" }} /> The 80
        </li>
        <li>
          <i style={{ background: "#ffffff" }} /> Next ring
        </li>
        <li>
          <i style={{ background: "#8f7fe0" }} /> Blizzard
        </li>
        <li>
          <i style={{ background: "#7ab8ff" }} /> Care package
        </li>
      </ul>
    </dialog>
  )
}
