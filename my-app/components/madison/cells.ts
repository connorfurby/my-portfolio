// Sorts a big mesh into square cells of ground, largest pieces first within
// each. The camera then draws the cells it faces, near to far, and stops part
// way down a cell once the rest would be smaller than a pixel.
const { sqrt, floor, max, min, hypot } = Math
// Widths, in metres, that divide one group from the next.
export const STEPS = [7, 3.2, 1.7, 0.95, 0.55, 0.3, 0]
// Middle and reach, what kind, where it starts, where each group ends, and the
// block it belongs to.
export const STRIDE = 7 + STEPS.length
const ROOM = 1,
  BLOCK = 2
// Faces with holes in them are kept apart. The shader has to look at every pixel
// of those before the card knows what they hide, so nothing else should wait.
export const HOLED = 4
// A block is this many cells on a side. Far off, a whole block is drawn at once
// from its own copy, which leaves out whatever is smaller than this.
const WIDE = 8,
  COARSE = 4
// Rooms are only drawn from this close, and from inside one, so is everything
// else. Nothing farther off shows through the windows.
const ROOMS = 280
export const WALLS = 250

export function sortCells(
  position: Float32Array,
  index: Uint32Array,
  // One entry for each corner, four numbers wide, the kind first.
  fx: Uint8Array | null,
  side: number,
  blocks = false,
) {
  const faces = index.length / 3,
    group = new Uint8Array(faces),
    cell = new Int32Array(faces),
    G = STEPS.length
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
  }
  // One pass at one size of square.
  function sort(wide: number, big: boolean) {
    const ids = new Map<number, number>()
    let kept = 0
    for (let f = 0; f < faces; f++) {
      const kind = fx ? fx[index[f * 3] * 4] : 0,
        room =
          (kind > 3 && kind < 8 ? ROOM : 0) +
          (kind === 5 || kind > 7 ? HOLED / 2 : 0)
      if (big && (room || group[f] > COARSE)) {
        cell[f] = -1
        continue
      }
      const a = index[f * 3] * 3,
        b = index[f * 3 + 1] * 3,
        c = index[f * 3 + 2] * 3,
        x = floor((position[a] + position[b] + position[c]) / 3 / wide) + 2048,
        z =
          floor(
            (position[a + 2] + position[b + 2] + position[c + 2]) / 3 / wide,
          ) + 2048,
        key = (x * 4096 + z) * 4 + room
      let id = ids.get(key)
      if (id === undefined) ids.set(key, (id = ids.size))
      cell[f] = id
      kept++
    }
    // Counting sort, so pieces of one group keep the order they were built in.
    const count = new Uint32Array(ids.size * G + 1)
    for (let f = 0; f < faces; f++)
      if (cell[f] >= 0) count[cell[f] * G + group[f] + 1]++
    for (let i = 1; i < count.length; i++) count[i] += count[i - 1]
    const next = count.slice(),
      sorted = new Uint32Array(kept * 3)
    for (let f = 0; f < faces; f++) {
      if (cell[f] < 0) continue
      const at = next[cell[f] * G + group[f]]++ * 3
      sorted[at] = index[f * 3]
      sorted[at + 1] = index[f * 3 + 1]
      sorted[at + 2] = index[f * 3 + 2]
    }
    return { ids, count, sorted }
  }
  const near = sort(side, false),
    far = blocks ? sort(side * WIDE, true) : null,
    all = new Uint32Array(near.sorted.length + (far?.sorted.length ?? 0)),
    cells = new Float32Array((near.ids.size + (far?.ids.size ?? 0)) * STRIDE)
  all.set(near.sorted)
  if (far) all.set(far.sorted, near.sorted.length)
  function record(from: typeof near, first: number, skip: number, big: number) {
    from.ids.forEach((id, key) => {
      const lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9],
        a = from.count[id * G] * 3,
        b = from.count[(id + 1) * G] * 3,
        o = (first + id) * STRIDE
      for (let i = a; i < b; i++)
        for (let k = 0; k < 3; k++) {
          const v = position[from.sorted[i] * 3 + k]
          lo[k] = min(lo[k], v)
          hi[k] = max(hi[k], v)
        }
      for (let k = 0; k < 3; k++) cells[o + k] = (lo[k] + hi[k]) / 2
      cells[o + 3] = hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2
      cells[o + 4] = big || (key & 1) + (key & 2 ? HOLED : 0)
      cells[o + 5] = skip + a
      for (let g = 0; g < G; g++)
        cells[o + 6 + g] = skip + from.count[id * G + g + 1] * 3
      // Which block a cell is part of. Rooms are on their own.
      const x = floor((floor(key / 4 / 4096) - 2048) / WIDE) + 2048,
        z = floor(((floor(key / 4) % 4096) - 2048) / WIDE) + 2048
      cells[o + STRIDE - 1] =
        big || key & 3 || !far ? -1 : (far.ids.get((x * 4096 + z) * 4) ?? -1)
    })
  }
  record(near, 0, 0, 0)
  if (far) record(far, near.ids.size, near.sorted.length, BLOCK)
  // Which square each cell stands on, so a list made ahead of time can name it.
  const keys = new Int32Array(near.ids.size)
  near.ids.forEach((id, key) => (keys[id] = key))
  return { index: all, cells, keys }
}

// Picks what to draw. `planes` are the view's sides, four numbers each, and
// `pixel` is how wide a pixel is one metre away. Fills `out` with pairs of
// start and length, near to far, and says how many. `reach` is as far as the
// outdoors can be seen.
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
  reach = Infinity,
  // Whether to draw the cells with holes in, or all the others.
  holed = false,
  // One for each cell that can be seen from here at all, if anybody knows.
  sight: Uint8Array | null = null,
) {
  const { starts, counts, far, order } = out
  const total = cells.length / STRIDE
  let n = 0,
    // Blocks come last, so they start where the cells end.
    first = total
  while (first > 0 && cells[(first - 1) * STRIDE + 4] === BLOCK) first--
  // Blocks before cells, since a cell stays out if its block is in.
  for (let i = 0; i < total; i++) {
    const id = i < total - first ? first + i : i - (total - first),
      o = id * STRIDE,
      kind = cells[o + 4] & 3,
      parent = cells[o + STRIDE - 1]
    if ((cells[o + 4] & HOLED) > 0 !== holed) continue
    if (sight && !sight[id]) {
      if (kind === BLOCK) far[id] = 0
      continue
    }
    // The block already said whether it stands for this one.
    if (parent >= 0 && far[first + parent] < 0) continue
    const x = cells[o],
      y = cells[o + 1],
      z = cells[o + 2],
      r = cells[o + 3],
      d = max(0, hypot(x - eye.x, y - eye.y, z - eye.z) - r)
    if (kind === BLOCK) {
      far[id] = d
      if (d * pixel < STEPS[COARSE]) continue
    }
    let seen = d <= (kind === ROOM ? ROOMS : reach)
    for (let p = 0; p < planes.length && seen; p += 4)
      seen =
        planes[p] * x + planes[p + 1] * y + planes[p + 2] * z + planes[p + 3] >
        -r
    // Kept as a negative, so its cells can tell.
    far[id] = kind === BLOCK ? -1 - d : d
    if (seen) order[n++] = id
  }
  const list = order.subarray(0, n)
  list.forEach((id) => far[id] < 0 && (far[id] = -1 - far[id]))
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
