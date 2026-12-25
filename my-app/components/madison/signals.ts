// Traffic lights that really run the traffic, walk signs that really run the
// crosswalks, and stop signs everywhere else. One mesh for the whole town: each
// lamp works out from the clock whether it is its turn, the same way roads.ts
// does for the cars.
import { point, skew, type Network } from "./roads"
const { sin, cos, atan2, min, max } = Math
type Height = (x: number, z: number) => number
// Position, normal, paint with glow, and for lamps: the corner's own clock, which
// half of the cycle, and which lamp it is. 0 is no lamp at all.
export type Signals = {
  position: Float32Array
  normal: Float32Array
  paint: Float32Array
  lamp: Float32Array
  index: Uint32Array
}
const post = 0x4a4660,
  box_ = 0x2a2440,
  hood = 0x3a3452
export function signals(net: Network, height: Height): Signals {
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    l: number[] = [],
    idx: number[] = []
  // Facing +z before it is turned.
  let ox = 0,
    oy = 0,
    oz = 0,
    yaw = 0
  const sides: [number[], number[][]][] = [
    [
      [0, 0, 1],
      [
        [-1, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [-1, 1, 1],
      ],
    ],
    [
      [0, 0, -1],
      [
        [1, 0, -1],
        [-1, 0, -1],
        [-1, 1, -1],
        [1, 1, -1],
      ],
    ],
    [
      [1, 0, 0],
      [
        [1, 0, 1],
        [1, 0, -1],
        [1, 1, -1],
        [1, 1, 1],
      ],
    ],
    [
      [-1, 0, 0],
      [
        [-1, 0, -1],
        [-1, 0, 1],
        [-1, 1, 1],
        [-1, 1, -1],
      ],
    ],
    [
      [0, 1, 0],
      [
        [-1, 1, 1],
        [1, 1, 1],
        [1, 1, -1],
        [-1, 1, -1],
      ],
    ],
    [
      [0, -1, 0],
      [
        [-1, 0, -1],
        [1, 0, -1],
        [1, 0, 1],
        [-1, 0, 1],
      ],
    ],
  ]
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ink: number,
    lamp: [number, number, number] = [0, 0, 0],
    glow = 0,
  ) => {
    const co = cos(yaw),
      si = sin(yaw),
      put = (u: number, v: number) => [u * co + v * si, v * co - u * si]
    for (const [q, corners] of sides) {
      const k = p.length / 3,
        [nx, nz] = put(q[0], q[2])
      for (const [a, b, e] of corners) {
        const [u, v] = put(x + (a * w) / 2, z + (e * d) / 2)
        p.push(ox + u, oy + y + b * h, oz + v)
        n.push(nx, q[1], nz)
        c.push(
          ((ink >> 16) & 255) / 255,
          ((ink >> 8) & 255) / 255,
          (ink & 255) / 255,
          glow,
        )
        l.push(...lamp)
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  }
  const o = [0, 0, 0, 0]
  net.nodes.forEach((node) => {
    // State Street and the avenue have signals of their own.
    if (node.avenue || node.arms.some((a) => a.e.shut)) return
    if (node.arms.length < 3) return
    const big = max(...node.arms.map((a) => a.e.half))
    node.arms.forEach(({ e, end, way }) => {
      // Which way cars come in: toward the corner, unless it only runs out.
      const inward = end === 1 ? 1 : -1
      if (e.one && e.one !== inward) return
      if (e.long < 24) return
      const lit = node.lights
      // Only the smaller street stops where there are no lights.
      if (!lit && e.half > big - 0.4 && node.arms.length === 3) return
      const far = e.short[end] + (lit ? 0.6 : 3.4),
        at = end === 1 ? e.long - far : far
      point(e, at, 0, o)
      const dx = o[2] * inward,
        dz = o[3] * inward
      // The near right corner, looking the way the cars go.
      const right = e.half + 1.35
      ox = o[0] - dz * right
      oz = o[1] + dx * right
      oy = height(ox, oz)
      // Faces the drivers, so away from the corner.
      yaw = atan2(-dx, -dz)
      if (!lit) {
        box(0, 0, 0, 0.16, 2.9, 0.16, 0x9a94ae)
        box(0, 2.35, 0.1, 1.06, 0.74, 0.08, 0xd22a3e, undefined, 0.25)
        box(0, 2.19, 0.1, 0.74, 1.06, 0.08, 0xd22a3e, undefined, 0.25)
        box(0, 2.62, 0.16, 0.72, 0.2, 0.05, 0xfff6ec, undefined, 0.4)
        return
      }
      const main = skew(way, node.axis) < 0.7 ? 1 : 2,
        clock = node.offset,
        reach = min(6.4, e.half * (e.one ? 1.15 : 0.72) + 1.4)
      box(0, 0, 0, 0.5, 0.5, 0.5, box_)
      box(0, 0.5, 0, 0.26, 6, 0.26, post)
      // Over the road to their left, which is -x once it faces them.
      box(-reach / 2, 6.1, 0, reach, 0.18, 0.18, post)
      const head = (x: number, y: number, z: number, s = 1) => {
        box(x, y, z, 0.62 * s, 1.75 * s, 0.4, box_)
        box(x, y + 1.75 * s, z + 0.1, 0.7 * s, 0.1, 0.62, hood)
        ;[0.1, 0.65, 1.2].forEach((h, i) => {
          box(x, y + h * s, z + 0.24, 0.42 * s, 0.42 * s, 0.1, 0xffffff, [
            clock,
            main,
            3 - i,
          ])
          box(x, y + (h + 0.44) * s, z + 0.32, 0.46 * s, 0.05, 0.28, hood)
        })
      }
      head(0.5 - reach, 4.5, 0)
      if (e.half > 6 && reach > 4.6) head(3 - reach, 4.5, 0)
      head(0, 2.9, 0.3, 0.86)
      // The name of the street, more or less: a green blade.
      box(-1.2, 6.32, 0, 1.7, 0.42, 0.08, 0x1f7a50, undefined, 0.35)
      ;[0.16, 0.1, 0.2, 0.14, 0.18, 0.1].forEach((w, i) =>
        box(-1.82 + i * 0.25, 6.44, 0.045, w, 0.18, 0.02, 0xf4fbf4),
      )
      // The walk sign, for whoever is crossing this street, on a clock that goes
      // with the other one.
      const was = yaw
      yaw = was - Math.PI / 2
      box(0, 2.1, 0.3, 0.6, 0.66, 0.3, box_)
      box(0, 2.2, 0.47, 0.42, 0.46, 0.05, 0xffffff, [clock, 3 - main, 4])
      yaw = was
      // The button nobody believes in.
      box(0, 1.25, 0.18, 0.2, 0.3, 0.12, 0xffd04a, undefined, 0.3)
    })
  })
  return {
    position: new Float32Array(p),
    normal: new Float32Array(n),
    paint: new Float32Array(c),
    lamp: new Float32Array(l),
    index: new Uint32Array(idx),
  }
}
// Same sums as `green` in roads.ts: 26 seconds, 55 percent of them for the main
// street, and three of yellow.
export const lampVertex = /* glsl */ `attribute vec4 paint; attribute vec3 aLamp; uniform float uTime; varying vec3 vWorld,vN,vP,vM; varying vec4 vPaint; varying vec2 vU;
void main(){ vPaint=paint; vP=position; vM=normal; vU=vec2(0.);
 if(aLamp.z>.5){ float p=mod(uTime+aLamp.x,26.), a=aLamp.y<1.5?p:p-14.3; bool mine=aLamp.y<1.5?p<14.3:p>=14.3; bool go=mine&&(aLamp.y<1.5?p<11.3:p<23.), slow=mine&&!go;
  vec3 dark=vec3(.13,.11,.2);
  if(aLamp.z<1.5) vPaint=vec4(go?vec3(.36,1.,.62):dark*vec3(.8,1.3,1.),go?1.:0.);
  else if(aLamp.z<2.5) vPaint=vec4(slow?vec3(1.,.78,.25):dark*vec3(1.4,1.2,.7),slow?1.:0.);
  else if(aLamp.z<3.5) vPaint=vec4(!mine?vec3(1.,.27,.3):dark*vec3(1.6,.8,.8),!mine?1.:0.);
  else { bool ends=go&&a>5.; vPaint=vec4(go?vec3(.92,.97,1.):vec3(1.,.42,.2),!go||!ends||fract(uTime*1.6)<.55?1.:0.); } }
 vWorld=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
