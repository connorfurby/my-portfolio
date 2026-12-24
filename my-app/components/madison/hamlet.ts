import {
  grounds,
  LOT,
  paints,
  PATH,
  pieces,
  ROAD,
  street,
  WHEEL,
  WIND,
} from "./burg"
import type { Bit, Figure, Free, Prop } from "./engine"
import { ease, gait, outfit, person, stance, turned } from "./figures"
import { N, open, reached, type Cell, type Town } from "./mayor"
import { ground } from "./ray"
import type { Kit } from "./stage"
import { dressed, mine } from "./wardrobe"

// The town on the raft, drawn: buildings in sixteen batches so that putting up a
// house only redraws its corner, and everything that moves on top of them.
const { sin, cos, max, min, abs, floor, PI, hypot, atan2, random, exp } = Math
const AT: [number, number] = [-1000, -770],
  DECK = 1.6,
  HALF = (N * LOT) / 2,
  // Lots to a side of each batch.
  B = 4
export type Hand = {
  town: Town
  // A piece, or -1 to clear, -2 to look, -10 and down for what's underneath.
  tool: number
  turn: number
  hue: number
  picked: number
  // One finger builds instead of moving the view.
  brush: boolean
  // Colors every lot by how nice it is to be there.
  map: boolean
  walk: boolean
  // Goes up whenever anything has been built.
  edits: number
}
export const middle = (i: number): [number, number] => [
  ((i % N) + 0.5) * LOT - HALF,
  (floor(i / N) + 0.5) * LOT - HALF,
]
const swung = (bits: Bit[], cx: number, cz: number, turn: number): Bit[] => {
  const co = [1, 0, -1, 0][turn],
    si = [0, 1, 0, -1][turn]
  return bits.map(([x, y, z, w, h, d, ink, glow = 0]): Bit => [
    cx + x * co - z * si,
    y,
    cz + x * si + z * co,
    turn % 2 ? d : w,
    h,
    turn % 2 ? w : d,
    ink,
    glow || 0.2,
  ])
}
const sidesOf = (t: Town, i: number, walk: boolean) => {
  const at = (j: number, ok: boolean) => {
    const k = ok ? t.cells[j]?.k : undefined
    return k === ROAD || (walk && k === PATH)
  }
  return (
    (at(i - N, i >= N) ? 1 : 0) |
    (at(i + 1, i % N < N - 1) ? 2 : 0) |
    (at(i + N, i < N * (N - 1)) ? 4 : 0) |
    (at(i - 1, i % N > 0) ? 8 : 0)
  )
}
const dress = (t: Town, i: number): Bit[] => {
  const c = t.cells[i],
    [x, z] = middle(i)
  if (!c) {
    const g = grounds[t.land[i]]
    return t.land[i]
      ? [
          [x, 0, z, LOT, 0.08, LOT, g.ink, t.land[i] === 3 ? 0.3 : 0.12],
          ...(g.bits ?? []).map((b): Bit => [
            b[0] + x,
            b[1],
            b[2] + z,
            b[3],
            b[4],
            b[5],
            b[6],
            b[7] ?? 0.2,
          ]),
        ]
      : []
  }
  if (c.k === ROAD || c.k === PATH)
    return swung(street(sidesOf(t, i, c.k === PATH), c.k === PATH), x, z, 0)
  return swung(pieces[c.k].bits(c.size, paints[c.hue]), x, z, c.turn)
}
const sail: Bit[] = [0, 1, 2].flatMap((i): Bit[] => {
  const a = (i / 3) * PI * 2
  return [1, 2, 3, 4].map((r): Bit => [
    sin(a) * r * 1.2,
    cos(a) * r * 1.2 - 0.6,
    0,
    0.7 - r * 0.09,
    1.3,
    0.18,
    0xfff1e2,
    0.3,
  ])
})
const big: Bit[] = Array.from({ length: 12 }, (_, i): Bit[] => {
  const a = (i / 12) * PI * 2,
    c = [0xc5203a, 0xffd04a, 0x4a8ad8, 0x54b86a][i % 4]
  return [
    [sin(a) * 6.2, cos(a) * 6.2 - 0.4, 0, 1.5, 0.8, 0.5, 0xfff1e2, 0.5],
    [sin(a) * 6.2, cos(a) * 6.2 - 1.6, 0, 1.4, 1.2, 1.4, c, 0.4],
    ...[1.6, 3.2, 4.8].map((r): Bit => [
      sin(a) * r,
      cos(a) * r - 0.2,
      0,
      0.3,
      0.4,
      0.3,
      0xfff1e2,
      0.3,
    ]),
  ]
}).flat()
const car = (ink: number, bus = false): Bit[] =>
  bus
    ? [
        [0, 0.4, 0, 2, 2.3, 6.2, 0xfff1e2, 0.2],
        [0, 0.4, 0, 2.06, 0.6, 6.26, 0xc5203a, 0.2],
        [0, 1.5, 0, 2.06, 0.8, 5.6, 0x2c2a4e, 0.4],
        ...[-2, 2].map((z): Bit => [0, 0, z, 2.1, 0.8, 0.8, 0x1a1433]),
        [0, 0.7, 3.12, 1.6, 0.3, 0.06, 0xfff0be, 1],
      ]
    : [
        [0, 0.35, 0, 1.7, 0.75, 3.7, ink, 0.2],
        [0, 1.05, -0.2, 1.5, 0.65, 1.9, 0x2c2a4e, 0.35],
        [0, 1.6, -0.2, 1.5, 0.14, 1.8, ink, 0.2],
        ...[-1.1, 1.1].map((z): Bit => [0, 0, z, 1.8, 0.7, 0.7, 0x1a1433]),
        [0, 0.6, 1.86, 1.4, 0.22, 0.06, 0xfff0be, 1],
        [0, 0.6, -1.86, 1.4, 0.2, 0.06, 0xff4a4a, 1],
      ]
