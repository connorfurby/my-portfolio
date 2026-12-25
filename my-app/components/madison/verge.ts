import type { Kit } from "./avenue"
import { tools } from "./avenue"

// The edges of things: East Campus Mall south of the avenue, which is somewhere
// to walk and not somewhere to drive, the ends of streets that stop, and the
// rocks along the lakes.
type P2 = [number, number]
const { sin, cos, hypot, max, min, PI, abs, floor, atan2, round } = Math
// Smooth, instead of laid in courses like brick, and leafy.
const SMOOTH = 246.5 / 239,
  LEAFY = 245 / 239
// From the avenue to the tracks and on to Regent, in the pieces between streets.
export const promenade: P2[][] = [
  [
    [-1211, 168.6],
    [-1213.6, 184],
    [-1214, 230],
    [-1214, 287.5],
  ],
  [
    [-1214.4, 302.6],
    [-1214.6, 350],
    [-1215.4, 396],
    [-1217, 413],
  ],
  [
    [-1219, 426.5],
    [-1220, 446],
    [-1220, 490],
    [-1218.4, 530],
    [-1218.4, 575],
    [-1217.4, 599],
  ],
  [
    [-1217.6, 612],
    [-1219.6, 650],
    [-1221.4, 690],
    [-1224, 726],
    [-1224, 779],
  ],
]
const HALF = 5
// Nothing grows on it. For anything that plants trees or parks cars.
export const onPromenade = (x: number, z: number, more = 0) => {
  if (abs(x + 1217) > 16 + more || z < 160 || z > 785) return false
  for (const p of promenade)
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1],
        [c, d] = p[i],
        l = (c - a) ** 2 + (d - b) ** 2,
        t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l))
      if (hypot(x - a - (c - a) * t, z - b - (d - b) * t) < HALF + more)
        return true
    }
  return false
}
// Streets that stop: where, which way they were going, how wide, how much room
// there is to turn round in, and whether it's the lake that stopped them.
type End = [number, number, number, number, number, number, boolean]
const ends: End[] = [
  [251, -911, -0.67, -0.74, 6.2, 9, true],
  [-606, -440, -0.69, -0.72, 3.2, 7.5, true],
  [-774, -324, -0.68, -0.73, 4.1, 7.5, true],
  [-809, -290, -0.69, -0.73, 2.1, 0, true],
  [-905, -271, 0.02, -1, 4.1, 7.5, true],
  [-1069, -240, 0.04, -1, 5, 8.5, true],
  [-157, -642, -0.67, -0.74, 4.4, 8, true],
  [-468, -486, -0.67, -0.74, 7.1, 9.5, true],
  [-985, -212, 1, 0.03, 1.9, 0, false],
  [-2828, -14, -0.02, 1, 2.3, 7, false],
  [-2765, 119, 0.98, -0.18, 2.9, 7.5, false],
  [-2292, 270, -1, -0.02, 2.3, 0, false],
  [-959, 599, -0.02, 1, 5.6, 0, false],
  [-10, 594, -0.01, 1, 5.1, 9, false],
  [-1949, 484, 1, 0.01, 1.9, 0, false],
  [-1487, 513, 0, -1, 4.1, 0, false],
  [-1551, 528, 0.01, -1, 2.3, 0, false],
  [-817, 609, -0.72, 0.69, 5, 0, false],
  [-246, 810, 0.68, 0.73, 4.2, 8, false],
  [48, 534, 0.68, 0.73, 5.4, 9, false],
  [-2601, -331, -0.59, -0.81, 4, 7.5, false],
  [-2207, -324, 0.52, -0.85, 3.3, 8, false],
  // Linden Drive stops at the vet school.
  [-2921, -94.2, -1, 0, 4.9, 8, false],
  [-2141, 794.8, 0.74, -0.67, 3.9, 0, false],
  [-233, -51, 0.7, 0.72, 6.4, 0, false],
  [-236.2, 48, 0.72, -0.69, 5, 0, false],
]
export function buildVerge(k: Kit) {
  const { box, ring, quad, height, place, reset, PLAIN, LIGHT, PAVE, LIFT } = k,
    { lay, walk, course, sign } = tools(k)
  // Its own dice, so nothing else in town moves.
  let s = 4177
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647,
    pick = <T>(a: T[]) => a[floor(rand() * a.length)],
    pale = 0x85799c,
    dark = 0x574d73,
    road = 0x3d3452,
    kerb = 0xb9adc6,
    white = 0xe6def2,
    steel = 0x8a86a0,
    ink = 0x2b2440
  mall()
  henry()
  stops()
  rocks()

  // --------------------------------------------------------------- Henry Mall
  // Three lawns between two one-way lanes, each with a hedge round it that opens
  // where the walks cross, and the dean's garden at the top.
  function henry() {
    const hedge = (a: P2, b: P2) => {
        const l = hypot(b[0] - a[0], b[1] - a[1]),
          n = max(1, round(l / 3))
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n
          place(
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t,
            -atan2(b[1] - a[1], b[0] - a[0]),
          )
          box(
            0,
            -0.3,
            0,
            l / n + 0.1,
            1.05 + rand() * 0.14,
            0.8,
            pick([0x4a6b3c, 0x557544, 0x42623a]),
            0x6d8c52,
            PLAIN,
            0,
            LEAFY,
          )
        }
      },
      W = -2134.6,
      E = -2119.4
    for (const [n, s, cross] of [
      [-0.5, 44.5, [25.5, 36]],
      [54.5, 134, [76, 94]],
    ] as [number, number, number[]][]) {
      for (const x of [W, E])
        for (const [a, b] of [
          [n + 3, cross[0] - 1.6],
          [cross[0] + 1.6, cross[1] - 1.6],
          [cross[1] + 1.6, s - 3],
        ])
          hedge([x, a], [x, b])
      for (const [z, out] of [
        [n, 1],
        [s, -1],
      ]) {
        hedge([W, z + 3 * out], [W + 3, z])
        hedge([W + 3, z], [E - 3, z])
        hedge([E - 3, z], [E, z + 3 * out])
      }
    }
    // The dean's garden: a ring of beds round a stone seat and a bronze plaque.
    for (let i = 0; i < 18; i++) {
      const t = (i / 18) * PI * 2
      if (cos(t) > 0.9) continue
      place(-2127 + sin(t) * 6.4, -22 + cos(t) * 11, -t)
      box(0, -0.3, 0, 2.2, 0.7, 1.5, 0x8d8398, 0x6b5a52, PLAIN, 0, SMOOTH)
      for (let f = 0; f < 3; f++)
        box(
          (f - 1) * 0.66,
          0.3,
          rand() * 0.6 - 0.3,
          0.5,
          0.35 + rand() * 0.3,
          0.5,
          pick([0xc84a58, 0xe8c062, 0x567a48, 0x6a8f52, 0xe9e0ef]),
          undefined,
          PLAIN,
          0,
          LEAFY,
        )
    }
    place(-2127, -33, 0)
    box(0, -0.3, 0, 7.4, 0.8, 1.4, 0xbcb0c4, 0xcfc4d6, PLAIN, 0, SMOOTH)
    box(0, -0.3, -0.9, 7.4, 2.4, 0.5, 0xa89cb2, 0xcfc4d6, PLAIN, 0, SMOOTH)
    box(0, 0.9, -0.6, 2.2, 0.9, 0.12, 0x7a5a3a, 0x9a7a4a, PLAIN, 0.1, SMOOTH)
    // The boulder at the avenue end that carries his name.
    place(-2127, 129, 0.4)
    box(0, -0.3, 0, 2.4, 1.7, 1.6, 0x8b7f8f, 0x9c91a2, PLAIN, 0, SMOOTH)
    box(0, 0.4, 0.82, 1, 0.6, 0.08, 0x7a5a3a, 0x9a7a4a, PLAIN, 0.1, SMOOTH)
    // Lamps down both lanes.
    for (let z = -30; z < 130; z += 26)
      for (const x of [-2142.2, -2112.2]) {
        place(x, z, 0)
        box(0, -0.2, 0, 0.18, 4.4, 0.18, steel, steel, PLAIN, 0, SMOOTH)
        box(0, 4.1, 0, 0.6, 0.6, 0.6, 0xffe5aa, 0x574d73, LIGHT, 1)
      }
  }

  // ---------------------------------------------------------- East Campus Mall
  function mall() {
    const at = (p: P2[], t: number): [number, number, number, number] => {
      // So many metres along: where, and which way it runs there.
      for (let i = 1; i < p.length; i++) {
        const [a, b] = p[i - 1],
          [c, d] = p[i],
          l = hypot(c - a, d - b)
        if (t <= l || i === p.length - 1)
          return [
            a + ((c - a) * t) / l,
            b + ((d - b) * t) / l,
            (c - a) / l,
            (d - b) / l,
          ]
        t -= l
      }
      return [0, 0, 0, 1]
    }
    promenade.forEach((p, n) => {
      const long = p.reduce(
        (sum, q, i) =>
          i ? sum + hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0,
        0,
      )
      reset()
      course(p, HALF + 0.35, kerb, 0.24)
      course(p, HALF, pale, 0.3)
      // Long narrow pavers, the way the first two blocks are laid.
      for (let i = 0; i < long * 2.6; i++) {
        const [x, z, dx, dz] = at(p, 1 + rand() * (long - 6)),
          q = floor(rand() * 19) * 0.5 - 4.6,
          l = 1.2 + rand() * 4,
          u = x + dz * q,
          v = z - dx * q
        walk(
          [u, v],
          [u + dx * l, v + dz * l],
          0.2,
          pick([dark, 0x665b81, 0xa296b3]),
          0.35,
        )
      }
      // A darker band every ten metres, and red squares set down the middle. No
      // stripes: it should never read as a road.
      for (let t = 6; t < long - 4; t += 10) {
        const [x, z, dx, dz] = at(p, t)
        walk(
          [x + dz * HALF, z - dx * HALF],
          [x - dz * HALF, z + dx * HALF],
          0.3,
          dark,
          0.36,
        )
      }
      for (let t = 3; t < long - 4; t += 5) {
        const [x, z, dx, dz] = at(p, t)
        walk(
          [x, z],
          [x + dx * 0.9, z + dz * 0.9],
          0.45,
          0x8c5560,
          0.38,
          PAVE,
          0.1,
        )
      }
      // A beacon, a bench, a bed and a tree, over and over down each side.
      for (let t = 9, i = 0; t < long - 7; t += 11, i++) {
        const [x, z, dx, dz] = at(p, t),
          side = i % 2 ? 1 : -1,
          put = (q: number, along = 0, turn = 0) => {
            const u = x + dz * q + dx * along,
              v = z - dx * q + dz * along
            place(u, v, atan2(dx, dz) * -1 + turn)
            return [u, v] as P2
          }
        put(side * (HALF - 0.6))
        box(0, 0, 0, 0.3, 5.6, 0.3, steel, steel, PLAIN, 0, SMOOTH)
        box(-side * 0.9, 5.5, 0, 2.1, 0.2, 0.26, steel, steel, PLAIN, 0, SMOOTH)
        box(-side * 1.3, 5.36, 0, 1.1, 0.14, 0.2, 0xffe5aa, 0xffe5aa, LIGHT, 1)
        if (i % 4 === 1) {
          // Banners, red and white by turns.
          box(
            side * 0.02,
            3.2,
            0.55,
            0.06,
            1.7,
            0.8,
            i % 8 > 3 ? 0xc5203a : 0xfff1e2,
            0xc5203a,
            PLAIN,
            0.3,
            SMOOTH,
          )
        }
        put(-side * (HALF - 0.9), 1)
        if (i % 3 === 2) {
          for (let b = 0; b < 5; b++) {
            const c = pick([0xe0384a, 0x5f9fd0, 0xffd166, 0x7fc0a8, 0xd7cfe6])
            box(
              0,
              0,
              b * 0.9 - 1.8,
              0.7,
              0.8,
              0.07,
              steel,
              steel,
              PLAIN,
              0,
              SMOOTH,
            )
            for (const q of [-0.5, 0.5])
              box(q, 0.05, b * 0.9 - 1.6, 0.6, 0.6, 0.08, ink)
            box(0, 0.6, b * 0.9 - 1.6, 1, 0.1, 0.09, c, c, PLAIN, 0.2, SMOOTH)
          }
        } else {
          box(0, 0.42, 0, 0.6, 0.13, 2.3, 0xa9714e, 0xc08a5e, PLAIN, 0, SMOOTH)
          for (const q of [-0.9, 0.9])
            box(0, 0, q, 0.5, 0.42, 0.14, ink, ink, PLAIN, 0, SMOOTH)
        }
        // Beds and trees off the edge of it.
        const [u, v] = put(side * (HALF + 1.7), 5)
        box(0, -0.2, 0, 1.9, 0.6, 5.4, 0x7a4c44, 0x33584a)
        for (let b = 0; b < 6; b++)
          box(
            rand() * 1 - 0.5,
            0.35,
            rand() * 4.4 - 2.2,
            0.6 + rand() * 0.6,
            0.4 + rand() * 0.6,
            0.6 + rand() * 0.6,
            pick([0x3f7a58, 0x4c8a5f, 0x376b50, 0x9a4f58, 0xc98a4a]),
            undefined,
            PLAIN,
            0,
            LEAFY,
          )
        k.tree(
          u,
          height(u, v) + 0.3,
          v,
          5 + rand() * 1.4,
          3 + floor(rand() * 5),
        )
      }
      // Bollards where it meets a street, one of them out for the fire engine.
      for (const t of [1.2, long - 1.2]) {
        const [x, z, dx, dz] = at(p, t)
        for (const q of [-3.6, -1.8, 1.8, 3.6]) {
          place(x + dz * q, z - dx * q)
          box(0, 0, 0, 0.26, 0.95, 0.26, ink, ink, PLAIN, 0, SMOOTH)
          box(0, 0.74, 0, 0.28, 0.12, 0.28, 0xfff1e2, 0xfff1e2, LIGHT, 0.7)
        }
      }
      // And a zebra over the street it stops at.
      if (n < promenade.length - 1) {
        reset()
        const [ax, az] = p[p.length - 1],
          [bx, bz] = promenade[n + 1][0]
        // The tracks have a crossing of their own.
        if (bz - az < 14.9 && n !== 2)
          for (let q = -3.6; q <= 3.6; q += 1.2)
            walk(
              [ax + q, az + 0.8],
              [bx + q, bz - 0.8],
              0.3,
              white,
              0.42,
              PAVE,
              0.7,
            )
        else if (n === 2)
          for (let i = 0; i < 9; i++)
            lay(
              -1222.6,
              -1212.6,
              az + i * 1.45,
              az + i * 1.45 + 1.2,
              0x6a5a56,
              0.4,
            )
      }
    })
    // Its name, cut in a low wall at each end.
    for (const [x, z] of [
      [-1204.6, 172.5],
      [-1231, 775],
    ]) {
      place(x, z)
      box(0, 0, 0, 5.2, 1.3, 0.6, 0xc8bccb, 0xd8cedd)
      for (const q of [-1, 1])
        sign(
          "EAST CAMPUS MALL",
          0,
          0.45,
          q * 0.34,
          0.075,
          ink,
          [q, 0],
          PLAIN,
          0.1,
        )
    }
  }

  // -------------------------------------------------------- where streets stop
  function stops() {
    for (const [x, z, dx, dz, half, r, lake] of ends) {
      // The middle of the turning circle, a little short of the end.
      const cx = x - dx * max(0, r - 3),
        cz = z - dz * max(0, r - 3)
      if (r) {
        reset()
        const n = 22,
          up = (u: number, v: number) => height(u, v) / LIFT,
          disc = (R: number, rgb: number, lift: number) => {
            for (let i = 0; i < n; i += 2) {
              const p = (j: number): [number, number, number] => {
                const a = (j / n) * PI * 2,
                  u = cx + cos(a) * R,
                  v = cz + sin(a) * R
                return [u, up(u, v) + lift, v]
              }
              quad(
                [cx, up(cx, cz) + lift, cz],
                p(i + 2),
                p(i + 1),
                p(i),
                rgb,
                PAVE,
              )
            }
          }
        disc(r + 1.5, pale, 0.27)
        disc(r + 0.25, kerb, 0.31)
        disc(r, road, 0.35)
        // Back out over the sidewalk's own ring, the way it came in.
        walk(
          [cx - dx * (r - 1), cz - dz * (r - 1)],
          [cx - dx * (r + 5), cz - dz * (r + 5)],
          max(1.4, half - 0.2),
          road,
          0.37,
        )
      }
      const turn = -atan2(dx, dz),
        w = max(half, r ? 3.6 : 0) + 0.4
      place(x + dx * (r ? 3.4 : 0.6), z + dz * (r ? 3.4 : 0.6), turn)
      if (lake) {
        // A rail to lean on, two benches and a lamp: every one of these is a
        // small park with a view.
        for (let q = -w; q <= w + 0.01; q += w / 2)
          box(q, -0.3, 1.2, 0.2, 1.35, 0.2, 0x6a4a34)
        for (const y of [0.45, 0.92])
          box(0, y, 1.2, w * 2 + 0.2, 0.13, 0.12, 0x8a6246)
        for (const q of [-w * 0.5, w * 0.5]) {
          box(
            q,
            0.42,
            -0.5,
            1.9,
            0.13,
            0.6,
            0xc5203a,
            0xd8384a,
            PLAIN,
            0.1,
            SMOOTH,
          )
          box(
            q,
            0.6,
            -0.84,
            1.9,
            0.6,
            0.1,
            0xc5203a,
            0xd8384a,
            PLAIN,
            0.1,
            SMOOTH,
          )
          for (const o of [-0.8, 0.8])
            box(q + o, 0, -0.55, 0.12, 0.42, 0.5, ink)
        }
        box(w + 1, 0, 0, 0.24, 4.6, 0.24, ink, ink, PLAIN, 0, SMOOTH)
        box(w + 1, 4.4, 0, 0.6, 0.7, 0.6, 0xffe5aa, 0xffe5aa, LIGHT, 1)
        ring(-w - 1.2, 0, 0, 0.45, 0.45, 1, 0x3f6a5a, ink, 8)
      } else {
        // Three striped boards and a pair of red diamonds.
        for (const q of [-1, 1]) {
          const u = q * min(w, 3) * 0.6
          for (const o of [-0.7, 0.7])
            box(u + o, 0, 0, 0.12, 1.5, 0.12, steel, steel, PLAIN, 0, SMOOTH)
          for (const y of [0.45, 0.85, 1.25])
            for (let i = 0; i < 6; i++)
              box(
                u - 0.9 + i * 0.36,
                y,
                -0.09,
                0.361,
                0.24,
                0.07,
                (i + round(y * 3)) % 2 ? 0xe0384a : 0xfff1e2,
                0xfff1e2,
                PLAIN,
                0.45,
                SMOOTH,
              )
        }
        box(0, 0, 0.1, 0.1, 2.1, 0.1, steel, steel, PLAIN, 0, SMOOTH)
        for (let i = 0; i < 5; i++)
          box(
            0,
            1.6 + i * 0.18,
            0.02,
            0.9 - abs(i - 2) * 0.32,
            0.181,
            0.06,
            0xe0384a,
            0xe0384a,
            PLAIN,
            0.6,
            SMOOTH,
          )
      }
    }
  }

  // --------------------------------------------------- rocks along the water
  function rocks() {
    const wet = (x: number, z: number) => height(x, z) < -0.25,
      line: P2[] = []
    // Looks for the bank near where it was a step ago, and all the way across
    // every so often in case there is a point or a bay.
    const trace = (x0: number, x1: number, from: number, to: number) => {
      const way = to > from ? 1 : -1
      let was = 0,
        n = 0
      for (let x = x0; x <= x1; x += 1, n++) {
        let z = was && n % 9 ? was - way * 9 : from
        if (!wet(x, z)) z = from
        const big = was && n % 9 ? 0.6 : 3
        while ((to - z) * way > 0 && wet(x, z)) z += way * big
        if ((to - z) * way <= 0) {
          was = 0
          continue
        }
        for (let i = 0; i < 6 && !wet(x, z); i++) z -= way * 0.5
        const prev = line[line.length - 1]
        // Down the side of anything steep.
        if (prev && was && abs(z - prev[1]) > 1.5 && abs(z - prev[1]) < 60) {
          const m = floor(abs(z - prev[1]) / 1.1)
          for (let i = 1; i < m; i++)
            line.push([x, prev[1] + ((z - prev[1]) * i) / m])
        }
        line.push([x, z])
        was = z
      }
    }
    trace(-3190, 376, -950, -150)
    trace(226, 376, 822, 420)
    const tones = [0x4f5264, 0x5c5e70, 0x666472, 0x6c6468, 0x444860, 0x5e5a66]
    line.forEach(([x, z], i) => {
      // The Terrace has steps and the crew has an apron.
      if ((x > -1272 && x < -1188) || (x > -2328 && x < -2280)) return
      if (rand() < 0.08) return
      const n = rand() < 0.5 ? 2 : 1
      for (let j = 0; j < n; j++) {
        const u = x + rand() * 1.4 - 0.7,
          v = z + (z > 0 ? -1 : 1) * (rand() * 1.9 - 0.5 + j * 0.8),
          r = 0.28 + rand() * rand() * 0.72,
          up = height(u, v)
        // Only along the bottom of the bank.
        if (up > 1.7) continue
        const g = max(0, up) / LIFT,
          c = pick(tones),
          // Low enough to step over, so nobody is fenced off from the lake.
          h = 0.08 + r * 0.24 + rand() * 0.08
        place(u, v, rand() * PI, 0)
        ring(
          0,
          g - 0.16,
          0,
          r * 1.4,
          r * 0.74,
          0.16 + h,
          c,
          c,
          5 + floor(rand() * 3),
        )
      }
      // Tufts behind them, where the mower can't reach.
      if (i % 5 === 0 && rand() < 0.7) {
        const u = x + rand() * 2 - 1,
          v = z + (z > 0 ? -1 : 1) * (0.4 + rand() * 1.4),
          g = height(u, v)
        if (g > -0.3 && g < 2) {
          place(u, v, rand() * PI)
          for (let b = 0; b < 9; b++)
            box(
              rand() * 1.3 - 0.65,
              -0.1,
              rand() * 1.3 - 0.65,
              0.05 + rand() * 0.05,
              0.4 + rand() * 0.95,
              0.05 + rand() * 0.05,
              pick([0x2f4f30, 0x415a30, 0x565f36, 0x375434]),
              undefined,
              PLAIN,
              0,
              SMOOTH,
            )
        }
      }
    })
  }
}
