// The thinking behind the games on the coffee table: chess, checkers and four in
// a row. No pictures in here, so scripts/sports/wits.ts can check every rule.
export type Move = {
  from: number
  to: number
  take?: number[]
  as?: number
  via?: number[]
}
export type Rules<S> = {
  start(): S
  // Every legal move for whoever's turn it is.
  moves(s: S): Move[]
  play(s: S, m: Move): S
  // 1 when whoever just moved has won, 0 for a draw, null to carry on.
  over(s: S): 1 | 0 | null
  // How good it looks for whoever's turn it is.
  worth(s: S): number
  turn(s: S): 1 | -1
}
// Looks ahead `deep` moves, and follows captures to the end if told how to spot
// them. `slack` is how much worse a move may be and still get played.
export function think<S>(
  r: Rules<S>,
  s: S,
  deep: number,
  slack = 0,
  most = 60000,
): Move {
  let left = most
  const heat = (m: Move) => (m.take?.length ?? 0) * 10 + (m.as ? 5 : 0),
    look = (q: S, d: number, a: number, b: number): number => {
      left--
      const end = r.over(q)
      if (end !== null) return end ? -10000 - d : 0
      const calm = r.worth(q)
      if (d <= -4 || left <= 0) return calm
      let list = r.moves(q)
      if (d <= 0) {
        // Only what's being taken, once the looking ahead is done.
        if (calm >= b) return calm
        a = Math.max(a, calm)
        list = list.filter((m) => m.take?.length)
        if (!list.length) return calm
      }
      list.sort((x, y) => heat(y) - heat(x))
      let best = d <= 0 ? calm : -1e9
      for (const m of list) {
        best = Math.max(best, -look(r.play(q, m), d - 1, -b, -a))
        a = Math.max(a, best)
        if (a >= b) break
      }
      return best
    },
    all = r
      .moves(s)
      .map((m) => ({
        m,
        v: -look(r.play(s, m), deep - 1, -1e9, 1e9) + Math.random() * 0.02,
      })),
    top = Math.max(...all.map((v) => v.v)),
    fine = all.filter((v) => v.v >= top - slack)
  return fine[Math.floor(Math.random() * fine.length)].m
}
// --------------------------------------------------------------------- chess
// Squares count from white's near left: a1 is 0, h8 is 63. Pieces are 1 to 6 for
// pawn, knight, bishop, rook, queen, king; black's are negative.
export type Chess = {
  b: Int8Array
  t: 1 | -1
  // Who may still castle: white short, white long, black short, black long.
  c: number
  // The square behind a pawn that has just gone two.
  e: number
  // Moves since anything was taken or a pawn went.
  quiet: number
}
const back = [4, 2, 3, 5, 6, 3, 2, 4],
  hops = [
    [1, 2],
    [2, 1],
    [2, -1],
    [1, -2],
    [-1, -2],
    [-2, -1],
    [-2, 1],
    [-1, 2],
  ],
  straight = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  slant = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  values = [0, 1, 3.1, 3.3, 5, 9.2, 0]
