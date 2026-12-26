import { edge, matched, saw } from "./ladder"
import type { Bit, Prop } from "./engine"
import { stance } from "./figures"
import { using } from "./kitroom"
import { beat, opponent } from "./rivals"
import {
  aim,
  any,
  bag,
  cheer,
  dust,
  frame,
  mix,
  posed,
  type Field,
  type Sport,
} from "./play"
import { PLACE } from "./rooms"
import {
  checkers,
  chess,
  four,
  fourLine,
  inCheck,
  think,
  type Checkers,
  type Chess,
  type Four,
  type Move,
  type Rules,
} from "./wits"

// The games on the coffee table at 237 Langdon. Marcus plays everybody, and he
// gets better every time he loses.
const { abs, max, min, floor, sin, PI, exp } = Math
const [X0, Y0, Z0] = PLACE,
  X = X0 - 4.4,
  Y = Y0 + 0.88,
  Z = Z0 + 1,
  S = 0.26
const ivory = 0xfff6e4,
  plum = 0x4a2a68,
  red = 0xd8324a,
  coal = 0x2f2748
const base = (ink: number, w = 0.17): Bit[] => [
  [0, 0, 0, w, 0.04, w, ink, 0.25],
  [0, 0.04, 0, w * 0.72, 0.05, w * 0.72, ink, 0.25],
]
// Pawn, knight, bishop, rook, queen, king: told apart by their tops.
const men = (ink: number, lit: number): Bit[][] => [
  [],
  [
    ...base(ink, 0.14),
    [0, 0.09, 0, 0.07, 0.07, 0.07, ink, 0.25],
    [0, 0.15, 0, 0.11, 0.1, 0.11, ink, 0.3],
  ],
  [
    ...base(ink),
    [0, 0.09, -0.02, 0.11, 0.13, 0.12, ink, 0.25],
    [0, 0.19, 0.01, 0.1, 0.12, 0.2, ink, 0.3],
    [0, 0.3, -0.05, 0.03, 0.06, 0.04, ink, 0.3],
    [0, 0.25, 0.08, 0.105, 0.03, 0.03, lit, 0.4],
  ],
  [
    ...base(ink),
    [0, 0.09, 0, 0.09, 0.14, 0.09, ink, 0.25],
    [0, 0.22, 0, 0.13, 0.12, 0.13, ink, 0.3],
    [0, 0.34, 0, 0.05, 0.06, 0.05, lit, 0.4],
    [0.03, 0.26, 0.05, 0.03, 0.08, 0.04, lit, 0.4],
  ],
  [
    ...base(ink, 0.18),
    [0, 0.09, 0, 0.13, 0.13, 0.13, ink, 0.25],
    [0, 0.21, 0, 0.17, 0.05, 0.17, ink, 0.3],
    ...[-1, 1].flatMap((a) =>
      [-1, 1].map((b): Bit => [
        a * 0.06,
        0.26,
        b * 0.06,
        0.05,
        0.05,
        0.05,
        ink,
        0.3,
      ]),
    ),
  ],
  [
    ...base(ink, 0.18),
    [0, 0.09, 0, 0.1, 0.2, 0.1, ink, 0.25],
    [0, 0.28, 0, 0.16, 0.05, 0.16, lit, 0.4],
    ...[-1, 1].flatMap((a) =>
      [-1, 1].map((b): Bit => [
        a * 0.055,
        0.33,
        b * 0.055,
        0.04,
        0.06,
        0.04,
        ink,
        0.3,
      ]),
    ),
    [0, 0.33, 0, 0.05, 0.09, 0.05, lit, 0.5],
  ],
  [
    ...base(ink, 0.19),
    [0, 0.09, 0, 0.11, 0.23, 0.11, ink, 0.25],
    [0, 0.31, 0, 0.17, 0.05, 0.17, lit, 0.4],
    [0, 0.36, 0, 0.11, 0.06, 0.11, ink, 0.3],
    [0, 0.42, 0, 0.035, 0.13, 0.035, lit, 0.5],
    [0, 0.47, 0, 0.1, 0.035, 0.035, lit, 0.5],
  ],
]
const disc = (ink: number, lit: number, king = false): Bit[] => [
  [0, 0, 0, 0.2, 0.06, 0.13, ink, 0.25],
  [0, 0, 0, 0.13, 0.061, 0.2, ink, 0.25],
  [0, 0.06, 0, 0.1, 0.012, 0.1, lit, 0.35],
  ...(king
    ? ([
        [0, 0.07, 0, 0.2, 0.06, 0.13, ink, 0.25],
        [0, 0.07, 0, 0.13, 0.061, 0.2, ink, 0.25],
        [0, 0.13, 0, 0.12, 0.04, 0.12, 0xffd04a, 0.7],
        ...[-1, 1].map((a): Bit => [
          a * 0.045,
          0.17,
          0,
          0.03,
          0.04,
          0.12,
          0xffd04a,
          0.7,
        ]),
      ] as Bit[])
    : []),
]
const checker = (cream: number, dark: number, rim: number): Bit[] => [
  [0, -0.07, 0, S * 8 + 0.2, 0.06, S * 8 + 0.2, rim],
  ...Array.from({ length: 64 }, (_, i): Bit => [
    ((i & 7) - 3.5) * S,
    -0.02,
    ((i >> 3) - 3.5) * S,
    S,
    0.022,
    S,
    ((i & 7) + (i >> 3)) % 2 ? cream : dark,
    0.2,
  ]),
]
const C = 0.24
// Stood on end, with a slot over every column. The front is see-through.
const rack: Bit[] = [
  [0, -0.02, 0, C * 7 + 0.4, 0.05, 0.6, 0x26407c],
  ...Array.from({ length: 8 }, (_, i): Bit => [
    (i - 3.5) * C,
    0,
    0,
    0.05,
    C * 6 + 0.12,
    0.13,
    0x4a8ae0,
    0.25,
  ]),
  ...Array.from({ length: 7 }, (_, i): Bit => [
    0,
    i * C + 0.02,
    0,
    C * 7,
    0.045,
    0.13,
    0x4a8ae0,
    0.25,
  ]),
]
type Table<T> = {
  rules: Rules<T>
  // The squares, unless it has something else to play on.
  board?: Bit[]
  // What to draw for a number on the board.
  piece: Record<string, Bit[]>
  where(i: number): [number, number, number]
  // How many moves ahead, and how sloppy, by how many times he has lost.
  mind(level: number): [number, number]
  // Said out loud after a move.
  call(s: T, m: Move): string
  lines: { won: string; good: string; lost: string }
  columns?: boolean
}
const flat = (i: number): [number, number, number] => [
  // Seen from the near side, with a1 on the left.
  -((i & 7) - 3.5) * S,
  0,
  ((i >> 3) - 3.5) * S,
]
const table =
  <T extends { b: Int8Array }>(d: Table<T>) =>
  (w: Field): Sport => {
    const { engine: e, hands: k } = w,
      kit = bag(e),
      f = frame(42)
    f.room = true
    kit.make(d.board ?? checker(...using("board").ink)).at(X, Y, Z)
    const marcus = opponent(kit, "board", edge(1)),
      sat = posed(0.8)
    let nod = 0
    const pool: Record<string, Prop[]> = {},
      used: Record<string, number> = {},
      glow = kit.keep(dust(e, 90, 170)),
      put = (
        kind: string,
        x: number,
        y: number,
        z: number,
        yaw = 0,
        size = 1,
      ) => {
        const list = (pool[kind] ??= []),
          n = used[kind] ?? 0
        used[kind] = n + 1
        if (!list[n]) list.push(kit.make(d.piece[kind]))
        list[n].at(x, y, z, yaw, 0, 0, size)
      }
    let s = d.rules.start(),
      list = d.rules.moves(s),
      at = d.columns ? 3 : 12,
      from = -1,
      held = 0,
      wait = 0,
      last: Move | null = null,
      before: T | null = null,
      slide = 1,
      wins = 0,
      draws = 0,
      games = 0,
      score = 0,
      turns = 0,
      end = 0,
      out = 0,
      told = false
    const again = () => {
      marcus.be((wins + edge(6)) / 7)
      s = d.rules.start()
      list = d.rules.moves(s)
      from = -1
      last = null
      before = null
      end = 0
      turns = 0
    }
    // About how many turns a good win takes.
    const par = d.columns ? 14 : 46
    const settle = (mine: boolean) => {
      const how = d.rules.over(s)
      list = d.rules.moves(s)
      if (how === null) {
        const word = d.call(s, last!)
        if (word) w.shout(word, !mine)
        return
      }
      end = 0.01
      games++
      if (how && mine) {
        beat(marcus.who)
        wins++
        saw(true, 4)
        const got = 100 + max(0, 60 - turns)
        score += got
        w.shout(`You win. +${got}`)
        w.sound("roar")
        cheer(glow, X, Y + 1, Z, 50)
      } else if (!how) {
        draws++
        score += 40
        w.shout("A draw. +40")
        w.sound("coin")
      } else {
        out = 0.01
        score += min(30, turns)
        w.shout(marcus.who.name + " wins", true)
        w.sound("gasp")
      }
    }
    const go = (m: Move, mine: boolean) => {
      before = s
      last = m
      slide = 0
      s = d.rules.play(s, m)
      if (mine) turns++
      w.sound(m.take?.length ? "thud" : "tick")
      settle(mine)
    }
    const targets = () => (from < 0 ? [] : list.filter((m) => m.from === from))
    return {
      frame(dt, time) {
        const mine = d.rules.turn(s) > 0,
          on = !end && !out && mine && slide >= 1
        slide = min(1, slide + dt * 3.4)
        held = max(0, held - dt)
        if (end) end += dt
        if (end > 2.8 && !out) {
          if (w.endless) again()
          else out = 0.8
        }
        if (out) {
          out += dt
          if (out > 1.6 && !told) {
            told = true
            w.done({
              // Quick wins are big ones, and a long loss was a close one.
              score: w.endless
                ? score
                : draws
                  ? 40
                  : matched(!!wins, wins ? 1.25 - turns / par : turns / par),
              text: wins > 2 ? d.lines.won : wins ? d.lines.good : d.lines.lost,
              rows: [
                ["Won", String(wins)],
                ["Drawn", String(draws)],
                w.endless ? ["Games", String(games)] : ["Turns", String(turns)],
              ],
            })
          }
        }
        const sx = abs(k.x) > 0.5 ? Math.sign(k.x) : 0,
          sy = abs(k.y) > 0.5 ? Math.sign(k.y) : 0
        if (!sx && !sy) held = 0
        else if (on && held <= 0) {
          held = 0.19
          if (d.columns) at = max(0, min(6, at + sx))
          else {
            const x = max(0, min(7, (at & 7) + sx)),
              y = max(0, min(7, (at >> 3) + sy))
            at = y * 8 + x
          }
          w.sound("tick")
        }
        if (on && k.hits) {
          if (d.columns) {
            const m = list.find((v) => v.from === at)
            if (m) go(m, true)
            else w.shout("That one’s full", true)
          } else {
            const m = targets().find((v) => v.to === at)
            if (m) {
              from = -1
              go(m, true)
            } else if (list.some((v) => v.from === at)) {
              from = at
              w.sound("grab")
            } else {
              const own = s.b[at] > 0
              if (own)
                w.shout(
                  list.some((v) => v.take?.length) &&
                    d.rules === (checkers as unknown)
                    ? "You have to jump"
                    : "That one can’t move",
                  true,
                )
              from = -1
            }
          }
          wait = any(0.5, 1)
        }
        if (on && k.hits2) from = -1
        if (!mine && !end && !out && slide >= 1) {
          wait -= dt
          if (wait <= 0)
            go(
              think(
                d.rules,
                s,
                ...d.mind(wins + Math.floor(edge(6))),
                8000 + edge(16000),
              ),
              false,
            )
        }
        // ---------------------------------------------------------- drawing
        for (const n in used) used[n] = 0
        const moving = last && slide < 1 ? last : null,
          show = moving && before ? before.b : s.b
        show.forEach((p, i) => {
          if (!p) return
          const [u, h, v] = d.where(i)
          if (moving && i === moving.from && !d.columns) {
            // Along its way, a hop for every jump.
            const stops = [
                moving.from,
                ...(moving.via?.length ? moving.via : [moving.to]),
              ],
              q = slide * (stops.length - 1),
              n = min(stops.length - 2, floor(q)),
              a = d.where(stops[n]),
              b = d.where(stops[n + 1]),
              c = q - n
            put(
              String(p),
              X + mix(a[0], b[0], c),
              Y + sin(c * PI) * 0.22,
              Z + mix(a[2], b[2], c),
              p > 0 ? 0 : PI,
            )
            return
          }
          const gone = moving?.take?.includes(i)
            ? max(0, 1 - max(0, slide - 0.4) * 2.4)
            : 1
          if (gone > 0.02)
            put(
              String(p),
              X + u,
              Y + h + (i === from ? 0.1 + sin(time * 6) * 0.02 : 0),
              Z + v,
              p > 0 ? 0 : PI,
              gone,
            )
        })
        if (moving && d.columns) {
          const [u, h, v] = d.where(moving.to),
            top = C * 6.6
          put(
            String(s.b[moving.to]),
            X + u,
            Y + mix(top, h, slide * slide),
            Z + v,
          )
        }
        for (const n in pool)
          for (let i = used[n] ?? 0; i < pool[n].length; i++)
            pool[n][i].at(X, -900, Z)
        glow.draw(dt, Y, (dot) => {
          const ring = (i: number, ink: number, y = 0.03) => {
            const [u, , v] = d.where(i)
            for (let j = 0; j < 12; j++) {
              const t = j / 12,
                side = floor(t * 4),
                r = (t * 4 - side - 0.5) * S,
                h = S / 2 - 0.015
              dot(
                X + u + [r, h, -r, -h][side],
                Y + y,
                Z + v + [-h, r, h, -r][side],
                0.035,
                ink,
                1,
              )
            }
          }
          if (d.columns) {
            if (on)
              put("1", X - (at - 3) * C, Y + C * 6.5 + sin(time * 5) * 0.03, Z)
            const line = end ? fourLine(s as unknown as Four) : undefined
            line?.forEach((i) => {
              const [u, h] = d.where(i)
              dot(
                X + u,
                Y + h + C * 0.45,
                Z - 0.1,
                0.09 + sin(time * 8) * 0.02,
                0xffffff,
                1,
              )
            })
            return
          }
          if (last)
            [last.from, last.to].forEach((i) => ring(i, 0x7addd6, 0.012))
          if (on) {
            targets().forEach((m) => {
              const [u, , v] = d.where(m.to)
              dot(
                X + u,
                Y + (s.b[m.to] ? 0.4 : 0.05),
                Z + v,
                0.07,
                m.take?.length ? 0xff5a4a : 0x4fce72,
                1,
              )
            })
            ring(at, 0xffd04a)
          }
        })
        // Across the table, leaning in when it's his go.
        nod += ((mine ? 0 : 1) - nod) * (1 - exp(-dt * 4))
        const pose = stance({ beat: 0, pace: 0, seat: 1 }, time)
        sat.x = X + 0.1
        sat.y = Y0 - 0.1
        sat.z = Z + 1.95
        sat.yaw = PI
        sat.floor = Y0
        sat.pitch = 0.05 + nod * 0.16
        sat.swing = pose.swing!
        sat.side = pose.side!
        sat.swing[2] = 0.7 + nod * 0.5
        sat.swing[3] = 0.7
        if (out && out < 3) sat.swing[2] = sat.swing[3] = 2.9
        marcus.pose(sat)
        const tall = k.aspect < 1
        if (d.columns)
          aim(
            f,
            X,
            Y + 1.6,
            Z - (tall ? 5.7 : 3.3),
            X,
            Y + 0.72,
            Z,
            1 - exp(-dt * 8),
          )
        else
          aim(
            f,
            X,
            Y + (tall ? 5.1 : 2.3),
            Z - (tall ? 3.4 : 2.1),
            X,
            Y - (tall ? 0.6 : 0.1),
            Z - (tall ? 0.1 : 0.08),
            1 - exp(-dt * 8),
          )
        f.big = `${wins}–${games - wins - draws}`
        f.small =
          end || out
            ? marcus.who.name
            : mine
              ? "Your move"
              : marcus.who.name + " is thinking"
        f.bar = -1
        f.main = on
          ? d.columns
            ? "Drop"
            : from < 0
              ? "Pick up"
              : "Put down"
          : ""
        f.second = on && from >= 0 ? "Put back" : ""
        return f
      },
      drop: () => kit.drop(),
    }
  }
