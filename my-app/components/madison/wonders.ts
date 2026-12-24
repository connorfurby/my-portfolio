// Everything that belongs to one scene and nowhere else: what swims, flies,
// grazes or lands in it, and how each of those is drawn.
import type { Theme } from "./themes"
const { sin, cos, PI, floor, abs, hypot, round, max, min, sqrt } = Math
type P2 = [number, number]
type Go = (t: number, o: number[]) => void
// The first new picture on the sheet. People come in sets of four steps, then
// things that stand on the ground, then things that float, swim or fly.
const FOLK = 128,
  LAND = 144,
  AIR = 176
export const W = {
  astronaut: FOLK,
  diver: FOLK + 4,
  ginger: FOLK + 8,
  gazer: FOLK + 12,
  mastodon: LAND,
  cat: LAND + 2,
  deer: LAND + 4,
  bison: LAND + 6,
  holstein: LAND + 8,
  jersey: LAND + 10,
  rover: LAND + 12,
  tent: LAND + 13,
  fire: LAND + 14,
  telescope: LAND + 16,
  prairie: LAND + 17,
  crane: LAND + 18,
  scarecrow: LAND + 20,
  hay: LAND + 21,
  cane: LAND + 22,
  gumdrop: LAND + 23,
  sunflower: LAND + 24,
  kelp: LAND + 25,
  coral: LAND + 27,
  parasol: LAND + 28,
  tractor: LAND + 29,
  chest: LAND + 30,
  flag: LAND + 31,
  minnow: AIR,
  perch: AIR + 2,
  jelly: AIR + 4,
  whale: AIR + 6,
  turtle: AIR + 8,
  lantern: AIR + 10,
  candle: AIR + 11,
  ghost: AIR + 12,
  witch: AIR + 14,
  sleigh: AIR + 16,
  drone: AIR + 17,
  ship: AIR + 18,
  packet: AIR + 19,
  butterfly: AIR + 20,
  banner: AIR + 22,
  flyer: AIR + 23,
  tube: AIR + 25,
  musky: AIR + 26,
}
export const SHEET = 26
// Who fills in for the people in a scene.
export const folk = {
  astronauts: W.astronaut,
  divers: W.diver,
  gingers: W.ginger,
  gazers: W.gazer,
  // The badger every other scene has a few of.
  buckys: 104,
}
const noise = (n: number) => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453
  return v - floor(v)
}
// A spot a share of the way along a line of points, off to one side.
function along(pts: P2[], q: number, side: number) {
  let total = 0
  const cut = pts.map((p, i) =>
    i ? (total += hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0,
  )
  const d = min(0.9999, max(0, q)) * total
  let i = 1
  while (i < pts.length - 1 && d > cut[i]) i++
  const [a, b] = pts[i - 1],
    [x, z] = pts[i],
    n = cut[i] - cut[i - 1] || 1,
    k = (d - cut[i - 1]) / n,
    dx = (x - a) / n,
    dz = (z - b) / n
  return [
    a + (x - a) * k - dz * side,
    b + (z - b) * k + dx * side,
    dx,
    dz,
    total,
  ]
}
// Pictures the drones make over the water, one letter for each light.
const shows = [
  [
    "1...1...1",
    "11.111.11",
    ".1.1.1.1.",
    ".111.111.",
    ".11...11.",
    "..1...1..",
  ],
  [
    "..1...1..",
    ".111.111.",
    "111111111",
    ".1111111.",
    "...111...",
    "....1....",
  ],
  [
    "....1....",
    "...111...",
    "..11111..",
    "..1.1.1..",
    "111111111",
    "1.1.1.1.1",
  ],
  [
    "....1....",
    "...11.1..",
    "..111.11.",
    ".1111.111",
    "....1....",
    ".1111111.",
  ],
].map((rows) => {
  const list: P2[] = []
  rows.forEach((row, j) =>
    row.split("").forEach((c, i) => {
      if (c === "1") list.push([i - 4, 2.5 - j])
    }),
  )
  return list
})
export type Ways = {
  add: (
    kind: number,
    size: number,
    go: Go,
    frames?: number,
    rate?: number,
  ) => void
  height: (x: number, z: number) => number
  // The streets and paths the two rides follow.
  state: P2[]
  square: P2[]
  avenue: P2[]
  langdon: P2[]
  terrace: P2[]
  hill: P2[]
  drive: P2[]
  shore: P2[]
  lake: P2[]
  willow: P2[]
  field: P2[]
  atrium: [number, number, number]
}
// Where cars drive, filled in once the streets are read. Nothing stands there.
export const carways: { half: number; line: P2[] }[] = []
const inLane = (x: number, z: number) =>
  carways.some(({ half, line }) =>
    line.some(([ax, az], i) => {
      if (!i) return false
      const [bx, bz] = line[i - 1],
        dx = bx - ax,
        dz = bz - az,
        t = max(
          0,
          min(
            1,
            ((x - ax) * dx + (z - az) * dz) / max(0.01, dx * dx + dz * dz),
          ),
        )
      return hypot(ax + dx * t - x, az + dz * t - z) < half + 1.6
    }),
  )
export function wonders(theme: Theme, ways: Ways) {
  const { add, height } = ways,
    { state, square, avenue, langdon, terrace, hill, drive, shore, willow } =
      ways,
    streets = [state, avenue, langdon, drive],
    all = [
      state,
      avenue,
      langdon,
      terrace,
      hill,
      drive,
      shore,
      willow,
      square,
      ways.lake,
    ]
  const ground = (x: number, z: number) => max(0.3, height(x, z) + 0.2)
  const still = (
    kind: number,
    size: number,
    x: number,
    z: number,
    y?: number,
    frames = 1,
    rate = 0,
  ) => {
    const h = y ?? ground(x, z),
      face = noise(x * 3 + z) > 0.5 ? 1 : -1
    add(
      kind,
      size,
      (_, o) => {
        o[0] = x
        o[1] = h
        o[2] = z
        o[3] = face
        o[4] = 0
      },
      frames,
      rate,
    )
  }
  // Standing about beside a path.
  const line = (
    kind: (i: number) => number,
    size: number,
    path: P2[],
    n: number,
    near: number,
    far: number,
  ) => {
    for (let i = 0; i < n; i++) {
      const [x, z] = along(
        path,
        (i + noise(i + n)) / n,
        (i % 2 ? 1 : -1) * (near + (far - near) * noise(i * 7 + near)),
      )
      if (height(x, z) > 0 && !inLane(x, z))
        still(kind(i), size * (0.85 + 0.3 * noise(i + 50)), x, z)
    }
  }
  // Walking down it, and back again.
  const herd = (
    kind: number,
    size: number,
    path: P2[],
    n: number,
    spread: number,
    speed: number,
    lead = 0,
  ) => {
    const L = along(path, 0, 0)[4]
    for (let i = 0; i < n; i++) {
      const from = (lead + (i + noise(i + size)) / n) * L * 2,
        side = (noise(i * 5 + n) - 0.5) * 2 * spread,
        big = size * (0.7 + 0.45 * noise(i * 3 + 1))
      add(
        kind,
        big,
        (t, o) => {
          const d = (from + t * speed) % (L * 2),
            back = d > L,
            [x, z, dx, dz] = along(path, (back ? L * 2 - d : d) / L, side)
          o[0] = x
          o[1] = ground(x, z)
          o[2] = z
          o[3] = back ? -dx : dx
          o[4] = back ? -dz : dz
        },
        2,
        1.6,
      )
    }
  }
  // Going round and round a point in the air or the water.
  const circle = (
    kind: number,
    size: number,
    x: number,
    y: number,
    z: number,
    r: number,
    speed: number,
    phase: number,
    frames = 1,
    rate = 0,
    sway = 1,
  ) =>
    add(
      kind,
      size,
      (t, o) => {
        const a = t * speed + phase
        o[0] = x + cos(a) * r
        o[1] = y + sin(t * 0.7 + phase * 3) * sway
        o[2] = z + sin(a) * r * 0.75
        o[3] = -sin(a) * Math.sign(speed)
        o[4] = cos(a) * Math.sign(speed)
      },
      frames,
      rate,
    )
  // A handful of spots spread over everywhere the camera goes.
  const over = (
    n: number,
    side: number,
    use: (x: number, z: number, i: number) => void,
  ) => {
    const share = all.map((p) => along(p, 0, 0)[4]),
      total = share.reduce((a, b) => a + b, 0)
    let i = 0
    all.forEach((path, k) => {
      const m = round((n * share[k]) / total)
      for (let j = 0; j < m; j++, i++) {
        const [x, z] = along(
          path,
          (j + noise(i)) / m,
          (noise(i * 3 + 2) - 0.5) * 2 * side,
        )
        use(x, z, i)
      }
    })
  }
  // Open water, in front of both skylines.
  const afloat = (
    n: number,
    use: (x: number, z: number, i: number) => void,
  ) => {
    for (let i = 0; i < n; i++) {
      const east = i % 2,
        x = east ? 40 + noise(i + 11) * 720 : -1830 + noise(i + 11) * 1240,
        z = east
          ? 1490 - (x - 60) * 0.92 - noise(i + 77) * 420
          : -400 - noise(i + 77) * 520
      if (height(x, z) <= 0) use(x, z, i)
    }
  }
  const [ax, ay, az] = ways.atrium

  switch (theme.id) {
    case "sunken": {
      over(150, 16, (x, z, i) => {
        // Schools keep together: each one is a dozen fish on the same loop.
        const y = ground(x, z) + 4 + noise(i + 5) * 26,
          speed = (i % 2 ? 1 : -1) * (0.09 + noise(i) * 0.1),
          kind = i % 3 ? W.minnow : W.perch
        for (let j = 0; j < 7; j++)
          circle(
            kind,
            i % 3 ? 2.2 : 3.4,
            x,
            y + (noise(i + j * 9) - 0.5) * 4,
            z,
            11 + noise(i * 2) * 12 + (noise(j + i) - 0.5) * 5,
            speed,
            i * 2 + j * 0.17,
            2,
            4,
          )
      })
      over(80, 26, (x, z, i) =>
        add(
          W.jelly,
          4 + noise(i) * 7,
          (t, o) => {
            const rise = ((t * 0.7 + i * 9) % 60) + 6
            o[0] = x + sin(t * 0.2 + i) * 5
            o[1] = ground(x, z) + rise + sin(t * 1.4 + i) * 0.7
            o[2] = z + cos(t * 0.17 + i) * 5
            o[3] = 1
            o[4] = 0
          },
          2,
          1.5,
        ),
      )
      for (const path of [
        state,
        avenue,
        langdon,
        hill,
        drive,
        terrace,
        shore,
        ways.lake,
      ])
        line(
          (i) => (i % 3 ? W.kelp + (i % 2) : W.coral),
          9,
          path,
          path === state || path === avenue ? 90 : 60,
          7.4,
          13,
        )
      for (const [x, y, z, r, q] of [
        [-40, 150, 60, 230, 0.035],
        [120, 96, 620, 160, -0.04],
        [-560, 92, 20, 120, 0.05],
        [-1420, 110, -120, 190, 0.045],
        [-1700, 96, 190, 150, -0.05],
        [-2322, 130, 521, 130, 0.06],
        [-2100, 96, -330, 150, 0.05],
        [-560, 80, -760, 130, 0.05],
      ])
        for (let i = 0; i < 2; i++)
          circle(
            W.whale,
            i ? 34 : 74,
            x,
            y - i * 9,
            z,
            r + i * 12,
            q,
            i * 0.28 * Math.sign(-q),
            2,
            0.7,
            5,
          )
      over(30, 10, (x, z, i) =>
        circle(
          W.turtle,
          5,
          x,
          ground(x, z) + 7 + (i % 5) * 3,
          z,
          16,
          0.12,
          i,
          2,
          1.4,
          1.5,
        ),
      )
      over(16, 6, (x, z, i) => i % 2 && still(W.chest, 3.4, x, z))
      // A few have found their way into Morgridge.
      for (let i = 0; i < 46; i++)
        circle(
          i % 3 ? W.minnow : W.perch,
          i % 3 ? 1.1 : 1.7,
          ax,
          ay + 3 + (i % 23) * 1.25,
          az,
          5 + noise(i) * 5,
          (i % 2 ? 1 : -1) * 0.22,
          i * 0.8,
          2,
          4,
          0.4,
        )
      break
    }
    case "mars": {
      herd(W.rover, 5.6, state, 5, 3, 3)
      herd(W.rover, 5.6, avenue, 9, 6, 4)
      herd(W.rover, 5.6, langdon, 5, 2.4, 3)
      herd(W.rover, 5, drive, 5, 2, 3)
      for (const path of all) line(() => W.flag, 7, path, 9, 8, 11)
      break
    }
    case "mainframe": {
      // Traffic is data now, and it travels in bursts.
      for (const path of streets) {
        const L = along(path, 0, 0)[4]
        for (let i = 0; i < 96; i++) {
          const burst = floor(i / 8),
            lane = ((burst % 4) - 1.5) * 2.6,
            way = burst % 2 ? 1 : -1
          add(W.packet, 2.1, (t, o) => {
            const d =
                (noise(burst) * L +
                  (i % 8) * 4.4 +
                  t * (26 + (burst % 3) * 9)) %
                L,
              [x, z, dx, dz] = along(path, (way > 0 ? d : L - d) / L, lane)
            o[0] = x
            o[1] = ground(x, z) + 0.7
            o[2] = z
            o[3] = dx * way
            o[4] = dz * way
          })
        }
      }
      over(120, 22, (x, z, i) =>
        add(W.packet, 1.6 + noise(i) * 2, (t, o) => {
          o[0] = x
          o[1] = ground(x, z) + ((t * (6 + noise(i + 3) * 10) + i * 13) % 90)
          o[2] = z
          o[3] = 1
          o[4] = 0
        }),
      )
      break
    }
    case "prairie": {
      for (const path of all) {
        const long = along(path, 0, 0)[4]
        line(
          (i) => (i % 5 ? W.prairie : W.sunflower),
          2.6,
          path,
          round(long / 3.4),
          1.2,
          11,
        )
        herd(W.deer, 4, path, max(3, round(long / 90)), 7, 0.9)
      }
      herd(W.bison, 5.4, state, 16, 5, 0.7)
      herd(W.bison, 5.4, avenue, 24, 8, 0.8)
      herd(W.bison, 5.4, ways.field, 22, 22, 0.6)
      line((i) => W.crane + (i % 2), 4.2, hill, 26, 9, 34)
      line((i) => W.crane + (i % 2), 4.2, terrace, 16, 3, 9)
      line((i) => W.crane + (i % 2), 4.2, shore, 16, 3, 8)
      // Cranes come over in long lines, calling.
      for (let f = 0; f < 8; f++)
        for (let i = 0; i < 9; i++) {
          const [x, y, z] = [
            [200, 120, 700],
            [-300, 74, 20],
            [-900, 70, -60],
            [-1450, 88, -90],
            [-1700, 76, 150],
            [-2322, 110, 500],
            [-2200, 84, -240],
            [-600, 70, -420],
          ][f]
          add(
            W.flyer,
            7,
            (t, o) => {
              const d = ((t * 12 + f * 90) % 700) - 350
              o[0] = x - d * 0.8 + i * 6
              o[1] = y + abs(i - 4) * -1.6 + sin(t + i) * 0.7
              o[2] = z + d * 0.5 + i * 5 + abs(i - 4) * 4
              o[3] = -0.8
              o[4] = 0.5
            },
            2,
            2.4,
          )
        }
      for (let i = 0; i < 12; i++)
        circle(W.butterfly, 0.7, ax, ay + 2 + i, az, 6, 0.2, i, 2, 6)
      break
    }
    case "mastodon": {
      herd(W.mastodon, 13, hill, 7, 12, 0.9)
      herd(W.mastodon, 12, state, 11, 3.4, 1)
      herd(W.mastodon, 12, avenue, 14, 6, 1.1)
      herd(W.mastodon, 11, langdon, 8, 3, 0.9)
      herd(W.mastodon, 12, drive, 9, 3, 1)
      herd(W.mastodon, 11, willow, 4, 3, 0.8)
      herd(W.mastodon, 14, ways.field, 9, 20, 0.8)
      herd(W.cat, 4.6, state, 5, 7, 2.4, 0.3)
      herd(W.cat, 4.6, hill, 5, 20, 2, 0.2)
      herd(W.cat, 4.6, drive, 6, 6, 2.2, 0.6)
      for (const path of all) line(() => W.fire, 4, path, 6, 8, 11)
      break
    }
    case "eclipse":
      over(110, 9, (x, z, i) => still(W.gazer, 3.1, x + (i % 3), z))
      line(() => W.telescope, 3.4, hill, 16, 6, 24)
      line(() => W.telescope, 3.4, terrace, 9, 2, 8)
      line(() => W.telescope, 3.4, square, 14, 6, 14)
      break
    case "lanterns": {
      const rising = (x: number, z: number, i: number) => {
        const top = 130 + noise(i + 9) * 90,
          pace = 1.5 + noise(i + 4) * 1.4
        add(W.lantern, 3.4 + noise(i) * 1.6, (t, o) => {
          const up = (t * pace + noise(i * 5) * top) % top
          o[0] = x + sin(up * 0.05 + i) * 7 + up * 0.16
          o[1] = ground(x, z) + 3 + up
          o[2] = z + cos(up * 0.04 + i) * 6
          o[3] = 1
          o[4] = 0
        })
      }
      over(1250, 20, rising)
      afloat(520, rising)
      afloat(1300, (x, z, i) =>
        add(W.candle, 3, (t, o) => {
          o[0] = x + sin(t * 0.12 + i) * 6
          o[1] = 0.15
          o[2] = z + cos(t * 0.1 + i * 2) * 5
          o[3] = 1
          o[4] = 0
        }),
      )
      break
    }
    case "gingerbread":
      for (const path of all) {
        const long = along(path, 0, 0)[4]
        line(
          (i) => (i % 3 ? W.gumdrop : W.cane),
          4.6,
          path,
          round(long / 12),
          8,
          10.5,
        )
      }
      break
    case "blackout":
      line(() => W.telescope, 3.4, hill, 26, 6, 32)
      line(() => W.telescope, 3.4, terrace, 14, 2, 8)
      line(() => W.telescope, 3.4, drive, 18, 7, 11)
      line(() => W.fire, 3.6, hill, 6, 10, 28)
      line(() => W.fire, 3.6, shore, 9, 5, 9)
      line(() => W.fire, 3.6, ways.lake, 9, 4, 8)
      line(() => W.telescope, 3.4, ways.lake, 12, 4, 9)
      line(() => W.fire, 3.6, terrace, 6, 3, 9)
      line(() => W.fire, 3.2, langdon, 12, 9, 12)
      line(() => W.fire, 3.2, state, 8, 6, 8)
      break
    case "cows": {
      for (const path of all) {
        const long = along(path, 0, 0)[4]
        herd(W.holstein, 4.6, path, round(long / 13), 6, 0.55)
        herd(W.jersey, 4.3, path, round(long / 42), 6, 0.5, 0.4)
        line(
          (i) => (i % 4 ? W.sunflower : W.hay),
          4,
          path,
          round(long / 22),
          8,
          11,
        )
      }
      herd(W.holstein, 4.6, ways.field, 46, 24, 0.5)
      for (const path of streets) herd(W.tractor, 6, path, 4, 3, 2.4)
      break
    }
    case "ufo": {
      // Beamed aboard, a cow at a time.
      for (const [x, z, top] of saucers
        .map(({ at }) => at)
        .map((a) => [a[0], a[2], a[1]]))
        for (let i = 0; i < 6; i++)
          add(i % 3 ? W.holstein : W.jersey, 5.4, (t, o) => {
            const low = ground(x, z),
              up = ((t * 5 + i * 17) % (top - low)) / (top - low)
            o[0] = x + sin(t * 0.9 + i) * 9 * (1 - up)
            o[1] = low + up * (top - low)
            o[2] = z + cos(t * 0.8 + i * 2) * 9 * (1 - up)
            o[3] = sin(t * 1.4 + i)
            o[4] = 0
          })
      herd(W.holstein, 4.6, hill, 26, 24, 0.5)
      herd(W.holstein, 4.6, state, 14, 5, 0.6)
      herd(W.holstein, 4.6, langdon, 10, 5, 0.6)
      break
    }
    case "bozho":
      afloat(26, (x, z, i) =>
        circle(
          W.musky,
          11,
          x,
          -0.6,
          z,
          26,
          (i % 2 ? 1 : -1) * 0.12,
          i,
          2,
          2,
          0.8,
        ),
      )
      over(60, 9, (x, z, i) => i % 2 && still(W.fire, 3, x, z))
      break
    // ------------------------------------------------ the first twelve scenes
    case "holidays":
      for (const [x, y, z, r, q] of [
        [60, 190, 420, 300, 0.07],
        [-560, 104, -10, 210, 0.09],
        [-1500, 120, -60, 230, 0.08],
        [-1900, 112, 170, 190, -0.09],
        [-2380, 150, 470, 170, 0.1],
      ])
        circle(W.sleigh, 46, x, y, z, r, q, 0, 1, 0, 5)
      line(() => W.cane, 4, state, 60, 5.6, 6.4)
      break
    case "fall":
      for (const path of [
        hill,
        langdon,
        drive,
        terrace,
        shore,
        willow,
        ways.lake,
      ])
        line((i) => (i % 5 ? W.hay : W.scarecrow), 3.6, path, 18, 8, 12)
      over(70, 14, (x, z, i) =>
        circle(
          W.flyer,
          5.6,
          x,
          46 + (i % 6) * 7,
          z,
          60,
          0.12,
          i * 0.13,
          2,
          2.6,
        ),
      )
      break
    case "halloween":
      over(130, 14, (x, z, i) =>
        add(
          W.ghost,
          4 + noise(i) * 2.4,
          (t, o) => {
            const a = t * 0.25 + i
            o[0] = x + sin(a) * 8
            o[1] = ground(x, z) + 3 + noise(i + 3) * 11 + sin(t * 1.3 + i) * 1.2
            o[2] = z + cos(a * 0.8) * 8
            o[3] = cos(a)
            o[4] = 0
          },
          2,
          1.6,
        ),
      )
      over(26, 10, (x, z, i) =>
        circle(
          W.witch,
          8,
          x,
          34 + (i % 5) * 9,
          z,
          70,
          (i % 2 ? 1 : -1) * 0.2,
          i,
          2,
          2,
          4,
        ),
      )
      break
    case "spring":
      over(300, 10, (x, z, i) =>
        circle(
          W.butterfly,
          0.9 + noise(i) * 0.7,
          x,
          ground(x, z) + 1.4 + noise(i + 2) * 5,
          z,
          4,
          0.5,
          i,
          2,
          7,
          0.9,
        ),
      )
      for (const path of [hill, langdon, drive, terrace])
        line((i) => W.crane + (i % 2), 4, path, 7, 10, 16)
      break
    case "summer":
      line(() => W.parasol, 4.6, terrace, 26, 2, 12)
      line(() => W.parasol, 4.6, hill, 30, 9, 36)
      line(() => W.sunflower, 3, langdon, 60, 8.6, 11)
      line(() => W.sunflower, 3, drive, 50, 8, 10)
      afloat(170, (x, z, i) =>
        circle(W.tube, 2.8, x, 0, z, 3, 0.2, i, 1, 0, 0.15),
      )
      for (const [x, y, z, r] of [
        [100, 150, 500, 300],
        [-700, 86, 0, 210],
        [-1500, 100, -100, 230],
        [-2100, 120, 300, 260],
      ])
        circle(W.banner, 46, x, y, z, r, 0.09, 0, 1, 0, 3)
      break
    case "fireworks": {
      // Lights that fly in formation, and change their minds.
      for (const [cx, cy, cz, dx, dz, s] of [
        [150, 128, 760, 0.9, -0.42, 15],
        [-1540, 150, -520, 0.6, -0.8, 15],
        [-420, 130, -30, 0, 1, 10],
        [-1990, 120, 160, 0, 1, 11],
        [-560, 96, -900, 0.5, 0.86, 13],
      ])
        for (let i = 0; i < 128; i++)
          add(W.drone, s * 0.34, (t, o) => {
            const beat = t / 8 + cx * 0.01,
              n = floor(beat),
              k = min(1, max(0, (beat - n - 0.66) / 0.34)),
              e = k * k * (3 - 2 * k),
              spot = (m: number) => {
                const list = shows[((m % 4) + 4) % 4],
                  p = list[i % list.length],
                  q = floor(i / list.length) % 4
                return [
                  p[0] + ((q % 2) - 0.5) * 0.5,
                  p[1] + ((q >> 1) - 0.5) * 0.5,
                ]
              },
              a = spot(n),
              b = spot(n + 1),
              u = a[0] + (b[0] - a[0]) * e,
              v = a[1] + (b[1] - a[1]) * e + sin(e * PI) * sin(i) * 2
            o[0] = cx + dx * u * s
            o[1] = cy + v * s
            o[2] = cz + dz * u * s + sin(e * PI) * cos(i * 2) * s
            o[3] = 1
            o[4] = 0
          })
      break
    }
    case "fog":
      // Something tall-masted that never quite arrives.
      for (const [x, z, r] of [
        [260, 1000, 130],
        [-1330, -470, 120],
        [-760, -640, 130],
        [-2760, -640, 110],
      ])
        circle(W.ship, 64, x, -1, z, r, 0.03, x, 1, 0, 0.7)
      for (const path of [terrace, shore, willow, hill, ways.lake])
        line((i) => W.crane + (i % 2), 4.4, path, 16, 4, 14)
      break
    case "aurora":
      line(() => W.tent, 5, hill, 22, 8, 32)
      line(() => W.tent, 5, shore, 12, 5, 11)
      line(() => W.tent, 5, ways.lake, 12, 4, 10)
      line(() => W.fire, 3.6, ways.lake, 8, 4, 8)
      line(() => W.tent, 5, drive, 14, 9, 13)
      line(() => W.tent, 5, terrace, 9, 3, 11)
      line(() => W.fire, 3.6, hill, 12, 6, 28)
      line(() => W.fire, 3.6, shore, 9, 4, 9)
      line(() => W.fire, 3.6, drive, 10, 8, 11)
      break
    case "gameday":
      for (const [x, y, z, r] of [
        [120, 160, 560, 320],
        [-560, 90, 0, 190],
        [-1500, 100, 0, 240],
        [-2200, 128, 420, 230],
      ])
        circle(W.banner, 46, x, y, z, r, 0.1, 0, 1, 0, 3)
      break
  }
}
// Where the visitors are parked: middle, then how wide.
export const saucers: { at: [number, number, number]; wide: number }[] = [
  { at: [0, 196, 0], wide: 74 },
  { at: [190, 150, 760], wide: 46 },
  { at: [-560, 74, -11], wide: 22 },
  { at: [-1204, 82, -70], wide: 27 },
  { at: [-1500, 96, -84], wide: 30 },
  { at: [-1700, 74, 150], wide: 24 },
  { at: [-2322, 122, 521], wide: 44 },
  { at: [-700, 72, -190], wide: 22 },
  { at: [-2060, 100, -215], wide: 28 },
  { at: [-2790, 74, -300], wide: 22 },
  { at: [-540, 84, -780], wide: 30 },
]

type Fine = (x: number, y: number, w: number, h: number, color: string) => void
type Prop = (n: number, draw: (x: number, y: number) => void) => void
// Everything below is drawn in half units from the feet up: 64 wide, 80 tall.
export function paintWonders(prop: Prop, fine: Fine) {
  type Dab = (x: number, y: number, w: number, h: number, c: string) => void
  type Oval = (x: number, y: number, rx: number, ry: number, c: string) => void
  const draw = (n: number, art: (u: Dab, e: Oval) => void) =>
    prop(n, (x, y) => {
      const u: Dab = (a, b, w, h, c) =>
        fine(x + a / 2, y - (b + h) / 2, w / 2, h / 2, c)
      art(u, (cx, cy, rx, ry, c) => {
        for (let j = -floor(ry); j <= ry; j++) {
          const w = rx * sqrt(max(0, 1 - (j / (ry + 0.5)) ** 2))
          if (w > 0.4) u(round(cx - w), cy + j, round(w * 2), 1, c)
        }
      })
    })
  const two = (n: number, art: (u: Dab, e: Oval, f: number) => void) => {
    for (const f of [0, 1]) draw(n + f, (u, e) => art(u, e, f))
  }
  const ink = "#18163c"
  // ------------------------------------------------------------------ people
  for (let f = 0; f < 4; f++) {
    const swing = [6, 1, -5, 1][f],
      lift = [0, 4, 0, 4][f],
      b = f % 2
    const legs = (u: Dab, tone: string, shoe: string, w = 8) => {
      u(-5 - swing, f === 1 ? lift : 0, w, 26, tone)
      u(-3 + swing, f === 3 ? lift : 0, w, 26, tone)
      u(-6 - swing, f === 1 ? lift : 0, w + 3, 5, shoe)
      u(-4 + swing, f === 3 ? lift : 0, w + 3, 5, shoe)
    }
    draw(W.astronaut + f, (u, e) => {
      legs(u, "#d7cfe6", "#8f88a0", 10)
      u(-19, 26 + b, 10, 28, "#b0a6c4")
      u(-18, 48 + b, 8, 3, "#e0384a")
      u(-11, 24 + b, 22, 28, "#ffffff")
      u(-11, 24 + b, 5, 28, "#d7cfe6")
      u(-11, 34 + b, 22, 2, "#e0384a")
      u(-3, 40 + b, 9, 6, "#5a62a8")
      u(-1, 42 + b, 2, 2, "#ffc531")
      u(3, 42 + b, 2, 2, "#e0384a")
      u(-2 + swing, 26 + b, 8, 16, "#f2edf8")
      u(-1 + swing, 23 + b, 7, 5, "#e0384a")
      e(1, 62 + b, 12, 12, "#ffffff")
      e(4, 62 + b, 9, 8, "#f9a03c")
      e(5, 62 + b, 7, 6, "#c75a2c")
      u(6, 65 + b, 5, 2, "#ffe5aa")
    })
    draw(W.diver + f, (u, e) => {
      legs(u, "#1f2a4a", "#ffc531", 8)
      u(4 + swing, f === 3 ? lift : 0, 7, 3, "#ffc531")
      u(3 - swing, f === 1 ? lift : 0, 7, 3, "#ffc531")
      u(-18, 28 + b, 8, 25, "#ffc531")
      u(-17, 52 + b, 5, 4, "#8f88a0")
      u(-9, 24 + b, 19, 28, "#22406a")
      u(-9, 24 + b, 5, 28, "#1f2a4a")
      u(-2, 24 + b, 2, 28, "#ff6d62")
      u(-9, 31 + b, 19, 3, "#18163c")
      u(-4 + swing, 28 + b, 6, 14, "#22406a")
      e(1, 60 + b, 9, 9, "#22406a")
      u(0, 54 + b, 10, 13, "#ffb284")
      u(0, 58 + b, 12, 7, "#5ff2ec")
      u(9, 58 + b, 3, 7, "#bed7ff")
      u(6, 52 + b, 6, 5, "#18163c")
    })
    draw(W.ginger + f, (u, e) => {
      const dough = "#c4763c",
        dark = "#a35a2c",
        ice = "#fff6ec"
      u(-7 - swing, f === 1 ? lift : 0, 11, 28, dark)
      u(-4 + swing, f === 3 ? lift : 0, 11, 28, dough)
      u(-7 - swing, (f === 1 ? lift : 0) + 7, 11, 2, ice)
      u(-4 + swing, (f === 3 ? lift : 0) + 7, 11, 2, ice)
      e(0, 38 + b, 13, 15, dough)
      u(-20, 40 + b, 40, 9, dough)
      u(-18, 40 + b, 2, 9, ice)
      u(16, 40 + b, 2, 9, ice)
      e(1, 62 + b, 14, 13, dough)
      u(-6, 63 + b, 4, 5, ice)
      u(5, 63 + b, 4, 5, ice)
      u(-5, 57 + b, 13, 2, "#e0384a")
      u(-1, 44 + b, 4, 4, "#e0384a")
      u(-1, 36 + b, 4, 4, "#5fae72")
      u(-10, 50 + b, 21, 3, "#e0384a")
    })
    // Chin up, card glasses on, one arm pointing.
    draw(W.gazer + f, (u) => {
      legs(u, "#0000ff", "#302242")
      u(-9, 26, 18, 26, "#ff00ff")
      u(-9, 26, 5, 26, "#c800c8")
      u(-7, 54, 14, 13, "#00ff00")
      u(-10, 56, 6, 14, "#00ffff")
      u(-9, 65, 14, 5, "#00ffff")
      u(-1, 61, 10, 5, "#ffffff")
      u(1, 62, 3, 3, ink)
      u(6, 62, 3, 3, ink)
      u(5, 44, 6, 14, "#ff00ff")
      u(9, 56, 5, 14, "#ff00ff")
      u(11, 69, 5, 6, "#00ff00")
    })
  }
  // ------------------------------------------------------------------- beasts
  two(W.mastodon, (u, e, f) => {
    const s = f ? 2 : -2,
      a = "#6e4636",
      b = "#8f5f45",
      c = "#4e3030"
    for (const [x, d] of [
      [-22, s],
      [-13, -s],
      [2, s],
      [11, -s],
    ])
      u(x + d, 0, 9, 24, x % 2 ? a : c)
    e(-6, 34, 24, 17, a)
    e(-8, 41, 19, 11, b)
    e(16, 46, 13, 13, a)
    e(16, 52, 9, 7, b)
    u(8, 40, 7, 13, c)
    for (let i = 0; i < 12; i++)
      u(-28 + i * 4, 14 + (i % 3) * 2, 2, 9, i % 2 ? c : a)
    u(24, 22 - f * 2, 6, 24, a)
    u(25, 14 - f * 2, 5, 10, b)
    u(27, 11 - f * 2, 4, 5, a)
    u(20, 32, 10, 3, "#fff6e0")
    u(28, 34, 3, 6, "#fff6e0")
    u(20, 48, 3, 3, ink)
    u(-31, 28, 3, 14, c)
  })
  two(W.cat, (u, e, f) => {
    const s = f ? 5 : -3,
      a = "#cc9175",
      b = "#a3676e"
    for (const [x, d] of [
      [-18, s],
      [-13, -s],
      [6, s],
      [11, -s],
    ])
      u(x + d, 0, 6, 16, x % 2 ? a : b)
    e(-3, 23, 20, 10, a)
    u(-17, 16, 30, 4, "#ffdaab")
    e(17, 32, 9, 8, a)
    u(11, 38, 4, 5, b)
    u(20, 32, 3, 3, ink)
    u(22, 26, 6, 5, "#ffdaab")
    u(21, 17, 2, 10, "#ffffff")
    u(25, 17, 2, 10, "#ffffff")
    u(-28, 24 + f * 3, 9, 4, a)
  })
  two(W.deer, (u, e, f) => {
    const s = f ? 4 : -3,
      a = "#b07a4e",
      b = "#8a5a3e"
    for (const [x, d] of [
      [-13, s],
      [-9, -s],
      [5, s],
      [9, -s],
    ])
      u(x + d, 0, 3, 22, x % 2 ? a : b)
    e(-1, 28, 15, 8, a)
    u(-12, 21, 24, 3, "#ffdaab")
    u(-18, 28, 4, 7, "#ffffff")
    u(9, 32, 7, 16, a)
    e(16, 49, 7, 5, a)
    u(20, 45, 6, 5, b)
    u(17, 50, 2, 2, ink)
    u(8, 52, 5, 3, b)
    for (const q of [9, 16]) {
      u(q, 55, 2, 13, "#ffe5c4")
      u(q - 4, 62, 5, 2, "#ffe5c4")
      u(q + 1, 58, 5, 2, "#ffe5c4")
      u(q - 4, 63, 2, 5, "#ffe5c4")
      u(q + 5, 58, 2, 6, "#ffe5c4")
    }
  })
  two(W.bison, (u, e, f) => {
    const s = f ? 2 : -2,
      a = "#6e4636",
      b = "#3a2532"
    for (const [x, d] of [
      [-21, s],
      [-15, -s],
      [5, s],
      [11, -s],
    ])
      u(x + d, 0, 6, 14, b)
    e(-7, 24, 20, 12, "#8f5f45")
    e(7, 30, 16, 17, a)
    e(19, 23, 10, 11, b)
    u(15, 6, 7, 10, b)
    u(14, 35, 3, 7, "#fff6e0")
    u(24, 34, 3, 6, "#fff6e0")
    u(23, 25, 2, 2, "#fff6e0")
    u(-29, 18 + f, 3, 12, b)
  })
  const cow = (n: number, hide: string, patch: string, shade: string) =>
    two(n, (u, e, f) => {
      const s = f ? 2 : -2
      for (const [x, d] of [
        [-19, s],
        [-13, -s],
        [6, s],
        [12, -s],
      ])
        u(x + d, 0, 5, 16, x % 2 ? hide : shade)
      u(-8, 11, 9, 5, "#ffb4c0")
      u(-22, 15, 38, 20, hide)
      u(-20, 35, 34, 2, hide)
      u(-22, 15, 38, 3, shade)
      e(-13, 29, 7, 6, patch)
      e(5, 25, 6, 5, patch)
      u(-4, 32, 8, 5, patch)
      e(20, 36, 8, 7, hide)
      e(17, 40, 5, 4, patch)
      u(23, 29, 8, 7, "#ffb4c0")
      u(28, 31, 2, 2, "#a3676e")
      u(20, 38, 2, 3, ink)
      u(10, 39, 6, 3, patch)
      u(16, 44, 2, 4, "#fff6e0")
      u(24, 43, 2, 4, "#fff6e0")
      u(-25, 16 + f * 2, 2, 18, shade)
      u(-26, 13 + f * 2, 4, 5, patch)
      u(16, 25, 5, 5, "#ffc531")
    })
  cow(W.holstein, "#ffffff", "#231a37", "#cfc6dc")
  cow(W.jersey, "#d89a62", "#a86a40", "#b07a4e")
  // -------------------------------------------------------- things on the ground
  draw(W.rover, (u) => {
    for (const x of [-26, -7, 13]) {
      u(x, 0, 13, 11, ink)
      u(x + 4, 3, 5, 5, "#8f88a0")
    }
    u(-23, 11, 46, 5, "#8f88a0")
    u(-20, 16, 40, 12, "#ffffff")
    u(-20, 16, 40, 3, "#d7cfe6")
    u(-18, 28, 20, 3, "#5a62a8")
    u(-10, 21, 6, 5, "#e0384a")
    u(12, 28, 3, 24, "#d7cfe6")
    u(7, 50, 14, 8, "#ffffff")
    u(18, 52, 4, 4, ink)
    u(-20, 28, 2, 26, "#8f88a0")
    u(-23, 52, 8, 3, "#ffc531")
  })
  draw(W.tent, (u) => {
    for (let j = 0; j < 40; j++) {
      const w = 28 * (1 - j / 41)
      u(-w, j, w * 2, 1, j % 9 === 0 ? "#b84a41" : "#f9772f")
      u(
        -w * 0.32,
        j,
        w * 0.64,
        j < 30 ? 1 : 0.01,
        j < 30 ? "#ffe5aa" : "#f9772f",
      )
    }
    u(-1, 0, 2, 30, "#b84a41")
  })
  two(W.fire, (u, e, f) => {
    u(-15, 0, 30, 5, "#6e4636")
    u(-11, 3, 24, 4, "#4e3030")
    e(0, 15, 11, 13, "#e0384a")
    e(f ? 2 : -2, 16, 8, 13, "#f9772f")
    u(f ? 1 : -5, 22, 5, 14, "#f9772f")
    e(f ? -1 : 1, 11, 5, 8, "#ffc531")
    u(-2, 6, 5, 7, "#fff6c6")
    u(f ? 9 : -11, 36, 2, 2, "#ffb36a")
    u(f ? -6 : 7, 44, 2, 2, "#f9772f")
  })
  draw(W.telescope, (u) => {
    for (let i = 0; i < 26; i++) {
      u(-10 + i * 0.36, i, 2, 1, "#8f88a0")
      u(9 - i * 0.36, i, 2, 1, "#8f88a0")
    }
    u(-1, 0, 2, 28, "#a49db2")
    for (let i = 0; i < 30; i++)
      u(-12 + i * 0.8, 24 + i * 0.9, 7, 7, i > 25 ? "#5a62a8" : "#ffffff")
    u(-16, 22, 7, 5, ink)
  })
  draw(W.prairie, (u) => {
    for (let i = 0; i < 26; i++) {
      const x = -29 + i * 2.3,
        h = 20 + noise(i * 3 + 1) * 38
      u(x, 0, 2, h, ["#4d8a4e", "#7ca64c", "#a8b25a"][i % 3])
      if (i % 3 === 0) {
        u(x - 3, h, 8, 3, ["#ffc531", "#c98ae0", "#ffffff"][(i / 3) % 3])
        u(x - 1, h + 2, 4, 4, "#72455f")
      } else if (i % 3 === 1) u(x, h, 2, 8, "#d8c27a")
    }
  })
  two(W.crane, (u, e, f) => {
    u(-2, 0, 2, 28, "#302242")
    u(4 - f * 3, f * 6, 2, 28 - f * 6, "#302242")
    e(-2, 34, 15, 8, "#a49db2")
    u(-19, 27, 10, 10, "#8f88a0")
    const low = f * 20
    u(9, 36 - low * 0.3, 4, 26 - low * 0.9, "#b8b0c8")
    e(13, 62 - low, 5, 4, "#b8b0c8")
    u(10, 64 - low, 7, 3, "#e0384a")
    u(17, 61 - low, 11, 2, "#302242")
  })
  draw(W.scarecrow, (u, e) => {
    u(-1, 0, 3, 50, "#6e4636")
    u(-25, 40, 50, 3, "#6e4636")
    u(-10, 22, 21, 23, "#b84a41")
    for (let i = 0; i < 4; i++) u(-10 + i * 6, 22, 1, 23, "#8c2f44")
    u(-23, 37, 46, 8, "#b84a41")
    for (const x of [-27, 21]) u(x, 34, 6, 10, "#ffd97a")
    e(0, 54, 9, 9, "#ffdaab")
    u(-5, 54, 3, 3, ink)
    u(3, 54, 3, 3, ink)
    u(-13, 61, 27, 3, "#72455f")
    u(-7, 64, 15, 9, "#72455f")
  })
  draw(W.hay, (u, e) => {
    e(0, 22, 26, 21, "#e0b04c")
    e(0, 22, 20, 16, "#ffd97a")
    e(0, 22, 14, 11, "#e0b04c")
    e(0, 22, 8, 6, "#ffd97a")
    u(-27, 0, 54, 3, "#b07a3c")
  })
  draw(W.cane, (u) => {
    for (let j = 0; j < 60; j++)
      u(-9, j, 8, 1, (j + 60) % 14 < 7 ? "#e0384a" : "#ffffff")
    for (let i = 0; i <= 26; i++) {
      const a = PI - (i / 26) * PI
      u(
        3 + cos(a) * 12 - 4,
        60 + sin(a) * 13,
        8,
        5,
        floor(i / 4) % 2 ? "#ffffff" : "#e0384a",
      )
    }
    u(11, 50, 8, 11, "#ffffff")
  })
  draw(W.gumdrop, (u, e) => {
    u(-25, 0, 50, 4, "#ffffff")
    for (let i = 0; i < 3; i++) {
      const x = [-13, 13, 0][i],
        [a, b] = [
          ["#e0384a", "#ff8f9c"],
          ["#5fae72", "#a8e0a0"],
          ["#ffc531", "#ffe99a"],
        ][i]
      const y = i === 2 ? 24 : 12
      e(x, y, 12, 14, a)
      u(x - 12, y - 11, 24, 10, a)
      e(x - 3, y + 5, 4, 4, b)
      for (let k = 0; k < 7; k++)
        u(x - 9 + ((k * 7) % 18), y - 8 + ((k * 5) % 17), 1, 1, "#ffffff")
    }
  })
  draw(W.sunflower, (u, e) => {
    for (const [x, h] of [
      [-16, 46],
      [2, 62],
      [18, 40],
    ]) {
      u(x, 0, 3, h, "#4d8a4e")
      u(x - 7, h * 0.4, 8, 4, "#7ca64c")
      u(x + 2, h * 0.55, 8, 4, "#7ca64c")
      e(x + 1, h, 11, 11, "#ffc531")
      e(x + 1, h, 7, 7, "#f9a03c")
      e(x + 1, h, 5, 5, "#6e4636")
    }
  })
  two(W.kelp, (u, e, f) => {
    for (const [x, h, k] of [
      [-18, 60, 0],
      [-4, 78, 2],
      [13, 66, 4],
    ])
      for (let j = 0; j < h; j++) {
        const s = sin(j * 0.13 + k + f * 1.1) * (j * 0.09)
        u(x + s, j, 4, 1, "#2f7a5a")
        if (j % 9 < 5)
          u(x + s + (floor(j / 9) % 2 ? 4 : -7), j, 7, 1, "#5fae72")
      }
  })
  draw(W.coral, (u, e) => {
    for (const [x, h, c] of [
      [-20, 26, "#ff6d62"],
      [-11, 38, "#ff8f7a"],
      [0, 24, "#c98ae0"],
      [10, 34, "#ffb36a"],
      [19, 20, "#ff6d62"],
    ] as [number, number, string][]) {
      u(x, 0, 5, h, c)
      e(x + 2, h, 5, 4, c)
      u(x - 5, h * 0.5, 6, 3, c)
      u(x - 6, h * 0.5, 3, 9, c)
      u(x + 4, h * 0.6, 7, 3, c)
      u(x + 8, h * 0.6, 3, 8, c)
    }
  })
  draw(W.parasol, (u) => {
    u(-1, 0, 3, 60, "#d7cfe6")
    for (let j = 0; j < 17; j++) {
      const w = 31 * sqrt(1 - (j / 17.5) ** 2)
      for (let i = 0; i < 6; i++)
        u(
          -w + (i * w) / 3,
          50 + j,
          w / 3 + 0.6,
          1,
          i % 2 ? "#ffffff" : "#e0384a",
        )
    }
    u(-24, 0, 38, 4, "#5fc0c8")
    u(-22, 4, 24, 5, "#ffb284")
    u(-28, 4, 8, 8, "#ffb284")
    u(-14, 4, 9, 6, "#5a62a8")
  })
  draw(W.tractor, (u, e) => {
    e(-13, 15, 15, 15, ink)
    e(-13, 15, 8, 8, "#ffc531")
    e(18, 9, 9, 9, ink)
    e(18, 9, 4, 4, "#ffc531")
    u(-8, 18, 34, 14, "#3f8a5e")
    u(-8, 28, 34, 4, "#5fae72")
    u(-18, 28, 16, 6, "#3f8a5e")
    u(-18, 34, 2, 26, "#302242")
    u(-2, 32, 2, 28, "#302242")
    u(-21, 60, 24, 4, "#3f8a5e")
    u(16, 32, 3, 14, "#302242")
    u(-13, 36, 9, 12, "#b84a41")
    u(-12, 48, 7, 8, "#ffb284")
  })
  draw(W.chest, (u, e) => {
    u(-20, 0, 40, 16, "#8a5a3e")
    u(-20, 14, 40, 3, "#ffc531")
    u(-20, 26, 40, 11, "#6e4636")
    e(0, 18, 17, 7, "#ffc531")
    u(-10, 22, 3, 3, "#ffffff")
    u(6, 20, 4, 4, "#ff6d62")
    u(-3, 6, 7, 9, "#ffc531")
    u(-20, 0, 3, 16, "#ffc531")
    u(17, 0, 3, 16, "#ffc531")
  })
  draw(W.flag, (u) => {
    u(-14, 0, 3, 78, "#d7cfe6")
    u(-11, 52, 38, 24, "#e0384a")
    u(-11, 52, 38, 3, "#b8283a")
    const w = ["1.....1", "1..1..1", "1.111.1", "111.111", ".1...1."]
    w.forEach((row, j) =>
      row.split("").forEach((c, i) => {
        if (c === "1") u(-3 + i * 3, 69 - j * 3, 3, 3, "#ffffff")
      }),
    )
    u(-22, 0, 19, 4, "#a3563a")
  })
  // ------------------------------------------------------ things that never land
  const fish = (n: number, a: string, b: string, c: string) =>
    two(n, (u, e, f) => {
      e(2, 40, 18, 10, a)
      e(3, 36, 14, 5, b)
      for (const x of [-6, 2, 10]) u(x, 32, 3, 17, c)
      const s = f ? 5 : 0
      for (let j = 0; j < 9; j++) {
        u(-17 - j, 40 + j - s * 0.4, 5, 2, c)
        u(-17 - j, 39 - j + s * 0.4, 5, 2, c)
      }
      u(-2, 49, 10, 4, c)
      u(13, 41, 4, 4, "#ffffff")
      u(15, 42, 2, 2, ink)
    })
  fish(W.minnow, "#bed7ff", "#ffffff", "#5fc0c8")
  fish(W.perch, "#ffc531", "#ffe99a", "#e06a2c")
  two(W.jelly, (u, e, f) => {
    e(0, 56, 20 - f * 3, 16, "#e08ad8")
    e(0, 60, 14 - f * 3, 10, "#ffc4f0")
    u(-20 + f * 3, 44, 40 - f * 6, 4, "#c060c0")
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 36 - (i % 2) * 9; j++)
        u(
          -15 + i * 6 + sin(j * 0.22 + i + f * 1.6) * 3,
          43 - j,
          2,
          1,
          i % 2 ? "#ffc4f0" : "#e08ad8",
        )
  })
  two(W.whale, (u, e, f) => {
    const a = "#3a5a8c",
      b = "#5a80b4",
      c = "#cfe0f0"
    e(5, 38, 26, 13, a)
    e(6, 43, 21, 7, b)
    e(9, 30, 21, 6, c)
    for (let i = 0; i < 6; i++) u(4 + i * 4, 25, 1, 9, a)
    for (let i = 0; i < 12; i++)
      u(-20 - i * 0.6, 38 + (f ? i * 0.7 : -i * 0.2), 8, 5, a)
    const y = f ? 48 : 34
    u(-32, y, 12, 4, a)
    u(-32, y + 3, 5, 5, a)
    u(-24, y + 3, 5, 4, a)
    u(22, 36, 2, 2, ink)
    for (let i = 0; i < 9; i++) u(6 - i, 24 - i * (f ? 0.4 : 1), 8, 2, a)
  })
  two(W.turtle, (u, e, f) => {
    e(-2, 42, 17, 11, "#3f8a5e")
    e(-2, 45, 12, 7, "#7ca64c")
    for (const x of [-10, -2, 6]) u(x, 38, 2, 14, "#2f6a4a")
    u(-18, 34, 34, 3, "#ffdaab")
    e(20, 44, 7, 6, "#a8c25a")
    u(22, 45, 2, 2, ink)
    u(6, f ? 22 : 46, 6, 14, "#a8c25a")
    u(-17, f ? 26 : 34, 7, 8, "#a8c25a")
  })
  draw(W.lantern, (u) => {
    for (let j = 0; j < 40; j++) {
      const w = 13 + j * 0.16 - (j > 33 ? (j - 33) * 1.8 : 0)
      u(
        -w,
        20 + j,
        w * 2,
        1,
        j < 12 ? "#fff6c6" : j < 24 ? "#ffd97a" : "#ffb36a",
      )
      u(-w, 20 + j, 2, 1, "#f9772f")
    }
    u(-13, 18, 26, 3, "#f9772f")
    u(-3, 14, 6, 7, "#ffffff")
  })
  draw(W.candle, (u) => {
    u(-20, 0, 40, 5, "#a3563a")
    u(-15, 5, 30, 24, "#ffe5aa")
    u(-15, 5, 30, 10, "#fff6c6")
    u(-15, 5, 2, 24, "#f9772f")
    u(13, 5, 2, 24, "#f9772f")
    u(-1, 5, 2, 24, "#ffb36a")
    u(-15, 28, 30, 2, "#f9772f")
  })
  two(W.ghost, (u, e, f) => {
    e(0, 52, 15, 17, "#ffffff")
    u(-15, 16, 30, 37, "#ffffff")
    u(-15, 16, 5, 37, "#cfe0f0")
    for (let i = 0; i < 5; i++) u(-15 + i * 6 + f * 3, 9, 4, 9, "#ffffff")
    u(-7, 50, 5, 8, ink)
    u(4, 50, 5, 8, ink)
    e(1, 42, 3, 4 + f, ink)
    u(-22, 36 + f * 6, 8, 5, "#ffffff")
    u(14, 42 - f * 6, 8, 5, "#ffffff")
  })
  two(W.witch, (u, e, f) => {
    u(-30, 30, 58, 3, "#a3676e")
    for (let i = 0; i < 7; i++) u(-32, 24 + i * 2, 12, 1, "#ffc531")
    u(-10, 30, 18, 22, "#2a1640")
    for (let i = 0; i < 12; i++)
      u(-12 - i * 1.4, 32 + i * 0.6 + f * (i % 3), 6, 4, "#3a1f5c")
    u(-2, 24, 5, 9, ink)
    u(4, 40, 12, 4, "#2a1640")
    e(3, 57, 6, 6, "#a8e07a")
    u(8, 55, 5, 2, "#a8e07a")
    u(-9, 62, 25, 3, "#2a1640")
    for (let i = 0; i < 12; i++) u(-3 - i * 0.5, 65 + i, 12 - i, 1, "#2a1640")
    u(-3, 65, 12, 2, "#a66bff")
  })
  draw(W.sleigh, (u, e) => {
    const c = "#7a4a34"
    // Four in harness, then the sleigh.
    for (let i = 0; i < 4; i++) {
      const x = 24 - i * 9,
        y = 48 - i * 3
      e(x, y, 4, 3, c)
      u(x + 3, y + 2, 3, 4, c)
      u(x + 4, y + 6, 1, 4, "#ffe5c4")
      u(x + 2, y + 8, 5, 1, "#ffe5c4")
      u(x - 5, y - 6, 1, 5, c)
      u(x - 1, y - 6, 1, 5, c)
      u(x + 3, y - 5, 4, 1, c)
      if (!i) u(x + 6, y + 3, 2, 2, "#ff4d4d")
    }
    for (let i = 0; i < 42; i++) u(-14 + i, 33 + i * 0.32, 1, 1, "#ffc531")
    u(-30, 26, 18, 9, "#c5203a")
    u(-31, 32, 4, 10, "#c5203a")
    u(-30, 26, 18, 2, "#ffc531")
    u(-32, 21, 24, 2, "#ffc531")
    u(-25, 35, 7, 8, "#e0384a")
    e(-21, 45, 3, 3, "#ffdaab")
    u(-25, 47, 6, 3, "#ffffff")
    u(-25, 50, 5, 3, "#e0384a")
    e(-28, 40, 4, 5, "#8a5a3e")
  })
  draw(W.drone, (u, e) => {
    e(0, 40, 16, 16, "#5ff2ec")
    e(0, 40, 10, 10, "#ffffff")
  })
  draw(W.ship, (u, e) => {
    const c = "#4a4668",
      s = "#8f88b0"
    for (let j = 0; j < 9; j++)
      u(-25 + (9 - j) * 0.9, j, 50 - (9 - j) * 1.4, 1, c)
    u(24, 8, 8, 2, c)
    u(-26, 8, 8, 6, c)
    for (const [x, h] of [
      [-15, 56],
      [1, 68],
      [15, 54],
    ]) {
      u(x, 8, 2, h, c)
      for (let k = 0; k < 3; k++) {
        const y = 14 + (k * (h - 14)) / 3,
          w = 13 - k * 2.6
        for (let j = 0; j < (h - 14) / 3 - 3; j++)
          if ((j * 7 + x + k * 5) % 11 > 1) u(x - w / 2 - 1, y + j, w + 2, 1, s)
      }
    }
    u(-22, 11, 2, 3, "#ffd97a")
    e(-21, 12, 1, 1, "#fff6c6")
  })
  draw(W.packet, (u) => {
    u(-18, 10, 36, 30, "#5ff2ec")
    u(-14, 14, 28, 22, "#0b2a34")
    u(-9, 18, 5, 14, "#a8ffcf")
    u(1, 18, 10, 14, "#a8ffcf")
    u(4, 21, 4, 8, "#0b2a34")
  })
  two(W.butterfly, (u, e, f) => {
    const w = f ? 7 : 15
    e(-w, 48, w, 12, "#ff8f4c")
    e(w, 48, w, 12, "#ff8f4c")
    e(-w * 0.8, 32, w * 0.8, 8, "#ffc531")
    e(w * 0.8, 32, w * 0.8, 8, "#ffc531")
    u(-1, 24, 3, 34, ink)
  })
  draw(W.banner, (u, e) => {
    // A small plane with a very long tail.
    e(24, 48, 7, 4, "#e0384a")
    u(14, 47, 12, 3, "#ffffff")
    u(21, 44, 4, 11, "#d7cfe6")
    u(12, 48, 3, 7, "#e0384a")
    u(4, 48, 9, 1, "#d7cfe6")
    u(-32, 43, 36, 11, "#ffffff")
    u(-32, 43, 36, 1, "#e0384a")
    u(-32, 53, 36, 1, "#e0384a")
    // GO UW
    const text = [
      "111.111..1.1.1...1",
      "1...1.1..1.1.1.1.1",
      "1.1.1.1..1.1.1.1.1",
      "111.111..111..1.1.",
    ]
    text.forEach((row, j) =>
      row.split("").forEach((c, i) => {
        if (c === "1") u(-31 + i * 2, 50 - j * 2, 2, 2, "#c5203a")
      }),
    )
  })
  two(W.flyer, (u, e, f) => {
    e(-2, 40, 12, 4, "#a49db2")
    u(8, 41, 17, 2, "#b8b0c8")
    u(24, 41, 3, 3, "#e0384a")
    u(27, 41, 5, 1, "#302242")
    u(-28, 40, 16, 1, "#302242")
    for (let i = 0; i < 9; i++) {
      u(
        -5 + i * 0.3,
        f ? 42 + i * 3 : 40 - i * 2,
        9 - i * 0.5,
        3,
        i > 6 ? "#302242" : "#8f88a0",
      )
    }
  })
  draw(W.tube, (u, e) => {
    e(0, 8, 28, 8, "#ff6d62")
    e(0, 10, 17, 4, "#2f7aa8")
    for (const x of [-26, -8, 12]) u(x, 4, 8, 8, "#ffffff")
    u(-14, 11, 24, 6, "#ffb284")
    e(-15, 20, 6, 6, "#ffb284")
    u(-21, 23, 12, 4, "#ffc531")
    u(-13, 19, 6, 3, ink)
    u(9, 10, 10, 4, "#ffb284")
  })
  two(W.musky, (u, e, f) => {
    // A back and a fin, breaking the surface.
    for (let i = 0; i < 44; i++) {
      const h = sin((i / 44) * PI) * 9
      u(-22 + i, 0, 1, h, i % 7 < 2 ? "#2f6a4a" : "#4fa06c")
    }
    for (let i = 0; i < 10; i++) u(-8 + i, 7, 1, 9 - i * 0.8, "#e0705c")
    u(-30, 0, 4, 8 + f * 5, "#e0705c")
    u(24, 0, 7, 2, "#ffffff")
    u(-26, 0, 50, 1, "#bed7ff")
  })
}
