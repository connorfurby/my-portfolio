// Draws every cell of the city in its own colour and notes which ones show.
async function pic(u) {
  const i = new Image()
  i.src = u
  await i.decode()
  const k = document.createElement("canvas")
  k.width = i.width
  k.height = i.height
  const x = k.getContext("2d")
  x.drawImage(i, 0, 0)
  return {
    pixels: x.getImageData(0, 0, i.width, i.height).data,
    w: i.width,
    h: i.height,
  }
}
async function setup() {
  window.BAKE = true
  window.en = await E.createEngine(c)
  const city = B.buildCampus(
    await (await fetch("map/madison.bin")).arrayBuffer(),
    await pic("map/madison.png"),
    new Int32Array(await B.unpack("map/tidy.bin.gz")),
  )
  const S = B.cells.STRIDE,
    N = city.keys.length,
    near = city.cells.slice(0, N * S)
  for (let i = 0; i < N; i++) near[i * S + S - 1] = -1
  const gl = d.getContext("webgl2", {
    antialias: false,
    preserveDrawingBuffer: true,
  })
  const sh = (t, s) => {
    const o = gl.createShader(t)
    gl.shaderSource(o, s)
    gl.compileShader(o)
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
      throw gl.getShaderInfoLog(o)
    return o
  }
  const pr = gl.createProgram()
  gl.attachShader(
    pr,
    sh(
      gl.VERTEX_SHADER,
      `#version 300 es
 layout(location=0) in vec3 p;layout(location=1) in vec4 f;uniform mat4 m;flat out float k;void main(){k=f.x;gl_Position=m*vec4(p,1.);}`,
    ),
  )
  gl.attachShader(
    pr,
    sh(
      gl.FRAGMENT_SHADER,
      `#version 300 es
 precision highp float;flat in float k;uniform vec4 id;out vec4 o;void main(){if((abs(k-5.)<.3||k>7.5)&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;o=id;}`,
    ),
  )
  gl.linkProgram(pr)
  gl.useProgram(pr)
  const uM = gl.getUniformLocation(pr, "m"),
    uI = gl.getUniformLocation(pr, "id")
  const vao = (pos, fx, ix) => {
    const v = gl.createVertexArray()
    gl.bindVertexArray(v)
    let b = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    if (fx) {
      b = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, fx, gl.STATIC_DRAW)
      gl.enableVertexAttribArray(1)
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, 0, 0)
    }
    b = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW)
    return v
  }
  const land = vao(city.position, city.fx, city.index),
    soil = vao(city.ground, null, city.groundIndex)
  gl.enable(gl.DEPTH_TEST)
  const out = {
    starts: new Int32Array(N),
    counts: new Int32Array(N),
    far: new Float32Array(N),
    order: new Uint16Array(N),
  }
  const startOf = new Map()
  for (let i = 0; i < N; i++) startOf.set(near[i * S + 5], i)
  const faces = (i) => (near[i * S + S - 2] - near[i * S + 5]) / 3
  window.CITY = city
  window.NC = N
  let W = 0,
    H = 0,
    buf,
    px32
  const mul = (a, b) => {
    const o = new Float32Array(16)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        let s = 0
        for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]
        o[i * 4 + j] = s
      }
    return o
  }
  // One view. Marks which cells reach the screen.
  window.see = (leg, p, mx, my, w, h, mark) => {
    if (w !== W || h !== H) {
      W = w
      H = h
      d.width = w
      d.height = h
      gl.viewport(0, 0, w, h)
      buf = new Uint8Array(w * h * 4)
      px32 = new Uint32Array(buf.buffer)
      en.resize(w, h)
    }
    en.draw({ leg, p, time: 20, view: [-1, 3], night: 0, px: mx, py: my })
    const m = mul(VP.projectionMatrix.elements, VP.matrixWorldInverse.elements),
      pl = new Float32Array(24)
    const row = (i) => [m[i], m[4 + i], m[8 + i], m[12 + i]],
      r3 = row(3)
    ;[
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [2, 1],
      [2, -1],
    ].forEach(([r, s], i) => {
      const q = row(r).map((v, k) => r3[k] + s * v),
        l = Math.hypot(q[0], q[1], q[2])
      q.forEach((v, k) => (pl[i * 4 + k] = v / l))
    })
    gl.uniformMatrix4fv(uM, false, m)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.bindVertexArray(land)
    for (const holed of [false, true]) {
      const n = B.cells.pickCells(
        near,
        pl,
        EYE,
        (PX * 0.5 * h) / 1100,
        out,
        WALLED ? B.cells.WALLS : undefined,
        holed,
      )
      for (let i = 0; i < n; i++) {
        const id = startOf.get(out.starts[i] / 4) + 1
        gl.uniform4f(uI, (id & 255) / 255, ((id >> 8) & 255) / 255, 0, 1)
        gl.drawElements(
          gl.TRIANGLES,
          out.counts[i],
          gl.UNSIGNED_INT,
          out.starts[i],
        )
      }
    }
    gl.bindVertexArray(soil)
    gl.vertexAttrib4f(1, 0, 0, 0, 0)
    gl.uniform4f(uI, 0, 0, 0, 1)
    gl.drawElements(gl.TRIANGLES, city.groundIndex.length, gl.UNSIGNED_INT, 0)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf)
    let last = 0
    for (let i = 0; i < px32.length; i++) {
      const v = px32[i] & 0xffff
      if (v && v !== last) {
        last = v
        mark[v - 1] = 1
      }
    }
  }
  // Every row takes in a few poses of the pointer and both shapes of screen, then
  // its neighbours too, so nothing pops as the ride goes by.
  const looks = [
    [0, 0],
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ]
  window.rows = (leg, count, from, to) => {
    const wide = Math.ceil(N / 8),
      all = new Uint8Array((to - from) * wide)
    for (let i = from; i < to; i++) {
      const m = new Uint8Array(N)
      ;[0, 0.25, 0.5, 0.75].forEach((q, k) =>
        see(
          leg,
          (i + q) / count,
          ...looks[k ? 1 + ((i + k) % 4) : 0],
          1240,
          540,
          m,
        ),
      )
      if (i % 2) see(leg, (i + 0.5) / count, 0, 0, 360, 800, m)
      else see(leg, (i + 0.5) / count, 0, 0, 620, 840, m)
      for (let k = 0; k < N; k++)
        if (m[k]) all[(i - from) * wide + (k >> 3)] |= 1 << (k & 7)
    }
    let s = ""
    for (let i = 0; i < all.length; i += 8192)
      s += String.fromCharCode(...all.subarray(i, i + 8192))
    return btoa(s)
  }
  window.head = () => [city.corners, ...city.keys]
  return N
}
