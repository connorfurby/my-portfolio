import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three"

// Grass you can walk through. Only the few metres round whoever is walking have
// any: tufts on a grid that moves along with them, each made once as it comes
// into range and left alone after that.
const { floor, abs, sqrt, min, max, hypot, sin } = Math
type Turf = {
  position: Float32Array
  normal: Int8Array | Float32Array
  color: Uint8Array
  fx: Uint8Array
  index: Uint32Array
  height(x: number, z: number): number
  // Two pictures of the map: streets, and what the ground is.
  lines: Uint8Array
  floor: Uint8Array
}
type Where = { x0: number; z0: number; w: number; d: number }
const LAWN = 251,
  PAVE = 3,
  FILE = 8
export type Meadow = ReturnType<typeof meadow>
// Every hand-laid lawn and every piece of paving, filed by the square it is in,
// so a tuft knows whether it is standing on grass or on a path.
function survey(t: Turf, at: Where) {
  const { position: p, normal: n, fx, index } = t,
    wide = Math.ceil(at.w / FILE),
    deep = Math.ceil(at.d / FILE),
    head = new Int32Array(wide * deep).fill(-1),
    tris: number[] = [],
    next: number[] = [],
    whose: number[] = [],
    green: number[] = []
  for (let f = 0; f < index.length; f += 3) {
    const a = index[f],
      lawn = fx[a * 4 + 1] === LAWN
    if (!lawn && fx[a * 4] !== PAVE) continue
    if (n[a * 4 + 1] < 90) continue
    const b = index[f + 1],
      c = index[f + 2],
      ax = p[a * 3],
      az = p[a * 3 + 2],
      bx = p[b * 3],
      bz = p[b * 3 + 2],
      cx = p[c * 3],
      cz = p[c * 3 + 2],
      i0 = max(0, floor((min(ax, bx, cx) - at.x0) / FILE)),
      i1 = min(wide - 1, floor((max(ax, bx, cx) - at.x0) / FILE)),
      j0 = max(0, floor((min(az, bz, cz) - at.z0) / FILE)),
      j1 = min(deep - 1, floor((max(az, bz, cz) - at.z0) / FILE))
    if (i1 < i0 || j1 < j0 || (i1 - i0) * (j1 - j0) > 900) continue
    const k = tris.length
    tris.push(ax, p[a * 3 + 1], az, bx, p[b * 3 + 1], bz, cx, p[c * 3 + 1], cz)
    green.push(lawn ? 1 : 0)
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        next.push(head[j * wide + i])
        whose.push(k)
        head[j * wide + i] = next.length - 1
      }
  }
  const all = new Float32Array(tris)
  // The lawn's height here, null for paving, undefined where nothing was laid.
  return (x: number, z: number, g: number): number | null | undefined => {
    const i = floor((x - at.x0) / FILE),
      j = floor((z - at.z0) / FILE)
    if (i < 0 || j < 0 || i >= wide || j >= deep) return undefined
    let top = -1e9,
      kind = -1
    for (let e = head[j * wide + i]; e >= 0; e = next[e]) {
      const k = whose[e],
        ax = all[k],
        az = all[k + 2],
        ux = all[k + 3] - ax,
        uz = all[k + 5] - az,
        vx = all[k + 6] - ax,
        vz = all[k + 8] - az,
        det = ux * vz - uz * vx
      if (abs(det) < 1e-6) continue
      const px = x - ax,
        pz = z - az,
        s = (px * vz - pz * vx) / det,
        r = (ux * pz - uz * px) / det
      if (s < -0.001 || r < -0.001 || s + r > 1.001) continue
      const y =
        all[k + 1] +
        (all[k + 4] - all[k + 1]) * s +
        (all[k + 7] - all[k + 1]) * r
      if (y > top && abs(y - g) < 1.6) {
        top = y
        kind = green[k / 9]
      }
    }
    return kind < 0 ? undefined : kind ? top : null
  }
}
const spot = (i: number, j: number, k: number) => {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + k * 1274126177
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export function meadow(w: {
  turf: Turf
  at: Where
  cols: number
  rows: number
  common: string
  uniforms: Record<string, { value: unknown }>
  foot(x: number, z: number): number
  small: boolean
}) {
  const { turf, at, cols, rows, foot } = w,
    { lines, floor: cover } = turf,
    laid = survey(turf, at),
    GAP = w.small ? 0.62 : 0.46,
    // How many to a side. It wraps round, so walking only ever makes new ones
    // along the leading edge.
    M = w.small ? 44 : 76,
    N = M * M,
    FAR = (M * GAP) / 2,
    own = new Int32Array(N * 2).fill(2 ** 30),
    spots = new Float32Array(N * 4),
    kinds = new Float32Array(N * 2),
    who = new Vector3(),
    g = new InstancedBufferGeometry()
  // Seven blades to a tuft, each a tapering strip with one bend in it, and a
  // flower on a stalk that most of them keep folded away.
  const p: number[] = [],
    b: number[] = [],
    idx: number[] = []
  const strip = (
    x: number,
    z: number,
    turn: number,
    wide: number,
    tall: number,
    lean: number,
    part: number,
  ) => {
    const c = Math.cos(turn),
      s = sin(turn),
      k = p.length / 3
    for (const [u, v] of [
      [-1, 0],
      [1, 0],
      [-0.75, 0.55],
      [0.75, 0.55],
      [0, 1],
    ]) {
      const l = lean * v * v
      p.push(x + c * u * wide - s * l, v * tall, z + s * u * wide + c * l)
      b.push(v, part)
    }
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4)
  }
  for (let i = 0; i < 7; i++)
    strip(
      sin(i * 2.4) * 0.05 * (1 + i * 0.36),
      sin(i * 2.4 + 1.57) * 0.05 * (1 + i * 0.36),
      i * 1.9,
      0.021,
      0.17 + ((i * 37) % 10) * 0.013,
      0.05 + ((i * 53) % 10) * 0.007,
      0,
    )
  {
    // The flower: a small box on top of a stalk.
    const k = p.length / 3,
      r = 0.032,
      y = 0.235
    for (const [u, v, q] of [
      [-1, -1, -1],
      [1, -1, -1],
      [1, -1, 1],
      [-1, -1, 1],
      [-1, 1, -1],
      [1, 1, -1],
      [1, 1, 1],
      [-1, 1, 1],
    ]) {
      p.push(u * r, y + v * r * 0.7, q * r)
      b.push(1, 1)
    }
    for (const q of [
      [4, 7, 6, 5],
      [0, 4, 5, 1],
      [1, 5, 6, 2],
      [2, 6, 7, 3],
      [3, 7, 4, 0],
    ])
      idx.push(k + q[0], k + q[1], k + q[2], k + q[0], k + q[2], k + q[3])
  }
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3))
  g.setAttribute("aBlade", new BufferAttribute(new Float32Array(b), 2))
  g.setIndex(idx)
  const spotsA = new InstancedBufferAttribute(spots, 4),
    kindsA = new InstancedBufferAttribute(kinds, 2)
  spotsA.setUsage(DynamicDrawUsage)
  kindsA.setUsage(DynamicDrawUsage)
  g.setAttribute("aSpot", spotsA)
  g.setAttribute("aKind", kindsA)
  g.instanceCount = N
  const ink = new ShaderMaterial({
      uniforms: { ...w.uniforms, uFar: { value: FAR }, uWho: { value: who } },
      side: DoubleSide,
      vertexShader: /* glsl */ `
attribute vec4 aSpot; attribute vec2 aKind,aBlade; varying vec3 vWorld; varying vec4 vB; varying float vSeed;
uniform vec4 uMown; uniform float uTime,uFar,uOver; uniform vec3 uWho;
void main(){
 vec2 to=aSpot.xz-uWho.xz; float d=length(to), edge=1.-smoothstep(uFar*.72,uFar*.98,d), size=aSpot.w*edge*step(.5,aKind.x); if(aSpot.x>uMown.x&&aSpot.x<uMown.y&&aSpot.z>uMown.z&&aSpot.z<uMown.w) size=0.;
 float turn=aKind.y*6.28; mat2 m=mat2(cos(turn),sin(turn),-sin(turn),cos(turn)); vec3 q=position; q.xz=m*q.xz;
 float bloom=step(1.5,aKind.x); if(aBlade.y>.5) q*=bloom; q*=size;
 // Gusts cross the lawn in long waves, with a shiver on top.
 float up=aBlade.x*aBlade.x*size, gust=sin(aSpot.x*.21+aSpot.z*.13-uTime*1.5)*.5+.5; gust*=gust*(1.+uOver*1.4);
 vec2 wind=vec2(.83,.55)*(.03+.12*gust)+vec2(sin(uTime*5.+aKind.y*40.),cos(uTime*4.3+aKind.y*31.))*.012*(1.+gust);
 // Whoever is walking treads it flat and pushes the rest aside.
 float tread=(1.-smoothstep(.25,1.05,d))*step(abs(aSpot.y-uWho.y),1.4);
 q.xz+=(wind+normalize(to+.0001)*tread*.3)*up; q.y*=1.-tread*.62;
 vWorld=aSpot.xyz+q; vB=vec4(aBlade,aKind.x,gust); vSeed=aKind.y;
 gl_Position=size<.02?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
      fragmentShader: /* glsl */ `
${w.common}
varying vec3 vWorld; varying vec4 vB; varying float vSeed; uniform float uMirror;
void main(){ if(uMirror>.5) discard; vec3 ray=vWorld-uEye; float dist=length(ray);
 // The same green as the lawn under it, darker at the root and paler at the tip.
 vec3 c=mix(uGrass,uLeafB,.12+.2*step(.7,vSeed))*mix(.74,1.24,vB.x)*(.94+.12*fract(vSeed*7.));
 c=mix(c,c*vec3(1.16,1.1,.72),vB.x*step(.82,fract(vSeed*13.))); c*=1.+.1*vB.w*vB.x;
 if(vB.y>.5) c=(vB.z<2.5?hex(255.,214.,74.):vB.z<3.5?hex(248.,246.,238.):vB.z<4.5?hex(186.,150.,236.):hex(250.,140.,170.))*min(vec3(1.05),uGain*.62);
 c=expose(c); float sh=max(shadeOnce(vWorld,.12),.42*drift_(vWorld.xz)); c*=mix(vec3(1.),uShadeT,sh);
 // Sun through the blades, when it is behind them.
 vec3 r=ray/max(dist,.01); float back=max(0.,dot(r,uShadeL)); c+=c*uGlowC*pow(back,3.)*vB.x*(1.-sh)*uShadeC.z*.8;
 c=grade(c)*(1.+uFlash*.6); if(uLitN>0) c+=spill(vWorld,vec3(0.,1.,0.))*(.13+c*1.5);
 c=mix(c,haze(ray),pool(dist,vWorld.y)); gl_FragColor=vec4(c,.6); }`,
    }),
    mesh = new Mesh(g, ink)
  mesh.frustumCulled = false
  mesh.visible = false
  // Whether there is grass here, and how high it stands.
  const px = cols / at.w,
    pz = rows / at.d,
    grass = (x: number, z: number): number | null => {
      const i = floor((x - at.x0) * px),
        j = floor((z - at.z0) * pz)
      if (i < 0 || j < 0 || i >= cols || j >= rows) return null
      const k = (j * cols + i) * 4,
        h = foot(x, z)
      if (h < 0.5) return null
      const on = laid(x, z, h)
      if (on !== undefined) return on
      if (cover[k] < 140 || cover[k + 1] > 110) return null
      if ((cover[k + 3] - 128) / 24 < 0.45) return null
      const past = (lines[k + 1] - 128) / 7,
        half = abs(lines[k] - 128) / 7 - past
      if (past < 0.45) return null
      if (past > 1.7 && past < 5.1 && half > 2.7) return null
      return h
    }
  let hereI = 2 ** 30,
    hereJ = 0,
    todo = 0
  return {
    mesh,
    grass,
    // Who it is round. Null puts it away.
    around(x: number, y: number, z: number, on: boolean) {
      mesh.visible = on
      if (!on) return
      who.set(x, y, z)
      const ci = floor(x / GAP),
        cj = floor(z / GAP)
      if (ci === hereI && cj === hereJ && !todo) return
      const jumped = hypot(ci - hereI, cj - hereJ) > M / 2
      hereI = ci
      hereJ = cj
      let made = 0
      todo = 0
      const h = M >> 1
      for (let b_ = -h; b_ < h; b_++)
        for (let a = -h; a < h; a++) {
          if (a * a + b_ * b_ > h * h) continue
          const i = ci + a,
            j = cj + b_,
            k = (((j % M) + M) % M) * M + (((i % M) + M) % M)
          if (own[k * 2] === i && own[k * 2 + 1] === j) continue
          // A stride's worth at a time.
          if (made > (jumped ? 1400 : 420)) {
            todo++
            continue
          }
          made++
          own[k * 2] = i
          own[k * 2 + 1] = j
          const r = spot(i, j, 1),
            u = (i + 0.1 + spot(i, j, 2) * 0.8) * GAP,
            v = (j + 0.1 + spot(i, j, 3) * 0.8) * GAP,
            // Thick in some places and worn in others.
            patch =
              sin(u * 0.31 + sin(v * 0.17) * 2) * sin(v * 0.27 + 1.7) * 0.5 +
              0.5,
            y = r < 0.86 + patch * 0.14 ? grass(u, v) : null
          kinds[k * 2] =
            y === null
              ? 0
              : r > 0.05 * patch + 0.012
                ? 1
                : 2 + floor(spot(i, j, 5) * 3.99)
          kinds[k * 2 + 1] = spot(i, j, 4)
          spots[k * 4] = u
          spots[k * 4 + 1] = (y ?? 0) - 0.02
          spots[k * 4 + 2] = v
          spots[k * 4 + 3] =
            (0.72 + spot(i, j, 6) * 0.6) * (0.75 + sqrt(patch) * 0.55)
        }
      if (made) spotsA.needsUpdate = kindsA.needsUpdate = true
    },
    drop() {
      g.dispose()
      ink.dispose()
    },
  }
}
