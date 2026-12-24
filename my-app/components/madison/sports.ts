import { H, W, type Game } from "./games"

// Six more small games, on the same 320 by 400 canvas: shots at the Kohl Center,
// the scoop line at Babcock, a bone in a sandbox, bluegill off the Terrace, an
// eight on Mendota, and a volleyball that must not touch the floor.
const { sin, abs, min, max, floor, hypot, round } = Math
type C = CanvasRenderingContext2D
type Hear = (s: "good" | "bad" | "hit") => void
const any = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T>(a: T[]) => a[floor(Math.random() * a.length)]
const box = (c: C, x: number, y: number, w: number, h: number, ink: string) => {
  c.fillStyle = ink
  c.fillRect(round(x), round(y), round(w), round(h))
}
const noise = (n: number) => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453
  return v - floor(v)
}
const word = (
  c: C,
  text: string,
  x: number,
  y: number,
  size: number,
  ink: string,
) => {
  c.fillStyle = ink
  c.font = `bold ${size}px monospace`
  c.textAlign = "center"
  c.textBaseline = "top"
  c.fillText(text, round(x), round(y))
  c.textAlign = "left"
}
// A ball made of rows, so it stays square at the edges.
const ball = (c: C, x: number, y: number, r: number, a: string, b: string) => {
  for (let j = -r; j < r; j += 2) {
    const w = Math.sqrt(max(0, r * r - (j + 1) * (j + 1)))
    box(c, x - w, y + j, w * 2, 2, a)
  }
  box(c, x - 1, y - r + 1, 2, r * 2 - 2, b)
  box(c, x - r + 1, y - 1, r * 2 - 2, 2, b)
}
const crowd = (c: C, y: number, rows: number, now: number, up: number) => {
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < 54; i++) {
      const n = noise(i * 7 + j * 131),
        hop = up ? abs(sin(now * 9 + n * 9)) * 5 : 0
      box(
        c,
        i * 6 + (j % 2) * 3,
        y + j * 8 - hop,
        4,
        5,
        n < 0.6 ? "#c5203a" : n < 0.85 ? "#fff1e2" : "#7d1730",
      )
    }
}