type Rider = {
  from: number
  to: number
  q: number
  v: number
  yaw: number
  side: number
  x: number
  z: number
}
export function hamlet(
  kit: Kit,
  hand: () => Hand,
  tap: (i: number, more: boolean) => void,
) {
  const { engine } = kit,
    frame: Prop[] = [],
    ring = (ink: number) =>
      engine.make([
        [-LOT / 2, 0, 0, 0.35, 0.3, LOT, ink, 1],
        [LOT / 2, 0, 0, 0.35, 0.3, LOT, ink, 1],
        [0, 0, -LOT / 2, LOT, 0.3, 0.35, ink, 1],
        [0, 0, LOT / 2, LOT, 0.3, 0.35, ink, 1],
      ]),
    cursor = ring(0xffd04a),
    bad = ring(0xff5a4a),
    chosen = ring(0x7addd6),
    puffs = engine.swarm(120),
    batches = Array.from({ length: (N / B) ** 2 }, () => ({
      key: "",
      prop: null as Prop | null,
    })),
    sails: Prop[] = [],
    wheels: Prop[] = [],
    cars: { r: Rider; p: Prop }[] = [],
    folk: { r: Rider; f: Figure; beat: number }[] = [],
    // Going up: what has just been built rises out of the deck.
    rising = new Map<number, { t: number; prop: Prop }>(),
    dust: number[][] = []
  let wide = 0,
    was: (Cell | null)[] = [],
    edits = -1,
    yaw = 0.62,
    want = 0.62,
    far = 150,
    x = 0,
    z = 0,
    view: Free = { eye: [0, 0, 0], look: [0, 0, 0], fov: 40, room: false },
    over = -1,
    ghost: { key: string; prop: Prop } | null = null,
    heat: { key: string; prop: Prop } | null = null,
    painting = -1,
    first = true,
    // On foot.
    me: Figure | null = null,
    walls: Bit[][] = []
  const feet = {
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    yaw: 0,
    look: 0,
    tilt: 0.24,
    beat: 0,
    pace: 0,
  }
  const raft = (t: Town) => {
    frame.splice(0).forEach((p) => p.drop())
    const w = t.wide * LOT,
      h = w / 2
    const p = engine.make([
      [0, -2.4, 0, w + 5, 4, w + 5, 0x6a4a5c],
      [0, DECK - 0.35, 0, w + 6, 0.36, w + 6, 0xb58a6e],
      [0, DECK - 0.02, 0, w, 0.05, w, 0x37604c],
      ...[-1, 1].flatMap((a) =>
        [-1, 1].flatMap((b): Bit[] => [
          [a * (h + 1.6), DECK, b * (h + 1.6), 0.6, 4.4, 0.6, 0x3a2f45],
          [a * (h + 1.6), DECK + 4.3, b * (h + 1.6), 1.1, 1, 1.1, 0xfff0be, 1],
        ]),
      ),
      // A dock on the near side, and somebody's boat.
      [h + 9, DECK - 0.5, 0, 13, 0.4, 4, 0xb58a6e],
      ...[4, 9, 14].flatMap((d) =>
        [-1.8, 1.8].map((s): Bit => [h + d, -2, s, 0.5, 4.6, 0.5, 0x6a4a5c]),
      ),
      [h + 11, 0, 5.4, 6, 1.1, 2.6, 0xc5203a, 0.2],
      [h + 11, 0.9, 5.4, 5.2, 0.4, 2, 0xfff1e2, 0.2],
    ])
    p.at(AT[0], 0, AT[1])
    frame.push(p)
    // Lines between the lots, faint enough to forget.
    const grid = engine.make(
      Array.from({ length: t.wide + 1 }, (_, i): Bit[] => [
        [i * LOT - h, DECK + 0.03, 0, 0.12, 0.02, w, 0x4a7a60, 0.15],
        [0, DECK + 0.03, i * LOT - h, w, 0.02, 0.12, 0x4a7a60, 0.15],
      ]).flat(),
    )
    grid.at(AT[0], 0, AT[1])
    frame.push(grid)
  }
  const lot = (u: number, v: number) => {
    const p = ground(engine, view, u, v, DECK)
    if (!p) return -1
    const i = floor((p[0] - AT[0] + HALF) / LOT),
      j = floor((p[1] - AT[1] + HALF) / LOT)
    if (i < 0 || j < 0 || i >= N || j >= N) return -1
    return open(hand().town, j * N + i) ? j * N + i : -1
  }
  const move = (e: PointerEvent) => {
      const h = hand(),
        on = !h.walk && !!(e.target as HTMLElement).closest?.("[data-view]")
      over =
        on && e.pointerType === "mouse"
          ? lot(e.clientX / innerWidth, e.clientY / innerHeight)
          : -1
      if (painting < 0 || !h.brush || h.walk || !on) return
      const i = lot(e.clientX / innerWidth, e.clientY / innerHeight)
      if (i >= 0 && i !== painting) {
        painting = i
        tap(i, true)
      }
    },
    press = (e: PointerEvent) => {
      const h = hand()
      if (
        !h.brush ||
        h.walk ||
        !e.isPrimary ||
        !(e.target as HTMLElement).closest?.("[data-view]")
      )
        return
      const i = lot(e.clientX / innerWidth, e.clientY / innerHeight)
      painting = i
      if (i >= 0) tap(i, true)
    },
    lift = () => (painting = -1)
  addEventListener("pointermove", move)
  addEventListener("pointerdown", press)
  addEventListener("pointerup", lift)
  addEventListener("pointercancel", lift)
  // --------------------------------------------------------------- rebuilding
  const redraw = (t: Town) => {
    if (t.wide !== wide) {
      wide = t.wide
      raft(t)
    }
    t.cells.forEach((c, i) => {
      const old = was[i]
      if (
        !first &&
        c &&
        (!old || old.k !== c.k || old.size !== c.size) &&
        rising.size < 8
      ) {
        rising.get(i)?.prop.drop()
        const [u, v] = middle(i)
        rising.set(i, {
          t: 0,
          prop: engine.make(
            dress(t, i).map((b): Bit => [
              b[0] - u,
              b[1],
              b[2] - v,
              b[3],
              b[4],
              b[5],
              b[6],
              b[7],
            ]),
          ),
        })
        for (let n = 0; n < 9; n++)
          dust.push([
            u + (random() - 0.5) * LOT,
            0.3,
            v + (random() - 0.5) * LOT,
            (random() - 0.5) * 5,
            2 + random() * 3,
            (random() - 0.5) * 5,
            0.8,
            0xd8c8b8,
          ])
      }
    })
    was = t.cells.slice()
    first = false
    paint(t)
    const at = (k: number) => t.cells.flatMap((c, i) => (c?.k === k ? [i] : []))
    ;[
      [sails, at(WIND), sail],
      [wheels, at(WHEEL), big],
    ].forEach(([list, where, bits]) => {
      const l = list as Prop[]
      while (l.length > (where as number[]).length) l.pop()!.drop()
      while (l.length < (where as number[]).length)
        l.push(engine.make(bits as Bit[]))
    })
    walls = []
  }
  const paint = (t: Town) => {
    batches.forEach((b, n) => {
      const list: number[] = []
      for (let j = 0; j < B; j++)
        for (let i = 0; i < B; i++)
          list.push((floor(n / (N / B)) * B + j) * N + (n % (N / B)) * B + i)
      const key = list
        .map((i) => {
          const c = t.cells[i]
          if (rising.has(i)) return "^"
          return c
            ? `${c.k}.${c.turn}.${c.size}.${c.hue}.${c.k === ROAD || c.k === PATH ? sidesOf(t, i, c.k === PATH) : ""}`
            : t.land[i]
        })
        .join()
      if (key === b.key) return
      b.key = key
      b.prop?.drop()
      const bits = list.flatMap((i) => (rising.has(i) ? [] : dress(t, i)))
      b.prop = bits.length ? engine.make(bits) : null
      b.prop?.at(AT[0], DECK, AT[1])
    })
  }
  // ------------------------------------------------------------------- traffic
  const ways = (t: Town, i: number, walk: boolean) => {
    const s = sidesOf(t, i, walk),
      out: number[] = []
    if (s & 1) out.push(i - N)
    if (s & 2) out.push(i + 1)
    if (s & 4) out.push(i + N)
    if (s & 8) out.push(i - 1)
    return out
  }
  const ride = (
    t: Town,
    r: Rider,
    dt: number,
    walk: boolean,
    others: Rider[],
  ) => {
    const good = (i: number) => {
      const k = t.cells[i]?.k
      return k === ROAD || (walk && k === PATH)
    }
    if (r.from < 0 || !good(r.from) || !good(r.to)) {
      const all = t.cells.flatMap((c, i) => (good(i) && c ? [i] : []))
      if (!all.length) return false
      r.from = all[floor(random() * all.length)]
      const w = ways(t, r.from, walk)
      if (!w.length) return false
      r.to = w[floor(random() * w.length)]
      r.q = random()
    }
    const [ax, az] = middle(r.from),
      [bx, bz] = middle(r.to),
      a = atan2(bx - ax, bz - az),
      // Whoever is just ahead on the same bit of street.
      held =
        !walk &&
        others.some(
          (o) =>
            o !== r &&
            o.to === r.to &&
            o.from === r.from &&
            o.q > r.q &&
            o.q - r.q < 0.55,
        )
    r.q += ((held ? 0.4 : 1) * r.v * dt) / LOT
    r.yaw = turned(r.yaw, a, 1 - exp(-dt * (walk ? 6 : 7)))
    const ox = -cos(r.yaw) * r.side,
      oz = sin(r.yaw) * r.side
    r.x = ax + (bx - ax) * r.q + ox
    r.z = az + (bz - az) * r.q + oz
    if (r.q >= 1) {
      const w = ways(t, r.to, walk),
        on = w.filter((j) => j !== r.from),
        next = on.length ? on[floor(random() * on.length)] : r.from
      r.from = r.to
      r.to = next
      r.q = 0
      // Back the way they came means over to the other side.
      if (!on.length) r.yaw += PI
    }
    return true
  }
  const rider = (v: number, side: number): Rider => ({
    from: -1,
    to: -1,
    q: 0,
    v,
    yaw: 0,
    side,
    x: 0,
    z: 0,
  })
  // -------------------------------------------------------------------- on foot
  const wallsBy = (t: Town, i: number) =>
    (walls[i] ??= dress(t, i).filter((b) => b[1] < 1.3 && b[1] + b[4] > 0.7))
  const free = (t: Town, u: number, v: number, y: number) => {
    const h = (t.wide * LOT) / 2 - 0.4
    if (abs(u) > h || abs(v) > h) return false
    const ci = floor((u + HALF) / LOT),
      cj = floor((v + HALF) / LOT)
    for (let j = max(0, cj - 1); j <= min(N - 1, cj + 1); j++)
      for (let i = max(0, ci - 1); i <= min(N - 1, ci + 1); i++)
        for (const b of wallsBy(t, j * N + i))
          if (
            abs(u - b[0]) < b[3] / 2 + 0.34 &&
            abs(v - b[2]) < b[5] / 2 + 0.34 &&
            b[1] + b[4] > y + 0.45 &&
            b[1] < y + 1.8
          )
            return false
    return true
  }
  const step = (t: Town, u: number, v: number, y: number) => {
    let top = 0.12
    const ci = floor((u + HALF) / LOT),
      cj = floor((v + HALF) / LOT)
    if (ci < 0 || cj < 0 || ci >= N || cj >= N) return 0
    for (const b of dressAt(t, cj * N + ci))
      if (
        abs(u - b[0]) < b[3] / 2 &&
        abs(v - b[2]) < b[5] / 2 &&
        b[1] + b[4] <= y + 0.5
      )
        top = max(top, b[1] + b[4])
    return top
  }
  const flat: Bit[][] = []
  let flatKey = -1
  const dressAt = (t: Town, i: number) => {
    if (flatKey !== edits) {
      flat.length = 0
      flatKey = edits
    }
    return (flat[i] ??= dress(t, i).filter((b) => b[1] < 6))
  }
  let spin = 0
  return {
    turn: (by: number) => void (want += by),
    near: () => ({ x, z }),
    // Down on the street, or back up.
    land(t: Town) {
      const all = t.cells.flatMap((c, i) =>
          c && (c.k === ROAD || c.k === PATH) ? [i] : [],
        ),
        i = all.sort(
          (a, b) =>
            hypot(middle(a)[0] - x, middle(a)[1] - z) -
            hypot(middle(b)[0] - x, middle(b)[1] - z),
        )[0]
      ;[feet.x, feet.z] = i === undefined ? [0, 0] : middle(i)
      feet.y = feet.vy = feet.pace = 0
      feet.look = feet.yaw = yaw + PI
      me ??= engine.figure(dressed(mine()))
    },
    tap(u: number, v: number) {
      const h = hand()
      if (h.walk || h.brush) return
      const i = lot(u, v)
      if (i >= 0) tap(i, false)
    },
    jump() {
      if (feet.y < 0.5 || feet.vy === 0) feet.vy = feet.vy === 0 ? 6.6 : feet.vy
    },
    frame(dt: number, time: number) {
      const h = hand(),
        t = h.town
      if (h.edits !== edits) {
        edits = h.edits
        redraw(t)
      }
      let settled = false
      rising.forEach((r, i) => {
        r.t += dt * 2.6
        const q = min(1, r.t),
          s = q < 1 ? 1 - (1 - q) ** 3 * cos(q * 5) : 1,
          [u, v] = middle(i)
        r.prop.at(
          AT[0] + u,
          DECK - (1 - q) * 3,
          AT[1] + v,
          0,
          0,
          0,
          max(0.05, s),
        )
        if (q >= 1) {
          r.prop.drop()
          rising.delete(i)
          settled = true
        }
      })
      if (settled) paint(t)
      // ------------------------------------------------------------- the view
      const d = kit.drag(),
        s = kit.steer()
      if (h.walk && me) {
        feet.look -= d.x * 0.0055
        feet.tilt = max(-0.2, min(1.1, feet.tilt + d.y * 0.004))
        const push = min(1, hypot(s.x, s.y))
        if (push > 0.1) {
          const a = feet.look - atan2(s.x, s.y),
            v =
              (kit.held.has("shift") || hypot(kit.stick.x, kit.stick.y) > 0.92
                ? 9.5
                : 5) * push
          feet.pace += (v - feet.pace) * ease(10, dt)
          feet.yaw = turned(feet.yaw, a, ease(14, dt))
          if (!kit.locked()) feet.look -= s.x * dt * 1.1
        } else feet.pace *= exp(-dt * 12)
        const go = feet.pace * dt,
          u = feet.x + sin(feet.yaw) * go,
          v = feet.z + cos(feet.yaw) * go
        if (free(t, u, v, feet.y)) {
          feet.x = u
          feet.z = v
        } else if (free(t, u, feet.z, feet.y)) feet.x = u
        else if (free(t, feet.x, v, feet.y)) feet.z = v
        const low = step(t, feet.x, feet.z, feet.y)
        feet.vy -= 19 * dt
        feet.y += feet.vy * dt
        if (feet.y <= low) {
          feet.y += (low - feet.y) * min(1, dt * 18)
          if (low - feet.y < 0.03) feet.y = low
          feet.vy = 0
        }
        feet.beat += feet.pace * dt * 1.75
        const g = gait(feet.beat, feet.pace / 5),
          air = feet.y > low + 0.2
        me.show(true)
        me.pose({
          x: AT[0] + feet.x,
          y: DECK + feet.y + g.bob * 0.8,
          z: AT[1] + feet.z,
          yaw: feet.yaw,
          pitch: g.lean,
          size: 0.76,
          floor: DECK + low,
          ...stance(
            { beat: feet.beat, pace: feet.pace / 5, air: air ? 1 : 0 },
            time,
          ),
        })
        // Back off as far as there is room to.
        let back = 0.6
        for (; back < 6.4; back += 0.3) {
          const cx = feet.x - sin(feet.look) * back,
            cz = feet.z - cos(feet.look) * back
          if (
            !free(t, cx, cz, feet.y + 0.9) &&
            abs(cx) < HALF &&
            abs(cz) < HALF
          )
            break
        }
        const c = cos(feet.tilt) * back
        view = {
          eye: [
            AT[0] + feet.x - sin(feet.look) * c,
            DECK + feet.y + 2 + sin(feet.tilt) * back,
            AT[1] + feet.z - cos(feet.look) * c,
          ],
          look: [
            AT[0] + feet.x + sin(feet.look) * 3,
            DECK + feet.y + 1.7,
            AT[1] + feet.z + cos(feet.look) * 3,
          ],
          fov: 52,
          room: false,
        }
      } else {
        me?.show(false)
        const k = h.brush && painting >= 0 ? 0 : 1,
          pull = (far * 0.86) / innerHeight
        want -=
          (Number(kit.held.has("q")) - Number(kit.held.has("e"))) * dt * 1.6
        yaw += (want - yaw) * ease(8, dt)
        far = max(26, min(300, far * exp(-kit.zoom() * 0.9)))
        // The picture sticks to whatever was grabbed.
        const mx = -d.x * pull * k + s.x * dt * far * 0.55,
          mz = -d.y * pull * 1.35 * k - s.y * dt * far * 0.55,
          lim = (t.wide * LOT) / 2
        x = max(-lim, min(lim, x + cos(yaw) * mx + sin(yaw) * mz))
        z = max(-lim, min(lim, z - sin(yaw) * mx + cos(yaw) * mz))
        // Lower down when it's close, so the streets look like streets.
        const lean = 0.42 + min(1, max(0, (far - 26) / 150)) * 0.42,
          reach = far * (innerWidth < innerHeight ? 1.25 : 1)
        view = {
          eye: [
            AT[0] + x + sin(yaw) * cos(lean) * reach,
            DECK + sin(lean) * reach,
            AT[1] + z + cos(yaw) * cos(lean) * reach,
          ],
          look: [AT[0] + x, DECK - reach * 0.08, AT[1] + z],
          fov: 40,
          room: false,
        }
      }
      kit.view(view)
      // -------------------------------------------------------------- pointers
      const show = (p: Prop, i: number) => {
        p.show(i >= 0 && !h.walk)
        if (i < 0) return
        const [u, v] = middle(i)
        p.at(AT[0] + u, DECK + 0.2 + sin(time * 5) * 0.1, AT[1] + v)
      }
      const p = h.tool >= 0 ? pieces[h.tool] : null,
        fine = over >= 0 && (!p || !t.cells[over])
      show(cursor, fine ? over : -1)
      show(bad, over >= 0 && !fine ? over : -1)
      show(chosen, h.picked)
      const key =
        p && over >= 0 && !t.cells[over] && !h.walk
          ? `${h.tool}.${h.turn}.${h.hue}`
          : ""
      if (ghost && ghost.key !== key) {
        ghost.prop.drop()
        ghost = null
      }
      if (key && !ghost) {
        const c: Cell = { k: h.tool, turn: h.turn, size: 1, hue: h.hue },
          i = N * 8 + 8,
          [u, v] = middle(i),
          only = { ...t, cells: Array(N * N).fill(null) as (Cell | null)[] }
        only.cells[i] = c
        ghost = {
          key,
          prop: engine.make(
            dress(only, i).map((b): Bit => [
              b[0] - u,
              b[1],
              b[2] - v,
              b[3],
              b[4],
              b[5],
              b[6],
              0.7,
            ]),
          ),
        }
      }
      if (ghost && over >= 0) {
        const [u, v] = middle(over)
        ghost.prop.at(
          AT[0] + u,
          DECK + 0.5 + sin(time * 4) * 0.2,
          AT[1] + v,
          0,
          0,
          0,
          0.96,
        )
      }
      // How nice it is, lot by lot: red, through yellow, to green.
      const hot = h.map ? `${t.week}.${edits}` : ""
      if (heat && heat.key !== hot) {
        heat.prop.drop()
        heat = null
      }
      if (hot && !heat) {
        heat = {
          key: hot,
          prop: engine.make(
            Array.from({ length: N * N }, (_, i): Bit[] => {
              if (!open(t, i)) return []
              const q = min(1, max(0, (t.nice[i] - 0.2) / 0.7)),
                [u, v] = middle(i),
                r = floor(min(1, 2 - q * 2) * 230),
                g = floor(min(1, q * 2) * 200)
              return [
                [
                  u,
                  0.4,
                  v,
                  LOT - 2.4,
                  0.3,
                  LOT - 2.4,
                  (r << 16) | (g << 8) | 60,
                  0.8,
                ],
              ]
            }).flat(),
          ),
        }
        heat.prop.at(AT[0], DECK, AT[1])
      }
      // -------------------------------------------------------- what moves about
      spin += dt
      const at = (k: number) =>
        t.cells.flatMap((c, i) => (c?.k === k ? [i] : []))
      at(WIND).forEach((i, n) => {
        const [u, v] = middle(i),
          turn = t.cells[i]!.turn,
          a = [0, -PI / 2, PI, PI / 2][turn]
        sails[n]?.at(
          AT[0] + u + sin(a) * 1.4,
          DECK + 14.2,
          AT[1] + v + cos(a) * 1.4,
          a,
          0,
          spin * 1.4 + n,
        )
      })
      at(WHEEL).forEach((i, n) => {
        const [u, v] = middle(i)
        wheels[n]?.at(
          AT[0] + u,
          DECK + 7.6,
          AT[1] + v,
          [0, -PI / 2, PI, PI / 2][t.cells[i]!.turn],
          0,
          spin * 0.25,
          0.8,
        )
      })
      const lanes = t.cells.reduce((n, c) => n + (c?.k === ROAD ? 1 : 0), 0),
        many =
          lanes > 1
            ? min(
                18,
                floor(lanes / 3) + 1,
                2 + floor(t.pop / 18) + (t.free ? 8 : 0),
              )
            : 0,
        bus = t.cells.some((c) => c && pieces[c.k].serves === "bus")
      while (cars.length < many) {
        const n = cars.length
        cars.push({
          r: rider(6 + random() * 3, 1.9),
          p: engine.make(
            car(
              [0xc5203a, 0x4a8ad8, 0xffc53a, 0xf4ece0, 0x54b86a, 0x5a5ab0][
                n % 6
              ],
              n === 3 && bus,
            ),
          ),
        })
      }
      while (cars.length > many) cars.pop()!.p.drop()
      const riders = cars.map((c) => c.r)
      cars.forEach(({ r, p }) => {
        const on = ride(t, r, dt, false, riders)
        p.at(AT[0] + r.x, on ? DECK + 0.14 : -90, AT[1] + r.z, r.yaw)
      })
      const crowd = lanes ? min(12, floor(t.pop / 9) + (t.free ? 8 : 0)) : 0
      while (folk.length < crowd)
        folk.push({
          r: rider(2 + random() * 1.1, 4.7),
          f: engine.figure(person(outfit(folk.length * 7 + 5))),
          beat: random() * 6,
        })
      while (folk.length > crowd) folk.pop()!.f.drop()
      folk.forEach((w, n) => {
        const on = ride(t, w.r, dt, true, [])
        w.beat += w.r.v * dt * 1.9
        w.f.pose({
          x: AT[0] + w.r.x,
          y: on ? DECK + 0.26 : -90,
          z: AT[1] + w.r.z,
          yaw: w.r.yaw,
          size: 0.74,
          floor: DECK + 0.26,
          ...stance({ beat: w.beat, pace: 0.9 }, time + n),
        })
      })
      // Chimneys, and dust off the building sites.
      let n = 0
      t.cells.forEach((c, i) => {
        if (!c || n > 80) return
        const id = pieces[c.k].id
        if (id !== "plant" && id !== "brewery" && id !== "camp") return
        const [u, v] = middle(i),
          co = [1, 0, -1, 0][c.turn],
          si = [0, 1, 0, -1][c.turn],
          [px, py, pz] =
            id === "plant"
              ? [3, 13.4, -2.6]
              : id === "camp"
                ? [0, 2, 0]
                : [-3.4, 9 + c.size * 2, -2]
        for (let j = 0; j < 5; j++) {
          const q = (time * 0.24 + j / 5 + i * 0.13) % 1
          puffs.set(
            n++,
            AT[0] + u + px * co - pz * si + sin(q * 5 + i) * q * 1.5 + q * 2.4,
            DECK + py + q * 7,
            AT[1] + v + px * si + pz * co,
            (0.4 + q * 1.3) * min(1, (1 - q) * 3),
            0xe8e0f0,
            0.3,
          )
        }
      })
      for (let j = dust.length - 1; j >= 0; j--) {
        const b = dust[j]
        b[6] -= dt * 1.4
        if (b[6] <= 0) {
          dust.splice(j, 1)
          continue
        }
        b[4] -= 9 * dt
        b[0] += b[3] * dt
        b[1] = max(0.1, b[1] + b[4] * dt)
        b[2] += b[5] * dt
        if (n < 119)
          puffs.set(
            n++,
            AT[0] + b[0],
            DECK + b[1],
            AT[1] + b[2],
            b[6] * 0.7,
            b[7],
            0.4,
          )
      }
      puffs.draw(n)
    },
    // Somewhere people are cross about, for a flag over it.
    lonely: (t: Town) =>
      t.cells.findIndex((c, i) => !!c && !!pieces[c.k].beds && !reached(t, i)),
    stop() {
      removeEventListener("pointermove", move)
      removeEventListener("pointerdown", press)
      removeEventListener("pointerup", lift)
      removeEventListener("pointercancel", lift)
      ;[...frame, ...sails, ...wheels, cursor, bad, chosen].forEach((p) =>
        p.drop(),
      )
      batches.forEach((b) => b.prop?.drop())
      rising.forEach((r) => r.prop.drop())
      cars.forEach((c) => c.p.drop())
      folk.forEach((w) => w.f.drop())
      ghost?.prop.drop()
      heat?.prop.drop()
      me?.drop()
      puffs.drop()
    },
  }
}
export type Hamlet = ReturnType<typeof hamlet>
