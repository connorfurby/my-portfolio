import {
  BufferAttribute,
  type BufferGeometry,
  DataTexture,
  NearestFilter,
  RedFormat,
  Vector4,
} from "three"

// Takes a real building off the map and pulls it into a point, walls, windows and
// all. The city is one mesh, so every corner in it is told which lot it stands on,
// once, the first time a game asks. After that a lot goes by changing one number.
export const gulpUniforms = () => {
  const gone = new DataTexture(new Uint8Array(4096), 64, 64, RedFormat)
  gone.minFilter = gone.magFilter = NearestFilter
  gone.unpackAlignment = 1
  gone.needsUpdate = true
  return { uGone: { value: gone }, uGulp: { value: new Vector4(0, 0, 0, 0) } }
}
export const gulpHead = `attribute float lot; uniform sampler2D uGone; uniform vec4 uGulp;
vec3 gulp(vec3 p){ if(uGulp.w<.5||lot<.5) return p; float g=texelFetch(uGone,ivec2(int(lot+.5)&63,int(lot+.5)>>6),0).r; if(g<=0.) return p;
 vec3 o=p-uGulp.xyz; float a=g*g*2.2,c=cos(a),s=sin(a); o.xz=mat2(c,s,-s,c)*o.xz; return uGulp.xyz+o*(1.-g)*(1.-g); }`

// Whose lot a spot belongs to, or nought. Lots are numbered up from one, to 4095.
export type LotAt = (x: number, y: number, z: number) => number

export function gulper(
  raw: WebGL2RenderingContext,
  land: BufferGeometry,
  uniforms: ReturnType<typeof gulpUniforms>,
  // The shadows want taking again.
  moved: () => void,
) {
  const gone = uniforms.uGone.value,
    state = gone.image.data as Uint8Array
  let ask: { of: LotAt; done: () => void } | null = null,
    pos: Float32Array | null = null,
    late = 0,
    dirty = false
  // Must be called while the city is what's bound, since that is the only time its
  // buffers can be found. The page has let go of its own copies.
  const read = () => {
    const at = raw.getAttribLocation(
        raw.getParameter(raw.CURRENT_PROGRAM),
        "position",
      ),
      own = raw.getParameter(raw.ARRAY_BUFFER_BINDING)
    raw.bindBuffer(
      raw.ARRAY_BUFFER,
      raw.getVertexAttrib(at, raw.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),
    )
    const corners = raw.getBufferParameter(raw.ARRAY_BUFFER, raw.BUFFER_SIZE)
    pos = new Float32Array(corners / 4)
    raw.getBufferSubData(raw.ARRAY_BUFFER, 0, pos)
    raw.bindBuffer(raw.ARRAY_BUFFER, own)
    const faces = new Uint32Array(
      raw.getBufferParameter(raw.ELEMENT_ARRAY_BUFFER, raw.BUFFER_SIZE) / 4,
    )
    raw.getBufferSubData(raw.ELEMENT_ARRAY_BUFFER, 0, faces)
    return faces
  }
  const tag = async (faces: Uint32Array, of: LotAt) => {
    const p = pos!,
      lot = new Uint16Array(p.length / 3),
      // Looked at, and found to be nobody's.
      NOBODY = 65535
    for (let i = 0; i < faces.length; i += 3) {
      if (i % 900000 === 0) await new Promise((r) => setTimeout(r))
      const a = faces[i],
        b = faces[i + 1],
        c = faces[i + 2]
      // Both halves of a wall go the same way.
      let q = lot[a] || lot[b] || lot[c]
      if (!q) {
        const x0 = p[a * 3],
          y0 = p[a * 3 + 1],
          z0 = p[a * 3 + 2],
          ux = p[b * 3] - x0,
          uy = p[b * 3 + 1] - y0,
          uz = p[b * 3 + 2] - z0,
          vx = p[c * 3] - x0,
          vy = p[c * 3 + 1] - y0,
          vz = p[c * 3 + 2] - z0,
          nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx,
          l = Math.hypot(nx, ny, nz) || 1
        // A little way in from the middle of it.
        q =
          of(
            x0 + (ux + vx) / 3 - (nx / l) * 0.4,
            y0 + (uy + vy) / 3,
            z0 + (uz + vz) / 3 - (nz / l) * 0.4,
          ) || NOBODY
      }
      if (!lot[a]) lot[a] = q
      if (!lot[b]) lot[b] = q
      if (!lot[c]) lot[c] = q
    }
    for (let i = 0; i < lot.length; i++) if (lot[i] === NOBODY) lot[i] = 0
    pos = null
    land.setAttribute("lot", new BufferAttribute(lot, 1))
  }
  return {
    // From the city's own draw.
    drawn() {
      if (!ask) return
      const { of, done } = ask
      ask = null
      void tag(read(), of).then(done)
    },
    // Sorts the city into lots. Only the first call does any work.
    sort: (of: LotAt) =>
      new Promise<void>((done) => {
        if (land.attributes.lot) return done()
        ask = { of, done }
      }),
    // How far gone each lot is, nought to one, and where they are going.
    set(id: number, share: number) {
      state[id] = Math.round(share * 255)
      dirty = true
    },
    at(x: number, y: number, z: number) {
      uniforms.uGulp.value.set(x, y, z, 1)
      if (dirty) gone.needsUpdate = true
      if (dirty || late) {
        const now = performance.now()
        if (!late) late = now
        if (now - late > 500) {
          late = dirty ? now : 0
          moved()
        }
      }
      dirty = false
    },
    // Everything back where it was.
    back() {
      state.fill(0)
      gone.needsUpdate = true
      uniforms.uGulp.value.w = 0
      late = 0
      dirty = false
      moved()
    },
  }
}
export type Gulper = ReturnType<typeof gulper>