// ----------------------------------------------------- sixty seconds of shots
export function hoops(hear: Hear): Game {
  const RIM = { y: 118, w: 23 }
  let left = 45,
    points = 0,
    streak = 0,
    best = 0,
    made = 0,
    t = 0,
    rim = W / 2,
    from = W / 2,
    cheer = 0,
    note = "",
    said = 0,
    thrown = 0,
    pull: [number, number] | null = null,
    to: [number, number] = [0, 0],
    held = false
  let shot: {
    x: number
    y: number
    vx: number
    vy: number
    been: boolean
    clean: boolean
    net: number
    // How far past the rim it would carry, in the same units as the pull.
    long: number
  } | null = null
  const G = 620,
    // Like a real rack, the last ball of every five is worth double.
    gold = () => thrown % 5 === 4,
    trail: { x: number; y: number; t: number }[] = [],
    // Every make moves you: some spots need more legs than others.
    need = () => 520 + ((made * 3) % 5) * 26
  const fire = (dx: number, dy: number) => {
    if (shot) return
    hear("hit")
    shot = {
      x: from,
      y: 318,
      vx: dx,
      vy: dy,
      been: false,
      clean: true,
      net: 0,
      long: -dy - need(),
    }
  }
  // From a pull back like a slingshot: down is power, across is aim.
  const speed = (): [number, number] => {
    if (!pull) return [0, 0]
    return [
      max(-190, min(190, (pull[0] - to[0]) * 1.7)),
      -max(260, min(690, 300 + (to[1] - pull[1]) * 4.2)),
    ]
  }
  const say = (text: string) => {
    note = text
    said = 1.1
  }
  return {
    tap(x, y) {
      if (shot) return
      pull = to = [x, y]
      held = true
    },
    move(x, y) {
      if (pull && held) to = [x, y]
    },
    up() {
      if (!pull || !held) return
      held = false
      const [a, b] = speed()
      if (to[1] - pull[1] > 8) fire(a, b)
      pull = null
    },
    key(k, down) {
      if (shot) return
      if (k === " " || k === "enter" || k === "arrowdown" || k === "arrowup") {
        if (down) {
          pull = [from, 200]
          to = [from, 204]
        } else if (pull) {
          const [a, b] = speed()
          fire(a, b)
          pull = null
        }
      }
      if (pull && down && k === "arrowleft") to = [to[0] + 9, to[1]]
      if (pull && down && k === "arrowright") to = [to[0] - 9, to[1]]
    },
    step(dt) {
      t += dt
      left -= dt
      cheer = max(0, cheer - dt)
      said = max(0, said - dt)
      // The keyboard's shot winds up by itself.
      if (pull && !held) to = [to[0], min(300, to[1] + dt * 70)]
      if (made > 5) rim = W / 2 + sin(t * 0.9) * min(70, (made - 5) * 9)
      for (const s of trail) s.t -= dt
      while (trail[0]?.t <= 0) trail.shift()
      if (!shot) return
      const was = shot.y
      shot.vy += G * dt
      shot.x += shot.vx * dt
      shot.y += shot.vy * dt
      shot.net = max(0, shot.net - dt)
      if (streak > 2 || gold()) trail.push({ x: shot.x, y: shot.y, t: 0.35 })
      // Board, then the two ends of the rim.
      if (
        shot.vy > -120 &&
        shot.y > 58 &&
        shot.y < 104 &&
        abs(shot.x - rim) < 44 &&
        shot.y < 66 &&
        was <= 58
      ) {
        shot.vy = -shot.vy * 0.4
      }
      for (const s of [-1, 1]) {
        const a = shot.x - (rim + s * RIM.w),
          b = shot.y - RIM.y,
          d = hypot(a, b)
        if (d < 11 && shot.vy > 0 && shot.long > -42 && shot.long < 66) {
          const n = (shot.vx * a + shot.vy * b) / d
          if (n < 0) {
            shot.vx -= (1.55 * n * a) / d
            shot.vy -= (1.55 * n * b) / d
            shot.clean = false
            hear("hit")
          }
        }
      }
      if (
        !shot.been &&
        shot.vy > 0 &&
        was < RIM.y &&
        shot.y >= RIM.y &&
        abs(shot.x - rim) < RIM.w - 5 &&
        shot.long > -42 &&
        shot.long < 66
      ) {
        if (shot.long > 38) shot.clean = false
        shot.been = true
        shot.vx *= 0.25
        shot.vy *= 0.5
        shot.net = 0.3
        made++
        streak++
        best = max(best, streak)
        const more =
          ((shot.clean ? 3 : 2) + (streak > 2 ? 1 : 0)) * (gold() ? 2 : 1)
        points += more
        // A hot hand buys a little more clock.
        if (streak > 4) left = min(45, left + 1.5)
        cheer = gold() || left < 0 ? 1.8 : 0.9
        say(
          left < 0
            ? "At the buzzer"
            : gold()
              ? "Money ball"
              : streak > 4
                ? "On fire"
                : shot.clean
                  ? "Nothing but net"
                  : shot.long > 38
                    ? "Off the glass"
                    : "Off the iron, and in",
        )
        hear("good")
      }
      if (shot.y > 350 || abs(shot.x - W / 2) > 220) {
        if (!shot.been) {
          streak = 0
          say(
            shot.long < -42
              ? "Short. Pull further"
              : shot.long > 66
                ? "Long. Ease off"
                : pick(["Wide", "So close"]),
          )
        }
        shot = null
        thrown++
        from = W / 2 + (made > 2 ? any(-90, 90) : 0)
      }
    },
    draw(c, now) {
      box(c, 0, 0, W, H, "#1b1747")
      crowd(c, 142, 11, now, cheer)
      box(c, 0, 230, W, 6, "#ff3a4c")
      box(c, 0, 236, W, H, "#d8a066")
      for (let i = 0; i < 16; i++)
        box(c, i * 20, 236, 1, H, i % 2 ? "#c48c54" : "#e8b47a")
      box(c, 96, 262, 128, 2, "#fff6ec")
      box(c, 70, 262, 28, 2, "#fff6ec")
      box(c, 222, 262, 28, 2, "#fff6ec")
      // Board and rim, drawn before the ball going up and after it coming down.
      box(c, rim - 3, 0, 6, 66, "#4a4660")
      box(c, rim - 46, 56, 92, 58, "#dfe8f6")
      box(c, rim - 46, 56, 92, 3, "#c5203a")
      box(c, rim - 46, 111, 92, 3, "#c5203a")
      for (const [a, b, w, h] of [
        [-16, 78, 32, 2],
        [-16, 104, 32, 2],
        [-16, 78, 2, 28],
        [14, 78, 2, 28],
      ])
        box(c, rim + a, b, w, h, "#c5203a")
      const net = () => {
        const sway = shot?.net ? sin(now * 40) * 3 : 0
        for (let i = 0; i < 6; i++) {
          const a = -RIM.w + 4 + i * 7.6
          for (let j = 0; j < 5; j++)
            box(
              c,
              rim + a * (1 - j * 0.09) + (j * sway) / 4,
              RIM.y + 4 + j * 6,
              2,
              4,
              "#ffffff",
            )
        }
        box(c, rim - RIM.w - 2, RIM.y - 1, RIM.w * 2 + 4, 5, "#ff7a2e")
      }
      const at = shot ?? { x: from, y: 318, vy: -1 },
        r = shot ? max(9, min(16, 16 - (318 - shot.y) * 0.032)) : 16
      if (at.vy < 0) net()
      if (pull && to[1] - pull[1] > 8) {
        const [a, b] = speed()
        for (let i = 1; i < 11; i++) {
          const u = i * 0.055
          box(
            c,
            from + a * u - 1,
            318 + b * u + (G * u * u) / 2,
            3,
            3,
            "#fff6c6",
          )
        }
        // How hard, against how hard it needs to be.
        const y = (v: number) => 330 - ((v - 300) / 390) * 220
        box(c, 298, 108, 14, 224, "#141128")
        box(
          c,
          300,
          y(need() + 66),
          10,
          y(need() - 42) - y(need() + 66),
          "#4f9e58",
        )
        box(c, 294, y(-b) - 2, 22, 4, "#ffd04a")
      }
      box(c, from - 20, 344, 40, 5, "#a8743c")
      for (const s of trail) {
        const w = s.t * 34
        box(
          c,
          s.x - w / 2 + sin(s.t * 60) * 2,
          s.y - w / 2,
          w,
          w,
          s.t > 0.2 ? "#ffd04a" : "#ff5a2e",
        )
      }
      ball(
        c,
        at.x,
        at.y,
        round(r / 2) * 2,
        gold() ? "#ffd04a" : "#e8752e",
        gold() ? "#c5203a" : "#5a2418",
      )
      // The rack: what's left of these five.
      for (let i = thrown % 5; i < 5; i++)
        box(c, 12 + i * 14, 374, 10, 10, i === 4 ? "#ffd04a" : "#e8752e")
      if (at.vy >= 0) net()
      if (said) word(c, note, W / 2, 28, 15, "#ffd04a")
    },
    hud: () =>
      `${max(0, Math.ceil(left))} seconds, ${points} points${streak > 1 ? `, ${streak} in a row` : ""}`,
    score: () => points,
    over: () =>
      left <= 0 && !shot
        ? best > 1
          ? `Your longest run was ${best} in a row.`
          : "The rim was not kind."
        : "",
  }
}

