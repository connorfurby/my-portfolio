import type { Bit } from "./engine"
import { edge, saw, twisted } from "./ladder"
import { airNow, openAir } from "./openair"
import { outdoors, pens, track, TRACK, type Pen } from "./outdoors"
import { aim, bag, clamp, cheer, dust, ease, frame, wrap } from "./play"
import type { Field, Sport } from "./play"
import { beastOf } from "./wildbook"

// The feeding train at Henry Vilas Zoo. It goes round the outside, and everybody
// along the way is hungry for one thing in particular. Pick the right bucket and
// throw it over the fence.
const { sin, cos, hypot, min, max, PI, floor, atan2, sqrt } = Math
const foods: { name: string; ink: string; rgb: number; bits: Bit[] }[] = [
  {
    name: "Fish",
    ink: "#7ab8ff",
    rgb: 0x5aa8f0,
    bits: [
      [0, 0, 0, 0.16, 0.2, 0.5, 0x7ab8f0, 0.2],
      [0, 0.02, -0.32, 0.06, 0.26, 0.16, 0x4a88d0, 0.2],
    ],
  },
  {
    name: "Greens",
    ink: "#7ee0a0",
    rgb: 0x5ad07a,
    bits: [
      [0, 0, 0, 0.34, 0.3, 0.34, 0x5ac06a, 0.2],
      [0.06, 0.26, 0, 0.24, 0.16, 0.24, 0x8ae08a, 0.2],
    ],
  },
  {
    name: "Meat",
    ink: "#ff8a7a",
    rgb: 0xf06a5a,
    bits: [
      [0, 0, 0, 0.3, 0.24, 0.42, 0xc84a3a, 0.2],
      [0, 0.08, 0.3, 0.09, 0.09, 0.26, 0xfff0e0, 0.3],
    ],
  },
  {
    name: "Bugs",
    ink: "#ffcf4a",
    rgb: 0xffc53a,
    bits: [
      [0, 0, 0, 0.36, 0.2, 0.36, 0x8a6a3a, 0.2],
      [0.08, 0.18, 0, 0.12, 0.08, 0.16, 0x2a2440],
      [-0.1, 0.18, 0.08, 0.12, 0.08, 0.16, 0x2a2440],
    ],
  },
]
// What everybody eats.
const eats: Record<string, number> = {
  "grizzly-bear": 0,
  "zoo-badger": 2,
  "sandhill-crane": 3,
  "american-flamingo": 3,
  "reticulated-giraffe": 1,
  "polar-bear": 0,
  "african-lion": 2,
  "african-penguin": 0,
  "crested-porcupine": 1,
  "pygmy-goat": 1,
  "red-footed-tortoise": 1,
  meerkat: 3,
  aardvark: 3,
}
type Hungry = { p: Pen; what: number; fed: number; asked: boolean }
export function feeding(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(54),
    room = outdoors.zoo.room(),
    [X, Y, Z] = room.place!,
    mine = airNow()
      ? null
      : openAir(e, room, { offer() {}, sound() {}, flash() {} }),
    air = mine ?? airNow()!,
    bits = kit.keep(dust(e, 90, 120)),
    // Only the ones that can be reached from the track.
    list: Hungry[] = pens
      .filter((p) => eats[p.who[0]] !== undefined)
      .map((p) => ({ p, what: eats[p.who[0]], fed: -99, asked: false })),
    flying: {
      body: ReturnType<typeof kit.make>
      what: number
      t: number
      long: number
      high: number
      from: [number, number, number]
      to: [number, number, number]
    }[] = [],
    laps = 2,
    from = 20,
    slow = 4.4 + edge(2.2) + (twisted("quick") ? 1.2 : 0),
    out = [0, 0, 0]
  air.drive(slow, from)
  let score = 0,
    streak = 0,
    most = 0,
    fed = 0,
    wrong = 0,
    turn = 0,
    pitch = -0.3,
    pick = 0,
    over = 0,
    rest = 0,
    t = 0,
    base: number | null = null
  const inside = (p: Pen, x: number, z: number, r = 0) =>
    Math.abs(x - p.x) < p.w / 2 + r && Math.abs(z - p.z) < p.d / 2 + r
  const nameOf = (h: Hungry) =>
    room.pictures.length ? (beastOf(h.p.who[0])?.name ?? "") : ""
  const land = (what: number, x: number, z: number) => {
    const u = x - X,
      v = z - Z,
      h = list.find((q) => inside(q.p, u, v, 0.6))
    bits.add(x, Y + 0.3, z, 0, 2, 0, foods[what].rgb, 0.16, 0.6)
    if (!h) {
      streak = 0
      saw(false)
      return w.shout("Into the bushes", true)
    }
    if (t - h.fed < 24) return w.shout(`${nameOf(h)}: already full`, true)
    if (h.what !== what) {
      wrong++
      streak = 0
      saw(false)
      w.sound("swish")
      return w.shout(
        `${nameOf(h)} would rather have ${foods[h.what].name.toLowerCase()}`,
        true,
      )
    }
    // Closer to somebody's nose is better.
    const near = air.fauna
        .all()
        .filter((o) => o.pen === h.p)
        .reduce((m, o) => min(m, hypot(o.x - x, o.z - z)), 99),
      right = near < 2.2
    h.fed = t
    fed++
    streak++
    most = max(most, streak)
    saw(true)
    const got = 20 + (right ? 15 : 0) + min(30, (streak - 1) * 5)
    score += got
    w.sound(right ? "found" : "coin")
    w.shout(`${right ? "Right to them" : nameOf(h) + ", fed"} +${got}`)
    cheer(bits, x, Y + 1, z, right ? 24 : 12)
    // Everybody in there comes to see.
    for (const o of air.fauna.all())
      if (o.pen === h.p) {
        o.tx = x + (Math.random() - 0.5) * 1.4
        o.tz = z + (Math.random() - 0.5) * 1.4
        o.state = "go"
        o.left = 8
      }
  }
  w.shout("All aboard")
  return {
    frame(dt, time) {
      t += dt
      rest -= dt
      if (over) over += dt
      const gone = air.gone() - from,
        lap = gone / TRACK
      air.drive(over ? 1.2 : slow * (1 + min(laps, lap) * 0.22))
      if (!over && lap >= laps && !w.endless) {
        over = 0.01
        w.sound("bells")
        w.done({
          score,
          text:
            wrong === 0 && fed > 14
              ? "Not one wrong bucket. The keepers would like you back tomorrow at six."
              : fed > 12
                ? "Everybody’s fed and nobody bit anybody. A good shift."
                : fed > 5
                  ? "Most of them ate. The goats ate twice."
                  : "The bushes have never been so well fed.",
          rows: [
            ["Fed", String(fed)],
            ["Wrong bucket", String(wrong)],
            ["Longest run", String(most)],
          ],
        })
      }
      if (w.endless && wrong > 4 && !over) {
        over = 0.01
        w.done({
          score,
          text: "Five wrong buckets, and the lions have written a letter.",
          rows: [
            ["Fed", String(fed)],
            ["Longest run", String(most)],
          ],
        })
      }
      // The seat is in the second car, looking in over the fence.
      track(air.gone() - 6.2, out)
      const sy = Y + 2,
        // The pens are always on the same hand, whichever side of it this is.
        home = atan2(-out[0], -out[1]),
        side =
          wrap(out[2] - PI / 2 - home) ** 2 < wrap(out[2] + PI / 2 - home) ** 2
            ? out[2] - PI / 2
            : out[2] + PI / 2
      turn = clamp(turn - k.x * 1.7 * dt - k.dx * 2, -1.25, 1.25)
      pitch = clamp(pitch + k.y * 0.9 * dt - k.dy * 1.5, -0.75, 0.02)
      base = base === null ? side : base + wrap(side - base) * ease(0, 1, 3, dt)
      const yaw = base + turn,
        // Leaning out under the roof, on the side the pens are.
        sx = X + out[0] + sin(base) * 1.05,
        sz = Z + out[1] + cos(base) * 1.05
      air.frame({ x: sx, y: Y, z: sz, pace: 0 }, yaw, dt, time, true)
      // --------------------------------------------------------- the buckets
      if (k.pick >= 0 && k.pick < foods.length) pick = k.pick
      if (k.hits2) {
        pick = (pick + 1) % foods.length
        w.sound("click")
      }
      // Where it comes down: where they are looking, as far as an arm can.
      const far = clamp(2.2 / Math.tan(max(0.05, -pitch + 0.02)), 3, 27),
        tx = sx + sin(yaw) * far,
        tz = sz + cos(yaw) * far,
        under = list.find((q) => inside(q.p, tx - X, tz - Z, 0.6)),
        wants = under && t - under.fed >= 24 ? under : null
      if (k.hits) {
        if (!over && rest <= 0) {
          rest = 0.34
          w.sound("toss")
          flying.push({
            body: kit.make(foods[pick].bits),
            what: pick,
            t: 0,
            long: 0.45 + sqrt(far) * 0.13,
            high: 1.2 + far * 0.08,
            from: [sx + sin(yaw) * 0.6, sy - 0.2, sz + cos(yaw) * 0.6],
            to: [tx, Y + 0.2, tz],
          })
        }
      }
      for (let i = flying.length - 1; i >= 0; i--) {
        const b = flying[i]
        b.t += dt / b.long
        const q = min(1, b.t),
          [ax, ay, az] = b.from,
          [cx, cy, cz] = b.to
        b.body.at(
          ax + (cx - ax) * q,
          ay + (cy - ay) * q + sin(q * PI) * b.high,
          az + (cz - az) * q,
          b.t * 6,
          b.t * 9,
        )
        if (q >= 1) {
          b.body.show(false)
          flying.splice(i, 1)
          land(b.what, cx, cz)
        }
      }
      bits.draw(dt, Y, (put) => {
        // The ring on the ground, in the color of what's in hand.
        const n = 18,
          ink = wants && wants.what === pick ? 0xffffff : foods[pick].rgb
        for (let i = 0; i < n; i++) {
          const a = (i / n) * PI * 2 + time
          put(tx + sin(a) * 1.3, Y + 0.24, tz + cos(a) * 1.3, 0.16, ink, 1)
        }
        // What each of them would like, over their heads.
        for (const h of list) {
          if (t - h.fed < 24) continue
          const d = hypot(X + h.p.x - sx, Z + h.p.z - sz)
          if (d > 44) continue
          const y = Y + 4.6 + sin(time * 3 + h.p.x) * 0.25,
            r = 0.5
          for (let i = 0; i < 5; i++)
            put(
              X + h.p.x + (i ? sin(i * 1.57 + time) * r : 0),
              y + (i ? 0 : 0.5),
              Z + h.p.z + (i ? cos(i * 1.57 + time) * r : 0),
              i ? 0.34 : 0.5,
              foods[h.what].rgb,
              1,
            )
        }
      })
      aim(
        f,
        sx,
        sy,
        sz,
        sx + sin(yaw) * cos(pitch) * 10,
        sy + sin(pitch) * 10,
        sz + cos(yaw) * cos(pitch) * 10,
      )
      f.big = String(score)
      f.small = over
        ? "End of the line"
        : wants
          ? `${nameOf(wants)}: hungry for ${foods[wants.what].name.toLowerCase()}`
          : under
            ? `${nameOf(under)}: full`
            : w.endless
              ? `${5 - wrong} mistakes left`
              : `Lap ${min(laps, floor(lap) + 1)} of ${laps}`
      f.main = over ? "" : "Throw"
      f.second = over ? "" : "Next"
      f.picks = foods.map((v) => ({ name: v.name, ink: v.ink }))
      f.picked = pick
      f.score = score
      return f
    },
    drop() {
      air.drive(0)
      mine?.drop()
      kit.drop()
    },
  }
}
