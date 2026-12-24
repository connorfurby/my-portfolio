// A building in a few lines: an outline, how tall, how many floors, what the
// walls are made of and what shape the windows are. Each wall is one painted
// quad, so a whole hall costs less than one window used to. What stands proud
// of the wall, like piers, cornices, porches and steps, is still built.
import { ShapeUtils, Vector2 } from "three"
import type { Kit } from "./avenue"
import { areaOf, inset, SPAN } from "./blocks"
import { PANE, STOREY } from "./panes"
export type V = [number, number, number]
export type P2 = [number, number]
export type Face = (
  pts: V[],
  rgb: number,
  kind: number,
  glow: number,
  coords: number[],
  seed: number,
) => void
export type Cap = (plan: P2[], y: number, rgb: number) => void
const { hypot, min, max, round, atan2, floor } = Math

// What a wall is made of and how it opens. The shader pulls the two apart
// again, so the order matters. See WEAVE in engine.ts.
const STUFF = ["brick", "stone", "panel", "concrete"] as const,
  HOLES = [
    // Narrow and floor to floor, between fins.
    "slot",
    // One band of glass from end to end.
    "ribbon",
    // A tall sash.
    "tall",
    // Wider than it is high.
    "wide",
    // Nothing but glass in a thin frame.
    "full",
    "small",
    "blank",
    // A sash that nearly fills its bay, with its panel below.
    "big",
  ] as const
export type Stuff = (typeof STUFF)[number]
export type Hole = (typeof HOLES)[number]
const FIRST = 12
export const weave = (stuff: Stuff, hole: Hole) =>
  FIRST + STUFF.indexOf(stuff) * HOLES.length + HOLES.indexOf(hole)

export type Look = {
  // Wall color, what it is made of, and the windows in it.
  c: number
  of?: Stuff
  win?: Hole
  // Metres to a window.
  bay?: number
}
export type Part = Look & {
  // The outline, or x0, x1, z0, z1.
  at: P2[] | [number, number, number, number]
  // Where it starts and stops, in metres over the building's own ground.
  // Without a start it goes down into the earth.
  from?: number
  to: number
  // Rows of windows. Worked out from the height when left out.
  floors?: number
  // A different first storey: how high it goes and its own look.
  foot?: Partial<Look> & { to: number; floors?: number }
  // Walls that differ, by which way they face or by number.
  but?: Partial<Record<"n" | "e" | "s" | "w" | number, Partial<Look>>>
  // A cornice: height, how far out, color.
  crown?: [tall: number, out: number, color: number]
  // String courses: height above the ground, thickness, how far out, color.
  bands?: [y: number, tall: number, out: number, color: number][]
  // Piers up the wall: metres apart, width, how far out, color, foot, head.
  piers?: [
    every: number,
    wide: number,
    out: number,
    color: number,
    from?: number,
    to?: number,
  ]
  // The top: a flat deck unless it rises.
  deck?: number | null
  roof?: { up: number; c: number; in?: number; over?: number; gable?: boolean }
  // Fans and housings, by how many.
  plant?: number
}
export type Door = {
  // Roughly where. It moves to the nearest wall.
  at: P2
  n?: number
  tall?: number
  c?: number
  // A plain canopy, a stone surround, an arch, or columns under a pediment.
  as?: "canopy" | "stone" | "arch" | "portico"
  trim?: number
  // The floor inside over the building's ground, with steps up to it.
  up?: number
}
export type Sign = {
  text: string
  at: P2
  y: number
  px?: number
  c?: number
  lit?: boolean
}
export type Edifice = {
  name: string
  // Where its ground is measured. The middle of the first outline otherwise.
  on?: P2
  lift?: number
  parts: Part[]
  // Round roofs: x, z, how high it sits, radius, color.
  domes?: [x: number, z: number, y: number, r: number, c: number][]
  doors?: Door[]
  signs?: Sign[]
}

