"use client"
// Small pixel stages that sit inside the chapters. Each one answers the
// controls around it and holds still when motion is off.
import { useEffect, useRef } from "react"

const { sin, cos, round, floor, abs, max, min, hypot, atan2 } = Math
const random = (i: number) => (((sin(i * 173.736) * 34531) % 1) + 1) % 1
type Paint = {
  c: CanvasRenderingContext2D
  w: number
  h: number
  t: number
  dt: number
  box: (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    a?: number,
  ) => void
  glow: (x: number, y: number, r: number, color: string) => void
}
// Runs a low-resolution canvas while it is on screen.
function useStage(scale: number, draw: (p: Paint) => void, key: unknown) {
  const ref = useRef<HTMLCanvasElement>(null),
    latest = useRef(draw),
    wake = useRef(() => {})
  latest.current = draw
  useEffect(() => wake.current(), [key])
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext("2d")
    if (!c) return
    let frame = 0,
      last = 0,
      t = 6,
      visible = false
    const box: Paint["box"] = (x, y, w, h, color, a = 1) => {
      c.globalAlpha = a
      c.fillStyle = color
      c.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h)))
      c.globalAlpha = 1
    }
    const glow: Paint["glow"] = (x, y, r, color) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, "#00000000")
      c.globalCompositeOperation = "lighter"
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
      c.globalCompositeOperation = "source-over"
    }
    const moving = () => document.documentElement.dataset.motion === "on"
    function size() {
      canvas.width = max(60, round(canvas.clientWidth / scale))
      canvas.height = max(20, round(canvas.clientHeight / scale))
      run()
    }
    function run() {
      if (!frame && visible && !document.hidden)
        frame = requestAnimationFrame(tick)
    }
    function tick(now: number) {
      frame = 0
      if (moving() && now - last < 30) return run()
      const dt = min(0.08, (now - last) / 1000)
      last = now
      if (moving()) t += dt
      c!.clearRect(0, 0, canvas.width, canvas.height)
      latest.current({
        c: c!,
        w: canvas.width,
        h: canvas.height,
        t,
        dt: moving() ? dt : 1,
        box,
        glow,
      })
      if (moving()) run()
    }
    wake.current = run
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      run()
    })
    seen.observe(canvas)
    const resize = new ResizeObserver(size)
    resize.observe(canvas)
    window.addEventListener("scenechange", run)
    document.addEventListener("visibilitychange", run)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      resize.disconnect()
      wake.current = () => {}
      window.removeEventListener("scenechange", run)
      document.removeEventListener("visibilitychange", run)
    }
  }, [scale])
  return ref
}
function person(
  box: Paint["box"],
  x: number,
  y: number,
  s: number,
  coat: string,
  stride = 0,
  dir = 1,
) {
  box(x - 2 * s + stride, y - 5 * s, 2 * s, 5 * s, "#1a1433")
  box(x + 1 * s - stride, y - 5 * s, 2 * s, 5 * s, "#1a1433")
  box(x - 3 * s, y - 13 * s, 6 * s, 8 * s, coat)
  box(x - 3 * s + (dir > 0 ? 0 : 4 * s), y - 13 * s, 2 * s, 8 * s, "#00000040")
  box(x - 2 * s, y - 18 * s, 5 * s, 5 * s, "#f0b48c")
  box(x - 3 * s, y - 20 * s, 6 * s, 3 * s, "#c92f3e")
  box(x - 1 * s, y - 22 * s, 2 * s, 2 * s, "#fff0e4")
}

// ---------------------------------------------------- Experience: the hill
export type Role = { name: string; when: string }
const slope = (u: number) =>
  0.84 - 0.56 * (u * u * (3 - 2 * u)) + 0.012 * sin(u * 19)
