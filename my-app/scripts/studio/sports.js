// The games that draw their own courts, boards and boats: each is started for
// real, then whoever is playing is caught at the best moment.
const ball = (r, a, b) => [
    [0, -r, 0, r * 1.3, r * 2, r * 1.3, a],
    [0, -r * 0.65, 0, r * 2, r * 1.3, r * 1.3, a],
    [0, -r * 0.65, 0, r * 1.3, r * 1.3, r * 2, a],
    [0, -r * 0.2, 0, r * 2.04, r * 0.35, r * 1.34, b],
    [0, -r * 0.2, 0, r * 1.34, r * 0.35, r * 2.04, b],
  ],
  // Something in the air, and where it has just been.
  flying = (S, bits, from, to, o = {}) => {
    const n = o.n || 12
    for (let i = 0; i < n; i++) {
      const t = i / n
      S.dot(
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI) * (o.arc || 0),
        from[2] + (to[2] - from[2]) * t,
        0.05 + t * 0.1,
        o.ink || W,
        0.6,
      )
    }
    S.thing(bits, to[0], to[2], {
      ...o,
      up: to[1] - S.put(to[0], to[2])[1] + S.h.y,
    })
  },
  // Snow, ice or water thrown up behind.
  wash = (S, a, b, n, wide, high, long, size = 0.16, ink = 0xffffff) => {
    for (let i = 0; i < n; i++)
      S.dot(
        a + Math.sin(i * 2.4) * wide * (0.6 + (i % 5) * 0.1),
        0.08 + ((i * 0.37) % 1) * high,
        b - (i / n) * long,
        size * (0.6 + ((i * 0.61) % 1)),
        ink,
        0.45,
      )
  },
  pigskin = [
    [0, 0, 0, 0.24, 0.24, 0.5, 0x8a4a2a],
    [0, 0.22, 0, 0.05, 0.04, 0.22, W],
  ],
  flag = (ink) => [
    [0, 0, 0, 0.1, 2.2, 0.1, ink],
    [0.5, 1.4, 0, 1, 0.7, 0.05, ink, 0.3],
  ],
  out = (id, o) => ({
    go: "roam:out-" + id,
    card: 1,
    cardwait: 14,
    wait: 3,
    ...o,
  }),
  hoop = (id) =>
    out(id, {
      scene(S) {
        S.off()
        S.clear(8, 2.4)
        S.who(me, 0, 0, {
          up: 0.75,
          swing: [0, -0.2, 2.7, 2.5, 0.2, -0.5],
          side: [0, 0, 0.1, -0.35, -0.08, 0.08],
          flex: 0.25,
        })
        S.thing(ball(0.27, 0xe8803a, 0x4a2a30), -0.15, 0.55, { up: 3.35 })
        S.who(blue(1), -0.9, 2.2, {
          face: 190,
          up: 0.35,
          swing: [0, -0.2, 2.8, 2.2, -0.2, 0.3],
          side: [0, 0, -0.2, 0.3, 0, 0],
          flex: 0.1,
        })
      },
      cams: [{ from: [-2.5, 0.9, -4.2], to: [0.6, 2.35, 4], fov: 52 }],
    }),
  spike = (id, net = 8.8) =>
    out(id, {
      scene(S) {
        S.off()
        S.clear(8, 3)
        S.who(me, 0.3, net - 1.3, {
          up: 1.05,
          swing: [0, -0.15, 3, 1.6, -0.7, -0.3],
          side: [0, 0, 0.1, 0.4, -0.1, 0.1],
          flex: 0.3,
          pitch: 0.1,
        })
        S.thing(ball(0.28, W, 0xffd04a), -0.1, net - 0.5, { up: 3.7 })
        for (let i = 0; i < 7; i++)
          S.dot(
            -0.1,
            3.7 + i * 0.25,
            net - 0.7 - i * 0.12,
            0.13 - i * 0.012,
            0xffd04a,
          )
      },
      cams: [{ from: [-3.6, 1, net - 6.4], to: [0.5, 2.05, net], fov: 50 }],
    }),
  putting = (id) =>
    out(id, {
      dots: true,
      cams: [{ from: [-3, 2, -3.4], to: [0.7, 0.8, 2.6], fov: 48 }],
    }),
  gliding = (id, o = {}) =>
    out(id, {
      scene(S) {
        S.off()
        S.who(me, 0, 0, {
          up: 0.75,
          roll: 0.12,
          swing: [0, 0, 1.5, 1.5, -0.4, 1],
          side: [0, 0, -1.2, 1.2, -0.1, 0.1],
          flex: 0.1,
        })
        wash(S, 0, -0.4, 40, 0.5, 0.5, 2.8, 0.1)
      },
      cams: [{ from: [2.2, 1, 4.6], to: [-0.5, 1.7, -1], fov: 50 }],
      ...o,
    }),
  bags = (id) =>
    out(id, {
      scene(S) {
        S.off()
        S.who(me, 0, 0, {
          swing: [0, 0, 1.7, -0.5, 0.6, -0.5],
          flex: 0.05,
          pitch: 0.12,
        })
        flying(
          S,
          [[0, 0, 0, 0.36, 0.14, 0.34, R]],
          [-0.4, 1.7, 0.8],
          [-0.2, 2.2, 5.6],
          { arc: 0.8, ink: 0xff8a90, face: 30, roll: 0.5 },
        )
      },
      cams: [{ from: [0.9, 1.6, 12.3], to: [-0.15, 0.75, 3], fov: 34 }],
    }),
  swinging = (id) =>
    out(id, {
      scene(S) {
        S.off()
        S.clear(12, 2.5)
        S.who(me, 0, 0, {
          face: -55,
          pitch: 0.05,
          swing: [0, 0.1, 1.55, 1.6, 0.4, -0.5],
          side: [0, 0, 0.35, -0.3, -0.2, 0.25],
          flex: 0.05,
        })
        S.thing(
          [
            [0, 0, 0, 0.1, 0.1, 0.5, 0x2a2440],
            [0, -0.02, 0.6, 0.15, 0.15, 0.8, 0xd8a060],
            [0, -0.05, 1.3, 0.22, 0.22, 0.8, 0xe8b878],
          ],
          0.5,
          0.55,
          { up: 1.42, face: -20, pitch: -0.12 },
        )
        S.burst(0.95, 1.75, 2.1, 12, 0.6, 0.09, [0xffd04a, W])
        flying(S, ball(0.17, W, R), [0.95, 1.75, 1.95], [-1.6, 3.4, 7], {
          n: 16,
          size: 1.3,
        })
      },
      cams: [
        { from: [-2.6, 1.2, -3.8], to: [0.3, 1.8, 4], fov: 52 },
        { from: [2.6, 1.2, -3.8], to: [-0.3, 1.8, 4], fov: 52 },
      ],
    }),
  tennis = [{ from: [-1.9, 1.7, -2.7], to: [0.9, 1.3, 6], fov: 54 }],
  hockey = [{ from: [-3.2, 1.2, -3.6], to: [0.5, 1, 4], fov: 48 }],
  lake = (id, cams, o = {}) => ({
    go: "craft:" + id,
    card: 1,
    cardwait: 20,
    wait: 3,
    keys: "w,~5",
    dots: true,
    cams,
    ...o,
  }),
  front = { from: [2.6, 1, 4.8], to: [-0.4, 1.2, -2], fov: 48 },
  behind = { from: [-3, 1.1, -3.4], to: [0.5, 1.3, 5], fov: 50 }

