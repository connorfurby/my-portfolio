"use client"
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import Finale from "./Finale"
import { armOf, armPaint, arms, carried, modelOf, rarity } from "./arms"
import { read, won } from "./best"
import { count } from "./count"
import { bagged, flush, meet } from "./fieldbook"
import { flight } from "./flight"
import {
  asked,
  dressArm,
  fitted,
  fittings,
  hasToss,
  snackOf,
  tosses,
  tossOf,
  worn,
  type SnackId,
  type TossId,
} from "./gear"
import { Scrap, Star } from "./HoldIcons"
import { bitsOf, Cart, KitWheel } from "./HoldParts"
import { entry } from "./fieldbook"
import Muster from "./Muster"
import type { Bit } from "./engine"
import { foes, sites, type Foe, type Site } from "./invaders"
import { gameOf, grade, levelNow, twistAt, type Graded } from "./ladder"
import {
  bank,
  learned,
  LEARNS,
  RANKS,
  recordOf,
  xpAt,
  type Rise,
} from "./mastery"
import { earn, finished, starred } from "./purse"
import {
  crispAt,
  heated,
  heats,
  loose_,
  quirks,
  quirksOn,
  R,
  siege,
  specials,
  still,
  toughAt,
  WAVES,
  type Quirk,
  type Rule,
  type Siege,
  type Told,
} from "./siege"
import { corps, report, trained, type Report } from "./corps"
import { dayNo } from "./planks"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { current, setTheme } from "./themes"
import { loadTops, type Tops } from "./tops"
import { loadGround, type Ground } from "./walk"
import { mine } from "./wardrobe"
import { usePurse } from "./Wallet"
import Turntable from "./Turntable"
import { stories, type When } from "./waves"
import { workable, works, type Built } from "./works"

// Hold a landmark for a story of ten waves, or for as long as you can. The game
// itself is in siege.ts. This is everything on the glass in front of it.
const kinds = (Object.keys(works) as Built[]).filter(
  (k): k is Exclude<Built, "fix"> => k !== "fix",
)
const keep = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {}
}
const kept = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
export const heldAt = (id: string) => read("madison-best-defend-" + id),
  starsAt = (id: string) => read("madison-best-stars-" + id),
  furthest = (id: string) => read("madison-best-endless-" + id)
