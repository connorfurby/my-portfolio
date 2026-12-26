import { fetchPlans } from "./plans"

// The real buildings near the Capitol, as things to eat: where each one's walls are,
// how big it is, and whose lot any spot is on.
export type Morsel = {
  id: number
  name: string
  p: [number, number][]
  x: number
  z: number
  // The lowest its ground goes, and how far up it runs.
  low: number
  tall: number
  size: number
  // How far off its middle its furthest corner is.
  far: number
  eaten: number
}
const SIDE = 2048,
  X0 = -1200,
  Z0 = -1000,
  CELL = 64
const { floor, hypot, max, min, abs, cbrt } = Math
export const DOME = 84
const inside = (p: [number, number][], x: number, z: number) => {
  let is = false
  for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
    const [u, v] = p[a],
      [s, t] = p[b]
    if (v > z !== t > z && x < ((s - u) * (z - v)) / (t - v) + u) is = !is
  }
  return is
}
const off = (p: [number, number][], x: number, z: number) => {
  if (inside(p, x, z)) return 0
  let near = 1e9
  for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
    const [u, v] = p[a],
      dx = p[b][0] - u,
      dz = p[b][1] - v,
      k = max(
        0,
        min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)),
      )
    near = min(near, hypot(u + dx * k - x, v + dz * k - z))
  }
  return near
}
const called = (area: number, tall: number, bulk: number) =>
  tall > 45
    ? "a tower"
    : bulk > 40000
      ? "half a block"
      : tall > 20
        ? "an apartment building"
        : bulk > 9000
          ? "a whole building"
          : bulk > 3000
            ? "a storefront"
            : area < 60
              ? "a garage"
              : "a house"
export type Larder = Awaited<ReturnType<typeof morsels>>
let kept: Promise<Omit<Morsel, "eaten">[]> | null = null,
  own: Int16Array | null = null
const load = (height: (x: number, z: number) => number) =>
  (kept ??= fetchPlans().then((plans) => {
    const list: Omit<Morsel, "eaten">[] = [],
      lots = (own = new Int16Array(SIDE * SIDE)),
      put = (p: [number, number][], tall: number, name = "") => {
        let x = 0,
          z = 0,
          area = 0
        p.forEach(([u, v], k) => {
          const [s, t] = p[(k + 1) % p.length]
          x += u / p.length
          z += v / p.length
          area += (u * t - s * v) / 2
        })
        area = abs(area)
        if (
          list.length > 4090 ||
          x < X0 + 60 ||
          z < Z0 + 60 ||
          x > X0 + SIDE - 60 ||
          z > Z0 + SIDE - 60
        )
          return
        const id = list.length + 1,
          far = max(...p.map(([u, v]) => hypot(u - x, v - z))),
          bulk = area * tall
        list.push({
          id,
          p,
          x,
          z,
          tall,
          far,
          name: name || called(area, tall, bulk),
          low: min(...p.map(([u, v]) => height(u, v))),
          size: max(4, cbrt(bulk) * 0.78),
        })
        for (let j = floor(z - far - Z0); j <= z + far - Z0; j++)
          for (let i = floor(x - far - X0); i <= x + far - X0; i++)
            if (
              i >= 0 &&
              j >= 0 &&
              i < SIDE &&
              j < SIDE &&
              !lots[j * SIDE + i] &&
              inside(p, X0 + i + 0.5, Z0 + j + 0.5)
            )
              lots[j * SIDE + i] = id
      }
    // The Capitol goes on first, so that nothing else can claim its steps.
    put(
      Array.from({ length: 24 }, (_, i): [number, number] => [
        Math.sin((i / 24) * 6.2832) * DOME,
        Math.cos((i / 24) * 6.2832) * DOME,
      ]),
      86,
      "the Capitol",
    )
    for (const { p, tall } of plans) {
      const [u, v] = p[0]
      if (hypot(u, v) > 66) put(p, max(3, tall))
    }
    // Porches, steps and awnings run a little past the walls.
    let edge: number[] = []
    for (let k = SIDE; k < lots.length - SIDE; k++)
      if (
        !lots[k] &&
        (lots[k - 1] || lots[k + 1] || lots[k - SIDE] || lots[k + SIDE])
      )
        edge.push(k)
    for (let step = 0; step < 3; step++) {
      const to = edge.map(
        (k) =>
          lots[k - 1] || lots[k + 1] || lots[k - SIDE] || lots[k + SIDE] || 0,
      )
      edge.forEach((k, i) => (lots[k] = to[i]))
      const next: number[] = []
      for (const k of edge)
        for (const q of [k - 1, k + 1, k - SIDE, k + SIDE])
          if (q > SIDE && q < lots.length - SIDE && !lots[q]) next.push(q)
      edge = Array.from(new Set(next))
    }
    return list
  }))
export async function morsels(height: (x: number, z: number) => number) {
  const list: Morsel[] = (await load(height)).map((m) => ({ ...m, eaten: 0 })),
    lots = own!,
    grid = new Map<number, Morsel[]>(),
    key = (i: number, j: number) => (i + 512) * 1024 + j + 512
  for (const m of list)
    for (
      let i = floor((m.x - m.far) / CELL);
      i <= floor((m.x + m.far) / CELL);
      i++
    )
      for (
        let j = floor((m.z - m.far) / CELL);
        j <= floor((m.z + m.far) / CELL);
        j++
      ) {
        const had = grid.get(key(i, j))
        if (had) had.push(m)
        else grid.set(key(i, j), [m])
      }
  const lotAt = (x: number, z: number) => {
    const i = floor(x - X0),
      j = floor(z - Z0)
    return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? 0 : lots[j * SIDE + i]
  }
  return {
    list,
    lotAt,
    of: (id: number) => list[id - 1] as Morsel | undefined,
    // Everything still standing whose walls come within `far`, nearest first.
    near(x: number, z: number, far: number) {
      const found = new Map<Morsel, number>()
      for (let i = floor((x - far) / CELL); i <= floor((x + far) / CELL); i++)
        for (let j = floor((z - far) / CELL); j <= floor((z + far) / CELL); j++)
          grid.get(key(i, j))?.forEach((m) => {
            if (m.eaten || found.has(m)) return
            if (hypot(m.x - x, m.z - z) - m.far > far) return
            const d = off(m.p, x, z)
            if (d < far) found.set(m, d)
          })
      return Array.from(found.entries()).sort((a, b) => a[1] - b[1])
    },
  }
}
