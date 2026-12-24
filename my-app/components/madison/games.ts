// Three small games, each drawn on a 320 by 400 canvas. The shell gives them
// taps, keys and time, and asks for a line to show above the picture.
export const W = 320,
  H = 400
export type Game = {
  tap(x: number, y: number): void
  move(x: number, y: number, down: boolean): void
  // Let go, for the games that care.
  up?(): void
  key(k: string, down: boolean): void
  step(dt: number): void
  draw(c: CanvasRenderingContext2D, t: number): void
  hud(): string
  score(): number
  // Why it ended, once it has.
  over(): string
}
const { sin, cos, abs, min, max, floor, hypot, PI, round } = Math
const any = (a: number, b: number) => a + Math.random() * (b - a)
type C = CanvasRenderingContext2D
const box = (c: C, x: number, y: number, w: number, h: number, ink: string) => {
  c.fillStyle = ink
  c.fillRect(round(x), round(y), round(w), round(h))
}
const noise = (n: number) => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453
  return v - floor(v)
}

// -------------------------------------------------------- the winning kick
export function kick(hear: (s: "good" | "bad" | "hit") => void): Game {
  let yards = 25,
    points = 0,
    longest = 0,
    misses = 0,
    wind = 4,
    phase: "aim" | "power" | "fly" | "rest" = "aim",
    t = 0,
    aim = 0,
    power = 0,
    made = false,
    word = "",
    cheer = 0,
    end = 0,
    streak = 0,
    // The ball itself, in pixels off the middle, height, and how far along.
    b = { x: 0, y: 0, vx: 0, vy: 0, q: 0, spin: 0 },
    doink = 0,
    // How long until somebody gets a hand on it.
    rush = 0
  const gap = () => 860 / (yards + 8),
    need = () => min(0.93, 0.42 + (yards - 25) * 0.0125)
  const deal = () => {
    phase = "aim"
    t = any(0, 6)
    rush = 0
    const gust = min(14, 3 + (yards - 25) * 0.4)
    wind = round(any(-gust, gust))
  }
  return {
    tap() {
      if (phase === "aim") {
        phase = "power"
        t = 0
      } else if (phase === "power") {
        phase = "fly"
        t = 0
        doink = 0
        made = false
        word = ""
        hear("hit")
        b = { x: 0, y: 0, vx: aim * 55, vy: 0, q: 0, spin: 0 }
      }
    },
    move() {},
    key(k, down) {
      if (down && (k === " " || k === "enter" || k === "arrowup"))
        this.tap(0, 0)
    },
    step(dt) {
      t += dt
      cheer = max(0, cheer - dt)
      if (phase === "aim" || phase === "power") {
        // The line gives them about four seconds, less from far out.
        rush += dt / max(2.6, 4.6 - (yards - 25) * 0.04)
        if (rush >= 1) {
          phase = "rest"
          t = 0
          made = false
          word = "Blocked"
          misses++
          streak = 0
          hear("bad")
        }
      }
      if (phase === "aim") aim = sin(t * (2 + yards * 0.022))
      if (phase === "power") power = 0.5 - 0.5 * cos(t * (2.7 + yards * 0.02))
      if (phase === "fly") {
        // The wind has the whole flight to work on it, and more at the top.
        const high = sin(min(1, b.q) * PI)
        b.q += dt / 1.35
        b.vx += wind * (yards / 34) * (1.1 + high * 2.2) * dt * 1.35
        b.x += b.vx * dt * 1.35
        b.spin += dt * 18
        const g = gap()
        if (b.q >= 1 && !word) {
          const short = power < need(),
            off = abs(b.x) - g
          if (short) word = "Short"
          else if (abs(off) < 3.4 && !doink) {
            // Off the upright. Which way it comes off is all in the angle.
            doink = 1
            const inside = off < 0
            b.vx = (b.x > 0 ? -1 : 1) * (inside ? 34 : -26) + any(-8, 8)
            word = inside ? "Doink, and in!" : "Doinked out"
            made = inside
            hear("hit")
          } else {
            made = off < 0
            word = made
              ? abs(b.x) < g * 0.2
                ? "Right down the middle"
                : "Good!"
              : b.x < 0
                ? "Wide left"
                : "Wide right"
          }
        }
        if (b.q > 1.18) {
          phase = "rest"
          t = 0
          hear(made ? "good" : "bad")
          if (made) {
            streak++
            points +=
              3 +
              (abs(b.x) < g * 0.2 ? 1 : 0) +
              (yards > 49 ? 2 : 0) +
              (streak > 2 ? 1 : 0)
            longest = max(longest, yards)
            cheer = 1.6
          } else {
            misses++
            streak = 0
          }
        }
      }
      if (phase === "rest" && t > 1.25) {
        if (made) yards = min(68, yards + 5)
        if (misses > 2) end = 1
        else deal()
      }
    },
    draw(c, now) {
      box(c, 0, 0, W, H, "#1b1747")
      box(c, 0, 60, W, 40, "#453581")
      box(c, 0, 92, W, 20, "#93529e")
      // The student section, on its feet when it goes through.
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 54; i++) {
          const n = noise(i * 7 + j * 131),
            hop = cheer
              ? abs(sin(now * 9 + n * 9)) * 5
              : n > 0.8
                ? sin(now * 2 + n * 20)
                : 0
          box(
            c,
            i * 6 + (j % 2) * 3,
            106 + j * 8 - hop,
            4,
            5,
            n < 0.6 ? "#c5203a" : n < 0.85 ? "#fff1e2" : "#7d1730",
          )
        }
      box(c, 0, 176, W, 6, "#201535")
      box(c, 0, 182, W, H, "#2f7a4c")
      for (let i = 0; i < 12; i++) {
        const a = 184 + (i * i * 1.55 + i * 2)
        if (i % 2) box(c, 0, a, W, (i + 1) * 3 + 4, "#378a55")
        box(c, 0, a, W, i > 5 ? 2 : 1, "#d9f2dc55")
      }
      const x = W / 2,
        g = gap(),
        base = 190,
        tall = min(96, 34 + g * 2.2)
      box(c, x - 2, base - 22, 4, 26, "#ffd04a")
      box(c, x - g - 2, base - 24, g * 2 + 4, 4, "#ffd04a")
      box(c, x - g - 2, base - tall, 3, tall - 22, "#ffe58a")
      box(c, x + g - 1, base - tall, 3, tall - 22, "#ffe58a")
      // Which way it blows, from the ribbons on top.
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++)
          box(
            c,
            x + s * g + i * wind * 0.28,
            base - tall + sin(now * 8 + i) * (i * 0.4),
            2,
            2,
            "#f9535f",
          )
      if (phase === "aim" || phase === "power") {
        const to = x + aim * 74
        for (let i = 0; i < 9; i++)
          box(
            c,
            x + ((to - x) * i) / 9 - 1,
            330 - i * 14,
            3,
            6,
            phase === "aim" ? "#fff6c6" : "#a1f5ec",
          )
      }
      if (phase === "power") {
        box(c, 286, 210, 16, 150, "#141132")
        box(c, 288, 212, 12, 146 * (1 - need()), "#4fae62")
        const y = 212 + 146 * (1 - power)
        box(c, 288, y, 12, 146 * power, power >= need() ? "#ffd04a" : "#f9853f")
        box(c, 282, 211 + 146 * (1 - need()), 24, 2, "#fff6e6")
      }
      let bx = x,
        by = 340,
        s = 3
      if (phase === "fly" || phase === "rest") {
        const q = phase === "fly" ? b.q : 1,
          reach = power >= need() ? 1 : power / need()
        bx = x + b.x
        by =
          340 -
          (340 - (base - tall * 0.55)) * q * reach -
          sin(q * PI) * 95 * power
        s = 3 - q * 2.1
        if (phase === "rest") by += t * t * 60
      }
      c.save()
      c.translate(round(bx), round(by))
      if (phase === "fly") c.rotate(floor(b.spin) * 0.7)
      box(c, -3 * s, -4 * s, 6 * s, 8 * s, "#a8543c")
      box(c, -2 * s, -5 * s, 4 * s, 10 * s, "#a8543c")
      box(c, -0.5 * s, -3 * s, s, 6 * s, "#fff6e6")
      c.restore()
      // The other side, coming.
      if (phase !== "rest" || word === "Blocked")
        for (let i = 0; i < 6; i++) {
          const near = phase === "fly" ? min(1, rush + t * 0.3) : rush,
            u = x + (i - 2.5) * (30 + near * 22) + sin(now * 9 + i * 2) * 2,
            y = 226 + near * 92,
            k = 0.55 + near * 0.6
          box(c, u - 6 * k, y - 20 * k, 12 * k, 15 * k, "#26407c")
          box(c, u - 5 * k, y - 31 * k, 10 * k, 11 * k, "#e8e4f4")
          box(
            c,
            u - 11 * k,
            y - (26 + abs(sin(now * 8 + i)) * 12) * k,
            4 * k,
            14 * k,
            "#d8a080",
          )
          box(
            c,
            u + 7 * k,
            y - (26 + abs(sin(now * 8 + i + 1)) * 12) * k,
            4 * k,
            14 * k,
            "#d8a080",
          )
          box(c, u - 5 * k, y - 5 * k, 4 * k, 9 * k, "#e8e4f4")
          box(
            c,
            u + 1 * k,
            y - 5 * k,
            4 * k,
            (9 - abs(sin(now * 12 + i)) * 4) * k,
            "#e8e4f4",
          )
        }
      // The kicker.
      if (phase !== "rest" || by < 380) {
        const kx = 118 + (phase === "fly" ? min(26, t * 90) : 0)
        box(c, kx, 318, 14, 20, "#c5203a")
        box(c, kx + 2, 304, 11, 13, "#fff6e6")
        box(c, kx + 6, 309, 8, 4, "#c5203a")
        box(c, kx + 1, 338, 5, 20, "#fff1e2")
        box(
          c,
          kx + 8,
          338,
          phase === "fly" && t < 0.2 ? 17 : 5,
          phase === "fly" && t < 0.2 ? 6 : 20,
          "#fff1e2",
        )
      }
    },
    hud: () =>
      phase === "rest"
        ? word
        : `${yards} yards, wind ${wind ? abs(wind) + (wind < 0 ? " left" : " right") : "calm"}, ${3 - misses} to miss${rush > 0.6 && phase !== "fly" ? ". Hurry!" : ""}`,
    score: () => points,
    over: () =>
      end
        ? points
          ? `Your longest was from ${longest} yards.`
          : "Three misses. It happens to the best."
        : "",
  }
}