// ---------------------------------------------------------- the scoop line
const tubs: [string, string, string][] = [
  ["Orange custard", "#ffb050", "#7a4a34"],
  ["Blue moon", "#6ab8ea", "#a8dcf6"],
  ["Strawberry", "#ff9ab0", "#d8486a"],
  ["Mint chip", "#9adcb0", "#4a3428"],
  ["Badger blast", "#7a4a34", "#3a2018"],
  ["Vanilla", "#fff0cc", "#e8d49a"],
]
export function scoop(hear: Hear): Game {
  type Order = { want: number[]; wait: number; full: number; face: number }
  const line: Order[] = []
  let have: number[] = [],
    served = 0,
    points = 0,
    lost = 0,
    next = 0,
    wave = 0,
    flash = 0,
    ok = true,
    spot = 0
  const come = () => {
    const n = 1 + floor(any(0, min(3.99, 1.4 + served * 0.16))),
      full = max(4.5, 17 - served * 0.34) + n * 1.4
    line.push({
      want: Array.from({ length: n }, () => floor(any(0, 6))),
      wait: full,
      full,
      face: floor(any(0, 5)),
    })
  }
  const add = (i: number) => {
    if (have.length < 4) {
      have.push(i)
      hear("hit")
    }
  }
  const give = () => {
    const o = line[0]
    if (!o || !have.length) return
    ok = o.want.length === have.length && o.want.every((v, i) => v === have[i])
    flash = 0.5
    if (ok) {
      points += o.want.length * 2 + (o.wait > o.full * 0.5 ? 2 : 0)
      served++
      wave = 1
      line.shift()
      hear("good")
    } else {
      o.wait -= 3
      hear("bad")
    }
    have = []
  }
  const tubAt = (x: number, y: number) =>
    y > 288 && y < 376 && x > 8 && x < 312
      ? floor((x - 8) / 101.4) + (y > 332 ? 3 : 0)
      : -1
  return {
    tap(x, y) {
      const i = tubAt(x, y)
      if (i >= 0) return add(min(5, i))
      if (y > 376 && x < W / 2) have.pop()
      else if (y < 288 || y > 376) give()
    },
    move() {},
    key(k, down) {
      if (!down) return
      if (k === "arrowleft" || k === "a") spot = (spot + 5) % 6
      if (k === "arrowright" || k === "d") spot = (spot + 1) % 6
      if (k === "arrowdown" || k === "s" || k === " ") add(spot)
      if (k === "arrowup" || k === "w" || k === "enter") give()
    },
    step(dt) {
      wave = max(0, wave - dt * 2)
      flash = max(0, flash - dt)
      next -= dt
      if (next < 0 && line.length < 4) {
        come()
        next = max(2.6, 6.4 - served * 0.14)
      }
      if (!line.length) next = min(next, 0.4)
      line.forEach((o, i) => (o.wait -= dt * (i ? 0.25 : 1)))
      if (line[0]?.wait <= 0) {
        line.shift()
        lost++
        have = []
        hear("bad")
      }
    },
    draw(c, now) {
      box(c, 0, 0, W, H, "#f4e6cc")
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 11; i++)
          if ((i + j) % 2) box(c, i * 30, j * 30, 30, 30, "#f8eedb")
      box(c, 0, 0, W, 30, "#17141f")
      word(c, "BABCOCK", W / 2, 7, 16, "#ff5a68")
      // The line, from the back forward.
      for (let i = min(3, line.length - 1); i >= 0; i--) {
        const o = line[i],
          x = i ? 196 + i * 40 : 78,
          s = i ? 0.62 : 1,
          y = i ? 176 : 204,
          coat = ["#c5203a", "#3f7fc8", "#4f9e58", "#8a5ac8", "#e8a03c"][
            o.face
          ],
          skin = ["#ffcfa8", "#d79a70", "#9a6244", "#f2bd94", "#6b4030"][o.face]
        const bob = sin(now * 3 + i) * 2 * s
        box(c, x - 26 * s, y + bob, 52 * s, 60, coat)
        box(c, x - 18 * s, y - 40 * s + bob, 36 * s, 38 * s, skin)
        box(c, x - 20 * s, y - 48 * s + bob, 40 * s, 14 * s, "#2a1c2c")
        box(c, x - 9 * s, y - 24 * s + bob, 5 * s, 6 * s, "#1a1433")
        box(c, x + 5 * s, y - 24 * s + bob, 5 * s, 6 * s, "#1a1433")
        box(
          c,
          x - 7 * s,
          y - 11 * s + bob,
          15 * s,
          3 * s,
          o.wait < o.full * 0.3 ? "#7a2a34" : "#b8503c",
        )
      }
      const o = line[0]
      if (o) {
        // What they want, bottom scoop at the bottom.
        box(c, 124, 44, 92, 108, "#ffffff")
        box(c, 116, 118, 10, 10, "#ffffff")
        box(c, 164, 132, 12, 3, "#d8a060")
        for (let j = 0; j < 4; j++)
          box(c, 164 + j, 135 + j * 3, 12 - j * 2, 3, "#c88c4a")
        o.want.forEach((v, i) => {
          box(c, 156, 116 - i * 17, 28, 16, tubs[v][1])
          box(c, 159, 113 - i * 17, 22, 4, tubs[v][1])
          box(c, 162, 121 - i * 17, 4, 3, tubs[v][2])
          box(c, 174, 118 - i * 17, 4, 3, tubs[v][2])
        })
        box(c, 40, 34, 76, 7, "#d8c8b0")
        box(
          c,
          40,
          34,
          (76 * max(0, o.wait)) / o.full,
          7,
          o.wait > o.full * 0.35 ? "#4f9e58" : "#c5203a",
        )
      }
      // The glass, the cone being built, and the tubs.
      box(c, 0, 250, W, 34, "#b8d4e4")
      box(c, 0, 250, W, 4, "#ffffff")
      box(c, 0, 284, W, H, "#fff6ec")
      const y0 = 262 - wave * 30
      box(c, W / 2 - 14, y0, 28, 5, "#e0ac68")
      for (let j = 0; j < 6; j++)
        box(c, W / 2 - 12 + j * 2, y0 + 5 + j * 4, 24 - j * 4, 4, "#c88c4a")
      have.forEach((v, i) => {
        box(c, W / 2 - 18, y0 - 19 - i * 19, 36, 19, tubs[v][1])
        box(c, W / 2 - 14, y0 - 22 - i * 19, 28, 4, tubs[v][1])
        box(c, W / 2 - 9, y0 - 14 - i * 19, 5, 4, tubs[v][2])
        box(c, W / 2 + 6, y0 - 10 - i * 19, 5, 4, tubs[v][2])
      })
      tubs.forEach(([name, a, b], i) => {
        const x = 8 + (i % 3) * 101.4,
          y = 290 + floor(i / 3) * 43
        box(c, x, y, 98, 40, i === spot ? "#c5203a" : "#8a8c9c")
        box(c, x + 3, y + 3, 92, 34, a)
        for (let k = 0; k < 7; k++)
          box(
            c,
            x + 8 + noise(i * 9 + k) * 78,
            y + 7 + noise(i * 5 + k * 3) * 8,
            6,
            3,
            b,
          )
        box(c, x + 3, y + 25, 92, 12, "#17141fdd")
        word(c, name, x + 49, y + 26, 10, "#ffffff")
      })
      word(c, "Undo", W / 4, 382, 12, "#8a2434")
      word(c, "Hand it over", (W * 3) / 4, 382, 12, "#2f6a4a")
      if (flash)
        word(
          c,
          ok ? "Perfect" : "Not what they ordered",
          W / 2,
          160,
          18,
          ok ? "#2f7a4a" : "#c5203a",
        )
    },
    hud: () => `${served} served, ${3 - lost} walkouts to go`,
    score: () => points,
    over: () =>
      lost > 2
        ? served > 12
          ? "They’re asking when your next shift is."
          : `${served} cones out the door.`
        : "",
  }
}

