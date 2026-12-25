// The rest of campus, one good room to a building: what is taught there, or
// what somebody would go in to see. Pieces and rules as in schoolrooms.ts.
import type { Kit, Plan } from "./barrooms"
import {
  dorm,
  front,
  gallery,
  lab,
  panes,
  person,
  reading,
  room,
  seats,
  skylight,
  sofa,
  stack,
  strips,
} from "./schoolrooms"

const { PI, sin, cos, floor } = Math
const ink = 0x1a1624,
  oak = 0x7a4a30,
  honey = 0xa9714e,
  maple = 0xc99a62,
  red = 0xb8243a,
  steel = 0x9a98a8,
  white = 0xfff4e6,
  leaf = 0x3f8a5c,
  slate = 0x4a4656,
  bone = 0xe4d6ba
const TERRAZZO: [number, number] = [0xc8c0b4, 0xb8b0a6],
  CARPET: [number, number] = [0x4a5468, 0x444e62],
  BOARDS: [number, number] = [0x9a6a42, 0x90623c]

// A board across the far wall with work on it, and a desk in front.
const board = (
  k: Kit,
  l: number,
  wide: number,
  c = 0x2f4a40,
  chalk = 0xe8f0e0,
  seed = 1,
) => {
  const z = l / 2 - 0.14
  k.add(
    [0, 1.3, z, wide + 0.3, 2.5, 0.1, honey],
    [0, 1.42, z - 0.06, wide, 2.24, 0.06, c, 0.12],
    [0, 1.3, z - 0.2, wide, 0.08, 0.24, honey],
  )
  for (let r = 0; r < 5; r++)
    for (let i = 0, x = -wide / 2 + 0.5; x < wide / 2 - 0.8; i++) {
      const n = (i * 7 + r * 5 + seed * 3) % 9,
        long = 0.16 + (n % 4) * 0.13
      if (n > 1)
        k.add([
          x + long / 2,
          1.72 + r * 0.38,
          z - 0.1,
          long,
          0.09,
          0.03,
          chalk,
          0.5,
        ])
      x += long + 0.14
    }
}
const screens = (k: Kit, x: number, z: number, long: number, c: number) => {
  // A row of desks across the room, everybody's screen toward the door.
  k.add(
    [x, 0.92, z, long, 0.1, 1.1, 0xd8d0c8],
    [x, 0, z, long - 0.3, 0.92, 0.1, 0x8a8494],
  )
  const n = floor(long / 1.4)
  for (let i = 0; i < n; i++) {
    const u = x - long / 2 + ((i + 0.5) * long) / n
    k.add(
      [u, 1.12, z + 0.16, 0.86, 0.58, 0.07, ink],
      [
        u,
        1.17,
        z + 0.11,
        0.76,
        0.48,
        0.03,
        [c, 0x7ad8a0, 0xf0c05a, 0xe88aa8][(i * 3 + floor(z)) % 4],
        0.9,
      ],
      [u, 1.02, z - 0.3, 0.6, 0.04, 0.2, slate],
    )
    k.stool(u, z - 0.95, 0x3a4a6a)
  }
  k.solid(x, z - 0.3, long, 1.9)
}
// An animal's bones, side on: ribs, spine, legs, skull.
const bones = (k: Kit, x: number, z: number, long: number, tall: number) => {
  k.add([x, 0, z, long + 1, 0.4, 1.8, 0x3a3440])
  const y = 0.4 + tall
  for (let i = 0; i < 14; i++) {
    const t = i / 13
    k.add([
      x - long / 2 + t * long,
      y + sin(t * PI) * 0.24,
      z,
      long / 15,
      0.16,
      0.16,
      bone,
      0.06,
    ])
    if (i > 3 && i < 11)
      for (const s of [-1, 1])
        k.add(
          [
            x - long / 2 + t * long,
            y - tall * 0.42,
            z + s * 0.4,
            0.07,
            tall * 0.42,
            0.07,
            bone,
          ],
          [
            x - long / 2 + t * long,
            y - 0.04,
            z + s * 0.2,
            0.07,
            0.09,
            0.44,
            bone,
          ],
        )
  }
  for (const u of [-0.3, 0.26])
    for (const s of [-1, 1])
      k.add([x + u * long, 0.4, z + s * 0.32, 0.13, tall, 0.13, bone])
  k.add(
    [x + long / 2 + 0.34, y + 0.1, z, 0.8, 0.44, 0.44, bone, 0.06],
    [x + long / 2 + 0.6, y + 0.26, z + 0.2, 0.14, 0.14, 0.06, ink],
    [x + long / 2 + 0.6, y + 0.26, z - 0.2, 0.14, 0.14, 0.06, ink],
  )
  k.solid(x, z, long + 1.1, 2)
}
const globe = (
  k: Kit,
  x: number,
  y: number,
  z: number,
  r: number,
  sea: number,
  land: number,
) => {
  for (let j = -4; j <= 4; j++) {
    const a = cos((j / 4.6) * (PI / 2)) * r,
      n = Math.max(6, floor(a * 9))
    for (let i = 0; i < n; i++) {
      const t = (i / n) * PI * 2,
        on = sin(t * 2.3 + j * 0.9) + sin(t * 3.7 - j * 1.7) > 0.5
      k.add([
        x + cos(t) * a,
        y + sin((j / 4.6) * (PI / 2)) * r,
        z + sin(t) * a,
        (a * 6.5) / n,
        r * 0.4,
        (a * 6.5) / n,
        Math.abs(j) === 4 ? 0xf4f8ff : on ? land : sea,
        0.35,
      ])
    }
  }
}

