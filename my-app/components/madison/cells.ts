// Sorts a big mesh into square cells of ground, largest pieces first within
// each. The camera then draws the cells it faces, near to far, and stops part
// way down a cell once the rest would be smaller than a pixel.
const { sqrt, floor, max, min, hypot } = Math
// Widths, in metres, that divide one group from the next.
export const STEPS = [7, 3.2, 1.7, 0.95, 0.55, 0.3, 0]
// Middle and reach, whether it is a room, then where each group ends.
export const STRIDE = 6 + STEPS.length
// Rooms are only drawn from this close.
const ROOMS = 280

export function sortCells(
  position: Float32Array,
  index: Uint32Array,
  // One entry for each corner, four numbers wide, the kind first.
  fx: Uint8Array | null,
  side: number,
) {
  const faces = index.length / 3,
    group = new Uint8Array(faces),
    cell = new Int32Array(faces),
    ids = new Map<number, number>()
  for (let f = 0; f < faces; f++) {
    const a = index[f * 3] * 3,
      b = index[f * 3 + 1] * 3,
      c = index[f * 3 + 2] * 3,
      ux = position[b] - position[a],
      uy = position[b + 1] - position[a + 1],
      uz = position[b + 2] - position[a + 2],
      vx = position[c] - position[a],
      vy = position[c + 1] - position[a + 1],
      vz = position[c + 2] - position[a + 2],
      size = sqrt(
        hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx),
      )
    let g = 0
    while (size < STEPS[g]) g++
    group[f] = g
    const x =
        floor((position[a] + position[b] + position[c]) / 3 / side) + 2048,
      z =
        floor(
          (position[a + 2] + position[b + 2] + position[c + 2]) / 3 / side,
        ) + 2048,
      room = fx && fx[index[f * 3] * 4] > 3 && fx[index[f * 3] * 4] < 8 ? 1 : 0,
      key = (x * 4096 + z) * 2 + room
    let id = ids.get(key)
    if (id === undefined) ids.set(key, (id = ids.size))
    cell[f] = id
  }
  // Counting sort, so pieces of one group keep the order they were built in.
  const G = STEPS.length,
    count = new Uint32Array(ids.size * G + 1)
  for (let f = 0; f < faces; f++) count[cell[f] * G + group[f] + 1]++
  for (let i = 1; i < count.length; i++) count[i] += count[i - 1]
  const cells = new Float32Array(ids.size * STRIDE),
    next = count.slice(),
    sorted = new Uint32Array(index.length)
  for (let f = 0; f < faces; f++) {
    const at = next[cell[f] * G + group[f]]++ * 3
    sorted[at] = index[f * 3]
    sorted[at + 1] = index[f * 3 + 1]
    sorted[at + 2] = index[f * 3 + 2]
  }
  ids.forEach((id, key) => {
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9],
      from = count[id * G] * 3,
      to = count[(id + 1) * G] * 3,
      o = id * STRIDE
    for (let i = from; i < to; i++)
      for (let k = 0; k < 3; k++) {
        const v = position[sorted[i] * 3 + k]
        lo[k] = min(lo[k], v)
        hi[k] = max(hi[k], v)
      }
    for (let k = 0; k < 3; k++) cells[o + k] = (lo[k] + hi[k]) / 2
    cells[o + 3] = hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2
    cells[o + 4] = key & 1
    cells[o + 5] = from
    for (let g = 0; g < G; g++) cells[o + 6 + g] = count[id * G + g + 1] * 3
  })
  return { index: sorted, cells }
}

// Picks what to draw. `planes` are the view's sides, four numbers each, and
// `pixel` is how wide a pixel is one metre away. Fills `out` with pairs of
// start and length, near to far, and says how many.
export function pickCells(
  cells: Float32Array,
  planes: Float32Array,
  eye: { x: number; y: number; z: number },
  pixel: number,
  out: {
    starts: Int32Array
    counts: Int32Array
    far: Float32Array
    order: Uint16Array
  },
) {
  const { starts, counts, far, order } = out
  let n = 0
  for (let o = 0, id = 0; o < cells.length; o += STRIDE, id++) {
    const x = cells[o],
      y = cells[o + 1],
      z = cells[o + 2],
      r = cells[o + 3]
    let seen = true
    for (let p = 0; p < planes.length && seen; p += 4)
      seen =
        planes[p] * x + planes[p + 1] * y + planes[p + 2] * z + planes[p + 3] >
        -r
    if (!seen) continue
    const d = max(0, hypot(x - eye.x, y - eye.y, z - eye.z) - r)
    if (cells[o + 4] && d > ROOMS) continue
    far[id] = d
    order[n++] = id
  }
  const list = order.subarray(0, n)
  list.sort((a, b) => far[a] - far[b])
  let m = 0
  for (let i = 0; i < n; i++) {
    const o = list[i] * STRIDE,
      least = far[list[i]] * pixel
    let g = 0
    while (g < STEPS.length - 1 && STEPS[g] > least) g++
    const from = cells[o + 5],
      to = cells[o + 6 + g]
    if (to <= from) continue
    starts[m] = from * 4
    counts[m++] = to - from
  }
  return m
}

// Pads short rows out to four, the width graphics cards read fastest.
export function pad<T extends Int8Array | Uint8Array>(
  from: ArrayLike<number>,
  wide: number,
  to: T,
) {
  for (let i = 0, j = 0; i < from.length; i += wide, j += 4)
    for (let k = 0; k < wide; k++) to[j + k] = from[i + k]
  return to
}