const hit = (b: Int8Array, at: number, by: number) => {
  const x = at & 7,
    y = at >> 3,
    on = (u: number, v: number) =>
      u < 0 || v < 0 || u > 7 || v > 7 ? 0 : b[v * 8 + u]
  for (const d of [-1, 1]) if (on(x + d, y - by) === by) return true
  for (const [u, v] of hops) if (on(x + u, y + v) === by * 2) return true
  for (let k = 0; k < 8; k++) {
    const [u, v] = k < 4 ? straight[k] : slant[k - 4]
    for (let n = 1; n < 8; n++) {
      const p = on(x + u * n, y + v * n) * by
      if (n === 1 && p === 6) return true
      if (p === 5 || p === (k < 4 ? 4 : 3)) return true
      if (p || x + u * n < 0 || x + u * n > 7 || y + v * n < 0 || y + v * n > 7)
        break
    }
  }
  return false
}
const kingAt = (b: Int8Array, t: number) => b.indexOf(6 * t)
export const inCheck = (s: Chess) => hit(s.b, kingAt(s.b, s.t), -s.t)
const step = (s: Chess, m: Move): Chess => {
  const b = s.b.slice(),
    p = b[m.from],
    k = Math.abs(p)
  let c = s.c
  const e = k === 1 && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1
  b[m.from] = 0
  m.take?.forEach((v) => (b[v] = 0))
  b[m.to] = m.as ? m.as * s.t : p
  if (k === 6) {
    c &= s.t > 0 ? 12 : 3
    // The rook comes round the other side.
    if (m.to - m.from === 2) [b[m.to - 1], b[m.to + 1]] = [b[m.to + 1], 0]
    if (m.to - m.from === -2) [b[m.to + 1], b[m.to - 2]] = [b[m.to - 2], 0]
  }
  for (const [q, bit] of [
    [7, 1],
    [0, 2],
    [63, 4],
    [56, 8],
  ])
    if (m.from === q || m.to === q) c &= ~bit
  return {
    b,
    t: -s.t as 1 | -1,
    c,
    e,
    quiet: k === 1 || m.take?.length ? 0 : s.quiet + 1,
  }
}
const chessMoves = (s: Chess): Move[] => {
  const { b, t } = s,
    out: Move[] = []
  for (let i = 0; i < 64; i++) {
    const k = b[i] * t
    if (k <= 0) continue
    const x = i & 7,
      y = i >> 3,
      go = (u: number, v: number) => {
        if (u < 0 || v < 0 || u > 7 || v > 7) return false
        const to = v * 8 + u
        if (b[to] * t > 0) return false
        out.push(b[to] ? { from: i, to, take: [to] } : { from: i, to })
        return !b[to]
      }
    if (k === 1) {
      const last = t > 0 ? 6 : 1,
        put = (m: Move) =>
          y === last
            ? [5, 4, 3, 2].forEach((as) => out.push({ ...m, as }))
            : out.push(m)
      if (!b[i + 8 * t]) {
        put({ from: i, to: i + 8 * t })
        if (y === (t > 0 ? 1 : 6) && !b[i + 16 * t])
          out.push({ from: i, to: i + 16 * t })
      }
      for (const d of [-1, 1]) {
        if (x + d < 0 || x + d > 7) continue
        const to = i + 8 * t + d
        if (b[to] * t < 0) put({ from: i, to, take: [to] })
        else if (to === s.e) out.push({ from: i, to, take: [to - 8 * t] })
      }
    } else if (k === 2) hops.forEach(([u, v]) => go(x + u, y + v))
    else if (k === 6) {
      ;[...straight, ...slant].forEach(([u, v]) => go(x + u, y + v))
      const [short, long] = t > 0 ? [1, 2] : [4, 8]
      if (s.c & (short | long) && !hit(b, i, -t)) {
        if (s.c & short && !b[i + 1] && !b[i + 2] && !hit(b, i + 1, -t))
          out.push({ from: i, to: i + 2 })
        if (
          s.c & long &&
          !b[i - 1] &&
          !b[i - 2] &&
          !b[i - 3] &&
          !hit(b, i - 1, -t)
        )
          out.push({ from: i, to: i - 2 })
      }
    } else
      for (const [u, v] of k === 3
        ? slant
        : k === 4
          ? straight
          : [...straight, ...slant])
        for (let n = 1; go(x + u * n, y + v * n); n++);
  }
  return out.filter((m) => {
    const q = step(s, m)
    return !hit(q.b, kingAt(q.b, t), -t)
  })
}
export const chess: Rules<Chess> = {
  start: () => {
    const b = new Int8Array(64)
    back.forEach((p, i) => {
      b[i] = p
      b[56 + i] = -p
      b[8 + i] = 1
      b[48 + i] = -1
    })
    return { b, t: 1, c: 15, e: -1, quiet: 0 }
  },
  moves: chessMoves,
  play: step,
  over: (s) => {
    if (s.quiet >= 100) return 0
    // Bare kings, or as good as.
    let men = 0
    s.b.forEach(
      (p) =>
        (men +=
          Math.abs(p) === 6 || !p
            ? 0
            : /[23]/.test(String(Math.abs(p)))
              ? 1
              : 2),
    )
    if (men < 2) return 0
    if (chessMoves(s).length) return null
    return inCheck(s) ? 1 : 0
  },
  worth: (s) => {
    let v = 0
    s.b.forEach((p, i) => {
      if (!p) return
      const k = Math.abs(p),
        side = Math.sign(p),
        x = Math.abs((i & 7) - 3.5),
        y = i >> 3,
        up = side > 0 ? y : 7 - y,
        mid = 3.5 - (x + Math.abs(y - 3.5)) / 2
      v +=
        side *
        (values[k] +
          (k === 1
            ? up * 0.05 + (x < 1 ? 0.08 * Math.min(up, 3) : 0)
            : k === 6
              ? (up ? -0.25 : 0) + (x > 1.9 ? 0.2 : 0)
              : mid * (k < 4 ? 0.09 : 0.02) - (k < 4 && !up ? 0.15 : 0)))
    })
    return v * s.t
  },
  turn: (s) => s.t,
}
// ------------------------------------------------------------------ checkers
// The same board, dark squares only. Men are 1, kings 2, theirs negative. The
// near side moves up. A jump has to be taken, and taken to the end.
export type Checkers = { b: Int8Array; t: 1 | -1; quiet: number }
const checkerMoves = (s: Checkers): Move[] => {
  const { b, t } = s,
    walks: Move[] = [],
    jumps: Move[] = []
  for (let i = 0; i < 64; i++) {
    const p = b[i] * t
    if (p <= 0) continue
    const ways = p === 2 ? [1, -1] : [t]
    for (const v of ways)
      for (const u of [-1, 1]) {
        const x = (i & 7) + u,
          y = (i >> 3) + v
        if (x >= 0 && x < 8 && y >= 0 && y < 8 && !b[y * 8 + x])
          walks.push({ from: i, to: y * 8 + x })
      }
    const on = (at: number, took: number[], via: number[]) => {
      let more = false
      for (const v of ways)
        for (const u of [-1, 1]) {
          const x = (at & 7) + u * 2,
            y = (at >> 3) + v * 2
          if (x < 0 || x > 7 || y < 0 || y > 7) continue
          const over = at + v * 8 + u,
            to = y * 8 + x
          if (b[over] * t >= 0 || took.includes(over) || (b[to] && to !== i))
            continue
          more = true
          on(to, [...took, over], [...via, to])
        }
      if (!more && took.length) jumps.push({ from: i, to: at, take: took, via })
    }
    on(i, [], [])
  }
  return jumps.length ? jumps : walks
}
export const checkers: Rules<Checkers> = {
  start: () => {
    const b = new Int8Array(64)
    for (let i = 0; i < 64; i++)
      if (((i & 7) + (i >> 3)) % 2 === 0) b[i] = i < 24 ? 1 : i >= 40 ? -1 : 0
    return { b, t: 1, quiet: 0 }
  },
  moves: checkerMoves,
  play: (s, m) => {
    const b = s.b.slice(),
      p = b[m.from]
    b[m.from] = 0
    m.take?.forEach((v) => (b[v] = 0))
    // Crowned at the far end.
    b[m.to] = Math.abs(p) === 1 && m.to >> 3 === (s.t > 0 ? 7 : 0) ? s.t * 2 : p
    return {
      b,
      t: -s.t as 1 | -1,
      quiet: m.take?.length || Math.abs(p) === 1 ? 0 : s.quiet + 1,
    }
  },
  over: (s) => (s.quiet >= 60 ? 0 : checkerMoves(s).length ? null : 1),
  worth: (s) => {
    let v = 0
    s.b.forEach((p, i) => {
      if (!p) return
      const up = p > 0 ? i >> 3 : 7 - (i >> 3)
      v +=
        Math.sign(p) *
        (Math.abs(p) === 2
          ? 1.7 + (3.5 - Math.abs(3.5 - up)) * 0.03
          : 1 + up * 0.04 + (up ? 0 : 0.12))
    })
    return v * s.t
  },
  turn: (s) => s.t,
}
// ------------------------------------------------------------ four in a row
// Seven across and six up. A move is a column.
export type Four = { b: Int8Array; t: 1 | -1; last: number }
const lines: number[][] = []
for (let y = 0; y < 6; y++)
  for (let x = 0; x < 7; x++)
    for (const [u, v] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ])
      if (x + u * 3 < 7 && y + v * 3 < 6 && y + v * 3 >= 0)
        lines.push([0, 1, 2, 3].map((n) => (y + v * n) * 7 + x + u * n))
