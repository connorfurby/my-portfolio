// Paints the campus in the style of the opening skyline. The scene is drawn at
// the same pixel scale, roof edges get a one-pixel highlight, haze separates it
// into flat layers, and every colour snaps to the skyline's own palette.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  ColorManagement,
  Data3DTexture,
  DepthTexture,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  RepeatWrapping,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three"
import { buildCampus, LIFT, MAP } from "./campus"

const { sin, cos, min, max, PI, round, floor, abs, hypot } = Math
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v))

// Clustered from public/madison.png, plus a few Wisconsin colours.
const palette =
  "0b0b20,11102a,151332,18163c,231a37,201a41,231d4b,302242,2a2153,362450,35285b,412c4c,442c5a,412f68,523456,533569,603c5b,6b3b68,72455f,623d79,74477a,874a66,7f5767,854f86,935d6b,924f7b,a3676e,aa5283,9c5e86,b26780,b57272,b96a90,c97183,cc9175,db7d80,a189ba,e97b8a,f58c79,cfb0a1,ffb284,b8a2f8,ffc49d,ffdaab,fee9bd,fff6c6,16213f,1b2f52,22406a,2f5a78,14302f,1d3a40,2a5046,3f8a5e,5fae72,7fc0a8,8c2f44,b8283a,e0384a,ff6d62,b84a41,e87a45,ffc531,f9772f,d7cfe6,5a62a8,8a93cc,ffffff".split(
    ",",
  )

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
const legs: Record<string, Key[]> = {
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
  work: [
    {
      at: 0,
      pos: [330, 176, 20],
      aim: [-200, 78, -16],
      sun: 276,
      low: 0.2,
      night: 0.1,
      fov: 34,
    },
    {
      at: 0.3,
      pos: [60, 176, 46],
      aim: [-640, 104, -18],
      sun: 273,
      low: 0.18,
      night: 0.1,
      fov: 34,
    },
    {
      at: 0.62,
      pos: [-240, 88, -6],
      aim: [-1200, 30, -26],
      sun: 271,
      low: 0.18,
      night: 0.14,
      fov: 31,
    },
    {
      at: 1,
      pos: [-610, 47, -14],
      aim: [-1560, 50, -50],
      sun: 270,
      low: 0.17,
      night: 0.18,
      fov: 25,
    },
  ],
  experience: [
    {
      at: 0,
      pos: [-980, 96, -30],
      aim: [-1640, 40, -70],
      sun: 266,
      low: 0.12,
      night: 0.22,
      fov: 30,
    },
    {
      at: 0.55,
      pos: [-1210, 58, -88],
      aim: [-1640, 56, -70],
      sun: 266,
      low: 0.1,
      night: 0.28,
      fov: 28,
    },
    {
      at: 1,
      pos: [-1482, 47, -71],
      aim: [-1640, 55, -70],
      sun: 266,
      low: 0.08,
      night: 0.34,
      fov: 34,
    },
  ],
  skills: [
    {
      at: 0,
      pos: [-1610, 132, 70],
      aim: [-1960, 66, -150],
      sun: 312,
      low: -0.1,
      night: 0.6,
      fov: 34,
    },
    {
      at: 0.5,
      pos: [-1790, 100, -200],
      aim: [-1996, 60, -166],
      sun: 268,
      low: -0.2,
      night: 0.78,
      fov: 31,
    },
    {
      at: 1,
      pos: [-1914, 74, -246],
      aim: [-1995, 66, -164],
      sun: 250,
      low: -0.3,
      night: 0.86,
      fov: 33,
    },
  ],
  projects: [
    {
      at: 0,
      pos: [-2090, 230, 40],
      aim: [-2300, 20, 500],
      sun: 200,
      low: -0.3,
      night: 0.9,
      fov: 38,
    },
    {
      at: 0.5,
      pos: [-2232, 160, 236],
      aim: [-2318, 14, 530],
      sun: 200,
      low: -0.3,
      night: 1,
      fov: 40,
    },
    {
      at: 1,
      pos: [-2321, 146, 366],
      aim: [-2322, 10, 556],
      sun: 200,
      low: -0.3,
      night: 1,
      fov: 46,
    },
  ],
  about: [
    {
      at: 0,
      pos: [-900, 90, -560],
      aim: [-1290, 16, -230],
      sun: 262,
      low: 0.2,
      night: 0.16,
      fov: 30,
    },
    {
      at: 0.5,
      pos: [-1112, 40, -336],
      aim: [-1272, 14, -216],
      sun: 266,
      low: 0.18,
      night: 0.1,
      fov: 30,
    },
    {
      at: 1,
      pos: [-1156, 25, -302],
      aim: [-1306, 17, -226],
      sun: 272,
      low: 0.16,
      night: 0.06,
      fov: 38,
    },
  ],
  tools: [
    {
      at: 0,
      pos: [-1380, 116, -440],
      aim: [-1660, 60, -116],
      sun: 222,
      low: 0.12,
      night: 0.4,
      fov: 32,
    },
    {
      at: 0.5,
      pos: [-1590, 100, -330],
      aim: [-1662, 64, -116],
      sun: 206,
      low: 0.1,
      night: 0.5,
      fov: 30,
    },
    {
      at: 1,
      pos: [-1668, 82, -232],
      aim: [-1664, 69, -116],
      sun: 194,
      low: 0.06,
      night: 0.56,
      fov: 30,
    },
  ],
  contact: [
    {
      at: 0,
      pos: [-1420, 70, -560],
      aim: [-300, 40, -60],
      sun: 128,
      low: 0.18,
      night: 0.3,
      fov: 34,
    },
    {
      at: 0.5,
      pos: [-1330, 60, -1100],
      aim: [-60, 60, -20],
      sun: 136,
      low: 0.18,
      night: 0.12,
      fov: 30,
    },
    {
      at: 1,
      pos: [-1250, 78, -1700],
      aim: [0, 80, 0],
      sun: 143,
      low: 0.2,
      night: 0.02,
      fov: 22,
    },
  ],
}
export type LegName = keyof typeof legs
const flat = (k: Key) => [...k.pos, ...k.aim, k.sun, k.low, k.night, k.fov]
const tables = Object.fromEntries(
  Object.entries(legs).map(([name, route]) => {
    const rows = route.map(flat)
    const slope = rows.map((row, i) =>
      row.map((_, j) =>
        !i || i === rows.length - 1
          ? 0
          : ((rows[i + 1][j] - rows[i - 1][j]) /
              (route[i + 1].at - route[i - 1].at)) *
            0.95,
      ),
    )
    return [name, { route, rows, slope }]
  }),
)
export function sample(name: string, p: number) {
  const { route, rows, slope } = tables[name]
  let i = 0
  while (i < route.length - 2 && p > route[i + 1].at) i++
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
const TILE_W = 64,
  TILE_H = 80
function paintSprites() {
  const { canvas, c, box, rand } = painter(TILE_W * 8, TILE_H * 3, 77)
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
  crowns.forEach((tones, n) =>
    tile(3 + n, (x, y) => {
      box(x - 2, y - 32, 4, 32, "#11102a")
      box(x - 11, y - 37, 10, 2, "#11102a")
      box(x + 1, y - 34, 11, 2, "#11102a")
      for (let i = 0; i < 560; i++) {
        const a = rand() * PI * 2,
          r = Math.sqrt(rand()),
          dx = cos(a) * r * 27,
          dy = sin(a) * r * 24
        const lit = (dx * 0.5 - dy) / 52 + 0.36 + (rand() - 0.5) * 0.42
        box(
          x + dx - 1,
          y - 50 + dy,
          1 + rand() * 5,
          1 + rand() * 2,
          tones[clamp(floor(lit * 4), 0, 3)],
        )
      }
    }),
  )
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
  void c
  return pixels(canvas)
}
function paletteCube() {
  const N = 32,
    data = new Uint8Array(N * N * N * 4),
    list = palette.map(rgb)
  for (let b = 0, i = 0; b < N; b++)
    for (let g = 0; g < N; g++)
      for (let r = 0; r < N; r++, i += 4) {
        const R = (r * 255) / 31,
          G = (g * 255) / 31,
          B = (b * 255) / 31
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

const common = /* glsl */ `
precision highp float;
uniform vec3 uEye,uSun; uniform float uNight,uTime,uZoom,uDisc,uPx; uniform sampler2D uSky;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 hex(float r,float g,float b){ return vec3(r,g,b)/255.; }
vec3 dusk(float y){
 vec3 c=mix(hex(11.,12.,35.),hex(33.,30.,81.),smoothstep(0.,96.,y));
 c=mix(c,hex(69.,53.,129.),smoothstep(96.,180.,y)); c=mix(c,hex(147.,82.,158.),smoothstep(180.,247.,y));
 c=mix(c,hex(245.,126.,145.),smoothstep(247.,303.,y)); c=mix(c,hex(255.,180.,126.),smoothstep(303.,360.,y));
 return mix(c,hex(255.,202.,137.),smoothstep(360.,378.,y)); }
vec3 grade(vec3 c){ float l=dot(c,vec3(.3,.55,.15)); vec3 n=mix(vec3(l),c,.62)*vec3(.42,.46,.74); return mix(c,n,uNight); }
// x and y are pixels in the print: the sun sits at x=0, the horizon at y=378.
vec3 air(vec2 p){ vec3 c=dusk(p.y); float sy=378.-uSun.y;
 c=mix(c,hex(255.,153.,104.),exp(-(p.x*p.x+(p.y-sy)*(p.y-sy))/24000.)*.85*(1.-uNight*.6));
 return mix(hex(16.,15.,44.),c,.34+.66*clamp((620.-abs(p.x))/500.,0.,1.)); }
vec2 onPrint(vec3 d){ float az=atan(d.x,-d.z)-uSun.x; az=mod(az+3.14159265,6.2831853)-3.14159265;
 return vec2(az,-asin(clamp(d.y,-1.,1.)))*uZoom*818.+vec2(0.,378.); }
vec3 haze(vec3 ray){ vec2 p=onPrint(normalize(ray)); vec3 c=mix(air(vec2(p.x,322.)),hex(146.,79.,123.),.45); return grade(c); }
float fog(float d){ return 1.-exp(-pow(d/3300.,1.5)); }
`
const landVertex = /* glsl */ `
attribute vec4 tint; attribute vec2 fx; varying vec3 vWorld,vN; varying vec4 vTint; varying vec2 vUvW,vFx;
void main(){ vWorld=position; vN=normal; vTint=tint; vUvW=uv; vFx=vec2(fx.x,fx.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
const landFragment = /* glsl */ `
${common}
varying vec3 vWorld,vN; varying vec4 vTint; varying vec2 vUvW,vFx; uniform float uMirror; uniform vec3 uStadium;
void main(){
 if(uMirror>.5&&vWorld.y<.3) discard;
 vec3 n=normalize(vN), ray=vWorld-uEye; float dist=length(ray);
 vec3 side=vec3(sin(uSun.x+1.1),.0,-cos(uSun.x+1.1));
 float lit=.5+.5*dot(n,side);
 // Walls come in two flat tones, as in the print.
 vec3 c=vTint.rgb*(n.y>.6?.86:lit>.62?1.18:lit>.3?.92:.72);
 c=mix(c,vTint.rgb,vTint.a);
 c+=vTint.rgb*max(0.,exp(-dot(vWorld-uStadium,vWorld-uStadium)/52000.))*uNight*.8;
 c=mix(grade(c),c*mix(1.,.94,uNight),clamp(vTint.a*1.25,0.,1.));
 float f=fog(dist);
 if(vFx.x>.5&&vFx.x<1.5){
  // Windows stay a couple of pixels wide at any distance: the grid doubles as it recedes.
  float px=dist*uPx, k=max(-1.,ceil(log2(max(px*4.2,.01)/3.1))), s=exp2(k);
  vec2 pane=vec2(3.1,3.7)*s, id=floor(vUvW/pane), q=fract(vUvW/pane);
  float r=hash(id+floor(vFx.y+.5)*1.37+k*7.), on=step(.28,q.x)*step(q.x,.8)*step(.3,q.y)*step(q.y,.74)*step(1.4,vUvW.y);
  float glow=step(mix(.68,.6,uNight),r)*step(.05,fract(r*37.+uTime*.011*step(.95,r)));
  float w=fract(r*19.);
  vec3 lamp=w<.34?hex(255.,183.,111.):w<.6?hex(255.,229.,170.):w<.78?hex(253.,140.,110.):w<.9?hex(237.,130.,150.):hex(185.,164.,251.);
  c=mix(c,mix(c*1.32,lamp,glow*mix(.92,.55,f)),on);
 }
 if(vFx.x>1.5) c=vTint.rgb;
 c=mix(c,haze(ray),f*(vFx.x>1.5?.6:1.));
 gl_FragColor=vec4(c,1.);
}`
const groundVertex = /* glsl */ `varying vec3 vWorld; void main(){ vWorld=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
const groundFragment = /* glsl */ `
${common}
varying vec3 vWorld; uniform sampler2D uMap; uniform float uMirror; uniform vec4 uExtent; uniform vec3 uStadium;
vec4 map(vec2 p){ return texture2D(uMap,(p-uExtent.xy)/uExtent.zw); }
void main(){
 vec4 m=map(vWorld.xz); if(m.r<.5||(uMirror>.5&&vWorld.y<.3)) discard;
 vec3 ray=vWorld-uEye; float dist=length(ray), px=dist*uPx;
 float park=step(.25,m.b)*step(m.b,.75), road=smoothstep(.76,.9,m.b);
 vec3 c=mix(hex(42.,33.,83.),hex(29.,58.,64.),park*.8);
 float speck=hash(floor(vWorld.xz/max(.9,px*2.)));
 c*=.84+.3*step(.7,speck)+.1*step(.93,speck);
 c=mix(c,hex(83.,53.,105.),road*.75);
 c=mix(c,hex(163.,103.,110.),step(m.g*255.,5.)*.7);
 c+=c*max(0.,exp(-dot(vWorld-uStadium,vWorld-uStadium)/52000.))*uNight;
 c=grade(c);
 // Streetlights: sampled where the map has pavement, always about a pixel wide.
 float s=exp2(max(0.,ceil(log2(px*7./26.)))), step_=26.*s; vec2 id=floor(vWorld.xz/step_);
 vec2 o=(id+.25+.5*vec2(hash(id),hash(id+9.)))*step_; vec2 d=abs(vWorld.xz-o);
 float foot=max(1.,abs(ray.y)/dist*0.+1.);
 if(map(o).b>.82&&d.x<px*.8*foot&&d.y<px*1.6*foot) c=mix(hex(255.,183.,111.),hex(255.,229.,170.),step(.6,hash(id+3.)));
 c=mix(c,haze(ray),fog(dist));
 gl_FragColor=vec4(c,.3);
}`
const screenVertex = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`
const skyFragment = /* glsl */ `
${common}
varying vec2 vUv; uniform vec3 uRight,uUp,uFront; uniform vec2 uLens,uShift; uniform float uAurora;
void main(){ vec2 q=vUv*2.-1.+uShift; vec3 d=normalize(uFront+uRight*q.x*uLens.x+uUp*q.y*uLens.y);
 vec2 p=onPrint(d); vec3 c=air(vec2(p.x,min(p.y,378.)));
 vec4 t=texture2D(uSky,vec2(fract((p.x+1024.)/2048.),1.-clamp(p.y,1.,398.)/400.));
 float r=length(vec2(p.x,p.y-(378.-uSun.y))), R=mix(87.,40.,smoothstep(.55,.75,uNight)), y=p.y-(378.-uSun.y);
 bool band=y>5.*R/87.&&mod(y+3.,11.)<ceil((y-4.)/18.)&&uNight<.6;
 bool star=t.r>.98&&t.g>.88;
 if(r<R&&!band) c=mix(hex(255.,246.,198.),hex(255.,146.,115.),clamp((y+R)/(R*1.84),0.,1.));
 else if(star) c=mix(c,vec3(1.,.93,.96),t.a*(.55+.45*sin(uTime*1.6+floor(p.x)*3.1)));
 else c=mix(c,t.rgb,t.a);
 c=(r<R&&!band)?mix(c,vec3(.93,.9,1.),smoothstep(.5,.8,uNight)):star?c:grade(c);
 if(uAurora>.01){ float w=sin(p.x*.011+uTime*.22)+.5*sin(p.x*.031-uTime*.37), base=262.+w*26., h=70.+26.*sin(p.x*.05+uTime*.6);
  float q=(base-p.y)/h, ray2=.55+.45*sin(p.x*.17+sin(p.x*.04+uTime*.5)*3.);
  if(q>0.&&q<1.) c=mix(c,mix(hex(127.,192.,168.),hex(90.,98.,168.),floor(q*4.)/3.),uAurora*(1.-q)*ray2*.72); }
 // Far shore, two thin layers of trees.
 float h=6.+5.*sin(p.x*.018)+3.*sin(p.x*.053)+3.*hash(vec2(floor(p.x),1.));
 if(p.y>378.-h*1.6) c=mix(haze(d),c,.2);
 if(p.y>378.-h*.8) c=mix(haze(d),grade(hex(42.,33.,83.)),.5);
 gl_FragColor=vec4(c,0.); }`
const waterVertex = /* glsl */ `varying vec3 vWorld; varying vec4 vClip; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; vClip=projectionMatrix*viewMatrix*w; gl_Position=vClip; }`
const waterFragment = /* glsl */ `
${common}
varying vec3 vWorld; varying vec4 vClip; uniform sampler2D uReflection; uniform vec2 uSize; uniform float uHorizon;
void main(){
 vec2 uv=vClip.xy/vClip.w*.5+.5, px=floor(uv*uSize); vec3 ray=vWorld-uEye;
 float j=clamp((uHorizon-uv.y)*540.,0.,400.), beat=floor(uTime*5.);
 // Rows shift sideways in short runs, further apart toward the viewer.
 float run=floor((px.x+hash(vec2(px.y,3.))*40.)/(4.+j*.05));
 float shift=floor((hash(vec2(run,px.y+floor(beat*.5+hash(vec2(run,px.y))*4.)))-.5)*(5.+j*.32));
 vec3 r=texture2D(uReflection,vec2((px.x+shift+.5)/uSize.x,1.-uv.y+shift*.3/uSize.y)).rgb;
 vec3 c=mix(grade(mix(hex(131.,69.,131.),hex(16.,16.,46.),clamp(j/170.,0.,1.))),r,clamp(.9-j/420.,.46,.9));
 vec2 p=onPrint(normalize(vec3(ray.x,0.,ray.z))); float hot=step(abs(p.x),130.*hash(vec2(px.y,floor(uTime*.7)))+18.);
 for(int i=0;i<3;i++){ float fi=float(i), len=4.+hash(vec2(px.y,fi+20.))*18.;
  float cell=floor((px.x+hash(vec2(px.y,fi))*60.+uTime*(fi-1.)*2.)/len), h=hash(vec2(cell,px.y+fi*31.+floor(uTime*1.4+hash(vec2(cell,fi))*9.)));
  if(h<(hot>.5?.16:.075)) c=mix(c,h<.032?hex(20.,20.,46.):grade(hot>.5?hex(255.,176.,116.):hex(188.,123.,203.)),(hot>.5?.8:.42)*fract(h*97.)); }
 c=mix(c,haze(ray),fog(length(ray))*.35);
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
  free?: { angle: number; pitch: number; zoom: number } | null
  freeMix: number
}
export type Engine = Awaited<ReturnType<typeof createEngine>>
async function loadMap(root: string) {
  const image = new Image()
  image.src = root + "madison.png"
  const [data] = await Promise.all([
    fetch(root + "madison.bin").then((r) => {
      if (!r.ok) throw Error("Map unavailable")
      return r.arrayBuffer()
    }),
    image.decode(),
  ])
  const canvas = document.createElement("canvas")
  canvas.width = image.width
  canvas.height = image.height
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  c.drawImage(image, 0, 0)
  return {
    data,
    image,
    map: {
      pixels: c.getImageData(0, 0, image.width, image.height).data,
      w: image.width,
      h: image.height,
    },
  }
}
// Traffic on John Nolen Drive, East Washington and University Avenue.
const roads: [number, number][][] = [
  [
    [-183, 990],
    [-101, 815],
    [-40, 694],
    [108, 507],
    [207, 420],
    [349, 277],
    [525, 81],
    [624, -40],
    [700, -170],
  ],
  [
    [97, -89],
    [459, -446],
    [1100, -1060],
  ],
  [
    [-2300, 128],
    [-1700, 152],
    [-1000, 158],
    [-800, 160],
  ],
]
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
  const { data, image, map } = await loadMap(root).catch((e) => {
    gl.dispose()
    throw e
  })
  gl.outputColorSpace = LinearSRGBColorSpace
  gl.autoClear = false
  gl.setPixelRatio(1)
  const world = buildCampus(data, map)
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
  const sky = keep(paintSky())
  sky.wrapS = RepeatWrapping
  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSun: { value: new Vector3() },
    uEye: { value: new Vector3() },
    uZoom: { value: 1 },
    uDisc: { value: 1 },
    uPx: { value: 0.001 },
    uSky: { value: sky },
    uMap: { value: mask },
    uExtent: { value: [MAP.x0, MAP.z0, MAP.w, MAP.d] },
    uMirror: { value: 0 },
    uStadium: { value: new Vector3(...world.stadium) },
    uReflection: { value: reflection.texture },
    uSize: { value: new Vector2() },
    uHorizon: { value: 0.5 },
    uShow: { value: 0 },
    uAurora: { value: 0 },
    uSprites: { value: keep(paintSprites()) },
    uRight: { value: new Vector3() },
    uUp: { value: new Vector3() },
    uFront: { value: new Vector3() },
    uLens: { value: new Vector2() },
    uShift: { value: new Vector2() },
  }
  const material = (vertexShader: string, fragmentShader: string, extra = {}) =>
    keep(
      new ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...extra }),
    )
  const solid = new Scene(),
    wet = new Scene(),
    sparks = new Scene(),
    backdrop = new Scene(),
    post = new Scene()
  const add = (to: Scene, m: Mesh | Points) => {
    m.frustumCulled = false
    to.add(m)
    return m
  }
  const land = keep(new BufferGeometry())
  land.setAttribute("position", new BufferAttribute(world.position, 3))
  land.setAttribute("normal", new BufferAttribute(world.normal, 3, true))
  land.setAttribute("tint", new BufferAttribute(world.color, 4, true))
  land.setAttribute("uv", new BufferAttribute(world.uv, 2))
  land.setAttribute("fx", new BufferAttribute(world.fx, 2))
  land.setIndex(new BufferAttribute(world.index, 1))
  add(
    solid,
    new Mesh(land, material(landVertex, landFragment, { side: DoubleSide })),
  )
  const soil = keep(new BufferGeometry())
  soil.setAttribute("position", new BufferAttribute(world.ground, 3))
  soil.setIndex(new BufferAttribute(world.groundIndex, 1))
  add(
    solid,
    new Mesh(
      soil,
      material(groundVertex, groundFragment, { side: DoubleSide }),
    ),
  )
  const plate = keep(new PlaneGeometry(2, 2))
  add(
    backdrop,
    new Mesh(
      plate,
      material(screenVertex, skyFragment, {
        depthTest: false,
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
    add(solid, new Mesh(g, spriteInk))
    return { spot, kind }
  }
  const spriteInk = material(
    /* glsl */ `
attribute vec4 aSpot; attribute vec2 aKind; varying vec2 vT; varying vec3 vWorld; varying float vGlow; uniform vec3 uEye; uniform float uTime;
void main(){ vec2 d=normalize(aSpot.xz-uEye.xz); vec3 r=vec3(-d.y,0.,d.x)*aKind.y; vec3 p=aSpot.xyz+r*position.x*aSpot.w+vec3(0.,position.y*aSpot.w,0.);
 if(aKind.x<7.5) p+=r*sin(uTime*1.1+aSpot.x)*.022*aSpot.w*position.y;
 vec2 t=vec2(mod(aKind.x,8.),floor(aKind.x/8.)); vT=vec2((t.x+position.x/.8+.5)/8.,1.-(t.y+1.-position.y)/3.); vWorld=p; vGlow=step(7.5,aKind.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    /* glsl */ `
${common}
varying vec2 vT; varying vec3 vWorld; varying float vGlow; uniform sampler2D uSprites; uniform float uMirror; uniform vec3 uStadium;
void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec4 t=texture2D(uSprites,vT); if(t.a<.5) discard;
 vec3 ray=vWorld-uEye, c=t.rgb; c=mix(grade(c),c*mix(1.,.82,uNight),vGlow);
 c+=c*exp(-dot(vWorld-uStadium,vWorld-uStadium)/52000.)*uNight*.7;
 gl_FragColor=vec4(mix(c,haze(ray),fog(length(ray))),.6); }`,
    { side: DoubleSide },
  )
  {
    const n = world.sprites.length / 5,
      { spot, kind } = sprites(n)
    for (let i = 0; i < n; i++) {
      spot.array.set(world.sprites.subarray(i * 5, i * 5 + 4), i * 4)
      kind.array.set([world.sprites[i * 5 + 4], i % 2 ? 1 : -1], i * 2)
    }
  }
  const boats: [number, number, number][] = [
    [330, 980, 1],
    [470, 860, 0],
    [600, 1040, 0],
    [250, 760, 1],
    [700, 700, 1],
    [120, 1180, 0],
    [420, 1250, 1],
    [-1080, -400, 0],
    [-1340, -470, 1],
    [-1210, -560, 0],
    [-900, -640, 1],
    [-1520, -620, 0],
    [-1700, -520, 1],
    [-1000, -900, 0],
    [-700, -760, 1],
    [-1450, -900, 1],
    [-1290, -330, 0],
    [-1410, -318, 1],
  ]
  const fleet = sprites(boats.length, true)
  boats.forEach(([, , t], i) =>
    fleet.kind.array.set([16 + t, i % 2 ? 1 : -1], i * 2),
  )
  function sail(t: number) {
    boats.forEach(([x, z], i) => {
      const a = t * 0.045 * (i % 2 ? 1 : -1) + i * 2
      fleet.spot.array.set(
        [
          x + sin(a) * 34,
          sin(t * 1.3 + i) * 0.25 - 0.4,
          z + cos(a) * 12,
          17 + (i % 3) * 3,
        ],
        i * 4,
      )
    })
    fleet.spot.needsUpdate = true
  }
  // Lights that move: cars, then the crowd, then fireworks.
  const cars = keep(new BufferGeometry()),
    CARS = 130
  const carSpot = new BufferAttribute(new Float32Array(CARS * 3), 3)
  carSpot.setUsage(DynamicDrawUsage)
  cars.setAttribute("position", carSpot)
  cars.setAttribute(
    "aTone",
    new BufferAttribute(
      new Float32Array(CARS).map((_, i) => i % 2),
      1,
    ),
  )
  const lengths = roads.map((r) =>
    r.slice(1).map(([x, z], i) => hypot(x - r[i][0], z - r[i][1])),
  )
  function drive(t: number) {
    for (let i = 0; i < CARS; i++) {
      const r = i % 5 < 3 ? 0 : i % 5 === 3 ? 1 : 2,
        path = roads[r],
        total = lengths[r].reduce((a, b) => a + b, 0),
        way = i % 2 ? 1 : -1
      let d =
          (((i * 137.5 + t * way * (13 + (i % 4))) % total) + total) % total,
        k = 0
      while (k < lengths[r].length - 1 && d > lengths[r][k])
        d -= lengths[r][k++]
      const [x, z] = path[k],
        [u, v] = path[k + 1],
        q = d / lengths[r][k],
        off = (way * 5) / lengths[r][k]
      const X = x + (u - x) * q - (v - z) * off,
        Z = z + (v - z) * q + (u - x) * off
      carSpot.setXYZ(i, X, world.height(X, Z) + 2.2, Z)
    }
    carSpot.needsUpdate = true
  }
  add(
    sparks,
    new Points(
      cars,
      material(
        `attribute float aTone; varying float vTone; varying float vD; uniform vec3 uEye; void main(){ vTone=aTone; vD=distance(position,uEye); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=vD<500.?3.:2.; }`,
        `${common} varying float vTone,vD; void main(){ if(gl_PointCoord.y>.5&&vD>500.) discard; gl_FragColor=vec4(mix(vTone>.5?hex(255.,229.,170.):hex(255.,109.,98.),haze(vec3(1.,0.,1.)),fog(vD)*.5),0.); }`,
      ),
    ),
  )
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
  add(
    sparks,
    new Points(
      people,
      material(
        /* glsl */ `attribute float aSeed; varying vec3 vC; uniform float uTime,uPx,uNight; uniform vec3 uEye;
void main(){ vec3 p=position; p.y+=abs(sin(uTime*5.2+aSeed*1.1+p.z*.03))*1.5*step(.1,aSeed);
 vC=(aSeed<.6?vec3(.72,.16,.23):aSeed<.68?vec3(.88,.22,.29):aSeed<.88?vec3(1.,.91,.8):aSeed<.95?vec3(1.,.7,.52):vec3(.33,.21,.41))*(.55+.45*uNight);
 vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(1.35/(uPx*-v.z),1.,5.); }`,
        `precision highp float; varying vec3 vC; void main(){ gl_FragColor=vec4(vC*(gl_PointCoord.y>.68?.6:1.),0.); }`,
      ),
    ),
  )
  const shells = keep(new BufferGeometry())
  {
    const bursts = 9,
      each = 130,
      p = new Float32Array(bursts * each * 3),
      d = new Float32Array(bursts * each * 3)
    for (let i = 0; i < bursts; i++)
      for (let j = 0; j < each; j++) {
        const k = i * each + j,
          y = 1 - (2 * (j + 0.5)) / each,
          r = Math.sqrt(1 - y * y),
          a = j * 2.39996
        p.set([i, j / each, 0], k * 3)
        d.set([cos(a) * r, y, sin(a) * r], k * 3)
      }
    shells.setAttribute("position", new BufferAttribute(p, 3))
    shells.setAttribute("aDir", new BufferAttribute(d, 3))
  }
  const light = {
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }
  add(
    sparks,
    new Points(
      shells,
      material(
        /* glsl */ `attribute vec3 aDir; varying vec4 vC; uniform float uTime,uShow; uniform vec3 uStadium;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){ float id=position.x,span=2.7,clock=uTime+id*.83,cycle=floor(clock/span),t=mod(clock,span),r=h(id*7.1+cycle*3.7),q=h(id*2.3+cycle*9.1);
 vec3 o=uStadium+vec3((r-.5)*260.,110.+q*70.,120.+(q-.5)*160.); float fuse=.55; vec3 p; float a;
 if(t<fuse){ p=mix(vec3(o.x,30.,o.z),o,1.-pow(1.-t/fuse,2.)); p.y-=position.y*14.; a=step(position.y,.12); }
 else { float u=t-fuse; p=o+aDir*(1.-exp(-u*2.7))*(38.+24.*r); p.y-=u*u*8.; a=max(0.,1.-u/2.); a*=a*(.7+.3*sin(uTime*30.+position.y*400.)); }
 vC=vec4(r<.45?vec3(1.,.24,.3):r<.75?vec3(1.,.91,.8):vec3(1.,.72,.4),a*uShow); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=a*uShow<.03?0.:2.; }`,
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
    ...uniforms,
    uColor: { value: scene.texture },
    uDepth: { value: scene.depthTexture },
    uGlow: { value: glowA.texture },
    uCube: { value: keep(paletteCube()) },
    uView: { value: new Vector2(0, 1) },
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
varying vec2 vUv; uniform sampler2D uColor,uDepth,uGlow; uniform sampler3D uCube; uniform vec2 uSize; uniform vec2 uView; uniform float uNight;
float far(vec2 uv){ float z=texture2D(uDepth,uv).r*2.-1.; return 2.*4.*12000./(12004.-z*11996.); }
float dither(vec2 p){ int x=int(mod(p.x,4.)),y=int(mod(p.y,4.)),i=x+y*4;
 float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
 for(int k=0;k<16;k++) if(k==i) return (m[k]+.5)/16.; return .5; }
void main(){
 vec2 px=floor(vUv*uSize); float d=dither(px), n=fract(sin(dot(floor(px/3.),vec2(12.9898,78.233)))*43758.5453);
 float down=1.-vUv.y, open=min(smoothstep(0.,.2,down-uView.x),smoothstep(0.,.2,uView.y-down));
 if(open<.999&&open*1.3-.15<mix(d,n,.5)){ gl_FragColor=vec4(0.); return; }
 vec4 s=texture2D(uColor,vUv); vec3 c=s.rgb;
 // One bright pixel along every roofline.
 if(s.a>.9){ float z=far(vUv), up=far(vUv+vec2(0.,1./uSize.y));
  if(up>z*1.03+3.) c=mix(c,mix(vec3(.765,.404,.506),vec3(.42,.26,.52),uNight*.8),.82*(1.-smoothstep(1500.,5200.,z))); }
 c+=texture2D(uGlow,vUv).rgb*mix(.2,.3,uNight);
 c+=(d-.5)*.03;
 gl_FragColor=vec4(texture(uCube,(clamp(c,0.,1.)*31.+.5)/32.).rgb,1.);
}`,
    }),
  )
  const screen = add(post, new Mesh(plate, finish)) as Mesh
  function pass(m: ShaderMaterial, to: WebGLRenderTarget | null) {
    screen.material = m
    gl.setRenderTarget(to)
    gl.render(post, flatCam)
  }
  let width = 0,
    tall = 0,
    detail = 1
  function resize(cssWidth: number, cssHeight: number) {
    // The print is 540 pixels tall, so the flight is too.
    const unit = max(1, cssHeight / (cssWidth < cssHeight ? 620 : 540)) / detail
    width = max(120, round(cssWidth / unit))
    tall = max(120, round(cssHeight / unit))
    gl.setSize(width, tall, false)
    scene.setSize(width, tall)
    reflection.setSize(width, round(tall * 0.75))
    glowA.setSize(round(width / 3), round(tall / 3))
    glowB.setSize(round(width / 3), round(tall / 3))
    uniforms.uSize.value.set(width, tall)
  }
  const right = new Vector3(),
    up = new Vector3(),
    front = new Vector3(),
    look = new Vector3()
  function aim(cam: PerspectiveCamera, flip: boolean, sx: number, sy: number) {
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
  function draw({ leg, p, time, view, night, px, py, free, freeMix }: Shot) {
    const at = sample(leg, clamp(p)),
      sun = at[6],
      low = at[7]
    let [x, y, z, ax, ay, az] = at,
      dark = at[8],
      fov = at[9]
    const portrait = width < tall
    // A phone sees less of the shore, so keep the Union itself in frame.
    if (portrait && leg === "about") {
      const k = clamp((p - 0.3) / 0.7)
      ax += 42 * k
      az += 12 * k
    }
    if (portrait && leg === "home") {
      const k = 1 - clamp((p - 0.12) / 0.4)
      ax -= ax * k
      ay += (96 - ay) * k
    }
    if (free && freeMix > 0) {
      const k = freeMix * freeMix * (3 - 2 * freeMix),
        r = (portrait ? 4300 : 3000) * free.zoom,
        e = free.pitch * 0.72
      const to = [
        -900 + cos(free.angle) * cos(e) * r,
        sin(e) * r,
        60 + sin(free.angle) * cos(e) * r,
        -900,
        20,
        60,
      ]
      x += (to[0] - x) * k
      y += (to[1] - y) * k + sin(k * PI) * 160
      z += (to[2] - z) * k
      ax += (to[3] - ax) * k
      ay += (to[4] - ay) * k
      az += (to[5] - az) * k
      fov += (34 - fov) * k
      dark += (0.22 - dark) * k
    }
    if (portrait) fov = min(62, fov * 1.55)
    dark = max(dark, night * 0.78)
    const dx = ax - x,
      dz = az - z,
      len = hypot(dx, dz) || 1,
      sway = min(60, len * 0.035)
    x += (-dz / len) * px * sway + sin(time * 0.3) * len * 0.0012
    z += (dx / len) * px * sway
    y = max(10, y - py * sway * 0.4 + sin(time * 0.42) * len * 0.0007)
    const rad = (fov * PI) / 180
    uniforms.uTime.value = time
    uniforms.uNight.value = clamp(dark)
    uniforms.uZoom.value = 0.66 / rad
    uniforms.uSun.value.set((sun * PI) / 180, low * 540, 0)
    uniforms.uPx.value = (2 * Math.tan(rad / 2)) / tall
    uniforms.uAurora.value = leg === "skills" ? clamp(p * 2.4) : 0
    uniforms.uShow.value = leg === "projects" ? 1 : freeMix * 0.6
    const type = leg === "home" ? clamp((p - 0.1) / 0.4) : 1
    const sx = portrait ? 0 : -0.22 * type * (1 - freeMix) - freeMix * 0.24,
      sy = portrait ? -0.16 * type : 0
    for (const cam of [lens, mirror]) {
      cam.fov = fov
      cam.aspect = width / tall
    }
    sail(time)
    drive(time)
    mirror.position.set(x, -y, z)
    look.set(ax, -ay, az)
    mirror.lookAt(look)
    aim(mirror, true, sx, sy)
    uniforms.uMirror.value = 1
    gl.setRenderTarget(reflection)
    gl.clear()
    gl.render(backdrop, flatCam)
    gl.render(solid, mirror)

    lens.position.set(x, y, z)
    look.set(ax, ay, az)
    lens.lookAt(look)
    aim(lens, false, sx, sy)
    uniforms.uMirror.value = 0
    // Screen height of the horizon, for the water strokes.
    uniforms.uHorizon.value =
      0.5 +
      (-Math.tan(Math.asin(clamp(-uniforms.uFront.value.y, -1, 1)) * -1) /
        Math.tan(rad / 2) -
        sy) /
        2
    gl.setRenderTarget(scene)
    gl.clear()
    gl.render(backdrop, flatCam)
    gl.render(solid, lens)
    gl.render(wet, lens)
    gl.render(sparks, lens)
    blurUniforms.uFrom.value = scene.texture
    blurUniforms.uCut.value = 1
    blurUniforms.uStep.value.set(3.2 / width, 0)
    pass(blur, glowB)
    blurUniforms.uFrom.value = glowB.texture
    blurUniforms.uCut.value = 0
    blurUniforms.uStep.value.set(0, 3.2 / tall)
    pass(blur, glowA)
    finishUniforms.uView.value.set(view[0], view[1])
    pass(finish, null)
  }
  return {
    resize,
    draw,
    ease() {
      if (detail < 0.62) return false
      detail *= 0.82
      return true
    },
    dispose() {
      trash.reverse().forEach((t) => t.dispose())
      gl.dispose()
    },
    stats: {
      triangles: world.index.length / 3,
      sprites: world.sprites.length / 5,
      crowd: world.crowd.length / 4,
      lift: LIFT,
    },
  }
}
