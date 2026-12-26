import { edge, saw } from "./ladder"
import {
  any,
  cheer,
  clamp,
  ease,
  type Field,
  type P2,
  type Sport,
} from "./play"
import { folk, probe, romp } from "./romp"
import { dressed, whole } from "./wardrobe"

// Halftime. Forty of you, one very large letter, and eight counts to get there. Your
// spot's the one that's lit. Everybody in the upper deck can see if you're not on it.
const { sin, cos, hypot, max, min, floor, abs, PI } = Math
const C: P2 = [-2322.5, 505],
  N = 34
// Shapes drawn as strokes, then dealt out evenly along them.
const SHAPES: [name: string, lines: P2[][]][] = [
  [
    "A W",
    [
      [
        [-10, -7],
        [-6, 7],
        [0, -2],
        [6, 7],
        [10, -7],
      ],
    ],
  ],
  [
    "A star",
    [
      [
        [0, -9],
        [2.4, -2.8],
        [9, -2.8],
        [3.7, 1.3],
        [5.7, 7.8],
        [0, 3.8],
        [-5.7, 7.8],
        [-3.7, 1.3],
        [-9, -2.8],
        [-2.4, -2.8],
        [0, -9],
      ],
    ],
  ],
  [
    "An arrow",
    [
      [
        [-10, 0],
        [9, 0],
      ],
      [
        [3, -6],
        [10, 0],
        [3, 6],
      ],
    ],
  ],
  [
    "A cow, sort of",
    [
      [
        [-9, 7],
        [-9, -2],
        [4, -2],
        [4, 7],
      ],
      [
        [4, -2],
        [6, -7],
        [11, -5],
        [9, -1],
        [4, -2],
      ],
      [
        [-9, -2],
        [-12, 2],
      ],
    ],
  ],
  [
    "A heart",
    [
      [
        [0, 8],
        [-9, -1],
        [-8, -7],
        [-3, -8],
        [0, -4],
        [3, -8],
        [8, -7],
        [9, -1],
        [0, 8],
      ],
    ],
  ],
  [
    "The Capitol",
    [
      [
        [-11, 7],
        [-11, 2],
        [-4, 2],
        [-4, -3],
        [0, -8],
        [4, -3],
        [4, 2],
        [11, 2],
        [11, 7],
        [-11, 7],
      ],
    ],
  ],
  [
    "A circle",
    [
      Array.from({ length: 25 }, (_, i): P2 => [
        sin((i / 24) * PI * 2) * 8.6,
        cos((i / 24) * PI * 2) * 8.6,
      ]),
    ],
  ],
  [
    "A boat",
    [
      [
        [-10, 3],
        [-7, 7],
        [7, 7],
        [10, 3],
        [-10, 3],
      ],
      [
        [0, 3],
        [0, -8],
        [7, 0],
        [0, 0],
      ],
    ],
  ],
  [
    "A smile",
    [
      [
        [-9, 0],
        [-6, 5],
        [0, 7.6],
        [6, 5],
        [9, 0],
      ],
      [
        [-4, -7],
        [-4, -3],
      ],
      [
        [4, -7],
        [4, -3],
      ],
    ],
  ],
  [
    "A paw",
    [
      [
        [-4, 6],
        [-5, 1],
        [0, -2],
        [5, 1],
        [4, 6],
        [-4, 6],
      ],
      [
        [-8, -2],
        [-7, -5],
      ],
      [
        [-3, -5],
        [-3, -9],
      ],
      [
        [3, -5],
        [3, -9],
      ],
      [
        [8, -2],
        [7, -5],
      ],
    ],
  ],
]
const deal = (lines: P2[][], n: number): P2[] => {
  const segs = lines.flatMap((l) =>
      l.slice(1).map((b, i) => ({
        a: l[i],
        b,
        d: hypot(b[0] - l[i][0], b[1] - l[i][1]),
      })),
    ),
    long = segs.reduce((s, v) => s + v.d, 0)
  return Array.from({ length: n }, (_, i): P2 => {
    let s = ((i + 0.5) / n) * long
    for (const { a, b, d } of segs) {
      if (s <= d)
        return [a[0] + (b[0] - a[0]) * (s / d), a[1] + (b[1] - a[1]) * (s / d)]
      s -= d
    }
    return segs[segs.length - 1].b
  })
}
export function parading(w: Field): Sport {
  const { hands: k } = w,
    r = romp(w, {
      at: C,
      yaw: PI,
      run: 5.6,
      sprint: 8.2,
      far: 15,
      up: 13,
      fov: 52,
      jump: 0,
    }),
    { me, f, bits, kit } = r,
    y0 = r.start[1],
    red = (i: number) =>
      dressed(
        whole({
          top: "suit",
          coat: 0xc5203a,
          trim: 0xfff6ec,
          hat: "grad",
          felt: 0xfff6ec,
          pants: 0x1a1433,
          skin: [0xf2c9a0, 0xe0a878, 0xb87a50, 0x8a5638, 0xf6d8b8][i % 5],
        }),
      ),
    band = folk(
      r,
      N - 1,
      Array.from({ length: N - 1 }, (_, i): [number, number, number] => [
        C[0] + (i % 11) * 2 - 10,
        y0,
        C[1] + floor(i / 11) * 2 - 2,
      ]),
      red,
    ),
    horn = kit.make([
      [0, 0, 0, 0.12, 0.12, 1, 0xffd04a, 0.6],
      [0, -0.06, 0.6, 0.36, 0.36, 0.2, 0xffd04a, 0.6],
      [0.12, 0, 0, 0.1, 0.24, 0.4, 0xe0a020, 0.5],
    ]),
    BPM = 116 + edge(24),
    beat = 60 / BPM,
    list = [...SHAPES].sort(() => Math.random() - 0.5).slice(0, 8),
    counts = 8 - floor(edge(2.9))
  w.engine.empty([C[0] - 60, C[0] + 60, C[1] - 60, C[1] + 60])
  let at = 0,
    t = -beat * 4,
    spots: P2[] = [],
    mine = 0,
    phase: "go" | "play" = "go",
    score = 0,
    over = 0,
    tick = -99,
    lines = 0,
    notes = 0,
    all = 0,
    streak = 0,
    blew = -1,
    said = ""
  // Everybody takes the spot nearest them, and yours is some way off.
  const assign = () => {
    spots = deal(list[at][1], N).map(([x, z]) => [
      C[0] + x * 1.25,
      C[1] + z * 1.25,
    ])
    const far = spots
      .map((s, i) => [abs(r.far(...s) - (8 + edge(8))), i])
      .sort((a, b) => a[0] - b[0])
    mine = far[0][1]
    const free = spots.filter((_, i) => i !== mine)
    for (const q of band.list) {
      let b = 0,
        bd = 1e9
      free.forEach((s, i) => {
        const d = hypot(s[0] - q.x, s[1] - q.z)
        if (d < bd) {
          bd = d
          b = i
        }
      })
      q.to = free.splice(b, 1)[0] ?? null
      q.wait = bd
    }
    said = list[at][0]
  }
  assign()
  w.shout("Horns up")
  return {
    frame(dt, time) {
      if (!over) t += dt
      const n = floor(t / beat),
        sub = t / beat - n
      if (n !== tick && !over) {
        tick = n
        w.sound(((n % 4) + 4) % 4 === 0 ? "thump" : "tick")
        if (phase === "go" && n >= counts) {
          // Everybody stops. Were you there?
          const d = r.far(...spots[mine]),
            v = clamp(1 - (d - 0.35) / 2.4),
            got = floor(v * 90)
          score += got
          all += v
          if (v > 0.85) lines++
          streak = v > 0.6 ? streak + 1 : 0
          saw(v > 0.6, 2)
          w.sound(v > 0.6 ? "roar" : "gasp")
          w.shout(
            v > 0.85
              ? `${said}. Perfect +${got}`
              : v > 0.3
                ? `${said}, nearly +${got}`
                : `${said}, with somebody missing`,
            v <= 0.3,
          )
          phase = "play"
          t -= n * beat
          tick = 0
          blew = -1
        } else if (phase === "play" && n >= 5) {
          at++
          phase = "go"
          t -= n * beat
          tick = 0
          if (at >= list.length) {
            over = 0.01
            w.sound("all")
            w.done({
              score,
              text:
                score > 1050
                  ? "Nobody in the stadium went for a hot dog. That’s never happened."
                  : score > 550
                    ? "The crowd got most of the shapes, and guessed the rest."
                    : "There’s always one. This time it was you.",
              rows: [
                ["On the mark", `${lines} of ${list.length}`],
                ["Notes hit", String(notes)],
                ["Accuracy", `${floor((all / list.length) * 100)}%`],
              ],
            })
          } else assign()
        }
      }
      r.step(dt, time, 1, !!over)
      // ------------------------------------------------------------ the horns
      const off = min(sub, 1 - sub),
        which = Math.round(t / beat)
      if (k.hits && !over) {
        if (phase === "play" && which >= 1 && which <= 4 && which !== blew) {
          blew = which
          const good = off < 0.2 - edge(0.05)
          if (good) {
            const got = off < 0.09 ? 25 : 15
            notes++
            score += got
            saw(true)
            w.sound("brass")
            for (let i = 0; i < 6; i++)
              bits.add(
                me.x,
                me.y + 1.7,
                me.z,
                any(-2, 2),
                any(2, 5),
                any(-2, 2),
                i % 2 ? 0xffd04a : 0xfff6ec,
                0.2,
                0.8,
                2,
              )
          } else {
            saw(false)
            w.sound("honk")
          }
        } else w.sound("honk")
      }
      if (over) over += dt
      const pace = 1 / (counts * beat)
      for (const q of band.list) {
        if (q.to && phase === "go" && !over)
          band.go(q, q.to[0], q.to[1], max(1.2, q.wait * pace * 1.12), dt, 0.12)
        else q.pace = ease(q.pace, 0, 12, dt)
        if (q.pace < 0.2) q.yaw = ease(q.yaw, PI, 6, dt)
        band.draw(
          q,
          time,
          phase === "play" || over ? {} : { hold: 0.6 },
          phase === "play"
            ? {
                swing: [
                  0,
                  -0.1,
                  1.5,
                  1.4,
                  sin((time * PI) / beat) * 0.2,
                  -sin((time * PI) / beat) * 0.2,
                ],
              }
            : undefined,
        )
      }
      horn.at(
        me.x + sin(me.yaw) * 0.5,
        me.y + 1.3,
        me.z + cos(me.yaw) * 0.5,
        me.yaw,
      )
      const s = spots[mine]
      bits.draw(dt, -1e9, (put) => {
        spots.forEach(
          ([x, z], i) =>
            i !== mine && put(x, y0 + 0.05, z, 0.22, 0xffffff, 0.6),
        )
        r.ring(
          put,
          s[0],
          s[1],
          y0,
          0.85,
          phase === "play" ? 0x7ce0a0 : 0xffd04a,
          time,
          16,
        )
        r.point(put, s[0], s[1], y0, time, 0xffd04a)
        if (phase === "play")
          for (let i = 0; i < 10; i++)
            put(
              me.x + sin(i * 0.63) * (0.7 + (1 - sub) * 1.6),
              me.y + 0.1,
              me.z + cos(i * 0.63) * (0.7 + (1 - sub) * 1.6),
              0.16,
              0xffd04a,
              1,
            )
      })
      r.look(dt, 13 / min(1, 0.6 + k.aspect * 0.4), 13, 2)
      if (over) cheer(bits, C[0] + any(-12, 12), y0 + 6, C[1] + any(-10, 10), 1)
      probe.to = { x: s[0], z: s[1] }
      probe.n =
        phase === "play" ? (off < 0.12 ? 2 : 1) : r.far(...s) < 0.4 ? 3 : 0
      f.big = String(score)
      f.small = over
        ? ""
        : phase === "go"
          ? `${said}. ${max(0, counts - max(0, n))} counts, shape ${min(at + 1, 8)} of 8`
          : "Blow on the beat"
      f.main = over ? "" : phase === "play" ? "Blow" : ""
      f.bar = phase === "go" ? clamp(t / (counts * beat)) : 1 - off * 2
      f.lo = phase === "go" ? 0.98 : 0.64
      f.hi = 1
      void [streak, cos]
      return f
    },
    drop() {
      w.engine.empty(null)
      r.drop()
    },
  }
}
