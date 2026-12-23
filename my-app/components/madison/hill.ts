// Between the Terrace and the Observatory: Park Street and its footbridge, the
// walks up Bascom Hill, Observatory Drive, and the ground around the Carillon.
import { tools, type Kit } from "./avenue"
const { sin, cos, max, min, PI, floor, hypot } = Math
type P2 = [number, number]

// Cuts the corners off a line but keeps its ends, so a road bends.
export const bend = (pts: P2[], times = 2): P2[] => {
  for (; times > 0; times--)
    pts = pts.flatMap(([a, b], i): P2[] => {
      if (!i) return [[a, b]]
      const [c, d] = pts[i - 1],
        cut: P2[] = [
          [c * 0.75 + a * 0.25, d * 0.75 + b * 0.25],
          [c * 0.25 + a * 0.75, d * 0.25 + b * 0.75],
        ]
      return i === pts.length - 1 ? [...cut, [a, b]] : cut
    })
  return pts
}
// Off Park Street, round Muir Knoll, past the Carillon and behind the
// Observatory, as mapped.
export const turns: P2[] = [
  [-1345, -173.6],
  [-1392, -174],
  [-1434, -174],
  [-1445, -182],
  [-1449, -212],
  [-1454, -226],
  [-1461.4, -230],
  [-1469, -224],
  [-1476, -207],
  [-1500, -176],
  [-1517, -161],
  [-1562, -138],
  [-1588, -130],
  [-1656, -138],
  [-1726, -140],
  [-1766, -150],
  [-1788, -163],
  [-1842, -198],
  [-1866, -205],
  [-1932, -210],
  [-2004, -202],
  [-2057, -202],
  [-2112, -211],
  [-2168, -221],
  [-2200, -223],
  [-2243, -205],
  [-2276, -197.5],
  [-2319, -195],
  [-2493, -197],
  [-2640, -200],
  [-2874, -203],
  [-3070, -204.5],
]
export const drive = bend(turns)
export const park: P2[] = [
  [-1345, -236],
  [-1345, 128],
]
// Nothing tall grows where the camera flies.
const airway: P2[] = [
  [-1090, -124.2],
  [-1157, -125.5],
  [-1172, -131],
  [-1179.5, -147],
  [-1179.5, -232],
  [-1186, -247],
  [-1201.5, -254],
  [-1306, -254],
  [-1334, -243],
  [-1345, -215],
  [-1345, -114],
  [-1357, -86],
  [-1376, -60],
  [-1398, -66],
  [-1556, -73],
  [-1588, -86],
  [-1601, -118],
  [-1628, -145],
  [-1760, -143],
  [-1840, -146],
  [-1900, -158],
  [-1948, -190],
  [-2000, -207],
  [-2057, -216],
  [-2112, -231],
  [-2166, -232.6],
  [-2205, -223],
  [-2243, -205],
  [-2319, -195],
  [-2493, -197],
  [-2640, -200],
  [-2874, -203],
  [-2960, -208],
]
export function inAirway(x: number, z: number) {
  // The corner in front of the Memorial Arch stays open too.
  if (Math.hypot(x + 2036, z - 390) < 15) return true
  // So does the corner where Park Street meets the hill.
  if (Math.hypot(x + 1402, z + 90) < 14) return true
  for (let i = 1; i < airway.length; i++) {
    const [a, b] = airway[i - 1],
      u = airway[i][0] - a,
      v = airway[i][1] - b,
      t = Math.max(
        0,
        Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)),
      )
    if (Math.hypot(x - a - u * t, z - b - v * t) < 8.5) return true
  }
  return false
}
export const climbs: P2[][] = [
  [
    [-1372, -82],
    [-1470, -100],
    [-1560, -104],
    [-1606, -96],
  ],
  [
    [-1372, -60],
    [-1470, -42],
    [-1560, -38],
    [-1606, -46],
  ],
]
export function buildHill(k: Kit) {
  const { PLAIN, LIGHT, PAVE, rand, height, quad, box, ring } = k
  const { lamp, pick, up, lay, course } = tools(k)
  k.reset()
  const road = 0x54476e,
    side = 0x85799c,
    white = 0xe6def2
  // ------------------------------------------------------------- Park Street
  lay(-1356, -1334, -236, 128, side, 0.3)
  lay(-1351, -1339, -236, 132, road, 0.42)
  lay(-1345.2, -1344.8, -232, -92, 0xffc531, 0.5, PAVE, 0.7)
  lay(-1345.2, -1344.8, -48, 126, 0xffc531, 0.5, PAVE, 0.7)
  // The mouth of Langdon Street, between the Union and the Red Gym.
  lay(-1335, -1319, -137.4, -115.6, side, 0.34)
  lay(-1340, -1319, -132.6, -120.6, road, 0.45)
  // The raised crossing where State Street meets the hill.
  lay(-1352, -1338, -86, -56, 0x9a8fae, 0.56)
  for (const z of [-88, -54])
    for (let x = -1351; x < -1339; x += 1.7)
      lay(x, x + 0.85, z - 1.4, z + 1.4, white, 0.6, PAVE, 0.7)
  for (let z = -226, n = 0; z < 122; z += 13, n++)
    for (const q of [-1, 1]) {
      if (z > -96 && z < -44) continue
      const x = -1345 + q * 8.4,
        y = up(x, z) + 0.36
      if ((n + (q > 0 ? 1 : 0)) % 2)
        k.tree(
          x + q,
          height(x, z) + 0.3,
          z,
          6 + rand() * 2,
          3 + floor(rand() * 5),
        )
      else {
        box(x, y, z, 0.2, 5.6, 0.2, 0x2b2440)
        box(x, y + 5.6, z, 0.7, 0.9, 0.7, 0xffe5aa, 0x2b2440, LIGHT, 1)
        box(x, y + 3.2, z + 0.6, 0.12, 1.7, 0.9, 0xb8283a, 0xb8283a, PLAIN, 0.5)
      }
    }
  // The concrete footbridge from the hill to Humanities.
  {
    const a: P2 = [-1398, -24],
      b: P2 = [-1309, 14],
      y0 = up(...a) + 0.8,
      y1 = up(...b) + 8.6,
      l = hypot(b[0] - a[0], b[1] - a[1]),
      nx = (-(b[1] - a[1]) / l) * 2,
      nz = ((b[0] - a[0]) / l) * 2,
      n = 18
    const p = (
      t: number,
      q: number,
      drop: number,
    ): [number, number, number] => [
      a[0] + (b[0] - a[0]) * t + nx * q,
      y0 + (y1 - y0) * Math.sin((t * PI) / 2) - drop,
      a[1] + (b[1] - a[1]) * t + nz * q,
    ]
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = (i + 1) / n,
        thick = (t: number) => 0.8 + 2.4 * max(0, t - 0.6)
      quad(
        p(u, 1, 0),
        p(v, 1, 0),
        p(v, -1, 0),
        p(u, -1, 0),
        0x8a7f8c,
        PAVE,
        0.1,
      )
      quad(
        p(u, -0.7, thick(u)),
        p(v, -0.7, thick(v)),
        p(v, 0.7, thick(v)),
        p(u, 0.7, thick(u)),
        0x5a5068,
      )
      for (const q of [-1, 1])
        quad(
          p(u, q, thick(u)),
          p(v, q, thick(v)),
          p(v, q, -1),
          p(u, q, -1),
          0x958a96,
        )
    }
  }

  // ------------------------------------------------------------- Bascom Hill
  // Lamps and banners up both walks, benches, blankets and a slackline.
  for (const path of climbs)
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [c, d] = path[i],
        l = hypot(c - a, d - b)
      for (let u = 6; u < l; u += 15) {
        const x = a + ((c - a) * u) / l,
          z = b + ((d - b) * u) / l + (b > -70 ? 4.4 : -4.4),
          y = up(x, z)
        box(x, y, z, 0.22, 4.4, 0.22, 0x2b2440)
        box(x, y + 4.4, z, 0.74, 0.95, 0.74, 0xffe5aa, 0x2b2440, LIGHT, 1)
        box(x, y + 2.5, z + 0.6, 0.12, 1.6, 0.9, 0xb8283a, 0xb8283a, PLAIN, 0.5)
        box(x - 6, y + 0.1, z, 2.2, 0.5, 0.7, 0xa9714e, 0xc08a5e)
      }
    }
  for (let i = 0; i < 22; i++) {
    // Below the flat ground where the snowball fights are.
    const x = -1394 - rand() * 50,
      z = -70 + (rand() - 0.5) * 44,
      y = up(x, z) + 0.18,
      c = pick([0xb8283a, 0x3b7fc0, 0xffd166, 0x7a4fa0, 0xfff0dc, 0x3f9a6a])
    box(x, y, z, 2.6, 0.14, 2, c, c, PLAIN, 0.3)
    box(
      x + 0.6,
      y + 0.14,
      z + 0.4,
      0.5,
      0.36,
      0.4,
      pick([0x2b2440, 0xa9714e, 0xe0384a]),
    )
  }

  // -------------------------------------------------------- Observatory Drive
  course(drive, 8, side, 0.5)
  course(drive, 4.6, road, 0.66)
  for (const q of [-0.22, 0.22])
    course(
      drive.map(([x, z], i): P2 => {
        const [a, b] = drive[max(0, i - 1)],
          [c, d] = drive[min(drive.length - 1, i + 1)],
          l = hypot(c - a, d - b)
        return [x - ((d - b) / l) * q, z + ((c - a) / l) * q]
      }),
      0.08,
      0xffc531,
      0.76,
      PAVE,
      0.7,
    )
  {
    // Lamps and trees along both sides, a step at a time whatever the bends.
    let due = 14,
      n = 0
    for (let i = 1; i < drive.length; i++) {
      const [a, b] = drive[i - 1],
        [c, d] = drive[i],
        l = hypot(c - a, d - b)
      for (; due < l; due += 11, n++)
        for (const q of [-1, 1]) {
          const x = a + ((c - a) * due) / l - (q * (d - b) * 7) / l,
            z = b + ((d - b) * due) / l + (q * (c - a) * 7) / l,
            y = up(x, z) + 0.6
          // The inside of the bend at Muir Knoll, and the mouth of Park Street.
          if (x > -1362 || hypot(x + 1460, z + 210) < 9) continue
          if ((n + (q > 0 ? 1 : 0)) % 3 === 0) {
            box(x, y, z, 0.22, 5, 0.22, 0x2b2440)
            box(x, y + 5, z, 0.76, 0.95, 0.76, 0xffe5aa, 0x2b2440, LIGHT, 1)
          } // Nothing blocks the garden, the fields or the Bakke.
          else if (
            (n + (q > 0 ? 1 : 0)) % 3 === 1 &&
            x < -1720 &&
            (x > -2300 || q < 0)
          )
            k.tree(
              x - (q * (d - b) * 4) / l,
              height(x, z),
              z + (q * (c - a) * 4) / l,
              6.4 + rand() * 2.4,
              rand() < 0.35 ? floor(rand() * 3) : 3 + floor(rand() * 5),
            )
        }
      due -= l
    }
  }
  // A campus bus shelter across from the bell tower.
  k.place(-1690, -153, 0, height(-1690, -153) + 0.6)
  box(0, 2.6, 0, 7, 0.24, 2.4, 0x26407e)
  box(0, 0, -1, 7, 2.5, 0.1, 0x5a7ea8, 0x5a7ea8, PLAIN, 0.4)
  box(0, 2.45, 0, 6, 0.12, 0.3, 0xfff0d0, 0, LIGHT, 1)
  for (const q of [-3.4, 3.4]) box(q, 0, 0.9, 0.16, 2.6, 0.16, 0xd7cfe6)
  box(0, 0.5, -0.4, 4, 0.12, 0.6, 0xa9714e)

  // The Carillon: 56 bells behind the openings, and a small stone court.
  k.place(-1663, -116, 0, height(-1663, -116))
  box(0, 0, 0, 15, 0.6, 15, 0x857a86, 0x9a8c98)
  box(0, 0.6, 0, 11, 0.5, 11, 0x9a8c98)
  for (const [w, y] of [
    [0.9, 19.2],
    [0.7, 20.6],
    [0.5, 21.8],
  ])
    for (const a of [-1.9, 0, 1.9])
      for (const q of [-3.1, 3.1]) {
        ring(a, y, q, w, w * 0.55, w * 1.2, 0xc8963c, 0xc8963c, 8, PLAIN, 0.5)
        ring(q, y, a, w, w * 0.55, w * 1.2, 0xc8963c, 0xc8963c, 8, PLAIN, 0.5)
      }
  for (const q of [-1, 1]) {
    box(q * 6.4, 0.6, 5, 0.6, 0.5, 3.4, 0xa9714e)
    box(q * 4.6, 0.7, -4.6, 0.5, 0.4, 0.5, 0xffe5aa, 0, LIGHT, 1)
    box(q * 4.6, 0.7, 4.6, 0.5, 0.4, 0.5, 0xffe5aa, 0, LIGHT, 1)
  }
  box(0, 0.6, 3.7, 2, 3.6, 0.3, 0x3a2430)

  // Washburn Observatory, 1881: the telescope looks out, stone quoins and tall
  // windows, a balcony round the drum, and the overlook wall above the lake.
  k.place(-1997, -164)
  const pale = 0xc4a894
  for (const x of [-15, 19])
    for (const z of [-5.6, 5.6]) box(x, -2, z, 1, 10.4, 0.8, pale)
  for (const x of [-12, -8.6, 9.6, 13, 16.4])
    for (const q of [-1, 1]) {
      const [c, kind, glow] = lamp(0.75, 0x35406a, 0.3)
      box(x, 1.4, q * 5.62, 1.7, 4.8, 0.12, pale)
      box(x, 1.8, q * 5.7, 1.2, 4, 0.12, c, 0, kind, glow)
    }
  ring(0, 11.4, 0, 8, 8, 0.4, pale, pale, 24)
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * PI * 2
    box(cos(a) * 7.8, 11.8, sin(a) * 7.8, 0.14, 1, 0.14, 0xe2cdb2)
  }
  ring(0, 12.8, 0, 7.9, 7.9, 0.14, 0xe2cdb2, 0, 24)
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    box(
      sin(0.5) * (3 + t * 6),
      14.4 + t * 4.6,
      cos(0.5) * (3 + t * 6),
      1.3 - t * 0.3,
      1.2 - t * 0.2,
      1.4,
      i > 4 ? 0xe0a848 : 0x4a4468,
      0,
      PLAIN,
      0.6,
    )
  }
  box(0, -2, 7, 4, 7, 1.4, pale)
  box(0, -1, 7.8, 1.9, 4.2, 0.2, 0xffc49d, 0, LIGHT, 0.9)
  for (let i = 0; i < 4; i++)
    box(0, -2.6 + i * 0.3, 10 - i * 0.5, 5, 0.3, 3, 0x9a8c98)
  k.reset()
  // The overlook wall keeps to the back of the sidewalk, on the lake side, and
  // bends with it.
  {
    const run = drive.filter(([x]) => x > -2036 && x < -1938)
    let left = 0
    for (let i = 1; i < run.length; i++) {
      const [a, b] = run[i - 1],
        u = run[i][0] - a,
        v = run[i][1] - b,
        l = hypot(u, v),
        turn = Math.atan2(v, u)
      for (; left < l; left += 2.05) {
        // To the right of the way west, above the lake.
        const x = a + (u * left) / l - (-v / l) * -10.4,
          z = b + (v * left) / l + (-u / l) * -10.4
        // Open where the path comes down from the door.
        if (Math.abs(x + 1997) < 4) continue
        const y = up(x, z)
        k.place(x, z, turn, y * k.LIFT)
        box(0, -0.8, 0, 2.1, 1.75, 0.6, pick([0x8a7a74, 0x9a8a80, 0x7d6f70]))
        box(0, 0.95, 0, 2.14, 0.16, 0.78, 0xb0a294)
      }
      left -= l
    }
    k.reset()
  }
  // The little student observatory next door.
  k.place(-1966, -178, 0, height(-1966, -178))
  box(0, 0, 0, 6, 3.4, 6, 0x8a6a58, 0x533569)
  ring(0, 3.4, 0, 2.8, 2.4, 1.2, 0xa189ba, 0, 16, PLAIN, 0.5)
  ring(0, 4.6, 0, 2.4, 0, 1.4, 0xb8a2d0, 0, 16, PLAIN, 0.5)
}
