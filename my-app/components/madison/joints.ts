import type { Bit, Limb } from "./engine"

// Knees and elbows. Everybody is still six pieces to whoever is moving them;
// the lower half of each arm and leg is cut loose here and bends by itself, as
// far as the limb it hangs from is swinging.
export type Piece = { at: [number, number, number]; bits: Bit[]; k: number }
const LOW = 0.25
// Where a limb bends, or nothing for a body, a head, or anything on four legs.
const bendAt = (limbs: readonly Limb[], k: number) => {
  if (limbs.length !== 6 || k < 2 || limbs[2].at[1] < 1.4) return null
  const y = limbs[k].at[1]
  return k < 4 ? y - 0.38 : y > 0.6 ? y * 0.52 : null
}
export function jointed(limbs: readonly Limb[]): Piece[] {
  return limbs.flatMap((l, k): Piece[] => {
    const y = bendAt(limbs, k)
    if (y === null) return [{ at: l.at, bits: l.bits, k }]
    const up: Bit[] = [],
      low: Bit[] = []
    l.bits.forEach((b) => {
      const top = b[1] + b[4]
      // Only sleeves and trouser legs are cut. What is held goes with the hand.
      if (b[1] > y - 0.04) up.push(b)
      else if (
        top < y + 0.06 ||
        Math.abs(b[0] - l.at[0]) > 0.2 ||
        Math.abs(b[2]) > 0.2 ||
        b[4] > 1.1
      )
        (b[1] + b[4] / 2 > y + 0.1 ? up : low).push(b)
      else {
        const a = [...b] as unknown as Bit,
          c = [...b] as unknown as Bit
        a[1] = y - 0.03
        a[4] = top - y + 0.03
        c[4] = y - b[1] + 0.03
        // Tucked in a little, so the two never fight over the same face.
        c[3] *= 0.97
        c[5] *= 0.97
        up.push(a)
        low.push(c)
      }
    })
    return [
      { at: l.at, bits: up, k },
      { at: l.at, bits: low, k: k + LOW },
    ]
  })
}
// q is measured from the shoulder or hip, before the limb itself swings. `pump`
// is how hard the arms are working, or below nought to go by the swing.
export const foldGlsl = /* glsl */ `
void fold(float limb,float hip,float swing,float pump,inout vec3 q,inout vec3 m){ if(fract(limb+.01)<.1) return;
 float a,y; if(limb<4.) { y=-.38; float w=abs(swing);
  a=pump>=0.?pump:.14+.75*smoothstep(.35,.95,w)*(1.-smoothstep(1.18,1.3,w)); }
 else { y=-hip*.48; a=-(swing>0.?1.35*max(0.,swing-.42):-swing*.95); }
 float c=cos(a), s=sin(a); q.y-=y; q=vec3(q.x,q.y*c+q.z*s,-q.y*s+q.z*c); m=vec3(m.x,m.y*c+m.z*s,-m.y*s+m.z*c); q.y+=y; }`
