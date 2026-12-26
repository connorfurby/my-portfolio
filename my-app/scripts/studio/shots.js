// Every picture in Explore, staged. `from` and `to` are across, up and ahead of
// whoever it is about, or of `base`, which is x, z and a heading in degrees with
// 90 for east. See hook.js for what a scene can be made of.
const R = 0xc5203a,
  W = 0xfff6ec,
  me = {},
  tones = [
    0x2f6fd8, 0xffb020, 0x4ac06a, 0x9a5ad8, 0x24b0c8, 0xff7ab0, 0xf97a2f,
  ],
  skin = [0xffbe96, 0xa0664c, 0xe29e74, 0x6e443a],
  hair = [0x6c423a, 0xdaaa6e, 0x2e2034, 0xa65034],
  hats = ["cap", "none", "beanie", "none"],
  cuts = ["short", "curls", "short", "short"],
  // Somebody else, in a colour of their own.
  other = (n, coat = tones[n % 7]) => ({
    coat,
    trim: W,
    felt: coat,
    hat: hats[n % 4],
    hair: cuts[(n + 1) % 4],
    skin: skin[n % 4],
    hairs: hair[(n * 3) % 4],
  }),
  blue = (n) => other(n, 0x2f6fd8),
  red = (n) => other(n + 1, R),
  run = (k = 1) => ({
    swing: [0, 0, -0.9 * k, 0.9 * k, 0.95 * k, -0.95 * k],
    flex: 1.1,
    pitch: 0.16,
  }),
  cheer = {
    swing: [0, -0.15, 2.8, 2.8, 0, 0],
    side: [0, 0, -0.4, 0.4, -0.05, 0.05],
    flex: 0.1,
  },
  foe = (S, id, a, b, o = {}) => {
    const f = S.k.invaders.foes[id]
    return S.who(f.limbs, a, b, {
      face: 180,
      size: f.size,
      swing: [0, 0, 1, 0.8, 0.5, -0.5],
      up: f.high ? f.high * 0.6 : 0,
      ...o,
    })
  },
  // Something with wheels, with somebody in the seat.
  car = (S, ride, a, b, o = {}) => {
    const v = S.k.rides.garage[ride],
      bits = S.k.models
        .empty(v.bits)
        .map((q) =>
          o.coat && q[6] === v.coat
            ? [...q.slice(0, 6), o.coat, ...q.slice(7)]
            : q,
        )
    if (v.seat)
      bits.push(
        ...S.k.wardrobe.seated(
          S.k.wardrobe.whole(o.look || me),
          v.seat[0],
          v.seat[1],
          v.seat[2],
          {
            astride: !!v.seat[3],
          },
        ),
      )
    return S.thing(bits, a, b, o)
  },
  road = (id, i, back) => (k) => {
    const c = k.rides.courses.find((q) => q.id === id),
      p = c.path || c.road || c.gates,
      n = Math.min(p.length - 2, Math.floor(i)),
      t = i - n,
      [u, v] = p[n],
      [x, z] = p[n + 1],
      s = back ? -1 : 1
    return [
      u + (x - u) * t,
      v + (z - v) * t,
      (Math.atan2((x - u) * s, (z - v) * s) * 180) / Math.PI,
    ]
  },
  spray = (S, a, b, n, ink = 0xd8cfe0) => {
    for (let i = 0; i < n; i++)
      S.dot(
        a + Math.sin(i * 9.1) * 0.6,
        0.15 + ((i * 0.37) % 1) * 0.9,
        b - (i / n) * 5,
        0.12 + ((i * 0.61) % 1) * 0.24,
        ink,
        0.1,
      )
  },
  race = (id, ride, i, o = {}) => ({
    base: road(id, i),
    theme: o.theme,
    scene(S) {
      S.alone()
      const w = S.k.rides.garage[ride],
        g = w.wide * 2 + (w.wide < 0.8 ? 1.1 : 1),
        s = o.left ? -1 : 1
      S.thing(S.k.models.gate(o.wide || 12, true), 0, -26)
      car(S, ride, 0, 0, {
        face: -3 * s,
        roll: w.wide < 0.8 ? 0.12 * s : 0,
        coat: o.coat,
      })
      car(S, o.rival || ride, -g * s, -w.long * 2 - 1, {
        face: 3 * s,
        coat: tones[0],
        look: other(1),
      })
      car(S, o.rival || ride, g * 0.7 * s, -w.long * 4 - 2.6, {
        coat: tones[1],
        look: other(2),
      })
      car(S, o.rival || ride, -g * 0.7 * s, -w.long * 6 - 5, {
        coat: tones[2],
        look: other(3),
      })
      spray(S, 0, -w.long, 26)
      if (o.more) o.more(S)
    },
    cams: [
      {
        from: [(o.side || 2.3) * (o.left ? -1 : 1), o.up || 1, o.ahead || 6],
        to: [-0.5 * (o.left ? -1 : 1), 1.05, -3],
        fov: o.fov || 48,
        roll: (o.tilt ?? 0.05) * (o.left ? -1 : 1),
      },
    ],
  }),
  // One of them, alone, with the Capitol at the far end of State Street.
  vehicle = (ride, o = {}) => ({
    base: road("state", o.i || 2.5),
    scene(S) {
      S.alone()
      car(S, ride, 0, 0, { face: 12, ...o.car })
    },
    cams: [
      {
        from: [2.2, 1.3, o.ahead || 7.4],
        to: [0, o.at || 1.15, 0],
        fov: o.fov || 40,
      },
    ],
  })

