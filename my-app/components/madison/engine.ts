// Draws the campus at a low resolution, reflects it in the lakes and dithers
// the result down to a small palette so it sits beside the hand-made pixel art.
import {
  BufferAttribute,
  BufferGeometry,
  ColorManagement,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  LinearSRGBColorSpace,
  Mesh,
  NearestFilter,
  LinearFilter,
  NoBlending,
  AdditiveBlending,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three"
import { buildCampus } from "./campus"

const { sin, cos, min, max, PI, round } = Math
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v))

type Key = {
  at: number
  pos: [number, number, number]
  aim: [number, number, number]
  sun: number // compass angle of the sun, radians from west toward north
  height: number // elevation of the sun
  night: number
  fov: number
  rest?: boolean
}
// The route. Scroll position picks a point on it and nothing else moves the page.
const route: Key[] = [
  {
    at: 0,
    pos: [78, 5, 112],
    aim: [-42, 23, 18],
    sun: 0.93,
    height: 0.13,
    night: 0,
    fov: 38,
  },
  {
    at: 0.05,
    pos: [71, 5, 102],
    aim: [-38, 22, 15],
    sun: 0.93,
    height: 0.13,
    night: 0,
    fov: 38,
  },
  {
    at: 0.17,
    pos: [29, 17, 36],
    aim: [0, 15.5, 0],
    sun: 0.86,
    height: 0.13,
    night: 0.05,
    fov: 44,
    rest: true,
  },
  {
    at: 0.245,
    pos: [22, 31, -13],
    aim: [-16, 15, -2],
    sun: 0.4,
    height: 0.12,
    night: 0.12,
    fov: 50,
  },
  {
    at: 0.3,
    pos: [-8, 13, -11],
    aim: [-44, 3, 1],
    sun: 0.18,
    height: 0.12,
    night: 0.2,
    fov: 54,
  },
  {
    at: 0.36,
    pos: [-23, 5.6, -0.6],
    aim: [-60, 6, 0.4],
    sun: 0.1,
    height: 0.11,
    night: 0.26,
    fov: 54,
    rest: true,
  },
  {
    at: 0.43,
    pos: [-55, 5.4, 0.4],
    aim: [-96, 8, 0],
    sun: 0.1,
    height: 0.1,
    night: 0.3,
    fov: 54,
  },
  {
    at: 0.48,
    pos: [-64, 17, -7],
    aim: [-88, 6, -26],
    sun: 0.2,
    height: 0.09,
    night: 0.26,
    fov: 52,
  },
  {
    at: 0.55,
    pos: [-72, 4.9, -34.6],
    aim: [-100, 1.6, -29.4],
    sun: 0.13,
    height: 0.085,
    night: 0.22,
    fov: 48,
    rest: true,
  },
  {
    at: 0.61,
    pos: [-73, 19, -31],
    aim: [-104, 9, -10],
    sun: 0.1,
    height: 0.03,
    night: 0.4,
    fov: 50,
  },
  {
    at: 0.69,
    pos: [-92.5, 7.6, 1.6],
    aim: [-126, 15.4, 0],
    sun: 0.04,
    height: 0.0,
    night: 0.52,
    fov: 48,
    rest: true,
  },
  {
    at: 0.745,
    pos: [-107, 29, 6],
    aim: [-128, 8, 34],
    sun: -0.2,
    height: -0.08,
    night: 0.8,
    fov: 52,
  },
  {
    at: 0.83,
    pos: [-119, 19, 19],
    aim: [-128.5, 3.4, 58],
    sun: -0.6,
    height: -0.2,
    night: 1,
    fov: 50,
    rest: true,
  },
  {
    at: 0.93,
    pos: [-20, 92, 124],
    aim: [-62, 0, 6],
    sun: 0.6,
    height: -0.2,
    night: 0.92,
    fov: 46,
    rest: true,
  },
  {
    at: 1,
    pos: [8, 116, 152],
    aim: [-50, 40, 0],
    sun: 0.6,
    height: -0.2,
    night: 1,
    fov: 46,
  },
]
export const stops = [0.17, 0.36, 0.55, 0.69, 0.83]

function flatten(k: Key) {
  return [...k.pos, ...k.aim, k.sun, k.height, k.night, k.fov]
}
const table = route.map(flatten)
const slopes = table.map((row, i) => {
  if (!i || i === table.length - 1) return row.map(() => 0)
  const span = route[i + 1].at - route[i - 1].at
  return row.map(
    (_, j) =>
      ((table[i + 1][j] - table[i - 1][j]) / span) *
      (route[i].rest ? 0.12 : 0.9),
  )
})
export function sample(p: number) {
  let i = 0
  while (i < route.length - 2 && p > route[i + 1].at) i++
  const span = route[i + 1].at - route[i].at,
    t = clamp((p - route[i].at) / span),
    t2 = t * t,
    t3 = t2 * t
  return table[i].map(
    (v, j) =>
      v * (2 * t3 - 3 * t2 + 1) +
      table[i + 1][j] * (3 * t2 - 2 * t3) +
      span * (slopes[i][j] * (t3 - 2 * t2 + t) + slopes[i + 1][j] * (t3 - t2)),
  )
}