const pieces = (a: Bit[][], b: Bit[][]) => {
  const all: Record<string, Bit[]> = {}
  for (let i = 1; i < a.length; i++) {
    all[i] = a[i]
    all[-i] = b[i]
  }
  return all
}
export const chessTable = table<Chess>({
  rules: chess,
  piece: pieces(men(ivory, 0xe0a848), men(plum, 0xff9ac0)),
  where: flat,
  mind: (n) => [
    min(4, 1 + floor((n + 1) / 2)),
    [0.9, 0.35, 0.15][n] ?? (n > 5 ? 0 : 0.04),
  ],
  call: (s, m) => (inCheck(s) ? "Check" : m.as ? "A new queen" : ""),
  lines: {
    won: "Marcus has asked for the board to be put away for a while.",
    good: "He’d like it known that he was also watching the game.",
    lost: "He says you had a good opening. He says that to everyone.",
  },
})
export const checkerTable = table<Checkers>({
  rules: checkers,
  piece: pieces(
    [[], disc(red, 0xff9a8a), disc(red, 0xff9a8a, true)],
    [[], disc(coal, 0x6a5a98), disc(coal, 0x6a5a98, true)],
  ),
  where: flat,
  mind: (n) => [min(9, 2 + n), [0.8, 0.4, 0.2][n] ?? 0],
  call: (_, m) =>
    (m.take?.length ?? 0) > 1
      ? `${["", "", "Double", "Triple"][min(3, m.take!.length)]} jump`
      : "",
  lines: {
    won: "Nobody in the house will play you now.",
    good: "King me, he said. You did not.",
    lost: "He’s been playing his grandmother since he was four. She’s worse.",
  },
})
export const fourTable = table<Four>({
  rules: four,
  board: rack,
  piece: {
    "1": [
      [0, 0.03, 0, 0.19, 0.12, 0.05, red, 0.5],
      [0, 0, 0, 0.12, 0.18, 0.05, red, 0.5],
    ],
    "-1": [
      [0, 0.03, 0, 0.19, 0.12, 0.05, 0xffd04a, 0.5],
      [0, 0, 0, 0.12, 0.18, 0.05, 0xffd04a, 0.5],
    ],
  },
  where: (i) => [-((i % 7) - 3) * C, floor(i / 7) * C + 0.05, 0],
  mind: (n) => [min(9, 2 + n), [0.5, 0.25, 0.1][n] ?? 0],
  call: () => "",
  columns: true,
  lines: {
    won: "He checked the rack for a trick. There isn’t one.",
    good: "He never looks at the diagonals. Now he will.",
    lost: "It’s always the diagonal.",
  },
})
