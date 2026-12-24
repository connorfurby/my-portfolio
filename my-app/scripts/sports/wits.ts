// Counts every position a few moves deep and checks it against the known totals.
import {
  chess,
  checkers,
  four,
  think,
  type Rules,
  type Chess,
} from "../../components/madison/wits"
const count = <S>(r: Rules<S>, s: S, d: number): number =>
  d === 0
    ? 1
    : r.moves(s).reduce((n, m) => n + count(r, r.play(s, m), d - 1), 0)
const is = (name: string, got: number, want: number) =>
  console.log(got === want ? "ok " : "BAD", name, got, want)
;[20, 400, 8902, 197281].forEach((n, i) =>
  is("chess " + (i + 1), count(chess, chess.start(), i + 1), n),
)
// A position chosen by other people for having every awkward move in it.
const kiwi = (): Chess => {
  const b = new Int8Array(64),
    rows = "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R".split("/")
  rows.forEach((row, j) => {
    let x = 0
    Array.from(row).forEach((c) => {
      if (/\d/.test(c)) return void (x += Number(c))
      const p = " pnbrqk".indexOf(c.toLowerCase())
      b[(7 - j) * 8 + x++] = c === c.toLowerCase() ? -p : p
    })
  })
  return { b, t: 1, c: 15, e: -1, quiet: 0 }
}
;[48, 2039, 97862].forEach((n, i) =>
  is("awkward " + (i + 1), count(chess, kiwi(), i + 1), n),
)
;[7, 49, 302, 1469, 7361, 36768].forEach((n, i) =>
  is("checkers " + (i + 1), count(checkers, checkers.start(), i + 1), n),
)
;[7, 49, 343, 2401, 16807, 117649].forEach((n, i) =>
  is("four " + (i + 1), count(four, four.start(), i + 1), n),
)
const match = <S>(name: string, r: Rules<S>, a: number, b: number) => {
  let s = r.start(),
    n = 0,
    slow = 0
  while (r.over(s) === null && n++ < 220) {
    const t = Date.now(),
      m = think(r, s, r.turn(s) > 0 ? a : b, r.turn(s) > 0 ? 0 : 0.3)
    slow = Math.max(slow, Date.now() - t)
    s = r.play(s, m)
  }
  console.log(
    name,
    "moves",
    n,
    "ends",
    r.over(s),
    "won by",
    -r.turn(s),
    "slowest",
    slow,
    "ms",
  )
}
match("chess", chess, 3, 1)
match("chess", chess, 2, 2)
match("checkers", checkers, 6, 2)
match("four", four, 6, 2)
