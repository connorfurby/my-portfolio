import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  type ShaderMaterial,
} from "three"
import { onTrail, POINT } from "./peninsula"
import { onPromenade } from "./verge"

// What grows under trees: ferns, brush, woodland flowers and last year's leaves. Like
// the grass (meadow.ts) it is only there round whoever is walking, but it knows how
// many trees are close by, so lawns stay mown and woods don't. The same spot always
// grows the same thing.
const { floor, sin, cos, hypot, min } = Math
const GAP = 1.5,
  R = 22,
  NEW = 160
type Kind = "fern" | "brush" | "bloom" | "litter"
const kinds: Kind[] = ["fern", "brush", "bloom", "litter"]
const most: Record<Kind, number> = {
  fern: 420,
  brush: 150,
  bloom: 220,
  litter: 520,
}
const dice = (i: number, j: number, k: number) => {
  let h =
    Math.imul(i, 374761393) + Math.imul(j, 668265263) + k * 1274126177 + 77
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
// Each vertex: where it is, across and along whatever it's part of, and what that is.
const shape = (kind: Kind) => {
  const p: number[] = [],
    b: number[] = [],
    idx: number[] = []
  // A strip that climbs, bends over and comes down again.
  const strip = (
    turn: number,
    long: number,
    high: number,
    wide: number,
    part: number,
    steps = 4,
    x = 0,
    z = 0,
  ) => {
    const c = cos(turn),
      s = sin(turn),
      k = p.length / 3
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        out = t * long,
        y = high * (1.9 * t - 1.25 * t * t)
      for (const e of [-1, 1]) {
        p.push(x + c * out - s * e * wide, y, z + s * out + c * e * wide)
        b.push(e, t, part)
      }
      if (i) {
        const o = k + i * 2
        idx.push(o - 2, o - 1, o, o - 1, o + 1, o)
      }
    }
  }
  if (kind === "fern")
    for (let i = 0; i < 8; i++)
      strip(
        i * 2.39996,
        0.5 + ((i * 37) % 10) * 0.028,
        0.42 + ((i * 53) % 10) * 0.03,
        0.12,
        1,
      )
  // Clumps that turn to face whoever is looking: the shader puts them there.
  if (kind === "brush")
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996,
        r = i ? 0.42 * Math.sqrt(i / 9) : 0,
        y = 0.34 + (1 - r * 1.4) * 0.42 * (((i * 7) % 5) / 5 + 0.3),
        k = p.length / 3
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        p.push(cos(a) * r, y, sin(a) * r)
        b.push(u, v, 2)
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  if (kind === "bloom")
    for (let i = 0; i < 5; i++) {
      const a = i * 2.39996,
        x = cos(a) * 0.13 * (i ? 1 : 0),
        z = sin(a) * 0.13 * (i ? 1 : 0),
        high = 0.3 + ((i * 37) % 10) * 0.028
      strip(a, 0.05, high * 1.5, 0.012, 3, 2, x, z)
      strip(a + 2, 0.16, 0.12, 0.05, 1, 2, x, z)
      // Petals: a flat plus sign and an eye.
      const k = p.length / 3,
        X = x + cos(a) * 0.05,
        Z = z + sin(a) * 0.05,
        Y = high * 0.99
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        p.push(X + u * 0.055, Y + v * 0.022, Z + v * 0.05)
        b.push(u, v, 4)
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  if (kind === "litter")
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996,
        r = 0.17 * Math.sqrt(i + 0.4) * 1.25,
        t = i * 1.7,
        k = p.length / 3,
        w = 0.05 + ((i * 7) % 4) * 0.012
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const X = u * w,
          Z = v * w * 0.7
        p.push(
          cos(a) * r + X * cos(t) - Z * sin(t),
          0.03 + (u + 1) * 0.012 * (i % 3),
          sin(a) * r + X * sin(t) + Z * cos(t),
        )
        b.push(u, v, 5 + (i % 4) * 0.2)
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  return { p, b, idx }
}
export function thicket(w: {
  common: string
  material: (v: string, f: string, extra?: object) => ShaderMaterial
  grass(x: number, z: number): number | null
  // How many trees are this close.
  trees(x: number, z: number, far: number): number
  small: boolean
}) {
  const ink = w.material(
    /* glsl */ `
attribute vec4 aSpot; attribute vec2 aTurn; attribute vec3 aPart; varying vec3 vWorld; varying vec3 vPart; varying vec2 vAt; varying float vSeed;
uniform float uTime,uOver; uniform vec3 uEye;
void main(){ float a=aTurn.x*6.283, c=cos(a), s=sin(a), size=aSpot.w; vec3 q=position; q.xz=mat2(c,s,-s,c)*q.xz; q*=size;
 float d=length(aSpot.xz-uEye.xz), edge=1.-smoothstep(${(R * 0.8).toFixed(1)},${(R + 3).toFixed(1)},d); q*=edge;
 float up=q.y*q.y, gust=sin(aSpot.x*.21+aSpot.z*.13-uTime*1.5)*.5+.5;
 q.xz+=(vec2(.83,.55)*(.05+.2*gust*gust*(1.+uOver))+vec2(sin(uTime*3.1+aTurn.x*40.),cos(uTime*2.7+aTurn.x*31.))*.03)*up*step(aPart.z,4.5);
 vec3 at=aSpot.xyz+q;
 if(aPart.z>1.5&&aPart.z<2.5){ vec3 f=normalize(uEye-at), side=normalize(vec3(f.z,0.,-f.x)), v=cross(f,side); at+=(side*aPart.x+v*aPart.y)*.3*size*edge; }
 vWorld=at; vPart=aPart; vAt=aPart.xy; vSeed=aTurn.x; gl_Position=edge<.03?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(at,1.); }`,
    /* glsl */ `
${w.common}
varying vec3 vWorld,vPart; varying vec2 vAt; varying float vSeed; uniform float uMirror; uniform vec4 uFollow;
// Whether it is hiding whoever the camera is following.
float between(vec3 w){ if(uFollow.w<.5) return 0.; vec3 d=uFollow.xyz-uEye; float l=length(d), t=dot(w-uEye,d)/(l*l); return (1.-smoothstep(.7,1.2,length(w-uEye-d*t)))*step(0.,t)*(1.-smoothstep(.92,1.,t)); }
void main(){ if(uMirror>.5) discard; vec3 ray=vWorld-uEye; float dist=length(ray), k=vPart.z, l=.6; vec3 c;
 if(hash(floor(gl_FragCoord.xy)+.5)<max(1.-smoothstep(.9,1.8,dist),between(vWorld)*.92)) discard;
 if(k<1.5){ // A frond: a stem with leaflets off it, narrowing to a point.
  float t=vAt.y, u=abs(vAt.x), row=fract(t*9.-u*.9); if(u>.12&&(u>1.05-t*.95||row>.62)) discard; l=.3+.5*t+.2*row; }
 else if(k<2.5){ vec2 cell=floor(vAt*8.+.5)/8.; float b=hash(cell*17.+vSeed*90.); if(length(cell)+.5*(b-.5)>.86||b>.95) discard; l=.32+.3*cell.y+.42*b; }
 else if(k<3.5) l=.4+.4*vAt.y;
 c=mix(uGrass*.8,mix(uLeafA,uLeafB,clamp(floor(l*5.)/4.,0.,1.)),k<1.5?.55:.8)*mix(.82,1.12,fract(vSeed*7.));
 if(k>3.5&&k<4.5){ if(min(abs(vAt.x),abs(vAt.y))>.42) discard; float pick=fract(vSeed*3.7); c=pick<.35?hex(250.,246.,240.):pick<.6?hex(178.,146.,236.):pick<.82?hex(252.,206.,80.):hex(244.,130.,170.); if(max(abs(vAt.x),abs(vAt.y))<.36) c=hex(250.,190.,60.); c*=min(vec3(1.05),uGain*.64); }
 if(k>4.5){ if(abs(vAt.x)+abs(vAt.y)>1.35) discard; float t=fract(vSeed*9.+k*3.); c=mix(t<.4?hex(132.,88.,56.):t<.75?hex(176.,112.,58.):hex(98.,70.,54.),uLeafA,.25)*min(vec3(1.),uGain*.62)*(1.-.22*step(.1,vAt.x*vAt.y)); }
 c=expose(c); float sh=max(shadeOnce(vWorld,.2),.42*drift_(vWorld.xz)); c*=mix(vec3(1.),uShadeT,sh);
 float back=max(0.,dot(ray/max(dist,.01),uShadeL)); if(k<2.5) c+=c*uGlowC*pow(back,3.)*(1.-sh)*uShadeC.z*.9;
 c=grade(c)*(1.+uFlash*.6); if(uLitN>0) c+=spill(vWorld,vec3(0.,1.,0.))*(.13+c*1.5);
 gl_FragColor=vec4(mix(c,haze(ray),pool(dist,vWorld.y)),.6); }`,
    { side: DoubleSide },
  )
  const share = w.small ? 0.6 : 1,
    beds = kinds.map((kind) => {
      const { p, b, idx } = shape(kind),
        g = new InstancedBufferGeometry(),
        n = floor(most[kind] * share),
        spot = new InstancedBufferAttribute(new Float32Array(n * 4), 4),
        turn = new InstancedBufferAttribute(new Float32Array(n * 2), 2)
      spot.setUsage(DynamicDrawUsage)
      turn.setUsage(DynamicDrawUsage)
      g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3))
      g.setAttribute("aPart", new BufferAttribute(new Float32Array(b), 3))
      g.setAttribute("aSpot", spot)
      g.setAttribute("aTurn", turn)
      g.setIndex(idx)
      g.instanceCount = 0
      const mesh = new Mesh(g, ink)
      mesh.frustumCulled = false
      mesh.visible = false
      return { kind, mesh, g, spot, turn, most: n, n: 0 }
    })
  // What each square grows, worked out the first time anybody is near it: which kind,
  // or -1, then x, y, z, size and turn.
  const grown = new Map<number, Float32Array | null>()
  const grow = (i: number, j: number): Float32Array | null => {
    const x = (i + 0.15 + dice(i, j, 1) * 0.7) * GAP,
      z = (j + 0.15 + dice(i, j, 2) * 0.7) * GAP,
      n = w.trees(x, z, 7.5)
    if (n < 2) return null
    // Fewer at the edge of a wood than in the middle.
    const deep = min(1, n / 4.5),
      // And more in some places than others.
      patch = 0.5 + 0.5 * sin(x * 0.19 + sin(z * 0.13) * 2.2) * sin(z * 0.21),
      r = dice(i, j, 3)
    let kind = -1
    if (r < 0.34 * deep * (0.35 + patch)) kind = 0
    else if (r < 0.46 * deep) kind = 1
    else if (r < 0.46 * deep + 0.09 * (1.2 - patch)) kind = 2
    else if (r < 0.46 * deep + 0.44) kind = 3
    if (kind < 0) return null
    if (
      onTrail(x - POINT[0], z - POINT[1], kind === 3 ? 0 : 1) ||
      onPromenade(x, z, kind === 3 ? 0 : 1.2)
    )
      return null
    const y = w.grass(x, z)
    if (y === null) return null
    // Clear of the path, so nothing hangs over it.
    if (kind < 3)
      for (const [a, b] of [
        [1.1, 0],
        [-1.1, 0],
        [0, 1.1],
        [0, -1.1],
      ])
        if (w.grass(x + a, z + b) === null) return null
    return new Float32Array([
      kind,
      x,
      y - 0.03,
      z,
      0.75 + dice(i, j, 4) * 0.65,
      dice(i, j, 5),
    ])
  }
  let hereI = 2 ** 30,
    hereJ = 0,
    todo = false
  return {
    meshes: beds.map((b) => b.mesh),
    around(x: number, z: number, on: boolean) {
      if (!on) {
        if (beds[0].mesh.visible) beds.forEach((b) => (b.mesh.visible = false))
        return
      }
      const ci = floor(x / GAP),
        cj = floor(z / GAP)
      beds.forEach((b) => (b.mesh.visible = b.n > 0))
      if (hypot(ci - hereI, cj - hereJ) < 2 && !todo) return
      hereI = ci
      hereJ = cj
      todo = false
      if (grown.size > 12000) grown.clear()
      let made = 0
      for (const b of beds) b.n = 0
      const h = Math.ceil((R + 2) / GAP)
      for (let b_ = -h; b_ <= h; b_++)
        for (let a = -h; a <= h; a++) {
          if (a * a + b_ * b_ > h * h) continue
          const key = (ci + a + 8192) * 16384 + cj + b_ + 8192
          let q = grown.get(key)
          if (q === undefined) {
            // A few each frame, so walking into a wood never stutters.
            if (made > NEW) {
              todo = true
              continue
            }
            made++
            grown.set(key, (q = grow(ci + a, cj + b_)))
          }
          if (!q) continue
          const bed = beds[q[0]]
          if (bed.n >= bed.most) continue
          const s = bed.spot.array as Float32Array,
            t = bed.turn.array as Float32Array
          s[bed.n * 4] = q[1]
          s[bed.n * 4 + 1] = q[2]
          s[bed.n * 4 + 2] = q[3]
          s[bed.n * 4 + 3] = q[4]
          t[bed.n * 2] = q[5]
          bed.n++
        }
      for (const b of beds) {
        b.g.instanceCount = b.n
        b.mesh.visible = b.n > 0
        if (b.n) b.spot.needsUpdate = b.turn.needsUpdate = true
      }
    },
    drop: () => beds.forEach((b) => b.g.dispose()),
  }
}
