// What the video board at Camp Randall says. The Badgers are down four with four
// seconds left, right up until the catch.
import { glyphs, letterW } from "./glyphs"
export type Tile = [
  // Left and bottom edges and the size, as somebody in the stands sees it, in
  // metres from the middle of the bottom of the board.
  x: number,
  y: number,
  w: number,
  h: number,
  rgb: number,
  // Which sheet it is painted on, back to front.
  sheet: number,
]
const RED = 0x9c1c30,
  DEEP = 0x4e0f1e,
  INK = 0x16060c,
  CREAM = 0xfff0dc,
  AMBER = 0xffc531
// Heights are stretched by the city's lift, so a dot is drawn flatter.
const FLAT = 0.77

export function scoreboard(won: boolean, upright: boolean) {
  const out: Tile[] = []
  const text = (
    say: string,
    // The middle of the word, and its bottom edge.
    mid: number,
    low: number,
    px: number,
    rgb: number,
  ) => {
    const wide = (c: string) => (c === ":" || c === "-" ? 2 : 4)
    let x = mid - (say.split("").reduce((n, c) => n + wide(c), 0) * px - px) / 2
    const dot = (i: number, j: number) =>
      out.push([x + i * px, low + (5 - j) * px * FLAT, px, px * FLAT, rgb, 2])
    for (const c of say.split("")) {
      if (c === ":") [1.5, 3.5].forEach((j) => dot(0, j))
      else if (c === "-") dot(0, 2.5)
      else
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 3; i++)
            if ((parseInt(glyphs[c][j], 8) >> (2 - i)) & 1) dot(i, j)
      x += wide(c) * px
    }
  }
  const crest = (mid: number, low: number, px: number, rgb: number) =>
    letterW.forEach((row, j) =>
      row.split("").forEach((c, i) => {
        if (c === "1")
          out.push([
            mid + (i - row.length / 2) * px,
            low + (letterW.length - 1 - j) * px * FLAT,
            px,
            px * FLAT,
            rgb,
            2,
          ])
      }),
    )
  const score = won ? "26" : "20",
    clock = won ? "0:00" : "0:04",
    [back, ink] = won ? [CREAM, RED] : [RED, CREAM]
  if (upright) {
    // A tall page covers the middle, so this is what shows from across the field.
    out.push([-15.3, 0, 30.6, 11.2, DEEP, 0])
    for (const x of [-15.3, 5.6]) out.push([x, 0, 9.7, 11.2, back, 1])
    crest(0, 6, 0.62, CREAM)
    text(score, 0, 0.7, 0.72, AMBER)
    crest(-10.45, 3.2, 0.56, ink)
    crest(10.45, 3.2, 0.56, ink)
    return out
  }
  out.push(
    [-15.3, 0, 30.6, 11.2, INK, 0],
    [-15, 0.3, 10.6, 10.6, back, 1],
    [4.4, 0.3, 10.6, 10.6, DEEP, 1],
    [-3.7, 4.9, 7.4, 5, 0x2a0a14, 1],
  )
  crest(-9.7, 7.9, 0.42, ink)
  text(score, -9.7, 2.3, 1.06, won ? RED : AMBER)
  text("VIS", 9.7, 8, 0.48, CREAM)
  text("24", 9.7, 2.3, 1.06, CREAM)
  text(clock, 0, 5.8, 0.44, won ? 0xff6d62 : AMBER)
  text("4TH", 0, 1.6, 0.4, CREAM)
  return out
}
