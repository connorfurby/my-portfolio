import type { Engine, Free } from "./engine"

// Where a point on the screen meets the ground, for the camera that drew it.
export function ground(
  engine: Pick<Engine, "height">,
  { eye, look, fov }: Free,
  u: number,
  v: number,
  flat?: number,
): [number, number] | null {
  const f = look.map((n, i) => n - eye[i]),
    l = Math.hypot(...f),
    [fx, fy, fz] = f.map((n) => n / l),
    rl = Math.hypot(fx, fz) || 1,
    // Right, then up.
    rx = -fz / rl,
    rz = fx / rl,
    ux = -rz * fy,
    uy = rz * fx - rx * fz,
    uz = rx * fy,
    // The city widens the lens on an upright screen.
    wide = innerWidth < innerHeight ? Math.min(68, fov * 1.55) : fov,
    t = Math.tan((wide * Math.PI) / 360),
    a = (u * 2 - 1) * t * (innerWidth / innerHeight),
    b = (1 - v * 2) * t,
    dx = fx + rx * a + ux * b,
    dy = fy + uy * b,
    dz = fz + rz * a + uz * b
  if (dy >= -0.001) return null
  let s = 0
  for (let i = 0; i < 400; i++) {
    const x = eye[0] + dx * s,
      y = eye[1] + dy * s,
      z = eye[2] + dz * s,
      gap = y - (flat ?? engine.height(x, z))
    if (gap < 0.05) return [x, z]
    s += Math.max(0.05, (gap / -dy) * (flat === undefined ? 0.6 : 1))
  }
  return null
}
