// Madison from map data. Footprints, shorelines, streets and trees were traced
// from OpenStreetMap (public/map) and landmarks are modelled on top in metres.
// The Capitol is the origin. x runs east, z runs south.
import { buildYards } from "./yards"
import { ShapeUtils, Vector2 } from "three"
import {
  buildAvenue,
  EAST_END,
  middle,
  WEST_END,
  type Kit,
  type Screen,
} from "./avenue"
import { glyphs, spell } from "./glyphs"
import { buildBoards } from "./frames"
import { LIFT, rise } from "./ground"
import { buildRails, MAIN, onTracks } from "./rails"
import type { Street } from "./streets"
import { cut, STEP, WIDE, type Level } from "./level"
export { LIFT, rise }
import { buildHill, inAirway } from "./hill"
import { sortCells } from "./cells"
import { across, PANE, STOREY, storeys } from "./panes"
import { bare } from "./bare"
import { areaOf, blocks, boxOf, ramps, SPAN, within } from "./blocks"
import { rooftop } from "./rooftop"
import { buildKohl, onKohl } from "./kohl"
import { buildMonona, onMonona } from "./monona"
import { buildBakke, onBakke } from "./bakke"
import { buildMorgridge, buildOrchard, inMorgridge } from "./morgridge"
import { buildDetails } from "./details"
import { buildEntries } from "./entries"
import { buildCorners } from "./corners"
import { buildKiosks } from "./flyers"
import { buildShore, inYard, onShore } from "./shore"
import { buildDorm, lakeshoreStone, onDorm, rebuilt } from "./dorm"
import { buildGarden } from "./garden"
import { builder } from "./edifice"
import { buildAcademy, onAcademy } from "./academy"
import { buildCamp, onCamp } from "./camp"
import { buildFurniture } from "./furniture"
import { buildWaterfront, graded, onWaterfront, openHere } from "./waterfront"
import { buildMosse } from "./mosse"
import { BASCOM_X, buildHalls, buildOld, clad, hallIds } from "./halls"
import { buildFields, fieldHalls, trueHeights } from "./fields"
import { buildWest, onWest } from "./west"
import { buildLangdon, onLangdon, replaced } from "./langdon"
import { buildMall, onRoute } from "./mall"
import { buildVerge, onPromenade } from "./verge"
import { buildRandall, onRandall } from "./randall"
import { buildStreet } from "./street"
import { buildStorefronts } from "./storefronts"
import { buildTaverns, tavernIds } from "./taverns"
import { buildTowers, OLIV, towerIds } from "./towers"
import { MAP } from "./extent"
import { grove, onPoint, POINT } from "./peninsula"
type V = [number, number, number]
const { sin, cos, PI, floor, min, max, abs, hypot, round } = Math
const tau = PI * 2
export const PLAIN = 0,
  WINDOWS = 1,
  LIGHT = 2,
  PAVE = 3
export { MAP }

const smooth = (a: number, b: number, v: number) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export type MapData = {
  pixels: Uint8ClampedArray
  w: number
  h: number
  // How far the streets are cut into the hills, once that is known.
  level?: Level | null
  // And the streets themselves, for whatever has to meet them.
  ways?: Street[]
}
export function terrain({ pixels, w, h, level }: MapData) {
  const shore = (x: number, z: number) => {
    const u = min(w - 1.01, max(0, ((x - MAP.x0) / MAP.w) * w - 0.5)),
      v = min(h - 1.01, max(0, ((z - MAP.z0) / MAP.d) * h - 0.5))
    const i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      at = (i: number, j: number) => pixels[(j * w + i) * 4 + 1]
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    )
  }
  return (x: number, z: number) => {
    const d = shore(x, z)
    const hills = rise(x, z)
    return d <= 0.5
      ? -1.4
      : graded(
          x,
          z,
          (1.2 + min(d / 22, 7) + hills * smooth(0, 90, d)) * LIFT +
            (level ? cut(level, x, z) : 0),
        )
  }
}