// ----------------------------------------------------------- the ice boat
export function sail(hear: (s: "good" | "bad" | "hit") => void): Game {
  type Thing = {
    kind: "crack" | "shanty" | "flag" | "hole"
    x: number
    y: number
    w: number
    got?: boolean
  }
  let x = W / 2,
    want = W / 2,
    vx = 0,
    far = 0,
    speed = 120,
    flags = 0,
    gust = 0,
    puff = 4,
    next = 200,
    close = 0,
    chain = 0,
    praise = 0,
    said = "",
    why = "",
    left = false,
    right = false,
    things: Thing[] = []
  const trail: [number, number][] = []
  function lay() {
    const hard = min(1, far / 9000),
      r = Math.random()
    if (r < 0.34 + hard * 0.14) {
      const w = 112 - hard * 42
      things.push({
        kind: "crack",
        x: any(20 + w / 2, W - 20 - w / 2),
        y: -30,
        w,
      })
      if (Math.random() < 0.6)
        things.push({
          kind: "flag",
          x: things[things.length - 1].x,
          y: -66,
          w: 14,
        })
    } else if (r < 0.75)
      for (let i = 0; i < 1 + (Math.random() < hard ? 1 : 0); i++)
        things.push({
          kind: "shanty",
          x: any(24, W - 24),
          y: -30 - i * 46,
          w: 26,
        })
    else if (r < 0.88)
      things.push({ kind: "hole", x: any(24, W - 24), y: -30, w: 18 })
    else things.push({ kind: "flag", x: any(30, W - 30), y: -30, w: 14 })
  }
  return {
    tap(a) {
      want = a
    },
    move(a, _, down) {
      if (down) want = a
    },
    key(k, down) {
      if (k === "arrowleft" || k === "a") left = down
      if (k === "arrowright" || k === "d") right = down
    },
    step(dt) {
      if (why) return
      praise = max(0, praise - dt)
      if (!praise) chain = 0
      speed = min(350, 130 + far * 0.018 + chain * 6)
      far += speed * dt
      puff -= dt
      if (puff < 0) {
        gust = gust ? 0 : any(38, 74) * (Math.random() < 0.5 ? -1 : 1)
        puff = gust ? any(1, 1.8) : any(3, 6)
      }
      if (left || right) want = x + (right ? 60 : -60)
      else if (abs(want - x) > 200) want = x
      vx += ((want - x) * 7 + gust - vx) * min(1, dt * 6)
      x = max(12, min(W - 12, x + vx * dt))
      if (left || right) want = x
      next -= speed * dt
      if (next < 0) {
        lay()
        next = max(92, 175 - far * 0.008)
      }
      trail.unshift([x, 0])
      trail.forEach((p) => (p[1] += speed * dt))
      while (
        trail.length > 60 ||
        (trail.length && trail[trail.length - 1][1] > 110)
      )
        trail.pop()
      things.forEach((o) => {
        const was = o.y
        o.y += speed * dt
        const by = 306,
          level = o.y + 10 > by && was - 10 < by + 22
        if (!level) return
        if (o.kind === "flag") {
          if (!o.got && abs(o.x - x) < 18) {
            o.got = true
            flags++
            hear("good")
          }
        } else if (o.kind === "crack") {
          if (o.y > by + 4 && was <= by + 24 && abs(o.x - x) > o.w / 2 - 7)
            why = "Open water"
        } else if (abs(o.x - x) < o.w / 2 + 7)
          why = o.kind === "hole" ? "A fishing hole" : "Somebody’s shanty"
        else if (!o.got && was <= by && abs(o.x - x) < o.w / 2 + 19) {
          // Close enough to read the thermometer.
          o.got = true
          chain = min(5, chain + 1)
          close += 10 * chain
          praise = 1
          said = `Close! +${10 * chain}`
          hear("hit")
        }
      })
      things = things.filter(
        (o) => o.y < H + 40 && !(o.got && o.kind === "flag"),
      )
      if (why) hear("bad")
    },
    draw(c, now) {
      box(c, 0, 0, W, H, "#bfe0f2")
      const off = far % 400
      for (let i = 0; i < 26; i++) {
        const n = noise(i + 3),
          y = (n * 400 + off) % 400
        box(
          c,
          noise(i * 3) * W,
          y,
          14 + n * 40,
          2,
          n > 0.5 ? "#e6f6fd" : "#a5cfe8",
        )
        box(
          c,
          noise(i * 5) * W,
          (noise(i * 9) * 400 + off) % 400,
          3,
          3,
          "#ffffff",
        )
      }
      trail.forEach(([a, b], i) => {
        if (i % 2) return
        box(c, a - 8, 326 + b, 2, 5, "#8fbcd8")
        box(c, a + 7, 326 + b, 2, 5, "#8fbcd8")
      })
      things.forEach((o) => {
        if (o.kind === "crack") {
          for (let i = 0; i < W; i += 8)
            if (abs(i + 4 - o.x) > o.w / 2) {
              const j = noise(i) * 8
              box(c, i, o.y - 2 - j / 2, 8, 16 + j, "#24406e")
              box(c, i, o.y + 1 - j / 2, 8, 3, "#3d6aa0")
            }
        } else if (o.kind === "hole") {
          box(c, o.x - 9, o.y - 4, 18, 12, "#24406e")
          box(c, o.x + 11, o.y - 14, 8, 18, "#c5203a")
          box(c, o.x + 12, o.y - 21, 6, 6, "#ffbe96")
        } else if (o.kind === "shanty") {
          const ink = ["#c5203a", "#2c6e4a", "#e09a3c"][floor(noise(o.x) * 3)]
          box(c, o.x - 13, o.y - 12, 26, 24, ink)
          box(c, o.x - 15, o.y - 16, 30, 7, "#ffffff")
          box(c, o.x - 4, o.y - 2, 8, 14, "#2a1c3a")
          box(c, o.x + 6, o.y - 26, 4, 10, "#4a3a62")
          box(c, o.x + 5 + sin(now * 3) * 2, o.y - 34, 7, 5, "#dfe6f2")
        } else {
          box(c, o.x - 6, o.y - 12, 2, 24, "#4a3a62")
          const f = sin(now * 9 + o.x) > 0 ? 1 : 0
          box(c, o.x - 4, o.y - 12, 14 - f, 9, "#c5203a")
          box(c, o.x - 1, o.y - 9, 2, 4, "#fff")
          box(c, o.x + 2, o.y - 9, 2, 4, "#fff")
        }
      })
      if (gust)
        for (let i = 0; i < 12; i++) {
          const y = noise(i + 40) * H,
            u = (noise(i) * W + now * gust * 9) % W
          box(c, u < 0 ? u + W : u, y, 26, 2, "#ffffffcc")
        }
      // The boat: a plank, three runners and a lot of sail.
      const lean = max(-7, min(7, vx * 0.05))
      box(c, x - 17, 326, 34, 4, "#6b4a35")
      box(c, x - 18, 328, 3, 8, "#3a3a52")
      box(c, x + 15, 328, 3, 8, "#3a3a52")
      box(c, x - 4, 306, 8, 36, "#c5203a")
      box(c, x - 2, 300, 4, 8, "#c5203a")
      box(c, x - 3, 332, 6, 7, "#ffbe96")
      for (let i = 0; i < 13; i++)
        box(
          c,
          x + lean * (i / 13) - (13 - i) * 0.2,
          330 - i * 5,
          4 + (13 - i) * 1.5 * (lean < 0 ? -1 : 1),
          5,
          i % 4 ? "#fff6e6" : "#e6d6c6",
        )
    },
    hud: () =>
      praise
        ? said
        : `${floor(far / 8)} m, ${flags} ${flags === 1 ? "flag" : "flags"}${gust ? (gust < 0 ? ". Gust from the right" : ". Gust from the left") : ""}`,
    score: () => floor(far / 8) + flags * 25 + close,
    over: () => (why ? `${why}, after ${floor(far / 8)} meters.` : ""),
  }
}