Object.assign(shots, {
  "o-kicks": out("kicks", {
    scene(S) {
      S.off()
      S.clear(8, 3)
      S.who(me, 0, 0, {
        swing: [0, 0, -0.9, 1, 1.25, -0.5],
        side: [0, 0, -0.5, 0.6, 0, 0],
        flex: 0.3,
        pitch: -0.12,
      })
      flying(S, ball(0.24, W, 0x2a2440), [-0.3, 0.4, 0.9], [-0.9, 1.5, 4.4], {
        arc: 0.3,
      })
      S.burst(-0.2, 0.15, 0.7, 14, 0.5, 0.1, [0x54b86a, 0x7ad06a], 0.1)
    },
    cams: [{ from: [2.3, 0.85, -3.6], to: [-0.9, 1.5, 5], fov: 48 }],
  }),
  "o-saves": out("saves", {
    scene(S) {
      S.off()
      S.clear(8, 9)
      S.who(me, 0.2, 0.3, {
        up: 1.1,
        roll: -1.15,
        swing: [0, 0, 2.9, 2.6, -0.3, 0.4],
        side: [0, 0, -0.1, 0.1, -0.15, 0.1],
        flex: 0.1,
      })
      S.thing(ball(0.25, W, 0x2a2440), -2.3, 0.55, { up: 1.95 })
      for (let i = 1; i < 12; i++)
        S.dot(
          -2.3 - i * 0.14,
          1.95 + i * 0.05,
          0.55 + i * 0.4,
          0.15 - i * 0.008,
          0xff8a50,
        )
    },
    cams: [
      { from: [2.4, 1, 6.6], to: [0.9, 1.45, 0], fov: 46 },
      { from: [-2.4, 1, 6.6], to: [-0.7, 1.45, 0], fov: 44 },
    ],
  }),
  "o-boot": {
    ...out("boot"),
    base: [-2323.6, 485.6, 180, 13.7],
    game: true,
    flat: true,
    scene(S) {
      S.hide((v) => v.reds === 5)
      S.who(me, 0, 0, {
        swing: [0, 0, -0.8, 1.2, 1.5, -0.35],
        side: [0, 0, -0.6, 0.7, 0, 0],
        flex: 0.2,
        pitch: -0.2,
      })
      flying(S, pigskin, [0.2, 0.8, 1.5], [0.6, 5.4, 9], {
        arc: 0.5,
        size: 1.4,
        pitch: -0.7,
      })
    },
    cams: [{ from: [-2.2, 0.7, -5], to: [1, 3.6, 8], fov: 60 }],
  },
  "o-bat": swinging("bat"),
  "t-west": swinging("bat@west"),
  "t-randall": { ...swinging("bat@randall"), flat: true },
  "o-bags": bags("bags"),
  "t-lawn": { ...bags("bags@lawn"), theme: "summer" },
  "t-tailgate": bags("bags@tailgate"),
  "o-lanes": out("lanes", {
    scene(S) {
      S.off()
      S.clear(8, 3)
      S.who(me, 0, 0, {
        pitch: 0.3,
        swing: [0, 0.2, 1.5, -0.8, 0.6, -1],
        side: [0, 0, 0, 0.5, 0, 0],
        flex: 0.15,
      })
      S.thing(ball(0.24, 0x6a3ac0, 0xffd04a), 0, 4.4, { up: 0.34 })
      for (let i = 1; i < 14; i++)
        S.dot(0, 0.16, 4.2 - i * 0.22, 0.12 - i * 0.006, 0xb08aff)
    },
    flat: true,
    cams: [
      { from: [-2.2, 1.3, -3.4], to: [0.6, 1.15, 5], fov: 52 },
      { from: [1, 0.8, 9.6], to: [-0.2, 1.05, 0], fov: 46 },
    ],
  }),
  "o-drill": out("drill", {
    scene(S) {
      S.off()
      S.clear(9, 2)
      S.who(me, 0, 0, {
        swing: [0, 0, 3.4, 1.3, -0.4, 0.5],
        side: [0, 0, 0.1, 0.3, 0, 0],
        flex: 0.5,
        pitch: -0.06,
      })
      S.thing(pigskin, -0.5, -0.45, { up: 2.6, pitch: -0.5 })
    },
    flat: true,
    cams: [{ from: [-2.4, 1.1, -3.4], to: [0.8, 1.7, 5], fov: 52 }],
  }),
  "o-gridiron": {
    base: [-2322, 500, 0, 13.7],
    flat: true,
    scene(S) {
      S.alone()
      const men = (n, k) => ({ ...other(n, k), hat: "cap", felt: k, pants: W }),
        them = 0x2f6fd8
      S.who(me, 0, 0, {
        ...run(1.15),
        up: 0.35,
        swing: [0, 0, 1.2, 0.9, 1.3, -1],
      })
      S.thing(pigskin, 0.42, 0.42, { up: 1.55, pitch: 0.4 })
      S.who(men(1, them), -1.6, -1.5, {
        up: 0.3,
        pitch: 1.05,
        swing: [0, -0.7, 2.4, 2.4, -0.3, -0.5],
      })
      S.who(men(2, them), 2.6, -3, run(-1))
      S.who(men(3, them), -3.4, -5, run(1))
      S.who(men(4, R), 3.8, -6, run(1))
      S.who(men(5, them), 0.8, -7, run(-1))
      S.who(men(6, R), -5, -8, run(-1))
    },
    cams: [{ from: [1.6, 0.9, 5.2], to: [-0.3, 1.5, -2], fov: 50 }],
  },
  "o-jump": {
    base: [-2322, 505, 0, 13.7],
    flat: true,
    scene(S) {
      S.alone()
      S.who(me, 0, 0, { ...cheer, up: 1 })
      for (let i = 0; i < 16; i++)
        S.who(
          i % 3 ? red(i) : other(i, W),
          (i % 6) * 2.1 - 5.4 + (i > 5 ? 1 : 0),
          -2 - Math.floor(i / 6) * 2.2,
          { ...cheer, up: 0.3 + ((i * 0.37) % 1) * 0.9 },
        )
      S.burst(0, 4, -3, 120, 6, 0.16, [R, W, 0xffd04a])
    },
    cams: [{ from: [0.9, 0.8, 5.4], to: [-0.2, 2, -2], fov: 52 }],
  },
  "o-hoops": hoop("hoops"),
  "t-sellery": hoop("hoops@sellery"),
  "t-waterfront": hoop("hoops@waterfront"),
  "t-beach": spike("volley@beach"),
  "o-kohl": { ...hoop("kohl"), flat: true },
  "o-rally": out("rally", { cams: tennis }),
  "t-kronshage": out("rally@kronshage", { cams: tennis }),
  "o-volley": spike("volley"),
  "t-witte": spike("volley@witte"),
  "o-barn": { ...spike("barn"), flat: true },
  "o-puck": out("puck", { cams: hockey }),
  "t-mendota": out("puck@mendota", { theme: "winter", cams: hockey }),
  "o-hill": out("hill", {
    theme: "winter",
    scene(S) {
      S.off()
      S.clear(9, 2)
      const ski = [
        [0, 0, 0, 0.16, 0.06, 2.2, 0x4a90e2],
        [0, 0.02, 1.15, 0.16, 0.12, 0.3, 0xffd04a],
      ]
      S.who({ ...me, face: "goggles" }, 0, 0, {
        up: 1.15,
        roll: 0.22,
        swing: [0, -0.2, 0.9, 0.9, 1, 0.8],
        side: [0, 0, -0.9, 0.9, 0, 0],
        flex: 0.6,
      })
      S.thing(ski, -0.32, 0.5, { up: 1.15, pitch: -0.25, roll: 0.22 })
      S.thing(ski, 0.1, 0.5, { up: 1.25, pitch: -0.35, roll: 0.22 })
      wash(S, 0, -0.6, 60, 0.8, 1.2, 3, 0.18)
      S.thing(flag(R), -3, -5)
      S.thing(flag(0x2f6fd8), 3, -9)
    },
    cams: [{ from: [2, 0.9, 5.2], to: [-0.3, 1.95, -3], fov: 50 }],
  }),
  "o-tray": out("tray", {
    theme: "winter",
    scene(S) {
      S.off()
      S.clear(14, 2)
      S.hide((v) => !v.bits)
      const o = { up: 0.55, roll: 0.16 },
        rim = 0xe04a5a
      S.who(me, 0, 0, {
        ...o,
        up: 0.05,
        swing: [0, 0, 2.5, 2.3, 1.5, 1.4],
        side: [0, 0, -0.4, 0.4, -0.2, 0.2],
        flex: 0.2,
      })
      S.thing(
        [
          [0, 0, 0, 1.5, 0.1, 1.9, R],
          [0, 0.08, 0.95, 1.5, 0.14, 0.1, rim],
          [-0.75, 0.08, 0, 0.1, 0.14, 1.9, rim],
          [0.75, 0.08, 0, 0.1, 0.14, 1.9, rim],
        ],
        0,
        0.2,
        o,
      )
      wash(S, 0, -0.2, 90, 0.8, 1.1, 3.6, 0.2)
      S.thing(flag(R), -2.6, -4)
      S.thing(flag(0x2f6fd8), 2.8, -7)
    },
    cams: [{ from: [1.9, 0.9, 4.8], to: [-0.3, 1.3, -2], fov: 50 }],
  }),
  "o-putt": putting("putt"),
  "t-isthmus": putting("putt@isthmus"),
  "t-barge": putting("putt@barge"),
  "o-swim": {
    base: [-2200, -520, 200, 0],
    flat: true,
    scene(S) {
      S.alone()
      const row = (l, a, b, k) => {
        S.who(l, a, b, {
          up: -0.1,
          pitch: 1.2,
          swing: [
            0,
            -1.25,
            k > 0 ? 3 : 1.2,
            k > 0 ? 0.8 : 3,
            0.2 * k,
            -0.2 * k,
          ],
          side: [0, 0, -0.2, 0.2, 0, 0],
          flex: 0.4,
        })
        wash(S, a, b - 0.2, 26, 0.7, 0.6, 1.8, 0.16)
      }
      row({ ...me, face: "goggles" }, 0, 0, 1)
      row(other(1), -2.6, -1.6, -1)
      row(other(2), 2.7, -2.4, 1)
      row(other(3), -5, -3.6, 1)
      for (const a of [-3.9, -1.3, 1.4, 4])
        for (let i = 0; i < 16; i++)
          S.dot(a, 0.1, 5 - i * 1.4, 0.16, i % 2 ? W : R, 0.2)
    },
    cams: [{ from: [0.8, 1.5, 6.2], to: [-0.2, 0.7, -1], fov: 46 }],
  },
  "o-skate": { ...gliding("skate"), flat: true },
  "t-terrace": gliding("skate@terrace", { theme: "winter", flat: true }),
  "t-bay": gliding("skate@bay", { theme: "winter", flat: true }),
  "o-birds": {
    base: [-1505, -74, 90],
    theme: "spring",
    scene(S) {
      S.alone()
      S.who({ ...me, hat: "cap", back: "pack" }, 0, 0, {
        face: -20,
        swing: [0, 0, 2.05, 2.05, 0, 0],
        side: [0, 0, -0.35, 0.35, -0.05, 0.05],
        flex: 0.9,
      })
      S.thing(
        [
          [-0.13, 0, 0, 0.18, 0.18, 0.5, 0x2a2440],
          [0.13, 0, 0, 0.18, 0.18, 0.5, 0x2a2440],
          [-0.13, 0.03, 0.25, 0.12, 0.12, 0.03, 0x9fe8ff, 0.6],
          [0.13, 0.03, 0.25, 0.12, 0.12, 0.03, 0x9fe8ff, 0.6],
        ],
        0.2,
        0.55,
        { up: 1.85, face: -20 },
      )
      const bird = (ink, face) => [
        [0, 0.1, 0, 0.34, 0.36, 0.56, ink],
        [0, 0.4, 0.2, 0.3, 0.3, 0.3, ink],
        [0, 0.68, 0.14, 0.12, 0.16, 0.2, ink],
        [0, 0.48, 0.4, 0.12, 0.1, 0.16, 0xffa03a],
        [0, 0.44, 0.33, 0.24, 0.12, 0.06, face],
        [-0.155, 0.56, 0.26, 0.02, 0.08, 0.08, 0x1a1433],
        [0.155, 0.56, 0.26, 0.02, 0.08, 0.08, 0x1a1433],
        [0, 0.2, -0.42, 0.2, 0.08, 0.44, ink],
        [-0.19, 0.16, -0.06, 0.06, 0.22, 0.44, ink],
        [0.19, 0.16, -0.06, 0.06, 0.22, 0.44, ink],
        [-0.08, -0.04, 0, 0.05, 0.14, 0.05, 0x8a5238],
        [0.08, -0.04, 0, 0.05, 0.14, 0.05, 0x8a5238],
      ]
      S.thing(
        [
          [0, 0, 0, 0.2, 1.7, 0.2, 0x6a4238],
          [0.5, 1.5, 0, 1.6, 0.13, 0.14, 0x7a4e40],
        ],
        1.9,
        3,
        { up: 0 },
      )
      S.thing(bird(R, 0x1a1433), 1.5, 3, { up: 1.68, face: 130, size: 1.15 })
      S.thing(bird(0x4a90e2, W), 2.3, 3.05, { up: 1.68, face: 200, size: 0.9 })
    },
    cams: [{ from: [0.6, 1.5, 6], to: [0.8, 1.55, 0], fov: 42 }],
  },
  "o-climb": out("climb", {
    keys: "+Space,~1.5,+Space,~1.5,+Space,~1.5,+Space,~1.5",
    cams: [{ from: [2.4, 0.2, -3.6], to: [-0.3, 1.5, 0.4], fov: 54 }],
  }),
  "o-crew": out("crew", {
    dots: true,
    cams: [{ from: [4, 1.3, -4.4], to: [0.2, 1, 3.4], fov: 50 }],
  }),
  "o-scoop": out("scoop", {
    cams: [{ game: {}, eyeBy: [0, 0.15, 0.1], lookBy: [0, 0.15, 0] }],
  }),
  "o-vault": {
    base: [-420, -9.6, -90],
    scene(S) {
      S.alone()
      const roof = (b, up, w = 4, d = 5) =>
        S.thing(
          [
            [0, 0, 0, w, 0.5, d, 0xa0584a],
            [0, 0.5, 0, w, 0.12, d, 0xc87a5a],
            [0, 0.55, d / 2 - 0.1, w, 0.18, 0.2, 0xfff1e2],
          ],
          0,
          b,
          { up },
        )
      roof(7, 6.4)
      roof(-1.8, 7.6)
      roof(-9, 9.4)
      S.who(me, 0, 2.6, {
        up: 9.4,
        swing: [0, 0, 1.9, 2.4, 1.2, -0.9],
        side: [0, 0, -0.9, 0.9, 0, 0],
        flex: 0.3,
        pitch: 0.12,
      })
      S.burst(0.2, 9.9, 0.2, 12, 0.6, 0.12, [0xe8d8d0], 0.1)
    },
    cams: [{ from: [1.9, 9.1, 7.4], to: [-0.2, 10.2, 0], fov: 52, roll: 0.05 }],
  },
  "o-dig": out("dig", {
    dots: true,
    keys: "Space,~2.5,-Space",
    cams: [{ game: {} }],
  }),
  "o-pool": out("pool", {
    dots: true,
    cams: [
      { from: [3.6, 2.3, 2.6], to: [-0.1, 1, 0.9], fov: 58 },
      { from: [-1.2, 2.2, -1.6], to: [0.2, 1, 2], fov: 54 },
    ],
  }),
  "o-pong": out("pong", {
    dots: true,
    cams: [{ game: {}, eyeBy: [-0.9, -0.1, 0], lookBy: [0, 0.1, 0] }],
  }),
  "o-chess": out("chess", {
    cams: [{ game: {}, eyeBy: [-0.8, -0.65, -0.1], lookBy: [0, 0.3, 0.2] }],
  }),
  "o-checkers": out("checkers", {
    cams: [{ game: {}, eyeBy: [0.8, -0.65, -0.1], lookBy: [0, 0.3, 0.2] }],
  }),
  "o-four": out("four", {
    keys: "+Space,~3,+d,+Space,~3,+a,+a,+Space,~3,+Space,~3",
    cams: [{ game: {}, eyeBy: [-0.5, 0, 0] }],
  }),
  "o-geese": {
    base: [-1510, -62, 90],
    scene(S) {
      S.alone()
      S.who(me, 0, 0, {
        ...run(1),
        swing: [0, 0, 2.6, 2.4, 0.9, -0.9],
        side: [0, 0, -0.6, 0.6, 0, 0],
      })
      for (let i = 0; i < 8; i++) {
        const up = i % 3 === 1
        S.who(
          S.k.figures.goose,
          1.5 + Math.sin(i * 2.2) * (0.8 + i * 0.25),
          1.4 + (i % 4) * 0.7,
          {
            face: Math.sin(i * 3) * 50,
            up: up ? 0.9 : 0,
            size: 0.55,
            swing: [0, 0, up ? 1.4 : 0.3, up ? 1.4 : 0.3, 0.5, -0.5],
            side: [0, 0, -1.1, 1.1, 0, 0],
          },
        )
      }
    },
    cams: [{ from: [1.6, 0.9, 7.6], to: [0, 1.3, 0], fov: 46 }],
  },
  "o-papers": {
    base: [-1212, -84, 200],
    scene(S) {
      S.alone()
      S.who({ ...me, back: "pack" }, 0, 0, {
        up: 0.5,
        swing: [0, -0.2, 2.9, 1.5, 0.7, -0.8],
        side: [0, 0, -0.2, 0.5, 0, 0],
        flex: 0.1,
      })
      for (let i = 0; i < 22; i++)
        S.thing(
          [
            [0, 0, 0, 0.5, 0.03, 0.66, 0xfffaf0, 0.35],
            [0, 0.03, 0.1, 0.32, 0.01, 0.05, 0x8f88b0],
            [0, 0.03, -0.05, 0.32, 0.01, 0.05, 0x8f88b0],
          ],
          Math.sin(i * 2.4) * (1.1 + i * 0.2),
          Math.cos(i * 2.4) * (0.8 + i * 0.16),
          {
            up: 0.5 + ((i * 0.618) % 1) * 3.4,
            face: i * 50,
            pitch: i,
            roll: i * 0.7,
          },
        )
    },
    cams: [{ from: [1.4, 0.9, 5.6], to: [0, 1.8, 0], fov: 48 }],
  },
  "o-lunch": {
    base: [-1212, -26, 180],
    scene(S) {
      S.alone()
      S.who({ ...me, hat: "cap" }, 0, 0, {
        ...run(0.9),
        swing: [0, 0, 1.5, 1.5, 0.9, -0.9],
        flex: 0.5,
      })
      const cream = 0xfff1e2
      S.thing(
        [
          [0, 0, 0, 0.7, 0.3, 0.6, cream],
          [0, 0.3, 0, 0.74, 0.08, 0.64, R],
          [0, 0.38, 0, 0.62, 0.28, 0.52, cream],
          [0, 0.66, 0, 0.66, 0.08, 0.56, 0xffd04a],
          [0, 0.74, 0, 0.5, 0.26, 0.44, cream],
          [0, 1, 0, 0.54, 0.08, 0.48, R],
        ],
        0,
        0.75,
        { up: 0.95, roll: 0.12, size: 0.72 },
      )
      for (let i = 0; i < 12; i++)
        S.dot(
          Math.sin(i * 2) * 0.25,
          2.3 + i * 0.13,
          0.7 - i * 0.05,
          0.14 - i * 0.007,
          W,
          0.2,
        )
      S.who(other(2), -2.4, -4, cheer)
      S.who(other(5), 2.6, -5, { swing: [0, 0, 2.9, 0, 0, 0] })
    },
    cams: [{ from: [1.7, 1, 5], to: [-0.2, 1.6, -2], fov: 48 }],
  },
  "o-photos": {
    base: [-128, -10, 85],
    scene(S) {
      S.alone()
      S.who({ ...me, back: "pack" }, 0, 0, {
        face: -6,
        swing: [0, 0, 1.9, 1.9, 0, 0],
        side: [0, 0, -0.35, 0.35, -0.06, 0.06],
        flex: 0.9,
      })
      S.thing(
        [
          [0, 0, 0, 0.62, 0.42, 0.26, 0x2a2440],
          [0, 0.08, 0.2, 0.28, 0.28, 0.26, 0x6a6480],
          [0.18, 0.42, 0, 0.16, 0.1, 0.16, 0xffffff, 1],
        ],
        0.02,
        0.6,
        { up: 1.75, face: -6 },
      )
      S.burst(-0.16, 2.3, 0.6, 14, 0.4, 0.09, [0xffffff, 0xffe9a0])
    },
    cams: [{ from: [-1.4, 1.2, -4.4], to: [0.5, 3.4, 6], fov: 62 }],
  },
  "o-sprint": {
    base: [-1470, -66, -90],
    scene(S) {
      S.alone()
      S.who(me, 0, 0, run(1.15))
      S.who(S.k.figures.bucky, 1.9, -1.6, run(-1.1))
      S.who(other(2), -2, -2.6, run(1))
      S.who(other(3), 3.6, -4, run(-1))
      S.thing(S.k.models.gate(9, true), 0.4, -9)
      spray(S, 0, -0.4, 10, 0x9ad07a)
    },
    cams: [{ from: [-1.6, 0.8, 5], to: [0.4, 1.5, -2], fov: 48, roll: -0.04 }],
  },
  "o-discs": {
    base: [-1520, -66, 90],
    scene(S) {
      S.alone()
      const o = 0xff7a3c,
        c = 0xb8bccc
      S.who(me, 0, 0, {
        face: -30,
        pitch: 0.1,
        swing: [0, 0, 1.6, -0.5, 0.6, -0.6],
        side: [0, 0, -1.1, 0.4, 0, 0],
        flex: 0.05,
      })
      flying(
        S,
        [
          [0, 0, 0, 0.62, 0.1, 0.36, o, 0.6],
          [0, 0, 0, 0.36, 0.1, 0.62, o, 0.6],
          [0, 0.05, 0, 0.5, 0.09, 0.5, o, 0.6],
          [0, 0.12, 0, 0.24, 0.05, 0.24, W, 0.6],
        ],
        [-0.3, 1.7, 1],
        [0.3, 2.3, 5],
        { size: 1.3, roll: 0.25, ink: 0xffb08a },
      )
      const basket = [
        [0, 0, 0, 0.9, 0.12, 0.9, 0x6a6480],
        [0, 0.1, 0, 0.14, 2.5, 0.14, c],
        [0, 1, 0, 1.5, 0.1, 1.5, c],
        [0, 1.1, -0.72, 1.5, 0.34, 0.08, c],
        [0, 1.1, 0.72, 1.5, 0.34, 0.08, c],
        [-0.72, 1.1, 0, 0.08, 0.34, 1.5, c],
        [0.72, 1.1, 0, 0.08, 0.34, 1.5, c],
        [0, 2.3, 0, 1.4, 0.28, 1.4, 0xffd04a, 0.6],
      ]
      for (let i = 0; i < 10; i++)
        basket.push([
          Math.cos(i * 0.628) * 0.42,
          1.3,
          Math.sin(i * 0.628) * 0.42,
          0.05,
          1,
          0.05,
          0xe8ecf8,
          0.3,
        ])
      S.thing(basket, 1.5, 9.5, { size: 1.15 })
    },
    cams: [{ from: [2, 1.3, -4], to: [-0.8, 1.45, 5], fov: 48 }],
  },
  // ------------------------------------------------------------ lake and sky
  "c-jetski": lake("jetski", [front, { ...front, prop: "big" }]),
  "c-wake": lake("wake", [behind, front]),
  "c-ski": lake("ski", [behind, front]),
  "c-surf": lake("surf", [behind, front]),
  "c-scuba": lake("scuba", [
    { from: [2, -0.3, 4.2], to: [-0.3, 0.9, -1], fov: 52 },
    { ...behind, to: [0.5, 0.5, 5] },
  ]),
  "c-angle": lake(
    "angle",
    [{ from: [-3, 1.3, 4.4], to: [0.6, 1.3, -2], fov: 48 }, behind],
    { keys: "+Space,~2" },
  ),
  "c-sail": lake("sail", [
    { prop: "big", from: [-6.5, 1.8, 9], to: [0.6, 2.8, -2], fov: 54 },
    { from: [5, 1.6, 8.4], to: [-0.4, 2.6, -2], fov: 52 },
  ]),
  "c-windsurf": lake("windsurf", [
    { from: [3, 1.1, 5.6], to: [-0.4, 1.9, -2], fov: 50 },
    { from: [-3.6, 1.1, -4.4], to: [0.5, 1.9, 5], fov: 50 },
  ]),
  "c-kayak": lake("kayak", [front, { ...front, prop: "big" }]),
  "c-plane": lake("plane", [
    { prop: "big", from: [6, 2, 11], to: [-0.6, 1.4, -4], fov: 50 },
    { from: [6, 2, 11], to: [-0.6, 1.4, -4], fov: 50 },
  ]),
  "c-jet": lake(
    "jet",
    [
      { from: [2, -0.4, 4.6], to: [-0.4, 1.3, -2], fov: 54 },
      { from: [2.4, 2.4, 4.6], to: [-0.4, 0.8, -2], fov: 56 },
    ],
    { keys: "w,Space,~4" },
  ),
  "c-train": lake("train", [
    { prop: "big", from: [5, 2, 13], to: [-0.6, 2, -6], fov: 52 },
    { game: {}, eyeBy: [5, -2, 0] },
  ]),
  wrecks: {
    go: "roam:dive",
    wait: 5,
    dots: true,
    cams: [
      { from: [2.4, 0.8, 4.6], to: [-0.4, 0.8, -2], fov: 54 },
      { ...behind, to: [0.5, 0.4, 5] },
    ],
  },
})
const boating = (base, more) => ({
  base,
  flat: true,
  scene(S) {
    S.alone()
    S.thing(S.k.models.speedboat, 0, 0, { face: 8, pitch: -0.1 })
    wash(S, 0, -1.6, 70, 0.9, 0.7, 7, 0.24)
    if (more) {
      S.thing(S.k.models.speedboat, -3.6, -7, { face: 8, pitch: -0.1 })
      wash(S, -3.6, -8.6, 40, 0.8, 0.6, 5, 0.2)
      S.thing(S.k.models.speedboat, 4, -11, { face: 8, pitch: -0.1 })
      S.thing(S.k.models.gate(12, true), 0, -20)
    }
  },
  cams: [{ from: [2.8, 1.3, 7.4], to: [-0.4, 1.2, -2], fov: 46, roll: 0.04 }],
})
shots["v-boat"] = boating([-1100, -520, -70, 0.1])
shots["r-regatta"] = boating([-900, -640, -60, 0.1], true)