const noise = /* glsl */ `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
`
const atmosphere = /* glsl */ `
uniform vec3 uSun; uniform float uNight; uniform float uTime;
${noise}
vec3 band(float e, float facing){
 vec3 c=mix(vec3(1.,.79,.54),vec3(1.,.66,.47),smoothstep(0.,.03,e));
 c=mix(c,vec3(.96,.48,.55),smoothstep(.02,.1,e));
 c=mix(c,vec3(.57,.31,.61),smoothstep(.08,.24,e));
 c=mix(c,vec3(.27,.2,.5),smoothstep(.2,.42,e));
 c=mix(c,vec3(.12,.11,.31),smoothstep(.36,.72,e));
 vec3 away=mix(vec3(.45,.24,.47),vec3(.08,.07,.22),smoothstep(0.,.45,e));
 c=mix(away,c,facing);
 vec3 dark=mix(vec3(.27,.15,.36),vec3(.045,.045,.12),smoothstep(-.02,.34,e));
 return mix(c,dark,uNight*.94);
}
vec3 haze(vec3 dir){
 vec2 h=normalize(dir.xz), s=normalize(uSun.xz);
 return band(.035,pow(.5+.5*dot(h,s),1.6));
}
vec3 sky(vec3 dir){
 float e=dir.y; vec2 h=normalize(dir.xz+1e-5), s=normalize(uSun.xz);
 float facing=pow(.5+.5*dot(h,s),1.6);
 vec3 c=band(max(e,0.),facing);
 float az=atan(dir.z,dir.x);
 // Stars and an occasional bright cross.
 vec2 g=vec2(az*260.,e*260.); vec2 id=floor(g);
 float r=hash(id);
 float star=step(.991,r)*smoothstep(.1,.42,e)*(.45+.55*sin(uTime*1.7+r*900.));
 c+=star*mix(.35,.9,uNight)*vec3(1.,.9,.96);
 // The banded sun.
 float d=acos(clamp(dot(normalize(dir),normalize(uSun)),-1.,1.));
 c=mix(c,vec3(1.,.6,.42),exp(-d*d*11.)*.62*(1.-uNight*.8));
 float y=(e-uSun.y)/.115;
 if(d<.115 && !(y<-.04 && fract(-y*7.)<.16-y*.32) && uSun.y>-.12)
  c=mix(vec3(1.,.96,.77),vec3(1.,.58,.44),clamp(.5-y*.62,0.,1.))*mix(vec3(1.),vec3(.74,.6,.74),uNight);
 // Flat pixel clouds.
 vec2 q=vec2(floor((az+uTime*.0012)*110.)/110.,floor(e*120.)/120.);
 float n=vnoise(vec2(q.x*7.,q.y*46.))*.62+vnoise(vec2(q.x*24.,q.y*80.))*.38;
 float cl=smoothstep(.02,.09,e)*(1.-smoothstep(.24,.4,e));
 float edge=n*cl;
 if(edge>.58 && d>.13) c=mix(c,mix(vec3(.42,.24,.5),vec3(1.,.6,.5),facing*(1.-smoothstep(.58,.65,edge)))*(1.-uNight*.72),.72);
 // Distant tree line on the far shore.
 float ridge=.012+.013*vnoise(vec2(az*9.,2.))+.006*vnoise(vec2(floor(az*150.),4.));
 if(e<ridge) c=mix(haze(dir),vec3(.12,.09,.22),.55+.25*uNight);
 return c;
}
`

const landVertex = /* glsl */ `
attribute vec3 tint; attribute vec3 fx;
uniform float uTime;
varying vec3 vWorld; varying vec3 vNormalW; varying vec3 vTint; varying vec2 vUvW; varying vec3 vFx;
void main(){
 vec3 p=position;
 if(fx.x>2.5) p.xz+=vec2(sin(uTime*1.3+p.x*.7+p.y),cos(uTime*1.1+p.z*.8))*.06*p.y*.35;
 vWorld=p; vNormalW=normal; vTint=tint; vUvW=uv; vFx=vec3(fx.x,fx.y/255.,fx.z/255.);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const landFragment = /* glsl */ `
