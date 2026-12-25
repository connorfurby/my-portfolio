import {
  AdditiveBlending,
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from "three"

// Every lamp in the city, found by looking for it: something small, higher than a
// person, that glows from three sides at once. Windows glow too, but only the
// one way. After dark the nearest few light the street for real, and each
// has a cone of lit air under it.
const { floor, abs, min, max, hypot, cos, sin, PI } = Math
type Built = {
  position: Float32Array
  normal: Int8Array | Float32Array
  color: Uint8Array
  fx: Uint8Array
  index: Uint32Array
  height(x: number, z: number): number
}
export type Post = { x: number; y: number; z: number; g: number; ink: number }
const CELL = 40,
  CONES = 18,
  // What campus.ts marks a light with.
  LIGHT = 2
export function lamplight(
  w: Built,
  common: string,
  uniforms: Record<string, { value: unknown }>,
) {
  const { position: p, normal: n, color: c, fx, index } = w,
    posts: Post[] = [],
    grid = new Map<string, Post[]>(),
    at = (x: number, z: number) => floor(x / CELL) + "," + floor(z / CELL)
  type Lump = Post & { sides: number; low: number }
  const lumps = new Map<string, Lump[]>()
  for (let f = 0; f < index.length; f += 3) {
    const a = index[f]
    if (fx[a * 4] !== LIGHT || c[a * 4 + 3] < 150) continue
    const red = c[a * 4],
      blue = c[a * 4 + 2]
    // Warm or white ones. Anything else is a sign.
    if (red < 170 || blue > red + 24) continue
    const b = index[f + 1],
      d = index[f + 2],
      x0 = min(p[a * 3], p[b * 3], p[d * 3]),
      x1 = max(p[a * 3], p[b * 3], p[d * 3]),
      y0 = min(p[a * 3 + 1], p[b * 3 + 1], p[d * 3 + 1]),
      y1 = max(p[a * 3 + 1], p[b * 3 + 1], p[d * 3 + 1]),
      z0 = min(p[a * 3 + 2], p[b * 3 + 2], p[d * 3 + 2]),
      z1 = max(p[a * 3 + 2], p[b * 3 + 2], p[d * 3 + 2])
    if (x1 - x0 > 1.7 || z1 - z0 > 1.7 || y1 - y0 > 2) continue
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      g = max(0, w.height(x, z))
    if (y0 - g < 2.3 || y1 - g > 10) continue
    const nx = n[a * 4],
      nz = n[a * 4 + 2],
      side =
        abs(n[a * 4 + 1]) > 100
          ? 16
          : abs(nx) > abs(nz)
            ? nx > 0
              ? 1
              : 2
            : nz > 0
              ? 4
              : 8,
      k = at(x, z),
      box = lumps.get(k) ?? [],
      was = box.find((q) => hypot(q.x - x, q.z - z) < 1.1)
    if (was) {
      was.sides |= side
      was.y = max(was.y, y1)
    } else {
      box.push({
        x,
        y: y1,
        z,
        g,
        low: y0,
        sides: side,
        ink: (red << 16) | (c[a * 4 + 1] << 8) | blue,
      })
      lumps.set(k, box)
    }
  }
  lumps.forEach((box, k) => {
    const kept: Post[] = []
    for (const q of box) {
      const { sides: s } = q,
        round_ = (s & 1) + ((s >> 1) & 1) + ((s >> 2) & 1) + ((s >> 3) & 1)
      // Lit from three ways at least, so it isn't a window.
      if (round_ < 3) continue
      if (kept.some((o) => hypot(o.x - q.x, o.z - q.z) < 4)) continue
      kept.push({ ...q, y: q.y - 0.35 })
    }
    if (kept.length) grid.set(k, kept)
    posts.push(...kept)
  })
  // ---------------------------------------------------------------- lit air
  const g = new InstancedBufferGeometry(),
    P: number[] = [],
    U: number[] = [],
    idx: number[] = [],
    SIDES = 10
  for (let i = 0; i <= SIDES; i++) {
    const a = (i / SIDES) * PI * 2
    P.push(cos(a), 0, sin(a), cos(a), -1, sin(a))
    U.push(0, 1)
    if (i < SIDES) {
      const k = i * 2
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3))
  g.setAttribute("aDown", new BufferAttribute(new Float32Array(U), 1))
  g.setIndex(idx)
  const place = new InstancedBufferAttribute(new Float32Array(CONES * 4), 4),
    tint = new InstancedBufferAttribute(new Float32Array(CONES * 4), 4)
  place.setUsage(DynamicDrawUsage)
  tint.setUsage(DynamicDrawUsage)
  g.setAttribute("aPlace", place)
  g.setAttribute("aTint", tint)
  g.instanceCount = 0
  const ink = new ShaderMaterial({
      uniforms,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
attribute float aDown; attribute vec4 aPlace,aTint; varying vec4 vC; varying vec3 vN,vAt; varying float vDown;
void main(){ float r=mix(.22,2.5,aDown); vec3 q=aPlace.xyz+vec3(position.x*r,-aDown*aPlace.w,position.z*r); vN=vec3(position.x,.2,position.z); vAt=q; vDown=aDown; vC=aTint; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: /* glsl */ `
${common}
varying vec4 vC; varying vec3 vN,vAt; varying float vDown;
void main(){ vec3 r=normalize(vAt-uEye); float face=abs(dot(normalize(vN.xz),normalize(r.xz+.0001))), soft=face*face, near_=smoothstep(1.2,4.5,length(vAt-uEye));
 float dust=.72+.5*noise(vAt.xz*1.3+vec2(uTime*.13,vAt.y*1.6-uTime*.2)); float k=vC.w*soft*pow(1.-vDown,1.5)*dust*near_*(1.+uOver*.8+max(0.,uMist-1.)*.35);
 gl_FragColor=vec4(vC.rgb*k,1.); }`,
    }),
    cones = new Mesh(g, ink)
  cones.frustumCulled = false
  const near: [number, Post][] = []
  return {
    posts,
    cones,
    // The nearest few lamps with how strong each should be. The last of them is
    // always fading out, so none of them ever pops.
    light(
      x: number,
      y: number,
      z: number,
      dark: number,
      most: number,
      to: (q: Post, k: number, far: number) => void,
    ) {
      near.length = 0
      if (dark > 0.02 && y < 90) {
        const i = floor(x / CELL),
          j = floor(z / CELL)
        for (let a = -2; a < 3; a++)
          for (let b = -2; b < 3; b++)
            for (const q of grid.get(i + a + "," + (j + b)) ?? [])
              near.push([hypot(q.x - x, q.y - y, q.z - z), q])
        near.sort((a, b) => a[0] - b[0])
      }
      const cut = near[most]?.[0] ?? 80
      for (let k = 0; k < min(most, near.length); k++) {
        const [d, q] = near[k]
        to(q, dark * min(1, (cut - d) / 14) * min(1, max(0, 78 - d) / 20), d)
      }
      const m = min(CONES, near.length),
        far = near[CONES]?.[0] ?? 90
      for (let k = 0; k < m; k++) {
        const [d, q] = near[k],
          s = dark * 0.34 * min(1, (far - d) / 18) * min(1, max(0, 84 - d) / 24)
        place.setXYZW(k, q.x, q.y, q.z, max(1, q.y - q.g))
        tint.setXYZW(
          k,
          ((q.ink >> 16) & 255) / 255,
          (((q.ink >> 8) & 255) / 255) * 0.86,
          ((q.ink & 255) / 255) * 0.62,
          max(0, s),
        )
      }
      g.instanceCount = m
      cones.visible = m > 0
      if (m) place.needsUpdate = tint.needsUpdate = true
    },
    drop() {
      g.dispose()
      ink.dispose()
    },
  }
}
