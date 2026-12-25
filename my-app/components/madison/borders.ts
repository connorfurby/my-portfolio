import {
  districts,
  H,
  kindOf,
  scores,
  seen,
  SIZE,
  W,
  X0,
  Z0,
} from "./districts"

// The parts of town drawn over the map: a veil on whatever hasn't been walked
// yet, a line round each, and how far along it is.
export function veil(c: CanvasRenderingContext2D) {
  c.fillStyle = "#140f2e88"
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const cell = j * W + i
      if (!kindOf(cell) || seen(cell)) continue
      // Runs of them in one go.
      let n = 1
      while (i + n < W && kindOf(cell + n) && !seen(cell + n)) n++
      c.fillRect(X0 + i * SIZE, Z0 + j * SIZE, n * SIZE + 0.4, SIZE + 0.4)
      i += n
    }
}
let was: ReturnType<typeof scores> | null = null,
  at = 0
export function borders(
  c: CanvasRenderingContext2D,
  k: number,
  X: (x: number) => number,
  Y: (z: number) => number,
  face: string,
) {
  if (!was || performance.now() - at > 5000) {
    was = scores()
    at = performance.now()
  }
  c.lineJoin = "round"
  for (const d of districts) {
    if (d.lake) continue
    for (const [w, ink] of [
      [6, "#14102c"],
      [3, d.ink],
    ] as const) {
      c.lineWidth = w
      c.strokeStyle = ink
      c.beginPath()
      d.edge.forEach(([x, z], i) =>
        i ? c.lineTo(X(x), Y(z)) : c.moveTo(X(x), Y(z)),
      )
      c.closePath()
      c.stroke()
    }
  }
  c.textAlign = "center"
  c.textBaseline = "middle"
  const small = k < 0.32
  for (const s of was.list) {
    const x = X(s.d.at[0]),
      y = Y(s.d.at[1])
    c.lineWidth = 6
    c.strokeStyle = "#14102c"
    if (!small) {
      c.font = "19px " + face
      c.strokeText(s.d.name, x, y - 13)
      c.fillStyle = s.d.ink
      c.fillText(s.d.name, x, y - 13)
    }
    c.font = (small ? "15px " : "22px ") + face
    c.strokeText(s.all + "%", x, y + (small ? 0 : 10))
    c.fillStyle = small ? s.d.ink : "#fff4e0"
    c.fillText(s.all + "%", x, y + (small ? 0 : 10))
  }
  c.textAlign = "left"
}
