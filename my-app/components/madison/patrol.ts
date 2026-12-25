import { people, working } from "./forms"
import { K } from "./life"
import { frames, type Role } from "./liveries"
import {
  green,
  laneAt,
  point,
  type Car,
  type Edge,
  type Network,
  type Town,
} from "./roads"
import { perch } from "./underfoot"

// Everything on the road with a job to do, and what happens when somebody drives
// as if the rules were for other people. The police pull over whoever is in a
// hurry, sirens get room, cabs and buses stop for people, and a visitor who
// makes a nuisance of themselves is asked, in the end, to pay for it in curds.
const { abs, atan2, cos, floor, hypot, max, min, PI, sin, sqrt } = Math
type P2 = [number, number]
type Eye = { x: number; y: number; z: number; dx: number; dz: number }
type Height = (x: number, z: number) => number
// Draws a figure: which one, where, how big, which way, how far round its
// stride, which car's paint (or -1), who, nose up, right side up, stride.
export type Put = (
  k: number,
  x: number,
  y: number,
  z: number,
  size: number,
  dx: number,
  dz: number,
  beat: number,
  seed: number,
  who: number,
  nose?: number,
  side?: number,
  stride?: number,
) => boolean
export type Glow = (
  x: number,
  y: number,
  z: number,
  size: number,
  ink: number,
) => void

const RED = 0xff3a4a,
  BLUE = 0x4a86ff,
  AMBER = 0xffa030,
  SIZE = 3.1
// Who does what, handed out along the list of cars.
const jobs: [Role, number][] = [
  ["police", 4],
  ["fire", 1],
  ["medic", 1],
  ["tow", 1],
  ["van", 7],
  ["cab", 9],
  ["school", 2],
  ["trash", 1],
  ["sweeper", 1],
  ["cones", 1],
]
export function hire(cars: Car[]) {
  let i = 1
  for (const [role, n] of jobs)
    for (let k = 0; k < n; k++) {
      while (cars[i].bus) i++
      const c = cars[i],
        f = frames[role]
      c.role = role
      c.nose = f.nose
      c.tail = f.tail
      c.base = f.base
      // Spread out, so they aren't all in one queue.
      i += 5
    }
}
// Walks between two spots, in steps that match the ground.
function stroll(
  put: Put,
  foot: Height,
  form: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  q: number,
  t: number,
  size = SIZE,
  who = 0.3,
  // Which way to face once there.
  fx = bx - ax,
  fz = bz - az,
) {
  const x = ax + (bx - ax) * q,
    z = az + (bz - az) * q,
    going = q > 0.01 && q < 0.99
  put(
    form,
    x,
    foot(x, z),
    z,
    size,
    going ? bx - ax : fx,
    going ? bz - az : fz,
    going ? t * 7 : 0,
    -1,
    who,
    going ? -0.04 : 0,
    0,
    going ? 0.75 : 0,
  )
}
const ease = (v: number) => {
  const q = max(0, min(1, v))
  return q * q * (3 - 2 * q)
}
export type Mine = {
  x: number
  y: number
  z: number
  yaw: number
  v: number
  long: number
  wide: number
}
export type Cop = {
  x: number
  y: number
  z: number
  yaw: number
  v: number
  slip: number
  long: number
  wide: number
  // How far along the visitor's own tracks it has got, and what it is up to.
  at: number
  mode: "chase" | "block" | "done"
  rest: number
  nose: number
  side: number
}
export type Law = {
  // Nought to three, and the stars that go with it.
  heat: number
  stars: number
  // Seconds they have been out of sight, and seconds they have been boxed in.
  lost: number
  caught: number
  calm: number
  // The nearest of them: how far off, and which way round from dead ahead.
  near: number
  side: number
  cops: Cop[]
}
export type News = {
  stars: number
  // Just now: another star, got away, or pulled over.
  what: "" | "star" | "away" | "ticket"
  said: string
  fine: number
  // Nearest one, in metres.
  near: number
}
const pick = <T>(a: T[]) => a[floor(Math.random() * a.length)]
const calls = [
    "This is the police. Please pull over. Please?",
    "That was a crosswalk. Those stripes aren’t a suggestion.",
    "Dispatch, suspect is driving like it’s move-in day.",
    "Pull over by the curds. By the curb. Either one.",
    "We just want to talk. And write something down.",
  ],
  tickets = [
    "Reckless driving within sight of a badger.",
    "Failure to say “ope” while squeezing past.",
    "Doing forty in a cheese zone.",
    "Unlicensed drifting, two counts.",
    "Startling a goose. The goose is pressing charges.",
  ],
  gone = [
    "Lost them. Act natural.",
    "They’ve stopped for custard. You’re clear.",
    "They got stuck behind the 80.",
  ]