// ------------------------------------------------------------ a careful dig
const finds: [string, string[]][] = [
  [
    "a mastodon tooth",
    [".####.", "######", "######", "##.##.", "#..#..", "#..#.."],
  ],
  ["a rib", ["#.....", "##....", ".##...", "..##..", "...##.", "....##"]],
  ["a trilobite", ["..##..", ".####.", "######", ".####.", "######", "..##.."]],
  ["an ammonite", [".####.", "##..##", "#.##.#", "#.##.#", "##...#", ".####."]],
  ["a claw", ["....##", "...###", "..###.", ".###..", "###...", "##...."]],
  ["a leg bone", ["##..##", "######", "..##..", "..##..", "######", "##..##"]],
]
export function dig(hear: Hear): Game {
  const N = 10,
    S = 30,
    ox = 10,
    oy = 66
  let depth: number[] = [],
    bone: boolean[] = [],
    rock: boolean[] = [],
    which = 0,
    left = 70,
    points = 0,
    dug = 0,
    care = 3,
    hammer = false,
    cx = 5,
    cy = 5,
    note = "Brush the sand off. Don’t hit the bone.",
    done = 0,
    dust: { x: number; y: number; t: number }[] = []
  const lay = () => {
    which = (dug * 5 + floor(any(0, 6))) % finds.length
    const at = [floor(any(0, 5)), floor(any(0, 5))],
      art = finds[which][1]
    depth = []
    bone = []
    rock = []
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = j * N + i
        bone[k] = art[j - at[1]]?.[i - at[0]] === "#"
        depth[k] = 2 + (Math.random() < 0.4 ? 1 : 0)
        rock[k] = Math.random() < 0.13 + dug * 0.02
      }
  }
  lay()
  const hit = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= N || j >= N || done) return
    const k = j * N + i
    if (depth[k] <= 0) {
      if (hammer && bone[k]) crack()
      return
    }
    if (rock[k] && !hammer) {
      note = "That’s rock. It needs the hammer."
      return
    }
    // The hammer takes the rock and nothing under it.
    const stone = rock[k]
    depth[k] = stone ? 1 : max(0, depth[k] - (hammer ? 3 : 1))
    rock[k] = false
    for (let n = 0; n < 4; n++)
      dust.push({
        x: ox + i * S + any(0, S),
        y: oy + j * S + any(0, S),
        t: 0.5,
      })
    hear("hit")
    if (hammer && bone[k] && !stone) {
      crack()
      if (care <= 0) return
    }
    if (depth[k] === 0 && bone[k]) points++
    if (bone.every((b, n) => !b || depth[n] <= 0)) {
      points += 8 + round(left / 8)
      dug++
      done = 1.8
      left = min(80, left + 16)
      note = `It’s ${finds[which][0]}.`
      hear("good")
    }
  }
  const crack = () => {
    care--
    points = max(0, points - 2)
    note =
      care > 0 ? "Careful. That was bone." : "That was the last clean piece."
    hear("bad")
  }
  const brush = (x: number, y: number) => {
    const i = floor((x - ox) / S),
      j = floor((y - oy) / S)
    if (i === cx && j === cy && held) return
    cx = max(0, min(N - 1, i))
    cy = max(0, min(N - 1, j))
    hit(i, j)
  }
  let held = false
  return {
    tap(x, y) {
      if (y > 370) {
        hammer = x > W / 2
        return
      }
      held = false
      brush(x, y)
      held = true
    },
    move(x, y) {
      if (held && !hammer && y < 370) brush(x, y)
    },
    up() {
      held = false
    },
    key(k, down) {
      if (!down) return
      if (k === "arrowleft") cx = max(0, cx - 1)
      if (k === "arrowright") cx = min(N - 1, cx + 1)
      if (k === "arrowup") cy = max(0, cy - 1)
      if (k === "arrowdown") cy = min(N - 1, cy + 1)
      if (k === "w" || k === "s") hammer = !hammer
      if (k === " " || k === "enter") hit(cx, cy)
    },
    step(dt) {
      dust = dust.filter((d) => (d.t -= dt) > 0)
      if (done) {
        done = max(0, done - dt)
        if (!done) {
          lay()
          note = "Next square. The clock’s still going."
        }
      } else left -= dt
    },
    draw(c, now) {
      box(c, 0, 0, W, H, "#4a3428")
      box(c, 4, 60, W - 8, 312, "#7a5a3c")
      word(c, note, W / 2, 24, note.length > 36 ? 11 : 13, "#ffe5b8")
      box(c, 10, 46, 300, 8, "#2a1c18")
      box(c, 10, 46, min(300, (300 * max(0, left)) / 70), 8, "#ffcf4a")
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const k = j * N + i,
            x = ox + i * S,
            y = oy + j * S,
            d = depth[k]
          box(
            c,
            x,
            y,
            S,
            S,
            d > 2
              ? "#e0ba80"
              : d > 1
                ? "#cca06a"
                : d > 0
                  ? "#ae8052"
                  : "#6a4a34",
          )
          for (let n = 0; n < 3; n++)
            box(
              c,
              x + noise(k * 3 + n + d) * 26,
              y + noise(k * 5 + n) * 26,
              3,
              2,
              d > 0 ? "#f0d09a" : "#7d5a40",
            )
          if (d <= 0 && bone[k]) {
            box(c, x + 1, y + 1, S - 2, S - 2, "#f2e2c0")
            box(c, x + 1, y + S - 6, S - 2, 5, "#c8a878")
            box(c, x + 6, y + 6, 8, 4, "#ffffff")
          } else if (d === 1 && bone[k]) box(c, x + 9, y + 11, 12, 8, "#d8bd92")
          if (rock[k] && d > 0) {
            box(c, x + 4, y + 7, 22, 17, "#7a7684")
            box(c, x + 7, y + 4, 14, 6, "#9a96a4")
          }
          if (d > 0 && (j === 0 || depth[k - N] <= 0))
            box(c, x, y, S, 2, "#f6dcae")
        }
      dust.forEach((d) => box(c, d.x, d.y - (0.5 - d.t) * 30, 3, 3, "#f0d09a"))
      if (done)
        for (let i = 0; i < 24; i++)
          box(
            c,
            noise(i) * W,
            66 + ((noise(i + 9) * 300 + now * 60) % 300),
            3,
            3,
            "#fff6c6",
          )
      c.strokeStyle = "#ffffffaa"
      c.lineWidth = 2
      c.strokeRect(ox + cx * S + 1, oy + cy * S + 1, S - 2, S - 2)
      for (const [i, name] of [
        [0, "Brush"],
        [1, "Hammer"],
      ] as const) {
        const on = hammer === !!i
        box(c, 6 + i * 156, 374, 152, 24, on ? "#ffcf4a" : "#6a4a34")
        word(c, name, 82 + i * 156, 379, 13, on ? "#2a1c18" : "#e8d0a8")
      }
    },
    hud: () =>
      `${max(0, Math.ceil(left))} seconds, ${dug} found, ${care} cracks left`,
    score: () => points,
    over: () =>
      left <= 0 || care <= 0
        ? dug
          ? `${dug} for the collection.`
          : "The sand won this one."
        : "",
  }
}

