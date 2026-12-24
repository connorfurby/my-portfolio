// Every street and footpath, from public/map/streets.bin, drawn into two small
// textures the ground shader reads. They hold distances rather than colours, so
// kerbs and lane lines stay sharp however close the camera gets.
import type { MapData } from "./campus"

// The mapped area, as in campus.ts, at two and a half metres a pixel.
const X0 = -3600,
  Z0 = -1800,
  STEP = 2.5
export const COLS = 2120,
  LINES = 1160
// Footpaths are narrower than one of those pixels, so where people walk they get
// a finer picture of their own.
const FINE = 1.25
export const TRAIL = { x: -3200, z: -640, wide: 2720, deep: 1280, step: FINE }
const { abs, hypot, max, min, floor, ceil } = Math

export type Street = { half: number; kind: number; line: [number, number][] }
export const curve = (pts: [number, number][]) => {
  for (let k = 0; k < 2; k++)
    pts = pts.flatMap(([a, b], i): [number, number][] => {
      if (!i) return [[a, b]]
      const [c, d] = pts[i - 1],
        cut: [number, number][] = [
          [c * 0.75 + a * 0.25, d * 0.75 + b * 0.25],
          [c * 0.25 + a * 0.75, d * 0.25 + b * 0.75],
        ]
      return i === pts.length - 1 ? [...cut, [a, b]] : cut
    })
  return pts
}
export function readStreets(data: ArrayBuffer) {
  const v = new DataView(data),
    out: Street[] = []
  let at = 2
  for (let n = v.getUint16(0, true); n > 0; n--) {
    const half = v.getUint8(at) / 10,
      kind = v.getUint8(at + 1),
      many = v.getUint16(at + 2, true),
      line: [number, number][] = []
    at += 4
    for (let i = 0; i < many; i++, at += 4)
      line.push([v.getInt16(at, true) / 4, v.getInt16(at + 2, true) / 4])
    out.push({ half, kind, line })
  }
  return out
}

