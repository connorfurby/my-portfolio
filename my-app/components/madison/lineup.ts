// Where somebody stands to have their picture taken before a round, and where
// the camera goes: out in the open, with the landmark over their shoulder.
const { sin, cos, atan2, abs, PI } = Math
export type Posed = { at: [number, number]; eye: [number, number]; yaw: number }
export function posed(
  [cx, cz]: readonly [number, number],
  [sx, sz]: readonly [number, number],
  open: (x: number, z: number) => boolean,
  floor: (x: number, z: number) => number,
  // Used when there is nothing in particular to look at.
  spare = 0,
): Posed {
  const same = abs(sx - cx) + abs(sz - cz) < 1,
    base = same ? spare : atan2(cx - sx, cz - sz),
    home = floor(cx, cz)
  let best: Posed | null = null,
    most = -1
  for (let i = 0; i < 24; i++) {
    const a = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (PI / 12),
      ux = sin(a),
      uz = cos(a)
    let clear = 0
    for (let r = 4; r <= 14; r += 0.5) {
      const x = cx + ux * r,
        z = cz + uz * r
      if (!open(x, z) || abs(floor(x, z) - home) > 2.4) break
      clear = r
    }
    // Straight on is worth a good deal, and room for the camera is worth more.
    const worth = clear * 3 - i * 0.5
    if (worth > most) {
      most = worth
      const near = Math.max(4, clear - 8.5)
      best = {
        at: [cx + ux * near, cz + uz * near],
        eye: [cx + ux * (near + 7), cz + uz * (near + 7)],
        yaw: a,
      }
    }
  }
  return best!
}
// The choices cover the bottom of an upright phone and the right half of one on
// its side, so whoever it is stands in what is left.
export function framed(
  { at: [x, z], eye: [ex, ez] }: Posed,
  clock: number,
  y: number,
  floor: (x: number, z: number) => number,
) {
  const on = typeof window !== "undefined",
    up = on && innerWidth < innerHeight,
    side = on && !up && innerWidth <= 1000,
    far = up ? 1.12 : 1,
    a = sin(clock * 0.22) * 0.17,
    dx = (ex - x) * far,
    dz = (ez - z) * far,
    u = x + dx * cos(a) + dz * sin(a),
    v = z - dx * sin(a) + dz * cos(a),
    l = Math.hypot(x - u, z - v),
    // Looking past them, to the right, puts them on the left.
    over = side ? 2.9 : 0
  return {
    eye: [u, Math.max(y + 1.5, floor(u, v) + 1), v] as [number, number, number],
    look: [
      x - ((z - v) / l) * over,
      y + (up ? -0.35 : side ? 1.35 : 1.15),
      z + ((x - u) / l) * over,
    ] as [number, number, number],
    fov: up ? 56 : 48,
    room: false,
  }
}