// The same games in the places that are put up for the day. See turfs.ts.
{
  const again = (id, of, o = {}) =>
      (shots["t-" + id] = {
        ...shots["o-" + of],
        go: `roam:out-${of}@${id}`,
        ...o,
      }),
    cold = { theme: "winter" }
  again("icecourt", "hoops", cold)
  again("float", "hoops")
  again("halftime", "hoops", { flat: true })
  again("snowball", "volley", cold)
  again("raft", "volley")
  again("grass", "rally")
  again("chill", "rally", cold)
  again("endzone", "kicks", { flat: true })
  again("endgoal", "saves", { flat: true })
  again("park", "kicks", { flat: true })
  again("frozen", "kicks", cold)
  again("glove", "saves", cold)
  again("north", "boot", { ...cold, base: undefined })
  again("shanty", "bags", cold)
  again("shore", "bags", { theme: "summer" })
  again("lakefront", "bat")
  again("monona", "skate", cold)
  again("causeway", "puck", cold)
  // The tables, indoors and out: t-pool-chasers and so on.
  const table = (of, ids) =>
    ids.split(" ").forEach((id) => {
      const game = of === "board" ? "chess" : of
      shots[`t-${of}-${id}`] = {
        ...shots["o-" + game],
        go: `roam:out-${game}@${id}`,
      }
    })
  table(
    "pool",
    "whiskey-jacks plaza chasers city-bar churchkey sellery sac ogg paradise",
  )
  table("pong", "witte ogg chadbourne nick park union mall kron")
  table("board", "collegelibrary bookstore park mall square hill")
}

