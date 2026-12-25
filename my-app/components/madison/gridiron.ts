import { edge, matched, saw, twisted } from "./ladder"
import type { Bit, Limb } from "./engine"
import { outfit, person } from "./figures"
import {
  aim,
  any,
  bag,
  bob,
  cheer,
  clamp,
  dust,
  frame,
  mix,
  one,
  posed,
  stride,
  type Field,
  type Sport,
} from "./play"
import { book, looks, routes, type Look, type Play } from "./plays"
import { CX, CZ, EDGE, GOAL, YARD } from "./drill"

// Quarterback at Camp Randall, eleven on eleven. Call a play, read what they
// are in, and get rid of it. The ball belongs to whoever caught it after that.
const { sin, cos, abs, min, max, PI, hypot, atan2, exp, round, random } = Math
const DRIVES = 4
type Man = {
  x: number
  z: number
  vx: number
  vz: number
  top: number
  beat: number
  down: number
  // Who is in their way, and for how long yet.
  on: number
  stuck: number
  // Where they are meant to be, in a zone.
  hx: number
  hz: number
}
const suit = (seed: number, home: boolean): Limb[] =>
  person({
    ...outfit(seed),
    coat: home ? 0xc5203a : 0xf0e8dc,
    trim: home ? 0xfff6ec : 0x2f74c0,
    pants: home ? 0xfff6ec : 0x2f74c0,
    hat: home ? 0xfff6ec : 0x2f74c0,
    bobble: undefined,
    pack: undefined,
    scarf: undefined,
  })
const skin: Bit[] = [
  [0, -0.12, 0, 0.2, 0.22, 0.32, 0x8a4a2c, 0.2],
  [0, -0.08, 0, 0.14, 0.14, 0.46, 0x8a4a2c, 0.2],
  [0, 0.09, 0, 0.05, 0.03, 0.2, 0xfff6ec, 0.6],
]
const inks = ["#ffd04a", "#7addd6", "#ff9ac0", "#9fd05a", "#ffab6a"],
  dyes = [0xffd04a, 0x7addd6, 0xff9ac0, 0x9fd05a, 0xffab6a],
  jersey = ["X", "Slot", "Tight end", "Z", "Back"]
