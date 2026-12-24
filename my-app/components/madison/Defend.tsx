"use client"
import { useEffect, useRef, useState } from "react"
import { armOf, carried, rarity } from "./arms"
import { read, won } from "./best"
import { count } from "./count"
import { flight } from "./flight"
import { sites, type Site } from "./invaders"
import { earn, levelOf } from "./purse"
import {
  builds,
  levels,
  R,
  siege,
  WAVES,
  type Built,
  type Level,
  type Siege,
  type Told,
} from "./siege"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { loadTops, type Tops } from "./tops"
import { loadGround, type Ground } from "./walk"
import { mine } from "./wardrobe"
import { Curd, usePurse } from "./Wallet"
import { Turntable } from "./Workshop"

// Hold a landmark for ten waves, or for as long as you can. The game itself is
// in siege.ts. This is everything on the glass in front of it.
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
export const heldAt = (id: string) => read("madison-best-defend-" + id)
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
    [level, harder] = useState<Level>("fair"),
    [endless, forever] = useState(false),
    [on, go] = useState(false),
    [round, again] = useState(0),
    [t, tell] = useState<Told | null>(null),
    [big, shout] = useState(""),
    [auto, trigger] = useState(() => kept("madison-autofire") !== "off"),
    [first, view] = useState(() => kept("madison-view") === "first"),
    [shop, open] = useState(false),
    [end, finish] = useState<{
      won: boolean
      waves: number
      zaps: number
      best: number
      pay: number
    } | null>(null),
    p = usePurse(),
    game = useRef<Siege | null>(null),
    radar = useRef<HTMLCanvasElement>(null),
    sights = useRef<HTMLElement>(null),
    pain = useRef<HTMLDivElement>(null),
    parts = useRef({ site, level, endless, on, round, auto, first })
  parts.current = { site, level, endless, on, round, auto, first }
  useEffect(() => {
    void Promise.all([loadGround(), loadTops().catch(() => null)]).then(
      ([ground, tops]) => land({ ground, tops }),
    )
  }, [])
  const kit = carried(),
    kitKey = kit.join()
  const state = useStage(
    !!world,
    (stage) => {
      const touch = matchMedia("(hover: none)").matches
      let g: Siege | null = null,
        key = "",
        fire = false,
        aim = false,
        loud = 0,
        painted = 0,
        said = ""
      const fresh = () => {
        g?.drop()
        const { site, level, endless, first } = parts.current
        g = siege({
          engine: stage.engine,
          ground: world!.ground,
          tops: world!.tops,
          site,
          level,
          endless,
          kit: carried(),
          look: mine(),
          first,
          most: 1000,
          sfx: (s) => void flight.sfx(s),
          shout: (text, long = 1200) => {
            shout(text)
            clearTimeout(loud)
            loud = window.setTimeout(() => shout(""), long)
          },
          over: (win) => {
            if (document.pointerLockElement) document.exitPointerLock()
            const s = g!.told(),
              waves = win ? s.wave : s.wave - 1,
              mode = "defend-" + site.id,
              before = heldAt(site.id),
              best = won(mode, waves)
            won("defend", waves)
            won("zaps", read("madison-best-zaps") + s.zaps)
            count("/defend/" + site.id + (win ? "/held" : "/lost"))
            window.setTimeout(() => {
              const pay = earn(
                mode,
                (waves * 16 + s.zaps * 0.55 + (win && !endless ? 120 : 0)) *
                  levels[level].pay,
                win ? `Held ${site.name}` : `${site.name}, ${waves} waves`,
                {
                  waves,
                  zaps: s.zaps,
                  ...(before && waves > before ? { best: 1 } : {}),
                },
              )
              finish({ won: win, waves, zaps: s.zaps, best, pay })
            }, 1500)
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
          else if (k === "g") g.toss()
          else if (k === " ") g.jump()
          else if (k === "n") g.skip()
          else if (k === "f") flip()
          else if (k === "aim") aim = !aim
          else {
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
            want = [q.site.id, q.level, q.endless, q.round].join()
          if (want !== key) {
            key = want
            finish(null)
            fresh()
            if (q.on) g!.begin()
          }
          if (!g) return
          if (q.on && g.told().phase === "pick") g.begin()
          const busy = stage.busy(),
            d = stage.drag(),
            s = stage.steer(),
            z = stage.zoom(),
            fine = (touch ? 0.0062 : 0.0024) * (aim ? 0.6 : 1)
          if (Math.abs(z) > 0.14 && !touch) g.next(z > 0 ? -1 : 1)
          if (!stage.locked() && !touch && !stage.held.has("fire") && aim)
            aim = false
          stage.view(
            g.frame(busy ? 0.0001 : Math.min(dt, 0.05), now, {
              x: busy ? 0 : s.x,
              y: busy ? 0 : s.y,
              turn: d.x * fine,
              tip: d.y * fine * 0.85,
              fire: !busy && (fire || stage.held.has("fire")),
              aim,
              run: stage.held.has("shift") || (touch && s.y > 0.92),
              touch,
              auto: touch && q.auto,
            }),
          )
          const m = g.marks(),
            el = sights.current
          if (el) {
            el.dataset.on = String(m.who)
            el.dataset.hit = String(m.hit)
            el.dataset.out = String(m.out)
          }
          if (pain.current) {
            const from = g.pain()
            pain.current.style.opacity = from === null ? "0" : "1"
            if (from !== null)
              pain.current.style.setProperty("--from", from.toFixed(2) + "rad")
          }
          if (++painted % 5) return
          const next = g.told(),
            text = JSON.stringify(next)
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
            waves = s && /rest|wave/.test(s.phase) ? s.wave - 1 : 0
          if (s && waves > 0) {
            const { site, level } = parts.current
            won("defend-" + site.id, waves)
            won("defend", waves)
            won("zaps", read("madison-best-zaps") + s.zaps)
            earn(
              "defend-" + site.id,
              (waves * 16 + s.zaps * 0.55) * levels[level].pay,
              `${site.name}, ${waves} ${waves === 1 ? "wave" : "waves"}`,
              { waves, zaps: s.zaps },
            )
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
  }
  const begin = () => {
      again((n) => n + 1)
      go(true)
      count("/defend/" + site.id + "/" + level)
    },
    back = () => {
      go(false)
      finish(null)
      again((n) => n + 1)
    }
  const playing = on && !end && t && t.phase !== "pick",
    a = t ? armOf(t.kit[t.arm] ?? "zapper") : null
  return (
    <Stage
      title={state === "ready" ? "Hold the line" : "Sounding the alarm"}
      line={on ? site.name : undefined}
      leave={leave}
      pad={!!playing}
      right={
        playing
          ? [
              { k: "fire", name: "Fire", big: true, aim: true },
              { k: "aim", name: "Aim" },
              { k: " ", name: "Jump" },
              { k: "g", name: "Throw" },
            ]
          : undefined
      }
      tools={
        <>
          {playing && (
            <button onClick={() => again((n) => n + 1)}>Restart</button>
          )}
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
          <div className="siegeTop">
            <p>
              <b>
                {t.phase === "rest"
                  ? t.wave
                    ? `Wave ${t.wave + 1} in ${t.rest}`
                    : `They land in ${t.rest}`
                  : `Wave ${t.wave}${endless ? "" : ` of ${WAVES}`}`}
              </b>
              {t.phase === "wave" && <span>{t.left} left</span>}
              {t.phase === "rest" && (
                <button onClick={() => game.current?.skip()}>
                  Start now <kbd>N</kbd>
                </button>
              )}
            </p>
            <i
              className="shieldBar"
              data-low={t.shield < t.most * 0.3 || undefined}
              aria-label={`Shield ${t.shield} of ${t.most}`}
            >
              <i style={{ width: (t.shield / t.most) * 100 + "%" }} />
            </i>
            {t.boss && (
              <div className="bossBar">
                <span>{t.boss.name}</span>
                <i>
                  <i style={{ width: t.boss.hp * 100 + "%" }} />
                </i>
              </div>
            )}
          </div>
          <i className="sights" ref={sights} aria-hidden>
            <b />
          </i>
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
          <div className="siegeSelf">
            <i className="hpBar" aria-label={`Health ${t.hp}`}>
              <i style={{ width: t.hp + "%" }} />
            </i>
            {t.double > 0 && <em>Double damage {t.double}</em>}
          </div>
          <div className="siegeArm">
            {t.kit.map((id, i) => (
              <button
                key={id}
                aria-pressed={i === t.arm}
                style={{ ["--rare" as string]: rarity[armOf(id).rare][1] }}
                onClick={() => game.current?.hold(i)}
              >
                <Turntable bits={armOf(id).bits} wide={72} high={36} />
                <kbd>{i + 1}</kbd>
              </button>
            ))}
            <p>
              <b>{t.loading ? "…" : t.ammo}</b>
              <span>/ {t.mag}</span>
              {t.loading > 0 && (
                <i>
                  <i style={{ width: t.loading * 100 + "%" }} />
                </i>
              )}
              <small>{a?.name}</small>
            </p>
          </div>
          <div className="siegeBuild" data-rest={t.phase === "rest"}>
            <b>
              <Scrap /> {t.scrap}
            </b>
            {kinds.map((k) => (
              <button
                key={k}
                disabled={!game.current?.can(k)}
                onClick={() => game.current?.build(k)}
              >
                {builds[k].name}
                <small>
                  {builds[k].price}
                  <kbd>{builds[k].key}</kbd>
                </small>
              </button>
            ))}
          </div>
          {t.down > 0 && <p className="callout small">Back up in {t.down}</p>}
          {big && t.down <= 0 && (
            <p
              className={big.length > 9 ? "callout small" : "callout medium"}
              key={big}
            >
              {big}
            </p>
          )}
          <p className="roamHint forKeys fades" key={round}>
            Click to aim with the mouse. Right button zooms, R reloads, Q swaps,
            G throws, F changes the view.
          </p>
        </>
      )}
      {!on && state === "ready" && (
        <div className="lobby siegeLobby">
          <h2>Hold the line</h2>
          <p>
            Something from past Picnic Point wants a landmark. Pick one and keep
            its shield up for {WAVES} waves.
          </p>
          <div className="siteRow" role="group" aria-label="Landmark">
            {sites.map((s) => (
              <button
                key={s.id}
                aria-pressed={s.id === site.id}
                onClick={() => pick(s)}
              >
                <b>{s.name}</b>
                <small>
                  {heldAt(s.id) >= WAVES
                    ? "Held"
                    : heldAt(s.id)
                      ? `Best ${heldAt(s.id)} waves`
                      : "Not yet held"}
                </small>
              </button>
            ))}
          </div>
          <p className="siteLine">{site.line}</p>
          <div className="siegeKit" key={kitKey + p.curds}>
            {kit.map((id) => (
              <div
                key={id}
                style={{ ["--rare" as string]: rarity[armOf(id).rare][1] }}
              >
                <Turntable bits={armOf(id).bits} wide={96} high={48} />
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
          <div className="siegeHard" role="group" aria-label="How hard">
            {(Object.keys(levels) as Level[]).map((l) => (
              <button
                key={l}
                aria-pressed={l === level}
                onClick={() => harder(l)}
              >
                {levels[l].name}
              </button>
            ))}
            <button aria-pressed={endless} onClick={() => forever(!endless)}>
              Endless
            </button>
          </div>
          <button className="main" onClick={begin}>
            Defend {site.name}
          </button>
          <details open={shop} onToggle={(e) => open(e.currentTarget.open)}>
            <summary>How it works</summary>
            <p className="forThumbs">
              Left thumb runs. Drag anywhere to aim, or drag on Fire to do both.
              It fires by itself when something is in the sights, unless you
              turn that off under the menu. Zapping earns scrap, and scrap buys
              turrets, walls and repairs. Walls and turrets go up right in front
              of you.
            </p>
            <dl className="forKeys keyList">
              <dt>WASD</dt>
              <dd>run, with Shift to sprint and Space to jump</dd>
              <dt>Mouse</dt>
              <dd>aim and fire, with the right button to zoom</dd>
              <dt>1 2 3, Q</dt>
              <dd>change blaster, R to reload</dd>
              <dt>G</dt>
              <dd>throw a giant snowball, which freezes them</dd>
              <dt>Z X V B</dt>
              <dd>turret, wall, mend the shield, overclock</dd>
              <dt>F</dt>
              <dd>first or third person</dd>
            </dl>
          </details>
          <p className="siteLine">
            You’re level {levelOf(p.xp)}, with {p.curds.toLocaleString("en-US")}{" "}
            curds to spend.
          </p>
        </div>
      )}
      {end && (
        <div className="finale" role="status">
          <b>{end.won ? "Held" : `${end.waves} waves`}</b>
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
              Best here <span>{end.best} waves</span>
            </li>
            <li>
              Earned{" "}
              <span>
                <Curd size={15} /> {end.pay}
              </span>
            </li>
          </ol>
          <div className="resultKeys">
            <button className="main" onClick={() => again((n) => n + 1)}>
              Again
            </button>
            <button onClick={back}>Another landmark</button>
          </div>
        </div>
      )}
    </Stage>
  )
}
const Scrap = () => (
  <svg viewBox="0 0 9 9" width="18" shapeRendering="crispEdges" aria-hidden>
    <path fill="#8f88a0" d="M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2z" />
    <path fill="#e8e4ee" d="M3 1h3v1h1v1H3v3H2V2h1z" />
    <path fill="#1a1433" d="M4 3h2v3H4V5H3V4h1z" />
  </svg>
)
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
  g.walls.forEach((f) => dot(f.x, f.z, 5, "#b98a62"))
  g.towers.forEach((f) => dot(f.x, f.z, 6, "#7addd6"))
  for (const e of g.list) {
    const boss = e.kind === "chief" || e.kind === "mother"
    dot(e.x, e.z, boss ? 11 : 5, boss ? "#ffd04a" : "#ff5f78")
  }
  c.fillStyle = "#ffffff"
  c.fillRect(W / 2 - 2, W / 2 - 5, 4, 8)
}
