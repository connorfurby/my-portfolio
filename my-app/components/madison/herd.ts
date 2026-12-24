import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  type IUniform,
} from "three"
import type { Bit, Limb } from "./engine"
import { foldGlsl, jointed } from "./joints"

// Many of the same thing in one go. A herd is a crowd of jointed figures that
// share a body, and a stock is a pile of the same rigid model. Both are one
// draw call however many there are, and neither makes anything new per frame.
export type Herd = {
  // Where one of them is, how it leans, and how big it is.
  put(
    i: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    roll: number,
    size: number,
    frost: number,
    // The ground under it, for its shadow.
    floor: number,
  ): void
  // How the two arms and two legs swing, the head turns, and the arms spread.
  limbs(
    i: number,
    rightArm: number,
    leftArm: number,
    rightLeg: number,
    leftLeg: number,
    head: number,
    body: number,
    rightOut: number,
    leftOut: number,
  ): void
  draw(n: number): void
  drop(): void
}
export type Stock = {
  put(
    i: number,
    x: number,
    y: number,
    z: number,
    yaw?: number,
    size?: number,
    // What to paint the parts that take paint.
    coat?: number,
    // Taller or shorter without getting any wider.
    tall?: number,
  ): void
  // How many, and whether the places changed since last time.
  draw(n: number, moved?: boolean): void
  drop(): void
}
// A box with more to say. `dip` above nought takes that much of the paint the
// thing was given; below nought is a window that lights up after dark. `sides`
// is which of its faces to bother with: right, left, top, bottom, front, back.
export type Slab = [...Required<Bit>, number, number]
export const FACE = { px: 1, nx: 2, py: 4, ny: 8, pz: 16, nz: 32 } as const
export const ALL = 63
export const slab = (b: Bit, dip = 0, sides = ALL): Slab => [
  b[0],
  b[1],
  b[2],
  b[3],
  b[4],
  b[5],
  b[6],
  b[7] ?? 0,
  b[8] ?? 0,
  b[9] ?? 0,
  dip,
  sides,
]

type Shade = { x: number; y: number; z: number; size: number; on: boolean }
// The engine's own insides, lent to this file so it can stay out of that one.
export type Loan = {
  uniforms: Record<string, IUniform>
  common: string
  figureFragment: string
  litFigure: string
  add(mesh: Mesh, ...bin: { dispose(): void }[]): { drop(): void }
  keep<T extends { dispose(): void }>(it: T): T
  shadows: Set<Shade>
}
const { sin, cos } = Math
// Boxes into triangles, leaving out every face nobody can see.
function mould(list: { bits: readonly (Bit | Slab)[]; at?: number[] }[]) {
  const cube = new BoxGeometry(1, 1, 1),
    cp = cube.attributes.position.array,
    cn = cube.attributes.normal.array,
    p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    dips: number[] = [],
    limb: number[] = [],
    hang: number[] = [],
    index: number[] = []
  list.forEach(({ bits, at }, l) => {
    for (const b of bits) {
      const [x, y, z, w, h, d, ink, glow = 0, turn = 0, rise = 0] = b,
        dip = b[10] ?? 0,
        sides = b[11] ?? ALL,
        co = cos(turn),
        si = sin(turn),
        cr = cos(rise),
        sr = sin(rise)
      for (let f = 0; f < 6; f++) {
        if (!(sides & (1 << f))) continue
        const from = p.length / 3
        for (let i = f * 4; i < f * 4 + 4; i++) {
          const u = cp[i * 3] * w,
            up = (cp[i * 3 + 1] + 0.5) * h,
            v = cp[i * 3 + 2] * d * cr - up * sr,
            nv = cn[i * 3 + 2] * cr - cn[i * 3 + 1] * sr
          p.push(
            x + u * co - v * si,
            y + up * cr + cp[i * 3 + 2] * d * sr,
            z + u * si + v * co,
          )
          n.push(
            cn[i * 3] * co - nv * si,
            cn[i * 3 + 1] * cr + cn[i * 3 + 2] * sr,
            cn[i * 3] * si + nv * co,
          )
          c.push(
            ((ink >> 16) & 255) / 255,
            ((ink >> 8) & 255) / 255,
            (ink & 255) / 255,
            glow,
          )
          dips.push(dip)
          limb.push(l)
          if (at) hang.push(at[0], at[1], at[2])
        }
        index.push(from, from + 2, from + 1, from + 2, from + 3, from + 1)
      }
    }
  })
  cube.dispose()
  const g = new InstancedBufferGeometry()
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3))
  g.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3))
  g.setAttribute("paint", new BufferAttribute(new Float32Array(c), 4))
  return { g, dips, limb, hang, index, corners: p.length / 3 }
}
const grouped = (g: BufferGeometry, name: string, most: number, size = 4) => {
  const a = new InstancedBufferAttribute(new Float32Array(most * size), size)
  a.setUsage(DynamicDrawUsage)
  g.setAttribute(name, a)
  return a
}
const send = (a: InstancedBufferAttribute, n: number) => {
  a.clearUpdateRanges()
  a.addUpdateRange(0, n * a.itemSize)
  a.needsUpdate = true
}
// Turned about its own middle: roll, then pitch, then yaw, as a prop is.
const spin = /* glsl */ `
vec3 twist(vec3 v,vec3 t){ float a=cos(t.z),b=sin(t.z); v=vec3(v.x*a-v.y*b,v.x*b+v.y*a,v.z);
 a=cos(t.y); b=sin(t.y); v=vec3(v.x,v.y*a-v.z*b,v.y*b+v.z*a);
 a=cos(t.x); b=sin(t.x); return vec3(v.x*a+v.z*b,v.y,-v.x*b+v.z*a); }`