export function Climb({
  roles,
  selected,
  onSelect,
}: {
  roles: Role[]
  selected: number
  onSelect: (i: number) => void
}) {
  const at = (i: number) => 0.09 + (0.68 * i) / max(1, roles.length - 1)
  const walker = useRef(at(selected))
  const steps = useRef<number[]>([])
  const canvas = useStage(
    2,
    ({ w, h, t, dt, box, glow }) => {
      const y = (u: number) => slope(u) * h
      for (let i = 0; i < 40; i++)
        box(
          random(i) * w,
          random(i + 60) * h * 0.55,
          1,
          1,
          "#ffeef0",
          0.25 + 0.4 * abs(sin(t + i * 3)),
        )
      // Bascom Hall waits at the top.
      const bx = w * 0.885,
        by = y(0.885) + 3,
        k = min(1, w / 520)
      glow(bx, by - 18, 60 * k + 20, "#ffb87022")
      box(bx - 58 * k, by - 28 * k, 116 * k, 32 * k, "#603c5b")
      box(bx - 60 * k, by - 30 * k, 120 * k, 2, "#eaf0ff")
      for (let i = -52; i < 52; i += 8)
        for (let j = 0; j < 3; j++)
          if (abs(i + 2) > 22)
            box(
              bx + i * k,
              by - (24 - j * 8) * k,
              3 * k,
              4 * k,
              random(i + j * 9) > 0.3 ? "#ffd58f" : "#302242",
            )
      box(bx - 24 * k, by - 32 * k, 48 * k, 36 * k, "#302242")
      for (let i = 0; i < 6; i++)
        box(bx + (-22 + i * 8.4) * k, by - 27 * k, 3 * k, 30 * k, "#ffe5a2")
      for (let i = 0; i < 12; i++)
        box(
          bx - (27 - i * 2.2) * k,
          by - (28 + i) * k,
          (54 - i * 4.4) * k,
          1,
          i === 0 ? "#fff3cf" : "#ffc49d",
        )
      for (let x = 0; x < w; x++) {
        const g = y(x / w)
        box(x, g, 1, h - g, "#8d9ad6")
        box(x, g, 1, 2, "#f4f7ff")
        for (let q = 0; q < 6; q++)
          if (random(x * 3 + q) > 0.55)
            box(
              x,
              g + 5 + random(x + q * 71) * (h - g),
              2 + random(x) * 9,
              1,
              random(x + 5) > 0.5 ? "#c5d0f6" : "#7080c2",
            )
      }
      for (let i = 0; i < 13; i++) {
        const u = 0.02 + i * 0.066,
          x = u * w,
          g = y(u) + 1,
          s = 22 + random(i + 4) * 20
        if (u > 0.76 || (w < 260 && i % 2)) continue
        for (let j = 2; j < s; j++) {
          const r = j * (0.16 + random(i * 50 + j) * 0.14)
          box(
            x - r,
            g - s + j,
            r * 2 + 1,
            1,
            j % 5 === 0 ? "#dfe8ff" : "#1b1c44",
          )
        }
      }
      // Fresh prints follow the walker.
      for (const u of steps.current) box(u * w, y(u) + 4, 2, 1, "#5f6db4")
      roles.forEach((_, i) => {
        const x = at(i) * w,
          g = y(at(i)) + 4,
          on = i === selected
        box(x, g - 30, 2, 30, "#17112b")
        box(x - 3, g - 37, 8, 7, on ? "#fff3c4" : "#e0a56a")
        box(x - 4, g - 38, 10, 1, "#17112b")
        glow(
          x + 1,
          g - 33,
          on ? 34 + sin(t * 4) * 2 : 15,
          on ? "#ffd27a90" : "#ffb25e38",
        )
        if (on)
          for (let j = 0; j < 12; j++)
            box(x - 14 + j * 2.4, g + 1 + (j % 3), 2, 1, "#ffe9b8", 0.6)
      })
      const goal = at(selected) + 0.022,
        gap = goal - walker.current
      const move = max(-0.26 * dt, min(0.26 * dt, gap))
      walker.current += move
      const walking = abs(gap) > 0.002
      const trail = steps.current
      if (
        walking &&
        (!trail.length || abs(trail[trail.length - 1] - walker.current) > 0.008)
      )
        trail.push(walker.current)
      if (trail.length > 70) trail.shift()
      person(
        box,
        walker.current * w,
        y(walker.current) + 5,
        1,
        "#b8283a",
        walking ? sin(t * 15) * 2 : 0,
        gap >= 0 ? 1 : -1,
      )
      for (let i = 0; i < w * 0.22; i++) {
        const d = 1 + (i % 3)
        box(
          (random(i + 200) * w + sin(t * 0.7 + i) * 7 + w) % w,
          (random(i + 400) * h + t * d * 9) % h,
          d > 2 ? 2 : 1,
          d > 2 ? 2 : 1,
          "#ffffff",
          0.35 + d * 0.18,
        )
      }
    },
    selected + ":" + roles.length,
  )
  return (
    <div className="climb">
      <canvas ref={canvas} aria-hidden />
      <div role="group" aria-label="Every role">
        {roles.map((role, i) => (
          <button
            key={role.name + i}
            aria-pressed={i === selected}
            aria-label={role.name + ", " + role.when}
            style={{ left: at(i) * 100 + "%", top: slope(at(i)) * 100 + "%" }}
            onClick={() => onSelect(i)}
          >
            <span>{role.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ------------------------------------------------- Skills: constellations
export function Constellation({
  items,
  seed,
}: {
  items: { name: string; tier?: string }[]
  seed: number
}) {
  const lay = (cols: number) => {
    const rows = Math.ceil(items.length / cols)
    return items.map((_, i) => {
      const row = floor(i / cols),
        snake = row % 2 ? cols - 1 - (i % cols) : i % cols,
        jx = random(i * 7 + seed * 31) - 0.5,
        jy = random(i * 11 + seed * 17) - 0.5
      return [
        ((snake + 0.08 + 0.1 * (jx + 0.5)) / cols) * 100,
        ((row + 0.34 + jy * 0.5) / rows) * 100,
      ]
    })
  }
  const wide = lay(3),
    slim = lay(2)
  const canvas = useStage(
    2,
    ({ w, h, t, box }) => {
      for (let i = 0; i < 70; i++)
        box(
          random(i + seed * 100) * w,
          random(i + 500) * h,
          1,
          1,
          i % 5 ? "#9be8d8" : "#ffe5a2",
          0.15 + 0.45 * abs(sin(t * 0.9 + i * 2.3)),
        )
      const p = ((t * 0.22 + 0.4) % 1) * 3
      if (p < 1)
        for (let k = 0; k < 26; k++)
          box(
            w * 0.15 + p * w * 0.6 - k * 2,
            h * 0.08 + p * h * 0.4 - k * 0.9,
            2,
            1,
            "#ffffff",
            (1 - k / 26) * (1 - p),
          )
    },
    seed,
  )
  const line = (points: number[][]) =>
    "M" + points.map((p) => p.map((n) => n.toFixed(2)).join(" ")).join("L")
  return (
    <div
      className="constellation"
      style={
        {
          "--rows": Math.ceil(items.length / 3),
          "--rowsSlim": Math.ceil(items.length / 2),
        } as React.CSSProperties
      }
    >
      <canvas ref={canvas} aria-hidden />
      {[wide, slim].map((points, i) => (
        <svg
          key={i}
          className={i ? "slim" : "wideLines"}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path vectorEffect="non-scaling-stroke" d={line(points)} />
        </svg>
      ))}
      <ul>
        {items.map((item, i) => (
          <li
            key={item.name}
            className={item.tier === "core" ? "bright" : ""}
            style={
              {
                "--x": wide[i][0] + "%",
                "--y": wide[i][1] + "%",
                "--sx": slim[i][0] + "%",
                "--sy": slim[i][1] + "%",
                animationDelay: i * 45 + "ms",
              } as React.CSSProperties
            }
          >
            <i aria-hidden />
            {item.name}
          </li>
        ))}
      </ul>
    </div>
  )
}

// ------------------------------------------------- Projects: the bleachers
export function Crowd({ cheer }: { cheer: string }) {
  const last = useRef(cheer),
    energy = useRef(0),
    bits = useRef<number[][]>([])
  const canvas = useStage(
    2,
    ({ w, h, t, dt, box }) => {
      if (last.current !== cheer) {
        last.current = cheer
        energy.current = 1
        for (let i = 0; i < 90; i++)
          bits.current.push([
            random(i + t) * w,
            h * 0.6,
            (random(i + t * 3) - 0.5) * 70,
            -40 - random(i + t * 7) * 60,
            i,
          ])
      }
      energy.current = max(0, energy.current - dt * 0.45)
      const e = energy.current
      for (let row = 0; row < 3; row++) {
        const s = 0.8 + row * 0.28,
          gap = 10 + row * 3
        for (let i = -1; i < w / gap + 1; i++) {
          const n = i * 7 + row * 131,
            x = i * gap + (row % 2) * 5 + random(n) * 3
          const hop =
            abs(sin(t * (5.2 + random(n + 2) * 0.5) + random(n) * 2)) *
            (2 + e * 11)
          const y = h - (2 - row) * 9 + 9 - hop
          const coat = [
            "#c81f33",
            "#e0384a",
            "#fff0e4",
            "#b81a2e",
            "#c81f33",
            "#412c4c",
          ][floor(random(n + 5) * 6)]
          const dim = row === 0 ? 0.55 : row === 1 ? 0.8 : 1
          box(x - 4 * s, y - 11 * s, 8 * s, 14 * s, coat, dim)
          box(
            x - 2.5 * s,
            y - 17 * s,
            5 * s,
            6 * s,
            ["#e8b08a", "#8a5542", "#c98e6c", "#5a3630"][
              floor(random(n + 9) * 4)
            ],
            dim,
          )
          box(
            x - 3 * s,
            y - 19 * s,
            6 * s,
            3 * s,
            random(n + 3) > 0.5 ? "#c81f33" : "#241733",
            dim,
          )
          if (random(n + 8) > 0.55 - e * 0.5) {
            box(x - 6 * s, y - 20 * s, 2 * s, 10 * s, coat, dim)
            box(x + 4 * s, y - 20 * s, 2 * s, 10 * s, coat, dim)
          }
        }
      }
      bits.current = bits.current.filter((b) => b[1] < h + 4)
      for (const b of bits.current) {
        b[3] += 95 * dt
        b[0] += b[2] * dt
        b[1] += b[3] * dt
        box(
          b[0],
          b[1],
          2,
          b[4] % 2 ? 2 : 1,
          ["#ff4056", "#fff4dc", "#ffd27a"][b[4] % 3],
        )
      }
    },
    cheer,
  )
  return <canvas className="bleachers" ref={canvas} aria-hidden />
}

// --------------------------------------------------- Education: the Terrace
const chair = (() => {
  const base: string[] = [],
    lite: string[] = [],
    dark: string[] = []
  for (let j = -15; j <= 4; j++)
    for (let i = -14; i <= 14; i++) {
      const r = hypot(i, j),
        a = atan2(i, -j)
      if (abs(a) > 1.8 || r > 14.4) continue
      const k = (a / 1.8) * 4.5
      if (r > 12.2 || r < 3.6 || abs(k - round(k)) * r * 0.42 < 0.62)
        (i + j < -4 ? lite : base).push(
          "M" + (i + 15) + " " + (j + 16) + "h1v1h-1z",
        )
    }
  base.push("M4 21h23v4H4z")
  dark.push(
    "M4 24h23v1H4zM6 25h2v7H6zM23 25h2v7h-2zM11 25h2v5h-2zM18 25h2v5h-2z",
  )
  return { base: base.join(""), lite: lite.join(""), dark: dark.join("") }
})()
export function ChairTabs({
  items,
  selected,
  change,
}: {
  items: string[]
  selected: number
  change: (i: number) => void
}) {
  const tones = [
    ["#ffc531", "#ffe08a", "#a8702a"],
    ["#f9772f", "#ffb284", "#a83c2c"],
    ["#45a062", "#86d69a", "#1d4a40"],
  ]
  return (
    <div className="chairs" role="group" aria-label="Education">
      {items.map((item, i) => {
        const [base, lite, dark] = tones[i % 3]
        return (
          <button
            key={item}
            aria-pressed={selected === i}
            onClick={() => change(i)}
          >
            <svg viewBox="0 0 31 33" shapeRendering="crispEdges" aria-hidden>
              <path fill={base} d={chair.base} />
              <path fill={lite} d={chair.lite} />
              <path fill={dark} d={chair.dark} />
            </svg>
            <b>{item}</b>
          </button>
        )
      })}
    </div>
  )
}

// --------------------------------------------------- Contact: open skating
export function Rink() {
  const skater = useRef({ x: 60, y: 60, vx: 0, vy: 0 }),
    target = useRef<{ x: number; y: number; until: number }>({
      x: 0,
      y: 0,
      until: 0,
    }),
    cuts = useRef<number[][]>([])
  const canvas = useStage(
    2,
    ({ w, h, t, dt, box }) => {
      const s = skater.current,
        led = performance.now() < target.current.until
      const gx = led ? target.current.x * w : w * (0.72 + 0.2 * sin(t * 0.55)),
        gy = led ? target.current.y * h : h * (0.5 + 0.3 * sin(t * 1.1))
      const step = min(dt, 0.05)
      s.vx += (gx - s.x) * 5.5 * step
      s.vy += (gy - s.y) * 5.5 * step
      s.vx *= Math.exp(-step * 2.1)
      s.vy *= Math.exp(-step * 2.1)
      s.x += s.vx * step
      s.y += s.vy * step
      const v = hypot(s.vx, s.vy)
      if (v > 6) cuts.current.push([s.x, s.y + 2, t, s.vx / v, s.vy / v])
      while (
        cuts.current.length &&
        (t - cuts.current[0][2] > 5 || cuts.current.length > 420)
      )
        cuts.current.shift()
      for (const [x, y, born, dx, dy] of cuts.current) {
        const a = 0.55 * (1 - (t - born) / 5)
        box(x - dy * 3, y + dx * 1.5, 2, 1, "#dfe6ff", a)
        box(x + dy * 3, y - dx * 1.5, 2, 1, "#a9b4ee", a)
      }
      if (v > 70)
        for (let i = 0; i < 5; i++)
          box(
            s.x - (s.vx / v) * (4 + i * 3) + (random(i + t * 9) - 0.5) * 8,
            s.y - random(i + t * 5) * 6,
            1,
            1,
            "#ffffff",
            0.8,
          )
      const kick = sin(t * 7) * min(3, v / 30)
      box(s.x - 7, s.y + 1, 14, 2, "#05051480")
      person(box, s.x, s.y, 1, "#b8283a", kick, s.vx >= 0 ? 1 : -1)
      box(s.x - 4 + kick, s.y, 5, 1, "#cfe0ff")
      box(s.x + 1 - kick, s.y, 5, 1, "#cfe0ff")
      // The scarf trails behind.
      for (let i = 0; i < 6; i++)
        box(
          s.x - (s.vx / max(20, v)) * i * 2,
          s.y - 13 + sin(t * 9 + i) * min(2, v / 40),
          2,
          2,
          i % 2 ? "#fff0e4" : "#e0384a",
        )
    },
    0,
  )
  useEffect(() => {
    const el = canvas.current!
    function lead(e: PointerEvent) {
      const r = el.getBoundingClientRect()
      if (e.clientY < r.top || e.clientY > r.bottom) return
      target.current = {
        x: (e.clientX - r.left) / r.width,
        y: (e.clientY - r.top + 14) / r.height,
        until: performance.now() + 2600,
      }
    }
    window.addEventListener("pointermove", lead, { passive: true })
    window.addEventListener("pointerdown", lead, { passive: true })
    return () => {
      window.removeEventListener("pointermove", lead)
      window.removeEventListener("pointerdown", lead)
    }
  }, [canvas])
  return <canvas className="rink" ref={canvas} aria-hidden />
}

// ------------------------------------------------------ Drifting seasons
export type Season =
  "leaves" | "snow" | "fireflies" | "confetti" | "petals" | "embers" | "none"
export function season(
  c: CanvasRenderingContext2D,
  kind: Season,
  w: number,
  h: number,
  t: number,
  scroll: number,
  amount: number,
) {
  if (kind === "none" || amount < 0.02) return
  const n = floor(min(80, w * 0.13))
  const wrap = (v: number, m: number) => ((v % m) + m) % m
  for (let i = 0; i < n; i++) {
    const d = 1 + (i % 3)
    let x = random(i + 30) * w,
      y = random(i + 90) * h
    let color = "#ffffff",
      a = amount * (0.22 + d * 0.13),
      s = 1
    if (kind === "fireflies") {
      x += sin(t * 0.5 + i * 2) * 14
      y = wrap(y - scroll * 0.03 * d + cos(t * 0.4 + i) * 9, h)
      a = amount * max(0, sin(t * 1.3 + i * 4)) * 0.85
      color = "#d8ff9a"
      s = 2
    } else if (kind === "embers") {
      x += sin(t * 0.6 + i) * 18
      y = wrap(y - t * 11 * (0.5 + d * 0.3) - scroll * 0.03 * d, h)
      a *= 0.6 + 0.4 * sin(t * 3 + i * 5)
      color = i % 4 ? "#ff9b3d" : "#a66bff"
      s = d > 2 ? 2 : 1
    } else {
      const fall = kind === "snow" ? 9 : kind === "petals" ? 13 : 17
      x += sin(t * 0.7 + i) * 12 - (kind === "snow" ? 0 : t * 6 * d)
      y = wrap(y + t * fall * (0.5 + d * 0.3) - scroll * 0.05 * d, h)
      s = kind === "snow" ? (d > 2 ? 2 : 1) : 2
      color =
        kind === "leaves"
          ? ["#e87a45", "#b84a41", "#ffb25e"][i % 3]
          : kind === "petals"
            ? ["#ffb9cf", "#e888a8", "#ffd3dc"][i % 3]
            : kind === "confetti"
              ? ["#e0384a", "#fff0e4", "#ffd27a"][i % 3]
              : "#ffffff"
    }
    c.globalAlpha = a
    c.fillStyle = color
    c.fillRect(
      floor(wrap(x, w)),
      floor(y),
      s,
      kind === "snow" || kind === "fireflies" ? s : 1 + (floor(t * 3 + i) % 2),
    )
  }
  c.globalAlpha = 1
}
