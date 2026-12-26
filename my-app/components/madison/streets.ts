// Every street, from public/map/streets.bin, and everything that is paved, from
// public/map/paved.bin.gz, drawn into small textures the ground shader reads.
// They hold distances rather than colours, so kerbs, path edges and lane lines
// stay sharp however close the camera gets. scripts/ground traced the paving
// from aerial photographs.
import { pads } from "./furniture"
import { slabs } from "./waterfront"
import type { MapData } from "./campus"

// The mapped area, as in campus.ts, at two and a half metres a pixel.
const X0 = -3600,
  Z0 = -1800,
  STEP = 2.5
export const COLS = 2120,
  LINES = 1160
// Paths are narrower than one of those pixels, so where people walk they get a
// finer picture of their own.
const FINE = 0.75
export const TRAIL = { x: -3230, z: -480, wide: 4096, deep: 1480, step: FINE }
const { abs, hypot, max, min, floor, ceil } = Math

// What is painted on a street: nothing, a yellow line down the middle, or the
// lanes of a one-way street. A drive has no terrace or sidewalk of its own.
export const PLAIN_ROAD = 0,
  YELLOW = 1,
  ONE_WAY = 2,
  DRIVE = 3
export type Street = {
  half: number
  kind: number
  mark: number
  line: [number, number][]
  // For the railroad, whose bed is graded along with the streets: how far to
  // each side is level, how high it is banked up, and where it leaves a gap.
  flat?: number
  raise?: (x: number, z: number) => number
  gap?: (x: number, z: number) => boolean
}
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
      kind = v.getUint8(at + 1) & 15,
      mark = v.getUint8(at + 1) >> 4,
      many = v.getUint16(at + 2, true),
      line: [number, number][] = []
    at += 4
    for (let i = 0; i < many; i++, at += 4)
      line.push([v.getInt16(at, true) / 4, v.getInt16(at + 2, true) / 4])
    out.push({ half, kind, mark, line })
  }
  return out
}
// The same streets with what the City calls them, for the map and for telling
// anybody where they are. The names follow the lines in the file.
export type Named = Street & { name: string }
export function readNames(data: ArrayBuffer): Named[] {
  const all = readStreets(data),
    size = all.reduce((n, s) => n + 4 + s.line.length * 4, 2),
    ids = new Uint8Array(data, size, all.length),
    names = new TextDecoder()
      .decode(new Uint8Array(data, size + all.length))
      .split("|")
  return all
    .map((s, i) => ({ ...s, name: names[ids[i]] ?? "" }))
    .filter((s) => s.kind < 3 && s.name)
}

// The edges of the paving, as closed rings, x and z one after the other.
export function readPaved(data: ArrayBuffer | null) {
  const out: Float32Array[] = []
  if (!data) return out
  const v = new DataView(data)
  let at = 2
  for (let n = v.getUint16(0, true); n > 0; n--) {
    const many = v.getUint16(at, true),
      ring = new Float32Array(many * 2)
    let x = v.getInt16(at + 2, true),
      z = v.getInt16(at + 4, true)
    at += 6
    ring[0] = x / 8
    ring[1] = z / 8
    for (let i = 1; i < many; i++, at += 2) {
      ring[i * 2] = (x += v.getInt8(at)) / 8
      ring[i * 2 + 1] = (z += v.getInt8(at + 1)) / 8
    }
    out.push(ring)
  }
  return out.concat(slabs, pads)
}
// How far each spot is from the nearest edge: under 128 on the paving, over it
// off. Only a band along the edges is worked out.
function edges(
  rings: Float32Array[],
  x0: number,
  z0: number,
  step: number,
  wide: number,
  deep: number,
  gain: number,
) {
  const far = new Uint8Array(wide * deep).fill(127),
    flip = new Uint8Array(wide * deep),
    out = 127 / gain
  for (const r of rings)
    for (let k = 0; k < r.length; k += 2) {
      const n = (k + 2) % r.length,
        ax = (r[k] - x0) / step - 0.5,
        az = (r[k + 1] - z0) / step - 0.5,
        bx = (r[n] - x0) / step - 0.5,
        bz = (r[n + 1] - z0) / step - 0.5,
        dx = bx - ax,
        dz = bz - az,
        l = dx * dx + dz * dz,
        reach = out / step
      if (!l) continue
      const i0 = max(0, ceil(min(ax, bx) - reach)),
        i1 = min(wide - 1, floor(max(ax, bx) + reach)),
        j0 = max(0, ceil(min(az, bz) - reach)),
        j1 = min(deep - 1, floor(max(az, bz) + reach))
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const t = max(0, min(1, ((i - ax) * dx + (j - az) * dz) / l)),
            u = i - ax - dx * t,
            v = j - az - dz * t,
            d = Math.sqrt(u * u + v * v) * step * gain,
            q = j * wide + i
          if (d < far[q]) far[q] = d
        }
      // Everything right of an edge changes sides.
      for (
        let j = max(0, ceil(min(az, bz)));
        j < min(deep, ceil(max(az, bz)));
        j++
      ) {
        const i = max(0, ceil(ax + (dx * (j - az)) / dz))
        if (i < wide) flip[j * wide + i] ^= 1
      }
    }
  for (let j = 0, q = 0; j < deep; j++)
    for (let i = 0, on = 0; i < wide; i++, q++) {
      on ^= flip[q]
      far[q] = on ? 128 - far[q] : 128 + far[q]
    }
  return far
}

