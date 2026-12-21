// The camera, landmark sprites and weather share one clock per visible print.
const { sin, cos, PI, round, max, min, abs, floor } = Math
const tau = PI * 2
const wrap = (v: number, w: number) => ((v % w) + w) % w
const random = (i: number) => wrap(sin(i * 173.736) * 34531, 1)
const ink = "#16112c",
  sun = "#ffcd86",
  white = "#fff2bf",
  coral = "#ff8a82",
  mint = "#90efd9"
export function sceneFrame(
  c: CanvasRenderingContext2D,
  scene: string,
  t: number,
  travel: number,
  burst: number,
) {
  c.clearRect(0, 0, 864, 216)
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(round(x), round(y), round(w), round(h))
  }
  function pixel(x: number, y: number, color: string) {
    box(x, y, 1, 1, color)
  }
  function line(x: number, y: number, u: number, v: number, color: string) {
    const steps = max(1, abs(x - u), abs(y - v))
    for (let i = 0; i <= steps; i++)
      pixel(x + ((u - x) * i) / steps, y + ((v - y) * i) / steps, color)
  }
  function glow(x: number, y: number, r: number, color: string) {
    const grad = c.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, color)
    grad.addColorStop(1, "transparent")
    c.fillStyle = grad
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const speed = travel * 155
  for (let i = 0; i < 90; i++) {
    const x = wrap(random(i) * 864 - speed * 0.09, 864),
      y = 27 + random(i + 910) * 65
    c.globalAlpha = 0.22 + 0.2 * sin(i + t * 2)
    pixel(x, y, white)
    if (i % 12 === 0) {
      box(x - 1, y, 3, 1, white)
      box(x, y - 2, 1, 5, white)
    }
  }
  // Reflected light in the foreground.
  for (let i = 0; i < 200; i++) {
    const x = 115 + random(i + 721) * 627,
      y = 156 + random(i + 820) * 37
    c.globalAlpha = 0.48 * (0.5 + 0.5 * sin(i * 4 + t * 2.8)) ** 3
    box(x + sin(i + t) * 3, y, 2 + (i % 7), 1, i % 2 ? coral : mint)
  }
  c.globalAlpha = 1
  if (scene === "city") {
    for (let i = 0; i < 3; i++) {
      const x = wrap(590 + i * 174 + speed + t * (4 + i), 882) - 9,
        y = 162 + i * 7 + sin(t * 2 + i)
      box(x - 8, y, 16, 1, ink)
      box(x - 6, y + 1, 12, 1, ink)
      box(x, y - 17, 1, 17, ink)
      for (let k = 0; k < 13; k++) {
        box(x - k * 0.56 - 1, y - 15 + k, k * 0.56, 1, white)
        if (k > 4) box(x + 2, y - 15 + k, (k - 4) * 0.64, 1, coral)
      }
      box(x + 1, y - 17, 4, 2, coral)
      box(x - 7, y + 4, 11, 1, "#ffd49288")
    }
    for (let i = 0; i < 7; i++) {
      const x = wrap(460 + i * 10 + t * 9 + speed * 0.6, 879) - 8,
        y = 61 + abs(i - 3) * 3 + sin(i + t) * 2
      for (let k = -3; k <= 3; k++)
        pixel(x + k, y + abs(k) * (0.48 * sin(t * 5 + i) - 0.41), ink)
    }
  }
  if (scene === "rail") {
    const start = wrap(137 + t * 23 + travel * 461, 1140) - 252
    for (let i = 0; i < 4; i++) {
      const x = start + i * 59
      box(x, 94, 58, 15, ink)
      box(x + 2, 92, 54, 3, ink)
      box(x + 5, 91, 11, 2, ink)
      box(x + 1, 95, 56, 11, "#866994")
      box(x + 1, 95, 56, 2, "#e7c7af")
      box(x + 1, 97, 56, 6, ink)
      box(x + 1, 104, 56, 2, coral)
      for (let n = 0; n < 7; n++) {
        box(x + 3 + n * 8, 98, 6, 4, (n + i) % 4 ? sun : "#a85875")
        box(x + 5 + n * 8, 99, 2, 3, (n + i) % 3 ? "#c37361" : ink)
      }
      box(x + 6, 109, 9, 2, ink)
      box(x + 43, 109, 9, 2, ink)
      if (i === 3) {
        glow(x + 58, 103, 14, "#ffbc718c")
        box(x + 55, 102, 3, 2, white)
        for (let j = 0; j < 31; j++) {
          c.globalAlpha = 0.22 * (1 - j / 31)
          box(x + 58 + j, 103 - j * 0.18, 1, 2 + j * 0.3, white)
        }
        c.globalAlpha = 1
      }
    }
  }
  if (scene === "signal") {
    for (let i = 0; i < 3; i++) {
      const p = wrap(t * 0.46 + i / 3 + travel, 1)
      c.globalAlpha = (1 - p) * 0.84
      for (let j = 0; j < 35; j++) {
        const a = -1.63 + j / 30
        pixel(658 + cos(a) * p * 53, 64 + sin(a) * p * 53, mint)
      }
    }
    c.globalAlpha = 1
    glow(658, 64, 10 + 5 * sin(t * 4), "#9dfff5b0")
    for (let i = 0; i < 2; i++) {
      const x = wrap(t * 26 + i * 402 + speed + 420, 900),
        y = 83 + sin(i + x / 95) * 31
      box(x - 5, y - 2, 11, 4, ink)
      box(x - 2, y - 3, 5, 6, white)
      box(x - 9, y - 2, 5, 4, "#6cbac5")
      box(x + 5, y - 2, 5, 4, "#6cbac5")
    }
  }
  if (scene === "arcade") {
    for (let j = 0; j < 280; j++) {
      const a = (j * tau) / 280
      pixel(
        585 + 46 * cos(a),
        101 + 46 * sin(a),
        wrap(j + t * 12, 12) < 4 ? white : "#d87590",
      )
    }
    for (let j = 0; j < 14; j++) {
      const a = (j * tau) / 14 + t * 0.109 + travel * 0.94,
        x = 585 + 45 * cos(a),
        y = 101 + 45 * sin(a)
      line(585, 101, x, y, "#ef9a97")
      box(x - 4, y, 9, 7, ink)
      box(x - 3, y + 1, 7, 3, [coral, white, mint][j % 3])
      box(x - 4, y - 1, 9, 1, white)
    }
    glow(585, 101, 12, "#ffc68492")
    box(582, 98, 7, 7, sun)
  }
  if (scene === "camp" || scene === "dawn") {
    const x = scene === "camp" ? 648 : 687
    for (let j = 0; j < 15; j++) {
      const p = wrap(t * 0.28 + j / 15, 1)
      c.globalAlpha = 0.35 * (1 - p)
      box(
        x + p * 14 + 4 * sin(p * 11 + t),
        91 - p * 48,
        2 + p * 7,
        4,
        "#fff2dc",
      )
    }
    c.globalAlpha = 1
    glow(x - 44, 139, 19 + 3 * sin(t * 3), "#ffc46569")
    glow(x - 4, 139, 23, "#ffb35d47")
  }
  if (scene === "beacon") {
    const dx = cos(t * 0.88 + travel * 2.2)
    for (let j = 0; j < 240; j++) {
      const alpha = (1 - j / 240) * 0.27
      c.globalAlpha = alpha
      box(579 + j * dx, 85 - j * 0.14, max(1, abs(dx)), 2 + j * 0.22, white)
    }
    c.globalAlpha = 1
    glow(579, 85, 19 + sin(t) * 7, "#fff2a891")
  }
  if (burst >= 0 && burst < 1.6) {
    for (let i = 0; i < 54; i++) {
      const a = (tau * i) / 54,
        r = (1 - expDecay(burst * 3)) * (i % 2 ? 21 : 35)
      c.globalAlpha = max(0, 1 - burst * 0.72)
      box(
        615 + cos(a) * r,
        74 + sin(a) * r + 22 * burst * burst,
        2,
        2,
        [mint, sun, coral][i % 3],
      )
    }
    c.globalAlpha = 1
  }
}
function expDecay(n: number) {
  return Math.exp(-n)
}
export function skyFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  scroll: number,
  weather: string,
  depth: number,
) {
  ctx.clearRect(0, 0, w, h)
  const intensity = 0.5 + 0.5 * cos(depth * PI)
  const x0 = w * (0.5 + 0.51 * sin(depth * 1.7))
  const mist = ctx.createRadialGradient(x0, h * 0.4, 0, x0, h * 0.4, w * 0.76)
  mist.addColorStop(0, "rgba(104,65,165," + (0.11 + 0.14 * intensity) + ")")
  mist.addColorStop(1, "transparent")
  ctx.fillStyle = mist
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < min(490, w * 1.15); i++) {
    const z = 1 + (i % 3)
    const x = wrap(random(i + 300) * w + t * z * 0.65, w),
      y = wrap(random(i + 600) * h - scroll * z * 0.026, h)
    ctx.fillStyle = i % 4 ? "#baa5f8" : "#ffc68c"
    ctx.globalAlpha = 0.17 + 0.17 * sin(i + t * 1.3)
    ctx.fillRect(floor(x), floor(y), 1, 1)
    if (i % 31 === 0) {
      ctx.fillRect(floor(x) - 1, floor(y), 3, 1)
      ctx.fillRect(floor(x), floor(y) - 2, 1, 5)
    }
  }
  if (weather === "Snow" || weather === "Rain") {
    const rain = weather === "Rain"
    for (let i = 0; i < min(300, w * 0.73); i++) {
      const d = 1 + (i % 3),
        x = wrap(
          random(i + 101) * w + (rain ? -t * d * 17 : sin(i + t * 0.8) * 6),
          w,
        )
      const y = wrap(
        random(i + 201) * h + t * d * (rain ? 78 : 11) - scroll * d * 0.08,
        h,
      )
      ctx.globalAlpha = (rain ? 0.062 : 0.13) * d
      ctx.fillStyle = rain ? "#86b5f5" : "#e9e3ff"
      ctx.fillRect(floor(x), floor(y), 1, rain ? 4 + d : 1)
    }
  }
  ctx.globalAlpha = 1
}
