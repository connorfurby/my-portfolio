"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { armOf, armPaint, carried, modelOf, rarity } from "./arms"
import { read, won as keep_ } from "./best"
import { count } from "./count"
import { flight } from "./flight"
import { asked, dressArm, fitted } from "./gear"
import { gameOf, grade, levelNow, twistAt, type Graded } from "./ladder"
import { Outcome, Pips } from "./Levels"
import { bank, armRank, type Rise } from "./mastery"
import { sites, type Site } from "./invaders"
import { finished } from "./purse"
import { crispAt, R, still } from "./siege"
import { report, trained, type Report } from "./corps"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { tag, WIN, type Play, type Tag, type Told } from "./tag"
import { loadTops, type Tops } from "./tops"
import Turntable from "./Turntable"
import { loadGround, type Ground } from "./walk"
import { mine } from "./wardrobe"
import { Badge, Paper, Rises } from "./Defend"

// Laser tag around town, with whatever is in the armory. The game itself is in
// tag.ts. This is the glass in front of it.
const plays: { id: Play; name: string; line: string }[] = [
  {
    id: "teams",
    name: "Team tag",
    line: "Five a side. First to thirty, or whoever is ahead after four minutes",
  },
  {
    id: "flags",
    name: "Two flags",
    line: "Take theirs, bring it back to yours. First to three",
  },
  {
    id: "free",
    name: "Everybody for themselves",
    line: "Eight of you. First to fifteen",
  },
  {
    id: "range",
    name: "Target range",
    line: "75 seconds of targets. The gold in the middle is double. Don’t hit Bucky",
  },
]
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
type End = {
  won: boolean
  g: Graded | null
  rises: Rise[]
  corps: Report
  told: Told
  best: number
  pay: number
}
export default function TagStage({
  start,
  leave,
}: {
  start: string
  leave: () => void
}) {
  const [world, land] = useState<{ ground: Ground; tops: Tops | null } | null>(
      null,
    ),
    [play, choose] = useState<Play>(
      () =>
        plays.find((p) => p.id === start)?.id ??
        plays.find((p) => p.id === kept("madison-tag-mode"))?.id ??
        "teams",
    ),
    [site, pick] = useState<Site>(sites[1]),
    [on, go] = useState(false),
    [round, again] = useState(0),
    [t, tell] = useState<Told | null>(null),
    [big, shout] = useState(""),
    [feed, news] = useState<{ id: number; text: string; team: number }[]>([]),
    [auto, trigger] = useState(() => kept("madison-autofire") !== "off"),
    [first, view] = useState(() => kept("madison-view") === "first"),
    [end, finish] = useState<End | null>(null),
    game = useRef<Tag | null>(null),
    radar = useRef<HTMLCanvasElement>(null),
    sights = useRef<HTMLDivElement>(null),
    tot = useRef<HTMLElement>(null),
    [green, late] = crispAt(trained().crisp),
    snap = useRef<HTMLDivElement>(null),
    pain = useRef<HTMLDivElement>(null),
    arrow = useRef<HTMLElement>(null),
    parts = useRef({ site, play, on, round, auto, first })
  parts.current = { site, play, on, round, auto, first }
  useEffect(() => {
    void Promise.all([loadGround(), loadTops().catch(() => null)]).then(
      ([ground, tops]) => land({ ground, tops }),
    )
  }, [])
  const id = "tag-" + play
  const state = useStage(
    !!world,
    (stage) => {
      const touch = matchMedia("(hover: none)").matches,
        h = still()
      let g: Tag | null = null,
        key = "",
        fire = false,
        aim = false,
        loud = 0,
        painted = 0,
        said = "",
        calls = 0,
        alive = true
      const fresh = () => {
        g?.drop()
        const { site, play, first } = parts.current,
          name = "tag-" + play,
          level = levelNow(name),
          twist = twistAt(gameOf(name)!, level)
        news([])
        g = tag({
          engine: stage.engine,
          ground: world!.ground,
          tops: world!.tops,
          site,
          play,
          hard: (level - 1) / 9,
          quick: twist.includes("quick"),
          kit: carried(),
          look: mine(),
          first,
          upright: () => innerWidth < innerHeight,
          sfx: (s) => void flight.sfx(s),
          shout: (text, long = 1200) => {
            shout(text)
            clearTimeout(loud)
            loud = window.setTimeout(() => shout(""), long)
          },
          news: (text, team) => {
            const n = ++calls
            news((f) => [...f.slice(-3), { id: n, text, team }])
            setTimeout(
              () => alive && news((f) => f.filter((v) => v.id !== n)),
              4000,
            )
          },
          over: (won) => {
            if (document.pointerLockElement) document.exitPointerLock()
            const own = g!
            count("/tag/" + play + (won ? "/won" : "/lost"))
            window.setTimeout(() => {
              if (!alive) return
              const score = own.grade(),
                graded = grade(name, score, level),
                tabs = own.tabs(),
                rises = bank(tabs, asked),
                paper = report(tabs, rises, { won, specials: 0 }),
                told = own.told(),
                worth =
                  play === "range"
                    ? score
                    : told.ranks.find((r) => r.me)!.tags * 4 + (won ? 60 : 15),
                before = read("madison-best-" + name)
              finish({
                won,
                g: graded,
                rises,
                corps: paper,
                told,
                best: keep_(name, worth),
                pay: finished(
                  name,
                  worth,
                  plays.find((p) => p.id === play)!.name,
                  worth > before && before > 0,
                  graded,
                ),
              })
            }, 1700)
          },
        })
        game.current = g
        fire = aim = false
      }
      return {
        key(k) {
          if (!g || !parts.current.on) return
          if (/^[1-3]$/.test(k)) g.hold(Number(k) - 1)
          else if (k === "q") g.next()
          else if (k === "r") g.reload()
          else if (k === " ") g.jump()
          else if (k === "c") {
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
            want = [q.site.id, q.play, q.round].join()
          if (want !== key) {
            key = want
            finish(null)
            fresh()
            if (q.on) g!.begin()
          }
          if (!g) return
          const busy = stage.busy(),
            d = stage.drag(),
            s = stage.steer(),
            z = stage.zoom(),
            m = g.marks(),
            fine = (touch ? 0.0062 : 0.0024) * (1 - m.ads * 0.45)
          if (Math.abs(z) > 0.14 && !touch) g.next(z > 0 ? -1 : 1)
          h.x = busy ? 0 : s.x
          h.y = busy ? 0 : s.y
          h.turn = busy ? 0 : d.x * fine
          h.tip = busy ? 0 : d.y * fine * 0.85
          h.fire = !busy && (fire || stage.held.has("fire"))
          h.aim = aim
          h.run = stage.held.has("shift") || (touch && s.y > 0.92)
          h.touch = touch
          h.auto = touch && q.auto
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
          const bar = snap.current
          if (bar) {
            bar.hidden = m.load < 0
            bar.dataset.tried = String(m.tried)
            ;(bar.lastElementChild as HTMLElement).style.left =
              (Math.max(0, m.load) * 100).toFixed(1) + "%"
          }
          if (pain.current) {
            const from = g.pain()
            pain.current.style.opacity = from === null ? "0" : "1"
            if (from !== null)
              pain.current.style.setProperty("--from", from.toFixed(2) + "rad")
          }
          if (++painted % 5) return
          const next = g.told(),
            text = JSON.stringify(next),
            me = g.at()
          if (text !== said) {
            said = text
            tell(next)
          }
          if (arrow.current && next.goal)
            arrow.current.style.rotate =
              (
                me.yaw - Math.atan2(next.goal.x - me.x, next.goal.z - me.z)
              ).toFixed(2) + "rad"
          draw(radar.current, g)
        },
        stop() {
          alive = false
          clearTimeout(loud)
          // Walking off still counts toward the blasters.
          if (g && g.told().phase === "play") {
            const tabs = g.tabs()
            report(tabs, bank(tabs, asked), { won: false, specials: 0 })
          }
          g?.drop()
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
      go(true)
      count("/tag/" + play)
    },
    back = () => {
      go(false)
      finish(null)
      again((n) => n + 1)
    }
  const playing = on && !end && t && t.phase !== "pick",
    g = game.current,
    kit = carried(),
    kitKey = kit.join(),
    models = useMemo(
      () =>
        kitKey
          .split(",")
          .map((v) =>
            dressArm(v, modelOf(armOf(v), armPaint()[v]), fitted()[v]),
          ),
      // Anything changed in the armory starts a new round.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [kitKey, round, on],
    ),
    mode = plays.find((p) => p.id === play)!,
    range = play === "range",
    solo = play === "free",
    me = t?.ranks.find((r) => r.me),
    place = t ? 1 + t.ranks.findIndex((r) => r.me) : 0
  return (
    <Stage
      title={state === "ready" ? "Laser tag" : "Charging the blasters"}
      line={on ? `${mode.name}, ${site.name}` : undefined}
      leave={leave}
      play={{
        name: mode.name,
        keys: "tag",
        thumbs:
          "Left thumb runs. Drag to look. It fires by itself when somebody is in the sights.",
        live: !!playing,
        again: () => {
          finish(null)
          again((n) => n + 1)
        },
        choose: () => {
          finish(null)
          go(false)
          again((n) => n + 1)
        },
      }}
      pad={!!playing}
      right={
        playing
          ? [
              { k: "fire", name: "Fire", big: true, aim: true },
              { k: "aim", name: t.reticle === "scope" ? "Scope" : "Aim" },
              { k: "c", name: "Dash" },
              { k: " ", name: "Jump" },
              { k: "r", name: "Reload" },
            ]
          : undefined
      }
      tools={
        <>
          {playing && (
            <button onClick={() => again((n) => n + 1)}>Restart</button>
          )}
          {playing && <button onClick={back}>Change game</button>}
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
        <>
          {range || solo ? (
            <div className="holdTop">
              <p>
                <b>
                  {range
                    ? `${t.points.toLocaleString("en-US")} points`
                    : `${me?.tags ?? 0} of ${WIN.free}, ${place}${["th", "st", "nd", "rd"][place] ?? "th"}`}
                </b>
                <span>
                  {Math.floor(t.left / 60)}:
                  {String(t.left % 60).padStart(2, "0")}
                </span>
              </p>
            </div>
          ) : (
            <div
              className="versus"
              aria-label={`Red ${t.score[0]}, blue ${t.score[1]}`}
            >
              <b>{t.score[0]}</b>
              <span>
                {Math.floor(t.left / 60)}:{String(t.left % 60).padStart(2, "0")}
              </span>
              <b>{t.score[1]}</b>
            </div>
          )}
          {t.goal && (
            <p className="holdRing tagGoal" data-in="false">
              <i ref={arrow} aria-hidden>
                ↑
              </i>
              {t.goal.word}
            </p>
          )}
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
          </div>
          <div className="snapBar" ref={snap} hidden aria-hidden>
            <em
              style={{
                left: green * 100 + "%",
                right: (1 - late) * 100 + "%",
              }}
            />
            <i />
          </div>
          <div className="pain" ref={pain} aria-hidden>
            <i />
          </div>
          <div
            className="chill sting"
            data-hp={t.hp > 60 ? 3 : t.hp > 30 ? 2 : t.hp > 0 ? 1 : 0}
            aria-hidden
          />
          <canvas
            className="radar round"
            ref={radar}
            width={120}
            height={120}
            aria-hidden
          />
          <ul className="feed" aria-live="polite">
            {feed.map((f) => (
              <li key={f.id} data-team={solo ? undefined : f.team}>
                {f.text}
              </li>
            ))}
          </ul>
          <div className="holdSelf">
            <i className="hpBar" aria-label={`Health ${t.hp} of ${t.full}`}>
              <i style={{ width: (t.hp / t.full) * 100 + "%" }} />
            </i>
            {t.run > 1 && <em>{t.run} in a row</em>}
            {t.carry && <em>You have the flag</em>}
          </div>
          <div className="holdArm">
            {t.kit.map((v, i) => (
              <button
                key={v}
                aria-pressed={i === t.arm}
                aria-label={armOf(v).name}
                style={{ ["--rare" as string]: rarity[armOf(v).rare][1] }}
                onClick={() => g?.hold(i)}
              >
                <Turntable
                  bits={models[i] ?? armOf(v).bits}
                  wide={72}
                  high={36}
                />
                <kbd>{i + 1}</kbd>
              </button>
            ))}
            <p>
              <b data-low={t.ammo <= t.mag * 0.2 || undefined}>{t.ammo}</b>
              <span>of {t.mag}</span>
              <small>
                {armOf(t.kit[t.arm]).name}
                {t.crisp > 0 && ", crisp"}
              </small>
            </p>
          </div>
          {t.down > 0 && t.phase === "play" && (
            <p className="callout small">Back in {t.down}</p>
          )}
          {big && t.down <= 0 && (
            <p
              className={big.length > 9 ? "callout small" : "callout medium"}
              key={big}
            >
              {big}
            </p>
          )}
          <p className="roamHint forKeys fades" key={"r" + round}>
            Click to take the mouse. Right button aims, C dashes, R reloads, and
            R again on the green snaps it shut.
          </p>
        </>
      )}
      {!on && state === "ready" && (
        <div className="lobby holdLobby">
          <h2>Laser tag</h2>
          <div
            className="holdTabs tagTabs"
            role="group"
            aria-label="What to play"
          >
            {plays.map((p) => (
              <button
                key={p.id}
                aria-pressed={play === p.id}
                onClick={() => {
                  choose(p.id)
                  keep("madison-tag-mode", p.id)
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
          <p className="holdLine">
            <b>{mode.line}.</b>
          </p>
          <Pips id={id} />
          <div className="holdSites" role="group" aria-label="Where">
            {sites.map((s) => (
              <button
                key={s.id}
                aria-pressed={s.id === site.id}
                onClick={() => pick(s)}
              >
                <b>{s.name}</b>
              </button>
            ))}
          </div>
          <Badge />
          <div className="holdKit tagKit">
            {kit.map((v, i) => (
              <div
                key={v}
                style={{ ["--rare" as string]: rarity[armOf(v).rare][1] }}
              >
                <Turntable bits={models[i]} wide={96} high={48} />
                <span>
                  {armOf(v).name}
                  <small>Rank {armRank(v)}</small>
                </span>
              </div>
            ))}
            <button
              onClick={() =>
                dispatchEvent(new CustomEvent("explore", { detail: "arms" }))
              }
            >
              Armory
            </button>
          </div>
          <button className="main" onClick={begin}>
            {mode.name} at {site.name}
          </button>
          <p className="holdLine">
            Everything you do here ranks up the blaster you do it with, and
            counts toward its parts.
          </p>
        </div>
      )}
      {end && (
        <div className="finale" role="status">
          <b>
            {range
              ? end.told.points.toLocaleString("en-US")
              : solo
                ? `${end.told.ranks.find((r) => r.me)!.tags} tags`
                : `${end.told.score[0]} to ${end.told.score[1]}`}
          </b>
          <p>
            {range
              ? end.told.points > 4000
                ? "The targets have asked for a transfer."
                : "Aim for the gold. It’s worth twice as much."
              : !solo && end.told.score[0] === end.told.score[1]
                ? "Level at the whistle. Nobody is happy."
                : end.won
                  ? solo
                    ? "Last one bragging. That’s you."
                    : "Red takes it. Laps of the fountain all round."
                  : solo
                    ? `${end.told.ranks[0].name} got there first.`
                    : "Blue takes it. They’ll bring this up in class."}
          </p>
          <Outcome g={end.g} next={() => again((n) => n + 1)} />
          <Paper r={end.corps} />
          <Rises list={end.rises} />
          {!range && (
            <table className="ranks">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Tags</th>
                  <th>Out</th>
                </tr>
              </thead>
              <tbody>
                {end.told.ranks.slice(0, 6).map((r) => (
                  <tr
                    key={r.name + r.team}
                    data-team={solo ? undefined : r.team}
                    data-me={r.me}
                  >
                    <td>{r.name}</td>
                    <td>{r.tags}</td>
                    <td>{r.outs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="resultKeys">
            <button className="main" onClick={() => again((n) => n + 1)}>
              Again
            </button>
            <button onClick={back}>Something else</button>
          </div>
        </div>
      )}
    </Stage>
  )
}
// Round, with whatever is ahead at the top. Only the ones somebody can see.
function draw(el: HTMLCanvasElement | null, g: Tag) {
  const c = el?.getContext("2d")
  if (!el || !c) return
  const W = el.width,
    m = g.at(),
    k = W / 2 / (R * 0.6),
    s = Math.sin(m.yaw),
    q = Math.cos(m.yaw),
    dot = (x: number, z: number, size: number, ink: string) => {
      const dx = x - m.x,
        dz = z - m.z,
        u = -dx * q + dz * s,
        v = dx * s + dz * q,
        r = Math.min(1, (W / 2 - 6) / (Math.hypot(u, v) * k || 1))
      c.fillStyle = ink
      c.fillRect(
        Math.round(W / 2 + u * k * r - size / 2),
        Math.round(W / 2 - v * k * r - size / 2),
        size,
        size,
      )
    }
  c.clearRect(0, 0, W, W)
  g.bunks.forEach((b) => dot(b.x, b.z, 5, "#5a4f86"))
  g.plates.forEach((p) => dot(p.x, p.z, 6, p.bucky ? "#b98a62" : "#ffd04a"))
  const mine = g.folk[0],
    seen = new Set(
      g.folk
        .filter((f) => f.team === mine.team && f.see)
        .map((f) => f.see as (typeof g.folk)[number]),
    )
  for (const f of g.folk) {
    if (f.me || f.down > 0) continue
    if (f.team === mine.team) dot(f.x, f.z, 6, "#ff7088")
    // On the radar when a friend has them in sight, or right after they fire.
    else if (seen.has(f) || f.since < 0.7) dot(f.x, f.z, 6, "#7ab8ff")
  }
  g.flags.forEach((f, i) => dot(f.x, f.z, 10, i ? "#3f7fd8" : "#d82a44"))
  c.fillStyle = "#ffffff"
  c.fillRect(W / 2 - 2, W / 2 - 5, 4, 8)
}