precision highp float;
varying vec3 vWorld; varying vec3 vNormalW; varying vec3 vTint; varying vec2 vUvW; varying vec3 vFx;
uniform vec3 uEye; uniform float uMirror; uniform vec3 uStadium;
${atmosphere}
void main(){
 if(uMirror>.5 && vWorld.y<.02) discard;
 vec3 n=normalize(vNormalW), s=normalize(vec3(uSun.x,.34,uSun.z));
 vec3 ambient=mix(vec3(.5,.41,.66),vec3(.36,.34,.56),uNight);
 vec3 warm=mix(vec3(1.05,.56,.4),vec3(.1,.13,.27),uNight);
 vec3 c=vTint*(ambient*(.72+.28*n.y)+warm*max(0.,dot(n,s)));
 c+=vTint*vFx.y*mix(vec3(.24,.17,.15),vec3(.62,.45,.33),uNight*.9+.1);
 // The stadium lights spill over campus after dark.
 float spill=exp(-dot(vWorld-uStadium,vWorld-uStadium)/520.);
 c+=vTint*spill*uNight*vec3(.4,.4,.44);
 if(vFx.x>.5 && vFx.x<1.5){
  // Windows: one hash per pane keeps the pattern fixed while the camera moves.
  vec2 pane=vec2(1.05,1.25), id=floor(vUvW/pane), f=fract(vUvW/pane);
  float r=hash(id+floor(vFx.z*255.+.5)*1.37);
  float on=step(.24,f.x)*step(f.x,.76)*step(.3,f.y)*step(f.y,.78)*step(.5,vUvW.y);
  float far=smoothstep(60.,170.,distance(uEye,vWorld));
  float lit=step(mix(.62,.44,uNight),r)*step(.06,fract(r*37.+uTime*.013*step(.93,r)));
  vec3 glow=mix(vec3(1.,.72,.4),r>.9?vec3(.72,.66,1.):vec3(1.,.87,.6),step(.76,r));
  c=mix(c,mix(vTint*.32*ambient,glow*(.82+.2*uNight),lit),on*mix(1.,.8,far));
 }
 if(vFx.x>1.5 && vFx.x<2.5) c=vTint*(.8+.32*uNight)*vFx.y;
 if(vFx.x>2.5) c*=.86+.3*hash(floor(vWorld.xz*1.6)+floor(vWorld.y*1.6));
 vec3 ray=vWorld-uEye; float dist=length(ray);
 c=mix(c,haze(ray),1.-exp(-pow(dist/mix(265.,330.,uNight),1.7)));
 gl_FragColor=vec4(c,1.);
}`
const screenVertex = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`
const skyFragment = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform vec3 uRight,uUp,uFront; uniform vec2 uLens,uShift;
${atmosphere}
void main(){
 vec2 p=vUv*2.-1.+uShift;
 vec3 d=normalize(uFront+uRight*p.x*uLens.x+uUp*p.y*uLens.y);
 gl_FragColor=vec4(sky(d),1.);
}`
const waterVertex = /* glsl */ `
varying vec3 vWorld; varying vec4 vClip;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; vClip=projectionMatrix*viewMatrix*w; gl_Position=vClip; }`
const waterFragment = /* glsl */ `
precision highp float; varying vec3 vWorld; varying vec4 vClip;
uniform sampler2D uReflection; uniform vec3 uEye; uniform vec2 uSize;
${atmosphere}
void main(){
 vec2 uv=vClip.xy/vClip.w*.5+.5;
 float dist=distance(uEye,vWorld), near=1.-smoothstep(10.,260.,dist);
 // Short horizontal strokes, as in the painted lake.
 float row=floor(uv.y*uSize.y);
 float t=floor(uTime*6.)/6.;
 float a=vnoise(vec2(uv.x*uSize.x*.045+t*.5,row*.73+t*.8));
 float b=vnoise(vec2(vWorld.x*.32+t*.7,vWorld.z*1.5-t));
 vec2 off=vec2((a-.5)*mix(.012,.075,near),(b-.5)*mix(.004,.05,near));
 vec3 r=texture2D(uReflection,vec2(uv.x,1.-uv.y)+off).rgb;
 vec3 deep=mix(vec3(.17,.12,.32),vec3(.04,.045,.12),uNight);
 vec3 ray=normalize(vWorld-uEye);
 float fres=pow(1.-max(0.,-ray.y),2.2);
 vec3 c=mix(deep,r,.34+.5*fres);
 c*=.86+.3*a;
 float path=pow(max(0.,dot(normalize(ray.xz),normalize(uSun.xz))),50.);
 float fine=1.+3.*(1.-smoothstep(4.,40.,dist));
 float glint=step(mix(.8,.68,path),vnoise(vec2(uv.x*uSize.x*.09+t*.7,row*.9+t*2.1)+vWorld.xz*.02*fine));
 c+=glint*mix(vec3(.13,.1,.2),vec3(.95,.55,.32),path)*(1.-uNight*.72)*(.25+.75*near);
 c=mix(c,haze(ray),1.-exp(-pow(dist/330.,1.7)));
 gl_FragColor=vec4(c,1.);
}`

export type Engine = ReturnType<typeof createEngine>
export function createEngine(canvas: HTMLCanvasElement) {
  ColorManagement.enabled = false
  const gl = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
  })
  gl.outputColorSpace = LinearSRGBColorSpace
  gl.autoClear = false
  gl.setPixelRatio(1)
  const world = buildCampus()
  const lens = new PerspectiveCamera(40, 1, 0.3, 900),
    mirror = new PerspectiveCamera(40, 1, 0.3, 900),
    flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const target = () =>
    new WebGLRenderTarget(4, 4, {
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    })
  const scene = target(),
    reflection = target(),
    glowA = target(),
    glowB = target()
  for (const t of [glowA, glowB]) {
    t.texture.minFilter = t.texture.magFilter = LinearFilter
    t.depthBuffer = false
  }
  const shared = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSun: { value: new Vector3() },
    uEye: { value: new Vector3() },
    uMirror: { value: 0 },
    uStadium: { value: new Vector3(...world.stadium) },
    uReflection: { value: reflection.texture },
    uSize: { value: new Vector2() },
    uShow: { value: 0 },
    uPoint: { value: 300 },
  }
  const optics = {
    uRight: { value: new Vector3() },
    uUp: { value: new Vector3() },
    uFront: { value: new Vector3() },
    uLens: { value: new Vector2() },
    uShift: { value: new Vector2() },
  }
  const trash: { dispose(): void }[] = [scene, reflection, glowA, glowB, gl]
  const keep = <T extends { dispose(): void }>(v: T) => (trash.push(v), v)

  const land = keep(new BufferGeometry())
  land.setAttribute("position", new BufferAttribute(world.position, 3))
  land.setAttribute("normal", new BufferAttribute(world.normal, 3, true))
  land.setAttribute("tint", new BufferAttribute(world.color, 3, true))
  land.setAttribute("uv", new BufferAttribute(world.uv, 2))
  land.setAttribute("fx", new BufferAttribute(world.fx, 3))
  land.setIndex(new BufferAttribute(world.index, 1))
  const solid = new Scene(),
    wet = new Scene(),
    sparks = new Scene(),
    backdrop = new Scene()
  const add = (to: Scene, m: Mesh | Points) => {
    m.frustumCulled = false
    to.add(m)
    return m
  }
  add(
    solid,
    new Mesh(
      land,
      keep(
        new ShaderMaterial({
          uniforms: shared,
          vertexShader: landVertex,
          fragmentShader: landFragment,
          side: DoubleSide,
        }),
      ),
    ),
  )
  const plate = keep(new PlaneGeometry(2, 2))
  add(
    backdrop,
    new Mesh(
      plate,
      keep(
        new ShaderMaterial({
          uniforms: { ...shared, ...optics },
          vertexShader: screenVertex,
          fragmentShader: skyFragment,
          depthTest: false,
          depthWrite: false,
        }),
      ),
    ),
  )
  const lakeShape = keep(new PlaneGeometry(1800, 1800))
  lakeShape.rotateX(-PI / 2)
  add(
    wet,
    new Mesh(
      lakeShape,
      keep(
        new ShaderMaterial({
          uniforms: shared,
          vertexShader: waterVertex,
          fragmentShader: waterFragment,
        }),
      ),
    ),
  )

  // Sailboats, a State Street bus and road traffic share one instanced box set.
  type Vehicle = { kind: "boat" | "bus" | "car"; n: number }
  const fleet: Vehicle[] = []
  const bits: {
    owner: number
    o: number[]
    size: number[]
    rgb: number
    light: number
  }[] = []
  const part = (
    owner: number,
    o: number[],
    size: number[],
    rgb: number,
    light = 0,
  ) => bits.push({ owner, o, size, rgb, light })
  for (let i = 0; i < 15; i++) {
    fleet.push({ kind: "boat", n: i })
    part(i, [0, 0.1, 0], [3, 0.55, 1], 0x4a2f4a)
    part(i, [0, 0.6, 0], [2.7, 0.12, 0.8], 0xe89a78, 0.2)
    part(i, [0.1, 0.6, 0], [0.12, 5, 0.12], 0xffe9cc, 0.2)
    const sail = [0xfff0d6, 0xfff0d6, 0xf4a08a, 0xd9404a][i % 4]
    for (let k = 0; k < 7; k++) {
      const w = 1.7 * (1 - k / 7)
      part(i, [0.24 + w / 2, 1 + k * 0.6, 0.02], [w, 0.6, 0.08], sail, 0.34)
      if (k < 5)
        part(
          i,
          [-0.02 - w * 0.36, 1 + k * 0.6, 0.02],
          [w * 0.7, 0.6, 0.08],
          0xffc08c,
          0.34,
        )
    }
  }
  for (let i = 0; i < 2; i++) {
    const id = fleet.push({ kind: "bus", n: i }) - 1
    for (const q of [-1, 1]) {
      part(id, [q * 2.1, 0.35, 0], [3.9, 1.7, 1.3], 0xe9e4ee, 0.24)
      part(id, [q * 2.1, 0.5, 0], [3.95, 0.4, 1.34], 0xc92f3e, 0.4)
      part(id, [q * 2.1, 1.1, 0], [3.6, 0.55, 1.36], 0xffd795, 1)
    }
    part(id, [0, 0.4, 0], [0.5, 1.5, 1.1], 0x2a2140)
    part(id, [-4.1, 0.5, 0.36], [0.1, 0.25, 0.3], 0xfff6d0, 1)
    part(id, [-4.1, 0.5, -0.36], [0.1, 0.25, 0.3], 0xfff6d0, 1)
  }
  for (let i = 0; i < 26; i++) {
    const id = fleet.push({ kind: "car", n: i }) - 1
    part(
      id,
      [0, 0.1, 0],
      [1.4, 0.45, 0.7],
      [0x5b4d80, 0xa24a5a, 0x3c5578, 0xc9b6bc][i % 4],
    )
    part(id, [0.72, 0.2, 0], [0.12, 0.2, 0.6], 0xfff0c0, 1)
    part(id, [-0.72, 0.2, 0], [0.12, 0.2, 0.6], 0xff5548, 1)
  }
  const cube = keep(new BufferGeometry())
  {
    const p: number[] = [],
      nn: number[] = [],
      ix: number[] = []
    const faces = [
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [
        [-1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, 1],
      ],
      [
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0],
      ],
      [
        [0, 0, -1],
        [1, 0, 0],
        [0, 1, 0],
      ],
    ]
    for (const [n, u, v] of faces) {
      const at = p.length / 3
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        for (let k = 0; k < 3; k++)
          p.push((n[k] + u[k] * a + v[k] * b) / 2 + (k === 1 ? 0.5 : 0))
        nn.push(...n)
      }
      ix.push(at, at + 1, at + 2, at, at + 2, at + 3)
    }
    cube.setAttribute("position", new BufferAttribute(new Float32Array(p), 3))
    cube.setAttribute("normal", new BufferAttribute(new Float32Array(nn), 3))
    cube.setIndex(ix)
    const offset = new Float32Array(bits.length * 3),
      size = new Float32Array(bits.length * 3),
      paint = new Float32Array(bits.length * 4)
    bits.forEach((b, i) => {
      offset.set(b.o, i * 3)
      size.set(b.size, i * 3)
      paint.set(
        [
          (b.rgb >> 16) / 255,
          ((b.rgb >> 8) & 255) / 255,
          (b.rgb & 255) / 255,
          b.light,
        ],
        i * 4,
      )
    })
    cube.setAttribute("aOffset", new InstancedBufferAttribute(offset, 3))
    cube.setAttribute("aSize", new InstancedBufferAttribute(size, 3))
    cube.setAttribute("aPaint", new InstancedBufferAttribute(paint, 4))
  }
  const place = new InstancedBufferAttribute(
    new Float32Array(bits.length * 4),
    4,
  )
  place.setUsage(DynamicDrawUsage)
  cube.setAttribute("aPlace", place)
  const instanced = cube as BufferGeometry & {
    isInstancedBufferGeometry?: boolean
    instanceCount?: number
  }
  instanced.isInstancedBufferGeometry = true
  instanced.instanceCount = bits.length
  add(
    solid,
    new Mesh(
      cube,
      keep(
        new ShaderMaterial({
          uniforms: shared,
          side: DoubleSide,
          vertexShader: /* glsl */ `