// streets: offset from the centre line, distance past the kerb, distance from
// the nearest junction, and what is painted on it: nothing at 0, a drive at 22, a
// yellow line from 40 to 120, and one-way lanes from 135 up, each with a wave
// that turns into dashes.
// cover: lawn, parking, woods, and distance past the edge of a path.
export function paintGround(
  streets: Street[],
  cover: MapData,
  paved: Float32Array[],
) {
  const size = COLS * LINES,
    lines = new Uint8Array(size * 4),
    ground = new Uint8Array(size * 4),
    near = new Float32Array(size).fill(1e3),
    path = edges(paved, X0, Z0, STEP, COLS, LINES, 24),
    trail = edges(paved, TRAIL.x, TRAIL.z, FINE, TRAIL.wide, TRAIL.deep, 40)
  for (let i = 0; i < size; i++) {
    lines[i * 4] = 128
    lines[i * 4 + 1] = lines[i * 4 + 2] = 255
  }
  const reach = (a: number, b: number, from: number, most: number) =>
    [
      max(0, floor((a - from) / STEP - 0.5)),
      min(most - 1, ceil((b - from) / STEP - 0.5)),
    ] as const
  // Streets bend rather than fold, but still meet at the same corners.
  streets = streets
    .filter((s) => s.kind < 3)
    .map((s) => ({ ...s, line: curve(s.line) }))
  const ends = new Map<string, { n: number; half: number; at: number[] }>()
  for (const { half, mark, line } of streets) {
    const wide = half + 15
    let run = 0
    for (let k = 0; k + 1 < line.length; k++) {
      const [ax, az] = line[k],
        [bx, bz] = line[k + 1],
        l = hypot(bx - ax, bz - az)
      if (l < 0.1) continue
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
          if (d >= near[n]) continue
          near[n] = d
          const wave = ((run + t) / 18) % 1
          lines[n * 4] = max(0, min(255, 128 + side * 7))
          lines[n * 4 + 3] =
            mark === DRIVE
              ? 22
              : mark
                ? (mark === YELLOW ? 40 : 135) +
                  abs(((wave + 1) % 1) * 2 - 1) * (mark === YELLOW ? 80 : 120)
                : 0
        }
      run += l
    }
    if (half < 3) continue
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
        if (s.half < 3.7) continue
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
    ground[i * 4 + 3] = path[i]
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

// Trees grow beside the paths and streets, not up through them. Each one that
// would is moved to the nearest grass, and one with none in reach stays put, as
// a street tree in its grate, unless it is out in the road.
export function replant(
  sprites: Float32Array,
  trail: Uint8Array,
  lines: Uint8Array,
  height: (x: number, z: number) => number,
) {
  const path = (x: number, z: number) => {
      const i = floor((x - TRAIL.x) / FINE),
        j = floor((z - TRAIL.z) / FINE)
      return i < 0 || j < 0 || i >= TRAIL.wide || j >= TRAIL.deep
        ? 255
        : trail[j * TRAIL.wide + i]
    },
    kerb = (x: number, z: number) => {
      const i = floor((x - X0) / STEP),
        j = floor((z - Z0) / STEP)
      return i < 0 || j < 0 || i >= COLS || j >= LINES
        ? 255
        : lines[(j * COLS + i) * 4 + 1]
    }
  for (let k = 0; k < sprites.length; k += 5) {
    if (sprites[k + 4] > 7.5 || !sprites[k + 3]) continue
    const x = sprites[k],
      z = sprites[k + 2],
      road = kerb(x, z) < 137
    if (path(x, z) > 130 && !road) continue
    let found = false
    for (let r = 1; r < 9 && !found; r += 0.75)
      for (let a = 0; a < 12; a++) {
        const u = x + Math.cos(a * 0.5236) * r,
          v = z + Math.sin(a * 0.5236) * r
        if (path(u, v) < 158 || kerb(u, v) < 139) continue
        sprites[k] = u
        sprites[k + 1] += height(u, v) - height(x, z)
        sprites[k + 2] = v
        found = true
        break
      }
    if (!found && road) sprites[k + 3] = 0
  }
}
