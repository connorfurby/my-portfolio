import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  type ShaderMaterial,
} from "three"
import { habits } from "./grow"

// Trees with a far side. Across the lake a tree is a picture, but near enough
// to walk under it, it turns into a trunk, a handful of limbs and two dozen
// clumps of leaves. Every clump turns to face the camera and is lit as if it
// were round, so the crown has a sunny side, a dark underside, and light coming
// through it from behind. The two fade into each other with the same dots.
const { sin, cos, sqrt, PI, floor, hypot, abs } = Math
const CLUMPS = 42,
  LIMBS = 7,
  // How many can be solid at once, and from how far.
  MOST = 110
export const NEAR = 60
// The four tones each picture is painted in, darkest first.
const crowns = [
  ["#0f1026", "#18163c", "#2a2153", "#302242"],
  ["#0f1026", "#18163c", "#302242", "#302242"],
  ["#0f1026", "#18163c", "#231d4b", "#302242"],
  ["#18163c", "#231a37", "#362450", "#533569"],
  ["#231a37", "#412c4c", "#8c2f44", "#b84a41"],
  ["#231a37", "#603c5b", "#b84a41", "#e87a45"],
  ["#11102a", "#201a41", "#302242", "#442c5a"],
  ["#302242", "#72455f", "#cc9175", "#ffc49d"],
]
const vec = (hex: string) =>
  `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join()})`
const tones = `vec3 tone_(float k,float i){ ${crowns
  .map(
    (row, k) =>
      `if(k<${k}.5) return i<.5?${vec(row[0])}:i<1.5?${vec(row[1])}:i<2.5?${vec(row[2])}:${vec(row[3])};`,
  )
  .join(" ")} return vec3(.2); }`
// Where a spot in a round crown ends up, for each habit of growing.
const shape = `vec4 habit_(float k){ ${habits
  .map(
    (h, i) =>
      `if(k<${i + 3}.5) return vec4(${[h.up, h.wide, h.tall].map((v) => (v / 80).toFixed(4)).join()},${h.taper.toFixed(2)});`,
  )
  .join(" ")} return vec4(.6,.3,.3,0.); }
vec3 crown_(float k,vec3 q){ vec4 h=habit_(k); float s=1.-h.w*q.y*.6; return vec3(q.x*h.y*s,h.x+q.y*h.z,q.z*h.y*s); }`
const uniformsIn = `uniform float uTime,uNear; uniform vec3 uEye;`

