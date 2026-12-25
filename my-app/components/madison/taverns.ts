// The bars everybody knows, outside: each one matched to photographs of its
// own front, on its own lot. The rooms behind the doors are in barrooms.ts.
import type { Kit } from "./avenue"
import { SKIN } from "./blocks"
import { mason, type Cap, type Face } from "./towers"
type P2 = [number, number]
const { hypot, round, max, PI, sin } = Math

// Outlines these stand in for.
export const tavernIds = [1095, 4081, 1318, 1161, 3009, 1987, 2114, 2086]
// Where to stand outside each one.
export const stoops: Record<string, { at: P2; out: number }> = {
  wandos: { at: [-955.4, 158], out: 0.6 },
  doubleu: { at: [-1004, 156.4], out: 0 },
  churchkey: { at: [-1051, 156.4], out: 0 },
  nitty: { at: [-945.8, 312], out: -PI / 2 },
  brats: { at: [-971.4, -7], out: PI },
  vintage: { at: [-926, 186.6], out: PI },
  chasers: { at: [-728.6, 85.4], out: 0.8 },
  jordans: { at: [-1959, 764], out: 0 },
  sconnie: { at: [-2057, 796], out: PI },
  luckys: { at: [-1949, 780.8], out: PI },
}

export function buildTaverns(k: Kit, face: Face, cap: Cap, plans: P2[][]) {
  const { PLAIN, LIGHT, LIFT, quad, box, ring, gable, height } = k
  const m = mason(k, face, cap)
  const { plan, box4, site, mass, band, on, name, sign } = m
  const deck = 0x565062,
    white = 0xfff6e6,
    red = 0xb01f2e,
    black = 0x1e1c26
  // A flat piece on the wall in front of you, once `on` has turned the kit.
  const tile = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    out: number,
    rgb: number,
    kind = PLAIN,
    glow = 0.1,
  ) =>
    quad(
      [x1, y0, -out],
      [x0, y0, -out],
      [x0, y1, -out],
      [x1, y1, -out],
      rgb,
      kind,
      glow,
    )
  const lit = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    out = 0.1,
    c = 0xffd39a,
  ) => tile(x0, x1, y0, y1, out, c, LIGHT, 0.82)
  const door = (x: number, c: number, w = 1.3, out = 0.12) => {
    tile(x - w / 2 - 0.12, x + w / 2 + 0.12, 0, 2.7, out, black)
    tile(x - w / 2, x + w / 2, 0.05, 2.55, out + 0.03, c)
    lit(x - w / 2 + 0.2, x + w / 2 - 0.2, 0.9, 2.3, out + 0.05)
  }
  // Panes from x0 to x1 with bars between.
  const glass = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    many: number,
    frame: number,
    share = 0.8,
    out = 0.1,
  ) => {
    tile(x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, out, frame)
    const w = (x1 - x0) / many
    for (let i = 0; i < many; i++) {
      const a = x0 + i * w + 0.06,
        on_ = sin(i * 12.9 + x0 * 3.1 + y0) * 0.5 + 0.5 < share
      tile(
        a,
        a + w - 0.12,
        y0,
        y1,
        out + 0.03,
        on_ ? 0xffd39a : 0x3c4a66,
        on_ ? LIGHT : PLAIN,
        on_ ? 0.8 : 0.2,
      )
    }
  }
  // Cloth on a frame, striped or not, with a valance.
  const awning = (
    x0: number,
    x1: number,
    y: number,
    reach: number,
    a: number,
    b = a,
    edge = b,
    drop = 1,
  ) => {
    const n = a === b ? 1 : max(2, round((x1 - x0) / 0.5)),
      w = (x1 - x0) / n
    for (let i = 0; i < n; i++) {
      const u = x0 + i * w,
        v = u + w,
        c = i % 2 ? b : a
      quad(
        [v, y - drop, -reach],
        [u, y - drop, -reach],
        [u, y, -0.12],
        [v, y, -0.12],
        c,
        PLAIN,
        0.12,
      )
      tile(u, v, y - drop - 0.32, y - drop, reach, a === b ? edge : c)
    }
    for (const [u, q] of [
      [x0, 0],
      [x1, 1],
    ]) {
      const p: [number, number, number][] = [
        [u, y - drop - 0.32, -reach],
        [u, y - drop - 0.32, -0.12],
        [u, y, -0.12],
        [u, y - drop, -reach],
      ]
      if (q) p.reverse()
      quad(p[0], p[1], p[2], p[3], a, PLAIN, 0.06)
    }
  }
  // Black iron railing between two points, bars and all.
  const rail = (a: P2, b: P2, c = black, tall = 1.05) => {
    const l = hypot(b[0] - a[0], b[1] - a[1])
    on(a, b, 0)
    box(l / 2, tall - 0.06, 0, l, 0.08, 0.08, c)
    box(l / 2, 0.16, 0, l, 0.06, 0.06, c)
    for (let u = 0; u <= l; u += 0.55) box(u, 0, 0, 0.05, tall, 0.05, c)
    k.reset()
  }
  const table = (
    x: number,
    z: number,
    long: number,
    turn: number,
    shade?: number,
  ) => {
    k.place(x, z, turn, height(x, z) + 0.36)
    box(0, 0.72, 0, long, 0.1, 0.9, 0xa9714e, 0xb98460)
    for (const q of [-1, 1]) {
      box(0, 0.42, q * 0.85, long, 0.08, 0.36, 0x8a5a3c)
      box(q * long * 0.36, 0, 0, 0.1, 0.72, 1.5, black)
    }
    if (shade !== undefined) {
      box(0, 0.8, 0, 0.07, 1.7, 0.07, 0xd7cfe6)
      ring(0, 2.3, 0, 1.5, 0.05, 0.55, shade, 0, 8, PLAIN, 0.25)
    }
    k.reset()
  }
  const bulbs = (a: P2, b: P2, y: number, n: number) => {
    on(a, b, 0)
    const l = hypot(b[0] - a[0], b[1] - a[1])
    for (let i = 0; i <= n; i++)
      box(
        (l * i) / n,
        y - sin((PI * i) / n) * 0.45,
        0,
        0.16,
        0.16,
        0.16,
        0xffe5aa,
        0,
        LIGHT,
        1,
      )
    k.reset()
  }
  // Letters one under the other, on both faces of a blade that sticks out.
  const blade = (
    text: string,
    a: P2,
    b: P2,
    u: number,
    y: number,
    px: number,
    ink: number,
    board: number,
    trim: number,
  ) => {
    on(a, b, u, y)
    const tall = text.length * px * 7.4 + px * 3
    box(0, 0, -0.75, 0.3, tall, px * 6, board, trim, PLAIN, 0.3)
    box(0, -0.1, -0.75, 0.22, tall + 0.2, px * 6.6, trim, trim, PLAIN, 0.4)
    text.split("").forEach((c, i) => {
      for (const q of [-1, 1])
        sign(
          c,
          q * 0.17,
          tall - px * 7.6 - i * px * 7.4,
          -0.75,
          px,
          ink,
          [0, -q],
          LIGHT,
          1,
        )
    })
    k.reset()
  }

  // ------------------------------------------------------------------ Wando's
  // 602 University at Frances: three floors of brown brick, a white bay with
  // red trim round the corner, black awnings, and the name down the corner.
  {
    const w = -973,
      e = -957,
      n = 137.5,
      s = 156,
      brick = 0x7a4a36
    site(box4(-1010, e, n, s))
    mass(box4(w, e, n, s), 0, 11.6, {
      rgb: brick,
      rows: 3,
      cap: { h: 0.7, out: 0.35, rgb: red },
      roof: deck,
    })
    const fronts: [P2, P2, number][] = [
      // Along the avenue, then along Frances, each read with its outside left.
      [[w, s], [e, s], 16],
      [[e, s], [e, n], 18.5],
    ]
    for (const [p, q, l] of fronts) {
      const south = p[1] === q[1],
        [from, to] = facing(p, q, south ? S : E)
      on(from, to, 0)
      tile(0, l, -1, 3.5, 0.08, black)
      if (south) glass(3.6, l - 2.4, 0.9, 2.7, 6, red)
      else glass(1.4, l - 4, 0.9, 2.7, 7, red)
      door(south ? 1.8 : l - 1.8, 0x8c1f2c, 1.1)
      awning(
        south ? -0.6 : l - 9,
        south ? 9.4 : l + 0.6,
        4.1,
        2.1,
        black,
        black,
        red,
        1.1,
      )
      k.reset()
      name(
        "WANDOS",
        from,
        to,
        south ? 4.4 : l - 4.2,
        3.24,
        0.17,
        white,
        undefined,
        1.75,
      )
      name(
        "BAR GRILL",
        from,
        to,
        south ? 4.4 : l - 4.2,
        2.63,
        0.05,
        white,
        undefined,
        2.14,
      )
      // Red lintels upstairs.
      on(from, to, 0)
      for (let u = south ? 4.6 : 0.8; u < l - (south ? 1.6 : 4.6); u += 3.2)
        for (const y of [4.9, 8.4]) {
          glass(u, u + 1.5, y, y + 1.9, 2, white, 0.5, 0.14)
          tile(u - 0.2, u + 1.7, y + 2.05, y + 2.3, 0.18, red)
        }
      k.reset()
    }
    // The bay that turns the corner.
    k.place(e, s, 0, m.base() * LIFT)
    ring(0, 4.2, 0, 3.1, 3.1, 6.6, 0xf2ece4, red, 12)
    for (const y of [4.1, 7.3, 10.6])
      ring(0, y, 0, 3.4, 3.4, 0.42, red, red, 12)
    for (let i = 0; i < 6; i++) {
      const t = -PI / 3 - 0.2 + i * 0.52 + 0.2,
        c = Math.cos(t),
        d = sin(t)
      for (const y of [4.9, 8.1]) {
        const x0 = 3.16
        quad(
          [x0 * c - 0.6 * d * -1, y, x0 * d + 0.6 * c * -1],
          [x0 * c + 0.6 * d * -1, y, x0 * d - 0.6 * c * -1],
          [x0 * c + 0.6 * d * -1, y + 1.9, x0 * d - 0.6 * c * -1],
          [x0 * c - 0.6 * d * -1, y + 1.9, x0 * d + 0.6 * c * -1],
          i % 3 ? 0x46587a : 0xffcf98,
          i % 3 ? PLAIN : LIGHT,
          i % 3 ? 0.2 : 0.8,
        )
      }
    }
    k.reset()
    {
      // Down the corner, facing both streets.
      k.place(e + 2.3, s + 2.3, PI * 0.75, m.base() * LIFT)
      box(0, 5, -0.9, 0.34, 6.2, 1.2, black, black, PLAIN, 0.3)
      "WANDOS".split("").forEach((c, i) => {
        for (const q of [-1, 1])
          sign(
            c,
            q * 0.19,
            10.1 - i * 0.95,
            -0.9,
            0.13,
            white,
            [0, -q],
            LIGHT,
            1,
          )
      })
      k.reset()
    }
    // Tables on Frances behind a silver rail.
    rail([e + 4, 138], [e + 4, 149], 0xb8b4c4)
    rail([e + 0.4, 138], [e + 4, 138], 0xb8b4c4)
    for (const z of [140, 143.4, 146.8])
      table(e + 2.1, z, 1.6, 0, z === 143.4 ? undefined : red)

    // Next door: two floors of orange brick over small shops.
    const shops: [number, number, string, number, number][] = [
      [-977, w, "DAGU NOODLE", 0xa8282c, 0xffd890],
      [-981, -977, "HAIR FORUM", 0x2a2434, white],
      [-985, -981, "A8 CHINA", 0xb8283a, 0xffd890],
      [-989.2, -985, "SUSHI EXPRESS", 0x2a2434, white],
      [-993.4, -989.2, "MOMS BAR", 0x4a2a5a, 0xff9ac0],
      [-997.6, -993.4, "ESTACION INKA", 0xc8641e, white],
    ]
    mass(box4(-985, w, n, s), 0, 8, {
      rgb: 0x9a5638,
      rows: 2,
      cap: { h: 0.6, out: 0.2, rgb: 0x7a4632 },
      roof: deck,
    })
    mass(box4(-997.6, -985, n, s), 0, 10, {
      rgb: 0x7e4636,
      rows: 3,
      cap: { h: 0.7, out: 0.3, rgb: 0xb09a88 },
      roof: deck,
    })
    for (const [x0, x1, text, tone, ink] of shops) {
      const [p, q] = facing([x0, s], [x1, s], S),
        l = x1 - x0
      on(p, q, 0)
      tile(0.1, l - 0.1, -1, 3.7, 0.06, 0x2a2630)
      glass(0.5, l - 2, 0.7, 2.7, 2, 0x4a4450)
      door(l - 1.1, 0x4a3a44, 1)
      k.reset()
      name(
        text,
        p,
        q,
        l / 2,
        2.85,
        Math.min(0.12, (l - 0.7) / (text.length * 4)),
        ink,
        tone,
        0.35,
      )
    }

    // --------------------------------------------------------------- Double U
    // 620: tan brick with a roof deck, and the two U's one inside the other.
    const du: [P2, P2] = facing([-1010, s - 1.6], [-998, s - 1.6], S)
    mass(box4(-1010, -998, 128, s - 1.6), 0, 6.6, {
      rgb: 0x8a7052,
      rows: 1,
      cap: { h: 0.4, out: 0.1, rgb: 0x9a5a44 },
      roof: 0x7a6a60,
      walls: { 0: { skin: 0 }, 1: { skin: 0 }, 2: { skin: 0 }, 3: { skin: 0 } },
    })
    on(du[0], du[1], 0)
    tile(0, 12, 0, 6.6, 0.04, 0x8a7052)
    glass(1, 7.4, 0.7, 2.8, 4, 0x9a5a44)
    door(9.4, 0x3a3440, 1.8)
    for (const [x, c, o] of [
      [6.6, red, 0.2],
      [6, white, 0.32],
    ]) {
      tile(x + 0.55, x + 1, 3.6, 6, o, c, LIGHT, 0.7)
      tile(x - 0.9, x - 0.45, 3.6, 6, o, c, LIGHT, 0.7)
      tile(x - 0.9, x + 1, 3.2, 3.66, o, c, LIGHT, 0.7)
    }
    k.reset()
    name("THE DOUBLE U", du[0], du[1], 3, 4.4, 0.1, white, undefined, 0.2)
    rail([-1009.6, s - 2], [-998.4, s - 2], 0xd8d0c8, 7.8)
    for (const x of [-1006.6, -1001.6]) {
      k.place(x, 148, 0, (m.base() + 6.6) * LIFT)
      box(0, 0, 0, 0.07, 2.4, 0.07, 0xd7cfe6)
      ring(0, 2.3, 0, 1.7, 0.05, 0.6, red, 0, 8, PLAIN, 0.25)
      box(0, 0.7, 0, 1.6, 0.1, 1.6, 0xa9714e)
      k.reset()
    }

    // ------------------------------------------------------ Liquid and Ruby
    // 624: a low front of tan brick that bows out, with blue light in it.
    const bow: P2[] = plan([
      [-1036, 113],
      [-1017, 113],
      [-1017, 151],
      [-1022, 154],
      [-1029, 155],
      [-1036, 154],
    ])
    mass(bow, 0, 6.4, {
      rgb: 0x9a7c56,
      skin: SKIN.brick,
      rows: 1,
      cap: { h: 0.5, out: 0.1, rgb: 0x8a6c4a },
      roof: deck,
      walls: { 0: { skin: 0 } },
    })
    for (const [p, q] of [
      [
        [-1036, 154],
        [-1029, 155],
      ],
      [
        [-1029, 155],
        [-1022, 154],
      ],
    ] as [P2, P2][]) {
      const [a1, b1] = facing(p, q, S)
      on(a1, b1, 0)
      tile(0, 7, 0, 6.4, 0.05, 0x9a7c56)
      for (let i = 0; i < 4; i++)
        tile(
          0.6 + i * 1.6,
          1.5 + i * 1.6,
          0.5,
          3,
          0.1,
          i % 3 ? 0x2f8ae0 : 0x1a2a5a,
          LIGHT,
          0.9,
        )
      k.reset()
    }
    {
      const [a1, b1] = facing([-1036, 154], [-1029, 155], S),
        [a2, b2] = facing([-1029, 155], [-1022, 154], S)
      name("LIQUID", a1, b1, 3.5, 4, 0.16, 0x4a9aff, undefined, 0.2)
      name("RUBY", a2, b2, 3.5, 4, 0.16, 0xff4a4a, undefined, 0.2)
    }

    // ------------------------------------------------------------- Church Key
    // 626: a small gothic church of gray stone with a square tower, two rows of
    // pointed windows, and red letters all over it.
    const stone = 0x8a8078,
      pale = 0xb0a698,
      nave = box4(-1049, -1037, 118, s - 1)
    mass(nave, 0, 8.6, { rgb: stone, skin: SKIN.stone, rows: 2, roof: deck })
    k.place(-1043, 136, 0, m.base() * LIFT)
    gable(0, 8.6, 0, 12.6, 4.6, 37, 0x4a4450, false, stone)
    k.reset()
    mass(box4(-1055, -1049, 148, s), 0, 10.6, {
      rgb: stone,
      skin: SKIN.stone,
      rows: 3,
      cap: { h: 0.6, out: 0.2, rgb: pale },
      roof: deck,
      walls: { 0: { skin: 0 }, 1: { skin: 0 }, 2: { skin: 0 }, 3: { skin: 0 } },
    })
    for (const [x, z] of [
      [-1055, s],
      [-1049, s],
      [-1055, 148],
      [-1049, 148],
    ]) {
      k.place(x, z, 0, m.base() * LIFT)
      box(0, 0, 0, 1, 12.2, 1, stone, pale)
      ring(0, 12.2, 0, 0.8, 0, 1.2, pale, 0, 4)
      k.reset()
    }
    const lancet = (x: number, y: number, h: number, c: number) => {
      tile(x - 0.62, x + 0.62, y - 0.1, y + h, 0.1, pale)
      tile(x - 0.46, x + 0.46, y, y + h - 0.3, 0.14, c, LIGHT, 0.85)
      tile(x - 0.28, x + 0.28, y + h - 0.3, y + h + 0.1, 0.14, c, LIGHT, 0.85)
    }
    {
      const [p, q] = facing([-1049, s - 1], [-1037, s - 1], S)
      on(p, q, 0)
      tile(0, 12, 0, 8.6, 0.05, stone)
      ;[0xffb27a, 0xe04a8a, 0xffd890, 0x4a7aff, 0xffb27a].forEach((c, i) => {
        lancet(1.6 + i * 2.2, 0.7, 2.5, c)
        lancet(
          1.6 + i * 2.2,
          5,
          2.4,
          [0x4ac08a, 0xffd39a, 0x4a7aff, 0xffd39a, 0xffd39a][i],
        )
      })
      k.reset()
      name("PUB GRILL", p, q, 6, 3.9, 0.17, 0xff5a4a, undefined, 0.24)
      const [p2, q2] = facing([-1055, s], [-1049, s], S)
      on(p2, q2, 0)
      tile(0.5, 5.5, 0, 10.6, 0.04, stone)
      k.arch(3, 0, -0.1, 3.2, 3.5, [-1, 0], pale, PLAIN, 0.2)
      k.arch(3, 0, -0.14, 2.4, 3, [-1, 0], 0xffc98a)
      for (const x of [1.4, 3, 4.6])
        lancet(x, 5, 3, x === 3 ? 0x4a7aff : 0xffd39a)
      k.reset()
      name("CHURCH KEY", p2, q2, 3, 8.8, 0.115, 0xff5a4a, undefined, 0.24)
      name("LIQUOR", p2, q2, 3, 3.9, 0.12, 0xff5a4a, undefined, 0.24)
    }
    // The corner of Lake.
    mass(box4(-1070, -1056, 117, 153), 0, 7.4, {
      rgb: 0x7a4a3c,
      rows: 2,
      cap: { h: 0.6, out: 0.2, rgb: 0xa08a78 },
      roof: deck,
    })
  }

  // ------------------------------------------------------------- Nitty Gritty
  // 223 North Frances at Johnson: black boards over tan boards, red panels
  // under the windows, black and white awnings, and a red arrow of a sign.
  {
    const p = plan(plans[1318]),
      tan = 0xa89a80,
      dark = 0x17161d,
      cream = 0xe8dcc4
    site(p)
    mass(p, 0, 4.2, { rgb: tan, skin: 0, rows: 1 })
    mass(p, 4.2, 8.4, {
      rgb: dark,
      skin: 0,
      rows: 1,
      cap: { h: 0.35, out: 0.7, rgb: cream },
      roof: deck,
    })
    for (const [a, b, l, long] of [
      [[-944, 329], [-944, 310], 19, true],
      [[-944, 310], [-919, 310], 25, false],
    ] as [P2, P2, number, boolean][]) {
      const [q, r] = facing(a, b, long ? W : N)
      on(q, r, 0)
      for (let y = 0.3; y < 4; y += 0.42)
        tile(0, l, y, y + 0.07, 0.04, 0x8a7c66)
      for (let y = 4.4; y < 8.2; y += 0.42)
        tile(0, l, y, y + 0.07, 0.04, 0x33323e)
      tile(0, l, 4.05, 4.35, 0.12, cream)
      const near = long ? 0 : l
      // Sets of windows with red below them.
      for (const [u, w] of long
        ? [
            [2, 6.4],
            [10, 7],
          ]
        : [
            [1.5, 6],
            [9, 7],
            [17.5, 5.6],
          ]) {
        glass(u, u + w, 1.15, 3, round(w / 1.4), cream, 0.75, 0.12)
        for (let i = 0; i < round(w / 1.4); i++)
          tile(
            u + (i * w) / round(w / 1.4) + 0.05,
            u + ((i + 1) * w) / round(w / 1.4) - 0.05,
            0.25,
            0.95,
            0.14,
            0x9a2430,
          )
        awning(u - 0.4, u + w + 0.4, 4.1, 1.7, black, 0xf2ece4, black, 1)
        glass(u, u + w, 5.3, 7.2, round(w / 1.6), cream, 0.4, 0.12)
      }
      door(near ? l - 0.9 : 0.95, 0x7a2430, 1.1)
      k.reset()
      name(
        "THE NITTY GRITTY",
        q,
        r,
        long ? 13.5 : 12.5,
        3.25,
        0.085,
        white,
        red,
        1.5,
      )
      if (long) blade("NITTY GRITTY", q, r, 0.4, 4.6, 0.075, white, dark, red)
    }
    // A band of arches where the side room runs back along Johnson.
    mass(box4(-918, -909, 312, 324), 0, 4.6, {
      rgb: 0x4a2a2c,
      skin: 0,
      rows: 1,
      roof: deck,
    })
    const [q, r] = facing([-918, 312], [-909, 312], N)
    on(q, r, 0)
    for (let i = 0; i < 4; i++) {
      k.arch(1.2 + i * 2.2, 0.8, -0.1, 1.7, 3.1, [-1, 0], cream, PLAIN, 0.2)
      k.arch(1.2 + i * 2.2, 0.9, -0.14, 1.3, 2.7, [-1, 0], 0xffc98a)
    }
    k.reset()
  }

  // ------------------------------------------------------------------ Vintage
  // 529 University at Frances: painted blue block under green tile eaves, gold
  // below them, and a patio behind white iron.
  {
    const blue = 0x284c62,
      tileC = 0x2f6a58,
      gold = 0xb8923a
    site(box4(-934, -909, 184, 204))
    mass(box4(-934, -909, 189, 204), 0, 5.4, {
      rgb: blue,
      skin: 0,
      rows: 1,
      roof: deck,
    })
    mass(box4(-919, -909, 184, 189), 0, 5.4, {
      rgb: blue,
      skin: 0,
      rows: 1,
      roof: deck,
    })
    const eave = (x0: number, x1: number, z: number, deep: number) => {
      k.place((x0 + x1) / 2, z, 0, m.base() * LIFT)
      const h = (x1 - x0) / 2
      quad(
        [h, 4.2, -deep],
        [-h, 4.2, -deep],
        [-h, 6, 0],
        [h, 6, 0],
        tileC,
        PLAIN,
        0.1,
      )
      quad(
        [h, 3.7, -deep],
        [-h, 3.7, -deep],
        [-h, 4.2, -deep],
        [h, 4.2, -deep],
        gold,
      )
      quad([-h, 3.7, -deep], [h, 3.7, -deep], [h, 3.7, 0], [-h, 3.7, 0], gold)
      k.reset()
    }
    eave(-934.6, -919, 189, 1.8)
    eave(-919.4, -908.4, 184, 1.8)
    k.place(-934, 196.5, -PI / 2, m.base() * LIFT)
    quad(
      [7.6, 4.2, -1.6],
      [-7.6, 4.2, -1.6],
      [-7.6, 6, 0],
      [7.6, 6, 0],
      tileC,
      PLAIN,
      0.1,
    )
    k.reset()
    for (const [a, b, l] of [
      [[-934, 189], [-919, 189], 15],
      [[-934, 204], [-934, 189], 15],
    ] as [P2, P2, number][]) {
      const [p, q] = facing(a, b, a[1] === b[1] ? N : W)
      on(p, q, 0)
      for (let u = 1.6; u < l - 1.4; u += 2.4)
        glass(u, u + 0.9, 0.9, 2.7, 1, gold, 0.8)
      k.reset()
    }
    const [p, q] = facing([-919, 184], [-909, 184], N)
    on(p, q, 0)
    door(8.6, gold, 1.4)
    tile(5.9, 6.9, 1.5, 2.6, 0.1, 0x2f3f8a)
    tile(6.05, 6.75, 1.6, 2.5, 0.12, gold)
    k.reset()
    name("VINTAGE", p, q, 3, 2.1, 0.17, 0x16222c)
    name("BREWING CO", p, q, 3, 1.5, 0.08, 0x16222c)
    // The patio.
    const iron = 0xf0ece8
    rail([-937, 178.6], [-920, 178.6], iron)
    rail([-937, 178.6], [-937, 188], iron)
    for (const x of [-934.6, -930.4, -926.2, -922.4])
      table(
        x,
        181.4 + (x % 2),
        1.8,
        0,
        x < -930 || x > -923 ? 0xd8b04a : undefined,
      )
    for (const x of [-932, -924]) table(x, 185.6, 1.8, 0)
    bulbs([-937, 180], [-920, 180], 3.4, 12)
    bulbs([-937, 186], [-920, 186], 3.6, 12)
  }

  // ------------------------------------------------------------------ Chasers
  // 408 West Gorham: two floors of brown brick with a roof deck between red
  // walls, and a white stepped gable behind it.
  {
    const p = plan([
      [-744.4, 60.4],
      [-722.4, 81.4],
      [-732.8, 91.4],
      [-754.4, 70.4],
    ])
    site(p)
    // Its front looks down Gorham.
    const f: [P2, P2] = facing([-722.4, 81.4], [-732.8, 91.4], [1, 1])
    const l = hypot(f[1][0] - f[0][0], f[1][1] - f[0][1]),
      ux = (p[0][0] - p[1][0]) / 30.4,
      uz = (p[0][1] - p[1][1]) / 30.4,
      along = (d0: number, d1: number): P2[] =>
        plan([
          [-722.4 + ux * d0, 81.4 + uz * d0],
          [-732.8 + ux * d0, 91.4 + uz * d0],
          [-732.8 + ux * d1, 91.4 + uz * d1],
          [-722.4 + ux * d1, 81.4 + uz * d1],
        ])
    mass(along(0, 15), 0, 8, {
      rgb: 0x7e4f3c,
      rows: 2,
      cap: { h: 0.5, out: 0.2, rgb: 0xe4dcd4 },
      roof: 0x7a6a60,
    })
    mass(along(15, 30.4), 0, 12, {
      rgb: 0xb8b0ac,
      skin: 0,
      rows: 1,
      roof: deck,
    })
    on(f[0], f[1], 0)
    for (const u of [1.4, 6, 10.6]) glass(u, u + 2.6, 0.8, 2.9, 2, black, 0.8)
    door(l / 2 + 2, 0x8c1f2c, 1.3)
    k.reset()
    name("CHASERS", f[0], f[1], l / 2, 3.2, 0.2, white, black, 0.4)
    // The deck: red walls at the back and one side, rails, tables, bulbs.
    const top = m.base() + 8.5,
      back = along(14.6, 15)
    band(back, 8, 4.6, 0.02, red)
    const b0: P2 = [-722.4 + ux * 0.5, 81.4 + uz * 0.5],
      b1: P2 = [-732.8 + ux * 0.5, 91.4 + uz * 0.5]
    rail(b0, b1, black, 9.4)
    rail(b0, [b0[0] + ux * 13.5, b0[1] + uz * 13.5], black, 9.4)
    for (let i = 0; i < 6; i++) {
      const s = 3.4 + floor3(i) * 4.4,
        t = i % 2 ? 0.28 : 0.72,
        x = b0[0] + ux * s + (b1[0] - b0[0]) * t,
        z = b0[1] + uz * s + (b1[1] - b0[1]) * t
      k.place(x, z, 0.8, top * LIFT)
      box(0, 0.95, 0, 1.3, 0.08, 1.3, 0x3a3440)
      box(0, 0, 0, 0.1, 0.95, 0.1, black)
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        box(u, 0.6, v, 0.4, 0.08, 0.4, black)
      k.reset()
    }
    // The gable steps up like a ladder on both sides.
    const g: [P2, P2] = facing(
      [-722.4 + ux * 15, 81.4 + uz * 15],
      [-732.8 + ux * 15, 91.4 + uz * 15],
      [1, 1],
    )
    on(g[0], g[1], l / 2)
    for (let i = 0; i < 4; i++)
      box(0, 12 + i * 0.8, 0.1, l - i * 3.4, 0.82, 0.5, 0xd0c8c4, 0x6a6474)
    tile(-0.7, 0.7, 12.6, 14.2, 0.24, 0x3a4050)
    k.reset()
  }

  // ------------------------------------------------------ Jordan's Big 10 Pub
  // 1330 Regent: one floor, a black board fascia over red boards, small windows
  // and an old billboard frame on the roof.
  {
    const p = box4(-1970, -1956, 727, 763)
    site(p)
    mass(p, 0, 3, { rgb: 0x9a8a6c, skin: 0, rows: 1 })
    mass(p, 3, 5.6, {
      rgb: 0x9a8a6c,
      skin: 0,
      rows: 1,
      cap: { h: 0.2, out: 0.1, rgb: 0x34323e },
      roof: deck,
    })
    const [a, b] = facing([-1970, 763], [-1956, 763], S)
    on(a, b, 0)
    tile(0, 14, 0, 3, 0.1, 0x9a1f34)
    for (let u = 0.3; u < 14; u += 0.42)
      tile(u, u + 0.06, 0.2, 3, 0.12, 0x7a1828)
    box(7, 3, -0.4, 14.2, 2.7, 0.8, 0x1c1c26, 0x34323e)
    for (let y = 3.3; y < 5.6; y += 0.45)
      tile(0, 14.1, y, y + 0.05, 0.82, 0x34343f)
    glass(3.6, 5.2, 1.3, 2.6, 1, 0x1c1c26)
    glass(7.4, 10, 1.3, 2.6, 2, 0x1c1c26)
    door(1.4, 0x2a2a34, 1.3)
    // Red lamps hung over the name.
    for (const u of [2, 5.4, 8.8, 12])
      box(u, 5.7, -1.2, 0.4, 0.5, 0.4, 0xd03a2a, 0, LIGHT, 0.5)
    k.reset()
    name("JORDANS", a, b, 9, 3.6, 0.2, 0xffd8dc, undefined, 0.84)
    name("BIG 10 PUB", a, b, 3.4, 3.7, 0.12, 0xff5a6a, undefined, 0.84)
    // The billboard's legs, with nothing on them any more.
    k.place(-1964, 752, 0, (m.base() + 5.6) * LIFT)
    for (const u of [-5, -1.7, 1.7, 5]) {
      box(u, 0, 0, 0.2, 4.4, 0.2, 0x8a4a34)
      quad([u, 0, 3], [u + 0.2, 0, 3], [u + 0.2, 4, 0], [u, 4, 0], 0x7a4030)
    }
    for (const y of [1.6, 3.4]) box(0, y, 0, 11, 0.18, 0.18, 0x8a4a34)
    k.reset()
    k.place(-1956, 758, PI / 2, m.base() * LIFT)
    k.reset()
  }

  // --------------------------------------------------------------- SconnieBar
  // 1421 Regent: two floors of brown brick where Monroe Street cuts in, red
  // round every window, and the name on a white board.
  {
    const p = plan(plans[2114])
    site(p)
    mass(p, 0, 7.4, {
      rgb: 0x5c3a2e,
      rows: 2,
      cap: { h: 0.5, out: 0.1, rgb: 0x6a4a3c },
      roof: deck,
      walls: { 0: { skin: 0 }, 1: { skin: 0 }, 2: { skin: 0 }, 3: { skin: 0 } },
    })
    const walls: [P2, P2][] = p.map((a, i): [P2, P2] => [
      a,
      p[(i + 1) % p.length],
    ])
    walls.forEach(([a, b], i) => {
      const l = hypot(b[0] - a[0], b[1] - a[1])
      on(a, b, 0)
      tile(0, l, 0, 7.4, 0.04, 0x6e4636)
      for (let u = 1.4; u < l - 1.6; u += 3.2)
        glass(u, u + 1.1, 4.9, 6.3, 1, red, 0.4, 0.08)
      if (i === 3 || i === 0) {
        glass(3.4, l - 1.2, 0.6, 3, 6, red, 0.85, 0.08)
        door(1.7, 0x8c1f2c, 1.2, 0.1)
      }
      k.reset()
      if (i === 3 || i === 0) {
        on(a, b, l / 2 + 0.8, 3.4)
        box(0, 0, -0.15, 8.2, 1.3, 0.3, 0xf4f0ea, 0xf4f0ea, PLAIN, 0.4)
        sign("SCONNIE", 1.5, 0.28, -0.34, 0.125, red, [-1, 0], LIGHT, 0.8)
        sign("BAR", -2.4, 0.28, -0.34, 0.125, black, [-1, 0], PLAIN, 0.3)
        k.reset()
      }
    })
    // The kitchen's black ducts run up the wall by the side door.
    on(p[1], p[2], 3)
    for (const u of [0, 1.7]) {
      box(u, 2.6, -0.6, 0.9, 5.4, 0.9, 0x22222c)
      box(u, 7.8, 0.2, 0.9, 0.9, 2.4, 0x22222c)
    }
    k.reset()
  }

  // ----------------------------------------------------------- Lucky's 1313
  // 1313 Regent: the old garage front of brown brick and glass doors, with four
  // floors of flats set back over it since 2023.
  {
    const p = plan([
      [-1970, 783],
      [-1930, 783],
      [-1930, 830],
      [-1970, 830],
    ])
    site(p)
    const brick = 0x7a5842
    mass(p, 0, 6, {
      rgb: brick,
      rows: 1,
      cap: { h: 0.5, out: 0.15, rgb: 0x5e4434 },
      roof: 0x5a7a4a,
      walls: { 0: { skin: 0 } },
    })
    mass(box4(-1968, -1932, 788, 828), 6, 19, {
      rgb: 0x5a606c,
      skin: SKIN.panel,
      rows: 4,
      decks: { every: 9, rgb: 0x9a96a4 },
      strips: [{ every: 9, wide: 3, rgb: 0xa87a50 }],
      cap: { h: 0.6, out: 0.3, rgb: 0x3a3c48 },
      roof: deck,
    })
    const [a, b] = facing([-1970, 783], [-1930, 783], N)
    on(a, b, 0)
    tile(0, 40, 0, 6, 0.05, brick)
    for (const u of [2, 8.4, 24, 32]) {
      // Glass garage doors, five panes high.
      tile(u - 0.3, u + 5.7, 0, 4.4, 0.08, 0x3a2a26)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++)
          tile(
            u + i * 1.35,
            u + 1.2 + i * 1.35,
            0.15 + j * 1.02,
            1.05 + j * 1.02,
            0.12,
            (i * 3 + j + u) % 4 ? 0xffd39a : 0x46587a,
            (i * 3 + j + u) % 4 ? LIGHT : PLAIN,
            0.7,
          )
    }
    glass(16, 19.6, 0.8, 3.2, 3, 0x2a2430)
    door(21, 0x3a3440, 1.3)
    k.reset()
    name("LUCKYS 1313", a, b, 18, 4.5, 0.2, 0xff5a4a, 0x4a2c26, 0.24)
  }

  // ------------------------------------------------------------- Kollege Klub
  // 529 North Lake: the red blade and the red awning on the corner of Langdon.
  {
    const c: P2 = [-1067.7, -111.2]
    site(box4(-1067.7, -1030, -111, -72))
    const f: [P2, P2] = facing([c[0], c[1] + 3.4], [c[0], c[1] + 0.2], W)
    on(f[0], f[1], 1.6)
    tile(-1, 1, 0, 2.8, 0.2, black)
    door(0, 0x3a2a2c, 1.4, 0.22)
    awning(-1.7, 1.7, 4.4, 1.5, red, red, red, 0.9)
    k.reset()
    blade("KOLLEGE KLUB", f[0], f[1], 3.6, 4.4, 0.1, white, 0xa81f2c, 0xd8d0c8)
    for (const [a, b] of [facing([c[0], -76], [c[0], -106], W)]) {
      on(a, b, 0)
      for (let u = 3; u < 28; u += 5)
        awning(u, u + 2.4, 3.6, 0.7, 0x3a6a5a, 0x3a6a5a, 0x3a6a5a, 0.5)
      k.reset()
    }
  }

  // -------------------------------------------------------- State Street Brats
  // 603 State at Frances: brown timber and white plaster over red brick, two
  // floors, a TAVERN blade on State, a crest on the side, and the beer garden
  // along Frances under strings of flags.
  {
    const w = -973.8,
      e = -956.2,
      n = -4.6,
      s = 21,
      timber = 0x3c241c,
      plaster = 0xf0e8d8,
      brick = 0x7a2f28,
      slate = 0x4a5a52
    site(box4(w, e, n, s))
    const p = box4(w, e, n, s)
    mass(p, 0, 8.6, {
      rgb: brick,
      skin: 0,
      rows: 1,
      roof: deck,
      cap: { h: 0.6, out: 0.15, rgb: timber },
    })
    for (const [a, b, l, front] of [
      [[e, n], [w, n], 17.6, true],
      [[e, s], [e, n], 25.6, false],
    ] as [P2, P2, number, boolean][]) {
      const [q, r] = facing(a, b, front ? N : E)
      on(q, r, 0)
      tile(0, l, 0, 3.1, 0.05, brick)
      for (let y = 0.25; y < 3; y += 0.3)
        tile(0, l, y, y + 0.05, 0.06, 0x5e2420)
      // Crosses of timber on white under a beam, all the way along.
      tile(0, l, 3.1, 3.9, 0.12, plaster)
      for (let u = 0; u < l - 0.7; u += 0.9) {
        quad(
          [u + 0.9, 3.1, -0.15],
          [u + 0.72, 3.1, -0.15],
          [u, 3.9, -0.15],
          [u + 0.18, 3.9, -0.15],
          timber,
        )
        quad(
          [u + 0.18, 3.1, -0.15],
          [u, 3.1, -0.15],
          [u + 0.72, 3.9, -0.15],
          [u + 0.9, 3.9, -0.15],
          timber,
        )
      }
      for (const y of [3, 3.86, 7.9]) tile(0, l, y, y + 0.26, 0.2, timber)
      // Upstairs: plaster, posts, curved braces and a run of dark windows.
      const bays = round(l / 3.2),
        bw = l / bays
      tile(0, l, 4.1, 4.9, 0.08, brick)
      tile(0, l, 4.9, 8, 0.08, plaster)
      for (let i = 0; i <= bays; i++)
        tile(
          max(0, i * bw - 0.16),
          Math.min(l, i * bw + 0.16),
          4,
          8.4,
          0.22,
          timber,
        )
      for (let i = 0; i < bays; i++) {
        const u = i * bw
        glass(u + 0.6, u + bw - 0.6, 5.1, 6.7, 2, timber, 0.45, 0.14)
        for (const d of [0, 1]) {
          const x0 = d ? u + bw - 0.2 : u + 0.2,
            x1 = u + bw / 2
          quad(
            d ? [x1 + 0.12, 7.75, -0.16] : [x0 + 0.26, 6.9, -0.16],
            d ? [x1 - 0.12, 7.75, -0.16] : [x0, 6.9, -0.16],
            d ? [x0 - 0.26, 6.9, -0.16] : [x1 - 0.12, 7.75, -0.16],
            d ? [x0, 6.9, -0.16] : [x1 + 0.12, 7.75, -0.16],
            timber,
          )
        }
      }
      if (front) {
        // A slate skirt over the way in, with a little gable on it.
        quad(
          [l, 3.1, -1.9],
          [0, 3.1, -1.9],
          [0, 4.5, -0.2],
          [l, 4.5, -0.2],
          slate,
          PLAIN,
          0.05,
        )
        tile(0, l, 2.8, 3.1, 1.9, timber)
        k.gable(l - 6, 3.2, -1.2, 3.6, 2, 1.8, slate, false, plaster)
        glass(1, 6.4, 1, 2.6, 4, timber, 0.9)
        glass(8, 10.4, 1, 2.6, 2, timber, 0.9)
        door(l - 2.4, red, 1.4)
        door(l - 4.4, red, 1.4)
      } else {
        for (const [u, w2] of [
          [2, 4.6],
          [9, 5],
          [17, 4.6],
        ])
          glass(u, u + w2, 1.1, 2.6, 3, timber, 0.8)
        tile(20.6, 24, 1, 4, 0.2, 0x9a1f24)
        // The crest: a white shield with a red W.
        tile(21.1, 23.5, 1.7, 3.6, 0.24, white)
        tile(21.6, 23, 1.3, 1.7, 0.24, white)
        sign("W", 22.3, 1.9, -0.28, 0.24, red, [-1, 0], LIGHT, 0.8)
        // A small gable over the garden door.
        k.gable(14.6, 2.9, -0.8, 3, 1.7, 1.6, slate, false, 0x6a3028)
        door(14.6, timber, 1.5)
      }
      k.reset()
    }
    {
      const [q, r] = facing([e, n], [w, n], N)
      name("STATE STREET BRATS", q, r, 8.8, 7.95, 0.14, white, 0x8c1f24, 0.4)
      blade("TAVERN", q, r, 15.6, 4.7, 0.13, white, 0xa81f24, 0xf0e8d8)
      // A copy of Liberty and a chalkboard stand by the corner.
      k.place(e - 0.6, n - 2.2, 0, height(e, n - 2) + 0.3)
      box(0, 0, 0, 0.9, 0.5, 0.9, 0x6a8a78)
      box(0, 0.5, 0, 0.7, 1.7, 0.6, 0x5a9a82, 0x5a9a82)
      box(0, 2.2, 0, 0.36, 0.42, 0.36, 0x6aaa92)
      box(0, 2.6, 0, 0.56, 0.12, 0.56, 0x6aaa92)
      box(0.4, 1.9, 0, 0.16, 1.1, 0.16, 0x5a9a82)
      box(0.4, 3, 0, 0.26, 0.24, 0.26, 0xffd04a, 0, LIGHT, 0.9)
      box(-2, 0, -0.2, 1, 1.5, 0.12, 0xa9714e)
      box(-2, 0.25, -0.28, 0.8, 1.1, 0.06, 0x24303a)
      k.reset()
    }
    // The garden: iron rail with planters, long tables, trees, bulbs and flags.
    const g = e + 0.4,
      far = -949.6
    rail([far, n + 0.6], [far, s])
    rail([g, n + 0.6], [far, n + 0.6])
    for (let i = 0; i < 5; i++) {
      const z = n + 3.4 + i * 4.3
      table(e + 1.9, z, 2.6, PI / 2)
      table(e + 4.7, z + 0.4, 2.6, PI / 2, i % 2 ? red : undefined)
    }
    for (const z of [n + 0.9, n + 6, n + 12, n + 18]) {
      k.place(far + 0.5, z + 1.2, 0, height(far, z) + 0.36)
      box(0, 0.5, 0, 0.5, 0.5, 2.2, 0x7a2f28, 0x4a3024)
      box(0, 1, 0, 0.44, 0.34, 2, 0x4a8a4a)
      for (const q of [-0.6, 0, 0.6])
        box(0, 1.3, q, 0.2, 0.16, 0.2, q ? 0xe04a5a : 0xffd04a)
      k.reset()
    }
    for (const z of [n + 1.6, n + 10.6, n + 19.6])
      bulbs([e, z], [far, z], 3.7, 8)
    // Pennants of many countries, in their own three stripes.
    const flags = [
      [0x1f7a3c, 0xffffff, 0xd03030],
      [0x1a1a1a, 0xd03030, 0xffd04a],
      [0x2f4fa0, 0xffffff, 0xd03030],
      [0xffd04a, 0x2f4fa0, 0xd03030],
      [0xd03030, 0xffffff, 0xd03030],
      [0x3f8ad0, 0xffffff, 0x3f8ad0],
    ]
    for (let i = 0; i < 16; i++) {
      const z = n + 1.2 + i * 1.5,
        f = flags[i % 6]
      k.place(far, z, PI / 2, height(far, z) + 0.36)
      f.forEach((c, j) =>
        box(
          -0.26 + j * 0.26,
          2.7 - sin((PI * (i % 8)) / 7) * 0.4,
          0,
          0.26,
          0.56,
          0.05,
          c,
          c,
          PLAIN,
          0.3,
        ),
      )
      k.reset()
    }
    for (const z of [n + 1, n + 9.4, n + 17.4, s]) {
      k.place(far, z, 0, height(far, z) + 0.36)
      box(0, 0, 0, 0.12, 3.6, 0.12, black)
      k.reset()
    }
    // The cow.
    k.place(e + 5, s - 1.6, 0.3, height(e + 5, s) + 0.36)
    box(0, 0.8, 0, 2, 0.95, 0.8, 0xffffff)
    for (const [u, v] of [
      [-0.5, 0.2],
      [0.3, 0.5],
      [0.7, 0],
    ])
      box(u, 1 + v * 0.6, -0.41, 0.4, 0.4, 0.05, 0x18163c)
    box(-1.2, 1.3, 0, 0.6, 0.6, 0.5, 0xffffff)
    for (const u of [-0.8, 0.8])
      for (const v of [-0.3, 0.3]) box(u, 0, v, 0.2, 0.82, 0.2, 0xffffff)
    k.reset()
  }
}
// The kit's -z looks out of a wall when its corners are taken in the right
// order. This puts them in it, given which way the wall faces.
const N: P2 = [0, -1],
  S: P2 = [0, 1],
  E: P2 = [1, 0],
  W: P2 = [-1, 0]
const facing = (a: P2, b: P2, out: P2): [P2, P2] =>
  (b[1] - a[1]) * out[0] - (b[0] - a[0]) * out[1] > 0 ? [a, b] : [b, a]
const floor3 = (i: number) => Math.floor(i / 2)