export const fourLine = (s: Four) =>
  lines.find((l) => s.b[l[0]] && l.every((i) => s.b[i] === s.b[l[0]]))
export const four: Rules<Four> = {
  start: () => ({ b: new Int8Array(42), t: 1, last: -1 }),
  moves: (s) => {
    const out: Move[] = []
    // The middle first, which is where the good ones are.
    for (const x of [3, 2, 4, 1, 5, 0, 6])
      for (let y = 0; y < 6; y++)
        if (!s.b[y * 7 + x]) {
          out.push({ from: x, to: y * 7 + x })
          break
        }
    return out
  },
  play: (s, m) => {
    const b = s.b.slice()
    b[m.to] = s.t
    return { b, t: -s.t as 1 | -1, last: m.to }
  },
  over: (s) => (fourLine(s) ? 1 : s.b.every(Boolean) ? 0 : null),
  worth: (s) => {
    let v = 0
    for (const l of lines) {
      let a = 0,
        b = 0
      for (const i of l) {
        if (s.b[i] > 0) a++
        else if (s.b[i] < 0) b++
      }
      if (a && !b) v += [0, 0.02, 0.12, 0.6][a]
      if (b && !a) v -= [0, 0.02, 0.12, 0.6][b]
    }
    return v * s.t
  },
  turn: (s) => s.t,
}
