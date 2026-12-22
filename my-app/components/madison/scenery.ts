// Scenes are stacks of transparent layers. Sliding them by different amounts
// gives the prints depth, and the moving parts are drawn between the layers.
const { sin, cos, PI, round, max, min, abs, floor, sqrt } = Math
const tau = PI * 2
const wrap = (v: number, w: number) => ((v % w) + w) % w
const random = (i: number) => wrap(sin(i * 173.736) * 34531, 1)
export const VIEW_W = 960,
  VIEW_H = 360
const LAYER_W = 1080,
  HORIZON = 252
const white = "#fff2bf"
export const scenes = {
  state: { depth: [4, 9, 16, 58] },
  bascom: { depth: [4, 12, 20, 27, 58] },
  observatory: { depth: [4, 12, 22, 58] },
  randall: { depth: [4, 14, 22, 46] },
  terrace: { depth: [4, 10, 17, 30, 58] },
  carillon: { depth: [4, 12, 23, 58] },
  morgridge: { depth: [4, 12, 22, 58] },
  ice: { depth: [4, 11, 20, 58] },
}
export type SceneName = keyof typeof scenes

export function sceneFrame(
  c: CanvasRenderingContext2D,
  scene: SceneName,
  atlas: CanvasImageSource,
  t: number,
  travel: number,
  pointer: number,
  burst: number,
) {
  const { depth } = scenes[scene]
  let ox = 0,
    oy = 0
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(round(x + ox), round(y + oy), max(1, round(w)), max(1, round(h)))
  }
  function glow(x: number, y: number, r: number, color: string) {
    const gx = round(x + ox),
      gy = round(y + oy)
    const g = c.createRadialGradient(gx, gy, 0, gx, gy, r)
    g.addColorStop(0, color)
    g.addColorStop(1, "#00000000")
    // Light adds to whatever is already printed.
    c.globalCompositeOperation = "lighter"
    c.fillStyle = g
    c.fillRect(gx - r, gy - r, r * 2, r * 2)
    c.globalCompositeOperation = "source-over"
  }
  function slide(i: number) {
    ox = round(
      (VIEW_W - LAYER_W) / 2 -
        pointer * depth[i] * 0.72 -
        travel * depth[i] * 0.7,
    )
    oy = round((0.12 - travel) * depth[i] * 0.72)
  }
  function print(i: number) {
    slide(i)
    c.drawImage(atlas, 0, i * VIEW_H, LAYER_W, VIEW_H, ox, oy, LAYER_W, VIEW_H)
  }
  // Mirror the finished rows above the waterline, one shaken row at a time.
  function water(top: number, rows: number, tone: string, x0 = 0, x1 = VIEW_W) {
    const y0 = HORIZON + oy
    for (let j = 0; j < rows; j++) {
      const from = y0 - 1 - floor(j * 1.35)
      const shake = round(
        sin(j * 0.9 + t * 2.1) * (0.6 + j * 0.055) +
          sin(j * 2.7 - t * 1.3) * j * 0.04,
      )
      if (from < 0) break
      c.drawImage(
        c.canvas,
        x0,
        from,
        x1 - x0,
        1,
        x0 + shake,
        y0 + top + j,
        x1 - x0,
        1,
      )
    }
    c.fillStyle = tone
    c.fillRect(x0, y0 + top, x1 - x0, rows)
    for (let i = 0; i < 150; i++) {
      const z = random(i + 40),
        x = x0 + random(i + 7) * (x1 - x0)
      const a = sin(t * (1.2 + z) + i * 9)
      if (a < 0.2) continue
      c.globalAlpha = a * 0.5
      c.fillStyle = i % 3 ? "#fff3c8" : "#2c1b4a"
      c.fillRect(
        round(x + sin(t + i) * 4),
        round(y0 + top + z * z * rows),
        round(2 + z * 15),
        1,
      )
    }
    c.globalAlpha = 1
  }
  function boat(x: number, y: number, s: number, dir: number, sail: string) {
    box(x - 9 * s, y, 18 * s, 2 * s, "#3a1f45")
    box(x - 7 * s, y + 2 * s, 14 * s, s, "#2a1636")
    box(x, y - 21 * s, 1, 21 * s, "#3a1f45")
    for (let k = 0; k < 18 * s; k++) {
      box(dir > 0 ? x + 2 : x - 1 - k * 0.55, y - 19 * s + k, k * 0.55, 1, sail)
      if (k > 5 * s)
        box(
          dir > 0 ? x - (k - 5 * s) * 0.5 : x + 2,
          y - 19 * s + k,
          (k - 5 * s) * 0.5,
          1,
          "#fff6e4",
        )
    }
    for (let k = 0; k < 9; k++) {
      c.globalAlpha = 0.5 - k * 0.05
      box(
        x - 6 * s + sin(k * 2 + t * 3) * 3,
        y + 4 * s + k * 1.6,
        (12 - k) * s,
        1,
        "#fff0d0",
      )
    }
    c.globalAlpha = 1
  }
  function gulls(x: number, y: number, n: number, color: string) {
    for (let i = 0; i < n; i++) {
      const a = wrap(x + i * 13 + t * 9, 1100) - 20,
        b = y + abs(i - n / 2) * 4 + sin(i + t) * 3
      for (let k = -3; k <= 3; k++)
        box(a + k, b + abs(k) * (0.5 * sin(t * 5 + i) - 0.4), 1, 1, color)
    }
  }

  print(0)
  for (let i = 0; i < 46; i++) {
    c.globalAlpha = max(0, sin(i * 5 + t * 1.8)) * 0.7
    box(random(i) * LAYER_W, 8 + random(i + 90) * 110, 1, 1, "#fff6ea")
  }
  c.globalAlpha = 1

  if (scene === "state") {
    print(1)
    glow(742, 128, 26, "#ffd98a55")
    print(2)
    // Buses and headlights grow as they come down the hill from the square.
    for (let i = 0; i < 3; i++) {
      const p = wrap(t * 0.055 + i / 3 + travel * 0.3, 1),
        z = 9 * (1 - p) ** 1.7 + 0.62,
        s = 250 / z,
        x = 742 + s * 0.3,
        y = 236 + s * 0.3
      if (i === 0) {
        box(x - s * 0.17, y - s * 0.5, s * 0.34, s * 0.48, "#241433")
        box(x - s * 0.16, y - s * 0.49, s * 0.32, s * 0.4, "#efe7f1")
        box(x - s * 0.14, y - s * 0.4, s * 0.28, s * 0.16, "#5a4676")
        box(x - s * 0.14, y - s * 0.4, s * 0.28, s * 0.05, "#8f7cb4")
        box(x - s * 0.1, y - s * 0.475, s * 0.2, s * 0.045, "#ffb84d")
        box(x - s * 0.16, y - s * 0.19, s * 0.32, s * 0.06, "#c92f3e")
      } else {
        box(
          x - s * 0.12,
          y - s * 0.2,
          s * 0.24,
          s * 0.18,
          ["#3f3364", "#7d3148"][i - 1],
        )
        box(x - s * 0.09, y - s * 0.27, s * 0.18, s * 0.08, "#8f7cb4")
      }
      for (const q of [-1, 1]) {
        glow(x + q * s * 0.1, y - s * 0.1, max(3, s * 0.12), "#ffe9b0b0")
        c.globalAlpha = 0.3
        box(x + q * s * 0.1 - s * 0.02, y, s * 0.04, s * 0.24, "#ffe9b0")
        c.globalAlpha = 1
      }
    }
    for (let i = 0; i < 6; i++)
      glow(
        742 + (i % 2 ? 1 : -1) * (170 - i * 18),
        128 + i * 11,
        13,
        "#ffd58a3d",
      )
    for (let i = 0; i < 38; i++) {
      const p = wrap(t * (0.06 + random(i) * 0.05) + random(i + 50), 1)
      box(
        random(i + 9) * LAYER_W + sin(p * 14 + i) * 16 - p * 46,
        p * 350,
        3,
        i % 3 ? 2 : 1,
        ["#e87a45", "#ffb25e", "#b84a41", "#ffd27a"][i % 4],
      )
    }
    print(3)
  }
  if (scene === "bascom") {
    print(1)
    print(2)
    glow(742, 184, 70, "#ffc67a30")
    print(3)
    for (const q of [-1, 1])
      for (let i = 0; i < 4; i++)
        glow(
          743 + q * (48 + i * 40),
          214 + i * 23,
          15 + sin(t * 3 + i),
          "#ffdd9a60",
        )
    // Trays borrowed from the dining hall.
    for (let i = 0; i < 6; i++) {
      const p = wrap(t * (0.13 + random(i) * 0.05) + i / 6, 1),
        k = p * p,
        side = i % 2 ? 1 : -1,
        x = 742 + side * (30 + k * (70 + i * 22)) + sin(p * 9 + i) * 5,
        y = 226 + k * 108,
        s = 0.8 + k * 1.1
      if (p > 0.9) c.globalAlpha = (1 - p) * 10
      box(x - 6 * s, y, 13 * s, 2 * s, ["#c92f3e", "#2f7f8f", "#e9a545"][i % 3])
      box(
        x - 2 * s,
        y - 6 * s,
        6 * s,
        6 * s,
        ["#d2404a", "#3a2f64", "#fff0e4"][i % 3],
      )
      box(x - s, y - 10 * s, 4 * s, 4 * s, "#e8b08a")
      box(x - s, y - 11 * s, 4 * s, 2 * s, "#c92f3e")
      box(x + side * -5 * s, y - 7 * s, 4 * s, 2 * s, "#e8b08a")
      for (let j = 0; j < 7; j++) {
        c.globalAlpha = 0.7 - j * 0.09
        box(
          x - side * (6 + j * 4) * s,
          y - random(j + floor(t * 9)) * 6 * s,
          2,
          2,
          "#ffffff",
        )
      }
      c.globalAlpha = 1
    }
    snow(150)
    print(4)
    snow(60, 2)
  }
  if (scene === "observatory") {
    // The aurora: tall curtains that fold along a slow wave.
    for (let x = 0; x < LAYER_W; x += 3) {
      const a = sin(x / 84 + t * 0.23) + 0.5 * sin(x / 31 - t * 0.41),
        y = 128 + a * 25,
        h = 58 + 26 * sin(x / 19 + t * 0.7),
        k = 0.16 + 0.13 * sin(x / 47 + t * 0.5)
      for (let j = 0; j < 5; j++) {
        c.globalAlpha = max(0, k * (1 - j / 5))
        box(
          x,
          y - (h * (j + 1)) / 5,
          3,
          h / 5 + 1,
          j < 2 ? "#5dffc0" : j < 4 ? "#4fd0d8" : "#9a86f0",
        )
      }
    }
    c.globalAlpha = 1
    for (let i = 0; i < 3; i++) {
      const p = wrap(t * 0.19 + i * 0.37, 1) * 3.4
      if (p > 1) continue
      const x = 180 + i * 260 + p * 150,
        y = 24 + i * 16 + p * 62
      for (let k = 0; k < 34; k++) {
        c.globalAlpha = (1 - k / 34) * (1 - p)
        box(x - k * 1.6, y - k * 0.66, 2, 1, "#eafff6")
      }
      c.globalAlpha = 1
    }
    print(1)
    slide(1)
    water(1, 62, "#0b2c4066")
    print(2)
    // Starlight falls down the telescope.
    c.globalAlpha = 0.1 + 0.05 * sin(t * 1.4)
    for (let k = 0; k < 150; k++)
      box(781 + k * 0.63, 124 - k * 0.9, 3 + k * 0.14, 1, "#e6fff2")
    c.globalAlpha = 1
    glow(756, 178, 38, "#c8fff01f")
    for (const x of [695, 831]) glow(x, 246, 14 + sin(t * 3 + x), "#ffdd9a70")
    for (let i = 0; i < 26; i++) {
      const a = max(0, sin(t * 1.4 + i * 4))
      c.globalAlpha = a
      box(
        420 + random(i) * 560 + sin(t * 0.7 + i) * 9,
        286 + random(i + 30) * 50,
        2,
        2,
        "#d8ff9a",
      )
    }
    c.globalAlpha = 1
    print(3)
  }
  if (scene === "randall") {
    // Floodlights line the roofs of the suites and the press box.
    const lights = [
      [428, 116],
      [482, 124],
      [966, 98],
      [1022, 94],
    ]
    slide(1)
    fireworks(t * 0.8, 5, 470, 500, 60)
    print(1)
    // The upper deck jumps in time.
    for (let i = 0; i < 240; i++) {
      const u = random(i),
        x = 850 + u * 206,
        top = 196 - 84 * u ** 0.62,
        row = random(i + 300) * (12 + u * 40),
        hop = abs(sin(t * 5.4 + (i % 7) * 0.14)) * 3
      box(x, top + 4 + row - hop, 2, 3, i % 3 ? "#ff3d4f" : "#fff4e8")
    }
    lights.forEach(([x, y], i) =>
      glow(x, y, 40 + sin(t * 6 + i) * 2, "#fff6dc6a"),
    )
    print(2)
    glow(700, 262, 90, "#ffc07330")
    print(3)
  }
  if (scene === "terrace") {
    gulls(260 + travel * 60, 96, 6, "#5a2f66")
    print(1)
    slide(1)
    water(1, 68, "#5a2f7a42")
    slide(2)
    ;[0.7, 0.95, 1.25].forEach((s, i) =>
      boat(
        wrap(410 + i * 260 + t * (3 + i * 2) * (i % 2 ? -1 : 1), 1120) - 20,
        258 + i * 15 + sin(t * 1.6 + i),
        s,
        i % 2 ? -1 : 1,
        ["#ffd28c", "#ff8f7a", "#d2404a"][i],
      ),
    )
    print(2)
    print(3)
    for (let x = 20; x < LAYER_W; x += 152)
      glow(x + 1, 200, 20 + sin(t * 1.3 + x), "#ffdc8a66")
    print(4)
  }
  if (scene === "carillon") {
    print(1)
    print(2)
    // Three bells, and the notes they throw across campus.
    glow(728, 118, 44, "#ffd58a4a")
    for (let i = 0; i < 3; i++) {
      const swing = sin(t * 2.6 + i * 1.1) * 2.4,
        x = 712 + i * 16
      box(x - 1 + swing * 0.3, 101, 2, 3, "#4a2f3c")
      for (let j = 0; j < 10; j++)
        box(
          x - 2 - j * 0.32 + swing * (j / 10),
          104 + j,
          4 + j * 0.64,
          1,
          j === 9 ? "#ffe9a8" : j < 3 ? "#a8703c" : "#d99a4c",
        )
      box(x + swing * 1.4 - 1, 114, 2, 2, "#5a3440")
    }
    for (let i = 0; i < 3; i++) {
      const p = wrap(t * 0.24 + i / 3, 1)
      c.globalAlpha = (1 - p) * 0.4
      for (let j = 0; j < 80; j++) {
        const a = (j / 80) * tau,
          r = 34 + p * 150
        if (j % 4 < 2)
          box(728 + cos(a) * r * 1.2, 116 + sin(a) * r * 0.62, 2, 1, "#d8ecff")
      }
    }
    for (let i = 0; i < 9; i++) {
      const p = wrap(t * 0.09 + i / 9, 1),
        q = i % 2 ? 1 : -1,
        x = 728 + q * (38 + p * 210) + sin(p * 11 + i) * 6,
        y = 112 - p * 70 + sin(p * 15 + i) * 9
      c.globalAlpha = sin(p * PI)
      const tone = ["#ffd98a", "#a9dcff", "#ffb9cf"][i % 3]
      box(x, y, 5, 4, tone)
      box(x + 4, y - 11, 2, 12, tone)
      box(x + 5, y - 11, 5, 2, tone)
      if (i % 3 === 0) {
        box(x + 9, y - 11, 2, 11, tone)
        box(x + 6, y - 1, 5, 4, tone)
      }
    }
    c.globalAlpha = 1
    for (const x of [677, 785]) glow(x, 268, 15, "#ffdd9a70")
    for (let i = 0; i < 74; i++) {
      const p = wrap(t * (0.05 + random(i) * 0.05) + random(i + 20), 1)
      box(
        random(i + 3) * 1200 - p * 150 + sin(p * 17 + i) * 11,
        40 + p * 310,
        2,
        i % 2 ? 2 : 1,
        ["#ffb9cf", "#ffd3dc", "#e888a8"][i % 3],
      )
    }
    print(3)
  }
  if (scene === "morgridge") {
    print(1)
    print(2)
    for (const x of [331, 471, 611, 751, 911]) glow(x, 268, 14, "#ffdd9a70")
    glow(640, 262, 70, "#ffc98a30")
    // A few lights go on and off upstairs.
    for (let i = 0; i < 9; i++)
      if (sin(t * 0.5 + i * 2.4) > 0.2)
        box(
          551 + floor(random(i) * 28) * 10,
          68 + floor(random(i + 9) * 7) * 23,
          7,
          17,
          "#ffe9bd",
        )
    // Students cross the terrace to class.
    const student = (x: number, y: number, dir: number, i: number) => {
      const step = sin(t * 7 + i * 2) * 2
      box(x - 1 - step, y - 5, 2, 5, "#231a37")
      box(x + 1 + step, y - 5, 2, 5, "#231a37")
      box(x - 2, y - 12, 5, 8, ["#c5202e", "#ffdaab", "#5a62a8"][i % 3])
      box(x - 1, y - 16, 4, 4, "#ffc49d")
      box(x - 1, y - 17, 4, 2, ["#302242", "#c5202e", "#874a66"][i % 3])
      box(x - (dir > 0 ? 4 : -3), y - 11, 2, 5, "#2f5a78")
    }
    for (let i = 0; i < 16; i++) {
      const dir = i % 2 ? 1 : -1,
        x =
          wrap(random(i) * 1140 + t * dir * (9 + random(i + 5) * 7), 1140) - 30
      student(x, 304 + (i % 3), dir, i)
    }
    // Seen from the north side, the avenue's one-way traffic runs to the right.
    const bike = wrap(1000 - t * 24, 1200) - 60
    box(bike - 7, 314, 5, 5, "#231a37")
    box(bike + 3, 314, 5, 5, "#231a37")
    box(bike - 5, 311, 10, 2, "#e0384a")
    student(bike, 312, -1, 3)
    for (let i = 0; i < 3; i++) {
      const x = wrap(i * 470 + t * 46, 1500) - 160,
        tone = ["#8c2f44", "#5a62a8", "#cfb0a1"][i]
      box(x, 326, 34, 9, tone)
      box(x + 7, 320, 19, 7, tone)
      box(x + 9, 321, 7, 5, "#1b2f52")
      box(x + 18, 321, 7, 5, "#1b2f52")
      box(x + 32, 328, 2, 3, "#fff2bf")
      for (const w of [5, 25]) box(x + w, 333, 6, 5, "#151332")
    }
    const bus = wrap(300 + t * 34, 1700) - 220
    box(bus, 312, 118, 30, "#e8e2f0")
    box(bus, 330, 118, 10, "#26407e")
    box(bus, 312, 118, 3, "#1d3a40")
    for (let i = 0; i < 9; i++)
      box(bus + 5 + i * 12, 318, 10, 9, i === 4 ? "#1b2f52" : "#ffdf9e")
    box(bus + 113, 317, 5, 13, "#7fb0d8")
    box(bus + 116, 334, 2, 3, "#fff2bf")
    for (const w of [14, 54, 94]) box(bus + w, 337, 10, 9, "#151332")
    for (let i = 0; i < 60; i++) {
      const p = wrap(t * (0.05 + random(i) * 0.05) + random(i + 20), 1)
      box(
        random(i + 3) * 1200 - p * 150 + sin(p * 17 + i) * 11,
        40 + p * 310,
        2,
        i % 2 ? 2 : 1,
        ["#ffc24a", "#f08a34", "#d8473c"][i % 3],
      )
    }
    print(3)
  }
  if (scene === "ice") {
    gulls(560, 120, 5, "#5e3c8e")
    print(1)
    print(2)
    const flame = 5 * abs(sin(t * 7)) + 3 * sin(t * 13)
    glow(794, 186, 32 + flame, "#ffd27a80")
    for (let j = 0; j < 16; j++) {
      const w = (8 - abs(j - 5)) * 0.9 * (j > 5 ? 1 - (j - 5) / 14 : 1)
      box(
        794 - w + sin(t * 8 + j * 0.6) * (j / 7),
        192 - j - (j > 9 ? flame * 0.4 : 0),
        max(1, w * 2),
        1,
        j < 6 ? "#fff4c0" : j < 11 ? "#ffc65c" : "#ff8a4c",
      )
    }
    // Skaters trace figure eights around the statue.
    for (let i = 0; i < 8; i++) {
      const a = t * (0.34 + random(i) * 0.2) * (i % 2 ? 1 : -1) + i * 2,
        z = 0.5 + 0.5 * sin(a * 2),
        x = [560, 850, 650, 900, 470, 780, 610, 980][i] + cos(a) * (46 + i * 6),
        y = 292 + (i % 4) * 11 + z * 13,
        s = 0.55 + (y - 270) / 74,
        dir = sin(a) * (i % 2 ? -1 : 1) > 0 ? 1 : -1,
        kick = sin(t * 4 + i) * 3 * s
      c.globalAlpha = 0.3
      for (let k = 2; k < 18; k++) {
        const b = a - k * 0.05 * (i % 2 ? 1 : -1)
        box(
          [560, 850, 650, 900, 470, 780, 610, 980][i] + cos(b) * (46 + i * 6),
          293 + (i % 4) * 11 + (0.5 + 0.5 * sin(b * 2)) * 13,
          2,
          1,
          "#ffffff",
        )
      }
      box(x - 4 * s, y + 1, 9 * s, 2, "#5a4f9c")
      c.globalAlpha = 1
      const coat = ["#c92f3e", "#2f6f8f", "#fff0e4", "#d98a2f", "#7a3f8f"][
        i % 5
      ]
      box(x - 1 * s - dir * abs(kick), y - 6 * s, 2 * s, 6 * s, "#2a1f4a")
      box(x + 1 * s, y - 6 * s, 2 * s, 6 * s, "#2a1f4a")
      box(x - 2 * s + dir * s, y - 14 * s, 5 * s, 8 * s, coat)
      box(x - 1 * s + dir * 2 * s, y - 18 * s, 4 * s, 4 * s, "#e8b08a")
      box(x - 1 * s + dir * 2 * s, y - 19 * s, 4 * s, 2 * s, "#c92f3e")
      box(x - dir * 5 * s, y - 13 * s, 4 * s, s, coat)
      box(x - dir * 6 * s, y - 14 * s - kick * 0.2, 4 * s, 2 * s, "#fff0e4")
    }
    for (const [x, y] of [
      [514, 240],
      [984, 236],
    ])
      for (let j = 0; j < 9; j++) {
        const p = wrap(t * 0.2 + j / 9, 1)
        c.globalAlpha = 0.5 * (1 - p)
        box(
          x + p * 16 + sin(p * 10 + t) * 3,
          y - p * 42,
          2 + p * 7,
          3,
          "#fff2ec",
        )
      }
    c.globalAlpha = 1
    snow(90)
    print(3)
  }
  function snow(n: number, size = 1) {
    ox = -pointer * 30
    oy = 0
    for (let i = 0; i < n; i++) {
      const d = 1 + (i % 3),
        x = wrap(
          random(i + 11) * VIEW_W + sin(t * 0.6 + i) * 9 - t * d * 3,
          VIEW_W,
        ),
        y = wrap(random(i + 71) * VIEW_H + t * d * 11 - travel * d * 90, VIEW_H)
      c.globalAlpha = 0.4 + d * 0.18
      box(x, y, (d > 2 ? 2 : 1) * size, (d > 2 ? 2 : 1) * size, "#ffffff")
    }
    c.globalAlpha = 1
  }
  function fireworks(
    time: number,
    count: number,
    left: number,
    span: number,
    high: number,
  ) {
    for (let k = 0; k < count; k++) {
      const clock = time + k * 0.71,
        life = wrap(clock, 2.8),
        turn = floor(clock / 2.8) * 17 + k * 5
      const x = left + random(turn) * span,
        y = high + random(turn + 1) * 62
      const tones = [
        ["#ff4056", "#ffd0c8"],
        ["#fff4dc", "#ffd27a"],
        ["#ff9a5c", "#fff0b8"],
      ][floor(random(turn + 2) * 3)]
      if (life < 0.5) {
        for (let j = 0; j < 8; j++)
          box(x, y + (1 - life / 0.5) * 130 + j * 3, 1, 2, "#ffe9c0")
        continue
      }
      const u = life - 0.5,
        r = (1 - Math.exp(-u * 2.6)) * (34 + random(turn + 3) * 24)
      for (let ring = 1; ring <= 3; ring++)
        for (let j = 0; j < 14 * ring; j++) {
          const a = (j / (14 * ring)) * tau
          c.globalAlpha =
            max(0, 1 - u / 2.1) * (sin(j * 7 + time * 26) > -0.4 ? 1 : 0.35)
          box(
            x + (cos(a) * r * ring) / 3,
            y + (sin(a) * r * ring) / 3 + u * u * 6,
            2,
            2,
            tones[(j + ring) % 2],
          )
        }
    }
    c.globalAlpha = 1
  }
  if (burst >= 0 && burst < 1.6) {
    ox = oy = 0
    for (let i = 0; i < 60; i++) {
      const a = (tau * i) / 60,
        r =
          (1 - Math.exp(-burst * 3)) *
          (i % 2 ? 34 : 56) *
          sqrt(1 - (i % 5) * 0.06)
      c.globalAlpha = max(0, 1 - burst * 0.68)
      box(
        620 + cos(a) * r,
        92 + sin(a) * r + 26 * burst * burst,
        3,
        3,
        ["#ff4056", white, "#ff9a7c"][i % 3],
      )
    }
    c.globalAlpha = 1
  }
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
