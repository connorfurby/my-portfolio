import type { Kit } from "./avenue"

// What stands on a flat roof: the stair head, air handlers and their ducts,
// skylights, panels, planting and pipes. It is laid out on a grid square to the
// building, clear of the edge and of everything else already up there.
type P2 = [number, number]
type Frame = { x: number; z: number; w: number; d: number; turn: number }
// Taken floor, in metres along and across the frame: middle, then size.
export type Spot = [u: number, v: number, w: number, d: number]
const { sin, cos, floor, min, max, PI } = Math
const STEEL = 0xa9a7b4,
  PALE = 0xc6c2cc,
  DARK = 0x3a3644,
  CURB = 0x6a6474
const tone = (c: number, m: number) =>
  (min(255, floor((c >> 16) * m)) << 16) |
  (min(255, floor(((c >> 8) & 255) * m)) << 8) |
  min(255, floor((c & 255) * m))

export function rooftop(
  k: Kit,
  within: (p: P2[], x: number, z: number) => boolean,
) {
  const { quad, PLAIN, LIGHT } = k
  return function furnish(
    p: P2[],
    y: number,
    o: Frame,
    size: number,
    tall: number,
    seed: number,
    busy: Spot[] = [],
    wall = 0x7a7080,
  ) {
    // Its own numbers, so nothing else in the city moves when these do.
    let s = floor(seed * 1e6 + Math.abs(o.x * 71 + o.z * 131)) | 1
    const dice = () => {
        s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff
        return s / 0x7fffffff
      },
      one = <T>(a: T[]) => a[floor(dice() * a.length)]
    dice()
    dice()
    const taken = busy.slice(),
      c = cos(o.turn),
      n = sin(o.turn)
    let ou = 0,
      ov = 0
    const at = (u: number, h: number, v: number): [number, number, number] => [
      o.x + (ou + u) * c - (ov + v) * n,
      y + h,
      o.z + (ou + u) * n + (ov + v) * c,
    ]
    const inside = (u: number, v: number, w: number, d: number, gap: number) =>
      [-1, 0, 1].every((i) =>
        [-1, 0, 1].every((j) => {
          const a = u + i * (w / 2 + gap),
            b = v + j * (d / 2 + gap)
          return within(p, o.x + a * c - b * n, o.z + a * n + b * c)
        }),
      )
    const free = (u: number, v: number, w: number, d: number) =>
      taken.every(
        ([a, b, x, z]) =>
          Math.abs(a - u) > (w + x) / 2 + 0.7 ||
          Math.abs(b - v) > (d + z) / 2 + 0.7,
      )
    // Finds floor for something this big and builds it there.
    function put(
      w: number,
      d: number,
      build: (w: number, d: number) => void,
      middle = 1,
      gap = 1.3,
    ) {
      for (let i = 0; i < 14; i++) {
        const u = (dice() - 0.5) * o.w * middle,
          v = (dice() - 0.5) * o.d * middle
        if (!inside(u, v, w, d, gap) || !free(u, v, w, d)) continue
        taken.push([u, v, w, d])
        ou = u
        ov = v
        build(w, d)
        return true
      }
      return false
    }
    // No underside, and nothing drawn at random.
    function lump(
      u: number,
      h: number,
      v: number,
      w: number,
      t: number,
      d: number,
      rgb: number,
      top = tone(rgb, 1.12),
      kind = PLAIN,
      glow = 0,
    ) {
      const l = u - w / 2,
        r = u + w / 2,
        b = v - d / 2,
        f = v + d / 2,
        e = h + t
      quad(at(l, e, f), at(r, e, f), at(r, e, b), at(l, e, b), top, kind, glow)
      quad(at(l, h, f), at(r, h, f), at(r, e, f), at(l, e, f), rgb, kind, glow)
      quad(at(r, h, b), at(l, h, b), at(l, e, b), at(r, e, b), rgb, kind, glow)
      quad(at(r, h, f), at(r, h, b), at(r, e, b), at(r, e, f), rgb, kind, glow)
      quad(at(l, h, b), at(l, h, f), at(l, e, f), at(l, e, b), rgb, kind, glow)
    }
    // Flat on top of something, facing up.
    const sheet = (
      u: number,
      h: number,
      v: number,
      w: number,
      d: number,
      rgb: number,
      kind = PLAIN,
      glow = 0,
    ) =>
      quad(
        at(u - w / 2, h, v + d / 2),
        at(u + w / 2, h, v + d / 2),
        at(u + w / 2, h, v - d / 2),
        at(u - w / 2, h, v - d / 2),
        rgb,
        kind,
        glow,
      )
    // A round fan under a guard: a dark ring and its blades.
    function fan(u: number, h: number, v: number, r: number) {
      const ring = (q: number, up: number, rgb: number) => {
        const a = (i: number): [number, number, number] =>
          at(
            u + cos((i * PI) / 4 + PI / 8) * q,
            up,
            v - sin((i * PI) / 4 + PI / 8) * q,
          )
        quad(a(0), a(1), a(2), a(3), rgb)
        quad(a(0), a(3), a(4), a(7), rgb)
        quad(a(4), a(5), a(6), a(7), rgb)
      }
      ring(r, h + 0.03, DARK)
      sheet(u, h + 0.05, v, r * 1.6, r * 0.34, 0x77727f)
      sheet(u, h + 0.06, v, r * 0.34, r * 1.6, 0x77727f)
    }

    const stairs = () =>
      put(
        5.2,
        3.8,
        (w, d) => {
          const c0 = tone(wall, 0.92)
          lump(0, 0, 0, w, 3, d, c0, 0x6a6474)
          lump(0, 3, 0, w + 0.6, 0.22, d + 0.6, tone(c0, 1.2), 0x7a7480)
          // The door, a lamp over it, and the pavers people keep to.
          quad(
            at(-0.2, 0.1, d / 2 + 0.03),
            at(0.9, 0.1, d / 2 + 0.03),
            at(0.9, 2.2, d / 2 + 0.03),
            at(-0.2, 2.2, d / 2 + 0.03),
            0x4a5666,
          )
          lump(
            0.35,
            2.4,
            d / 2 + 0.14,
            0.5,
            0.2,
            0.26,
            0xffd9a0,
            0xffd9a0,
            LIGHT,
            0.9,
          )
          quad(
            at(-2, 0.7, d / 2 + 0.03),
            at(-0.9, 0.7, d / 2 + 0.03),
            at(-0.9, 2.2, d / 2 + 0.03),
            at(-2, 2.2, d / 2 + 0.03),
            0x5a5664,
          )
          for (let i = 0; i < 6; i++) {
            const v = d / 2 + 0.9 + i * 1.25
            if (!inside(ou + 0.35, ov + v, 1, 1, 0.2)) break
            sheet(0.35, 0.05, v, 1, 1, 0x9a94a0)
          }
        },
        0.6,
      )
    // One big handler on rails, louvred, with a duct that dives through.
    const handler = () =>
      put(9.6, 3.4, () => {
        lump(-1.2, 0, 0, 6.6, 0.3, 2.2, CURB)
        lump(-1.2, 0.3, 0, 7, 1.9, 2.5, STEEL)
        for (let i = 0; i < 3; i++)
          for (const f of [-1, 1]) {
            const u = -3.5 + i * 2.3,
              v = f * 1.27
            quad(
              at(u - f * 0.85, 0.7, v),
              at(u + f * 0.85, 0.7, v),
              at(u + f * 0.85, 1.8, v),
              at(u - f * 0.85, 1.8, v),
              DARK,
            )
          }
        fan(-3.2, 2.2, 0, 0.95)
        fan(-0.8, 2.2, 0, 0.95)
        lump(3.2, 0.7, 0, 1.8, 1.1, 1.3, PALE)
        lump(4.2, 0, 0, 1, 1.8, 1.3, PALE)
      })
    // Condensers in a row, the kind every flat has one of.
    const row = () => {
      const m = 2 + floor(dice() * 3)
      return put(m * 1.7, 1.4, (w) => {
        for (let i = 0; i < m; i++) {
          const u = -w / 2 + 0.85 + i * 1.7
          lump(u, 0.15, 0, 1.1, 1.05, 1.1, one([0xb8b4bc, STEEL, 0x9c98a6]))
          sheet(u, 1.23, 0, 0.84, 0.84, DARK)
          sheet(u, 1.26, 0, 0.7, 0.16, 0x77727f)
        }
        lump(0, 0.02, 0.8, w, 0.14, 0.16, 0x4a4654)
      })
    }
    const lights = () => {
      const m = 2 + floor(dice() * 4),
        lit = dice() < 0.6
      return put(m * 2.6, 2.2, (w) => {
        for (let i = 0; i < m; i++) {
          const u = -w / 2 + 1.3 + i * 2.6,
            g = lit ? 0xffd9a0 : 0x8fb4c8,
            h = lit ? 0.62 : 0.3
          lump(u, 0, 0, 1.9, 0.4, 1.9, PALE)
          for (const f of [-1, 1])
            quad(
              at(u - f * 0.85, 0.4, f * 0.85),
              at(u + f * 0.85, 0.4, f * 0.85),
              at(u + f * 0.85, 0.95, 0),
              at(u - f * 0.85, 0.95, 0),
              g,
              LIGHT,
              h,
            )
        }
      })
    }
    // Rows of panels leaning at the sun, near enough to south.
    const panels = () => {
      const w = min(18, max(5, o.w * 0.34)),
        rows = max(2, min(5, floor((o.d * 0.4) / 2.3)))
      return put(w, rows * 2.3, (_, d) => {
        const lean = c >= 0 ? 1 : -1
        for (let i = 0; i < rows; i++) {
          const v = -d / 2 + 1.15 + i * 2.3,
            a = v + lean * 0.8,
            b = v - lean * 0.8,
            m = floor(w / 1.7)
          const l = (-w / 2) * lean,
            r = (w / 2) * lean
          quad(
            at(l, 0.25, a),
            at(r, 0.25, a),
            at(r, 1.05, b),
            at(l, 1.05, b),
            0x24345e,
            PLAIN,
            0.04,
          )
          quad(
            at(r, 0.1, b),
            at(l, 0.1, b),
            at(l, 1.05, b),
            at(r, 1.05, b),
            0x6a6674,
          )
          for (let j = 1; j < m; j++) {
            const u = l + ((r - l) * j) / m,
              t = 0.05 * lean
            quad(
              at(u - t, 0.28, a),
              at(u + t, 0.28, a),
              at(u + t, 1.08, b),
              at(u - t, 1.08, b),
              0x8b9cc0,
            )
          }
        }
      })
    }
    const beds = () => {
      const w = min(14, o.w * 0.3),
        d = min(9, o.d * 0.3)
      return put(w, d, () => {
        lump(0, 0, 0, w, 0.32, d, 0x8a7a70, one([0x5f8a4a, 0x6f9450, 0x7a8a48]))
        for (let i = 0; i < 9; i++) {
          const a = 0.5 + dice() * 0.9
          lump(
            (dice() - 0.5) * (w - 1.6),
            0.32,
            (dice() - 0.5) * (d - 1.6),
            a,
            0.25 + dice() * 0.5,
            a,
            one([0x4f7a42, 0x86a04e, 0xb8606c, 0xd8a848, 0x5c8a5a]),
          )
        }
      })
    }
    // Cells of a cooling tower, up on legs.
    const tower = () =>
      put(8, 4.2, () => {
        for (const u of [-2, 2]) {
          for (const [a, b] of [
            [-1.6, -1.6],
            [1.6, -1.6],
            [-1.6, 1.6],
            [1.6, 1.6],
          ])
            lump(u + a, 0, b, 0.2, 0.8, 0.2, DARK)
          lump(u, 0.8, 0, 3.7, 1.5, 3.7, 0x6a6e7c)
          lump(u, 2.3, 0, 3.9, 1.1, 3.9, PALE)
          lump(u, 3.4, 0, 2.6, 0.5, 2.6, STEEL)
          fan(u, 3.9, 0, 1.15)
        }
      })
    const duct = () => {
      const l = 6 + dice() * 9
      return put(l, 2, (w) => {
        lump(0, 0.45, -0.4, w, 0.7, 0.9, PALE)
        lump(w / 2 - 0.45, 0, -0.4, 0.9, 0.45, 0.9, PALE)
        lump(-w / 2 + 0.45, 0.45, 0.5, 0.9, 0.7, 0.9, PALE)
        lump(-w / 2 + 0.45, 1.15, 0.5, 1.2, 0.3, 1.2, STEEL)
        for (let u = -w / 2 + 2; u < w / 2 - 1; u += 4.2)
          lump(u, 0.43, -0.4, 0.12, 0.76, 1, tone(PALE, 0.76))
      })
    }
    const pipes = () =>
      put(
        1.8,
        1.2,
        () => {
          for (let i = 0; i < 2; i++)
            lump(-0.4 + i * 0.8, 0, 0, 0.3, 0.6 + dice(), 0.3, 0x6a6674, PALE)
        },
        1,
        0.8,
      )
    // Extract fans with their mushroom caps.
    const caps = () =>
      put(
        1.4,
        1.4,
        () => {
          lump(0, 0, 0, 0.9, 0.5, 0.9, CURB)
          lump(0, 0.6, 0, 1.3, 0.34, 1.3, PALE)
        },
        1,
        0.8,
      )
    const dish = () =>
      put(2.2, 2.2, () => {
        lump(0, 0, 0, 1.6, 0.12, 1.6, 0x8a8490)
        lump(0, 0.12, 0, 0.16, 1.2, 0.16, STEEL)
        quad(
          at(-0.8, 0.9, 0.5),
          at(0.8, 0.9, 0.5),
          at(0.8, 2.1, -0.3),
          at(-0.8, 2.1, -0.3),
          0xe4e0ea,
        )
        quad(
          at(0.8, 0.9, 0.46),
          at(-0.8, 0.9, 0.46),
          at(-0.8, 2.1, -0.34),
          at(0.8, 2.1, -0.34),
          0x8a8694,
        )
        lump(0, 1.5, 0.55, 0.16, 0.16, 0.3, DARK)
      })

    if (tall > 7 && size > 130) stairs()
    const kinds: (() => boolean)[] = []
    if (size > 700) kinds.push(handler)
    if (size > 1100 && tall > 12) kinds.push(tower)
    if (size > 420 && dice() < 0.36) kinds.push(panels)
    if (size > 360 && dice() < 0.34) kinds.push(beds)
    if (size > 260) kinds.push(row, dice() < 0.5 ? lights : duct)
    if (size > 1600) kinds.push(handler, duct, lights, row)
    if (size > 3200) kinds.push(handler, panels, lights, duct)
    for (const f of kinds) f()
    const few = min(4, floor(size / 320) + 1)
    for (let i = 0; i < few; i++) one([pipes, caps, caps, row, pipes])()
    if (tall > 16 && dice() < 0.4) dish()
  }
}