const whens: [When, string][] = [
  ["now", "As it is"],
  ["night", "Night"],
  ["snow", "Snow"],
]
// Everything there is to do with a blaster.
export const rules: { id: Rule; name: string; line: string }[] = [
  { id: "story", name: "Story", line: "Ten waves, one landmark, three stars" },
  {
    id: "endless",
    name: "Endless",
    line: "Pick your way through as many as you can",
  },
  {
    id: "raid",
    name: "Raid of the day",
    line: "One landmark and two odd rules, the same for everybody until midnight",
  },
  {
    id: "draft",
    name: "From scratch",
    line: "Start with a pocket zapper. Every wave held, take a blaster, a part or a perk",
  },
  {
    id: "bosses",
    name: "Boss parade",
    line: "Nothing but bosses, and then two at once",
  },
  {
    id: "rush",
    name: "Zap rush",
    line: "150 seconds. Streaks multiply everything",
  },
  {
    id: "show",
    name: "Show and tell",
    line: "Every blaster in turn. Go down and you lose one",
  },
  {
    id: "zone",
    name: "Musical rings",
    line: "Points only count inside a ring that won’t sit still",
  },
  {
    id: "lone",
    name: "One life",
    line: "No landmark, no turrets, no second chance",
  },
]
// Where today's raid is.
const ofDay = () => sites[dayNo() % sites.length]
const ruleOf = (id: string) => rules.find((r) => r.id === id)
// What it is graded as.
const gradeAs = (r: Rule) => (r === "story" || r === "endless" ? "defend" : r)
type End = {
  g: Graded | null
  rises: Rise[]
  score: number
  won: boolean
  waves: number
  zaps: number
  best: number
  pay: number
  stars: number
  fresh: number
  corps: Report
}
export default function Defend({
  start,
  leave,
}: {
  start: string
  leave: () => void
}) {
  const [world, land] = useState<{ ground: Ground; tops: Tops | null } | null>(
      null,
    ),
    [site, pick] = useState<Site>(() =>
      start === "raid"
        ? ofDay()
        : (sites.find((s) => s.id === start) ?? sites[ruleOf(start) ? 2 : 0]),
    ),
    [rule, play] = useState<Rule>(
      () =>
        ruleOf(start)?.id ??
        ruleOf(kept("madison-hold-mode") ?? "")?.id ??
        "story",
    ),
    story = rule === "story",
    raid = rule === "raid",
    solo = loose_(rule),
    [when, during] = useState<When>("now"),
    [on, go] = useState(false),
    [round, again] = useState(0),
    [t, tell] = useState<Told | null>(null),
    [big, shout] = useState(""),
    [note, tellAll] = useState(""),
    [auto, trigger] = useState(() => kept("madison-autofire") !== "off"),
    [first, view] = useState(() => kept("madison-view") === "first"),
    [cart, open] = useState(false),
    [wheel, spread] = useState(false),
    // What Z puts up next, and how much harder than usual somebody wants it.
    [work, ready] = useState<Built>("turret"),
    [heat, turnUp] = useState<Quirk[]>(() => {
      try {
        const v = JSON.parse(kept("madison-heat") ?? "[]") as Quirk[]
        return heats.filter((q) => v.includes(q))
      } catch {
        return []
      }
    }),
    shelf = useRef<HTMLDivElement>(null),
    [end, finish] = useState<End | null>(null),
    p = usePurse(),
    game = useRef<Siege | null>(null),
    radar = useRef<HTMLCanvasElement>(null),
    snap = useRef<HTMLDivElement>(null),
    arrow = useRef<HTMLElement>(null),
    // The level this round is being played at.
    at = useRef(1),
    sights = useRef<HTMLDivElement>(null),
    pain = useRef<HTMLDivElement>(null),
    tot = useRef<HTMLElement>(null),
    parts = useRef({
      site,
      level: 1,
      rule,
      when,
      on,
      round,
      auto,
      first,
      cart,
      wheel,
      work,
      heat,
    })
  parts.current = {
    site,
    level: at.current,
    rule,
    when,
    on,
    round,
    auto,
    first,
    cart,
    wheel,
    work,
    heat,
  }
  useEffect(() => {
    const it = shelf.current?.querySelector<HTMLElement>(
      '[aria-pressed="true"]',
    )
    if (it && shelf.current)
      shelf.current.scrollTo({
        left: it.offsetLeft - (shelf.current.clientWidth - it.offsetWidth) / 2,
        behavior: "smooth",
      })
  }, [work])
  useEffect(() => {
    void Promise.all([loadGround(), loadTops().catch(() => null)]).then(
      ([ground, tops]) => land({ ground, tops }),
    )
  }, [])
  const kit = carried(),
    kitKey = kit.join()
  // Pays for the waves already held, and remembers how far they got.
  const settle = (g: Siege, waves: number, held: boolean) => {
    const q = parts.current,
      score = g.score(held),
      graded = grade(gradeAs(q.rule), score, q.level),
      tabs = g.tabs(),
      rises = bank(tabs, asked),
      paper = report(tabs, rises, { won: held, specials: g.specials() })
    if (loose_(q.rule)) {
      const mode = "defend-" + q.rule,
        before = read("madison-best-" + mode),
        s = g.told(),
        best = won(mode, score)
      won("zaps", read("madison-best-zaps") + s.zaps)
      return {
        g: graded,
        rises,
        score,
        best,
        pay: finished(
          mode,
          score,
          ruleOf(q.rule)!.name,
          score > before && before > 0,
          graded,
        ),
        stars: 0,
        fresh: Math.max(0, score - before),
        zaps: s.zaps,
        corps: paper,
      }
    }
    const story = q.rule === "story",
      s = g.told(),
      id = q.site.id,
      mode = "defend-" + id,
      bosses = /bosses|draft|raid/.test(q.rule),
      before = bosses
        ? read("madison-best-" + q.rule)
        : story
          ? heldAt(id)
          : furthest(id),
      best = bosses
        ? won(q.rule, waves)
        : story
          ? won(mode, waves)
          : (won(mode, waves), won("endless-" + id, waves)),
      stars = story ? g.grade(held) : 0,
      had = starsAt(id),
      fresh = Math.max(0, stars - had)
    if (!bosses) won("defend", waves)
    won("zaps", read("madison-best-zaps") + s.zaps)
    if (stars) won("stars-" + id, stars)
    const pay = earn(
      mode,
      (waves * (q.rule === "bosses" ? 45 : bosses ? 22 : 16) +
        s.zaps * 0.4 +
        (held ? 120 : 0) +
        fresh * 50) *
        toughAt(q.level).pay *
        heated(q.rule === "raid" ? 0 : q.heat.length),
      held ? `Held ${q.site.name}` : `${q.site.name}, ${waves} waves`,
      {
        waves,
        zaps: s.zaps,
        ...starred(graded),
        ...(before && waves > before ? { best: 1 } : {}),
      },
    )
    return {
      g: graded,
      rises,
      score,
      best,
      pay,
      stars,
      fresh,
      zaps: s.zaps,
      corps: paper,
    }
  }
  const fades = useRef(0)
  const news = (text: string) => {
    tellAll(text)
    clearTimeout(fades.current)
    fades.current = window.setTimeout(() => tellAll(""), 2600)
  }
  const state = useStage(
    !!world,
    (stage) => {
      const touch = matchMedia("(hover: none)").matches,
        h = still(),
        // What the city was wearing, to put back afterwards.
        was = { id: current.theme.id, live: current.live }
      let g: Siege | null = null,
        key = "",
        dressedFor: When = "now",
        fire = false,
        aim = false,
        loud = 0,
        painted = 0,
        said = "",
        offered = 0,
        wait = 0
      const wear = (w: When) => {
        if (w === dressedFor) return
        dressedFor = w
        if (w === "snow" && current.theme.snow < 0.4)
          setTheme("winter", false, false)
        else if (w !== "snow" && current.theme.id !== was.id)
          setTheme(was.id, was.live, false)
      }
      const fresh = () => {
        g?.drop()
        const { site, rule, when, first, heat } = parts.current,
          level = levelNow(gradeAs(rule)),
          twist = twistAt(gameOf(gradeAs(rule))!, level)
        parts.current.level = level
        at.current = level
        wear(when)
        offered = wait = 0
        g = siege({
          engine: stage.engine,
          ground: world!.ground,
          tops: world!.tops,
          site,
          level,
          rule,
          hurry: twist.includes("quick"),
          packed: twist.includes("crowd"),
          when: when === "now" && current.theme.snow > 0.4 ? "snow" : when,
          seed: rule === "raid" ? dayNo() : Math.floor(Math.random() * 1e6) + 1,
          quirks:
            rule === "raid"
              ? quirksOn(dayNo())
              : heat.filter((q) => !loose_(rule) || !landmark.has(q)),
          heat: rule === "raid" ? 0 : heat.length,
          kit:
            rule === "show"
              ? [...arms].sort((a, b) => a.price - b.price).map((a) => a.id)
              : carried(),
          owned: tosses.filter(hasToss).map((o) => o.id),
          worn: worn(),
          look: mine(),
          first,
          most: 1000,
          upright: () => innerWidth < innerHeight,
          sfx: (s) => void flight.sfx(s),
          shout: (text, long = 1200) => {
            shout(text)
            clearTimeout(loud)
            loud = window.setTimeout(() => shout(""), long)
          },
          met: (who) => {
            if (meet(who) && !foes[who].boss) news("New: " + foes[who].name)
          },
          got: (who) => {
            bagged(who)
          },
          over: (held) => {
            if (document.pointerLockElement) document.exitPointerLock()
            flush()
            const own = g!,
              s = own.told(),
              waves = held ? s.wave : s.wave - 1
            open(false)
            spread(false)
            count(
              "/defend/" + parts.current.site.id + (held ? "/held" : "/lost"),
            )
            window.setTimeout(() => {
              const got = settle(own, waves, held)
              finish({ won: held, waves, ...got })
            }, 1500)
          },
        })
        game.current = g
        fire = aim = false
      }
      const browse = (yes: boolean) => {
        if (yes && document.pointerLockElement) document.exitPointerLock()
        if (!yes) g?.settle(6)
        open(yes)
      }
      return {
        key(k) {
          if (!g || !parts.current.on) return
          if (parts.current.cart) {
            const n = Number(k)
            if (n >= 1 && n <= 3) {
              const id = g.told().deal[n - 1]
              if (id) g.take(id)
            } else if (/^(n|e|enter| )$/.test(k)) browse(false)
            return true
          }
          if (loose_(parts.current.rule) && /^[zxvb]$/.test(k)) return true
          if (/^[1-3]$/.test(k)) g.hold(Number(k) - 1)
          else if (k === "q") g.next()
          else if (k === "r") g.reload()
          else if (k === "g") g.toss()
          else if (k === "t") g.nextToss()
          else if (k === "h") g.eat()
          else if (k === "f") g.melee()
          else if (k === "c") g.dash()
          else if (k === "j") g.jumpAround()
          else if (k === "4") g.special()
          else if (k === " ") g.jump()
          else if (k === "n") g.skip()
          else if (k === "y") flip()
          else if (k === "aim") aim = !aim
          else if (k === "e") {
            if (g.told().use !== "Open the cart") return
            browse(true)
          } else {
            const q = parts.current
            if (k === "z") g.build(q.work)
            else if (k === "x" || k === "v") {
              const own: Built[] = kinds.filter(workable),
                i = own.indexOf(q.work) + (k === "v" ? 1 : -1)
              ready(own[(i + own.length) % own.length])
              void flight.sfx("tap")
            } else if (k === "b") g.build("fix")
            else return
          }
          return true
        },
        press: (down) => void (fire = down),
        second: (down) => void (aim = down),
        frame(dt, now) {
          const q = parts.current,
            want = [q.site.id, q.rule, q.when, q.round, q.heat].join()
          if (want !== key) {
            key = want
            finish(null)
            fresh()
            if (q.on) g!.begin()
          }
          if (!g) return
          const busy = stage.busy() || q.cart,
            d = stage.drag(),
            s = stage.steer(),
            z = stage.zoom(),
            m = g.marks(),
            // Slower the closer it is looking.
            fine =
              (touch ? 0.0062 : 0.0024) * (1 - m.ads * (scoped(g) ? 0.74 : 0.4))
          if (Math.abs(z) > 0.14 && !touch) g.next(z > 0 ? -1 : 1)
          if (!stage.locked() && !touch && !stage.held.has("fire") && aim)
            aim = false
          h.x = busy ? 0 : s.x
          h.y = busy ? 0 : s.y
          h.turn = busy ? 0 : d.x * fine
          h.tip = busy ? 0 : d.y * fine * 0.85
          h.fire = !busy && (fire || stage.held.has("fire"))
          h.aim = aim
          h.run = stage.held.has("shift") || (touch && s.y > 0.92)
          h.use = stage.held.has("e")
          h.touch = touch
          h.auto = touch && q.auto
          stage.view(g.frame(busy ? 0.0001 : Math.min(dt, 0.05), now, h))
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
          // The bar for a reload, and the part of it worth hitting.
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
          const next = g.told()
          // The cart opens by itself, once the dust has settled.
          if (next.phase === "rest" && next.wave > offered && q.on) {
            wait += dt * 5
            if (wait > 1.8) {
              offered = next.wave
              wait = 0
              browse(true)
            }
          }
          const text = JSON.stringify(next)
          if (text !== said) {
            said = text
            tell(next)
          }
          draw(radar.current, g, q.site)
          const way = arrow.current,
            r = next.ring
          if (way && r) {
            const me = g.at()
            way.style.rotate =
              (me.yaw - Math.atan2(r.x - me.x, r.z - me.z)).toFixed(2) + "rad"
          }
        },
        stop() {
          clearTimeout(loud)
          // Walking off still pays for the waves already held.
          const s = g?.told(),
            waves =
              s && /rest|wave/.test(s.phase)
                ? s.wave - Number(s.phase === "wave")
                : 0
          if (g && waves > 0) settle(g, waves, false)
          g?.drop()
          game.current = null
          wear("now")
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
  }
  const begin = () => {
      again((n) => n + 1)
      go(true)
      count("/defend/" + site.id + "/" + rule)
    },
    back = () => {
      open(false)
      go(false)
      finish(null)
      again((n) => n + 1)
    },
    replay = () => {
      open(false)
      again((n) => n + 1)
    }
  const playing = on && !end && t && t.phase !== "pick" && t.phase !== "over",
    g = game.current,
    a = t ? armOf(t.kit[t.arm] ?? "zapper") : null,
    // From scratch, what they carry changes as they go.
    inHand = on && rule === "draft" && t ? t.kit.join() : kitKey,
    bolted = on && rule === "draft" && t ? JSON.stringify(t.fits) : "",
    models = useMemo(
      () =>
        inHand.split(",").map((id) => {
          const coat = armPaint()[id]
          return dressArm(
            id,
            modelOf(armOf(id), coat),
            (bolted ? JSON.parse(bolted) : fitted())[id],
          )
        }),
      // Anything bought changes the balance.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [inHand, bolted, p.curds, round],
    ),
    tale = stories[site.id],
    [green, late] = crispAt(trained().crisp),
    odd = quirksOn(dayNo())
  return (
    <Stage
      title={state === "ready" ? "Hold the line" : "Sounding the alarm"}
      line={on ? site.name : undefined}
      leave={leave}
      play={{
        name: "Hold the line, " + site.name,
        keys: "defend",
        thumbs:
          "Left thumb runs. Drag to look. It fires by itself when something is in the sights.",
        live: !!playing && !cart,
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
      pad={!!playing && !cart}
      right={
        playing && !cart
          ? [
              { k: "fire", name: "Fire", big: true, aim: true },
              { k: "aim", name: t.reticle === "scope" ? "Scope" : "Aim" },
              { k: "c", name: "Dash" },
              { k: " ", name: "Jump" },
              { k: "r", name: "Reload" },
              ...(t.use
                ? [
                    {
                      k: "e",
                      name:
                        t.use === "Mend"
                          ? "Mend"
                          : t.use === "Make it better"
                            ? `Up ${t.worth}`
                            : "Cart",
                    },
                  ]
                : []),
            ]
          : undefined
      }
      tools={
        <>
          {playing && <button onClick={replay}>Restart</button>}
          {playing && <button onClick={back}>Change landmark</button>}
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
          <div className="holdTop">
            <p>
              <b>
                {solo
                  ? t.step
                    ? `Blaster ${t.step[0]} of ${t.step[1]}`
                    : `${t.points.toLocaleString("en-US")} points`
                  : t.phase === "rest"
                    ? t.wave
                      ? `${t.node.name} in ${t.rest}`
                      : `They land in ${t.rest}`
                    : `Wave ${t.wave}${story ? ` of ${WAVES}` : ""}`}
              </b>
              {solo && (
                <span>
                  {Math.floor(t.clock / 60)}:
                  {String(t.clock % 60).padStart(2, "0")}
                </span>
              )}
              {t.step && <span>{t.step[2]} to go</span>}
              {!solo && t.phase === "wave" && <span>{t.left} left</span>}
              {t.phase === "rest" && !cart && (
                <button onClick={() => g?.skip()}>
                  Start now <kbd>N</kbd>
                </button>
              )}
            </p>
            {!solo && t.phase === "wave" && <small>{t.node.name}</small>}
            {t.ring && (
              <p className="holdRing" data-in={t.ring.inside}>
                <i ref={arrow} aria-hidden>
                  ↑
                </i>
                {t.ring.inside
                  ? `In the ring. It moves in ${t.ring.left}`
                  : "Get to the ring"}
              </p>
            )}
            <div className="holdShield" hidden={solo}>
              <i
                className="shieldBar"
                data-low={t.shield < t.most * 0.3 || undefined}
                aria-label={`Shield ${t.shield} of ${t.most}`}
              >
                <i style={{ width: (t.shield / t.most) * 100 + "%" }} />
              </i>
              {t.sides.map((s, i) => (
                <i key={i} className="holdPost" data-out={s <= 0 || undefined}>
                  <i style={{ height: s * 100 + "%" }} />
                </i>
              ))}
            </div>
            {t.boss && (
              <div className="bossBar">
                <span>{t.boss.name}</span>
                <i>
                  <i style={{ width: t.boss.hp * 100 + "%" }} />
                </i>
              </div>
            )}
          </div>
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
            <em ref={tot} />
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
          <div className="holdSelf">
            <i
              className="hpBar"
              aria-label={`Health ${t.hp} of ${t.full}, armor ${t.armor}`}
            >
              <i style={{ width: (t.hp / t.full) * 100 + "%" }} />
              <i className="holdArmor" style={{ width: t.armor + "%" }} />
            </i>
            <button
              className="holdHype"
              disabled={t.hype < 100}
              onClick={() => g?.jumpAround()}
            >
              <i style={{ width: t.hype + "%" }} />
              <span>
                Jump Around <kbd>J</kbd>
              </span>
            </button>
            <button
              className="holdSpecial"
              data-full={t.special >= 100 || undefined}
              data-going={t.going > 0 || undefined}
              disabled={t.special < 100 || t.going > 0}
              onClick={() => g?.special()}
            >
              <i style={{ width: (t.going ? 100 : t.special) + "%" }} />
              <span>
                {a && specials[a.kind].name}
                {t.going > 0 ? ` ${t.going}` : ""} <kbd>4</kbd>
              </span>
            </button>
            {t.combo > 2 && <em>{t.combo} in a row</em>}
            {t.double > 0 && <em>Double damage {t.double}</em>}
            {t.quick > 0 && <em>Quick {t.quick}</em>}
          </div>
          <div className="holdPocket">
            <button
              onClick={() => g?.toss()}
              disabled={!t.tosses[t.toss]}
              aria-label={`Throw ${tossOf(t.toss).name}`}
            >
              <Turntable bits={tossOf(t.toss).bits} wide={40} high={36} />
              <em>{t.tosses[t.toss] ?? 0}</em>
              <kbd>G</kbd>
            </button>
            <button
              onClick={() => g?.eat()}
              aria-label="Eat something"
              disabled={!Object.values(t.snacks).some(Boolean)}
            >
              <Turntable
                bits={
                  snackOf(
                    (Object.keys(t.snacks) as SnackId[]).find(
                      (k) => t.snacks[k],
                    ) ?? "brat",
                  ).bits
                }
                wide={40}
                high={36}
              />
              <em>{Object.values(t.snacks).reduce((q, v) => q + v, 0)}</em>
              <kbd>H</kbd>
              {t.eating > 0 && (
                <i
                  className="holdBite"
                  style={{ width: t.eating * 100 + "%" }}
                />
              )}
            </button>
            <button className="holdMore" onClick={() => spread(!wheel)}>
              {wheel ? "Close" : "Pick"}
            </button>
          </div>
          {wheel && (
            <KitWheel
              t={t}
              throwIt={(id: TossId) => g?.toss(id)}
              eatIt={(id: SnackId) => g?.eat(id)}
              shut={() => spread(false)}
            />
          )}
          <div className="holdArm">
            {(solo && t.step ? [t.kit[t.arm]] : t.kit).map((id, i) => (
              <button
                key={id}
                aria-pressed={!!t.step || i === t.arm}
                aria-label={armOf(id).name}
                style={{ ["--rare" as string]: rarity[armOf(id).rare][1] }}
                onClick={() => g?.hold(i)}
              >
                <Turntable
                  bits={(t.step ? null : models[i]) ?? armOf(id).bits}
                  wide={72}
                  high={36}
                />
                <kbd>{i + 1}</kbd>
              </button>
            ))}
            <p>
              <b data-low={t.ammo <= t.mag * 0.2 || undefined}>
                {t.loading ? "…" : t.ammo}
              </b>
              <span>{t.spare === null ? "no limit" : `+ ${t.spare}`}</span>
              {t.loading > 0 && (
                <i>
                  <i style={{ width: t.loading * 100 + "%" }} />
                </i>
              )}
              <small>
                {a?.name}
                {t.hot > 0 && ` +${t.hot}`}
                {t.crisp > 0 && ", crisp"}
              </small>
            </p>
          </div>
          <div
            className="holdBuild"
            hidden={solo}
            data-rest={t.phase === "rest"}
          >
            <b className="holdScrap">
              <Scrap /> {t.scrap}
            </b>
            <div className="holdWorks" ref={shelf}>
              {kinds.map((k) => {
                const v = works[k],
                  own = workable(k)
                return (
                  <button
                    key={k}
                    aria-pressed={k === work}
                    disabled={!own}
                    data-short={(own && !g?.can(k)) || undefined}
                    aria-label={
                      own
                        ? `${v.name}, ${v.price} scrap. ${v.line}`
                        : `${v.name}, from corps rank ${v.rank}`
                    }
                    title={v.line}
                    onClick={() => {
                      ready(k)
                      g?.build(k)
                    }}
                  >
                    <Turntable
                      bits={pictures[k]}
                      wide={52}
                      high={40}
                      dark={!own}
                    />
                    <span>{own ? v.name : `Rank ${v.rank}`}</span>
                    <small>
                      {own ? v.price : ""}
                      {own && <i>{` ${g?.count(k) ?? 0}/${v.most}`}</i>}
                    </small>
                  </button>
                )
              })}
              <button
                className="worksMend"
                data-short={!g?.can("fix") || undefined}
                onClick={() => g?.build("fix")}
              >
                <Turntable bits={works.fix.base} wide={52} high={40} />
                <span>Mend</span>
                <small>
                  {works.fix.price} <kbd>B</kbd>
                </small>
              </button>
            </div>
            <p className="worksKeys forKeys">
              <kbd>Z</kbd> build <kbd>X</kbd>
              <kbd>V</kbd> change
            </p>
            {t.phase === "rest" && t.wave > 0 && !cart && (
              <button className="main" onClick={() => open(true)}>
                Cart
              </button>
            )}
          </div>
          {t.use && !cart && (
            <p className="holdUse forKeys">
              <kbd>E</kbd>{" "}
              {t.use === "Mend"
                ? "Hold to mend"
                : t.use === "Make it better"
                  ? `Make it better, ${t.worth} scrap`
                  : t.use}
            </p>
          )}
          {t.down > 0 && <p className="callout small">Back up in {t.down}</p>}
          {note && !cart && (
            <p className="guideNote" key={note} role="status">
              {note}
            </p>
          )}
          {big && t.down <= 0 && !cart && (
            <p
              className={big.length > 9 ? "callout small" : "callout medium"}
              key={big}
            >
              {big}
            </p>
          )}
          {!cart && (
            <p className="roamHint forKeys fades" key={"r" + round}>
              Click to take the mouse. Right button aims, R reloads, and R again
              on the green snaps it shut. C dashes, G throws, H eats, F swings,
              E mends.
            </p>
          )}
          {cart && t.phase === "rest" && g && (
            <Cart
              game={g}
              t={t}
              story={story}
              shut={() => {
                g.settle(6)
                open(false)
              }}
            />
          )}
        </>
      )}
      {!on && state === "ready" && (
        <Muster
          modes={emblems}
          mode={rule}
          choose={(id) => {
            play(id as Rule)
            if (id === "raid") pick(ofDay())
            keep("madison-hold-mode", id)
          }}
          places={(raid ? [ofDay()] : sites).map((s) => ({
            id: s.id,
            name: s.name,
            note: story ? (
              <span
                className="musterStars"
                aria-label={`${starsAt(s.id)} of 3 stars`}
              >
                {[1, 2, 3].map((n) => (
                  <Star key={n} on={starsAt(s.id) >= n} />
                ))}
              </span>
            ) : rule === "endless" ? (
              <small>
                {furthest(s.id) ? `Wave ${furthest(s.id)}` : "Not tried yet"}
              </small>
            ) : undefined,
          }))}
          place={site.id}
          pick={(id) => pick(sites.find((s) => s.id === id) ?? sites[0])}
          title={site.name}
          line={
            story ? (
              <>
                {tale.title}. {tale.intro}
              </>
            ) : (
              site.line
            )
          }
          level={gradeAs(rule)}
          kit={kit}
          models={models}
          keys="defend"
          thumbs="Left thumb runs. Drag anywhere to look, or drag on Fire to do both. Pick opens everything you can throw or eat. Stand by a broken shield post and hold Mend."
          badge={<Badge />}
          go={begin}
          verb={solo ? "Start" : "Defend it"}
          extra={
            <div className="holdHow" role="group" aria-label="When">
              {whens.map(([id, name]) => (
                <button
                  key={id}
                  aria-pressed={id === when}
                  onClick={() => during(id)}
                >
                  {name}
                </button>
              ))}
            </div>
          }
        >
          {raid && (
            <div className="quirks">
              {odd.map((q) => (
                <p key={q}>
                  <b>{quirks[q][0]}</b> {quirks[q][1]}.
                </p>
              ))}
            </div>
          )}
          {!raid && (
            <div className="musterHeat">
              <p>
                <b>Make it harder</b>
                {heat.length > 0 && (
                  <em>
                    Pays {Math.round((heated(heat.length) - 1) * 100)}% more
                  </em>
                )}
              </p>
              <div role="group" aria-label="Make it harder">
                {heats
                  .filter((q) => !solo || !landmark.has(q))
                  .map((q) => (
                    <button
                      key={q}
                      aria-pressed={heat.includes(q)}
                      title={quirks[q][1]}
                      onClick={() => {
                        const v = heat.includes(q)
                          ? heat.filter((o) => o !== q)
                          : [...heat, q]
                        turnUp(v)
                        keep("madison-heat", JSON.stringify(v))
                      }}
                    >
                      {quirks[q][0]}
                    </button>
                  ))}
              </div>
              {heat.length > 0 && (
                <small>{quirks[heat[heat.length - 1]][1]}.</small>
              )}
            </div>
          )}
          {story && (
            <div className="musterFoes">
              <p>Who’s in charge of them here</p>
              {bossesOf(site.id).map((k) => (
                <span key={k}>
                  <Turntable
                    bits={bitsOf(k)}
                    wide={96}
                    high={60}
                    dark={!entry(k).n && !entry(k).met}
                  />
                  {entry(k).n || entry(k).met ? foes[k].name : "Not met yet"}
                </span>
              ))}
            </div>
          )}
        </Muster>
      )}
      {end && (
        <Finale
          name={solo ? rules.find((q) => q.id === rule)?.name : site.name}
          big={
            solo
              ? end.score
              : end.won
                ? "Held"
                : `${end.waves} ${end.waves === 1 ? "wave" : "waves"}`
          }
          won={solo ? undefined : end.won}
          fresh={solo && end.score > 0 && end.score >= end.best}
          g={end.g}
          next={replay}
          line={
            solo
              ? said(rule, end)
              : end.won
                ? `${site.name} is still there. Somebody should tell the news.`
                : end.waves
                  ? `They got the shield, but not until wave ${end.waves + 1}.`
                  : "That was quick. Try staying near the shield, and put a turret up first."
          }
          rows={[
            ["Invaders zapped", end.zaps],
            [
              solo ? "Your best" : "Best here",
              solo
                ? end.best
                : `${end.best} ${end.best === 1 ? "wave" : "waves"}`,
            ],
          ]}
          pay={end.pay}
          again={{ label: "Again", go: replay }}
          others={[{ label: "Something else", go: back }]}
        >
          <Gains r={end.corps} list={end.rises} />
        </Finale>
      )}
    </Stage>
  )
}
// These only mean something with a landmark to hold.
const landmark = new Set<Quirk>(["late", "frail", "bossy"])
// Everything somebody can put up, small.
const pictures = Object.fromEntries(
  kinds.map((k) => [
    k,
    [
      ...works[k].base,
      ...(works[k].head ?? []).map((b): Bit => {
        const v = [...b] as unknown as Bit
        v[1] = b[1] + (works[k].up ?? 1.16)
        return v
      }),
    ],
  ]),
) as Record<string, Bit[]>
// A small thing to know each of them by.
const emblem: Record<Rule, Bit[]> = {
    story: bitsOf("blip"),
    endless: bitsOf("skitter"),
    raid: bitsOf("saucer"),
    draft: armOf("zapper").bits,
    bosses: bitsOf("chief"),
    rush: bitsOf("fuse"),
    show: armOf(arms[arms.length - 1].id).bits,
    zone: bitsOf("gumdrop"),
    lone: bitsOf("boxer"),
  },
  emblems = rules.map((r) => ({ ...r, bits: emblem[r.id] }))
const bossesOf = (id: string): Foe[] =>
  Array.from(new Set(stories[id].nodes.flatMap((n) => n.boss ?? []))).slice(-2)
const said = (r: Rule, e: End) =>
  r === "show"
    ? e.won
      ? "Every last one of them. Somebody should put up a plaque."
      : "Out of time, with a few still in the box."
    : r === "zone"
      ? "The ring has stopped moving. You can sit down now."
      : r === "lone"
        ? "That was the one life. It was a good one."
        : `${e.zaps} of them, in two and a half minutes.`
// How far along they are in the Corps, wherever that is worth knowing.
export function Badge() {
  const c = corps()
  return (
    <button
      className="corpsBadge"
      onClick={() =>
        dispatchEvent(new CustomEvent("explore", { detail: "arms:corps" }))
      }
    >
      <b>
        {c.rank}
        {c.stars > 0 && <small>{"★".repeat(Math.min(3, c.stars))}</small>}
      </b>
      <span>
        {c.title}
        <i aria-hidden>
          <i
            style={{
              width:
                Math.min(100, ((c.xp - c.from) / (c.to - c.from)) * 100) + "%",
            }}
          />
        </i>
      </span>
      {c.points > 0 && (
        <em>
          {c.points} {c.points === 1 ? "point" : "points"} to spend
        </em>
      )}
    </button>
  )
}
// What the Corps and each blaster got out of that, as cards rather than a list.
export function Gains({ r, list }: { r: Report; list: Rise[] }) {
  const c = corps(),
    up = r.to - r.from,
    done = [
      ...r.orders.map((o) => ["Order", o]),
      ...r.feats.map((o) => ["Manual", o]),
    ]
  return (
    <section className="fnGains">
      <div className="fnCorps" data-up={up > 0 || undefined}>
        <em>{r.to}</em>
        <div>
          <p>
            <b>{up > 0 ? c.title : "Corps rank"}</b>
            <span>+{r.xp.toLocaleString("en-US")}</span>
          </p>
          <span className="fnBar" aria-hidden>
            <u
              style={{
                width:
                  Math.min(100, ((c.xp - c.from) / (c.to - c.from)) * 100) +
                  "%",
              }}
            />
          </span>
          {up > 0 && (
            <small>
              {up === 1 ? "A point" : `${up} points`} to spend in the Armory
            </small>
          )}
        </div>
      </div>
      {list.slice(0, 4).map((v) => {
        const now = recordOf(v.id).xp,
          from = xpAt(v.to),
          to = xpAt(v.to + 1),
          a = armOf(v.id)
        return (
          <div
            key={v.id}
            className="fnArm"
            data-up={v.to > v.from || undefined}
            style={
              {
                "--tone": "#" + a.ink.toString(16).padStart(6, "0"),
              } as CSSProperties
            }
          >
            <Turntable bits={modelOf(a)} wide={132} high={72} />
            <div>
              <p>
                <b>{a.name}</b>
                <span>
                  {v.to > v.from ? (
                    <>
                      {v.from} <i aria-label="to">▸</i> {v.to}
                    </>
                  ) : (
                    v.to
                  )}
                </span>
              </p>
              <span className="fnBar" aria-hidden>
                <u
                  style={{
                    width:
                      v.to >= RANKS
                        ? "100%"
                        : ((now - from) / (to - from)) * 100 + "%",
                  }}
                />
              </span>
              {v.from < LEARNS && v.to >= LEARNS && (
                <small>
                  <b>{learned[a.kind][0]}</b> {learned[a.kind][1]}
                </small>
              )}
            </div>
            {v.done.length > 0 && (
              <ul aria-label="New parts">
                {v.done.slice(0, 5).map((d) => (
                  <li key={d}>{fittings.find((f) => f.id === d)?.name}</li>
                ))}
                {v.done.length > 5 && (
                  <li data-more>and {v.done.length - 5} more parts</li>
                )}
              </ul>
            )}
          </div>
        )
      })}
      {done.length > 0 && (
        <ul className="fnDone">
          {done.slice(0, 4).map(([k, o]) => (
            <li key={o}>
              <b>{k}</b> {o}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
const scoped = (g: Siege) => g.told().reticle === "scope"
// Round, with whatever is ahead at the top.
function draw(el: HTMLCanvasElement | null, g: Siege, site: Site) {
  const c = el?.getContext("2d")
  if (!el || !c) return
  const W = el.width,
    m = g.at(),
    k = W / 2 / (R * 0.78),
    s = Math.sin(m.yaw),
    q = Math.cos(m.yaw),
    dot = (x: number, z: number, size: number, ink: string) => {
      const dx = x - m.x,
        dz = z - m.z,
        // Right is (-cos, sin), ahead is (sin, cos).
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
  const told = g.told(),
    lone = loose_(told.rule)
  if (!lone) dot(site.at[0], site.at[1], 9, "#9fe8f0")
  if (!lone)
    g.posts.forEach((f) => dot(f.x, f.z, 4, f.hp > 0 ? "#9fe8f0" : "#ff5f78"))
  g.walls.forEach((f) => dot(f.x, f.z, 5, "#b98a62"))
  g.towers.forEach((f) => dot(f.x, f.z, 6, "#7addd6"))
  g.loot.forEach((f) => dot(f.x, f.z, 5, "#7ee0a0"))
  if (told.ring) dot(told.ring.x, told.ring.z, 11, "#ffd04a")
  const cart = g.cart()
  if (cart) dot(cart[0], cart[1], 9, "#ffcf8a")
  for (const e of g.list) {
    if (e.kind === "gopher" && !e.mode) dot(e.x, e.z, 4, "#c98a4a")
    else
      dot(
        e.x,
        e.z,
        e.s.boss ? 11 : e.cap ? 8 : 5,
        e.s.boss || e.cap ? "#ffd04a" : "#ff5f78",
      )
  }
  c.fillStyle = "#ffffff"
  c.fillRect(W / 2 - 2, W / 2 - 5, 4, 8)
}