// -------------------------------------------------------- off the Terrace pier
const swim: [string, string, string, number, number, number][] = [
  // Name, body, belly, points, how fast, how hard it fights.
  ["bluegill", "#4a7ab8", "#f0a04a", 2, 34, 0.5],
  ["perch", "#c8b03a", "#f4e0a0", 3, 44, 0.65],
  ["walleye", "#8a8a4a", "#e8dcb0", 6, 40, 0.95],
  ["northern", "#4a7a4a", "#d8e4b8", 9, 62, 1.25],
  ["muskie", "#6a6a3c", "#e8d8a0", 20, 74, 1.7],
]
export function fish(hear: Hear): Game {
  type Fish = { x: number; y: number; k: number; way: number; n: number }
  let left = 75,
    points = 0,
    hookX = 200,
    hookY = 126,
    down = false,
    phase: "drop" | "bite" | "reel" = "drop",
    on: Fish | null = null,
    bite = 0,
    tight = 0.4,
    note = "",
    said = 0,
    biggest = -1,
    count = 0,
    t = 0
  const school: Fish[] = []
  const add = () => {
    const r = Math.random(),
      k = r < 0.4 ? 0 : r < 0.68 ? 1 : r < 0.86 ? 2 : r < 0.965 ? 3 : 4,
      way = Math.random() < 0.5 ? -1 : 1
    school.push({
      x: way > 0 ? -40 : W + 40,
      y: 165 + k * 34 + any(-18, 34),
      k,
      way,
      n: any(0, 9),
    })
  }
  for (let i = 0; i < 5; i++) {
    add()
    school[i].x = any(20, W - 20)
  }
  const press = (v: boolean) => {
    if (v && phase === "bite" && on) {
      phase = "reel"
      tight = 0.45
      hear("hit")
    }
    down = v
  }
  const tell = (text: string) => {
    note = text
    said = 1.6
  }
  return {
    tap() {
      press(true)
    },
    move(x) {
      if (phase === "drop") hookX = max(70, min(W - 14, x))
    },
    up() {
      press(false)
    },
    key(k, v) {
      if (k === " " || k === "enter" || k === "arrowdown" || k === "arrowup")
        press(v)
      if (v && k === "arrowleft") hookX = max(70, hookX - 14)
      if (v && k === "arrowright") hookX = min(W - 14, hookX + 14)
    },
    step(dt) {
      t += dt
      left -= dt
      said = max(0, said - dt)
      while (school.length < 7) add()
      for (const f of school) {
        if (f === on) continue
        f.x += f.way * swim[f.k][4] * dt
        f.y += sin(t * 1.4 + f.n) * 5 * dt
      }
      for (let i = school.length - 1; i >= 0; i--)
        if (abs(school[i].x - W / 2) > W / 2 + 50) school.splice(i, 1)
      if (phase === "drop") {
        // Hold to let line out, let go and it winds back up.
        hookY = max(126, min(H - 16, hookY + (down ? 92 : -58) * dt))
        const f = school.find(
          (f) => abs(f.x + f.way * 12 - hookX) < 12 && abs(f.y - hookY) < 11,
        )
        if (f && hookY > 140) {
          on = f
          phase = "bite"
          bite = 0.95
          down = false
          hear("hit")
          tell("A bite. Tap now")
        }
      } else if (phase === "bite") {
        bite -= dt
        if (bite < 0) {
          on = null
          phase = "drop"
          tell("Gone, with your worm")
        }
      } else if (on) {
        const hard = swim[on.k][5],
          pull = 0.5 + 0.5 * sin(t * (2 + hard) + on.n * 3)
        tight +=
          ((down ? 0.62 : -0.5) + pull * hard * (down ? 0.62 : 0.16)) * dt
        if (down) hookY -= (62 - hard * 14) * dt
        else hookY = min(H - 16, hookY + pull * hard * 26 * dt)
        hookX = max(70, min(W - 14, hookX + sin(t * 3 + on.n) * hard * 34 * dt))
        on.x = hookX - on.way * 12
        on.y = hookY
        if (tight > 1 || tight < 0) {
          tell(tight > 1 ? "The line snapped" : "It shook the hook")
          school.splice(school.indexOf(on), 1)
          on = null
          phase = "drop"
          hookY = 126
          down = false
          hear("bad")
        } else if (hookY < 130) {
          points += swim[on.k][3]
          count++
          biggest = max(biggest, on.k)
          tell(`A ${swim[on.k][0]}`)
          school.splice(school.indexOf(on), 1)
          on = null
          phase = "drop"
          down = false
          hear("good")
        }
      }
    },
    draw(c, now) {
      ;["#4a3a78", "#8a5a94", "#e08a86", "#ffc48a"].forEach((k, i) =>
        box(c, 0, i * 28, W, 40, k),
      )
      box(c, 236, 74, 30, 24, "#fff0c0")
      box(c, 0, 104, W, 6, "#3a3a6a")
      for (let i = 0; i < 9; i++)
        box(c, i * 40 + 6, 98 - noise(i) * 8, 24, 12, "#3a3a6a")
      for (let i = 0; i < 10; i++)
        box(
          c,
          0,
          112 + i * 30,
          W,
          30,
          [
            "#5a8ab8",
            "#4a7aae",
            "#3f6ca2",
            "#356096",
            "#2c5488",
            "#264a7c",
            "#20406e",
            "#1b3862",
            "#172f54",
            "#142848",
          ][i],
        )
      for (let i = 0; i < 14; i++)
        box(
          c,
          (noise(i) * W + now * 12) % W,
          112 + (i % 3) * 3,
          16,
          2,
          "#ffd8a8",
        )
      for (let i = 0; i < 18; i++) {
        const x = noise(i * 7) * W,
          tall = 24 + noise(i) * 44
        for (let j = 0; j < tall; j += 6)
          box(c, x + sin(now * 1.4 + j * 0.1 + i) * 3, H - j, 4, 7, "#3a7a5a")
      }
      school.forEach((f) => {
        const [, a, b, , ,] = swim[f.k],
          s = 0.8 + f.k * 0.34,
          w = f.way,
          at = (x: number, y: number, l: number, h: number, ink: string) =>
            box(
              c,
              f.x + (w > 0 ? x * s : -(x + l) * s),
              f.y + y * s,
              l * s,
              h * s,
              ink,
            )
        const flap = sin(now * 9 + f.n) * 2
        at(-13, -4 + flap, 6, 8, a)
        at(-8, -4, 18, 8, a)
        at(-5, -6, 11, 12, a)
        at(-5, 2, 13, 4, b)
        at(6, -2, 2, 2, "#141128")
        if (f.k === 1 || f.k > 2)
          for (let i = 0; i < 3; i++) at(-4 + i * 4, -5, 1.6, 7, "#2a3a2a")
      })
      // The pier, somebody in a sunburst chair, and the line.
      box(c, 0, 110, 58, 8, "#a8704a")
      box(c, 8, 118, 6, 60, "#6a4434")
      box(c, 42, 118, 6, 60, "#6a4434")
      box(c, 10, 88, 22, 5, "#ffc53a")
      box(c, 8, 70, 5, 22, "#ffc53a")
      box(c, 14, 74, 15, 17, "#c5203a")
      box(c, 16, 61, 12, 13, "#f2bd94")
      box(c, 14, 57, 16, 6, "#fff6ec")
      const tip = [64, 62 + (phase === "reel" ? tight * 14 : 0)]
      for (let i = 0; i < 9; i++)
        box(
          c,
          28 + ((tip[0] - 28) * i) / 8,
          84 + ((tip[1] - 84) * i) / 8,
          5,
          3,
          "#3a2430",
        )
      for (let i = 0; i <= 16; i++)
        box(
          c,
          tip[0] + (hookX - tip[0]) * min(1, i / 5),
          i < 5
            ? tip[1] + (112 - tip[1]) * (i / 5) ** 2
            : 112 + ((hookY - 112) * (i - 5)) / 11,
          1,
          2,
          "#ffffff",
        )
      c.strokeStyle = "#ffffffcc"
      c.lineWidth = 1
      c.beginPath()
      c.moveTo(round(hookX) + 0.5, 112)
      c.lineTo(round(hookX) + 0.5, hookY)
      c.stroke()
      if (!on) {
        box(c, hookX - 1, hookY, 3, 7, "#e8ecf6")
        box(c, hookX - 5, hookY + 5, 5, 3, "#ff9ab0")
      }
      if (phase === "bite") word(c, "!", hookX, hookY - 28, 22, "#ffd04a")
      if (phase === "reel") {
        box(c, 296, 130, 14, 180, "#141128")
        box(c, 298, 132, 10, 34, "#c5203a")
        box(c, 298, 166, 10, 108, "#4f9e58")
        box(c, 298, 274, 10, 34, "#c5203a")
        box(c, 292, 132 + 176 * (1 - max(0, min(1, tight))), 22, 4, "#fff6ec")
      }
      if (said) word(c, note, W / 2, 26, 15, "#fff6e6")
    },
    hud: () =>
      `${max(0, Math.ceil(left))} seconds, ${count} landed, ${points} points`,
    score: () => points,
    over: () =>
      left <= 0
        ? count
          ? `The best of them was a ${swim[biggest][0]}. They all went back.`
          : "A lovely evening to catch nothing."
        : "",
  }
}