export function buildCampus(
  data: ArrayBuffer,
  map: MapData,
  // What scripts/tidy found that another building covers.
  tidy: Int32Array | null = null,
) {
  // Corners and triangles go straight into the arrays the graphics card takes.
  // They start a little bigger than the city needs, and grow if it outgrows them.
  let room = 6_900_000,
    corners = 0,
    pos = new Float32Array(room * 3),
    nor = new Int8Array(room * 4),
    col = new Uint8Array(room * 4),
    uv = new Float32Array(room * 2),
    fx = new Uint8Array(room * 4),
    idx = new Uint32Array(14_900_000),
    joins = 0
  function grow() {
    const more = <T extends Float32Array | Int8Array | Uint8Array>(
      from: T,
      wide: number,
    ) => {
      const to = new (from.constructor as new (n: number) => T)(room * wide)
      to.set(from)
      return to
    }
    room = Math.ceil(room * 1.3)
    pos = more(pos, 3)
    nor = more(nor, 4)
    col = more(col, 4)
    uv = more(uv, 2)
    fx = more(fx, 4)
  }
  function join(a: number, b: number, c: number) {
    if (joins + 3 > idx.length) {
      const to = new Uint32Array(Math.ceil(idx.length * 1.3))
      to.set(idx)
      idx = to
    }
    idx[joins++] = a
    idx[joins++] = b
    idx[joins++] = c
  }
  const height = terrain(map)
  let s = 1848 // The year the university was founded.
  const rand = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  const pick = <T>(a: T[]) => a[floor(rand() * a.length)]
  // Models are written in local metres, then turned and set on the ground.
  let ox = 0,
    oy = 0,
    oz = 0,
    ca = 1,
    sa = 0
  function place(x: number, z: number, turn = 0, y = height(x, z)) {
    ox = x
    oy = y
    oz = z
    ca = cos(turn)
    sa = sin(turn)
  }
  function reset() {
    ox = oy = oz = sa = 0
    ca = 1
  }
  const move = (p: V): V => [
    ox + p[0] * ca - p[2] * sa,
    oy + p[1] * LIFT,
    oz + p[0] * sa + p[2] * ca,
  ]
  function face(
    pts: V[],
    rgb: number,
    kind: number,
    glow: number,
    coords: number[],
    seed: number,
  ) {
    const [a, b, c] = pts,
      d = pts[pts.length - 1]
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2]
    let vx = d[0] - a[0],
      vy = d[1] - a[1],
      vz = d[2] - a[2]
    if (!ux && !uy && !uz) return
    if (!vx && !vy && !vz) {
      vx = c[0] - a[0]
      vy = c[1] - a[1]
      vz = c[2] - a[2]
    }
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx,
      l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1,
      n = corners
    // Grass on the ground, as opposed to a green roof, awning or car.
    const g = (rgb >> 8) & 255,
      lawn =
        (kind === PLAIN || kind === PAVE) &&
        abs(ny / l) > 0.9 &&
        glow < 0.45 &&
        g > (rgb >> 16) * 1.12 &&
        g > (rgb & 255) * 1.04 &&
        abs(a[1] - height(a[0], a[2])) < 1.2,
      // A flat roof big enough to need seams and drains.
      flat =
        kind === PLAIN &&
        glow < 0.12 &&
        l > 70 &&
        ny / l > 0.97 &&
        abs(g - (rgb >> 16)) < 46 &&
        a[1] - height(a[0], a[2]) > 3.4
    const count = pts.length
    if (corners + count > room) grow()
    const sx = (nx / l) * 127,
      sy = (ny / l) * 127,
      sz = (nz / l) * 127,
      red = (rgb >> 16) & 255,
      blue = rgb & 255,
      lit = min(255, glow * 255),
      mark = lawn ? 251 : flat ? 240 : seed * 239
    for (let i = 0; i < count; i++) {
      const p = pts[i],
        v = corners++,
        t = v * 3,
        u = v * 2,
        q = v * 4
      pos[t] = p[0]
      pos[t + 1] = p[1]
      pos[t + 2] = p[2]
      nor[q] = sx
      nor[q + 1] = sy
      nor[q + 2] = sz
      col[q] = red
      col[q + 1] = g
      col[q + 2] = blue
      col[q + 3] = lit
      fx[q] = kind
      fx[q + 1] = mark
      uv[u] = coords[i * 2] ?? 0
      uv[u + 1] = coords[i * 2 + 1] ?? 0
    }
    for (let i = 1; i < count - 1; i++) join(n, n + i, n + i + 1)
  }
  function quad(
    a: V,
    b: V,
    c: V,
    d: V,
    rgb: number,
    kind = PLAIN,
    glow = 0,
    w = 0,
    h = 0,
    seed = 0,
  ) {
    let at = [0, 0, w, 0, w, h, 0, h]
    // A lit window is one flat color until the shader knows where its edges
    // are: how far across and up in the fraction, and its size in quarter
    // metres in the even part.
    if (kind === LIGHT && !w && glow >= 0.5 && a[1] === b[1]) {
      const wide = hypot(b[0] - a[0], b[2] - a[2]),
        tall = (d[1] - a[1]) * LIFT
      const shop = abs(glow * 255 - 196) < 0.6
      if (
        wide > 0.6 &&
        tall > 0.9 &&
        (shop
          ? wide < 24 && tall < 7
          : wide < 4.2 && tall < 5 && wide < tall * 2)
      ) {
        const u = round(wide * 4) * 2,
          v = round(tall * 4) * 2
        at = [u, v, u + 1, v, u + 1, v + 1, u, v + 1]
        // Told apart from the boards on the rides, which carry sizes of their own.
        seed = 250.5 / 239
      }
    }
    face([move(a), move(b), move(c), move(d)], rgb, kind, glow, at, seed)
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    roof = rgb,
    kind = PLAIN,
    glow = 0,
    // Painted boards say so here. Anything else gets one at random.
    given?: number,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h,
      dice = rand(),
      seed = given ?? dice,
      top = kind === WINDOWS ? PLAIN : kind,
      panes = kind === WINDOWS,
      W = panes ? across(w) : w,
      D = panes ? across(d) : d,
      H = panes ? storeys(h) : h
    quad([l, t, f], [r, t, f], [r, t, b], [l, t, b], roof, top, glow)
    quad(
      [l, y, f],
      [r, y, f],
      [r, t, f],
      [l, t, f],
      rgb,
      kind,
      glow,
      W,
      H,
      seed,
    )
    quad(
      [r, y, b],
      [l, y, b],
      [l, t, b],
      [r, t, b],
      rgb,
      kind,
      glow,
      W,
      H,
      seed,
    )
    quad(
      [r, y, f],
      [r, y, b],
      [r, t, b],
      [r, t, f],
      rgb,
      kind,
      glow,
      D,
      H,
      seed,
    )
    quad(
      [l, y, b],
      [l, y, f],
      [l, t, f],
      [l, t, b],
      rgb,
      kind,
      glow,
      D,
      H,
      seed,
    )
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    R: number,
    h: number,
    rgb: number,
    cap = 0,
    n = 24,
    kind = PLAIN,
    glow = 0,
  ) {
    const seed = rand()
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      const A: V = [x + r * cos(a), y, z + r * sin(a)],
        B: V = [x + r * cos(b), y, z + r * sin(b)],
        C: V = [x + R * cos(b), y + h, z + R * sin(b)],
        D: V = [x + R * cos(a), y + h, z + R * sin(a)],
        u = (tau * r) / n
      face(
        [move(B), move(A), move(D), move(C)],
        rgb,
        kind,
        glow,
        [u * (i + 1), 0, u * i, 0, u * i, h, u * (i + 1), h],
        seed,
      )
      if (cap && R > 0)
        face([move([x, y + h, z]), move(C), move(D)], cap, PLAIN, glow, [], 0)
    }
  }
  function dome(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    rgb: number,
    n = 40,
    bands = 12,
    glow = 0,
  ) {
    for (let i = 0; i < bands; i++) {
      const a = (i * PI) / 2 / bands,
        b = ((i + 1) * PI) / 2 / bands
      ring(
        x,
        y + sin(a) * h,
        z,
        r * cos(a),
        r * cos(b),
        (sin(b) - sin(a)) * h,
        rgb,
        0,
        n,
        PLAIN,
        glow,
      )
    }
  }
  function gable(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    alongX: boolean,
    end = rgb,
    glow = 0,
    shine = 0,
    // What the ends are made of, for the shader.
    seed = 0,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h
    if (alongX) {
      quad([l, y, f], [r, y, f], [r, t, z], [l, t, z], rgb, PLAIN, shine)
      quad([r, y, b], [l, y, b], [l, t, z], [r, t, z], rgb, PLAIN, shine)
      face(
        [move([r, y, f]), move([r, y, b]), move([r, t, z])],
        end,
        PLAIN,
        glow,
        [],
        seed,
      )
      face(
        [move([l, y, b]), move([l, y, f]), move([l, t, z])],
        end,
        PLAIN,
        glow,
        [],
        seed,
      )
    } else {
      quad([r, y, f], [r, y, b], [x, t, b], [x, t, f], rgb, PLAIN, shine)
      quad([l, y, b], [l, y, f], [x, t, f], [x, t, b], rgb, PLAIN, shine)
      face(
        [move([l, y, f]), move([r, y, f]), move([x, t, f])],
        end,
        PLAIN,
        glow,
        [],
        seed,
      )
      face(
        [move([r, y, b]), move([l, y, b]), move([x, t, b])],
        end,
        PLAIN,
        glow,
        [],
        seed,
      )
    }
  }

  // A hipped roof with its ridge along the longer side.
  function hip(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    glow = 0.12,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h,
      i = max(0, (w - d) / 2),
      k = max(0, (d - w) / 2)
    const side = (...p: V[]) => face(p.map(move), rgb, PLAIN, glow, [], 0)
    if (i) {
      side([l, y, f], [r, y, f], [x + i, t, z], [x - i, t, z])
      side([r, y, b], [l, y, b], [x - i, t, z], [x + i, t, z])
      side([r, y, f], [r, y, b], [x + i, t, z])
      side([l, y, b], [l, y, f], [x - i, t, z])
    } else {
      side([l, y, f], [r, y, f], [x, t, z + k])
      side([r, y, b], [l, y, b], [x, t, z - k])
      side([r, y, f], [r, y, b], [x, t, z - k], [x, t, z + k])
      side([l, y, b], [l, y, f], [x, t, z + k], [x, t, z - k])
    }
  }
  // A round-headed opening. (dx, dz) runs along the wall with the outside on
  // the right: north is [-1, 0], east is [0, -1].
  const NORTH = [-1, 0],
    EAST = [0, -1],
    WEST = [0, 1]
  function arch(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    [dx, dz]: number[],
    rgb = 0xffc49d,
    kind = LIGHT,
    glow = 0.95,
  ) {
    const p: V[] = [],
      at = (u: number, v: number) => p.push([x + dx * u, y + v, z + dz * u])
    at(-w / 2, 0)
    at(w / 2, 0)
    for (let i = 0; i <= 8; i++)
      at((cos((i * PI) / 8) * w) / 2, h - w / 2 + (sin((i * PI) / 8) * w) / 2)
    face(p.map(move), rgb, kind, glow, [], 0)
    // A lit window that size has bars across it, whichever side you see.
    if (kind !== LIGHT || w < 2.2 || w > 7) return
    const bar = (u0: number, u1: number, v0: number, v1: number) => {
      for (const q of [-0.05, 0.05]) {
        const b = (u: number, v: number): V => [
          x + dx * u - dz * q,
          y + v,
          z + dz * u + dx * q,
        ]
        quad(b(u0, v0), b(u1, v0), b(u1, v1), b(u0, v1), 0x4a3a56, PLAIN, 0.1)
      }
    }
    for (const u of w > 4 ? [-w / 4, 0, w / 4] : [0]) {
      const r = w / 2,
        top = h - r + Math.sqrt(max(0, r * r - u * u))
      bar(u - 0.09, u + 0.09, 0, top)
    }
    for (let v = 1.7; v < h - w / 2 + 0.2; v += 1.7)
      bar(-w / 2, w / 2, v - 0.07, v + 0.07)
  }
  // Walls and a flat roof on any convex plan, listed like the sides of a box.
  function prism(
    plan: number[][],
    y: number,
    h: number,
    rgb: number,
    roof = rgb,
    kind = PLAIN,
    glow = 0,
  ) {
    const seed = rand()
    plan.forEach(([x, z], i) => {
      const [u, v] = plan[(i + 1) % plan.length]
      quad(
        [x, y, z],
        [u, y, v],
        [u, y + h, v],
        [x, y + h, z],
        rgb,
        kind,
        glow,
        hypot(u - x, v - z),
        h,
        seed,
      )
    })
    face(
      plan.map(([x, z]) => move([x, y + h, z])),
      roof,
      PLAIN,
      glow,
      [],
      0,
    )
  }
  // Lettering faces local north. Laid flat it reads from the north or south.
  function letters(
    text: string,
    x: number,
    y: number,
    z: number,
    px: number,
    rgb: number,
    flat = 0,
    kind = LIGHT,
  ) {
    const from = ((text.length * 4 - 2) / 2) * px
    text.split("").forEach((ch, n) => {
      const g = glyphs[ch]
      if (g)
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 3; i++)
            if ((parseInt(g[j], 8) >> (2 - i)) & 1) {
              const u = from - (n * 4 + i) * px,
                v = (2.5 - j) * px
              if (flat)
                box(
                  x + u * flat,
                  y,
                  z + v * flat,
                  px,
                  0.25,
                  px,
                  rgb,
                  rgb,
                  kind,
                  1,
                )
              else box(x + u, y + v, z, px, px, 0.4, rgb, rgb, kind, 1)
            }
    })
  }

  // Bold lettering that faces north, or lies on the ground when flat is 1 or -1.
  function bold(
    text: string,
    x: number,
    y: number,
    z: number,
    px: number,
    tall: number,
    rgb: number,
    flat = 0,
    glow = 0.95,
  ) {
    spell(text, (at, row, run) => {
      const a = x - at * px * (flat || 1),
        b = x - (at + run) * px * (flat || 1),
        v = (3 - row - 0.5) * tall,
        t = v + tall
      if (flat)
        quad(
          [min(a, b), y, z + min(v * flat, t * flat)],
          [max(a, b), y, z + min(v * flat, t * flat)],
          [max(a, b), y, z + max(v * flat, t * flat)],
          [min(a, b), y, z + max(v * flat, t * flat)],
          rgb,
          PLAIN,
          glow,
        )
      else
        quad(
          [a, y + v, z],
          [b, y + v, z],
          [b, y + t, z],
          [a, y + t, z],
          rgb,
          PLAIN,
          glow,
        )
    })
  }
  // A plain W in four straight strokes. It faces north, or lies on the field.
  function bigW(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rgb: number,
    flat = false,
    fat = 0.1,
  ) {
    for (const [top, foot, high] of [
      [-0.4, -0.21, 0.5],
      [0, -0.21, 0.34],
      [0, 0.21, 0.34],
      [0.4, 0.21, 0.5],
    ]) {
      const t = fat * w,
        grow = (fat - 0.1) * w * 0.8,
        a = x + foot * w,
        b = x + top * w,
        lo = -h / 2 - grow,
        hi = high * h + grow
      if (flat)
        quad(
          [a - t, y, z + lo],
          [a + t, y, z + lo],
          [b + t, y, z + hi],
          [b - t, y, z + hi],
          rgb,
          PLAIN,
          0.95,
        )
      else
        quad(
          [a + t, y + lo, z],
          [a - t, y + lo, z],
          [b - t, y + hi, z],
          [b + t, y + hi, z],
          rgb,
          PLAIN,
          0.95,
        )
    }
  }

  // Ground. The mask texture cuts the exact shoreline in the shader.
  const cell = 20
  const nx = round(MAP.w / cell),
    nz = round(MAP.d / cell)
  const lift = new Float32Array((nx + 1) * (nz + 1))
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++)
      lift[j * (nx + 1) + i] = height(MAP.x0 + i * cell, MAP.z0 + j * cell)
  const gp: number[] = [],
    gi: number[] = []
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = MAP.x0 + i * cell,
        z = MAP.z0 + j * cell,
        // The Bakke's floors sit a little below the slope outside.
        dug = x > -3045 && x < -2835 && z > -345 && z < -225,
        // So does the ground around the football field.
        bowl = abs(x + 2322) < 72 && abs(z - 521) < 96
      gp.push(
        x,
        min(
          dug ? 6 : bowl ? height(-2322, 521) - 2.4 : 1e9,
          max(0.3, lift[j * (nx + 1) + i]),
        ),
        z,
      )
    }
  // Squares where a street is cut into a slope are drawn finer than the rest.
  const BITS = cell / STEP,
    finer = new Int32Array(nx * nz).fill(-1)
  let bits = 0
  // And wherever the railroad runs, so its bed sits right.
  const bed = new Set(
    MAIN.map(
      ([x, z]) => floor((z - MAP.z0) / cell) * nx + floor((x - MAP.x0) / cell),
    ),
  )
  if (map.level)
    for (let j = 1; j < nz - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        let least = 0,
          most = 0
        for (let v = 0; v <= BITS; v++)
          for (let u = 0; u <= BITS; u++) {
            const y = map.level[(j * BITS + v) * WIDE + i * BITS + u]
            least = min(least, y)
            most = max(most, y)
          }
        const x = MAP.x0 + i * cell,
          z = MAP.z0 + j * cell
        if (
          (most - least > 45 || bed.has(j * nx + i)) &&
          !(x > -3066 && x < -2814 && z > -366 && z < -204) &&
          !(abs(x + 2322) < 100 && abs(z - 521) < 120)
        )
          finer[j * nx + i] = bits++
      }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        b = a + 1,
        c = a + nx + 1,
        d = c + 1
      if (max(lift[a], lift[b], lift[c], lift[d]) < 0) continue
      if (finer[j * nx + i] < 0) gi.push(a, c, b, b, c, d)
    }
  // Those squares in small pieces. Where one meets a plain square its edge runs
  // straight, so no gap opens between the two.
  const fine: number[] = []
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      if (finer[j * nx + i] < 0) continue
      const a = j * (nx + 1) + i,
        first = gp.length / 3,
        corner = (u: number, v: number) => gp[(a + u + v * (nx + 1)) * 3 + 1],
        open = (u: number, v: number) => (finer[(j + v) * nx + i + u] ?? -1) < 0
      for (let v = 0; v <= BITS; v++)
        for (let u = 0; u <= BITS; u++) {
          const x = MAP.x0 + i * cell + u * STEP,
            z = MAP.z0 + j * cell + v * STEP,
            p = u / BITS,
            q = v / BITS,
            side = u % BITS === 0,
            end = v % BITS === 0,
            y =
              (side && (end || open(u ? 1 : -1, 0))) ||
              (end && open(0, v ? 1 : -1))
                ? (corner(0, 0) * (1 - p) + corner(1, 0) * p) * (1 - q) +
                  (corner(0, 1) * (1 - p) + corner(1, 1) * p) * q
                : max(0.3, height(x, z))
          gp.push(x, y, z)
          fine.push(y)
        }
      for (let v = 0; v < BITS; v++)
        for (let u = 0; u < BITS; u++) {
          const n = first + v * (BITS + 1) + u,
            s = n + BITS + 1
          gi.push(n, s, n + 1, n + 1, s, s + 1)
        }
    }

  // The plain tools, for the buildings that are put together by rule.
  function blockKit(): Kit {
    return {
      PLAIN,
      WINDOWS,
      LIGHT,
      PAVE,
      LIFT,
      rand,
      height,
      place,
      reset,
      fit: (_, build) => build(),
      quad,
      box,
      ring,
      gable,
      hip,
      arch: () => {},
      letters,
      tree: () => {},
    }
  }
  // Every footprint on the map -------------------------------------------
  const view = new DataView(data)
  const buildings = view.getUint16(0, true),
    treeCount = view.getUint16(2, true)
  let at = 4
  // These are modelled by hand below, so their outlines are left out.
  const modelled = [
    722,
    737,
    813,
    814,
    861,
    868,
    875,
    903,
    964,
    987,
    989,
    990,
    // University Avenue
    1032,
    1039,
    1043,
    1046,
    1054,
    1056,
    1057,
    1070,
    1073,
    1074,
    1083,
    1085,
    1130,
    1136,
    1140,
    1141,
    1142,
    1143,
    1147,
    1148,
    1149,
    1152,
    1177,
    1184,
    1208,
    // Library Mall and East Campus Mall
    888,
    892,
    945,
    973,
    978,
    979,
    991,
    1009,
    1021,
    1037,
    // State Street
    897,
    925,
    930,
    931,
    933,
    935,
    937,
    938,
    939,
    940,
    941,
    943,
    946,
    949,
    965,
    975,
    981,
    982,
    983,
    984,
    999,
    1001,
    // Randall Avenue
    1135,
    1247,
    1352,
    // Langdon Street
    ...replaced,
    // The Bakke
    608,
    // Kronshage and its neighbors
    ...rebuilt,
    ...fieldHalls,
    ...hallIds,
    ...towerIds,
    ...tavernIds,
  ]
  const stoneHalls: Record<number, number> = {
    699: 0x7f5767,
    961: 0x9c7a6c,
    1023: 0x9c7a6c,
    1266: 0x9c7a6c,
    1044: 0xa98468,
    1094: 0xa98468,
    1144: 0x8a6a58,
    1153: 0x7a3844,
    1176: 0x8a6a58,
    1185: 0x7a3844,
    833: 0x874a66,
    888: 0x935d6b,
    972: 0x603c5b,
    1003: 0x935d6b,
  }
  const plans: [number, number][][] = []
  // A flat roof over any outline.
  const cap = (p: [number, number][], y: number, rgb: number) => {
    const start = corners
    for (const [x, z] of p) {
      if (corners === room) grow()
      const v = corners++
      pos.set([x, y * LIFT, z], v * 3)
      nor[v * 4 + 1] = 127
      col.set([(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255], v * 4)
      fx[v * 4] = PLAIN
      fx[v * 4 + 1] = 240
    }
    for (const [a, b, c] of ShapeUtils.triangulateShape(
      p.map(([x, z]) => new Vector2(x, z)),
      [],
    ))
      join(start + a, start + b, start + c)
  }
  const onRoad = (x: number, z: number) => {
    const i = floor(((x - MAP.x0) / MAP.w) * map.w),
      j = floor(((z - MAP.z0) / MAP.d) * map.h)
    return map.pixels[(j * map.w + i) * 4 + 2] > 200
  }
  // Where people walk and drive, and where the ground floor is all shops.
  const seen = (x: number, z: number) => x > -3300 && x < 420 && z < 830,
    shopping = (x: number, z: number) =>
      (x > -1010 && x < -60 && abs(z + 14) < 95) ||
      (x > -1010 && x < -560 && z > 60 && z < 260) ||
      (hypot(x, z) < 330 && hypot(x, z) > 100) ||
      (abs(z - 720) < 60 && x > -1900 && x < -900)
  const block = blocks(blockKit(), face, cap, onRoad)
  for (let i = 0; i < buildings; i++) {
    const n = view.getUint8(at),
      spec = view.getUint8(at + 1),
      tall = trueHeights[i]?.[0] ?? view.getUint16(at + 2, true) / 10
    at += 4
    const p: [number, number][] = []
    for (let k = 0; k < n; k++, at += 4)
      p.push([view.getInt16(at, true) / 4, view.getInt16(at + 2, true) / 4])
    plans[i] = p
    // Nothing stands there any more, but the numbering has to hold.
    if (
      p[0][0] > 7000 ||
      modelled.includes(i) ||
      onKohl(p) ||
      onShore(p) ||
      onAcademy(p) ||
      onCamp(p) ||
      onWaterfront(p)
    )
      continue
    let mx = 0,
      mz = 0
    for (const [x, z] of p) {
      mx += x / n
      mz += z / n
    }
    const away = hypot(mx, mz)
    block({
      plan: p,
      tall:
        hypot(mx + 1990, mz + 130) < 130 && !(spec >> 4) ? min(tall, 8) : tall,
      // State law keeps downtown below the columns of the Capitol dome.
      law: away < 1650 ? height(0, 0) + (away < 420 ? 19 : 25) * LIFT : 1e4,
      wall: (spec >> 1) & 7,
      kind: spec >> 4,
      house: !!(spec & 1),
      color:
        trueHeights[i]?.[1] ??
        stoneHalls[i] ??
        (lakeshoreStone.includes(i) ? 0x8a7258 : undefined),
      close: seen(mx, mz),
      shops: shopping(mx, mz) && !(spec & 1),
    })
  }

  // Wisconsin State Capitol ------------------------------------------------
  // Wings point along the compass. State Street leaves from the west corner.
  const ink = 0x322041,
    stone = 0x76405b,
    warm = 0xffbb7f,
    pale = 0xffe5a2
  place(0, 0)
  oy = height(0, 0)
  box(0, -6, 0, 150, 7, 150, 0x3a2859, 0x2a2350)
  for (const along of [true, false]) {
    const bar = (
      a: number,
      y: number,
      b: number,
      w: number,
      h: number,
      d: number,
      c: number,
      roof = c,
      kind = PLAIN,
      glow = 0,
    ) =>
      along
        ? box(a, y, b, w, h, d, c, roof, kind, glow)
        : box(b, y, a, d, h, w, c, roof, kind, glow)
    bar(0, 0, 0, 133, 5, 42, stone, warm, PLAIN, 0.3)
    bar(0, 5, 0, 127, 13, 36, ink, stone, WINDOWS, 0.25)
    bar(0, 18, 0, 131, 2, 40, stone, stone, PLAIN, 0.5)
    bar(0, 20, 0, 131, 0.7, 40, warm, stone, PLAIN, 0.8)
    for (const k of [-1, 1]) {
      for (let i = -16; i <= 16; i += 4)
        bar(66 * k, 5, i, 1.9, 13, 1.9, pale, pale, PLAIN, 1)
      for (let i = 27; i < 64; i += 4.6)
        for (const q of [-19.4, 19.4])
          bar(i * k, 5, q, 1.7, 13, 1.7, warm, warm, PLAIN, 0.95)
      if (along) gable(52 * k, 20.6, 0, 30, 7, 40, 0x3a2450, true, warm, 0.62)
      else gable(0, 20.6, 52 * k, 40, 7, 30, 0x3a2450, false, warm, 0.62)
      for (let i = 0; i < 5; i++)
        bar(
          (68 + i * 2) * k,
          0,
          0,
          2,
          4.4 - i,
          34,
          0xb57272,
          0xcc9175,
          PLAIN,
          0.6,
        )
    }
  }
  ring(0, 18, 0, 27, 24, 10, stone, ink, 8, PLAIN, 0.3)
  ring(0, 28, 0, 16.4, 16.4, 17, ink, stone, 40, WINDOWS, 0.3)
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    box(18.6 * cos(a), 28, 18.6 * sin(a), 1.5, 16, 1.5, pale, pale, PLAIN, 1)
  }
  ring(0, 44, 0, 20.6, 20, 1.6, warm, stone, 40, PLAIN, 0.8)
  ring(0, 45.6, 0, 17, 16.6, 5, stone, warm, 40, PLAIN, 0.42)
  dome(0, 50.6, 0, 16, 18.5, 0x4a2c52, 48, 14, 0.12)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16 + 0.1
    for (let j = 0; j < 22; j++) {
      const t = (j * PI) / 46
      box(
        16.2 * cos(a) * cos(t),
        50.6 + 18.5 * sin(t),
        16.2 * sin(a) * cos(t),
        0.7,
        1.7,
        0.7,
        0xce7059,
        0xce7059,
        PLAIN,
        0.72,
      )
    }
  }
  ring(0, 68.6, 0, 5.4, 5.2, 1.4, warm, stone, 16, PLAIN, 0.8)
  ring(0, 70, 0, 2.6, 2.6, 6.5, 0xffc49d, 0, 12, LIGHT, 1)
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    box(3.9 * cos(a), 70, 3.9 * sin(a), 0.8, 6.5, 0.8, pale, pale, PLAIN, 1)
  }
  ring(0, 76.5, 0, 4.8, 1, 4, stone, warm, 14, PLAIN, 0.5)
  box(0, 80.5, 0, 1.5, 5.4, 1.5, 0xffce5c, 0xffce5c, LIGHT, 0.95)
  box(1, 84.6, 1.4, 0.7, 0.7, 3, 0xffce5c, 0xffce5c, LIGHT, 0.95)

  // Bascom Hall, facing east down the hill ---------------------------------
  const tan = 0xb57272,
    cream = 0xffc49d,
    sand = 0x935d6b,
    slate = 0x2a2350,
    copper = 0x2f6a5a,
    crimson = 0xb8283a
  place(BASCOM_X, -70)
  for (const q of [-1, 1]) {
    // Four stories of sandstone either side, ending in a shallow pavilion.
    for (const [x, z, w, d] of [
      [0, q * 24.5, 21, 21],
      [3.25, q * 41, 28.5, 14],
    ]) {
      box(x, 5.4, z, w, 0.6, d, cream, cream, PLAIN, 0.62)
      box(x, 14.4, z, w + 1, 1, d + 1, cream, slate, PLAIN, 0.85)
      // The white balustrade along the roofline.
      box(x + w / 2, 15.4, z, 0.5, 0.4, d, cream, cream, PLAIN, 0.8)
      box(x + w / 2, 17, z, 0.7, 0.5, d, cream, cream, PLAIN, 0.95)
      for (let i = -d / 2; i <= d / 2; i += 2)
        box(x + w / 2, 15.4, z + i, 0.5, 1.6, 0.6, cream, cream, PLAIN, 0.85)
    }
    // Side doors and the two flagpoles.
    arch(10.3, -0.6, q * 25, 2.6, 4.4, EAST)
    box(16, -1, q * 25, 0.35, 25, 0.35, pale, pale, PLAIN, 1)
    box(16, 20.6, q * 25 - 2, 0.3, 2.6, 4, crimson, crimson, LIGHT, 0.9)
    for (let i = 20; i < 46; i += 6.4)
      box(11.4, -2, q * i, 3, 2.4, 4.6, 0x244a48, 0x2f6a5a, PLAIN, 0.3)
  }
  // The centre block with its low slate roof behind the portico.
  box(2, 17.6, 0, 27, 1.2, 32, cream, slate, PLAIN, 0.85)
  hip(0, 18.8, 0, 27, 7.4, 32, 0x412c4c, 0.3)
  // An arcade at the foot, six columns above it and a wide pediment.
  box(17, -1, 0, 6, 6.6, 25, tan, cream, PLAIN, 0.62)
  for (const q of [-7.4, 0, 7.4]) arch(20.1, -1, q, 4.4, 5.4, EAST)
  box(17, 5.6, 0, 7, 0.8, 26, cream, cream, PLAIN, 0.95)
  for (const q of [-11.4, -7.4, -2.7, 2.7, 7.4, 11.4])
    box(19.2, 6.4, q, 1.4, 9.4, 1.4, pale, pale, PLAIN, 1)
  for (const q of [-5.05, 0, 5.05]) {
    box(17.4, 7.2, q, 0.4, 7.8, 3.3, crimson, crimson, LIGHT, 0.85)
    for (const [z, y] of [
      [-1, 1.6],
      [-1, 0.8],
      [-0.5, 0],
      [0, 0.8],
      [0.5, 0],
      [1, 0.8],
      [1, 1.6],
    ])
      box(17.8, 10.4 + y, q + z, 0.3, 0.8, 0.5, pale, pale, LIGHT, 1)
  }
  box(17, 15.8, 0, 7, 1.8, 26, cream, cream, PLAIN, 0.95)
  gable(17, 17.6, 0, 7.4, 5.2, 27, 0x412c4c, true, cream, 0.92)
  box(9, 24.8, 0, 0.5, 9, 0.5, pale, pale, PLAIN, 1)
  // Broad stairs drop either side of a brick plaza around Abraham Lincoln.
  place(-1598, -70)
  box(-15, -0.6, 0, 10, 2.6, 62, sand, tan, PLAIN, 0.36)
  for (const q of [-1, 1])
    for (let i = 0; i < 6; i++)
      box(
        -9 + i * 1.7,
        -1,
        q * 20,
        1.8,
        2.7 - i * 0.45,
        13,
        tan,
        cream,
        PLAIN,
        0.6,
      )
  for (let i = 0; i < 14; i++) {
    const a = -PI / 2 + (PI * (i + 0.5)) / 14
    box(
      -3 + 7.4 * cos(a),
      -0.6,
      13.4 * sin(a),
      7.6,
      1,
      3.4,
      0x7f5767,
      0x8a4050,
      PLAIN,
      0.42,
    )
    box(
      -3 + 12 * cos(a),
      -0.6,
      15.4 * sin(a),
      0.9,
      1.9,
      3.6,
      tan,
      cream,
      PLAIN,
      0.65,
    )
  }
  // The curved stone bench, lit from below, with the statue on its plinth.
  for (let i = -4; i <= 4; i++) {
    const a = PI + (i * PI) / 11
    box(
      1.4 + 6 * cos(a),
      0.4,
      7.4 * sin(a),
      1,
      2,
      2.4,
      cream,
      pale,
      PLAIN,
      0.95,
    )
  }
  box(-0.5, 0.4, 0, 5.4, 0.9, 5.4, tan, cream, PLAIN, 0.8)
  box(-0.5, 1.3, 0, 3.3, 3, 3.1, cream, cream, PLAIN, 0.85)
  {
    // Lincoln in his chair, in old bronze: high back, scrolled arms, knees
    // apart, coat open, both hands on the rests.
    const bronze = 0x5d6f62,
      lit = 0x7c9080,
      shade = 0x455448
    const part = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rgb = bronze,
    ) => box(x, y, z, w, h, d, rgb, lit, PLAIN, 0.45)
    part(-0.5, 4.3, 0, 3, 0.25, 2.8, shade)
    part(-1.7, 4.5, 0, 0.4, 3.1, 2.3, shade)
    part(-0.8, 4.5, 0, 1.6, 1.15, 2, shade)
    for (const q of [-1, 1]) {
      part(-0.7, 4.5, q * 1.1, 1.9, 1.85, 0.3, shade)
      part(-0.1, 5.65, q * 0.46, 1.7, 0.6, 0.62)
      part(0.62, 4.5, q * 0.46, 0.55, 1.4, 0.52)
      part(0.86, 4.5, q * 0.46, 0.8, 0.26, 0.5, shade)
      part(-0.95, 6.3, q * 0.86, 0.6, 1.25, 0.46)
      part(-0.35, 6.35, q * 1.02, 1.3, 0.38, 0.4)
      part(0.34, 6.3, q * 1.02, 0.36, 0.34, 0.36, lit)
    }
    part(-1, 5.65, 0, 0.9, 2.05, 1.5)
    part(-0.53, 5.9, 0, 0.1, 1.7, 0.5, lit)
    part(-0.9, 7.7, 0, 0.42, 0.24, 0.46)
    part(-0.88, 7.9, 0, 0.74, 0.92, 0.7, lit)
    part(-0.96, 8.55, 0, 0.8, 0.36, 0.8, shade)
    part(-0.6, 7.78, 0, 0.3, 0.36, 0.56, shade)
  }
  reset()
  // North Hall and South Hall, the first two buildings on the hill.
  for (const [x, z] of [
    [-1526, -112],
    [-1547, -12],
  ]) {
    place(x, z)
    box(0, 14.6, 0, 15.4, 0.8, 37.4, tan, slate, PLAIN, 0.6)
    hip(0, 15.4, 0, 16, 4.6, 38, 0x362450)
    for (const a of [-4.6, 4.6])
      for (const b of [-13, -4, 5, 14])
        box(a, 15, b, 1.3, 5, 1.8, 0x874a66, 0x874a66, PLAIN, 0.2)
  }
  // Carillon Tower.
  place(-1663, -116)
  box(0, -2, 0, 7, 20, 7, tan, tan, PLAIN, 0.42)
  for (const [a, b] of [
    [-2.8, -2.8],
    [2.8, -2.8],
    [-2.8, 2.8],
    [2.8, 2.8],
  ])
    box(a, 18, b, 1.4, 6, 1.4, cream, cream, PLAIN, 0.6)
  // Louvred slots down each face and courses in the sandstone.
  for (const q of [-3.56, 3.56])
    for (const a of [-1.6, 0, 1.6]) {
      box(a, 4, q, 0.8, 12, 0.2, 0x302242, 0x302242, PLAIN, 0.9)
      box(q, 4, a, 0.2, 12, 0.8, 0x302242, 0x302242, PLAIN, 0.9)
    }
  for (let y = 0; y < 18; y += 3)
    box(0, y, 0, 7.4, 0.4, 7.4, 0x935d6b, 0x935d6b, PLAIN, 0.6)
  box(0, 18.4, 0, 3.4, 4.6, 3.4, 0xffc49d, 0xffc49d, LIGHT, 1)
  box(0, 24, 0, 8.4, 1.6, 8.4, cream, tan, PLAIN, 0.7)
  for (const a of [-3.4, 0, 3.4])
    for (const b of [-3.4, 0, 3.4])
      if (a || b) box(a, 25.6, b, 1.6, 1.5, 1.6, tan, tan, PLAIN, 0.6)

  // Washburn Observatory ----------------------------------------------------
  place(-1997, -164)
  box(2, -3, 0, 34, 10.5, 11, tan, 0x533569, PLAIN, 0.4)
  box(2, 7.5, 0, 35.4, 0.9, 12.4, cream, 0x533569, PLAIN, 0.8)
  box(0, -3, 0, 13, 15, 13, tan, 0x533569, PLAIN, 0.45)
  ring(0, 12, 0, 7, 7, 1.4, cream, 0, 28, PLAIN, 0.8)
  dome(0, 13.4, 0, 6.8, 6.6, 0xa189ba, 36, 10, 0.72)
  for (let j = 1; j < 12; j++) {
    const t = (j * PI) / 25
    box(
      sin(0.5) * 6.9 * cos(t),
      13.4 + 6.7 * sin(t),
      cos(0.5) * 6.9 * cos(t),
      1.7,
      1.3,
      1.7,
      0x201a41,
      0x201a41,
      PLAIN,
      0.9,
    )
  }
  for (const z of [-3, 0, 3])
    for (const x of [-10, 12]) box(x, 1, z + 0, 0.1, 0.1, 0.1, ink)

  const fits: Record<Screen, number[]> = { wide: [], tall: [] },
    fit = (screen: Screen, build: () => void) => {
      const n = joins
      build()
      for (let i = n; i < joins; i++) fits[screen].push(idx[i])
      joins = n
    }
  const kit: Kit = {
    ...blockKit(),
    PLAIN,
    WINDOWS,
    LIGHT,
    PAVE,
    LIFT,
    rand,
    height,
    place,
    reset,
    fit,
    quad,
    box,
    ring,
    gable,
    hip,
    arch,
    dome,
    letters,
    tree: (x, y, z, size, tile) => {
      if (!inAirway(x, z)) kept.push(x, y - 0.4, z, size * 1.3, tile)
    },
  }
  const { dress } = clad(kit)
  // Memorial Union, modelled from the lake side ------------------------------
  // Theater wing to the west, the five-story core, then the Commons wing.
  place(-1257, -172)
  const deck = height(-1257, -222)
  oy = deck
  const base = 1.2
  // Central core: green tile roof, flat end pavilions, a tall middle bay.
  dress(2, -3, 3, 48, 22, 34, sand, slate)
  box(2, 19, 3, 50, 1, 36, cream, slate, PLAIN, 0.8)
  hip(2, 20, 3, 52, 7, 38, copper, 0.4)
  for (const q of [-1, 1]) {
    dress(2 + q * 18, -3, -17, 13, 16, 9, sand, slate)
    box(2 + q * 18, 12.6, -17, 14, 0.9, 10, cream, tan, PLAIN, 0.8)
    // The glass rooms in front of the Rathskeller.
    box(2 + q * 18, base, -24, 12, 3.8, 5, 0x412c4c, tan, PLAIN, 0.4)
    for (let i = -2; i <= 2; i++)
      box(
        2 + q * 18 + i * 2.3,
        base + 0.5,
        -26.7,
        1.8,
        2.8,
        0.3,
        cream,
        cream,
        LIGHT,
        0.95,
      )
  }
  box(2, -3, -16, 21, 25, 10, sand, slate, PLAIN, 0.46)
  for (const [w, y] of [
    [21, 22],
    [14, 23.6],
    [7, 25.2],
  ])
    box(2, y, -16, w, 1.6, 10, tan, cream, PLAIN, 0.6)
  for (const q of [-6.5, 0, 6.5]) arch(2 + q, 15.6, -21.2, 3.2, 5, NORTH)
  // The three-story rotunda, its pilasters and the curved balcony.
  ring(2, -3, -21, 7.8, 7.8, 17.4, tan, 0, 28, PLAIN, 0.5)
  for (let i = 0; i <= 6; i++) {
    const a = PI + (PI * i) / 6,
      b = a + PI / 12
    box(
      2 + 8.1 * cos(a),
      5.6,
      -21 + 8.1 * sin(a),
      1.1,
      6.6,
      1.1,
      pale,
      pale,
      PLAIN,
      0.95,
    )
    if (i < 6) {
      const way = [sin(b), -cos(b)]
      arch(2 + 8 * cos(b), 5.8, -21 + 8 * sin(b), 2.6, 6, way)
      arch(2 + 8 * cos(b), base, -21 + 8 * sin(b), 2.4, 3, way)
    }
  }
  ring(2, 12.4, -21, 8.7, 8.7, 1.1, cream, tan, 28, PLAIN, 0.85)
  dome(2, 14.4, -21, 7.8, 4.4, copper, 28, 6, 0.5)
  ring(2, 4.2, -21, 11, 11, 0.8, cream, tan, 28, PLAIN, 0.7)
  for (let i = 0; i <= 14; i++) {
    const a = PI + (PI * i) / 14
    box(
      2 + 10.7 * cos(a),
      5,
      -21 + 10.7 * sin(a),
      0.6,
      1.4,
      0.6,
      cream,
      cream,
      PLAIN,
      0.8,
    )
  }
  // Commons wing and its glazed lakeside dining rooms.
  dress(30, -3, 5, 10, 18, 26, 0x874a66, slate)
  for (let i = 0; i < 3; i++)
    box(27.4 + i * 2.6, base, -8.3, 2, 3.4, 0.3, cream, cream, LIGHT, 0.95)
  dress(48, -3, -6, 26, 18, 54, sand, slate)
  box(48, 5, -6, 26.6, 0.6, 54.6, cream, cream, PLAIN, 0.6)
  box(48, 15, -6, 28, 1, 56, cream, slate, PLAIN, 0.8)
  hip(48, 16, -6, 30, 6.4, 58, copper, 0.4)
  for (let i = -2; i <= 2; i++) arch(48 + i * 4.7, 6, -33.3, 2.9, 6.4, NORTH)
  for (let i = -3; i <= 3; i++) arch(61.3, 6, -6 + i * 6.6, 2.9, 6.4, EAST)
  box(48, -2, -11, 33, 6, 58, 0x412c4c, tan, PLAIN, 0.4)
  for (let i = -6; i <= 6; i++)
    box(48 + i * 2.45, 0.6, -40.2, 1.9, 2.9, 0.3, cream, cream, LIGHT, 0.95)
  for (let i = 0; i < 18; i++)
    box(64.7, 0.6, -37 + i * 3, 0.3, 2.9, 2.2, cream, cream, LIGHT, 0.95)
  box(48, 4, -11, 37, 0.7, 62, tan, sand, PLAIN, 0.6)
  for (let i = -8; i <= 8; i++)
    box(48 + i * 2.2, 4.7, -41, 0.25, 1.2, 0.25, 0x2a2153)
  box(48, 5.8, -41, 36, 0.2, 0.25, 0x2a2153)
  // Theater wing: blank stagehouse, faceted auditorium, hipped south end.
  dress(-24, -3, 8, 10, 22, 22, 0x874a66, slate)
  dress(-47, -3, 16, 38, 18, 18, sand, slate)
  hip(-47, 15, 16, 41, 5.4, 21, copper, 0.36)
  box(-47, -3, -4, 27, 30, 20, 0xa3676e, sand, PLAIN, 0.42)
  box(-47, 27, -4, 28, 0.9, 21, cream, slate, PLAIN, 0.65)
  const front = [
    [-29, -13],
    [-29, -34],
    [-36, -41],
    [-47, -44],
    [-58, -41],
    [-65, -34],
    [-65, -13],
  ]
  prism(front, -3, 16.4, 0xb57272, sand, PLAIN, 0.42)
  const around47 = (k: number) =>
    front.map(([x, z]) => [-47 + (x + 47) * k, -28 + (z + 28) * k])
  prism(around47(1.05), 13, 0.8, cream, sand, PLAIN, 0.8)
  prism(around47(1.12), -3, 5.6, 0x7f5767, tan, PLAIN, 0.4)
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 4 - 1,
      x = -47 - t * 10.4,
      z = -44.2 + abs(t) * 2.85
    box(x, 3.4, z, 2, 6.8, 0.4, cream, pale, LIGHT, 0.95)
  }
  box(-47, 10.6, -45, 26, 0.6, 5, pale, tan, PLAIN, 0.85)
  // Below it, the glass lounge that faces the sunset, with a deck on top.
  box(-47, -2, -52, 40, 4.6, 13, 0x603c5b, tan, PLAIN, 0.4)
  for (let i = -7; i <= 7; i++)
    if (abs(i) > 1)
      box(-47 + i * 2.6, -0.4, -58.7, 2, 2.4, 0.3, cream, cream, LIGHT, 0.95)
  for (let i = -9; i <= 9; i++)
    box(-47 + i * 2.1, 2.6, -58.2, 0.25, 1.2, 0.25, 0x2a2153)
  box(-47, 3.8, -58.2, 40, 0.2, 0.25, 0x2a2153)

  // The Terrace steps down to the water in two levels.
  box(4, -2, -30, 58, 2 + base, 26, 0x603c5b, 0x7f5767, PLAIN, 0.3)
  for (let i = -9; i <= 9; i++) {
    const a = (i / 9) * 1.1,
      x = 4 + sin(a) * 32,
      z = -30 - cos(a) * 17
    for (let k = 0; k < 3; k++)
      box(
        x,
        -1,
        z - k * 1.1,
        4.2,
        1 + base - k * 0.4,
        1.3,
        sand,
        k ? tan : cream,
        PLAIN,
        0.5,
      )
  }
  box(0, -2, -56, 136, 2.3, 34, 0x4a2c52, 0x72455f, PLAIN, 0.26)
  box(0, -2, -75, 150, 2, 6, 0x4a2c52, 0x7f5767, PLAIN, 0.3)
  box(0, 0, -72, 136, 0.9, 0.9, sand, tan, PLAIN, 0.5)
  // The lakeside stage, under its slanted green awning.
  box(38, 0, -64, 17, 1.3, 10, 0x603c5b, 0x935d6b, PLAIN, 0.45)
  for (const a of [30.5, 45.5])
    for (const b of [-60, -68.5]) box(a, 1.3, b, 0.3, 5.6, 0.3, 0x2a2153)
  quad(
    [29.5, 6, -59],
    [46.5, 6, -59],
    [46.5, 8, -69.5],
    [29.5, 8, -69.5],
    copper,
    PLAIN,
    0.6,
  )
  for (const a of [32, 44]) box(a, 1.3, -61, 1.4, 2.6, 1.2, 0x18163c)
  for (const a of [34, 38, 42])
    box(a, 6, -60, 0.7, 0.5, 0.7, pale, pale, LIGHT, 1)
  // The brat stand.
  box(-50, 0.3, -66, 14, 1.4, 6, sand, tan, PLAIN, 0.5)
  box(-50, 1.8, -66.6, 13, 1.5, 4, 0xffb284, 0xffb284, LIGHT, 0.9)
  box(-50, 3.5, -66, 17, 0.5, 9, 0x2a2153, 0x412c4c, PLAIN, 0.3)
  const spots: {
    x: number
    y: number
    z: number
    tile: number
    size: number
  }[] = []
  // Clusters of sunburst chairs pulled around painted tables.
  const chairs = (x: number, z: number, y: number) => {
    const n = 3 + floor(rand() * 2),
      turn = rand() * tau
    spots.push({ x, y, z, tile: 11, size: 2.7 })
    for (let i = 0; i < n; i++)
      spots.push({
        x: x + cos(turn + (tau * i) / n) * 2.3,
        y,
        z: z + sin(turn + (tau * i) / n) * 1.7,
        tile: 8 + floor(rand() * 3),
        size: 2.5,
      })
  }
  const level = [deck + (base + 0.15) * LIFT, deck + 0.45 * LIFT]
  for (let i = 0; i < 8; i++)
    for (let r = 0; r < 2; r++)
      chairs(-1277 + i * 7 + rand() * 2, -205 - r * 6 - rand() * 2, level[0])
  for (let i = 0; i < 17; i++)
    for (let r = 0; r < 3; r++) {
      const x = -1313 + i * 7.3 + rand() * 2.4,
        z = -223 - r * 6 - rand() * 2
      if (x > -1230 && x < -1208 && z < -229) continue
      if (x < -1296 && z < -229) continue
      chairs(x, z, level[1])
    }
  // Globe lamps with a red banner on each post.
  reset()
  for (const [x, z, k] of [
    [-1278, -204, 0],
    [-1256, -210, 0],
    [-1234, -204, 0],
    [-1308, -240, 1],
    [-1286, -241, 1],
    [-1264, -241, 1],
    [-1242, -241, 1],
    [-1200, -241, 1],
    [-1300, -221, 1],
    [-1214, -221, 1],
  ]) {
    const y = level[k] / LIFT
    box(x, y, z, 0.35, 5, 0.35, 0x201a41)
    box(x, y + 5, z, 1.3, 1.3, 1.3, pale, pale, LIGHT, 1)
    box(x + 0.9, y + 2.4, z, 1.2, 2, 0.15, crimson, crimson, PLAIN, 0.8)
  }
  // Old oaks shade the Terrace.
  const oaks: number[][] = [
    [-1282, -212, 10, 4],
    [-1270, -219, 11, 5],
    [-1240, -217, 10, 6],
    [-1228, -205, 9, 4],
    [-1315, -224, 9, 5],
    [-1184, -224, 11, 6],
    [-1181, -200, 10, 4],
    [-1180, -178, 9, 7],
    [-1186, -245, 8, 5],
  ]
  // Swimming and sailing piers, and boats on their moorings.
  const planks = (x: number, z: number, long: number, side = 0) => {
    box(x, 0.8, z - long / 2, 2.6, 0.5, long, 0x7f5767, 0xb57272, PLAIN, 0.4)
    if (side)
      box(
        x + side / 2,
        0.8,
        z - long,
        abs(side),
        0.5,
        2.6,
        0x7f5767,
        0xb57272,
        PLAIN,
        0.4,
      )
    for (let i = 0; i <= long; i += 6)
      for (const q of [-1.5, 1.5])
        box(x + q, 0, z - i, 0.35, 2.6, 0.35, cream, cream, PLAIN, 0.8)
  }
  planks(-1398, -285, 50)
  planks(-1362, -272, 48)
  planks(-1324, -258, 44)
  planks(-1190, -250, 40, 26)
  for (let i = 0; i < 15; i++) {
    const x = -1420 + i * 21 + rand() * 12,
      z = -350 - rand() * 90
    place(x, z, rand() * 0.8 - 0.2, 0.4)
    box(
      0,
      0,
      0,
      6,
      0.9,
      1.9,
      pick([cream, pale, 0xe06f63]),
      0x7f5767,
      PLAIN,
      0.75,
    )
    box(-0.6, 0.9, 0, 0.22, 9, 0.22, cream, cream, PLAIN, 0.8)
    box(
      1,
      1.6,
      0,
      3.2,
      0.5,
      0.5,
      pick([0x5a6fc0, copper, crimson]),
      undefined,
      PLAIN,
      0.6,
    )
  }

  // Camp Randall, modelled from the north --------------------------------------
  // The field runs north and south. Suites wrap the east rim, a raked upper
  // deck hangs over the west side and the Field House closes the south end.
  const fx0 = -2322,
    fz = 521,
    ground = height(fx0, fz)
  place(fx0, fz, 0, ground)
  box(0, 0.1, 0, 66, 0.4, 130, 0x2a6a4a, 0x2f7a52, PLAIN, 0.5)
  for (let i = 0; i < 10; i++) {
    const green = i % 2 ? 0x2f7a52 : 0x3a8a5a
    box(0, 0.35, -41.1 + i * 9.14, 48, 0.25, 9.14, green, green, PLAIN, 0.6)
  }
  for (let i = 0; i <= 10; i++)
    box(0, 0.5, -45.7 + i * 9.14, 48, 0.2, 0.7, 0xfee9bd, 0xfee9bd, PLAIN, 0.95)
  // A wide white border runs all the way round.
  for (const q of [-1, 1]) {
    box(q * 25.3, 0.4, 0, 2.4, 0.3, 115, 0xfee9bd, 0xfee9bd, PLAIN, 0.92)
    box(0, 0.4, q * 56.4, 53, 0.3, 2.2, 0xfee9bd, 0xfee9bd, PLAIN, 0.92)
    box(0, 0.45, q * 50.5, 48.2, 0.2, 9.6, crimson, crimson, PLAIN, 0.75)
    bold("WISCONSIN", 0, 0.72, q * 50.5, 0.86, 1.06, 0xfff0dc, q)
    // One bent post holds up each goal.
    box(0, 0.4, q * 59, 1, 1.9, 1, crimson, crimson, PLAIN, 0.6)
    for (const [y, z, h, d] of [
      [2, 59, 1.1, 0.45],
      [2.7, 58.5, 0.5, 1.2],
      [3, 57.7, 0.45, 1],
      [3.2, 56.8, 0.45, 1.4],
    ])
      box(0, y, q * z, 0.45, h, d, 0xffce5c, 0xffce5c, LIGHT, 1)
    box(0, 3.3, q * 56.2, 6.2, 0.4, 0.4, 0xffce5c, 0xffce5c, LIGHT, 1)
    for (const p of [-1, 1]) {
      box(
        p * 2.95,
        3.6,
        q * 56.2,
        0.34,
        8.4,
        0.34,
        0xffce5c,
        0xffce5c,
        LIGHT,
        1,
      )
      box(
        p * 2.95 + 0.5,
        11.5,
        q * 56.2,
        0.9,
        0.28,
        0.08,
        0xff8a3c,
        0xff8a3c,
        LIGHT,
        1,
      )
    }
    // Kicking nets, and white tents for the medics and the replay crew.
    for (const z of [-33, 33]) {
      for (const a of [-1.3, 1.3])
        for (const b of [-1.3, 1.3])
          box(q * 31.4 + a, 0.2, z + b, 0.14, 2.2, 0.14, 0xd7cfe6)
      ring(q * 31.4, 2.4, z, 2.2, 0, 1.2, 0xe4dcea, 0, 4, PLAIN, 0.4)
    }
  }
  bigW(0, 0.72, 0, 15, 11.6, 0xfff3dc, true, 0.135)
  bigW(0, 0.76, 0, 15, 11.6, crimson, true)

  const crowd: number[] = []
  // Seats follow a rounded rectangle. r counts rows out from the field and a
  // is the angle around it: 0 is east, a quarter turn is south.
  const lap = (r: number, a: number): [number, number] => {
    const c = cos(a),
      s = sin(a),
      p = 0.55
    // The county's outline: steeper behind the west side, and the north end
    // runs back almost twice as far as the south.
    return [
      Math.sign(c) * abs(c) ** p * (35 + r * (c < 0 ? 1.32 : 1.62)),
      Math.sign(s) * abs(s) ** p * (67 + r * (s < 0 ? 1.96 : 1.4)),
    ]
  }
  type Rim = (a: number) => number
  // Bleachers striped in red and gray.
  const concrete = [0x7a2a40, 0x6c5672]
  function stand(
    from: number,
    to: number,
    inner: number,
    outer: Rim,
    rise: (r: number) => number,
    fans = 0.86,
  ) {
    const n = Math.ceil((to - from) * 15),
      far = Math.max(
        ...[0, 0.25, 0.5, 0.75, 1].map((t) => outer(from + (to - from) * t)),
      )
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = from + ((to - from) * (i + 1)) / n
      for (let r = inner; r < far; r += 2) {
        const p = min(r, outer(a)),
          q = min(r + 2, outer(a)),
          u = min(r, outer(b)),
          v = min(r + 2, outer(b))
        if (p === q && u === v) continue
        const at = (r: number, a: number): V => {
          const [x, z] = lap(r, a)
          return [x, rise(r), z]
        }
        quad(
          at(p, a),
          at(q, a),
          at(v, b),
          at(u, b),
          concrete[((r - inner) / 2) % 2],
          PLAIN,
          0.24,
        )
      }
    }
    // Pale steps in the aisles.
    for (let k = Math.ceil((from * 7.5) / PI); (k * PI) / 7.5 < to; k++) {
      const a = (k * PI) / 7.5,
        [x, z] = lap(20, a - 0.01),
        [u, v] = lap(20, a + 0.01),
        w = (0.55 * 0.02) / hypot(u - x, v - z)
      for (let r = inner; r < outer(a) - 1; r += 1) {
        const at = (r: number, a: number, y = rise(r)): V => {
          const [x, z] = lap(r, a)
          return [x, y + 0.16, z]
        }
        quad(
          at(r, a - w),
          at(r + 0.6, a - w),
          at(r + 0.6, a + w),
          at(r, a + w),
          0xa79cb2,
          PLAIN,
          0.34,
        )
      }
    }
    for (let r = inner; r < far; r++) {
      const count = floor((to - from) * (44 + r * 1.55))
      for (let i = 0; i < count; i++) {
        const a = from + ((to - from) * (i + rand() * 0.6)) / count
        if (r + 0.5 > outer(a) || rand() > fans) continue
        const [x, z] = lap(r + 0.5, a)
        // Aisles stay clear.
        if (abs((((a * 7.5) / PI + 0.5) % 1) - 0.5) < 0.05) continue
        crowd.push(
          fx0 + x,
          ground + (rise(r + 0.5) + 0.9) * LIFT,
          fz + z,
          rand(),
        )
      }
    }
  }
  // A wall that follows the rim between two heights.
  function shell(
    from: number,
    to: number,
    r: Rim,
    y0: Rim,
    y1: Rim,
    rgb: number,
    kind = PLAIN,
    glow = 0.3,
    inside = false,
  ) {
    const n = Math.ceil((to - from) * 15),
      seed = rand()
    let run = 0
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = from + ((to - from) * (i + 1)) / n
      const [x, z] = lap(r(a), a),
        [u, v] = lap(r(b), b),
        l = hypot(u - x, v - z)
      const A: V[] = [
        [u, y0(b), v],
        [x, y0(a), z],
        [x, y1(a), z],
        [u, y1(b), v],
      ]
      if (inside) A.reverse()
      face(
        A.map(move),
        rgb,
        kind,
        glow,
        [run + l, 0, run, 0, run, y1(a) - y0(a), run + l, y1(b) - y0(b)],
        seed,
      )
      run += l
    }
  }
  function lid(
    from: number,
    to: number,
    r0: Rim,
    r1: Rim,
    y: number,
    rgb: number,
    glow = 0.2,
  ) {
    const n = Math.ceil((to - from) * 15)
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = from + ((to - from) * (i + 1)) / n
      const at = (r: number, a: number): V => {
        const [x, z] = lap(r, a)
        return [x, y, z]
      }
      quad(
        at(r0(a), a),
        at(r1(a), a),
        at(r1(b), b),
        at(r0(b), b),
        rgb,
        PLAIN,
        glow,
      )
    }
  }
  const flat = (n: number) => () => n
  // Lettering that follows the rim, read from inside the bowl.
  function around(
    text: string,
    a: number,
    r: number,
    y: number,
    px: number,
    rgb: number,
  ) {
    const [x, z] = lap(r, a),
      [u, v] = lap(r, a + 0.02),
      per = 0.02 / hypot(u - x, v - z)
    spell(text, (at, row, run) => {
      const b = a + at * px * per,
        c = a + (at + run) * px * per,
        t = y + (3.5 - row) * px,
        [x, z] = lap(r, b),
        [u, v] = lap(r, c)
      quad([x, t - px, z], [u, t - px, v], [u, t, v], [x, t, z], rgb, LIGHT, 1)
    })
  }
  const quarter = PI / 2,
    north = PI * 1.5
  // Lower bowl. It is shallower behind the north goal and open to the south.
  const rim: Rim = (a) => 28 - 5 * (1 - smooth(0.42, 0.7, abs(a - north)))
  const rows = (r: number) => 1.6 + r * 0.6
  stand(quarter + 0.52, quarter + tau - 0.52, 0, rim, rows)
  shell(
    quarter + 0.52,
    quarter + tau - 0.52,
    flat(0),
    flat(0),
    flat(1.6),
    0xa82438,
    PLAIN,
    0.55,
    true,
  )
  shell(
    quarter + 0.52,
    quarter + tau - 0.52,
    flat(-0.05),
    flat(1.5),
    flat(1.85),
    0xe4dcea,
    PLAIN,
    0.6,
    true,
  )
  shell(
    quarter + 0.52,
    PI * 1.32,
    rim,
    flat(-3),
    (a) => rows(rim(a)) + 1.2,
    0x603c5b,
    WINDOWS,
    0.24,
  )

  // East: a long curve of suites, glass inside and blank pale concrete outside.
  const e0 = tau - quarter + 0.52,
    e1 = tau + quarter - 0.56,
    plaster = 0x978a94
  shell(e0, e1, flat(28), flat(18), flat(33), 0x5f4a62, PLAIN, 0.36, true)
  for (const y of [20.2, 24.5, 28.8]) {
    const n = 40
    for (let i = 0; i < n; i++) {
      const a = e0 + 0.03 + ((e1 - e0 - 0.06) * i) / n,
        b = a + ((e1 - e0 - 0.06) / n) * 0.86,
        t = rand()
      shell(
        a,
        b,
        flat(27.8),
        flat(y),
        flat(y + 2.3),
        t < 0.6 ? 0xffb27a : t < 0.86 ? 0x4f7fae : 0x39406a,
        LIGHT,
        t < 0.6 ? 0.8 : 0.6,
        true,
      )
      if (t < 0.7) {
        const [x, z] = lap(26.9, (a + b) / 2)
        crowd.push(fx0 + x, ground + (y + 0.4) * LIFT, fz + z, rand())
      }
    }
  }
  for (const y of [22.8, 27.1, 31.4])
    shell(
      e0,
      e1,
      flat(27.4),
      flat(y),
      flat(y + 1.2),
      0xc2a58e,
      PLAIN,
      0.62,
      true,
    )
  lid(e0, e1, flat(27.4), flat(28), 24, 0xc2a58e, 0.4)
  // The red ribbon under the glass and the name along the top.
  shell(e0, e1, flat(27.3), flat(17.8), flat(19.8), 0x9c1f33, LIGHT, 0.85, true)
  for (const a of [tau - 0.62, tau, tau + 0.62])
    around("WISCONSIN", a, 27.1, 18.8, 0.2, 0xfff0dc)
  shell(e0, e1, flat(27.8), flat(33), flat(36.4), 0xc2a58e, PLAIN, 0.6, true)
  around("CAMP RANDALL STADIUM", tau, 27.6, 34.7, 0.36, 0x8c1f30)
  shell(e0, e1, flat(36), flat(-3), flat(34), plaster, PLAIN, 0.34)
  // The outside is blank above, with the concourses open behind two long
  // rows of pale trusses below.
  for (const y of [5.4, 13.2]) {
    const bays = 36,
      step = (e1 - e0) / bays
    shell(e0, e1, flat(36.1), flat(y), flat(y + 4.6), 0x28243c, PLAIN, 0.16)
    for (let i = 0; i < bays; i++) {
      const a = e0 + step * i,
        t = rand()
      if (t < 0.6)
        shell(
          a + step * 0.12,
          a + step * 0.9,
          flat(36.2),
          flat(y + 0.4),
          flat(y + 2.7),
          t < 0.34 ? 0xffc49d : 0x4f6a92,
          LIGHT,
          t < 0.34 ? 0.7 : 0.4,
        )
      for (const [h0, h1] of [
        [2.9, 3.2],
        [4.4, 4.75],
      ])
        shell(a, a + step, flat(36.35), flat(y + h0), flat(y + h1), 0xb8bcb4)
      // Up and down between the chords, in short steps.
      for (let q = 0; q < 6; q++) {
        const up = q < 3 ? q : 5 - q,
          h = y + 3.2 + up * 0.42
        shell(
          a + (step * q) / 6,
          a + (step * (q + 1)) / 6,
          flat(36.35),
          flat(h),
          flat(h + 0.42),
          0xb8bcb4,
        )
      }
      const [x, z] = lap(36.2, a)
      box(x, y, z, 0.34, 4.4, 0.34, 0xb8bcb4, 0xb8bcb4, PLAIN, 0.3)
    }
  }
  // Square lights near the top at the north end, and vents.
  for (let i = 0; i < 8; i++)
    shell(
      e0 + 0.3 + i * 0.05,
      e0 + 0.315 + i * 0.05,
      flat(36.1),
      flat(29),
      flat(30.4),
      0x6f8fb4,
      LIGHT,
      0.5,
    )
  for (let i = 0; i < 9; i++) {
    const a = e0 + 0.5 + i * 0.22,
      y = i % 2 ? 20.6 : 25
    shell(a, a + 0.022, flat(36.1), flat(y), flat(y + 2.2), 0x8fa0b0)
  }
  for (const y of [24, 29.4])
    shell(e0, e1, flat(36.05), flat(y), flat(y + 0.14), 0x857a86, PLAIN, 0.3)
  lid(e0, e1, flat(28), flat(36), 34, 0x2a2350, 0.24)
  for (const a of [e0, e1]) {
    const [x, z] = lap(28, a),
      [u, v] = lap(36, a)
    quad([x, -3, z], [u, -3, v], [u, 34, v], [x, 34, z], plaster, PLAIN, 0.34)
    quad([u, -3, v], [x, -3, z], [x, 34, z], [u, 34, v], plaster, PLAIN, 0.34)
  }
  // Square stair towers break up the outside wall.
  for (const a of [e0 + 0.24, e0 + 0.78, tau + 0.12, e1 - 0.62, e1 - 0.16]) {
    const [x, z] = lap(36, a)
    box(x, -3, z, 7, 43, 9, 0xa09498, 0x2a2350, PLAIN, 0.36)
    for (let y = 5; y < 36; y += 5.4)
      box(x + 3.5, y, z, 0.3, 1.2, 1.2, 0x9fc4e8, 0x9fc4e8, LIGHT, 0.7)
  }

  // West: the upper deck, a crescent carried on ribs above the lower seats.
  const w0 = PI - 0.86,
    w1 = PI + 0.86
  const brow: Rim = (a) => {
    const t = (a - (w0 + w1) / 2) / ((w1 - w0) / 2)
    return 23 + 19 * Math.sqrt(max(0, 1 - t * t)) ** 0.8
  }
  const upper = (r: number) => 19 + (r - 22) * 1.06
  stand(w0, w1, 22, brow, upper)
  // A red ribbon board runs along its front edge.
  shell(w0, w1, flat(22), flat(16), flat(17), 0xc2a58e, PLAIN, 0.5, true)
  shell(w0, w1, flat(21.9), flat(17), flat(19.3), 0x9c1f33, LIGHT, 0.85, true)
  shell(w0, w1, flat(21.9), flat(19.3), flat(19.7), 0xe4dcea, PLAIN, 0.6, true)
  for (let i = -2; i <= 2; i++)
    around(
      i % 2 ? "BADGERS" : "WISCONSIN",
      (w0 + w1) / 2 + i * 0.36,
      21.7,
      18.15,
      0.24,
      0xfff0dc,
    )
  shell(
    w0,
    w1,
    brow,
    (a) => upper(brow(a)) - 2,
    (a) => upper(brow(a)) + 1,
    0xa3676e,
    PLAIN,
    0.5,
  )
  for (let i = 0; i < 28; i++) {
    const a = w0 + ((w1 - w0) * i) / 28,
      b = w0 + ((w1 - w0) * (i + 1)) / 28
    const under = (a: number): [V, V] => {
      const [x, z] = lap(brow(a), a),
        [u, v] = lap(27, a)
      return [
        [x, upper(brow(a)) - 2, z],
        [u, 11, v],
      ]
    }
    const [p, q] = under(a),
      [u, v] = under(b)
    quad(u, p, q, v, 0x7a7280, PLAIN, 0.22)
    if (i % 3 === 1) {
      const [x, z] = lap(30, a)
      box(x, -3, z, 2.4, 20, 2.4, 0xa39a98, 0xa39a98, PLAIN, 0.36)
    }
  }
  // Ramps circle down behind it.
  for (let k = 0; k < 4; k++) {
    shell(
      PI - 0.6,
      PI + 0.85,
      flat(35),
      flat(k * 4),
      flat(k * 4 + 1.7),
      0xa39a98,
      PLAIN,
      0.4,
    )
    lid(PI - 0.6, PI + 0.85, flat(28), flat(35), k * 4 + 1.7, 0x6f6872, 0.24)
  }
  // Press box, south of midfield.
  const pressed = (): [number, number, number, number] => {
    const c = rand() < 0.62 ? 0xffc49d : 0x4f7fae
    return [c, c, LIGHT, c === 0x4f7fae ? 0.6 : 0.9]
  }
  box(-90.8, 32, 14, 12, 18, 58, 0xa8a2ac, 0x2a2350, WINDOWS, 0.4)
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 18; j++)
      box(-84.4, 38.6 + i * 3.9, -12 + j * 3.06, 0.5, 2.3, 2.6, ...pressed())
    box(-84.2, 41.1 + i * 3.9, 14, 1.2, 0.9, 58, 0xc2a58e, 0xc2a58e, PLAIN, 0.6)
  }
  box(-91.8, 50, 12, 8, 3, 30, 0x603c5b, 0x2a2350)
  for (const z of [-2, 6, 22])
    box(-91.8, 53, z, 1.4, 3, 1.4, 0x4a4468, 0x4a4468)
  box(-91.8, 53, 14, 0.24, 9, 0.24, 0xd7cfe6, 0xd7cfe6)

  // North: a brick arcade with nine arches under the big board.
  const n0 = north - 0.5,
    n1 = north + 0.5
  lid(n0, n1, flat(23), flat(27), 12, 0x412c4c, 0.3)
  shell(n0, n1, flat(23.05), flat(12), flat(rows(23) + 1.1), cream, PLAIN, 0.4)
  shell(n0, n1, flat(27), flat(-3), flat(12), 0xb5654f, PLAIN, 0.55)
  shell(n0, n1, flat(27.6), flat(12), flat(13.6), cream, PLAIN, 0.42)
  shell(n0, n1, flat(27.2), flat(0.4), flat(1.2), cream, PLAIN, 0.6)
  for (const a of [n0, n1]) {
    const [x, z] = lap(23, a),
      [u, v] = lap(27, a)
    quad([x, -3, z], [u, -3, v], [u, 13, v], [x, 13, z], 0xb5654f, PLAIN, 0.4)
  }
  for (let i = 0; i < 9; i++) {
    // Space the arches evenly along the wall.
    const across = -43 + i * 10.75,
      c = abs(across / (35 + 27 * 1.62)) ** (1 / 0.55),
      a = north + Math.asin(c) * Math.sign(across),
      [x, z] = lap(27.4, a),
      [u, v] = lap(27.4, a + 0.01),
      l = hypot(u - x, v - z),
      way = [(x - u) / l, (z - v) / l]
    arch(x, 0, z, 8.4, 10.6, way, cream, PLAIN, 0.8)
    arch(
      x + way[1] * -0.3,
      0,
      z + way[0] * 0.3 - 0.4,
      6.8,
      9.6,
      way,
      0xffa765,
      LIGHT,
      0.7,
    )
    for (const k of [-1.7, 1.7])
      box(x + way[0] * k, 0, z - 0.9, 0.5, 9, 0.4, 0x412c4c, 0x412c4c)
    box(x, 5, z - 0.9, 6.6, 0.5, 0.4, 0x412c4c, 0x412c4c)
  }
  // One long curved board stands on the arcade. The street side carries the
  // name and the field side the big screen.
  const back = (x: number) => -114 + (x / 33) ** 2 * 5
  const panel = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    out: number,
    rgb: number,
    kind = PLAIN,
    glow = 0.4,
  ) => {
    const n = Math.ceil((x1 - x0) / 5.5)
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n,
        b = x0 + ((x1 - x0) * (i + 1)) / n,
        p = back(a) + out,
        q = back(b) + out
      if (out < 0)
        quad([b, y0, q], [a, y0, p], [a, y1, p], [b, y1, q], rgb, kind, glow)
      else quad([a, y0, p], [b, y0, q], [b, y1, q], [a, y1, p], rgb, kind, glow)
    }
  }
  panel(-33, 33, 14.4, 32, -1.4, 0x8d8798, PLAIN, 0.42)
  panel(-33, 33, 14.4, 15, -1.5, 0x5f5870, PLAIN, 0.3)
  panel(-33, 33, 31.4, 32, -1.5, 0xc4bccb, PLAIN, 0.5)
  panel(-33, 33, 14.4, 32, 1.4, 0x211a38, PLAIN, 0.3)
  for (let i = 0; i < 12; i++) {
    const a = -33 + i * 5.5,
      b = a + 5.5
    quad(
      [a, 32, back(a) - 1.4],
      [b, 32, back(b) - 1.4],
      [b, 32, back(b) + 1.4],
      [a, 32, back(a) + 1.4],
      0x2a2350,
      PLAIN,
      0.3,
    )
    box(a + 2.75, 11.6, back(a + 2.75), 1, 3, 1, 0x412c4c)
  }
  for (const q of [-1, 1]) {
    const z = back(33)
    if (q > 0)
      quad(
        [33, 14.4, z + 1.4],
        [33, 14.4, z - 1.4],
        [33, 32, z - 1.4],
        [33, 32, z + 1.4],
        0x7d7688,
        PLAIN,
        0.36,
      )
    else
      quad(
        [-33, 14.4, z - 1.4],
        [-33, 14.4, z + 1.4],
        [-33, 32, z + 1.4],
        [-33, 32, z - 1.4],
        0x7d7688,
        PLAIN,
        0.36,
      )
  }
  const boarded = (
    text: string,
    y: number,
    px: number,
    tall: number,
    rgb: number,
    side: number,
    kind = PLAIN,
  ) =>
    spell(text, (at, row, run) => {
      const a = at * px * side,
        b = (at + run) * px * side,
        t = y + (3.5 - row) * tall
      panel(min(a, b), max(a, b), t - tall, t, side * 1.6, rgb, kind, 0.95)
    })
  boarded("HOME OF THE", 26.4, 0.4, 0.5, 0x46203a, -1)
  boarded("WISCONSIN BADGERS", 20, 0.55, 0.85, 0x46203a, -1)
  box(0, 31, -114, 9, 5.4, 2.4, 0x8d8798, 0x2a2350, PLAIN, 0.42)
  bigW(0, 33.7, -115.4, 5, 3.6, crimson)
  panel(-25, 25, 16.6, 30, 1.5, 0x8c2f44, LIGHT, 0.85)
  panel(-32, -26, 16.6, 30, 1.5, 0x3f5a94, LIGHT, 0.8)
  panel(26, 32, 16.6, 30, 1.5, 0x3f5a94, LIGHT, 0.8)
  boarded("ON WISCONSIN", 23.3, 0.62, 1.1, 0xfff0dc, 1, LIGHT)

  // South end, rebuilt in 2022: a padded wall with the players' tunnel through
  // it, loge boxes, two ribbons and a glass club under the Field House gable.
  const fan = (x: number, y: number, z: number) =>
    crowd.push(fx0 + x, ground + y * LIFT, fz + z, rand())
  for (const q of [-1, 1]) {
    box(q * 18.6, 0, 68.8, 24, 2.7, 0.8, 0xa82438, 0xe4dcea, PLAIN, 0.58)
    bold(
      q > 0 ? "WISCONSIN" : "BADGERS",
      q * 18.6,
      1.4,
      68.3,
      0.28,
      0.27,
      0xfff0dc,
    )
    // Loge boxes with wooden fronts.
    for (let r = 0; r < 3; r++) {
      const y = 2.6 + r * 1.05,
        z = 70 + r * 2.7
      box(q * 18.6, -1, z + 1.2, 24, y + 1, 2.7, 0x4a3350, 0x6c5672, PLAIN, 0.3)
      box(q * 18.6, y, z, 24, 0.95, 0.3, 0x9a6a48, 0xc2a58e, PLAIN, 0.42)
      for (let i = 0; i <= 8; i++)
        box(
          q * 18.6 - 12 + i * 3,
          y,
          z + 1.2,
          0.2,
          1.2,
          2.5,
          0x7a4f3a,
          0x9a6a48,
          PLAIN,
          0.4,
        )
      for (let i = 0; i < 26; i++)
        if (rand() < 0.7)
          fan(q * 18.6 - 11.6 + i * 0.92, y + 1.3, z + 1.2 + rand())
    }
    // Stone piers either side of the tunnel.
    box(q * 5.4, 0, 70, 2.4, 6.4, 5, 0xb49a80, 0xc2ab92, PLAIN, 0.42)
    box(q * 5.4, 6.4, 70, 2.8, 0.5, 5.4, 0xd3c0aa, 0xd3c0aa, PLAIN, 0.5)
    // Banks of rows shown from the side.
    const side: V[] = [
      [q * 30.6, -2, 69],
      [q * 30.6, -2, 97],
      [q * 30.6, 13, 97],
      [q * 30.6, 2.6, 69],
    ]
    if (q > 0) side.reverse()
    quad(side[0], side[1], side[2], side[3], sand, PLAIN, 0.36)
  }
  box(0, 4.5, 70, 8.4, 2, 5, 0xb49a80, 0xc2ab92, PLAIN, 0.42)
  bold("VICTORY HALL", 0, 5.5, 67.4, 0.115, 0.15, 0xffe3b0)
  box(0, 0, 72.4, 8.4, 4.5, 0.4, 0x2b1d38)
  box(0, 0.4, 72.1, 3.4, 3.2, 0.2, 0xffb27a, 0xffb27a, LIGHT, 0.8)
  for (const u of [-3.4, 3.4])
    box(u, 0.6, 72, 0.5, 3, 0.2, 0xe0384a, 0xe0384a, LIGHT, 0.9)
  const ribbon = (y: number, z: number, h: number, x = 0, w = 61.4) => {
    box(x, y, z, w, h, 0.5, 0x9c1f33, 0xe4dcea, LIGHT, 0.88)
    box(x, y + h, z, w, 0.22, 0.6, 0xe4dcea, 0xe4dcea, PLAIN, 0.6)
  }
  ribbon(5.7, 78.6, 1.8)
  for (const u of [-20, 0, 20])
    bold(u ? "WISCONSIN" : "ON WISCONSIN", u, 6.6, 78.3, 0.2, 0.18, 0xfff0dc)
  const bank = (z: number) => 7.4 + (z - 79) * 0.31
  for (let r = 0; r < 9; r++) {
    const z = 79 + r * 2
    quad(
      [-30.6, bank(z), z],
      [-30.6, bank(z + 2), z + 2],
      [30.6, bank(z + 2), z + 2],
      [30.6, bank(z), z],
      concrete[r % 2],
      PLAIN,
      0.26,
    )
    for (const k of [0, 1])
      for (let i = 0; i < 66; i++) {
        const u = -30.3 + (i + rand() * 0.6) * 0.92
        if (abs(((u + 45) % 10) - 5) < 0.6 || rand() > 0.88) continue
        fan(u, bank(z + k) + 0.9, z + k)
      }
  }
  for (let u = -30; u <= 30; u += 10)
    for (let z = 79; z < 97; z += 1)
      quad(
        [u - 0.5, bank(z) + 0.16, z],
        [u - 0.5, bank(z) + 0.16, z + 0.6],
        [u + 0.5, bank(z) + 0.16, z + 0.6],
        [u + 0.5, bank(z) + 0.16, z],
        0xa79cb2,
        PLAIN,
        0.34,
      )
  // The club, its terrace and the second ribbon.
  box(0, -2, 104, 61.4, 16.9, 14, sand, 0x4a3350, PLAIN, 0.38)
  for (let i = 0; i < 20; i++) {
    const u = -29 + i * 3.05
    box(
      u,
      13.1,
      96.9,
      2.7,
      1.8,
      0.2,
      i % 4 === 2 ? 0x4f7fae : 0xffb27a,
      0,
      LIGHT,
      i % 4 === 2 ? 0.6 : 0.85,
    )
    box(u + 1.5, 13, 96.8, 0.3, 4.2, 0.4, 0xc2a58e, 0xc2a58e, PLAIN, 0.5)
    for (let j = 0; j < 4; j++)
      if (rand() < 0.75) fan(u - 1.2 + j * 0.8, 16, 98 + rand() * 2)
  }
  box(0, 14.9, 98, 61.4, 0.5, 3, 0xc2a58e, 0xc2a58e, PLAIN, 0.5)
  box(0, 15, 103.6, 61.4, 2.4, 0.3, 0xe0985e, 0, LIGHT, 0.5)
  box(0, 17.2, 101, 61.4, 0.5, 8.6, 0x412c4c, 0x4a4468, PLAIN, 0.34)
  for (const q of [-1, 1]) {
    ribbon(17.2, 96.6, 1.5, q * 18.2, 25)
    bold("WISCONSIN", q * 18.2, 17.95, 96.3, 0.2, 0.16, 0xfff0dc)
  }
  box(0, 16.6, 96.7, 10.4, 3, 0.8, 0x211a38)
  box(0, 16.9, 96.2, 9.6, 2.4, 0.2, 0x3a2350, 0x3a2350, LIGHT, 0.7)
  bold("BADGERS", 0, 18.1, 96, 0.2, 0.22, 0xffe3b0)
  box(41, -2, 96, 18, 9, 30, sand, 0x412c4c, WINDOWS, 0.36)
  box(-41, -2, 96, 18, 7, 26, sand, 0x412c4c, WINDOWS, 0.36)
  // The video board stands where the suites meet the Field House.
  place(fx0 + 47, fz + 104, -0.44, ground)
  box(0, -2, 0, 38, 35, 7, 0x3a2f4e, 0x2a2350, PLAIN, 0.34)
  for (let y = 1; y < 19; y += 3) box(0, y, -3.6, 38, 0.4, 0.3, 0x5a4a66)
  box(0, 19, -3.8, 32, 12.4, 0.6, 0x201a41)
  // jets.ts puts the score on it.
  box(0, 19.6, -4.2, 30.6, 11.2, 0.3, 0x2a0a14, 0x2a0a14, LIGHT, 0.5)

  // Wisconsin Field House: tawny brick under a great red gable.
  place(fx0, 678, 0, ground)
  box(0, -2, 0, 58, 19, 68, sand, slate, PLAIN, 0.42)
  gable(0, 17, 0, 64, 15.4, 71, 0xb0483f, false, 0xa87a5c, 0.42, 0.62)
  box(0, 16.4, 0, 61, 1, 70, 0xcdb79f, 0xa84a48, PLAIN, 0.55)
  // Stone coping steps up the gable, over recessed brick panels.
  for (const q of [-1, 1])
    for (let i = 0; i < 16; i++) {
      const x = q * (31 - i * 2),
        y = 17 + ((32 - abs(x)) / 32) * 15.4
      box(x, y - 0.7, -35.7, 2.1, 1.3, 0.7, 0xcdb79f, 0xd8c6b0, PLAIN, 0.55)
    }
  for (const [u, h] of [
    [-19, 3],
    [-14.4, 5.2],
    [14.4, 5.2],
    [19, 3],
  ]) {
    box(u, 18.2, -35.7, 3.4, h, 0.2, 0x7d5544, 0x7d5544, PLAIN, 0.34)
    box(u, 18, -35.8, 3.8, 0.3, 0.4, 0xcdb79f, 0xcdb79f, PLAIN, 0.5)
  }
  for (let i = -3; i <= 3; i++) {
    arch(i * 7.6, 3, -34.3, 4.4, 10.4, NORTH)
    for (const [x, way] of [
      [29.3, EAST],
      [-29.3, WEST],
    ] as [number, number[]][])
      arch(x, 2, i * 9 - 6, 4.8, 11, way)
  }
  for (const q of [-8.8, 8.8]) arch(q, 18.4, -35.8, 2.6, 5.4, NORTH)
  // The lit medallion.
  for (const [r, h, rgb, z] of [
    [4.5, 4, 0xcdb79f, -35.8],
    [4, 3.5, 0xfff0dc, -36],
  ])
    face(
      Array.from({ length: 20 }, (_, i) =>
        move([-cos((i / 20) * tau) * r, 24 + sin((i / 20) * tau) * h, z]),
      ),
      rgb,
      LIGHT,
      0.95,
      [],
      0,
    )
  bigW(0, 24, -36.2, 6, 4.4, crimson)
  for (let i = -2; i <= 2; i++)
    box(0, 31.4, i * 14, 3, 2, 5, 0x603c5b, 0x412c4c)

  // Floodlights sit on the rooflines rather than on poles.
  const beams: V[] = []
  place(fx0, fz, 0, ground)
  for (const a of [e0 + 0.32, e1 - 0.32]) {
    const [x, z] = lap(29, a)
    box(x, 35, z, 2.6, 5, 17, 0xfee9bd, 0xfee9bd, LIGHT, 1)
    beams.push([fx0 + x, ground + 38 * LIFT, fz + z])
  }
  for (const z of [-26, 52]) {
    box(-91.6, z < 0 ? 40 : 46, z, 2.6, 5, 15, 0xfee9bd, 0xfee9bd, LIGHT, 1)
    beams.push([fx0 - 91.6, ground + 46 * LIFT, fz + z])
  }

  // Trees become painted sprites.
  const kept: number[] = []
  const clear: [number, number, number][] = [
    [-1960, -185, 62],
    [-1663, -116, 34],
    [-1666, -190, 46],
    [-1598, -70, 30],
    [-1262, -232, 30],
    [-1974, -112, 38],
    [-1625, -172, 32],
    [-1238, -168, 46],
    [-1300, -170, 42],
    [-1256, -214, 40],
    [-1210, -214, 34],
    [-1300, -212, 30],
    [-1158, -177, 34],
    [-1105, -170, 40],
    [-1392, 4, 26],
    [-1380, -128, 32],
    [-1547, -12, 20],
    [-1526, -112, 20],
    [-1588, -70, 26],
    [fx0, fz, 124],
    [fx0, 672, 48],
    [-2200, 422, 58],
    [-1849, -100, 32],
  ]
  for (let i = 0; i < treeCount; i++, at += 6) {
    const x = view.getInt16(at, true) / 4,
      z = view.getInt16(at + 2, true) / 4
    if (
      x > WEST_END - 6 &&
      x < EAST_END + 6 &&
      z > middle(x) - 17 &&
      z < middle(x) + 24
    )
      continue
    if (onRoute(x, z) || onRandall(x, z) || inAirway(x, z)) continue
    if (onLangdon(x, z) || onWest(x, z) || onBakke(x, z)) continue
    if (onDorm(x, z) || inYard(x, z) || onPromenade(x, z, 1)) continue
    if (inMorgridge(x, z) || (x > -1970 && x < -1760 && z > 235 && z < 292))
      continue
    if (clear.some(([a, b, r]) => hypot(x - a, z - b) < r)) continue
    if (openHere(x, z) || onPoint(x - POINT[0], z - POINT[1])) continue
    const pine = view.getUint8(at + 5)
    kept.push(
      x,
      height(x, z) - 0.6,
      z,
      (view.getUint8(at + 4) / 10) * 1.45,
      pine ? floor(rand() * 3) : 3 + floor(rand() * 5),
    )
  }
  for (const [x, z, tall, tile] of oaks)
    if (!inAirway(x, z)) kept.push(x, height(x, z) - 0.4, z, tall * 1.45, tile)
  // Picnic Point has woods of its own.
  for (const t of grove()) {
    const x = t.x + POINT[0],
      z = t.z + POINT[1],
      y = height(x, z)
    if (y > 1.7) kept.push(x, y - 0.4, z, t.tall, t.kind)
  }
  for (const p of spots) kept.push(p.x, p.y, p.z, p.size, p.tile)
  // A few people out on the hill and the terrace.
  for (let i = 0; i < 90; i++) {
    const t = rand(),
      hill = i < 40
    const x = hill ? -1580 + t * 180 : -1314 + t * 122,
      z = hill ? -70 + (rand() - 0.5) * 46 : -216 - rand() * 32
    kept.push(
      x,
      hill ? height(x, z) : deck + 1,
      z,
      2.9,
      [88, 92, 96, 116, 120][i % 5] + 0.04 + rand() * 0.9,
    )
  }
  buildAvenue(kit)
  buildStreet(kit)
  buildTowers(kit, face, cap, plans)
  buildTaverns(kit, face, cap, plans)
  buildStorefronts(kit, plans, [OLIV])
  buildMall(kit)
  buildRandall(kit, fx0, ground, fz)
  // The ground is dug out around the football field, so a concourse carries on
  // from the turf, under the stands and out to the lawn.
  reset()
  {
    const turf = height(-2322, 521) + 0.72,
      top = (x: number, z: number) => {
        const d = hypot(max(0, abs(x + 2322) - 32), max(0, abs(z - 521) - 60)),
          t = min(1, d / 34)
        return turf + (height(x, z) + 0.12 - turf) * t
      }
    for (let i = 0; i < 38; i++)
      for (let j = 0; j < 50; j++) {
        const x = -2398 + i * 4,
          z = 421 + j * 4
        if (abs(x + 2320) < 26 && abs(z - 519) < 54) continue
        const p = (u: number, v: number): V => [u, top(u, v) / LIFT, v]
        quad(p(x, z + 4), p(x + 4, z + 4), p(x + 4, z), p(x, z), 0x7d7288, PAVE)
      }
  }
  // The roofs nobody else has put anything on, which scripts/roofs finds.
  reset()
  const furnish = rooftop(kit, within)
  bare.forEach(([y, ...at], i) => {
    const p = at.flatMap((x, j): [number, number][] =>
        j % 2 ? [] : [[x, at[j + 1]]],
      ),
      f = boxOf(p)
    if (ramps.some((r) => within(r, f.x, f.z))) return
    furnish(
      p,
      y / LIFT + 0.04,
      f,
      abs(areaOf(p)),
      (y - height(f.x, f.z)) / LIFT,
      ((i * 0.618) % 1) + 0.01,
    )
  })
  buildHill(kit)
  buildKohl(kit, face, cap)
  buildMonona(kit)
  buildLangdon(kit)
  buildWest(kit)
  buildDorm(kit)
  buildFields(kit)
  buildHalls(kit, plans)
  buildOld(kit)
  buildGarden(kit)
  buildBoards(kit)
  buildBakke(kit)
  buildMorgridge(kit)
  buildOrchard(kit)
  buildRails(kit, map.ways ?? [])
  buildDetails(kit)
  buildEntries(kit)
  buildKiosks(kit)
  buildCorners(kit, kept)
  buildShore(kit)
  const works = builder(kit, face, cap)
  buildMosse(kit, works)
  buildAcademy(works)
  buildCamp(kit, works, ground)
  buildWaterfront(kit)
  buildFurniture(kit)
  buildVerge(kit)
  // Drop whatever a neighbor hides, and brick up the windows it cuts through.
  // A list made for another version of the city is left alone.
  if (tidy && tidy[0] === corners) {
    const gone = new Uint8Array(tidy[0]),
      n = tidy[1],
      m = n + tidy[2],
      h = m + tidy[3]
    for (let i = 0; i < n; i++) gone[tidy[4 + i]] = 1
    // Two walls in one plane flicker, so the smaller comes forward a little.
    for (let i = n; i < m; i++)
      for (let j = tidy[4 + i] * 3; j < tidy[4 + i] * 3 + 12; j++)
        pos[j] += (nor[floor(j / 3) * 4 + (j % 3)] / 127) * 0.03
    // Foundations reach down to the grass on every side.
    for (let i = m; i < h; i++) {
      const v = tidy[4 + i] * 3,
        foot = min(pos[v + 1], pos[v + 4], pos[v + 7], pos[v + 10])
      for (let j = v; j < v + 12; j += 3)
        if (pos[j + 1] < foot + 0.05)
          pos[j + 1] = min(foot, height(pos[j], pos[j + 2]) - 0.6)
    }
    const keep = (list: number[] | Uint32Array, count: number) => {
      let to = 0
      for (let i = 0; i < count; i += 3) {
        if (gone[min(list[i], list[i + 1], list[i + 2])]) continue
        list[to++] = list[i]
        list[to++] = list[i + 1]
        list[to++] = list[i + 2]
      }
      return to
    }
    joins = keep(idx, joins)
    fits.wide.length = keep(fits.wide, fits.wide.length)
    fits.tall.length = keep(fits.tall, fits.tall.length)
    for (let i = 4 + h; i < tidy.length && tidy[i] >= 0; i += 3) {
      const v = tidy[i],
        u0 = min(uv[v * 2], uv[v * 2 + 2]),
        wide = abs(uv[v * 2] - uv[v * 2 + 2]),
        foot = uv[v * 2 + 1],
        high = uv[v * 2 + 5] - foot,
        turned = uv[v * 2] > uv[v * 2 + 2]
      // Corners run a, b along the foot of the wall, then c, d along the top.
      const at = (u: number, y: number): V => {
        const t = turned ? 1 - (u - u0) / wide : (u - u0) / wide,
          p = (k: number) =>
            pos[v * 3 + k] + (pos[v * 3 + 3 + k] - pos[v * 3 + k]) * t
        return [
          p(0) + (nor[v * 4] / 127) * 0.04,
          p(1) + (pos[v * 3 + 7] - pos[v * 3 + 4]) * ((y - foot) / high),
          p(2) + (nor[v * 4 + 2] / 127) * 0.04,
        ]
      }
      // The campus halls have a blank wall of each kind. See weave.
      const kind = floor((u0 + 0.01) / SPAN),
        skin = (kind > 11 ? kind - ((kind - 12) % 8) + 6 : kind) * SPAN
      const a = u0 + tidy[i + 1] * PANE + PANE * 0.16,
        b = a + PANE * 0.76,
        y0 = tidy[i + 2] * STOREY + STOREY * 0.2,
        y1 = y0 + STOREY * 0.62,
        [l, r] = turned ? [b, a] : [a, b]
      face(
        [at(l, y0), at(r, y0), at(r, y1), at(l, y1)],
        (col[v * 4] << 16) | (col[v * 4 + 1] << 8) | col[v * 4 + 2],
        WINDOWS,
        col[v * 4 + 3] / 255,
        // Too near the ground for a window, so all it gets is brick.
        [skin + 0.1, 0.4, skin + 2.4, 0.4, skin + 2.4, 1.38, skin + 0.1, 1.38],
        0,
      )
    }
  }
  // After the tidying, which counts corners.
  buildYards(kit)
  // And what scripts/tidy/flicker.mjs found lying in the same place as something
  // else, a hair further out.
  const apart = tidy ? tidy.indexOf(-1) : -1
  if (tidy && apart > 0 && tidy[apart + 1] === corners) {
    const soft = tidy.indexOf(-1, apart + 1)
    for (let i = apart + 2; i < soft; i += 3)
      for (let v = tidy[i]; v < tidy[i] + tidy[i + 1]; v++)
        for (let k = 0; k < 3; k++)
          pos[v * 3 + k] += (nor[v * 4 + k] / 127) * (tidy[i + 2] / 1000)
    // The ground goes down a little where it came up through a walk.
    for (let i = soft + 1; i < tidy.length; i += 2)
      gp[tidy[i] * 3 + 1] -= tidy[i + 1] / 1000
  }
  const position = pos.slice(0, corners * 3),
    kinds = fx.slice(0, corners * 4),
    ground3 = new Float32Array(gp),
    land = sortCells(position, idx.slice(0, joins), kinds, 30, true),
    soil = sortCells(ground3, new Uint32Array(gi), null, 240),
    [wide, tall] = [fits.wide, fits.tall].map((f) =>
      sortCells(position, new Uint32Array(f), kinds, 60),
    )
  // Trees and signs that ended up standing in a road.
  const inRoad = [
    // And ones that hid a door or a statue.
    [-1198, -143],
    [-106, -8],
    [-97, -8],
    [-98, 9],
    [-598, -18.4],
    [-1335.6, -174],
    [-1335.6, -122],
    [-1315.8, -121.9],
    [-2922.1, -192.3],
    [-571.8, -400.3],
    [-501.5, -332.6],
    [-628.7, -350.6],
    [-715.8, -265.7],
    [-889.1, -170.7],
    [-910, -168.5],
    [-912.6, -68.7],
    [-2584, -350],
    [-2331, -262],
  ]
  let clearOf = 0
  for (let i = 0; i < kept.length; i += 5) {
    if (inRoad.some(([x, z]) => hypot(kept[i] - x, kept[i + 2] - z) < 0.9))
      continue
    if (onTracks(kept[i], kept[i + 2])) continue
    if (onMonona(kept[i], kept[i + 2])) continue
    for (let k = 0; k < 5; k++) kept[clearOf + k] = kept[i + k]
    clearOf += 5
  }
  kept.length = clearOf
  return {
    position,
    normal: nor.slice(0, corners * 4),
    color: col.slice(0, corners * 4),
    uv: uv.slice(0, corners * 2),
    fx: kinds,
    index: land.index,
    cells: land.cells,
    keys: land.keys,
    corners,
    wideIndex: wide.index,
    wideCells: wide.cells,
    tallIndex: tall.index,
    tallCells: tall.cells,
    ground: ground3,
    finer,
    fine: new Float32Array(fine),
    groundIndex: soil.index,
    groundCells: soil.cells,
    sprites: new Float32Array(kept),
    crowd: new Float32Array(crowd),
    beams,
    stadium: [fx0, ground, fz] as V,
    height,
  }
}
