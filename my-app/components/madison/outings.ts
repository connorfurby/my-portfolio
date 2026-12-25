import { edge, twisted } from "./ladder"
import type { Bit, Engine, Figure, Prop } from "./engine"
import { bodyOf, goose, stance } from "./figures"
import { carts } from "./mall"
import type { SoundName } from "./sound"
import type { Ground } from "./walk"

// Things to do out in the city itself, on foot, with everybody else still going
// past. Each one is told where the walker is every frame and answers with what
// to show: a line of text, somewhere to point the arrow, and what the button
// does. Disc golf takes over the camera as well.
const { sin, cos, abs, hypot, atan2, max, min, floor, round, PI } = Math
type P2 = [number, number]
export type Told = {
  goal: string
  to?: P2 | null
  // What the button says, when there is something to press it for.
  button?: string
  // How far to lift the chin for it.
  tilt?: number
}
export type Outing = {
  tick(dt: number, time: number): Told
  press(): void
  drop(): void
}
export type Way = {
  engine: Engine
  ground: Ground
  me: { x: number; y: number; z: number; pace: number }
  // Which way the head is turned.
  look(): number
  sound(s: SoundName): void
  say(text: string): void
  // Points, and what to tell them. Higher is always better.
  done(score: number, text: string): void
}
export type OutingId = "geese" | "papers" | "lunch" | "photos" | "sprint"
const any = (a: number, b: number) => a + Math.random() * (b - a)
const near = (a: P2, b: { x: number; z: number }) =>
  hypot(a[0] - b.x, a[1] - b.z)
const clock = (s: number) =>
  `${floor(max(0, s) / 60)}:${String(floor(max(0, s)) % 60).padStart(2, "0")}`

// Somewhere open to stand within r of a point.
function open(g: Ground, [x, z]: P2, r: number, tries = 40): P2 | null {
  for (let i = 0; i < tries; i++) {
    const a = any(0, PI * 2),
      d = Math.sqrt(Math.random()) * r,
      u = x + cos(a) * d,
      v = z + sin(a) * d
    let ok = true
    for (const [p, q] of [
      [0, 0],
      [1.2, 0],
      [-1.2, 0],
      [0, 1.2],
      [0, -1.2],
    ])
      if (g.low(u + p, v + q) === null) ok = false
    if (ok) return [u, v]
  }
  return null
}
// A ring of light on the grass.
const hoop = (r: number, ink: number, n = 26): Bit[] =>
  Array.from({ length: n }, (_, i): Bit => {
    const a = (i / n) * PI * 2
    return [cos(a) * r, 0.02, sin(a) * r, 0.5, 0.12, 0.5, ink, 0.8, a]
  })

// ------------------------------------------------------------- goose patrol
export const LAWN: P2 = [-1505, -62],
  PEN: P2 = [-1447, -72]
