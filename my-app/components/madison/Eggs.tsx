"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import { critters } from "./critters"
import { eggs, type Effect, type Egg } from "./eggs"
import { flight, type Track } from "./flight"
import { X } from "./icons"
import { views } from "./places"
import { setTheme } from "./themes"

const KEY = "madison-eggs"
const hidden = eggs.map((egg) => {
  if (!egg.leg) return null
  const index = views[egg.leg].findIndex((v) => v.name === egg.sign),
    v = views[egg.leg][index]
  return {
    index,
    at: egg.at ?? ([v.at[0], egg.high ?? v.high, v.at[1]] as const),
  }
})

// -------------------------------------------------------------------- effects
type Dab = (x: number, y: number, w: number, h: number, color: string) => void
type Art = (u: Dab, f: number) => void
const flamingo: Art = (u, f) => {
  u(-1 + f * 2, 0, 2, 17, "#5b4d80")
  u(5 - f * 2, 0, 2, 17, "#5b4d80")
  u(-13, 17, 24, 11, "#fb829c")
  u(-17, 21, 6, 6, "#e0607f")
  u(-9, 20, 15, 5, "#ffb3c1")
  u(8, 24, 5, 18, "#fb829c")
  u(8, 40, 11, 6, "#fb829c")
  u(18, 37, 4, 6, "#fff1d7")
  u(20, 35, 3, 4, "#18163c")
  u(14, 42, 2, 2, "#18163c")
}
const herds: Partial<Record<Effect, [Art[], number]>> = {
  flamingo: [[flamingo], 9],
  turkey: [[critters.turkey], 5],
  goose: [[critters.goose], 7],
  badger: [[critters.badger], 1],
  everyone: [
    [
      critters.badger,
      critters.squirrel,
      critters.goose,
      critters.robot,
      critters.turkey,
      critters.rabbit,
      flamingo,
    ],
    7,
  ],
}
// Little pictures, one character to a pixel.
const shapes: Record<string, string[]> = {
  heart: [".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."],
  note: ["..xx", "..x.", "..x.", "xxx.", "xxx."],
  sun: ["x.x.x", ".xxx.", "xxxxx", ".xxx.", "x.x.x"],
  pin: [".x.", ".x.", "xxx", "xxx", ".x."],
  star: ["..x..", ".xxx.", "xxxxx", ".xxx.", "..x.."],
  penny: [".xx.", "xxxx", "xxxx", ".xx."],
  flake: ["x.x", ".x.", "x.x"],
  petal: [".xx", "xx."],
  brick: ["xxxx", "xxxx"],
  bit: ["xx", "xx"],
  zero: ["xxx", "x.x", "x.x", "x.x", "xxx"],
  one: [".x.", "xx.", ".x.", ".x.", "xxx"],
  brace: [".xx", ".x.", "x..", ".x.", ".xx"],
  hand: ["x.x.x", "x.x.x", "xxxxx", "xxxxx", ".xxx."],
  plane: ["x......", "xxxx...", ".xxxxxx", "xxxx...", "x......"],
  duck: ["..xx.", "..xxx", "x.xx.", "xxxx.", ".xxx."],
}
type Bit = {
  shape: string
  color: string
  x: number
  y: number
  vx: number
  vy: number
  pull: number
  sway: number
  born: number
  life: number
  size: number
}
// [shapes, colours, how many, and how they move]
type Recipe = [string[], string[], number, "burst" | "rise" | "fall" | "streak"]
const recipes: Partial<Record<Effect, Recipe>> = {
  bulbs: [["star", "bit"], ["#ffe39a", "#fff6c6", "#ff8a5c"], 46, "burst"],
  confetti: [["bit", "brick"], ["#e0384a", "#ffffff", "#ffc531"], 90, "burst"],
  code: [
    ["zero", "one", "brace"],
    ["#7addd6", "#a1f5ec", "#c8b3ff"],
    60,
    "fall",
  ],
  plane: [["plane"], ["#ffffff"], 1, "streak"],
  pins: [["pin"], ["#ffffff", "#ffd9d0"], 10, "burst"],
  notes: [["note"], ["#ffc531", "#ffffff", "#e0384a"], 24, "rise"],
  bells: [["note"], ["#ffcf8a", "#c8b3ff", "#7addd6"], 18, "rise"],
  hearts: [["heart"], ["#e0384a", "#fb829c", "#c8a0ff"], 34, "rise"],
  suns: [["sun"], ["#ffc531", "#f9772f", "#4fae62"], 30, "burst"],
  bricks: [["brick"], ["#b8503f", "#d06a50", "#8c3a36"], 40, "burst"],
  pennies: [["penny"], ["#d98a4a", "#ffb873"], 40, "burst"],
  stars: [["star"], ["#ffffff", "#ffe39a", "#a1f5ec"], 14, "streak"],
  petals: [["petal"], ["#fb829c", "#ffd1dc", "#ffc531", "#c8b3ff"], 70, "fall"],
  wave: [["hand", "star"], ["#ffcf8a", "#ffffff"], 14, "rise"],
  bubbles: [["penny", "bit"], ["#58d0f0", "#a0f0ff", "#c08af0"], 40, "rise"],
  ripples: [["bit"], ["#a1f5ec", "#ffffff"], 40, "burst"],
  chalk: [["bit"], ["#ffffff", "#e6e0f0"], 80, "burst"],
  snow: [["flake", "bit"], ["#ffffff", "#cfe8ff"], 90, "fall"],
  splash: [["bit", "duck"], ["#7addd6", "#ffffff", "#ffd84a"], 70, "burst"],
}
// For someone who rings the bells before turning the sound on.
function chime() {
  try {
    const room = new AudioContext(),
      out = room.createGain()
    out.gain.value = 0.13
    out.connect(room.destination)
    ;[392, 523.25, 659.25, 587.33, 392, 783.99].forEach((f, i) => {
      const at = room.currentTime + 0.05 + i * 0.36
      for (const [ratio, loud, long] of [
        [1, 1, 2.2],
        [2, 0.5, 1.4],
        [2.4, 0.28, 0.9],
        [0.5, 0.4, 2.4],
      ]) {
        const tone = room.createOscillator(),
          fade = room.createGain()
        tone.frequency.value = f * ratio
        fade.gain.setValueAtTime(0, at)
        fade.gain.linearRampToValueAtTime(loud, at + 0.008)
        fade.gain.exponentialRampToValueAtTime(0.001, at + long)
        tone.connect(fade).connect(out)
        tone.start(at)
        tone.stop(at + long)
      }
    })
    setTimeout(() => room.close(), 5200)
  } catch {}
}
const UNIT = 3
// One canvas of loose pixels over the page. It only runs while something flies.
function stage(canvas: HTMLCanvasElement) {
  let bits: Bit[] = [],
    walks: { art: Art[]; many: number; born: number }[] = [],
    frame = 0,
    last = 0
  const ctx = canvas.getContext("2d")!
  function draw(now: number) {
    frame = 0
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const w = canvas.width,
      h = canvas.height
    ctx.clearRect(0, 0, w, h)
    bits = bits.filter((b) => now - b.born < b.life && b.y < h + 20)
    for (const b of bits) {
      const age = (now - b.born) / 1000
      if (age < 0) continue
      b.vy += b.pull * dt
      b.x += (b.vx + Math.sin(age * 5 + b.size * 9) * b.sway) * dt
      b.y += b.vy * dt
      // Blinks out instead of fading, the way old sprites do.
      const left = 1 - (age * 1000) / b.life
      if (left < 0.2 && Math.floor(age * 16) % 2) continue
      ctx.fillStyle = b.color
      const s = b.size > 0.8 && b.shape !== "bit" ? 2 : 1
      shapes[b.shape].forEach((row, j) => {
        for (let i = 0; i < row.length; i++)
          if (row[i] === "x")
            ctx.fillRect(Math.round(b.x) + i * s, Math.round(b.y) + j * s, s, s)
      })
    }
    walks = walks.filter((k) => {
      const age = (now - k.born) / 1000,
        gap = 52,
        head = age * 88 - 40
      for (let i = 0; i < k.many; i++) {
        const x = head - i * gap - (i % 2) * 9,
          step = Math.floor(age * 8 + i) % 2,
          hop = Math.abs(Math.sin(age * 9 + i)) * 3
        if (x < -60 || x > w + 40) continue
        k.art[i % k.art.length]((u, v, a, b, c) => {
          ctx.fillStyle = c
          ctx.fillRect(
            Math.round(x + u),
            Math.round(h - 14 - hop - v - b),
            Math.max(1, Math.round(a)),
            Math.max(1, Math.round(b)),
          )
        }, step)
      }
      return head - k.many * gap < w + 60
    })
    if (bits.length || walks.length) frame = requestAnimationFrame(draw)
    else ctx.clearRect(0, 0, w, h)
  }
  return {
    play(effect: Effect, px: number, py: number) {
      canvas.width = Math.ceil(canvas.clientWidth / UNIT)
      canvas.height = Math.ceil(canvas.clientHeight / UNIT)
      const w = canvas.width,
        h = canvas.height,
        x = px / UNIT,
        y = py / UNIT,
        now = performance.now(),
        herd = herds[effect],
        any = (list: string[]) => list[Math.floor(Math.random() * list.length)]
      if (herd) walks.push({ art: herd[0], many: herd[1], born: now })
      const recipe = recipes[effect]
      if (recipe) {
        const [kinds, colors, count, how] = recipe
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2,
            k = Math.random(),
            b: Bit = {
              shape: any(kinds),
              color: any(colors),
              x,
              y,
              vx: Math.cos(a) * (20 + k * 95),
              vy: Math.sin(a) * (20 + k * 70) - 62,
              pull: 175,
              sway: 0,
              born: now,
              life: 1300 + Math.random() * 1100,
              size: Math.random(),
            }
          if (how === "rise")
            Object.assign(b, {
              x: x + (Math.random() - 0.5) * 26,
              vx: (Math.random() - 0.5) * 34,
              vy: -24 - k * 44,
              pull: 0,
              sway: 16,
              born: now + i * 45,
              life: 2300,
            })
          if (how === "fall")
            Object.assign(b, {
              x: Math.random() * w,
              y: -8,
              vx: 0,
              vy: 55 + k * 80,
              pull: 0,
              sway: effect === "code" ? 0 : 26,
              born: now + Math.random() * 1500,
              life: 4600,
            })
          if (how === "streak")
            Object.assign(
              b,
              effect === "plane"
                ? { vx: 105, vy: -34, pull: 30, sway: 20, life: 5200, size: 1 }
                : {
                    x: Math.random() * w * 0.9,
                    y: Math.random() * h * 0.16,
                    vx: 95 + k * 60,
                    vy: 52 + k * 30,
                    pull: 0,
                    born: now + i * 130,
                    life: 900,
                  },
            )
          bits.push(b)
        }
      }
      last = now
      if (!frame) frame = requestAnimationFrame(draw)
    },
    stop: () => cancelAnimationFrame(frame),
  }
}