attribute vec3 aOffset,aSize; attribute vec4 aPaint,aPlace; varying vec3 vWorld,vN; varying vec4 vPaint;
void main(){ vec3 p=position*aSize+aOffset; float c=cos(aPlace.w),s=sin(aPlace.w);
 p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c)+aPlace.xyz; vN=vec3(normal.x*c-normal.z*s,normal.y,normal.x*s+normal.z*c);
 vWorld=p; vPaint=aPaint; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
          fragmentShader: /* glsl */ `
precision highp float; varying vec3 vWorld,vN; varying vec4 vPaint; uniform vec3 uEye; uniform float uMirror;
${atmosphere}
void main(){ if(uMirror>.5&&vWorld.y<.02) discard;
 vec3 amb=mix(vec3(.55,.45,.68),vec3(.3,.29,.5),uNight);
 vec3 c=vPaint.rgb*(amb+mix(vec3(.9,.5,.36),vec3(.1),uNight)*max(0.,dot(vN,normalize(vec3(uSun.x,.3,uSun.z)))));
 c=mix(c,vPaint.rgb,vPaint.a);
 vec3 ray=vWorld-uEye; c=mix(c,haze(ray),1.-exp(-pow(length(ray)/300.,1.7))); gl_FragColor=vec4(c,1.); }`,
        }),
      ),
    ),
  )
  function drive(t: number) {
    const spots = fleet.map(({ kind, n }) => {
      if (kind === "boat") {
        const a = t * 0.05 * (n % 2 ? 1 : -1) + n * 2.4
        if (n < 5)
          return [
            46 + n * 9 + sin(a) * 16,
            sin(t * 1.4 + n) * 0.12,
            66 + n * 7 + cos(a) * 6,
            n % 2 ? 0.2 : PI - 0.3,
          ]
        if (n < 9)
          return [
            -82 - (n - 5) * 11 + sin(a) * 6,
            sin(t * 1.4 + n) * 0.12,
            -50 - (n - 5) * 6 + cos(a) * 3,
            0.3 * n,
          ]
        return [
          -60 + (n - 9) * 24 + sin(a) * 14,
          sin(t * 1.4 + n) * 0.12,
          -48 - (n % 3) * 9 + cos(a) * 5,
          n,
        ]
      }
      if (kind === "bus") {
        const x = ((t * 3.1 + n * 31) % 58) + 0
        return n ? [-76 + x, 1.6, 1.05, PI] : [-19 - x, 1.6, -1.05, 0]
      }
      // John Nolen Drive follows the Monona shoreline.
      const dir = n % 2 ? 1 : -1,
        x = -56 + ((((t * 6 * dir + n * 11.3) % 140) + 140) % 140)
      const z = 24.4 + (n % 2 ? 0 : 1) + 1.4 * sin(x * 0.17 + 2) * 0.4
      return [x, 1.3, z, n % 2 ? 0 : PI]
    })
    bits.forEach((b, i) => place.array.set(spots[b.owner], i * 4))
    place.needsUpdate = true
  }

  // The crowd. Everyone jumps a little off the beat.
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
      keep(
        new ShaderMaterial({
          uniforms: shared,
          vertexShader: /* glsl */ `
attribute float aSeed; varying vec3 vC; uniform float uTime,uPoint,uNight;
void main(){ vec3 p=position; float beat=abs(sin(uTime*5.4+aSeed*1.3+p.z*.05));
 p.y+=beat*.72*step(.12,aSeed);
 vC=(aSeed<.62?vec3(.86,.13,.2):aSeed<.86?vec3(1.,.95,.92):aSeed<.94?vec3(.96,.7,.52):vec3(.35,.2,.36))*(.66+.2*uNight);
 vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(.56*uPoint/-v.z,1.,9.); }`,
          fragmentShader: `precision highp float; varying vec3 vC; void main(){ gl_FragColor=vec4(vC*(gl_PointCoord.y>.72?.62:1.),1.); }`,
        }),
      ),
    ),
  )
  // Fireworks over the field, evaluated entirely in the vertex shader.
  const shells = keep(new BufferGeometry())
  {
    const bursts = 9,
      each = 120,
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
  add(
    sparks,
    new Points(
      shells,
      keep(
        new ShaderMaterial({
          uniforms: shared,
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          vertexShader: /* glsl */ `
attribute vec3 aDir; varying vec4 vC; uniform float uTime,uPoint,uShow; uniform vec3 uStadium;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){ float id=position.x, span=2.7, clock=uTime+id*.83, cycle=floor(clock/span), t=mod(clock,span);
 float r=h(id*7.1+cycle*3.7), q=h(id*2.3+cycle*9.1);
 vec3 o=uStadium+vec3((r-.5)*44.,27.+q*17.,12.+(q-.5)*46.);
 float fuse=.55; vec3 p; float a;
 if(t<fuse){ p=mix(vec3(o.x,8.,o.z),o,1.-pow(1.-t/fuse,2.)); p.y-=position.y*3.; a=step(position.y,.12); }
 else { float u=t-fuse; float grow=(1.-exp(-u*2.7))*(8.+5.*r); p=o+aDir*grow; p.y-=u*u*1.9; a=max(0.,1.-u/2.); a*=a*(.7+.3*sin(uTime*30.+position.y*400.)); }
 vec3 c=r<.45?vec3(1.,.2,.27):r<.75?vec3(1.,.92,.82):vec3(1.,.72,.34);
 vC=vec4(c,a*uShow); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=a*uShow<.02?0.:clamp(.42*uPoint/-v.z,1.,4.); }`,
          fragmentShader: `precision highp float; varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb*vC.a,1.); }`,
        }),
      ),
    ),
  )
  // Light shafts from the four stadium towers.
  const shafts = keep(new BufferGeometry())
  {
    const p: number[] = [],
      a: number[] = []
    for (const [x, y, z] of world.beams)
      for (let i = 0; i < 14; i++) {
        const u = (i / 14) * PI * 2,
          v = ((i + 1) / 14) * PI * 2
        const [cx, cy, cz] = world.stadium
        p.push(
          x,
          y,
          z,
          cx + 9 * cos(u),
          cy,
          cz + 15 * sin(u),
          cx + 9 * cos(v),
          cy,
          cz + 15 * sin(v),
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
      keep(
        new ShaderMaterial({
          uniforms: shared,
          transparent: true,
          depthWrite: false,
          side: DoubleSide,
          blending: AdditiveBlending,
          vertexShader: `attribute float aFade; varying float vA; void main(){ vA=aFade; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
          fragmentShader: `precision highp float; varying float vA; uniform float uNight; void main(){ gl_FragColor=vec4(vec3(1.,.95,.86)*pow(vA,1.6)*.1*uNight,1.); }`,
        }),
      ),
    ),
  )

  // Post: a small bloom, then ordered dithering into a reduced palette.
  const post = new Scene()
  const blur = keep(
    new ShaderMaterial({
      uniforms: {
        uMap: { value: null },
        uStep: { value: new Vector2() },
        uCut: { value: 0 },
      },
      vertexShader: screenVertex,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      fragmentShader: /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uStep; uniform float uCut;
vec3 tap(float k){ vec3 c=texture2D(uMap,vUv+uStep*k).rgb; return mix(c,c*smoothstep(.62,.98,max(c.r,max(c.g,c.b))),uCut); }
void main(){ gl_FragColor=vec4(tap(0.)*.27+(tap(1.)+tap(-1.))*.22+(tap(2.2)+tap(-2.2))*.11+(tap(3.6)+tap(-3.6))*.035,1.); }`,
    }),
  )
  const finish = keep(
    new ShaderMaterial({
      uniforms: {
        ...shared,
        uMap: { value: scene.texture },
        uGlow: { value: glowA.texture },
        uAlpha: { value: 0 },
        uPan: { value: 0 },
      },
      vertexShader: screenVertex,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      fragmentShader: /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D uMap,uGlow; uniform vec2 uSize; uniform float uAlpha,uNight,uPan;
float dither(vec2 p){ int x=int(mod(p.x,4.)),y=int(mod(p.y,4.)); int i=x+y*4;
 float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
 for(int k=0;k<16;k++) if(k==i) return (m[k]+.5)/16.; return .5; }
void main(){
 vec2 px=floor(vUv*uSize); float d=dither(px);
 float n=fract(sin(dot(floor(px/3.),vec2(12.9898,78.233)))*43758.5453);
 if(uAlpha<.999 && uAlpha*1.3-.15<mix(d,n,.55)) { gl_FragColor=vec4(0.); return; }
 vec3 c=texture2D(uMap,vUv).rgb+texture2D(uGlow,vUv).rgb*mix(.42,.5,uNight);
 c=pow(c,vec3(1.08))*vec3(1.03,.98,1.05);
 c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.02);
 c=mix(vec3(.043,.043,.11),c,.965);
 const float L=17.;
 c=floor(clamp(c,0.,1.)*L+d*.94)/L;
 gl_FragColor=vec4(c,1.);
}`,
    }),
  )
  const screen = add(post, new Mesh(plate, finish)) as Mesh
  function pass(material: ShaderMaterial, to: WebGLRenderTarget | null) {
    screen.material = material
    gl.setRenderTarget(to)
    gl.render(post, flat)
  }

  let width = 0,
    tall = 0,
    detail = 1
  function resize(cssWidth: number, cssHeight: number) {
    const unit =
      max(1.5, (cssHeight / 384) * (cssWidth < cssHeight ? 0.66 : 1)) / detail
    width = max(120, round(cssWidth / unit))
    tall = max(120, round(cssHeight / unit))
    gl.setSize(width, tall, false)
    scene.setSize(width, tall)
    reflection.setSize(round(width / 2), round(tall / 2))
    glowA.setSize(round(width / 3), round(tall / 3))
    glowB.setSize(round(width / 3), round(tall / 3))
    shared.uSize.value.set(width, tall)
  }
  const right = new Vector3(),
    up = new Vector3(),
    front = new Vector3(),
    aimAt = new Vector3()
  function aim(cam: PerspectiveCamera, flip: boolean, sx: number, sy: number) {
    cam.updateProjectionMatrix()
    // An off-centre frustum leaves room for the caption without moving the shot.
    cam.projectionMatrix.elements[8] = sx
    cam.projectionMatrix.elements[9] = flip ? -sy : sy
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
    cam.matrixWorld.extractBasis(right, up, front)
    const t = Math.tan((cam.fov * PI) / 360)
    optics.uRight.value.copy(right)
    optics.uUp.value.copy(up)
    optics.uFront.value.copy(front).negate()
    optics.uLens.value.set(t * cam.aspect, t)
    optics.uShift.value.set(sx, flip ? -sy : sy)
    shared.uEye.value.copy(cam.position)
  }
  type Shot = {
    p: number
    time: number
    alpha: number
    night: number
    px: number
    py: number
    free?: { angle: number; pitch: number; zoom: number } | null
    freeMix: number
  }
  function draw({ p, time, alpha, night, px, py, free, freeMix }: Shot) {
    let [x, y, z, ax, ay, az, sun, sunY, dark, fov] = sample(p)
    const portrait = width < tall
    if (portrait) {
      // A narrow screen looks straight at the dome instead of beside it.
      const k = 1 - clamp((p - 0.04) / 0.11)
      ax -= ax * k
      az -= az * k
      ay += (17 - ay) * k
    }
    if (free && freeMix > 0) {
      const r = (portrait ? 250 : 176) * free.zoom,
        e = free.pitch
      const k = freeMix * freeMix * (3 - 2 * freeMix)
      const to = [
        -52 + cos(free.angle) * cos(e) * r,
        sin(e) * r,
        6 + sin(free.angle) * cos(e) * r,
        -52,
        4,
        6,
      ]
      x += (to[0] - x) * k
      y += (to[1] - y) * k + sin(k * PI) * 18
      z += (to[2] - z) * k
      ax += (to[3] - ax) * k
      ay += (to[4] - ay) * k
      az += (to[5] - az) * k
      fov += (44 - fov) * k
      sun += (0.5 - sun) * k
      sunY += (0.1 - sunY) * k
      dark += (0.34 - dark) * k
    }
    dark = max(dark, night * 0.86)
    if (night > 0.5) sunY = min(sunY, 0.05)
    // Pointer movement shifts the camera sideways while it keeps its aim.
    const dx = ax - x,
      dz = az - z,
      len = Math.hypot(dx, dz) || 1,
      sway = min(4, len * 0.05)
    x += (-dz / len) * px * sway + sin(time * 0.31) * 0.12
    z += (dx / len) * px * sway
    y = max(1.2, y - py * sway * 0.5 + sin(time * 0.43) * 0.1)
    shared.uTime.value = time
    shared.uNight.value = clamp(dark)
    shared.uSun.value.set(-cos(sun), sunY, -sin(sun))
    shared.uShow.value =
      clamp((p - 0.74) * 14) * clamp((0.975 - p) * 26) * (1 - freeMix) +
      freeMix * 0.7 * clamp(dark * 2)
    const wide = clamp((p - 0.05) / 0.1)
    // The opening keeps the dome where the painted skyline has it.
    const sx = portrait
        ? 0
        : -0.24 * wide * (1 - clamp((p - 0.9) * 12) * 0.6) - freeMix * 0.24,
      sy = portrait ? -0.2 * wide * (1 - freeMix * 0.4) : 0
    for (const cam of [lens, mirror]) {
      cam.fov = portrait ? min(72, fov * 1.34) : fov
      cam.aspect = width / tall
    }
    shared.uPoint.value = tall / 2 / Math.tan((lens.fov * PI) / 360)
    drive(time)

    mirror.position.set(x, -y, z)
    aimAt.set(ax, -ay, az)
    mirror.lookAt(aimAt)
    aim(mirror, true, sx, sy)
    shared.uMirror.value = 1
    gl.setRenderTarget(reflection)
    gl.clear()
    gl.render(backdrop, flat)
    gl.render(solid, mirror)

    lens.position.set(x, y, z)
    aimAt.set(ax, ay, az)
    lens.lookAt(aimAt)
    aim(lens, false, sx, sy)
    shared.uMirror.value = 0
    gl.setRenderTarget(scene)
    gl.clear()
    gl.render(backdrop, flat)
    gl.render(solid, lens)
    gl.render(wet, lens)
    gl.render(sparks, lens)

    blur.uniforms.uMap.value = scene.texture
    blur.uniforms.uCut.value = 1
    blur.uniforms.uStep.value.set(3.2 / width, 0)
    pass(blur, glowB)
    blur.uniforms.uMap.value = glowB.texture
    blur.uniforms.uCut.value = 0
    blur.uniforms.uStep.value.set(0, 3.2 / tall)
    pass(blur, glowA)
    finish.uniforms.uAlpha.value = alpha
    pass(finish, null)
  }
  return {
    resize,
    draw,
    // Drop resolution on a slow GPU instead of dropping frames.
    ease() {
      if (detail < 0.62) return false
      detail *= 0.8
      return true
    },
    blank() {
      gl.setRenderTarget(null)
      gl.setClearColor(0, 0)
      gl.clear()
    },
    dispose() {
      trash.reverse().forEach((t) => t.dispose())
    },
    stats: { triangles: world.index.length / 3, crowd: world.crowd.length / 4 },
  }
}