function geese(w: Way): Outing {
  const { engine: e, ground: g, me } = w,
    R = 8,
    pen = e.make(hoop(R, 0xffd04a)),
    sign = e.make([
      [0, 0, 0, 0.16, 2.2, 0.16, 0x6a4434],
      [0, 1.6, 0, 1.9, 0.8, 0.14, 0xfff0d0, 0.2],
      [0, 1.85, 0.08, 1.2, 0.14, 0.06, 0xc5203a, 0.4],
    ])
  pen.at(PEN[0], (g.low(...PEN) ?? 0) + 0.02, PEN[1])
  sign.at(PEN[0] - R, g.low(PEN[0] - R, PEN[1]) ?? 0, PEN[1], PI / 2)
  type Goose = {
    x: number
    z: number
    vx: number
    vz: number
    yaw: number
    beat: number
    in: boolean
    whim: number
    body: Figure
  }
  const flock = Array.from({ length: 8 }, (_, i): Goose => {
    const at = open(g, LAWN, 20) ?? LAWN
    return {
      x: at[0],
      z: at[1],
      vx: 0,
      vz: 0,
      yaw: i,
      beat: i,
      in: false,
      whim: i * 2.1,
      body: e.figure(goose),
    }
  })
  let left = 120 - edge(50),
    over = false,
    honk = 0
  w.say(
    "Herd all eight into the gold ring. They run away from you, so walk around behind them.",
  )
  // Dots behind every goose still loose, for where to stand.
  const signs = e.swarm(48)
  return {
    press() {},
    tick(dt, time) {
      if (!over) left -= dt
      honk -= dt
      const cx = flock.reduce((s, o) => s + o.x, 0) / flock.length,
        cz = flock.reduce((s, o) => s + o.z, 0) / flock.length
      let home = 0,
        marks = 0
      for (const o of flock) {
        const d = near([o.x, o.z], me),
          p = near(PEN, o)
        if (p < R - 0.6 && !o.in) {
          o.in = true
          w.sound("coin")
        }
        if (p > R + 1) o.in = false
        if (o.in) home++
        let ax = 0,
          az = 0
        // Away from whoever is bothering them, faster the closer they are.
        const scare = max(0, 1 - d / (me.pace > 8 ? 11 : 8))
        if (scare && d > 0.01) {
          ax += ((o.x - me.x) / d) * scare * 26
          az += ((o.z - me.z) / d) * scare * 26
          if (scare > 0.55 && honk < 0) {
            w.sound("goose")
            honk = 1.4
          }
        }
        for (const q of flock) {
          const s = hypot(o.x - q.x, o.z - q.z)
          if (q === o || s > 2.2 || s < 0.01) continue
          ax += ((o.x - q.x) / s) * (2.2 - s) * 6
          az += ((o.z - q.z) / s) * (2.2 - s) * 6
        }
        // Birds of a feather. Once they are in, they lose interest in leaving.
        ax += (cx - o.x) * 0.06
        az += (cz - o.z) * 0.06
        if (o.in) {
          ax += (PEN[0] - o.x) * 1.5
          az += (PEN[1] - o.z) * 1.5
        } else {
          ax += sin(time * 0.4 + o.whim) * 1.3
          az += cos(time * 0.33 + o.whim * 2) * 1.3
        }
        const most =
            1 +
            edge(1.4) +
            scare * (8.5 + edge(3)) * (twisted("quick") ? 1.25 : 1),
          k = Math.exp(-dt * 2.4)
        o.vx = o.vx * k + ax * dt
        o.vz = o.vz * k + az * dt
        const v = hypot(o.vx, o.vz)
        if (v > most) {
          o.vx *= most / v
          o.vz *= most / v
        }
        const x = o.x + o.vx * dt,
          z = o.z + o.vz * dt,
          h = g.low(x, z),
          was = g.low(o.x, o.z) ?? 0
        if (h !== null && abs(h - was) < 0.7) {
          o.x = x
          o.z = z
        } else {
          // Turned round at a wall, and pushed toward the open side.
          o.vx = (LAWN[0] - o.x) * 0.12
          o.vz = (LAWN[1] - o.z) * 0.12
        }
        const pace = min(v, 6)
        if (pace > 0.25) {
          let turn = atan2(o.vx, o.vz) - o.yaw
          turn = ((((turn + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
          o.yaw += turn * min(1, dt * 8)
        }
        o.beat += pace * dt * 3.4
        const y = g.low(o.x, o.z) ?? 0
        if (!o.in) {
          // Dots on the grass where to stand to send this one home.
          const away = hypot(o.x - PEN[0], o.z - PEN[1]) || 1,
            bx = (o.x - PEN[0]) / away,
            bz = (o.z - PEN[1]) / away
          for (let i = 1; i < 4; i++)
            signs.set(
              marks++,
              o.x + bx * i * 1.5,
              (g.low(o.x + bx * i * 1.5, o.z + bz * i * 1.5) ?? y) + 0.16,
              o.z + bz * i * 1.5,
              0.12 + i * 0.05,
              i === 3 ? 0x7fe3f4 : 0xffd04a,
              1,
            )
          signs.set(
            marks++,
            o.x,
            y + 2.3 + sin(time * 4) * 0.12,
            o.z,
            0.3,
            0xffd04a,
            1,
          )
        }
        o.body.pose({
          x: o.x,
          y: y + abs(sin(o.beat)) * 0.05 * pace,
          z: o.z,
          yaw: o.yaw,
          floor: y,
          size: 0.8,
          ...stance(
            {
              beat: o.beat,
              pace: pace / 4,
              // Wings out when somebody runs at them.
              wave: scare > 0.6 ? 1 : 0,
            },
            time + o.whim,
          ),
        })
      }
      signs.draw(marks)
      if (!over && (home === flock.length || left <= 0)) {
        over = true
        const all = home === flock.length
        w.done(
          home * 5 + (all ? round(left) : 0),
          all
            ? `All eight, with ${round(left)} seconds left. They’re already plotting.`
            : `${home} of 8. The rest have the hill now.`,
        )
      }
      return {
        goal: `${home} of 8 in, ${clock(left)}`,
        to: PEN,
      }
    },
    drop() {
      pen.drop()
      sign.drop()
      signs.drop()
      flock.forEach((o) => o.body.drop())
    },
  }
}

// ------------------------------------------------------- somebody's homework
export const MALL: P2 = [-1212, -96]
function papers(w: Way): Outing {
  const { engine: e, ground: g, me } = w,
    cubes = e.swarm(160),
    ALL = 20
  type Sheet = {
    x: number
    z: number
    y: number
    up: number
    n: number
    got: number
  }
  const sheets = Array.from({ length: ALL }, (_, i): Sheet => {
    const at = open(g, MALL, 32) ?? MALL
    return {
      x: at[0],
      z: at[1],
      y: (g.low(...at) ?? 0) + 0.3,
      up: 0,
      n: i * 1.7,
      got: 0,
    }
  })
  let left = 70 - edge(28),
    over = false,
    gust = 3,
    way = any(0, 6),
    blow = 0
  w.say("Twenty pages of somebody’s problem set. The wind has read all of it.")
  return {
    press() {},
    tick(dt, time) {
      if (!over) left -= dt
      gust -= dt
      if (gust < 0) {
        // Blows one way for a bit, then thinks again.
        gust = any(2.4, 5)
        way += any(-1.6, 1.6)
        blow = any(2.4, 7.4) * (1 + edge(0.5)) * (twisted("wind") ? 1.4 : 1)
        w.sound("swish")
      }
      let n = 0,
        have = 0,
        best = 1e9,
        to: P2 | null = null
      for (const s of sheets) {
        if (s.got) {
          have++
          continue
        }
        const loose = 0.5 + 0.5 * sin(time * 1.3 + s.n),
          v = blow * loose * min(1, gust)
        // It curls back round before it gets away for good.
        const far = near(MALL, s),
          home = max(0, far - 34) * 0.14
        const vx =
            cos(way + sin(s.n) * 0.5) * v +
            ((MALL[0] - s.x) / max(1, far)) * home,
          vz =
            sin(way + sin(s.n) * 0.5) * v +
            ((MALL[1] - s.z) / max(1, far)) * home,
          x = s.x + vx * dt,
          z = s.z + vz * dt,
          h = g.low(x, z)
        if (h !== null && h < s.y + 2.5) {
          s.x = x
          s.z = z
        } else s.n += 1.1
        const low = (g.low(s.x, s.z) ?? s.y) + 0.14,
          want = low + loose * loose * (0.4 + blow * 0.26)
        s.y += (want - s.y) * min(1, dt * 3)
        const d = near([s.x, s.z], me)
        if (d < 1.7 && s.y < me.y + 3) {
          s.got = 1
          have++
          w.sound(have % 5 ? "notes" : "coin")
          continue
        }
        if (d < best) {
          best = d
          to = [s.x, s.z]
        }
        const a = time * 2.2 + s.n,
          tip = sin(time * 3 + s.n) * 0.16
        for (const [u, q] of [
          [-0.3, -1],
          [0.3, 1],
        ])
          for (const v of [-0.4, 0, 0.4])
            cubes.set(
              n++,
              s.x + cos(a) * u - sin(a) * v,
              s.y + tip * q,
              s.z + sin(a) * u + cos(a) * v,
              0.42,
              v ? 0xffffff : 0xdfe8ff,
              0.55,
            )
      }
      cubes.draw(n)
      if (!over && (have === ALL || left <= 0)) {
        over = true
        w.done(
          have * 2 + (have === ALL ? round(left) : 0),
          have === ALL
            ? "Every page, and in order. Page nine had a mistake on it, so you fixed that too."
            : `${have} of ${ALL} pages. Call it partial credit.`,
        )
      }
      return { goal: `${have} of ${ALL} pages, ${clock(left)}`, to }
    },
    drop: () => cubes.drop(),
  }
}

// --------------------------------------------------------------- lunch rush
const dishes: [string, number, number][] = [
  ["Pad thai", 0xe8a04a, 0x6cc05a],
  ["Arepas", 0xffcf4a, 0xc5203a],
  ["Dumplings", 0xfff0d8, 0x7a4a2c],
  ["Curry", 0xf08a3c, 0xfff0d8],
  ["Falafel", 0x9a6a3c, 0x6cc05a],
  ["Tamales", 0xe0c080, 0xc5203a],
]
const meal = (a: number, b: number): Bit[] => [
  [0, 0, 0, 0.7, 0.26, 0.5, 0xfff6ec],
  [0, 0.24, 0, 0.6, 0.12, 0.4, a, 0.1],
  [0.12, 0.34, 0.04, 0.2, 0.08, 0.16, b, 0.15],
]
function lunch(w: Way): Outing {
  const { engine: e, ground: g, me } = w,
    [cx, cz, side] = carts[2],
    WINDOW: P2 = [cx, cz + side * 3.2]
  const post = e.make(hoop(1.8, 0x7addd6, 14))
  post.at(WINDOW[0], (g.low(...WINDOW) ?? me.y) + 0.02, WINDOW[1])
  type Guest = {
    at: P2
    y: number
    dish: number
    wait: number
    full: number
    body: Figure
    tag: Prop
    seed: number
    fed: number
  }
  let guests: Guest[] = [],
    tray: { dish: number; prop: Prop }[] = [],
    left = 110 - edge(35),
    over = false,
    tips = 0,
    fed = 0,
    lost = 0,
    next = 0,
    seed = floor(any(3, 900))
  const come = () => {
    const at = open(g, [-1160, -30], 52)
    // Not on top of each other, and not at the window.
    if (
      !at ||
      near(at, { x: WINDOW[0], z: WINDOW[1] }) < 14 ||
      guests.some((o) => hypot(o.at[0] - at[0], o.at[1] - at[1]) < 7)
    )
      return
    const dish = floor(any(0, 5.99)),
      full = any(34, 46)
    seed += 7
    guests.push({
      at,
      y: g.low(...at) ?? 0,
      dish,
      wait: full,
      full,
      seed,
      fed: 0,
      body: e.figure(bodyOf(0, seed)),
      tag: e.make(meal(dishes[dish][1], dishes[dish][2])),
    })
  }
  w.say("Pick up at the blue ring. You can carry three. Cold food doesn’t tip.")
  const release = (o: Guest) => {
    o.body.drop()
    o.tag.drop()
  }
  return {
    press() {},
    tick(dt, time) {
      if (!over) left -= dt
      next -= dt
      if (next < 0 && guests.filter((o) => !o.fed).length < 4 && !over) {
        come()
        next = guests.length < 2 ? 0.6 : 4
      }
      // At the window: whatever is waiting to go out, up to three.
      if (near(WINDOW, me) < 2.6)
        for (const o of guests) {
          if (o.fed || tray.length > 2) continue
          const need = guests.filter((q) => !q.fed && q.dish === o.dish).length,
            got = tray.filter((q) => q.dish === o.dish).length
          if (got >= need) continue
          tray.push({
            dish: o.dish,
            prop: e.make(meal(dishes[o.dish][1], dishes[o.dish][2])),
          })
          w.sound("grab")
        }
      let to: P2 | null = null,
        best = 1e9,
        who = ""
      guests = guests.filter((o) => {
        if (o.fed) {
          o.fed += dt
          if (o.fed > 2.4) {
            release(o)
            return false
          }
        } else {
          o.wait -= dt
          if (o.wait <= 0) {
            lost++
            w.sound("gasp")
            release(o)
            return false
          }
        }
        const d = near(o.at, me),
          i = tray.findIndex((t) => t.dish === o.dish)
        if (!o.fed && i >= 0 && d < 2.4) {
          tray[i].prop.drop()
          tray.splice(i, 1)
          const tip = 3 + round((o.wait / o.full) * 7)
          tips += tip
          fed++
          o.fed = 0.01
          w.sound("pennies")
          w.say(
            `${dishes[o.dish][0]}, delivered. $${tip} tip${tip > 8 ? ", and it’s still steaming" : ""}.`,
          )
        } else if (!o.fed && i >= 0 && d < best) {
          best = d
          to = o.at
          who = dishes[o.dish][0]
        }
        const worry = o.wait / o.full < 0.3
        o.body.pose({
          x: o.at[0],
          y: o.y + (o.fed ? abs(sin(time * 9)) * 0.25 : 0),
          z: o.at[1],
          yaw: atan2(me.x - o.at[0], me.z - o.at[1]),
          floor: o.y,
          ...stance(
            { beat: 0, pace: 0, wave: !o.fed && (d < 34 || worry) ? 1 : 0 },
            time + o.seed,
          ),
        })
        o.tag.show(!o.fed)
        o.tag.at(
          o.at[0],
          o.y + 2.9 + sin(time * (worry ? 12 : 3)) * 0.12,
          o.at[1],
          time,
          0,
          0,
          1.5,
        )
        return true
      })
      // Balanced on one hand, stacked.
      const a = w.look()
      tray.forEach((t, i) =>
        t.prop.at(
          me.x + cos(a) * 0.55 + sin(a) * 0.3,
          me.y + 1.35 + i * 0.34,
          me.z - sin(a) * 0.55 + cos(a) * 0.3,
          a,
        ),
      )
      if (!over && left <= 0) {
        over = true
        w.done(
          tips,
          `$${tips} in tips from ${fed} ${fed === 1 ? "lunch" : "lunches"}.${lost ? ` ${lost} gave up on you.` : " Nobody went hungry."}`,
        )
      }
      return {
        goal: to
          ? `${who}. $${tips}, ${clock(left)}`
          : `Pick up at the cart. $${tips}, ${clock(left)}`,
        to: to ?? WINDOW,
      }
    },
    drop() {
      post.drop()
      guests.forEach(release)
      guests = []
      tray.forEach((t) => t.prop.drop())
      tray = []
    },
  }
}

// --------------------------------------------------------------- photo walk
type Shot = {
  id: string
  name: string
  at: P2
  // Closest and furthest it still makes a picture, and the best place between.
  from: number
  best: number
  far: number
  // Tall things need looking up at.
  tall?: number
  tip: string
}
export const shots: Shot[] = [
  {
    id: "dome",
    name: "The Capitol dome",
    at: [0, 0],
    from: 70,
    best: 150,
    far: 330,
    tall: 0.3,
    tip: "Back up State Street until the whole dome fits.",
  },
  {
    id: "orpheum",
    name: "The Orpheum sign",
    at: [-378, -14],
    from: 14,
    best: 34,
    far: 80,
    tall: 0.16,
    tip: "From across the street, a little to one side.",
  },
  {
    id: "fountain",
    name: "Hagenah Fountain",
    at: [-1212, -62],
    from: 7,
    best: 16,
    far: 34,
    tip: "Low and close, with the spray in it.",
  },
  {
    id: "redgym",
    name: "The Red Gym",
    at: [-1148, -160],
    from: 24,
    best: 44,
    far: 90,
    tall: 0.14,
    tip: "Get both towers in.",
  },
  {
    id: "sciencehall",
    name: "Science Hall",
    at: [-1382, -128],
    from: 28,
    best: 52,
    far: 100,
    tall: 0.16,
    tip: "From the foot of the hill.",
  },
  {
    id: "abe",
    name: "Abe Lincoln",
    at: [-1589, -70],
    from: 4,
    best: 10,
    far: 24,
    tip: "Everybody takes this one. Take it anyway.",
  },
  {
    id: "carillon",
    name: "The Carillon",
    at: [-1663, -106],
    from: 16,
    best: 34,
    far: 80,
    tall: 0.3,
    tip: "Straight up at it, from the path.",
  },
  {
    id: "lake",
    name: "The lake from the pier",
    at: [-1500, -900],
    from: 560,
    best: 690,
    far: 740,
    tip: "Stand at the end of the pier and turn northwest.",
  },
]
const ALBUM = "madison-album"
const album = (): Record<string, number> => {
  try {
    const v = JSON.parse(localStorage.getItem(ALBUM) ?? "{}")
    return v && typeof v === "object" ? v : {}
  } catch {
    return {}
  }
}
function photos(w: Way): Outing {
  const { engine: e, me } = w,
    have = album(),
    flash = e.swarm(1)
  let over = false,
    lit = 0,
    // What is in the frame, and how well.
    aim: { s: Shot; stars: number; off: number } | null = null
  const todo = () => shots.filter((s) => !have[s.id])
  if (!todo().length) shots.forEach((s) => delete have[s.id])
  const first = todo()[0]
  w.say(
    `Eight pictures of Madison. Turn until it’s dead ahead, then press. ${first.name}: ${first.tip}`,
  )
  const judge = (s: Shot) => {
    const d = near(s.at, me)
    let off = atan2(s.at[0] - me.x, s.at[1] - me.z) - w.look()
    off = ((((off + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
    if (d < s.from || d > s.far || abs(off) > 0.42) return null
    const range =
        d < s.best
          ? (s.best - d) / (s.best - s.from)
          : (d - s.best) / (s.far - s.best),
      stars = 1 + (range < 0.45 ? 1 : 0) + (abs(off) < 0.13 ? 1 : 0)
    return { s, stars, off: abs(off) }
  }
  return {
    press() {
      if (!aim || over) return
      const { s, stars } = aim
      w.sound("tap")
      lit = 0.16
      const was = have[s.id] ?? 0
      have[s.id] = max(was, stars)
      try {
        localStorage.setItem(ALBUM, JSON.stringify(have))
      } catch {}
      const next = todo()[0],
        verdict = ["", "Got it", "Nice one", "That’s the postcard"][stars]
      if (next) {
        w.say(`${verdict}. ${stars} of 3. Next, ${next.name}: ${next.tip}`)
        w.sound("found")
      } else {
        over = true
        const sum = shots.reduce((t, q) => t + (have[q.id] ?? 0), 0)
        w.done(sum, `The whole roll: ${sum} of 24 stars. Somebody print these.`)
      }
    },
    tick(dt) {
      lit = max(0, lit - dt)
      const a = w.look()
      if (lit)
        flash.set(
          0,
          me.x + sin(a) * 1.4,
          me.y + 1.9,
          me.z + cos(a) * 1.4,
          0.5 + lit * 6,
          0xffffff,
          1,
        )
      flash.draw(lit ? 1 : 0)
      const list = todo(),
        next = list[0]
      aim = null
      for (const s of list) {
        const j = judge(s)
        if (j && (!aim || j.off < (aim as { off: number }).off)) aim = j
      }
      const n = shots.length - list.length,
        d = next ? near(next.at, me) : 0
      return {
        goal: next
          ? `${d < next.from ? "Back up a bit" : next.name.replace(/^The (.)/, (_, c: string) => c.toUpperCase())} ${n}/8`
          : "All eight",
        to: next?.at ?? null,
        tilt: (aim as { s: Shot } | null)?.s.tall,
        button: aim
          ? `Take the picture ${"★".repeat((aim as { stars: number }).stars)}${"☆".repeat(3 - (aim as { stars: number }).stars)}`
          : undefined,
      }
    },
    drop: () => flash.drop(),
  }
}

// ------------------------------------------------------------- hill sprint
export const FOOT: P2 = [-1408, -72]
const gates: P2[] = [
  [-1436, -74],
  [-1462, -58],
  [-1490, -86],
  [-1516, -60],
  [-1542, -84],
  [-1566, -62],
  [-1584, -66],
]
function sprint(w: Way): Outing {
  const { engine: e, ground: g, me } = w
  const arch = (ink: number): Bit[] => [
    [0, 0, -2.6, 0.34, 3.4, 0.34, ink, 0.8],
    [0, 0, 2.6, 0.34, 3.4, 0.34, ink, 0.8],
    [0, 3.4, 0, 0.34, 0.34, 5.54, ink, 0.8],
    ...[-1.6, -0.5, 0.5, 1.6].map((z): Bit => [
      0,
      2.9,
      z,
      0.1,
      0.5,
      0.8,
      0xfff6ec,
      0.5,
    ]),
  ]
  const at = gates.map((p) => open(g, p, 2.5) ?? p),
    posts = at.map((p, i) => {
      const prop = e.make(arch(i === at.length - 1 ? 0xffd04a : 0xc5203a)),
        q = at[max(0, i - 1)],
        r = at[min(at.length - 1, i + 1)]
      prop.at(p[0], g.low(...p) ?? 0, p[1], atan2(-(r[1] - q[1]), r[0] - q[0]))
      return prop
    })
  let t = 0,
    n = 0,
    going = false,
    over = false
  w.say("Seven gates to Abe. The clock starts when you do.")
  return {
    press() {},
    tick(dt) {
      if (!going && me.pace > 2) {
        going = true
        w.sound("whistle")
      }
      if (going && !over) t += dt
      if (!over && near(at[n], me) < 3.1 - edge(1)) {
        posts[n].show(false)
        n++
        w.sound(n < at.length ? "coin" : "roar")
        if (n === at.length) {
          over = true
          w.done(
            max(1, round(600 - t * 10) / 10),
            `Bottom to Abe in ${t.toFixed(1)} seconds. ${t < 24 ? "The 8:50 crowd stood and clapped." : t < 34 ? "You’d have made it to class." : "Late, but with dignity."}`,
          )
        }
      }
      return {
        goal: `Gate ${min(n + 1, at.length)} of ${at.length}, ${t.toFixed(1)}`,
        to: at[min(n, at.length - 1)],
      }
    },
    drop: () => posts.forEach((p) => p.drop()),
  }
}
export const outings: Record<
  OutingId,
  { name: string; start: P2; see: P2; reach: number; begin(w: Way): Outing }
> = {
  geese: {
    name: "Goose patrol",
    start: [-1470, -52],
    see: LAWN,
    reach: 150,
    begin: geese,
  },
  papers: {
    name: "Blown away",
    start: [-1204, -84],
    see: MALL,
    reach: 130,
    begin: papers,
  },
  lunch: {
    name: "Lunch rush",
    start: [carts[2][0], carts[2][1] + carts[2][2] * 5],
    see: [carts[2][0], carts[2][1]],
    reach: 150,
    begin: lunch,
  },
  photos: {
    name: "Photo walk",
    start: [-128, -10],
    see: [0, 0],
    reach: 1e9,
    begin: photos,
  },
  sprint: {
    name: "Hill sprint",
    start: FOOT,
    see: [-1436, -74],
    reach: 260,
    begin: sprint,
  },
}
export const outBest = (id: string) => {
  try {
    return Number(localStorage.getItem("madison-best-out-" + id)) || 0
  } catch {
    return 0
  }
}
export const keepBest = (id: string, score: number) => {
  const was = outBest(id)
  if (score > was)
    try {
      localStorage.setItem("madison-best-out-" + id, String(score))
    } catch {}
  return score > was
}