// ----------------------------------------------------------------------------
type News = { egg?: Egg; title: string; line: string; key: number }
export default function Eggs() {
  const spots = useRef<(HTMLButtonElement | null)[]>([]),
    screen = useRef<HTMLCanvasElement>(null),
    show = useRef<ReturnType<typeof stage> | null>(null),
    wake = useRef<(what: string) => void>(() => {}),
    book = useRef<HTMLDialogElement>(null),
    [found, collect] = useState<string[]>([]),
    [news, tell] = useState<News | null>(null),
    have = useRef<string[]>([]),
    timer = useRef(0)
  const calm = () => document.documentElement.dataset.motion !== "on"
  const announce = useCallback((n: Omit<News, "key">) => {
    tell({ ...n, key: Date.now() })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => tell(null), 6500)
  }, [])
  const crack = useCallback(
    (egg: Egg, x: number, y: number) => {
      if (!calm()) {
        show.current?.play(egg.effect, x, y)
        wake.current(egg.id)
        if (egg.id === "jump") {
          const html = document.documentElement
          delete html.dataset.jumping
          void html.offsetWidth
          html.dataset.jumping = "true"
          setTimeout(() => delete html.dataset.jumping, 3000)
        }
      }
      // The bells ring for anyone who taps them, even with the sound off.
      if (!flight.sfx(egg.effect) && egg.id === "bells") chime()
      announce({ egg, title: egg.name, line: egg.line })
      if (have.current.includes(egg.id)) return
      flight.sfx("found")
      const next = [...have.current, egg.id]
      have.current = next
      collect(next)
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {}
      if (next.length === eggs.length)
        setTimeout(() => {
          setTheme("fireworks")
          flight.sfx("all")
          if (!calm()) show.current?.play("everyone", 0, 0)
          announce({
            title: "You found all " + eggs.length,
            line: "Nobody knows this city better. The fireworks are for you.",
          })
        }, 3200)
    },
    [announce],
  )
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]")
      if (Array.isArray(saved)) {
        have.current = eggs.map((e) => e.id).filter((id) => saved.includes(id))
        collect(have.current)
      }
    } catch {}
    const theater = (show.current = stage(screen.current!))
    const track: Track = (engine, leg, p, opening) => {
      if (engine) wake.current = engine.wake
      const over = document.querySelector(".leg.over")
      hidden.forEach((spot, i) => {
        const el = spots.current[i]
        if (!spot || !el) return
        const egg = eggs[i]
        let on =
          !!engine &&
          !over &&
          !engine.reading(leg, p) &&
          egg.leg === leg &&
          engine.around(leg, spot.index, p, 0.8, egg.early ?? 0.2)
        if (on) {
          const [x, y, far] = engine!.spot(...spot.at, egg.flat)
          on =
            far > 0.4 &&
            far < (egg.reach ?? 240) &&
            x > 0.06 &&
            x < 0.94 &&
            y > 0.1 &&
            y < 0.8 &&
            y > opening[0] &&
            y < opening[1]
          if (on)
            el.style.translate =
              (x * 100).toFixed(2) + "vw " + (y * 100).toFixed(2) + "lvh"
        }
        if (el.hidden === on) el.hidden = !on
      })
    }
    flight.tracks.add(track)
    // Five quick taps on the logo, or the oldest cheat code there is.
    let taps: number[] = [],
      typed: string[] = []
    const code =
      "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a"
    const tap = () => {
      const now = Date.now()
      taps = [...taps.filter((t) => now - t < 2600), now]
      if (taps.length < 5) return
      taps = []
      crack(
        eggs.find((e) => e.id === "badger")!,
        0,
        0,
      )
    }
    const press = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input, textarea, dialog")) return
      typed = [
        ...typed,
        e.key.length === 1 ? e.key.toLowerCase() : e.key,
      ].slice(-10)
      if (typed.join(" ") !== code) return
      typed = []
      if (!calm()) theater.play("everyone", 0, 0)
      announce({ title: "+30 lives", line: "Everybody came out to see that." })
    }
    const open = () => {
      if (!book.current?.open) book.current?.showModal()
      book.current?.focus()
    }
    if (location.hash === "#eggs") open()
    addEventListener("logotap", tap)
    addEventListener("keydown", press)
    addEventListener("eggs", open)
    return () => {
      flight.tracks.delete(track)
      theater.stop()
      clearTimeout(timer.current)
      removeEventListener("logotap", tap)
      removeEventListener("keydown", press)
      removeEventListener("eggs", open)
    }
  }, [announce, crack])
  const close = () => book.current?.close()
  return (
    <>
      <div className="eggs">
        {eggs.map(
          (egg, i) =>
            egg.leg && (
              <button
                key={egg.id}
                ref={(el) => {
                  spots.current[i] = el
                }}
                hidden
                className={found.includes(egg.id) ? "found" : ""}
                aria-label={
                  found.includes(egg.id)
                    ? egg.name + ", again"
                    : "Something is hidden here"
                }
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect()
                  crack(egg, r.left + r.width / 2, r.top + r.height / 2)
                }}
              >
                <i />
              </button>
            ),
        )}
      </div>
      <canvas className="eggShow" ref={screen} aria-hidden />
      <div className="eggNews" role="status">
        {news && (
          <div key={news.key}>
            <p>
              <b>{news.title}</b>
              <span>{news.line}</span>
            </p>
            <button
              onClick={() => {
                tell(null)
                dispatchEvent(new Event("eggs"))
              }}
              aria-label={
                found.length + " of " + eggs.length + " found. See the list"
              }
            >
              {found.length}/{eggs.length}
            </button>
          </div>
        )}
      </div>
      <dialog
        className="eggBook"
        ref={book}
        tabIndex={-1}
        aria-label="Easter eggs"
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <header>
          <h2>
            Easter eggs
            <small>
              {found.length === eggs.length
                ? "All " + eggs.length + " found. Nicely done."
                : found.length +
                  " of " +
                  eggs.length +
                  " found. Tap the sparkles on both rides."}
            </small>
          </h2>
          <button aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </header>
        <ul>
          {eggs.map((egg) => {
            const got = found.includes(egg.id)
            return (
              <li key={egg.id} className={got ? "got" : ""}>
                <i aria-hidden />
                <p>
                  <b>{got ? egg.name : "Not found yet"}</b>
                  <span>{got ? egg.line : egg.hint}</span>
                </p>
              </li>
            )
          })}
        </ul>
      </dialog>
    </>
  )
}