// ------------------------------------------------------------- an eight at dawn
export function row(hear: Hear): Game {
  let far = 0,
    speed = 30,
    beat = 0,
    t = 0,
    run = 0,
    best = 0,
    note = "",
    said = 0,
    crab = 0,
    side = 0,
    drift = 0,
    push = 0,
    pulled = false,
    last = 0
  const LONG = 2000,
    pace = () => 0.52 + min(0.34, speed / 420)
  const say = (text: string) => {
    note = text
    said = 0.7
  }
  const stroke = () => {
    if (crab > 0 || pulled) return
    pulled = true
    const off = min(beat, 1 - beat)
    push = 1
    if (off < 0.075) {
      speed += 15
      run++
      best = max(best, run)
      say(run > 7 ? "Swing" : "Perfect")
      hear("good")
    } else if (off < 0.17) {
      speed += 7
      run = 0
      say(beat < 0.5 ? "A touch late" : "A touch early")
      hear("hit")
    } else {
      speed *= 0.72
      run = 0
      crab = 0.7
      say("You caught a crab")
      hear("bad")
    }
  }
  return {
    tap() {
      stroke()
    },
    move() {},
    key(k, v) {
      if (v && (k === " " || k === "enter" || k === "arrowup")) stroke()
      if (v && k === "arrowleft") side = -1
      if (v && k === "arrowright") side = 1
      if (!v && (k === "arrowleft" || k === "arrowright")) side = 0
    },
    step(dt) {
      if (far >= LONG) return
      t += dt
      said = max(0, said - dt)
      crab = max(0, crab - dt)
      push = max(0, push - dt * 2.4)
      const was = beat
      beat += dt * pace()
      if (was < 0.5 && beat >= 0.5) {
        // Nobody pulled on that one.
        if (!pulled) {
          run = 0
          if (t > 2) speed *= 0.86
        }
        pulled = false
      }
      if (beat >= 1) beat -= 1
      speed = max(24, min(172, speed - (3 + speed * 0.075) * dt))
      far = min(LONG, far + (speed * dt) / 3.1)
      drift += side * dt * 10
      drift *= 1 - dt
      if (floor(far / 500) > last) {
        last = floor(far / 500)
        if (far < LONG) say(`${last * 500} meters`)
      }
    },
    draw(c, now) {
      ;["#2f3a78", "#6a5a9a", "#e08a9a", "#ffc49a", "#ffe0b0"].forEach((k, i) =>
        box(c, 0, i * 18, W, 24, k),
      )
      // The Capitol slides by on the far side of the isthmus.
      const sx = 210 - far * 0.05
      box(c, sx - 60, 76, 170, 16, "#4a4a86")
      box(c, sx - 16, 62, 32, 16, "#5a5a96")
      box(c, sx - 8, 48, 16, 16, "#5a5a96")
      box(c, sx - 2, 38, 4, 12, "#5a5a96")
      for (let i = 0; i < 14; i++)
        box(
          c,
          ((((i * 34 - far * 0.09) % 460) + 460) % 460) - 60,
          82 - noise(i) * 8,
          30,
          14,
          "#3a4a6a",
        )
      for (let i = 0; i < 11; i++)
        box(c, 0, 92 + i * 28, W, 28, i % 2 ? "#4a86b0" : "#447ea8")
      for (let i = 0; i < 44; i++) {
        const y = 96 + noise(i * 3) * 300,
          k = 0.4 + (y - 92) / 200,
          x = ((((noise(i) * W * 1.4 - far * 6 * k) % 450) + 450) % 450) - 60
        box(c, x, y, 10 + 22 * k, 2, i % 4 ? "#6aa6c8" : "#ffd8b0")
      }
      // Buoys.
      for (const y of [150, 312])
        for (let i = 0; i < 6; i++) {
          const x = ((((i * 80 - far * 6) % 480) + 480) % 480) - 40
          box(c, x, y, 9, 9, i % 2 ? "#ff7a3c" : "#ffcf4a")
          box(c, x, y + 9, 9, 2, "#2f5f88")
        }
      const y = 226 + sin(now * 2) * 2 + drift,
        lean = push * 14,
        x0 = 28 + lean * 0.3
      // The far oars, the shell, eight and a cox, then the near oars.
      const reach = beat < 0.5 ? beat * 2 : 2 - beat * 2,
        swing = (0.5 - reach) * 34,
        wet = beat < 0.36
      const blade = (i: number, near: number) => {
        const x = x0 + 40 + i * 25,
          bx = x + swing + (crab > 0 && i === 3 ? 12 : 0),
          by = y + near * (wet ? 40 : 32)
        for (let k = 0; k < 7; k++)
          box(
            c,
            x + ((bx - x) * k) / 6,
            y + 4 + ((by - y - 4) * k) / 6,
            3,
            4,
            "#f2e2c0",
          )
        box(c, bx - 5, by, 13, 6, "#c5203a")
        box(c, bx - 1, by, 4, 6, "#fff6ec")
        if (wet) {
          box(c, bx - 9, by + 5, 22, 3, "#d8eef8")
          box(c, bx + 12, by + 1, 5, 3, "#ffffff")
        }
      }
      for (let i = 1; i < 8; i += 2) blade(i, -1)
      box(c, x0, y + 4, 262, 8, "#fff6ec")
      box(c, x0 + 6, y + 11, 250, 4, "#c5203a")
      box(c, x0 - 10, y + 6, 12, 4, "#fff6ec")
      box(c, x0 + 260, y + 6, 14, 4, "#fff6ec")
      for (let i = 0; i < 8; i++) {
        const x = x0 + 30 + i * 25 + swing * 0.34
        box(c, x, y - 8, 11, 13, "#c5203a")
        box(c, x + 1, y - 17, 9, 9, ["#ffcfa8", "#d79a70", "#9a6244"][i % 3])
        box(
          c,
          x + 1,
          y - 20,
          9,
          4,
          ["#3a2420", "#1f1a2a", "#b87a3c"][(i * 2) % 3],
        )
        box(c, x + 9, y - 4, 8, 3, ["#ffcfa8", "#d79a70", "#9a6244"][i % 3])
      }
      box(c, x0 + 236, y - 4, 10, 9, "#2a2440")
      box(c, x0 + 236, y - 13, 9, 9, "#f2bd94")
      box(c, x0 + 235, y - 16, 11, 4, "#ffffff")
      for (let i = 0; i < 8; i += 2) blade(i, 1)
      // The stroke: pull when the marker crosses the catch.
      box(c, 30, 350, 260, 20, "#141a3a")
      box(c, 160 - 44, 352, 88, 16, "#3a6a8a")
      box(c, 160 - 20, 352, 40, 16, "#4fb06a")
      const u = beat > 0.5 ? beat - 1 : beat
      box(
        c,
        158 + u * 256,
        344,
        5,
        32,
        pulled && abs(u) < 0.2 ? "#8a8ab0" : "#ffd04a",
      )
      box(c, 30, 380, 260, 5, "#141a3a")
      box(c, 30, 380, (260 * far) / LONG, 5, "#c5203a")
      if (said) word(c, note, W / 2, 112, 17, "#fff6e6")
      if (t < 4 && !said)
        word(c, "Pull in the green", W / 2, 326, 12, "#fff6e6")
    },
    hud: () => {
      const s = floor(t)
      return `${round(LONG - far)} meters to go, ${floor(s / 60)}:${String(s % 60).padStart(2, "0")}${run > 2 ? `, ${run} clean strokes` : ""}`
    },
    // Quicker is better, so the score counts down from ten minutes.
    score: () => (far >= LONG ? max(1, round(600 - t)) : 0),
    over: () =>
      far >= LONG
        ? `Two thousand meters in ${floor(t / 60)}:${String(floor(t) % 60).padStart(2, "0")}, with ${best} clean strokes in a row.`
        : "",
  }
}