export function patrol(
  town: Town,
  net: Network,
  foot: Height,
  // Where the first of these cars is in the list of everything on wheels.
  own: number,
) {
  const { cars, place, turn, rand } = town,
    all = (role: Role) =>
      cars.map((c, i) => (c.role === role ? i : -1)).filter((i) => i >= 0),
    police = all("police"),
    loud = [...all("fire"), ...all("medic")],
    o = [0, 0, 0, 0],
    seat = [0, 0, 0],
    // When each one last did its thing, and how long it has been at it.
    busy = new Float32Array(cars.length),
    next = new Float32Array(cars.length).map((_, i) => 4 + ((i * 7.3) % 30))
  let time = 0
  // How far right it has to go to be out of the way.
  const shoulder = (c: Car) =>
    max(
      0,
      c.e.half -
        (c.bus || c.nose + c.tail > 8 ? 1.7 : 1.3) -
        laneAt(c.e, c.lane),
    )
  const pull = (c: Car, rest: number) => {
    // Only from the right-hand lane, or they would stop in the middle.
    c.berth = max(0.95, shoulder(c))
    c.rest = max(c.rest, rest)
  }
  const free = (c: Car, i: number, room = 50) =>
    !c.arc &&
    !c.mine &&
    !c.held &&
    !c.siren &&
    c.rest <= 0 &&
    !busy[i] &&
    c.e.long - c.e.short[c.dir > 0 ? 1 : 0] - c.s > room &&
    c.s > c.e.short[c.dir > 0 ? 0 : 1] + c.tail + 4 &&
    c.lane === lanesAt(c.e)
  // The lane nearest the curb.
  const lanesAt = (e: Edge) =>
    e.one ? (e.half > 6.5 ? 2 : 1) : e.half > 6.5 ? 1 : 0
  const far = (i: number, eye: Eye) =>
    hypot(place[i * 3] - eye.x, place[i * 3 + 2] - eye.z)

  // ------------------------------------------------------------- a traffic stop
  // The one in a hurry, the one behind it, and how far it has got.
  let stop: null | { car: number; cop: number; t: number; since: number } =
      null,
    later = 9
  function pullOver(dt: number, eye: Eye) {
    if (!stop) {
      if ((later -= dt) > 0) return
      later = 2
      for (const i of police) {
        const p = cars[i]
        if (far(i, eye) > 320 || p.arc || p.siren || busy[i] || p.e.tram)
          continue
        // Whoever is next ahead in the same lane, with road enough to do it.
        let best = -1,
          gap = 60
        for (let j = 0; j < cars.length; j++) {
          const c = cars[j],
            d = c.s - p.s
          if (j === i || c.e !== p.e || c.dir !== p.dir || c.lane !== p.lane)
            continue
          if (d <= 0 || d > gap || c.bus || c.role) continue
          gap = d
          best = j
        }
        if (best < 0 || !free(cars[best], best, 62)) continue
        stop = { car: best, cop: i, t: 0, since: 0 }
        busy[best] = busy[i] = 1
        cars[best].haste = 1.3
        p.haste = 1.7
        p.siren = true
        cars[best].keep = p.keep = true
        break
      }
      return
    }
    const c = cars[stop.car],
      p = cars[stop.cop]
    stop.since += dt
    const together = c.e === p.e && c.dir === p.dir && !c.arc && !p.arc,
      gap = c.s - c.tail - p.s - p.nose
    if (stop.t === 0) {
      // The lights go on, and over they go.
      if (stop.since > 1.4) {
        c.haste = 0.8
        pull(c, 1)
      }
      if (together && gap < 34) {
        p.berth = c.berth
        p.lane = c.lane
      }
      if (c.v < 0.1 && p.v < 0.4 && together && gap < 9) {
        p.rest = 1
        stop.t = 0.01
      }
      // Lost one of them at the corner. No harm done.
      if (stop.since > 16 || c.held || p.held) letGo()
      return
    }
    stop.t += dt
    if (stop.t < 17) {
      c.rest = p.rest = 1
      return
    }
    letGo()
  }
  function letGo() {
    if (!stop) return
    for (const i of [stop.car, stop.cop]) {
      const c = cars[i]
      busy[i] = 0
      c.berth = c.rest = 0
      c.haste = 1
      c.siren = c.keep = false
    }
    stop = null
    later = 26 + rand() * 30
  }
  // ------------------------------------------------------------ sirens on a run
  let run = -1,
    left = 0,
    due = 24
  const aside = new Float32Array(cars.length)
  function answer(dt: number, eye: Eye) {
    if (run < 0) {
      if ((due -= dt) > 0) return
      due = 3
      for (const i of loud)
        if (far(i, eye) < 340 && !cars[i].rest && !busy[i]) {
          run = i
          left = 26
          cars[i].siren = true
          cars[i].haste = 1.7
          break
        }
    } else if ((left -= dt) < 0 || cars[run].held) {
      cars[run].siren = false
      cars[run].haste = 1
      run = -1
      due = 45 + rand() * 40
    }
  }
  // Everybody in front of a siren, and coming the other way, makes room.
  function room(dt: number) {
    for (let i = 0; i < cars.length; i++) {
      if (aside[i] <= 0) continue
      aside[i] -= dt
      if (aside[i] <= 0) {
        cars[i].berth = 0
        cars[i].haste = 1
      }
    }
    for (const i of [run, stop && stop.t === 0 ? stop.cop : -1]) {
      if (i < 0) continue
      const s = cars[i]
      if (s.arc) continue
      for (let j = 0; j < cars.length; j++) {
        const c = cars[j]
        if (j === i || c.e !== s.e || c.arc || c.siren || c.held) continue
        if (busy[j] && aside[j] <= 0) continue
        const ahead = c.dir === s.dir ? c.s - s.s : c.e.long - c.s - s.s
        if (ahead < -6 || ahead > 62) continue
        aside[j] = 1.2
        c.berth = max(0.95, shoulder(c))
        c.haste = 0.55
        // Stopped, as long as it isn't on the corner.
        if (c.dir === s.dir && !c.mine) c.rest = max(c.rest, 0.4)
      }
    }
  }
  // ----------------------------------------------------- pick-ups and deliveries
  const stops: Partial<Record<Role, [number, number]>> = {
    // How long each one stops, and how long until the next time.
    cab: [8, 30],
    van: [15, 34],
    school: [11, 30],
    trash: [6, 9],
    cones: [26, 14],
  }
  function errands(dt: number, eye: Eye) {
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i],
        role = c.role
      if (!role) continue
      if (role === "sweeper" || role === "plow") {
        c.haste = 0.42
        c.crawl = !c.arc
        if (!c.arc && aside[i] <= 0) c.berth = min(0.95, shoulder(c))
        continue
      }
      const s = stops[role]
      if (!s) continue
      if (busy[i]) {
        // Moved on from wherever it was, or done.
        busy[i] += dt
        if (busy[i] > s[0] + 1 || c.held) {
          busy[i] = 0
          c.berth = c.rest = 0
          next[i] = s[1] * (0.7 + rand() * 0.8)
        } else c.rest = max(c.rest, 0.3)
        // The clock only runs once it has stopped.
        if (c.v > 0.2) busy[i] = min(busy[i], 1)
        continue
      }
      if ((next[i] -= dt) > 0 || far(i, eye) > 300) continue
      if (!free(c, i, 46)) continue
      busy[i] = 0.5
      // Nobody passes a school bus.
      if (role === "school") c.rest = 1
      else pull(c, 1)
    }
  }
  // ------------------------------------------------------------ after a visitor
  const law: Law = {
      heat: 0,
      stars: 0,
      lost: 0,
      caught: 0,
      calm: 0,
      near: 1e3,
      side: 0,
      cops: [],
    },
    // Where they have been, a point every two metres, newest last.
    trail = new Float32Array(1200)
  let tracks = 0,
    news: News = { stars: 0, what: "", said: "", fine: 0, near: 1e3 },
    corner = -1,
    called = "",
    quick = 0,
    due_ = 0
  const trace = (n: number, to: P2) => {
      const k = (max(0, n) % 600) * 2
      to[0] = trail[k]
      to[1] = trail[k + 1]
    },
    a_: P2 = [0, 0],
    b_: P2 = [0, 0]
  function offend(much: number) {
    if (law.calm > 0) return
    const was = law.stars
    law.heat = min(3.4, law.heat + much)
    law.stars = min(3, floor(law.heat))
    if (law.stars > was) {
      called = pick(calls)
      law.lost = 0
    }
  }
  const cop = (x: number, z: number, yaw: number, at: number): Cop => ({
    x,
    y: foot(x, z),
    z,
    yaw,
    v: 10,
    slip: 0,
    long: 2.8,
    wide: 1.12,
    at,
    mode: "chase",
    rest: 0,
    nose: 0,
    side: 0,
  })
  // The nearest bit of road behind them, for the first car on the scene. It used
  // to wait until there was a trail to follow, which was sometimes never.
  function arrive(me: Mine) {
    const dx = sin(me.yaw),
      dz = cos(me.yaw)
    let best: Edge | null = null,
      at = 0,
      off = 60
    for (const e of net.edges)
      for (let s = e.short[0] + 4; s < e.long - e.short[1] - 4; s += 9) {
        point(e, s, 0, o)
        const u = o[0] - me.x,
          v = o[1] - me.z,
          back = -(u * dx + v * dz)
        if (back < 26 || back > 80) continue
        const d = abs(u * dz - v * dx) + abs(back - 44) * 0.4
        if (d < off) {
          off = d
          best = e
          at = s
        }
      }
    if (!best) return
    point(best, at, 0, o)
    law.cops.push(cop(o[0], o[1], atan2(me.x - o[0], me.z - o[1]), 0))
  }
  // A car across half the road, a block or so on. The other half is left open.
  function roadblock(me: Mine) {
    const dx = sin(me.yaw),
      dz = cos(me.yaw)
    let best: Edge | null = null,
      at = 0,
      off = 40
    for (const e of net.edges) {
      if (e.long < 40) continue
      for (let s = e.short[0] + 12; s < e.long - e.short[1] - 12; s += 14) {
        point(e, s, 0, o)
        const u = o[0] - me.x,
          v = o[1] - me.z,
          ahead = u * dx + v * dz
        if (ahead < 85 || ahead > 170) continue
        const d = abs(u * dz - v * dx) + abs(ahead - 115) * 0.3
        if (d < off) {
          off = d
          best = e
          at = s
        }
      }
    }
    if (!best) return
    point(best, at, best.half * 0.42, o)
    const c = cop(o[0], o[1], atan2(o[2], o[3]) + PI * 0.42, 0)
    c.mode = "block"
    c.v = 0
    law.cops.push(c)
  }
  function chase(dt: number, me: Mine): News {
    news = { ...news, stars: law.stars, near: 1e3, fine: 0 }
    // Said once.
    news.what = called ? "star" : ""
    news.said = called
    called = ""
    law.calm = max(0, law.calm - dt)
    trace(tracks - 1, a_)
    const went = hypot(me.x - a_[0], me.z - a_[1])
    if (went > 25) tracks = 0
    if (went > 2 || !tracks) {
      const k = (tracks % 600) * 2
      trail[k] = me.x
      trail[k + 1] = me.z
      tracks++
    }
    // Through a red light.
    const dx = sin(me.yaw) * (me.v < 0 ? -1 : 1),
      dz = cos(me.yaw) * (me.v < 0 ? -1 : 1)
    let over = -1
    for (let i = 0; i < net.nodes.length; i++) {
      const n = net.nodes[i]
      if (!n.lights || abs(n.x - me.x) > 8 || abs(n.z - me.z) > 8) continue
      over = i
      if (i !== corner && abs(me.v) > 5 && !green(n, atan2(dz, dx), time))
        offend(0.4)
    }
    corner = over
    // Past a patrol car at a speed worth writing down.
    quick = max(0, quick - dt)
    if (abs(me.v) > 21 && !quick)
      for (const i of police)
        if (hypot(place[i * 3] - me.x, place[i * 3 + 2] - me.z) < 38) {
          quick = 14
          offend(1)
        }
    if (!law.stars) {
      law.heat = max(0, law.heat - dt * 0.045)
      if (law.cops.length)
        law.cops = law.cops.filter((c) => {
          c.rest += dt
          return c.rest < 9 && hypot(c.x - me.x, c.z - me.z) < 90
        })
      return news
    }
    // More of them for more stars.
    const chasing = law.cops.filter((c) => c.mode === "chase").length
    if (!chasing && tracks <= 34) {
      if ((due_ += dt) > 1.2) {
        due_ = 0
        arrive(me)
      }
    } else if (chasing < min(3, law.stars) && tracks > 34) {
      const back = min(tracks - 1, 38 + chasing * 9),
        n = tracks - 1 - back
      trace(n, a_)
      trace(n + 2, b_)
      if (hypot(a_[0] - me.x, a_[1] - me.z) > 34)
        law.cops.push(cop(a_[0], a_[1], atan2(b_[0] - a_[0], b_[1] - a_[1]), n))
    }
    if (
      law.stars > 2 &&
      abs(me.v) > 8 &&
      !law.cops.some((c) => c.mode === "block")
    )
      roadblock(me)
    let near = 1e3,
      close = 0,
      k = 0
    for (const c of law.cops) {
      const u = me.x - c.x,
        w = me.z - c.z,
        d = hypot(u, w)
      if (c.mode === "block") {
        c.rest += dt
        // Got round it: it joins in.
        if (c.rest > 2 && u * dx + w * dz > 14) {
          let n = tracks - 1
          for (let i = max(0, tracks - 60); i < tracks; i++) {
            trace(i, a_)
            trace(n, b_)
            if (
              hypot(a_[0] - c.x, a_[1] - c.z) < hypot(b_[0] - c.x, b_[1] - c.z)
            )
              n = i
          }
          c.at = n
          c.mode = "chase"
        }
        near = min(near, d)
        continue
      }
      if (d < near) {
        near = d
        law.side = atan2(-u, -w) - me.yaw
      }
      if (d < 10.5) close++
      // Down the same road they took, and up beside them at the end of it. The
      // first goes for the left, the second for the right, the rest wait behind.
      const slot = k++
      while (c.at < tracks - 2) {
        trace(c.at, a_)
        if (hypot(a_[0] - c.x, a_[1] - c.z) > 6) break
        c.at += 1
      }
      if (c.at < tracks - 598) c.at = tracks - 598
      let gx, gz
      if (d < 15 && slot < 2) {
        const q = slot ? 1 : -1,
          on = abs(me.v) < 7 ? me.long + 1.8 : -1
        gx = me.x + dx * on - dz * q * (me.wide + 1.9)
        gz = me.z + dz * on + dx * q * (me.wide + 1.9)
      } else {
        trace(min(tracks - 1, c.at + 1), a_)
        gx = a_[0]
        gz = a_[1]
      }
      const want = atan2(gx - c.x, gz - c.z)
      let bend = (want - c.yaw) % (PI * 2)
      if (bend > PI) bend -= PI * 2
      if (bend < -PI) bend += PI * 2
      const gap = d - me.long - c.long - 1.2 - max(0, slot - 1) * 8,
        top = 20 + law.stars * 2.6,
        goal =
          min(top, max(0, abs(me.v) + (gap > 0 ? sqrt(11 * gap) : gap * 0.6))) *
          max(0.3, 1 - abs(bend) * 0.75)
      c.v += max(-13 * dt, min(8.5 * dt, goal - c.v))
      c.yaw += max(-2.5, min(2.5, bend * 4)) * dt * min(1, c.v / 4)
      c.slip *= max(0, 1 - dt * 5)
      c.x += (sin(c.yaw) * c.v - cos(c.yaw) * c.slip) * dt
      c.z += (cos(c.yaw) * c.v + sin(c.yaw) * c.slip) * dt
      // Not through each other.
      for (const e of law.cops) {
        if (e === c) continue
        const p = c.x - e.x,
          q = c.z - e.z,
          f = hypot(p, q)
        if (f > 3.6 || f < 0.01) continue
        const much = min(6 * dt, (3.6 - f) * 0.5)
        c.x += (p / f) * much
        c.z += (q / f) * much
      }
    }
    for (const c of law.cops) {
      perch(foot, c.x, c.z, sin(c.yaw), cos(c.yaw), 1.7, 1.7, 1, seat)
      c.y += (seat[0] - c.y) * min(1, dt * 24)
      c.nose += (seat[1] - c.nose) * min(1, dt * 16)
      c.side += (seat[2] - c.side) * min(1, dt * 16)
    }
    law.cops = law.cops.filter((c) => hypot(c.x - me.x, c.z - me.z) < 230)
    news.near = law.near = near
    // Boxed in, or stopped of their own accord.
    law.caught = close && abs(me.v) < 2.6 ? law.caught + dt : 0
    if (law.caught > 1.5) {
      news.what = "ticket"
      news.fine = 12 * law.stars + floor(law.heat * 3)
      news.said = pick(tickets)
      news.stars = law.stars
      law.heat = law.stars = law.caught = 0
      law.calm = 10
      law.cops.forEach((c) => {
        c.mode = "done"
        c.rest = 0
        c.v = 0
      })
      return news
    }
    // Out of sight for long enough and they lose interest, a star at a time.
    law.lost = near > 62 ? law.lost + dt : 0
    if (law.lost > 6.5) {
      law.lost = 0
      law.heat = law.stars -= 1
      if (!law.stars) {
        law.cops = []
        news.what = "away"
        news.said = pick(gone)
        law.heat = 0
      }
    }
    return news
  }
  // ---------------------------------------------------------------- everything
  function step(dt: number, t: number, eye: Eye) {
    time = t
    if (dt <= 0) return
    pullOver(dt, eye)
    answer(dt, eye)
    errands(dt, eye)
    room(dt)
  }
  // A spot beside car i: metres ahead of its middle, and to its right.
  const by = (i: number, ahead: number, right: number, to: P2) => {
    const dx = turn[i * 2],
      dz = turn[i * 2 + 1]
    to[0] = place[i * 3] + dx * ahead - dz * right
    to[1] = place[i * 3 + 2] + dz * ahead + dx * right
  }
  const from: P2 = [0, 0],
    goal: P2 = [0, 0]
  // The people who get in and out, and the lights on top.
  function draw(
    t: number,
    at: ArrayLike<number>,
    way: ArrayLike<number>,
    lean: ArrayLike<number>,
    put: Put,
    glow: Glow,
    seen: (x: number, z: number) => boolean,
  ) {
    const blink = floor(t * 5) % 2,
      lamp = (
        i: number,
        f: number,
        r: number,
        h: number,
        ink: number,
        s = 0.34,
      ) => {
        const k = (own + i) * 3,
          j = (own + i) * 2,
          dx = way[j],
          dz = way[j + 1]
        glow(
          at[k] + dx * f - dz * r,
          at[k + 1] + h + Math.tan(lean[j]) * f + Math.tan(lean[j + 1]) * r,
          at[k + 2] + dz * f + dx * r,
          s,
          ink,
        )
      }
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i],
        k = (own + i) * 3
      if (!c.role && !aside[i] && stop?.car !== i) continue
      if (at[k + 1] < -50 || !seen(at[k], at[k + 2])) continue
      const role = c.role,
        half = role ? frames[role].half : 2.8,
        dx = turn[i * 2],
        dz = turn[i * 2 + 1]
      if (c.siren || (stop && stop.cop === i)) {
        const h = role === "fire" ? 3.4 : role === "medic" ? 3.1 : 2.16,
          f = role === "fire" ? 3.6 : role === "medic" ? 0.8 : -0.35
        lamp(i, f, -0.5, h, blink ? RED : 0x5a1420, blink ? 0.46 : 0.3)
        lamp(i, f, 0.5, h, blink ? 0x1a2a6a : BLUE, blink ? 0.3 : 0.46)
      }
      // Hazards, for whoever has stopped where they shouldn't.
      const hazards =
        ((role === "van" || role === "cab" || role === "cones") &&
          busy[i] > 0) ||
        role === "tow" ||
        stop?.car === i
      if (hazards && floor(t * 2.4 + i) % 2)
        for (const f of [half - 0.1, 0.1 - half])
          for (const r of [-0.95, 0.95]) lamp(i, f, r, 0.86, AMBER, 0.24)
      if ((role === "trash" || role === "sweeper") && floor(t * 3) % 2)
        lamp(
          i,
          role === "trash" ? 2.6 : 1.2,
          0,
          role === "trash" ? 3.66 : 2.68,
          AMBER,
          0.4,
        )
      if (role === "school" && busy[i] > 0)
        for (const f of [3.95, -5.1])
          lamp(i, f, blink ? -0.86 : 0.86, 2.8, RED, 0.34)
      const on = busy[i]
      if (on < 1.05 || !role) continue
      const right = c.e.half + 2.4 - c.off
      if (role === "cab") {
        // Somebody waves it down, walks over, and gets in.
        by(i, -0.4, right, from)
        by(i, -0.4, 1.3, goal)
        const q = ease((on - 3) / 2.6)
        if (q < 0.98)
          if (q < 0.02)
            put(
              -1 - people.hands,
              from[0],
              foot(from[0], from[1]),
              from[1],
              SIZE,
              dz,
              -dx,
              0,
              -1,
              (i * 0.37) % 1,
            )
          else
            stroll(
              put,
              foot,
              K.walk + 4 * (i % 3),
              from[0],
              from[1],
              goal[0],
              goal[1],
              q,
              t,
              SIZE,
              (i * 0.37) % 1,
            )
      } else if (role === "van") {
        // Out of the side, up to the door with a box, and back without it.
        by(i, 0.6, 1.4, from)
        by(i, 2.4, right + 2.2, goal)
        const out = ease((on - 1.6) / 4),
          back = ease((on - 8) / 4)
        if (on < 7.4)
          stroll(
            put,
            foot,
            -1 - people.courier,
            from[0],
            from[1],
            goal[0],
            goal[1],
            out,
            t,
          )
        else if (back < 0.98)
          stroll(
            put,
            foot,
            K.walk + 8,
            goal[0],
            goal[1],
            from[0],
            from[1],
            back,
            t,
          )
      } else if (role === "school") {
        // Three of them, home from school, and not in a straight line.
        for (let n = 0; n < 3; n++) {
          const q = ease((on - 2.4 - n * 0.9) / 3.4)
          if (on < 2.4 + n * 0.9) continue
          by(i, 3.4, 1.5, from)
          by(i, 1 + n * 2, right + 1 + n * 0.5, goal)
          stroll(
            put,
            foot,
            K.walk + 4 * n,
            from[0],
            from[1],
            goal[0],
            goal[1],
            q,
            t * 1.4 + n,
            2.1,
            0.2 + n * 0.3,
          )
        }
      } else if (role === "trash") {
        // Round the back, a tip, and a hold of the rail again.
        by(i, -4.6, 0.6, from)
        by(i, -4, right - 0.6, goal)
        const q = on < 3.4 ? ease((on - 1) / 1.8) : 1 - ease((on - 4) / 1.6)
        stroll(
          put,
          foot,
          K.walk + 8,
          from[0],
          from[1],
          goal[0],
          goal[1],
          q,
          t,
          SIZE,
          0.7,
        )
      } else if (role === "cones") {
        // A line for it, and everyone gets one.
        for (let n = 0; n < 4; n++) {
          by(i, -0.9 - n * 1.3, 2.5 + (n % 2) * 0.3, from)
          const y = foot(from[0], from[1])
          put(
            n === 0 && floor(on / 4) % 2
              ? -1 - people.hands
              : K.walk + 4 * ((n + i) % 3),
            from[0],
            y,
            from[1],
            n % 2 ? 2.2 : SIZE,
            n ? dx : dz,
            n ? dz : -dx,
            0,
            -1,
            (n * 0.31 + 0.1) % 1,
            0,
            0,
            0,
          )
        }
      }
    }
    if (stop && stop.t > 0) {
      // Out, round to the window, a word, something written down, and back.
      const s = stop.t,
        c = cars[stop.car]
      by(stop.cop, 0.4, -1.4, from)
      // On the side away from the traffic.
      by(stop.car, -0.2, c.off > 2.4 ? 1.75 : -1.75, goal)
      by(stop.cop, 0.4, c.off > 2.4 ? 1.5 : -1.5, from)
      const q = s < 9 ? ease((s - 1) / 3.6) : 1 - ease((s - 12) / 3.4)
      if (s > 0.9 && s < 15.6 && seen(goal[0], goal[1])) {
        if (q > 0.98) {
          const dx = turn[stop.car * 2],
            dz = turn[stop.car * 2 + 1],
            r = c.off > 2.4 ? 1 : -1
          put(
            -1 - people.clerk,
            goal[0],
            foot(goal[0], goal[1]),
            goal[1],
            SIZE,
            dz * r,
            -dx * r,
            0,
            -1,
            0.4,
          )
        } else if (s < 9)
          stroll(
            put,
            foot,
            -1 - people.officer,
            from[0],
            from[1],
            goal[0],
            goal[1],
            q,
            t,
          )
        else
          stroll(
            put,
            foot,
            -1 - people.officer,
            goal[0],
            goal[1],
            from[0],
            from[1],
            1 - q,
            t,
          )
      }
    }
  }
  // Whoever is after the visitor. Drawn whatever else is off the road, since
  // they can still be run into.
  function hunt(t: number, put: Put, glow: Glow) {
    const blink = floor(t * 5) % 2
    for (const c of law.cops) {
      const dx = sin(c.yaw),
        dz = cos(c.yaw)
      put(
        -1 - working.police,
        c.x,
        c.y,
        c.z,
        1.4,
        dx,
        dz,
        0,
        own + police[0],
        0,
        c.nose,
        c.side,
      )
      if (c.mode !== "done")
        for (const r of [-0.45, 0.45])
          glow(
            c.x - dx * 0.35 - dz * r,
            c.y + 2.16,
            c.z - dz * 0.35 + dx * r,
            blink === (r > 0 ? 1 : 0) ? 0.5 : 0.28,
            r < 0 ? RED : BLUE,
          )
      else if (law.calm > 0 && c === law.cops[0]) {
        const x = c.x - dz * -1.7,
          z = c.z + dx * -1.7
        put(-1 - people.clerk, x, foot(x, z), z, SIZE, dx, dz, 0, -1, 0.4)
      }
      if (c.mode === "block")
        for (const f of [-4.4, 4.4]) {
          const x = c.x + dx * f,
            z = c.z + dz * f
          glow(x, foot(x, z) + 0.3, z, 0.5, 0xff7a2c)
          glow(x, foot(x, z) + 0.75, z, 0.3, 0xfff6ec)
        }
    }
  }
  return {
    step,
    draw,
    hunt,
    chase,
    offend,
    law,
    // Which figure a car on the list is drawn as, or nought for the usual ones.
    form: (i: number) => {
      const role = cars[i]?.role
      return role ? working[role] : 0
    },
    // Which of them has a siren going, for whoever can hear it.
    siren: () =>
      law.cops.some((c) => c.mode === "chase")
        ? 2
        : run >= 0 || (stop && stop.t === 0)
          ? 1
          : 0,
    // What is going on right now, and where, for a camera or a check.
    now() {
      const list: { what: string; x: number; z: number; t: number }[] = [],
        add = (what: string, i: number, t: number) =>
          list.push({ what, x: place[i * 3], z: place[i * 3 + 2], t })
      if (stop) add("stop", stop.car, stop.t)
      if (run >= 0) add("run", run, left)
      cars.forEach((c, i) => c.role && busy[i] > 1 && add(c.role, i, busy[i]))
      return list
    },
    forgive() {
      law.heat = law.stars = law.lost = law.caught = 0
      law.cops = []
      tracks = 0
      called = ""
    },
    // Ice cream in summer, a plow in the snow.
    season(snow: boolean) {
      for (const c of cars) {
        if (c.role !== "cones" && c.role !== "plow") continue
        const role: Role = snow ? "plow" : "cones",
          f = frames[role]
        c.role = role
        c.nose = f.nose
        c.tail = f.tail
        c.base = f.base
        c.crawl = false
        c.rest = c.berth = 0
        c.haste = 1
        busy[cars.indexOf(c)] = 0
      }
    },
  }
}
export type Patrol = ReturnType<typeof patrol>