// streets: offset from the centre line, distance past the kerb, distance from
// the nearest junction, and a wave that turns into dashes.
// cover: lawn, parking, woods, and distance past the edge of a path.
export function paintGround(streets: Street[], cover: MapData) {
  const size = COLS * LINES,
    lines = new Uint8Array(size * 4),
    ground = new Uint8Array(size * 4),
    near = new Float32Array(size).fill(1e3),
    path = new Float32Array(size).fill(1e3),
    trail = new Uint8Array(TRAIL.wide * TRAIL.deep).fill(255)
  for (let i = 0; i < size; i++) {
    lines[i * 4] = 128
    lines[i * 4 + 1] = lines[i * 4 + 2] = 255
    ground[i * 4 + 3] = 255
  }
  const reach = (a: number, b: number, from: number, most: number) =>
    [
      max(0, floor((a - from) / STEP - 0.5)),
      min(most - 1, ceil((b - from) / STEP - 0.5)),
    ] as const
  // Streets bend rather than fold, but still meet at the same corners.
  streets = streets.map((s) => ({ ...s, line: curve(s.line) }))
  const ends = new Map<string, { n: number; half: number; at: number[] }>()
  for (const { half, kind, line } of streets) {
    const foot = kind > 2,
      wide = half + (foot ? 5 : 15)
    let run = 0
    for (let k = 0; k + 1 < line.length; k++) {
      const [ax, az] = line[k],
        [bx, bz] = line[k + 1],
        l = hypot(bx - ax, bz - az)
      if (l < 0.1) continue
      if (foot) {
        const out = half + 3,
          u = (bx - ax) / l,
          v = (bz - az) / l,
          i0 = max(0, floor((min(ax, bx) - out - TRAIL.x) / FINE)),
          i1 = min(TRAIL.wide - 1, ceil((max(ax, bx) + out - TRAIL.x) / FINE)),
          j0 = max(0, floor((min(az, bz) - out - TRAIL.z) / FINE)),
          j1 = min(TRAIL.deep - 1, ceil((max(az, bz) + out - TRAIL.z) / FINE))
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const px = TRAIL.x + (i + 0.5) * FINE - ax,
              pz = TRAIL.z + (j + 0.5) * FINE - az,
              t = px * u + pz * v,
              side = pz * u - px * v,
              over = max(-t, t - l, 0),
              d = 128 + (Math.sqrt(side * side + over * over) - half) * 40,
              n = j * TRAIL.wide + i
            if (d < trail[n]) trail[n] = max(0, d)
          }
      }
      const dx = (bx - ax) / l,
        dz = (bz - az) / l,
        [i0, i1] = reach(min(ax, bx) - wide, max(ax, bx) + wide, X0, COLS),
        [j0, j1] = reach(min(az, bz) - wide, max(az, bz) + wide, Z0, LINES)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const px = X0 + (i + 0.5) * STEP - ax,
            pz = Z0 + (j + 0.5) * STEP - az,
            t = px * dx + pz * dz,
            side = pz * dx - px * dz,
            over = max(-t, t - l, 0),
            d = Math.sqrt(side * side + over * over) - half,
            n = j * COLS + i
          if (foot) {
            if (d < path[n]) path[n] = d
            continue
          }
          if (d >= near[n]) continue
          near[n] = d
          const wave = ((run + t) / 18) % 1
          lines[n * 4] = max(0, min(255, 128 + side * 7))
          lines[n * 4 + 3] = abs(((wave + 1) % 1) * 2 - 1) * 255
        }
      run += l
    }
    if (foot || half < 3) continue
    for (const at of [line[0], line[line.length - 1]]) {
      const id = at.join(),
        e = ends.get(id) ?? { n: 0, half: 0, at }
      e.n++
      e.half = max(e.half, half)
      ends.set(id, e)
    }
  }
  ends.forEach(({ n, half, at: [x, z] }) => {
    // A street that runs into the side of another makes a corner too.
    if (n < 3) {
      let into = 0
      for (const s of streets) {
        if (s.kind > 2 || s.half < 3.7) continue
        for (let i = 0; i + 1 < s.line.length; i++) {
          const [a, b] = s.line[i],
            u = s.line[i + 1][0] - a,
            v = s.line[i + 1][1] - b,
            t = ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)
          if (t < 0.001 && !i) continue
          if (t > 0.999 && i + 2 === s.line.length) continue
          const k = max(0, min(1, t))
          if (hypot(x - a - u * k, z - b - v * k) < 7) into = max(into, s.half)
        }
      }
      if (!into) return
      half = max(half, into)
    }
    const [i0, i1] = reach(x - 60, x + 60, X0, COLS),
      [j0, j1] = reach(z - 60, z + 60, Z0, LINES)
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d =
            Math.sqrt(
              (X0 + (i + 0.5) * STEP - x) ** 2 +
                (Z0 + (j + 0.5) * STEP - z) ** 2,
            ) -
            half -
            2.5,
          q = (j * COLS + i) * 4 + 2
        lines[q] = min(lines[q], max(0, 40 + d * 4))
      }
  })
  // What lies between the streets, with its edges softened.
  const kind = new Uint8Array(size)
  for (let i = 0; i < size; i++) {
    kind[i] = Math.round(cover.pixels[i * 4] / 60)
    if (near[i] < 900) lines[i * 4 + 1] = max(0, min(255, 128 + near[i] * 7))
    if (path[i] < 900) ground[i * 4 + 3] = max(0, min(255, 128 + path[i] * 24))
  }
  for (let j = 1; j < LINES - 1; j++)
    for (let i = 1; i < COLS - 1; i++) {
      const n = j * COLS + i
      let a = 0,
        b = 0,
        c = 0
      for (let v = -1; v < 2; v++)
        for (let u = -1; u < 2; u++) {
          const q = kind[n + v * COLS + u],
            w = (2 - abs(u)) * (2 - abs(v)) * 15.9
          if (q === 2) b += w
          else if (q) {
            a += w
            if (q === 3) c += w
          }
        }
      ground[n * 4] = a
      ground[n * 4 + 1] = b
      ground[n * 4 + 2] = c
    }
  return { lines, floor: ground, trail }
}