var shots = {
  // ------------------------------------------------------------- with a blaster
  "tag-teams": {
    base: [-1230, -66, 90],
    scene(S) {
      S.alone()
      S.gun(me, "rifle", 0, 0, { face: 24, fire: 1 })
      S.gun(red(1), "zapper", -2.3, 1.4, { face: 6, fire: 1 })
      S.gun(red(2), "rifle", 4, 1.8, { face: 30 })
      S.gun(blue(1), "rifle", -4.4, 8.4, { face: 195, fire: 1 })
      S.gun(blue(2), "zapper", -1.2, 10.5, { face: 175 })
      S.gun(blue(3), "rifle", 2.6, 9.6, { face: 168, fire: 1 })
    },
    cams: [
      { from: [2.8, 1.9, -6.2], to: [-0.9, 1.3, 5], fov: 48 },
      { from: [-2.4, 0.9, 5.4], to: [0, 1.4, -1], fov: 48 },
    ],
  },
  "tag-flags": {
    base: [-1500, -64, 90],
    scene(S) {
      S.alone()
      S.who({ ...me, hand: "none" }, 0, 0, {
        ...run(1),
        swing: [0, 0, 1.9, 0.7, 0.95, -0.95],
      })
      S.thing(
        [
          [0, 0, 0, 0.1, 3.4, 0.1, 0xfff6ec],
          [0, 3.4, 0, 0.2, 0.2, 0.2, 0xffd04a, 0.6],
          [0.75, 2.2, 0, 1.4, 1.1, 0.07, 0x2f6fd8, 0.35],
          [0.75, 2.55, 0.05, 0.5, 0.4, 0.04, 0xfff6ec, 0.5],
        ],
        0.42,
        0.5,
        { up: 0.95, roll: -0.2, face: 160 },
      )
      S.gun(blue(1), "rifle", -2.6, -6.4, { face: 12, fire: 1, gap: 0.34 })
      S.gun(blue(2), "zapper", 2.8, -8, { face: -14 })
      S.who(blue(3), 0.6, -10, run(-1))
    },
    cams: [{ from: [2, 0.9, 5], to: [0, 1.75, -2], fov: 52 }],
  },
  "tag-free": {
    base: [-2322, 505, 0, 13.7],
    flat: true,
    scene(S) {
      S.alone()
      S.gun(me, "coil", 0, 0, { face: 0, fire: 1 })
      for (let i = 0; i < 5; i++) {
        const a = [-4.6, 4.4, -2.4, 2.6, 0.4][i],
          b = [4.4, 5.4, 9.4, 10, 13][i]
        S.gun(
          other(i + 1),
          ["confetti", "disc", "rifle", "tee", "snow"][i],
          a,
          b,
          {
            face: (Math.atan2(-a, -b) * 180) / Math.PI + (i % 2 ? 24 : -20),
            fire: i < 3 ? 1 : 0,
          },
        )
      }
    },
    cams: [
      { from: [1.9, 1.7, -4], to: [0, 1.4, 6], fov: 54 },
      { from: [-1.9, 1.2, -3.6], to: [0.2, 1.5, 6], fov: 54 },
    ],
  },
  "tag-range": {
    base: [-1208, 80, 180],
    scene(S) {
      S.alone()
      S.gun(me, "rifle", 0, 0, { face: 4, fire: 1, gap: 0.4 })
      const target = (a, b, gold, up = 0) =>
        S.thing(
          [
            [0, 0, 0, 0.12, 1.4 + up, 0.12, 0x8a5238],
            [0, 1.1 + up, 0, 1.7, 1.7, 0.12, W],
            [0, 1.35 + up, -0.08, 1.2, 1.2, 0.1, gold ? 0xffb020 : R, 0.3],
            [0, 1.6 + up, -0.14, 0.7, 0.7, 0.1, W, 0.2],
            [0, 1.78 + up, -0.2, 0.34, 0.34, 0.1, gold ? 0xffd04a : R, 0.8],
          ],
          a,
          b,
        )
      target(-0.8, 8, 1)
      target(2.6, 9.4, 0, 0.5)
      target(-3.6, 9, 0, 0.3)
      target(4.6, 13, 0)
      target(0.9, 14, 0, 1.4)
      S.who(S.k.figures.bucky, -5.6, 12, { face: 180, ...cheer })
      S.burst(-0.8, 1.95, 7.6, 40, 0.9, 0.14, [0xffd04a, W, 0x7ae0ff])
    },
    cams: [{ from: [1.9, 1.75, -3.6], to: [-0.5, 1.5, 6], fov: 50 }],
  },
  defend: {
    base: [-1236, -64, 90],
    theme: "dusk",
    scene(S) {
      S.alone()
      S.gun(me, "rifle", 0, 0, { face: 10, fire: 1 })
      S.gun(red(2), "tee", 2.3, -0.8, { face: 0, fire: 1 })
      foe(S, "boxer", -1.2, 9)
      foe(S, "blip", -4, 7.6)
      foe(S, "blip", 2.8, 8.4)
      foe(S, "skitter", 0.8, 7)
      foe(S, "lobber", 4.6, 12)
      foe(S, "saucer", 3, 13)
      S.thing(S.k.invaders.ship, -14, 80, { up: 34, roll: 0.14, size: 0.7 })
    },
    cams: [{ from: [-2.4, 1.5, -4.4], to: [0.6, 2, 6], fov: 54 }],
  },
  rush: {
    base: [-850, -119.8, -90],
    theme: "dusk",
    scene(S) {
      S.alone()
      S.gun(me, "coil", 0, 0, { face: 0, fire: 1 })
      const ids = [
        "blip",
        "gnat",
        "blip",
        "skitter",
        "blip",
        "fuse",
        "gumdrop",
        "blip",
        "skitter",
        "gnat",
      ]
      ids.forEach((id, i) =>
        foe(S, id, Math.sin(i * 2.1) * (2.4 + i * 0.36), 6 + i * 1.1, {
          size: S.k.invaders.foes[id].size * 1.1,
        }),
      )
      S.burst(-0.4, 1.6, 6, 70, 1.5, 0.2, [0x7ae0ff, 0xffd04a, W, 0xff7ab0])
    },
    cams: [{ from: [2, 1.2, -3.6], to: [-0.3, 1.5, 6], fov: 54 }],
  },
  show: {
    base: [-1212, 20, 180],
    scene(S) {
      S.alone()
      S.who(me, 0, 0, {
        face: 0,
        ...cheer,
        swing: [0, -0.1, 1.9, 1.9, 0, 0],
        side: [0, 0, -0.9, 0.9, -0.08, 0.08],
      })
      const ids = [
        "zapper",
        "confetti",
        "rifle",
        "coil",
        "disc",
        "goose",
        "sousa",
      ]
      ids.forEach((id, i) => {
        const v = (i / (ids.length - 1) - 0.5) * 2.7
        S.thing(S.k.arms.armOf(id).bits, Math.sin(v) * 3.3, -0.6, {
          up: 1.15 + Math.cos(v) * 1.9,
          face: 90,
          size: 1.05,
        })
        S.burst(
          Math.sin(v) * 3.3,
          1.3 + Math.cos(v) * 1.9,
          -0.9,
          7,
          0.7,
          0.07,
          [S.k.arms.armOf(id).ink, W],
        )
      })
    },
    cams: [{ from: [0, 1.4, 6.6], to: [0, 1.85, 0], fov: 46 }],
  },
  zone: {
    base: [-1208, 60, 0],
    theme: "dusk",
    scene(S) {
      S.alone()
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 90; i++) {
          const v = (i / 90) * 6.283
          S.dot(
            Math.sin(v) * 4,
            0.12 + r * 0.55,
            Math.cos(v) * 4,
            0.24 - r * 0.05,
            r ? 0x7addd6 : 0xffffff,
          )
        }
      S.gun(me, "disc", 0.4, 0, { face: -14, fire: 1 })
      S.gun(red(1), "zapper", -1.6, -1.6, { face: -30 })
      foe(S, "boxer", 1.2, 8.6)
      foe(S, "blip", -3, 7.8)
      foe(S, "fuse", 4.2, 8)
      foe(S, "blip", 5.4, 11)
    },
    cams: [{ from: [3.4, 2.9, -6], to: [0, 1, 2.4], fov: 52 }],
  },
  lone: {
    base: [-1505, -66, 90],
    theme: "fog",
    scene(S) {
      S.alone()
      S.gun(me, "big", 0, 0, { face: 0, fire: 1 })
      const ids = [
        "chief",
        "boxer",
        "blip",
        "warden",
        "blip",
        "lobber",
        "blip",
        "chewer",
        "ram",
      ]
      ids.forEach((id, i) => {
        const v = (i / (ids.length - 1) - 0.5) * 2.5
        foe(S, id, Math.sin(v) * 11, Math.cos(v) * 11, {
          face: (v * 180) / Math.PI + 180,
        })
      })
    },
    cams: [{ from: [0.9, 1.5, -5], to: [0, 1.7, 6], fov: 56 }],
  },
  raid: {
    base: [-1470, -66, -90],
    theme: "dusk",
    scene(S) {
      S.alone()
      S.gun(me, "rail", 0, 0, { face: 6, tip: 0.3, fire: 1, gap: 0.5 })
      S.thing(S.k.invaders.ship, -9, 60, { up: 30, roll: -0.12, size: 0.7 })
      foe(S, "saucer", 3, 14)
      foe(S, "saucer", -6, 15)
      foe(S, "warden", 2.4, 11)
      foe(S, "blip", -3, 9)
    },
    cams: [{ from: [2.2, 0.9, -4.2], to: [-0.2, 3, 8], fov: 58 }],
  },
  draft: {
    base: [-1500, -66, 90],
    scene(S) {
      S.alone()
      S.who(me, 0, 0, {
        face: 0,
        pitch: 0.28,
        swing: [0, 0, 1.2, 1, 0.8, -0.7],
      })
      S.thing(S.k.arms.armOf("disc").bits, 0, 1.7, {
        up: 1.1,
        face: 70,
        pitch: 0.4,
        size: 1.3,
      })
      for (let i = 0; i < 10; i++) S.dot(0, 0.2 + i * 0.5, 1.7, 0.16, 0xffcf4a)
      S.burst(0, 1.25, 1.7, 40, 1.2, 0.1, [0xffcf4a, W])
    },
    cams: [{ from: [3.2, 1.2, 4.6], to: [0, 1.25, 0.7], fov: 46 }],
  },
  bosses: {
    base: [-2322, 490, 0, 13.7],
    flat: true,
    scene(S) {
      S.alone()
      S.gun(me, "big", 0, 0, { face: 0, fire: 1, gap: 0.5 })
      foe(S, "sunburst", -6.4, 13)
      foe(S, "grill", 6.4, 13.4)
      foe(S, "cow", 0.4, 17)
      foe(S, "towercrane", -12, 21)
      foe(S, "vortex", 12, 22)
      foe(S, "supercell", 0, 27)
    },
    cams: [{ from: [0.9, 1, -4.6], to: [0, 2.8, 9], fov: 58 }],
  },
  royale: {
    base: [-900, -60, -115, 170],
    flat: true,
    scene(S) {
      S.alone()
      const K = S.k.gliders,
        all =
          K.gliders ||
          Object.values(K).find((v) => Array.isArray(v) && v[0] && v[0].bits),
        fly = (l, n, a, b, up, o = {}) => {
          S.who(l, a, b, {
            up,
            swing: [0, 0, 2.95, 2.95, -0.5, -0.35],
            side: [0, 0, -0.1, 0.1, 0, 0],
            flex: 0.05,
            pitch: 0.2,
            ...o,
          })
          S.thing(all[n % all.length].bits, a, b, {
            up,
            size: 0.9,
            pitch: 0.1,
            ...o,
          })
        }
      fly(me, 0, 0, 0, 0)
      fly(other(1), 3, -7, -9, 3, { face: 20, roll: 0.2 })
      fly(other(2), 5, 7.6, -14, 5, { face: -14, roll: -0.2 })
      fly(other(3), 7, 3, -26, 11)
      S.thing(S.k.models.bus, -9, -34, {
        up: 15,
        face: 70,
        size: 1.6,
        roll: 0.05,
      })
      for (let i = 0; i < 4; i++)
        S.who(other(i), -5 + i * 2.6, -30 + i * 2, {
          up: 13 - i * 2.4,
          pitch: 1.2,
          swing: [0, 0, 2.2, 2, 0.4, -0.3],
          side: [0, 0, -0.9, 0.9, -0.3, 0.3],
        })
    },
    cams: [
      { from: [2.4, 1, 7.4], to: [-0.6, 2.4, -4], fov: 56 },
      { from: [3, 5.4, 7], to: [-0.6, 1.6, -4], fov: 58 },
    ],
  },
  fight: {
    base: [-1500, -66, -90],
    theme: "winter",
    scene(S) {
      S.alone()
      const M = S.k.models
      S.thing(M.fort(R), 1.6, 1.2)
      S.who(me, 0, 0, {
        face: 0,
        swing: [0, 0, 2.7, 1.1, 0.4, -0.4],
        side: [0, 0, -0.2, 0.1, 0, 0],
        flex: 0.2,
      })
      S.thing(M.snowball, -0.6, 0.3, { up: 2.5, size: 1.3 })
      S.who(red(2), 3.4, -0.6, { swing: [0, 0, 0.6, 1.5, 0, 0] })
      S.thing(M.fort(0x2f6fd8), -2.4, 13, { face: 180 })
      S.who(blue(1), -0.6, 12, { face: 180, swing: [0, 0, 2.8, 1, 0.3, -0.3] })
      S.who(blue(2), -4.6, 12.6, {
        face: 170,
        swing: [0, 0, 0.9, 2.6, 0.3, -0.3],
      })
      S.who(blue(3), 3.4, 14, { face: 190, ...run() })
      for (const [a, u, b] of [
        [-1.2, 2.8, 5],
        [1.4, 3.2, 7.4],
        [-2.6, 2.4, 8],
      ]) {
        S.thing(M.snowball, a, b, { up: u, size: 1.2 })
        for (let i = 1; i < 7; i++)
          S.dot(
            a,
            u + 0.1 + i * 0.05,
            b + i * 0.3,
            0.15 - i * 0.015,
            0xffffff,
            0.3,
          )
      }
    },
    cams: [{ from: [-2.4, 1.7, -4.4], to: [0.2, 1.5, 6], fov: 52 }],
  },
  // --------------------------------------------------------------- start here
  roam: {
    base: [-1512, -70, 90],
    scene(S) {
      S.alone()
      S.who(me, 0, 0, {
        face: 176,
        swing: [0, 0, 2.9, -0.2, 0.25, -0.25],
        side: [0, 0, -0.35, 0.1, 0, 0],
      })
    },
    cams: [{ from: [-1.5, 1.5, -4], to: [0.7, 1.8, 6], fov: 50 }],
  },
  day: {
    base: [-1212, -34, 0],
    theme: "fall",
    scene(S) {
      S.alone()
      S.who({ ...me, back: "pack", hand: "coffee", top: "hoodie" }, 0, 0, {
        face: 0,
        ...run(0.4),
        flex: 0.3,
        pitch: 0,
      })
      S.who(other(2), -1.7, -0.8, { ...run(-0.4), flex: 0.2, pitch: 0 })
    },
    cams: [{ from: [1.2, 1.2, 5], to: [-0.5, 1.6, -2], fov: 48 }],
  },
  curds: {
    base: road("state", 3.4),
    theme: "dusk",
    scene(S) {
      S.alone()
      car(S, "moped", 0, 0, { face: -6, roll: 0.16 })
      S.thing(S.k.models.sack, 0, -1.2, { up: 1.2, size: 1.2 })
      for (let i = 0; i < 9; i++)
        S.thing(
          [[0, 0, 0, 0.22, 0.18, 0.2, 0xffc53a, 0.4]],
          Math.sin(i * 2) * 0.8,
          -1.5 - i * 0.5,
          { up: 1.6 + Math.sin(i * 1.7) * 0.6, face: i * 40, roll: i },
        )
      spray(S, 0, -1, 20)
    },
    cams: [{ from: [2, 1, 4.8], to: [-0.3, 1.25, -1.4], fov: 46, roll: 0.05 }],
  },
  bucky: {
    base: [-1512, -58, 90],
    scene(S) {
      S.alone()
      S.who(S.k.figures.bucky, 0, 0, {
        face: 0,
        ...cheer,
        swing: [0, 0, 2.7, 0.4, 0.5, -0.4],
        size: 1,
      })
      S.who(me, 2.3, 3, { face: 215, swing: [0, 0, 1.5, 0.2, 0.2, -0.2] })
    },
    cams: [{ from: [-1.7, 1.4, 6.4], to: [0.7, 1.4, 0], fov: 44 }],
  },
  dive: {
    base: [-1100, -140, -80, 700],
    flat: true,
    scene(S) {
      S.alone()
      S.who({ ...me, face: "goggles" }, 0, 0, {
        pitch: 1.15,
        swing: [0, -0.7, 2.1, 2.1, -0.5, -0.5],
        side: [0, 0, -1, 1, -0.35, 0.35],
        flex: 0.6,
      })
      S.thing(S.k.models.plane, 8, -22, {
        up: 16,
        face: 40,
        size: 1.5,
        roll: -0.2,
      })
      S.thing(S.k.models.ring(4.6, 0xffd04a), 2.5, -9, { up: 5, pitch: 1.1 })
      S.who(other(1), -5, -7, {
        up: 4,
        pitch: 1.2,
        swing: [0, -0.5, 2.3, 2, -0.4, -0.6],
        side: [0, 0, -1, 1, -0.4, 0.4],
      })
    },
    cams: [
      { from: [1.6, 3.4, 5], to: [-0.4, 0.4, -2.4], fov: 58, roll: 0.1 },
      { from: [1.4, -1.6, 5.4], to: [0.6, 1.9, -4], fov: 62, roll: -0.1 },
    ],
  },
  // -------------------------------------------------------------------- races
  "r-state": race("state", "moped", 2.4),
  "r-drive": race("drive", "bus", 12, {
    rival: "moped",
    ahead: 13.5,
    side: 4.4,
    theme: "fall",
    up: 1.9,
  }),
  "r-mall": race("mall", "zamboni", 2.2, { ahead: 7.5, side: 3, wide: 9 }),
  "r-avenue": race("avenue", "moped", 3.4, { theme: "dusk" }),
  "r-langdon": race("langdon", "bike", 4.6, { theme: "fall" }),
  "r-square": race("square", "racer", 1, { ahead: 7 }),
  "r-cross": race("cross", "cab", 4.5, { ahead: 7.4 }),
  "r-karts": race("karts", "kart", 1.4, { ahead: 5, wide: 8 }),
}
for (const [id, ride, i, o] of [
  ["heights", "racer", 15, {}],
  ["dayton", "kart", 5, { left: 1 }],
  ["bassett", "moped", 5, {}],
  ["farm", "cruiser", 6, { left: 1 }],
  ["flat", "racer", 6, { coat: 0xffb020 }],
  ["gorham", "racer", 6, { left: 1, theme: "dusk" }],
  ["grand", "racer", 8, { theme: "fall" }],
  ["grid", "moped", 8, { left: 1 }],
  ["mansion", "moped", 6, { theme: "spring" }],
  ["nolen", "racer", 6, { left: 1 }],
  ["outer", "cab", 6, {}],
  ["prospect", "bike", 6, { left: 1, theme: "spring" }],
  ["regent", "cab", 6, { theme: "gameday" }],
  ["stadium", "cruiser", 6, { left: 1, theme: "gameday" }],
])
  shots["r-" + id] = race(id, ride, i, {
    ahead: ride === "moped" || ride === "bike" ? 6 : 7.2,
    ...o,
  })
for (const [id, o] of Object.entries({
  bike: {},
  moped: {},
  kart: {},
  racer: {},
  pickup: {},
  cab: {},
  cruiser: {},
  wedge: {},
  hover: {},
  plow: { ahead: 9.5, at: 1.5 },
  zamboni: { ahead: 8.5, at: 1.3 },
  monster: { ahead: 10, at: 1.9 },
  engine: { ahead: 11, at: 1.6 },
  bus: { ahead: 15, at: 1.8 },
}))
  shots["v-" + id] = vehicle(id, o)