// The odd games from originals.ts, caught in the act.
Object.assign(shots, {
  "o-flamingos": out("flamingos", {
    keys: "Space,~2,-Space,w,~1,+Space,~0.6,+Space,-w",
    dots: false,
    cams: [
      { from: [-3.4, 1.5, -4.4], to: [1.4, 1, 6], fov: 52 },
      { from: [3, 1.2, 4.6], to: [-1, 1, -4], fov: 50 },
    ],
  }),
  "o-mascot": out("mascot", {
    theme: "aurora",
    keys: "w,~1.5",
    dots: true,
    cams: [
      { from: [-3.6, 2, -4.6], to: [1.4, 1, 7], fov: 52 },
      { from: [3, 1.4, 5], to: [-1, 1.1, -4], fov: 50 },
    ],
  }),
  "o-honk": out("honk", {
    keys: "w,~2",
    cams: [
      { from: [1.6, 0.7, 2.6], to: [-0.4, 0.6, -2], fov: 46 },
      { from: [-2, 0.9, -2.6], to: [0.8, 0.9, 5], fov: 50 },
    ],
  }),
  "o-acorn": out("acorn", {
    keys: "w,~2",
    cams: [
      { from: [1.3, 0.8, 2.2], to: [-0.3, 0.5, -2], fov: 46 },
      { from: [-1.6, 0.9, -2.2], to: [0.8, 0.6, 5], fov: 50 },
    ],
  }),
  "o-couch": out("couch", {
    keys: "w,~3",
    cams: [
      { from: [3, 1.5, 6], to: [-0.8, 1, -3], fov: 48 },
      { from: [-3.6, 2, -4.6], to: [1.2, 1, 8], fov: 54 },
    ],
  }),
  "o-curdball": out("curdball", {
    keys: "w,~6",
    dots: true,
    cams: [{ from: [-4, 1.8, -5], to: [1.2, 0.8, 6], fov: 52 }, { game: {} }],
  }),
  "o-props": out("props", {
    keys: "~2",
    cams: [{ from: [-3.4, 2, -4.4], to: [1.4, 1, 7], fov: 52 }, { game: {} }],
  }),
  "o-runaway": out("runaway", {
    keys: "~7",
    dots: true,
    cams: [
      { prop: "big", from: [4.6, 2, 8.5], to: [-1, 1.4, -4], fov: 46 },
      { prop: "big", from: [-6, 3, -8], to: [1.6, 1.2, 9], fov: 52 },
    ],
  }),
  "o-eighty": out("eighty", {
    keys: "w,~5",
    dots: false,
    cams: [
      { prop: "big", from: [6, 2, 13], to: [-1, 1.8, -4], fov: 46 },
      { prop: "big", from: [-7, 4, -13], to: [2, 1.6, 8], fov: 52 },
    ],
  }),
  "o-plow": out("plow", {
    theme: "winter",
    keys: "w,~4",
    dots: true,
    cams: [
      { prop: "big", from: [4.6, 2.2, 9], to: [-0.6, 1.2, -4], fov: 46 },
      { prop: "big", from: [-6, 3.4, -8], to: [2, 1, 9], fov: 52 },
    ],
  }),
  "o-iceboat": out("iceboat", {
    theme: "winter",
    keys: "~8",
    dots: true,
    cams: [
      { prop: "big", from: [5, 1, 8], to: [-1, 2.4, -3], fov: 50 },
      { prop: "big", from: [-6, 1.8, -8], to: [1.6, 2.2, 9], fov: 54 },
    ],
  }),
  "o-drones": out("drones", {
    keys: "~1.4",
    dots: true,
    cams: [{ game: { fov: 54 } }, { game: {}, eyeBy: [-0.8, 0.2, 0.6] }],
  }),
  "o-grapple": out("grapple", {
    keys: "w,Space,~1.1",
    dots: true,
    cams: [
      { from: [-3.4, -0.6, -4.6], to: [1.4, 1.8, 6], fov: 58 },
      { from: [3, 0, 5], to: [-1, 1.6, -4], fov: 58 },
    ],
  }),
  "o-giant": out("giant", {
    keys: "w,~3",
    dots: true,
    crowd: true,
    cams: [
      { from: [16, 3, 34], to: [-4, 13, -10], fov: 56 },
      { from: [-26, 16, -36], to: [8, 10, 40], fov: 56 },
    ],
  }),
})

