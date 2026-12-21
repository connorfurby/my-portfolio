// The texture is a hand-composed pixel scene. Displace only the water and sky.
export function drawLake(canvas: HTMLCanvasElement, tex: HTMLImageElement) {
  const context = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: false,
  })
  if (!context) return
  const gl = context
  const program = gl.createProgram()!
  const shaders = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((type, index) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(
      shader,
      index
        ? `
 precision highp float;
 varying vec2 uv;
 uniform sampler2D art;
 uniform float time, mouse, ripple, pick;
 uniform vec2 hit;
 void main(){
  vec2 p=uv;
  float d=p.y-.7;
  vec3 base=texture2D(art,p).rgb;
  if(d>0. && base.r>.064){
   float y=floor(d*540.);
   float wave=sin(y*3.7+time*1.8+p.x*27.)+sin(y*.35-time*1.24+p.x*11.);
   float radius=length((p-hit)*vec2(1.,1.35));
   float ring=sin(radius*240.-ripple*10.)*exp(-abs(radius-ripple*.085)*68.)*max(0.,1.-ripple*.4);
   p.x+=(wave*.014+mouse*.004)*d+ring*.009;
   p.y+=ring*.005;
   base=texture2D(art,p).rgb+vec3(.055,.04,.021)*(wave*0.5+ring);
  }else if(p.y<.3 && base.b>.55 && base.r>.45){base*=.81+.23*sin(p.x*2400.+time*2.);}
  if(d<0. && p.y>.48 && base.r>.85 && base.b<.72){
    float phase=dot(floor(p*vec2(480.,270.)),vec2(47.17,9.41));
    base*=.8+.2*sin(time*.8+phase);
  }
  if(pick>0. && p.y>.48 && p.y<.85){
   float band=1.-smoothstep(.008,.035,abs(p.x-pick));
   base+=band*vec3(.44,.28,.14)*max(.17,base.r);
  }
  gl_FragColor=vec4(base,1.);
 }`
        : `attribute vec2 point;varying vec2 uv;void main(){uv=vec2(point.x,-point.y)*.5+.5;gl_Position=vec4(point,0.,1.);}`,
    )
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  )
  const a = gl.getAttribLocation(program, "point")
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex)
  for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST)
  for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE)
  const [time, mouse, ripple, hit, pick] = [
    "time",
    "mouse",
    "ripple",
    "hit",
    "pick",
  ].map((n) => gl.getUniformLocation(program, n))
  let x = 0,
    last = -5000,
    frame = 0,
    prev = 0,
    slow = 0,
    step = 0
  function move(e: PointerEvent) {
    x = e.clientX / innerWidth - 0.5
  }
  function tap(e: PointerEvent) {
    const b = canvas.getBoundingClientRect()
    if (e.clientY < b.top + 0.7 * b.height) return
    last = performance.now()
    gl.uniform2f(
      hit,
      (e.clientX - b.left) / b.width,
      (e.clientY - b.top) / b.height,
    )
  }
  function animate(now: number) {
    frame = requestAnimationFrame(animate)
    if (now - prev < step) return
    slow = now - prev > 25 ? slow + 1 : 0
    if (slow > 20) step = 32
    prev = now
    gl.uniform1f(time, now / 1000)
    gl.uniform1f(mouse, x)
    gl.uniform1f(ripple, (now - last) / 1000)
    gl.uniform1f(pick, Number(canvas.dataset.pick) || 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (canvas.style.opacity !== "1") canvas.style.opacity = "1"
  }
  function stop() {
    cancelAnimationFrame(frame)
    canvas.style.opacity = "0"
  }
  canvas.addEventListener("webglcontextlost", stop)
  window.addEventListener("pointermove", move)
  canvas.addEventListener("pointerdown", tap)
  frame = requestAnimationFrame(animate)
  return () => {
    stop()
    canvas.removeEventListener("webglcontextlost", stop)
    window.removeEventListener("pointermove", move)
    canvas.removeEventListener("pointerdown", tap)
    gl.deleteBuffer(buffer)
    gl.deleteTexture(texture)
    gl.deleteProgram(program)
    shaders.forEach((s) => gl.deleteShader(s))
  }
}