export const classes: Record<string, () => Plan> = {
  kellner: room("kellner", {
    name: "the Kellner Athletic Center",
    line: "Opened in August 2026. A hundred and twenty yards of turf, indoors.",
    words:
      "A whole field under one roof, high enough to punt in. A track runs round it.",
    size: [42, 74, 17],
    wall: 0xe0dcdc,
    dado: 0x8a2434,
    tiles: [0x3a8a52, 0x34804c],
    tile: 6,
    fill(k, w, l, h) {
      // The track, red, round the edge.
      for (const s of [-1, 1])
        k.add(
          [s * (w / 2 - 2.4), 0.02, 0, 4.4, 0.03, l - 1, 0xa83a34],
          [s * (w / 2 - 1), 0.05, 0, 0.08, 0.02, l - 2, white, 0.3],
          [s * (w / 2 - 2.4), 0.05, 0, 0.08, 0.02, l - 6, white, 0.3],
          [s * (w / 2 - 3.8), 0.05, 0, 0.08, 0.02, l - 10, white, 0.3],
          [0, 0.02, s * (l / 2 - 2.4), w - 9, 0.03, 4.4, 0xa83a34],
        )
      // Yard lines every five, end zones, and the W.
      for (let i = -5; i <= 5; i++)
        k.add([0, 0.04, i * 5.2, 30, 0.02, i % 2 ? 0.12 : 0.24, white, 0.3])
      for (const s of [-1, 1]) {
        k.add([0, 0.03, s * 29, 30, 0.02, 5.6, 0xa81f33])
        for (let i = 0; i < 40; i++)
          k.add([s * 2.6, 0.045, -26 + i * 1.33, 0.7, 0.02, 0.1, white, 0.3])
        k.add(
          [0, 0, s * 35.6, 0.3, 3, 0.3, 0xf0c040],
          [0, 3, s * 35.6, 5.6, 0.2, 0.2, 0xf0c040],
          [-2.7, 3, s * 35.6, 0.2, 7, 0.2, 0xf0c040],
          [2.7, 3, s * 35.6, 0.2, 7, 0.2, 0xf0c040],
        )
        k.solid(0, s * 35.6, 0.8, 0.8)
      }
      ;["W.....W", "W..W..W", "W.WWW.W", "WWW.WWW", ".W...W."].forEach((r, j) =>
        r.split("").forEach((c, i) => {
          if (c === "W")
            k.add([
              (3 - i) * 0.9,
              0.06,
              (2 - j) * 0.9,
              0.9,
              0.02,
              0.9,
              red,
              0.2,
            ])
        }),
      )
      // White ribs over the whole length, lights between.
      for (let i = 0; i < 9; i++) {
        const z = -32 + i * 8
        for (let q = 0; q < 14; q++) {
          const t = (q + 0.5) / 14
          k.add([
            -w / 2 + t * w,
            h - 5 + sin(t * PI) * 4.4,
            z,
            w / 13,
            0.4,
            0.5,
            0xf4f0f0,
            0.2,
          ])
        }
        for (const x of [-12, -4, 4, 12])
          k.add([x, h - 1.9, z + 4, 2.4, 0.12, 0.7, 0xfffaf0, 1])
      }
      for (const s of [-1, 1] as const)
        for (let i = 0; i < 9; i++)
          panes(k, w, s, -34 + i * 7.8, -31.4 + i * 7.8, 1, 8)
      k.words(2, 0, 10, 18, 1.8, "ON WISCONSIN", "#b8243a", "#fff6e6", 14)
      // Tackling dummies, a sled and bags of balls.
      for (let i = 0; i < 6; i++) {
        k.add(
          [-11, 0, -18 + i * 2.4, 0.9, 0.2, 0.9, ink],
          [-11, 0.2, -18 + i * 2.4, 0.6, 1.7, 0.6, i % 2 ? red : white],
        )
        k.solid(-11, -18 + i * 2.4, 0.9, 0.9)
      }
      k.add(
        [11, 0, 8, 1.8, 0.3, 5, slate],
        [11.4, 0.3, 6.6, 0.6, 1.5, 1.2, red],
        [11.4, 0.3, 9.4, 0.6, 1.5, 1.2, red],
      )
      k.solid(11, 8, 2, 5.2)
      for (let i = 0; i < 9; i++)
        k.add([
          8 + (i % 3) * 0.6,
          0,
          -20 + floor(i / 3) * 0.7,
          0.26,
          0.26,
          0.44,
          0x8a4a28,
        ])
      k.person(-4, -8, 0.4, 1510, "A long snapper", [
        "You can punt in here. In the old one you’d hit the lights.",
        "The rest of it opens next July. Follow the crane.",
      ])
      person(
        k,
        [
          [6, 4, 2.4],
          [-7, 14, 1],
          [18.4, -10, 0],
          [-18, 6, PI],
        ],
        1512,
      )
    },
  }),
  vanhise: room("vanhise", {
    name: "Van Hise Hall",
    line: "Nineteen floors of languages, and both lakes from the top.",
    words:
      "The tallest building on campus. Up here you can hear six languages at once.",
    size: [22, 20, 5],
    wall: 0xe0dcd4,
    tiles: CARPET,
    fill(k, w, l, h) {
      // The lakes and the town, a long way down.
      panes(k, w, -1, -9, 9, 0.8, 3.4, 0x9ad0f0, 0x3a7ab8)
      panes(k, w, 1, -9, 9, 0.8, 3.4, 0x9ad0f0, 0x5a8a6a)
      front(k, w, l, 0.8, 3.4, 0x9ad0f0, 0x3a7ab8)
      for (const [x, z, n] of [
        [-5, -3, 0],
        [5, -3, 1],
        [-5, 4, 2],
        [5, 4, 3],
      ]) {
        k.four(x, z, maple, [red, 0x3a6a9a, 0xe0a83a, leaf][n], 0, 1.7)
        k.lamp(x, z, 0xf0e8dc, 3, 1.2)
      }
      // Hello, on cards hung down the middle.
      ;["HOLA", "HEJ", "SALUT", "OLA", "CIAO", "HALLO"].forEach((t, i) =>
        k.pictures.push({
          wide: 1.8,
          high: 0.62,
          at: [0, 3.5, -2.6 + i * 2],
          yaw: PI,
          w: 52,
          h: 18,
          draw: (g) => {
            g.fillStyle = ["#b8243a", "#2f5a9a", "#2f7a5a"][i % 3]
            g.fillRect(0, 0, 52, 18)
            g.fillStyle = "#fff6e6"
            g.textBaseline = "top"
            g.font = "bold 12px monospace"
            g.fillText(t, 26 - t.length * 3.6, 4)
          },
        }),
      )
      k.plant(-9.4, 8.4)
      k.plant(9.4, 8.4)
      strips(k, [-8, 8], [-5, 3], h)
      k.person(3.6, -3, PI / 2, 1530, "A teaching assistant", [
        "The elevators take longer than the lesson.",
        "On a clear day you can see your next class.",
      ])
      person(
        k,
        [
          [-3.6, 4, -PI / 2],
          [-6.4, -3, PI / 2],
          [0, 8, 0],
        ],
        1531,
      )
    },
  }),
  sterling: room("sterling", {
    name: "Sterling Hall",
    line: "Astronomy, under a ceiling of its own.",
    words: "The astronomers are on the top floors. They keep the lights down.",
    size: [18, 24, 7],
    wall: 0x1c2040,
    dado: 0x141830,
    tiles: [0x2a2c4c, 0x262848],
    fill(k, w, l, h) {
      for (let i = 0; i < 160; i++) {
        const a = (i * 0.618) % 1,
          b = (i * 0.414 + 0.13) % 1,
          s = 0.05 + (i % 5) * 0.025
        k.add([
          (a - 0.5) * (w - 0.6),
          h - 0.1 - (i % 3) * 0.04,
          (b - 0.5) * (l - 0.6),
          s,
          s,
          s,
          [0xffffff, 0xbfd8ff, 0xffe0b0][i % 3],
          1,
        ])
      }
      // The Big Dipper, larger than life.
      const dip: [number, number][] = [
        [-5.4, -5],
        [-3.2, -3.8],
        [-1.6, -2.8],
        [0.2, -1.6],
        [0.6, 0.6],
        [3.4, 0.8],
        [3.6, -1.8],
      ]
      for (const [x, z] of dip)
        k.add([x, h - 0.3, z, 0.24, 0.24, 0.24, 0xfff0c0, 1])
      // A telescope on a pier.
      k.add(
        [0, 0, 5, 2.2, 0.4, 2.2, slate],
        [0, 0.4, 5, 0.7, 1.6, 0.7, 0x3a3c5a],
      )
      for (let i = 0; i < 12; i++)
        k.add([
          0,
          1.9 + i * 0.22,
          3.6 + i * 0.26,
          0.7,
          0.5,
          0.46,
          i % 11 ? white : 0xc8a04a,
          0.05,
        ])
      k.solid(0, 5, 2.4, 3)
      // Planets, in order, down the left.
      ;[
        [0.16, 0xb8a090],
        [0.26, 0xe8c080],
        [0.28, 0x4a8ad8],
        [0.2, 0xd05a3a],
        [0.8, 0xe0b080],
        [0.66, 0xe8d098],
        [0.4, 0x9ae0e0],
        [0.38, 0x4a6ae0],
      ].forEach(([r, c], i) => {
        const z = -9 + i * 2.5
        k.add(
          [-w / 2 + 1.5, 3, z, 0.03, h - 3, 0.03, steel],
          [-w / 2 + 1.5, 2.6 - r, z, r * 2, r * 1.3, r * 1.3, c, 0.35],
          [-w / 2 + 1.5, 2.6 - r * 1.3, z, r * 1.3, r * 1.9, r * 1.5, c, 0.35],
        )
        if (i === 5)
          k.add([-w / 2 + 1.5, 2.36, z, r * 3.4, 0.06, r * 3.4, 0xc8b080, 0.3])
      })
      screens(k, 5.2, -5, 4.4, 0x5a8af0)
      screens(k, 5.2, 0, 4.4, 0x5a8af0)
      board(k, l, 7, 0x22264a, 0xbfd0ff, 4)
      k.person(1.9, 5.6, -PI / 2, 1541, "An astronomer", [
        "The old telescope’s down on Observatory Drive. We did not move the street’s name.",
        "Mind the pier. It goes all the way to bedrock and so will your shin.",
      ])
    },
  }),
  ingraham: room("ingraham", {
    name: "Ingraham Hall",
    line: "Economics, three hundred at a time.",
    words: "Every seat has a desk the size of a slice of toast.",
    size: [24, 26, 7],
    wall: 0xd8ccb8,
    tiles: TERRAZZO,
    fill(k, w, l, h) {
      seats(k, w, -8, 5, 0x3a5a7a, true)
      board(k, l, 14, 0x2f4a40, 0xe8f0e0, 2)
      k.add([0, 0, 9.6, 3, 1.1, 1, honey], [0.7, 1.1, 9.6, 0.5, 0.4, 0.05, ink])
      k.solid(0, 9.6, 3.2, 1.2)
      strips(k, [-7, 0, 7], [-8, -2, 4], h)
      k.person(-2.6, 10.4, 0, 1550, "The professor", [
        "Supply. Demand. Coffee. In that order.",
        "This will be on the exam. So will everything else.",
      ])
      person(
        k,
        [
          [-6, -4.2, 0, true],
          [5, -2.3, 0, true],
          [-3.6, 1.5, 0, true],
          [8, 3.4, 0, true],
        ],
        1551,
      )
    },
  }),
  sewell: room("sewell", {
    name: "Sewell Social Sciences",
    line: "Surveys, spreadsheets, and the lake out the window.",
    words: "Somebody here has a chart about you.",
    size: [22, 22, 4.6],
    wall: 0xc8beb0,
    tiles: CARPET,
    fill(k, w, l, h) {
      front(k, w, l, 0.9, 2.8, 0x9ad0f0, 0x3a78b0)
      for (const z of [-5, -1, 3]) {
        screens(k, -5.4, z, 7, 0x6ab0f0)
        screens(k, 5.4, z, 7, 0x6ab0f0)
      }
      // Bars and a line, on the wall.
      for (let i = 0; i < 9; i++)
        k.add([
          -w / 2 + 0.14,
          1.2,
          -6 + i * 0.8,
          0.06,
          0.5 + ((i * 5) % 7) * 0.24,
          0.5,
          [0x5a8ad0, red, 0xe0a83a][i % 3],
          0.4,
        ])
      strips(k, [-6, 0, 6], [-6, 0, 6], h)
      person(
        k,
        [
          [-6, -5.95, 0, true],
          [4, -1.95, 0, true],
          [7, 2.05, 0, true],
          [0, 7.6, 0],
        ],
        1560,
      )
    },
  }),
  barnard: room("barnard", {
    name: "Barnard Hall",
    line: "A front parlor from 1913, piano included.",
    words:
      "The piano’s nearly in tune. The chairs are older than your parents.",
    size: [16, 18, 5],
    wall: 0xd8c8a8,
    dado: 0x6a4430,
    tiles: BOARDS,
    fill(k, w, l) {
      k.add(
        [0, 0.01, 0, 9, 0.03, 10, 0x8a3040],
        [0, 0.02, 0, 8, 0.03, 9, 0xb8584a],
      )
      // The fire, at the far end.
      k.add(
        [0, 0, l / 2 - 0.6, 4.4, 2.6, 1, 0xd8d0c4],
        [0, 0.1, l / 2 - 1.12, 2, 1.5, 0.1, ink],
        [0, 2.6, l / 2 - 0.7, 5, 0.2, 1.3, oak],
        ...[-0.5, -0.1, 0.34].map(
          (
            x,
            i,
          ): [
            number,
            number,
            number,
            number,
            number,
            number,
            number,
            number,
          ] => [
            x,
            0.2,
            l / 2 - 1.2,
            0.3,
            0.6 + i * 0.16,
            0.1,
            [0xff8a3a, 0xffc04a, 0xff6a2a][i],
            1,
          ],
        ),
      )
      k.solid(0, l / 2 - 0.6, 4.6, 1.3)
      sofa(k, -3.4, 2.6, 3.4, 0x3a5a6a, -1)
      sofa(k, 3.4, 2.6, 3.4, 0x3a5a6a, -1)
      sofa(k, 0, -3.4, 3.4, 0x7a3a44)
      // The piano.
      k.add(
        [-5.8, 0, -4, 1.5, 1.6, 3.2, 0x3a2018],
        [-5, 1.05, -4, 0.5, 0.1, 2.8, white],
        [-4, 0, -4, 0.7, 0.7, 1.4, 0x5a2a28],
      )
      for (let i = 0; i < 14; i++)
        k.add([-5.1, 1.14, -5.24 + i * 0.19, 0.24, 0.04, 0.08, ink])
      k.solid(-5.6, -4, 2, 3.4)
      panes(k, w, 1, -6, 6, 1, 3)
      for (const z of [-3, 3]) k.lamp(0, z, 0xffd8a0, 3.4, 1.4)
      stack(k, -w / 2 + 0.8, 4, 5)
      k.plant(6.6, 7.6)
      person(
        k,
        [
          [-3.95, -4, -PI / 2, true],
          [3, 2.5, 0, true],
        ],
        1570,
      )
    },
  }),
  chadbourne: room("chadbourne", {
    name: "Chadbourne Hall",
    line: "Eleven floors, and Rheta’s downstairs.",
    words: "The desk has your package. The desk always has your package.",
    size: [24, 22, 4.8],
    wall: 0xe0d4c0,
    dado: 0x8a3a34,
    tiles: TERRAZZO,
    fill(k, w, l, h) {
      dorm(k, w, l, h, 0x7a3a5a)
      panes(k, w, -1, -2, 9, 0.8, 3)
    },
  }),
  brogden: room("brogden", {
    name: "Brogden Hall",
    line: "Psychology. They already knew you’d come in.",
    words: "There’s a mirror on the far wall. Wave to it.",
    size: [20, 20, 4.8],
    wall: 0xd4d0d8,
    tiles: CARPET,
    fill(k, w, l, h) {
      k.add(
        [0, 1, l / 2 - 0.14, 9, 2.3, 0.1, ink],
        [0, 1.1, l / 2 - 0.22, 8.8, 2.1, 0.06, 0x8aa0b8, 0.3],
      )
      k.four(0, 4.4, white, 0x4a6a8a, 0, 1.6)
      k.add(
        [0.2, 1.08, 4.4, 0.5, 0.3, 0.05, ink],
        [0.2, 1.1, 4.36, 0.42, 0.24, 0.03, 0x7ad8f0, 0.9],
      )
      // Which way is it tilting? Rings that seem to move.
      for (const [x, z] of [
        [-w / 2 + 0.14, -4],
        [-w / 2 + 0.14, 1.4],
      ])
        for (let r = 0; r < 6; r++)
          k.add([
            x + r * 0.012,
            2.4 - (1.2 - r * 0.2),
            z + (r % 2 ? 0.08 : -0.08),
            0.03,
            2.4 - r * 0.4,
            2.4 - r * 0.4,
            r % 2 ? white : ink,
            0.2,
          ])
      // A big brain on a stand, two halves.
      k.add([6.4, 0, -3.4, 1.4, 1.2, 1.4, slate])
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4,
          y = 1.5 + (i / 22) * 0.9,
          r = sin((i / 22) * PI) * 0.5 + 0.14
        k.add([
          6.4 + cos(a) * r,
          y,
          -3.4 + sin(a) * r * 1.2,
          0.36,
          0.3,
          0.36,
          i % 2 ? 0xe89aa0 : 0xd8848e,
          0.1,
        ])
      }
      k.solid(6.4, -3.4, 1.6, 1.6)
      sofa(k, 6.6, 3.4, 3, 0x6a8a7a)
      strips(k, [-6, 6], [-5, 3], h)
      k.person(1.5, 4.4, -PI / 2, 1580, "A grad student", [
        "It pays ten dollars and takes an hour. No, I can’t say what it’s about.",
        "Interesting. You went left.",
      ])
      person(k, [[6, 3.3, 0, true]], 1581)
    },
  }),
  compsci: room("compsci", {
    name: "Computer Sciences",
    line: "The old home of the department. The machines still hum.",
    words: "Most of the department moved to Morgridge. The racks did not.",
    size: [22, 24, 4.6],
    wall: 0xc4c4cc,
    tiles: [0x8a8e98, 0x80848e],
    fill(k, w, l, h) {
      for (const z of [-7, -3, 1]) {
        screens(k, -5.6, z, 7.4, 0x5ad890)
        screens(k, 5.6, z, 7.4, 0x5ad890)
      }
      // Racks behind glass, blinking.
      for (let i = 0; i < 9; i++) {
        const x = -8.8 + i * 2.2
        k.add([x, 0, 9.6, 1.7, 3, 1.3, 0x22222e])
        for (let r = 0; r < 9; r++)
          for (let q = 0; q < 4; q++)
            k.add([
              x - 0.56 + q * 0.38,
              0.3 + r * 0.29,
              8.92,
              0.24,
              0.07,
              0.04,
              [0x5af0a0, 0x5ab0ff, 0xffb040, 0x5af0a0][(i + r * 3 + q * 5) % 4],
              (i * r + q) % 3 ? 1 : 0.2,
            ])
      }
      k.solid(0, 9.6, 20, 1.5)
      k.words(-1, 0, 3.4, 6, 0.8, "HELLO WORLD", "#101820", "#5af090", 12)
      strips(k, [-6, 0, 6], [-7, -1, 5], h)
      k.person(0, 5, PI, 1590, "Someone at two in the morning", [
        "It works on my machine.",
        "It was a semicolon. It’s always a semicolon.",
      ])
      person(
        k,
        [
          [-6.4, -7.95, 0, true],
          [3, -3.95, 0, true],
          [7, 0.05, 0, true],
        ],
        1591,
      )
    },
  }),
  spacescience: room("spacescience", {
    name: "Space Science and Engineering",
    line: "Where watching the weather from orbit began.",
    words:
      "Verner Suomi’s camera flew in 1966. The first full look at the weather from up there.",
    size: [20, 22, 7],
    wall: 0x2a3050,
    dado: 0x1c2240,
    tiles: [0x3a4060, 0x363c5a],
    fill(k, w, l, h) {
      globe(k, 0, 3, 1.6, 2.1, 0x3a78c8, 0x5aa860)
      k.add([0, 0, 1.6, 1.8, 0.8, 1.8, slate])
      k.solid(0, 1.6, 3.6, 3.6)
      // A satellite, wings out, on wires.
      k.add(
        [0, 5.3, -5, 1, 1, 1.3, 0xd8b860, 0.2],
        [0, 6.3, -5, 0.04, h - 6.3, 0.04, steel],
        [0, 5, -4.2, 0.6, 0.5, 0.4, ink],
      )
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          k.add([s * (1 + i * 0.9), 5.6, -5, 0.8, 0.06, 1.3, 0x2a4a9a, 0.3])
      // Storms on the far wall.
      for (const x of [-6, 0, 6]) {
        k.add(
          [x, 1.6, l / 2 - 0.16, 5.4, 3, 0.14, ink],
          [x, 1.7, l / 2 - 0.26, 5.2, 2.8, 0.05, 0x2a5a8a, 0.8],
        )
        for (let i = 0; i < 34; i++) {
          const a = i * 0.46 + x,
            r = 0.12 + i * 0.036
          k.add([
            x + cos(a) * r * 1.5,
            3.1 + sin(a) * r,
            l / 2 - 0.31,
            0.24,
            0.13,
            0.04,
            i % 9 ? 0xf0f4ff : 0xff7a4a,
            0.9,
          ])
        }
      }
      screens(k, -6, -2, 5, 0x5ab0ff)
      screens(k, 6, -2, 5, 0x5ab0ff)
      k.person(5, 5.4, PI, 1601, "A forecaster", [
        "Snow by Thursday. It’s Madison, I’d have said that without the satellite.",
        "That one’s live. Give it a wave, it’s 22,000 miles up.",
      ])
    },
  }),
  noland: room("noland", {
    name: "Noland Hall",
    line: "Zoology: bones, birds, and drawers with labels.",
    words:
      "Everything in here was alive once, and is extremely well labeled now.",
    size: [22, 22, 5],
    wall: 0xccc4b0,
    tiles: TERRAZZO,
    fill(k, w, l, h) {
      bones(k, -5, -2, 4.6, 1.9)
      bones(k, 5.4, -2, 3, 1.1)
      bones(k, 0, 5, 6, 2.4)
      // Cases of birds down one side.
      for (let i = 0; i < 6; i++) {
        const z = -7.6 + i * 3
        k.add(
          [w / 2 - 0.6, 0, z, 1, 0.8, 2.7, oak],
          [w / 2 - 0.6, 0.8, z, 0.9, 1.9, 2.6, 0xd8ecf4, 0.15],
        )
        for (let q = 0; q < 6; q++) {
          const c = [0xc83a34, 0x3a6ac8, 0xe0b03a, 0x4a4a54, 0x5a8a4a][
              (i * 3 + q) % 5
            ],
            y = 1 + floor(q / 3) * 0.9,
            u = z - 0.8 + (q % 3) * 0.8
          k.add(
            [w / 2 - 1.12, y, u, 0.2, 0.3, 0.42, c, 0.1],
            [w / 2 - 1.14, y + 0.24, u + 0.2, 0.18, 0.2, 0.2, c, 0.1],
            [w / 2 - 1.14, y + 0.3, u + 0.36, 0.08, 0.06, 0.14, 0xe0a030],
          )
        }
      }
      k.solid(w / 2 - 0.6, 0, 1.3, 18)
      // Drawers, floor to shoulder, on the other.
      for (let i = 0; i < 16; i++)
        for (let r = 0; r < 5; r++)
          k.add(
            [
              -w / 2 + 0.5,
              r * 0.44,
              -8 + i * 1.04,
              0.9,
              0.4,
              1,
              (i + r) % 2 ? honey : maple,
            ],
            [
              -w / 2 + 0.98,
              r * 0.44 + 0.12,
              -8 + i * 1.04,
              0.05,
              0.16,
              0.34,
              white,
              0.1,
            ],
          )
      k.solid(-w / 2 + 0.5, 0, 1.2, 17.4)
      strips(k, [-5, 5], [-6, 0, 6], h)
      k.person(-1.6, -5.4, 0, 1610, "The curator", [
        "Please don’t pet the wolverine. We’ve asked everybody.",
        "The badger’s in the back. He’s shy.",
      ])
    },
  }),
  edsciences: room("edsciences", {
    name: "Educational Sciences",
    line: "How people learn, studied by people still learning.",
    words: "The small chairs are for research. Go ahead.",
    size: [20, 20, 4.6],
    wall: 0xf0e4cc,
    dado: 0x5a9ab0,
    tiles: [0xd0b080, 0xc8a878],
    fill(k, w, l, h) {
      k.add([0, 0.01, 1, 8, 0.03, 7, 0x4a8ab8])
      for (let i = 0; i < 12; i++)
        k.add([
          -3.4 + (i % 4) * 2.2,
          0.04,
          -1.2 + floor(i / 4) * 2.2,
          1.1,
          0.03,
          1.1,
          [red, 0xe0b03a, leaf, 0x8a5ac8][(i * 5) % 4],
          0.1,
        ])
      // Little tables, little chairs.
      for (const [x, z] of [
        [-6.6, -3],
        [6.6, -3],
        [-6.6, 3],
        [6.6, 3],
      ]) {
        k.add(
          [x, 0.52, z, 1.7, 0.08, 1.7, white],
          [x, 0, z, 0.2, 0.52, 0.2, steel],
        )
        for (const [a, b] of [
          [1.2, 0],
          [-1.2, 0],
          [0, 1.2],
          [0, -1.2],
        ])
          k.add([
            x + a,
            0,
            b + z,
            0.4,
            0.34,
            0.4,
            [red, 0x3a6ac8, 0xe0b03a][(floor(x + b) + 30) % 3],
          ])
        k.solid(x, z, 2.8, 2.8)
      }
      board(k, l, 9, 0xf4f4f0, 0x3a6ac8, 3)
      "ABCDEFGH".split("").forEach((c, i) =>
        k.pictures.push({
          wide: 0.7,
          high: 0.7,
          at: [-w / 2 + 0.16, 3.4, -5.6 + i * 1.5],
          yaw: PI / 2,
          w: 18,
          h: 18,
          draw: (g) => {
            g.fillStyle = ["#d8303f", "#3f7fc8", "#2f8a5a", "#e08a2a"][i % 4]
            g.fillRect(0, 0, 18, 18)
            g.fillStyle = "#ffffff"
            g.textBaseline = "top"
            g.font = "bold 14px monospace"
            g.fillText(c, 5, 3)
          },
        }),
      )
      stack(k, w / 2 - 0.8, 0, 3, 1.4)
      strips(k, [-5, 5], [-5, 3], h)
      person(k, [[2, 6, PI]], 1620)
    },
  }),
  medical: room("medical", {
    name: "Medical Sciences",
    line: "The old medical school, with its steep little theater.",
    words: "Doctors have been fainting in these seats for a hundred years.",
    size: [18, 22, 7],
    wall: 0xd8d4c4,
    dado: 0x4a6a5a,
    tiles: [0xd8d4cc, 0x9aa8a0],
    fill(k, w, l, h) {
      seats(k, w, -5.6, 3, 0x6a4a34, false, 1.2)
      board(k, l, 10, 0x2f4a40, 0xf0e8d8, 6)
      // The skeleton everybody calls Steve.
      const x = 4.6,
        z = 7.4
      k.add(
        [x, 0, z, 1, 0.12, 1, ink],
        [x, 0.1, z + 0.2, 0.06, 2.3, 0.06, steel],
        [x, 2.02, z, 0.34, 0.36, 0.34, bone, 0.1],
        [x - 0.08, 2.16, z - 0.18, 0.08, 0.08, 0.04, ink],
        [x + 0.08, 2.16, z - 0.18, 0.08, 0.08, 0.04, ink],
        [x, 1.1, z, 0.1, 0.92, 0.1, bone],
        [x, 1.02, z, 0.42, 0.18, 0.24, bone],
        [x, 1.84, z, 0.66, 0.07, 0.1, bone],
      )
      for (let i = 0; i < 6; i++)
        k.add([x, 1.3 + i * 0.09, z, 0.5 - i * 0.03, 0.045, 0.3, bone, 0.05])
      for (const s of [-1, 1])
        k.add(
          [x + s * 0.36, 0.96, z, 0.07, 0.9, 0.07, bone],
          [x + s * 0.14, 0.12, z, 0.09, 0.94, 0.09, bone],
        )
      k.solid(x, z, 1.1, 1.1)
      k.add(
        [-3.4, 0, 7.4, 3, 1.1, 1.1, 0xd8d0c8],
        [-3, 1.1, 7.4, 0.3, 0.5, 0.3, ink],
      )
      k.solid(-3.4, 7.4, 3.2, 1.3)
      skylight(k, 0, 5, 8, 6, h)
      for (const q of [-6, 6]) k.lamp(q, -2, 0xf4f0e0, 4.6, 1)
      person(
        k,
        [
          [-4, -4.2, 0, true],
          [5, -1.2, 0, true],
          [3, 1.8, 0, true],
        ],
        1630,
      )
      k.person(0.6, 8.8, 0, 1634, "A resident", [
        "That’s Steve. He’s very thin, and very patient.",
        "Two hundred and six. There’s a quiz.",
      ])
    },
  }),
  kinghall: room("kinghall", {
    name: "King Hall",
    line: "Soil science. Yes, it’s about dirt. No, don’t call it that.",
    words: "Six feet of Wisconsin, framed and hung on the wall.",
    size: [18, 20, 5],
    wall: 0xe0d4b8,
    dado: 0x6a4a30,
    tiles: BOARDS,
    fill(k, w, l, h) {
      // Slices of ground from around the state, side by side.
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const z = -7 + i * 2.2,
            x = s * (w / 2 - 0.2)
          k.add([x, 0.5, z, 0.2, 3.3, 1.3, oak])
          let y = 0.6
          ;[1, 0.8, 0.6, 0.45, 0.25].forEach((t, j) => {
            const tall = t * (0.8 + ((i * 3 + j) % 4) * 0.1)
            k.add([
              x - s * 0.12,
              y,
              z,
              0.1,
              tall,
              1.1,
              [
                [0xc8a878, 0xb0603a, 0xa04a30, 0x6a4a34, 0x3a2a24],
                [0xd8c8a0, 0xc89a5a, 0x9a6a3a, 0x5a4230, 0x2a2220],
                [0xa8a090, 0x8a7a64, 0x6a5a48, 0x4a3a30, 0x2a2420],
              ][i % 3][j],
              0.05,
            ])
            y += tall
          })
          k.add([x - s * 0.13, y - 0.02, z, 0.12, 0.16, 1.1, leaf, 0.05])
        }
      lab(k, -2.8, 0, 4.4)
      lab(k, 2.8, 4, 4.4)
      // Trays of seedlings under lamps.
      for (let i = 0; i < 3; i++) {
        k.add(
          [-5 + i * 5, 0, 8.2, 4, 0.9, 1.4, honey],
          [-5 + i * 5, 2.2, 8.2, 3.8, 0.1, 0.4, 0xffa0f0, 1],
        )
        for (let q = 0; q < 10; q++)
          k.add([
            -6.7 + i * 5 + q * 0.38,
            0.9,
            8.2,
            0.16,
            0.3 + (q % 3) * 0.12,
            0.7,
            leaf,
            0.1,
          ])
      }
      k.solid(0, 8.2, 15, 1.6)
      strips(k, [-4, 4], [-5, 2], h)
      k.person(0.6, -4.6, 0.4, 1640, "A soil scientist", [
        "Our state soil has a name. It’s Antigo silt loam, and it’s lovely.",
        "Dirt is what’s under your nails. This is soil.",
      ])
    },
  }),
  genetics: room("genetics", {
    name: "Genetics and Biotechnology",
    line: "Two strands, five floors.",
    words:
      "The staircase in the middle isn’t for climbing. It’s you, magnified.",
    size: [20, 24, 11],
    wall: 0xe8e4dc,
    tiles: TERRAZZO,
    fill(k, w, l, h) {
      const n = 46
      for (let i = 0; i < n; i++) {
        const a = i * 0.34,
          y = 0.6 + (i / n) * (h - 1.2)
        for (const s of [0, PI])
          k.add([
            cos(a + s) * 1.9,
            y,
            2 + sin(a + s) * 1.9,
            0.5,
            0.3,
            0.5,
            s ? 0x3a7ac8 : red,
            0.25,
          ])
        if (i % 3 === 0)
          for (let q = -3; q <= 3; q++)
            k.add([
              cos(a) * q * 0.46,
              y + 0.08,
              2 + sin(a) * q * 0.46,
              0.42,
              0.14,
              0.42,
              q < 0 ? 0xf0c04a : 0x5ac08a,
              0.3,
            ])
      }
      k.add([0, 0, 2, 5, 0.5, 5, slate])
      k.solid(0, 2, 5, 5)
      gallery(k, w, l, 3.8, 2.8)
      gallery(k, w, l, 7.4, 2.8)
      skylight(k, 0, 2, 10, 16, h)
      front(k, w, l, 0.6, h - 2)
      sofa(k, -6, -6, 3.4, 0x3a7ac8)
      sofa(k, 6, -6, 3.4, 0x3a7ac8)
      person(
        k,
        [
          [-6, -6, 0, true],
          [4, -3, 2],
          [-4.4, 7, 1],
        ],
        1650,
      )
    },
  }),
  animal: room("animal", {
    name: "Animal Sciences",
    line: "The state’s other mascot lives here.",
    words: "She’s fiberglass. The students talk to her anyway.",
    size: [22, 20, 5.4],
    wall: 0xe4dcc8,
    dado: 0x8a4a34,
    tiles: [0xb8a890, 0xb0a088],
    fill(k, w, l, h) {
      // A Holstein, life size, on a stand.
      const cow = (x: number, z: number, s: number, c: number) => {
        k.add(
          [x, 1.1, z, 2.6, 1.3, 1.1, white],
          [x + s * 1.6, 1.7, z, 0.9, 0.8, 0.7, white],
          [x + s * 2, 1.68, z, 0.4, 0.44, 0.62, 0xe8a8a0],
          [x - 0.5, 1.3, z, 0.9, 0.9, 1.14, c],
          [x + 0.7, 1.7, z, 0.7, 0.72, 1.14, c],
          [x + s * 1.5, 2.1, z, 0.5, 0.42, 0.72, c],
          [x - s * 0.5, 0.86, z, 0.6, 0.3, 0.6, 0xf0b0a8],
          [x - s * 1.36, 0.9, z, 0.1, 1.3, 0.1, c],
        )
        for (const a of [-1, 1])
          for (const b of [-0.36, 0.36])
            k.add([x + a, 0.2, z + b, 0.28, 1, 0.28, white])
        for (const b of [-0.5, 0.5])
          k.add([x + s * 1.36, 2.2, z + b, 0.2, 0.14, 0.4, c])
        k.add([x, 0, z, 4.4, 0.2, 2, honey])
        k.solid(x, z, 4.6, 2.2)
      }
      cow(-4, 2, 1, ink)
      cow(5, 4.6, -1, 0x8a4a2a)
      // Hens in a nest box, because of course.
      for (let i = 0; i < 4; i++) {
        const z = -5 + i * 1.6,
          x = w / 2 - 0.8
        k.add(
          [x, 0.6, z, 1.2, 1.2, 1.4, honey],
          [x - 0.4, 0.8, z, 0.6, 0.5, 0.6, i % 2 ? white : 0xb86a3a],
          [x - 0.7, 1.2, z, 0.24, 0.28, 0.24, i % 2 ? white : 0xb86a3a],
          [x - 0.7, 1.46, z, 0.06, 0.12, 0.2, 0xd8303f],
          [x - 0.88, 1.28, z, 0.12, 0.08, 0.08, 0xf0b030],
        )
      }
      k.solid(w / 2 - 0.8, -2.6, 1.4, 6.6)
      for (let i = 0; i < 9; i++)
        k.add([
          -9 + (i % 3) * 1.4,
          floor(i / 3) * 0.7,
          8.6,
          1.3,
          0.68,
          1,
          i % 2 ? 0xe0b85a : 0xd4a84a,
        ])
      k.solid(-7.6, 8.6, 4.4, 1.2)
      board(k, l, 6, 0x2f4a40, 0xf0e8d8, 5)
      panes(k, w, -1, -8, 4, 1.2, 2.8)
      strips(k, [-5, 5], [-5, 3], h)
      k.person(-1, -2.4, 0, 1660, "A dairy science major", [
        "The real ones are up the hill. They’re up earlier than you.",
        "Babcock’s ice cream starts here. Well, over there.",
      ])
    },
  }),
  materials: room("materials", {
    name: "Materials Science",
    line: "Hot metal, cold air, small cracks under big lenses.",
    words: "The red one is as hot as it looks.",
    size: [20, 22, 5.4],
    wall: 0xb8a48c,
    dado: 0x5a4a44,
    tiles: [0x7a7478, 0x726c70],
    fill(k, w, l, h) {
      k.duct(5)
      // The furnace.
      k.add(
        [-6, 0, 6.6, 4, 3.2, 3, 0x4a4450],
        [-6, 0.9, 5.06, 1.7, 1.3, 0.1, 0xff6a2a, 1],
        [-6, 1.2, 5, 1, 0.7, 0.06, 0xffd060, 1],
        [-6, 3.2, 6.6, 0.9, h - 3.2, 0.9, steel],
        [-6, 0, 3.6, 1.6, 0.7, 1.4, slate],
        [-6, 0.7, 3.6, 0.9, 0.24, 0.4, 0xff8a3a, 1],
      )
      k.solid(-6, 6.6, 4.2, 3.2)
      k.solid(-6, 3.6, 1.8, 1.6)
      lab(k, 4.6, -3, 6)
      lab(k, 4.6, 2, 6)
      // The big microscope, a column and three screens.
      k.add(
        [4.6, 0, 7.6, 1.6, 1, 1.6, white],
        [4.6, 1, 7.6, 0.8, 2.6, 0.8, 0xd8d4dc],
        [4.6, 2, 7.6, 1, 0.24, 1, 0x3a6ac8, 0.2],
      )
      for (let i = 0; i < 3; i++)
        k.add(
          [7 + i * 0.9, 1.1, 7 + i * 0.3, 0.8, 0.6, 0.08, ink],
          [7 + i * 0.9, 1.15, 6.95 + i * 0.3, 0.7, 0.5, 0.03, 0xb8c4d0, 0.8],
        )
      k.solid(6.2, 7.6, 5, 1.8)
      // Samples: iron, copper, gold, glass.
      for (let i = 0; i < 10; i++)
        k.add([
          -w / 2 + 0.4,
          1.3 + (i % 2) * 0.7,
          -6 + floor(i / 2) * 1.2,
          0.4,
          0.36,
          0.6,
          [0x8a8894, 0xc8703a, 0xe8c04a, 0x9ad8e8, 0x5a5a68][(i * 3) % 5],
          0.25,
        ])
      strips(k, [-3, 3], [-6, 0], h)
      k.person(-3.6, 4.4, -1.2, 1670, "Somebody in a face shield", [
        "Eleven hundred degrees. Stay on that side of the line.",
        "We break things on purpose here. It’s a degree.",
      ])
    },
  }),
  research: room("research", {
    name: "Engineering Research",
    line: "Down in the basement they make a very small star.",
    words: "Plasma, held in a ring by magnets, for about as long as a blink.",
    size: [24, 24, 8],
    wall: 0x8a8890,
    dado: 0x4a4854,
    tiles: [0x6a6872, 0x64626c],
    fill(k, w, l, h) {
      // A ring of coils with something bright inside it.
      const cx = 0,
        cz = 2.4,
        R = 3.3
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * PI * 2
        k.add([
          cx + cos(a) * R,
          2.2,
          cz + sin(a) * R,
          0.7,
          0.7,
          0.7,
          i % 2 ? 0xe07aff : 0xff9ae0,
          1,
        ])
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2,
          x = cx + cos(a) * R,
          z = cz + sin(a) * R
        for (const [r, y, wide, tall] of [
          [0, 1.1, 1.9, 0.5],
          [0, 3.4, 1.9, 0.5],
          [0.95, 1.1, 0.5, 2.8],
          [-0.95, 1.1, 0.5, 2.8],
        ])
          k.add([
            x + cos(a) * r,
            y,
            z + sin(a) * r,
            wide,
            tall,
            0.44,
            i % 3 ? 0xc87a3a : 0xb8b4c0,
            0.08,
            -a,
          ])
        k.add([x, 0, z, 0.4, 1.1, 0.4, slate])
      }
      k.add(
        [cx, 0, cz, 1.4, 5.4, 1.4, 0x9a98a8],
        [cx, 5.4, cz, 2.6, 0.4, 2.6, slate],
      )
      k.solid(cx, cz, 9.4, 9.4)
      for (const s of [-1, 1]) {
        k.add([s * 8.4, 5.6, 2.4, 0.4, 0.4, 14, 0xc87a3a])
        for (let i = 0; i < 4; i++) {
          k.add([s * (w / 2 - 0.9), 0, -2 + i * 3.4, 1.4, 2.6, 2.8, 0x3a4a5a])
          for (let q = 0; q < 6; q++)
            k.add([
              s * (w / 2 - 1.64),
              0.8 + (q % 3) * 0.5,
              -2.8 + i * 3.4 + floor(q / 3) * 1.4,
              0.06,
              0.22,
              0.5,
              [0x5af0a0, 0xffb040, 0xff5a4a][(q + i) % 3],
              0.9,
            ])
        }
        k.solid(s * (w / 2 - 0.9), 3.1, 1.6, 13.4)
      }
      screens(k, 0, -6.4, 8, 0xe08aff)
      // A yellow line nobody is to cross.
      for (let i = 0; i < 18; i++)
        k.add([-8.5 + i, 0.02, -3.6, 0.6, 0.03, 0.24, 0xf0c030, 0.3])
      strips(k, [-7, 7], [-6, 2, 9], h)
      k.person(-2.4, -7.6, 0.5, 1680, "A plasma physicist", [
        "Ten million degrees in the middle. Thirty years away, same as ever.",
        "If the lights dim, that was us.",
      ])
    },
  }),
  education: room("education", {
    name: "the Education Building",
    line: "A gallery up front and a sunny stair behind.",
    words: "It’s 1900 on the outside and noon on the inside.",
    size: [20, 24, 9],
    wall: 0xf0e8dc,
    tiles: [0xb88a5a, 0xb08252],
    fill(k, w, l, h) {
      gallery(k, w, l, 4.2, 2.8, honey)
      skylight(k, 0, 2, 9, 14, h)
      k.stairs(0, 4.6, 4.4, 4.2, maple)
      // Pictures in frames, student work, and three plinths.
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const z = -8.6 + i * 3.4,
            c = [
              [0xe86a5a, 0x3a6a9a],
              [0xf0c04a, 0x5a3a7a],
              [0x5ab08a, 0xf4e8d8],
              [0x3a4a8a, 0xf08ab0],
            ][(i + (s > 0 ? 2 : 0)) % 4]
          k.add(
            [s * (w / 2 - 0.12), 1.3, z, 0.1, 1.8, 2.2, ink],
            [s * (w / 2 - 0.19), 1.4, z, 0.04, 1.6, 2, c[0], 0.2],
            [s * (w / 2 - 0.22), 1.6, z - 0.4, 0.03, 0.8, 0.7, c[1], 0.2],
            [s * (w / 2 - 0.22), 2.2, z + 0.4, 0.03, 0.5, 0.8, c[1], 0.2],
            [s * (w / 2 - 1), 3.9, z, 0.2, 0.2, 0.2, 0xffe8b0, 1],
          )
        }
      for (const [x, z, c] of [
        [-4, -5, 0xc86a4a],
        [4, -5, 0x4a8ab0],
        [-4, 0, 0xe0c090],
      ]) {
        k.add(
          [x, 0, z, 1, 1.1, 1, white],
          [x, 1.1, z, 0.44, 0.3, 0.44, c, 0.1],
          [x, 1.4, z, 0.64, 0.4, 0.64, c, 0.1],
          [x, 1.8, z, 0.3, 0.36, 0.3, c, 0.1],
        )
        k.solid(x, z, 1.2, 1.2)
      }
      k.plant(6, 9.6)
      k.plant(-6, 9.6)
      reading(k, 4.6, 1.2, 3, 0x3a7a8a, maple)
      person(
        k,
        [
          [-2.4, -4.4, -PI / 2],
          [2.6, -6.2, 0.8],
          [6, -2, PI / 2],
        ],
        1690,
      )
    },
  }),
}