const say = {
  go: "Go",
  slant: "Slant",
  hitch: "Hitch",
  out: "Out",
  dig: "Dig",
  curl: "Curl",
  post: "Post",
  corner: "Corner",
  flat: "Flat",
  drag: "Drag",
  seam: "Seam",
  stick: "Stick",
  wheel: "Wheel",
  swing: "Swing",
  screen: "Screen",
  comeback: "Comeback",
  block: "Blocks",
}
const kinds: Record<Play["kind"], string> = {
  Short: "#7addd6",
  Middle: "#ffd04a",
  Deep: "#ff9ac0",
  Run: "#9fd05a",
  Fake: "#ffab6a",
}
export function quarterback(w: Field): Sport {
  const { engine: e, ground: g, hands: k } = w,
    kit = bag(e),
    f = frame(46),
    gy = g.low(CX, CZ) ?? e.height(CX, CZ) + 0.6,
    lv = 0.3 + edge(0.75),
    ball = kit.make(skin),
    bits = kit.keep(dust(e, 220, 120)),
    p = posed(0.92),
    man = (top: number): Man => ({
      x: CX,
      z: CZ,
      vx: 0,
      vz: 0,
      top,
      beat: any(0, 6),
      down: 0,
      on: -1,
      stuck: 0,
      hx: CX,
      hz: CZ,
    }),
    qb = man(6),
    // Wide, slot, tight end, wide, and the back.
    eligible = [8, 7.8, 7.1, 8, 7.7].map(man),
    wall = [0, 1, 2, 3, 4].map(() => man(4.2)),
    front = [0, 1, 2, 3].map(() => man(5 + lv * 1.1)),
    backers = [0, 1, 2].map(() => man(6.6 + lv * 0.6)),
    corners = [0, 1].map(() => man(7.4 + lv * 0.6)),
    safeties = [0, 1].map(() => man(7.5 + lv * 0.6)),
    theirs = [...front, ...backers, ...corners, ...safeties],
    ours = [qb, ...eligible, ...wall],
    all = [...ours, ...theirs],
    bodies = [
      kit.figure(w.body),
      ...ours.slice(1).map((_, i) => kit.figure(suit(i * 5 + 2, true))),
      ...theirs.map((_, i) => kit.figure(suit(i * 7 + 40, false))),
    ]
  e.empty([CX - 30, CX + 30, CZ - 58, CZ + 58])
  type Phase =
    | "call"
    | "set"
    | "look"
    | "air"
    | "run"
    | "dead"
    | "kick"
    | "flight"
    | "theirs"
    | "over"
  let phase: Phase = "call",
    t = 0,
    drive = 1,
    us = 0,
    they = 0,
    // Yards to go to score, and to the sticks.
    spot = 75,
    gain = 65,
    down = 1,
    menu: Play[] = [],
    extra: string[] = [],
    call = book[0],
    look: Look = looks[0],
    last = "",
    leg = [0, 0, 0, 0, 0],
    // Who the ball is going to, and how long that has been held.
    on = -1,
    power = 0,
    from = [0, 0, 0],
    to = [0, 0],
    trip = 1,
    peak = 3,
    who = -1,
    jukes = 0,
    juke = 0,
    // In the air over somebody, or stretched out for one more yard.
    hop = 0,
    dive = 0,
    wind = 1,
    handed = false,
    two = false,
    good = false,
    sway = 0,
    kickAt = 0,
    after = 1.6,
    then: (() => void) | null = null,
    yards = 0,
    tds = 0,
    picks = 0,
    caught = 0,
    thrown = 0,
    sacks = 0,
    news = "",
    extraTime = false
  const Zy = (y: number) => GOAL + y * YARD,
    toGo = (z: number) => (z - GOAL) / YARD,
    wide = [-20, -9, 5.2, 19, 2]
  // Closer together on an upright screen, so all of them can be seen.
  let side = wide,
    ready = false
  // ------------------------------------------------------------- calling it
  const fill = () => {
    const of = (kind: Play["kind"]) =>
      one(book.filter((b) => b.kind === kind && b.name !== last))
    menu = [
      of("Short"),
      of("Middle"),
      spot < 14 ? of("Short") : of("Deep"),
      of("Run"),
      of("Fake"),
    ]
    if (menu[2] === menu[0])
      menu[2] = book.find(
        (b) => b.kind === "Short" && b !== menu[0] && b.name !== last,
      )!
    extra = []
    if (two || down === 4) {
      if (two) extra = []
      else if (spot <= 42) extra = ["Field goal"]
      else extra = ["Punt"]
      if (extra.length) menu.pop()
    }
  }
  const huddle = () => {
    phase = "call"
    t = 0
    fill()
    // They lean on the blitz when it is short, and play deep when it is long.
    const short = spot - gain < 5
    look = one([
      looks[0],
      looks[1],
      looks[2],
      ...(short || random() < 0.2 + lv * 0.4 ? [looks[3]] : [looks[0]]),
      ...(spot - gain > 9 ? [looks[1]] : [looks[2]]),
    ])
    lineUp()
  }
  const lineUp = () => {
    const snug = k.aspect < 1 ? 0.62 : 1
    side = wide.map((x, i) => (i === 4 ? x : i === 2 ? x * 0.9 : x * snug))
    const z = Zy(spot)
    all.forEach((m) => {
      m.vx = m.vz = m.down = m.stuck = 0
      m.on = -1
    })
    leg = [0, 0, 0, 0, 0]
    on = who = -1
    power = juke = hop = dive = 0
    wind = 1
    handed = false
    qb.x = CX
    qb.z = z + 4.6
    eligible.forEach((m, i) => {
      m.x = CX + side[i] * YARD
      m.z = z + (i === 4 ? 4.9 : i === 1 ? 1.2 : 0.5)
    })
    wall.forEach((m, i) => {
      m.x = CX + (i - 2) * 1.3
      m.z = z + 0.6
    })
    front.forEach((m, i) => {
      m.x = CX + (i - 1.5) * 1.75
      m.z = z - 0.8
    })
    // Everybody shows what they are in, give or take. Better sides hide it.
    const hide = lv * 1.6,
      deep = (x: number, y: number, m: Man) => {
        m.hx = CX + x * YARD * snug
        m.hz = z - y * YARD
        m.x = m.hx + any(-hide, hide)
        m.z = m.hz + any(-hide, hide)
      }
    if (look.deep === 2) {
      deep(-11, 15, safeties[0])
      deep(11, 15, safeties[1])
      deep(-20, 5, corners[0])
      deep(20, 5, corners[1])
      deep(-9, 6, backers[0])
      deep(0, 6, backers[1])
      deep(9, 6, backers[2])
    } else if (look.deep === 3) {
      deep(0, 17, safeties[0])
      deep(11, 7, safeties[1])
      deep(-19, 9, corners[0])
      deep(19, 9, corners[1])
      deep(-12, 6, backers[0])
      deep(-3.5, 5.5, backers[1])
      deep(4.5, 5.5, backers[2])
    } else {
      deep(-20, look.come > 5 ? 2.5 : 5, corners[0])
      deep(19, look.come > 5 ? 2.5 : 5, corners[1])
      deep(-9, 4, backers[0])
      deep(5, 4.5, safeties[1])
      deep(look.deep ? 0 : 2, look.deep ? 16 : 5, safeties[0])
      deep(2, 4.5, backers[1])
      deep(-3, look.come > 5 ? 2 : 4.5, backers[2])
    }
    // Nobody lines up behind their own goal posts.
    theirs.forEach((m) => (m.z = max(m.z, GOAL - 7)))
  }
  const guard = (i: number) =>
    // In man: who has whom, by number in the eligible list.
    look.man
      ? [corners[0], backers[0], safeties[1], corners[1], backers[1]][i]
      : null
  const run = (m: Man, x: number, z: number, dt: number, much = 1) => {
    if (m.down > 0) {
      m.down -= dt
      m.vx *= exp(-dt * 5)
      m.vz *= exp(-dt * 5)
    } else {
      const dx = x - m.x,
        dz = z - m.z,
        d = hypot(dx, dz),
        v = min(m.top * much, d * 3.2),
        a = 1 - exp(-dt * 4)
      m.vx += ((d ? dx / d : 0) * v - m.vx) * a
      m.vz += ((d ? dz / d : 0) * v - m.vz) * a
    }
    m.x += m.vx * dt
    m.z += m.vz * dt
    m.beat += hypot(m.vx, m.vz) * dt * 2.1
  }
  // ---------------------------------------------------------- between plays
  const rest = (
    text: string,
    bad: boolean,
    secs: number,
    next: () => void,
    note = "",
  ) => {
    phase = "dead"
    t = 0
    after = secs
    then = next
    news = note
    if (text) w.shout(text, bad)
  }
  const kickoff = () => {
    spot = 75
    gain = 65
    down = 1
    two = false
    last = ""
  }
  // What they do with it. Longer fields score less.
  const answer = (back: number) => {
    const r = random(),
      td = mix(0.16, 0.5, lv) + (55 - back) * 0.004,
      fg = 0.2 + (55 - back) * 0.002
    let text = one([
        "Three and out. Your ball.",
        "They punt it back to you.",
        "Your defense comes up with it on fourth down.",
      ]),
      bad = false
    if (r < td) {
      they += 7
      text = one([
        "They march the whole way. Touchdown.",
        "One broken tackle, and they’re gone. Touchdown.",
      ])
      bad = true
    } else if (r < td + fg) {
      they += 3
      text = "They settle for a field goal."
      bad = true
    }
    phase = "theirs"
    t = 0
    news = text
    w.shout(bad ? "They score" : "Your ball", bad)
    w.sound(bad ? "gasp" : "roar")
    drive++
    kickoff()
  }
  const finish = () => {
    if (us === they) {
      // Nobody goes home level. One more each, from close in.
      w.shout("Overtime")
      extraTime = true
      they += random() < mix(0.25, 0.6, lv) ? 7 : 3
      kickoff()
      spot = 25
      gain = 15
      news = "Overtime. They scored first, so answer it."
      phase = "theirs"
      t = 0
      drive = DRIVES + 1
      return
    }
    phase = "over"
    const won = us > they
    saw(won, 1)
    w.sound(won ? "horn" : "whistle")
    if (won) cheer(bits, qb.x, gy + 2, qb.z, 70)
    w.done({
      score: matched(won, won ? (us - they) / 28 : us / 28),
      text: won
        ? us - they > 16
          ? "They’re singing Varsity already."
          : "That one goes in the book."
        : us
          ? "Close enough to hurt."
          : "Watch the film. All of it.",
      rows: [
        ["Final", `${us} to ${they}`],
        ["Passing", `${caught} of ${thrown}, ${round(yards)} yards`],
        ["Touchdowns", String(tds)],
        ["Intercepted", String(picks)],
        ["Sacked", String(sacks)],
      ],
    })
  }
  const over = (back: number) => {
    // Nothing they do after the last one matters if they are ahead already.
    if (extraTime || (drive === DRIVES && us < they)) finish()
    else answer(back)
  }
  // Where it ended, and what that leaves.
  const whistle = (z: number | null, text: string, bad = false) => {
    w.sound("whistle")
    if (two) {
      two = false
      return rest(bad ? text : "No good", true, 1.6, () => over(25))
    }
    if (z !== null) {
      const now = min(99, max(1, round(toGo(z))))
      yards += max(0, spot - now)
      spot = now
    }
    if (spot <= gain) {
      down = 1
      gain = max(0, spot - 10)
      saw(true)
      rest("First down", false, 1.5, huddle, text)
    } else {
      down++
      saw(!bad, 0.4)
      if (down > 4)
        rest("Turned over on downs", true, 1.9, () => over(100 - spot))
      else rest(text, bad, 1.4, huddle)
    }
  }
  const score = (m: Man) => {
    w.sound("horn")
    w.sound("roar")
    cheer(bits, m.x, gy + 2, m.z, 90)
    if (two) {
      us += 2
      two = false
      return rest("Two points!", false, 2.2, () => over(25))
    }
    tds++
    us += 6
    yards += spot
    saw(true, 1)
    rest("Touchdown!", false, 2.8, () => {
      // One for sure, or two for the brave.
      spot = 15
      phase = "kick"
      t = 0
      kickAt = 1
    })
  }
  const taken = () => {
    picks++
    w.sound("gasp")
    saw(false)
    const at = clamp(toGo(to[1]), 1, 95)
    if (two) two = false
    rest("Intercepted", true, 2, () => over(100 - at))
  }
  // ---------------------------------------------------------------- throwing
  const path = (i: number, n: number): [number, number] => {
    const r = routes[call.run[i]] as [number, number][],
      q = r[min(n, r.length - 1)],
      s = side[i] < 0 ? 1 : -1
    return [
      clamp(CX + (side[i] + q[0] * s) * YARD, CX - EDGE + 1, CX + EDGE - 1),
      max(GOAL - 7.5, Zy(spot) + (i === 4 ? 4.4 : 0.5) - q[1] * YARD),
    ]
  }
  const lead = (i: number, time: number): [number, number] => {
    let { x, z } = eligible[i],
      n = leg[i],
      left = time * eligible[i].top * 0.93
    const many = routes[call.run[i]].length
    while (left > 0 && n < many) {
      const [tx, tz] = path(i, n),
        d = hypot(tx - x, tz - z),
        go = min(d, left)
      x += ((tx - x) / (d || 1)) * go
      z += ((tz - z) / (d || 1)) * go
      left -= go
      if (go < d) break
      n++
    }
    return [clamp(x, CX - EDGE, CX + EDGE), max(z, GOAL - 8)]
  }
  // How much room somebody has where he is going to be.
  const room = (i: number) => {
    const m = eligible[i],
      [x, z] = lead(i, 0.55)
    return min(
      ...[...backers, ...corners, ...safeties].map((q) =>
        min(
          hypot(q.x + q.vx * 0.4 - x, q.z + q.vz * 0.4 - z),
          hypot(q.x - m.x, q.z - m.z) + 0.6,
        ),
      ),
    )
  }
  const heat = () => min(...theirs.map((m) => hypot(m.x - qb.x, m.z - qb.z)))
  const throw_ = () => {
    const m = eligible[on],
      loft = clamp(power),
      pace = mix(24, 15, loft)
    trip = hypot(m.x - qb.x, m.z - qb.z) / pace
    for (let i = 0; i < 3; i++) {
      to = lead(on, trip)
      trip = max(0.3, hypot(to[0] - qb.x, to[1] - qb.z) / pace)
    }
    const far = hypot(to[0] - qb.x, to[1] - qb.z),
      moving = min(1, hypot(qb.vx, qb.vz) / 5),
      rushed = clamp((2.6 - heat()) / 1.6),
      off =
        far *
        mix(0.018, 0.03, lv) *
        (1 + moving * 0.8 + rushed) *
        (twisted("wind") ? 1.8 : 1)
    // The thumb puts it to one shoulder, or in front of him.
    to = [
      to[0] + k.x * 1.6 + any(-off, off),
      to[1] - k.y * 1.6 + any(-off, off),
    ]
    from = [qb.x, 1.9, qb.z]
    peak = 0.45 + far * mix(0.03, 0.2, loft)
    phase = "air"
    t = 0
    thrown++
    w.sound("toss")
  }
  const high = (q: number) => mix(from[1], 1.4, q) + sin(q * PI) * peak
  const carry = (i: number) => {
    who = i
    phase = "run"
    t = 0
    jukes = 2
    juke = hop = dive = 0
  }
  // The quarterback keeps it: he takes the back's place in the list.
  const keeps = () => {
    const m = eligible[4]
    Object.assign(m, { x: qb.x, z: qb.z, vx: qb.vx, vz: qb.vz, down: 0 })
    qb.z += 1.5
    qb.vx = qb.vz = 0
    carry(4)
  }
  return {
    frame(dt, time) {
      if (!ready) {
        ready = true
        huddle()
      }
      t += dt
      const z0 = Zy(spot),
        fast = twisted("quick") ? 0.6 : 0
      const play = phase === "look" || phase === "air" || phase === "run"
      f.picks = undefined
      f.picked = undefined
      f.bar = -1
      f.main = f.second = ""
      // ------------------------------------------------------------ the call
      if (phase === "call") {
        f.picks = [
          ...menu.map((m) => ({
            name: m.name,
            note: m.kind,
            ink: kinds[m.kind],
          })),
          ...extra.map((name) => ({
            name,
            note: name === "Punt" ? "Give it back" : `${spot + 17} yards`,
            ink: "#cbbfe4",
          })),
        ]
        f.main = "Show me more"
        if (k.hits && t > 0.2) {
          last = menu[0].name
          fill()
          w.sound("tick")
        }
        if (k.pick >= 0 && k.pick < f.picks.length) {
          w.sound("tap")
          if (k.pick < menu.length) {
            call = menu[k.pick]
            last = call.name
            phase = "set"
            t = 0
          } else if (extra[k.pick - menu.length] === "Punt") {
            w.sound("thump")
            const far = min(spot - 5, any(36, 48))
            rest(`Punt, ${round(far)} yards`, false, 1.8, () =>
              over(100 - (spot - far)),
            )
          } else {
            phase = "kick"
            kickAt = 3
            t = 0
          }
        }
      } else if (phase === "set") {
        f.main = "Snap"
        f.second = "Change the play"
        if (k.hits2) {
          w.sound("tick")
          phase = "call"
          t = 0
        } else if (k.hits && t > 0.2) {
          phase = "look"
          t = 0
          w.sound("tap")
          // Everybody blocks for a while, and nobody for ever.
          const spare = [...wall]
          const comers = [
            ...front,
            ...(look.come > 4 ? [backers[2]] : []),
            ...(look.come > 5 ? [safeties[0]] : []),
          ]
          comers.forEach((m) => {
            spare.sort((a, b) => abs(a.x - m.x) - abs(b.x - m.x))
            const b = spare.shift()
            m.on = b ? wall.indexOf(b) : -1
            m.stuck = b
              ? any(0.9, 1.5) * mix(3.3, 1.75, lv) - fast
              : mix(0.55, 0.3, lv)
          })
        }
      } else if (play) {
        const carrier = phase === "run" ? eligible[who] : null,
          hand = !!call.hole
        // -------------------------------------------------- the other four
        eligible.forEach((m, i) => {
          if (m === carrier) return
          if (carrier || hand) {
            // Find somebody in the way of the ball, and stand in front of him.
            const at = carrier ?? eligible[4]
            if (i === 4 && !carrier) return
            const near = theirs
              .filter((q) => q.stuck <= 0 && q.down <= 0 && q.z < m.z + 3)
              .reduce(
                (a: Man | null, q) =>
                  !a ||
                  hypot(q.x - m.x, q.z - m.z) < hypot(a.x - m.x, a.z - m.z)
                    ? q
                    : a,
                null,
              )
            if (near && hypot(near.x - m.x, near.z - m.z) < 9) {
              run(m, near.x, near.z + 0.7, dt, 0.95)
              if (hypot(near.x - m.x, near.z - m.z) < 1) {
                near.stuck =
                  any(0.5, 1.3) * mix(1.3, 0.7, lv) * (hand ? 1 : 0.4)
                near.on = -2
              }
            } else run(m, mix(m.x, at.x, 0.3), at.z - 7, dt, 0.9)
            return
          }
          if (phase === "air" && i === on) return run(m, to[0], to[1], dt, 1.09)
          if (call.run[i] === "block") {
            // Stays in, and picks up whoever is loose.
            const q = theirs.find(
              (q) =>
                q.on === -1 &&
                q.stuck <= 0 &&
                hypot(q.x - qb.x, q.z - qb.z) < 6,
            )
            if (q) {
              run(m, q.x, q.z + 0.5, dt)
              if (hypot(q.x - m.x, q.z - m.z) < 1) {
                q.stuck = any(0.8, 1.6)
                q.on = -2
              }
            } else run(m, qb.x + (i === 4 ? 1.4 : 3), z0 + 2.4, dt, 0.6)
            return
          }
          const n = min(leg[i], routes[call.run[i]].length - 1),
            [tx, tz] = path(i, n)
          run(m, tx, tz, dt, call.run[i] === "screen" && t < 1.1 ? 0.4 : 1)
          if (
            hypot(m.x - tx, m.z - tz) < 1.1 &&
            leg[i] < routes[call.run[i]].length - 1
          )
            leg[i]++
        })
        // ------------------------------------------------------- the line
        wall.forEach((m, i) => {
          const q = theirs.find((d) => d.on === i && d.stuck > 0)
          if (q) run(m, q.x, q.z + (hand ? 0.55 : 0.8), dt, hand ? 1.1 : 0.9)
          else if (carrier || hand) run(m, m.x + sin(i) * 0.4, m.z - 4, dt, 0.8)
          else run(m, CX + (i - 2) * 1.5, z0 + 2, dt, 0.7)
        })
        // --------------------------------------------------- the other side
        const lag = mix(0.55, 0.22, lv) * (twisted("quick") ? 0.75 : 1),
          chase = carrier ?? (hand && handed ? eligible[4] : null),
          biting = call.kind === "Fake" && t < mix(1.5, 0.8, lv)
        theirs.forEach((m, i) => {
          m.stuck -= dt
          const rusher =
            i < 4 ||
            (look.come > 4 && m === backers[2]) ||
            (look.come > 5 && m === safeties[0])
          if (m.stuck > 0) {
            // Leaning on somebody. The good ones still gain ground.
            const push = hand ? -0.5 : 0.55 + lv * 0.35
            m.vx *= 1 - min(1, dt * 6)
            m.vz = push
            m.z += push * dt
            m.beat += dt * 5
            if (m.down > 0) m.down -= dt
            return
          }
          if (chase) {
            // A handoff takes a moment to read.
            if (hand && t < lag + (carrier ? 0.35 : 9) && !rusher)
              return run(m, m.x, m.z + 0.4, dt, 0.4)
            const d = hypot(chase.x - m.x, chase.z - m.z),
              ahead = min(1.1, d * 0.11)
            return run(
              m,
              chase.x + chase.vx * ahead,
              chase.z + chase.vz * ahead,
              dt,
              carrier && t < 0.3 ? 0.7 : 1.02,
            )
          }
          if (rusher) return run(m, qb.x, qb.z, dt)
          if (biting && i >= 4 && i < 7) return run(m, CX, z0 - 1.2, dt, 0.8)
          // In the air, whoever is near enough breaks on it.
          if (
            phase === "air" &&
            t > lag &&
            hypot(m.x - to[0], m.z - to[1]) < 9 + lv * 5
          )
            return run(m, to[0], to[1] - 0.2, dt, 1.04)
          const mine = [0, 1, 2, 3, 4].find((n) => guard(n) === m)
          if (mine !== undefined) {
            const r = eligible[mine]
            return run(
              m,
              r.x - r.vx * lag * 0.7,
              r.z - r.vz * lag * 0.7 - mix(1.7, 0.95, lv),
              dt,
            )
          }
          // A zone: home, but leaning to whoever is in it.
          const high_ = m.hz < z0 - 11 * YARD
          let hx = m.hx,
            hz = m.hz
          let near: Man | null = null,
            far = high_ ? 15 : 7.5
          for (const r of eligible) {
            const d = high_ ? abs(r.x - m.hx) : hypot(r.x - m.hx, r.z - m.hz)
            if (d < far && (!high_ || r.z < z0 - 6)) {
              far = d
              near = r
            }
          }
          if (near) {
            hx = mix(hx, near.x, high_ ? 0.7 : 0.72)
            // Deep means nobody gets behind him.
            hz = high_ ? min(hz, near.z - 3) : mix(hz, near.z, 0.6)
          } else if (high_) hz = min(hz, z0 - 15 * YARD)
          run(m, hx, max(hz, GOAL - 8), dt, high_ ? 1 : 0.95)
        })
        // ----------------------------------------------------- the pocket
        if (phase === "look") {
          if (hand) {
            const m = eligible[4]
            if (!handed) {
              run(m, qb.x + 0.5, qb.z - 0.2, dt)
              run(qb, qb.x, qb.z, dt)
              if (t > 0.45 || hypot(m.x - qb.x, m.z - qb.z) < 0.8) {
                handed = true
                w.sound("grab")
                carry(4)
                // Up to speed already, headed for the hole.
                const a = atan2(call.hole! * YARD, 7)
                m.vx = sin(a) * 3.6
                m.vz = -cos(a) * 3.6
              }
            }
          } else {
            const boot = call.name === "Bootleg" && t < 1.5 && !k.x && !k.y,
              quick = k.fast ? 1 : 0.72
            if (on < 0)
              run(
                qb,
                qb.x + (boot ? 5 : k.x * 5),
                qb.z + (boot ? 0.6 : t < 0.7 && !k.y ? 2.4 : -k.y * 5),
                dt,
                quick,
              )
            else run(qb, qb.x + k.x * 1.2, qb.z, dt, 0.4)
            qb.x = clamp(qb.x, CX - EDGE, CX + EDGE)
            if (on < 0 && k.pick >= 0 && k.pick < 5 && t > 0.15) {
              if (call.run[k.pick] !== "block") {
                on = k.pick
                power = 0
              } else w.shout("He’s blocking", true)
            }
            if (on >= 0) {
              power = min(1, power + dt / 0.65)
              if (k.held !== on) throw_()
            }
            if (phase === "look" && k.away && abs(qb.x - CX) > 0) {
              thrown++
              w.sound("toss")
              const wild = heat() < 1.4 && abs(qb.x - CX) < 5
              whistle(null, wild ? "Grounding" : "Thrown away", true)
            }
          }
          const got = theirs.find(
            (m) =>
              m.stuck <= 0 &&
              m.down <= 0 &&
              hypot(m.x - qb.x, m.z - qb.z) < 0.95,
          )
          if (phase === "look" && got && !hand) {
            if (k.hits2 || (juke > 0 && random() < 0.5)) {
              // Spun out of it, this once.
              got.down = 0.9
              juke = 0
              w.sound("skid")
            } else {
              w.sound("crash")
              qb.down = 1.5
              sacks++
              whistle(qb.z, "Sacked", true)
            }
          } else if (phase === "look" && !hand && qb.z < z0 - 0.4) keeps()
        } else if (phase !== "run") run(qb, qb.x, qb.z, dt)
        else run(qb, qb.x, qb.z, dt)
        // ----------------------------------------------------- in the air
        if (phase === "air") {
          const q = t / trip,
            x = mix(from[0], to[0], q),
            z = mix(from[2], to[1], q),
            tip =
              q > 0.1 &&
              q < 0.88 &&
              high(q) < 2.25 &&
              theirs.find((m) => m.stuck <= 0 && hypot(m.x - x, m.z - z) < 0.55)
          if (tip && random() < dt * 9) {
            w.sound("thud")
            whistle(null, "Knocked down", true)
          } else if (q >= 1) {
            const m = eligible[on],
              mine = hypot(m.x - x, m.z - z),
              best = theirs.reduce((a, b) =>
                hypot(b.x - x, b.z - z) < hypot(a.x - x, a.z - z) ? b : a,
              ),
              his = hypot(best.x - x, best.z - z)
            if (abs(x - CX) > EDGE || z < GOAL - 8.6)
              whistle(null, "Out of bounds", true)
            else if (his < 0.8 && his < mine - 0.4) taken()
            else if (mine > 1.4) whistle(null, "Incomplete", true)
            else if (
              random() <
              clamp((1.9 - his) / 1.3) * mix(0.55, 0.85, lv)
            ) {
              // Somebody got a hand in. Now and then, both.
              if (his < 1.3 && random() < mix(0.14, 0.4, lv)) taken()
              else whistle(null, "Broken up", true)
            } else {
              caught++
              w.sound("grab")
              w.sound("roar")
              carry(on)
              if (his < 3) best.down = max(best.down, mix(0.35, 0.05, lv))
            }
          }
        }
        // ------------------------------------------------- with it in hand
        if (phase === "run" && who >= 0) {
          const m = eligible[who]
          juke = max(0, juke - dt)
          hop = max(0, hop - dt)
          wind = clamp(wind + (k.fast ? -dt / 2.4 : dt / 5))
          if (dive > 0) {
            dive -= dt
            m.x += m.vx * dt * 0.9
            m.z += m.vz * dt * 0.9
          } else {
            if (k.hits2 && jukes > 0 && !juke) {
              jukes--
              juke = 0.42
              m.vx += (k.x || (m.x > CX ? -1 : 1)) * 7
              w.sound("skid")
              theirs.forEach((q) => {
                if (hypot(q.x - m.x, q.z - m.z) < 2.7)
                  q.down = max(q.down, mix(0.95, 0.5, lv))
              })
            }
            if (k.hits && t > 0.2 && !hop) {
              // Over somebody who is right there, or flat out for a yard.
              const near = theirs.some(
                (q) =>
                  q.down <= 0 &&
                  q.z < m.z + 0.4 &&
                  hypot(q.x - m.x, q.z - m.z) < 3.4,
              )
              if (near) hop = 0.62
              else {
                dive = 0.42
                m.vz = min(m.vz, -5.5)
              }
              w.sound("swish")
            }
            run(
              m,
              m.x + k.x * 5,
              m.z - (k.y || 0.85) * 5,
              dt,
              (k.y < -0.3 ? 0.5 : hand ? 0.84 : 0.77) +
                (k.fast && wind > 0.05 ? 0.13 : 0),
            )
          }
          const hit = theirs.find(
            (q) =>
              q.down <= 0 &&
              q.stuck <= 0 &&
              hypot(q.x - m.x, q.z - m.z) < (hop > 0.08 ? 0.35 : 1.02),
          )
          if (hop > 0.08)
            theirs.forEach((q) => {
              if (hypot(q.x - m.x, q.z - m.z) < 0.9) q.down = max(q.down, 0.8)
            })
          if (m.z <= GOAL) score(m)
          else if (abs(m.x - CX) > EDGE)
            whistle(m.z, `Out after ${round(spot - toGo(m.z))}`, m.z > z0)
          else if ((hit && t > 0.15) || (dive < 0 && dive > -9)) {
            const got = round(spot - toGo(m.z))
            if (hit) w.sound("crash")
            else w.sound("thud")
            m.down = 1.6
            dive = 0
            whistle(
              m.z,
              got > 0
                ? `Gain of ${got}`
                : got < 0
                  ? `Loss of ${-got}`
                  : "No gain",
              got < 1,
            )
          }
        }
      } else if (phase === "kick") {
        // Straight up and down the bar, quicker every level.
        const far = kickAt === 1 ? 33 : spot + 17
        sway = t * mix(0.75, 1.5, lv) * (twisted("quick") ? 1.3 : 1)
        f.bar = 0.5 + 0.5 * sin(sway * PI * 2 - PI / 2)
        const half = clamp(
          mix(0.17, 0.075, clamp((far - 25) / 35)) - lv * 0.03,
          0.035,
        )
        f.lo = 0.72 - half
        f.hi = 0.72 + half
        f.main = "Kick it"
        f.second = kickAt === 1 ? "Go for two" : ""
        if (kickAt === 1 && k.hits2) {
          two = true
          spot = 3
          gain = 0
          down = 1
          w.shout("Going for two")
          huddle()
        } else if (k.hits && t > 0.35) {
          good = f.bar >= f.lo && f.bar <= f.hi
          from = [CX, 0.2, Zy(spot) + 6.4]
          to = [
            CX + (good ? any(-1, 1) : (random() < 0.5 ? -1 : 1) * any(4, 7)),
            GOAL - 9.1,
          ]
          phase = "flight"
          t = 0
          trip = 1.5
          w.sound("thump")
        }
      } else if (phase === "flight") {
        if (t > trip) {
          if (good) {
            us += kickAt
            w.sound("roar")
          } else w.sound("gasp")
          saw(good, 0.5)
          const back = kickAt === 1 || good ? 25 : 100 - spot
          rest(good ? "It’s good" : "No good", !good, 1.7, () => over(back))
        }
      } else if (phase === "theirs") {
        if (t > 3.2 || (t > 0.8 && k.hits))
          if (!extraTime && drive > DRIVES) finish()
          else huddle()
        f.main = t > 0.8 ? "Go on" : ""
      } else if (phase === "dead") {
        if (t > after || (t > 0.7 && k.hits)) {
          const go = then
          then = null
          go?.()
        }
      }
      // ------------------------------------------------------------- drawing
      const live = phase === "look" || phase === "set"
      all.forEach((m, i) => {
        const v = hypot(m.vx, m.vz),
          home = i < ours.length,
          line_ = (home && i > 5) || (!home && i < ours.length + 4)
        stride(p, m.beat, min(2, v / 3.4), time + i)
        p.x = m.x
        p.z = m.z
        const flat = m.down > 0.3 && (phase === "dead" || i === 0) ? 1 : 0,
          mine = phase === "run" && i === who + 1,
          leap = mine && hop > 0 ? sin((hop / 0.62) * PI) * 1.05 : 0
        p.y = gy + bob(m.beat, min(2, v / 3.4)) + flat * 0.2 + leap
        p.floor = gy
        p.roll = 0
        p.yaw = v > 0.7 ? atan2(m.vx, m.vz) : home ? PI : 0
        if (flat || (mine && dive > 0)) p.pitch = 1.35
        else if (phase === "set" || phase === "call")
          p.pitch = line_ ? 0.75 : 0.2
        if (m.stuck > 0 || (home && i > 5 && play)) {
          // Hands on somebody.
          p.yaw = home ? PI : 0
          p.swing[2] = p.swing[3] = 1.5
          p.pitch = 0.3
        }
        if (mine && juke > 0) p.roll = sin(juke * 15) * 0.35
        if (i === 0 && on >= 0 && phase === "look") {
          p.yaw = atan2(eligible[on].x - qb.x, eligible[on].z - qb.z)
          p.swing[3] = 2.6
        }
        if (phase === "air" && i === on + 1 && t / trip > 0.6)
          p.swing[2] = p.swing[3] = 2.4
        bodies[i].pose(p)
      })
      const q = clamp(t / trip),
        carrier = phase === "run" && who >= 0 ? eligible[who] : qb,
        up = phase === "air" || phase === "flight",
        bx = up ? mix(from[0], to[0], q) : carrier.x + 0.24,
        bz = up ? mix(from[2], to[1], q) : carrier.z,
        by =
          phase === "flight"
            ? 0.2 + sin(q * PI * 0.8) * 8.6
            : phase === "air"
              ? high(q)
              : on >= 0
                ? 1.75
                : 1.05
      ball.show(!["dead", "theirs", "over"].includes(phase))
      if (phase === "set" || phase === "call")
        ball.at(CX, gy + 0.2, z0, PI, 0, 0, 1.1)
      else if (phase === "kick")
        ball.at(CX, gy + 0.3, Zy(spot) + 6.4, PI, 1.4, 0, 1.1)
      else
        ball.at(
          bx,
          gy + by,
          bz,
          up ? atan2(to[0] - from[0], to[1] - from[2]) : PI,
          phase === "flight" ? -t * 9 : up ? -cos(q * PI) * 0.5 : 0,
          phase === "air" ? t * 20 : 0,
          1.1,
        )
      const drawn = phase === "set" && !twisted("dark")
      bits.draw(dt, gy + 0.03, (put) => {
        if (phase !== "kick" && phase !== "flight") {
          for (let i = -12; i <= 12; i++) {
            put(CX + i * 1.9, gy + 0.04, z0, 0.1, 0x7ab0ff, 1)
            if (gain > 0)
              put(CX + i * 1.9, gy + 0.04, Zy(gain), 0.13, 0xffd04a, 1)
          }
        }
        if (drawn && !call.hole)
          eligible.forEach((m, i) => {
            if (call.run[i] === "block") return
            let { x, z } = m
            routes[call.run[i]].forEach((_, n) => {
              const [tx, tz] = path(i, n),
                many = min(14, max(3, round(hypot(tx - x, tz - z) / 1.3)))
              for (let j = 1; j <= many; j++)
                put(
                  mix(x, tx, j / many),
                  gy + 0.06,
                  mix(z, tz, j / many),
                  0.26,
                  dyes[i],
                  1,
                )
              x = tx
              z = tz
            })
          })
        if (drawn && call.hole)
          for (let j = 0; j <= 14; j++)
            put(
              CX + call.hole * YARD * (j / 14),
              gy + 0.06,
              mix(z0 + 4, z0 - 6, j / 14),
              0.2,
              0x9fd05a,
              1,
            )
        // Everybody's number, over his head, in his color.
        if (live && !call.hole)
          eligible.forEach((m, i) => {
            if (call.run[i] === "block") return
            const y = gy + 2.35 + sin(time * 5 + i) * 0.05,
              s = on === i ? 0.32 : 0.24
            for (const [u, v] of arrow)
              put(m.x + u * s, y + v * s, m.z, s, dyes[i], 1)
          })
        if (phase === "air")
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * PI * 2,
              r = 0.5 + (1 - q) * 0.9
            put(
              to[0] + cos(a) * r,
              gy + 0.06,
              to[1] + sin(a) * r,
              0.11,
              dyes[max(0, on)],
              1,
            )
          }
      })
      // ---------------------------------------------------------- the camera
      const tall = k.aspect < 1
      if (phase === "kick" || phase === "flight") {
        const z = Zy(spot) + 6.4
        aim(
          f,
          CX + 0.6,
          gy + 2.6,
          z + (tall ? 8 : 5.5),
          CX,
          gy + (phase === "flight" ? 3 + by * 0.5 : 3.6),
          GOAL - 9,
          1 - exp(-dt * 4),
        )
      } else {
        const fly = phase === "air" ? clamp(q * 1.2) : phase === "run" ? 1 : 0,
          wide_ = phase === "set" || phase === "call" ? 1 : 0,
          ex = mix(qb.x, phase === "run" ? carrier.x : bx, fly),
          ez = mix(qb.z, phase === "run" ? carrier.z : bz, fly),
          slow = phase === "dead" || phase === "over" || phase === "theirs"
        if (!slow)
          aim(
            f,
            mix(CX, ex, 0.75),
            gy +
              mix(
                mix(tall ? 14 : 5.6, tall ? 15 : 6.6, wide_),
                tall ? 7.5 : 5,
                fly,
              ),
            ez +
              mix(
                mix(tall ? 19 : 8.6, tall ? 20 : 10, wide_),
                tall ? 13 : 9.4,
                fly,
              ),
            mix(CX, ex, 0.55),
            gy + 0.6,
            ez - mix(tall ? 15 : 12, 9, fly),
            1 - exp(-dt * 4.2),
          )
      }
      // ------------------------------------------------------------ in words
      const n = ["1st", "2nd", "3rd", "4th"][min(3, down - 1)],
        where = `${n} and ${gain ? max(1, spot - gain) : "goal"}`
      f.big = `${us}–${they}`
      f.small =
        phase === "theirs" || phase === "over"
          ? news
          : phase === "kick"
            ? kickAt === 1
              ? "Extra point"
              : `${spot + 17} yard try`
            : phase === "set"
              ? `${where} · ${lv < 0.75 ? look.name + ". " + look.hint : "Read it yourself"}`
              : `${two ? "Two point try" : where} · ${spot} to go · Drive ${min(drive, DRIVES + 1)} of ${DRIVES}`
      if (live && !call.hole) {
        f.picks = eligible.map((_, i) => {
          const b = call.run[i] === "block",
            r = phase === "look" && !b ? room(i) : 0
          return {
            name: jersey[i],
            // How open he is, until they are good enough to hide it.
            note: b
              ? "x"
              : phase === "look" && lv < 0.8
                ? r > 3.6
                  ? "Open"
                  : r > 2
                    ? "Close"
                    : "Covered"
                : say[call.run[i]],
            ink: inks[i],
          }
        })
        f.picked = on >= 0 ? on : undefined
        if (on >= 0) {
          f.bar = power
          f.lo = f.hi = 0
        }
      }
      if (phase === "look" && !call.hole) f.second = heat() < 2.4 ? "Spin" : ""
      if (phase === "run") {
        f.second = jukes ? "Juke" : ""
        f.main = "Dive"
        const m = eligible[who]
        if (
          theirs.some(
            (q) =>
              q.down <= 0 &&
              q.z < m.z + 0.4 &&
              hypot(q.x - m.x, q.z - m.z) < 3.4,
          )
        )
          f.main = "Hurdle"
      }
      return f
    },
    drop() {
      e.empty(null)
      kit.drop()
    },
  }
}
// A little arrow, pointing down at somebody.
const arrow = [
  [0, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
]