// --------------------------------------------------------------- the climb
export function wall(hear: (s: "good" | "bad" | "hit") => void): Game {
  type Hold = { x: number; y: number; kind: 0 | 1 | 2; gone: number }
  const REACH = 104,
    holds: Hold[] = []
  let top = 0,
    at: Hold = { x: 160, y: 0, kind: 0, gone: 0 },
    from = { x: 160, y: 0 },
    swing = 1,
    grip = 1,
    cam = 0,
    best = 0,
    fall = 0,
    vy = 0,
    py = 0,
    why = "",
    side = 1,
    age = 0,
    flow = 0,
    bonus = 0,
    spine = at
  holds.push(at)
  // Every hold can be reached from the one below it, with a few extras beside.
  function build(to: number) {
    while (top < to) {
      const last = spine,
        hard = min(1, top / 5000),
        dy = any(46, 62 + hard * 24),
        room = Math.sqrt(max(0, (REACH - 8) ** 2 - dy * dy)),
        x = max(26, min(W - 26, last.x + any(-room, room)))
      spine = {
        x,
        y: last.y + dy,
        kind: Math.random() < 0.12 ? 1 : Math.random() < hard * 0.55 ? 2 : 0,
        gone: 0,
      }
      holds.push(spine)
      top = spine.y
      // The way on from an extra is the hold it was put next to.
      if (Math.random() < 0.6)
        holds.push({
          x: max(24, min(W - 24, x + any(38, 74) * (x > W / 2 ? -1 : 1))),
          y: spine.y - any(12, 52),
          kind: Math.random() < 0.3 ? 1 : 2,
          gone: 0,
        })
    }
  }
  build(700)
  const go = (h: Hold) => {
    if (why || fall || h === at || h.gone > 1) return
    if (hypot(h.x - at.x, h.y - at.y) > REACH) return hear("bad")
    from = { x: at.x, y: at.y }
    side = h.x < at.x ? -1 : 1
    at = h
    swing = 0
    // Moving before the last swing has died is easier than hanging about.
    flow = age < 0.85 ? min(6, flow + 1) : 0
    bonus += flow > 1 ? flow * 6 : 0
    grip = min(1, grip + (h.kind === 1 ? 0.6 : 0.16) + flow * 0.02)
    age = 0
    hear(h.kind === 1 ? "good" : "hit")
    best = max(best, h.y)
    build(h.y + 700)
    while (holds.length && holds[0].y < cam - 260) holds.shift()
  }
  const screen = (y: number) => 300 - (y - cam)
  return {
    tap(x, y) {
      let near: Hold | null = null,
        d = 34
      holds.forEach((h) => {
        const e = hypot(h.x - x, screen(h.y) - y)
        if (h !== at && h.gone < 1 && e < d) {
          d = e
          near = h
        }
      })
      if (near) go(near)
    },
    move() {},
    key(k, down) {
      if (!down) return
      const lean = {
        arrowleft: -1,
        a: -1,
        arrowup: 0,
        w: 0,
        " ": 0,
        arrowright: 1,
        d: 1,
      }[k]
      if (lean === undefined) return
      const list = holds
        .filter(
          (h) =>
            h !== at &&
            h.gone < 1 &&
            h.y > at.y + 6 &&
            hypot(h.x - at.x, h.y - at.y) <= REACH &&
            (!lean || (h.x - at.x) * lean > 0),
        )
        .sort((a, b) => (lean ? b.y - a.y : abs(a.x - at.x) - abs(b.x - at.x)))
      if (list[0]) go(list[0])
    },
    step(dt) {
      if (why) return
      if (fall) {
        fall += dt
        vy += 900 * dt
        py += vy * dt
        if (fall > 1.1) why = "Out of grip"
        return
      }
      swing = min(1, swing + dt * 6)
      age += dt
      grip -= dt * (0.15 + min(0.3, best / 14000))
      if (at.kind === 2) {
        at.gone = min(1, age / 1.5)
        if (at.gone >= 1) grip = 0
      }
      cam += (at.y - cam) * min(1, dt * 4)
      if (grip <= 0 && best > 0) {
        fall = 0.01
        hear("bad")
      } else grip = max(best ? 0 : 1, grip)
    },
    draw(c, now) {
      box(c, 0, 0, W, H, "#d9c6d6")
      const off = cam % 80
      for (let j = -1; j < 6; j++)
        for (let i = 0; i < 5; i++) {
          const y = j * 80 + off,
            n = noise(i * 3 + (j - floor(cam / 80)) * 17)
          box(
            c,
            i * 64,
            y,
            63,
            79,
            n < 0.3
              ? "#cdb7cd"
              : n < 0.6
                ? "#e2d1dd"
                : n < 0.75
                  ? "#c46a78"
                  : "#d3bfd1",
          )
          box(c, i * 64 + 30, y + 38, 3, 3, "#a48fa8")
        }
      // The tape every ten feet.
      for (let f = floor((cam - 120) / 240); f < (cam + 320) / 240; f++)
        if (f > 0) {
          const y = screen(f * 240)
          box(c, 0, y, W, 2, "#fff6e6")
          for (let i = 0; i < min(8, f); i++)
            box(c, 6 + i * 6, y - 8, 4, 6, "#c5203a")
        }
      holds.forEach((h) => {
        const y = screen(h.y)
        if (y < -20 || y > H + 20 || h.gone >= 1) return
        const near =
            h !== at && hypot(h.x - at.x, h.y - at.y) <= REACH && !fall,
          shake = h.gone ? sin(now * 50) * h.gone * 3 : 0,
          ink = h.kind === 1 ? "#4fae62" : h.kind === 2 ? "#e0702c" : "#4a55b8"
        if (near) box(c, h.x - 13, y - 11, 26, 22, "#ffffffb0")
        box(c, h.x - 9 + shake, y - 6, 18, 12, "#2a1c3a")
        box(c, h.x - 8 + shake, y - 7, 16, 11, ink)
        box(c, h.x - 6 + shake, y - 6, 8, 3, "#ffffff70")
        if (h.kind === 2) box(c, h.x - 1 + shake, y - 7, 2, 11, "#2a1c3a")
      })
      const q = swing * swing * (3 - 2 * swing),
        hx = from.x + (at.x - from.x) * q,
        hy = screen(from.y + (at.y - from.y) * q) - sin(q * PI) * 8 + py,
        sway = sin(now * 2.2) * 3 + (1 - q) * -side * 12,
        bx = hx - side * 8 + sway
      // Rope, arms, body, legs.
      box(c, bx + 1, hy - 420, 2, 440, "#7a5a8e")
      box(c, hx - 3, hy - 2, 6, 24, "#ffbe96")
      box(c, bx + side * -9, hy + 6, 5, 22, "#ffbe96")
      box(c, bx - 5, hy + 12, 12, 11, "#ffbe96")
      box(c, bx - 6, hy + 9, 14, 6, "#4a2c33")
      box(c, bx - 8, hy + 23, 18, 22, "#c5203a")
      box(c, bx - 2, hy + 28, 2, 7, "#fff")
      box(c, bx + 2, hy + 28, 2, 7, "#fff")
      box(c, bx - 8, hy + 45, 18, 5, "#ffd04a")
      const kick = fall ? sin(now * 30) * 6 : sin(now * 2.2 + 1) * 2
      box(c, bx - 8 + kick, hy + 50, 7, 22, "#35427a")
      box(c, bx + 3 - kick, hy + 50, 7, 17, "#35427a")
      box(c, bx - 9 + kick, hy + 71, 9, 5, "#2a1c3a")
      box(c, bx + 3 - kick, hy + 66, 9, 5, "#2a1c3a")
      box(c, 12, H - 22, W - 24, 12, "#2a1c3a")
      box(
        c,
        14,
        H - 20,
        (W - 28) * max(0, grip),
        8,
        grip > 0.5 ? "#4fae62" : grip > 0.25 ? "#ffd04a" : "#f9535f",
      )
    },
    hud: () =>
      best
        ? `${floor(best / 24)} feet. ${grip < 0.3 ? "Move!" : flow > 1 ? `Flow ${flow}` : "Keep moving"}`
        : "Tap a hold you can reach",
    score: () => floor((best + bonus) / 24),
    over: () =>
      why
        ? `${why} at ${floor(best / 24)} feet.${best / 24 > 32 ? " That’s past the top of the real wall." : ""}`
        : "",
  }
}
