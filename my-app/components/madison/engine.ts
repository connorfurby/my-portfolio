// Paints the campus in the style of the opening skyline. The scene is drawn at
// the same pixel scale, roof edges get a one-pixel highlight, haze separates it
// into flat layers, and every colour snaps to the skyline's own palette.
import { foldGlsl, jointed } from "./joints"
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  ColorManagement,
  Data3DTexture,
  DataTexture,
  DepthTexture,
  DoubleSide,
  FrontSide,
  DynamicDrawUsage,
  Frustum,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearSRGBColorSpace,
  LineSegments,
  Matrix4,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  RepeatWrapping,
  RGBAFormat,
  RedFormat,
  Scene,
  ShaderMaterial,
  Sphere,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  CustomBlending,
  OneFactor,
  SrcColorFactor,
  ZeroFactor,
} from "three"
import { network, point, walkers } from "./roads"
import { happenings, shoreline } from "./happenings"
import { hire, patrol, type Put } from "./patrol"
import { perch, underfoot } from "./underfoot"
import { gulper, gulpHead, gulpUniforms } from "./gulp"
import { drawLeaves, drawWood, habits, wood } from "./grow"
import { pickCells, sortCells, STRIDE, WALLS } from "./cells"
import { buildCampus, LIFT, MAP, terrain } from "./campus"
import {
  ACTORS,
  buildLiberty,
  cast,
  garland,
  K,
  paintLife,
  person,
  ration,
  ROWS,
  traffic,
} from "./life"
import {
  people as people_,
  bus as metro,
  type Form,
  formOf,
  forms,
  traffic as makes,
} from "./forms"
import { flora } from "./flora"
import { room } from "./morgridge"
import { carways, saucers } from "./wonders"
import { buildSaucer, domeLines } from "./visitors"
import { solid as walls_ } from "./solid"
import { type Cart, manners, spread } from "./manners"
import { sightlines } from "./sight"
import { lamplight } from "./lamplight"
import { thicket } from "./thicket"
import { meadow } from "./meadow"
import { wisps } from "./wisps"
import { herds } from "./herd"
import { lampVertex, signals } from "./signals"
import { start, used, type Head } from "./files"
import { buildRegion, REACH } from "./region"
import { reach as along } from "./progress"
import {
  COLS,
  LINES,
  paintGround,
  readPaved,
  readStreets,
  replant,
  TRAIL,
} from "./streets"
import { ENTRY, WINDOW } from "./dorm"
import { palette } from "./palette"
import { levelRoads } from "./level"
import { beds } from "./rails"
import { around, floorAt, passing, reading, takes, when } from "./drive"
import { ASPECT, boards, TALL } from "./spots"
export { reading, takes }
import { CATCH, game } from "./football"
import { buildSerpent } from "./serpent"
import type { Ear } from "./sound"
import { buildBoard, buildJets } from "./jets"
import { current, prints, styles, type Theme } from "./themes"

const { sin, cos, min, max, PI, round, floor, abs, hypot } = Math
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v))

// Clustered from public/madison.png, plus a few Wisconsin colours.

type Key = {
  at: number
  pos: [number, number, number]
  aim: [number, number, number]
  sun: number // compass bearing of the sun
  low: number // sun height as a share of the frame
  night: number
  fov: number
}
// One flight per chapter. Each picks up roughly where the last one landed.
// Metres from the Capitol. Scroll position chooses the point on the path.
// Through the doors of the Bakke, and either end of the party at 237.
const doors = when("skills", -2965, -250),
  // Swenson House, from the front door to the window.
  home = [when("skills", ...ENTRY), when("skills", WINDOW.x, WINDOW.z)],
  // Inside Morgridge Hall, from the glass doors to the ones on Orchard.
  within = [when("work", ...room(64, 11)), when("work", ...room(1, 56), 0.6)],
  party = [when("skills", -757, -157), when("skills", -795, -124)]
const dusk = when("skills", -1640, -142)
const legs: Record<string, Key[]> = {
  work: takes.work.keys,
  skills: takes.skills.keys,
  contact: takes.contact.keys,
  home: [
    {
      at: 0,
      pos: [560, 22, 1640],
      aim: [-236, 128, 80],
      sun: 341,
      low: 0.2,
      night: 0,
      fov: 17,
    },
    {
      at: 0.12,
      pos: [548, 24, 1600],
      aim: [-230, 126, 78],
      sun: 341,
      low: 0.2,
      night: 0,
      fov: 17,
    },
    {
      at: 0.5,
      pos: [440, 96, 800],
      aim: [-10, 96, 0],
      sun: 328,
      low: 0.2,
      night: 0.04,
      fov: 25,
    },
    {
      at: 0.8,
      pos: [350, 132, 250],
      aim: [-20, 104, -20],
      sun: 300,
      low: 0.2,
      night: 0.08,
      fov: 33,
    },
    {
      at: 1,
      pos: [330, 176, 20],
      aim: [-200, 78, -16],
      sun: 276,
      low: 0.2,
      night: 0.1,
      fov: 34,
    },
  ],
}
export type LegName = keyof typeof legs
const flat = (k: Key) => [...k.pos, ...k.aim, k.sun, k.low, k.night, k.fov]
const table = (route: Key[]) => {
  const rows = route.map(flat)
  const slope = rows.map((row, i) =>
    row.map((_, j) =>
      !i || i === rows.length - 1
        ? 0
        : ((rows[i + 1][j] - rows[i - 1][j]) /
            (route[i + 1].at - route[i - 1].at)) *
          (route.length > 20 ? 1 : 0.95),
    ),
  )
  return { route, rows, slope }
}
const tables = Object.fromEntries(
  Object.entries(legs).map(([name, route]) => [name, table(route)]),
)
// The opening shot and the first take are one unbroken move, so the camera
// never rests between them. The take is many times longer than the hero, so
// its share of the table is stretched to match how far each one scrolls.
let stretch = 0
export function join(ratio: number) {
  if (abs(ratio - stretch) < 0.01) return
  stretch = ratio
  tables.opening = table([
    ...legs.home.slice(0, -1),
    ...legs.work.map((k) => ({ ...k, at: 1 + k.at * ratio })),
  ])
}
join(12)
export function sample(name: string, p: number) {
  if (name === "home" || name === "work") {
    if (name === "work") p = 1 + p * stretch
    name = "opening"
  }
  const { route, rows, slope } = tables[name]
  // The keys are close together, so search by halves.
  let i = 0,
    j = route.length - 1
  while (j - i > 1) {
    const m = (i + j) >> 1
    if (route[m].at < p) i = m
    else j = m
  }
  const span = route[i + 1].at - route[i].at,
    t = clamp((p - route[i].at) / span),
    b = t * t,
    c = b * t
  return rows[i].map(
    (v, j) =>
      v * (2 * c - 3 * b + 1) +
      rows[i + 1][j] * (3 * b - 2 * c) +
      span * (slope[i][j] * (c - 2 * b + t) + slope[i + 1][j] * (c - b)),
  )
}
// Which sign is up. The last one waits for the catch.
export function sign(name: string, p: number) {
  if (
    name === "work" &&
    played(p) > CATCH + 0.01 &&
    p < takes.work.stays.honors[0] - 1.1 / takes.work.screens
  )
    return -2
  return passing(name, p)
}
// The snap comes as the camera clears the north stands.
const rim = when("work", -2322, 432, 0.8),
  kickoff = when("work", -2322, 474, 0.8),
  whistle = when("work", -2319, 545, 0.8)
export const played = (p: number) => (p - kickoff) / (whistle - kickoff)

// ------------------------------------------------------------- painted parts
const rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
function painter(w: number, h: number, seed: number) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext("2d")!
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h)))
  }
  return { canvas, c, rand, box, int: (n: number) => floor(rand() * n) }
}
function pixels(canvas: HTMLCanvasElement) {
  const t = new CanvasTexture(canvas)
  t.magFilter = t.minFilter = NearestFilter
  t.generateMipmaps = false
  return t
}
// Stars and clouds are placed around the sun just as they are in the print.
const SKY_W = 2048,
  SKY_H = 400
function paintSky() {
  const { canvas, box, rand, int } = painter(SKY_W, SKY_H, 499)
  const mid = SKY_W / 2
  for (let i = 0; i < 1500; i++) {
    const x = int(SKY_W),
      y = int(270)
    if (y > int(326) + 55) continue
    const a = 0.15 + rand() * 0.75
    box(x, y, 1, 1, `rgba(255,231,239,${a})`)
    if (i % 32 === 0) {
      box(x - 2, y, 5, 1, `rgba(255,231,239,${a * 0.8})`)
      box(x, y - 2, 1, 5, `rgba(255,231,239,${a * 0.8})`)
    }
  }
  function cloud(
    x: number,
    y: number,
    w: number,
    h: number,
    base: string,
    rim: string,
  ) {
    x += mid - 722
    for (let i = 0; i < 36; i++) {
      const dx = int(w),
        dy = round((1 - abs(dx / w - 0.5) * 2) * h * rand()),
        r = 4 + int(w / 4)
      box(x + dx, y - dy - 1, r, 2, rim)
      box(x + dx - 4, y - dy + 1, r + 9, dy + 1, base)
    }
    for (let i = 0; i < 17; i++)
      box(x + int(w * 1.36) - w * 0.1, y + int(8), int(w * 0.26), 1, base)
  }
  cloud(829, 181, 180, 42, "#653980", "#ae568d")
  cloud(778, 189, 138, 16, "#a5508b", "#eb7990")
  cloud(499, 225, 122, 16, "#8b4988", "#ce648d")
  cloud(878, 251, 110, 51, "#ad507c", "#ff9784")
  cloud(527, 271, 116, 10, "#eb777e", "#ffb580")
  cloud(767, 265, 109, 7, "#f47e7a", "#ffb880")
  cloud(31, 263, 235, 60, "#332858", "#60437d")
  cloud(324, 295, 147, 26, "#65326b", "#9b4b80")
  cloud(1080, 236, 210, 48, "#533569", "#924f7b")
  cloud(1290, 290, 190, 30, "#412f68", "#74477a")
  cloud(-240, 220, 240, 52, "#2a2153", "#533569")
  cloud(-120, 304, 160, 20, "#412c4c", "#74477a")
  cloud(1460, 200, 230, 44, "#2a2153", "#533569")
  for (let i = 0; i < 60; i++)
    box(
      mid - 340 + int(700),
      202 + int(118),
      5 + int(48),
      1,
      "rgba(255,180,147,.34)",
    )
  return pixels(canvas)
}
// One more row than life.ts asks for, for the trees in winter.
const LINES_ = ROWS + 1
const TILE_W = 64,
  TILE_H = 80
function paintSprites() {
  const { canvas, c, box, rand } = painter(TILE_W * 8, TILE_H * LINES_, 77)
  const tile = (n: number, draw: (x: number, y: number) => void) =>
    draw((n % 8) * TILE_W + TILE_W / 2, floor(n / 8) * TILE_H + TILE_H)
  for (let n = 0; n < 3; n++)
    tile(n, (x, y) => {
      const h = [77, 71, 74][n]
      box(x - 1, y - h, 3, h, "#11102a")
      for (let j = 3; j < h - 2; j++) {
        const w = j * (0.15 + rand() * 0.17) * (j % 8 < 2 ? 0.62 : 1)
        box(x - w, y - h + j, 2 * w + 1, 2, j % 9 < 6 ? "#11102a" : "#18163c")
        if (j % 4 === 0)
          box(
            x - w,
            y - h + j,
            w * 0.7,
            1,
            ["#2a2153", "#302242", "#231d4b"][n],
          )
      }
    })
  const crowns = [
    ["#18163c", "#231a37", "#362450", "#533569"],
    ["#231a37", "#412c4c", "#8c2f44", "#b84a41"],
    ["#231a37", "#603c5b", "#b84a41", "#e87a45"],
    ["#11102a", "#201a41", "#302242", "#442c5a"],
    ["#302242", "#72455f", "#cc9175", "#ffc49d"],
  ]
  // Bare ones go in a row of their own at the bottom, for the winter.
  crowns.forEach((tones, n) => {
    const limbs = wood(habits[n], rand)
    tile(3 + n, (x, y) => {
      drawWood(limbs, x, y, box, "#0a0a2e", "#1c1c5a")
      drawLeaves(limbs, habits[n], x, y, box, tones, rand)
    })
    tile(ROWS * 8 + n, (x, y) =>
      drawWood(limbs, x, y, box, "#0a0a2e", "#1c1c5a"),
    )
  })
  // Props are drawn on a coarser grid.
  c.scale(2, 2)
  const prop = (n: number, draw: (x: number, y: number) => void) =>
    draw((n % 8) * 32 + 16, floor(n / 8) * 40 + 40)
  // The sunburst chairs.
  ;[
    ["#ffc531", "#cc9175", "#ffdaab"],
    ["#f9772f", "#b84a41", "#ffb284"],
    ["#3f8a5e", "#1d3a40", "#5fae72"],
  ].forEach(([base, dark, lite], n) =>
    prop(8 + n, (x, y) => {
      const hub = y - 16
      for (let j = -15; j <= 4; j++)
        for (let i = -14; i <= 14; i++) {
          const r = hypot(i, j),
            a = Math.atan2(i, -j)
          if (abs(a) > 1.8 || r > 14.4) continue
          const k = (a / 1.8) * 4.5
          if (r > 12.2 || r < 3.6 || abs(k - round(k)) * r * 0.42 < 0.62)
            box(x + i, hub + j, 1, 1, i + j < -4 ? lite : base)
        }
      box(x - 11, y - 11, 22, 4, base)
      box(x - 11, y - 8, 22, 1, dark)
      box(x - 9, y - 7, 2, 7, dark)
      box(x + 7, y - 7, 2, 7, dark)
      box(x - 4, y - 7, 2, 5, dark)
      box(x + 3, y - 7, 2, 5, dark)
    }),
  )
  prop(11, (x, y) => {
    box(x - 1, y - 14, 2, 14, "#2a2153")
    box(x - 13, y - 16, 26, 2, "#fee9bd")
    box(x - 13, y - 14, 26, 1, "#a3676e")
    box(x - 4, y - 21, 3, 5, "#e0384a")
    box(x + 3, y - 20, 3, 4, "#ffc49d")
  })
  ;["#b8283a", "#ffdaab", "#533569"].forEach((coat, n) =>
    prop(12 + n, (x, y) => {
      box(x - 3, y - 9, 3, 9, "#18163c")
      box(x + 1, y - 9, 3, 9, "#18163c")
      box(x - 5, y - 24, 10, 15, coat)
      box(x - 6, y - 22, 2, 11, coat)
      box(x + 4, y - 22, 2, 11, coat)
      box(x - 3, y - 32, 7, 8, "#ffb284")
      box(x - 4, y - 34, 9, 4, n === 1 ? "#b8283a" : "#302242")
    }),
  )
  // The regatta from the opening scene.
  for (let n = 0; n < 2; n++)
    prop(16 + n, (x, y) => {
      box(x, y - 36, 1, 32, "#201a41")
      for (let k = 0; k < 28; k++) {
        box(
          x - 1 - k * 0.48,
          y - 34 + k,
          k * 0.48,
          1,
          n ? "#ffc49d" : "#ffdaab",
        )
        if (k > 6)
          box(x + 2, y - 34 + k, (k - 6) * 0.52, 1, n ? "#e97b8a" : "#f58c79")
      }
      box(x + 1, y - 37, 5, 2, "#e0384a")
      box(x - 14, y - 5, 28, 2, "#151332")
      box(x - 11, y - 3, 22, 2, "#11102a")
    })
  const fine = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(
      round(x * 2) / 2,
      round(y * 2) / 2,
      max(0.5, round(w * 2) / 2),
      max(0.5, round(h * 2) / 2),
    )
  }
  paintLife(prop, box, fine)
  return pixels(canvas)
}
// Every tone the theme can reach, plus the skyline's own inks in its light.
function inks(theme: Theme) {
  if (theme.id === "dusk") return palette.map(rgb)
  const mix = (a: number[], b: number[], k: number) =>
      a.map((v, i) => v + (b[i] - v) * k),
    lit = (c: number[], k = 1) =>
      c.map((v, i) => min(255, v * theme.gain[i] * k)),
    list = palette.map(rgb),
    grad = theme.grad.map(rgb)
  grad.forEach((c, i) => {
    list.push(c)
    if (i) for (const k of [0.25, 0.5, 0.75]) list.push(mix(grad[i - 1], c, k))
  })
  for (const h of palette.slice(0, 40)) list.push(lit(rgb(h)))
  // What stone, tar, brick, wood and lawns come out as in the shade, so none of
  // them has to borrow a violet.
  if (!theme.style)
    for (const h of [
      "#262834 #343642 #444652 #565862 #6a6a72 #807e82 #969496 #b0adac",
      "#483e3a #685a50 #8c7a6a #b09c86 #cebca4",
      "#223a28 #304e32 #42643c #5c824a",
      "#60322c #804234 #a05842 #be7458",
    ]
      .join(" ")
      .split(" "))
      list.push(rgb(h))
  const { leafA, leafB, waterA, waterB, snowC, haze, earth, grass, road } =
    theme
  for (const h of [
    leafA,
    leafB,
    waterA,
    waterB,
    snowC,
    haze,
    earth,
    grass,
    road,
  ])
    for (const k of [0.62, 0.82, 1, 1.18])
      list.push(rgb(h).map((v) => min(255, v * k)))
  for (const [a, b] of [
    [waterA, waterB],
    [leafA, leafB],
    [theme.cloudA, theme.cloudB],
  ])
    for (const k of [0, 0.33, 0.66, 1]) list.push(mix(rgb(a), rgb(b), k))
  for (const h of [
    theme.glint,
    theme.rim,
    theme.sunA,
    theme.sunB,
    ...theme.lights,
    ...(theme.inks ?? []),
  ])
    list.push(rgb(h))
  return list
}
function paletteCube(theme: Theme, tones: string[]) {
  const N = 32,
    data = new Uint8Array(N * N * N * 4),
    list = inks(theme),
    ramp = tones.map(rgb)
  for (let b = 0, i = 0; b < N; b++)
    for (let g = 0; g < N; g++)
      for (let r = 0; r < N; r++, i += 4) {
        const R = (r * 255) / 31,
          G = (g * 255) / 31,
          B = (b * 255) / 31
        if (ramp.length) {
          // A print keeps only how light each thing is.
          const v = (0.34 * R + 0.5 * G + 0.16 * B) / 255,
            c = ramp[min(ramp.length - 1, floor(v ** 0.72 * ramp.length))]
          data.set([c[0], c[1], c[2], 255], i)
          continue
        }
        let best = 1e9
        for (const p of list) {
          const dr = R - p[0],
            dg = G - p[1],
            db = B - p[2],
            dl = 0.3 * dr + 0.55 * dg + 0.15 * db
          const d =
            dr * dr * 0.32 + dg * dg * 0.5 + db * db * 0.22 + dl * dl * 1.1
          if (d < best) {
            best = d
            data[i] = p[0]
            data[i + 1] = p[1]
            data[i + 2] = p[2]
          }
        }
        data[i + 3] = 255
      }
  const t = new Data3DTexture(data, N, N, N)
  t.format = RGBAFormat
  t.type = UnsignedByteType
  t.minFilter = t.magFilter = NearestFilter
  t.needsUpdate = true
  return t
}

// How many moving lamps there can be in one picture.
const LIT = 10
const common = /* glsl */ `
precision highp float;
uniform vec4 uTorch; uniform vec3 uEye,uSun; uniform float uNight,uTime,uZoom,uDisc,uPx; uniform sampler2D uSky;
uniform vec3 uGrad[7],uGlowC,uEdge,uHazeC,uSunA,uSunB,uGain,uEarth,uGrass,uRoad,uWaterA,uWaterB,uGlint,uRim,uLeafA,uLeafB,uCloudA,uCloudB,uSnowC,uLights[3];
uniform float uStyle,uDot,uBands,uStars,uOver,uCloud,uLamp,uLeaf,uSnow,uIce,uMist,uFestive,uFlash;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 hex(float r,float g,float b){ return vec3(r,g,b)/255.; }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y); }
// Daylight eases off before it bleaches a pale wall, and keeps the hue.
vec3 expose(vec3 c){ float v=max(c.r,max(c.g,c.b)), day=smoothstep(1.15,1.6,uGain.g); if(v<.6||day<=0.) return c; vec3 e=c*(.6+.4*(1.-exp(-(v-.6)/.52)))/v; e=mix(e,vec3(dot(e,vec3(.3,.55,.15)))*mix(vec3(1.03,1.,.96),vec3(1.),smoothstep(1.35,1.8,v)),(1.-smoothstep(.45,.75,(v-min(c.r,min(c.g,c.b)))/v))*.34*smoothstep(.6,1.05,v)+.42*smoothstep(1.35,1.9,v)); return mix(c,mix(e,min(c,vec3(.97)),.34*smoothstep(1.,1.6,v)),day); }
vec3 dusk(float y){
 vec3 c=mix(uGrad[0],uGrad[1],smoothstep(0.,96.,y));
 c=mix(c,uGrad[2],smoothstep(96.,180.,y)); c=mix(c,uGrad[3],smoothstep(180.,247.,y));
 c=mix(c,uGrad[4],smoothstep(247.,303.,y)); c=mix(c,uGrad[5],smoothstep(303.,360.,y));
 return mix(c,uGrad[6],smoothstep(360.,378.,y)); }
vec3 grade(vec3 c){ float l=dot(c,vec3(.3,.55,.15)); vec3 n=mix(vec3(l),c,.62)*vec3(.42,.46,.74); return mix(c,n,uNight); }
// x and y are pixels in the print: the sun sits at x=0, the horizon at y=378.
vec3 air(vec2 p){ vec3 c=dusk(p.y); float sy=378.-uSun.y;
 c=mix(c,uGlowC,exp(-(p.x*p.x+(p.y-sy)*(p.y-sy))/24000.)*.85*(1.-uNight*.6));
 return mix(uEdge,c,.34+.66*clamp((620.-abs(p.x))/500.,0.,1.)); }
vec2 onPrint(vec3 d){ float az=atan(d.x,-d.z)-uSun.x; az=mod(az+3.14159265,6.2831853)-3.14159265;
 return vec2(az,-asin(clamp(d.y,-1.,1.)))*uZoom*818.+vec2(0.,378.); }
// Once round the whole sky, in the same pixels. It changes with the lens, so
// anything that repeats has to be fitted to this or it is cut off behind you.
float around(){ return uZoom*5139.65; }
// Out to one side and back again, for patterns that can't be fitted.
float there(float x){ float h=around()*.5; return abs(x)<h*.5?x:sign(x)*h-x; }
vec3 haze(vec3 ray){ vec2 p=onPrint(normalize(ray)); vec3 c=mix(air(vec2(p.x,322.)),uHazeC,.45); return grade(c)*(1.+uFlash*.5); }
// Which kind of world this is. See styles in themes.ts.
bool sty(float k){ return abs(uStyle-k)<.5; }
// Light through moving water, in thin bright threads.
float caustic(vec2 p){ float a=noise(p*.5+uTime*vec2(.3,.22)), b=noise(p*.52-uTime*vec2(.25,.32)+5.); return smoothstep(.075,.0,abs(a-b))*(.55+.45*noise(p*.09+3.)); }
float fog(float d){ return 1.-exp(-pow(d/3300.,1.5)*uMist); }
// How deep in shadow a spot is. The sun has its own picture of the town, and a
// spot it can't see is dark. The edges break up into dots, like everything else.
uniform highp sampler2D uShadow; uniform mat4 uShadeM; uniform vec4 uShadeC; uniform vec3 uShadeT,uShadeL;
float seen_(vec2 q,float z){ return step(texture2D(uShadow,q).r,z); }
float shadeAt(vec3 p,float push,float soft){ if(uShadeC.z<.01) return 0.;
 vec3 q=(uShadeM*vec4(p+uShadeL*push,1.)).xyz*.5+.5; vec2 e=abs(q.xy-.5)*2.; float edge=1.-smoothstep(.86,1.,max(e.x,e.y)); if(edge<=0.||q.z>1.) return 0.;
 vec2 g=floor(gl_FragCoord.xy); float t=fract(g.x*.5+g.y*.25+.125*mod(g.x+g.y,2.))*1.5708; vec2 a=vec2(cos(t),sin(t))*uShadeC.w*soft, b=vec2(-a.y,a.x); float z=q.z-.0006;
 float s=soft>0.?.25*(seen_(q.xy+a,z)+seen_(q.xy-a,z)+seen_(q.xy+b*.55,z)+seen_(q.xy-b*.55,z)):seen_(q.xy,z); return s*edge*uShadeC.z; }
float shadeOnce(vec3 p,float push){ return shadeAt(p,push,0.); }
// Sun on one stone in a wall: every block leans its own way, its top and sunny
// edges catch the light and the others drop into shade. b is which block, m where
// in it, e how wide the edge is in each direction, a and u which way is along and up.
float relief(vec2 b,vec2 m,vec2 e,vec3 n,vec3 a){ vec2 sun=vec2(dot(uShadeL,a),uShadeL.y+.25), lean=vec2(hash(b+1.7),hash(b+5.3))-.5;
 vec2 rim=step(1.-e,m)-step(m,e); return dot(lean*.55+rim*.9,sun)*(.45+.55*max(0.,dot(n,uShadeL))); }
// How mirror-like something is seen from here: more so at a glance.
float glance(vec3 ray,vec3 n){ float k=1.-clamp(abs(dot(ray,n)),0.,1.); return k*k*k*k*k; }
// The sun's own reflection, in two flat steps. Low r is polished, high r is rough.
float glint_(vec3 ray,vec3 n,float r){ float k=max(0.,dot(reflect(ray,n),uShadeL)); return (step(cos(r),k)*.45+step(cos(r*.5),k)*.55)*uShadeC.z*(1.-uNight)*(1.-uOver*.9); }
// Under the lake, which is a long way east of the rooms. The surface is at 640.
// Red goes first, then everything else, and the light off the waves runs along
// whatever faces up.
vec3 abyss(float y){ float k=clamp((y-606.)/34.,0.,1.); return mix(vec3(.01,.05,.12),vec3(.09,.42,.56),k*k*.45+k*.55); }
vec3 under(vec3 c,vec3 w,vec3 n,float g){ vec3 plain_=c; float d=length(w-uEye), down=clamp((640.-w.y)/34.,0.,1.);
 float ray=caustic(w.xz*.55+w.y*.2)*max(0.,n.y)*(1.-down*.75); c=c*mix(vec3(.82,1.,1.04),vec3(.34,.62,.8),down)+vec3(.2,.36,.34)*ray;
 vec3 far=mix(mix(c,abyss(w.y),1.-exp(-d*.026)),c,g*exp(-d*.012));
 // A diver's lamp brings back the red, in a cone, for as far as it reaches.
 float beam=uTorch.w*smoothstep(.78,.97,dot((w-uEye)/max(d,.01),uTorch.xyz))*exp(-d*.034)*smoothstep(1.,6.5,d)*1.35; return far+plain_*vec3(1.05,.95,.8)*beam*(.35+.65*max(0.,dot(n,-uTorch.xyz))); }
// Lamps that move: what is under a car, in front of it, or leaving a blaster.
// Each is a tube from A to B. A.w is how far it reaches, B.w how much of it is
// left by daylight, and C its colour.
#define LIT 10
uniform int uLitN; uniform vec4 uLitA[LIT],uLitB[LIT],uLitC[LIT];
float noon_(){ return smoothstep(1.,1.7,uGain.g)*(1.-uNight); }
vec3 spill(vec3 w,vec3 n){ vec3 s=vec3(0.); if(uLitN<1||w.x>6000.) return s; float noon=noon_();
 for(int i=0;i<LIT;i++){ if(i>=uLitN) break; vec3 a=uLitA[i].xyz, ab=uLitB[i].xyz-a; vec3 d=a+ab*clamp(dot(w-a,ab)/max(dot(ab,ab),.001),0.,1.)-w; float q=dot(d,d), r=uLitA[i].w;
  if(q<r*r){ float l=sqrt(q)+.001, k=1.-l/r; s+=uLitC[i].rgb*k*k*(.3+.7*max(0.,dot(n,d/l)))*mix(1.,uLitB[i].w,noon); } } return s; }
// The same lamps seen in something shiny, along a ray that has already bounced.
vec3 glare(vec3 w,vec3 r,float tight){ vec3 s=vec3(0.); if(uLitN<1||w.x>6000.) return s; float noon=noon_();
 for(int i=0;i<LIT;i++){ if(i>=uLitN) break; vec3 a=uLitA[i].xyz, ab=uLitB[i].xyz-a, m=a+ab*.5; vec3 p=w+r*max(0.,dot(m-w,r)); m=a+ab*clamp(dot(p-a,ab)/max(dot(ab,ab),.001),0.,1.); float t=dot(m-w,r); if(t<0.) continue;
  vec3 e=m-w-r*t; s+=uLitC[i].rgb*exp(-dot(e,e)*tight/(1.+t*.12))/(1.+t*.09)*mix(1.,uLitB[i].w,noon); } return s; }
// Clouds dragging their shadows over the town.
float drift_(vec2 w){ return smoothstep(.5,.66,noise(w*.0042+uTime*vec2(.013,.006))*.7+noise(w*.0125+uTime*vec2(.02,.012))*.3)*uShadeC.z*(1.-uNight)*(1.-uOver); }
// Mist pools near the ground.
float pool(float d,float y){ return 1.-exp(-pow(d/3300.,1.5)*uMist*(1.+(uMist-1.)*1.6*exp(-max(y,0.)/22.))); }
`
const landVertex = /* glsl */ `
attribute vec4 tint; attribute vec2 fx; varying vec3 vWorld,vN; varying vec4 vTint; varying vec2 vUvW,vFx; uniform sampler2D uYears; uniform vec4 uExtent; uniform vec3 uYear;
${gulpHead}
void main(){ vWorld=gulp(position);
 // Rises out of the ground in the year it was built, and goes back under before.
 if(uYear.x>.5){ vec4 y=textureLod(uYears,(position.xz-uExtent.xy)/uExtent.zw,0.); float born=1840.+floor(y.r*255.+.5), low=y.g*255.*.25; if(y.b>.5){ float k=clamp((uYear.x-born)/uYear.y+1.,0.,1.); vWorld.y=k<.01?-60.:low+(position.y-low)*k*k*(3.-2.*k); } else if(uYear.x<uYear.z&&position.y>1.) vWorld.y=-60.; } vN=normal; vTint=tint; vUvW=uv; vFx=vec2(fx.x,fx.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`
const landFragment = /* glsl */ `
${common}
varying vec3 vWorld,vN; varying vec4 vTint; varying vec2 vUvW,vFx; uniform float uMirror,uXray; uniform vec3 uStadium;
// The far-out scenes repaint every wall and roof.
vec3 restyle(vec3 c,vec3 n,float px,float lit){
 bool wall=abs(n.y)<.45, up=n.y>.6, plain=vFx.x<1.5||vFx.x>2.5; float along=dot(vWorld.xz,vec2(-n.z,n.x)), v=max(c.r,max(c.g,c.b)); vec2 w=wall?vec2(along,vWorld.y):vWorld.xz;
 // No power, so whatever was lit from inside is only glass again.
 if((sty(4.)||sty(9.))&&max(vTint.a,step(1.5,vFx.x)*step(vFx.x,2.5))>.3){ float k=max(vTint.a,step(1.5,vFx.x)*step(vFx.x,2.5)); c=mix(c,(uStyle<4.5?hex(66.,84.,92.):hex(24.,30.,52.))*(.6+.5*v),min(1.,k*1.1)); }
 if(sty(1.)){ // Sunk: threads of light from above, and weed in the corners.
  if(wall&&plain&&vTint.a<.4) c=mix(c,mix(hex(24.,84.,74.),hex(96.,150.,96.),hash(floor(w/max(.4,px*2.)))),.75*smoothstep(.55,.62,noise(vec2(along*.35,vWorld.y*.12))+.14*hash(floor(w*1.3))));
  c+=vec3(.2,.42,.38)*caustic(w)*(up?.9:.5*lit)*(1.-smoothstep(.3,.9,px)); }
 else if(sty(2.)){ // Dust has blown into everything.
  c=mix(c,c*vec3(1.12,.8,.64),.55); if(wall&&plain) c=mix(c,uSnowC*(.7+.3*lit),.6*smoothstep(.56,.72,noise(vec2(along*.16,vWorld.y*.3)))*(1.-vTint.a)); }
 else if(sty(3.)){ // Only the wireframe, and what is being said on it.
  if(vTint.a>.5) return mix(c,hex(141.,255.,196.)*v,.25);
  float k=exp2(max(0.,ceil(log2(max(px*9.,.01)/2.6)))), cell=2.6*k; vec2 q=fract(w/cell), id=floor(w/cell); float line=step(min(q.x,q.y),max(.03,px*.95/cell));
  vec3 hue=mix(hex(60.,255.,170.),hex(95.,242.,236.),step(.62,hash(vec2(floor(vFx.y),3.)))); if(vTint.r>vTint.g*1.55&&vTint.r>.35) hue=hex(255.,90.,200.);
  c=hex(2.,10.,13.)+hue*.035*(1.+lit); c+=hue*line*(up?.26:.34);
  if(wall){ float fall=fract(vWorld.y*.021+uTime*(.12+.16*hash(vec2(id.x,2.)))+hash(vec2(id.x,floor(vFx.y)))); vec2 d=vec2(q.x-.5,(q.y-.5)*.72); float one=step(abs(d.x),.07)*step(abs(d.y),.24), oh=step(length(d*vec2(1.25,1.)),.25)*step(.13,length(d*vec2(1.25,1.)));
   float bit=hash(id+floor(uTime*.7+hash(id)*9.)); c+=hue*(bit>.5?one:oh)*(1.-step(px*5.,cell)*0.)*pow(fall,3.)*1.15*step(px*5.5,cell); if(fall>.97) c+=vec3(.5)*(bit>.5?one:oh); } }
 else if(sty(4.)){ // Nobody has pruned anything in a century.
  float px2=max(.34,px*2.), leaf=hash(floor(w/px2));
  if(wall&&plain){ float g=noise(vec2(along*.19,vWorld.y*.075)+3.)*.62+noise(vec2(along*.8,vWorld.y*.5))*.38+(leaf-.5)*.1; c=mix(c*vec3(.88,.92,.82),mix(hex(34.,78.,42.),hex(134.,166.,70.),leaf*.8+.2*lit),smoothstep(.485,.5,g)*(1.-vTint.a*.6)); c*=1.-.16*step(.93,leaf)*step(g,.49); }
  else if(up) c=mix(c,mix(hex(58.,108.,52.),hex(170.,190.,92.),leaf),.85*step(.36,noise(vWorld.xz*.17)+.12*leaf)); }
 else if(sty(5.)){ // Baked, then iced.
  float l=clamp(dot(c,vec3(.3,.55,.15)),0.,1.), candy=step(vTint.g*1.9,vTint.r)*step(.45,vTint.r), mint=step(vTint.r*1.15,vTint.b)*step(.3,vTint.b);
  vec3 d=mix(hex(116.,62.,38.),hex(232.,158.,92.),smoothstep(.12,.8,l)); d*=.95+.1*hash(floor(w*3.)); d=mix(d,hex(226.,48.,66.)*(.7+.4*lit),candy); d=mix(d,hex(150.,220.,210.)*(.7+.4*lit),mint*.8);
  if(vTint.r>.66&&vTint.b>.6) d=hex(255.,246.,236.)*(.8+.22*lit);
  c=mix(d,c,smoothstep(.72,.86,v)*step(.5,vFx.x)*step(vFx.x,1.5));
  if(wall&&plain){ float y=fract(vWorld.y/4.4), drip=.1+.1*noise(vec2(along*1.4,floor(vWorld.y/4.4))); if(y>1.-drip) c=hex(255.,246.,236.)*(.82+.2*lit); else if(y>1.-drip-.03) c*=.8; }
  if(up&&vFx.x>2.5) return vFx.y>250.5?mix(hex(176.,226.,186.),hex(214.,244.,214.),hash(floor(w/max(.5,px*2.)))):mix(hex(98.,56.,44.),hex(228.,180.,124.),smoothstep(.3,.42,dot(vTint.rgb,vec3(.3,.55,.15))))*(.93+.1*hash(floor(w*2.5)));
  if(up){ c=hex(255.,238.,230.)*.95; vec2 g=floor(vWorld.xz/max(.8,px*2.)); float s=hash(g); if(s>.93) c=s<.95?hex(226.,48.,66.):s<.97?hex(120.,206.,150.):s<.985?hex(255.,208.,76.):hex(120.,190.,232.); } }
 else if(sty(6.)){ // Every other building is a barn or a Holstein.
  if(up&&vFx.x>2.5&&vFx.y<250.5) return expose(mix(uEarth*uGain*.5,uGrass,step(.55,noise(w*.3)+.2*hash(floor(w*1.6))))*(.9+.16*hash(floor(w*2.))));
  if(wall&&vTint.a<.4&&v<.93&&vFx.x<1.5&&(vFx.x>.5||vTint.r>vTint.b*1.02)){ float id=hash(vec2(floor(vFx.y+.5),floor(along*.0)+7.)), blot=step(.535,noise(vec2(along*.13,vWorld.y*.16)+id*40.)); float pane=step(.5,vFx.x);
   if(id<.42) c=mix(hex(246.,242.,234.),hex(40.,34.,50.),blot)*(.74+.3*lit); else if(id<.74&&pane>.5){ c=mix(hex(192.,57.,47.),hex(140.,42.,40.),step(.86,fract(along*.55)))*(.76+.3*lit); if(fract(vWorld.y/7.4)<.07) c=hex(246.,242.,234.)*(.8+.2*lit); } } }
 else if(sty(8.)){ // Frozen from the north side in.
  if(wall&&plain) { float g=noise(vec2(along*.24,vWorld.y*.07)+9.)*.7+noise(vec2(along*1.1,vWorld.y*.3))*.3; vec3 ice=mix(hex(90.,180.,220.),hex(216.,248.,255.),noise(vec2(along*.9,vWorld.y*.16)))*(.78+.3*lit); c=mix(c,ice,smoothstep(.5,.54,g)*.85); } }
 else if(sty(17.)){ // Everything he ever wanted, in gold leaf and team colours.
  float id=hash(vec2(floor(vFx.y+.5),7.)), glit=step(.975,hash(floor(w/max(.45,px*2.))+floor(uTime*2.+id*9.)));
  if(wall&&plain&&vTint.a<.4){ vec3 gold=mix(hex(150.,84.,24.),hex(236.,182.,66.),noise(w*vec2(.5,.24)+id*30.))*(.88+.12*step(.12,fract(vWorld.y/1.6))); float pane=step(.5,vFx.x)*step(.72,v);
   vec3 suit=id<.46?gold:id<.7?mix(hex(250.,240.,226.),hex(203.,32.,56.),step(.5,fract(along/4.6))):id<.86?mix(hex(203.,32.,56.),hex(166.,22.,46.),step(.5,fract(vWorld.y/3.2))):hex(250.,240.,226.);
   c=mix(suit*(.6+.44*lit),c,pane); c+=vec3(.5,.42,.2)*glit*step(id,.46); }
  else if(up&&plain){ c=mix(hex(214.,142.,40.),hex(255.,222.,110.),hash(floor(w/max(1.1,px*2.))))*(.8+.25*lit); c+=vec3(.45)*glit; } }
 else if(sty(10.)) c+=hex(60.,190.,90.)*(up?.24:.08*lit)*(.75+.25*sin(uTime*1.7+vWorld.x*.02));
 return c; }
void main(){
 // Party lasers, which would be stray dots from across town.
 if(vFx.x>7.5){
 #ifdef HOLED
  if(length(vWorld-uEye)>210.) discard;
 #endif
  gl_FragColor=vec4(vTint.rgb,.6); return; }
 #ifdef HOLED
 if(uMirror>.5&&vWorld.y<.3) discard;
 #endif
 vec3 n=normalize(vN), ray=vWorld-uEye; float dist=length(ray);
 if(uXray>1.5){ vec3 b=vec3(.66+.34*n.y+.2*n.x);
  if(uXray<2.5) gl_FragColor=vec4(mix(hex(120.,240.,220.),hex(90.,110.,255.),clamp(dist/420.,0.,1.))*(1.1-.8*clamp(dist/900.,0.,1.)),.3);
  else if(uXray<3.5){ vec2 k=floor(vWorld.xz/30.); float h=hash(k+3.1); gl_FragColor=vec4((.5+.5*cos(6.283*(h+vec3(0.,.33,.67))))*b,.3); }
  else if(uXray<4.5) gl_FragColor=vec4(n.y>.6?hex(255.,207.,138.):hex(84.,72.,138.)*b,.3);
  else gl_FragColor=vec4(vec3(exp(-dist/140.)),.3);
  return; }
 vec3 side=vec3(sin(uSun.x+1.1),.0,-cos(uSun.x+1.1));
 if(vFx.x>2.5&&vFx.x<3.5) n.y=abs(n.y);
 float lit=.5+.5*dot(n,side);
 // Walls come in two flat tones, as in the print.
 vec3 c=vTint.rgb*(n.y>.6?.86:lit>.62?1.18:lit>.3?.92:.72);
 c=mix(c,vTint.rgb,vTint.a);
 // Bricks painted for the evening get their colour back in the morning.
 float ink_=dot(vTint.rgb,vec3(.3,.55,.15)), day=smoothstep(1.15,1.7,uGain.g);
 if(vFx.x>.5&&vFx.x<1.5&&vTint.a<.1) c*=1.+day*1.15*(1.-smoothstep(.2,.34,ink_));
 // Evening indigo turns to tar and slate, and the Capitol to white granite.
 else if(vFx.x<.5&&vTint.b>vTint.r*.98&&vTint.b<.45&&ink_<.26&&vTint.b>vTint.g*1.2) c=mix(c,vec3(1.08,1.,1.06)*dot(c,vec3(.3,.55,.15))*1.45,day*.8);
 if(vFx.x>2.5&&vFx.x<3.5&&vTint.b>vTint.r*1.2&&ink_<.36) c=mix(c,vec3(1.03,1.,1.06)*dot(c,vec3(.3,.55,.15)),day*.7);
 // Hand-laid sidewalks are the same concrete as the ones on the map.
 if(vFx.x>2.5&&vFx.x<3.5&&vTint.b>vTint.r*1.06&&ink_>.36&&ink_<.64) c*=vec3(.87,.9,.8);
 // Lawns laid by hand grow the same grass as the ground around them.
 if(vFx.y>250.5&&(vFx.x<.5||(vFx.x>2.5&&vFx.x<3.5))){ float px=dist*uPx, tuft=hash(floor(vWorld.xz/max(.45,px*2.)));
  c=mix(c,uGrass/max(uGain,vec3(.01)),day*.8)*(.92+.14*step(.62,tuft)-.08*step(tuft,.1)); }
 // Flat roofs: grey membrane in long sheets, patched and stained, with gravel on
 // the older ones and a dark ring where the rain stands.
 // Which way along a wall its bricks are counted.
 float way_=sign(dot(cross(dFdy(vWorld),n)*dFdx(vUvW.x)+cross(n,dFdx(vWorld))*dFdy(vUvW.x),vec3(-n.z,0.,n.x)));
 bool deck_=vWorld.y<560.&&vFx.x<.5&&vFx.y>239.5&&vFx.y<240.5&&n.y>.9;
 float pool_=0.;
 if(deck_){ float px=dist*uPx, near_=1.-smoothstep(.1,.45,px), id=hash(vec2(floor(vWorld.y*3.+.3),7.)); vec2 q=id>.5?vWorld.xz:vWorld.zx; float g_=dot(c,vec3(.34,.5,.16));
  c=mix(c,(id>.72?vec3(1.06,1.13,1.2):id>.34?vec3(.76,.86,1.02):vec3(1.,.97,.93))*(g_*.7+.1),.4+.45*day); float bay=floor(q.x/3.1), run=q.y/19.+hash(vec2(bay,3.));
  c*=1.+near_*(.07*hash(vec2(bay,floor(run)))-.035); c*=1.-near_*.16*max(step(fract(q.x/3.1),max(.035,px/3.1)),step(fract(run),max(.008,px/19.)));
  c*=1.-.07*smoothstep(.56,.62,noise(vWorld.xz*.085+id*9.))*(1.-smoothstep(.68,.8,noise(vWorld.xz*.085+id*9.))); c*=1.-.04*smoothstep(.45,.7,noise(vWorld.xz*vec2(.31,.23)));
  vec2 k=floor(q/vec2(9.3,7.7)), f=fract(q/vec2(9.3,7.7)); float h=hash(k+id*31.); if(h>.88&&f.x>.25&&f.x<.3+.4*h&&f.y>.3&&f.y<.75) c*=h>.94?1.12:.86;
  float grit=hash(floor(vWorld.xz/max(.3,px*1.5))); if(id<.34) c*=1.+near_*(.16*step(.8,grit)-.12*step(grit,.2));
  // Water stands where the insulation has sunk, with a tide line round it.
  float low_=noise(vWorld.xz*.047+id*23.)+.16*noise(vWorld.xz*.4); if(uSnow<.5){ pool_=smoothstep(.79,.8,low_); c*=1.-.13*smoothstep(.74,.785,low_)*(1.-pool_); }
  // Black patches of new membrane along the seams.
  vec2 e=floor(q/vec2(3.1,1.1)), z_=fract(q/vec2(3.1,1.1)); if(hash(e+id*7.)>.965) c*=1.-near_*.2*step(.1,z_.y)*step(z_.y,.9); }
 // Pitched roofs: courses of shingle, a few of them darker or newer than the rest.
 else if(vFx.x<.5&&n.y>.3&&n.y<.96&&vTint.a<.5){ float px=dist*uPx, near_=1.-smoothstep(.09,.32,px); if(near_>0.){ float run=vWorld.y/(.34*sqrt(1.-n.y*n.y)+.02), row=floor(run), u=dot(vWorld.xz,vec2(-n.z,n.x))/max(.05,length(n.xz))/.9+.5*mod(row,2.);
  c*=1.+near_*(.2*hash(vec2(floor(u),row))-.1); c*=1.-near_*.2*step(fract(run),max(.16,px*3.)); c*=1.-near_*.08*step(fract(u),max(.08,px*1.5)); c*=1.-near_*.12*smoothstep(.5,.75,noise(vWorld.xz*.21)); } }
 if(dot(vWorld.xz,vWorld.xz)<6400.&&vWorld.y>30.) c=mix(c,vec3(.45,.5,.585)*(.72+.55*ink_)*(n.y>.6?.95:lit>.62?1.2:lit>.3?1.:.78),day*.86*(1.-vTint.a*.3));
 c=expose(c*mix(uGain,vec3(1.),vTint.a*.6));
 if(vFx.x<.5&&vFx.y>246.5&&vFx.y<247.5){ vec3 r_=normalize(vWorld-uEye), up_=reflect(r_,n); float streak=step(.5,fract((vWorld.x+vWorld.z)*.55+vWorld.y*1.1))*.12; vec3 sky_=grade(mix(uHazeC,dusk(clamp(378.-abs(up_.y)*420.,0.,378.)),.7)); c=mix(grade(hex(30.,34.,58.)),sky_,.2+streak+.6*pow(1.-abs(dot(r_,n)),2.5)); }
 if(pool_>0.){ vec3 up_=reflect(normalize(vWorld-uEye),vec3(0.,1.,0.)); up_.xz+=.03*sin(vWorld.zx*3.+uTime); c=mix(c,grade(mix(uHazeC,dusk(clamp(378.-abs(up_.y)*420.,0.,378.)),.7)),pool_*(.3+.5*pow(1.-abs(up_.y),3.))); }
 // Shadow lies only on what faces the sun. The rest is in its own.
 if(vFx.x<3.5&&dist<900.){ float to=dot(n,uShadeL); if(to>.03) c*=mix(vec3(1.),uShadeT,max(shadeAt(vWorld,.12+.5*(1.-to),1.),.42*drift_(vWorld.xz))*(1.-vTint.a*.8)); }
 c*=1.+uFlash*max(.25,lit);
 if(uSnow>0.&&vFx.x<1.5) c=mix(c,uSnowC*(.8+.24*lit),uSnow*smoothstep(.32,.6,n.y)*(1.-vTint.a*.75)*(hash(floor(vWorld.xz*.8))<.06?.72:1.));
 // Fences are boards and hedges are leaves. Neither is laid in courses.
 bool loose=vFx.x<.5&&vFx.y>241.5&&vFx.y<247.5;
 if(loose){ float px=dist*uPx, near_=1.-smoothstep(.04,.12,px); if(vFx.y>243.5&&vFx.y<244.5){ float r=vWorld.y/.26; c*=1.-near_*.2*step(fract(r),max(.14,px*3.)); c*=1.+near_*(.06*hash(vec2(floor(r),5.))-.03); } else if(vFx.y<243.5&&abs(n.y)<.4){ float b=dot(vWorld.xz,vec2(-n.z,n.x))/.19; c*=1.+near_*(.16*hash(vec2(floor(b),3.))-.08); c*=1.-near_*.34*step(fract(b),max(.09,px*3.)); c*=1.-near_*.06*step(.6,noise(vec2(b*3.,vWorld.y*.8))); }
  else if(vFx.y<245.5&&vTint.g>vTint.r*1.2&&vTint.g>vTint.b*1.2) c*=1.+near_*(.44*hash(floor(vWorld.xz*4.6)+floor(vWorld.y*4.6)*7.3)-.24); }
 // Close up, plain walls get courses and pavement gets grit.
 if(!loose&&(vFx.x<.5||(vFx.x>2.5&&vFx.x<3.5))){ float px=dist*uPx, near_=(1.-smoothstep(.05,.13,px))*(1.-smoothstep(.35,.7,vTint.a));
  if(near_>0.){ if(abs(n.y)<.4){ float along=dot(vWorld.xz,vec2(-n.z,n.x)), row=floor(vWorld.y*1.9), u=along*.8+.5*mod(row,2.);
    float top_=max(vTint.r,max(vTint.g,vTint.b)), low=min(vTint.r,min(vTint.g,vTint.b));
    // Only masonry is laid in courses: signs and boards stay plain, and glass gets bars and a slant of sky.
    if(vTint.b>vTint.r*1.14&&vTint.b>.27&&vTint.g>vTint.r*.98&&vTint.b>vTint.g*.96){ vec2 pane=vec2(fract(along/1.55),fract(vWorld.y/2.3));
     c*=1.+near_*.13*step(.62,fract((along+vWorld.y*.8)*.09))-near_*.2*max(step(pane.x,max(.045,px*.5)),step(pane.y,max(.035,px*.35))); vec3 r_=ray/dist; c=mix(c,haze(reflect(ray,n)),glance(r_,n)*.7); c+=uGlowC*glint_(r_,n,.16)*.6; }
    else if(vTint.r>vTint.b*.98&&ink_>.2&&ink_<.84&&top_-low<top_*.68){
     c*=1.+near_*(.12*hash(vec2(floor(u),row))-.06); c*=1.-near_*.1*max(step(fract(vWorld.y*1.9),.09),step(fract(u),.05)); c*=1.+near_*.2*relief(vec2(floor(u),row),vec2(fract(u),fract(vWorld.y*1.9)),vec2(.09,.17),n,vec3(-n.z,0.,n.x)); c*=1.-near_*.07*smoothstep(.55,.8,noise(vec2(along*.55,vWorld.y*.16)))*step(.35,hash(floor(vec2(along,vWorld.y)*3.))); } }
   else { vec2 fw=mod(vWorld.xz,256.); float g=hash(floor(fw*6.)), hi=max(vTint.r,max(vTint.g,vTint.b)), lo=min(vTint.r,min(vTint.g,vTint.b)), sat=(hi-lo)/max(hi,.01), fine_=near_*(1.-smoothstep(.02,.07,px));
    // Floors by what they are made of: boards with grain, woven carpet, or stone
    // with chips in it.
    if(n.y>.9&&vTint.r>vTint.g*1.12&&vTint.g>vTint.b*1.08&&sat<.72){ vec2 b=vec2(fw.x/2.6,fw.y/.34); float row=floor(b.y); b.x+=hash(vec2(row,3.))*2.; vec2 id=vec2(floor(b.x),row), m=fract(b); float grain=noise(vec2(fw.x*1.6+hash(id)*40.,fw.y*17.)); c*=1.+near_*(.07*hash(id+5.)-.035); c*=1.+fine_*(.05*step(.62,grain)-.05*step(grain,.3)); c*=1.-near_*.26*max(step(m.y,max(.08,px*2.6)),step(m.x,max(.014,px*.4))); }
    else if(n.y>.9&&sat>.45){ vec2 q=floor(fw*9.); c*=1.+fine_*(mod(q.x+q.y,2.)*.12-.06); }
    else if(n.y>.9){ float chip=hash(floor(fw*9.)+7.); c*=1.+fine_*(.17*step(.91,chip)-.14*step(chip,.08)); if(vWorld.y<500.) c*=1.+near_*(.07*step(.9,g)-.06*step(g,.07)); }
    else c*=1.+near_*(.07*step(.9,g)-.06*step(g,.07)); } } }
 c+=vTint.rgb*max(0.,exp(-dot(vWorld-uStadium,vWorld-uStadium)/52000.))*uNight*.8;
 c=mix(grade(c),c*mix(1.,.94,uNight),clamp(vTint.a*1.25,0.,1.));
 float f=pool(dist,vWorld.y);
 if(vFx.x>.5&&vFx.x<1.5){
  // What the wall is made of. Hand-made walls are nought. See SKIN in blocks.ts.
  float sd=floor(vFx.y+.5), skin=floor((vUvW.x+.01)/793.6); vec2 at_=vec2(vUvW.x-skin*793.6,vUvW.y);
  // Campus halls say what the wall is and how it opens apart from each other:
  // four materials by eight windows. See weave in edifice.ts.
  float hole=-1.; if(skin>11.5){ float m=floor((skin-12.)/8.+.01); hole=skin-12.-m*8.; skin=m<.5?1.:m<1.5?6.:m<2.5?7.:8.; }
  // Windows stay a couple of pixels wide at any distance: the grid doubles as it recedes.
  float px=dist*uPx, k=max(0.,ceil(log2(max(px*4.2,.01)/3.1))), s=exp2(k);
  vec2 pane=vec2(3.1,3.7)*s, id=floor(at_/pane), q=fract(at_/pane);
  // Up close the wall gets courses, floor bands, frames, sills and glazing bars.
  float fine=1.-smoothstep(.16,.3,px), tiny=1.-smoothstep(.035,.07,px), id0=hash(id+sd); vec3 wall=c;
  vec4 open=vec4(.28,.8,.3,.74); float low=step(1.4,at_.y), sash=1., share=1.;
  if(skin>.5){
   if(skin<1.5) open=vec4(.3,.74,.26,.76);
   else if(skin<2.5) open=vec4(.03,.97,.36,.8);
   else if(skin<3.5){ open=vec4(.035,.965,.05,.97); low=1.; share=.62; }
   else if(skin<4.5){ open=vec4(.33,.69,.3,.76); low*=step(.22,hash(id+sd*.7)); }
   else if(skin<5.5){ open=vec4(0.,1.,.4,.94); low=1.; }
   else if(skin<6.5) open=vec4(.31,.71,.18,.82);
   else if(skin<7.5){ float o=.08+.42*hash(id*vec2(1.,3.)+sd); open=vec4(o,o+.42,.2,.82); }
   else if(skin<8.5) open=vec4(.16,.86,.32,.74);
   else if(skin<9.5){ open=vec4(.05,.95,.12,.74); low=1.; }
   else if(skin<10.5){ open=vec4(.08,.92,.36,.9); low=1.; share=.7; }
   else { open=vec4(.04,.96,.04,.96); low=1.; }
   if(hole>-.5){ low=step(0.,at_.y);
    if(hole<.5) open=vec4(.33,.67,.05,.95);
    else if(hole<1.5) open=vec4(-1.,2.,.36,.8);
    else if(hole<2.5) open=vec4(.27,.73,.16,.84);
    else if(hole<3.5) open=vec4(.12,.88,.28,.78);
    else if(hole<4.5) open=vec4(.05,.95,.05,.95);
    else if(hole<5.5) open=vec4(.36,.64,.34,.7);
    else if(hole<6.5) low=0.;
    else open=vec4(.1,.9,.12,.88); }
  }
  if(fine>0.){
   if(skin<.5||skin<1.5||(skin>9.5&&skin<10.5)){
    vec2 course=vec2(at_.x*1.1+.5*mod(floor(at_.y*2.6),2.),at_.y*2.6);
    c*=1.-fine*.12*step(px,.1)*step(.5,hash(floor(course)+sd));
    if(skin>.5&&skin<1.5&&tiny>0.){ vec2 b=vec2(at_.x*3.4+.5*mod(floor(at_.y*8.),2.),at_.y*8.), m=fract(b); c*=1.+tiny*(.16*hash(floor(b)+sd)-.08); c*=1.+tiny*.22*relief(floor(b),m,vec2(.12,.2),n,vec3(-n.z,0.,n.x)); c=mix(c,wall*1.16,tiny*.5*max(step(m.x,.07),step(m.y,.16))); }
   }
   else if(skin>3.5&&skin<4.5){ float b=fract(at_.y*2.9); c*=1.+fine*(.07*step(b,.72)-.16*step(.84,b)); }
   else if(skin>5.5&&skin<6.5){ vec2 b=vec2(at_.x*.78+.5*mod(floor(at_.y*1.35),2.),at_.y*1.35), m=fract(b); c*=1.+fine*(.14*hash(floor(b)+sd)-.07); c*=1.+fine*.24*relief(floor(b)+sd,m,vec2(.08,.12),n,vec3(-n.z,0.,n.x)); c*=1.-fine*.16*max(step(m.x,max(.04,px*.8)),step(m.y,max(.05,px*1.3))); }
   else if(skin>6.5&&skin<7.5){ c*=1.+fine*(.05*step(.5,fract(at_.x*1.6))-.03); c*=1.-fine*.2*max(step(q.x,max(.012,px*.35)),step(q.y,max(.012,px*.3))); c*=1.+fine*(.1*hash(id+3.)-.05); }
   else if(skin>7.5&&skin<8.5){ c*=1.+fine*(.12*noise(vec2(at_.x*.9,at_.y*.13)+sd)-.06); c*=1.-fine*.14*max(step(q.x,max(.01,px*.33)),step(q.y,max(.012,px*.3))); if(px<.06){ vec2 h=abs(fract(at_/vec2(1.55,1.85))-.5); if(h.x>.38&&h.x<.42&&h.y>.38&&h.y<.42) c*=.8; } }
   if(skin<2.5||(skin>5.5&&skin<8.5)){
    c=mix(c,wall*1.24,fine*step(q.y,.055)); c=mix(c,wall*.74,fine*step(.055,q.y)*step(q.y,.09));
    c=mix(c,wall*1.34,fine*step(open.x-.07,q.x)*step(q.x,open.y+.07)*step(open.z-.05,q.y)*step(q.y,open.w+.06)*low);
    c=mix(c,wall*1.5,fine*step(open.x-.11,q.x)*step(q.x,open.y+.11)*step(open.z-.085,q.y)*step(q.y,open.z-.04)*low);
   }
   else if(skin>3.5&&skin<4.5) c=mix(c,mix(wall,vec3(1.)*max(uGain.g*.62,.3),.72),fine*step(open.x-.05,q.x)*step(q.x,open.y+.05)*step(open.z-.05,q.y)*step(q.y,open.w+.05)*low);
  }
  c*=1.-fine*.07*step(.64,noise(vec2(at_.x*1.7+sd,at_.y*.11)))*step(.3,hash(floor(at_*3.)+sd)); c*=1.-fine*.16*(1.-smoothstep(.2,1.5,at_.y))*step(.35,hash(floor(at_*4.)));
  float r=hash(id+sd*1.37+k*7.), on=step(open.x,q.x)*step(q.x,open.y)*step(open.z,q.y)*step(q.y,open.w)*low;
  float glow=step(1.-(1.-mix(.68,.6,uNight))*max(uLamp,uNight)*share,r)*step(.05,fract(r*37.+uTime*.03*step(.88,r)));
  float w=fract(r*19.);
  vec3 lamp=w<.34?hex(255.,183.,111.):w<.6?hex(255.,229.,170.):w<.78?hex(253.,140.,110.):w<.9?hex(237.,130.,150.):hex(185.,164.,251.);
  float g=fract(r*53.); if(g<uFestive) lamp=uLights[int(mod(floor(r*400.),3.))]*(.82+.18*sin(uTime*2.+r*60.));
  // Now and then a television, or somebody walking past the light.
  if(fract(r*71.)>.95) lamp=mix(hex(138.,147.,204.),hex(190.,215.,255.),step(.45,hash(vec2(floor(uTime*3.),r))));
  vec3 pale=mix(c*1.32,mix(uHazeC,wall,.55)*.62,fine);
  if(skin>.5){
   // Big glass holds the sky: lighter toward the top, with a cloud or two in it.
   vec3 up_=reflect(normalize(ray),n); vec3 sky_=grade(mix(uHazeC,dusk(clamp(378.-abs(up_.y)*420.,0.,378.)),.6));
   float cloud=step(.56,noise(up_.xz/max(.12,abs(up_.y)+.12)*1.7+sd));
   sky_=mix(sky_,uCloudA,cloud*.35);
   if(skin>1.5&&skin<3.5) pale=mix(wall*.55,sky_,.5+.22*id0);
   else if(skin>4.5&&skin<5.5){ pale=wall*.24; lamp=mix(wall*.3,hex(255.,222.,170.),.5); glow=max(uLamp,uNight)*step(.5,id0); }
   else if(skin>8.5&&skin<9.5){ pale=mix(wall*.3,sky_,.35); glow=step(.16,id0)*max(uLamp*.9,uNight); lamp=id0<.5?hex(255.,205.,140.):id0<.75?hex(255.,232.,190.):hex(236.,214.,255.); }
   else if(skin>10.5){ pale=mix(hex(120.,150.,110.)*uGain*.6,sky_,.35); glow=max(uLamp,uNight)*.8; lamp=hex(255.,190.,230.); }
   else pale=mix(wall*.42,sky_,.34+.2*id0);
  }
  if(skin>.5){ vec3 r_=ray/dist, lean=normalize(n+.018*vec3(id0-.5,fract(id0*7.)-.5,fract(id0*13.)-.5)); pale=mix(pale,haze(reflect(ray,n)),glance(r_,n)*.75); pale+=uGlowC*glint_(r_,lean,skin>1.5&&skin<3.5?.2:.13)*.7; }
  // Close enough to see in: every window has a room behind it, with a floor, a
  // far wall and something standing against it.
  if(px<.085&&k<.5&&low>.5&&(skin<4.5||(skin>5.5&&skin<9.5))){ float in_=1.-smoothstep(.05,.085,px); vec3 r_=ray/dist, al=vec3(-n.z,0.,n.x); vec3 rd=vec3(dot(r_,al)*way_,r_.y,max(.06,-dot(r_,n))), ro=vec3(q*pane,0.);
   float tx=((rd.x>0.?3.1:0.)-ro.x)/(abs(rd.x)<.001?(rd.x>0.?.001:-.001):rd.x), ty=((rd.y>0.?3.45:.3)-ro.y)/(abs(rd.y)<.001?(rd.y>0.?.001:-.001):rd.y), tz=3.3/rd.z, tm=min(tx,min(ty,tz)); vec3 h=ro+rd*tm;
   float h1=fract(id0*13.), h2=fract(id0*29.); float h3=fract(id0*47.); vec3 paper=mix(h1<.17?vec3(.95,.86,.74):h1<.33?vec3(.66,.8,.88):h1<.5?vec3(.93,.72,.72):h1<.67?vec3(.7,.82,.66):h1<.83?vec3(.8,.72,.9):vec3(.96,.9,.62),vec3(.88),.25); vec3 room=paper;
   if(tm==ty) room=rd.y>0.?paper*1.12:mix(vec3(.58,.4,.28),vec3(.5,.46,.52),step(.5,h2))*(.92+.16*step(.5,fract(h.x*2.2)));
   else if(tm==tx) room=paper*.8;
   else { room=paper*(.93+.09*step(.5,fract(h.x*(h2>.6?3.:.01)))); vec2 pic=abs(h.xy-vec2(1.+1.1*h2,2.1)); if(pic.x<.42&&pic.y<.32&&h1>.3) room=pic.x>.35||pic.y>.25?vec3(.3,.2,.16):mix(vec3(.3,.56,.66),vec3(.9,.6,.36),h2); }
   vec3 f_=ro+rd*(2.1/rd.z); if(2.1/rd.z<tm){ float mid=.9+1.3*h1; if(h2<.34){ if(abs(f_.x-mid)<.82&&f_.y<1.12&&(f_.y<.86||abs(f_.x-mid)>.6||f_.y<1.12)) room=mix(vec3(.36,.24,.4),vec3(.2,.38,.4),h1)*(f_.y>.84?1.2:1.); }
    else if(h2<.44){ // A desk, with somebody's screen on.
      if(abs(f_.x-mid)<.62&&f_.y>.98&&f_.y<1.07||abs(abs(f_.x-mid)-.56)<.04&&f_.y<1.) room=vec3(.4,.28,.2); else if(abs(f_.x-mid)<.27&&f_.y>1.17&&f_.y<1.55) room=h3<.5?vec3(.5,.78,1.05):h3<.8?vec3(.16,.18,.26):vec3(.9,.6,.95); }
    else if(h2<.52){ // Bunks.
      if(abs(f_.x-mid)<.95&&(abs(f_.y-1.95)<.1||abs(f_.y-.85)<.1)) room=mix(vec3(.75,.3,.32),vec3(.3,.42,.66),h3); else if(abs(abs(f_.x-mid)-.95)<.045&&f_.y<2.4) room=vec3(.42,.3,.22); }
    else if(h2<.62){ if(abs(f_.x-mid)<.46&&f_.y<2.4){ room=vec3(.34,.22,.16); vec2 b=vec2(f_.x*7.,f_.y*2.1); if(fract(b.y)>.16) room=.35+.5*vec3(hash(floor(b)+id),hash(floor(b)+id+3.),hash(floor(b)+id+7.)); } }
    else if(h2<.82){ float pot=step(abs(f_.x-mid),.17)*step(f_.y,.72); float lf=step(length((f_.xy-vec2(mid,1.25))*vec2(1.1,.85))+.22*hash(floor(f_.xy*7.)+id),.62); room=mix(room,vec3(.24,.44,.28),lf); room=mix(room,vec3(.62,.34,.24),pot); }
    else { float st=step(abs(f_.x-mid),.03)*step(f_.y,1.75), sh=step(abs(f_.x-mid),.3-.1*(f_.y-1.7))*step(1.62,f_.y)*step(f_.y,2.02); room=mix(room,vec3(.25),st); room=mix(room,vec3(1.35,1.2,.9),sh); } }
   room*=1.12-.13*h.z; lamp=mix(lamp,lamp*room*1.12,in_*.85); pale=mix(pale,pale*.4+grade(room*mix(uGain*.5,vec3(.3),uNight))*.62,in_*.74); }
  // Blinds at different heights, and somebody's plant on the sill.
  float drawn=fine*step(open.w-.3*fract(r*83.),q.y)*step(.45,fract(r*61.)); lamp*=1.-.24*drawn; if(skin>.5&&(skin<2.5||skin>5.5)&&skin<8.5) pale=mix(pale,wall*1.25,drawn*.4);
  if(fine>0.&&fract(r*47.)<.16&&q.y<.4&&abs(q.x-.36)<.05) lamp*=.45;
  c=mix(c,mix(pale,lamp,glow*mix(.92,.55,f)),on);
  float bar=max(.5*px/3.1,.016);
  if(hole>.5&&hole<1.5) c=mix(c,wall*.7,on*step(abs(fract(q.x*2.)-.5),bar*2.)); else
  if(skin<.5||skin<1.5||(skin>3.5&&skin<4.5)||(skin>5.5&&skin<8.5)) c=mix(c,wall*1.4,fine*on*max(step(abs(q.x-(open.x+open.y)*.5),bar),step(abs(q.y-(open.z+open.w)*.5),bar)));
  else if(skin<3.5||skin>10.5) c=mix(c,wall*1.3,fine*on*max(step(abs(fract(q.x*2.)-.5),bar*1.6),step(abs(q.y-.62),bar)*step(2.5,skin)));
  else if(skin<5.5){ c=mix(c,wall*.9,on*step(fract(at_.x/9.3),.07)); c=mix(c,wall*1.2,fine*step(.34,q.y)*step(q.y,.4)); }
  else if(skin<9.5){
   // Signs over the shops, a stall riser, and a door in every third bay.
   vec3 sign_=hash(id+vec2(9.,sd))<.5?hex(122.,34.,44.):hash(id+vec2(5.,sd))<.5?hex(38.,66.,84.):hex(60.,46.,40.);
   if(q.y>.79&&q.y<.95) c=mix(sign_*mix(uGain*.8,vec3(1.),.4),hex(255.,238.,206.),fine*step(.3,q.x)*step(q.x,.7)*step(.84,q.y)*step(q.y,.9)*step(.42,hash(vec2(floor(at_.x*3.4),sd)))*.9);
   if(fine>0.&&mod(id.x+sd,3.)<.5){ if(abs(q.x-.5)<.2&&q.y<.66) c=mix(c,wall*.6,step(.155,abs(q.x-.5))); }
   else if(q.y>.1&&q.y<.13) c=wall*1.3;
  }
  else if(skin<10.5){
   // Slab, railing, and the dark behind them.
   if(q.y<.09) c=wall*1.35; else if(q.y<.36){ c=mix(c,wall*.5,.6); c=mix(c,wall*1.1,fine*step(fract(at_.x*3.2),.28)); if(q.y>.33) c=wall*1.25; }
  }
 }
 if(vFx.x>2.5&&vFx.x<3.5) c=mix(c,uSnowC*.86,uSnow*step(.94,hash(floor(vWorld.xz*.9)))*.8);
 if(vFx.x>1.5&&vFx.x<2.5) c=vTint.rgb;
 // A lit window up close: a frame, curtains, and a room with somebody's things
 // in it. See quad in campus.ts for how it comes to know its own size.
 if(vFx.x>1.5&&vFx.x<2.5&&vFx.y>249.5&&vFx.y<250.5&&abs(n.y)<.3&&abs(vTint.a-.7686)>.0022){ float px=dist*uPx, near_=1.-smoothstep(.05,.15,px); if(near_>0.){ vec2 size=floor(vUvW*.5)*.25, m=(vUvW-floor(vUvW*.5)*2.)*size; vec3 al=vec3(n.z,0.,-n.x), r_=ray/dist; vec2 o_=floor((vWorld.xz-al.xz*m.x)*2.+.3); float id=hash(mod(o_,83.)+floor((vWorld.y-m.y)*.7)), i2=fract(id*17.), i3=fract(id*41.);
   vec3 rd=vec3(dot(r_,al),r_.y,max(.08,-dot(r_,n))); float wide=size.x+1.4, tx=((rd.x>0.?wide-.7:-.7)-m.x)/(abs(rd.x)<.001?(rd.x>0.?.001:-.001):rd.x), ty=((rd.y>0.?size.y+.25:-.7)-m.y)/(abs(rd.y)<.001?(rd.y>0.?.001:-.001):rd.y), tz=2.8/rd.z, t=min(tx,min(ty,tz)); vec3 h=vec3(m,0.)+rd*t, tone=vTint.rgb, room=tone*(i2<.4?vec3(1.):i2<.7?vec3(.93,.98,1.06):vec3(1.04,.94,.92));
   if(t==ty) room*=rd.y>0.?1.1:.62; else if(t==tx) room*=.84; else { vec2 pic=abs(h.xy-vec2(size.x*(.25+.5*i3),size.y*.62)); if(pic.x<.34&&pic.y<.26) room=tone*(pic.x>.27||pic.y>.19?vec3(.45,.34,.3):vec3(.5,.72,.8)); }
   vec2 f_=m+rd.xy*(1.7/rd.z); if(1.7/rd.z<t){ float mid=size.x*(.2+.6*i2), x_=abs(f_.x-mid); if(i3<.3){ if(x_<.4&&f_.y<size.y*.72) room=tone*(fract(f_.y*2.4)<.16?vec3(.36,.26,.22):vec3(.4)+.55*vec3(hash(vec2(floor(f_.x*8.),floor(f_.y*2.4)+id)),hash(vec2(floor(f_.x*8.),floor(f_.y*2.4)+i2)),.35)); }
    else if(i3<.52){ if(length((f_-vec2(mid,.75))*vec2(1.,.8))+.2*hash(floor(f_*7.)+id)<.55) room=tone*vec3(.34,.56,.36); else if(x_<.16&&f_.y<.35) room=tone*vec3(.7,.4,.3); }
    else if(i3<.72){ float walk=mid+.35*sin(uTime*.3+id*40.); if(abs(f_.x-walk)<.24&&f_.y<1.15||length(f_-vec2(walk,1.34))<.19) room=tone*vec3(.3,.24,.34); }
    else if(x_<.62&&f_.y<.55) room=tone*vec3(.5,.36,.42); }
   float drape=fract(id*61.); vec3 cloth_=drape<.33?vec3(.8,.42,.42):drape<.66?vec3(.9,.84,.76):vec3(.5,.62,.74); if(drape<.82){ float side_=min(m.x,size.x-m.x); if(side_<size.x*(.12+.1*i2)) room=tone*cloth_*(.86+.16*step(.5,fract(m.x*9.))); } else if(m.y>size.y*(.35+.5*i2)) room=tone*.86*(.94+.08*step(.5,fract(m.y*9.)));
   float edge=min(min(m.x,size.x-m.x),min(m.y,size.y-m.y)), bar=max(.03,px*.6); if(edge<max(.075,px)||(size.x>.95&&abs(m.x-size.x*.5)<bar)||(size.y>1.4&&abs(m.y-size.y*.54)<bar)) room=mix(tone*.36,grade(vec3(.5,.44,.5)*uGain),.35);
   c=mix(c,room,near_*.92); } }
 // Shop windows: shelves along the back wall, with things on them. Told apart by
 // how brightly they are lit. See SHOPLIT in avenue.ts.
 if(vFx.x>1.5&&vFx.x<2.5&&abs(vTint.a-.7686)<.0022&&abs(n.y)<.3&&vFx.y>249.5&&vFx.y<250.5){ float px=dist*uPx, near_=1.-smoothstep(.04,.13,px); if(near_>0.){
   vec2 size=floor(vUvW*.5)*.25, m=(vUvW-floor(vUvW*.5)*2.)*size; vec3 al=vec3(n.z,0.,-n.x), r_=ray/dist; vec2 o_=vWorld.xz-al.xz*m.x; float foot_=vWorld.y-m.y, shop_=hash(floor(o_/9.)+.5), id=hash(mod(floor(o_*2.+.3),83.));
   vec3 rd=vec3(dot(r_,al),r_.y,max(.07,-dot(r_,n))), tone=vTint.rgb, room; float ty=((rd.y>0.?size.y+.2:-.5)-m.y)/(abs(rd.y)<.001?(rd.y>0.?.001:-.001):rd.y), tz=(2.6+2.6*fract(shop_*53.))/rd.z, t=min(ty,tz); vec3 h=vec3(m,0.)+rd*t; float run=dot(vWorld.xz,al.xz)-m.x+h.x;
   // What sort of shop it is, its paint and its floor. Next door is something else.
   float sort_=floor(shop_*6.99), s2=fract(shop_*31.), s3=fract(shop_*77.); vec3 paint_=tone*(s2<.17?vec3(1.,.93,.84):s2<.34?vec3(.62,.8,.78):s2<.5?vec3(.96,.7,.6):s2<.67?vec3(.58,.6,.78):s2<.84?vec3(.86,.88,.66):vec3(.42,.36,.42));
   if(t==ty&&rd.y>0.){ room=mix(paint_,tone,.6)*.95; if(s3<.5){ vec2 g=abs(fract(vec2(run/2.2,h.z/1.8))-.5); if(max(g.x,g.y)<.13) room=vec3(1.2,1.12,.95); } else { if(abs(fract(run/1.6)-.5)<.05) room=tone*.42; if(abs(fract(h.z/2.4)-.5)<.04) room=vec3(1.25,1.1,.85); } }
   else if(t==ty) room=tone*(s3<.3?vec3(.6,.42,.32)*(.86+.2*hash(vec2(floor(run*3.4),floor(h.z*.8+hash(vec2(floor(run*3.4),1.))*3.)))):s3<.6?mix(vec3(.88,.86,.84),vec3(.34,.34,.4),step(.5,fract(.5*(floor(run*1.8)+floor(h.z*1.8))))):s3<.8?vec3(.58,.56,.58):mix(vec3(.5,.22,.26),vec3(.62,.34,.3),step(.8,fract(run*.8))));
   else { room=paint_; float yy=h.y+.5; vec2 cell=vec2(floor(run/.36),floor(yy/.62)), f=fract(vec2(run/.36,yy/.62)); float u=hash(mod(cell,61.)+shop_*7.), u2=hash(mod(cell,61.)+9.+shop_*5.), bay=hash(vec2(floor(run/2.6),shop_*9.));
    vec3 goods=.3+.7*vec3(hash(vec2(u2*9.,1.+s2)),hash(vec2(u2*9.,2.+s2)),hash(vec2(u2*9.,3.+s2)));
    if(sort_<1.){ if(yy<2.9&&bay>.25){ room=tone*vec3(.5,.38,.32); if(f.y<.1) room=tone*vec3(.34,.22,.18); else if(f.x>.1&&f.y<.24+.6*u) room=mix(goods*tone,tone,.12)*(f.y>.16+.52*u?1.15:.94); } }
    else if(sort_<2.){ // Racks of clothes, two high.
      float rail=fract(yy/1.55); if(yy<3.1&&bay>.2){ if(abs(rail-.88)<.02) room=tone*.35; else { vec2 g=vec2(floor(run/.17),floor(yy/1.55)); float len=.2+.35*hash(g+shop_*3.); if(rail<.86&&rail>.86-len-.12) room=tone*(.3+.65*vec3(hash(g+1.+shop_),hash(g+2.+shop_),hash(g+4.+shop_)))*(fract(run/.17)<.16?.72:1.); } } }
    else if(sort_<3.){ // A counter, a menu over it, cups on a shelf.
      if(yy<1.15) room=tone*(yy>1.06?vec3(.95,.86,.74):vec3(.42,.27,.2)*(.9+.14*step(.5,fract(run*3.)))); else if(yy>2.05&&yy<2.95&&fract(run/1.9)>.08){ room=vec3(.13,.15,.16)*1.2; if(fract(yy*6.5)<.42&&fract(run/1.9)>.2&&hash(vec2(floor(run*7.),floor(yy*6.5)))>.32) room=tone*.8; } else if(yy>1.5&&yy<1.75&&fract(run/.2)>.35) room=tone*vec3(.95,.93,.9); }
    else if(sort_<4.){ // Bottles, lit from behind.
      if(yy<1.15) room=tone*(yy>1.06?vec3(.62,.4,.26):vec3(.26,.15,.13)); else if(yy<2.9){ room=vec3(1.05,.72,.36)*mix(.7,1.1,f.y); vec2 b=vec2(fract(run/.15),fract(yy/.5)); if(b.y<.07) room=tone*.26; else if(abs(b.x-.5)<.26*(b.y>.55?.45:1.)&&b.y<.72) room=(.25+.6*vec3(hash(vec2(floor(run/.15),1.)),hash(vec2(floor(run/.15),5.)),hash(vec2(floor(run/.15),8.))*.6)); } }
    else if(sort_<5.){ // A gallery: pictures hung at eye level, no two the same size.
      float g=floor(run/1.5), wd=.24+.22*hash(vec2(g,shop_)), ht=.26+.34*hash(vec2(g,shop_+2.)); vec2 b=abs(vec2(run-(g+.5)*1.5,yy-2.05)); if(b.x<wd&&b.y<ht) room=b.x>wd-.05||b.y>ht-.05?tone*.3:tone*mix(.3+.7*vec3(hash(vec2(g,3.)),hash(vec2(g,4.)),hash(vec2(g,6.))),vec3(.9,.86,.78),step(.5,noise(vec2(run*3.+g*7.,yy*3.)))); }
    else if(sort_<6.){ // Booths along a papered wall.
      if(yy<1.5){ float g=fract(run/2.1); room=g<.36?tone*(.3+.4*vec3(s2,.2+.4*s3,.3))*(yy>1.4?1.25:1.):yy<.85&&yy>.76?tone*vec3(.9,.8,.68):g>.62&&g<.68&&yy<.8?tone*.3:room*.86; } else room*=.94+.1*step(.5,fract(run*1.3))*step(1.6,yy); if(yy>2.3&&yy<2.75&&abs(fract(run/2.1)-.68)<.09) room=vec3(1.25,1.02,.7); }
    else { // Mostly plants.
      if(noise(vec2(run*2.2,yy*2.2)+shop_*9.)>.5-.12*yy*step(yy,2.4)) room=tone*mix(vec3(.2,.4,.24),vec3(.46,.66,.34),hash(floor(vec2(run,yy)*8.))); if(yy<.6&&fract(run/.8)>.2) room=tone*vec3(.72,.42,.3); }
    room*=.9+.1*smoothstep(0.,1.6,yy); }
   // Nearer the glass: a stand with something on it, a lamp on a cord.
   float t1=(.7+.5*s2)/rd.z; if(t1<t){ vec2 q=m+rd.xy*t1; float w_=run-h.x+q.x, gap_=1.7+1.6*s3, k=floor(w_/gap_), mid=(k+.5+.4*(hash(vec2(k,shop_))-.5))*gap_, kind=hash(vec2(k,shop_+3.)), x_=abs(w_-mid);
    vec3 dye=.35+.6*vec3(hash(vec2(k,1.+shop_)),hash(vec2(k,2.+shop_)),hash(vec2(k,3.+shop_)));
    if(sort_<1.5&&kind<.42){ if(x_<.2&&q.y>.3&&q.y<1.02||x_<.15&&q.y<=.3&&x_>.03) room=tone*(q.y>.3?dye:vec3(.26,.24,.36)); else if(length(vec2(x_,q.y-1.18))<.13) room=tone*vec3(.86,.72,.62); }
    else if(sort_>1.5&&sort_<6.&&kind<.5){ if(x_<.44&&q.y>.2&&q.y<.27) room=tone*vec3(.86,.68,.5); else if(x_<.04&&q.y<.2) room=tone*.3; else if(abs(x_-.62)<.13&&q.y<.02) room=tone*dye*.8; else if(x_<.07&&q.y<.42&&q.y>.27) room=tone*vec3(.95,.92,.88); }
    else if(kind<.7){ if(length(vec2(x_,(q.y-.6)*.8))+.16*hash(floor(q*8.)+k)<.3+.18*s2) room=tone*mix(vec3(.24,.46,.3),vec3(.5,.66,.34),hash(vec2(k,9.))); else if(x_<.15&&q.y<.24) room=tone*mix(vec3(.74,.42,.32),dye,.5); }
    if(kind>.35){ float hang=size.y-.55-.4*s3, wd=.1+.1*s2; if(x_<.015&&q.y>hang) room=tone*.4; else if(x_<wd-.3*max(0.,q.y-hang+.1)&&abs(q.y-hang)<.05+.09*s2) room=vec3(1.25,1.1,.82); } }
   vec3 up_=reflect(r_,n); room=mix(room,haze(up_),.12+.5*pow(1.-rd.z,4.));
   float edge=min(min(m.x,size.x-m.x),min(m.y,size.y-m.y)); if(edge<max(.05,px*.8)) room=tone*.32;
   c=mix(c,room,near_*.94); } }
 #ifndef FRAMED
 if(uStyle>.5&&vFx.x<3.5) c=restyle(c,n,dist*uPx,lit);
 #endif
 if(uLitN>0&&vFx.x<3.5&&dist<220.) c+=spill(vWorld,n)*(.1+c*1.25);
 c=mix(c,haze(ray),f*(vFx.x>1.5&&vFx.x<2.5?.6:1.));
 // Rooms are lit from inside, whatever the hour or the weather.
 if(vFx.x>3.5){
  vec3 base=vTint.rgb; float px=dist*uPx, k=vFx.x, near_=1.-smoothstep(.05,.1,px);
  if(k>4.5&&k<5.5){
   // Maple with holes punched through it, thick in some places and thin in others.
   vec2 q=vUvW, cell=q/.19; cell.x+=.5*mod(floor(cell.y),2.); vec2 at=vWorld.xz*.7+vWorld.y*.45;
   float open_=.1+.34*noise(at)+.1*noise(at*2.7), d=length(fract(cell)-.5);
   base*=.93+.12*hash(vec2(floor(vFx.y*.37),3.))+.05*noise(vec2(q.x*3.,q.y*26.));
   if(d<open_&&q.y>.13){
   #ifdef HOLED
    if(px<.035) discard;
   #endif
    base*=mix(1.,.6,near_); }
   base*=1.-.22*step(q.x,.045)*near_;
  } else if(k>5.5&&k<6.5){
   vec2 g=vWorld.xz*vec2(5.,8.); base*=mix(1.,.78+.42*hash(floor(g)),1.-smoothstep(.1,.22,px));
  } else if(k>6.5){
   // Ferns and moss in patches, with the odd flower.
   vec2 g=floor(vec2(vWorld.x+vWorld.z,vWorld.y)*4.5); float r=hash(g), m=noise(g*.13);
   base=mix(hex(38.,84.,58.),hex(112.,158.,72.),clamp(m*.7+r*.45,0.,1.)); if(r>.972) base=hex(232.,170.,190.);
   base*=.82+.36*hash(g+7.);
  } else if(abs(n.y)<.4&&abs(vWorld.x+2545.)<48.&&abs(vWorld.z+366.)<48.&&dot(base,vec3(.34))>.4&&vTint.r>vTint.b*.9) {
   // Painted cinder block in the dorm.
   float row=floor(vWorld.y/.27), u=dot(vWorld.xz,vec2(-n.z,n.x))/.42+.5*mod(row,2.);
   base*=1.+near_*(.04*hash(vec2(floor(u),row))-.02)-near_*.075*max(step(fract(vWorld.y/.27),max(.07,px*3.)),step(fract(u),max(.045,px*2.)));
  } else if(n.y<-.6) {
   // Ceiling boards.
   vec2 b=fract(vWorld.xz/vec2(1.4,5.6)); base*=1.-.12*step(b.x,max(.03,px/1.4))*(1.-smoothstep(.08,.2,px)); base*=.96+.07*hash(floor(vWorld.xz/vec2(1.4,5.6)));
  } else if(n.y>.6) {
   // Polished floors: chips, long joints, and the windows' light lying across.
   base*=mix(1.,.95+.1*hash(floor(vWorld.xz*7.)),1.-smoothstep(.04,.09,px));
   vec2 tile=fract(vWorld.xz/3.2); base*=1.-.13*step(min(tile.x,tile.y),max(.012,px/3.2))*(1.-smoothstep(.1,.25,px));
   base*=1.+.16*smoothstep(.55,.8,noise(vWorld.xz*vec2(.16,.5)+ray.xz/dist*1.6));
  }
  c=base*(n.y>.6?.92:n.y<-.6?.84:abs(n.x)>.7?.8:.96)*mix(vec3(1.),uGain,.12);
 }
 // Only things under the sky get the bright edge along the top.
 gl_FragColor=vec4(c,vFx.x>3.5?.8:1.);
}`
const groundVertex = /* glsl */ `varying vec3 vWorld; void main(){ vWorld=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
const groundFragment = /* glsl */ `
${common}
varying vec3 vWorld; uniform sampler2D uMap,uStreets,uCover,uTrail; uniform float uMirror,uXray; uniform vec4 uExtent; uniform vec3 uStadium,uYear;
vec2 at(vec2 p){ return (p-uExtent.xy)/uExtent.zw; }
void main(){
 vec2 w=vWorld.xz, uv=at(w); vec4 m=texture2D(uMap,uv); if(m.r<.5||(uMirror>.5&&vWorld.y<.3)) discard;
 vec3 ray=vWorld-uEye; float dist=length(ray), px=dist*uPx, near_=1.-smoothstep(.05,.14,px);
 if(uXray>1.5){ vec4 k=texture2D(uStreets,uv)*255.; bool street=abs((k.r-128.)/7.)>0.&&(k.g-128.)/7.<0.; vec2 q=floor(w/30.);
  gl_FragColor=vec4(uXray<2.5?hex(16.,14.,40.)+hex(60.,70.,150.)*step(min(fract(w.x/30.),fract(w.y/30.)),max(.012,px/30.)):uXray<3.5?(.5+.5*cos(6.283*(hash(q+3.1)+vec3(0.,.33,.67))))*.45:uXray<4.5?(street?hex(161.,245.,236.):texture2D(uCover,uv).r>.5?hex(40.,84.,72.):hex(38.,30.,72.)):vec3(exp(-dist/140.)),.3); return; }
 vec4 s=texture2D(uStreets,uv)*255., g=texture2D(uCover,uv);
 float side=(s.r-128.)/7., past=(s.g-128.)/7., node=(s.b-40.)/4., half_=abs(side)-past, foot=(g.a*255.-128.)/24.;
 { vec2 t=(w-vec2(${TRAIL.x}.,${TRAIL.z}.))/vec2(${TRAIL.wide * TRAIL.step}.,${TRAIL.deep * TRAIL.step}.); if(t.x>0.&&t.y>0.&&t.x<1.&&t.y<1.) foot=(texture2D(uTrail,t).r*255.-128.)/40.; }
 float lawn=step(.5,g.r), lot=step(.5,g.g), wood=step(.5,g.b), road=step(past,0.), walk=0.;
 float speck=hash(floor(w/max(.45,px*2.)));
 // The same tones as the pavements that are built by hand.
 vec3 slab=hex(118.,112.,124.)*uGain*.86, day=vec3(smoothstep(1.15,1.7,uGain.g)), tar=mix(hex(84.,71.,110.),hex(81.,78.,86.),max(day.x*.7,uOver*.85))*uGain*.86, line=hex(230.,222.,242.)*uGain*.8;
 vec3 pave=mix(slab,uEarth*1.15,.3), grass=mix(uGrass,uLeafB,wood*.35);
 vec2 joint=fract(w/3.6); pave*=1.-.1*near_*step(min(joint.x,joint.y),max(.03,px/3.6)); pave*=1.+near_*(.06*hash(floor(w/3.6))-.03); pave*=1.+near_*.05*(step(.94,joint.x)+step(.94,joint.y))-near_*.07*smoothstep(.55,.75,noise(w*.37))*step(.4,speck);
 grass*=(.92+.14*step(.62,speck)-.08*step(speck,.1))*mix(1.,.94+.12*noise(w*.06),1.-wood*.3);
 // Blades lean in clumps, some clover, dandelions in the open, and leaves under trees.
 float close_=1.-smoothstep(.03,.075,px);
 if(close_>0.&&g.r>.3){ vec2 t=floor(w*3.4), b=fract(w*3.4); float h=hash(t+2.), patch_=noise(w*.21); grass*=1.+close_*(.16*(b.y-.5)*step(.35,h)+.1*(noise(w*.9)-.5)); grass=mix(grass,grass*vec3(.82,1.02,.8),close_*step(.62,patch_)*step(.4,h));
  vec2 f=floor(w*5.); float q=hash(mod(f,97.)*.731+floor(f/97.)*.37+11.); if(uSnow<.5&&q>.9935&&patch_>.42) grass=mix(grass,(patch_>.56?hex(250.,206.,70.):hex(240.,238.,226.))*min(vec3(1.),uGain*.55),close_); if(wood>.5&&q<.05) grass=mix(grass,mix(uEarth*uGain*.6,uLeafB*.7,step(.022,q)),close_*.85); }
 vec3 c=mix(pave,grass,lawn);
 if(lot>.5){ c=tar; float row=abs(fract(w.y/17.)-.5)*17.; if(px<.5&&row>3.2&&fract(w.x/2.8)<max(.05,px/2.8)) c=mix(c,line,.6); }
 if(foot<0.&&past>0.&&lot<.5) { c=slab*1.04; walk=1.; vec2 flag_=w/1.8, f_=fract(flag_); c*=1.-.1*near_*step(min(f_.x,f_.y),max(.025,px/1.8)); c*=1.+near_*(.07*hash(floor(flag_))-.035); c*=1.-near_*.07*smoothstep(.55,.75,noise(w*.37))*step(.4,speck);
  float up_close=1.-smoothstep(.02,.06,px), bit=hash(floor(w*8.)); c*=1.+up_close*(.09*step(f_.x,.09)*step(.03,f_.x)+.09*step(f_.y,.09)*step(.03,f_.y)-.08*step(.94,f_.x)-.08*step(.94,f_.y)); c*=1.+up_close*(.08*step(.9,bit)-.09*step(bit,.09));
  // The path along the lake is crushed stone, pale and tracked down the middle.
  float shore_=m.g*255.; if(shore_<24.&&w.x<-1478.&&w.x>-2700.&&w.y<-280.){ float grit=hash(floor(w/.17)), k=smoothstep(.0,-.05,foot); vec3 stone=mix(slab*1.16,uEarth*1.2,.3)*mix(.94,1.05,noise(w*.5)); float fine_=1.-smoothstep(.03,.1,px); stone*=1.+fine_*(.13*step(.86,grit)-.13*step(grit,.12)); stone*=1.-.07*smoothstep(.5,.7,noise(w*vec2(.9,.3))); c=mix(c,stone,.35+.65*k); } }
 // Where the lawn meets a path it is worn down to the soil.
 else if(foot<.32&&lawn>.5&&past>0.) c=mix(c,mix(uEarth,grass,.45)*.9,near_*step(.25,speck));
 // Verge, sidewalk, kerb, then the carriageway with its paint.
 if(past>0.&&past<4.8&&half_>2.7&&!(s.a>12.&&s.a<32.)){ float v=step(past,2.)*step(0.,foot); c=mix(slab,grass,v*step(.18,g.r)); walk=1.-v; c*=1.-.12*walk*near_*step(joint.x*joint.y,.02); }
 if(past>0.&&past<max(.35,px*.7)){ c=hex(185.,173.,198.)*uGain*.86; float run=(abs(s.r-128.)>0.?w.x+w.y:w.x)/2.1; c*=1.+near_*(.12*hash(vec2(floor(run),5.))-.06)-near_*.2*step(fract(run),.05); c*=1.-near_*.22*step(past,.1); }
 if(road>.5){
  c=tar*(1.+near_*(.06*step(.9,speck)-.05*step(speck,.08)));
  { float bit=hash(floor(w*7.)+3.), up_close=1.-smoothstep(.02,.06,px); c*=1.+up_close*(.16*step(.92,bit)-.12*step(bit,.1)); }
  if(near_>0.){ // Patches, tar run into the cracks, tire-dark wheel tracks and covers.
   vec2 q=w/vec2(7.3,9.1), pid=floor(q), pf=fract(q); float ph=hash(pid+4.); if(ph>.86&&pf.x>.2&&pf.x<.2+.5*ph&&pf.y>.25&&pf.y<.7) c*=mix(1.,ph>.93?.84:1.12,near_);
   float a_=noise(w*.16), b_=noise(w*.16+31.), crack=smoothstep(.02+px*.12,.0,abs(a_-b_))*step(.46,noise(w*.045+9.)); c*=1.-.17*crack*near_;
   float lane_=abs(abs(fract(side/3.3)-.5)-.23); c*=1.-.07*near_*(1.-smoothstep(.05,.13,lane_))*step(.25,speck);
   vec2 m_=floor(w/23.), mo=(m_+.25+.5*vec2(hash(m_+3.),hash(m_+8.)))*23.; float md=length(w-mo); if(md<.42&&past<-1.) c*=md>.33?.68:(.82+.2*step(.5,fract((w.x+w.y)*4.)));
   if(past>-.55&&past<-.08&&hash(vec2(floor(w.x/19.)+floor(w.y/19.)*7.,3.))>.6&&abs(fract((w.x+w.y)/19.)-.5)<.03) c*=step(.45,fract((w.x-w.y)*4.))>.5?.4:.75; }
  float w1=max(.09,px*.45), fade=1.-smoothstep(.45,.8,px), solid=step(4.,node)*fade, across=abs(side), one_=step(127.,s.a), two=step(36.,s.a)*(1.-one_), dash=max(step(195.,s.a),step(80.,s.a)*two);
  if(half_>6.) { if(two>.5&&half_<11.&&abs(across-.28)<w1*.8) c=mix(c,hex(255.,197.,49.)*uGain*.8,solid*.85); if(dash>.5&&abs(across-half_*(two>.5?.5:.34))<w1) c=mix(c,line,solid); if(two>.5&&half_>11.&&across<1.7&&node>5.) c=mix(across>1.45?hex(185.,173.,198.)*uGain*.86:grass,c,step(near_,0.)*.2); }
  else if(half_>3.) { if(one_>.5&&dash>.5&&abs(across-half_*.34)<w1) c=mix(c,line,solid); if(two>.5&&abs(across-.28)<w1*.8) c=mix(c,hex(255.,197.,49.)*uGain*.8,solid*.85); }
  if(half_>3.7&&past<-.5&&node>.6&&node<3.4&&fract(side/1.5)<.55) c=mix(c,line,fade);
 }
 c=expose(c); float sh=max(dist<900.?shadeAt(vWorld,.15,1.):0.,.42*drift_(w)), shine_=0.; vec3 shaded=mix(vec3(1.),uShadeT,sh); c*=shaded;
 if(road<.5&&lot<.5) c*=1.+near_*(.05*step(.93,speck)-.05*step(speck,.06));
 float clear_=max(road,max(lot*.9,walk*.8));
 c=mix(c,uSnowC*(.86+.14*speck)*shaded,uSnow*(1.-clear_*.82)*step(.06,hash(floor(w/max(1.7,px*2.)))));
 // The bank: grass thinning out into gravel, small stones in it, and dark where
 // the water has been. The rocks themselves are built. See verge.ts.
 { float sd=m.g*255., rim=2.1+1.7*noise(w*.19)+.7*noise(w*.9); if(sd<rim+.6&&lot<.5&&foot>-.02&&road<.5){ float k_=step(hash(floor(w*4.)),1.-smoothstep(rim-.7,rim+.5,sd)), detail=1.-smoothstep(.05,.16,px);
  vec3 rock=mix(hex(150.,104.,112.),mix(slab*1.02,uEarth*1.1,.5),day.x); vec2 q=floor(w*5.5); float h=hash(q); rock*=1.+detail*(.2*step(.8,h)-.17*step(h,.2));
  vec2 big_=w*1.5, k0=floor(big_), f0=fract(big_)-.5; float id_=hash(k0+7.), r_=length((f0-vec2(hash(k0+3.)-.5,hash(k0+5.)-.5)*.4)*vec2(1.,1.3)); if(id_>.45){ float s_=.16+.22*(id_-.45); rock=mix(rock,mix(rock*.62,slab*(.82+.4*id_),step(r_,s_*.86)),step(r_,s_)*detail); }
  rock*=mix(.6,1.,smoothstep(.2,1.5,sd)); c=mix(c,mix(rock,uSnowC*.9,uSnow*.55*step(1.2,sd)),k_); } }
 c+=c*max(0.,exp(-dot(vWorld-uStadium,vWorld-uStadium)/52000.))*uNight;
 c=grade(c)*(1.+uFlash*.6);
 // Streetlights: beside the kerb, always about a pixel wide.
 float k=exp2(max(0.,ceil(log2(px*7./26.)))), step_=26.*k; vec2 id=floor(w/step_);
 vec2 o=(id+.25+.5*vec2(hash(id),hash(id+9.)))*step_; vec2 d=abs(w-o); float by=texture2D(uStreets,at(o)).g*255.;
 if(max(uLamp,uNight)>.3&&by<150.&&d.x<px*.8&&d.y<px*1.6) c=mix(hex(255.,183.,111.),hex(255.,229.,170.),step(.6,hash(id+3.)));
 // Tar is rough, so it only shines toward a low sun. Rain fills the dips, and a
 // puddle is a mirror at a glance.
 if(max(road,max(lot,walk))>.5&&uStyle<.5&&dist<420.){ vec3 r_=ray/dist; float at_g=1.-abs(r_.y); float toward=max(0.,dot(normalize(vec3(r_.x,0.,r_.z)),normalize(vec3(uShadeL.x,.0001,uShadeL.z))));
  c+=uGlowC*pow(toward,10.)*at_g*at_g*(.1+.1*step(.6,speck))*(1.-sh)*uShadeC.z*(1.-uOver)*(1.-uNight*.6)*(1.-uSnow);
  if(uOver>.5&&uSnow<.5){ float dip=noise(w*.19)*.65+noise(w*.71)*.35, wet=smoothstep(.53,.56,dip); float drop=step(.985,hash(floor(w*2.)+floor(uTime*6.))); vec3 up_=vec3(r_.x,-r_.y,r_.z); vec3 sky_=mix(haze(up_),grade(dusk(clamp(378.-up_.y*420.,0.,378.))),clamp(up_.y*2.,0.,1.)); c=mix(c*mix(1.,.82,wet),sky_,(.22+.6*pow(at_g,4.))*wet*(1.-.3*drop)); c+=uGlint*drop*wet*.18; shine_=max(wet,.5)*(1.-.4*drop); } }
 // After dark the tar has a sheen to it, wet or not.
 if(uStyle<.5&&max(road,lot)>.5&&dist<150.) shine_=max(shine_,.3*max(uNight,uLamp)*(1.-noon_())*(1.-uSnow*.8)*(.7+.3*speck));
 // Wet pavement throws the lamps back.
 if(uOver>.5&&max(road,lot)>.5&&hash(floor(vec2(vWorld.x/max(1.,px*1.5),vWorld.z/max(1.,px*1.5)+floor(uTime*4.))))>.975) c=mix(c,uGlint,.55);
 if(uStyle>.5){
  float grit=hash(floor(w/max(.5,px*2.)));
  if(sty(1.)){ float dune=noise(w*vec2(.05,.16)+noise(w*.02)*3.); c=mix(c,mix(hex(120.,128.,100.),hex(196.,188.,138.),dune),road>.5?.45:.72)*vec3(.62,.9,.92); c+=vec3(.24,.46,.4)*caustic(w)*(1.-smoothstep(.3,.9,px)); }
  else if(sty(2.)){ float dune=noise(w*.045)*.6+noise(w*vec2(.05,.3))*.4; vec3 d=mix(uEarth*.8,uSnowC*1.05,dune)*(.94+.1*grit); vec2 k=floor(w/54.), o=(k+.5+(vec2(hash(k),hash(k+4.))-.5)*.5)*54.; float r=length(w-o)/(5.+11.*hash(k+8.)); if(hash(k+2.)>.45&&r<1.25){ d*=r<.86?.74+.2*r:1.2-.25*(r-.86); if(r<.86&&w.x<o.x) d*=.86; } c=mix(c,d,max(road,walk)>.5?.5+.35*step(.5,dune):.95); }
  else if(sty(3.)){ float k=exp2(max(0.,ceil(log2(px)))), size=9.*k; vec2 q=fract(w/size); vec3 g=hex(3.,12.,16.); g+=hex(20.,130.,96.)*step(min(q.x,q.y),max(.02,px/size))*.55; if(lawn>.5) g+=hex(8.,40.,30.)*step(.8,hash(floor(w/max(1.8,px*2.))));
   if(half_>2.7&&abs(past)<max(.3,px*.7)) g=hex(95.,242.,236.)*.8; else if(road>.5){ g=hex(4.,18.,24.); float lane_=abs(fract(side/3.4)-.5)*3.4, run=fract((w.x*.7+w.y)*.012*(side>0.?1.:-1.)-uTime*.45+hash(vec2(floor(side/3.4),1.))); if(lane_<max(.14,px*.5)) g+=hex(60.,255.,170.)*(.16+1.1*smoothstep(.72,1.,run)); }
   c=g; }
  else if(sty(4.)){ float g=noise(w*.23)*.6+noise(w*.9)*.4+(grit-.5)*.16; vec3 tall=mix(hex(66.,116.,54.),hex(186.,186.,88.),grit*.6+noise(w*.05)*.5); if(grit>.985) tall=hash(floor(w))>.5?hex(201.,138.,224.):hex(255.,197.,49.); float hard=max(road,max(walk,lot)); c=mix(c,tall,hard>.5?step(.5,g)*.92:.86); if(hard>.5&&abs(g-.5)<.02) c*=.7; }
  else if(sty(5.)){ if(road>.5){ float l=dot(c,vec3(.33)); c=mix(hex(100.,56.,42.)*(.95+.1*grit),hex(255.,246.,236.),smoothstep(.5,.62,l/max(uGain.g*.62,.01))); } else if(lawn>.5) c=mix(hex(176.,226.,186.),hex(214.,244.,214.),grit); else c=mix(hex(214.,160.,104.),hex(236.,190.,134.),step(.5,fract((w.x+w.y)/3.)))*(1.-.12*near_*step(min(joint.x,joint.y),.05)); if(past>0.&&past<max(.5,px)) c=hex(255.,246.,236.); if(grit>.975&&road<.5) c=hash(floor(w))>.5?hex(226.,48.,66.):hex(255.,208.,76.); }
  else if(sty(6.)&&max(road,lot)>.5){ float rut=smoothstep(.5,.9,abs(fract(side/2.2)-.5)*2.); c=mix(uEarth*uGain*.55,uGrass*.95,step(.6,noise(w*.3)+.2*grit)*.8)*(.92+.12*grit)*(1.-.1*rut); c=expose(c); }
  else if(sty(17.)){ // Game stripes on the grass, and a red carpet for a road.
   if(lawn>.5) c=mix(hex(206.,150.,52.),hex(236.,186.,76.),step(.5,fract((w.x+w.y)/14.)))*(.93+.1*grit);
   else if(road>.5) c=mix(c,mix(hex(178.,28.,52.),hex(206.,44.,62.),grit),.72); }
  else if(sty(10.)) { c+=hex(60.,200.,90.)*.1*(.6+.4*sin(uTime*1.7+w.x*.02)); }
 }
 if(uLitN>0&&dist<220.){ c+=spill(vWorld,vec3(0.,1.,0.))*(.13+c*1.5)*(.92+.16*speck); float hard_=max(road,max(lot,walk*.6)); vec3 r_=ray/dist; r_=normalize(vec3(r_.x,-r_.y,r_.z)+vec3(hash(floor(w*5.))-.5,0.,hash(floor(w*5.)+9.)-.5)*mix(.16,.04,smoothstep(.35,.8,shine_))); c+=glare(vWorld,r_,mix(1.6,7.,smoothstep(.35,.8,shine_)))*(.1+.75*shine_)*hard_; }
 c=mix(c,haze(ray),pool(dist,vWorld.y));
 gl_FragColor=vec4(c,.3+.2*clamp(shine_,0.,1.));
}`
// Past the detailed map: section roads, fields, neighborhoods and woods.
const countyFragment = /* glsl */ `
${common}
varying vec3 vWorld; uniform sampler2D uChart; uniform float uMirror; uniform vec4 uExtent;
void main(){
 vec3 m=texture2D(uChart,(vWorld.xz+${REACH}.)/${REACH * 2}.).rgb;
 vec2 e=vWorld.xz-uExtent.xy; if(m.r>.5||(e.x>0.&&e.y>0.&&e.x<uExtent.z&&e.y<uExtent.w)||(uMirror>.5&&vWorld.y<.3)) discard;
 vec3 ray=vWorld-uEye; float dist=length(ray), px=dist*uPx, town=smoothstep(.12,.42,m.g), wood=smoothstep(.2,.6,m.b);
 vec2 g=vWorld.xz/vec2(402.,201.), id=floor(g); float crop=hash(id);
 vec3 c=mix(mix(uEarth,uGrass,.55),uGrass*1.1,step(.4,crop)); c=mix(c,mix(uEarth,uLeafB,.4),step(.8,crop)*.6);
 float rows=step(.5,fract((crop>.5?vWorld.x:vWorld.z)/max(26.,px*6.))); c*=.94+.1*rows*(1.-town);
 c=mix(c,uEarth*1.05,town*.8); c=mix(c,mix(uLeafA,uGrass,.35),wood*.75);
 float speck=hash(floor(vWorld.xz/max(6.,px*2.))); c*=.86+.26*step(.7,speck);
 c=mix(c,uSnowC*(.84+.14*speck),uSnow*(1.-wood*.45)*step(.08,speck));
 vec2 q=fract(vWorld.xz/804.)*804.; float road=step(min(q.x,q.y),max(9.,px*.9));
 vec2 s=fract(vWorld.xz/vec2(134.,96.))*vec2(134.,96.); road=max(road,town*step(min(s.x,s.y),max(7.,px*.7))*.7);
 c=mix(c,uRoad,road*.7);
 // Close to town it is more of the same town: the same tar, walks and lawns, on
 // streets that run with the compass. No line where the drawn map runs out.
 { vec2 p=vWorld.xz, lo=uExtent.xy, hi=uExtent.xy+uExtent.zw; float off=length(max(max(lo-p,p-hi),0.)), near_=(1.-smoothstep(1100.,2600.,off+500.*noise(p*.004)))*smoothstep(.05,.2,town+.25*(1.-smoothstep(0.,300.,off)));
  if(near_>0.){ vec3 slab=hex(118.,112.,124.)*uGain*.86, tar=mix(hex(84.,71.,110.),hex(81.,78.,86.),smoothstep(1.15,1.7,uGain.g)*.7)*uGain*.86, turf=mix(uGrass,uLeafB,.35*wood)*(.92+.14*step(.62,speck));
   vec2 b=vec2(134.,96.), u=abs(fract(p/b+.5)-.5)*b; float edge=min(u.x,u.y), plot=hash(floor(p/vec2(26.8,48.))+3.), q=max(px*.6,.01);
   vec3 t=mix(turf,mix(slab,uEarth*1.15,.3),step(.74,plot)); if(wood>.7) t=turf; t=mix(t,slab,step(edge,7.6+q)*step(px,3.)); t=mix(t,tar,step(edge,max(4.6,q))); c=mix(c,expose(t),near_); } }
 c=grade(c)*(1.+uFlash*.6);
 // Windows and streetlights, never smaller than a pixel.
 float n=exp2(max(0.,ceil(log2(px*6./34.)))), cell=34.*n; vec2 k=floor(vWorld.xz/cell), o=(k+.25+.5*vec2(hash(k),hash(k+9.)))*cell, d=abs(vWorld.xz-o);
 float on=step(hash(k+3.),mix(.02,.62,town))*step(.3,max(uLamp,uNight));
 float tilt=max(.12,abs(ray.y)/dist);
 if(on>.5&&d.x<px*.8&&d.y<px*.8/tilt) c=mix(hex(255.,183.,111.),hex(255.,229.,170.),step(.6,hash(k+5.)));
 if(sty(3.)){ float k=exp2(max(0.,ceil(log2(px*.4)))), size=60.*k; vec2 u=fract(vWorld.xz/size); c=hex(3.,12.,15.)+hex(20.,130.,96.)*step(min(u.x,u.y),max(.012,px/size))*.6; }
 else if(sty(1.)) c=mix(c,hex(150.,150.,116.),.6)*vec3(.5,.8,.85);
 else if(sty(2.)) c=mix(uEarth*.75,uSnowC,noise(vWorld.xz*.006)*.7+.2*speck);
 c=mix(c,haze(ray),pool(dist,vWorld.y)*.94);
 gl_FragColor=vec4(c,.3);
}`
const screenVertex = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`
const skyFragment = /* glsl */ `
${common}
varying vec2 vUv; uniform vec3 uRight,uUp,uFront; uniform vec2 uLens,uShift; uniform float uAurora,uPuff,uWild; uniform vec4 uBolt,uMoon;
// Heaped clouds, built from balls sitting on a flat base and lit from wherever
// the sun is. Three rows: small ones along the horizon, big ones overhead.
vec4 heap(vec2 p,float row,vec2 sun){ float n_=row<.5?46.:row<1.5?22.:11., wide=around()/n_, base=row<.5?338.:row<1.5?276.:150., tall=row<.5?26.:row<1.5?66.:120.;
 if(p.y>base+1.||p.y<base-max(tall,wide*.46)) return vec4(0.); float x=p.x+uZoom*uTime*(row<.5?.35:row<1.5?.9:1.9), id0=floor(x/wide); vec4 got=vec4(0.); float front=-1e9;
 for(int j=-1;j<2;j++){ float id=mod(id0+float(j),n_), h=hash(vec2(id+3.,row+7.)); if(h>.34+.3*uPuff) continue;
  float cx=(id0+float(j)+.5+(hash(vec2(id,row+2.))-.5)*.5)*wide, w=wide*(.3+.26*hash(vec2(id,row+5.))), b=base-tall*.12*hash(vec2(id,row+9.)); if(abs(x-cx)>w*1.25||p.y>b) continue;
  for(int i=0;i<9;i++){ float f=float(i), s=hash(vec2(id*7.+f,row+11.)), t=(f+.5)/9.*2.-1., r=w*(.17+.17*s)*(1.12-.62*t*t); vec2 o=vec2(cx+t*w*.86,b-r*(.1+.95*hash(vec2(id*5.+f,row+17.))*(1.-t*t))), d=vec2(x,p.y)-o; d+=(noise(vec2(x-cx+id*61.,p.y)*(row<.5?.5:.24))-.5)*r*.34; float q=dot(d,d)/(r*r);
   if(q<1.){ float z=sqrt(1.-q), deep=z*r+s*r*.5; if(deep>front){ front=deep; vec3 n=vec3(d/r,z), l=normalize(vec3(sun.x-(cx-x+p.x),(sun.y-o.y)*1.3-w*.3,w*.7)); got=vec4(clamp(dot(n,l)*.62+.36+.24*(b-p.y)/tall,0.,1.),1.,exp(-length(sun-p)/210.),row); } } } }
 return got; }
void main(){ vec2 q=vUv*2.-1.+uShift; vec3 d=normalize(uFront+uRight*q.x*uLens.x+uUp*q.y*uLens.y);
 if(uEye.x>16000.){ float up=d.y; vec3 c=abyss(uEye.y+up*42.); if(up>.02){ vec2 w=uEye.xz+d.xz*(640.-uEye.y)/up; float far=(640.-uEye.y)/up; c+=(vec3(.28,.5,.5)*caustic(w*.3)+vec3(.12,.2,.2)*step(.62,noise(w*.22+uTime*.4)))*exp(-far*.022); } gl_FragColor=vec4(c,.8); return; }
 vec2 p=onPrint(d); vec3 c=air(vec2(p.x,min(p.y,378.)));
 // The painting covers what is either side of the sun, and the rest is the
 // same again, pulled to meet it at both edges. Out walking or driving it goes
 // round exactly twice, so it holds still when the lens widens with speed.
 float half_=around()*.5, rest=half_-1024., far_=abs(p.x)-1024.;
 float across=uWild>.5||rest<700.?p.x/half_+.5:far_<0.?(p.x+1024.)/2048.:sign(p.x)*far_/(rest/max(1.,floor(rest/1500.+.5)));
 vec4 t=texture2D(uSky,vec2(fract(across),1.-clamp(p.y,1.,398.)/400.));
 float r=length(vec2(p.x,p.y-(378.-uSun.y))), R=mix(87.,40.,smoothstep(.55,.75,uNight))*uDisc, y=p.y-(378.-uSun.y);
 bool band=y>5.*R/87.&&mod(y+3.,11.)<ceil((y-4.)/18.)&&uNight<.6&&uBands>.5;
 if(sty(1.)||sty(3.)) t.a=0.;
 bool star=t.r>.9&&t.g>.8&&t.b>.84;
 // The painting stops partway up. Past that the stars are scattered by
 // direction, or they would smear overhead. The real ones replace both.
 if(p.y<1.||(star&&uMoon.w>.5)) t.a=0.;
 if(r<R&&!band) c=mix(uSunA,uSunB,clamp((y+R)/(R*1.84),0.,1.));
 else if(star) c=mix(c,vec3(1.,.93,.96),min(1.,t.a*max(uStars,uNight*step(uOver,.5)))*(.55+.45*sin(uTime*1.6+floor(p.x)*3.1)));
 else c=mix(c,mix(t.rgb,mix(uCloudA,uCloudB,smoothstep(.18,.62,dot(t.rgb,vec3(.3,.55,.15)))),uCloud),t.a);
 c=(r<R&&!band)?mix(c,vec3(.93,.9,1.),smoothstep(.5,.8,uNight)):star?c:grade(c);
 if(uMoon.w>.5){ float a=atan(d.x,-d.z)-uMoon.x; a=mod(a+3.14159265,6.2831853)-3.14159265; vec2 m=floor(vec2(a*cos(uMoon.y),asin(clamp(d.y,-1.,1.))-uMoon.y)*uZoom*818.)/26.; float r2=length(m);
  if(r2<1.){ float limb=sqrt(max(0.,1.-m.y*m.y)), edge=limb*cos(uMoon.z*6.2831853); bool lit=uMoon.z<.5?m.x>edge:m.x<-edge; float sea=noise(m*3.1+4.); c=lit?mix(hex(246.,240.,226.),hex(196.,190.,204.),smoothstep(.5,.66,sea)):mix(c,hex(70.,66.,104.),.5); }
  else c+=vec3(.16,.16,.2)*exp(-(r2-1.)*1.3)*(1.-abs(uMoon.z*2.-1.)); }
 if(p.y<1.&&uMoon.w<.5){ vec2 g=floor(d.xz/max(d.y,.1)*430.); if(hash(g)>.9988) c=mix(c,vec3(1.,.93,.96),max(uStars,uNight*step(uOver,.5))*(.4+.6*hash(g+3.))*(.6+.4*sin(uTime*1.6+g.x))); }
 if(uPuff>.02){ vec2 s_=vec2(0.,378.-uSun.y); float t_=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)/4.-.375; for(int k=0;k<3;k++){ vec4 h=heap(p,float(k),s_); if(h.y<.5) continue;
   float tone=floor(h.x*4.+t_+.5)/4.; vec3 lit_=mix(uCloudB,vec3(1.,.985,.96),.45*smoothstep(1.,1.5,uGain.g)), dim=mix(uCloudA,air(vec2(p.x,250.)),.38); vec3 k_=mix(dim,lit_,tone); k_+=uGlowC*h.z*(.1+.5*tone*tone)*(1.-uNight*.7);
   k_=mix(grade(k_),haze(d),(k==0?.5:k==1?.2:.04)); c=mix(c,k_,smoothstep(0.,.35,uPuff)*(1.-smoothstep(.2,.8,uOver))*(k==0?.85:.96)); } }
 c*=1.+uFlash*.35;
 if(uOver>.01){ vec2 u=p*vec2(.0085,.024)+vec2(uTime*.05,0.); float n=noise(u)*.55+noise(u*2.3+4.)*.3+noise(u*5.1+uTime*.03)*.15;
  // Faded into itself behind you, where the two ends of it meet.
  float meet=.5*smoothstep(half_-320.,half_,abs(p.x)); if(meet>.001){ u.x-=sign(p.x)*around()*.0085; n=mix(n,noise(u)*.55+noise(u*2.3+4.)*.3+noise(u*5.1+uTime*.03)*.15,meet); }
  float deck=smoothstep(.2,.62,n+(1.-p.y/378.)*.3)*uOver; c=mix(c,grade(mix(uCloudA,uCloudB,floor(n*7.)/6.))*(1.+uFlash*(.5+n)),deck*.94); }
 if(uBolt.y>.01&&p.y<377.){ float q=p.y/16., row=floor(q), k=fract(q);
  float at=uBolt.x+mix(hash(vec2(row,uBolt.z)),hash(vec2(row+1.,uBolt.z)),k)*26.-13.+(noise(vec2(p.y*.02,uBolt.z))-.5)*90.*(1.-p.y/378.);
  float side=at+(p.y-uBolt.w)*.55*sign(hash(vec2(uBolt.z,2.))-.5)+(hash(vec2(row,uBolt.z+5.))-.5)*14.;
  if(abs(p.x-at)<1.6||(p.y>uBolt.w&&p.y<uBolt.w+90.&&abs(p.x-side)<.8)) c=mix(c,vec3(1.,.98,1.),uBolt.y); else c+=vec3(.34,.38,.6)*uBolt.y*exp(-abs(p.x-at)/26.); }
 // The odd shooting star.
 { float beat=floor(uTime/5.5), u=fract(uTime/5.5)*9.; vec2 a=vec2((hash(vec2(beat,1.))-.5)*700.,40.+hash(vec2(beat,2.))*130.), v=p-a-vec2(u*110.,u*42.); float w=dot(v,vec2(-.934,-.357)), h=abs(dot(v,vec2(-.357,.934)));
  if(u<1.6&&w>0.&&w<46.&&h<.8) c=mix(c,vec3(1.,.95,.98),(1.-w/46.)*min(1.,max(uStars-.6,uNight*step(uOver,.5)))); }
 if(uAurora>.01){ float ax=abs(p.x); float w=sin(ax*.011+uTime*.22)+.5*sin(ax*.031-uTime*.37), base=262.+w*26., h=70.+26.*sin(ax*.05+uTime*.6);
  float q=(base-p.y)/h, hem=smoothstep(0.,.16,q), ray2=.55+.45*sin(ax*.17+sin(ax*.04+uTime*.5)*3.);
  if(q>0.&&q<1.) c=mix(c,mix(hex(127.,192.,168.),hex(90.,98.,168.),floor(q*4.)/3.),uAurora*(1.-q)*hem*ray2*.72);
  // On a big night there is a second, taller curtain with a violet hem.
  float w2=sin(ax*.007-uTime*.15)+.6*sin(ax*.019+uTime*.21), b2=196.+w2*34., q2=(b2-p.y)/(120.+30.*sin(ax*.03-uTime*.4)), r2=.5+.5*sin(ax*.11+sin(ax*.03-uTime*.4)*4.);
  if(uAurora>1.&&q2>0.&&q2<1.) c=mix(c,q2<.1?hex(201.,113.,200.):mix(hex(120.,240.,170.),hex(110.,80.,190.),floor(q2*5.)/4.),(uAurora-1.)*(1.-q2)*(.3+.7*r2)*.75); }
 if(uStyle>.5&&p.y<378.){ vec2 s=vec2(p.x,p.y-(378.-uSun.y)); float a=atan(s.y,s.x), lift=378.-p.y; vec2 dot_=floor(p);
  if(sty(1.)){ // The surface, a long way up, and the light coming down from it.
   float top=1.-smoothstep(-20.,210.,p.y); vec2 q=vec2(there(p.x)*(.6+top),(p.y+60.)*3.4)*.13; c+=vec3(.5,.7,.62)*smoothstep(.1,0.,abs(noise(q+uTime*vec2(.5,.3))-noise(q*1.1-uTime*vec2(.35,.4)+4.)))*top;
   float ray_=noise(vec2(there(p.x)*.021+p.y*.012+uTime*.05,uTime*.11)); c+=vec3(.2,.4,.38)*smoothstep(.56,.86,ray_)*(1.-smoothstep(120.,378.,p.y)); }
  else if(sty(2.)){ // Phobos and Deimos, and the bright one is home.
   vec2 m=p-vec2(-215.,96.); m.x*=.8; float d=length(m)+3.*noise(p*.24); if(d<17.) c=mix(hex(150.,118.,104.),hex(214.,184.,160.),step(m.x*.6-m.y,noise(p*.4)*9.-3.))*(noise(p*.32)>.72?.8:1.);
   m=p-vec2(150.,62.); d=length(m*vec2(1.,1.2)); if(d<7.) c=hex(226.,200.,176.); m=p-vec2(-92.,170.); d=length(m); if(d<3.2) c=hex(120.,186.,255.); else if(d<7.) c+=vec3(.1,.22,.4)*(1.-d/7.); if(length(p-vec2(-84.,167.))<1.1) c=vec3(.95); }
  else if(sty(3.)){ // Columns of code, each at its own pace.
   vec2 cell=vec2(8.,11.), id=floor(p/cell), q=floor(fract(p/cell)*vec2(6.,8.)); float s0=hash(vec2(id.x,1.)), run=fract(-id.y*.031+uTime*(.05+.13*s0)+s0*7.), g=step(.48,hash(id*vec2(3.1,1.7)+q*vec2(1.3,2.9)+floor(uTime*1.3+hash(id)*8.)));
   if(q.x<4.5&&q.y<6.5&&hash(vec2(id.x,9.))>.3) c+=g*mix(hex(28.,170.,112.)*pow(run,4.),hex(222.,255.,238.),step(.968,run))*(.35+.65*smoothstep(0.,150.,lift))*.85; }
  else if(sty(6.)){ // The sun is a wheel of Swiss.
   if(length(s)<87.*uDisc){ float R2=87.*uDisc; for(int i=0;i<7;i++){ float f=float(i); vec2 o=vec2(cos(f*2.4),sin(f*2.4))*R2*(.2+.095*f), v2=s-o; float r2=R2*(.1+.09*hash(vec2(f,4.))), d=length(v2); if(d<r2) c=mix(hex(208.,142.,38.),hex(236.,176.,60.),step(0.,v2.y)); else if(d<r2+2.&&v2.y<0.) c=hex(255.,246.,196.); } } }
  else if(sty(7.)){ // Totality: a hole in the sky with a crown on it.
   float R2=87.*uDisc, d=length(s)/R2, crown=(.5+.5*noise(s/length(s)*2.6+9.))*(.62+.38*noise(s/length(s)*9.+20.+uTime*.1))*(1.+.7*abs(cos(a))); c+=hex(200.,216.,255.)*exp(-(d-1.)*mix(3.4,1.15,crown-.2))*crown*step(1.,d)*1.15; if(d>1.&&d<1.05) c=mix(hex(255.,120.,130.),vec3(1.),step(.4,noise(s/length(s)*7.+30.))); if(d<1.) c=vec3(0.,0.,.012);
   vec2 bead=s-vec2(.72,-.7)*R2; float on=smoothstep(.93,1.,sin(uTime*.35)); c+=vec3(1.,.98,.92)*on*(exp(-length(bead)/9.)*1.6+exp(-abs(bead.y)/1.4)*exp(-abs(bead.x)/42.)); }
  else if(sty(8.)){ // The Green Bay lobe, back and a mile thick.
   p.x=there(p.x);
   float edge=94.+34.*noise(vec2(p.x*.012,1.))+16.*noise(vec2(p.x*.05,2.)), deep=lift/edge; if(lift<edge){ float slab=noise(vec2(p.x*.075+noise(p*.03)*2.,p.y*.012)), seam=step(.955,1.-abs(fract(p.x*.031+noise(vec2(p.x*.02,p.y*.02))*1.7)-.5)*2.);
    vec3 ice=mix(hex(47.,122.,176.),hex(160.,224.,244.),clamp(floor((slab*.8+deep*.45)*5.)/5.,0.,1.)); ice=mix(ice,hex(47.,122.,176.),seam*.8); if(lift>edge-6.-5.*slab) ice=hex(244.,252.,255.); c=mix(grade(ice),c,.16); } }
  else if(sty(9.)){ // The band of the galaxy, with its dark lanes.
   float t2=(p.x*.42+(p.y-150.)), w=exp(-t2*t2/9000.), cloud=noise(p*.022)*.6+noise(p*.06)*.4, lane=smoothstep(.5,.72,noise(p*vec2(.013,.03)+7.)*.62+noise(p*.08)*.38)*exp(-t2*t2/2600.); c+=(hex(120.,104.,176.)*.55+hex(255.,214.,190.)*.55*exp(-t2*t2/2400.))*w*cloud*(1.-lane*.9);
   float n1=hash(dot_), n2=hash(dot_+71.); if(n1>.9965-w*.02) c=mix(c,n2>.8?hex(255.,214.,180.):n2<.2?hex(170.,196.,255.):vec3(1.),(.35+.65*n2)*(.7+.3*sin(uTime*2.+n1*900.))); if(n1>.99985){ c=vec3(1.); }
   for(int i=0;i<3;i++){ float f=float(i), beat=floor(uTime/2.1+f*.37), u=fract(uTime/2.1+f*.37)*4.; vec2 o=vec2((hash(vec2(beat,f+1.))-.5)*900.,20.+hash(vec2(beat,f+5.))*180.), v2=p-o-vec2(u*170.,u*84.); float w2=dot(v2,vec2(-.897,-.443)), h2=abs(dot(v2,vec2(-.443,.897))); if(u<1.&&w2>0.&&w2<64.&&h2<1.) c=mix(c,vec3(1.,.97,.92),1.-w2/64.); } }
  else if(sty(10.)){ // Something is holding the clouds in a ring.
   vec2 q=vec2(p.x*.55,(p.y-70.)*1.9); float d=length(q), tw=d*.028-uTime*.3, sw=noise(mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*q*vec2(.024,.024)+9.); c=mix(c,mix(hex(24.,64.,60.),hex(120.,220.,130.),sw),smoothstep(.42,.75,sw)*exp(-pow((d-120.)/70.,2.))*.8); c+=hex(90.,255.,120.)*.22*exp(-d/46.); }
  else if(sty(11.)){ // Someone has been at the moon with a knife.
   float R2=87.*uDisc; vec2 q=s/R2; float hole=0.; for(int i=0;i<2;i++){ vec2 e=q-vec2(i==0?-.36:.36,-.2); if(e.y>-.2&&e.y<.14&&abs(e.x)<(e.y+.2)*.62) hole=1.; } if(q.y>.02&&q.y<.14&&abs(q.x)<(q.y-.02)*.7) hole=1.;
   float grin=q.y-.3+q.x*q.x*.62; if(abs(q.x)<.66&&grin>-.02&&grin<.26-q.x*q.x*.34){ hole=1.; float tooth=abs(fract(q.x*2.6+.25)-.5); if(grin<.1&&tooth<.16) hole=0.; if(grin>.16-q.x*q.x*.3&&abs(fract(q.x*2.6+.75)-.5)<.14) hole=0.; }
   if(length(s)<R2){ if(hole>.5) c=mix(hex(122.,30.,34.),hex(90.,18.,44.),step(.1,q.y)); else if(abs(fract(q.x*2.7+.5+.0*q.y)-.5)<.035) c*=.86; } }
  else if(sty(12.)){ // The bow stands opposite nothing in particular, over the water.
   vec2 q=p-vec2(-210.,392.); float d=(length(q)-232.)/40.; if(d>0.&&d<1.){ float b=floor(d*6.); vec3 k=b<1.?hex(150.,110.,214.):b<2.?hex(96.,150.,232.):b<3.?hex(110.,206.,150.):b<4.?hex(255.,226.,110.):b<5.?hex(255.,168.,96.):hex(244.,104.,116.); c=mix(c,k,.52*smoothstep(0.,60.,lift)); } else if(d<=0.&&length(q)<232.) c=mix(c,vec3(1.),.07); }
  else if(sty(13.)){ // Ice in the air bends the sun into a ring with two false suns.
   float d=length(s), R2=168.; c+=vec3(1.,.94,.86)*.17*exp(-pow((d-R2)/4.,2.)); c+=vec3(1.,.72,.5)*.12*exp(-pow((d-R2+6.)/3.,2.)); for(int i=0;i<2;i++){ vec2 q=s-vec2(i==0?-R2:R2,0.); float e=length(q*vec2(1.,.75)); c=mix(c,mix(hex(255.,236.,210.),hex(255.,178.,140.),clamp((q.x*(i==0?1.:-1.)+8.)/16.,0.,1.)),.85*smoothstep(11.,5.,e)); c+=vec3(1.,.86,.72)*.16*exp(-e/16.); } c+=vec3(1.,.95,.9)*.2*exp(-abs(s.x)/4.)*smoothstep(210.,40.,abs(s.y)); }
  else if(sty(14.)){ // A waterspout, wandering.
   float x0=-190.+26.*sin(uTime*.07), y0=clamp((p.y-150.)/222.,0.,1.), sway=sin(p.y*.021+uTime*.5)*11.*(1.-y0*.4), wide=mix(70.,6.,pow(y0,.5))+8.*smoothstep(.93,1.,y0), d=(p.x-x0-sway)/wide; if(p.y>150.&&abs(d)<1.){ float band=noise(vec2(d*2.+uTime*2.6,p.y*.09-uTime*1.2)); c=mix(c,grade(mix(hex(46.,58.,80.),hex(142.,156.,172.),floor((band*.7+.3*(1.-abs(d)))*5.)/5.))*(1.+uFlash*.6),.92); } if(p.y>352.&&abs(p.x-x0-sway)<30.*noise(vec2(p.x*.2+uTime*3.,p.y*.2))) c=mix(c,hex(190.,204.,214.),.6); }
  else if(sty(15.)){ // Sun through fog, in slats.
   float f=noise(s/length(s)*7.+9.+uTime*.05)*.6+noise(s/length(s)*18.+30.-uTime*.07)*.4; c+=vec3(1.,.9,.76)*.2*smoothstep(.42,.8,f)*exp(-length(s)/300.); }
  else if(sty(16.)){ // Searchlights from the shore, crossing.
   for(int i=0;i<4;i++){ float f=float(i), x0=-330.+f*210., lean=sin(uTime*(.23+.06*f)+f*2.1)*.75, d=abs(p.x-x0-lift*lean)/(3.+lift*.075); if(d<1.) c+=hex(214.,240.,200.)*.2*(1.-d*.5)*(1.-lift/420.); } }
 }
 // Far shore, two thin layers of trees.
 float hx=there(p.x), h=6.+5.*sin(hx*.018)+3.*sin(hx*.053)+3.*hash(vec2(floor(p.x),1.));
 if(p.y>378.-h*1.6) c=mix(haze(d),c,.2);
 if(p.y>378.-h*.8) c=mix(haze(d),grade(mix(uEarth,uSnowC,uSnow*.4)*mix(vec3(1.),uGain,.5)),.5);
 gl_FragColor=vec4(c,0.); }`
const waterVertex = /* glsl */ `varying vec3 vWorld; varying vec4 vClip; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; vClip=projectionMatrix*viewMatrix*w; gl_Position=vClip; }`
const waterFragment = /* glsl */ `
${common}
varying vec3 vWorld; varying vec4 vClip; uniform sampler2D uReflection,uMap; uniform vec4 uExtent; uniform vec2 uSize; uniform float uHorizon;
void main(){
 vec2 uv=vClip.xy/vClip.w*.5+.5, px=floor(uv*uSize); vec3 ray=vWorld-uEye;
 float j=clamp((uHorizon-uv.y)*540.,0.,400.), beat=floor(uTime*5.);
 // Rows shift sideways in short runs, further apart toward the viewer.
 float run=floor((px.x+hash(vec2(px.y,3.))*40.)/(4.+j*.05));
 float shift=floor((hash(vec2(run,px.y+floor(beat*.5+hash(vec2(run,px.y))*4.)))-.5)*(5.+j*.32));
 if(sty(1.)||sty(2.)||sty(3.)){
  float dist=length(ray), px1=dist*uPx; vec2 w=vWorld.xz; vec3 c;
  if(sty(1.)){ // There is no surface here any more, only the old lake bed.
   float dune=noise(w*vec2(.02,.07)+noise(w*.01)*4.); c=mix(uWaterB,uWaterA,floor((dune*.8+.2*hash(floor(w/max(1.2,px1*2.))))*5.)/5.); c+=vec3(.2,.4,.36)*caustic(w*.6)*(1.-smoothstep(.6,2.,px1)); }
  else if(sty(2.)){ // Dry, and cracked into plates.
   vec2 g=w/17., id=floor(g), f=fract(g); float a=9., b=9., who=0.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 o=vec2(float(i),float(j)), k=o+vec2(hash(id+o),hash(id+o+31.))*.86-f; float d=dot(k,k); if(d<a){ b=a; a=d; who=hash(id+o+5.); } else if(d<b) b=d; }
   float gap=sqrt(b)-sqrt(a); c=mix(uWaterB,uWaterA,.45+.5*who)*(.94+.1*hash(floor(w/max(1.,px1*2.)))); c=mix(c,uWaterB*.62,step(gap,max(.05,px1*.05))*(1.-smoothstep(1.5,5.,px1))); c=mix(c,uSnowC,.4*step(.6,noise(w*.012))); }
  else { float wave=sin(w.x*.03+uTime*.9)*sin(w.y*.026-uTime*.7), k=exp2(max(0.,ceil(log2(px1*.22)))), size=16.*k; vec2 q=fract((w+wave*3.)/size); float line=step(min(q.x,q.y),max(.03,px1/size)); c=hex(2.,12.,18.)+mix(hex(16.,110.,130.),hex(95.,242.,236.),smoothstep(.2,1.,wave))*line*.8; vec2 id=floor(w/size); if(hash(id+floor(uTime*.6))>.975) c+=hex(30.,140.,110.)*.6; }
  c=mix(grade(c),haze(ray),pool(dist,0.)*.85); gl_FragColor=vec4(c,0.); return; }
 if(uIce>.5){
  // A lid of ice: wind-packed snow, dark clear patches, and long pressure cracks.
  float dist=length(ray), wide=max(1.2,dist*uPx*2.); vec2 g=floor(vWorld.xz/wide)*wide;
  float drift=noise(g*vec2(.011,.03)+7.)*.6+noise(g*.05)*.4, speck=hash(floor(vWorld.xz/wide));
  vec3 c=mix(uWaterB,uWaterA,smoothstep(.34,.6,drift)); c=mix(c,uSnowC,smoothstep(.52,.72,drift+speck*.08));
  vec3 mirror=texture2D(uReflection,vec2((px.x+floor((hash(vec2(px.y,2.))-.5)*6.)+.5)/uSize.x,1.-uv.y)).rgb;
  c=mix(c,mirror,(1.-smoothstep(.4,.66,drift))*.42);
  float crack=abs(noise(g*.013+noise(g*.05)*.5)-.5); c=mix(c,uSnowC*1.05,step(crack,.006+.004*wide/dist*100.)*.8);
  // Skates have been here.
  vec2 rink=min(abs(vWorld.xz-vec2(-1206.,-304.)),abs(vWorld.xz-vec2(-1206.,-304.))); float oval=length(rink/vec2(38.,24.));
  if(oval<1.) c=mix(uWaterB*1.12,uSnowC,step(.86,noise(vec2(atan(vWorld.z+304.,vWorld.x+1206.)*3.,oval*26.)))*.6); else if(oval<1.12) c=uSnowC*1.04;
  if(speck>.985&&hash(vec2(speck,floor(uTime*2.+speck*300.)))>.6) c=uGlint;
  c=grade(c)*(1.+uFlash*.5); c=mix(c,haze(ray),pool(dist,0.)*.8); gl_FragColor=vec4(c,0.); return; }
 vec3 r=texture2D(uReflection,vec2((px.x+shift+.5)/uSize.x,1.-uv.y+shift*.3/uSize.y)).rgb;
 vec3 c=mix(grade(mix(uWaterA,uWaterB,clamp(j/170.,0.,1.))),r,clamp(.9-j/420.,.46,.9));
 vec2 p=onPrint(normalize(vec3(ray.x,0.,ray.z))); float hot=step(abs(p.x),130.*hash(vec2(px.y,floor(uTime*.7)))+18.);
 for(int i=0;i<3;i++){ float fi=float(i), len=4.+hash(vec2(px.y,fi+20.))*18.;
  float cell=floor((px.x+hash(vec2(px.y,fi))*60.+uTime*(fi-1.)*2.)/len), h=hash(vec2(cell,px.y+fi*31.+floor(uTime*1.4+hash(vec2(cell,fi))*9.)));
  if(h<(hot>.5?.16:.075)) c=mix(c,h<.032?mix(hex(20.,20.,46.),uWaterB*.8,.6):grade(hot>.5?uGlint:mix(uWaterA,uGlint,.35)+.06),(hot>.5?.8:.42)*fract(h*97.)); }
 // Close in, the lake is clear to the bottom. The bed wobbles as the surface
 // bends the light, and the light itself gathers into moving threads.
 if(uStyle<.5||uStyle>8.){ float far_=length(ray); if(far_<520.&&uIce<.5){ vec2 w=vWorld.xz, m=(w-uExtent.xy)/uExtent.zw, u=1./uExtent.zw; float near_=0.;
  for(int i=0;i<6;i++){ float a=float(i)*1.047; vec2 o=vec2(cos(a),sin(a)); near_+=texture2D(uMap,m+o*7.*u).r*.6+texture2D(uMap,m+o*18.*u).r*.4; }
  near_/=6.; float down=clamp(-ray.y/far_,0.,1.), clear_=smoothstep(.03,.42,near_)*smoothstep(.05,.5,down+.12)*(1.-smoothstep(300.,520.,far_));
  if(clear_>.01){ float s=.7+far_*.004; vec2 bend=vec2(noise(w*.5/s+uTime*vec2(.5,.31)),noise(w*.5/s+9.-uTime*vec2(.37,.44)))-.5; vec2 g=w+bend*2.6*s; float px1=max(.5,far_*uPx*2.);
   vec2 q=floor(g/px1)*px1; float stone=hash(floor(g/max(1.1,px1*2.))), weed=noise(q*.11+4.);
   vec3 bed=mix(uEarth*uGain*1.05,uWaterA*1.1,.34); bed*=.9+.2*step(.6,stone)-.16*step(stone,.14); bed=mix(bed,uGrass*.6,smoothstep(.58,.72,weed)*.6);
   bed=mix(bed,uWaterA,.62-.5*near_); bed+=mix(uGlint,uGlowC,.3)*caustic(q*.9)*(.34-.2*uNight)*max(.25,1.-uOver); 
   c=mix(c,grade(bed),clear_*.78); }
  // A line of foam where it meets the shore, coming and going.
  float lap=near_+.05*sin(uTime*.8+w.x*.16+w.y*.12); if(far_<340.) c=mix(c,mix(uSnowC,uGlint,.4),step(.47,lap)*step(.36,hash(floor(w/max(.7,far_*uPx*2.))+floor(uTime*1.5)))*.55); } }
 // Cocoa comes with marshmallows, and a wake with foam.
 if(sty(5.)){ vec2 g=vWorld.xz/34., id=floor(g); vec2 o=id+.5+(vec2(hash(id),hash(id+3.))-.5)*.6+vec2(sin(uTime*.2+id.y),cos(uTime*.17+id.x))*.06; vec2 d=(vWorld.xz-o*34.); float r2=4.+6.*hash(id+6.); if(hash(id+1.)>.45){ if(max(abs(d.x),abs(d.y))<r2&&length(d)<r2*1.25) c=mix(hex(255.,240.,232.),hex(255.,206.,214.),step(r2*.35,d.x+d.y)); else if(length(d)<r2*1.7) c=mix(c,hex(196.,140.,108.),.6); } else if(noise(vWorld.xz*.05+uTime*.05)>.72) c=mix(c,hex(196.,140.,108.),.5); }
 // Rain rings.
 if(uOver>.5){ vec2 cell=floor(vWorld.xz/7.); float seed=hash(cell), age=fract(uTime*.9+seed*7.), d=length(fract(vWorld.xz/7.)-.5); if(length(ray)<420.&&abs(d-age*.42)<.05) c=mix(c,uGlint,(1.-age)*.4); }
 if(uLitN>0){ vec3 r_=normalize(ray); r_=normalize(vec3(r_.x,-r_.y,r_.z)+vec3(shift*.012,0.,(hash(px+beat)-.5)*.12)); c+=glare(vWorld,r_,1.1)*.8+spill(vWorld,vec3(0.,1.,0.))*.4; }
 c*=1.+uFlash*.6;
 c=mix(c,haze(ray),fog(length(ray))*.35+(pool(length(ray),0.)-fog(length(ray)))*.8);
 gl_FragColor=vec4(c,0.); }`

export type Shot = {
  leg: string
  p: number
  time: number
  // Top and bottom of the opening the flight shows through, in screen heights.
  view: [number, number]
  night: number
  px: number
  py: number
  // Where the painted skyline sits: left, top, width and height, as shares of
  // the canvas.
  match?: number[] | null
  // Off the rides: somebody is walking around, and the camera follows them.
  free?: Free | null
}
export type Free = {
  eye: [number, number, number]
  look: [number, number, number]
  fov: number
  // Whether there is a roof overhead.
  room: boolean
  // Somewhere the city can't be seen from at all.
  away?: boolean
  // Leans the picture over, in radians.
  roll?: number
  // How dark it is, when that shouldn't follow the scene.
  night?: number
  // Framed for this screen already, so nobody should move it.
  set?: boolean
  // How fast it feels and how hard they are boosting, both 0 to 1.
  rush?: number
  boost?: number
  // What the camera is following, when that isn't the middle of the picture.
  on?: [number, number, number]
  // How bright a lamp somebody is holding, under the lake.
  torch?: number
}
// A dynamic thing built from boxes: middle x, bottom y, middle z, width, height,
// depth, colour, how much it glows, how far it is turned, and how
// steeply its far end climbs.
export type Bit = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number?,
  number?,
  number?,
]
export type Prop = {
  at(
    x: number,
    y: number,
    z: number,
    yaw?: number,
    pitch?: number,
    roll?: number,
    size?: number,
  ): void
  show(on: boolean): void
  drop(): void
}
// Somebody made of boxes, with joints: six pieces, each hung from a point.
export type Limb = { at: [number, number, number]; bits: Bit[] }
export type Pose = {
  x: number
  y: number
  z: number
  yaw: number
  pitch?: number
  roll?: number
  size?: number
  // Each limb's swing forward and out to the side, in radians.
  swing?: number[]
  side?: number[]
  // How white they have gone, 0 to 1.
  frost?: number
  // How bent the elbows are. Left out, they go by the swing.
  flex?: number
  // The ground under them, for the shadow, when that isn't where their feet are.
  floor?: number
}
export type Figure = {
  pose(p: Pose): void
  show(on: boolean): void
  drop(): void
}
// A lot of small blocks in one go: snow, sparks, coins, a trail to follow.
export type Swarm = {
  set(
    i: number,
    x: number,
    y: number,
    z: number,
    size: number,
    ink: number,
    glow?: number,
  ): void
  // How many of them to draw.
  draw(n: number): void
  drop(): void
}
// Something on the street, as a box.
export type Wheels = {
  i: number
  x: number
  y: number
  z: number
  yaw: number
  long: number
  wide: number
  vx: number
  vz: number
  bus: boolean
}
// What the X-ray shows on the right of its split.
export const xrays = ["raw", "wire", "pieces", "map", "depth"] as const
// Somebody who isn't part of the scene: whoever is walking, and anyone else who
// has the page open.
export type Guest = {
  x: number
  y: number
  z: number
  size: number
  // The picture, with the fraction choosing their clothes.
  kind: number
  // Which way they are headed.
  dx: number
  dz: number
}
const GUESTS = 48,
  // Room on the streets for the buses that are really out there.
  REAL = 90
// Where things are in the painting, and how big the Capitol looks from the lake.
const FIT = {
  x: 0.753,
  y: 0.654,
  tall: 0.284,
  sun: 0.474,
  disc: 0.154,
  angle: 2.72,
  base: 1.65,
}
export type Engine = Awaited<ReturnType<typeof createEngine>>
// Theme fields and the uniforms they drive.
const tints = {
  glow: "uGlowC",
  edge: "uEdge",
  haze: "uHazeC",
  sunA: "uSunA",
  sunB: "uSunB",
  earth: "uEarth",
  grass: "uGrass",
  road: "uRoad",
  waterA: "uWaterA",
  waterB: "uWaterB",
  glint: "uGlint",
  rim: "uRim",
  leafA: "uLeafA",
  leafB: "uLeafB",
  cloudA: "uCloudA",
  cloudB: "uCloudB",
  snowC: "uSnowC",
} as const
const dials = {
  bands: "uBands",
  stars: "uStars",
  over: "uOver",
  cloudMix: "uCloud",
  lamp: "uLamp",
  leaf: "uLeaf",
  snow: "uSnow",
  ice: "uIce",
  mist: "uMist",
  festive: "uFestive",
  disc: "uDisc",
} as const
// The kinds of world that still have a lawn. See styles in themes.ts.
const grassy = [0, 6, 7, 9, 10, 11, 12, 14, 15, 16]
// How much heaped cloud each scene has over it.
const puffs: Record<string, number> = {
  summer: 1,
  spring: 0.9,
  fall: 0.8,
  gameday: 0.75,
  dusk: 0.6,
  cows: 0.9,
  prairie: 1,
  mastodon: 0.5,
  winter: 0.5,
  bozho: 0.7,
  bucky: 0.7,
  lanterns: 0.35,
}
const loose = ["dark", "rise", "aurora", "show", "garland", "steam"] as const
// A theme as one flat row of numbers, so two of them can be blended.
function flatten(t: Theme) {
  const ink = (h: string) => rgb(h).map((v) => v / 255)
  return [
    ...t.grad.flatMap(ink),
    ...t.lights.flatMap(ink),
    ...t.gain,
    ...(Object.keys(tints) as (keyof typeof tints)[]).flatMap((k) => ink(t[k])),
    ...(Object.keys(dials) as (keyof typeof dials)[]).map((k) => t[k]),
    ...loose.map((k) => t[k]),
  ]
}
type City = ReturnType<typeof buildCampus> & ReturnType<typeof paintGround>
// Lets the page answer a scroll or a tap between two pieces of work.
const breathe = () => new Promise<void>((done) => setTimeout(done))
async function raise({ files, built }: Head): Promise<City> {
  const { data, map, streets, cover, tidy, paved } = files,
    city = await built
  if (city) map.level = city.level
  else {
    map.ways = readStreets(streets)
    map.level = levelRoads([...map.ways, ...beds()], terrain(map))
  }
  return city
    ? { ...city, height: terrain(map) }
    : {
        ...buildCampus(data, map, tidy),
        ...paintGround(readStreets(streets), cover, readPaved(paved)),
      }
}
export async function createEngine(canvas: HTMLCanvasElement, root = "/map/") {
  ColorManagement.enabled = false
  const gl = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
  })
  const head = await start(root).catch((e) => {
      gl.dispose()
      throw e
    }),
    files = head.files,
    { image, wide, region } = files
  gl.outputColorSpace = LinearSRGBColorSpace
  gl.autoClear = false
  gl.setPixelRatio(1)
  const world = await raise(head)
  replant(world.sprites, world.trail, world.lines, world.height)
  used()
  const lens = new PerspectiveCamera(30, 1, 4, 12000),
    mirror = new PerspectiveCamera(30, 1, 4, 12000),
    flatCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const target = () =>
    new WebGLRenderTarget(4, 4, {
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    })
  const scene = target(),
    reflection = target(),
    glowA = target(),
    glowB = target()
  scene.depthTexture = new DepthTexture(4, 4)
  for (const t of [glowA, glowB]) {
    t.texture.minFilter = t.texture.magFilter = LinearFilter
    t.depthBuffer = false
  }
  const trash: { dispose(): void }[] = [scene, reflection, glowA, glowB]
  const keep = <T extends { dispose(): void }>(v: T) => (trash.push(v), v)
  const mask = keep(new Texture(image))
  mask.flipY = false
  mask.minFilter = mask.magFilter = LinearFilter
  mask.generateMipmaps = false
  mask.needsUpdate = true
  const [paint, cover] = [world.lines, world.floor].map((data) => {
    const t = keep(new DataTexture(data, COLS, LINES, RGBAFormat))
    t.minFilter = t.magFilter = LinearFilter
    t.needsUpdate = true
    return t
  })
  const trail = keep(
    new DataTexture(world.trail, TRAIL.wide, TRAIL.deep, RedFormat),
  )
  trail.minFilter = trail.magFilter = LinearFilter
  trail.needsUpdate = true
  const sky = keep(paintSky())
  sky.wrapS = RepeatWrapping
  along(0.68)
  await breathe()
  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSun: { value: new Vector3() },
    uEye: { value: new Vector3() },
    uTorch: { value: new Vector4(0, 0, 1, 0) },
    uLitN: { value: 0 },
    uLitA: { value: Array.from({ length: LIT }, () => new Vector4()) },
    uLitB: { value: Array.from({ length: LIT }, () => new Vector4()) },
    uLitC: { value: Array.from({ length: LIT }, () => new Vector4()) },
    uZoom: { value: 1 },
    uWild: { value: 0 },
    uDisc: { value: 1 },
    uPx: { value: 0.001 },
    // How many pixels stand where the print had one.
    uDot: { value: 1 },
    uStyle: { value: 0 },
    uAlone: { value: 0 },
    // A patch of town with nobody in it: west, east, north, south.
    uEmpty: { value: new Vector4(0, 0, 0, 0) },
    uMown: { value: new Vector4(0, 0, 0, 0) },
    uSky: { value: sky },
    uMap: { value: mask },
    uStreets: { value: paint },
    uCover: { value: cover },
    uTrail: { value: trail },
    // Who the camera is following, so nothing stands in between.
    uFollow: { value: new Vector4() },
    uExtent: { value: [MAP.x0, MAP.z0, MAP.w, MAP.d] },
    uMirror: { value: 0 },
    uStadium: { value: new Vector3(...world.stadium) },
    uReflection: { value: reflection.texture },
    uSize: { value: new Vector2() },
    uXray: { value: 0 },
    // What the sun can see: its picture, how to look a spot up in it, where the
    // middle is with how dark and how soft, the tint, and the way to the sun.
    uShadow: { value: null },
    uShadeM: { value: new Matrix4() },
    uShadeC: { value: new Vector4() },
    uShadeR: { value: 1 },
    uShadeT: { value: new Vector3(0.6, 0.6, 0.8) },
    uShadeL: { value: new Vector3(0, 1, 0) },
    // Where the real moon is, how much of it is lit, and whether it is up.
    uMoon: { value: new Vector4(0, 0, 0, 0) },
    uSplit: { value: 2 },
    // This year, how many years a building takes to go up, and when the lamps
    // and signs arrived.
    uYear: { value: new Vector3(0, 3, 1912) },
    uYears: { value: null },
    ...gulpUniforms(),
    uHorizon: { value: 0.5 },
    uShow: { value: 0 },
    uAurora: { value: 0 },
    uPuff: { value: 0 },
    uSprites: { value: keep(paintSprites()) },
    uRight: { value: new Vector3() },
    uUp: { value: new Vector3() },
    uFront: { value: new Vector3() },
    uLens: { value: new Vector2() },
    uShift: { value: new Vector2() },
    uGrad: { value: Array.from({ length: 7 }, () => new Vector3()) },
    uLights: { value: Array.from({ length: 3 }, () => new Vector3()) },
    uFlash: { value: 0 },
    // How hard the town is dancing, and to how many beats a second.
    uGroove: { value: new Vector2(0, 2) },
    uCheer: { value: 0 },
    uBolt: { value: new Vector4() },
    uBurst: { value: new Vector4(...world.stadium, 1) },
    ...Object.fromEntries(
      Object.values(tints).map((u) => [u, { value: new Vector3() }]),
    ),
    uGain: { value: new Vector3(1, 1, 1) },
    ...Object.fromEntries(Object.values(dials).map((u) => [u, { value: 0 }])),
  } as Record<string, { value: any }> // eslint-disable-line @typescript-eslint/no-explicit-any
  const material = (vertexShader: string, fragmentShader: string, extra = {}) =>
    keep(
      new ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...extra }),
    )
  const solid = new Scene(),
    wet = new Scene(),
    sparks = new Scene(),
    backdrop = new Scene(),
    post = new Scene()
  const add = (to: Scene, m: Mesh | Points | LineSegments) => {
    m.frustumCulled = false
    to.add(m)
    return m
  }
  const land = keep(new BufferGeometry())
  // The graphics card keeps its own copy, so the page can let go of this one.
  const lend = <T extends BufferAttribute>(a: T, key: keyof City) => {
    a.onUpload(() => {
      a.array = new (a.array.constructor as Uint8ArrayConstructor)(0)
      delete (world as Partial<City>)[key]
    })
    return a
  }
  const faces = world.index.length / 3
  land.boundingSphere = new Sphere(new Vector3(), 9000)
  land.setAttribute(
    "position",
    lend(new BufferAttribute(world.position, 3), "position"),
  )
  land.setAttribute(
    "normal",
    lend(new BufferAttribute(world.normal, 4, true), "normal"),
  )
  land.setAttribute(
    "tint",
    lend(new BufferAttribute(world.color, 4, true), "color"),
  )
  land.setAttribute("uv", lend(new BufferAttribute(world.uv, 2), "uv"))
  land.setAttribute("fx", lend(new BufferAttribute(world.fx, 4), "fx"))
  land.setIndex(lend(new BufferAttribute(world.index, 1), "index"))
  // Two sides of every triangle, which leaves out most of the diagonals. The page
  // let go of its copy of the city, so this reads it back from the card, once.
  let edges: WebGLBuffer | null = null
  function sketch(out: { starts: Int32Array; counts: Int32Array }, n: number) {
    const { ELEMENT_ARRAY_BUFFER, LINES, UNSIGNED_INT } = raw,
      own = raw.getParameter(raw.ELEMENT_ARRAY_BUFFER_BINDING)
    if (!edges) {
      const all = new Uint32Array(faces * 3),
        pairs = new Uint32Array(faces * 4)
      raw.getBufferSubData(ELEMENT_ARRAY_BUFFER, 0, all)
      for (let i = 0, k = 0; i < all.length; i += 3) {
        pairs[k++] = all[i]
        pairs[k++] = all[i + 1]
        pairs[k++] = all[i + 1]
        pairs[k++] = all[i + 2]
      }
      edges = raw.createBuffer()
      raw.bindBuffer(ELEMENT_ARRAY_BUFFER, edges)
      raw.bufferData(ELEMENT_ARRAY_BUFFER, pairs, raw.STATIC_DRAW)
    }
    raw.bindBuffer(ELEMENT_ARRAY_BUFFER, edges)
    for (let i = 0; i < n; i++)
      raw.drawElements(
        LINES,
        (out.counts[i] / 3) * 4,
        UNSIGNED_INT,
        (out.starts[i] / 3) * 4,
      )
    // The buffer is part of what the mesh remembers, so it goes back.
    raw.bindBuffer(ELEMENT_ARRAY_BUFFER, own)
  }
  // Draws only the cells of a mesh that this view can see, in one call.
  const frustum = new Frustum(),
    clip = new Matrix4(),
    planes = new Float32Array(24),
    raw = gl.getContext() as WebGL2RenderingContext,
    many = raw.getExtension("WEBGL_multi_draw"),
    // Drawn as lines while the X-ray shows the wires.
    wires = { on: false },
    drawn = { faces: 0, calls: 0 }
  const gulps = gulper(raw, land, uniforms as never, () => (sunAt.x = 1e9))
  // Whether the camera is in a room.
  let walled = false
  const celled = (
    mesh: Mesh,
    cells: Float32Array,
    holed = false,
    // What can be seen from here, for the city itself.
    known?: () => Uint8Array | null,
  ) => {
    const most = cells.length / STRIDE,
      out = {
        starts: new Int32Array(most),
        counts: new Int32Array(most),
        far: new Float32Array(most),
        order: new Uint16Array(most),
      }
    let n = 0
    mesh.onBeforeRender = (_, __, cam) => {
      clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      frustum.setFromProjectionMatrix(clip)
      frustum.planes.forEach((p, i) => {
        planes[i * 4] = p.normal.x
        planes[i * 4 + 1] = p.normal.y
        planes[i * 4 + 2] = p.normal.z
        planes[i * 4 + 3] = p.constant
      })
      const eye = uniforms.uEye.value as Vector3
      n = pickCells(
        cells,
        planes,
        eye,
        uniforms.uPx.value * (uniforms.uMirror.value ? 2.2 : 0.85),
        out,
        walled ? WALLS : undefined,
        holed,
        known?.(),
      )
      mesh.geometry.setDrawRange(
        n ? out.starts[0] / 4 : 0,
        n && !(wires.on && mesh.geometry === land) ? out.counts[0] : 0,
      )
      drawn.calls += n
      for (let i = 0; i < n; i++) drawn.faces += out.counts[i] / 3
    }
    // The rest follow while the program and buffers are still bound.
    mesh.onAfterRender = () => {
      const { TRIANGLES, UNSIGNED_INT } = raw
      if (n && mesh.geometry === land) gulps.drawn()
      if (wires.on && mesh.geometry === land) return sketch(out, n)
      if (n < 2) return
      if (many)
        many.multiDrawElementsWEBGL(
          TRIANGLES,
          out.counts,
          1,
          UNSIGNED_INT,
          out.starts,
          1,
          n - 1,
        )
      else
        for (let i = 1; i < n; i++)
          raw.drawElements(
            TRIANGLES,
            out.counts[i],
            UNSIGNED_INT,
            out.starts[i],
          )
    }
    return mesh
  }
  // The city is drawn by one of two shaders. This one never throws a pixel away,
  // so a graphics card can skip whatever is hidden before shading it.
  const whole = material(landVertex, landFragment, { side: DoubleSide }),
    // This one can, for walls full of holes and for reflections.
    pierced = material(landVertex, landFragment, {
      side: DoubleSide,
      defines: { HOLED: "" },
    }),
    // And the boards keep their own looks in every scene, so they stay legible.
    framed = material(landVertex, landFragment, {
      side: DoubleSide,
      defines: { HOLED: "", FRAMED: "" },
    }),
    // Everything drawn by whichever suits the pass.
    walls: Mesh[] = [],
    lines = sightlines(world.keys, world.cells, world.corners, files.sight)
  const inView = () => (uniforms.uMirror.value ? null : lines.now)
  walls.push(
    add(
      solid,
      celled(new Mesh(land, whole), world.cells, false, inView),
    ) as Mesh,
  )
  add(solid, celled(new Mesh(land, pierced), world.cells, true, inView))
  // The town as the sun sees it, for shadows. It is taken again only once the
  // camera has moved on, since nothing it shows ever moves.
  const sunny = new Scene(),
    sunCam = new OrthographicCamera(-1, 1, 1, -1, 1, 2400),
    sunView = new WebGLRenderTarget(4, 4, {
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    }),
    sunAt = { x: 1e9, z: 0, r: 1, size: 0 }
  let shaded = 0
  sunView.depthTexture = new DepthTexture(4, 4)
  sunView.depthTexture.minFilter = sunView.depthTexture.magFilter =
    NearestFilter
  trash.push(sunView)
  uniforms.uShadow.value = sunView.depthTexture
  add(
    sunny,
    celled(
      new Mesh(
        land,
        // Its own list of uniforms, so it never reads what it is drawing.
        keep(
          new ShaderMaterial({
            uniforms: {
              uYear: uniforms.uYear,
              uYears: uniforms.uYears,
              uExtent: uniforms.uExtent,
              uGone: uniforms.uGone,
              uGulp: uniforms.uGulp,
            },
            // The time machine takes shadows away along with their buildings.
            vertexShader: `uniform sampler2D uYears; uniform vec4 uExtent; uniform vec3 uYear;
${gulpHead}
void main(){ vec3 p=gulp(position); if(uYear.x>.5){ vec4 y=textureLod(uYears,(position.xz-uExtent.xy)/uExtent.zw,0.); float born=1840.+floor(y.r*255.+.5), low=y.g*255.*.25; if(y.b>.5){ float k=clamp((uYear.x-born)/uYear.y+1.,0.,1.); p.y=k<.01?-60.:low+(position.y-low)*k*k*(3.-2.*k); } else if(uYear.x<uYear.z&&position.y>1.) p.y=-60.; }
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
            fragmentShader: `void main(){ gl_FragColor=vec4(1.); }`,
            side: DoubleSide,
            colorWrite: false,
          }),
        ),
      ),
      world.cells,
    ),
  )
  // The boards come in two shapes, and only the one that suits the screen is
  // drawn. They share the city's corners and bring their own faces.
  const stand = (index: Uint32Array, cells: Float32Array) => {
    const shape = keep(new BufferGeometry())
    for (const name in land.attributes)
      shape.setAttribute(name, land.attributes[name])
    shape.setIndex(new BufferAttribute(index, 1))
    shape.boundingSphere = new Sphere(new Vector3(), 1e6)
    const mesh = celled(new Mesh(shape, framed), cells)
    add(solid, mesh)
    return mesh
  }
  const stands = {
    wide: stand(world.wideIndex, world.wideCells),
    tall: stand(world.tallIndex, world.tallCells),
  }
  const soil = keep(new BufferGeometry())
  soil.setAttribute("position", new BufferAttribute(world.ground, 3))
  soil.setIndex(new BufferAttribute(world.groundIndex, 1))
  add(
    solid,
    celled(
      new Mesh(
        soil,
        material(groundVertex, groundFragment, { side: DoubleSide }),
      ),
      world.groundCells,
    ),
  )
  // The rest of Dane County.
  const outskirts = buildRegion(region),
    chart = keep(new Texture(wide)),
    county = keep(new BufferGeometry()),
    homes = keep(new BufferGeometry())
  chart.flipY = false
  chart.minFilter = chart.magFilter = LinearFilter
  chart.generateMipmaps = false
  chart.needsUpdate = true
  uniforms.uChart = { value: chart }
  county.setAttribute("position", new BufferAttribute(outskirts.ground, 3))
  county.setIndex(new BufferAttribute(outskirts.faces, 1))
  add(
    solid,
    new Mesh(
      county,
      material(groundVertex, countyFragment, { side: DoubleSide }),
    ),
  )
  for (const [name, size] of [
    ["position", 3],
    ["normal", 3],
    ["tint", 4],
    ["uv", 2],
    ["fx", 2],
  ] as const)
    homes.setAttribute(name, new BufferAttribute(outskirts.houses[name], size))
  const suburbs = sortCells(
    outskirts.houses.position,
    outskirts.houses.index,
    null,
    700,
  )
  homes.setIndex(new BufferAttribute(suburbs.index, 1))
  // They cover the whole map, so there is no need to work out where they are.
  for (const g of [county, homes]) g.boundingSphere = land.boundingSphere
  add(solid, celled(new Mesh(homes, pierced), suburbs.cells))
  const plate = keep(new PlaneGeometry(2, 2))
  add(
    backdrop,
    new Mesh(
      plate,
      material(screenVertex, skyFragment, {
        depthWrite: false,
        blending: NoBlending,
      }),
    ),
  )
  const lakes = keep(new PlaneGeometry(40000, 40000))
  lakes.rotateX(-PI / 2)
  add(
    wet,
    new Mesh(
      lakes,
      material(waterVertex, waterFragment, { blending: NoBlending }),
    ),
  )

  // Things that come and go: vehicles, rooms, whatever somebody builds.
  const toyVertex = /* glsl */ `attribute vec4 paint; varying vec3 vWorld,vN,vP,vM; varying vec4 vPaint; varying vec2 vU;
void main(){ vPaint=paint; vP=position; vM=normal; vU=uv; vWorld=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
    toyHead = `${common} varying vec3 vWorld,vN,vP,vM; varying vec4 vPaint; varying vec2 vU; uniform float uMirror; uniform sampler2D uSheet;
// What a painted box is made of, guessed from its color: lawn, sand, water,
// leaves or boards. It goes by the thing's own measure, so it stays put on
// whatever moves, and it fades out before it can shimmer.
vec3 stuff(vec3 c,vec3 raw,float d){ float near_=1.-smoothstep(24.,64.,d); if(near_<=0.) return c; bool up=vM.y>.9; vec3 p=mod(vP+400.,97.);
 if(up){ float fine=hash(floor(p.xz*7.)), wide_=noise(p.xz*.55);
  if(raw.g>raw.r*1.12&&raw.g>raw.b*1.12){ float blade=hash(floor(p.xz*vec2(9.,5.))); return c*(1.+near_*(.2*wide_-.1+.2*blade-.1))+near_*step(.965,blade)*vec3(.06,.09,.02); }
  if(raw.b>raw.r*1.8&&raw.b>raw.g*1.1){ vec2 q=floor(p.xz*4.)/4.; float w=noise(q*vec2(1.1,1.7)+vec2(uTime*.35,uTime*.2))+noise(q*vec2(2.3,1.3)-uTime*.3); return c*(.86+.16*w)+near_*(step(1.42,w)*.2+.08*step(1.2,w))*uGain; }
  if(raw.r>.4&&raw.r>raw.b*1.15) return c*(1.+near_*(.1*wide_-.05+.1*fine-.05-.14*step(.975,hash(floor(p.xz*4.)+3.))));
  return c*(1.+near_*(.07*fine-.035)); }
 vec2 s=abs(vM.x)>abs(vM.z)?p.zy:p.xy; if(raw.g>raw.r*1.12&&raw.g>raw.b*1.12){ float leaf=hash(floor(s*3.4)); return c*(1.+near_*(.34*leaf-.17)); }
 if(raw.r>raw.b*1.25&&raw.r<.75) return c*(1.+near_*(.16*noise(s*vec2(1.6,13.))-.08));
 return c*(1.+near_*(.06*hash(floor(s*5.))-.03)); }
`,
    toyInk = material(
      toyVertex,
      toyHead +
        `void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec3 n=normalize(vN), ray=vWorld-uEye; float lit=.5+.5*dot(n,normalize(vec3(sin(uSun.x+1.1),.9,-cos(uSun.x+1.1))));
 vec3 c=vPaint.rgb*(lit>.72?1.14:lit>.42?.96:.8)*mix(vec3(.72),uGain*.8,.6); c*=mix(vec3(1.),uShadeT,shadeOnce(vWorld+vec3(0.,.3,0.),.8)); c=grade(c); if(vPaint.a<.3) c=stuff(c,vPaint.rgb,length(ray)); c=mix(c,vPaint.rgb,vPaint.a); c+=spill(vWorld,n)*(.14+vPaint.rgb*.9)*(1.-vPaint.a);
 gl_FragColor=vec4(mix(c*(1.+uFlash*.5),haze(ray),pool(length(ray),vWorld.y)*(1.-vPaint.a*.4)),.6); }`,
      { side: DoubleSide },
    ),
    // Rooms have lamps of their own, whatever the sky is doing.
    roomInk = material(
      toyVertex,
      toyHead +
        `void main(){ vec3 n=normalize(vN), ray=vWorld-uEye; float d=length(ray), lit=n.y>.5?1.02:n.y<-.5?.62:.8+.12*n.x;
 float grain=hash(floor(vWorld.xz*5.)+floor(vWorld.y*5.)); vec3 c=vPaint.rgb*lit*(.97+.06*grain); c=mix(c,vPaint.rgb*1.08,vPaint.a); gl_FragColor=vec4(c*mix(1.,.8,clamp(d/60.,0.,1.)*(1.-vPaint.a)),.8); }`,
      { side: DoubleSide },
    )
  // People, and anything small that flies about. They are lit a little brighter
  // than the town, so whoever is playing never gets lost in it.
  const litFigure = `float lit=.5+.5*dot(n,normalize(vec3(sin(uSun.x+1.1),.9,-cos(uSun.x+1.1))));
 vec3 c=vPaint.rgb*(lit>.72?1.16:lit>.42?1.:.82); c=mix(c*mix(vec3(1.),uGain,.22)*mix(1.,.9,uNight),vPaint.rgb,vPaint.a); c*=mix(vec3(1.),uShadeT,shadeOnce(vWorld+vec3(0.,.3,0.),.8)*.8); c+=spill(vWorld,n)*(.14+vPaint.rgb*.9)*(1.-vPaint.a);
 // Light slips round the edges, most of all toward the sun.
 { vec3 r_=normalize(ray); float edge=pow(1.-clamp(-dot(r_,n),0.,1.),3.), into=.35+.65*max(0.,dot(r_,uShadeL)); c+=mix(uHazeC,uGlowC,into)*edge*into*(.3-.16*uNight)*(1.-uOver*.5)*(1.-vPaint.a); }
 // The rooms stand by themselves a long way east, and light their own.
 bool indoors=vWorld.x>6000.; if(indoors) c=mix(vPaint.rgb*(n.y>.5?1.02:n.y<-.5?.62:.84+.12*n.x),vPaint.rgb,vPaint.a); if(vWorld.x>16000.) c=under(c,vWorld,n,vPaint.a);`,
    figureVertex = /* glsl */ `attribute vec4 paint; attribute float aLimb; varying vec3 vWorld,vN; varying vec4 vPaint; varying float vUp; uniform vec3 uHang[6]; uniform vec2 uBend[6]; uniform float uPump;
${foldGlsl}
void main(){ int k=int(aLimb+.5); vec3 h=uHang[k], q=position-h, m=normal; vec2 b=uBend[k]; fold(aLimb,h.y,b.x,uPump,q,m);
 float c=cos(b.x), s=sin(b.x), e=cos(b.y), f=sin(b.y);
 q=vec3(q.x,q.y*c+q.z*s,-q.y*s+q.z*c); m=vec3(m.x,m.y*c+m.z*s,-m.y*s+m.z*c);
 q=vec3(q.x*e-q.y*f,q.x*f+q.y*e,q.z); m=vec3(m.x*e-m.y*f,m.x*f+m.y*e,m.z);
 vPaint=paint; vUp=position.y; vWorld=(modelMatrix*vec4(q+h,1.)).xyz; vN=normalize(mat3(modelMatrix)*m); gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
    figureFragment = `${common} varying vec3 vWorld,vN; varying vec4 vPaint; varying float vUp; uniform float uMirror,uFrost;
void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec3 n=normalize(vN), ray=vWorld-uEye; float far=length(ray);
 if(hash(floor(gl_FragCoord.xy)+.5)<1.-smoothstep(.7,1.5,far)) discard;
 ${litFigure}
 c=mix(c,vec3(.95,.97,1.)*(lit>.42?1.:.86),step(hash(floor(mod(vWorld.xz,97.)*7.)+floor(vWorld.y*7.)*3.1)+.004,uFrost));
 gl_FragColor=indoors?vec4(c,.8):vec4(mix(c*(1.+uFlash*.5),haze(ray),pool(far,vWorld.y)),.6); }`,
    // Whatever somebody is riding, or has to find.
    playInk = material(
      toyVertex,
      toyHead +
        `void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec3 n=normalize(vN), ray=vWorld-uEye; ${litFigure}
 // Paint, glass and metal hold a bit of the sky, and the sun as a spot.
 if(!indoors){ vec3 r_=normalize(ray); c=mix(c,haze(reflect(ray,n)),(.05+glance(r_,n)*.5)*(1.-vPaint.a)); c+=uGlowC*glint_(r_,n,.26)*.5*(1.-vPaint.a); }
 gl_FragColor=indoors?vec4(c,.8):vec4(mix(c*(1.+uFlash*.5),haze(ray),pool(length(ray),vWorld.y)*(1.-vPaint.a*.4)),.6); }`,
      { side: DoubleSide },
    ),
    dustInk = material(
      /* glsl */ `attribute vec4 aAt,paint; varying vec3 vWorld,vN; varying vec4 vPaint;
void main(){ vPaint=paint; vN=normal; vWorld=aAt.xyz+position*aAt.w; gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
      `${common} varying vec3 vWorld,vN; varying vec4 vPaint; uniform float uMirror;
void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec3 n=vN, ray=vWorld-uEye; ${litFigure}
 gl_FragColor=indoors?vec4(c,.8):vec4(mix(c,haze(ray),pool(length(ray),vWorld.y)*(1.-vPaint.a*.5)),.6); }`,
    )
  // Lamps carried by whatever they were made with, and the ones that only last a
  // moment. The nearest and brightest few get drawn. See spill in the shaders.
  type Lamp = { mesh: Mesh; bit: Bit }
  const carried = new Set<Lamp>(),
    bursts: {
      p: number[]
      ink: number
      far: number
      t: number
      full: number
    }[] = [],
    lampA = new Vector3(),
    lampB = new Vector3()
  let litAt = 0
  let dimmed = 0,
    inTown = true
  function lights(x: number, y: number, z: number, dt: number) {
    const list: [number, number[], number[], number, number, number][] = []
    for (const l of Array.from(carried)) {
      if (!l.mesh.visible) continue
      const [u, v, w, much, , d, ink, glow = 2] = l.bit,
        reach = (glow - 1) * l.mesh.scale.x,
        p = l.mesh.position,
        far = hypot(p.x - x, p.y - y, p.z - z)
      if (far > 190) continue
      lampA.set(u, v, w - d / 2).multiplyScalar(l.mesh.scale.x)
      lampB.set(u, v, w + d / 2).multiplyScalar(l.mesh.scale.x)
      lampA.applyEuler(l.mesh.rotation).add(p)
      lampB.applyEuler(l.mesh.rotation).add(p)
      list.push([
        far / reach,
        [lampA.x, lampA.y, lampA.z],
        [lampB.x, lampB.y, lampB.z],
        reach,
        ink,
        much,
      ])
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const f = bursts[i]
      f.t -= dt
      if (f.t <= 0) {
        bursts.splice(i, 1)
        continue
      }
      const k = f.t / f.full
      list.push([
        (hypot(f.p[0] - x, f.p[1] - y, f.p[2] - z) / f.far) * 0.7,
        f.p,
        f.p,
        f.far * (0.7 + 0.3 * k),
        f.ink,
        1.5 * k,
      ])
    }
    // Street lamps join in once it gets dark enough to need them.
    if (inTown && x < 6000)
      lamps_.light(
        x,
        y,
        z,
        dimmed,
        level > 1 ? 3 : 7,
        (q, k, d) =>
          k > 0.01 &&
          list.push([
            d / 26,
            [q.x, q.y, q.z],
            [q.x, q.y - 1.2, q.z],
            15,
            q.ink,
            k * 1.15,
          ]),
      )
    else lamps_.light(x, 999, z, 0, 0, () => {})
    list.sort((a, b) => a[0] - b[0])
    const n = min(level > 1 ? 5 : LIT, list.length)
    for (let i = 0; i < n; i++) {
      const [, a, b, far, ink, k] = list[i]
      uniforms.uLitA.value[i].set(a[0], a[1], a[2], far)
      uniforms.uLitB.value[i].set(b[0], b[1], b[2], 0.3)
      uniforms.uLitC.value[i].set(
        (((ink >> 16) & 255) / 255) * k,
        (((ink >> 8) & 255) / 255) * k,
        ((ink & 255) / 255) * k,
        1,
      )
    }
    uniforms.uLitN.value = n
  }
  function make(all: Bit[], lamps: boolean | "bright" = false): Prop {
    // Anything that glows at two or more is a lamp and nothing to look at: the
    // rest of the number, less one, is how far it reaches, and its width is how
    // strong it is.
    const lit = all.filter((b) => (b[7] ?? 0) >= 2),
      bits = lit.length ? all.filter((b) => (b[7] ?? 0) < 2) : all
    const p = new Float32Array(bits.length * 72),
      n = new Float32Array(bits.length * 72),
      c = new Float32Array(bits.length * 96),
      idx = new Uint32Array(bits.length * 36),
      cube = new BoxGeometry(1, 1, 1),
      cp = cube.attributes.position.array,
      cn = cube.attributes.normal.array,
      ci = cube.index!.array
    bits.forEach(([x, y, z, w, h, d, ink, glow = 0, turn = 0, rise = 0], b) => {
      const co = cos(turn),
        si = sin(turn),
        cr = cos(rise),
        sr = sin(rise)
      for (let i = 0; i < 24; i++) {
        const k = (b * 24 + i) * 3,
          u = cp[i * 3] * w,
          up = (cp[i * 3 + 1] + 0.5) * h,
          v = cp[i * 3 + 2] * d * cr - up * sr,
          nv = cn[i * 3 + 2] * cr - cn[i * 3 + 1] * sr
        p[k] = x + u * co - v * si
        p[k + 1] = y + up * cr + cp[i * 3 + 2] * d * sr
        p[k + 2] = z + u * si + v * co
        n[k] = cn[i * 3] * co - nv * si
        n[k + 1] = cn[i * 3 + 1] * cr + cn[i * 3 + 2] * sr
        n[k + 2] = cn[i * 3] * si + nv * co
        c.set(
          [
            ((ink >> 16) & 255) / 255,
            ((ink >> 8) & 255) / 255,
            (ink & 255) / 255,
            glow,
          ],
          (b * 24 + i) * 4,
        )
      }
      for (let i = 0; i < 36; i++) idx[b * 36 + i] = ci[i] + b * 24
    })
    cube.dispose()
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(p, 3))
    g.setAttribute("normal", new BufferAttribute(n, 3))
    g.setAttribute("paint", new BufferAttribute(c, 4))
    g.setIndex(new BufferAttribute(idx, 1))
    const mesh = new Mesh(
        g,
        lamps === "bright" ? playInk : lamps ? roomInk : toyInk,
      ),
      prop = raiseUp(mesh, g)
    if (!lit.length) return prop
    const mine = lit.map((bit): Lamp => ({ mesh, bit }))
    mine.forEach((l) => carried.add(l))
    return {
      ...prop,
      drop() {
        mine.forEach((l) => carried.delete(l))
        prop.drop()
      },
    }
  }
  function raiseUp(mesh: Mesh, ...bin: { dispose(): void }[]): Prop {
    add(solid, mesh)
    mesh.rotation.order = "YXZ"
    extras.add(mesh)
    return {
      at(x, y, z, yaw = 0, pitch = 0, roll = 0, size = 1) {
        mesh.position.set(x, y, z)
        mesh.rotation.set(pitch, yaw, roll)
        mesh.scale.setScalar(size)
      },
      show: (on) => void (mesh.visible = on),
      drop() {
        solid.remove(mesh)
        extras.delete(mesh)
        bin.forEach((b) => b.dispose())
      },
    }
  }
  const extras = new Set<Mesh>()
  const JOINTS = 6,
    shadows = new Set<{
      x: number
      y: number
      z: number
      size: number
      on: boolean
    }>()
  function figure(limbs: Limb[]): Figure {
    const parts = jointed(limbs),
      bits = parts.flatMap((l) => l.bits),
      p = new Float32Array(bits.length * 72),
      n = new Float32Array(bits.length * 72),
      c = new Float32Array(bits.length * 96),
      j = new Float32Array(bits.length * 24),
      idx = new Uint16Array(bits.length * 36),
      cube = new BoxGeometry(1, 1, 1),
      cp = cube.attributes.position.array,
      cn = cube.attributes.normal.array,
      ci = cube.index!.array
    let b = 0
    parts.forEach((l) =>
      l.bits.forEach(([x, y, z, w, h, d, ink, glow = 0, turn = 0]) => {
        const co = cos(turn),
          si = sin(turn)
        for (let i = 0; i < 24; i++) {
          const v = b * 24 + i,
            k = v * 3,
            u = cp[i * 3] * w,
            q = cp[i * 3 + 2] * d
          p[k] = x + u * co - q * si
          p[k + 1] = y + (cp[i * 3 + 1] + 0.5) * h
          p[k + 2] = z + u * si + q * co
          n[k] = cn[i * 3] * co - cn[i * 3 + 2] * si
          n[k + 1] = cn[i * 3 + 1]
          n[k + 2] = cn[i * 3] * si + cn[i * 3 + 2] * co
          c[v * 4] = ((ink >> 16) & 255) / 255
          c[v * 4 + 1] = ((ink >> 8) & 255) / 255
          c[v * 4 + 2] = (ink & 255) / 255
          c[v * 4 + 3] = glow
          j[v] = l.k
        }
        for (let i = 0; i < 36; i++) idx[b * 36 + i] = ci[i] + b * 24
        b++
      }),
    )
    cube.dispose()
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(p, 3))
    g.setAttribute("normal", new BufferAttribute(n, 3))
    g.setAttribute("paint", new BufferAttribute(c, 4))
    g.setAttribute("aLimb", new BufferAttribute(j, 1))
    g.setIndex(new BufferAttribute(idx, 1))
    const hang = Array.from({ length: JOINTS }, (_, i) => {
        const at = limbs[i]?.at ?? [0, 0, 0]
        return new Vector3(at[0], at[1], at[2])
      }),
      bend = Array.from({ length: JOINTS }, () => new Vector2()),
      frost = { value: 0 },
      pump = { value: -1 },
      ink = new ShaderMaterial({
        uniforms: {
          ...uniforms,
          uHang: { value: hang },
          uBend: { value: bend },
          uFrost: frost,
          uPump: pump,
        },
        vertexShader: figureVertex,
        fragmentShader: figureFragment,
        side: DoubleSide,
      }),
      mesh = new Mesh(g, ink),
      prop = raiseUp(mesh, g, ink)
    const pool_ = { x: 0, y: -90, z: 0, size: 3, on: true }
    shadows.add(pool_)
    return {
      pose({
        x,
        y,
        z,
        yaw,
        pitch = 0,
        roll = 0,
        size = 1,
        swing,
        side,
        frost: f = 0,
        flex = -1,
        floor: under = y,
      }) {
        Object.assign(pool_, { x, y: under, z, size: size * 3.1 })
        prop.at(x, y, z, yaw, pitch, roll, size)
        for (let i = 0; i < JOINTS; i++)
          bend[i].set(swing?.[i] ?? 0, side?.[i] ?? 0)
        frost.value = f
        pump.value = flex
      },
      show(on) {
        prop.show(on)
        pool_.on = on
      },
      drop() {
        prop.drop()
        shadows.delete(pool_)
      },
    }
  }
  function swarm(most: number): Swarm {
    const g = new InstancedBufferGeometry(),
      cube = new BoxGeometry(1, 1, 1)
    g.setAttribute("position", cube.attributes.position)
    g.setAttribute("normal", cube.attributes.normal)
    g.setIndex(cube.index)
    const at = new InstancedBufferAttribute(new Float32Array(most * 4), 4),
      ink = new InstancedBufferAttribute(new Float32Array(most * 4), 4)
    at.setUsage(DynamicDrawUsage)
    ink.setUsage(DynamicDrawUsage)
    g.setAttribute("aAt", at)
    g.setAttribute("paint", ink)
    g.instanceCount = 0
    const p = at.array as Float32Array,
      c = ink.array as Float32Array,
      { drop } = raiseUp(new Mesh(g, dustInk), g, cube)
    return {
      set(i, x, y, z, size, rgb, glow = 0) {
        const k = i * 4
        p[k] = x
        p[k + 1] = y
        p[k + 2] = z
        p[k + 3] = size
        c[k] = ((rgb >> 16) & 255) / 255
        c[k + 1] = ((rgb >> 8) & 255) / 255
        c[k + 2] = (rgb & 255) / 255
        c[k + 3] = glow
      },
      draw(n) {
        g.instanceCount = min(n, most)
        if (!n) return
        at.clearUpdateRanges()
        ink.clearUpdateRanges()
        at.addUpdateRange(0, n * 4)
        ink.addUpdateRange(0, n * 4)
        at.needsUpdate = ink.needsUpdate = true
      },
      drop,
    }
  }
  // Whole crowds and whole streets, each in one go. See herd.ts.
  const { herd, stock } = herds({
    uniforms,
    common,
    figureFragment,
    litFigure,
    add: (mesh, ...bin) => raiseUp(mesh, ...bin),
    keep,
    shadows,
  })
  // A picture on a flat panel, redrawn whenever its canvas changes.
  // `out` is for one that stands outdoors, in whatever light there is.
  function panel(
    sheet: HTMLCanvasElement,
    wide: number,
    high: number,
    out = false,
  ) {
    const map = new Texture(sheet),
      g = new PlaneGeometry(wide, high),
      ink = new ShaderMaterial({
        uniforms: { ...uniforms, uSheet: { value: map } },
        vertexShader: toyVertex
          .replace("attribute vec4 paint;", "")
          .replace("vPaint=paint;", "vPaint=vec4(1.);"),
        fragmentShader:
          toyHead +
          `void main(){ vec4 t=texture2D(uSheet,vU); if(t.a<.5) discard; ${out ? "t.rgb=grade(t.rgb*.86*mix(vec3(.72),uGain*.8,.6));" : ""} vec3 ray=vWorld-uEye; gl_FragColor=vec4(mix(t.rgb,haze(ray),pool(length(ray),vWorld.y)*.6),.8); }`,
        side: DoubleSide,
      })
    map.minFilter = map.magFilter = NearestFilter
    map.generateMipmaps = false
    map.needsUpdate = true
    return {
      ...raiseUp(new Mesh(g, ink), g, ink, map),
      fresh: () => void (map.needsUpdate = true),
    }
  }

  // Painted sprites that always face the camera.
  function sprites(count: number, dynamic = false) {
    const g = keep(new InstancedBufferGeometry())
    g.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([-0.4, 0, 0, 0.4, 0, 0, 0.4, 1, 0, -0.4, 1, 0]),
        3,
      ),
    )
    g.setIndex([0, 1, 2, 0, 2, 3])
    const spot = new InstancedBufferAttribute(new Float32Array(count * 4), 4),
      kind = new InstancedBufferAttribute(new Float32Array(count * 2), 2)
    if (dynamic) spot.setUsage(DynamicDrawUsage)
    g.setAttribute("aSpot", spot)
    g.setAttribute("aKind", kind)
    g.instanceCount = count
    const mesh = add(
      solid,
      new Mesh(g, spriteInk),
    ) as Mesh<InstancedBufferGeometry>
    // The same instances again, lying on the ground as shadows.
    const low = new InstancedBufferGeometry()
    low.index = g.index
    for (const name of ["position", "aSpot", "aKind"])
      low.setAttribute(name, g.getAttribute(name))
    low.instanceCount = count
    const shade = add(solid, new Mesh(keep(low), shadeInk)) as typeof mesh
    shade.renderOrder = 5
    return { spot, kind, mesh, shade }
  }
  // Long and soft, away from the sun, and never under anything that flies.
  const shadeInk = material(
    /* glsl */ `
attribute vec4 aSpot; attribute vec2 aKind; varying vec2 vQ; varying float vFar,vLean; uniform vec3 uEye,uSun; uniform vec4 uEmpty,uShadeC; uniform float uShadeR;
void main(){ float k=floor(aKind.x+.001), s=aSpot.w, tree=step(2.5,k)*step(k,7.5);
 float off=step(k,2.5)+step(15.5,k)*step(k,17.5)+step(39.5,k)*step(k,42.5)+step(48.5,k)*step(k,56.5)+step(60.5,k)*step(k,61.5)+step(62.5,k)*step(k,63.5)+step(175.5,k);
 vec2 q=vec2(position.x/.4,position.y*2.-1.), d=-vec2(sin(uSun.x),-cos(uSun.x)), e=vec2(-d.y,d.x);
 vec2 size=mix(vec2(.17,.34),vec2(.36,.5),tree)*s; vQ=q;
 vec3 p=aSpot.xyz+vec3(0.,mix(.07,.75,tree),0.); p.xz+=e*q.x*size.x+d*(q.y+.72)*size.y;
 vFar=length(p-uEye); vLean=smoothstep(.02,.07,(uEye.y-p.y)/vFar); if(off>.5||(tree>.5&&uShadeC.z>.05&&length(aSpot.xz-uShadeC.xy)<uShadeR*.8)||vFar>mix(170.,420.,tree)||(k>7.5&&aKind.y<5.&&aSpot.x>uEmpty.x&&aSpot.x<uEmpty.y&&aSpot.z>uEmpty.z&&aSpot.z<uEmpty.w)) p=vec3(0.,-90.,0.);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    /* glsl */ `
precision highp float; varying vec2 vQ; varying float vFar,vLean; uniform float uNight,uMirror,uOver;
void main(){ float r=dot(vQ,vQ); if(r>1.||uMirror>.5) discard;
 float k=vLean*(1.-smoothstep(.35,1.,r))*mix(.5,.3,max(uNight,uOver))*(1.-smoothstep(120.,170.,vFar)*step(vFar,170.)); gl_FragColor=vec4(mix(vec3(1.),vec3(.3,.24,.46),k),1.); }`,
    {
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: ZeroFactor,
      blendDst: SrcColorFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    },
  )
  // Shadows for people who aren't sprites.
  const FIGURES = 110,
    pools = keep(new InstancedBufferGeometry())
  pools.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([-0.4, 0, 0, 0.4, 0, 0, 0.4, 1, 0, -0.4, 1, 0]),
      3,
    ),
  )
  pools.setIndex([0, 1, 2, 0, 2, 3])
  const poolAt = new InstancedBufferAttribute(new Float32Array(FIGURES * 4), 4)
  poolAt.setUsage(DynamicDrawUsage)
  pools.setAttribute("aSpot", poolAt)
  pools.setAttribute(
    "aKind",
    new InstancedBufferAttribute(
      // The nine says it isn't one of the townspeople who get sent home.
      new Float32Array(FIGURES * 2).map((_, i) => (i % 2 ? 9 : 100)),
      2,
    ),
  )
  pools.instanceCount = 0
  add(solid, new Mesh(pools, shadeInk)).renderOrder = 5
  const cloth = /* glsl */ `// What each person is wearing.
vec3 coat(float i,float fan){ if(fan>.5) return i<.66?hex(197.,32.,58.):i<.9?hex(238.,228.,232.):hex(120.,28.,48.);
 return i<.2?hex(184.,40.,58.):i<.33?hex(58.,74.,138.):i<.45?hex(226.,200.,168.):i<.56?hex(74.,138.,110.):i<.67?hex(214.,150.,62.):i<.78?hex(106.,106.,160.):i<.89?hex(140.,72.,118.):hex(176.,168.,190.); }
vec3 hair(float i){ return i<.36?hex(46.,32.,52.):i<.64?hex(108.,66.,58.):i<.82?hex(218.,170.,110.):hex(166.,80.,52.); }
vec3 legs(float i){ return i<.45?hex(54.,66.,116.):i<.75?hex(40.,34.,66.):hex(134.,112.,112.); }
vec3 flesh(float i){ return i<.45?hex(255.,190.,150.):i<.68?hex(226.,158.,116.):i<.86?hex(160.,102.,76.):hex(110.,68.,58.); }
// Stripes, blocks of color, checks and plain cloth.
float weave(float who,vec2 at,float hi){ float k=fract(who*41.3); if(hi<.9) return 1.; float y=mod(floor(at.y),40.);
 if(k<.18) return mod(y,4.)<2.?1.:.66; if(k<.3) return y>16.?1.3:.8; if(k<.42) return mod(y,5.)<1.||mod(floor(at.x),5.)<1.?.7:1.08; return 1.; }
`
  const spriteInk = material(
    /* glsl */ `
attribute vec4 aSpot; attribute vec2 aKind; varying vec2 vT; varying vec3 vWorld; varying float vGlow,vKind,vHigh,vWho,vAway; uniform vec3 uEye; uniform vec4 uEmpty; uniform float uTime,uAlone,uSnow;
void main(){ vec2 d=normalize(aSpot.xz-uEye.xz); vec3 r=vec3(-d.y,0.,d.x)*aKind.y; vec3 p=aSpot.xyz+r*position.x*aSpot.w+vec3(0.,position.y*aSpot.w,0.);
 if(aKind.x<7.5) p+=r*sin(uTime*1.1+aSpot.x)*.022*aSpot.w*position.y;
 float kind=floor(aKind.x+.001); vWho=aKind.x-kind; vec2 t=vec2(mod(kind,8.),floor(kind/8.)); if(kind>2.5&&kind<7.5&&uSnow>.5) t=vec2(kind-3.,${ROWS}.); vT=vec2((t.x+position.x/.8+.5)/8.,1.-(t.y+1.-position.y)/${LINES_}.); vAway=length(aSpot.xz-uEye.xz); vKind=kind; vHigh=position.y; vWorld=p; vGlow=step(7.5,aKind.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 // Where somebody else has the town, the regulars painted into it stay home.
 if(kind>7.5&&aSpot.x>uEmpty.x&&aSpot.x<uEmpty.y&&aSpot.z>uEmpty.z&&aSpot.z<uEmpty.w) gl_Position=vec4(2.,2.,2.,1.);
 if(uAlone>.5&&((kind>11.5&&kind<17.5)||(kind>29.5&&kind<37.5)||(kind>87.5&&kind<99.5)||(kind>115.5&&kind<123.5))) gl_Position=vec4(2.,2.,2.,1.); }`,
    /* glsl */ `
${common}
varying vec2 vT; varying vec3 vWorld; varying float vGlow,vKind,vHigh,vWho,vAway; uniform sampler2D uSprites; uniform float uMirror,uNear; uniform vec3 uStadium;
${cloth}void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec4 t=texture2D(uSprites,vT); if(t.a<.5) discard;
 // Close by, a tree is solid instead: see flora.ts.
 if(vKind<7.5&&vAway<uNear&&(uSnow<.5||vKind<2.5)&&hash(floor(gl_FragCoord.xy)+.5)>=smoothstep(uNear*.82,uNear,vAway)) discard;
 // Nobody walks into the lens: up close people and leaves dither away.
 float reach=vKind<7.5?2.4:1.; if(hash(floor(gl_FragCoord.xy)+.5)<1.-smoothstep(1.3*reach,2.9*reach,length(vWorld-uEye))) discard;
 vec3 ray=vWorld-uEye, c=t.rgb; float hi=max(c.r,max(c.g,c.b));
 if(vKind>7.5&&hi>.4){ if(c.g<.02&&abs(c.r-c.b)<.02) c=coat(vWho,step(99.5,vKind)*step(vKind,103.5)+step(73.5,vKind)*step(vKind,75.5))*weave(vWho,vT*vec2(256.,40.*${LINES_}.),hi)*hi; else if(c.r<.02){ if(abs(c.g-c.b)<.02) c=hair(fract(vWho*7.3))*hi; else if(c.g<.02) c=legs(fract(vWho*13.7))*hi; else if(c.b<.02) c=flesh(fract(vWho*29.1))*hi; } }
 float lum=dot(c,vec3(.3,.55,.15)), bit=hash(floor(vT*vec2(256.,320.)));
 if(vKind<2.5){ c=mix(c*uGain,mix(uLeafA*.62,uLeafB*.8,clamp(lum*2.6+(bit-.5)*.2,0.,1.)),uLeaf*.8); c=mix(c,uSnowC,uSnow*step(.5,bit)*step(.15,vHigh)*.9); }
 else if(vKind<7.5){ bool bark=abs(c.r-c.g)<.004&&c.b>c.r*2.5;
  if(bark){ c=mix(c*uGain,hex(68.,50.,48.)*uGain*(lum>.1?1.25:.8),smoothstep(1.1,1.5,uGain.g)); if(uSnow>.5) c=mix(c,uSnowC,step(.62,bit)*step(.3,vHigh)*.85); }
  else { c=mix(c,mix(uLeafA,uLeafB,smoothstep(.1,.52,lum+(bit-.5)*.12)),uLeaf);
   // The sun comes through leaves that stand in front of it.
   vec2 to=normalize(ray.xz); float back=pow(max(0.,dot(to,vec2(sin(uSun.x),-cos(uSun.x)))),4.);
   c+=mix(uLeafB,uGlowC,.55)*back*(.12+.34*bit)*smoothstep(.12,.5,lum+.2*bit)*(1.-uNight)*(1.-uOver*.8); } }
 else c*=mix(vec3(1.),uGain,.22);
 c*=mix(vec3(1.),uShadeT,shadeOnce(vWorld+vec3(0.,.4,0.),vKind<7.5?7.:.6)*(vKind<7.5?.8:.9));
 c*=1.+uFlash*.5;
 c=mix(grade(c),c*mix(1.,.82,uNight),vGlow);
 c+=c*exp(-dot(vWorld-uStadium,vWorld-uStadium)/52000.)*uNight*.7;
 gl_FragColor=vec4(mix(c,haze(ray),pool(length(ray),vWorld.y)*(vGlow>.5?.8:1.)),.6); }`,
    { side: DoubleSide },
  )
  // Furniture and people that never move are pictures in the city's own list.
  // They join the crowd, so they can be solid too.
  const posts: {
    at: number[]
    kind: number
    face: [number, number]
    seed: number
  }[] = []
  {
    const list = world.sprites,
      tables: [number, number][] = []
    for (let i = 0; i < list.length; i += 5)
      if (floor(list[i + 4]) === 11) tables.push([list[i], list[i + 2]])
    for (let i = 0; i < list.length; i += 5) {
      if (list[i + 4] < 7.5 || !list[i + 3]) continue
      const x = list[i],
        z = list[i + 2]
      // Chairs pull up to a table if there is one, and look at the lake if not.
      let near = 5,
        face: [number, number] = [sin(i) * 0.4, -1]
      if (list[i + 4] < 11)
        for (const [a, b] of tables) {
          const d = hypot(a - x, b - z)
          if (d > 0.3 && d < near) {
            near = d
            face = [(a - x) / d, (b - z) / d]
          }
        }
      else face = [sin(i * 7.7), cos(i * 7.7)]
      const l = hypot(face[0], face[1])
      posts.push({
        at: [x, list[i + 1], z, list[i + 3]],
        kind: list[i + 4],
        face: [face[0] / l, face[1] / l],
        seed: i / 5,
      })
      list[i + 3] = 0
    }
  }
  // Nobody in the city's list stands inside anybody else either.
  const standing = posts.filter((a) => {
      const k = floor(a.kind)
      return (k > 11 && k < 16) || person(k)
    }),
    stood = new Float32Array(standing.flatMap((a) => a.at.slice(0, 3)))
  spread(stood, new Uint8Array(standing.length))
  standing.forEach((a, i) => {
    a.at[0] = stood[i * 3]
    a.at[2] = stood[i * 3 + 2]
  })
  const planted: { list: Float32Array; spot: InstancedBufferAttribute }[] = []
  {
    const all = [world.sprites, outskirts.trees]
    // No trunk stands in front of the lens: trees right beside a ride come out.
    const list = world.sprites,
      cell = (x: number, z: number) => floor(x / 16) * 4096 + floor(z / 16),
      path = new Map<number, number[][]>()
    for (const leg of ["work", "skills", "contact"])
      for (let p = 0; p <= 1; p += 0.0015) {
        const [x, y, z] = sample(leg, p),
          k = cell(x, z)
        path.set(k, [...(path.get(k) ?? []), [x, y, z]])
      }
    for (let i = 0; i < list.length; i += 5) {
      if (list[i + 4] > 7.5) continue
      const x = list[i],
        y = list[i + 1],
        z = list[i + 2],
        size = list[i + 3]
      search: for (const u of [-16, 0, 16])
        for (const v of [-16, 0, 16])
          for (const [a, b, c] of path.get(cell(x + u, z + v)) ?? [])
            if (hypot(a - x, c - z) < 3.4 + size * 0.24 && b < y + size + 2) {
              list[i + 3] = 0
              break search
            }
    }
    for (const list of all) {
      const n = list.length / 5,
        { spot, kind, mesh } = sprites(n)
      // Trees throw leafy shadows: the same pictures, turned to face the sun.
      if (list === world.sprites)
        add(
          sunny,
          new Mesh(
            mesh.geometry,
            keep(
              new ShaderMaterial({
                uniforms: {
                  uSprites: uniforms.uSprites,
                  uShadeL: uniforms.uShadeL,
                  uSnow: uniforms.uSnow,
                },
                vertexShader: `attribute vec4 aSpot; attribute vec2 aKind; varying vec2 vT; uniform vec3 uShadeL; uniform float uSnow;
void main(){ float kind=floor(aKind.x+.001); vec2 d=normalize(uShadeL.xz); vec3 r=vec3(-d.y,0.,d.x);
 vec3 up=normalize(vec3(-uShadeL.x*uShadeL.y,1.-uShadeL.y*uShadeL.y,-uShadeL.z*uShadeL.y)); up=normalize(mix(vec3(0.,1.,0.),up,.45));
 vec2 t=vec2(mod(kind,8.),floor(kind/8.)); if(kind>2.5&&kind<7.5&&uSnow>.5) t=vec2(kind-3.,${ROWS}.);
 vT=vec2((t.x+position.x/.8+.5)/8.,1.-(t.y+1.-position.y)/${LINES_}.);
 gl_Position=kind>7.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(aSpot.xyz+r*position.x*aSpot.w+up*position.y*aSpot.w,1.); }`,
                fragmentShader: `varying vec2 vT; uniform sampler2D uSprites; void main(){ if(texture2D(uSprites,vT).a<.5) discard; gl_FragColor=vec4(1.); }`,
                side: DoubleSide,
                colorWrite: false,
              }),
            ),
          ),
        )
      for (let i = 0; i < n; i++) {
        spot.array.set(list.subarray(i * 5, i * 5 + 4), i * 4)
        kind.array.set([list[i * 5 + 4], i % 2 ? 1 : -1], i * 2)
      }
      planted.push({ list, spot })
    }
  }
  const wood = flora({
    material,
    keep,
    add: (m) => void add(solid, m),
    common,
    uniforms,
    lists: [world.sprites, outskirts.trees],
  })
  // ----------------------------------------------- pictures you can walk round
  // One batch for each kind of thing, made the first time one comes near.
  const MOST = 220
  type Batch = {
    form: Form
    place: InstancedBufferAttribute
    pose: InstancedBufferAttribute
    tone: InstancedBufferAttribute
    // Nose up, right side up, and how long a stride.
    tilt: InstancedBufferAttribute
    mesh: Mesh<InstancedBufferGeometry>
    n: number
  }
  const solidInk = material(
    /* glsl */ `
attribute vec4 paint,aJoint,aPlace,aPose; attribute vec3 aTone,aTilt; varying vec3 vWorld,vN,vP,vTone; varying vec4 vPaint; varying float vWho; uniform vec2 uGroove; uniform float uTime;
void main(){ vec3 p=position, n=normal; float s=sin(aPose.z);
 // Legs and arms swing about a level axle, wings about one running fore and aft.
 if(aJoint.x>.5){ float a=aJoint.w*(aJoint.x>1.5&&aJoint.x<2.5?.25+s:s*aTilt.z), c=cos(a), d=sin(a);
  if(aJoint.x>1.5&&aJoint.x<2.5){ vec2 q=p.xy-aJoint.yz; p.xy=aJoint.yz+vec2(q.x*c-q.y*d,q.x*d+q.y*c); n.xy=vec2(n.x*c-n.y*d,n.x*d+n.y*c); }
  else { vec2 q=p.yz-aJoint.yz; p.yz=aJoint.yz+vec2(q.x*c+q.y*d,-q.x*d+q.y*c); n.yz=vec2(n.y*c+n.z*d,-n.y*d+n.z*c); } }
 // With a song on, everybody bounces, and so do the parked cars.
 float hop=sin(uTime*uGroove.y*3.14159+floor(aPose.w*3.)*.5); p.y*=1.+uGroove.x*.075*abs(hop); p.x+=uGroove.x*.045*p.y*hop;
 // Nose up, then right side up. Small angles, so a slant will do.
 p.z-=p.y*aTilt.x; p.y+=p.z*aTilt.x-p.x*aTilt.y; p.x+=p.y*aTilt.y; n=normalize(vec3(n.x+n.y*aTilt.y,n.y+n.z*aTilt.x-n.x*aTilt.y,n.z-n.y*aTilt.x));
 vP=position; vPaint=paint; vTone=aTone; vWho=aPose.w; vec2 f=aPose.xy;
 vWorld=aPlace.xyz+aPlace.w*vec3(p.x*f.y+p.z*f.x,p.y,-p.x*f.x+p.z*f.y); vN=vec3(n.x*f.y+n.z*f.x,n.y,-n.x*f.x+n.z*f.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
    /* glsl */ `
${common}
varying vec3 vWorld,vN,vP,vTone; varying vec4 vPaint; varying float vWho; uniform float uMirror; uniform vec3 uStadium;
${cloth}
uniform vec4 uFollow;
// How much something is in the way of whoever the camera is following.
float inWay(vec3 w,float wide){ if(uFollow.w<.5) return 0.; vec3 d=uFollow.xyz-uEye; float l=length(d), t=dot(w-uEye,d)/(l*l); return (1.-smoothstep(wide*.7,wide,length(w-uEye-d*t)))*step(0.,t)*(1.-smoothstep(.87,.96,t)); }
void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec3 ray=vWorld-uEye; float away=length(ray);
 if(hash(floor(gl_FragCoord.xy)+.5)<max(1.-smoothstep(1.,2.4,away),inWay(vWorld,1.8)*.92)) discard;
 vec3 c=vPaint.rgb, n=normalize(vN); float hi=max(c.r,max(c.g,c.b));
 // The same four key colors as the pictures, so nobody changes their coat.
 if(c.g<.02&&abs(c.r-c.b)<.02&&hi>.5) c=vTone.r>0.?vTone*1.12*hi:coat(vWho,0.)*weave(vWho,vec2(vP.x*14.,vP.y*14.),hi)*hi;
 else if(c.r<.02&&hi>.5){ if(abs(c.g-c.b)<.02) c=hair(fract(vWho*7.3))*hi; else if(c.g<.02) c=legs(fract(vWho*13.7))*hi; else if(c.b<.02) c=flesh(fract(vWho*29.1))*hi; }
 float lit=.5+.5*dot(n,normalize(vec3(sin(uSun.x+1.1),.9,-cos(uSun.x+1.1))));
 vec3 raw=c; c*=lit>.72?1.1:lit>.42?.97:.8; c*=mix(vec3(1.),uGain,.22); if(vTone.r>0.) c=grade(c*mix(vec3(.86),uGain*.9,.5));
 c*=mix(vec3(1.),uShadeT,shadeOnce(vWorld+vec3(0.,.4,0.),.8)*.8);
 // Light from the sky slips round the edges, most of all toward the sun. Paint
 // and glass on a car are smoother than a coat, so they get the sun as a spot.
 { vec3 r_=ray/away; float edge=pow(1.-clamp(-dot(r_,n),0.,1.),3.), into=.35+.65*max(0.,dot(r_,uShadeL)); c+=mix(uHazeC,uGlowC,into)*edge*into*(.3-.16*uNight)*(1.-uOver*.5);
  if(vTone.r>0.) c+=uGlowC*glint_(r_,n,.3)*.55+mix(uHazeC,vec3(.6),.3)*glance(r_,n)*.35*(1.-uNight*.7); }
 if(uSnow>.5&&n.y>.6&&vP.y>.2) c=mix(c,uSnowC,.35*step(.5,hash(floor(vP.xz*5.))));
 c*=1.+uFlash*.5; c=mix(c*mix(1.,.82,uNight),raw,vPaint.a); c+=spill(vWorld,n)*(.14+raw*.9)*(1.-vPaint.a);
 c+=c*exp(-dot(vWorld-uStadium,vWorld-uStadium)/52000.)*uNight*.7;
 gl_FragColor=vec4(mix(c,haze(ray),pool(away,vWorld.y)*(.8-vPaint.a*.3)),.6); }`,
    // They are all closed boxes, so nobody can see an inside.
    { side: FrontSide },
  )
  const batches: (Batch | undefined)[] = []
  // Each comes in two: all of it, and one for further off with the buttons, eyes
  // and door handles left out, which would be smaller than a pixel by then.
  function batch(k: number, lite = false): Batch {
    const had = batches[k * 2 + +lite]
    if (had) return had
    const form = forms[k],
      fine = (0.2 * form.tall) / 2.72,
      parts = lite
        ? form.parts.map((p) => ({
            ...p,
            bits: p.bits.filter(
              ([, , , w, h, d]) =>
                w + h + d - max(w, h, d) - min(w, h, d) >= fine,
            ),
          }))
        : form.parts,
      // Nobody sees the soles of their feet.
      low = form.tall < 3,
      n = parts.reduce((a, p) => a + p.bits.length, 0),
      cube = new BoxGeometry(1, 1, 1),
      cp = cube.attributes.position.array,
      cn = cube.attributes.normal.array,
      ci = cube.index!.array,
      p = new Float32Array(n * 72),
      q = new Float32Array(n * 72),
      c = new Float32Array(n * 96),
      j = new Float32Array(n * 96),
      idx = new Uint16Array(n * 36)
    let b = 0,
      at = 0
    parts.forEach(({ bits, joint }) =>
      bits.forEach(([x, y, z, w, h, d, ink, glow = 0, turn = 0]) => {
        const co = cos(turn),
          si = sin(turn),
          up = form.mode === 2 && joint?.[0] === 3,
          [type, ja, jb, amp] = joint ?? [0, 0, 0, 0]
        for (let i = 0; i < 24; i++) {
          const v = b * 24 + i,
            u = cp[i * 3] * w,
            o = cp[i * 3 + 2] * d,
            X = x + u * co - o * si
          let Y = y + (cp[i * 3 + 1] + 0.5) * h,
            Z = z + u * si + o * co,
            ny = cn[i * 3 + 1],
            nz = cn[i * 3] * si + cn[i * 3 + 2] * co
          if (up) {
            // Both arms straight up, and a little forward.
            Y = 2 * ja - Y
            Z = 2 * jb - Z + (Y - ja) * 0.24
            ny = -ny
            nz = -nz
          }
          p.set([X, Y, Z], v * 3)
          q.set([cn[i * 3] * co - cn[i * 3 + 2] * si, ny, nz], v * 3)
          c.set(
            [
              ((ink >> 16) & 255) / 255,
              ((ink >> 8) & 255) / 255,
              (ink & 255) / 255,
              glow,
            ],
            v * 4,
          )
          j.set([type, ja, jb, form.mode === 1 ? 0 : amp], v * 4)
        }
        for (let i = 0; i < 36; i++)
          if (!low || i < 18 || i > 23) idx[at++] = ci[i] + b * 24
        b++
      }),
    )
    cube.dispose()
    const g = keep(new InstancedBufferGeometry())
    g.setAttribute("position", new BufferAttribute(p, 3))
    g.setAttribute("normal", new BufferAttribute(q, 3))
    g.setAttribute("paint", new BufferAttribute(c, 4))
    g.setAttribute("aJoint", new BufferAttribute(j, 4))
    g.setIndex(new BufferAttribute(idx.subarray(0, at), 1))
    const place = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4),
      pose = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4),
      tone = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3),
      tilt = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3)
    tone.setUsage(DynamicDrawUsage)
    tilt.setUsage(DynamicDrawUsage)
    g.setAttribute("aTone", tone)
    g.setAttribute("aTilt", tilt)
    place.setUsage(DynamicDrawUsage)
    pose.setUsage(DynamicDrawUsage)
    g.setAttribute("aPlace", place)
    g.setAttribute("aPose", pose)
    g.instanceCount = 0
    const mesh = add(
      solid,
      new Mesh(g, solidInk),
    ) as Mesh<InstancedBufferGeometry>
    mesh.visible = false
    return (batches[k * 2 + +lite] = {
      form,
      place,
      pose,
      tone,
      tilt,
      mesh,
      n: 0,
    })
  }
  // ---------------------------------------------------------- the living city
  let theme: Theme = current.theme,
    fallen = 0
  const CROWD = ACTORS + posts.length,
    under = new Float32Array(CROWD * 4),
    underKind = new Float32Array(CROWD * 2),
    way = new Float32Array(ACTORS * 2)
  // The first one is made now, so its paint is mixed before anybody moves.
  batch(formOf[K.walk])
  batch(formOf[K.walk], true)
  // How far off things stay solid: further when the lens is long.
  let reach = 1
  const troupe = sprites(CROWD, true)
  troupe.kind.setUsage(DynamicDrawUsage)
  along(0.74)
  await breathe()
  // Every stretch of street, filed by the forty-metre square it passes through.
  const lanes = new Map<number, number[][]>(),
    square = (x: number, z: number) =>
      Math.floor(x / 40) * 4096 + Math.floor(z / 40)
  for (const { half, kind, line } of readStreets(files.streets)) {
    if (kind > 2) continue
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [c, d] = line[i],
        long = hypot(c - a, d - b),
        held = new Set<number>()
      for (let k = 0; k <= long + 12; k += 12) {
        const t = min(1, k / (long || 1))
        for (const u of [-half, half])
          for (const v of [-half, half])
            held.add(square(a + (c - a) * t + u, b + (d - b) * t + v))
      }
      held.forEach((id) => {
        const list = lanes.get(id)
        if (list) list.push([a, b, c, d, half])
        else lanes.set(id, [[a, b, c, d, half]])
      })
    }
  }
  function paved(x: number, z: number) {
    return (lanes.get(square(x, z)) ?? []).some(([a, b, c, d, half]) => {
      const u = c - a,
        v = d - b,
        t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1))
      return hypot(a + u * t - x, b + v * t - z) < half + 0.9
    })
  }
  // The streets, from the same file that paints them.
  const foot = underfoot(world),
    lamps_ = lamplight(world, common, uniforms),
    turf = meadow({
      turf: world,
      at: MAP,
      cols: COLS,
      rows: LINES,
      common,
      uniforms,
      foot,
      small: typeof innerWidth !== "undefined" && innerWidth < 700,
    }),
    brush = thicket({
      common,
      material,
      grass: turf.grass,
      trees: wood.count,
      small: typeof innerWidth !== "undefined" && innerWidth < 700,
    }),
    net = network(readStreets(files.streets)),
    strollers = walkers(net, foot, 420),
    shore = shoreline(world.trail),
    events = happenings(net, foot, shore),
    runners = [people_.jogger, people_.joggerToo],
    // Whoever is in the road for traffic to wait for, with the visitor.
    ahead_: [number, number][] = [],
    // And whoever those events have standing about, to be walked round.
    bystanders = new Float32Array(600)
  let crowded = 0
  trash.push({ dispose: turf.drop }, { dispose: lamps_.drop })
  add(solid, turf.mesh)
  trash.push({ dispose: brush.drop })
  brush.meshes.forEach((m) => add(solid, m))
  add(sparks, lamps_.cones)
  const flit = wisps(swarm(400), turf.grass)
  void walls_.load(root)
  carways.length = 0
  carways.push(...readStreets(files.streets))
  let actors = cast(
      theme,
      foot,
      [],
      strollers.folk,
      stood,
      world.height,
      shore,
      runners,
    ),
    fresh = true
  const company = sprites(GUESTS, true)
  company.kind.setUsage(DynamicDrawUsage)
  company.mesh.geometry.instanceCount = company.shade.geometry.instanceCount = 0
  let guests: Guest[] = [],
    buses: { x: number; z: number; dx: number; dz: number }[] = []
  const streets = traffic(foot, net, { hire, patrol }),
    RIDES = streets.rides.length,
    ALL = RIDES + REAL
  // Two boxes make a car, or one long bus.
  const body = keep(new InstancedBufferGeometry())
  {
    const p: number[] = [],
      n: number[] = [],
      top: number[] = [],
      idx: number[] = []
    for (const part of [0, 1]) {
      const b = new BoxGeometry(1, 1, 1),
        k = p.length / 3
      p.push(...Array.from(b.attributes.position.array))
      n.push(...Array.from(b.attributes.normal.array))
      for (let i = 0; i < 24; i++) top.push(part)
      for (const i of Array.from(b.index!.array)) idx.push(i + k)
      b.dispose()
    }
    body.setAttribute("position", new BufferAttribute(new Float32Array(p), 3))
    body.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3))
    body.setAttribute("aTop", new BufferAttribute(new Float32Array(top), 1))
    body.setIndex(idx)
  }
  const ridePlace = new InstancedBufferAttribute(new Float32Array(ALL * 3), 3),
    rideTurn = new InstancedBufferAttribute(new Float32Array(ALL * 2), 2),
    // How far its nose is up, and its right side.
    rideTilt = new InstancedBufferAttribute(new Float32Array(ALL * 2), 2),
    ridePaint = new InstancedBufferAttribute(
      new Float32Array(
        streets.rides
          .flatMap((r) => [...r.tint, r.bus ? 1 : 0])
          .concat(Array(REAL).fill([0.94, 0.9, 0.93, 1]).flat()),
      ),
      4,
    )
  ridePlace.setUsage(DynamicDrawUsage)
  rideTurn.setUsage(DynamicDrawUsage)
  rideTilt.setUsage(DynamicDrawUsage)
  // Where each is drawn, which is nowhere once its solid self takes over.
  const fleetAt = new InstancedBufferAttribute(new Float32Array(ALL * 3), 3)
  fleetAt.setUsage(DynamicDrawUsage)
  body.setAttribute("aPlace", fleetAt)
  body.setAttribute("aTurn", rideTurn)
  body.setAttribute("aTilt", rideTilt)
  body.setAttribute("aPaint", ridePaint)
  body.instanceCount = RIDES
  const fleet = add(
    solid,
    new Mesh(
      body,
      material(
        /* glsl */ `attribute float aTop; attribute vec3 aPlace; attribute vec2 aTurn,aTilt; attribute vec4 aPaint; varying vec3 vWorld,vN,vP,vL,vF; varying vec4 vPaint; varying float vTop,vH;
void main(){ float bus=aPaint.a; vec3 size=mix(aTop<.5?vec3(5.6,1.5,2.5):vec3(3.2,1.3,2.2),aTop<.5?vec3(18.6,1.3,3.):vec3(18.6,2.2,3.),bus);
 vec3 p=position*size; p.y+=size.y*.5+(aTop>.5?mix(1.5,1.3,bus):0.)+.05; p.x-=aTop*(1.-bus)*.4;
 vec3 f=vec3(aTurn.x,0.,aTurn.y), s=vec3(-f.z,0.,f.x); vWorld=aPlace+f*(p.x-p.y*aTilt.x)+s*(p.z-p.y*aTilt.y)+vec3(0.,p.y+p.x*aTilt.x+p.z*aTilt.y,0.); vN=f*normal.x+s*normal.z+vec3(0.,normal.y,0.); vP=vec3(position.x*size.x,position.y,normal.y); vL=position; vF=normal; vH=p.y; vPaint=aPaint; vTop=aTop;
 gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
        /* glsl */ `
${common}
varying vec3 vWorld,vN,vP,vL,vF; varying vec4 vPaint; varying float vTop,vH; uniform float uMirror;
void main(){ if(uMirror>.5) discard; vec3 ray=vWorld-uEye; float lit=.62+.38*step(.5,vN.y)+.2*vN.x; vec3 c=vPaint.rgb*lit*mix(vec3(.62),uGain*.72,.6);
 // Madison Metro: navy at both ends, white between, cut on a slant.
 if(vPaint.a>.5){ float cut=vP.x+(vH-2.)*.9; if(cut>4.2||cut<-5.6) c=hex(38.,62.,124.)*lit*1.15; if(abs(vP.x+1.2)<.55) c=hex(74.,70.,96.)*lit; else if(!(cut>4.2||cut<-5.6)) c=hex(236.,230.,242.)*lit*1.08; }
 else c*=1.18;
 c*=mix(vec3(1.),uShadeT,shadeOnce(vWorld+vec3(0.,.5,0.),1.4));
 c=grade(c);
 { // Wheels, and the dark gap under the sills.
  float w=vPaint.a>.5?min(abs(vP.x-6.4),min(abs(vP.x-.9),abs(vP.x+6.2))):abs(abs(vP.x)-1.75);
  if(vTop<.5&&vP.z<.5&&length(vec2(w,vH-.85))<.62) c=hex(17.,14.,34.);
  if(vTop<.5&&vP.z<.5&&length(vec2(w,vH-.85))<.24) c=hex(120.,112.,150.);
 }
 if(vTop>.5&&vP.z<.5&&vP.y>-.28&&vP.y<.34){ float pane=step(.24,fract(vP.x*mix(.6,.48,vPaint.a)+.1)); c=mix(c,vPaint.a>.5&&uLamp>.3?hex(255.,219.,150.):hex(24.,22.,60.),pane); }
 // Lamps, plates and bumpers at the ends, seams and handles down the sides.
 float bus=step(.5,vPaint.a), z=abs(vL.z);
 if(vTop<.5&&abs(vF.x)>.5){ bool back=vF.x<0.;
  if(vL.y<-.26) c*=.5;
  if(vL.y>.0&&vL.y<.3&&z>.3&&z<.47) c=back?mix(hex(170.,28.,44.),hex(255.,84.,84.),max(uLamp,uNight)):mix(hex(222.,220.,236.),hex(255.,240.,190.),max(uLamp,uNight));
  else if(vL.y>-.16&&vL.y<.08&&z<.13) c=hex(232.,226.,240.);
  else if(!back&&vL.y>-.1&&vL.y<.24&&z<.26) c*=.45;
  else if(back&&abs(vL.y-.33)<.03) c*=.62; }
 if(vTop>.5&&abs(vF.x)>.5&&vL.y<.34&&vL.y>-.3&&z<.42) c=bus>.5&&vL.y>.12&&vF.x<0.?(fract(vL.z*22.)<.6&&z<.2?hex(255.,176.,60.):hex(20.,16.,34.)):mix(grade(hex(40.,46.,92.)),hex(120.,140.,190.),step(.62,fract(vL.z*1.3+vL.y*.9))*.5);
 if(vTop<.5&&bus<.5&&abs(vF.z)>.5){ if(abs(vP.x)<.04||abs(vP.x-1.)<.04||abs(vP.x+1.05)<.04) c*=.68; if(abs(vL.y-.2)<.05&&(abs(vP.x-.2)<.14||abs(vP.x+.85)<.14)) c*=1.35; if(vL.y<-.36) c*=.6; }
 // Hatches and vents along a bus roof, which would otherwise be a white slab.
 if(vPaint.a>.5&&vP.z>.5&&vTop>.5){ c*=.74; float bay=abs(fract(vP.x*.19+.2)-.5); c*=bay<.17?.8:1.; }
 if(vP.z>.5&&vTop>.5) c=mix(c,uSnowC,uSnow*.75);
 gl_FragColor=vec4(mix(c*(1.+uFlash*.5),haze(ray),pool(length(ray),vWorld.y)),.6); }`,
        { side: DoubleSide },
      ),
    ),
  )
  // The lights those cars stop at.
  const lampPosts = signals(net, world.height),
    lampShape = keep(new BufferGeometry())
  for (const [name, size] of [
    ["position", 3],
    ["normal", 3],
    ["paint", 4],
    ["lamp", 3],
  ] as const)
    lampShape.setAttribute(
      name === "lamp" ? "aLamp" : name,
      new BufferAttribute(lampPosts[name], size),
    )
  // In squares like the rest of the city, or every lamp post in Madison would be
  // drawn for the sake of the four on this corner.
  const lampSquares = sortCells(lampPosts.position, lampPosts.index, null, 120)
  lampShape.setIndex(new BufferAttribute(lampSquares.index, 1))
  const corners_ = add(
    solid,
    celled(
      new Mesh(
        lampShape,
        material(lampVertex, toyInk.fragmentShader, { side: DoubleSide }),
      ),
      lampSquares.cells,
    ),
  )
  const cars = keep(new BufferGeometry()),
    carSpot = new BufferAttribute(new Float32Array(ALL * 6).fill(-90), 3)
  carSpot.setUsage(DynamicDrawUsage)
  cars.setAttribute("position", carSpot)
  cars.setAttribute(
    "aTone",
    new BufferAttribute(
      new Float32Array(ALL * 2).map((_, i) => 1 - (i % 2)),
      1,
    ),
  )
  const lampsOn = add(
    sparks,
    new Points(
      cars,
      material(
        `uniform float uDot; attribute float aTone; varying float vTone,vD; uniform vec3 uEye; uniform float uLamp,uNight; void main(){ vTone=aTone; vD=distance(position,uEye); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=max(uLamp,uNight)<.3?0.:floor((vD<180.?3.:vD<900.?2.:1.)*uDot+.5); if(gl_PointSize<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
        `${common} varying float vTone,vD; void main(){ gl_FragColor=vec4(mix(vTone>.5?hex(255.,229.,170.):hex(255.,109.,98.),haze(vec3(1.,0.,1.)),fog(vD)*.5),0.); }`,
      ),
    ),
  )
  // Strings of bulbs, beacons on the tall things, aircraft, and heat.
  const bulbs = keep(new BufferGeometry())
  bulbs.setAttribute(
    "position4",
    new BufferAttribute(new Float32Array(garland(world.height)), 4),
  )
  bulbs.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array((bulbs.attributes.position4.count ?? 0) * 3),
      3,
    ),
  )
  const strung = add(
    sparks,
    new Points(
      bulbs,
      material(
        /* glsl */ `uniform float uDot; attribute vec4 position4; varying vec3 vC; uniform vec3 uLights[3],uEye; uniform float uTime,uGarland;
void main(){ vec3 p=position4.xyz; float i=position4.w, k=mod(i,3.), d=distance(p,uEye); vC=k<.5?uLights[0]:k<1.5?uLights[1]:uLights[2];
 vC*=.62+.38*step(.35,fract(uTime*.55+i*.31)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=uGarland<.2||(d>620.&&mod(i,2.)>.5)?0.:floor((d<210.?3.:2.)*uDot+.5); if(gl_PointSize<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
        `precision highp float; varying vec3 vC; void main(){ gl_FragColor=vec4(vC,0.); }`,
      ),
    ),
  )
  along(0.79)
  await breathe()
  const masts: number[] = [],
    roofs: number[] = []
  {
    const p = world.position
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        y = p[i + 1],
        z = p[i + 2],
        up = y - world.height(x, z)
      if (hypot(x, z) < 70 || hypot(x + 2322, z - 521) < 190) continue
      const far = (list: number[], gap: number) => {
        for (let j = 0; j < list.length; j += 4)
          if (hypot(list[j] - x, list[j + 2] - z) < gap) return false
        return true
      }
      if (up > 66 && masts.length < 72 && far(masts, 90))
        masts.push(x, y + 3, z, 0)
      else if (
        up > 13 &&
        up < 60 &&
        i % 7 === 0 &&
        roofs.length < 480 &&
        far(roofs, 74)
      )
        roofs.push(x, y + 1, z, i % 17)
    }
    // Three flights in and out of the airport.
    for (let i = 0; i < 3; i++) for (const q of [1, 2]) masts.push(i, 0, 0, q)
  }
  const beacons = keep(new BufferGeometry())
  beacons.setAttribute("aAt", new BufferAttribute(new Float32Array(masts), 4))
  beacons.setAttribute(
    "position",
    new BufferAttribute(new Float32Array((masts.length / 4) * 3), 3),
  )
  add(
    sparks,
    new Points(
      beacons,
      material(
        /* glsl */ `uniform float uDot; attribute vec4 aAt; varying vec4 vC; uniform float uTime,uLamp,uNight;
void main(){ vec3 p=aAt.xyz; float on=step(.55,fract(uTime*.6+aAt.x*.013)); vC=vec4(1.,.25,.3,on);
 if(aAt.w>.5){ float i=aAt.x, d=mod(uTime*46.+i*2600.,8400.)-4200.; p=vec3(d*(mod(i,2.)<.5?1.:-1.)-600.,560.+i*110.,-1500.+i*1300.+d*.32); vC=aAt.w<1.5?vec4(1.,.96,.85,1.):vec4(1.,.3,.32,step(.7,fract(uTime*1.4+i*.3))); if(aAt.w>1.5) p.x-=7.; }
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=vC.a*max(uLamp,uNight)<.3?0.:floor(2.*uDot+.5); if(gl_PointSize<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
        `precision highp float; varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb,0.); }`,
      ),
    ),
  )
  // Steam from the heating plant all year, and from the rooftops in the cold.
  const steam = keep(new BufferGeometry())
  {
    const src: number[] = [],
      seed: number[] = []
    const stack = (x: number, y: number, z: number, n: number, big: number) => {
      for (let i = 0; i < n; i++) {
        src.push(x, y, z)
        seed.push(i / n, big)
      }
    }
    stack(-1716, 64, 262, 34, 3)
    stack(-1702, 62, 268, 30, 2.6)
    stack(690, 52, -86, 30, 2.6)
    for (let i = 0; i < roofs.length; i += 4)
      stack(roofs[i], roofs[i + 1], roofs[i + 2], 9, 1)
    steam.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(src), 3),
    )
    steam.setAttribute("aSeed", new BufferAttribute(new Float32Array(seed), 2))
  }
  add(
    solid,
    new Points(
      steam,
      material(
        /* glsl */ `uniform float uDot; attribute vec2 aSeed; varying vec3 vWorld; varying float vA; uniform vec3 uEye; uniform float uTime,uPx,uSteam;
void main(){ float big=aSeed.y, a=fract(aSeed.x+uTime*(.055+.02*fract(position.x*.37))), s=fract(sin(aSeed.x*91.7+position.x)*4375.5);
 vec3 p=position+vec3(a*a*34.+sin(a*9.+uTime*.7+position.x)*2.,a*20.,a*9.+(s-.5)*5.*a)*big; vWorld=p; vA=a; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
 gl_PointSize=big<1.5&&uSteam<.5?0.:clamp((1.1+a*5.)*big*(.6+.6*s)/(uPx*-v.z),0.,16.*uDot); if(gl_PointSize<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
        /* glsl */ `
${common}
varying vec3 vWorld; varying float vA; uniform float uMirror;
void main(){ vec2 q=floor(gl_FragCoord.xy); if(uMirror>.5||hash(q+floor(uTime*3.))<vA*1.02) discard; vec3 ray=vWorld-uEye; vec3 c=mix(grade(mix(uHazeC,vec3(1.,.95,.96),.55)),haze(ray),.25+.5*fog(length(ray))); gl_FragColor=vec4(c,.3); }`,
      ),
    ),
  )
  const statue = buildLiberty(),
    lady = keep(new BufferGeometry())
  lady.setAttribute("position", new BufferAttribute(statue.position, 3))
  lady.setAttribute("normal", new BufferAttribute(statue.normal, 3))
  lady.setAttribute("tint", new BufferAttribute(statue.tint, 4))
  lady.setAttribute(
    "uv",
    new BufferAttribute(new Float32Array((statue.position.length / 3) * 2), 2),
  )
  lady.setAttribute(
    "fx",
    new BufferAttribute(new Float32Array((statue.position.length / 3) * 2), 2),
  )
  lady.setIndex(new BufferAttribute(statue.index, 1))
  const monument = add(
    solid,
    new Mesh(lady, material(landVertex, landFragment, { side: DoubleSide })),
  )
  // Loose pieces drawn with the same ink as the city.
  const piece = (made: ReturnType<typeof buildJets>) => {
    const g = keep(new BufferGeometry()),
      n = made.position.length / 3
    g.setAttribute("position", new BufferAttribute(made.position, 3))
    g.setAttribute("normal", new BufferAttribute(made.normal, 3))
    g.setAttribute("tint", new BufferAttribute(made.tint, 4))
    g.setAttribute("uv", new BufferAttribute(new Float32Array(n * 2), 2))
    g.setAttribute("fx", new BufferAttribute(made.fx, 2))
    const mesh = add(
      solid,
      new Mesh(
        g,
        material(
          landVertex
            .replace(
              "vWorld=position",
              "vWorld=(modelMatrix*vec4(position,1.)).xyz",
            )
            .replace("vN=normal", "vN=mat3(modelMatrix)*normal")
            .replace(
              "viewMatrix*vec4(position,1.)",
              "viewMatrix*vec4(vWorld,1.)",
            ),
          landFragment,
          { side: DoubleSide },
        ),
      ),
    )
    mesh.visible = false
    return mesh
  }
  // Four fighters from Truax Field, in a diamond.
  const flight = piece(buildJets()),
    // One score down with four seconds left, and then not.
    scores = [false, true].map((won) => ({
      won,
      face: piece(buildBoard(world.stadium, LIFT, won)),
    })),
    serpent = piece(buildSerpent()),
    leviathan = piece(buildSerpent())
  // Parked over the best of the town, with a beam down from each.
  const disc = buildSaucer(),
    fleetAbove = saucers.map(() => piece(disc))
  const beamShape = keep(new BufferGeometry())
  {
    const p: number[] = [],
      a: number[] = []
    for (const { at, wide } of saucers) {
      const low = world.height(at[0], at[2]) - 2
      for (let i = 0; i < 20; i++) {
        const u = (i / 20) * PI * 2,
          v = ((i + 1) / 20) * PI * 2,
          top = wide * 0.3,
          foot = wide * 0.62
        const spot = (k: number, r: number, y: number) => [
          at[0] + cos(k) * r,
          y,
          at[2] + sin(k) * r,
        ]
        p.push(
          ...spot(u, top, at[1] - wide * 0.15),
          ...spot(v, top, at[1] - wide * 0.15),
          ...spot(v, foot, low),
          ...spot(u, top, at[1] - wide * 0.15),
          ...spot(v, foot, low),
          ...spot(u, foot, low),
        )
        a.push(1, 1, 0, 1, 0, 0)
      }
    }
    beamShape.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(p), 3),
    )
    beamShape.setAttribute("aUp", new BufferAttribute(new Float32Array(a), 1))
  }
  const beamInk = {
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    premultipliedAlpha: true,
  }
  const beams = add(
    sparks,
    new Mesh(
      beamShape,
      material(
        `attribute float aUp; varying float vUp,vY; void main(){ vUp=aUp; vY=position.y; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        `precision highp float; varying float vUp,vY; uniform float uTime; void main(){ float ring=step(.72,fract(vY*.07-uTime*.8)); gl_FragColor=vec4(vec3(.3,1.,.42)*(.09+.1*vUp+.1*ring),0.); }`,
        beamInk,
      ),
    ),
  )
  const panes = keep(new BufferGeometry())
  panes.setAttribute("position", new BufferAttribute(domeLines(), 3))
  const domes = add(
    sparks,
    new LineSegments(
      panes,
      material(
        `varying float vFar; uniform vec3 uEye; void main(){ vFar=distance(position,uEye); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        `precision highp float; varying float vFar; void main(){ gl_FragColor=vec4(vec3(.62,.86,1.)*mix(.5,.16,smoothstep(60.,1500.,vFar)),0.); }`,
        beamInk,
      ),
    ),
  )
  // Whatever is falling fills a box of air that travels with the camera.
  const FLAKES = 6000,
    air = keep(new BufferGeometry())
  {
    const p = new Float32Array(FLAKES * 6),
      e = new Float32Array(FLAKES * 2)
    for (let i = 0; i < FLAKES; i++) {
      const a = [0, 1, 2].map((k) => {
        const v = sin(i * 12.9898 + k * 78.233) * 43758.5453
        return v - floor(v)
      })
      p.set([...a, ...a], i * 6)
      e.set([0, 1], i * 2)
    }
    air.setAttribute("position", new BufferAttribute(p, 3))
    air.setAttribute("aEnd", new BufferAttribute(e, 1))
  }
  const fallUniforms = { uKind: { value: 0 }, uThick: { value: 0 } }
  const fallVertex = /* glsl */ `uniform float uDot; attribute float aEnd; varying vec3 vC; uniform float uTime,uKind,uThick,uPx; uniform vec3 uEye,uLeafB,uLights[3];
void main(){ vec3 q=position; float s=fract(q.x*97.3), near=q.y<.25?1.:0.; vec3 box=mix(vec3(170.,90.,170.),vec3(56.,38.,56.),near);
 vec3 v=uKind<1.5?vec3(4.,-7.,2.)*(.6+s*.7):uKind<2.5?vec3(-16.,-74.,6.):uKind<5.5?vec3(7.,-5.5,3.)*(.6+s*.8):uKind<6.5?vec3(2.,6.,1.)*(.5+s):uKind<7.5?vec3(.6,.3,.4):uKind<8.5?vec3(.3,5.,.2)*(.5+s*1.4):uKind<9.5?vec3(-26.,-.8,7.)*(.5+s):uKind<10.5?vec3(1.,-5.,1.)*(.6+s*.7):vec3(3.4,.5,1.6)*(.5+s);
 vec3 p=q*box+v*uTime*(near>.5?.6:1.); if(uKind<1.5||uKind>2.5) p+=vec3(sin(uTime*.9+s*40.),sin(uTime*.7+s*20.)*.4,cos(uTime*.8+s*30.))*(uKind>6.5?6.:2.4);
 p=mod(p-uEye,box)-box*.5+uEye; if(uKind>1.5&&uKind<2.5) p+=v*aEnd*(near>.5?.016:.032);
 vec4 w=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*w; float d=-w.z;
 float size=uKind<1.5?.34:uKind<5.5?.6:uKind<7.5?.45:uKind<8.5?.3+.6*fract(s*13.):uKind<9.5?.3:uKind<10.5?.44:.4; gl_PointSize=(fract(s*7.7)>uThick||d<3.)?0.:clamp(size/(uPx*d),1.,3.*uDot);
 float r=fract(s*31.);
 vC=uKind<1.5?vec3(.97,.98,1.):uKind<2.5?vec3(.66,.76,.9):uKind<3.5?mix(vec3(.72,.29,.25),uLeafB,r):uKind<4.5?mix(vec3(1.,.72,.82),vec3(1.,.93,.95),r):uKind<5.5?(r<.45?vec3(.88,.22,.29):r<.8?vec3(1.):vec3(1.,.77,.2)):uKind<6.5?mix(vec3(1.,.5,.16),vec3(1.,.8,.4),r):uKind<7.5?vec3(.85,1.,.55)*step(.35,sin(uTime*2.1+s*50.)):uKind<8.5?mix(vec3(.55,.92,.95),vec3(.92,1.,1.),r):uKind<9.5?mix(vec3(.72,.42,.26),vec3(.95,.68,.44),r):uKind<10.5?(r<.25?vec3(.9,.2,.28):r<.45?vec3(.5,.84,.62):r<.65?vec3(1.,.82,.3):r<.82?vec3(.5,.75,.95):vec3(1.)):mix(vec3(1.,.97,.86),vec3(1.),r);
 if(uKind>2.5&&uKind<5.5) vC*=.72+.28*step(.5,fract(uTime*2.4+s*9.));
 if(uKind>6.5&&uKind<7.5&&(vC.g<.1||p.y>uEye.y+8.||uEye.y>58.)) gl_PointSize=0.;
 if(p.y<.4||gl_PointSize<.5) gl_Position=vec4(2.,2.,2.,1.); }`
  const fallInk = keep(
    new ShaderMaterial({
      uniforms: { ...uniforms, ...fallUniforms },
      vertexShader: fallVertex,
      fragmentShader: `precision highp float; varying vec3 vC; uniform float uNight; void main(){ gl_FragColor=vec4(vC*(1.-uNight*.25),0.); }`,
    }),
  )
  const flakes = keep(new BufferGeometry())
  {
    // Points only need one end of each streak.
    const p = air.attributes.position.array as Float32Array,
      one = new Float32Array(FLAKES * 3)
    for (let i = 0; i < FLAKES; i++)
      one.set(p.subarray(i * 6, i * 6 + 3), i * 3)
    flakes.setAttribute("position", new BufferAttribute(one, 3))
    flakes.setAttribute(
      "aEnd",
      new BufferAttribute(new Float32Array(FLAKES), 1),
    )
  }
  const drops = new LineSegments(air, fallInk),
    motes = add(sparks, new Points(flakes, fallInk))
  drops.frustumCulled = false
  sparks.add(drops)

  const seat: number[] = [],
    plain = [0.94, 0.9, 0.93],
    flashes = swarm(240)
  let sparks_ = 0,
    eyeX = 0,
    eyeZ = 0
  const glow = (x: number, y: number, z: number, size: number, ink: number) => {
      if (sparks_ < 240) flashes.set(sparks_++, x, y, z, size, ink, 1)
    },
    close_ = (x: number, z: number) =>
      abs(x - eyeX) < 240 * reach && abs(z - eyeZ) < 240 * reach
  const eye_ = { x: 0, y: 0, z: 0, dx: 1, dz: 0 },
    tools: {
      put: Put
      glow: typeof glow
      mind: (x: number, y: number, z: number) => void
    } = {
      put: () => false,
      glow,
      mind(x, y, z) {
        if (crowded === 200) return
        bystanders[crowded * 3] = x
        bystanders[crowded * 3 + 1] = y
        bystanders[crowded++ * 3 + 2] = z
      },
    }
  let afoot: [number, number][] | null = null,
    closed = false
  // Fewer people and cars near a race. Told how near a spot is to the course: 0
  // is not, 1 is near enough to thin out, 2 is on it, where no car belongs.
  // Nobody comes or goes while anybody could be watching, except at a cut.
  let sparse: { near: (x: number, z: number) => number; share: number } | null =
      null,
    snip = 0,
    thinned = false
  const goneFolk = new Uint8Array(ACTORS),
    goneCars = new Uint8Array(ALL),
    lot = (i: number) => (i * 0.6180339) % 1
  const rollOut = () => {
    const n = closed ? 0 : RIDES + buses.length
    body.instanceCount = n
    cars.setDrawRange(0, n * 2)
  }
  // Where everyone was last seen: x, y, z, size, picture and which way.
  const known = new Float32Array(ACTORS * 6),
    // Bumped into: how far each has been moved off their path, how many seconds
    // behind they are because of it, and whether they are on the ground, which
    // is somebody else's to draw.
    aside_ = new Float32Array(ACTORS * 2),
    behind = new Float32Array(ACTORS),
    down = new Uint8Array(ACTORS),
    // Where they were last time, how fast they are going, how far round their
    // stride has got, how steep it is, and when they were last looked at.
    step_ = new Float32Array(ACTORS * 6)
  // Who gives way to whom, how far off it matters, and who never moves.
  const polite = manners(ACTORS),
    MIND = 62,
    minded: number[] = [],
    afoot_ = (k: number) =>
      (k !== K.dog && person(k)) ||
      (k >= K.band && k < K.band + 4) ||
      (k >= K.fan && k < K.fan + 4)
  let lastX = 0,
    lastZ = 0
  let crowdNo = 0
  let tick = 0,
    walked = 0
  function live(
    t: number,
    fx: number,
    fz: number,
    x: number,
    y: number,
    z: number,
    lx: number,
    ly: number,
    lz: number,
  ) {
    // Geese and marching bands have the right of way too.
    let waiting = afoot
    if (events.inRoad()) {
      ahead_.length = 0
      if (afoot) for (const p of afoot) ahead_.push(p)
      for (let i = 0; i < events.inRoad(); i++) ahead_.push(events.road[i])
      waiting = ahead_
    }
    streets.move(
      t,
      ridePlace.array as Float32Array,
      rideTurn.array as Float32Array,
      rideTilt.array as Float32Array,
      carSpot.array as Float32Array,
      waiting,
      { x, y: max(0, y - max(0, world.height(x, z))), z, dx: fx, dz: fz },
    )
    ration()
    const passed = min(0.1, max(0, t - walked)),
      ease = Math.exp(-passed * 1.1)
    strollers.step(
      t,
      min(0.1, max(0, t - walked)),
      { x, y: max(0, y - max(0, world.height(x, z))), z, dx: fx, dz: fz },
      afoot,
    )
    walked = t
    buses.forEach((b, i) => {
      const k = RIDES + i
      perch(foot, b.x, b.z, b.dx, b.dz, 6.2, 6, 1.3, seat)
      const [high, nose, side] = seat,
        up = Math.tan(nose) * 9.4
      ridePlace.array.set([b.x, high, b.z], k * 3)
      rideTurn.array.set([b.dx, b.dz], k * 2)
      rideTilt.array.set([nose, side], k * 2)
      carSpot.array.set(
        [
          b.x + b.dx * 9.4,
          high + 1 + up,
          b.z + b.dz * 9.4,
          b.x - b.dx * 9.4,
          high + 1.1 - up,
          b.z - b.dz * 9.4,
        ],
        k * 6,
      )
    })
    if (thinned) {
      const spots = carSpot.array as Float32Array
      for (let i = 0; i < ALL; i++)
        if (goneCars[i]) spots[i * 6 + 1] = spots[i * 6 + 4] = -90
    }
    rideTurn.needsUpdate = rideTilt.needsUpdate = carSpot.needsUpdate = true
    {
      let n = 0
      const a = poolAt.array as Float32Array
      shadows.forEach((s) => {
        if (!s.on || n === FIGURES) return
        a[n * 4] = s.x
        a[n * 4 + 1] = s.y
        a[n * 4 + 2] = s.z
        a[n * 4 + 3] = s.size
        n++
      })
      pools.instanceCount = n
      if (n) poolAt.needsUpdate = true
    }
    guests.forEach((g, i) => {
      company.spot.array.set([g.x, g.y, g.z, g.size], i * 4)
      company.kind.array.set(
        [g.kind, g.dx * -fz + g.dz * fx >= 0 ? 1 : -1],
        i * 2,
      )
    })
    company.spot.needsUpdate = company.kind.needsUpdate = true
    const spot = troupe.spot.array as Float32Array,
      kind = troupe.kind.array as Float32Array
    tick++
    let n = 0,
      m = 0
    batches.forEach((b) => b && (b.n = 0))
    reach = min(3, max(1, uniforms.uZoom.value))
    const empty = uniforms.uEmpty.value,
      alone = uniforms.uAlone.value > 0.5
    // Nothing outside the picture is worth drawing. The picture is taken as a
    // cone from its corners, with some room for how big the thing is.
    const half = Math.tan((lens.fov * PI) / 360),
      spread = half * hypot(1, lens.aspect),
      out = (X: number, Y: number, Z: number, size: number) => {
        const a = X - x,
          b = Y - y,
          c = Z - z,
          ahead = a * lx + b * ly + c * lz,
          side = a * a + b * b + c * c - ahead * ahead,
          wide = max(0, ahead) * spread + size * 1.6 + 5
        return ahead < -12 - size * 2 || side > wide * wide
      }
    // Near enough to have a far side: true if it went in as a solid.
    const put = (
      k: number,
      X: number,
      Y: number,
      Z: number,
      size: number,
      dx: number,
      dz: number,
      beat: number,
      seed: number,
      who: number,
      nose = 0,
      side = 0,
      stride = 1,
    ): boolean => {
      const f = k < 0 ? -1 - k : formOf[k]
      if (f < 0) return false
      const form = forms[f],
        far = (form.near ?? 110) * reach,
        d = (X - x) * (X - x) + (Y - y) * (Y - y) + (Z - z) * (Z - z)
      if (d > far * far) return false
      if (X > empty.x && X < empty.y && Z > empty.z && Z < empty.w) return false
      if (
        alone &&
        ((k > 11 && k < 16) ||
          (k > 29 && k < 38) ||
          (k > 87 && k < 100) ||
          (k > 115 && k < 124))
      )
        return false
      const near = (13 + max(3.4, form.tall) * 5) * reach,
        b = batch(f, d > near * near)
      if (b.n === MOST) return false
      const i = b.n++ * 4,
        p = b.place.array as Float32Array,
        q = b.pose.array as Float32Array,
        l = hypot(dx, dz)
      p[i] = X
      p[i + 1] = Y
      p[i + 2] = Z
      p[i + 3] = size / form.tall
      if (form.round || l < 1e-5) {
        q[i] = sin(seed * 2.4)
        q[i + 1] = cos(seed * 2.4)
      } else {
        q[i] = dx / l
        q[i + 1] = dz / l
      }
      q[i + 2] = beat
      q[i + 3] = who
      const e = b.tilt.array as Float32Array,
        j = (b.n - 1) * 3
      e[j] = nose
      e[j + 1] = side
      e[j + 2] = stride
      if (k < 0) {
        const tone = b.tone.array as Float32Array,
          tint = seed < 0 ? null : (streets.rides[seed]?.tint ?? plain)
        tone[j] = tint ? tint[0] : 0
        tone[j + 1] = tint ? tint[1] : 0
        tone[j + 2] = tint ? tint[2] : 0
        if (tint) return true
        // Somebody in a costume has the shadow of anybody else.
        k = K.walk
      }
      // Kept aside, for the shadow under it.
      under[m * 4] = X
      under[m * 4 + 1] = Y
      under[m * 4 + 2] = Z
      under[m * 4 + 3] = size
      underKind[m * 2] = k + who
      underKind[m * 2 + 1] = 1
      m++
      return true
    }
    // Off the picture, too far to make out, or lost in a cut.
    const unseen = (X: number, Y: number, Z: number, size: number) =>
      snip > 0 ||
      (X - x) * (X - x) + (Z - z) * (Z - z) > 40000 ||
      out(X, Y, Z, size)
    eyeX = eye_.x = x
    eyeZ = eye_.z = z
    eye_.y = y
    eye_.dx = fx
    eye_.dz = fz
    tools.put = put
    wood.see(x, y, z, reach, uniforms.uSnow.value > 0.5, out)
    // Cars and buses, which are plain boxes from far off.
    const at = ridePlace.array,
      to = rideTurn.array,
      lean = rideTilt.array
    for (let i = 0; i < body.instanceCount; i++) {
      const X = at[i * 3],
        Y = at[i * 3 + 1],
        Z = at[i * 3 + 2],
        big = i >= RIDES || streets.rides[i].bus
      fleetAt.setXYZ(i, X, Y, Z)
      if (thinned && (snip || (tick + i) % 6 === 0)) {
        const near = sparse ? sparse.near(X, Z) : 0,
          want = near > 1 || (near === 1 && lot(i) < sparse!.share) ? 1 : 0
        if (want !== goneCars[i] && unseen(X, Y, Z, big ? 9 : 3))
          goneCars[i] = want
      }
      if (goneCars[i]) {
        fleetAt.setY(i, -90)
        continue
      }
      if (
        fleet.visible &&
        Y > -50 &&
        !out(X, Y, Z, big ? 9 : 3) &&
        put(
          -1 -
            (i >= RIDES
              ? metro
              : streets.beat.form(i - streets.own) ||
                (big ? metro : makes[i % makes.length])),
          X,
          Y,
          Z,
          1.4,
          to[i * 2],
          to[i * 2 + 1],
          0,
          i,
          0,
          lean[i * 2],
          lean[i * 2 + 1],
        )
      )
        fleetAt.setY(i, -90)
    }
    fleetAt.needsUpdate = true
    // Whoever gets out of them, and what is flashing on top.
    sparks_ = 0
    if (fleet.visible && !closed && !alone)
      streets.beat.draw(t, at, to, lean, put, glow, close_)
    if (!closed) streets.beat.hunt(t, put, glow)
    crowded = 0
    if (!alone && !uniforms.uYear.value.x)
      events.draw(t, eye_, uniforms.uSnow.value > 0.5, reach, tools)
    flashes.draw(sparks_)
    for (const a of posts) {
      const [X, Y, Z, size] = a.at
      if (out(X, Y, Z, size)) continue
      if (
        put(
          floor(a.kind),
          X,
          Y,
          Z,
          size,
          a.face[0],
          a.face[1],
          0,
          a.seed,
          a.kind % 1,
        )
      )
        continue
      spot[n * 4] = X
      spot[n * 4 + 1] = Y
      spot[n * 4 + 2] = Z
      spot[n * 4 + 3] = size
      kind[n * 2] = a.kind
      kind[n * 2 + 1] = a.seed % 2 ? 1 : -1
      n++
    }
    // Who is near, what they have to walk round, and what might run them over.
    const leapt = hypot(x - lastX, z - lastZ) > 25,
      rolling: Cart[] = []
    lastX = x
    lastZ = z
    minded.length = 0
    polite.begin()
    for (let i = 0; i < crowded; i++) {
      const X = bystanders[i * 3],
        Z = bystanders[i * 3 + 2]
      if (abs(X - x) < MIND && abs(Z - z) < MIND)
        polite.add(-1, X, bystanders[i * 3 + 1], Z, 0, 0, false)
    }
    for (const a of standing)
      if (abs(a.at[0] - x) < MIND && abs(a.at[2] - z) < MIND)
        polite.add(-1, a.at[0], a.at[1], a.at[2], 0, 0, false)
    if (!closed && fleet.visible)
      for (let i = 0; i < RIDES + buses.length; i++) {
        if (goneCars[i]) continue
        if (abs(at[i * 3] - x) > MIND || abs(at[i * 3 + 2] - z) > MIND) continue
        const big = i >= RIDES || streets.rides[i].bus
        rolling.push({
          x: at[i * 3],
          y: at[i * 3 + 1],
          z: at[i * 3 + 2],
          yaw: Math.atan2(to[i * 2], to[i * 2 + 1]),
          long: (i < RIDES ? streets.rides[i].half : 0) || (big ? 9.3 : 2.8),
          wide: big ? 1.5 : 1.25,
        })
      }
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i],
        o = i * 6,
        ux = known[o] - x,
        uy = known[o + 1] - y,
        uz = known[o + 2] - z,
        ahead = ux * lx + uy * ly + uz * lz,
        // Out of the shot, or a speck: a few looks a second will do.
        idle = ahead < -12 || ux * ux + uz * uz > 90000
      if (!idle || fresh || (tick + i) % 8 === 0) {
        seat[5] = -1
        if (down[i]) behind[i] += passed
        else if (behind[i] > 0) behind[i] = max(0, behind[i] - passed * 0.3)
        a.go(t - behind[i], seat)
        if (aside_[i * 2] || aside_[i * 2 + 1]) {
          if (!down[i]) {
            aside_[i * 2] *= ease
            aside_[i * 2 + 1] *= ease
          }
          seat[0] += aside_[i * 2]
          seat[2] += aside_[i * 2 + 1]
        }
        known[o] = seat[0]
        known[o + 1] = seat[1]
        known[o + 2] = seat[2]
        known[o + 3] = a.size
        // The fraction says who it is, for the clothes.
        known[o + 4] =
          (seat[5] >= 0
            ? seat[5]
            : a.kind +
              (a.frames > 1
                ? floor(t * a.rate + a.seed * 0.37) % a.frames
                : 0)) +
          0.04 +
          ((a.seed * 0.618) % 1) * 0.92
        // Nobody spins round on the spot.
        {
          const turn = fresh ? 1 : min(1, (t - step_[o + 5]) * 9),
            u = way[i * 2],
            v = way[i * 2 + 1],
            l = hypot(seat[3], seat[4]) || 1,
            c = seat[3] / l,
            d = seat[4] / l,
            back = u * c + v * d < -0.8 && turn < 1,
            e = back ? u - v * turn : u + (c - u) * turn,
            g = back ? v + u * turn : v + (d - v) * turn,
            m = hypot(e, g) || 1
          way[i * 2] = seat[3] = e / m
          way[i * 2 + 1] = seat[4] = g / m
        }
        known[o + 5] = seat[3] * -fz + seat[4] * fx >= 0 ? 1 : -1
        // Close enough to notice if they walked through somebody.
        const k = floor(known[o + 4])
        if (
          !down[i] &&
          afoot_(k) &&
          abs(seat[0] - x) < MIND &&
          abs(seat[2] - z) < MIND
        ) {
          // Up on a balcony or a roof there is an edge to be pushed off.
          const aloft = seat[1] - world.height(seat[0], seat[2]) > 1.5
          polite.add(
            aloft ? -1 : i,
            seat[0],
            seat[1],
            seat[2],
            seat[3],
            seat[4],
            a.rate > 0,
            k === K.bike || k === K.bike + 1 ? 1.35 : 1,
            abs(seat[1] - world.height(seat[0], seat[2])) < 1.5,
          )
          if (!aloft) minded.push(i)
        }
      }
    }
    polite.settle(passed, rolling, fresh || leapt)
    for (const i of minded) {
      const u = polite.push[i * 2],
        v = polite.push[i * 2 + 1],
        o = i * 6
      if (abs(u) + abs(v) < 0.02) continue
      const high = known[o + 1] - foot(known[o], known[o + 2])
      known[o] += u
      known[o + 2] += v
      // Down the kerb, if that is where they were pushed.
      if (abs(high) < 0.5) known[o + 1] = foot(known[o], known[o + 2]) + high
    }
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i],
        o = i * 6
      if (thinned && (snip || (tick + i) % 8 === 0) && person(a.kind)) {
        const want =
          sparse && lot(i) < sparse.share && sparse.near(known[o], known[o + 2])
            ? 1
            : 0
        if (
          want !== goneFolk[i] &&
          unseen(known[o], known[o + 1], known[o + 2], known[o + 3])
        )
          goneFolk[i] = want
      }
      if (
        goneFolk[i] ||
        down[i] ||
        out(known[o], known[o + 1], known[o + 2], known[o + 3])
      )
        continue
      const kind_ = floor(known[o + 4]),
        // Anybody on two feet, or four with a lead on.
        walks =
          kind_ === K.dog ||
          (kind_ >= K.walk && kind_ < K.walk + 16) ||
          (kind_ >= K.phone && kind_ < K.phone + 8)
      if (walks) {
        // Feet turn over as fast as the ground goes by, and stop when it does.
        const gone = t - step_[o + 5],
          u = known[o] - step_[o],
          v = known[o + 2] - step_[o + 1],
          far = hypot(u, v)
        if (gone > 0) {
          if (gone < 0.6 && far < gone * 9 + 0.05) {
            const pace = far / gone,
              ease = min(1, gone * 6)
            step_[o + 2] += (pace - step_[o + 2]) * ease
            const quick = 5.4 + step_[o + 2] * 0.9
            step_[o + 3] += gone * (kind_ === K.dog ? quick * 1.7 : quick)
            // The slope changes slowly, so a look at it now and then will do.
            if (far > 0.004 && (tick + i) % 5 === 0) {
              const c = way[i * 2],
                d = way[i * 2 + 1],
                X = known[o],
                Z = known[o + 2],
                slope =
                  foot(X + c * 0.6, Z + d * 0.6) -
                  foot(X - c * 0.6, Z - d * 0.6)
              step_[o + 4] +=
                (max(-0.4, min(0.4, slope / 1.2)) - step_[o + 4]) *
                min(1, ease * 5)
            }
          }
          step_[o] = known[o]
          step_[o + 1] = known[o + 2]
          step_[o + 5] = t
        }
      } else step_[o + 5] = t
      const quick = step_[o + 2]
      if (
        put(
          a.wear ? -1 - a.wear : floor(known[o + 4]),
          known[o],
          known[o + 1],
          known[o + 2],
          known[o + 3],
          way[i * 2],
          way[i * 2 + 1],
          walks && !a.stands
            ? step_[o + 3] + a.seed
            : a.frames > 1
              ? (((t - behind[i]) * a.rate + a.seed * 0.37) * PI * 2) / a.frames
              : 0,
          a.wear ? -1 : a.seed,
          known[o + 4] % 1,
          // Into the hill going up, and a little back coming down.
          walks ? -step_[o + 4] * 0.3 - min(0.12, quick * 0.02) : 0,
          0,
          walks && !a.stands
            ? min(1.15, (quick * 5.3) / ((5.4 + quick * 0.9) * 2.38) + 0.02)
            : 1,
        )
      )
        continue
      spot[n * 4] = known[o]
      spot[n * 4 + 1] = known[o + 1]
      spot[n * 4 + 2] = known[o + 2]
      spot[n * 4 + 3] = known[o + 3]
      kind[n * 2] = known[o + 4]
      kind[n * 2 + 1] = known[o + 5]
      n++
    }
    fresh = false
    if (snip) snip--
    // Everybody is back, so there is nothing left to look after.
    else if (thinned && !sparse && tick % 60 === 0)
      thinned = goneFolk.includes(1) || goneCars.includes(1)
    batches.forEach((b) => {
      if (!b) return
      b.mesh.visible = b.n > 0
      b.mesh.geometry.instanceCount = b.n
      if (!b.n) return
      for (const a of [b.place, b.pose, b.tone, b.tilt]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, b.n * a.itemSize)
        a.needsUpdate = true
      }
    })
    // The solids' shadows go on the end, where only the shadows look.
    troupe.mesh.geometry.instanceCount = n
    m = min(m, CROWD - n)
    spot.set(under.subarray(0, m * 4), n * 4)
    kind.set(underKind.subarray(0, m * 2), n * 2)
    n += m
    troupe.shade.geometry.instanceCount = n
    troupe.spot.clearUpdateRanges()
    troupe.kind.clearUpdateRanges()
    troupe.spot.addUpdateRange(0, n * 4)
    troupe.kind.addUpdateRange(0, n * 2)
    troupe.spot.needsUpdate = troupe.kind.needsUpdate = true
  }
  // Lightning: a flicker, a strike, and now and then the Capitol takes one.
  function strike(t: number, x: number, z: number) {
    if (!theme.bolt) {
      uniforms.uFlash.value = uniforms.uBolt.value.y = 0
      return
    }
    const beat = floor(t / 3.7),
      r = abs(sin(beat * 91.7) * 4375.5) % 1,
      q = abs(sin(beat * 37.1) * 9731.3) % 1,
      u = (t % 3.7) - r * 2
    const on =
      u < 0 || r > 0.78
        ? 0
        : u < 0.09
          ? 1
          : u < 0.16
            ? 0.25
            : u < 0.26
              ? 0.9
              : max(0, 0.7 - (u - 0.26) * 2.2)
    uniforms.uFlash.value = on * 0.95
    let at = (q - 0.5) * 420
    if (q > 0.55) {
      const az = Math.atan2(-x, z) - uniforms.uSun.value.x
      at = Math.atan2(sin(az), cos(az)) * uniforms.uZoom.value * 818
    }
    uniforms.uBolt.value.set(at, on, beat % 97, 90 + r * 150)
  }
  const people = keep(new BufferGeometry())
  {
    const n = world.crowd.length / 4,
      p = new Float32Array(n * 3),
      q = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      p.set(world.crowd.subarray(i * 4, i * 4 + 3), i * 3)
      q[i] = world.crowd[i * 4 + 3]
    }
    people.setAttribute("position", new BufferAttribute(p, 3))
    people.setAttribute("aSeed", new BufferAttribute(q, 1))
  }
  const fanfare = add(
    sparks,
    new Points(
      people,
      material(
        /* glsl */ `uniform float uDot; attribute float aSeed; varying vec3 vC; varying vec3 vWho; uniform float uTime,uPx,uNight,uCheer; uniform vec3 uEye;
void main(){ vec3 p=position; p.y+=abs(sin(uTime*5.2+aSeed*1.1+p.z*.03))*mix(.35,1.3,uCheer)*step(.1,aSeed);
 vC=(aSeed<.6?vec3(.72,.16,.23):aSeed<.68?vec3(.88,.22,.29):aSeed<.88?vec3(1.,.91,.8):aSeed<.95?vec3(1.,.7,.52):vec3(.33,.21,.41))*(.94+.06*uNight);
 vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(1.75/(uPx*-v.z),1.,34.*uDot); vWho=vec3(fract(aSeed*37.),uCheer,gl_PointSize); }`,
        `precision highp float; varying vec3 vC; varying vec3 vWho; void main(){
 vec2 q=vec2(abs(gl_PointCoord.x-.5),gl_PointCoord.y); vec3 c=vC*(q.y>.68?.6:1.);
 // Near enough to see, each one has a head, a cap, and arms that go up.
 if(vWho.z>4.5){ bool head=q.x<.15&&q.y>.06&&q.y<.38, chest=q.x<.24&&q.y>=.38, arm=q.x>.24&&q.x<.36&&(vWho.x<.3+vWho.y*.6?q.y>.06&&q.y<.6:q.y>.4&&q.y<.72);
  if(!head&&!chest&&!arm) discard;
  if(head) c=q.y<.17?(vWho.x<.6?vec3(.86,.9,.95)*mix(vec3(1.),vec3(.8,.15,.22),step(.3,vWho.x)):vec3(.24,.17,.22)):mix(vec3(1.,.76,.6),vec3(.5,.32,.25),step(.72,fract(vWho.x*7.3)));
  else if(q.y>.8) c=vec3(.2,.17,.3); }
 gl_FragColor=vec4(c,0.); }`,
      ),
    ),
  )
  const shells = keep(new BufferGeometry())
  {
    const bursts = 14,
      each = 390,
      p = new Float32Array(bursts * each * 3),
      d = new Float32Array(bursts * each * 3)
    for (let i = 0; i < bursts; i++)
      for (let j = 0; j < each; j++) {
        const k = i * each + j,
          ray = floor(j / 3),
          y = 1 - (2 * (ray + 0.5)) / 130,
          r = Math.sqrt(1 - y * y),
          a = ray * 2.39996
        // Two fainter sparks chase every bright one.
        p.set([i, ray / 130, j % 3], k * 3)
        d.set([cos(a) * r, y, sin(a) * r], k * 3)
      }
    shells.setAttribute("position", new BufferAttribute(p, 3))
    shells.setAttribute("aDir", new BufferAttribute(d, 3))
  }
  const light = {
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    premultipliedAlpha: true,
  }
  add(
    sparks,
    new Points(
      shells,
      material(
        /* glsl */ `uniform float uDot; attribute vec3 aDir; varying vec4 vC; uniform float uTime,uShow; uniform vec4 uBurst;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){ float id=position.x,span=2.7,clock=uTime+id*.83,cycle=floor(clock/span),t=mod(clock,span),r=h(id*7.1+cycle*3.7),q=h(id*2.3+cycle*9.1);
 vec3 o=uBurst.xyz+vec3((r-.5)*(uBurst.w>1.05?170.:260.),110.+q*70.,120.+(q-.5)*160.)*uBurst.w; float fuse=.55; vec3 p; float a;
 if(t<fuse){ p=mix(vec3(o.x,max(3.,uBurst.y+8.),o.z),o,1.-pow(1.-t/fuse,2.)); p.y-=position.y*14.; a=step(position.y,.12); }
 else { float u=max(0.,t-fuse-position.z*.075); p=o+aDir*(1.-exp(-u*2.7))*(38.+24.*r)*uBurst.w; p.y-=u*u*8.; a=max(0.,1.-u/2.); a*=a*(1.-position.z*.3)*(.7+.3*sin(uTime*30.+position.y*400.)); }
 vC=vec4(r<.4?vec3(1.,.24,.3):r<.6?vec3(1.,.91,.8):r<.8||uBurst.w<1.05?vec3(1.,.72,.4):r<.9?vec3(.5,.85,1.):vec3(.75,.55,1.),a*uShow); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=a*uShow<.03?0.:uBurst.w>1.05&&t<fuse+.9?3.*uDot:2.*uDot; if(gl_PointSize<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
        `precision highp float; varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb*vC.a,0.); }`,
        light,
      ),
    ),
  )
  const shafts = keep(new BufferGeometry())
  {
    const p: number[] = [],
      a: number[] = [],
      [cx, cy, cz] = world.stadium
    for (const [x, y, z] of world.beams)
      for (let i = 0; i < 16; i++) {
        const u = (i / 16) * PI * 2,
          v = ((i + 1) / 16) * PI * 2
        p.push(
          x,
          y,
          z,
          cx + 34 * cos(u),
          cy,
          cz + 62 * sin(u),
          cx + 34 * cos(v),
          cy,
          cz + 62 * sin(v),
        )
        a.push(1, 0, 0)
      }
    shafts.setAttribute("position", new BufferAttribute(new Float32Array(p), 3))
    shafts.setAttribute("aFade", new BufferAttribute(new Float32Array(a), 1))
  }
  add(
    sparks,
    new Mesh(
      shafts,
      material(
        `attribute float aFade; varying float vA; void main(){ vA=aFade; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        `precision highp float; varying float vA; uniform float uNight; void main(){ gl_FragColor=vec4(vec3(1.,.93,.84)*pow(vA,1.7)*.07*uNight,0.); }`,
        { ...light, side: DoubleSide },
      ),
    ),
  )

  along(0.84)
  await breathe()
  const blurUniforms = {
    uFrom: { value: null as Texture | null },
    uStep: { value: new Vector2() },
    uCut: { value: 0 },
  }
  const blur = keep(
    new ShaderMaterial({
      uniforms: blurUniforms,
      vertexShader: screenVertex,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      fragmentShader: /* glsl */ `precision highp float; varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uStep; uniform float uCut;
vec3 tap(float k){ vec3 c=texture2D(uFrom,vUv+uStep*k).rgb; return mix(c,c*smoothstep(.72,1.,max(c.r,max(c.g,c.b))),uCut); }
void main(){ gl_FragColor=vec4(tap(0.)*.27+(tap(1.)+tap(-1.))*.22+(tap(2.2)+tap(-2.2))*.11+(tap(3.6)+tap(-3.6))*.035,1.); }`,
    }),
  )
  const finishUniforms = {
    uNear: { value: 4 },
    ...uniforms,
    uColor: { value: scene.texture },
    uDepth: { value: scene.depthTexture },
    uGlow: { value: glowA.texture },
    uCube: { value: null as Data3DTexture | null },
    uGrain: { value: 0.03 },
    uBloom: { value: 1 },
    uTrim: { value: 0.8 },
    uView: { value: new Vector2(0, 1) },
    // Where the sun is on the screen and how strong its rays are, how dark the
    // corners get, and how much the finish does at all.
    uRays: { value: new Vector4(0.5, 0.5, 0, 1) },
    uCrease: { value: 0.5 },
    // Going fast, boosting, and how long since the boost caught.
    uDash: { value: new Vector3(0, 0, 9) },
  }
  const finish = keep(
    new ShaderMaterial({
      uniforms: finishUniforms,
      vertexShader: screenVertex,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      fragmentShader: /* glsl */ `
precision highp float; precision highp sampler3D;
varying vec2 vUv; uniform sampler2D uColor,uDepth,uGlow; uniform sampler3D uCube; uniform vec2 uSize; uniform vec2 uView; uniform float uNight,uGrain,uBloom,uTrim,uSplit,uCrease; uniform vec3 uRim,uGlowC,uGain; uniform vec4 uRays; uniform vec3 uRight,uUp,uFront,uEye; uniform vec2 uLens,uShift; uniform vec3 uDash; uniform float uTime;
float pick(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
uniform float uNear; float far(vec2 uv){ float z=texture2D(uDepth,uv).r*2.-1.; return 2.*uNear*12000./(12000.+uNear-z*(12000.-uNear)); }
float bayer(vec2 p){ p=mod(p,2.); return 2.*p.x+3.*p.y-4.*p.x*p.y; }
float dither(vec2 p){ return (4.*bayer(p)+bayer(floor(p*.5))+.5)/16.; }
void main(){
 vec2 px=floor(vUv*uSize); float d=dither(px), n=fract(sin(dot(floor(px/3.),vec2(12.9898,78.233)))*43758.5453);
 float down=1.-vUv.y, open=min(smoothstep(0.,.2,down-uView.x),smoothstep(0.,.2,uView.y-down));
 if(open<.999&&open*1.3-.15<mix(d,n,.5)){ gl_FragColor=vec4(0.); return; }
 vec4 s=texture2D(uColor,vUv); vec3 c=s.rgb; if(vUv.x>uSplit){ gl_FragColor=vec4(vUv.x<uSplit+3./uSize.x?vec3(1.,.95,.88):c,1.); return; }
 float deep=texture2D(uDepth,vUv).r, z=2.*uNear*12000./(12000.+uNear-(deep*2.-1.)*(12000.-uNear));
 // One bright pixel along every roofline.
 if(s.a>.9){ float up=far(vUv+vec2(0.,1./uSize.y));
  if(up>z*1.03+3.) c=mix(c,mix(uRim,uRim*vec3(.55,.64,1.),uNight*.8),uTrim*mix(1.,.3,smoothstep(260.,1500.,z))*(1.-smoothstep(1500.,3400.,z))); }
 // Wet tar and dark tar hold a picture of whatever stands on the far side.
 if(s.a>.302&&s.a<.502&&deep<.9999&&z<170.){ float gloss=(s.a-.3)*5.; vec2 q=vUv*2.-1.+uShift; vec3 to=uFront+uRight*q.x*uLens.x+uUp*q.y*uLens.y, P=uEye+to*z, R=normalize(vec3(to.x,-to.y,to.z)); float at_g=1.-abs(R.y), t=.5+z*.012, grow=1.42;
  R=normalize(R+vec3(n-.5,0.,d-.5)*.05*(1.-gloss)); vec3 got=vec3(0.); float hit=0.;
  for(int i=0;i<13;i++){ vec3 v=P+R*t*(.86+.28*d)-uEye; float zf=dot(v,uFront); if(zf<.3) break; vec2 u=(vec2(dot(v,uRight)/uLens.x,dot(v,uUp)/uLens.y)/zf-uShift)*.5+.5; if(u.x<0.||u.x>1.||u.y>1.||u.y<0.) break; float sz=far(u);
   if(zf>sz+.05&&zf<sz+1.2+t*.55){ vec4 h=texture2D(uColor,u); if(h.a>.52){ got=h.rgb; hit=1.-smoothstep(.8,1.,max(abs(u.x*2.-1.),u.y)); } break; } t*=grow; }
  c=mix(c,got,hit*gloss*(.3+.65*at_g)*(1.-smoothstep(110.,170.,z))); }
 // Corners and feet of things are darker, where less of the sky gets in.
 if(s.a>-.5&&uCrease>0.){ if(z<190.){ float r=clamp(.75*uSize.y/z,1.5,uSize.y*.035), dark=0.; mat2 m=mat2(cos(d*3.14),sin(d*3.14),-sin(d*3.14),cos(d*3.14));
   for(int i=0;i<4;i++){ float a=float(i)*.785; vec2 o=m*vec2(cos(a),sin(a))*r*(i<2?1.:.5)/uSize; float p=far(vUv+o), q=far(vUv-o), dip=z-.5*(p+q); dark+=smoothstep(.06,.32,dip)*(1.-smoothstep(.36+z*.004,.54+z*.01,dip))*step(abs(p-q),z*.5+4.); }
   c*=1.-uCrease*min(1.,dark*.36)*(1.-smoothstep(110.,190.,z)); } }
 // Rays, wherever the sky shows between things on the way to the sun.
 if(uRays.z>.005&&deep<.9999&&length((uRays.xy-vUv)*vec2(uRays.w,1.))<.95){ vec2 to=(uRays.xy-vUv); to*=min(1.,.42/max(.001,length(to))); float sum=0., w=1., all=0.; vec2 at=vUv+to*(d/12.);
  for(int i=0;i<12;i++){ vec2 q=clamp(at,.001,.999); sum+=w*step(.9999,texture2D(uDepth,q).r); all+=w; at+=to/12.; w*=.93; }
  float near_=1.-smoothstep(.05,.95,length((uRays.xy-vUv)*vec2(uRays.w,1.))); c+=uGlowC*pow(sum/all,1.6)*near_*uRays.z*(1.-c*.7); }
 c+=texture2D(uGlow,vUv).rgb*mix(.2,.3,uNight)*uBloom*(1.-c*(1.-uBloom));
 // A gentle grade: cooler in the shade, warmer in the light, a little contrast.
 if(deep<.9999){ float l=dot(c,vec3(.3,.55,.15)); c*=mix(vec3(.95,.98,1.07),vec3(1.05,1.01,.95),smoothstep(.12,.8,l)); c=mix(c,c*c*(3.-2.*c),.16); vec2 v=(vUv-.5)*vec2(1.05,.95); c*=1.-.13*smoothstep(.2,.62,dot(v,v)*1.5); }
 // Speed: streaks of air coming past from wherever they are headed, in whole
 // pixels, and nothing over the middle where they are looking. A boost sets
 // them alight, licks round the edges and goes off with a ring.
 if(uDash.x+uDash.y>.01){ vec2 q=(vUv-vec2(.5,.53))*vec2(uSize.x/uSize.y,1.); float r=length(q), turn=atan(q.y,q.x)/6.2831853+.5, fire=uDash.y;
  for(int k=0;k<3;k++){ float f=float(k), n=34.+f*29., slot=floor(turn*n), h=pick(vec2(slot,f)), pace=uTime*(1.1+h*1.1+fire*1.2)+h*9., go=fract(pace), on=pick(vec2(slot+f*71.,floor(pace)));
   if(on>.18+.34*uDash.x+.4*fire) continue; float head=.3+go*go*1.1, tail=head-(.05+.26*go)*(1.+fire*.6); if(r>head||r<tail) continue;
   float wide=(.6+1.9*go+fire)/uSize.y/max(r,.1)*n/6.2831853; if(abs(fract(turn*n)-.5)>wide*.5) continue;
   float fade=(r-tail)/(head-tail)*smoothstep(.24,.5,r); vec3 ink=mix(vec3(1.),on<.3?vec3(1.,.82,.36):vec3(1.,.5,.24),fire); if(floor(fade*4.+d)>=1.) c=mix(c,ink,(.2+.34*uDash.x+.4*fire)*floor(fade*4.+d)/4.); }
  if(fire>.02){ float a=turn*64., beat=floor(uTime*13.), l0=pick(vec2(floor(a),beat)), lick=l0*l0*(1.-abs(fract(a)*2.-1.)); vec2 m=abs(vUv-.5)*2.; float rim=max(m.x,m.y*.99)+lick*.26*fire-1.05+.07*fire, step_=floor(rim*22.+d*.4);
   if(step_>=0.) c=mix(c,step_<1.?vec3(.93,.3,.2):step_<2.?vec3(1.,.6,.22):vec3(1.,.88,.5),min(.9,.5+.15*step_)*fire); }
  float ring=uDash.z*2.6; if(ring<1.5&&abs(r-ring)<.018+.03*ring&&d<1.-ring*.55) c=mix(c,vec3(1.,.93,.72),.65); }
 c+=(d-.5)*uGrain;
 gl_FragColor=vec4(texture(uCube,(clamp(c,0.,1.)*31.+.5)/32.).rgb,1.);
}`,
    }),
  )
  // ------------------------------------------------------------------- themes
  const cubes = new Map<string, Data3DTexture>(),
    mood = { dark: 1, rise: 0, aurora: 0, show: 0, garland: 0, steam: 0 },
    kinds = [
      "none",
      "snow",
      "rain",
      "leaves",
      "petals",
      "confetti",
      "embers",
      "fireflies",
      "bubbles",
      "dust",
      "sprinkles",
      "seeds",
    ]
  uniforms.uGarland = { value: 0 }
  uniforms.uSteam = { value: 0 }
  const bulbInk = strung.material as ShaderMaterial
  bulbInk.uniforms.uGarland = uniforms.uGarland
  for (const m of solid.children as Points[])
    (m.material as ShaderMaterial).uniforms.uSteam = uniforms.uSteam
  let dashed = 0
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1
  let from = flatten(theme),
    goal = from,
    shown = from,
    since = -1
  function apply(row: number[]) {
    let i = 0
    const vec = (v: Vector3) => v.set(row[i++], row[i++], row[i++])
    uniforms.uGrad.value.forEach(vec)
    uniforms.uLights.value.forEach(vec)
    vec(uniforms.uGain.value)
    for (const u of Object.values(tints)) vec(uniforms[u].value)
    for (const u of Object.values(dials)) uniforms[u].value = row[i++]
    for (const k of loose) mood[k] = row[i++]
    uniforms.uGarland.value = mood.garland
    uniforms.uSteam.value = mood.steam
  }
  function dress() {
    const { print } = current,
      key = theme.id + print.id
    if (!cubes.has(key)) cubes.set(key, paletteCube(theme, print.tones))
    finishUniforms.uCube.value = cubes.get(key)!
    finishUniforms.uGrain.value = print === prints[0] ? 0.03 : 0.13
    finishUniforms.uBloom.value = theme.lamp < 0.9 ? 0.35 : 1
    // A pale edge on a dark city reads as wire, so the night looks get less.
    finishUniforms.uTrim.value = theme.stars > 1 ? 0.42 : 0.8
    actors.forEach((a, i) => down[i] && a.who && (a.who.held = false))
    actors = cast(
      theme,
      foot,
      [],
      strollers.folk,
      stood,
      world.height,
      shore,
      runners,
    )
    aside_.fill(0)
    behind.fill(0)
    down.fill(0)
    polite.clear()
    crowdNo++
    fresh = true
    monument.visible = !!theme.life.liberty
    uniforms.uStyle.value = styles[theme.style ?? "plain"]
    uniforms.uAlone.value = theme.life.folk ? 1 : 0
    fleet.visible = lampsOn.visible = !theme.life.parked
    streets.season(!!theme.snow)
    fanfare.visible = !theme.life.empty
    domes.visible = theme.id === "mars"
    fleetAbove.forEach((s) => (s.visible = theme.id === "ufo"))
    beams.visible = theme.id === "ufo"
    leviathan.visible = theme.id === "bozho"
    strung.visible = theme.garland > 0
    const kind = kinds.indexOf(theme.fall)
    fallUniforms.uKind.value = kind
    fallUniforms.uThick.value = theme.thick
    fallen = kind
  }
  // The old look fades into the new one over about a second.
  function setTheme(next: Theme, instant = false) {
    const changed = next !== theme
    theme = next
    dress()
    if (!changed) return
    from = shown
    goal = flatten(next)
    since = instant ? -1 : -2
    if (instant) apply((shown = goal))
  }
  function blend(time: number) {
    if (since === -1) return
    if (since === -2) since = time
    const k = clamp((time - since) / 0.9),
      e = k * k * (3 - 2 * k)
    apply((shown = goal.map((v, i) => from[i] + (v - from[i]) * e)))
    if (k === 1) since = -1
  }
  apply(from)
  dress()
  const screen = add(post, new Mesh(plate, finish)) as Mesh
  function pass(m: ShaderMaterial, to: WebGLRenderTarget | null) {
    screen.material = m
    gl.setRenderTarget(to)
    gl.render(post, flatCam)
  }
  let width = 0,
    tall = 0,
    // How sharp the picture is. Only a machine that is truly stuck goes past the
    // fourth step.
    level = 0
  const SHARP = [1, 0.78, 0.66, 0.56, 0.45]
  let css: [number, number] = [4, 4]
  function resize(cssWidth: number, cssHeight: number) {
    css = [cssWidth, cssHeight]
    const portrait = cssWidth < cssHeight,
      dots = Math.min(3, globalThis.devicePixelRatio || 1),
      // At its best a drawn pixel covers a whole number of the screen's, so they
      // all come out the same size. Coarse screens settle for halves.
      ideal = (cssHeight * dots) / (portrait ? 1000 : 780),
      snug = dots < 1.5 ? Math.ceil(ideal * 2) / 2 : round(ideal),
      unit = max(1, snug) / dots / SHARP[level]
    width = max(120, round(cssWidth / unit))
    tall = max(120, round(cssHeight / unit))
    gl.setSize(width, tall, false)
    scene.setSize(width, tall)
    // Ripples break it up, so it can be a good deal coarser than the city.
    reflection.setSize(round(width * 0.6), round(tall * 0.44))
    // The glow is soft, so it stays small however sharp the rest is.
    const soft = portrait ? 220 : 190
    glowA.setSize(round((soft * width) / tall), soft)
    glowB.setSize(round((soft * width) / tall), soft)
    uniforms.uSize.value.set(width, tall)
    uniforms.uDot.value = max(1, tall / (portrait ? 700 : 540))
  }
  const right = new Vector3(),
    up = new Vector3(),
    front = new Vector3(),
    look = new Vector3()
  let tilt = 0
  function aim(cam: PerspectiveCamera, flip: boolean, sx: number, sy: number) {
    if (tilt) cam.rotateZ(flip ? -tilt : tilt)
    // Under the lake nobody can see far, and the city is a long way down.
    cam.far = cam.position.x > 16000 ? 320 : 12000
    cam.updateProjectionMatrix()
    // An off-centre frustum leaves room for type without moving the shot.
    cam.projectionMatrix.elements[8] = sx
    cam.projectionMatrix.elements[9] = flip ? -sy : sy
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
    cam.matrixWorld.extractBasis(right, up, front)
    const t = Math.tan((cam.fov * PI) / 360)
    uniforms.uRight.value.copy(right)
    uniforms.uUp.value.copy(up)
    uniforms.uFront.value.copy(front).negate()
    uniforms.uLens.value.set(t * cam.aspect, t)
    uniforms.uShift.value.set(sx, flip ? -sy : sy)
    uniforms.uEye.value.copy(cam.position)
  }
  // How to frame a board on an upright screen: between the bar along the top and
  // the button at the bottom, with a little of its frame showing on every side.
  function upright(id: string) {
    const b = boards.find((b) => b.id === id)!,
      [W, H] = css,
      over = 72,
      under = H < 640 ? 88 : 114,
      high = min((H - over - under) * 0.95, (W * 0.87) / TALL),
      whole = ((b.tall.wide / TALL) * H) / high
    return {
      board: b,
      fov: (2 * Math.atan(whole / 2 / b.tall.back) * 180) / PI,
      rise: (under - over) / H,
    }
  }
  const woke = { jump: -99, bozho: -99 }
  // What the microphone would pick up, for the sound of the ride.
  const ear = {
    leg: "",
    inside: 0,
    reading: 0,
    night: 0,
    roar: 0,
    play: -9,
    x: 0,
    y: 0,
    z: 0,
  }
  const mark = new Vector3()
  // Asks the graphics card whether any water made it onto the screen.
  const asking = raw.createQuery()!
  let watery = true,
    asked = false,
    dry = 0
  const last = new Vector3(1e6, 0, 0)
  function wetness() {
    if (!asked || !raw.getQueryParameter(asking, raw.QUERY_RESULT_AVAILABLE))
      return
    asked = false
    dry = raw.getQueryParameter(asking, raw.QUERY_RESULT) ? 0 : dry + 1
    watery = dry < 3
  }
  let wound = false
  const xray = { layer: 0, split: 0.5 },
    sprited = new Set<unknown>()
  solid.traverse((m) => {
    if ((m as Mesh).material === spriteInk || (m as Mesh).material === shadeInk)
      sprited.add(m)
  })
  // The sky as it really is, when a scene asks for it.
  const real = { sun: null as null | [number, number], dark: 0 }
  const heavens = keep(new BufferGeometry()),
    figures = keep(new BufferGeometry()),
    starVertex = `attribute float aBig; varying float vBig; uniform vec3 uEye; uniform float uDot,uNight,uOver; void main(){ vBig=aBig; gl_Position=projectionMatrix*viewMatrix*vec4(uEye+position*8000.,1.); gl_PointSize=max(1.,floor(aBig*uDot+.5)); if(position.y<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    dots = add(
      sparks,
      new Points(
        heavens,
        material(
          starVertex,
          `precision highp float; varying float vBig; uniform float uTime; void main(){ gl_FragColor=vec4(vec3(1.,.97,.92)*(.75+.25*sin(uTime*2.+gl_FragCoord.x*7.)),0.); }`,
        ),
      ),
    ),
    joined = add(
      sparks,
      new LineSegments(
        figures,
        material(
          starVertex,
          `precision highp float; void main(){ gl_FragColor=vec4(.42,.45,.78,0.); }`,
        ),
      ),
    )
  dots.visible = joined.visible = false
  // Real stars as directions with a size, and pairs of them to join up.
  function stars(list: number[][] | null, joins: number[][] = []) {
    dots.visible = !!list?.length
    joined.visible = !!list && joins.length > 0
    if (!list) return
    const load = (g: BufferGeometry, rows: number[][]) => {
      g.setAttribute(
        "position",
        new BufferAttribute(
          new Float32Array(rows.flatMap((r) => r.slice(0, 3))),
          3,
        ),
      )
      g.setAttribute(
        "aBig",
        new BufferAttribute(new Float32Array(rows.map((r) => r[3])), 1),
      )
    }
    load(heavens, list)
    load(
      figures,
      joins.flat().map((i) => list[i]),
    )
  }
  // The sun over anyone walking around stays where State Street has it.
  const noon = sample("work", 0.3)
  const sunward = new Vector3()
  // Points the sun's camera at whatever is in front of ours.
  function cast_(
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    dark: number,
    indoors: boolean,
  ) {
    const gain = uniforms.uGain.value as Vector3,
      day = clamp((gain.y - 1.05) / 0.5),
      style = uniforms.uStyle.value as number,
      // Some worlds have no sun to speak of.
      sunless = style > 2.5 && style < 3.5 ? 1 : 0,
      k =
        indoors || sunless
          ? 0
          : (0.62 + 0.34 * day) *
            (1 - dark * 0.55) *
            (1 - clamp(uniforms.uOver.value) * 0.7) *
            (1 - clamp((uniforms.uMist.value - 1.6) / 3) * 0.7)
    const c = uniforms.uShadeC.value as Vector4
    if (k < 0.02) {
      c.z = 0
      return
    }
    const up = max(0, y - max(0, world.height(x, z))),
      want = min(620, max(96, 84 + up * 2.9)),
      cx = x + dx * want * 0.62,
      cz = z + dz * want * 0.62,
      az = noon[6] + 1.1,
      // Low in the evening, high in the day.
      el = 0.5 + 0.28 * day,
      side = level > 1 ? 1536 : 2048
    sunward.set(
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      -Math.cos(az) * Math.cos(el),
    )
    const old = uniforms.uShadeL.value as Vector3,
      // Going fast, the shadows are drawn less often: each time is a small
      // hitch, and there is margin round the edge.
      gone = hypot(x - sunFrom.x, z - sunFrom.y),
      quick = gone > 0.25 && gone < 25 ? 0.3 : 0.16,
      moved = hypot(cx - sunAt.x, cz - sunAt.z) > sunAt.r * quick,
      grown = want > sunAt.r * 1.18 || want < sunAt.r * 0.72,
      turned = old.distanceTo(sunward) > 0.02
    sunFrom.set(x, z)
    if (moved || grown || turned || sunAt.size !== side) {
      if (sunAt.size !== side) sunView.setSize(side, side)
      const texel = (want * 2) / side
      Object.assign(sunAt, { x: cx, z: cz, r: want, size: side })
      old.copy(sunward)
      sunCam.matrixWorldAutoUpdate = true
      sunCam.left = sunCam.bottom = -want
      sunCam.right = sunCam.top = want
      look.set(cx, max(0, world.height(cx, cz)), cz)
      sunCam.position.copy(look).addScaledVector(sunward, 1200)
      sunCam.lookAt(look)
      sunCam.updateProjectionMatrix()
      sunCam.updateMatrixWorld()
      // Steps of a whole dot, so edges don't crawl between one and the next.
      const m = sunCam.matrixWorldInverse.elements
      m[12] = round(m[12] / texel) * texel
      m[13] = round(m[13] / texel) * texel
      sunCam.matrixAutoUpdate = sunCam.matrixWorldAutoUpdate = false
      const px = uniforms.uPx.value,
        eye = uniforms.uEye.value as Vector3
      last_.copy(eye)
      uniforms.uPx.value = texel / 260
      eye.set(cx, look.y + 40, cz)
      gl.setRenderTarget(sunView)
      gl.clear()
      gl.render(sunny, sunCam)
      uniforms.uPx.value = px
      eye.copy(last_)
      sunCam.matrixAutoUpdate = true
      ;(uniforms.uShadeM.value as Matrix4).multiplyMatrices(
        sunCam.projectionMatrix,
        sunCam.matrixWorldInverse,
      )
      c.x = cx
      c.y = cz
      c.w = 1.5 / side
      uniforms.uShadeR.value = want
    }
    c.z = k
    const tint = uniforms.uShadeT.value as Vector3
    // Blue in the day, violet at sundown.
    tint.set(0.42 + 0.02 * day, 0.4 + 0.1 * day, 0.62 + 0.1 * day)
  }
  const last_ = new Vector3(),
    sunFrom = new Vector2()
  function draw({ leg, p, time, view, night, px, py, match, free }: Shot) {
    blend(time)
    const at = free
        ? [...free.eye, ...free.look, noon[6], noon[7], 0, free.fov]
        : sample(leg, leg === "home" || leg === "work" ? min(1, p) : clamp(p)),
      sun = at[6]
    let [x, y, z, ax, ay, az] = at,
      dark = at[8] * mood.dark,
      low = at[7],
      fov = at[9]
    const portrait = width < tall
    // The Hail Mary, and the flyover just before the snap.
    const play = leg === "work" ? played(p) : -1
    game.q = clamp(play)
    const roar = clamp((play - CATCH) * 14)
    // Tapping the crowd gets it jumping, and one tap wakes the lake.
    const hopping = leg === "work" && time - woke.jump < 6,
      swim = (time - woke.bozho) / 11
    uniforms.uCheer.value = hopping ? 1 : roar
    // Early on there was nothing to drive and nowhere to cheer.
    const then = uniforms.uYear.value.x
    if (then || wound) {
      wound = !!then
      corners_.visible = !then || then > 1928
      fleet.visible = lampsOn.visible =
        !theme.life.parked && (!then || then > 1908)
      fanfare.visible = !theme.life.empty && (!then || then > 1920)
    }
    serpent.visible = leg === "skills" && swim > 0 && swim < 1
    if (serpent.visible) {
      const up = min(1, swim * 6, (1 - swim) * 6)
      serpent.position.set(
        -2694 - swim * 34,
        -13 + 13.4 * up * up * (3 - 2 * up) + sin(time * 2.4) * 0.5,
        -492 - swim * 6,
      )
      serpent.rotation.set(
        sin(time * 1.7) * 0.03,
        -0.15,
        sin(time * 2.1) * 0.05,
      )
      serpent.updateMatrixWorld()
    }
    if (leviathan.visible) {
      // Grown up, and always just offshore of wherever this is.
      const [sx, sz, turn, big] =
          leg === "skills"
            ? p < 0.5
              ? [-1470, -480, 0.35, 5]
              : [-2800, -650, 0.5, 4]
            : leg === "contact"
              ? [-420, -1010, -0.2, 5]
              : [372, 952, 0.5, 5.4],
        swell = sin(time * 0.45)
      leviathan.scale.setScalar(big)
      leviathan.position.set(
        sx - sin(time * 0.06) * 30,
        -4 + swell * 3,
        sz + cos(time * 0.05) * 14,
      )
      leviathan.rotation.set(0, turn, swell * 0.03)
      leviathan.updateMatrixWorld()
    }
    if (beams.visible)
      fleetAbove.forEach((ship, i) => {
        const { at, wide } = saucers[i]
        ship.scale.set(wide, wide, wide)
        ship.position.set(at[0], at[1] + sin(time * 0.8 + i) * 1.4, at[2])
        ship.rotation.set(
          sin(time * 0.5 + i) * 0.05,
          time * (i % 2 ? 0.5 : -0.5),
          cos(time * 0.45 + i) * 0.05,
        )
        ship.updateMatrixWorld()
      })
    // The board flashes for a moment, then holds.
    const final = roar > 0 && (roar === 1 || sin(time * 16) > 0)
    // It goes dark behind the honors, so nothing peeks out around them.
    const off = (!free && leg !== "work") || (reading(leg, p)?.k ?? 0) > 0.14
    for (const { won, face } of scores) face.visible = !off && won === final
    stands.wide.visible = !portrait
    stands.tall.visible = portrait
    // They cross over the rim just as the bowl opens up.
    const gone = leg === "work" ? (p - rim) / (kickoff - rim) : -9
    flight.visible = gone > -0.6 && gone < 2.4
    if (flight.visible) {
      const [sx, sy, sz] = world.stadium
      flight.position.set(
        sx + 14 - gone * 16,
        sy + 80 + max(0, gone) * 30 + sin(time * 1.7) * 0.8,
        sz - 40 + gone * 130 + max(0, gone) ** 2 * 330,
      )
      flight.rotation.set(-0.03, 0, sin(time * 1.3) * 0.03)
      flight.updateMatrixWorld()
    }
    if (portrait && !free?.away) fov = min(68, fov * 1.55)
    // The flight opens on the exact framing of the painted skyline, wherever the
    // page has put it, so one can fade into the other without a jump.
    uniforms.uDisc.value = theme.disc
    if (leg === "home" && match) {
      const k = 1 - clamp((p - 0.1) / 0.36),
        e = k * k * (3 - 2 * k),
        [left, top, w, h] = match,
        scale = (FIT.tall * h) / FIT.angle,
        pitch = FIT.base + (top + FIT.y * h - 0.5) / scale,
        yaw =
          Math.atan2(-x, z) -
          (((left + FIT.x * w - 0.5) * (width / tall)) / scale) * (PI / 180),
        rise = 0.5 + pitch * scale - (top + FIT.sun * h),
        reach = hypot(x, z)
      ax += (x + sin(yaw) * reach - ax) * e
      az += (z - cos(yaw) * reach - az) * e
      ay += (y + Math.tan((pitch * PI) / 180) * reach - ay) * e
      fov += (1 / scale - fov) * e
      low += (rise - mood.rise - low) * e
      // Scenes with a small sun, or none, keep it that way.
      if (theme.disc >= 1)
        uniforms.uDisc.value += max(0, (FIT.disc * h) / 0.075 - theme.disc) * e
    }
    dark = free?.night ?? (real.sun ? real.dark : max(dark, night * 0.78))
    // In front of a board it holds its breath and looks dead center.
    const facing = reading(leg, p),
      read = facing?.k ?? 0,
      breath = 1 - read
    // On an upright screen it walks around to stand square in front.
    const square = portrait && facing ? upright(facing.id) : null
    if (square) {
      const { at, face, tall: panel } = square.board
      x += (at[0] + face[0] * panel.back - x) * read
      z += (at[2] + face[1] * panel.back - z) * read
      y += (panel.y - y) * read
      ax += (at[0] - ax) * read
      az += (at[2] - az) * read
      ay += (panel.y - ay) * read
      fov += (square.fov - fov) * read
    }
    // Rooms need the camera to see things right in front of it.
    {
      const f = uniforms.uFront.value as Vector3
      uniforms.uTorch.value.set(f.x, f.y, f.z, free?.torch ?? 0)
    }
    if (free?.on && !free.room) uniforms.uFollow.value.set(...free.on, 1)
    else uniforms.uFollow.value.w = 0
    const depth = free
      ? Number(free.room)
      : leg === "skills"
        ? max(
            clamp((p - home[0]) * 260 + 1) * clamp((home[1] - p) * 260 + 1),
            clamp((p - doors) * 260 + 1),
          )
        : leg === "work"
          ? clamp((p - within[0]) * 200 + 1) * clamp((within[1] - p) * 200 + 1)
          : 0
    lens.near = mirror.near =
      0.22 + (1 - depth) * (0.28 + clamp((y - 24) / 60) * (free ? 0.8 : 3.5))
    finishUniforms.uNear.value = lens.near
    const dx = ax - x,
      dz = az - z,
      len = hypot(dx, dz) || 1,
      // Down among the buildings the pointer only turns the head. It leans the
      // whole camera over once there is nothing around to lean into.
      sway = 0.3 - depth * 0.2 + clamp((y - 34) / 90) * 17
    // The camera breathes a little, by the same amount however far it looks.
    x += (-dz / len) * px * sway + sin(time * 0.3) * 0.08 * breath
    z += (dx / len) * px * sway
    const turned = len * (1 - clamp((y - 34) / 90)) * (0.055 - depth * 0.02)
    ax += (-dz / len) * px * turned
    az += (dx / len) * px * turned
    ay -= py * turned * 0.55
    y = max(
      free ? 1 : leg === "skills" ? 5.5 : leg === "contact" ? 3 : 10,
      y - py * sway * 0.4 + sin(time * 0.42) * 0.07 * breath,
    )
    const rad = (fov * PI) / 180
    {
      const k = clamp((uniforms.uGain.value.y - 1) / 0.7),
        noon = k * k * (3 - 2 * k) * (1 - clamp(dark))
      dimmed =
        clamp(max(dark * 1.2, (uniforms.uLamp.value - 0.45) * 1.5)) *
        (1 - noon) *
        (then && then < 1912 ? 0 : 1)
      inTown = depth < 0.5 && uniforms.uStyle.value !== 9
    }
    lights(x, y, z, clamp(time - litAt, 0, 0.1))
    litAt = time
    uniforms.uTime.value = time
    uniforms.uNight.value = clamp(dark)
    uniforms.uZoom.value = 0.66 / rad
    uniforms.uWild.value = free ? 1 : 0
    {
      const v = finishUniforms.uDash.value,
        step = clamp(time - dashed, 0, 0.1),
        hot = (free?.boost ?? 0) * calm
      if (hot > 0.3 && v.y <= 0.3 && v.z > 0.8) v.z = 0
      else v.z = min(9, v.z + step)
      v.x += ((free?.rush ?? 0) * calm - v.x) * (1 - Math.exp(-step * 5))
      v.y += (hot - v.y) * (1 - Math.exp(-step * 9))
      dashed = time
    }
    uniforms.uSun.value.set((sun * PI) / 180, (low + mood.rise) * 540, 0)
    if (real.sun)
      uniforms.uSun.value.set(
        real.sun[0],
        real.sun[1] * uniforms.uZoom.value * 818,
        0,
      )
    uniforms.uPx.value = (2 * Math.tan(rad / 2)) / tall
    const starry =
      leg === "skills"
        ? clamp((p - dusk) * (takes.skills.screens / 3.2)) *
          (theme.over ? 0 : 1)
        : 0
    // The northern lights wait for a dark sky.
    {
      // Heaps of cloud, though not over the painted opening, which has its own.
      const want =
        (puffs[theme.id] ?? 0) * (leg === "home" ? clamp((p - 0.3) / 0.4) : 1)
      uniforms.uPuff.value += (want - uniforms.uPuff.value) * 0.06
    }
    uniforms.uAurora.value = max(
      starry * (["dusk", "winter", "holidays"].includes(theme.id) ? 1 : 0),
      mood.aurora * 2,
    )
    // Shells go up over the stadium, or out over whichever lake is in view.
    const festival = theme.id === "fireworks",
      away = play < 0.4
    uniforms.uShow.value = away
      ? festival
        ? 1
        : 0
      : max(roar, festival ? 1 : 0)
    if (away && festival) {
      const k = 330 / (hypot(ax - x, az - z) || 1)
      uniforms.uBurst.value.set(
        x + (ax - x) * k * 1.5,
        y - 150 + Math.tan((fov * PI) / 360) * 495 * 0.42,
        z + (az - z) * k * 1.5 - 60,
        1.25,
      )
    } else if (leg === "work" && !away) {
      // From the field they go up low, behind the south stands.
      const [sx, sy, sz] = world.stadium
      uniforms.uBurst.value.set(sx + 10, sy, sz + 200, 0.62)
    } else uniforms.uBurst.value.set(...world.stadium, 1)
    // Nothing falls indoors.
    const indoors =
      !!free?.room ||
      (leg === "skills" && (p > doors || (p > home[0] && p < home[1]))) ||
      (leg === "work" && p > within[0] && p < within[1])
    walled = indoors
    {
      // Grass, for anybody close enough to the ground to notice.
      const [gx, gy, gz] = free?.on ?? [x, y - 2.2, z]
      turf.around(
        gx,
        free?.on ? gy - 1.6 : gy,
        gz,
        !!free &&
          !free.away &&
          !indoors &&
          x < 6000 &&
          abs(y - max(0, world.height(x, z))) < 16 &&
          uniforms.uSnow.value < 0.5 &&
          grassy.includes(round(uniforms.uStyle.value)) &&
          !uniforms.uYear.value.x,
      )
      brush.around(gx, gz, turf.mesh.visible)
      const calm =
        turf.mesh.visible &&
        uniforms.uSnow.value < 0.2 &&
        uniforms.uOver.value < 0.5
          ? 1
          : 0
      flit(time, gx, gy, gz, dimmed * calm, (1 - dimmed) * calm)
    }
    if (free?.room) {
      flit(time, 0, 0, 0, 0, 0)
    }
    motes.visible = fallen > 0 && fallen !== 2 && !indoors
    drops.visible = fallen === 2 && !indoors
    // The party on Langdon has its own fireworks.
    if (leg === "skills" && !festival) {
      const on = clamp((p - party[0]) * 60) * clamp((party[1] - p) * 60)
      if (on > 0) {
        uniforms.uShow.value = on
        uniforms.uBurst.value.set(-730, 30, -66, 0.3)
      }
    }
    const type = leg === "home" ? clamp((p - 0.1) / 0.4) : 1
    const sx = portrait || free ? 0 : -0.22 * type * (1 - read),
      rest = theme.id === "dusk" && !current.print.tones.length ? 0 : 0.24,
      // On a phone the live opening view sits above the words.
      sy =
        portrait && !free
          ? -0.16 * type * (1 - read) -
            (square?.rise ?? 0) * read -
            rest * (1 - type)
          : 0
    for (const cam of [lens, mirror]) {
      cam.fov = fov
      cam.aspect = width / tall
    }
    const deep = hypot(dx, ay - y, dz) || 1
    live(
      time,
      dx / len,
      dz / len,
      x,
      y,
      z,
      dx / deep,
      (ay - y) / deep,
      dz / deep,
    )
    strike(time, x, z)
    mirror.position.set(x, -y, z)
    look.set(ax, -ay, az)
    mirror.lookAt(look)
    tilt = free?.roll ?? 0
    aim(mirror, true, sx, sy)
    uniforms.uMirror.value = 1
    // Away from the lakes there is nothing to reflect.
    // After a jump nobody knows yet, so it is drawn to be safe.
    wetness()
    const leapt = hypot(x - last.x, z - last.z) > 25
    if (leapt) {
      dry = 0
      watery = true
    }
    last.set(x, y, z)
    lines.look(leg, p, width / tall)
    if (watery && !walled) {
      for (const m of walls) m.material = pierced
      // Grain and seams would only shimmer in the water.
      const fine = uniforms.uPx.value
      uniforms.uPx.value = fine * 3
      gl.setRenderTarget(reflection)
      gl.clear()
      gl.render(solid, mirror)
      uniforms.uPx.value = fine
      gl.render(backdrop, flatCam)
      for (const m of walls) m.material = whole
    }

    Object.assign(ear, { leg, inside: depth, night: clamp(dark), x, y, z })
    ear.reading = read
    ear.play = leg === "work" ? play : -9
    ear.roar = max(hopping ? 1 : 0, roar)
    lens.position.set(x, y, z)
    look.set(ax, ay, az)
    lens.lookAt(look)
    aim(lens, false, sx, sy)
    uniforms.uMirror.value = 0
    cast_(x, y, z, dx / len, dz / len, clamp(dark), indoors)
    // Screen height of the horizon, for the water strokes.
    uniforms.uHorizon.value =
      0.5 +
      (-Math.tan(Math.asin(clamp(-uniforms.uFront.value.y, -1, 1)) * -1) /
        Math.tan(rad / 2) -
        sy) /
        2
    gl.setRenderTarget(scene)
    gl.clear()
    gl.render(solid, lens)
    // Right of the split, the same shot again with its insides showing.
    if (xray.layer) {
      const from = round(width * xray.split)
      scene.scissorTest = true
      scene.scissor.set(from, 0, width - from, tall)
      gl.setRenderTarget(scene)
      gl.clear()
      const kept = solid.children.map((m) => m.visible)
      uniforms.uXray.value = xray.layer
      wires.on = xray.layer === 2
      if (xray.layer > 1)
        solid.children.forEach((m) => {
          if (sprited.has(m)) m.visible = false
        })
      gl.render(solid, lens)
      solid.children.forEach((m, i) => (m.visible = kept[i]))
      wires.on = false
      uniforms.uXray.value = 0
      scene.scissorTest = false
      gl.setRenderTarget(scene)
    }
    uniforms.uSplit.value = xray.layer ? xray.split : 2
    gl.render(backdrop, flatCam)
    if (!asked) raw.beginQuery(raw.ANY_SAMPLES_PASSED, asking)
    // From under it there is no top to look at, only light.
    if (x < 16000) gl.render(wet, lens)
    if (!asked) raw.endQuery(raw.ANY_SAMPLES_PASSED)
    asked = true
    gl.render(sparks, lens)
    const soft = 3.2 / (portrait ? 700 : 540)
    blurUniforms.uFrom.value = scene.texture
    blurUniforms.uCut.value = 1
    blurUniforms.uStep.value.set((soft * tall) / width, 0)
    pass(blur, glowB)
    blurUniforms.uFrom.value = glowB.texture
    blurUniforms.uCut.value = 0
    blurUniforms.uStep.value.set(0, soft)
    pass(blur, glowA)
    finishUniforms.uView.value.set(view[0], view[1])
    // Rays only when the sun is up, in front, and there is weather to catch it.
    {
      const high = Math.asin(clamp(low / (uniforms.uZoom.value * 818))),
        rays = finishUniforms.uRays.value
      mark.set(
        Math.sin(sun) * Math.cos(high),
        Math.sin(high),
        -Math.cos(sun) * Math.cos(high),
      )
      const ahead = mark.dot(uniforms.uFront.value)
      mark.multiplyScalar(5000).add(lens.position).project(lens)
      rays.set(
        mark.x / 2 + 0.5,
        mark.y / 2 + 0.5,
        ahead < 0.25 || indoors || uniforms.uStyle.value > 2.5
          ? 0
          : clamp((ahead - 0.25) * 2.4) *
              (1 - clamp(dark) * 0.85) *
              (1 - clamp(uniforms.uOver.value) * 0.6) *
              0.4,
        width / tall,
      )
      // Prints keep their own flat look.
      finishUniforms.uCrease.value = current.print.tones.length ? 0.15 : 0.5
    }
    pass(finish, null)
  }
  along(0.9)
  await breathe()
  // Shaders compile in the background where the browser can.
  scene.setSize(4, 4)
  // That takes every one of them, the finishing passes and shadows included, or
  // the first frame stops to wait for the rest.
  {
    const passes = new Scene(),
      // A program is only reused by shapes that have the same attributes.
      shape = new PlaneGeometry(2, 2),
      bare = new BufferGeometry(),
      ready = new Set<unknown>()
    bare.setAttribute("position", shape.attributes.position)
    for (const s of [solid, wet, sparks, backdrop])
      s.traverse((m) => ready.add((m as Mesh).material))
    trash.forEach((m) => {
      if (m instanceof ShaderMaterial && !ready.has(m))
        passes.add(new Mesh(m.vertexShader.includes("aSpot") ? bare : shape, m))
    })
    await Promise.all(
      [solid, wet, sparks, backdrop, passes].map((s) =>
        gl.compileAsync(s, lens).catch(() => {}),
      ),
    )
    // Browsers that can't do that wait for each one as it is asked for. One at
    // a time leaves room for scrolling in between.
    for (const program of gl.info.programs ?? []) {
      ;(program as unknown as { getUniforms(): unknown }).getUniforms()
      await breathe()
    }
    // The same goes for handing over pictures and the city itself.
    for (const t of trash)
      if (t instanceof Texture) {
        gl.initTexture(t)
        await breathe()
      }
    const parcel = new Scene(),
      box = new Mesh(new BufferGeometry(), blur)
    box.frustumCulled = false
    parcel.add(box)
    for (const name of Object.keys(land.attributes)) {
      const part = new BufferGeometry()
      part.setAttribute("position", shape.attributes.position)
      part.setAttribute(name, land.attributes[name])
      part.setDrawRange(0, 0)
      part.boundingSphere = land.boundingSphere
      box.geometry = part
      gl.setRenderTarget(glowA)
      gl.render(parcel, flatCam)
      await breathe()
    }
    gl.setRenderTarget(null)
    shape.dispose()
  }
  return {
    resize,
    draw,
    // Draws the opening a few times out of sight. The first frame is always the
    // slow one, and a slow device picks its resolution before anyone sees it.
    async warm(shot: Shot) {
      const probe = new Uint8Array(4),
        ctx = gl.getContext()
      along(0.94)
      for (let i = 0; i < 3; i++) {
        draw(shot)
        await new Promise((done) => requestAnimationFrame(done))
      }
      // Starts at the sharpest picture it can draw with time to spare. The ride
      // keeps watch after that.
      for (; ; level++) {
        resize(...css)
        const took: number[] = []
        for (let i = 0; i < 6; i++) {
          const from = performance.now()
          draw(shot)
          ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, probe)
          if (i) took.push(performance.now() - from)
          await new Promise((done) => requestAnimationFrame(done))
        }
        took.sort((a, b) => a - b)
        if (took[2] < 11 || level === 2) break
        // Far too slow to be worth trying every step.
        if (took[2] > 30) level = 1
      }
      resize(...css)
    },
    setTheme,
    around,
    height: world.height,
    // What a shoe or a wheel would be standing on, out of doors.
    foot,
    // The right-hand lane of the nearest street, pointing whichever way is closer
    // to where somebody was already facing.
    street(x: number, z: number, yaw: number) {
      let best = 90,
        spot = null as { x: number; z: number; yaw: number } | null
      for (const e of net.edges)
        for (let i = 0; i + 1 < e.pts.length; i++) {
          const [a, b] = e.pts[i],
            u = e.pts[i + 1][0] - a,
            v = e.pts[i + 1][1] - b,
            l = hypot(u, v)
          if (l < 0.5) continue
          const t = clamp(((x - a) * u + (z - b) * v) / (l * l)),
            d = hypot(a + u * t - x, b + v * t - z)
          if (d >= best) continue
          best = d
          const way =
              e.one ||
              ((u / l) * sin(yaw) + (v / l) * Math.cos(yaw) < 0 ? -1 : 1),
            dx = (u / l) * way,
            dz = (v / l) * way,
            off = e.one ? 0 : e.half * 0.45
          spot = {
            x: a + u * t - dz * off,
            z: b + v * t + dx * off,
            yaw: Math.atan2(dx, dz),
          }
        }
      return spot
    },
    // The camera on the map: where it is, a point ahead, and its height.
    eye(): [number, number, number, number, number] {
      const { x, y, z } = lens.position,
        f = uniforms.uFront.value as Vector3
      return [x, z, x + f.x * 20, z + f.z * 20, y]
    },
    make,
    // A moment of light: a shot, a bang, a chest opening.
    flash(x: number, y: number, z: number, ink: number, far = 9, secs = 0.12) {
      if (bursts.length > 24) bursts.shift()
      bursts.push({ p: [x, y, z], ink, far, t: secs, full: secs })
    },
    figure,
    swarm,
    herd,
    stock,
    panel,
    // Sends everybody home from one rectangle of the map. Null brings them back.
    // Streets get closed for a race.
    traffic(on: boolean) {
      closed = !on
      rollOut()
    },
    // Fewer people and cars wherever `near` says, down by that share. Null lets
    // them come back, each one once nobody is looking. `cut` is for when the
    // picture is about to jump somewhere else anyway.
    thin(
      to: { near: (x: number, z: number) => number; share: number } | null,
      cut = false,
    ) {
      sparse = to
      if (to) thinned = true
      if (cut) snip = 3
    },
    // Where the street lamps are.
    lamps: () => lamps_.posts,
    // What an animal would want to know: where there is grass, and trees.
    grass: turf.grass,
    trees: wood.near,
    // How dark it is, and how much of the ground is under snow.
    mood: () => ({ dark: dimmed, snow: uniforms.uSnow.value }),
    // How many are out of the way, for tests.
    thinner: () => ({
      folk: goneFolk.reduce((n, v) => n + v, 0),
      cars: goneCars.reduce((n, v) => n + v, 0),
    }),
    // Everybody in the road, for traffic to stop for. Nearest first.
    crossing(at: [number, number][] | null) {
      afoot = at?.length ? at : null
    },
    // The crowd, for whoever runs into it.
    folk: {
      // Changes when a new scene brings a new crowd, and old numbers mean nothing.
      crowd: () => crowdNo,
      near(x: number, z: number, r: number, to: number[]) {
        to.length = 0
        for (let i = 0; i < actors.length; i++) {
          const u = known[i * 6] - x,
            v = known[i * 6 + 2] - z
          if (u > r || u < -r || v > r || v < -r || down[i] || goneFolk[i])
            continue
          if (actors[i].kind >= 64 && actors[i].kind < 88) continue
          if (person(actors[i].kind)) to.push(i)
        }
        return to
      },
      at: (i: number) => ({
        x: known[i * 6],
        y: known[i * 6 + 1],
        z: known[i * 6 + 2],
        kind: actors[i].kind,
        seed: actors[i].seed,
        // Stock still, or on the way somewhere.
        busy: actors[i].rate > 0,
      }),
      // Off to one side, and back onto their path in their own time.
      shove(i: number, dx: number, dz: number) {
        aside_[i * 2] = max(-4, min(4, aside_[i * 2] + dx))
        aside_[i * 2 + 1] = max(-4, min(4, aside_[i * 2 + 1] + dz))
      },
      take(i: number) {
        down[i] = 1
        const who = actors[i].who
        if (who) who.held = true
      },
      // Back on their feet, from wherever they ended up.
      give(i: number, x: number, z: number) {
        if (!down[i]) return
        down[i] = 0
        const who = actors[i].who
        if (who) who.held = false
        aside_[i * 2] += x - known[i * 6]
        aside_[i * 2 + 1] += z - known[i * 6 + 2]
        known[i * 6] = x
        known[i * 6 + 2] = z
      },
    },
    // Places along the curb where things get left out, as x and z in turn.
    curbs() {
      const list: number[] = [],
        o = [0, 0, 0, 0]
      for (const e of net.edges)
        for (
          let s = e.short[0] + 6, k = 0;
          s < e.long - e.short[1] - 6;
          s += 34, k++
        ) {
          const n = abs(sin(e.id * 12.9 + k * 78.2) * 43758.5) % 1
          if (n > 0.6) continue
          point(e, s + n * 20, (k % 2 ? 1 : -1) * (e.half + 1.15), o)
          list.push(o[0], o[1])
        }
      return list
    },
    // Everything with wheels near a spot, as boxes.
    wheels(x: number, z: number, r: number) {
      const at = ridePlace.array,
        way = rideTurn.array,
        list: Wheels[] = []
      if (closed) return list
      // None of them in a scene that has sent the traffic home.
      for (let i = 0; fleet.visible && i < RIDES + buses.length; i++) {
        const u = at[i * 3] - x,
          v = at[i * 3 + 2] - z
        if (u > r || u < -r || v > r || v < -r || goneCars[i]) continue
        const big = i >= RIDES || streets.rides[i].bus,
          own = i < RIDES,
          half = own ? streets.rides[i].half : undefined
        list.push({
          i,
          x: at[i * 3],
          y: at[i * 3 + 1],
          z: at[i * 3 + 2],
          yaw: Math.atan2(way[i * 2], way[i * 2 + 1]),
          long: half ?? (big ? 9.3 : 2.8),
          wide: big ? 1.5 : 1.25,
          vx: own ? streets.speed[i * 2] : 0,
          vz: own ? streets.speed[i * 2 + 1] : 0,
          bus: big,
        })
      }
      // And whoever is after them.
      streets.beat.law.cops.forEach((c, k) => {
        if (abs(c.x - x) > r || abs(c.z - z) > r) return
        list.push({
          i: -1 - k,
          x: c.x,
          y: c.y,
          z: c.z,
          yaw: c.yaw,
          long: c.long,
          wide: c.wide,
          vx: sin(c.yaw) * c.v,
          vz: Math.cos(c.yaw) * c.v,
          bus: false,
        })
      })
      return list
    },
    // Sends one of them skidding.
    knock(i: number, vx: number, vz: number, spin: number) {
      const c = i < 0 ? streets.beat.law.cops[-1 - i] : null
      if (c) {
        // It gives a little, and is back on them in a moment.
        c.v = max(0, c.v + sin(c.yaw) * vx + Math.cos(c.yaw) * vz)
        c.slip += sin(c.yaw) * vz - Math.cos(c.yaw) * vx
        return
      }
      if (i < RIDES) streets.knock(i, vx, vz, spin)
    },
    // The police, and what they think of the visitor.
    law: streets.beat,
    // Everything that goes on by itself, and where.
    events: events.scenes,
    // Whether a spot is under something with wheels.
    struck(x: number, z: number, room = 0.4) {
      const at = ridePlace.array,
        way = rideTurn.array
      if (closed || !fleet.visible) return false
      for (let i = 0; i < RIDES + buses.length; i++) {
        const u = x - at[i * 3],
          v = z - at[i * 3 + 2]
        if (abs(u) > 12 || abs(v) > 12 || goneCars[i]) continue
        const dx = way[i * 2],
          dz = way[i * 2 + 1],
          long =
            i < RIDES
              ? (streets.rides[i].half ?? (streets.rides[i].bus ? 9.4 : 2.8))
              : 9.4
        if (
          abs(u * dx + v * dz) < long + room &&
          abs(u * dz - v * dx) < 1.4 + room
        )
          return true
      }
      return false
    },
    // Clears people out of a box, and cuts the grass in another.
    empty(
      box: [number, number, number, number] | null,
      mown?: [number, number, number, number],
    ) {
      uniforms.uEmpty.value.set(...(box ?? [0, 0, 0, 0]))
      uniforms.uMown.value.set(...(mown ?? [0, 0, 0, 0]))
    },
    // What the right side of the screen shows, and where it starts.
    xray(layer: number, split: number) {
      xray.layer = layer
      xray.split = split
    },
    // Buildings, off the map and into something.
    gulps,
    // Winds the town back. Nought puts it back to today.
    year(when: number, sheet?: HTMLCanvasElement) {
      if (sheet) {
        const t = keep(new Texture(sheet))
        t.flipY = false
        t.minFilter = t.magFilter = NearestFilter
        t.generateMipmaps = false
        t.colorSpace = ""
        t.needsUpdate = true
        uniforms.uYears.value = t
      }
      uniforms.uYear.value.x = when
      if (!when || abs(when - shaded) >= 1) {
        shaded = when
        sunAt.x = 1e9
      }
    },
    stars,
    // Puts the sun and the moon where they really are.
    sky(at: { sun: [number, number]; moon: number[]; dark: number } | null) {
      real.sun = at?.sun ?? null
      real.dark = at?.dark ?? 0
      if (at) uniforms.uMoon.value.set(at.moon[0], at.moon[1], at.moon[2], 1)
      else uniforms.uMoon.value.w = 0
    },
    // Whoever else is in town, newest list wins.
    guests(list: Guest[]) {
      guests = list.slice(0, GUESTS)
      company.mesh.geometry.instanceCount = guests.length
      company.shade.geometry.instanceCount = guests.length
    },
    // The buses that are really running right now.
    // Beats a minute, or nothing to stand still.
    groove(bpm: number) {
      const g = uniforms.uGroove.value
      g.x += ((bpm ? 1 : 0) - g.x) * 0.06
      if (bpm) g.y = (bpm > 130 ? bpm / 2 : bpm) / 60
    },
    buses(list: typeof buses) {
      buses = list.slice(0, REAL)
      rollOut()
    },
    // Where a spot in the city falls on the screen, 0 to 1, and how far off.
    spot(x: number, y: number, z: number, flat = false) {
      mark
        .set(x, flat ? y : floorAt(x, z) + y * LIFT, z)
        .applyMatrix4(lens.matrixWorldInverse)
      const far = -mark.z
      mark.applyMatrix4(lens.projectionMatrix)
      // The picture can be turned over. See twists.ts.
      const turned = document.documentElement.dataset.twists ?? "",
        u = turned.includes("mirror") ? -mark.x : mark.x,
        v = turned.includes("flip") ? -mark.y : mark.y
      return [(u + 1) / 2, (1 - v) / 2, far]
    },
    // Which board the camera is reading, and how squarely, 0 to 1.
    reading,
    // The corners of a board on screen, as shares of it: top left, top right,
    // bottom right, bottom left. Upright on a phone. Null when it is behind.
    pin(id: string) {
      const {
        at,
        face,
        wide,
        leg,
        lens: glass,
        tall: panel,
      } = boards.find((b) => b.id === id)!
      const tallScreen = width < tall,
        // Sized for where the camera really stops.
        [from, until] = takes[leg].stays[id],
        [px, , pz] = sample(leg, (from + until) / 2),
        far = hypot(at[0] - px, at[2] - pz),
        high = 2 * far * Math.tan((glass * PI) / 360),
        across = (high * width) / tall
      let w = min(wide, across * 0.94),
        h = w / ASPECT
      if (tallScreen) {
        w = panel.wide
        h = w / TALL
      }
      const points: number[] = []
      for (const [u, v] of [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        mark
          .set(
            at[0] + (face[1] * u * w) / 2,
            (tallScreen ? panel.y : at[1]) + (v * h) / 2,
            at[2] - (face[0] * u * w) / 2,
          )
          .applyMatrix4(lens.matrixWorldInverse)
        if (mark.z > -0.3) return null
        mark.applyMatrix4(lens.projectionMatrix)
        points.push((mark.x + 1) / 2, (1 - mark.y) / 2)
      }
      return { points, tall: tallScreen }
    },
    // Whether cars use this ground, kerb to kerb.
    paved,
    // Clears a way through the trees, and grows them back when told nothing.
    fell(gone?: (x: number, y: number, z: number, size: number) => boolean) {
      wood.fell(gone)
      for (const { list, spot } of planted) {
        for (let i = 0; i < list.length; i += 5)
          if (list[i + 4] < 7.5)
            spot.array[(i / 5) * 4 + 3] = gone?.(
              list[i],
              list[i + 1],
              list[i + 2],
              list[i + 3],
            )
              ? 0
              : list[i + 3]
        spot.needsUpdate = true
      }
    },
    hear(): Ear {
      const { x, y, z } = ear,
        m = lens.matrixWorld.elements,
        flat = hypot(m[0], m[2]) || 1
      let shore = 400
      for (const r of [0, 12, 28, 55, 90])
        for (let i = 0; i < 8 && shore > r; i++)
          if (
            world.height(x + cos(i * 0.785) * r, z + sin(i * 0.785) * r) < 0.3
          )
            shore = r
      const rides: Ear["rides"] = [],
        at = ridePlace.array
      for (let i = 0; i < RIDES; i++) {
        const u = at[i * 3],
          v = at[i * 3 + 2]
        if (abs(u - x) < 80 && abs(v - z) < 80)
          rides.push({ id: i, x: u, z: v, bus: !!streets.rides[i].bus })
      }
      return {
        leg: ear.leg,
        pos: [x, y, z],
        right: [m[0] / flat, m[2] / flat],
        inside: ear.inside,
        high: y - max(0, world.height(x, z)),
        night: ear.night,
        snow: uniforms.uSnow.value,
        rain: fallen === 2,
        flash: uniforms.uFlash.value,
        roar: ear.roar,
        play: ear.play,
        show: uniforms.uShow.value,
        jets: flight.visible,
        shore,
        reading: ear.reading,
        rides,
      }
    },
    wake(what: string) {
      if (what in woke) woke[what as keyof typeof woke] = uniforms.uTime.value
    },
    // One step softer, or one step back.
    ease(stuck: boolean) {
      if (level >= (stuck ? 4 : 3)) return false
      level++
      return true
    },
    sharpen() {
      if (!level) return false
      level--
      return true
    },
    dispose() {
      cubes.forEach((c) => c.dispose())
      trash.reverse().forEach((t) => t.dispose())
      raw.deleteQuery(asking)
      gl.dispose()
    },
    stats: {
      drawn,
      triangles: faces,
      sprites: world.sprites.length / 5,
      crowd: world.crowd.length / 4,
      lift: LIFT,
    },
  }
}