const tone = (c: number, f: number) =>
  (min(255, ((c >> 16) & 255) * f) << 16) |
  (min(255, ((c >> 8) & 255) * f) << 8) |
  min(255, (c & 255) * f)

export const covers = (at: Part["at"], x: number, z: number) => {
  if (typeof at[0] === "number") {
    const [a, b, c, d] = at as number[]
    return x > a && x < b && z > c && z < d
  }
  return within(at as P2[], x, z)
}
const within = (p: P2[], x: number, z: number) => {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}

export function builder(k: Kit, face: Face, cap: Cap) {
  const { PLAIN, WINDOWS, LIGHT, LIFT, quad, height } = k
  const ground = (x: number, z: number) => height(x, z) / LIFT
  // Its own dice, so nothing else in the city moves when a hall changes.
  let s = 1
  const dice = () => (s = (s * 16807) % 2147483647) / 2147483647
  const wound = (at: Part["at"]): P2[] => {
    const p: P2[] =
      typeof at[0] === "number"
        ? ((([a, b, c, d]) => [
            [a, c],
            [b, c],
            [b, d],
            [a, d],
          ])(at as number[]) as P2[])
        : (at as P2[])
    return areaOf(p) < 0 ? [...p].reverse() : p
  }
  // One wall, corner to corner, with the outside on the left. `deep` metres of
  // it are under the first floor and get no windows.
  function wall(
    [ax, az]: P2,
    [bx, bz]: P2,
    y0: number,
    y1: number,
    look: Look,
    floors: number,
    deep = 0,
    out = 0,
    seed = 0.3,
  ) {
    const l = hypot(bx - ax, bz - az)
    if (l < 0.05 || y1 - y0 < 0.05) return
    const nx = ((bz - az) / l) * out,
      nz = (-(bx - ax) / l) * out,
      hole = l < 1.7 ? "blank" : (look.win ?? "tall"),
      u = weave(look.of ?? "brick", hole) * SPAN,
      w = max(1, round(l / (look.bay ?? PANE))) * PANE,
      rise = (floors * STOREY) / (y1 - y0 - deep),
      foot = -deep * rise,
      h = floors * STOREY
    face(
      [
        [bx + nx, y0 * LIFT, bz + nz],
        [ax + nx, y0 * LIFT, az + nz],
        [ax + nx, y1 * LIFT, az + nz],
        [bx + nx, y1 * LIFT, bz + nz],
      ],
      look.c,
      WINDOWS,
      0,
      [u + w, foot, u, foot, u, h, u + w, h],
      seed,
    )
  }
  // From here on x runs along the wall and -z comes out of it.
  const along = ([ax, az]: P2, [bx, bz]: P2) => {
    k.place(ax, az, atan2(bz - az, bx - ax), 0)
    return hypot(bx - ax, bz - az)
  }
  // A block with no back, standing on a wall.
  const proud = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    out: number,
    rgb: number,
    top = true,
    under = false,
    kind = PLAIN,
    glow = 0.06,
  ) => {
    quad(
      [x1, y0, -out],
      [x0, y0, -out],
      [x0, y1, -out],
      [x1, y1, -out],
      rgb,
      kind,
      glow,
    )
    quad([x0, y0, -out], [x0, y0, 0], [x0, y1, 0], [x0, y1, -out], rgb)
    quad([x1, y0, 0], [x1, y0, -out], [x1, y1, -out], [x1, y1, 0], rgb)
    if (top) quad([x0, y1, 0], [x1, y1, 0], [x1, y1, -out], [x0, y1, -out], rgb)
    if (under)
      quad(
        [x0, y0, -out],
        [x1, y0, -out],
        [x1, y0, 0],
        [x0, y0, 0],
        tone(rgb, 0.7),
      )
  }
  // A band all the way round, with a top to it and a shadow under it.
  function band(p: P2[], y: number, tall: number, out: number, rgb: number) {
    const g = out ? (inset(p, -out) ?? p) : p,
      n = p.length
    for (let i = 0; i < n; i++) {
      const [ax, az] = g[i],
        [bx, bz] = g[(i + 1) % n],
        [cx, cz] = p[i],
        [dx, dz] = p[(i + 1) % n]
      quad(
        [bx, y, bz],
        [ax, y, az],
        [ax, y + tall, az],
        [bx, y + tall, bz],
        rgb,
        PLAIN,
        0.06,
      )
      if (!out) continue
      quad(
        [bx, y + tall, bz],
        [ax, y + tall, az],
        [cx, y + tall, cz],
        [dx, y + tall, dz],
        rgb,
      )
      quad([ax, y, az], [bx, y, bz], [dx, y, dz], [cx, y, cz], tone(rgb, 0.6))
    }
  }
  // Which way a wall looks.
  const facing = ([ax, az]: P2, [bx, bz]: P2) => {
    const nx = bz - az,
      nz = -(bx - ax)
    return Math.abs(nx) > Math.abs(nz)
      ? nx > 0
        ? "e"
        : "w"
      : nz > 0
        ? "s"
        : "n"
  }
  function part(o: Part, g: number) {
    const p = wound(o.at),
      n = p.length,
      low = min(...p.map(([x, z]) => ground(x, z))) - 1,
      deep = o.from === undefined ? max(0.2, g - low) : 0,
      y0 = g + (o.from ?? 0) - deep,
      top = g + o.to,
      foot = o.foot ? g + o.foot.to : 0,
      seed = 0.05 + dice() * 0.9
    p.forEach((a, i) => {
      const b = p[(i + 1) % n],
        look: Look = { ...o, ...o.but?.[facing(a, b)], ...o.but?.[i] },
        from = o.foot ? foot : y0,
        d = o.foot ? 0 : deep,
        rows = o.floors ?? max(1, round((top - from - d) / 3.9))
      if (o.foot)
        wall(
          a,
          b,
          y0,
          foot,
          { ...look, ...o.foot },
          o.foot.floors ?? 1,
          deep,
          0,
          seed,
        )
      wall(a, b, from, top, look, rows, d, 0, seed)
      if (o.piers) {
        const [every, wide, out, c, f, t] = o.piers,
          l = along(a, b)
        if (l > every * 0.8) {
          const m = max(1, round(l / every))
          for (let j = 0; j <= m; j++) {
            const u = min(l - wide / 2, max(wide / 2, (l * j) / m))
            proud(
              u - wide / 2,
              u + wide / 2,
              f === undefined ? y0 : g + f,
              t === undefined ? top : g + t,
              out,
              c,
              true,
              f !== undefined && f > 0,
            )
          }
        }
        k.reset()
      }
    })
    for (const [y, tall, out, c] of o.bands ?? []) band(p, g + y, tall, out, c)
    if (o.from) {
      // The underside of whatever hangs over.
      const c = tone(o.c, 0.7)
      for (const [a, b, d] of ShapeUtils.triangulateShape(
        p.map(([x, z]) => new Vector2(x, z)),
        [],
      ))
        quad(
          [p[d][0], y0, p[d][1]],
          [p[b][0], y0, p[b][1]],
          [p[a][0], y0, p[a][1]],
          [p[a][0], y0, p[a][1]],
          c,
        )
    }
    if (o.roof) return pitch(p, top, o)
    const deck = o.deck === undefined ? 0x565062 : o.deck
    if (deck === null) return
    if (o.crown) band(p, top - 0.3, o.crown[0] + 0.3, o.crown[1], o.crown[2])
    else band(p, top, 0.7, 0, tone(o.c, 1.12))
    // The back of the parapet, then the roof inside it.
    const lip = o.crown ? o.crown[0] : 0.7,
      inner = inset(p, 0.35)
    if (inner)
      inner.forEach(([x, z], i) => {
        const [u, v] = inner[(i + 1) % n]
        quad(
          [x, top, z],
          [u, top, v],
          [u, top + lip, v],
          [x, top + lip, z],
          tone(o.crown?.[2] ?? o.c, 0.75),
        )
        quad(
          [p[(i + 1) % n][0], top + lip, p[(i + 1) % n][1]],
          [p[i][0], top + lip, p[i][1]],
          [x, top + lip, z],
          [u, top + lip, v],
          tone(o.crown?.[2] ?? o.c, 1.1),
        )
      })
    cap(p, top, deck)
    plant(p, top, o.plant ?? 0)
  }
  function plant(p: P2[], y: number, n: number) {
    const x0 = min(...p.map((q) => q[0])),
      x1 = max(...p.map((q) => q[0])),
      z0 = min(...p.map((q) => q[1])),
      z1 = max(...p.map((q) => q[1]))
    for (let i = 0, tries = 0; i < n && tries < n * 9; tries++) {
      const x = x0 + dice() * (x1 - x0),
        z = z0 + dice() * (z1 - z0),
        r = 1.2 + dice() * 2.6
      if (
        [
          [-r, -r],
          [r, -r],
          [r, r],
          [-r, r],
        ].some(([a, b]) => !within(p, x + a * 1.4, z + b * 1.4))
      )
        continue
      const h = 1 + dice() * 1.9,
        c = [0x8c8894, 0x7a7684, 0xa09aa4][floor(dice() * 3)]
      lump(x, y, z, r * 1.5, h, r * (1 + dice() * 0.6), c)
      i++
    }
  }
  // A box without dice or an underside.
  function lump(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    top = tone(c, 0.86),
    kind = PLAIN,
    glow = 0,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h
    quad([l, t, f], [r, t, f], [r, t, b], [l, t, b], top, kind, glow)
    quad([l, y, f], [r, y, f], [r, t, f], [l, t, f], c, kind, glow)
    quad([r, y, b], [l, y, b], [l, t, b], [r, t, b], c, kind, glow)
    quad([r, y, f], [r, y, b], [r, t, b], [r, t, f], c, kind, glow)
    quad([l, y, b], [l, y, f], [l, t, f], [l, t, b], c, kind, glow)
  }
  // A roof that leans in from every wall, whatever the outline: the slope, then
  // a flat top if there is room for one.
  function pitch(p: P2[], y: number, o: Part) {
    const r = o.roof!,
      over = r.over ?? 0.6,
      out = inset(p, -over) ?? p,
      n = p.length
    if (o.crown) band(p, y - o.crown[0], o.crown[0], o.crown[1], o.crown[2])
    if (n === 4) {
      const [a, b] = p,
        l = hypot(b[0] - a[0], b[1] - a[1]),
        d = hypot(p[2][0] - b[0], p[2][1] - b[1]),
        cx = (p[0][0] + p[2][0]) / 2,
        cz = (p[0][1] + p[2][1]) / 2
      k.place(cx, cz, atan2(b[1] - a[1], b[0] - a[0]), 0)
      if (r.gable)
        k.gable(0, y, 0, l + over * 2, r.up, d + over * 2, r.c, l > d, o.c)
      else k.hip(0, y, 0, l + over * 2, r.up, d + over * 2, r.c, 0)
      k.reset()
    } else {
      const deep = r.in ?? 5,
        top = inset(p, deep)
      out.forEach((a, i) => {
        const b = out[(i + 1) % n],
          c = (top ?? p)[(i + 1) % n],
          d = (top ?? p)[i]
        quad(
          [b[0], y, b[1]],
          [a[0], y, a[1]],
          [d[0], y + r.up, d[1]],
          [c[0], y + r.up, c[1]],
          r.c,
        )
      })
      cap(top ?? p, y + r.up, tone(r.c, 0.92))
    }
    // Under the eaves.
    out.forEach((a, i) => {
      const b = out[(i + 1) % n],
        c = p[(i + 1) % n],
        d = p[i]
      quad(
        [a[0], y, a[1]],
        [b[0], y, b[1]],
        [c[0], y, c[1]],
        [d[0], y, d[1]],
        tone(r.c, 0.6),
      )
    })
  }
  // The wall nearest a point: its ends, and how far along.
  function nearest(parts: Part[], [x, z]: P2, y = 0) {
    let best = 1e9,
      hit: [P2, P2, number] | null = null
    for (const o of parts) {
      if ((o.from ?? 0) > y + 0.1 || o.to < y) continue
      const p = wound(o.at)
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          l = hypot(b[0] - a[0], b[1] - a[1])
        if (l < 2) return
        const t = max(
            1,
            min(
              l - 1,
              ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l,
            ),
          ),
          d = hypot(
            a[0] + ((b[0] - a[0]) * t) / l - x,
            a[1] + ((b[1] - a[1]) * t) / l - z,
          )
        if (d < best) {
          best = d
          hit = [a, b, t]
        }
      })
    }
    return hit as [P2, P2, number] | null
  }
  function door(o: Edifice, d: Door, g: number) {
    const hit = nearest(o.parts, d.at, (d.up ?? 0) + 1)
    if (!hit) return
    const [a, b, u] = hit,
      l = along(a, b),
      n = d.n ?? 2,
      each = 1.9,
      w = n * each,
      tall = d.tall ?? 2.8,
      trim = d.trim ?? 0xb8a898,
      // What is really underfoot outside, whatever the outline says.
      ex = a[0] + ((b[0] - a[0]) * u) / l + ((b[1] - a[1]) / l) * 2.4,
      ez = a[1] + ((b[1] - a[1]) * u) / l - ((b[0] - a[0]) / l) * 2.4,
      earth = ground(ex, ez),
      y = d.up === undefined ? earth + 0.12 : g + d.up,
      as = d.as ?? "canopy",
      c = d.c ?? 0x4a4454
    const rise = y - earth
    // The step up, one tread to every seventeen centimetres.
    if (rise > 0.3) {
      const m = Math.ceil(rise / 0.17)
      proud(u - w / 2 - 1.6, u + w / 2 + 1.6, earth - 1, y, 1.9, trim)
      for (let i = 1; i < m; i++)
        proud(
          u - w / 2 - 1.2,
          u + w / 2 + 1.2,
          earth - 1,
          y - i * 0.17,
          1.9 + i * 0.32,
          i % 2 ? tone(trim, 0.92) : trim,
        )
    } else proud(u - w / 2 - 0.8, u + w / 2 + 0.8, earth - 1, y, 1.6, trim)
    if (as !== "arch")
      proud(u - w / 2 - 0.5, u + w / 2 + 0.5, y, y + tall + 0.6, 0.3, trim)
    for (let i = 0; i < n; i++) {
      const v = u - w / 2 + (i + 0.5) * each
      proud(v - 0.8, v + 0.8, y, y + tall - 0.5, 0.4, c, false)
      quad(
        [v + 0.62, y + 0.5, -0.44],
        [v - 0.62, y + 0.5, -0.44],
        [v - 0.62, y + tall - 0.75, -0.44],
        [v + 0.62, y + tall - 0.75, -0.44],
        0xffd9a0,
        LIGHT,
        0.7,
      )
      quad(
        [v + 0.8, y + tall - 0.4, -0.42],
        [v - 0.8, y + tall - 0.4, -0.42],
        [v - 0.8, y + tall, -0.42],
        [v + 0.8, y + tall, -0.42],
        0xffe5b0,
        LIGHT,
        0.6,
      )
    }
    if (as === "canopy") {
      const m = w / 2 + 1.1
      quad(
        [u + m, y + tall + 0.9, 0],
        [u - m, y + tall + 0.9, 0],
        [u - m, y + tall + 0.9, -2.6],
        [u + m, y + tall + 0.9, -2.6],
        trim,
      )
      proud(
        u - m,
        u + m,
        y + tall + 0.6,
        y + tall + 0.95,
        2.6,
        trim,
        true,
        true,
      )
    } else if (as === "stone") {
      proud(
        u - w / 2 - 0.9,
        u + w / 2 + 0.9,
        y + tall + 0.6,
        y + tall + 1.2,
        0.7,
        tone(trim, 1.1),
        true,
        true,
      )
    } else if (as === "arch") {
      // Rings of stone stepping in to the doors, and glass over them.
      const r = w / 2 + 0.2
      for (const [e, z, rgb, kind, glow] of [
        [1.2, 0.3, trim, PLAIN, 0.06],
        [0.5, 0.36, tone(trim, 0.72), PLAIN, 0.02],
        [0, 0.4, 0xffd9a0, LIGHT, 0.6],
      ] as number[][]) {
        const q = r + e,
          m = 10
        for (let i = 0; i < m; i++) {
          const f = (j: number): V => {
              const t = Math.PI * (j / m)
              return [u - Math.cos(t) * q, y + tall + Math.sin(t) * q, -z]
            },
            A = f(i),
            B = f(i + 1)
          quad(
            [B[0], y + tall, -z],
            [A[0], y + tall, -z],
            A,
            B,
            rgb,
            kind,
            glow,
          )
        }
        if (e)
          quad(
            [u + q, y, -z],
            [u - q, y, -z],
            [u - q, y + tall, -z],
            [u + q, y + tall, -z],
            rgb,
          )
      }
    } else {
      // Four columns and a pediment.
      const m = w / 2 + 1.4,
        t = y + tall + 2.2
      proud(u - m, u + m, t, t + 1, 3, trim, true, true)
      for (let i = 0; i < 4; i++) {
        const v = u - m + 0.6 + ((m * 2 - 1.2) * i) / 3
        k.ring(v, y, -2.4, 0.46, 0.38, t - y, trim, 0, 8)
      }
      quad(
        [u + m, t + 1, -3],
        [u - m, t + 1, -3],
        [u, t + 2.7, -3],
        [u, t + 2.7, -3],
        trim,
      )
      quad(
        [u - m, t + 1, 0],
        [u - m, t + 1, -3],
        [u, t + 2.7, -3],
        [u, t + 2.7, 0],
        tone(trim, 0.8),
      )
      quad(
        [u + m, t + 1, -3],
        [u + m, t + 1, 0],
        [u, t + 2.7, 0],
        [u, t + 2.7, -3],
        tone(trim, 0.8),
      )
    }
    k.reset()
  }
  function sign(o: Edifice, d: Sign, g: number) {
    const hit = nearest(o.parts, d.at, d.y)
    if (!hit) return
    const [a, b, u] = hit
    along(a, b)
    k.letters(
      d.text,
      u,
      g + d.y,
      -0.36,
      d.px ?? 0.2,
      d.c ?? 0xf0e4d4,
      0,
      d.lit ? LIGHT : PLAIN,
    )
    k.reset()
  }
  // Everything about one building. Gives back its ground, in metres.
  function raise(o: Edifice) {
    // The same building gets the same dice whatever was built before it.
    s =
      o.name
        .split("")
        .reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483000, 7) + 1
    k.reset()
    const p = wound(o.parts[0].at),
      [x, z] = o.on ?? [
        p.reduce((t, q) => t + q[0], 0) / p.length,
        p.reduce((t, q) => t + q[1], 0) / p.length,
      ],
      g = ground(x, z) + (o.lift ?? 0)
    for (const q of o.parts) {
      part(q, g)
      k.reset()
    }
    for (const [u, v, y, r, c] of o.domes ?? []) {
      k.ring(u, g + y, v, r * 0.96, r, r * 0.5, c, 0, 14)
      k.dome?.(u, g + y + r * 0.5, v, r, r, c, 14, 4, 0)
    }
    for (const d of o.doors ?? []) door(o, d, g)
    for (const d of o.signs ?? []) sign(o, d, g)
    return g
  }
  return {
    raise,
    part,
    wall,
    proud,
    band,
    along,
    lump,
    plant,
    door,
    sign,
    ground,
    tone,
    wound,
    dice,
  }
}
export type Builder = ReturnType<typeof builder>
