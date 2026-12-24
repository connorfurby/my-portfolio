import fs from "node:fs"
// The ground as it is drawn: the big sheet under the town, and every paving
// stone, deck and lawn laid on top of it. Deliberately not the code the site
// uses, so one can check the other.
const { floor, min, max } = Math
const read = (f: string) => {
  const b = fs.readFileSync(f)
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4)
}
export function truth(dir: string) {
  const faces = read(dir + "/faces.f32"),
    mesh = read(dir + "/mesh.f32"),
    { cols } = JSON.parse(fs.readFileSync(dir + "/mesh.json", "utf8")),
    cells = new Map<number, number[]>(),
    x0 = mesh[0],
    z0 = mesh[2],
    step = mesh[3] - mesh[0],
    CELL = 6,
    id = (i: number, j: number) => i * 8192 + j
  for (let k = 0; k < faces.length; k += 10) {
    const [ax, , az, bx, , bz, cx, , cz] = Array.from(faces.subarray(k, k + 9))
    for (
      let i = floor((min(ax, bx, cx) + 4000) / CELL);
      i <= floor((max(ax, bx, cx) + 4000) / CELL);
      i++
    )
      for (
        let j = floor((min(az, bz, cz) + 4000) / CELL);
        j <= floor((max(az, bz, cz) + 4000) / CELL);
        j++
      ) {
        const l = cells.get(id(i, j))
        if (l) l.push(k)
        else cells.set(id(i, j), [k])
      }
  }
  // Squares with a street cut into them are drawn in twenty-five pieces.
  const small = fs.readFileSync(dir + "/finer.i32"),
    finer = new Int32Array(small.buffer, small.byteOffset, small.length / 4),
    fine = read(dir + "/fine.f32")
  const sheet = (x: number, z: number) => {
    const u = (x - x0) / step,
      v = (z - z0) / step,
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      y = (p: number, q: number) => mesh[((j + q) * cols + i + p) * 3 + 1],
      piece = finer[j * (cols - 1) + i]
    if (piece >= 0) {
      const s = min(4, floor(a * 5)),
        t = min(4, floor(b * 5)),
        c = a * 5 - s,
        d = b * 5 - t,
        g = (p: number, q: number) => fine[piece * 36 + (t + q) * 6 + s + p]
      return c + d < 1
        ? g(0, 0) + (g(1, 0) - g(0, 0)) * c + (g(0, 1) - g(0, 0)) * d
        : g(1, 1) +
            (g(0, 1) - g(1, 1)) * (1 - c) +
            (g(1, 0) - g(1, 1)) * (1 - d)
    }
    // Cut from the far corner to the near one, the way it is drawn.
    return a + b < 1
      ? y(0, 0) + (y(1, 0) - y(0, 0)) * a + (y(0, 1) - y(0, 0)) * b
      : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - a) + (y(1, 0) - y(1, 1)) * (1 - b)
  }
  // The highest thing at a spot that is no higher than this.
  const top = (x: number, z: number, most: number, paving = false) => {
    let best = sheet(x, z)
    for (const k of cells.get(
      id(floor((x + 4000) / CELL), floor((z + 4000) / CELL)),
    ) ?? []) {
      if (paving && faces[k + 9] !== 3) continue
      const ax = faces[k],
        az = faces[k + 2],
        ux = faces[k + 3] - ax,
        uz = faces[k + 5] - az,
        vx = faces[k + 6] - ax,
        vz = faces[k + 8] - az,
        d = ux * vz - vx * uz
      if (Math.abs(d) < 0.02) continue
      const p = ((x - ax) * vz - vx * (z - az)) / d,
        q = (ux * (z - az) - (x - ax) * uz) / d
      if (p < 0 || q < 0 || p + q > 1) continue
      const y =
        faces[k + 1] +
        (faces[k + 4] - faces[k + 1]) * p +
        (faces[k + 7] - faces[k + 1]) * q
      if (y > best && y <= most) best = y
    }
    return best
  }
  return { sheet, top }
}