// ----------------------------------------------------------- off the floor
export function serve(hear: Hear): Game {
  let me = W / 2,
    want = W / 2,
    x = W / 2,
    y = 90,
    vx = 26,
    vy = 0,
    touches = 0,
    points = 0,
    lives = 3,
    rest = 0.8,
    swing = 0,
    cheer = 0,
    note = "",
    said = 0,
    left = false,
    right = false
  const FLOOR = 338,
    G = () => 330 + min(260, touches * 11)
  const say = (text: string) => {
    note = text
    said = 0.8
  }
  return {
    tap(a) {
      want = a
      swing = 0.22
    },
    move(a) {
      want = a
    },
    key(k, v) {
      if (k === "arrowleft" || k === "a") left = v
      if (k === "arrowright" || k === "d") right = v
      if (v && (k === " " || k === "enter" || k === "arrowup")) swing = 0.22
    },
    step(dt) {
      swing = max(0, swing - dt)
      said = max(0, said - dt)
      cheer = max(0, cheer - dt)
      if (left || right) want = me + (right ? 60 : -60)
      me += max(-330 * dt, min(330 * dt, want - me))
      me = max(18, min(W - 18, me))
      if (rest) {
        rest = max(0, rest - dt)
        return
      }
      vy += G() * dt
      x += vx * dt
      y += vy * dt
      if (x < 14 || x > W - 14) {
        vx = -vx
        x = max(14, min(W - 14, x))
      }
      const off = x - me
      if (vy > 0 && y > 268 && y < 312 && abs(off) < 34) {
        // A tap at the right moment sends it high; otherwise it only pops up.
        const spike = swing > 0
        vy = -(spike ? any(430, 480) : any(330, 372)) - min(90, touches * 3)
        vx = off * 3.6 + any(-34, 34) * (1 + touches / 14)
        touches++
        points += spike ? 2 : 1
        if (spike) say(pick(["Set", "Dug it", "Up"]))
        if (touches % 10 === 0) {
          cheer = 1.6
          points += 5
          say(`${touches} and counting`)
          hear("good")
        } else hear("hit")
        swing = 0
      }
      if (y > FLOOR) {
        lives--
        say("On the floor")
        hear("bad")
        x = W / 2 + any(-50, 50)
        y = 70
        vx = any(-40, 40)
        vy = 0
        rest = 0.9
      }
    },
    draw(c, now) {
      box(c, 0, 0, W, H, "#3a2638")
      for (let i = 0; i < 5; i++) {
        box(c, 20 + i * 60, 18, 36, 60, "#ffd9a0")
        box(c, 24 + i * 60, 12, 28, 8, "#ffd9a0")
        box(c, 37 + i * 60, 12, 2, 66, "#7a4438")
        box(c, 20 + i * 60, 40, 36, 2, "#7a4438")
        box(c, 20 + i * 60, 58, 36, 2, "#7a4438")
      }
      box(c, 0, 88, W, 6, "#8a4a3c")
      crowd(c, 104, 7, now, cheer)
      box(c, 0, 162, W, 8, "#f2ddc0")
      crowd(c, 178, 9, now, cheer)
      box(c, 0, 252, W, 8, "#8a2434")
      box(c, 0, 260, W, H, "#e0a468")
      box(c, 0, 344, W, 3, "#fff6ec")
      box(c, 0, 364, W, H, "#b8263c")
      for (let i = 0; i < 17; i++) box(c, i * 20, 200, 1, 46, "#ffffff88")
      for (let i = 0; i < 6; i++) box(c, 0, 200 + i * 9, W, 1, "#ffffff88")
      box(c, 0, 197, W, 4, "#ffffff")
      // Where it's coming down.
      box(c, x - 12, 340, 24, 4, "#8a5a38")
      const run = abs(want - me) > 4 ? sin(now * 18) * 5 : 0,
        up = swing > 0 ? 12 : 0
      box(c, me - 9 + run, 328, 7, 16, "#ffcfa8")
      box(c, me + 3 - run, 328, 7, 16, "#ffcfa8")
      box(c, me - 10, 320, 21, 11, "#1a1433")
      box(c, me - 11, 298, 23, 24, "#c5203a")
      box(c, me - 4, 303, 9, 10, "#fff6ec")
      box(c, me - 7, 281, 15, 17, "#ffcfa8")
      box(c, me - 8, 277, 17, 7, "#5a3424")
      box(c, me + 7, 282, 6, 13, "#5a3424")
      box(c, me - 24, 292 - up, 15, 6, "#ffcfa8")
      box(c, me + 10, 292 - up, 15, 6, "#ffcfa8")
      box(c, me - 28, 286 - up, 7, 8, "#ffcfa8")
      box(c, me + 22, 286 - up, 7, 8, "#ffcfa8")
      ball(c, x, y, 12, "#fff6ec", "#3f7fc8")
      box(c, x - 8, y - 5, 5, 3, "#ffcf4a")
      box(c, x + 3, y + 3, 5, 3, "#ffcf4a")
      if (said) word(c, note, W / 2, 224, 17, "#ffd04a")
    },
    hud: () => `${touches} touches, ${lives} ${lives === 1 ? "life" : "lives"}`,
    score: () => points,
    over: () =>
      lives < 1
        ? touches > 40
          ? "They’d like you to stay for practice."
          : `${touches} touches before it all fell apart.`
        : "",
  }
}
