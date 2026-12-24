"use client"
import "../../app/hold.css"
import { useEffect, useMemo, useRef, useState } from "react"
import { armOf, armPaint, carried, modelOf, rarity } from "./arms"
import { read, won } from "./best"
import { count } from "./count"
import { flight } from "./flight"
import {
  dressArm,
  fitted,
  hasToss,
  snackOf,
  tosses,
  tossOf,
  worn,
  type SnackId,
  type TossId,
} from "./gear"
import { Scrap, Star } from "./HoldIcons"
import { Cart, KitWheel, Lineup } from "./HoldParts"
import { sites, type Site } from "./invaders"
import { earn, levelOf } from "./purse"
import {
  builds,
  levels,
  R,
  siege,
  still,
  WAVES,
  type Built,
  type Level,
  type Siege,
  type Told,
} from "./siege"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { current, setTheme } from "./themes"
import { loadTops, type Tops } from "./tops"
import { loadGround, type Ground } from "./walk"
import { mine } from "./wardrobe"
import { Curd, usePurse } from "./Wallet"
import { stories, type When } from "./waves"
import { Turntable } from "./Workshop"

// Hold a landmark for a story of ten waves, or for as long as you can. The game
// itself is in siege.ts. This is everything on the glass in front of it.
const kinds = Object.keys(builds) as Built[]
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
type End = {
  won: boolean
  waves: number
  zaps: number
  best: number
  pay: number
  stars: number
  fresh: number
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
    [site, pick] = useState<Site>(
      () => sites.find((s) => s.id === start) ?? sites[0],
    ),
    [level, harder] = useState<Level>(
      () => (kept("madison-hold-level") as Level | null) ?? "fair",
    ),
    [story, telling] = useState(() => kept("madison-hold-mode") !== "endless"),
    [when, during] = useState<When>("now"),
    [on, go] = useState(false),
    [round, again] = useState(0),
    [t, tell] = useState<Told | null>(null),
    [big, shout] = useState(""),
    [auto, trigger] = useState(() => kept("madison-autofire") !== "off"),
    [first, view] = useState(() => kept("madison-view") === "first"),
    [cart, open] = useState(false),
    [wheel, spread] = useState(false),
    [end, finish] = useState<End | null>(null),
    p = usePurse(),
    game = useRef<Siege | null>(null),
    radar = useRef<HTMLCanvasElement>(null),
    sights = useRef<HTMLDivElement>(null),
    pain = useRef<HTMLDivElement>(null),
    parts = useRef({
      site,
      level,
      story,
      when,
      on,
      round,
      auto,
      first,
      cart,
      wheel,
    })
  parts.current = {
    site,
    level,
    story,
    when,
    on,
    round,
    auto,
    first,
    cart,
    wheel,
  }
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
      s = g.told(),
      id = q.site.id,
      mode = "defend-" + id,
      before = q.story ? heldAt(id) : furthest(id),
      best = q.story
        ? won(mode, waves)
        : (won(mode, waves), won("endless-" + id, waves)),
      stars = q.story ? g.grade(held) : 0,
      had = starsAt(id),
      fresh = Math.max(0, stars - had)
    won("defend", waves)
    won("zaps", read("madison-best-zaps") + s.zaps)
    if (stars) won("stars-" + id, stars)
    const pay = earn(
      mode,
      (waves * 16 + s.zaps * 0.4 + (held ? 120 : 0) + fresh * 50) *
        levels[q.level].pay,
      held ? `Held ${q.site.name}` : `${q.site.name}, ${waves} waves`,
      {
        waves,
        zaps: s.zaps,
        ...(before && waves > before ? { best: 1 } : {}),
      },
    )
    return { best, pay, stars, fresh, zaps: s.zaps }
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
        const { site, level, story, when, first } = parts.current
        wear(when)
        offered = wait = 0
        g = siege({
          engine: stage.engine,
          ground: world!.ground,
          tops: world!.tops,
          site,
          level,
          story,
          when: when === "now" && current.theme.snow > 0.4 ? "snow" : when,
          seed: Math.floor(Math.random() * 1e6) + 1,
          kit: carried(),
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
          over: (held) => {
            if (document.pointerLockElement) document.exitPointerLock()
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
          if (/^[1-3]$/.test(k)) g.hold(Number(k) - 1)
          else if (k === "q") g.next()
          else if (k === "r") g.reload()
          else if (k === "g") g.toss()
          else if (k === "t") g.nextToss()
          else if (k === "h") g.eat()
          else if (k === "f") g.melee()
          else if (k === "c") g.dash()
          else if (k === "j") g.jumpAround()
          else if (k === " ") g.jump()
          else if (k === "n") g.skip()
          else if (k === "y") flip()
          else if (k === "aim") aim = !aim
          else if (k === "e") {
            if (g.told().use !== "Open the cart") return
            browse(true)
          } else {
            const b = kinds.find((b) => builds[b].key.toLowerCase() === k)
            if (!b) return
            g.build(b)
          }
          return true
        },
        press: (down) => void (fire = down),
        second: (down) => void (aim = down),
        frame(dt, now) {
          const q = parts.current,
            want = [q.site.id, q.level, q.story, q.when, q.round].join()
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
            el.style.setProperty(
              "--gap",
              Math.min(46, 5 + m.wide * innerHeight * 0.9).toFixed(1) + "px",
            )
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
      count("/defend/" + site.id + "/" + (story ? level : "endless"))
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
    models = useMemo(
      () =>
        kitKey.split(",").map((id) => {
          const coat = armPaint()[id]
          return dressArm(id, modelOf(armOf(id), coat), fitted()[id])
        }),
      // Anything bought changes the balance.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [kitKey, p.curds, round],
    ),
    tale = stories[site.id]
  return (
    <Stage
      title={state === "ready" ? "Hold the line" : "Sounding the alarm"}
      line={on ? site.name : undefined}
      leave={leave}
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
                ? [{ k: "e", name: t.use === "Mend" ? "Mend" : "Cart" }]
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
                {t.phase === "rest"
                  ? t.wave
                    ? `${t.node.name} in ${t.rest}`
                    : `They land in ${t.rest}`
                  : `Wave ${t.wave}${story ? ` of ${WAVES}` : ""}`}
              </b>
              {t.phase === "wave" && <span>{t.left} left</span>}
              {t.phase === "rest" && !cart && (
                <button onClick={() => g?.skip()}>
                  Start now <kbd>N</kbd>
                </button>
              )}
            </p>
            {t.phase === "wave" && <small>{t.node.name}</small>}
            <div className="holdShield">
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
            {t.kit.map((id, i) => (
              <button
                key={id}
                aria-pressed={i === t.arm}
                aria-label={armOf(id).name}
                style={{ ["--rare" as string]: rarity[armOf(id).rare][1] }}
                onClick={() => g?.hold(i)}
              >
                <Turntable
                  bits={models[i] ?? armOf(id).bits}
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
              </small>
            </p>
          </div>
          <div className="holdBuild" data-rest={t.phase === "rest"}>
            <b className="holdScrap">
              <Scrap /> {t.scrap}
            </b>
            {kinds.map((k) => (
              <button key={k} disabled={!g?.can(k)} onClick={() => g?.build(k)}>
                {builds[k].name}
                <small>
                  {builds[k].price}
                  <kbd>{builds[k].key}</kbd>
                </small>
              </button>
            ))}
            {t.phase === "rest" && t.wave > 0 && !cart && (
              <button className="main" onClick={() => open(true)}>
                Cart
              </button>
            )}
          </div>
          {t.use && !cart && (
            <p className="holdUse forKeys">
              <kbd>E</kbd> {t.use === "Mend" ? "Hold to mend" : t.use}
            </p>
          )}
          {t.down > 0 && <p className="callout small">Back up in {t.down}</p>}
          {big && t.down <= 0 && !cart && (
            <p
              className={big.length > 9 ? "callout small" : "callout medium"}
              key={big}
            >
              {big}
            </p>
          )}
          {!cart && (
            <p className="roamHint forKeys fades" key={round}>
              Click to take the mouse. Right button aims, R reloads, C dashes, G
              throws, H eats, F swings, E mends.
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
        <div className="lobby holdLobby">
          <h2>Hold the line</h2>
          <div className="holdTabs" role="group" aria-label="What to play">
            <button
              aria-pressed={story}
              onClick={() => {
                telling(true)
                keep("madison-hold-mode", "story")
              }}
            >
              <b>Story</b>
              <small>Ten waves, one landmark, three stars</small>
            </button>
            <button
              aria-pressed={!story}
              onClick={() => {
                telling(false)
                keep("madison-hold-mode", "endless")
              }}
            >
              <b>Endless</b>
              <small>Pick your way through as many as you can</small>
            </button>
          </div>
          <div className="holdSites" role="group" aria-label="Landmark">
            {sites.map((s) => (
              <button
                key={s.id}
                aria-pressed={s.id === site.id}
                onClick={() => pick(s)}
              >
                <b>{s.name}</b>
                {story ? (
                  <span aria-label={`${starsAt(s.id)} of 3 stars`}>
                    {[1, 2, 3].map((n) => (
                      <Star key={n} on={starsAt(s.id) >= n} />
                    ))}
                  </span>
                ) : (
                  <small>
                    {furthest(s.id)
                      ? `Best ${furthest(s.id)} ${furthest(s.id) === 1 ? "wave" : "waves"}`
                      : "Not tried yet"}
                  </small>
                )}
              </button>
            ))}
          </div>
          <p className="holdLine">
            {story ? (
              <>
                <b>{tale.title}.</b> {tale.intro} One star for holding it, one
                for keeping half the shield, one for never going down.
              </>
            ) : (
              site.line
            )}
          </p>
          <div className="holdKit" key={kitKey + p.curds}>
            {kit.map((id, i) => (
              <div
                key={id}
                style={{ ["--rare" as string]: rarity[armOf(id).rare][1] }}
              >
                <Turntable bits={models[i]} wide={96} high={48} />
                <span>{armOf(id).name}</span>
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
          <div className="holdHow" role="group" aria-label="How hard">
            {(Object.keys(levels) as Level[]).map((l) => (
              <button
                key={l}
                aria-pressed={l === level}
                onClick={() => {
                  harder(l)
                  keep("madison-hold-level", l)
                }}
              >
                {levels[l].name}
              </button>
            ))}
          </div>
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
          <button className="main" onClick={begin}>
            Defend {site.name}
          </button>
          <details>
            <summary>How it works</summary>
            <p className="forThumbs">
              Left thumb runs. Drag anywhere to look, or drag on Fire to do
              both. It fires by itself when something is in the sights, unless
              you turn that off in the menu at the top. Aim looks down the
              blaster. Pick opens everything you can throw or eat. Stand by a
              broken shield post and hold Mend.
            </p>
            <dl className="forKeys keyList">
              <dt>WASD</dt>
              <dd>run, Shift to sprint, Space to jump</dd>
              <dt>C</dt>
              <dd>
                dash, or slide if you’re sprinting. Nothing hits you for a
                moment
              </dd>
              <dt>Mouse</dt>
              <dd>fire, and the right button looks down the sights</dd>
              <dt>1 2 3, Q</dt>
              <dd>change blaster, R to reload, F to swing it</dd>
              <dt>G, T</dt>
              <dd>throw a grenade, change which one</dd>
              <dt>H</dt>
              <dd>eat something. Health only comes halfway back by itself</dd>
              <dt>Z X V B</dt>
              <dd>turret, wall, fog, mend everything</dd>
              <dt>E</dt>
              <dd>hold beside a post, turret or wall to mend it</dd>
              <dt>J</dt>
              <dd>Jump Around, when the bar is full</dd>
              <dt>Y</dt>
              <dd>first or third person</dd>
            </dl>
          </details>
          <details>
            <summary>Who’s coming</summary>
            <Lineup />
          </details>
          <p className="holdLine">
            You’re level {levelOf(p.xp)}, with {p.curds.toLocaleString("en-US")}{" "}
            curds to spend.
          </p>
        </div>
      )}
      {end && (
        <div className="finale" role="status">
          <b>{end.won ? "Held" : `${end.waves} waves`}</b>
          {story && (
            <p className="holdStars" aria-label={`${end.stars} of 3 stars`}>
              {[1, 2, 3].map((n) => (
                <Star key={n} on={end.stars >= n} />
              ))}
            </p>
          )}
          <p>
            {end.won
              ? `${site.name} is still there. Somebody should tell the news.`
              : end.waves
                ? `They got the shield, but not until wave ${end.waves + 1}.`
                : "That was quick. Try staying near the shield, and put a turret up first."}
          </p>
          <ol>
            <li>
              Invaders zapped <span>{end.zaps}</span>
            </li>
            <li>
              Best here{" "}
              <span>
                {end.best} {end.best === 1 ? "wave" : "waves"}
              </span>
            </li>
            <li>
              Earned{" "}
              <span>
                <Curd size={15} /> {end.pay}
              </span>
            </li>
          </ol>
          <div className="resultKeys">
            <button className="main" onClick={replay}>
              Again
            </button>
            <button onClick={back}>Another landmark</button>
          </div>
        </div>
      )}
    </Stage>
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
  dot(site.at[0], site.at[1], 9, "#9fe8f0")
  g.posts.forEach((f) => dot(f.x, f.z, 4, f.hp > 0 ? "#9fe8f0" : "#ff5f78"))
  g.walls.forEach((f) => dot(f.x, f.z, 5, "#b98a62"))
  g.towers.forEach((f) => dot(f.x, f.z, 6, "#7addd6"))
  g.loot.forEach((f) => dot(f.x, f.z, 5, "#7ee0a0"))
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
