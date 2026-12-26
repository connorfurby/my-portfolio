import type { Bit } from "./engine"
import type { P2, Field } from "./play"
import type { Ground } from "./walk"

// Rooms for one game only, drawn out in letters and stood up a long way from town.
// `#` is a wall. Anything else is floor, and `find` says where each letter was.
//
//     const d = den(w, ["#####", "#a.b#", "#####"], { cell: 2.6, high: 2.4, ... })
export type Look = {
  cell: number
  high: number
  // Two shades of floor, the wall's face and the top of it.
  floor: [number, number]
  wall: number
  cap: number
  // What's all round it.
  dark?: number
  // Low walls, counters and other things that only stop feet: letter, height, ink.
  low?: Record<string, [high: number, ink: number]>
}
// Up off the lake, which goes on for ever.
const X = 9200,
  Y = 6,
  Z = 400
export function den(w: Field, plan: string[], o: Look) {
  const { cell: c, high } = o,
    rows = plan.length,
    cols = Math.max(...plan.map((r) => r.length)),
    x0 = X - (cols * c) / 2,
    z0 = Z - (rows * c) / 2,
    at = (i: number, j: number): P2 => [x0 + (i + 0.5) * c, z0 + (j + 0.5) * c],
    tile = (x: number, z: number) =>
      plan[Math.floor((z - z0) / c)]?.[Math.floor((x - x0) / c)] ?? "#",
    shut = (ch: string) => ch === "#" || ch === " " || !!o.low?.[ch],
    bits: Bit[] = [[0, -1.4, 0, 300, 0.4, 300, o.dark ?? o.cap]],
    // Walls run together, so a long one is one box.
    run = (
      j: number,
      is: (ch: string) => boolean,
      put: (i: number, n: number) => void,
    ) => {
      for (let i = 0; i < cols; i++) {
        if (!is(plan[j][i] ?? " ")) continue
        let n = 1
        while (i + n < cols && is(plan[j][i + n] ?? " ")) n++
        put(i, n)
        i += n
      }
    }
  for (let j = 0; j < rows; j++) {
    run(
      j,
      (ch) => ch === "#",
      (i, n) => {
        const [x, z] = at(i + (n - 1) / 2, j)
        bits.push([x - X, 0, z - Z, n * c, high, c, o.wall, 0.12])
        bits.push([x - X, high, z - Z, n * c, 0.08, c, o.cap, 0.2])
      },
    )
    run(
      j,
      (ch) => ch !== " ",
      (i, n) => {
        const [x, z] = at(i + (n - 1) / 2, j)
        bits.push([x - X, -0.3, z - Z, n * c, 0.3, c, o.floor[j % 2], 0.1])
      },
    )
    for (const [ch, [h, ink]] of Object.entries(o.low ?? {}))
      run(
        j,
        (q) => q === ch,
        (i, n) => {
          const [x, z] = at(i + (n - 1) / 2, j)
          bits.push([x - X, 0, z - Z, n * c, h, c * 0.96, ink, 0.15])
        },
      )
  }
  const body = w.engine.make(bits)
  body.at(X, Y, Z)
  const floor = (x: number, z: number) => (shut(tile(x, z)) ? null : Y),
    ground: Ground = { floor, low: floor, over: floor } as Ground
  return {
    ground,
    tile,
    at,
    y: Y,
    middle: [X, Z] as P2,
    cell: c,
    // Every place a letter was.
    find(ch: string): P2[] {
      const out: P2[] = []
      plan.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) if (r[i] === ch) out.push(at(i, j))
      })
      return out
    },
    // Which way to go, tile by tile, to get from one spot to another. For anybody
    // in there who has to walk somewhere without being told how.
    way(from: P2, to: P2): P2[] {
      const key = (x: number, z: number) =>
          Math.floor((z - z0) / c) * cols + Math.floor((x - x0) / c),
        a = key(...from),
        b = key(...to),
        was = new Map<number, number>([[a, -1]]),
        line = [a]
      for (let q = 0; q < line.length && !was.has(b); q++)
        for (const s of [1, -1, cols, -cols]) {
          const n = line[q] + s
          if (was.has(n) || shut(plan[Math.floor(n / cols)]?.[n % cols] ?? "#"))
            continue
          was.set(n, line[q])
          line.push(n)
        }
      const out: P2[] = []
      for (let v = b; v >= 0 && was.has(v); v = was.get(v)!)
        out.unshift(at(v % cols, Math.floor(v / cols)))
      return out
    },
    drop: () => body.drop(),
  }
}
export type Den = ReturnType<typeof den>
