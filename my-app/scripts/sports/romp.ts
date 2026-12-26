// Bots for the odd games in originals.ts, on the real ground: that each one ends,
// that somebody good does well and somebody hopeless doesn't.
//     scripts/dev/sim.sh scripts/sports/romp.ts [ids...]
import fs from "node:fs"
Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem() {} },
  document: {
    documentElement: { dataset: {} },
    body: {},
    createElement: () => ({}),
  },
  Image: class {},
  innerWidth: 1200,
  innerHeight: 800,
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {},
  fetch: async (u: string) => ({
    ok: fs.existsSync("public" + u),
    arrayBuffer: async () => {
      const b = fs.readFileSync("public" + u)
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
    },
  }),
})
import { choose, gameOf, goalsAt, step } from "../../components/madison/ladder"
import {
  originals,
  originalIds,
  type OriginalId,
} from "../../components/madison/originals"
import {
  hands,
  type Field,
  type Frame,
  type Hands,
} from "../../components/madison/play"
import { probe } from "../../components/madison/romp"
import { knowTops } from "../../components/madison/tops"
import { turfOf } from "../../components/madison/turfs"
import { loadGround } from "../../components/madison/walk"

const { abs, atan2, hypot, PI, max, min, sin, cos, random } = Math,
  wrap = (a: number) => ((((a + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
type Out = Partial<
  Pick<Hands, "x" | "y" | "main" | "second" | "fast" | "pick" | "held">
> & { left?: boolean }
type Brain = (f: Frame, t: number, skill: number) => Out
// Heads for wherever the light is, around anybody who would mind.
const toward = (skill: number, shy = 0): Out => {
  const { me, to, yaw, bad } = probe
  if (!me || !to) return {}
  let dx = to.x - me.x,
    dz = to.z - me.z
  const d = hypot(dx, dz) || 1
  dx /= d
  dz /= d
  if (shy)
    for (const b of bad) {
      const q = hypot(b.x - me.x, b.z - me.z)
      if (q < shy) {
        dx += ((me.x - b.x) / q) * (shy / max(q, 1) - 1) * skill * 1.4
        dz += ((me.z - b.z) / q) * (shy / max(q, 1) - 1) * skill * 1.4
      }
    }
  const a = wrap(atan2(dx, dz) - yaw) + (random() - 0.5) * (1 - skill) * 2.4
  return { x: -sin(a), y: cos(a) }
}
let foot = false,
  stepped = 0,
  mark = 0.6,
  wait = 0
// Legs: left and right in turn, each as the bar comes into the green, and whatever
// the game says to press, as soon as somebody that good would. See meet.ts.
const running: Brain = (f, t, s) => {
  if (t < stepped) stepped = wait = 0
  const out: Out = {},
    miss = () => (random() + random() + random() - 1.5) * (1 - s) * 0.62
  if (f.main === "Right" && f.bar >= mark && t - stepped > 0.09) {
    stepped = t
    mark = max(0.2, min(0.95, (f.lo + f.hi) / 2 + miss()))
    foot = !foot
    if (foot) out.left = true
    else out.main = true
  }
  if (probe.n >= 1) wait += 1 / 40
  else wait = 0
  if (wait > (1 - s) * 0.3 * random() * 2)
    out[probe.n === 2 ? "main" : "second"] = wait > 0
  // And now and then, too soon.
  if (random() < (1 - s) ** 2 * 0.03) out.second = true
  return out
}
// The small courts, rackets.ts and roundnet.ts: press when told, more or less.
const courts: Brain = (f, t, s) => {
  const { n } = probe
  slack = n ? slack + 1 / 40 : 0
  const x = sin(t * 1.3) * 0.9,
    y = cos(t * 0.9) * 0.6
  if (n === 1) return { x, main: slack > 0.6 && t % 0.3 < 0.05 }
  if (n === 2)
    return { x, y, main: random() < 0.12 + s * 0.7, second: random() < 0.04 }
  return { x: 0, main: random() < (1 - s) * 0.01 }
}
// One on one, bouts.ts and shoves.ts.
let up_ = 0
const fighting: Brain = (f, t, s) => {
  const { n } = probe
  up_ = max(0, up_ - 1 / 40)
  if (n === 2 && random() < 0.06 + s * 0.5) up_ = 0.3
  if (up_) return { second: true }
  if (n === 1)
    return { y: random() < 0.3 ? 1 : 0, main: random() < 0.02 + s * 0.12 }
  return { y: 0.8 }
}
const bumping: Brain = (f, t, s) => {
  const { n } = probe
  if (n === 2 && random() < s * 0.4) up_ = 0.6
  up_ = max(0, up_ - 1 / 40)
  if (up_) return { second: true }
  return { x: sin(t) * 0.3, y: t % 3 < 1.6 ? 1 : 0.1, main: t % 3 < 0.7 + s }
}
const grappling: Brain = (f, t, s) => {
  const { n } = probe,
    quick = random() < 0.03 + s * 0.3
  if (n === 1) return { main: quick }
  if (n === 2) return { second: quick }
  if (n === 3) return { x: Math.floor(t * (3 + s * 5)) % 2 ? 1 : -1 }
  if (n === 4) return { x: random() < 0.3 + s * 0.6 ? 0.8 : -0.4 }
  if (n === 5) return { x: random() < 0.3 + s * 0.6 ? -0.8 : 0.4 }
  return { main: random() < (1 - s) * 0.01 }
}
const pulling: Brain = (f, t, s) => {
  const { n } = probe
  if (n === 2) return { second: random() < 0.3 + s * 0.7 }
  return {
    main: n === 1 ? random() < 0.1 + s * 0.8 : random() < (1 - s) * 0.02,
  }
}
const stepping: Brain = (f, t, s) => {
  const { n } = probe,
    ok = random() < 0.5 + s * 0.5
  return {
    x: n === 1 ? (ok ? -1 : 0) : n === 2 ? (ok ? 1 : 0) : 0,
    main: random() < 0.004 * s,
  }
}
// A sight to put on something, held until it settles. See bullseye.ts.
let grip = 0,
  slack = 0
const aiming: Brain = (f, t, s) => {
  const { me, to, n } = probe
  if (!me || !to) return {}
  const dx = to.x - Number(me.x),
    dy = to.z - Number(me.z),
    much = f.lo < 0.5 && f.main === "Let go" ? 6 : 9
  if (n === 1) {
    slack += 1 / 40
    if (slack > 1.2 + random()) {
      slack = 0
      grip = 1
    }
  } else if (n === 2 && random() < 0.05 + s * 0.6) grip = 0
  const d = hypot(dx, dy) * much
  return {
    x: max(-1, min(1, dx * much * s + (random() - 0.5) * (1 - s) * 2)),
    y: max(-1, min(1, dy * much * s + (random() - 0.5) * (1 - s) * 2)),
    main: !!grip && d > -1,
  }
}
// A line and how hard. See bowls.ts.
let miss_ = 0,
  hold_ = false
const rolling: Brain = (f, t, s) => {
  const { me, to, n } = probe
  if (!me || !to) return {}
  if (n === 1) {
    const dx = to.x - Number(me.x) + miss_ * 0.03
    slack += 1 / 40
    if (slack > 1.5) {
      slack = 0
      hold_ = true
      miss_ = (random() + random() - 1) * (1 - s)
    }
    return { x: max(-1, min(1, dx * 60)), main: hold_ }
  }
  if (n === 2) {
    if (Number(me.z) >= min(0.95, to.z * (1 + miss_ * 0.3))) hold_ = false
    return { main: hold_ }
  }
  hold_ = false
  return {}
}
// Any of the team games in squad.ts.
const teaming: Brain = (f, t, s) => {
  const { me, to, n } = probe
  if (!me || !to) return {}
  const dx = to.x - Number(me.x),
    dz = to.z - Number(me.z),
    d = hypot(dx, dz) || 1,
    off = (random() - 0.5) * (1 - s) * 3,
    go = random() < 0.25 + s * 0.8
  return {
    x: go ? (dx / d) * cos(off) - (dz / d) * sin(off) : 0,
    y: go ? -((dz / d) * cos(off) + (dx / d) * sin(off)) : 0,
    fast: s > 0.4,
    main:
      f.main === "Shoot"
        ? n === 2 && f.bar < 0.6 + random() * 0.3 * s
        : (n === 2 || n === 3) && random() < 0.03 + s * 0.16,
    second: n === 1 && random() < 0.02 + s * 0.2,
  }
}
let jammed = 0,
  stood = [0, 0, 0]
export const brains: Partial<Record<OriginalId, Brain>> = {
  boxing: fighting,
  fencing: fighting,
  joust: fighting,
  sumo: bumping,
  wrestling: grappling,
  tug: pulling,
  logroll: stepping,
  pickleball: courts,
  badminton: courts,
  squash: courts,
  spikeball: courts,
  archery: aiming,
  axes: aiming,
  darts: aiming,
  bocce: rolling,
  shuffleboard: rolling,
  horseshoes: rolling,
  soccer: teaming,
  fieldhockey: teaming,
  lacrosse: teaming,
  broomball: teaming,
  waterpolo: teaming,
  ultimate: teaming,
  rugby: teaming,
  hurdles: running,
  relay: running,
  longjump: running,
  highjump: running,
  polevault: running,
  throws: running,
  marathon: (f, t, s) => ({
    x: max(-1, min(1, (probe.to!.x - Number(probe.me!.x)) * 2 * s)),
    y: s < 0.3 ? (sin(t) > 0 ? 1 : -1) : probe.n > 0.02 ? 1 : -1,
    main: s > 0.5 && probe.n > 0.12,
  }),
  flamingos: (f, t, s) => {
    if (probe.n === 1 || (probe.n === 0.5 && random() < s))
      return random() < s + 0.02 ? {} : toward(s)
    return { ...toward(s), main: true, fast: s > 0.7 }
  },
  mascot: (f, t, s) => ({
    ...toward(s, 13),
    second:
      s > 0.7 &&
      probe.bad.some((b) => hypot(b.x - probe.me!.x, b.z - probe.me!.z) < 14),
  }),
  honk: (f, t, s) => ({
    ...toward(s, 6),
    fast: s > 0.4,
    main: sin(t * 7) > 0.6 - s * 0.4,
    second:
      f.second === "Grab"
        ? sin(t * 9) > 0
        : f.second === "Drop" &&
          !!probe.to &&
          hypot(probe.to.x - probe.me!.x, probe.to.z - probe.me!.z) < 2 &&
          sin(t * 9) > 0,
  }),
  acorn: (f, t, s) => ({
    ...toward(s),
    second: probe.n > 5 * s && sin(t * 6) > 0,
  }),
  couch: (f, t, s) => ({
    x: max(-1, min(1, (probe.n - (probe.to?.z ?? 0)) * s * 1.1)),
    y: s > 0.4 ? 1 : 0,
    main: random() < 0.004,
  }),
  curdball: (f, t, s) => ({ ...toward(s), main: s > 0.6 && sin(t * 3) > 0 }),
  props: (f, t, s) =>
    f.main === "Tag"
      ? {
          ...toward(s),
          main:
            !!probe.to &&
            hypot(probe.to.x - probe.me!.x, probe.to.z - probe.me!.z) < 2.2 &&
            sin(t * 9) > 0,
        }
      : random() < (1 - s) * 0.6
        ? { x: 1, y: random() }
        : {},
  runaway: (f, t, s) => ({
    ...steer(s),
    second: s > 0.7 && sin(t) > 0.5,
    main: sin(t * 2) > 0.95,
  }),
  eighty: (f, t, s) => ({
    x: steer(s).x,
    y:
      probe.n > 34
        ? sin(t * 8) > 0.2 - s
          ? 0.8
          : 0
        : probe.n > 20
          ? 0.12
          : probe.n > 1.4
            ? Number(probe.me?.go) > 4
              ? -0.6
              : 0.22
            : Number(probe.me?.go) > 0.4
              ? -0.7
              : 0,
  }),
  // Backs up when it's against something or what's left is behind.
  plow: (f, t, s) => {
    const x = steer(s).x ?? 0
    if (t < 0.1) jammed = 0
    if (Number(probe.me?.go) < 0.8 && t > 2 && jammed < t - 3) jammed = t + 1.4
    return t < jammed ? { x: -x, y: -1 } : { x, y: 1 - Math.abs(x) * 0.45 }
  },
  iceboat: (f, t, s) => ({ x: steer(s).x, second: probe.n > 0.4 && s > 0.3 }),
  // Points at the ring, fires when it's near, and flips now and then.
  dogfight: (f, t, s) => {
    const { me, to, yaw } = probe
    if (!me || !to) return {}
    const a = wrap(atan2(to.x - me.x, to.z - me.z) - yaw),
      j = (1 - s) * 1.6
    return {
      x: max(-1, min(1, -a * 2.4 + sin(t * 2.3) * j)),
      y: max(-1, min(1, probe.n * 1.3 + sin(t * 1.7) * j)),
      main: abs(a) < 0.35 && s > 0.2,
      second: abs(a) < 0.25 && s > 0.5 && t % 2 < 0.1,
      pick: s > 0.6 && t % 9 < 0.05 ? 0 : abs(a) > 2.5 && s > 0.8 ? 1 : -1,
    }
  },
  drones: (f, t, s) => ({ x: steer(s).x, y: probe.n, main: s > 0.8 }),
  grapple: (f, t, s) => ({
    ...toward(s),
    main:
      probe.n === 1 ||
      (probe.n === 3 && sin(t * 9) > 0) ||
      (probe.n === 4 && f.main === "Hook" && sin(t * 5) > 0),
    second: probe.n === 4 && sin(t * 5) > 0,
  }),
  giant: (f, t, s) => ({ ...toward(s), main: probe.n < 14 && sin(t * 5) > 0 }),
  tunnels: (f, t, s) => ({
    ...toward(s),
    main: probe.n === 1,
    second: s > 0.5 && sin(t) > 0.9,
    fast: s > 0.8,
  }),
  // Walks up, holds the camera on them, and waits for a good one.
  ghosts: (f, t, s) => {
    const { me, to, yaw } = probe
    if (!me || !to) return {}
    const d = hypot(to.x - me.x, to.z - me.z),
      a = wrap(atan2(to.x - me.x, to.z - me.z) - yaw)
    if (d > 7) {
      // Round whatever's in the way, one side and then the other.
      if (t < 0.1) jammed = 0
      if (t - stood[2] > 0.8 || t < 0.1) {
        if (hypot(me.x - stood[0], me.z - stood[1]) < 1.2 && t > 1)
          jammed = t + 1 + random() * 2.6
        stood = [me.x, me.z, t]
      }
      const v = toward(s)
      return t < jammed
        ? sin(t * 0.21) > 0
          ? { x: -(v.y ?? 0), y: v.x }
          : { x: v.y, y: -(v.x ?? 0) }
        : { ...v, fast: d > 18 && s > 0.5 }
    }
    return {
      x: max(-1, min(1, -a * 2)),
      second: true,
      main: probe.n > s * 0.75 && sin(t * 6) > 0,
    }
  },
  sonar: (f, t, s) => {
    const a = steer(s)
    if (probe.n < 1) return { ...a, y: 0.75, main: sin(t * 3) > 0 }
    return {
      ...a,
      second: true,
      main: probe.n > 1 + s * 0.6 && sin(t * 8) > 0,
    }
  },
  crane: (f, t, s) => {
    const { me, to, yaw, bad } = probe
    if (!me || !to || bad.length < 2) return {}
    // How far round and how far out the load is, against where it should be.
    const [m, v] = bad,
      turn = wrap(
        atan2(to.x - m.x, to.z - m.z) - atan2(me.x - m.x, me.z - m.z),
      ),
      out = hypot(to.x - m.x, to.z - m.z) - hypot(me.x - m.x, me.z - m.z)
    void yaw
    return {
      x: max(-1, min(1, -turn * (3 + s * 4))),
      y: max(-1, min(1, out * 0.4)),
      second: s > 0.3,
      main:
        probe.n < 0.4 + (1 - s) * 3.4 &&
        hypot(v.x, v.z) < 1 + (1 - s) * 3 &&
        sin(t * 9) > 0,
    }
  },
  kites: (f, t, s) => {
    const { me, to, yaw } = probe
    if (!me || !to) return {}
    const want =
        me.z < 20
          ? 0
          : atan2(to.x - me.x, to.z - me.z) + (random() - 0.5) * (1 - s) * 3,
      a = wrap(want - yaw)
    return { x: max(-1, min(1, a * 2.5)), main: s > 0.3 }
  },
  storm: (f, t, s) => {
    const a = steer(s)
    if (t < 0.1) jammed = 0
    if (Number(probe.me?.go) < 0.8 && t > 2 && jammed < t - 3) jammed = t + 1.2
    if (t < jammed) return { x: -(a.x ?? 0), y: -1 }
    return {
      x: probe.n < 17 + s * 4 ? 1 : a.x,
      y: 1,
      main: probe.n < 20 + (1 - s) * 40 && sin(t * 5) > 0,
    }
  },
  oldphoto: (f, t, s) => ({
    ...around(t, s),
    fast: s > 0.5,
    main: probe.n < 6 + (1 - s) * 30 && sin(t * 6) > 0,
  }),
  cart: (f, t, s) => ({
    pick:
      probe.n >= 0 && random() < 0.02 + s * 0.05
        ? random() < 0.7 + s * 0.3
          ? probe.n
          : 0
        : -1,
  }),
  barter: (f, t, s) => ({
    ...(probe.n === 3 || probe.n === 1 || probe.n === 2 ? {} : around(t, s)),
    main:
      probe.n === 3
        ? sin(t * 6) > 0
        : probe.n === 2 || (probe.n === 1 && random() < (1 - s) * 0.05),
  }),
  sleuth: (f, t, s) => ({
    ...(probe.n ? {} : around(t, s)),
    main: probe.n === 1 && sin(t * 6) > 0,
    second: probe.n === 2 && sin(t * 6) > 0,
  }),
  liberty: (f, t, s) => ({
    ...(probe.n ? {} : around(t, s, 19)),
    main:
      probe.n === 3
        ? sin(t * 5) > 0
        : probe.n === 2 || (probe.n === 1 && random() < (1 - s) * 0.05),
  }),
  marching: (f, t, s) => ({
    ...(probe.n === 3 ? {} : toward(s)),
    main: probe.n === 2 && random() < 0.3 + s * 0.6,
  }),
  lamps: (f, t, s) => {
    const { me, to } = probe
    if (!me || !to) return {}
    return {
      x: max(-1, min(1, (to.x - me.x) * s * 0.9)),
      y: max(-1, min(1, (me.z - to.z) * s * 0.9)),
      main: s > 0.8,
      pick: probe.n >= 0 && random() < s * 0.3 ? probe.n : -1,
    }
  },
  // Quiet inside, flat out outside.
  heist: (f, t, s) => {
    const { me, to, bad, n } = probe
    if (n >= 5) {
      const a = steer(s)
      if (t - stood[2] > 0.9) {
        if (me && hypot(me.x - stood[0], me.z - stood[1]) < 1.5)
          jammed = t + 1 + random()
        stood = [me?.x ?? 0, me?.z ?? 0, t]
      }
      if (t < jammed) return { x: -(a.x ?? 0), y: -1 }
      return {
        x: a.x,
        // Lifts off for corners.
        y: Math.abs(a.x ?? 0) > 0.8 && Number(me?.go) > 13 ? -0.7 : 1,
        main: s > 0.4 && Math.abs(a.x ?? 0) < 0.2,
        second: n === 6 && s > 0.6 && sin(t * 3) > 0.9,
      }
    }
    if (n === 1) return {}
    if (n === 2) return { main: random() < 0.2 + s * 0.6 }
    if (n === 3) return { main: true }
    if (n === 4) return { main: sin(t * 5) > 0 }
    if (!me || !to) return {}
    // Waits for anybody who's looking to finish looking.
    const near = bad.some((b) => hypot(b.x - me.x, b.z - me.z) < 5.5)
    return { ...toward(s, near ? 6 : 0), second: near && s > 0.5 }
  },
}
// Toward the light, but round whatever's in the way: one side, then the other.
function around(t: number, skill: number, shy = 0): Out {
  const { me } = probe
  if (!me) return {}
  if (t < 0.1) jammed = 0
  if (t - stood[2] > 0.8 || t < 0.1) {
    if (hypot(me.x - stood[0], me.z - stood[1]) < 1.2 && t > 1)
      jammed = t + 1 + random() * 2.6
    stood = [me.x, me.z, t]
  }
  const v = toward(skill, shy)
  return t < jammed
    ? sin(t * 0.21) > 0
      ? { x: -(v.y ?? 0), y: v.x }
      : { x: v.y, y: -(v.x ?? 0) }
    : v
}
// The same, with a wheel.
function steer(skill: number): Out {
  const { me, to, yaw } = probe
  if (!me || !to) return {}
  const a =
    wrap(atan2(to.x - me.x, to.z - me.z) - yaw) +
    (random() - 0.5) * (1 - skill) * 1.6
  return { x: max(-1, min(1, -a * 2.4)) }
}
const run = async () => {
  const ground = await loadGround()
  await knowTops()
  const trees = Array.from({ length: 60 }, () => [
    -1540 + (random() - 0.5) * 140,
    0,
    -62 + (random() - 0.5) * 100,
    8 + random() * 9,
    0,
  ]).map((t) => {
    t[1] = ground.low(t[0], t[2]) ?? 5
    return t
  })
  // Under a building the walking map says nothing. The hill's still there, so ask
  // whoever's standing nearest.
  const hill = new Map<string, number>(),
    height = (x: number, z: number) => {
      const h = ground.low(x, z)
      if (h !== null) return h
      if (z < -261 || x > 330) return -1.4
      const key = `${Math.round(x / 3)},${Math.round(z / 3)}`
      let v = hill.get(key)
      for (let d = 2; v === undefined && d < 70; d += 3)
        for (let a = 0; a < 6.3 && v === undefined; a += 0.5)
          v = ground.low(x + sin(a) * d, z + cos(a) * d) ?? undefined
      hill.set(key, v ?? -1.4)
      return v ?? -1.4
    }
  const thing = () => ({
      at() {},
      show() {},
      drop() {},
      pose() {},
      paint() {},
    }),
    ok = (...a: unknown[]) => {
      if (a.some((v) => typeof v === "number" && !Number.isFinite(v)))
        throw Error("not a number")
    },
    engine = {
      make: () => ({ ...thing(), at: ok }),
      panel: () => ({ ...thing(), at: ok, fresh() {} }),
      figure: () => ({
        ...thing(),
        pose: (p: { x: number; y: number; z: number }) => ok(p.x, p.y, p.z),
      }),
      foot: (x: number, z: number) => ground.low(x, z) ?? 3,
      flash() {},
      swarm: () => ({ set: ok, draw() {}, drop() {} }),
      height,
      mood: () => ({ dark: 0, snow: 0 }),
      lamps: () => [],
      trees: (x: number, z: number, far: number) =>
        trees.filter((t) => hypot(t[0] - x, t[2] - z) < far),
      grass: () => 1,
      spot: () => [0.5, 0.5, 5],
      empty() {},
      fell() {},
      gulps: { sort: async () => {}, set() {}, at() {}, back() {} },
    }
  const want = process.argv.slice(2) as OriginalId[]
  for (const id of want.length ? want : originalIds) {
    const make = await originals[id].begin(),
      line: string[] = []
    let bad = ""
    for (const level of [1, 5, 10])
      for (const skill of [0.95, 0.55, 0.1]) {
        choose(id, level)
        step(id, level)
        const k = hands(),
          said: string[] = []
        let end: { score: number; rows: [string, string][] } | null = null
        const s = make({
          engine,
          ground,
          body: [],
          hands: k,
          sound() {},
          endless: false,
          // Another place to play it: TURF=vane, say.
          turf: process.env.TURF,
          home: turfOf(id + "@" + process.env.TURF)?.home,

          shout: (v: string) => said.push(v),
          done: (r: typeof end) => (end = end ?? r),
        } as unknown as Field)
        // Some of them fetch a map first.
        await new Promise((done) => setTimeout(done, 60))
        let t = 0,
          f = s.frame(0, 0),
          slow = 0
        const at0 = performance.now()
        for (; t < 420 && !end; t += 1 / 40) {
          const b = brains[id]?.(f, t, skill) ?? toward(skill)
          k.x = b.x ?? 0
          k.y = b.y ?? 0
          k.hits = b.main && !k.main ? 1 : 0
          k.lets = !b.main && k.main ? 1 : 0
          k.hits2 = b.second && !k.second ? 1 : 0
          k.hitsL = b.left ? 1 : 0
          k.main = !!b.main
          k.second = !!b.second
          k.fast = !!b.fast
          k.pick = b.pick ?? -1
          k.held = b.held ?? -1
          if (process.env.TRACE && level === 1 && skill > 0.9 && t % 4 < 1 / 40)
            console.log(
              t.toFixed(0),
              ["x", "y", "z", "yaw", "go"]
                .map((q) => Number(probe.me?.[q as "x"]).toFixed(1))
                .join(" "),
              "to",
              probe.to?.x.toFixed(0),
              probe.to?.z.toFixed(0),
              "n",
              probe.n.toFixed(1),
              f.big,
              f.small,
            )
          const q = performance.now()
          f = s.frame(1 / 40, t)
          slow = max(slow, performance.now() - q)
          if (![...f.eye, ...f.look, f.fov].every(Number.isFinite))
            throw Error(id + " camera")
        }
        // It should go on standing there after it's over.
        for (let i = 0; i < 60; i++) s.frame(1 / 40, t + i / 40)
        s.drop()
        const e = end as { score: number; rows: [string, string][] } | null,
          g = goalsAt(gameOf(id)!, level)
        if (!e)
          bad += ` L${level}/${skill} NEVER ENDS (${said.slice(-3).join(" / ")})`
        line.push(
          `${e?.score ?? "-"}${"*".repeat(g.filter((v) => (e?.score ?? 0) >= v).length)} ${Math.round(t)}s ${((performance.now() - at0) / (t * 40)).toFixed(2)}ms`,
        )
        if (level === 1)
          console.log(
            "   ",
            id,
            skill,
            JSON.stringify(e?.rows),
            said.slice(-5).join(" / "),
          )
      }
    console.log(id.padEnd(11), line.join(" | "), bad)
  }
}
void run()