type Deps = {
  material: (v: string, f: string, extra?: object) => ShaderMaterial
  keep: <T extends { dispose(): void }>(v: T) => T
  add: (m: Mesh) => void
  common: string
  uniforms: Record<string, { value: unknown }>
  // x, y, z, size and kind for each.
  lists: Float32Array[]
}
export function flora({ material, keep, add, common, uniforms, lists }: Deps) {
  uniforms.uNear = { value: 0 }
  const place = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4),
    what = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2)
  place.setUsage(DynamicDrawUsage)
  what.setUsage(DynamicDrawUsage)
  const batch = (
    parts: Record<string, [number[], number]>,
    index: number[],
    ink: ShaderMaterial,
  ) => {
    const g = keep(new InstancedBufferGeometry())
    for (const name in parts)
      g.setAttribute(
        name,
        new BufferAttribute(new Float32Array(parts[name][0]), parts[name][1]),
      )
    g.setIndex(index)
    g.setAttribute("aPlace", place)
    g.setAttribute("aWhat", what)
    g.instanceCount = 0
    const mesh = new Mesh(g, ink)
    add(mesh)
    mesh.visible = false
    return mesh as Mesh<InstancedBufferGeometry>
  }
  // Spots spread evenly over a ball, with a few inside to stop it being hollow.
  const spots = Array.from({ length: CLUMPS }, (_, i) => {
    const inner = i >= CLUMPS - 6,
      n = inner ? 6 : CLUMPS - 6,
      j = inner ? i - (CLUMPS - 6) : i,
      y = 1 - (2 * (j + 0.5)) / n,
      r = sqrt(1 - y * y),
      a = j * 2.39996 + (inner ? 1 : 0),
      s = inner ? 0.34 : 0.72
    return [cos(a) * r * s, y * s, sin(a) * r * s]
  })
  const corner: number[] = [],
    leaf: number[] = [],
    order: number[] = [],
    index: number[] = []
  spots.forEach((p, i) => {
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      corner.push(u, v, 0)
      leaf.push(p[0], p[1], p[2])
      order.push(i)
    }
    const k = i * 4
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  })
  const leaves = batch(
    {
      position: [corner, 3],
      aLeaf: [leaf, 3],
      aNo: [order, 1],
    },
    index,
    material(
      /* glsl */ `
${uniformsIn} attribute vec3 aLeaf; attribute float aNo; attribute vec4 aPlace; attribute vec2 aWhat;
varying vec3 vWorld; varying vec2 vQ; flat varying vec3 vOut; flat varying float vKind,vId,vAway,vUp,vWide;
${shape}
void main(){ float k=aWhat.x, seed=aWhat.y, fir=step(k,2.5), turn=seed*6.283, c=cos(turn), s=sin(turn);
 vec3 l=vec3(aLeaf.x*c-aLeaf.z*s,aLeaf.y,aLeaf.x*s+aLeaf.z*c); vec3 p=crown_(k,l); float r=.088+.036*fract(aNo*.37+seed);
 if(fir>.5){ float h=(aNo+.5)/${CLUMPS}., a=aNo*2.39996+turn, w=(1.-h)*.2; p=vec3(cos(a)*w,.1+h*.84,sin(a)*w); r=.03+(1.-h)*.105; l=vec3(cos(a),h*.6,sin(a)); }
 vec3 at=aPlace.xyz+p*aPlace.w; float sway=sin(uTime*1.1+aPlace.x+p.y*3.)*.5+sin(uTime*2.3+aNo)*.22; at.xz+=vec2(.8,.6)*sway*.012*aPlace.w*p.y;
 vec3 f=normalize(uEye-at), side=normalize(vec3(f.z,0.,-f.x)), up=cross(f,side); vec2 q=position.xy*vec2(1.12,fir>.5?.8:.96);
 vWorld=at+(side*q.x+up*q.y+f*.25)*r*aPlace.w; vOut=normalize(l+vec3(0.,.12,0.)); vQ=position.xy; vKind=k; vWide=r*aPlace.w; vId=aNo+seed*97.; vUp=clamp(l.y*.7+.5,0.,1.);
 vAway=length(aPlace.xz-uEye.xz); gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
      /* glsl */ `
${common}
varying vec3 vWorld; varying vec2 vQ; flat varying vec3 vOut; flat varying float vKind,vId,vAway,vUp,vWide; uniform float uMirror,uNear; uniform vec3 uStadium;
${tones}
uniform vec4 uFollow;
// How much something is in the way of whoever the camera is following.
float inWay(vec3 w,float wide){ if(uFollow.w<.5) return 0.; vec3 d=uFollow.xyz-uEye; float l=length(d), t=dot(w-uEye,d)/(l*l); return (1.-smoothstep(wide*.7,wide,length(w-uEye-d*t)))*step(0.,t)*(1.-smoothstep(.87,.96,t)); }
void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec3 ray=vWorld-uEye; float dist=length(ray);
 if(hash(floor(gl_FragCoord.xy)+.5)<max(max(1.-smoothstep(1.2,3.6,dist),inWay(vWorld,3.)*.88),smoothstep(uNear*.82,uNear,vAway))) discard;
 // The nearer it is the smaller the leaves, so a leaf is always a few pixels across
 // and never a slab. One size melts into the next with the usual dots.
 float fine=clamp(floor(log2(vWide*17./max(dist,1.))+.5+.3*(hash(floor(gl_FragCoord.xy)+3.)-.5)),0.,4.), grain=(vKind<2.5?5.:5.5)*exp2(fine);
 vec2 big=floor(vQ*5.+.5), cell=floor(vQ*grain+.5), at=cell/grain; float bunch=hash(big+vId*3.7), leafy=hash(cell+vId*1.9), bit=fine<.5?bunch:mix(leafy,bunch,.34), r=length(at*vec2(1.,1.06));
 // Ragged at the edge, with gaps to see through between the bunches.
 if(r+.42*(bit-.5)>.88||leafy>.965-.03*fine||(fine>.5&&bunch*.62+leafy*.38>.86-.02*fine)) discard;
 // Round clumps on a round crown.
 vec3 v=normalize(-ray), side=normalize(vec3(v.z,0.,-v.x)), up=cross(v,side), n=normalize(vOut*.75+(side*at.x+up*at.y)*1.15+v*.3);
 vec3 sun=normalize(uShadeL+vec3(0.,.35,0.)); float l=.5+.5*dot(n,sun); l=l*(.5+.5*vUp)+.34*(bit-.5)+.16*(fract(vId*.37)-.5)+.12*at.y; l=clamp((l-.42)*1.5+.45,0.,1.);
 vec3 c=tone_(vKind,clamp(floor(l*4.4),0.,3.)); float lum=dot(c,vec3(.3,.55,.15));
 if(vKind<2.5) c=mix(c*uGain,mix(uLeafA*.62,uLeafB*.8,smoothstep(.1,.95,l)),uLeaf*.85);
 else c=mix(c,mix(uLeafA*.82,uLeafB,floor(smoothstep(.1,.95,l)*(4.+fine)+.5)/(4.+fine)),uLeaf);
 // The shaded side has leaves in it as well.
 c*=mix(mix(.8,1.2,floor(leafy*3.99)/3.),1.,smoothstep(.1,.55,l));
 // No two crowns are quite the same green.
 c*=mix(vec3(.9,.97,.9),vec3(1.1,1.03,.94),fract(vId*.618));
 // Leaves let light through: the far side of the crown glows toward the sun.
 float back=pow(max(0.,dot(normalize(ray),uShadeL)),3.)*(1.-r*.4); c+=mix(uLeafB,uGlowC,.5)*back*(.16+.4*bit)*(1.-uNight)*(1.-uOver*.8);
 c=mix(c,uSnowC,uSnow*step(.45,bit)*step(.3,n.y)*.9);
 c*=mix(vec3(1.),uShadeT,shadeOnce(vWorld+vec3(0.,.4,0.),7.)*.8);
 c*=1.+uFlash*.5; c=grade(c); c+=c*exp(-dot(vWorld-uStadium,vWorld-uStadium)/52000.)*uNight*.7;
 gl_FragColor=vec4(mix(c,haze(ray),pool(dist,vWorld.y)),.6); }`,
      { side: DoubleSide },
    ),
  )
  // The trunk, then limbs that reach for some of the clumps.
  const ring: number[] = [],
    goal: number[] = [],
    wood: number[] = []
  for (let b = 0; b <= LIMBS; b++) {
    const q = b ? spots[(b * 5) % (CLUMPS - 6)] : [0, -0.1, 0],
      base = ring.length / 3,
      steps = b ? 2 : 3
    for (let s = 0; s <= steps; s++)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2 + b
        ring.push(cos(a), s / steps, sin(a))
        goal.push(q[0] * 0.95, q[1] * 0.95, q[2] * 0.95, b)
      }
    for (let s = 0; s < steps; s++)
      for (let i = 0; i < 5; i++) {
        const o = base + s * 5,
          j = (i + 1) % 5
        wood.push(o + i, o + 5 + i, o + 5 + j, o + i, o + 5 + j, o + j)
      }
  }
  const trunks = batch(
    { position: [ring, 3], aGoal: [goal, 4] },
    wood,
    material(
      /* glsl */ `
${uniformsIn} attribute vec4 aGoal; attribute vec4 aPlace; attribute vec2 aWhat; varying vec3 vWorld,vN; varying vec2 vQ; varying float vAway;
${shape}
void main(){ float k=aWhat.x, turn=aWhat.y*6.283, c=cos(turn), s=sin(turn), t=position.y; bool fir=k<2.5; vec4 h=habit_(k);
 vec3 q=vec3(aGoal.x*c-aGoal.z*s,aGoal.y,aGoal.x*s+aGoal.z*c), fork=vec3(0.,h.x-h.z*.95,0.), end=crown_(k,q); float thick; vec3 p;
 if(aGoal.w<.5){ end=fir?vec3(0.,.9,0.):vec3(0.,h.x+h.z*.2,0.); p=end*t; thick=mix(.02,fir?.004:.009,t)*(1.+.9*exp(-t*14.)); }
 else { p=mix(fork,end,t)+vec3(0.,.03*sin(t*3.14),0.); thick=mix(.01,.003,t)*(fir?0.:1.); if(fir) p=vec3(0.,.3,0.); }
 vN=vec3(position.x,0.,position.z); vQ=vec2(atan(position.z,position.x),t+aGoal.w); vWorld=aPlace.xyz+(p+vN*thick)*aPlace.w-vec3(0.,.25*(1.-t)*step(aGoal.w,.5),0.);
 vAway=length(aPlace.xz-uEye.xz); gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
      /* glsl */ `
${common}
varying vec3 vWorld,vN; varying vec2 vQ; varying float vAway; uniform float uMirror,uNear;
void main(){ if(uMirror>.5&&vWorld.y<.2) discard; vec3 ray=vWorld-uEye; float dist=length(ray);
 if(hash(floor(gl_FragCoord.xy)+.5)<max(1.-smoothstep(.8,2.2,dist),smoothstep(uNear*.82,uNear,vAway))) discard;
 vec3 n=normalize(vN); float l=.5+.5*dot(n,normalize(uShadeL*vec3(1.,.2,1.))), ridge=hash(vec2(floor(vQ.x*4.),floor(vWorld.y*3.+hash(vec2(floor(vQ.x*4.),2.))*3.)));
 vec3 c=mix(hex(22.,18.,58.)*uGain,hex(66.,48.,44.)*uGain,smoothstep(1.1,1.5,uGain.g)); c*=.62+.62*l+.3*(ridge-.5);
 c=mix(c,uSnowC,uSnow*step(.6,ridge)*step(.55,l)*.8);
 c*=mix(vec3(1.),uShadeT,shadeOnce(vWorld+vec3(0.,.4,0.),7.)*.8); c=grade(c*(1.+uFlash*.5));
 gl_FragColor=vec4(mix(c,haze(ray),pool(dist,vWorld.y)),.6); }`,
      { side: DoubleSide },
    ),
  )
  // Every tree by where it stands, so only the nearby ones are ever looked at.
  const EACH = 32,
    plots = new Map<number, number[]>(),
    plot = (x: number, z: number) =>
      (floor(x / EACH) + 2048) * 4096 + floor(z / EACH) + 2048
  for (const list of lists)
    for (let i = 0; i < list.length; i += 5) {
      if (list[i + 4] > 7.5 || !list[i + 3]) continue
      const k = plot(list[i], list[i + 2]),
        had = plots.get(k)
      if (had) had.push(...Array.from(list.subarray(i, i + 5)))
      else plots.set(k, Array.from(list.subarray(i, i + 5)))
    }
  return {
    // The trees round a spot, nearest first: x, y, z and how tall.
    near(x: number, z: number, far: number) {
      const found: [number, number, number, number, number][] = [],
        r = Math.ceil(far / EACH)
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++) {
          const list = plots.get(plot(x + i * EACH, z + j * EACH))
          if (!list) continue
          for (let k = 0; k < list.length; k += 5) {
            const d = hypot(list[k] - x, list[k + 2] - z)
            if (list[k + 3] > 0 && d < far)
              found.push([list[k], list[k + 1], list[k + 2], list[k + 3], d])
          }
        }
      return found.sort((a, b) => a[4] - b[4])
    },
    // How many of them there are, quickly.
    count(x: number, z: number, far: number) {
      let n = 0
      for (let i = floor((x - far) / EACH); i <= floor((x + far) / EACH); i++)
        for (
          let j = floor((z - far) / EACH);
          j <= floor((z + far) / EACH);
          j++
        ) {
          const list = plots.get(plot(i * EACH + 1, j * EACH + 1))
          if (!list) continue
          for (let k = 0; k < list.length; k += 5)
            if (list[k + 3] > 0 && hypot(list[k] - x, list[k + 2] - z) < far)
              n++
        }
      return n
    },
    // Takes out the trees this says yes to. Told nothing, it puts them all back.
    fell(gone?: (x: number, y: number, z: number, size: number) => boolean) {
      plots.forEach((list) => {
        for (let k = 0; k < list.length; k += 5) {
          const size = abs(list[k + 3])
          list[k + 3] = gone?.(list[k], list[k + 1], list[k + 2], size)
            ? -size
            : size
        }
      })
    },
    // `bare` is winter, when the pictures know better than the clumps do.
    see(
      x: number,
      y: number,
      z: number,
      reach: number,
      bare: boolean,
      out: (x: number, y: number, z: number, size: number) => boolean,
    ) {
      let n = 0,
        far = y > 160 ? 0 : NEAR * reach
      const p = place.array as Float32Array,
        w = what.array as Float32Array,
        r = Math.ceil(far / EACH)
      // In a wood there are more than enough, so the edge comes in.
      const near: [number, number[], number][] = []
      if (far)
        for (let i = -r; i <= r; i++)
          for (let j = -r; j <= r; j++) {
            const list = plots.get(plot(x + i * EACH, z + j * EACH))
            if (!list) continue
            for (let k = 0; k < list.length; k += 5) {
              if (list[k + 3] <= 0) continue
              const d = hypot(list[k] - x, list[k + 2] - z)
              if (d < far) near.push([d, list, k])
            }
          }
      if (near.length > MOST) {
        near.sort((a, b) => a[0] - b[0])
        far = near[MOST][0]
      }
      for (const [d, list, k] of near) {
        if (d >= far || n === MOST) continue
        const kind = floor(list[k + 4])
        if (bare && kind > 2.5) continue
        if (
          out(list[k], list[k + 1] + list[k + 3] / 2, list[k + 2], list[k + 3])
        )
          continue
        p.set([list[k], list[k + 1], list[k + 2], list[k + 3]], n * 4)
        w[n * 2] = kind
        w[n * 2 + 1] = abs(sin(list[k] * 12.9 + list[k + 2] * 7.3) * 437.5) % 1
        n++
      }
      uniforms.uNear.value = far
      for (const m of [leaves, trunks]) {
        m.visible = n > 0
        m.geometry.instanceCount = n
      }
      if (!n) return
      for (const a of [place, what]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, n * a.itemSize)
        a.needsUpdate = true
      }
    },
  }
}