{
  const bird = [
      [0, 0, 0, 0.05, 0.7, 0.05, 0x8a8098],
      [0, 0.6, 0, 0.3, 0.3, 0.56, 0xff7ab0, 0.35],
      [0, 0.7, -0.32, 0.2, 0.18, 0.2, 0xff9ac8, 0.35],
      [0, 0.86, 0.26, 0.1, 0.5, 0.1, 0xff7ab0, 0.35],
      [0, 1.3, 0.34, 0.14, 0.16, 0.26, 0xff7ab0, 0.35],
      [0, 1.28, 0.5, 0.08, 0.1, 0.1, 0x1a1433],
    ],
    swing = {
      swing: [0, 0, 2.9, 2.6, 0.7, -0.3],
      side: [0, 0, 0.1, -0.2, -0.1, 0.2],
      flex: 0.1,
      pitch: -0.25,
    }
  Object.assign(shots, {
    "o-flamingos": {
      base: [-1530, -58, 80],
      scene(S) {
        for (let i = 0; i < 46; i++)
          S.thing(
            bird,
            ((i * 7.3) % 17) - 8.5 + (i % 3) * 0.4,
            ((i * 3.7) % 23) - 13,
            { face: 180 + ((i * 47) % 70) - 35 },
          )
        S.who(me, 0.2, 1.6, { ...run(1.1), face: 0 })
        S.thing(bird, 0.75, 1.9, { up: 0.7, roll: 0.9 })
      },
      cams: [
        { from: [1.6, 1, 6.4], to: [-0.5, 1.1, -3], fov: 50 },
        { from: [-3, 1.6, 7], to: [0.6, 0.9, -3], fov: 50 },
      ],
    },
    "o-mascot": {
      theme: "aurora",
      base: [-2112, 470, -58],
      scene(S) {
        window.city.fell(() => true)
        S.who(me, 0.6, 1.6, { ...run(1.2), face: 0 })
        const f = S.k.reginald
        S.who(f, -0.9, 0, { ...run(0.7), size: 1, face: 0 })
        for (let i = 0; i < 12; i++)
          S.dot(
            0.5 - i * 0.11,
            1.15 - Math.sin((i / 11) * 3.1) * 0.25,
            1.5 - i * 0.07,
            0.06,
            0xe0b030,
          )
        for (const [a, b] of [
          [-3.4, -9],
          [3.2, -11],
        ]) {
          S.who(blue(a > 0 ? 2 : 1), a, b, { ...run(1), face: 0 })
          for (let i = 0; i < 60; i++) {
            const d = 0.6 + (i / 60) * 7
            S.dot(
              a * (1 - i / 90) + Math.sin(i * 2.4) * d * 0.16,
              1.2 - d * 0.12,
              b + d,
              0.1 + d * 0.02,
              0xfff0b0,
            )
          }
        }
      },
      cams: [
        { from: [2.4, 1, 6.6], to: [-0.6, 1.1, -3], fov: 48 },
        { from: [-2.8, 1.4, 6], to: [0.6, 1, -3], fov: 50 },
      ],
    },
    "o-curdball": {
      base: [-132, -5, 270],
      scene(S) {
        const C = 0xffd77a
        for (let i = 0; i < 420; i++) {
          const v = (i * 2.399) % 6.283,
            t = Math.acos(1 - (2 * (i + 0.5)) / 420)
          S.dot(
            Math.sin(t) * Math.cos(v) * 3.3,
            3.3 + Math.cos(t) * 3.3,
            Math.sin(t) * Math.sin(v) * 3.3,
            0.95,
            i % 3 ? C : 0xffe9ae,
            0.35,
          )
        }
        S.who(blue(1), 2.6, 2.6, {
          up: 3.4,
          roll: 1.5,
          face: 30,
          swing: [0, 0, 2.9, 2.6, 0.6, -0.6],
        })
        S.who(red(3), -2.4, 2.3, {
          up: 4.6,
          roll: -1.2,
          swing: [0, 0, 2.9, 2.6, 0.6, -0.6],
        })
        S.thing(
          [
            [0, 0, 0, 0.7, 0.8, 0.7, 0x2f7a4a],
            [0, 0.8, 0, 0.76, 0.12, 0.76, 0x1f5a36],
          ],
          0.4,
          3.4,
          { up: 2.2, roll: 0.7, pitch: 0.5 },
        )
        S.thing(
          [
            [0, 0, 0, 0.7, 0.07, 0.7, 0xf07a3c],
            [0, 0.07, 0, 0.42, 0.4, 0.42, 0xf07a3c],
            [0, 0.4, 0, 0.3, 0.2, 0.3, W],
            [0, 0.6, 0, 0.16, 0.3, 0.16, 0xf07a3c],
          ],
          -1,
          3.3,
          { up: 4.6, pitch: 1, size: 1.3 },
        )
        S.who(other(4, 0x2f7a4a), -3.6, 7, { ...run(1.4), face: 0 })
        S.who(other(5, 0x7a4ab0), 2.6, 8, { ...run(1.4), face: 10 })
        S.who(red(6), 0.3, 9, { ...run(1.4), face: -8 })
      },
      cams: [
        { from: [2.2, 0.9, 14.5], to: [-0.4, 3, -3], fov: 50 },
        { from: [-3, 1.1, 14.5], to: [0.6, 3, -3], fov: 50 },
      ],
    },
    "o-grapple": {
      base: [-470, -9, -90],
      pick: [0, 1],
      scene(S) {
        S.who(me, 0, 0, { ...swing, up: 8 })
        for (let i = 0; i < 40; i++)
          S.dot(0.1 + i * 0.16, 9.8 + i * 0.26, 0.5 + i * 0.42, 0.11, W, 0.6)
      },
      cams: [
        { from: [-2.2, 6.6, -5], to: [0.9, 9.4, 6], fov: 62 },
        { from: [2.4, 7.2, 5], to: [-0.8, 9, -5], fov: 62 },
      ],
    },
    "o-giant": {
      base: [-1206, -56, 180],
      scene(S) {
        S.who(S.k.figures.bucky, 0, 0, {
          size: 11.5,
          swing: [0, 0, 2.7, 0.5, 0.5, -0.5],
          side: [0, 0, 0.25, -0.2, 0, 0],
          flex: 0.1,
        })
        for (let i = 0; i < 14; i++)
          S.who(
            i % 2 ? red(i) : blue(i),
            (i % 7) * 3.4 - 10,
            20 + (i % 3) * 3,
            { ...run(1.3), face: ((i * 40) % 60) - 30 },
          )
      },
      crowd: true,
      cams: [
        { from: [7, 2, 46], to: [-1, 14.5, -10], fov: 58 },
        { from: [-12, 5, 42], to: [3, 13, -10], fov: 52 },
      ],
    },
    "o-plow": {
      theme: "winter",
      base: [-537, -222, -46],
      scene(S) {
        S.thing(
          [
            [0, 0.7, -0.6, 2.3, 1.2, 4.6, 0xf0863a, 0.15],
            [0, 1.9, 0.8, 2.2, 1.1, 1.7, 0xf0863a, 0.15],
            [0, 2.1, 1.1, 2.24, 0.7, 1.2, 0x9ad0f0, 0.5],
            [0, 1.9, -1.6, 2.1, 0.9, 2.4, 0xd8c8b0],
            [0, 3, 0.8, 1.2, 0.16, 0.4, 0xffc53a, 1],
            [0, 0.15, 2.7, 3.6, 1.2, 0.3, 0xffd04a, 0.3],
            ...[-1, 1].flatMap((x) =>
              [-2, 1.4].map((z) => [x, 0, z, 0.5, 1.1, 1.1, 0x1a1433]),
            ),
            ...[-0.8, 0.8].map((x) => [
              x,
              1.1,
              1.86,
              0.4,
              0.3,
              0.06,
              0xfff2c0,
              1,
            ]),
          ],
          0,
          0,
        )
        for (let i = 0; i < 260; i++) {
          const u = (i % 26) / 26,
            q = (i * 0.618) % 1
          S.dot(
            (i % 2 ? 1 : -1) * (1.7 + u * 2.6),
            0.4 + Math.sin(u * 3) * 1.9 * q,
            3 - u * 3.4 + q * 0.7,
            0.2 + q * 0.34,
            0xffffff,
            0.45,
          )
        }
      },
      cams: [
        { from: [4.4, 1.5, 9.4], to: [-0.6, 1.2, -4], fov: 46 },
        { from: [-4.6, 1.7, 9], to: [0.8, 1.2, -4], fov: 46 },
      ],
    },
  })
  shots["o-mascot"].pick = [0, 1]
  shots["o-eighty"].pick = [0, 1]
}
