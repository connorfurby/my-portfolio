// Trees that branch the way real ones do. Points are scattered through the shape
// of a crown, and the wood grows toward whichever are nearest, using each one up
// as it gets there. It is the space colonization method of Runions, Lane and
// Prusinkiewicz, drawn very small.
const { hypot, sqrt, cos, sin, PI, max, min, floor, round } = Math
type Box = (x: number, y: number, w: number, h: number, color: string) => void
type Knot = { x: number; y: number; from: number; kids: number; wide: number }

// Middle of the crown above the foot, how far it spreads and how tall it is,
// how it thins toward the top, and how clumped the leaves are.
export type Habit = {
  up: number
  wide: number
  tall: number
  taper: number
  clump: number
  // How long the clear trunk is.
  bole: number
}
export const habits: Habit[] = [
  // Oak, maple, elm, locust, birch.
  { up: 50, wide: 29, tall: 23, taper: 0.1, clump: 6.2, bole: 22 },
  { up: 49, wide: 24, tall: 27, taper: 0.45, clump: 5.4, bole: 20 },
  { up: 54, wide: 29, tall: 21, taper: -0.5, clump: 5, bole: 26 },
  { up: 50, wide: 27, tall: 23, taper: 0, clump: 4.2, bole: 23 },
  { up: 48, wide: 18, tall: 28, taper: 0.5, clump: 4.4, bole: 17 },
]
export function wood(habit: Habit, rand: () => number) {
  const { up, wide, tall, taper, bole } = habit,
    goals: [number, number][] = []
  while (goals.length < 210) {
    const a = rand() * PI * 2,
      r = sqrt(rand()),
      dy = sin(a) * r,
      dx = cos(a) * r * (1 - taper * dy * 0.6)
    goals.push([dx * wide, -up - dy * tall])
  }
  const knots: Knot[] = [{ x: 0, y: 0, from: -1, kids: 0, wide: 0 }]
  for (let y = -3; y > -bole; y -= 3)
    knots.push({
      x: sin(y * 0.11) * 0.8,
      y,
      from: knots.length - 1,
      kids: 0,
      wide: 0,
    })
  for (let step = 0; step < 46 && goals.length > 6; step++) {
    const pull = new Map<number, [number, number]>()
    for (let g = goals.length - 1; g >= 0; g--) {
      let near = 1e9,
        at = -1
      for (let i = 0; i < knots.length; i++) {
        const d = hypot(goals[g][0] - knots[i].x, goals[g][1] - knots[i].y)
        if (d < near) {
          near = d
          at = i
        }
      }
      if (near < 3.4) {
        goals.splice(g, 1)
        continue
      }
      if (near > 34) continue
      const p = pull.get(at) ?? [0, 0]
      p[0] += (goals[g][0] - knots[at].x) / near
      p[1] += (goals[g][1] - knots[at].y) / near
      pull.set(at, p)
    }
    if (!pull.size) break
    pull.forEach(([x, y], i) => {
      // Light pulls everything up a little.
      const v = y - 0.25,
        l = hypot(x, v) || 1
      knots.push({
        x: knots[i].x + (x / l) * 2.7,
        y: knots[i].y + (v / l) * 2.7,
        from: i,
        kids: 0,
        wide: 0,
      })
    })
  }
  // A limb is as thick as everything it feeds, squared and added up.
  for (let i = knots.length - 1; i > 0; i--) {
    const k = knots[i]
    if (!k.kids) k.wide = 0.62
    k.wide = k.wide || 0.62
    const p = knots[k.from]
    p.kids++
    p.wide = sqrt(p.wide ** 2 + k.wide ** 2)
  }
  return knots
}
export function drawWood(
  knots: Knot[],
  x: number,
  y: number,
  box: Box,
  dark: string,
  lite: string,
) {
  const most = max(...knots.map((k) => k.wide))
  for (let i = 1; i < knots.length; i++) {
    const a = knots[knots[i].from],
      b = knots[i],
      w = max(1, min(6, (b.wide / most) * 6.4)),
      n = max(1, round(hypot(b.x - a.x, b.y - a.y)))
    for (let t = 0; t <= n; t++) {
      const u = x + a.x + ((b.x - a.x) * t) / n,
        v = y + a.y + ((b.y - a.y) * t) / n
      box(u - w / 2, v, w, 1.4, dark)
      if (w > 2.4) box(u + w / 2 - 1, v, 1, 1.4, lite)
    }
  }
}
// Leaves hang in clumps off the ends, each clump lit from the upper right.
export function drawLeaves(
  knots: Knot[],
  habit: Habit,
  x: number,
  y: number,
  box: Box,
  tones: string[],
  rand: () => number,
) {
  const ends = knots
    .filter((k, i) => i > 9 && k.wide < 1.7 && -k.y > habit.bole)
    .sort((a, b) => a.x * 0.45 - a.y - (b.x * 0.45 - b.y))
  const size = habit.clump
  for (const k of ends) {
    if (rand() < 0.2 && k.kids) continue
    const whole = (k.x * 0.5 - (k.y + habit.up)) / 62 + 0.42
    for (let i = 0; i < 14; i++) {
      const a = rand() * PI * 2,
        r = sqrt(rand()) * size,
        dx = cos(a) * r,
        dy = sin(a) * r * 0.72,
        lit = whole * 0.62 + ((dx * 0.6 - dy) / size) * 0.34 + rand() * 0.24,
        w = 1 + floor(rand() * 3)
      box(
        round(x + k.x + dx - w / 2),
        round(y + k.y + dy),
        w,
        1 + floor(rand() * 2),
        tones[max(0, min(3, floor(lit * 4)))],
      )
    }
  }
}