export function herds(own: Loan) {
  const { uniforms, common, litFigure } = own
  let crowdInk: ShaderMaterial | null = null,
    stockInk: ShaderMaterial | null = null
  // Neither is built until something asks for it, so the page pays nothing.
  const crowd = () =>
      (crowdInk ??= own.keep(
        new ShaderMaterial({
          uniforms,
          side: DoubleSide,
          vertexShader: /* glsl */ `attribute vec4 paint,aAt,aTurn,aSwing,aSide; attribute float aLimb; attribute vec3 aHang; varying vec3 vWorld,vN; varying vec4 vPaint; varying float vUp,vFrost;
${spin}${foldGlsl}
void main(){ int k=int(aLimb+.5); vec3 q=position-aHang, m=normal; vec2 b=k==2?vec2(aSwing.x,aSide.z):k==3?vec2(aSwing.y,aSide.w):k==4?vec2(aSwing.z,0.):k==5?vec2(aSwing.w,0.):k==1?vec2(aSide.x,0.):vec2(aSide.y,0.); fold(aLimb,aHang.y,b.x,-1.,q,m);
 float c=cos(b.x), s=sin(b.x), e=cos(b.y), f=sin(b.y);
 q=vec3(q.x,q.y*c+q.z*s,-q.y*s+q.z*c); m=vec3(m.x,m.y*c+m.z*s,-m.y*s+m.z*c);
 q=vec3(q.x*e-q.y*f,q.x*f+q.y*e,q.z); m=vec3(m.x*e-m.y*f,m.x*f+m.y*e,m.z);
 vPaint=paint; vUp=position.y; vFrost=aTurn.w; vWorld=twist(q+aHang,aTurn.xyz)*aAt.w+aAt.xyz; vN=twist(m,aTurn.xyz); gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
          fragmentShader: own.figureFragment.replace(
            /uniform float uMirror,uFrost;/,
            "varying float vFrost; uniform float uMirror;\n#define uFrost vFrost\n",
          ),
        }),
      )),
    pile = () =>
      (stockInk ??= own.keep(
        new ShaderMaterial({
          uniforms,
          side: DoubleSide,
          vertexShader: /* glsl */ `attribute vec4 paint,aAt,aCoat; attribute float aYaw,aDip; varying vec3 vWorld,vN; varying vec4 vPaint;
uniform float uNight; float dice(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
void main(){ float c=cos(aYaw), s=sin(aYaw); vec3 p=position; p.y*=aCoat.w; p*=aAt.w;
 vWorld=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+aAt.xyz; vN=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c);
 vPaint=paint;
 if(aDip>0.) vPaint.rgb=min(vec3(1.),aCoat.rgb*aDip);
 else if(aDip<0.){ vec3 cell=floor(vec3(-aDip*17.,-aDip*5.3,aAt.x*.37+aAt.z*.71)+.5); float on=step(dice(cell),.08+uNight*.7);
  vPaint=mix(vec4(paint.rgb,.0),vec4(1.,.87,.6,.92),on*(.35+.65*uNight)); }
 gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
          fragmentShader: `${common} varying vec3 vWorld,vN; varying vec4 vPaint; uniform float uMirror;
void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec3 n=normalize(vN), ray=vWorld-uEye; ${litFigure}
 gl_FragColor=vec4(mix(c*(1.+uFlash*.5),haze(ray),pool(length(ray),vWorld.y)*(1.-vPaint.a*.4)),.6); }`,
        }),
      ))
  function herd(limbs: Limb[], most: number): Herd {
    const { g, limb, hang, index, corners } = mould(jointed(limbs))
    g.setAttribute("aLimb", new BufferAttribute(new Float32Array(limb), 1))
    g.setAttribute("aHang", new BufferAttribute(new Float32Array(hang), 3))
    g.setIndex(
      new BufferAttribute(
        corners > 65535 ? new Uint32Array(index) : new Uint16Array(index),
        1,
      ),
    )
    const at = grouped(g, "aAt", most),
      turn = grouped(g, "aTurn", most),
      swing = grouped(g, "aSwing", most),
      side = grouped(g, "aSide", most),
      a = at.array as Float32Array,
      t = turn.array as Float32Array,
      w = swing.array as Float32Array,
      o = side.array as Float32Array,
      pools: Shade[] = Array.from({ length: most }, () => ({
        x: 0,
        y: -90,
        z: 0,
        size: 3,
        on: false,
      }))
    g.instanceCount = 0
    pools.forEach((p) => own.shadows.add(p))
    const mesh = new Mesh(g, crowd()),
      prop = own.add(mesh, g)
    let shown = 0
    return {
      put(i, x, y, z, yaw, pitch, roll, size, frost, floor) {
        const k = i * 4,
          p = pools[i]
        a[k] = x
        a[k + 1] = y
        a[k + 2] = z
        a[k + 3] = size
        t[k] = yaw
        t[k + 1] = pitch
        t[k + 2] = roll
        t[k + 3] = frost
        p.x = x
        p.y = floor
        p.z = z
        p.size = size * 3.1
      },
      limbs(i, ra, la, rl, ll, head, body, ro, lo) {
        const k = i * 4
        w[k] = ra
        w[k + 1] = la
        w[k + 2] = rl
        w[k + 3] = ll
        o[k] = head
        o[k + 1] = body
        o[k + 2] = ro
        o[k + 3] = lo
      },
      draw(n) {
        const many = Math.min(n, most)
        g.instanceCount = many
        mesh.visible = many > 0
        for (let i = Math.min(shown, many); i < Math.max(shown, many); i++)
          pools[i].on = i < many
        shown = many
        if (!many) return
        send(at, many)
        send(turn, many)
        send(swing, many)
        send(side, many)
      },
      drop() {
        prop.drop()
        pools.forEach((p) => own.shadows.delete(p))
      },
    }
  }
  function stock(bits: readonly (Bit | Slab)[], most: number): Stock {
    const { g, dips, index, corners } = mould([{ bits }])
    g.setAttribute("aDip", new BufferAttribute(new Float32Array(dips), 1))
    g.setIndex(
      new BufferAttribute(
        corners > 65535 ? new Uint32Array(index) : new Uint16Array(index),
        1,
      ),
    )
    const at = grouped(g, "aAt", most),
      yaws = grouped(g, "aYaw", most, 1),
      coat = grouped(g, "aCoat", most),
      a = at.array as Float32Array,
      y_ = yaws.array as Float32Array,
      c = coat.array as Float32Array
    g.instanceCount = 0
    const mesh = new Mesh(g, pile()),
      { drop } = own.add(mesh, g)
    return {
      put(i, x, y, z, yaw = 0, size = 1, ink = 0xffffff, tall = 1) {
        const k = i * 4
        a[k] = x
        a[k + 1] = y
        a[k + 2] = z
        a[k + 3] = size
        y_[i] = yaw
        c[k] = ((ink >> 16) & 255) / 255
        c[k + 1] = ((ink >> 8) & 255) / 255
        c[k + 2] = (ink & 255) / 255
        c[k + 3] = tall
      },
      draw(n, moved = true) {
        const many = Math.min(n, most)
        g.instanceCount = many
        mesh.visible = many > 0
        if (!many || !moved) return
        send(at, many)
        send(yaws, many)
        send(coat, many)
      },
      drop,
    }
  }
  return { herd, stock }
}
